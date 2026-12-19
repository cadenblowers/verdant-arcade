/* Bee Line — a snake-style pollinator game.
 * Steer a bee around the meadow, visit flowers to grow your swarm, dodge pesticide clouds. */
(function () {
  const U = GG.util;
  const C = 20, N = 22, TOP = 64, W = C * N, H = TOP + C * N; // 440 x 504
  const FLOWERS = [["#f472b6", "#fbcfe8"], ["#facc15", "#fef08a"], ["#a78bfa", "#ddd6fe"], ["#fb923c", "#fed7aa"], ["#f87171", "#fecaca"], ["#ffffff", "#e5e7eb"]];

  function meadow() {
    return GG.cache("bee-bg", W, H, (ctx) => {
      const r = GG.seeded(17);
      ctx.fillStyle = "#0b1510"; ctx.fillRect(0, 0, W, TOP);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { ctx.fillStyle = (x + y) % 2 ? "#3c8a3e" : "#418f42"; ctx.fillRect(x * C, TOP + y * C, C, C); }
      for (let i = 0; i < 900; i++) { const x = r() * W, y = TOP + r() * (H - TOP), h = 2 + r() * 4; ctx.strokeStyle = r() < 0.5 ? "rgba(187,247,208,.3)" : "rgba(20,83,45,.45)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 2, y - h); ctx.stroke(); }
      for (let i = 0; i < 40; i++) { const x = r() * W, y = TOP + r() * (H - TOP); ctx.fillStyle = ["rgba(255,255,255,.5)", "rgba(253,224,71,.5)", "rgba(244,114,182,.45)"][i % 3]; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 7); ctx.fill(); }
      ctx.strokeStyle = "#14532d"; ctx.lineWidth = 4; ctx.strokeRect(2, TOP + 2, W - 4, H - TOP - 4);
      const sun = ctx.createRadialGradient(60, TOP, 10, 60, TOP, 420); sun.addColorStop(0, "rgba(255,236,170,.16)"); sun.addColorStop(1, "rgba(255,236,170,0)"); ctx.fillStyle = sun; ctx.fillRect(0, TOP, W, H - TOP);
    });
  }
  const cx = c => c.x * C + C / 2, cy = c => TOP + c.y * C + C / 2;
  function bee(ctx, x, y, dir, t, scale = 1, head = true) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(dir); ctx.scale(scale, scale);
    const flap = Math.sin(t * 40) * 0.5;
    ctx.fillStyle = "rgba(255,255,255,.7)";
    ctx.save(); ctx.rotate(-1.2 + flap); ctx.beginPath(); ctx.ellipse(-2, -6, 3.5, 6, 0, 0, 7); ctx.fill(); ctx.restore();
    ctx.save(); ctx.rotate(1.2 - flap); ctx.beginPath(); ctx.ellipse(-2, 6, 3.5, 6, 0, 0, 7); ctx.fill(); ctx.restore();
    ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.ellipse(0, 0, 8, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#1c1917"; ctx.fillRect(-4, -5.5, 2.4, 11); ctx.fillRect(0.6, -5.8, 2.4, 11.6);
    if (head) { ctx.beginPath(); ctx.arc(7.5, 0, 3.6, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(8.6, -1.4, 1.2, 0, 7); ctx.arc(8.6, 1.4, 1.2, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#1c1917"; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-11, -1.2); ctx.lineTo(-11, 1.2); ctx.fill();
    ctx.restore();
  }
  function flower(ctx, x, y, col, t, s = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(Math.sin(t * 2 + x) * 0.1);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.fillStyle = i % 2 ? col[0] : col[1]; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 5, Math.sin(a) * 5, 4.5, 3, a, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#f59e0b"; ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, 7); ctx.fill();
    ctx.restore();
  }
  function cloud(ctx, c, t) {
    const x = c.x, y = c.y;
    GG.light(ctx, x, y, c.r + 18, "rgb(163,230,53)", 0.12);
    [[0, 0, 1], [-0.6, 0.2, 0.7], [0.6, 0.2, 0.7], [0, -0.45, 0.65]].forEach(([dx, dy, k], i) => { ctx.fillStyle = i === 3 ? "rgba(190,200,160,.92)" : "rgba(150,160,120,.9)"; ctx.beginPath(); ctx.arc(x + dx * c.r + Math.sin(t * 2 + i) * 1.5, y + dy * c.r, k * c.r * 0.72, 0, 7); ctx.fill(); });
    ctx.fillStyle = "#1a2e05"; ctx.font = `${c.r * 0.8}px serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("☠", x, y + 1);
  }

  GG.registerGame({
    id: "bee-line", title: "Bee Line", category: "Arcade", tags: ["arcade", "snake", "casual", "bees"],
    desc: "Guide a growing bee swarm from flower to flower and dodge drifting pesticide clouds.", w: W, h: H,
    howto: {
      goal: "Fly your bee to each flower to pollinate it. Every flower adds a bee to your swarm. Don't fly into the hedges, your own swarm, or the drifting pesticide clouds.",
      touch: ["Swipe in the direction you want to fly", "Or tap to the left, right, above or below your bee"],
      keys: ["Arrow keys or WASD to steer", "Space or Enter to fly again after game over"],
      pad: ["D-pad or left stick to steer", "A to fly again"],
      tips: ["🌼 Golden flowers are worth triple points", "The swarm speeds up as it grows, so plan your turns early"]
    },
    thumb(ctx, w, h, t) {
      ctx.save(); const s = Math.max(w / W, h / (H - TOP)); ctx.translate((w - W * s) / 2, (h - (H - TOP) * s) / 2 - TOP * s); ctx.scale(s, s);
      ctx.drawImage(meadow(), 0, 0, W, H);
      [[4, 5, 0], [15, 6, 1], [9, 15, 2], [18, 17, 3], [6, 19, 4]].forEach(([x, y, c]) => flower(ctx, x * C + 10, TOP + y * C + 10, FLOWERS[c], t, 1.2));
      cloud(ctx, { x: 300, y: TOP + 120, r: 26 }, t);
      for (let i = 0; i < 9; i++) { const a = t * 1.2 - i * 0.28; bee(ctx, 220 + Math.cos(a) * 120, TOP + 230 + Math.sin(a * 2) * 70, a + Math.PI / 2, t, i ? 0.85 : 1.1, !i); }
      ctx.restore();
    },
    create(canvas, ctx, api) {
      const fx = GG.FX();
      let body, dir, nextDir, queue, food, clouds, score, best = GG.store.get("bestBee", 0), over, overAt, stepT, speed, cloudT, golds, ready;
      function freeCell() { for (let k = 0; k < 400; k++) { const c = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; if (!body.some(b => b.x === c.x && b.y === c.y) && !food.some(f => f.x === c.x && f.y === c.y) && Math.abs(c.x - body[0].x) + Math.abs(c.y - body[0].y) > 3) return c; } return { x: 1, y: 1 }; }
      function addFood() { const c = freeCell(); food.push(Object.assign(c, { col: FLOWERS[Math.floor(Math.random() * FLOWERS.length)], gold: Math.random() < 0.12, born: performance.now() })); }
      function reset() {
        body = [{ x: 6, y: 11 }, { x: 5, y: 11 }, { x: 4, y: 11 }]; dir = { x: 1, y: 0 }; nextDir = dir; queue = [];
        food = []; clouds = []; score = 0; over = false; stepT = 0; speed = 0.17; cloudT = 6; golds = 0; ready = 1.6;
        addFood(); addFood(); addFood(); api.score(0);
      }
      reset();
      function turn(d) {
        if (over) return;
        const last = queue.length ? queue[queue.length - 1] : dir;
        if (d.x === -last.x && d.y === -last.y) return;
        if (d.x === last.x && d.y === last.y) return;
        if (queue.length < 3) queue.push(d);
      }
      const DIRS = { arrowup: { x: 0, y: -1 }, w: { x: 0, y: -1 }, arrowdown: { x: 0, y: 1 }, s: { x: 0, y: 1 }, arrowleft: { x: -1, y: 0 }, a: { x: -1, y: 0 }, arrowright: { x: 1, y: 0 }, d: { x: 1, y: 0 } };
      const onKey = e => {
        const k = e.key.toLowerCase();
        if (over && (k === " " || k === "enter") && performance.now() - overAt > 600) { reset(); return; }
        if (DIRS[k]) { e.preventDefault(); turn(DIRS[k]); }
      };
      window.addEventListener("keydown", onKey);
      let start = null;
      const off = GG.pointer(canvas, api, {
        down(p) { if (over) { if (performance.now() - overAt > 600) reset(); return; } start = p; },
        up(p) {
          if (!start) return; const dx = p.x - start.x, dy = p.y - start.y; const s0 = start; start = null;
          if (Math.hypot(dx, dy) > 24) { turn(Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) }); return; }
          // tap: steer toward the tap relative to the head
          const hx = cx(body[0]), hy = cy(body[0]), tx = s0.x - hx, ty = s0.y - hy;
          if (dir.x !== 0) turn({ x: 0, y: Math.sign(ty) || 1 }); else turn({ x: Math.sign(tx) || 1, y: 0 });
        }
      });
      function die(why) {
        over = true; overAt = performance.now(); GG.sfx("crash"); fx.shake(10); fx.flash("#ef4444");
        body.forEach(b => fx.burst({ x: cx(b), y: cy(b), n: 3, c: ["#facc15", "#1c1917", "#fff"], sp: 120, life: 0.7, size: 2.5 }));
        if (score > best) { best = score; GG.store.set("bestBee", best); }
        api.over(score);
      }
      api.loop((dt, t) => {
        if (!over && ready > 0) ready -= dt;
        else if (!over) {
          stepT -= dt;
          if (stepT <= 0) {
            stepT = speed;
            if (queue.length) dir = queue.shift();
            const h = { x: body[0].x + dir.x, y: body[0].y + dir.y };
            if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N) die("hedge");
            else if (body.slice(0, -1).some(b => b.x === h.x && b.y === h.y)) die("self");
            else {
              body.unshift(h);
              const fi = food.findIndex(f => f.x === h.x && f.y === h.y);
              if (fi >= 0) {
                const f = food.splice(fi, 1)[0], pts = f.gold ? 30 : 10; score += pts; if (f.gold) golds++;
                GG.sfx("pop", { pitch: 0.9 + Math.random() * 0.3 }); fx.burst({ x: cx(h), y: cy(h), n: 14, c: [f.col[0], f.col[1], "#fde047"], sp: 110, life: 0.6, shape: "leaf", size: 3 });
                fx.text(cx(h), cy(h) - 12, "+" + pts, f.gold ? "#fde047" : "#fff", f.gold ? 20 : 15);
                speed = Math.max(0.07, 0.17 - body.length * 0.0022);
                addFood(); if (food.length < 3) addFood();
                api.score(score);
              } else body.pop();
            }
          }
          cloudT -= dt;
          if (cloudT <= 0 && score >= 30) { cloudT = Math.max(3, 9 - score / 60); const side = Math.random() < 0.5; clouds.push({ x: side ? -30 : W + 30, y: TOP + 30 + Math.random() * (H - TOP - 60), vx: (side ? 1 : -1) * (25 + Math.random() * 25 + score / 40), vy: (Math.random() - 0.5) * 20, r: 20 + Math.random() * 10 }); }
          for (const c of clouds) {
            c.x += c.vx * dt; c.y += c.vy * dt; if (c.y < TOP + 20 || c.y > H - 20) c.vy *= -1;
            if (!over && Math.hypot(cx(body[0]) - c.x, cy(body[0]) - c.y) < c.r * 0.85) die("cloud");
          }
          clouds = clouds.filter(c => c.x > -60 && c.x < W + 60);
        }
        fx.begin(ctx, dt);
        ctx.drawImage(meadow(), 0, 0, W, H);
        food.forEach(f => { const pop = Math.min(1, (performance.now() - f.born) / 300); if (f.gold) GG.light(ctx, cx(f), cy(f), 24, "rgb(253,224,71)", 0.4); flower(ctx, cx(f), cy(f), f.gold ? ["#facc15", "#fde047"] : f.col, t, pop * (f.gold ? 1.25 : 1)); });
        // pollen trail between swarm members
        ctx.strokeStyle = "rgba(253,224,71,.25)"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); body.forEach((b, i) => i ? ctx.lineTo(cx(b), cy(b)) : ctx.moveTo(cx(b), cy(b))); ctx.stroke();
        for (let i = body.length - 1; i >= 0; i--) {
          const b = body[i], nb = body[i - 1] || { x: b.x + dir.x, y: b.y + dir.y };
          const a = Math.atan2(nb.y - b.y, nb.x - b.x), bob = Math.sin(t * 8 + i) * 1.2;
          bee(ctx, cx(b), cy(b) + bob, a, t + i * 0.1, i ? 0.82 : 1.05, i === 0);
        }
        clouds.forEach(c => cloud(ctx, c, t));
        fx.draw(ctx, dt);
        GG.motes(ctx, W, H, t, 12, "rgb(254,240,138)", { r: 4, a: 0.5, seed: 9 });
        fx.end(ctx, W, H, dt);
        U.text(ctx, `🌼 ${score}`, 16, 32, 24, "#fde047");
        U.text(ctx, `Swarm ${body.length}`, W / 2, 32, 15, "#bbf7d0", "center", 700);
        U.text(ctx, `Best ${best}`, W - 16, 32, 14, "#93a69a", "right", 600);
        if (!over && ready > 0) U.text(ctx, ready > 0.5 ? "Get ready…" : "Buzz!", W / 2, TOP + 120, 30, "#fde047", "center", 800);
        if (over) U.banner(ctx, W, H, "Buzz over!", `${score} points · swarm of ${body.length} · tap or press Space to fly again`, "#facc15");
      });
      return { destroy() { off(); window.removeEventListener("keydown", onKey); } };
    }
  });
})();
