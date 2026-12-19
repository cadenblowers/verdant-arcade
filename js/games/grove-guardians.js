/* Grove Guardians — tower defense in the spirit of Kingdom Rush.
 * 8 stages on a world map. Build on stone pads: Archers, Mist Ferns (magic), Boulder Oaks (artillery)
 * and Bramble Dens (soldiers that block the road). 3 upgrade levels, then pick one of two final forms.
 * Move your hero, cast Seed Rain and Sapling Call, earn stars, buy Grove upgrades with them.
 * The simulation (GG._grove) is separate from drawing so it can be tested headlessly. */
(function () {
  const U = GG.util, TAU = Math.PI * 2;
  const W = 960, H = 600, SAVE = "va_grove2";
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------------- stages ---------------- */
  const STAGES = [
    { n: "Meadow Gate", theme: 0, waves: 6, gold: 260, pool: ["blob", "bug"], paths: [[[-30, 140], [220, 140], [300, 300], [520, 300], [600, 160], [800, 160], [860, 420], [990, 420]]] },
    { n: "Fern Hollow", theme: 0, waves: 7, gold: 280, pool: ["blob", "bug", "slug"], paths: [[[-30, 470], [180, 470], [260, 250], [480, 200], [560, 420], [760, 450], [820, 230], [990, 200]]] },
    { n: "Twin Creeks", theme: 1, waves: 8, gold: 320, pool: ["blob", "bug", "slug", "bat"], paths: [[[-30, 120], [260, 140], [420, 300], [640, 300], [760, 470], [990, 470]], [[470, -30], [460, 140], [420, 300], [640, 300], [760, 470], [990, 470]]] },
    { n: "Autumn Ridge", theme: 1, waves: 9, gold: 330, pool: ["blob", "bug", "slug", "bat", "shaman"], paths: [[[-30, 90], [860, 90], [880, 250], [100, 250], [80, 420], [860, 420], [880, 640]]] },
    { n: "Mire Crossing", theme: 2, waves: 9, gold: 500, pool: ["bug", "slug", "bat", "shaman", "blob"], dozer: 1, paths: [[[-30, 280], [200, 280], [300, 140], [520, 140], [620, 320], [990, 330]], [[-30, 520], [260, 520], [420, 440], [620, 320], [990, 330]]] },
    { n: "Frost Pass", theme: 3, waves: 9, gold: 520, pool: ["blob", "slug", "bat", "shaman", "bug"], dozer: 1, paths: [[[990, 90], [120, 90], [110, 510], [780, 510], [770, 290], [380, 290], [470, 400]]] },
    { n: "The Smog Works", theme: 2, waves: 10, gold: 580, pool: ["bug", "slug", "bat", "shaman", "blob"], dozer: 1, paths: [[[-30, 300], [300, 300], [520, 300], [700, 200], [990, 200]], [[300, -30], [300, 140], [520, 300], [700, 200], [990, 200]], [[300, 640], [310, 460], [520, 300], [700, 200], [990, 200]]] },
    { n: "The Black Heart", theme: 3, waves: 11, gold: 640, pool: ["bug", "slug", "bat", "shaman", "blob"], dozer: 1, boss: 1, paths: [[[-30, 520], [150, 520], [200, 120], [420, 110], [470, 480], [690, 490], [740, 130], [880, 130], [890, 380], [990, 380]]] }
  ];
  const THEMES = [
    { grass: ["#2f7a3b", "#1f5e2e"], road: ["#6b4a2b", "#8a6239"], tree: ["#166534", "#15803d"], deco: ["#fde047", "#f9a8d4", "#fff"] },
    { grass: ["#6b7a2f", "#4f5e1f"], road: ["#6b4a2b", "#9a6a39"], tree: ["#b45309", "#d97706"], deco: ["#f59e0b", "#ef4444", "#fde68a"] },
    { grass: ["#3f5a3a", "#2a3f2c"], road: ["#3f3a2b", "#5a5039"], tree: ["#365314", "#3f6212"], deco: ["#a3e635", "#a78bfa", "#d9f99d"] },
    { grass: ["#c7d6dc", "#93a6b0"], road: ["#7c6a58", "#a08b76"], tree: ["#14532d", "#166534"], deco: ["#fff", "#e0f2fe", "#bfdbfe"] }
  ];
  const ENEMIES = {
    blob: { n: "Smog Blob", hp: 42, sp: 36, armor: 0, mr: 0, gold: 5, lives: 1, melee: 4, r: 12 },
    bug: { n: "Litterbug", hp: 26, sp: 68, armor: 0, mr: 0, gold: 4, lives: 1, melee: 3, r: 10 },
    slug: { n: "Oil Slug", hp: 120, sp: 25, armor: 0.5, mr: 0, gold: 11, lives: 1, melee: 8, r: 15 },
    bat: { n: "Soot Bat", hp: 34, sp: 50, armor: 0, mr: 0, gold: 7, lives: 1, melee: 0, r: 11, fly: 1 },
    shaman: { n: "Smog Priest", hp: 85, sp: 30, armor: 0, mr: 0.5, gold: 13, lives: 1, melee: 5, r: 13, heal: 1 },
    dozer: { n: "Bulldozer", hp: 650, sp: 20, armor: 0.3, mr: 0, gold: 45, lives: 3, melee: 22, r: 22 },
    boss: { n: "Smog Colossus", hp: 9000, sp: 14, armor: 0.35, mr: 0.2, gold: 500, lives: 20, melee: 70, r: 36, boss: 1 }
  };
  /* towers: per level arrays [L1, L2, L3]; specs are level 4 */
  const TOWERS = {
    archer: { n: "Sprout Archers", icon: "🏹", cost: [70, 110, 160], range: [150, 160, 175], rate: [0.8, 0.7, 0.6], dmg: [[5, 8], [9, 13], [15, 21]], type: "phys", air: 1,
      spec: { storm: { n: "Thornstorm", icon: "🌵", cost: 320, range: 180, rate: 0.24, dmg: [13, 17], d: "Rapid thorns that never stop" }, pine: { n: "Elder Pine", icon: "🌲", cost: 350, range: 260, rate: 1.5, dmg: [70, 95], crit: 0.15, d: "Long-range sniper, critical hits" } } },
    mist: { n: "Mist Fern", icon: "❄️", cost: [100, 150, 210], range: [130, 140, 150], rate: [1.4, 1.3, 1.2], dmg: [[11, 18], [22, 34], [38, 58]], type: "magic", air: 1, slow: 0.3,
      spec: { lotus: { n: "Frost Lotus", icon: "🪷", cost: 380, range: 160, rate: 1.1, dmg: [48, 70], freeze: 1, d: "Bolts + freezing bursts" }, stormfern: { n: "Storm Fern", icon: "⚡", cost: 400, range: 165, rate: 1.6, dmg: [55, 75], chain: 4, d: "Lightning that chains 4 times" } } },
    oak: { n: "Boulder Oak", icon: "🪨", cost: [120, 180, 250], range: [140, 150, 160], rate: [2.8, 2.6, 2.4], dmg: [[15, 26], [28, 46], [48, 76]], type: "phys", aoe: 55, air: 0,
      spec: { mortar: { n: "Seed Mortar", icon: "💥", cost: 420, range: 175, rate: 3, dmg: [110, 150], aoe: 85, d: "Huge explosive seed shells" }, cluster: { n: "Pinecone Cluster", icon: "🌰", cost: 400, range: 165, rate: 2.5, dmg: [38, 50], aoe: 50, bombs: 4, d: "Four bombs per volley" } } },
    den: { n: "Bramble Den", icon: "🛡️", cost: [80, 120, 170], range: [120, 120, 130], hp: [60, 100, 150], dmg: [[2, 4], [4, 7], [8, 12]], armor: [0, 0.1, 0.2], n: 3, type: "phys",
      spec: { ent: { n: "Ent Wardens", icon: "🌳", cost: 360, range: 130, hp: 420, dmg: [18, 24], armor: 0.5, count: 3, d: "Giant tough treants" }, wolf: { n: "Wolf Pack", icon: "🐺", cost: 340, range: 150, hp: 170, dmg: [16, 22], armor: 0.1, count: 4, fast: 1, d: "Four fast, fierce wolves" } } }
  };
  TOWERS.den.n = "Bramble Den";
  const META = [
    ["archer", "🏹", "Sharp Thorns", "Archers +15% damage, +10 range", 2],
    ["mist", "❄️", "Deep Frost", "Mist towers +20% damage, stronger slow", 2],
    ["oak", "🪨", "Heavy Stones", "Artillery +20% blast size", 3],
    ["den", "🛡️", "Ironbark", "Soldiers +30% health", 2],
    ["rain", "🌧️", "Monsoon", "Seed Rain: +2 seeds, recharges 15% faster", 3],
    ["gold", "🪙", "Seed Fund", "+80 starting gold every stage", 2]
  ];

  /* ---------------- path helpers ---------------- */
  function mkPath(pts) {
    const segs = []; let total = 0;
    for (let i = 0; i < pts.length - 1; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], l = Math.hypot(x2 - x1, y2 - y1); segs.push({ x1, y1, x2, y2, l, s: total }); total += l; }
    return { pts, segs, total };
  }
  function posAt(p, s) {
    s = Math.max(0, Math.min(p.total, s));
    for (const g of p.segs) if (s <= g.s + g.l) { const f = (s - g.s) / g.l; return { x: g.x1 + (g.x2 - g.x1) * f, y: g.y1 + (g.y2 - g.y1) * f, a: Math.atan2(g.y2 - g.y1, g.x2 - g.x1) }; }
    const g = p.segs[p.segs.length - 1]; return { x: g.x2, y: g.y2, a: 0 };
  }
  function nearest(paths, x, y) {
    let best = null;
    paths.forEach((p, pi) => p.segs.forEach(g => { const dx = g.x2 - g.x1, dy = g.y2 - g.y1; let t = ((x - g.x1) * dx + (y - g.y1) * dy) / (g.l * g.l); t = Math.max(0, Math.min(1, t)); const px = g.x1 + dx * t, py = g.y1 + dy * t, d = Math.hypot(x - px, y - py); if (!best || d < best.d) best = { d, x: px, y: py, pi, s: g.s + g.l * t }; }));
    return best;
  }
  function makePads(paths, seed) {
    const r = GG.seeded(seed), pads = [];
    const ok = (x, y) => x > 40 && x < W - 40 && y > 70 && y < H - 40 && nearest(paths, x, y).d >= 50 && pads.every(p => Math.hypot(p.x - x, p.y - y) >= 80);
    paths.forEach(p => { for (let s = 60; s < p.total - 40; s += 64) { const q = posAt(p, s), nx = -Math.sin(q.a), ny = Math.cos(q.a); for (const side of (r() < 0.5 ? [1, -1] : [-1, 1])) { const x = q.x + nx * 64 * side, y = q.y + ny * 64 * side; if (ok(x, y)) { pads.push({ x, y }); break; } } } });
    // keep pads that are actually useful (near the road), cap the count
    return pads.slice(0, 16);
  }
  function makeWaves(si) {
    const st = STAGES[si], waves = [], r = GG.seeded(si * 31 + 7);
    for (let w = 0; w < st.waves; w++) {
      const groups = [], ng = 1 + Math.floor(w / 4) + (si >= 4 && w >= 6 ? 1 : 0);
      for (let g = 0; g < ng; g++) {
        const pool = st.pool.slice(0, Math.min(st.pool.length, 2 + Math.floor(w / 2)));
        const type = pool[Math.floor(r() * pool.length)];
        const n = Math.round(((type === "slug" || type === "shaman" ? 2 : 4) + w * 0.6 + si * 0.35) * (type === "bat" ? 0.6 : 1));
        const gap = { bug: 0.55, blob: 0.85, slug: 1.5, bat: 0.9, shaman: 1.8 }[type];
        groups.push({ type, n, gap, path: (g + w) % st.paths.length, at: g * 5 });
      }
      if (st.dozer && w % 3 === 2 && w >= 4) groups.push({ type: "dozer", n: 1 + Math.floor(w / 5), gap: 4, path: w % st.paths.length, at: 3 });
      if (st.boss && w === st.waves - 1) groups.push({ type: "boss", n: 1, gap: 1, path: 0, at: 8 });
      waves.push(groups);
    }
    return waves;
  }

  /* ---------------- simulation ---------------- */
  function newGame(si, meta) {
    const st = STAGES[si], paths = st.paths.map(mkPath);
    const G = { si, st, paths, pads: makePads(paths, si * 97 + 5).map(p => ({ ...p, tower: null })), waves: makeWaves(si), meta: meta || {},
      gold: st.gold + (meta && meta.gold ? 80 : 0), lives: 20, wave: 0, waveT: -1, spawnQ: [], enemies: [], soldiers: [], shots: [], fx: [], t: 0, eid: 0,
      hero: null, spells: [{ id: "rain", cd: 0, max: (meta && meta.rain ? 51 : 60) }, { id: "sap", cd: 0, max: 30 }], over: null, kills: 0 };
    const sp = nearest(paths, W * 0.55, H * 0.5);
    G.hero = { hero: 1, x: sp.x, y: sp.y, tx: sp.x, ty: sp.y, hp: 300, mhp: 300, lvl: 1, xp: 0, dmg: [14, 20], armor: 0.2, rate: 0.9, cd: 0, slamCd: 6, target: null, dead: false, respawn: 0, speed: 90, r: 14 };
    return G;
  }
  const hpScale = G => 1 + G.si * 0.09 + G.wave * 0.04;
  function startWave(G) {
    if (G.wave >= G.waves.length) return 0;
    let bonus = 0;
    if (G.waveT > 0) { bonus = Math.round(G.waveT * 2); G.gold += bonus; }
    const groups = G.waves[G.wave];
    groups.forEach(gr => { for (let i = 0; i < gr.n; i++) G.spawnQ.push({ t: G.t + gr.at + i * gr.gap, type: gr.type, path: gr.path }); });
    G.wave++; G.waveT = G.wave < G.waves.length ? 26 : -1; if (GG.sfx) GG.sfx("roar");
    return bonus;
  }
  function spawn(G, type, pi) {
    const d = ENEMIES[type], hp = d.hp * (d.boss ? 1 : hpScale(G));
    const e = { id: G.eid++, type, d, pi, s: 0, hp, mhp: hp, slow: 0, slowT: 0, frozen: 0, block: null, cd: 1, x: 0, y: 0, dead: false, healT: 3, flash: 0, off: rnd(-7, 7), sumT: 6 };
    const q = posAt(G.paths[pi], 0); e.x = q.x; e.y = q.y; G.enemies.push(e); return e;
  }
  function damage(G, e, amt, kind) {
    if (e.dead) return;
    const red = kind === "phys" ? e.d.armor : kind === "magic" ? e.d.mr : 0;
    const d = amt * (1 - red); e.hp -= d; e.flash = 0.08;
    if (e.hp <= 0) { if (GG.sfx) GG.sfx("pop", { gap: 70, pitch: 0.8 + Math.random() * 0.4 }); e.dead = true; G.gold += Math.round(e.d.gold * 1.35); G.kills++; G.fx.push({ k: "pop", x: e.x, y: e.y, t: 0, c: e.d.boss ? 2 : 1 }); heroXp(G, e.d.gold); }
  }
  function heroXp(G, n) { const h = G.hero; if (h.lvl >= 5) return; h.xp += n; const need = 40 + h.lvl * 50; if (h.xp >= need) { h.xp -= need; h.lvl++; h.mhp += 60; h.hp = h.mhp; h.dmg = [h.dmg[0] + 5, h.dmg[1] + 6]; G.fx.push({ k: "txt", x: h.x, y: h.y - 30, s: "Level up!", c: "#fde047", t: 0 }); } }
  const tstat = (tw, key) => { const T = TOWERS[tw.type]; if (tw.spec) { const s = T.spec[tw.spec]; return s[key] != null ? s[key] : Array.isArray(T[key]) ? T[key][2] : T[key]; } return Array.isArray(T[key]) ? T[key][tw.lvl - 1] : T[key]; };
  function towerDmg(G, tw) {
    const d = tstat(tw, "dmg"); let m = 1;
    if (tw.type === "archer" && G.meta.archer) m = 1.15; if (tw.type === "mist" && G.meta.mist) m = 1.2;
    return rnd(d[0], d[1]) * m;
  }
  function towerRange(G, tw) { return tstat(tw, "range") + (tw.type === "archer" && G.meta.archer ? 10 : 0); }
  function build(G, pad, type) {
    const c = TOWERS[type].cost[0]; if (pad.tower || G.gold < c) return false;
    if (GG.sfx) GG.sfx("build"); G.gold -= c; pad.tower = { type, lvl: 1, spec: null, cd: 0.4, spent: c, x: pad.x, y: pad.y, aim: 0, fireT: 0 };
    if (type === "den") setupDen(G, pad);
    G.fx.push({ k: "build", x: pad.x, y: pad.y, t: 0 });
    return true;
  }
  function upgradeCost(tw) { const T = TOWERS[tw.type]; if (tw.spec) return null; if (tw.lvl < 3) return T.cost[tw.lvl]; return null; }
  function upgrade(G, pad, spec) {
    const tw = pad.tower; if (!tw) return false;
    if (spec) { const s = TOWERS[tw.type].spec[spec]; if (tw.lvl !== 3 || tw.spec || G.gold < s.cost) return false; G.gold -= s.cost; tw.spent += s.cost; tw.spec = spec; }
    else { const c = upgradeCost(tw); if (c == null || G.gold < c) return false; G.gold -= c; tw.spent += c; tw.lvl++; }
    if (tw.type === "den") setupDen(G, pad, true);
    G.fx.push({ k: "build", x: pad.x, y: pad.y, t: 0 });
    return true;
  }
  function sell(G, pad) { const tw = pad.tower; if (!tw) return; G.gold += Math.round(tw.spent * 0.6); G.soldiers = G.soldiers.filter(s => s.owner !== tw); pad.tower = null; G.fx.push({ k: "build", x: pad.x, y: pad.y, t: 0 }); }
  function setupDen(G, pad, keep) {
    const tw = pad.tower, T = TOWERS.den, sp = tw.spec ? T.spec[tw.spec] : null;
    if (!tw.rally) { const n = nearest(G.paths, pad.x, pad.y); tw.rally = { x: n.x, y: n.y }; }
    const count = sp ? sp.count : 3, hp = (sp ? sp.hp : T.hp[tw.lvl - 1]) * (G.meta.den ? 1.3 : 1);
    const old = G.soldiers.filter(s => s.owner === tw);
    G.soldiers = G.soldiers.filter(s => s.owner !== tw);
    for (let i = 0; i < count; i++) {
      const a = i / count * TAU, o = old[i];
      G.soldiers.push({ owner: tw, kind: sp ? tw.spec : "sprout", x: o ? o.x : pad.x, y: o ? o.y : pad.y, rx: tw.rally.x + Math.cos(a) * 16, ry: tw.rally.y + Math.sin(a) * 12, hp, mhp: hp, dmg: sp ? sp.dmg : T.dmg[tw.lvl - 1], armor: sp ? sp.armor : T.armor[tw.lvl - 1], rate: sp && sp.fast ? 0.6 : 1, cd: 0, target: null, dead: false, respawn: 0, speed: sp && sp.fast ? 110 : 60, r: sp && tw.spec === "ent" ? 13 : 9 });
    }
  }
  function moveRally(G, pad, x, y) { const n = nearest(G.paths, x, y); if (Math.hypot(n.x - pad.x, n.y - pad.y) > towerRange(G, pad.tower) + 20) return false; pad.tower.rally = { x: n.x, y: n.y }; G.soldiers.filter(s => s.owner === pad.tower).forEach((s, i, a) => { const ang = i / a.length * TAU; s.rx = n.x + Math.cos(ang) * 16; s.ry = n.y + Math.sin(ang) * 12; }); return true; }
  function cast(G, i, x, y) {
    const sp = G.spells[i]; if (sp.cd > 0) return false;
    if (sp.id === "rain") { const n = 6 + (G.meta.rain ? 2 : 0); for (let k = 0; k < n; k++) G.shots.push({ k: "rain", x: x + rnd(-45, 45), y: y + rnd(-35, 35), t: -k * 0.12, dmg: 38 * (1 + G.si * 0.12), done: false }); }
    else { const n = nearest(G.paths, x, y); for (let k = 0; k < 3; k++) G.soldiers.push({ owner: null, kind: "sapling", temp: 20, x: n.x + rnd(-20, 20), y: n.y - 30, rx: n.x + (k - 1) * 16, ry: n.y + rnd(-6, 6), hp: 140, mhp: 140, dmg: [7, 11], armor: 0.1, rate: 1, cd: 0, target: null, dead: false, respawn: 0, speed: 70, r: 9 }); }
    sp.cd = sp.max; if (GG.sfx) GG.sfx(sp.id === "rain" ? "magic" : "build"); return true;
  }
  function moveHero(G, x, y) { const h = G.hero; if (h.dead) return; const n = nearest(G.paths, x, y); h.tx = n.d < 120 ? n.x : x; h.ty = n.d < 120 ? n.y : y; h.target = null; h.moving = true; }
  function inRange(e, x, y, r) { return (e.x - x) ** 2 + (e.y - y) ** 2 <= r * r; }

  function step(G, dt) {
    if (G.over) return;
    G.t += dt;
    if (G.waveT > 0) { G.waveT -= dt; if (G.waveT <= 0) startWave(G); }
    G.spells.forEach(s => s.cd = Math.max(0, s.cd - dt));
    // spawn queue
    G.spawnQ.sort((a, b) => a.t - b.t);
    while (G.spawnQ.length && G.spawnQ[0].t <= G.t) { const q = G.spawnQ.shift(); spawn(G, q.type, q.path); }
    // enemies
    for (const e of G.enemies) {
      if (e.dead) continue;
      e.flash -= dt; e.slowT -= dt; if (e.slowT <= 0) e.slow = 0; e.frozen -= dt;
      if (e.d.heal) { e.healT -= dt; if (e.healT <= 0) { e.healT = 3; G.enemies.forEach(o => { if (!o.dead && o !== e && inRange(o, e.x, e.y, 80)) o.hp = Math.min(o.mhp, o.hp + 16); }); G.fx.push({ k: "heal", x: e.x, y: e.y, t: 0 }); } }
      if (e.d.boss) { e.sumT -= dt; if (e.sumT <= 0) { e.sumT = 7; for (let k = 0; k < 4; k++) { const m = spawn(G, "blob", e.pi); m.s = Math.max(0, e.s - 20 - k * 14); } } }
      if (e.block && (e.block.dead || e.block.target !== e)) e.block = null;
      if (e.block) { e.cd -= dt; if (e.cd <= 0 && e.frozen <= 0) { e.cd = 1; hitUnit(G, e.block, e.d.melee * (e.d.boss ? 1 : 1)); if (e.d.boss) G.soldiers.forEach(s => { if (!s.dead && s !== e.block && inRange(s, e.x, e.y, 50)) hitUnit(G, s, e.d.melee * 0.5); }); } continue; }
      if (e.frozen > 0) continue;
      e.s += e.d.sp * (1 - e.slow) * dt;
      const p = G.paths[e.pi];
      if (e.s >= p.total) { e.dead = true; G.lives -= e.d.lives; G.fx.push({ k: "leak", t: 0 }); if (GG.sfx) GG.sfx("hurt"); if (G.lives <= 0) { G.lives = 0; G.over = "lose"; } continue; }
      const q = posAt(p, e.s); e.x = q.x - Math.sin(q.a) * e.off; e.y = q.y + Math.cos(q.a) * e.off; e.dir = Math.cos(q.a) >= 0 ? 1 : -1;
    }
    // soldiers + hero (melee units)
    const units = G.soldiers.concat(G.hero.dead ? [] : [G.hero]);
    for (const s of G.soldiers) if (s.dead && !s.temp) { s.respawn -= dt; if (s.respawn <= 0 && s.owner) { s.dead = false; s.hp = s.mhp; s.x = s.owner.x; s.y = s.owner.y; s.target = null; } }
    if (G.hero.dead) { G.hero.respawn -= dt; if (G.hero.respawn <= 0) { const h = G.hero; h.dead = false; h.hp = h.mhp; h.target = null; } }
    for (const s of units) {
      if (s.dead) continue;
      if (s.temp != null) { s.temp -= dt; if (s.temp <= 0) { s.dead = true; continue; } }
      if (s.target && (s.target.dead || s.target.d.fly)) s.target = null;
      if (s.hero && s.moving) { const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy); if (d > 3) { const m = Math.min(d, s.speed * dt); s.x += dx / d * m; s.y += dy / d * m; s.face = dx < 0 ? -1 : 1; continue; } s.moving = false; }
      const hx = s.hero ? s.tx : s.rx, hy = s.hero ? s.ty : s.ry, reach = s.hero ? 70 : 60;
      if (!s.target) {
        let best = null, bd = 1e9;
        for (const e of G.enemies) { if (e.dead || e.d.fly) continue; const d = Math.hypot(e.x - hx, e.y - hy); if (d < reach && (!e.block || e.block === s) && d < bd) { bd = d; best = e; } }
        if (!best) for (const e of G.enemies) { if (e.dead || e.d.fly) continue; const d = Math.hypot(e.x - hx, e.y - hy); if (d < reach * 0.8 && d < bd) { bd = d; best = e; } }
        s.target = best;
      }
      if (s.target) {
        const e = s.target, dx = e.x - (e.dir || 1) * 14 - s.x, dy = e.y - s.y, d = Math.hypot(dx, dy);
        if (d > 6) { const m = Math.min(d, s.speed * dt); s.x += dx / d * m; s.y += dy / d * m; s.face = dx < 0 ? -1 : 1; }
        if (d < 18) { if (!e.block) e.block = s; s.cd -= dt; if (s.cd <= 0) { s.cd = s.rate; damage(G, e, rnd(s.dmg[0], s.dmg[1]), "phys"); s.swing = 0.2; } }
        if (s.hero) { s.slamCd -= dt; if (s.slamCd <= 0 && d < 30) { s.slamCd = 12; G.fx.push({ k: "slam", x: s.x, y: s.y, t: 0 }); G.enemies.forEach(o => { if (!o.dead && !o.d.fly && inRange(o, s.x, s.y, 75)) { damage(G, o, 40 + s.lvl * 12, "phys"); o.frozen = Math.max(o.frozen, 1); } }); } }
      } else {
        const dx = hx - s.x, dy = hy - s.y, d = Math.hypot(dx, dy);
        if (d > 2) { const m = Math.min(d, s.speed * dt); s.x += dx / d * m; s.y += dy / d * m; s.face = dx < 0 ? -1 : 1; }
        if (s.hp < s.mhp) s.hp = Math.min(s.mhp, s.hp + (s.hero ? 12 : 5) * dt);
      }
      if (s.swing > 0) s.swing -= dt;
    }
    G.soldiers = G.soldiers.filter(s => !(s.dead && s.temp != null));
    // towers
    for (const pad of G.pads) {
      const tw = pad.tower; if (!tw || tw.type === "den") continue;
      tw.cd -= dt; tw.fireT -= dt; if (tw.cd > 0) continue;
      const R = towerRange(G, tw), air = TOWERS[tw.type].air;
      let tgt = null; for (const e of G.enemies) if (!e.dead && (air || !e.d.fly) && inRange(e, tw.x, tw.y, R) && (!tgt || e.s + (e.d.boss ? 0 : 0) > tgt.s)) tgt = e;
      if (!tgt) continue;
      tw.cd = tstat(tw, "rate"); tw.aim = Math.atan2(tgt.y - tw.y, tgt.x - tw.x); tw.fireT = 0.15;
      const dmg = towerDmg(G, tw);
      if (tw.type === "archer") {
        if (tw.spec === "pine") { const crit = Math.random() < 0.15; damage(G, tgt, dmg * (crit ? 3 : 1), "phys"); G.fx.push({ k: "beam", x1: tw.x, y1: tw.y - 34, x2: tgt.x, y2: tgt.y, t: 0, c: crit ? "#fde047" : "#d9f99d" }); if (crit) G.fx.push({ k: "txt", x: tgt.x, y: tgt.y - 20, s: "CRIT!", c: "#fde047", t: 0 }); }
        else { if (GG.sfx) GG.sfx("arrow", { gap: 60 }); } if (tw.spec !== "pine") G.shots.push({ k: "arrow", x: tw.x, y: tw.y - 30, tgt, dmg, sp: 560, kind: "phys", thorn: tw.spec === "storm" });
      } else if (tw.type === "mist") {
        if (tw.spec === "stormfern") { let cur = tgt; const used = new Set(), pts = [[tw.x, tw.y - 36]]; let d = dmg; for (let c = 0; c <= 4 && cur; c++) { used.add(cur); pts.push([cur.x, cur.y]); damage(G, cur, d, "magic"); d *= 0.85; let nx = null, nd = 110; for (const e of G.enemies) if (!e.dead && !used.has(e)) { const dd = Math.hypot(e.x - cur.x, e.y - cur.y); if (dd < nd) { nd = dd; nx = e; } } cur = nx; } G.fx.push({ k: "bolt", pts, t: 0 }); if (GG.sfx) GG.sfx("zap"); }
        else { if (GG.sfx) GG.sfx("magic", { gap: 90 }); G.shots.push({ k: "orb", x: tw.x, y: tw.y - 36, tgt, dmg, sp: 300, kind: "magic", slow: 0.3 + (G.meta.mist ? 0.15 : 0) }); if (tw.spec === "lotus") { tw.fz = (tw.fz || 0) + 1; if (tw.fz % 3 === 0) { G.fx.push({ k: "frost", x: tgt.x, y: tgt.y, t: 0 }); G.enemies.forEach(e => { if (!e.dead && inRange(e, tgt.x, tgt.y, 60)) { e.frozen = 1.3; damage(G, e, 30, "magic"); } }); } } }
      } else if (tw.type === "oak") {
        const aoe = tstat(tw, "aoe") * (G.meta.oak ? 1.2 : 1), bombs = tw.spec === "cluster" ? 4 : 1;
        for (let b = 0; b < bombs; b++) { const lead = tgt.d.sp * (1 - tgt.slow) * 1.0, q = posAt(G.paths[tgt.pi], tgt.s + (tgt.block || tgt.frozen > 0 ? 0 : lead)); G.shots.push({ k: "boulder", x0: tw.x, y0: tw.y - 30, x: tw.x, y: tw.y, tx: q.x + (bombs > 1 ? rnd(-40, 40) : 0), ty: q.y + (bombs > 1 ? rnd(-30, 30) : 0), t: -b * 0.12, dur: 1, dmg, aoe, kind: "phys", big: tw.spec === "mortar" }); }
      }
    }
    // shots
    for (const sh of G.shots) {
      if (sh.k === "arrow" || sh.k === "orb") {
        const e = sh.tgt; if (e.dead) { sh.done = true; continue; }
        const dx = e.x - sh.x, dy = e.y - 6 - sh.y, d = Math.hypot(dx, dy), m = sh.sp * dt;
        sh.a = Math.atan2(dy, dx);
        if (d <= m) { sh.done = true; damage(G, e, sh.dmg, sh.kind); if (sh.slow) { e.slow = Math.max(e.slow, sh.slow); e.slowT = 1.6; } } else { sh.x += dx / d * m; sh.y += dy / d * m; }
      } else if (sh.k === "boulder") {
        sh.t += dt; if (sh.t < 0) continue; const f = Math.min(1, sh.t / sh.dur);
        sh.x = sh.x0 + (sh.tx - sh.x0) * f; sh.y = sh.y0 + (sh.ty - sh.y0) * f - Math.sin(f * Math.PI) * 90;
        if (f >= 1) { sh.done = true; if (GG.sfx) GG.sfx("boom", { pitch: 1.4, gap: 80 }); G.fx.push({ k: "boom", x: sh.tx, y: sh.ty, t: 0, r: sh.aoe }); G.enemies.forEach(e => { if (!e.dead && !e.d.fly && inRange(e, sh.tx, sh.ty, sh.aoe)) damage(G, e, sh.dmg * (inRange(e, sh.tx, sh.ty, sh.aoe * 0.5) ? 1 : 0.6), "phys"); }); }
      } else if (sh.k === "rain") {
        sh.t += dt; if (sh.t >= 0.6 && !sh.done) { sh.done = true; G.fx.push({ k: "boom", x: sh.x, y: sh.y, t: 0, r: 55, green: 1 }); G.enemies.forEach(e => { if (!e.dead && inRange(e, sh.x, sh.y, 55)) damage(G, e, sh.dmg, "true"); }); }
      }
    }
    G.shots = G.shots.filter(s => !s.done);
    G.enemies = G.enemies.filter(e => !e.dead);
    G.fx.forEach(f => f.t += dt); G.fx = G.fx.filter(f => f.t < (f.k === "txt" ? 1 : 0.6));
    if (!G.over && G.wave >= G.waves.length && !G.spawnQ.length && !G.enemies.length) G.over = "win";
  }
  function hitUnit(G, u, dmg) { if (u.dead) return; u.hp -= dmg * (1 - (u.armor || 0)); u.hurt = 0.15; if (u.hp <= 0) { u.dead = true; u.target = null; if (u.hero) u.respawn = 15; else u.respawn = 10; } }
  const starsFor = G => G.over !== "win" ? 0 : G.lives >= 18 ? 3 : G.lives >= 10 ? 2 : 1;
  GG._grove = { newGame, step, build, upgrade, startWave, cast, moveHero, STAGES, TOWERS, starsFor, upgradeCost };

  /* ---------------- art ---------------- */
  function mapArt(si, G) {
    return GG.cache("gg2-map" + si, W, H, c => {
      const th = THEMES[STAGES[si].theme], r = GG.seeded(si * 13 + 1);
      const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, th.grass[0]); g.addColorStop(1, th.grass[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 2200; i++) { const x = r() * W, y = r() * H, h = 3 + r() * 6; c.strokeStyle = r() < 0.5 ? "rgba(255,255,255,.12)" : "rgba(0,0,0,.18)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 4, y - h); c.stroke(); }
      const road = (wid, col) => { c.strokeStyle = col; c.lineWidth = wid; c.lineJoin = "round"; c.lineCap = "round"; G.paths.forEach(p => { c.beginPath(); p.pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }); };
      road(50, "rgba(0,0,0,.25)"); road(44, th.road[0]); road(36, th.road[1]); road(14, "rgba(255,255,255,.08)");
      for (let i = 0; i < 700; i++) { const p = G.paths[Math.floor(r() * G.paths.length)], q = posAt(p, r() * p.total), x = q.x + (r() - 0.5) * 34, y = q.y + (r() - 0.5) * 34; if (nearest(G.paths, x, y).d > 17) continue; c.fillStyle = r() < 0.5 ? "rgba(0,0,0,.22)" : "rgba(255,255,255,.12)"; c.beginPath(); c.ellipse(x, y, 1 + r() * 2.5, 1 + r() * 1.6, r() * 3, 0, 7); c.fill(); }
      // trees & decoration away from road and pads
      const pads = G.pads;
      for (let i = 0; i < 420; i++) {
        const x = r() * W, y = r() * H; if (nearest(G.paths, x, y).d < 40 || pads.some(p => Math.hypot(p.x - x, p.y - y) < 44)) continue;
        const k = r();
        if (k < 0.3 && (x < 60 || x > W - 60 || y < 80 || y > H - 50 || r() < 0.35)) { GG.shadow(c, x + 4, y + 6, 15, 5, 0.3); c.fillStyle = "#3f2a1a"; c.fillRect(x - 2, y - 2, 4, 9); [[0, -10, 13, 0], [-7, -4, 9, 1], [7, -4, 9, 1], [0, -18, 9, 1]].forEach(([dx, dy, rr, ci]) => { c.fillStyle = th.tree[ci]; c.beginPath(); c.arc(x + dx, y + dy, rr, 0, 7); c.fill(); }); c.fillStyle = "rgba(255,255,255,.12)"; c.beginPath(); c.arc(x - 4, y - 16, 5, 0, 7); c.fill(); }
        else if (k < 0.45) { GG.shadow(c, x + 1, y + 3, 7, 2.5, 0.25); c.fillStyle = "#78716c"; c.beginPath(); c.ellipse(x, y, 7, 4.5, 0, 0, 7); c.fill(); c.fillStyle = "#a8a29e"; c.beginPath(); c.ellipse(x - 1.5, y - 1.5, 4, 2.4, 0, 0, 7); c.fill(); }
        else if (k < 0.75) { c.fillStyle = th.deco[Math.floor(r() * 3)]; for (let j = 0; j < 5; j++) { c.beginPath(); c.arc(x + Math.cos(j * 1.26) * 2.2, y + Math.sin(j * 1.26) * 2.2, 1.7, 0, 7); c.fill(); } }
      }
      // exit grove
      G.paths.forEach(p => { const e = p.pts[p.pts.length - 1], b = p.pts[p.pts.length - 2], x = Math.max(24, Math.min(W - 24, e[0])), y = Math.max(40, Math.min(H - 24, e[1])); GG.light(c, x, y, 70, "rgb(134,239,172)", 0.35); });
      const sun = c.createRadialGradient(140, -60, 20, 140, -60, 800); sun.addColorStop(0, "rgba(255,236,170,.16)"); sun.addColorStop(1, "rgba(255,236,170,0)"); c.fillStyle = sun; c.fillRect(0, 0, W, H);
    });
  }
  const ECOL = { blob: ["#a8a2b8", "#4b4458"], bug: ["#a3e635", "#3f6212"], slug: ["#3f3f46", "#09090b"], bat: ["#475569", "#1e293b"], shaman: ["#7c3aed", "#3b0764"], dozer: ["#eab308", "#713f12"], boss: ["#57534e", "#1c1917"] };
  function enemySprite(type, white) {
    const d = ENEMIES[type], r = d.r, S = Math.ceil(r * 3.4);
    return GG.cache(`gg2-e-${type}${white ? "w" : ""}`, S, S, c => {
      c.translate(S / 2, S / 2); const [a, b] = ECOL[type];
      const body = () => { const g = c.createRadialGradient(-r * 0.3, -r * 0.4, 1, 0, 0, r * 1.2); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
      if (type === "bat") { c.fillStyle = "#64748b"; [[-1], [1]].forEach(([s]) => { c.beginPath(); c.moveTo(s * r * 0.3, 0); c.lineTo(s * r * 1.6, -r * 0.8); c.lineTo(s * r * 1.2, 0); c.lineTo(s * r * 1.5, r * 0.4); c.closePath(); c.fill(); }); c.fillStyle = body(); c.beginPath(); c.ellipse(0, 0, r * 0.7, r * 0.8, 0, 0, 7); c.fill(); }
      else if (type === "bug") { c.fillStyle = body(); c.beginPath(); c.ellipse(0, 0, r * 1.1, r * 0.8, 0, 0, 7); c.fill(); c.strokeStyle = "#1a2e05"; c.lineWidth = 1.5; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * r * 0.5, r * 0.5); c.lineTo(i * r * 0.7, r * 1.1); c.stroke(); } c.fillStyle = "#e2e8f0"; c.fillRect(-r * 0.5, -r * 0.9, r * 0.9, r * 0.5); }
      else if (type === "slug") { c.fillStyle = body(); c.beginPath(); c.ellipse(0, r * 0.2, r * 1.15, r * 0.7, 0, 0, 7); c.fill(); c.globalAlpha = 0.35; c.fillStyle = "#a855f7"; c.beginPath(); c.ellipse(-r * 0.2, -r * 0.1, r * 0.6, r * 0.15, 0, 0, 7); c.fill(); c.globalAlpha = 1; c.fillStyle = "#71717a"; c.fillRect(-r * 0.8, -r * 0.5, r * 1.6, r * 0.25); }
      else if (type === "shaman") { c.fillStyle = body(); c.beginPath(); c.moveTo(-r, r); c.lineTo(0, -r * 1.2); c.lineTo(r, r); c.closePath(); c.fill(); c.strokeStyle = "#a3e635"; c.lineWidth = 2; c.beginPath(); c.moveTo(r * 0.9, r); c.lineTo(r * 1.1, -r); c.stroke(); c.fillStyle = "#bef264"; c.beginPath(); c.arc(r * 1.1, -r, 3.5, 0, 7); c.fill(); }
      else if (type === "dozer") { c.fillStyle = "#1c1917"; U.rr(c, -r, r * 0.3, r * 2, r * 0.6, 5); c.fill(); c.fillStyle = body(); U.rr(c, -r * 0.8, -r * 0.6, r * 1.4, r * 0.95, 4); c.fill(); c.fillStyle = "#ca8a04"; U.rr(c, -r * 0.6, -r * 1.1, r * 0.7, r * 0.55, 3); c.fill(); c.fillStyle = "#7dd3fc"; c.fillRect(-r * 0.5, -r, r * 0.5, r * 0.3); c.fillStyle = "#a16207"; c.fillRect(r * 0.6, -r * 0.4, r * 0.45, r * 0.9); }
      else if (type === "boss") { for (let i = 0; i < 7; i++) { const t = i / 7 * TAU; c.fillStyle = i % 2 ? "#3b3346" : "#2a2433"; c.beginPath(); c.arc(Math.cos(t) * r * 0.6, Math.sin(t) * r * 0.5, r * 0.5, 0, 7); c.fill(); } c.fillStyle = body(); c.beginPath(); c.arc(0, 0, r * 0.7, 0, 7); c.fill(); c.fillStyle = "#facc15"; c.beginPath(); c.moveTo(-r * 0.4, -r * 0.6); c.lineTo(-r * 0.4, -r); c.lineTo(-r * 0.15, -r * 0.8); c.lineTo(0, -r * 1.1); c.lineTo(r * 0.15, -r * 0.8); c.lineTo(r * 0.4, -r); c.lineTo(r * 0.4, -r * 0.6); c.fill(); }
      else { c.fillStyle = body(); c.beginPath(); c.moveTo(-r, r * 0.6); c.quadraticCurveTo(-r * 1.1, -r, 0, -r); c.quadraticCurveTo(r * 1.1, -r, r, r * 0.6); c.quadraticCurveTo(0, r * 0.9, -r, r * 0.6); c.fill(); }
      if (type !== "dozer") { const er = r * (type === "boss" ? 0.6 : 0.8); c.fillStyle = "#fff"; c.beginPath(); c.ellipse(-er * 0.35, -er * 0.15, er * 0.2, er * 0.24, 0, 0, 7); c.ellipse(er * 0.35, -er * 0.15, er * 0.2, er * 0.24, 0, 0, 7); c.fill(); c.fillStyle = type === "boss" ? "#ef4444" : "#f87171"; c.beginPath(); c.arc(-er * 0.3, -er * 0.1, er * 0.1, 0, 7); c.arc(er * 0.3, -er * 0.1, er * 0.1, 0, 7); c.fill(); }
      if (white) { c.globalCompositeOperation = "source-in"; c.fillStyle = "#fff"; c.fillRect(-S, -S, 2 * S, 2 * S); }
    });
  }
  function drawTower(c, tw, t, sel) {
    const x = tw.x, y = tw.y, L = tw.spec ? 4 : tw.lvl, s = 0.85 + L * 0.07;
    GG.shadow(c, x, y + 8, 24 * s, 8 * s, 0.35);
    c.save(); c.translate(x, y); c.scale(s, s);
    if (tw.type === "archer") {
      c.fillStyle = "#6b4423"; c.fillRect(-14, -20, 5, 28); c.fillRect(9, -20, 5, 28);
      c.fillStyle = "#8b5a2b"; U.rr(c, -18, -26, 36, 10, 3); c.fill();
      const roof = tw.spec === "pine" ? "#14532d" : tw.spec === "storm" ? "#65a30d" : "#16a34a";
      if (tw.spec === "pine") { c.fillStyle = roof; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-20 + i * 3, -26 - i * 12); c.lineTo(0, -52 - i * 12); c.lineTo(20 - i * 3, -26 - i * 12); c.fill(); } }
      else { c.fillStyle = roof; c.beginPath(); c.moveTo(-22, -40); c.lineTo(0, -58 - L * 2); c.lineTo(22, -40); c.closePath(); c.fill(); c.fillStyle = "rgba(255,255,255,.15)"; c.beginPath(); c.moveTo(-22, -40); c.lineTo(0, -58 - L * 2); c.lineTo(-6, -40); c.fill(); }
      c.fillStyle = "#fcd34d"; c.beginPath(); c.arc(Math.cos(tw.aim) * 4, -32, 5, 0, 7); c.fill();
      c.strokeStyle = "#7c2d12"; c.lineWidth = 2; c.beginPath(); c.arc(Math.cos(tw.aim) * 9, -31 + Math.sin(tw.aim) * 3, 6, tw.aim - 1.3, tw.aim + 1.3); c.stroke();
      if (tw.spec === "storm") { c.fillStyle = "#4d7c0f"; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t; c.beginPath(); c.arc(Math.cos(a) * 18, -10 + Math.sin(a) * 4, 2.5, 0, 7); c.fill(); } }
    } else if (tw.type === "mist") {
      c.fillStyle = "#475569"; c.beginPath(); c.moveTo(-16, 6); c.lineTo(-11, -20); c.lineTo(11, -20); c.lineTo(16, 6); c.closePath(); c.fill();
      c.fillStyle = "#64748b"; c.fillRect(-14, -22, 28, 5);
      const col = tw.spec === "stormfern" ? ["#fde047", "rgb(253,224,71)"] : tw.spec === "lotus" ? ["#f9a8d4", "rgb(249,168,212)"] : ["#67e8f9", "rgb(103,232,249)"];
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.45; c.strokeStyle = "#0e7490"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -22); c.quadraticCurveTo(Math.cos(a) * 18, -30 + Math.sin(a) * 10, Math.cos(a) * 20, -30 + Math.sin(a) * 22); c.stroke(); }
      GG.light(c, 0, -46, 30 + Math.sin(t * 4) * 3, col[1], 0.5);
      c.fillStyle = col[0]; c.beginPath(); c.arc(0, -46 + Math.sin(t * 3) * 2, 6 + L, 0, 7); c.fill();
    } else if (tw.type === "oak") {
      c.fillStyle = "#57534e"; U.rr(c, -18, -12, 36, 20, 4); c.fill();
      c.fillStyle = "#4a3220"; c.fillRect(-5, -34, 10, 24);
      const can = tw.spec === "mortar" ? "#292524" : tw.spec === "cluster" ? "#854d0e" : "#3f2a1a";
      c.save(); c.translate(0, -20); c.rotate(-0.6 + (tw.fireT > 0 ? 0.5 : 0)); c.fillStyle = can; U.rr(c, -4, -26, 8 + (tw.spec === "mortar" ? 6 : 0), 26, 3); c.fill(); c.restore();
      [[-12, -40, 13], [10, -42, 12], [0, -52, 13]].forEach(([dx, dy, r], i) => { c.fillStyle = i === 2 ? "#15803d" : "#166534"; c.beginPath(); c.arc(dx, dy - L * 2, r, 0, 7); c.fill(); });
      c.fillStyle = "#a8a29e"; c.beginPath(); c.arc(-10, -4, 4, 0, 7); c.arc(10, -4, 4, 0, 7); c.fill();
    } else {
      c.fillStyle = "#713f12"; c.beginPath(); c.ellipse(0, -8, 22, 16, 0, Math.PI, 0); c.fill(); c.fillRect(-22, -8, 44, 14);
      c.fillStyle = "#1c1917"; c.beginPath(); c.ellipse(0, 2, 8, 11, 0, Math.PI, 0); c.fill(); c.fillRect(-8, 2, 16, 4);
      c.strokeStyle = tw.spec === "wolf" ? "#78716c" : "#3f6212"; c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-18 + i * 9, -22, 6, Math.PI, 0); c.stroke(); }
      c.fillStyle = tw.spec === "ent" ? "#15803d" : tw.spec === "wolf" ? "#a8a29e" : "#4ade80"; c.fillRect(14, -40, 3, 28); c.beginPath(); c.moveTo(17, -40); c.lineTo(30, -35); c.lineTo(17, -30); c.fill();
    }
    c.restore();
    if (L > 1 && L < 4) for (let i = 0; i < L; i++) { c.fillStyle = "#fde047"; c.beginPath(); c.arc(x - 6 + i * 6, y + 14, 2.2, 0, 7); c.fill(); }
    if (tw.spec) { c.font = "11px serif"; c.textAlign = "center"; c.fillText("★", x, y + 16); }
  }
  function drawUnit(c, u, t) {
    if (u.dead) return;
    const bob = Math.sin(t * 10 + u.x) * 1.2, k = u.kind;
    GG.shadow(c, u.x, u.y + u.r * 0.8, u.r * 0.9, u.r * 0.35, 0.3);
    c.save(); c.translate(u.x, u.y + bob); if ((u.face || 1) < 0) c.scale(-1, 1);
    if (u.hero) {
      c.fillStyle = "#14532d"; c.beginPath(); c.moveTo(-10, 10); c.lineTo(-7, -10); c.lineTo(7, -10); c.lineTo(10, 10); c.fill();
      c.fillStyle = "#fcd34d"; c.beginPath(); c.arc(0, -15, 7, 0, 7); c.fill(); c.fillStyle = "#166534"; c.beginPath(); c.arc(0, -18, 8, Math.PI, 0); c.fill();
      c.fillStyle = "#4ade80"; c.beginPath(); c.ellipse(5, -24, 6, 3, -0.6, 0, 7); c.fill();
      c.strokeStyle = "#78350f"; c.lineWidth = 3; c.save(); c.rotate(u.swing > 0 ? -0.8 : 0.1); c.beginPath(); c.moveTo(10, 8); c.lineTo(12, -26); c.stroke(); c.restore();
      GG.light(c, 12, -27, 14, "rgb(134,239,172)", 0.6);
    } else if (k === "wolf") {
      c.fillStyle = u.hurt > 0 ? "#fff" : "#78716c"; c.beginPath(); c.ellipse(0, 0, 11, 6, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(9, -4, 6, 5, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(7, -8); c.lineTo(9, -13); c.lineTo(11, -8); c.fill(); c.fillStyle = "#fde047"; c.fillRect(11, -6, 2, 2);
    } else {
      const big = k === "ent" ? 1.5 : 1;
      c.scale(big, big);
      c.fillStyle = u.hurt > 0 ? "#fff" : k === "sapling" ? "#a3e635" : k === "ent" ? "#4a3220" : "#22c55e"; c.beginPath(); c.ellipse(0, -2, 6, 8, 0, 0, 7); c.fill();
      c.fillStyle = k === "ent" ? "#15803d" : "#166534"; c.beginPath(); c.arc(0, -11, 6, 0, 7); c.fill();
      c.fillStyle = "#111"; c.fillRect(1, -4, 1.6, 1.6); c.fillRect(3.5, -4, 1.6, 1.6);
      c.strokeStyle = "#d4d4d8"; c.lineWidth = 2; c.save(); c.rotate(u.swing > 0 ? -1 : 0); c.beginPath(); c.moveTo(5, 0); c.lineTo(13, -8); c.stroke(); c.restore();
    }
    c.restore();
    if (u.hp < u.mhp) { c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(u.x - 10, u.y - (u.hero ? 36 : 22), 20, 3); c.fillStyle = "#4ade80"; c.fillRect(u.x - 10, u.y - (u.hero ? 36 : 22), 20 * Math.max(0, u.hp / u.mhp), 3); }
    if (u.hurt > 0) u.hurt -= 0.016;
  }

  GG.registerGame({
    id: "grove-guardians", title: "Grove Guardians", category: "Strategy", tags: ["tower defense", "strategy", "towers", "hero", "kingdom rush"],
    desc: "Tower defense across 8 stages. Build and upgrade four tower families, pick their final forms, command your hero and cast spells to hold back the smog.",
    w: W, h: H, pad: "cursor", ownEsc: true, featured: true,
    howto: {
      goal: "Smog creatures march along the road toward the glowing grove. Build towers on the stone pads to stop them. Each one that gets through costs lives. Clear every wave to win the stage: the more lives you keep, the more stars you earn. Spend stars on permanent Grove upgrades.",
      touch: ["Tap a stone pad to build: 🏹 Archers, ❄️ Mist Fern (magic, slows), 🪨 Boulder Oak (splash), 🛡️ Bramble Den (soldiers block the road)", "Tap a tower to upgrade or sell it. At level 3, choose one of two final forms", "Tap your hero (or the hero icon), then tap the road to move him", "Tap a spell, then tap the map to cast it", "Tap the glowing skull at the road's start to call the next wave early for bonus gold"],
      keys: ["Mouse: same as touch", "Space: next wave · H: select hero · 1 / 2: spells · F: fast-forward · Esc: cancel/pause"],
      pad: ["Stick moves the cursor, A taps", "RB: next wave · X / Y: spells · B: cancel · LB: fast-forward · Start: pause"],
      tips: ["Armored slugs and bulldozers shrug off arrows and boulders. Use Mist Ferns (magic)", "Soot bats fly over soldiers and boulders. Only archers and mist towers hit them", "Put a Bramble Den where several towers can hit the enemies it holds"]
    },
    thumb(ctx, w, h, t) {
      const G = thumbG || (thumbG = (() => { const g = newGame(0, {}); [1, 3, 5, 7].forEach((i, k) => g.pads[i] && (g.pads[i].tower = { type: ["archer", "mist", "oak", "den"][k], lvl: 2 + (k % 2), spec: null, x: g.pads[i].x, y: g.pads[i].y, aim: 0, fireT: 0 })); return g; })());
      const s = Math.max(w / W, h / H); ctx.save(); ctx.translate((w - W * s) / 2, (h - H * s) / 2); ctx.scale(s, s);
      ctx.drawImage(mapArt(0, G), 0, 0, W, H);
      G.pads.forEach(p => { if (p.tower) { p.tower.aim = t; drawTower(ctx, p.tower, t); } });
      const p = G.paths[0]; for (let i = 0; i < 7; i++) { const q = posAt(p, ((t * 40 + i * 70) % p.total)); const sp = enemySprite(i % 3 ? "blob" : "bug"); ctx.drawImage(sp, q.x - sp.width / 4, q.y - sp.height / 4, sp.width / 2, sp.height / 2); }
      ctx.restore();
    },
    create(canvas, ctx, api) {
      const keys = api.keys, sfx = GG.FX();
      const save = (() => { try { return Object.assign({ stars: {}, meta: {} }, JSON.parse(localStorage.getItem(SAVE) || "{}")); } catch (e) { return { stars: {}, meta: {} }; } })();
      const store = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (e) {} };
      const starsEarned = () => Object.values(save.stars).reduce((a, b) => a + b, 0);
      const starsSpent = () => META.reduce((a, m) => a + (save.meta[m[0]] ? m[4] : 0), 0);
      let scene = "map", G = null, menu = null, sel = null, armed = -1, ui = [], prev = {}, paused = false, speed = 1, focus = 0, overT = 0, msg = null, hover = null, mapFocus = 0;
      const pressed = (...k) => k.some(x => api.taps.has(x) || (keys[x] && !prev[x]));
      function start(si) { G = newGame(si, save.meta); scene = "play"; menu = null; sel = null; armed = -1; paused = false; speed = 1; overT = 0; msg = { s: STAGES[si].n, t: 2.5 }; }

      /* ---------- UI helpers ---------- */
      const btn = (x, y, w, h, act, o = {}) => ui.push(Object.assign({ x, y, w, h, act }, o));
      const inB = (b, p) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
      const focused = () => ui.filter(b => !b.nf).length - 1 === focus;
      function button(x, y, w, h, label, act, o = {}) { btn(x, y, w, h, act, o); const s = !o.nf && focused(); ctx.fillStyle = o.dis ? "rgba(0,0,0,.35)" : o.primary ? (s ? "#86efac" : "#4ade80") : s ? "rgba(255,255,255,.3)" : "rgba(0,0,0,.55)"; U.rr(ctx, x, y, w, h, 12); ctx.fill(); if (s) { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; ctx.stroke(); } U.text(ctx, label, x + w / 2, y + h / 2 + 1, o.size || 16, o.dis ? "#9ca3af" : o.primary ? "#052e16" : "#fff", "center", 800); }
      function circleBtn(x, y, r, icon, sub, act, ok, o = {}) {
        btn(x - r, y - r, r * 2, r * 2, act, Object.assign({ nf: 1 }, o));
        const hov = hover && Math.hypot(hover.x - x, hover.y - y) < r;
        ctx.fillStyle = ok ? (hov ? "#166534" : "#0f2a1a") : "#27272a"; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
        ctx.strokeStyle = ok ? (hov ? "#fde047" : "#4ade80") : "#52525b"; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.globalAlpha = ok ? 1 : 0.45; ctx.font = `${r * 0.95}px serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(icon, x, y + 1); ctx.globalAlpha = 1;
        if (sub) { ctx.font = "800 11px 'Space Grotesk', system-ui"; const tw = ctx.measureText(sub).width + 10; ctx.fillStyle = "rgba(0,0,0,.8)"; U.rr(ctx, x - tw / 2, y + r - 4, tw, 15, 6); ctx.fill(); U.text(ctx, sub, x, y + r + 3.5, 11, ok ? "#fde047" : "#9ca3af", "center", 800); }
      }

      /* ---------- input ---------- */
      function tapPlay(p) {
        if (G.over) return;
        if (armed >= 0) { if (p.y > 44 && !(p.x < 170 && p.y > H - 70)) { if (GG._grove.cast(G, armed, p.x, p.y)) msg = null; armed = -1; } return; }
        if (sel === "hero") { GG._grove.moveHero(G, p.x, p.y); sel = null; G.fx.push({ k: "ping", x: p.x, y: p.y, t: 0 }); return; }
        if (menu && menu.rally) { if (!GG._grove._moveRally || !moveRallyF(menu.pad, p.x, p.y)) msg = { s: "Too far from the den", t: 1.5 }; menu = null; return; }
        const h = G.hero; if (!h.dead && Math.hypot(p.x - h.x, p.y - h.y + 10) < 24) { sel = "hero"; menu = null; return; }
        const pad = G.pads.find(pd => Math.hypot(pd.x - p.x, pd.y - p.y) < 28);
        if (pad) { menu = menu && menu.pad === pad ? null : { pad }; return; }
        // tap the incoming-wave skull
        if (G.waveT > 0 || G.wave === 0) { for (const sk of skulls()) if (Math.hypot(sk.x - p.x, sk.y - p.y) < 26) { callWave(); return; } }
        menu = null; sel = null;
      }
      const moveRallyF = (pad, x, y) => moveRallyImpl(G, pad, x, y);
      function callWave() { if (G.wave >= G.waves.length) return; const b = GG._grove.startWave(G); if (b) msg = { s: `Early call! +${b} gold`, t: 1.6 }; }
      const offPtr = GG.pointer(canvas, api, {
        down(p, e) { const b = [...ui].reverse().find(b => inB(b, p)); if (b) { b.act(); return; } if (scene === "play" && !paused) tapPlay(p); },
        move(p, e) { hover = p; if (e.pointerType === "mouse") { const i = ui.filter(b => !b.nf).findIndex(b => inB(b, p)); if (i >= 0) focus = i; } }
      });
      function navKeys() { const s = ui.filter(b => !b.nf); if (!s.length) return; if (pressed("arrowdown", "arrowright", "s", "d", "tab")) focus = (focus + 1) % s.length; if (pressed("arrowup", "arrowleft", "w", "a")) focus = (focus - 1 + s.length) % s.length; focus = Math.min(focus, s.length - 1); if (pressed(" ", "enter")) s[focus].act(); }
      function skulls() { return G.st.paths.map(pts => { let [x, y] = pts[0]; const [x2, y2] = pts[1]; const a = Math.atan2(y2 - y, x2 - x); x = Math.max(28, Math.min(W - 28, x + Math.cos(a) * 40)); y = Math.max(70, Math.min(H - 28, y + Math.sin(a) * 40)); return { x, y }; }); }

      /* ---------- scenes ---------- */
      function drawPlay(t, dt) {
        ctx.drawImage(mapArt(G.si, G), 0, 0, W, H);
        sfx.begin(ctx, dt);
        // pads
        G.pads.forEach(pd => { if (pd.tower) return; const hl = menu && menu.pad === pd; ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(pd.x, pd.y + 3, 24, 13, 0, 0, 7); ctx.fill(); ctx.fillStyle = hl ? "#a8a29e" : "#78716c"; ctx.beginPath(); ctx.ellipse(pd.x, pd.y, 22, 12, 0, 0, 7); ctx.fill(); ctx.fillStyle = hl ? "#d6d3d1" : "#a8a29e"; ctx.beginPath(); ctx.ellipse(pd.x, pd.y - 2, 17, 8, 0, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(77,124,15,.6)"; ctx.font = "10px serif"; ctx.textAlign = "center"; ctx.fillText("🌱", pd.x, pd.y - 2); });
        // range preview
        if (menu && menu.pad.tower) { const tw = menu.pad.tower, R = TOWERS[tw.type].range ? (tw.spec ? TOWERS[tw.type].spec[tw.spec].range : TOWERS[tw.type].range[tw.lvl - 1]) : 0; ctx.fillStyle = "rgba(253,224,71,.08)"; ctx.strokeStyle = "rgba(253,224,71,.5)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(tw.x, tw.y, R, 0, 7); ctx.fill(); ctx.stroke(); }
        // wave skulls
        if ((G.waveT > 0 || G.wave === 0) && G.wave < G.waves.length) skulls().forEach(sk => { const pul = 1 + Math.sin(t * 5) * 0.08; GG.light(ctx, sk.x, sk.y, 38, "rgb(248,113,113)", 0.35); ctx.fillStyle = "#1c1917"; ctx.beginPath(); ctx.arc(sk.x, sk.y, 20 * pul, 0, 7); ctx.fill(); ctx.strokeStyle = "#f87171"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sk.x, sk.y, 20 * pul, -Math.PI / 2, -Math.PI / 2 + TAU * (G.wave === 0 ? 1 : 1 - G.waveT / 26)); ctx.stroke(); ctx.font = "18px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("💀", sk.x, sk.y + 1); });
        // sort drawables by y
        const ds = [];
        G.pads.forEach(pd => pd.tower && ds.push([pd.y + 6, () => drawTower(ctx, pd.tower, t)]));
        G.enemies.forEach(e => ds.push([e.y + (e.d.fly ? 40 : 0), () => {
          const sp = enemySprite(e.type, e.flash > 0), fy = e.d.fly ? -22 + Math.sin(t * 6 + e.id) * 3 : Math.sin(t * 8 + e.id) * 1.2, sw = sp.width / 2, sh = sp.height / 2;
          GG.shadow(ctx, e.x, e.y + e.d.r * 0.8, e.d.r * 0.9, e.d.r * 0.3, e.d.fly ? 0.18 : 0.3);
          ctx.save(); ctx.translate(e.x, e.y + fy); if (e.dir < 0) ctx.scale(-1, 1); ctx.drawImage(sp, -sw / 2, -sh / 2, sw, sh); ctx.restore();
          if (e.frozen > 0) { ctx.fillStyle = "rgba(186,230,253,.55)"; ctx.beginPath(); ctx.arc(e.x, e.y + fy, e.d.r * 1.2, 0, 7); ctx.fill(); }
          else if (e.slow > 0) { ctx.strokeStyle = "rgba(103,232,249,.7)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y + fy + e.d.r * 0.6, e.d.r, 0, Math.PI); ctx.stroke(); }
          if (e.hp < e.mhp) { const bw = e.d.boss ? 60 : 22; ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(e.x - bw / 2, e.y + fy - e.d.r - 8, bw, 3.5); ctx.fillStyle = e.d.boss ? "#ef4444" : "#f87171"; ctx.fillRect(e.x - bw / 2, e.y + fy - e.d.r - 8, bw * Math.max(0, e.hp / e.mhp), 3.5); }
        }]));
        G.soldiers.forEach(s => ds.push([s.y, () => drawUnit(ctx, s, t)]));
        const h = G.hero; ds.push([h.y, () => { if (sel === "hero") { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(h.x, h.y + 10, 18, 7, 0, 0, 7); ctx.stroke(); } drawUnit(ctx, h, t); }]);
        ds.sort((a, b) => a[0] - b[0]).forEach(d => d[1]());
        // shots
        for (const s of G.shots) {
          if (s.k === "arrow") { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a || 0); ctx.strokeStyle = s.thorn ? "#4d7c0f" : "#78350f"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(6, 0); ctx.stroke(); ctx.fillStyle = "#e5e7eb"; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(5, -2.5); ctx.lineTo(5, 2.5); ctx.fill(); ctx.restore(); }
          else if (s.k === "orb") { GG.light(ctx, s.x, s.y, 14, "rgb(103,232,249)", 0.7); ctx.fillStyle = "#ecfeff"; ctx.beginPath(); ctx.arc(s.x, s.y, 3.5, 0, 7); ctx.fill(); }
          else if (s.k === "boulder" && s.t >= 0) { ctx.fillStyle = s.big ? "#3f3f46" : "#78716c"; ctx.beginPath(); ctx.arc(s.x, s.y, s.big ? 8 : 6, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.3)"; ctx.beginPath(); ctx.arc(s.x - 2, s.y - 2, 2, 0, 7); ctx.fill(); }
          else if (s.k === "rain" && s.t >= 0) { const f = Math.min(1, s.t / 0.6); ctx.strokeStyle = "rgba(163,230,53,.6)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(s.x, s.y, 55 * (1 - f * 0.3), 0, 7); ctx.stroke(); ctx.fillStyle = "#a3e635"; ctx.beginPath(); ctx.arc(s.x, s.y - (1 - f) * 260, 6, 0, 7); ctx.fill(); }
        }
        // effects
        for (const f of G.fx) {
          const k = f.t / 0.6;
          if (f.k === "boom") { ctx.fillStyle = f.green ? `rgba(163,230,53,${0.5 * (1 - k)})` : `rgba(251,191,36,${0.55 * (1 - k)})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.4 + k * 0.6), 0, 7); ctx.fill(); }
          else if (f.k === "pop") { ctx.fillStyle = `rgba(168,162,184,${1 - k})`; for (let i = 0; i < 6; i++) { const a = i * 1.05; ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * k * 20 * f.c, f.y + Math.sin(a) * k * 14 * f.c, 3 * (1 - k) * f.c, 0, 7); ctx.fill(); } if (f.t < 0.05) sfx.text(f.x, f.y - 14, "+", "#fde047", 12); }
          else if (f.k === "beam") { ctx.strokeStyle = f.c; ctx.globalAlpha = 1 - k; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke(); ctx.globalAlpha = 1; }
          else if (f.k === "bolt") { ctx.strokeStyle = `rgba(254,240,138,${1 - k})`; ctx.lineWidth = 2.5; ctx.beginPath(); f.pts.forEach(([x, y], i) => i ? ctx.lineTo(x + rnd(-5, 5), y + rnd(-5, 5)) : ctx.moveTo(x, y)); ctx.stroke(); }
          else if (f.k === "frost") { ctx.fillStyle = `rgba(186,230,253,${0.5 * (1 - k)})`; ctx.beginPath(); ctx.arc(f.x, f.y, 60 * (0.5 + k * 0.5), 0, 7); ctx.fill(); }
          else if (f.k === "slam") { ctx.strokeStyle = `rgba(253,224,71,${1 - k})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(f.x, f.y + 6, 75 * k, 40 * k, 0, 0, 7); ctx.stroke(); }
          else if (f.k === "heal") { ctx.strokeStyle = `rgba(163,230,53,${0.7 * (1 - k)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(f.x, f.y, 80 * k, 0, 7); ctx.stroke(); }
          else if (f.k === "build") { ctx.fillStyle = `rgba(253,224,71,${0.5 * (1 - k)})`; ctx.beginPath(); ctx.arc(f.x, f.y, 34 * (0.5 + k), 0, 7); ctx.fill(); }
          else if (f.k === "ping") { ctx.strokeStyle = `rgba(253,224,71,${1 - k})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(f.x, f.y, 20 * (1 - k * 0.5), 9 * (1 - k * 0.5), 0, 0, 7); ctx.stroke(); }
          else if (f.k === "txt") { ctx.globalAlpha = 1 - f.t; U.text(ctx, f.s, f.x, f.y - f.t * 20, 13, f.c, "center", 800); ctx.globalAlpha = 1; }
          else if (f.k === "leak" && f.t < 0.05) sfx.flash("#ef4444");
        }
        sfx.draw(ctx, dt); sfx.end(ctx, W, H, dt);
        GG.vignette(ctx, W, H, 0.4);
        // armed spell cursor
        if (armed >= 0 && hover) { ctx.strokeStyle = "#a3e635"; ctx.setLineDash([6, 5]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hover.x, hover.y, armed === 0 ? 70 : 30, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
        // radial menu
        if (menu && !menu.rally) drawMenu(t);
        drawHUD(t);
      }
      function drawMenu(t) {
        const pd = menu.pad, tw = pd.tower, R = 52, opts = [];
        if (!tw) Object.keys(TOWERS).forEach(k => { const T = TOWERS[k]; opts.push({ icon: T.icon, sub: String(T.cost[0]), ok: G.gold >= T.cost[0], act: () => { if (GG._grove.build(G, pd, k)) menu = null; }, name: T.n }); });
        else {
          const T = TOWERS[tw.type];
          if (!tw.spec && tw.lvl < 3) { const c = T.cost[tw.lvl]; opts.push({ icon: "⬆️", sub: String(c), ok: G.gold >= c, act: () => { if (GG._grove.upgrade(G, pd)) menu = null; }, name: `Upgrade to level ${tw.lvl + 1}` }); }
          if (!tw.spec && tw.lvl === 3) Object.entries(T.spec).forEach(([k, s]) => opts.push({ icon: s.icon, sub: String(s.cost), ok: G.gold >= s.cost, act: () => { if (GG._grove.upgrade(G, pd, k)) menu = null; }, name: `${s.n}: ${s.d}` }));
          if (tw.type === "den") opts.push({ icon: "🚩", sub: "", ok: true, act: () => { menu = { pad: pd, rally: 1 }; msg = { s: "Tap the road to move the rally point", t: 2 }; }, name: "Move soldiers" });
          opts.push({ icon: "💰", sub: "+" + Math.round(tw.spent * 0.6), ok: true, act: () => { GG._grove._sell(G, pd); menu = null; }, name: "Sell" });
        }
        const n = opts.length, cx = Math.max(R + 26, Math.min(W - R - 26, pd.x)), cy = Math.max(R + 60, Math.min(H - R - 30, pd.y));
        ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.arc(cx, cy, R + 30, 0, 7); ctx.fill();
        let hovered = null;
        opts.forEach((o, i) => { const a = -Math.PI / 2 + i / n * TAU, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; circleBtn(x, y, 22, o.icon, o.sub, o.act, o.ok); if (hover && Math.hypot(hover.x - x, hover.y - y) < 22) hovered = o; });
        const info = hovered ? hovered.name : tw ? `${tw.spec ? TOWERS[tw.type].spec[tw.spec].n : TOWERS[tw.type].n}${tw.spec ? "" : " · level " + tw.lvl}` : "Build a tower";
        ctx.font = "700 13px 'Space Grotesk', system-ui"; const iw = Math.min(W - 20, ctx.measureText(info).width + 20), iy = cy + R + 34 > H - 70 ? cy - R - 50 : cy + R + 34, ix = Math.max(10, Math.min(W - iw - 10, cx - iw / 2));
        ctx.fillStyle = "rgba(0,0,0,.82)"; U.rr(ctx, ix, iy, iw, 24, 8); ctx.fill(); U.text(ctx, info, ix + iw / 2, iy + 12.5, 13, "#fff", "center", 700);
      }
      function drawHUD(t) {
        ctx.fillStyle = "rgba(0,0,0,.5)"; U.rr(ctx, 8, 8, 300, 34, 10); ctx.fill();
        U.text(ctx, `❤️ ${G.lives}`, 20, 26, 16, "#fca5a5", "left", 800);
        U.text(ctx, `🪙 ${G.gold}`, 86, 26, 16, "#fde047", "left", 800);
        U.text(ctx, `Wave ${Math.min(G.wave, G.waves.length)}/${G.waves.length}`, 172, 26, 14, "#e5e7eb", "left", 700);
        button(W - 156, 8, 46, 34, speed === 2 ? "▶▶" : "▶", () => speed = speed === 2 ? 1 : 2, { nf: 1, size: 14 });
        button(W - 104, 8, 46, 34, "II", () => { paused = true; focus = 0; }, { nf: 1, size: 14 });
        if (G.wave === 0) { const sk = skulls()[0]; U.text(ctx, "Tap 💀 to start", sk.x, sk.y + 34, 13, "#fff", "center", 800); }
        // hero + spells (bottom-left)
        const by = H - 38, h = G.hero;
        circleBtn(36, by, 26, "🧝", h.dead ? `${Math.ceil(h.respawn)}s` : `Lv${h.lvl}`, () => { if (!h.dead) { sel = sel === "hero" ? null : "hero"; menu = null; armed = -1; } }, !h.dead);
        if (sel === "hero") { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(36, by, 28, 0, 7); ctx.stroke(); }
        if (!h.dead) { ctx.fillStyle = "#14532d"; ctx.fillRect(14, by - 34, 44, 4); ctx.fillStyle = "#4ade80"; ctx.fillRect(14, by - 34, 44 * h.hp / h.mhp, 4); }
        G.spells.forEach((s, i) => {
          const x = 100 + i * 60, ready = s.cd <= 0;
          circleBtn(x, by, 24, i === 0 ? "🌧️" : "🌱", ready ? "" : `${Math.ceil(s.cd)}`, () => { if (ready) { armed = armed === i ? -1 : i; sel = null; menu = null; if (armed >= 0) msg = { s: i === 0 ? "Seed Rain: tap where to strike" : "Sapling Call: tap the road", t: 2 }; } }, ready);
          if (!ready) { ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.beginPath(); ctx.moveTo(x, by); ctx.arc(x, by, 24, -Math.PI / 2, -Math.PI / 2 + TAU * s.cd / s.max); ctx.fill(); }
          if (armed === i) { ctx.strokeStyle = "#a3e635"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, by, 27, 0, 7); ctx.stroke(); }
        });
        if (sel === "hero") U.text(ctx, "Tap the map to move your hero", W / 2, H - 20, 14, "#fde047", "center", 800);
        if (msg && msg.t > 0) { ctx.globalAlpha = Math.min(1, msg.t); ctx.font = "800 15px 'Space Grotesk', system-ui"; const mw = ctx.measureText(msg.s).width + 30; ctx.fillStyle = "rgba(0,0,0,.75)"; U.rr(ctx, (W - mw) / 2, 56, mw, 30, 10); ctx.fill(); U.text(ctx, msg.s, W / 2, 71.5, 15, "#fde047", "center", 800); ctx.globalAlpha = 1; }
        if (paused) {
          ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(0, 0, W, H);
          U.text(ctx, "Paused", W / 2, 190, 34, "#fff", "center", 800);
          button(W / 2 - 130, 230, 260, 50, "Resume", () => paused = false, { primary: 1 });
          button(W / 2 - 130, 290, 260, 44, "Restart stage", () => start(G.si));
          button(W / 2 - 130, 344, 260, 44, "World map", () => { scene = "map"; focus = 0; });
        }
        if (G.over) {
          overT += 1 / 60;
          ctx.fillStyle = `rgba(0,0,0,${Math.min(0.6, overT)})`; ctx.fillRect(0, 0, W, H);
          const win = G.over === "win", st = starsFor(G);
          ctx.fillStyle = "rgba(10,18,12,.95)"; U.rr(ctx, W / 2 - 200, 140, 400, 300, 20); ctx.fill(); ctx.strokeStyle = win ? "#4ade80" : "#f87171"; ctx.lineWidth = 2; ctx.stroke();
          U.text(ctx, win ? "Victory!" : "The grove has fallen", W / 2, 182, 30, win ? "#86efac" : "#fca5a5", "center", 800);
          if (win) for (let i = 0; i < 3; i++) { ctx.globalAlpha = i < st ? 1 : 0.25; ctx.font = "50px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("⭐", W / 2 + (i - 1) * 70, 245); ctx.globalAlpha = 1; }
          else U.text(ctx, `You held for ${G.wave - 1} of ${G.waves.length} waves`, W / 2, 240, 15, "#e5e7eb", "center", 600);
          U.text(ctx, win ? `${G.lives} lives left · ${G.kills} smog cleared` : "Try different towers, or a Bramble Den to block the road", W / 2, 290, 13, "#c9d6cd", "center", 600);
          if (win && G.si < STAGES.length - 1) button(W / 2 - 170, 320, 340, 46, "Next stage ▶", () => start(G.si + 1), { primary: 1 });
          else button(W / 2 - 170, 320, 340, 46, win ? "World map" : "↻ Try again", () => win ? (scene = "map") : start(G.si), { primary: 1 });
          button(W / 2 - 170, 376, 165, 42, win ? "↻ Replay" : "World map", () => win ? start(G.si) : (scene = "map"), { size: 15 });
          button(W / 2 + 5, 376, 165, 42, "🌳 Upgrades", () => { scene = "meta"; focus = 0; }, { size: 15 });
        }
      }
      const NODES = [[110, 470], [230, 380], [180, 250], [320, 170], [470, 230], [600, 330], [720, 220], [850, 130]];
      function drawMap(t) {
        const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#14532d"); g.addColorStop(1, "#052e16"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        const r = GG.seeded(77); for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H; ctx.fillStyle = ["#166534", "#15803d", "#14532d"][i % 3]; ctx.beginPath(); ctx.arc(x, y, 10 + r() * 22, 0, 7); ctx.fill(); }
        ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = "#a16207"; ctx.lineWidth = 8; ctx.setLineDash([2, 12]); ctx.lineCap = "round"; ctx.beginPath(); NODES.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.setLineDash([]);
        U.text(ctx, "GROVE GUARDIANS", W / 2, 42, 34, "#86efac", "center", 800);
        U.text(ctx, `⭐ ${starsEarned()} / ${STAGES.length * 3}`, W / 2, 72, 15, "#fde047", "center", 800);
        NODES.forEach(([x, y], i) => {
          const open = i === 0 || (save.stars[i - 1] || 0) > 0, st = save.stars[i] || 0;
          btn(x - 30, y - 30, 60, 60, () => { if (open) start(i); });
          const f = focused();
          if (open && !st) GG.light(ctx, x, y, 50, "rgb(253,224,71)", 0.3 + Math.sin(t * 4) * 0.1);
          ctx.fillStyle = open ? (STAGES[i].boss ? "#7f1d1d" : "#166534") : "#3f3f46"; ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill();
          ctx.strokeStyle = f ? "#fde047" : open ? "#86efac" : "#52525b"; ctx.lineWidth = f ? 4 : 3; ctx.stroke();
          U.text(ctx, open ? String(i + 1) : "🔒", x, y + 1, 20, "#fff", "center", 800);
          if (open) U.text(ctx, "★".repeat(st) + "☆".repeat(3 - st), x, y + 40, 14, "#fde047", "center", 800);
          if (open) U.text(ctx, STAGES[i].n, x, y - 38, 12, "#e5e7eb", "center", 700);
        });
        const avail = starsEarned() - starsSpent();
        button(W - 220, H - 60, 200, 44, `🌳 Upgrades (${avail}⭐)`, () => { scene = "meta"; focus = 0; }, { size: 15 });
      }
      function drawMeta(t) {
        ctx.fillStyle = "#06140d"; ctx.fillRect(0, 0, W, H);
        const avail = starsEarned() - starsSpent();
        U.text(ctx, "🌳 Grove upgrades", W / 2, 44, 30, "#fff", "center", 800);
        U.text(ctx, `Stars to spend: ${avail} ⭐  (earn more by winning stages with more lives left)`, W / 2, 76, 14, "#fde047", "center", 700);
        META.forEach(([id, icon, n, d, cost], i) => {
          const x = 60 + (i % 2) * 430, y = 110 + Math.floor(i / 2) * 120, own = !!save.meta[id], can = !own && avail >= cost;
          btn(x, y, 410, 100, () => { if (can) { save.meta[id] = 1; store(); } });
          const f = focused();
          ctx.fillStyle = own ? "rgba(22,101,52,.6)" : "rgba(255,255,255,.06)"; U.rr(ctx, x, y, 410, 100, 14); ctx.fill(); ctx.strokeStyle = f ? "#fde047" : own ? "#4ade80" : "rgba(255,255,255,.12)"; ctx.lineWidth = f ? 3 : 1.5; ctx.stroke();
          ctx.font = "36px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(icon, x + 46, y + 50);
          U.text(ctx, n, x + 90, y + 34, 18, "#fff", "left", 800); U.text(ctx, d, x + 90, y + 60, 13, "#d1d5db", "left", 500);
          U.text(ctx, own ? "✓ Owned" : `${cost} ⭐`, x + 394, y + 34, 14, own ? "#86efac" : can ? "#fde047" : "#6b7280", "right", 800);
        });
        button(W / 2 - 220, H - 62, 200, 44, "← World map", () => { scene = "map"; focus = 0; }, { size: 15 });
        button(W / 2 + 20, H - 62, 200, 44, "Reset upgrades", () => { save.meta = {}; store(); }, { size: 14 });
      }

      let reported = false;
      api.loop((dt, t) => {
        ui = [];
        if (scene === "play") {
          if (!paused && !G.over) {
            if (pressed("escape", "b")) { if (armed >= 0 || sel || menu) { armed = -1; sel = null; menu = null; } else { paused = true; focus = 0; } }
            else if (pressed("enter")) { paused = true; focus = 0; }
            if (pressed(" ", "e")) callWave();
            if (pressed("h")) sel = sel === "hero" ? null : "hero";
            if (pressed("1", "x")) armed = G.spells[0].cd <= 0 ? (armed === 0 ? -1 : 0) : -1;
            if (pressed("2", "y")) armed = G.spells[1].cd <= 0 ? (armed === 1 ? -1 : 1) : -1;
            if (pressed("f", "q")) speed = speed === 2 ? 1 : 2;
            for (let i = 0; i < speed; i++) step(G, Math.min(dt, 0.05));
            if (msg) msg.t -= dt;
          } else if (paused && pressed("escape", "p")) paused = false;
          if (G.over && !reported) { reported = true; const st = starsFor(G); if (st) { save.stars[G.si] = Math.max(save.stars[G.si] || 0, st); store(); } const sc = starsEarned() * 100 + (G.over === "win" ? G.lives * 10 : G.wave * 10); api.score(sc); api.over(sc); }
          if (!G.over) reported = false;
          drawPlay(t, dt);
        } else if (scene === "map") drawMap(t);
        else if (scene === "meta") drawMeta(t);
        if (scene !== "play" || paused || (G && G.over)) { navKeys(); if (scene === "meta" && pressed("escape", "b")) scene = "map"; }
        prev = Object.assign({}, keys);
      });
      return { destroy() { offPtr(); } };
    }
  });
  function moveRallyImpl(G, pad, x, y) { return moveRally(G, pad, x, y); }
  GG._grove._moveRally = moveRally; GG._grove._sell = sell;
  let thumbG = null;
})();
