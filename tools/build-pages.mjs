// Writes the site's plain HTML pages: guides, about, giving, updates, contact,
// privacy, terms, 404 and sitemap.xml, plus the guide list on the home page.
// Run it after changing a guide, a game's title/desc/howto, the charity list or
// the update log, and commit what it writes:  node tools/build-pages.mjs
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { GUIDES, ORDER } from "./guides.mjs";
import { PAGES, UPDATES } from "./pages.mjs";
import { NIGHT } from "../games/emberglyph/night.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const SITE = "https://verdantarcade.com";
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// www visitors are sent to the main address, so saved games stay in one place.
const WWW = read("index.html").match(/<script>if \(location\.hostname === "www\.[^\n]*\n/)[0];
const cssV = read("index.html").match(/styles\.css\?v=([\w-]+)/)[1];

// Read titles, descriptions and controls from the games themselves.
const games = {};
const anything = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : anything, apply: () => anything, construct: () => anything });
const GG = new Proxy({ registerGame: g => { games[g.id] = g; } }, { get: (t, k) => k in t ? t[k] : anything });
for (const f of fs.readdirSync(path.join(root, "js/games")).filter(f => !["engine.js", "audio.js"].includes(f))) {
  const sandbox = { GG, console, Math, Image: anything, document: anything, navigator: anything, location: anything, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, matchMedia: () => ({ matches: false }) };
  sandbox.window = sandbox;
  vm.runInNewContext(read("js/games/" + f), sandbox, { filename: f });
}
// Only games that index.html loads are live.
const liveSrc = read("index.html");
const live = ORDER.filter(id => games[id]);
for (const id of Object.keys(games)) if (!GUIDES[id]) console.warn(`No guide yet for "${id}": add one to tools/guides.mjs`);

const cfg = { window: {} }; cfg.window.GG = cfg.GG = {};
vm.runInNewContext(read("js/config.js"), cfg);
const C = cfg.GG.config;

const block = b => typeof b === "string" ? `<p>${b}</p>`
  : b.ul ? `<ul>${b.ul.map(x => `<li>${x}</li>`).join("")}</ul>`
  : `<div class="table-wrap"><table><thead><tr>${b.table[0].map(x => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${b.table.slice(1).map(r => `<tr>${r.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const sections = list => list.map(([h, ...bs]) => `<h2>${h}</h2>\n${bs.map(block).join("\n")}`).join("\n");

const FOOT = `<footer>
  <div class="wrap">
    <div><img class="foot-mark" src="/icons/logo-96.png?v=3" alt="" width="18" height="18"> Verdant Arcade · Free browser games</div>
    <nav class="foot-nav" aria-label="Site"><a href="/guides/">Guides</a><a href="/updates/">Updates</a><a href="/about/">About</a><a href="/giving/">Giving</a><a href="/contact/">Contact</a><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a></nav>
  </div>
</footer>`;

// When each page last really changed, for the sitemap. A stylesheet version bump doesn't count.
const datesFile = path.join(root, "tools/page-dates.json");
const oldDates = fs.existsSync(datesFile) ? JSON.parse(fs.readFileSync(datesFile, "utf8")) : {};
const dates = {}, now = new Date().toISOString().slice(0, 19) + "Z";
function stamp(url, html) {
  const hash = crypto.createHash("sha256").update(html.replace(WWW, "").replace(/\?v=[\w-]+/g, "")).digest("hex").slice(0, 16);
  dates[url] = oldDates[url]?.hash === hash ? oldDates[url] : { hash, changed: now };
}
const ld = data => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>\n`;

function page({ url, title, desc, body, head = "", noindex }) {
  const nav = [["/#games", "Games"], ["/#daily", "Daily"], ["/guides/", "Guides"], ["/#leaderboard", "Leaderboard"], ["/updates/", "Updates"], ["/giving/", "Giving"], ["/about/", "About"]];
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
${WWW}<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${url}">\n<meta property="og:url" content="${SITE}${url}">`}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:site_name" content="Verdant Arcade">
<meta name="theme-color" content="#0b0f0d">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/favicon.ico?v=3" sizes="16x16 32x32 48x48">
<link rel="icon" href="/icons/icon-192.png?v=3" sizes="192x192" type="image/png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/styles.css?v=${cssV}">
<meta name="twitter:card" content="summary_large_image">
${head.includes("og:image") ? "" : `<meta property="og:image" content="${SITE}/img/share.jpg">\n`}${head}</head>
<body>
<header class="topbar">
  <div class="wrap">
    <a class="logo" href="/"><img class="logo-mark" src="/icons/logo-96.png?v=3" alt="" width="36" height="36"><span>Verdant<span style="color:var(--leaf)">Arcade</span></span></a>
    <nav class="nav" aria-label="Main">${nav.map(([h, t]) => `<a href="${h}"${h === url || (h !== "/" && !h.includes("#") && url.startsWith(h)) ? ' class="active"' : ""}>${t}</a>`).join("")}</nav>
  </div>
