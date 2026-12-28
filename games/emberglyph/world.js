// The map. Both the server and every browser build it from the same seed,
// so it never has to be sent over the network.

export const HALF = 120;                 // the world is a square from -HALF to HALF, in metres
export const GATES = [[4, 32], [-14, 50], [-24, 74], [-10, 98], [14, 106], [32, 92], [20, 73], [33, 54], [19, 38]].map(([x, z]) => ({ x, z })); // Juno's race course
export const BRIDGE_Z = 4;
export const RIVER_W = 3.4;              // half width of the water
export const SPAWN = { x: 0, z: 5 };

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash2 = (x, y) => rng((Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663)) + 977)();

function vnoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export const noise = (x, y) => vnoise(x, y) * 0.65 + vnoise(x * 2.3 + 9, y * 2.3 - 4) * 0.35;

export const riverX = z => 46 + 9 * Math.sin(z * 0.045) + 3 * Math.sin(z * 0.13 + 1);
export const riverDist = (x, z) => Math.abs(x - riverX(z));

const PATHS = [
  [[0, 0], [14, 3], [28, 4], [62, 4], [84, -10], [92, -30]],
  [[0, 0], [-4, -20], [3, -42], [-3, -66], [0, -92]],
  [[0, 0], [-20, 4], [-44, -3], [-72, 8], [-96, 2]],
  [[0, 0], [3, 20], [-5, 44], [4, 74], [0, 98]],
];
function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t);
}
export function pathDist(x, z) {
  let m = 99;
  for (const p of PATHS) for (let i = 1; i < p.length; i++) m = Math.min(m, segDist(x, z, p[i - 1], p[i]));
  return Math.min(m + (noise(x * 0.6, z * 0.6) - 0.5) * 1.2, Math.max(0, Math.hypot(x, z) - 7) + 0.4);
}

export const REGIONS = {
  village: { name: 'Lanternrest', sub: 'A small village' },
  meadow: { name: 'Bell Meadow', sub: 'Inkblots, level 1 to 3' },
  briar: { name: 'Rosebriar', sub: 'Bristlewolves, level 3 to 5' },
  wood: { name: 'Hollow Wood', sub: 'Lost wisps, level 5 to 7' },
  cairn: { name: 'Cairnfield', sub: 'Cairn guards, level 7 to 10' },
  foyer: { name: 'The Drowned Library', sub: 'Under the old well' },
  library: { name: 'The Long Stacks', sub: 'Moths, quills and tomes, level 12 to 16' },
  unwritten: { name: 'The Blank Room', sub: 'The Unwriter, level 18' },
  throne: { name: "The King's Ring", sub: 'Old Antler, level 12' },
};
// ---- the Drowned Library: a second place, far to the east of the map, reached by climbing down the well ----
export const LIB_X = 150; // anything past here is the library
export const ROOMS = [ // x from, x to, z from, z to
  [211, 229, 40, 55], [217.5, 222.5, 26, 42], [202, 238, 4, 28], [189, 204, 13, 19], [170, 191, 1, 31], [236, 251, 13, 19], [249, 270, 1, 31],
  [217.5, 222.5, -9, 6], [196, 244, -25, -7], [217.5, 222.5, -35, -23], [203, 237, -64, -33],
];
export const inRoom = (x, z, pad = 0) => ROOMS.some(r => x >= r[0] + pad && x <= r[1] - pad && z >= r[2] + pad && z <= r[3] - pad);
function clampLib(x, z, rad) {
  if (inRoom(x, z, rad)) return [x, z];
  let best = null, bd = 1e9;
  for (const r of ROOMS) { const a = Math.max(r[0] + rad, Math.min(r[1] - rad, x)), b = Math.max(r[2] + rad, Math.min(r[3] - rad, z)), d = (a - x) ** 2 + (b - z) ** 2; if (d < bd) { bd = d; best = [a, b]; } }
  return best;
}
export const flooded = (x, z) => z > -30 && z < 39 && noise(x * 0.13 + 31, z * 0.13 + 8) > 0.6;
export const LIB_SPAWN = { x: 220, z: 49 };
export const PORTALS = [
  { x: -3.4, z: 1.2, to: LIB_SPAWN, label: 'Climb down the well', need: true },
  { x: 220, z: 53.4, to: { x: -3.2, z: 4 }, label: 'Climb up to Lanternrest' },
];

export function regionAt(x, z) {
  if (x > LIB_X) return z > 34 ? 'foyer' : z < -32 ? 'unwritten' : 'library';
  if (Math.hypot(x, z) < 25) return 'village';
  if (Math.hypot(x, z + 98) < 15) return 'throne';
  if (x > riverX(z)) return 'wood';
  if (z < -36) return 'cairn';
  if (x < -30) return 'briar';
  return 'meadow';
}

