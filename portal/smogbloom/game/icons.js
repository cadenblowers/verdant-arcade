/* Hand-drawn vector icons, so the game looks the same on every device (no emoji fonts).
 *   ICONS.draw(ctx, "acorn", x, y, size)       centred on x, y
 *   ICONS.text(ctx, "+5 {acorn}", x, y, ...)   text with icons inline; same arguments as GG.util.text
 *   ICONS.width(ctx, s, size, weight)          measured width of such a string */
(function () {
  const TAU = Math.PI * 2;
  const MIN_TEXT = 14; // logical px: stays above 11 real px at the smallest supported frame (800x450)
  const p = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
  const o = (c, col, x, y, rx, ry = rx, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
  const l = (c, col, w, pts) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = "round"; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  const arc = (c, col, w, x, y, r, a, b) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
  const leaf = (c, col, x, y, s, rot, vein = "#14532d") => { c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * 0.9, s, 0); c.quadraticCurveTo(0, s * 0.9, -s, 0); c.fill(); l(c, vein, s * 0.12, [[-s, 0], [s * 0.6, 0]]); c.restore(); };
  const flower = (c, petal, mid, n, r, pr) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; o(c, petal, Math.cos(a) * r, Math.sin(a) * r, pr, pr * 0.72, a); } o(c, mid, 0, 0, r * 0.62); };
  const bolt = (c, col, x, y, s) => p(c, col, [[3, -13], [-8, 2], [-1, 2], [-4, 13], [8, -3], [1, -3]].map(([a, b]) => [x + a * s, y + b * s]));
  const heart = (c, col, s) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 11 * s); c.bezierCurveTo(-20 * s, -3 * s, -10 * s, -16 * s, 0, -6 * s); c.bezierCurveTo(10 * s, -16 * s, 20 * s, -3 * s, 0, 11 * s); c.fill(); };
  const seed = (c, a, b) => { c.fillStyle = a; c.beginPath(); c.moveTo(-13, 7); c.quadraticCurveTo(0, -20, 13, 7); c.quadraticCurveTo(0, -5, -13, 7); c.fill(); l(c, b, 2, [[-8, 0], [0, -8], [8, 0]]); };
  const shoot = (c, x, y, s, col) => p(c, col, [[x - 4 * s, y], [x - 1 * s, y - 15 * s], [x + 4 * s, y]]);
  const D = {
    thorn(c) { l(c, "#15803d", 5, [[-11, 11], [6, -6]]); p(c, "#a3e635", [[13, -13], [0, -7], [7, 0]]); p(c, "#a3e635", [[-7, 1], [-9, -9], [-1, -4]]); p(c, "#a3e635", [[-1, 7], [9, 9], [4, 1]]); },
    orbit(c) { arc(c, "rgba(187,247,208,.55)", 2, 0, 0, 10, 0, TAU); leaf(c, "#4ade80", 0, -10, 7, 0.2); leaf(c, "#22c55e", 9, 6, 7, 2.3); leaf(c, "#86efac", -9, 6, 7, -2); },
    aura(c) { flower(c, "#fef9c3", "#f59e0b", 8, 8.5, 5); },
    spike(c) { o(c, "#78350f", 0, 11, 13, 3.5); shoot(c, -7, 11, 0.9, "#65a30d"); shoot(c, 7, 11, 1, "#4d7c0f"); shoot(c, 0, 12, 1.6, "#a3e635"); },
    boom(c) { c.save(); c.rotate(-0.5); seed(c, "#d97706", "#fde68a"); c.restore(); },
    bolt(c) { o(c, "rgba(253,224,71,.25)", 0, 0, 14); bolt(c, "#fde047", 0, 0, 1); },
    bramble(c) { arc(c, "#166534", 4, 0, 0, 10, 0.4, 5.6); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; p(c, "#f43f5e", [[Math.cos(a) * 15, Math.sin(a) * 15], [Math.cos(a + 0.3) * 9, Math.sin(a + 0.3) * 9], [Math.cos(a - 0.3) * 9, Math.sin(a - 0.3) * 9]]); } o(c, "#fb7185", 0, 0, 5); },
    gale(c) { [[-10, 13], [-4, 10], [2, 7], [8, 4]].forEach(([y, w], i) => { c.strokeStyle = ["#a7f3d0", "#6ee7b7", "#34d399", "#10b981"][i]; c.lineWidth = 3.4; c.beginPath(); c.ellipse(i * 1.2 - 2, y, w, 3.2, 0, 0.3, 5.9); c.stroke(); }); },
    sacred(c) { flower(c, "#facc15", "#78350f", 11, 9.5, 5); o(c, "#a16207", 0, 0, 3); },
    quake(c) { p(c, "#78716c", [[-14, 12], [-4, -9], [2, 1], [6, -4], [14, 12]]); p(c, "#e7e5e4", [[-4, -9], [-7, -2], [-3, -4], [-1, -3]]); l(c, "#a3e635", 2.4, [[-1, 12], [2, 6], [-1, 2], [2, -2]]); },
    twin(c) { c.save(); c.translate(-3, -4); c.scale(0.75, 0.75); seed(c, "#fde68a", "#fff"); c.restore(); c.save(); c.translate(3, 5); c.rotate(Math.PI); c.scale(0.75, 0.75); seed(c, "#fcd34d", "#fff"); c.restore(); },
    storm(c) { o(c, "#94a3b8", -6, -5, 7); o(c, "#cbd5e1", 3, -7, 8); o(c, "#94a3b8", 9, -3, 5.5); c.fillStyle = "#94a3b8"; c.fillRect(-9, -5, 20, 6); bolt(c, "#fde047", -4, 7, 0.6); bolt(c, "#fde047", 6, 7, 0.6); },
    might(c) { o(c, "#92400e", 0, 0, 13); o(c, "#d97706", 0, 0, 10.5); arc(c, "#92400e", 1.6, 0, 0, 7, 0, TAU); arc(c, "#92400e", 1.6, 0, 0, 3.4, 0, TAU); l(c, "#92400e", 1.6, [[7, 3], [11, 6]]); },
    sap(c) { c.fillStyle = "#38bdf8"; c.beginPath(); c.moveTo(0, -14); c.bezierCurveTo(4, -6, 10, -1, 10, 5); c.arc(0, 4, 10, 0.1, Math.PI - 0.1); c.bezierCurveTo(-10, -1, -4, -6, 0, -14); c.fill(); arc(c, "#e0f2fe", 2.4, 0, 4, 6, 1.9, 2.9); },
    bloom(c) { flower(c, "#f9a8d4", "#fde047", 5, 7.5, 6.6); },
    swift(c) { l(c, "#e0f2fe", 3, [[-13, -4], [5, -4]]); arc(c, "#e0f2fe", 3, 5, -8, 4, -2.6, Math.PI / 2); l(c, "#7dd3fc", 3, [[-9, 2], [9, 2]]); arc(c, "#7dd3fc", 3, 9, 6, 4, -Math.PI / 2, 2.4); l(c, "#bae6fd", 3, [[-13, 8], [0, 8]]); },
    bark(c) { c.fillStyle = "#92400e"; c.beginPath(); c.moveTo(0, -14); c.lineTo(12, -9); c.quadraticCurveTo(12, 8, 0, 14); c.quadraticCurveTo(-12, 8, -12, -9); c.closePath(); c.fill(); l(c, "#d6a26b", 2, [[-5, -7], [-5, 5]]); l(c, "#d6a26b", 2, [[0, -9], [0, 9]]); l(c, "#d6a26b", 2, [[5, -7], [5, 5]]); },
    moss(c) { c.lineCap = "butt"; c.strokeStyle = "#dc2626"; c.lineWidth = 7; c.beginPath(); c.moveTo(-8, 5); c.lineTo(-8, -2); c.arc(0, -2, 8, Math.PI, 0); c.lineTo(8, 5); c.stroke(); c.fillStyle = "#e5e7eb"; c.fillRect(-11.5, 5, 7, 6); c.fillRect(4.5, 5, 7, 6); },
    clover(c) { l(c, "#15803d", 3, [[0, 0], [4, 14]]); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y]) => o(c, "#22c55e", x * 5.5, y * 5.5 - 2, 5.8)); o(c, "#86efac", 0, -2, 2.4); },
    regrow(c) { heart(c, "#22c55e", 1.05); l(c, "#fff", 3, [[0, -6], [0, 5]]); l(c, "#fff", 3, [[-5.5, -0.5], [5.5, -0.5]]); },
    heart(c) { heart(c, "#ef4444", 1.05); o(c, "rgba(255,255,255,.55)", -5, -5, 2.6, 1.7, -0.6); },
    growth(c) { c.fillStyle = "#4ade80"; [[-11, 5, 7], [-3, -1, 13], [5, -9, 21]].forEach(([x, y, h]) => c.fillRect(x, y, 6, h)); },
    acorn(c) { c.fillStyle = "#d97706"; c.beginPath(); c.moveTo(-8.5, -2); c.quadraticCurveTo(-8, 9, 0, 14); c.quadraticCurveTo(8, 9, 8.5, -2); c.fill(); c.fillStyle = "#78350f"; c.beginPath(); c.moveTo(-11, -1); c.quadraticCurveTo(-10, -10, 0, -10); c.quadraticCurveTo(10, -10, 11, -1); c.closePath(); c.fill(); l(c, "#78350f", 3, [[0, -9], [2, -14]]); o(c, "rgba(255,255,255,.45)", -3.5, 4, 1.5, 3.4, 0.15); },
    reroll(c) { arc(c, "#e8f1ea", 3.4, 0, 0, 9, -0.4, 2.3); arc(c, "#e8f1ea", 3.4, 0, 0, 9, 2.75, 5.45); p(c, "#e8f1ea", [[13, -9], [13, 1], [4, -3]]); p(c, "#e8f1ea", [[-13, 9], [-13, -1], [-4, 3]]); },
    sprout(c) { l(c, "#15803d", 3, [[0, 13], [0, -2]]); leaf(c, "#4ade80", -7, -4, 8, 0.6); leaf(c, "#86efac", 7, -6, 8, -0.6 + Math.PI); },
    berry(c) { o(c, "#6366f1", -5, 4, 7.5); o(c, "#4f46e5", 6, 5, 7); o(c, "#818cf8", 0, -5, 7.5); o(c, "rgba(255,255,255,.6)", -2, -8, 2); leaf(c, "#4ade80", 6, -12, 5.5, -0.5); },
    bomb(c) { o(c, "#1f2937", -1, 3, 10.5); o(c, "rgba(255,255,255,.35)", -5, -1, 3, 2, -0.7); l(c, "#d6a26b", 2.6, [[6, -5], [10, -10]]); o(c, "#fb923c", 11, -12, 4); o(c, "#fef08a", 11, -12, 2); },
    foe(c) { o(c, "#8b84a0", 0, 1, 12, 11); o(c, "#a8a2b8", -7, -9, 4.5); o(c, "#a8a2b8", 6, -10, 3.8); o(c, "#fff", -4.4, 0, 3, 3.8); o(c, "#fff", 4.4, 0, 3, 3.8); o(c, "#1c1917", -3.8, 1, 1.5); o(c, "#1c1917", 3.8, 1, 1.5); },
    sound(c) { p(c, "#e8f1ea", [[-13, -5], [-7, -5], [0, -11], [0, 11], [-7, 5], [-13, 5]]); arc(c, "#e8f1ea", 2.6, 1, 0, 6, -0.8, 0.8); arc(c, "#e8f1ea", 2.6, 1, 0, 11, -0.8, 0.8); },
    mute(c) { p(c, "#9ca3af", [[-13, -5], [-7, -5], [0, -11], [0, 11], [-7, 5], [-13, 5]]); l(c, "#f87171", 3, [[5, -5], [13, 5]]); l(c, "#f87171", 3, [[13, -5], [5, 5]]); },
    lock(c) { arc(c, "#e5e7eb", 3.4, 0, -3, 6.5, Math.PI, 0); c.fillStyle = "#fbbf24"; c.beginPath(); c.roundRect(-10, -3, 20, 15, 3); c.fill(); o(c, "#78350f", 0, 4, 2.6); },
    play(c) { p(c, "#052e16", [[-8, -11], [12, 0], [-8, 11]]); },
    warn(c) { p(c, "#fbbf24", [[0, -13], [14, 11], [-14, 11]]); l(c, "#451a03", 3, [[0, -4], [0, 3]]); o(c, "#451a03", 0, 7.5, 1.8); },
    chest(c) { c.fillStyle = "#92400e"; c.beginPath(); c.roundRect(-13, -9, 26, 20, 4); c.fill(); c.fillStyle = "#fbbf24"; c.fillRect(-13, -2, 26, 3.5); c.fillRect(-3, -9, 6, 20); o(c, "#78350f", 0, 1, 1.8); }
  };
  function draw(ctx, name, x, y, size) {
    const S = 96, c = GG.cache("sb-ic-" + name, S, S, g => { g.translate(S / 2, S / 2); g.scale(S / 32, S / 32); D[name](g); });
    ctx.drawImage(c, x - size / 2, y - size / 2, size, size);
  }
  const font = (size, weight) => `${weight} ${size}px "Space Grotesk", system-ui, sans-serif`;
  const split = s => String(s).split(/\{(\w+)\}/); // odd entries are icon names
  function measure(ctx, parts, size) { return parts.reduce((w, t, i) => w + (i % 2 ? size * 1.25 : ctx.measureText(t).width), 0); }
  function width(ctx, s, size, weight = 700) { size = Math.max(size, MIN_TEXT); ctx.font = font(size, weight); return measure(ctx, split(s), size); }
  function text(ctx, s, x, y, size = 16, color = "#e8f1ea", align = "left", weight = 700) {
    size = Math.max(size, MIN_TEXT);
    ctx.font = font(size, weight); ctx.fillStyle = color; ctx.textBaseline = "middle";
    const parts = split(s);
    if (parts.length === 1) { ctx.textAlign = align; ctx.fillText(s, x, y); return; }
    ctx.textAlign = "left";
    const w = measure(ctx, parts, size); let cx = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    parts.forEach((t, i) => { if (i % 2) { draw(ctx, t, cx + size * 0.62, y - size * 0.04, size * 1.2); cx += size * 1.25; } else { ctx.fillText(t, cx, y); cx += ctx.measureText(t).width; } });
  }
  window.ICONS = { draw, text, width, names: Object.keys(D), MIN_TEXT };
})();
