// Every person, animal, monster and building, put together from simple shapes.
import { BLOB, RING, G } from './render.js';
import { rng } from './world.js';

export const LOOKS = [[1, .48, .16], [.36, .4, 1], [.85, .22, .42], [.2, .75, .6], [.92, .78, .3], [.62, .35, .9]];
const WHITE = [.95, .95, 1], STEEL = [.75, .8, .95], SKIN = [.95, .82, .74], DARK = [.2, .2, .28], WOOD = [.5, .36, .27];

// Matrices are 3 columns and a position. Models face +z.
export const at = (x, y, z, a = 0) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c, x, y, z]; };
export function on(m, x, y, z, rx = 0, ry = 0, rz = 0) {
  const p = [m[9] + m[0] * x + m[3] * y + m[6] * z, m[10] + m[1] * x + m[4] * y + m[7] * z, m[11] + m[2] * x + m[5] * y + m[8] * z];
  let a = m.slice(0, 3), b = m.slice(3, 6), c = m.slice(6, 9);
  const turn = (u, v, t) => { const k = Math.cos(t), s = Math.sin(t); return [u.map((q, i) => q * k + v[i] * s), v.map((q, i) => q * k - u[i] * s)]; };
  if (ry) [c, a] = turn(c, a, ry); if (rx) [b, c] = turn(b, c, rx); if (rz) [a, b] = turn(a, b, rz);
  return [...a, ...b, ...c, ...p];
}
const pt = (m, x, y, z) => [m[9] + m[0] * x + m[3] * y + m[6] * z, m[10] + m[1] * x + m[4] * y + m[7] * z, m[11] + m[2] * x + m[5] * y + m[8] * z];
const shadow = (R, x, z, s) => R.sprite(x, .01, z, s, BLOB, [0, 0, 0], .85, 0);

// A limb hangs from its joint at the top.
const limb = (R, m, x, y, z, swing, len, w, c, tilt = 0) => { const j = on(m, x, y, z, swing, 0, tilt); R.solid('tube', on(j, 0, -len / 2, 0), w, len, w, c); return on(j, 0, -len, 0); };

export function person(R, e, t, { cloak, coat = STEEL, scale = 1, hat, weapon = 1, stone, crown, lantern } = {}) {
  const { x, z, dir, walk = 0, moving = 0, swing = 0, ride = 0 } = e, s = Math.sin(walk) * moving, up = ride ? .82 : Math.abs(Math.cos(walk)) * .05 * moving;
  const k = scale, m = on(at(x, up * k, z, dir), 0, 0, 0, moving * (ride ? .05 : .1)).map((v, i) => i < 9 ? v * k : v);
  if (!ride) shadow(R, x, z, 1.5 * k);
  const body = stone ? [.55, .6, .68] : coat, pat = stone ? 4 : 0, leg = stone ? body : DARK;
  if (ride) { limb(R, m, -.24, .95, .05, -.5, .8, .17, leg, -.35); limb(R, m, .24, .95, .05, -.5, .8, .17, leg, .35); }
  else for (const q of [-1, 1]) { const f = limb(R, m, q * .13, .82, 0, s * .75 * q, .78, .18, leg); R.solid('box', on(f, 0, .03, .06), .17, .1, .3, stone ? body : [.45, .36, .32]); }
  R.solid('tube', on(m, 0, 1.12, 0), .44, .66, .32, body, 0, pat); R.solid('ball', on(m, 0, 1.4, 0), .58, .3, .38, body, 0, pat);
  R.solid('box', on(m, 0, .86, 0), .43, .1, .33, stone ? [.4, .45, .52] : [.6, .4, .22]);
  const head = on(m, 0, 1.72, .02, moving * .05); R.solid('ball', head, .36, .42, .38, stone ? body : SKIN, 0, pat);
  if (stone) { R.solid('box', on(head, 0, .02, .18), .24, .06, .06, [.5, .9, 1], 1); R.solid('box', on(head, 0, .22, 0), .5, .12, .46, [.4, .45, .5], 0, 4); }
  else if (hat === 'hood') R.solid('cone', on(head, 0, .16, -.07, -.25), .5, .5, .52, cloak);
  else if (hat === 'brim') { R.solid('tube', on(head, 0, .15, 0), .78, .05, .74, [.55, .42, .3]); R.solid('cone', on(head, 0, .3, 0), .4, .34, .4, [.55, .42, .3]); }
  else { R.solid('ball', on(head, 0, .08, -.05), .42, .38, .42, WHITE); }
  if (crown) for (const q of [-1, 1]) { const a = on(head, q * .13, .2, 0, 0, 0, -q * .5); R.solid('tube', on(a, 0, .18, 0), .05, .4, .05, [1, .85, .5], .5); R.solid('tube', on(a, q * .06, .26, 0, 0, 0, -q * .8), .04, .22, .04, [1, .85, .5], .5); }
  if (cloak) {
    const c = on(m, 0, 1.42, -.14, .16 + moving * .35 + Math.sin(t * 3 + x) * .04); R.solid('box', on(c, 0, -.42, -.06), .56, .9, .07, cloak);
    for (let i = 0; i < 9; i++) { const p = pt(c, -.26 + i * .065, -.84, -.06), q = pt(c, -.28 + i * .07, -1.0 - (i * 7 % 3) * .05, -.1); R.stroke(...p, q[0] - p[0], q[1] - p[1], q[2] - p[2], 1.3, cloak, .9); }
  }
  // Arms: the sword arm swings in an arc while attacking.
  const a = swing > 0 ? -2.6 + (1 - swing) * 3.1 : -.25 + s * .6, h = limb(R, m, .32, 1.42, 0, a, .62, .15, body, .12);
  const l = limb(R, m, -.32, 1.42, 0, lantern ? -1 : ride ? -.8 : -s * .6, .62, .15, body, -.12);
  if (weapon) { const b = on(h, 0, 0, 0, swing > 0 ? -.2 : .75), L = .85 + Math.min(10, weapon) * .05, glow = weapon > 6 ? .7 : weapon > 3 ? .35 : .1;
    R.solid('box', on(b, 0, 0, .06), .26, .06, .07, [.8, .6, .3]); R.solid('box', on(b, 0, 0, .1 + L / 2), .1, .05, L, weapon > 6 ? [1, .7, .4] : weapon > 3 ? [.7, .9, 1] : WHITE, glow); }
  if (lantern) { R.solid('box', on(l, 0, -.1, 0), .2, .28, .2, [1, .75, .35], 1); }
  return m;
}