function build() {
  const r = rng(4177);
  const props = [];
  const add = (t, x, z, o = {}) => { const p = { t, x, z, r: 0, rot: 0, s: 1, v: r(), ...o }; props.push(p); return p; };

  // Lanternrest: houses with tiled roofs around the square.
  const H = [
    [-11, -8, 0.0, 0], [-1, -13.5, 0, 1], [11, -9.5, 0, 2], [-16, 9, 1, 3], [14, 11.5, 0, 0], [-7.5, 15.5, 0, 2], [18.5, -1.5, 1, 1],
  ];
  for (const [x, z, turn, c] of H) add('house', x, z, { hx: turn ? 2.3 : 3, hz: turn ? 3 : 2.3, turn, c });
  add('well', -3.4, 1.2, { r: 1.1 });
  add('stall', 7, -3.2, { hx: 1.5, hz: 0.8 });
  for (const [x, z] of [[3, 3.2], [-6.5, -3], [8.6, 5.6], [-10, 5], [-0.5, -8], [4, 14], [20, 5.6], [-22, 2.4], [40, 6.8], [40, 1], [-3.2, -30], [6, 34]])
    add('lamp', x, z, { r: 0.25 });
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2, x = Math.cos(a) * 24, z = Math.sin(a) * 24;
    if (pathDist(x, z) > 2.6) add('fence', x, z, { rot: -a + Math.PI / 2, r: 0.7 });
  }
  add('fire', 5.4, 8.2, { r: 0.7 });
  add('fire', 84, -14, { r: 0.7 });
  add('fire', -70, 12, { r: 0.7 });
  // The King's Ring.
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.22;
    if (Math.abs(a - Math.PI / 2) < 0.3) continue;
    add('stone', Math.cos(a) * 13, -98 + Math.sin(a) * 13, { r: 0.8, s: 1.5 + r() * 0.5, rot: a });
  }
  const free = (x, z, d) => props.every(p => Math.hypot(p.x - x, p.z - z) > d + (p.hx ? 4 : p.r));
  let tries = 9000;
  while (tries--) {
    const x = (r() * 2 - 1) * (HALF - 2), z = (r() * 2 - 1) * (HALF - 2), g = regionAt(x, z);
    if (g === 'throne' || pathDist(x, z) < 2.4 || riverDist(x, z) < RIVER_W + 1) continue;
    const edge = Math.max(Math.abs(x), Math.abs(z)) > HALF - 9;
    const k = r(), clump = noise(x * 0.09, z * 0.09);
    if (g === 'village') { if (k < 0.02 && free(x, z, 3)) add('tree', x, z, { r: 0.45, s: 0.9 + r() * 0.3 }); continue; }
    if (edge || (g === 'wood' && k < 0.42 && clump > 0.4) || (g !== 'wood' && k < 0.055 && clump > 0.45)) {
      if (free(x, z, edge ? 1.7 : 2.6)) add(g === 'wood' || edge ? 'pine' : 'tree', x, z, { r: 0.5, s: 0.85 + r() * 0.6 });
    } else if (g === 'cairn' && k < 0.12) {
      if (free(x, z, 3)) add(k < 0.05 ? 'stone' : 'rock', x, z, { r: k < 0.05 ? 0.6 : 0.7, s: 0.8 + r() * 0.6, rot: r() * 6 });
    } else if (k > 0.985 && free(x, z, 2)) add('rock', x, z, { r: 0.6, s: 0.6 + r() * 0.6, rot: r() * 6 });
    else if (g === 'briar' && k > 0.8 && clump > 0.42 && free(x, z, 1.6)) add('bush', x, z, { s: 0.8 + r() * 0.8 });
    else if (g === 'meadow' && k > 0.965 && free(x, z, 1.6)) add('bush', x, z, { s: 0.7 + r() * 0.5 });
  }

  for (const { x, z } of [...GATES, { x: 46.2, z: 9.5 }, { x: -71.5, z: 9.6 }, { x: 9, z: 27.5 }]) for (let i = props.length; i--;) if (['tree', 'pine', 'rock', 'bush'].includes(props[i].t) && Math.hypot(props[i].x - x, props[i].z - z) < 3.4) props.splice(i, 1);

  // The roll stone. Placed without the shared dice so the rest of the map stays as it was.
  props.push({ t: 'roll', x: -1.2, z: -4.2, r: 0.7, rot: 0, s: 1, v: 0 });

  // Monster camps.
  const spawns = [];
  const camp = (kind, region, n, lo, hi) => {
    let guard = 4000;
    while (n && guard--) {
      const x = (r() * 2 - 1) * (HALF - 14), z = (r() * 2 - 1) * (HALF - 14);
      if (regionAt(x, z) !== region || Math.hypot(x, z) < 31 || riverDist(x, z) < 6 || !free(x, z, 1.2)) continue;
      const far = Math.min(1, (Math.hypot(x, z) - 30) / 70);
      spawns.push({ kind, x, z, lvl: lo + Math.round(far * (hi - lo)) }); n--;
    }
  };
  camp('blot', 'meadow', 34, 1, 3);
  camp('wolf', 'briar', 30, 3, 5);
  camp('wisp', 'wood', 26, 5, 7);
  camp('guard', 'cairn', 26, 7, 10);
  for (const q of [[-71, 10], [46, 9], [9, 27]]) for (const s of spawns) { const d = Math.hypot(s.x - q[0], s.z - q[1]); if (d < 15) { s.x = q[0] + (s.x - q[0]) / (d || 1) * 15; s.z = q[1] + (s.z - q[1]) / (d || 1) * 15; } }
  spawns.push({ kind: 'boss', x: 0, z: -100, lvl: 12 });

  const petals = [];
  let guard = 4000;
  while (petals.length < 26 && guard--) {
    const x = -34 - r() * 74, z = -30 + r() * 80;
    if (regionAt(x, z) === 'briar' && free(x, z, 1)) petals.push({ x, z });
  }
  // Library furniture. Shelves line the far walls; low stone edges mark the near ones.
  for (const [i, m] of ROOMS.entries()) {
    const edge = (x, z, side) => { if (!inRoom(x, z, -0.05)) add('wall', x, z, { side, room: i }); };
    for (let x = m[0] + 1; x < m[1]; x += 2) { edge(x, m[2] - 0.45, 'n'); edge(x, m[3] + 0.3, 's'); }
    for (let z = m[2] + 1; z < m[3]; z += 2) { edge(m[0] - 0.3, z, 'w'); edge(m[1] + 0.3, z, 'e'); }
  }
  for (const [x, z] of [[207, 11], [207, 21], [233, 11], [233, 21], [213, 16], [227, 16]]) add('desk', x, z, { hx: 1.5, hz: 0.7 });
  for (const x0 of [175, 254]) for (const dx of [0, 5.5, 11]) for (const z of [7, 13, 19.5, 25.5]) if (Math.abs(z - 16) > 3 || dx === 5.5) add('stack', x0 + dx, z, { hx: 1.7, hz: 0.45 });
  for (const x of [201, 210, 230, 239]) add('column', x, -16, { r: 0.8 });
  for (const [x, z] of [[208, -40], [232, -40], [208, -57], [232, -57]]) add('column', x, z, { r: 0.8 });
  for (const [x, z] of [[213, 43], [227, 43], [216, 30], [224, 34], [204, 7], [236, 7], [204, 26], [236, 26], [220, 12], [172, 4], [189, 28], [172, 28], [189, 4], [180.5, 16], [196, 14], [244, 18], [251, 4], [268, 28], [251, 28], [268, 4], [259.5, 16], [216.4, -1], [198, -9], [242, -9], [198, -23], [242, -23], [220, -18], [216.4, -29], [206, -36], [234, -36], [206, -61], [234, -61]])
    if (inRoom(x, z, 0.2)) add('candle', x, z, { r: 0.25 });
  const libCamp = (kind, room, n, lo, hi) => { let g = 900; while (n && g--) { const m = ROOMS[room], x = m[0] + 1.5 + r() * (m[1] - m[0] - 3), z = m[2] + 1.5 + r() * (m[3] - m[2] - 3);
    if (props.some(p => Math.abs(p.x - x) < (p.hx || p.r) + 1 && Math.abs(p.z - z) < (p.hz || p.r) + 1) || spawns.some(s => Math.hypot(s.x - x, s.z - z) < 2.6)) continue; spawns.push({ kind, x, z, lvl: lo + Math.floor(r() * (hi - lo + 1)) }); n--; } };
  libCamp('moth', 2, 9, 12, 13); libCamp('moth', 4, 4, 13, 14); libCamp('quill', 4, 6, 13, 14); libCamp('moth', 6, 4, 13, 14); libCamp('quill', 6, 6, 13, 15); libCamp('tome', 8, 10, 14, 16); libCamp('quill', 8, 4, 14, 16);
  spawns.push({ kind: 'scribe', x: 220, z: -50, lvl: 18 });
  const letters = []; guard = 900;
  while (letters.length < 16 && guard--) { const m = ROOMS[[2, 4, 6, 8][letters.length % 4]], x = m[0] + 1 + r() * (m[1] - m[0] - 2), z = m[2] + 1 + r() * (m[3] - m[2] - 2); if (!props.some(p => Math.abs(p.x - x) < (p.hx || p.r) + 0.7 && Math.abs(p.z - z) < (p.hz || p.r) + 0.7)) letters.push({ x, z }); }
  return { props, spawns, petals, letters };
}
export const MAP = build();

