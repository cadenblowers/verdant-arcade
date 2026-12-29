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
    desc: "Grow a bee swarm, gather pollen and race it home to the hive before you crash. Survive four seasons of pesticide clouds and wasps.", w: W, h: H,
    howto: {
      goal: "Fly to flowers to collect pollen and grow your swarm, then fly it home to the 🍯 hive to bank it. The bigger your swarm, the more each pollen is worth, but crash before you bank and it's lost. Dodge hedges, your own swarm, pesticide clouds and wasps.",
      touch: ["Swipe in the direction you want to fly", "Or tap to the left, right, above or below your bee"],
      keys: ["Arrow keys or WASD to steer", "Space or Enter to fly again after game over"],
      pad: ["D-pad or left stick to steer", "A to fly again"],
      tips: ["🌼 Golden flowers give 3 pollen", "🍯 Honey gives a shield that survives one crash · 🌻 Sunflower slows time", "Seasons change as you score: wasps in summer, more pesticide in autumn, faster flying in winter", "The swarm speeds up as it grows, so plan your turns early"]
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
      const SEASONS = [{ n: "Spring", tint: null }, { n: "Summer", tint: "rgba(253,186,116,.10)" }, { n: "Autumn", tint: "rgba(234,88,12,.16)" }, { n: "Winter", tint: "rgba(219,234,254,.22)" }];
      let body, dir, queue, food, clouds, wasps, score, best = GG.store.get("bestBee", 0), over, overAt, stepT, speed, cloudT, ready, hive, pollen, shield, slowT, season, banked, rnd = Math.random;
      const occupied = c => body.some(b => b.x === c.x && b.y === c.y) || food.some(f => f.x === c.x && f.y === c.y) || (hive && hive.x === c.x && hive.y === c.y);
      function freeCell(minHead = 3) { for (let k = 0; k < 400; k++) { const c = { x: 1 + Math.floor(rnd() * (N - 2)), y: 1 + Math.floor(rnd() * (N - 2)) }; if (!occupied(c) && Math.abs(c.x - body[0].x) + Math.abs(c.y - body[0].y) > minHead) return c; } return { x: 1, y: 1 }; }
      function addFood() { const c = freeCell(); const r = rnd(); food.push(Object.assign(c, { col: FLOWERS[Math.floor(rnd() * FLOWERS.length)], kind: api.twist === "gold" ? "gold" : r < 0.05 ? "honey" : r < 0.1 ? "sun" : r < 0.22 ? "gold" : "plain", born: performance.now() })); }
      function moveHive() { hive = freeCell(5); hive.born = performance.now(); }
      function reset() {
        rnd = api.rng();
        body = [{ x: 6, y: 11 }, { x: 5, y: 11 }, { x: 4, y: 11 }]; dir = { x: 1, y: 0 }; queue = [];
        food = []; clouds = []; wasps = []; score = 0; over = false; stepT = 0; speed = 0.17; cloudT = 6; ready = 1.6; hive = null; pollen = 0; shield = 0; slowT = 0; season = 0; banked = 0;
        moveHive(); addFood(); addFood(); addFood(); api.score(0);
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
          const hx = cx(body[0]), hy = cy(body[0]), tx = s0.x - hx, ty = s0.y - hy;
          if (dir.x !== 0) turn({ x: 0, y: Math.sign(ty) || 1 }); else turn({ x: Math.sign(tx) || 1, y: 0 });
        }
      });
      function hit(why) {
        if (shield) { shield = 0; GG.sfx("pop"); fx.text(cx(body[0]), cy(body[0]) - 14, "🍯 Honey shield!", "#fde047", 16); fx.flash("#fde047"); return false; }
        die(why); return true;
      }
      function die(why) {
        over = true; overAt = performance.now(); GG.sfx("crash"); fx.shake(10); fx.flash("#ef4444");
        body.forEach(b => fx.burst({ x: cx(b), y: cy(b), n: 3, c: ["#facc15", "#1c1917", "#fff"], sp: 120, life: 0.7, size: 2.5 }));
        if (!api.twist && score > best) { best = score; GG.store.set("bestBee", best); }
        api.over(score);
      }
      api.loop((dt, t) => {
        if (!over && ready > 0) ready -= dt;
        else if (!over) {
          slowT = Math.max(0, slowT - dt);
          stepT -= dt;
          if (stepT <= 0) {
            stepT = speed * (slowT > 0 ? 1.6 : 1) * (season === 3 ? 0.88 : 1) * (api.twist === "gold" ? 0.72 : 1); // daily twist: golden flowers, faster swarm
            if (queue.length) dir = queue.shift();
            let h = { x: body[0].x + dir.x, y: body[0].y + dir.y };
            if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N) { if (!hit("hedge")) { h = { x: (h.x + N) % N, y: (h.y + N) % N }; } }
            if (!over && body.slice(0, -1).some(b => b.x === h.x && b.y === h.y)) hit("self");
            if (!over) {
              body.unshift(h);
              const fi = food.findIndex(f => f.x === h.x && f.y === h.y);
              if (fi >= 0) {
                const f = food.splice(fi, 1)[0], gain = f.kind === "gold" ? 3 : 1; pollen += gain; score += 5 * gain;
                if (f.kind === "honey") { shield = 1; fx.text(cx(h), cy(h) - 14, "🍯 Shield!", "#fde047", 16); GG.sfx("star"); }
                else if (f.kind === "sun") { slowT = 6; fx.text(cx(h), cy(h) - 14, "🌻 Slow time!", "#fde047", 16); GG.sfx("star"); }
                else GG.sfx("pop", { pitch: 0.9 + Math.random() * 0.3 });
                fx.burst({ x: cx(h), y: cy(h), n: 14, c: [f.col[0], f.col[1], "#fde047"], sp: 110, life: 0.6, shape: "leaf", size: 3 });
                fx.text(cx(h), cy(h) - 12, "+" + gain + " pollen", f.kind === "gold" ? "#fde047" : "#fff", 14);
                speed = Math.max(0.07, 0.17 - body.length * 0.0022);
                addFood(); if (food.length < 3) addFood();
              } else body.pop();
              if (hive && h.x === hive.x && h.y === hive.y && pollen > 0) {
                const mult = 1 + body.length / 10, pts = Math.round(pollen * 10 * mult); score += pts; banked += pollen;
                fx.text(cx(h), cy(h) - 16, `🍯 +${pts}  (${pollen} × ${mult.toFixed(1)})`, "#fde047", 20); fx.burst({ x: cx(h), y: cy(h), n: 26, c: ["#fde047", "#f59e0b", "#fff"], sp: 150, life: 0.8, glow: true, size: 3 });
                GG.sfx("coin"); pollen = 0; moveHive();
              }
              const ns = Math.min(3, Math.floor(score / 220));
              if (ns > season) { season = ns; GG.sfx("level"); fx.text(W / 2, TOP + 150, `${SEASONS[season].n}!`, "#fde047", 30); fx.text(W / 2, TOP + 184, ["", "Wasps are patrolling!", "More pesticide drifts in", "Cold air: the swarm flies faster"][season], "#fff", 15); }
              api.score(score);
            }
          }
          cloudT -= dt;
          if (cloudT <= 0 && score >= 30) { cloudT = Math.max(2.5, (season >= 2 ? 6 : 9) - score / 80); const side = rnd() < 0.5; clouds.push({ x: side ? -30 : W + 30, y: TOP + 30 + rnd() * (H - TOP - 60), vx: (side ? 1 : -1) * (25 + Math.random() * 25 + score / 40), vy: (Math.random() - 0.5) * 20, r: 18 + Math.random() * 12 }); }
          for (const c of clouds) {
            c.x += c.vx * dt * (slowT > 0 ? 0.5 : 1); c.y += c.vy * dt; if (c.y < TOP + 20 || c.y > H - 20) c.vy *= -1;
            if (!over && !c.hit && Math.hypot(cx(body[0]) - c.x, cy(body[0]) - c.y) < c.r * 0.85) { c.hit = 1; hit("cloud"); }
          }
          clouds = clouds.filter(c => c.x > -60 && c.x < W + 60);
          if (season >= 1 && wasps.length < Math.min(3, season + (score > 600 ? 1 : 0))) { const hz = Math.random() < 0.5; wasps.push({ x: hz ? 0 : U.rand(40, W - 40), y: hz ? U.rand(TOP + 40, H - 40) : TOP, vx: hz ? 70 : 0, vy: hz ? 0 : 70, ph: Math.random() * 6 }); }
          for (const w2 of wasps) {
            const sl = slowT > 0 ? 0.5 : 1; w2.x += w2.vx * dt * sl; w2.y += w2.vy * dt * sl; w2.ph += dt;
            if (w2.x < 10 || w2.x > W - 10) w2.vx *= -1; if (w2.y < TOP + 10 || w2.y > H - 10) w2.vy *= -1;
            if (!over && !w2.cool && Math.hypot(cx(body[0]) - w2.x, cy(body[0]) - w2.y) < 15) { w2.cool = 1.5; hit("wasp"); }
            if (w2.cool) { w2.cool -= dt; if (w2.cool <= 0) w2.cool = 0; }
          }
        }
        fx.begin(ctx, dt);
        ctx.drawImage(meadow(), 0, 0, W, H);
        if (SEASONS[season].tint) { ctx.fillStyle = SEASONS[season].tint; ctx.fillRect(0, TOP, W, H - TOP); }
        if (hive) { const hx = cx(hive), hy = cy(hive), pulse = pollen > 0 ? 1 + Math.sin(t * 6) * 0.08 : 1; GG.light(ctx, hx, hy, 34, "rgb(251,191,36)", pollen > 0 ? 0.45 : 0.2); ctx.save(); ctx.translate(hx, hy); ctx.scale(pulse, pulse);
          ctx.fillStyle = "#b45309"; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; ctx.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); } ctx.fill();
          ctx.fillStyle = "#f59e0b"; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); } ctx.fill();
          ctx.fillStyle = "#78350f"; ctx.beginPath(); ctx.arc(0, 2, 3, 0, 7); ctx.fill(); ctx.restore(); }
        food.forEach(f => { const pop = Math.min(1, (performance.now() - f.born) / 300);
          if (f.kind === "honey" || f.kind === "sun") { GG.light(ctx, cx(f), cy(f), 24, "rgb(253,224,71)", 0.45); ctx.font = `${18 * pop}px serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(f.kind === "honey" ? "🍯" : "🌻", cx(f), cy(f) + Math.sin(t * 3) * 1.5); return; }
          if (f.kind === "gold") GG.light(ctx, cx(f), cy(f), 24, "rgb(253,224,71)", 0.4); flower(ctx, cx(f), cy(f), f.kind === "gold" ? ["#facc15", "#fde047"] : f.col, t, pop * (f.kind === "gold" ? 1.25 : 1)); });
        ctx.strokeStyle = `rgba(253,224,71,${0.2 + Math.min(0.5, pollen * 0.03)})`; ctx.lineWidth = 4 + Math.min(4, pollen * 0.3); ctx.lineCap = "round"; ctx.beginPath(); body.forEach((b, i) => i ? ctx.lineTo(cx(b), cy(b)) : ctx.moveTo(cx(b), cy(b))); ctx.stroke();
        if (shield) { ctx.strokeStyle = "rgba(253,224,71,.8)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx(body[0]), cy(body[0]), 15, 0, 7); ctx.stroke(); }
        for (let i = body.length - 1; i >= 0; i--) {
          const b = body[i], nb = body[i - 1] || { x: b.x + dir.x, y: b.y + dir.y };
          const a = Math.atan2(nb.y - b.y, nb.x - b.x), bob = Math.sin(t * 8 + i) * 1.2;
          bee(ctx, cx(b), cy(b) + bob, a, t + i * 0.1, i ? 0.82 : 1.05, i === 0);
        }
        for (const w2 of wasps) { ctx.save(); ctx.translate(w2.x, w2.y); ctx.rotate(Math.atan2(w2.vy, w2.vx)); const fl = Math.sin(t * 50) * 0.5;
          ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.save(); ctx.rotate(-1.3 + fl); ctx.beginPath(); ctx.ellipse(-2, -6, 3, 6, 0, 0, 7); ctx.fill(); ctx.restore(); ctx.save(); ctx.rotate(1.3 - fl); ctx.beginPath(); ctx.ellipse(-2, 6, 3, 6, 0, 0, 7); ctx.fill(); ctx.restore();
          ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.ellipse(0, 0, 10, 4.5, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#1c1917"; for (const sx of [-5, -1, 3]) ctx.fillRect(sx, -4.5, 2, 9); ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-15, 0); ctx.lineWidth = 1.5; ctx.strokeStyle = "#1c1917"; ctx.stroke();
          ctx.fillStyle = "#dc2626"; ctx.beginPath(); ctx.arc(9, -1.5, 1.6, 0, 7); ctx.arc(9, 1.5, 1.6, 0, 7); ctx.fill(); ctx.restore(); }
        clouds.forEach(c => cloud(ctx, c, t));
        fx.draw(ctx, dt);
        GG.motes(ctx, W, H, t, 12, season === 3 ? "rgb(255,255,255)" : season === 2 ? "rgb(251,146,60)" : "rgb(254,240,138)", { r: 4, a: 0.5, seed: 9 });
        fx.end(ctx, W, H, dt);
        U.text(ctx, `🌼 ${score}`, 16, 22, 22, "#fde047");
        U.text(ctx, `${SEASONS[season].n} · swarm ${body.length}${slowT > 0 ? " · 🌻 " + Math.ceil(slowT) + "s" : ""}${shield ? " · 🍯" : ""}`, 16, 46, 12, "#bbf7d0", "left", 600);
        U.text(ctx, pollen ? `Carrying ${pollen} pollen → 🍯 hive (×${(1 + body.length / 10).toFixed(1)})` : `Best ${best}`, W - 16, 22, pollen ? 13 : 14, pollen ? "#fde047" : "#93a69a", "right", 700);
        if (pollen >= 8) U.text(ctx, "Bank it before you crash!", W - 16, 46, 11, "#fca5a5", "right", 600);
        if (!over && ready > 0) { U.text(ctx, ready > 0.5 ? "Get ready…" : "Buzz!", W / 2, TOP + 120, 30, "#fde047", "center", 800); U.text(ctx, "Collect pollen, then fly it home to the 🍯 hive", W / 2, TOP + 156, 13, "#fff", "center", 600); }
        if (over) U.banner(ctx, W, H, "Buzz over!", `${score} points · ${banked} pollen banked · swarm of ${body.length} · tap or Space`, "#facc15");
      });
      return { destroy() { off(); window.removeEventListener("keydown", onKey); } };
    }
  });
})();
