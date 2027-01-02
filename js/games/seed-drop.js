/* Seed Drop — a physics merge puzzle (in the spirit of Suika / the Watermelon Game).
 * Drop seeds into the planter. Two of the same touch and grow into the next thing:
 * seed → acorn → berry → daisy → mushroom → apple → sunflower → cactus → pumpkin → tree → 🌍.
 * Don't let the pile rise past the line. Touch, mouse, keyboard and controller. */
(function () {
  const U = GG.util;
  const W = 480, H = 760, L = 34, R = 446, TOP = 168, FLOOR = 738, LINE = 196;
  const T = [
    ["🌱", 15, "#bbf7d0"], ["🌰", 20, "#fcd34d"], ["🫐", 26, "#a5b4fc"], ["🌼", 32, "#fef08a"], ["🍄", 39, "#fca5a5"],
    ["🍎", 47, "#fecaca"], ["🌻", 56, "#fde68a"], ["🌵", 65, "#86efac"], ["🎃", 76, "#fdba74"], ["🌳", 88, "#4ade80"], ["🌍", 100, "#93c5fd"]
  ];
  const PTS = [1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66];
  const bg = () => GG.cache("sd-bg", W, H, c => {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0f2a1c"); g.addColorStop(1, "#06140d"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const r = GG.seeded(9); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(134,239,172,${0.04 + r() * 0.06})`; c.beginPath(); c.arc(r() * W, r() * H, 2 + r() * 30, 0, 7); c.fill(); }
    // planter box
    const pg = c.createLinearGradient(L, 0, R, 0); pg.addColorStop(0, "rgba(120,72,30,.32)"); pg.addColorStop(0.5, "rgba(160,100,50,.18)"); pg.addColorStop(1, "rgba(120,72,30,.32)");
    c.fillStyle = pg; c.fillRect(L, TOP, R - L, FLOOR - TOP);
    c.fillStyle = "#78350f"; c.fillRect(L - 14, TOP - 6, 14, FLOOR - TOP + 20); c.fillRect(R, TOP - 6, 14, FLOOR - TOP + 20); c.fillRect(L - 14, FLOOR, R - L + 28, 14);
    c.fillStyle = "#92400e"; for (let y = TOP; y < FLOOR; y += 34) { c.fillRect(L - 14, y, 14, 3); c.fillRect(R, y, 14, 3); }
    c.fillStyle = "#4d7c0f"; c.fillRect(L - 18, TOP - 10, 22, 6); c.fillRect(R - 4, TOP - 10, 22, 6);
  });
  function ball(c, x, y, tier, rot, s = 1) {
    const [e, r, col] = T[tier], rr = r * s;
    c.save(); c.translate(x, y);
    const g = c.createRadialGradient(-rr * 0.35, -rr * 0.35, rr * 0.1, 0, 0, rr); g.addColorStop(0, "#fff"); g.addColorStop(0.25, col); g.addColorStop(1, col);
    c.fillStyle = g; c.globalAlpha = 0.92; c.beginPath(); c.arc(0, 0, rr, 0, 7); c.fill(); c.globalAlpha = 1;
    c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 2; c.stroke();
    c.rotate(rot); c.font = `${rr * 1.25}px serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(e, 0, rr * 0.06);
    c.restore();
  }

  GG.registerGame({
    id: "seed-drop", title: "Seed Drop", category: "Puzzle", tags: ["puzzle", "merge", "physics", "suika", "casual"],
    desc: "Drop seeds into the planter. Matching ones merge and grow, from tiny sprouts all the way to a whole planet. Don't overflow!",
    w: W, h: H, featured: true, pad: "keys",
    howto: {
      goal: "Drop seeds into the planter. When two of the same thing touch, they merge into the next one up: 🌱 → 🌰 → 🫐 → 🌼 → 🍄 → 🍎 → 🌻 → 🌵 → 🎃 → 🌳 → 🌍. Bigger merges score more. If the pile stays above the dashed line, the game ends.",
      touch: ["Drag left/right to aim, lift your finger to drop"],
      keys: ["← → or mouse to aim, Space / click to drop", "R to restart"],
      pad: ["Stick or D-pad to aim, A to drop", "Y to restart"],
      tips: ["Keep big things in one corner and build up beside them", "Look at the 'next' preview before you drop", "Chain merges score combo bonuses"]
    },
    thumb(ctx, w, h, t) {
      ctx.fillStyle = "#0a1f14"; ctx.fillRect(0, 0, w, h);
      const s = h / 260; ctx.save(); ctx.translate(w / 2, h); ctx.scale(s, s);
      ctx.fillStyle = "#78350f"; ctx.fillRect(-150, -12, 300, 12); ctx.fillRect(-156, -230, 8, 230); ctx.fillRect(148, -230, 8, 230);
      [[9, -90, -88], [7, 60, -66], [6, 10, -150], [5, 115, -150], [4, 112, -230 + 40], [3, -110, -205], [2, -60, -205], [1, 40, -216]].forEach(([ti, x, y], i) => ball(ctx, x, y + Math.sin(t * 2 + i) * 1.5, ti, Math.sin(t + i) * 0.2, 0.9));
      ball(ctx, Math.sin(t) * 80, -238 + Math.abs(Math.sin(t * 2)) * 0, 2, 0, 0.9);
      ctx.restore();
    },
    create(canvas, ctx, api) {
      const keys = api.keys, fx = GG.FX();
      let balls = [], aim = W / 2, cur = 0, next = 0, cool = 0, score = 0, best = +(localStorage.getItem("va_bestSeedDrop") || 0), over = false, overT = 0, dangerT = 0, combo = 0, comboT = 0, prev = {}, biggest = 0, ptrDown = false, id = 0, rnd = Math.random;
      const pressed = (...k) => k.some(x => api.taps.has(x) || (keys[x] && !prev[x]));
      const rollNext = () => Math.floor(rnd() * Math.min(5, 3 + Math.floor(biggest / 3)));
      function reset() { rnd = api.rng(); balls = []; score = 0; over = false; overT = 0; dangerT = 0; cur = rollNext(); next = rollNext(); cool = 0.3; biggest = 0;
        // Daily twist: the planter starts with four plants already in it, side by side in a random order.
        if (api.twist === "full") {
          const four = [6, 3, 7, 4].map(t => [rnd(), t]).sort((a, b) => a[0] - b[0]).map(o => o[1]);
          let x = L + 2; const gap = (R - L - four.reduce((w, t) => w + T[t][1] * 2, 0) - 4) / 3;
          four.forEach(t => { x += T[t][1]; const y = FLOOR - T[t][1]; balls.push({ id: id++, x, y, px: x, py: y, t, age: 1, rot: 0 }); x += T[t][1] + gap; });
        }
        api.score(0); }
      reset();
      function drop() {
        if (over || cool > 0) return;
        const r = T[cur][1], x = U.clamp(aim, L + r, R - r);
        balls.push({ id: id++, x, y: TOP - 18, px: x, py: TOP - 20, t: cur, age: 0, rot: 0 });
        cur = next; next = rollNext(); cool = 0.55; GG.sfx("pop", { pitch: 0.8 });
      }
      const offPtr = GG.pointer(canvas, api, {
        down(p) { if (over) { if (overT > 0.8) reset(); return; } ptrDown = true; aim = p.x; },
        move(p) { if (!over) aim = p.x; },
        up(p) { if (ptrDown) { ptrDown = false; aim = p.x; drop(); } }
      });
      function physics(h) {
        const g = 1500;
        for (const b of balls) { const vx = (b.x - b.px) * 0.995, vy = (b.y - b.py) * 0.995; b.px = b.x; b.py = b.y; b.x += vx; b.y += vy + g * h * h; }
        for (let it = 0; it < 4; it++) {
          for (let i = 0; i < balls.length; i++) {
            const a = balls[i], ra = T[a.t][1];
            for (let j = i + 1; j < balls.length; j++) {
              if (a.dead) break; if (balls[j].dead) continue;
              const b = balls[j], rb = T[b.t][1], dx = b.x - a.x, dy = b.y - a.y, rr = ra + rb, d2 = dx * dx + dy * dy;
              if (d2 < rr * rr && d2 > 0.0001) {
                const d = Math.sqrt(d2);
                if (a.t === b.t && !a.dead && !b.dead && a.age > 0.05 && b.age > 0.05) { merge(a, b); continue; }
                const ov = (rr - d) / d * 0.5, ma = rb * rb / (ra * ra + rb * rb), mb = 1 - ma;
                a.x -= dx * ov * ma * 2; a.y -= dy * ov * ma * 2; b.x += dx * ov * mb * 2; b.y += dy * ov * mb * 2;
              }
            }
            if (a.x < L + ra) { a.x = L + ra; a.px = a.x + (a.x - a.px) * 0.2; }
            if (a.x > R - ra) { a.x = R - ra; a.px = a.x + (a.x - a.px) * 0.2; }
            if (a.y > FLOOR - ra) { a.y = FLOOR - ra; a.px += (a.x - a.px) * 0.15; }
          }
          balls = balls.filter(b => !b.dead);
        }
        for (const b of balls) { b.age += h; b.rot += (b.x - b.px) / T[b.t][1] * 0.6; }
      }
      function merge(a, b) {
        a.dead = b.dead = true;
        const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, t = a.t;
        combo = comboT > 0 ? combo + 1 : 1; comboT = 0.6; GG.sfx("merge", { pitch: Math.pow(1.12, t), gap: 30 });
        const pts = PTS[t] * 2 * combo; score += pts; api.score(score);
        fx.burst({ x, y, n: 10 + t * 3, c: [T[t][2], "#fff", T[Math.min(10, t + 1)][2]], sp: 120 + t * 20, life: 0.6, shape: "leaf" });
        fx.text(x, y - 10, `+${pts}${combo > 1 ? ` ×${combo}` : ""}`, "#fde047", 16 + Math.min(10, t * 2));
        if (t >= 6) fx.shake(4 + t);
        if (t === 10) { score += 500; fx.flash("#93c5fd"); return; }
        const nb = { id: id++, x, y, px: x, py: y, t: t + 1, age: 0.06, rot: 0, pop: 0.18 };
        balls.push(nb); biggest = Math.max(biggest, t + 1);
      }
      api.loop((dt, t) => {
        // input
        let mv = 0; if (keys.arrowleft || keys.a) mv -= 1; if (keys.arrowright || keys.d) mv += 1;
        const gp = GG.gamepad(); if (gp && Math.abs(gp.axes[0] || 0) > 0.2) mv = gp.axes[0];
        aim = U.clamp(aim + mv * 380 * dt, L, R);
        if (pressed(" ", "enter", "arrowdown", "s")) { if (over) { if (overT > 0.8) reset(); } else drop(); }
        if (pressed("r", "k")) reset();
        cool -= dt; comboT -= dt;
        if (!over) {
          for (let i = 0; i < 4; i++) physics(dt / 4);
          const high = balls.some(b => b.age > 1 && b.y - T[b.t][1] < LINE);
          dangerT = high ? dangerT + dt : Math.max(0, dangerT - dt * 2);
          if (dangerT > 2.2) { over = true; overT = 0; GG.sfx("lose"); if (!api.twist && score > best) { best = score; localStorage.setItem("va_bestSeedDrop", best); } api.over(score); }
        } else overT += dt;
        // draw
        fx.begin(ctx, dt);
        ctx.drawImage(bg(), 0, 0, W, H);
        ctx.strokeStyle = dangerT > 0 ? `rgba(248,113,113,${0.5 + Math.sin(t * 12) * 0.4})` : "rgba(255,255,255,.25)"; ctx.setLineDash([8, 8]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(L, LINE); ctx.lineTo(R, LINE); ctx.stroke(); ctx.setLineDash([]);
        if (!over) {
          const r = T[cur][1], x = U.clamp(aim, L + r, R - r);
          ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, TOP - 18 + r); ctx.lineTo(x, FLOOR); ctx.stroke();
          ctx.globalAlpha = cool > 0 ? 0.4 : 1; ball(ctx, x, TOP - 18, cur, 0); ctx.globalAlpha = 1;
        }
        for (const b of balls) { const s = b.pop > 0 ? 1 + b.pop : 1; if (b.pop > 0) b.pop -= dt; ball(ctx, b.x, b.y, b.t, b.rot, s); }
        fx.draw(ctx, dt);
        fx.end(ctx, W, H, dt);
        // HUD
        U.text(ctx, String(score), 24, 40, 34, "#fff", "left", 800);
        U.text(ctx, `Best ${Math.max(best, score)}`, 24, 72, 13, "#9ca3af", "left", 700);
        U.text(ctx, "NEXT", W - 72, 30, 11, "#9ca3af", "center", 800);
        ball(ctx, W - 72, 74, next, 0, Math.min(1, 26 / T[next][1]));
        // evolution strip
        const sx = 130, sw = W - 260; for (let i = 0; i < 11; i++) { const x = sx + sw * (i + 0.5) / 11; ctx.globalAlpha = i <= biggest ? 1 : 0.3; ctx.font = "17px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(T[i][0], x, 112); } ctx.globalAlpha = 1;
        if (over) { U.banner(ctx, W, H, "Planter overflowed!", `${score} points · tap or press Space to play again`, "#fca5a5"); }
        prev = Object.assign({}, keys);
      });
      return { destroy() { offPtr(); } };
    }
  });
})();
