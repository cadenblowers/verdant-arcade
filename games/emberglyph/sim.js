// The rules of the game. One World runs on the server and is the only authority on
// health, gold, loot and quests. The same class runs inside the page for solo play.
import { MAP, NPCS, REGIONS, PORTALS, SPAWN, LIB_SPAWN, LIB_X, resolve, regionAt, LANTERNS, GATES, PAGE_AT, CALL, canFish, riverX } from './world.js';
import { NAME, TALE } from './story.js';

import { rollItem, worth, totals } from './items.js';

export const TICK = 0.1;
export const BAG = 20, PARTY = 5, TIDE_EVERY = 720;
const VIEW = 30, SAVE_EVERY = 45;
export const WALK = 4.6, RIDE = 8.2;

export const KINDS = {
  blot: { name: 'Inkblot', speed: 2.2, range: 1.5, cd: 1.6, aggro: 0, hp: 1 },
  wolf: { name: 'Bristlewolf', speed: 4.1, range: 1.7, cd: 1.3, aggro: 6, hp: 1 },
  wisp: { name: 'Lost Wisp', speed: 2.8, range: 7, cd: 2.1, aggro: 7.5, hp: 0.85, ranged: true },
  guard: { name: 'Cairn Guard', speed: 2.9, range: 2.1, cd: 2.1, aggro: 5.5, hp: 1.15 },
  boss: { name: 'Old Antler', speed: 3.4, range: 3.2, cd: 2.2, aggro: 10, hp: 6, big: true },
  spill: { name: 'The Spill', speed: 2.6, range: 3.4, cd: 2, aggro: 9, hp: 6, big: true },
  moth: { name: 'Lamp Moth', speed: 4.7, range: 1.6, cd: 1.2, aggro: 6, hp: 0.8 },
  quill: { name: 'Loose Quill', speed: 2.9, range: 7.5, cd: 2.2, aggro: 7.5, hp: 0.9, ranged: true },
  tome: { name: 'Overdue Tome', speed: 2.7, range: 2.1, cd: 2.1, aggro: 5.5, hp: 1.5 },
  scribe: { name: 'The Unwriter', speed: 2.4, range: 9, cd: 1.7, aggro: 12, hp: 9, big: true, ranged: true },
};
export const SKILLS = [
  { key: 'slash', name: 'Slash', cd: 0.65, mp: 0, range: 2.5, lvl: 1 },
  { key: 'bolt', name: 'Ember bolt', cd: 2.5, mp: 14, range: 11, lvl: 1 },
  { key: 'mend', name: 'Mend', cd: 9, mp: 22, range: 7, lvl: 2 },
  { key: 'cleave', name: 'Cleave', cd: 5, mp: 18, range: 3.4, lvl: 3 },
];
export const QUESTS = [
  { title: 'Ink on the grass', text: 'Something spilled in Bell Meadow, south of here, and then it got up. Clear out 5 Inkblots.', kind: 'blot', n: 5, xp: 70, gold: 30 },
  { title: 'Moonpetals', text: 'The lamps burn moonpetal oil and we are nearly out. Pick 5 of the glowing ones in Rosebriar, to the west.', kind: 'petal', n: 5, xp: 130, gold: 45 },
  { title: 'Teeth in the briar', text: 'You will have met the wolves by now. Thin the pack in Rosebriar by 6.', kind: 'wolf', n: 6, xp: 260, gold: 70 },
  { title: 'Lost lights', text: 'Cross the bridge to Hollow Wood. The wisps there were our lanterns once. Put 6 of them to rest.', kind: 'wisp', n: 6, xp: 700, gold: 110 },
  { title: 'The standing dead', text: 'North, in Cairnfield, the stones have started walking. Break 7 Cairn Guards.', kind: 'guard', n: 7, xp: 1300, gold: 180 },
  { title: 'The king under stone', text: 'Old Antler is awake in the ring past Cairnfield. Do not go alone. Bring anyone who will follow you.', kind: 'boss', n: 1, xp: 2200, gold: 500 },
  { by: 2, title: 'Holes in the pages', text: 'You came down the well! Good. I am Ode, I keep what is left of the books. The moths are eating the rest. Swat 8 of them.', kind: 'moth', n: 8, xp: 3000, gold: 260 },
  { by: 2, title: 'Lost letters', text: 'Whole letters have come loose and are lying about the stacks, glowing. Bring me 6 before the water gets them.', kind: 'letter', n: 6, xp: 3000, gold: 260 },
  { by: 2, title: 'Long overdue', text: 'The big tomes in the Long Gallery have gone feral. Close 7 of them. Firmly.', kind: 'tome', n: 7, xp: 4200, gold: 340 },
  { by: 2, title: 'The Unwriter', text: 'Someone in the Blank Room is erasing us, one word at a time. When the floor under you turns red, move. Do not stand still for him.', kind: 'scribe', n: 1, xp: 7000, gold: 900 },
];
// After the story jobs, Maren's odd jobs go round and round. Most of them are not fights.
const JOBS = [
  { title: 'Fish for the table', text: 'There are more mouths to feed than there used to be. Catch 4 fish, any sort, and keep them. I only want to know that somebody is out there.', kind: 'fish', n: 4, xp: 1500, gold: 200 },
  { title: 'Bounty', text: 'There is always more out there. Defeat any 15 monsters and I will pay you for it.', kind: 'any', n: 15, xp: 1500, gold: 200 },
  { title: 'A round for Juno', text: 'Juno says that nobody will race. Finish one lap of the meadow course, south of the village, and let Juno win or lose to somebody.', kind: 'race', n: 1, xp: 1500, gold: 200 },
  { title: 'More oil', text: 'The lamps are low again. Pick 10 moonpetals in Rosebriar. You know the way by now.', kind: 'petal', n: 10, xp: 1500, gold: 200 },
];
export const questAt = i => QUESTS[i] || JOBS[(i - QUESTS.length) % JOBS.length];

// ---- fishing, cooking and racing ----
export const FISH = [ // where: 0 the river, 1 the library, 2 the river north of the bridge
  { name: 'Comma minnow', w: 45, lo: 6, hi: 14, gold: 6, where: 0 }, { name: 'Dash trout', w: 30, lo: 22, hi: 48, gold: 12, where: 0 }, { name: 'Ampersand eel', w: 16, lo: 40, hi: 95, gold: 22, where: 0 }, { name: 'Stone loach', w: 26, lo: 9, hi: 20, gold: 18, where: 2 },
  { name: 'Golden asterisk', w: 4, lo: 18, hi: 30, gold: 120, where: 0 }, { name: 'Footnote', w: 50, lo: 4, hi: 9, gold: 20, where: 1 }, { name: 'Inkfin', w: 35, lo: 25, hi: 60, gold: 34, where: 1 }, { name: 'Drowned capital', w: 12, lo: 60, hi: 140, gold: 80, where: 1 },
];
export const MEALS = [
  { name: 'Grilled fish', fish: 1, desc: '15% more health', for: 480 }, { name: 'Peppered fillet', fish: 2, desc: '15% more damage', for: 480 }, { name: 'Lanternrest stew', fish: 3, desc: '25% more xp, for you and everyone around the fire', for: 600 },
];
export const MEDALS = [['Gold', 28.5], ['Silver', 33], ['Bronze', 50]]; // seconds
export const medal = t => t ? MEDALS.find(m => t <= m[1])?.[0] || '' : '';
export const SOUP = 55;
export const giver = i => NPCS[questAt(i).by || 0];
const GATHER = ['petal', 'letter', 'fish', 'race'];
export const xpFor = l => Math.round(70 * Math.pow(l, 1.55));
export const MAX_LVL = 25;
export const price = { blade: n => Math.round(40 * Math.pow(n + 1, 1.5)), coat: n => Math.round(35 * Math.pow(n + 1, 1.5)), potion: 12 };

// The Spill: a boss for everyone, which comes up somewhere in the open every quarter of an hour.
export const SPILL_AT = [{ x: -12, z: 64 }, { x: -62, z: -12 }, { x: 82, z: 24 }, { x: -44, z: -68 }];
const SPILL_EVERY = 900, SPILL_FOR = 360;