</header>
<main class="wrap">
${body}
</main>
${FOOT}
</body>
</html>
`;
  const out = path.join(root, url === "/404.html" ? "404.html" : url.slice(1) + "index.html");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  if (!noindex) stamp(url, html);
}

/* ---------- guides ---------- */
const ADS = read("index.html").match(/<script async src="https:\/\/pagead2[^>]*><\/script>/)[0] + "\n";
const img = id => `/img/guides/${id}.jpg`;
const guideCard = id => { const g = games[id]; return `<a class="card guide-card" href="/guides/${id}/"><img src="${img(id)}" alt="${esc(g.title)} screenshot" loading="lazy" width="640" height="400"><div class="meta"><h3>${esc(g.title)}</h3><div class="desc">${esc(g.desc)}</div><div class="row"><span class="badge">${esc(g.category)}</span><span>Read the guide</span></div></div></a>`; };

for (const id of live) {
  const g = games[id], G = GUIDES[id], h = g.howto || {};
  const more = live.filter(x => x !== id && games[x].category === g.category).concat(live.filter(x => x !== id && games[x].category !== g.category)).slice(0, 3);
  const controls = [["Touch", h.touch], ["Keyboard and mouse", h.keys], ["Controller", h.pad]].filter(r => r[1]);
  page({
    url: `/guides/${id}/`, title: `${g.title}: ${G.search[0]} | Verdant Arcade`,
    desc: G.search[1],
    head: ADS + `<meta property="og:image" content="${SITE}${img(id)}">\n` + ld({ "@context": "https://schema.org", "@type": "VideoGame", name: g.title, description: g.desc, genre: g.category, url: `${SITE}/guides/${id}/`, image: SITE + img(id), gamePlatform: "Web browser", isAccessibleForFree: true, publisher: { "@type": "Organization", name: "Verdant Arcade", url: SITE + "/" } })
      + ld({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["Home", "/"], ["Guides", "/guides/"], [g.title, `/guides/${id}/`]].map(([name, u], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + u })) }),
    body: `<article class="article guide">
<p class="crumbs"><a href="/">Home</a> / <a href="/guides/">Guides</a> / ${esc(g.title)}</p>
<h1>${esc(g.title)}</h1>
<p class="lead">${G.intro}</p>
<div class="guide-cta"><a class="btn btn-primary" href="/#play-${id}">▶ Play ${esc(g.title)}</a></div>
<img class="guide-shot" src="${img(id)}" alt="${esc(g.title)} being played" width="1100" height="680">
<dl class="facts"><div><dt>Type</dt><dd>${esc(g.category)}</dd></div><div><dt>Best for</dt><dd>${G.best}</dd></div><div><dt>Play time</dt><dd>${G.time}</dd></div><div><dt>Works on</dt><dd>Phone, tablet and computer, free with no download</dd></div></dl>
<h2>The goal</h2>
<p>${esc(h.goal)}</p>
${sections(G.sections)}
<h2>Controls</h2>
<div class="controls">${controls.map(([n, l]) => `<div class="panel"><h3>${n}</h3><ul>${l.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}</div>
<div class="guide-cta"><a class="btn btn-primary" href="/#play-${id}">▶ Play ${esc(g.title)}</a></div>
</article>
<section><div class="section-head"><h2>More guides</h2><a href="/guides/" class="btn btn-ghost btn-sm">See all</a></div><div class="grid">${more.map(guideCard).join("")}</div></section>`
  });
}

/* ---------- share links: /play/<id>/ shows the game's own title and picture when posted, then opens the game ---------- */
for (const id of live) {
  const g = games[id], dir = path.join(root, "play", id), title = `${g.title}: play free in your browser`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | Verdant Arcade</title>
<meta name="description" content="${esc(g.desc)}">
<link rel="canonical" href="${SITE}/guides/${id}/">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}/play/${id}/">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(g.desc)}">
<meta property="og:site_name" content="Verdant Arcade">
<meta property="og:image" content="${SITE}${img(id)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico?v=3" sizes="16x16 32x32 48x48">
<link rel="icon" href="/icons/icon-192.png?v=3" sizes="192x192" type="image/png">
<script>location.replace("/#play-${id}");</script>
</head>
<body style="background:#0b0f0d;color:#e8f5ec;font:16px system-ui;padding:24px"><a style="color:#4ade80" href="/#play-${id}">Play ${esc(g.title)}</a></body>
</html>
`);
}

page({
  url: "/guides/", title: `All ${live.length} free browser games, with guides | Verdant Arcade`, head: ADS,
  desc: `How to play all ${live.length} games on Verdant Arcade, with controls, strategy and tips for each one.`,
  body: `<section><h1 class="page-h1">Game guides</h1>