function fur(R, m, n, seed, from, dirf, c, w = 1.2) { // loose strokes of hair along a line
  const r = rng(seed);
  for (let i = 0; i < n; i++) { const k = i / n, p = pt(m, ...from(k, r)), d = dirf(k, r), q = [m[0] * d[0] + m[3] * d[1] + m[6] * d[2], m[1] * d[0] + m[4] * d[1] + m[7] * d[2], m[2] * d[0] + m[5] * d[1] + m[8] * d[2]], v = .5 + r() * .6; R.stroke(...p, ...q, w, [c[0] * v, c[1] * v, c[2] * v], .95); }
}

export function beast(R, e, t, { c = [.5, .5, .58], hair = WHITE, k = 1, cloth, antlers, wolf, eyes } = {}) {
  const { x, z, dir, walk = 0, moving = 0, swing = 0 } = e, bob = Math.abs(Math.sin(walk)) * .07 * moving, lunge = swing > 0 ? Math.sin(swing * 3.14) * .35 : 0;
  const o = at(x + Math.sin(dir) * lunge, bob * k, z + Math.cos(dir) * lunge, dir).map((v, i) => i < 9 ? v * k : v);
  shadow(R, x, z, 2.7 * k);
  const H = 1.12; // back height
  R.solid('ball', on(o, 0, H, 0), .66, .74, 1.65, c); R.solid('ball', on(o, 0, H + .06, .52), .62, .72, .7, c); R.solid('ball', on(o, 0, H + .04, -.55), .68, .74, .72, c);
  [[-.2, .58, 0], [.2, .58, 3.14], [-.2, -.6, 3.6], [.2, -.6, .5]].forEach(([lx, lz, ph]) => { const s = Math.sin(walk + ph) * .6 * moving, j = on(o, lx, H - .15, lz, s); R.solid('tube', on(j, 0, -.24, 0), .22, .5, .24, c); const n = on(j, 0, -.46, 0, Math.max(0, Math.cos(walk + ph)) * .8 * moving); R.solid('tube', on(n, 0, -.24, 0), .13, .5, .13, c); R.solid('box', on(n, 0, -.47, .03), .15, .1, .18, DARK); });
  const nod = Math.sin(walk * 2) * .05 * moving, neck = on(o, 0, H + .18, .72, (wolf ? 1.1 : .62) + nod); R.solid('tube', on(neck, 0, .3, 0), .32, .8, .42, c);
  const hd = on(neck, 0, wolf ? .62 : .7, .06, wolf ? .1 : 1.0); R.solid('ball', hd, .32, .36, .38, c); R.solid('box', on(hd, 0, wolf ? .22 : .1, wolf ? .12 : .3, wolf ? -.6 : 0), .2, wolf ? .34 : .22, wolf ? .2 : .46, c);
  for (const q of [-1, 1]) { R.solid('cone', on(hd, q * .11, .2, -.1, -.2), .1, .24, .1, c); if (eyes) R.solid('ball', on(hd, q * .13, .1, .14), .09, .09, .09, eyes, 1); }
  if (cloth) { R.solid('ball', on(o, 0, H + .1, -.02), .74, .72, .78, cloth); }
  if (antlers) for (const q of [-1, 1]) { let a = on(hd, q * .1, .2, -.1, -.3, 0, -q * .75); for (let i = 0; i < 4; i++) { R.solid('tube', on(a, 0, .22, 0), .08, .5, .08, antlers, .55); R.solid('tube', on(a, 0, .3, .1, .9), .06, .4, .06, antlers, .55); a = on(a, 0, .42, 0, 0, 0, q * .33); } }
  if (wolf) fur(R, o, 90, 3, (i, r) => [(r() - .5) * .5, H + .1 + r() * .25, .9 - i * 1.7], (i, r) => [(r() - .5) * .2, .18 + r() * .2, -.28], hair);
  else fur(R, neck, 170, 5, (i, r) => [(r() - .5) * .16, .92 - i * 1.0, -.16 - r() * .1], (i, r) => [(r() < .5 ? -1 : 1) * (.08 + r() * .3), -.12 - r() * .4, -.1 - r() * .16], hair, .8);
  const wag = Math.sin(t * 2.2 + x) * .12; fur(R, o, wolf ? 40 : 150, 9, (i, r) => [(r() - .5) * .12 + wag * i * i, H + .24 - i * i * (wolf ? .3 : .85), -.8 - Math.sqrt(i) * .5], (i, r) => [(r() - .5) * .3 + wag * .5, -.1 - r() * .34, -.12 - r() * .16], hair, .8);
  return o;
}

