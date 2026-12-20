/* Rewild — an idle / incremental game about bringing dead land back to life.
 * Tap the land to grow Life. Spend Life on species that grow more Life on their own:
 * moss → wildflowers → bees → shrubs → trees → songbirds → deer → streams → wolves → old-growth forest.
 * The landscape visibly fills in as you go. Catch golden butterflies, buy upgrades, earn Life while away,
 * and "replant" into a new region for Seeds that boost everything forever. */
(function () {
  const U = GG.util, SAVE = "va_rewild";
  const SP = [
    { id: "moss", n: "Moss", i: "🟩", c: 15, p: 0.2, d: "Soft green carpets that hold the soil together." },
    { id: "flower", n: "Wildflowers", i: "🌼", c: 110, p: 1.2, d: "Colour returns, and pollinators notice." },
    { id: "bee", n: "Bees", i: "🐝", c: 1200, p: 8, d: "Busy pollinators spread the flowers further." },
    { id: "shrub", n: "Shrubs", i: "🌿", c: 13000, p: 47, d: "Shelter for small creatures and seeds." },
    { id: "tree", n: "Trees", i: "🌳", c: 140000, p: 260, d: "Shade, roots and clean air." },
    { id: "bird", n: "Songbirds", i: "🐦", c: 1.5e6, p: 1400, d: "They carry seeds across the whole valley." },
    { id: "deer", n: "Deer", i: "🦌", c: 2e7, p: 7800, d: "Grazers that keep the meadow open." },
    { id: "stream", n: "Streams", i: "💧", c: 3.3e8, p: 44000, d: "Water returns and everything drinks." },
    { id: "wolf", n: "Wolves", i: "🐺", c: 5.1e9, p: 260000, d: "Top predators bring the whole system into balance." },
    { id: "forest", n: "Old-growth Forest", i: "🌲", c: 7.5e10, p: 1.6e6, d: "Centuries of life, all at once." }
  ];
  const TIERS = [10, 25, 50, 100, 150, 200];
  const REGIONS = [
    { n: "Barren Valley", sky: ["#7dd3fc", "#bae6fd"], dead: "#8b7d6b", alive: "#4ade80", hill: ["#a3a3a3", "#16a34a"] },
    { n: "Dry Wetlands", sky: ["#93c5fd", "#e0f2fe"], dead: "#9c8f72", alive: "#34d399", hill: ["#a8a29e", "#059669"] },
    { n: "Scarred Mountains", sky: ["#a5b4fc", "#e0e7ff"], dead: "#78716c", alive: "#86efac", hill: ["#94a3b8", "#15803d"] },
    { n: "Faded Savanna", sky: ["#fdba74", "#fef3c7"], dead: "#b49a6a", alive: "#bef264", hill: ["#c2a878", "#65a30d"] },
    { n: "Lost Rainforest", sky: ["#5eead4", "#ccfbf1"], dead: "#7c6f5c", alive: "#22c55e", hill: ["#8b8378", "#166534"] }
  ];
  const ACH = [
    { id: "t100", t: "Tap the land 100 times", f: s => s.taps >= 100 }, { id: "l1k", t: "Grow 1,000 Life", f: s => s.total >= 1e3 },
    { id: "l1m", t: "Grow 1 million Life", f: s => s.total >= 1e6 }, { id: "l1b", t: "Grow 1 billion Life", f: s => s.total >= 1e9 },
    { id: "bee10", t: "Own 10 Bees", f: s => s.own.bee >= 10 }, { id: "tree25", t: "Own 25 Trees", f: s => s.own.tree >= 25 },
    { id: "wolf", t: "Bring back the wolves", f: s => s.own.wolf >= 1 }, { id: "forest", t: "Grow an old-growth forest", f: s => s.own.forest >= 1 },
    { id: "fly5", t: "Catch 5 golden butterflies", f: s => s.flies >= 5 }, { id: "rep", t: "Replant your first region", f: s => s.replants >= 1 },
    { id: "all", t: "Own every species", f: s => SP.every(p => s.own[p.id] > 0) }, { id: "ps1k", t: "Reach 1,000 Life per second", f: s => s.lastLps >= 1e3 }
  ];
  const SUF = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
  const fmt = n => { if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toLocaleString(); let i = 0; while (n >= 1000 && i < SUF.length - 1) { n /= 1000; i++; } return (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)) + SUF[i]; };
  const fresh = () => ({ v: 1, life: 0, total: 0, all: 0, taps: 0, own: Object.fromEntries(SP.map(p => [p.id, 0])), up: {}, tapUp: 0, seeds: 0, replants: 0, region: 0, flies: 0, ach: {}, last: Date.now(), lastLps: 0 });
  const load = () => { try { const d = JSON.parse(localStorage.getItem(SAVE) || "null"); if (d && d.v === 1) { const f = fresh(); return Object.assign(f, d, { own: Object.assign(f.own, d.own) }); } } catch (e) {} return fresh(); };
  const save = s => { try { s.last = Date.now(); localStorage.setItem(SAVE, JSON.stringify(s)); } catch (e) {} };

  function mult(s, id) { let m = 1; for (const t of TIERS) if (s.up[id + t]) m *= 2; return m; }
  function seedBonus(s) { return 1 + s.seeds * 0.05; }
  function achBonus(s) { return 1 + Object.keys(s.ach).length * 0.02; }
  function lps(s, boost = 1) { let t = 0; for (const p of SP) t += s.own[p.id] * p.p * mult(s, p.id); return t * seedBonus(s) * achBonus(s) * boost; }
  function tapVal(s, boost) { return (1 + s.tapUp * 2) * seedBonus(s) * Math.pow(2, Math.floor(s.tapUp / 5)) + lps(s, boost) * 0.02 * Math.min(5, s.tapUp); }
  const cost = (p, n) => p.c * Math.pow(1.15, n);
  const costN = (p, have, k) => { let t = 0; for (let i = 0; i < k; i++) t += cost(p, have + i); return t; };
  const maxBuy = (p, have, life) => { let k = 0, t = 0; while (k < 1000) { const c = cost(p, have + k); if (t + c > life) break; t += c; k++; } return k; };
  const upCost = (p, tier) => p.c * tier * 6 * Math.pow(1.6, TIERS.indexOf(tier));
  const tapCost = n => 50 * Math.pow(4.2, n);
  const seedsFor = total => Math.floor(Math.cbrt(total / 1e8));

  GG.registerGame({
    id: "rewild", title: "Rewild", category: "Puzzle", tags: ["idle", "incremental", "clicker", "nature", "relaxing"],
    desc: "Bring a dead valley back to life. Tap to grow, then fill the land with moss, flowers, bees, trees, birds, deer, rivers and wolves, and watch it bloom. It keeps growing even while you're away.",
    w: 960, h: 600, fill: 620, minScale: 0.75, featured: true, pad: "cursor", music: "calm",
    howto: {
      goal: "Tap the land to grow 🌱 Life, then spend it on species that grow Life for you. Every species brings the landscape further back to life. Rewild keeps growing while you're away (at half speed, for up to 8 hours).",
      touch: ["Tap the landscape to grow Life", "Tap a species to buy it, and switch between ×1, ×10 and Max", "Catch the golden butterfly when it flies past!", "Drag the shop list to scroll"],
      keys: ["Click the land or press Space to grow Life", "Keys 1–9 and 0 buy a species", "B switches ×1 / ×10 / Max"],
      pad: ["Stick moves the cursor, A taps"],
      tips: ["Owning 10, 25, 50 and 100 of a species unlocks ×2 upgrades", "Replanting resets your valley but gives Seeds: each Seed adds +5% to everything, forever", "Achievements each add +2% Life"]
    },
    thumb(ctx, w, h, t) {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#7dd3fc"); g.addColorStop(1, "#d9f99d"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(w * 0.8, h * 0.22, h * 0.1, 0, 7); ctx.fill();
      ctx.fillStyle = "#a3a3a3"; ctx.beginPath(); ctx.moveTo(0, h * 0.62); ctx.quadraticCurveTo(w * 0.3, h * 0.45, w * 0.55, h * 0.6); ctx.lineTo(w * 0.55, h); ctx.lineTo(0, h); ctx.fill();
      ctx.fillStyle = "#22c55e"; ctx.beginPath(); ctx.moveTo(w * 0.35, h * 0.64); ctx.quadraticCurveTo(w * 0.7, h * 0.42, w, h * 0.56); ctx.lineTo(w, h); ctx.lineTo(w * 0.35, h); ctx.fill();
      const sc = h / 200;
      for (const [x, y, s] of [[0.62, 0.62, 1.1], [0.78, 0.55, 1.3], [0.9, 0.62, 1]]) drawTree(ctx, w * x, h * y, s * sc);
      for (let i = 0; i < 14; i++) { ctx.fillStyle = ["#f472b6", "#facc15", "#fff"][i % 3]; ctx.beginPath(); ctx.arc(w * (0.45 + (i * 0.037) % 0.5), h * (0.78 + (i % 4) * 0.04), 2.4 * sc, 0, 7); ctx.fill(); }
      drawDeer(ctx, w * 0.7, h * 0.82, sc * 1.1, t);
      drawButterfly(ctx, w * 0.3 + Math.sin(t * 2) * 10, h * 0.35 + Math.cos(t * 3) * 6, sc * 1.6, t, true);
      U.text(ctx, "🌱", w * 0.18, h * 0.82, 28 * sc, "#fff", "center");
    },
    create(canvas, ctx, api) {
      const fx = GG.FX();
      let s = load(), tab = 0, buyMode = 0, scroll = 0, scrollV = 0, drag = null, ui = [], toast = [], floaters = [], boost = 1, boostT = 0, fly = null, flyT = 40 + Math.random() * 40, saveT = 0, sparkles = [], away = null;
      // offline earnings
      { const secs = Math.min(8 * 3600, Math.max(0, (Date.now() - (s.last || Date.now())) / 1000)); const gain = lps(s) * secs * 0.5; if (gain > 1 && secs > 30) { s.life += gain; s.total += gain; s.all += gain; away = { secs, gain, t: 6 }; } }
      const W = () => api.w, H = () => api.h;
      const wide = () => W() > H() * 1.15;
      const layout = () => { const w = W(), h = H(); if (wide()) { const sw = Math.min(380, w * 0.42); return { land: { x: 0, y: 46, w: w - sw, h: h - 46 }, shop: { x: w - sw, y: 46, w: sw, h: h - 46 } }; } const lh = Math.round((h - 46) * 0.46); return { land: { x: 0, y: 46, w, h: lh }, shop: { x: 0, y: 46 + lh, w, h: h - 46 - lh } }; };
      const say = (t, c = "#fef3c7") => { toast.push({ t, c, a: 3.5 }); if (toast.length > 3) toast.shift(); };
      const R = GG.seeded(99); const spots = Array.from({ length: 400 }, () => ({ x: R(), y: R(), r: R(), k: Math.floor(R() * 6) }));

      function doTap(px, py) {
        const v = tapVal(s, boost); s.life += v; s.total += v; s.all += v; s.taps++;
        floaters.push({ x: px, y: py, t: 1, txt: "+" + fmt(v) });
        for (let i = 0; i < 5; i++) sparkles.push({ x: px, y: py, vx: U.rand(-60, 60), vy: U.rand(-110, -30), t: 0.7, c: ["#86efac", "#fde047", "#f9a8d4"][i % 3] });
        GG.sfx("pop", { pitch: 1 + Math.random() * 0.4, gap: 40 });
      }
      function buy(i) {
        const p = SP[i], have = s.own[p.id], k = buyMode === 0 ? 1 : buyMode === 1 ? 10 : Math.max(1, maxBuy(p, have, s.life)), c = costN(p, have, k);
        if (s.life < c) { GG.sfx("hurt", { gap: 150 }); return; }
        s.life -= c; s.own[p.id] += k; GG.sfx(k > 1 ? "level" : "build", { gap: 60 });
        if (have === 0) say(`${p.i} ${p.n} have returned to the ${REGIONS[s.region % REGIONS.length].n}!`, "#bbf7d0");
      }
      function upgrades() {
        const out = [];
        out.push({ key: "tap", n: `Green Thumb ${s.tapUp + 1}`, i: "👆", d: s.tapUp < 5 ? "Taps grow more, plus a share of your Life/sec" : "Taps grow even more", c: tapCost(s.tapUp), buy: () => { s.tapUp++; } });
        for (const p of SP) for (const t of TIERS) if (!s.up[p.id + t] && s.own[p.id] >= t) out.push({ key: p.id + t, n: `${p.n} ×2`, i: p.i, d: `Own ${t}: ${p.n} grow twice as much`, c: upCost(p, t), buy: () => { s.up[p.id + t] = 1; } });
        return out.sort((a, b) => a.c - b.c).slice(0, 12);
      }
      function replant() {
        const sd = seedsFor(s.all) - s.seeds; if (sd < 1) return;
        let ok = true; try { ok = window.confirm(`Replant into a new region? Your species and Life reset, but you keep ${sd} new Seed${sd > 1 ? "s" : ""} (+${sd * 5}% to everything, forever).`); } catch (e) {}
        if (!ok) return;
        const keep = { seeds: s.seeds + sd, replants: s.replants + 1, region: s.region + 1, flies: s.flies, ach: s.ach, taps: s.taps, all: s.all };
        s = Object.assign(fresh(), keep); tab = 0; scroll = 0; save(s);
        say(`🌱 Welcome to the ${REGIONS[s.region % REGIONS.length].n}! Seeds: ${s.seeds}`, "#fde047"); GG.sfx("win");
      }

      // ---- input ----
      const offPtr = GG.pointer(canvas, api, {
        down(p) {
          for (let i = ui.length - 1; i >= 0; i--) { const r = ui[i]; if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { if (r.scroll) { drag = { y: p.y, s: scroll, moved: false, fn: r.fn }; return; } r.fn(); return; } }
          const L = layout().land; if (fly && Math.hypot(p.x - fly.x, p.y - fly.y) < 34) { catchFly(); return; }
          if (p.x >= L.x && p.x <= L.x + L.w && p.y >= L.y && p.y <= L.y + L.h) doTap(p.x, p.y);
        },
        move(p) { if (drag) { if (Math.abs(p.y - drag.y) > 6) drag.moved = true; if (drag.moved) { const ns = drag.s - (p.y - drag.y); scrollV = scroll - ns; scroll = ns; } } },
        up() { if (drag && !drag.moved && drag.fn) drag.fn(); drag = null; }
      });
      const wheel = e => { e.preventDefault(); scroll += e.deltaY * 0.6; };
      canvas.addEventListener("wheel", wheel, { passive: false });
      function catchFly() {
        const r = Math.random(); if (r < 0.5) { boost = 7; boostT = 30; say("🦋 Golden butterfly! ×7 Life for 30 seconds!", "#fde047"); }
        else { const g = Math.max(lps(s) * 900, tapVal(s, 1) * 200); s.life += g; s.total += g; s.all += g; say(`🦋 Golden butterfly! +${fmt(g)} Life`, "#fde047"); }
        s.flies++; for (let i = 0; i < 20; i++) sparkles.push({ x: fly.x, y: fly.y, vx: U.rand(-120, 120), vy: U.rand(-120, 60), t: 1, c: "#fde047" }); fly = null; GG.sfx("star");
      }

      // ---- loop ----
      api.loop((dt, time) => {
        const tp = k => api.taps.has(k);
        if (tp(" ") || tp("enter")) { const L = layout().land; doTap(L.x + L.w / 2 + U.rand(-60, 60), L.y + L.h * 0.6 + U.rand(-30, 30)); }
        ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].forEach((k, i) => { if (tp(k)) buy(i); });
        if (tp("b")) buyMode = (buyMode + 1) % 3;
        const rate = lps(s, boost); s.life += rate * dt; s.total += rate * dt; s.all += rate * dt; s.lastLps = rate;
        if (boostT > 0) { boostT -= dt; if (boostT <= 0) boost = 1; }
        flyT -= dt; if (!fly && flyT <= 0) { const L = layout().land; fly = { x: L.x - 20, y: L.y + L.h * 0.3, vx: 70 + Math.random() * 40, ph: 0, life: 14, L }; flyT = 60 + Math.random() * 80; }
        if (fly) { fly.ph += dt; fly.x += fly.vx * dt; fly.y = fly.L.y + fly.L.h * (0.25 + 0.15 * Math.sin(fly.ph * 1.7)); fly.life -= dt; if (fly.life <= 0 || fly.x > fly.L.x + fly.L.w + 30) fly = null; }
        if (!drag) { scroll -= scrollV; scrollV *= 0.9; if (Math.abs(scrollV) < 0.2) scrollV = 0; }
        for (const a of ACH) if (!s.ach[a.id] && a.f(s)) { s.ach[a.id] = 1; say(`🏆 ${a.t}! +2% Life`, "#fde047"); GG.sfx("win"); }
        saveT += dt; if (saveT > 10) { saveT = 0; save(s); }
        api.score(Math.floor(Math.log10(1 + s.all) * 100 + s.seeds * 50));
        draw(dt, time);
      });

      // ---- drawing ----
      const rr = (x, y, w, h, r) => U.rr(ctx, x, y, w, h, r);
      function draw(dt, t) {
        const w = W(), h = H(), Lo = layout(), L = Lo.land, S = Lo.shop; ui = [];
        fx.begin(ctx, dt);
        landscape(L, t);
        // header
        ctx.fillStyle = "rgba(6,20,13,.85)"; ctx.fillRect(0, 0, w, 46);
        U.text(ctx, `🌱 ${fmt(s.life)}`, 12, 16, 18, "#bbf7d0", "left", 800);
        U.text(ctx, `${fmt(lps(s, boost))} / sec${boost > 1 ? `  ×${boost} 🦋 ${Math.ceil(boostT)}s` : ""}`, 12, 35, 12, boost > 1 ? "#fde047" : "#c9d6cd", "left", 600);
        const reg = REGIONS[s.region % REGIONS.length]; U.text(ctx, `${reg.n}${s.seeds ? ` · 🌰 ${s.seeds} seeds (+${s.seeds * 5}%)` : ""}`, w - 12, 23, Math.min(13, w / 34), "#f3ecd8", "right", 700);
        shop(S, t);
        // floaters / sparkles
        for (let i = floaters.length - 1; i >= 0; i--) { const f = floaters[i]; f.t -= dt; f.y -= 40 * dt; if (f.t <= 0) { floaters.splice(i, 1); continue; } ctx.globalAlpha = Math.min(1, f.t * 1.5); U.text(ctx, f.txt, f.x, f.y, 16, "#fff", "center", 800); ctx.globalAlpha = 1; }
        for (let i = sparkles.length - 1; i >= 0; i--) { const p = sparkles[i]; p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 200 * dt; if (p.t <= 0) { sparkles.splice(i, 1); continue; } ctx.globalAlpha = Math.min(1, p.t * 2); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
        if (fly) drawButterfly(ctx, fly.x, fly.y, 1.6, t, true);
        let ty = L.y + 30; for (let i = toast.length - 1; i >= 0; i--) { const q = toast[i]; q.a -= dt; if (q.a <= 0) { toast.splice(i, 1); continue; } ctx.globalAlpha = Math.min(1, q.a); ctx.font = "700 13px system-ui"; const tw = Math.min(L.w - 20, ctx.measureText(q.t).width); ctx.fillStyle = "rgba(6,20,13,.82)"; ctx.fillRect(L.x + L.w / 2 - tw / 2 - 10, ty - 13, tw + 20, 25); U.text(ctx, q.t, L.x + L.w / 2, ty, 13, q.c, "center", 700); ctx.globalAlpha = 1; ty += 29; }
        if (away) { away.t -= dt; if (away.t > 0) { ctx.globalAlpha = Math.min(1, away.t); const bw = Math.min(L.w - 30, 340); ctx.fillStyle = "rgba(6,20,13,.9)"; rr(L.x + L.w / 2 - bw / 2, L.y + L.h / 2 - 34, bw, 68, 12); ctx.fill(); const hrs = away.secs / 3600; U.text(ctx, "While you were away…", L.x + L.w / 2, L.y + L.h / 2 - 12, 14, "#c9d6cd", "center", 600); U.text(ctx, `+${fmt(away.gain)} Life (${hrs >= 1 ? hrs.toFixed(1) + " h" : Math.round(away.secs / 60) + " min"})`, L.x + L.w / 2, L.y + L.h / 2 + 12, 17, "#bbf7d0", "center", 800); ctx.globalAlpha = 1; } else away = null; }
        fx.draw(ctx, dt); fx.end(ctx, w, h, dt);
      }
      function landscape(L, t) {
        const reg = REGIONS[s.region % REGIONS.length], o = s.own;
        const lifeLvl = Math.min(1, Math.log10(1 + lps(s)) / 6.5); // how alive the land looks
        ctx.save(); ctx.beginPath(); ctx.rect(L.x, L.y, L.w, L.h); ctx.clip();
        const g = ctx.createLinearGradient(0, L.y, 0, L.y + L.h); g.addColorStop(0, mix("#9ca3af", reg.sky[0], lifeLvl)); g.addColorStop(1, mix("#d6d3d1", reg.sky[1], lifeLvl)); ctx.fillStyle = g; ctx.fillRect(L.x, L.y, L.w, L.h);
        ctx.fillStyle = `rgba(254,240,138,${0.4 + lifeLvl * 0.5})`; ctx.beginPath(); ctx.arc(L.x + L.w * 0.82, L.y + L.h * 0.2, Math.min(L.w, L.h) * 0.07, 0, 7); ctx.fill();
        // clouds
        for (let i = 0; i < 4; i++) { const cx = L.x + ((i * 0.3 + t * 0.008 * (1 + i * 0.3)) % 1.3 - 0.15) * L.w, cy = L.y + L.h * (0.12 + i * 0.07); ctx.fillStyle = `rgba(255,255,255,${0.5 + lifeLvl * 0.3})`; ctx.beginPath(); ctx.ellipse(cx, cy, 34, 10, 0, 0, 7); ctx.ellipse(cx + 18, cy - 6, 20, 10, 0, 0, 7); ctx.fill(); }
        // far hills
        const hill = (base, amp, col, ph) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(L.x, L.y + L.h); for (let x = 0; x <= L.w; x += 12) ctx.lineTo(L.x + x, L.y + L.h * base - Math.sin(x / L.w * 5 + ph) * amp - Math.sin(x / L.w * 13 + ph * 2) * amp * 0.3); ctx.lineTo(L.x + L.w, L.y + L.h); ctx.fill(); };
        hill(0.5, L.h * 0.08, mix(reg.hill[0], mix(reg.hill[1], "#bbf7d0", 0.35), lifeLvl * 0.9), 1);
        // forest silhouette on far hill
        if (o.forest > 0) { const n = Math.min(60, 8 + o.forest * 4); for (let i = 0; i < n; i++) { const x = L.x + (i / n) * L.w + (spots[i].r - 0.5) * 12, y = L.y + L.h * 0.5 - Math.sin((x - L.x) / L.w * 5 + 1) * L.h * 0.08 - Math.sin((x - L.x) / L.w * 13 + 2) * L.h * 0.024; ctx.fillStyle = i % 2 ? "#14532d" : "#166534"; ctx.beginPath(); ctx.moveTo(x - 7, y + 4); ctx.lineTo(x, y - 20 - spots[i].r * 10); ctx.lineTo(x + 7, y + 4); ctx.fill(); } }
        hill(0.66, L.h * 0.06, mix(reg.dead, reg.alive, Math.min(1, lifeLvl * 1.1)), 3);
        const gy = L.y + L.h * 0.66;
        // stream
        if (o.stream > 0) { ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = Math.min(16, 5 + o.stream); ctx.lineCap = "round"; ctx.beginPath(); for (let i = 0; i <= 20; i++) { const yy = gy + (L.y + L.h - gy) * i / 20, xx = L.x + L.w * 0.32 + Math.sin(i * 0.6) * 30 + i * 6; i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 1.5; for (let i = 0; i < 6; i++) { const k = ((t * 0.15 + i / 6) % 1) * 20, yy = gy + (L.y + L.h - gy) * k / 20, xx = L.x + L.w * 0.32 + Math.sin(k * 0.6) * 30 + k * 6; ctx.beginPath(); ctx.moveTo(xx - 3, yy); ctx.lineTo(xx + 3, yy); ctx.stroke(); } }
        // ground decorations by species count (deterministic spots)
        const count = (n, cap, k = 1) => Math.min(cap, Math.ceil(Math.sqrt(n) * k * 3));
        const put = (n, off, fn) => { for (let i = 0; i < n; i++) { const sp = spots[(i * 7 + off * 41) % spots.length]; fn(L.x + sp.x * L.w, gy + 6 + sp.y * (L.y + L.h - gy - 10), sp, i); } };
        if (o.moss) put(count(o.moss, 70, 1.5), 1, (x, y, sp) => { ctx.fillStyle = sp.r < 0.5 ? "#4d7c0f" : "#65a30d"; ctx.beginPath(); ctx.ellipse(x, y, 10 + sp.r * 8, 3 + sp.r * 2, 0, 0, 7); ctx.fill(); });
        const objs = [];
        if (o.shrub) put(count(o.shrub, 26), 2, (x, y, sp) => objs.push({ y, d: () => { ctx.fillStyle = "#15803d"; ctx.beginPath(); ctx.arc(x - 5, y - 5, 7, 0, 7); ctx.arc(x + 5, y - 5, 7, 0, 7); ctx.arc(x, y - 10, 8, 0, 7); ctx.fill(); ctx.fillStyle = "#22c55e"; ctx.beginPath(); ctx.arc(x - 2, y - 12, 4, 0, 7); ctx.fill(); } }));
        if (o.tree) put(count(o.tree, 22), 3, (x, y, sp) => objs.push({ y, d: () => drawTree(ctx, x, y, 0.8 + sp.r * 0.7) }));
        if (o.flower) put(count(o.flower, 80, 1.6), 4, (x, y, sp, i) => objs.push({ y, d: () => { ctx.strokeStyle = "#15803d"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 6); ctx.stroke(); ctx.fillStyle = ["#f472b6", "#facc15", "#fff", "#c084fc", "#fb923c", "#60a5fa"][sp.k]; ctx.beginPath(); ctx.arc(x, y - 7 + Math.sin(t * 2 + i) * 0.6, 2.6, 0, 7); ctx.fill(); } }));
        if (o.deer) put(count(o.deer, 8, 0.6), 5, (x, y, sp, i) => { const wx = L.x + ((sp.x + t * 0.006 * (sp.r - 0.4)) % 1 + 1) % 1 * L.w; objs.push({ y, d: () => drawDeer(ctx, wx, y, 0.9 + sp.r * 0.3, t + i, sp.r - 0.4 > 0 ? 1 : -1) }); });
        if (o.wolf) put(count(o.wolf, 5, 0.5), 6, (x, y, sp, i) => { const wx = L.x + ((sp.y + t * 0.01) % 1) * L.w; objs.push({ y, d: () => drawWolf(ctx, wx, y, 0.9, t + i) }); });
        objs.sort((a, b) => a.y - b.y); for (const ob of objs) ob.d();
        if (o.bee) for (let i = 0; i < count(o.bee, 18, 0.8); i++) { const x = L.x + L.w * (0.1 + ((i * 0.137 + t * 0.03 * (1 + i % 3 * 0.3)) % 0.8)), y = gy + 10 + Math.sin(t * 3 + i) * 14 + (i % 4) * 10; ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.ellipse(x, y, 3, 2, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#111"; ctx.fillRect(x - 0.5, y - 2, 1, 4); ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.ellipse(x, y - 3 + Math.sin(t * 40 + i) * 0.8, 2, 1.4, 0, 0, 7); ctx.fill(); }
        if (o.bird) for (let i = 0; i < count(o.bird, 12, 0.7); i++) { const x = L.x + ((i * 0.21 + t * 0.04 * (1 + (i % 3) * 0.2)) % 1.2 - 0.1) * L.w, y = L.y + L.h * (0.15 + (i % 5) * 0.05) + Math.sin(t * 2 + i) * 6, f = Math.sin(t * 9 + i) * 4; ctx.strokeStyle = "#1f2937"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - 6, y - f); ctx.quadraticCurveTo(x - 3, y - 2, x, y); ctx.quadraticCurveTo(x + 3, y - 2, x + 6, y - f); ctx.stroke(); }
        // dead-land cracks fade as life grows
        if (lifeLvl < 0.6) { ctx.strokeStyle = `rgba(68,64,60,${0.5 * (1 - lifeLvl / 0.6)})`; ctx.lineWidth = 1; for (let i = 0; i < 14; i++) { const sp = spots[200 + i], x = L.x + sp.x * L.w, y = gy + 10 + sp.y * (L.y + L.h - gy - 16); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 8, y + 3); ctx.lineTo(x + 14, y - 1); ctx.stroke(); } }
        if (s.life < 15 && s.taps < 5) { U.text(ctx, "👆 Tap the land to grow life", L.x + L.w / 2, L.y + L.h * 0.82, 16, "#fff", "center", 800); }
        ctx.restore();
      }
      function shop(S, t) {
        ctx.fillStyle = "#0c1a12"; ctx.fillRect(S.x, S.y, S.w, S.h);
        const tabs = ["🌱 Species", "⬆️ Upgrades", "🌰 Replant"], tw = S.w / 3;
        tabs.forEach((n, i) => { const on = tab === i; ctx.fillStyle = on ? "#14532d" : "#0f2418"; ctx.fillRect(S.x + i * tw, S.y, tw - 1, 34); U.text(ctx, n, S.x + i * tw + tw / 2, S.y + 17, Math.min(13, tw / 8), on ? "#bbf7d0" : "#9ca3af", "center", 700); ui.push({ x: S.x + i * tw, y: S.y, w: tw, h: 34, fn: () => { tab = i; scroll = 0; GG.sfx("click"); } }); });
        const top = S.y + 34; let list = [], rowH = 58;
        if (tab === 0) {
          const modes = ["×1", "×10", "Max"]; U.text(ctx, "Buy:", S.x + 10, top + 16, 12, "#9ca3af", "left", 600);
          modes.forEach((m, i) => { const x = S.x + 46 + i * 52; ctx.fillStyle = buyMode === i ? "#22c55e" : "#1f3a2a"; rr(x, top + 5, 46, 22, 6); ctx.fill(); U.text(ctx, m, x + 23, top + 16, 12, buyMode === i ? "#052e16" : "#d1fae5", "center", 800); ui.push({ x, y: top + 5, w: 46, h: 22, fn: () => { buyMode = i; GG.sfx("click"); } }); });
          list = SP.map((p, i) => ({ p, i })).filter(({ i }) => i === 0 || s.own[SP[i - 1].id] > 0 || s.own[SP[i].id] > 0);
          const nextLocked = SP.find((p, i) => i > 0 && !s.own[p.id] && !s.own[SP[i - 1].id]);
          if (nextLocked) list.push({ locked: nextLocked });
        } else if (tab === 1) list = upgrades();
        const y0 = top + (tab === 0 ? 32 : 6), vh = S.y + S.h - y0, total = tab === 2 ? 0 : list.length * rowH;
        scroll = U.clamp(scroll, 0, Math.max(0, total - vh + 8));
        ctx.save(); ctx.beginPath(); ctx.rect(S.x, y0, S.w, vh); ctx.clip();
        if (tab === 0) list.forEach((it, k) => {
          const y = y0 + k * rowH - scroll; if (y < y0 - rowH || y > S.y + S.h) return;
          if (it.locked) { ctx.fillStyle = "#0f2418"; rr(S.x + 8, y + 4, S.w - 16, rowH - 8, 10); ctx.fill(); U.text(ctx, "❓ ???", S.x + 22, y + rowH / 2, 15, "#4b5563", "left", 800); U.text(ctx, "Own the species above to discover it", S.x + 90, y + rowH / 2, 11, "#4b5563", "left", 600); return; }
          const { p, i } = it, have = s.own[p.id], k2 = buyMode === 0 ? 1 : buyMode === 1 ? 10 : Math.max(1, maxBuy(p, have, s.life)), c = costN(p, have, k2), can = s.life >= c;
          ctx.fillStyle = can ? "#14532d" : "#10261a"; rr(S.x + 8, y + 4, S.w - 16, rowH - 8, 10); ctx.fill();
          if (can) { ctx.strokeStyle = "rgba(134,239,172,.5)"; ctx.lineWidth = 1.5; ctx.stroke(); }
          ctx.font = "26px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(p.i, S.x + 32, y + rowH / 2);
          U.text(ctx, p.n, S.x + 56, y + 20, 14, can ? "#f0fdf4" : "#9ca3af", "left", 800);
          U.text(ctx, `${fmt(p.p * mult(s, p.id) * seedBonus(s) * achBonus(s))}/s each`, S.x + 56, y + 38, 11, "#86efac", "left", 600);
          U.text(ctx, `🌱 ${fmt(c)}${k2 > 1 ? ` (×${k2})` : ""}`, S.x + S.w - 60, y + 20, 13, can ? "#fde68a" : "#6b7280", "right", 800);
          U.text(ctx, String(have), S.x + S.w - 22, y + rowH / 2, 20, "#bbf7d0", "right", 800);
          ui.push({ x: S.x, y: Math.max(y, y0), w: S.w, h: Math.min(rowH, y + rowH - Math.max(y, y0)), scroll: 1, fn: () => buy(i) });
        });
        if (tab === 1) { if (!list.length) U.text(ctx, "Own 10 of a species to unlock its first upgrade.", S.x + S.w / 2, y0 + 30, 12, "#9ca3af", "center", 600);
          list.forEach((u, k) => { const y = y0 + k * rowH - scroll, can = s.life >= u.c; ctx.fillStyle = can ? "#14532d" : "#10261a"; rr(S.x + 8, y + 4, S.w - 16, rowH - 8, 10); ctx.fill();
            ctx.font = "24px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(u.i, S.x + 32, y + rowH / 2);
            U.text(ctx, u.n, S.x + 56, y + 20, 14, can ? "#f0fdf4" : "#9ca3af", "left", 800); U.text(ctx, u.d, S.x + 56, y + 38, 11, "#86efac", "left", 600);
            U.text(ctx, `🌱 ${fmt(u.c)}`, S.x + S.w - 16, y + 20, 13, can ? "#fde68a" : "#6b7280", "right", 800);
            ui.push({ x: S.x, y: Math.max(y, y0), w: S.w, h: rowH, scroll: 1, fn: () => { if (s.life < u.c) { GG.sfx("hurt", { gap: 150 }); return; } s.life -= u.c; u.buy(); GG.sfx("level"); } }); }); }
        if (tab === 2) {
          const sd = seedsFor(s.all) - s.seeds, cx = S.x + S.w / 2; let y = y0 + 24;
          U.text(ctx, "🌰 Replant", cx, y, 18, "#fde68a", "center", 800); y += 28;
          const lines = ["Your valley is healthy enough to spread its seeds.", "Replanting starts a NEW region from scratch,", "but every Seed adds +5% Life forever.", "", `Seeds owned: ${s.seeds}  (+${s.seeds * 5}%)`, `Achievements: ${Object.keys(s.ach).length}/${ACH.length}  (+${Object.keys(s.ach).length * 2}%)`];
          lines.forEach(l => { U.text(ctx, l, cx, y, 12, "#c9d6cd", "center", 600); y += 18; });
          y += 8; const can = sd >= 1, bw = Math.min(260, S.w - 30);
          ctx.fillStyle = can ? "#ca8a04" : "#292524"; rr(cx - bw / 2, y, bw, 44, 12); ctx.fill();
          U.text(ctx, can ? `Replant for ${sd} Seed${sd > 1 ? "s" : ""}` : "Not ready yet", cx, y + 22, 15, can ? "#1c1917" : "#78716c", "center", 800);
          if (can) ui.push({ x: cx - bw / 2, y, w: bw, h: 44, fn: replant });
          y += 62; const need = Math.pow(seedsFor(s.all) + 1, 3) * 1e8;
          U.text(ctx, `Next Seed at ${fmt(need)} total Life (you have ${fmt(s.all)})`, cx, y, 11, "#9ca3af", "center", 600);
          y += 26; ACH.forEach((a, i) => { if (y + i * 16 < S.y + S.h - 8) U.text(ctx, `${s.ach[a.id] ? "🏆" : "▫️"} ${a.t}`, S.x + 20, y + i * 16, 11, s.ach[a.id] ? "#fde047" : "#6b7280", "left", 600); });
        }
        ctx.restore();
      }
      return { destroy() { save(s); offPtr(); canvas.removeEventListener("wheel", wheel); }, resize() {} };
    }
  });

  function mix(a, b, t) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const r = (pa >> 16) + ((pb >> 16) - (pa >> 16)) * t, g = ((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t, bl = (pa & 255) + ((pb & 255) - (pa & 255)) * t; return "#" + [r, g, bl].map(v => Math.round(U.clamp(v, 0, 255)).toString(16).padStart(2, "0")).join(""); }
  function drawTree(c, x, y, s) {
    c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(x, y + 1, 11 * s, 3.5 * s, 0, 0, 7); c.fill();
    c.fillStyle = "#7c4a24"; c.fillRect(x - 2.5 * s, y - 16 * s, 5 * s, 17 * s);
    c.fillStyle = "#2f7d3a"; c.beginPath(); c.arc(x, y - 23 * s, 13 * s, 0, 7); c.arc(x - 8 * s, y - 16 * s, 8 * s, 0, 7); c.arc(x + 8 * s, y - 16 * s, 8 * s, 0, 7); c.fill();
    c.fillStyle = "#4caf50"; c.beginPath(); c.arc(x - 3 * s, y - 27 * s, 7 * s, 0, 7); c.fill();
  }
  function drawDeer(c, x, y, s, t, dir = 1) {
    c.save(); c.translate(x, y); c.scale(s * dir, s); const step = Math.sin(t * 4) * 2;
    c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(0, 1, 10, 2.5, 0, 0, 7); c.fill();
    c.strokeStyle = "#7c4a24"; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-6, -8); c.lineTo(-6 + step, 0); c.moveTo(-3, -8); c.lineTo(-3 - step, 0); c.moveTo(5, -8); c.lineTo(5 + step, 0); c.moveTo(8, -8); c.lineTo(8 - step, 0); c.stroke();
    c.fillStyle = "#b45309"; c.beginPath(); c.ellipse(1, -11, 10, 5, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(11, -17, 3.5, 3, 0, 0, 7); c.fill(); c.fillRect(8, -17, 3, 7);
    c.fillStyle = "#fef3c7"; c.fillRect(-9, -13, 2, 3); c.strokeStyle = "#78350f"; c.lineWidth = 1; c.beginPath(); c.moveTo(11, -20); c.lineTo(10, -25); c.lineTo(8, -27); c.moveTo(10, -25); c.lineTo(13, -27); c.stroke();
    c.restore();
  }
  function drawWolf(c, x, y, s, t) {
    c.save(); c.translate(x, y); c.scale(s, s); const step = Math.sin(t * 6) * 2.5;
    c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(0, 1, 11, 2.5, 0, 0, 7); c.fill();
    c.strokeStyle = "#4b5563"; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, -6); c.lineTo(-6 + step, 0); c.moveTo(6, -6); c.lineTo(6 - step, 0); c.stroke();
    c.fillStyle = "#6b7280"; c.beginPath(); c.ellipse(0, -9, 10, 4.5, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(9, -12); c.lineTo(16, -11); c.lineTo(10, -6); c.fill();
    c.beginPath(); c.moveTo(9, -13); c.lineTo(10, -17); c.lineTo(12, -13); c.fill(); c.beginPath(); c.moveTo(-9, -10); c.quadraticCurveTo(-15, -12, -16, -6); c.lineTo(-10, -8); c.fill();
    c.restore();
  }
  function drawButterfly(c, x, y, s, t, gold) {
    const f = Math.abs(Math.sin(t * 12)); c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = gold ? "#facc15" : "#f472b6"; c.shadowColor = gold ? "rgba(250,204,21,.8)" : "transparent"; c.shadowBlur = gold ? 10 : 0;
    c.beginPath(); c.ellipse(-5 * f - 1, -3, 5 * f + 1, 6, -0.4, 0, 7); c.ellipse(5 * f + 1, -3, 5 * f + 1, 6, 0.4, 0, 7); c.fill();
    c.beginPath(); c.ellipse(-4 * f - 1, 4, 3.5 * f + 1, 4, 0.3, 0, 7); c.ellipse(4 * f + 1, 4, 3.5 * f + 1, 4, -0.3, 0, 7); c.fill();
    c.shadowBlur = 0; c.fillStyle = "#422006"; c.fillRect(-1, -6, 2, 12); c.restore();
  }
})();
