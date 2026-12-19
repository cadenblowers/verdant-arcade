/* ------------------------------------------------------------------
 * Site configuration. Everything a non-programmer might want to change
 * lives here: the revenue split, the charity list, and ad settings.
 * ------------------------------------------------------------------ */
window.GG = window.GG || {};

GG.config = {
  siteName: "Verdant Arcade",

  // Of the ad revenue the site actually RECEIVES (after the ad network keeps its share):
  split: {
    operations: 0.10,   // hosting, domain, tools, game licences
    donations:  0.90    // passed on to vetted charities
  },
  // Direct donations never touch the site: they go from the donor straight to
  // the charity through the charity's own page (or Every.org once set up).

  // Accounts. Leave blank for device-only demo accounts. Fill both in (from
  // Supabase → Project Settings → API) to switch on real accounts. The anon key
  // is safe to publish; Row Level Security in schema.sql protects the data.
  supabase: { emails: false, google: false, url: "https://lnjfvgvrhcrpamcyqjgz.supabase.co", anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxuamZ2Z3ZyaGNycGFtY3lxamd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2NTE5NzQsImV4cCI6MjExMzIyNzk3NH0.4wqDybxhzjfSdR0xr8HBEYCivEEz1DMW4nPbhOWSraw" },

  // Ad provider. "placeholder" shows labelled boxes. Switch to "adsense"
  // after Google approves the site, and fill in the client + slot ids.
  ads: {
    provider: "placeholder",
    adsenseClient: "ca-pub-7594758539279977",
    slots: { leaderboard: "0000000000", rectangle: "0000000000", inline: "0000000000" },
    adBreakSeconds: 4          // placeholder ad shown before a game starts
  },

  // Used only to ESTIMATE a player's share of ad revenue until a real
  // month closes. Replaced by actual revenue ÷ actual impressions.
  estimatedRevenuePerThousandImpressions: 1.50,

  // Vetting rules every listed charity must pass (shown on the Charities page).
  vettingCriteria: [
    "Registered charity (US 501(c)(3) or national equivalent)",
    "Independent rating or evaluator recommendation (e.g. Charity Navigator 4-star / 90%+, CharityWatch A, Giving Green Top Nonprofit, BBB Wise Giving accreditation)",
    "Publishes audited financial statements",
    "Reports concrete outcomes (acres protected, policies won, species monitored)",
    "Re-checked every 12 months; removed if any check fails"
  ],

  // Ratings were checked December 2026. Re-verify before launch and yearly.
  charities: [
    {
      id: "rainforest-trust", name: "Rainforest Trust", cause: "Forests", icon: "🌳", color: "#22c55e",
      what: "Buys and permanently protects threatened tropical forest through local partners.",
      url: "https://www.rainforesttrust.org/",
      checks: [
        ["ok", "Charity Navigator 4 stars, 100% score"],
        ["ok", "CharityWatch A+ (Top-Rated)"],
        ["ok", "Publishes audited financials & annual reports"]
      ],
      outcomeUnit: "acres protected (as reported by the charity)"
    },
    {
      id: "catf", name: "Clean Air Task Force", cause: "Climate", icon: "⚡", color: "#38bdf8",
      what: "Climate policy and clean-firm-power advocacy. Directly relevant to the energy demand of AI data centres.",
      url: "https://www.catf.us/",
      checks: [
        ["ok", "Giving Green Top Climate Nonprofit (2025–26)"],
        ["ok", "Registered US 501(c)(3)"],
        ["pend", "Outcomes are policy wins, so they're harder to count"]
      ],
      outcomeUnit: "policy outcomes (from CATF reports)"
    },
    {
      id: "giving-green-fund", name: "Giving Green Fund", cause: "Climate", icon: "🌍", color: "#a78bfa",
      what: "An expert-run fund that re-grants to the highest-impact climate nonprofits it can find. Good default if you're unsure.",
      url: "https://www.givinggreen.earth/",
      checks: [
        ["ok", "Independent research evaluator, publishes methodology"],
        ["ok", "Publishes grant decisions"],
        ["ok", "No management fee on regrants"]
      ],
      outcomeUnit: "grants made (from Giving Green reports)"
    },
    {
      id: "wcs", name: "Wildlife Conservation Society", cause: "Wildlife", icon: "🐘", color: "#fbbf24",
      what: "Field conservation and protected-area management in 50+ countries.",
      url: "https://www.wcs.org/",
      checks: [
        ["ok", "Charity Navigator ~95% (4 stars)"],
        ["ok", "BBB Wise Giving: meets all 20 standards"],
        ["ok", "Publishes audited financials"]
      ],
      outcomeUnit: "projects funded (from WCS reports)"
    },
    {
      id: "ocean-conservancy", name: "Ocean Conservancy", cause: "Oceans", icon: "🌊", color: "#2dd4bf",
      what: "Ocean science, policy, and the International Coastal Cleanup.",
      url: "https://oceanconservancy.org/",
      checks: [
        ["ok", "Charity Navigator ~94%"],
        ["ok", "Registered US 501(c)(3)"],
        ["ok", "Publishes cleanup data (pounds of trash collected)"]
      ],
      outcomeUnit: "cleanup results (from Ocean Conservancy data)"
    }
  ]
};
