/* Grove Guardians — tower defense.
 * Tap/click a grass tile to plant the selected tower. Tap a tower to select it, tap again to upgrade. */
(function () {
  const T = 40, COLS = 20, ROWS = 12, W = COLS * T, H = ROWS * T, BAR = 64, GH = H + BAR;
  const PATH = [[0, 3], [5, 3], [5, 8], [10, 8], [10, 2], [15, 2], [15, 9], [19, 9]];
  const TYPES = {
    sprout: { name: "Sprout Archer", cost: 50, range: 120, rate: 0.55, dmg: 9, color: "#4ade80", dark: "#166534", splash: 0, icon: "🏹" },
    frost:  { name: "Mist Fern",    cost: 70, range: 95,  rate: 0.9,  dmg: 4,  color: "#67e8f9", dark: "#0e7490", splash: 0, slow: 0.5, icon: "❄" },
    oak:    { name: "Boulder Oak",  cost: 90, range: 105, rate: 1.4,  dmg: 26, color: "#fbbf24", dark: "#92400e", splash: 48, icon: "🪨" },
    sun:    { name: "Sunflower",    cost: 60, range: 0,   rate: 5,    dmg: 0,  color: "#facc15", dark: "#a16207", splash: 0, icon: "🌻", income: 6 }
  };

  function buildPath() {
    const tiles = new Set(), pts = [];
    for (let i = 0; i < PATH.length - 1; i++) {
      let [x, y] = PATH[i]; const [x2, y2] = PATH[i + 1];
      while (x !== x2 || y !== y2) { tiles.add(x + "," + y); x += Math.sign(x2 - x); y += Math.sign(y2 - y); }
      tiles.add(x2 + "," + y2);
    }
    PATH.forEach(([x, y]) => pts.push({ x: x * T + T / 2, y: y * T + T / 2 }));
    pts[0].x = -20; pts[pts.length - 1].x = W + 30;
    return { tiles, pts };
  }
  const { tiles: pathTiles, pts: WAY } = buildPath();
  const isPath = (x, y) => pathTiles.has(x + "," + y);

  /* ---------- static map, drawn once ---------- */
  function mapArt() {
    return GG.cache("gg-map", W, H, (ctx) => {
      const r = GG.seeded(42);
      // grass base with subtle tile variation
      const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#2f7a3b"); g.addColorStop(1, "#1f5e2e");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        ctx.fillStyle = `rgba(${(x + y) % 2 ? "255,255,255" : "0,0,0"},0.03)`; ctx.fillRect(x * T, y * T, T, T);
      }
      // grass blades
      for (let i = 0; i < 2600; i++) {
        const x = r() * W, y = r() * H, h = 3 + r() * 6;
        ctx.strokeStyle = r() < 0.5 ? "rgba(134,239,172,.35)" : "rgba(20,83,45,.55)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 1, y - h / 2, x + (r() - 0.5) * 4, y - h); ctx.stroke();
      }
      // dirt road: soft shadow edge, then dirt, then pebbles
      const road = (wid, col) => { ctx.strokeStyle = col; ctx.lineWidth = wid; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.beginPath(); WAY.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); };
      road(40, "rgba(0,0,0,.28)"); road(36, "#6b4a2b"); road(30, "#8a6239"); road(14, "rgba(166,124,82,.5)");
      for (let i = 0; i < 520; i++) {
        const seg = Math.floor(r() * (WAY.length - 1)), f = r(), a = WAY[seg], b = WAY[seg + 1];
        const x = a.x + (b.x - a.x) * f + (r() - 0.5) * 26, y = a.y + (b.y - a.y) * f + (r() - 0.5) * 26;
        if (!isPath(Math.floor(x / T), Math.floor(y / T))) continue;
        ctx.fillStyle = r() < 0.5 ? "rgba(60,40,20,.5)" : "rgba(200,170,130,.35)";
        ctx.beginPath(); ctx.ellipse(x, y, 1 + r() * 2.5, 1 + r() * 1.8, r() * 3, 0, 7); ctx.fill();
      }
      // flowers, mushrooms and stones on grass (small, don't block building)
      for (let i = 0; i < 140; i++) {
        const x = r() * W, y = T + r() * (H - T);
        if (isPath(Math.floor(x / T), Math.floor(y / T))) continue;
        const k = r();
        if (k < 0.55) { ctx.fillStyle = ["#fde047", "#f9a8d4", "#fff", "#c4b5fd"][Math.floor(r() * 4)]; for (let j = 0; j < 5; j++) { ctx.beginPath(); ctx.arc(x + Math.cos(j * 1.256) * 2, y + Math.sin(j * 1.256) * 2, 1.6, 0, 7); ctx.fill(); } ctx.fillStyle = "#f59e0b"; ctx.beginPath(); ctx.arc(x, y, 1.2, 0, 7); ctx.fill(); }
        else if (k < 0.8) { GG.shadow(ctx, x + 1, y + 3, 5, 2, 0.25); ctx.fillStyle = "#78716c"; ctx.beginPath(); ctx.ellipse(x, y, 5, 3.5, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#a8a29e"; ctx.beginPath(); ctx.ellipse(x - 1, y - 1, 3, 2, 0, 0, 7); ctx.fill(); }
        else { ctx.fillStyle = "#fef3c7"; ctx.fillRect(x - 1, y - 1, 2, 5); ctx.fillStyle = "#dc2626"; ctx.beginPath(); ctx.arc(x, y - 1, 4, Math.PI, 0); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillRect(x - 2, y - 3, 1.5, 1.5); ctx.fillRect(x + 1, y - 4, 1.5, 1.5); }
      }
      // sunlight wash from top-left
      const sun = ctx.createRadialGradient(120, -40, 20, 120, -40, 700);
      sun.addColorStop(0, "rgba(255,236,170,.18)"); sun.addColorStop(1, "rgba(255,236,170,0)");
      ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
    });
  }

  function drawPortal(ctx, t) {
    const x = 8, y = WAY[1].y;
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = `rgba(120,113,108,${0.7 - i * 0.15})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, 14 + i * 5, t * (2 + i) , t * (2 + i) + 4.2); ctx.stroke();
    }
    GG.light(ctx, x, y, 45, "rgb(168,85,247)", 0.25);
  }
  function drawHeartTree(ctx, t) {
    const x = W - 6, y = WAY[WAY.length - 2].y;
    GG.light(ctx, x, y, 70, "rgb(134,239,172)", 0.3 + Math.sin(t * 2) * 0.08);
    ctx.fillStyle = "#4a3220"; ctx.fillRect(x - 6, y - 4, 12, 22);
    [[0, -22, 22, "#15803d"], [-12, -12, 15, "#166534"], [10, -10, 15, "#16a34a"], [-2, -32, 13, "#22c55e"]].forEach(([dx, dy, r, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 7); ctx.fill(); });
    ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.arc(x - 6, y - 30, 7, 0, 7); ctx.fill();
  }

  function drawTower(ctx, tw, t, selected) {
    const ty = TYPES[tw.type], x = tw.x, y = tw.y, L = tw.lvl, s = 1.2 + (L - 1) * 0.12;
    if (selected) { ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.fillStyle = "rgba(255,255,255,.06)"; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(x, y, ty.range + L * 10, 0, 7); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); }
    GG.shadow(ctx, x + 3, y + 14, 16 * s, 6 * s, 0.4);
    // stone plinth
    ctx.fillStyle = "#57534e"; ctx.beginPath(); ctx.ellipse(x, y + 10, 14 * s, 6 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#78716c"; ctx.beginPath(); ctx.ellipse(x, y + 8, 13 * s, 5 * s, 0, 0, 7); ctx.fill();
    if (L === 3) GG.light(ctx, x, y - 4, 34, tw.type === "frost" ? "rgb(103,232,249)" : "rgb(253,224,71)", 0.22 + Math.sin(t * 3) * 0.06);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const sway = Math.sin(t * 1.6 + tw.gx) * 0.04;
    ctx.rotate(sway);
    if (tw.type === "sun") {
      ctx.strokeStyle = "#3f6212"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(-3, -2, 0, -10); ctx.stroke();
      ctx.fillStyle = "#4d7c0f"; ctx.beginPath(); ctx.ellipse(-6, 0, 6, 2.5, -0.5, 0, 7); ctx.ellipse(6, -3, 6, 2.5, 0.5, 0, 7); ctx.fill();
      const spin = t * 0.6, glow = 1 - Math.min(1, (tw.cd || 0) / 5);
      for (let i = 0; i < 12; i++) { const a = spin + i * Math.PI / 6; ctx.fillStyle = i % 2 ? "#facc15" : "#fde047"; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 8, -14 + Math.sin(a) * 8, 4.5, 2.2, a, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#78350f"; ctx.beginPath(); ctx.arc(0, -14, 5.5, 0, 7); ctx.fill();
      ctx.fillStyle = "#a16207"; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * 1.26) * 2.6, -14 + Math.sin(i * 1.26) * 2.6, 0.9, 0, 7); ctx.fill(); }
      ctx.restore(); if (glow > 0.8) GG.light(ctx, x, y - 14 * s, 26, "rgb(253,224,71)", 0.3 * glow); ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    } else if (tw.type === "sprout") {
      ctx.fillStyle = "#6b4423"; ctx.fillRect(-2.5, -6, 5, 14);
      [[-7, -10, 7], [7, -10, 7], [0, -16, 8], [0, -6, 6]].forEach(([dx, dy, r], i) => { ctx.fillStyle = i % 2 ? "#22c55e" : "#16a34a"; ctx.beginPath(); ctx.ellipse(dx, dy, r, r * 0.65, dx * 0.08, 0, 7); ctx.fill(); });
      // rotating bow
      ctx.save(); ctx.translate(0, -12); ctx.rotate(tw.aim - sway);
      ctx.strokeStyle = "#a16207"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(2, 0, 8, -1.2, 1.2); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(2 + Math.cos(-1.2) * 8, Math.sin(-1.2) * 8); ctx.lineTo(tw.cdv > 0.6 ? -2 : 2, 0); ctx.lineTo(2 + Math.cos(1.2) * 8, Math.sin(1.2) * 8); ctx.stroke();
      ctx.restore();
    } else if (tw.type === "frost") {
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.38; ctx.strokeStyle = i % 2 ? "#22d3ee" : "#0891b2"; ctx.lineWidth = 3.2; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(Math.cos(a) * 10, Math.sin(a) * 10, Math.cos(a) * 17, Math.sin(a) * 17 + 2); ctx.stroke(); }
      const pulse = 0.6 + Math.sin(t * 4 + tw.gx) * 0.4;
      ctx.fillStyle = `rgba(165,243,252,${0.6 + pulse * 0.4})`; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(5, -12); ctx.lineTo(0, -4); ctx.lineTo(-5, -12); ctx.closePath(); ctx.fill();
      ctx.restore(); GG.light(ctx, x, y - 12 * s, 22, "rgb(103,232,249)", 0.25 * pulse); ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    } else {
      ctx.fillStyle = "#5b3a1e"; ctx.beginPath(); ctx.moveTo(-5, 8); ctx.lineTo(-3, -8); ctx.lineTo(3, -8); ctx.lineTo(5, 8); ctx.fill();
      [[-9, -14, 10, "#15803d"], [9, -14, 10, "#166534"], [0, -22, 11, "#16a34a"], [0, -12, 9, "#14532d"]].forEach(([dx, dy, r, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill(); });
      ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.beginPath(); ctx.arc(-4, -25, 5, 0, 7); ctx.fill();
      // boulder held in branches
      ctx.fillStyle = "#a8a29e"; ctx.beginPath(); ctx.arc(0, -18 - (tw.cdv > 1 ? 3 : 0), 5, 0, 7); ctx.fill(); ctx.fillStyle = "#d6d3d1"; ctx.beginPath(); ctx.arc(-1.5, -19.5 - (tw.cdv > 1 ? 3 : 0), 2, 0, 7); ctx.fill();
    }
    ctx.restore();
    for (let i = 0; i < L; i++) { ctx.fillStyle = "#fde047"; star(ctx, x - (L - 1) * 5 + i * 10, y + 19, 3.2); }
  }
  function star(ctx, x, y, r) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.fill(); }

  function drawEnemy(ctx, e, t) {
    const bob = Math.sin(t * 9 + e.id) * 2, flash = e.hitT > 0;
    GG.shadow(ctx, e.x, e.y + e.r * 0.9, e.r * 0.9, e.r * 0.32, 0.35);
    ctx.save(); ctx.translate(e.x, e.y + bob);
    if (e.kind === "ember") {
      GG.light(ctx, 0, 0, 26, "rgb(251,146,60)", 0.35);
      ctx.fillStyle = flash ? "#fff" : "#f97316"; ctx.beginPath(); ctx.moveTo(0, -e.r * 1.6 - Math.sin(t * 20) * 2); ctx.quadraticCurveTo(e.r * 1.2, -e.r * 0.2, 0, e.r); ctx.quadraticCurveTo(-e.r * 1.2, -e.r * 0.2, 0, -e.r * 1.6); ctx.fill();
      ctx.fillStyle = flash ? "#fff" : "#fde047"; ctx.beginPath(); ctx.ellipse(0, e.r * 0.1, e.r * 0.5, e.r * 0.65, 0, 0, 7); ctx.fill();
    } else if (e.kind === "golem") {
      ctx.fillStyle = flash ? "#fff" : "#3f3f46"; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-e.r, -e.r * 0.9, e.r * 2, e.r * 1.8, 6) : ctx.rect(-e.r, -e.r, e.r * 2, e.r * 2); ctx.fill();
      ctx.fillStyle = "#52525b"; ctx.fillRect(-e.r * 0.8, -e.r * 0.7, e.r * 1.6, 4); ctx.fillRect(-e.r * 0.8, e.r * 0.2, e.r * 1.6, 3);
      ctx.fillStyle = "#27272a"; ctx.fillRect(e.r * 0.3, -e.r * 1.6, 7, e.r * 0.8);
      ctx.fillStyle = "#ef4444"; ctx.fillRect(-e.r * 0.55, -e.r * 0.35, 6, 4); ctx.fillRect(e.r * 0.1, -e.r * 0.35, 6, 4);
      GG.light(ctx, 0, -e.r * 0.3, 18, "rgb(239,68,68)", 0.25);
    } else {
      // smog cloud: several puffs + angry face
      const pf = [[-0.55, 0.15, 0.62], [0.55, 0.15, 0.62], [0, -0.3, 0.75], [0, 0.25, 0.7]];
      pf.forEach(([dx, dy, rr], i) => { ctx.fillStyle = flash ? "#fff" : i === 2 ? "#9ca3af" : "#6b7280"; ctx.beginPath(); ctx.arc(dx * e.r, dy * e.r + Math.sin(t * 5 + i) * 1, rr * e.r, 0, 7); ctx.fill(); });
      ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.beginPath(); ctx.arc(-e.r * 0.25, -e.r * 0.55, e.r * 0.28, 0, 7); ctx.fill();
      ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.ellipse(-e.r * 0.3, 0, 3, 3.5, 0, 0, 7); ctx.ellipse(e.r * 0.3, 0, 3, 3.5, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "#1f2937"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-e.r * 0.5, -5); ctx.lineTo(-e.r * 0.12, -2.5); ctx.moveTo(e.r * 0.5, -5); ctx.lineTo(e.r * 0.12, -2.5); ctx.stroke();
    }
    if (e.slowT > 0) { ctx.strokeStyle = "rgba(165,243,252,.8)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, e.r + 3, 0, 7); ctx.stroke(); }
    ctx.restore();
    const w = 26, hp = Math.max(0, e.hp / e.max);
    ctx.fillStyle = "rgba(0,0,0,.6)"; GG.util.rr(ctx, e.x - w / 2 - 1, e.y - e.r - 13, w + 2, 6, 3); ctx.fill();
    ctx.fillStyle = hp > 0.5 ? "#4ade80" : hp > 0.25 ? "#fbbf24" : "#f87171"; GG.util.rr(ctx, e.x - w / 2, e.y - e.r - 12, w * hp, 4, 2); ctx.fill();
  }

  function scene(ctx, t) { ctx.drawImage(mapArt(), 0, 0, W, H); drawPortal(ctx, t); drawHeartTree(ctx, t); }

  GG.registerGame({
    id: "grove-guardians", title: "Grove Guardians", category: "Strategy", tags: ["tower defense", "strategy"],
    desc: "Plant living towers to stop the smog march. 4 tower types, upgrades, endless waves.", w: W, h: GH, pad: "cursor",
    howto: {
      goal: "Smog creatures march along the dirt road toward the Heart Tree on the right. Plant towers on the grass to stop them. If 20 get through, the grove falls.",
      touch: ["Pick a tower in the bottom bar, then tap any grass tile to plant it", "Tap a tower once to select it, tap again to upgrade it (up to level 3)", "Tap Next wave to start early for faster play"],
      keys: ["Click the bottom bar or press 1–4 to pick a tower, then click grass to plant", "Click a tower twice to upgrade it", "Press Enter or Space to start the next wave"],
      pad: ["Left stick moves the cursor, A plants or upgrades", "LB / RB switch tower type", "Start or Y begins the next wave"],
      tips: ["🌻 Sunflowers earn extra seeds, so plant one or two early", "💧 Mist Ferns slow enemies, so put them before your archers", "🪨 Boulder Oaks hit groups, which helps against tanky golems"]
    },
    thumb(ctx, w, h, t) {
      ctx.save(); const s = Math.max(w / W, h / H); ctx.translate((w - W * s) / 2, (h - H * s) / 2); ctx.scale(s, s);
      scene(ctx, t);
      [[3, 5, "sprout", 2], [7, 5, "oak", 3], [12, 4, "frost", 2], [13, 6, "sprout", 1], [17, 7, "oak", 1]].forEach(([x, y, type, lvl]) => drawTower(ctx, { x: x * T + 20, y: y * T + 20, type, lvl, gx: x, aim: t * 2, cdv: 0 }, t));
      for (let i = 0; i < 6; i++) { const k = ((t * 0.05 + i * 0.12) % 1); const seg = Math.floor(k * (WAY.length - 1)); const f = k * (WAY.length - 1) - seg; const a = WAY[seg], b = WAY[seg + 1]; drawEnemy(ctx, { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, r: i === 2 ? 15 : i % 2 ? 9 : 12, hp: 3, max: 4, kind: i === 2 ? "golem" : i % 2 ? "ember" : "smog", id: i, slowT: 0, hitT: 0 }, t); }
      GG.motes(ctx, W, H, t, 18, "rgb(253,230,138)", { r: 5, a: 0.6 });
      GG.vignette(ctx, W, H, 0.5);
      ctx.restore();
    },
    create(canvas, ctx, api) {
      const u = GG.util, fx = GG.FX();
      let gold, lives, wave, kills, towers, enemies, shots, sel, picked, spawnQ, spawnT, between, over, eid, msg, msgT, hover;
      const ORDER = ["sprout", "frost", "oak", "sun"];
      const btns = ORDER.map((k, i) => ({ k, x: 10 + i * 152, y: H + 10, w: 144, h: BAR - 20 }));
      const nextBtn = { x: W - 170, y: H + 10, w: 160, h: BAR - 20 };
      const pick = k => { sel = k; picked = null; say(TYPES[k].name + ` · ${TYPES[k].cost} seeds`); };
      const goWave = () => { if (between >= 0 && !over) startWave(); };
      const onKey = e => {
        const k = e.key.toLowerCase();
        if (over && (k === " " || k === "enter")) { reset(); return; }
        if (["1", "2", "3", "4"].includes(k)) pick(ORDER[+k - 1]);
        if (k === "q" || k === "e") pick(ORDER[(ORDER.indexOf(sel) + (k === "e" ? 1 : ORDER.length - 1)) % ORDER.length]);
        if (k === "enter" || k === " " || k === "y") { e.preventDefault(); goWave(); }
      };
      window.addEventListener("keydown", onKey);
      function reset() { gold = 170; lives = 20; wave = 0; kills = 0; towers = []; enemies = []; shots = []; sel = "sprout"; picked = null; spawnQ = 0; spawnT = 0; between = 6; over = false; eid = 0; msg = "Tap grass to plant · tap a tower to upgrade"; msgT = 99; api.score(0); }
      reset();
      const say = s => { msg = s; msgT = 2.5; };
      function startWave() { wave++; spawnQ = 6 + wave * 2; spawnT = 0; between = -1; say(`Wave ${wave}!`); fx.text(W / 2, H / 2, `WAVE ${wave}`, "#fde047", 42); }
      function spawn() {
        const r = Math.random(), kind = wave > 4 && r < 0.15 ? "golem" : wave > 2 && r < 0.4 ? "ember" : "smog";
        const hp = (20 + wave * 9) * (kind === "ember" ? 0.6 : kind === "golem" ? 3.2 : 1);
        enemies.push({ id: eid++, kind, x: WAY[0].x, y: WAY[0].y, seg: 0, hp, max: hp, sp: (kind === "ember" ? 88 : kind === "golem" ? 32 : 48) + wave, r: kind === "golem" ? 15 : kind === "ember" ? 9 : 12, gold: kind === "golem" ? 18 : kind === "ember" ? 7 : 6, slowT: 0, hitT: 0, puffT: 0 });
      }
      const off = GG.pointer(canvas, api, {
        down(p) {
          if (over) { reset(); return; }
          if (p.y >= H) {
            for (const b of btns) if (p.x > b.x && p.x < b.x + b.w) { pick(b.k); return; }
            if (p.x > nextBtn.x) goWave();
            return;
          }
          if (p.y < T) return;
          const gx = Math.floor(p.x / T), gy = Math.floor(p.y / T);
          if (isPath(gx, gy) || gx >= COLS - 1 && gy === 9) return;
          const ex = towers.find(t => t.gx === gx && t.gy === gy);
          if (ex) {
            if (picked !== ex) { picked = ex; say(`${TYPES[ex.type].name} L${ex.lvl} · tap again to upgrade (${Math.round(TYPES[ex.type].cost * 0.8 * ex.lvl)})`); return; }
            const cost = Math.round(TYPES[ex.type].cost * 0.8 * ex.lvl);
            if (ex.lvl >= 3) { say("Max level"); return; }
            if (gold < cost) { say("Upgrade costs " + cost); return; }
            gold -= cost; ex.lvl++;
            fx.burst({ x: ex.x, y: ex.y - 10, n: 22, c: ["#fde047", "#fff", TYPES[ex.type].color], sp: 140, life: 0.7, glow: true, size: 3 });
            fx.text(ex.x, ex.y - 30, "LEVEL " + ex.lvl, "#fde047", 16);
            return;
          }
          picked = null;
          const ty = TYPES[sel];
          if (gold < ty.cost) { say("Not enough seeds"); fx.text(p.x, p.y, "need " + ty.cost, "#f87171", 14); return; }
          gold -= ty.cost;
          towers.push({ gx, gy, x: gx * T + T / 2, y: gy * T + T / 2, type: sel, lvl: 1, cd: 0, cdv: 0, aim: 0 });
          fx.burst({ x: gx * T + 20, y: gy * T + 30, n: 16, c: ["#86efac", "#4ade80", "#a16207"], sp: 110, life: 0.6, shape: "leaf", size: 3, g: 200, up: 80 });
        },
        move(p) { hover = p; }
      });

      api.loop((dt, t) => {
        if (!over) {
          msgT -= dt;
          if (between >= 0) { between -= dt; if (between < 0) startWave(); }
          if (spawnQ > 0) { spawnT -= dt; if (spawnT <= 0) { spawn(); spawnQ--; spawnT = Math.max(0.35, 1 - wave * 0.04); } }
          else if (between < 0 && enemies.length === 0) { between = 8; const bonus = 20 + wave * 5; gold += bonus; say(`Wave ${wave} cleared! +${bonus} seeds`); fx.text(W / 2, H / 2, "CLEARED +" + bonus, "#4ade80", 30); }
          for (const e of enemies) {
            const target = WAY[e.seg + 1];
            const sp = e.sp * (e.slowT > 0 ? 0.5 : 1); e.slowT -= dt; e.hitT -= dt; e.puffT -= dt;
            if (e.puffT <= 0 && e.kind !== "ember") { e.puffT = 0.12; fx.burst({ x: e.x - 6, y: e.y, n: 1, c: e.kind === "golem" ? "rgba(63,63,70,.6)" : "rgba(156,163,175,.45)", sp: 10, life: 0.8, size: e.kind === "golem" ? 6 : 4, up: 20, drag: 0.95 }); }
            if (e.kind === "ember" && Math.random() < 0.4) fx.burst({ x: e.x, y: e.y, n: 1, c: ["#fb923c", "#fde047"], sp: 30, life: 0.4, glow: true, size: 2, up: 40 });
            const dx = target.x - e.x, dy = target.y - e.y, d = Math.hypot(dx, dy);
            if (d < sp * dt) { e.x = target.x; e.y = target.y; e.seg++; if (e.seg >= WAY.length - 1) { e.done = true; lives--; fx.shake(8); fx.flash("#ef4444"); } }
            else { e.x += dx / d * sp * dt; e.y += dy / d * sp * dt; }
          }
          enemies = enemies.filter(e => !e.done);
          for (const tw of towers) {
            const ty = TYPES[tw.type]; tw.cd -= dt; tw.cdv = Math.max(0, tw.cdv - dt);
            if (tw.type === "sun") {
              if (tw.cd <= 0) { tw.cd = 5; const g = ty.income + (tw.lvl - 1) * 5; gold += g; fx.text(tw.x, tw.y - 30, "+" + g + " 🌰", "#fde047", 14); fx.burst({ x: tw.x, y: tw.y - 14, n: 8, c: ["#fde047", "#facc15"], sp: 70, life: 0.5, glow: true, size: 2 }); }
              continue;
            }
            const rng = ty.range + tw.lvl * 10;
            let best = null, bp = -Infinity;
            for (const e of enemies) { if (u.dist(tw, e) > rng) continue; const prog = e.seg * 1000 - u.dist(e, WAY[e.seg + 1]); if (prog > bp) { bp = prog; best = e; } }
            if (best) {
              const want = Math.atan2(best.y - tw.y + 12, best.x - tw.x); tw.aim += Math.atan2(Math.sin(want - tw.aim), Math.cos(want - tw.aim)) * Math.min(1, dt * 12);
              if (tw.cd <= 0) {
                tw.cd = ty.rate / (1 + (tw.lvl - 1) * 0.25); tw.cdv = 1.2;
                shots.push({ x: tw.x, y: tw.y - 14, sx: tw.x, sy: tw.y - 14, tgt: best, ty, lvl: tw.lvl, t: 0, tx: best.x, ty2: best.y });
                if (tw.type === "frost") fx.burst({ x: tw.x, y: tw.y - 14, n: 5, c: "#a5f3fc", sp: 60, life: 0.3, glow: true, size: 2 });
              }
            }
          }
          for (const s of shots) {
            if (s.ty.splash) { // lobbed boulder: parabolic arc toward where the target was
              s.t += dt / 0.6; if (s.tgt.hp > 0) { s.tx = s.tgt.x; s.ty2 = s.tgt.y; }
              s.x = s.sx + (s.tx - s.sx) * s.t; s.y = s.sy + (s.ty2 - s.sy) * s.t - Math.sin(Math.PI * s.t) * 60;
              if (s.t >= 1) {
                s.dead = true;
                const dmg = s.ty.dmg * (1 + (s.lvl - 1) * 0.6);
                enemies.filter(e => Math.hypot(e.x - s.tx, e.y - s.ty2) < s.ty.splash).forEach(e => { e.hp -= dmg; e.hitT = 0.08; });
                fx.burst({ x: s.tx, y: s.ty2, n: 18, c: ["#a8a29e", "#78716c", "#d6d3d1"], sp: 160, life: 0.5, g: 300, size: 3 });
                fx.burst({ x: s.tx, y: s.ty2, n: 8, c: "rgba(214,211,209,.5)", sp: 50, life: 0.6, size: 8 });
                fx.shake(3);
              }
              continue;
            }
            const dx = s.tgt.x - s.x, dy = s.tgt.y - s.y, d = Math.hypot(dx, dy), v = 440;
            s.ang = Math.atan2(dy, dx);
            if (d < 10 || s.tgt.hp <= 0) {
              s.dead = true;
              if (s.tgt.hp > 0) {
                s.tgt.hp -= s.ty.dmg * (1 + (s.lvl - 1) * 0.6); s.tgt.hitT = 0.08;
                if (s.ty.slow) { s.tgt.slowT = 1.5; fx.burst({ x: s.tgt.x, y: s.tgt.y, n: 8, c: ["#a5f3fc", "#fff"], sp: 80, life: 0.4, glow: true, size: 2 }); }
                else fx.burst({ x: s.tgt.x, y: s.tgt.y, n: 5, c: "#bbf7d0", sp: 70, life: 0.25, shape: "spark", size: 2 });
              }
            } else { s.x += dx / d * v * dt; s.y += dy / d * v * dt; }
          }
          shots = shots.filter(s => !s.dead);
          enemies = enemies.filter(e => {
            if (e.hp > 0) return true;
            gold += e.gold; kills++;
            fx.burst({ x: e.x, y: e.y, n: 14, c: e.kind === "ember" ? ["#fb923c", "#fde047"] : ["#9ca3af", "#d1d5db", "#6b7280"], sp: 120, life: 0.6, size: e.kind === "ember" ? 2.5 : 5, glow: e.kind === "ember" });
            fx.burst({ x: e.x, y: e.y, n: 4, c: ["#86efac", "#4ade80"], sp: 60, life: 0.9, shape: "leaf", size: 3, g: 60, up: 60 });
            fx.text(e.x, e.y - 10, "+" + e.gold, "#fde047", 14);
            return false;
          });
          api.score(wave * 100 + kills * 10);
          if (lives <= 0) { over = true; api.over(wave * 100 + kills * 10); }
        }
        // ---- draw ----
        fx.begin(ctx, dt);
        scene(ctx, t);
        // placement preview (mouse)
        if (hover && hover.y > T && !over) {
          const gx = Math.floor(hover.x / T), gy = Math.floor(hover.y / T);
          if (gx >= 0 && gx < COLS && gy < ROWS && !isPath(gx, gy) && !towers.some(t => t.gx === gx && t.gy === gy)) {
            ctx.fillStyle = gold >= TYPES[sel].cost ? "rgba(255,255,255,.12)" : "rgba(248,113,113,.18)"; ctx.fillRect(gx * T, gy * T, T, T);
            ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.arc(gx * T + 20, gy * T + 20, TYPES[sel].range + 10, 0, 7); ctx.stroke(); ctx.setLineDash([]);
          }
        }
        const drawList = towers.map(o => ({ o, y: o.y, tw: 1 })).concat(enemies.map(o => ({ o, y: o.y })));
        drawList.sort((a, b) => a.y - b.y).forEach(d => d.tw ? drawTower(ctx, d.o, t, d.o === picked) : drawEnemy(ctx, d.o, t));
        shots.forEach(s => {
          if (s.ty.splash) { GG.shadow(ctx, s.sx + (s.tx - s.sx) * s.t, s.sy + (s.ty2 - s.sy) * s.t + 10, 5, 2, 0.3); ctx.fillStyle = "#a8a29e"; ctx.beginPath(); ctx.arc(s.x, s.y, 5.5, 0, 7); ctx.fill(); ctx.fillStyle = "#d6d3d1"; ctx.beginPath(); ctx.arc(s.x - 1.5, s.y - 1.5, 2, 0, 7); ctx.fill(); }
          else if (s.ty.slow) { GG.light(ctx, s.x, s.y, 14, "rgb(103,232,249)", 0.5); ctx.fillStyle = "#ecfeff"; ctx.beginPath(); ctx.arc(s.x, s.y, 3, 0, 7); ctx.fill(); }
          else { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.ang || 0); ctx.strokeStyle = "rgba(187,247,208,.4)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(0, 0); ctx.stroke(); ctx.fillStyle = "#fef3c7"; ctx.fillRect(-8, -1, 10, 2); ctx.fillStyle = "#4ade80"; ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(0, -3); ctx.lineTo(0, 3); ctx.fill(); ctx.restore(); }
        });
        fx.draw(ctx, dt);
        GG.motes(ctx, W, H, t, 18, "rgb(253,230,138)", { r: 5, a: 0.6 });
        GG.vignette(ctx, W, H, 0.45);
        fx.end(ctx, W, H, dt);
        // HUD
        const hud = ctx.createLinearGradient(0, 0, 0, T); hud.addColorStop(0, "rgba(5,12,8,.92)"); hud.addColorStop(1, "rgba(5,12,8,.75)");
        ctx.fillStyle = hud; ctx.fillRect(0, 0, W, T); ctx.fillStyle = "rgba(74,222,128,.25)"; ctx.fillRect(0, T - 1, W, 1);
        u.text(ctx, `🌰 ${gold}`, 12, 20, 17, "#fde68a"); u.text(ctx, `❤ ${lives}`, 92, 20, 17, "#fb7185"); u.text(ctx, `Wave ${wave}`, 152, 20, 16, "#e8f1ea");
        if (msgT > 0) u.text(ctx, msg, 232, 20, 13, "#c9d6cd", "left", 500);
        // bottom toolbar
        const bg = ctx.createLinearGradient(0, H, 0, GH); bg.addColorStop(0, "#0e1812"); bg.addColorStop(1, "#060c08");
        ctx.fillStyle = bg; ctx.fillRect(0, H, W, BAR); ctx.fillStyle = "rgba(74,222,128,.3)"; ctx.fillRect(0, H, W, 1);
        btns.forEach((b, i) => {
          const ty = TYPES[b.k], on = sel === b.k, ok = gold >= ty.cost;
          ctx.fillStyle = on ? ty.color : "#16201b"; u.rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
          if (!on) { ctx.strokeStyle = ok ? "rgba(255,255,255,.18)" : "rgba(255,255,255,.06)"; ctx.lineWidth = 1; u.rr(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 10); ctx.stroke(); }
          u.text(ctx, ty.icon, b.x + 22, b.y + b.h / 2, 20, "#fff", "center");
          u.text(ctx, ty.name.split(" ")[0], b.x + 42, b.y + 15, 13, on ? "#06210f" : ok ? "#e8f1ea" : "#62756a", "left", 700);
          u.text(ctx, `🌰 ${ty.cost} · ${i + 1}`, b.x + 42, b.y + 31, 11, on ? "#06210f" : "#93a69a", "left", 600);
        });
        ctx.fillStyle = between >= 0 ? "#4ade80" : "#1b2620"; u.rr(ctx, nextBtn.x, nextBtn.y, nextBtn.w, nextBtn.h, 10); ctx.fill();
        u.text(ctx, between >= 0 ? `Next wave ▶ ${Math.ceil(between)}` : `${enemies.length + spawnQ} enemies left`, nextBtn.x + nextBtn.w / 2, nextBtn.y + nextBtn.h / 2, 14, between >= 0 ? "#06210f" : "#93a69a", "center", 700);
        if (over) u.banner(ctx, W, GH, "The grove fell", `Wave ${wave} · ${kills} smog cleared · tap to replant`, "#fb7185");
      });
      return { destroy() { off(); window.removeEventListener("keydown", onKey); } };
    }
  });
})();
