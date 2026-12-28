// Quiet music made up as it plays: slow notes from one scale per region, over a bed of wind.
const MOODS = { village: [196, [0, 4, 7, 9, 12, 16], 2.6], meadow: [174.6, [0, 2, 4, 7, 9, 14], 3], briar: [164.8, [0, 3, 5, 7, 10, 15], 3], wood: [146.8, [0, 2, 3, 7, 10, 14], 3.6], cairn: [130.8, [0, 3, 5, 6, 10, 12], 3.8], throne: [110, [0, 1, 5, 7, 8, 12], 2.2], foyer: [174.6, [0, 3, 7, 10, 12, 15], 3.2], library: [138.6, [0, 2, 3, 7, 8, 12], 3.4], unwritten: [103.8, [0, 1, 4, 6, 7, 11], 1.4], tide: [110, [0, 1, 3, 7, 8, 12], 0.8] };
export class Music {
  constructor(off) { this.off = off; this.now = 'village'; }
  start(ac) {
    if (this.ac) return; this.ac = ac;
    this.out = ac.createGain(); this.out.gain.value = this.off ? 0 : 1; this.out.connect(ac.destination);
    const echo = ac.createDelay(2), back = ac.createGain(), soft = ac.createBiquadFilter(); echo.delayTime.value = 0.62; back.gain.value = 0.45; soft.type = 'lowpass'; soft.frequency.value = 1400;
    this.bus = ac.createGain(); this.bus.connect(this.out); this.bus.connect(echo); echo.connect(soft).connect(back).connect(echo); back.connect(this.out);
    const buf = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = buf.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = v * Math.min(1, i / 9000, (d.length - i) / 9000); }
    const wind = ac.createBufferSource(), g = ac.createGain(), sway = ac.createOscillator(), amt = ac.createGain(); wind.buffer = buf; wind.loop = true; g.gain.value = 0.09; sway.frequency.value = 0.07; amt.gain.value = 0.05; sway.connect(amt).connect(g.gain); wind.connect(g).connect(this.out); wind.start(); sway.start();
    this.play();
  }
  mood(m) { this.now = m; }
  toggle() { this.off = !this.off; if (this.out) this.out.gain.setTargetAtTime(this.off ? 0 : 1, this.ac.currentTime, 0.2); }
  note(f, at, len, v) { const { ac } = this, t = ac.currentTime + at; for (const [k, w] of [[1, 1], [2.001, 0.22]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = k === 1 ? 'triangle' : 'sine'; o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * w, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0004, t + len); o.connect(g).connect(this.bus); o.start(t); o.stop(t + len + 0.05); } }
  play() {
    const [root, scale, gap] = MOODS[this.now] || MOODS.village, n = f => root * 2 ** (f / 12), any = () => scale[Math.floor(Math.random() * scale.length)];
    if (!this.off && !document.hidden && this.ac.state === 'running') { if (Math.random() < 0.45) this.note(n(0) / 2, 0, 5, 0.05); const k = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < k; i++) this.note(n(any() + (Math.random() < 0.3 ? 12 : 0)), i * gap * 0.22, 3.2, 0.032); }
    setTimeout(() => this.play(), gap * (700 + Math.random() * 700));
  }
}