export function mob(R, e, t) {
  if (e.k === 'blot') { const s = 1 + Math.sin(t * 4 + e.x) * .06, h = Math.abs(Math.sin(e.walk || 0)) * .35 * (e.moving || 0) + (e.swing > 0 ? Math.sin(e.swing * 3.1) * .5 : 0), k = .85 + e.l * .08;
    shadow(R, e.x, e.z, 1.7 * k); const m = at(e.x, h, e.z, e.dir); R.solid('ball', on(m, 0, .42 * k, 0), 1.05 * k / s, .85 * k * s, 1.05 * k / s, [.36, .3, .72]); R.solid('ball', on(m, 0, .82 * k * s, 0), .4 * k, .4 * k, .4 * k, [.5, .42, .95]);
    for (const q of [-1, 1]) R.solid('ball', on(m, q * .2 * k, .55 * k, .42 * k), .17, .22, .14, WHITE, 1); return 1.2 * k; }
  if (e.k === 'spill') { const s = 1 + Math.sin(t * 2.2) * .05, up = e.act === 2 ? .7 : 0, h = Math.abs(Math.sin(e.walk || 0)) * .3 * (e.moving || 0) + up + (e.swing > 0 ? Math.sin(e.swing * 3.1) * .7 : 0), m = at(e.x, h, e.z, e.dir), ink = [.34, .2, .7]; shadow(R, e.x, e.z, 6);
    R.solid('ball', on(m, 0, 1.45, 0), 3.7 / s, 2.9 * s, 3.5 / s, ink); R.solid('ball', on(m, 0, 2.9 * s, 0), 1.7, 1.5, 1.6, [.46, .32, .9]); for (const [a, b, c, k] of [[-1.5, .7, .5, 1.4], [1.5, .75, .4, 1.5], [.3, .6, -1.4, 1.6]]) R.solid('ball', on(m, a, b * s, c), k, k * .9, k, [.28, .16, .6]);
    for (const q of [-1, 1]) { R.solid('ball', on(m, q * .62, 1.95, 1.5), .5, .62, .3, WHITE, 1); R.solid('ball', on(m, q * .58, 1.9, 1.66), .2, .28, .14, [.9, .25, .5], 1); } for (let i = 0; i < 5; i++) R.solid('cone', on(m, -.6 + i * .3, 3.75 * s, 0), .24, .6, .24, [1, .75, .35], .7);
    for (let i = 0; i < 18; i++) { const a = t * .6 + i * .349, q = 2.5 + .3 * Math.sin(t * 1.3 + i * 2); R.sprite(e.x + Math.cos(a) * q, .9 + h + Math.sin(a * 2 + i) * .7, e.z + Math.sin(a) * q, .5, G('SPILLEDINK&?QWERTY'[i]), [.75, .5, 1], .9, 3); } R.light(e.x, 2.5, e.z + 1, 9, [.45, .22, .85]); return 4.4; }
  if (e.k === 'wolf') { beast(R, e, t, { k: .72 + e.l * .025, c: [.42, .4, .46], hair: [.8, .78, .86], wolf: 1, eyes: [1, .35, .2] }); return 1.35; }
  if (e.k === 'wisp') { const y = 1.15 + Math.sin(t * 2 + e.x * 3) * .18; R.solid('ball', at(e.x, y, e.z), .5, .56, .5, [.5, .95, 1], 1); R.sprite(e.x, y, e.z, 3, BLOB, [.12, .4, .55], .8, 3); shadow(R, e.x, e.z, .9);
    for (let i = 0; i < 9; i++) { const a = t * 1.6 + i * .7, q = .5 + .18 * Math.sin(t * 2 + i); R.sprite(e.x + Math.cos(a) * q, y + Math.sin(a * 1.3) * .4, e.z + Math.sin(a) * q, .26, G('*+o.*:'[i % 6]), [.6, .95, 1], .9, 3); }
    R.light(e.x, 1.2, e.z, 4.5, [.15, .5, .65]); return 1.9; }
  if (e.k === 'guard') { person(R, e, t, { stone: 1, scale: 1.25, weapon: 1 }); return 2.6; }
  if (e.k === 'moth') { const y = 1.25 + Math.sin(t * 3 + e.x) * .15 + (e.swing > 0 ? -.4 * Math.sin(e.swing * 3.1) : 0), m = at(e.x, y, e.z, e.dir), f = Math.sin(t * 17 + e.x * 3) * .8; shadow(R, e.x, e.z, 1.2);
    R.solid('ball', on(m, 0, 0, 0), .3, .32, .85, [.85, .75, .6]); R.solid('ball', on(m, 0, .06, .42), .28, .28, .28, [.9, .85, .75]); for (const q of [-1, 1]) { const w = on(m, q * .1, .05, 0, 0, 0, q * f); R.solid('box', on(w, q * .48, 0, .12, 0, q * .3), .9, .04, .62, [.95, .72, .42], .12, 3); R.solid('box', on(w, q * .36, 0, -.36, 0, -q * .3), .6, .04, .46, [.8, .5, .35], .1, 3); R.solid('ball', on(m, q * .1, .1, .54), .1, .1, .1, [1, .6, .2], 1); R.stroke(...pt(m, q * .06, .15, .5), q * .14, .3, .12, 1, WHITE); }
    for (let i = 0; i < 4; i++) { const k = (t * .8 + i / 4) % 1; R.sprite(e.x + Math.sin(i * 9 + t) * .4, y - k * .9, e.z + Math.cos(i * 5) * .3, .2, G('.\'`,'[i]), [1, .85, .55], 1 - k, 3); } return 1.9; }
  if (e.k === 'quill') { const y = .2 + Math.sin(t * 2 + e.x) * .12, m = at(e.x, y, e.z, e.dir); shadow(R, e.x, e.z, 1.2); const lean = on(m, 0, .2, 0, .25 + (e.swing > 0 ? .7 * Math.sin(e.swing * 3.1) : 0), 0, Math.sin(t * 1.7 + e.z) * .15);
    R.solid('cone', on(lean, 0, 0, 0, 3.14), .16, .5, .16, [.2, .2, .35], .1); R.solid('box', on(lean, 0, 1, 0), .06, 1.8, .06, WHITE); for (let i = 0; i < 46; i++) { const k = i / 46, q = i % 2 ? 1 : -1, w = Math.sin(.35 + k * 2.6) * .42, p = pt(lean, 0, .45 + k * 1.35, 0), e2 = pt(lean, q * w, .75 + k * 1.45, -.06); const v = .6 + (i * 7 % 5) * .1; R.stroke(...p, e2[0] - p[0], e2[1] - p[1], e2[2] - p[2], 1.5, [.6 * v, .85 * v, 1.05 * v]); }
    R.sprite(e.x, .05, e.z, .9, BLOB, [.2, .25, .7], .7, 3); return 2.4; }
  if (e.k === 'tome') { const w = e.walk || 0, mv = e.moving || 0, y = .55 + Math.abs(Math.sin(w)) * .12 * mv, m = at(e.x, y, e.z, e.dir), gape = .5 + Math.sin(t * 2.4 + e.x) * .12 + (e.swing > 0 ? .7 * Math.sin(e.swing * 3.1) : 0); shadow(R, e.x, e.z, 2.3);
    for (const q of [-1, 1]) limb(R, m, q * .4, 0, 0, Math.sin(w + (q > 0 ? 3.1 : 0)) * .7 * mv, .5, .2, [.55, .35, .3]);
    R.solid('box', on(m, 0, .1, 0), 1.5, .16, 1.2, [.62, .2, .26]); R.solid('box', on(m, 0, .3, -.02), 1.36, .26, 1.08, [.95, .88, .74], 0, 2); const top = on(m, 0, .45, -.56, -gape); R.solid('box', on(top, 0, .06, .58), 1.5, .14, 1.2, [.7, .24, .3]); R.solid('box', on(top, 0, -.08, .56), 1.34, .16, 1.04, [.95, .88, .74], 0, 2);
    for (const q of [-1, 1]) R.solid('ball', on(top, q * .38, .2, .9), .24, .24, .2, [1, .8, .3], 1); for (let i = 0; i < 9; i++) R.solid('cone', on(m, -.6 + i * .15, .5, .52), .1, .2, .1, WHITE); R.solid('box', on(top, 0, .15, .5), .5, .03, .5, [1, .8, .4], .6); return 2.1; }
  if (e.k === 'scribe') { const y = .25 + Math.sin(t * 1.3) * .15, m = at(e.x, y, e.z, e.dir), up = e.act === 2 ? 1 : 0, ink = [.46, .38, .72]; shadow(R, e.x, e.z, 4);
    R.solid('cone', on(m, 0, 1.7, 0), 2.6, 3.4, 2.3, ink, 0, 2); R.solid('ball', on(m, 0, 2.7, 0), 1.5, 1.2, 1.1, ink); const h = on(m, 0, 3.55, .5, .25); R.solid('ball', h, 1.05, 1.25, .9, [1, .97, .9]); R.solid('ball', on(h, 0, .25, -.35), 1.35, 1.4, 1.1, [.5, .4, .8]); R.solid('cone', on(h, 0, .95, -.75, -.9), .9, 1.3, .9, [.5, .4, .8]); for (const q of [-1, 1]) R.solid('box', on(h, q * .22, .1, .46, 0, 0, q * .25), .26, .12, .12, [.8, .3, 1], 1); for (let i = 0; i < 5; i++) R.stroke(...pt(h, -.25 + i * .12, -.3, .45), 0, -.5 - (i % 2) * .2, .05, 1.6, [.95, .9, .85]);
    [[-1, 2.9, 0], [1, 2.9, 1], [-1, 2.3, 2], [1, 2.3, 3]].forEach(([q, hy, i]) => { const a = -1.1 - up * 1.3 + Math.sin(t * 1.6 + i * 1.7) * .25 - (e.swing > 0 && i < 2 ? Math.sin(e.swing * 3.1) : 0), n = limb(R, m, q * .7, hy, 0, a, 1.25, .2, [.8, .76, .7], q * .45); R.solid('box', on(n, 0, 0, .35), .07, .07, 1.1, [1, .95, .8], .4); R.stroke(...pt(n, 0, 0, .8), 0, .5, 0, 2.4, [.7, .5, 1]); });
    for (let i = 0; i < 16; i++) { const a = t * .7 + i * .393, q = 1.9 + .3 * Math.sin(t + i * 2); R.sprite(e.x + Math.cos(a) * q, 1.6 + Math.sin(a * 2 + i) * .8, e.z + Math.sin(a) * q, .5, G('unwriteaword?Q8&'[i]), [.75, .5, 1], .9, 3); } R.light(e.x, 2.5, e.z + 1, 9, [.55, .3, .85]); return 5; }
  if (e.k === 'boss') { beast(R, e, t, { k: 1.9, c: [.4, .42, .5], hair: [.9, .92, 1], antlers: [1, .85, .6], eyes: [1, .5, .15] }); R.light(e.x, 3, e.z, 8, [.55, .32, .12]); return 4.6; }
  return 2;
}