// ---- places for the story and the quieter things to do ----
export const LANTERNS = [{ x: 9.7, z: -2.6 }, { x: -5.6, z: 2.4 }, { x: 22, z: 1.1 }, { x: -21.6, z: -1.6 }]; // smith, well, east gate, west gate
export const PAGE_AT = [null, null, null, [92, 44], [-46, -84], [208.5, 25.5], [-15.5, -10.8], [30, 104], [-102, -30], [68, -62], [7, -106], [171.6, 29.6]].map(p => p && { x: p[0], z: p[1] });
export const CALL = { x: 220, z: -28 };  // where you can say his name
export const STONE = { x: -1.2, z: -4.2 }; // the roll stone
export const canFish = (x, z) => x > LIB_X ? flooded(x, z) : riverDist(x, z) < RIVER_W + 1.6 && Math.abs(z - BRIDGE_Z) > 3.4;

export const NPCS = [
  { id: 'n1', key: 'elder', name: 'Maren', role: 'Elder', x: 1.6, z: -2.6, dir: 0 },
  { id: 'n2', key: 'smith', name: 'Tobb', role: 'Smith', x: 7, z: -4.6, dir: 0 },
  { id: 'n3', key: 'librarian', name: 'Ode', role: 'Librarian', x: 216.5, z: 45, dir: 0 },
  { id: 'n4', key: 'lamplighter', name: 'Wick', role: 'Lamplighter', x: 1.5, z: 12.5, dir: 0 },
  { id: 'n5', key: 'fisher', name: 'Pell', role: 'Fisher', x: 46.2, z: 9.5, dir: 1.4 },
  { id: 'n6', key: 'hermit', name: 'Hesper', role: 'Hermit', x: -71.5, z: 9.6, dir: 0 },
  { id: 'n7', key: 'rider', name: 'Juno', role: 'Rider', x: 9, z: 27.5, dir: 0.3 },
];
// Halden stands in a different place for each player, depending on their story.
export const HALDEN = { id: 'n8', key: 'halden', name: 'Halden', role: 'Scribe', dir: 0 };

