/* Thornblade — top-down hack and slash.
 * Keyboard: WASD/arrows move · Space/J slash · Shift/K dash
 * Touch: drag on the left side to move · tap the right side to slash toward your finger · ⚡ to dash */
(function () {
  const W = 800, H = 500;

  /* ---------- arena art (cached) ---------- */
  function arenaArt() {
    return GG.cache("tb-arena", W, H, (ctx) => {
      const r = GG.seeded(11);
      ctx.fillStyle = "#13251a"; ctx.fillRect(0, 0, W, H);
      // mottled moss
      for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, s = 10 + r() * 40; const g = ctx.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, r() < 0.5 ? "rgba(52,92,56,.35)" : "rgba(10,20,14,.35)"); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(x - s, y - s, s * 2, s * 2); }
      // central flagstone circle
      const cx = W / 2, cy = H / 2;
      for (let ring = 0; ring < 5; ring++) {
        const rad = 40 + ring * 36, n = 8 + ring * 6;
        for (let i = 0; i < n; i++) {
          if (r() < 0.12) continue;
          const a0 = i / n * 6.283 + ring * 0.3, a1 = (i + 1) / n * 6.283 + ring * 0.3 - 0.05;
          const shade = 58 + Math.floor(r() * 22);
          ctx.fillStyle = `rgb(${shade},${shade + 6},${shade - 4})`;
          ctx.beginPath(); ctx.ellipse(cx, cy, rad + 32, (rad + 32) * 0.72, 0, a0, a1); ctx.ellipse(cx, cy, rad + 2, (rad + 2) * 0.72, 0, a1, a0, true); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 1.5; ctx.stroke();
        }
      }
      ctx.fillStyle = "#4b5143"; ctx.beginPath(); ctx.ellipse(cx, cy, 40, 29, 0, 0, 7); ctx.fill();
      // rune circle
      ctx.strokeStyle = "rgba(74,222,128,.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, 30, 21, 0, 0, 7); ctx.stroke();
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; ctx.fillStyle = "rgba(134,239,172,.5)"; ctx.fillRect(cx + Math.cos(a) * 30 - 2, cy + Math.sin(a) * 21 - 2, 4, 4); }
      // moss creeping over stones
      for (let i = 0; i < 160; i++) { const a = r() * 6.283, d = 60 + r() * 170; const x = cx + Math.cos(a) * d * 1.1, y = cy + Math.sin(a) * d * 0.75; ctx.fillStyle = `rgba(${40 + r() * 30},${90 + r() * 40},50,.55)`; ctx.beginPath(); ctx.ellipse(x, y, 3 + r() * 9, 2 + r() * 5, r() * 3, 0, 7); ctx.fill(); }
      // grass tufts
      for (let i = 0; i < 700; i++) { const x = r() * W, y = r() * H; if (((x - cx) / 1.1) ** 2 + ((y - cy) / 0.75) ** 2 < 200 ** 2) continue; ctx.strokeStyle = r() < 0.5 ? "rgba(74,124,70,.8)" : "rgba(34,70,40,.9)"; ctx.lineWidth = 1.2; for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (j - 1) * 3 + (r() - 0.5) * 2, y - 5 - r() * 6); ctx.stroke(); } }
      // roots
      for (let i = 0; i < 9; i++) { let x = r() < 0.5 ? r() * 60 : W - r() * 60, y = r() * H; ctx.strokeStyle = "#2a1d12"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (W / 2 - x) * 0.12 + (r() - 0.5) * 40; y += (r() - 0.5) * 50; ctx.lineTo(x, y); } ctx.stroke(); }
      // border trees & rocks (top-down canopies)
      for (let i = 0; i < 46; i++) {
        const side = i % 4; let x, y;
        if (side === 0) { x = r() * W; y = -10 + r() * 22; } else if (side === 1) { x = r() * W; y = H + 10 - r() * 22; } else if (side === 2) { x = -10 + r() * 24; y = r() * H; } else { x = W + 10 - r() * 24; y = r() * H; }
        const s = 22 + r() * 22;
        ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.arc(x + 6, y + 8, s, 0, 7); ctx.fill();
        ctx.fillStyle = ["#0f2e1c", "#123722", "#0c2617"][i % 3]; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(74,124,70,.35)"; ctx.beginPath(); ctx.arc(x - s * 0.3, y - s * 0.3, s * 0.5, 0, 7); ctx.fill();
      }
      // glowing mushrooms
      for (let i = 0; i < 14; i++) { const x = 50 + r() * (W - 100), y = 40 + r() * (H - 80); if (((x - cx) / 1.1) ** 2 + ((y - cy) / 0.75) ** 2 < 210 ** 2) continue; for (let j = 0; j < 3; j++) { const mx = x + j * 6 - 6, my = y + (j % 2) * 4; ctx.fillStyle = "#e0f2fe"; ctx.fillRect(mx - 1, my, 2, 5); ctx.fillStyle = "#22d3ee"; ctx.beginPath(); ctx.arc(mx, my, 3.5, Math.PI, 0); ctx.fill(); } }
    });
  }

  function drawKnight(ctx, p, t) {
    const walk = p.moving ? Math.sin(t * 14) : 0, f = p.face;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1.25, 1.25);
    if (p.inv > 0 && p.dash <= 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = 0.5;
    GG.shadow(ctx, 0, 16, 15, 6, 0.45);
    // legs
    ctx.fillStyle = "#3f3f46"; ctx.fillRect(-6, 6 + walk * 2, 5, 10 - walk * 2); ctx.fillRect(1, 6 - walk * 2, 5, 10 + walk * 2);
    // cape (flows opposite to facing)
    const cx = -Math.cos(f) * 10, cy = -Math.sin(f) * 6 + 6;
    ctx.fillStyle = "#14532d"; ctx.beginPath(); ctx.moveTo(-9, -6); ctx.quadraticCurveTo(cx - 6 + walk * 2, cy + 10, cx, cy + 14); ctx.quadraticCurveTo(cx + 6 - walk * 2, cy + 10, 9, -6); ctx.fill();
    // shield arm (off side)
    const sx = Math.cos(f + 1.6) * 11, sy = Math.sin(f + 1.6) * 7 + 2;
    // body
    ctx.fillStyle = "#9ca3af"; ctx.beginPath(); ctx.ellipse(0, 0, 10, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#166534"; ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(6, -6); ctx.lineTo(5, 9); ctx.lineTo(0, 11); ctx.lineTo(-5, 9); ctx.fill();
    ctx.fillStyle = "#4ade80"; ctx.beginPath(); ctx.ellipse(0, 1, 2.5, 4, 0, 0, 7); ctx.fill(); // leaf crest
    ctx.fillStyle = "#78350f"; ctx.fillRect(-7, 6, 14, 2.5);
    // shield
    ctx.save(); ctx.translate(sx, sy); ctx.fillStyle = "#a16207"; ctx.beginPath(); ctx.moveTo(-5, -6); ctx.lineTo(5, -6); ctx.lineTo(5, 2); ctx.lineTo(0, 8); ctx.lineTo(-5, 2); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#4ade80"; ctx.beginPath(); ctx.ellipse(0, 0, 2, 3.5, 0, 0, 7); ctx.fill(); ctx.restore();
    // helmet
    ctx.fillStyle = "#d1d5db"; ctx.beginPath(); ctx.arc(0, -12, 8, 0, 7); ctx.fill();
    ctx.fillStyle = "#e5e7eb"; ctx.beginPath(); ctx.arc(-2.5, -14.5, 3, 0, 7); ctx.fill();
    ctx.fillStyle = "#111827"; ctx.save(); ctx.translate(0, -12); ctx.rotate(Math.cos(f) > 0 ? 0 : Math.PI); ctx.fillRect(1, -1.5, 7, 3); ctx.restore();
    ctx.fillStyle = "#22c55e"; ctx.beginPath(); ctx.moveTo(0, -19); ctx.quadraticCurveTo(-Math.cos(f) * 10, -26, -Math.cos(f) * 14, -20 + walk); ctx.quadraticCurveTo(-Math.cos(f) * 6, -22, 0, -19); ctx.fill();
    // sword
    const swingA = p.swing > 0 ? f - 1.2 + (1 - p.swing / 0.18) * 2.4 : f + 0.9;
    ctx.save(); ctx.rotate(swingA); ctx.translate(9, 0);
    ctx.fillStyle = "#78350f"; ctx.fillRect(-3, -1.5, 6, 3); ctx.fillStyle = "#fbbf24"; ctx.fillRect(3, -4.5, 2.5, 9);
    const bl = ctx.createLinearGradient(5, 0, 33, 0); bl.addColorStop(0, "#d1fae5"); bl.addColorStop(1, "#6ee7b7");
    ctx.fillStyle = bl; ctx.beginPath(); ctx.moveTo(5, -2.2); ctx.lineTo(30, -1.4); ctx.lineTo(34, 0); ctx.lineTo(30, 1.4); ctx.lineTo(5, 2.2); ctx.fill();
    ctx.restore();
    ctx.restore();
    if (p.swing > 0 || p.dash > 0) GG.light(ctx, p.x + Math.cos(f) * 20, p.y + Math.sin(f) * 20, 40, "rgb(110,231,183)", 0.25);
  }

  function drawFoe(ctx, e, t) {
    const fl = e.hit > 0;
    ctx.save(); ctx.translate(e.x, e.y);
    GG.shadow(ctx, 0, e.r * 0.95, e.r * 0.95, e.r * 0.35, 0.4);
    if (e.kind === "imp") {
      const flap = Math.sin(t * 22 + e.id) * 0.5;
      ctx.fillStyle = fl ? "#fff" : "#4c1d95";
      [-1, 1].forEach(sd => { ctx.save(); ctx.scale(sd, 1); ctx.rotate(flap); ctx.beginPath(); ctx.moveTo(4, -2); ctx.quadraticCurveTo(18, -16, 22, -2); ctx.quadraticCurveTo(16, -4, 14, 2); ctx.quadraticCurveTo(10, 0, 4, 4); ctx.fill(); ctx.restore(); });
      const g = ctx.createRadialGradient(-3, -4, 1, 0, 0, e.r); g.addColorStop(0, fl ? "#fff" : "#a78bfa"); g.addColorStop(1, fl ? "#fff" : "#6d28d9");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, e.r, 0, 7); ctx.fill();
      ctx.fillStyle = "#1e1b4b"; ctx.beginPath(); ctx.moveTo(-7, -8); ctx.lineTo(-10, -17); ctx.lineTo(-3, -10); ctx.moveTo(7, -8); ctx.lineTo(10, -17); ctx.lineTo(3, -10); ctx.fill();
      ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.ellipse(-4, -2, 2.6, 3.4, 0.3, 0, 7); ctx.ellipse(4, -2, 2.6, 3.4, -0.3, 0, 7); ctx.fill();
      ctx.fillStyle = "#1e1b4b"; ctx.fillRect(-4, 5, 8, 2);
    } else if (e.kind === "brute") {
      const st = Math.sin(t * 6 + e.id) * 2;
      ctx.fillStyle = fl ? "#fff" : "#44403c"; ctx.beginPath(); ctx.arc(-e.r * 0.95, 4 + st, 8, 0, 7); ctx.arc(e.r * 0.95, 4 - st, 8, 0, 7); ctx.fill();
      const g = ctx.createRadialGradient(-5, -6, 2, 0, 0, e.r); g.addColorStop(0, fl ? "#fff" : "#78716c"); g.addColorStop(1, fl ? "#fff" : "#3f3a36");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, e.r, e.r * 0.92, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.45)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-8, -12); ctx.lineTo(-3, -4); ctx.lineTo(-7, 4); ctx.moveTo(9, -8); ctx.lineTo(5, 2); ctx.stroke();
      ctx.fillStyle = "#3f6212"; ctx.beginPath(); ctx.ellipse(-4, -e.r * 0.75, 10, 5, -0.2, 0, 7); ctx.fill(); ctx.fillStyle = "#65a30d"; ctx.beginPath(); ctx.ellipse(-6, -e.r * 0.8, 5, 2.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.arc(-6, -2, 3, 0, 7); ctx.arc(6, -2, 3, 0, 7); ctx.fill();
      GG.light(ctx, 0, -2, 20, "rgb(249,115,22)", 0.2);
    } else if (e.kind === "titan") {
      const st = Math.sin(t * 3) * 3, R = e.r;
      GG.light(ctx, 0, -6, 60, "rgb(132,204,22)", 0.15);
      ctx.fillStyle = fl ? "#fff" : "#3f3a36"; ctx.beginPath(); ctx.arc(-R * 0.95, 8 + st, 13, 0, 7); ctx.arc(R * 0.95, 8 - st, 13, 0, 7); ctx.fill();
      const g = ctx.createRadialGradient(-10, -12, 4, 0, 0, R); g.addColorStop(0, fl ? "#fff" : "#6b6560"); g.addColorStop(1, fl ? "#fff" : "#2a2623");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#3f6212"; ctx.beginPath(); ctx.ellipse(-6, -R * 0.7, R * 0.7, R * 0.28, -0.15, 0, 7); ctx.fill();
      ctx.fillStyle = "#65a30d"; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-R * 0.6 + i * R * 0.24, -R * 0.78 + Math.sin(i) * 3, 4, 0, 7); ctx.fill(); }
      ctx.strokeStyle = "rgba(0,0,0,.5)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(-6, 4); ctx.lineTo(-12, 14); ctx.moveTo(12, -4); ctx.lineTo(6, 10); ctx.stroke();
      const eg = e.cd < 0.8 ? "#fef08a" : "#a3e635";
      ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(-9, -6, 4.5, 0, 7); ctx.arc(9, -6, 4.5, 0, 7); ctx.fill();
      GG.light(ctx, 0, -6, 30, e.cd < 0.8 ? "rgb(254,240,138)" : "rgb(163,230,53)", 0.35);
    } else {
      // spitter: corrupted carnivorous plant
      const open = e.cd < 0.5 ? 0.6 : 0.15 + Math.sin(t * 4 + e.id) * 0.08;
      ctx.strokeStyle = "#365314"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, e.r); ctx.quadraticCurveTo(-6, 4, 0, -2); ctx.stroke();
      [-1, 1].forEach(sd => { ctx.fillStyle = "#4d7c0f"; ctx.beginPath(); ctx.ellipse(sd * 9, e.r * 0.8, 8, 3, sd * 0.4, 0, 7); ctx.fill(); });
      ctx.save(); ctx.translate(0, -4); ctx.rotate(Math.atan2(e.ty || 0, e.tx || 1));
      ctx.fillStyle = fl ? "#fff" : "#be185d";
      ctx.beginPath(); ctx.arc(0, 0, e.r, open, Math.PI * 2 - open); ctx.lineTo(0, 0); ctx.fill();
      ctx.fillStyle = "#fbcfe8"; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * 0.5) * e.r * 0.9, Math.sin(i * 0.5) * e.r * 0.9, 1.6, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#4a044e"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, e.r * 0.7, -open, open); ctx.fill();
      ctx.restore();
      GG.light(ctx, 0, -4, 18, "rgb(244,114,182)", 0.2);
    }
    ctx.restore();
    if (e.hp < e.max) { const w = e.r * 2; ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(e.x - w / 2, e.y - e.r - 12, w, 4); ctx.fillStyle = "#f87171"; ctx.fillRect(e.x - w / 2, e.y - e.r - 12, w * e.hp / e.max, 4); }
  }

  function scene(ctx, t) {
    ctx.drawImage(arenaArt(), 0, 0, W, H);
    GG.light(ctx, W / 2, H / 2, 260, "rgb(187,247,208)", 0.08);
    // pulsing rune glow
    GG.light(ctx, W / 2, H / 2, 50, "rgb(74,222,128)", 0.12 + Math.sin(t * 2) * 0.05);
  }
  function post(ctx, t) {
    GG.motes(ctx, W, H, t, 26, "rgb(190,242,100)", { r: 6, a: 0.9, seed: 3 });
    GG.vignette(ctx, W, H, 0.75, "2,8,5");
  }

  GG.registerGame({
    id: "thornblade", title: "Thornblade", category: "Action", tags: ["hack and slash", "action", "arena"],
    desc: "Carve through blight hordes in a cursed glade. Slash, dash, chain combos, and face the Rot Titan.", w: W, h: H,
    howto: {
      goal: "Survive endless waves of blight creatures in the glade. Every 5th wave the Rot Titan appears. Watch for its glowing eyes, then dash through its shockwave.",
      touch: ["Drag your left thumb anywhere on the left side to move", "Tap the right side to slash toward your finger", "Tap ⚡ to dash (you can't be hurt mid-dash)"],
      keys: ["WASD or arrow keys to move", "Space or J to slash, or click toward an enemy", "Shift or K to dash"],
      pad: ["Left stick or d-pad to move", "A or X to slash", "B or Y to dash"],
      tips: ["Green leaves restore 2 hearts", "Kill quickly to build combos for bonus points", "Pink spitters keep their distance, so dash in and slash"]
    },
    thumb(ctx, w, h, t) {
      ctx.save(); const s = Math.max(w / W, h / H); ctx.translate((w - W * s) / 2, (h - H * s) / 2); ctx.scale(s, s);
      scene(ctx, t);
      const ph = t % 0.7;
      const p = { x: 400, y: 250, face: t * 1.5, swing: ph < 0.18 ? 0.18 - ph : 0, inv: 0, moving: true, dash: 0 };
      const foes = [];
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + t * 0.35, d = 115 + Math.sin(t * 1.3 + i) * 18; foes.push({ x: 400 + Math.cos(a) * d * 1.5, y: 250 + Math.sin(a) * d, r: i % 4 === 0 ? 20 : i % 4 === 2 ? 13 : 12, kind: i % 4 === 0 ? "brute" : i % 4 === 2 ? "spitter" : "imp", id: i, hit: 0, hp: 1, max: 1, cd: 2, tx: -Math.cos(a), ty: -Math.sin(a) }); }
      foes.concat([{ k: 1, y: p.y }]).sort((a, b) => a.y - b.y).forEach(o => o.k ? drawKnight(ctx, p, t) : drawFoe(ctx, o, t));
      if (p.swing > 0) { ctx.strokeStyle = "rgba(167,243,208,.8)"; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(400, 250, 52, p.face - 1.1, p.face + 1.1); ctx.stroke(); }
      post(ctx, t); ctx.restore();
    },
    create(canvas, ctx, api) {
      const U = GG.util, K = api.keys, fx = GG.FX();
      let p, foes, bolts, drops, wave, kills, combo, comboT, over, eid, waveT, slashes, ghosts, banner, shocks = [], overAt = 0;
      const MAXHP = api.twist === "glass" ? 4 : 10, HIT = api.twist === "glass" ? 2 : 1; // daily twist: fewer hearts, harder hits
      const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
      const dashBtn = { x: W - 62, y: H - 62, r: 34 };
      function reset() {
        p = { x: W / 2, y: H / 2, hp: MAXHP, face: 0, swing: 0, atkCd: 0, dash: 0, dashCd: 0, inv: 0, moving: false };
        foes = []; bolts = []; drops = []; slashes = []; ghosts = []; shocks = []; wave = 0; kills = 0; combo = 0; comboT = 0; over = false; eid = 0; waveT = 1.2; banner = 0; api.score(0);
      }
      reset();
      function spawnWave() {
        wave++; banner = 1.6; const rnd = api.rng(wave), rand = (a, b) => a + rnd() * (b - a);
        const swarm = api.twist === "swarm", swift = api.twist === "swift" ? 1.4 : 1; // daily twists
        const boss = wave % (api.twist === "titans" ? 3 : 5) === 0;
        if (boss) {
          const hp = 26 + wave * 2;
          foes.push({ id: eid++, kind: "titan", x: W / 2, y: 40, r: 34, hp, max: hp, sp: 38 + wave, hit: 0, kx: 0, ky: 0, cd: 3, tx: 0, ty: 1, spawnT: 0.5, boss: true });
          fx.shake(10); fx.burst({ x: W / 2, y: 40, n: 30, c: ["#65a30d", "#3f3a36", "#a3e635"], sp: 160, life: 0.8, size: 5 });
        }
        const n = (boss ? 3 + wave / 2 : 4 + wave * 2) * (swarm ? 1.7 : 1);
        for (let i = 0; i < n; i++) {
          const side = Math.floor(rnd() * 4);
          const x = side === 0 ? 30 : side === 1 ? W - 30 : rand(30, W - 30);
          const y = side === 2 ? 30 : side === 3 ? H - 30 : rand(30, H - 30);
          const r = rnd();
          const kind = swarm ? "imp" : wave > 2 && r < 0.18 ? "brute" : wave > 3 && r < 0.36 ? "spitter" : "imp";
          const S = { imp: [12, 2, 95], brute: [20, 7, 55], spitter: [13, 3, 45] }[kind];
          const hp = swarm ? 1 : S[1] + Math.floor(wave / 4);
          foes.push({ id: eid++, kind, x, y, r: S[0], hp, max: hp, sp: (S[2] + wave * 2) * swift, hit: 0, kx: 0, ky: 0, cd: rand(1, 3), tx: 1, ty: 0, spawnT: 0.5 });
          fx.burst({ x, y, n: 10, c: ["#7c3aed", "#a78bfa", "#1e1b4b"], sp: 90, life: 0.6, size: 4 });
        }
      }
      function slash(ax, ay) {
        if (over) { if (performance.now() - overAt > 900) reset(); return; }
        if (p.atkCd > 0) return;
        if (ax != null) p.face = Math.atan2(ay - p.y, ax - p.x);
        p.atkCd = 0.3; p.swing = 0.18;
        slashes.push({ a: p.face, t: 0 });
        let hitAny = false;
        for (const e of foes) {
          const d = Math.hypot(e.x - p.x, e.y - p.y), ang = Math.atan2(e.y - p.y, e.x - p.x);
          const da = Math.abs(((ang - p.face + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          if (d < 62 + e.r && da < 1.05) {
            const crit = Math.random() < 0.15, dmg = (crit ? 2 : 1) * HIT;
            e.hp -= dmg; e.hit = 0.1; e.kx = Math.cos(ang) * (e.kind === "brute" ? 160 : 300); e.ky = Math.sin(ang) * (e.kind === "brute" ? 160 : 300);
            GG.sfx("slash"); fx.burst({ x: e.x, y: e.y, n: 8, c: ["#e9d5ff", "#a78bfa", "#fff"], sp: 220, life: 0.3, shape: "spark", size: 2.5, angle: ang, spread: 1.4 });
            fx.text(e.x, e.y - e.r - 6, crit ? "CRIT " + dmg : String(dmg), crit ? "#fde047" : "#fff", crit ? 20 : 15);
            hitAny = true;
          }
        }
        if (hitAny) fx.shake(4);
        bolts = bolts.filter(b => { const hit = Math.hypot(b.x - p.x, b.y - p.y) < 58; if (hit) fx.burst({ x: b.x, y: b.y, n: 8, c: ["#86efac", "#fff"], sp: 120, life: 0.3, glow: true, size: 2 }); return !hit; });
      }
      function dash() { if (p.dashCd > 0 || over) return; p.dash = 0.16; p.dashCd = api.twist === "swift" ? 0.45 : 0.9; p.inv = Math.max(p.inv, 0.25); fx.burst({ x: p.x, y: p.y + 10, n: 10, c: "rgba(187,247,208,.6)", sp: 80, life: 0.4, size: 5 }); }
      function hurt(n) { GG.sfx("hurt"); p.hp -= n; p.inv = 0.7; combo = 0; fx.shake(9); fx.flash("#ef4444"); fx.burst({ x: p.x, y: p.y, n: 12, c: ["#f87171", "#fecaca"], sp: 160, life: 0.4, size: 3 }); }

      const off = GG.pointer(canvas, api, {
        down(pt, e) {
          if (over) { reset(); return; }
          if (Math.hypot(pt.x - dashBtn.x, pt.y - dashBtn.y) < dashBtn.r + 8) { dash(); return; }
          if (pt.x < W * 0.42 && e.pointerType !== "mouse") { joy.id = e.pointerId; joy.ox = joy.x = pt.x; joy.oy = joy.y = pt.y; return; }
          slash(pt.x, pt.y);
        },
        move(pt, e) { if (e.pointerId === joy.id) { joy.x = pt.x; joy.y = pt.y; } },
        up(pt, e) { if (e.pointerId === joy.id) joy.id = null; }
      });

      api.loop((dt, t) => {
        if (!over) {
          let mx = (K["d"] || K["arrowright"] ? 1 : 0) - (K["a"] || K["arrowleft"] ? 1 : 0);
          let my = (K["s"] || K["arrowdown"] ? 1 : 0) - (K["w"] || K["arrowup"] ? 1 : 0);
          if (joy.id !== null) { const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy); if (d > 6) { mx = dx / Math.max(d, 40); my = dy / Math.max(d, 40); } }
          if (K[" "] || K["j"]) slash();
          if (K["shift"] || K["k"]) dash();
          const ml = Math.hypot(mx, my); p.moving = ml > 0.1;
          if (ml > 1) { mx /= ml; my /= ml; }
          if (p.moving && p.swing <= 0) p.face = Math.atan2(my, mx);
          const sp = p.dash > 0 ? 640 : 215;
          const dx0 = p.dash > 0 ? Math.cos(p.face) : mx, dy0 = p.dash > 0 ? Math.sin(p.face) : my;
          p.x = U.clamp(p.x + dx0 * sp * dt, 40, W - 40); p.y = U.clamp(p.y + dy0 * sp * dt, 40, H - 40);
          p.atkCd -= dt; p.swing -= dt; p.dash -= dt; p.dashCd -= dt; p.inv -= dt; banner -= dt;
          if (p.dash > 0) ghosts.push({ x: p.x, y: p.y, face: p.face, t: 0 });
          if (p.moving && Math.random() < 0.15) fx.burst({ x: p.x, y: p.y + 14, n: 1, c: "rgba(120,140,100,.5)", sp: 20, life: 0.4, size: 3 });
          comboT -= dt; if (comboT <= 0) combo = 0;
          for (const e of foes) {
            e.hit -= dt; e.cd -= dt;
            const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
            e.tx = dx / d; e.ty = dy / d;
            let s = e.sp;
            if (e.kind === "titan") {
              if (e.cd <= 0) { e.cd = 3.4; GG.sfx("boom", { pitch: 0.6 }); shocks.push({ x: e.x, y: e.y + 10, r: 10, hit: false }); fx.shake(7); fx.burst({ x: e.x, y: e.y + 20, n: 20, c: ["#78716c", "#a8a29e", "#65a30d"], sp: 200, life: 0.5, size: 4 }); }
              e.kx *= 0.5; e.ky *= 0.5;
            }
            if (e.kind === "spitter") {
              s = d < 190 ? -e.sp : d > 270 ? e.sp : 0;
              if (e.cd <= 0) { e.cd = 2.2; bolts.push({ x: e.x, y: e.y - 4, vx: dx / d * 200, vy: dy / d * 200, t: 4 }); fx.burst({ x: e.x + e.tx * 12, y: e.y + e.ty * 12, n: 6, c: "#f472b6", sp: 80, life: 0.3, glow: true, size: 2, angle: Math.atan2(dy, dx), spread: 1 }); }
            }
            e.x += (dx / d * s + e.kx) * dt; e.y += (dy / d * s + e.ky) * dt;
            e.kx *= 0.86; e.ky *= 0.86;
            e.x = U.clamp(e.x, 24, W - 24); e.y = U.clamp(e.y, 24, H - 24);
            if (d < e.r + 12 && p.inv <= 0) hurt(e.kind === "brute" || e.kind === "titan" ? 2 : 1);
          }
          for (let i = 0; i < foes.length; i++) for (let j = i + 1; j < foes.length; j++) {
            const a = foes[i], b = foes[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = a.r + b.r;
            if (d < m) { const push = (m - d) / 2; a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push; }
          }
          foes = foes.filter(e => {
            if (e.hp > 0) return true;
            kills++; combo++; comboT = 2.2;
            if (Math.random() < 0.14) drops.push({ x: e.x, y: e.y, t: 8 });
            const col = e.kind === "brute" ? ["#78716c", "#a8a29e", "#65a30d"] : e.kind === "spitter" ? ["#be185d", "#f472b6", "#4d7c0f"] : ["#7c3aed", "#a78bfa", "#c4b5fd"];
            fx.burst({ x: e.x, y: e.y, n: 18, c: col, sp: 220, life: 0.6, size: 4 }); GG.sfx("pop", { pitch: 0.8 + Math.random() * 0.4 });
            fx.burst({ x: e.x, y: e.y, n: 6, c: ["#4ade80", "#86efac"], sp: 90, life: 1, shape: "leaf", size: 3, g: 80, up: 60 });
            if (combo > 2) fx.text(e.x, e.y - 24, combo + "×", "#fde047", 18 + Math.min(combo, 10));
            if (e.kind === "brute") fx.shake(6);
            if (e.kind === "titan") { GG.sfx("boom"); fx.shake(14); fx.flash("#bef264"); fx.text(e.x, e.y - 50, "TITAN DOWN +250", "#bef264", 24); kills += 24; p.hp = Math.min(MAXHP, p.hp + 3); }
            return false;
          });
          for (const b of bolts) { b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt; if (Math.random() < 0.5) fx.burst({ x: b.x, y: b.y, n: 1, c: "#f9a8d4", sp: 10, life: 0.3, glow: true, size: 2 }); if (Math.hypot(b.x - p.x, b.y - p.y) < 14 && p.inv <= 0) { hurt(1); b.t = 0; } }
          bolts = bolts.filter(b => b.t > 0);
          drops = drops.filter(d => { d.t -= dt; if (Math.hypot(d.x - p.x, d.y - p.y) < 24) { GG.sfx("pickup"); p.hp = Math.min(MAXHP, p.hp + 2); fx.text(p.x, p.y - 30, "+2 ❤", "#4ade80", 16); fx.burst({ x: p.x, y: p.y, n: 12, c: ["#4ade80", "#bbf7d0"], sp: 90, life: 0.6, glow: true, size: 2.5 }); return false; } return d.t > 0; });
          if (!foes.length) { waveT -= dt; if (waveT <= 0) { spawnWave(); waveT = 1.6; } }
          const score = kills * 10 + Math.max(0, wave - 1) * 50;
          api.score(score);
          for (const sk of shocks) { sk.r += 300 * dt; if (!sk.hit && Math.abs(Math.hypot(p.x - sk.x, p.y - sk.y) - sk.r) < 16 && p.inv <= 0 && p.dash <= 0) { sk.hit = true; hurt(2); } }
          shocks = shocks.filter(sk => sk.r < 170);
          if (p.hp <= 0) { over = true; overAt = performance.now(); GG.sfx("lose"); api.over(score); }
        }
        // draw
        fx.begin(ctx, dt);
        scene(ctx, t);
        drops.forEach(d => { const by = d.y + Math.sin(t * 5) * 3; GG.light(ctx, d.x, by, 22, "rgb(74,222,128)", 0.35); ctx.fillStyle = "#22c55e"; ctx.beginPath(); ctx.ellipse(d.x, by, 6, 9, 0.5, 0, 7); ctx.fill(); ctx.fillStyle = "#bbf7d0"; ctx.beginPath(); ctx.ellipse(d.x - 1, by - 2, 2, 4, 0.5, 0, 7); ctx.fill(); });
        ghosts.forEach(g => { g.t += dt; ctx.globalAlpha = Math.max(0, 0.35 - g.t); ctx.fillStyle = "#6ee7b7"; ctx.beginPath(); ctx.ellipse(g.x, g.y - 2, 10, 13, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; });
        ghosts = ghosts.filter(g => g.t < 0.35);
        shocks.forEach(sk => { const a = Math.max(0, 1 - sk.r / 170); ctx.strokeStyle = `rgba(190,242,100,${a})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(sk.x, sk.y, sk.r, sk.r * 0.72, 0, 0, 7); ctx.stroke(); ctx.strokeStyle = `rgba(120,113,108,${a * 0.6})`; ctx.lineWidth = 14; ctx.beginPath(); ctx.ellipse(sk.x, sk.y, Math.max(0, sk.r - 10), Math.max(0, sk.r - 10) * 0.72, 0, 0, 7); ctx.stroke(); });
        foes.map(o => ({ o, y: o.y })).concat([{ k: 1, y: p.y }]).sort((a, b) => a.y - b.y).forEach(d => d.k ? drawKnight(ctx, p, t) : drawFoe(ctx, d.o, t));
        bolts.forEach(b => { GG.light(ctx, b.x, b.y, 16, "rgb(244,114,182)", 0.5); ctx.fillStyle = "#fdf2f8"; ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, 7); ctx.fill(); });
        slashes.forEach(s => {
          s.t += dt; const k = s.t / 0.18;
          ctx.save(); ctx.translate(p.x, p.y); ctx.globalCompositeOperation = "lighter";
          for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(167,243,208,${(1 - k) * (0.9 - i * 0.25)})`; ctx.lineWidth = 9 - i * 3; ctx.beginPath(); ctx.arc(0, 0, 48 + i * 6, s.a - 1.1, s.a - 1.1 + 2.2 * Math.min(1, k * 1.6)); ctx.stroke(); }
          ctx.restore(); ctx.globalCompositeOperation = "source-over";
        });
        slashes = slashes.filter(s => s.t < 0.18);
        fx.draw(ctx, dt);
        post(ctx, t);
        fx.end(ctx, W, H, dt);
        // HUD
        for (let i = 0; i < MAXHP; i++) { const x = 28 + i * 20, y = 28, full = i < p.hp; ctx.fillStyle = full ? "#fb7185" : "rgba(80,30,40,.8)"; ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.bezierCurveTo(x - 9, y - 1, x - 5, y - 9, x, y - 4); ctx.bezierCurveTo(x + 5, y - 9, x + 9, y - 1, x, y + 6); ctx.fill(); }
        U.text(ctx, `Wave ${wave}`, W - 24, 28, 18, "#e8f1ea", "right");
        const B = foes.find(f => f.boss);
        if (B) { const bw = 300, bx = W / 2 - bw / 2; U.text(ctx, "ROT TITAN", W / 2, 60, 13, "#bef264", "center", 800); ctx.fillStyle = "rgba(0,0,0,.6)"; U.rr(ctx, bx - 2, 70, bw + 4, 10, 5); ctx.fill(); ctx.fillStyle = "#84cc16"; U.rr(ctx, bx, 72, bw * Math.max(0, B.hp) / B.max, 6, 3); ctx.fill(); }
        U.text(ctx, `${kills} slain`, W - 24, 50, 12, "#93a69a", "right", 500);
        if (combo > 1) { ctx.fillStyle = "rgba(0,0,0,.35)"; U.rr(ctx, W / 2 - 60, 14, 120, 30, 15); ctx.fill(); U.text(ctx, `${combo}× COMBO`, W / 2, 29, 16, "#fde047", "center"); ctx.fillStyle = "#fde047"; ctx.fillRect(W / 2 - 50, 40, 100 * Math.max(0, comboT / 2.2), 2); }
        if (banner > 0 && wave > 0) { ctx.globalAlpha = Math.min(1, banner); U.text(ctx, `WAVE ${wave}`, W / 2, H / 2 - 60, 44, "#e9d5ff", "center"); ctx.globalAlpha = 1; }
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = p.dashCd > 0 ? "#1b2620" : "#4ade80"; ctx.beginPath(); ctx.arc(dashBtn.x, dashBtn.y, dashBtn.r, 0, 7); ctx.fill();
        if (p.dashCd > 0) { ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(dashBtn.x, dashBtn.y, dashBtn.r - 2, -Math.PI / 2, -Math.PI / 2 + 6.283 * (1 - p.dashCd / 0.9)); ctx.stroke(); }
        U.text(ctx, "⚡", dashBtn.x, dashBtn.y + 1, 24, "#06210f", "center");
        if (joy.id !== null) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 40, 0, 7); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(joy.x, joy.y, 16, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1;
        if (wave <= 1 && kills < 3 && !over) U.text(ctx, "WASD / left thumb to move · Space / tap to slash · Shift / ⚡ to dash", W / 2, H - 22, 13, "#c9d6cd", "center", 500);
        if (over) U.banner(ctx, W, H, "Fallen in the glade", `Wave ${wave} · ${kills} blight slain · tap or press Space to rise again`, "#fb7185");
      });
      return { destroy: off };
    }
  });
})();
