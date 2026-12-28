/* Smogbloom — a survivors-style roguelite. The CrazyGames edition of Verdant Arcade's Overgrowth.
 * You are a forest spirit holding back the smog. Weapons fire on their own; you move,
 * collect seeds to level up, pick upgrades, evolve weapons and survive 12 minutes
 * (three bosses). Acorns earned in a run buy permanent upgrades and new spirits.
 * Fills the whole screen in any orientation. */
(function () {
  const U = Object.assign({}, GG.util, { text: ICONS.text }), TAU = Math.PI * 2;
  const SAVE = "smogbloom", RUN_END = 720;
  const defaults = () => ({ acorns: 0, up: {}, chars: { fern: 1 }, char: "fern", best: { time: 0, kills: 0, level: 0, wins: 0 }, sound: 1, runs: 0 });
  const load = () => { try { const d = defaults(), s = JSON.parse(PORTAL.get(SAVE) || "{}"); return Object.assign(d, s, { best: Object.assign(d.best, s.best || {}), up: s.up || {}, chars: Object.assign(d.chars, s.chars || {}) }); } catch (e) { return defaults(); } };
  const store = s => { PORTAL.set(SAVE, JSON.stringify(s)); };
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  /* ---------------- content ---------------- */
  const WEAPONS = {
    thorn: { name: "Thorn Shot", icon: "thorn", pair: "sap", evo: "bramble", desc: ["Fires thorns at the nearest enemies", "+1 thorn", "+5 damage", "+1 thorn, pierces 1 more", "+1 thorn, +5 damage"] },
    orbit: { name: "Leaf Orbit", icon: "orbit", pair: "swift", evo: "gale", desc: ["Razor leaves circle you", "+1 leaf", "+6 damage, bigger circle", "+1 leaf, spins longer", "+1 leaf, never stops"] },
    aura: { name: "Pollen Aura", icon: "aura", pair: "regrow", evo: "sacred", desc: ["A pollen cloud hurts and slows nearby foes", "+20% size", "+3 damage", "+20% size, stronger slow", "+4 damage, faster ticks"] },
    spike: { name: "Root Spike", icon: "spike", pair: "might", evo: "quake", desc: ["Roots burst up under enemies", "+1 root", "+10 damage", "+1 root, bigger burst", "+1 root, +10 damage"] },
    boom: { name: "Seed Boomerang", icon: "boom", pair: "bloom", evo: "twin", desc: ["A spinning seed that flies out and back", "+5 damage", "+1 boomerang", "Flies farther, +5 damage", "+1 boomerang"] },
    bolt: { name: "Firefly Bolt", icon: "bolt", pair: "clover", evo: "storm", desc: ["Lightning that chains between enemies", "+1 chain", "+8 damage", "+1 strike", "+2 chains, faster"] },
    // evolved forms (max level 1)
    bramble: { name: "Bramble Storm", icon: "bramble", evolved: true, desc: ["EVOLVED · a nonstop hail of piercing thorns"] },
    gale: { name: "Gale Ring", icon: "gale", evolved: true, desc: ["EVOLVED · six leaves that never stop and blast foes back"] },
    sacred: { name: "Sacred Bloom", icon: "sacred", evolved: true, desc: ["EVOLVED · a huge healing bloom; kills inside heal you"] },
    quake: { name: "Earthshaker", icon: "quake", evolved: true, desc: ["EVOLVED · giant root bursts plus shockwaves"] },
    twin: { name: "Twin Moons", icon: "twin", evolved: true, desc: ["EVOLVED · two huge seeds sweep the field"] },
    storm: { name: "Storm Choir", icon: "storm", evolved: true, desc: ["EVOLVED · lightning storms that chain 6 times"] }
  };
  const PASSIVES = {
    might: { name: "Heartwood", icon: "might", desc: "+12% damage", f: (s, l) => s.might += 0.12 * l },
    sap: { name: "Sap Flow", icon: "sap", desc: "Weapons fire 8% faster", f: (s, l) => s.cd *= Math.pow(0.92, l) },
    bloom: { name: "Full Bloom", icon: "bloom", desc: "+12% weapon size", f: (s, l) => s.area += 0.12 * l },
    swift: { name: "Tailwind", icon: "swift", desc: "+10% move speed", f: (s, l) => s.speed += 0.1 * l },
    bark: { name: "Barkskin", icon: "bark", desc: "+1 armor, +15 max health", f: (s, l) => { s.armor += l; s.maxHp += 15 * l; } },
    moss: { name: "Magnet Moss", icon: "moss", desc: "+30% pickup range", f: (s, l) => s.magnet += 0.3 * l },
    clover: { name: "Four-Leaf", icon: "clover", desc: "+8% luck (crits, better drops)", f: (s, l) => s.luck += 0.08 * l },
    regrow: { name: "Regrowth", icon: "regrow", desc: "Heal 0.4 health per second", f: (s, l) => s.regen += 0.4 * l }
  };
  const CHARS = {
    fern: { name: "Fern", weapon: "thorn", cost: 0, color: "#4ade80", leaf: "#22c55e", desc: "Balanced. Starts with Thorn Shot.", mod: s => {} },
    moss: { name: "Mossback", weapon: "orbit", cost: 150, color: "#84cc16", leaf: "#4d7c0f", desc: "Tough and slow. +40 health, +1 armor, −10% speed. Starts with Leaf Orbit.", mod: s => { s.maxHp += 40; s.armor += 1; s.speed -= 0.1; } },
    volt: { name: "Volt", weapon: "bolt", cost: 300, color: "#fde047", leaf: "#eab308", desc: "Fast but fragile. +15% speed, −20 health, +10% luck. Starts with Firefly Bolt.", mod: s => { s.speed += 0.15; s.maxHp -= 20; s.luck += 0.1; } },
    briar: { name: "Briar", weapon: "spike", cost: 500, color: "#f472b6", leaf: "#be185d", desc: "Hits hard. +15% damage, +10% size. Starts with Root Spike.", mod: s => { s.might += 0.15; s.area += 0.1; } },
    sunny: { name: "Sunny", weapon: "aura", cost: 750, color: "#fb923c", leaf: "#c2410c", desc: "Lucky healer. +0.5 regen, +30% pickup range. Starts with Pollen Aura.", mod: s => { s.regen += 0.5; s.magnet += 0.3; } }
  };
  const SHOP = [
    ["might", "might", "Power", "+5% damage", 5, 60],
    ["vit", "heart", "Vitality", "+10 max health", 5, 50],
    ["armor", "bark", "Armor", "+1 armor", 3, 120],
    ["regen", "regrow", "Recovery", "+0.15 health/sec", 4, 80],
    ["speed", "swift", "Swiftness", "+4% move speed", 3, 70],
    ["magnet", "moss", "Magnet", "+12% pickup range", 3, 50],
    ["growth", "growth", "Growth", "+6% XP", 5, 70],
    ["greed", "acorn", "Greed", "+12% acorns", 5, 80],
    ["luck", "clover", "Luck", "+5% luck", 3, 90],
    ["reroll", "reroll", "Reroll", "+1 level-up reroll per run", 3, 150],
    ["revive", "sprout", "Revival", "Come back once per run", 1, 800]
  ];
  // enemy types: hp, speed, radius, contact damage, xp
  const ET = {
    blob: { hp: 8, sp: 46, r: 13, dmg: 6, xp: 1 },
    bat: { hp: 6, sp: 92, r: 11, dmg: 5, xp: 1 },
    slug: { hp: 34, sp: 32, r: 18, dmg: 9, xp: 3 },
    imp: { hp: 16, sp: 46, r: 12, dmg: 6, xp: 2, ranged: 1 },
    brute: { hp: 130, sp: 40, r: 24, dmg: 14, xp: 8 }
  };
  const POOLS = [[0, ["blob"]], [60, ["blob", "blob", "bat"]], [120, ["blob", "bat", "slug"]], [180, ["bat", "slug", "imp", "blob"]], [240, ["blob", "slug", "imp", "brute", "bat"]],
    [360, ["bat", "imp", "brute", "slug"]], [480, ["brute", "imp", "slug", "blob", "bat"]], [600, ["brute", "brute", "imp", "slug", "bat"]]];
  const BOSSES = [
    { at: 240, kind: "golem", name: "Smokestack Golem", hp: 2600, sp: 44, r: 42, dmg: 18 },
    { at: 480, kind: "dozer", name: "The Excavator", hp: 9000, sp: 52, r: 46, dmg: 24 },
    { at: 720, kind: "king", name: "The Smog King", hp: 18000, sp: 50, r: 56, dmg: 28, final: 1 }
  ];
  const need = l => Math.floor(5 + (l - 1) * 7 + Math.max(0, l - 15) * 6);

  /* ---------------- art ---------------- */
  function groundTile() {
    return GG.cache("og-ground", 256, 256, ctx => {
      const r = GG.seeded(5);
      ctx.fillStyle = "#2f6b34"; ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 60; i++) { ctx.fillStyle = r() < 0.5 ? "rgba(74,140,60,.35)" : "rgba(30,80,38,.35)"; ctx.beginPath(); ctx.ellipse(r() * 256, r() * 256, 10 + r() * 30, 6 + r() * 16, r() * 3, 0, 7); ctx.fill(); }
      for (let i = 0; i < 700; i++) { const x = r() * 256, y = r() * 256, h = 3 + r() * 5; ctx.strokeStyle = r() < 0.55 ? "rgba(160,220,120,.32)" : "rgba(18,60,28,.5)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 3, y - h); ctx.stroke(); }
      for (let i = 0; i < 14; i++) { ctx.fillStyle = ["#fef08a", "#fbcfe8", "#ffffff", "#c4b5fd"][i % 4]; const x = r() * 256, y = r() * 256; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + Math.cos(k * 1.26) * 2, y + Math.sin(k * 1.26) * 2, 1.4, 0, 7); ctx.fill(); } }
    });
  }
  function treeSprite(v) {
    return GG.cache("og-tree" + v, 90, 110, ctx => {
      GG.shadow(ctx, 45, 100, 28, 8, 0.35);
      ctx.fillStyle = "#4a3221"; ctx.fillRect(40, 66, 10, 34);
      const cols = v ? ["#14532d", "#166534", "#15803d"] : ["#1a4d2e", "#1f6b3a", "#2a8a47"];
      [[45, 58, 30], [30, 48, 22], [60, 46, 22], [45, 32, 24]].forEach(([x, y, r], i) => { ctx.fillStyle = cols[Math.min(2, i)]; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); });
      ctx.fillStyle = "rgba(190,242,100,.18)"; ctx.beginPath(); ctx.arc(38, 28, 12, 0, 7); ctx.fill();
    });
  }
  function rockSprite() {
    return GG.cache("og-rock", 50, 36, ctx => {
      GG.shadow(ctx, 25, 30, 20, 5, 0.3);
      ctx.fillStyle = "#57534e"; ctx.beginPath(); ctx.moveTo(6, 28); ctx.lineTo(12, 10); ctx.lineTo(26, 5); ctx.lineTo(42, 12); ctx.lineTo(45, 28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#78716c"; ctx.beginPath(); ctx.moveTo(12, 12); ctx.lineTo(26, 6); ctx.lineTo(34, 12); ctx.lineTo(18, 18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#4d7c0f"; ctx.beginPath(); ctx.ellipse(30, 9, 7, 3, 0.2, 0, 7); ctx.fill();
    });
  }
  const EDRAW = {
    blob(c, r) {
      const g = c.createRadialGradient(-r * 0.3, -r * 0.4, 1, 0, 0, r * 1.2); g.addColorStop(0, "#a8a2b8"); g.addColorStop(1, "#4b4458");
      c.fillStyle = g; c.beginPath(); c.moveTo(-r, r * 0.6); c.quadraticCurveTo(-r * 1.1, -r, 0, -r); c.quadraticCurveTo(r * 1.1, -r, r, r * 0.6); c.quadraticCurveTo(0, r * 0.9, -r, r * 0.6); c.fill();
      c.fillStyle = "rgba(200,195,215,.5)"; c.beginPath(); c.arc(-r * 0.6, -r * 0.9, r * 0.35, 0, 7); c.arc(r * 0.5, -r * 1.0, r * 0.28, 0, 7); c.fill();
      eyes(c, r, "#fca5a5");
    },
    bat(c, r) {
      c.fillStyle = "#cbd5e1"; c.beginPath(); c.moveTo(-r * 0.4, 0); c.lineTo(-r * 1.7, -r * 0.7); c.lineTo(-r * 1.3, r * 0.1); c.lineTo(-r * 1.6, r * 0.5); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(r * 0.4, 0); c.lineTo(r * 1.7, -r * 0.7); c.lineTo(r * 1.3, r * 0.1); c.lineTo(r * 1.6, r * 0.5); c.closePath(); c.fill();
      c.fillStyle = "#334155"; c.beginPath(); c.ellipse(0, 0, r * 0.75, r * 0.85, 0, 0, 7); c.fill();
      c.fillStyle = "#64748b"; c.fillRect(-r * 0.5, -r * 0.2, r, r * 0.22);
      eyes(c, r * 0.8, "#f87171");
    },
    slug(c, r) {
      const g = c.createLinearGradient(0, -r, 0, r); g.addColorStop(0, "#3f3f46"); g.addColorStop(1, "#09090b");
      c.fillStyle = g; c.beginPath(); c.ellipse(0, r * 0.2, r * 1.15, r * 0.7, 0, 0, 7); c.fill();
      const s = c.createLinearGradient(-r, 0, r, 0); ["#a855f7", "#38bdf8", "#4ade80", "#facc15"].forEach((col, i) => s.addColorStop(i / 3, col));
      c.globalAlpha = 0.35; c.fillStyle = s; c.beginPath(); c.ellipse(-r * 0.1, -r * 0.1, r * 0.7, r * 0.18, -0.1, 0, 7); c.fill(); c.globalAlpha = 1;
      c.strokeStyle = "#18181b"; c.lineWidth = 2; c.beginPath(); c.moveTo(-r * 0.35, -r * 0.3); c.lineTo(-r * 0.5, -r * 0.95); c.moveTo(r * 0.35, -r * 0.3); c.lineTo(r * 0.5, -r * 0.95); c.stroke();
      c.fillStyle = "#fde047"; c.beginPath(); c.arc(-r * 0.5, -r * 0.95, 3, 0, 7); c.arc(r * 0.5, -r * 0.95, 3, 0, 7); c.fill();
    },
    imp(c, r) {
      c.fillStyle = "#ea580c"; c.beginPath();
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, rr = i % 2 ? r * 0.7 : r * 1.15; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill();
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.7); g.addColorStop(0, "#fef9c3"); g.addColorStop(1, "#f97316"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 0.65, 0, 7); c.fill();
      eyes(c, r * 0.8, "#7c2d12");
    },
    brute(c, r) {
      c.fillStyle = "#7f1d1d"; U.rr(c, -r * 0.9, -r * 0.8, r * 1.8, r * 1.6, 6); c.fill();
      c.fillStyle = "#b91c1c"; U.rr(c, -r * 0.75, -r * 0.7, r * 1.5, r * 0.6, 4); c.fill();
      c.fillStyle = "#1c1917"; c.fillRect(-r * 0.9, r * 0.55, r * 1.8, r * 0.3);
      c.fillStyle = "#d4d4d8"; c.beginPath(); c.arc(r * 0.95, r * 0.1, r * 0.45, 0, 7); c.fill();
      c.fillStyle = "#71717a"; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.beginPath(); c.arc(r * 0.95 + Math.cos(a) * r * 0.45, r * 0.1 + Math.sin(a) * r * 0.45, 2.5, 0, 7); c.fill(); }
      c.fillStyle = "#fde047"; c.fillRect(-r * 0.45, -r * 0.45, r * 0.3, r * 0.15); c.fillRect(r * 0.1, -r * 0.45, r * 0.3, r * 0.15);
    }
  };
  function eyes(c, r, col) {
    c.fillStyle = "#fff"; c.beginPath(); c.ellipse(-r * 0.32, -r * 0.15, r * 0.2, r * 0.24, 0, 0, 7); c.ellipse(r * 0.32, -r * 0.15, r * 0.2, r * 0.24, 0, 0, 7); c.fill();
    c.fillStyle = col; c.beginPath(); c.arc(-r * 0.28, -r * 0.1, r * 0.11, 0, 7); c.arc(r * 0.28, -r * 0.1, r * 0.11, 0, 7); c.fill();
    c.strokeStyle = "#1c1917"; c.lineWidth = 2; c.beginPath(); c.moveTo(-r * 0.55, -r * 0.48); c.lineTo(-r * 0.12, -r * 0.32); c.moveTo(r * 0.55, -r * 0.48); c.lineTo(r * 0.12, -r * 0.32); c.stroke();
  }
  function enemySprite(type, white) {
    const r = ET[type].r, S = Math.ceil(r * 3.6 + 8);
    return GG.cache(`og-e-${type}${white ? "w" : ""}`, S, S, c => {
      c.translate(S / 2, S / 2); EDRAW[type](c, r);
      if (white) { c.globalCompositeOperation = "source-in"; c.fillStyle = "#fff"; c.fillRect(-S, -S, S * 2, S * 2); }
    });
  }
  function spirit(c, x, y, t, ch, moving, face, scale = 1) {
    const col = CHARS[ch] || CHARS.fern;
    c.save(); c.translate(x, y); c.scale(face * scale, scale);
    const bob = Math.sin(t * (moving ? 14 : 4)) * (moving ? 2.2 : 1.2);
    GG.shadow(c, 0, 13, 12, 4, 0.35);
    c.translate(0, bob);
    const g = c.createRadialGradient(-4, -6, 2, 0, 0, 16); g.addColorStop(0, "#fff"); g.addColorStop(0.25, col.color); g.addColorStop(1, col.leaf);
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 12, 13, 0, 0, 7); c.fill();
    c.fillStyle = col.leaf; c.save(); c.translate(2, -12); c.rotate(-0.5 + Math.sin(t * 3) * 0.15); c.beginPath(); c.ellipse(5, 0, 7, 3.4, 0, 0, 7); c.fill(); c.restore();
    c.strokeStyle = col.leaf; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -12); c.lineTo(2, -16); c.stroke();
    c.fillStyle = "#0f172a"; c.beginPath(); c.ellipse(3, -2, 2.2, 3, 0, 0, 7); c.ellipse(8, -2, 2, 2.8, 0, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(3.6, -3, 0.9, 0, 7); c.arc(8.4, -3, 0.8, 0, 7); c.fill();
    c.fillStyle = "rgba(244,114,182,.5)"; c.beginPath(); c.ellipse(1, 3, 2.4, 1.4, 0, 0, 7); c.ellipse(10, 3, 2, 1.2, 0, 0, 7); c.fill();
    c.restore();
  }
  function drawBoss(c, b, t) {
    const r = b.r, fl = b.flash > 0;
    c.save(); c.translate(b.x, b.y);
    GG.shadow(c, 0, r * 0.9, r * 0.9, r * 0.25, 0.4);
    if (b.kind === "golem") {
      c.translate(0, Math.sin(t * 3) * 2);
      c.fillStyle = fl ? "#fff" : "#57534e"; U.rr(c, -r * 0.8, -r * 0.6, r * 1.6, r * 1.4, 8); c.fill();
      if (!fl) { c.strokeStyle = "#44403c"; c.lineWidth = 2; for (let y = -0.4; y < 0.8; y += 0.3) { c.beginPath(); c.moveTo(-r * 0.8, y * r); c.lineTo(r * 0.8, y * r); c.stroke(); } }
      c.fillStyle = fl ? "#fff" : "#292524"; c.fillRect(-r * 0.25, -r * 1.3, r * 0.5, r * 0.75);
      c.fillStyle = "#f97316"; c.beginPath(); c.arc(-r * 0.3, -r * 0.1, 6, 0, 7); c.arc(r * 0.3, -r * 0.1, 6, 0, 7); c.fill();
      for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; c.fillStyle = `rgba(120,113,108,${0.6 * (1 - k)})`; c.beginPath(); c.arc(Math.sin(k * 6 + i) * 8, -r * 1.35 - k * 50, 10 + k * 18, 0, 7); c.fill(); }
    } else if (b.kind === "dozer") {
      if (b.wind > 0) c.translate((Math.random() - 0.5) * 4, 0);
      c.scale(b.face || 1, 1);
      c.fillStyle = "#1c1917"; U.rr(c, -r, r * 0.35, r * 2, r * 0.45, 10); c.fill();
      c.fillStyle = "#44403c"; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-r * 0.8 + i * r * 0.32, r * 0.57, r * 0.1, 0, 7); c.fill(); }
      c.fillStyle = fl ? "#fff" : "#eab308"; U.rr(c, -r * 0.8, -r * 0.4, r * 1.3, r * 0.8, 6); c.fill();
      c.fillStyle = fl ? "#fff" : "#ca8a04"; U.rr(c, -r * 0.6, -r * 0.95, r * 0.7, r * 0.6, 4); c.fill();
      c.fillStyle = "#7dd3fc"; c.fillRect(-r * 0.5, -r * 0.85, r * 0.5, r * 0.35);
      c.fillStyle = fl ? "#fff" : "#a16207"; c.beginPath(); c.moveTo(r * 0.5, -r * 0.5); c.lineTo(r * 1.15, -r * 0.3); c.lineTo(r * 1.2, r * 0.5); c.lineTo(r * 0.6, r * 0.4); c.closePath(); c.fill();
      c.fillStyle = "#d4d4d8"; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(r * 1.2, r * 0.5 - i * r * 0.2); c.lineTo(r * 1.35, r * 0.45 - i * r * 0.2); c.lineTo(r * 1.2, r * 0.4 - i * r * 0.2); c.fill(); }
    } else {
      const pul = 1 + Math.sin(t * 2) * 0.04;
      c.scale(pul, pul);
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * 0.3; c.fillStyle = fl ? "#fff" : i % 2 ? "#3b3346" : "#2a2433"; c.beginPath(); c.arc(Math.cos(a) * r * 0.65, Math.sin(a) * r * 0.5, r * 0.5, 0, 7); c.fill(); }
      c.fillStyle = fl ? "#fff" : "#1e1a24"; c.beginPath(); c.arc(0, 0, r * 0.75, 0, 7); c.fill();
      c.fillStyle = "#facc15"; c.beginPath(); c.moveTo(-r * 0.45, -r * 0.7); c.lineTo(-r * 0.45, -r * 1.05); c.lineTo(-r * 0.22, -r * 0.85); c.lineTo(0, -r * 1.15); c.lineTo(r * 0.22, -r * 0.85); c.lineTo(r * 0.45, -r * 1.05); c.lineTo(r * 0.45, -r * 0.7); c.closePath(); c.fill();
      GG.light(c, -r * 0.28, -r * 0.1, 26, "rgb(239,68,68)", 0.7); GG.light(c, r * 0.28, -r * 0.1, 26, "rgb(239,68,68)", 0.7);
      c.fillStyle = "#fecaca"; c.beginPath(); c.ellipse(-r * 0.28, -r * 0.1, 7, 4, 0.3, 0, 7); c.ellipse(r * 0.28, -r * 0.1, 7, 4, -0.3, 0, 7); c.fill();
    }
    c.restore();
  }
  function gemDraw(c, g, t) {
    const col = g.v >= 25 ? ["#f87171", "#fecaca"] : g.v >= 5 ? ["#60a5fa", "#dbeafe"] : ["#4ade80", "#dcfce7"];
    const s = g.v >= 25 ? 7 : g.v >= 5 ? 5.5 : 4.2, y = g.y + Math.sin(t * 4 + g.x) * 1.5;
    c.fillStyle = col[0]; c.beginPath(); c.moveTo(g.x, y - s * 1.3); c.lineTo(g.x + s, y); c.lineTo(g.x, y + s * 1.3); c.lineTo(g.x - s, y); c.closePath(); c.fill();
    c.fillStyle = col[1]; c.beginPath(); c.moveTo(g.x, y - s * 1.3); c.lineTo(g.x + s * 0.5, y - s * 0.2); c.lineTo(g.x - s * 0.3, y); c.closePath(); c.fill();
  }

  /* ---------------- tiny synth ---------------- */
  function Sfx(save) {
    let ac = null, last = {};
    const ok = () => { if (!save.sound || (GG.audio && !GG.audio.pref.sfx)) return null; if (GG.audio) return (ac = GG.audio.ctx()); if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (ac.state === "suspended") ac.resume(); return ac; };
    function tone(f, d, type = "sine", v = 0.05, f2 = null, key = null, gap = 0.04) {
      const a = ok(); if (!a) return; const n = a.currentTime;
      if (key) { if (last[key] && n - last[key] < gap) return; last[key] = n; }
      const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + d);
      g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.0001, n + d); o.connect(g); g.connect(GG.audio.out()); o.start(n); o.stop(n + d + 0.02);
    }
    return {
      unlock: ok,
      gem: () => tone(880 + Math.random() * 300, 0.07, "triangle", 0.025, null, "gem", 0.035),
      hit: () => tone(180, 0.06, "square", 0.018, 90, "hit", 0.05),
      hurt: () => tone(220, 0.2, "sawtooth", 0.05, 80, "hurt", 0.15),
      level: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.18, "triangle", 0.05), i * 70)); },
      pick: () => tone(660, 0.12, "triangle", 0.05, 990),
      boss: () => tone(90, 0.9, "sawtooth", 0.08, 45),
      chest: () => { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.2, "triangle", 0.05), i * 60)); },
      zap: () => tone(1400, 0.08, "square", 0.015, 300, "zap", 0.08),
      boom: () => tone(120, 0.3, "triangle", 0.06, 40, "boom", 0.1)
    };
  }

  /* ---------------- game ---------------- */
  GG.registerGame({
    id: "smogbloom", title: "Smogbloom", category: "Action", tags: ["roguelite", "survivors", "action", "bullet heaven", "upgrades", "bosses"],
    desc: "Survive 12 minutes against endless smog hordes. Level up, combine upgrades, evolve weapons and beat three bosses. Unlock spirits and permanent upgrades.",
    w: 960, h: 600, fill: 500,
    thumb() {},
    create(canvas, ctx, api) {
      const save = load(), sfx = Sfx(save), fx = GG.FX();
      let state = "menu", R = null, prev = {}, focus = 0, ui = [], time = 0, cards = [], cardT = 0, chestMsg = null, overT = 0, menuSub = "main", joy = null, banner = null, scoreT = 0, lastScore = -1;
      const keys = api.keys, dn = [];
      const pressed = (...k) => k.some(x => api.taps.has(x) || (keys[x] && !prev[x]));
      const W = () => api.w, H = () => api.h;
      // The menus use bigger logical pixels than the world, so text stays readable in small frames.
      // VW/VH are the size of the visible world; ZOOM is recalculated on resize.
      let ZOOM = 1;
      const VW = () => W() * ZOOM, VH = () => H() * ZOOM;
      function setZoom() { const s = Math.min(canvas.clientWidth, canvas.clientHeight) / Math.min(W(), H()); ZOOM = U.clamp(s / 0.72, 1, 1.24); }
      setZoom();
      GG.audio.mute("user", !save.sound);
      const toggleSound = () => { save.sound = save.sound ? 0 : 1; GG.audio.mute("user", !save.sound); store(save); };

      /* ---------- run setup ---------- */
      function baseStats() {
        const u = save.up;
        const s = { might: 1 + 0.05 * (u.might || 0), cd: 1, area: 1, speed: 1 + 0.04 * (u.speed || 0), armor: u.armor || 0, maxHp: 100 + 10 * (u.vit || 0), magnet: 1 + 0.12 * (u.magnet || 0), luck: 0.05 * (u.luck || 0), regen: 0.15 * (u.regen || 0), growth: 1 + 0.06 * (u.growth || 0), greed: 1 + 0.12 * (u.greed || 0) };
        CHARS[save.char].mod(s); return s;
      }
      function recalc() {
        const s = baseStats(); R.passives.forEach(p => PASSIVES[p.id].f(s, p.lv));
        const hpGain = s.maxHp - (R.st ? R.st.maxHp : s.maxHp); R.st = s; if (hpGain > 0) R.p.hp += hpGain; R.p.hp = Math.min(R.p.hp, s.maxHp);
      }
      function startRun() {
        sfx.unlock(); save.runs++; store(save);
        R = { t: 0, p: { x: 0, y: 0, hp: 0, inv: 0, face: 1, moving: false, dx: 1, dy: 0 }, lvl: 1, xp: 0, weapons: [{ id: CHARS[save.char].weapon, lv: 1, t: 0.4 }], passives: [],
          enemies: [], proj: [], eproj: [], gems: [], drops: [], effects: [], dmgs: [], kills: 0, acorns: 0, rerolls: save.up.reroll || 0, revive: save.up.revive || 0, boss: null, bossIx: 0, nextElite: 75, pend: 0, eid: 0, won: false, spawnAcc: 0, rings: [180, 420, 600] };
        R.first = save.runs <= 1; R.moved = 0;
        R.st = null; recalc(); R.p.hp = R.st.maxHp;
        state = "run"; banner = { s: "Survive!", t: 2 };
      }
      // Between runs is the only place an ad can show, and never after a very short run.
      function playAgain() { if (R.t < 60) return startRun(); state = "ad"; PORTAL.midgame(startRun); }

      /* ---------- spatial hash ---------- */
      let grid = new Map();
      const CELL = 64, key = (cx, cy) => (cx + 4096) * 8192 + (cy + 4096);
      function buildGrid() { grid = new Map(); for (const e of R.enemies) { if (e.dead) continue; const k = key(Math.floor(e.x / CELL), Math.floor(e.y / CELL)); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(e); } if (R.boss && !R.boss.dead) { const b = R.boss; const k = key(Math.floor(b.x / CELL), Math.floor(b.y / CELL)); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(b); } }
      function near(x, y, r, fn) {
        const x0 = Math.floor((x - r - 60) / CELL), x1 = Math.floor((x + r + 60) / CELL), y0 = Math.floor((y - r - 60) / CELL), y1 = Math.floor((y + r + 60) / CELL);
        for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) { const a = grid.get(key(cx, cy)); if (!a) continue; for (const e of a) if (!e.dead) { const dx = e.x - x, dy = e.y - y, rr = r + e.r; if (dx * dx + dy * dy < rr * rr) fn(e); } }
      }
      function nearest(x, y, n, range = 600, exclude) {
        const out = [];
        const vw = VW() / 2 - 8, vh = VH() / 2 - 8;
        const consider = e => { if (e.dead || (exclude && exclude.has(e))) return; if (Math.abs(e.x - R.p.x) > vw || Math.abs(e.y - R.p.y) > vh) return; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d > range * range) return; let i = out.length; while (i > 0 && out[i - 1].d > d) i--; if (i < n) { out.splice(i, 0, { e, d }); if (out.length > n) out.pop(); } };
        R.enemies.forEach(consider); if (R.boss) consider(R.boss);
        return out.map(o => o.e);
      }

      /* ---------- spawning ---------- */
      function pool() { let p = POOLS[0][1]; for (const [t, a] of POOLS) if (R.t >= t) p = a; return p; }
      function hpScale() { return 1 + R.t / 140 + Math.pow(R.t / 360, 2); }
      function spawn(type, x, y, elite) {
        const d = ET[type];
        if (x == null) { const a = Math.random() * TAU, ex = VW() / 2 + 30, ey = VH() / 2 + 30, k = 1 / Math.max(Math.abs(Math.cos(a)) / ex, Math.abs(Math.sin(a)) / ey), rr = k + Math.random() * 40; x = R.p.x + Math.cos(a) * rr; y = R.p.y + Math.sin(a) * rr; }
        const hp = d.hp * hpScale() * (elite ? 14 : 1);
        R.enemies.push({ id: R.eid++, type, x, y, hp, mhp: hp, sp: d.sp * (elite ? 0.85 : 1) * (1 + R.t / 1800), r: d.r * (elite ? 1.6 : 1), dmg: d.dmg * (elite ? 1.6 : 1) * (1 + R.t / 600), xp: d.xp * (elite ? 10 : 1), elite, kx: 0, ky: 0, flash: 0, slow: 0, shot: 1 + Math.random() * 2, cdO: 0, cdA: 0 });
      }
      function spawnRing(type, n) { for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = Math.max(VW(), VH()) * 0.62; spawn(type, R.p.x + Math.cos(a) * rr, R.p.y + Math.sin(a) * rr); } banner = { s: "{warn} They're surrounding you!", t: 2.2, c: "#fca5a5" }; }
      function spawning(dt) {
        const target = Math.min(340, 16 + R.t * 0.45 + Math.max(0, R.t - 120) * 0.08) * (R.boss ? 0.45 : 1);
        const alive = R.enemies.length;
        R.spawnAcc += dt * (1.8 + R.t / 40) * (alive < target ? 1 : 0.12);
        const p = pool();
        while (R.spawnAcc >= 1) { R.spawnAcc--; spawn(p[Math.floor(Math.random() * p.length)]); }
        if (R.t >= R.nextElite) { R.nextElite += 60; spawn(p[Math.floor(Math.random() * p.length)], null, null, true); }
        if (R.rings.length && R.t >= R.rings[0]) { R.rings.shift(); spawnRing(R.t < 300 ? "bat" : R.t < 500 ? "slug" : "brute", R.t < 300 ? 36 : R.t < 500 ? 28 : 22); }
        const B = BOSSES[R.bossIx];
        if (B && R.t >= B.at && !R.boss) {
          const a = Math.random() * TAU, rr = Math.max(VW(), VH()) * 0.55;
          R.boss = { boss: 1, kind: B.kind, name: B.name, final: B.final, x: R.p.x + Math.cos(a) * rr, y: R.p.y + Math.sin(a) * rr, hp: B.hp * (1 + R.lvl / 40), r: B.r, sp: B.sp, dmg: B.dmg, flash: 0, t: 0, phase: 0, wind: 0, charge: 0, kx: 0, ky: 0, slow: 0, cdO: 0, cdA: 0, face: 1, xp: 0 };
          R.boss.mhp = R.boss.hp; R.bossIx++;
          banner = { s: "{warn} " + B.name, t: 3, c: "#fca5a5" }; sfx.boss(); fx.shake(10);
        }
      }

      /* ---------- damage ---------- */
      function hit(e, dmg, kx = 0, ky = 0, kb = 0) {
        if (e.dead) return;
        const crit = Math.random() < R.st.luck * 0.6;
        const d = dmg * R.st.might * (crit ? 2 : 1);
        e.hp -= d; e.flash = 0.08;
        if (kb && !e.boss) { const l = Math.hypot(kx, ky) || 1; e.kx += kx / l * kb; e.ky += ky / l * kb; }
        if (R.dmgs.length < 70 && (crit || d >= 8 || Math.random() < 0.35)) R.dmgs.push({ x: e.x + (Math.random() - 0.5) * 10, y: e.y - e.r, s: Math.round(d), t: 0, crit });
        sfx.hit();
        if (e.hp <= 0) kill(e);
      }
      function kill(e) {
        e.dead = true;
        if (e.boss) return bossDown(e);
        R.kills++;
        if (fx.count() < 500) fx.burst({ x: e.x, y: e.y, n: e.elite ? 24 : 6, c: e.type === "slug" ? ["#27272a", "#a855f7"] : e.type === "imp" ? ["#fb923c", "#fde047"] : ["#a8a2b8", "#6b6480"], sp: 110, life: 0.45, size: 3 });
        addGem(e.x, e.y, e.xp);
        const L = R.st.luck;
        if (Math.random() < 0.012 + L * 0.01) R.drops.push({ x: e.x, y: e.y, k: "berry" });
        else if (Math.random() < 0.004) R.drops.push({ x: e.x, y: e.y, k: "magnet" });
        else if (Math.random() < 0.003) R.drops.push({ x: e.x, y: e.y, k: "bomb" });
        else if (Math.random() < 0.03 + L * 0.03) R.drops.push({ x: e.x, y: e.y, k: "acorn", v: 1 + (Math.random() < 0.25 ? 2 : 0) });
        if (e.elite) R.drops.push({ x: e.x, y: e.y, k: "chest" });
        if (R.st.sacred && Math.hypot(e.x - R.p.x, e.y - R.p.y) < R.st.sacredR) R.p.hp = Math.min(R.st.maxHp, R.p.hp + 0.6);
      }
      function addGem(x, y, v) {
        if (R.gems.length > 420) { // too many on the ground: bring the farthest one here, so its value isn't lost behind the player
          let far = R.gems[0], fd = -1;
          for (const g of R.gems) { const d = (g.x - R.p.x) ** 2 + (g.y - R.p.y) ** 2; if (d > fd) { fd = d; far = g; } }
          far.x = x; far.y = y; far.v += v; return;
        }
        R.gems.push({ x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 8, v, mag: false });
      }
      function bossDown(b) {
        fx.shake(16); fx.flash("#fef9c3"); sfx.boom();
        fx.burst({ x: b.x, y: b.y, n: 80, c: ["#fde047", "#4ade80", "#a8a2b8", "#fff"], sp: 320, life: 1.2, size: 5, glow: true });
        for (let i = 0; i < 14; i++) addGem(b.x + (Math.random() - 0.5) * 120, b.y + (Math.random() - 0.5) * 120, 25);
        R.drops.push({ x: b.x, y: b.y, k: "chest", big: 1 });
        for (let i = 0; i < 8; i++) R.drops.push({ x: b.x + Math.cos(i) * 50, y: b.y + Math.sin(i) * 50, k: "acorn", v: 5 });
        R.kills += 1; R.boss = null;
        if (b.final) { R.won = true; banner = { s: "{sprout} The grove is restored!", t: 4, c: "#86efac" }; R.enemies.forEach(e => { if (!e.dead) { e.dead = true; fx.burst({ x: e.x, y: e.y, n: 3, c: "#86efac", sp: 80, life: 0.5 }); } }); R.winT = 3.5; PORTAL.happy(); }
        else banner = { s: "Boss defeated! Grab the chest", t: 3, c: "#fde047" };
      }

      /* ---------- weapons ---------- */
      const A = () => R.st.area;
      function fireWeapon(w, dt) {
        const st = R.st, p = R.p, L = w.lv;
        w.t -= dt;
        switch (w.id) {
          case "thorn": case "bramble": {
            if (w.t > 0) break;
            const evo = w.id === "bramble";
            const n = evo ? 5 : 1 + (L >= 2) + (L >= 4) + (L >= 5), dmg = evo ? 24 : 10 + (L >= 3 ? 5 : 0) + (L >= 5 ? 5 : 0), pierce = evo ? 4 : 1 + (L >= 4);
            w.t = (evo ? 0.32 : 0.8) * st.cd;
            const ts = nearest(p.x, p.y, n, 650);
            if (!ts.length) { w.t = 0.2; break; }
            for (let i = 0; i < n; i++) {
              const e = ts[i % ts.length]; let a = Math.atan2(e.y - p.y, e.x - p.x) + (i >= ts.length ? (Math.random() - 0.5) * 0.5 : 0);
              R.proj.push({ k: "thorn", x: p.x, y: p.y, vx: Math.cos(a) * 470, vy: Math.sin(a) * 470, a, dmg, pierce, r: 6 * A(), life: 1.3, hit: new Set(), evo });
            }
            break;
          }
          case "orbit": case "gale": {
            const evo = w.id === "gale";
            const n = evo ? 6 : [0, 2, 3, 3, 4, 5][L], dmg = evo ? 22 : 9 + (L >= 3 ? 6 : 0), rad = (evo ? 105 : L >= 3 ? 84 : 72) * A();
            const on = evo || L >= 5 ? 1e9 : L >= 4 ? 4 : 3.2, off = 2 * st.cd;
            w.cyc = (w.cyc || 0) + dt; if (w.cyc > on + off) w.cyc = 0;
            w.active = w.cyc < on; w.ang = (w.ang || 0) + dt * (evo ? 3.6 : 3.1); w.n = n; w.rad = rad;
            if (!w.active) break;
            for (let i = 0; i < n; i++) {
              const a = w.ang + i / n * TAU, lx = p.x + Math.cos(a) * rad, ly = p.y + Math.sin(a) * rad;
              near(lx, ly, 15 * A(), e => { if (e.cdO > R.t) return; e.cdO = R.t + 0.45; hit(e, dmg, e.x - p.x, e.y - p.y, evo ? 140 : 40); });
            }
            break;
          }
          case "aura": case "sacred": {
            const evo = w.id === "sacred";
            const rad = (evo ? 140 : 62 * (1 + 0.2 * ((L >= 2) + (L >= 4)))) * A(), dmg = evo ? 14 : 4 + (L >= 3 ? 3 : 0) + (L >= 5 ? 4 : 0), tick = (evo ? 0.35 : L >= 5 ? 0.36 : 0.48) * st.cd, slow = evo ? 0.45 : L >= 4 ? 0.35 : 0.22;
            w.rad = rad; if (evo) { st.sacred = 1; st.sacredR = rad; }
            const doTick = w.t <= 0; if (doTick) w.t = tick;
            near(p.x, p.y, rad, e => { e.slow = Math.max(e.slow, slow); if (doTick) hit(e, dmg); });
            break;
          }
          case "spike": case "quake": {
            if (w.t > 0) break;
            const evo = w.id === "quake";
            const n = evo ? 6 : 1 + (L >= 2) + (L >= 4) + (L >= 5), dmg = evo ? 55 : 22 + (L >= 3 ? 10 : 0) + (L >= 5 ? 10 : 0), rad = (evo ? 72 : L >= 4 ? 52 : 42) * A();
            w.t = (evo ? 1.25 : 1.7) * st.cd;
            const cand = nearest(p.x, p.y, 40, 380);
            for (let i = 0; i < n; i++) { const e = cand.length ? cand[Math.floor(Math.random() * cand.length)] : null; const x = e ? e.x : p.x + (Math.random() - 0.5) * 300, y = e ? e.y : p.y + (Math.random() - 0.5) * 300; R.effects.push({ k: "spike", x, y, t: 0.3 + i * 0.06, r: rad, dmg, life: 0.35 }); }
            if (evo) { w.q = (w.q || 0) + 1; if (w.q % 3 === 0) R.effects.push({ k: "ring", x: p.x, y: p.y, rad: 10, max: 240 * A(), dmg: 40, hit: new Set(), life: 0.6 }); }
            break;
          }
          case "boom": case "twin": {
            if (w.t > 0) break;
            const evo = w.id === "twin";
            const n = evo ? 2 : 1 + (L >= 3) + (L >= 5), dmg = evo ? 36 : 16 + (L >= 2 ? 5 : 0) + (L >= 4 ? 5 : 0), dist = (evo ? 340 : L >= 4 ? 300 : 240) * A();
            w.t = (evo ? 1.1 : 1.7) * st.cd;
            const t0 = nearest(p.x, p.y, 1, 700)[0]; let base = t0 ? Math.atan2(t0.y - p.y, t0.x - p.x) : Math.atan2(p.dy, p.dx);
            for (let i = 0; i < n; i++) { const a = base + (evo ? i * Math.PI : (i - (n - 1) / 2) * 0.6); R.proj.push({ k: "boom", x: p.x, y: p.y, a, vx: Math.cos(a), vy: Math.sin(a), d: 0, dist, out: true, dmg, r: (evo ? 24 : 13) * A(), spin: 0, hit: new Set(), life: 6, evo }); }
            break;
          }
          case "bolt": case "storm": {
            if (w.t > 0) break;
            const evo = w.id === "storm";
            const strikes = evo ? 3 : 1 + (L >= 4), chain = evo ? 6 : 1 + (L >= 2) + (L >= 5 ? 2 : 0), dmg = evo ? 32 : 13 + (L >= 3 ? 8 : 0);
            w.t = (evo ? 0.75 : L >= 5 ? 1.05 : 1.35) * st.cd;
            const cand = nearest(p.x, p.y, 12, 420); if (!cand.length) { w.t = 0.2; break; }
            for (let s = 0; s < strikes; s++) {
              let cur = cand[(s * 3) % cand.length]; const used = new Set(); const pts = [[p.x, p.y - 8]]; let d = dmg;
              for (let c = 0; c <= chain && cur; c++) { used.add(cur); pts.push([cur.x, cur.y]); hit(cur, d); d *= 0.85; cur = nearest(cur.x, cur.y, 1, 150 * A(), used)[0]; }
              R.effects.push({ k: "bolt", pts, life: 0.18, t: 0 });
            }
            sfx.zap();
            break;
          }
        }
      }
      function updateProj(dt) {
        for (const pr of R.proj) {
          pr.life -= dt;
          if (pr.k === "thorn") {
            pr.x += pr.vx * dt; pr.y += pr.vy * dt;
            near(pr.x, pr.y, pr.r, e => { if (pr.pierce <= 0 || pr.hit.has(e)) return; pr.hit.add(e); hit(e, pr.dmg, pr.vx, pr.vy, 30); pr.pierce--; if (pr.pierce <= 0) pr.life = 0; });
          } else if (pr.k === "boom") {
            const sp = 420 * (pr.out ? Math.max(0.25, 1 - pr.d / pr.dist) : 1.2);
            if (pr.out) { pr.x += pr.vx * sp * dt; pr.y += pr.vy * sp * dt; pr.d += sp * dt; if (pr.d >= pr.dist) { pr.out = false; pr.hit.clear(); } }
            else { const dx = R.p.x - pr.x, dy = R.p.y - pr.y, l = Math.hypot(dx, dy); if (l < 18) pr.life = 0; else { pr.x += dx / l * sp * dt; pr.y += dy / l * sp * dt; } }
            pr.spin += dt * 16;
            near(pr.x, pr.y, pr.r, e => { if (pr.hit.has(e)) return; pr.hit.add(e); hit(e, pr.dmg, e.x - pr.x, e.y - pr.y, 60); });
          }
        }
        R.proj = R.proj.filter(p => p.life > 0);
        for (const ep of R.eproj) {
          ep.x += ep.vx * dt; ep.y += ep.vy * dt; ep.life -= dt;
          if (Math.hypot(ep.x - R.p.x, ep.y - R.p.y) < ep.r + 9) { hurt(ep.dmg); ep.life = 0; }
        }
        R.eproj = R.eproj.filter(p => p.life > 0);
        for (const ef of R.effects) {
          if (ef.k === "spike") { ef.t -= dt; if (ef.t <= 0 && !ef.done) { ef.done = 1; near(ef.x, ef.y, ef.r, e => hit(e, ef.dmg, e.x - ef.x, e.y - ef.y, 50)); if (fx.count() < 500) fx.burst({ x: ef.x, y: ef.y, n: 8, c: ["#a16207", "#4d7c0f", "#86efac"], sp: 140, life: 0.4, up: 60, g: 300 }); } if (ef.done) ef.life -= dt; }
          else if (ef.k === "ring") { ef.rad += dt * 420; ef.life -= dt; near(ef.x, ef.y, ef.rad, e => { if (ef.hit.has(e)) return; const d = Math.hypot(e.x - ef.x, e.y - ef.y); if (d > ef.rad - 40) { ef.hit.add(e); hit(e, ef.dmg, e.x - ef.x, e.y - ef.y, 120); } }); if (ef.rad > ef.max) ef.life = 0; }
          else ef.life -= dt;
        }
        R.effects = R.effects.filter(e => e.life > 0);
      }

      /* ---------- player & enemies ---------- */
      function hurt(d) {
        const p = R.p; if (p.inv > 0 || R.won) return;
        const dm = Math.max(1, d - R.st.armor); p.hp -= dm; p.inv = 0.45; fx.shake(5); sfx.hurt();
        R.dmgs.push({ x: p.x, y: p.y - 22, s: Math.round(dm), t: 0, me: 1 });
        if (p.hp <= 0) {
          if (R.revive > 0) { R.revive--; p.hp = R.st.maxHp * 0.6; p.inv = 2.5; banner = { s: "{sprout} Revived!", t: 2, c: "#86efac" }; fx.flash("#86efac"); near(p.x, p.y, 260, e => hit(e, 500, e.x - p.x, e.y - p.y, 300)); }
          else endRun(false);
        }
      }
      function moveInput() {
        let mx = 0, my = 0;
        if (keys.arrowleft || keys.a) mx -= 1; if (keys.arrowright || keys.d) mx += 1; if (keys.arrowup || keys.w) my -= 1; if (keys.arrowdown || keys.s) my += 1;
        const g = GG.gamepad(); if (g) { const ax = g.axes[0] || 0, ay = g.axes[1] || 0; if (Math.hypot(ax, ay) > 0.2) { mx = ax; my = ay; } }
        if (joy && joy.active) { const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.hypot(dx, dy); if (l > 6) { mx = dx / Math.max(l, 48); my = dy / Math.max(l, 48); } }
        const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
        return [mx, my];
      }
      function updateRun(dt) {
        R.t += dt;
        const p = R.p, st = R.st;
        const [mx, my] = moveInput();
        p.moving = Math.hypot(mx, my) > 0.05; if (p.moving) R.moved += dt;
        if (p.moving) { const sp = 150 * st.speed; p.x += mx * sp * dt; p.y += my * sp * dt; if (Math.abs(mx) > 0.1) p.face = mx > 0 ? 1 : -1; const l = Math.hypot(mx, my); p.dx = mx / l; p.dy = my / l; }
        p.inv -= dt; p.hp = Math.min(st.maxHp, p.hp + st.regen * dt);
        if (!R.won) spawning(dt);
        buildGrid();
        // enemies
        const far = Math.hypot(VW(), VH()) * 0.9, push = Math.min(0.9, 30 * dt);
        for (const e of R.enemies) {
          if (e.dead) continue;
          e.flash -= dt;
          let dx = p.x - e.x, dy = p.y - e.y; const d = Math.hypot(dx, dy) || 1;
          if (d > far) { const a = Math.atan2(dy, dx) + Math.PI + (Math.random() - 0.5); e.x = p.x + Math.cos(a) * far * 0.7; e.y = p.y + Math.sin(a) * far * 0.7; continue; }
          let sp = e.sp * (1 - e.slow); e.slow = 0;
          let vx = dx / d * sp, vy = dy / d * sp;
          if (ET[e.type].ranged) { if (d < 210) { vx *= -0.6; vy *= -0.6; } else if (d < 260) { vx *= 0.1; vy *= 0.1; } e.shot -= dt; if (e.shot <= 0 && d < 420) { e.shot = 2.6; R.eproj.push({ x: e.x, y: e.y, vx: dx / d * 190, vy: dy / d * 190, dmg: e.dmg + 2, r: 5, life: 3, c: "#fb923c" }); } }
          // separation
          let sx = 0, sy = 0, n = 0;
          const a = grid.get(key(Math.floor(e.x / CELL), Math.floor(e.y / CELL)));
          if (a) for (const o of a) { if (o === e || n > 6) continue; const ox = e.x - o.x, oy = e.y - o.y, rr = e.r + o.r; const dd = ox * ox + oy * oy; if (dd < rr * rr && dd > 0.01) { const l = Math.sqrt(dd); sx += ox / l * (rr - l); sy += oy / l * (rr - l); n++; } }
          e.x += (vx + e.kx) * dt + sx * push; e.y += (vy + e.ky) * dt + sy * push;
          e.kx *= Math.pow(0.02, dt); e.ky *= Math.pow(0.02, dt);
          e.face = dx < 0 ? -1 : 1;
          if (d < e.r + 10) hurt(e.dmg);
        }
        if (R.boss) updateBoss(R.boss, dt);
        R.weapons.forEach(w => fireWeapon(w, dt));
        updateProj(dt);
        // pickups
        const mag = 46 * st.magnet;
        for (const g of R.gems) {
          const dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy);
          if (g.mag || d < mag) { g.mag = true; const sp = 380 + (g.sp = (g.sp || 0) + dt * 600); g.x += dx / d * sp * dt; g.y += dy / d * sp * dt; }
          if (d < 14) { g.got = true; R.xp += g.v * st.growth; sfx.gem(); }
        }
        R.gems = R.gems.filter(g => !g.got);
        for (const dr of R.drops) {
          const dx = p.x - dr.x, dy = p.y - dr.y, d = Math.hypot(dx, dy);
          if (dr.k === "acorn" && d < mag) { dr.x += dx / d * 300 * dt; dr.y += dy / d * 300 * dt; }
          if (d < 22) {
            dr.got = true;
            if (dr.k === "berry") { p.hp = Math.min(st.maxHp, p.hp + 30); fx.text(p.x, p.y - 26, "+30", "#86efac", 15); sfx.pick(); }
            if (dr.k === "magnet") { R.gems.forEach(g => g.mag = true); fx.flash("#bfdbfe"); sfx.pick(); }
            if (dr.k === "bomb") { fx.flash("#fde68a"); fx.shake(12); sfx.boom(); R.enemies.forEach(e => { if (!e.dead && Math.abs(e.x - p.x) < VW() / 2 + 20 && Math.abs(e.y - p.y) < VH() / 2 + 20) hit(e, 300); }); }
            if (dr.k === "acorn") { R.acorns += dr.v; sfx.gem(); }
            if (dr.k === "chest") openChest(dr.big);
          }
        }
        R.drops = R.drops.filter(d => !d.got);
        R.enemies = R.enemies.filter(e => !e.dead);
        for (const d of R.dmgs) d.t += dt; R.dmgs = R.dmgs.filter(d => d.t < 0.7);
        while (R.xp >= need(R.lvl)) { R.xp -= need(R.lvl); R.lvl++; R.pend++; }
        if (R.pend > 0 && state === "run") { R.pend--; openLevel(); }
        if (R.won && (R.winT -= dt) <= 0) return endRun(true);
        if (R.t >= RUN_END + 240 && !R.won) return endRun(false);
        scoreT -= dt; if (scoreT <= 0) { scoreT = 1; const sc = score(); if (sc !== lastScore) { lastScore = sc; api.score(sc); } }
      }
      function updateBoss(b, dt) {
        const p = R.p; b.t += dt; b.flash -= dt;
        const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
        const enr = b.hp < b.mhp * 0.3 ? 1.35 : 1;
        if (d > Math.hypot(VW(), VH())) { b.x = p.x - dx / d * 400; b.y = p.y - dy / d * 400; }
        if (b.kind === "dozer") {
          if (b.charge > 0) { b.charge -= dt; b.x += b.cvx * dt; b.y += b.cvy * dt; if (Math.random() < 0.5) fx.burst({ x: b.x, y: b.y + b.r * 0.6, n: 2, c: "#a8a29e", sp: 60, life: 0.5 }); }
          else if (b.wind > 0) { b.wind -= dt; if (b.wind <= 0) { b.charge = 0.95; b.cvx = dx / d * 460 * enr; b.cvy = dy / d * 460 * enr; b.face = dx < 0 ? -1 : 1; fx.shake(6); } }
          else { b.x += dx / d * b.sp * dt; b.y += dy / d * b.sp * dt; b.face = dx < 0 ? -1 : 1; b.phase -= dt; if (b.phase <= 0) { b.phase = 3.6 / enr; b.wind = 0.8; } }
        } else {
          b.x += dx / d * b.sp * enr * (1 - b.slow * 0.5) * dt; b.y += dy / d * b.sp * enr * (1 - b.slow * 0.5) * dt; b.slow = 0;
          b.phase -= dt;
          if (b.kind === "golem" && b.phase <= 0) { b.phase = 3 / enr; const n = 14, off = Math.random(); for (let i = 0; i < n; i++) { const a = (i + off) / n * TAU; R.eproj.push({ x: b.x, y: b.y - 20, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, dmg: 12, r: 8, life: 5, c: "#a8a29e", smog: 1 }); } }
          if (b.kind === "king") {
            if (b.phase <= 0) { b.mode = (b.mode || 0) + 1; b.phase = b.mode % 2 ? 4 : 3; if (b.mode % 2 === 0) { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; spawn(R.t > 0 ? "blob" : "blob", p.x + Math.cos(a) * 300, p.y + Math.sin(a) * 300); } banner = { s: "The Smog King calls his court", t: 1.8, c: "#fca5a5" }; } }
            if (b.mode % 2 === 1) { b.st = (b.st || 0) - dt; if (b.st <= 0) { b.st = 0.16 / enr; for (let k = 0; k < 4; k++) { const a = b.t * 1.7 + k / 4 * TAU; R.eproj.push({ x: b.x, y: b.y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, dmg: 13, r: 7, life: 5, c: "#c084fc", smog: 1 }); } } }
          }
        }
        if (d < b.r + 10) hurt(b.dmg);
      }

      /* ---------- level up / chests ---------- */
      function choices() {
        const out = [];
        // evolutions first
        for (const w of R.weapons) { const W_ = WEAPONS[w.id]; if (!W_.evolved && w.lv >= 5 && R.passives.some(p => p.id === W_.pair)) out.push({ kind: "evo", id: w.id, to: W_.evo }); }
        const opts = [];
        R.weapons.forEach(w => { if (!WEAPONS[w.id].evolved && w.lv < 5) opts.push({ kind: "w", id: w.id, w: 3 }); });
        if (R.weapons.length < 4) Object.keys(WEAPONS).forEach(id => { if (!WEAPONS[id].evolved && !R.weapons.some(w => w.id === id || WEAPONS[w.id].evo === id || w.id === WEAPONS[id].evo)) opts.push({ kind: "w", id, w: 2 }); });
        R.passives.forEach(p => { if (p.lv < 5) opts.push({ kind: "p", id: p.id, w: 2 }); });
        if (R.passives.length < 4) Object.keys(PASSIVES).forEach(id => { if (!R.passives.some(p => p.id === id)) opts.push({ kind: "p", id, w: 1.5 }); });
        const n = 3 + (Math.random() < R.st.luck ? 1 : 0);
        while (out.length < n && opts.length) {
          let tot = opts.reduce((a, o) => a + o.w, 0), r = Math.random() * tot, i = 0;
          for (; i < opts.length; i++) { r -= opts[i].w; if (r <= 0) break; }
          out.push(opts.splice(Math.min(i, opts.length - 1), 1)[0]);
        }
        if (!out.length) out.push({ kind: "heal" }, { kind: "acorn" });
        return out.slice(0, n);
      }
      function openLevel() { cards = choices(); state = "level"; cardT = 0; focus = 0; sfx.level(); }
      function apply(c) {
        if (c.kind === "evo") { const w = R.weapons.find(w => w.id === c.id); w.id = c.to; w.lv = 1; w.t = 0; fx.flash("#fde047"); banner = { s: "Evolved: " + WEAPONS[c.to].name, t: 2.5, c: "#fde047" }; }
        else if (c.kind === "w") { const w = R.weapons.find(w => w.id === c.id); if (w) w.lv++; else R.weapons.push({ id: c.id, lv: 1, t: 0 }); }
        else if (c.kind === "p") { const p = R.passives.find(p => p.id === c.id); if (p) p.lv++; else R.passives.push({ id: c.id, lv: 1 }); recalc(); }
        else if (c.kind === "heal") R.p.hp = Math.min(R.st.maxHp, R.p.hp + 40);
        else if (c.kind === "acorn") R.acorns += 15;
      }
      function pickCard(i) { if (cardT < 0.35 || !cards[i]) return; apply(cards[i]); state = "run"; sfx.pick(); }
      function reroll() { if (R.rerolls <= 0) return; R.rerolls--; cards = choices(); cardT = 0.2; sfx.pick(); }
      function openChest(big) {
        const got = [];
        const tries = big ? 3 : 1;
        for (let i = 0; i < tries; i++) {
          const c = choices().filter(c => c.kind !== "heal" && c.kind !== "acorn");
          const pick = c.find(x => x.kind === "evo") || c.find(x => x.kind === "w" && R.weapons.some(w => w.id === x.id)) || c.find(x => x.kind === "p" && R.passives.some(p => p.id === x.id)) || c[0];
          if (pick) { got.push(cardInfo(pick)); apply(pick); } // describe it before it is applied, so "Lv 1 → 2" is right
        }
        const ac = big ? 25 : 8; R.acorns += ac;
        chestMsg = { got, ac, t: 0 }; state = "chest"; sfx.chest(); focus = 0;
      }
      const cardInfo = c => {
        if (c.kind === "evo") return { icon: WEAPONS[c.to].icon, name: WEAPONS[c.to].name, tag: "EVOLUTION", desc: WEAPONS[c.to].desc[0], col: "#fde047" };
        if (c.kind === "w") { const w = R.weapons.find(w => w.id === c.id), lv = w ? w.lv : 0, d = WEAPONS[c.id]; return { icon: d.icon, name: d.name, tag: lv ? `Lv ${lv} → ${lv + 1}` : "NEW WEAPON", desc: d.desc[lv], sub: `Pair: {${PASSIVES[d.pair].icon}} ${PASSIVES[d.pair].name}`, col: lv ? "#86efac" : "#fde047" }; }
        if (c.kind === "p") { const p = R.passives.find(p => p.id === c.id), lv = p ? p.lv : 0, d = PASSIVES[c.id]; const evoFor = Object.values(WEAPONS).find(w => w.pair === c.id); return { icon: d.icon, name: d.name, tag: lv ? `Lv ${lv} → ${lv + 1}` : "NEW", desc: d.desc, sub: evoFor ? `Evolves {${evoFor.icon}} ${evoFor.name}` : "", col: "#93c5fd" }; }
        if (c.kind === "heal") return { icon: "berry", name: "Berry Feast", tag: "", desc: "Heal 40 health", col: "#86efac" };
        return { icon: "acorn", name: "Acorn Pile", tag: "", desc: "+15 acorns", col: "#fbbf24" };
      };
      const score = () => R ? Math.floor(R.kills + R.lvl * 25 + Math.floor(R.t / 60) * 100 + (R.won ? 3000 : 0)) : 0;
      function endRun(won) {
        if (state === "over") return;
        R.won = won;
        const earned = Math.round((R.acorns + R.kills / 35 + (won ? 150 : 0)) * R.st.greed);
        R.earned = earned; save.acorns += earned;
        const b = save.best; b.time = Math.max(b.time, Math.floor(R.t)); b.kills = Math.max(b.kills, R.kills); b.level = Math.max(b.level, R.lvl); if (won) b.wins++;
        store(save); state = "over"; overT = 0; focus = 0;
        api.score(score()); api.over(score());
      }

      /* ---------- input ---------- */
      function btn(x, y, w, h, act, opt = {}) { ui.push(Object.assign({ x, y, w, h, act }, opt)); return ui.length - 1; }
      const inBtn = (b, p) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
      const offPtr = GG.pointer(canvas, api, {
        down(p, e) {
          sfx.unlock();
          if (e.pointerType === "gamepad") { const b = ui.find(b => inBtn(b, p)); if (b) b.act(); return; }
          const b = ui.find(b => inBtn(b, p)); if (b) { b.act(); return; }
          if (state === "level") { /* tap outside cards does nothing */ return; }
          if (state === "run") joy = { active: true, ox: p.x, oy: p.y, x: p.x, y: p.y, id: e.pointerId };
        },
        move(p, e) { if (joy && joy.active && e.pointerId === joy.id) { joy.x = p.x; joy.y = p.y; const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.hypot(dx, dy); if (l > 70) { joy.ox = joy.x - dx / l * 70; joy.oy = joy.y - dy / l * 70; } } else { const i = ui.findIndex(b => inBtn(b, p) && !b.noFocus); if (i >= 0 && e.pointerType === "mouse") focus = i; } },
        up(p, e) { if (joy && e.pointerId === joy.id) joy = null; }
      });
      const onVis = () => { if (document.hidden && state === "run") { state = "pause"; focus = 0; } };
      document.addEventListener("visibilitychange", onVis);
      function navKeys() {
        const sel = ui.filter(b => !b.noFocus);
        if (!sel.length) return;
        if (pressed("arrowdown", "arrowright", "s", "d", "tab")) focus = (focus + 1) % sel.length;
        if (pressed("arrowup", "arrowleft", "w", "a")) focus = (focus - 1 + sel.length) % sel.length;
        focus = Math.min(focus, sel.length - 1);
        if (pressed(" ", "enter")) sel[focus].act();
      }

      /* ---------- drawing helpers ---------- */
      function panel(x, y, w, h, col = "rgba(8,14,10,.92)", line = "rgba(134,239,172,.25)") { ctx.fillStyle = col; U.rr(ctx, x, y, w, h, 14); ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 1.5; ctx.stroke(); }
      function button(x, y, w, h, label, act, opt = {}) {
        const i = btn(x, y, w, h, act, opt), sel = ui.filter(b => !b.noFocus).indexOf(ui[i]) === focus;
        const dis = opt.disabled;
        ctx.fillStyle = dis ? "rgba(255,255,255,.06)" : opt.primary ? (sel ? "#86efac" : "#4ade80") : sel ? "rgba(134,239,172,.22)" : "rgba(255,255,255,.08)";
        U.rr(ctx, x, y, w, h, 12); ctx.fill();
        if (sel) { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2.5; ctx.stroke(); }
        U.text(ctx, label, x + w / 2, y + h / 2 + 1, opt.size || 17, dis ? "#6b7280" : opt.primary ? "#052e16" : "#e8f1ea", "center", 800);
      }
      function wrap(text, x, y, maxW, size, color, lh = 1.3, align = "center", weight = 500) {
        size = Math.max(size, ICONS.MIN_TEXT);
        const words = String(text).split(" "); let line = "", yy = y;
        for (const w of words) { const t = line ? line + " " + w : w; if (ICONS.width(ctx, t, size, weight) > maxW && line) { U.text(ctx, line, x, yy, size, color, align, weight); line = w; yy += size * lh; } else line = t; }
        if (line) U.text(ctx, line, x, yy, size, color, align, weight);
        return yy + size * lh;
      }
      function drawWorld(t, dt) {
        const w = VW(), h = VH(), p = R ? R.p : { x: time * 40, y: time * 18 };
        const camX = p.x - w / 2, camY = p.y - h / 2;
        const tile = groundTile(), T = 256;
        const sx = Math.floor(camX / T) * T, sy = Math.floor(camY / T) * T;
        for (let x = sx; x < camX + w + T; x += T) for (let y = sy; y < camY + h + T; y += T) ctx.drawImage(tile, x - camX, y - camY, T, T);
        // decorations
        const DC = 170, dx0 = Math.floor(camX / DC) - 1, dy0 = Math.floor(camY / DC) - 1;
        const deco = [];
        for (let cx = dx0; cx <= dx0 + Math.ceil(w / DC) + 2; cx++) for (let cy = dy0; cy <= dy0 + Math.ceil(h / DC) + 2; cy++) {
          let s = (cx * 73856093) ^ (cy * 19349663); s = (s ^ (s >>> 13)) * 1274126177; const r = ((s ^ (s >>> 16)) >>> 0) / 4294967296;
          if (r < 0.16) { const ox = (r * 9301 % 1) * DC, oy = (r * 4973 % 1) * DC; deco.push([r < 0.11 ? (r < 0.055 ? "t0" : "t1") : "rock", cx * DC + ox - camX, cy * DC + oy - camY]); }
        }
        deco.sort((a, b) => a[2] - b[2]);
        return { camX, camY, deco };
      }
      function drawDeco(deco) { for (const [k, x, y] of deco) { if (k === "rock") ctx.drawImage(rockSprite(), x - 25, y - 30, 50, 36); else ctx.drawImage(treeSprite(k === "t1" ? 1 : 0), x - 45, y - 100, 90, 110); } }

      function drawRun(t, dt) {
        const w = VW(), h = VH(), p = R.p;
        ctx.save(); ctx.scale(1 / ZOOM, 1 / ZOOM);
        fx.begin(ctx, dt);
        const { camX, camY, deco } = drawWorld(t, dt);
        ctx.save(); ctx.translate(-camX, -camY);
        // aura
        const aw = R.weapons.find(x => x.id === "aura" || x.id === "sacred");
        if (aw && aw.rad) { const g = ctx.createRadialGradient(p.x, p.y, aw.rad * 0.2, p.x, p.y, aw.rad); const c = aw.id === "sacred" ? "250,204,21" : "253,224,71"; g.addColorStop(0, `rgba(${c},0.02)`); g.addColorStop(0.85, `rgba(${c},0.16)`); g.addColorStop(1, `rgba(${c},0.32)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, aw.rad, 0, 7); ctx.fill(); for (let i = 0; i < 10; i++) { const a = t * 0.7 + i * 0.63, rr = aw.rad * (0.3 + ((i * 0.37 + t * 0.2) % 0.7)); ctx.fillStyle = "rgba(254,240,138,.6)"; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr, 2, 0, 7); ctx.fill(); } }
        // effects under
        for (const ef of R.effects) {
          if (ef.k === "spike") { if (!ef.done) { ctx.strokeStyle = "rgba(161,98,7,.6)"; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(ef.x, ef.y, ef.r * (1 - ef.t * 1.5), 0, 7); ctx.stroke(); ctx.setLineDash([]); } else { const k = ef.life / 0.35; ctx.globalAlpha = k; ctx.fillStyle = "#4d7c0f"; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, rr = ef.r * 0.55; ctx.beginPath(); ctx.moveTo(ef.x + Math.cos(a) * rr - 5, ef.y + Math.sin(a) * rr * 0.6); ctx.lineTo(ef.x + Math.cos(a) * rr, ef.y + Math.sin(a) * rr * 0.6 - ef.r * 0.7 * k); ctx.lineTo(ef.x + Math.cos(a) * rr + 5, ef.y + Math.sin(a) * rr * 0.6); ctx.fill(); } ctx.globalAlpha = 1; } }
          if (ef.k === "ring") { ctx.strokeStyle = `rgba(163,230,53,${ef.life})`; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(ef.x, ef.y, ef.rad, 0, 7); ctx.stroke(); }
        }
        drawDeco(deco.map(d => [d[0], d[1] + camX, d[2] + camY]));
        // gems & drops
        for (const g of R.gems) if (Math.abs(g.x - p.x) < w / 2 + 20 && Math.abs(g.y - p.y) < h / 2 + 20) gemDraw(ctx, g, t);
        for (const d of R.drops) {
          const y = d.y + Math.sin(t * 3 + d.x) * 2;
          if (d.k === "chest") { GG.light(ctx, d.x, y, 50, "rgb(253,224,71)", 0.3); ctx.fillStyle = "#92400e"; U.rr(ctx, d.x - 14, y - 10, 28, 20, 4); ctx.fill(); ctx.fillStyle = "#fbbf24"; ctx.fillRect(d.x - 14, y - 3, 28, 4); ctx.fillRect(d.x - 3, y - 10, 6, 20); }
          else { ICONS.draw(ctx, d.k === "magnet" ? "moss" : d.k, d.x, y, 26); }
        }
        // enemies (sorted by y for depth)
        const vis = [];
        for (const e of R.enemies) if (Math.abs(e.x - p.x) < w / 2 + 60 && Math.abs(e.y - p.y) < h / 2 + 60) vis.push(e);
        vis.sort((a, b) => a.y - b.y);
        for (const e of vis) {
          const sp = enemySprite(e.type, e.flash > 0), sc = e.elite ? 1.6 : 1, bob = Math.sin(t * 9 + e.id) * 1.5;
          const sw = sp.width / 2 * sc, sh = sp.height / 2 * sc;
          GG.shadow(ctx, e.x, e.y + e.r * 0.8, e.r * 0.9, e.r * 0.3, 0.3);
          if (e.elite) GG.light(ctx, e.x, e.y, e.r * 2.2, "rgb(250,204,21)", 0.25);
          ctx.save(); ctx.translate(e.x, e.y + bob); if (e.face < 0) ctx.scale(-1, 1); ctx.drawImage(sp, -sw / 2, -sh / 2, sw, sh); ctx.restore();
          if (e.elite) { ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(e.x - 20, e.y - e.r - 12, 40, 4); ctx.fillStyle = "#fbbf24"; ctx.fillRect(e.x - 20, e.y - e.r - 12, 40 * Math.max(0, e.hp / e.mhp), 4); }
        }
        if (R.boss) drawBoss(ctx, R.boss, t);
        // player
        if (!(p.inv > 0 && Math.floor(t * 20) % 2)) spirit(ctx, p.x, p.y, t, save.char, p.moving, p.face);
        ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(p.x - 18, p.y + 19, 36, 5); ctx.fillStyle = p.hp / R.st.maxHp < 0.3 ? "#f87171" : "#4ade80"; ctx.fillRect(p.x - 18, p.y + 19, 36 * Math.max(0, p.hp / R.st.maxHp), 5);
        // orbit leaves
        for (const ow of R.weapons) if ((ow.id === "orbit" || ow.id === "gale") && ow.active) {
          for (let i = 0; i < ow.n; i++) { const a = ow.ang + i / ow.n * TAU, lx = p.x + Math.cos(a) * ow.rad, ly = p.y + Math.sin(a) * ow.rad; ctx.save(); ctx.translate(lx, ly); ctx.rotate(a + Math.PI / 2 + t * 6); const s = A() * (ow.id === "gale" ? 1.4 : 1); ctx.fillStyle = ow.id === "gale" ? "#a7f3d0" : "#86efac"; ctx.beginPath(); ctx.ellipse(0, 0, 13 * s, 5.5 * s, 0, 0, 7); ctx.fill(); ctx.strokeStyle = "#166534"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-12 * s, 0); ctx.lineTo(12 * s, 0); ctx.stroke(); ctx.restore(); if (ow.id === "gale") { ctx.strokeStyle = "rgba(167,243,208,.25)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(p.x, p.y, ow.rad, a - 0.5, a); ctx.stroke(); } }
        }
        // projectiles
        for (const pr of R.proj) {
          if (pr.k === "thorn") { ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(pr.a); ctx.fillStyle = pr.evo ? "#f43f5e" : "#65a30d"; ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-7, -3.5); ctx.lineTo(-4, 0); ctx.lineTo(-7, 3.5); ctx.closePath(); ctx.fill(); ctx.restore(); }
          else { ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(pr.spin); const r = pr.r; if (pr.evo) GG.light(ctx, 0, 0, r * 2, "rgb(253,230,138)", 0.35); ctx.fillStyle = pr.evo ? "#fde68a" : "#a16207"; ctx.beginPath(); ctx.moveTo(-r, -r * 0.3); ctx.quadraticCurveTo(0, -r * 1.2, r, -r * 0.3); ctx.quadraticCurveTo(0, -r * 0.2, -r, -r * 0.3); ctx.fill(); ctx.beginPath(); ctx.moveTo(-r, r * 0.3); ctx.quadraticCurveTo(0, r * 1.2, r, r * 0.3); ctx.quadraticCurveTo(0, r * 0.2, -r, r * 0.3); ctx.fill(); ctx.restore(); }
        }
        for (const ep of R.eproj) { if (ep.smog) { ctx.fillStyle = ep.c; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(ep.x, ep.y, ep.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = "rgba(0,0,0,.4)"; ctx.lineWidth = 2; ctx.stroke(); } else { GG.light(ctx, ep.x, ep.y, 14, "rgb(251,146,60)", 0.5); ctx.fillStyle = "#fed7aa"; ctx.beginPath(); ctx.arc(ep.x, ep.y, ep.r, 0, 7); ctx.fill(); } }
        for (const ef of R.effects) if (ef.k === "bolt") {
          ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 3; ctx.shadowColor = "#fde047"; ctx.shadowBlur = 10; ctx.beginPath();
          ef.pts.forEach(([x, y], i) => { if (!i) ctx.moveTo(x, y); else { const [px, py] = ef.pts[i - 1]; for (let k = 1; k <= 4; k++) { const f = k / 4; ctx.lineTo(px + (x - px) * f + (k < 4 ? (Math.random() - 0.5) * 14 : 0), py + (y - py) * f + (k < 4 ? (Math.random() - 0.5) * 14 : 0)); } } });
          ctx.stroke(); ctx.shadowBlur = 0;
        }
        fx.draw(ctx, dt);
        for (const d of R.dmgs) { const k = d.t / 0.7; ctx.globalAlpha = 1 - k; ctx.font = `800 ${d.crit ? 21 : d.me ? 19 : 16}px "Space Grotesk", system-ui, sans-serif`; ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,.7)"; ctx.strokeText(d.s, d.x, d.y - k * 26); ctx.fillStyle = d.me ? "#f87171" : d.crit ? "#fde047" : "#fff"; ctx.fillText(d.s, d.x, d.y - k * 26); }
        ctx.globalAlpha = 1;
        ctx.restore();
        // smog creeps in over time
        const smog = R.won ? 0 : Math.min(0.32, R.t / RUN_END * 0.3) + (R.boss ? 0.06 : 0);
        if (smog > 0) { ctx.fillStyle = `rgba(52,44,64,${smog})`; ctx.fillRect(0, 0, w, h); }
        GG.vignette(ctx, w, h, 0.55);
        fx.end(ctx, w, h, dt);
        ctx.restore();
        drawHUD(t);
      }
      function drawHUD(t) {
        const w = W(), h = H();
        // xp bar
        ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(0, 0, w, 17);
        const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "#22c55e"); g.addColorStop(1, "#a3e635");
        ctx.fillStyle = g; ctx.fillRect(0, 0, w * Math.min(1, R.xp / need(R.lvl)), 17);
        U.text(ctx, `LV ${R.lvl}`, w / 2, 9, 14, "#fff", "center", 800);
        // timer
        const left = R.t < RUN_END ? R.t : R.t;
        U.text(ctx, fmt(left), w / 2, 40, 26, "#fff", "center", 800);
        U.text(ctx, `{foe} ${R.kills}   {acorn} ${R.acorns}`, w / 2, 66, 15, "#d1fae5", "center", 700);
        // pause button
        btn(8, 24, 44, 44, () => { state = "pause"; focus = 0; }, { noFocus: true });
        ctx.fillStyle = "rgba(0,0,0,.45)"; U.rr(ctx, 8, 24, 44, 44, 10); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillRect(22, 36, 5, 20); ctx.fillRect(33, 36, 5, 20);
        // loadout
        let x = 60;
        const slot = (item, def, y, size, col) => {
          ctx.fillStyle = def.evolved ? "rgba(253,224,71,.35)" : "rgba(0,0,0,.45)"; U.rr(ctx, x, y, size, size, 6); ctx.fill();
          ICONS.draw(ctx, def.icon, x + size / 2, y + size / 2 - (def.evolved ? 0 : 2), size * 0.78);
          if (!def.evolved) for (let k = 0; k < 5; k++) { ctx.fillStyle = k < item.lv ? col : "rgba(255,255,255,.22)"; ctx.fillRect(x + size / 2 - 10 + k * 4.2, y + size - 5, 3, 3); }
          x += size + 4;
        };
        R.weapons.forEach(wp => slot(wp, WEAPONS[wp.id], 24, 32, "#fde047"));
        x = 60; R.passives.forEach(ps => slot(ps, PASSIVES[ps.id], 60, 26, "#93c5fd"));
        // boss bar
        if (R.boss) { const b = R.boss, bw = Math.min(w - 40, 520), bx = (w - bw) / 2, by = h - 34; ctx.fillStyle = "rgba(0,0,0,.65)"; U.rr(ctx, bx - 4, by - 18, bw + 8, 36, 8); ctx.fill(); U.text(ctx, b.name, w / 2, by - 8, 14, "#fecaca", "center", 800); ctx.fillStyle = "#450a0a"; ctx.fillRect(bx, by, bw, 9); ctx.fillStyle = "#ef4444"; ctx.fillRect(bx, by, bw * Math.max(0, b.hp / b.mhp), 9); }
        else if (BOSSES[R.bossIx] && BOSSES[R.bossIx].at - R.t < 20 && BOSSES[R.bossIx].at - R.t > 0) U.text(ctx, `{warn} Boss in ${Math.ceil(BOSSES[R.bossIx].at - R.t)}`, w / 2, 92, 15, "#fca5a5", "center", 800);
        if (banner && banner.t > 0) { const a = Math.min(1, banner.t); ctx.globalAlpha = a; U.text(ctx, banner.s, w / 2, h * 0.26, Math.min(30, w / 16), banner.c || "#fff", "center", 800); ctx.globalAlpha = 1; }
        // joystick
        if (joy && joy.active) { ctx.globalAlpha = 0.5; ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 56, 0, 7); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = "#fff"; const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.min(48, Math.hypot(dx, dy)), a = Math.atan2(dy, dx); ctx.beginPath(); ctx.arc(joy.ox + Math.cos(a) * l, joy.oy + Math.sin(a) * l, 22, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
        if (R.first) drawHints(w, h);
      }
      // First run only: one short hint at a time, at the bottom of the screen.
      function drawHints(w, h) {
        const y = h - 60;
        if (R.moved < 1.2) {
          if (PORTAL.touch()) { if (!(joy && joy.active)) U.text(ctx, "Drag anywhere to move", w / 2, y, 20, "#fff", "center", 800); return; }
          const cap = (s, cx, cy) => { ctx.fillStyle = "rgba(10,20,14,.85)"; U.rr(ctx, cx - 15, cy - 15, 30, 30, 6); ctx.fill(); ctx.strokeStyle = "#86efac"; ctx.lineWidth = 2; ctx.stroke(); if (s) U.text(ctx, s, cx, cy + 1, 15, "#fff", "center", 800); };
          const set = (cx, names) => { cap(names[0], cx, y - 34); [1, 2, 3].forEach(i => cap(names[i], cx + (i - 2) * 34, y)); };
          set(w / 2 - 84, ["W", "A", "S", "D"]); set(w / 2 + 84, ["", "", "", ""]);
          [[0, -34, -Math.PI / 2], [-34, 0, Math.PI], [0, 0, Math.PI / 2], [34, 0, 0]].forEach(([dx, dy, a]) => { ctx.save(); ctx.translate(w / 2 + 84 + dx, y + dy); ctx.rotate(a); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-5, -6); ctx.lineTo(-5, 6); ctx.fill(); ctx.restore(); });
          U.text(ctx, "or", w / 2, y, 16, "#d1fae5", "center"); U.text(ctx, "Move", w / 2, y + 36, 18, "#fff", "center", 800);
        } else if (R.lvl === 1) {
          if (R.t < 7) U.text(ctx, "You attack automatically. Just dodge!", w / 2, y + 20, 18, "#fff", "center", 800);
          else if (R.gems.length) U.text(ctx, "Collect green gems to level up", w / 2, y + 20, 18, "#bbf7d0", "center", 800);
        }
      }
      function drawLevel(t) {
        const w = W(), h = H();
        ctx.fillStyle = "rgba(3,7,5,.72)"; ctx.fillRect(0, 0, w, h);
        U.text(ctx, "LEVEL UP!", w / 2, Math.max(50, h * 0.12), Math.min(40, w / 12), "#fde047", "center", 800);
        U.text(ctx, "Choose one", w / 2, Math.max(50, h * 0.12) + 32, 15, "#c9d6cd", "center", 600);
        const n = cards.length, horiz = w > h * 1.05;
        const cw = horiz ? Math.min(240, (w - 40 - (n - 1) * 14) / n) : Math.min(460, w - 32), ch = horiz ? Math.min(300, h * 0.55) : Math.min(118, (h * 0.66 - (n - 1) * 10) / n);
        const total = horiz ? n * cw + (n - 1) * 14 : n * ch + (n - 1) * 10;
        let x0 = horiz ? (w - total) / 2 : (w - cw) / 2, y0 = horiz ? h * 0.26 : Math.max(h * 0.2, (h - total) / 2 + 20);
        const e = Math.min(1, cardT * 4);
        cards.forEach((c, i) => {
          const info = cardInfo(c), x = horiz ? x0 + i * (cw + 14) : x0, y = (horiz ? y0 : y0 + i * (ch + 10)) + (1 - e) * 40;
          btn(x, y, cw, ch, () => pickCard(i));
          const sel = focus === i;
          ctx.globalAlpha = e;
          ctx.fillStyle = sel ? "rgba(30,55,38,.98)" : "rgba(14,26,18,.96)"; U.rr(ctx, x, y, cw, ch, 14); ctx.fill();
          ctx.strokeStyle = sel ? "#fde047" : info.col; ctx.lineWidth = sel ? 3 : 1.5; ctx.stroke();
          if (c.kind === "evo") GG.light(ctx, x + cw / 2, y + ch / 2, cw * 0.7, "rgb(253,224,71)", 0.15 + Math.sin(t * 5) * 0.05);
          ctx.textBaseline = "middle"; ctx.textAlign = "center";
          if (horiz) {
            ICONS.draw(ctx, info.icon, x + cw / 2, y + ch * 0.19, Math.min(62, ch * 0.24));
            U.text(ctx, info.tag, x + cw / 2, y + ch * 0.38, 11, info.col, "center", 800);
            wrap(info.name, x + cw / 2, y + ch * 0.47, cw - 20, Math.min(19, cw / 11), "#fff", 1.15, "center", 800);
            wrap(info.desc, x + cw / 2, y + ch * 0.64, cw - 24, 13.5, "#d1d5db");
            if (info.sub) wrap(info.sub, x + cw / 2, y + ch - 22, cw - 20, 11, "#9ca3af");
            U.text(ctx, String(i + 1), x + 14, y + 14, 11, "#6b7280", "center", 800);
          } else {
            ICONS.draw(ctx, info.icon, x + 38, y + ch / 2, Math.min(48, ch * 0.45));
            U.text(ctx, info.name, x + 76, y + ch * 0.26, 17, "#fff", "left", 800);
            U.text(ctx, info.tag, x + cw - 12, y + ch * 0.26, 11, info.col, "right", 800);
            wrap(info.desc, x + 76, y + ch * 0.52, cw - 90, 13.5, "#d1d5db", 1.25, "left");
            if (info.sub) U.text(ctx, info.sub, x + 76, y + ch * 0.82, 11, "#9ca3af", "left", 500);
          }
          ctx.globalAlpha = 1;
        });
        const by = horiz ? y0 + ch + 24 : y0 + total + 18;
        if (R.rerolls > 0) button(w / 2 - 90, Math.min(h - 54, by), 180, 42, `{reroll} Reroll (${R.rerolls})`, reroll, { size: 15 });
      }
      function drawChest(t) {
        const w = W(), h = H(), m = chestMsg, pw = Math.min(400, w - 30), ph = 150 + m.got.length * 52, x = (w - pw) / 2, y = Math.max(20, (h - ph) / 2);
        ctx.fillStyle = "rgba(3,7,5,.7)"; ctx.fillRect(0, 0, w, h);
        GG.light(ctx, w / 2, y + 40, 160, "rgb(253,224,71)", 0.25);
        panel(x, y, pw, ph, "rgba(20,30,18,.97)", "#fbbf24");
        U.text(ctx, "{chest} Treasure!", w / 2, y + 34, 24, "#fde047", "center", 800);
        m.got.forEach((info, i) => { ICONS.draw(ctx, info.icon, x + 40, y + 84 + i * 52, 36); U.text(ctx, info.name, x + 70, y + 74 + i * 52, 16, "#fff", "left", 800); U.text(ctx, info.tag || info.desc, x + 70, y + 94 + i * 52, 12, info.col, "left", 700); });
        U.text(ctx, `+${m.ac} {acorn}`, w / 2, y + ph - 62, 15, "#fbbf24", "center", 800);
        button(w / 2 - 80, y + ph - 46, 160, 38, "Continue", () => { if (m.t > 0.4) state = "run"; }, { primary: 1, size: 15 });
      }
      function drawPause() {
        const w = W(), h = H(), pw = Math.min(340, w - 30), ph = 330, x = (w - pw) / 2, y = (h - ph) / 2;
        ctx.fillStyle = "rgba(3,7,5,.75)"; ctx.fillRect(0, 0, w, h); panel(x, y, pw, ph);
        U.text(ctx, "Paused", w / 2, y + 36, 26, "#fff", "center", 800);
        U.text(ctx, `${fmt(R.t)} · Lv ${R.lvl} · ${R.kills} defeated`, w / 2, y + 64, 13, "#9ca3af", "center", 600);
        const yy = y + 86;
        const items = [...R.weapons.map(x => "{" + WEAPONS[x.id].icon + "}" + (WEAPONS[x.id].evolved ? "★" : x.lv)), ...R.passives.map(x => "{" + PASSIVES[x.id].icon + "}" + x.lv)];
        U.text(ctx, items.join("  "), w / 2, yy + 12, 15, "#e5e7eb", "center", 700);
        button(x + 30, y + 130, pw - 60, 46, "Resume", () => state = "run", { primary: 1 });
        button(x + 30, y + 186, pw - 60, 42, save.sound ? "{sound} Sound on" : "{mute} Sound off", toggleSound, { size: 15 });
        button(x + 30, y + 238, pw - 60, 42, "Give up run", () => endRun(false), { size: 15 });
        U.text(ctx, "Press P to resume", w / 2, y + ph - 18, 11, "#6b7280", "center", 500);
      }
      function drawOver(t) {
        const w = W(), h = H(), pw = Math.min(420, w - 30), ph = 360, x = (w - pw) / 2, y = Math.max(16, (h - ph) / 2);
        ctx.fillStyle = `rgba(3,7,5,${Math.min(0.8, overT)})`; ctx.fillRect(0, 0, w, h);
        panel(x, y, pw, ph, "rgba(10,18,12,.97)", R.won ? "#86efac" : "rgba(248,113,113,.5)");
        U.text(ctx, R.won ? "{sprout} Victory!" : "Overrun…", w / 2, y + 40, 30, R.won ? "#86efac" : "#fca5a5", "center", 800);
        U.text(ctx, R.won ? "You held back the smog and restored the grove." : "The smog took the grove this time.", w / 2, y + 72, 13, "#c9d6cd", "center", 500);
        const stats = [["Survived", fmt(R.t)], ["Level", R.lvl], ["Defeated", R.kills], ["Score", score().toLocaleString()]];
        stats.forEach(([k, v], i) => { const cx = x + pw / 4 + (i % 2) * pw / 2, cy = y + 112 + Math.floor(i / 2) * 50; U.text(ctx, String(v), cx, cy, 22, "#fff", "center", 800); U.text(ctx, k, cx, cy + 20, 11, "#9ca3af", "center", 600); });
        U.text(ctx, `+${R.earned} acorns  (total ${save.acorns} {acorn})`, w / 2, y + 222, 15, "#fbbf24", "center", 800);
        if (overT > 0.8) {
          button(x + 24, y + 248, pw - 48, 44, "Play again", playAgain, { primary: 1 });
          button(x + 24, y + 302, (pw - 58) / 2, 40, "{sprout} Grove", () => { state = "menu"; menuSub = "shop"; focus = 0; }, { size: 15 });
          button(x + 34 + (pw - 58) / 2, y + 302, (pw - 58) / 2, 40, "Menu", () => { state = "menu"; menuSub = "main"; focus = 0; }, { size: 15 });
        }
      }
      function drawMenu(t, dt) {
        const w = W(), h = H();
        ctx.save(); ctx.scale(1 / ZOOM, 1 / ZOOM); drawWorld(t, dt); ctx.restore();
        // ambient: drifting creatures in background
        for (let i = 0; i < 14; i++) { const ty = ["blob", "bat", "slug", "imp"][i % 4], sp = enemySprite(ty), a = t * 0.15 + i / 14 * TAU, rr = Math.max(w, h) * 0.42 + (i % 3) * 20; ctx.globalAlpha = 0.65; ctx.drawImage(sp, w / 2 + Math.cos(a) * rr - sp.width / 4, h / 2 + Math.sin(a) * rr * 0.6 - sp.height / 4, sp.width / 2, sp.height / 2); }
        ctx.globalAlpha = 1;
        ctx.fillStyle = "rgba(3,7,5,.55)"; ctx.fillRect(0, 0, w, h);
        GG.vignette(ctx, w, h, 0.6);
        U.text(ctx, `{acorn} ${save.acorns}`, w - 16, Math.max(26, 30), 17, "#fbbf24", "right", 800);
        if (menuSub === "main") {
          const ty = Math.max(70, h * 0.2);
          GG.light(ctx, w / 2, ty, 200, "rgb(74,222,128)", 0.18);
          ctx.font = `400 ${Math.min(76, w / 6.4)}px "Lilita One", "Space Grotesk", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
          ctx.strokeStyle = "#052e16"; ctx.lineWidth = 10; ctx.strokeText("SMOGBLOOM", w / 2, ty); ctx.fillStyle = "#86efac"; ctx.fillText("SMOGBLOOM", w / 2, ty);
          U.text(ctx, "Survive the smog. Restore the grove.", w / 2, ty + 40, Math.min(16, w / 26), "#c9d6cd", "center", 500);
          spirit(ctx, w / 2, ty + 100, t, save.char, true, 1, 2.2);
          const bw = Math.min(300, w - 40), bx = (w - bw) / 2; let by = ty + 150;
          button(bx, by, bw, 52, "{play} Start run", startRun, { primary: 1, size: 20 });
          button(bx, by + 62, bw, 44, `Spirit: ${CHARS[save.char].name}`, () => { menuSub = "chars"; focus = 0; });
          button(bx, by + 116, bw, 44, "{sprout} Grove upgrades", () => { menuSub = "shop"; focus = 0; });
          button(bx, by + 170, bw, 40, save.sound ? "{sound} Sound on" : "{mute} Sound off", toggleSound, { size: 15 });
          const b = save.best;
          U.text(ctx, b.time ? `Best: ${fmt(b.time)} survived · Lv ${b.level} · ${b.kills} defeated${b.wins ? ` · ${b.wins} win${b.wins > 1 ? "s" : ""}` : ""}` : "Tip: max a weapon and own its partner upgrade to evolve it", w / 2, Math.min(h - 20, by + 232), 12, "#9ca3af", "center", 500);
        } else if (menuSub === "chars") {
          U.text(ctx, "Choose your spirit", w / 2, 40, 26, "#fff", "center", 800);
          const ids = Object.keys(CHARS), cols = w > 760 ? 3 : w > 600 ? 2 : 1, cw = Math.min(cols === 1 ? 460 : 300, (w - 30 - (cols - 1) * 12) / cols), chh = cols === 1 ? Math.min(124, (h - 134) / ids.length - 10) : 144;
          const x0 = (w - (cols * cw + (cols - 1) * 12)) / 2;
          ids.forEach((id, i) => {
            const c = CHARS[id], x = x0 + (i % cols) * (cw + 12), y = 70 + Math.floor(i / cols) * (chh + 10), own = save.chars[id], cur = save.char === id;
            const act = () => { if (own) { save.char = id; store(save); } else if (save.acorns >= c.cost) { save.acorns -= c.cost; save.chars[id] = 1; save.char = id; store(save); sfx.chest(); } };
            btn(x, y, cw, chh, act); const sel = ui.filter(b => !b.noFocus).length - 1 === focus;
            panel(x, y, cw, chh, cur ? "rgba(22,50,30,.95)" : "rgba(10,18,12,.9)", sel ? "#fde047" : cur ? "#4ade80" : "rgba(255,255,255,.1)");
            spirit(ctx, x + 36, y + 46, t, id, false, 1, 1.5);
            if (!own) { ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.beginPath(); ctx.arc(x + 36, y + 46, 24, 0, 7); ctx.fill(); ICONS.draw(ctx, "lock", x + 36, y + 46, 26); }
            U.text(ctx, `${c.name} {${WEAPONS[c.weapon].icon}}`, x + 70, y + 22, 17, "#fff", "left", 800);
            wrap(c.desc, x + 70, y + 44, cw - 80, 11.5, "#c9d6cd", 1.25, "left");
            U.text(ctx, cur ? "✓ Selected" : own ? "Tap to select" : `Unlock · ${c.cost} {acorn}`, x + 70, y + chh - 14, 12, cur ? "#4ade80" : own ? "#9ca3af" : save.acorns >= c.cost ? "#fbbf24" : "#6b7280", "left", 800);
          });
          const rows = Math.ceil(ids.length / cols);
          button(w / 2 - 80, Math.min(h - 54, 80 + rows * (chh + 10)), 160, 42, "← Back", () => { menuSub = "main"; focus = 0; }, { size: 15 });
        } else {
          U.text(ctx, "{sprout} Grove upgrades", w / 2, 40, 26, "#fff", "center", 800);
          U.text(ctx, "Permanent bonuses for every run", w / 2, 64, 13, "#9ca3af", "center", 500);
          const cols = w > 780 ? 3 : w > 600 ? 2 : 1, cw = Math.min(cols === 1 ? 460 : 290, (w - 24 - (cols - 1) * 10) / cols), chh = cols === 1 ? Math.min(60, (h - 144) / SHOP.length - 8) : 66;
          const x0 = (w - (cols * cw + (cols - 1) * 10)) / 2, y0 = 84;
          SHOP.forEach(([id, icon, name, desc, max, base], i) => {
            const lv = save.up[id] || 0, cost = Math.round(base * (1 + lv * 0.8)), x = x0 + (i % cols) * (cw + 10), y = y0 + Math.floor(i / cols) * (chh + 8), maxed = lv >= max;
            btn(x, y, cw, chh, () => { if (!maxed && save.acorns >= cost) { save.acorns -= cost; save.up[id] = lv + 1; store(save); sfx.pick(); } });
            const sel = ui.filter(b => !b.noFocus).length - 1 === focus;
            panel(x, y, cw, chh, "rgba(10,18,12,.9)", sel ? "#fde047" : "rgba(255,255,255,.1)");
            ICONS.draw(ctx, icon, x + 25, y + chh / 2, 30);
            U.text(ctx, name, x + 46, y + (cols === 1 ? 18 : 20), 14, "#fff", "left", 800);
            U.text(ctx, desc, x + 46, y + (cols === 1 ? 36 : 40), 11, "#9ca3af", "left", 500);
            for (let k = 0; k < max; k++) { ctx.fillStyle = k < lv ? "#4ade80" : "rgba(255,255,255,.15)"; ctx.fillRect(x + 46 + k * 11, y + chh - 9, 8, 4); }
            U.text(ctx, maxed ? "MAX" : `${cost} {acorn}`, x + cw - 10, y + chh / 2, 13, maxed ? "#4ade80" : save.acorns >= cost ? "#fbbf24" : "#6b7280", "right", 800);
          });
          const rows = Math.ceil(SHOP.length / cols);
          button(w / 2 - 80, Math.min(h - 50, y0 + rows * (chh + 8) + 8), 160, 40, "← Back", () => { menuSub = "main"; focus = 0; }, { size: 15 });
        }
      }

      /* ---------- main loop ---------- */
      api.loop((dt, t) => {
        time += dt; ui = []; PORTAL.gameplay(state === "run" || state === "level" || state === "chest"); let skipNav = false;
        if (banner) banner.t -= dt;
        if (state === "run") {
          if (pressed("p", "enter")) { state = "pause"; focus = 0; skipNav = true; }
          else updateRun(dt);
        } else if (state === "level") { cardT += dt; if (pressed("1")) pickCard(0); if (pressed("2")) pickCard(1); if (pressed("3")) pickCard(2); if (pressed("4")) pickCard(3); if (pressed("r", "k")) reroll(); }
        else if (state === "chest") chestMsg.t += dt;
        else if (state === "over") overT += dt;
        else if (state === "pause" && pressed("p")) { state = "run"; skipNav = true; }
        if (pressed("m")) toggleSound();
        ctx.clearRect(0, 0, W(), H());
        if (state === "menu") drawMenu(t, dt);
        else {
          drawRun(t, state === "run" ? dt : 0);
          if (state === "level") drawLevel(t);
          if (state === "chest") drawChest(t);
          if (state === "pause") drawPause();
          if (state === "over") drawOver(t);
          if (state === "ad") { ctx.fillStyle = "rgba(3,7,5,.85)"; ctx.fillRect(0, 0, W(), H()); U.text(ctx, "Next run starting…", W() / 2, H() / 2, 20, "#c9d6cd", "center"); }
        }
        if (state !== "run" && !skipNav) navKeys();
        if (state === "menu" && pressed("shift") && menuSub !== "main") { menuSub = "main"; focus = 0; }
        prev = Object.assign({}, keys);
      });
      if (!save.runs) startRun(); // new players land straight in the action
      return { resize: setZoom, destroy() { offPtr(); document.removeEventListener("visibilitychange", onVis); } };
    }
  });
})();