<p class="lead2">Every game on Verdant Arcade has its own guide, with the controls, how scoring and upgrades work, and tips for getting further. Not sure where to start? Use the table to find one that suits your mood.</p>
<div class="table-wrap"><table><thead><tr><th scope="col">Game</th><th scope="col">Best for</th><th scope="col">Play time</th></tr></thead><tbody>${live.map(id => `<tr><td><a href="/guides/${id}/">${esc(games[id].title)}</a></td><td>${GUIDES[id].best}</td><td>${GUIDES[id].time}</td></tr>`).join("")}</tbody></table></div></section>
<section><div class="grid">${live.map(guideCard).join("")}</div></section>`
});

/* ---------- written pages ---------- */
const ctx = { games, live, charities: C.charities, criteria: C.vettingCriteria, esc, sections, count: live.length };
for (const p of PAGES) page({ ...p, body: p.body(ctx) });

page({
  url: "/updates/", title: "What's new | Verdant Arcade", desc: "New games, improvements and fixes on Verdant Arcade, newest first.",
  body: `<article class="article"><h1>What's new</h1><p class="lead">New games, improvements and fixes, newest first.</p>${UPDATES.map(([d, items]) => `<h2><time datetime="${d}">${new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</time></h2><ul>${items.map(x => `<li>${x}</li>`).join("")}</ul>`).join("\n")}</article>`
});

/* ---------- calendar file for the weekly game night ---------- */
{
  const two = n => String(n).padStart(2, "0"), local = new Date(Date.UTC(2026, 11, 27 + NIGHT.day, NIGHT.hour)), until = new Date(+local + NIGHT.minutes * 6e4); // December 27, 2026 was a Sunday
  const z = d => `${d.getUTCFullYear()}${two(d.getUTCMonth() + 1)}${two(d.getUTCDate())}T${two(d.getUTCHours())}${two(d.getUTCMinutes())}00`;
  if (NIGHT.zone !== "America/Los_Angeles") throw new Error("Update the time zone rules in the calendar file");
  fs.writeFileSync(path.join(root, "game-night/lantern-night.ics"), ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Verdant Arcade//Game night//EN",
    "BEGIN:VTIMEZONE", `TZID:${NIGHT.zone}`, "BEGIN:DAYLIGHT", "TZOFFSETFROM:-0800", "TZOFFSETTO:-0700", "TZNAME:PDT", "DTSTART:20070311T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU", "END:DAYLIGHT", "BEGIN:STANDARD", "TZOFFSETFROM:-0700", "TZOFFSETTO:-0800", "TZNAME:PST", "DTSTART:20071104T020000", "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU", "END:STANDARD", "END:VTIMEZONE",
    "BEGIN:VEVENT", "UID:lantern-night@verdantarcade.com", "DTSTAMP:20270101T000000Z", `DTSTART;TZID=${NIGHT.zone}:${z(local)}`, `DTEND;TZID=${NIGHT.zone}:${z(until)}`, `RRULE:FREQ=WEEKLY;BYDAY=${["SU", "MO", "TU", "WE", "TH", "FR", "SA"][NIGHT.day]}`,
    `SUMMARY:${NIGHT.name} in Emberglyph`, "DESCRIPTION:Light the lanterns together: https://verdantarcade.com/play/emberglyph/", "URL:https://verdantarcade.com/game-night/",
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${NIGHT.name} starts in 10 minutes`, "TRIGGER:-PT10M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n"));
}

/* ---------- guide list on the home page ---------- */
const list = `<!-- guides:start (written by tools/build-pages.mjs) -->
      <ul class="guide-list">${live.map(id => `<li><a href="/guides/${id}/"><b>${esc(games[id].title)}</b><span>${esc(games[id].desc)}</span></a></li>`).join("")}</ul>
      <!-- guides:end -->`;
const home = liveSrc.replace(/<!-- guides:start[\s\S]*?<!-- guides:end -->/, () => list);
fs.writeFileSync(path.join(root, "index.html"), home);
stamp("/", home);

/* ---------- sitemap ---------- */
const urls = ["/", "/guides/", ...live.map(id => `/guides/${id}/`), "/updates/", ...PAGES.filter(p => !p.noindex).map(p => p.url)];
fs.writeFileSync(path.join(root, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u}</loc><lastmod>${dates[u].changed}</lastmod></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync(datesFile, JSON.stringify(dates, null, 1) + "\n");
console.log(`Wrote ${urls.length} addresses for ${live.length} games.`);
