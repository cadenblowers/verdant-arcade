/* ------------------------------------------------------------------
 * Tiny game harness. To add a game, create js/games/<name>.js and call
 *
 *   GG.registerGame({
 *     id, title, category, tags:[], desc, w, h,         // logical canvas size
 *     thumb(ctx, w, h, t) { ... },                      // draws the library thumbnail
 *     create(canvas, ctx, api) { ...; return { destroy() {} }; }
 *   });
 *
 * api: { w, h, score(n), over(finalScore), local(evt) -> {x,y}, keys, loop(fn) }
 * For the daily challenge (js/daily.js) a game also gets api.twist (the day's twist, or "")
 * and api.rng(n): a random function that gives everyone the same numbers that day, and is
 * plain Math.random the rest of the time.
 * ------------------------------------------------------------------ */
(function () {
  // Older browsers (Safari < 16, older Chrome) lack ctx.roundRect; add a simple version.
  if (window.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      r = Math.max(0, Math.min(Array.isArray(r) ? (r[0] || 0) : (+r || 0), Math.abs(w) / 2, Math.abs(h) / 2));
      this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); return this;
    };
  }
  // Anonymous crash reports (game, error text, browser), so we can fix games that break on
  // devices we can't test. No account or personal info is sent. Max 5 per visit.
  let reports = 0;
  GG.report = function (msg, src, game) {
    try {
      const sb = GG.config && GG.config.supabase; if (!sb || !sb.url || reports >= 5) return; reports++;
      fetch(sb.url + "/rest/v1/client_errors", { method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", apikey: sb.anonKey, Authorization: "Bearer " + sb.anonKey, Prefer: "return=minimal" },
        body: JSON.stringify({ game: String(game || GG.current || "").slice(0, 40), msg: String(msg || "").slice(0, 400), src: String(src || "").slice(0, 200),
          ua: navigator.userAgent.slice(0, 300), screen: (screen.width + "x" + screen.height + "@" + (window.devicePixelRatio || 1)).slice(0, 40) }) }).catch(() => {});
    } catch (e) {}
  };
  window.addEventListener("error", e => GG.report(e.message, (e.filename || "").split("/").pop() + ":" + e.lineno));
  window.addEventListener("unhandledrejection", e => { const r = e.reason; GG.report("promise: " + (r && r.message || r), ""); });
  GG.games = [];
  GG.sfx = GG.sfx || function () {};
  GG.registerGame = g => g.featured ? GG.games.splice(GG.games.filter(x => x.featured).length, 0, g) : GG.games.push(g);

  GG.util = {
    rand: (a, b) => a + Math.random() * (b - a),
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); },
    text(ctx, s, x, y, size = 16, color = "#e8f1ea", align = "left", weight = 700) {
      ctx.font = `${weight} ${size}px "Space Grotesk", system-ui, sans-serif`;
      ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(s, x, y);
    },
    // Big centred overlay used for start / game-over screens
    banner(ctx, w, h, title, sub, color = "#4ade80") {
      ctx.fillStyle = "rgba(4,8,6,.72)"; ctx.fillRect(0, 0, w, h);
      GG.util.text(ctx, title, w / 2, h / 2 - 18, Math.min(44, w / 12), color, "center");
      GG.util.text(ctx, sub, w / 2, h / 2 + 22, Math.min(18, w / 30), "#c9d6cd", "center", 500);
    }
  };

  /* ---------------- FX toolkit: makes every game feel alive ---------------- */
  const cacheStore = {};
  // Draw something expensive once (backgrounds, textures) and reuse it.
  GG.cache = function (key, w, h, draw) {
    if (cacheStore[key]) return cacheStore[key];
    const c = document.createElement("canvas"); c.width = w * 2; c.height = h * 2;
    const x = c.getContext("2d"); x.scale(2, 2); draw(x, w, h);
    return (cacheStore[key] = c);
  };
  // Deterministic random so cached art looks the same every time.
  GG.seeded = function (seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

  GG.FX = function () {
    const parts = [], texts = [];
    let shakeT = 0, shakeA = 0, flashT = 0, flashC = "#fff";
    return {
      // burst of particles: {x,y,n,c,sp,life,g,size,glow,drag,up}
      burst(o) {
        for (let i = 0; i < (o.n || 10); i++) {
          const a = o.angle != null ? o.angle + (Math.random() - 0.5) * (o.spread || 6.3) : Math.random() * 6.283;
          const s = (o.sp || 120) * (0.35 + Math.random() * 0.65);
          parts.push({ x: o.x, y: o.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (o.up || 0), t: 0, life: (o.life || 0.6) * (0.6 + Math.random() * 0.6),
            c: Array.isArray(o.c) ? o.c[Math.floor(Math.random() * o.c.length)] : (o.c || "#fff"), g: o.g || 0, size: (o.size || 3) * (0.6 + Math.random() * 0.8),
            glow: o.glow, drag: o.drag == null ? 0.9 : o.drag, shape: o.shape || "circle", rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10 });
        }
      },
      text(x, y, s, c = "#fff", size = 16) { texts.push({ x, y, s, c, size, t: 0 }); },
      shake(a) { shakeA = Math.max(shakeA, a); shakeT = 0.25; },
      flash(c = "#fff") { flashT = 0.12; flashC = c; },
      // call at the start of drawing: applies camera shake
      begin(ctx, dt) {
        shakeT -= dt; ctx.save();
        if (shakeT > 0) { const k = shakeA * (shakeT / 0.25); ctx.translate((Math.random() - 0.5) * k, (Math.random() - 0.5) * k); } else shakeA = 0;
      },
      // call after world drawing
      draw(ctx, dt) {
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i]; p.t += dt;
          if (p.t > p.life) { parts.splice(i, 1); continue; }
          const k = Math.pow(p.drag, dt * 60); p.vx *= k; p.vy = p.vy * k + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
          const f = 1 - p.t / p.life;
          ctx.globalAlpha = Math.min(1, f * 1.5);
          ctx.fillStyle = p.c;
          if (p.glow) { ctx.globalCompositeOperation = "lighter"; }
          if (p.shape === "leaf") {
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath(); ctx.ellipse(0, 0, p.size * 1.6, p.size * 0.7, 0, 0, 7); ctx.fill(); ctx.restore();
          } else if (p.shape === "spark") {
            ctx.strokeStyle = p.c; ctx.lineWidth = p.size * 0.6; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); ctx.stroke();
          } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.4 + f * 0.6), 0, 7); ctx.fill(); }
          ctx.globalCompositeOperation = "source-over";
        }
        ctx.globalAlpha = 1;
        for (let i = texts.length - 1; i >= 0; i--) {
          const t = texts[i]; t.t += dt;
          if (t.t > 0.9) { texts.splice(i, 1); continue; }
          const pop = t.t < 0.1 ? 1 + (0.1 - t.t) * 5 : 1;
          ctx.globalAlpha = Math.min(1, (0.9 - t.t) * 3);
          ctx.font = `800 ${t.size * pop}px "Space Grotesk", system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.strokeText(t.s, t.x, t.y - t.t * 40);
          ctx.fillStyle = t.c; ctx.fillText(t.s, t.x, t.y - t.t * 40);
        }
        ctx.globalAlpha = 1;
      },
      // call last: ends shake and draws screen flash
      end(ctx, w, h, dt) {
        ctx.restore();
        if (flashT > 0) { flashT -= dt; ctx.globalAlpha = Math.max(0, flashT / 0.12) * 0.35; ctx.fillStyle = flashC; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; }
      },
      count: () => parts.length
    };
  };

  // Soft dark edges — instantly makes a scene look lit.
  GG.vignette = function (ctx, w, h, strength = 0.55, color = "0,0,0") {
    const key = `vig${w}x${h}${strength}${color}`;
    const c = GG.cache(key, w, h, (x) => {
      const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
      g.addColorStop(0, `rgba(${color},0)`); g.addColorStop(1, `rgba(${color},${strength})`);
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    });
    ctx.drawImage(c, 0, 0, w, h);
  };
  // Additive light pool (torches, magic, sun spots)
  GG.light = function (ctx, x, y, r, color, a = 0.35) {
    // Pre-rendered glow sprite per colour/strength, scaled to radius: far cheaper than a new gradient every call.
    if (r <= 0) return;
    const key = "light" + color + a, c = GG.cache(key, 64, 64, (g) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, color.replace(")", `,${a})`).replace("rgb", "rgba")); gr.addColorStop(1, color.replace(")", ",0)").replace("rgb", "rgba"));
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    });
    const op = ctx.globalCompositeOperation; ctx.globalCompositeOperation = "lighter"; ctx.drawImage(c, x - r, y - r, r * 2, r * 2); ctx.globalCompositeOperation = op;
  };
  // Emoji drawn once into a sprite and reused (fillText of emoji is slow on many phones).
  GG.emoji = function (ctx, e, x, y, size) {
    const S = Math.ceil(size * 1.3), key = "emo" + e + S, c = GG.cache(key, S, S, (g) => { g.font = `${size}px serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e, S / 2, S / 2 + size * 0.05); });
    ctx.drawImage(c, x - S / 2, y - S / 2, S, S);
  };
  // Soft drop shadow ellipse
  GG.shadow = function (ctx, x, y, rx, ry, a = 0.35) { ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); };
  // Ambient drifting motes (fireflies, pollen, bubbles); call each frame
  GG.motes = function (ctx, w, h, t, n, color, opts = {}) {
    const r = GG.seeded(opts.seed || 7);
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < n; i++) {
      const bx = r() * w, by = r() * h, sp = 0.2 + r() * 0.8, ph = r() * 6.28;
      const x = ((bx + Math.sin(t * sp + ph) * 30 + (opts.vx || 0) * t * sp) % w + w) % w, R = opts.r || 6;
      const y = ((by + Math.cos(t * sp * 0.7 + ph) * 20 + (opts.vy || 0) * t * sp) % h + h) % h;
      const a = (0.4 + 0.6 * Math.sin(t * 2 * sp + ph)) * (opts.a || 0.8);
      const g = ctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, color.replace(")", `,${Math.max(0, a)})`).replace("rgb", "rgba")); g.addColorStop(1, color.replace(")", ",0)").replace("rgb", "rgba"));
      ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2);
    }
    ctx.globalCompositeOperation = "source-over";
  };

  // Read the first connected controller directly (for analog movement / menus).
  GG.gamepad = function () { try { for (const g of (navigator.getGamepads ? navigator.getGamepads() : [])) if (g && g.connected) return g; } catch (e) {} return null; };

  // Scrambles a seed, so that neighbouring seeds don't give look-alike numbers.
  const mix = s => { s = Math.imul(s ^ (s >>> 16), 0x85ebca6b); s = Math.imul(s ^ (s >>> 13), 0xc2b2ae35); return (s ^ (s >>> 16)) >>> 0; };

  // Launch a game into a canvas element. Returns a stop() function.
  GG.launch = function (game, canvas, hooks) {
    // Games that live in their own page run in an iframe and talk back with postMessage.
    if (game.frame) {
      canvas.style.display = "none";
      const f = document.createElement("iframe");
      f.className = "game-frame"; f.title = game.title; f.allow = "gamepad; autoplay; fullscreen";
      f.src = game.frame + (hooks.tag ? "?tag=" + encodeURIComponent(hooks.tag) : "");
      canvas.parentElement.appendChild(f);
      const onMsg = e => {
        if (e.source !== f.contentWindow || !e.data || !e.data.va) return;
        const n = Math.max(0, Math.floor(+e.data.score || 0));
        if (e.data.t === "score" && hooks.score) hooks.score(n);
        if (e.data.t === "over" && hooks.over) hooks.over(n);
      };
      window.addEventListener("message", onMsg);
      f.addEventListener("load", () => { try { f.focus(); } catch (e) {} });
      return () => { window.removeEventListener("message", onMsg); f.remove(); canvas.style.display = ""; };
    }
    // Adaptive quality: start sharp, and if the game can't hold ~45 fps, step the render
    // resolution down (2x -> 1.5x -> 1.25x -> 1x). Remembered per game on this device.
    const devDpr = Math.min(window.devicePixelRatio || 1, 2);
    const QL = [devDpr, 1.5, 1.25, 1].filter((v, i, a) => v <= devDpr && a.indexOf(v) === i);
    const qKey = "va_q_" + game.id;
    let qLevel = 0; try { qLevel = Math.min(QL.length - 1, +localStorage.getItem(qKey) || 0); } catch (e) {}
    let dpr = QL[qLevel];
    const ctx = canvas.getContext("2d");
    // "fill" games resize to cover the whole stage (any shape, any orientation);
    // the shorter side is always `game.fill` logical pixels so things stay the same size.
    const view = { w: game.w, h: game.h, s: 1 }; let apiRef = null;
    function size() {
      if (game.fill) {
        const st = canvas.parentElement, sw = Math.max(50, st.clientWidth), sh = Math.max(50, st.clientHeight);
        view.s = Math.max(game.minScale || 0.8, Math.min(sw, sh) / game.fill); view.w = Math.round(sw / view.s); view.h = Math.round(sh / view.s);
        canvas.width = Math.round(sw * dpr); canvas.height = Math.round(sh * dpr);
        canvas.style.width = sw + "px"; canvas.style.height = sh + "px";
        ctx.setTransform(dpr * view.s, 0, 0, dpr * view.s, 0, 0);
      } else {
        canvas.width = game.w * dpr; canvas.height = game.h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); fit(canvas, game);
      }
      if (apiRef) { apiRef.w = view.w; apiRef.h = view.h; }
    }
    size();
    canvas.classList.toggle("fill", !!game.fill);
    const keys = {}, taps = new Set();
    const kd = e => { const k = e.key.toLowerCase(); if (!keys[k] || !e.repeat) taps.add(k); keys[k] = true; if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(e.key.toLowerCase())) e.preventDefault(); };
    const ku = e => { keys[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    const onResize = () => { if (game.fill) { size(); inst && inst.resize && inst.resize(api.w, api.h); } else fit(canvas, game); };
    window.addEventListener("resize", onResize);
    let raf = 0, running = true;
    const pad = makePad(game, hooks);
    const api = {
      w: view.w, h: view.h, keys, taps, pad, ptrs: [],
      twist: hooks.daily ? hooks.daily.twist || "" : "",
      rng: (n = 0) => hooks.daily ? GG.seeded(mix(hooks.daily.seed ^ Math.imul(n, 0x9e3779b1))) : Math.random,
      score: n => hooks.score && hooks.score(n),
      over: n => hooks.over && hooks.over(n),
      local(e) {
        const r = canvas.getBoundingClientRect();
        const p = e.touches ? e.touches[0] || e.changedTouches[0] : e;
        return { x: (p.clientX - r.left) * api.w / r.width, y: (p.clientY - r.top) * api.h / r.height };
      },
      loop(fn) {
        let last = performance.now(); const perf = { sum: 0, n: 0, skip: 120 };
        const step = now => {
          if (!running) return;
          const raw = now - last, dt = Math.min(0.05, raw / 1000); last = now;
          if (raw < 250 && !document.hidden) { perf.sum += raw; perf.n++; perf.skip--; }
          if (perf.n >= 90) { const avg = perf.sum / perf.n; perf.sum = 0; perf.n = 0;
            if (perf.skip <= 0 && avg > 22 && qLevel < QL.length - 1) { qLevel++; dpr = QL[qLevel]; try { localStorage.setItem(qKey, qLevel); } catch (e) {} size(); if (game.fill && inst && inst.resize) inst.resize(api.w, api.h); perf.skip = 60; } }
          pad.poll(dt, api);
          fn(dt, now / 1000);
          taps.clear();
          pad.draw(ctx, now / 1000);
          raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      }
    };
    apiRef = api;
    const mood = game.music || { Action: "action", Strategy: "mystic", Puzzle: "puzzle", Arcade: "calm" }[game.category];
    if (GG.audio && mood) GG.audio.music(mood);
    let inst = null;
    GG.current = game.id;
    try { inst = game.create(canvas, ctx, api); }
    catch (err) {
      GG.report(err && err.message, "create", game.id); running = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#0b1410"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      const m = Math.max(14, canvas.width / 40); ctx.fillStyle = "#e5e7eb"; ctx.font = "700 " + m + "px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("This game couldn't start on this browser.", canvas.width / 2, canvas.height / 2 - m);
      ctx.font = m * 0.8 + "px sans-serif"; ctx.fillStyle = "#9ca3af"; ctx.fillText("We've been sent a report. Try updating your browser or another game.", canvas.width / 2, canvas.height / 2 + m * 0.6);
    }
    return function stop() {
      running = false; cancelAnimationFrame(raf);
      window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku);
      window.removeEventListener("resize", onResize);
      pad.release();
      if (GG.audio) GG.audio.stop();
      inst && inst.destroy && inst.destroy();
    };
  };

  /* ---------------- Controller support ----------------
   * Every game gets gamepad support for free:
   *  - "keys" games (default): the stick/d-pad press the arrow keys, A = Space,
   *    B = Shift, X = J, Y = K, LB = Q, RB = E, Start = Enter.
   *  - "cursor" games (game.pad === "cursor"): the stick moves an on-screen
   *    cursor and A taps/drags where it points; X/Y/B/LB/RB/Start send keys
   *    x / y / b / q / e / Enter for game shortcuts.
   */
  function makePad(game, hooks) {
    const cursorMode = game.pad === "cursor";
    const st = { prev: {}, held: {}, active: false, cx: game.w / 2, cy: game.h / 2, aDown: false, idle: 0 };
    const key = (k, down) => window.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { key: k, bubbles: true }));
    const fake = { pointerId: "pad", pointerType: "gamepad", preventDefault() {} };
    const map = cursorMode ? { 1: "b", 2: "x", 3: "y", 4: "q", 5: "e", 9: "Enter" } : { 0: " ", 1: "Shift", 2: "j", 3: "k", 4: "q", 5: "e", 9: "Enter" };
    function get() { try { for (const g of (navigator.getGamepads ? navigator.getGamepads() : [])) if (g && g.connected) return g; } catch (e) {} return null; }
    return {
      poll(dt, api) {
        const g = get();
        if (!g) { if (st.active) this.release(); return; }
        const b = i => !!(g.buttons[i] && g.buttons[i].pressed);
        const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
        if (!st.active) { st.active = true; hooks.pad && hooks.pad(); }
        const now = {};
        for (const i in map) now[map[i]] = b(+i);
        if (cursorMode) {
          let mx = Math.abs(ax) > 0.18 ? ax : 0, my = Math.abs(ay) > 0.18 ? ay : 0;
          if (b(14)) mx = -1; if (b(15)) mx = 1; if (b(12)) my = -1; if (b(13)) my = 1;
          const sp = Math.max(api.w, api.h) * 0.75;
          if (mx || my) {
            st.cx = Math.max(0, Math.min(api.w, st.cx + mx * sp * dt)); st.cy = Math.max(0, Math.min(api.h, st.cy + my * sp * dt));
            st.idle = 0; api.ptrs.forEach(h => h.move && h.move({ x: st.cx, y: st.cy }, fake));
          } else st.idle += dt;
          const a = b(0);
          if (a && !st.aDown) api.ptrs.forEach(h => h.down && h.down({ x: st.cx, y: st.cy }, fake));
          if (!a && st.aDown) api.ptrs.forEach(h => h.up && h.up({ x: st.cx, y: st.cy }, fake));
          st.aDown = a;
        } else {
          now.ArrowLeft = b(14) || ax < -0.4; now.ArrowRight = b(15) || ax > 0.4;
          now.ArrowUp = b(12) || ay < -0.4; now.ArrowDown = b(13) || ay > 0.4;
        }
        for (const k in now) if (now[k] !== !!st.held[k]) { key(k, now[k]); st.held[k] = now[k]; }
      },
      draw(ctx, t) {
        if (!cursorMode || !st.active) return;
        ctx.save(); ctx.globalAlpha = st.idle > 4 ? 0.35 : 1;
        ctx.strokeStyle = "#000"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(st.cx, st.cy, 13, 0, 7); ctx.stroke();
        ctx.strokeStyle = st.aDown ? "#fde047" : "#fff"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(st.cx, st.cy, 13, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(st.cx - 20, st.cy); ctx.lineTo(st.cx - 7, st.cy); ctx.moveTo(st.cx + 7, st.cy); ctx.lineTo(st.cx + 20, st.cy);
        ctx.moveTo(st.cx, st.cy - 20); ctx.lineTo(st.cx, st.cy - 7); ctx.moveTo(st.cx, st.cy + 7); ctx.lineTo(st.cx, st.cy + 20); ctx.stroke();
        ctx.restore();
      },
      release() { for (const k in st.held) if (st.held[k]) key(k, false); st.held = {}; st.active = false; },
      get active() { return st.active; }
    };
  }

  function fit(canvas, game) {
    const stage = canvas.parentElement;
    const sw = stage.clientWidth, sh = stage.clientHeight;
    const s = Math.min(sw / game.w, sh / game.h);
    canvas.style.width = Math.floor(game.w * s) + "px";
    canvas.style.height = Math.floor(game.h * s) + "px";
  }

  // Pointer helper: unified down/move/up in logical coordinates.
  GG.pointer = function (canvas, api, h) {
    if (api.ptrs) api.ptrs.push(h);
    const down = e => { e.preventDefault(); h.down && h.down(api.local(e), e); };
    const move = e => { h.move && h.move(api.local(e), e); };
    const up = e => { h.up && h.up(api.local(e), e); };
    canvas.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  };
})();
