// Sends changed page addresses to IndexNow. Run by .github/workflows/indexnow.yml.
// BEFORE is the commit the site was on; without it, every page is sent.
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const SITE = "https://verdantarcade.com";
const entries = xml => new Map([...xml.matchAll(/<loc>([^<]+)<\/loc>(?:<lastmod>([^<]+))?/g)].map(m => [m[1], m[2] || ""]));
const sitemap = fs.readFileSync("sitemap.xml", "utf8");
const key = fs.readdirSync(".").find(f => /^[0-9a-f]{32}\.txt$/.test(f)).slice(0, -4);

let before = new Map();
if (/^[0-9a-f]{40}$/.test(process.env.BEFORE || "")) {
  try { before = entries(execFileSync("git", ["show", `${process.env.BEFORE}:sitemap.xml`], { encoding: "utf8" })); }
  catch { console.log("No earlier sitemap to compare with, sending every page."); }
}
const now = entries(sitemap);
// Removed pages are sent too, so engines drop them.
const urlList = [...now].filter(([u, d]) => before.get(u) !== d).map(([u]) => u).concat([...before.keys()].filter(u => !now.has(u)));
if (!urlList.length) { console.log("No pages changed."); process.exit(0); }

// Cloudflare takes a minute or two to publish. Wait until the live site has this sitemap.
const text = async url => { const r = await fetch(`${url}?t=${Date.now()}`); return r.ok ? (await r.text()).trim() : `HTTP ${r.status}`; };
for (let i = 0; ; i++) {
  const [map, k] = await Promise.all([text(`${SITE}/sitemap.xml`), text(`${SITE}/${key}.txt`)]).catch(e => [String(e), ""]);
  if (map === sitemap.trim() && k === key) break;
  if (i === 36) throw new Error(`The live site never showed this sitemap and key. Sitemap starts: ${map.slice(0, 80)}`);
  await new Promise(r => setTimeout(r, 15000));
}

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}/${key}.txt`, urlList })
});
console.log(`IndexNow answered ${res.status} for ${urlList.length} pages:\n${urlList.join("\n")}\n${await res.text()}`);
if (![200, 202].includes(res.status)) process.exit(1);
