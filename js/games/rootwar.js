/* Rootwar — a compact real-time strategy game.
 * Train gatherers to harvest sap, build an army, and shut down the Smog Works.
 * Drag to box-select · tap a unit to select it · tap ground to move (units fight on the way) · tap an enemy to attack. */
(function () {
  const W = 800, H = 500, BAR = 50, MAPH = H - BAR;
  const DEF = {
    gatherer: { cost: 40, hp: 30, sp: 70, range: 0, dmg: 0, rate: 1, r: 8, time: 2.5 },
    warden:   { cost: 60, hp: 90, sp: 55, range: 18, dmg: 9, rate: 0.8, r: 11, time: 3.5 },
    archer:   { cost: 75, hp: 45, sp: 60, range: 120, dmg: 7, rate: 1.0, r: 9, time: 4 },
    base:     { hp: 700, sp: 0, range: 140, dmg: 5, rate: 1.0, r: 34 }
  };
  const ENEMY = {
    warden: { hp: 80, sp: 52, range: 18, dmg: 8, rate: 0.85, r: 11 },
    archer: { hp: 40, sp: 58, range: 115, dmg: 6, rate: 1.05, r: 9 }
  };

  /* ---------- terrain (cached) ---------- */
  function fieldArt() {
    return GG.cache("rw-field", W, MAPH, (ctx) => {
      const r = GG.seeded(5);
      const g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, "#2d6a35"); g.addColorStop(0.45, "#2b5a30"); g.addColorStop(0.62, "#4a4a3a"); g.addColorStop(1, "#3b3633");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, MAPH);
      // texture blotches
      for (let i = 0; i < 380; i++) { const x = r() * W, y = r() * MAPH, s = 6 + r() * 26, scorched = x > 470 + r() * 80; ctx.fillStyle = scorched ? `rgba(${30 + r() * 30},${28 + r() * 20},${24},.25)` : `rgba(${40 + r() * 40},${100 + r() * 50},${45},.22)`; ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.6, r() * 3, 0, 7); ctx.fill(); }
      // grass strokes on the living side, ash and cracks on the smog side
      for (let i = 0; i < 1800; i++) { const x = r() * W, y = r() * MAPH; if (x < 470 || r() < 0.15) { ctx.strokeStyle = x < 470 ? (r() < 0.5 ? "rgba(134,239,172,.3)" : "rgba(20,60,30,.4)") : "rgba(110,110,80,.3)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 5); ctx.stroke(); } }
      for (let i = 0; i < 26; i++) { let x = 520 + r() * 260, y = r() * MAPH; ctx.strokeStyle = "rgba(15,12,10,.5)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 30; y += (r() - 0.5) * 30; ctx.lineTo(x, y); } ctx.stroke(); }
      // worn dirt road between the bases
      ctx.strokeStyle = "rgba(0,0,0,.18)"; ctx.lineWidth = 46; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(60, MAPH / 2); ctx.bezierCurveTo(260, MAPH / 2 - 40, 540, MAPH / 2 + 40, 740, MAPH / 2); ctx.stroke();
      ctx.strokeStyle = "#7a5a38"; ctx.lineWidth = 36; ctx.stroke();
      ctx.strokeStyle = "rgba(160,120,80,.35)"; ctx.lineWidth = 14; ctx.stroke();
      // trees on the living side, dead stumps on the smog side
      for (let i = 0; i < 44; i++) {
        const x = r() * W, y = 12 + r() * (MAPH - 24);
        if (Math.abs(y - MAPH / 2) < 80 && x > 110 && x < 690) continue;
        if (Math.hypot(x - 230, y - 110) < 50 || Math.hypot(x - 230, y - (MAPH - 110)) < 50) continue;
        if (x < 500) {
          const s = 10 + r() * 10; GG.shadow(ctx, x + 5, y + 6, s, s * 0.5, 0.35);
          ctx.fillStyle = "#14532d"; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill();
          ctx.fillStyle = "#166534"; ctx.beginPath(); ctx.arc(x - s * 0.25, y - s * 0.25, s * 0.7, 0, 7); ctx.fill();
          ctx.fillStyle = "rgba(134,239,172,.25)"; ctx.beginPath(); ctx.arc(x - s * 0.4, y - s * 0.4, s * 0.3, 0, 7); ctx.fill();
        } else {
          GG.shadow(ctx, x + 3, y + 4, 7, 3, 0.35); ctx.fillStyle = "#292524"; ctx.beginPath(); ctx.ellipse(x, y, 6, 4, 0, 0, 7); ctx.fill();
          ctx.strokeStyle = "#1c1917"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y - 10); ctx.moveTo(x, y); ctx.lineTo(x - 5, y - 8); ctx.stroke();
        }
      }
      // rocks
      for (let i = 0; i < 18; i++) { const x = r() * W, y = r() * MAPH; if (Math.abs(y - MAPH / 2) < 60) continue; GG.shadow(ctx, x + 2, y + 3, 7, 3, 0.3); ctx.fillStyle = "#57534e"; ctx.beginPath(); ctx.ellipse(x, y, 7, 5, r(), 0, 7); ctx.fill(); ctx.fillStyle = "#78716c"; ctx.beginPath(); ctx.ellipse(x - 2, y - 2, 3.5, 2.5, 0, 0, 7); ctx.fill(); }
    });
  }

  function drawBase(ctx, b, t) {
    ctx.save(); ctx.translate(b.x, b.y);
    GG.shadow(ctx, 6, 30, 44, 14, 0.4);
    if (b.team === "g") {
      // Great Tree Hall
      ctx.fillStyle = "#4a3220"; ctx.beginPath(); ctx.moveTo(-14, 30); ctx.quadraticCurveTo(-10, 0, -8, -14); ctx.lineTo(8, -14); ctx.quadraticCurveTo(10, 0, 14, 30); ctx.fill();
      ctx.strokeStyle = "#3a2618"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-14, 28); ctx.lineTo(-26, 34); ctx.moveTo(14, 28); ctx.lineTo(26, 34); ctx.stroke();
      ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.arc(0, 20, 6, Math.PI, 0); ctx.lineTo(6, 28); ctx.lineTo(-6, 28); ctx.fill();
      GG.light(ctx, 0, 20, 26, "rgb(251,191,36)", 0.35);
      [[0, -30, 30, "#15803d"], [-22, -18, 20, "#166534"], [22, -16, 20, "#16a34a"], [-10, -44, 18, "#22c55e"], [14, -40, 16, "#15803d"]].forEach(([dx, dy, rr, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(dx + Math.sin(t + dx) * 1.2, dy, rr, 0, 7); ctx.fill(); });
      ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.beginPath(); ctx.arc(-14, -48, 9, 0, 7); ctx.fill();
      for (let i = 0; i < 5; i++) { const a = t * 0.8 + i * 1.26; ctx.fillStyle = "#fde68a"; ctx.globalAlpha = 0.6 + Math.sin(t * 3 + i) * 0.4; ctx.beginPath(); ctx.arc(Math.cos(a) * 30, -24 + Math.sin(a) * 18, 1.8, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    } else {
      // Smog Works factory
      ctx.fillStyle = "#292524"; ctx.fillRect(-34, -12, 68, 40);
      ctx.fillStyle = "#44403c"; ctx.beginPath(); ctx.moveTo(-36, -12); ctx.lineTo(-24, -24); ctx.lineTo(-12, -12); ctx.lineTo(0, -24); ctx.lineTo(12, -12); ctx.lineTo(24, -24); ctx.lineTo(36, -12); ctx.fill();
      ctx.fillStyle = "#1c1917"; ctx.fillRect(-26, -58, 12, 40); ctx.fillRect(8, -66, 14, 48);
      ctx.fillStyle = "#57534e"; ctx.fillRect(-28, -60, 16, 5); ctx.fillRect(6, -68, 18, 5);
      const glow = 0.6 + Math.sin(t * 6) * 0.25;
      ctx.fillStyle = `rgba(249,115,22,${glow})`; for (let i = 0; i < 4; i++) ctx.fillRect(-28 + i * 15, 0, 9, 9);
      ctx.fillStyle = "#0c0a09"; ctx.fillRect(-7, 12, 14, 16);
      GG.light(ctx, 0, 6, 50, "rgb(249,115,22)", 0.25 * glow);
      // gear
      ctx.save(); ctx.translate(26, 14); ctx.rotate(t); ctx.fillStyle = "#57534e"; for (let i = 0; i < 8; i++) { ctx.rotate(0.785); ctx.fillRect(-2, -10, 4, 5); } ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill(); ctx.fillStyle = "#292524"; ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }

  function drawUnit(ctx, u, t, sel) {
    const moving = u.moving, bob = moving ? Math.abs(Math.sin(t * 12 + u.id)) * 2.5 : 0, face = u.face || (u.team === "g" ? 1 : -1);
    GG.shadow(ctx, u.x, u.y + u.r * 0.9, u.r * 0.9, u.r * 0.35, 0.35);
    if (sel) { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(u.x, u.y + u.r * 0.8, u.r + 5, (u.r + 5) * 0.42, 0, 0, 7); ctx.stroke(); GG.light(ctx, u.x, u.y + u.r * 0.8, u.r + 10, "rgb(253,224,71)", 0.15); }
    ctx.save(); ctx.translate(u.x, u.y - bob); ctx.scale(face * 1.3, 1.3);
    const fl = u.hitT > 0;
    if (u.team === "g") {
      if (u.type === "gatherer") {
        ctx.fillStyle = fl ? "#fff" : "#a3e635"; ctx.beginPath(); ctx.ellipse(0, 0, 6, 7, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(0, -8, 4.5, 0, 7); ctx.fill();
        ctx.fillStyle = "#65a30d"; ctx.beginPath(); ctx.ellipse(0, -11, 6, 2.2, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#92400e"; ctx.fillRect(-9, -2, 5, 7); if (u.carry) { ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.arc(-6.5, -3, 3, 0, 7); ctx.fill(); }
      } else if (u.type === "warden") {
        ctx.fillStyle = fl ? "#fff" : "#15803d"; ctx.beginPath(); ctx.ellipse(0, 0, 8, 10, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#d6d3d1"; ctx.beginPath(); ctx.arc(0, -10, 5.5, 0, 7); ctx.fill();
        ctx.fillStyle = "#4ade80"; ctx.beginPath(); ctx.moveTo(0, -16); ctx.quadraticCurveTo(-8, -20, -10, -13); ctx.quadraticCurveTo(-4, -15, 0, -16); ctx.fill();
        ctx.fillStyle = "#a16207"; ctx.beginPath(); ctx.ellipse(7, 1, 4, 7.5, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#4ade80"; ctx.beginPath(); ctx.arc(7, 1, 2, 0, 7); ctx.fill();
        if (u.atkT > 0) { ctx.strokeStyle = "#e5e7eb"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(-14, -12 + (1 - u.atkT / 0.2) * 14); ctx.stroke(); }
        else { ctx.strokeStyle = "#e5e7eb"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-5, 2); ctx.lineTo(-7, -12); ctx.stroke(); }
      } else {
        ctx.fillStyle = fl ? "#fff" : "#0e7490"; ctx.beginPath(); ctx.ellipse(0, 0, 6.5, 8.5, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#155e75"; ctx.beginPath(); ctx.arc(0, -9, 5.5, 0, 7); ctx.fill();
        ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(1.5, -8, 3, 0, 7); ctx.fill();
        ctx.strokeStyle = "#a16207"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(5, -1, 8, -1.3, 1.3); ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(5 + Math.cos(-1.3) * 8, -1 + Math.sin(-1.3) * 8); ctx.lineTo(u.atkT > 0 ? 6 : 2, -1); ctx.lineTo(5 + Math.cos(1.3) * 8, -1 + Math.sin(1.3) * 8); ctx.stroke();
      }
    } else {
      // smog machines
      ctx.fillStyle = fl ? "#fff" : u.type === "archer" ? "#57534e" : "#44403c";
      if (u.type === "warden") {
        ctx.fillRect(-8, -9, 16, 17); ctx.fillStyle = "#292524"; ctx.fillRect(-8, 8, 6, 3); ctx.fillRect(2, 8, 6, 3);
        ctx.fillStyle = "#ef4444"; ctx.fillRect(-6, -5, 12, 3); GG.light(ctx, 0, -4, 12, "rgb(239,68,68)", 0.3);
        ctx.fillStyle = "#78716c"; ctx.fillRect(-14, -4 + (u.atkT > 0 ? -4 : 0), 6, 8);
        ctx.fillStyle = "#1c1917"; ctx.fillRect(2, -14, 4, 5);
      } else {
        ctx.beginPath(); ctx.arc(0, -2, 8, 0, 7); ctx.fill();
        ctx.strokeStyle = "#a8a29e"; ctx.lineWidth = 1.5; const rot = t * 25; ctx.beginPath(); ctx.moveTo(Math.cos(rot) * 11, -12 + Math.sin(rot) * 2); ctx.lineTo(-Math.cos(rot) * 11, -12 - Math.sin(rot) * 2); ctx.stroke();
        ctx.fillStyle = "#f87171"; ctx.beginPath(); ctx.arc(-4, -2, 2.6, 0, 7); ctx.fill(); GG.light(ctx, -4, -2, 10, "rgb(248,113,113)", 0.35);
      }
    }
    ctx.restore();
    if (u.hp < u.max) { ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(u.x - 11, u.y - u.r - 13, 22, 4); ctx.fillStyle = u.team === "g" ? "#4ade80" : "#fb7185"; ctx.fillRect(u.x - 11, u.y - u.r - 13, 22 * u.hp / u.max, 4); }
  }

  function drawWell(ctx, w, t) {
    GG.shadow(ctx, w.x, w.y + 4, 22, 9, 0.3);
    ctx.fillStyle = "#57534e"; ctx.beginPath(); ctx.ellipse(w.x, w.y, 21, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#713f12"; ctx.beginPath(); ctx.ellipse(w.x, w.y, 17, 10, 0, 0, 7); ctx.fill();
    const g = ctx.createRadialGradient(w.x, w.y, 1, w.x, w.y, 15); g.addColorStop(0, "#fde68a"); g.addColorStop(1, "#d97706");
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(w.x, w.y, 14, 8, 0, 0, 7); ctx.fill();
    GG.light(ctx, w.x, w.y, 40, "rgb(251,191,36)", 0.22 + Math.sin(t * 3 + w.x) * 0.06);
    for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1; ctx.fillStyle = `rgba(254,243,199,${1 - k})`; ctx.beginPath(); ctx.arc(w.x + Math.sin(i * 2 + t) * 8, w.y - k * 22, 1.6, 0, 7); ctx.fill(); }
  }

  function smogDrift(ctx, t) {
    for (let i = 0; i < 7; i++) {
      const x = 560 + ((i * 47 + t * 12) % 260), y = (i * 83) % MAPH;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 70); g.addColorStop(0, "rgba(68,64,60,.22)"); g.addColorStop(1, "rgba(68,64,60,0)");
      ctx.fillStyle = g; ctx.fillRect(x - 70, y - 70, 140, 140);
    }
  }

  GG.registerGame({
    id: "rootwar", title: "Rootwar", category: "Strategy", tags: ["rts", "real-time strategy", "strategy"],
    desc: "Real-time strategy: harvest sap, raise an army of the forest, and shut down the Smog Works.", w: W, h: H, pad: "cursor",
    howto: {
      goal: "Destroy the Smog Works on the right before its machines tear down your Great Tree on the left. Gatherers collect sap from the golden pools; spend sap to train an army.",
      touch: ["Tap the buttons at the bottom to train units", "Drag a box around your units to select them, or tap one unit, or tap Select army", "Tap the ground to move there (units fight anything on the way) or tap an enemy to attack it"],
      keys: ["Click the bottom buttons, or press 1 Gatherer · 2 Warden · 3 Archer", "Drag to box-select, or press Tab / E to select your whole army", "Click the ground to move or click an enemy to attack"],
      pad: ["Left stick moves the cursor; hold A and move to box-select, tap A to move/attack", "X Gatherer · Y Warden · B Archer", "RB selects your whole army"],
      tips: ["Train 3–4 gatherers first, because a strong economy wins", "Wardens soak damage up front; archers hit from behind them", "The Smog Works attacks in waves, so be ready near your tree"]
    },
    thumb(ctx, w, h, t) {
      ctx.save(); const s = Math.max(w / W, h / MAPH); ctx.translate((w - W * s) / 2, (h - MAPH * s) / 2); ctx.scale(s, s);
      ctx.drawImage(fieldArt(), 0, 0, W, MAPH);
      drawWell(ctx, { x: 230, y: 110 }, t); drawWell(ctx, { x: 400, y: MAPH / 2 }, t);
      drawBase(ctx, { x: 70, y: MAPH / 2, team: "g" }, t); drawBase(ctx, { x: 730, y: MAPH / 2, team: "e" }, t);
      const arr = [];
      for (let i = 0; i < 9; i++) arr.push({ id: i, team: "g", type: i % 3 === 0 ? "archer" : "warden", x: 330 + (i % 3) * 24 + Math.sin(t + i) * 8, y: 185 + Math.floor(i / 3) * 26, r: 10, hp: 1, max: 1, moving: true, face: 1 });
      for (let i = 0; i < 6; i++) arr.push({ id: i + 9, team: "e", type: i % 2 ? "archer" : "warden", x: 500 + (i % 2) * 24 - Math.sin(t + i) * 8, y: 190 + Math.floor(i / 2) * 26, r: 10, hp: 1, max: 1, moving: true, face: -1 });
      arr.sort((a, b) => a.y - b.y).forEach((u, i) => drawUnit(ctx, u, t, u.team === "g" && u.id < 4));
      smogDrift(ctx, t); GG.vignette(ctx, W, MAPH, 0.45);
      ctx.restore();
    },
    create(canvas, ctx, api) {
      const U = GG.util, fx = GG.FX();
      let units, bases, wells, shots, sap, esap, sel, queue, qT, eT, waveT, over, won, kills, time, box, msg, msgT, uid, marks;
      const wellsDef = [{ x: 230, y: 110 }, { x: 230, y: MAPH - 110 }, { x: 400, y: MAPH / 2 }];
      const buttons = [
        { k: "gatherer", label: "Gatherer", icon: "🧺", x: 108, w: 124 }, { k: "warden", label: "Warden", icon: "🛡", x: 238, w: 118 },
        { k: "archer", label: "Archer", icon: "🏹", x: 362, w: 118 }, { k: "all", label: "Select army", icon: "⬚", x: 486, w: 124 }
      ];
      function mk(team, type, x, y) {
        const d = team === "g" || type === "base" || type === "gatherer" ? DEF[type] : ENEMY[type];
        const o = { id: uid++, team, type, x, y, hp: d.hp, max: d.hp, sp: d.sp, range: d.range, dmg: d.dmg, rate: d.rate, r: d.r, cd: 0, target: null, order: null, carry: 0, gT: 0, hitT: 0, atkT: 0, face: team === "g" ? 1 : -1, moving: false };
        if (type === "base") bases.push(o); else { units.push(o); if (team === "g") GG.sfx("build"); fx.burst({ x, y, n: 10, c: team === "g" ? ["#86efac", "#4ade80"] : ["#78716c", "#a8a29e"], sp: 70, life: 0.5, size: 3, shape: team === "g" ? "leaf" : "circle" }); }
        return o;
      }
      function reset() {
        units = []; bases = []; shots = []; marks = []; sel = new Set(); queue = []; qT = 0; eT = 0; waveT = 40; over = false; won = false; kills = 0; time = 0; box = null; uid = 0;
        sap = 120; esap = 0; msg = "Train gatherers first, then build an army"; msgT = 6;
        wells = wellsDef.map(w => Object.assign({}, w));
        mk("g", "base", 70, MAPH / 2); mk("e", "base", 730, MAPH / 2);
        mk("g", "gatherer", 110, MAPH / 2 - 30); mk("g", "gatherer", 110, MAPH / 2 + 30); mk("g", "warden", 140, MAPH / 2);
        mk("e", "warden", 680, MAPH / 2 - 20); mk("e", "archer", 690, MAPH / 2 + 20);
        api.score(0);
      }
      reset();
      const all = () => units.concat(bases);
      const foesOf = team => all().filter(o => o.team !== team && o.hp > 0);
      const say = s => { msg = s; msgT = 2.5; };
      const selectArmy = () => { sel = new Set(units.filter(u => u.team === "g" && u.type !== "gatherer")); say(sel.size + " units selected · tap the map to move"); };
      const onKey = e => {
        const k = e.key.toLowerCase();
        if (over && (k === " " || k === "enter")) { reset(); return; }
        if (k === "1" || k === "x") train("gatherer");
        if (k === "2" || k === "y") train("warden");
        if (k === "3" || k === "b") train("archer");
        if (k === "tab" || k === "e") { e.preventDefault(); selectArmy(); }
      };
      window.addEventListener("keydown", onKey);
      function train(k) {
        const c = DEF[k].cost;
        if (queue.length >= 5) { say("Queue full"); return; }
        if (sap < c) { say("Need " + c + " sap"); return; }
        sap -= c; queue.push(k); if (queue.length === 1) qT = DEF[k].time;
      }

      const off = GG.pointer(canvas, api, {
        down(p) {
          if (over) { reset(); return; }
          if (p.y > MAPH) {
            for (const b of buttons) if (p.x > b.x && p.x < b.x + b.w) {
              if (b.k === "all") { sel = new Set(units.filter(u => u.team === "g" && u.type !== "gatherer")); say(sel.size + " units selected · tap the map to move"); }
              else train(b.k);
            }
            return;
          }
          box = { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
        },
        move(p) { if (box) { box.x1 = p.x; box.y1 = p.y; } },
        up() {
          if (!box) return;
          const b = box; box = null;
          if (Math.hypot(b.x1 - b.x0, b.y1 - b.y0) > 12) {
            const x0 = Math.min(b.x0, b.x1), x1 = Math.max(b.x0, b.x1), y0 = Math.min(b.y0, b.y1), y1 = Math.max(b.y0, b.y1);
            sel = new Set(units.filter(u => u.team === "g" && u.x > x0 && u.x < x1 && u.y > y0 && u.y < y1));
            return;
          }
          const tap = { x: b.x0, y: b.y0 };
          const mine = units.find(u => u.team === "g" && Math.hypot(u.x - tap.x, u.y - tap.y) < u.r + 10);
          if (mine) { sel = new Set([mine]); return; }
          if (!sel.size) return;
          const foe = foesOf("g").find(o => Math.hypot(o.x - tap.x, o.y - tap.y) < o.r + 12);
          [...sel].filter(u => u.hp > 0).forEach((u, i) => {
            if (foe && u.type !== "gatherer") { u.target = foe; u.order = null; }
            else { const col = i % 4, row = Math.floor(i / 4); u.order = { x: tap.x + (col - 1.5) * 22, y: tap.y + row * 22 }; u.target = null; if (u.type === "gatherer") u.manual = true; }
          });
          marks.push({ x: tap.x, y: tap.y, t: 0, c: foe ? "#fb7185" : "#fde047" });
        }
      });

      function step(o, tx, ty, dt) {
        const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
        if (d < 2) return true;
        const s = Math.min(d, o.sp * dt); o.x += dx / d * s; o.y += dy / d * s; o.moving = true; if (Math.abs(dx) > 1) o.face = dx > 0 ? 1 : -1; return false;
      }
      function fight(o, dt) {
        o.cd -= dt;
        if (o.target && o.target.hp <= 0) o.target = null;
        if (!o.target) {
          const aggro = o.type === "base" ? o.range : Math.max(140, o.range + 30);
          let best = null, bd = aggro;
          for (const f of foesOf(o.team)) { const d = Math.hypot(f.x - o.x, f.y - o.y) - f.r; if (d < bd) { bd = d; best = f; } }
          if (best) o.target = best;
        }
        if (!o.target) return false;
        const t = o.target, d = Math.hypot(t.x - o.x, t.y - o.y) - t.r - o.r;
        if (Math.abs(t.x - o.x) > 1 && o.type !== "base") o.face = t.x > o.x ? 1 : -1;
        if (d > o.range) { if (o.sp) step(o, t.x, t.y, dt); return true; }
        if (o.cd <= 0) {
          o.cd = o.rate; o.atkT = 0.2;
          if (o.range > 30) shots.push({ x: o.x, y: o.y - 8, t, dmg: o.dmg, team: o.team, base: o.type === "base" });
          else { t.hp -= o.dmg; t.hitT = 0.08; GG.sfx("hit", { gap: 90 }); fx.burst({ x: (t.x + o.x) / 2, y: (t.y + o.y) / 2, n: 5, c: ["#fff", "#fde68a"], sp: 120, life: 0.2, shape: "spark", size: 2 }); }
        }
        return true;
      }

      api.loop((dt, tt) => {
        if (!over) {
          time += dt; msgT -= dt;
          units.forEach(u => { u.moving = false; u.hitT -= dt; u.atkT -= dt; });
          bases.forEach(b => { b.hitT -= dt; });
          if (queue.length) { qT -= dt; if (qT <= 0) { const k = queue.shift(); const b = bases[0]; mk("g", k, b.x + 50, b.y + U.rand(-40, 40)); if (queue.length) qT = DEF[queue[0]].time; } }
          esap += dt * (6 + time / 25); eT -= dt;
          if (eT <= 0 && esap >= 60) { const k = Math.random() < 0.4 ? "archer" : "warden"; esap -= 60; const eb = bases[1]; const n = mk("e", k, eb.x - 50, eb.y + U.rand(-50, 50)); n.order = { x: eb.x - 110, y: eb.y + U.rand(-70, 70) }; eT = Math.max(2.5, 7 - time / 60); }
          waveT -= dt;
          if (waveT <= 0) { waveT = Math.max(22, 40 - time / 20); units.filter(u => u.team === "e").forEach(u => { u.order = { x: bases[0].x + 40, y: bases[0].y + U.rand(-30, 30) }; }); say("⚠ The Smog Works is attacking!"); fx.flash("#7f1d1d"); }
          for (const o of units) {
            if (o.type === "gatherer") {
              if (o.order && o.manual) { if (step(o, o.order.x, o.order.y, dt)) { o.order = null; o.manual = false; } continue; }
              if (o.carry) { if (Math.hypot(o.x - bases[0].x, o.y - bases[0].y) < 44) { sap += o.carry; fx.text(bases[0].x, bases[0].y - 50, "+" + o.carry, "#fbbf24", 13); o.carry = 0; } else step(o, bases[0].x, bases[0].y, dt); }
              else {
                const w = wells.reduce((a, b) => Math.hypot(b.x - o.x, b.y - o.y) < Math.hypot(a.x - o.x, a.y - o.y) ? b : a);
                if (Math.hypot(o.x - w.x, o.y - w.y) < 20) { o.gT += dt; if (Math.random() < 0.1) fx.burst({ x: o.x, y: o.y, n: 1, c: "#fde68a", sp: 30, life: 0.5, glow: true, size: 2, up: 30 }); if (o.gT > 1.6) { o.gT = 0; o.carry = 10; } } else step(o, w.x, w.y, dt);
              }
              continue;
            }
            const engaged = fight(o, dt);
            if (!engaged && o.order) { if (step(o, o.order.x, o.order.y, dt)) o.order = null; }
          }
          bases.forEach(b => fight(b, dt));
          for (let i = 0; i < units.length; i++) for (let j = i + 1; j < units.length; j++) {
            const a = units[i], b = units[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = a.r + b.r;
            if (d < m) { const k = (m - d) / 2; a.x -= dx / d * k; a.y -= dy / d * k; b.x += dx / d * k; b.y += dy / d * k; }
          }
          units.forEach(u => { u.x = U.clamp(u.x, 10, W - 10); u.y = U.clamp(u.y, 10, MAPH - 10); });
          for (const s of shots) {
            const dx = s.t.x - s.x, dy = s.t.y - s.y, d = Math.hypot(dx, dy); s.a = Math.atan2(dy, dx);
            if (d < 8 || s.t.hp <= 0) { s.dead = true; if (s.t.hp > 0) { s.t.hp -= s.dmg; s.t.hitT = 0.08; fx.burst({ x: s.t.x, y: s.t.y, n: 4, c: s.team === "g" ? "#a5f3fc" : "#fca5a5", sp: 80, life: 0.25, glow: true, size: 2 }); if (s.t.type === "base") fx.shake(2); } }
            else { s.x += dx / d * 400 * dt; s.y += dy / d * 400 * dt; }
          }
          shots = shots.filter(s => !s.dead);
          units = units.filter(u => {
            if (u.hp > 0) return true;
            if (u.team === "e") kills++;
            sel.delete(u);
            GG.sfx("pop", { gap: 80 }); fx.burst({ x: u.x, y: u.y, n: 14, c: u.team === "g" ? ["#4ade80", "#86efac", "#a16207"] : ["#57534e", "#a8a29e", "#f97316"], sp: 140, life: 0.6, size: 3, shape: u.team === "g" ? "leaf" : "circle", g: 120 });
            return false;
          });
          bases.forEach(b => { if (b.team === "e" && Math.random() < 0.3) fx.burst({ x: b.x + (Math.random() < 0.5 ? -20 : 15), y: b.y - 64, n: 1, c: "rgba(87,83,78,.45)", sp: 15, life: 2, size: 10, up: 25, drag: 0.97 }); });
          const score = kills * 15 + Math.floor(time);
          api.score(score);
          if (bases[1].hp <= 0) { over = true; won = true; GG.sfx("win"); fx.burst({ x: bases[1].x, y: bases[1].y, n: 60, c: ["#f97316", "#fde047", "#57534e"], sp: 260, life: 1, size: 5, glow: true }); fx.shake(14); api.over(score + 1000); }
          else if (bases[0].hp <= 0) { over = true; GG.sfx("lose"); fx.shake(14); api.over(score); }
        }
        // draw
        fx.begin(ctx, dt);
        ctx.drawImage(fieldArt(), 0, 0, W, MAPH);
        wells.forEach(w => drawWell(ctx, w, tt));
        marks.forEach(m => { m.t += dt; ctx.strokeStyle = m.c; ctx.globalAlpha = Math.max(0, 1 - m.t * 2); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(m.x, m.y, 6 + m.t * 24, (6 + m.t * 24) * 0.45, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; });
        marks = marks.filter(m => m.t < 0.5);
        const list = units.map(o => ({ o, y: o.y })).concat(bases.map(o => ({ o, y: o.y, b: 1 })));
        list.sort((a, b) => a.y - b.y).forEach(d => {
          if (d.b) { drawBase(ctx, d.o, tt); const b = d.o; ctx.fillStyle = "rgba(0,0,0,.6)"; U.rr(ctx, b.x - 36, b.y + 42, 72, 7, 3); ctx.fill(); ctx.fillStyle = b.team === "g" ? "#4ade80" : "#fb7185"; U.rr(ctx, b.x - 35, b.y + 43, 70 * Math.max(0, b.hp) / b.max, 5, 3); ctx.fill(); }
          else drawUnit(ctx, d.o, tt, sel.has(d.o));
        });
        shots.forEach(s => {
          if (s.team === "g") { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a || 0); ctx.strokeStyle = "rgba(165,243,252,.45)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(0, 0); ctx.stroke(); ctx.fillStyle = "#fef3c7"; ctx.fillRect(-7, -0.8, 8, 1.6); ctx.restore(); }
          else { GG.light(ctx, s.x, s.y, 10, "rgb(248,113,113)", 0.6); ctx.fillStyle = "#fecaca"; ctx.beginPath(); ctx.arc(s.x, s.y, 2.5, 0, 7); ctx.fill(); }
        });
        smogDrift(ctx, tt);
        fx.draw(ctx, dt);
        if (box) { ctx.strokeStyle = "#fde047"; ctx.fillStyle = "rgba(253,224,71,.08)"; ctx.lineWidth = 1.5; const x = Math.min(box.x0, box.x1), y = Math.min(box.y0, box.y1); ctx.fillRect(x, y, Math.abs(box.x1 - box.x0), Math.abs(box.y1 - box.y0)); ctx.strokeRect(x, y, Math.abs(box.x1 - box.x0), Math.abs(box.y1 - box.y0)); }
        GG.vignette(ctx, W, MAPH, 0.45);
        fx.end(ctx, W, H, dt);
        if (msgT > 0) { ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.font = "600 15px system-ui"; const tw = ctx.measureText(msg).width + 28; U.rr(ctx, W / 2 - tw / 2, 8, tw, 28, 14); ctx.fill(); U.text(ctx, msg, W / 2, 22, 15, "#fde68a", "center", 600); }
        // command bar
        const bar = ctx.createLinearGradient(0, MAPH, 0, H); bar.addColorStop(0, "#111a14"); bar.addColorStop(1, "#070b09");
        ctx.fillStyle = bar; ctx.fillRect(0, MAPH, W, BAR); ctx.fillStyle = "rgba(74,222,128,.3)"; ctx.fillRect(0, MAPH, W, 1);
        U.text(ctx, `🍯 ${Math.floor(sap)}`, 14, MAPH + BAR / 2, 19, "#fbbf24");
        buttons.forEach(b => {
          const cost = DEF[b.k] && DEF[b.k].cost, ok = b.k === "all" || sap >= cost;
          const g = ctx.createLinearGradient(0, MAPH + 8, 0, H - 8); g.addColorStop(0, ok ? "#22332a" : "#141c17"); g.addColorStop(1, ok ? "#17241d" : "#101612");
          ctx.fillStyle = g; U.rr(ctx, b.x, MAPH + 8, b.w, BAR - 16, 9); ctx.fill();
          ctx.strokeStyle = ok ? "rgba(74,222,128,.35)" : "rgba(255,255,255,.05)"; ctx.lineWidth = 1; U.rr(ctx, b.x + 0.5, MAPH + 8.5, b.w - 1, BAR - 17, 9); ctx.stroke();
          U.text(ctx, `${b.icon} ${b.label}${cost ? " " + cost : ""}`, b.x + b.w / 2, MAPH + BAR / 2, 13, ok ? "#e8f1ea" : "#62756a", "center", 600);
        });
        if (queue.length) { U.text(ctx, `Training ${queue.length}`, 622, MAPH + BAR / 2 - 7, 12, "#93a69a", "left", 500); ctx.fillStyle = "#25332b"; ctx.fillRect(622, MAPH + BAR / 2 + 5, 160, 4); ctx.fillStyle = "#4ade80"; ctx.fillRect(622, MAPH + BAR / 2 + 5, 160 * (1 - Math.max(0, qT) / DEF[queue[0]].time), 4); }
        if (over) U.banner(ctx, W, H, won ? "Smog Works shut down!" : "The forest was overrun", `${kills} enemies defeated · ${Math.floor(time)}s · tap to play again`, won ? "#4ade80" : "#fb7185");
      });
      return { destroy() { off(); window.removeEventListener("keydown", onKey); } };
    }
  });
})();
