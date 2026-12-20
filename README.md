# Verdant Arcade

Free browser games paid for by ads. 10% of the ad revenue we receive covers operating costs, and 90% goes to vetted environmental charities. Every dollar is published.

## What's in here

```
index.html              page shell and every section of the site
css/styles.css          dark theme with nature accents
js/config.js            THE FILE TO EDIT: revenue split, charities, ad settings
js/data.js              data layer: progress, XP, levels, badges, money figures
js/auth.js              accounts (device-only demo now, Supabase when configured)
js/ads.js               all ad placements go through here
js/app.js               routing, pages, leaderboard, tracker, game player
js/games/engine.js      tiny game harness and helpers
js/games/*.js           one file per game (11 so far; Seedling 2048 and Canopy Glide were retired in favour of Seed Drop, Blob Haven (cozy god-sim sandbox), Rewild (idle game) and Trail Rover). Add `howto` (goal, touch, keys, pad) and, for tap-based games, `pad: "cursor"` to get controller support. Set `fill: <short side>` to make a game fill the whole screen at any size (it reads `api.w` / `api.h` every frame), `featured: true` to list it first, and `ownEsc: true` if the game uses Escape itself
games/meadow-forager/   Meadow Forager, a full game in its own page; it runs in an iframe and reports scores with postMessage
supabase/schema.sql     database for going live (run once)
supabase/functions/     delete-account function (lets players erase their data)
```

No build step and no framework. Open `index.html` through any static server, e.g. `python3 -m http.server`.

## Add a game

Create `js/games/my-game.js`, call `GG.registerGame({...})` (see the top of `engine.js`), and add a `<script>` tag in `index.html`. It shows up in the library, search and categories automatically. Third-party HTML5 games can be wrapped the same way in an `<iframe>`. Check the licence allows ads first.

## Running it for $0

| Need | Free option | Limit to know about |
|---|---|---|
| Hosting | Cloudflare Pages or GitHub Pages | Free subdomain (`*.pages.dev` / `*.github.io`). A custom domain costs about $10–15/yr, which is the first thing the 10% pays for |
| Database (leaderboard, tracker) | Supabase free plan | Pauses after 1 week with no database activity. Real traffic prevents that |
| Ads | Google AdSense | Needs approval: original content, privacy policy, and usually a custom domain |
| Direct donations | Every.org donate links | No platform fee. Card processors still charge theirs |
| Analytics | Cloudflare Web Analytics | Cookieless and free |

## Go-live checklist

1. Deploy to Cloudflare Pages, then switch the banner to **Live** and delete the sample data in `data.js`.
2. Add a Privacy Policy and Terms page. AdSense needs them, and so do GDPR/CCPA cookie consent if you serve personalised ads.
3. Apply to AdSense. After approval, set `ads.provider = "adsense"` and fill in the IDs in `config.js`. For the pre-game ad break, apply for AdSense's H5 Games ads (the Ad Placement API).
4. Create a free Supabase project and run `supabase/schema.sql` in its SQL Editor. Paste the project URL and anon key into `config.js` → `supabase`. Real accounts (email + password) switch on automatically. For "Continue with Google", turn on the Google provider in Supabase → Authentication. Deploy `functions/delete-account` so players can delete their accounts.
5. Set up Every.org fundraiser links per charity, plus a webhook (a free Cloudflare Worker or Supabase Edge Function) that writes verified donations into `donations`.
6. Every month: enter the AdSense payout into `revenue_months`, pay 90% to the charities, and add each receipt to `payouts`.
7. Re-check every charity's rating once a year.

## Accounts and kids

Sign-up asks for birth month and year as a neutral question. Under-13s can play everything but don't get an account, and we store only "13+: yes", never the birthday. This follows the FTC's COPPA rule for a general-audience site. If you ever market to kids, that changes, so ask a lawyer.

## Legal notes (not legal advice, so ask a professional)

* Telling people "a % of revenue goes to charity" can make you a **commercial co-venturer** in some US states. Several states require registration or a written contract with the charity, and many require the exact percentage in every ad. Keep stating "90% of ad revenue received" precisely, or form a nonprofit. You can also avoid the issue by letting donors give directly, which this site already does.
* Ad revenue is taxable income to whoever owns the site. Donations may be deductible, within limits.
* Never encourage people to click ads, and never auto-refresh ads. Both get AdSense accounts banned.

## Anti-cheat

Per-player revenue is a **share** of the real monthly payout, so faking impressions can't create money. It can only move a cheater up the board. Rate-limit impressions per player per minute, and only count donations confirmed by the webhook.
