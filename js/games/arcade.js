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
                if (it.star) { wide = 8; fx.text(it.x, it.y - 10, "GIANT NET!", "#fde047", 22); fx.burst({ x: it.x, y: NETY, n: 24, c: ["#fde047", "#fff"], sp: 160, life: 0.7, glow: true, size: 3 }); }
                else if (it.life) { lives--; streak = 0; fx.text(it.x, it.y, "-1 ❤", "#fb7185", 20); fx.shake(8); fx.flash("#ef4444"); }
                else { streak++; const pts = 10 + Math.min(streak, 10); score += pts; fx.text(it.x, it.y - 10, "+" + pts, "#4ade80", 18); fx.burst({ x: it.x, y: NETY, n: 10, c: ["#e0f2fe", "#bae6fd", "#fff"], sp: 100, life: 0.5, size: 2.5, up: 60 }); }
              } else if (it.y > H + 10) { it.dead = true; if (!it.life) { reef -= 8; streak = 0; fx.text(it.x, H - 70, "reef −8", "#fbbf24", 16); fx.burst({ x: it.x, y: 600, n: 10, c: ["#a8a29e", "#78716c"], sp: 60, life: 0.8, size: 4, up: 30 }); } }
            }
            items = items.filter(i => !i.dead);
            api.score(score);
            if (lives <= 0 || reef <= 0) { over = true; overAt = performance.now(); api.over(score); }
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

  /* ================= Seedling 2048 ================= */
  (function () {
    const W = 440, H = 600, N = 4, S = 96, G = 10, OX = 15, OY = 140;
    const STAGE = { 2: ["🌰", "#5b3a1e", "#7c5530"], 4: ["🌱", "#3f6212", "#65a30d"], 8: ["🌿", "#166534", "#22c55e"], 16: ["☘️", "#15803d", "#4ade80"], 32: ["🪴", "#047857", "#10b981"], 64: ["🌳", "#0f766e", "#14b8a6"], 128: ["🌲", "#0e7490", "#06b6d4"], 256: ["🍄", "#6d28d9", "#a78bfa"], 512: ["🌸", "#be185d", "#f472b6"], 1024: ["🏞️", "#b45309", "#f59e0b"], 2048: ["🌍", "#a16207", "#facc15"] };
    const st = v => STAGE[v] || ["✨", "#a16207", "#fde047"];
    function bg(ctx) {
      ctx.drawImage(GG.cache("s2048-bg", W, H, (c) => {
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#102419"); g.addColorStop(1, "#08130d"); c.fillStyle = g; c.fillRect(0, 0, W, H);
        const r = GG.seeded(3);
        for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(74,222,128,${0.03 + r() * 0.05})`; c.save(); c.translate(r() * W, r() * H); c.rotate(r() * 6); c.beginPath(); c.ellipse(0, 0, 18 + r() * 20, 7 + r() * 6, 0, 0, 7); c.fill(); c.restore(); }
      }), 0, 0, W, H);
    }
    function drawBoard(ctx, grid, score, best, anim, t) {
      bg(ctx);
      U.text(ctx, "Seedling 2048", 15, 42, 30, "#4ade80");
      U.text(ctx, "Merge seeds into a whole world", 15, 76, 13, "#93a69a", "left", 500);
      [["SCORE", score, 245], ["BEST", best, 340]].forEach(([k, v, x]) => { ctx.fillStyle = "#1b2620"; U.rr(ctx, x, 22, 85, 54, 12); ctx.fill(); ctx.strokeStyle = "rgba(74,222,128,.2)"; ctx.stroke(); U.text(ctx, k, x + 42, 38, 11, "#93a69a", "center", 600); U.text(ctx, String(v), x + 42, 59, 19, "#e8f1ea", "center"); });
      // board
      const bw = N * S + (N - 1) * G + 16;
      ctx.fillStyle = "rgba(0,0,0,.4)"; U.rr(ctx, OX - 8 + 4, OY - 8 + 6, bw, bw, 16); ctx.fill();
      ctx.fillStyle = "#1a271f"; U.rr(ctx, OX - 8, OY - 8, bw, bw, 16); ctx.fill();
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const px = OX + x * (S + G), py = OY + y * (S + G);
        ctx.fillStyle = "#24352b"; U.rr(ctx, px, py, S, S, 12); ctx.fill();
        ctx.fillStyle = "rgba(0,0,0,.2)"; U.rr(ctx, px, py + S - 6, S, 6, 6); ctx.fill();
      }
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const v = grid[y][x]; if (!v) continue;
        const a = anim && anim[y][x] || 0, k = a > 0 ? (a > 0.5 ? 1 + (a - 0.5) * 0.3 : 1 + a * 0.3) : 1;
        const spawn = anim && anim[y][x] < 0 ? 1 + anim[y][x] : 1;
        const sc = spawn * k, px = OX + x * (S + G) + S / 2, py = OY + y * (S + G) + S / 2, [e, c1, c2] = st(v);
        ctx.save(); ctx.translate(px, py); ctx.scale(sc, sc);
        if (v >= 128) GG.light(ctx, 0, 0, 70, "rgb(250,204,21)", 0.18 + Math.sin(t * 3) * 0.05);
        const g = ctx.createLinearGradient(0, -S / 2, 0, S / 2); g.addColorStop(0, c2); g.addColorStop(1, c1);
        ctx.fillStyle = "rgba(0,0,0,.3)"; U.rr(ctx, -S / 2, -S / 2 + 4, S, S, 12); ctx.fill();
        ctx.fillStyle = g; U.rr(ctx, -S / 2, -S / 2, S, S, 12); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.16)"; U.rr(ctx, -S / 2 + 4, -S / 2 + 4, S - 8, S * 0.35, 9); ctx.fill();
        ctx.font = "42px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(e, 0, -8);
        U.text(ctx, String(v), 0, S / 2 - 15, 15, "#fff", "center", 800);
        ctx.restore();
      }
    }
    GG.registerGame({
      id: "seedling-2048", title: "Seedling 2048", category: "Puzzle", tags: ["puzzle", "2048", "casual"],
      desc: "Swipe to merge seeds into sprouts, trees, and eventually a whole world.", w: W, h: H,
      howto: {
        goal: "Slide every tile at once. When two matching tiles touch, they merge and grow: seed, sprout, sapling, tree… all the way to a whole world (2048).",
        touch: ["Swipe up, down, left or right"],
        keys: ["Arrow keys or WASD", "Space or Enter to start over after game over"],
        pad: ["D-pad or left stick to slide", "A to start over after game over"],
        tips: ["Keep your biggest tile in a corner", "Try to move mostly in two directions"]
      },
      thumb(ctx, w, h, t) { ctx.save(); cover(ctx, w, h, W, H); drawBoard(ctx, [[2, 4, 8, 0], [0, 16, 32, 2], [64, 128, 0, 4], [0, 2, 256, 512]], 4096, 9120, null, t); ctx.restore(); },
      create(canvas, ctx, api) {
        const fx = GG.FX();
        let grid, score, over, start, anim;
        const best = () => GG.store.get("best2048", 0);
        const blank = () => [...Array(N)].map(() => Array(N).fill(0));
        function add() { const e = []; grid.forEach((r, y) => r.forEach((v, x) => !v && e.push([x, y]))); if (e.length) { const [x, y] = e[Math.floor(Math.random() * e.length)]; grid[y][x] = Math.random() < 0.9 ? 2 : 4; anim[y][x] = -1; } }
        function reset() { grid = blank(); anim = blank(); score = 0; over = false; add(); add(); api.score(0); }
        function slide(row, merged) { const a = row.filter(Boolean), m = []; for (let i = 0; i < a.length - 1; i++) if (a[i] === a[i + 1]) { a[i] *= 2; score += a[i]; a.splice(i + 1, 1); m.push(i); } while (a.length < N) a.push(0); return [a, m]; }
        function move(dir) {
          if (over) return;
          const before = JSON.stringify(grid), newAnim = blank();
          for (let i = 0; i < N; i++) {
            let line = dir === "l" || dir === "r" ? grid[i].slice() : grid.map(r => r[i]);
            const rev = dir === "r" || dir === "d"; if (rev) line.reverse();
            let [out, m] = slide(line);
            if (rev) { out.reverse(); m = m.map(j => N - 1 - j); }
            m.forEach(j => { const x = dir === "l" || dir === "r" ? j : i, y = dir === "l" || dir === "r" ? i : j; newAnim[y][x] = 1; const v = out[j]; fx.burst({ x: OX + x * (S + G) + S / 2, y: OY + y * (S + G) + S / 2, n: 12, c: [st(v)[2], "#fff", "#bbf7d0"], sp: 140, life: 0.5, shape: "leaf", size: 3 }); if (v >= 64) fx.text(OX + x * (S + G) + S / 2, OY + y * (S + G) + 10, "+" + v, "#fde047", 16); });
            if (dir === "l" || dir === "r") grid[i] = out; else out.forEach((v, y) => grid[y][i] = v);
          }
          if (JSON.stringify(grid) !== before) { anim = newAnim; add(); api.score(score); if (score > best()) GG.store.set("best2048", score); }
          const canMove = grid.some((r, y) => r.some((v, x) => !v || (x < N - 1 && v === r[x + 1]) || (y < N - 1 && v === grid[y + 1][x])));
          if (!canMove) { over = true; api.over(score); }
        }
        reset();
        const kd = e => { const k = e.key.toLowerCase(); if (over && (k === " " || k === "enter")) { reset(); return; } const m = { arrowleft: "l", a: "l", arrowright: "r", d: "r", arrowup: "u", w: "u", arrowdown: "d", s: "d" }[k]; if (m) { e.preventDefault(); move(m); } };
        window.addEventListener("keydown", kd);
        const off = GG.pointer(canvas, api, {
          down(p) { if (over) { reset(); return; } start = p; },
          up(p) { if (!start) return; const dx = p.x - start.x, dy = p.y - start.y; start = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "r" : "l") : (dy > 0 ? "d" : "u")); }
        });
        api.loop((dt, t) => {
          for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = anim[y][x]; if (a > 0) anim[y][x] = Math.max(0, a - dt * 6); else if (a < 0) anim[y][x] = Math.min(0, a + dt * 6); }
          drawBoard(ctx, grid, score, best(), anim, t);
          fx.draw(ctx, dt);
          U.text(ctx, "Swipe or use arrow keys", W / 2, H - 24, 12, "#62756a", "center", 500);
          if (over) U.banner(ctx, W, H, "No moves left", `Score ${score} · tap or press Space to replant`, "#fbbf24");
        });
        return { destroy() { off(); window.removeEventListener("keydown", kd); } };
      }
    });
  })();

  /* ================= Canopy Glide ================= */
  (function () {
    const W = 480, H = 640, GAP = 175, GROUND = 600;
    function layers() {
      return GG.cache("cg-layers", W * 2, H, (ctx) => {
        const r = GG.seeded(21), WW = W * 2;
        const hill = (base, amp, col, step) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= WW; x += step) ctx.lineTo(x, base + Math.sin(x / WW * Math.PI * 4) * amp + Math.sin(x / WW * Math.PI * 10) * amp * 0.4); ctx.lineTo(WW, H); ctx.fill(); };
        hill(360, 40, "#3b5f4a", 10);
        // far pines (tileable across 2W)
        for (let i = 0; i < 40; i++) { const x = i * (WW / 40) + r() * 10, h = 60 + r() * 60, y = 420; ctx.fillStyle = "#2c4a3a"; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x - 14, y); ctx.lineTo(x + 14, y); ctx.fill(); }
        hill(450, 25, "#1f3b2c", 10);
      });
    }
    function sky(ctx, t, off) {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#fb923c"); g.addColorStop(0.35, "#fcd34d"); g.addColorStop(0.65, "#a7c4a0"); g.addColorStop(1, "#4d7c5a");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      GG.light(ctx, 360, 170, 160, "rgb(255,247,214)", 0.55);
      ctx.fillStyle = "#fff7d6"; ctx.beginPath(); ctx.arc(360, 170, 34, 0, 7); ctx.fill();
      // clouds
      for (let i = 0; i < 4; i++) { const x = ((i * 170 - off * 0.08) % 680 + 680) % 680 - 100, y = 70 + i * 38; ctx.fillStyle = "rgba(255,255,255,.55)"; [[0, 0, 22], [22, -8, 18], [40, 2, 16], [-18, 4, 14]].forEach(([dx, dy, rr]) => { ctx.beginPath(); ctx.arc(x + dx, y + dy, rr, 0, 7); ctx.fill(); }); }
      const L = layers(), ox = -((off * 0.3) % (W * 2));
      ctx.drawImage(L, ox, 0, W * 2, H); ctx.drawImage(L, ox + W * 2, 0, W * 2, H);
      // light fog
      const fg = ctx.createLinearGradient(0, 380, 0, 520); fg.addColorStop(0, "rgba(255,240,200,0)"); fg.addColorStop(1, "rgba(255,240,200,.25)"); ctx.fillStyle = fg; ctx.fillRect(0, 380, W, 140);
    }
    function ground(ctx, off) {
      ctx.fillStyle = "#3f6212"; ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = "#4d7c0f"; ctx.fillRect(0, GROUND, W, 8);
      for (let x = -((off) % 16); x < W; x += 16) { ctx.fillStyle = "#65a30d"; ctx.beginPath(); ctx.moveTo(x, GROUND + 2); ctx.lineTo(x + 4, GROUND - 7); ctx.lineTo(x + 8, GROUND + 2); ctx.fill(); }
      ctx.fillStyle = "#365314"; for (let x = -((off) % 40); x < W; x += 40) ctx.fillRect(x + 10, GROUND + 18, 14, 4);
    }
    function trunk(ctx, x, gapY, seed) {
      const top = gapY - GAP / 2, bot = gapY + GAP / 2, tw = 62;
      const bark = (y0, y1) => {
        const g = ctx.createLinearGradient(x, 0, x + tw, 0); g.addColorStop(0, "#3f2a17"); g.addColorStop(0.35, "#7a5230"); g.addColorStop(1, "#2e1d10");
        ctx.fillStyle = g; ctx.fillRect(x, y0, tw, y1 - y0);
        ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 2; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x + i * 12, y0); for (let y = y0; y < y1; y += 24) ctx.lineTo(x + i * 12 + Math.sin(y * 0.05 + seed + i) * 3, y); ctx.stroke(); }
      };
      bark(0, top - 10); bark(bot + 10, GROUND);
      // root flare
      ctx.fillStyle = "#3f2a17"; ctx.beginPath(); ctx.moveTo(x - 14, GROUND); ctx.quadraticCurveTo(x, GROUND - 20, x + 4, GROUND - 40); ctx.lineTo(x + tw - 4, GROUND - 40); ctx.quadraticCurveTo(x + tw, GROUND - 20, x + tw + 14, GROUND); ctx.fill();
      // leafy rims at the gap
      const leaves = (y, dir) => { [[0, 0, 26, "#15803d"], [-16, 4 * dir, 18, "#166534"], [tw + 16, 4 * dir, 18, "#166534"], [tw * 0.3, -6 * dir, 20, "#22c55e"], [tw * 0.75, -4 * dir, 20, "#16a34a"], [tw, 0, 22, "#15803d"]].forEach(([dx, dy, rr, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + dx, y + dy, rr * 0.75, 0, 7); ctx.fill(); }); ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.arc(x + tw * 0.35, y - 8 * dir - 2, 6, 0, 7); ctx.fill(); };
      leaves(top - 6, 1); leaves(bot + 6, -1);
      // hanging vine
      ctx.strokeStyle = "#4d7c0f"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 14, top); ctx.quadraticCurveTo(x + 8, top + 18, x + 16, top + 30); ctx.stroke();
    }
    function bird(ctx, x, y, vy, t) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(U.clamp(vy / 600, -0.5, 0.9));
      GG.light(ctx, 0, 0, 30, "rgb(125,211,252)", 0.15);
      const flap = Math.sin(t * (vy < 0 ? 40 : 14));
      ctx.fillStyle = "#0284c7"; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-26, -6); ctx.lineTo(-24, 2); ctx.lineTo(-27, 6); ctx.closePath(); ctx.fill();
      const g = ctx.createRadialGradient(4, -5, 2, 0, 0, 18); g.addColorStop(0, "#7dd3fc"); g.addColorStop(1, "#0284c7");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 17, 13, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#fef3c7"; ctx.beginPath(); ctx.ellipse(3, 5, 9, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.moveTo(-6, -1); ctx.quadraticCurveTo(-4, -14 * flap - 4, 8, -2 - 6 * flap); ctx.quadraticCurveTo(2, 4, -6, -1); ctx.fill();
      ctx.fillStyle = "#f59e0b"; ctx.beginPath(); ctx.moveTo(15, -3); ctx.lineTo(25, 1); ctx.lineTo(15, 5); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(8, -5, 4.5, 0, 7); ctx.fill(); ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.arc(9.5, -5, 2.3, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(10, -6, 0.8, 0, 7); ctx.fill();
      ctx.restore();
    }
    GG.registerGame({
      id: "canopy-glide", title: "Canopy Glide", category: "Arcade", tags: ["arcade", "one-tap", "casual"],
      desc: "One-tap flight through an ancient forest. How far can you glide?", w: W, h: H,
      howto: {
        goal: "Flap through the gaps between the giant trees. Each tree you clear is a point. Touch a trunk or the ground and it's over.",
        touch: ["Tap anywhere to flap"],
        keys: ["Space or the up arrow to flap"],
        pad: ["A (or d-pad up) to flap"],
        tips: ["Short, regular taps beat big panicked ones", "Aim for the middle of each gap"]
      },
      thumb(ctx, w, h, t) { ctx.save(); cover(ctx, w, h, W, H); sky(ctx, t, t * 140); trunk(ctx, 250, 300, 1); trunk(ctx, 470, 380, 2); ground(ctx, t * 170); bird(ctx, 140, 300 + Math.sin(t * 3) * 40, Math.cos(t * 3) * 200, t); GG.vignette(ctx, W, H, 0.35, "60,30,0"); ctx.restore(); },
      create(canvas, ctx, api) {
        const fx = GG.FX();
        let y, vy, pipes, dist, score, over, started, seed;
        function reset() { y = H / 2; vy = 0; pipes = []; dist = 0; score = 0; over = false; started = false; seed = 0; api.score(0); }
        reset();
        const flap = () => { if (over) { reset(); return; } started = true; vy = -340; fx.burst({ x: 110, y: y + 6, n: 5, c: ["#bae6fd", "#fff", "#38bdf8"], sp: 70, life: 0.5, shape: "leaf", size: 2.5, g: 200, angle: 2.4, spread: 1.4 }); };
        const off = GG.pointer(canvas, api, { down: flap });
        const kd = e => { if (e.key === " " || e.key === "ArrowUp") { e.preventDefault(); flap(); } };
        window.addEventListener("keydown", kd);
        api.loop((dt, t) => {
          if (started && !over) {
            vy += 1100 * dt; y += vy * dt; dist += 170 * dt;
            if (!pipes.length || pipes[pipes.length - 1].x < W - 230) pipes.push({ x: W + 40, gy: U.rand(150, GROUND - 150), passed: false, seed: seed++ });
            for (const p of pipes) {
              p.x -= 170 * dt;
              if (!p.passed && p.x + 62 < 120) { p.passed = true; score++; api.score(score); fx.text(120, y - 30, "+1", "#fff", 18); fx.burst({ x: p.x + 31, y: p.gy, n: 10, c: ["#fde047", "#fff"], sp: 90, life: 0.5, glow: true, size: 2 }); }
              if (120 + 15 > p.x - 6 && 120 - 15 < p.x + 68 && (y - 11 < p.gy - GAP / 2 || y + 11 > p.gy + GAP / 2)) over = true;
            }
            pipes = pipes.filter(p => p.x > -100);
            if (y > GROUND - 12 || y < -40) over = true;
            if (over) { fx.shake(10); fx.flash("#fff"); fx.burst({ x: 120, y, n: 18, c: ["#38bdf8", "#7dd3fc", "#fef3c7"], sp: 180, life: 0.8, shape: "leaf", size: 3, g: 300 }); api.over(score); }
          } else if (!started) y = H / 2 + Math.sin(t * 3) * 10;
          if (Math.random() < 0.05) fx.burst({ x: W + 10, y: Math.random() * 300, n: 1, c: ["#f59e0b", "#84cc16", "#ea580c"], sp: 30, life: 6, shape: "leaf", size: 3.5, g: 20, angle: Math.PI, spread: 0.6, drag: 1 });
          fx.begin(ctx, dt);
          sky(ctx, t, dist);
          pipes.forEach(p => trunk(ctx, p.x, p.gy, p.seed));
          ground(ctx, dist);
          bird(ctx, 120, y, vy, t);
          fx.draw(ctx, dt);
          GG.vignette(ctx, W, H, 0.35, "60,30,0");
          fx.end(ctx, W, H, dt);
          ctx.lineWidth = 6; ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.font = '800 54px "Space Grotesk", system-ui'; ctx.textAlign = "center"; ctx.strokeText(String(score), W / 2, 80); U.text(ctx, String(score), W / 2, 80, 54, "#fff", "center", 800);
          if (!started) U.text(ctx, "Tap / Space to flap", W / 2, H / 2 + 70, 20, "#fff", "center", 700);
          if (over) U.banner(ctx, W, H, "Bonk!", `${score} trees cleared · tap to fly again`, "#fbbf24");
        });
        return { destroy() { off(); window.removeEventListener("keydown", kd); } };
      }
    });
  })();
})();
