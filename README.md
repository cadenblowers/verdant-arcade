# Verdant Arcade

Free browser games paid for by ads. 10% of the ad revenue we receive covers operating costs, and 90% goes to vetted environmental charities. 

## What's in here

```
index.html              page shell and every section of the site
css/styles.css          dark theme with nature accents
js/config.js            THE FILE TO EDIT: revenue split, charities, ad settings
js/data.js              data layer: progress, XP, levels, badges, money figures
js/auth.js              accounts (device-only demo now, Supabase when configured)
js/intermission.js      all ad placements go through here (off until AdSense approves the site)
js/app.js               routing, pages, leaderboard, tracker, game player
tools/                  guides.mjs + pages.mjs hold the text of the guide and info pages; build-pages.mjs writes them
js/daily.js             daily challenge list and rules, and which games to suggest next
js/contact.js           the message box on the contact page
js/games/engine.js      tiny game harness and helpers
js/games/*.js           one file per game (11 so far; Seedling 2048 and Canopy Glide were retired in favour of Seed Drop, Blob Haven (cozy god-sim sandbox), Rewild (idle game) and Trail Rover). Add `howto` (goal, touch, keys, pad) and, for tap-based games, `pad: "cursor"` to get controller support. Set `fill: <short side>` to make a game fill the whole screen at any size (it reads `api.w` / `api.h` every frame), `featured: true` to list it first, and `ownEsc: true` if the game uses Escape itself
games/meadow-forager/   Meadow Forager, a full game in its own page; it runs in an iframe and reports scores with postMessage
games/emberglyph/       Emberglyph, the online world. Runs in an iframe like Meadow Forager. sim.js holds the rules, used by both the browser and the server
js/night.js             shows the next Emberglyph game night on the home page and /game-night/. Its day and time are set in games/emberglyph/night.js
games/duskmoss/         Duskmoss, a three-level side-scroller. Runs in an iframe like Meadow Forager. sim.js holds the rules, view.js the drawing, site.js the link to the site (scores and the sound button)
worker/                 the Cloudflare Worker: keepalive.js (Supabase cron) and realm.js (Emberglyph's shared world, one Durable Object with its own database)
supabase/schema.sql     database for going live (run once)
supabase/functions/     delete-account function (lets players erase their data)
```

No build step and no framework. Open `index.html` through any static server, e.g. `python3 -m http.server`.

## Add a game

Create `js/games/my-game.js`, call `GG.registerGame({...})` (see the top of `engine.js`), and add a `<script>` tag in `index.html`. It shows up in the library, search and categories automatically. Third-party HTML5 games can be wrapped the same way in an `<iframe>`. Check the licence allows ads first.

## Daily challenge and messages

`js/daily.js` holds the list of daily challenges and the "play next" suggestions. To let a game into the daily list, use `api.rng()` for whatever should be the same for everyone and `api.twist` for the rule change. Days change at midnight UTC. Scores are stored in `daily_scores`, written only through `submit_daily()`.

Messages from `/contact/` go into the `messages` table through `send_message()`, which has spam limits. Only accounts listed in `site_owners` can read them, at `/#inbox` (there is a button on their profile).

## Guide and info pages

`guides/`, `about/`, `giving/`, `updates/`, `contact/`, `privacy/`, `terms/`, `404.html` and `sitemap.xml` are written by a script, so don't edit them by hand. Edit `tools/guides.mjs` (one guide per game, screenshot in `img/guides/<id>.jpg`) or `tools/pages.mjs` (page text and the update log), then run `node tools/build-pages.mjs` and commit the result. The script also writes `play/<id>/`, the links the 🔗 button shares: they show the game's own picture when posted, then open the game. Each guide's `search` line is the title and summary search engines show. `tools/page-dates.json` remembers when each page last changed. Do this whenever you add a game or change its costs, enemies or controls.

## Search engines

`robots.txt` lets every search engine in and points to `sitemap.xml`. When a push to main changes the sitemap, `.github/workflows/indexnow.yml` tells Bing, Yandex, Naver, Seznam, Yep and Amazon which pages changed, through [IndexNow](https://www.indexnow.org). The key is public by design: it is the name and content of the `.txt` file in the root, so don't delete that file. Google doesn't use IndexNow, it reads the sitemap through Search Console. Keep the `google-site-verification` and `msvalidate.01` (Bing) tags in `index.html`.

## Running it for $0

| Need | Free option | Limit to know about |
|---|---|---|
| Hosting | Cloudflare Pages or GitHub Pages | Free subdomain (`*.pages.dev` / `*.github.io`). A custom domain costs about $10–15/yr, which is the first thing the 10% pays for |
| Database (leaderboard, tracker) | Supabase free plan | Pauses after 1 week with no database activity. Real traffic prevents that |
| Ads | Google AdSense | Needs approval: original content, privacy policy, and usually a custom domain |
| Direct donations | Every.org donate links | No platform fee. Card processors still charge theirs |
| Analytics | Cloudflare Web Analytics | Cookieless and free |

## Go-live checklist

1. Deploy to Cloudflare Pages, then check the site loads.
2. Keep the privacy and terms pages up to date. Before ads go live, turn on Google's consent message (AdSense → Privacy & messaging) for visitors in Europe and the UK.
3. Apply to AdSense. After approval, set `ads.provider = "adsense"` and fill in the IDs in `config.js`. For the pre-game ad break, apply for AdSense's H5 Games ads (the Ad Placement API).
4. Create a free Supabase project and run `supabase/schema.sql` in its SQL Editor. Paste the project URL and anon key into `config.js` → `supabase`. Real accounts (email + password) switch on automatically. For "Continue with Google", turn on the Google provider in Supabase → Authentication. Deploy `functions/delete-account` so players can delete their accounts. For the "not a robot" check, make a Cloudflare Turnstile widget, put its site key in `config.js` → `supabase.robotCheckKey`, deploy, and only then switch on CAPTCHA protection in Supabase with the secret key. It covers sign-in and password reset too, so the other order locks players out.
5. Set up Every.org fundraiser links per charity, plus a webhook (a free Cloudflare Worker or Supabase Edge Function) that writes verified donations into `donations`.
6. Every month: enter the AdSense payout into `revenue_months`, pay 90% to the charities, and add each receipt to `payouts`.
7. Re-check every charity's rating once a year.

## Accounts and kids

Sign-up asks for birth month and year as a neutral question. Under-13s can play everything but don't get an account, and we store only "13+: yes", never the birthday. This follows the FTC's COPPA rule for a general-audience site. If you ever market to kids, that changes, so ask a lawyer.

## Legal notes (not legal advice, so ask a professional)

* Telling people "a % of revenue goes to charity" can make you a **commercial co-venturer** in some US states. Several states require registration or a written contract with the charity, and many require the exact percentage in every ad. Keep stating "90% of ad revenue received" precisely, or form a nonprofit. You can also avoid the issue by letting donors give directly, which this site already does.
* Ad revenue is taxable income to whoever owns the site. Donations may be deductible, within limits.
* Never encourage people to click ads, and never auto-refresh ads. Both get AdSense accounts banned.

## Ads and the giving promise

AdSense doesn't allow paying, or promising to pay, anyone in return for people viewing ads. So the site never credits players or charities per ad seen, and never asks people to view ads to help a charity. The giving promise is a share of the revenue received, explained on `/giving/`.
