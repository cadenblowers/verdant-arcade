/* Blob Haven — a cozy god-sim sandbox (in the spirit of Blobiverse / WorldBox).
 * Little blobs wander an island, eat, sleep, make friends, raise babies, chop wood,
 * build huts and found villages. Gloom vents pop up and leak smog that makes everyone
 * sad and stops plants growing, so use your god powers to keep the island healthy.
 * Touch, mouse, keyboard and controller (cursor). The world saves itself. */
(function () {
  const U = GG.util;
  const WW = 2000, WH = 1400, TS = 20, GW = WW / TS, GH = WH / TS;   // world + terrain grid
  const SG = 40, SW = WW / SG, SH = WH / SG;                          // smog grid
  const SAVE = "va_blobhaven";
  const YEAR = 45;                                                     // seconds per blob-year
  const TOOLS = [
    { id: "look", i: "✋", n: "Look", c: 0, d: "Drag to move around. Tap a blob to see how it's doing." },
    { id: "berry", i: "🫐", n: "Berries", c: 2, d: "Drop a pile of berries. Hungry blobs love them." },
    { id: "tree", i: "🌳", n: "Tree", c: 4, d: "Plant a tree. Trees soak up smog and give wood." },
    { id: "bush", i: "🌿", n: "Bush", c: 5, d: "Plant a berry bush that keeps growing food." },
    { id: "rain", i: "🌧", n: "Rain", c: 6, d: "Rain washes smog away and regrows berries." },
    { id: "clean", i: "🌀", n: "Fresh Air", c: 5, d: "Blow smog away from an area." },
    { id: "egg", i: "🥚", n: "New Blob", c: 15, d: "A new blob hatches! Drop it near a village to join it." },
    { id: "zap", i: "⚡", n: "Lightning", c: 8, d: "Destroy a Gloom vent. (Blobs only get frazzled.)" }
  ];
  const GOALS = [
    { id: "pop10", t: "Grow to 10 blobs", f: s => s.blobs.length >= 10 },
    { id: "village", t: "Found a village", f: s => s.tribes.some(t => t.huts.length > 0) },
    { id: "baby", t: "A baby is born", f: s => s.stats.born >= 1 },
    { id: "vent", t: "Destroy a Gloom vent", f: s => s.stats.vents >= 1 },
    { id: "pop25", t: "Grow to 25 blobs", f: s => s.blobs.length >= 25 },
    { id: "huts8", t: "Build 8 huts", f: s => s.tribes.reduce((a, t) => a + t.huts.length, 0) >= 8 },
    { id: "trees", t: "Plant 25 trees", f: s => s.stats.planted >= 25 },
    { id: "three", t: "Have 3 villages", f: s => s.tribes.filter(t => t.huts.length).length >= 3 },
    { id: "elder", t: "A blob lives to be an elder", f: s => s.blobs.some(b => b.age >= 9) },
    { id: "clean90", t: "Island health above 95% with 40 blobs", f: s => s.blobs.length >= 40 && health(s) >= 95 },
    { id: "pop80", t: "Grow to 80 blobs", f: s => s.blobs.length >= 80 }
  ];
  const SYL = ["mo", "bu", "li", "pa", "zo", "ki", "nu", "fe", "ro", "ta", "wi", "go", "pi", "lu", "da", "mi", "bo", "sa", "ne", "yu"];
  const TRAITS = ["Curious", "Sleepy", "Builder", "Gardener", "Cheerful", "Hungry", "Friendly", "Brave"];
  const name = (n = 2) => { let s = ""; for (let i = 0; i < n; i++) s += SYL[Math.floor(Math.random() * SYL.length)]; return s[0].toUpperCase() + s.slice(1); };
  function health(s) { let t = 0; for (const v of s.smog) t += Math.min(1, v); return Math.max(0, Math.round(100 - t / (SW * SH) * 400)); }

  /* ---------- terrain ---------- */
  function makeHeight(seed) {
    const r = GG.seeded(seed), N = 9, grid = [];
    for (let o = 0; o < 3; o++) { const n = N * (1 << o) + 1, g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r(); grid.push({ n, g }); }
    const h = new Float32Array(GW * GH);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      let v = 0, amp = 0.55;
      for (const { n, g } of grid) { const fx = x / GW * (n - 1), fy = y / GH * (n - 1), ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const a = g[iy * n + ix], b = g[iy * n + Math.min(n - 1, ix + 1)], c = g[Math.min(n - 1, iy + 1) * n + ix], d = g[Math.min(n - 1, iy + 1) * n + Math.min(n - 1, ix + 1)];
        v += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy); amp *= 0.5; }
      const dx = (x / GW - 0.5) * 2, dy = (y / GH - 0.5) * 2, fall = Math.min(1, Math.sqrt(dx * dx * 0.9 + dy * dy));
      h[y * GW + x] = v * 1.05 - fall * fall * 0.75 + 0.12;
    }
    return h;
  }
  const hAt = (s, x, y) => { const fx = x / TS - 0.5, fy = y / TS - 0.5; if (fx < 0 || fy < 0 || fx >= GW - 1 || fy >= GH - 1) return 0; const ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, a = s.h[iy * GW + ix], b = s.h[iy * GW + ix + 1], c = s.h[(iy + 1) * GW + ix], d = s.h[(iy + 1) * GW + ix + 1]; return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty; };
  const isLand = (s, x, y) => { const v = hAt(s, x, y); return v > 0.35 && v < 0.8; };
  function terrainCanvas(s) {
    const c = document.createElement("canvas"); c.width = WW / 2; c.height = WH / 2; const g = c.getContext("2d"), r = GG.seeded(s.seed + 7);
    const img = g.createImageData(c.width, c.height);
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const fx_ = Math.min(GW - 1.001, Math.max(0, x * 2 / TS - 0.5)), fy_ = Math.min(GH - 1.001, Math.max(0, y * 2 / TS - 0.5)), ix = Math.floor(fx_), iy = Math.floor(fy_), tx = fx_ - ix, ty = fy_ - iy, H0 = s.h[iy * GW + ix], H1 = s.h[iy * GW + ix + 1], H2 = s.h[(iy + 1) * GW + ix], H3 = s.h[(iy + 1) * GW + ix + 1];
      const v = H0 + (H1 - H0) * tx + (H2 - H0) * ty + (H0 - H1 - H2 + H3) * tx * ty, j = (r() - 0.5) * 8; let col;
      if (v < 0.22) col = [22, 70, 120]; else if (v < 0.3) col = [32, 104, 160]; else if (v < 0.34) col = [70, 160, 190];
      else if (v < 0.38) col = [232, 214, 160]; else if (v < 0.62) col = [88 - (v - 0.38) * 60, 168 - (v - 0.38) * 90, 72]; else if (v < 0.8) col = [70, 120, 62]; else col = [128, 128, 138];
      const i = (y * c.width + x) * 4; img.data[i] = col[0] + j; img.data[i + 1] = col[1] + j; img.data[i + 2] = col[2] + j; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    for (let k = 0; k < 900; k++) { const x = r() * WW, y = r() * WH; if (!isLand(s, x, y)) continue; g.fillStyle = ["#fde68a", "#f9a8d4", "#fff", "#c4b5fd"][k % 4]; g.globalAlpha = 0.7; g.fillRect(x / 2, y / 2, 1.5, 1.5); }
    g.globalAlpha = 1;
    return c;
  }
  const randLand = (s, tries = 200) => { for (let i = 0; i < tries; i++) { const x = 80 + Math.random() * (WW - 160), y = 80 + Math.random() * (WH - 160); if (isLand(s, x, y)) return { x, y }; } return { x: WW / 2, y: WH / 2 }; };

  /* ---------- world ---------- */
  function newBlob(s, x, y, tribe, hue, age = 2.2) {
    return { id: s.nid++, x, y, tx: x, ty: y, hue: hue == null ? Math.random() * 360 : hue, size: 0.85 + Math.random() * 0.3, age, life: 10 + Math.random() * 3.5,
      name: name(), trait: TRAITS[Math.floor(Math.random() * TRAITS.length)], tribe, hunger: 0.2, energy: 0.9, joy: 0.7, st: "idle", t: 0, carry: 0, mateCd: 8 + Math.random() * 10, fraz: 0, ph: Math.random() * 6 };
  }
  function newTribe(s, hue) { const t = { id: s.nid++, name: name(2) + (Math.random() < 0.5 ? "ville" : " Hollow"), hue, huts: [], wood: 0, cx: 0, cy: 0 }; s.tribes.push(t); return t; }
  function newWorld() {
    const s = { seed: Math.floor(Math.random() * 1e9), nid: 1, time: 0, day: 0.3, spark: 40, blobs: [], tribes: [], trees: [], bushes: [], piles: [], vents: [], graves: [], smog: new Float32Array(SW * SH), goals: {}, stats: { born: 0, vents: 0, planted: 0, peak: 0 }, ventT: 70, wind: 0.4 };
    s.h = makeHeight(s.seed);
    for (let i = 0; i < 170; i++) { const p = randLand(s); s.trees.push({ x: p.x, y: p.y, s: 0.8 + Math.random() * 0.5, g: 1 }); }
    for (let i = 0; i < 75; i++) { const p = randLand(s); s.bushes.push({ x: p.x, y: p.y, b: 3, rg: 0 }); }
    for (let k = 0; k < 2; k++) {
      const hue = k ? 200 + Math.random() * 60 : 20 + Math.random() * 60, t = newTribe(s, hue), p = randLand(s);
      for (let i = 0; i < 3; i++) s.blobs.push(newBlob(s, p.x + Math.random() * 60 - 30, p.y + Math.random() * 40 - 20, t.id, hue + Math.random() * 30 - 15, 2 + Math.random() * 3));
    }
    return s;
  }
  function load() {
    try { const d = JSON.parse(localStorage.getItem(SAVE) || "null"); if (!d || d.v !== 1) return null;
      const s = d.s; s.smog = Float32Array.from(s.smog); s.h = makeHeight(s.seed); return s; } catch (e) { return null; }
  }
  function save(s) {
    try { const o = Object.assign({}, s); delete o.h; o.smog = Array.from(s.smog, v => Math.round(v * 100) / 100); localStorage.setItem(SAVE, JSON.stringify({ v: 1, s: o })); } catch (e) {}
  }

  GG.registerGame({
    id: "blob-haven", title: "Blob Haven", category: "Strategy", tags: ["sandbox", "god game", "simulation", "cozy", "blobs", "life sim"],
    desc: "Watch a tiny island of blobs live their lives. They eat, sleep, make friends, raise babies and build villages. You're their friendly god: feed them, plant forests and zap the Gloom vents that pollute their home.",
    w: 960, h: 600, fill: 620, minScale: 0.75, featured: true, pad: "cursor", music: "calm", ownEsc: false,
    howto: {
      goal: "A cozy sandbox. Keep your blobs happy and growing, build up villages, and keep the island clean. Happy blobs give you ✨ sparks to spend on powers. Goals in the top-right give you something to aim for, but there's no losing.",
      touch: ["Pick a power at the bottom, then tap the island to use it", "Drag to move around, pinch or use the + / − buttons to zoom", "Pick ✋ Look and tap a blob to follow it"],
      keys: ["1–8 pick a power, click to use it", "Drag, WASD or arrows to move around", "Mouse wheel or + / − to zoom", "P to pause, N to start a new island"],
      pad: ["Stick moves the cursor, A uses the power", "LB / RB change power"],
      tips: ["Trees clean the air. Plant lots of them near Gloom vents", "Blobs build huts with wood once a group has 4 or more members", "Hungry, tired or smoggy blobs are grumpy and won't have babies", "Your island saves itself, so you can come back to it any time"]
    },
    thumb(ctx, w, h, t) {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#1f6aa0"); g.addColorStop(1, "#164a75"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#e8d6a0"; ctx.beginPath(); ctx.ellipse(w / 2, h * 0.62, w * 0.44, h * 0.3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#5aa04a"; ctx.beginPath(); ctx.ellipse(w / 2, h * 0.6, w * 0.4, h * 0.25, 0, 0, 7); ctx.fill();
      const sc = h / 200;
      drawHut(ctx, w * 0.3, h * 0.55, 30, sc * 1.3);
      for (const [x, y] of [[0.72, 0.42], [0.8, 0.55], [0.2, 0.7]]) drawTree(ctx, w * x, h * y, sc * 1.2);
      [[0.45, 0.66, 30], [0.58, 0.6, 200], [0.66, 0.74, 320], [0.38, 0.76, 120]].forEach(([x, y, hue], i) => drawBlob(ctx, { x: w * x, y: h * y, hue, size: 1, age: 4, joy: 0.9, st: "walk", ph: t * 6 + i, fraz: 0 }, sc * 1.5, t));
    },
    create(canvas, ctx, api) {
      const keys = api.keys, fx = GG.FX();
      let s = load() || newWorld(), terr = terrainCanvas(s), tool = 1, sel = null, paused = false, toast = [], prevK = {}, saveT = 0, simAcc = 0, rainT = 0, rainAt = null, cursor = null;
      const cam = { x: WW / 2, y: WH / 2, z: 1 };
      const W = () => api.w, H = () => api.h;
      const fitZoom = () => Math.max(Math.min(W() / WW, H() / WH) * 1.05, 0.35);
      cam.z = Math.max(1.25, fitZoom() * 1.8);
      { const t = s.tribes.find(t => t.huts.length), b = s.blobs[0]; if (t) { cam.x = t.cx; cam.y = t.cy; } else if (b) { cam.x = b.x; cam.y = b.y; } }
      const toW = (x, y) => ({ x: (x - W() / 2) / cam.z + cam.x, y: (y - H() / 2) / cam.z + cam.y });
      const pressed = k => api.taps.has(k);
      const say = (t, c = "#fef3c7") => { toast.push({ t, c, a: 3.2 }); if (toast.length > 3) toast.shift(); };
      const tribe = id => s.tribes.find(t => t.id === id);
      const TB = () => { const n = TOOLS.length, bw = Math.min(64, (W() - 20) / n), bh = Math.min(64, bw * 1.05); return { n, bw, bh, x0: (W() - bw * n) / 2, y0: H() - bh - 8 }; };
      // ---------- input ----------
      const ptrs = new Map(); let drag = null, pinch = null;
      const uiHit = p => {
        const tb = TB(); if (p.y >= tb.y0 && p.x >= tb.x0 && p.x <= tb.x0 + tb.bw * tb.n) { tool = Math.min(tb.n - 1, Math.floor((p.x - tb.x0) / tb.bw)); GG.sfx("click"); return true; }
        if (p.x > W() - 52 && p.y > 58 && p.y < 98) { cam.z = Math.min(3, cam.z * 1.25); return true; }
        if (p.x > W() - 52 && p.y > 102 && p.y < 142) { cam.z = Math.max(fitZoom(), cam.z / 1.25); return true; }
        if (p.x > W() - 52 && p.y > 146 && p.y < 186) { paused = !paused; GG.sfx("click"); return true; }
        if (sel && p.x < 250 && p.y > 54 && p.y < 200) { sel = null; return true; }
        return false;
      };
      const offPtr = GG.pointer(canvas, api, {
        down(p, e) {
          const id = e && e.pointerId != null ? e.pointerId : "m"; ptrs.set(id, p);
          if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z }; drag = null; return; }
          if (uiHit(p)) { drag = null; return; }
          drag = { sx: p.x, sy: p.y, cx: cam.x, cy: cam.y, moved: false };
        },
        move(p, e) {
          const id = e && e.pointerId != null ? e.pointerId : "m"; if (ptrs.has(id)) ptrs.set(id, p);
          cursor = p;
          if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; cam.z = U.clamp(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, fitZoom(), 3); return; }
          if (!drag) return; const dx = p.x - drag.sx, dy = p.y - drag.sy;
          if (Math.hypot(dx, dy) > 10) drag.moved = true;
          if (drag.moved) { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; }
        },
        up(p, e) {
          const id = e && e.pointerId != null ? e.pointerId : "m"; ptrs.delete(id);
          if (pinch) { if (ptrs.size < 2) pinch = null; drag = null; return; }
          if (drag && !drag.moved) use(toW(p.x, p.y));
          drag = null;
        }
      });
      const wheel = e => { e.preventDefault(); const f = e.deltaY < 0 ? 1.12 : 1 / 1.12; cam.z = U.clamp(cam.z * f, fitZoom(), 3); };
      canvas.addEventListener("wheel", wheel, { passive: false });

      // ---------- powers ----------
      function use(w) {
        const T = TOOLS[tool];
        if (T.id === "look") { let best = null, bd = 30 / Math.min(1, cam.z); for (const b of s.blobs) { const d = Math.hypot(b.x - w.x, b.y - 8 - w.y); if (d < bd) { bd = d; best = b; } } sel = best; if (best) GG.sfx("pop", { pitch: 1.4 }); return; }
        if (s.spark < T.c) { say(`Not enough ✨ sparks (need ${T.c}). Happy blobs make more!`, "#fca5a5"); GG.sfx("hurt"); return; }
        const land = isLand(s, w.x, w.y);
        if (["berry", "tree", "bush", "egg"].includes(T.id) && !land) { say("That needs dry land.", "#fca5a5"); return; }
        s.spark -= T.c;
        if (T.id === "berry") { s.piles.push({ x: w.x, y: w.y, n: 6 }); GG.sfx("pickup"); }
        if (T.id === "tree") { s.trees.push({ x: w.x, y: w.y, s: 0.9 + Math.random() * 0.3, g: 0.15 }); s.stats.planted++; GG.sfx("build"); }
        if (T.id === "bush") { s.bushes.push({ x: w.x, y: w.y, b: 1, rg: 0 }); s.stats.planted++; GG.sfx("build"); }
        if (T.id === "rain") { rainT = 5; rainAt = w; GG.sfx("splash"); }
        if (T.id === "clean") { smogAt(w.x, w.y, 4, c => 0); GG.sfx("magic"); spark3(w, "#bae6fd"); }
        if (T.id === "egg") {
          let tr = null, bd = 260; for (const t of s.tribes) if (t.huts.length) { const d = Math.hypot(t.cx - w.x, t.cy - w.y); if (d < bd) { bd = d; tr = t; } }
          if (!tr) { const near = s.blobs.find(b => Math.hypot(b.x - w.x, b.y - w.y) < 140); tr = near ? tribe(near.tribe) : newTribe(s, Math.random() * 360); }
          const b = newBlob(s, w.x, w.y, tr.id, tr.hue + Math.random() * 40 - 20, 2); b.hatch = 1; s.blobs.push(b); GG.sfx("pop"); say(`${b.name} hatched and joined ${tr.name}!`);
        }
        if (T.id === "zap") {
          bolts.push({ x: w.x, y: w.y, t: 0.35 }); GG.sfx("zap"); fx.shake(6);
          for (let i = s.vents.length - 1; i >= 0; i--) { const v = s.vents[i]; if (Math.hypot(v.x - w.x, v.y - w.y) < 50) { s.vents.splice(i, 1); s.stats.vents++; s.spark += 12; say("Gloom vent destroyed! +12 ✨", "#bbf7d0"); GG.sfx("boom"); } }
          for (const b of s.blobs) if (Math.hypot(b.x - w.x, b.y - w.y) < 50) { b.fraz = 4; b.joy = Math.max(0, b.joy - 0.4); }
          for (const t of s.trees) if (Math.hypot(t.x - w.x, t.y - w.y) < 24) t.burn = 2;
        }
      }
      let bolts = [], puffs = [];
      const spark3 = (w, c) => { for (let i = 0; i < 18; i++) puffs.push({ x: w.x + Math.random() * 80 - 40, y: w.y + Math.random() * 60 - 30, vx: Math.random() * 60 - 30, vy: -20 - Math.random() * 30, t: 0.8, c }); };
      function smogAt(x, y, r, f) { const gx = Math.floor(x / SG), gy = Math.floor(y / SG); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (i * i + j * j > r * r) continue; const xx = gx + i, yy = gy + j; if (xx < 0 || yy < 0 || xx >= SW || yy >= SH) continue; s.smog[yy * SW + xx] = f(s.smog[yy * SW + xx]); } }
      const smogAtP = (x, y) => { const gx = Math.floor(x / SG), gy = Math.floor(y / SG); return gx < 0 || gy < 0 || gx >= SW || gy >= SH ? 0 : s.smog[gy * SW + gx]; };

      // ---------- simulation ----------
      function nearest(list, x, y, ok, maxD = 1e9) { let best = null, bd = maxD; for (const o of list) { if (ok && !ok(o)) continue; const d = Math.hypot(o.x - x, o.y - y); if (d < bd) { bd = d; best = o; } } return best; }
      function goTo(b, x, y, st) { b.tx = U.clamp(x, 20, WW - 20); b.ty = U.clamp(y, 20, WH - 20); b.st = st; b.t = 25; }
      function think(b) {
        const tr = tribe(b.tribe), night = isNight(), adult = b.age >= 2;
        if (b.hunger > 0.55) { const f = nearest(s.piles, b.x, b.y, null, 600) || nearest(s.bushes, b.x, b.y, o => o.b >= 1, 450); if (f) { b.food = f; return goTo(b, f.x, f.y + 4, "food"); } b.st = "graze"; b.t = 3; return; }
        if (b.energy < 0.25 || (night && b.energy < 0.8)) { const hut = tr && tr.huts.length ? tr.huts[b.id % tr.huts.length] : null; if (hut) return goTo(b, hut.x, hut.y + 6, "home"); b.st = "sleep"; b.t = 8; return; }
        if (tr && adult && !b.carry) {
          const members = s.blobs.filter(o => o.tribe === tr.id).length;
          const needHut = (tr.huts.length === 0 && members >= 4) || (tr.huts.length && members > tr.huts.length * 3 && tr.huts.length < 14);
          if (needHut && Math.random() < (b.trait === "Builder" ? 0.85 : 0.4)) { const t = nearest(s.trees, b.x, b.y, o => o.g >= 1 && !o.burn, 600); if (t) { b.tree = t; return goTo(b, t.x + 10, t.y + 4, "chop"); } }
        }
        if (b.carry && tr) { if (!tr.huts.length) { tr.cx = b.x; tr.cy = b.y; } return goTo(b, tr.cx + Math.random() * 40 - 20, tr.cy + Math.random() * 30 - 15, "haul"); }
        if (adult && b.age < 8.5 && b.mateCd <= 0 && b.joy > 0.6 && b.hunger < 0.5 && s.blobs.length < 160) {
          const m = nearest(s.blobs, b.x, b.y, o => o !== b && o.tribe === b.tribe && o.age >= 2 && o.age < 8.5 && o.mateCd <= 0 && o.joy > 0.55 && o.st !== "sleep", 300);
          if (m) { b.mate = m; m.mate = b; goTo(b, m.x, m.y, "love"); goTo(m, b.x, b.y, "love"); return; }
        }
        if (b.trait === "Gardener" && Math.random() < 0.08 && tr && tr.huts.length) { b.st = "plant"; return goTo(b, tr.cx + Math.random() * 160 - 80, tr.cy + Math.random() * 120 - 60, "plant"); }
        // wander: near village, or roam with the tribe
        let cx = b.x, cy = b.y, r = 140;
        if (tr && tr.huts.length) { cx = tr.cx; cy = tr.cy; r = 110 + tr.huts.length * 12; }
        else { const mates = s.blobs.filter(o => o.tribe === b.tribe); if (mates.length) { cx = mates.reduce((a, o) => a + o.x, 0) / mates.length; cy = mates.reduce((a, o) => a + o.y, 0) / mates.length; } r = b.trait === "Curious" ? 260 : 150; }
        for (let i = 0; i < 8; i++) { const x = cx + Math.random() * r * 2 - r, y = cy + Math.random() * r * 1.4 - r * 0.7; if (isLand(s, x, y)) return goTo(b, x, y, "walk"); }
        b.st = "idle"; b.t = 1 + Math.random() * 2;
      }
      function arrive(b) {
        const tr = tribe(b.tribe);
        if (b.st === "food") { const f = b.food; if (f && f.n != null && f.n > 0 && s.piles.includes(f)) { f.n--; b.hunger = Math.max(0, b.hunger - 0.6); b.joy = Math.min(1, b.joy + 0.15); GG.sfx("coin", { pitch: 1.5, gap: 80 }); if (f.n <= 0) s.piles.splice(s.piles.indexOf(f), 1); }
          else if (f && f.b >= 1 && s.bushes.includes(f)) { f.b--; b.hunger = Math.max(0, b.hunger - 0.5); b.joy = Math.min(1, b.joy + 0.1); }
          b.food = null; b.st = "eat"; b.t = 1.2; return; }
        if (b.st === "home") { b.st = "sleep"; b.t = 10 + Math.random() * 6; b.inHut = true; return; }
        if (b.st === "chop") { const t = b.tree; if (t && s.trees.includes(t) && t.g >= 1) { b.st = "chopping"; b.t = 2.5; GG.sfx("hit", { pitch: 1.3, gap: 200 }); return; } }
        if (b.st === "haul" && tr) {
          tr.wood += b.carry; b.carry = 0;
          if (tr.wood >= 3) { tr.wood -= 3; const n = tr.huts.length, a = n * 2.4, rr = n ? 36 + n * 7 : 0;
            let hx = tr.cx + Math.cos(a) * rr, hy = tr.cy + Math.sin(a) * rr * 0.7; if (!isLand(s, hx, hy)) { hx = b.x; hy = b.y; }
            tr.huts.push({ x: hx, y: hy, hue: tr.hue + Math.random() * 20 - 10, b: 0 }); GG.sfx("build");
            if (n === 0) say(`🏡 A new village: ${tr.name}!`, "#bbf7d0"); }
        }
        if (b.st === "plant") { if (isLand(s, b.x, b.y) && Math.random() < 0.5) s.trees.push({ x: b.x, y: b.y, s: 0.8 + Math.random() * 0.4, g: 0.2 }); else if (isLand(s, b.x, b.y)) s.bushes.push({ x: b.x, y: b.y, b: 0, rg: 0 }); }
        if (b.st === "love") { const m = b.mate; if (m && s.blobs.includes(m) && Math.hypot(m.x - b.x, m.y - b.y) < 26 && b.mateCd <= 0) {
            b.mateCd = m.mateCd = 30 + Math.random() * 20; const kid = newBlob(s, (b.x + m.x) / 2, (b.y + m.y) / 2 + 6, b.tribe, (b.hue + m.hue) / 2 + Math.random() * 30 - 15, 0);
            kid.size = (b.size + m.size) / 2 + Math.random() * 0.1 - 0.05; if (Math.random() < 0.5) kid.trait = Math.random() < 0.5 ? b.trait : m.trait;
            s.blobs.push(kid); s.stats.born++; hearts.push({ x: kid.x, y: kid.y - 20, t: 1.5 }); GG.sfx("star");
            if (sel === b || sel === m || s.stats.born <= 3) say(`💕 ${b.name} and ${m.name} had a baby: ${kid.name}!`); }
          b.mate = null; }
        b.st = "idle"; b.t = 0.5 + Math.random() * 2.5;
      }
      let hearts = [];
      const isNight = () => s.day > 0.78 || s.day < 0.12;
      function step(dt) {
        s.time += dt; s.day = (s.day + dt / 150) % 1;
        // sparks: happy blobs make sparks
        let happy = 0; for (const b of s.blobs) if (b.joy > 0.5) happy++;
        s.spark = Math.min(999, s.spark + dt * (0.12 + happy * 0.03));
        // blobs
        for (let i = s.blobs.length - 1; i >= 0; i--) {
          const b = s.blobs[i], sm = smogAtP(b.x, b.y);
          b.age += dt / YEAR; b.mateCd -= dt; b.fraz = Math.max(0, b.fraz - dt); b.ph += dt * 6; if (b.hatch) b.hatch = Math.max(0, b.hatch - dt);
          b.hunger = Math.min(1, b.hunger + dt * (b.trait === "Hungry" ? 0.011 : 0.0075));
          if (b.st === "sleep") b.energy = Math.min(1, b.energy + dt * (b.inHut ? 0.09 : 0.05)); else b.energy = Math.max(0, b.energy - dt * (b.trait === "Sleepy" ? 0.011 : 0.007));
          const target = 0.75 - b.hunger * 0.5 - (1 - b.energy) * 0.25 - Math.min(1, sm) * 0.45 + (b.trait === "Cheerful" ? 0.15 : 0);
          b.joy += (U.clamp(target, 0, 1) - b.joy) * dt * 0.08;
          if (b.hunger >= 1) b.starve = (b.starve || 0) + dt; else b.starve = 0;
          if (b.age > b.life || b.starve > 40 || (sm > 1.4 && Math.random() < dt * 0.01)) {
            s.stats.deaths = s.stats.deaths || {}; const cause = b.age > b.life ? 'age' : b.starve > 40 ? 'hunger' : 'smog'; s.stats.deaths[cause] = (s.stats.deaths[cause] || 0) + 1;
            s.blobs.splice(i, 1); s.graves.push({ x: b.x, y: b.y, t: 40 });
            if (sel === b) { say(`${b.name} has passed on, after ${Math.floor(b.age)} happy years. 🌸`); sel = null; }
            if (b.starve > 40) say(`${b.name} got too hungry. Drop some berries! 🫐`, "#fca5a5");
            continue;
          }
          b.t -= dt;
          if (b.st === "sleep") { if (b.hunger > 0.85 || (b.t <= 0 && (!isNight() || b.energy > 0.98))) { b.st = "idle"; b.inHut = false; } continue; }
          if (b.st === "graze") { if (b.t <= 0) { b.hunger = Math.max(0, b.hunger - 0.3); think(b); } continue; }
          if (b.st === "eat" || b.st === "idle") { if (b.t <= 0) think(b); continue; }
          if (b.st === "chopping") { if (b.t <= 0) { const t = b.tree; if (t && s.trees.includes(t)) { if (Math.random() < 0.55) { s.trees.splice(s.trees.indexOf(t), 1); s.trees.push({ x: t.x + Math.random() * 50 - 25, y: t.y + Math.random() * 30 - 15, s: t.s, g: 0.1 }); } b.carry = 1; } b.tree = null; think(b); } continue; }
          if (b.st === "love" && b.mate && s.blobs.includes(b.mate)) { b.tx = b.mate.x; b.ty = b.mate.y; }
          const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy), sp = (b.age < 2 ? 30 : b.age > 9 ? 26 : 40) * (b.fraz ? 1.6 : 1) * (b.carry ? 0.8 : 1);
          if (d < 4 || b.t <= 0) { arrive(b); continue; }
          let nx = b.x + dx / d * sp * dt, ny = b.y + dy / d * sp * dt;
          if (!isLand(s, nx, ny)) { if (b.st === "food") { b.st = "graze"; b.t = 3; } else { b.st = "idle"; b.t = 0.3; } continue; }
          b.x = nx; b.y = ny; b.face = dx > 0 ? 1 : -1;
        }
        // villages drift to the middle of their huts
        for (let i = s.tribes.length - 1; i >= 0; i--) { const t = s.tribes[i]; if (t.huts.length) { t.cx = t.huts.reduce((a, h) => a + h.x, 0) / t.huts.length; t.cy = t.huts.reduce((a, h) => a + h.y, 0) / t.huts.length; }
          if (!s.blobs.some(b => b.tribe === t.id)) { if (t.huts.length) { t.abandon = (t.abandon || 0) + dt; if (t.abandon > 60) { s.tribes.splice(i, 1); say(`${t.name} was abandoned.`); } } else s.tribes.splice(i, 1); } }
        // big tribes split off nomads
        for (const t of s.tribes) { const mem = s.blobs.filter(b => b.tribe === t.id); if (t.huts.length >= 6 && mem.length > 22 && Math.random() < dt * 0.02) { const nt = newTribe(s, (t.hue + 60 + Math.random() * 120) % 360); const go = mem.filter(b => b.age > 2 && b.age < 7).slice(0, 4); go.forEach(b => { b.tribe = nt.id; b.hue = nt.hue + Math.random() * 30 - 15; }); const p = randLand(s); go.forEach(b => goTo(b, p.x + Math.random() * 40, p.y + Math.random() * 40, "walk")); say(`🧳 Some blobs left ${t.name} to start ${nt.name}!`); } }
        // plants
        const growMul = rainT > 0 ? 4 : 1;
        for (const t of s.trees) { if (t.g < 1) t.g = Math.min(1, t.g + dt * 0.012 * growMul * (smogAtP(t.x, t.y) > 0.8 ? 0.2 : 1)); if (t.burn) { t.burn -= dt; if (t.burn <= 0) { t.burn = 0; t.g = 0.1; } } }
        for (const b of s.bushes) if (b.b < 3) { b.rg += dt * 0.08 * growMul * (smogAtP(b.x, b.y) > 0.8 ? 0.2 : 1); if (b.rg >= 1) { b.rg = 0; b.b++; } }
        // wild trees & bushes spread slowly
        if (Math.random() < dt * 0.05 && s.trees.length < 500) { const t = s.trees[Math.floor(Math.random() * s.trees.length)]; if (t && t.g >= 1) { const x = t.x + Math.random() * 120 - 60, y = t.y + Math.random() * 80 - 40; if (isLand(s, x, y)) s.trees.push({ x, y, s: 0.8 + Math.random() * 0.4, g: 0.1 }); } }
        if (Math.random() < dt * 0.03 && s.bushes.length < 120) { const p = randLand(s, 20); s.bushes.push({ x: p.x, y: p.y, b: 0, rg: 0 }); }
        // gloom vents and smog
        s.ventT -= dt;
        if (s.ventT <= 0) { s.ventT = Math.max(45, 110 - s.blobs.length * 0.8) + Math.random() * 40; let p = randLand(s); for (let k = 0; k < 30 && s.tribes.some(t => t.huts.length && Math.hypot(t.cx - p.x, t.cy - p.y) < 300); k++) p = randLand(s); s.vents.push({ x: p.x, y: p.y, t: 0 }); say("⚠️ A Gloom vent opened! Zap it with ⚡ lightning.", "#fca5a5"); GG.sfx("roar", { pitch: 0.7 }); }
        for (const v of s.vents) { v.t += dt; smogAt(v.x, v.y, 1, c => Math.min(2, c + dt * 0.35)); }
        s.wind += (Math.random() - 0.5) * dt * 0.3; s.wind = U.clamp(s.wind, -1, 1);
        if (Math.random() < dt * 4) { // diffuse + drift a bit
          const n = new Float32Array(s.smog.length);
          for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const i = y * SW + x, v = s.smog[i]; if (v < 0.005) continue; const keep = v * 0.82, sh = (v - keep) / 4;
            n[i] += keep; const xs = s.wind > 0 ? 1 : -1;
            if (x + xs >= 0 && x + xs < SW) n[i + xs] += sh * (1 + Math.abs(s.wind)); else n[i] += sh;
            if (x - xs >= 0 && x - xs < SW) n[i - xs] += sh * (1 - Math.abs(s.wind)); else n[i] += sh;
            if (y > 0) n[i - SW] += sh; else n[i] += sh; if (y < SH - 1) n[i + SW] += sh; else n[i] += sh; }
          s.smog = n;
        }
        // trees eat smog, air slowly clears, rain washes it out
        for (const t of s.trees) if (t.g >= 0.5) { const gx = Math.floor(t.x / SG), gy = Math.floor(t.y / SG), i = gy * SW + gx; if (s.smog[i] > 0) s.smog[i] = Math.max(0, s.smog[i] - dt * 0.012 * t.g); }
        for (let i = 0; i < s.smog.length; i++) s.smog[i] = Math.max(0, s.smog[i] - dt * 0.002);
        if (rainT > 0) { rainT -= dt; smogAt(rainAt.x, rainAt.y, 5, c => Math.max(0, c - dt * 0.5)); for (const b of s.bushes) if (Math.hypot(b.x - rainAt.x, b.y - rainAt.y) < 200) b.rg += dt * 0.4; }
        for (let i = s.graves.length - 1; i >= 0; i--) { s.graves[i].t -= dt; if (s.graves[i].t <= 0) s.graves.splice(i, 1); }
        // goals
        s.stats.peak = Math.max(s.stats.peak, s.blobs.length);
        for (const g of GOALS) if (!s.goals[g.id] && g.f(s)) { s.goals[g.id] = 1; s.spark += 25; say(`🏆 Goal: ${g.t}! +25 ✨`, "#fde047"); GG.sfx("win"); }
        api.score(score());
        if (!s.blobs.length) { say("Every blob is gone... A new egg appears! 🥚"); const p = randLand(s), t = newTribe(s, Math.random() * 360); for (let i = 0; i < 2; i++) s.blobs.push(newBlob(s, p.x + i * 20, p.y, t.id, t.hue)); }
      }
      api._bh = { get s() { return s }, step, use: (x, y, t) => { tool = t; use({ x, y }); }, get cam() { return cam } }; GG._blob = api._bh;
      const score = () => s.stats.peak * 10 + s.stats.vents * 50 + Object.keys(s.goals).length * 200 + s.stats.born * 5;

      // ---------- loop ----------
      api.loop((dt, time) => {
        if (pressed("p")) paused = !paused;
        if (pressed("n")) { if (confirmNew()) { s = newWorld(); terr = terrainCanvas(s); sel = null; say("A brand new island! 🏝️"); } }
        for (let k = 1; k <= TOOLS.length; k++) if (pressed(String(k))) { tool = k - 1; GG.sfx("click"); }
        if (pressed("q")) tool = (tool + TOOLS.length - 1) % TOOLS.length; if (pressed("e")) tool = (tool + 1) % TOOLS.length;
        if (pressed("+") || pressed("=")) cam.z = Math.min(3, cam.z * 1.2); if (pressed("-")) cam.z = Math.max(fitZoom(), cam.z / 1.2);
        let mx = 0, my = 0; if (keys.a || keys.arrowleft) mx--; if (keys.d || keys.arrowright) mx++; if (keys.w || keys.arrowup) my--; if (keys.s || keys.arrowdown) my++;
        cam.x += mx * 520 * dt / cam.z; cam.y += my * 520 * dt / cam.z;
        if (sel && !drag) { cam.x += (sel.x - cam.x) * Math.min(1, dt * 3); cam.y += (sel.y - cam.y) * Math.min(1, dt * 3); }
        cam.z = Math.max(fitZoom(), cam.z);
        const hw = W() / 2 / cam.z, hh = H() / 2 / cam.z; cam.x = U.clamp(cam.x, Math.min(hw, WW / 2), Math.max(WW - hw, WW / 2)); cam.y = U.clamp(cam.y, Math.min(hh, WH / 2), Math.max(WH - hh, WH / 2));
        if (!paused) { simAcc += dt; while (simAcc > 0.05) { step(0.05); simAcc -= 0.05; } }
        saveT += dt; if (saveT > 15) { saveT = 0; save(s); }
        draw(dt, time);
      });
      function confirmNew() { try { return window.confirm("Start a brand new island? Your current island will be replaced."); } catch (e) { return false; } }

      // ---------- drawing ----------
      function draw(dt, time) {
        const w = W(), h = H();
        fx.begin(ctx, dt);
        ctx.fillStyle = "#164a75"; ctx.fillRect(0, 0, w, h);
        ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
        ctx.imageSmoothingEnabled = true; ctx.drawImage(terr, 0, 0, WW, WH);
        // water shimmer
        ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 2 / cam.z;
        for (let i = 0; i < 30; i++) { const x = (i * 377 + time * 12) % WW, y = (i * 211) % WH; if (!isLand(s, x, y)) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 14, y); ctx.stroke(); } }
        const vx0 = cam.x - w / 2 / cam.z - 60, vx1 = cam.x + w / 2 / cam.z + 60, vy0 = cam.y - h / 2 / cam.z - 60, vy1 = cam.y + h / 2 / cam.z + 80;
        const vis = o => o.x > vx0 && o.x < vx1 && o.y > vy0 && o.y < vy1;
        const list = [];
        for (const t of s.trees) if (vis(t)) list.push({ y: t.y, d: () => { ctx.globalAlpha = t.burn ? 0.6 : 1; drawTree(ctx, t.x, t.y, t.s * (0.35 + 0.65 * t.g), t.burn); ctx.globalAlpha = 1; } });
        for (const b of s.bushes) if (vis(b)) list.push({ y: b.y, d: () => drawBush(ctx, b.x, b.y, b.b) });
        for (const p of s.piles) if (vis(p)) list.push({ y: p.y, d: () => drawPile(ctx, p.x, p.y, p.n) });
        for (const g of s.graves) if (vis(g)) list.push({ y: g.y, d: () => { ctx.globalAlpha = Math.min(1, g.t / 5); ctx.font = "14px serif"; ctx.textAlign = "center"; ctx.fillText("🌸", g.x, g.y); ctx.globalAlpha = 1; } });
        for (const v of s.vents) if (vis(v)) list.push({ y: v.y, d: () => drawVent(ctx, v, time) });
        for (const t of s.tribes) for (const hu of t.huts) if (vis(hu)) list.push({ y: hu.y, d: () => drawHut(ctx, hu.x, hu.y, hu.hue, 1, isNight()) });
        for (const b of s.blobs) if (vis(b) && !(b.inHut && b.st === "sleep")) list.push({ y: b.y, d: () => drawBlob(ctx, b, 1, time, b === sel) });
        list.sort((a, b) => a.y - b.y); for (const e of list) e.d();
        // village banners
        ctx.textAlign = "center";
        for (const t of s.tribes) if (t.huts.length && vis({ x: t.cx, y: t.cy })) { const fs = Math.max(11, 13 / cam.z); ctx.font = `700 ${fs}px system-ui,sans-serif`; const n = s.blobs.filter(b => b.tribe === t.id).length, label = `${t.name} · ${n}`, tw = ctx.measureText(label).width;
          ctx.fillStyle = "rgba(10,20,14,.6)"; ctx.fillRect(t.cx - tw / 2 - 6, t.cy - 70 - fs, tw + 12, fs + 8); ctx.fillStyle = `hsl(${t.hue},80%,78%)`; ctx.fillText(label, t.cx, t.cy - 66); }
        // smog
        for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const v = s.smog[y * SW + x]; if (v < 0.04) continue; const cx = x * SG + SG / 2, cy = y * SG + SG / 2; if (cx < vx0 - 40 || cx > vx1 + 40 || cy < vy0 - 40 || cy > vy1 + 40) continue;
          ctx.fillStyle = `rgba(70,58,80,${Math.min(0.55, v * 0.4)})`; ctx.beginPath(); ctx.arc(cx + Math.sin(time * 0.5 + x) * 6, cy + Math.cos(time * 0.4 + y) * 5, SG * 0.85, 0, 7); ctx.fill(); }
        // rain
        if (rainT > 0 && rainAt) { ctx.strokeStyle = "rgba(186,230,253,.6)"; ctx.lineWidth = 1.5 / cam.z; ctx.beginPath(); for (let i = 0; i < 70; i++) { const x = rainAt.x + ((i * 53 + time * 300) % 400) - 200, y = rainAt.y + ((i * 97 + time * 700) % 300) - 160; ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12); } ctx.stroke();
          ctx.fillStyle = "rgba(120,140,170,.35)"; ctx.beginPath(); ctx.ellipse(rainAt.x, rainAt.y - 180, 170, 40, 0, 0, 7); ctx.fill(); }
        for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; b.t -= dt; if (b.t <= 0) { bolts.splice(i, 1); continue; } ctx.strokeStyle = `rgba(254,240,138,${b.t * 3})`; ctx.lineWidth = 4 / Math.max(0.6, cam.z); ctx.beginPath(); let x = b.x + 20, y = b.y - 400; ctx.moveTo(x, y); while (y < b.y) { y += 40; x += Math.random() * 30 - 15; ctx.lineTo(y >= b.y ? b.x : x, Math.min(y, b.y)); } ctx.stroke(); ctx.fillStyle = `rgba(255,255,200,${b.t})`; ctx.beginPath(); ctx.arc(b.x, b.y, 30, 0, 7); ctx.fill(); }
        for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.t -= dt; if (p.t <= 0) { puffs.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = p.t; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
        for (let i = hearts.length - 1; i >= 0; i--) { const p = hearts[i]; p.t -= dt; p.y -= dt * 20; if (p.t <= 0) { hearts.splice(i, 1); continue; } ctx.globalAlpha = Math.min(1, p.t); ctx.font = "18px serif"; ctx.textAlign = "center"; ctx.fillText("💕", p.x, p.y); ctx.globalAlpha = 1; }
        ctx.restore();
        // night tint with hut glows
        const nightA = s.day > 0.7 ? Math.min(1, (s.day - 0.7) / 0.08) : s.day < 0.15 ? Math.min(1, (0.15 - s.day) / 0.05) : 0;
        if (nightA > 0) { ctx.fillStyle = `rgba(10,16,48,${nightA * 0.45})`; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = "lighter";
          for (const t of s.tribes) for (const hu of t.huts) { const X = (hu.x - cam.x) * cam.z + w / 2, Y = (hu.y - cam.y) * cam.z + h / 2; if (X < -60 || Y < -60 || X > w + 60 || Y > h + 60) continue; const g = ctx.createRadialGradient(X, Y - 8 * cam.z, 0, X, Y - 8 * cam.z, 40 * cam.z); g.addColorStop(0, `rgba(255,190,90,${0.3 * nightA})`); g.addColorStop(1, "rgba(255,190,90,0)"); ctx.fillStyle = g; ctx.fillRect(X - 40 * cam.z, Y - 48 * cam.z, 80 * cam.z, 80 * cam.z); }
          ctx.globalCompositeOperation = "source-over"; }
        fx.draw(ctx, dt);
        hud(w, h, time);
        fx.end(ctx, w, h, dt);
      }
      function bar(x, y, w, v, c, label) { ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fillRect(x, y, w, 7); ctx.fillStyle = c; ctx.fillRect(x, y, w * U.clamp(v, 0, 1), 7); if (label) U.text(ctx, label, x, y - 2, 11, "#c9d6cd", "left", 600); }
      function hud(w, h, time) {
        // top stats
        ctx.fillStyle = "rgba(6,20,13,.72)"; ctx.fillRect(0, 0, w, 46);
        const hp = health(s), hcol = hp > 80 ? "#86efac" : hp > 50 ? "#fde047" : "#fca5a5";
        const villages = s.tribes.filter(t => t.huts.length).length;
        const items = [`✨ ${Math.floor(s.spark)}`, `🫧 ${s.blobs.length} blobs`, `🏡 ${villages}`, `🌍 ${hp}% air`, isNight() ? "🌙 Night" : "☀️ Day"];
        const step_ = Math.min(150, w / items.length);
        items.forEach((t, i) => U.text(ctx, t, 12 + i * step_, 29, Math.min(17, w / 34), i === 3 ? hcol : "#f3ecd8", "left", 700));
        // side buttons
        const sb = (y, t) => { ctx.fillStyle = "rgba(6,20,13,.72)"; ctx.beginPath(); ctx.roundRect(w - 50, y, 42, 36, 8); ctx.fill(); U.text(ctx, t, w - 29, y + 25, 18, "#f3ecd8", "center", 700); };
        sb(60, "+"); sb(104, "−"); sb(148, ""); if (paused) { ctx.fillStyle = "#f3ecd8"; ctx.beginPath(); ctx.moveTo(w - 35, 156); ctx.lineTo(w - 35, 176); ctx.lineTo(w - 19, 166); ctx.fill(); } else { ctx.fillStyle = "#f3ecd8"; ctx.fillRect(w - 36, 157, 5, 18); ctx.fillRect(w - 27, 157, 5, 18); }
        // goals
        const done = GOALS.filter(g => s.goals[g.id]).length, nextG = GOALS.find(g => !s.goals[g.id]);
        if (nextG && w > 520) { const gw = 250; ctx.fillStyle = "rgba(6,20,13,.6)"; ctx.fillRect(w - gw - 58, 54, gw, 42); U.text(ctx, `🏆 Goals ${done}/${GOALS.length}`, w - gw - 50, 70, 12, "#fde047", "left", 700); U.text(ctx, nextG.t, w - gw - 50, 88, 13, "#f3ecd8", "left", 600); }
        // selected blob card
        if (sel) {
          const tr = tribe(sel.tribe), x = 8, y = 54; ctx.fillStyle = "rgba(6,20,13,.82)"; ctx.beginPath(); ctx.roundRect(x, y, 236, 146, 10); ctx.fill();
          ctx.strokeStyle = `hsl(${sel.hue},70%,60%)`; ctx.lineWidth = 2; ctx.stroke();
          const stage = sel.age < 2 ? "Baby" : sel.age < 9 ? "Adult" : "Elder";
          U.text(ctx, `${sel.name}`, x + 12, y + 22, 17, `hsl(${sel.hue},80%,80%)`, "left", 800);
          U.text(ctx, `${stage}, ${Math.floor(sel.age)} yrs · ${sel.trait}`, x + 12, y + 40, 12, "#c9d6cd", "left", 600);
          U.text(ctx, tr ? (tr.huts.length ? `Lives in ${tr.name}` : `Nomad, ${tr.name} tribe`) : "", x + 12, y + 56, 12, "#c9d6cd", "left", 600);
          const doing = { food: "Going to eat 🫐", eat: "Eating 😋", home: "Heading home 🏡", sleep: "Sleeping 💤", chop: "Off to get wood 🪓", chopping: "Chopping wood 🪓", haul: "Carrying wood 🪵", love: "Visiting a sweetheart 💕", plant: "Planting 🌱", walk: "Wandering", graze: "Nibbling grass 🌾", idle: "Thinking..." }[sel.st] || "";
          U.text(ctx, doing, x + 12, y + 74, 13, "#f3ecd8", "left", 700);
          bar(x + 12, y + 94, 100, 1 - sel.hunger, "#fdba74", "Full"); bar(x + 124, y + 94, 100, sel.energy, "#93c5fd", "Energy");
          bar(x + 12, y + 124, 100, sel.joy, "#f9a8d4", "Happy"); bar(x + 124, y + 124, 100, 1 - Math.min(1, smogAtP(sel.x, sel.y)), "#86efac", "Air");
          U.text(ctx, "✕", x + 220, y + 18, 13, "#c9d6cd", "center", 700);
        }
        // toasts
        let ty = TB().y0 - 40; for (let i = toast.length - 1; i >= 0; i--) { const t = toast[i]; t.a -= 1 / 60; if (t.a <= 0) { toast.splice(i, 1); continue; } ctx.globalAlpha = Math.min(1, t.a); ctx.font = "700 14px system-ui,sans-serif"; const tw = ctx.measureText(t.t).width; const tx = w / 2;
          ctx.fillStyle = "rgba(6,20,13,.8)"; ctx.fillRect(tx - tw / 2 - 10, ty - 17, tw + 20, 24); U.text(ctx, t.t, tx, ty, 14, t.c, "center", 700); ctx.globalAlpha = 1; ty -= 28; }
        // toolbar
        const tb = TB(); ctx.fillStyle = "rgba(6,20,13,.78)"; ctx.fillRect(tb.x0 - 6, tb.y0 - 22, tb.bw * tb.n + 12, tb.bh + 30);
        U.text(ctx, TOOLS[tool].n + (TOOLS[tool].c ? ` · ${TOOLS[tool].c}✨` : "") + " — " + TOOLS[tool].d, w / 2, tb.y0 - 7, Math.min(13, w / 50), "#c9d6cd", "center", 600);
        TOOLS.forEach((T, i) => { const x = tb.x0 + i * tb.bw; const can = s.spark >= T.c;
          ctx.fillStyle = i === tool ? "rgba(134,239,172,.28)" : "rgba(255,255,255,.06)"; ctx.beginPath(); ctx.roundRect(x + 3, tb.y0 + 2, tb.bw - 6, tb.bh - 6, 10); ctx.fill();
          if (i === tool) { ctx.strokeStyle = "#86efac"; ctx.lineWidth = 2; ctx.stroke(); }
          ctx.globalAlpha = can ? 1 : 0.4; ctx.font = `${tb.bh * 0.42}px serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(T.i, x + tb.bw / 2, tb.y0 + tb.bh * 0.42); ctx.textBaseline = "alphabetic";
          if (T.c) U.text(ctx, String(T.c), x + tb.bw / 2, tb.y0 + tb.bh - 9, 10, "#fde68a", "center", 700); ctx.globalAlpha = 1; });
        if (paused) U.text(ctx, "Paused", w / 2, h / 2, 30, "#f3ecd8", "center", 800);
        // tool preview at cursor
        if (cursor && TOOLS[tool].id !== "look" && !drag && cursor.y < tb.y0 - 24 && cursor.y > 46) { ctx.globalAlpha = 0.7; ctx.font = "26px serif"; ctx.textAlign = "center"; ctx.fillText(TOOLS[tool].i, cursor.x, cursor.y - 6); ctx.globalAlpha = 1; }
      }
      return {
        destroy() { save(s); offPtr(); canvas.removeEventListener("wheel", wheel); },
        resize() {}
      };
    }
  });

  /* ---------- art ---------- */
  function drawBlob(c, b, k, time, selected) {
    const baby = b.age < 2, elder = b.age >= 9, r = (baby ? 6 + b.age * 2 : 10) * (b.size || 1) * k;
    const moving = b.st === "walk" || b.st === "food" || b.st === "home" || b.st === "chop" || b.st === "haul" || b.st === "love" || b.st === "plant";
    const hop = moving ? Math.abs(Math.sin(b.ph)) * 4 * k : 0, sq = moving ? 1 + Math.sin(b.ph * 2) * 0.08 : 1 + Math.sin(time * 2 + b.ph) * 0.03;
    const x = b.x, y = b.y - hop, sl = b.st === "sleep", L = elder ? 70 : 62, S = elder ? 30 : 70;
    if (b.hatch) { c.globalAlpha = 1 - b.hatch; }
    c.fillStyle = "rgba(0,0,0,.22)"; c.beginPath(); c.ellipse(b.x, b.y + 1, r * 0.9, r * 0.3, 0, 0, 7); c.fill();
    if (selected) { c.strokeStyle = "#fde047"; c.lineWidth = 2; c.beginPath(); c.ellipse(b.x, b.y + 1, r * 1.3, r * 0.5, 0, 0, 7); c.stroke(); }
    const g = c.createRadialGradient(x - r * 0.35, y - r * 1.2, r * 0.1, x, y - r * 0.8, r * 1.2);
    g.addColorStop(0, `hsl(${b.hue},${S}%,${L + 18}%)`); g.addColorStop(1, `hsl(${b.hue},${S}%,${L - 14}%)`);
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y - r * 0.85 / sq, r * sq, r * 0.9 / sq, 0, 0, 7); c.fill();
    c.strokeStyle = `hsla(${b.hue},${S}%,${L - 35}%,.7)`; c.lineWidth = 1.2 * k; c.stroke();
    if (b.fraz) { c.strokeStyle = "#fde047"; c.lineWidth = 1.2; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * r * 0.35, y - r * 1.6); c.lineTo(x + i * r * 0.45, y - r * 2.1 - Math.random() * 3); c.stroke(); } }
    // face
    const f = b.face || 1, ey = y - r * 0.95, blink = sl || Math.sin(time * 1.3 + b.ph * 3) > 0.97;
    c.fillStyle = "#1e1b2e";
    for (const ex of [-0.32, 0.32]) { const X = x + (ex + f * 0.1) * r; if (blink) c.fillRect(X - r * 0.13, ey, r * 0.26, Math.max(1, r * 0.07)); else { c.beginPath(); c.arc(X, ey, r * 0.13, 0, 7); c.fill(); c.fillStyle = "#fff"; c.fillRect(X - r * 0.03, ey - r * 0.08, Math.max(1, r * 0.07), Math.max(1, r * 0.07)); c.fillStyle = "#1e1b2e"; } }
    c.strokeStyle = "#1e1b2e"; c.lineWidth = Math.max(1, r * 0.08); c.beginPath();
    const j = b.joy == null ? 0.8 : b.joy;
    if (j > 0.55) c.arc(x + f * r * 0.1, y - r * 0.68, r * 0.18, 0.2, Math.PI - 0.2); else if (j > 0.3) { c.moveTo(x - r * 0.12 + f * r * 0.1, y - r * 0.58); c.lineTo(x + r * 0.12 + f * r * 0.1, y - r * 0.58); } else c.arc(x + f * r * 0.1, y - r * 0.45, r * 0.16, Math.PI + 0.3, -0.3);
    c.stroke();
    if (j > 0.7) { c.fillStyle = "rgba(244,114,182,.45)"; c.beginPath(); c.arc(x - r * 0.55, y - r * 0.68, r * 0.13, 0, 7); c.arc(x + r * 0.55, y - r * 0.68, r * 0.13, 0, 7); c.fill(); }
    if (elder) { c.strokeStyle = "#78350f"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + f * r * 1.1, y); c.lineTo(x + f * r * 1.05, y - r * 1.2); c.stroke(); }
    if (b.carry) { c.fillStyle = "#92400e"; c.fillRect(x - r * 0.8, y - r * 2.05, r * 1.6, r * 0.38); c.fillStyle = "#d6a36b"; c.fillRect(x + r * 0.6, y - r * 2.05, r * 0.2, r * 0.38); }
    if (sl) { c.font = `700 ${10 * k}px system-ui`; c.fillStyle = "#e0e7ff"; c.textAlign = "center"; c.fillText("z", x + r * 0.9, y - r * 1.8 - (time * 6 % 6)); }
    else if (b.st === "love") { c.font = `${10 * k}px serif`; c.textAlign = "center"; c.fillText("💗", x, y - r * 2.1); }
    else if (b.st === "food" && b.hunger > 0.7) { c.font = `${10 * k}px serif`; c.textAlign = "center"; c.fillText("🫐", x, y - r * 2.1); }
    c.globalAlpha = 1;
  }
  function drawTree(c, x, y, s, burn) {
    c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(x, y + 1, 12 * s, 4 * s, 0, 0, 7); c.fill();
    c.fillStyle = burn ? "#3f2a1a" : "#7c4a24"; c.fillRect(x - 3 * s, y - 16 * s, 6 * s, 17 * s);
    const col = burn ? ["#3f3f46", "#52525b"] : ["#2f7d3a", "#4caf50"];
    c.fillStyle = col[0]; c.beginPath(); c.arc(x, y - 24 * s, 14 * s, 0, 7); c.arc(x - 9 * s, y - 17 * s, 9 * s, 0, 7); c.arc(x + 9 * s, y - 17 * s, 9 * s, 0, 7); c.fill();
    c.fillStyle = col[1]; c.beginPath(); c.arc(x - 3 * s, y - 28 * s, 8 * s, 0, 7); c.fill();
  }
  function drawBush(c, x, y, b) {
    c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(x, y + 1, 10, 3, 0, 0, 7); c.fill();
    c.fillStyle = "#3f8f3a"; c.beginPath(); c.arc(x - 5, y - 5, 6, 0, 7); c.arc(x + 5, y - 5, 6, 0, 7); c.arc(x, y - 9, 7, 0, 7); c.fill();
    c.fillStyle = "#6366f1"; for (let i = 0; i < b; i++) { c.beginPath(); c.arc(x - 5 + i * 5, y - 7 - (i % 2) * 4, 2.2, 0, 7); c.fill(); }
  }
  function drawPile(c, x, y, n) { for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? "#818cf8" : "#4f46e5"; c.beginPath(); c.arc(x - 6 + (i % 3) * 6, y - 2 - Math.floor(i / 3) * 4, 3.2, 0, 7); c.fill(); } }
  function drawVent(c, v, time) {
    c.fillStyle = "#27272a"; c.beginPath(); c.ellipse(v.x, v.y, 16, 6, 0, 0, 7); c.fill();
    c.fillStyle = "#3f3f46"; c.fillRect(v.x - 6, v.y - 22, 12, 22); c.fillStyle = "#52525b"; c.fillRect(v.x - 8, v.y - 25, 16, 5);
    c.fillStyle = `rgba(168,85,247,${0.5 + 0.3 * Math.sin(time * 4)})`; c.fillRect(v.x - 4, v.y - 14, 8, 3);
    for (let i = 0; i < 3; i++) { const p = (time * 0.6 + i / 3) % 1; c.fillStyle = `rgba(80,66,96,${0.6 * (1 - p)})`; c.beginPath(); c.arc(v.x + Math.sin(p * 6 + i) * 6, v.y - 28 - p * 40, 6 + p * 12, 0, 7); c.fill(); }
  }
  function drawHut(c, x, y, hue, k = 1, night) {
    c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(x, y + 1, 20 * k, 6 * k, 0, 0, 7); c.fill();
    c.fillStyle = "#c7a17a"; c.beginPath(); c.ellipse(x, y - 8 * k, 17 * k, 11 * k, 0, Math.PI, 0); c.fill(); c.fillRect(x - 17 * k, y - 8 * k, 34 * k, 8 * k);
    c.fillStyle = `hsl(${hue},55%,45%)`; c.beginPath(); c.ellipse(x, y - 14 * k, 20 * k, 13 * k, 0, Math.PI, 0); c.fill();
    c.fillStyle = `hsl(${hue},60%,58%)`; c.beginPath(); c.ellipse(x - 4 * k, y - 20 * k, 9 * k, 5 * k, 0, Math.PI, 0); c.fill();
    c.fillStyle = night ? "#fbbf24" : "#3b2a1a"; c.beginPath(); c.ellipse(x, y - 4 * k, 5 * k, 7 * k, 0, Math.PI, 0); c.fill(); c.fillRect(x - 5 * k, y - 4 * k, 10 * k, 4 * k);
  }
})();
