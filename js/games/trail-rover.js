/* Trail Rover — a physics driving game (in the spirit of Drive Mad / Hill Climb Racing).
 * 30 trails with hills, jumps, gaps, sharp rocks, oil slicks, crests and low tunnels.
 * Manage fuel, collect coins and litter, beat tough par times for stars.
 * Coins buy upgrades (engine, tires, roll cage, fuel tank, air control); stars unlock new rovers.
 * Every level is verified beatable by a simulated driver (see SEEDS/PARS). */
(function () {
  const U = GG.util, TAU = Math.PI * 2;
  const SAVE = "va_trailrover", LEVELS = 30, G = 1150, H = 1 / 120;
  const load = () => { try { return Object.assign({ stars: {}, best: {}, car: "rover", coins: 0, up: {} }, JSON.parse(localStorage.getItem(SAVE) || "{}")); } catch (e) { return { stars: {}, best: {}, car: "rover", coins: 0, up: {} }; } };
  const store = s => { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch (e) {} };
  const CARS = {
    rover: { n: "Solar Rover", wr: 15, wb: 70, ht: 30, sp: 500, acc: 1350, air: 1.9, grip: 0.9, fuel: 1, need: 0, col: "#16a34a", col2: "#86efac", desc: "Balanced and steady" },
    monster: { n: "Mud Monster", wr: 22, wb: 74, ht: 34, sp: 470, acc: 2150, air: 1.7, grip: 1.06, fuel: 1.25, need: 15, col: "#b45309", col2: "#fcd34d", desc: "Huge wheels, big fuel tank" },
    buggy: { n: "Dune Buggy", wr: 13, wb: 62, ht: 24, sp: 640, acc: 1500, air: 2.4, grip: 0.85, fuel: 0.85, need: 40, col: "#2563eb", col2: "#93c5fd", desc: "Light and very fast" }
  };
  const UPG = [
    ["engine", "⚙️", "Engine", "Top speed & power", 6],
    ["tires", "🛞", "Tires", "Grip, even on oil", 5],
    ["cage", "🛡️", "Roll Cage", "Survive rougher landings", 5],
    ["tank", "⛽", "Fuel Tank", "Drive longer between cans", 5],
    ["air", "🌀", "Air Control", "Spin faster mid-air", 5]
  ];
  const UPCOST = [120, 260, 480, 800, 1250, 1900];
  const THEMES = [
    { n: "Meadow", sky: ["#60a5fa", "#e0f2fe"], far: "#6f8fb5", hill: "#4d7c0f", hill2: "#365314", dirt: ["#78350f", "#451a03"], grass: "#4ade80", tree: "#166534", flower: ["#fde047", "#f9a8d4", "#fff"] },
    { n: "Autumn", sky: ["#fb923c", "#fef3c7"], far: "#c7774a", hill: "#9a3412", hill2: "#7c2d12", dirt: ["#7c2d12", "#3b0a03"], grass: "#f59e0b", tree: "#c2410c", flower: ["#fde047", "#ef4444", "#fff7ed"] },
    { n: "Canyon", sky: ["#f87171", "#ffedd5"], far: "#b9705f", hill: "#b45309", hill2: "#92400e", dirt: ["#c2410c", "#7c2d12"], grass: "#fdba74", tree: "#65a30d", flower: ["#fde68a", "#fb923c", "#fff"] },
    { n: "Snow", sky: ["#93c5fd", "#f8fafc"], far: "#8fa3ba", hill: "#94a3b8", hill2: "#64748b", dirt: ["#475569", "#1e293b"], grass: "#f8fafc", tree: "#14532d", flower: ["#e0f2fe", "#fff", "#bfdbfe"] },
    { n: "Night", sky: ["#0f172a", "#312e81"], far: "#1e1b4b", hill: "#1e293b", hill2: "#0f172a", dirt: ["#3f3f46", "#18181b"], grass: "#a3e635", tree: "#14532d", flower: ["#a3e635", "#c4b5fd", "#fde047"], night: 1 }
  ];

  /* ---------------- level generation ---------------- */
  // layouts + par times verified by a simulated careful driver (Solar Rover AND Mud Monster) with the upgrades a player would
  // typically have by then; par is 85% of its time, so you have to drive boldly for the star
  const SEEDS = [0, 0, 0, 0, 0, 3, 3, 2, 1, 11, 3, 30, 18, 13, 37, 10, 20, 40, 4, 2, 52, 2, 66, 112, 31, 314, 1, 91, 44, 486, 630];
  const PARS = [0, 14, 13, 12, 16, 16, 16, 15, 15, 17, 21, 23, 19, 17, 19, 24, 25, 34, 31, 30, 31, 26, 32, 32, 41, 48, 36, 36, 40, 38, 45];
  function buildLevel(L, off) {
    const r = GG.seeded(L * 7919 + 13 + (off != null ? off : SEEDS[L] || 0) * 101), rr = (a, b) => a + r() * (b - a);
    const chunks = [], ceil = [], litter = [], coins = [], cans = [], oil = [], deco = [], feat = [], surf = [], bridges = [];
    let x = 0, y = 400, cur = [[-400, 400], [0, 400]];
    const pt = (nx, ny) => { cur.push([nx, ny]); x = nx; y = ny; };
    const flat = len => { const n = Math.max(1, Math.ceil(len / 40)); for (let i = 1; i <= n; i++) pt(x + len / n, y); };
    const curve = (len, f) => { const x0 = x, y0 = y, n = Math.ceil(len / 16); for (let i = 1; i <= n; i++) pt(x0 + len * i / n, y0 + f(i / n)); };
    const diff = Math.min(0.88, (L - 1) / 16), amp = 50 + diff * 110;
    const coinRow = (cx, cy, n = 5) => { for (let i = 0; i < n; i++) coins.push({ x: cx + (i - (n - 1) / 2) * 26, y: cy, got: false }); };
    flat(360);
    const feats = ["hills", "bumps", "valley"];
    if (L >= 2) feats.push("ramp", "rocks"); if (L >= 3) feats.push("gap"); if (L >= 4) feats.push("tunnel", "oil"); if (L >= 5) feats.push("steep", "crest");
    if (L >= 7) feats.push("drop", "kicker", "gap"); if (L >= 10) feats.push("rocks", "crest"); if (L >= 13) feats.push("tunnelbump", "oil");
    if (L >= 2) feats.push("logs"); if (L >= 3) feats.push("mud"); if (L >= 5) feats.push("bridge"); if (L >= 6) feats.push("boost"); if (L >= 8) feats.push("ice", "stairs");
    const thI = Math.floor((L - 1) / 6) % THEMES.length;
    if (thI === 1) feats.push("mud", "logs"); if (thI === 2) feats.push("bridge", "drop"); if (thI === 3 && L >= 8) feats.push("ice", "ice"); if (thI === 4) feats.push("boost", "stairs");
    const nF = 5 + Math.floor(L * 0.6);
    let last = "", sinceCan = 0;
    for (let i = 0; i < nF; i++) {
      let f = feats[Math.floor(r() * feats.length)]; if (f === last) f = feats[Math.floor(r() * feats.length)]; last = f;
      const lx = x, ly = y; feat.push([f, Math.round(x)]);
      switch (f) {
        case "hills": { const n = 1 + Math.floor(r() * 2), a = rr(0.5, 1) * amp, len = rr(260, 400); for (let k = 0; k < n; k++) curve(len, t => -Math.sin(t * Math.PI) * a); coinRow(lx + len / 2, ly - a - 40); break; }
        case "bumps": { const n = 3 + Math.floor(r() * 4), a = rr(14, 24 + diff * 18); for (let k = 0; k < n; k++) curve(80, t => -Math.sin(t * Math.PI) * a); break; }
        case "valley": { const d = rr(0.6, 1.1) * amp, len = rr(360, 540); curve(len, t => Math.sin(t * Math.PI) * d); litter.push({ x: lx + len / 2, y: ly + d - 36 }); break; }
        case "ramp": { const h = rr(45, 80 + diff * 60), len = rr(160, 220); curve(len, t => -t * t * h); flat(30); coinRow(x + 60, y - 90, 4); curve(len * 1.6, t => h * (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t))); break; }
        case "rocks": { const n = 2 + Math.floor(r() * (2 + diff * 3)); for (let k = 0; k < n; k++) { flat(rr(50, 110)); const h = rr(14, 22 + diff * 10), w = rr(46, 66); pt(x + w * 0.45, y - h); pt(x + w * 0.1, y + 0); pt(x + w * 0.45, y + h); } flat(60); break; }
        case "kicker": { const h = rr(70, 110), len = 150; curve(len, t => -t * t * h); const gx = x, gy = y; chunks.push(cur); x = gx + rr(180, 260); y = gy + h + rr(10, 40); cur = [[x, y]]; litter.push({ x: gx + (x - gx) / 2, y: gy - 70 }); curve(320, t => t * t * (3 - 2 * t) * 70); flat(140); break; }
        case "gap": { const h = rr(40, 60 + diff * 35), len = 160; curve(len, t => -t * t * h); flat(16); const gx = x, gy = y, gw = rr(110, 130 + diff * 60); chunks.push(cur); x = gx + gw; y = gy + rr(20, 55); cur = [[x, y]]; coinRow(gx + gw / 2, gy - 60 - gw * 0.12, 3); curve(240, t => t * t * (3 - 2 * t) * 45); flat(120); break; }
        case "tunnel": case "tunnelbump": { const len = rr(440, 640), hgt = rr(104, 118) - diff * 8 + (f === "tunnelbump" ? 24 : 0), sx = x; if (f === "tunnelbump") { flat(len * 0.35); curve(70, t => -Math.sin(t * Math.PI) * rr(16, 22)); flat(len * 0.35); curve(70, t => -Math.sin(t * Math.PI) * rr(16, 22)); flat(Math.max(20, len * 0.3 - 140)); } else flat(len); const ex = x, cy = ly - hgt; ceil.push([[sx - 20, cy - 400], [sx - 20, cy - 20], [sx + 20, cy], [ex - 20, cy], [ex + 20, cy - 20], [ex + 20, cy - 400]]); coinRow(sx + (ex - sx) / 2, ly - 34, 5); break; }
        case "oil": { flat(40); const sx = x, sgn = r() < 0.5 ? 1 : -1, a = rr(20, 50); curve(rr(260, 380), t => -Math.sin(t * Math.PI) * a * sgn); oil.push([sx, x]); surf.push([sx, x, 1]); flat(40); break; }
        case "mud": { flat(30); const sx = x, d = rr(10, 20 + diff * 8); curve(rr(220, 320), t => Math.sin(t * Math.PI) * d); surf.push([sx, x, 2]); flat(30); break; }
        case "ice": { flat(30); const sx = x, a = rr(25, 45 + diff * 20); curve(rr(320, 440), t => -Math.sin(t * Math.PI) * a); surf.push([sx, x, 3]); flat(40); break; }
        case "boost": { flat(20); const sx = x; flat(150); surf.push([sx, x, 4]); const h = rr(55, 85); curve(170, t => -t * t * h); flat(16); const gx = x, gy = y, gw = rr(190, 250 + diff * 60); chunks.push(cur); x = gx + gw; y = gy + rr(30, 60); cur = [[x, y]]; coinRow(gx + gw / 2, gy - 110, 5); curve(240, t => t * t * (3 - 2 * t) * 40); flat(120); break; }
        case "logs": { const n = 3 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { flat(rr(36, 70)); const rad = rr(8, 12 + diff * 5), sx = x; curve(rad * 2.2, t => -Math.sqrt(Math.max(0, 1 - (2 * t - 1) * (2 * t - 1))) * rad); deco.push(["log", sx + rad * 1.1, y, rad]); } flat(30); break; }
        case "bridge": { flat(40); const gx = x, gy = y, span = rr(240, 340 + diff * 60), sag = rr(16, 30); chunks.push(cur); const bp = [[gx, gy]], n = Math.ceil(span / 20); for (let k = 1; k <= n; k++) bp.push([gx + span * k / n, gy + Math.sin(k / n * Math.PI) * sag]); bridges.push(bp); x = gx + span; y = gy; cur = [[x, y]]; flat(40); break; }
        case "stairs": { const n = 4 + Math.floor(r() * 3), sh = rr(7, 10), dir = r() < 0.6 ? -1 : 1; for (let k = 0; k < n; k++) { flat(rr(40, 56)); pt(x + 9, y + dir * sh); } flat(40); break; }
        case "steep": { const h = rr(110, 160 + diff * 80), len = h * rr(1.9, 2.3); curve(len, t => -(t * t * (3 - 2 * t)) * h); flat(60); litter.push({ x: x - 20, y: y - 50 }); curve(len * 1.3, t => (t * t * (3 - 2 * t)) * h * 0.9); break; }
        case "crest": { const h = rr(50, 80 + diff * 40); curve(110, t => -Math.pow(t, 1.6) * h); curve(60, t => -Math.sin(t * Math.PI / 2) * 10); curve(220, t => Math.pow(t, 1.4) * (h + 10)); flat(60); coinRow(lx + 200, ly - h - 90, 4); break; }
        case "drop": { flat(60); const d = rr(100, 160); curve(d * 2.4, t => t * t * (3 - 2 * t) * d); flat(100); break; }
      }
      sinceCan += x - lx;
      if (sinceCan > 1150) { sinceCan = 0; flat(70); cans.push({ x: x - 35, y: y - 26, got: false }); }
      flat(rr(50, 130));
    }
    flat(260); const finish = x; flat(520);
    chunks.push(cur);
    while (litter.length > 3) litter.splice(Math.floor(r() * litter.length), 1);
    while (litter.length < 3) { const c0 = chunks[0], k = Math.floor(rr(0.2, 0.9) * (c0.length - 1)); litter.push({ x: c0[k][0], y: c0[k][1] - 40 }); }
    litter.forEach(l => l.got = false);
    chunks.forEach(c => { for (let i = 0; i < c.length - 1; i += 3) { const [px, py] = c[i], k = r(); if (k < 0.12) deco.push(["tree", px + rr(-10, 10), py, rr(0.7, 1.3)]); else if (k < 0.2) deco.push(["rock", px, py, rr(0.6, 1.2)]); else if (k < 0.55) deco.push(["flower", px, py, Math.floor(r() * 3)]); else if (k < 0.8) deco.push(["tuft", px, py, 1]); } });
    const segs = [], isOil = sx => { for (const [a, b, k] of surf) if (sx >= a && sx <= b) return k; return 0; };
    chunks.forEach(c => { for (let i = 0; i < c.length - 1; i++) segs.push([c[i][0], c[i][1], c[i + 1][0], c[i + 1][1], 0, isOil((c[i][0] + c[i + 1][0]) / 2) ? 1 : 0]); });
    ceil.forEach(c => { for (let i = 0; i < c.length - 1; i++) segs.push([c[i][0], c[i][1], c[i + 1][0], c[i + 1][1], 1, 0]); });
    bridges.forEach(c => { for (let i = 0; i < c.length - 1; i++) segs.push([c[i][0], c[i][1], c[i + 1][0], c[i + 1][1], 0, 5]); });
    const grid = new Map();
    segs.forEach(s => { const a = Math.floor(Math.min(s[0], s[2]) / 100) - 1, b = Math.floor(Math.max(s[0], s[2]) / 100) + 1; for (let k = a; k <= b; k++) { if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); } });
    let maxY = 0; chunks.forEach(c => c.forEach(p => maxY = Math.max(maxY, p[1])));
    return { L, feat, chunks, ceil, segs, grid, finish, litter, coins, cans, oil, deco, surf, bridges, par: PARS[L] || Math.round(finish / 300), maxY, theme: THEMES[Math.floor((L - 1) / 6) % THEMES.length] };
  }

  /* ---------------- physics ---------------- */
  function carSpec(type, up = {}) {
    const c = Object.assign({}, CARS[type]), u = k => up[k] || 0;
    c.sp *= 1 + 0.06 * u("engine"); c.acc *= 1 + 0.08 * u("engine"); c.grip = Math.min(1.08, c.grip + 0.035 * u("tires")); c.oilGrip = 0.3 + 0.1 * u("tires");
    c.crashDot = 0.42 - 0.08 * u("cage"); c.fuelMax = (24 + 5 * u("tank")) * c.fuel; c.air *= 1 + 0.12 * u("air");
    return c;
  }
  function makeCar(type, x, y, up) {
    const c = carSpec(type, up), hw = c.wb / 2, P = [
      { x: x - hw, y: y, r: c.wr }, { x: x + hw, y: y, r: c.wr },
      { x: x - hw * 0.85, y: y - c.ht - c.wr * 0.4, r: 7 }, { x: x + hw * 0.7, y: y - c.ht - c.wr * 0.4, r: 7 }
    ];
    P.forEach(p => { p.px = p.x; p.py = p.y; p.c = null; });
    const K = [], link = (a, b, k) => K.push({ a, b, d: Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y), k });
    link(0, 1, 1); link(2, 3, 1); link(0, 2, 0.4); link(1, 3, 0.4); link(0, 3, 0.4); link(1, 2, 0.4);
    return { type, spec: c, P, K, spin: [0, 0], crashed: false, fuel: c.fuelMax, airT: 0, ang: 0, land: 0 };
  }
  function collide(lv, p) {
    p.c = null;
    const list = lv.grid.get(Math.floor(p.x / 100)); if (!list) return;
    for (const s of list) {
      const dx = s[2] - s[0], dy = s[3] - s[1], l2 = dx * dx + dy * dy || 1;
      let t = ((p.x - s[0]) * dx + (p.y - s[1]) * dy) / l2; t = Math.max(0, Math.min(1, t));
      const cx = s[0] + dx * t, cy = s[1] + dy * t, ox = p.x - cx, oy = p.y - cy, d = Math.hypot(ox, oy);
      if (d < p.r && d > 0.0001) { const nx = ox / d, ny = oy / d; p.x += nx * (p.r - d); p.y += ny * (p.r - d); if (!p.c || ny < p.c.ny) p.c = { nx, ny, ceil: s[4], oil: s[5] }; }
    }
  }
  function stepCar(lv, car, input) {
    const c = car.spec, P = car.P;
    if (car.fuel <= 0 && input > 0) input = 0;
    car.fuel = Math.max(0, car.fuel - H * (input > 0 ? 1 : 0.25));
    const wasAir = car.airT > 0.25;
    for (const p of P) { const vx = (p.x - p.px) * 0.9995, vy = (p.y - p.py) * 0.9995; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + G * H * H; }
    for (let it = 0; it < 8; it++) {
      for (const k of car.K) { const a = P[k.a], b = P[k.b], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, diff = (d - k.d) / d * 0.5 * k.k; a.x += dx * diff; a.y += dy * diff; b.x -= dx * diff; b.y -= dy * diff; }
      for (const p of P) collide(lv, p);
    }
    let ground = 0, impact = 0;
    for (let i = 0; i < 2; i++) {
      const p = P[i]; if (!p.c) continue; ground++;
      const n = p.c, tx = -n.ny, ty = n.nx;
      let vx = (p.x - p.px) / H, vy = (p.y - p.py) / H;
      const vn = vx * n.nx + vy * n.ny; if (vn < 0) { impact = Math.max(impact, -vn); vx -= vn * n.nx; vy -= vn * n.ny; }
      let vt = vx * tx + vy * ty, target, acc = c.acc;
      if (input > 0) target = c.sp; else if (input < 0) { target = vt > 30 ? 0 : -c.sp * 0.45; acc = vt > 30 ? c.acc * 2.2 : c.acc * 0.8; } else { target = vt * 0.985; acc = 9999; }
      const sk = n.oil, gm = sk === 1 ? c.oilGrip : sk === 3 ? Math.max(0.3, c.oilGrip * 0.85) : c.grip;
      const dv = Math.max(-acc * H, Math.min(acc * H, target - vt)) * gm;
      vx += tx * dv; vy += ty * dv;
      if (sk === 2) { const dr = 1 - 2.6 * H; vx *= dr; vy *= dr; car.mud = 0.2; }
      if (sk === 4 && input >= 0 && vx * tx + vy * ty < c.sp * 1.75) { vx += tx * 1500 * H; vy += ty * 1500 * H; car.boost = 0.4; }
      p.px = p.x - vx * H; p.py = p.y - vy * H;
    }
    car.ang = Math.atan2(P[1].y - P[0].y, P[1].x - P[0].x);
    for (let i = 2; i < 4; i++) if (P[i].c) { const ux = Math.sin(car.ang), uy = -Math.cos(car.ang), n = P[i].c; if (n.ceil || ux * n.nx + uy * n.ny < c.crashDot) car.crashed = true; }
    car.airT = ground ? 0 : car.airT + H;
    if (ground && wasAir && impact > 120) car.land = Math.min(1, impact / 700);
    if (!ground && input && car.airT > 0.18) {
      const cx = (P[0].x + P[1].x + P[2].x + P[3].x) / 4, cy = (P[0].y + P[1].y + P[2].y + P[3].y) / 4, a = -input * c.air * H, ca = Math.cos(a), sa = Math.sin(a);
      for (const p of P) for (const k of ["", "p"]) { const X = p[k + "x"] - cx, Y = p[k + "y"] - cy; p[k + "x"] = cx + X * ca - Y * sa; p[k + "y"] = cy + X * sa + Y * ca; }
    }
    car.ground = ground;
    for (let i = 0; i < 2; i++) { const p = P[i]; car.spin[i] += ((p.x - p.px) * Math.cos(car.ang) + (p.y - p.py) * Math.sin(car.ang)) / p.r; }
  }

  /* ---------------- art ---------------- */
  function drawRover(c, car, t, night) {
    const P = car.P, s = car.spec, a = car.ang, mx = (P[0].x + P[1].x) / 2, my = (P[0].y + P[1].y) / 2;
    c.strokeStyle = "#374151"; c.lineWidth = 4;
    [[0, 2], [1, 3]].forEach(([w, tt]) => { c.beginPath(); c.moveTo(P[w].x, P[w].y); c.lineTo(P[tt].x * 0.6 + P[w].x * 0.4, P[tt].y * 0.6 + P[w].y * 0.4); c.stroke(); });
    c.save(); c.translate(mx, my); c.rotate(a);
    const bw = s.wb + s.wr * 1.2, by = -s.wr * 0.4 - s.ht * 0.55, top = by - s.ht * 0.45, bh = s.ht * 0.75;
    if (night) { const g = c.createLinearGradient(bw / 2, 0, bw / 2 + 220, 0); g.addColorStop(0, "rgba(254,249,195,.35)"); g.addColorStop(1, "rgba(254,249,195,0)"); c.fillStyle = g; c.beginPath(); c.moveTo(bw / 2, by - 4); c.lineTo(bw / 2 + 220, by - 50); c.lineTo(bw / 2 + 220, by + 60); c.closePath(); c.fill(); }
    c.fillStyle = "rgba(0,0,0,.25)"; U.rr(c, -bw / 2 + 2, top + 3, bw, bh, 7); c.fill();
    const g = c.createLinearGradient(0, top, 0, top + bh); g.addColorStop(0, s.col2); g.addColorStop(0.35, s.col); g.addColorStop(1, s.col); c.fillStyle = g; U.rr(c, -bw / 2, top, bw, bh, 7); c.fill();
    c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-bw * 0.1, top + 2); c.lineTo(-bw * 0.1, top + bh - 2); c.stroke();
    c.fillStyle = "#1e3a8a"; c.fillRect(-bw * 0.44, top - 6, bw * 0.5, 6);
    c.strokeStyle = "#93c5fd"; c.lineWidth = 1; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(-bw * 0.44 + i * bw * 0.1, top - 6); c.lineTo(-bw * 0.44 + i * bw * 0.1, top); c.stroke(); }
    c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(-bw * 0.44, top - 6, bw * 0.5, 1.5);
    c.fillStyle = s.col2; U.rr(c, bw * 0.1, by - s.ht * 0.92, bw * 0.32, s.ht * 0.55, 6); c.fill();
    c.fillStyle = "#bae6fd"; U.rr(c, bw * 0.15, by - s.ht * 0.85, bw * 0.23, s.ht * 0.32, 4); c.fill();
    c.fillStyle = "#fcd34d"; c.beginPath(); c.arc(bw * 0.25, by - s.ht * 0.64, s.ht * 0.13, 0, 7); c.fill();
    c.fillStyle = "#166534"; c.beginPath(); c.arc(bw * 0.25, by - s.ht * 0.7, s.ht * 0.14, Math.PI, 0); c.fill();
    c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(bw * 0.32, by - s.ht * 0.83, 2, s.ht * 0.25);
    c.fillStyle = night ? "#fef9c3" : "#fde047"; c.beginPath(); c.arc(bw / 2 - 3, by - s.ht * 0.15, 3.2, 0, 7); c.fill();
    c.fillStyle = "#ef4444"; c.fillRect(-bw / 2, by - s.ht * 0.2, 3, 5);
    const wob = Math.sin(t * 9) * 0.15 + (car.airT > 0 ? 0.3 : 0);
    c.strokeStyle = "#6b7280"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-bw * 0.36, top); c.quadraticCurveTo(-bw * 0.38 - wob * 10, top - s.ht * 0.5, -bw * 0.4 - wob * 16, top - s.ht * 0.9); c.stroke();
    c.fillStyle = "#ef4444"; c.beginPath(); c.arc(-bw * 0.4 - wob * 16, top - s.ht * 0.9, 2.6, 0, 7); c.fill();
    c.fillStyle = "#4b5563"; c.fillRect(-bw / 2 - 5, by - 2, 7, 3);
    c.restore();
    for (let i = 0; i < 2; i++) {
      const p = P[i]; c.save(); c.translate(p.x, p.y); c.rotate(car.spin[i]);
      c.fillStyle = "#111827"; c.beginPath(); c.arc(0, 0, p.r, 0, 7); c.fill();
      c.strokeStyle = "#374151"; c.lineWidth = 3; for (let k = 0; k < 12; k++) { const q = k / 12 * TAU; c.beginPath(); c.moveTo(Math.cos(q) * p.r * 0.82, Math.sin(q) * p.r * 0.82); c.lineTo(Math.cos(q) * p.r, Math.sin(q) * p.r); c.stroke(); }
      c.fillStyle = "#d1d5db"; c.beginPath(); c.arc(0, 0, p.r * 0.5, 0, 7); c.fill(); c.fillStyle = "#6b7280"; c.beginPath(); c.arc(0, 0, p.r * 0.18, 0, 7); c.fill();
      c.strokeStyle = "#9ca3af"; c.lineWidth = 2; for (let k = 0; k < 5; k++) { const q = k / 5 * TAU; c.beginPath(); c.moveTo(Math.cos(q) * p.r * 0.18, Math.sin(q) * p.r * 0.18); c.lineTo(Math.cos(q) * p.r * 0.5, Math.sin(q) * p.r * 0.5); c.stroke(); }
      c.restore();
    }
  }
  function drawSky(c, w, h, th, camX, camY, t) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    if (th.night) { const r = GG.seeded(3); for (let i = 0; i < 90; i++) { c.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.8 + i)); c.fillStyle = "#fff"; c.fillRect(r() * w, r() * h * 0.6, 1.6, 1.6); } c.globalAlpha = 1; GG.light(c, w * 0.8, h * 0.18, 90, "rgb(254,249,195)", 0.25); c.fillStyle = "#fef9c3"; c.beginPath(); c.arc(w * 0.8, h * 0.18, 26, 0, 7); c.fill(); }
    else { GG.light(c, w * 0.82, h * 0.15, 160, "rgb(255,247,210)", 0.4); c.fillStyle = "#fffbeb"; c.beginPath(); c.arc(w * 0.82, h * 0.15, 30, 0, 7); c.fill(); }
    const r = GG.seeded(11); c.fillStyle = th.night ? "rgba(148,163,184,.12)" : "rgba(255,255,255,.75)";
    for (let i = 0; i < 6; i++) { const bx = r() * 1600, by = h * (0.08 + r() * 0.25), s = 0.6 + r() * 0.8, x = ((bx - camX * 0.05 - t * 8 * s) % 1600 + 1600) % 1600 - 200; [[0, 0, 28], [26, -8, 22], [50, 0, 26], [24, 8, 24]].forEach(([dx, dy, rr]) => { c.beginPath(); c.arc(x + dx * s, by + dy * s, rr * s, 0, 7); c.fill(); }); }
    const yOff = Math.max(-60, Math.min(60, (camY - 400) * 0.1));
    c.fillStyle = th.far; c.beginPath(); c.moveTo(0, h); const peaks = [];
    for (let x = -40; x <= w + 40; x += 8) { const wx = x + camX * 0.06, yy = h * 0.5 - yOff - Math.abs(Math.sin(wx * 0.0025)) * 130 - Math.sin(wx * 0.009) * 25; c.lineTo(x, yy); peaks.push([x, yy]); }
    c.lineTo(w, h); c.fill();
    if (!th.night) { c.fillStyle = "rgba(255,255,255,.75)"; c.beginPath(); let on = false; peaks.forEach(([x, yy]) => { const cap = h * 0.5 - yOff - 105; if (yy < cap) { if (!on) { c.moveTo(x, cap); on = true; } c.lineTo(x, yy); } else if (on) { c.lineTo(x, cap); c.closePath(); on = false; } }); c.fill(); }
    [[0.18, th.hill2, 0.6, 80, 0.004], [0.36, th.hill, 0.7, 55, 0.007]].forEach(([par, col, base, amp, fq]) => {
      const hy = x => { const wx = x + camX * par; return h * base - yOff * 1.5 - Math.sin(wx * fq) * amp - Math.sin(wx * fq * 2.7 + 2) * amp * 0.35; };
      c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 20; x += 14) c.lineTo(x, hy(x)); c.lineTo(w, h); c.fill();
      if (par > 0.3) { c.fillStyle = "rgba(0,0,0,.18)"; for (let x = -((camX * par) % 60); x < w; x += 60) { if (Math.sin((x + camX * par) * 0.05) > 0.2) { const yy = hy(x); c.beginPath(); c.moveTo(x - 9, yy + 4); c.lineTo(x, yy - 26); c.lineTo(x + 9, yy + 4); c.fill(); } } }
    });
  }
  function drawGround(c, lv, x0, x1, t) {
    const th = lv.theme;
    for (const ch of lv.chunks) {
      if (ch[ch.length - 1][0] < x0 || ch[0][0] > x1) continue;
      const g = c.createLinearGradient(0, 300, 0, lv.maxY + 400); g.addColorStop(0, th.dirt[0]); g.addColorStop(1, th.dirt[1]);
      c.fillStyle = g; c.beginPath(); c.moveTo(ch[0][0], lv.maxY + 900); ch.forEach(p => c.lineTo(p[0], p[1])); c.lineTo(ch[ch.length - 1][0], lv.maxY + 900); c.closePath(); c.fill();
      c.strokeStyle = "rgba(0,0,0,.18)"; c.lineWidth = 3; for (let k = 1; k <= 3; k++) { c.beginPath(); ch.forEach((p, i) => i ? c.lineTo(p[0], p[1] + 30 * k + Math.sin(p[0] * 0.02 + k) * 6) : c.moveTo(p[0], p[1] + 30 * k)); c.stroke(); }
      c.fillStyle = "rgba(255,255,255,.08)"; for (let i = 0; i < ch.length; i += 2) { const p = ch[i]; if (p[0] < x0 || p[0] > x1) continue; c.beginPath(); c.arc(p[0] + (i * 13 % 20), p[1] + 18 + (i * 7 % 40), 2 + (i % 3), 0, 7); c.fill(); }
      c.strokeStyle = "rgba(0,0,0,.3)"; c.lineWidth = 12; c.beginPath(); ch.forEach((p, i) => i ? c.lineTo(p[0], p[1] + 6) : c.moveTo(p[0], p[1] + 6)); c.stroke();
      c.strokeStyle = th.grass; c.lineWidth = 7; c.lineJoin = "round"; c.beginPath(); ch.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
      c.strokeStyle = "rgba(255,255,255,.25)"; c.lineWidth = 2; c.beginPath(); ch.forEach((p, i) => i ? c.lineTo(p[0], p[1] - 2) : c.moveTo(p[0], p[1] - 2)); c.stroke();
    }
    (lv.surf || lv.oil.map(o => [o[0], o[1], 1])).forEach(([a, b, k]) => { if (b < x0 || a > x1) return; c.beginPath(); let st = false; const pts = []; for (const s of lv.segs) if (s[5] === k && !s[4] && s[0] >= a - 1 && s[2] <= b + 1) { if (!st) { c.moveTo(s[0], s[1] - 1); st = true; pts.push([s[0], s[1]]); } c.lineTo(s[2], s[3] - 1); pts.push([s[2], s[3]]); }
      if (k === 1) { c.strokeStyle = "rgba(10,10,10,.92)"; c.lineWidth = 8; c.stroke(); c.strokeStyle = `rgba(168,85,247,${0.35 + Math.sin(t * 3) * 0.15})`; c.lineWidth = 2; c.stroke(); }
      else if (k === 2) { c.strokeStyle = "#5b3a1e"; c.lineWidth = 12; c.stroke(); c.strokeStyle = "#7c4a24"; c.lineWidth = 5; c.stroke(); c.fillStyle = "rgba(120,72,36,.9)"; pts.forEach((p, i) => { if (i % 3) return; const bub = (t * 0.8 + i * 0.37) % 1; c.beginPath(); c.arc(p[0], p[1] - 2 - bub * 4, 2 + bub * 2, 0, 7); c.fill(); }); }
      else if (k === 3) { c.strokeStyle = "#bae6fd"; c.lineWidth = 9; c.stroke(); c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 2; c.stroke(); pts.forEach((p, i) => { if (i % 4) return; c.fillStyle = `rgba(255,255,255,${0.4 + 0.4 * Math.sin(t * 4 + i)})`; c.fillRect(p[0] - 1, p[1] - 5, 2, 2); }); }
      else if (k === 4) { c.strokeStyle = "#a16207"; c.lineWidth = 9; c.stroke(); for (let i = 0; i < pts.length - 1; i++) { const [px, py] = pts[i], ph = ((t * 3 + i * 0.3) % 1); c.fillStyle = `rgba(250,204,21,${0.5 + 0.5 * (1 - ph)})`; c.beginPath(); c.moveTo(px - 6, py - 6); c.lineTo(px + 2, py - 2); c.lineTo(px - 6, py + 2); c.fill(); } } });
    (lv.bridges || []).forEach(bp => { if (bp[bp.length - 1][0] < x0 || bp[0][0] > x1) return; const a = bp[0], z = bp[bp.length - 1];
      c.fillStyle = "#3f2a1a"; c.fillRect(a[0] - 6, a[1] - 40, 6, 46); c.fillRect(z[0], z[1] - 40, 6, 46);
      c.strokeStyle = "#a16207"; c.lineWidth = 2; c.beginPath(); c.moveTo(a[0] - 3, a[1] - 38); bp.forEach(p => c.lineTo(p[0], p[1] - 30)); c.lineTo(z[0] + 3, z[1] - 38); c.stroke();
      for (let i = 0; i < bp.length; i++) { const p = bp[i]; c.strokeStyle = "rgba(161,98,7,.8)"; c.lineWidth = 1; c.beginPath(); c.moveTo(p[0], p[1] - 30); c.lineTo(p[0], p[1]); c.stroke(); }
      for (let i = 0; i < bp.length - 1; i++) { const p = bp[i], q = bp[i + 1]; c.save(); c.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); c.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); c.fillStyle = i % 2 ? "#92400e" : "#b45309"; c.fillRect(-10, -2, 19, 7); c.restore(); } });
    for (const cl of lv.ceil) { if (cl[4][0] < x0 || cl[1][0] > x1) continue; c.fillStyle = "#44403c"; c.beginPath(); cl.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.strokeStyle = "#1c1917"; c.lineWidth = 5; c.stroke(); c.fillStyle = "#57534e"; for (let x = cl[1][0] + 30; x < cl[4][0] - 20; x += 46) c.fillRect(x, cl[2][1] - 28, 22, 12); for (let x = cl[1][0] + 50; x < cl[4][0] - 30; x += 140) { c.fillStyle = "rgba(253,224,71,.85)"; c.fillRect(x, cl[2][1] - 2, 10, 4); GG.light(c, x + 5, cl[2][1] + 6, 40, "rgb(253,224,71)", 0.25); } }
  }
  function drawDeco(c, lv, x0, x1, t) {
    const th = lv.theme;
    for (const [k, x, y, v] of lv.deco) {
      if (x < x0 || x > x1) continue;
      if (k === "tree") { c.save(); c.translate(x, y + 4); c.scale(v, v); c.fillStyle = "#3f2a1a"; c.fillRect(-3, -30, 6, 30); c.fillStyle = th.tree; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-18 + i * 3, -22 - i * 14); c.lineTo(0, -48 - i * 14); c.lineTo(18 - i * 3, -22 - i * 14); c.fill(); } if (th.n === "Snow") { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-6, -82); c.lineTo(0, -90); c.lineTo(6, -82); c.fill(); } c.restore(); }
      else if (k === "log") { c.fillStyle = "#78350f"; c.beginPath(); c.arc(x, y - v, v, 0, 7); c.fill(); c.strokeStyle = "#d6a36b"; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y - v, v * 0.6, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y - v, v * 0.25, 0, 7); c.stroke(); }
      else if (k === "rock") { c.fillStyle = "#57534e"; c.beginPath(); c.ellipse(x, y + 2, 14 * v, 9 * v, 0, Math.PI, 0); c.fill(); c.fillStyle = "#78716c"; c.beginPath(); c.ellipse(x - 3 * v, y - 3 * v, 7 * v, 4 * v, 0, 0, 7); c.fill(); }
      else if (k === "flower") { const sw = Math.sin(t * 2 + x) * 1.5; c.strokeStyle = "#15803d"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + sw, y - 10); c.stroke(); c.fillStyle = th.flower[v]; c.beginPath(); c.arc(x + sw, y - 11, 3, 0, 7); c.fill(); }
      else { c.strokeStyle = th.grass; c.lineWidth = 1.5; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(x + i * 3, y); c.lineTo(x + i * 5 + Math.sin(t * 2 + x) * 1.5, y - 8 + Math.abs(i) * 2); c.stroke(); } }
    }
  }
  function coinArt(c, x, y, t) { const s = Math.abs(Math.cos(t * 4 + x * 0.05)); GG.light(c, x, y, 18, "rgb(253,224,71)", 0.25); c.fillStyle = "#ca8a04"; c.beginPath(); c.ellipse(x, y, 9 * s + 1.5, 9, 0, 0, 7); c.fill(); c.fillStyle = "#fde047"; c.beginPath(); c.ellipse(x, y, 7 * s + 1, 7, 0, 0, 7); c.fill(); if (s > 0.5) { c.fillStyle = "#a16207"; c.fillRect(x - 1, y - 4, 2, 8); } }
  function canArt(c, x, y, t) { GG.light(c, x, y, 34, "rgb(239,68,68)", 0.3); c.save(); c.translate(x, y + Math.sin(t * 3) * 3); c.fillStyle = "#dc2626"; U.rr(c, -11, -14, 22, 28, 4); c.fill(); c.fillStyle = "#991b1b"; c.fillRect(-11, -4, 22, 4); c.fillStyle = "#fef2f2"; c.font = "bold 12px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("F", 0, 6); c.fillStyle = "#111"; c.fillRect(-4, -19, 8, 5); c.restore(); }
  function finishArch(c, lv, t, gy) {
    const x = lv.finish; c.fillStyle = "#e5e7eb"; c.fillRect(x - 70, gy - 120, 8, 120); c.fillRect(x + 62, gy - 120, 8, 120);
    for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? "#111" : "#fff"; c.fillRect(x - 70 + i * 10, gy - 132 + j * 10 + Math.sin(t * 3 + i * 0.6) * 2, 10, 10); }
    c.fillStyle = "#16a34a"; U.rr(c, x - 44, gy - 160, 88, 22, 6); c.fill(); U.text(c, "FINISH", x, gy - 148, 13, "#fff", "center", 800);
  }

  GG.registerGame({
    id: "trail-rover", title: "Trail Rover", category: "Arcade", tags: ["driving", "physics", "racing", "levels", "cars", "upgrades"],
    desc: "Tough physics driving across 30 wild trails. Watch your fuel, survive rocks, oil and jumps, collect coins to upgrade your rover and earn stars.",
    w: 960, h: 600, fill: 560, ownEsc: true, featured: true, music: "drive",
    howto: {
      goal: "Drive to the finish without landing on your roof, falling into a gap or running out of fuel. Grab red fuel cans to refuel and gold coins to buy upgrades in the Garage. Each level gives up to 3 stars: finish, beat the par time, and collect all 3 bags of litter. Stars unlock new rovers.",
      touch: ["Hold GAS (right) to drive, BRAKE (left) to slow down or reverse", "In the air: GAS tips the nose up, BRAKE tips it down", "Tap ↻ to restart instantly"],
      keys: ["→ or D to drive, ← or A to brake/reverse (in the air → tips the nose up, ← tips it down)", "R to restart, Esc to pause"],
      pad: ["RT / A or stick right to drive, LT / stick left to brake", "Y to restart, Start to pause"],
      tips: ["Oil slicks (purple shimmer) kill your grip, so don't brake on them", "Sharp rocks will flip you at speed: slow down or hop them", "Land with the nose slightly down to keep your speed", "Upgrade Tires and Roll Cage first if you keep flipping"]
    },
    thumb(ctx, w, h, t) {
      const lv = thumbLv || (thumbLv = buildLevel(7)), th = lv.theme, camX = 700 + (t * 60) % 900;
      drawSky(ctx, w, h, th, camX, 400, t);
      const z = h / 300;
      ctx.save(); ctx.scale(z, z); ctx.translate(-camX + w / z / 2, -400 + 210);
      drawGround(ctx, lv, camX - 400, camX + 600, t); drawDeco(ctx, lv, camX - 400, camX + 600, t);
      if (!thumbCar) thumbCar = makeCar("rover", 0, 0);
      const gx = camX + 20; let gy = 400; for (const s of lv.segs) if (!s[4] && s[0] <= gx && s[2] >= gx) { gy = s[1] + (s[3] - s[1]) * (gx - s[0]) / (s[2] - s[0] || 1); break; }
      const c = thumbCar; c.P[0].x = gx - 35; c.P[1].x = gx + 35; c.P[0].y = c.P[1].y = gy - 16; c.P[2].x = gx - 30; c.P[3].x = gx + 24; c.P[2].y = c.P[3].y = gy - 52; c.ang = 0; c.spin = [t * 8, t * 8];
      drawRover(ctx, c, t, false);
      ctx.restore();
    },
    create(canvas, ctx, api) {
      const save = load(), keys = api.keys, fx = GG.FX();
      let scene = "menu", lv = null, car = null, rt = 0, acc = 0, prev = {}, ui = [], focus = 0, overT = 0, result = null, paused = false, pedals = { l: false, r: false }, ptrPed = new Map(), page = 0, runCoins = 0, dust = [], lowFuelT = 0;
      const W = () => api.w, Hh = () => api.h;
      const pressed = (...k) => k.some(x => api.taps.has(x) || (keys[x] && !prev[x]));
      const totalStars = () => Object.values(save.stars).reduce((a, b) => a + b, 0);
      const unlocked = L => L === 1 || (save.stars[L - 1] || 0) > 0;
      const engineOff = () => GG.audio && GG.audio.engine(false);
      function start(L) { lv = buildLevel(L); car = makeCar(save.car, 120, 400 - CARS[save.car].wr - 2, save.up); rt = 0; acc = 0; scene = "drive"; result = null; paused = false; focus = 0; runCoins = 0; dust = []; lowFuelT = 0; }
      function finish(ok, why) {
        if (scene !== "drive") return;
        scene = "result"; overT = 0; focus = 0; engineOff();
        save.coins += runCoins;
        if (!ok) { result = { ok, why, coins: runCoins }; GG.sfx(why === "fuel" ? "lose" : "crash"); fx.shake(10); store(save); return; }
        const got = lv.litter.filter(l => l.got).length, stars = 1 + (rt <= lv.par ? 1 : 0) + (got === lv.litter.length ? 1 : 0);
        const bonus = 40 + lv.L * 8 + (rt <= lv.par ? 30 : 0); save.coins += bonus;
        const prevS = save.stars[lv.L] || 0; save.stars[lv.L] = Math.max(prevS, stars);
        const nb = !save.best[lv.L] || rt < save.best[lv.L]; if (nb) save.best[lv.L] = Math.round(rt * 100) / 100;
        store(save); result = { ok, stars, got, nb, prevS, coins: runCoins, bonus };
        GG.sfx("win"); for (let i = 0; i < stars; i++) setTimeout(() => GG.sfx("star", { pitch: 1 + i * 0.25, gap: 0 }), 400 + i * 250);
        const sc = totalStars() * 100 + Math.max(0, Math.round((lv.par - rt) * 10)); api.score(sc); api.over(sc);
        fx.burst({ x: W() / 2, y: Hh() * 0.3, n: 60, c: ["#fde047", "#4ade80", "#fff", "#f472b6"], sp: 360, life: 1.2, g: 300, shape: "leaf" });
      }
      function input() {
        let v = 0;
        if (keys.arrowright || keys.d || keys[" "] || pedals.r) v += 1;
        if (keys.arrowleft || keys.a || keys.shift || pedals.l) v -= 1;
        const g = GG.gamepad(); if (g) { const r2 = g.buttons[7] && g.buttons[7].value, l2 = g.buttons[6] && g.buttons[6].value; if (r2 > 0.1) v = r2; if (l2 > 0.1) v = -l2; }
        return Math.max(-1, Math.min(1, v));
      }
      const btn = (x, y, w, h, act, o = {}) => ui.push(Object.assign({ x, y, w, h, act }, o));
      const inB = (b, p) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
      const focused = () => ui.filter(b => !b.nf).length - 1 === focus;
      function button(x, y, w, h, label, act, o = {}) {
        btn(x, y, w, h, act, o); const sel = !o.nf && focused();
        ctx.fillStyle = o.dis ? "rgba(0,0,0,.25)" : o.primary ? (sel ? "#86efac" : "#4ade80") : sel ? "rgba(255,255,255,.35)" : "rgba(0,0,0,.5)";
        U.rr(ctx, x, y, w, h, 12); ctx.fill(); if (sel) { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; ctx.stroke(); }
        U.text(ctx, label, x + w / 2, y + h / 2 + 1, o.size || 17, o.dis ? "#9ca3af" : o.primary ? "#052e16" : "#fff", "center", 800);
      }
      const offPtr = GG.pointer(canvas, api, {
        down(p, e) {
          if (scene === "drive" && !paused) { const b = [...ui].reverse().find(b => inB(b, p)); if (b && b.nf) { b.act(); return; } const side = p.x < W() / 2 ? "l" : "r"; ptrPed.set(e.pointerId, side); pedals[side] = true; return; }
          const b = [...ui].reverse().find(b => inB(b, p)); if (b) { GG.sfx("click"); b.act(); }
        },
        move(p, e) {
          if (ptrPed.has(e.pointerId)) { const side = p.x < W() / 2 ? "l" : "r"; if (ptrPed.get(e.pointerId) !== side) { ptrPed.set(e.pointerId, side); recompute(); } return; }
          if (e.pointerType === "mouse") { const i = ui.filter(b => !b.nf).findIndex(b => inB(b, p)); if (i >= 0) focus = i; }
        },
        up(p, e) { if (ptrPed.has(e.pointerId)) { ptrPed.delete(e.pointerId); recompute(); } }
      });
      function recompute() { const v = [...ptrPed.values()]; pedals.l = v.includes("l"); pedals.r = v.includes("r"); }
      const onVis = () => { if (document.hidden && scene === "drive") { paused = true; engineOff(); } };
      document.addEventListener("visibilitychange", onVis);
      function navKeys() {
        const sel = ui.filter(b => !b.nf); if (!sel.length) return;
        if (pressed("arrowdown", "arrowright", "s", "d", "tab")) focus = (focus + 1) % sel.length;
        if (pressed("arrowup", "arrowleft", "w", "a")) focus = (focus - 1 + sel.length) % sel.length;
        focus = Math.min(focus, sel.length - 1);
        if (pressed(" ", "enter")) { GG.sfx("click"); sel[focus].act(); }
      }
      function groundAt(x) { for (const s of lv.segs) if (!s[4] && s[0] <= x && s[2] >= x) return s[1] + (s[3] - s[1]) * (x - s[0]) / ((s[2] - s[0]) || 1); return 400; }

      function drawDrive(t, dt) {
        const w = W(), h = Hh(), th = lv.theme, P = car.P;
        const cx = (P[0].x + P[1].x) / 2, cy = (P[0].y + P[1].y) / 2;
        const z = Math.min(1.2, Math.max(0.6, Math.min(w / 880, h / 520)));
        drawSky(ctx, w, h, th, cx, cy, t);
        fx.begin(ctx, dt);
        ctx.save(); ctx.translate(w * (h > w ? 0.38 : 0.34), h * 0.56); ctx.scale(z, z); ctx.translate(-cx, -cy);
        const vx0 = cx - w * 0.5 / z, vx1 = cx + w / z;
        drawGround(ctx, lv, vx0, vx1, t); drawDeco(ctx, lv, vx0, vx1, t);
        finishArch(ctx, lv, t, groundAt(lv.finish));
        lv.coins.forEach(c => { if (!c.got && c.x > vx0 && c.x < vx1) coinArt(ctx, c.x, c.y, t); });
        lv.cans.forEach(c => { if (!c.got && c.x > vx0 && c.x < vx1) canArt(ctx, c.x, c.y, t); });
        lv.litter.forEach(l => { if (l.got) return; const y = l.y + Math.sin(t * 3 + l.x) * 4; GG.light(ctx, l.x, y, 30, "rgb(253,224,71)", 0.3); ctx.font = "24px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🛍️", l.x, y); });
        for (const d of dust) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy -= 10 * dt; ctx.globalAlpha = Math.max(0, 0.5 * (1 - d.t / d.life)); ctx.fillStyle = d.c; ctx.beginPath(); ctx.arc(d.x, d.y, d.r * (1 + d.t * 1.5), 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1; dust = dust.filter(d => d.t < d.life);
        drawRover(ctx, car, t, th.night);
        fx.draw(ctx, dt);
        ctx.restore();
        if (th.night) { ctx.fillStyle = "rgba(2,6,23,.25)"; ctx.fillRect(0, 0, w, h); }
        GG.vignette(ctx, w, h, 0.35);
        fx.end(ctx, w, h, dt);
        const prog = Math.max(0, Math.min(1, cx / lv.finish));
        ctx.fillStyle = "rgba(0,0,0,.35)"; U.rr(ctx, w * 0.22, 12, w * 0.56, 8, 4); ctx.fill(); ctx.fillStyle = "#4ade80"; U.rr(ctx, w * 0.22, 12, w * 0.56 * prog, 8, 4); ctx.fill();
        U.text(ctx, `Level ${lv.L}`, 14, 18, 15, "#fff", "left", 800);
        U.text(ctx, `${rt.toFixed(1)}s`, w / 2, 40, 22, rt <= lv.par ? "#fff" : "#fca5a5", "center", 800);
        U.text(ctx, `par ${lv.par}s · 🛍️ ${lv.litter.filter(l => l.got).length}/3 · 🌿 ${runCoins}`, w / 2, 62, 12, "rgba(255,255,255,.9)", "center", 700);
        const fr = car.fuel / car.spec.fuelMax, fw = Math.min(150, w * 0.28), fxp = w - fw - 16, fy = 74;
        ctx.fillStyle = "rgba(0,0,0,.45)"; U.rr(ctx, fxp - 30, fy - 5, fw + 36, 22, 8); ctx.fill();
        U.text(ctx, "⛽", fxp - 16, fy + 6, 14, "#fff", "center");
        ctx.fillStyle = fr < 0.25 ? (Math.sin(t * 10) > 0 ? "#ef4444" : "#7f1d1d") : fr < 0.5 ? "#f59e0b" : "#22c55e"; U.rr(ctx, fxp, fy, Math.max(0, fw * fr), 12, 5); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 1; U.rr(ctx, fxp, fy, fw, 12, 5); ctx.stroke();
        if (car.fuel <= 0) U.text(ctx, "Out of fuel!", w / 2, h * 0.3, 22, "#fca5a5", "center", 800);
        button(10, 34, 44, 40, "II", () => { paused = true; engineOff(); }, { nf: 1, size: 15 });
        button(60, 34, 44, 40, "↻", () => start(lv.L), { nf: 1, size: 20 });
        const touch = matchMedia("(pointer:coarse)").matches, ps = Math.min(110, h * 0.2), py = h - ps - 16;
        if (touch || pedals.l || pedals.r) [["l", 16, "#ef4444", "◀", "BRAKE"], ["r", w - ps - 16, "#22c55e", "▶", "GAS"]].forEach(([k, x, col, ic, lb]) => { ctx.globalAlpha = pedals[k] ? 0.88 : 0.45; ctx.fillStyle = col; U.rr(ctx, x, py + (pedals[k] ? 3 : 0), ps, ps, 22); ctx.fill(); ctx.globalAlpha = 1; U.text(ctx, lb, x + ps / 2, py + ps * 0.72, 13, "#fff", "center", 800); U.text(ctx, ic, x + ps / 2, py + ps * 0.38, 28, "#fff", "center", 800); });
        if (rt < 3 && lv.L === 1) U.text(ctx, touch ? "Hold GAS to drive · watch your fuel!" : "→ to drive, ← to brake · watch your fuel!", w / 2, h * 0.3, 15, "#fff", "center", 800);
        if (paused) {
          ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(0, 0, w, h);
          U.text(ctx, "Paused", w / 2, h / 2 - 90, 30, "#fff", "center", 800);
          const bw = Math.min(260, w - 40);
          button((w - bw) / 2, h / 2 - 50, bw, 48, "Resume", () => paused = false, { primary: 1 });
          button((w - bw) / 2, h / 2 + 8, bw, 44, "Restart level", () => start(lv.L));
          button((w - bw) / 2, h / 2 + 62, bw, 44, "Levels", () => { scene = "levels"; focus = 0; });
        }
      }
      function drawResult(t, dt) {
        drawDrive(t, 0); overT += dt;
        const w = W(), h = Hh(), pw = Math.min(390, w - 30), ph = result.ok ? 320 : 250, x = (w - pw) / 2, y = Math.max(20, (h - ph) / 2);
        ctx.fillStyle = `rgba(0,0,0,${Math.min(0.55, overT)})`; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "rgba(10,18,12,.95)"; U.rr(ctx, x, y, pw, ph, 18); ctx.fill(); ctx.strokeStyle = result.ok ? "#4ade80" : "#f87171"; ctx.lineWidth = 2; ctx.stroke();
        if (result.ok) {
          U.text(ctx, "Trail complete!", w / 2, y + 36, 26, "#86efac", "center", 800);
          for (let i = 0; i < 3; i++) { const on = i < result.stars, sc = Math.min(1, Math.max(0, (overT - 0.3 - i * 0.25) * 4)); ctx.save(); ctx.translate(w / 2 + (i - 1) * 64, y + 92); ctx.scale(sc, sc); ctx.font = "46px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.globalAlpha = on ? 1 : 0.25; ctx.fillText("⭐", 0, 0); ctx.restore(); }
          ctx.globalAlpha = 1;
          U.text(ctx, `⏱ ${rt.toFixed(2)}s ${rt <= lv.par ? "✓" : "✗"} par ${lv.par}s   🛍️ ${result.got}/3`, w / 2, y + 146, 14, "#e5e7eb", "center", 700);
          U.text(ctx, `🌿 +${result.coins + result.bonus} coins  (you have ${save.coins})`, w / 2, y + 170, 13, "#fde047", "center", 800);
          if (result.nb) U.text(ctx, "New best time!", w / 2, y + 192, 12, "#86efac", "center", 800);
          const nextOk = lv.L < LEVELS, bw3 = (pw - 60) / 3;
          button(x + 20, y + 210, pw - 40, 46, nextOk ? "Next level ▶" : "All trails done! 🎉", () => nextOk ? start(lv.L + 1) : (scene = "levels"), { primary: 1 });
          button(x + 20, y + 264, bw3, 40, "↻ Retry", () => start(lv.L), { size: 14 });
          button(x + 30 + bw3, y + 264, bw3, 40, "🔧 Garage", () => { scene = "garage"; focus = 0; }, { size: 14 });
          button(x + 40 + 2 * bw3, y + 264, bw3, 40, "Levels", () => { scene = "levels"; focus = 0; }, { size: 14 });
        } else {
          const msgs = { flip: ["Flipped over!", "Keep the roof off the ground: tilt in the air"], fall: ["Lost the rover!", "Too far! Watch your speed over gaps"], fuel: ["Out of fuel!", "Grab the red fuel cans, or upgrade your Fuel Tank"] };
          const [m1, m2] = msgs[result.why] || msgs.flip;
          U.text(ctx, m1, w / 2, y + 44, 26, "#fca5a5", "center", 800);
          U.text(ctx, m2, w / 2, y + 76, 13, "#e5e7eb", "center", 600);
          U.text(ctx, `🌿 +${result.coins} coins kept`, w / 2, y + 102, 13, "#fde047", "center", 800);
          button(x + 20, y + 124, pw - 40, 48, "↻ Try again", () => start(lv.L), { primary: 1 });
          button(x + 20, y + 182, (pw - 50) / 2, 42, "🔧 Garage", () => { scene = "garage"; focus = 0; }, { size: 15 });
          button(x + 30 + (pw - 50) / 2, y + 182, (pw - 50) / 2, 42, "Levels", () => { scene = "levels"; focus = 0; }, { size: 15 });
        }
      }
      function backdrop(t) { const lv1 = thumbLv || (thumbLv = buildLevel(7)), camX = 300 + t * 70 % 900, w = W(), h = Hh(); drawSky(ctx, w, h, lv1.theme, camX, 400, t); const z = Math.min(1.2, h / 520); ctx.save(); ctx.translate(0, h * 0.25); ctx.scale(z, z); ctx.translate(-camX + w / z * 0.3, -300); drawGround(ctx, lv1, camX - w, camX + w * 2, t); drawDeco(ctx, lv1, camX - w, camX + w * 2, t); ctx.restore(); ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(0, 0, w, h); }
      function drawMenu(t) {
        const w = W(), h = Hh(); backdrop(t);
        U.text(ctx, "TRAIL ROVER", w / 2, h * 0.18, Math.min(64, w / 8), "#fff", "center", 800);
        U.text(ctx, "Clean up the wilds, one tough trail at a time", w / 2, h * 0.18 + 40, Math.min(16, w / 26), "#e5e7eb", "center", 600);
        const bw = Math.min(300, w - 40), next = (() => { for (let L = 1; L <= LEVELS; L++) if (!save.stars[L]) return L; return LEVELS; })();
        button((w - bw) / 2, h * 0.38, bw, 54, `▶ Play level ${next}`, () => start(next), { primary: 1, size: 20 });
        button((w - bw) / 2, h * 0.38 + 64, bw, 46, "🗺️ Choose level", () => { scene = "levels"; focus = 0; page = Math.floor((next - 1) / 15); });
        button((w - bw) / 2, h * 0.38 + 120, bw, 46, "🔧 Garage & upgrades", () => { scene = "garage"; focus = 0; });
        U.text(ctx, `⭐ ${totalStars()} / ${LEVELS * 3}    🌿 ${save.coins}`, w / 2, h * 0.38 + 196, 16, "#fde047", "center", 800);
      }
      function drawLevels(t) {
        const w = W(), h = Hh(); backdrop(t);
        U.text(ctx, "Choose a trail", w / 2, 36, 24, "#fff", "center", 800);
        U.text(ctx, `⭐ ${totalStars()} / ${LEVELS * 3}`, w / 2, 62, 14, "#fde047", "center", 800);
        const cols = w > h ? 5 : 3, per = 15, rows = Math.ceil(per / cols), cs = Math.min(110, (w - 40) / cols - 10, (h - 190) / rows - 10), x0 = (w - cols * (cs + 10) + 10) / 2;
        for (let i = 0; i < per; i++) {
          const L = page * per + i + 1; if (L > LEVELS) break;
          const x = x0 + (i % cols) * (cs + 10), y = 84 + Math.floor(i / cols) * (cs + 10), open = unlocked(L), st = save.stars[L] || 0, th = THEMES[Math.floor((L - 1) / 6) % THEMES.length];
          btn(x, y, cs, cs, () => { if (open) start(L); });
          const sel = focused(), g = ctx.createLinearGradient(0, y, 0, y + cs); g.addColorStop(0, open ? th.sky[0] : "#27272a"); g.addColorStop(1, open ? th.hill : "#18181b"); ctx.fillStyle = g; U.rr(ctx, x, y, cs, cs, 14); ctx.fill();
          ctx.strokeStyle = sel ? "#fde047" : "rgba(255,255,255,.2)"; ctx.lineWidth = sel ? 3 : 1.5; ctx.stroke();
          U.text(ctx, open ? String(L) : "🔒", x + cs / 2, y + cs * 0.42, cs * 0.32, "#fff", "center", 800);
          if (open) U.text(ctx, "★".repeat(st) + "☆".repeat(3 - st), x + cs / 2, y + cs * 0.78, cs * 0.16, "#fde047", "center", 800);
        }
        const by = h - 56;
        if (page > 0) button(16, by, 80, 42, "◀", () => { page--; focus = 0; }, { nf: 1 });
        if ((page + 1) * per < LEVELS) button(w - 96, by, 80, 42, "▶", () => { page++; focus = 0; }, { nf: 1 });
        button(w / 2 - 70, by, 140, 42, "← Back", () => { scene = "menu"; focus = 0; }, { size: 15 });
      }
      function drawGarage(t) {
        const w = W(), h = Hh(); backdrop(t);
        U.text(ctx, "🔧 Garage", w / 2, 34, 26, "#fff", "center", 800);
        U.text(ctx, `🌿 ${save.coins} coins · ⭐ ${totalStars()} stars`, w / 2, 60, 14, "#fde047", "center", 800);
        const ids = Object.keys(CARS), horiz = w > 700, cw = horiz ? Math.min(230, (w - 60) / 3) : Math.min(150, (w - 40) / 3), chh = horiz ? 150 : 120;
        ids.forEach((id, i) => {
          const c = CARS[id], x = (w - 3 * cw - 20) / 2 + i * (cw + 10), y = 76, open = totalStars() >= c.need, cur = save.car === id;
          btn(x, y, cw, chh, () => { if (open) { save.car = id; store(save); } });
          const sel = focused();
          ctx.fillStyle = cur ? "rgba(22,101,52,.75)" : "rgba(0,0,0,.5)"; U.rr(ctx, x, y, cw, chh, 14); ctx.fill(); if (sel) { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; ctx.stroke(); }
          const demo = makeCar(id, 0, 0, save.up); demo.spin = [t * 5, t * 5]; const sc = horiz ? 1.2 : 0.85;
          ctx.save(); ctx.translate(x + cw / 2, y + (horiz ? 66 : 52)); ctx.scale(sc, sc); drawRover(ctx, demo, t, false); ctx.restore();
          U.text(ctx, c.n, x + cw / 2, y + chh - 40, horiz ? 15 : 12, "#fff", "center", 800);
          U.text(ctx, cur ? "✓ Driving" : open ? (horiz ? c.desc : "Tap to drive") : `🔒 ${c.need} ⭐`, x + cw / 2, y + chh - 18, horiz ? 11 : 10, cur ? "#86efac" : open ? "#d1d5db" : "#fca5a5", "center", 700);
        });
        const uy = 76 + chh + 14, uw = Math.min(w - 30, 640), ux = (w - uw) / 2, rh = Math.max(40, Math.min(52, (h - uy - 70) / UPG.length - 6));
        UPG.forEach(([id, icon, n, d, max], i) => {
          const lvl = save.up[id] || 0, cost = UPCOST[lvl], y = uy + i * (rh + 6), maxed = lvl >= max, can = !maxed && save.coins >= cost;
          btn(ux, y, uw, rh, () => { if (can) { save.coins -= cost; save.up[id] = lvl + 1; store(save); GG.sfx("coin"); } });
          const sel = focused();
          ctx.fillStyle = "rgba(0,0,0,.55)"; U.rr(ctx, ux, y, uw, rh, 12); ctx.fill(); if (sel) { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; ctx.stroke(); }
          ctx.font = `${rh * 0.5}px serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(icon, ux + 28, y + rh / 2);
          U.text(ctx, n, ux + 54, y + rh * 0.34, 15, "#fff", "left", 800); U.text(ctx, d, ux + 54, y + rh * 0.7, 11, "#9ca3af", "left", 500);
          const pipX = ux + uw * 0.5; for (let k = 0; k < max; k++) { ctx.fillStyle = k < lvl ? "#4ade80" : "rgba(255,255,255,.15)"; U.rr(ctx, pipX + k * 14, y + rh / 2 - 5, 10, 10, 3); ctx.fill(); }
          U.text(ctx, maxed ? "MAX" : `🌿 ${cost}`, ux + uw - 14, y + rh / 2, 14, maxed ? "#4ade80" : can ? "#fde047" : "#6b7280", "right", 800);
        });
        button(w / 2 - 70, h - 54, 140, 42, "← Back", () => { scene = "menu"; focus = 0; }, { size: 15 });
      }

      api.loop((dt, t) => {
        ui = [];
        let skip = false;
        if (scene === "drive" && !paused) {
          if (pressed("escape", "p", "enter")) { paused = true; skip = true; focus = 0; engineOff(); }
          else if (pressed("r", "k")) start(lv.L);
          else {
            const inp = input();
            acc += dt; let n = 0;
            while (acc >= H && n < 10) { acc -= H; n++; stepCar(lv, car, inp); rt += H; if (car.crashed) break; }
            const P = car.P, cx = (P[0].x + P[1].x) / 2, cy = (P[0].y + P[2].y) / 2, vx = (P[0].x - P[0].px) / H;
            if (car.land > 0) { GG.sfx("hit", { pitch: 0.5 }); fx.shake(3 + car.land * 8); for (let i = 0; i < 2; i++) for (let k = 0; k < 6; k++) dust.push({ x: P[i].x, y: P[i].y + P[i].r, vx: (Math.random() - 0.5) * 140, vy: -Math.random() * 60, r: 4, t: 0, life: 0.6, c: lv.theme.dirt[0] }); car.land = 0; }
            if (car.ground && Math.abs(vx) > 150 && Math.random() < 0.5) dust.push({ x: P[0].x, y: P[0].y + P[0].r - 2, vx: -vx * 0.15, vy: -20, r: 3, t: 0, life: 0.5, c: lv.theme.n === "Snow" ? "#f8fafc" : "#a8a29e" });
            if (inp > 0 && car.fuel > 0 && Math.random() < 0.4) { const a = car.ang; dust.push({ x: cx - Math.cos(a) * 46, y: cy - Math.sin(a) * 46 + 8, vx: -Math.cos(a) * 40, vy: -15, r: 3, t: 0, life: 0.7, c: "rgba(120,120,120,.8)" }); }
            if (GG.audio) GG.audio.engine(true, Math.min(1, Math.abs(vx) / car.spec.sp * 0.8 + (inp > 0 && car.fuel > 0 ? 0.3 : 0)));
            lv.coins.forEach(c => { if (!c.got && Math.hypot(c.x - cx, c.y - cy) < 40) { c.got = true; runCoins += 5; GG.sfx("coin", { gap: 30 }); } });
            lv.cans.forEach(c => { if (!c.got && Math.hypot(c.x - cx, c.y - cy) < 46) { c.got = true; car.fuel = car.spec.fuelMax; GG.sfx("pickup"); fx.text(c.x, c.y - 20, "FUEL!", "#86efac", 18); } });
            lv.litter.forEach(l => { if (!l.got && Math.hypot(l.x - cx, l.y - cy) < 46) { l.got = true; GG.sfx("star"); fx.text(l.x, l.y - 20, "+🛍️", "#fde047", 18); fx.burst({ x: l.x, y: l.y, n: 14, c: ["#fde047", "#fff"], sp: 160, life: 0.5 }); } });
            if (car.fuel <= 0 && Math.abs(vx) < 6 && car.ground) { lowFuelT += dt; if (lowFuelT > 1.2) finish(false, "fuel"); } else lowFuelT = 0;
            if (car.crashed) finish(false, "flip");
            else if (P[0].y > lv.maxY + 500) finish(false, "fall");
            else if (cx > lv.finish) finish(true);
          }
        } else if (scene === "drive" && paused && pressed("escape", "p")) { paused = false; skip = true; }
        if (scene !== "drive" || paused) engineOff();
        ctx.clearRect(0, 0, W(), Hh());
        if (scene === "menu") drawMenu(t);
        else if (scene === "levels") drawLevels(t);
        else if (scene === "garage") drawGarage(t);
        else if (scene === "drive") drawDrive(t, dt);
        else if (scene === "result") drawResult(t, dt);
        if ((scene !== "drive" || paused) && !skip) {
          navKeys();
          if (scene !== "menu" && scene !== "result" && pressed("escape", "shift")) { scene = "menu"; focus = 0; }
          if (scene === "result" && pressed("r", "k")) start(lv.L);
        }
        prev = Object.assign({}, keys);
      });
      return { destroy() { offPtr(); document.removeEventListener("visibilitychange", onVis); engineOff(); } };
    }
  });
  let thumbLv = null, thumbCar = null;
  GG._trailRover = { buildLevel, makeCar, stepCar, CARS, SEEDS, PARS };
})();