const ROOF = [[.78, .34, .24], [.36, .38, .72], [.66, .3, .5], [.3, .5, .5]];
export function prop(R, p, t) {
  const m = at(p.x, 0, p.z, p.rot);
  switch (p.t) {
    case 'house': { const o = at(p.x, 0, p.z, 0), w = p.hx * 2, d = p.hz * 2, warm = .8 + .2 * Math.sin(t * 5 + p.x) * Math.sin(t * 3.1);
      R.solid('box', on(o, 0, 1.1, 0), w - .3, 2.2, d - .3, [.55, .47, .44], 0, 2);
      if (p.turn) R.solid('roof', at(p.x, 3.05, p.z, Math.PI / 2), d + .7, 1.8, w + .8, ROOF[p.c], 0, 1); else R.solid('roof', on(o, 0, 3.05, 0), w + .7, 1.8, d + .8, ROOF[p.c], 0, 1);
      R.solid('box', on(o, 0, .75, p.hz - .12), .85, 1.5, .12, [.35, .22, .16]); for (const q of [-1, 1]) R.solid('box', on(o, q * p.hx * .58, 1.2, p.hz - .12), .6, .6, .1, [1 * warm, .68 * warm, .3 * warm], 1);
      R.solid('box', on(o, p.hx * .5, 3.5, -.3), .5, 1.3, .5, [.5, .45, .45], 0, 4); R.light(p.x, 1.1, p.z + p.hz + .8, 4, [.5 * warm, .3 * warm, .12]);
      for (let i = 0; i < 4; i++) { const k = (t * .25 + i / 4 + p.v) % 1; R.sprite(p.x + p.hx * .5 + Math.sin(k * 5 + i) * .25, 4.2 + k * 1.8, p.z - .3, .25 + k * .3, G('oO0c'[i]), [.4, .4, .5], (1 - k) * .5); } break; }
    case 'tree': R.solid('tube', on(m, 0, .9 * p.s, 0), .36, 1.8 * p.s, .36, WOOD); shadow(R, p.x, p.z, 3.4 * p.s);
      [[0, 2.7, 0, 2.1], [-.7, 2.2, .3, 1.5], [.75, 2.3, .1, 1.5], [.1, 2.1, .6, 1.4]].forEach(([a, b, c, s], i) => R.solid('ball', on(m, (a + Math.sin(t + p.x + i) * .03) * p.s, b * p.s, c * p.s), s * p.s, s * .85 * p.s, s * p.s, p.v < .3 ? [.62, .28, .5] : [.24, .56, .42], 0, 3)); break;
    case 'pine': R.solid('tube', on(m, 0, .5, 0), .32, 1, .32, WOOD); shadow(R, p.x, p.z, 2.8 * p.s);
      for (let i = 0; i < 3; i++) R.solid('cone', on(m, Math.sin(t * .8 + p.x) * .03 * i, (1.3 + i * .95) * p.s, 0), (2.2 - i * .55) * p.s, 1.6 * p.s, (2.2 - i * .55) * p.s, [.15, .42 + p.v * .1, .46], 0, 3); break;
    case 'rock': R.solid('ball', on(m, 0, .25 * p.s, 0), 1.4 * p.s, .95 * p.s, 1.1 * p.s, [.42, .45, .55], 0, 4); break;
    case 'stone': R.solid('box', on(m, 0, 1.1 * p.s, 0, .05), .85, 2.2 * p.s, .5, [.45, .5, .6], 0, 4); shadow(R, p.x, p.z, 2); R.sprite(p.x, 1.3 * p.s, p.z + .5, .4, G('&8%$'[Math.floor(p.v * 4)]), [.4, .85, 1], .5 + .4 * Math.sin(t * 1.5 + p.x), 3); break;
    case 'fence': R.solid('box', on(m, -.7, .4, 0), .14, .9, .14, WOOD); R.solid('box', on(m, .7, .4, 0), .14, .9, .14, WOOD); R.solid('box', on(m, 0, .6, 0), 2, .1, .08, WOOD); R.solid('box', on(m, 0, .32, 0), 2, .1, .08, WOOD); break;
    case 'lamp': { const f = .85 + .15 * Math.sin(t * 9 + p.x) * Math.sin(t * 5.3); R.solid('tube', on(m, 0, 1.1, 0), .12, 2.2, .12, [.4, .4, .48]); R.solid('box', on(m, 0, 2.35, 0), .34, .42, .34, [1, .78, .4], 1); R.solid('cone', on(m, 0, 2.7, 0), .52, .28, .52, [.4, .4, .48]);
      R.light(p.x, 1.6, p.z, 7.5, [1 * f, .6 * f, .24 * f]); R.sprite(p.x, 2.35, p.z, 2.6, BLOB, [.5 * f, .28 * f, .1], .7, 3); break; }
    case 'fire': { R.light(p.x, .9, p.z, 9, [1.1, .5, .16]); for (let i = 0; i < 5; i++) R.solid('tube', on(m, 0, .12, 0, 1.45, i * 1.26), .13, 1, .13, WOOD); R.sprite(p.x, .6, p.z, 3.2, BLOB, [.6, .24, .06], .7, 3);
      for (let i = 0; i < 22; i++) { const k = (t * (.8 + (i % 5) * .12) + i * .137) % 1; R.sprite(p.x + Math.sin(i * 2.4 + t * 2) * .3 * (1 - k), .1 + k * 1.5, p.z + Math.cos(i * 3.1) * .2 * (1 - k), .42 * (1 - k * .6), G('^*&^!i'[i % 6]), [1, .75 - k * .5, .3 - k * .25], 1 - k, 3); } break; }
    case 'well': R.solid('tube', on(m, 0, .45, 0), 2, .9, 2, [.5, .53, .62], 0, 4); R.solid('tube', on(m, 0, .92, 0), 1.5, .04, 1.5, [.1, .2, .4]); for (const q of [-1, 1]) R.solid('box', on(m, q * .9, 1.4, 0), .13, 1.4, .13, WOOD); R.solid('roof', on(m, 0, 2.35, 0), 2.4, .8, 1.5, ROOF[0], 0, 1); break;
    case 'stall': R.solid('box', on(m, 0, .5, 0), 3, 1, 1.2, WOOD, 0, 2); for (const q of [-1, 1]) R.solid('box', on(m, q * 1.4, 1.3, -.5), .1, 2.6, .1, WOOD); R.solid('box', on(m, 0, 2.55, 0, .3), 3.3, .1, 1.7, [.85, .3, .28], 0, 2);
      R.solid('box', on(m, -.8, 1.1, .1, 0, .4), .08, .06, 1, WHITE, .2); R.solid('ball', on(m, .3, 1.15, .1), .3, .34, .3, [1, .3, .4], .5); R.solid('ball', on(m, .8, 1.15, .1), .3, .34, .3, [1, .3, .4], .5); R.light(p.x, 1.6, p.z + 1, 4, [.6, .4, .2]); break;
  }
}
const SPINE = [[.7, .26, .26], [.28, .4, .66], [.72, .52, .24], [.3, .52, .42], [.56, .36, .6]];
export function library(R, p, t) { // shelves, desks, columns and candles
  const m = at(p.x, 0, p.z), books = (y, w, z, seed) => { for (let i = 0; i < 6; i++) { const h = .34 + ((i * 7 + seed * 11) % 5) * .035; R.solid('box', on(m, -w / 2 + (i + .5) * w / 6, y + h / 2, z), w / 6 - .05, h, .22, SPINE[(i * 3 + seed) % 5]); } };
  const id = Math.floor(p.v * 97);
  switch (p.t) {
    case 'wall': if (p.side === 'n') { R.solid('box', on(m, 0, 1.5, -.15), 2, 3, .4, [.34, .24, .2], 0, 2); for (let k = 0; k < 4; k++) { R.solid('box', on(m, 0, .35 + k * .7, .12), 2, .08, .34, WOOD); if ((id + k) % 5) books(.4 + k * .7, 1.9, .12, id + k); } } else if (p.side === 's') R.solid('box', on(m, 0, .15, 0), 2, .3, .5, [.4, .38, .44], 0, 4); else R.solid('box', on(m, 0, .55, 0), .5, 1.1, 2, [.38, .34, .4], 0, 4); break;
    case 'stack': R.solid('box', on(m, 0, 1.05, 0), 3.4, 2.1, .7, [.3, .21, .18], 0, 2); for (let k = 0; k < 3; k++) for (const q of [-.85, .85]) { const s = at(p.x + q, 0, p.z); if ((id + k + (q > 0 ? 1 : 0)) % 4) for (let i = 0; i < 5; i++) R.solid('box', on(s, -.66 + i * .33, .3 + k * .66, .38), .27, .4 + (i * 3 + id) % 3 * .05, .14, SPINE[(i + id + k) % 5]); } shadow(R, p.x, p.z, 4); break;
    case 'desk': R.solid('box', on(m, 0, .85, 0), 3, .14, 1.4, WOOD, 0, 2); for (const q of [-1, 1]) R.solid('box', on(m, q * 1.25, .4, 0), .2, .8, 1.1, WOOD); R.solid('box', on(m, -.4, .97, .1, 0, .2), .9, .08, .6, [.95, .88, .74]); R.solid('box', on(m, .75, 1.02, -.1, 0, -.3), .6, .22, .45, SPINE[id % 5]); break;
    case 'column': R.solid('tube', on(m, 0, 2, 0), 1.3, 4, 1.3, [.5, .48, .58], 0, 4); R.solid('box', on(m, 0, .2, 0), 1.8, .4, 1.8, [.45, .43, .52], 0, 4); shadow(R, p.x, p.z, 3); break;
    case 'candle': { const f = .85 + .15 * Math.sin(t * 8 + p.x * 3) * Math.sin(t * 5.1 + p.z); R.solid('tube', on(m, 0, .5, 0), .12, 1, .12, [.6, .5, .35]); R.solid('tube', on(m, 0, 1.15, 0), .2, .34, .2, [1, .92, .75], .4); R.sprite(p.x, 1.52, p.z, .5, G('^'), [1, .75, .35], 1, 3); R.sprite(p.x, 1.5, p.z, 2.4, BLOB, [.5 * f, .3 * f, .12], .75, 3); R.light(p.x, 1.6, p.z + .3, 8.5, [1 * f, .62 * f, .28 * f]); break; }
  }
}
export function ladder(R, x, z, t) { // a way up or down: a shaft of light with letters drifting in it
  for (let i = 0; i < 14; i++) { const k = (t * .22 + i / 14) % 1, a = i * 2.4; R.sprite(x + Math.cos(a) * .55, k * 3, z + Math.sin(a) * .3, .34, G('climbup*o+.:|'[i % 13]), [.6, .85, 1], Math.sin(k * 3.14), 3); } R.sprite(x, .8, z, 3.4, BLOB, [.16, .3, .45], .8, 3); R.sprite(x, .03, z, 2.4, RING, [.4, .7, 1], .7, 3); R.light(x, 1.5, z, 6, [.3, .5, .75]);
}
export function letter(R, e, t) { const y = .75 + Math.sin(t * 2 + e.x) * .1; R.sprite(e.x, y, e.z, .9, G(e.ch), [1, .82, .4], 1, 3); R.sprite(e.x, y, e.z, 2, BLOB, [.5, .36, .12], .7, 3); shadow(R, e.x, e.z, .7); }
export function bridge(R, x, z) {
  const m = at(x, 0, z); for (let i = -9; i <= 9; i++) R.solid('box', on(m, i * .5, .06, 0), .42, .12, 4.4, [.6, .43, .32]);
  for (const q of [-1, 1]) { R.solid('box', on(m, 0, .85, q * 2.25), 9.4, .1, .1, WOOD); for (let i = -3; i <= 3; i++) R.solid('box', on(m, i * 1.5, .45, q * 2.25), .14, .95, .14, WOOD); }
}
export function petal(R, e, t) { const y = .5 + Math.sin(t * 2 + e.x) * .06; R.stroke(e.x, 0, e.z, 0, y, 0, 1.6, [.3, .8, .5]); R.sprite(e.x, y, e.z, .62, G('*'), [.85, .95, 1], 1, 3); for (const [a, b] of [[-.2, .04], [.2, .04], [0, .22]]) R.sprite(e.x + a, y + b, e.z, .32, G('o'), [.6, .85, 1], .9, 3); R.sprite(e.x, y, e.z, 1.8, BLOB, [.25, .4, .7], .7, 3); }
export { BLOB, RING, G };

