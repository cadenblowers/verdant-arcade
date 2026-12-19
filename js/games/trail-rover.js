/* Trail Rover — a physics driving game (in the spirit of Drive Mad / Hill Climb).
 * Drive a solar rover across 30 hand-tuned wild trails: hills, jumps, gaps, stairs and
 * low tunnels. Don't land on your roof. Pick up litter, beat par times, earn stars,
 * unlock new rovers. Fills the screen; touch pedals, keyboard and controller. */
(function () {
  const U = GG.util, TAU = Math.PI * 2;
  const SAVE = "va_trailrover", LEVELS = 30, G = 1150, H = 1 / 120;
  const load = () => { try { return Object.assign({ stars: {}, best: {}, car: "rover", sound: 1 }, JSON.parse(localStorage.getItem(SAVE) || "{}")); } catch (e) { return { stars: {}, best: {}, car: "rover", sound: 1 }; } };
  const store = s => { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch (e) {} };
  const CARS = {
    rover: { n: "Solar Rover", wr: 15, wb: 70, ht: 30, sp: 520, acc: 1500, air: 1.9, grip: 0.9, need: 0, col: "#16a34a", col2: "#86efac", desc: "Balanced and steady" },
    monster: { n: "Mud Monster", wr: 22, wb: 74, ht: 34, sp: 470, acc: 1900, air: 1.6, grip: 1, need: 15, col: "#b45309", col2: "#fcd34d", desc: "Huge wheels, climbs anything" },
    buggy: { n: "Dune Buggy", wr: 13, wb: 62, ht: 24, sp: 660, acc: 1600, air: 2.4, grip: 0.85, need: 40, col: "#2563eb", col2: "#93c5fd", desc: "Light and very fast" }
  };
  const THEMES = [
    { n: "Meadow", sky: ["#7dd3fc", "#e0f2fe"], hill: "#4d7c0f", hill2: "#365314", dirt: ["#78350f", "#451a03"], grass: "#4ade80" },
    { n: "Autumn", sky: ["#fdba74", "#fef3c7"], hill: "#9a3412", hill2: "#7c2d12", dirt: ["#7c2d12", "#3b0a03"], grass: "#f59e0b" },
    { n: "Canyon", sky: ["#fca5a5", "#ffedd5"], hill: "#b45309", hill2: "#92400e", dirt: ["#c2410c", "#7c2d12"], grass: "#fdba74" },
    { n: "Snow", sky: ["#bfdbfe", "#f8fafc"], hill: "#94a3b8", hill2: "#64748b", dirt: ["#475569", "#1e293b"], grass: "#f8fafc" },
    { n: "Night", sky: ["#1e1b4b", "#312e81"], hill: "#1e293b", hill2: "#0f172a", dirt: ["#3f3f46", "#18181b"], grass: "#a3e635" }
  ];

  /* ---------------- level generation (seeded, so every level is always the same) ---------------- */
  // layouts and par times verified by a simulated careful driver (every level is beatable)
  const SEEDS = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 6, 0, 17, 1, 18, 13, 37, 36, 31, 56, 58, 82, 16, 157];
  const PARS = [0, 10, 8, 11, 12, 14, 13, 16, 14, 17, 17, 17, 18, 21, 20, 20, 22, 25, 25, 25, 28, 28, 26, 31, 30, 31, 31, 29, 29, 34, 34];
  function buildLevel(L, off) {
    const r = GG.seeded(L * 7919 + 13 + (off != null ? off : SEEDS[L] || 0) * 101), rr = (a, b) => a + r() * (b - a);
    const chunks = [], ceil = [], litter = [], feat = [];
    let x = 0, y = 400, cur = [[-400, 400], [0, 400]];
    const pt = (nx, ny) => { cur.push([nx, ny]); x = nx; y = ny; };
    const flat = len => { for (let i = 1; i <= Math.ceil(len / 40); i++) pt(x + len / Math.ceil(len / 40), y); };
    const curve = (len, f) => { const x0 = x, y0 = y, n = Math.ceil(len / 18); for (let i = 1; i <= n; i++) pt(x0 + len * i / n, y0 + f(i / n)); };
    const diff = Math.min(1, (L - 1) / 26);
    const amp = 40 + diff * 90;
    const addLitter = (lx, ly) => litter.push({ x: lx, y: ly, got: false });
    flat(380);
    const feats = ["hills", "bumps", "valley"];
    if (L >= 2) feats.push("ramp"); if (L >= 3) feats.push("gap"); if (L >= 5) feats.push("stairs"); if (L >= 7) feats.push("tunnel"); if (L >= 9) feats.push("steep"); if (L >= 12) feats.push("gap", "drop"); if (L >= 16) feats.push("kicker", "steep");
    const nF = 4 + Math.floor(L * 0.45);
    let last = "";
    for (let i = 0; i < nF; i++) {
      let f = feats[Math.floor(r() * feats.length)]; if (f === last) f = feats[Math.floor(r() * feats.length)]; last = f;
      const lx = x; feat.push([f, Math.round(x)]);
      switch (f) {
        case "hills": { const n = 1 + Math.floor(r() * 2), a = rr(0.5, 1) * amp, len = rr(280, 420); for (let k = 0; k < n; k++) curve(len, t => -Math.sin(t * Math.PI) * a); addLitter(lx + len / 2, y - a - 40); break; }
        case "bumps": { const n = 3 + Math.floor(r() * 3), a = rr(12, 22 + diff * 14); for (let k = 0; k < n; k++) curve(90, t => -Math.sin(t * Math.PI) * a); break; }
        case "valley": { const d = rr(0.6, 1.1) * amp, len = rr(380, 560); curve(len, t => Math.sin(t * Math.PI) * d); addLitter(lx + len / 2, y + d - 36); break; }
        case "ramp": { const h = rr(40, 70 + diff * 50), len = rr(170, 230); curve(len, t => -t * t * h); flat(40); curve(len * 1.6, t => h * (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t))); addLitter(lx + len + 120, y - h - 70); break; }
        case "kicker": { const h = rr(60, 100), len = 150; curve(len, t => -t * t * h); const gx = x, gy = y; chunks.push(cur); x = gx + rr(160, 230); y = gy + h + rr(10, 40); cur = [[x, y]]; addLitter(gx + (x - gx) / 2, gy - 60); curve(320, t => t * t * (3 - 2 * t) * 70); flat(160); break; }
        case "gap": { const h = rr(35, 55 + diff * 25), len = 160; curve(len, t => -t * t * h); flat(20); const gx = x, gy = y, gw = rr(90, 120 + diff * 70); chunks.push(cur); x = gx + gw; y = gy + rr(25, 55); cur = [[x, y]]; addLitter(gx + gw / 2, gy - 55 - gw * 0.15); curve(260, t => t * t * (3 - 2 * t) * 50); flat(140); break; }
        case "stairs": { const n = 3 + Math.floor(r() * 3), up = r() < 0.5, dy = rr(14, 20); for (let k = 0; k < n; k++) { if (up) { curve(26, t => -t * dy); flat(70); } else { flat(70); pt(x + 4, y + dy); } } flat(80); break; }
        case "tunnel": { const len = rr(420, 620), hgt = rr(108, 124) - diff * 6, sx = x; flat(len); const cy = y - hgt; ceil.push([[sx - 20, cy - 400], [sx - 20, cy - 20], [sx + 20, cy], [sx + len - 20, cy], [sx + len + 20, cy - 20], [sx + len + 20, cy - 400]]); addLitter(sx + len / 2, y - 38); break; }
        case "steep": { const h = rr(100, 150 + diff * 60), len = h * rr(1.9, 2.3); curve(len, t => -(t * t * (3 - 2 * t)) * h); flat(70); curve(len * 1.3, t => (t * t * (3 - 2 * t)) * h * 0.9); addLitter(lx + len + 35, y - h * 0.1 - 50); break; }
        case "drop": { flat(60); const d = rr(90, 140); curve(d * 2.6, t => t * t * (3 - 2 * t) * d); flat(120); break; }
      }
      flat(rr(60, 140));
    }
    flat(220); const finish = x; flat(500);
    chunks.push(cur);
    while (litter.length > 3) litter.splice(Math.floor(r() * litter.length), 1);
    // segments + bucket grid for fast collision
    const segs = [];
    chunks.forEach(c => { for (let i = 0; i < c.length - 1; i++) segs.push([c[i][0], c[i][1], c[i + 1][0], c[i + 1][1], 0]); });
    ceil.forEach(c => { for (let i = 0; i < c.length - 1; i++) segs.push([c[i][0], c[i][1], c[i + 1][0], c[i + 1][1], 1]); });
    const grid = new Map();
    segs.forEach(s => { const a = Math.floor(Math.min(s[0], s[2]) / 100) - 1, b = Math.floor(Math.max(s[0], s[2]) / 100) + 1; for (let k = a; k <= b; k++) { if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); } });
    const par = PARS[L] || Math.round(finish / 260);
    let maxY = 0; chunks.forEach(c => c.forEach(p => maxY = Math.max(maxY, p[1])));
    return { L, feat, chunks, ceil, segs, grid, finish, litter, par, maxY, theme: THEMES[Math.floor((L - 1) / 6) % THEMES.length] };
  }

  /* ---------------- physics (Verlet particles + constraints) ---------------- */
  function makeCar(type, x, y) {
    const c = CARS[type], hw = c.wb / 2, P = [
      { x: x - hw, y: y, r: c.wr, w: 1 }, { x: x + hw, y: y, r: c.wr, w: 1 },
      { x: x - hw * 0.85, y: y - c.ht - c.wr * 0.4, r: 7, w: 0 }, { x: x + hw * 0.7, y: y - c.ht - c.wr * 0.4, r: 7, w: 0 }
    ];
    P.forEach(p => { p.px = p.x; p.py = p.y; p.c = null; });
    const K = []; const link = (a, b, k) => K.push({ a, b, d: Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y), k });
    link(0, 1, 1); link(2, 3, 1); link(0, 2, 0.4); link(1, 3, 0.4); link(0, 3, 0.4); link(1, 2, 0.4);
    return { type, spec: c, P, K, spin: [0, 0], crashed: false, air: 0 };
  }
  function collide(lv, p) {
    p.c = null;
    const k = Math.floor(p.x / 100), list = lv.grid.get(k); if (!list) return;
    for (const s of list) {
      const dx = s[2] - s[0], dy = s[3] - s[1], l2 = dx * dx + dy * dy || 1;
      let t = ((p.x - s[0]) * dx + (p.y - s[1]) * dy) / l2; t = Math.max(0, Math.min(1, t));
      const cx = s[0] + dx * t, cy = s[1] + dy * t, ox = p.x - cx, oy = p.y - cy, d = Math.hypot(ox, oy);
      if (d < p.r && d > 0.0001) {
        let nx = ox / d, ny = oy / d;
        p.x += nx * (p.r - d); p.y += ny * (p.r - d);
        if (!p.c || ny < p.c.ny) p.c = { nx, ny, ceil: s[4] };
      }
    }
  }
  function stepCar(lv, car, input) {
    const c = car.spec, P = car.P;
    for (const p of P) { const vx = (p.x - p.px) * 0.9995, vy = (p.y - p.py) * 0.9995; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + G * H * H; }
    for (let it = 0; it < 8; it++) {
      for (const k of car.K) { const a = P[k.a], b = P[k.b], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, diff = (d - k.d) / d * 0.5 * k.k; a.x += dx * diff; a.y += dy * diff; b.x -= dx * diff; b.y -= dy * diff; }
      for (const p of P) collide(lv, p);
    }
    let ground = 0;
    for (let i = 0; i < 2; i++) {
      const p = P[i]; if (!p.c) continue; ground++;
      const n = p.c, tx = -n.ny, ty = n.nx;
      let vx = (p.x - p.px) / H, vy = (p.y - p.py) / H;
      const vn = vx * n.nx + vy * n.ny; if (vn < 0) { vx -= vn * n.nx; vy -= vn * n.ny; }
      let vt = vx * tx + vy * ty, target, acc = c.acc;
      if (input > 0) target = c.sp; else if (input < 0) { target = vt > 30 ? 0 : -c.sp * 0.45; acc = vt > 30 ? c.acc * 2.2 : c.acc * 0.8; } else { target = vt * 0.985; acc = 9999; }
      const dv = Math.max(-acc * H, Math.min(acc * H, target - vt)) * c.grip;
      vx += tx * dv; vy += ty * dv;
      p.px = p.x - vx * H; p.py = p.y - vy * H;
    }
    for (let i = 2; i < 4; i++) if (P[i].c) {
      // only a crash when the rover is really on its roof/side, not when it just scrapes a corner
      const ux = Math.sin(car.ang || 0), uy = -Math.cos(car.ang || 0), n = P[i].c;
      if (n.ceil || ux * n.nx + uy * n.ny < 0.25) car.crashed = true;
    }
    // air control: rotate the rover around its middle
    car.airT = ground ? 0 : (car.airT || 0) + H;
    if (!ground && input && car.airT > 0.18) {
      const cx = (P[0].x + P[1].x + P[2].x + P[3].x) / 4, cy = (P[0].y + P[1].y + P[2].y + P[3].y) / 4, a = -input * c.air * H, ca = Math.cos(a), sa = Math.sin(a);
      for (const p of P) { for (const k of ["", "p"]) { const X = p[k + "x"] - cx, Y = p[k + "y"] - cy; p[k + "x"] = cx + X * ca - Y * sa; p[k + "y"] = cy + X * sa + Y * ca; } }
    }
    car.ground = ground;
    for (let i = 0; i < 2; i++) { const p = P[i]; car.spin[i] += ((p.x - p.px) * Math.cos(car.ang || 0) + (p.y - p.py) * Math.sin(car.ang || 0)) / p.r; }
    car.ang = Math.atan2(P[1].y - P[0].y, P[1].x - P[0].x);
  }

  /* ---------------- art ---------------- */
  function drawRover(c, car, flash) {
    const P = car.P, s = car.spec, a = car.ang, mx = (P[0].x + P[1].x) / 2, my = (P[0].y + P[1].y) / 2;
    // suspension struts
    c.strokeStyle = "#374151"; c.lineWidth = 4;
    [[0, 2], [1, 3]].forEach(([w, t]) => { c.beginPath(); c.moveTo(P[w].x, P[w].y); c.lineTo((P[t].x * 0.6 + P[w].x * 0.4), (P[t].y * 0.6 + P[w].y * 0.4)); c.stroke(); });
    c.save(); c.translate(mx, my); c.rotate(a);
    const bw = s.wb + s.wr * 1.2, by = -s.wr * 0.4 - s.ht * 0.55;
    c.fillStyle = "rgba(0,0,0,.25)"; U.rr(c, -bw / 2 + 2, by - s.ht * 0.45 + 3, bw, s.ht * 0.75, 7); c.fill();
    c.fillStyle = flash ? "#fff" : s.col; U.rr(c, -bw / 2, by - s.ht * 0.45, bw, s.ht * 0.75, 7); c.fill();
    c.fillStyle = "#1e3a8a"; c.fillRect(-bw * 0.42, by - s.ht * 0.45 - 5, bw * 0.55, 5);
    c.strokeStyle = "#93c5fd"; c.lineWidth = 1; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(-bw * 0.42 + i * bw * 0.11, by - s.ht * 0.45 - 5); c.lineTo(-bw * 0.42 + i * bw * 0.11, by - s.ht * 0.45); c.stroke(); }
    c.fillStyle = s.col2; U.rr(c, bw * 0.12, by - s.ht * 0.85, bw * 0.3, s.ht * 0.48, 5); c.fill();
    c.fillStyle = "#0f172a"; U.rr(c, bw * 0.17, by - s.ht * 0.78, bw * 0.2, s.ht * 0.26, 4); c.fill();
    c.fillStyle = "#fde047"; c.beginPath(); c.arc(bw * 0.27, by - s.ht * 0.66, 3, 0, 7); c.fill();
    c.fillStyle = "#facc15"; c.fillRect(bw / 2 - 4, by - s.ht * 0.2, 5, 5);
    c.strokeStyle = "#6b7280"; c.lineWidth = 2; c.beginPath(); c.moveTo(-bw * 0.35, by - s.ht * 0.45); c.lineTo(-bw * 0.4, by - s.ht * 1.1); c.stroke(); c.fillStyle = "#ef4444"; c.beginPath(); c.arc(-bw * 0.4, by - s.ht * 1.1, 3, 0, 7); c.fill();
    c.restore();
    for (let i = 0; i < 2; i++) {
      const p = P[i]; c.save(); c.translate(p.x, p.y); c.rotate(car.spin[i]);
      c.fillStyle = "#111827"; c.beginPath(); c.arc(0, 0, p.r, 0, 7); c.fill();
      c.strokeStyle = "#374151"; c.lineWidth = 2.5; for (let k = 0; k < 10; k++) { const t = k / 10 * TAU; c.beginPath(); c.moveTo(Math.cos(t) * p.r * 0.86, Math.sin(t) * p.r * 0.86); c.lineTo(Math.cos(t) * p.r, Math.sin(t) * p.r); c.stroke(); }
      c.fillStyle = "#9ca3af"; c.beginPath(); c.arc(0, 0, p.r * 0.5, 0, 7); c.fill();
      c.strokeStyle = "#4b5563"; c.lineWidth = 2; for (let k = 0; k < 5; k++) { const t = k / 5 * TAU; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(t) * p.r * 0.5, Math.sin(t) * p.r * 0.5); c.stroke(); }
      c.restore();
    }
  }
  function drawSky(c, w, h, th, camX, t) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    if (th.n === "Night") { const r = GG.seeded(3); c.fillStyle = "#fff"; for (let i = 0; i < 60; i++) { c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t + i)); c.fillRect(r() * w, r() * h * 0.6, 1.5, 1.5); } c.globalAlpha = 1; c.fillStyle = "#fef9c3"; c.beginPath(); c.arc(w * 0.8, h * 0.18, 26, 0, 7); c.fill(); }
    else { c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath(); c.arc(w * 0.82, h * 0.16, 30, 0, 7); c.fill(); }
    [[0.15, th.hill2, 0.55, 90], [0.35, th.hill, 0.68, 60]].forEach(([par, col, base, amp]) => {
      c.fillStyle = col; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(0, h);
      for (let x = 0; x <= w + 20; x += 20) { const wx = x + camX * par; c.lineTo(x, h * base - Math.sin(wx * 0.004) * amp - Math.sin(wx * 0.011 + 2) * amp * 0.35); }
      c.lineTo(w, h); c.fill(); c.globalAlpha = 1;
    });
  }
  function drawGround(c, lv, x0, x1) {
    const th = lv.theme;
    for (const ch of lv.chunks) {
      if (ch[ch.length - 1][0] < x0 || ch[0][0] > x1) continue;
      const g = c.createLinearGradient(0, 300, 0, lv.maxY + 400); g.addColorStop(0, th.dirt[0]); g.addColorStop(1, th.dirt[1]);
      c.fillStyle = g; c.beginPath(); c.moveTo(ch[0][0], lv.maxY + 900); ch.forEach(p => c.lineTo(p[0], p[1])); c.lineTo(ch[ch.length - 1][0], lv.maxY + 900); c.closePath(); c.fill();
      c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 14; c.beginPath(); ch.forEach((p, i) => i ? c.lineTo(p[0], p[1] + 6) : c.moveTo(p[0], p[1] + 6)); c.stroke();
      c.strokeStyle = th.grass; c.lineWidth = 7; c.lineJoin = "round"; c.beginPath(); ch.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
    }
    for (const cl of lv.ceil) { c.fillStyle = "#44403c"; c.beginPath(); cl.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.strokeStyle = "#292524"; c.lineWidth = 5; c.stroke(); c.fillStyle = "#57534e"; for (let x = cl[1][0] + 30; x < cl[4][0] - 20; x += 46) { c.fillRect(x, cl[2][1] - 28, 22, 12); } }
  }

  GG.registerGame({
    id: "trail-rover", title: "Trail Rover", category: "Arcade", tags: ["driving", "physics", "racing", "levels", "cars"],
    desc: "Physics driving across 30 wild trails. Master hills, jumps and tunnels, don't flip, collect litter and earn stars to unlock new rovers.",
    w: 960, h: 600, fill: 560, ownEsc: true, featured: true,
    howto: {
      goal: "Drive your solar rover to the finish flag without flipping onto your roof or falling into a gap. Each level gives up to 3 stars: finish, beat the par time, and pick up all 3 bags of litter. Stars unlock new rovers.",
      touch: ["Hold the right pedal to drive, the left pedal to brake/reverse", "In the air: GAS tips the nose up, BRAKE tips it down", "Tap ↻ to restart instantly"],
      keys: ["→ or D to drive, ← or A to brake/reverse (in the air → tips the nose up, ← tips it down)", "R to restart, Esc to pause"],
      pad: ["RT / A or stick right to drive, LT / stick left to brake", "Y to restart, Start to pause"],
      tips: ["Easing off the gas before a jump stops you over-rotating", "Land on both wheels, nose slightly down, to keep your speed", "Tunnels are low: don't launch off the bumps inside them!"]
    },
    thumb(ctx, w, h, t) {
      const lv = thumbLv || (thumbLv = buildLevel(4)), th = lv.theme, camX = 520 + (t * 60) % 700;
      drawSky(ctx, w, h, th, camX, t);
      const z = h / 300;
      ctx.save(); ctx.scale(z, z); ctx.translate(-camX + w / z / 2, -400 + 300 / 2 + 60);
      drawGround(ctx, lv, camX - 400, camX + 600);
      if (!thumbCar) thumbCar = makeCar("rover", 0, 0);
      const gx = camX + 20; let gy = 400; for (const s of lv.segs) if (!s[4] && s[0] <= gx && s[2] >= gx) { gy = s[1] + (s[3] - s[1]) * (gx - s[0]) / (s[2] - s[0] || 1); break; }
      const c = thumbCar, ang = 0; c.P[0].x = gx - 35; c.P[1].x = gx + 35; c.P[0].y = c.P[1].y = gy - 16; c.P[2].x = gx - 30; c.P[3].x = gx + 24; c.P[2].y = c.P[3].y = gy - 52; c.ang = ang; c.spin = [t * 8, t * 8];
      drawRover(ctx, c);
      ctx.restore();
    },
    create(canvas, ctx, api) {
      const save = load(), keys = api.keys, fx = GG.FX();
      let scene = "menu", lv = null, car = null, t0 = 0, rt = 0, acc = 0, prev = {}, ui = [], focus = 0, overT = 0, result = null, paused = false, pedals = { l: false, r: false }, ptrPed = new Map(), page = 0;
      const W = () => api.w, Hh = () => api.h;
      const pressed = (...k) => k.some(x => api.taps.has(x) || (keys[x] && !prev[x]));
      const totalStars = () => Object.values(save.stars).reduce((a, b) => a + b, 0);
      const unlocked = L => L === 1 || (save.stars[L - 1] || 0) > 0;
      function start(L) {
        lv = buildLevel(L); const sy = 400 - CARS[save.car].wr - 2;
        car = makeCar(save.car, 120, sy); rt = 0; acc = 0; scene = "drive"; result = null; paused = false; fx.burst && null;
        lv.litter.forEach(l => l.got = false); focus = 0;
      }
      function finish(ok, why) {
        if (scene !== "drive") return;
        scene = "result"; overT = 0; focus = 0;
        if (!ok) { result = { ok, why }; fx.shake(10); return; }
        const got = lv.litter.filter(l => l.got).length, stars = 1 + (rt <= lv.par ? 1 : 0) + (got === lv.litter.length ? 1 : 0);
        const prevS = save.stars[lv.L] || 0; save.stars[lv.L] = Math.max(prevS, stars);
        const nb = !save.best[lv.L] || rt < save.best[lv.L]; if (nb) save.best[lv.L] = Math.round(rt * 100) / 100;
        store(save); result = { ok, stars, got, nb, prevS };
        const sc = totalStars() * 100 + Math.max(0, Math.round((lv.par - rt) * 10));
        api.score(sc); api.over(sc);
        fx.burst({ x: W() / 2, y: Hh() * 0.3, n: 60, c: ["#fde047", "#4ade80", "#fff", "#f472b6"], sp: 360, life: 1.2, g: 300, shape: "leaf" });
      }
      function input() {
        let v = 0;
        if (keys.arrowright || keys.d || keys[" "] || pedals.r) v += 1;
        if (keys.arrowleft || keys.a || keys.shift || pedals.l) v -= 1;
        const g = GG.gamepad(); if (g) { const rt2 = g.buttons[7] && g.buttons[7].value, lt = g.buttons[6] && g.buttons[6].value; if (rt2 > 0.1) v = rt2; if (lt > 0.1) v = -lt; }
        return Math.max(-1, Math.min(1, v));
      }

      /* ---------- UI ---------- */
      function btn(x, y, w, h, act, o = {}) { ui.push(Object.assign({ x, y, w, h, act }, o)); }
      const inB = (b, p) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
      const focused = () => ui.filter(b => !b.nf).length - 1 === focus;
      function button(x, y, w, h, label, act, o = {}) {
        btn(x, y, w, h, act, o); const sel = !o.nf && focused();
        ctx.fillStyle = o.dis ? "rgba(0,0,0,.25)" : o.primary ? (sel ? "#86efac" : "#4ade80") : sel ? "rgba(255,255,255,.35)" : "rgba(0,0,0,.45)";
        U.rr(ctx, x, y, w, h, 12); ctx.fill(); if (sel) { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; ctx.stroke(); }
        U.text(ctx, label, x + w / 2, y + h / 2 + 1, o.size || 17, o.dis ? "#9ca3af" : o.primary ? "#052e16" : "#fff", "center", 800);
      }
      const offPtr = GG.pointer(canvas, api, {
        down(p, e) {
          if (scene === "drive" && !paused) {
            const b = [...ui].reverse().find(b => inB(b, p)); if (b && b.nf) { b.act(); return; }
            const side = p.x < W() / 2 ? "l" : "r"; ptrPed.set(e.pointerId, side); pedals[side] = true; return;
          }
          const b = [...ui].reverse().find(b => inB(b, p)); if (b) b.act();
        },
        move(p, e) {
          if (ptrPed.has(e.pointerId)) { const side = p.x < W() / 2 ? "l" : "r"; const old = ptrPed.get(e.pointerId); if (old !== side) { ptrPed.set(e.pointerId, side); recompute(); } return; }
          if (e.pointerType === "mouse") { const i = ui.filter(b => !b.nf).findIndex(b => inB(b, p)); if (i >= 0) focus = i; }
        },
        up(p, e) { if (ptrPed.has(e.pointerId)) { ptrPed.delete(e.pointerId); recompute(); } }
      });
      function recompute() { pedals.l = [...ptrPed.values()].includes("l"); pedals.r = [...ptrPed.values()].includes("r"); }
      const onVis = () => { if (document.hidden && scene === "drive") paused = true; };
      document.addEventListener("visibilitychange", onVis);
      function navKeys() {
        const sel = ui.filter(b => !b.nf); if (!sel.length) return;
        if (pressed("arrowdown", "arrowright", "s", "d", "tab")) focus = (focus + 1) % sel.length;
        if (pressed("arrowup", "arrowleft", "w", "a")) focus = (focus - 1 + sel.length) % sel.length;
        focus = Math.min(focus, sel.length - 1);
        if (pressed(" ", "enter")) sel[focus].act();
      }

      /* ---------- scenes ---------- */
      function drawDrive(t, dt) {
        const w = W(), h = Hh(), th = lv.theme, P = car.P;
        const cx = (P[0].x + P[1].x) / 2, cy = (P[0].y + P[1].y) / 2;
        const z = Math.min(1.25, Math.max(0.62, Math.min(w / 860, h / 520)));
        drawSky(ctx, w, h, th, cx, t);
        fx.begin(ctx, dt);
        ctx.save(); ctx.translate(w * (h > w ? 0.38 : 0.36), h * 0.55); ctx.scale(z, z); ctx.translate(-cx, -cy);
        const vx0 = cx - w * 0.5 / z, vx1 = cx + w / z;
        drawGround(ctx, lv, vx0, vx1);
        // start & finish
        const fy = groundAt(lv.finish); ctx.fillStyle = "#d1d5db"; ctx.fillRect(lv.finish - 2, fy - 110, 4, 110);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { ctx.fillStyle = (i + j) % 2 ? "#111" : "#fff"; ctx.fillRect(lv.finish + 2 + i * 10 + Math.sin(t * 4 + i) * 1.5, fy - 110 + j * 10, 10, 10); }
        // litter
        lv.litter.forEach(l => { if (l.got) return; const y = l.y + Math.sin(t * 3 + l.x) * 4; GG.light(ctx, l.x, y, 30, "rgb(253,224,71)", 0.3); ctx.font = "24px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🛍️", l.x, y); });
        drawRover(ctx, car, false);
        fx.draw(ctx, dt);
        ctx.restore();
        fx.end(ctx, w, h, dt);
        // HUD
        const prog = Math.max(0, Math.min(1, cx / lv.finish));
        ctx.fillStyle = "rgba(0,0,0,.35)"; U.rr(ctx, w * 0.2, 12, w * 0.6, 8, 4); ctx.fill(); ctx.fillStyle = "#4ade80"; U.rr(ctx, w * 0.2, 12, w * 0.6 * prog, 8, 4); ctx.fill();
        U.text(ctx, `Level ${lv.L}`, 14, 18, 15, "#fff", "left", 800);
        U.text(ctx, `${rt.toFixed(1)}s`, w / 2, 38, 20, rt <= lv.par ? "#fff" : "#fca5a5", "center", 800);
        U.text(ctx, `par ${lv.par}s · 🛍️ ${lv.litter.filter(l => l.got).length}/${lv.litter.length}`, w / 2, 58, 12, "rgba(255,255,255,.85)", "center", 700);
        button(10, 34, 44, 40, "II", () => paused = true, { nf: 1, size: 15 });
        button(60, 34, 44, 40, "↻", () => start(lv.L), { nf: 1, size: 20 });
        // pedals (always shown on touch, faint on desktop)
        const touch = matchMedia("(pointer:coarse)").matches, ps = Math.min(110, h * 0.2), py = h - ps - 16;
        if (touch || pedals.l || pedals.r) {
          [["l", 16, "#ef4444", "◀"], ["r", w - ps - 16, "#22c55e", "▶"]].forEach(([k, x, col, ic]) => { ctx.globalAlpha = pedals[k] ? 0.85 : 0.45; ctx.fillStyle = col; U.rr(ctx, x, py, ps, ps, 22); ctx.fill(); ctx.globalAlpha = 1; U.text(ctx, k === "l" ? "BRAKE" : "GAS", x + ps / 2, py + ps * 0.7, 13, "#fff", "center", 800); U.text(ctx, ic, x + ps / 2, py + ps * 0.38, 28, "#fff", "center", 800); });
        }
        if (rt < 3 && lv.L === 1) U.text(ctx, touch ? "Hold GAS to drive · tilt in the air with the pedals" : "→ to drive, ← to brake · tilt in the air", w / 2, h * 0.3, 15, "#fff", "center", 800);
        if (paused) {
          ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(0, 0, w, h);
          U.text(ctx, "Paused", w / 2, h / 2 - 90, 30, "#fff", "center", 800);
          const bw = Math.min(260, w - 40);
          button((w - bw) / 2, h / 2 - 50, bw, 48, "Resume", () => paused = false, { primary: 1 });
          button((w - bw) / 2, h / 2 + 8, bw, 44, "Restart level", () => start(lv.L));
          button((w - bw) / 2, h / 2 + 62, bw, 44, "Levels", () => { scene = "levels"; focus = 0; });
        }
      }
      function groundAt(x) { for (const s of lv.segs) if (!s[4] && s[0] <= x && s[2] >= x) return s[1] + (s[3] - s[1]) * (x - s[0]) / ((s[2] - s[0]) || 1); return 400; }
      function drawResult(t, dt) {
        drawDrive(t, 0); overT += dt;
        const w = W(), h = Hh(), pw = Math.min(380, w - 30), ph = result.ok ? 300 : 220, x = (w - pw) / 2, y = Math.max(20, (h - ph) / 2);
        ctx.fillStyle = `rgba(0,0,0,${Math.min(0.55, overT)})`; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "rgba(10,18,12,.95)"; U.rr(ctx, x, y, pw, ph, 18); ctx.fill(); ctx.strokeStyle = result.ok ? "#4ade80" : "#f87171"; ctx.lineWidth = 2; ctx.stroke();
        if (result.ok) {
          U.text(ctx, "Trail complete!", w / 2, y + 36, 26, "#86efac", "center", 800);
          for (let i = 0; i < 3; i++) { const on = i < result.stars, sc = Math.min(1, Math.max(0, (overT - 0.2 - i * 0.25) * 4)); ctx.save(); ctx.translate(w / 2 + (i - 1) * 64, y + 92); ctx.scale(sc, sc); ctx.font = "46px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.globalAlpha = on ? 1 : 0.25; ctx.fillText("⭐", 0, 0); ctx.restore(); }
          ctx.globalAlpha = 1;
          U.text(ctx, `⏱ ${rt.toFixed(2)}s ${rt <= lv.par ? "✓" : "✗"} par ${lv.par}s   🛍️ ${result.got}/${lv.litter.length}`, w / 2, y + 146, 14, "#e5e7eb", "center", 700);
          if (result.nb) U.text(ctx, "New best time!", w / 2, y + 170, 13, "#fde047", "center", 800);
          const nextOk = lv.L < LEVELS;
          button(x + 20, y + 192, pw - 40, 46, nextOk ? "Next level ▶" : "All trails done! 🎉", () => nextOk ? start(lv.L + 1) : (scene = "levels"), { primary: 1 });
          button(x + 20, y + 246, (pw - 50) / 2, 40, "↻ Retry", () => start(lv.L), { size: 15 });
          button(x + 30 + (pw - 50) / 2, y + 246, (pw - 50) / 2, 40, "Levels", () => { scene = "levels"; focus = 0; }, { size: 15 });
        } else {
          U.text(ctx, result.why === "flip" ? "Flipped over!" : "Lost the rover!", w / 2, y + 44, 26, "#fca5a5", "center", 800);
          U.text(ctx, result.why === "flip" ? "Keep the roof off the ground: tilt in the air" : "Too far! Watch your speed over gaps", w / 2, y + 78, 13, "#e5e7eb", "center", 600);
          button(x + 20, y + 106, pw - 40, 48, "↻ Try again", () => start(lv.L), { primary: 1 });
          button(x + 20, y + 162, pw - 40, 40, "Levels", () => { scene = "levels"; focus = 0; }, { size: 15 });
        }
      }
      function drawMenu(t) {
        const w = W(), h = Hh(), lv1 = thumbLv || (thumbLv = buildLevel(4)), camX = 300 + t * 70 % 900;
        drawSky(ctx, w, h, lv1.theme, camX, t);
        const z = Math.min(1.2, h / 520);
        ctx.save(); ctx.translate(0, h * 0.25); ctx.scale(z, z); ctx.translate(-camX + w / z * 0.3, -300); drawGround(ctx, lv1, camX - w, camX + w * 2); ctx.restore();
        ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(0, 0, w, h);
        U.text(ctx, "TRAIL ROVER", w / 2, h * 0.2, Math.min(64, w / 8), "#fff", "center", 800);
        U.text(ctx, "Clean up the wilds, one wild trail at a time", w / 2, h * 0.2 + 40, Math.min(16, w / 26), "#e5e7eb", "center", 600);
        const bw = Math.min(300, w - 40);
        const next = (() => { for (let L = 1; L <= LEVELS; L++) if (!save.stars[L]) return L; return LEVELS; })();
        button((w - bw) / 2, h * 0.42, bw, 54, `▶ Play level ${next}`, () => start(next), { primary: 1, size: 20 });
        button((w - bw) / 2, h * 0.42 + 64, bw, 46, "🗺️ Choose level", () => { scene = "levels"; focus = 0; page = Math.floor((next - 1) / 15); });
        button((w - bw) / 2, h * 0.42 + 120, bw, 46, `🚙 Rover: ${CARS[save.car].n}`, () => { scene = "garage"; focus = 0; });
        U.text(ctx, `⭐ ${totalStars()} / ${LEVELS * 3}`, w / 2, h * 0.42 + 196, 16, "#fde047", "center", 800);
      }
      function drawLevels(t) {
        const w = W(), h = Hh(); drawSky(ctx, w, h, THEMES[page * 2 % 5], t * 30, t);
        ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(0, 0, w, h);
        U.text(ctx, "Choose a trail", w / 2, 36, 24, "#fff", "center", 800);
        U.text(ctx, `⭐ ${totalStars()} / ${LEVELS * 3}`, w / 2, 62, 14, "#fde047", "center", 800);
        const cols = w > h ? 5 : 3, per = 15, rows = Math.ceil(per / cols), cs = Math.min(110, (w - 40) / cols - 10, (h - 190) / rows - 10), x0 = (w - cols * (cs + 10) + 10) / 2;
        for (let i = 0; i < per; i++) {
          const L = page * per + i + 1; if (L > LEVELS) break;
          const x = x0 + (i % cols) * (cs + 10), y = 84 + Math.floor(i / cols) * (cs + 10), open = unlocked(L), st = save.stars[L] || 0;
          btn(x, y, cs, cs, () => { if (open) start(L); });
          const sel = focused();
          ctx.fillStyle = open ? (sel ? "rgba(74,222,128,.45)" : "rgba(0,0,0,.5)") : "rgba(0,0,0,.3)"; U.rr(ctx, x, y, cs, cs, 14); ctx.fill();
          if (sel) { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; ctx.stroke(); }
          U.text(ctx, open ? String(L) : "🔒", x + cs / 2, y + cs * 0.42, cs * 0.32, open ? "#fff" : "#9ca3af", "center", 800);
          if (open) U.text(ctx, "★".repeat(st) + "☆".repeat(3 - st), x + cs / 2, y + cs * 0.78, cs * 0.16, "#fde047", "center", 800);
        }
        const by = h - 56;
        if (page > 0) button(16, by, 80, 42, "◀", () => { page--; focus = 0; }, { nf: 1 });
        if ((page + 1) * per < LEVELS) button(w - 96, by, 80, 42, "▶", () => { page++; focus = 0; }, { nf: 1 });
        button(w / 2 - 70, by, 140, 42, "← Back", () => { scene = "menu"; focus = 0; }, { size: 15 });
      }
      function drawGarage(t) {
        const w = W(), h = Hh(); drawSky(ctx, w, h, THEMES[0], t * 20, t); ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(0, 0, w, h);
        U.text(ctx, "Garage", w / 2, 40, 26, "#fff", "center", 800);
        U.text(ctx, `You have ⭐ ${totalStars()}`, w / 2, 66, 14, "#fde047", "center", 800);
        const ids = Object.keys(CARS), horiz = w > 640, cw = horiz ? Math.min(240, (w - 60) / 3) : Math.min(340, w - 40), chh = horiz ? 220 : 120;
        ids.forEach((id, i) => {
          const c = CARS[id], x = horiz ? (w - 3 * cw - 20) / 2 + i * (cw + 10) : (w - cw) / 2, y = horiz ? 90 : 84 + i * (chh + 10), open = totalStars() >= c.need, cur = save.car === id;
          btn(x, y, cw, chh, () => { if (open) { save.car = id; store(save); } });
          const sel = focused();
          ctx.fillStyle = cur ? "rgba(22,101,52,.75)" : "rgba(0,0,0,.5)"; U.rr(ctx, x, y, cw, chh, 16); ctx.fill(); if (sel) { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; ctx.stroke(); }
          const demo = makeCar(id, 0, 0); demo.spin = [t * 5, t * 5]; const sc = horiz ? 1.4 : 1.1;
          ctx.save(); ctx.translate(x + (horiz ? cw / 2 : 70), y + (horiz ? 100 : 74)); ctx.scale(sc, sc); demo.ang = 0; drawRover(ctx, demo, false); ctx.restore();
          const tx = horiz ? x + cw / 2 : x + 140, al = horiz ? "center" : "left";
          U.text(ctx, c.n, tx, y + (horiz ? 140 : 34), 17, "#fff", al, 800);
          U.text(ctx, c.desc, tx, y + (horiz ? 164 : 58), 12, "#d1d5db", al, 600);
          U.text(ctx, cur ? "✓ Driving" : open ? "Tap to drive" : `🔒 ${c.need} ⭐ to unlock`, tx, y + (horiz ? 194 : 88), 13, cur ? "#86efac" : open ? "#e5e7eb" : "#fca5a5", al, 800);
        });
        button(w / 2 - 70, h - 56, 140, 42, "← Back", () => { scene = "menu"; focus = 0; }, { size: 15 });
      }

      api.loop((dt, t) => {
        ui = [];
        let skip = false;
        if (scene === "drive" && !paused) {
          if (pressed("escape", "p", "enter")) { paused = true; skip = true; focus = 0; }
          else if (pressed("r", "k")) start(lv.L);
          else {
            const inp = input();
            acc += dt; let n = 0;
            while (acc >= H && n < 10) { acc -= H; n++; stepCar(lv, car, inp); rt += H; if (car.crashed) break; }
            const P = car.P, cx = (P[0].x + P[1].x) / 2;
            lv.litter.forEach(l => { if (!l.got && Math.hypot(l.x - cx, l.y - (P[0].y + P[2].y) / 2) < 46) { l.got = true; fx.text(l.x, l.y - 20, "+🛍️", "#fde047", 18); fx.burst({ x: l.x, y: l.y, n: 14, c: ["#fde047", "#fff"], sp: 160, life: 0.5 }); } });
            if (car.crashed) finish(false, "flip");
            else if (P[0].y > lv.maxY + 500) finish(false, "fall");
            else if (cx > lv.finish) finish(true);
          }
        } else if (scene === "drive" && paused && pressed("escape", "p")) { paused = false; skip = true; }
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
      return { destroy() { offPtr(); document.removeEventListener("visibilitychange", onVis); } };
    }
  });
  let thumbLv = null, thumbCar = null;
  GG._trailRover = { buildLevel, makeCar, stepCar, CARS, SEEDS };
})();