// Lantern Night: for one hour a week everything people do lights four lanterns together. night.js says when.
// One person can light all four in about half an hour. More people need more light, but less each.
export const LAMPS = 4;
const LAMP = 75, ENOUGH = 5, GREAT_AT = 50 * 60000, GREAT_TO = 57 * 60000, LAST_SPILL = 42 * 60000;

const BAD = /(f+u+c+k|s+h+i+t|c+u+n+t|n+i+g+g|f+a+g+g|b+i+t+c+h|w+h+o+r+e|^r+a+p+(e|i(ng|st)))/i;
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
const rude = s => BAD.test(s) || BAD.test(s.replace(/[013457@$!]/g, c => LEET[c]).replace(/[^a-z]/gi, ''));
// Links, email addresses and phone numbers: strangers should not be swapping those here.
const PRIVATE = /(https?:|www\.|\S+@\S+\.|\S\.(com|net|org|gg|io|me|co|tv|xyz|link|app)\b|discord)/i;
export const cleanName = s => {
  s = String(s ?? '').replace(/[^A-Za-z0-9 _-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
  return s.length < 2 || rude(s.replace(/[ _-]/g, '')) ? null : s;
};
const cleanChat = s => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, 120)
  .replace(/\+?\d(?:[\s().-]*\d){6,}/g, '***').split(' ').map(w => PRIVATE.test(w) ? '***' : rude(w) ? '*'.repeat(w.length) : w).join(' ');

const r2 = v => Math.round(v * 100) / 100;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const num = v => typeof v === 'number' && Number.isFinite(v);

// Monsters give up on anyone here: the village, Ode's desk, and the passage where the story ends.
const safe = p => ['village', 'foyer'].includes(regionAt(p.x, p.z)) || (p.x > LIB_X && Math.abs(p.x - CALL.x) < 3 && p.z < -25.5 && p.z > -31.5);

export class World {
  // onSave(player key, plain data) is called now and then, and when someone leaves.
  constructor({ onSave = () => {}, onReport = () => {}, top = null, fast = null, random = Math.random, night = null, onNight = () => {}, oldNight = () => null, now = Date.now } = {}) {
    // night(ms) says when the next Lantern Night is. Without it there are none, as when playing alone.
    Object.assign(this, { onSave, onReport, top, fast, random, night, onNight, oldNight, now }); this.lamps = null; this.nightCheck = 0;
    this.tide = null; this.tideAt = 240; this.spill = null; this.spillAt = 420;
    this.players = new Map(); this.mobs = new Map(); this.petals = new Map();
    this.time = 0; this.nextId = 1; this.events = [];
    MAP.spawns.forEach((s, i) => {
      const k = KINDS[s.kind], mhp = Math.round((18 + s.lvl * 20) * k.hp);
      this.mobs.set('m' + i, { id: 'm' + i, kind: s.kind, lvl: s.lvl, home: s, x: s.x, z: s.z, dir: 0, hp: mhp, mhp, act: 0, cd: 0, target: null, by: new Map(), dead: 0, wx: s.x, wz: s.z, wt: 0, wind: 0 });
    });
    MAP.letters.forEach((p, i) => this.petals.set('fl' + i, { id: 'fl' + i, kind: 'letter', ch: 'AEGKMQRSW&'[i % 10], x: p.x, z: p.z, dead: 0 }));
    MAP.petals.forEach((p, i) => this.petals.set('f' + i, { id: 'f' + i, kind: 'petal', x: p.x, z: p.z, dead: 0 }));
  }

  join({ key, name, look, send, saved }) {
    for (const o of this.players.values()) if (o.key === key) { o.send({ t: 'bye', why: 'You opened the game somewhere else.' }); this.leave(o.id); }
    const s = saved || {};
    if (saved && saved.v !== 2 && s.q >= 6) Object.assign(s, { q: 6, qn: 0, qon: false }); // the library quests came later
    const p = {
      id: 'p' + this.nextId++, key, name, send, look: (look | 0) % 6, x: s.x ?? SPAWN.x + this.random() * 3 - 1.5, z: s.z ?? SPAWN.z + this.random() * 2, dir: 0,
      lvl: s.lvl || 1, xp: s.xp || 0, gold: s.gold ?? 10, potions: s.potions ?? 3, blade: s.blade || 0, coat: s.coat || 0,
      q: s.q || 0, qn: s.qn || 0, qon: !!s.qon, crown: !!s.crown, halo: !!s.halo, kills: s.kills || 0,
      bag: s.bag || [], gear: s.gear || [null, null, null], item: s.item || 1, party: null, asks: new Map(), said: [], reports: 0,
      tale: s.tale || 0, end: s.end || 0, pages: s.pages || 0, fish: s.fish || FISH.map(() => 0), big: s.big || FISH.map(() => 0), rb: s.rb || 0, rod: !!s.rod, prize: s.prize || 0, night: s.night || 0, lampPts: s.lampPts || 0, lampGot: s.lampGot || 0, nights: s.nights || 0, lampAt: -999, told: false,
      meal: s.meal ? { k: s.meal[0], until: this.time + s.meal[1] } : null, lit: 0, soup: null, spilt: false, race: null, line: null,
      mount: false, act: 0, dead: 0, cds: {}, known: new Set(), combat: -99, day: s.day || 0, streak: s.streak || 0, gag: false, budget: 2, moved: 0, saveAt: this.time + SAVE_EVERY, chat: 4, msgs: 40, dirty: true,
    };
    this.stats(p); p.hp = p.mhp; p.mp = p.mmp;
    [p.x, p.z] = resolve(p.x, p.z);
    this.players.set(p.id, p);
    p.send({ t: 'hi', id: p.id, x: r2(p.x), z: r2(p.z), online: this.players.size }); this.sendBag(p); this.sendLog(p); this.gift(p, !saved || !s.lvl);
    this.all({ t: 'sys', m: `${p.name} arrived.` }, p.id);
    return p.id;
  }
  // A small present for the first visit of each day. It grows over a week of visits in a row.
  gift(p, isNew, day = Math.floor(Date.now() / 864e5)) {
    if (p.day === day) return;
    p.streak = p.day === day - 1 ? p.streak + 1 : 1; p.day = day; if (isNew) return;
    const n = Math.min(7, p.streak), gold = (15 + p.lvl * 4) * n; p.gold += gold; p.potions = Math.max(p.potions, Math.min(20, p.potions + 2)); p.dirty = true;
    p.send({ t: 'gift', gold, n: p.streak }); if (p.streak % 7 === 0) this.give(p, p.lvl, 2); this.save(p);
  }
  leave(id) {
    const p = this.players.get(id); if (!p) return;
    this.quit(p); this.players.delete(id); this.save(p);
    this.all({ t: 'sys', m: `${p.name} left.` });
  }
  save(p) {
    const { name, look, lvl, xp, gold, potions, blade, coat, q, qn, qon, crown, halo, kills, bag, gear, item, tale, end, pages, fish, big, rb, rod, prize, day, streak, night, lampPts, lampGot, nights } = p, back = regionAt(p.x, p.z) === 'unwritten' || (p.dead && p.x > LIB_X) ? LIB_SPAWN : p.dead ? SPAWN : p;
    this.onSave(p.key, { v: 2, name, look, x: r2(back.x), z: r2(back.z), lvl, xp, gold, potions, blade, coat, q, qn, qon, crown, halo, kills, bag, gear, item, tale, end, pages, fish, big, rb, rod, prize, day, streak, night, lampPts, lampGot, nights, meal: p.meal ? [p.meal.k, Math.round(p.meal.until - this.time)] : null });
    p.saveAt = this.time + SAVE_EVERY;
  }
  all(m, except) { for (const p of this.players.values()) if (p.id !== except) p.send(m); }
  stats(p) { const g = p.plus = totals(p.gear); p.mhp = Math.round((80 + p.lvl * 20 + p.coat * 14 + g.h) * (p.meal?.k === 0 ? 1.15 : 1)); p.mmp = 50 + p.lvl * 6; if (p.hp > p.mhp) p.hp = p.mhp; p.dirty = true; }
  shine(p) { return Math.min(10, p.blade + (p.gear[0] ? p.gear[0].r * 3 : 0)); }
  redraw(p) { for (const o of this.players.values()) o.known.delete(p.id); } // everyone nearby gets a fresh description
  sendBag(p) { p.send({ t: 'bag', bag: p.bag, gear: p.gear }); }
  give(p, lvl, min = 0) {
    const it = rollItem(p.item++, lvl, this.random, min);
    if (p.bag.length >= BAG) { p.gold += worth(it); p.dirty = true; p.send({ t: 'item', it, full: 1 }); return; }
    p.bag.push(it); p.send({ t: 'item', it }); this.sendBag(p);
  }
  wear(p, i) {
    const k = p.bag.findIndex(b => b.i === i); if (k < 0) return;
    const it = p.bag[k], old = p.gear[it.s]; p.gear[it.s] = it; if (old) p.bag[k] = old; else p.bag.splice(k, 1);
    this.stats(p); this.redraw(p); this.sendBag(p);
  }
  sell(p, i) {
    if (dist(p, NPCS[1]) > 5) return;
    const sold = p.bag.filter(b => i === 'plain' ? b.r === 0 : b.i === i); if (!sold.length) return;
    p.bag = p.bag.filter(b => !sold.includes(b)); p.gold += sold.reduce((a, b) => a + worth(b), 0); p.dirty = true; p.send({ t: 'bought' }); this.sendBag(p); this.save(p);
  }

  // ---- the story, and things to do that are not fighting ----
  sendLog(p) {
    const left = t => Math.max(0, Math.round((t - this.time) * 10) / 10);
    p.send({ t: 'log', tale: p.tale, end: p.end, pages: p.pages, fish: p.fish, big: p.big, rb: p.rb, rod: p.rod, lit: p.lit, spilt: p.spilt, beat: p.q >= QUESTS.length || p.halo,
      soup: p.soup && { in: left(p.soup.until), n: p.soup.n }, meal: p.meal && { k: p.meal.k, in: left(p.meal.until) }, race: p.race && { i: p.race.i, s: Math.round((this.time - p.race.at) * 10) / 10 } });
  }
  next(p) { // finish a step of the story and pay for it
    const last = p.tale === TALE.length - 1, xp = Math.round(xpFor(p.lvl) * (last ? 0.8 : 0.22)), gold = last ? 1000 : 25 + p.lvl * 6;
    p.tale++; p.gold += gold; p.lit = 0; p.soup = null; p.spilt = false;
    p.send({ t: 'done', title: last ? 'The Missing Name' : 'The story goes on', xp, gold, tale: 1 }); this.gainXp(p, xp);
    if (last) this.give(p, p.lvl, 3);
    this.found(p); this.sendLog(p); this.save(p);
  }
  found(p) { if (p.tale === 8 && (p.pages & 63) === 63) this.next(p); }
  page(p, i) { if (p.pages & (1 << i)) return; p.pages |= 1 << i; p.send({ t: 'page', i }); if (p.pages === 4095) { p.gold += 600; p.dirty = true; this.give(p, p.lvl, 2); p.send({ t: 'sys', m: 'You found every lost page. Someone left you a gift.', big: 1 }); } }
  read(p, i) { if (!PAGE_AT[i] || dist(p, PAGE_AT[i]) > 3 || p.pages & (1 << i)) return; this.page(p, i); this.found(p); this.sendLog(p); this.save(p); }
  tell(p, m) { // one step of the story. The browser says which step it thinks it is on, so a double tap cannot skip one
    const k = p.tale, by = key => { const n = NPCS.find(q => q.key === key); return dist(p, n) < 5; };
    if (m.k !== k || !TALE[k] || p.q < 1) return;
    if (k === 7) {
      if (p.soup && by('hermit')) { this.page(p, 2); return this.next(p); }
      if (!p.soup && by('fisher')) { p.soup = { until: this.time + SOUP, n: 3 }; p.mount = false; p.dirty = true; this.sendLog(p); }
      return;
    }
    if (k === 9) { if (!by('librarian')) return; if (String(m.w) === NAME) return this.next(p); return p.send({ t: 'sys', m: 'Ode shakes their head. That is not the right order.' }); }
    if (k === 10) {
      if (dist(p, CALL) > 5 || !(p.halo || p.q >= QUESTS.length) || ![1, 2].includes(m.c)) return;
      p.end = m.c; this.next(p); this.redraw(p); return;
    }
    if (!TALE[k].at || !by(TALE[k].at)) return;
    if (k === 6) { if (p.fish.reduce((a, b) => a + b, 0) < 2) return; this.spend(p, 2); }
    if (k === 5) p.rod = true; if (k === 4) this.page(p, 0); if (k === 6) this.page(p, 1);
    this.next(p);
  }
  light(p, i) {
    if (p.tale !== 3 || !LANTERNS[i] || dist(p, LANTERNS[i]) > 3.4 || i < p.lit) return;
    if (i === p.lit) { p.lit++; if (p.lit === 4) return this.next(p); } else { p.lit = 0; p.send({ t: 'sys', m: 'The lanterns all go out. That was not the right one.' }); }
    this.sendLog(p);
  }
  spend(p, n) { for (const i of FISH.map((f, i) => i).sort((a, b) => FISH[a].gold - FISH[b].gold)) { const k = Math.min(n, p.fish[i]); p.fish[i] -= k; n -= k; } } // cheapest first
  cast(p) { // the first press throws the line, the next one pulls
    const L = p.line;
    if (L) {
      p.line = null; if (this.time < L.at) { this.ev(p.x, p.z, 'reel', p.id, 0); return p.send({ t: 'sys', m: 'Too early. That was only a nibble.' }); }
      const under = p.x > LIB_X, list = FISH.map((f, i) => [f, i]).filter(([f]) => under ? f.where === 1 : f.where === 0 || (f.where === 2 && p.z < 0)); let n = this.random() * list.reduce((a, [f]) => a + f.w, 0), pick = list[0];
      for (const c of list) { n -= c[0].w; if (n < 0) { pick = c; break; } }
      const [f, i] = pick, cm = Math.round(f.lo + (f.hi - f.lo) * this.random() ** 1.6), best = cm > p.big[i], first = !p.big[i];
      p.fish[i]++; if (best) p.big[i] = cm; this.ev(p.x, p.z, 'reel', p.id, 1); p.send({ t: 'fish', i, cm, best: best && !first, first });
      this.count(p, 'fish'); this.help(p, 1); this.gainXp(p, Math.round(8 + p.lvl * 5 + f.gold));
      if (first && p.big.every(b => b)) { p.gold += 500; this.give(p, p.lvl, 2); p.send({ t: 'sys', m: 'You have caught every kind of fish there is.', big: 1 }); }
      this.sendLog(p); return;
    }
    if (!p.rod || p.mount || p.x === undefined || !canFish(p.x, p.z) || this.time - p.combat < 3) return;
    const a = p.x > LIB_X ? p.dir : p.x < riverX(p.z) ? Math.PI / 2 : -Math.PI / 2, nibs = Math.floor(this.random() * 3), at = this.time + 2 + nibs * 1.1 + this.random() * 2.5;
    L || (p.line = { at, x: p.x, z: p.z }); p.dir = r2(a); const me = p.line;
    this.ev(p.x, p.z, 'line', p.id, r2(p.x + Math.sin(a) * 3), r2(p.z + Math.cos(a) * 3));
    for (let i = 0; i < nibs; i++) this.later(1.3 + i * 1.1, () => { if (p.line === me) this.ev(p.x, p.z, 'nib', p.id); });
    this.later(at - this.time, () => { if (p.line === me) this.ev(p.x, p.z, 'bite', p.id); });
    this.later(at - this.time + 1.4, () => { if (p.line === me) { p.line = null; this.ev(p.x, p.z, 'reel', p.id, 0); p.send({ t: 'sys', m: 'It got away.' }); } });
  }
  unline(p) { if (p.line) { p.line = null; this.ev(p.x, p.z, 'reel', p.id, 0); } }
  cook(p, k) {
    const M = MEALS[k]; if (!M || !MAP.props.some(f => f.t === 'fire' && dist(f, p) < 4) || p.fish.reduce((a, b) => a + b, 0) < M.fish) return;
    this.spend(p, M.fish);
    for (const o of this.players.values()) if (o === p || (k === 2 && !o.dead && dist(o, p) < 8)) { o.meal = { k, until: this.time + M.for }; this.stats(o); if (o !== p) o.send({ t: 'sys', m: `${p.name} shared a stew with you.`, big: 1 }); this.ev(o.x, o.z, 'heal', o.id, 0); this.sendLog(o); }
    this.save(p);
  }
  sellFish(p) { if (dist(p, NPCS.find(n => n.key === 'fisher')) > 5) return; const g = p.fish.reduce((a, n, i) => a + n * FISH[i].gold, 0); if (!g) return; p.gold += g; p.fish = FISH.map(() => 0); p.dirty = true; p.send({ t: 'bought' }); this.sendLog(p); this.save(p); }
  startRace(p) { if (dist(p, NPCS.find(n => n.key === 'rider')) > 6) return; if (p.soup) return p.send({ t: 'sys', m: 'Not with soup in your hands.' }); p.mount = true; p.dirty = true; p.race = { i: 0, at: this.time }; this.sendLog(p); }
  gate(p) {
    const r = p.race; if (!r) return;
    if (this.time - r.at > 120) { p.race = null; p.send({ t: 'sys', m: 'Juno stopped the clock.' }); return this.sendLog(p); }
    const G = GATES[r.i % GATES.length]; if (dist(p, G) > 3.6) return;
    if (r.i === 0) r.at = this.time; r.i++; this.ev(p.x, p.z, 'gate', p.id, r.i);
    if (r.i > GATES.length) { // back through the first gate
      const t = Math.round((this.time - r.at) * 10) / 10, won = MEDALS.filter(m => t <= m[1]).length, best = !p.rb || t < p.rb; if (best) p.rb = t; p.race = null; p.send({ t: 'race', s: t, best });
      if (won > p.prize) { const gold = (won - p.prize) * 150; p.prize = won; p.gold += gold; p.dirty = true; if (won === 3) this.give(p, p.lvl, 2); p.send({ t: 'sys', m: `${medal(t)} medal! Juno pays you ${gold} gold.`, big: 1 }); }
      this.gainXp(p, 20 + p.lvl * 12); this.count(p, 'race'); this.help(p, 4); this.save(p);
    }
    this.sendLog(p);
  }

  // ---- parties: up to five people who share quest progress and rewards when they are close together ----
  ask(p, id) {
    const o = this.players.get(id); if (!o || o === p || o.party || (p.party?.length || 0) >= PARTY) return;
    if ((o.asks.get(p.id) || -99) > this.time - 20) return;
    o.asks.set(p.id, this.time); o.send({ t: 'ask', id: p.id, n: p.name }); p.send({ t: 'sys', m: `You asked ${o.name} to join you.` });
  }
  accept(p, id) {
    const o = this.players.get(id), at = p.asks.get(id); p.asks.delete(id);
    if (!o || p.party || at === undefined || at < this.time - 60) return;
    if (!o.party) o.party = [o]; if (o.party.length >= PARTY) return p.send({ t: 'sys', m: 'That party is full.' });
    o.party.push(p); p.party = o.party; for (const q of p.party) q.send({ t: 'sys', m: `${p.name} joined the party.` });
  }
  quit(p) {
    const g = p.party; if (!g) return; g.splice(g.indexOf(p), 1); p.party = null; p.send({ t: 'party', m: [] });
    for (const q of g) q.send({ t: 'sys', m: `${p.name} left the party.` });
    if (g.length === 1) { g[0].party = null; g[0].send({ t: 'party', m: [] }); }
  }

  // ---- Lantern Night ----
  nightTick() {
    if (!this.night || this.time < this.nightCheck) return; this.nightCheck = this.time + 1;
    const now = this.now(); let N = this.lamps;
    if (!N || now >= N.end) {
      if (N?.open && now - N.end < 60000) this.all({ t: 'sys', m: N.lit === LAMPS ? 'Lantern Night is over. All four lanterns are lit. See you next week!' : `Lantern Night is over, with ${N.lit} of ${LAMPS} lanterns lit. See you next week!`, big: 1 });
      const { start, end } = this.night(now), old = this.oldNight(); // the server may have restarted in the middle
      N = this.lamps = { start, end, lit: 0, glow: 0, great: false, open: false, soon: false, savedAt: this.time, ...(old?.start === start ? { lit: old.lit, glow: old.glow, great: old.great } : {}) };
      for (const p of this.players.values()) { p.told = false; p.rosterAt = -99; }
    }
    if (now < N.start) { if (!N.soon && N.start - now < 600000) { N.soon = true; this.all({ t: 'sys', m: `Lantern Night begins in ${Math.ceil((N.start - now) / 60000)} min. Stay close!`, big: 1 }); } return; }
    if (!N.open) { N.open = true; this.tideAt = Math.min(this.tideAt, this.time + 75); }
    for (const p of this.players.values()) if (!p.told) { p.told = true; p.rosterAt = -99; p.send({ t: 'sys', m: N.lit === LAMPS ? 'It is Lantern Night, and all four lanterns are lit. Help a little to share the rewards.' : `It is Lantern Night! Whatever you do helps to light the lanterns. ${N.lit} of ${LAMPS} are lit.`, big: 1 }); }
    this.tideAt = Math.min(this.tideAt, this.time + 420); this.spillAt = Math.min(this.spillAt, this.time + 540); // a busier hour than usual
    if (this.time > N.savedAt + 30) this.keepNight();
  }
  keepNight() { const { start, lit, glow, great, kept } = this.lamps, s = `${lit} ${glow} ${great}`; this.lamps.savedAt = this.time; if (s === kept) return; this.lamps.kept = s; this.onNight({ start, lit, glow, great }); }
  help(p, n) {
    const N = this.lamps; if (!N?.open) return;
    if (p.night !== N.start) Object.assign(p, { night: N.start, lampPts: 0, lampGot: 0 });
    p.lampPts += n; p.lampAt = this.time;
    if (N.lit < LAMPS) {
      let busy = 0; for (const o of this.players.values()) if (this.time - o.lampAt < 240) busy++; // only people who are joining in
      N.glow += n / (LAMP * (0.35 + 0.65 * busy));
      if (N.glow >= 1) {
        N.glow = 0; N.lit++; this.keepNight(); this.ev(-3.4, 1.2, 'lamp', 0);
        this.all({ t: 'sys', m: N.lit === LAMPS ? 'All four lanterns are lit! Lanternrest has never been so bright.' : `Lantern ${N.lit} of ${LAMPS} is lit!`, big: 1 });
        for (const o of this.players.values()) { o.rosterAt = -99; if (o !== p) this.lampPay(o); }
      }
    }
    this.lampPay(p);
  }
  lampPay(p) { // anyone who has helped a little is paid for every lantern, even the ones lit before they came
    const N = this.lamps; if (p.night !== N.start || p.lampPts < ENOUGH) return;
    while (p.lampGot < N.lit) {
      const k = ++p.lampGot, xp = Math.round(xpFor(p.lvl) * 0.15), gold = 30 + p.lvl * 10; p.gold += gold; p.potions = Math.max(p.potions, Math.min(20, p.potions + 2)); p.dirty = true;
      p.send({ t: 'done', title: `Lantern ${k} of ${LAMPS}`, xp, gold, tale: 1 }); this.gainXp(p, xp);
      if (k === 1) { p.nights++; this.redraw(p); p.send({ t: 'sys', m: p.nights > 1 ? `You have been to ${p.nights} Lantern Nights.` : 'A small lantern floats up beside you. It is yours to keep.', big: 1 }); }
      if (k === 2) this.give(p, p.lvl, 1); if (k === LAMPS) this.give(p, p.lvl, 2);
      this.save(p);
    }
  }

  // ---- the Spill ----
  spillTick() {
    const S = this.spill;
    if (S) {
      if (S.dead) { this.spill = null; this.spillAt = this.time + SPILL_EVERY; }
      else if (this.time > S.until && !S.target) { this.ev(S.x, S.z, 'die', S.id); this.calm(S); this.mobs.delete(S.id); this.spill = null; this.spillAt = this.time + SPILL_EVERY; this.all({ t: 'sys', m: 'The Spill has soaked back into the ground.' }); }
      return;
    }
    const N = this.lamps?.open ? this.lamps : null, late = N ? this.now() - N.start : 0, great = !!N && late >= GREAT_AT && late < GREAT_TO && !N.great; // the hour ends with a bigger one, close to the village
    if (!great && (this.time < this.spillAt || (N && late > LAST_SPILL))) return;
    const at = SPILL_AT[great ? 0 : Math.floor(this.random() * SPILL_AT.length)], l = [...this.players.values()].map(p => p.lvl).sort((a, b) => a - b), lvl = Math.max(2, Math.min(20, l[l.length >> 1] + 1));
    const mhp = Math.round((18 + lvl * 20) * KINDS.spill.hp * (great ? 0.3 + 0.5 * Math.min(10, l.length) : 0.65 + 0.35 * Math.min(10, l.length))), id = 'mw' + this.nextId++, [x, z] = resolve(at.x, at.z, 0.9);
    this.spill = { id, kind: 'spill', lvl, home: { x, z }, x, z, dir: 0, hp: mhp, mhp, act: 0, cd: 1, target: null, by: new Map(), dead: 0, wx: x, wz: z, wt: 0, wind: 0, roam: true, until: this.time + SPILL_FOR * (great ? 1.6 : 1), great, name: great ? 'The Great Spill' : undefined };
    this.mobs.set(id, this.spill);
    this.all({ t: 'sys', m: `${great ? 'The Great Spill' : 'The Spill'} is rising in ${REGIONS[regionAt(x, z)].name}! It is on your map. Everyone who helps gets ${great ? 'two rewards' : 'a reward'}.`, big: 1 });
  }

  // ---- the Ink Tide: now and then ink creatures march on the village and everyone defends the well light ----
  tideTick() {
    const T = this.tide, near = [...this.players.values()].filter(p => Math.hypot(p.x, p.z) < 70);
    if (!T) {
      if (this.time > this.tideAt - 40) { this.tide = { s: 'soon', at: this.time + 40, light: 100, wave: 0, n: 0, by: new Set() }; this.all({ t: 'sys', m: 'The Ink Tide is coming to Lanternrest. Defend the well light!', big: 1 }); }
      return;
    }
    if (T.s === 'soon') {
      if (this.time < T.at) return;
      if (!near.length) { this.all({ t: 'sys', m: 'The Ink Tide passed Lanternrest by.' }); this.tide = null; this.tideAt = this.time + TIDE_EVERY / 2; this.all({ t: 'tide' }); return; }
      T.s = 'on'; T.end = this.time + 180; T.next = this.time;
      const l = near.map(p => p.lvl).sort((a, b) => a - b); T.lvl = Math.max(1, l[l.length >> 1]);
    }
    const alive = [...this.mobs.values()].filter(g => g.tide && !g.dead); T.left = alive.length;
    if (T.wave < 3 && (this.time >= T.next || (T.wave && !alive.length))) {
      T.wave++; T.next = this.time + 35;
      const kinds = [['blot'], ['blot', 'wolf'], ['wolf', 'wisp']][T.wave - 1], n = Math.min(40, 3 + T.wave + near.length * 2);
      for (let i = 0; i < n; i++) {
        const kind = i === 0 && T.wave === 3 ? 'guard' : kinds[i % kinds.length], a = this.random() * 6.28, k = KINDS[kind], mhp = Math.round((14 + T.lvl * 15) * k.hp), id = 'mt' + this.nextId++;
        const [x, z] = resolve(Math.cos(a) * (27 + this.random() * 4), Math.sin(a) * (27 + this.random() * 4));
        this.mobs.set(id, { id, kind, lvl: T.lvl, home: { x, z }, x, z, dir: 0, hp: mhp, mhp, act: 0, cd: 1, target: null, by: new Map(), dead: 0, wx: 0, wz: 0, wt: 0, wind: 0, tide: true });
      }
      this.all({ t: 'sys', m: `Wave ${T.wave} of 3.` });
    } else if (T.light <= 0 || this.time > T.end || (T.wave === 3 && !alive.length)) {
      const won = T.light > 0;
      for (const g of alive) { this.ev(g.x, g.z, 'die', g.id); this.mobs.delete(g.id); }
      this.all({ t: 'sys', m: won ? 'The tide is broken. Lanternrest stands!' : 'The well light went out. The tide will be back.', big: 1 });
      for (const id of T.by) { const p = this.players.get(id); if (!p) continue; const xp = Math.round((60 + p.lvl * 30) * (won ? 1 : 0.3)), gold = Math.round((20 + p.lvl * 8) * (won ? 1 : 0.3)); p.gold += gold; p.send({ t: 'done', title: won ? 'Ink Tide' : 'A brave try', xp, gold, tide: 1 }); this.gainXp(p, xp); if (won) this.give(p, p.lvl, 1); this.help(p, won ? 8 : 3); }
      this.tide = null; this.tideAt = this.time + TIDE_EVERY; this.all({ t: 'tide' });
    }
  }
  dmg(p, mult = 1) {
    const crit = this.random() < 0.12 + p.plus.c / 100;
    return [Math.round((7 + p.lvl * 3 + p.blade * 5 + p.plus.d) * mult * (0.85 + this.random() * 0.3) * (crit ? 1.8 : 1) * (p.meal?.k === 1 ? 1.15 : 1)), crit];
  }
  ev(x, z, ...e) { this.events.push({ x, z, e }); }

  // One message from a player. Anything malformed is ignored.
  msg(id, m) {
    const p = this.players.get(id);
    if (!p || !m || typeof m !== 'object') return;
    if (--p.msgs < 0) return;
    if (m.t === 'c') {
      const text = cleanChat(m.m);
      if (!text || p.chat < 1) return;
      if (p.gag) return p.send({ t: 'sys', m: 'Several players reported your chat, so it is off for a day.' });
      p.chat--; const group = /^\/p\s+/i.test(text), line = group ? text.replace(/^\/p\s+/i, '') : text;
      p.said.push(line); if (p.said.length > 8) p.said.shift();
      if (group) { if (p.party) for (const q of p.party) q.send({ t: 'chat', id, n: p.name, m: line, p: 1 }); else p.send({ t: 'sys', m: 'You are not in a party.' }); }
      else this.all({ t: 'chat', id, n: p.name, m: line });
      return;
    }
    if (m.t === 'm') return this.move(p, m);
    if (m.t === 'ask') return this.ask(p, String(m.g));
    if (m.t === 'yes') return this.accept(p, String(m.g));
    if (m.t === 'quit') return this.quit(p);
    if (m.t === 'top') return p.send({ t: 'top', fast: this.fast ? this.fast() : [...this.players.values()].filter(o => o.rb).sort((a, b) => a.rb - b.rb).map(o => [o.name, o.rb]), rows: this.top ? this.top() : [...this.players.values()].map(o => [o.name, o.lvl, o.kills]) });
    if (m.t === 'rep') { const o = this.players.get(String(m.g)); if (o && p.reports++ < 5) { this.onReport({ by: p.key, from: p.name, about: o.name, key: o.key, said: o.said.slice() }); p.send({ t: 'sys', m: `Your report about ${o.name} was saved. You will not see their chat.` }); } return; }
    if (p.dead) return;
    if (m.t === 'a') this.attack(p, m.s | 0, String(m.g ?? ''));
    else if (m.t === 'go') this.climb(p);
    else if (m.t === 'r') { if (p.x > LIB_X) p.send({ t: 'sys', m: 'Your horse will not come down here.' }); else if (p.soup) p.send({ t: 'sys', m: 'You would spill the soup.' }); else if (p.act !== 1) { this.unline(p); p.mount = !p.mount; p.dirty = true; } }
    else if (m.t === 'tale') this.tell(p, m);
    else if (m.t === 'read') this.read(p, m.i | 0);
    else if (m.t === 'lit') this.light(p, m.i | 0);
    else if (m.t === 'fish') this.cast(p);
    else if (m.t === 'cook') this.cook(p, m.i | 0);
    else if (m.t === 'sellfish') this.sellFish(p);
    else if (m.t === 'race') this.startRace(p);
    else if (m.t === 'p') this.potion(p);
    else if (m.t === 'q') this.quest(p);
    else if (m.t === 'b') this.buy(p, m.i);
    else if (m.t === 'w') this.wear(p, m.i);
    else if (m.t === 'x') this.sell(p, m.i);
    else if (m.t === 'e') this.ev(p.x, p.z, 'emote', id, Math.max(0, Math.min(7, m.i | 0)));
  }
  climb(p) {
    const g = PORTALS.find(q => dist(q, p) < 3); if (!g || (g.need && !p.crown)) return;
    if (this.time - p.combat < 3) return p.send({ t: 'sys', m: 'Not while you are fighting.' });
    [p.x, p.z] = resolve(g.to.x + this.random() - 0.5, g.to.z); p.mount = false; p.budget = 1; p.dirty = true; p.send({ t: 'pos', x: r2(p.x), z: r2(p.z), go: 1 });
  }
  // Browsers move themselves so walking feels instant. The server allows only what the
  // character's speed permits and what the map leaves open, and otherwise sends them back.
  move(p, m) {
    if (p.dead || !num(m.x) || !num(m.z)) return;
    const d = Math.hypot(m.x - p.x, m.z - p.z), [x, z] = resolve(m.x, m.z);
    if (d > p.budget + 0.35 || Math.hypot(x - m.x, z - m.z) > 0.5) return p.send({ t: 'pos', x: r2(p.x), z: r2(p.z) });
    p.budget = Math.max(0, p.budget - d);
    p.x = x; p.z = z; if (num(m.d)) p.dir = r2(m.d);
    p.moved = this.time;
    if (p.line && Math.hypot(p.line.x - x, p.line.z - z) > 0.5) this.unline(p);
    this.gate(p);
  }
  ready(p, i) {
    const s = SKILLS[i];
    if (!s || p.lvl < s.lvl || p.mp < s.mp || (p.cds[i] || 0) > this.time + 0.06) return null;
    return s;
  }
  attack(p, i, gid) {
    const s = this.ready(p, i); if (!s) return;
    const g = this.mobs.get(gid);
    if (i < 2 && (!g || g.dead || dist(p, g) > s.range + (KINDS[g.kind].big ? 2 : 0.8))) return;
    p.cds[i] = this.time + s.cd; p.mp -= s.mp; p.dirty = true;
    p.mount = false; this.unline(p);
    if (g && i < 2) p.dir = r2(Math.atan2(g.x - p.x, g.z - p.z));
    this.ev(p.x, p.z, 'cast', p.id, i, g ? g.id : 0);
    if (i === 0) this.hurt(g, p, ...this.dmg(p));
    if (i === 1) { p.combat = this.time; this.later(0.32, () => { if (!g.dead && this.players.has(p.id)) this.hurt(g, p, ...this.dmg(p, 1.9)); }); }
    if (i === 2) for (const o of this.players.values()) if (!o.dead && dist(o, p) < s.range) {
      const h = Math.min(o.mhp - o.hp, Math.round(o.mhp * 0.35)); o.hp += h; o.dirty = true; this.ev(o.x, o.z, 'heal', o.id, h);
    }
    if (i === 3) for (const o of this.mobs.values()) if (!o.dead && dist(o, p) < s.range + (KINDS[o.kind].big ? 1.5 : 0)) this.hurt(o, p, ...this.dmg(p, 1.5));
  }
  later(t, f) { (this.timers ||= []).push({ at: this.time + t, f }); }
  hurt(g, p, n, crit) {
    n = Math.min(n, g.hp); g.hp -= n; p.combat = this.time;
    g.by.set(p.id, (g.by.get(p.id) || 0) + n);
    if (!g.target) g.target = p.id;
    this.ev(g.x, g.z, 'hit', g.id, n, crit ? 1 : 0, p.id);
    if (g.tide) this.tide?.by.add(p.id);
    if (g.hp <= 0) this.kill(g);
  }
  kill(g) {
    g.dead = this.time + (KINDS[g.kind].big ? 150 : 16 + this.random() * 8); g.act = 0; g.target = null;
    this.ev(g.x, g.z, 'die', g.id);
    // Everyone who helped is paid in full, so grouping up is never a loss.
    // Party members standing close by share it too.
    const team = new Set(); for (const id of g.by.keys()) { const p = this.players.get(id); if (p) for (const q of p.party || [p]) if (q === p || !q.dead) team.add(q); }
    const helpers = [...team].filter(p => dist(p, g) < VIEW);
    g.by.clear();
    for (const p of helpers) {
      const gap = Math.max(0.15, 1 - Math.max(0, p.lvl - g.lvl - 2) * 0.2), big = KINDS[g.kind].big;
      const xp = Math.round((10 + g.lvl * 9) * gap * (big ? 8 : 1)), gold = Math.round((2 + g.lvl * 1.6) * (0.7 + this.random() * 0.7) * (big ? 12 : 1));
      p.gold += gold; p.kills++;
      const potion = this.random() < 0.12; if (potion && p.potions < 20) p.potions++;
      p.send({ t: 'loot', xp, gold, potion, x: r2(g.x), z: r2(g.z) });
      if (g.kind === 'boss') p.crown = true; if (g.kind === 'scribe') p.halo = true;
      if (big) { this.give(p, g.lvl, 2); if (g.great) this.give(p, p.lvl, 2); } else if (this.random() < (g.tide ? 0.06 : 0.14)) this.give(p, g.lvl);
      this.gainXp(p, xp); this.count(p, g.kind); this.help(p, big ? 8 : 1); if (big) this.redraw(p);
    }
    if (g.great && this.lamps) { this.lamps.great = true; this.keepNight(); }
    if (KINDS[g.kind].big) this.dropPages(true, g.id);
    if (KINDS[g.kind].big && helpers.length) this.all({ t: 'sys', m: `${g.name || KINDS[g.kind].name} has fallen to ${helpers.map(p => p.name).join(', ')}.`, big: 1 });
  }
  gainXp(p, n) {
    if (p.meal?.k === 2) n = Math.round(n * 1.25);
    if (this.lamps?.open) n = Math.round(n * 1.25);
    p.xp += n; p.dirty = true;
    let up = false;
    while (p.lvl < MAX_LVL && p.xp >= xpFor(p.lvl)) { p.xp -= xpFor(p.lvl); p.lvl++; up = true; }
    if (p.lvl >= MAX_LVL) p.xp = 0;
    if (up) { this.stats(p); p.hp = p.mhp; p.mp = p.mmp; this.ev(p.x, p.z, 'level', p.id, p.lvl); for (const o of this.players.values()) o.known.delete(p.id); this.save(p); }
  }
  count(p, kind) {
    const q = questAt(p.q);
    if (p.qon && p.qn < q.n && (q.kind === kind || (q.kind === 'any' && !GATHER.includes(kind)))) { p.qn++; p.dirty = true; if (kind === 'scribe') this.sendLog(p); if (p.qn === q.n) p.send({ t: 'sys', m: `${q.title} is done. Return to ${giver(p.q).name}.`, big: 1 }); }
  }
  quest(p) {
    if (dist(p, giver(p.q)) > 5) return;
    const q = questAt(p.q);
    if (!p.qon) { p.qon = true; p.qn = 0; if (q.kind === 'fish' && !p.rod) { p.rod = true; this.sendLog(p); } }
    else if (p.qn >= q.n) { p.gold += q.gold; p.q++; p.qon = false; p.qn = 0; p.send({ t: 'done', title: q.title, xp: q.xp, gold: q.gold }); this.gainXp(p, q.xp); this.sendLog(p); this.save(p); }
    p.dirty = true;
  }
  buy(p, i) {
    if (dist(p, NPCS[1]) > 5) return;
    const cost = i === 'potion' ? price.potion : i === 'blade' ? price.blade(p.blade) : i === 'coat' ? price.coat(p.coat) : Infinity;
    if (p.gold < cost || (i === 'potion' ? p.potions >= 20 : p[i] >= 10)) return;
    p.gold -= cost; p.dirty = true;
    if (i === 'potion') p.potions++; else { p[i]++; this.stats(p); }
    p.send({ t: 'bought', i }); this.save(p);
  }
  potion(p) {
    if (p.potions < 1 || p.hp >= p.mhp || (p.cds.p || 0) > this.time) return;
    p.cds.p = this.time + 6; p.potions--; p.dirty = true;
    const h = Math.min(p.mhp - p.hp, Math.round(p.mhp * 0.45)); p.hp += h; this.ev(p.x, p.z, 'heal', p.id, h);
  }
  harm(p, g, n) {
    if (p.dead) return;
    n = Math.max(1, Math.round((n - p.coat * 1.6) * (0.85 + this.random() * 0.3)));
    p.hp = Math.max(0, p.hp - n); p.combat = this.time; p.dirty = true; p.mount = false; this.unline(p);
    if (p.soup && !--p.soup.n) { p.soup = null; p.spilt = true; p.send({ t: 'sys', m: 'The soup is all over the grass. Pell will have more.', big: 1 }); } if (p.soup || p.spilt) this.sendLog(p);
    this.ev(p.x, p.z, 'hit', p.id, n, 0, g.id);
    if (!p.hp) { p.dead = this.time + 4; p.act = 0; this.ev(p.x, p.z, 'die', p.id); }
  }

  tick(dt = TICK) {
    this.time += dt;
    if (this.timers?.length) { const due = this.timers.filter(t => t.at <= this.time); this.timers = this.timers.filter(t => t.at > this.time); for (const t of due) t.f(); }
    for (const p of this.players.values()) {
      p.budget = Math.min(p.budget + (p.mount ? RIDE : WALK) * dt * 1.15, (p.mount ? RIDE : WALK) * 1.2);
      p.chat = Math.min(4, p.chat + dt * 0.7); p.msgs = Math.min(40, p.msgs + dt * 25);
      if (p.dead && this.time > p.dead) {
        p.dead = 0; { const s = p.x > LIB_X ? LIB_SPAWN : SPAWN; p.x = s.x; p.z = s.z; } p.hp = p.mhp; p.mp = p.mmp; p.budget = 2; p.dirty = true;
        p.send({ t: 'pos', x: p.x, z: p.z, back: 1 });
      }
      if (!p.dead) {
        p.act = this.time - p.moved < 0.3 ? 1 : 0;
        const home = ['village', 'foyer'].includes(regionAt(p.x, p.z)), rest = this.time - p.combat > 5;
        const hp = Math.min(p.mhp, p.hp + (rest ? p.mhp * (home ? 0.12 : 0.03) : 0) * dt), mp = Math.min(p.mmp, p.mp + (home ? 12 : 4.5 + p.plus.m) * dt);
        if (Math.floor(hp) !== Math.floor(p.hp) || Math.floor(mp) !== Math.floor(p.mp)) p.dirty = true;
        p.hp = hp; p.mp = mp;
        for (const f of this.petals.values()) if (!f.dead && dist(f, p) < 1.3) {
          f.dead = this.time + 25; this.count(p, f.kind); this.help(p, 0.5); p.gold += 2; p.dirty = true; this.ev(f.x, f.z, 'pick', p.id, f.kind);
        }
      }
      if (p.meal && this.time > p.meal.until) { p.meal = null; this.stats(p); this.sendLog(p); p.send({ t: 'sys', m: 'You are getting hungry again.' }); }
      if (p.soup && this.time > p.soup.until) { p.soup = null; p.spilt = true; p.send({ t: 'sys', m: 'The soup went cold. Pell will have more.', big: 1 }); this.sendLog(p); }
      if (p.dead && (p.soup || p.race)) { p.soup = p.race = null; this.sendLog(p); }
      if (this.time > p.saveAt) this.save(p);
    }
    for (const f of this.petals.values()) if (f.dead && this.time > f.dead) f.dead = 0;
    if (this.players.size) { this.nightTick(); this.tideTick(); this.spillTick(); for (const g of this.mobs.values()) this.think(g, dt); }
    for (const p of this.players.values()) this.snapshot(p);
    this.events.length = 0;
  }
  think(g, dt) {
    const k = KINDS[g.kind];
    if (g.dead && (g.tide || g.temp || g.roam)) { this.mobs.delete(g.id); return; }
    if (g.dead) { if (this.time > g.dead) { g.dead = 0; g.hp = g.mhp; g.x = g.wx = g.home.x; g.z = g.wz = g.home.z; g.target = null; } return; }
    let near = null, nd = VIEW + 8;
    for (const p of this.players.values()) if (!p.dead) { const d = dist(p, g); if (d < nd) { nd = d; near = p; } }
    g.act = 0;
    if (g.tide) return this.march(g, k, near, nd, dt);
    if (!near) { this.calm(g); g.hp = g.mhp; g.target = null; g.by.clear(); return; }
    let t = g.target && this.players.get(g.target);
    if (t && (t.dead || Math.hypot(t.x - g.home.x, t.z - g.home.z) > (k.big ? 19 : 20) || safe(t))) t = null;
    if (!t && nd < k.aggro && !safe(near) && Math.hypot(near.x - g.home.x, near.z - g.home.z) < 16) t = near;
    if (g.target && !t) { this.calm(g); g.by.clear(); g.hp = g.mhp; }
    g.target = t ? t.id : null;
    g.cd -= dt;
    if ((g.kind === 'scribe' || g.kind === 'spill') && t && !(g.wind > 0)) { const left = g.hp / g.mhp; if ((g.phase || 0) < (left < 0.33 ? 2 : left < 0.66 ? 1 : 0)) { g.phase = (g.phase || 0) + 1; this.callPages(g); } }
    if (g.wind > 0) { // the boss is mid-stomp: everyone still inside when it lands is hit
      g.wind -= dt; g.act = 2;
      if (g.kind === 'scribe') return;
      if (g.wind <= 0) { this.ev(g.x, g.z, 'stomp', g.id, 5.5); for (const p of this.players.values()) if (!p.dead && dist(p, g) < 5.5) this.harm(p, g, g.kind === 'spill' ? 14 + g.lvl * 3 : 46); g.cd = 1.2; }
      return;
    }
    if (t) {
      const d = dist(t, g);
      g.dir = r2(Math.atan2(t.x - g.x, t.z - g.z));
      if (d > k.range * 0.85) this.walk(g, t.x, t.z, k.speed * dt);
      if (d < k.range && g.cd <= 0) {
        g.cd = k.cd * (0.9 + this.random() * 0.2);
        g.n = (g.n || 0) + 1;
        if ((g.kind === 'boss' || g.kind === 'spill') && g.n % 4 === 0) { g.wind = 1.5; this.ev(g.x, g.z, 'warn', g.id, 5.5); return; }
        if (g.kind === 'scribe' && g.n % 3 === 0) return this.blots(g);
        const n = 3 + g.lvl * 2.6 + (k.big ? 6 : 0);
        this.ev(g.x, g.z, 'cast', g.id, k.ranged ? 1 : 0, t.id);
        this.later(k.ranged ? 0.45 : 0.2, () => { if (!g.dead && this.players.has(t.id)) this.harm(t, g, n); });
      }
    } else {
      if ((g.wt -= dt) < 0) { g.wt = 2 + this.random() * 5; const a = this.random() * 6.28, q = this.random() * 4; g.wx = g.home.x + Math.cos(a) * q; g.wz = g.home.z + Math.sin(a) * q; }
      if (Math.hypot(g.wx - g.x, g.wz - g.z) > 0.4) { g.dir = r2(Math.atan2(g.wx - g.x, g.wz - g.z)); this.walk(g, g.wx, g.wz, k.speed * dt * 0.4); }
    }
  }
  // The Unwriter erases the floor under everyone in the room. Near the end he does it twice.
  blots(g) {
    const wave = () => { if (g.dead || !g.target) return; for (const p of this.players.values()) if (!p.dead && dist(p, g) < 20) {
      const x = r2(p.x), z = r2(p.z); this.ev(x, z, 'pool', g.id, x, z, 2.6, 1.3);
      this.later(1.3, () => { if (g.dead) return; this.ev(x, z, 'splash', g.id, x, z, 2.6); for (const o of this.players.values()) if (!o.dead && Math.hypot(o.x - x, o.z - z) < 2.6) this.harm(o, g, 78); });
    } };
    wave(); if ((g.phase || 0) > 1) this.later(0.9, wave); g.wind = 1.2;
  }
  callPages(g) {
    for (const p of this.players.values()) if (dist(p, g) < VIEW) p.send({ t: 'sys', m: g.kind === 'spill' ? 'The Spill splashes apart.' : 'The Unwriter tears out a page.' });
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6, id = 'mz' + this.nextId++, ink = g.kind === 'spill', lvl = ink ? Math.max(1, g.lvl - 1) : 13, mhp = ink ? 14 + lvl * 9 : 170, [x, z] = resolve(g.x + Math.cos(a) * 5, g.z + Math.sin(a) * 5); this.mobs.set(id, { id, of: g.id, kind: ink ? 'blot' : 'moth', lvl, home: { x, z }, x, z, dir: 0, hp: mhp, mhp, act: 0, cd: 1, target: g.target, by: new Map(), dead: 0, wx: x, wz: z, wt: 0, wind: 0, temp: true }); }
  }
  dropPages(show, of) { for (const o of [...this.mobs.values()]) if (o.temp && o.of === of) { if (show && !o.dead) this.ev(o.x, o.z, 'die', o.id); this.mobs.delete(o.id); } }
  calm(g) { if (g.phase) { g.phase = 0; this.dropPages(false, g.id); } }
  march(g, k, near, nd, dt) { // tide creatures head for the well, and turn on whoever hits them or stands in the way
    let t = g.target && this.players.get(g.target); if (t && (t.dead || dist(t, g) > 14)) t = null;
    if (!t && nd < 3.2) t = near; g.target = t ? t.id : null; g.cd -= dt;
    const to = t || { x: -3.4, z: 1.2 }, d = Math.hypot(to.x - g.x, to.z - g.z), reach = t ? k.range : Math.max(2.4, k.range);
    g.dir = r2(Math.atan2(to.x - g.x, to.z - g.z));
    if (d > reach * 0.85) this.walk(g, to.x, to.z, k.speed * dt * (t ? 1 : 0.6));
    if (d < reach && g.cd <= 0) {
      g.cd = k.cd * 1.2; this.ev(g.x, g.z, 'cast', g.id, g.kind === 'wisp' && t ? 1 : 0, t ? t.id : 0);
      if (t) this.later(0.3, () => { if (!g.dead && this.players.has(t.id)) this.harm(t, g, 3 + g.lvl * 2.2); });
      else if (this.tide) { this.tide.light = Math.max(0, this.tide.light - 2); this.ev(-3.4, 1.2, 'dim'); }
    }
  }
  walk(g, x, z, step) {
    const d = Math.hypot(x - g.x, z - g.z) || 1; step = Math.min(step, d);
    let nx = g.x + (x - g.x) / d * step, nz = g.z + (z - g.z) / d * step;
    if (g.target) for (const o of this.mobs.values()) if (o !== g && !o.dead) { // do not stack up
      const dx = nx - o.x, dz = nz - o.z, l = Math.hypot(dx, dz);
      if (l < 1.1 && l > 0.01) { nx += dx / l * (1.1 - l) * 0.4; nz += dz / l * (1.1 - l) * 0.4; }
    }
    [g.x, g.z] = resolve(nx, nz, KINDS[g.kind].big ? 0.9 : 0.4); g.act = 1;
  }

  // Each player hears only about what is near them.
  // n: newly seen things, u: moving things [id, x, z, dir, act, hp%], g: ids that left view.
  snapshot(p) {
    const m = { t: 's', T: r2(this.time) }, n = [], u = [], seen = new Set();
    const see = (e, make) => { seen.add(e.id); if (!p.known.has(e.id)) { p.known.add(e.id); n.push(make()); } };
    for (const o of this.players.values()) if (dist(o, p) < VIEW) {
      see(o, () => ({ id: o.id, k: 'player', n: o.name, l: o.lvl, look: o.look, crown: o.crown ? 1 : 0, halo: o.halo ? 1 : 0, pet: o.end, lamps: Math.min(5, o.nights), b: this.shine(o) }));
      u.push([o.id, r2(o.x), r2(o.z), o.dir, o.dead ? 9 : o.act + (o.mount ? 4 : 0), Math.ceil(o.hp / o.mhp * 100)]);
    }
    for (const g of this.mobs.values()) if (!g.dead && dist(g, p) < VIEW) {
      see(g, () => ({ id: g.id, k: g.kind, n: g.name || KINDS[g.kind].name, l: g.lvl }));
      u.push([g.id, r2(g.x), r2(g.z), g.dir, g.act, Math.ceil(g.hp / g.mhp * 100)]);
    }
    for (const f of this.petals.values()) if (!f.dead && dist(f, p) < VIEW) see(f, () => ({ id: f.id, k: f.kind, ch: f.ch, x: r2(f.x), z: r2(f.z) }));
    const gone = []; for (const id of p.known) if (!seen.has(id)) { gone.push(id); p.known.delete(id); }
    const ev = this.events.filter(e => Math.hypot(e.x - p.x, e.z - p.z) < VIEW).map(e => e.e);
    if (n.length) m.n = n; if (gone.length) m.g = gone; if (ev.length) m.e = ev; m.u = u;
    if (p.dirty) {
      p.dirty = false;
      m.me = { hp: Math.floor(p.hp), mhp: p.mhp, mp: Math.floor(p.mp), mmp: p.mmp, lvl: p.lvl, xp: p.xp, need: xpFor(p.lvl), gold: p.gold, potions: p.potions, blade: p.blade, coat: p.coat, q: p.q, qn: p.qn, qon: p.qon, mount: p.mount, kills: p.kills, crown: p.crown };
    }
    if (this.time - (p.partyAt ?? -99) > 0.5) {
      p.partyAt = this.time;
      if (p.party) p.send({ t: 'party', m: p.party.map(o => [o.id, o.name, o.lvl, Math.ceil(o.hp / o.mhp * 100), Math.round(o.x), Math.round(o.z)]) });
      if (this.tide) { const T = this.tide; m.tide = { s: T.s, in: Math.max(0, Math.ceil(T.at - this.time)), light: T.light, wave: T.wave, left: T.left || 0 }; }
    }
    if (this.time - (p.rosterAt ?? -99) > 4) {
      p.rosterAt = this.time;
      const N = this.lamps; m.on = { night: N?.open ? [Math.max(0, Math.round((N.end - this.now()) / 1000)), N.lit, Math.floor(N.glow * 100), p.night === N.start ? p.lampGot : 0] : 0, spill: this.spill && !this.spill.dead ? [Math.round(this.spill.x), Math.round(this.spill.z), this.spill.lvl, this.spill.great ? 1 : 0] : 0, n: this.players.size, top: [...this.players.values()].sort((a, b) => b.lvl - a.lvl || b.xp - a.xp).slice(0, 12).map(o => [o.name, o.lvl]) };
    }
    p.send(m);
  }
}