// ---- Lantern Night ----
function paperLamp(R, x, y, z, t, k, lit = true) { // a small paper lantern in the air, k times its size
  const m = at(x, y, z, Math.sin(t * .9 + x) * .3); R.solid('ball', on(m, 0, 0, 0), .3 * k, .38 * k, .3 * k, lit ? [1, .62, .25] : [.3, .3, .4], lit ? 1 : .1); R.solid('box', on(m, 0, .2 * k, 0), .16 * k, .05 * k, .16 * k, [.35, .2, .15]); R.solid('box', on(m, 0, -.2 * k, 0), .16 * k, .05 * k, .16 * k, [.35, .2, .15]);
  if (lit) R.sprite(x, y, z, 1.5 * k, BLOB, [.6, .3, .08], .8, 3);
}
export function myLamps(R, e, t, n) { // one for each Lantern Night someone has been to, up to five
  const up = 2.35 + (e.ride ? .8 : 0); for (let i = 0; i < n; i++) { const a = t * .5 + i * 6.283 / n; paperLamp(R, e.x + Math.cos(a) * .95, up + Math.sin(t * 1.6 + i * 2) * .12, e.z + Math.sin(a) * .6, t, .75); } R.light(e.x, 2, e.z + .4, 4, [.6, .36, .12]);
}
export function wellLamps(R, x, z, t, lit) { // the four that everyone lights together, hanging in front of the well
  for (let i = 0; i < 4; i++) { const px = x + [-3, -1.1, 1.1, 3][i], pz = z + [1, 1.9, 1.9, 1][i]; paperLamp(R, px, 1.8 + Math.sin(t * 1.3 + i * 1.7) * .15, pz, t, 1.9, i < lit); if (i < lit) R.light(px, 1.6, pz + .4, 6, [1, .55, .18]); }
}

