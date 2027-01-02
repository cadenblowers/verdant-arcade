/* Rootbound — a roguelike deckbuilder (in the spirit of Slay the Spire).
 * Climb a branching map through two acts of polluted wilds. Fight with cards,
 * build your deck, collect relics, beat both bosses. Runs autosave on the map.
 * Fills the screen in any orientation; works with touch, mouse, keyboard and controller. */
(function () {
  const U = GG.util, TAU = Math.PI * 2;
  const SAVE = "va_rootbound";
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------------- cards ----------------
   * t: atk | skill | power   tg: enemy | all | self   r: basic | common | uncommon | rare
   * v: [base, upgraded] numbers used by d() (description) and p() (play) */
  const C = {
    lash: { n: "Thorn Lash", i: "🌿", c: 1, t: "atk", tg: "enemy", r: "basic", v: [6, 9], d: v => `Deal ${v} damage.`, p: (G, e, v) => G.hit(e, v) },
    bark: { n: "Bark Shield", i: "🪵", c: 1, t: "skill", tg: "self", r: "basic", v: [5, 8], d: v => `Gain ${v} Block.`, p: (G, e, v) => G.block(v) },
    snare: { n: "Root Snare", i: "🌱", c: 2, t: "atk", tg: "enemy", r: "basic", v: [8, 10], d: (v, u) => `Deal ${v} damage. Apply ${u ? 3 : 2} Vulnerable.`, p: (G, e, v, u) => { G.hit(e, v); G.apply(e, "vuln", u ? 3 : 2); } },
    sweep: { n: "Briar Sweep", i: "🌾", c: 1, t: "atk", tg: "all", r: "common", v: [7, 10], d: v => `Deal ${v} damage to ALL enemies.`, p: (G, e, v) => G.hitAll(v) },
    volley: { n: "Pine Volley", i: "🌲", c: 1, t: "atk", tg: "enemy", r: "common", v: [3, 4], d: v => `Deal ${v} damage 3 times.`, p: (G, e, v) => G.hit(e, v, 3) },
    vine: { n: "Vine Whip", i: "🪢", c: 1, t: "atk", tg: "enemy", r: "common", v: [8, 11], d: v => `Deal ${v} damage. Draw 1 card.`, p: (G, e, v) => { G.hit(e, v); G.draw(1); } },
    nettle: { n: "Nettle Sting", i: "🐝", c: 1, t: "atk", tg: "enemy", r: "common", v: [4, 6], d: (v, u) => `Deal ${v} damage. Apply ${u ? 6 : 4} Blight.`, p: (G, e, v, u) => { G.hit(e, v); G.apply(e, "blight", u ? 6 : 4); } },
    spore: { n: "Spore Cloud", i: "🍄", c: 1, t: "skill", tg: "all", r: "common", v: [3, 5], d: v => `Apply ${v} Blight to ALL enemies.`, p: (G, e, v) => G.applyAll("blight", v) },
    hedge: { n: "Hedge Wall", i: "🌳", c: 1, t: "skill", tg: "self", r: "common", v: [7, 9], d: v => `Gain ${v} Block. Next turn, gain ${v} Block.`, p: (G, e, v) => { G.block(v); G.me.next += v; } },
    compost: { n: "Compost", i: "♻️", c: 1, t: "skill", tg: "self", r: "common", v: [6, 9], d: v => `Gain ${v} Block. Draw 1 card.`, p: (G, e, v) => { G.block(v); G.draw(1); } },
    haze: { n: "Pollen Haze", i: "🌼", c: 1, t: "skill", tg: "all", r: "common", v: [2, 3], d: (v, u) => `Apply ${v} Weak to ALL enemies. Gain ${u ? 6 : 4} Block.`, p: (G, e, v, u) => { G.applyAll("weak", v); G.block(u ? 6 : 4); } },
    rustle: { n: "Rustle", i: "🍃", c: 0, t: "skill", tg: "self", r: "common", v: [2, 3], d: v => `Draw ${v} cards.`, p: (G, e, v) => G.draw(v) },
    oak: { n: "Falling Oak", i: "🪓", c: 2, t: "atk", tg: "enemy", r: "uncommon", v: [18, 24], d: v => `Deal ${v} damage.`, p: (G, e, v) => G.hit(e, v) },
    ironbark: { n: "Ironbark", i: "🛡️", c: 2, t: "skill", tg: "self", r: "uncommon", v: [13, 17], d: v => `Gain ${v} Block.`, p: (G, e, v) => G.block(v) },
    sap: { n: "Sap Rush", i: "💧", c: 0, t: "skill", tg: "self", r: "uncommon", x: 1, v: [1, 2], d: v => `Gain ${v} Energy. Exhaust.`, p: (G, e, v) => G.energy(v) },
    photo: { n: "Photosynthesis", i: "☀️", c: 1, t: "power", tg: "self", r: "uncommon", v: [2, 3], d: v => `Gain ${v} Strength.`, p: (G, e, v) => G.me.str += v },
    thornmail: { n: "Thornmail", i: "🌵", c: 1, t: "power", tg: "self", r: "uncommon", v: [3, 5], d: v => `Gain ${v} Thorns (attackers take ${v} damage).`, p: (G, e, v) => G.me.thorns += v },
    mycel: { n: "Mycelium", i: "🕸️", c: 1, t: "power", tg: "self", r: "uncommon", v: [2, 3], d: v => `At the start of your turn, apply ${v} Blight to ALL enemies.`, p: (G, e, v) => G.me.mycel += v },
    bloom: { n: "Fungal Bloom", i: "🌸", c: 1, t: "skill", tg: "enemy", r: "uncommon", x: 1, v: [2, 3], d: (v, u) => `${u ? "Triple" : "Double"} an enemy's Blight. Exhaust.`, p: (G, e, v) => { e.blight *= v; G.pop(e, `Blight ×${v}`, "#a3e635"); } },
    wild: { n: "Wild Growth", i: "🌿", c: 1, t: "atk", tg: "enemy", r: "uncommon", v: [0, 0], d: (v, u) => `Deal damage equal to your Block${u ? " +5" : ""}.`, p: (G, e, v, u) => G.hit(e, G.me.block + (u ? 5 : 0)) },
    regrow: { n: "Regrow", i: "💚", c: 1, t: "skill", tg: "self", r: "uncommon", x: 1, v: [5, 8], d: v => `Heal ${v} HP. Exhaust.`, p: (G, e, v) => G.heal(v) },
    storm: { n: "Thunderhead", i: "🌩️", c: 2, t: "atk", tg: "all", r: "rare", v: [12, 16], d: v => `Deal ${v} damage to ALL enemies. Apply 1 Vulnerable to ALL.`, p: (G, e, v) => { G.hitAll(v); G.applyAll("vuln", 1); } },
    overgrow: { n: "Overgrowth", i: "🌳", c: 2, t: "power", tg: "self", r: "rare", v: [1, 1], d: (v, u) => `At the start of each turn, gain 1 Strength.${u ? " Costs 1." : ""}`, cu: 1, p: (G, e, v) => G.me.grow += 1 },
    canopy: { n: "Canopy", i: "🌴", c: 3, t: "skill", tg: "self", r: "rare", v: [30, 40], d: v => `Gain ${v} Block.`, p: (G, e, v) => G.block(v) },
    rot: { n: "Deep Rot", i: "☠️", c: 2, t: "skill", tg: "enemy", r: "rare", v: [12, 16], d: v => `Apply ${v} Blight.`, p: (G, e, v) => G.apply(e, "blight", v) },
    wolf: { n: "Wolf Pack", i: "🐺", c: 2, t: "atk", tg: "enemy", r: "rare", v: [5, 6], d: v => `Deal ${v} damage 4 times. Gain 1 Strength.`, p: (G, e, v) => { G.hit(e, v, 4); G.me.str += 1; } }
  };
  const POOL = r => Object.keys(C).filter(k => C[k].r === r);
  const cost = c => (c.u && C[c.id].cu != null ? C[c.id].cu : C[c.id].c);
  const cname = c => C[c.id].n + (c.u ? "+" : "");
  const cdesc = c => C[c.id].d(C[c.id].v[c.u ? 1 : 0], c.u) + (C[c.id].x ? "" : "");

  /* ---------------- relics ---------------- */
  const RELICS = {
    dew: { n: "Dewdrop", i: "💧", d: "Heal 6 HP after each combat." },
    log: { n: "Hollow Log", i: "🪵", d: "Start each combat with 10 Block." },
    amber: { n: "Amber", i: "🟠", d: "Gain 1 extra Energy on your first turn." },
    jar: { n: "Firefly Jar", i: "🫙", d: "Draw 2 extra cards on your first turn." },
    pouch: { n: "Seed Pouch", i: "👝", d: "Gain 30% more gold." },
    moss: { n: "Mossy Stone", i: "🪨", d: "Start each combat with 3 Thorns." },
    sac: { n: "Spore Sac", i: "🦠", d: "Start each combat by applying 2 Blight to ALL enemies." },
    pebble: { n: "Whet Pebble", i: "🔹", d: "Your first Attack each combat deals double damage." },
    leaf: { n: "Golden Leaf", i: "🍂", d: "+10 Max HP." },
    barrel: { n: "Rain Barrel", i: "🛢️", d: "At the end of your turn, if you have no Block, gain 5 Block." },
    fang: { n: "Wolf Fang", i: "🦷", d: "When an enemy dies, gain 1 Energy and draw 1 card." },
    owl: { n: "Owl Feather", i: "🪶", d: "Resting heals 15% more." },
    toad: { n: "Toadstool", i: "🍄", d: "Blight you apply is increased by 1." },
    acorn: { n: "Mighty Acorn", i: "🌰", d: "Start each combat with 1 Strength." },
    // boss relics
    sun: { n: "Sun Crystal", i: "🔆", d: "+1 Energy every turn.", boss: 1 },
    storm: { n: "Storm Seed", i: "🌀", d: "Draw 1 extra card every turn.", boss: 1 },
    heart: { n: "Ancient Heartwood", i: "❤️‍🔥", d: "+1 Energy every turn. Lose 8 Max HP.", boss: 1 }
  };
  const COMMON_RELICS = Object.keys(RELICS).filter(k => !RELICS[k].boss && k !== "dew");

  /* ---------------- enemies ----------------
   * m(e, turn) returns the intent: {a: dmg, x: times, b: block, s: str, w: weak, v: vuln, bl: blight, sum: type, txt} */
  const E = {
    wisp: { n: "Smog Wisp", hp: [20, 25], art: "wisp", m: (e, t) => t % 3 === 2 ? { w: 1, a: 3, txt: "Choke" } : { a: 6 } },
    slime: { n: "Oil Slime", hp: [26, 31], art: "slime", m: (e, t) => t % 2 ? { a: 4, w: 1, txt: "Smear" } : { a: 9 } },
    rat: { n: "Trash Rat", hp: [11, 14], art: "rat", m: (e, t) => (t + e.seed) % 3 === 0 ? { a: 7 } : { a: 3, x: 2 } },
    boar: { n: "Sludge Boar", hp: [38, 44], art: "boar", m: (e, t) => t % 2 ? { b: 8, s: 1, txt: "Snort" } : { a: 12 } },
    drone: { n: "Toxic Drone", hp: [28, 33], art: "drone", m: (e, t) => t % 2 ? { a: 9 } : { bl: 3, a: 4, txt: "Spray" } },
    brute: { n: "Chainsaw Brute", hp: [52, 58], art: "brute", m: (e, t) => t % 3 === 1 ? { a: 7, x: 2 } : t % 3 === 2 ? { b: 10, s: 2, txt: "Rev" } : { a: 15 } },
    golem: { n: "Tar Golem", hp: [66, 74], art: "golem", m: (e, t) => t % 2 ? { a: 14 } : { b: 14, txt: "Harden" } },
    bag: { n: "Plastic Wraith", hp: [15, 18], art: "bag", m: (e, t) => (t + e.seed) % 2 ? { a: 6 } : { v: 1, a: 3, txt: "Smother" } },
    // elites
    dozer: { n: "Bulldozer", hp: [82, 88], art: "dozer", elite: 1, m: (e, t) => [{ a: 14 }, { b: 10, a: 6 }, { s: 3, txt: "Rev engine" }, { a: 8, x: 2 }][t % 4] },
    poacher: { n: "Poacher", hp: [62, 68], art: "poacher", elite: 1, m: (e, t) => [{ v: 2, a: 6, txt: "Aim" }, { a: 5, x: 3 }, { a: 12 }][t % 3] },
    clear: { n: "Clearcutter", hp: [140, 150], art: "dozer", elite: 1, m: (e, t) => [{ a: 10, x: 2 }, { b: 18, s: 2, txt: "Sharpen" }, { a: 24 }, { w: 2, v: 2, txt: "Roar" }][t % 4] },
    queen: { n: "Smog Queen", hp: [110, 120], art: "queen", elite: 1, m: (e, t) => [{ sum: "wisp", txt: "Summon" }, { a: 8, x: 2 }, { bl: 4, w: 1, txt: "Miasma" }, { a: 18 }][t % 4] },
    // bosses
    titan: { n: "Smokestack Titan", hp: [170, 170], art: "titan", boss: 1, m: (e, t) => [{ s: 3, b: 12, txt: "Stoke" }, { a: 11 }, { w: 2, a: 5, txt: "Belch smog" }, { a: 6, x: 3 }][t % 4] },
    tide: { n: "The Black Tide", hp: [320, 320], art: "tide", boss: 1, m: (e, t) => e.hp < e.mhp / 2 && !e.rage ? (e.rage = 1, { s: 4, b: 20, txt: "Surge!" }) : [{ a: 9, x: 3 }, { bl: 5, a: 8, txt: "Oil spill" }, { sum: "slime", b: 10, txt: "Spawn" }, { a: 28 }][t % 4] }
  };
  const ENC = {
    1: { easy: [["wisp"], ["slime"], ["rat", "rat"]], hard: [["wisp", "rat"], ["boar"], ["slime", "rat"], ["wisp", "wisp"], ["rat", "rat", "rat"]], elite: [["dozer"], ["poacher"]], boss: ["titan"] },
    2: { easy: [["drone", "bag"], ["brute"], ["bag", "bag", "bag"]], hard: [["golem"], ["brute", "bag"], ["drone", "drone"], ["golem", "bag"], ["drone", "brute"]], elite: [["clear"], ["queen", "wisp"]], boss: ["tide"] }
  };
  const EVENTS = [
    { t: "Polluted Spring", d: "A spring bubbles with black oil. Beneath the slick, something glitters.", o: [["Reach in (lose 7 HP, gain a rare card)", R => { R.hp -= 7; return { card: pick(POOL("rare")) }; }], ["Clean the spring (heal 12 HP)", R => { R.hp = Math.min(R.mhp, R.hp + 12); }]] },
    { t: "Abandoned Campsite", d: "Litter everywhere and a torn tent flapping in the wind.", o: [["Pick up the litter (+45 gold)", R => { R.gold += 45; }], ["Search the tent (lose 8 HP, gain a relic)", R => { R.hp -= 8; return { relic: 1 }; }]] },
    { t: "Ancient Tree", d: "A thousand-year-old oak hums with quiet power.", o: [["Rest in its shade (heal 15 HP)", R => { R.hp = Math.min(R.mhp, R.hp + 15); }], ["Carve a rune (upgrade 2 random cards)", R => { shuffle(R.deck.filter(c => !c.u)).slice(0, 2).forEach(c => c.u = true); }]] },
    { t: "Trapped Fox", d: "A fox is tangled in fishing line, eyes wide.", o: [["Free it (lose 5 HP, +6 Max HP)", R => { R.hp -= 5; R.mhp += 6; R.hp += 6; }], ["Leave quietly", R => {}]] },
    { t: "Mushroom Ring", d: "Glowing mushrooms circle a mossy clearing.", o: [["Eat one (+8 Max HP, add a curse-free Rustle)", R => { R.mhp += 8; R.hp += 8; R.deck.push({ id: "rustle", u: false }); }], ["Pick them for later (+1 Regrow card)", R => { R.deck.push({ id: "regrow", u: false }); }]] }
  ];

  /* ---------------- art ---------------- */
  function enemyArt(c, art, s, t, flash) {
    c.save(); c.scale(s, s);
    const F = col => flash ? "#fff" : col;
    const eyes = (x, y, r, col = "#fca5a5") => { c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x - r, y, r * 0.7, r * 0.8, 0, 0, 7); c.ellipse(x + r, y, r * 0.7, r * 0.8, 0, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x - r * 0.85, y + 1, r * 0.35, 0, 7); c.arc(x + r * 0.85, y + 1, r * 0.35, 0, 7); c.fill(); c.strokeStyle = "#111"; c.lineWidth = 2; c.beginPath(); c.moveTo(x - r * 1.7, y - r * 1.2); c.lineTo(x - r * 0.3, y - r * 0.7); c.moveTo(x + r * 1.7, y - r * 1.2); c.lineTo(x + r * 0.3, y - r * 0.7); c.stroke(); };
    const b = Math.sin(t * 3) * 3;
    switch (art) {
      case "wisp": { c.translate(0, b); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t; c.fillStyle = F(i % 2 ? "#6b6480" : "#857d99"); c.beginPath(); c.arc(Math.cos(a) * 18, -40 + Math.sin(a) * 14, 22, 0, 7); c.fill(); } c.fillStyle = F("#9a92ad"); c.beginPath(); c.arc(0, -42, 26, 0, 7); c.fill(); eyes(0, -44, 7); break; }
      case "slime": { const sq = 1 + Math.sin(t * 4) * 0.05; c.scale(1 / sq, sq); const g = c.createLinearGradient(0, -60, 0, 0); g.addColorStop(0, F("#3f3f46")); g.addColorStop(1, F("#09090b")); c.fillStyle = g; c.beginPath(); c.moveTo(-40, 0); c.quadraticCurveTo(-44, -60, 0, -62); c.quadraticCurveTo(44, -60, 40, 0); c.closePath(); c.fill(); if (!flash) { c.globalAlpha = 0.35; const s2 = c.createLinearGradient(-30, 0, 30, 0); ["#a855f7", "#38bdf8", "#4ade80", "#facc15"].forEach((cc, i) => s2.addColorStop(i / 3, cc)); c.fillStyle = s2; c.beginPath(); c.ellipse(-6, -42, 22, 6, -0.2, 0, 7); c.fill(); c.globalAlpha = 1; } eyes(0, -30, 7, "#fde047"); break; }
      case "rat": { c.translate(0, Math.abs(b)); c.fillStyle = F("#57534e"); c.beginPath(); c.ellipse(0, -18, 26, 16, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(-24, -24, 12, 10, 0, 0, 7); c.fill(); c.fillStyle = F("#a8a29e"); c.beginPath(); c.arc(-28, -34, 6, 0, 7); c.fill(); c.strokeStyle = F("#a8a29e"); c.lineWidth = 3; c.beginPath(); c.moveTo(24, -16); c.quadraticCurveTo(44, -10, 40, -30); c.stroke(); c.fillStyle = F("#94a3b8"); c.fillRect(-4, -36, 16, 10); c.fillStyle = "#f87171"; c.beginPath(); c.arc(-28, -26, 3, 0, 7); c.fill(); break; }
      case "boar": { c.fillStyle = F("#44403c"); c.beginPath(); c.ellipse(0, -32, 46, 30, 0, 0, 7); c.fill(); c.fillStyle = F("#292524"); c.beginPath(); c.ellipse(-40, -34, 18, 16, 0, 0, 7); c.fill(); c.fillStyle = F("#fef3c7"); c.beginPath(); c.moveTo(-50, -26); c.lineTo(-62, -40); c.lineTo(-48, -32); c.fill(); c.fillStyle = F("#1c1917"); [-30, -10, 14, 32].forEach(x => c.fillRect(x, -6, 8, 8)); c.fillStyle = "#f97316"; c.beginPath(); c.arc(-42, -40, 3, 0, 7); c.fill(); if (!flash) { c.fillStyle = "rgba(34,197,94,.4)"; c.beginPath(); c.ellipse(10, -50, 20, 7, 0.2, 0, 7); c.fill(); } break; }
      case "drone": { c.translate(0, -50 + b * 2); c.fillStyle = F("#475569"); U.rr(c, -28, -12, 56, 24, 8); c.fill(); c.fillStyle = F("#334155"); c.fillRect(-48, -16, 96, 5); const sp = t * 40; c.fillStyle = "rgba(203,213,225,.6)"; [-44, 44].forEach(x => { c.beginPath(); c.ellipse(x, -18, 16 * Math.abs(Math.cos(sp)), 3, 0, 0, 7); c.fill(); }); c.fillStyle = "#a3e635"; c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill(); c.fillStyle = F("#84cc16"); c.beginPath(); c.moveTo(-10, 12); c.lineTo(10, 12); c.lineTo(4, 22); c.lineTo(-4, 22); c.fill(); break; }
      case "brute": { c.fillStyle = F("#7f1d1d"); U.rr(c, -34, -84, 68, 70, 10); c.fill(); c.fillStyle = F("#991b1b"); U.rr(c, -26, -76, 52, 24, 6); c.fill(); c.fillStyle = "#fde047"; c.fillRect(-16, -68, 10, 5); c.fillRect(6, -68, 10, 5); c.fillStyle = F("#1c1917"); c.fillRect(-26, -14, 18, 14); c.fillRect(8, -14, 18, 14); c.fillStyle = F("#d4d4d8"); U.rr(c, 30, -60, 46, 14, 6); c.fill(); c.fillStyle = "#71717a"; for (let i = 0; i < 6; i++) c.fillRect(32 + i * 7 + (t * 60 % 7), -62, 3, 3); break; }
      case "golem": { c.fillStyle = F("#1c1917"); c.beginPath(); c.moveTo(-44, 0); c.lineTo(-50, -60); c.lineTo(-24, -96); c.lineTo(24, -96); c.lineTo(50, -60); c.lineTo(44, 0); c.closePath(); c.fill(); if (!flash) { c.fillStyle = "rgba(120,113,108,.5)"; c.beginPath(); c.ellipse(-12, -78, 16, 6, -0.3, 0, 7); c.fill(); } c.fillStyle = "#f97316"; c.beginPath(); c.arc(-14, -64, 5, 0, 7); c.arc(14, -64, 5, 0, 7); c.fill(); c.fillStyle = F("#292524"); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-30 + i * 30, 4 + Math.sin(t * 2 + i) * 2, 6, 0, 7); c.fill(); } break; }
      case "bag": { c.translate(0, -40 + b * 2); c.fillStyle = F("rgba(226,232,240,.85)"); c.beginPath(); c.moveTo(-24, -26); c.lineTo(-16, -36); c.lineTo(-8, -24); c.lineTo(8, -24); c.lineTo(16, -36); c.lineTo(24, -26); c.quadraticCurveTo(30, 10, 20 + Math.sin(t * 5) * 4, 30); c.lineTo(-20 + Math.sin(t * 5 + 1) * 4, 30); c.quadraticCurveTo(-30, 10, -24, -26); c.fill(); eyes(0, -6, 5, "#1e293b"); break; }
      case "dozer": { c.fillStyle = F("#1c1917"); U.rr(c, -60, -24, 120, 24, 12); c.fill(); c.fillStyle = F("#eab308"); U.rr(c, -50, -70, 80, 48, 8); c.fill(); c.fillStyle = F("#ca8a04"); U.rr(c, -40, -104, 44, 36, 6); c.fill(); c.fillStyle = "#7dd3fc"; c.fillRect(-34, -98, 32, 18); c.fillStyle = F("#a16207"); c.beginPath(); c.moveTo(30, -64); c.lineTo(70, -54); c.lineTo(74, -6); c.lineTo(36, -12); c.closePath(); c.fill(); break; }
      case "poacher": { c.fillStyle = F("#3f6212"); U.rr(c, -22, -80, 44, 60, 10); c.fill(); c.fillStyle = F("#fcd34d"); c.beginPath(); c.arc(0, -92, 16, 0, 7); c.fill(); c.fillStyle = F("#365314"); c.beginPath(); c.ellipse(0, -102, 22, 7, 0, 0, 7); c.fill(); c.fillRect(-12, -116, 24, 14); c.fillStyle = F("#1c1917"); c.fillRect(-16, -20, 12, 20); c.fillRect(4, -20, 12, 20); c.fillStyle = F("#44403c"); c.save(); c.translate(-10, -60); c.rotate(-0.25); c.fillRect(-46, -3, 60, 6); c.restore(); c.fillStyle = "#111"; c.fillRect(-6, -94, 4, 3); c.fillRect(3, -94, 4, 3); break; }
      case "queen": { c.translate(0, b); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 0.6; c.fillStyle = F(i % 2 ? "#3b3346" : "#4c4160"); c.beginPath(); c.arc(Math.cos(a) * 34, -60 + Math.sin(a) * 24, 28, 0, 7); c.fill(); } c.fillStyle = F("#5b4e73"); c.beginPath(); c.arc(0, -62, 32, 0, 7); c.fill(); c.fillStyle = "#c084fc"; c.beginPath(); c.moveTo(-20, -90); c.lineTo(-20, -106); c.lineTo(-8, -96); c.lineTo(0, -112); c.lineTo(8, -96); c.lineTo(20, -106); c.lineTo(20, -90); c.fill(); eyes(0, -62, 8, "#c084fc"); break; }
      case "titan": { c.fillStyle = F("#57534e"); U.rr(c, -60, -130, 120, 130, 12); c.fill(); if (!flash) { c.strokeStyle = "#44403c"; c.lineWidth = 3; for (let y = -110; y < 0; y += 22) { c.beginPath(); c.moveTo(-60, y); c.lineTo(60, y); c.stroke(); } } c.fillStyle = F("#292524"); c.fillRect(-18, -190, 36, 64); c.fillRect(30, -166, 22, 40); for (let i = 0; i < 4; i++) { const k = (t * 0.5 + i / 4) % 1; c.fillStyle = `rgba(120,113,108,${0.7 * (1 - k)})`; c.beginPath(); c.arc(Math.sin(k * 6 + i) * 12, -196 - k * 70, 14 + k * 26, 0, 7); c.fill(); } c.fillStyle = "#f97316"; c.beginPath(); c.arc(-24, -84, 9, 0, 7); c.arc(24, -84, 9, 0, 7); c.fill(); c.fillStyle = "#1c1917"; c.fillRect(-30, -54, 60, 10); break; }
      case "tide": { c.translate(0, b); const g = c.createLinearGradient(0, -170, 0, 0); g.addColorStop(0, F("#27272a")); g.addColorStop(1, F("#000")); c.fillStyle = g; c.beginPath(); c.moveTo(-90, 0); for (let i = 0; i <= 8; i++) { const x = -90 + i * 22.5; c.quadraticCurveTo(x - 10, -120 - Math.sin(t * 2 + i) * 20 - (i === 4 ? 50 : 0), x + 11, -100 - (i % 2) * 30); } c.lineTo(90, 0); c.closePath(); c.fill(); if (!flash) { c.globalAlpha = 0.3; c.fillStyle = "#a855f7"; c.beginPath(); c.ellipse(-20, -110, 40, 8, -0.2, 0, 7); c.fill(); c.globalAlpha = 1; } GG.light(c, -22, -120, 30, "rgb(239,68,68)", 0.8); GG.light(c, 22, -120, 30, "rgb(239,68,68)", 0.8); c.fillStyle = "#fecaca"; c.beginPath(); c.ellipse(-22, -120, 8, 5, 0.3, 0, 7); c.ellipse(22, -120, 8, 5, -0.3, 0, 7); c.fill(); break; }
    }
    c.restore();
  }
  const ART_H = { wisp: 80, slime: 64, rat: 44, boar: 64, drone: 90, brute: 90, golem: 100, bag: 80, dozer: 110, poacher: 120, queen: 120, titan: 200, tide: 180 };
  function warden(c, x, y, s, t, hurt) {
    c.save(); c.translate(x, y); c.scale(s, s);
    GG.shadow(c, 0, 0, 34, 9, 0.4);
    const b = Math.sin(t * 2) * 2;
    c.fillStyle = hurt ? "#fff" : "#166534"; c.beginPath(); c.moveTo(-26, 0); c.lineTo(-20, -70 + b); c.lineTo(20, -70 + b); c.lineTo(26, 0); c.closePath(); c.fill();
    c.fillStyle = hurt ? "#fff" : "#14532d"; c.beginPath(); c.moveTo(-20, -70 + b); c.quadraticCurveTo(0, -120 + b, 20, -70 + b); c.fill();
    c.fillStyle = "#fcd34d"; c.beginPath(); c.arc(0, -82 + b, 13, 0, 7); c.fill();
    c.fillStyle = "#14532d"; c.beginPath(); c.arc(0, -88 + b, 15, Math.PI, 0); c.fill();
    c.fillStyle = "#4ade80"; c.beginPath(); c.ellipse(10, -100 + b, 9, 4, -0.6, 0, 7); c.fill();
    c.fillStyle = "#111"; c.fillRect(2, -84 + b, 3, 3); c.fillRect(-6, -84 + b, 3, 3);
    c.strokeStyle = "#78350f"; c.lineWidth = 4; c.beginPath(); c.moveTo(30, 0); c.lineTo(30, -100 + b); c.stroke();
    GG.light(c, 30, -104 + b, 22, "rgb(134,239,172)", 0.6); c.fillStyle = "#bbf7d0"; c.beginPath(); c.arc(30, -104 + b, 6, 0, 7); c.fill();
    c.restore();
  }
  const TYPE_COL = { atk: ["#7f1d1d", "#f87171"], skill: ["#14532d", "#4ade80"], power: ["#4c1d95", "#c084fc"] };
  const RAR_COL = { basic: "#9ca3af", common: "#e5e7eb", uncommon: "#60a5fa", rare: "#fbbf24" };

  /* ---------------- map ---------------- */
  function makeMap() {
    const rows = 12, map = [];
    for (let r = 0; r < rows; r++) {
      const n = r === 0 ? 3 : r === rows - 1 ? 1 : rnd(2, 4);
      const row = [];
      for (let i = 0; i < n; i++) {
        let t;
        if (r === 0) t = "fight"; else if (r === rows - 1) t = "boss"; else if (r === rows - 2) t = "rest"; else if (r === 6) t = "chest";
        else { const x = Math.random(); t = x < 0.45 ? "fight" : x < 0.62 ? "event" : x < 0.74 && r >= 3 ? "elite" : x < 0.86 && r >= 4 ? "rest" : x < 0.95 && r >= 2 ? "shop" : "fight"; }
        row.push({ t, x: (i + 1) / (n + 1) + (r && r < rows - 1 ? (Math.random() - 0.5) * 0.08 : 0), next: [] });
      }
      map.push(row);
    }
    for (let r = 0; r < rows - 1; r++) {
      const a = map[r], b = map[r + 1];
      a.forEach((n, i) => { const j = Math.round(i / Math.max(1, a.length - 1) * (b.length - 1)); n.next.push(j); if (Math.random() < 0.45 && b.length > 1) { const k = Math.max(0, Math.min(b.length - 1, j + (Math.random() < 0.5 ? -1 : 1))); if (!n.next.includes(k)) n.next.push(k); } });
      b.forEach((n, j) => { if (!a.some(m => m.next.includes(j))) { let best = 0, bd = 9; a.forEach((m, i) => { const d = Math.abs(m.x - n.x); if (d < bd) { bd = d; best = i; } }); a[best].next.push(j); } });
    }
    return map;
  }
  const NODE = { fight: ["⚔️", "Battle"], elite: ["💀", "Elite"], event: ["❓", "Event"], rest: ["🔥", "Rest"], shop: ["🛒", "Shop"], chest: ["🎁", "Treasure"], boss: ["👑", "Boss"] };

  GG.registerGame({
    id: "rootbound", title: "Rootbound", category: "Strategy", tags: ["deckbuilder", "roguelike", "cards", "strategy", "turn-based"],
    desc: "A roguelike deckbuilder. Climb a branching map, battle polluters with cards, collect relics and build a deck strong enough to beat both bosses.",
    w: 960, h: 600, fill: 640, ownEsc: true, featured: true,
    howto: {
      goal: "Pick a path up the map. In battles, spend Energy to play cards: attacks hurt enemies, Block stops damage until your next turn, and powers last all fight. Icons above enemies show what they'll do next. After each win, add a card to your deck. Beat the boss at the top of each map; two acts to win.",
      touch: ["Tap a card to pick it up, then tap an enemy (or tap the card again for cards that don't need a target)", "You can also drag a card onto an enemy", "Tap End Turn when you're done", "Tap a map node to travel there"],
      keys: ["← → to choose a card, Space to play it (← → to aim, Space to confirm)", "E or Enter to end your turn, Shift to cancel", "V to view your deck"],
      pad: ["D-pad to choose cards and targets", "A to play / confirm, B to cancel", "RB or Start to end turn, Y to view deck"],
      tips: ["Vulnerable makes a target take 50% more damage; Weak makes it deal 25% less", "Blight deals damage at the start of the enemy's turn, then drops by 1", "Small, focused decks draw your best cards more often. Shops can remove cards", "Your run saves at every map node, so you can come back later"]
    },
    thumb(ctx, w, h, t) {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#0f1f17"); g.addColorStop(1, "#06100b"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      GG.motes(ctx, w, h, t, 10, "rgb(134,239,172)", { r: 5, a: 0.5 });
      const s = h / 260;
      warden(ctx, w * 0.2, h * 0.62, s * 0.9, t);
      ctx.save(); ctx.translate(w * 0.72, h * 0.62); enemyArt(ctx, "titan", s * 0.55, t); ctx.restore();
      ["lash", "snare", "storm"].forEach((id, i) => { ctx.save(); ctx.translate(w * 0.5 + (i - 1) * 40 * s, h * 0.92); ctx.rotate((i - 1) * 0.18); drawCard(ctx, { id, u: false }, -30 * s, -84 * s, 60 * s, 84 * s, false, true); ctx.restore(); });
    },
    create(canvas, ctx, api) {
      const fx = GG.FX(), keys = api.keys;
      let prev = {}, ui = [], focus = 0, time = 0, scene = "menu", R = null, B = null, overlay = null, msg = null, picker = null;
      const W = () => api.w, H = () => api.h;
      const pressed = (...k) => k.some(x => api.taps.has(x) || (keys[x] && !prev[x]));
      const meta = (() => { try { return Object.assign({ best: 0, wins: 0, runs: 0 }, JSON.parse(localStorage.getItem(SAVE + "_meta") || "{}")); } catch (e) { return { best: 0, wins: 0, runs: 0 }; } })();
      const saveMeta = () => { try { localStorage.setItem(SAVE + "_meta", JSON.stringify(meta)); } catch (e) {} };
      const saveRun = () => { try { if (R && !R.dead) localStorage.setItem(SAVE, JSON.stringify(R)); else localStorage.removeItem(SAVE); } catch (e) {} };
      const loadRun = () => { try { return JSON.parse(localStorage.getItem(SAVE) || "null"); } catch (e) { return null; } };
      const has = id => R && R.relics.includes(id);

      function newRun() {
        R = { act: 1, floor: 0, row: -1, col: -1, hp: 72, mhp: 72, gold: 99, deck: [], relics: ["dew"], map: makeMap(), kills: 0, dead: false };
        for (let i = 0; i < 5; i++) R.deck.push({ id: "lash", u: false });
        for (let i = 0; i < 4; i++) R.deck.push({ id: "bark", u: false });
        R.deck.push({ id: "snare", u: false });
        meta.runs++; saveMeta(); scene = "map"; focus = 0; saveRun();
      }
      const score = () => R ? (R.act - 1) * 12 * 25 + Math.max(0, R.row + 1) * 25 + R.kills * 10 + R.gold + (R.won ? 1500 : 0) : 0;
      function gameOver(won) {
        R.dead = true; R.won = won; meta.best = Math.max(meta.best, score()); if (won) meta.wins++; saveMeta(); saveRun();
        scene = "over"; focus = 0; overlay = null; GG.sfx(won ? "win" : "lose"); api.score(score()); api.over(score());
      }

      /* ---------- battle ---------- */
      function startBattle(kind) {
        const pool = ENC[R.act][kind === "boss" ? "boss" : kind === "elite" ? "elite" : R.row < 3 ? "easy" : "hard"];
        const ids = kind === "boss" ? [pool[0]] : pick(pool);
        B = { kind, enemies: [], draw: shuffle(R.deck.map((c, i) => ({ ...c, k: i }))), hand: [], disc: [], exh: [], turn: 0, me: { block: 0, str: 0, thorns: 0, mycel: 0, grow: 0, next: 0, vuln: 0, weak: 0, blight: 0 }, energy: 3, maxE: 3 + (has("sun") ? 1 : 0) + (has("heart") ? 1 : 0), q: [], busy: 0, sel: -1, aim: 0, drag: null, firstAtk: has("pebble"), hurtT: 0, pops: [], over: false, uid: 1000 };
        ids.forEach((id, i) => addEnemy(id, i, ids.length));
        if (has("log")) B.me.block = 10; if (has("moss")) B.me.thorns = 3; if (has("acorn")) B.me.str = 1;
        if (has("sac")) B.enemies.forEach(e => e.blight += 2);
        scene = "battle"; startTurn(true);
      }
      function addEnemy(id, i, n) {
        const d = E[id], hp = rnd(d.hp[0], d.hp[1]) + (R.act - 1) * 4;
        const e = { id, n: d.n, art: d.art, hp, mhp: hp, block: 0, str: 0, vuln: 0, weak: 0, blight: 0, turn: 0, seed: i, slot: i, hurtT: 0, dead: false, intent: null, elite: d.elite, boss: d.boss };
        e.intent = d.m(e, 0); B.enemies.push(e); return e;
      }
      function layout() {
        const w = W(), h = H(), port = h > w;
        const cw = Math.max(74, Math.min(port ? 116 : 128, (w - 30) / (port ? 5.2 : 6.2))), ch = cw * 1.42;
        const handY = h - ch - 8;
        const groundY = port ? Math.min(handY - 110, h * 0.52) : Math.min(handY - 30, h * 0.62);
        const px = port ? w * 0.17 : w * 0.22;
        const alive = B.enemies.filter(e => !e.dead), span = port ? w * 0.6 : w * 0.48, ex0 = port ? w * 0.38 : w * 0.46;
        alive.forEach((e, i) => { e.x = ex0 + span * ((i + 0.5) / alive.length); e.y = groundY; });
        const s = port ? Math.min(1.2, w / 440) : Math.min(1.15, h / 560);
        return { cw, ch, handY, groundY, px, s, port };
      }
      function startTurn(first) {
        const me = B.me; B.turn++;
        me.block = me.next; me.next = 0;
        if (me.grow) { me.str += me.grow; pop(null, `+${me.grow} Strength`, "#fca5a5"); }
        if (me.mycel) B.enemies.forEach(e => { if (!e.dead) e.blight += me.mycel + (has("toad") ? 1 : 0); });
        B.energy = B.maxE + (first && has("amber") ? 1 : 0);
        drawCards(5 + (first && has("jar") ? 2 : 0) + (has("storm") ? 1 : 0));
        B.sel = -1; B.phase = "player";
        if (me.blight > 0) { damageMe(me.blight, true); me.blight--; }
      }
      function drawCards(n) {
        for (let i = 0; i < n; i++) {
          if (B.hand.length >= 10) break;
          if (!B.draw.length) { if (!B.disc.length) break; B.draw = shuffle(B.disc); B.disc = []; }
          B.hand.push(B.draw.pop());
        }
      }
      function pop(target, s, c = "#fff") { const L = layout(); const x = target ? target.x : L.px, y = (target ? target.y : L.groundY) - 120 * L.s; fx.text(x, y, s, c, 18); }
      function dmgCalc(src, tgt, base) { let d = base + (src.str || 0); if (src.weak > 0) d *= 0.75; if (tgt.vuln > 0) d *= 1.5; return Math.max(0, Math.floor(d)); }
      function damageEnemy(e, d) {
        if (e.dead) return;
        const ab = Math.min(e.block, d); e.block -= ab; d -= ab;
        e.hp -= d; e.hurtT = 0.25; const L = layout(); GG.sfx(d > 0 ? "hit" : "build", { gap: 60 });
        fx.text(e.x + (Math.random() - 0.5) * 20, e.y - (ART_H[e.art] || 80) * L.s - 10, d > 0 ? String(d) : "Blocked", d > 0 ? "#fff" : "#93c5fd", d >= 15 ? 26 : 20);
        fx.burst({ x: e.x, y: e.y - 40 * L.s, n: 8, c: ["#fca5a5", "#fff"], sp: 160, life: 0.4 });
        if (d >= 12) fx.shake(6);
        if (e.hp <= 0) { e.dead = true; e.hp = 0; R.kills++; GG.sfx("pop"); fx.burst({ x: e.x, y: e.y - 30 * L.s, n: 30, c: ["#a8a29e", "#4ade80", "#fde047"], sp: 220, life: 0.8, glow: true }); if (has("fang")) { B.energy++; drawCards(1); } }
      }
      function damageMe(d, pierce) {
        const me = B.me;
        if (!pierce) { const ab = Math.min(me.block, d); me.block -= ab; d -= ab; }
        R.hp -= d; B.hurtT = 0.3; if (d > 0) GG.sfx("hurt"); const L = layout();
        fx.text(L.px, L.groundY - 130 * L.s, d > 0 ? String(d) : "Blocked", d > 0 ? "#f87171" : "#93c5fd", 22);
        if (d > 0) { fx.shake(Math.min(14, 3 + d / 2)); fx.flash("#7f1d1d"); }
        if (R.hp <= 0) { R.hp = 0; B.q = []; B.over = true; setTimeout(() => gameOver(false), 900); }
      }
      const G = {
        get me() { return B.me; },
        hit(e, base, times = 1) {
          for (let i = 0; i < times; i++) {
            const tgt = e && !e.dead ? e : B.enemies.find(x => !x.dead); if (!tgt) return;
            let d = dmgCalc(B.me, tgt, base); if (B.dblNext) d *= 2;
            damageEnemy(tgt, d);
          }
        },
        hitAll(base) { B.enemies.filter(e => !e.dead).forEach(e => { let d = dmgCalc(B.me, e, base); if (B.dblNext) d *= 2; damageEnemy(e, d); }); },
        block(n) { B.me.block += n; pop(null, `+${n} Block`, "#93c5fd"); },
        apply(e, k, n) { if (!e || e.dead) return; if (k === "blight" && has("toad")) n++; e[k] += n; pop(e, `+${n} ${k === "vuln" ? "Vulnerable" : k === "weak" ? "Weak" : "Blight"}`, k === "blight" ? "#a3e635" : "#fde047"); },
        applyAll(k, n) { B.enemies.filter(e => !e.dead).forEach(e => G.apply(e, k, n)); },
        draw: n => drawCards(n), energy: n => { B.energy += n; }, heal: n => { R.hp = Math.min(R.mhp, R.hp + n); pop(null, `+${n} HP`, "#86efac"); },
        pop: (e, s, c) => pop(e, s, c)
      };
      function needsTarget(c) { return C[c.id].tg === "enemy" && B.enemies.filter(e => !e.dead).length > 1; }
      function canPlay(c) { return B.phase === "player" && !B.over && cost(c) <= B.energy; }
      function playCard(hi, target) {
        const c = B.hand[hi]; if (!c || !canPlay(c)) { if (c) { pop(null, "Not enough energy", "#fca5a5"); } return false; }
        const d = C[c.id];
        if (d.tg === "enemy" && (!target || target.dead)) target = B.enemies.find(e => !e.dead);
        B.energy -= cost(c); B.hand.splice(hi, 1); GG.sfx("card");
        B.dblNext = d.t === "atk" && B.firstAtk; if (d.t === "atk") B.firstAtk = false;
        d.p(G, target, d.v[c.u ? 1 : 0], c.u);
        B.dblNext = false;
        if (d.t === "power" || d.x) B.exh.push(c); else B.disc.push(c);
        B.sel = -1; B.drag = null;
        checkWin();
        return true;
      }
      function checkWin() {
        if (B.over || B.enemies.some(e => !e.dead)) return;
        B.over = true; GG.sfx("win"); setTimeout(() => winBattle(), 700);
      }
      function endTurn() {
        if (B.phase !== "player" || B.over) return;
        B.phase = "enemy"; B.sel = -1;
        if (has("barrel") && B.me.block === 0) B.me.block = 5;
        B.disc.push(...B.hand); B.hand = [];
        if (B.me.vuln > 0) B.me.vuln--; if (B.me.weak > 0) B.me.weak--;
        let delay = 0.35, last = 0; const push = (t, f) => { B.q.push({ t: t - last, f }); last = t; };
        B.enemies.forEach(e => {
          if (e.dead) return;
          push(delay, () => { e.block = 0; if (e.blight > 0) { const d = e.blight; e.hp -= d; e.hurtT = 0.2; const L = layout(); fx.text(e.x, e.y - (ART_H[e.art] || 80) * L.s, String(d), "#a3e635", 20); e.blight--; if (e.hp <= 0) { e.dead = true; e.hp = 0; R.kills++; checkWin(); } } });
          delay += 0.25;
          push(delay, () => { if (!e.dead && !B.over) act(e); });
          delay += 0.55;
        });
        push(delay, () => { if (B.over) return; B.enemies.forEach(e => { if (e.dead) return; if (e.vuln > 0) e.vuln--; if (e.weak > 0) e.weak--; e.turn++; e.intent = E[e.id].m(e, e.turn); }); startTurn(false); });
      }
      function act(e) {
        const it = e.intent; e.lunge = 0.3;
        if (it.b) { e.block += it.b; pop(e, `+${it.b} Block`, "#93c5fd"); }
        if (it.s) { e.str += it.s; pop(e, `+${it.s} Strength`, "#fca5a5"); }
        if (it.a) { for (let i = 0; i < (it.x || 1); i++) { damageMe(dmgCalc(e, B.me, it.a)); if (B.me.thorns && !e.dead) { damageEnemy(e, B.me.thorns); } if (R.hp <= 0) return; } }
        if (it.w) { B.me.weak += it.w; pop(null, `+${it.w} Weak`, "#fde047"); }
        if (it.v) { B.me.vuln += it.v; pop(null, `+${it.v} Vulnerable`, "#fde047"); }
        if (it.bl) { B.me.blight += it.bl; pop(null, `+${it.bl} Blight`, "#a3e635"); }
        if (it.sum && B.enemies.filter(x => !x.dead).length < 4) { addEnemy(it.sum, B.enemies.length, 1); }
        checkWin();
      }
      function winBattle() {
        if (has("dew")) R.hp = Math.min(R.mhp, R.hp + 6);
        const elite = B.kind === "elite", boss = B.kind === "boss";
        const gold = Math.round((boss ? rnd(90, 110) : elite ? rnd(28, 38) : rnd(12, 20)) * (has("pouch") ? 1.3 : 1));
        R.gold += gold;
        const rw = { gold, cards: cardChoices(elite || boss ? 1 : 0), relic: elite ? randRelic() : null, boss };
        if (boss) rw.bossRelics = shuffle(Object.keys(RELICS).filter(k => RELICS[k].boss && !has(k))).slice(0, 3);
        scene = "reward"; overlay = { rw, took: { card: false, relic: false } }; focus = 0; B = null;
      }
      function cardChoices(better) {
        const out = new Set();
        while (out.size < 3) { const x = Math.random(); const r = x < (better ? 0.12 : 0.05) ? "rare" : x < (better ? 0.5 : 0.37) ? "uncommon" : "common"; out.add(pick(POOL(r))); }
        return [...out].map(id => ({ id, u: Math.random() < (R.act - 1) * 0.15 }));
      }
      function randRelic() { const opts = COMMON_RELICS.filter(k => !has(k)); return opts.length ? pick(opts) : null; }
      function gainRelic(id) { if (!id || has(id)) return; R.relics.push(id); if (id === "leaf") { R.mhp += 10; R.hp += 10; } if (id === "heart") { R.mhp -= 8; R.hp = Math.min(R.hp, R.mhp); } }

      /* ---------- map travel ---------- */
      function reachable() { if (R.row < 0) return R.map[0].map((_, i) => i); return R.map[R.row][R.col].next; }
      function travel(col) {
        saveRun();
        const row = R.row + 1, node = R.map[row][col]; R.row = row; R.col = col; R.floor++;
        if (node.t === "fight" || node.t === "elite" || node.t === "boss") startBattle(node.t);
        else if (node.t === "rest") { scene = "rest"; focus = 0; }
        else if (node.t === "shop") { scene = "shop"; overlay = makeShop(); focus = 0; }
        else if (node.t === "event") { scene = "event"; overlay = { ev: pick(EVENTS), done: null }; focus = 0; }
        else if (node.t === "chest") { const r = randRelic(); gainRelic(r); R.gold += 25; scene = "chest"; overlay = { relic: r }; focus = 0; }
      }
      function afterNode() {
        if (R.map[R.row][R.col].t === "boss") {
          if (R.act >= 2) { R.won = true; return gameOver(true); }
          R.act++; R.row = -1; R.col = -1; R.map = makeMap(); R.hp = R.mhp; msg = { s: `Act ${R.act}: The Poisoned Coast`, t: 3 };
        }
        scene = "map"; overlay = null; focus = 0; saveRun();
      }
      function makeShop() {
        const cards = [...cardChoices(0), ...cardChoices(1)].slice(0, 5).map(c => ({ ...c, price: { common: rnd(45, 60), uncommon: rnd(70, 90), rare: rnd(130, 160) }[C[c.id].r] }));
        const relics = shuffle(COMMON_RELICS.filter(k => !has(k))).slice(0, 2).map(id => ({ id, price: rnd(140, 190) }));
        return { cards, relics, removed: false };
      }

      /* ---------- UI helpers ---------- */
      function btn(x, y, w, h, act, o = {}) { ui.push(Object.assign({ x, y, w, h, act }, o)); }
      const focused = () => ui.filter(b => !b.nf).length - 1 === focus;
      const inB = (b, p) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
      function button(x, y, w, h, label, act, o = {}) {
        btn(x, y, w, h, act, o); const sel = !o.nf && focused(), dis = o.dis;
        ctx.fillStyle = dis ? "rgba(255,255,255,.05)" : o.primary ? (sel ? "#86efac" : "#4ade80") : sel ? "rgba(134,239,172,.22)" : "rgba(255,255,255,.08)";
        U.rr(ctx, x, y, w, h, 12); ctx.fill(); if (sel) { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2.5; ctx.stroke(); }
        U.text(ctx, label, x + w / 2, y + h / 2 + 1, o.size || 16, dis ? "#6b7280" : o.primary ? "#052e16" : "#e8f1ea", "center", 800);
      }
      function wrap(text, x, y, maxW, size, color, lh = 1.25, align = "center", weight = 500) {
        ctx.font = `${weight} ${size}px "Space Grotesk", system-ui, sans-serif`; const words = String(text).split(" "); let line = "", yy = y;
        for (const w of words) { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { U.text(ctx, line, x, yy, size, color, align, weight); line = w; yy += size * lh; } else line = t; }
        if (line) U.text(ctx, line, x, yy, size, color, align, weight); return yy + size * lh;
      }
      function panel(x, y, w, h, line = "rgba(134,239,172,.25)") { ctx.fillStyle = "rgba(8,14,10,.94)"; U.rr(ctx, x, y, w, h, 14); ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 1.5; ctx.stroke(); }
      function bg(t) {
        const w = W(), h = H(), g = ctx.createLinearGradient(0, 0, 0, h);
        const a2 = R && R.act === 2; g.addColorStop(0, a2 ? "#101a24" : "#0e1f16"); g.addColorStop(1, a2 ? "#05090d" : "#050c08"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        GG.motes(ctx, w, h, t, 14, a2 ? "rgb(125,211,252)" : "rgb(134,239,172)", { r: 6, a: 0.45 });
      }
      function topBar() {
        const w = W();
        ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(0, 0, w, 40);
        U.text(ctx, `❤️ ${R.hp}/${R.mhp}`, 12, 20, 15, "#fca5a5", "left", 800);
        U.text(ctx, `🪙 ${R.gold}`, 118, 20, 15, "#fde047", "left", 800);
        U.text(ctx, `Act ${R.act} · Floor ${Math.max(0, R.row + 1)}`, 196, 20, 13, "#9ca3af", "left", 700);
        let x = w - 160; ctx.font = "17px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        const rel = R.relics; const maxShow = Math.floor((w - 520) / 24);
        if (maxShow > 0) rel.slice(0, maxShow).forEach((id, i) => { const rx = 330 + i * 24; ctx.fillText(RELICS[id].i, rx, 20); btn(rx - 11, 8, 22, 24, () => { msg = { s: `${RELICS[id].i} ${RELICS[id].n}: ${RELICS[id].d}`, t: 3 }; }, { nf: 1 }); });
        button(w - 188, 5, 92, 30, `🂠 Deck ${R.deck.length}`, () => openDeck("view"), { nf: 1, size: 13 });
        button(w - 90, 5, 44, 30, "II", () => { overlay = { pause: 1 }; focus = 0; }, { nf: 1, size: 14 });
      }
      function openDeck(mode, cb) { picker = { mode, cb, page: 0 }; focus = 0; }

      /* ---------- card drawing ---------- */
      function drawCard(c2, card, x, y, w, h, dim, small) {
        const d = C[card.id], [dark, light] = TYPE_COL[d.t];
        c2.save();
        c2.fillStyle = "rgba(0,0,0,.45)"; U.rr(c2, x + 2, y + 4, w, h, w * 0.08); c2.fill();
        const g = c2.createLinearGradient(x, y, x, y + h); g.addColorStop(0, dark); g.addColorStop(1, "#0b0f0c"); c2.fillStyle = g; U.rr(c2, x, y, w, h, w * 0.08); c2.fill();
        c2.strokeStyle = card.u ? "#fde047" : light; c2.lineWidth = Math.max(1.5, w * 0.025); c2.stroke();
        c2.fillStyle = "rgba(0,0,0,.35)"; U.rr(c2, x + w * 0.08, y + h * 0.17, w * 0.84, h * 0.34, w * 0.05); c2.fill();
        c2.font = `${w * 0.3}px serif`; c2.textAlign = "center"; c2.textBaseline = "middle"; c2.fillText(d.i, x + w / 2, y + h * 0.34);
        if (!small) {
          U.text(c2, cname(card), x + w / 2, y + h * 0.1, Math.min(w * 0.12, 15), card.u ? "#fde047" : "#fff", "center", 800);
          U.text(c2, d.t === "atk" ? "Attack" : d.t === "skill" ? "Skill" : "Power", x + w / 2, y + h * 0.56, Math.max(8, w * 0.075), RAR_COL[d.r], "center", 700);
          const prevCtx = ctx; ctx = c2; wrap(cdesc(card), x + w / 2, y + h * 0.66, w * 0.86, Math.max(8.5, Math.min(w * 0.095, 12.5)), "#e5e7eb", 1.2); ctx = prevCtx;
        }
        c2.fillStyle = "#0c4a6e"; c2.beginPath(); c2.arc(x + w * 0.1, y + w * 0.1, w * 0.13, 0, 7); c2.fill(); c2.strokeStyle = "#7dd3fc"; c2.lineWidth = 2; c2.stroke();
        U.text(c2, String(cost(card)), x + w * 0.1, y + w * 0.105, w * 0.15, "#fff", "center", 800);
        if (dim) { c2.fillStyle = "rgba(0,0,0,.45)"; U.rr(c2, x, y, w, h, w * 0.08); c2.fill(); }
        c2.restore();
      }
      function statusIcons(x, y, o, s) {
        const items = [];
        if (o.str) items.push(["💪", o.str, "#fca5a5"]); if (o.vuln) items.push(["🎯", o.vuln, "#fde047"]); if (o.weak) items.push(["🥀", o.weak, "#fde047"]); if (o.blight) items.push(["☠️", o.blight, "#a3e635"]);
        if (o.thorns) items.push(["🌵", o.thorns, "#86efac"]); if (o.mycel) items.push(["🕸️", o.mycel, "#86efac"]); if (o.grow) items.push(["🌳", o.grow, "#86efac"]); if (o.next) items.push(["🌳🛡", o.next, "#93c5fd"]);
        let xx = x - items.length * 15;
        items.forEach(([ic, n, col]) => { ctx.font = "14px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(ic, xx + 8, y); U.text(ctx, String(n), xx + 20, y + 6, 10, col, "center", 800); xx += 30; });
      }
      function hpBar(x, y, w, hp, mhp, block) {
        ctx.fillStyle = "rgba(0,0,0,.6)"; U.rr(ctx, x - w / 2, y, w, 12, 6); ctx.fill();
        ctx.fillStyle = "#dc2626"; U.rr(ctx, x - w / 2, y, w * Math.max(0, hp / mhp), 12, 6); ctx.fill();
        if (block > 0) { ctx.strokeStyle = "#60a5fa"; ctx.lineWidth = 2.5; U.rr(ctx, x - w / 2, y, w, 12, 6); ctx.stroke(); ctx.fillStyle = "#2563eb"; ctx.beginPath(); ctx.arc(x - w / 2 - 4, y + 6, 11, 0, 7); ctx.fill(); U.text(ctx, String(block), x - w / 2 - 4, y + 7, 11, "#fff", "center", 800); }
        U.text(ctx, `${hp}/${mhp}`, x, y + 6.5, 10, "#fff", "center", 800);
      }
      function intentLabel(e) {
        const it = e.intent, out = [];
        if (it.a) { const d = dmgCalc(e, B.me, it.a); out.push(["⚔️", it.x ? `${d}×${it.x}` : String(d), "#fca5a5"]); }
        if (it.b) out.push(["🛡️", String(it.b), "#93c5fd"]); if (it.s) out.push(["💪", "", "#fca5a5"]); if (it.w || it.v || it.bl) out.push(["🌀", "", "#fde047"]); if (it.sum) out.push(["➕", "", "#c084fc"]);
        return out;
      }

      /* ---------- scenes ---------- */
      function drawBattle(t, dt) {
        const w = W(), h = H(), L = layout();
        bg(t);
        // ground
        const g = ctx.createLinearGradient(0, L.groundY - 20, 0, h); g.addColorStop(0, R.act === 2 ? "#1e293b" : "#14532d"); g.addColorStop(1, "#020403"); ctx.fillStyle = g; ctx.fillRect(0, L.groundY - 8, w, h);
        fx.begin(ctx, dt);
        B.hurtT -= dt;
        warden(ctx, L.px, L.groundY, L.s, t, B.hurtT > 0.15);
        hpBar(L.px, L.groundY + 10, 110 * Math.max(0.8, L.s), R.hp, R.mhp, B.me.block);
        statusIcons(L.px + 15, L.groundY + 38, B.me, L.s);
        const aiming = B.sel >= 0 && B.hand[B.sel] && needsTarget(B.hand[B.sel]);
        const alive = B.enemies.filter(e => !e.dead);
        alive.forEach((e, i) => {
          e.hurtT -= dt; e.lunge = Math.max(0, (e.lunge || 0) - dt);
          const lx = e.lunge > 0 ? -Math.sin(e.lunge / 0.3 * Math.PI) * 30 : 0, hx = e.hurtT > 0 ? (Math.random() - 0.5) * 8 : 0;
          const tgt = aiming && (B.aim === i || (B.drag && B.drag.over === e));
          if (tgt) { GG.light(ctx, e.x, e.y - 40 * L.s, 90 * L.s, "rgb(253,224,71)", 0.3); }
          ctx.save(); ctx.translate(e.x + lx + hx, e.y); GG.shadow(ctx, 0, 0, 40 * L.s, 10 * L.s, 0.4); enemyArt(ctx, e.art, L.s * (e.boss ? 0.85 : 1), t + i, e.hurtT > 0.12); ctx.restore();
          const top = e.y - (ART_H[e.art] || 80) * L.s * (e.boss ? 0.85 : 1);
          const il = intentLabel(e); let ix = e.x - il.length * 18 + 18;
          il.forEach(([ic, n, col]) => { ctx.font = "20px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(ic, ix, top - 28 + Math.sin(t * 3) * 2); if (n) U.text(ctx, n, ix + 2, top - 10, 13, col, "center", 800); ix += 36; });
          U.text(ctx, e.n, e.x, e.y + 34, 11, e.boss ? "#fca5a5" : e.elite ? "#fde047" : "#c9d6cd", "center", 700);
          hpBar(e.x, e.y + 10, 90 * Math.max(0.8, L.s), e.hp, e.mhp, e.block);
          statusIcons(e.x + 15, e.y + 52, e, L.s);
          e.box = { x: e.x - 55 * L.s, y: top - 10, w: 110 * L.s, h: e.y - top + 50 };
          btn(e.box.x, e.box.y, e.box.w, e.box.h, () => { if (B.sel >= 0) { const c = B.hand[B.sel]; if (c && C[c.id].tg === "enemy") playCard(B.sel, e); else if (c) playCard(B.sel); } }, { nf: 1 });
        });
        fx.draw(ctx, dt);
        fx.end(ctx, w, h, dt);
        // energy orb
        const ex = 44, ey = L.port ? L.handY - 30 : h - 70;
        GG.light(ctx, ex, ey, 46, "rgb(56,189,248)", 0.35);
        ctx.fillStyle = "#075985"; ctx.beginPath(); ctx.arc(ex, ey, 27, 0, 7); ctx.fill(); ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 3; ctx.stroke();
        U.text(ctx, `${B.energy}/${B.maxE}`, ex, ey + 1, 17, "#fff", "center", 800);
        U.text(ctx, `🂠 ${B.draw.length}`, ex, ey + 44, 11, "#9ca3af", "center", 700);
        U.text(ctx, `♲ ${B.disc.length}`, w - 40, L.port ? L.handY - 2 : h - 70, 11, "#9ca3af", "center", 700);
        // end turn
        const etw = L.port ? 120 : 128, etx = w - etw - 12, ety = L.port ? L.handY - 54 : h - 58;
        button(etx, ety, etw, 42, B.phase === "player" ? "End Turn" : "Enemy turn…", endTurn, { nf: 1, primary: B.phase === "player" && !B.hand.some(c => canPlay(c)), dis: B.phase !== "player", size: 15 });
        // hand
        const padL = L.port ? 12 : 86, padR = L.port ? 12 : etw + 24, maxW = w - padL - padR, n = B.hand.length, step = n > 1 ? Math.min(L.cw * 0.95, (maxW - L.cw) / (n - 1)) : 0, total = L.cw + step * (n - 1), x0 = padL + (maxW - total) / 2;
        B.handBoxes = [];
        B.hand.forEach((c, i) => {
          const sel = B.sel === i, kf = kb && B.phase === "player" && focusCard === i && B.sel < 0;
          let x = x0 + i * step, y = L.handY + (sel ? -L.ch * 0.25 : kf ? -L.ch * 0.1 : 0), rot = (i - (n - 1) / 2) * (L.port ? 0.02 : 0.03);
          if (B.drag && B.drag.i === i && B.drag.moved) { x = B.drag.x - L.cw / 2; y = B.drag.y - L.ch / 2; rot = 0; }
          B.handBoxes.push({ x: x0 + i * step, y: L.handY - L.ch * 0.25, w: i === n - 1 ? L.cw : step, h: L.ch * 1.3, i });
          if (sel || (B.drag && B.drag.i === i)) return;
          ctx.save(); ctx.translate(x + L.cw / 2, y + L.ch / 2); ctx.rotate(rot); drawCard(ctx, c, -L.cw / 2, -L.ch / 2, L.cw, L.ch, !canPlay(c)); if (kf) { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; U.rr(ctx, -L.cw / 2, -L.ch / 2, L.cw, L.ch, L.cw * 0.08); ctx.stroke(); } ctx.restore();
        });
        // selected / dragged card drawn on top
        const si = B.drag ? B.drag.i : B.sel;
        if (si >= 0 && B.hand[si]) {
          const c = B.hand[si]; let x = x0 + si * step, y = L.handY - L.ch * 0.28;
          if (B.drag && B.drag.moved) { x = B.drag.x - L.cw / 2; y = B.drag.y - L.ch / 2; }
          const sc = 1.12; ctx.save(); ctx.translate(x + L.cw / 2, y + L.ch / 2); ctx.scale(sc, sc); drawCard(ctx, c, -L.cw / 2, -L.ch / 2, L.cw, L.ch, !canPlay(c)); ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; U.rr(ctx, -L.cw / 2, -L.ch / 2, L.cw, L.ch, L.cw * 0.08); ctx.stroke(); ctx.restore();
          if (B.sel >= 0 && !B.drag) U.text(ctx, needsTarget(c) ? "Tap an enemy" : "Tap again to play", w / 2, L.handY - L.ch * 0.42, 13, "#fde047", "center", 800);
        }
        topBar();
        if (B.phase === "player" && B.turn === 1 && R.floor <= 1 && B.sel < 0) U.text(ctx, "Tap a card to play it · enemy intents are shown above them", w / 2, 56, 12, "#c9d6cd", "center", 600);
      }
      let focusCard = 0, kb = false;
      function drawMap(t) {
        const w = W(), h = H(); bg(t);
        const top = w > 700 ? 92 : 70, bot = h - 40, rows = R.map.length, rowH = (bot - top) / (rows - 1);
        const mw = Math.min(w - 40, 560), mx = (w - mw) / 2;
        const pos = (r, i) => ({ x: mx + R.map[r][i].x * mw, y: bot - r * rowH });
        ctx.lineWidth = 2;
        R.map.forEach((row, r) => row.forEach((n, i) => n.next.forEach(j => { const a = pos(r, i), b = pos(r + 1, j); const done = r <= R.row && R.col === i && r === R.row; ctx.strokeStyle = done ? "rgba(253,224,71,.6)" : "rgba(255,255,255,.15)"; ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); })));
        ctx.setLineDash([]);
        const reach = reachable(), nr = R.row + 1;
        let fi = 0;
        R.map.forEach((row, r) => row.forEach((n, i) => {
          const p = pos(r, i), can = r === nr && reach.includes(i), here = r === R.row && i === R.col, past = r < R.row || here, big = n.t === "boss";
          const rad = big ? 26 : 17;
          if (can) { const isF = fi === focus; GG.light(ctx, p.x, p.y, 40, "rgb(253,224,71)", 0.25 + Math.sin(t * 4) * 0.1); btn(p.x - rad - 6, p.y - rad - 6, rad * 2 + 12, rad * 2 + 12, () => travel(i)); if (isF) { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, rad + 6, 0, 7); ctx.stroke(); } fi++; }
          ctx.fillStyle = here ? "#166534" : past ? "rgba(30,41,59,.8)" : "rgba(15,23,20,.95)"; ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 7); ctx.fill();
          ctx.strokeStyle = can ? "#fde047" : here ? "#4ade80" : "rgba(255,255,255,.2)"; ctx.lineWidth = 2; ctx.stroke();
          ctx.globalAlpha = past && !here ? 0.4 : 1; ctx.font = `${big ? 26 : 17}px serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(NODE[n.t][0], p.x, p.y + 1); ctx.globalAlpha = 1;
        }));
        if (R.row < 0) { const p = pos(0, 0); U.text(ctx, "Choose your path ↑", w / 2, bot + 24, 13, "#fde047", "center", 700); }
        const legend = Object.values(NODE).map(([i, n]) => `${i} ${n}`).join("   ");
        if (w > 700) U.text(ctx, legend, w / 2, 58, 11, "#6b7280", "center", 600);
        topBar();
      }
      function drawReward(t) {
        const w = W(), h = H(), o = overlay, rw = o.rw; bg(t);
        U.text(ctx, rw.boss ? "👑 Boss defeated!" : "Victory!", w / 2, 70, 30, "#fde047", "center", 800);
        U.text(ctx, `+${rw.gold} gold`, w / 2, 102, 15, "#fde047", "center", 700);
        let y = 124;
        if (rw.relic && !o.took.relic) { gainRelic(rw.relic); o.took.relic = true; msg = { s: `Found relic: ${RELICS[rw.relic].i} ${RELICS[rw.relic].n} (${RELICS[rw.relic].d})`, t: 4 }; }
        if (rw.bossRelics && !o.took.boss) {
          U.text(ctx, "Choose a boss relic", w / 2, y + 10, 15, "#fff", "center", 700);
          const bw = Math.min(220, (w - 40) / 3 - 8); rw.bossRelics.forEach((id, i) => { const x = w / 2 + (i - 1) * (bw + 10) - bw / 2; btn(x, y + 28, bw, 90, () => { gainRelic(id); o.took.boss = true; focus = 0; }); const sel = focused(); panel(x, y + 28, bw, 90, sel ? "#fde047" : "#fbbf24"); ctx.font = "26px serif"; ctx.textAlign = "center"; ctx.fillText(RELICS[id].i, x + bw / 2, y + 50); U.text(ctx, RELICS[id].n, x + bw / 2, y + 74, 13, "#fff", "center", 800); wrap(RELICS[id].d, x + bw / 2, y + 92, bw - 12, 10.5, "#c9d6cd"); });
          return;
        }
        if (!o.took.card) {
          U.text(ctx, "Add a card to your deck", w / 2, y + 10, 15, "#fff", "center", 700);
          const cw = Math.min(150, (w - 60) / 3), ch = cw * 1.42;
          rw.cards.forEach((c, i) => { const x = w / 2 + (i - 1) * (cw + 14) - cw / 2, yy = y + 30; btn(x, yy, cw, ch, () => { R.deck.push({ id: c.id, u: c.u }); o.took.card = true; focus = 0; }); const sel = focused(); if (sel) GG.light(ctx, x + cw / 2, yy + ch / 2, cw, "rgb(253,224,71)", 0.25); drawCard(ctx, c, x, yy + (sel ? -6 : 0), cw, ch); if (sel) { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; U.rr(ctx, x, yy - 6, cw, ch, cw * 0.08); ctx.stroke(); } });
          button(w / 2 - 70, y + 50 + ch, 140, 38, "Skip", () => { o.took.card = true; focus = 0; }, { size: 14 });
        } else button(w / 2 - 90, h / 2, 180, 48, "Continue →", afterNode, { primary: 1 });
      }
      function drawRest(t) {
        const w = W(), h = H(); bg(t);
        GG.light(ctx, w / 2, h * 0.36, 160, "rgb(251,146,60)", 0.35);
        ctx.font = "64px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🔥", w / 2, h * 0.36 + Math.sin(t * 6) * 2);
        U.text(ctx, "A quiet campfire", w / 2, h * 0.18, 26, "#fff", "center", 800);
        const heal = Math.round(R.mhp * (0.3 + (has("owl") ? 0.15 : 0))), bw = Math.min(260, w - 40), y = h * 0.52;
        button((w - bw) / 2, y, bw, 50, `💤 Rest (heal ${heal})`, () => { R.hp = Math.min(R.mhp, R.hp + heal); afterNode(); }, { primary: 1 });
        button((w - bw) / 2, y + 62, bw, 50, "🔨 Upgrade a card", () => openDeck("upgrade", c => { c.u = true; afterNode(); }), { dis: !R.deck.some(c => !c.u) });
        topBar();
      }
      function drawShop(t) {
        const w = W(), h = H(), o = overlay; bg(t);
        U.text(ctx, "🛒 Wandering Trader", w / 2, 62, 24, "#fff", "center", 800);
        const cw = Math.min(118, (w - 40) / 5 - 8), ch = cw * 1.42, y = 88;
        o.cards.forEach((c, i) => { if (c.sold) return; const x = w / 2 + (i - 2) * (cw + 8) - cw / 2; const can = R.gold >= c.price; btn(x, y, cw, ch + 22, () => { if (can) { R.gold -= c.price; R.deck.push({ id: c.id, u: c.u }); c.sold = true; saveRun(); } }); const sel = focused(); drawCard(ctx, c, x, y, cw, ch, !can); if (sel) { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; U.rr(ctx, x, y, cw, ch, cw * 0.08); ctx.stroke(); } U.text(ctx, `🪙 ${c.price}`, x + cw / 2, y + ch + 12, 13, can ? "#fde047" : "#6b7280", "center", 800); });
        const ry = y + ch + 40, rw = Math.min(250, (w - 40) / 2 - 6);
        o.relics.forEach((r, i) => { if (r.sold) return; const x = w / 2 + (i ? 6 : -rw - 6); const can = R.gold >= r.price; btn(x, ry, rw, 64, () => { if (can) { R.gold -= r.price; gainRelic(r.id); r.sold = true; saveRun(); } }); const sel = focused(); panel(x, ry, rw, 64, sel ? "#fde047" : "rgba(255,255,255,.12)"); ctx.font = "24px serif"; ctx.textAlign = "center"; ctx.fillText(RELICS[r.id].i, x + 26, ry + 32); U.text(ctx, RELICS[r.id].n, x + 50, ry + 16, 13, "#fff", "left", 800); wrap(RELICS[r.id].d, x + 50, ry + 34, rw - 110, 10.5, "#9ca3af", 1.2, "left"); U.text(ctx, `🪙 ${r.price}`, x + rw - 10, ry + 16, 12, can ? "#fde047" : "#6b7280", "right", 800); });
        const by = ry + 78, bw = Math.min(260, w - 40);
        button((w - bw) / 2, by, bw, 44, o.removed ? "Card removed ✓" : `✂️ Remove a card · 🪙 75`, () => { if (!o.removed && R.gold >= 75) openDeck("remove", c => { R.gold -= 75; R.deck.splice(R.deck.indexOf(c), 1); o.removed = true; saveRun(); }); }, { dis: o.removed || R.gold < 75, size: 14 });
        button((w - bw) / 2, by + 54, bw, 44, "Leave →", afterNode, { primary: 1, size: 15 });
        topBar();
      }
      function drawEvent(t) {
        const w = W(), h = H(), o = overlay, ev = o.ev; bg(t);
        const pw = Math.min(520, w - 30), x = (w - pw) / 2, y = Math.max(60, h * 0.18);
        panel(x, y, pw, 300);
        U.text(ctx, "❓ " + ev.t, w / 2, y + 36, 22, "#fde047", "center", 800);
        wrap(o.done || ev.d, w / 2, y + 76, pw - 40, 15, "#e5e7eb", 1.35);
        if (!o.done) ev.o.forEach(([label, f], i) => button(x + 20, y + 150 + i * 56, pw - 40, 46, label, () => { const res = f(R) || {}; if (res.card) R.deck.push({ id: res.card, u: false }); if (res.relic) gainRelic(randRelic()); if (R.hp <= 0) { R.hp = 0; return gameOver(false); } o.done = res.card ? `You gained ${C[res.card].n}.` : res.relic ? `You found a relic: ${RELICS[R.relics[R.relics.length - 1]].i} ${RELICS[R.relics[R.relics.length - 1]].n}.` : "Done."; focus = 0; saveRun(); }, { size: 13.5 }));
        else button(x + 20, y + 220, pw - 40, 46, "Continue →", afterNode, { primary: 1 });
        topBar();
      }
      function drawChest(t) {
        const w = W(), h = H(), o = overlay; bg(t);
        GG.light(ctx, w / 2, h * 0.38, 180, "rgb(253,224,71)", 0.3);
        ctx.font = "70px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🎁", w / 2, h * 0.34);
        U.text(ctx, "Treasure!", w / 2, h * 0.16, 28, "#fde047", "center", 800);
        if (o.relic) { U.text(ctx, `${RELICS[o.relic].i} ${RELICS[o.relic].n}`, w / 2, h * 0.5, 20, "#fff", "center", 800); wrap(RELICS[o.relic].d, w / 2, h * 0.5 + 28, Math.min(420, w - 40), 14, "#c9d6cd"); }
        U.text(ctx, "+25 gold", w / 2, h * 0.5 + 62, 14, "#fde047", "center", 700);
        button(w / 2 - 90, h * 0.5 + 86, 180, 46, "Continue →", afterNode, { primary: 1 });
        topBar();
      }
      function drawMenu(t) {
        const w = W(), h = H(); bg(t);
        const s = Math.min(1.3, h / 520);
        warden(ctx, w / 2 - 120 * s, h * 0.46, s, t); ctx.save(); ctx.translate(w / 2 + 120 * s, h * 0.46); enemyArt(ctx, "titan", s * 0.5, t); ctx.restore();
        U.text(ctx, "ROOTBOUND", w / 2, h * 0.14, Math.min(60, w / 8), "#86efac", "center", 800);
        U.text(ctx, "A deckbuilding climb through the polluted wilds", w / 2, h * 0.14 + 38, Math.min(15, w / 28), "#c9d6cd", "center", 500);
        const saved = loadRun(), bw = Math.min(280, w - 40); let y = h * 0.56;
        if (saved && !saved.dead) { button((w - bw) / 2, y, bw, 50, `▶ Continue (Act ${saved.act}, floor ${Math.max(0, saved.row + 1)})`, () => { R = saved; scene = "map"; focus = 0; }, { primary: 1, size: 15 }); y += 60; }
        button((w - bw) / 2, y, bw, 48, saved && !saved.dead ? "New run" : "▶ Start run", newRun, { primary: !(saved && !saved.dead), size: 16 });
        U.text(ctx, meta.runs ? `Best score ${meta.best} · ${meta.wins} win${meta.wins === 1 ? "" : "s"} · ${meta.runs} run${meta.runs === 1 ? "" : "s"}` : "Two acts, two bosses, endless decks", w / 2, y + 74, 12, "#9ca3af", "center", 500);
      }
      function drawOver(t) {
        const w = W(), h = H(); bg(t);
        U.text(ctx, R.won ? "🌿 The wilds are saved!" : "Your journey ends…", w / 2, h * 0.24, Math.min(34, w / 14), R.won ? "#86efac" : "#fca5a5", "center", 800);
        U.text(ctx, `Act ${R.act} · Floor ${Math.max(0, R.row + 1)} · ${R.kills} enemies defeated · ${R.deck.length} cards`, w / 2, h * 0.24 + 40, 14, "#c9d6cd", "center", 600);
        U.text(ctx, `Score ${score()}`, w / 2, h * 0.24 + 78, 26, "#fde047", "center", 800);
        const bw = Math.min(240, w - 40);
        button((w - bw) / 2, h * 0.55, bw, 48, "New run", newRun, { primary: 1 });
        button((w - bw) / 2, h * 0.55 + 58, bw, 42, "Menu", () => { scene = "menu"; focus = 0; }, { size: 15 });
      }
      function drawPicker(t) {
        const w = W(), h = H(), pk = picker;
        ctx.fillStyle = "rgba(3,7,5,.92)"; ctx.fillRect(0, 0, w, h);
        const list = pk.mode === "upgrade" ? R.deck.filter(c => !c.u) : R.deck;
        U.text(ctx, pk.mode === "upgrade" ? "Choose a card to upgrade" : pk.mode === "remove" ? "Choose a card to remove" : `Your deck (${R.deck.length})`, w / 2, 30, 20, "#fff", "center", 800);
        const cw = Math.max(70, Math.min(110, (w - 30) / 7)), ch = cw * 1.42, cols = Math.max(2, Math.floor((w - 20) / (cw + 8))), rows = Math.max(1, Math.floor((h - 130) / (ch + 8))), per = cols * rows;
        const pages = Math.max(1, Math.ceil(list.length / per)); pk.page = Math.min(pk.page, pages - 1);
        const items = list.slice(pk.page * per, pk.page * per + per), x0 = (w - (cols * (cw + 8) - 8)) / 2;
        items.forEach((c, i) => { const x = x0 + (i % cols) * (cw + 8), y = 56 + Math.floor(i / cols) * (ch + 8); if (pk.mode !== "view") btn(x, y, cw, ch, () => { picker = null; focus = 0; pk.cb(c); }); const sel = pk.mode !== "view" && focused(); const show = pk.mode === "upgrade" && sel ? { id: c.id, u: true } : c; drawCard(ctx, show, x, y, cw, ch); if (sel) { ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; U.rr(ctx, x, y, cw, ch, cw * 0.08); ctx.stroke(); } });
        if (pages > 1) { button(20, h - 54, 90, 40, "◀", () => pk.page = Math.max(0, pk.page - 1), { nf: 1 }); button(w - 110, h - 54, 90, 40, "▶", () => pk.page = Math.min(pages - 1, pk.page + 1), { nf: 1 }); U.text(ctx, `${pk.page + 1}/${pages}`, w / 2, h - 80, 12, "#9ca3af", "center", 600); }
        button(w / 2 - 70, h - 54, 140, 40, pk.mode === "view" ? "Close" : "Cancel", () => { picker = null; focus = 0; }, { nf: pk.mode !== "view", size: 14 });
      }
      function drawPause() {
        const w = W(), h = H(), pw = Math.min(320, w - 30), x = (w - pw) / 2, y = h / 2 - 120;
        ctx.fillStyle = "rgba(3,7,5,.8)"; ctx.fillRect(0, 0, w, h); panel(x, y, pw, 240);
        U.text(ctx, "Paused", w / 2, y + 36, 24, "#fff", "center", 800);
        U.text(ctx, "Your run saves on the map", w / 2, y + 62, 12, "#9ca3af", "center", 500);
        button(x + 24, y + 84, pw - 48, 44, "Resume", () => { overlay = null; focus = 0; }, { primary: 1 });
        button(x + 24, y + 138, pw - 48, 40, "Abandon run", () => { overlay = null; gameOver(false); }, { size: 14 });
        button(x + 24, y + 186, pw - 48, 40, "Main menu", () => { overlay = null; if (scene !== "battle") saveRun(); scene = "menu"; B = null; focus = 0; }, { size: 14 });
      }

      /* ---------- input ---------- */
      const offPtr = GG.pointer(canvas, api, {
 down(p, e) {
          kb = false;
          if (scene === "battle" && !picker && !(overlay && overlay.pause) && B && B.phase === "player") {
            const hb = [...(B.handBoxes || [])].reverse().find(b => inB(b, p) && !(B.sel === b.i && false));
            const selBox = B.sel >= 0 && B.handBoxes && B.handBoxes[B.sel];
            if (selBox && inB({ x: selBox.x, y: selBox.y - 20, w: Math.max(selBox.w, layout().cw), h: selBox.h }, p)) { B.drag = { i: B.sel, sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false, wasSel: true }; return; }
            if (hb) { B.drag = { i: hb.i, sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false, wasSel: false }; return; }
          }
          const b = [...ui].reverse().find(b => inB(b, p)); if (b) { b.act(); return; }
          if (scene === "battle" && B && B.sel >= 0) B.sel = -1;
        },
        move(p, e) {
          if (B && B.drag) { B.drag.x = p.x; B.drag.y = p.y; if (Math.hypot(p.x - B.drag.sx, p.y - B.drag.sy) > 14) B.drag.moved = true; B.drag.over = B.enemies.find(en => !en.dead && en.box && inB(en.box, p)); return; }
          if (e.pointerType === "mouse") { const i = ui.filter(b => !b.nf).findIndex(b => inB(b, p)); if (i >= 0) focus = i; }
        },
        up(p) {
          if (!B || !B.drag) return;
          const d = B.drag; B.drag = null;
          const L = layout(), c = B.hand[d.i]; if (!c) return;
          if (d.moved) {
            if (p.y < L.handY - 20) { const en = B.enemies.find(en => !en.dead && en.box && inB(en.box, p)); if (C[c.id].tg === "enemy") { if (en || !needsTarget(c)) playCard(d.i, en); else B.sel = d.i; } else playCard(d.i); }
            return;
          }
          if (d.wasSel) { if (!needsTarget(c)) playCard(d.i); else B.sel = -1; }
          else { B.sel = d.i; focusCard = d.i; if (!canPlay(c)) { pop(null, "Not enough energy", "#fca5a5"); B.sel = -1; } }
        }
      });
      function battleKeys() {
        if (!B || B.phase !== "player" || B.over) return;
        const n = B.hand.length; focusCard = Math.min(focusCard, Math.max(0, n - 1));
        if (pressed("arrowleft", "arrowright", "a", "d", " ")) kb = true;
        const alive = B.enemies.filter(e => !e.dead);
        if (B.sel >= 0 && needsTarget(B.hand[B.sel] || { id: "lash" })) {
          B.aim = Math.min(B.aim, alive.length - 1);
          if (pressed("arrowleft", "a")) B.aim = (B.aim - 1 + alive.length) % alive.length;
          if (pressed("arrowright", "d")) B.aim = (B.aim + 1) % alive.length;
          if (pressed(" ")) playCard(B.sel, alive[B.aim]);
          if (pressed("shift", "escape", "b")) B.sel = -1;
          return;
        }
        if (pressed("arrowleft", "a")) focusCard = (focusCard - 1 + n) % Math.max(1, n);
        if (pressed("arrowright", "d")) focusCard = (focusCard + 1) % Math.max(1, n);
        for (let k = 1; k <= 9; k++) if (pressed(String(k)) && k <= n) { focusCard = k - 1; const c = B.hand[k - 1]; if (needsTarget(c)) { if (canPlay(c)) { B.sel = k - 1; B.aim = 0; } } else playCard(k - 1); }
        if (pressed(" ") && n) { const c = B.hand[focusCard]; if (canPlay(c)) { if (needsTarget(c)) { B.sel = focusCard; B.aim = 0; } else playCard(focusCard); } else pop(null, "Not enough energy", "#fca5a5"); }
        if (pressed("e", "enter")) endTurn();
      }
      function navKeys() {
        const sel = ui.filter(b => !b.nf); if (!sel.length) return;
        if (pressed("arrowdown", "arrowright", "s", "d", "tab")) focus = (focus + 1) % sel.length;
        if (pressed("arrowup", "arrowleft", "w", "a")) focus = (focus - 1 + sel.length) % sel.length;
        focus = Math.min(focus, sel.length - 1);
        if (pressed(" ", "enter")) sel[focus].act();
      }

      api.loop((dt, t) => {
        time += dt; ui = [];
        if (B && B.q.length) { B.q[0].t -= dt; while (B && B.q.length && B.q[0].t <= 0) { const a = B.q.shift(); a.f(); } }
        ctx.clearRect(0, 0, W(), H());
        if (scene === "menu") drawMenu(t);
        else if (scene === "map") drawMap(t);
        else if (scene === "battle" && B) drawBattle(t, dt);
        else if (scene === "reward") drawReward(t);
        else if (scene === "rest") drawRest(t);
        else if (scene === "shop") drawShop(t);
        else if (scene === "event") drawEvent(t);
        else if (scene === "chest") drawChest(t);
        else if (scene === "over") drawOver(t);
        else if (scene === "battle" && !B) { bg(t); }
        if (picker) { ui = []; drawPicker(t); }
        if (overlay && overlay.pause) { ui = []; drawPause(); }
        if (msg && msg.t > 0) { msg.t -= dt; ctx.globalAlpha = Math.min(1, msg.t); const w = W(); ctx.font = "700 14px 'Space Grotesk', system-ui"; const tw = Math.min(w - 20, ctx.measureText(msg.s).width + 30); ctx.fillStyle = "rgba(0,0,0,.8)"; U.rr(ctx, (w - tw) / 2, 48, tw, 34, 10); ctx.fill(); U.text(ctx, msg.s, w / 2, 65, 13, "#fde047", "center", 700); ctx.globalAlpha = 1; }
        // keyboard / controller
        const keyNav = scene !== "battle" || picker || (overlay && overlay.pause);
        if (pressed("escape", "p") && scene !== "menu" && scene !== "over" && !picker) { overlay = overlay && overlay.pause ? null : { pause: 1 }; focus = 0; }
        else if (picker && pressed("escape", "shift")) { picker = null; focus = 0; }
        else if (pressed("k", "v") && R && scene !== "menu" && scene !== "over") openDeck("view");
        else if (keyNav) navKeys(); else battleKeys();
        prev = Object.assign({}, keys);
      });
      return { destroy() { offPtr(); if (R && scene !== "battle" && !R.dead) saveRun(); } };
    }
  });
  // exposed for the thumbnail (drawCard is defined inside create for gameplay, so a light copy lives here)
  function drawCard(c2, card, x, y, w, h) {
    const d = C[card.id], [dark, light] = TYPE_COL[d.t];
    const g = c2.createLinearGradient(x, y, x, y + h); g.addColorStop(0, dark); g.addColorStop(1, "#0b0f0c"); c2.fillStyle = g; U.rr(c2, x, y, w, h, w * 0.08); c2.fill();
    c2.strokeStyle = light; c2.lineWidth = 2; c2.stroke();
    c2.font = `${w * 0.4}px serif`; c2.textAlign = "center"; c2.textBaseline = "middle"; c2.fillText(d.i, x + w / 2, y + h * 0.42);
    c2.fillStyle = "#0c4a6e"; c2.beginPath(); c2.arc(x + w * 0.14, y + w * 0.14, w * 0.14, 0, 7); c2.fill(); U.text(c2, String(d.c), x + w * 0.14, y + w * 0.15, w * 0.16, "#fff", "center", 800);
  }
})();
