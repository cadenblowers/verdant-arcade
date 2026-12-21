/* Dead Acre — top-down twin-stick zombie shooter.
 * A blight spill has turned the valley's farmhands into shambling husks. Hold the last farm
 * through the night: survive waves, collect scrap, and spend it on guns, gear and upgrades.
 * Keyboard + mouse: WASD move · aim with the mouse · click (or Space) to shoot · R reload ·
 *                   1-5 / Q / E / wheel switch weapon · G or right-click grenade · Shift roll · Esc/P pause
 * Touch: left thumb moves, right thumb aims and fires; buttons for reload, swap, grenade and roll.
 * Controller: left stick moves, right stick aims, RT/A fire, LT/Y grenade, X reload, B roll, LB/RB swap, Start pause. */
(function () {
  const U = GG.util, TAU = Math.PI * 2;
  const MW = 2400, MH = 1600, CELL = 40, GW = MW / CELL, GH = MH / CELL;
  const SAVE = "deadacre";

  /* ---------------- weapons, shop, enemies ---------------- */
  const WEAPONS = {
    pistol:  { name: "Pistol",       dmg: 2.2, rate: 0.26, mag: 12, reload: 1.0, spread: 0.04, pellets: 1, speed: 950, pierce: 0, auto: false, cost: 0,   reserve: Infinity, kick: 2, len: 13, col: "#9ca3af", snd: "pistol" },
    shotgun: { name: "Shotgun",      dmg: 1.5, rate: 0.75, mag: 6,  reload: 1.6, spread: 0.32, pellets: 7, speed: 820, pierce: 0, auto: false, cost: 250, reserve: 36,  kick: 7, len: 19, col: "#a16207", snd: "shotgun" },
    smg:     { name: "SMG",          dmg: 1.3, rate: 0.075, mag: 32, reload: 1.4, spread: 0.11, pellets: 1, speed: 980, pierce: 0, auto: true, cost: 400, reserve: 192, kick: 1.5, len: 16, col: "#52525b", snd: "smg" },
    rifle:   { name: "Rifle",        dmg: 10,  rate: 0.6,  mag: 6,  reload: 1.8, spread: 0.0, pellets: 1, speed: 1500, pierce: 5, auto: false, cost: 650, reserve: 36,  kick: 9, len: 24, col: "#78350f", snd: "rifle" },
    flamer:  { name: "Flamethrower", dmg: 0.55, rate: 0.045, mag: 90, reload: 2.0, spread: 0.18, pellets: 1, speed: 360, pierce: 99, auto: true, cost: 900, reserve: 270, kick: 0, len: 20, col: "#dc2626", snd: "flame", flame: true }
  };
  const ORDER = ["pistol", "shotgun", "smg", "rifle", "flamer"];
  const UPGRADES = {
    dmg:    { name: "Hollow points", desc: "+15% damage", max: 5, base: 150 },
    reload: { name: "Quick hands",   desc: "-12% reload time", max: 5, base: 120 },
    hp:     { name: "Tough hide",    desc: "+25 max health", max: 5, base: 140 },
    mag:    { name: "Extended mags", desc: "+25% magazine size", max: 4, base: 130 },
    speed:  { name: "Work boots",    desc: "+8% move speed", max: 3, base: 160 }
  };
  // [hp, speed, radius, contact damage, scrap, points]
  const ZT = {
    walker:  { hp: 4,  sp: 46,  r: 13, dmg: 9,  scrap: 4,  pts: 10, col: "#5b7a4a", skin: "#8aa476" },
    runner:  { hp: 3,  sp: 118, r: 11, dmg: 7,  scrap: 5,  pts: 15, col: "#7c5a3a", skin: "#b5a07a" },
    bloater: { hp: 12, sp: 36,  r: 19, dmg: 12, scrap: 9,  pts: 25, col: "#6b8f3a", skin: "#a3c76b" },
    spitter: { hp: 6,  sp: 58,  r: 12, dmg: 6,  scrap: 8,  pts: 25, col: "#3f6f6a", skin: "#7fc4b8" },
    brute:   { hp: 40, sp: 52,  r: 22, dmg: 22, scrap: 25, pts: 60, col: "#4b4038", skin: "#8b7d6b" },
    king:    { hp: 380, sp: 44, r: 36, dmg: 28, scrap: 150, pts: 500, col: "#3a2f2a", skin: "#a08a6a" }
  };
  const PERKS = [
    { wave: 5,  name: "Stocked pockets", desc: "Start every run with 2 extra grenades" },
    { wave: 10, name: "Old reliable",    desc: "Start every run with the SMG" },
    { wave: 15, name: "Iron gut",        desc: "Start with +25 max health" },
    { wave: 20, name: "Scavenger",       desc: "+20% scrap from every husk" }
  ];

  /* ---------------- the farm (fixed seeded map) ---------------- */
  function buildMap() {
    const r = GG.seeded(1337), rects = [], circles = [], lamps = [], decor = [];
    const addR = (x, y, w, h, k, c) => rects.push({ x, y, w, h, k, c });
    // buildings
    addR(380, 300, 280, 190, "house");
    addR(1660, 1060, 320, 230, "barn");
    addR(1120, 520, 180, 110, "green");
    addR(1820, 300, 120, 120, "silo");
    // fences with gaps
    for (let x = 250; x < 900; x += 150) addR(x, 620, 110, 10, "fence");
    for (let y = 820; y < 1400; y += 150) addR(1500, y, 10, 110, "fence");
    for (let x = 1600; x < 2200; x += 150) addR(x, 760, 110, 10, "fence");
    // wrecked cars and crates
    [[860, 900], [1460, 360], [600, 1150], [2050, 600], [1000, 1250], [300, 900]].forEach(([x, y], i) => addR(x, y, i % 2 ? 46 : 92, i % 2 ? 92 : 46, "car", ["#7f1d1d", "#1e3a8a", "#3f6212", "#78350f", "#374151", "#581c87"][i]));
    [[700, 520], [740, 520], [1340, 980], [1376, 980], [1340, 1016], [2140, 1350], [420, 1300], [1900, 520]].forEach(([x, y]) => addR(x, y, 34, 34, "crate"));
    const clear = (x, y, rad) => {
      if (Math.hypot(x - MW / 2, y - MH / 2) < 230) return false;
      for (const q of rects) if (x > q.x - rad - 20 && x < q.x + q.w + rad + 20 && y > q.y - rad - 20 && y < q.y + q.h + rad + 20) return false;
      for (const c of circles) if (Math.hypot(c.x - x, c.y - y) < c.r + rad + 30) return false;
      return x > 60 && y > 60 && x < MW - 60 && y < MH - 60;
    };
    // hay bales
    for (let i = 0, tries = 0; i < 10 && tries < 400; tries++) { const x = 100 + r() * (MW - 200), y = 100 + r() * (MH - 200); if (clear(x, y, 20)) { circles.push({ x, y, r: 18, k: "hay" }); i++; } }
    // trees, thicker near the edges
    for (let i = 0, tries = 0; i < 46 && tries < 3000; tries++) {
      const edge = r() < 0.6, x = edge ? (r() < 0.5 ? 70 + r() * 260 : MW - 70 - r() * 260) : 100 + r() * (MW - 200);
      const y = edge && r() < 0.5 ? (r() < 0.5 ? 70 + r() * 200 : MH - 70 - r() * 200) : 100 + r() * (MH - 200);
      const rad = 22 + r() * 16; if (clear(x, y, rad)) { circles.push({ x, y, r: rad, k: "tree", s: r() }); i++; }
    }
    [[MW / 2 - 160, MH / 2 + 120], [MW / 2 + 170, MH / 2 - 60], [560, 560], [1820, 1000], [900, 1450], [2000, 200], [250, 1450], [1300, 160]].forEach(([x, y]) => lamps.push({ x, y }));
    // crop rows (decor only)
    for (let i = 0; i < 8; i++) decor.push({ k: "crops", x: 180 + (i % 4) * 520 + r() * 80, y: 140 + Math.floor(i / 4) * 1050 + r() * 60, w: 220 + r() * 100, h: 120 + r() * 40 });
    // blocked cells for path finding (inflated a little so husks don't clip corners)
    const blocked = new Uint8Array(GW * GH), pad = 10;
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const cx = gx * CELL + CELL / 2, cy = gy * CELL + CELL / 2;
      let b = false;
      for (const q of rects) if (cx > q.x - pad && cx < q.x + q.w + pad && cy > q.y - pad && cy < q.y + q.h + pad) { b = true; break; }
      if (!b) for (const c of circles) if (Math.hypot(c.x - cx, c.y - cy) < c.r + pad) { b = true; break; }
      blocked[gy * GW + gx] = b ? 1 : 0;
    }
    return { rects, circles, lamps, decor, blocked };
  }
  let MAP = null;
  const map = () => MAP || (MAP = buildMap());

  /* ---------------- cached art ---------------- */
  function groundTile(v) {
    return GG.cache("da-ground" + v, 256, 256, (c) => {
      const r = GG.seeded(40 + v);
      c.fillStyle = "#2c3a24"; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 60; i++) { const x = r() * 256, y = r() * 256, s = 12 + r() * 30; const g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, r() < 0.5 ? "rgba(70,92,52,.45)" : "rgba(60,46,30,.4)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2); }
      for (let i = 0; i < 260; i++) { const x = r() * 256, y = r() * 256; c.strokeStyle = r() < 0.5 ? "rgba(96,124,70,.7)" : "rgba(40,58,32,.9)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 4, y - 3 - r() * 5); c.stroke(); }
      if (v === 2) for (let i = 0; i < 5; i++) { c.fillStyle = "rgba(90,80,70,.6)"; c.beginPath(); c.ellipse(r() * 256, r() * 256, 3 + r() * 4, 2 + r() * 3, r() * 3, 0, 7); c.fill(); }
    });
  }
  function drawGround(ctx, cx, cy, w, h) {
    const x0 = Math.floor(cx / 256), y0 = Math.floor(cy / 256), x1 = Math.floor((cx + w) / 256), y1 = Math.floor((cy + h) / 256);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (tx < 0 || ty < 0 || tx * 256 >= MW || ty * 256 >= MH) continue;
      const v = ((tx * 7 + ty * 13) % 5 + 5) % 5 % 3;
      ctx.drawImage(groundTile(v), tx * 256, ty * 256, 257, 257);
    }
    // dirt road through the middle
    ctx.fillStyle = "rgba(92,74,52,.55)"; ctx.fillRect(0, MH / 2 - 40, MW, 80); ctx.fillRect(MW / 2 - 40, 0, 80, MH);
    ctx.fillStyle = "rgba(60,48,34,.35)"; ctx.fillRect(0, MH / 2 - 22, MW, 4); ctx.fillRect(0, MH / 2 + 18, MW, 4);
  }
  function drawDecor(ctx, d, t) {
    if (d.k === "crops") {
      ctx.fillStyle = "rgba(56,40,26,.6)"; ctx.fillRect(d.x, d.y, d.w, d.h);
      for (let y = d.y + 10; y < d.y + d.h; y += 18) for (let x = d.x + 8; x < d.x + d.w; x += 14) {
        const sw = Math.sin(t * 1.5 + x * 0.05) * 1.5;
        ctx.fillStyle = "#3f6212"; ctx.beginPath(); ctx.ellipse(x + sw, y, 5, 3, 0.4, 0, 7); ctx.fill();
        ctx.fillStyle = "#65a30d"; ctx.beginPath(); ctx.ellipse(x + 2 + sw, y - 2, 3, 2, -0.4, 0, 7); ctx.fill();
      }
    }
  }
  function drawRect(ctx, q, t) {
    const { x, y, w, h } = q;
    if (q.k === "house" || q.k === "barn") {
      ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(x + 10, y + 12, w, h);
      const roof = q.k === "barn" ? ["#7f1d1d", "#991b1b"] : ["#44403c", "#57534e"];
      ctx.fillStyle = roof[0]; ctx.fillRect(x, y, w, h / 2); ctx.fillStyle = roof[1]; ctx.fillRect(x, y + h / 2, w, h / 2);
      ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 2;
      for (let i = 12; i < w; i += 14) { ctx.beginPath(); ctx.moveTo(x + i, y); ctx.lineTo(x + i, y + h); ctx.stroke(); }
      ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fillRect(x, y + h / 2 - 3, w, 6);
      if (q.k === "house") { ctx.fillStyle = "#292524"; ctx.fillRect(x + w * 0.7, y + 20, 24, 30); ctx.fillStyle = "#78716c"; ctx.fillRect(x + w * 0.7 + 3, y + 23, 18, 6); }
      else { ctx.fillStyle = "#fef3c7"; ctx.fillRect(x + w / 2 - 20, y + h - 4, 40, 4); }
      ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
    } else if (q.k === "green") {
      ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(x + 8, y + 10, w, h);
      ctx.fillStyle = "rgba(134,239,172,.22)"; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "rgba(220,252,231,.55)"; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
      for (let i = 20; i < w; i += 20) { ctx.beginPath(); ctx.moveTo(x + i, y); ctx.lineTo(x + i, y + h); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
      for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 2 ? "#4ade80" : "#22c55e"; ctx.beginPath(); ctx.arc(x + 14 + (i % 7) * 25, y + 28 + Math.floor(i / 7) * 52, 7 + Math.sin(t * 2 + i) * 0.8, 0, 7); ctx.fill(); }
    } else if (q.k === "silo") {
      const cx = x + w / 2, cy = y + h / 2;
      ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.beginPath(); ctx.arc(cx + 10, cy + 12, w / 2, 0, 7); ctx.fill();
      const g = ctx.createRadialGradient(cx - 18, cy - 18, 6, cx, cy, w / 2); g.addColorStop(0, "#d6d3d1"); g.addColorStop(1, "#57534e");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, w / 2, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.3)"; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.arc(cx, cy, w / 2 * i / 4, 0, 7); ctx.stroke(); }
    } else if (q.k === "fence") {
      ctx.fillStyle = "#5b4630"; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#3b2d1f"; if (w > h) for (let i = 0; i <= w; i += 27) ctx.fillRect(x + i - 3, y - 2, 6, h + 4); else for (let i = 0; i <= h; i += 27) ctx.fillRect(x - 2, y + i - 3, w + 4, 6);
    } else if (q.k === "car") {
      ctx.fillStyle = "rgba(0,0,0,.4)"; U.rr(ctx, x + 6, y + 8, w, h, 10); ctx.fill();
      ctx.fillStyle = q.c; U.rr(ctx, x, y, w, h, 10); ctx.fill();
      ctx.fillStyle = "rgba(15,23,42,.85)"; if (w > h) { U.rr(ctx, x + w * 0.25, y + 6, w * 0.45, h - 12, 6); ctx.fill(); } else { U.rr(ctx, x + 6, y + h * 0.25, w - 12, h * 0.45, 6); ctx.fill(); }
      ctx.fillStyle = "rgba(120,53,15,.6)"; ctx.beginPath(); ctx.arc(x + w * 0.2, y + h * 0.7, 6, 0, 7); ctx.arc(x + w * 0.8, y + h * 0.3, 4, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.5)"; ctx.lineWidth = 2; U.rr(ctx, x, y, w, h, 10); ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(x + 4, y + 6, w, h);
      ctx.fillStyle = "#92400e"; ctx.fillRect(x, y, w, h); ctx.strokeStyle = "#451a03"; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + h); ctx.moveTo(x + w, y); ctx.lineTo(x, y + h); ctx.stroke();
    }
  }
  function drawCircle(ctx, c, t) {
    if (c.k === "hay") {
      ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.arc(c.x + 5, c.y + 6, c.r, 0, 7); ctx.fill();
      ctx.fillStyle = "#ca8a04"; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.fill();
      ctx.strokeStyle = "#a16207"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 0.6, 0, 5); ctx.stroke(); ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 0.3, 1, 6); ctx.stroke();
    }
  }
  function drawTree(ctx, c, t) {
    const sw = Math.sin(t * 0.8 + c.x) * 1.5;
    ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.beginPath(); ctx.arc(c.x + 10, c.y + 12, c.r * 1.25, 0, 7); ctx.fill();
    ctx.fillStyle = ["#14301e", "#1a3a22", "#203d1d"][Math.floor(c.s * 3)]; ctx.beginPath(); ctx.arc(c.x + sw, c.y, c.r * 1.25, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(74,124,70,.35)"; ctx.beginPath(); ctx.arc(c.x - c.r * 0.35 + sw, c.y - c.r * 0.35, c.r * 0.6, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(10,20,12,.35)"; ctx.beginPath(); ctx.arc(c.x + c.r * 0.4 + sw, c.y + c.r * 0.3, c.r * 0.55, 0, 7); ctx.fill();
  }
  function drawLamp(ctx, l, t) {
    ctx.fillStyle = "#1f2937"; ctx.beginPath(); ctx.arc(l.x, l.y, 5, 0, 7); ctx.fill();
    ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(l.x, l.y, 3, 0, 7); ctx.fill();
  }

  /* ---------------- characters ---------------- */
  function drawPlayer(ctx, p, t, wid) {
    const W = WEAPONS[wid];
    ctx.save(); ctx.translate(p.x, p.y);
    if (p.inv > 0 && p.roll <= 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = 0.5;
    GG.shadow(ctx, 2, 4, 15, 13, 0.45);
    ctx.rotate(p.aim);
    if (p.roll > 0) ctx.scale(0.85, 0.85);
    const step = p.moving ? Math.sin(t * 14) * 4 : 0;
    // boots
    ctx.fillStyle = "#292524"; ctx.beginPath(); ctx.ellipse(-2 + step, -7, 5, 4, 0, 0, 7); ctx.ellipse(-2 - step, 7, 5, 4, 0, 0, 7); ctx.fill();
    // gun
    const kick = p.kick;
    ctx.fillStyle = "#1c1917"; ctx.fillRect(6 - kick, 2, W.len, 5); ctx.fillStyle = W.col; ctx.fillRect(8 - kick, 2.5, W.len * 0.55, 4);
    if (W.flame) { ctx.fillStyle = "#b91c1c"; ctx.beginPath(); ctx.arc(2, -8, 5, 0, 7); ctx.fill(); }
    // body (jacket) + arms
    ctx.fillStyle = "#365314"; ctx.beginPath(); ctx.ellipse(0, 0, 10, 14, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#4d7c0f"; ctx.beginPath(); ctx.ellipse(1, 0, 6, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#365314"; ctx.beginPath(); ctx.ellipse(8 - kick, 5, 6, 3.5, 0.2, 0, 7); ctx.ellipse(6 - kick, -4, 6, 3.5, 0.6, 0, 7); ctx.fill();
    ctx.fillStyle = "#e7b68c"; ctx.beginPath(); ctx.arc(12 - kick, 5, 3, 0, 7); ctx.arc(9 - kick, 1, 2.6, 0, 7); ctx.fill();
    // head with cap
    ctx.fillStyle = "#e7b68c"; ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, 7); ctx.fill();
    ctx.fillStyle = "#b45309"; ctx.beginPath(); ctx.arc(-1, 0, 6.8, Math.PI * 0.5, Math.PI * 1.5); ctx.fill(); ctx.fillRect(-1, -6.8, 3, 13.6);
    ctx.fillStyle = "#92400e"; ctx.beginPath(); ctx.ellipse(5, 0, 4, 6, 0, -1.2, 1.2); ctx.fill();
    ctx.restore();
  }
  function drawZombie(ctx, z, t) {
    const T = ZT[z.type], fl = z.flash > 0;
    ctx.save(); ctx.translate(z.x, z.y);
    GG.shadow(ctx, 2, 4, z.r * 1.05, z.r * 0.9, 0.4);
    ctx.rotate(z.face);
    const s = z.r / 13, sh = Math.sin(t * (z.type === "runner" ? 16 : 7) + z.id) * 2.5 * s;
    if (z.type === "king") { // crown of thorny roots
      ctx.fillStyle = fl ? "#fff" : "#1c1917";
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * 0.4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * z.r * 0.7, Math.sin(a) * z.r * 0.7); ctx.lineTo(Math.cos(a + 0.12) * z.r * 1.3, Math.sin(a + 0.12) * z.r * 1.3); ctx.lineTo(Math.cos(a + 0.3) * z.r * 0.7, Math.sin(a + 0.3) * z.r * 0.7); ctx.fill(); }
    }
    // arms reaching forward
    ctx.strokeStyle = fl ? "#fff" : T.skin; ctx.lineWidth = 4.5 * s; ctx.lineCap = "round";
    const reach = z.type === "spitter" ? 6 : 14;
    ctx.beginPath(); ctx.moveTo(2 * s, -8 * s); ctx.lineTo((reach + sh) * s, -7 * s); ctx.moveTo(2 * s, 8 * s); ctx.lineTo((reach - sh) * s, 7 * s); ctx.stroke();
    // torso
    ctx.fillStyle = fl ? "#fff" : T.col; ctx.beginPath();
    if (z.type === "bloater") ctx.arc(0, 0, z.r, 0, 7); else ctx.ellipse(0, 0, 9 * s, 13 * s, 0, 0, 7);
    ctx.fill();
    if (z.type === "bloater" && !fl) { ctx.fillStyle = "rgba(190,242,100,.55)"; [[-6, -6, 5], [4, 8, 4], [-3, 9, 3], [6, -7, 3]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x * s * 0.8, y * s * 0.8, r * s * 0.8, 0, 7); ctx.fill(); }); }
    if (z.type === "brute" && !fl) { ctx.fillStyle = "#292524"; ctx.fillRect(-9 * s, -12 * s, 5 * s, 24 * s); }
    if (z.type === "spitter" && !fl) { ctx.fillStyle = "rgba(94,234,212,.6)"; ctx.beginPath(); ctx.arc(4 * s, 0, 3 * s, 0, 7); ctx.fill(); }
    // head
    ctx.fillStyle = fl ? "#fff" : T.skin; ctx.beginPath(); ctx.arc(2 * s, 0, 6.5 * s, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.arc(0, -2 * s, 3 * s, 0, 7); ctx.fill();
    ctx.restore();
    if (z.hp < z.mhp && z.type !== "king") { const w = z.r * 2; ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(z.x - w / 2, z.y - z.r - 10, w, 3); ctx.fillStyle = "#a3e635"; ctx.fillRect(z.x - w / 2, z.y - z.r - 10, w * Math.max(0, z.hp / z.mhp), 3); }
  }
  // glowing eyes are drawn on top of the darkness, so you can spot husks at night
  function drawEyes(ctx, z, t) {
    const s = z.r / 13, ex = z.x + Math.cos(z.face) * 6 * s, ey = z.y + Math.sin(z.face) * 6 * s, px = -Math.sin(z.face) * 2.6 * s, py = Math.cos(z.face) * 2.6 * s;
    const c = z.type === "spitter" ? "#5eead4" : z.type === "bloater" ? "#bef264" : z.type === "king" ? "#f97316" : z.charge > 0 || z.wind > 0 ? "#fde047" : "#ef4444";
    ctx.fillStyle = c; ctx.globalAlpha = 0.75 + Math.sin(t * 5 + z.id) * 0.25;
    const er = Math.max(1.3, 1.6 * s);
    ctx.beginPath(); ctx.arc(ex + px, ey + py, er, 0, 7); ctx.arc(ex - px, ey - py, er, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }

  /* ---------------- sound (built on the shared synth) ---------------- */
  const last = {};
  function snd(name) {
    const A = GG.audio; if (!A || !A.pref.sfx) return;
    const now = performance.now(), gap = name === "smg" ? 60 : name === "flame" ? 110 : name === "groan" ? 500 : 40;
    if (last[name] && now - last[name] < gap) return; last[name] = now;
    const n = (d, o) => A.noise(d, o), tn = (f, d, o) => A.tone(f, d, o), j = 0.9 + Math.random() * 0.2;
    try {
      if (name === "pistol") { n(0.12, { f: 3000 * j, fTo: 400, v: 0.28 }); tn(140 * j, 0.07, { type: "square", v: 0.05, to: 60 }); }
      else if (name === "shotgun") { n(0.3, { f: 2200 * j, fTo: 150, v: 0.4 }); tn(90, 0.15, { type: "sine", v: 0.18, to: 40 }); }
      else if (name === "smg") n(0.07, { f: 3400 * j, fTo: 700, v: 0.2 });
      else if (name === "rifle") { n(0.35, { f: 4500, fTo: 200, v: 0.38 }); tn(70, 0.25, { type: "sine", v: 0.2, to: 35 }); }
      else if (name === "flame") n(0.14, { filter: "bandpass", f: 700 * j, fTo: 300, v: 0.14 });
      else if (name === "empty") tn(1400, 0.03, { type: "square", v: 0.04 });
      else if (name === "reload") { n(0.05, { filter: "highpass", f: 3000, v: 0.12 }); n(0.06, { filter: "highpass", f: 2200, v: 0.14, delay: 0.18 }); }
      else if (name === "groan") tn(70 + Math.random() * 40, 0.7, { type: "sawtooth", v: 0.025, to: 45 });
      else if (name === "splat") { n(0.12, { f: 600 * j, fTo: 120, v: 0.18 }); }
      else if (name === "boom") GG.sfx("boom");
      else GG.sfx(name);
    } catch (e) {}
  }

  /* ---------------- register ---------------- */
  GG.registerGame({
    id: "dead-acre", title: "Dead Acre", category: "Action", tags: ["zombies", "shooter", "twin-stick", "top-down", "survival", "waves", "upgrades"],
    desc: "Hold the last farm through a night of blighted husks. Twin-stick shooting, five weapons, grenades, sentries, upgrades and a boss every five waves.",
    w: 960, h: 600, fill: 480, ownEsc: true, featured: true, music: "action",
    howto: {
      goal: "A blight spill has turned the valley's farmhands into husks. Survive wave after wave on the farm at night. Husks drop scrap: spend it between waves on new guns, ammo, grenades, sentry turrets and upgrades. Every 5th wave the Husk King comes for you.",
      touch: ["Left thumb: drag to move (a stick appears under your thumb)", "Right thumb: drag to aim, and you fire while holding", "Buttons on the right: ↻ reload, ⇄ swap gun, 💣 grenade, 💨 roll", "Tap ⏸ (top left) to pause"],
      keys: ["WASD to move, aim with the mouse", "Click or Space to shoot, R to reload", "1-5, Q / E or mouse wheel to switch guns", "G or right-click to throw a grenade", "Shift to roll (you can't be hurt mid-roll)", "Esc or P to pause"],
      pad: ["Left stick to move, right stick to aim", "RT or A to shoot, X to reload", "LT or Y to throw a grenade, B to roll", "LB / RB to switch guns, Start to pause", "In the shop: stick to pick, A to buy, Start for the next wave"],
      tips: ["Your flashlight shows the way, but husks' glowing eyes give them away in the dark", "Bloaters burst into acid. Shoot them from range", "Brutes' eyes turn yellow before they charge, so roll sideways", "Reach waves 5, 10, 15 and 20 to unlock permanent perks"]
    },
    thumb(ctx, w, h, t) {
      const s = Math.max(w / 320, h / 200);
      ctx.save(); ctx.scale(s, s); const vw = w / s, vh = h / s;
      for (let x = 0; x < vw; x += 128) for (let y = 0; y < vh; y += 128) ctx.drawImage(groundTile((x + y) / 128 % 3), x, y, 129, 129);
      ctx.fillStyle = "rgba(92,74,52,.55)"; ctx.fillRect(0, vh / 2 - 20, vw, 40);
      const px = vw / 2, py = vh / 2, aim = Math.sin(t * 0.9) * 1.2;
      const zs = [];
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * 0.15, d = 70 + (i % 3) * 22 + Math.sin(t + i) * 6; zs.push({ id: i, x: px + Math.cos(a) * d * 1.4, y: py + Math.sin(a) * d * 0.9, r: i % 4 === 0 ? 17 : i % 4 === 2 ? 10 : 12, type: i % 4 === 0 ? "bloater" : i % 4 === 2 ? "runner" : "walker", face: a + Math.PI, hp: 1, mhp: 1, flash: 0 }); }
      zs.forEach(z => { z.r *= 0.85; drawZombie(ctx, z, t); });
      drawPlayer(ctx, { x: px, y: py, aim, moving: true, kick: (t * 4 % 1) < 0.2 ? 2 : 0, inv: 0, roll: 0 }, t, "shotgun");
      // darkness with a flashlight cone
      const g = ctx.createRadialGradient(px, py, 20, px, py, Math.max(vw, vh) * 0.6);
      g.addColorStop(0, "rgba(4,8,10,.0)"); g.addColorStop(1, "rgba(4,8,10,.85)"); ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
      ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(254,240,138,.12)"; ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, 160, aim - 0.4, aim + 0.4); ctx.closePath(); ctx.fill(); ctx.globalCompositeOperation = "source-over";
      zs.forEach(z => drawEyes(ctx, z, t));
      if ((t * 4 % 1) < 0.15) GG.light(ctx, px + Math.cos(aim) * 26, py + Math.sin(aim) * 26, 30, "rgb(253,224,71)", 0.6);
      ctx.restore();
      ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(0, h - 28, w, 28);
      U.text(ctx, "WAVE 7", 10, h - 14, 13, "#fca5a5", "left", 800); U.text(ctx, "🔩 420", w - 10, h - 14, 13, "#fde68a", "right", 700);
    },

    create(canvas, ctx, api) {
      const M = map(), fx = GG.FX(), K = api.keys;
      const save = Object.assign({ best: 0, bestScore: 0, kills: 0, runs: 0 }, GG.store.get(SAVE, {}));
      const W = () => api.w, H = () => api.h;
      let state = "menu", R = null, cam = { x: 0, y: 0 }, focus = 0, ui = [], overT = 0, prevPad = {}, menuT = 0;
      const light = document.createElement("canvas"), lctx = light.getContext("2d");
      const mouse = { x: 0, y: 0, down: false, used: false, last: 0 };
      const joyL = { id: null, ox: 0, oy: 0, x: 0, y: 0 }, joyR = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
      let touchUI = matchMedia && matchMedia("(pointer: coarse)").matches;
      const perk = i => save.best >= PERKS[i].wave;

      /* ---------- run ---------- */
      function startRun() {
        const owned = { pistol: { mag: WEAPONS.pistol.mag, res: Infinity } };
        if (perk(1)) owned.smg = { mag: WEAPONS.smg.mag, res: WEAPONS.smg.reserve };
        R = {
          p: { x: MW / 2, y: MH / 2 + 60, hp: 100, aim: -Math.PI / 2, moving: false, inv: 1, roll: 0, rollCd: 0, rx: 0, ry: 0, kick: 0 },
          wave: 0, kills: 0, score: 0, scrap: 0, owned, cur: perk(1) ? "smg" : "pistol", fireCd: 0, reloadT: 0,
          up: { dmg: 0, reload: 0, hp: perk(2) ? 1 : 0, mag: 0, speed: 0 }, grenades: 2 + (perk(0) ? 2 : 0), sentries: [],
          zs: [], bullets: [], spit: [], nades: [], pools: [], drops: [], shocks: [], flames: [], toSpawn: 0, spawnT: 0, alive: 0, waveT: 2, banner: null, eid: 0, flashes: [], flowT: 0, flowCell: -1, muzzle: 0, hurtT: 0
        };
        R.p.hp = maxHp(); R.dist = new Int16Array(GW * GH);
        state = "run"; R.banner = { s: "Survive the night", t: 2.5 };
        save.runs++; GG.store.set(SAVE, save);
        computeFlow(true);
      }
      const maxHp = () => 100 + R.up.hp * 25;
      const magOf = id => Math.round(WEAPONS[id].mag * (1 + R.up.mag * 0.25));
      const dmgMul = () => 1 + R.up.dmg * 0.15;
      const reloadMul = () => Math.pow(0.88, R.up.reload);
      const scrapMul = () => perk(3) ? 1.2 : 1;

      function startWave() {
        R.wave++;
        const boss = R.wave % 5 === 0;
        R.toSpawn = Math.round(8 + R.wave * 4.5 + Math.pow(R.wave, 1.35));
        R.spawnT = 1; R.banner = { s: boss ? "☠ WAVE " + R.wave + ": THE HUSK KING" : "WAVE " + R.wave, t: 2.4, c: boss ? "#fb923c" : "#fca5a5" };
        if (boss) { spawnZ("king"); snd("roar"); fx.shake(10); }
        snd("groan");
        state = "run";
      }
      function pickType() {
        const w = R.wave, r = Math.random();
        if (w >= 7 && r < 0.06 + w * 0.004) return "brute";
        if (w >= 5 && r < 0.2) return "spitter";
        if (w >= 4 && r < 0.32) return "bloater";
        if (w >= 2 && r < 0.55) return "runner";
        return "walker";
      }
      function spawnPoint() {
        // just outside the view (so husks arrive quickly but never pop in on screen), on a cell that can reach the player
        const p = R.p, base = Math.hypot(W(), H()) / 2 + 40;
        for (let i = 0; i < 60; i++) {
          const a = Math.random() * TAU, d = base + Math.random() * 220;
          const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
          if (x < 50 || y < 50 || x > MW - 50 || y > MH - 50) continue;
          const c = cellOf(x, y);
          if (c < 0 || M.blocked[c] || R.dist[c] < 0) continue;
          return { x, y };
        }
        for (let i = 0; i < 60; i++) { // fall back to the map edge
          const x = 60 + Math.random() * (MW - 120), y = Math.random() < 0.5 ? 60 : MH - 60, c = cellOf(x, y);
          if (c >= 0 && !M.blocked[c] && R.dist[c] >= 0) return { x, y };
        }
        return { x: 80, y: 80 };
      }
      function spawnZ(type, x, y) {
        const T = ZT[type], pt = x == null ? spawnPoint() : { x, y };
        const hpS = 1 + (R.wave - 1) * 0.13 + Math.pow(Math.max(0, R.wave - 8), 1.5) * 0.04;
        const hp = type === "king" ? T.hp * (1 + (R.wave / 5 - 1) * 0.6) : T.hp * hpS;
        R.zs.push({ id: R.eid++, type, x: pt.x, y: pt.y, r: T.r, hp, mhp: hp, sp: T.sp * (1 + Math.min(0.35, R.wave * 0.015)) * (0.88 + Math.random() * 0.24), dmg: T.dmg * (1 + R.wave * 0.03),
          face: 0, flash: 0, kx: 0, ky: 0, atk: 0, cd: 1 + Math.random() * 2, wind: 0, charge: 0, cx: 0, cy: 0, burn: 0 });
      }

      /* ---------- flow field toward the player ---------- */
      const cellOf = (x, y) => { const gx = Math.floor(x / CELL), gy = Math.floor(y / CELL); return gx < 0 || gy < 0 || gx >= GW || gy >= GH ? -1 : gy * GW + gx; };
      const queue = new Int32Array(GW * GH);
      function computeFlow(force) {
        let c = cellOf(R.p.x, R.p.y); if (c < 0) return;
        if (M.blocked[c]) { // standing at an obstacle's edge: start from the nearest open cell
          const gx = c % GW, gy = Math.floor(c / GW); let best = -1, bd = 1e9;
          for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = gx + dx, ny = gy + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue; const n = ny * GW + nx; if (!M.blocked[n] && dx * dx + dy * dy < bd) { bd = dx * dx + dy * dy; best = n; } }
          if (best >= 0) c = best;
        }
        if (!force && c === R.flowCell) return;
        R.flowCell = c; const D = R.dist; D.fill(-1); D[c] = 0; let h = 0, tl = 0; queue[tl++] = c;
        while (h < tl) {
          const cur = queue[h++], gx = cur % GW, gy = (cur - gx) / GW, d = D[cur] + 1;
          if (gx > 0) { const n = cur - 1; if (D[n] < 0 && !M.blocked[n]) { D[n] = d; queue[tl++] = n; } }
          if (gx < GW - 1) { const n = cur + 1; if (D[n] < 0 && !M.blocked[n]) { D[n] = d; queue[tl++] = n; } }
          if (gy > 0) { const n = cur - GW; if (D[n] < 0 && !M.blocked[n]) { D[n] = d; queue[tl++] = n; } }
          if (gy < GH - 1) { const n = cur + GW; if (D[n] < 0 && !M.blocked[n]) { D[n] = d; queue[tl++] = n; } }
        }
      }
      function flowDir(z) {
        const c = cellOf(z.x, z.y);
        if (c < 0 || R.dist[c] < 0) return null;
        const gx = c % GW, gy = (c - gx) / GW; let best = R.dist[c], bx = 0, by = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue; const nx = gx + dx, ny = gy + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
          const n = ny * GW + nx, d = R.dist[n]; if (d < 0) continue;
          if (dx && dy && (R.dist[gy * GW + nx] < 0 || R.dist[ny * GW + gx] < 0)) continue; // no corner cutting
          const dd = d + (dx && dy ? 0.4 : 0);
          if (dd < best) { best = dd; bx = (nx + 0.5) * CELL; by = (ny + 0.5) * CELL; }
        }
        if (!bx) return null;
        const dx = bx - z.x, dy = by - z.y, l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l };
      }

      /* ---------- collisions ---------- */
      function solid(o, r) {
        for (const q of M.rects) {
          const cx = U.clamp(o.x, q.x, q.x + q.w), cy = U.clamp(o.y, q.y, q.y + q.h), dx = o.x - cx, dy = o.y - cy, d2 = dx * dx + dy * dy;
          if (d2 < r * r) {
            if (d2 > 0.0001) { const d = Math.sqrt(d2); o.x = cx + dx / d * r; o.y = cy + dy / d * r; }
            else { const l = o.x - q.x, rr = q.x + q.w - o.x, t = o.y - q.y, b = q.y + q.h - o.y, m = Math.min(l, rr, t, b); if (m === l) o.x = q.x - r; else if (m === rr) o.x = q.x + q.w + r; else if (m === t) o.y = q.y - r; else o.y = q.y + q.h + r; }
          }
        }
        for (const c of M.circles) { const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy), m = c.r + r; if (d < m && d > 0.01) { o.x = c.x + dx / d * m; o.y = c.y + dy / d * m; } }
        o.x = U.clamp(o.x, 30, MW - 30); o.y = U.clamp(o.y, 30, MH - 30);
      }
      function blockedAt(x, y) {
        if (x < 0 || y < 0 || x > MW || y > MH) return true;
        for (const q of M.rects) if (q.k !== "fence" && x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h) return true;
        for (const c of M.circles) if (c.k === "hay" ? Math.hypot(x - c.x, y - c.y) < c.r : Math.hypot(x - c.x, y - c.y) < c.r * 0.6) return true;
        return false;
      }

      /* ---------- combat ---------- */
      function damage(z, d, ang, kb) {
        if (z.hp <= 0) return;
        z.hp -= d; z.flash = 0.08;
        if (kb && z.type !== "king") { const k = z.type === "brute" ? kb * 0.3 : kb; z.kx += Math.cos(ang) * k; z.ky += Math.sin(ang) * k; }
        if (Math.random() < 0.5) fx.burst({ x: z.x, y: z.y, n: 3, c: ["#3f6212", "#1a2e05", "#65a30d"], sp: 120, life: 0.35, size: 2.5, angle: ang, spread: 1.2 });
        if (z.hp <= 0) kill(z);
      }
      function kill(z) {
        const T = ZT[z.type];
        R.kills++; R.score += T.pts + R.wave * 2;
        snd("splat"); fx.burst({ x: z.x, y: z.y, n: z.type === "king" ? 40 : 12, c: ["#3f6212", "#1a2e05", "#4d7c0f", T.skin], sp: 160, life: 0.6, size: 3.5 });
        R.pools.push({ x: z.x, y: z.y, r: z.r * 1.1, t: 18, k: "ichor" });
        let s = Math.round(T.scrap * scrapMul() * (0.8 + Math.random() * 0.5));
        while (s > 0) { const v = s >= 10 ? 10 : s >= 5 ? 5 : 1; s -= v; R.drops.push({ k: "scrap", v, x: z.x + U.rand(-10, 10), y: z.y + U.rand(-10, 10), t: 25 }); }
        const r = Math.random();
        if (z.type === "king" || r < 0.06) R.drops.push({ k: "ammo", x: z.x + 8, y: z.y, t: 20 });
        if (z.type === "king" || (r > 0.96)) R.drops.push({ k: "med", x: z.x - 8, y: z.y, t: 20 });
        if (r > 0.5 && r < 0.515) R.drops.push({ k: "nade", x: z.x, y: z.y + 8, t: 20 });
        if (z.type === "bloater") { // acid burst
          R.pools.push({ x: z.x, y: z.y, r: 70, t: 5, k: "acid" }); fx.burst({ x: z.x, y: z.y, n: 26, c: ["#bef264", "#84cc16", "#d9f99d"], sp: 240, life: 0.6, size: 4, glow: true }); fx.shake(5); snd("boom");
          for (const o of R.zs) if (o !== z && o.hp > 0 && Math.hypot(o.x - z.x, o.y - z.y) < 70) damage(o, 4, Math.atan2(o.y - z.y, o.x - z.x), 200);
          if (Math.hypot(R.p.x - z.x, R.p.y - z.y) < 70) hurt(14);
        }
        if (z.type === "king") { fx.shake(16); fx.flash("#fb923c"); fx.text(z.x, z.y - 50, "HUSK KING FELLED", "#fb923c", 26); GG.sfx("win"); }
        if (z.type === "brute") fx.shake(6);
      }
      function hurt(n) {
        if (R.p.inv > 0 || R.p.roll > 0 || state !== "run") return;
        R.p.hp -= n; R.p.inv = 0.6; R.hurtT = 0.4; fx.shake(8); fx.flash("#ef4444"); GG.sfx("hurt");
        fx.burst({ x: R.p.x, y: R.p.y, n: 8, c: ["#f87171", "#fecaca"], sp: 140, life: 0.35, size: 3 });
        if (R.p.hp <= 0) gameOver();
      }
      function gameOver() {
        R.p.hp = 0; state = "over"; overT = 0; focus = 0;
        const wavesSurvived = Math.max(0, R.wave - 1);
        const newPerk = PERKS.find(pk => save.best < pk.wave && wavesSurvived >= pk.wave);
        R.newPerk = newPerk || null;
        save.best = Math.max(save.best, wavesSurvived); save.bestScore = Math.max(save.bestScore, R.score); save.kills += R.kills;
        GG.store.set(SAVE, save); GG.sfx("lose"); api.score(R.score); api.over(R.score);
      }
      function fire() {
        const id = R.cur, Wp = WEAPONS[id], o = R.owned[id];
        if (R.reloadT > 0 || R.fireCd > 0) return;
        if (o.mag <= 0) { if (o.res > 0) reload(); else { snd("empty"); R.fireCd = 0.25; nextWithAmmo(); } return; }
        o.mag--; R.fireCd = Wp.rate; R.p.kick = Wp.kick; R.muzzle = Wp.flame ? 0 : 0.06;
        const a0 = R.p.aim, gx = R.p.x + Math.cos(a0) * (Wp.len + 8), gy = R.p.y + Math.sin(a0) * (Wp.len + 8);
        for (let i = 0; i < Wp.pellets; i++) {
          const a = a0 + (Math.random() - 0.5) * Wp.spread * 2, sp = Wp.speed * (Wp.pellets > 1 ? 0.85 + Math.random() * 0.3 : 1);
          R.bullets.push({ x: gx, y: gy, px: gx, py: gy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: Wp.flame ? 0.42 : 0.7, dmg: Wp.dmg * dmgMul(), pierce: Wp.pierce, hit: new Set(), flame: Wp.flame, rifle: id === "rifle" });
        }
        if (!Wp.flame) fx.burst({ x: gx, y: gy, n: 1, c: "#a8a29e", sp: 60, life: 0.5, size: 1.5, angle: a0 + 1.8, spread: 0.6 });
        snd(Wp.snd);
        if (id === "rifle" || id === "shotgun") fx.shake(id === "rifle" ? 4 : 3);
        if (o.mag <= 0 && o.res > 0) reload();
      }
      function reload() {
        const id = R.cur, o = R.owned[id];
        if (R.reloadT > 0 || o.mag >= magOf(id) || o.res <= 0) return;
        R.reloadT = WEAPONS[id].reload * reloadMul(); R.reloadMax = R.reloadT; snd("reload");
      }
      function finishReload() {
        const id = R.cur, o = R.owned[id], need = magOf(id) - o.mag, take = Math.min(need, o.res);
        o.mag += take; if (o.res !== Infinity) o.res -= take;
      }
      function swap(dir) {
        const own = ORDER.filter(k => R.owned[k]); if (own.length < 2) return;
        const i = own.indexOf(R.cur); select(own[(i + dir + own.length) % own.length]);
      }
      function select(id) { if (!R.owned[id] || R.cur === id) return; R.cur = id; R.reloadT = 0; R.fireCd = 0.15; GG.sfx("click"); }
      function nextWithAmmo() { const own = ORDER.filter(k => R.owned[k] && (R.owned[k].mag > 0 || R.owned[k].res > 0)); if (own.length && !own.includes(R.cur)) select(own[own.length - 1]); else if (R.owned[R.cur].mag <= 0 && R.owned[R.cur].res <= 0) select("pistol"); }
      function throwNade() {
        if (R.grenades <= 0 || R.nadeCd > 0) return; R.grenades--; R.nadeCd = 0.5;
        let d = 260; if (mouse.used && !touchUI) d = U.clamp(Math.hypot(mouse.x + cam.x - R.p.x, mouse.y + cam.y - R.p.y), 60, 320);
        const a = R.p.aim; R.nades.push({ x: R.p.x, y: R.p.y, tx: R.p.x + Math.cos(a) * d, ty: R.p.y + Math.sin(a) * d, sx: R.p.x, sy: R.p.y, t: 0, dur: 0.75 });
        GG.sfx("card");
      }
      function explode(x, y, r, dmg) {
        snd("boom"); fx.shake(10); fx.flash("#fde68a");
        fx.burst({ x, y, n: 34, c: ["#fde047", "#f97316", "#ef4444", "#fef3c7"], sp: 300, life: 0.55, size: 5, glow: true });
        fx.burst({ x, y, n: 14, c: ["#44403c", "#78716c"], sp: 120, life: 1.1, size: 7, up: 30 });
        R.flashes.push({ x, y, r: r * 2.2, t: 0.3 });
        R.pools.push({ x, y, r: r * 0.6, t: 14, k: "scorch" });
        for (const z of R.zs) { const d = Math.hypot(z.x - x, z.y - y); if (d < r + z.r) damage(z, dmg * (1 - d / (r + z.r) * 0.5) * dmgMul(), Math.atan2(z.y - y, z.x - x), 420); }
      }
      function roll() {
        if (R.p.rollCd > 0) return;
        let mx = R.p.mx, my = R.p.my; if (!mx && !my) { mx = Math.cos(R.p.aim); my = Math.sin(R.p.aim); }
        const l = Math.hypot(mx, my) || 1; R.p.rx = mx / l; R.p.ry = my / l; R.p.roll = 0.3; R.p.rollCd = 1.1;
        fx.burst({ x: R.p.x, y: R.p.y + 8, n: 8, c: "rgba(168,162,158,.6)", sp: 70, life: 0.4, size: 5 });
      }

      /* ---------- shop ---------- */
      function shopItems() {
        const items = [];
        ["shotgun", "smg", "rifle", "flamer"].forEach(id => { const own = !!R.owned[id]; items.push({ t: WEAPONS[id].name, d: own ? "Owned" : { shotgun: "Wide spread, huge close range", smg: "Hold to spray", rifle: "Pierces through 5 husks", flamer: "Burns crowds, short range" }[id], cost: own ? null : WEAPONS[id].cost, buy: () => { R.owned[id] = { mag: magOf(id), res: WEAPONS[id].reserve }; R.cur = id; } }); });
        items.push({ t: "Ammo crate", d: "Refill every gun's reserve", cost: 70 + R.wave * 6, ok: ORDER.some(k => R.owned[k] && R.owned[k].res !== Infinity && R.owned[k].res < WEAPONS[k].reserve), buy: () => ORDER.forEach(k => { if (R.owned[k] && R.owned[k].res !== Infinity) R.owned[k].res = WEAPONS[k].reserve; }) });
        items.push({ t: "Medkit", d: "Heal 50 health", cost: 60, ok: R.p.hp < maxHp(), buy: () => { R.p.hp = Math.min(maxHp(), R.p.hp + 50); } });
        items.push({ t: "Grenade", d: `Holding ${R.grenades}/6`, cost: 55, ok: R.grenades < 6, buy: () => R.grenades++ });
        items.push({ t: "Sentry turret", d: R.sentries.length >= 2 ? "Max 2 placed" : "Auto-fires at husks near you", cost: R.sentries.length >= 2 ? null : 300 + R.sentries.length * 150, buy: () => R.sentries.push({ x: R.p.x + Math.cos(R.p.aim) * 40, y: R.p.y + Math.sin(R.p.aim) * 40, a: 0, cd: 0, hp: 1 }) });
        Object.keys(UPGRADES).forEach(k => { const u = UPGRADES[k], lv = R.up[k]; items.push({ t: `${u.name} ${"●".repeat(lv)}${"○".repeat(u.max - lv)}`, d: lv >= u.max ? "Maxed" : u.desc, cost: lv >= u.max ? null : u.base * (lv + 1), buy: () => { R.up[k]++; if (k === "hp") R.p.hp += 25; if (k === "mag") ORDER.forEach(id => R.owned[id] && (R.owned[id].mag = magOf(id))); } }); });
        return items;
      }
      function buy(it) {
        if (it.cost == null || it.ok === false) { GG.sfx("click"); return; }
        if (R.scrap < it.cost) { fx.text(cam.x + W() / 2, cam.y + H() - 90, "Not enough scrap", "#fca5a5", 16); snd("empty"); return; }
        R.scrap -= it.cost; it.buy(); GG.sfx("coin"); fx.burst({ x: cam.x + W() / 2, y: cam.y + H() / 2, n: 10, c: ["#fde68a", "#facc15"], sp: 160, life: 0.5, size: 3, glow: true });
      }

      /* ---------- input ---------- */
      const pressed = (...k) => k.some(x => api.taps.has(x));
      const btns = () => { // touch action buttons (screen space)
        const s = Math.min(W(), H()), r = s * 0.065, x = W() - r - 14;
        return [{ id: "nade", x: x - r * 2.5, y: H() - r - 18, r, ic: "💣" }, { id: "roll", x, y: H() - r * 3.4 - 18, r, ic: "💨" }, { id: "reload", x: x - r * 2.5, y: H() - r * 3.4 - 18, r: r * 0.85, ic: "↻" }, { id: "swap", x, y: H() - r * 5.8 - 18, r: r * 0.85, ic: "⇄" }];
      };
      const hitUI = pt => { for (let i = ui.length - 1; i >= 0; i--) { const b = ui[i]; if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) return b; } return null; };
      const offPtr = GG.pointer(canvas, api, {
        down(pt, e) {
          const touch = e.pointerType === "touch" || e.pointerType === "pen";
          if (touch) touchUI = true; else if (e.pointerType === "mouse") { touchUI = false; mouse.used = true; mouse.x = pt.x; mouse.y = pt.y; }
          const b = hitUI(pt); if (b) { b.fn(); return; }
          if (state === "menu") { startRun(); startWave(); return; }
          if (state === "over") { if (overT > 1) state = "menu"; return; }
          if (state !== "run") return;
          if (touch) {
            for (const bt of btns()) if (Math.hypot(pt.x - bt.x, pt.y - bt.y) < bt.r + 8) { act(bt.id); return; }
            if (pt.x < W() * 0.45) { if (joyL.id == null) { joyL.id = e.pointerId; joyL.ox = joyL.x = pt.x; joyL.oy = joyL.y = pt.y; } }
            else if (joyR.id == null) { joyR.id = e.pointerId; joyR.ox = joyR.x = pt.x; joyR.oy = joyR.y = pt.y; }
            return;
          }
          if (e.button === 2) throwNade(); else mouse.down = true;
        },
        move(pt, e) {
          if (e.pointerId === joyL.id) { joyL.x = pt.x; joyL.y = pt.y; return; }
          if (e.pointerId === joyR.id) { joyR.x = pt.x; joyR.y = pt.y; return; }
          if (e.pointerType === "mouse") { mouse.x = pt.x; mouse.y = pt.y; mouse.used = true; mouse.last = performance.now(); }
        },
        up(pt, e) {
          if (e.pointerId === joyL.id) joyL.id = null;
          if (e.pointerId === joyR.id) joyR.id = null;
          if (e.pointerType === "mouse" || e.pointerType === "gamepad") mouse.down = false;
        }
      });
      const noMenu = e => e.preventDefault();
      const wheel = e => { if (state === "run") { e.preventDefault(); swap(e.deltaY > 0 ? 1 : -1); } };
      canvas.addEventListener("contextmenu", noMenu); canvas.addEventListener("wheel", wheel, { passive: false });
      const onVis = () => { if (document.hidden && state === "run") state = "pause"; };
      document.addEventListener("visibilitychange", onVis);
      function act(id) { if (id === "nade") throwNade(); else if (id === "roll") roll(); else if (id === "reload") reload(); else if (id === "swap") swap(1); }

      /* ---------- update ---------- */
      function update(dt, t) {
        const p = R.p, pad = GG.gamepad();
        // movement
        let mx = (K["d"] || K["arrowright"] ? 1 : 0) - (K["a"] || K["arrowleft"] ? 1 : 0);
        let my = (K["s"] || K["arrowdown"] ? 1 : 0) - (K["w"] || K["arrowup"] ? 1 : 0);
        if (pad) { const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0; if (Math.hypot(ax, ay) > 0.2) { mx = ax; my = ay; } }
        if (joyL.id != null) { const dx = joyL.x - joyL.ox, dy = joyL.y - joyL.oy, d = Math.hypot(dx, dy); if (d > 5) { mx = dx / Math.max(d, 38); my = dy / Math.max(d, 38); } }
        const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
        p.mx = mx; p.my = my; p.moving = ml > 0.1;
        // aim: right stick > touch stick > mouse > auto-aim
        let firing = false, aimSet = false;
        if (pad) {
          const rx = pad.axes[2] || 0, ry = pad.axes[3] || 0;
          if (Math.hypot(rx, ry) > 0.3) { p.aim = Math.atan2(ry, rx); aimSet = true; mouse.used = false; }
          const b = i => !!(pad.buttons[i] && pad.buttons[i].pressed);
          if (b(7)) firing = true;
          if (b(6) && !prevPad.lt) throwNade(); prevPad.lt = b(6);
        }
        if (joyR.id != null) { const dx = joyR.x - joyR.ox, dy = joyR.y - joyR.oy; if (Math.hypot(dx, dy) > 8) { p.aim = Math.atan2(dy, dx); aimSet = true; } firing = true; }
        if (!aimSet && mouse.used && !touchUI) { p.aim = Math.atan2(mouse.y + cam.y - p.y, mouse.x + cam.x - p.x); aimSet = true; }
        if (!aimSet) { // auto-aim at the nearest husk on screen (keyboard-only, controller without right stick, or touch fire)
          let best = null, bd = 380 * 380; for (const z of R.zs) { const d = (z.x - p.x) ** 2 + (z.y - p.y) ** 2; if (d < bd) { bd = d; best = z; } }
          if (best) p.aim = Math.atan2(best.y - p.y, best.x - p.x); else if (p.moving) p.aim = Math.atan2(my, mx);
        }
        if (mouse.down || K[" "]) firing = true;
        // actions
        if (pressed("r", "j")) reload();
        if (pressed("q")) swap(-1); if (pressed("e")) swap(1);
        ORDER.forEach((id, i) => { if (pressed(String(i + 1))) select(id); });
        if (pressed("g", "k")) throwNade();
        if (pressed("shift")) roll();
        if (pressed("escape", "p", "enter")) { state = "pause"; focus = 0; api.taps.clear(); return; }
        // timers
        R.fireCd -= dt; R.nadeCd = (R.nadeCd || 0) - dt; p.inv -= dt; p.rollCd -= dt; p.kick = Math.max(0, p.kick - dt * 40); R.muzzle -= dt; R.hurtT -= dt;
        if (R.reloadT > 0) { R.reloadT -= dt; if (R.reloadT <= 0) finishReload(); }
        if (firing) fire();
        R.wasFiring = firing;
        // move player
        if (p.roll > 0) { p.roll -= dt; p.x += p.rx * 520 * dt; p.y += p.ry * 520 * dt; }
        else { const sp = 175 * (1 + R.up.speed * 0.08) * (firing && R.cur === "flamer" ? 0.85 : 1); p.x += mx * sp * dt; p.y += my * sp * dt; }
        solid(p, 12);
        R.flowT -= dt; if (R.flowT <= 0) { R.flowT = 0.2; computeFlow(false); }
        // spawning
        const alive = R.zs.length, cap = Math.min(70, 16 + R.wave * 4);
        if (R.toSpawn > 0) { R.spawnT -= dt; if (R.spawnT <= 0 && alive < cap) { R.spawnT = Math.max(0.12, 0.9 - R.wave * 0.05) * (0.6 + Math.random() * 0.8); const n = Math.min(R.toSpawn, R.wave > 6 && Math.random() < 0.3 ? 3 : 1); for (let i = 0; i < n; i++) spawnZ(pickType()); R.toSpawn -= n; } }
        if (Math.random() < dt * Math.min(1.2, alive * 0.05)) snd("groan");
        // zombies
        R.zs = R.zs.filter(z => z.hp > 0);
        for (const z of R.zs) {
          z.flash -= dt; z.atk -= dt; z.cd -= dt;
          const dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy) || 1;
          let vx = 0, vy = 0, sp = z.sp;
          const direct = d < 90 || (d < 260 && clearLine(z.x, z.y, p.x, p.y));
          let dir = direct ? { x: dx / d, y: dy / d } : flowDir(z) || { x: dx / d, y: dy / d };
          if (z.burn > 0) { z.burn -= dt; if (Math.random() < dt * 4) damage(z, 0.5 * dmgMul(), 0, 0); if (Math.random() < 0.3) fx.burst({ x: z.x, y: z.y, n: 1, c: ["#f97316", "#fde047"], sp: 30, life: 0.4, size: 3, glow: true, up: 40 }); }
          if (z.type === "spitter") {
            if (d < 200 && direct) sp = -z.sp * 0.6; else if (d < 300 && direct) sp = 0;
            if (z.cd <= 0 && d < 380 && direct) { z.cd = 2.6 - Math.min(1, R.wave * 0.04); const lead = 0.4; R.spit.push({ x: z.x, y: z.y, sx: z.x, sy: z.y, tx: p.x + mx * 120 * lead, ty: p.y + my * 120 * lead, t: 0, dur: 0.8 }); }
          } else if (z.type === "brute") {
            if (z.charge > 0) { z.charge -= dt; vx = z.cx * 360; vy = z.cy * 360; sp = 0; dir = { x: 0, y: 0 }; }
            else if (z.wind > 0) { z.wind -= dt; sp = 0; if (z.wind <= 0) { z.charge = 0.7; snd("roar"); } }
            else if (z.cd <= 0 && d < 300 && direct) { z.cd = 4; z.wind = 0.65; z.cx = dx / d; z.cy = dy / d; }
          } else if (z.type === "king") {
            if (z.cd <= 0) {
              z.cd = 4.5;
              if (Math.random() < 0.5 || d < 220) { R.shocks.push({ x: z.x, y: z.y, r: 20, hit: false }); fx.shake(9); snd("boom"); }
              else { for (let i = 0; i < 4 + Math.floor(R.wave / 5); i++) { const a = i / 4 * TAU; const o = { x: z.x + Math.cos(a) * 60, y: z.y + Math.sin(a) * 60 }; solid(o, 13); spawnZ(Math.random() < 0.4 ? "runner" : "walker", o.x, o.y); } snd("roar"); fx.burst({ x: z.x, y: z.y, n: 20, c: ["#44403c", "#65a30d"], sp: 180, life: 0.6, size: 5 }); }
            }
          }
          z.face = Math.atan2(z.charge > 0 ? z.cy : dir.y || dy, z.charge > 0 ? z.cx : dir.x || dx);
          vx += dir.x * sp + z.kx; vy += dir.y * sp + z.ky; z.kx *= Math.pow(0.02, dt); z.ky *= Math.pow(0.02, dt);
          z.x += vx * dt; z.y += vy * dt;
          if (z.charge > 0) { const ox = z.x, oy = z.y; solid(z, z.r); if (Math.abs(ox - z.x) + Math.abs(oy - z.y) > 1) { z.charge = 0; fx.shake(5); } } else solid(z, z.r * 0.8);
          if (d < z.r + 12 && z.atk <= 0) { z.atk = z.charge > 0 ? 0.6 : 0.8; hurt(z.charge > 0 ? z.dmg * 1.4 : z.dmg); }
        }
        // separation
        const zs = R.zs;
        for (let i = 0; i < zs.length; i++) for (let j = i + 1; j < zs.length; j++) {
          const a = zs[i], b = zs[j], dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r; if (Math.abs(dx) > m || Math.abs(dy) > m) continue;
          const d = Math.hypot(dx, dy) || 0.1; if (d < m) { const push = (m - d) / 2, wa = a.type === "king" ? 0.1 : 1, wb = b.type === "king" ? 0.1 : 1; a.x -= dx / d * push * wa; a.y -= dy / d * push * wa; b.x += dx / d * push * wb; b.y += dy / d * push * wb; }
        }
        // bullets
        for (const b of R.bullets) {
          b.px = b.x; b.py = b.y; b.t -= dt;
          if (b.flame) { b.vx *= Math.pow(0.15, dt); b.vy *= Math.pow(0.15, dt); }
          const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt, steps = Math.max(1, Math.ceil(Math.hypot(nx - b.x, ny - b.y) / 10));
          for (let s = 1; s <= steps && b.t > 0; s++) {
            const x = b.x + (nx - b.x) * s / steps, y = b.y + (ny - b.y) * s / steps;
            if (!b.flame && blockedAt(x, y)) { b.t = 0; fx.burst({ x, y, n: 4, c: ["#fde68a", "#a8a29e"], sp: 100, life: 0.25, size: 2, shape: "spark" }); break; }
            for (const z of R.zs) {
              if (z.hp <= 0 || b.hit.has(z)) continue;
              const rr = z.r + (b.flame ? 10 : 2); if ((z.x - x) ** 2 + (z.y - y) ** 2 > rr * rr) continue;
              b.hit.add(z); const ang = Math.atan2(b.vy, b.vx);
              if (b.flame) { z.burn = 1.6; damage(z, b.dmg, ang, 15); }
              else { damage(z, b.dmg, ang, b.rifle ? 260 : 120); fx.burst({ x, y, n: 3, c: "#fde68a", sp: 140, life: 0.15, size: 1.5, shape: "spark", angle: ang, spread: 1.5 }); }
              if (b.pierce-- <= 0) { b.t = 0; break; }
            }
          }
          b.x = nx; b.y = ny;
        }
        R.bullets = R.bullets.filter(b => b.t > 0);
        R.zs = R.zs.filter(z => z.hp > 0);
        // spit
        for (const s of R.spit) { s.t += dt; const k = Math.min(1, s.t / s.dur); s.x = s.sx + (s.tx - s.sx) * k; s.y = s.sy + (s.ty - s.sy) * k; if (k >= 1) { s.done = true; R.pools.push({ x: s.tx, y: s.ty, r: 34, t: 3.5, k: "acid" }); fx.burst({ x: s.tx, y: s.ty, n: 10, c: ["#5eead4", "#99f6e4"], sp: 120, life: 0.4, size: 3, glow: true }); snd("splat"); } }
        R.spit = R.spit.filter(s => !s.done);
        // grenades
        for (const n of R.nades) { n.t += dt; const k = Math.min(1, n.t / n.dur); n.x = n.sx + (n.tx - n.sx) * k; n.y = n.sy + (n.ty - n.sy) * k; if (n.t >= n.dur + 0.35) { n.done = true; explode(n.tx, n.ty, 110, 22); } }
        R.nades = R.nades.filter(n => !n.done);
        // pools
        for (const q of R.pools) { q.t -= dt; if (q.k === "acid" && Math.hypot(q.x - p.x, q.y - p.y) < q.r && Math.random() < dt * 6) hurt(4); }
        R.pools = R.pools.filter(q => q.t > 0); if (R.pools.length > 60) R.pools.splice(0, R.pools.length - 60);
        // shockwaves (boss)
        for (const s of R.shocks) { s.r += 260 * dt; if (!s.hit && Math.abs(Math.hypot(p.x - s.x, p.y - s.y) - s.r) < 18) { s.hit = true; hurt(20); } }
        R.shocks = R.shocks.filter(s => s.r < 300);
        // sentries
        for (const s of R.sentries) {
          s.cd -= dt; let best = null, bd = 300 * 300;
          for (const z of R.zs) { const d = (z.x - s.x) ** 2 + (z.y - s.y) ** 2; if (d < bd && clearLine(s.x, s.y, z.x, z.y)) { bd = d; best = z; } }
          if (best) { s.a = Math.atan2(best.y - s.y, best.x - s.x); if (s.cd <= 0) { s.cd = 0.32; const gx = s.x + Math.cos(s.a) * 16, gy = s.y + Math.sin(s.a) * 16; R.bullets.push({ x: gx, y: gy, px: gx, py: gy, vx: Math.cos(s.a) * 900, vy: Math.sin(s.a) * 900, t: 0.5, dmg: 1.6 * dmgMul(), pierce: 0, hit: new Set() }); s.flash = 0.05; snd("smg"); } }
          s.flash = (s.flash || 0) - dt;
        }
        // drops (magnet)
        for (const d of R.drops) {
          d.t -= dt; const dx = p.x - d.x, dy = p.y - d.y, dd = Math.hypot(dx, dy) || 1, mag = d.k === "scrap" ? (R.toSpawn <= 0 && !R.zs.length ? 2000 : 110) : 40;
          if (dd < mag) { const s = 420 * (1 - dd / (mag + 40)) + 120; d.x += dx / dd * s * dt; d.y += dy / dd * s * dt; }
          if (dd < 18) {
            d.t = 0;
            if (d.k === "scrap") { R.scrap += d.v; GG.sfx("gem", { gap: 30 }); }
            else if (d.k === "ammo") { ORDER.forEach(k => { const o = R.owned[k]; if (o && o.res !== Infinity) o.res = Math.min(WEAPONS[k].reserve, o.res + Math.ceil(WEAPONS[k].reserve * 0.35)); }); fx.text(p.x, p.y - 30, "+AMMO", "#fde68a", 15); GG.sfx("pickup"); }
            else if (d.k === "med") { p.hp = Math.min(maxHp(), p.hp + 30); fx.text(p.x, p.y - 30, "+30 ❤", "#4ade80", 15); GG.sfx("pickup"); }
            else if (d.k === "nade") { R.grenades = Math.min(6, R.grenades + 1); fx.text(p.x, p.y - 30, "+1 💣", "#fdba74", 15); GG.sfx("pickup"); }
          }
        }
        R.drops = R.drops.filter(d => d.t > 0);
        // wave cleared
        if (R.toSpawn <= 0 && !R.zs.length) {
          R.waveT -= dt;
          if (R.waveT <= 0 && !R.drops.some(d => d.k === "scrap")) { R.waveT = 2; state = "shop"; focus = 0; R.score += R.wave * 100; GG.sfx("level"); R.banner = null; }
        }
        R.flashes = R.flashes.filter(f => (f.t -= dt) > 0);
        api.score(R.score);
      }
      function clearLine(x0, y0, x1, y1) {
        const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 30);
        for (let i = 1; i < n; i++) { const c = cellOf(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); if (c < 0 || M.blocked[c]) return false; }
        return true;
      }

      /* ---------- drawing ---------- */
      function drawWorld(t) {
        const w = W(), h = H(), p = R ? R.p : { x: MW / 2, y: MH / 2 };
        cam.x = U.clamp(p.x - w / 2, 0, Math.max(0, MW - w)); cam.y = U.clamp(p.y - h / 2, 0, Math.max(0, MH - h));
        if (MW < w) cam.x = (MW - w) / 2; if (MH < h) cam.y = (MH - h) / 2;
        ctx.fillStyle = "#0a120c"; ctx.fillRect(0, 0, w, h);
        ctx.save(); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
        const vis = (x, y, r) => x + r > cam.x && x - r < cam.x + w && y + r > cam.y && y - r < cam.y + h;
        drawGround(ctx, cam.x, cam.y, w, h);
        M.decor.forEach(d => { if (vis(d.x + d.w / 2, d.y + d.h / 2, Math.max(d.w, d.h))) drawDecor(ctx, d, t); });
        if (R) {
          for (const q of R.pools) {
            if (!vis(q.x, q.y, q.r)) continue; const a = Math.min(1, q.t / 2);
            ctx.globalAlpha = a * (q.k === "acid" ? 0.55 + Math.sin(t * 6 + q.x) * 0.1 : q.k === "scorch" ? 0.35 : 0.5);
            ctx.fillStyle = q.k === "acid" ? "#84cc16" : q.k === "scorch" ? "#1c1917" : "#1a2e05";
            ctx.beginPath(); ctx.ellipse(q.x, q.y, q.r, q.r * 0.8, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
          }
          for (const d of R.drops) {
            if (!vis(d.x, d.y, 20)) continue; const by = Math.sin(t * 6 + d.x) * 2;
            if (d.k === "scrap") { ctx.fillStyle = d.v >= 10 ? "#facc15" : d.v >= 5 ? "#d4d4d8" : "#a8a29e"; ctx.save(); ctx.translate(d.x, d.y + by); ctx.rotate(t * 3 + d.x); ctx.fillRect(-3 - d.v * 0.2, -3 - d.v * 0.2, 6 + d.v * 0.4, 6 + d.v * 0.4); ctx.restore(); }
            else { ctx.fillStyle = d.k === "ammo" ? "#a16207" : d.k === "med" ? "#f1f5f9" : "#365314"; U.rr(ctx, d.x - 9, d.y - 7 + by, 18, 14, 3); ctx.fill(); U.text(ctx, d.k === "ammo" ? "▮" : d.k === "med" ? "+" : "●", d.x, d.y + by, 11, d.k === "med" ? "#dc2626" : "#fde68a", "center", 900); }
          }
          for (const s of R.sentries) {
            if (!vis(s.x, s.y, 30)) continue;
            GG.shadow(ctx, s.x + 2, s.y + 4, 13, 11, 0.4); ctx.fillStyle = "#3f3f46"; ctx.beginPath(); ctx.arc(s.x, s.y, 12, 0, 7); ctx.fill();
            ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a); ctx.fillStyle = "#18181b"; ctx.fillRect(0, -3, 18, 6); ctx.fillStyle = "#4ade80"; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fill(); ctx.restore();
          }
        }
        M.rects.forEach(q => { if (vis(q.x + q.w / 2, q.y + q.h / 2, Math.max(q.w, q.h))) drawRect(ctx, q, t); });
        M.circles.forEach(c => { if (c.k === "hay" && vis(c.x, c.y, c.r)) drawCircle(ctx, c, t); });
        M.lamps.forEach(l => { if (vis(l.x, l.y, 10)) drawLamp(ctx, l, t); });
        if (R) {
          for (const z of R.zs) if (vis(z.x, z.y, z.r + 20)) drawZombie(ctx, z, t);
          drawPlayer(ctx, R.p, t, R.cur);
          for (const b of R.bullets) {
            if (b.flame) { const k = b.t / 0.42; ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = k > 0.6 ? "rgba(254,240,138,.5)" : k > 0.3 ? "rgba(249,115,22,.45)" : "rgba(127,29,29,.35)"; ctx.beginPath(); ctx.arc(b.x, b.y, 6 + (1 - k) * 16, 0, 7); ctx.fill(); ctx.globalCompositeOperation = "source-over"; continue; }
            ctx.strokeStyle = b.rifle ? "#fef9c3" : "#fde68a"; ctx.lineWidth = b.rifle ? 3 : 2; ctx.beginPath(); ctx.moveTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
          for (const s of R.spit) { const k = s.t / s.dur, hgt = Math.sin(k * Math.PI) * 40; GG.shadow(ctx, s.x, s.y, 5, 3, 0.3); ctx.fillStyle = "#5eead4"; ctx.beginPath(); ctx.arc(s.x, s.y - hgt, 6, 0, 7); ctx.fill(); }
          for (const n of R.nades) { const k = Math.min(1, n.t / n.dur), hgt = Math.sin(k * Math.PI) * 50; GG.shadow(ctx, n.x, n.y, 5, 3, 0.35); ctx.fillStyle = "#365314"; ctx.beginPath(); ctx.arc(n.x, n.y - hgt, 5, 0, 7); ctx.fill(); if (n.t > n.dur && Math.floor(t * 16) % 2) { ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(n.x, n.y - 2, 2, 0, 7); ctx.fill(); } }
          for (const s of R.shocks) { const a = Math.max(0, 1 - s.r / 300); ctx.strokeStyle = `rgba(251,146,60,${a})`; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * 0.85, 0, 0, 7); ctx.stroke(); }
        }
        M.circles.forEach(c => { if (c.k === "tree" && vis(c.x, c.y, c.r * 1.4)) drawTree(ctx, c, t); });
        ctx.restore();
      }
      // darkness with cut-out lights (flashlight, lamps, muzzle flashes, fire)
      function drawLights(t) {
        const w = W(), h = H(), q = 0.5, lw = Math.ceil(w * q), lh = Math.ceil(h * q);
        if (light.width !== lw || light.height !== lh) { light.width = lw; light.height = lh; }
        const L = lctx; L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = "source-over";
        L.fillStyle = "rgba(3,6,10,0.82)"; L.fillRect(0, 0, lw, lh);
        L.globalCompositeOperation = "destination-out"; L.setTransform(q, 0, 0, q, -cam.x * q, -cam.y * q);
        const hole = (x, y, r, a = 1) => { if (x + r < cam.x || x - r > cam.x + w || y + r < cam.y || y - r > cam.y + h) return; const g = L.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.55, `rgba(0,0,0,${a * 0.6})`); g.addColorStop(1, "rgba(0,0,0,0)"); L.fillStyle = g; L.fillRect(x - r, y - r, r * 2, r * 2); };
        if (R) {
          const p = R.p, flick = R.hurtT > 0 && Math.random() < 0.3 ? 0.4 : 1;
          hole(p.x, p.y, 110, 0.85);
          const fr = 400, g = L.createRadialGradient(p.x, p.y, 10, p.x, p.y, fr); g.addColorStop(0, `rgba(0,0,0,${flick})`); g.addColorStop(0.7, `rgba(0,0,0,${0.75 * flick})`); g.addColorStop(1, "rgba(0,0,0,0)");
          L.fillStyle = g; L.beginPath(); L.moveTo(p.x, p.y); L.arc(p.x, p.y, fr, p.aim - 0.42, p.aim + 0.42); L.closePath(); L.fill();
          L.globalAlpha = 0.5; L.beginPath(); L.moveTo(p.x, p.y); L.arc(p.x, p.y, fr * 0.9, p.aim - 0.6, p.aim + 0.6); L.closePath(); L.fill(); L.globalAlpha = 1;
          if (R.muzzle > 0 || (R.cur === "flamer" && R.wasFiring)) hole(p.x + Math.cos(p.aim) * 30, p.y + Math.sin(p.aim) * 30, R.cur === "flamer" ? 170 : 150, 0.9);
          for (const f of R.flashes) hole(f.x, f.y, f.r * (f.t / 0.3 * 0.5 + 0.5), 1);
          for (const z of R.zs) if (z.burn > 0) hole(z.x, z.y, 50, 0.7);
          for (const s of R.sentries) hole(s.x, s.y, s.flash > 0 ? 110 : 45, 0.7);
          for (const q of R.pools) if (q.k === "acid") hole(q.x, q.y, q.r * 1.3, 0.35);
        } else hole(MW / 2, MH / 2, 300, 0.8);
        for (const l of M.lamps) hole(l.x, l.y, 150 + Math.sin(t * 9 + l.x) * 3, 0.8);
        ctx.drawImage(light, 0, 0, w, h);
        // warm glow on top of the cut-outs
        for (const l of M.lamps) { const x = l.x - cam.x, y = l.y - cam.y; if (x > -160 && x < w + 160 && y > -160 && y < h + 160) GG.light(ctx, x, y, 120, "rgb(253,230,138)", 0.12); }
        if (R) {
          const px = R.p.x - cam.x, py = R.p.y - cam.y;
          ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(254,249,195,.05)"; ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, 380, R.p.aim - 0.4, R.p.aim + 0.4); ctx.closePath(); ctx.fill(); ctx.globalCompositeOperation = "source-over";
          if (R.muzzle > 0) GG.light(ctx, px + Math.cos(R.p.aim) * 26, py + Math.sin(R.p.aim) * 26, 34, "rgb(253,224,71)", 0.7);
          for (const f of R.flashes) GG.light(ctx, f.x - cam.x, f.y - cam.y, f.r * 0.6, "rgb(251,146,60)", 0.5 * f.t / 0.3);
          ctx.save(); ctx.translate(-cam.x, -cam.y); for (const z of R.zs) drawEyes(ctx, z, t); ctx.restore();
        }
      }

      function button(x, y, w, h, label, fn, o = {}) {
        const i = ui.length, f = !o.noFocus && focus === ui.filter(b => !b.noFocus).length;
        ui.push({ x, y, w, h, fn, noFocus: o.noFocus });
        const dis = o.dis;
        ctx.fillStyle = o.bg || (f ? "rgba(74,222,128,.22)" : "rgba(15,23,18,.85)"); U.rr(ctx, x, y, w, h, 10); ctx.fill();
        ctx.strokeStyle = f ? "#4ade80" : "rgba(255,255,255,.12)"; ctx.lineWidth = f ? 2 : 1; U.rr(ctx, x, y, w, h, 10); ctx.stroke();
        if (o.sub != null) {
          U.text(ctx, label, x + 10, y + h * 0.33, Math.min(14, h * 0.28), dis ? "#6b7280" : "#e8f1ea", "left", 700);
          U.text(ctx, o.sub, x + 10, y + h * 0.7, Math.min(11.5, h * 0.23), dis ? "#4b5563" : "#93a69a", "left", 500);
          if (o.cost != null) U.text(ctx, "🔩" + o.cost, x + w - 10, y + h * 0.33, 13, o.afford ? "#fde68a" : "#f87171", "right", 800);
        } else U.text(ctx, label, x + w / 2, y + h / 2 + 1, o.size || 16, o.col || "#e8f1ea", "center", 800);
        return i;
      }
      function navFocus(n, cols = 1) {
        if (!n) return;
        if (pressed("arrowdown", "s")) focus = Math.min(n - 1, focus + cols);
        if (pressed("arrowup", "w")) focus = Math.max(0, focus - cols);
        if (pressed("arrowright", "d")) focus = Math.min(n - 1, focus + 1);
        if (pressed("arrowleft", "a")) focus = Math.max(0, focus - 1);
        focus = U.clamp(focus, 0, n - 1);
      }
      const focusables = () => ui.filter(b => !b.noFocus);

      function drawHUD(t) {
        const w = W(), h = H(), p = R.p, Wp = WEAPONS[R.cur], o = R.owned[R.cur];
        if (R.hurtT > 0 || p.hp < maxHp() * 0.3) GG.vignette(ctx, w, h, R.hurtT > 0 ? 0.6 : 0.35 + Math.sin(t * 5) * 0.1, "160,20,20");
        // health
        const bw = Math.min(200, w * (w < 640 ? 0.24 : 0.32));
        ctx.fillStyle = "rgba(0,0,0,.55)"; U.rr(ctx, 56, 14, bw + 8, 20, 10); ctx.fill();
        ctx.fillStyle = p.hp > maxHp() * 0.3 ? "#22c55e" : "#ef4444"; U.rr(ctx, 60, 18, bw * U.clamp(p.hp / maxHp(), 0, 1), 12, 6); ctx.fill();
        U.text(ctx, `${Math.ceil(Math.max(0, p.hp))} / ${maxHp()}`, 60 + bw / 2, 24, 11, "#fff", "center", 800);
        U.text(ctx, `🔩 ${R.scrap}`, 60, 48, 15, "#fde68a", "left", 800);
        U.text(ctx, `💣 ${R.grenades}`, 60 + 84, 48, 15, "#fdba74", "left", 800);
        // pause button
        ui.push({ x: 8, y: 10, w: 40, h: 40, fn: () => { state = "pause"; focus = 0; }, noFocus: true });
        ctx.fillStyle = "rgba(0,0,0,.5)"; U.rr(ctx, 8, 10, 40, 40, 10); ctx.fill(); ctx.fillStyle = "#e8f1ea"; ctx.fillRect(21, 21, 5, 18); ctx.fillRect(31, 21, 5, 18);
        // wave + remaining
        const left = R.zs.length + R.toSpawn;
        U.text(ctx, `WAVE ${R.wave}`, w / 2, 22, 18, "#fca5a5", "center", 800);
        U.text(ctx, left ? `${left} husks left` : "Wave clear!", w / 2, 42, 12, "#c9d6cd", "center", 600);
        // boss bar
        const B = R.zs.find(z => z.type === "king");
        if (B) { const kw = Math.min(360, w * 0.6), kx = w / 2 - kw / 2; U.text(ctx, "THE HUSK KING", w / 2, 62, 12, "#fb923c", "center", 800); ctx.fillStyle = "rgba(0,0,0,.6)"; U.rr(ctx, kx - 2, 70, kw + 4, 10, 5); ctx.fill(); ctx.fillStyle = "#f97316"; U.rr(ctx, kx, 72, kw * Math.max(0, B.hp / B.mhp), 6, 3); ctx.fill(); }
        // minimap
        const mmW = Math.min(130, w * 0.22), mmH = mmW * MH / MW, mx = w - mmW - 10, my = 10, sx = mmW / MW;
        ctx.fillStyle = "rgba(0,0,0,.55)"; U.rr(ctx, mx - 3, my - 3, mmW + 6, mmH + 6, 6); ctx.fill();
        ctx.fillStyle = "rgba(120,113,108,.6)"; M.rects.forEach(q => ctx.fillRect(mx + q.x * sx, my + q.y * sx, Math.max(1, q.w * sx), Math.max(1, q.h * sx)));
        ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1; ctx.strokeRect(mx + cam.x * sx, my + cam.y * sx, w * sx, h * sx);
        R.zs.forEach(z => { ctx.fillStyle = z.type === "king" ? "#fb923c" : "#ef4444"; const s = z.type === "king" ? 4 : 2; ctx.fillRect(mx + z.x * sx - s / 2, my + z.y * sx - s / 2, s, s); });
        R.sentries.forEach(s => { ctx.fillStyle = "#4ade80"; ctx.fillRect(mx + s.x * sx - 1.5, my + s.y * sx - 1.5, 3, 3); });
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(mx + p.x * sx, my + p.y * sx, 2.5, 0, 7); ctx.fill();
        // weapon panel (bottom left on desktop, top under minimap on touch)
        const wx = touchUI ? w - mmW - 13 : 14, wy = touchUI ? my + mmH + 10 : h - 64, ww = touchUI ? mmW + 6 : 200;
        ctx.fillStyle = "rgba(0,0,0,.55)"; U.rr(ctx, wx, wy, ww, 50, 10); ctx.fill();
        U.text(ctx, Wp.name, wx + 10, wy + 15, 13, "#e8f1ea", "left", 800);
        const ammo = R.reloadT > 0 ? "Reloading…" : `${o.mag} / ${o.res === Infinity ? "∞" : o.res}`;
        U.text(ctx, ammo, wx + 10, wy + 35, touchUI ? 13 : 16, o.mag === 0 && o.res === 0 ? "#f87171" : R.reloadT > 0 ? "#fde68a" : "#fff", "left", 800);
        if (R.reloadT > 0) { ctx.fillStyle = "#fde68a"; ctx.fillRect(wx + 10, wy + 45, (ww - 20) * (1 - R.reloadT / R.reloadMax), 2); }
        if (!touchUI) { const own = ORDER.filter(k => R.owned[k]); own.forEach((k, i) => U.text(ctx, String(ORDER.indexOf(k) + 1), wx + ww - 12 - (own.length - 1 - i) * 14, wy + 15, 11, k === R.cur ? "#4ade80" : "#6b7280", "center", 800)); }
        // touch controls
        if (touchUI) {
          ctx.globalAlpha = 0.6;
          for (const b of btns()) {
            const cd = b.id === "roll" && p.rollCd > 0, empty = b.id === "nade" && R.grenades <= 0;
            ctx.fillStyle = cd || empty ? "rgba(20,20,20,.7)" : "rgba(30,41,34,.85)"; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
            ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2; ctx.stroke();
            U.text(ctx, b.ic, b.x, b.y + 1, b.r * 0.8, "#fff", "center", 800);
          }
          [joyL, joyR].forEach((j, i) => { if (j.id == null) return; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(j.ox, j.oy, 42, 0, 7); ctx.stroke(); ctx.fillStyle = i ? "#fca5a5" : "#fff"; ctx.beginPath(); const dx = j.x - j.ox, dy = j.y - j.oy, d = Math.hypot(dx, dy), k = d > 42 ? 42 / d : 1; ctx.arc(j.ox + dx * k, j.oy + dy * k, 16, 0, 7); ctx.fill(); });
          ctx.globalAlpha = 1;
          if (R.wave === 1 && R.kills < 3) { U.text(ctx, "Left thumb: move", w * 0.22, h - 30, 13, "rgba(255,255,255,.6)", "center", 600); U.text(ctx, "Right thumb: aim + fire", w * 0.62, h - 30, 13, "rgba(255,255,255,.6)", "center", 600); }
        } else if (R.wave === 1 && R.kills < 3) U.text(ctx, "WASD move · mouse aim · click shoot · R reload · G grenade · Shift roll", w / 2, h - 24, 13, "rgba(255,255,255,.65)", "center", 500);
        // crosshair (mouse)
        if (!touchUI && mouse.used) { ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 2; const s = 8 + (R.fireCd > 0 ? 3 : 0); ctx.beginPath(); ctx.moveTo(mouse.x - s, mouse.y); ctx.lineTo(mouse.x - 3, mouse.y); ctx.moveTo(mouse.x + 3, mouse.y); ctx.lineTo(mouse.x + s, mouse.y); ctx.moveTo(mouse.x, mouse.y - s); ctx.lineTo(mouse.x, mouse.y - 3); ctx.moveTo(mouse.x, mouse.y + 3); ctx.lineTo(mouse.x, mouse.y + s); ctx.stroke(); }
        if (R.banner && R.banner.t > 0) { ctx.globalAlpha = Math.min(1, R.banner.t); U.text(ctx, R.banner.s, w / 2, h * 0.3, Math.min(38, w / 14), R.banner.c || "#e8f1ea", "center", 800); ctx.globalAlpha = 1; }
        if (o.mag === 0 && R.reloadT <= 0 && Math.floor(t * 3) % 2) U.text(ctx, o.res > 0 ? "RELOAD (R)" : "OUT OF AMMO: SWITCH GUNS", p.x - cam.x, p.y - cam.y + 34, 12, "#fca5a5", "center", 800);
      }

      function drawShop(t) {
        const w = W(), h = H(), items = shopItems(), cols = w >= 700 ? 3 : 2;
        ctx.fillStyle = "rgba(4,8,6,.82)"; ctx.fillRect(0, 0, w, h);
        U.text(ctx, `WAVE ${R.wave} SURVIVED`, w / 2, 34, Math.min(30, w / 16), "#4ade80", "center", 800);
        U.text(ctx, `🔩 ${R.scrap} scrap   ·   ❤ ${Math.ceil(R.p.hp)}/${maxHp()}   ·   💣 ${R.grenades}`, w / 2, 64, 14, "#fde68a", "center", 700);
        const cw = Math.min(230, (w - 30 - (cols - 1) * 8) / cols), ch = Math.min(52, (h - 160) / Math.ceil(items.length / cols) - 6), gx = w / 2 - (cols * cw + (cols - 1) * 8) / 2;
        items.forEach((it, i) => {
          const x = gx + (i % cols) * (cw + 8), y = 84 + Math.floor(i / cols) * (ch + 6);
          const dis = it.cost == null || it.ok === false;
          button(x, y, cw, ch, it.t, () => buy(it), { sub: it.ok === false && it.cost != null ? (it.t === "Medkit" ? "Health is full" : it.t === "Grenade" ? "Pouch is full" : "Reserves are full") : it.d, cost: it.cost, afford: R.scrap >= (it.cost || 0), dis });
        });
        const by = 84 + Math.ceil(items.length / cols) * (ch + 6) + 6;
        button(w / 2 - 110, Math.min(by, h - 56), 220, 46, `▶ Start wave ${R.wave + 1}`, () => { startWave(); }, { bg: "rgba(22,101,52,.9)", size: 17 });
        const n = focusables().length;
        if (pressed(" ")) { const b = focusables()[focus]; b && b.fn(); }
        navFocus(n, cols);
        if (pressed("enter")) startWave();
        if (!touchUI) U.text(ctx, "Click to buy · arrows + Space · Enter = next wave", w / 2, h - 10, 11, "#6b7280", "center", 500);
      }
      function drawMenu(t) {
        const w = W(), h = H();
        ctx.fillStyle = "rgba(4,8,6,.55)"; ctx.fillRect(0, 0, w, h);
        const s = Math.min(64, w / 9);
        U.text(ctx, "DEAD ACRE", w / 2, h * 0.2, s, "#fca5a5", "center", 800);
        U.text(ctx, "Hold the farm. Survive the night.", w / 2, h * 0.2 + s * 0.75, Math.min(18, w / 26), "#c9d6cd", "center", 500);
        U.text(ctx, `Best: wave ${save.best}  ·  ${save.bestScore.toLocaleString()} pts  ·  ${save.kills.toLocaleString()} husks felled`, w / 2, h * 0.2 + s * 1.3, 13, "#93a69a", "center", 600);
        const bw = Math.min(260, w - 40);
        button(w / 2 - bw / 2, h * 0.43, bw, 52, "▶ Start the night", () => { startRun(); startWave(); }, { bg: "rgba(127,29,29,.85)", size: 18 });
        // perks
        const py = h * 0.43 + 76; U.text(ctx, "PERKS (unlocked by surviving waves)", w / 2, py, 12, "#6b7280", "center", 800);
        PERKS.forEach((pk, i) => { const on = perk(i), y = py + 24 + i * 36; U.text(ctx, `${on ? "✔" : "🔒"} Wave ${pk.wave}: ${pk.name}`, w / 2, y, 13, on ? "#4ade80" : "#c9d6cd", "center", 700); U.text(ctx, pk.desc, w / 2, y + 15, 11, on ? "#93a69a" : "#6b7280", "center", 500); });
        if (pressed(" ", "enter")) { startRun(); startWave(); }
      }
      function drawPause() {
        const w = W(), h = H();
        ctx.fillStyle = "rgba(4,8,6,.75)"; ctx.fillRect(0, 0, w, h);
        U.text(ctx, "PAUSED", w / 2, h * 0.3, 40, "#e8f1ea", "center", 800);
        button(w / 2 - 110, h * 0.42, 220, 48, "Resume", () => { state = "run"; });
        button(w / 2 - 110, h * 0.42 + 60, 220, 48, "Give up the farm", () => { gameOver(); });
        navFocus(2); if (pressed(" ")) { const b = focusables()[focus]; b && b.fn(); }
        else if (pressed("escape", "p", "enter")) state = "run";
      }
      function drawOver(t, dt) {
        const w = W(), h = H(); overT += dt;
        ctx.fillStyle = `rgba(30,4,4,${Math.min(0.8, overT)})`; ctx.fillRect(0, 0, w, h);
        U.text(ctx, "THE FARM HAS FALLEN", w / 2, h * 0.28, Math.min(40, w / 14), "#f87171", "center", 800);
        U.text(ctx, `Survived ${Math.max(0, R.wave - 1)} wave${R.wave - 1 === 1 ? "" : "s"} · ${R.kills} husks · ${R.score.toLocaleString()} pts`, w / 2, h * 0.28 + 40, 15, "#e8f1ea", "center", 600);
        U.text(ctx, `Best: wave ${save.best} · ${save.bestScore.toLocaleString()} pts`, w / 2, h * 0.28 + 64, 13, "#93a69a", "center", 500);
        if (R.newPerk) U.text(ctx, `🔓 New perk: ${R.newPerk.name}! ${R.newPerk.desc}`, w / 2, h * 0.28 + 94, 14, "#4ade80", "center", 700);
        if (overT > 1) {
          button(w / 2 - 110, h * 0.58, 220, 48, "Try again", () => { startRun(); startWave(); });
          button(w / 2 - 110, h * 0.58 + 60, 220, 48, "Menu", () => { state = "menu"; });
          navFocus(2); if (pressed(" ", "enter")) { const b = focusables()[focus]; b && b.fn(); }
        }
      }

      // test hook (used by tests/da_test.py)
      GG._da = { get R() { return R; }, get state() { return state; }, set state(v) { state = v; }, startRun, startWave, cam };
      api.loop((dt, t) => {
        ui = [];
        if (state === "run") { update(dt, t); if (R.banner) R.banner.t -= dt; }
        if (state === "menu") { menuT += dt; }
        fx.begin(ctx, dt);
        drawWorld(t);
        if (R || state === "menu") { ctx.save(); ctx.translate(-cam.x, -cam.y); fx.draw(ctx, state === "pause" ? 0 : dt); ctx.restore(); }
        drawLights(t);
        fx.end(ctx, W(), H(), dt);
        if (state === "run") drawHUD(t);
        else if (state === "shop") drawShop(t);
        else if (state === "menu") drawMenu(t);
        else if (state === "pause") drawPause();
        else if (state === "over") drawOver(t, dt);
      });

      return {
        destroy() { offPtr(); canvas.removeEventListener("contextmenu", noMenu); canvas.removeEventListener("wheel", wheel); document.removeEventListener("visibilitychange", onVis); },
        resize() {}
      };
    }
  });
})();
