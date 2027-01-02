/* ------------------------------------------------------------------
 * Site configuration. Everything a non-programmer might want to change
 * lives here: the revenue split, the charity list, and ad settings.
 * ------------------------------------------------------------------ */
window.GG = window.GG || {};

GG.config = {
  siteName: "Verdant Arcade",

  // The giving promise, explained on /giving/. AdSense rules: never credit players or
  // charities per ad seen, and never ask people to view ads to help a charity.
  // Of the ad revenue the site actually RECEIVES (after the ad network keeps its share):
  split: {
    operations: 0.10,   // hosting, domain, tools, game licences
    donations:  0.90    // passed on to vetted charities
  },

  // Accounts. Leave blank for device-only demo accounts. Fill both in (from
  // Supabase → Project Settings → API) to switch on real accounts. The anon key
  // is safe to publish; Row Level Security in schema.sql protects the data.
  // robotCheckKey is the public "site key" of the Cloudflare Turnstile widget. Blank means
  // no robot check. The matching secret key goes only in Supabase, under Authentication >
  // Bot and Abuse Protection, never here. Fill this in BEFORE switching the check on
  // there, and switch it off there BEFORE blanking this, or nobody can sign in.
  supabase: { robotCheckKey: "0x4AAAAAAHNW9zmAW_Vup6ua", emails: true, google: false, url: "https://lnjfvgvrhcrpamcyqjgz.supabase.co", anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxuamZ2Z3ZyaGNycGFtY3lxamd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2NTE5NzQsImV4cCI6MjExMzIyNzk3NH0.4wqDybxhzjfSdR0xr8HBEYCivEEz1DMW4nPbhOWSraw" },

  // Ad provider. "off" shows no ads and no empty boxes. Switch to "adsense"
  // after Google approves the site, and fill in the client + slot ids.
  ads: {
    provider: "off",
    adsenseClient: "ca-pub-7594758539279977",
    slots: { leaderboard: "0000000000", rectangle: "0000000000", inline: "0000000000" }
  },

  // Vetting rules every listed charity must pass (shown on the Charities page).
  vettingCriteria: [
    "Registered charity (US 501(c)(3) or national equivalent)",
    "Independent rating or evaluator recommendation (e.g. Charity Navigator 4-star / 90%+, CharityWatch A, Giving Green Top Nonprofit, BBB Wise Giving accreditation)",
    "Publishes audited financial statements",
    "Reports concrete outcomes (acres protected, policies won, species monitored)",
    "Re-checked every 12 months; removed if any check fails"
  ],

  // Ratings were checked December 2026. Re-verify before launch and yearly.
  // Only list a charity after it has said yes.
  // donate = the charity's own donation page. Use a lasting page, not a campaign link that expires.
  charities: [
    {
      id: "giving-green-fund", name: "Giving Green Fund", cause: "Climate", icon: "🌍", color: "#a78bfa",
      what: "An expert-run fund that re-grants to the highest-impact climate nonprofits it can find. Good default if you're unsure.",
      url: "https://www.givinggreen.earth/",
      donate: "https://www.givinggreen.earth/give",
      // Used with permission (Dec 29 2026). Their brand guide: full-color logo only on white or light backgrounds, never recolored, keep the clear space.
      logo: "/img/charities/giving-green.png",
      checks: [
        ["ok", "Independent research evaluator, publishes methodology"],
        ["ok", "Publishes grant decisions"],
        ["ok", "No management fee on regrants"]
      ],
      outcomeUnit: "grants made (from Giving Green reports)"
    }
  ]
};
