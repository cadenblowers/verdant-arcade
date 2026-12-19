/* Shared sound for every game: synthesized sound effects plus gentle generative music.
 * No audio files: everything is made with the Web Audio API, so it costs nothing to host.
 *   GG.sfx("coin")                 play a named effect (optionally GG.sfx("hit", {pitch: 1.2}))
 *   GG.audio.music("calm")         start a music mood (calm | action | mystic | drive | puzzle | menu)
 *   GG.audio.stop()                stop music
 *   GG.audio.engine(on, rpm01)     rumbling engine loop for driving games
 * Players control it with the 🔊 button in the game bar (all on → music off → muted). */
(function () {
  let ac = null, master, sfxG, musG, verb, noiseBuf;
  const KEY = "va_audio";
  const pref = (() => { try { return Object.assign({ sfx: 1, music: 1 }, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { return { sfx: 1, music: 1 }; } })();
  const savePref = () => { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch (e) {} };
  function ctx() {
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
      master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 6; comp.connect(master);
      sfxG = ac.createGain(); sfxG.gain.value = pref.sfx ? 0.9 : 0; sfxG.connect(comp);
      musG = ac.createGain(); musG.gain.value = pref.music ? 0.32 : 0; musG.connect(comp);
      // simple reverb (feedback delay network) for the music
      verb = ac.createGain(); verb.gain.value = 0.35;
      const d1 = ac.createDelay(1), d2 = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter();
      d1.delayTime.value = 0.23; d2.delayTime.value = 0.37; fb.gain.value = 0.42; lp.type = "lowpass"; lp.frequency.value = 2200;
      verb.connect(d1); d1.connect(d2); d2.connect(lp); lp.connect(fb); fb.connect(d1); lp.connect(musG);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }
  // unlock on the first user gesture (browsers block sound until then)
  ["pointerdown", "keydown", "touchstart"].forEach(ev => window.addEventListener(ev, () => { ctx(); if (pendingMood) { const m = pendingMood; pendingMood = null; music(m); } }, { passive: true }));

  function tone(f, d, o = {}) {
    const a = ctx(); if (!a || !pref.sfx) return;
    const t = a.currentTime + (o.delay || 0), osc = a.createOscillator(), g = a.createGain();
    osc.type = o.type || "sine"; osc.frequency.setValueAtTime(f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.v || 0.12, t + Math.min(0.01, d / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(g); g.connect(o.out || sfxG); osc.start(t); osc.stop(t + d + 0.05);
  }
  function noise(d, o = {}) {
    const a = ctx(); if (!a || !pref.sfx) return;
    const t = a.currentTime + (o.delay || 0), src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = noiseBuf; f.type = o.filter || "lowpass"; f.frequency.setValueAtTime(o.f || 1200, t); if (o.fTo) f.frequency.exponentialRampToValueAtTime(o.fTo, t + d);
    g.gain.setValueAtTime(o.v || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(f); f.connect(g); g.connect(sfxG); src.start(t); src.stop(t + d + 0.05);
  }
  const last = {};
  const SFX = {
    click: () => tone(660, 0.06, { type: "triangle", v: 0.08 }),
    coin: p => { tone(988 * p, 0.08, { type: "square", v: 0.05 }); tone(1318 * p, 0.14, { type: "square", v: 0.05, delay: 0.06 }); },
    pickup: p => tone(700 * p, 0.12, { type: "triangle", v: 0.09, to: 1400 * p }),
    gem: p => tone((900 + Math.random() * 300) * p, 0.06, { type: "triangle", v: 0.05 }),
    hit: p => { noise(0.08, { f: 1800 * p, v: 0.12 }); tone(160 * p, 0.07, { type: "square", v: 0.04, to: 80 }); },
    slash: p => noise(0.12, { filter: "bandpass", f: 2600 * p, fTo: 900, v: 0.18 }),
    shoot: p => tone(880 * p, 0.07, { type: "triangle", v: 0.05, to: 440 * p }),
    arrow: p => noise(0.07, { filter: "highpass", f: 3000 * p, v: 0.08 }),
    magic: p => { tone(1200 * p, 0.18, { type: "sine", v: 0.06, to: 600 * p }); tone(1800 * p, 0.12, { type: "sine", v: 0.03, delay: 0.03 }); },
    zap: p => { tone(1400 * p, 0.09, { type: "sawtooth", v: 0.04, to: 200 }); noise(0.06, { filter: "highpass", f: 4000, v: 0.06 }); },
    boom: p => { noise(0.45, { f: 900 * p, fTo: 60, v: 0.35 }); tone(90 * p, 0.35, { type: "sine", v: 0.2, to: 35 }); },
    hurt: p => { tone(240 * p, 0.2, { type: "sawtooth", v: 0.07, to: 90 }); noise(0.1, { f: 900, v: 0.08 }); },
    pop: p => tone(500 * p, 0.09, { type: "sine", v: 0.1, to: 1100 * p }),
    merge: p => { tone(392 * p, 0.12, { type: "triangle", v: 0.08 }); tone(587 * p, 0.18, { type: "triangle", v: 0.07, delay: 0.05 }); },
    level: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, { type: "triangle", v: 0.08, delay: i * 0.07 })),
    win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.35, { type: "triangle", v: 0.08, delay: i * 0.09 })),
    lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, { type: "triangle", v: 0.08, delay: i * 0.14 })),
    build: () => { noise(0.15, { f: 700, v: 0.15 }); tone(220, 0.15, { type: "square", v: 0.05, delay: 0.05 }); },
    card: () => noise(0.09, { filter: "bandpass", f: 3200, fTo: 1500, v: 0.12 }),
    splash: p => noise(0.3, { filter: "bandpass", f: 1400 * p, fTo: 500, v: 0.18 }),
    crash: () => { noise(0.6, { f: 2500, fTo: 100, v: 0.35 }); tone(120, 0.5, { type: "square", v: 0.06, to: 40 }); },
    star: (p) => tone(1046 * p, 0.25, { type: "triangle", v: 0.08, to: 1568 * p }),
    roar: () => { tone(80, 1, { type: "sawtooth", v: 0.1, to: 40 }); noise(0.8, { f: 500, fTo: 100, v: 0.15 }); }
  };
  GG.sfx = function (name, o = {}) {
    if (!pref.sfx || !SFX[name]) return;
    const now = performance.now(), gap = o.gap != null ? o.gap : 45;
    if (last[name] && now - last[name] < gap) return; last[name] = now;
    try { SFX[name](o.pitch || 1); } catch (e) {}
  };

  /* ---------- generative music ---------- */
  const MOODS = {
    calm:   { bpm: 76, root: 57, prog: [[0, 4, 7, 11], [5, 9, 12, 16], [-3, 0, 4, 7], [2, 5, 9, 12]], scale: [0, 2, 4, 7, 9], lead: "triangle", drums: 0 },
    menu:   { bpm: 70, root: 55, prog: [[0, 4, 7, 14], [-3, 0, 4, 9], [5, 9, 12, 16], [7, 11, 14, 17]], scale: [0, 2, 4, 7, 9], lead: "sine", drums: 0 },
    action: { bpm: 112, root: 50, prog: [[0, 3, 7, 10], [-4, 0, 3, 7], [-2, 2, 5, 9], [-5, -2, 2, 5]], scale: [0, 3, 5, 7, 10], lead: "square", drums: 2 },
    mystic: { bpm: 84, root: 52, prog: [[0, 3, 7, 10], [1, 5, 8, 12], [-2, 2, 5, 9], [0, 3, 7, 12]], scale: [0, 1, 3, 7, 8], lead: "sine", drums: 1 },
    drive:  { bpm: 118, root: 52, prog: [[0, 4, 7, 11], [-3, 0, 4, 9], [5, 9, 12, 16], [7, 11, 14, 19]], scale: [0, 2, 4, 7, 9], lead: "square", drums: 2 },
    puzzle: { bpm: 92, root: 60, prog: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], scale: [0, 2, 4, 7, 9, 11], lead: "triangle", drums: 1 }
  };
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  let timer = null, mood = null, beat = 0, nextT = 0, pendingMood = null;
  function note(m, t, d, type, v, toVerb = true) {
    const osc = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
    osc.type = type; osc.frequency.value = mtof(m); f.type = "lowpass"; f.frequency.value = type === "square" ? 1400 : 2600;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.04, d * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(f); f.connect(g); g.connect(musG); if (toVerb) g.connect(verb); osc.start(t); osc.stop(t + d + 0.05);
  }
  function drum(kind, t) {
    if (kind === "k") { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g); g.connect(musG); o.start(t); o.stop(t + 0.2); }
    else { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = "highpass"; f.frequency.value = kind === "h" ? 7000 : 1800; g.gain.setValueAtTime(kind === "h" ? 0.08 : 0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + (kind === "h" ? 0.04 : 0.12)); s.connect(f); f.connect(g); g.connect(musG); s.start(t); s.stop(t + 0.15); }
  }
  function schedule() {
    if (!ac || !mood) return;
    const M = MOODS[mood], sp = 60 / M.bpm / 2; // eighth notes
    while (nextT < ac.currentTime + 0.25) {
      const bar = Math.floor(beat / 8), step = beat % 8, ch = M.prog[bar % M.prog.length], t = nextT;
      if (step === 0) { ch.forEach(n => note(M.root + n, t, sp * 8.2, "sine", 0.05)); note(M.root - 12 + ch[0], t, sp * 7, "triangle", 0.09, false); }
      if (M.drums >= 1 && step === 4) note(M.root - 12 + ch[0], t, sp * 3, "triangle", 0.07, false);
      // sparse melody from the scale, seeded by bar so it repeats musically
      const r = Math.sin(bar * 12.9898 + step * 78.233) * 43758.5453 % 1, rr = Math.abs(r);
      if ((step % 2 === 0 && rr < 0.55) || (M.drums === 2 && rr < 0.3)) { const deg = M.scale[Math.floor(rr * 97) % M.scale.length]; note(M.root + 12 + deg + (rr > 0.8 ? 12 : 0), t, sp * (rr < 0.2 ? 3 : 1.6), M.lead, M.lead === "square" ? 0.025 : 0.045); }
      if (M.drums === 2) { if (step === 0 || step === 4) drum("k", t); if (step === 2 || step === 6) drum("s", t); drum("h", t); }
      else if (M.drums === 1 && step === 0) drum("k", t);
      beat++; nextT += sp;
    }
  }
  function music(m) {
    if (!m) return stop();
    if (!ac || ac.state !== "running") { pendingMood = m; ctx(); if (!ac || ac.state !== "running") return; }
    if (mood === m && timer) return;
    stop(true); mood = m; beat = 0; nextT = ac.currentTime + 0.1;
    musG.gain.cancelScheduledValues(ac.currentTime); musG.gain.setValueAtTime(0, ac.currentTime); musG.gain.linearRampToValueAtTime(pref.music ? 0.32 : 0, ac.currentTime + 1.5);
    timer = setInterval(schedule, 90); schedule();
  }
  function stop(quick) { if (timer) clearInterval(timer); timer = null; mood = null; pendingMood = null; engine(false); }

  /* ---------- engine loop (driving) ---------- */
  let eng = null;
  function engine(on, rpm = 0) {
    if (!on) { if (eng) { try { eng.g.gain.setTargetAtTime(0, ac.currentTime, 0.05); const e = eng; setTimeout(() => { try { e.o1.stop(); e.o2.stop(); } catch (er) {} }, 300); } catch (e) {} eng = null; } return; }
    const a = ctx(); if (!a || !pref.sfx) return;
    if (!eng) { const o1 = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(); o1.type = "sawtooth"; o2.type = "square"; f.type = "lowpass"; f.frequency.value = 500; g.gain.value = 0; o1.connect(f); o2.connect(f); f.connect(g); g.connect(sfxG); o1.start(); o2.start(); eng = { o1, o2, f, g }; }
    const hz = 38 + rpm * 70; eng.o1.frequency.setTargetAtTime(hz, a.currentTime, 0.05); eng.o2.frequency.setTargetAtTime(hz * 0.5, a.currentTime, 0.05); eng.f.frequency.setTargetAtTime(300 + rpm * 900, a.currentTime, 0.05); eng.g.gain.setTargetAtTime(0.035 + rpm * 0.04, a.currentTime, 0.05);
  }

  function apply() { if (!ac) return; sfxG.gain.setTargetAtTime(pref.sfx ? 0.9 : 0, ac.currentTime, 0.05); musG.gain.setTargetAtTime(pref.music ? 0.32 : 0, ac.currentTime, 0.1); if (!pref.sfx) engine(false); }
  GG.audio = {
    ctx, tone, noise, music, stop, engine,
    get pref() { return pref; },
    // cycle: everything on → music off → all off → everything on
    cycle() { if (pref.sfx && pref.music) pref.music = 0; else if (pref.sfx) pref.sfx = 0; else { pref.sfx = 1; pref.music = 1; } savePref(); apply(); return GG.audio.label(); },
    label() { return pref.sfx && pref.music ? "🔊" : pref.sfx ? "🔉" : "🔇"; },
    title() { return pref.sfx && pref.music ? "Sound & music on" : pref.sfx ? "Music off" : "Muted"; }
  };
})();
