/* Blob Haven — a life-sim god sandbox (inspired by classic blob life-sims; all names, art, text and
 * the "Blobbish" language here are our own).
 * Every blob has a name, face, job, likes and dislikes, friends and enemies, and a memory of what happened
 * to it — including what YOU, their god, did. Tribes settle, farm, bake, smith, trade, squabble, elect
 * mayors and grow from camps into kingdoms. Gloom vents leak smog and Gloomlings. Quests level you up and
 * unlock new powers. Touch, mouse, keyboard and controller (cursor). The world saves itself. */
(function () {
  const U = GG.util;
  const WW = 2600, WH = 1800, TS = 20, GW = WW / TS, GH = WH / TS;
  const SG = 40, SW = WW / SG, SH = WH / SG;
  const SAVE = "va_blobhaven";
  const YEAR = 90, DAY = 160;
  const TOOLS = [
    { id: "hand", i: "✋", n: "Hand", c: 0, lv: 1, d: "Tap a blob to meet it, or hold and drag to pick it up. Tap trees, rocks, bushes and critters to see what happens!" },
    { id: "food", i: "🍞", n: "Food", c: 2, lv: 1, d: "Drop a basket of food. Blobs remember gifts." },
    { id: "wood", i: "🪵", n: "Wood", c: 3, lv: 1, d: "Drop logs. Builders carry them home." },
    { id: "tree", i: "🌳", n: "Tree", c: 3, lv: 1, d: "Plant a tree. Trees clean smog and give wood." },
    { id: "rain", i: "🌧", n: "Rain", c: 5, lv: 2, d: "Rain grows crops and berries and washes away smog." },
    { id: "stone", i: "🪨", n: "Stone", c: 4, lv: 2, d: "Drop stone for bigger buildings." },
    { id: "bless", i: "💖", n: "Bless", c: 4, lv: 3, d: "Heal, feed and cheer up blobs nearby. They'll adore you." },
    { id: "egg", i: "🥚", n: "New Blob", c: 12, lv: 3, d: "A new blob hatches and joins the nearest tribe." },
    { id: "air", i: "🌀", n: "Fresh Air", c: 5, lv: 4, d: "Blow smog away." },
    { id: "zap", i: "⚡", n: "Lightning", c: 6, lv: 4, d: "Destroy Gloom vents and Gloomlings. Blobs nearby get frazzled and fear you." },
    { id: "monster", i: "👾", n: "Gloomlings", c: 6, lv: 5, d: "Send Gloomlings. Guards will fight them, and blobs will fear you!" }
  ];
  const LIKES = [["bread", "🍞"], ["cheese", "🧀"], ["fish", "🐟"], ["berries", "🫐"], ["rain", "🌧"], ["sunshine", "☀️"], ["flowers", "🌸"], ["building", "🔨"], ["stories", "📖"], ["music", "🎵"], ["the god", "✨"], ["night", "🌙"], ["trees", "🌳"], ["naps", "💤"]];
  const PROF = {
    kid: { n: "Kid", i: "🧸" }, gatherer: { n: "Gatherer", i: "🧺" }, woodcutter: { n: "Woodcutter", i: "🪓" }, mason: { n: "Stonemason", i: "⛏️" },
    farmer: { n: "Farmer", i: "🌾" }, baker: { n: "Baker", i: "🍞" }, fisher: { n: "Fisher", i: "🎣" }, smith: { n: "Blacksmith", i: "🔨" },
    builder: { n: "Builder", i: "🏗️" }, guard: { n: "Guard", i: "🛡️" }, ranger: { n: "Ranger", i: "🧭" }, trader: { n: "Trader", i: "🐪" }, elder: { n: "Elder", i: "🦯" }
  };
  const BLD = {
    hut: { n: "Hut", w: 3, s: 0, home: 3 }, house: { n: "House", w: 4, s: 3, home: 5 }, farm: { n: "Farm", w: 2, s: 0 },
    bakery: { n: "Bakery", w: 5, s: 2 }, pen: { n: "Cow Pen", w: 4, s: 0 }, smithy: { n: "Smithy", w: 3, s: 5 },
    market: { n: "Market", w: 6, s: 1 }, tower: { n: "Watchtower", w: 2, s: 6 }, hall: { n: "Town Hall", w: 8, s: 8 }, castle: { n: "Castle", w: 10, s: 20 }
  };
  const TIERS = ["Camp", "Hamlet", "Village", "Town", "Kingdom"];
  const SYL = ["mo", "bu", "li", "pa", "zo", "ki", "nu", "fe", "ro", "ta", "wi", "go", "pi", "lu", "da", "mi", "bo", "sa", "ne", "yu", "ble", "glo", "pop", "wub"];
  const BLOBBISH = ["blib", "mub", "wa", "zee", "plop", "nuu", "bip", "goo", "flib", "oop", "wib", "dum", "pa", "lee", "boo", "mip"];
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const nm = (n = 2) => { let s = ""; for (let i = 0; i < n; i++) s += pick(SYL); return s[0].toUpperCase() + s.slice(1); };
  const gib = () => { let s = pick(BLOBBISH); if (Math.random() < 0.6) s += " " + pick(BLOBBISH); return s + pick(["!", "~", "?", "."]); };
  const health = s => { let t = 0; for (const v of s.smog) t += Math.min(1, v); return Math.max(0, Math.round(100 - t / (SW * SH) * 400)); };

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
      h[y * GW + x] = v * 1.05 - fall * fall * 0.7 + 0.14;
    }
    return h;
  }
  const hAt = (s, x, y) => { const fx = x / TS - 0.5, fy = y / TS - 0.5; if (fx < 0 || fy < 0 || fx >= GW - 1 || fy >= GH - 1) return 0; const ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, a = s.h[iy * GW + ix], b = s.h[iy * GW + ix + 1], c = s.h[(iy + 1) * GW + ix], d = s.h[(iy + 1) * GW + ix + 1]; return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty; };
  const biomeAt = (x, y) => { const t = y / WH + Math.sin(x / 260) * 0.04; return t < 0.24 ? "cold" : t > 0.78 ? "hot" : "mild"; };
  const isLand = (s, x, y) => { const v = hAt(s, x, y); return v > 0.35 && v < 0.82; };
  function terrainCanvas(s) {
    const c = document.createElement("canvas"); c.width = WW / 2; c.height = WH / 2; const g = c.getContext("2d"), r = GG.seeded(s.seed + 7);
    const img = g.createImageData(c.width, c.height);
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const v = hAt(s, x * 2, y * 2), j = (r() - 0.5) * 8; let col;
      if (v < 0.22) col = [22, 70, 120]; else if (v < 0.3) col = [32, 104, 160]; else if (v < 0.35) col = [70, 160, 190];
      else if (v < 0.39) col = [232, 214, 160]; else if (v < 0.62) col = [92 - (v - 0.39) * 60, 172 - (v - 0.39) * 90, 74]; else if (v < 0.82) col = [96 - (v - 0.62) * 80, 132 - (v - 0.62) * 60, 70]; else col = [150, 150, 160];
      if (v >= 0.39 && v < 0.82) { const bm = biomeAt(x * 2, y * 2); if (bm === "cold") col = [col[0] * 0.4 + 140, col[1] * 0.4 + 140, col[2] * 0.4 + 145]; else if (bm === "hot") col = [col[0] * 0.45 + 120, col[1] * 0.5 + 85, col[2] * 0.4 + 30]; }
      const i = (y * c.width + x) * 4; img.data[i] = col[0] + j; img.data[i + 1] = col[1] + j; img.data[i + 2] = col[2] + j; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    for (let k = 0; k < 1500; k++) { const x = r() * WW, y = r() * WH; if (!isLand(s, x, y) || hAt(s, x, y) > 0.62) continue; g.fillStyle = ["#fde68a", "#f9a8d4", "#fff", "#c4b5fd"][k % 4]; g.globalAlpha = 0.7; g.fillRect(x / 2, y / 2, 1.5, 1.5); }
    g.globalAlpha = 1;
    return c;
  }
  const walkable = (s, x0, y0, x1, y1) => { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 15); for (let i = 1; i < n; i++) if (!isLand(s, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false; return true; };
  const randLand = (s, tries = 200, ok) => { for (let i = 0; i < tries; i++) { const x = 80 + Math.random() * (WW - 160), y = 80 + Math.random() * (WH - 160); if (isLand(s, x, y) && (!ok || ok(x, y))) return { x, y }; } return null; };
  function nearLand(s, x, y) { if (isLand(s, x, y)) return { x, y }; for (let r = 10; r < 600; r += 10) for (let a = 0; a < 6.28; a += 0.4) { const X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (isLand(s, X, Y)) return { x: X, y: Y }; } return { x: WW / 2, y: WH / 2 }; }

  /* ---------- world ---------- */
  function newBlob(s, x, y, tribe, hue, age = 2.5) {
    const likes = []; while (likes.length < 3) { const l = pick(LIKES)[0]; if (!likes.includes(l)) likes.push(l); }
    let dis = pick(LIKES)[0]; while (likes.includes(dis)) dis = pick(LIKES)[0];
    return { id: s.nid++, x, y, tx: x, ty: y, hue: hue == null ? Math.random() * 360 : hue, size: rnd(0.85, 1.15), age, life: rnd(13, 17),
      name: nm(), face: { e: Math.floor(Math.random() * 5), a: Math.random() < 0.4 ? 1 + Math.floor(Math.random() * 4) : 0 }, brave: Math.random() < 0.3,
      tribe, prof: age < 2 ? "kid" : "gatherer", likes, dis, aff: {}, mem: [], love: 0.1, fear: 0, hunger: 0.2, energy: 0.9, joy: 0.7, hp: 3, dir: 1,
      st: "idle", t: Math.random() * 2, mateCd: rnd(10, 25), chatCd: rnd(2, 8), ph: Math.random() * 6 };
  }
  function newTribe(s, hue, x, y) { const t = { id: s.nid++, name: nm(2) + pick(["ville", " Hollow", "ton", " Glen", "bury", " Hill"]), hue, cx: x, cy: y, bld: [], store: { food: 6, fish: 0, wheat: 0, bread: 0, cheese: 0, wood: 0, stone: 0, tools: 0, weapons: 0 }, rel: {}, mayor: null, elect: 0 }; s.tribes.push(t); return t; }
  function newWorld() {
    const s = { v: 2, seed: Math.floor(Math.random() * 1e9), nid: 1, time: 0, day: 0.3, dayN: 1, weather: "sun", wT: 80, spark: 30, xp: 0, lvl: 1, qDone: {}, qGen: 0,
      blobs: [], tribes: [], trees: [], rocks: [], bushes: [], piles: [], vents: [], mons: [], graves: [], smog: [],
      stats: { born: 0, vents: 0, planted: 0, peak: 0, bread: 0, cheese: 0, trades: 0, elections: 0, thrown: 0, carried: 0, blessed: 0, monsters: 0, godFood: 0, friends: 0, rains: 0, raids: 0 }, ventT: 120, wind: 0.4 };
    s.h = makeHeight(s.seed); s.smog = new Float32Array(SW * SH);
    for (let i = 0; i < 260; i++) { const p = randLand(s); if (p) s.trees.push({ x: p.x, y: p.y, s: rnd(0.8, 1.3), g: 1, k: biomeAt(p.x, p.y) }); }
    for (let i = 0; i < 70; i++) { const p = randLand(s, 300, (x, y) => hAt(s, x, y) > 0.55); if (p) s.rocks.push({ x: p.x, y: p.y, n: 12, s: rnd(0.8, 1.3) }); }
    for (let i = 0; i < 110; i++) { const p = randLand(s); if (p) s.bushes.push({ x: p.x, y: p.y, b: 3, rg: 0 }); }
    for (let k = 0; k < 3; k++) {
      const hue = [25, 205, 300][k] + rnd(-15, 15), p = randLand(s, 300, (x, y) => s.tribes.every(t => Math.hypot(t.cx - x, t.cy - y) > 700)) || randLand(s), t = newTribe(s, hue, p.x, p.y);
      const fam = []; for (let i = 0; i < 5; i++) { const b = newBlob(s, p.x + rnd(-40, 40), p.y + rnd(-30, 30), t.id, hue + rnd(-15, 15), rnd(2.2, 4.5)); fam.push(b); s.blobs.push(b); } for (const a of fam) for (const o of fam) if (a !== o) a.aff[o.id] = rnd(0.15, 0.35);
    }
    s.critters = makeCritters(s);
    return s;
  }
  function makeCritters(s, n = 45) { const out = []; for (let i = 0; i < n; i++) { const p = randLand(s); if (!p) continue; const bm = biomeAt(p.x, p.y), r = Math.random(); out.push({ x: p.x, y: p.y, tx: p.x, ty: p.y, k: bm === "cold" ? (r < 0.6 ? "fox" : "bunny") : bm === "hot" ? (r < 0.6 ? "lizard" : "bunny") : (r < 0.55 ? "bunny" : r < 0.8 ? "bird" : "hedgehog"), t: Math.random() * 3, ph: Math.random() * 6, hop: 0 }); } return out; }
  function load() { try { const d = JSON.parse(localStorage.getItem(SAVE) || "null"); if (!d || d.v !== 2) return null; const s = d.s; s.smog = Float32Array.from(s.smog); s.h = makeHeight(s.seed); if (!s.critters) s.critters = makeCritters(s); return s; } catch (e) { return null; } }
  function save(s) { try { const o = Object.assign({}, s); delete o.h; o.smog = Array.from(s.smog, v => Math.round(v * 100) / 100); o.blobs = s.blobs.map(b => { const c = Object.assign({}, b); delete c.tgt; delete c.mate; delete c.chatW; delete c.path; delete c.pathEnd; return c; }); localStorage.setItem(SAVE, JSON.stringify({ v: 2, s: o })); } catch (e) {} }

  /* ---------- quests ---------- */
  const anyT = (s, f) => s.tribes.some(f), built = (t, k) => t.bld.some(b => b.t === k && b.p >= 1);
  const tierOf = t => built(t, "castle") ? 4 : built(t, "hall") ? 3 : t.bld.filter(b => b.p >= 1).length >= 5 ? 2 : t.bld.some(b => b.p >= 1) ? 1 : 0;
  const QUESTS = [
    { id: "feed", t: "Drop food and let a blob eat it", f: s => s.stats.godFood >= 1, xp: 40 },
    { id: "carry", t: "Pick up a blob and set it down gently", f: s => s.stats.carried >= 1, xp: 40 },
    { id: "shake", t: "Tap a tree with ✋ to shake down fruit", f: s => (s.stats.shakes || 0) >= 1, xp: 40 },
    { id: "friend", t: "Watch two blobs become friends", f: s => s.stats.friends >= 1, xp: 50 },
    { id: "hamlet", t: "A tribe builds its first hut", f: s => anyT(s, t => tierOf(t) >= 1), xp: 60 },
    { id: "rain", t: "Make it rain", f: s => s.stats.rains >= 1, xp: 40 },
    { id: "baby", t: "A baby blob is born", f: s => s.stats.born >= 1, xp: 60 },
    { id: "farm", t: "A village builds a farm", f: s => anyT(s, t => built(t, "farm")), xp: 60 },
    { id: "bread", t: "A baker bakes bread", f: s => s.stats.bread >= 1, xp: 70 },
    { id: "trees", t: "Plant 10 trees", f: s => s.stats.planted >= 10, xp: 60 },
    { id: "village", t: "Grow a Hamlet into a Village", f: s => anyT(s, t => tierOf(t) >= 2), xp: 90 },
    { id: "cheese", t: "Make cheese (needs a bakery and a cow pen)", f: s => s.stats.cheese >= 1, xp: 80 },
    { id: "pop20", t: "Reach 20 blobs", f: s => s.blobs.length >= 20, xp: 90 },
    { id: "vent", t: "Destroy a Gloom vent", f: s => s.stats.vents >= 1, xp: 80 },
    { id: "smith", t: "A village builds a smithy", f: s => anyT(s, t => built(t, "smithy")), xp: 90 },
    { id: "gloom", t: "Blobs defeat a Gloomling", f: s => s.stats.monsters >= 1, xp: 90 },
    { id: "trade", t: "Two villages trade", f: s => s.stats.trades >= 1, xp: 110 },
    { id: "bless", t: "Bless 10 blobs", f: s => s.stats.blessed >= 10, xp: 90 },
    { id: "town", t: "Grow a Village into a Town", f: s => anyT(s, t => tierOf(t) >= 3), xp: 150 },
    { id: "mayor", t: "A town elects a mayor", f: s => s.stats.elections >= 1, xp: 120 },
    { id: "pop40", t: "Reach 40 blobs", f: s => s.blobs.length >= 40, xp: 150 },
    { id: "kingdom", t: "Grow a Town into a Kingdom", f: s => anyT(s, t => tierOf(t) >= 4), xp: 250 },
    { id: "clean", t: "Keep the air above 95% with 50 blobs", f: s => s.blobs.length >= 50 && health(s) >= 95, xp: 200 }
  ];
  const GENQ = [["Bake {n} more bread", "bread", 10], ["Defeat {n} more Gloomlings", "monsters", 3], ["Welcome {n} more babies", "born", 5],
    ["Plant {n} more trees", "planted", 10], ["Complete {n} more trades", "trades", 3], ["Bless {n} more blobs", "blessed", 10], ["Destroy {n} more vents", "vents", 2]];
  function genQuest(s) { const k = s.qGen % GENQ.length, lap = Math.floor(s.qGen / GENQ.length) + 1, [txt, stat, base] = GENQ[k], n = base * lap; if (!s.qg || s.qg.i !== s.qGen) s.qg = { i: s.qGen, from: s.stats[stat] || 0 }; const from = s.qg.from; return { id: "g" + s.qGen, t: txt.replace("{n}", n), f: s2 => (s2.stats[stat] || 0) - from >= n, xp: 100 + lap * 40, gen: 1 }; }
  function curQuests(s) { const out = []; for (const q of QUESTS) if (!s.qDone[q.id]) { out.push(q); if (out.length >= 3) return out; } out.push(genQuest(s)); return out; }
  const xpNeed = l => 120 + (l - 1) * 90;

  GG.registerGame({
    id: "blob-haven", title: "Blob Haven", category: "Strategy", tags: ["sandbox", "god game", "life sim", "simulation", "cozy", "blobs"],
    desc: "A living world of blobs with their own names, jobs, friends, enemies and memories. They farm, bake, trade, squabble, elect mayors and grow from camps into kingdoms. Be a kind god or a scary one. They'll remember.",
    w: 960, h: 600, fill: 620, minScale: 0.75, featured: true, pad: "cursor", music: "calm",
    howto: {
      goal: "You're the god of a little island of blobs. Do a lot or do nothing: they live their own lives either way. Every blob remembers what you did. Quests level you up and unlock new powers. Loving (and scared) blobs pray and give you ✨ sparks.",
      touch: ["Pick a power at the bottom, then tap the island", "✋ Hand: tap a blob to meet it, hold and drag to pick it up, flick to toss", "Drag the ground to move around, pinch to zoom", "Tap a village sign to see the village"],
      keys: ["1–9, 0 and - pick a power, click to use", "Drag, WASD or arrows to move around, wheel to zoom", "P pauses, N starts a new island"],
      pad: ["Stick moves the cursor, A uses the power", "LB / RB change power"],
      tips: ["Villages grow into Hamlets, Villages, Towns and Kingdoms as they build", "Bakers need a farm for bread and a cow pen for cheese", "Blobs who like the same things become friends, and friends have babies", "Tossing blobs is funny, but they won't forget it!"]
    },
    thumb(ctx, w, h, t) {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#1f6aa0"); g.addColorStop(1, "#164a75"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#e8d6a0"; ctx.beginPath(); ctx.ellipse(w / 2, h * 0.62, w * 0.46, h * 0.32, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#5aa04a"; ctx.beginPath(); ctx.ellipse(w / 2, h * 0.6, w * 0.42, h * 0.27, 0, 0, 7); ctx.fill();
      const sc = h / 200;
      drawBuilding(ctx, { t: "house", x: w * 0.28, y: h * 0.56, p: 1 }, 30, t, false, sc * 1.2);
      drawBuilding(ctx, { t: "bakery", x: w * 0.5, y: h * 0.47, p: 1 }, 30, t, false, sc * 1.1);
      for (const [x, y] of [[0.75, 0.42], [0.83, 0.56], [0.15, 0.68]]) drawTree(ctx, w * x, h * y, sc * 1.2);
      [[0.42, 0.72, 30, "baker"], [0.6, 0.66, 200, "guard"], [0.7, 0.79, 320, "farmer"], [0.3, 0.8, 120, "kid"]].forEach(([x, y, hue, prof], i) =>
        drawBlob(ctx, { x: w * x, y: h * y, hue, size: 1, age: prof === "kid" ? 1.2 : 4, joy: 0.9, st: "walk", ph: t * 6 + i, face: { e: i % 5, a: 0 }, prof, dir: 1 }, sc * 1.5, t));
      drawBubble(ctx, { x: w * 0.42, y: h * 0.72, age: 4, size: sc * 1.5, bub: { txt: "blib!", icon: "🍞", t: 1 } }, 1);
    },
    create(canvas, ctx, api) {
      const fx = GG.FX();
      let s = load() || newWorld(), terr = terrainCanvas(s), tool = 0, sel = null, selT = null, paused = false, toast = [], saveT = 0, simAcc = 0, rainAt = null, rainT = 0, cursor = null, qOpen = false, ui = [];
      let bolts = [], puffs = [], hearts = [], held = null, pend = null, lastPtr = [];
      const shore = []; for (let i = 0; i < 6000 && shore.length < 300; i++) { const x = rnd(60, WW - 60), y = rnd(60, WH - 60), v = hAt(s, x, y); if (v > 0.355 && v < 0.385) shore.push({ x, y }); }
      let landG = null, bfsD = new Int32Array(GW * GH), bfsQ = new Int32Array(GW * GH);
      const buildLand = () => { landG = new Uint8Array(GW * GH); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) landG[y * GW + x] = isLand(s, x * TS + TS / 2, y * TS + TS / 2) ? 1 : 0; };
      buildLand();
      function findPath(x0, y0, x1, y1) {
        const c = (x, y) => U.clamp(Math.floor(y / TS), 0, GH - 1) * GW + U.clamp(Math.floor(x / TS), 0, GW - 1);
        let a = c(x0, y0); const goal = c(x1, y1), gx = goal % GW, gy = (goal / GW) | 0; let hit = -1;
        bfsD.fill(-1); let h = 0, n = 0; bfsQ[n++] = a; bfsD[a] = a;
        while (h < n) { const i = bfsQ[h++]; if (Math.abs(i % GW - gx) <= 2 && Math.abs(((i / GW) | 0) - gy) <= 2) { hit = i; break; } if (n > 9000) break; const x = i % GW, y = (i / GW) | 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= GW || yy >= GH) continue; const j = yy * GW + xx; if (bfsD[j] >= 0 || !landG[j]) continue; if (dx && dy && (!landG[y * GW + xx] || !landG[yy * GW + x])) continue; bfsD[j] = i; bfsQ[n++] = j; } }
        if (hit < 0) return null;
        const pts = []; let i = hit; while (i !== a) { pts.push({ x: (i % GW) * TS + TS / 2, y: ((i / GW) | 0) * TS + TS / 2 }); i = bfsD[i]; } pts.reverse();
        const out = []; for (let k = 0; k < pts.length; k += 2) out.push(pts[k]); out.push({ x: x1, y: y1 }); return out;
      }
      const cam = { x: WW / 2, y: WH / 2, z: 1.3 };
      const W = () => api.w, H = () => api.h;
      const fitZoom = () => Math.max(Math.min(W() / WW, H() / WH) * 1.05, 0.3);
      { const t = s.tribes[0]; if (t) { cam.x = t.cx; cam.y = t.cy; } }
      const toW = (x, y) => ({ x: (x - W() / 2) / cam.z + cam.x, y: (y - H() / 2) / cam.z + cam.y });
      const toS = (x, y) => ({ x: (x - cam.x) * cam.z + W() / 2, y: (y - cam.y) * cam.z + H() / 2 });
      const say = (t, c = "#fef3c7") => { toast.push({ t, c, a: 4 }); if (toast.length > 3) toast.shift(); };
      const tribe = id => s.tribes.find(t => t.id === id);
      const blobById = id => s.blobs.find(b => b.id === id);
      const mem = (b, txt) => { b.mem.unshift(`Day ${s.dayN}: ${txt}`); if (b.mem.length > 6) b.mem.pop(); };
      const isNight = () => s.day > 0.78 || s.day < 0.12;
      const bubble = (b, txt, icon, t = 2.4) => { b.bub = { txt, icon, t }; };
      function godAct(x, y, r, love, fear, text, filter) { for (const b of s.blobs) if (Math.hypot(b.x - x, b.y - y) < r && (!filter || filter(b))) { b.love = U.clamp(b.love + love, 0, 1); b.fear = U.clamp(b.fear + fear, 0, 1); if (text) mem(b, text); } }
      function nearest(list, x, y, ok, maxD = 1e9) { let best = null, bd = maxD; for (const o of list) { if (ok && !ok(o)) continue; const d = Math.hypot(o.x - x, o.y - y); if (d < bd) { bd = d; best = o; } } return best; }
      function goTo(b, x, y, st, t = 30) { const p = nearLand(s, U.clamp(x, 30, WW - 30), U.clamp(y, 30, WH - 30)); b.tx = p.x; b.ty = p.y; b.st = st; b.t = Math.max(t, Math.hypot(p.x - b.x, p.y - b.y) / 30); b.path = null; }
      const affOf = (a, b) => a.aff[b.id] || 0;
      function bump(a, b, v) {
        const before = a.aff[b.id] || 0, n = U.clamp(before + v, -1, 1); a.aff[b.id] = n;
        if (before < 0.5 && n >= 0.5) { s.stats.friends++; mem(a, `Became friends with ${b.name}`); }
        if (before > -0.4 && n <= -0.4) mem(a, `Can't stand ${b.name} anymore`);
        const ks = Object.keys(a.aff); if (ks.length > 12) { ks.sort((p, q) => Math.abs(a.aff[p]) - Math.abs(a.aff[q])); delete a.aff[ks[0]]; }
      }

      /* ----- input ----- */
      const ptrs = new Map(); let drag = null, pinch = null;
      const blobAt = w => { let best = null, bd = 18 / Math.min(1, cam.z) + 4; for (const b of s.blobs) { if (b.inHut && b.st === "sleep") continue; const d = Math.hypot(b.x - w.x, b.y - 9 - w.y); if (d < bd) { bd = d; best = b; } } return best; };
      const offPtr = GG.pointer(canvas, api, {
        down(p, e) {
          const id = e && e.pointerId != null ? e.pointerId : "m"; ptrs.set(id, p); cursor = p;
          if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z }; drag = null; pend = null; return; }
          for (let i = ui.length - 1; i >= 0; i--) { const r = ui[i]; if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { r.fn(); drag = null; return; } }
          const w = toW(p.x, p.y);
          if (TOOLS[tool].id === "hand") { const b = blobAt(w); if (b) { pend = { b, sx: p.x, sy: p.y }; lastPtr = [{ x: w.x, y: w.y, t: performance.now() }]; return; } }
          drag = { sx: p.x, sy: p.y, cx: cam.x, cy: cam.y, moved: false };
        },
        move(p, e) {
          const id = e && e.pointerId != null ? e.pointerId : "m"; if (ptrs.has(id)) ptrs.set(id, p); cursor = p;
          if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; cam.z = U.clamp(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, fitZoom(), 3); return; }
          const w = toW(p.x, p.y);
          if (pend && !held && Math.hypot(p.x - pend.sx, p.y - pend.sy) > 6) { held = pend.b; held.held = 1; held.st = "held"; held.fly = null; held.inHut = 0; bubble(held, pick(["wheee", "oop!", "ahh!", "bwa?"]), "😮"); GG.sfx("pop", { pitch: 1.3 }); }
          if (held) { held.x = w.x; held.y = w.y + 18; lastPtr.push({ x: w.x, y: w.y, t: performance.now() }); if (lastPtr.length > 5) lastPtr.shift(); return; }
          if (!drag) return; const dx = p.x - drag.sx, dy = p.y - drag.sy;
          if (Math.hypot(dx, dy) > 10) drag.moved = true;
          if (drag.moved) { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; sel = null; }
        },
        up(p, e) {
          const id = e && e.pointerId != null ? e.pointerId : "m"; ptrs.delete(id);
          if (pinch) { if (ptrs.size < 2) pinch = null; drag = null; return; }
          if (held) { release(); pend = null; return; }
          if (pend) { sel = pend.b; selT = null; pend = null; GG.sfx("pop", { pitch: 1.5 }); bubble(sel, gib(), "👋", 1.6); return; }
          if (drag && !drag.moved) use(toW(p.x, p.y));
          drag = null;
        }
      });
      function release() {
        const b = held; held = null; b.held = 0;
        const a = lastPtr[0], z = lastPtr[lastPtr.length - 1], dt = Math.max(0.016, (z.t - a.t) / 1000), vx = (z.x - a.x) / dt, vy = (z.y - a.y) / dt, sp = Math.hypot(vx, vy);
        if (sp > 500 && performance.now() - z.t < 120) { b.fly = { vx: U.clamp(vx, -900, 900) * 0.6, vy: U.clamp(vy, -900, 900) * 0.6, z: 30, vz: 160 }; b.st = "fly"; s.stats.thrown++; b.fear = Math.min(1, b.fear + 0.25); b.joy = Math.max(0, b.joy - 0.3); mem(b, "Got TOSSED by the Great One!"); godAct(b.x, b.y, 200, 0, 0.05, null, o => o !== b); GG.sfx("slash"); }
        else { const p = nearLand(s, b.x, b.y); b.x = p.x; b.y = p.y; b.st = "idle"; b.t = 1; s.stats.carried++; b.love = Math.min(1, b.love + 0.05); mem(b, "Was carried by the Great One"); bubble(b, gib(), "😲"); GG.sfx("pop"); }
      }
      const wheel = e => { e.preventDefault(); const f = e.deltaY < 0 ? 1.12 : 1 / 1.12; cam.z = U.clamp(cam.z * f, fitZoom(), 3); };
      canvas.addEventListener("wheel", wheel, { passive: false });

      /* ----- powers ----- */
      function use(w) {
        const T = TOOLS[tool];
        if (T.id === "hand") { if (poke(w)) return; for (const t of s.tribes) if (t.bld.length && Math.hypot(t.cx - w.x, t.cy - 60 - w.y) < 50) { selT = t; sel = null; GG.sfx("click"); return; } sel = null; selT = null; return; }
        if (s.lvl < T.lv) { say(`${T.n} unlocks at god level ${T.lv}. Finish quests to level up!`, "#fca5a5"); return; }
        if (s.spark < T.c) { say(`Not enough ✨ sparks (need ${T.c}). Blobs pray for you over time.`, "#fca5a5"); GG.sfx("hurt"); return; }
        const land = isLand(s, w.x, w.y);
        if (["food", "wood", "stone", "tree", "egg"].includes(T.id) && !land) { say("That needs dry land.", "#fca5a5"); return; }
        s.spark -= T.c;
        if (T.id === "food") { const pile = { x: w.x, y: w.y, k: "food", n: 8, god: 1 }; s.piles.push(pile); godAct(w.x, w.y, 220, 0.08, 0, "Saw food fall from the sky!"); GG.sfx("pickup"); rushTo(pile); }
        if (T.id === "wood") { s.piles.push({ x: w.x, y: w.y, k: "wood", n: 8 }); godAct(w.x, w.y, 220, 0.06, 0, "Got a gift of logs from the Great One"); GG.sfx("build"); }
        if (T.id === "stone") { s.piles.push({ x: w.x, y: w.y, k: "stone", n: 8 }); godAct(w.x, w.y, 220, 0.06, 0, "Got a gift of stone from the Great One"); GG.sfx("build"); }
        if (T.id === "tree") { s.trees.push({ x: w.x, y: w.y, s: rnd(0.9, 1.2), g: 0.15 }); s.stats.planted++; GG.sfx("build"); }
        if (T.id === "rain") { rainT = 6; rainAt = w; s.stats.rains++; godAct(w.x, w.y, 260, 0.04, 0, "The Great One sent rain"); GG.sfx("splash"); }
        if (T.id === "air") { smogAt(w.x, w.y, 4, () => 0); GG.sfx("magic"); sparkle(w, "#bae6fd"); }
        if (T.id === "bless") { let n = 0; for (const b of s.blobs) if (Math.hypot(b.x - w.x, b.y - w.y) < 110) { b.hp = 3; b.joy = Math.min(1, b.joy + 0.4); b.hunger = Math.max(0, b.hunger - 0.4); b.love = Math.min(1, b.love + 0.2); mem(b, "Was blessed by the Great One 💖"); bubble(b, gib(), "😇"); n++; } s.stats.blessed += n; sparkle(w, "#f9a8d4"); GG.sfx("star"); if (n) say(`💖 You blessed ${n} blob${n > 1 ? "s" : ""}.`); }
        if (T.id === "egg") {
          const tr = nearest(s.tribes.map(t => ({ x: t.cx, y: t.cy, t })), w.x, w.y, o => s.blobs.some(b => b.tribe === o.t.id), 500);
          const t = tr ? tr.t : newTribe(s, Math.random() * 360, w.x, w.y);
          const b = newBlob(s, w.x, w.y, t.id, t.hue + rnd(-20, 20), 2.2); b.hatch = 1; b.love = 0.5; mem(b, "Hatched from the Great One's egg"); s.blobs.push(b); GG.sfx("pop"); say(`🥚 ${b.name} hatched and joined ${t.name}!`);
        }
        if (T.id === "zap") {
          bolts.push({ x: w.x, y: w.y, t: 0.35 }); GG.sfx("zap"); fx.shake(6);
          for (let i = s.vents.length - 1; i >= 0; i--) { const v = s.vents[i]; if (Math.hypot(v.x - w.x, v.y - w.y) < 55) { s.vents.splice(i, 1); s.stats.vents++; s.spark += 10; say("Gloom vent destroyed! +10 ✨", "#bbf7d0"); GG.sfx("boom"); } }
          for (let i = s.mons.length - 1; i >= 0; i--) if (Math.hypot(s.mons[i].x - w.x, s.mons[i].y - w.y) < 55) { poof(s.mons[i]); s.mons.splice(i, 1); }
          for (const b of s.blobs) if (Math.hypot(b.x - w.x, b.y - w.y) < 60) { b.fraz = 4; b.joy = Math.max(0, b.joy - 0.3); bubble(b, "ZZAP!", "😱"); }
          godAct(w.x, w.y, 220, 0, 0.12, "Lightning struck nearby! 😨");
          for (const t of s.trees) if (Math.hypot(t.x - w.x, t.y - w.y) < 26) t.burn = 2;
        }
        if (T.id === "monster") { for (let i = 0; i < 3; i++) s.mons.push(newMon(w.x + rnd(-20, 20), w.y + rnd(-20, 20))); godAct(w.x, w.y, 500, -0.05, 0.2, "The Great One sent Gloomlings! 😱"); GG.sfx("roar"); }
      }
      function poke(w) {
        const cr = s.critters.find(c => Math.hypot(c.x - w.x, c.y - 5 - w.y) < 14 / Math.min(1, cam.z));
        if (cr) { cr.hop = 0.6; cr.tx = cr.x + rnd(-40, 40); cr.ty = cr.y + rnd(-30, 30); cr.t = 1; hearts.push({ x: cr.x, y: cr.y - 16, t: 0.8, i: "💗" }); GG.sfx("pop", { pitch: 1.8 }); return true; }
        const tr = s.trees.find(t => t.g >= 1 && Math.hypot(t.x - w.x, t.y - 20 * t.s - w.y) < 18 * t.s + 6);
        if (tr) { if (s.spark < 1) { say("Shaking a tree takes 1 ✨", "#fca5a5"); return true; } s.spark -= 1; tr.shake = 0.6; s.stats.shakes = (s.stats.shakes || 0) + 1;
          const k = tr.k || biomeAt(tr.x, tr.y), pile = { x: tr.x + rnd(-12, 12), y: tr.y + 8, k: "food", n: 3, god: 1 }; s.piles.push(pile); rushTo(pile);
          for (let i = 0; i < 6; i++) puffs.push({ x: tr.x + rnd(-14, 14), y: tr.y - 22, vx: rnd(-20, 20), vy: rnd(20, 60), t: 0.6, c: k === "cold" ? "#fff" : k === "hot" ? "#f472b6" : "#22c55e" });
          GG.sfx("pickup"); say(k === "cold" ? "❄️ Snow and pinecones tumble down!" : k === "hot" ? "🌵 A cactus fruit drops!" : "🍎 Apples fall from the tree!"); return true; }
        const rk = s.rocks.find(r => Math.hypot(r.x - w.x, r.y - 8 - w.y) < 16);
        if (rk) { if (s.spark < 1) { say("Cracking a rock takes 1 ✨", "#fca5a5"); return true; } s.spark -= 1; rk.n = Math.max(0, rk.n - 3); s.piles.push({ x: rk.x + 14, y: rk.y + 6, k: "stone", n: 3 }); fx.shake(3); GG.sfx("hit", { pitch: 0.7 }); for (let i = 0; i < 8; i++) puffs.push({ x: rk.x, y: rk.y - 8, vx: rnd(-60, 60), vy: rnd(-60, 0), t: 0.5, c: "#9ca3af" }); if (rk.n <= 0) s.rocks.splice(s.rocks.indexOf(rk), 1); s.stats.cracks = (s.stats.cracks || 0) + 1; return true; }
        const bu = s.bushes.find(b => Math.hypot(b.x - w.x, b.y - 6 - w.y) < 12);
        if (bu && bu.b > 0) { const pile = { x: bu.x + 8, y: bu.y + 4, k: "food", n: bu.b, god: 1 }; bu.b = 0; s.piles.push(pile); rushTo(pile); GG.sfx("pop"); say("🫐 Berries burst out of the bush!"); return true; }
        return false;
      }
      const BUSY = ["sleep", "held", "fly", "faint", "dizzy", "fight", "flee", "love", "trade", "explore"];
      function rushTo(pile) {
        const near = s.blobs.filter(b => !BUSY.includes(b.st) && Math.hypot(b.x - pile.x, b.y - pile.y) < 300).sort((a, c) => c.hunger - a.hunger || Math.hypot(a.x - pile.x, a.y - pile.y) - Math.hypot(c.x - pile.x, c.y - pile.y)).slice(0, pile.n);
        for (const b of near) { b.job = null; b.carryB = null; b.tgt = pile; goTo(b, pile.x + rnd(-8, 8), pile.y + 4, "forage"); bubble(b, pick(["ooh!", "food!!", "yum?", "mine!"]), "🍞", 1.6); }
      }
      const newMon = (x, y) => ({ x, y, hp: 4, cd: 1, ph: Math.random() * 6, t: 0, tx: x, ty: y, life: rnd(90, 150) });
      const poof = m => { for (let i = 0; i < 12; i++) puffs.push({ x: m.x, y: m.y - 8, vx: rnd(-60, 60), vy: rnd(-70, 10), t: 0.6, c: "#a78bfa" }); };
      const sparkle = (w, c) => { for (let i = 0; i < 18; i++) puffs.push({ x: w.x + rnd(-60, 60), y: w.y + rnd(-40, 40), vx: rnd(-30, 30), vy: rnd(-50, -20), t: 0.8, c }); };
      function smogAt(x, y, r, f) { const gx = Math.floor(x / SG), gy = Math.floor(y / SG); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (i * i + j * j > r * r) continue; const xx = gx + i, yy = gy + j; if (xx < 0 || yy < 0 || xx >= SW || yy >= SH) continue; s.smog[yy * SW + xx] = f(s.smog[yy * SW + xx]); } }
      const smogAtP = (x, y) => { const gx = Math.floor(x / SG), gy = Math.floor(y / SG); return gx < 0 || gy < 0 || gx >= SW || gy >= SH ? 0 : s.smog[gy * SW + gx]; };

      /* ----- village planning ----- */
      function homes(t) { let n = 0; for (const b of t.bld) if (b.p >= 1 && BLD[b.t].home) n += BLD[b.t].home; return n; }
      function site(t, k) {
        const n = t.bld.length;
        for (let tries = 0; tries < 60; tries++) {
          const a = rnd(0, 6.28), r = (k === "farm" ? 80 : 30) + Math.sqrt(n + tries * 0.3) * 32 + rnd(0, 20), x = t.cx + Math.cos(a) * r, y = t.cy + Math.sin(a) * r * 0.75;
          if (!isLand(s, x, y) || hAt(s, x, y) > 0.66 || !isLand(s, x - 26, y) || !isLand(s, x + 26, y)) continue;
          if (Math.hypot(x - t.cx, y - t.cy) < 30) continue;
          if (t.bld.some(b => Math.hypot(b.x - x, b.y - y) < (b.t === "farm" || k === "farm" ? 56 : 38))) continue;
          if (s.tribes.some(o => o !== t && o.bld.some(b => Math.hypot(b.x - x, b.y - y) < 60))) continue;
          return { x, y };
        }
        return null;
      }
      function plan(t) {
        const ms = s.blobs.filter(b => b.tribe === t.id), pop = ms.length, tier = tierOf(t), has = k => t.bld.some(b => b.t === k), count = k => t.bld.filter(b => b.t === k).length;
        if (!pop) return;
        if (!t.bld.length) { if (pop >= 3) { if (!t.fixed) { t.cx = ms.reduce((a, b) => a + b.x, 0) / pop; t.cy = ms.reduce((a, b) => a + b.y, 0) / pop; } } else return; }
        if (t.bld.some(b => b.p < 1)) return;
        let k = null;
        if (homes(t) < pop + 1) k = tier >= 2 && t.store.stone >= 3 ? "house" : "hut";
        else if (!has("farm") && tier >= 1) k = "farm";
        else if (!has("bakery") && has("farm")) k = "bakery";
        else if (!has("pen") && has("bakery")) k = "pen";
        else if (!has("smithy") && tier >= 2) k = "smithy";
        else if (!has("market") && tier >= 2 && s.tribes.filter(o => o !== t && o.bld.length).length) k = "market";
        else if (count("tower") < 1 + (tier >= 3 ? 1 : 0) && tier >= 2) k = "tower";
        else if (!has("hall") && tier >= 2 && pop >= 10) k = "hall";
        else if (!has("castle") && tier >= 3 && pop >= 18) k = "castle";
        else if (count("farm") < Math.ceil(pop / 6)) k = "farm";
        else if (homes(t) < pop + 4 && pop < 40) k = tier >= 2 ? "house" : "hut";
        if (!k) return;
        const p = site(t, k); if (!p) return;
        t.bld.push({ t: k, x: p.x, y: p.y, p: 0, nw: BLD[k].w, ns: BLD[k].s, grow: 0 });
      }
      function assign(t) {
        for (const b of s.blobs) if (b.tribe === t.id) { if (b.age < 2) b.prof = "kid"; else if (b.age >= 10) b.prof = "elder"; else if (b.prof === "kid" || b.prof === "elder") b.prof = "gatherer"; }
        const ad = s.blobs.filter(b => b.tribe === t.id && b.age >= 2 && b.age < 10), has = k => built(t, k), cnt = k => t.bld.filter(b => b.t === k && b.p >= 1).length;
        const n = ad.length, building = t.bld.some(b => b.p < 1), tier = tierOf(t);
        const want = { builder: building ? Math.max(1, Math.round(n * 0.15)) : 0, woodcutter: t.store.wood > 60 ? 1 : Math.max(1, Math.round(n * 0.2)), mason: tier >= 1 ? (t.store.stone > 60 ? 1 : Math.max(1, Math.round(n * 0.1))) : 0, farmer: cnt("farm") * (n > 16 ? 2 : 1), baker: has("bakery") ? (n > 20 ? 2 : 1) : 0,
          fisher: n >= 6 ? 1 + Math.floor(n / 15) : 0, smith: has("smithy") ? 1 : 0, guard: cnt("tower") * 2 + (s.mons.length && tier >= 1 ? 1 : 0), ranger: tier >= 1 && n >= 5 ? 1 : 0, trader: has("market") ? 1 : 0 };
        const have = {}; for (const b of ad) have[b.prof] = (have[b.prof] || 0) + 1;
        for (const b of ad) if (b.prof !== "gatherer" && (have[b.prof] || 0) > (want[b.prof] || 0)) { have[b.prof]--; b.prof = "gatherer"; }
        for (const k of ["builder", "woodcutter", "farmer", "baker", "mason", "fisher", "smith", "guard", "ranger", "trader"]) while ((have[k] || 0) < want[k]) { const b = ad.find(o => o.prof === "gatherer"); if (!b) break; b.prof = k; have[k] = (have[k] || 0) + 1; mem(b, `Became a ${PROF[k].n}`); }
        const m = blobById(t.mayor); for (const b of s.blobs) if (b.tribe === t.id) b.hat = b === m ? (tier >= 4 ? "crown" : "mayor") : null;
      }
      function elect(t) {
        const voters = s.blobs.filter(b => b.tribe === t.id && b.age >= 2); if (voters.length < 3) return;
        const votes = {}; for (const v of voters) { let best = null, bv = -2; for (const c of voters) { if (c === v) continue; const a = affOf(v, c) + Math.random() * 0.1; if (a > bv) { bv = a; best = c; } } if (best) votes[best.id] = (votes[best.id] || 0) + 1; }
        let win = null, wv = 0; for (const id in votes) if (votes[id] > wv) { wv = votes[id]; win = +id; }
        const w = blobById(win); if (!w) return;
        const title = tierOf(t) >= 4 ? "ruler" : "mayor";
        t.mayor = w.id; s.stats.elections++; for (const v of voters) mem(v, `Voted in the election. ${w.name} won!`); mem(w, `Was elected ${title} of ${t.name}! 🎉`);
        say(`🗳️ ${w.name} was elected ${title} of ${t.name} with ${wv} votes!`, "#fde047"); GG.sfx("win"); bubble(w, "yaaay!", "🎉", 4); assign(t);
      }

      /* ----- blob AI ----- */
      const EAT = ["bread", "cheese", "fish", "food"];
      const hasFood = t => EAT.some(k => t.store[k] > 0);
      function eatFromStore(b, t) {
        const lk = k => k === "food" ? "berries" : k, order = EAT.slice().sort((a, c) => (b.likes.includes(lk(c)) ? 1 : 0) - (b.likes.includes(lk(a)) ? 1 : 0));
        for (const k of order) if (t.store[k] > 0) { t.store[k]--; b.hunger = Math.max(0, b.hunger - (k === "food" ? 0.45 : 0.65)); if (b.likes.includes(lk(k))) { b.joy = Math.min(1, b.joy + 0.12); bubble(b, "nom nom!", LIKES.find(l => l[0] === lk(k))[1]); } else if (b.dis === lk(k)) { b.joy -= 0.05; bubble(b, "bleh", "😖"); } return true; }
        return false;
      }
      function think(b) {
        const t = tribe(b.tribe), night = isNight(), adult = b.age >= 2;
        if (b.hp <= 0) { b.st = "faint"; b.t = 8; return; }
        const gift = nearest(s.piles, b.x, b.y, o => o.k === "food" && o.n > 0, b.hunger > 0.55 ? 500 : 260);
        if (gift && b.hunger > 0.25) { b.tgt = gift; return goTo(b, gift.x + rnd(-8, 8), gift.y + 4, "forage"); }
        if (b.hunger > 0.55) {
          if (t && t.bld.length && hasFood(t)) return goTo(b, t.cx + rnd(-15, 15), t.cy + rnd(-8, 8), "eathome");
          const f = nearest(s.piles, b.x, b.y, o => o.k === "food", 600) || nearest(s.bushes, b.x, b.y, o => o.b >= 1, 450);
          if (f) { b.tgt = f; return goTo(b, f.x, f.y + 4, "forage"); }
          b.st = "graze"; b.t = 3; return;
        }
        const m = nearest(s.mons, b.x, b.y, null, 200);
        if (m && (b.prof === "guard" || (b.brave && adult))) { b.tgt = m; b.st = "fight"; b.t = 10; return; }
        if (m && Math.hypot(m.x - b.x, m.y - b.y) < 120) { const a = Math.atan2(b.y - m.y, b.x - m.x); return goTo(b, b.x + Math.cos(a) * 150, b.y + Math.sin(a) * 150, "flee", 4); }
        if (b.energy < 0.25 || (night && b.energy < 0.85)) { const hut = t ? t.bld.filter(o => o.p >= 1 && BLD[o.t].home) : []; if (hut.length) { const h = hut[b.id % hut.length]; return goTo(b, h.x, h.y + 6, "gohome"); } b.st = "sleep"; b.t = 8; return; }
        if (b.chatCd <= 0 && Math.random() < 0.6) { const o = nearest(s.blobs, b.x, b.y, o => o !== b && !o.held && o.chatCd <= 0 && (o.st === "idle" || o.st === "walk" || o.st === "eat") && o.hp > 0, 160); if (o) { b.chatW = o; o.chatW = b; goTo(b, o.x + (b.x < o.x ? -16 : 16), o.y, "tochat", 8); o.st = "wait"; o.t = 6; return; } }
        if (adult && b.age >= 2.5 && b.age < 8 && b.mateCd <= 0 && b.joy > 0.45 && b.hunger < 0.55 && s.blobs.length < 150 && (!t || homes(t) + 2 > s.blobs.filter(o => o.tribe === t.id).length)) {
          const mt = nearest(s.blobs, b.x, b.y, o => o !== b && o.tribe === b.tribe && o.age >= 2.5 && o.age < 8 && o.mateCd <= 0 && affOf(b, o) > 0.25 && affOf(o, b) > 0.15, 500);
          if (mt) { b.mate = mt; mt.mate = b; goTo(b, mt.x, mt.y, "love"); goTo(mt, b.x, b.y, "love"); return; }
        }
        if (!adult || night) return wander(b, t, adult ? 100 : 70);
        if (b.prof === "elder") { if (Math.random() < 0.5) return wander(b, t, 60); b.st = "idle"; b.t = rnd(3, 6); bubble(b, "back in my day…", "📖"); return; }
        return work(b, t);
      }
      function wander(b, t, r) {
        let cx = b.x, cy = b.y;
        if (t && t.bld.length) { cx = t.cx; cy = t.cy; r += t.bld.length * 6; }
        else { const ms = s.blobs.filter(o => o.tribe === b.tribe); if (ms.length) { cx = ms.reduce((a, o) => a + o.x, 0) / ms.length; cy = ms.reduce((a, o) => a + o.y, 0) / ms.length; } r = 160; }
        for (let i = 0; i < 8; i++) { const x = cx + rnd(-r, r), y = cy + rnd(-r * 0.7, r * 0.7); if (isLand(s, x, y)) return goTo(b, x, y, "walk", 15); }
        b.st = "idle"; b.t = rnd(1, 3);
      }
      function deliver(b, t, k, n) { b.carry = { k, n }; if (t && t.bld.length) return goTo(b, t.cx + rnd(-10, 10), t.cy + rnd(-6, 6), "deliver"); if (t) t.store[k] += n; b.carry = null; b.st = "idle"; b.t = 0.5; }
      function work(b, t) {
        if (!t) return wander(b, t, 100);
        const P = b.prof;
        if (b.carry) return deliver(b, t, b.carry.k, b.carry.n);
        const pl = nearest(s.piles, b.x, b.y, o => o.k === "wood" || o.k === "stone", 500);
        if ((P === "builder" || P === "woodcutter" || P === "mason" || P === "gatherer") && pl && Math.random() < 0.6) { b.tgt = pl; return goTo(b, pl.x, pl.y, "pickup"); }
        if (P === "builder") {
          const st = t.bld.find(o => o.p < 1);
          if (st) {
            if (st.nw > 0 && t.store.wood > 0) { const n = Math.min(st.nw, t.store.wood, 3); t.store.wood -= n; st.nw -= n; b.tgt = st; b.carryB = { k: "wood", n }; return goTo(b, st.x, st.y + 8, "supply"); }
            if (st.ns > 0 && t.store.stone > 0) { const n = Math.min(st.ns, t.store.stone, 3); t.store.stone -= n; st.ns -= n; b.tgt = st; b.carryB = { k: "stone", n }; return goTo(b, st.x, st.y + 8, "supply"); }
            if (st.nw <= 0 && st.ns <= 0) { b.tgt = st; return goTo(b, st.x + rnd(-10, 10), st.y + 10, "build"); }
          }
        }
        if (P === "woodcutter" || (P === "builder" && t.store.wood < 6) || (P === "gatherer" && t.store.wood < 4 && Math.random() < 0.3)) { const tr = nearest(s.trees, b.x, b.y, o => o.g >= 1 && !o.burn, 700); if (tr) { b.tgt = tr; return goTo(b, tr.x + 10, tr.y + 4, "chop"); } }
        if (P === "mason" || (P === "builder" && t.store.stone < 4)) { const r = nearest(s.rocks, b.x, b.y, o => o.n > 0, 900); if (r) { b.tgt = r; return goTo(b, r.x + 14, r.y + 4, "mine"); } }
        if (P === "farmer") { const f = t.bld.filter(o => o.t === "farm" && o.p >= 1); if (f.length) { const ff = f[b.id % f.length]; b.tgt = ff; return goTo(b, ff.x + rnd(-14, 14), ff.y + rnd(-6, 6), "farm"); } }
        if (P === "baker") { const bk = t.bld.find(o => o.t === "bakery" && o.p >= 1); if (bk) { b.tgt = bk; return goTo(b, bk.x + 14, bk.y + 8, "bake"); } }
        if (P === "fisher") { const sp = nearest(shore, b.x, b.y, null, 800); if (sp) return goTo(b, sp.x, sp.y, "fish"); }
        if (P === "smith") { const sm = t.bld.find(o => o.t === "smithy" && o.p >= 1); if (sm) { b.tgt = sm; return goTo(b, sm.x + 14, sm.y + 8, "smith"); } }
        if (P === "guard") { const m = nearest(s.mons, t.cx, t.cy, null, 500); if (m) { b.tgt = m; b.st = "fight"; b.t = 15; return; } const a = rnd(0, 6.28), r = 90 + t.bld.length * 6; return goTo(b, t.cx + Math.cos(a) * r, t.cy + Math.sin(a) * r * 0.7, "patrol", 15); }
        if (P === "ranger") { const p = randLand(s, 50, (x, y) => Math.hypot(x - t.cx, y - t.cy) > 400 && Math.hypot(x - t.cx, y - t.cy) < 1100); if (p && findPath(b.x, b.y, p.x, p.y)) return goTo(b, p.x, p.y, "explore", 60); }
        if (P === "trader") {
          const others = s.tribes.filter(o => o !== t && built(o, "market") && (t.rel[o.id] || 0) > -0.4);
          if (others.length) { const o = nearest(others.map(x => ({ x: x.cx, y: x.cy, t: x })), b.x, b.y).t; const give = ["food", "wood", "stone", "bread", "fish"].sort((p, q) => t.store[q] - t.store[p])[0];
            if (t.store[give] >= 4) { t.store[give] -= 4; b.trade = { to: o.id, k: give, n: 4 }; return goTo(b, o.cx, o.cy + 10, "trade", 80); } }
        }
        const f = nearest(s.bushes, b.x, b.y, o => o.b >= 1, 500);
        if (f && t.store.food < 30) { b.tgt = f; return goTo(b, f.x, f.y + 4, "gather"); }
        return wander(b, t, 100);
      }
      function chat(a, o) {
        let topic = null, pos = true, icon = null;
        const r = Math.random();
        if (r < 0.15) { topic = s.weather === "rain" ? "rain" : "sunshine"; pos = a.dis !== topic; }
        else if (r < 0.28 && a.mem.length) { topic = "the god"; pos = a.love >= a.fear; icon = pos ? "✨😊" : "✨😨"; }
        else if (r < 0.48) {
          const ids = Object.keys(a.aff).filter(id => +id !== o.id), g = ids.length ? blobById(+pick(ids)) : null;
          if (g) { const av = a.aff[g.id], ov = affOf(o, g); bubble(a, `${g.name}… ${gib()}`, av >= 0 ? "💬" : "🙄");
            if (Math.sign(av) === Math.sign(ov) || Math.abs(ov) < 0.2) { bump(o, a, 0.1); bump(a, o, 0.08); bubble(o, gib(), "😄", 2); } else { bump(o, a, -0.15); bump(a, o, -0.08); bubble(o, gib(), "😠", 2); }
            if (Math.abs(av) > 0.4) bump(o, g, av * 0.1); a.joy = Math.min(1, a.joy + 0.04); o.joy = Math.min(1, o.joy + 0.04); return; }
        }
        if (!topic) { if (Math.random() < 0.75) topic = pick(a.likes); else { topic = a.dis; pos = false; } }
        icon = icon || LIKES.find(l => l[0] === topic)[1];
        bubble(a, gib(), (pos ? "" : "👎") + icon);
        let v = 0.05; const oL = o.likes.includes(topic), oD = o.dis === topic;
        if ((pos && oL) || (!pos && oD)) v = 0.18; else if ((pos && oD) || (!pos && oL)) v = -0.18;
        bump(o, a, v); bump(a, o, v * 0.8);
        bubble(o, gib(), v > 0.1 ? "😄" : v < 0 ? "💢" : "🙂", 2);
        if (v > 0.1 && Math.random() < 0.3) { mem(o, `Talked about ${topic} with ${a.name}`); hearts.push({ x: (a.x + o.x) / 2, y: (a.y + o.y) / 2 - 24, t: 1, i: "💛" }); }
        if (v < 0 && affOf(o, a) < -0.5 && Math.random() < 0.3) { o.hp -= 1; a.hp -= 1; bubble(a, "BONK!", "💥"); mem(o, `Had a scuffle with ${a.name}`); GG.sfx("hit", { gap: 200 }); }
        a.joy = Math.min(1, a.joy + 0.04 + Math.max(0, v)); o.joy = Math.min(1, o.joy + 0.04 + Math.max(0, v));
      }
      function arrive(b) {
        const t = tribe(b.tribe), st = b.st;
        b.st = "idle"; b.t = rnd(0.3, 1.5);
        if (st === "eathome" && t) { if (!eatFromStore(b, t)) b.hunger = Math.max(0, b.hunger - 0.1); b.st = "eat"; b.t = 1.2; return; }
        if (st === "forage" || st === "gather") { const f = b.tgt; b.tgt = null;
          if (f && s.piles.includes(f) && f.n > 0) { f.n--; if (f.n <= 0) s.piles.splice(s.piles.indexOf(f), 1); if (st === "forage") { b.hunger = Math.max(0, b.hunger - 0.6); if (f.god) { s.stats.godFood++; mem(b, "Ate the Great One's bread. Yum! 💛"); b.love = Math.min(1, b.love + 0.05); b.joy = Math.min(1, b.joy + 0.1); bubble(b, "nom nom!", "🍞", 1.6); hearts.push({ x: b.x, y: b.y - 26, t: 0.8, i: "💛" }); } } else return deliver(b, t, "food", 2); }
          else if (f && s.bushes.includes(f) && f.b >= 1) { f.b--; if (st === "forage") { b.hunger = Math.max(0, b.hunger - 0.5); if (b.likes.includes("berries")) b.joy += 0.08; } else return deliver(b, t, "food", 2); }
          b.st = "eat"; b.t = 1; return; }
        if (st === "gohome") { b.st = "sleep"; b.t = rnd(10, 16); b.inHut = 1; return; }
        if (st === "deliver" && t && b.carry) { t.store[b.carry.k] += b.carry.n; b.carry = null; return; }
        if (st === "pickup") { const p = b.tgt; if (p && s.piles.includes(p) && p.n > 0) { const n = Math.min(3, p.n); p.n -= n; if (p.n <= 0) s.piles.splice(s.piles.indexOf(p), 1); return deliver(b, t, p.k, n); } return; }
        if (st === "chop") { if (b.tgt && s.trees.includes(b.tgt) && b.tgt.g >= 1) { b.st = "working"; b.job = "chop"; b.t = t && t.store.tools > 0 ? 2 : 3; GG.sfx("hit", { pitch: 1.3, gap: 300 }); } return; }
        if (st === "mine") { if (b.tgt && s.rocks.includes(b.tgt) && b.tgt.n > 0) { b.st = "working"; b.job = "mine"; b.t = t && t.store.tools > 0 ? 2.4 : 3.5; GG.sfx("hit", { pitch: 0.8, gap: 300 }); } return; }
        if (st === "farm") { b.st = "working"; b.job = "farm"; b.t = 4; return; }
        if (st === "bake" && t) { if (t.store.wheat >= 2) { b.st = "working"; b.job = "bake"; b.t = 4; bubble(b, gib(), "🍞"); } else { b.t = 3; bubble(b, "no wheat…", "🌾"); } return; }
        if (st === "fish") { b.st = "working"; b.job = "fish"; b.t = rnd(4, 7); return; }
        if (st === "smith" && t) { if (t.store.wood >= 1 && t.store.stone >= 1) { b.st = "working"; b.job = "smith"; b.t = 5; } else b.t = 3; return; }
        if (st === "supply" && b.tgt && b.carryB) { b.carryB = null; return; }
        if (st === "build" && b.tgt && b.tgt.p < 1) { b.st = "working"; b.job = "build"; b.t = 2.5; return; }
        if (st === "explore") { b.t = 2; if (Math.random() < 0.25) { const r = pick(["an old relic", "a shiny crystal", "a lost map", "a giant mushroom", "a secret spring"]); mem(b, `Discovered ${r} far from home!`); s.spark += 8; bubble(b, "wowww!", "💎", 3); if (b === sel) say(`🧭 ${b.name} discovered ${r}! +8 ✨`); } else bubble(b, gib(), "🧭"); return; }
        if (st === "trade" && b.trade) { const o = tribe(b.trade.to); if (o && t) { o.store[b.trade.k] += b.trade.n; const back = ["stone", "wood", "food", "bread", "fish", "tools"].sort((p, q) => o.store[q] - o.store[p])[0], n = Math.min(4, o.store[back]); o.store[back] -= n; b.carry = n ? { k: back, n } : null;
            t.rel[o.id] = Math.min(1, (t.rel[o.id] || 0) + 0.15); o.rel[t.id] = Math.min(1, (o.rel[t.id] || 0) + 0.15); s.stats.trades++; mem(b, `Traded ${b.trade.k} for ${back} in ${o.name}`);
            if (s.stats.trades <= 2 || b === sel) say(`🐪 ${b.name} traded ${b.trade.k} for ${back} with ${o.name}!`); bubble(b, "deal!", "🤝"); } b.trade = null; return; }
        if (st === "tochat") { const o = b.chatW; if (o && s.blobs.includes(o) && Math.hypot(o.x - b.x, o.y - b.y) < 40) { b.st = "chatting"; b.t = 2.6; o.st = "chatting"; o.t = 2.6; b.dir = o.x > b.x ? 1 : -1; o.dir = -b.dir; chat(b, o); b.chatCd = o.chatCd = rnd(8, 18); } else if (o && o.st === "wait") o.t = 0; b.chatW = null; if (o) o.chatW = null; return; }
        if (st === "love") { const m = b.mate; if (m && s.blobs.includes(m) && Math.hypot(m.x - b.x, m.y - b.y) < 28 && b.mateCd <= 0) {
            b.mateCd = m.mateCd = rnd(60, 100); const kid = newBlob(s, (b.x + m.x) / 2, (b.y + m.y) / 2 + 8, b.tribe, (b.hue + m.hue) / 2 + rnd(-15, 15), 0);
            kid.size = (b.size + m.size) / 2 + rnd(-0.05, 0.05); kid.face.e = Math.random() < 0.5 ? b.face.e : m.face.e; kid.likes[0] = pick([b.likes[0], m.likes[0]]); kid.aff[b.id] = 0.8; kid.aff[m.id] = 0.8; b.aff[kid.id] = 0.9; m.aff[kid.id] = 0.9;
            mem(kid, `Was born to ${b.name} and ${m.name}`); mem(b, `Had a baby, ${kid.name}! 👶`); mem(m, `Had a baby, ${kid.name}! 👶`);
            s.blobs.push(kid); s.stats.born++; hearts.push({ x: kid.x, y: kid.y - 22, t: 1.5, i: "💕" }); GG.sfx("star");
            if (sel === b || sel === m || s.stats.born <= 3) say(`💕 ${b.name} and ${m.name} had a baby: ${kid.name}!`); }
          b.mate = null; return; }
      }
      function finishWork(b) {
        const t = tribe(b.tribe), j = b.job; b.job = null; b.st = "idle"; b.t = 0.5;
        const tools = t && t.store.tools > 0;
        if (j === "chop") { const tr = b.tgt; if (tr && s.trees.includes(tr)) { if (Math.random() < 0.5) tr.g = 0.1; return deliver(b, t, "wood", tools ? 2 : 1); } }
        if (j === "mine") { const r = b.tgt; if (r && s.rocks.includes(r) && r.n > 0) { r.n--; if (r.n <= 0) { s.rocks.splice(s.rocks.indexOf(r), 1); const p = randLand(s, 100, (x, y) => hAt(s, x, y) > 0.55); if (p) s.rocks.push({ x: p.x, y: p.y, n: 12, s: rnd(0.8, 1.3) }); } return deliver(b, t, "stone", tools ? 2 : 1); } }
        if (j === "farm" && b.tgt) { b.tgt.grow = Math.min(1, (b.tgt.grow || 0) + 0.2); if (b.tgt.grow >= 1) { b.tgt.grow = 0; return deliver(b, t, "wheat", 4); } }
        if (j === "bake" && t && t.store.wheat >= 2) { t.store.wheat -= 2; t.store.bread += 3; s.stats.bread++; bubble(b, "fresh bread!", "🍞"); if (s.stats.bread === 1) say(`🍞 ${b.name} baked the island's first bread!`);
          if (built(t, "pen") && Math.random() < 0.4) { t.store.cheese += 2; s.stats.cheese++; bubble(b, "…and cheese!", "🧀"); if (s.stats.cheese === 1) say(`🧀 ${b.name} the baker made the island's first cheese!`); } }
        if (j === "fish") { if (Math.random() < 0.7) { bubble(b, "a fish!", "🐟"); return deliver(b, t, "fish", 1); } bubble(b, "nothing…", "🎣"); }
        if (j === "smith" && t && t.store.wood >= 1 && t.store.stone >= 1) { t.store.wood--; t.store.stone--; const pop = s.blobs.filter(o => o.tribe === t.id).length; if (t.store.tools < pop / 2) t.store.tools++; else t.store.weapons++; bubble(b, "clang!", "⚒️"); GG.sfx("hit", { pitch: 1.6, gap: 300 }); }
        if (j === "build" && b.tgt && b.tgt.p < 1 && t) { const bd = b.tgt; bd.p = Math.min(1, bd.p + 0.12 * (tools ? 1.4 : 1)); if (bd.p >= 1) {
            GG.sfx("build"); const tt = tierOf(t);
            if (tt > (t.tierShown || 0)) { t.tierShown = tt; say(tt === 1 ? `🏡 ${t.name} is now a Hamlet!` : `🎉 ${t.name} grew into a ${TIERS[tt]}!`, "#bbf7d0"); for (const o of s.blobs) if (o.tribe === t.id) { mem(o, `${t.name} became a ${TIERS[tt]}!`); o.joy = Math.min(1, o.joy + 0.2); } assign(t); }
            else if (!["hut", "farm", "house"].includes(bd.t)) say(`🔨 ${t.name} built a ${BLD[bd.t].n}.`); } }
      }
      function fightStep(b, dt) {
        const m = b.tgt; if (!m || !s.mons.includes(m) || b.t <= 0) { b.st = "idle"; b.t = 0.5; b.tgt = null; return; }
        const d = Math.hypot(m.x - b.x, m.y - b.y);
        if (d > 16) { moveTo(b, m.x, m.y, dt, 1.15); return; }
        b.atk = (b.atk || 0) - dt; if (b.atk <= 0) { const t = tribe(b.tribe); b.atk = 0.8; m.hp -= 1 + (b.prof === "guard" && t && t.store.weapons > 0 ? 1 : 0); bubble(b, "hyah!", "⚔️", 0.8); GG.sfx("slash", { gap: 150 });
          if (m.hp <= 0) { poof(m); s.mons.splice(s.mons.indexOf(m), 1); s.stats.monsters++; s.spark += 4; mem(b, "Defeated a Gloomling! 💪"); for (const o of s.blobs) if (o !== b && Math.hypot(o.x - b.x, o.y - b.y) < 200) { mem(o, `Saw ${b.name} defeat a Gloomling`); bump(o, b, 0.15); } if (s.stats.monsters === 1) say(`⚔️ ${b.name} defeated a Gloomling!`); b.st = "idle"; b.t = 1; b.tgt = null; } }
      }
      function moveTo(b, x, y, dt, mul = 1) {
        if (b.path && (!b.pathEnd || Math.hypot(b.pathEnd.x - x, b.pathEnd.y - y) > 40)) b.path = null;
        let gx = x, gy = y;
        if (b.path) { while (b.path.length > 1 && Math.hypot(b.path[0].x - b.x, b.path[0].y - b.y) < 8) b.path.shift(); gx = b.path[0].x; gy = b.path[0].y; }
        const dF = Math.hypot(x - b.x, y - b.y); if (dF < 4) { b.path = null; return true; }
        const dx = gx - b.x, dy = gy - b.y, d = Math.hypot(dx, dy) || 1;
        const sp = (b.age < 2 ? 32 : b.age >= 10 ? 26 : 44) * (b.fraz ? 1.6 : 1) * (b.carry ? 0.85 : 1) * mul * (b.prof === "ranger" ? 1.3 : 1);
        const nx = b.x + dx / d * Math.min(d, sp * dt), ny = b.y + dy / d * Math.min(d, sp * dt);
        if (Math.abs(dx) > 1) b.dir = dx > 0 ? 1 : -1;
        if (!isLand(s, nx, ny)) {
          if (isLand(s, nx, b.y) && Math.abs(dx) > 1) { b.x = nx; return false; } if (isLand(s, b.x, ny) && Math.abs(dy) > 1) { b.y = ny; return false; }
          if (!b.path) { const p = findPath(b.x, b.y, x, y); if (p) { b.path = p; b.pathEnd = { x, y }; return false; } }
          b.path = null; return null;
        }
        b.x = nx; b.y = ny; return false;
      }

      /* ----- simulation step ----- */
      let planT = 0, assignT = 0;
      function step(dt) {
        s.time += dt; s.day += dt / DAY; if (s.day >= 1) { s.day -= 1; s.dayN++; }
        s.wT -= dt; if (s.wT <= 0) { s.weather = Math.random() < 0.25 ? "rain" : Math.random() < 0.5 ? "cloud" : "sun"; s.wT = rnd(60, 140); }
        let pray = 0; for (const b of s.blobs) pray += b.love * 0.04 + b.fear * 0.02;
        s.spark = Math.min(999, s.spark + dt * (0.12 + pray));
        planT -= dt; assignT -= dt;
        if (planT <= 0) { planT = 3; for (const t of s.tribes) { plan(t); if (built(t, "hall")) { t.elect = (t.elect || 0) - 3; if (!blobById(t.mayor) || t.elect <= 0) { t.elect = DAY * 3; elect(t); } } } }
        if (assignT <= 0) { assignT = 5; for (const t of s.tribes) assign(t); }
        const rainHere = (x, y) => s.weather === "rain" || (rainT > 0 && rainAt && Math.hypot(rainAt.x - x, rainAt.y - y) < 260);
        for (const t of s.tribes) for (const bd of t.bld) if (bd.t === "farm" && bd.p >= 1) bd.grow = Math.min(1, (bd.grow || 0) + dt * (rainHere(bd.x, bd.y) ? 0.012 : 0.004));
        for (let i = s.blobs.length - 1; i >= 0; i--) {
          const b = s.blobs[i], sm = smogAtP(b.x, b.y);
          if (b.held) continue;
          b.age += dt / YEAR; b.mateCd -= dt; b.chatCd -= dt; b.ph += dt * 6; b.fraz = Math.max(0, (b.fraz || 0) - dt); if (b.hatch) b.hatch = Math.max(0, b.hatch - dt); if (b.bub) { b.bub.t -= dt; if (b.bub.t <= 0) b.bub = null; }
          b.love = Math.max(0, b.love - dt * 0.0015); b.fear = Math.max(0, b.fear - dt * 0.002);
          b.hunger = Math.min(1, b.hunger + dt * 0.0075);
          if (b.st === "sleep") b.energy = Math.min(1, b.energy + dt * (b.inHut ? 0.08 : 0.045)); else b.energy = Math.max(0, b.energy - dt * 0.0065);
          let friends = 0; for (const k in b.aff) if (b.aff[k] > 0.5) friends++;
          const target = 0.72 - b.hunger * 0.45 - (1 - b.energy) * 0.2 - Math.min(1, sm) * 0.45 + Math.min(0.2, friends * 0.05) - b.fear * 0.2 + b.love * 0.1;
          b.joy += (U.clamp(target, 0, 1) - b.joy) * dt * 0.08; b.joy = U.clamp(b.joy, 0, 1);
          b.starve = b.hunger >= 1 ? (b.starve || 0) + dt : 0;
          if (b.age > b.life || b.starve > 45 || (sm > 1.4 && Math.random() < dt * 0.008)) {
            const cause = b.age > b.life ? "old age" : b.starve > 45 ? "hunger" : "smog"; s.stats["died_" + cause.replace(" ", "")] = (s.stats["died_" + cause.replace(" ", "")] || 0) + 1;
            s.blobs.splice(i, 1); s.graves.push({ x: b.x, y: b.y, t: 60 }); for (const o of s.blobs) if (o.aff[b.id] > 0.5) { mem(o, `Misses ${b.name} 😢`); o.joy -= 0.2; }
            if (sel === b) { say(`${b.name} has passed on after ${Math.floor(b.age)} years. 🌸`); sel = null; }
            if (cause === "hunger") say(`${b.name} got too hungry. Drop some food! 🍞`, "#fca5a5");
            continue;
          }
          if (b.st === "fly") { const f = b.fly; if (!f) { b.st = "idle"; continue; } b.x += f.vx * dt; b.y += f.vy * dt; f.vx *= 0.96; f.vy *= 0.96; f.z += f.vz * dt; f.vz -= 600 * dt; b.x = U.clamp(b.x, 30, WW - 30); b.y = U.clamp(b.y, 30, WH - 30);
            if (f.z <= 0) { b.fly = null; const wet = !isLand(s, b.x, b.y), p = nearLand(s, b.x, b.y); b.x = p.x; b.y = p.y; b.st = "dizzy"; b.t = 4; b.hp = Math.max(1, b.hp - 1); bubble(b, wet ? "splash! *swims*" : "ouchie…", "💫", 3); GG.sfx(wet ? "splash" : "hit"); } continue; }
          b.t -= dt;
          if (b.st === "dizzy" || b.st === "faint") { if (b.t <= 0) { if (b.st === "faint") { b.hp = 3; mem(b, "Fainted and woke up again"); } b.st = "idle"; } continue; }
          if (b.st === "sleep") { if (b.hunger > 0.85 || (b.t <= 0 && (!isNight() || b.energy > 0.98))) { b.st = "idle"; b.inHut = 0; } continue; }
          if (b.st === "working") { if (b.t <= 0) finishWork(b); continue; }
          if (b.st === "held") { b.st = "idle"; continue; }
          if (b.st === "chatting" || b.st === "eat" || b.st === "idle" || b.st === "wait") { if (b.t <= 0) think(b); continue; }
          if (b.st === "play") { const c = b.tgt; if (!c || b.t <= 0 || !s.critters.includes(c)) { b.st = "idle"; b.t = 0.5; b.tgt = null; b.joy = Math.min(1, b.joy + 0.1); if (c) mem(b, `Played with a ${c.k}`); continue; } moveTo(b, c.x, c.y, dt, 1.2); continue; }
          if (b.st === "graze") { if (b.t <= 0) { b.hunger = Math.max(0, b.hunger - 0.3); think(b); } continue; }
          if (b.st === "fight") { fightStep(b, dt); if (b.hp <= 0) { b.st = "faint"; b.t = 8; } continue; }
          if (b.st === "love" && b.mate && s.blobs.includes(b.mate)) { b.tx = b.mate.x; b.ty = b.mate.y; }
          if (b.st === "tochat" && b.chatW && s.blobs.includes(b.chatW)) { b.tx = b.chatW.x + (b.x < b.chatW.x ? -16 : 16); b.ty = b.chatW.y; }
          const r = moveTo(b, b.tx, b.ty, dt, b.st === "flee" ? 1.4 : 1);
          if (r === true || b.t <= 0) arrive(b); else if (r === null) { if (b.st === "forage" || b.st === "eathome" || b.hunger > 0.6) { b.st = "graze"; b.t = 3; } else { b.st = "idle"; b.t = rnd(0.5, 2); } }
        }
        for (let i = s.tribes.length - 1; i >= 0; i--) {
          const t = s.tribes[i], ms = s.blobs.filter(b => b.tribe === t.id);
          if (!ms.length) { t.dead = (t.dead || 0) + dt; if (t.dead > 90 || !t.bld.length) { s.tribes.splice(i, 1); if (t.bld.length) say(`${t.name} was abandoned. 🍂`); } continue; } else t.dead = 0;
          if (ms.length > 26 && tierOf(t) >= 2 && Math.random() < dt * 0.015) {
            const p = randLand(s, 200, (x, y) => s.tribes.every(o => Math.hypot(o.cx - x, o.cy - y) > 550) && hAt(s, x, y) < 0.6 && walkable(s, t.cx, t.cy, x, y));
            if (p) { const nt = newTribe(s, (t.hue + rnd(70, 180)) % 360, p.x, p.y); nt.fixed = 1; nt.rel[t.id] = 0.3; t.rel[nt.id] = 0.3; const go = ms.filter(b => b.age > 2.5 && b.age < 7 && b.id !== t.mayor).slice(0, 5); go.forEach(b => { b.tribe = nt.id; b.hue = nt.hue + rnd(-15, 15); b.prof = "gatherer"; mem(b, `Left ${t.name} to settle ${nt.name}`); goTo(b, p.x + rnd(-30, 30), p.y + rnd(-30, 30), "walk", 90); }); nt.store.food = 10; nt.store.wood = 6; say(`🧳 Settlers left ${t.name} to start ${nt.name}!`); }
          }
          for (const o of s.tribes) if (o !== t && o.bld.length && t.bld.length) {
            const d = Math.hypot(o.cx - t.cx, o.cy - t.cy); if (d < 650 && Math.random() < dt * 0.01) t.rel[o.id] = Math.max(-1, (t.rel[o.id] || 0) - 0.04);
            if ((t.rel[o.id] || 0) < -0.5 && tierOf(t) >= 2 && Math.random() < dt * 0.004) {
              const war = ms.filter(b => b.age > 2.5 && b.age < 9 && (b.prof === "guard" || b.brave)).slice(0, 5); if (war.length < 2) continue;
              t.rel[o.id] = 0.1; o.rel[t.id] = -0.2; s.stats.raids++;
              const loot = ["food", "stone", "wood", "bread"].sort((p, q) => o.store[q] - o.store[p])[0], n = Math.min(6, o.store[loot]); o.store[loot] -= n; t.store[loot] += n;
              war.forEach(b => { goTo(b, o.cx + rnd(-30, 30), o.cy + rnd(-20, 20), "walk", 40); b.hp = Math.max(1, b.hp - 1); bubble(b, "charge!", "⚔️"); mem(b, `Joined a raid on ${o.name}`); });
              for (const b of s.blobs) if (b.tribe === o.id) { mem(b, `${t.name} raided us! 😤`); b.joy -= 0.15; }
              say(`⚔️ ${t.name} raided ${o.name} and took ${n} ${loot}!`, "#fca5a5"); GG.sfx("roar", { pitch: 1.3 });
            }
          }
        }
        for (const t of s.trees) { if (t.shake > 0) t.shake -= dt; if (t.g < 1) t.g = Math.min(1, t.g + dt * (rainHere(t.x, t.y) ? 0.03 : 0.012) * (smogAtP(t.x, t.y) > 0.8 ? 0.2 : 1)); if (t.burn) { t.burn -= dt; if (t.burn <= 0) { t.burn = 0; t.g = 0.1; } } }
        for (const bu of s.bushes) if (bu.b < 3) { bu.rg += dt * (rainHere(bu.x, bu.y) ? 0.25 : 0.07) * (smogAtP(bu.x, bu.y) > 0.8 ? 0.2 : 1); if (bu.rg >= 1) { bu.rg = 0; bu.b++; } }
        if (Math.random() < dt * 0.06 && s.trees.length < 700) { const t = pick(s.trees); if (t && t.g >= 1) { const x = t.x + rnd(-70, 70), y = t.y + rnd(-50, 50); if (isLand(s, x, y)) s.trees.push({ x, y, s: rnd(0.8, 1.2), g: 0.1 }); } }
        if (Math.random() < dt * 0.04 && s.bushes.length < 200) { const p = randLand(s, 20); if (p) s.bushes.push({ x: p.x, y: p.y, b: 0, rg: 0 }); }
        for (const c of s.critters) {
          c.t -= dt; c.ph += dt * 8; c.hop = Math.max(0, c.hop - dt);
          const near = nearest(s.blobs, c.x, c.y, b => !b.held, c.k === "bird" ? 60 : 45);
          if (near) { const a = Math.atan2(c.y - near.y, c.x - near.x); c.tx = c.x + Math.cos(a) * 90; c.ty = c.y + Math.sin(a) * 60; c.t = 2; if (near.age < 2 && (near.st === "walk" || near.st === "idle") && Math.random() < dt * 0.6) { near.st = "play"; near.tgt = c; near.t = 4; bubble(near, "hehe!", c.k === "bird" ? "🐦" : "🐰", 1.5); } }
          else if (c.t <= 0) { c.t = rnd(2, 6); c.tx = c.x + rnd(-80, 80); c.ty = c.y + rnd(-60, 60); }
          const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy), sp = (near ? 60 : 22) * (c.k === "hedgehog" ? 0.6 : 1);
          if (d > 2) { const nx = c.x + dx / d * sp * dt, ny = c.y + dy / d * sp * dt; if (isLand(s, nx, ny)) { c.x = nx; c.y = ny; c.dir = dx > 0 ? 1 : -1; } else c.t = 0; }
        }
        if (s.critters.length < 45 && Math.random() < dt * 0.02) s.critters.push(...makeCritters(s, 1));
        s.ventT -= dt;
        if (s.ventT <= 0) { s.ventT = rnd(110, 170); const p = s.vents.length >= 3 ? null : randLand(s, 200, (x, y) => s.tribes.every(t => !t.bld.length || Math.hypot(t.cx - x, t.cy - y) > 350)); if (p) { s.vents.push({ x: p.x, y: p.y, t: 0, m: 40 }); say("⚠️ A Gloom vent opened! Zap it with ⚡.", "#fca5a5"); GG.sfx("roar", { pitch: 0.7 }); } }
        for (const v of s.vents) { v.t += dt; smogAt(v.x, v.y, 1, c => Math.min(2, c + dt * 0.3)); v.m -= dt; if (v.m <= 0) { v.m = rnd(50, 80); if (s.mons.length < 3 + s.tribes.length) s.mons.push(newMon(v.x, v.y + 10)); } }
        for (let mi = s.mons.length - 1; mi >= 0; mi--) {
          const m = s.mons[mi]; m.life = (m.life || 120) - dt; if (m.life <= 0) { poof(m); s.mons.splice(mi, 1); continue; }
          m.ph += dt * 5; m.cd -= dt; m.t -= dt;
          const tg = nearest(s.blobs, m.x, m.y, b => !b.held && b.st !== "fly" && !(b.inHut && b.st === "sleep"), 300);
          let tx = m.tx, ty = m.ty; if (tg) { tx = tg.x; ty = tg.y; } else if (m.t <= 0) { m.t = 4; const near = nearest(s.tribes.map(t => ({ x: t.cx, y: t.cy })), m.x, m.y, null, 900); const p = near || randLand(s, 30) || m; m.tx = p.x + rnd(-80, 80); m.ty = p.y + rnd(-60, 60); }
          const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy) || 1, nx = m.x + dx / d * 30 * dt, ny = m.y + dy / d * 30 * dt; if (isLand(s, nx, ny)) { m.x = nx; m.y = ny; }
          if (tg && d < 14 && m.cd <= 0) { m.cd = 1.4; tg.hp -= 1; tg.joy -= 0.1; tg.fear = Math.min(1, tg.fear + 0.02); bubble(tg, "eek!", "😱", 1); if (tg.hp <= 0) { tg.st = "faint"; tg.t = 8; mem(tg, "Got knocked out by a Gloomling"); } }
          const vil = nearest(s.tribes.map(t => ({ x: t.cx, y: t.cy, t })), m.x, m.y, o => o.t.bld.length, 30); if (vil && Math.random() < dt * 0.3) { const k = ["food", "bread", "fish"].find(k => vil.t.store[k] > 0); if (k) vil.t.store[k]--; }
        }
        s.wind = U.clamp(s.wind + (Math.random() - 0.5) * dt * 0.3, -1, 1);
        if (Math.random() < dt * 3) {
          const n = new Float32Array(s.smog.length);
          for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const i = y * SW + x, v = s.smog[i]; if (v < 0.005) continue; const keep = v * 0.82, sh = (v - keep) / 4, xs = s.wind > 0 ? 1 : -1;
            n[i] += keep; if (x + xs >= 0 && x + xs < SW) n[i + xs] += sh * (1 + Math.abs(s.wind)); else n[i] += sh; if (x - xs >= 0 && x - xs < SW) n[i - xs] += sh * (1 - Math.abs(s.wind)); else n[i] += sh;
            if (y > 0) n[i - SW] += sh; else n[i] += sh; if (y < SH - 1) n[i + SW] += sh; else n[i] += sh; }
          s.smog = n;
        }
        for (const t of s.trees) if (t.g >= 0.5) { const i = Math.floor(t.y / SG) * SW + Math.floor(t.x / SG); if (s.smog[i] > 0) s.smog[i] = Math.max(0, s.smog[i] - dt * 0.012 * t.g); }
        for (let i = 0; i < s.smog.length; i++) s.smog[i] = Math.max(0, s.smog[i] - dt * (s.weather === "rain" ? 0.006 : 0.002));
        if (rainT > 0) { rainT -= dt; smogAt(rainAt.x, rainAt.y, 5, c => Math.max(0, c - dt * 0.5)); }
        for (let i = s.graves.length - 1; i >= 0; i--) { s.graves[i].t -= dt; if (s.graves[i].t <= 0) s.graves.splice(i, 1); }
        s.stats.peak = Math.max(s.stats.peak, s.blobs.length);
        if (Math.floor(s.time * 20) % 10 === 0) for (const q of [...QUESTS.filter(q => !s.qDone[q.id]), genQuest(s)]) if (q.f(s)) { if (q.gen) s.qGen++; else s.qDone[q.id] = 1; s.xp += q.xp; s.spark += 15; say(`📜 Quest done: ${q.t}! +${q.xp} XP`, "#fde047"); GG.sfx("win"); }
        while (s.xp >= xpNeed(s.lvl)) { s.xp -= xpNeed(s.lvl); s.lvl++; const un = TOOLS.filter(T => T.lv === s.lvl); say(`⭐ God level ${s.lvl}!` + (un.length ? ` Unlocked: ${un.map(T => T.i + " " + T.n).join(", ")}` : ""), "#fde047"); GG.sfx("level"); }
        api.score(score());
        if (!s.blobs.length) { const p = randLand(s) || { x: WW / 2, y: WH / 2 }, t = newTribe(s, Math.random() * 360, p.x, p.y); for (let i = 0; i < 3; i++) s.blobs.push(newBlob(s, p.x + i * 20, p.y, t.id, t.hue)); say("Every blob was gone… but new ones appeared! 🥚"); }
      }
      const score = () => { let x = s.xp; for (let l = 1; l < s.lvl; l++) x += xpNeed(l); return Math.round(x + s.stats.peak * 5); };
      api._bh = { get s() { return s }, step, use: (x, y, t) => { tool = t; use({ x, y }); }, get cam() { return cam }, tierOf, select: b => { sel = b; }, selectT: t => { selT = t; }, quests: () => { qOpen = true; } }; GG._blob = api._bh;

      /* ----- loop ----- */
      const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-"];
      api.loop((dt, time) => {
        const k = api.keys, tp = x => api.taps.has(x);
        if (tp("p")) paused = !paused;
        if (tp("n")) { let ok = false; try { ok = window.confirm("Start a brand new island? This one will be replaced."); } catch (e) {} if (ok) { s = newWorld(); terr = terrainCanvas(s); buildLand(); sel = selT = null; say("A brand new island! 🏝️"); } }
        KEYS.forEach((key, i) => { if (tp(key) && i < TOOLS.length) { tool = i; GG.sfx("click"); } });
        if (tp("q")) tool = (tool + TOOLS.length - 1) % TOOLS.length; if (tp("e")) tool = (tool + 1) % TOOLS.length;
        if (tp("+") || tp("=")) cam.z = Math.min(3, cam.z * 1.2);
        let mx = 0, my = 0; if (k.a || k.arrowleft) mx--; if (k.d || k.arrowright) mx++; if (k.w || k.arrowup) my--; if (k.s || k.arrowdown) my++;
        if (mx || my) { cam.x += mx * 560 * dt / cam.z; cam.y += my * 560 * dt / cam.z; sel = null; }
        if (sel && !s.blobs.includes(sel)) sel = null;
        if (sel && !drag && !held) { cam.x += (sel.x - cam.x) * Math.min(1, dt * 3); cam.y += (sel.y - cam.y) * Math.min(1, dt * 3); }
        cam.z = Math.max(fitZoom(), cam.z);
        const hw = W() / 2 / cam.z, hh = H() / 2 / cam.z; cam.x = U.clamp(cam.x, Math.min(hw, WW / 2), Math.max(WW - hw, WW / 2)); cam.y = U.clamp(cam.y, Math.min(hh, WH / 2), Math.max(WH - hh, WH / 2));
        if (!paused) { simAcc += dt; let n = 0; while (simAcc > 0.05 && n++ < 4) { step(0.05); simAcc -= 0.05; } if (simAcc > 0.2) simAcc = 0; }
        saveT += dt; if (saveT > 15) { saveT = 0; save(s); }
        draw(dt, time);
      });

      /* ----- drawing ----- */
      const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
      const btn = (x, y, w, h, label, fn, on, size = 16) => { ctx.fillStyle = on ? "rgba(134,239,172,.3)" : "rgba(6,20,13,.78)"; rr(x, y, w, h, 8); ctx.fill(); if (on) { ctx.strokeStyle = "#86efac"; ctx.lineWidth = 2; ctx.stroke(); } U.text(ctx, label, x + w / 2, y + h / 2 + size * 0.36, size, "#f3ecd8", "center", 700); ui.push({ x, y, w, h, fn }); };
      function draw(dt, time) {
        const w = W(), h = H(); ui = [];
        fx.begin(ctx, dt);
        ctx.fillStyle = "#164a75"; ctx.fillRect(0, 0, w, h);
        ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
        ctx.imageSmoothingEnabled = true; ctx.drawImage(terr, 0, 0, WW, WH);
        const vx0 = cam.x - w / 2 / cam.z - 60, vx1 = cam.x + w / 2 / cam.z + 60, vy0 = cam.y - h / 2 / cam.z - 60, vy1 = cam.y + h / 2 / cam.z + 90;
        const vis = o => o.x > vx0 && o.x < vx1 && o.y > vy0 && o.y < vy1;
        const night = isNight(), L = [];
        for (const t of s.tribes) for (const bd of t.bld) if (vis(bd)) { if (bd.t === "farm") drawFarm(ctx, bd); else L.push({ y: bd.y, d: () => drawBuilding(ctx, bd, t.hue, time, night) }); }
        for (const t of s.tribes) if (t.bld.length && vis({ x: t.cx, y: t.cy })) L.push({ y: t.cy, d: () => drawStore(ctx, t, time) });
        for (const t of s.trees) if (vis(t)) L.push({ y: t.y, d: () => { ctx.globalAlpha = t.burn ? 0.6 : 1; drawTree(ctx, t.x, t.y, t.s * (0.35 + 0.65 * t.g), t.burn, t.k || biomeAt(t.x, t.y), t.shake > 0 ? Math.sin(t.shake * 40) * 0.08 : 0); ctx.globalAlpha = 1; } });
        for (const r of s.rocks) if (vis(r)) L.push({ y: r.y, d: () => drawRock(ctx, r) });
        for (const b of s.bushes) if (vis(b)) L.push({ y: b.y, d: () => drawBush(ctx, b.x, b.y, b.b) });
        for (const p of s.piles) if (vis(p)) L.push({ y: p.y, d: () => drawPile(ctx, p) });
        for (const g of s.graves) if (vis(g)) L.push({ y: g.y, d: () => { ctx.globalAlpha = Math.min(1, g.t / 5); ctx.font = "14px serif"; ctx.textAlign = "center"; ctx.fillText("🌸", g.x, g.y); ctx.globalAlpha = 1; } });
        for (const v of s.vents) if (vis(v)) L.push({ y: v.y, d: () => drawVent(ctx, v, time) });
        for (const m of s.mons) if (vis(m)) L.push({ y: m.y, d: () => drawMon(ctx, m) });
        for (const c of s.critters) if (vis(c)) L.push({ y: c.y, d: () => drawCritter(ctx, c, time) });
        for (const b of s.blobs) if ((vis(b) || b.held) && !(b.inHut && b.st === "sleep")) L.push({ y: b.held ? 1e9 : b.y, d: () => drawBlob(ctx, b, 1, time, b === sel) });
        L.sort((a, b) => a.y - b.y); for (const e of L) e.d();
        if (cam.z > 0.55) for (const b of s.blobs) if (b.bub && vis(b) && !(b.inHut && b.st === "sleep")) drawBubble(ctx, b, cam.z);
        for (const t of s.tribes) if (t.bld.length && vis({ x: t.cx, y: t.cy })) {
          const fs = 14 / cam.z; ctx.font = `700 ${fs}px system-ui,sans-serif`; const n = s.blobs.filter(b => b.tribe === t.id).length, label = `${t.name} · ${TIERS[tierOf(t)]} · ${n}`, tw = ctx.measureText(label).width;
          ctx.fillStyle = selT === t ? "rgba(134,239,172,.35)" : "rgba(10,20,14,.65)"; ctx.fillRect(t.cx - tw / 2 - 6 / cam.z, t.cy - 64 - fs, tw + 12 / cam.z, fs + 8 / cam.z); ctx.fillStyle = `hsl(${t.hue},80%,78%)`; ctx.textAlign = "center"; ctx.fillText(label, t.cx, t.cy - 60);
        }
        for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const v = s.smog[y * SW + x]; if (v < 0.04) continue; const cx = x * SG + SG / 2, cy = y * SG + SG / 2; if (cx < vx0 - 40 || cx > vx1 + 40 || cy < vy0 - 40 || cy > vy1 + 40) continue;
          ctx.fillStyle = `rgba(70,58,80,${Math.min(0.55, v * 0.4)})`; ctx.beginPath(); ctx.arc(cx + Math.sin(time * 0.5 + x) * 6, cy + Math.cos(time * 0.4 + y) * 5, SG * 0.85, 0, 7); ctx.fill(); }
        const drawRain = (x0, y0, wd, ht, n) => { ctx.strokeStyle = "rgba(186,230,253,.55)"; ctx.lineWidth = 1.5 / cam.z; ctx.beginPath(); for (let i = 0; i < n; i++) { const x = x0 + ((i * 53 + time * 300) % wd), y = y0 + ((i * 97 + time * 700) % ht); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12); } ctx.stroke(); };
        if (s.weather === "rain") drawRain(vx0, vy0, vx1 - vx0, vy1 - vy0, 160);
        if (rainT > 0 && rainAt) { drawRain(rainAt.x - 200, rainAt.y - 160, 400, 300, 80); ctx.fillStyle = "rgba(120,140,170,.35)"; ctx.beginPath(); ctx.ellipse(rainAt.x, rainAt.y - 180, 170, 40, 0, 0, 7); ctx.fill(); }
        for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; b.t -= dt; if (b.t <= 0) { bolts.splice(i, 1); continue; } ctx.strokeStyle = `rgba(254,240,138,${b.t * 3})`; ctx.lineWidth = 4 / Math.max(0.6, cam.z); ctx.beginPath(); let x = b.x + 20, y = b.y - 400; ctx.moveTo(x, y); while (y < b.y) { y += 40; x += rnd(-15, 15); ctx.lineTo(y >= b.y ? b.x : x, Math.min(y, b.y)); } ctx.stroke(); ctx.fillStyle = `rgba(255,255,200,${b.t})`; ctx.beginPath(); ctx.arc(b.x, b.y, 30, 0, 7); ctx.fill(); }
        for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.t -= dt; if (p.t <= 0) { puffs.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = Math.min(1, p.t * 2); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
        for (let i = hearts.length - 1; i >= 0; i--) { const p = hearts[i]; p.t -= dt; p.y -= dt * 20; if (p.t <= 0) { hearts.splice(i, 1); continue; } ctx.globalAlpha = Math.min(1, p.t); ctx.font = `${16 / Math.max(1, cam.z)}px serif`; ctx.textAlign = "center"; ctx.fillText(p.i || "💕", p.x, p.y); ctx.globalAlpha = 1; }
        ctx.restore();
        const nA = s.day > 0.7 ? Math.min(1, (s.day - 0.7) / 0.08) : s.day < 0.15 ? Math.min(1, (0.15 - s.day) / 0.05) : 0;
        if (nA > 0) { ctx.fillStyle = `rgba(10,16,48,${nA * 0.45})`; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = "lighter";
          for (const t of s.tribes) for (const bd of t.bld) if (bd.p >= 1 && bd.t !== "farm") { const P = toS(bd.x, bd.y); if (P.x < -60 || P.y < -60 || P.x > w + 60 || P.y > h + 60) continue; const R = 36 * cam.z, g = ctx.createRadialGradient(P.x, P.y - 8 * cam.z, 0, P.x, P.y - 8 * cam.z, R); g.addColorStop(0, `rgba(255,190,90,${0.28 * nA})`); g.addColorStop(1, "rgba(255,190,90,0)"); ctx.fillStyle = g; ctx.fillRect(P.x - R, P.y - R - 8 * cam.z, R * 2, R * 2); }
          ctx.globalCompositeOperation = "source-over"; }
        for (const t of s.tribes) if (t.bld.length) { const P = toS(t.cx, t.cy - 64); if (P.x > 0 && P.x < w && P.y > 50 && P.y < h - 110) ui.push({ x: P.x - 70, y: P.y - 18, w: 140, h: 28, fn: () => { if (TOOLS[tool].id === "hand") { selT = t; sel = null; GG.sfx("click"); } else use(toW(P.x, P.y + 60 * cam.z)); } }); }
        fx.draw(ctx, dt);
        hud(w, h);
        fx.end(ctx, w, h, dt);
      }
      function godView() { let l = 0, f = 0; for (const b of s.blobs) { l += b.love; f += b.fear; } const n = Math.max(1, s.blobs.length); l /= n; f /= n; return f > l + 0.1 ? ["Feared", "😈", "#fca5a5"] : l > 0.25 ? ["Beloved", "😇", "#86efac"] : ["Mysterious", "❓", "#c9d6cd"]; }
      function bar(x, y, wd, v, c, label) { ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fillRect(x, y, wd, 6); ctx.fillStyle = c; ctx.fillRect(x, y, wd * U.clamp(v, 0, 1), 6); U.text(ctx, label, x, y - 2, 10, "#c9d6cd", "left", 600); }
      function hud(w, h) {
        const narrow = w < 640;
        ctx.fillStyle = "rgba(6,20,13,.75)"; ctx.fillRect(0, 0, w, 46);
        const hp = health(s), gv = godView(), vill = s.tribes.filter(t => t.bld.length).length;
        const items = [[`✨ ${Math.floor(s.spark)}`, "#fde68a"], [`🫧 ${s.blobs.length}`, "#f3ecd8"], [`🏡 ${vill}`, "#f3ecd8"], [`🌍 ${hp}%`, hp > 80 ? "#86efac" : hp > 50 ? "#fde047" : "#fca5a5"], [`${isNight() ? "🌙" : { sun: "☀️", cloud: "⛅", rain: "🌧" }[s.weather]} Day ${s.dayN}`, "#f3ecd8"]];
        if (w > 900) items.push([`${gv[1]} ${gv[0]} god`, gv[2]]); if (narrow) items.splice(2, 1);
        const step_ = (w - 130) / items.length;
        items.forEach(([t, c], i) => U.text(ctx, t, 10 + i * step_, 29, U.clamp(step_ / 6, 11, 15), c, "left", 700));
        const lx = w - 112; ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fillRect(lx, 32, 100, 6); ctx.fillStyle = "#fde047"; ctx.fillRect(lx, 32, 100 * Math.min(1, s.xp / xpNeed(s.lvl)), 6);
        U.text(ctx, `⭐ Lv ${s.lvl}`, lx, 24, 14, "#fde047", "left", 800);
        ui.push({ x: lx - 4, y: 4, w: 112, h: 40, fn: () => { qOpen = !qOpen; GG.sfx("click"); } });
        btn(w - 50, 54, 42, 34, "+", () => { cam.z = Math.min(3, cam.z * 1.25); });
        btn(w - 50, 94, 42, 34, "−", () => { cam.z = Math.max(fitZoom(), cam.z / 1.25); });
        btn(w - 50, 134, 42, 34, paused ? "▶" : "II", () => { paused = !paused; }, paused, 15);
        btn(w - 50, 174, 42, 34, "📜", () => { qOpen = !qOpen; }, qOpen, 16);
        const qs = curQuests(s);
        if (qOpen) { const qw = Math.min(310, w - 66), qx = w - 58 - qw, qh = 50 + qs.length * 36; ctx.fillStyle = "rgba(6,20,13,.92)"; rr(qx, 54, qw, qh, 10); ctx.fill();
          U.text(ctx, `📜 Quests · Level ${s.lvl} (${Math.floor(s.xp)}/${xpNeed(s.lvl)} XP)`, qx + 12, 74, 13, "#fde047", "left", 800);
          qs.forEach((q, i) => { U.text(ctx, "☐ " + q.t, qx + 12, 100 + i * 36, 12, "#f3ecd8", "left", 600); U.text(ctx, `+${q.xp} XP`, qx + 30, 116 + i * 36, 11, "#86efac", "left", 600); });
          const nl = TOOLS.find(T => T.lv > s.lvl); if (nl) U.text(ctx, `Next unlock: ${nl.i} ${nl.n} at level ${nl.lv}`, qx + 12, 54 + qh - 9, 11, "#c9d6cd", "left", 600);
          ui.push({ x: qx, y: 54, w: qw, h: qh, fn: () => { qOpen = false; } }); }
        else if (!sel && !selT && !narrow) { ctx.fillStyle = "rgba(6,20,13,.6)"; rr(w - 340, 54, 282, 40, 8); ctx.fill(); U.text(ctx, "📜 " + qs[0].t, w - 330, 79, 12, "#f3ecd8", "left", 600); ui.push({ x: w - 340, y: 54, w: 282, h: 40, fn: () => { qOpen = true; } }); }
        const tb = TB(w, h);
        if (sel) blobCard(w, tb); else if (selT) villageCard(w);
        let ty = tb.y0 - 34;
        for (let i = toast.length - 1; i >= 0; i--) { const t = toast[i]; t.a -= 1 / 60; if (t.a <= 0) { toast.splice(i, 1); continue; } ctx.globalAlpha = Math.min(1, t.a); ctx.font = "700 13px system-ui,sans-serif"; const tw = Math.min(w - 20, ctx.measureText(t.t).width);
          ctx.fillStyle = "rgba(6,20,13,.85)"; ctx.fillRect(w / 2 - tw / 2 - 10, ty - 16, tw + 20, 23); U.text(ctx, t.t, w / 2, ty, 13, t.c, "center", 700); ctx.globalAlpha = 1; ty -= 27; }
        ctx.fillStyle = "rgba(6,20,13,.84)"; ctx.fillRect(0, tb.y0 - 22, w, h - tb.y0 + 22);
        const T = TOOLS[tool], tfs = Math.min(12, w / 48); let tip = `${T.n}${T.c ? ` · ${T.c}✨` : ""} — ${T.d}`; ctx.font = `600 ${tfs}px system-ui`; if (ctx.measureText(tip).width > w - 16) { const parts = T.d.split(". "); tip = `${T.n}${T.c ? ` · ${T.c}✨` : ""} — ${parts[0]}${parts.length > 1 ? "." : ""}`; if (ctx.measureText(tip).width > w - 16) tip = `${T.n}${T.c ? ` · ${T.c}✨` : ""}`; } U.text(ctx, tip, w / 2, tb.y0 - 7, tfs, "#c9d6cd", "center", 600);
        TOOLS.forEach((T, i) => { const r = Math.floor(i / tb.per), c = i % tb.per, x = tb.x0 + c * tb.bw, y = tb.y0 + r * tb.bh, locked = s.lvl < T.lv;
          ctx.fillStyle = i === tool ? "rgba(134,239,172,.28)" : "rgba(255,255,255,.06)"; rr(x + 2, y + 2, tb.bw - 4, tb.bh - 4, 9); ctx.fill(); if (i === tool) { ctx.strokeStyle = "#86efac"; ctx.lineWidth = 2; ctx.stroke(); }
          ctx.globalAlpha = locked ? 0.3 : s.spark >= T.c ? 1 : 0.5; ctx.font = `${tb.bh * 0.42}px serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(T.i, x + tb.bw / 2, y + tb.bh * 0.42); ctx.textBaseline = "alphabetic"; ctx.globalAlpha = 1;
          U.text(ctx, locked ? `🔒${T.lv}` : T.c ? String(T.c) : "", x + tb.bw / 2, y + tb.bh - 7, 10, "#fde68a", "center", 700);
          ui.push({ x, y, w: tb.bw, h: tb.bh, fn: () => { tool = i; GG.sfx("click"); if (locked) say(`${T.n} unlocks at god level ${T.lv}.`); } }); });
        if (paused) U.text(ctx, "Paused", w / 2, h / 2, 30, "#f3ecd8", "center", 800);
        if (cursor && T.id !== "hand" && !drag && cursor.y < tb.y0 - 24 && cursor.y > 46) { ctx.globalAlpha = 0.7; ctx.font = "26px serif"; ctx.textAlign = "center"; ctx.fillText(T.i, cursor.x, cursor.y - 6); ctx.globalAlpha = 1; }
      }
      function TB(w, h) { const n = TOOLS.length, rows = w < n * 56 + 20 ? 2 : 1, per = Math.ceil(n / rows), bw = Math.min(62, (w - 12) / per), bh = Math.min(58, bw * 1.02); return { per, bw, bh, x0: (w - bw * per) / 2, y0: h - bh * rows - 6 }; }
      const DOING = { forage: "Looking for food", gather: "Gathering berries", eathome: "Going home to eat", eat: "Eating 😋", gohome: "Heading home", sleep: "Sleeping 💤", chop: "Off to chop wood", mine: "Off to mine stone", deliver: "Carrying stuff home", pickup: "Grabbing a gift", supply: "Bringing materials", build: "Going to build", farm: "Going to the farm", bake: "Going to the bakery", fish: "Going fishing", smith: "Going to the smithy", tochat: "Going to chat", chatting: "Chatting 💬", wait: "Waiting to chat", love: "Visiting a sweetheart 💕", walk: "Wandering", idle: "Thinking…", graze: "Nibbling grass", fight: "Fighting a Gloomling ⚔️", flee: "Running away! 😱", patrol: "On patrol 🛡️", explore: "Exploring 🧭", trade: "On a trade trip 🐪", dizzy: "Dizzy 💫", faint: "Fainted 😵", fly: "FLYING!", held: "In your hand!" };
      const JOBS = { chop: "Chopping wood 🪓", mine: "Mining stone ⛏️", farm: "Tending crops 🌾", bake: "Baking 🍞", fish: "Fishing 🎣", smith: "Forging ⚒️", build: "Building 🔨" };
      function blobCard(w, tb) {
        const b = sel, t = tribe(b.tribe), cw = Math.min(300, w - 66), x = 8, y = 52, chH = Math.max(200, Math.min(tb.y0 - 70 - y, 350));
        ctx.fillStyle = "rgba(6,20,13,.92)"; rr(x, y, cw, chH, 10); ctx.fill(); ctx.strokeStyle = `hsl(${b.hue},70%,60%)`; ctx.lineWidth = 2; ctx.stroke();
        ui.push({ x, y, w: cw, h: chH, fn: () => {} });
        ctx.save(); rr(x, y, cw, chH - 42, 10); ctx.clip();
        const stage = b.age < 2 ? "Baby" : b.age >= 10 ? "Elder" : "Adult", isM = t && t.mayor === b.id;
        U.text(ctx, b.name + (isM ? (tierOf(t) >= 4 ? " 👑" : " 🎩") : ""), x + 12, y + 22, 17, `hsl(${b.hue},80%,80%)`, "left", 800);
        U.text(ctx, `${PROF[b.prof].i} ${PROF[b.prof].n} · ${stage}, ${Math.floor(b.age)} yrs${b.brave ? " · Brave" : ""}`, x + 12, y + 40, 12, "#c9d6cd", "left", 600);
        U.text(ctx, t ? `${isM ? (tierOf(t) >= 4 ? "Ruler" : "Mayor") + " of" : "Lives in"} ${t.name} (${TIERS[tierOf(t)]})` : "", x + 12, y + 56, 12, "#c9d6cd", "left", 600);
        U.text(ctx, b.st === "working" ? JOBS[b.job] || "Working" : DOING[b.st] || b.st, x + 12, y + 74, 13, "#f3ecd8", "left", 700);
        const bw = (cw - 36) / 3;
        bar(x + 12, y + 94, bw, 1 - b.hunger, "#fdba74", "Full"); bar(x + 18 + bw, y + 94, bw, b.energy, "#93c5fd", "Energy"); bar(x + 24 + bw * 2, y + 94, bw, b.joy, "#f9a8d4", "Happy");
        bar(x + 12, y + 118, bw, b.hp / 3, "#86efac", "Health"); bar(x + 18 + bw, y + 118, bw, b.love, "#fde047", "Loves you"); bar(x + 24 + bw * 2, y + 118, bw, b.fear, "#a78bfa", "Fears you");
        const ic = k => (LIKES.find(l => l[0] === k) || ["", ""])[1];
        U.text(ctx, `Likes ${b.likes.map(ic).join(" ")}   Dislikes ${ic(b.dis)}`, x + 12, y + 142, 12, "#f3ecd8", "left", 600);
        const fr = Object.entries(b.aff).filter(([, v]) => v > 0.5).map(([id]) => blobById(+id)).filter(Boolean).slice(0, 3).map(o => o.name);
        const en = Object.entries(b.aff).filter(([, v]) => v < -0.4).map(([id]) => blobById(+id)).filter(Boolean).slice(0, 2).map(o => o.name);
        U.text(ctx, `💛 ${fr.length ? fr.join(", ") : "No friends yet"}`, x + 12, y + 160, 12, "#fde68a", "left", 600);
        U.text(ctx, `💢 ${en.length ? en.join(", ") : "No enemies"}`, x + 12, y + 176, 12, "#fca5a5", "left", 600);
        U.text(ctx, "Remembers:", x + 12, y + 196, 11, "#86efac", "left", 700);
        b.mem.forEach((m, i) => U.text(ctx, "• " + m, x + 12, y + 212 + i * 16, 11, "#c9d6cd", "left", 500));
        ctx.restore();
        const by = y + chH - 36;
        btn(x + 10, by, 84, 28, "✏️ Rename", () => { let n = null; try { n = window.prompt("New name for this blob:", b.name); } catch (e) {} if (n) { const c = String(n).replace(/[^\p{L}\p{N} '\-]/gu, "").trim().slice(0, 14); if (c) { b.name = c; mem(b, `Was renamed ${b.name} by the Great One`); } } }, false, 12);
        btn(x + 100, by, 70, 28, "🎭 Face", () => { b.face.e = (b.face.e + 1) % 5; if (b.face.e === 0) b.face.a = (b.face.a + 1) % 5; GG.sfx("pop"); }, false, 12);
        btn(x + 176, by, 64, 28, "🎨 Color", () => { b.hue = (b.hue + 40) % 360; GG.sfx("pop"); }, false, 12);
        btn(x + cw - 34, y + 6, 26, 24, "✕", () => { sel = null; }, false, 12);
      }
      function villageCard(w) {
        const t = selT, cw = Math.min(300, w - 66), x = 8, y = 52, ms = s.blobs.filter(b => b.tribe === t.id), tier = tierOf(t), mayor = blobById(t.mayor);
        let l = 0, f = 0; ms.forEach(b => { l += b.love; f += b.fear; }); l /= Math.max(1, ms.length); f /= Math.max(1, ms.length);
        const ch = 250; ctx.fillStyle = "rgba(6,20,13,.92)"; rr(x, y, cw, ch, 10); ctx.fill(); ctx.strokeStyle = `hsl(${t.hue},70%,60%)`; ctx.lineWidth = 2; ctx.stroke();
        ui.push({ x, y, w: cw, h: ch, fn: () => {} });
        U.text(ctx, t.name, x + 12, y + 22, 17, `hsl(${t.hue},80%,80%)`, "left", 800);
        U.text(ctx, `${TIERS[tier]} · ${ms.length} blobs · ${homes(t)} beds`, x + 12, y + 40, 12, "#c9d6cd", "left", 600);
        U.text(ctx, mayor ? `${tier >= 4 ? "👑 Ruler" : "🎩 Mayor"}: ${mayor.name}` : tier >= 3 ? "🗳️ Election coming soon" : "No mayor yet (needs a Town Hall)", x + 12, y + 58, 12, "#f3ecd8", "left", 600);
        const st = t.store; U.text(ctx, `🫐${st.food} 🐟${st.fish} 🌾${st.wheat} 🍞${st.bread} 🧀${st.cheese}`, x + 12, y + 82, 13, "#f3ecd8", "left", 600);
        U.text(ctx, `🪵${st.wood} 🪨${st.stone} 🔧${st.tools} 🗡️${st.weapons}`, x + 12, y + 102, 13, "#f3ecd8", "left", 600);
        const cnt = {}; t.bld.forEach(b => { if (b.p >= 1) cnt[b.t] = (cnt[b.t] || 0) + 1; });
        U.text(ctx, Array.from(Object.entries(cnt).map(([k, n]) => `${BLD[k].n}${n > 1 ? " ×" + n : ""}`).join(", ") || "No buildings yet").slice(0, 50).join(""), x + 12, y + 124, 11, "#c9d6cd", "left", 600);
        const bld = t.bld.find(b => b.p < 1); if (bld) U.text(ctx, `🏗️ Building a ${BLD[bld.t].n} (${Math.round(bld.p * 100)}%)${bld.nw > 0 || bld.ns > 0 ? " · needs " + [bld.nw > 0 ? bld.nw + "🪵" : "", bld.ns > 0 ? bld.ns + "🪨" : ""].join(" ") : ""}`, x + 12, y + 142, 12, "#fde68a", "left", 600);
        bar(x + 12, y + 166, (cw - 30) / 2, l, "#fde047", "Love for you"); bar(x + 18 + (cw - 30) / 2, y + 166, (cw - 30) / 2, f, "#a78bfa", "Fear of you");
        const rel = s.tribes.filter(o => o !== t && o.bld.length).map(o => { const v = t.rel[o.id] || 0; return `${o.name} ${v > 0.3 ? "🤝" : v < -0.4 ? "😠" : "😐"}`; });
        U.text(ctx, rel.length ? Array.from(rel.slice(0, 3).join("  ")).slice(0, 48).join("") : "No neighbours yet", x + 12, y + 192, 11, "#c9d6cd", "left", 600);
        const next = tier < 4 ? ["Build a first hut", "Have 5 buildings", "Build a Town Hall (needs 10 blobs)", "Build a Castle (needs 18 blobs)"][tier] : "A mighty Kingdom!";
        U.text(ctx, `Next: ${next}`, x + 12, y + 214, 11, "#86efac", "left", 600);
        U.text(ctx, "Tip: drop 🪵 and 🪨 near the village to help it build", x + 12, y + 234, 10, "#c9d6cd", "left", 500);
        btn(x + cw - 108, y + 6, 70, 24, "🎨 Color", () => { const d = 40; t.hue = (t.hue + d) % 360; for (const b of s.blobs) if (b.tribe === t.id) b.hue = (b.hue + d) % 360; GG.sfx("pop"); }, false, 11);
        btn(x + cw - 34, y + 6, 26, 24, "✕", () => { selT = null; }, false, 12);
      }
      return { destroy() { save(s); offPtr(); canvas.removeEventListener("wheel", wheel); }, resize() {} };
    }
  });

  /* ---------- art ---------- */
  const HATS = {
    baker(c, x, y, r) { c.fillStyle = "#fff"; c.beginPath(); c.arc(x - r * 0.3, y - r * 1.85, r * 0.38, 0, 7); c.arc(x + r * 0.3, y - r * 1.85, r * 0.38, 0, 7); c.arc(x, y - r * 2.05, r * 0.4, 0, 7); c.fill(); c.fillRect(x - r * 0.55, y - r * 1.75, r * 1.1, r * 0.3); },
    farmer(c, x, y, r) { c.fillStyle = "#e9c46a"; c.beginPath(); c.ellipse(x, y - r * 1.62, r * 1.05, r * 0.22, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x, y - r * 1.75, r * 0.5, r * 0.35, 0, Math.PI, 0); c.fill(); c.fillStyle = "#c0392b"; c.fillRect(x - r * 0.5, y - r * 1.72, r, r * 0.1); },
    guard(c, x, y, r) { c.fillStyle = "#9ca3af"; c.beginPath(); c.ellipse(x, y - r * 1.55, r * 0.75, r * 0.6, 0, Math.PI, 0); c.fill(); c.fillStyle = "#ef4444"; c.fillRect(x - r * 0.08, y - r * 2.35, r * 0.16, r * 0.3); c.strokeStyle = "#78350f"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + r * 1.1, y); c.lineTo(x + r * 1.1, y - r * 2.4); c.stroke(); c.fillStyle = "#d1d5db"; c.beginPath(); c.moveTo(x + r * 1.1, y - r * 2.7); c.lineTo(x + r * 0.95, y - r * 2.35); c.lineTo(x + r * 1.25, y - r * 2.35); c.fill(); },
    ranger(c, x, y, r) { c.fillStyle = "#3f7d3a"; c.beginPath(); c.ellipse(x, y - r * 1.62, r * 0.7, r * 0.42, -0.15, Math.PI, 0); c.fill(); c.strokeStyle = "#f59e0b"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + r * 0.4, y - r * 1.8); c.quadraticCurveTo(x + r * 1, y - r * 2.4, x + r * 1.2, y - r * 2.1); c.stroke(); },
    builder(c, x, y, r) { c.fillStyle = "#f97316"; c.beginPath(); c.ellipse(x, y - r * 1.58, r * 0.72, r * 0.5, 0, Math.PI, 0); c.fill(); c.fillRect(x - r * 0.85, y - r * 1.6, r * 1.7, r * 0.12); },
    woodcutter(c, x, y, r) { c.fillStyle = "#dc2626"; c.beginPath(); c.ellipse(x, y - r * 1.6, r * 0.65, r * 0.5, 0, Math.PI, 0); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y - r * 2.12, r * 0.14, 0, 7); c.fill(); },
    mason(c, x, y, r) { c.fillStyle = "#6b7280"; c.beginPath(); c.ellipse(x, y - r * 1.6, r * 0.66, r * 0.42, 0, Math.PI, 0); c.fill(); c.fillRect(x, y - r * 1.62, r * 0.85, r * 0.1); },
    smith(c, x, y, r) { c.fillStyle = "#374151"; c.fillRect(x - r * 0.8, y - r * 1.62, r * 1.6, r * 0.2); c.fillStyle = "#78350f"; c.fillRect(x - r * 0.55, y - r * 0.7, r * 1.1, r * 0.55); },
    fisher(c, x, y, r) { c.fillStyle = "#2563eb"; c.beginPath(); c.ellipse(x, y - r * 1.58, r * 0.85, r * 0.18, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x, y - r * 1.66, r * 0.5, r * 0.35, 0, Math.PI, 0); c.fill(); },
    trader(c, x, y, r) { c.fillStyle = "#7c3aed"; c.beginPath(); c.ellipse(x, y - r * 1.65, r * 0.7, r * 0.45, 0, 0, 7); c.fill(); c.fillStyle = "#fde047"; c.beginPath(); c.arc(x, y - r * 1.7, r * 0.12, 0, 7); c.fill(); },
    mayor(c, x, y, r) { c.fillStyle = "#111827"; c.fillRect(x - r * 0.42, y - r * 2.45, r * 0.84, r * 0.8); c.fillRect(x - r * 0.75, y - r * 1.7, r * 1.5, r * 0.14); c.fillStyle = "#dc2626"; c.fillRect(x - r * 0.42, y - r * 1.85, r * 0.84, r * 0.12); },
    crown(c, x, y, r) { c.fillStyle = "#facc15"; c.beginPath(); c.moveTo(x - r * 0.6, y - r * 1.55); c.lineTo(x - r * 0.6, y - r * 2.1); c.lineTo(x - r * 0.3, y - r * 1.8); c.lineTo(x, y - r * 2.25); c.lineTo(x + r * 0.3, y - r * 1.8); c.lineTo(x + r * 0.6, y - r * 2.1); c.lineTo(x + r * 0.6, y - r * 1.55); c.fill(); c.fillStyle = "#ef4444"; c.beginPath(); c.arc(x, y - r * 1.75, r * 0.1, 0, 7); c.fill(); }
  };
  const STILL = ["idle", "sleep", "working", "chatting", "eat", "wait", "graze", "dizzy", "faint", "held"];
  function drawBlob(c, b, k, time, selected) {
    const baby = b.age < 2, elder = b.age >= 10, r = (baby ? 6 + b.age * 2 : 10) * (b.size || 1) * k;
    const moving = !STILL.includes(b.st), fly = b.fly ? b.fly.z : b.held ? 14 : 0;
    const hop = moving ? Math.abs(Math.sin(b.ph)) * 4 * k : b.st === "working" ? Math.abs(Math.sin(b.ph * 1.5)) * 2 : 0, sq = moving ? 1 + Math.sin(b.ph * 2) * 0.08 : b.held ? 0.85 : 1 + Math.sin(time * 2 + b.ph) * 0.03;
    const x = b.x, y = b.y - hop - fly, sl = b.st === "sleep" || b.st === "faint", Lt = elder ? 70 : 62, S = elder ? 30 : 70;
    if (b.hatch) c.globalAlpha = 1 - b.hatch;
    c.fillStyle = "rgba(0,0,0,.22)"; c.beginPath(); c.ellipse(b.x, b.y + 1, r * 0.9 / (1 + fly / 40), r * 0.3 / (1 + fly / 40), 0, 0, 7); c.fill();
    if (selected) { c.strokeStyle = "#fde047"; c.lineWidth = 2; c.beginPath(); c.ellipse(b.x, b.y + 1, r * 1.35, r * 0.5, 0, 0, 7); c.stroke(); }
    c.save(); if (b.fly) { c.translate(x, y - r); c.rotate(b.ph * 2); c.translate(-x, -(y - r)); } if (b.st === "faint") { c.translate(x, y); c.scale(1.2, 0.6); c.translate(-x, -y); }
    // gooey jelly body: a soft dome that spreads at the base, wobbles as it moves, with a glossy highlight
    const wob = (moving ? 0.07 : 0.03) + (b.held || b.fly ? 0.06 : 0), cyB = y - r * 0.78, rx = r * 1.08 * sq, ry = r * 0.92 / sq;
    c.beginPath();
    for (let i = 0; i <= 28; i++) {
      const a = i / 28 * Math.PI * 2, sn = Math.sin(a), cs = Math.cos(a);
      const jig = 1 + Math.sin(a * 3 + time * 5 + b.ph) * wob + Math.sin(a * 5 - time * 3 + b.ph * 2) * wob * 0.4;
      let px = cs * rx * jig, py = sn * ry * jig;
      if (sn > 0) { py *= 0.62; px *= 1 + sn * 0.16; }                // flat, spreading bottom
      else py *= 1.05 + (moving ? Math.abs(Math.sin(b.ph)) * 0.08 : 0); // taller top when hopping
      i ? c.lineTo(x + px, cyB + py) : c.moveTo(x + px, cyB + py);
    }
    c.closePath();
    const g = c.createRadialGradient(x - r * 0.35, cyB - r * 0.45, r * 0.15, x, cyB, r * 1.25);
    g.addColorStop(0, `hsl(${b.hue},${S}%,${Lt + 20}%)`); g.addColorStop(0.55, `hsl(${b.hue},${S}%,${Lt + 2}%)`); g.addColorStop(1, `hsl(${b.hue},${S}%,${Lt - 18}%)`);
    c.fillStyle = g; c.fill();
    c.strokeStyle = `hsla(${b.hue},${S}%,${Lt - 38}%,.55)`; c.lineWidth = 1.1 * k; c.stroke();
    // inner rim light (translucent jelly edge)
    c.save(); c.clip(); c.strokeStyle = `hsla(${b.hue},${S}%,${Math.min(95, Lt + 30)}%,.35)`; c.lineWidth = r * 0.22; c.stroke(); c.restore();
    // glossy shine
    c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.ellipse(x - r * 0.42, cyB - ry * 0.62, r * 0.26, r * 0.14, -0.6, 0, 7); c.fill();
    c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath(); c.arc(x - r * 0.12, cyB - ry * 0.85, r * 0.06, 0, 7); c.fill();
    // little goo drip at the base when moving
    if (moving && r > 7) { c.fillStyle = `hsla(${b.hue},${S}%,${Lt - 6}%,.6)`; c.beginPath(); c.ellipse(x - (b.dir || 1) * r * 0.9, y - r * 0.05, r * 0.22, r * 0.1, 0, 0, 7); c.fill(); }
    if (b.fraz) { c.strokeStyle = "#fde047"; c.lineWidth = 1.2; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * r * 0.35, y - r * 1.6); c.lineTo(x + i * r * 0.45, y - r * 2.1 - Math.random() * 3); c.stroke(); } }
    const fx = x + (b.dir || 0) * r * 0.1, ey = y - r * 0.95, blink = sl || Math.sin(time * 1.3 + b.ph * 3) > 0.97, E = b.face ? b.face.e : 0, A = b.face ? b.face.a : 0, dz = b.st === "dizzy";
    c.fillStyle = "#1e1b2e"; c.strokeStyle = "#1e1b2e"; c.lineWidth = Math.max(1, r * 0.09);
    for (const ex of [-0.32, 0.32]) { const X = fx + ex * r;
      if (dz) { c.font = `${r * 0.5}px sans-serif`; c.textAlign = "center"; c.fillText("@", X, ey + r * 0.16); continue; }
      if (blink || E === 3) { c.fillRect(X - r * 0.14, ey, r * 0.28, Math.max(1, r * 0.07)); continue; }
      if (E === 2) { c.beginPath(); c.arc(X, ey + r * 0.05, r * 0.13, Math.PI + 0.3, -0.3); c.stroke(); continue; }
      const er = E === 1 ? r * 0.19 : r * 0.13; c.beginPath(); c.arc(X, ey, er, 0, 7); c.fill(); c.fillStyle = "#fff"; c.fillRect(X - er * 0.25, ey - er * 0.6, Math.max(1, er * 0.5), Math.max(1, er * 0.5)); if (E === 4) c.fillRect(X + er * 0.2, ey + er * 0.1, Math.max(1, er * 0.3), Math.max(1, er * 0.3)); c.fillStyle = "#1e1b2e"; }
    c.beginPath(); const j = b.joy == null ? 0.8 : b.joy;
    if (b.fly || b.held) { c.arc(fx, y - r * 0.55, r * 0.13, 0, 7); c.fill(); }
    else if (j > 0.55) { c.arc(fx, y - r * 0.68, r * 0.18, 0.2, Math.PI - 0.2); c.stroke(); } else if (j > 0.3) { c.moveTo(fx - r * 0.12, y - r * 0.58); c.lineTo(fx + r * 0.12, y - r * 0.58); c.stroke(); } else { c.arc(fx, y - r * 0.45, r * 0.16, Math.PI + 0.3, -0.3); c.stroke(); }
    if (j > 0.7) { c.fillStyle = "rgba(244,114,182,.45)"; c.beginPath(); c.arc(x - r * 0.55, y - r * 0.68, r * 0.13, 0, 7); c.arc(x + r * 0.55, y - r * 0.68, r * 0.13, 0, 7); c.fill(); }
    if (A === 3 && !blink) { c.strokeStyle = "#111"; c.lineWidth = 1; c.beginPath(); c.arc(fx - r * 0.32, ey, r * 0.2, 0, 7); c.moveTo(fx + r * 0.52, ey); c.arc(fx + r * 0.32, ey, r * 0.2, 0, 7); c.stroke(); }
    const hat = b.hat || (HATS[b.prof] ? b.prof : null);
    if (hat && !baby) HATS[hat](c, x, y, r);
    else if (A === 1) { c.fillStyle = "#f472b6"; c.beginPath(); c.moveTo(x + r * 0.3, y - r * 1.6); c.lineTo(x + r * 0.75, y - r * 1.85); c.lineTo(x + r * 0.75, y - r * 1.4); c.fill(); c.beginPath(); c.moveTo(x + r * 0.3, y - r * 1.6); c.lineTo(x - r * 0.1, y - r * 1.85); c.lineTo(x - r * 0.1, y - r * 1.4); c.fill(); }
    else if (A === 2) { c.strokeStyle = "#16a34a"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y - r * 1.68); c.lineTo(x, y - r * 2.1); c.stroke(); c.fillStyle = "#22c55e"; c.beginPath(); c.ellipse(x + r * 0.2, y - r * 2.1, r * 0.22, r * 0.1, -0.5, 0, 7); c.fill(); }
    else if (A === 4) { c.font = `${r * 0.7}px serif`; c.textAlign = "center"; c.fillText("🌼", x - r * 0.5, y - r * 1.45); }
    if (elder) { c.strokeStyle = "#78350f"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - r * 1.1, y); c.lineTo(x - r * 1.05, y - r * 1.2); c.stroke(); }
    const carry = b.carry || b.carryB; if (carry) { c.font = `${r * 0.9}px serif`; c.textAlign = "center"; c.fillText({ wood: "🪵", stone: "🪨", food: "🫐", fish: "🐟", wheat: "🌾", bread: "🍞", tools: "🔧" }[carry.k] || "📦", x, y - r * 2.15); }
    if (b.st === "working" && b.job === "chop") { c.font = `${r}px serif`; c.textAlign = "center"; c.fillText("🪓", x + r * 1.2, y - r * 0.6 - Math.abs(Math.sin(b.ph * 1.5)) * r * 0.4); }
    if (b.st === "working" && b.job === "mine") { c.font = `${r}px serif`; c.textAlign = "center"; c.fillText("⛏️", x + r * 1.2, y - r * 0.6 - Math.abs(Math.sin(b.ph * 1.5)) * r * 0.4); }
    if (b.st === "working" && b.job === "fish") { c.strokeStyle = "#78350f"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + r * 0.8, y - r * 0.6); c.lineTo(x + r * 2.4, y - r * 1.8); c.stroke(); c.strokeStyle = "rgba(255,255,255,.6)"; c.beginPath(); c.moveTo(x + r * 2.4, y - r * 1.8); c.lineTo(x + r * 2.6, y + r * 0.2); c.stroke(); }
    if (sl) { c.font = `700 ${10 * k}px system-ui`; c.fillStyle = "#e0e7ff"; c.textAlign = "center"; c.fillText(b.st === "faint" ? "😵" : "z", x + r * 0.9, y - r * 1.8 - (time * 6 % 6)); }
    if (dz) { for (let i = 0; i < 3; i++) { const a = time * 4 + i * 2.1; c.font = `${r * 0.6}px serif`; c.textAlign = "center"; c.fillText("⭐", x + Math.cos(a) * r * 0.9, y - r * 1.9 + Math.sin(a) * r * 0.3); } }
    c.restore();
    c.globalAlpha = 1;
  }
  function drawBubble(c, b, z) {
    const r = (b.age < 2 ? 6 + b.age * 2 : 10) * (b.size || 1), x = b.x, y = b.y - r * 2.6 - (b.fly ? b.fly.z : 0) - (b.carry ? r * 0.8 : 0), fs = 11 / z;
    c.font = `700 ${fs}px system-ui,sans-serif`; const txt = `${b.bub.icon || ""} ${b.bub.txt}`, tw = c.measureText(txt).width;
    const pd = 4 / z; c.globalAlpha = Math.min(1, b.bub.t * 2); c.fillStyle = "rgba(255,255,255,.92)"; c.beginPath(); c.roundRect(x - tw / 2 - pd, y - fs - pd, tw + pd * 2, fs + pd * 2, 5 / z); c.fill();
    c.beginPath(); c.moveTo(x - 3, y + 4); c.lineTo(x + 3, y + 4); c.lineTo(x, y + 9); c.fill();
    c.fillStyle = "#1e1b2e"; c.textAlign = "center"; c.fillText(txt, x, y); c.globalAlpha = 1;
  }
  function drawTree(c, x, y, s, burn, kind = "mild", sway = 0) {
    c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(x, y + 1, 12 * s, 4 * s, 0, 0, 7); c.fill();
    if (sway) { c.save(); c.translate(x, y); c.rotate(sway); c.translate(-x, -y); }
    if (kind === "cold" && !burn) { c.fillStyle = "#5b3a1a"; c.fillRect(x - 2 * s, y - 8 * s, 4 * s, 9 * s); for (let i = 0; i < 3; i++) { const w = (13 - i * 3) * s, yy = y - (6 + i * 9) * s; c.fillStyle = i % 2 ? "#1f5f3a" : "#256b42"; c.beginPath(); c.moveTo(x - w, yy); c.lineTo(x, yy - 14 * s); c.lineTo(x + w, yy); c.fill(); c.fillStyle = "rgba(255,255,255,.85)"; c.beginPath(); c.moveTo(x - w * 0.5, yy - 7 * s); c.lineTo(x, yy - 14 * s); c.lineTo(x + w * 0.5, yy - 7 * s); c.fill(); } if (sway) c.restore(); return; }
    if (kind === "hot" && !burn) { c.fillStyle = "#3f9142"; c.beginPath(); c.roundRect(x - 4 * s, y - 26 * s, 8 * s, 26 * s, 4 * s); c.fill(); c.beginPath(); c.roundRect(x - 13 * s, y - 18 * s, 5 * s, 10 * s, 2.5 * s); c.roundRect(x - 13 * s, y - 12 * s, 10 * s, 4 * s, 2 * s); c.roundRect(x + 8 * s, y - 22 * s, 5 * s, 10 * s, 2.5 * s); c.roundRect(x + 3 * s, y - 15 * s, 10 * s, 4 * s, 2 * s); c.fill(); c.fillStyle = "#f472b6"; c.beginPath(); c.arc(x, y - 27 * s, 2.4 * s, 0, 7); c.fill(); if (sway) c.restore(); return; }
    c.fillStyle = burn ? "#3f2a1a" : "#7c4a24"; c.fillRect(x - 3 * s, y - 16 * s, 6 * s, 17 * s);
    const col = burn ? ["#3f3f46", "#52525b"] : ["#2f7d3a", "#4caf50"];
    c.fillStyle = col[0]; c.beginPath(); c.arc(x, y - 24 * s, 14 * s, 0, 7); c.arc(x - 9 * s, y - 17 * s, 9 * s, 0, 7); c.arc(x + 9 * s, y - 17 * s, 9 * s, 0, 7); c.fill();
    c.fillStyle = col[1]; c.beginPath(); c.arc(x - 3 * s, y - 28 * s, 8 * s, 0, 7); c.fill();
    if (!burn && s > 0.7) { c.fillStyle = "#ef4444"; for (const [dx, dy] of [[-6, -20], [5, -26], [7, -16]]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, 1.6 * s, 0, 7); c.fill(); } }
    if (sway) c.restore();
  }
  function drawCritter(c, cr, time) {
    const moving = Math.hypot(cr.tx - cr.x, cr.ty - cr.y) > 3, hop = moving || cr.hop > 0 ? Math.abs(Math.sin(cr.ph)) * 3 : 0, x = cr.x, y = cr.y - hop, f = cr.dir || 1;
    c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(cr.x, cr.y + 1, 5, 1.6, 0, 0, 7); c.fill();
    c.save(); c.translate(x, y); c.scale(f, 1);
    if (cr.k === "bunny") { c.fillStyle = "#e7dcc8"; c.beginPath(); c.ellipse(0, -4, 5, 4, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(4, -7, 3, 2.6, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(3.5, -12, 1, 3.5, -0.2, 0, 7); c.ellipse(5.5, -12, 1, 3.5, 0.2, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(-5, -4, 1.8, 0, 7); c.fill(); c.fillStyle = "#111"; c.fillRect(5, -8, 1, 1); }
    else if (cr.k === "bird") { c.fillStyle = "#60a5fa"; c.beginPath(); c.ellipse(0, -4, 4, 3, 0, 0, 7); c.fill(); c.fillStyle = "#f59e0b"; c.beginPath(); c.moveTo(4, -5); c.lineTo(7, -4); c.lineTo(4, -3); c.fill(); c.fillStyle = "#1e3a8a"; c.beginPath(); c.ellipse(-1, -4, 2.5, 1.5, Math.sin(time * 20) * 0.5, 0, 7); c.fill(); c.fillStyle = "#111"; c.fillRect(2, -6, 1, 1); }
    else if (cr.k === "hedgehog") { c.fillStyle = "#6b4a2a"; c.beginPath(); c.ellipse(0, -3, 6, 3.5, 0, Math.PI, 0); c.fill(); c.fillStyle = "#e8c9a0"; c.beginPath(); c.ellipse(5, -2, 2.5, 2, 0, 0, 7); c.fill(); c.fillStyle = "#111"; c.fillRect(6, -3, 1, 1); }
    else if (cr.k === "fox") { c.fillStyle = "#ea580c"; c.beginPath(); c.ellipse(0, -5, 6, 3.5, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(5, -8); c.lineTo(10, -6); c.lineTo(5, -3); c.fill(); c.beginPath(); c.moveTo(5, -8); c.lineTo(6, -11); c.lineTo(7.5, -8); c.fill(); c.beginPath(); c.moveTo(-6, -5); c.quadraticCurveTo(-11, -9, -12, -3); c.lineTo(-7, -4); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(-11.5, -4, 1.5, 0, 7); c.fill(); }
    else { c.fillStyle = "#65a30d"; c.beginPath(); c.ellipse(0, -2, 6, 2, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-5, -2); c.lineTo(-11, -1); c.lineTo(-5, -1); c.fill(); c.fillStyle = "#111"; c.fillRect(4, -3, 1, 1); }
    c.restore();
  }
  function drawRock(c, r) { const s = r.s * (0.5 + 0.5 * r.n / 12); c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(r.x, r.y + 1, 14 * s, 4 * s, 0, 0, 7); c.fill(); c.fillStyle = "#6b7280"; c.beginPath(); c.moveTo(r.x - 14 * s, r.y); c.lineTo(r.x - 9 * s, r.y - 14 * s); c.lineTo(r.x + 2 * s, r.y - 18 * s); c.lineTo(r.x + 13 * s, r.y - 8 * s); c.lineTo(r.x + 14 * s, r.y); c.fill(); c.fillStyle = "#9ca3af"; c.beginPath(); c.moveTo(r.x - 8 * s, r.y - 13 * s); c.lineTo(r.x + 2 * s, r.y - 17 * s); c.lineTo(r.x + 4 * s, r.y - 9 * s); c.fill(); }
  function drawBush(c, x, y, b) { c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(x, y + 1, 10, 3, 0, 0, 7); c.fill(); c.fillStyle = "#3f8f3a"; c.beginPath(); c.arc(x - 5, y - 5, 6, 0, 7); c.arc(x + 5, y - 5, 6, 0, 7); c.arc(x, y - 9, 7, 0, 7); c.fill(); c.fillStyle = "#6366f1"; for (let i = 0; i < b; i++) { c.beginPath(); c.arc(x - 5 + i * 5, y - 7 - (i % 2) * 4, 2.2, 0, 7); c.fill(); } }
  function drawPile(c, p) { c.font = "13px serif"; c.textAlign = "center"; const e = { food: "🍞", wood: "🪵", stone: "🪨" }[p.k]; for (let i = 0; i < Math.min(p.n, 6); i++) c.fillText(e, p.x - 8 + (i % 3) * 8, p.y - Math.floor(i / 3) * 7); }
  function drawVent(c, v, time) {
    c.fillStyle = "#27272a"; c.beginPath(); c.ellipse(v.x, v.y, 16, 6, 0, 0, 7); c.fill();
    c.fillStyle = "#3f3f46"; c.fillRect(v.x - 6, v.y - 22, 12, 22); c.fillStyle = "#52525b"; c.fillRect(v.x - 8, v.y - 25, 16, 5);
    c.fillStyle = `rgba(168,85,247,${0.5 + 0.3 * Math.sin(time * 4)})`; c.fillRect(v.x - 4, v.y - 14, 8, 3);
    for (let i = 0; i < 3; i++) { const p = (time * 0.6 + i / 3) % 1; c.fillStyle = `rgba(80,66,96,${0.6 * (1 - p)})`; c.beginPath(); c.arc(v.x + Math.sin(p * 6 + i) * 6, v.y - 28 - p * 40, 6 + p * 12, 0, 7); c.fill(); }
  }
  function drawMon(c, m) {
    const y = m.y - Math.abs(Math.sin(m.ph)) * 3; c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(m.x, m.y + 1, 9, 3, 0, 0, 7); c.fill();
    c.fillStyle = "#4c1d95"; c.beginPath(); c.moveTo(m.x - 10, y); for (let i = 0; i <= 5; i++) c.lineTo(m.x - 10 + i * 4, y - (i % 2 ? 3 : 0)); c.lineTo(m.x + 10, y - 12); c.quadraticCurveTo(m.x, y - 26, m.x - 10, y - 12); c.fill();
    c.fillStyle = "#fde047"; c.beginPath(); c.arc(m.x - 4, y - 14, 2.2, 0, 7); c.arc(m.x + 4, y - 14, 2.2, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.fillRect(m.x - 4, y - 8, 2, 2); c.fillRect(m.x + 2, y - 8, 2, 2);
    c.fillStyle = "rgba(255,255,255,.4)"; c.fillRect(m.x - 10, y - 30, 20 * Math.max(0, m.hp) / 4, 2);
  }
  function drawFarm(c, b) {
    const g = b.grow || 0, X = b.x, Y = b.y; c.globalAlpha = b.p < 1 ? 0.5 + b.p * 0.4 : 1; c.fillStyle = "#7c5a3a"; c.fillRect(X - 26, Y - 16, 52, 30);
    for (let i = 0; i < 5; i++) { c.fillStyle = "#6b4a2c"; c.fillRect(X - 26, Y - 14 + i * 6, 52, 2); if (b.p >= 1) for (let j = 0; j < 8; j++) { const hh = 2 + g * 7; c.fillStyle = g > 0.8 ? "#eab308" : "#65a30d"; c.fillRect(X - 23 + j * 6.5, Y - 12 + i * 6 - hh, 2, hh); } }
    c.globalAlpha = 1; c.strokeStyle = "#a16207"; c.lineWidth = 1.5; c.strokeRect(X - 27, Y - 17, 54, 32);
    if (b.p < 1) { c.fillStyle = "rgba(0,0,0,.5)"; c.fillRect(X - 16, Y + 18, 32, 4); c.fillStyle = "#86efac"; c.fillRect(X - 16, Y + 18, 32 * b.p, 4); }
  }
  function drawStore(c, t, time) { const X = t.cx, Y = t.cy; c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(X, Y + 2, 16, 5, 0, 0, 7); c.fill(); c.fillStyle = "#a16207"; c.fillRect(X - 12, Y - 10, 11, 10); c.fillRect(X + 1, Y - 10, 11, 10); c.fillRect(X - 6, Y - 19, 11, 9); c.strokeStyle = "#78350f"; c.lineWidth = 1; c.strokeRect(X - 12, Y - 10, 11, 10); c.strokeRect(X + 1, Y - 10, 11, 10); c.strokeRect(X - 6, Y - 19, 11, 9);
    c.strokeStyle = "#5b3a1a"; c.lineWidth = 2; c.beginPath(); c.moveTo(X + 16, Y); c.lineTo(X + 16, Y - 38); c.stroke(); c.fillStyle = `hsl(${t.hue},70%,55%)`; c.beginPath(); c.moveTo(X + 17, Y - 38); c.lineTo(X + 32 + Math.sin(time * 3) * 2, Y - 33); c.lineTo(X + 17, Y - 28); c.fill(); }
  function drawBuilding(c, b, hue, time, night, k = 1) {
    const X = b.x, Y = b.y, t = b.t, lit = night && b.p >= 1;
    c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(X, Y + 1, 22 * k, 6 * k, 0, 0, 7); c.fill();
    if (b.p < 1) c.globalAlpha = 0.45 + b.p * 0.4;
    const roof = `hsl(${hue},55%,45%)`, roof2 = `hsl(${hue},60%,58%)`, win = lit ? "#fbbf24" : "#3b2a1a";
    const box = (w, h, wall, rf, rh) => { c.fillStyle = wall; c.fillRect(X - w / 2 * k, Y - h * k, w * k, h * k); c.fillStyle = rf; c.beginPath(); c.moveTo(X - (w / 2 + 4) * k, Y - h * k); c.lineTo(X, Y - (h + rh) * k); c.lineTo(X + (w / 2 + 4) * k, Y - h * k); c.fill(); c.fillStyle = win; c.fillRect(X - 3 * k, Y - 9 * k, 6 * k, 9 * k); };
    if (t === "hut") { c.fillStyle = "#c7a17a"; c.beginPath(); c.ellipse(X, Y - 8 * k, 17 * k, 11 * k, 0, Math.PI, 0); c.fill(); c.fillRect(X - 17 * k, Y - 8 * k, 34 * k, 8 * k); c.fillStyle = roof; c.beginPath(); c.ellipse(X, Y - 14 * k, 20 * k, 13 * k, 0, Math.PI, 0); c.fill(); c.fillStyle = roof2; c.beginPath(); c.ellipse(X - 4 * k, Y - 20 * k, 9 * k, 5 * k, 0, Math.PI, 0); c.fill(); c.fillStyle = win; c.beginPath(); c.ellipse(X, Y - 4 * k, 5 * k, 7 * k, 0, Math.PI, 0); c.fill(); c.fillRect(X - 5 * k, Y - 4 * k, 10 * k, 4 * k); }
    else if (t === "house") { box(30, 18, "#e7d3b0", roof, 14); c.fillStyle = win; c.fillRect(X - 12 * k, Y - 14 * k, 5 * k, 5 * k); c.fillRect(X + 7 * k, Y - 14 * k, 5 * k, 5 * k); }
    else if (t === "bakery") { box(32, 20, "#f3e3c3", "#b45309", 13); c.fillStyle = "#57534e"; c.fillRect(X + 8 * k, Y - 32 * k, 5 * k, 9 * k); if (b.p >= 1) for (let i = 0; i < 3; i++) { const p = (time * 0.5 + i / 3) % 1; c.fillStyle = `rgba(230,230,230,${0.5 * (1 - p)})`; c.beginPath(); c.arc(X + 10 * k + Math.sin(p * 5) * 3, Y - 36 * k - p * 20, 3 + p * 5, 0, 7); c.fill(); } c.font = `${9 * k}px serif`; c.textAlign = "center"; c.fillText("🍞", X - 10 * k, Y - 13 * k); }
    else if (t === "pen") { c.strokeStyle = "#a16207"; c.lineWidth = 1.5 * k; c.strokeRect(X - 22 * k, Y - 14 * k, 44 * k, 16 * k); for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(X - 22 * k + i * 11 * k, Y - 18 * k); c.lineTo(X - 22 * k + i * 11 * k, Y + 2 * k); c.stroke(); } c.font = `${13 * k}px serif`; c.textAlign = "center"; if (b.p >= 1) c.fillText("🐄", X + Math.sin(time * 0.3) * 8 * k, Y - 2 * k); }
    else if (t === "smithy") { box(30, 17, "#78716c", "#292524", 10); c.fillStyle = "#44403c"; c.fillRect(X + 16 * k, Y - 8 * k, 9 * k, 8 * k); if (b.p >= 1 && Math.sin(time * 6) > 0.6) { c.fillStyle = "#f97316"; for (let i = 0; i < 3; i++) c.fillRect(X + 18 * k + rnd(-4, 6), Y - 12 * k - rnd(0, 6), 1.5, 1.5); } }
    else if (t === "market") { c.fillStyle = "#a16207"; c.fillRect(X - 20 * k, Y - 12 * k, 40 * k, 12 * k); for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? "#fff" : roof; c.fillRect(X - 22 * k + i * 8.8 * k, Y - 22 * k, 8.8 * k, 8 * k); } c.font = `${8 * k}px serif`; c.textAlign = "center"; c.fillText("🍎🧀🐟", X, Y - 3 * k); }
    else if (t === "tower") { c.fillStyle = "#9ca3af"; c.fillRect(X - 8 * k, Y - 40 * k, 16 * k, 40 * k); c.fillStyle = "#6b7280"; for (let i = 0; i < 3; i++) c.fillRect(X - 10 * k + i * 7 * k, Y - 46 * k, 5 * k, 6 * k); c.fillStyle = win; c.fillRect(X - 2 * k, Y - 30 * k, 4 * k, 6 * k); c.fillStyle = roof; c.beginPath(); c.moveTo(X, Y - 58 * k); c.lineTo(X + 10 * k, Y - 53 * k); c.lineTo(X, Y - 49 * k); c.fill(); c.strokeStyle = "#374151"; c.lineWidth = 1; c.beginPath(); c.moveTo(X, Y - 46 * k); c.lineTo(X, Y - 58 * k); c.stroke(); }
    else if (t === "hall") { c.fillStyle = "#e5e7eb"; c.fillRect(X - 24 * k, Y - 26 * k, 48 * k, 26 * k); c.fillStyle = "#d1d5db"; for (let i = 0; i < 4; i++) c.fillRect(X - 20 * k + i * 12 * k, Y - 24 * k, 4 * k, 24 * k); c.fillStyle = roof; c.beginPath(); c.moveTo(X - 28 * k, Y - 26 * k); c.lineTo(X, Y - 42 * k); c.lineTo(X + 28 * k, Y - 26 * k); c.fill(); c.fillStyle = win; c.fillRect(X - 4 * k, Y - 12 * k, 8 * k, 12 * k); c.fillStyle = "#fde047"; c.beginPath(); c.arc(X, Y - 32 * k, 3 * k, 0, 7); c.fill(); }
    else if (t === "castle") { c.fillStyle = "#a8a29e"; c.fillRect(X - 30 * k, Y - 34 * k, 60 * k, 34 * k); c.fillRect(X - 36 * k, Y - 50 * k, 14 * k, 50 * k); c.fillRect(X + 22 * k, Y - 50 * k, 14 * k, 50 * k); c.fillStyle = "#78716c"; for (let i = 0; i < 6; i++) c.fillRect(X - 30 * k + i * 11 * k, Y - 39 * k, 6 * k, 5 * k); c.fillStyle = roof; for (const sx of [-29, 29]) { c.beginPath(); c.moveTo(X + (sx - 9) * k, Y - 50 * k); c.lineTo(X + sx * k, Y - 66 * k); c.lineTo(X + (sx + 9) * k, Y - 50 * k); c.fill(); } c.fillStyle = win; c.beginPath(); c.ellipse(X, Y - 10 * k, 8 * k, 10 * k, 0, Math.PI, 0); c.fill(); c.fillRect(X - 8 * k, Y - 10 * k, 16 * k, 10 * k); c.fillStyle = roof2; c.beginPath(); c.moveTo(X, Y - 60 * k); c.lineTo(X + 12 * k, Y - 56 * k + Math.sin(time * 3) * 1.5); c.lineTo(X, Y - 52 * k); c.fill(); c.strokeStyle = "#44403c"; c.lineWidth = 1; c.beginPath(); c.moveTo(X, Y - 34 * k); c.lineTo(X, Y - 60 * k); c.stroke(); }
    c.globalAlpha = 1;
    if (b.p < 1) { c.strokeStyle = "#a16207"; c.lineWidth = 1.5; c.strokeRect(X - 18 * k, Y - 24 * k, 36 * k, 24 * k); c.beginPath(); c.moveTo(X - 18 * k, Y); c.lineTo(X + 18 * k, Y - 24 * k); c.stroke(); c.fillStyle = "rgba(0,0,0,.5)"; c.fillRect(X - 16, Y + 4, 32, 4); c.fillStyle = "#86efac"; c.fillRect(X - 16, Y + 4, 32 * b.p, 4); }
  }
})();
