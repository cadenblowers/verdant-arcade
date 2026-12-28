/* Dead Acre: top-down twin-stick zombie shooter.
 * A blight spill has turned the valley's farmhands into shambling husks. Hold the last farm from
 * dusk to dawn (15 waves, a boss every five), then carry on into endless nights if you dare.
 *
 * How a run works: fight a wave > pick one free "trick" card > spend scrap in the shop > next wave.
 * The run is saved every time the shop opens, so players can leave and continue later.
 * Medals earned per run buy permanent upgrades and new farmhands in the Homestead.
 *
 * Keyboard + mouse: WASD move · aim with the mouse · click (or Space) to shoot · R reload ·
 *                   1-7 / Q / E / wheel switch weapon · G or right-click grenade · Shift roll · Esc/P pause
 * Touch: left thumb moves, right thumb aims and fires; buttons for reload, swap, grenade and roll.
 * Controller: left stick moves, right stick aims, RT/A fire, LT/Y grenade, X reload, B roll, LB/RB swap, Start pause.
 *
 * File layout: 1) data tables  2) the farm map  3) art  4) sound  5) the game itself. */
(function () {
  const U = GG.util, TAU = Math.PI * 2;
  const MW = 2400, MH = 1600, CELL = 40, GW = MW / CELL, GH = MH / CELL;
  const SAVE = "deadacre", DAWN = 15; // surviving this wave wins the night

  /* ================= 1) data ================= */
  const WEAPONS = {
    pistol:   { name: "Pistol",       dmg: 2.4, rate: 0.24, mag: 12, reload: 1.0, spread: 0.04, pellets: 1, speed: 950, pierce: 0, cost: 0, reserve: Infinity, kick: 2, len: 13, snd: "pistol", d: "Never runs dry", mk3: "Fires two rounds at once" },
    shotgun:  { name: "Shotgun",      dmg: 1.6, rate: 0.72, mag: 6,  reload: 1.5, spread: 0.3, pellets: 7, speed: 820, pierce: 0, cost: 200, reserve: 42, kick: 7, len: 19, snd: "shotgun", d: "Huge damage up close", mk3: "+4 pellets that pierce" },
    smg:      { name: "SMG",          dmg: 1.35, rate: 0.075, mag: 34, reload: 1.35, spread: 0.1, pellets: 1, speed: 980, pierce: 0, cost: 360, reserve: 238, kick: 1.5, len: 16, snd: "smg", d: "Hold to spray", mk3: "Double magazine, pierces 1" },
    rifle:    { name: "Rifle",        dmg: 11,  rate: 0.58, mag: 6,  reload: 1.7, spread: 0, pellets: 1, speed: 1500, pierce: 5, cost: 600, reserve: 42, kick: 9, len: 25, snd: "rifle", d: "Pierces 5 husks in a line", mk3: "Rounds explode on the first hit" },
    flamer:   { name: "Flamethrower", dmg: 0.6, rate: 0.045, mag: 90, reload: 1.9, spread: 0.18, pellets: 1, speed: 370, pierce: 99, cost: 850, reserve: 360, kick: 0, len: 20, snd: "flame", flame: true, d: "Burns whole crowds, short range", mk3: "Longer, hotter blue flame" },
    launcher: { name: "Thumper",      dmg: 17,  rate: 0.8, mag: 4,  reload: 2.1, spread: 0.02, pellets: 1, speed: 560, pierce: 0, cost: 1100, reserve: 28, kick: 9, len: 20, snd: "thump", shell: true, d: "Lobs exploding shells", mk3: "Shells split into bomblets" },
    arc:      { name: "Arc Coil",     dmg: 4.6, rate: 0.2, mag: 24, reload: 1.6, spread: 0, pellets: 1, speed: 0, pierce: 0, cost: 1400, reserve: 168, kick: 1, len: 21, snd: "arc", arc: 4, d: "Lightning jumps between husks", mk3: "Jumps to 4 more husks" }
  };
  const ORDER = Object.keys(WEAPONS);
  const MK = ["", "", " Mk II", " Mk III"];
  const UPGRADES = {
    dmg:    { name: "Hollow points", desc: "+15% damage", max: 5, base: 140 },
    reload: { name: "Quick hands",   desc: "-12% reload time", max: 5, base: 110 },
    hp:     { name: "Tough hide",    desc: "+25 max health", max: 5, base: 130 },
    mag:    { name: "Extended mags", desc: "+25% magazine size", max: 4, base: 120 },
    speed:  { name: "Work boots",    desc: "+8% move speed", max: 3, base: 150 }
  };
  const ZT = {
    walker:   { hp: 4,  sp: 46,  r: 13, dmg: 9,  scrap: 4,  pts: 10, w: 1, k: 10, eye: "#ff5a4d", col: "#5b7a4a" },
    runner:   { hp: 3,  sp: 118, r: 11, dmg: 7,  scrap: 5,  pts: 15, w: 2, k: 4.5, eye: "#ff8a3d", col: "#7c5a3a", tip: "Runners are quick but fragile" },
    crawler:  { hp: 5,  sp: 78,  r: 10, dmg: 8,  scrap: 5,  pts: 15, w: 3, k: 2.5, eye: "#ff5a4d", col: "#5a5340", tip: "Crawlers keep low in the corn. Watch for eyes" },
    bloater:  { hp: 12, sp: 38,  r: 19, dmg: 12, scrap: 9,  pts: 25, w: 4, k: 2, eye: "#d3ff5e", col: "#6b8f3a", tip: "Bloaters burst into acid. Shoot them from range" },
    spitter:  { hp: 6,  sp: 58,  r: 12, dmg: 6,  scrap: 8,  pts: 25, w: 6, k: 2, eye: "#5ef7e0", col: "#3f6f6a", tip: "Spitters lob acid where you're heading" },
    screamer: { hp: 9,  sp: 66,  r: 12, dmg: 6,  scrap: 12, pts: 40, w: 7, k: 1, eye: "#e9b3ff", col: "#6d5a80", tip: "A Screamer's shriek drives husks wild. Drop it first" },
    brute:    { hp: 42, sp: 52,  r: 22, dmg: 20, scrap: 25, pts: 60, w: 8, k: 1, eye: "#ff5a4d", col: "#4b4038", tip: "Brutes' eyes turn yellow before they charge. Roll sideways" },
    burrower: { hp: 10, sp: 72,  r: 13, dmg: 11, scrap: 12, pts: 35, w: 9, k: 1.4, eye: "#ffd23d", col: "#6b4a2b", tip: "Burrowers tunnel. Bullets can't reach them until they surface" },
    plated:   { hp: 16, sp: 50,  r: 15, dmg: 14, scrap: 14, pts: 45, w: 11, k: 1.6, eye: "#7fc8ff", col: "#64707a", tip: "Plated husks shrug off bullets from the front. Flank, burn or blast them" },
    pod:      { hp: 12, sp: 0,   r: 14, dmg: 0,  scrap: 2,  pts: 5,  w: 999, k: 0, eye: "#c7ff6b", col: "#6a7f3a" },
    king:     { hp: 320, sp: 46, r: 36, dmg: 24, scrap: 150, pts: 500, w: 999, k: 0, boss: "THE HUSK KING", eye: "#ff9a3d", col: "#3a2f2a" },
    reaper:   { hp: 1000, sp: 50, r: 40, dmg: 26, scrap: 220, pts: 900, w: 999, k: 0, boss: "THE HARVESTER", eye: "#ffe27a", col: "#7f2d1d" },
    mother:   { hp: 2200, sp: 24, r: 44, dmg: 24, scrap: 320, pts: 1500, w: 999, k: 0, boss: "MOTHER ROT", eye: "#c7ff6b", col: "#4c3b52" }
  };
  const BOSSES = ["king", "reaper", "mother"];
  // milestones: unlocked by surviving waves, always on (kept from the first version of the game)
  const PERKS = [
    { wave: 5,  name: "Stocked pockets", desc: "Start every run with 2 extra grenades" },
    { wave: 10, name: "Old reliable",    desc: "Start every run with the SMG" },
    { wave: 15, name: "Iron gut",        desc: "Start with +25 max health" },
    { wave: 20, name: "Scavenger",       desc: "+20% scrap from every husk" }
  ];
  // tricks: pick one of three after every wave, for this run only
  const CARDS = {
    hot:     { n: "Hot Lead",       i: "🔥", max: 3, d: l => `${l * 12}% of your shots set husks alight` },
    blast:   { n: "Short Fuse",     i: "💥", max: 3, d: l => `Felled husks have a ${l * 9}% chance to explode` },
    bounce:  { n: "Ricochet",       i: "↪️", max: 3, d: l => `Bullets bounce to ${l} more nearby husk${l > 1 ? "s" : ""}` },
    chill:   { n: "Cold Snap",      i: "❄️", max: 2, d: l => `Your hits slow husks by ${15 + l * 15}%` },
    leech:   { n: "Second Wind",    i: "💚", max: 3, d: l => `Heal 1 health every ${7 - l * 2} husks` },
    crit:    { n: "Deadeye",        i: "🎯", max: 4, d: l => `+${l * 9}% chance to hit for 2.5x damage` },
    magnet:  { n: "Magpie",         i: "🧲", max: 2, d: l => `Pull scrap from ${l * 90}% further, +${l * 12}% scrap` },
    spurs:   { n: "Hot Spurs",      i: "👢", max: 2, d: l => l > 1 ? "Rolling leaves a longer, hotter fire trail" : "Rolling leaves a trail of fire" },
    slam:    { n: "Lock and Shock", i: "🔄", max: 2, d: l => `Reloading knocks back and hurts husks near you${l > 1 ? ", twice as hard" : ""}` },
    dog:     { n: "Good Boy",       i: "🐕", max: 3, d: l => l > 1 ? "Biscuit bites harder and runs faster" : "Biscuit the farm dog fights by your side" },
    rush:    { n: "Adrenaline",     i: "⚡", max: 2, d: l => `Long kill streaks speed up your fire rate, up to +${l * 20}%` },
    skin:    { n: "Thick Skin",     i: "🛡️", max: 3, d: l => `Take ${l * 12}% less damage` },
    luck:    { n: "Lucky Find",     i: "🍀", max: 2, d: l => `Husks drop ammo, medkits and grenades ${l > 1 ? "three times" : "twice"} as often` },
    pocket:  { n: "Deep Pockets",   i: "💣", max: 2, d: l => `Gain ${l} extra grenade${l > 1 ? "s" : ""} every wave, carry ${l * 2} more` },
    bees:    { n: "Beekeeper",      i: "🐝", max: 3, d: l => `${l * 2} angry bees hunt husks for you` },
    grit:    { n: "Last Stand",     i: "💢", max: 1, d: () => "+50% damage while below 40% health" },
    twin:    { n: "Double Tap",     i: "✌️", max: 3, d: l => `${l * 14}% chance to fire a second free shot` },
    soup:    { n: "Hot Soup",       i: "🍲", max: 3, d: l => `Heal ${l * 15} health at the start of every wave` }
  };
  // homestead: permanent upgrades bought with medals
  const HOME = {
    hp:    { name: "Hearty breakfast", desc: "+10 max health", max: 5, base: 8 },
    dmg:   { name: "Range practice",   desc: "+4% damage", max: 5, base: 10 },
    scrap: { name: "Piggy bank",       desc: "Start with +50 scrap", max: 5, base: 6 },
    nade:  { name: "Tool belt",        desc: "Start with +1 grenade", max: 3, base: 10 },
    deal:  { name: "Marked deck",      desc: "+1 card reroll per run", max: 3, base: 12 },
    life:  { name: "One more sunrise", desc: "Get back up once per run", max: 1, base: 60 }
  };
  const FOLK = {
    june: { name: "June",  role: "The farmer",     cost: 0,  desc: "Steady all-rounder. +10% scrap", jacket: "#4d7c0f", dark: "#2f4d0c", hat: "#b45309", skin: "#e7b68c" },
    walt: { name: "Walt",  role: "The hunter",     cost: 40, desc: "Starts with the Rifle. +12% crit, less health", jacket: "#9a3412", dark: "#5f1f0b", hat: "#3f3f46", skin: "#d9a077" },
    rosa: { name: "Rosa",  role: "The mechanic",   cost: 60, desc: "Starts with a sentry and can place 4", jacket: "#1d4ed8", dark: "#152f7a", hat: "#dc2626", skin: "#b97a50" },
    nell: { name: "Nell",  role: "The beekeeper",  cost: 90, desc: "Starts with Beekeeper. Moves 8% faster", jacket: "#e7dcc0", dark: "#a39670", hat: "#f3ead2", skin: "#8d5a3b" }
  };
  const MODS = {
    fog:   { n: "THICK FOG", c: "#cbd5e1", d: "Husks are harder to see" },
    storm: { n: "THUNDERSTORM", c: "#93c5fd", d: "Lightning lights the field" },
    blood: { n: "BLOOD MOON", c: "#f87171", d: "Faster husks, 60% more scrap" }
  };

  /* ================= 2) the farm (fixed, seeded) ================= */
  const BARN = { x: 1640, y: 1040, w: 320, h: 240 };
  function buildMap() {
    const r = GG.seeded(1337), rects = [], circles = [], lamps = [], corn = [];
    const addR = (x, y, w, h, k, c) => rects.push({ x, y, w, h, k, c });
    addR(380, 300, 280, 190, "house");
    addR(1120, 520, 180, 110, "green");
    addR(1820, 300, 120, 120, "silo");
    // the barn is walk-in: walls with a south, west and north door
    const B = BARN, T = 14;
    addR(B.x, B.y, 120, T, "wall"); addR(B.x + 200, B.y, 120, T, "wall");
    addR(B.x, B.y + B.h - T, 120, T, "wall"); addR(B.x + 200, B.y + B.h - T, 120, T, "wall");
    addR(B.x, B.y, T, 80, "wall"); addR(B.x, B.y + 160, T, 80, "wall");
    addR(B.x + B.w - T, B.y, T, B.h, "wall");
    for (let x = 250; x < 900; x += 150) addR(x, 620, 110, 10, "fence");
    for (let y = 820; y < 1400; y += 150) addR(1500, y, 10, 110, "fence");
    for (let x = 1600; x < 2200; x += 150) addR(x, 760, 110, 10, "fence");
    [[860, 900], [1460, 360], [600, 1150], [2050, 600], [1000, 1250], [300, 900]].forEach(([x, y], i) => addR(x, y, i % 2 ? 46 : 92, i % 2 ? 92 : 46, "car", ["#8f2f2a", "#2f4f8f", "#5a7a2a", "#a0602a", "#4b5563", "#6b3f8f"][i]));
    [[700, 520], [740, 520], [1340, 980], [1376, 980], [1340, 1016], [2140, 1350], [420, 1300], [1900, 520]].forEach(([x, y]) => addR(x, y, 34, 34, "crate"));
    addR(2010, 1130, 44, 34, "gen");
    circles.push({ x: 2080, y: 960, r: 74, k: "pond" }, { x: 560, y: 1420, r: 86, k: "pond" });
    corn.push({ x: 180, y: 1010, w: 270, h: 200 }, { x: 740, y: 150, w: 300, h: 190 }, { x: 1190, y: 1300, w: 260, h: 180 }, { x: 2020, y: 170, w: 250, h: 200 }, { x: 760, y: 1010, w: 200, h: 170 });
    const clear = (x, y, rad) => {
      if (Math.hypot(x - MW / 2, y - MH / 2) < 230) return false;
      if (x > B.x - 70 && x < B.x + B.w + 130 && y > B.y - 80 && y < B.y + B.h + 80) return false;
      if (Math.abs(y - MH / 2) < 62 + rad || Math.abs(x - MW / 2) < 62 + rad) return false;
      for (const q of rects) if (x > q.x - rad - 20 && x < q.x + q.w + rad + 20 && y > q.y - rad - 20 && y < q.y + q.h + rad + 20) return false;
      for (const q of corn) if (x > q.x - rad && x < q.x + q.w + rad && y > q.y - rad && y < q.y + q.h + rad) return false;
      for (const c of circles) if (Math.hypot(c.x - x, c.y - y) < c.r + rad + 30) return false;
      return x > 60 && y > 60 && x < MW - 60 && y < MH - 60;
    };
    for (let i = 0, tries = 0; i < 10 && tries < 400; tries++) { const x = 100 + r() * (MW - 200), y = 100 + r() * (MH - 200); if (clear(x, y, 20)) { circles.push({ x, y, r: 18, k: "hay" }); i++; } }
    for (let i = 0, tries = 0; i < 46 && tries < 3000; tries++) {
      const edge = r() < 0.6, x = edge ? (r() < 0.5 ? 70 + r() * 260 : MW - 70 - r() * 260) : 100 + r() * (MW - 200);
      const y = edge && r() < 0.5 ? (r() < 0.5 ? 70 + r() * 200 : MH - 70 - r() * 200) : 100 + r() * (MH - 200);
      const rad = 22 + r() * 16; if (clear(x, y, rad)) { circles.push({ x, y, r: rad, k: "tree", s: r() }); i++; }
    }
    [[MW / 2 - 160, MH / 2 + 120], [MW / 2 + 170, MH / 2 - 60], [560, 560], [1800, 1000], [900, 1450], [2000, 200], [250, 1450], [1300, 160]].forEach(([x, y]) => lamps.push({ x, y }));
    lamps.push({ x: 1800, y: 1160, r: 120, ind: true }); // lantern in the barn
    // blocked cells for path finding (inflated a little so husks don't clip corners); "tall" cells also stop bullets and light
    const blocked = new Uint8Array(GW * GH), pad = 10;
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const cx = gx * CELL + CELL / 2, cy = gy * CELL + CELL / 2;
      let b = false;
      for (const q of rects) if (cx > q.x - pad && cx < q.x + q.w + pad && cy > q.y - pad && cy < q.y + q.h + pad) { b = true; break; }
      if (!b) for (const c of circles) if (Math.hypot(c.x - cx, c.y - cy) < c.r + pad) { b = true; break; }
      blocked[gy * GW + gx] = b ? 1 : 0;
    }
    return { rects, circles, lamps, corn, blocked, tallR: rects.filter(q => q.k !== "fence" && q.k !== "gen"), tallC: circles.filter(c => c.k !== "pond"), trees: circles.filter(c => c.k === "tree") };
  }
  let MAP = null;
  const map = () => MAP || (MAP = buildMap());
  const BARRELS = [[930, 700], [1330, 700], [1530, 960], [720, 860], [1130, 1130], [1610, 420], [480, 780], [2010, 1240], [1900, 860], [1040, 470], [340, 1240], [1580, 1380]];
  const SPOTS = [[720, 720], [1560, 640], [900, 1330], [1700, 880], [1050, 390], [500, 1000], [2100, 450], [1400, 1200], [1800, 1160]]; // where objectives can appear

  /* ================= 3) art ================= */
  const INK = "rgba(9,12,10,.85)";
  const shape = (c, fill, path, lw = 1.2, ink = INK) => { c.beginPath(); path(c); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.strokeStyle = ink; c.lineWidth = lw; c.stroke(); } };
  const blob = (c, fill, x, y, rx, ry = rx, rot = 0, lw = 1.2) => shape(c, fill, g => g.ellipse(x, y, rx, ry, rot, 0, TAU), lw);
  const box = (c, fill, x, y, w, h, r = 1, lw = 1.2) => shape(c, fill, g => g.roundRect(x, y, w, h, r), lw);
  const spr = {};
  // sprite cache: draws once at `q` pixels per unit, centred on 0,0
  function sprite(key, ext, q, draw) {
    let s = spr[key]; if (s) return s;
    s = document.createElement("canvas"); s.width = s.height = Math.ceil(ext * 2 * q); s.ext = ext;
    const c = s.getContext("2d"); c.scale(q, q); c.translate(ext, ext); c.lineJoin = c.lineCap = "round"; draw(c);
    return (spr[key] = s);
  }
  const put = (ctx, s, k = 1) => ctx.drawImage(s, -s.ext * k, -s.ext * k, s.ext * 2 * k, s.ext * 2 * k);

  /* ---- ground, baked in chunks so it costs one drawImage per chunk ---- */
  function grassTile() { // wraps seamlessly
    return GG.cache("da-grass2", 256, 256, c => {
      const r = GG.seeded(77), wrap = (x, y, m, f) => { for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) if (x + ox > -m && x + ox < 256 + m && y + oy > -m && y + oy < 256 + m) f(x + ox, y + oy); };
      c.fillStyle = "#3a4d2d"; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 46; i++) { const s = 14 + r() * 34, k = r(), x0 = r() * 256, y0 = r() * 256; wrap(x0, y0, s, (x, y) => { const g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, k < 0.45 ? "rgba(92,118,62,.38)" : k < 0.8 ? "rgba(32,46,28,.42)" : "rgba(98,80,48,.3)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2); }); }
      c.lineWidth = 1.1; c.lineCap = "round";
      for (let i = 0; i < 520; i++) { const x0 = r() * 256, y0 = r() * 256, l = 3 + r() * 6, b = (r() - 0.5) * 5, k = r(); c.strokeStyle = k < 0.4 ? "rgba(122,152,84,.6)" : k < 0.8 ? "rgba(34,50,28,.75)" : "rgba(160,156,96,.35)"; wrap(x0, y0, 10, (x, y) => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + b * 0.3, y - l * 0.6, x + b, y - l); c.stroke(); }); }
    });
  }
  const CH = 400, CS = 1.5, chunks = {};
  let ground = null;
  function groundPlan() { // seeded details spread over the whole farm
    if (ground) return ground;
    const r = GG.seeded(4242), blots = [], bits = [];
    for (let i = 0; i < 90; i++) blots.push({ x: r() * MW, y: r() * MH, r: 90 + r() * 190, c: ["rgba(18,30,18,.34)", "rgba(104,122,62,.2)", "rgba(92,70,42,.26)"][Math.floor(r() * 3)] });
    const M = map(), off = (x, y) => M.rects.some(q => x > q.x - 8 && x < q.x + q.w + 8 && y > q.y - 8 && y < q.y + q.h + 8) || (x > BARN.x && x < BARN.x + BARN.w && y > BARN.y && y < BARN.y + BARN.h);
    for (let i = 0; i < 900; i++) { const x = r() * MW, y = r() * MH, k = r(); if (off(x, y)) { r(); r(); continue; } bits.push({ x, y, k: k < 0.52 ? "tuft" : k < 0.66 ? "stone" : k < 0.84 ? "leaf" : k < 0.945 ? "flower" : k < 0.965 ? "shroom" : k < 0.985 ? "plank" : "bone", s: 0.7 + r() * 0.8, a: r() * TAU }); }
    const roads = [
      [[-20, 808], [300, 792], [620, 812], [900, 796], [1200, 800], [1500, 806], [1850, 792], [2140, 810], [2420, 800]],
      [[1204, -20], [1192, 260], [1212, 480], [1200, 800], [1190, 1080], [1210, 1350], [1200, 1620]],
      [[1200, 800], [1000, 730], [760, 660], [600, 560], [520, 500]], [[1500, 806], [1650, 900], [1790, 980], [1800, 1040]], [[1800, 1280], [1770, 1400], [1600, 1480], [1210, 1500]]
    ];
    return (ground = { blots, bits, roads });
  }
  function road(c, pts, w, col) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } const e = pts[pts.length - 1]; c.lineTo(e[0], e[1]); c.stroke(); }
  function chunk(ix, iy) {
    const key = ix + "," + iy; if (chunks[key]) return chunks[key];
    const cv = document.createElement("canvas"); cv.width = cv.height = CH * CS; const c = cv.getContext("2d"); c.scale(CS, CS); c.translate(-ix * CH, -iy * CH);
    const x0 = ix * CH, y0 = iy * CH, M = map(), G = groundPlan(), near = (x, y, m) => x > x0 - m && x < x0 + CH + m && y > y0 - m && y < y0 + CH + m;
    const g = grassTile(); for (let ty = Math.floor(y0 / 256); ty * 256 < y0 + CH; ty++) for (let tx = Math.floor(x0 / 256); tx * 256 < x0 + CH; tx++) c.drawImage(g, tx * 256, ty * 256, 256, 256);
    for (const b of G.blots) if (near(b.x, b.y, b.r)) { const q = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r); q.addColorStop(0, b.c); q.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = q; c.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2); }
    // dirt roads and the yard
    G.roads.forEach((p, i) => { const w = i < 2 ? 1 : 0.62; [[98, "rgba(78,62,42,.28)"], [82, "rgba(98,78,54,.5)"], [64, "rgba(116,93,64,.6)"]].forEach(([lw, col]) => road(c, p, lw * w, col)); });
    { const q = c.createRadialGradient(1200, 800, 40, 1200, 800, 190); q.addColorStop(0, "rgba(120,96,66,.85)"); q.addColorStop(0.7, "rgba(104,82,56,.5)"); q.addColorStop(1, "rgba(90,70,48,0)"); c.fillStyle = q; c.fillRect(1000, 600, 400, 400); }
    G.roads.slice(0, 2).forEach(p => { for (const o of [-17, 17]) road(c, p.map(a => p === G.roads[0] ? [a[0], a[1] + o] : [a[0] + o, a[1]]), 7, "rgba(62,48,33,.42)"); });
    for (const b of G.bits) if (near(b.x, b.y, 24)) drawBit(c, b);
    // corn soil
    for (const q of M.corn) if (near(q.x + q.w / 2, q.y + q.h / 2, 260)) { c.fillStyle = "rgba(58,42,28,.72)"; c.beginPath(); c.roundRect(q.x - 8, q.y - 8, q.w + 16, q.h + 16, 14); c.fill(); c.strokeStyle = "rgba(28,20,13,.5)"; c.lineWidth = 4; for (let y = q.y + 8; y < q.y + q.h; y += 20) { c.beginPath(); c.moveTo(q.x, y); c.lineTo(q.x + q.w, y); c.stroke(); } }
    // barn floor
    if (near(BARN.x + 160, BARN.y + 120, 260)) paintBarnFloor(c);
    for (const t of M.trees) if (near(t.x, t.y, 80)) { c.fillStyle = "rgba(4,10,8,.38)"; c.beginPath(); c.ellipse(t.x + 14, t.y + 17, t.r * 1.35, t.r * 1.25, 0, 0, TAU); c.fill(); }
    for (const q of M.circles) if (q.k !== "tree" && near(q.x, q.y, 130)) paintCircle(c, q);
    for (const q of M.rects) if (near(q.x + q.w / 2, q.y + q.h / 2, 190)) paintRect(c, q);
    return (chunks[key] = cv);
  }
  function drawBit(c, b) {
    c.save(); c.translate(b.x, b.y); c.scale(b.s, b.s);
    if (b.k === "tuft") { c.strokeStyle = "#7f9a55"; c.lineWidth = 1.3; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i, 0); c.quadraticCurveTo(i * 1.4, -5, i * 2.4, -9 + Math.abs(i)); c.stroke(); } }
    else if (b.k === "stone") { blob(c, "#6d7068", 0, 0, 5, 3.6, b.a, 1); c.fillStyle = "rgba(220,228,220,.28)"; c.beginPath(); c.ellipse(-1.4, -1.2, 2.2, 1.3, b.a, 0, TAU); c.fill(); }
    else if (b.k === "leaf") { c.rotate(b.a); c.fillStyle = ["#8a5a24", "#a06a2c", "#6d4a20"][Math.floor(b.a) % 3]; c.beginPath(); c.ellipse(0, 0, 4, 1.8, 0, 0, TAU); c.ellipse(9, 4, 3.4, 1.6, 1, 0, TAU); c.fill(); }
    else if (b.k === "flower") { const col = ["#d8b4e2", "#e9d27a", "#c9dbe8"][Math.floor(b.a) % 3]; for (const [x, y] of [[0, 0], [7, 3], [3, -6]]) { c.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * 1.7, y + Math.sin(a) * 1.7, 1.2, 0, TAU); c.fill(); } c.fillStyle = "#6b4a12"; c.beginPath(); c.arc(x, y, 0.9, 0, TAU); c.fill(); } }
    else if (b.k === "shroom") { blob(c, "#a8432f", 0, 0, 3.6, 3.2, 0, 1); c.fillStyle = "#f3e3cf"; c.beginPath(); c.arc(-1, -1, 0.8, 0, TAU); c.arc(1.3, 0.4, 0.6, 0, TAU); c.fill(); blob(c, "#b9563c", 6, 3, 2.4, 2.1, 0, 0.8); }
    else if (b.k === "plank") { c.rotate(b.a); box(c, "#6a5237", -16, -3, 32, 6, 1, 1); c.strokeStyle = "rgba(30,20,12,.5)"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-14, 0); c.lineTo(12, 0.6); c.stroke(); }
    else { c.rotate(b.a); c.strokeStyle = "#c9c2ae"; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, 0); c.lineTo(6, 0); c.stroke(); c.fillStyle = "#c9c2ae"; for (const x of [-6, 6]) { c.beginPath(); c.arc(x, -1.3, 1.6, 0, TAU); c.arc(x, 1.3, 1.6, 0, TAU); c.fill(); } }
    c.restore();
  }
  function paintBarnFloor(c) {
    const { x, y, w, h } = BARN, r = GG.seeded(9);
    c.fillStyle = "#5a4630"; c.fillRect(x, y, w, h);
    for (let i = 0; i < h; i += 16) { c.fillStyle = `rgba(${r() < 0.5 ? "30,20,12" : "150,118,78"},${0.08 + r() * 0.14})`; c.fillRect(x, y + i, w, 15); c.fillStyle = "rgba(20,13,8,.6)"; c.fillRect(x, y + i + 15, w, 1.4); for (let k = 0; k < 4; k++) c.fillRect(x + r() * w, y + i, 1.4, 15); }
    c.strokeStyle = "rgba(214,178,84,.5)"; c.lineWidth = 1.2; for (let i = 0; i < 170; i++) { const a = r() * TAU, px = x + 20 + r() * (w - 40), py = y + 20 + r() * (h - 40); c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * 9, py + Math.sin(a) * 9); c.stroke(); }
  }
  function roofTiles(c, x, y, w, h, base, light, dark, rows, seed) {
    const r = GG.seeded(seed); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = base; c.fillRect(x, y, w, h);
    const rh = h / rows; for (let j = 0; j < rows; j++) for (let i = -1; i * 16 < w; i++) { const px = x + i * 16 + (j % 2) * 8, k = r(); c.fillStyle = k < 0.3 ? light : k < 0.6 ? dark : base; c.fillRect(px, y + j * rh, 15.2, rh); c.fillStyle = "rgba(0,0,0,.32)"; c.fillRect(px, y + j * rh + rh - 1.6, 16, 1.6); c.fillRect(px + 15, y + j * rh, 1, rh); if (k > 0.96) { c.fillStyle = "rgba(0,0,0,.55)"; c.fillRect(px + 2, y + j * rh + 1, 12, rh - 2); } }
    c.restore();
  }
  function planks(c, x, y, w, h, cols, seed) { // barn roof boards run from ridge to eave
    const r = GG.seeded(seed); for (let i = 0; i < w; i += 13) { c.fillStyle = cols[Math.floor(r() * 3)]; c.fillRect(x + i, y, 13, h); c.fillStyle = "rgba(0,0,0,.38)"; c.fillRect(x + i + 12, y, 1.2, h); c.fillStyle = "rgba(255,225,200,.07)"; c.fillRect(x + i, y, 2, h); const k = y + r() * h; c.fillStyle = "rgba(20,8,6,.45)"; c.fillRect(x + i, k, 12, 1.2); if (r() > 0.93) c.fillRect(x + i + 1, k, 10, 14); }
  }
  function gable(c, x, y, w, h, cols, seed, boards) { // two roof slopes: the north side catches moonlight
    c.fillStyle = "rgba(3,8,8,.45)"; c.fillRect(x + 14, y + 16, w, h);
    if (boards) { planks(c, x, y, w, h / 2, cols, seed); planks(c, x, y + h / 2, w, h / 2, [cols[2], cols[3], cols[2]], seed + 1); }
    else { roofTiles(c, x, y, w, h / 2, cols[0], cols[1], cols[2], Math.round(h / 24), seed); roofTiles(c, x, y + h / 2, w, h / 2, cols[2], cols[0], cols[3], Math.round(h / 24), seed + 1); }
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "rgba(190,210,255,.14)"); g.addColorStop(0.49, "rgba(190,210,255,.05)"); g.addColorStop(0.5, "rgba(0,0,0,.12)"); g.addColorStop(1, "rgba(0,0,0,.34)"); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.fillStyle = "rgba(230,236,240,.25)"; c.fillRect(x, y + h / 2 - 3, w, 3); c.fillStyle = "rgba(0,0,0,.45)"; c.fillRect(x, y + h / 2, w, 3);
    c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(x, y, w, h);
  }
  function paintRect(c, q) {
    const { x, y, w, h } = q;
    if (q.k === "house") {
      c.fillStyle = "rgba(3,8,8,.4)"; c.fillRect(x + 80, y + h + 10, 140, 34);
      box(c, "#6b5136", x + 70, y + h - 2, 140, 30, 2, 2); c.strokeStyle = "rgba(25,16,9,.6)"; c.lineWidth = 1.2; for (let i = 10; i < 140; i += 11) { c.beginPath(); c.moveTo(x + 70 + i, y + h); c.lineTo(x + 70 + i, y + h + 27); c.stroke(); }
      gable(c, x, y, w, h, ["#5b5f68", "#6d727c", "#4a4e57", "#3d4149"], 5);
      box(c, "#7a4a3a", x + w * 0.7, y + 22, 30, 34, 2, 2); box(c, "#1b1614", x + w * 0.7 + 7, y + 29, 16, 20, 2, 1.2);
      box(c, "#3b3f47", x + 42, y + h - 62, 44, 40, 3, 2); box(c, "#ffd98a", x + 50, y + h - 34, 28, 10, 2, 1.4);
      box(c, "#3b3f47", x + w - 86, y + h - 62, 44, 40, 3, 2); box(c, "#2b3038", x + w - 78, y + h - 34, 28, 10, 2, 1.4);
    } else if (q.k === "wall") { c.fillStyle = "rgba(3,8,8,.35)"; c.fillRect(x + 6, y + 8, w, h); box(c, "#7d2d24", x, y, w, h, 1, 2); c.fillStyle = "rgba(255,220,190,.16)"; c.fillRect(x + 1, y + 1, w - 2, 3); }
    else if (q.k === "green") {
      c.fillStyle = "rgba(3,8,8,.35)"; c.fillRect(x + 9, y + 11, w, h); c.fillStyle = "#3d3324"; c.fillRect(x, y, w, h);
      const r = GG.seeded(3); for (let j = 0; j < 3; j++) { c.fillStyle = "#2b2116"; c.fillRect(x + 8, y + 10 + j * 33, w - 16, 24); for (let i = 0; i < 15; i++) { const px = x + 14 + i * 11 + r() * 4, py = y + 16 + j * 33 + r() * 12; blob(c, ["#4f9a4a", "#6cb858", "#3c7d42"][Math.floor(r() * 3)], px, py, 5 + r() * 2.5, 4.4, r() * 3, 0.9); if (r() < 0.35) { c.fillStyle = r() < 0.5 ? "#e5533d" : "#f2b84b"; c.beginPath(); c.arc(px + 1, py - 1, 1.9, 0, TAU); c.fill(); } } }
      c.fillStyle = "rgba(190,240,225,.15)"; c.fillRect(x, y, w, h); c.strokeStyle = "rgba(222,240,236,.6)"; c.lineWidth = 2; for (let i = 0; i <= w; i += 30) { c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i, y + h); c.stroke(); } c.beginPath(); c.moveTo(x, y + h / 2); c.lineTo(x + w, y + h / 2); c.stroke();
      c.fillStyle = "rgba(255,255,255,.12)"; c.beginPath(); c.moveTo(x + 20, y); c.lineTo(x + 50, y); c.lineTo(x + 10, y + h); c.lineTo(x, y + h); c.lineTo(x, y + 40); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.4; c.strokeRect(x, y, w, h);
    } else if (q.k === "silo") {
      const cx = x + w / 2, cy = y + h / 2, R = w / 2; c.fillStyle = "rgba(3,8,8,.45)"; c.beginPath(); c.arc(cx + 18, cy + 21, R, 0, TAU); c.fill();
      const g = c.createRadialGradient(cx - 22, cy - 24, 6, cx, cy, R); g.addColorStop(0, "#d2d6d6"); g.addColorStop(0.6, "#8b9292"); g.addColorStop(1, "#4b5254"); blob(c, g, cx, cy, R, R, 0, 3);
      c.strokeStyle = "rgba(20,26,28,.4)"; c.lineWidth = 1.4; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; c.beginPath(); c.moveTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.stroke(); } blob(c, "#727a7b", cx, cy, 12, 12, 0, 2);
      c.fillStyle = "rgba(140,70,30,.35)"; c.beginPath(); c.ellipse(cx + 20, cy + 24, 14, 8, 0.7, 0, TAU); c.fill();
    } else if (q.k === "fence") {
      c.fillStyle = "rgba(3,8,8,.35)"; c.fillRect(x + 4, y + 6, w, h);
      if (w > h) { box(c, "#86694a", x, y, w, 4, 1, 1); box(c, "#73583c", x, y + 6, w, 4, 1, 1); for (let i = 0; i <= w; i += 27) box(c, "#94765a", x + i - 4, y - 3, 8, h + 6, 2, 1.3); }
      else { box(c, "#86694a", x, y, 4, h, 1, 1); box(c, "#73583c", x + 6, y, 4, h, 1, 1); for (let i = 0; i <= h; i += 27) box(c, "#94765a", x - 3, y + i - 4, w + 6, 8, 2, 1.3); }
    } else if (q.k === "car") {
      c.save(); c.translate(x + w / 2, y + h / 2); if (h > w) c.rotate(Math.PI / 2); const L = Math.max(w, h), H = Math.min(w, h);
      c.fillStyle = "rgba(3,8,8,.42)"; c.beginPath(); c.roundRect(-L / 2 + 6, -H / 2 + 8, L, H, 10); c.fill();
      for (const [a, b] of [[-30, -H / 2 - 2], [20, -H / 2 - 2], [-30, H / 2 - 4], [20, H / 2 - 4]]) box(c, "#17181a", a, b, 14, 6, 2, 1);
      const g = c.createLinearGradient(0, -H / 2, 0, H / 2); g.addColorStop(0, "rgba(255,255,255,.28)"); g.addColorStop(0.4, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,0,0,.35)");
      box(c, q.c, -L / 2, -H / 2, L, H, 11, 2); box(c, g, -L / 2, -H / 2, L, H, 11, 0);
      box(c, "#16202b", -18, -H / 2 + 6, 42, H - 12, 6, 1.6); box(c, q.c, -9, -H / 2 + 8, 24, H - 16, 4, 1); c.fillStyle = "rgba(190,215,240,.2)"; c.beginPath(); c.moveTo(-16, -H / 2 + 9); c.lineTo(-11, -H / 2 + 9); c.lineTo(-15, H / 2 - 9); c.lineTo(-16, H / 2 - 9); c.fill();
      c.fillStyle = "rgba(110,58,24,.6)"; c.beginPath(); c.ellipse(-34, 8, 8, 5, 0.4, 0, TAU); c.ellipse(34, -9, 6, 4, 0, 0, TAU); c.fill(); c.strokeStyle = "rgba(230,240,255,.4)"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-14, 2); c.lineTo(-9, -5); c.moveTo(-14, 2); c.lineTo(-10, 7); c.stroke();
      box(c, "#d9d2b0", -L / 2 + 1, -H / 2 + 5, 4, 8, 1, 0.8); box(c, "#4b473d", -L / 2 + 1, H / 2 - 13, 4, 8, 1, 0.8); c.restore();
    } else if (q.k === "gen") {
      c.fillStyle = "rgba(3,8,8,.4)"; c.fillRect(x + 6, y + 8, w, h); box(c, "#c08a1e", x, y, w, h, 4, 2); box(c, "#27292c", x + 5, y + 6, 20, h - 12, 2, 1.2); c.strokeStyle = "#5b6166"; c.lineWidth = 1.4; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x + 8, y + 10 + i * 4); c.lineTo(x + 22, y + 10 + i * 4); c.stroke(); } box(c, "#3b3f43", x + 30, y + 6, 9, 10, 1, 1); c.fillStyle = "#4ade80"; c.fillRect(x + 32, y + 9, 4, 3);
    } else {
      c.fillStyle = "rgba(3,8,8,.4)"; c.fillRect(x + 5, y + 7, w, h); box(c, "#9c7142", x, y, w, h, 2, 2); c.strokeStyle = "rgba(50,30,14,.6)"; c.lineWidth = 1.2; for (let i = 8; i < h; i += 8) { c.beginPath(); c.moveTo(x + 1, y + i); c.lineTo(x + w - 1, y + i); c.stroke(); }
      c.strokeStyle = "#c39358"; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 5, y + 5); c.lineTo(x + w - 5, y + h - 5); c.stroke(); c.strokeStyle = "#b5854c"; c.strokeRect(x + 3, y + 3, w - 6, h - 6); c.strokeStyle = INK; c.lineWidth = 1.6; c.strokeRect(x, y, w, h);
    }
  }
  function paintCircle(c, q) {
    if (q.k === "hay") {
      c.fillStyle = "rgba(3,8,8,.4)"; c.beginPath(); c.arc(q.x + 7, q.y + 9, q.r, 0, TAU); c.fill(); blob(c, "#c79a3a", q.x, q.y, q.r, q.r, 0, 2);
      c.lineWidth = 1.4; for (let i = 0; i < 5; i++) { c.strokeStyle = i % 2 ? "#e2bd62" : "#94691c"; c.beginPath(); c.arc(q.x, q.y, q.r * (0.18 + i * 0.17), i, i + 5.2); c.stroke(); }
      const r = GG.seeded(Math.floor(q.x)); c.strokeStyle = "rgba(214,178,84,.7)"; for (let i = 0; i < 14; i++) { const a = r() * TAU, d = q.r + r() * 9; c.beginPath(); c.moveTo(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d); c.lineTo(q.x + Math.cos(a + 0.3) * (d + 5), q.y + Math.sin(a + 0.3) * (d + 5)); c.stroke(); }
    } else { // pond
      blob(c, "#5a4a33", q.x, q.y, q.r + 9, q.r + 5, 0, 0); const g = c.createRadialGradient(q.x - 20, q.y - 20, 8, q.x, q.y, q.r); g.addColorStop(0, "#3f7088"); g.addColorStop(1, "#1c3b4a"); blob(c, g, q.x, q.y, q.r, q.r - 3, 0, 2);
      const r = GG.seeded(Math.floor(q.x)); for (let i = 0; i < 8; i++) { const a = r() * TAU, d = r() * q.r * 0.7; const x = q.x + Math.cos(a) * d, y = q.y + Math.sin(a) * d; shape(c, "#4f8a47", k => { k.moveTo(x, y); k.arc(x, y, 8, a, a + 5.6); k.closePath(); }, 1); if (i % 3 === 0) blob(c, "#efb8d2", x + 1, y, 2.6, 2.6, 0, 0.8); }
      c.strokeStyle = "#7f9a55"; c.lineWidth = 2; for (let i = 0; i < 26; i++) { const a = r() * TAU, x = q.x + Math.cos(a) * (q.r + 2), y = q.y + Math.sin(a) * (q.r + 1); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 6, y - 8 - r() * 7); c.stroke(); }
    }
  }
  const barnRoof = () => GG.cache("da-barnroof", 370, 290, c => {
    gable(c, 12, 12, BARN.w + 16, BARN.h + 16, ["#8c3529", "#a3463a", "#742a20", "#5c2119"], 21, true);
    c.strokeStyle = "#efe3cb"; c.lineWidth = 4; c.strokeRect(16, 16, BARN.w + 8, BARN.h + 8); box(c, "#cfd6da", 160, 118, 36, 36, 18, 2); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(164, 136); c.lineTo(192, 136); c.moveTo(178, 122); c.lineTo(178, 150); c.stroke();
  });
  function treeSprite(v) {
    return sprite("tree" + v, 64, 2, c => {
      const r = GG.seeded(60 + v), pal = [["#16331f", "#214a2b", "#33683a", "#4f8a4c"], ["#1c3420", "#2a4c28", "#446a33", "#6a8f45"], ["#33291a", "#54401f", "#7c5a28", "#a77a35"]][v % 3];
      for (let k = 0; k < 4; k++) for (let i = 0; i < 15 - k * 3; i++) { const a = i / (15 - k * 3) * TAU + r(), d = (34 - k * 10) * (0.75 + r() * 0.4), s = 15 - k * 2.2; blob(c, pal[k], Math.cos(a) * d - k * 2.4, Math.sin(a) * d - k * 2.8, s, s * 0.9, a, k === 0 ? 1.6 : 0); }
      blob(c, pal[2], -4, -5, 14, 13, 0, 0);
      for (let i = 0; i < 80; i++) { const a = r() * TAU, d = r() * 44; c.fillStyle = r() < 0.5 ? "rgba(8,18,10,.35)" : pal[3]; c.globalAlpha = 0.6; c.beginPath(); c.ellipse(Math.cos(a) * d - 3, Math.sin(a) * d - 3, 3.2, 1.6, a, 0, TAU); c.fill(); }
    });
  }
  const cornSprite = v => sprite("corn" + v, 16, 2.5, c => {
    const r = GG.seeded(300 + v); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r() * 0.6, l = 10 + r() * 5; c.strokeStyle = INK; c.lineWidth = 4; const p = () => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a) * l * 0.6, Math.sin(a) * l * 0.6 - 3, Math.cos(a) * l, Math.sin(a) * l); c.stroke(); }; p(); c.strokeStyle = ["#5d8a33", "#79a83f", "#4a7430"][i % 3]; c.lineWidth = 2.6; p(); }
    blob(c, "#e8bf4c", 1, -1, 2.6, 4, 0.6, 1); blob(c, "#d8c78a", -2, -3, 1.8, 1.8, 0, 0.8);
  });

  /* ---- guns: used in hands and as shop icons, muzzle toward +x ---- */
  function paintGun(c, id) {
    if (id === "pistol") { box(c, "#6b7280", 0, -2.2, 13, 4.4, 1, 1); box(c, "#3b2f26", -3, -1.8, 5, 3.6, 1, 1); c.fillStyle = "#d1d5db"; c.fillRect(2, -1.4, 9, 1.2); }
    else if (id === "shotgun") { box(c, "#7a4a22", -8, -2.6, 10, 5.2, 2, 1); box(c, "#4b5563", 2, -2.4, 17, 2.3, 0.8, 0.9); box(c, "#374151", 2, 0.1, 17, 2.3, 0.8, 0.9); box(c, "#95602f", 7, -3, 6, 6, 1.4, 1); }
    else if (id === "smg") { box(c, "#2f3338", -7, -1.6, 7, 3.2, 1, 1); box(c, "#50565e", 0, -3, 11, 6, 1.4, 1); box(c, "#22262a", 10, -1.2, 7, 2.4, 0.6, 0.9); box(c, "#8b929a", 3, 2.4, 3.6, 5, 0.8, 0.9); }
    else if (id === "rifle") { box(c, "#6a3d1a", -10, -2.6, 13, 5.2, 2, 1); box(c, "#3c4249", 3, -1.5, 22, 3, 0.8, 1); box(c, "#1c2126", 1, -4.8, 10, 3, 1.4, 1); blob(c, "#7fd4ff", 11, -3.3, 1.2, 1.5, 0, 0.6); }
    else if (id === "flamer") { box(c, "#b3261c", -8, -4.6, 13, 4, 2, 1); box(c, "#d9a21c", -8, 0.6, 13, 4, 2, 1); box(c, "#3f454b", 4, -2, 14, 4, 1, 1); blob(c, "#ffb13d", 19, 0, 2.2, 2.4, 0, 0.8); }
    else if (id === "launcher") { box(c, "#4a3a26", -8, -2.4, 9, 4.8, 1.6, 1); blob(c, "#5a6a3a", 4, 0, 5.6, 5.6, 0, 1.1); box(c, "#3d4a2c", 7, -3.4, 13, 6.8, 1.2, 1.1); blob(c, "#15190f", 20, 0, 1.6, 3, 0, 0.8); }
    else { box(c, "#33415a", -7, -3, 12, 6, 2, 1); for (let i = 0; i < 3; i++) box(c, "#c98a3a", 5 + i * 4, -3.6, 2.6, 7.2, 1, 0.8); blob(c, "#8fe9ff", 19.5, 0, 3, 3, 0, 1); c.fillStyle = "#fff"; c.beginPath(); c.arc(19, -0.8, 1, 0, TAU); c.fill(); }
  }
  const gunSprite = id => sprite("gun" + id, 28, 4, c => paintGun(c, id));

  /* ---- people ---- */
  function drawFarmer(ctx, p, t, wid, who, k = 1) {
    const F = FOLK[who] || FOLK.june;
    ctx.save(); ctx.translate(p.x, p.y);
    if (p.inv > 0 && p.roll <= 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = 0.55;
    GG.shadow(ctx, 4, 6, 17 * k, 14 * k, 0.45);
    ctx.rotate(p.roll > 0 ? Math.atan2(p.ry, p.rx) : p.aim); ctx.scale(1.2 * k, 1.2 * k); ctx.lineJoin = ctx.lineCap = "round";
    if (p.roll > 0) { // tucked roll
      const a = p.roll * 21; blob(ctx, F.dark, 0, 0, 11, 10, 0, 1.4); blob(ctx, F.jacket, Math.cos(a) * 3, 0, 8, 8.6, 0, 1); blob(ctx, F.hat, Math.cos(a) * 6, 0, 5, 5.6, 0, 1.2); ctx.restore(); return;
    }
    const st = p.moving ? Math.sin(t * 13) * 5 : 0, kick = p.kick || 0;
    blob(ctx, "#33291f", -1 + st, -5.4, 5.6, 3.4, 0, 1.2); blob(ctx, "#33291f", -1 - st, 5.4, 5.6, 3.4, 0, 1.2);
    box(ctx, "#6d5130", -10, -6, 7, 12, 2.4, 1.2); // pack
    ctx.save(); ctx.translate(9 - kick, 5); ctx.drawImage(gunSprite(wid), -28, -28, 56, 56); ctx.restore();
    blob(ctx, F.jacket, -1, 0, 7.6, 12.4, 0, 1.4); ctx.fillStyle = F.dark; ctx.beginPath(); ctx.ellipse(-4, 0, 4, 11, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(3, -8); ctx.lineTo(4, 8); ctx.stroke();
    const arm = (y0, x1, y1) => { ctx.strokeStyle = INK; ctx.lineWidth = 6.8; ctx.beginPath(); ctx.moveTo(0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.strokeStyle = F.jacket; ctx.lineWidth = 4.8; ctx.stroke(); blob(ctx, F.skin, x1 + 1.6, y1, 2.9, 2.7, 0, 1); };
    arm(10, 8 - kick, 6.6); arm(-10, 13 - kick, 2.4);
    blob(ctx, F.skin, 2.4, 0, 5.8, 5.4, 0, 1.2);
    if (who === "nell") { blob(ctx, F.hat, 0, 0, 10, 10, 0, 1.3); ctx.strokeStyle = "rgba(90,80,50,.5)"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(0, 0, 7.6, 0, TAU); ctx.stroke(); blob(ctx, "#fbf5e2", -0.6, 0, 5, 5, 0, 1); }
    else if (who === "walt") { blob(ctx, F.hat, 0, 0, 6.8, 6.6, 0, 1.3); box(ctx, "#8b5a2b", -4, -7.4, 6, 3.4, 1.6, 1); box(ctx, "#8b5a2b", -4, 4, 6, 3.4, 1.6, 1); ctx.fillStyle = "#e5552f"; ctx.fillRect(-1, -4, 2, 8); }
    else { blob(ctx, F.hat, -0.6, 0, 6.6, 6.4, 0, 1.3); shape(ctx, F.hat, g => { g.moveTo(3, -5); g.quadraticCurveTo(10.5, 0, 3, 5); }, 1.2); ctx.fillStyle = "rgba(255,255,255,.22)"; ctx.beginPath(); ctx.ellipse(-2.6, -2, 2.6, 2, 0, 0, TAU); ctx.fill(); if (who === "rosa") { ctx.strokeStyle = "#241812"; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-6.4, 0); ctx.quadraticCurveTo(-11, 1 + st * 0.3, -14, st * 0.5); ctx.stroke(); } }
    ctx.restore();
  }
  function drawDog(ctx, d, t) {
    ctx.save(); ctx.translate(d.x, d.y); GG.shadow(ctx, 3, 4, 11, 8, 0.4); ctx.rotate(d.a); const run = d.moving ? Math.sin(t * 20) * 3 : 0;
    for (const [x, y, s] of [[6, -4, 1], [6, 4, -1], [-6, -4, -1], [-6, 4, 1]]) blob(ctx, "#8a5a2c", x + run * s, y, 3, 1.8, 0, 1);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.4; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.quadraticCurveTo(-14, Math.sin(t * 14) * 4, -17, Math.sin(t * 14) * 5); ctx.stroke(); ctx.strokeStyle = "#c98d4a"; ctx.lineWidth = 2.6; ctx.stroke();
    blob(ctx, "#c98d4a", -1, 0, 10, 5, 0, 1.3); blob(ctx, "#f1dfbd", -4, 1, 4, 2.6, 0, 0); ctx.fillStyle = "#d8342b"; ctx.fillRect(5, -4.4, 2.4, 8.8);
    blob(ctx, "#d79b57", 10, 0, 5, 4.4, 0, 1.2); blob(ctx, "#8a5a2c", 8, -4.4, 3, 1.8, -0.5, 1); blob(ctx, "#8a5a2c", 8, 4.4, 3, 1.8, 0.5, 1); blob(ctx, "#f1dfbd", 14, 0, 2.6, 2, 0, 1); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(16, 0, 1.1, 0, TAU); ctx.fill(); ctx.restore();
  }

  /* ---- husks: painted once per type / look / walk frame, then stamped ---- */
  const LOOK = [ // shirt, pants, hat, skin
    ["#6f8455", "#3d4a5c", "straw", "#93a878"], ["#94493a", "#4a4034", "cap", "#a3a583"], ["#56708a", "#5a4a34", "hair", "#8fa685"], ["#9a7c42", "#39424d", "bald", "#a9ab8c"]
  ];
  function paintHusk(c, type, v, ph) {
    const sw = Math.sin(ph * TAU), L = LOOK[v % 4]; let [shirt, pants, hat, skin] = L;
    const limb = (x0, y0, x1, y1, w, col) => { c.strokeStyle = INK; c.lineWidth = w + 2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
    const claw = (x, y, a, col, n = 3, l = 3.6) => { blob(c, col, x, y, 2.6, 2.4, 0, 1); for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * 0.5; limb(x + Math.cos(b) * 1.6, y + Math.sin(b) * 1.6, x + Math.cos(b) * (1.6 + l), y + Math.sin(b) * (1.6 + l), 1.1, col); } };
    const head = (x, r, col) => { const g = c.createRadialGradient(x - r * 0.3, -r * 0.4, r * 0.2, x, 0, r * 1.1); g.addColorStop(0, "#cfd8b4"); g.addColorStop(0.35, col); g.addColorStop(1, "#4c5a41"); blob(c, g, x, 0, r, r * 0.94, 0, 1.3); c.fillStyle = "rgba(18,24,16,.8)"; c.beginPath(); c.ellipse(x + r * 0.45, -r * 0.42, r * 0.26, r * 0.24, 0, 0, TAU); c.ellipse(x + r * 0.45, r * 0.42, r * 0.26, r * 0.24, 0, 0, TAU); c.fill(); };
    const rot = (n, sd) => { const r = GG.seeded(sd + v * 17); c.fillStyle = "rgba(30,44,18,.65)"; for (let i = 0; i < n; i++) { c.beginPath(); c.ellipse((r() - 0.5) * 9, (r() - 0.5) * 18, 1 + r() * 2, 0.8 + r() * 1.4, r() * 3, 0, TAU); c.fill(); } };
    if (type === "pod") { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; limb(0, 0, Math.cos(a) * 15, Math.sin(a) * 15, 2.4, "#5b4a2a"); } const g = c.createRadialGradient(-3, -3, 1, 0, 0, 12); g.addColorStop(0, "#efffad"); g.addColorStop(0.5, "#a7cc4c"); g.addColorStop(1, "#53702a"); blob(c, g, 0, 0, 11 + sw, 11 + sw, 0, 1.6); c.strokeStyle = "rgba(50,70,20,.7)"; c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, 0, 8, i * 1.6, i * 1.6 + 0.9); c.stroke(); } return; }
    if (type === "crawler") {
      limb(-4, -3, -17, -5 - sw, 3.4, pants); limb(-4, 3, -14, 5, 3.4, pants); c.fillStyle = "rgba(40,60,24,.6)"; c.beginPath(); c.ellipse(-19, 0, 6, 4, 0, 0, TAU); c.fill();
      limb(3, -7, 14 + sw * 5, -9, 3.4, skin); claw(14 + sw * 5, -9, 0, skin); limb(3, 7, 14 - sw * 5, 9, 3.4, skin); claw(14 - sw * 5, 9, 0, skin);
      blob(c, shirt, -3, 0, 11, 7.6, 0, 1.4); c.strokeStyle = "rgba(20,26,18,.5)"; c.lineWidth = 1.2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-9 + i * 4, -5); c.lineTo(-9 + i * 4, 5); c.stroke(); } head(9, 6, skin); return;
    }
    if (type === "burrower") {
      skin = "#a98a62"; for (const s of [-1, 1]) { limb(0, s * 8, 11 + sw * 3 * s, s * 10, 5, "#7a5733"); c.save(); c.translate(12 + sw * 3 * s, s * 10); for (let i = -1; i <= 1; i++) shape(c, "#e9dcc0", g => { g.moveTo(1, i * 3 - 1.4); g.lineTo(9, i * 4); g.lineTo(1, i * 3 + 1.4); g.closePath(); }, 1); c.restore(); }
      blob(c, "#6b4a2b", -3, 0, 11, 12, 0, 1.5); rot(9, 40); c.fillStyle = "rgba(150,110,66,.6)"; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(-8 + (i % 3) * 4, -7 + Math.floor(i / 3) * 7, 1.4, 0, TAU); c.fill(); } head(6, 6.4, skin); shape(c, "#d58c86", g => { g.ellipse(13, 0, 3, 2.4, 0, 0, TAU); }, 1); return;
    }
    if (type === "king") {
      blob(c, "#2d2230", -5, 0, 12, 15, 0, 1.4); for (const s of [-1, 1]) { limb(0, s * 11, 11 + sw * 3 * s, s * 12, 5.4, "#6e5a43"); claw(12 + sw * 3 * s, s * 12, 0, "#8d7a5c", 4, 5); }
      blob(c, "#4b3c30", -1, 0, 9, 13.4, 0, 1.4); c.strokeStyle = "#7f9a45"; c.lineWidth = 1.3; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-8, -9 + i * 4.4); c.quadraticCurveTo(0, -12 + i * 5, 6, -8 + i * 4); c.stroke(); }
      for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; shape(c, i % 2 ? "#5b4430" : "#3b2c1f", g => { g.moveTo(2 + Math.cos(a - 0.22) * 6, Math.sin(a - 0.22) * 6); g.lineTo(2 + Math.cos(a) * (12 + (i % 3) * 2), Math.sin(a) * (12 + (i % 3) * 2)); g.lineTo(2 + Math.cos(a + 0.22) * 6, Math.sin(a + 0.22) * 6); }, 1); }
      head(2, 7, "#a8946c"); c.strokeStyle = "#e0a83a"; c.lineWidth = 2; c.beginPath(); c.arc(1, 0, 6.6, 1.4, TAU - 1.4); c.stroke(); return;
    }
    if (type === "reaper") { // a combine harvester grown through with husk
      for (const [x, y] of [[-8, -11], [-8, 11], [5, -10], [5, 10]]) { box(c, "#1b1c1e", x - 4, y - 2.6, 8, 5.2, 1.6, 1); c.fillStyle = "#3d4043"; c.fillRect(x - 3 + (ph * 6) % 5, y - 2, 1.2, 4); }
      box(c, "#8e2f22", -13, -9, 21, 18, 3, 1.5); box(c, "#a93f2e", -11, -7, 9, 14, 2, 1); box(c, "#1f2a33", 1, -5, 6, 10, 1.6, 1.1); c.fillStyle = "rgba(100,55,20,.6)"; c.beginPath(); c.ellipse(-6, 5, 4, 2, 0, 0, TAU); c.fill();
      box(c, "#5d1f16", 8, -14, 5, 28, 1.4, 1.3); for (let i = 0; i < 9; i++) { const y = -13 + i * 3.2, o = ((ph * 6 + i * 0.7) % 1) * 3; shape(c, "#d5dadd", g => { g.moveTo(12.6, y); g.lineTo(16 + o, y + 1.1); g.lineTo(12.6, y + 2.2); }, 0.8); }
      c.strokeStyle = "#7f9a45"; c.lineWidth = 1.6; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-13, -8 + i * 3); c.bezierCurveTo(-6, -12 + i * 5, 0, i * 3 - 4, 8, -10 + i * 4); c.stroke(); } blob(c, "#ff9a3d", -8, 0, 3 + sw * 0.5, 3 + sw * 0.5, 0, 1); limb(2, -5, 6, -12 + sw, 2.2, "#93a878"); limb(2, 5, 6, 12 - sw, 2.2, "#93a878"); head(4, 4, "#93a878"); return;
    }
    if (type === "mother") {
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, l = 14 + Math.sin(ph * TAU + i * 1.7) * 2; limb(Math.cos(a) * 7, Math.sin(a) * 7, Math.cos(a + 0.2) * l, Math.sin(a + 0.2) * l, 2.2, i % 2 ? "#6b4f70" : "#54405c"); }
      const g = c.createRadialGradient(-3, -3, 2, 0, 0, 12); g.addColorStop(0, "#a884a8"); g.addColorStop(0.6, "#6b4f70"); g.addColorStop(1, "#38283f"); blob(c, g, 0, 0, 11.6 + sw * 0.3, 11.6 + sw * 0.3, 0, 1.4);
      for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 3 + i * 0.8, s = 1.5 + (i % 3) * 0.7 + Math.sin(ph * TAU + i) * 0.25; blob(c, "#bfe36a", Math.cos(a) * d - 1, Math.sin(a) * d, s, s, 0, 0.8); }
      blob(c, "#d8b39a", 4, 0, 5.4, 6.4, 0, 1.2); shape(c, "#2a1524", q => q.ellipse(6.4, 0, 1.6, 2.8 + sw * 0.4, 0, 0, TAU), 0.8); return;
    }
    const big = type === "brute", thin = type === "runner" || type === "screamer", fat = type === "bloater";
    if (type === "runner") { shirt = v % 2 ? "#8a5a34" : "#7d6b3a"; skin = "#b5a884"; } if (type === "spitter") { shirt = "#3f6f6a"; skin = "#86bfae"; } if (type === "screamer") { shirt = "#7d6a94"; skin = "#cfc3d6"; hat = "long"; } if (big) { shirt = "#5d4d40"; pants = "#33445e"; skin = "#98907a"; hat = "bald"; } if (fat) { shirt = "#7c9a45"; skin = "#a9c877"; hat = "bald"; } if (type === "plated") { shirt = "#59646e"; hat = "weld"; }
    // legs
    const st = sw * (thin ? 6.5 : 4.5); blob(c, pants, -1 + st, -5, 5.2, 3.3, 0, 1.2); blob(c, pants, -1 - st, 5, 5.2, 3.3, 0, 1.2);
    // arms, one lower than the other so they look lopsided
    const re = type === "spitter" ? 7 : big ? 12 : 14, aw = big ? 6 : 3.8, sy = fat ? 11 : thin ? 8 : 9.4;
    for (const s of [-1, 1]) { const x1 = re + sw * 2.6 * s - (s > 0 ? 2 : 0), y1 = s * (sy - 1.4); limb(0, s * sy, x1 * 0.5, s * (sy + 0.8), aw + 1, shirt); limb(x1 * 0.5, s * (sy + 0.8), x1, y1, aw, skin); claw(x1, y1, 0, skin, big ? 4 : 3, big ? 4 : 3.6); }
    // torso
    if (fat) { const g = c.createRadialGradient(-3, -4, 2, 0, 0, 13); g.addColorStop(0, "#c5e07e"); g.addColorStop(0.6, shirt); g.addColorStop(1, "#47592a"); blob(c, g, -1, 0, 12.4 + sw * 0.4, 12.8 + sw * 0.4, 0, 1.4); for (const [x, y, r] of [[-6, -6, 3], [2, 8, 2.6], [-5, 6, 2.2], [3, -8, 2.2], [-9, 0, 2]]) { blob(c, "#e3ff8a", x, y, r, r, 0, 0.9); } }
    else { blob(c, shirt, -1, 0, thin ? 6 : big ? 9 : 7.4, thin ? 10 : big ? 14 : 12.4, 0, 1.4); c.fillStyle = "rgba(0,0,0,.24)"; c.beginPath(); c.ellipse(-4, 0, 3.6, thin ? 8 : 11, 0, 0, TAU); c.fill(); }
    if (!fat && type === "walker") { if (v % 4 === 1) { c.strokeStyle = "rgba(30,16,14,.45)"; c.lineWidth = 1.2; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-7, i * 4); c.lineTo(5, i * 4); c.stroke(); } } if (v % 4 === 0 || v % 4 === 3) { c.strokeStyle = pants; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-6, -5); c.lineTo(4, -5.6); c.moveTo(-6, 5); c.lineTo(4, 5.6); c.stroke(); } }
    if (big) { c.strokeStyle = pants; c.lineWidth = 4; c.beginPath(); c.moveTo(-8, -6); c.lineTo(6, -7); c.moveTo(-8, 6); c.lineTo(6, 7); c.stroke(); for (const s of [-1, 1]) blob(c, "#6d5b4b", 1, s * 11, 5, 4.4, 0, 1.1); }
    if (type === "spitter") blob(c, "#8df7e2", 4, 0, 3.4 + sw * 0.5, 4 + sw * 0.5, 0, 1);
    if (!fat) rot(big ? 9 : 6, 11);
    if (type === "plated") { box(c, "#8a959e", 4, -11, 4.6, 22, 1.6, 1.4); box(c, "#a7b1b8", 4.8, -9.6, 2, 8, 0.8, 0.8); c.fillStyle = "#3a4249"; for (const y of [-8.6, -3, 3, 8.6]) { c.beginPath(); c.arc(7, y, 0.9, 0, TAU); c.fill(); } c.fillStyle = "rgba(150,76,30,.6)"; c.beginPath(); c.ellipse(6, 5, 1.8, 3, 0, 0, TAU); c.fill(); }
    // head + hat
    const hr = big ? 6 : thin ? 5.4 : 6.2, hx = type === "plated" ? 1 : 3; head(hx, hr, skin);
    if (hat === "straw") { blob(c, "#c9a24f", hx - 1.6, 0, 8.6, 8.8, 0, 1.2); c.strokeStyle = "rgba(96,66,22,.6)"; c.lineWidth = 0.9; for (const k of [7, 5.4]) { c.beginPath(); c.arc(hx - 1.6, 0, k, 0, TAU); c.stroke(); } blob(c, "#dcb866", hx - 2, 0, 4.4, 4.4, 0, 1); shape(c, skin, g => { g.moveTo(hx + 5, 3); g.lineTo(hx + 7.6, 6); g.lineTo(hx + 3, 5.6); }, 0.8); }
    else if (hat === "cap") { blob(c, "#39557a", hx - 1.8, 0, 5.6, 5.8, 0, 1.2); shape(c, "#2a4060", g => { g.moveTo(hx + 2, -4.6); g.quadraticCurveTo(hx + 8.6, -1, hx + 2.4, 4.6); }, 1); }
    else if (hat === "hair") { shape(c, "#3a2a1e", g => { g.arc(hx - 1.2, 0, 6, 1.2, TAU - 1.2); g.quadraticCurveTo(hx - 2, 0, hx + 1, 5.4); }, 1); }
    else if (hat === "long") { for (let i = 0; i < 6; i++) limb(hx - 2, -4.4 + i * 1.8, hx - 11 - (i % 2) * 3, -6 + i * 2.4 + sw, 1.6, "#e8e2ec"); shape(c, "#efe8f2", g => { g.arc(hx - 1.4, 0, 5.2, 1.1, TAU - 1.1); g.closePath(); }, 1); shape(c, "#2a1030", g => g.ellipse(hx + 3.6, 0, 1.5, 2, 0, 0, TAU), 0.6); }
    else if (hat === "weld") { box(c, "#4a545c", hx - 5, -6.4, 12, 12.8, 3, 1.3); box(c, "#101418", hx + 3, -4, 3.4, 8, 1, 0.9); }
    else { c.strokeStyle = "rgba(60,30,26,.7)"; c.lineWidth = 1.1; c.beginPath(); c.moveTo(hx - 3, -3); c.lineTo(hx, 1); c.moveTo(hx - 3, 0); c.lineTo(hx - 0.4, -2.4); c.stroke(); }
  }
  const FR = 6, SCALE = { king: 1.05, reaper: 1.15, mother: 1.12 };
  function huskSprite(type, v, f, white) {
    const boss = !!ZT[type].boss, key = `z${type}${v}.${f}${white ? "w" : ""}`;
    return spr[key] || sprite(key, boss ? 24 : 21, boss ? 5 : type === "brute" || type === "bloater" ? 3.2 : 2.2, c => {
      paintHusk(c, type, v, f / FR);
      if (white) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-atop"; c.fillStyle = boss ? "rgba(255,255,255,.32)" : "rgba(255,255,255,.75)"; c.fillRect(0, 0, 999, 999); }
    });
  }
  const variants = type => type === "walker" || type === "crawler" ? 4 : type === "runner" ? 2 : 1;
  function drawHusk(ctx, z, t) {
    const T = ZT[z.type], k = z.r / 13 * (SCALE[z.type] || 1.2);
    ctx.save(); ctx.translate(z.x, z.y);
    if (z.under) { // moving mound of dirt
      ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(2, 4, 17, 13, 0, 0, TAU); ctx.fill();
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * 3; blob(ctx, i % 2 ? "#6b5238" : "#83664a", Math.cos(a) * 7, Math.sin(a) * 6, 6, 5, a, 1); } ctx.restore(); return;
    }
    GG.shadow(ctx, 4 * k, 5 * k, z.r * 1.15, z.r, 0.42);
    if (z.elite) { ctx.strokeStyle = `rgba(255,208,74,${0.5 + Math.sin(t * 6) * 0.25})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, z.r * 1.5, 0, TAU); ctx.stroke(); }
    if (z.haste > 0) { ctx.strokeStyle = "rgba(233,179,255,.45)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, z.r * 1.35, t * 9, t * 9 + 4); ctx.stroke(); }
    ctx.rotate(z.face);
    const f = Math.floor((t * (z.type === "runner" || z.haste > 0 ? 13 : z.charge > 0 ? 18 : 6.5) + z.id * 1.7)) % FR;
    if (z.wind > 0) ctx.translate((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
    put(ctx, huskSprite(z.type, z.v || 0, f, z.flash > 0), k);
    ctx.restore();
    if (z.slow > 0) { ctx.fillStyle = "rgba(147,197,253,.22)"; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * 1.2, 0, TAU); ctx.fill(); }
    if (z.hp < z.mhp && !T.boss) { const w = z.r * 2; ctx.fillStyle = "rgba(0,0,0,.65)"; ctx.fillRect(z.x - w / 2 - 1, z.y - z.r - 14, w + 2, 5); ctx.fillStyle = z.elite ? "#ffd04a" : "#a3e635"; ctx.fillRect(z.x - w / 2, z.y - z.r - 13, w * Math.max(0, z.hp / z.mhp), 3); }
  }
  // glowing eyes sit on top of the darkness, so you can spot husks at night
  function drawEyes(ctx, z, t) {
    if (z.under || z.type === "pod") return;
    const k = z.r / 13 * (SCALE[z.type] || 1.2), off = { crawler: 12, burrower: 9, mother: 7, reaper: 9, plated: 6 }[z.type] || 6, sp = z.type === "reaper" ? 6 : 2.7;
    const ex = z.x + Math.cos(z.face) * off * k, ey = z.y + Math.sin(z.face) * off * k, px = -Math.sin(z.face) * sp * k, py = Math.cos(z.face) * sp * k;
    const c = (z.charge > 0 || z.wind > 0) && z.type !== "screamer" ? "#fff04a" : ZT[z.type].eye, r = Math.max(1.15, 0.95 * k), a = 0.8 + Math.sin(t * 5 + z.id) * 0.2;
    const g = sprite("eye" + c, 8, 4, q => { const gr = q.createRadialGradient(0, 0, 0, 0, 0, 8); gr.addColorStop(0, "#fff"); gr.addColorStop(0.16, c); gr.addColorStop(0.32, c + "66"); gr.addColorStop(1, c + "00"); q.fillStyle = gr; q.fillRect(-8, -8, 16, 16); });
    ctx.globalAlpha = a; const e = r * 5.4; ctx.drawImage(g, ex + px - e, ey + py - e, e * 2, e * 2); ctx.drawImage(g, ex - px - e, ey - py - e, e * 2, e * 2); ctx.globalAlpha = 1;
  }

  /* ================= 4) sound (built on the shared synth) ================= */
  const last = {};
  const GAP = { smg: 60, flame: 110, groan: 500, arc: 90, clink: 80, rain: 330 };
  function snd(name) {
    const A = GG.audio; if (!A || !A.pref.sfx) return;
    const now = performance.now(); if (last[name] && now - last[name] < (GAP[name] || 40)) return; last[name] = now;
    const n = (d, o) => A.noise(d, o), tn = (f, d, o) => A.tone(f, d, o), j = 0.9 + Math.random() * 0.2;
    try {
      if (name === "pistol") { n(0.13, { f: 3200 * j, fTo: 350, v: 0.3 }); tn(150 * j, 0.08, { type: "square", v: 0.06, to: 55 }); }
      else if (name === "shotgun") { n(0.34, { f: 2400 * j, fTo: 130, v: 0.44 }); tn(95, 0.18, { v: 0.22, to: 38 }); n(0.05, { filter: "highpass", f: 2600, v: 0.1, delay: 0.3 }); n(0.05, { filter: "highpass", f: 2000, v: 0.12, delay: 0.42 }); }
      else if (name === "smg") { n(0.07, { f: 3400 * j, fTo: 600, v: 0.22 }); tn(170 * j, 0.04, { type: "square", v: 0.03, to: 70 }); }
      else if (name === "rifle") { n(0.4, { f: 4800, fTo: 160, v: 0.42 }); tn(75, 0.28, { v: 0.24, to: 32 }); n(0.5, { f: 700, fTo: 100, v: 0.08, delay: 0.16 }); }
      else if (name === "flame") n(0.16, { filter: "bandpass", f: 700 * j, fTo: 280, v: 0.16 });
      else if (name === "thump") { tn(180, 0.14, { v: 0.26, to: 50 }); n(0.1, { f: 900, fTo: 200, v: 0.22 }); }
      else if (name === "arc") { tn(1900 * j, 0.1, { type: "sawtooth", v: 0.05, to: 180 }); n(0.09, { filter: "highpass", f: 4500, v: 0.1 }); tn(90, 0.09, { type: "square", v: 0.05 }); }
      else if (name === "empty") tn(1400, 0.03, { type: "square", v: 0.04 });
      else if (name === "reload") { n(0.05, { filter: "highpass", f: 3000, v: 0.12 }); n(0.06, { filter: "highpass", f: 2200, v: 0.14, delay: 0.18 }); }
      else if (name === "ready") n(0.05, { filter: "highpass", f: 2600, v: 0.16 });
      else if (name === "groan") { const f = 62 + Math.random() * 46; tn(f, 0.8, { type: "sawtooth", v: 0.028, to: f * 0.62 }); tn(f * 1.5, 0.6, { type: "sawtooth", v: 0.012, to: f, delay: 0.1 }); }
      else if (name === "splat") { n(0.13, { f: 650 * j, fTo: 110, v: 0.2 }); tn(110 * j, 0.08, { v: 0.08, to: 45 }); }
      else if (name === "clink") tn(2300 * j, 0.09, { type: "triangle", v: 0.07, to: 1500 });
      else if (name === "crit") tn(1250 * j, 0.07, { type: "triangle", v: 0.08, to: 2000 });
      else if (name === "scream") { tn(900, 0.9, { type: "sawtooth", v: 0.06, to: 1500 }); tn(1330, 0.9, { type: "sawtooth", v: 0.04, to: 780 }); n(0.8, { filter: "bandpass", f: 2400, v: 0.08 }); }
      else if (name === "dig") n(0.35, { f: 500, fTo: 90, v: 0.26 });
      else if (name === "bark") { tn(420 * j, 0.08, { type: "square", v: 0.06, to: 210 }); tn(380 * j, 0.08, { type: "square", v: 0.05, to: 190, delay: 0.12 }); }
      else if (name === "thunder") { n(1.8, { f: 420, fTo: 40, v: 0.5, delay: 0.25 }); tn(48, 1.4, { v: 0.14, to: 24, delay: 0.3 }); }
      else if (name === "rain") n(0.5, { filter: "bandpass", f: 2600, v: 0.018 });
      else if (name === "cricket") for (let i = 0; i < 3; i++) tn(4300 * j, 0.035, { type: "triangle", v: 0.012, delay: i * 0.07 });
      else if (name === "heart") { tn(58, 0.12, { v: 0.2, to: 38 }); tn(52, 0.12, { v: 0.15, to: 34, delay: 0.17 }); }
      else if (name === "horn") { tn(98, 1.1, { type: "sawtooth", v: 0.07, to: 92 }); tn(147, 1.1, { type: "sawtooth", v: 0.05, to: 139 }); }
      else if (name === "boom") { GG.sfx("boom"); n(0.7, { f: 300, fTo: 40, v: 0.2, delay: 0.05 }); }
      else GG.sfx(name);
    } catch (e) {}
  }

  /* ================= 5) the game ================= */
  function wrap(ctx, s, x, y, w, size, col, align = "center", weight = 500, lh = 1.3) {
    ctx.font = `${weight} ${size}px "Space Grotesk", system-ui, sans-serif`; const words = s.split(" "); let line = "", n = 0;
    const out = l => { U.text(ctx, l, x, y + n * size * lh, size, col, align, weight); n++; };
    for (const q of words) { const tryL = line ? line + " " + q : q; if (ctx.measureText(tryL).width > w && line) { out(line); line = q; } else line = tryL; }
    if (line) out(line); return n * size * lh;
  }

  GG.registerGame({
    id: "dead-acre", title: "Dead Acre", category: "Action", tags: ["zombies", "shooter", "twin-stick", "top-down", "survival", "waves", "upgrades", "roguelite"],
    desc: "Hold the last farm until sunrise. Twin-stick shooting with seven upgradable guns, trick cards that change every run, three monstrous bosses, mid-wave rescues and a homestead you build up for good.",
    w: 960, h: 600, fill: 440, minScale: 0.9, ownEsc: true, featured: true, music: "mystic",
    howto: {
      goal: "A blight spill has turned the valley's farmhands into husks. Hold the farm through 15 waves until dawn. After each wave pick a free trick card, then spend scrap on guns and gear. A boss comes every 5th wave. Your run is saved at every shop.",
      touch: ["Left thumb: drag to move (a stick appears under your thumb)", "Right thumb: drag to aim, and you fire while holding", "Buttons on the right: ↻ reload, ⇄ swap gun, 💣 grenade, 💨 roll", "Tap ⏸ (top left) to pause"],
      keys: ["WASD to move, aim with the mouse", "Click or Space to shoot, R to reload", "1-7, Q / E or mouse wheel to switch guns", "G or right-click to throw a grenade", "Shift to roll (you can't be hurt mid-roll)", "Esc or P to pause"],
      pad: ["Left stick to move, right stick to aim", "RT or A to shoot, X to reload", "LT or Y to throw a grenade, B to roll", "LB / RB to switch guns, Start to pause", "In the shop: stick to pick, A to buy, LB / RB for tabs, Start for the next wave"],
      tips: ["Shoot red fuel barrels when husks crowd around them", "Follow the yellow arrow to supply drops and stranded neighbours", "Keep a kill streak going for more points and scrap", "Medals you earn buy permanent upgrades and new farmhands in the Homestead"]
    },
    thumb(ctx, w, h, t) {
      const s = Math.max(w / 300, h / 188);
      ctx.save(); ctx.scale(s, s); const vw = w / s, vh = h / s;
      for (let x = 0; x < vw; x += 160) for (let y = 0; y < vh; y += 160) ctx.drawImage(grassTile(), x, y, 160, 160);
      road(ctx, [[-20, vh / 2 + 4], [vw / 3, vh / 2 - 5], [vw * 0.7, vh / 2 + 6], [vw + 20, vh / 2]], 52, "rgba(112,90,62,.6)");
      const px = vw / 2, py = vh / 2, aim = Math.sin(t * 0.9) * 1.2, kinds = ["bloater", "runner", "walker", "plated", "walker", "screamer", "crawler", "walker", "brute"];
      const zs = kinds.map((type, i) => { const a = i / 9 * TAU + t * 0.12, d = 62 + (i % 3) * 18 + Math.sin(t + i) * 5; return { id: i, v: i % 4, x: px + Math.cos(a) * d * 1.45, y: py + Math.sin(a) * d * 0.92, r: ZT[type].r * 0.86, type, face: a + Math.PI, hp: 1, mhp: 1, flash: 0 }; });
      zs.forEach(z => { if (z.v >= variants(z.type)) z.v = 0; drawHusk(ctx, z, t); });
      drawFarmer(ctx, { x: px, y: py, aim, moving: true, kick: (t * 4 % 1) < 0.2 ? 3 : 0, inv: 0, roll: 0 }, t, "shotgun", "june");
      const g = ctx.createRadialGradient(px, py, 26, px, py, Math.max(vw, vh) * 0.62); g.addColorStop(0, "rgba(6,10,28,0)"); g.addColorStop(1, "rgba(6,10,28,.62)"); ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
      const b = ctx.createRadialGradient(px, py, 8, px, py, 165); b.addColorStop(0, "rgba(255,238,170,.34)"); b.addColorStop(1, "rgba(255,238,170,0)");
      ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, 165, aim - 0.4, aim + 0.4); ctx.closePath(); ctx.fill(); ctx.globalCompositeOperation = "source-over";
      zs.forEach(z => drawEyes(ctx, z, t));
      if ((t * 4 % 1) < 0.15) GG.light(ctx, px + Math.cos(aim) * 34, py + Math.sin(aim) * 34, 34, "rgb(253,224,71)", 0.7);
      ctx.restore();
    },

    create(canvas, ctx, api) {
      const M = map(), fx = GG.FX(), K = api.keys;
      const save = Object.assign({ best: 0, bestScore: 0, kills: 0, runs: 0 }, GG.store.get(SAVE, {}));
      if (save.medals == null) save.medals = (save.best || 0) * 3 + Math.floor((save.kills || 0) / 60); // thank-you for players from the first version
      save.home = save.home || {}; save.folk = Object.assign({ june: 1 }, save.folk); save.seen = save.seen || {}; if (!FOLK[save.who]) save.who = "june";
      const store = () => GG.store.set(SAVE, save);
      const W = () => api.w, H = () => api.h, home = k => save.home[k] || 0, perk = i => save.best >= PERKS[i].wave;
      let state = "menu", R = null, focus = 0, ui = [], stT = 0, prevPad = {}, slowT = 0, tab = 0, now = 0, bot = null;
      const cam = { x: MW / 2 - W() / 2, y: MH / 2 - H() / 2, cx: MW / 2, cy: MH / 2 };
      const light = document.createElement("canvas"), lctx = light.getContext("2d"), decal = document.createElement("canvas"), dctx = decal.getContext("2d"), DS = 0.5;
      decal.width = MW * DS; decal.height = MH * DS;
      const mouse = { x: 0, y: 0, down: false, used: false };
      const joyL = { id: null, ox: 0, oy: 0, x: 0, y: 0 }, joyR = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
      let touchUI = matchMedia && matchMedia("(pointer: coarse)").matches;
      function go(s) { state = s; stT = 0; focus = 0; mouse.down = false; joyL.id = joyR.id = null; if (s !== "pause" && GG.audio) GG.audio.music(s === "run" ? "action" : "mystic"); }

      /* ---------- run ---------- */
      const has = k => R.cards[k] || 0;
      function freshRun() {
        return { p: { x: MW / 2, y: MH / 2 + 60, hp: 100, aim: -Math.PI / 2, moving: false, inv: 1, roll: 0, rollCd: 0, rx: 0, ry: 0, mx: 0, my: 0, kick: 0, lag: 100 },
          who: save.who, wave: 0, kills: 0, score: 0, scrap: 0, owned: {}, cur: "pistol", fireCd: 0, reloadT: 0, reloadMax: 1, nadeCd: 0,
          up: { dmg: 0, reload: 0, hp: 0, mag: 0, speed: 0 }, cards: {}, rerolls: home("deal"), lives: home("life"), grenades: 2, bosses: 0, dawn: false,
          sentries: [], zs: [], bullets: [], shots: [], spit: [], nades: [], pools: [], drops: [], shocks: [], arcs: [], barrels: [], bees: [], corpses: [], flashes: [], obj: null, dog: null, pal: null, mod: null, dark: false,
          toSpawn: 0, spawnT: 0, waveT: 2, banner: null, tip: null, eid: 1, flowT: 0, flowCell: -1, muzzle: 0, hurtT: 0, combo: 0, comboT: 0, best: 0, leech: 0, bolt: 0, boltCd: 5, lastHurt: null, dist: new Int16Array(GW * GH) };
      }
      function newRun() {
        R = freshRun(); const w = R.who;
        R.owned.pistol = { mag: 12, res: Infinity, lv: 1 };
        if (perk(1)) give("smg"); if (w === "walt") give("rifle"); if (w === "rosa") R.sentries.push({ x: MW / 2 + 60, y: MH / 2 + 40, a: 0, cd: 0 }); if (w === "nell") R.cards.bees = 1;
        R.grenades = 2 + (perk(0) ? 2 : 0) + home("nade"); R.scrap = home("scrap") * 50; R.p.hp = R.p.lag = maxHp();
        save.runs++; save.run = null; store(); ready();
      }
      function ready() { dctx.clearRect(0, 0, decal.width, decal.height); R.dist = new Int16Array(GW * GH); syncPets(); computeFlow(true); cam.cx = R.p.x; cam.cy = R.p.y; }
      function syncPets() { if (has("dog") && !R.dog) R.dog = { x: R.p.x - 30, y: R.p.y, a: 0, cd: 0, moving: false }; while (R.bees.length < has("bees") * 2) R.bees.push({ x: R.p.x, y: R.p.y, a: Math.random() * TAU, cd: 0 }); }
      // the run is written to the save every time the shop opens
      const KEEP = ["who", "wave", "kills", "score", "scrap", "cur", "up", "cards", "rerolls", "lives", "grenades", "bosses", "dawn", "best"];
      function snapshot() { const s = { hp: R.p.hp, x: R.p.x, y: R.p.y, owned: {}, sentries: R.sentries.map(q => [Math.round(q.x), Math.round(q.y)]) }; KEEP.forEach(k => s[k] = R[k]); ORDER.forEach(k => { const o = R.owned[k]; if (o) s.owned[k] = [o.mag, o.res === Infinity ? -1 : o.res, o.lv]; }); save.run = JSON.parse(JSON.stringify(s)); store(); }
      function resume() {
        const s = save.run; R = freshRun(); KEEP.forEach(k => { if (s[k] != null) R[k] = typeof s[k] === "object" ? Object.assign({}, s[k]) : s[k]; });
        for (const k in s.owned) if (WEAPONS[k]) R.owned[k] = { mag: s.owned[k][0], res: s.owned[k][1] < 0 ? Infinity : s.owned[k][1], lv: s.owned[k][2] || 1 };
        if (!R.owned.pistol) R.owned.pistol = { mag: 12, res: Infinity, lv: 1 }; if (!R.owned[R.cur]) R.cur = "pistol";
        R.sentries = (s.sentries || []).map(q => ({ x: q[0], y: q[1], a: 0, cd: 0 })); R.p.x = s.x || MW / 2; R.p.y = s.y || MH / 2; R.p.hp = R.p.lag = s.hp || 50; ready(); tab = 0; go("shop");
      }
      const maxHp = () => 100 + R.up.hp * 25 + (perk(2) ? 25 : 0) + home("hp") * 10 - (R.who === "walt" ? 20 : 0);
      const magOf = id => Math.round(WEAPONS[id].mag * (1 + R.up.mag * 0.25) * (id === "smg" && R.owned[id] && R.owned[id].lv > 2 ? 2 : 1));
      const resOf = id => WEAPONS[id].reserve;
      const dmgMul = () => (1 + R.up.dmg * 0.15) * (1 + home("dmg") * 0.04) * (has("grit") && R.p.hp < maxHp() * 0.4 ? 1.5 : 1);
      const lvMul = id => [1, 1, 1.35, 1.75][R.owned[id] ? R.owned[id].lv : 1];
      const critCh = () => 0.05 + has("crit") * 0.09 + (R.who === "walt" ? 0.12 : 0);
      const reloadMul = () => Math.pow(0.88, R.up.reload);
      const scrapMul = () => (perk(3) ? 1.2 : 1) * (R.who === "june" ? 1.1 : 1) * (1 + has("magnet") * 0.12) * (R.wave < 6 ? 1.35 : 1) * (R.mod === "blood" ? 1.6 : 1) * (1 + Math.min(0.5, Math.floor(R.combo / 10) * 0.1));
      const comboMul = () => 1 + Math.min(4, Math.floor(R.combo / 10)) * 0.5;
      const nadeMax = () => 6 + has("pocket") * 2, sentryMax = () => R.who === "rosa" ? 4 : 2;
      const night = () => ((R ? Math.max(1, R.wave) : 1) - 1) % DAWN; // 0..14 through the night
      function give(id) { R.owned[id] = { mag: WEAPONS[id].mag, res: resOf(id), lv: 1 }; R.owned[id].mag = magOf(id); R.cur = id; R.reloadT = 0; }
      function clock() { const total = R.toSpawn0 || 1, done = 1 - (R.toSpawn + R.zs.length) / (total + 0.01), m = 21 * 60 + (night() + U.clamp(done, 0, 1)) * 36, h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(Math.floor(m % 60)).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; }

      function startWave() {
        R.wave++;
        const w = R.wave, boss = w % 5 === 0;
        R.toSpawn = R.toSpawn0 = Math.round((8 + w * 4 + Math.pow(w, 1.3)) * (boss ? 0.6 : 1));
        R.spawnT = 1; R.waveT = 1.6; R.shots = []; R.pools = R.pools.filter(q => q.k !== "acid" && q.k !== "fire"); R.arcs = []; R.combo = 0;
        R.mod = !boss && w >= 3 && Math.random() < 0.45 ? ["fog", "storm", "blood"][Math.floor(Math.random() * 3)] : null; R.dark = false;
        R.barrels = BARRELS.map(b => ({ x: b[0], y: b[1], hp: 3 }));
        if (has("soup")) R.p.hp = Math.min(maxHp(), R.p.hp + has("soup") * 15);
        if (has("pocket")) R.grenades = Math.min(nadeMax(), R.grenades + has("pocket"));
        dctx.globalCompositeOperation = "destination-out"; dctx.fillStyle = "rgba(0,0,0,.35)"; dctx.fillRect(0, 0, decal.width, decal.height); dctx.globalCompositeOperation = "source-over";
        R.obj = null; if (!boss && w >= 2) setObjective();
        const mod = MODS[R.mod];
        R.banner = boss ? { s: ZT[BOSSES[(w / 5 - 1) % 3]].boss, sub: `WAVE ${w}`, t: 3, c: "#fb923c" } : { s: `WAVE ${w}`, sub: mod ? `${mod.n}: ${mod.d}` : clock(), t: 2.6, c: mod ? mod.c : "#fca5a5" };
        if (boss) { spawnZ(BOSSES[(w / 5 - 1) % 3]); if (w > DAWN && w % 15 !== 0) spawnZ(BOSSES[(w / 5) % 3]); snd("roar"); snd("horn"); fx.shake(10); } else snd("groan");
        const fresh = Object.keys(ZT).find(k => ZT[k].w === w); if (fresh && ZT[fresh].tip && !save.seen[fresh]) { save.seen[fresh] = 1; R.tip = { s: ZT[fresh].tip, k: fresh, t: 6.5 }; }
        syncPets(); go("run");
      }
      function setObjective() {
        const far = SPOTS.filter(s => { const d = Math.hypot(s[0] - R.p.x, s[1] - R.p.y); return d > 330 && d < 1300; }), s = far[Math.floor(Math.random() * far.length)] || SPOTS[0];
        const pool = ["drop", "drop"]; if (R.wave >= 3 && !R.pal) pool.push("pal", "pal"); if (R.wave >= 4 && !R.mod) pool.push("power", "power");
        const k = R.wave === 3 && !R.pal ? "pal" : pool[Math.floor(Math.random() * pool.length)];
        R.obj = { k, x: s[0], y: s[1], p: 0, need: k === "drop" ? 2.2 : 2.8, delay: k === "power" ? 3 : 7, fall: 1 };
        if (k === "power") { R.obj.x = 2032; R.obj.y = 1190; }
      }
      const OBJ = { drop: { i: "📦", n: "Supply drop", say: "SUPPLY DROP INCOMING", hold: "Opening" }, pal: { i: "🙋", n: "Stranded neighbour", say: "SOMEONE'S CALLING FOR HELP", hold: "Helping" }, power: { i: "🔌", n: "Generator", say: "THE POWER'S OUT", hold: "Restarting" } };
      function finishObj(o) {
        o.done = true; R.score += 100 + R.wave * 10; GG.sfx("level");
        fx.burst({ x: o.x, y: o.y, n: 26, c: ["#fde68a", "#facc15", "#fff"], sp: 220, life: 0.7, size: 3, glow: true });
        const bag = (n, v) => { for (let i = 0; i < n; i++) R.drops.push({ k: "scrap", v, x: o.x + U.rand(-34, 34), y: o.y + U.rand(-34, 34), t: 40 }); };
        if (o.k === "drop") {
          bag(6 + Math.floor(R.wave / 2), 10); R.drops.push({ k: "ammo", x: o.x - 26, y: o.y + 22, t: 40 }, { k: "med", x: o.x + 26, y: o.y + 22, t: 40 }, { k: "nade", x: o.x, y: o.y - 28, t: 40 });
          const un = ORDER.filter(k => !R.owned[k] && WEAPONS[k].cost < 300 + R.wave * 90); if (un.length && Math.random() < 0.4) { const g = un[Math.floor(Math.random() * un.length)]; give(g); R.banner = { s: WEAPONS[g].name.toUpperCase() + "!", sub: "Found in the crate", t: 2, c: "#fde68a" }; snd("ready"); }
        } else if (o.k === "pal") { R.pal = { x: o.x, y: o.y, aim: 0, waves: 3, cd: 0, kick: 0, moving: false, inv: 0, roll: 0, who: ["rosa", "walt", "nell", "june"].filter(k => k !== R.who)[Math.floor(Math.random() * 3)] }; R.banner = { s: `${FOLK[R.pal.who].name.toUpperCase()} JOINS YOU`, sub: "Fights beside you for 3 waves", t: 2.2, c: "#86efac" }; }
        else { R.dark = false; bag(8, 10); R.banner = { s: "LIGHTS ON", sub: "Scrap from the shed is yours", t: 2, c: "#fde68a" }; }
      }
      function pickType() {
        let sum = 0; const w = R.wave, list = []; for (const k in ZT) { const T = ZT[k]; if (T.k && w >= T.w) { const q = k === "walker" ? Math.max(3.5, T.k - w * 0.5) : T.k; list.push([k, q]); sum += q; } }
        let r = Math.random() * sum; for (const [k, q] of list) if ((r -= q) <= 0) return k; return "walker";
      }
      function spawnPoint() {
        // just outside the view (so husks arrive quickly but never pop in on screen), on a cell that can reach the player
        const p = R.p, base = Math.hypot(W(), H()) / 2 + 60;
        for (let i = 0; i < 60; i++) {
          const a = Math.random() * TAU, d = base + Math.random() * 220, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
          if (x < 50 || y < 50 || x > MW - 50 || y > MH - 50) continue;
          const c = cellOf(x, y); if (c < 0 || M.blocked[c] || R.dist[c] < 0) continue;
          return { x, y };
        }
        for (let i = 0; i < 60; i++) { const x = 60 + Math.random() * (MW - 120), y = Math.random() < 0.5 ? 60 : MH - 60, c = cellOf(x, y); if (c >= 0 && !M.blocked[c] && R.dist[c] >= 0 && Math.hypot(x - p.x, y - p.y) > 300) return { x, y }; }
        return p.x > MW / 2 ? { x: 80, y: MH / 2 } : { x: MW - 80, y: MH / 2 };
      }
      function spawnZ(type, x, y) {
        const T = ZT[type], pt = x == null ? spawnPoint() : { x, y }, w = R.wave;
        const hpS = 1 + (w - 1) * 0.125 + Math.pow(Math.max(0, w - 7), 1.5) * 0.08;
        let hp = T.hp * hpS; if (T.boss) { const loop = Math.floor((w - 1) / DAWN); hp = T.hp * (1 + loop * 1.4); }
        const elite = !T.boss && T.k && w >= 4 && Math.random() < 0.025 + w * 0.003; if (elite) hp *= 3;
        const z = { id: R.eid++, type, v: Math.floor(Math.random() * variants(type)), x: pt.x, y: pt.y, r: T.r * (elite ? 1.25 : 1), hp, mhp: hp, elite, sp: T.sp * (1 + Math.min(0.45, w * 0.02)) * (0.88 + Math.random() * 0.24) * (R.mod === "blood" && !T.boss ? 1.22 : 1), dmg: T.dmg * (1 + Math.min(1, w * 0.03)) * (elite ? 1.3 : 1),
          face: 0, flash: 0, kx: 0, ky: 0, atk: 0, cd: 1 + Math.random() * 2, wind: 0, charge: 0, cx: 0, cy: 0, burn: 0, slow: 0, haste: 0, under: type === "burrower", dig: 0, stuck: 0, lx: pt.x, ly: pt.y, ghost: 0, hatch: 5 };
        R.zs.push(z); return z;
      }

      /* ---------- flow field toward the player ---------- */
      const cellOf = (x, y) => { const gx = Math.floor(x / CELL), gy = Math.floor(y / CELL); return gx < 0 || gy < 0 || gx >= GW || gy >= GH ? -1 : gy * GW + gx; };
      const queue = new Int32Array(GW * GH);
      function computeFlow(force) {
        let c = cellOf(R.p.x, R.p.y); if (c < 0) return;
        if (M.blocked[c]) { // standing at an obstacle's edge: start from the nearest open cell
          const gx = c % GW, gy = Math.floor(c / GW); let best = -1, bd = 1e9;
          for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = gx + dx, ny = gy + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue; const n = ny * GW + nx, d = Math.hypot((nx + 0.5) * CELL - R.p.x, (ny + 0.5) * CELL - R.p.y); if (!M.blocked[n] && d < bd) { bd = d; best = n; } }
          if (best >= 0) c = best;
        }
        if (!force && c === R.flowCell) return;
        R.flowCell = c; const D = R.dist; D.fill(-1); D[c] = 0; let h = 0, tl = 0; queue[tl++] = c;
        const add = (n, d) => { if (D[n] < 0 && !M.blocked[n]) { D[n] = d; queue[tl++] = n; } };
        while (h < tl) { const cur = queue[h++], gx = cur % GW, gy = (cur - gx) / GW, d = D[cur] + 1; if (gx > 0) add(cur - 1, d); if (gx < GW - 1) add(cur + 1, d); if (gy > 0) add(cur - GW, d); if (gy < GH - 1) add(cur + GW, d); }
      }
      function flowDir(z) {
        const c = cellOf(z.x, z.y); if (c < 0) return null;
        const gx = c % GW, gy = (c - gx) / GW, here = R.dist[c] < 0 ? 1e9 : R.dist[c]; let best = here, bx = 0, by = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue; const nx = gx + dx, ny = gy + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
          const n = ny * GW + nx, d = R.dist[n]; if (d < 0) continue;
          if (here < 1e9 && dx && dy && (R.dist[gy * GW + nx] < 0 || R.dist[ny * GW + gx] < 0)) continue; // no corner cutting
          const dd = d + (dx && dy ? 0.4 : 0); if (dd < best) { best = dd; bx = (nx + 0.5) * CELL; by = (ny + 0.5) * CELL; }
        }
        if (!bx) return null;
        const dx = bx - z.x, dy = by - z.y, l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l };
      }

      /* ---------- collisions ---------- */
      function solid(o, r) {
        let hit = false;
        for (const q of M.rects) {
          const cx = U.clamp(o.x, q.x, q.x + q.w), cy = U.clamp(o.y, q.y, q.y + q.h), dx = o.x - cx, dy = o.y - cy, d2 = dx * dx + dy * dy;
          if (d2 < r * r) {
            hit = true;
            if (d2 > 0.0001) { const d = Math.sqrt(d2); o.x = cx + dx / d * r; o.y = cy + dy / d * r; }
            else { const l = o.x - q.x, rr = q.x + q.w - o.x, t = o.y - q.y, b = q.y + q.h - o.y, m = Math.min(l, rr, t, b); if (m === l) o.x = q.x - r; else if (m === rr) o.x = q.x + q.w + r; else if (m === t) o.y = q.y - r; else o.y = q.y + q.h + r; }
          }
        }
        for (const c of M.circles) { const dx = o.x - c.x, dy = o.y - c.y, m = c.r + r; if (Math.abs(dx) > m || Math.abs(dy) > m) continue; const d = Math.hypot(dx, dy); if (d < m && d > 0.01) { hit = true; o.x = c.x + dx / d * m; o.y = c.y + dy / d * m; } }
        if (R) for (const c of R.barrels) { const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy), m = 11 + r; if (d < m && d > 0.01) { o.x = c.x + dx / d * m; o.y = c.y + dy / d * m; } }
        const x = o.x, y = o.y; o.x = U.clamp(o.x, 30, MW - 30); o.y = U.clamp(o.y, 30, MH - 30);
        return hit || x !== o.x || y !== o.y;
      }
      function blockedAt(x, y) {
        if (x < 0 || y < 0 || x > MW || y > MH) return true;
        for (const q of M.tallR) if (x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h) return true;
        for (const c of M.tallC) { const r = c.k === "hay" ? c.r : c.r * 0.6, dx = x - c.x, dy = y - c.y; if (dx * dx + dy * dy < r * r) return true; }
        return false;
      }
      function clearLine(x0, y0, x1, y1) { // for walking
        const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 30);
        for (let i = 1; i < n; i++) { const c = cellOf(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); if (c < 0 || M.blocked[c]) return false; }
        return true;
      }
      function clearShot(x0, y0, x1, y1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 14); for (let i = 1; i < n; i++) if (blockedAt(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false; return true; }
      const inCorn = o => M.corn.some(q => o.x > q.x && x2(q) > o.x && o.y > q.y && o.y < q.y + q.h), x2 = q => q.x + q.w;
      const inBarn = o => o.x > BARN.x && o.x < BARN.x + BARN.w && o.y > BARN.y && o.y < BARN.y + BARN.h;
      const nearest = (x, y, rad, f) => { let best = null, bd = rad * rad; for (const z of R.zs) { if (z.hp <= 0 || z.under) continue; const d = (z.x - x) ** 2 + (z.y - y) ** 2; if (d < bd && (!f || f(z))) { bd = d; best = z; } } return best; };

      /* ---------- combat ---------- */
      function splat(x, y, r, col) { dctx.save(); dctx.scale(DS, DS); dctx.fillStyle = col; for (let i = 0; i < 7; i++) { const a = Math.random() * TAU, d = i ? Math.random() * r * 1.3 : 0, s = i ? r * (0.12 + Math.random() * 0.3) : r * 0.75; dctx.beginPath(); dctx.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, s, s * 0.75, a, 0, TAU); dctx.fill(); } dctx.restore(); }
      function damage(z, d, ang, kb, src) {
        if (z.hp <= 0) return;
        const T = ZT[z.type];
        if (z.under && src !== "boom") return;
        if (z.type === "plated" && src === "bullet") { let a = Math.abs(ang + Math.PI - z.face) % TAU; if (a > Math.PI) a = TAU - a; if (a < 1.05) { d *= 0.25; snd("clink"); fx.burst({ x: z.x + Math.cos(z.face) * 12, y: z.y + Math.sin(z.face) * 12, n: 3, c: "#e2e8f0", sp: 150, life: 0.2, size: 2, shape: "spark" }); } }
        if (z.stun > 0 && T.boss) d *= 1.6;
        z.hp -= d; z.flash = 0.07;
        if (kb && !T.boss && z.type !== "pod") { const k = z.type === "brute" ? kb * 0.3 : kb; z.kx += Math.cos(ang) * k; z.ky += Math.sin(ang) * k; }
        if (fx.count() < 260 && Math.random() < 0.55) fx.burst({ x: z.x, y: z.y, n: 3, c: ["#3f6212", "#1a2e05", "#65a30d"], sp: 130, life: 0.35, size: 2.5, angle: ang, spread: 1.2 });
        if (z.hp <= 0) kill(z, ang, kb);
      }
      function kill(z, ang = 0, kb = 0) {
        const T = ZT[z.type]; if (z.dead) return; z.dead = true;
        if (T.k || T.boss) { R.kills++; R.combo++; R.comboT = 2.8; R.best = Math.max(R.best, R.combo); if (R.combo % 25 === 0) { fx.text(R.p.x, R.p.y - 50, `${R.combo} STREAK!`, "#fde047", 22); GG.sfx("star"); } }
        R.score += Math.round((T.pts * (z.elite ? 3 : 1) + R.wave * 2) * comboMul());
        snd("splat"); fx.burst({ x: z.x, y: z.y, n: T.boss ? 44 : fx.count() > 220 ? 4 : 11, c: ["#3f6212", "#1a2e05", "#4d7c0f", T.col], sp: 170, life: 0.6, size: 3.5 });
        splat(z.x, z.y, z.r * 1.25, z.type === "bloater" ? "rgba(96,128,24,.5)" : "rgba(28,44,12,.62)");
        R.corpses.push({ type: z.type, v: z.v, r: z.r, x: z.x + Math.cos(ang) * kb * 0.03, y: z.y + Math.sin(ang) * kb * 0.03, a: z.face, t: 9 }); if (R.corpses.length > 46) R.corpses.shift();
        let s = Math.round(T.scrap * scrapMul() * (z.elite ? 3 : 1) * (0.85 + Math.random() * 0.5));
        while (s > 0) { const v = s >= 10 ? 10 : s >= 5 ? 5 : 1; s -= v; R.drops.push({ k: "scrap", v, x: z.x + U.rand(-10, 10), y: z.y + U.rand(-10, 10), t: 25 }); }
        const L = [1, 2, 3][has("luck")], big = T.boss || z.elite, r = Math.random();
        if (T.k || T.boss) { if (big || r < 0.06 * L) R.drops.push({ k: "ammo", x: z.x + 8, y: z.y, t: 20 }); if (T.boss || r > 1 - 0.035 * L) R.drops.push({ k: "med", x: z.x - 8, y: z.y, t: 20 }); if (T.boss || (r > 0.5 && r < 0.5 + 0.014 * L)) R.drops.push({ k: "nade", x: z.x, y: z.y + 8, t: 20 }); }
        if (has("leech") && ++R.leech >= 7 - has("leech") * 2) { R.leech = 0; R.p.hp = Math.min(maxHp(), R.p.hp + 1); }
        if (z.type === "bloater") {
          R.pools.push({ x: z.x, y: z.y, r: 66, t: 5, k: "acid" }); fx.burst({ x: z.x, y: z.y, n: 24, c: ["#bef264", "#84cc16", "#d9f99d"], sp: 240, life: 0.6, size: 4, glow: true }); fx.shake(5); snd("boom");
          for (const o of R.zs) if (o !== z && o.hp > 0 && Math.hypot(o.x - z.x, o.y - z.y) < 70) damage(o, 4 + R.wave * 0.5, Math.atan2(o.y - z.y, o.x - z.x), 200, "boom");
          if (Math.hypot(R.p.x - z.x, R.p.y - z.y) < 70) hurt(14, "a bursting bloater");
        } else if (has("blast") && T.k && Math.random() < has("blast") * 0.09) explode(z.x, z.y, 74, 7 + R.wave * 0.7, true);
        if (T.boss) { R.bosses++; slowT = 1.1; fx.shake(18); fx.flash("#fb923c"); R.banner = { s: `${T.boss} FELLED`, sub: `+${T.pts} points`, t: 3, c: "#fde047" }; GG.sfx("win"); snd("boom"); R.shots = []; for (const o of R.zs) if (o.type === "pod") o.hp = 0; for (let i = 0; i < 5; i++) R.flashes.push({ x: z.x + U.rand(-40, 40), y: z.y + U.rand(-40, 40), r: 240, t: 0.3 + i * 0.1 }); }
        if (z.type === "brute" || z.elite) { fx.shake(6); slowT = Math.max(slowT, 0.05); }
      }
      function hurt(n, by) {
        if (R.p.inv > 0 || R.p.roll > 0 || state !== "run") return;
        n *= 1 - has("skin") * 0.12; R.p.hp -= n; R.p.inv = 0.6; R.hurtT = 0.4; R.lastHurt = by || "the husks"; fx.shake(8); fx.flash("#ef4444"); GG.sfx("hurt");
        fx.burst({ x: R.p.x, y: R.p.y, n: 8, c: ["#f87171", "#fecaca"], sp: 140, life: 0.35, size: 3 });
        if (R.p.hp <= 0) {
          if (R.lives > 0) { R.lives--; R.p.hp = maxHp() * 0.6; R.p.inv = 2.5; R.banner = { s: "ONE MORE SUNRISE", sub: "Back on your feet", t: 2.4, c: "#fde047" }; GG.sfx("win"); explode(R.p.x, R.p.y, 220, 14, true); return; }
          R.p.hp = 0; go("dying"); GG.sfx("lose");
        }
      }
      const medalsFor = () => { const w = R.cleared || Math.max(0, R.wave - 1); return w * 2 + R.bosses * 6 + Math.floor(R.kills / 60) + (R.dawn ? 30 : 0); };
      function gameOver(won) {
        const waves = won ? R.wave : Math.max(0, R.wave - 1); R.cleared = waves; R.won = won;
        R.newPerk = PERKS.find(pk => (R.startBest != null ? R.startBest : save.best) < pk.wave && waves >= pk.wave) || null;
        R.record = R.score > save.bestScore; R.medals = medalsFor(); save.medals += R.medals;
        save.best = Math.max(save.best, waves); save.bestScore = Math.max(save.bestScore, R.score); save.kills += R.kills; save.run = null; if (R.dawn) save.dawns = (save.dawns || 0) + 1;
        store(); api.score(R.score); api.over(R.score); go("over");
      }
      function aimAssist(a) { // thumbs and sticks get a gentle pull onto the closest husk near the aim line
        let best = a, bs = 0.24; for (const z of R.zs) { if (z.under) continue; const dx = z.x - R.p.x, dy = z.y - R.p.y, d = Math.hypot(dx, dy); if (d > 420) continue; let q = Math.abs(Math.atan2(dy, dx) - a) % TAU; if (q > Math.PI) q = TAU - q; const s = q + d * 0.0002; if (s < bs) { bs = s; best = Math.atan2(dy, dx); } } return best;
      }
      function fire() {
        const id = R.cur, Wp = WEAPONS[id], o = R.owned[id], lv = o.lv;
        if (R.reloadT > 0 || R.fireCd > 0) return;
        if (o.mag <= 0) { if (o.res > 0) reload(); else { snd("empty"); R.fireCd = 0.25; nextWithAmmo(); } return; }
        o.mag--; R.fireCd = Wp.rate / (1 + (has("rush") * 0.2) * Math.min(1, R.combo / 30)); R.p.kick = Wp.kick; R.muzzle = Wp.flame ? 0 : 0.06;
        const a0 = R.p.aim, off = 5.5, len = Wp.len + 14, gx = R.p.x + Math.cos(a0) * len - Math.sin(a0) * off, gy = R.p.y + Math.sin(a0) * len + Math.cos(a0) * off;
        const shots = has("twin") && Math.random() < has("twin") * 0.14 ? 2 : 1, dmg = Wp.dmg * dmgMul() * lvMul(id);
        for (let k = 0; k < shots; k++) {
          if (Wp.arc) { chain(gx, gy, a0 + k * 0.2, dmg, Wp.arc + (lv > 2 ? 4 : 0)); continue; }
          const n = Wp.pellets + (id === "shotgun" && lv > 2 ? 4 : 0) + (id === "pistol" && lv > 2 ? 1 : 0);
          for (let i = 0; i < n; i++) {
            const a = a0 + (id === "pistol" && n > 1 ? (i - 0.5) * 0.07 : (Math.random() - 0.5) * Wp.spread * 2) + k * 0.06, sp = Wp.speed * (Wp.pellets > 1 ? 0.85 + Math.random() * 0.3 : 1) * (Wp.flame && lv > 2 ? 1.35 : 1);
            const crit = !Wp.flame && Math.random() < critCh();
            R.bullets.push({ x: gx, y: gy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: Wp.flame ? 0.42 : Wp.shell ? 0.75 : 0.7, dmg: dmg * (crit ? 2.5 : 1), crit, pierce: Wp.pierce + (lv > 2 && (id === "shotgun" || id === "smg") ? 1 : 0), bounce: Wp.flame || Wp.shell ? 0 : has("bounce"), hit: new Set(), flame: Wp.flame, shell: Wp.shell, rifle: id === "rifle", lv, id });
          }
        }
        if (!Wp.flame && !Wp.arc) fx.burst({ x: R.p.x + Math.cos(a0) * 10, y: R.p.y + Math.sin(a0) * 10, n: 1, c: "#e0b13c", sp: 95, life: 0.5, size: 2, angle: a0 + 1.9, spread: 0.7 });
        snd(Wp.snd); if (Wp.kick > 5) fx.shake(Wp.kick * 0.45);
        if (o.mag <= 0 && o.res > 0) reload();
      }
      function chain(x, y, a, dmg, jumps) {
        const hit = new Set(), pts = [[x, y]]; let z = null, bs = 1e9;
        for (const q of R.zs) { if (q.under || q.hp <= 0) continue; const dx = q.x - x, dy = q.y - y, d = Math.hypot(dx, dy); if (d > 330) continue; let g = Math.abs(Math.atan2(dy, dx) - a) % TAU; if (g > Math.PI) g = TAU - g; if (g > 0.4 && d > 50) continue; const s = d + g * 260; if (s < bs && clearShot(x, y, q.x, q.y)) { bs = s; z = q; } }
        if (!z) { const e = 150 + Math.random() * 60; pts.push([x + Math.cos(a) * e, y + Math.sin(a) * e]); }
        for (let i = 0; z && i <= jumps; i++) { hit.add(z); pts.push([z.x, z.y]); const crit = Math.random() < critCh(); onHit(z); damage(z, dmg * Math.pow(0.88, i) * (crit ? 2.5 : 1), Math.atan2(z.y - y, z.x - x), 60, "arc"); if (crit) snd("crit"); const from = z; z = nearest(from.x, from.y, 130, q => !hit.has(q)); }
        R.arcs.push({ pts, t: 0.12 }); const e = pts[pts.length - 1]; R.flashes.push({ x: e[0], y: e[1], r: 110, t: 0.12 });
      }
      function onHit(z) { if (has("hot") && Math.random() < has("hot") * 0.12) z.burn = Math.max(z.burn, 2.2); if (has("chill")) z.slow = 1.3; }
      function reload() {
        const id = R.cur, o = R.owned[id]; if (R.reloadT > 0 || o.mag >= magOf(id) || o.res <= 0) return;
        R.reloadT = R.reloadMax = WEAPONS[id].reload * reloadMul(); snd("reload");
        if (has("slam")) { const p = R.p, r = 105; R.shocks.push({ x: p.x, y: p.y, r: 14, mine: true, max: r }); for (const z of R.zs) { const d = Math.hypot(z.x - p.x, z.y - p.y); if (d < r + z.r) damage(z, (2 + R.wave * 0.35) * has("slam"), Math.atan2(z.y - p.y, z.x - p.x), 420, "boom"); } }
      }
      function finishReload() { const id = R.cur, o = R.owned[id], take = Math.min(magOf(id) - o.mag, o.res); o.mag += take; if (o.res !== Infinity) o.res -= take; snd("ready"); }
      function swap(dir) { const own = ORDER.filter(k => R.owned[k]); if (own.length < 2) return; const i = own.indexOf(R.cur); select(own[(i + dir + own.length) % own.length]); }
      function select(id) { if (!R.owned[id] || R.cur === id) return; R.cur = id; R.reloadT = 0; R.fireCd = 0.15; GG.sfx("click"); }
      function nextWithAmmo() { const own = ORDER.filter(k => R.owned[k] && (R.owned[k].mag > 0 || R.owned[k].res > 0)); if (own.length && !own.includes(R.cur)) select(own[own.length - 1]); }
      function throwNade() {
        if (R.grenades <= 0 || R.nadeCd > 0) return; R.grenades--; R.nadeCd = 0.5;
        const p = R.p, a = p.aim; let d = 230; if (mouse.used && !touchUI) d = U.clamp(Math.hypot(mouse.x + cam.x - p.x, mouse.y + cam.y - p.y), 60, 340); else { const z = nearest(p.x, p.y, 360, q => { let g = Math.abs(Math.atan2(q.y - p.y, q.x - p.x) - a) % TAU; if (g > Math.PI) g = TAU - g; return g < 0.4; }); if (z) d = Math.max(90, Math.hypot(z.x - p.x, z.y - p.y)); }
        R.nades.push({ x: p.x, y: p.y, tx: p.x + Math.cos(a) * d, ty: p.y + Math.sin(a) * d, sx: p.x, sy: p.y, t: 0, dur: 0.65 }); GG.sfx("card");
      }
      function explode(x, y, r, dmg, mine) {
        snd("boom"); fx.shake(Math.min(12, r / 10)); if (r > 100) fx.flash("#fde68a");
        const n = fx.count() > 260 ? 0.3 : 1;
        fx.burst({ x, y, n: 30 * n * r / 110, c: ["#fde047", "#f97316", "#ef4444", "#fef3c7"], sp: r * 2.8, life: 0.55, size: 5, glow: true }); fx.burst({ x, y, n: 13 * n, c: ["rgba(68,64,60,.8)", "rgba(120,113,108,.7)"], sp: r * 1.1, life: 1.2, size: 8, up: 30 });
        R.flashes.push({ x, y, r: r * 2.4, t: 0.3 }); R.shocks.push({ x, y, r: 10, mine: true, max: r, hot: true }); splat(x, y, r * 0.5, "rgba(12,10,8,.55)");
        for (const z of R.zs) { const d = Math.hypot(z.x - x, z.y - y); if (z.hp > 0 && d < r + z.r) damage(z, dmg * (1 - d / (r + z.r) * 0.5) * dmgMul(), Math.atan2(z.y - y, z.x - x), 420, "boom"); }
        for (const b of R.barrels) if (b.hp > 0 && Math.hypot(b.x - x, b.y - y) < r + 10) b.fuse = b.fuse || 0.12;
        if (!mine && Math.hypot(R.p.x - x, R.p.y - y) < r * 0.8) hurt(22, "an exploding barrel");
      }
      function roll() {
        if (R.p.rollCd > 0) return; const p = R.p; let mx = p.mx, my = p.my; if (!mx && !my) { mx = Math.cos(p.aim); my = Math.sin(p.aim); }
        const l = Math.hypot(mx, my) || 1; p.rx = mx / l; p.ry = my / l; p.roll = 0.3; p.rollCd = 1; GG.sfx("slash");
        fx.burst({ x: p.x, y: p.y + 8, n: 8, c: "rgba(168,162,158,.6)", sp: 70, life: 0.4, size: 5 });
      }

      /* ---------- input ---------- */
      const pressed = (...k) => k.some(x => api.taps.has(x));
      const btns = () => { const s = Math.min(W(), H()), r = s * 0.07, x = W() - r - 14; return [{ id: "nade", x: x - r * 2.5, y: H() - r - 16, r, ic: "💣" }, { id: "roll", x, y: H() - r * 3.3 - 16, r, ic: "💨" }, { id: "reload", x: x - r * 2.5, y: H() - r * 3.3 - 16, r: r * 0.85, ic: "↻" }, { id: "swap", x, y: H() - r * 5.6 - 16, r: r * 0.85, ic: "⇄" }]; };
      const hitUI = pt => { for (let i = ui.length - 1; i >= 0; i--) { const b = ui[i]; if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) return b; } return null; };
      const locked = () => stT < (state === "cards" || state === "shop" || state === "dawn" ? 0.45 : state === "over" ? 1 : 0.12); // stops stray taps from buying things the moment a screen opens
      const offPtr = GG.pointer(canvas, api, {
        down(pt, e) {
          const touch = e.pointerType === "touch" || e.pointerType === "pen";
          if (touch) touchUI = true; else if (e.pointerType === "mouse") { touchUI = false; mouse.used = true; mouse.x = pt.x; mouse.y = pt.y; }
          const b = hitUI(pt); if (b) { if (state === "run" || !locked()) b.fn(); return; }
          if (state !== "run") return;
          if (touch) {
            for (const bt of btns()) if (Math.hypot(pt.x - bt.x, pt.y - bt.y) < bt.r + 7) { act(bt.id); return; }
            const j = pt.x < W() * 0.45 ? joyL : joyR; if (j.id == null) { j.id = e.pointerId; j.ox = j.x = pt.x; j.oy = j.y = pt.y; }
            return;
          }
          if (e.button === 2) throwNade(); else mouse.down = true;
        },
        move(pt, e) {
          for (const j of [joyL, joyR]) if (e.pointerId === j.id) { j.x = pt.x; j.y = pt.y; const dx = pt.x - j.ox, dy = pt.y - j.oy, d = Math.hypot(dx, dy); if (d > 62) { j.ox += dx / d * (d - 62); j.oy += dy / d * (d - 62); } return; } // the stick follows a thumb that drifts
          if (e.pointerType === "mouse") { mouse.x = pt.x; mouse.y = pt.y; mouse.used = true; }
        },
        up(pt, e) { if (e.pointerId === joyL.id) joyL.id = null; if (e.pointerId === joyR.id) joyR.id = null; if (e.pointerType === "mouse" || e.pointerType === "gamepad") mouse.down = false; }
      });
      const noMenu = e => e.preventDefault();
      const wheel = e => { if (state === "run") { e.preventDefault(); swap(e.deltaY > 0 ? 1 : -1); } };
      canvas.addEventListener("contextmenu", noMenu); canvas.addEventListener("wheel", wheel, { passive: false });
      const onVis = () => { if (document.hidden && state === "run") go("pause"); };
      document.addEventListener("visibilitychange", onVis);
      function act(id) { if (id === "nade") throwNade(); else if (id === "roll") roll(); else if (id === "reload") reload(); else swap(1); }

      /* ---------- update ---------- */
      function update(dt, t) {
        const p = R.p, pad = GG.gamepad();
        let mx = (K["d"] || K["arrowright"] ? 1 : 0) - (K["a"] || K["arrowleft"] ? 1 : 0), my = (K["s"] || K["arrowdown"] ? 1 : 0) - (K["w"] || K["arrowup"] ? 1 : 0);
        if (pad) { const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0; if (Math.hypot(ax, ay) > 0.2) { mx = ax; my = ay; } }
        if (joyL.id != null) { const dx = joyL.x - joyL.ox, dy = joyL.y - joyL.oy, d = Math.hypot(dx, dy); if (d > 5) { mx = dx / Math.max(d, 38); my = dy / Math.max(d, 38); } }
        // aim: right stick > touch stick > mouse > auto-aim
        let firing = false, aimSet = false;
        if (pad) {
          const rx = pad.axes[2] || 0, ry = pad.axes[3] || 0, b = i => !!(pad.buttons[i] && pad.buttons[i].pressed);
          if (Math.hypot(rx, ry) > 0.3) { p.aim = aimAssist(Math.atan2(ry, rx)); aimSet = true; mouse.used = false; }
          if (b(7)) firing = true; if (b(6) && !prevPad.lt) throwNade(); prevPad.lt = b(6);
        }
        if (joyR.id != null) { const dx = joyR.x - joyR.ox, dy = joyR.y - joyR.oy; if (Math.hypot(dx, dy) > 8) { p.aim = aimAssist(Math.atan2(dy, dx)); aimSet = true; } firing = true; }
        if (!aimSet && mouse.used && !touchUI) { p.aim = Math.atan2(mouse.y + cam.y - p.y, mouse.x + cam.x - p.x); aimSet = true; }
        if (bot) { const b = bot(R); mx = b.mx; my = b.my; if (b.aim != null) { p.aim = b.aim; aimSet = true; } firing = !!b.fire; if (b.roll) roll(); if (b.nade) throwNade(); if (b.gun) select(b.gun); if (b.reload) reload(); }
        const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; } p.mx = mx; p.my = my; p.moving = ml > 0.1;
        if (!aimSet) { const z = nearest(p.x, p.y, 380); if (z) p.aim = Math.atan2(z.y - p.y, z.x - p.x); else if (p.moving) p.aim = Math.atan2(my, mx); } // keyboard only, or a held thumb
        if (mouse.down || K[" "]) firing = true;
        if (pressed("r", "j")) reload(); if (pressed("q")) swap(-1); if (pressed("e")) swap(1);
        ORDER.forEach((id, i) => { if (pressed(String(i + 1))) select(id); });
        if (pressed("g", "k")) throwNade(); if (pressed("shift")) roll();
        if (pressed("escape", "p", "enter")) { go("pause"); api.taps.clear(); return; }
        // timers
        R.fireCd -= dt; R.nadeCd -= dt; p.inv -= dt; p.rollCd -= dt; p.kick = Math.max(0, p.kick - dt * 40); R.muzzle -= dt; R.hurtT -= dt; R.bolt -= dt; if (R.tip && !(R.banner && R.banner.t > 0) && (R.tip.t -= dt) <= 0) R.tip = null;
        p.lag += (p.hp - p.lag) * Math.min(1, dt * 3); if (p.lag < p.hp) p.lag = p.hp;
        if ((R.comboT -= dt) <= 0) R.combo = 0;
        if (R.reloadT > 0) { R.reloadT -= dt; if (R.reloadT <= 0) finishReload(); }
        if (firing) fire(); R.wasFiring = firing;
        // weather and ambience
        if (R.mod === "storm") { snd("rain"); if ((R.boltCd -= dt) <= 0) { R.boltCd = 5 + Math.random() * 8; R.bolt = 0.5; snd("thunder"); } } else if (Math.random() < dt * 0.5) snd("cricket");
        if (p.hp < maxHp() * 0.3 && (R.beat = (R.beat || 0) - dt) <= 0) { R.beat = 0.85; snd("heart"); }
        // move player
        if (p.roll > 0) { p.roll -= dt; p.x += p.rx * 520 * dt; p.y += p.ry * 520 * dt; if (has("spurs") && Math.random() < dt * 40) R.pools.push({ x: p.x, y: p.y, r: 22 + has("spurs") * 5, t: 1.6 + has("spurs") * 1.2, k: "fire" }); }
        else { const sp = 178 * (1 + R.up.speed * 0.08) * (R.who === "nell" ? 1.08 : 1) * (firing && R.cur === "flamer" ? 0.85 : 1) * (inCorn(p) ? 0.88 : 1); p.x += mx * sp * dt; p.y += my * sp * dt; }
        solid(p, 12);
        if ((R.flowT -= dt) <= 0) { R.flowT = 0.2; computeFlow(false); }
        // spawning
        const alive = R.zs.length, cap = Math.min(64, 15 + R.wave * 4);
        if (R.toSpawn > 0 && (R.spawnT -= dt) <= 0 && alive < cap) { R.spawnT = Math.max(0.14, 0.95 - R.wave * 0.05) * (0.6 + Math.random() * 0.8); const n = Math.min(R.toSpawn, R.wave > 9 && Math.random() < 0.4 ? 5 : R.wave > 5 && Math.random() < 0.3 ? 3 : 1); for (let i = 0; i < n; i++) spawnZ(pickType()); R.toSpawn -= n; }
        if (Math.random() < dt * Math.min(1.2, alive * 0.05)) snd("groan");
        updateObjective(dt); updateHusks(dt); updateBullets(dt); updateHazards(dt); updateFriends(dt, t); updateDrops(dt);
        R.zs = R.zs.filter(z => z.hp > 0);
        // wave cleared
        if (R.toSpawn <= 0 && !R.zs.length) {
          if (!R.clearSaid) { R.clearSaid = true; if (!R.banner || R.banner.t < 0.5) R.banner = { s: "WAVE CLEAR", t: 1.6, c: "#4ade80" }; slowT = Math.max(slowT, 0.25); }
          R.waveT -= dt;
          if (R.waveT <= 0 && !R.drops.some(d => d.k === "scrap")) waveDone();
        }
        api.score(R.score);
      }
      function waveDone() {
        R.clearSaid = false; R.score += R.wave * 100; R.banner = null; R.obj = null; R.shots = []; R.drops = []; if (R.startBest == null) R.startBest = save.best; save.best = Math.max(save.best, R.wave); save.bestScore = Math.max(save.bestScore, R.score);
        if (R.pal && --R.pal.waves <= 0) { R.pal = null; }
        GG.sfx("level"); if (R.wave === DAWN && !R.dawn) { R.dawn = true; GG.sfx("win"); store(); go("dawn"); return; } toCards();
      }
      function toCards() { dealCards(); if (R.deal.length) go("cards"); else toShop(); }
      function toShop() { tab = 0; go("shop"); snapshot(); }
      function dealCards() { const pool = Object.keys(CARDS).filter(k => has(k) < CARDS[k].max); R.deal = []; while (R.deal.length < 3 && pool.length) R.deal.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); }
      function takeCard(k) { R.cards[k] = has(k) + 1; syncPets(); if (k === "dog") snd("bark"); GG.sfx("merge"); toShop(); }

      function updateObjective(dt) {
        const o = R.obj, p = R.p; if (!o || o.done) return;
        if (o.delay > 0) { o.delay -= dt; if (o.delay <= 0) { R.banner = { s: OBJ[o.k].say, sub: "Follow the arrow", t: 2.2, c: "#fde68a", z: 24 }; snd("horn"); if (o.k === "power") R.dark = true; } return; }
        if (o.fall > 0) { o.fall -= dt * (o.k === "drop" ? 0.7 : 9); if (o.fall <= 0 && o.k === "drop") { fx.shake(5); snd("dig"); fx.burst({ x: o.x, y: o.y, n: 16, c: "rgba(168,150,120,.6)", sp: 120, life: 0.7, size: 7 }); } return; }
        const near = Math.hypot(p.x - o.x, p.y - o.y) < 58; o.p = U.clamp(o.p + (near ? dt : -dt * 0.4), 0, o.need); if (o.p >= o.need) finishObj(o);
      }

      function updateHusks(dt) {
        const p = R.p;
        for (const z of R.zs) {
          if (z.hp <= 0) continue;
          z.flash -= dt; z.atk -= dt; z.cd -= dt; z.slow -= dt; z.haste -= dt; z.ghost -= dt; z.stun = (z.stun || 0) - dt;
          const dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy) || 1, T = ZT[z.type]; let vx = 0, vy = 0, sp = z.sp;
          const direct = d < 90 || (d < 260 && clearLine(z.x, z.y, p.x, p.y)); let dir = direct ? { x: dx / d, y: dy / d } : flowDir(z) || { x: dx / d, y: dy / d };
          if (z.burn > 0) { z.burn -= dt; damage(z, dt * (1.6 + R.wave * 0.25) * dmgMul(), 0, 0, "fire"); if (Math.random() < dt * 14) fx.burst({ x: z.x, y: z.y, n: 1, c: ["#f97316", "#fde047"], sp: 30, life: 0.4, size: 3.4, glow: true, up: 40 }); if (z.hp <= 0) continue; }
          if (z.slow > 0) sp *= 0.85 - has("chill") * 0.15; if (z.haste > 0) sp *= 1.5; if (inCorn(z) && !T.boss && z.type !== "crawler") sp *= 0.85;
          if (z.type === "pod") { sp = 0; if ((z.hatch -= dt) <= 0) { z.hp = 0; z.dead = true; fx.burst({ x: z.x, y: z.y, n: 16, c: ["#bef264", "#efffad"], sp: 180, life: 0.5, size: 4, glow: true }); snd("splat"); spawnZ("runner", z.x + 6, z.y); spawnZ("runner", z.x - 6, z.y); continue; } }
          else if (z.type === "spitter") {
            if (d < 200 && direct) sp = -sp * 0.6; else if (d < 300 && direct) sp = 0;
            if (z.cd <= 0 && d < 380 && clearShot(z.x, z.y, p.x, p.y)) { z.cd = 2.8 - Math.min(1, R.wave * 0.04); R.spit.push({ x: z.x, y: z.y, sx: z.x, sy: z.y, tx: p.x + p.mx * 48, ty: p.y + p.my * 48, t: 0, dur: 0.85 }); }
          } else if (z.type === "screamer") {
            if (z.wind > 0) { sp = 0; z.wind -= dt; if (z.wind <= 0) { snd("scream"); R.shocks.push({ x: z.x, y: z.y, r: 14, mine: true, max: 380, violet: true }); for (const o of R.zs) if (o !== z && Math.hypot(o.x - z.x, o.y - z.y) < 400) o.haste = 4.5; } }
            else if (z.cd <= 0 && d < 360) { z.wind = 0.9; z.cd = 7; } else if (d < 170 && direct) sp = -sp * 0.7;
          } else if (z.type === "brute") {
            if (z.charge > 0) { z.charge -= dt; vx = z.cx * 370; vy = z.cy * 370; sp = 0; }
            else if (z.wind > 0) { z.wind -= dt; sp = 0; if (z.wind <= 0) { z.charge = 0.7; snd("roar"); } }
            else if (z.cd <= 0 && d < 300 && direct) { z.cd = 4; z.wind = 0.65; z.cx = dx / d; z.cy = dy / d; }
          } else if (z.type === "burrower") {
            if (z.under) { sp *= 1.75; if (Math.random() < dt * 12) fx.burst({ x: z.x, y: z.y, n: 1, c: ["#6b5238", "#83664a"], sp: 50, life: 0.5, size: 4 }); if (z.wind > 0) { sp = 0; z.wind -= dt; if (z.wind <= 0) { z.under = false; z.dig = 6; snd("dig"); fx.shake(4); fx.burst({ x: z.x, y: z.y, n: 18, c: ["#6b5238", "#83664a", "#4a3826"], sp: 190, life: 0.6, size: 5 }); if (d < 48) hurt(z.dmg, "a burrower"); } } else if (d < 82) z.wind = 0.5; }
            else if ((z.dig -= dt) <= 0 && d > 130) { z.under = true; snd("dig"); }
          } else if (T.boss) { const m = bossThink(z, dt, d, dx, dy, direct); if (m) { vx = m.vx || 0; vy = m.vy || 0; sp = m.sp != null ? m.sp : sp; } }
          const want = Math.atan2(z.charge > 0 || z.wind > 0 && z.cx ? z.cy : dy * 0 + dir.y, z.charge > 0 || z.wind > 0 && z.cx ? z.cx : dir.x), look = sp < 0 ? Math.atan2(dy, dx) : want; let da = (look - z.face) % TAU; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU; z.face += da * Math.min(1, dt * (T.boss ? 6 : z.type === "plated" ? 2.6 : 10));
          vx += dir.x * sp + z.kx; vy += dir.y * sp + z.ky; const kf = Math.pow(0.02, dt); z.kx *= kf; z.ky *= kf;
          z.x += vx * dt; z.y += vy * dt;
          if (z.ghost > 0) { z.x = U.clamp(z.x, 30, MW - 30); z.y = U.clamp(z.y, 30, MH - 30); }
          else if (z.charge > 0) { const ox = z.x, oy = z.y; solid(z, z.r * (T.boss ? 0.75 : 1)); if (Math.abs(ox - z.x) + Math.abs(oy - z.y) > 1.5) { z.charge = 0; fx.shake(T.boss ? 12 : 5); snd("boom"); if (T.boss) z.stun = 1.8; } } else solid(z, z.r * (T.boss ? 0.72 : 0.8));
          // anything wedged for a couple of seconds may walk through, so a wave can always finish
          if ((z.stuck += dt) > 2) { if (Math.hypot(z.x - z.lx, z.y - z.ly) < 14 && d > z.r + 50 && T.sp && !(z.type === "spitter" && d < 320)) z.ghost = 0.9; z.stuck = 0; z.lx = z.x; z.ly = z.y; }
          if (!z.under && d < z.r + 12 && z.atk <= 0 && z.dmg) { z.atk = 0.8; hurt(z.charge > 0 ? z.dmg * 1.4 : z.dmg, T.boss ? T.boss.toLowerCase().replace(/^the /, "the ") : `a ${z.elite ? "golden " : ""}${z.type === "walker" ? "husk" : z.type}`); }
        }
        const zs = R.zs; // separation
        for (let i = 0; i < zs.length; i++) for (let j = i + 1; j < zs.length; j++) {
          const a = zs[i], b = zs[j], dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r; if (Math.abs(dx) > m || Math.abs(dy) > m || a.under !== b.under) continue;
          const d = Math.hypot(dx, dy) || 0.1; if (d < m) { const push = (m - d) / 2, h = q => ZT[q.type].boss || q.type === "pod" ? 0.06 : 1, wa = h(a), wb = h(b); a.x -= dx / d * push * wa; a.y -= dy / d * push * wa; b.x += dx / d * push * wb; b.y += dy / d * push * wb; }
        }
      }
      const shot = (x, y, a, sp, dmg, c, by) => R.shots.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 3.4, dmg, c, by });
      function bossThink(z, dt, d, dx, dy, direct) {
        const rage = z.hp < z.mhp * 0.5, w = R.wave; if (rage && !z.rage) { z.rage = true; R.banner = { s: `${ZT[z.type].boss} IS ENRAGED`, t: 1.8, c: "#f87171" }; snd("roar"); fx.shake(12); }
        const summon = (n, kinds) => { if (R.zs.length > 44) return; for (let i = 0; i < n; i++) { const a = i / n * TAU, o = { x: z.x + Math.cos(a) * 62, y: z.y + Math.sin(a) * 62 }; solid(o, 13); spawnZ(kinds[Math.floor(Math.random() * kinds.length)], o.x, o.y); } snd("roar"); fx.burst({ x: z.x, y: z.y, n: 20, c: ["#44403c", "#65a30d"], sp: 180, life: 0.6, size: 5 }); };
        if (z.type === "king") {
          if (z.wind > 0) { z.wind -= dt; if (z.wind <= 0) { R.shocks.push({ x: z.x, y: z.y, r: 20, max: 300, dmg: 18, by: "the Husk King's stomp" }); if (rage) z.again = 0.55; fx.shake(11); snd("boom"); } return { sp: 0 }; }
          if (z.again > 0) { z.again -= dt; if (z.again <= 0) { R.shocks.push({ x: z.x, y: z.y, r: 20, max: 300, dmg: 18, by: "the Husk King's stomp" }); fx.shake(11); snd("boom"); } }
          if (z.cd <= 0) { z.cd = rage ? 3.2 : 4.4; const r = Math.random(); if (r < 0.45 || d < 170) { z.wind = 0.55; z.cx = 0; } else if (r < 0.75) summon(4 + Math.floor(w / 5), ["walker", "runner"]); else for (let i = -2; i <= 2; i++) shot(z.x, z.y, Math.atan2(dy, dx) + i * 0.2, 230, 12, "#fb923c", "a thrown root"); }
          return rage ? { sp: z.sp * 1.35 } : null;
        }
        if (z.type === "reaper") {
          if (z.stun > 0) { if (Math.random() < dt * 20) fx.burst({ x: z.x, y: z.y, n: 1, c: "rgba(120,113,108,.7)", sp: 40, life: 0.9, size: 8, up: 50 }); return { sp: 0 }; }
          if (z.charge > 0) { z.charge -= dt; if (Math.random() < dt * 30) fx.burst({ x: z.x, y: z.y, n: 1, c: "rgba(150,130,100,.5)", sp: 60, life: 0.6, size: 7 }); if (z.charge <= 0 && rage && !z.combo) { z.combo = 1; z.wind = 0.45; z.cx = dx / d; z.cy = dy / d; } return { vx: z.cx * 480, vy: z.cy * 480, sp: 0 }; }
          if (z.wind > 0) { z.wind -= dt; if (z.wind <= 0) { z.charge = 1.15; snd("horn"); } else if (z.wind > 0.3) { z.cx = dx / d; z.cy = dy / d; } return { sp: 0 }; }
          if (z.cd <= 0) { z.combo = 0; if (Math.random() < 0.6 && d > 120) { z.cd = rage ? 3 : 4; z.wind = 0.95; z.cx = dx / d; z.cy = dy / d; } else { z.cd = rage ? 2 : 2.8; const n = rage ? 18 : 12, o = Math.random(); for (let i = 0; i < n; i++) shot(z.x, z.y, o + i / n * TAU, 200, 12, "#e2e8f0", "a flying blade"); snd("shotgun"); } }
          return null;
        }
        // Mother Rot
        if (z.spray > 0) { z.spray -= dt; z.sa = (z.sa || 0) + dt * 2.2; if ((z.st = (z.st || 0) - dt) <= 0) { z.st = rage ? 0.13 : 0.18; const arms = rage ? 4 : 3; for (let i = 0; i < arms; i++) shot(z.x, z.y, z.sa + i / arms * TAU, 165, 11, "#c7ff6b", "Mother Rot's spores"); GG.sfx("pop", { gap: 120 }); } return { sp: 0 }; }
        if (z.cd <= 0) {
          const r = Math.random(); z.cd = rage ? 2.6 : 3.6;
          if (r < 0.4) { z.spray = rage ? 3.2 : 2.4; z.cd += z.spray; } else if (r < 0.7 && R.zs.filter(q => q.type === "pod").length < 5) { for (let i = 0; i < (rage ? 4 : 3); i++) { const a = Math.random() * TAU, o = { x: z.x + Math.cos(a) * U.rand(90, 170), y: z.y + Math.sin(a) * U.rand(90, 170) }; solid(o, 15); spawnZ("pod", o.x, o.y); } snd("dig"); }
          else for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, q = i ? 92 : 0; R.spit.push({ x: z.x, y: z.y, sx: z.x, sy: z.y, tx: R.p.x + Math.cos(a) * q, ty: R.p.y + Math.sin(a) * q, t: 0, dur: 1.1 }); }
        }
        return null;
      }

      function updateBullets(dt) {
        const p = R.p;
        for (const b of R.bullets) {
          b.t -= dt; if (b.flame) { const k = Math.pow(0.15, dt); b.vx *= k; b.vy *= k; }
          const boom = (x, y) => { b.t = 0; const r = b.shell ? 92 : 58; explode(x, y, r, b.shell ? b.dmg / dmgMul() : b.dmg / dmgMul() * 0.7, true); if (b.shell && b.lv > 2) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.6; R.nades.push({ x, y, sx: x, sy: y, tx: x + Math.cos(a) * 85, ty: y + Math.sin(a) * 85, t: 0, dur: 0.3, mini: true }); } };
          if (b.shell && b.t <= 0) { boom(b.x, b.y); continue; }
          const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt, steps = Math.max(1, Math.ceil(Math.hypot(nx - b.x, ny - b.y) / 10)), x0 = b.x, y0 = b.y; let turned = false;
          for (let s = 1; s <= steps && b.t > 0; s++) {
            const x = x0 + (nx - x0) * s / steps, y = y0 + (ny - y0) * s / steps;
            if (blockedAt(x, y)) { if (b.shell) boom(x, y); else { b.t = 0; if (!b.flame) fx.burst({ x, y, n: 4, c: ["#fde68a", "#a8a29e"], sp: 100, life: 0.25, size: 2, shape: "spark" }); } break; }
            for (const q of R.barrels) if (q.hp > 0 && (q.x - x) ** 2 + (q.y - y) ** 2 < 170) { q.hp -= b.dmg; if (q.hp <= 0) q.fuse = 0.01; if (b.shell) boom(x, y); else if (!b.flame) { b.t = 0; snd("clink"); } }
            if (b.t <= 0) break;
            for (const z of R.zs) {
              if (z.hp <= 0 || z.under || b.hit.has(z)) continue;
              const rr = z.r + (b.flame ? 11 : 3); if ((z.x - x) ** 2 + (z.y - y) ** 2 > rr * rr) continue;
              if (b.shell) { boom(x, y); break; }
              b.hit.add(z); const ang = Math.atan2(b.vy, b.vx);
              if (b.flame) { z.burn = b.lv > 2 ? 3 : 1.8; damage(z, b.dmg, ang, 15, "fire"); }
              else { onHit(z); damage(z, b.dmg, ang, b.rifle ? 260 : 120, "bullet"); fx.burst({ x, y, n: 3, c: "#fde68a", sp: 140, life: 0.15, size: 1.5, shape: "spark", angle: ang, spread: 1.5 }); if (b.crit) { snd("crit"); fx.text(z.x, z.y - z.r - 8, String(Math.max(1, Math.round(b.dmg))), "#fde047", 15); } if (b.rifle && b.lv > 2 && b.hit.size === 1) { explode(x, y, 58, b.dmg / dmgMul() * 0.6, true); } }
              if (b.pierce-- <= 0) {
                const q = b.bounce > 0 && nearest(x, y, 210, o => !b.hit.has(o) && clearShot(x, y, o.x, o.y));
                if (q) { b.bounce--; b.pierce = 0; const sp = Math.hypot(b.vx, b.vy), a = Math.atan2(q.y - y, q.x - x); b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.x = x; b.y = y; b.dmg *= 0.8; b.t = 0.4; turned = true; } else b.t = 0; break;
              }
            }
            if (turned) break;
          }
          if (!turned) { b.x = nx; b.y = ny; }
        }
        R.bullets = R.bullets.filter(b => b.t > 0);
        for (const s of R.shots) { s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; if (blockedAt(s.x, s.y)) s.t = 0; else if (p.roll <= 0 && Math.hypot(s.x - p.x, s.y - p.y) < 15) { s.t = 0; hurt(s.dmg, s.by); } }
        R.shots = R.shots.filter(s => s.t > 0);
      }
      function updateHazards(dt) {
        const p = R.p;
        for (const s of R.spit) { s.t += dt; const k = Math.min(1, s.t / s.dur); s.x = s.sx + (s.tx - s.sx) * k; s.y = s.sy + (s.ty - s.sy) * k; if (k >= 1) { s.done = true; R.pools.push({ x: s.tx, y: s.ty, r: 34, t: 3.5, k: "acid" }); fx.burst({ x: s.tx, y: s.ty, n: 10, c: ["#5eead4", "#99f6e4"], sp: 120, life: 0.4, size: 3, glow: true }); snd("splat"); } }
        R.spit = R.spit.filter(s => !s.done);
        for (const n of R.nades) { n.t += dt; const k = Math.min(1, n.t / n.dur); n.x = n.sx + (n.tx - n.sx) * k; n.y = n.sy + (n.ty - n.sy) * k; if (n.t >= n.dur + (n.mini ? 0 : 0.25)) { n.done = true; if (n.mini) explode(n.tx, n.ty, 54, 9, true); else explode(n.tx, n.ty, 118, 22 + R.wave * 2.2, true); } }
        R.nades = R.nades.filter(n => !n.done);
        for (const b of R.barrels) if (b.fuse > 0 && (b.fuse -= dt) <= 0) { b.hp = 0; b.gone = true; explode(b.x, b.y, 128, 24 + R.wave * 2.5); R.pools.push({ x: b.x, y: b.y, r: 52, t: 4, k: "fire" }); }
        R.barrels = R.barrels.filter(b => !b.gone);
        for (const q of R.pools) {
          q.t -= dt; if (q.k === "acid" && Math.hypot(q.x - p.x, q.y - p.y) < q.r && Math.random() < dt * 6) hurt(5, "acid");
          if (q.k === "fire") { if (Math.random() < dt * 9) fx.burst({ x: q.x + U.rand(-q.r, q.r) * 0.7, y: q.y + U.rand(-q.r, q.r) * 0.6, n: 1, c: ["#f97316", "#fde047", "#ef4444"], sp: 20, life: 0.5, size: 5, glow: true, up: 55 }); for (const z of R.zs) if (!z.under && Math.hypot(z.x - q.x, z.y - q.y) < q.r + z.r * 0.5) z.burn = Math.max(z.burn, 1.4); }
        }
        R.pools = R.pools.filter(q => q.t > 0); if (R.pools.length > 50) R.pools.splice(0, R.pools.length - 50);
        for (const s of R.shocks) { s.r += (s.mine ? (s.max || 100) * 3.6 : 260) * dt; if (!s.mine && !s.hit && Math.abs(Math.hypot(p.x - s.x, p.y - s.y) - s.r) < 16) { s.hit = true; hurt(s.dmg || 18, s.by); } }
        R.shocks = R.shocks.filter(s => s.r < (s.max || 300));
        R.arcs = R.arcs.filter(a => (a.t -= dt) > 0); R.flashes = R.flashes.filter(f => (f.t -= dt) > 0); for (const c of R.corpses) c.t -= dt; R.corpses = R.corpses.filter(c => c.t > 0);
      }
      function updateFriends(dt, t) {
        const p = R.p;
        for (const s of R.sentries) {
          s.cd -= dt; s.flash = (s.flash || 0) - dt; if (s.cd > 0) continue; const z = nearest(s.x, s.y, 310, q => clearShot(s.x, s.y, q.x, q.y)); if (!z) { s.cd = 0.15; continue; }
          s.a = Math.atan2(z.y - s.y, z.x - s.x); s.cd = 0.3; s.flash = 0.05; friendShot(s.x + Math.cos(s.a) * 20, s.y + Math.sin(s.a) * 20, s.a, 1.7 + R.wave * 0.16);
        }
        const D = R.dog;
        if (D) {
          const lv = has("dog"), z = nearest(D.x, D.y, 260, q => q.type !== "pod" && Math.hypot(q.x - p.x, q.y - p.y) < 340), tx = z ? z.x : p.x - Math.cos(p.aim) * 34, ty = z ? z.y : p.y - Math.sin(p.aim) * 34, dx = tx - D.x, dy = ty - D.y, d = Math.hypot(dx, dy) || 1;
          D.cd -= dt; D.moving = d > (z ? z.r : 14); if (D.moving) { const sp = 215 + lv * 40; D.a = Math.atan2(dy, dx); D.x += dx / d * Math.min(sp * dt, d); D.y += dy / d * Math.min(sp * dt, d); solid(D, 8); }
          if (z && d < z.r + 14 && D.cd <= 0) { D.cd = 0.55; damage(z, (2.5 + R.wave * 0.45) * lv * dmgMul(), D.a, 190, "bite"); if (z.hp > 0) z.slow = Math.max(z.slow, 0.4); if (Math.random() < 0.3) snd("bark"); }
          if (Math.hypot(D.x - p.x, D.y - p.y) > 700) { D.x = p.x; D.y = p.y; }
        }
        for (const b of R.bees) {
          b.cd -= dt; const i = R.bees.indexOf(b), z = b.cd <= 0 ? nearest(b.x, b.y, 230) : null, a = t * 2.4 + i * TAU / R.bees.length, tx = z ? z.x : p.x + Math.cos(a) * 44, ty = z ? z.y : p.y + Math.sin(a) * 38, dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1; b.a = Math.atan2(dy, dx); const s = Math.min(330 * dt, d); b.x += dx / d * s; b.y += dy / d * s;
          if (z && d < z.r + 6) { b.cd = 0.8; damage(z, (1.5 + R.wave * 0.28) * dmgMul(), b.a, 40, "bite"); }
        }
        const A = R.pal;
        if (A) {
          const dx = p.x + 46 * Math.cos(p.aim + 2.3) - A.x, dy = p.y + 46 * Math.sin(p.aim + 2.3) - A.y, d = Math.hypot(dx, dy); A.moving = d > 26; if (d > 620) { A.x = p.x - 20; A.y = p.y; }
          if (A.moving) { const dir = d > 160 ? flowDir(A) || { x: dx / d, y: dy / d } : { x: dx / d, y: dy / d }; A.x += dir.x * 172 * dt; A.y += dir.y * 172 * dt; } solid(A, 11);
          A.cd -= dt; A.kick = Math.max(0, A.kick - dt * 30); const z = nearest(A.x, A.y, 330, q => clearShot(A.x, A.y, q.x, q.y)); if (z) { A.aim = Math.atan2(z.y - A.y, z.x - A.x); if (A.cd <= 0) { A.cd = 0.42; A.kick = 3; friendShot(A.x + Math.cos(A.aim) * 26, A.y + Math.sin(A.aim) * 26, A.aim, 2.6 + R.wave * 0.3); } } else if (A.moving) A.aim = Math.atan2(dy, dx);
        }
      }
      function friendShot(x, y, a, dmg) { R.bullets.push({ x, y, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, t: 0.5, dmg: dmg * dmgMul(), pierce: 0, bounce: 0, hit: new Set(), lv: 1 }); R.flashes.push({ x, y, r: 60, t: 0.05 }); snd("smg"); }
      function updateDrops(dt) {
        const p = R.p, done = R.toSpawn <= 0 && !R.zs.length;
        for (const d of R.drops) {
          d.t -= dt; const dx = p.x - d.x, dy = p.y - d.y, dd = Math.hypot(dx, dy) || 1, mag = done ? 3000 : d.k === "scrap" ? 115 * (1 + has("magnet") * 0.9) : 46;
          if (done) d.t = Math.max(d.t, 1); if (dd < mag) { const s = done ? 900 : 420 * (1 - dd / (mag + 40)) + 130; const m = Math.min(s * dt, dd); d.x += dx / dd * m; d.y += dy / dd * m; }
          if (dd < 20) {
            d.t = 0;
            if (d.k === "scrap") { R.scrap += d.v; GG.sfx("gem", { gap: 30 }); }
            else if (d.k === "ammo") { ORDER.forEach(k => { const o = R.owned[k]; if (o && o.res !== Infinity) o.res = Math.min(resOf(k), o.res + Math.ceil(resOf(k) * 0.35)); }); fx.text(p.x, p.y - 30, "+AMMO", "#fde68a", 15); GG.sfx("pickup"); }
            else if (d.k === "med") { p.hp = Math.min(maxHp(), p.hp + 30); fx.text(p.x, p.y - 30, "+30 ❤", "#4ade80", 15); GG.sfx("pickup"); }
            else { R.grenades = Math.min(nadeMax(), R.grenades + 1); fx.text(p.x, p.y - 30, "+1 💣", "#fdba74", 15); GG.sfx("pickup"); }
          }
        }
        R.drops = R.drops.filter(d => d.t > 0);
      }

      /* ---------- drawing: the world ---------- */
      function moveCam(dt) {
        const w = W(), h = H(), p = R ? R.p : { x: MW / 2 + Math.cos(now * 0.07) * 420, y: MH / 2 + Math.sin(now * 0.09) * 260, aim: 0 };
        let lx = 0, ly = 0; if (R && state === "run") { if (mouse.used && !touchUI) { lx = (mouse.x - w / 2) * 0.16; ly = (mouse.y - h / 2) * 0.16; } else { lx = Math.cos(p.aim) * 34; ly = Math.sin(p.aim) * 34; } }
        const k = Math.min(1, dt * 7); cam.cx += (p.x + lx - cam.cx) * k; cam.cy += (p.y + ly - cam.cy) * k;
        cam.x = MW < w ? (MW - w) / 2 : U.clamp(cam.cx - w / 2, 0, MW - w); cam.y = MH < h ? (MH - h) / 2 : U.clamp(cam.cy - h / 2, 0, MH - h);
      }
      function drawWorld(t) {
        const w = W(), h = H(), P = R && R.p;
        ctx.fillStyle = "#0a120c"; ctx.fillRect(0, 0, w, h);
        ctx.save(); ctx.translate(-cam.x, -cam.y);
        const vis = (x, y, r) => x + r > cam.x && x - r < cam.x + w && y + r > cam.y && y - r < cam.y + h;
        for (let iy = Math.max(0, Math.floor(cam.y / CH)); iy * CH < Math.min(MH, cam.y + h); iy++) for (let ix = Math.max(0, Math.floor(cam.x / CH)); ix * CH < Math.min(MW, cam.x + w); ix++) ctx.drawImage(chunk(ix, iy), ix * CH, iy * CH, CH + 0.5, CH + 0.5);
        if (R) {
          const sx = Math.max(0, cam.x), sy = Math.max(0, cam.y), sw = Math.min(MW - sx, w), sh = Math.min(MH - sy, h); ctx.drawImage(decal, sx * DS, sy * DS, sw * DS, sh * DS, sx, sy, sw, sh);
          for (const c of R.corpses) if (vis(c.x, c.y, 40)) { ctx.save(); ctx.globalAlpha = Math.min(0.8, c.t / 3); ctx.translate(c.x, c.y); ctx.rotate(c.a + 0.5); const k = c.r / 13 * (SCALE[c.type] || 1.2); ctx.scale(1, 0.86); put(ctx, huskSprite(c.type, c.v || 0, 1), k); ctx.fillStyle = "rgba(10,18,8,.4)"; ctx.globalCompositeOperation = "source-over"; ctx.restore(); }
          for (const q of R.pools) {
            if (!vis(q.x, q.y, q.r)) continue; const a = Math.min(1, q.t / 1.5);
            if (q.k === "acid") { ctx.globalAlpha = a * 0.62; blob(ctx, "#6f9a1c", q.x, q.y, q.r, q.r * 0.86, 0, 0); blob(ctx, "#a8d63a", q.x, q.y, q.r * 0.8, q.r * 0.66, 0, 0); ctx.fillStyle = "#e9ff9a"; for (let i = 0; i < 5; i++) { const k = (t * 0.8 + i * 0.37) % 1; ctx.globalAlpha = a * (1 - k); ctx.beginPath(); ctx.arc(q.x + Math.cos(i * 2.3 + q.x) * q.r * 0.6, q.y + Math.sin(i * 2.3 + q.x) * q.r * 0.5, 1.5 + k * 4, 0, TAU); ctx.fill(); } }
            else { ctx.globalAlpha = a * 0.5; blob(ctx, "#1c1108", q.x, q.y, q.r, q.r * 0.8, 0, 0); }
            ctx.globalAlpha = 1;
          }
          const o = R.obj;
          if (o && !o.done && o.delay <= 0) {
            const pulse = 58 + Math.sin(t * 4) * 3; ctx.strokeStyle = "rgba(253,230,138,.75)"; ctx.lineWidth = 2.5; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -t * 20; ctx.beginPath(); ctx.arc(o.x, o.y, pulse, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
            if (o.p > 0) { ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(o.x, o.y, pulse, -Math.PI / 2, -Math.PI / 2 + TAU * o.p / o.need); ctx.stroke(); }
            if (o.k === "drop") { const f = Math.max(0, o.fall); ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(o.x + 6, o.y + 10, 24 - f * 10, 16 - f * 7, 0, 0, TAU); ctx.fill(); ctx.save(); ctx.translate(o.x, o.y - f * 320); box(ctx, "#5f7340", -19, -15, 38, 30, 3, 2); box(ctx, "#7b9153", -19, -4, 38, 8, 0, 1); U.text(ctx, "★", 0, 0, 13, "#fde68a", "center", 900); if (f > 0) { ctx.strokeStyle = "rgba(230,230,230,.7)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-18, -14); ctx.lineTo(-30, -60); ctx.moveTo(18, -14); ctx.lineTo(30, -60); ctx.stroke(); shape(ctx, "#d9dccf", g => { g.arc(0, -60, 34, Math.PI, 0); g.closePath(); }, 2); } ctx.restore(); }
            else if (o.k === "pal") { drawFarmer(ctx, { x: o.x, y: o.y, aim: Math.sin(t * 2) * 0.8, moving: false, kick: 0, inv: 0, roll: 0 }, t, "pistol", "rosa"); U.text(ctx, "HELP!", o.x, o.y - 34 + Math.sin(t * 6) * 2, 13, "#fde68a", "center", 900); }
          }
          for (const d of R.drops) if (vis(d.x, d.y, 20)) drawDrop(d, t);
          for (const b of R.barrels) if (vis(b.x, b.y, 20)) { GG.shadow(ctx, b.x + 5, b.y + 6, 12, 11, 0.4); blob(ctx, b.fuse ? "#fff" : "#b3261c", b.x, b.y, 11, 11, 0, 1.8); ctx.strokeStyle = "rgba(255,190,160,.6)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(b.x, b.y, 7.6, 0, TAU); ctx.stroke(); shape(ctx, "#fcd34d", g => { g.moveTo(b.x, b.y - 5); g.lineTo(b.x + 5, b.y + 3.6); g.lineTo(b.x - 5, b.y + 3.6); g.closePath(); }, 1); }
          for (const s of R.sentries) if (vis(s.x, s.y, 30)) {
            GG.shadow(ctx, s.x + 4, s.y + 6, 15, 12, 0.4); ctx.save(); ctx.translate(s.x, s.y); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); ctx.stroke(); ctx.strokeStyle = "#6b7280"; ctx.lineWidth = 3.6; ctx.stroke(); }
            ctx.rotate(s.a); box(ctx, "#2b3036", 4, -5, 17, 4, 1, 1); box(ctx, "#2b3036", 4, 1, 17, 4, 1, 1); box(ctx, "#4d7c0f", -9, -8, 17, 16, 4, 1.6); blob(ctx, "#4ade80", -1, 0, 3, 3, 0, 1); ctx.restore();
          }
        }
        for (const l of M.lamps) if (vis(l.x, l.y, 20)) { if (!l.ind) { GG.shadow(ctx, l.x + 4, l.y + 5, 7, 6, 0.4); } blob(ctx, "#2a3036", l.x, l.y, 6.5, 6.5, 0, 1.4); blob(ctx, R && R.dark ? "#4b4a40" : "#ffe9a8", l.x, l.y, 3.8, 3.8, 0, 0.8); }
        if (R) {
          if (P) for (const z of R.zs) if (!z.under && vis(z.x, z.y, 60)) { const dx = z.x - P.x, dy = z.y - P.y, d = Math.hypot(dx, dy); if (d < 380 && d > 20) { const a = Math.atan2(dy, dx); let q = Math.abs(a - P.aim) % TAU; if (q > Math.PI) q = TAU - q; if (q < 0.5) { ctx.fillStyle = `rgba(0,0,0,${0.32 * (1 - d / 400)})`; ctx.beginPath(); ctx.ellipse(z.x + Math.cos(a) * z.r * 1.5, z.y + Math.sin(a) * z.r * 1.5, z.r * 1.9, z.r * 0.85, a, 0, TAU); ctx.fill(); } } } // flashlight throws their shadows away from you
          for (const z of R.zs) if (z.type === "reaper" && z.wind > 0) { const a = Math.atan2(z.cy, z.cx); ctx.save(); ctx.translate(z.x, z.y); ctx.rotate(a); const g = ctx.createLinearGradient(0, 0, 560, 0); g.addColorStop(0, `rgba(239,68,68,${0.3 + Math.sin(t * 24) * 0.12})`); g.addColorStop(1, "rgba(239,68,68,0)"); ctx.fillStyle = g; ctx.fillRect(0, -z.r, 560, z.r * 2); ctx.restore(); }
          for (const z of R.zs) if ((z.type === "king" || z.type === "burrower") && z.wind > 0) { ctx.strokeStyle = "rgba(251,146,60,.7)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(z.x, z.y, z.type === "king" ? 40 + (0.55 - z.wind) * 80 : 48, 0, TAU); ctx.stroke(); }
          for (const z of R.zs) if (vis(z.x, z.y, z.r + 40)) drawHusk(ctx, z, t);
          if (R.dog) drawDog(ctx, R.dog, t); if (R.pal) drawFarmer(ctx, R.pal, t + 0.4, "smg", R.pal.who, 0.95);
          if (state !== "over") drawFarmer(ctx, P, t, R.cur, R.who);
          for (const b of R.bees) { const a = Math.sin(t * 60 + b.x) * 0.6; ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a || 0); ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.beginPath(); ctx.ellipse(-1, -3.4, 2, 3.4 + a, 0.4, 0, TAU); ctx.ellipse(-1, 3.4, 2, 3.4 + a, -0.4, 0, TAU); ctx.fill(); blob(ctx, "#facc15", 0, 0, 4, 2.7, 0, 1); ctx.fillStyle = "#1c1917"; ctx.fillRect(-1.6, -2.4, 1.2, 4.8); ctx.fillRect(0.8, -2.2, 1.2, 4.4); ctx.restore(); }
          for (const s of R.spit) { const k = s.t / s.dur, hgt = Math.sin(k * Math.PI) * 44; ctx.strokeStyle = "rgba(94,234,212,.55)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(s.tx, s.ty, 34 * k, 0, TAU); ctx.stroke(); GG.shadow(ctx, s.x, s.y, 5, 3, 0.3); blob(ctx, "#5eead4", s.x, s.y - hgt, 6.5, 6.5, 0, 1.4); }
          for (const n of R.nades) { const k = Math.min(1, n.t / n.dur), hgt = Math.sin(k * Math.PI) * (n.mini ? 20 : 50); GG.shadow(ctx, n.x, n.y, 5, 3, 0.35); blob(ctx, "#55702f", n.x, n.y - hgt, n.mini ? 3.4 : 5.6, n.mini ? 3.4 : 5.6, 0, 1.3); if (Math.floor(t * 16) % 2) { ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(n.x + 1, n.y - hgt - 1, 1.8, 0, TAU); ctx.fill(); } }
        }
        // corn hides what's in it, but parts around you
        for (const q of M.corn) if (vis(q.x + q.w / 2, q.y + q.h / 2, q.w)) { let i = 0; for (let y = q.y + 6; y < q.y + q.h; y += 20) for (let x = q.x + 8; x < q.x + q.w; x += 18) { i++; const ox = ((i * 37) % 9) - 4, oy = ((i * 53) % 9) - 4, X = x + ox, Y = y + oy; if (!vis(X, Y, 16)) continue; const d = P ? Math.hypot(P.x - X, P.y - Y) : 999; ctx.globalAlpha = d < 90 ? 0.16 + d / 90 * 0.8 : 0.96; const s = cornSprite(i % 3), sw = Math.sin(t * 1.4 + X * 0.03 + Y * 0.02) * 2; ctx.drawImage(s, X - 16 + sw, Y - 16, 32, 32); } ctx.globalAlpha = 1; }
        for (const c of M.trees) if (vis(c.x, c.y, c.r * 1.8)) { const d = P ? Math.hypot(P.x - c.x, P.y - c.y) : 999; ctx.globalAlpha = d < c.r * 1.7 ? 0.45 : 1; const e = c.r * 2.05, sw = Math.sin(t * 0.8 + c.x) * 1.8; ctx.drawImage(treeSprite(Math.floor(c.s * 3) + 3 * 0), c.x - e + sw, c.y - e, e * 2, e * 2); ctx.globalAlpha = 1; }
        // barn roof lifts away while you're inside
        if (vis(BARN.x + 160, BARN.y + 120, 220)) { const want = P && inBarn(P) ? 0 : 1; cam.roof = cam.roof == null ? 1 : cam.roof + (want - cam.roof) * 0.12; if (cam.roof > 0.02) { ctx.globalAlpha = cam.roof; ctx.drawImage(barnRoof(), BARN.x - 20, BARN.y - 20, 370, 290); ctx.globalAlpha = 1; } }
        ctx.restore();
      }
      function drawDrop(d, t) {
        const by = Math.sin(t * 6 + d.x) * 2; if (d.t < 4 && Math.floor(t * 8) % 2) return;
        GG.shadow(ctx, d.x + 1, d.y + 6, 6, 3, 0.35);
        if (d.k === "scrap") { const s = 4 + d.v * 0.32; ctx.save(); ctx.translate(d.x, d.y + by); ctx.rotate(t * 2 + d.x); shape(ctx, d.v >= 10 ? "#facc15" : d.v >= 5 ? "#e2e8f0" : "#c2a58a", g => { for (let i = 0; i < 6; i++) g.lineTo(Math.cos(i / 6 * TAU) * s, Math.sin(i / 6 * TAU) * s); g.closePath(); }, 1.2); blob(ctx, "rgba(20,20,20,.7)", 0, 0, s * 0.4, s * 0.4, 0, 0); ctx.restore(); }
        else { ctx.save(); ctx.translate(d.x, d.y + by); box(ctx, d.k === "ammo" ? "#8a6a24" : d.k === "med" ? "#f1f5f9" : "#4d6b2a", -10, -8, 20, 16, 3, 1.6); if (d.k === "med") { ctx.fillStyle = "#dc2626"; ctx.fillRect(-2, -5, 4, 10); ctx.fillRect(-5, -2, 10, 4); } else if (d.k === "ammo") for (let i = -1; i <= 1; i++) box(ctx, "#fcd34d", i * 5 - 1.5, -4, 3, 8, 1.4, 0.8); else blob(ctx, "#bef264", 0, 0, 3.6, 4.4, 0, 1); ctx.restore(); }
      }
      function drawAir(t) { // bullets and lightning sit above the darkness so they glow
        ctx.save(); ctx.translate(-cam.x, -cam.y); ctx.lineCap = "round";
        ctx.globalCompositeOperation = "lighter";
        for (const b of R.bullets) {
          if (b.flame) { const k = b.t / 0.42, blue = b.lv > 2, s = 7 + (1 - k) * 18; ctx.globalAlpha = Math.min(1, k * 1.6) * 0.6; const g = sprite("fl" + (blue ? (k > 0.5 ? 1 : 2) : k > 0.6 ? 3 : k > 0.3 ? 4 : 5), 16, 2, c => { const col = blue ? (k > 0.5 ? "190,230,255" : "70,130,255") : k > 0.6 ? "255,240,160" : k > 0.3 ? "255,140,40" : "190,50,20", q = c.createRadialGradient(0, 0, 0, 0, 0, 16); q.addColorStop(0, `rgba(${col},.95)`); q.addColorStop(1, `rgba(${col},0)`); c.fillStyle = q; c.fillRect(-16, -16, 32, 32); }); ctx.drawImage(g, b.x - s, b.y - s, s * 2, s * 2); ctx.globalAlpha = 1; continue; }
          if (b.shell) { blob(ctx, "#fdba74", b.x, b.y, 5, 5, 0, 0); continue; }
          const l = b.rifle ? 0.045 : 0.026; ctx.strokeStyle = b.crit ? "rgba(250,204,21,.5)" : "rgba(253,186,116,.45)"; ctx.lineWidth = b.rifle ? 7 : 5; ctx.beginPath(); ctx.moveTo(b.x - b.vx * l, b.y - b.vy * l); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.strokeStyle = "#fffbe6"; ctx.lineWidth = b.rifle ? 2.6 : 1.8; ctx.stroke();
        }
        for (const a of R.arcs) for (const [lw, col] of [[7, "rgba(56,189,248,.4)"], [2, "#e0fbff"]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(a.pts[0][0], a.pts[0][1]); for (let i = 1; i < a.pts.length; i++) { const [x0, y0] = a.pts[i - 1], [x1, y1] = a.pts[i], n = 5; for (let k = 1; k <= n; k++) { const j = k < n ? 9 : 0; ctx.lineTo(x0 + (x1 - x0) * k / n + (Math.random() - 0.5) * j * 2, y0 + (y1 - y0) * k / n + (Math.random() - 0.5) * j * 2); } } ctx.stroke(); }
        ctx.globalCompositeOperation = "source-over";
        for (const s of R.shots) { const g = sprite("sh" + s.c, 14, 3, c => { const q = c.createRadialGradient(0, 0, 0, 0, 0, 14); q.addColorStop(0, s.c + "aa"); q.addColorStop(1, s.c + "00"); c.fillStyle = q; c.fillRect(-14, -14, 28, 28); blob(c, s.c, 0, 0, 5.5, 5.5, 0, 1.6); blob(c, "#fff", -1, -1, 2.2, 2.2, 0, 0); }); ctx.drawImage(g, s.x - 14, s.y - 14, 28, 28); }
        for (const s of R.shocks) { const mx = s.max || 300, a = Math.max(0, 1 - s.r / mx); ctx.strokeStyle = s.violet ? `rgba(233,179,255,${a})` : s.mine ? `rgba(255,236,170,${a * 0.8})` : `rgba(251,146,60,${0.35 + a * 0.65})`; ctx.lineWidth = s.mine ? 4 : 9; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.stroke(); }
        ctx.restore();
      }

      /* ---------- drawing: darkness, cut open by lights ---------- */
      const hole = sprite("hole", 64, 1, c => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 64); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.5, "rgba(0,0,0,.62)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(-64, -64, 128, 128); });
      const RAYS = 64, ray = new Float32Array(RAYS + 1), SPREAD = 0.62;
      function castBeam(p, len) { // how far each ray of the flashlight gets before a wall, trunk or bale stops it
        const rs = M.tallR.filter(q => q.x < p.x + len && q.x + q.w > p.x - len && q.y < p.y + len && q.y + q.h > p.y - len), cs = M.tallC.filter(c => Math.hypot(c.x - p.x, c.y - p.y) < len + c.r);
        for (let i = 0; i <= RAYS; i++) {
          const a = p.aim - SPREAD + i / RAYS * SPREAD * 2, dx = Math.cos(a), dy = Math.sin(a), ix = 1 / (dx || 1e-6), iy = 1 / (dy || 1e-6); let best = len;
          for (const q of rs) { const t1 = (q.x - p.x) * ix, t2 = (q.x + q.w - p.x) * ix, t3 = (q.y - p.y) * iy, t4 = (q.y + q.h - p.y) * iy, a0 = Math.max(Math.min(t1, t2), Math.min(t3, t4)), a1 = Math.min(Math.max(t1, t2), Math.max(t3, t4)); if (a1 > Math.max(0, a0) && a0 > 0) best = Math.min(best, Math.min(a1, a0 + 30)); }
          for (const c of cs) { const r = c.k === "tree" ? c.r * 0.6 : c.r, ox = c.x - p.x, oy = c.y - p.y, b = ox * dx + oy * dy, q = ox * ox + oy * oy - b * b; if (b > 0 && q < r * r) best = Math.min(best, Math.max(4, b - Math.sqrt(r * r - q)) + r * 1.6); }
          ray[i] = best;
        }
      }
      function beamPath(g, p, half) { const n0 = Math.round((1 - half / SPREAD) * RAYS / 2), n1 = RAYS - n0; g.beginPath(); g.moveTo(p.x, p.y); for (let i = n0; i <= n1; i++) { const a = p.aim - SPREAD + i / RAYS * SPREAD * 2; g.lineTo(p.x + Math.cos(a) * ray[i], p.y + Math.sin(a) * ray[i]); } g.closePath(); }
      const SKY = [[0, 34, 26, 54, 0.6], [0.2, 12, 18, 44, 0.74], [0.75, 7, 13, 34, 0.79], [0.9, 24, 24, 52, 0.7], [1, 64, 40, 48, 0.5]];
      function sky() { const k = R ? night() / (DAWN - 1) : 0.3; let i = 0; while (i < SKY.length - 2 && k > SKY[i + 1][0]) i++; const a = SKY[i], b = SKY[i + 1], f = U.clamp((k - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3, 4].map(j => a[j] + (b[j] - a[j]) * f); }
      function drawLights(t) {
        const w = W(), h = H(), q = 0.5, lw = Math.ceil(w * q), lh = Math.ceil(h * q), L = lctx; if (light.width !== lw || light.height !== lh) { light.width = lw; light.height = lh; }
        let [r, g, b, a] = sky(); if (state === "dawn" || (state === "over" && R.won)) { const k = Math.min(1, stT / 2.5); r += (255 - r) * k; g += (150 - g) * k; b += (90 - b) * k; a += (0.14 - a) * k; }
        if (R) { if (R.mod === "blood") { r = 62; g = 10; b = 16; a = 0.72; } if (R.dark) a = Math.min(0.9, a + 0.12); if (R.bolt > 0) a *= Math.random() < 0.3 ? 0.75 : 0.25 + (0.5 - R.bolt) * 1.4; }
        L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = "source-over"; L.clearRect(0, 0, lw, lh); L.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${U.clamp(a, 0, 1)})`; L.fillRect(0, 0, lw, lh);
        L.globalCompositeOperation = "destination-out"; L.setTransform(q, 0, 0, q, -cam.x * q, -cam.y * q);
        const cut = (x, y, rad, k = 1) => { if (x + rad < cam.x || x - rad > cam.x + w || y + rad < cam.y || y - rad > cam.y + h) return; L.globalAlpha = U.clamp(k, 0, 1); L.drawImage(hole, x - rad, y - rad, rad * 2, rad * 2); };
        const fog = R && R.mod === "fog", len = fog ? 330 : 440, P = R && R.p;
        if (P && state !== "over") {
          cut(P.x, P.y, 125, 0.8); castBeam(P, len);
          const flick = R.hurtT > 0 && Math.random() < 0.3 ? 0.4 : 1, gr = L.createRadialGradient(P.x, P.y, 8, P.x, P.y, len); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.65, "rgba(0,0,0,.72)"); gr.addColorStop(1, "rgba(0,0,0,0)"); L.fillStyle = gr;
          for (const [hf, k] of [[0.62, 0.22], [0.54, 0.3], [0.46, 0.5], [0.39, 0.75]]) { L.globalAlpha = k * flick; beamPath(L, P, hf); L.fill(); }
          if (R.muzzle > 0 || (R.cur === "flamer" && R.wasFiring)) cut(P.x + Math.cos(P.aim) * 40, P.y + Math.sin(P.aim) * 40, R.cur === "flamer" ? 190 : 170, 0.85);
          for (const f of R.flashes) cut(f.x, f.y, f.r * (Math.min(1, f.t / 0.3) * 0.5 + 0.5), Math.min(1, f.t * 8));
          for (const z of R.zs) if (z.burn > 0) cut(z.x, z.y, 62, 0.7); else if (ZT[z.type].boss) cut(z.x, z.y, 130, 0.5); else if (z.type === "pod") cut(z.x, z.y, 40, 0.5);
          for (const s of R.sentries) cut(s.x, s.y, 60, 0.6); for (const z of R.pools) cut(z.x, z.y, z.r * (z.k === "fire" ? 2.6 : 1.4), z.k === "fire" ? 0.8 : 0.4); if (R.pal) cut(R.pal.x, R.pal.y, 90, 0.6); for (const s of R.shots) cut(s.x, s.y, 34, 0.5); for (const s of R.nades) cut(s.x, s.y, 40, 0.4);
          const o = R.obj; if (o && !o.done && o.delay <= 0) cut(o.x, o.y, 130, 0.75);
        }
        if (!(R && R.dark)) { for (const l of M.lamps) cut(l.x, l.y, (l.r || 165) + Math.sin(t * 9 + l.x) * 3, 0.85); cut(464, 494, 90, 0.7); }
        L.globalAlpha = 1;
        // fog and the soft dark edges are mixed into the same half-size layer, so the whole mood costs one full-screen draw
        L.globalCompositeOperation = "source-over"; L.setTransform(q, 0, 0, q, 0, 0); const heavy = R && R.mod === "fog", fn = heavy ? 11 : 5; L.globalAlpha = heavy ? 0.8 : 0.34;
        for (let i = 0; i < fn; i++) { const s = 460 + (i % 3) * 120, span = w + s, x = (((i * 397 + t * (12 + i * 3) - cam.x * 0.9) % span) + span) % span - s, y = (((i * 211 - cam.y * 0.9) % (h + s)) + h + s) % (h + s) - s; L.drawImage(fogSprite(), x, y, s, s); } L.globalAlpha = 1;
        L.drawImage(edges(), 0, 0, w, h); ctx.drawImage(light, 0, 0, w, h);
        // warm glow on top of the cut-outs
        if (!(R && R.dark)) for (const l of [...M.lamps, { x: 464, y: 484 }]) { const x = l.x - cam.x, y = l.y - cam.y; if (x > -170 && x < w + 170 && y > -170 && y < h + 170) { GG.light(ctx, x, y, 150, "rgb(255,190,90)", 0.2); GG.light(ctx, x, y, 26, "rgb(255,240,190)", 0.5); } }
        if (!R || state === "over") return;
        ctx.save(); ctx.translate(-cam.x, -cam.y); ctx.globalCompositeOperation = "lighter";
        const wg = ctx.createRadialGradient(P.x, P.y, 8, P.x, P.y, len); wg.addColorStop(0, fog ? "rgba(220,230,240,.26)" : "rgba(255,232,170,.2)"); wg.addColorStop(1, "rgba(255,232,170,0)"); ctx.fillStyle = wg; beamPath(ctx, P, 0.42); ctx.fill(); ctx.globalCompositeOperation = "source-over"; ctx.restore();
        const mz = [P.x - cam.x + Math.cos(P.aim) * (WEAPONS[R.cur].len + 20), P.y - cam.y + Math.sin(P.aim) * (WEAPONS[R.cur].len + 20)];
        if (R.muzzle > 0) { const c = R.cur === "arc" ? "rgb(125,211,252)" : "rgb(255,214,110)"; GG.light(ctx, mz[0], mz[1], 42, c, 0.6); GG.light(ctx, mz[0], mz[1], 120, c, 0.1); }
        for (const f of R.flashes) GG.light(ctx, f.x - cam.x, f.y - cam.y, f.r * 0.6, "rgb(251,146,60)", Math.round(Math.min(1, f.t / 0.3) * 5) / 10 || 0.1);
        const o = R.obj; if (o && !o.done && o.delay <= 0 && o.k === "drop") { GG.light(ctx, o.x - cam.x, o.y - cam.y - 10, 70 + Math.sin(t * 20) * 6, "rgb(248,80,60)", 0.4); }
        ctx.save(); ctx.translate(-cam.x, -cam.y); for (const z of R.zs) if (z.x > cam.x - 40 && z.x < cam.x + w + 40 && z.y > cam.y - 40 && z.y < cam.y + h + 40) { if (fog) { const d = Math.hypot(z.x - P.x, z.y - P.y); if (d > 330) continue; } drawEyes(ctx, z, t); } ctx.restore();
      }
      const edges = () => GG.cache("da-edges", 128, 128, c => { const g = c.createRadialGradient(64, 64, 30, 64, 64, 92); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.62)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
      const fogSprite = () => GG.cache("da-fog", 256, 256, c => { const r = GG.seeded(11); for (let i = 0; i < 26; i++) { const x = 60 + r() * 136, y = 60 + r() * 136, s = 30 + r() * 34, g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, "rgba(190,205,220,.12)"); g.addColorStop(1, "rgba(190,205,220,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); } });
      function drawWeather(t) {
        const w = W(), h = H();
        if (R && R.mod === "storm") { ctx.strokeStyle = "rgba(180,205,240,.32)"; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 0; i < 90; i++) { const x = ((i * 97.3 + t * 260 - cam.x) % (w + 60) + w + 60) % (w + 60) - 30, y = ((i * 61.7 + t * (820 + i % 7 * 40) - cam.y) % (h + 40) + h + 40) % (h + 40) - 20; ctx.moveTo(x, y); ctx.lineTo(x - 5, y - 17); } ctx.stroke(); if (R.bolt > 0.42) { ctx.fillStyle = "rgba(210,225,255,.2)"; ctx.fillRect(0, 0, w, h); } }
      }

      /* ---------- drawing: screens ---------- */
      const focusables = () => ui.filter(b => !b.noFocus);
      function button(x, y, w, h, label, fn, o = {}) {
        const f = !o.noFocus && !touchUI && focus === focusables().length; ui.push({ x, y, w, h, fn, noFocus: o.noFocus });
        ctx.fillStyle = o.bg || "rgba(18,28,24,.92)"; U.rr(ctx, x, y, w, h, 10); ctx.fill(); if (o.bg && h < 64) { ctx.fillStyle = "rgba(255,255,255,.07)"; U.rr(ctx, x, y, w, h / 2, 10); ctx.fill(); }
        if (f) { ctx.fillStyle = "rgba(74,222,128,.13)"; U.rr(ctx, x, y, w, h, 10); ctx.fill(); }
        ctx.strokeStyle = f ? "#4ade80" : o.line || "rgba(255,255,255,.14)"; ctx.lineWidth = f ? 2.4 : 1.2; U.rr(ctx, x, y, w, h, 10); ctx.stroke();
        if (o.sub != null) {
          const lx = x + (o.gun ? 72 : o.icon ? 42 : 12), cw = o.cost != null ? 62 : 8, big = Math.min(14, h * 0.27), sm = Math.min(11.5, h * 0.215);
          if (o.gun) { ctx.save(); ctx.translate(x + 38 - (WEAPONS[o.gun].len - 7) * 0.95, y + h / 2); ctx.globalAlpha = o.dim ? 0.6 : 1; ctx.drawImage(gunSprite(o.gun), -53, -53, 106, 106); ctx.restore(); } if (o.icon && o.icon !== " ") GG.emoji(ctx, o.icon, x + 22, y + h / 2, 21);
          ctx.save(); ctx.beginPath(); ctx.rect(x, y, w - cw + 4, h); ctx.clip(); U.text(ctx, label, lx, y + h * 0.3, big, o.dis ? "#8b978f" : "#eef6f0", "left", 800); wrap(ctx, o.sub, lx, y + h * 0.6, w - (lx - x) - cw, sm, o.subCol || (o.dis ? "#6b766f" : "#a4b5aa"), "left", 500, 1.15); ctx.restore();
          if (o.cost != null) { U.text(ctx, String(o.cost), x + w - 11, y + h / 2 - 7, 15, o.afford ? "#fde68a" : "#f87171", "right", 800); U.text(ctx, o.unit || "scrap", x + w - 11, y + h / 2 + 9, 10, "#8b978f", "right", 600); } else if (o.tag) U.text(ctx, o.tag, x + w - 11, y + h / 2, 11, "#4ade80", "right", 800);
        } else U.text(ctx, label, x + w / 2, y + h / 2 + 1, o.size || 16, o.col || "#eef6f0", "center", 800);
      }
      function nav(cols = 1) {
        const n = focusables().length; if (!n) return;
        if (pressed("arrowdown", "s")) focus = Math.min(n - 1, focus + cols); if (pressed("arrowup", "w")) focus = Math.max(0, focus - cols); if (pressed("arrowright", "d")) focus = Math.min(n - 1, focus + 1); if (pressed("arrowleft", "a")) focus = Math.max(0, focus - 1);
        focus = U.clamp(focus, 0, n - 1); if (pressed(" ") && !locked()) { const b = focusables()[focus]; if (b) { api.taps.clear(); b.fn(); } }
      }
      const shade = a => { ctx.fillStyle = `rgba(5,9,12,${a})`; ctx.fillRect(0, 0, W(), H()); };
      function tabs(names, y) { const w = Math.min(150, (W() - 24) / names.length - 6), x0 = W() / 2 - (names.length * (w + 6) - 6) / 2; names.forEach((n, i) => button(x0 + i * (w + 6), y, w, 32, n, () => { tab = i; focus = 0; GG.sfx("click"); }, { noFocus: true, size: 13, bg: tab === i ? "rgba(74,222,128,.24)" : "rgba(18,28,24,.8)", line: tab === i ? "#4ade80" : null, col: tab === i ? "#bbf7d0" : "#a4b5aa" })); if (pressed("q")) { tab = (tab + names.length - 1) % names.length; focus = 0; } if (pressed("e")) { tab = (tab + 1) % names.length; focus = 0; } }

      function drawHUD(t) {
        const w = W(), h = H(), p = R.p, Wp = WEAPONS[R.cur], o = R.owned[R.cur], narrow = w < 560, mh = maxHp();
        if (R.hurtT > 0 || p.hp < mh * 0.3) GG.vignette(ctx, w, h, R.hurtT > 0 ? 0.6 : 0.4 + Math.round(Math.sin(t * 5) * 2) * 0.05, "160,20,20");
        const text = (s, x, y, z, c, al, wt) => { U.text(ctx, s, x + 1, y + 1, z, "rgba(0,0,0,.7)", al, wt); U.text(ctx, s, x, y, z, c, al, wt); };
        // health
        const bw = Math.min(200, w * (narrow ? 0.27 : 0.3)); ctx.fillStyle = "rgba(0,0,0,.6)"; U.rr(ctx, 54, 12, bw + 8, 20, 7); ctx.fill();
        const bar = (v, c) => { const q = bw * U.clamp(v / mh, 0, 1); if (q > 1) { ctx.fillStyle = c; U.rr(ctx, 58, 16, q, 12, 4); ctx.fill(); } }; bar(p.lag, "#fca5a5"); bar(p.hp, p.hp > mh * 0.3 ? "#22c55e" : "#ef4444"); ctx.fillStyle = "rgba(255,255,255,.2)"; U.rr(ctx, 58, 16, bw * U.clamp(p.hp / mh, 0, 1), 5, 3); ctx.fill();
        U.text(ctx, `${Math.ceil(Math.max(0, p.hp))} / ${mh}`, 58 + bw / 2, 22.5, 11, "#fff", "center", 800);
        text(`🔩 ${R.scrap}`, 56, 46, 14, "#fde68a", "left", 800); text(`💣 ${R.grenades}`, 56 + (narrow ? 68 : 84), 46, 14, "#fdba74", "left", 800);
        ui.push({ x: 6, y: 8, w: 42, h: 42, fn: () => go("pause"), noFocus: true }); ctx.fillStyle = "rgba(0,0,0,.55)"; U.rr(ctx, 8, 10, 38, 38, 10); ctx.fill(); ctx.fillStyle = "#e8f1ea"; ctx.fillRect(20, 20, 5, 18); ctx.fillRect(29, 20, 5, 18);
        // wave, clock, husks left
        const left = R.zs.length + R.toSpawn, mmW = Math.min(124, w * 0.2), cx = narrow ? (58 + bw + w - mmW - 10) / 2 + 4 : w / 2;
        text(narrow ? `W${R.wave}` : `WAVE ${R.wave}`, cx, 21, 18, "#fca5a5", "center", 800); text(`${narrow ? "" : clock() + "  ·  "}${left ? left + (narrow ? " left" : " husks left") : "All clear"}`, cx, 40, 11.5, "#d5e0d8", "center", 600);
        // bosses
        R.zs.filter(z => ZT[z.type].boss).forEach((B, i) => { const kw = Math.min(360, w * 0.62), kx = w / 2 - kw / 2, y = (narrow ? 84 : 64) + i * 30; text(ZT[B.type].boss, w / 2, y, 12, "#fdba74", "center", 800); ctx.fillStyle = "rgba(0,0,0,.65)"; U.rr(ctx, kx - 3, y + 8, kw + 6, 13, 6); ctx.fill(); const k = Math.max(0.01, B.hp / B.mhp); ctx.fillStyle = B.rage ? "#ef4444" : "#f97316"; U.rr(ctx, kx, y + 11, kw * k, 7, 3); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fillRect(kx + kw / 2, y + 10, 1.5, 9); });
        // minimap
        const mmH = mmW * MH / MW, mx = w - mmW - 10, my = 10, sx = mmW / MW; ctx.fillStyle = "rgba(6,12,10,.7)"; U.rr(ctx, mx - 3, my - 3, mmW + 6, mmH + 6, 6); ctx.fill(); ctx.fillStyle = "rgba(150,140,125,.65)"; M.rects.forEach(q => ctx.fillRect(mx + q.x * sx, my + q.y * sx, Math.max(1, q.w * sx), Math.max(1, q.h * sx))); ctx.fillStyle = "rgba(80,140,170,.6)"; for (const c of M.circles) if (c.k === "pond") { ctx.beginPath(); ctx.arc(mx + c.x * sx, my + c.y * sx, c.r * sx, 0, TAU); ctx.fill(); }
        ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 1; ctx.strokeRect(mx + cam.x * sx, my + cam.y * sx, Math.min(w, MW) * sx, Math.min(h, MH) * sx);
        R.zs.forEach(z => { const b = ZT[z.type].boss, s = b ? 5 : z.elite ? 3.4 : 2; ctx.fillStyle = b ? "#fb923c" : z.elite ? "#ffd04a" : "#ef4444"; ctx.fillRect(mx + z.x * sx - s / 2, my + z.y * sx - s / 2, s, s); }); R.sentries.forEach(s => { ctx.fillStyle = "#4ade80"; ctx.fillRect(mx + s.x * sx - 1.5, my + s.y * sx - 1.5, 3, 3); });
        const ob = R.obj && !R.obj.done && R.obj.delay <= 0 ? R.obj : null; if (ob && Math.floor(t * 3) % 2) { ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(mx + ob.x * sx, my + ob.y * sx, 3, 0, TAU); ctx.fill(); }
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(mx + p.x * sx, my + p.y * sx, 2.5, 0, TAU); ctx.fill();
        // weapon panel
        const wx = touchUI ? w - mmW - 13 : 14, wy = touchUI ? my + mmH + 9 : h - 66, ww = touchUI ? mmW + 6 : 218; ctx.fillStyle = "rgba(6,12,10,.7)"; U.rr(ctx, wx, wy, ww, touchUI ? 44 : 52, 10); ctx.fill();
        const ammo = R.reloadT > 0 ? "Reloading" : `${o.mag} / ${o.res === Infinity ? "∞" : o.res}`, ac = o.mag === 0 && o.res === 0 ? "#f87171" : R.reloadT > 0 ? "#fde68a" : "#fff";
        if (touchUI) { U.text(ctx, Wp.name, wx + 9, wy + 14, 11.5, "#d5e0d8", "left", 700); U.text(ctx, ammo, wx + 9, wy + 31, 14, ac, "left", 800); }
        else { ctx.drawImage(gunSprite(R.cur), wx + 42 - (Wp.len - 7) * 1.2 - 70, wy + 26 - 70, 140, 140); U.text(ctx, Wp.name + MK[o.lv], wx + 88, wy + 16, 12.5, "#d5e0d8", "left", 700); U.text(ctx, ammo, wx + 88, wy + 36, 18, ac, "left", 800); ORDER.filter(k => R.owned[k]).forEach((k, i, a) => { const x = wx + ww + 10 + i * 40; if (x + 38 > w - 150) return; ctx.fillStyle = k === R.cur ? "rgba(74,222,128,.25)" : "rgba(6,12,10,.6)"; U.rr(ctx, x, wy + 16, 36, 36, 8); ctx.fill(); ctx.drawImage(gunSprite(k), x - 4, wy + 14, 42, 42); U.text(ctx, String(ORDER.indexOf(k) + 1), x + 6, wy + 23, 9, k === R.cur ? "#4ade80" : "#93a69a", "center", 800); }); }
        if (R.reloadT > 0) { ctx.fillStyle = "#fde68a"; U.rr(ctx, wx + 8, wy + (touchUI ? 39 : 47), (ww - 16) * U.clamp(1 - R.reloadT / R.reloadMax, 0, 1), 2.5, 1); ctx.fill(); const px = p.x - cam.x, py = p.y - cam.y; ctx.strokeStyle = "rgba(0,0,0,.5)"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(px, py, 25, 0, TAU); ctx.stroke(); ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py, 25, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - R.reloadT / R.reloadMax)); ctx.stroke(); }
        // kill streak
        if (R.combo >= 5) { const y = narrow ? 74 : 78; text(`${R.combo}`, 58, y + 4, 26, R.combo >= 30 ? "#f97316" : "#fde047", "left", 900); const tw = String(R.combo).length * 16 + 6; text(`streak  x${comboMul()}`, 58 + tw, y + 1, 12, "#fff", "left", 800); ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(58 + tw, y + 11, 64, 4); ctx.fillStyle = "#fde047"; ctx.fillRect(58 + tw, y + 11, 64 * U.clamp(R.comboT / 2.8, 0, 1), 4); }
        // arrows to the objective, and to the last few husks
        const arrow = (x, y, c, label) => { const ax = x - cam.x, ay = y - cam.y; if (ax > 24 && ax < w - 24 && ay > 70 && ay < h - 24) return; const a = Math.atan2(y - p.y, x - p.x), k = Math.min(Math.abs((w / 2 - 46) / Math.cos(a)), Math.abs((h / 2 - 78) / Math.sin(a))), X = w / 2 + Math.cos(a) * k, Y = h / 2 + 14 + Math.sin(a) * k; ctx.save(); ctx.translate(X, Y); if (label) { blob(ctx, "rgba(10,14,12,.8)", 0, 0, 17, 17, 0, 0); GG.emoji(ctx, label, 0, 0, 18); U.text(ctx, `${Math.round(Math.hypot(x - p.x, y - p.y) / 20)}m`, 0, 27, 11, "#fde68a", "center", 800); } ctx.rotate(a); const q = label ? 22 : 0; shape(ctx, c, g => { g.moveTo(q + 11, 0); g.lineTo(q, -7); g.lineTo(q, 7); g.closePath(); }, 1.4); ctx.restore(); };
        if (ob) arrow(ob.x, ob.y, "#fde047", OBJ[ob.k].i); if (R.toSpawn <= 0 && R.zs.length <= 5) R.zs.forEach(z => arrow(z.x, z.y, "#ef4444")); else R.zs.forEach(z => { if (ZT[z.type].boss) arrow(z.x, z.y, "#fb923c"); });
        if (ob && ob.p > 0) text(OBJ[ob.k].hold + "...", ob.x - cam.x, ob.y - cam.y + 78, 13, "#bbf7d0", "center", 800); else if (ob) text(OBJ[ob.k].n, ob.x - cam.x, ob.y - cam.y + 78, 12, "#fde68a", "center", 700);
        // touch controls
        if (touchUI) {
          for (const b of btns()) { const cd = b.id === "roll" ? Math.max(0, p.rollCd) : b.id === "nade" && R.grenades <= 0 ? 1 : 0; ctx.globalAlpha = 0.72; blob(ctx, cd > 0 ? "rgba(20,20,20,.75)" : "rgba(26,40,32,.85)", b.x, b.y, b.r, b.r, 0, 0); ctx.strokeStyle = "rgba(255,255,255,.38)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, -Math.PI / 2, -Math.PI / 2 + TAU * (b.id === "roll" ? 1 - U.clamp(cd, 0, 0.999) : 1)); ctx.stroke(); U.text(ctx, b.ic, b.x, b.y + 1, b.r * 0.8, "#fff", "center", 800); }
          ctx.globalAlpha = 0.6; [joyL, joyR].forEach((j, i) => { if (j.id == null) return; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(j.ox, j.oy, 42, 0, TAU); ctx.stroke(); ctx.fillStyle = i ? "#fca5a5" : "#fff"; const dx = j.x - j.ox, dy = j.y - j.oy, d = Math.hypot(dx, dy), k = d > 42 ? 42 / d : 1; ctx.beginPath(); ctx.arc(j.ox + dx * k, j.oy + dy * k, 16, 0, TAU); ctx.fill(); }); ctx.globalAlpha = 1;
          if (R.wave === 1 && R.kills < 3) { text("Left thumb: move", w * 0.22, h - 24, 13, "#fff", "center", 600); text("Right thumb: aim + fire", w * (narrow ? 0.62 : 0.6), h - (narrow ? 150 : 24), 13, "#fff", "center", 600); }
        } else if (R.wave === 1 && R.kills < 4) text("WASD move  ·  mouse aim + click  ·  R reload  ·  G grenade  ·  Shift roll", w / 2 + 70, h - 84, 13, "#fff", "center", 600);
        if (!touchUI && mouse.used) { const s = 9 + (R.fireCd > 0 ? 4 : 0); for (const [c, l] of [["rgba(0,0,0,.6)", 4], ["#fde68a", 2]]) { ctx.strokeStyle = c; ctx.lineWidth = l; ctx.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(mouse.x + a * 4, mouse.y + b * 4); ctx.lineTo(mouse.x + a * s, mouse.y + b * s); } ctx.stroke(); } }
        const B = R.banner; if (B && B.t > 0) { ctx.globalAlpha = Math.min(1, B.t * 1.6); const z = Math.min(B.z || 38, w / (B.s.length * 0.72)); text(B.s, w / 2, h * 0.27, z, B.c || "#eef6f0", "center", 900); if (B.sub) text(B.sub, w / 2, h * 0.27 + z * 0.55 + 11, Math.min(15, w / 26), "#eef6f0", "center", 600); ctx.globalAlpha = 1; }
        if (R.tip && !(B && B.t > 0)) { const tw = Math.min(w - 24, narrow ? 430 : touchUI ? w - 380 : 430), y = narrow ? 112 : touchUI ? 54 : h - 72; ctx.globalAlpha = Math.min(1, R.tip.t); ctx.fillStyle = "rgba(6,12,10,.82)"; U.rr(ctx, w / 2 - tw / 2, y, tw, 50, 12); ctx.fill(); ctx.save(); ctx.translate(w / 2 - tw / 2 + 28, y + 25); ctx.rotate(Math.PI / 2); put(ctx, huskSprite(R.tip.k, 0, 1), 0.95); ctx.restore(); U.text(ctx, `NEW: ${R.tip.k.toUpperCase()}`, w / 2 - tw / 2 + 56, y + 14, 11, "#fde047", "left", 800); wrap(ctx, R.tip.s, w / 2 - tw / 2 + 56, y + 28, tw - 66, 11.5, "#eef6f0", "left", 500, 1.12); ctx.globalAlpha = 1; }
        if (o.mag === 0 && R.reloadT <= 0 && o.res <= 0 && Math.floor(t * 3) % 2) text("OUT OF AMMO: SWITCH GUNS", p.x - cam.x, p.y - cam.y + 40, 12, "#fca5a5", "center", 800);
      }

      function drawCards() {
        const w = W(), h = H(), tall = w < 620, n = R.deal.length; shade(0.78);
        U.text(ctx, `WAVE ${R.wave} SURVIVED`, w / 2, h * 0.07 + 8, Math.min(28, w / 15), "#4ade80", "center", 800); U.text(ctx, "Pick one trick to keep for this run", w / 2, h * 0.07 + 36, 14, "#d5e0d8", "center", 600);
        const top = h * 0.07 + 58, cw = tall ? w - 32 : Math.min(220, (w - 60) / 3), ch = tall ? Math.min(104, (h - top - 84) / n - 10) : Math.min(250, h - top - 72);
        R.deal.forEach((k, i) => {
          const C = CARDS[k], l = has(k) + 1, x = tall ? 16 : w / 2 - (n * (cw + 14) - 14) / 2 + i * (cw + 14), y = top + (tall ? i * (ch + 10) : 0) + Math.max(0, 1 - stT * 4 + i * 0.3) * 60;
          button(x, y, cw, ch, "", () => takeCard(k), { bg: "rgba(24,38,32,.97)", line: "rgba(253,230,138,.5)" });
          if (tall) { GG.emoji(ctx, C.i, x + 40, y + ch / 2, 34); U.text(ctx, C.n, x + 78, y + 28, 17, "#fde68a", "left", 800); wrap(ctx, C.d(l), x + 78, y + 52, cw - 92, 13, "#eef6f0", "left"); }
          else { blob(ctx, "rgba(253,230,138,.1)", x + cw / 2, y + ch * 0.27, ch * 0.17, ch * 0.17, 0, 0); GG.emoji(ctx, C.i, x + cw / 2, y + ch * 0.27, 40); U.text(ctx, C.n, x + cw / 2, y + ch * 0.52, 18, "#fde68a", "center", 800); wrap(ctx, C.d(l), x + cw / 2, y + ch * 0.64, cw - 26, 13.5, "#eef6f0"); }
          if (C.max > 1) for (let q = 0; q < C.max; q++) { ctx.fillStyle = q < l - 1 ? "#4ade80" : q === l - 1 ? "#fde047" : "rgba(255,255,255,.2)"; ctx.beginPath(); ctx.arc(tall ? x + cw - 16 - (C.max - 1 - q) * 12 : x + cw / 2 - (C.max - 1) * 6 + q * 12, tall ? y + 22 : y + ch - 16, 4, 0, TAU); ctx.fill(); }
        });
        const by = tall ? top + n * (ch + 10) + 6 : top + ch + 14; if (R.rerolls > 0) button(w / 2 - 90, Math.min(by, h - 50), 180, 40, `Deal again (${R.rerolls} left)`, () => { R.rerolls--; dealCards(); stT = 0; GG.sfx("card"); }, { size: 14 });
        nav(1);
      }

      function shopItems() {
        const L = [];
        if (tab === 0) ORDER.forEach(id => { const Wp = WEAPONS[id], o = R.owned[id]; if (!o) L.push({ t: Wp.name, d: Wp.d, gun: id, cost: Wp.cost, dim: true, buy: () => { give(id); snd("ready"); } }); else if (o.lv < 3) L.push({ t: Wp.name + MK[o.lv + 1], d: o.lv === 1 ? "+35% damage and full ammo" : `+30% damage. ${Wp.mk3}`, gun: id, cost: Math.round((180 + Wp.cost * 0.55) * o.lv / 10) * 10, buy: () => { o.lv++; o.mag = magOf(id); o.res = resOf(id); snd("ready"); } }); else L.push({ t: Wp.name + MK[3], d: Wp.mk3, gun: id, tag: "MAX" }); });
        else if (tab === 1) {
          const low = ORDER.some(k => R.owned[k] && R.owned[k].res < resOf(k));
          L.push({ t: "Ammo crate", d: low ? "Refill every gun's reserve" : "Reserves are full", icon: "📦", cost: 60 + R.wave * 6, ok: low, buy: () => ORDER.forEach(k => { const o = R.owned[k]; if (o && o.res !== Infinity) o.res = resOf(k); }) });
          L.push({ t: "Medkit", d: R.p.hp < maxHp() ? `Heal 50 (you have ${Math.ceil(R.p.hp)}/${maxHp()})` : "Health is full", icon: "❤️", cost: 50 + R.wave * 3, ok: R.p.hp < maxHp(), buy: () => { R.p.hp = Math.min(maxHp(), R.p.hp + 50); } });
          L.push({ t: "Grenade", d: R.grenades < nadeMax() ? `Holding ${R.grenades}/${nadeMax()}` : "Pouch is full", icon: "💣", cost: 55, ok: R.grenades < nadeMax(), buy: () => R.grenades++ });
          const s = R.sentries.length, m = sentryMax(); L.push({ t: "Sentry turret", d: s < m ? `Placed where you stand (${s}/${m})` : `All ${m} placed`, icon: "🤖", cost: s < m ? 280 + s * 150 : null, tag: "MAX", buy: () => { const o = { x: R.p.x + Math.cos(R.p.aim) * 40, y: R.p.y + Math.sin(R.p.aim) * 40, a: 0, cd: 0 }; solid(o, 14); R.sentries.push(o); } });
          if (s) L.push({ t: "Move sentries here", d: "Bring your turrets to where you stand", icon: "📍", cost: 40, buy: () => R.sentries.forEach((o, i) => { const a = i / s * TAU + 0.6; o.x = R.p.x + Math.cos(a) * 52; o.y = R.p.y + Math.sin(a) * 52; solid(o, 14); }) });
        } else Object.keys(UPGRADES).forEach(k => { const u = UPGRADES[k], lv = R.up[k]; L.push({ t: u.name, d: `${u.desc} (${lv}/${u.max})`, icon: { dmg: "🎯", reload: "🧤", hp: "💪", mag: "🧰", speed: "🥾" }[k], cost: lv >= u.max ? null : u.base * (lv + 1), tag: "MAX", buy: () => { R.up[k]++; if (k === "hp") R.p.hp += 25; if (k === "mag") ORDER.forEach(id => R.owned[id] && (R.owned[id].mag = magOf(id))); } }); });
        return L;
      }
      function buy(it) {
        if (it.cost == null || it.ok === false) { GG.sfx("click"); return; }
        if (R.scrap < it.cost) { R.note = { s: `You need ${it.cost - R.scrap} more scrap`, t: 1.6 }; snd("empty"); return; }
        R.scrap -= it.cost; it.buy(); GG.sfx("coin"); snapshot();
      }
      function grid(items, top, foot, make) { const w = W(), h = H(), cols = w >= 860 ? 3 : w >= 520 ? 2 : 1, rows = Math.ceil(items.length / cols), cw = Math.min(300, (w - 24 - (cols - 1) * 8) / cols), ch = U.clamp((h - top - foot) / rows - 7, 34, 64), gx = w / 2 - (cols * cw + (cols - 1) * 8) / 2; items.forEach((it, i) => make(it, gx + (i % cols) * (cw + 8), top + Math.floor(i / cols) * (ch + 7), cw, ch)); return cols; }
      function drawShop(t, dt) {
        const w = W(), h = H(), short = h < 470; shade(0.82);
        U.text(ctx, "THE TOOLSHED", w / 2, short ? 20 : 28, Math.min(24, w / 16), "#fde68a", "center", 800);
        U.text(ctx, `🔩 ${R.scrap}    ❤️ ${Math.ceil(R.p.hp)}/${maxHp()}    💣 ${R.grenades}`, w / 2, short ? 43 : 56, 14, "#eef6f0", "center", 700);
        const ty = short ? 58 : 76; tabs(["Guns", "Supplies", "Upgrades"], ty); const own = Object.keys(R.cards).filter(k => R.cards[k]);
        const cols = grid(shopItems(), ty + 42, 70 + (own.length ? 30 : 0), (it, x, y, cw, ch) => button(x, y, cw, ch, it.t, () => buy(it), { sub: it.d, cost: it.cost, afford: R.scrap >= (it.cost || 0), dis: it.cost == null || it.ok === false, gun: it.gun, icon: it.icon, dim: it.dim, tag: it.cost == null ? it.tag : null }));
        if (own.length) { const s = Math.min(34, (w - 20) / own.length), x0 = w / 2 - own.length * s / 2 + s / 2; own.forEach((k, i) => { GG.emoji(ctx, CARDS[k].i, x0 + i * s, h - 82, 17); if (R.cards[k] > 1) U.text(ctx, String(R.cards[k]), x0 + i * s + 10, h - 75, 10, "#fde047", "center", 900); }); }
        const nx = R.wave + 1; button(w / 2 - 130, h - 62, 260, 48, nx % 5 === 0 ? `Start wave ${nx}: boss` : `Start wave ${nx}`, startWave, { bg: nx % 5 === 0 ? "rgba(154,52,18,.95)" : "rgba(22,101,52,.95)", size: 17 });
        if (R.note && (R.note.t -= dt) > 0) { ctx.fillStyle = "rgba(60,10,10,.95)"; U.rr(ctx, w / 2 - 120, h - 104, 240, 32, 9); ctx.fill(); U.text(ctx, R.note.s, w / 2, h - 88, 14, "#fecaca", "center", 700); }
        nav(cols); if (state === "shop" && pressed("enter") && !locked()) startWave();
      }
      function title(y, s) { ctx.save(); ctx.shadowColor = "rgba(239,68,68,.55)"; ctx.shadowBlur = 26; U.text(ctx, "DEAD ACRE", W() / 2, y, s, "#ffd9c9", "center", 900); ctx.restore(); }
      function drawMenu(t) {
        const w = W(), h = H(), short = h < 470, s = Math.min(short ? 46 : 66, w / 7.4), bw = Math.min(280, w - 40), bh = short ? 42 : 50; shade(0.42);
        let y = short ? 40 : h * 0.15; title(y, s); y += s * 0.62 + 8; U.text(ctx, "Hold the farm until sunrise", w / 2, y, Math.min(17, w / 24), "#eef6f0", "center", 600); y += 22;
        U.text(ctx, save.runs ? `Best: wave ${save.best}  ·  ${save.bestScore.toLocaleString()} pts  ·  ${save.kills.toLocaleString()} husks` : "15 waves. 3 bosses. 1 farm.", w / 2, y, 12.5, "#a4b5aa", "center", 600); y += short ? 20 : 34;
        const F = FOLK[save.who]; if (!short) { ctx.save(); ctx.translate(w / 2, y + 34); ctx.scale(2, 2); drawFarmer(ctx, { x: 0, y: 0, aim: -Math.PI / 2 + Math.sin(t) * 0.5, moving: false, kick: 0, inv: 0, roll: 0 }, t, save.who === "walt" ? "rifle" : "shotgun", save.who); ctx.restore(); y += 84; }
        if (save.run) { button(w / 2 - bw / 2, y, bw, bh, `Continue: wave ${save.run.wave + 1}`, resume, { bg: "rgba(22,101,52,.95)", size: 18 }); y += bh + 9; }
        button(w / 2 - bw / 2, y, bw, bh, save.run ? "Start over" : "Start the night", () => { newRun(); startWave(); }, { bg: save.run ? null : "rgba(153,27,27,.95)", size: save.run ? 15 : 18 }); y += bh + 9;
        button(w / 2 - bw / 2, y, bw, bh, `Homestead  ·  🎖️ ${save.medals}`, () => { tab = 0; go("home"); }, { size: 16, line: "rgba(253,230,138,.45)" }); y += bh + (short ? 14 : 20);
        U.text(ctx, `Playing as ${F.name}, ${F.role.toLowerCase()}`, w / 2, y, 12.5, "#d5e0d8", "center", 600);
        nav(1); if (state === "menu" && pressed("enter") && !locked()) { if (save.run) resume(); else { newRun(); startWave(); } }
      }
      function drawHome(t) {
        const w = W(), h = H(), short = h < 470; shade(0.8); U.text(ctx, "HOMESTEAD", w / 2, short ? 20 : 30, Math.min(26, w / 15), "#fde68a", "center", 800); U.text(ctx, `🎖️ ${save.medals} medals. Earn more by surviving waves and felling bosses`, w / 2, short ? 43 : 58, Math.min(13, w / 32), "#eef6f0", "center", 600);
        const ty = short ? 58 : 78; tabs(["Upgrades", "Farmhands", "Milestones"], ty); let items;
        const pay = (c, f) => { if (save.medals < c) { snd("empty"); return; } save.medals -= c; f(); store(); GG.sfx("coin"); };
        if (tab === 0) items = Object.keys(HOME).map(k => { const u = HOME[k], lv = home(k), c = u.base * (lv + 1); return { t: u.name, d: `${u.desc} (${lv}/${u.max})`, icon: { hp: "🍳", dmg: "🎯", scrap: "🐷", nade: "🧰", deal: "🃏", life: "🌅" }[k], cost: lv >= u.max ? null : c, tag: "MAX", fn: () => { if (lv < u.max) pay(c, () => { save.home[k] = lv + 1; }); } }; });
        else if (tab === 1) items = Object.keys(FOLK).map(k => { const F = FOLK[k], own = save.folk[k]; return { t: `${F.name}, ${F.role.toLowerCase()}`, d: F.desc, who: k, cost: own ? null : F.cost, tag: save.who === k ? "PICKED" : "", fn: () => { if (own) { save.who = k; store(); GG.sfx("click"); } else pay(F.cost, () => { save.folk[k] = 1; save.who = k; }); } }; });
        else items = PERKS.map((pk, i) => ({ t: pk.name, d: `${pk.desc}. Survive wave ${pk.wave}`, icon: perk(i) ? "✅" : "🔒", cost: null, tag: perk(i) ? "ON" : "", dis: !perk(i), fn() {} }));
        const cols = grid(items, ty + 44, 74, (it, x, y, cw, ch) => { button(x, y, cw, ch, it.t, it.fn, { sub: it.d, cost: it.cost, unit: "medals", afford: save.medals >= (it.cost || 0), icon: it.who ? " " : it.icon, tag: it.tag, dis: it.dis, line: it.tag === "PICKED" ? "#4ade80" : null }); if (it.who) drawFarmer(ctx, { x: x + 22, y: y + ch / 2, aim: -Math.PI / 2, moving: false, kick: 0, inv: 0, roll: 0 }, t, "pistol", it.who, 0.8); });
        button(w / 2 - 100, h - 58, 200, 44, "Back", () => go("menu")); nav(cols); if (pressed("escape", "enter")) { api.taps.clear(); go("menu"); }
      }
      function drawPause() {
        const w = W(), h = H(), y = h * 0.34; shade(0.76); U.text(ctx, "PAUSED", w / 2, y - 44, 38, "#eef6f0", "center", 800);
        button(w / 2 - 130, y, 260, 46, "Resume", () => go("run"), { bg: "rgba(22,101,52,.95)" });
        button(w / 2 - 130, y + 54, 260, 46, "Quit to menu", () => { R = null; go("menu"); }); button(w / 2 - 130, y + 108, 260, 46, "End this run", () => gameOver());
        U.text(ctx, save.run ? `Quitting keeps your last shop visit (after wave ${save.run.wave})` : "Your run is saved at the first shop, after wave 1", w / 2, y + 176, 12.5, "#a4b5aa", "center", 500);
        const own = Object.keys(R.cards).filter(k => R.cards[k]), s = Math.min(40, (w - 20) / Math.max(1, own.length)); own.forEach((k, i) => GG.emoji(ctx, CARDS[k].i, w / 2 - own.length * s / 2 + s / 2 + i * s, y + 208, 22));
        nav(1); if (state === "pause" && pressed("escape", "p", "enter") && !locked()) { api.taps.clear(); go("run"); }
      }
      function drawDawn(t) {
        const w = W(), h = H(), a = Math.min(1, stT); ctx.globalAlpha = a; ctx.fillStyle = "rgba(30,14,10,.45)"; ctx.fillRect(0, 0, w, h);
        GG.light(ctx, w / 2, 0, Math.max(w, h) * 0.7, "rgb(255,190,90)", 0.5); U.text(ctx, "SUNRISE", w / 2, h * 0.24, Math.min(64, w / 7), "#ffedc2", "center", 900); U.text(ctx, "You held the farm through the whole night.", w / 2, h * 0.24 + 48, Math.min(17, w / 25), "#fff", "center", 600); U.text(ctx, "+30 medals", w / 2, h * 0.24 + 76, 16, "#fde047", "center", 800);
        button(w / 2 - 140, h * 0.56, 280, 50, "Finish the run", () => gameOver(true), { bg: "rgba(180,83,9,.95)", size: 17 }); button(w / 2 - 140, h * 0.56 + 60, 280, 46, "Stay for another night", toCards, { size: 15 }); U.text(ctx, "Husks keep getting stronger. You keep your gear and your medals.", w / 2, h * 0.56 + 124, 12, "#ffe7cf", "center", 500); ctx.globalAlpha = 1; nav(1);
      }
      function drawOver(t) {
        const w = W(), h = H(), short = h < 470; ctx.fillStyle = R.won ? `rgba(40,20,10,${Math.min(0.62, stT)})` : `rgba(26,5,6,${Math.min(0.84, stT)})`; ctx.fillRect(0, 0, w, h); let y = short ? 34 : h * 0.17;
        U.text(ctx, R.won ? "THE FARM STANDS" : "THE FARM HAS FALLEN", w / 2, y, Math.min(40, w / 13.5), R.won ? "#fde68a" : "#f87171", "center", 900); y += short ? 28 : 40; if (!R.won) U.text(ctx, `Brought down by ${R.lastHurt || "your own hand"}`, w / 2, y, 14, "#d5c5c5", "center", 600); y += short ? 26 : 38;
        const st = [["Waves", R.cleared], ["Husks", R.kills], ["Best streak", R.best], ["Score", R.score.toLocaleString()]], cw = Math.min(120, (w - 24) / 4); st.forEach(([k, v], i) => { const x = w / 2 + (i - 1.5) * cw, on = U.clamp(stT * 3 - i, 0, 1); ctx.globalAlpha = on; U.text(ctx, String(v), x, y, 24, "#fff", "center", 800); U.text(ctx, k, x, y + 22, 12, "#a4b5aa", "center", 600); }); ctx.globalAlpha = 1; y += short ? 48 : 62;
        U.text(ctx, `🎖️ +${R.medals} medals`, w / 2, y, 19, "#fde047", "center", 800); y += 26; if (R.record && save.runs > 1) { U.text(ctx, "New best score!", w / 2, y, 14, "#4ade80", "center", 800); y += 20; } if (R.newPerk) { U.text(ctx, `Milestone: ${R.newPerk.name}. ${R.newPerk.desc}`, w / 2, y, Math.min(14, w / 30), "#4ade80", "center", 700); y += 20; }
        if (stT > 1) { y = Math.max(y + 6, short ? h - 158 : h * 0.6); const bh = short ? 40 : 48; button(w / 2 - 130, y, 260, bh, "Try again", () => { newRun(); startWave(); }, { bg: "rgba(153,27,27,.95)", size: 17 }); button(w / 2 - 130, y + bh + 8, 260, bh, "Homestead: spend medals", () => { R = null; tab = 0; go("home"); }, { line: "rgba(253,230,138,.45)" }); button(w / 2 - 130, y + (bh + 8) * 2, 260, bh, "Menu", () => { R = null; go("menu"); }); nav(1); }
      }

      // test hook (used by the Playwright checks)
      GG._da = { get R() { return R; }, get state() { return state; }, get save() { return save; }, get ui() { return ui; }, set bot(f) { bot = f; }, go, newRun, startWave, resume, spawnZ, takeCard, toCards, waveDone, gameOver, buy, shopItems, step(dt, t) { stT += dt; update(dt, t); }, set tab(v) { tab = v; }, WEAPONS, ZT, CARDS, cam, night };
      api.loop((dt0, t) => {
        now = t; ui = []; stT += dt0; slowT -= dt0; const dt = slowT > 0 ? dt0 * 0.35 : dt0;
        if (state === "run") { update(dt, t); if (R && R.banner) R.banner.t -= dt0; } else if (state === "dying" && stT > 1.3) gameOver(false);
        moveCam(dt0); const live = state === "run" || state === "over" || state === "dawn" || state === "dying";
        fx.begin(ctx, dt0); drawWorld(t);
        drawLights(t); if (R) { drawAir(t); ctx.save(); ctx.translate(-cam.x, -cam.y); fx.draw(ctx, live ? dt : 0); ctx.restore(); }
        fx.end(ctx, W(), H(), dt0); drawWeather(t);
        if (state === "run") drawHUD(t); else if (state === "cards") drawCards(); else if (state === "shop") drawShop(t, dt0); else if (state === "menu") drawMenu(t); else if (state === "home") drawHome(t); else if (state === "pause") drawPause(); else if (state === "dawn") drawDawn(t); else if (state === "over") drawOver(t);
        else if (state === "dying") { ctx.fillStyle = `rgba(60,4,4,${Math.min(0.55, stT * 0.5)})`; ctx.fillRect(0, 0, W(), H()); }
      });

      return {
        destroy() { offPtr(); canvas.removeEventListener("contextmenu", noMenu); canvas.removeEventListener("wheel", wheel); document.removeEventListener("visibilitychange", onVis); },
        resize() {}
      };
    }
  });
})();
