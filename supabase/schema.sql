-- Verdant Arcade: database for going live (Supabase free tier, Postgres).
-- Run this whole file once in Supabase → SQL Editor. Then put your project URL and
-- anon key into js/config.js (supabase: { url, anonKey }) and accounts go live.

-- Public profile for each account (created automatically on sign-up).
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 18),
  cause text not null default 'giving-green-fund',
  is_13_plus boolean not null default false,   -- we store the age check result, never the birthday
  created_at timestamptz default now()
);

-- Game progress: levels, XP, best scores, play time, badges (one JSON blob per player).
create table player_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stats jsonb not null default '{}',
  updated_at timestamptz default now()
);

-- Create the profile row whenever someone signs up.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nickname, is_13_plus)
  values (new.id,
          coalesce(left(new.raw_user_meta_data->>'nickname', 18), 'Player'),
          coalesce((new.raw_user_meta_data->>'is_13_plus')::boolean, false));
  insert into public.player_progress (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- One row per ad shown, batched from the browser (e.g. every 30 s).
create table impressions (
  id bigserial primary key,
  player_id uuid references profiles(id) on delete set null,
  game_id text,
  placement text,            -- leaderboard | rectangle | inline | adbreak
  shown_at timestamptz default now()
);

-- Filled in by YOU once a month from the AdSense payment report.
create table revenue_months (
  month date primary key,    -- first day of the month
  ad_revenue numeric(12,2) not null,
  total_impressions bigint not null,
  ops_share numeric(12,2) generated always as (round(ad_revenue * 0.10, 2)) stored,
  donation_share numeric(12,2) generated always as (ad_revenue - round(ad_revenue * 0.10, 2)) stored
);

-- Each payment you make to a charity, with a link to its receipt.
create table payouts (
  id bigserial primary key,
  month date references revenue_months(month),
  charity_id text not null,
  amount numeric(12,2) not null,
  receipt_url text not null,
  paid_at date not null
);

-- Direct donations, inserted ONLY by the Every.org webhook (server-side), never by browsers.
create table donations (
  id bigserial primary key,
  player_id uuid references profiles(id) on delete set null,
  charity_id text not null,
  amount numeric(12,2) not null,
  provider_ref text unique not null,
  donated_at timestamptz default now()
);

-- Leaderboard: each player's share of each month's actual revenue + verified donations.
create view leaderboard as
with imp as (
  select player_id, date_trunc('month', shown_at)::date m, count(*) n
  from impressions group by 1, 2
), rev as (
  select i.player_id, sum(i.n::numeric / r.total_impressions * r.ad_revenue) ad_revenue
  from imp i join revenue_months r on r.month = i.m group by 1
), don as (
  select player_id, sum(amount) donated from donations group by 1
)
select p.id, p.nickname, p.cause,
  coalesce(rev.ad_revenue, 0) ad_revenue,
  coalesce(don.donated, 0) donated,
  coalesce(rev.ad_revenue, 0) * 0.90 + coalesce(don.donated, 0) to_nature
from profiles p left join rev on rev.player_id = p.id left join don on don.player_id = p.id
order by to_nature desc;

-- Row level security: the public can read the totals and the leaderboard; only the
-- service role (your server or webhook) can write revenue, payouts and donations.
alter table profiles enable row level security;
alter table player_progress enable row level security;
alter table impressions enable row level security;
alter table revenue_months enable row level security;
alter table payouts enable row level security;
alter table donations enable row level security;

create policy "public read" on revenue_months for select using (true);
create policy "public read" on payouts for select using (true);
create policy "nicknames are public" on profiles for select using (true);
create policy "edit own profile" on profiles for update using (auth.uid() = id);
create policy "read own progress" on player_progress for select using (auth.uid() = user_id);
create policy "save own progress" on player_progress for insert with check (auth.uid() = user_id);
create policy "update own progress" on player_progress for update using (auth.uid() = user_id);
create policy "signed-in players log impressions" on impressions for insert with check (auth.uid() = player_id);

-- Note: scores are reported by the browser, so a determined cheater can fake them.
-- That only affects bragging rights. Money is always a share of the real AdSense payout.
