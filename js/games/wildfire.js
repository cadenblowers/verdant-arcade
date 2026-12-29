/* Wildfire Watch — protect the forest from spreading fires.
 * Tap burning trees to douse them with water. Fires grow and spread if you wait. */
(function () {
  const U = GG.util;
  const W = 480, H = 660, COLS = 6, ROWS = 7, CS = 74, OX = (W - COLS * CS) / 2, OY = 128;
  const cellXY = (c, r) => ({ x: OX + c * CS + CS / 2, y: OY + r * CS + CS / 2 });

  function floor() {
    return GG.cache("wf-floor", W, H, (ctx) => {
      const r = GG.seeded(31);
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0d1f15"); g.addColorStop(1, "#16301f"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#1d3a26"; U.rr(ctx, OX - 10, OY - 10, COLS * CS + 20, ROWS * CS + 20, 18); ctx.fill();
      for (let i = 0; i < 1400; i++) { const x = OX - 6 + r() * (COLS * CS + 12), y = OY - 6 + r() * (ROWS * CS + 12); ctx.strokeStyle = r() < 0.5 ? "rgba(120,90,50,.35)" : "rgba(60,110,60,.35)"; ctx.lineWidth = 1; const a = r() * 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4); ctx.stroke(); }
      for (let i = 0; i < 30; i++) { const x = OX + r() * COLS * CS, y = OY + r() * ROWS * CS; ctx.fillStyle = "rgba(90,80,70,.6)"; ctx.beginPath(); ctx.ellipse(x, y, 3 + r() * 3, 2 + r() * 2, 0, 0, 7); ctx.fill(); }
      // distant ridge
      ctx.fillStyle = "#0a1810"; ctx.beginPath(); ctx.moveTo(0, 118); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 96 + Math.sin(x * 0.03) * 10 + r() * 6); ctx.lineTo(W, 118); ctx.fill();
    });
  }
  function pine(ctx, x, y, s, t, scorch = 0, sway = 0) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(Math.sin(t * 1.3 + x) * 0.02 + sway);
    GG.shadow(ctx, 4, 24, 20, 6, 0.35);
    ctx.fillStyle = "#4a3220"; ctx.fillRect(-3, 12, 6, 12);
    const cols = scorch > 0.5 ? ["#3f3a2a", "#4a4430", "#57503a"] : ["#14532d", "#166534", "#15803d"];
    [[0, 14, 22], [0, 0, 18], [0, -13, 13]].forEach(([dx, dy, w], i) => { ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.moveTo(-w, dy + 10); ctx.lineTo(0, dy - 14); ctx.lineTo(w, dy + 10); ctx.closePath(); ctx.fill(); });
    ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(0, -27); ctx.lineTo(-1, -4); ctx.fill();
    ctx.restore();
  }
  function flames(ctx, x, y, lvl, t) {
    // layered teardrop flames: dark red outer, orange middle, yellow core, with flicker and embers
    const h = 22 + lvl * 34, w = 12 + lvl * 10;
    GG.light(ctx, x, y - h * 0.3, 34 + lvl * 44, "rgb(251,146,60)", 0.35 + lvl * 0.3);
    const tongue = (cx, base, hh, ww, col, ph) => { const f = Math.sin(t * 11 + ph) * ww * 0.25, top = base - hh * (0.85 + 0.15 * Math.sin(t * 13 + ph * 2));
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx - ww, base); ctx.bezierCurveTo(cx - ww * 1.1, base - hh * 0.45, cx - ww * 0.3 + f, base - hh * 0.6, cx + f, top);
      ctx.bezierCurveTo(cx + ww * 0.3 + f, base - hh * 0.6, cx + ww * 1.1, base - hh * 0.45, cx + ww, base); ctx.quadraticCurveTo(cx, base + ww * 0.5, cx - ww, base); ctx.fill(); };
    const n = 1 + Math.floor(lvl * 2.5);
    for (let i = 0; i < n; i++) { const ox = (i - (n - 1) / 2) * w * 0.7; tongue(x + ox, y + 12, h * (0.75 + 0.25 * ((i + 1) % 2)), w * 0.75, "#b91c1c", i * 1.7); }
    for (let i = 0; i < n; i++) { const ox = (i - (n - 1) / 2) * w * 0.65; tongue(x + ox, y + 12, h * 0.72 * (0.75 + 0.25 * ((i + 1) % 2)), w * 0.55, "#f97316", i * 1.7 + 0.5); }
    tongue(x, y + 12, h * 0.45, w * 0.4, "#fde047", 3);
    for (let i = 0; i < 3 + lvl * 4; i++) { const k = (t * 0.9 + i * 0.37) % 1, ex = x + Math.sin(i * 12.9 + t * 2) * w * 1.2, ey = y + 8 - k * (h + 30); ctx.fillStyle = `rgba(253,186,116,${1 - k})`; ctx.fillRect(ex, ey, 2, 2); }
  }
  function stump(ctx, x, y, t, glow) {
    GG.shadow(ctx, x + 2, y + 22, 14, 4, 0.3);
    ctx.fillStyle = "#292524"; ctx.fillRect(x - 6, y + 8, 12, 14); ctx.fillStyle = "#1c1917"; ctx.beginPath(); ctx.ellipse(x, y + 8, 6, 2.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(120,113,108,.5)"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x - 12 + i * 8, y + 22, 3, 0, 7); ctx.fill(); }
    if (glow > 0) { ctx.fillStyle = `rgba(251,146,60,${glow * (0.6 + 0.4 * Math.sin(t * 6 + x))})`; ctx.beginPath(); ctx.arc(x + 2, y + 9, 1.8, 0, 7); ctx.arc(x - 3, y + 15, 1.5, 0, 7); ctx.fill(); }
  }
  function sapling(ctx, x, y, k) {
    ctx.fillStyle = "#4a3220"; ctx.fillRect(x - 1.5, y + 10, 3, 12);
    ctx.fillStyle = "#22c55e"; ctx.beginPath(); ctx.moveTo(x - 6 - k * 8, y + 14); ctx.lineTo(x, y - 2 - k * 10); ctx.lineTo(x + 6 + k * 8, y + 14); ctx.fill();
  }
  function cloudArt(ctx, c, t) {
    ctx.save(); ctx.translate(c.x, c.y);
    GG.light(ctx, 0, 0, 60, "rgb(186,230,253)", 0.2);
    [[0, 0, 22], [-22, 6, 16], [22, 6, 16], [-10, -10, 15], [12, -8, 14]].forEach(([dx, dy, r]) => { ctx.fillStyle = "#e0f2fe"; ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill(); });
    ctx.fillStyle = "#93c5fd"; for (let i = 0; i < 5; i++) { const k = ((t * 2 + i / 5) % 1); ctx.fillRect(-20 + i * 10, 18 + k * 16, 2, 6); }
    U.text(ctx, "TAP", 0, 2, 12, "#0c4a6e", "center", 800);
    ctx.restore();
  }

  GG.registerGame({
    id: "wildfire-watch", title: "Wildfire Watch", category: "Strategy", tags: ["strategy", "arcade", "casual", "fire"],
    desc: "Fires are breaking out across the forest. Douse them before they spread. How long can the forest survive?",
    w: W, h: H, pad: "cursor",
    howto: {
      goal: "Fires keep breaking out among the trees. Douse each one before it grows and spreads to its neighbours. Burnt trees slowly regrow. If less than 40% of the forest is left standing, it's over.",
      touch: ["Tap a burning tree to drop water on it (big fires need two drops)", "Tap the rain cloud when it drifts by to soak the whole forest"],
      keys: ["Click a burning tree, or use the arrow keys to aim and Space to drop water", "Click the rain cloud when it appears"],
      pad: ["Left stick moves the cursor, A drops water", "Aim at the rain cloud and press A to soak everything"],
      tips: ["Water refills over time. Watch the 💧 meter", "Catch fires early: small flames go out with one drop, for a Quick bonus that grows with your streak", "Fires spread downwind: watch the wind arrow at the top", "Fires spread faster the longer you survive"]
    },
    thumb(ctx, w, h, t) {
      ctx.save(); const s = Math.max(w / W, h / (ROWS * CS + 40)); ctx.translate((w - W * s) / 2, (h - (ROWS * CS + 40) * s) / 2 - (OY - 20) * s); ctx.scale(s, s);
      ctx.drawImage(floor(), 0, 0, W, H);
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const p = cellXY(c, r), k = (c * 7 + r * 3) % 9; if (k === 0) stump(ctx, p.x, p.y, t, 1); else { pine(ctx, p.x, p.y, 0.95, t, k === 4 ? 0.6 : 0); if (k === 4 || k === 7) flames(ctx, p.x, p.y + 4, k === 4 ? 0.8 : 0.35, t); } }
      ctx.restore();
    },
    create(canvas, ctx, api) {
      const fx = GG.FX();
      let cells, water, score, time, over, overAt, ignT, cloud, cloudT, sel, hover, putOut, best = GG.store.get("bestFire", 0), splashes, wind, windT, quick, rnd = Math.random;
      const TANK = api.twist === "dry" ? 5 : 8; // daily twist: a smaller water tank
      function reset() {
        rnd = api.rng();
        cells = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells.push({ c, r, state: "tree", fire: 0, t: 0 });
        water = TANK; score = 0; time = 0; over = false; ignT = 2.5; cloud = null; cloudT = 22; sel = { c: 2, r: 3 }; putOut = 0; splashes = []; wind = [1, 0]; windT = 25; quick = 0; api.score(0);
      }
      reset();
      const at = (c, r) => cells.find(k => k.c === c && k.r === r);
      const health = () => cells.filter(k => k.state === "tree").length / cells.length;
      function douse(cell) {
        if (!cell || over) return;
        const p = cellXY(cell.c, cell.r);
        if (cell.state !== "tree" || cell.fire <= 0) { fx.text(p.x, p.y - 26, cell.state === "tree" ? "Not burning" : "Regrowing 🌱", "#c9d6cd", 12); return; }
        if (water < 1) { fx.text(p.x, p.y - 30, "No water!", "#93c5fd", 16); return; }
        water -= 1; splashes.push({ x: p.x, y: p.y - 140, ty: p.y - 6, cell });
      }
      function rain() {
        cloud = null; let n = 0;
        GG.sfx("splash", { pitch: 0.7 }); cells.forEach(k => { if (k.fire > 0) { k.fire = 0; n++; const p = cellXY(k.c, k.r); fx.burst({ x: p.x, y: p.y, n: 10, c: ["#bae6fd", "#e0f2fe", "#94a3b8"], sp: 90, life: 0.6, size: 3, up: 30 }); } });
        putOut += n; score += n * 10; fx.text(W / 2, OY + ROWS * CS / 2, n ? `RAIN! ${n} fires out` : "RAIN!", "#bae6fd", 26); fx.flash("#bae6fd");
      }
      function tap(p) {
        if (over) { if (performance.now() - overAt > 700) reset(); return; }
        if (cloud && Math.hypot(p.x - cloud.x, p.y - cloud.y) < 40) { rain(); return; }
        const c = Math.floor((p.x - OX) / CS), r = Math.floor((p.y - OY) / CS);
        if (c >= 0 && c < COLS && r >= 0 && r < ROWS) { sel = { c, r }; douse(at(c, r)); }
      }
      const off = GG.pointer(canvas, api, { down: tap, move(p) { hover = p; } });
      const onKey = e => {
        const k = e.key.toLowerCase();
        if (over && (k === " " || k === "enter")) { if (performance.now() - overAt > 700) reset(); return; }
        const mv = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[k];
        if (mv) { e.preventDefault(); sel = { c: U.clamp(sel.c + mv[0], 0, COLS - 1), r: U.clamp(sel.r + mv[1], 0, ROWS - 1) }; hover = null; }
        if (k === " " || k === "enter") { e.preventDefault(); if (cloud && cloud.x > 40 && cloud.x < W - 40 && k === "enter") rain(); else douse(at(sel.c, sel.r)); }
      };
      window.addEventListener("keydown", onKey);

      api.loop((dt, t) => {
        if (!over) {
          time += dt; water = Math.min(TANK, water + dt / 1.15);
          const heat = 1 + time / 45;
          ignT -= dt;
          if (ignT <= 0) {
            ignT = Math.max(0.7, 3.2 - time / 40) * (0.6 + rnd() * 0.8);
            const ok = cells.filter(k => k.state === "tree" && k.fire <= 0);
            if (ok.length) { const k = ok[Math.floor(rnd() * ok.length)]; k.fire = 0.05; const p = cellXY(k.c, k.r); fx.burst({ x: p.x, y: p.y, n: 6, c: ["#fb923c", "#fde047"], sp: 60, life: 0.4, glow: true, size: 2, up: 40 }); }
          }
          for (const k of cells) {
            k.t += dt;
            if (k.state === "tree" && k.fire > 0) {
              k.fire += dt * 0.11 * heat;
              const p = cellXY(k.c, k.r);
              if (Math.random() < dt * 6) fx.burst({ x: p.x + U.rand(-10, 10), y: p.y - 20 - k.fire * 20, n: 1, c: "rgba(60,55,50,.5)", sp: 15, life: 1.4, size: 6 + k.fire * 6, up: 40, drag: 0.97 });
              if (k.fire > 0.55 && Math.random() < dt * 0.45 * heat) {
                const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]], nb = dirs.map(d => ({ d, n: at(k.c + d[0], k.r + d[1]) })).filter(o => o.n && o.n.state === "tree" && o.n.fire <= 0);
                if (nb.length) { const wts = nb.map(o => (o.d[0] === wind[0] && o.d[1] === wind[1]) ? 4 : 1), tot = wts.reduce((a, b) => a + b, 0); let rr = Math.random() * tot, pickN = nb[0].n; for (let q = 0; q < nb.length; q++) { rr -= wts[q]; if (rr <= 0) { pickN = nb[q].n; break; } } pickN.fire = 0.08; }
              }
              if (k.fire >= 1) { GG.sfx("boom", { pitch: 1.6 }); k.state = "ash"; k.fire = 0; k.t = 0; fx.burst({ x: p.x, y: p.y, n: 16, c: ["#fb923c", "#57534e", "#fde047"], sp: 120, life: 0.7, size: 3, up: 30 }); fx.shake(3); }
            } else if (k.state === "ash" && k.t > 12) { k.state = "sapling"; k.t = 0; }
            else if (k.state === "sapling" && k.t > 9) { GG.sfx("pickup", { gap: 200 }); k.state = "tree"; k.t = 0; const p = cellXY(k.c, k.r); fx.burst({ x: p.x, y: p.y, n: 8, c: ["#4ade80", "#86efac"], sp: 60, life: 0.7, shape: "leaf", size: 3, up: 40 }); }
          }
          for (const sp of splashes) {
            sp.y += 700 * dt;
            if (sp.y >= sp.ty) {
              sp.done = true; const k = sp.cell;
              GG.sfx("splash"); fx.burst({ x: sp.x, y: sp.ty, n: 14, c: ["#60a5fa", "#bae6fd", "#e0f2fe"], sp: 140, life: 0.5, size: 2.5, g: 200 });
              if (k.state === "tree" && k.fire > 0) { const early = k.fire < 0.3; k.fire -= 0.6; if (k.fire <= 0) { k.fire = 0; putOut++; quick = early ? quick + 1 : 0; const pts = early ? 15 + Math.min(quick, 10) * 2 : 10; score += pts; fx.text(sp.x, sp.ty - 30, early ? `Quick! +${pts}` : "+10", early ? "#fde047" : "#bae6fd", early ? 18 : 16); } else fx.text(sp.x, sp.ty - 30, "One more drop!", "#fdba74", 13); }
            }
          }
          splashes = splashes.filter(sp => !sp.done);
          windT -= dt; if (windT <= 0) { windT = 20 + rnd() * 15; wind = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(rnd() * 4)]; fx.text(W / 2, OY - 30, "The wind changed!", "#e0f2fe", 15); }
          cloudT -= dt;
          if (!cloud && cloudT <= 0) { cloudT = 24 + rnd() * 10; cloud = { x: -50, y: 70, vx: 48 }; }
          if (cloud) { cloud.x += cloud.vx * dt; cloud.y = 70 + Math.sin(t * 2) * 4; if (cloud.x > W + 60) cloud = null; }
          const total = score + Math.floor(time);
          api.score(total);
          if (health() < 0.4) { over = true; overAt = performance.now(); GG.sfx("lose"); if (!api.twist && total > best) { best = total; GG.store.set("bestFire", best); } api.over(total); fx.flash("#ef4444"); }
        }
        // draw
        fx.begin(ctx, dt);
        ctx.drawImage(floor(), 0, 0, W, H);
        // smoky sky tint grows with fire
        const burning = cells.filter(k => k.fire > 0).length;
        ctx.fillStyle = `rgba(120,53,15,${Math.min(0.35, burning * 0.03)})`; ctx.fillRect(0, 0, W, OY - 12);
        for (const k of cells) {
          const p = cellXY(k.c, k.r);
          if (k.state === "tree") { pine(ctx, p.x, p.y, 1, t, k.fire, k.fire > 0 ? Math.sin(t * 20) * 0.03 : 0); if (k.fire > 0) flames(ctx, p.x, p.y + 6, Math.min(1, k.fire), t); }
          else if (k.state === "ash") stump(ctx, p.x, p.y, t, Math.max(0, 1 - k.t / 6));
          else sapling(ctx, p.x, p.y, Math.min(1, k.t / 9));
        }
        // selection (keyboard/hover)
        let sc = sel; if (hover) { const c = Math.floor((hover.x - OX) / CS), r = Math.floor((hover.y - OY) / CS); if (c >= 0 && c < COLS && r >= 0 && r < ROWS) sc = { c, r }; else sc = null; }
        if (sc && !over) { ctx.strokeStyle = "rgba(186,230,253,.7)"; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); U.rr(ctx, OX + sc.c * CS + 3, OY + sc.r * CS + 3, CS - 6, CS - 6, 10); ctx.stroke(); ctx.setLineDash([]); }
        splashes.forEach(sp => { ctx.fillStyle = "#60a5fa"; ctx.beginPath(); ctx.moveTo(sp.x, sp.y - 10); ctx.quadraticCurveTo(sp.x + 7, sp.y + 2, sp.x, sp.y + 6); ctx.quadraticCurveTo(sp.x - 7, sp.y + 2, sp.x, sp.y - 10); ctx.fill(); });
        if (cloud) cloudArt(ctx, cloud, t);
        fx.draw(ctx, dt);
        GG.vignette(ctx, W, H, 0.5, "10,5,0");
        fx.end(ctx, W, H, dt);
        // HUD
        const hp = health();
        U.text(ctx, `🔥 ${score + Math.floor(time)}`, 18, 26, 22, "#fde68a");
        U.text(ctx, `Best ${best}`, W - 18, 26, 13, "#93a69a", "right", 600);
        { const ax = W / 2 + 40, ay = 26, a = Math.atan2(wind[1], wind[0]); U.text(ctx, "Wind", ax - 22, ay, 12, "#c9d6cd", "right", 600); ctx.save(); ctx.translate(ax, ay); ctx.rotate(a); ctx.strokeStyle = "#e0f2fe"; ctx.fillStyle = "#e0f2fe"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(8, 0); ctx.stroke(); ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(5, -6); ctx.lineTo(5, 6); ctx.fill(); ctx.restore(); }
        ctx.fillStyle = "rgba(0,0,0,.4)"; U.rr(ctx, 18, 46, W - 36, 10, 5); ctx.fill();
        ctx.fillStyle = hp > 0.6 ? "#4ade80" : hp > 0.45 ? "#fbbf24" : "#f87171"; U.rr(ctx, 18, 46, (W - 36) * hp, 10, 5); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fillRect(18 + (W - 36) * 0.4, 43, 2, 16);
        U.text(ctx, `🌲 Forest ${Math.round(hp * 100)}%`, 18, 70, 12, "#c9d6cd", "left", 600);
        for (let i = 0; i < TANK; i++) { const full = water - i; ctx.globalAlpha = full >= 1 ? 1 : full > 0 ? 0.3 + full * 0.5 : 0.18; U.text(ctx, "💧", W - 26 - i * 20, 70, 14, "#fff", "center"); }
        ctx.globalAlpha = 1;
        if (time < 5 && !over) U.text(ctx, "Tap burning trees to put them out!", W / 2, H - 14, 14, "#fde68a", "center", 600);
        if (over) U.banner(ctx, W, H, "The forest burned", `${score + Math.floor(time)} points · ${putOut} fires out · tap or press Space to try again`, "#fb923c");
      });
      return { destroy() { off(); window.removeEventListener("keydown", onKey); } };
    }
  });
})();