// ---- story things ----
const BLUE = [.45, .75, 1];
export function roll(R, p, t, step) { // the stone with every name on it, and one gap
  const m = at(p.x, 0, p.z, 0); shadow(R, p.x, p.z, 2); R.solid('box', on(m, 0, .95, 0), 1.3, 1.9, .35, [.5, .55, .62], 0, 4); R.solid('ball', on(m, 0, 1.9, 0), 1.3, .5, .35, [.5, .55, .62], 0, 4);
  for (let i = 0; i < 5; i++) { if (i === 2 && step < 12) continue; for (let j = 0; j < 6; j++) R.sprite(p.x - .42 + j * .17, 1.75 - i * .3, p.z + .22, .2, G(i === 2 ? 'HALDEN'[j] : 'aeiourstnl'[(i * 7 + j * 3) % 10]), i === 2 ? [1, .85, .45] : [.75, .85, 1], i === 2 ? 1 : .7, 3); }
}
export function lantern(R, p, t, lit) {
  const m = at(p.x, 0, p.z, 0), c = lit ? [.55, .85, 1] : [.2, .26, .4]; shadow(R, p.x, p.z, .9); R.solid('box', on(m, 0, .35, 0), .4, .7, .4, [.42, .46, .55], 0, 4); R.solid('box', on(m, 0, .98, 0), .46, .5, .46, c, lit ? 1 : .15); R.solid('cone', on(m, 0, 1.4, 0), .78, .36, .78, [.3, .36, .5]);
  if (lit) { R.sprite(p.x, 1.05, p.z, 2.8, BLOB, [.12, .32, .6], .8, 3); R.light(p.x, 1.2, p.z + .3, 6, [.25, .55, .95]); }
}
export function page(R, p, t) { // a sheet of paper, floating just off the ground
  const y = .7 + Math.sin(t * 1.8 + p.x) * .12, m = at(p.x, y, p.z, t * .7); R.solid('box', on(m, 0, 0, 0, .25), .5, .66, .04, [1, .95, .8], .7); R.sprite(p.x, y, p.z, 2.6, BLOB, [.5, .38, .14], .75, 3); shadow(R, p.x, p.z, .8);
  for (let i = 0; i < 5; i++) { const k = (t * .35 + i / 5) % 1; R.sprite(p.x + Math.sin(i * 9 + t) * .4, .8 + k * 2.4, p.z, .26, G('HALDE'[i]), [1, .85, .45], 1 - k, 3); } R.light(p.x, 1, p.z + .3, 4.5, [.7, .5, .2]);
}
export function gate(R, p, t, on1, n) { // two posts with an arch of letters between them
  const c = on1 ? [1, .8, .3] : [.35, .5, .6]; for (const q of [-1, 1]) { R.solid('tube', at(p.x + q * 2.4, 1.2, p.z), .16, 2.4, .16, on1 ? [.8, .6, .35] : [.4, .42, .5], on1 ? .4 : 0); shadow(R, p.x + q * 2.4, p.z, .6); }
  for (let i = 0; i < 11; i++) { const a = i / 10 * 3.14; R.sprite(p.x - Math.cos(a) * 2.4, 2.4 + Math.sin(a) * .8 + (on1 ? Math.sin(t * 6 + i) * .08 : 0), p.z, .42, G(on1 ? '>' : '-'), c, on1 ? 1 : .6, 3); }
  if (on1) { R.sprite(p.x, 1.4, p.z, 1.3, G(String(n)), c, 1, 3); R.light(p.x, 1.6, p.z, 7, [.8, .6, .2]); }
}
export function rod(R, e, f, t) { // fishing line from the hand to the float
  const hx = e.x + Math.sin(e.dir) * .5, hz = e.z + Math.cos(e.dir) * .5, tx = e.x + Math.sin(e.dir) * 1.7, tz = e.z + Math.cos(e.dir) * 1.7, dip = f.s === 'bite' ? -.22 : f.s === 'nib' && t - f.t < .35 ? -.09 : 0, y = .12 + Math.sin(t * 2.4) * .03 + dip;
  R.stroke(hx, 1.1, hz, tx - hx, 1.1, tz - hz, 2.2, [.8, .6, .4]); for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, g = k => 2.2 * (1 - k) + y * k - Math.sin(k * 3.14) * .3; R.stroke(tx + (f.x - tx) * a, g(a), tz + (f.z - tz) * a, (f.x - tx) / 6, g(b) - g(a), (f.z - tz) / 6, .8, [.8, .9, 1], .8); }
  R.solid('ball', at(f.x, y, f.z), .26, .3, .26, [1, .3, .25], .8); if (dip) { R.sprite(f.x, .05, f.z, f.s === 'bite' ? 1.8 : .9, RING, [.7, .9, 1], .9, 3); } if (f.s === 'bite') { R.sprite(e.x, 2.7, e.z, 1, G('!'), [1, .85, .3], 1, 3); R.light(f.x, 1, f.z, 4, [.6, .7, .9]); }
}
export function pet(R, e, t, k) { // 1: a paper bird, 2: a small light that does not go out
  const a = t * .8 + e.x * .1, x = e.x + Math.cos(a) * .95, z = e.z + Math.sin(a) * .7, y = 1.9 + Math.sin(t * 2.2) * .15 + (e.ride ? .7 : 0);
  if (k === 1) { const m = at(x, y, z, -a), f = Math.sin(t * 11) * .7; R.solid('cone', on(m, 0, 0, .1, 1.57), .14, .5, .14, [1, .97, .88], .5); for (const q of [-1, 1]) R.solid('box', on(on(m, 0, 0, 0, 0, 0, q * f), q * .24, 0, 0), .44, .03, .28, [1, .97, .88], .5); }
  else { R.sprite(x, y, z, .5, G('*'), [1, .8, .4], 1, 3); R.sprite(x, y, z, 1.8, BLOB, [.5, .32, .1], .8, 3); R.light(x, y, z, 3.5, [.6, .4, .15]); }
}
