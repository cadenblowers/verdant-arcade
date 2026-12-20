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
      for (let i = 0; i < 5; i++) { const x = 60 + i * 95 + Math.sin(t * 0.4 + i) * 25; const g = ctx.createLinearGradient(x, 0, x - 120, H * 0.8); g.addColorStop(0, "rgba(186,230,253,.13)"); g.addColorStop(1, "rgba(186,230,253,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 18, 0); ctx.lineTo(x + 18, 0); ctx.lineTo(x - 100, H * 0.8); ctx.lineTo(x - 170, H * 0.8); ctx.fill(); }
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
      desc: "Dive wave after wave to scoop sinking trash before it smothers the reef. Grab power-ups, dodge jellyfish and upgrade your sub with pearls.", w: W, h: H,
      howto: {
        goal: "Trash is sinking toward the coral reef. Catch it in your net and clear wave after wave. Let sea life and jellyfish drift past, because netting them costs a heart. Missed trash hurts the reef.",
        touch: ["Drag anywhere to slide the submarine left and right"],
        keys: ["Arrow keys or A / D to move", "Space or Enter to dive"],
        pad: ["Left stick or d-pad to move", "A to dive again after game over"],
        tips: ["Power-ups: ⭐ giant net, 🧲 trash magnet, 🫧 bubble shield, ⏳ slow tide", "Every wave goes deeper: jellyfish from wave 2, oil drums from wave 4", "Earn 🦪 pearls every dive and spend them on sub upgrades", "Catching trash in a row builds a streak worth more points"]
      },
      thumb(ctx, w, h, t) {
        ctx.save(); cover(ctx, w, h, W, H); sea(ctx, t);
        ctx.font = "36px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        for (let i = 0; i < 6; i++) ctx.fillText(i % 2 ? TRASH[i % 6] : LIFE[i % 5], 70 + i * 68, 180 + ((t * 40 + i * 80) % 300));
        sub(ctx, 240 + Math.sin(t) * 80, t); GG.vignette(ctx, W, H, 0.4, "2,20,35"); ctx.restore();
      },
      create(canvas, ctx, api) {
        const fx = GG.FX(), SAVE = "va_reef";
        const SHOP = [
          { id: "net", n: "Wider net", i: "🥅", d: "+12% net width", max: 5, c: l => 30 + l * 35 },
          { id: "eng", n: "Faster engine", i: "⚙️", d: "+15% sub speed", max: 5, c: l => 25 + l * 30 },
          { id: "heart", n: "Extra heart", i: "❤️", d: "+1 starting heart", max: 2, c: l => 80 + l * 90 },
          { id: "coral", n: "Tough coral", i: "🪸", d: "Missed trash hurts the reef 15% less", max: 4, c: l => 40 + l * 40 },
          { id: "luck", n: "Lucky currents", i: "🍀", d: "Power-ups appear more often", max: 4, c: l => 45 + l * 45 }
        ];
        let meta = { pearls: 0, best: 0, wave: 0, up: {} }; try { Object.assign(meta, JSON.parse(localStorage.getItem(SAVE) || "{}")); } catch (e) {}
        const lv = id => meta.up[id] || 0, saveMeta = () => { try { localStorage.setItem(SAVE, JSON.stringify(meta)); } catch (e) {} };
        let px, items, score, lives, reef, spawnT, speed, state = "menu", drag, streak, pw, overAt = 0, wave, caught, goal, waveT, earned, shopRects = [];
        const POW = { "⭐": "giant", "🧲": "magnet", "🫧": "shield", "⏳": "slow" };
        function reset() { px = W / 2; items = []; score = 0; lives = 3 + lv("heart"); reef = 100; spawnT = 0; streak = 0; pw = { giant: 0, magnet: 0, shield: 0, slow: 0 }; wave = 1; caught = 0; goal = 12; waveT = 2.2; speed = 105; earned = 0; state = "play"; api.score(0); }
        function endRun(why) { state = "over"; overAt = performance.now(); earned = Math.floor(score / 8) + (wave - 1) * 5; meta.pearls += earned; meta.best = Math.max(meta.best, score); meta.wave = Math.max(meta.wave, wave); saveMeta(); GG.sfx("lose"); api.over(score); overWhy = why; }
        let overWhy = "";
        items = []; px = W / 2; pw = { giant: 0, magnet: 0, shield: 0, slow: 0 }; score = 0; wave = 1; caught = 0; goal = 12; earned = 0;
        const netW = () => (pw.giant > 0 ? 94 : 56) * (1 + 0.12 * lv("net"));
        const off = GG.pointer(canvas, api, {
          down(p) {
            if (state !== "play") { for (const r of shopRects) if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { r.fn(); return; } if (state === "menu" || performance.now() - overAt > 800) { if (p.y > H - 140) reset(); } return; }
            drag = true; px = p.x;
          },
          move(p) { if (drag) px = p.x; }, up() { drag = false; }
        });
        function spawn() {
          const r = Math.random(), luck = 0.05 + lv("luck") * 0.012;
          let e, kind;
          if (r < luck) { e = ["⭐", "🧲", "🫧", "⏳"][Math.floor(Math.random() * 4)]; kind = "pow"; }
          else if (wave >= 4 && r < luck + 0.06) { e = "🛢️"; kind = "oil"; }
          else if (wave >= 2 && r < luck + 0.14) { e = "🪼"; kind = "jelly"; }
          else if (r < luck + 0.42) { e = LIFE[Math.floor(Math.random() * LIFE.length)]; kind = "life"; }
          else { e = TRASH[Math.floor(Math.random() * TRASH.length)]; kind = "trash"; }
          items.push({ x: U.rand(30, W - 30), y: -20, e, kind, vx: kind === "life" ? U.rand(-60, 60) : kind === "jelly" ? U.rand(-90, 90) : U.rand(-15, 15), wob: Math.random() * 6, rot: 0, size: kind === "oil" ? 46 : 34 });
        }
        api.loop((dt, t) => {
          const K = api.keys;
          if (state !== "play" && (api.taps.has(" ") || api.taps.has("enter")) && (state === "menu" || performance.now() - overAt > 800)) reset();
          if (state === "play") {
            const sp = 420 * (1 + 0.15 * lv("eng"));
            if (K["arrowleft"] || K["a"]) px -= sp * dt;
            if (K["arrowright"] || K["d"]) px += sp * dt;
            for (const k in pw) pw[k] = Math.max(0, pw[k] - (k === "shield" ? 0 : dt));
            px = U.clamp(px, 60, W - 60);
            const slow = pw.slow > 0 ? 0.45 : 1, sdt = dt * slow;
            if (waveT > 0) waveT -= dt; else { spawnT -= sdt; if (spawnT <= 0) { spawnT = Math.max(0.32, 1.05 - wave * 0.07); spawn(); } }
            for (const it of items) {
              const vy = speed * (it.kind === "life" ? 0.8 : it.kind === "oil" ? 0.6 : it.kind === "jelly" ? 0.7 : 1);
              it.y += vy * sdt; it.x += (it.vx + Math.sin(t * 2 + it.wob) * (it.kind === "jelly" ? 60 : 20)) * sdt; it.rot = Math.sin(t * 2 + it.wob) * 0.3;
              if (pw.magnet > 0 && (it.kind === "trash" || it.kind === "oil" || it.kind === "pow") && it.y > 200) it.x += (px - it.x) * Math.min(1, dt * 2.5);
              if (it.x < 20 || it.x > W - 20) it.vx *= -1;
              const nw = netW();
              if (it.y > NETY - 6 && it.y < NETY + 26 && Math.abs(it.x - px) < nw + (it.kind === "oil" ? 10 : 2)) {
                it.dead = true;
                if (it.kind === "pow") { const k = POW[it.e]; GG.sfx("star"); if (k === "shield") pw.shield = 1; else pw[k] = k === "slow" ? 5 : 8; fx.text(it.x, it.y - 10, { giant: "GIANT NET!", magnet: "MAGNET!", shield: "BUBBLE SHIELD!", slow: "SLOW TIDE!" }[k], "#fde047", 20); fx.burst({ x: it.x, y: NETY, n: 24, c: ["#fde047", "#fff"], sp: 160, life: 0.7, glow: true, size: 3 }); }
                else if (it.kind === "life" || it.kind === "jelly") { if (pw.shield) { pw.shield = 0; GG.sfx("pop"); fx.text(it.x, it.y, "🫧 saved!", "#7dd3fc", 18); continue; } GG.sfx("hurt"); lives--; streak = 0; fx.text(it.x, it.y, it.kind === "jelly" ? "STUNG! -1 ❤" : "-1 ❤", "#fb7185", 20); fx.shake(8); fx.flash("#ef4444"); }
                else { const big = it.kind === "oil"; GG.sfx(big ? "boom" : "coin", { pitch: 1 + Math.min(streak, 10) * 0.03 }); streak++; caught += big ? 3 : 1; const pts = (big ? 40 : 10) + Math.min(streak, 15) + wave * 2; score += pts; fx.text(it.x, it.y - 10, "+" + pts, big ? "#fbbf24" : "#4ade80", big ? 22 : 18); fx.burst({ x: it.x, y: NETY, n: big ? 20 : 10, c: big ? ["#1c1917", "#57534e"] : ["#e0f2fe", "#bae6fd", "#fff"], sp: 100, life: 0.5, size: 2.5, up: 60 }); }
              } else if (it.y > H + 10) { it.dead = true; if (it.kind === "trash" || it.kind === "oil") { const dmg = (it.kind === "oil" ? 16 : 7) * (1 - 0.15 * lv("coral")); GG.sfx("splash"); reef -= dmg; streak = 0; fx.text(it.x, H - 70, `reef −${Math.round(dmg)}`, "#fbbf24", 16); fx.burst({ x: it.x, y: 600, n: 10, c: ["#a8a29e", "#78716c"], sp: 60, life: 0.8, size: 4, up: 30 }); } }
            }
            items = items.filter(i => !i.dead);
            if (caught >= goal) { wave++; caught = 0; goal = 12 + wave * 4; speed += 14; reef = Math.min(100, reef + 15); waveT = 2.2; GG.sfx("level"); fx.text(W / 2, 300, `Wave ${wave}!`, "#5eead4", 30); fx.text(W / 2, 336, "Reef +15", "#86efac", 16); }
            api.score(score);
            if (lives <= 0 || reef <= 0) endRun(reef <= 0 ? "The reef is smothered" : "Too many sea creatures netted");
          }
          fx.begin(ctx, dt);
          sea(ctx, t);
          if (state === "play" && wave > 1) { ctx.fillStyle = `rgba(2,12,40,${Math.min(0.5, (wave - 1) * 0.06)})`; ctx.fillRect(0, 0, W, H); }
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          items.forEach(it => {
            if (it.kind === "life" || it.kind === "jelly") GG.light(ctx, it.x, it.y, 28, it.kind === "jelly" ? "rgb(216,180,254)" : "rgb(252,165,165)", 0.18);
            if (it.kind === "pow") GG.light(ctx, it.x, it.y, 34, "rgb(253,224,71)", 0.3);
            ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.rot); GG.emoji(ctx, it.e, 0, 0, it.size); ctx.restore();
          });
          if (state === "play") {
            if (pw.magnet > 0) { ctx.strokeStyle = `rgba(248,113,113,${0.3 + 0.2 * Math.sin(t * 8)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, NETY, 120, Math.PI, 0); ctx.stroke(); }
            sub(ctx, px, t, netW());
            if (pw.shield) { ctx.strokeStyle = "rgba(125,211,252,.7)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, 580, 46, 0, 7); ctx.stroke(); }
            const act = Object.entries(pw).filter(([k, v]) => v > 0).map(([k, v]) => ({ giant: "⭐", magnet: "🧲", shield: "🫧", slow: "⏳" }[k] + (k === "shield" ? "" : " " + Math.ceil(v) + "s"))).join("   ");
            if (act) U.text(ctx, act, W / 2, 130, 15, "#fde047", "center", 700);
            if (waveT > 0) { U.text(ctx, `Wave ${wave}`, W / 2, 260, 34, "#5eead4", "center", 800); U.text(ctx, wave === 2 ? "🪼 Jellyfish sting! Let them drift past" : wave === 4 ? "🛢️ Oil drums! Worth 3, and they hurt the reef badly if missed" : `Catch ${goal} pieces of trash`, W / 2, 296, 14, "#e0f2fe", "center", 600); }
          } else sub(ctx, W / 2 + Math.sin(t) * 60, t);
          fx.draw(ctx, dt);
          GG.vignette(ctx, W, H, 0.45, "2,20,35");
          fx.end(ctx, W, H, dt);
          if (state === "play") {
            U.text(ctx, `${score}`, 22, 34, 30, "#fff");
            U.text(ctx, `Wave ${wave} · ${caught}/${goal}${streak > 2 ? ` · ${streak} streak` : ""}`, 22, 62, 13, "#86efac", "left", 600);
            U.text(ctx, "❤".repeat(Math.max(0, lives)), W - 20, 34, 22, "#fb7185", "right");
            ctx.fillStyle = "rgba(0,0,0,.35)"; U.rr(ctx, 20, 82, W - 40, 10, 5); ctx.fill();
            const rg = ctx.createLinearGradient(20, 0, W - 20, 0); rg.addColorStop(0, "#f472b6"); rg.addColorStop(1, reef > 40 ? "#2dd4bf" : "#fbbf24");
            ctx.fillStyle = rg; U.rr(ctx, 20, 82, (W - 40) * Math.max(0, reef) / 100, 10, 5); ctx.fill();
            U.text(ctx, "🪸 Reef health", 22, 104, 12, "#e0f2fe", "left", 600);
          } else menu(t);
        });
        function menu(t) {
          shopRects = [];
          ctx.fillStyle = "rgba(2,14,28,.78)"; ctx.fillRect(0, 0, W, H);
          if (state === "over") { U.text(ctx, overWhy, W / 2, 56, 22, "#fbbf24", "center", 800); U.text(ctx, `Score ${score} · reached wave ${wave} · +${earned} 🦪 pearls`, W / 2, 86, 14, "#e0f2fe", "center", 600); }
          else { U.text(ctx, "🪸 Reef Rescue", W / 2, 56, 30, "#5eead4", "center", 800); U.text(ctx, "Net the trash, spare the sea life", W / 2, 86, 14, "#e0f2fe", "center", 600); }
          U.text(ctx, `Best ${meta.best} · Deepest wave ${meta.wave} · 🦪 ${meta.pearls} pearls`, W / 2, 116, 13, "#fde68a", "center", 700);
          U.text(ctx, "SUB UPGRADES", W / 2, 150, 12, "#94a3b8", "center", 800);
          SHOP.forEach((u, i) => { const l = lv(u.id), y = 166 + i * 62, maxed = l >= u.max, c = u.c(l), can = !maxed && meta.pearls >= c;
            ctx.fillStyle = can ? "rgba(20,83,45,.9)" : "rgba(15,23,42,.85)"; U.rr(ctx, 24, y, W - 48, 54, 10); ctx.fill(); if (can) { ctx.strokeStyle = "#5eead4"; ctx.lineWidth = 1.5; ctx.stroke(); }
            ctx.font = "26px serif"; ctx.textAlign = "center"; ctx.fillText(u.i, 52, y + 28);
            U.text(ctx, `${u.n} ${"●".repeat(l)}${"○".repeat(u.max - l)}`, 76, y + 19, 14, "#f0fdfa", "left", 800); U.text(ctx, u.d, 76, y + 38, 11, "#99f6e4", "left", 600);
            U.text(ctx, maxed ? "MAX" : `🦪 ${c}`, W - 36, y + 27, 14, maxed ? "#5eead4" : can ? "#fde68a" : "#64748b", "right", 800);
            shopRects.push({ x: 24, y, w: W - 48, h: 54, fn: () => { if (maxed || meta.pearls < c) { GG.sfx("hurt", { gap: 150 }); return; } meta.pearls -= c; meta.up[u.id] = l + 1; saveMeta(); GG.sfx("level"); } }); });
          const by = H - 110; ctx.fillStyle = "#14b8a6"; U.rr(ctx, W / 2 - 120, by, 240, 54, 14); ctx.fill();
          U.text(ctx, state === "over" ? "Dive again" : "Dive!", W / 2, by + 27, 22, "#042f2e", "center", 800);
          U.text(ctx, "Tap here or press Space", W / 2, by + 74, 12, "#94a3b8", "center", 600);
        }
        return { destroy: off };
      }
    });
  })();

})();
