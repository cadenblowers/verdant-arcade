/* Three quick arcade games: Reef Rescue, Seedling 2048, Canopy Glide. */
(function () {
  const U = GG.util;
  const cover = (ctx, w, h, W, H) => { const s = Math.max(w / W, h / H); ctx.translate((w - W * s) / 2, (h - H * s) / 2); ctx.scale(s, s); };

  /* ================= Reef Rescue ================= */
  (function () {
    const W = 480, H = 640, NETY = 548;
    const TRASH = ["🥤", "🛍️", "🥫", "🧴", "👟", "🍾"], LIFE = ["🐢", "🐠", "🐡", "🦑", "🐙"];
    function reefArt() {
      return GG.cache("rr-bg", W, H, (ctx) => {
        const r = GG.seeded(9);
        const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0ea5e9"); g.addColorStop(0.25, "#0369a1"); g.addColorStop(0.7, "#0c4a6e"); g.addColorStop(1, "#082f49");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        // distant rock silhouettes
        ctx.fillStyle = "rgba(8,47,73,.7)"; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 470 + Math.sin(x * 0.02) * 30 + r() * 20); ctx.lineTo(W, H); ctx.fill();
        // sand
        const sg = ctx.createLinearGradient(0, 580, 0, H); sg.addColorStop(0, "#c2a878"); sg.addColorStop(1, "#8a7350");
        ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 10) ctx.lineTo(x, 596 + Math.sin(x * 0.03) * 6); ctx.lineTo(W, H); ctx.fill();
        for (let i = 0; i < 40; i++) { ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 1; const x = r() * W, y = 605 + r() * 30; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 8, y - 3, x + 16, y); ctx.stroke(); }
        // coral
        const branch = (x, y, len, ang, col, d) => { if (d > 4 || len < 4) return; const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len; ctx.strokeStyle = col; ctx.lineWidth = 6 - d; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke(); branch(x2, y2, len * 0.75, ang - 0.4 - r() * 0.3, col, d + 1); branch(x2, y2, len * 0.75, ang + 0.4 + r() * 0.3, col, d + 1); };
        [[30, "#f472b6"], [110, "#fb923c"], [205, "#c084fc"], [300, "#f87171"], [380, "#fbbf24"], [450, "#2dd4bf"]].forEach(([x, c]) => branch(x, 605, 22 + r() * 10, -Math.PI / 2 + (r() - 0.5) * 0.3, c, 0));
        [[70, "#a78bfa"], [255, "#fb7185"], [420, "#f97316"]].forEach(([x, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, 606, 22, 15, 0, Math.PI, 0); ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,.2)"; ctx.lineWidth = 1.5; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(x, 606, 18 - k * 4, 12 - k * 3, 0, Math.PI, 0); ctx.stroke(); } });
        for (let i = 0; i < 18; i++) { const x = r() * W; ctx.fillStyle = ["#fde047", "#f9a8d4", "#a5f3fc"][i % 3]; ctx.beginPath(); ctx.arc(x, 612 + r() * 15, 2.5, 0, 7); ctx.fill(); }
      });
    }
    function sea(ctx, t) {
      ctx.drawImage(reefArt(), 0, 0, W, H);
      // god rays
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 5; i++) { const x = 60 + i * 95 + Math.sin(t * 0.4 + i) * 25; const g = ctx.createLinearGradient(x, 0, x - 120, H * 0.8); g.addColorStop(0, "rgba(186,230,253,.16)"); g.addColorStop(1, "rgba(186,230,253,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 18, 0); ctx.lineTo(x + 18, 0); ctx.lineTo(x - 100, H * 0.8); ctx.lineTo(x - 170, H * 0.8); ctx.fill(); }
      ctx.globalCompositeOperation = "source-over";
      // surface shimmer
      for (let x = 0; x < W; x += 24) { ctx.fillStyle = `rgba(255,255,255,${0.08 + Math.sin(t * 2 + x * 0.1) * 0.05})`; ctx.fillRect(x + Math.sin(t + x) * 6, 4 + Math.sin(t * 1.5 + x) * 3, 14, 2); }
      // background fish school
      for (let i = 0; i < 12; i++) { const x = ((i * 31 + t * 30) % (W + 80)) - 40, y = 300 + Math.sin(t + i * 0.7) * 30 + (i % 3) * 14; ctx.fillStyle = "rgba(8,47,73,.55)"; ctx.beginPath(); ctx.ellipse(x, y, 7, 3, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x - 11, y - 3); ctx.lineTo(x - 11, y + 3); ctx.fill(); }
      // kelp
      for (let k = 0; k < 6; k++) { const bx = 20 + k * 90; ctx.strokeStyle = k % 2 ? "#15803d" : "#166534"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(bx, 615); for (let s = 1; s <= 8; s++) ctx.lineTo(bx + Math.sin(t * 1.2 + s * 0.6 + k) * s * 2.2, 615 - s * 18); ctx.stroke(); for (let s = 2; s <= 8; s += 2) { ctx.fillStyle = "#22c55e"; ctx.beginPath(); ctx.ellipse(bx + Math.sin(t * 1.2 + s * 0.6 + k) * s * 2.2 + 5, 615 - s * 18, 6, 2.5, 0.6, 0, 7); ctx.fill(); } }
      GG.motes(ctx, W, H, t, 22, "rgb(224,242,254)", { r: 4, a: 0.5, vy: -40, seed: 4 });
    }
    function sub(ctx, x, t, nw = 56) {
      const y = 580 + Math.sin(t * 2) * 2;
      // net (above the sub)
      ctx.strokeStyle = "rgba(226,232,240,.9)"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - nw, NETY); ctx.quadraticCurveTo(x, NETY + 38, x + nw, NETY); ctx.stroke();
      if (nw > 60) { GG.light(ctx, x, NETY + 8, nw + 20, "rgb(253,224,71)", 0.18); }
      ctx.strokeStyle = "rgba(226,232,240,.35)"; ctx.lineWidth = 1; for (let i = -nw + 14; i <= nw - 14; i += 12) { ctx.beginPath(); ctx.moveTo(x + i, NETY + 1); ctx.lineTo(x + i * 0.7, NETY + 26 - Math.abs(i) * 0.25); ctx.stroke(); }
      ctx.fillStyle = nw > 60 ? "#facc15" : "#a16207"; U.rr(ctx, x - nw - 4, NETY - 4, nw * 2 + 8, 6, 3); ctx.fill();
      ctx.strokeStyle = "#78350f"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 30, NETY); ctx.lineTo(x - 18, y - 6); ctx.moveTo(x + 30, NETY); ctx.lineTo(x + 18, y - 6); ctx.stroke();
      // submarine
      GG.light(ctx, x + 40, y, 60, "rgb(254,240,138)", 0.15);
      const g = ctx.createLinearGradient(0, y - 14, 0, y + 14); g.addColorStop(0, "#fde047"); g.addColorStop(1, "#ca8a04");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y + 4, 36, 14, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#eab308"; U.rr(ctx, x - 10, y - 14, 20, 10, 4); ctx.fill();
      ctx.fillStyle = "#0c4a6e"; [-16, 0, 16].forEach(dx => { ctx.beginPath(); ctx.arc(x + dx, y + 3, 4.5, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(186,230,253,.8)"; ctx.beginPath(); ctx.arc(x + dx - 1.5, y + 1.5, 1.6, 0, 7); ctx.fill(); ctx.fillStyle = "#0c4a6e"; });
      ctx.save(); ctx.translate(x - 38, y + 4); ctx.rotate(t * 20); ctx.fillStyle = "#a16207"; ctx.fillRect(-1.5, -7, 3, 14); ctx.restore();
    }

    GG.registerGame({
      id: "reef-rescue", title: "Reef Rescue", category: "Arcade", tags: ["arcade", "ocean", "casual"],
      desc: "Scoop sinking trash before it smothers the reef, but don't net the turtles.", w: W, h: H,
      howto: {
        goal: "Trash is sinking toward the coral reef. Catch it in your net. Let sea life swim past, because netting a turtle, fish or squid costs a heart. Missed trash hurts the reef.",
        touch: ["Drag anywhere to slide the submarine left and right"],
        keys: ["Arrow keys or A / D to move", "Space or Enter to dive again after game over"],
        pad: ["Left stick or d-pad to move", "A to dive again after game over"],
        tips: ["⭐ Catch a golden starfish for a giant net for 8 seconds", "Catching trash in a row builds a streak worth more points"]
      },
      thumb(ctx, w, h, t) {
        ctx.save(); cover(ctx, w, h, W, H); sea(ctx, t);
        ctx.font = "36px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        for (let i = 0; i < 6; i++) ctx.fillText(i % 2 ? TRASH[i % 6] : LIFE[i % 5], 70 + i * 68, 180 + ((t * 40 + i * 80) % 300));
        sub(ctx, 240 + Math.sin(t) * 80, t); GG.vignette(ctx, W, H, 0.4, "2,20,35"); ctx.restore();
      },
      create(canvas, ctx, api) {
        const fx = GG.FX();
        let px, items, score, lives, reef, spawnT, speed, over, drag, streak, wide = 0, overAt = 0;
        function reset() { px = W / 2; items = []; score = 0; lives = 3; reef = 100; spawnT = 0; speed = 110; over = false; streak = 0; wide = 0; api.score(0); }
        reset();
        const off = GG.pointer(canvas, api, { down(p) { if (over) { reset(); return; } drag = true; px = p.x; }, move(p) { if (drag) px = p.x; }, up() { drag = false; } });
        api.loop((dt, t) => {
          if (over && (api.keys[" "] || api.keys["enter"]) && performance.now() - overAt > 800) reset();
          if (!over) {
            const K = api.keys;
            if (K["arrowleft"] || K["a"]) px -= 420 * dt;
            if (K["arrowright"] || K["d"]) px += 420 * dt;
            wide = Math.max(0, wide - dt);
            px = U.clamp(px, 60, W - 60);
            speed += dt * 3; spawnT -= dt;
            if (spawnT <= 0) {
              spawnT = Math.max(0.35, 1.1 - score / 900);
              const life = Math.random() < 0.3, star = !life && Math.random() < 0.06;
              items.push({ x: U.rand(30, W - 30), y: -20, e: star ? "⭐" : life ? LIFE[Math.floor(Math.random() * LIFE.length)] : TRASH[Math.floor(Math.random() * TRASH.length)], life, star, vx: life ? U.rand(-60, 60) : U.rand(-15, 15), wob: Math.random() * 6, rot: 0 });
            }
            for (const it of items) {
              it.y += speed * (it.life ? 0.8 : 1) * dt; it.x += (it.vx + Math.sin(t * 2 + it.wob) * 20) * dt; it.rot = Math.sin(t * 2 + it.wob) * 0.3;
              if (it.x < 20 || it.x > W - 20) it.vx *= -1;
              if (!it.life && Math.random() < 0.08) fx.burst({ x: it.x, y: it.y - 10, n: 1, c: "rgba(224,242,254,.7)", sp: 10, life: 0.8, size: 2, up: 50 });
              if (it.y > NETY - 6 && it.y < NETY + 24 && Math.abs(it.x - px) < (wide > 0 ? 96 : 58)) {
                it.dead = true;
                if (it.star) { GG.sfx("star"); wide = 8; fx.text(it.x, it.y - 10, "GIANT NET!", "#fde047", 22); fx.burst({ x: it.x, y: NETY, n: 24, c: ["#fde047", "#fff"], sp: 160, life: 0.7, glow: true, size: 3 }); }
                else if (it.life) { GG.sfx("hurt"); lives--; streak = 0; fx.text(it.x, it.y, "-1 ❤", "#fb7185", 20); fx.shake(8); fx.flash("#ef4444"); }
                else { GG.sfx("coin", { pitch: 1 + Math.min(streak, 10) * 0.03 }); streak++; const pts = 10 + Math.min(streak, 10); score += pts; fx.text(it.x, it.y - 10, "+" + pts, "#4ade80", 18); fx.burst({ x: it.x, y: NETY, n: 10, c: ["#e0f2fe", "#bae6fd", "#fff"], sp: 100, life: 0.5, size: 2.5, up: 60 }); }
              } else if (it.y > H + 10) { it.dead = true; if (!it.life) { GG.sfx("splash"); reef -= 8; streak = 0; fx.text(it.x, H - 70, "reef −8", "#fbbf24", 16); fx.burst({ x: it.x, y: 600, n: 10, c: ["#a8a29e", "#78716c"], sp: 60, life: 0.8, size: 4, up: 30 }); } }
            }
            items = items.filter(i => !i.dead);
            api.score(score);
            if (lives <= 0 || reef <= 0) { over = true; overAt = performance.now(); GG.sfx("lose"); api.over(score); }
          }
          fx.begin(ctx, dt);
          sea(ctx, t);
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          items.forEach(it => {
            if (it.life) GG.light(ctx, it.x, it.y, 28, "rgb(252,165,165)", 0.18);
            ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.rot); ctx.font = "34px serif"; ctx.fillText(it.e, 0, 0); ctx.restore();
          });
          sub(ctx, px, t, wide > 0 ? 94 : 56);
          if (wide > 0) U.text(ctx, `Giant net ${Math.ceil(wide)}s`, W / 2, 130, 14, "#fde047", "center", 700);
          fx.draw(ctx, dt);
          GG.vignette(ctx, W, H, 0.45, "2,20,35");
          fx.end(ctx, W, H, dt);
          U.text(ctx, `${score}`, 22, 34, 30, "#fff");
          if (streak > 2) U.text(ctx, `${streak} streak`, 22, 62, 13, "#86efac", "left", 600);
          U.text(ctx, "❤".repeat(Math.max(0, lives)), W - 20, 34, 22, "#fb7185", "right");
          ctx.fillStyle = "rgba(0,0,0,.35)"; U.rr(ctx, 20, 82, W - 40, 10, 5); ctx.fill();
          const rg = ctx.createLinearGradient(20, 0, W - 20, 0); rg.addColorStop(0, "#f472b6"); rg.addColorStop(1, reef > 40 ? "#2dd4bf" : "#fbbf24");
          ctx.fillStyle = rg; U.rr(ctx, 20, 82, (W - 40) * Math.max(0, reef) / 100, 10, 5); ctx.fill();
          U.text(ctx, "🪸 Reef health", 22, 104, 12, "#e0f2fe", "left", 600);
          if (over) U.banner(ctx, W, H, reef <= 0 ? "The reef is smothered" : "Too many turtles netted", `Score ${score} · tap or press Space to dive again`, "#fbbf24");
        });
        return { destroy: off };
      }
    });
  })();

})();