const CELL = 8, grid = new Map();
const gk = (x, z) => Math.floor(x / CELL) * 1000 + Math.floor(z / CELL);
for (const p of MAP.props) {
  if (!p.r && !p.hx) continue;
  const e = Math.max(p.r, p.hx || 0, p.hz || 0) + 0.6, seen = new Set();
  for (const x of [p.x - e, p.x, p.x + e]) for (const z of [p.z - e, p.z, p.z + e]) seen.add(gk(x, z));
  for (const k of seen) { if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
}

function shove(x, z, rad) {
  for (const p of grid.get(gk(x, z)) || []) {
    const dx = x - p.x, dz = z - p.z;
    if (p.hx) {
      const ox = p.hx + rad - Math.abs(dx), oz = p.hz + rad - Math.abs(dz);
      if (ox > 0 && oz > 0) { if (ox < oz) x += dx < 0 ? -ox : ox; else z += dz < 0 ? -oz : oz; }
    } else {
      const l = Math.hypot(dx, dz) || 0.01, o = p.r + rad - l;
      if (o > 0) { x += (dx / l) * o; z += (dz / l) * o; }
    }
  }
  return [x, z];
}

// Pushes a point of radius `rad` out of anything solid. Returns [x, z].
export function resolve(x, z, rad = 0.35) {
  if (x > LIB_X) {
    for (let k = 0; k < 2; k++) { [x, z] = clampLib(x, z, rad); [x, z] = shove(x, z, rad); }
    return clampLib(x, z, rad);
  }
  const lim = HALF - 3;
  x = Math.max(-lim, Math.min(lim, x)); z = Math.max(-lim, Math.min(lim, z));
  for (let pass = 0; pass < 2; pass++) {
    const d = x - riverX(z), w = RIVER_W + rad * 0.5;
    if (Math.abs(d) < w) {
      const dz = z - BRIDGE_Z;
      if (Math.abs(dz) < 2.6) z = BRIDGE_Z + Math.max(-1.7, Math.min(1.7, dz));
      else x = riverX(z) + (d < 0 ? -w : w);
    }
    [x, z] = shove(x, z, rad);
  }
  return [x, z];
}
