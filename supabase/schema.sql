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

-- ---------- Message box (contact page) ----------
-- Messages are private: anyone can send one through send_message(), only the site
-- owner can read, mark or delete them (the #inbox page).
create table public.site_owners (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.site_owners enable row level security;
revoke all on public.site_owners from anon, authenticated;

create function public.is_site_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.site_owners where user_id = (select auth.uid()));
$$;
revoke execute on function public.is_site_owner() from public, anon;
grant execute on function public.is_site_owner() to authenticated;

create table public.messages (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('bug', 'idea', 'feedback', 'question', 'other')),
  game text check (char_length(game) <= 40),
  body text not null check (char_length(body) between 2 and 2000),
  device text check (char_length(device) <= 300),            -- only sent with bug reports
  user_id uuid references auth.users(id) on delete cascade,  -- set when the sender is signed in
  reply_to text,                                             -- the account's email, only if they asked for a reply
  read_at timestamptz
);
create index messages_created_at on public.messages (created_at desc);
create index messages_user_id on public.messages (user_id);
alter table public.messages enable row level security;
revoke all on public.messages from anon, authenticated;
grant select, delete on public.messages to authenticated;
grant update (read_at) on public.messages to authenticated;
create policy "owner reads messages" on public.messages for select to authenticated using ((select public.is_site_owner()));
create policy "owner marks messages" on public.messages for update to authenticated using ((select public.is_site_owner())) with check ((select public.is_site_owner()));
create policy "owner deletes messages" on public.messages for delete to authenticated using ((select public.is_site_owner()));

-- Limits: 40 messages an hour and 200 a day for the whole site, 5 an hour per account.
-- Messages older than a year are deleted.
create function public.send_message(p_kind text, p_body text, p_game text default null, p_device text default null, p_reply boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); mail text;
begin
  delete from public.messages where created_at < now() - interval '1 year';
  if (select count(*) from public.messages where created_at > now() - interval '1 hour') >= 40
     or (select count(*) from public.messages where created_at > now() - interval '1 day') >= 200
     or (uid is not null and (select count(*) from public.messages where user_id = uid and created_at > now() - interval '1 hour') >= 5)
  then raise exception 'busy'; end if;
  if p_reply and uid is not null then select email into mail from auth.users where id = uid; end if;
  insert into public.messages (kind, body, game, device, user_id, reply_to)
  values (p_kind, btrim(p_body), nullif(btrim(p_game), ''), case when p_kind = 'bug' then p_device end, uid, mail);
end $$;
revoke execute on function public.send_message(text, text, text, text, boolean) from public;
grant execute on function public.send_message(text, text, text, text, boolean) to anon, authenticated;

-- ---------- Daily challenge ----------
-- One best score per account per day (UTC). Written only through submit_daily().
create table public.daily_scores (
  day date not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  score integer not null check (score between 1 and 100000),
  updated_at timestamptz not null default now(),
  primary key (day, user_id)
);
create index daily_scores_user_id on public.daily_scores (user_id);
alter table public.daily_scores enable row level security;
revoke all on public.daily_scores from anon, authenticated;

-- Today counts, and yesterday for the first two hours, for runs that cross midnight.
create function public.submit_daily(p_day date, p_score integer) returns void
language plpgsql security definer set search_path = '' as $$
declare today date := (now() at time zone 'utc')::date;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  if p_day <> today and p_day <> ((now() - interval '2 hours') at time zone 'utc')::date then raise exception 'that day is over'; end if;
  insert into public.daily_scores (day, user_id, score) values (p_day, auth.uid(), p_score)
  on conflict (day, user_id) do update set score = excluded.score, updated_at = now() where excluded.score > public.daily_scores.score;
end $$;
revoke execute on function public.submit_daily(date, integer) from public, anon;
grant execute on function public.submit_daily(date, integer) to authenticated;

create function public.daily_board(p_day date) returns table (nickname text, score integer, me boolean)
language sql stable security definer set search_path = '' as $$
  select p.nickname, d.score, d.user_id = (select auth.uid())
  from public.daily_scores d join public.profiles p on p.id = d.user_id
  where d.day = p_day order by d.score desc, d.updated_at limit 50;
$$;
revoke execute on function public.daily_board(date) from public;
grant execute on function public.daily_board(date) to anon, authenticated;

-- Then make yourself the owner, so you can read messages:
--   insert into public.site_owners select id from auth.users where email = 'YOUR EMAIL';
