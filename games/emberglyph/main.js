import { Renderer } from './render.js';
import { myLamps, wellLamps, roll, lantern, page, gate, rod, pet, person, beast, mob, prop, library, ladder, letter, bridge, petal, LOOKS, G, RING, BLOB } from './actors.js';
import { MAP, NPCS, HALF, BRIDGE_Z, riverX, riverDist, pathDist, regionAt, REGIONS, resolve, PORTALS, ROOMS, LIB_X, flooded, LANTERNS, GATES, PAGE_AT, CALL, HALDEN, canFish } from './world.js';
import { TALE, PAGES, scene, idle, after } from './story.js';
import { World, SKILLS, questAt, giver, KINDS, price, WALK, RIDE, TICK, cleanName, MAX_LVL, FISH, MEALS, MEDALS, medal } from './sim.js';
import { SLOTS, RARITY, describe, worth } from './items.js';
import { Music } from './music.js';
import { NIGHT, nightAt, nightWhen, span } from './night.js';

const $ = id => document.getElementById(id);
const el = (t, props = {}, ...kids) => { const e = Object.assign(document.createElement(t), props); e.append(...kids); return e; };
const store = { get(k) { try { return localStorage.getItem('va_ember_' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('va_ember_' + k, v); } catch { /* private mode */ } } };
const realm = document.querySelector('meta[name=realm]').content;
// Inside Verdant Arcade: the saves above follow the player's site account (js/data.js copies every va_ key),
// the score bar shows the xp earned this visit, and typing in chat needs an account, because accounts are 13 and over.
let earned = 0; const report = n => { earned += n; if (parent !== window) try { parent.postMessage({ va: 1, t: 'score', score: earned }, location.origin); } catch { /* not in the site */ } };
const account = () => { try { return JSON.parse(localStorage.getItem('va_account')); } catch { return null; } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

let R;
try { R = new Renderer($('world')); }
catch (e) { console.error(e); $('err').textContent = 'This browser cannot draw the world (it needs WebGL 2). Try an up-to-date Chrome, Edge, Firefox or Safari.'; $('play').disabled = true; throw e; }
$('world').addEventListener('webglcontextlost', () => location.reload());
const over = $('over'), pen = over.getContext('2d');
function fit() { R.resize(); const d = Math.min(devicePixelRatio || 1, 2); over.width = over.clientWidth * d; over.height = over.clientHeight * d; pen.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', fit); fit();

// ---------- state ----------
const ents = new Map();              // everything near us, by id
let link = null, myId = null, me = null, you = { x: 0, z: 4, dir: 2.6, walk: 0, moving: 0 }, clock = 0, skew = null;
let target = null, chasing = false, goal = null, dead = false, sentAt = 0, sent = { x: 0, z: 0, d: 0 }, place = '', roster = { n: 0, top: [] };
let bag = [], gear = [null, null, null], party = [], tide = null, asker = null, hush = store.get('hush') === '1';
let L = { tale: 0, end: 0, pages: 0, fish: [], big: [], rb: 0, lit: 0 }, logAt = 0; const lines = new Map(); // the story and the journal, and who is fishing
const cds = {}, floats = [], fx = [], bubbles = new Map(), muted = new Set();
const cds0 = i => Math.max(0, (cds[i] || 0) - clock);

// ---------- connection ----------
// Solo and online speak the same messages, so the rest of the game cannot tell them apart.
function solo(hello) {
  const w = new World({ onSave: (k, d) => store.set('solo', JSON.stringify(d)) });
  let saved = null; try { saved = JSON.parse(store.get('solo')); } catch { /* start fresh */ }
  const id = w.join({ key: 'me', ...hello, saved, send: m => got(m) });
  let last = performance.now();
  const timer = setInterval(() => { const now = performance.now(); let n = Math.min(5, Math.floor((now - last) / 1000 / TICK)); if (now - last > 2000) last = now - 100; while (n--) { w.tick(); last += TICK * 1000; } }, 50);
  const save = () => { const p = w.players.get(id); if (p) w.save(p); };
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', save);
  // For trying the later parts without playing up to them. Solo only.
  const skip = () => { const p = w.players.get(id); if (!p || p.dead) return; p.lvl = Math.max(12, p.lvl); p.crown = true; if (p.q < 6) Object.assign(p, { q: 6, qn: 0, qon: false }); p.blade = Math.max(5, p.blade); p.coat = Math.max(5, p.coat); p.potions = Math.max(10, p.potions); w.stats(p); p.hp = p.mhp; p.mp = p.mmp; p.x = -3.4; p.z = 3; p.mount = false; w.redraw(p); p.send({ t: 'pos', x: p.x, z: p.z, go: 1 }); w.save(p); };
  return { solo: true, skip, send: m => w.msg(id, m), close() { clearInterval(timer); save(); } };
}
const newKey = () => [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
function online(hello) {
  let key = store.get('key'); if (!key) { key = newKey(); store.set('key', key); }
  return new Promise((yes, no) => {
    const u = new URL(realm, location.href); u.protocol = u.protocol === 'http:' ? 'ws:' : 'wss:';
    const s = new WebSocket(u); let ready = false, why = '';
    const t = setTimeout(() => s.close(), 9000);
    s.onopen = () => s.send(JSON.stringify({ t: 'hi', key, ...hello }));
    s.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'bye') { why = m.why; s.close(); return; } if (m.t === 'hi' && !ready) { ready = true; clearTimeout(t); yes({ send: x => s.readyState === 1 && s.send(JSON.stringify(x)), close: () => s.close() }); } got(m); };
    s.onclose = () => { clearTimeout(t); if (!ready) no(new Error(why || 'The world is not answering. Try again in a moment.')); else lost(why, hello); };
  });
}
let retry = 0;
async function lost(why, hello) {
  if (why) return back(why);
  toast('Connection lost. Reconnecting…', 6000); ents.clear(); skew = null;
  while (retry++ < 6) { await new Promise(r => setTimeout(r, 800 * retry)); try { link = await online(hello); retry = 0; return toast('Back in the world.'); } catch { /* try again */ } }
  back('The connection dropped and would not come back.');
}
let myLog = false;
function back(why) { myLog = false; lines.clear(); party = []; tide = null; tideBar(); partyBars(); if (panel.open) panel.close(); retry = 0; link = null; me = null; myId = null; ents.clear(); $('game').hidden = true; $('title').hidden = false; nightTitle(); $('err').textContent = why; $('play').disabled = false; }

function got(m) {
  if (m.t === 's') return snap(m);
  if (m.t === 'hi') { myId = m.id; Object.assign(you, { x: m.x, z: m.z, moving: 0 }); sent = { x: m.x, z: m.z, d: 0 }; target = goal = null; place = ''; }
  else if (m.t === 'pos') { you.x = m.x; you.z = m.z; sent = { x: m.x, z: m.z, d: you.dir }; goal = null; if (m.go) { target = null; chasing = false; spot = null; sound('heal'); } if (m.back) { dead = false; target = null; } }
  else if (m.t === 'chat') { if (muted.has(m.n) || (hush && !m.p && m.id !== myId)) return; say(m.n, m.m, m.p ? 'group' : ''); bubbles.set(m.id, { m: m.m, t: clock + 5 }); }
  else if (m.t === 'sys') { say(null, m.m, m.big ? 'big' : 'sys'); if (m.big) toast(m.m, 4000); }
  else if (m.t === 'loot') { float(m.x, 1.6, m.z, `+${m.xp} xp`, '#c9a4ff', 1.3); float(m.x, 1.1, m.z, `+${m.gold} gold`, '#ffd98a', 1.3); report(m.xp); if (m.potion) say(null, 'You found a potion.', 'sys'); sound('coin'); }
  else if (m.t === 'done') { toast(`${m.title}${m.tale ? '.' : ' complete.'} +${m.xp} xp, +${m.gold} gold`, 3500); report(m.xp); sound('level'); }
  else if (m.t === 'gift') { const s = m.n > 1 ? `Day ${m.n} in a row` : 'Welcome back'; toast(`${s}. A gift: ${m.gold} gold and 2 potions`, 4500); say(null, `${s}. You found ${m.gold} gold and 2 potions by the well.${m.n % 7 ? ` Come back tomorrow for more.` : ' A week of visits earns a rare item too.'}`, 'big'); sound('coin'); }
  else if (m.t === 'bought') sound('coin');
  else if (m.t === 'bag') { bag = m.bag; gear = m.gear; if (panel.open && panelDraw) panelDraw(); }
  else if (m.t === 'item') { const it = m.it; say(null, m.full ? `Bag full. ${it.n} was sold for ${worth(it)} gold.` : `Found: ${it.n} (${RARITY[it.r].name.toLowerCase()})`, 'big'); if (!m.full) { $('bbag').classList.add('new'); if (it.r > 1) toast(it.n, 2600); } sound('coin'); }
  else if (m.t === 'party') { party = m.m; partyBars(); }
  else if (m.t === 'ask') { if (muted.has(m.n)) return; asker = m; $('ask').firstElementChild.textContent = `${m.n} wants you in their party`; $('ask').hidden = false; clearTimeout(askT); askT = setTimeout(() => $('ask').hidden = true, 20000); }
  else if (m.t === 'tide') { tide = null; tideBar(); }
  else if (m.t === 'log') { const was = L.tale, had = myLog; L = m; logAt = clock; myLog = true; taleHud(); const a = had && L.tale === was + 1 && after(was, L); if (a) play(a.who, a.lines, [{ label: 'Go on' }]); else if (panel.open && panelDraw) panelDraw(); }
  else if (m.t === 'page') { sound('level'); readPage(m.i); }
  else if (m.t === 'fish') { const f = FISH[m.i]; toast(`${f.name}, ${m.cm} cm`, 2600); say(null, `You caught a ${f.name.toLowerCase()}, ${m.cm} cm.${m.first ? ' That is a new kind.' : m.best ? ' Your biggest yet.' : ''}`, 'big'); sound('coin'); }
  else if (m.t === 'race') { toast(`${m.s.toFixed(1)} seconds${medal(m.s) ? `, ${medal(m.s).toLowerCase()}` : ''}${m.best ? '. Your best time' : ''}`, 4500); sound('level'); }
  else if (m.t === 'top') hall(m.rows, m.fast || []);
  else if (m.t === 'you') { $('myname').textContent = m.n; $('name').value = m.n; store.set('name', m.n); hello0.name = m.n; delete hello0.code; }
  else if (m.t === 'code') codePanel(m.c);
}
// ---------- Lantern Night, the weekly game night ----------
let nightAtT = 0;
function nightHud() { // in the corner while it is on, and for the hour before
  const b = $('night'), N = roster.night, next = nightAt(), soon = !link?.solo && !N && !next.on && next.start - Date.now() < 3600000; b.hidden = !N && !soon; if (b.hidden) return;
  b.firstElementChild.textContent = NIGHT.name; b.lastElementChild.textContent = soon ? `starts in ${span(next.start - Date.now())}` : N[1] >= 4 ? `all lit, ${span(N[0] * 1000)} left` : `${N[1]} of 4 lit, next ${N[2]}%`;
}
function nightTitle() { const n = nightAt(); $('when').textContent = n.on ? `${NIGHT.name} is on now, for ${span(n.end - Date.now())} more` : `${NIGHT.name}: ${nightWhen(n.start).replace(',', '')}`; }
function nightPanel() { open(() => { const n = nightAt(), N = link && roster.night;
  panel.replaceChildren(el('h2', { textContent: NIGHT.name }), para(n.on ? `On now, for ${span(n.end - Date.now())} more.` : `Next: ${nightWhen(n.start)}. That is in ${span(n.start - Date.now())}. It happens every week and lasts an hour.`),
    ...(N ? [para(`${N[1]} of 4 lanterns lit.${N[1] < 4 ? ` The next one is at ${N[2]}%.` : ''} ${N[3] ? `You have been paid for ${N[3]}.` : 'Help a little to be paid for every lantern.'}`)] : []),
    para('For one hour, everyone online lights four lanterns by the well together. Beating monsters, catching fish, riding laps and picking petals all add light. It works with one person and gets easier with friends.'),
    para('Each lantern pays xp, gold and potions, and the second and fourth add gear. Help a little and you are paid for all of them, even if you come late. There is a quarter more xp all hour, the Ink Tide and the Spill come more often, and the Great Spill rises in Bell Meadow for the last ten minutes.'),
    para('Your first night earns a small lantern that floats beside you for good, and four more nights add one each.', 'dim'),
    ...(link?.solo || realm === 'solo' ? [para('It happens in the online world, not when you play alone.', 'dim')] : []),
    el('a', { href: '/game-night/lantern-night.ics', target: '_blank', rel: 'noopener', textContent: 'Add it to your calendar' }), closeB()); }); panel.scrollTop = 0; }
$('when').onclick = nightPanel; $('night').onclick = nightPanel; nightTitle(); setInterval(() => { if (!$('title').hidden) nightTitle(); else if (link) nightHud(); }, 20000);
const SHOUTS = ['Hello!', 'Over here!', 'Thank you!', 'Help!', 'Follow me!', 'Well done!', 'Boss fight?', 'Goodbye!'];
let askT, hello0 = {};
$('yes').onclick = () => { if (asker) link?.send({ t: 'yes', g: asker.id }); $('ask').hidden = true; }; $('no').onclick = () => { $('ask').hidden = true; };
function partyBars() { $('party').replaceChildren(...party.filter(o => o[0] !== myId).map(([, n, l, hp]) => { const i = el('i'); i.style.transform = `scaleX(${hp / 100})`; return el('div', {}, `${n} ${l}`, el('div', { className: 'bar' }, i)); })); }
function tideBar() { const t = $('tide'); t.hidden = !tide; if (!tide) return; t.firstElementChild.textContent = tide.s === 'soon' ? `Ink Tide in ${tide.in} s` : `Well light ${tide.light}%\nWave ${tide.wave} of 3, ${tide.left} left`; t.querySelector('i').style.transform = `scaleX(${tide.light / 100})`; }
function snap(m) {
  const now = performance.now() / 1000, s = m.T - now; skew = skew === null ? s : s > skew ? s : skew + (s - skew) * .05;
  for (const n of m.n || []) { const o = ents.get(n.id); ents.set(n.id, Object.assign(o || { buf: [], hp: 100, walk: 0, moving: 0, swing: 0, born: clock }, n)); }
  for (const id of m.g || []) { ents.delete(id); if (target === id) target = null; }
  for (const [id, x, z, dir, act, hp] of m.u) { const e = ents.get(id); if (!e) continue; e.act = act; e.hp = hp; e.buf.push([m.T, x, z, dir]); if (e.buf.length > 12) e.buf.shift(); if (e.x === undefined) { e.x = x; e.z = z; e.dir = dir; } }
  if (m.me) { const was = me; me = m.me; if (me.hp <= 0) dead = true; else if (dead && me.hp > 0) dead = false; hud(was); }
  if (m.on) { roster = m.on; nightAtT = clock; nightHud(); } if (m.tide) { tide = m.tide; tideBar(); }
  for (const e of m.e || []) event(e);
}
const where = id => id === myId ? you : ents.get(id);
function event([k, id, a, b, c, d]) {
  if (k === 'pool') { fx.push({ k: 'warn', x: a, z: b, t: clock, d, r: c }); return sound('warn', { x: a, z: b }); }
  if (k === 'splash') { fx.push({ k: 'ring', x: a, z: b, t: clock, d: .45, r: c, c: [.7, .4, 1] }); for (let i = 0; i < 16; i++) fx.push({ k: 'bit', x: a, z: b, y: .1, vx: Math.random() * 6 - 3, vy: 3 + Math.random() * 3, vz: Math.random() * 6 - 3, t: clock, d: .8, g: 'QWERTY?&'[i % 8], c: [.75, .5, 1] }); return sound('hit', { x: a, z: b }); }
  if (k === 'dim') { sound('hit', { x: -3.4, z: 1.2 }); for (let i = 0; i < 8; i++) fx.push({ k: 'bit', x: -3.4, z: 1.2, y: 1, vx: Math.random() * 4 - 2, vy: 3, vz: Math.random() * 4 - 2, t: clock, d: .7, g: '*', c: [1, .7, .3] }); return; }
  if (k === 'lamp') { sound('level'); for (let i = 0; i < 30; i++) fx.push({ k: 'bit', x: -3.4 + Math.cos(i) * 2, z: 1.2 + Math.sin(i) * 2, y: .5, vx: 0, vy: 2.5, vz: 0, up: 1, t: clock + i * .03, d: 1.2, g: '*', c: [1, .7, .3] }); return; }
  if (k === 'line') { lines.set(id, { x: a, z: b, s: '', t: clock }); return sound('swing', { x: a, z: b }); }
  if (k === 'nib' || k === 'bite') { const f = lines.get(id); if (!f) return; f.s = k; f.t = clock; if (id === myId) { sound(k === 'bite' ? 'coin' : 'swing'); if (k === 'bite') try { navigator.vibrate?.(90); } catch { /* not allowed */ } } return; }
  if (k === 'reel') { lines.delete(id); return; }
  if (k === 'gate') { if (id === myId) sound('heal'); return; }
  const e = where(id);
  if (k === 'cast' && e) { if (id !== myId || a !== 0) e.swing = 1; if (a === 1) { const g = where(b); if (g) fx.push({ k: 'bolt', x: e.x, z: e.z, to: g, t: clock, d: .34, foe: id[0] === 'm' }); sound('bolt', e); } else if (a === 3) { fx.push({ k: 'ring', x: e.x, z: e.z, t: clock, d: .45, r: 3.6, c: [1, .55, .2] }); sound('swing', e); } else if (a === 2) { fx.push({ k: 'ring', x: e.x, z: e.z, t: clock, d: .8, r: 6, c: [.3, 1, .6] }); sound('heal', e); } else sound('swing', e); }
  else if (k === 'hit' && e) { const mine = id === myId; float(e.x, mine ? 2 : 1.7, e.z, (b ? '' : '') + a + (b ? '!' : ''), mine ? '#ff6b7d' : c === myId ? (b ? '#ffd23c' : '#fff') : '#8f95b3', b ? 1.5 : 1.1); e.flash = clock + .12; if (mine) { R.hurt = 1; if (!target && ents.has(c)) target = c; } for (let i = 0; i < 6; i++) fx.push({ k: 'bit', x: e.x, z: e.z, y: 1, vx: Math.random() * 4 - 2, vy: 2 + Math.random() * 2, vz: Math.random() * 4 - 2, t: clock, d: .5, g: '*+x\'"^'[i], c: mine ? [1, .3, .35] : [1, .85, .6] }); sound('hit', e); }
  else if (k === 'heal' && e) { if (a) float(e.x, 2, e.z, '+' + a, '#7dffb0', 1.2); for (let i = 0; i < 10; i++) fx.push({ k: 'bit', x: e.x + Math.random() - .5, z: e.z + Math.random() - .5, y: .2, vx: 0, vy: 2, vz: 0, up: 1, t: clock + i * .03, d: .8, g: '+', c: [.4, 1, .65] }); }
  else if (k === 'die' && e) { for (let i = 0; i < 26; i++) fx.push({ k: 'bit', x: e.x, z: e.z, y: .6 + Math.random(), vx: Math.random() * 5 - 2.5, vy: 1 + Math.random() * 3, vz: Math.random() * 5 - 2.5, t: clock, d: .9, g: 'Q08&a%c'[i % 7], c: e.k === 'blot' ? [.5, .4, 1] : e.k === 'wisp' ? [.4, .9, 1] : [.8, .8, .9] }); if (target === id) { target = null; } if (id === myId) { dead = true; sound('die'); } }
  else if (k === 'level' && e) { fx.push({ k: 'ring', x: e.x, z: e.z, t: clock, d: 1.2, r: 5, c: [1, .8, .3] }); for (let i = 0; i < 30; i++) fx.push({ k: 'bit', x: e.x + Math.cos(i) * .8, z: e.z + Math.sin(i) * .8, y: 0, vx: 0, vy: 2.5, vz: 0, up: 1, t: clock + i * .02, d: 1, g: '*', c: [1, .8, .35] }); if (id === myId) { toast(`Level ${a}`, 2500); const s = SKILLS.find(s => s.lvl === a); if (s) say(null, `You learned ${s.name}.`, 'big'); sound('level'); } }
  else if (k === 'warn' && e) { fx.push({ k: 'warn', x: e.x, z: e.z, t: clock, d: 1.5, r: a }); sound('warn', e); }
  else if (k === 'stomp' && e) { fx.push({ k: 'ring', x: e.x, z: e.z, t: clock, d: .5, r: a, c: [1, .35, .2] }); shake = calm ? 0 : .35; sound('die', e); }
  else if (k === 'pick') { sound('heal', e); if (id === myId) say(null, a === 'letter' ? 'You caught a loose letter.' : 'You picked a moonpetal.', 'sys'); }
  else if (k === 'emote' && e) bubbles.set(id, { m: SHOUTS[a], t: clock + 3 });
}
const float = (x, y, z, s, c, k = 1) => floats.push({ x: x + Math.random() * .6 - .3, y, z, s, c, k, t: clock });
let shake = 0;

// ---------- sound: a few small synthesised noises ----------
let ac, quiet = store.get('quiet') === '1';
function sound(k, e) {
  if (!ac || quiet || !siteSound.sfx) return; const far = e ? Math.hypot(e.x - you.x, e.z - you.z) : 0, v = .16 * Math.max(0, 1 - far / 16); if (v < .01) return;
  const t = ac.currentTime, tone = (f, f2, at, d, type = 'triangle', g = v) => { const o = ac.createOscillator(), q = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); o.frequency.exponentialRampToValueAtTime(f2, t + at + d); q.gain.setValueAtTime(g, t + at); q.gain.exponentialRampToValueAtTime(.0008, t + at + d); o.connect(q).connect(ac.destination); o.start(t + at); o.stop(t + at + d); };
  const hiss = (f, d, g = v) => { const s = ac.createBufferSource(), q = ac.createGain(), b = ac.createBiquadFilter(); s.buffer = noiseBuf; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f * .4, t + d); q.gain.setValueAtTime(g, t); q.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(q).connect(ac.destination); s.start(t, Math.random()); s.stop(t + d); };
  if (k === 'swing') hiss(2400, .14, v * .8); else if (k === 'hit') { hiss(900, .12, v * 1.6); tone(170, 60, 0, .12, 'square', v * .5); } else if (k === 'bolt') { tone(320, 1100, 0, .22, 'sawtooth', v * .4); hiss(1800, .3); }
  else if (k === 'coin') { tone(990, 990, 0, .08); tone(1320, 1320, .07, .16); } else if (k === 'heal') [523, 659, 784].forEach((f, i) => tone(f, f, i * .07, .25)); else if (k === 'level') [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, i * .09, .4)); else if (k === 'warn') tone(90, 180, 0, 1.2, 'sawtooth', v * .7); else if (k === 'die') { tone(200, 40, 0, .6, 'sawtooth', v * .8); hiss(400, .5, v * 1.5); }
}
// The site's own sound button counts too. It saves to va_audio, which this page hears about as it changes.
const readSite = () => { try { return parent === window ? null : JSON.parse(localStorage.getItem('va_audio')); } catch { return null; } };
let siteSound = readSite() || { sfx: 1, music: 1 };
const noMusic = () => store.get('nomusic') === '1' || !siteSound.music;
const music = new Music(noMusic());
addEventListener('storage', e => { if (e.key !== 'va_audio' || parent === window) return; siteSound = readSite() || { sfx: 1, music: 1 }; if (music.off !== noMusic()) music.toggle(); });
let noiseBuf;
function wake() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } ac.resume(); music.start(ac); } catch { /* no sound */ } }

// ---------- text on screen ----------
function say(who, text, cls = '') {
  const p = el('p', { className: cls }); if (who) p.append(el('b', { textContent: who }), ' ' + text); else p.textContent = text;
  $('log').append(p); while ($('log').children.length > 9) $('log').firstChild.remove(); setTimeout(() => p.classList.add('old'), 9000);
}
let toastT; function toast(s, ms = 2200) { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), ms); }
let placeT; function arrive(r) { if (r === place) return; place = r; $('place').children[0].textContent = REGIONS[r].name; $('place').children[1].textContent = REGIONS[r].sub; $('place').classList.add('on'); clearTimeout(placeT); placeT = setTimeout(() => $('place').classList.remove('on'), 2800); }
function hud(was) {
  const bar = (id, v) => { $(id).style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`; };
  $('lvl').textContent = 'level ' + me.lvl; bar('hp', me.hp / me.mhp); bar('mp', me.mp / me.mmp); bar('xp', me.lvl >= MAX_LVL ? 1 : me.xp / me.need);
  $('hpt').textContent = `${me.hp} / ${me.mhp}`; $('mpt').textContent = `${me.mp} / ${me.mmp}`; $('purse').textContent = `${me.gold} gold`;
  const q = questAt(me.q), done = me.qon && me.qn >= q.n; $('quest').className = done ? 'done' : '';
  $('quest').replaceChildren(el('b', { textContent: me.qon ? q.title : 'Speak with ' + giver(me.q).name }), me.qon ? (done ? 'Return to ' + giver(me.q).name : `${me.qn} of ${q.n}`) : giver(me.q).x > LIB_X ? 'Down the well' : 'In Lanternrest');
  taleHud(); $('dead').hidden = !dead; $('wakeat').textContent = you.x > LIB_X ? 'Waking up beside Ode' : 'Waking up in Lanternrest';
  if (!was && me.lvl === 1) say(null, matchMedia('(pointer:coarse)').matches ? 'Drag to walk. Tap Maren, by the well, for your first task.' : 'WASD to walk. Find Maren, by the well, and press F to talk.', 'big'); buttons();
  if ($('panel').open && panelDraw) panelDraw();
}
const people = () => L.end === 1 && L.tale > 10 ? [...NPCS, { ...HALDEN, x: .7, z: -5.2 }] : L.tale === 10 && L.beat ? [...NPCS, { ...HALDEN, x: 220, z: -31 }] : NPCS;
function taleHud() {
  const k = L.tale, T = TALE[k], b = $('tale'); b.hidden = !me || me.q < 1; if (b.hidden) return;
  const n = [3, 4, 5].filter(i => L.pages >> i & 1).length, all = PAGES.filter((q, i) => L.pages >> i & 1).length;
  b.replaceChildren(el('b', { textContent: T ? T.title : 'Journal' }), !T ? `${all} of 12 pages found` : k === 3 ? `${L.lit} of 4 lanterns lit` : k === 6 ? `${Math.min(2, L.fish.reduce((a, b) => a + b, 0))} of 2 fish` : k === 7 && !L.soup ? 'Get the soup from Pell' : k === 8 ? `${n} of 3 found` : k === 10 && !L.beat ? 'Beat the Unwriter first' : T.goal);
}
function nowLine() { // soup, race or meal, under your purse
  const gone = clock - logAt, R1 = L.race; $('now').textContent = R1 ? R1.i ? `Gate ${R1.i} of ${GATES.length}, ${(R1.s + gone).toFixed(1)} s` : 'Ride to gate 1' : L.soup ? `Soup: ${Math.max(0, Math.ceil(L.soup.in - gone))} s, ${L.soup.n} ${L.soup.n > 1 ? 'ladles' : 'ladle'}` : L.meal ? `${MEALS[L.meal.k].name}, ${Math.max(1, Math.ceil((L.meal.in - gone) / 60))} min` : '';
}
// ---------- skill buttons ----------
const BTN = [
  { i: 0, cls: 'slash', g: '/', k: '#ffb27a', name: 'Attack', key: 'Space' }, { i: 1, g: '*', k: '#ff8a3c', name: 'Bolt', key: '2' }, { i: 2, g: '+', k: '#7dffb0', name: 'Mend', key: '3' },
  { i: 3, g: '@', k: '#ffd23c', name: 'Cleave', key: '4' }, { i: 'p', g: 'u', k: '#ff6b9d', name: 'Potion', key: 'Q' }, { i: 'r', g: 'm', k: '#c9d0ff', name: 'Horse', key: 'R' },
];
const order = [1, 2, 3, 4, 0, 5]; // the attack button spans the corner
for (const j of order) { const b = BTN[j]; b.cool = el('i'); b.label = el('span', { textContent: b.name }); b.el = el('button', { type: 'button', className: b.cls || '', title: `${b.name} (${b.key})` }, el('b', { textContent: b.g }), b.label, b.cool); b.el.style.setProperty('--k', b.k); b.el.addEventListener('pointerdown', e => { e.preventDefault(); wake(); act(b.i); }); b.el.addEventListener('click', e => { if (e.detail === 0) act(b.i); }); $('skills').append(b.el); }
function buttons() { for (const b of BTN) { const s = SKILLS[b.i]; if (s) { const locked = me.lvl < s.lvl; b.el.disabled = locked || me.mp < s.mp; b.label.textContent = locked ? 'Level ' + s.lvl : b.name; } else if (b.i === 'p') { b.el.disabled = !me.potions; b.label.textContent = 'Potion ' + me.potions; } else b.el.classList.toggle('on', me.mount); } }

const foe = id => { const e = ents.get(id); return e && id[0] === 'm' ? e : null; };
const d2 = e => Math.hypot(e.x - you.x, e.z - you.z);
function nearest(max = 11, skip) { let b = null, bd = max; for (const [id, e] of ents) if (id[0] === 'm' && id !== skip && e.x !== undefined) { const d = d2(e); if (d < bd) { bd = d; b = id; } } return b; }
function act(i) {
  if (!me || dead) return;
  if (i === 'r') return link.send({ t: 'r' });
  if (i === 'p') { if (cds0('p') || me.hp >= me.mhp) return; cds.p = clock + 6; return link.send({ t: 'p' }); }
  const s = SKILLS[i]; if (me.lvl < s.lvl || me.mp < s.mp) return;
  if (i < 2 && !foe(target)) target = nearest();
  if (i === 0) { if (target) chasing = true; else if (!cds0(0)) { you.swing = 1; cds[0] = clock + s.cd; sound('swing'); } return; }
  if (cds0(i)) return;
  if (i === 1) { const g = foe(target); if (!g) return toast('Nothing in reach.', 900); if (d2(g) > s.range) { chasing = true; return toast('Getting closer…', 900); } you.dir = Math.atan2(g.x - you.x, g.z - you.z); chasing = true; }
  push(true); cds[i] = clock + s.cd; you.swing = 1; link.send({ t: 'a', s: i, g: i === 1 ? target : undefined });
}

// ---------- input ----------
const keys = new Set(), stick = { id: null, x: 0, y: 0, dx: 0, dy: 0, at: 0, far: false }, fingers = new Map(); let pinch = 0;
const typing = () => /INPUT/.test(document.activeElement?.tagName) || $('panel').open;
addEventListener('keydown', e => {
  if ($('game').hidden) return;
  if (e.key === 'Enter' && !typing()) { e.preventDefault(); if ($('msg').readOnly) chatPanel(); else $('msg').focus(); return; }
  if (e.key === 'Escape') { $('msg').blur(); target = null; chasing = false; }
  if (typing() || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase(); keys.add(k); wake();
  if (k.startsWith('arrow') || k === ' ' || k === 'tab') e.preventDefault();
  if (e.repeat && k !== ' ') return;
  if (k === ' ' || k === '1') act(0); else if (k === '2' || k === '3' || k === '4') act(+k - 1); else if (k === 'q') act('p'); else if (k === 'r') act('r'); else if (k === 'f' || k === 'e') talk(); else if (k === 'm') mapPanel(); else if (k === 'b' || k === 'i') bagPanel(); else if (k === 'tab') { target = nearest(14, target) || target; }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { keys.clear(); drop(); });
const drop = () => { stick.id = null; stick.dx = stick.dy = 0; $('stick').classList.remove('on'); };
const W = $('world');
W.addEventListener('pointerdown', e => {
  if ($('game').hidden) return; wake(); if (document.activeElement !== document.body) document.activeElement?.blur(); W.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size === 2) { drop(); const [a, b] = [...fingers.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]) / R.zoom; return; }
  Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, at: performance.now(), far: false, mouse: e.pointerType === 'mouse' });
});
W.addEventListener('pointermove', e => {
  if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size === 2) { const [a, b] = [...fingers.values()]; zoom(Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch); return; }
  if (e.pointerId !== stick.id) return;
  let x = e.clientX - stick.x, y = e.clientY - stick.y; const l = Math.hypot(x, y); if (l > 10) stick.far = true; if (!stick.far) return;
  if (l > 56) { if (l > 90) { stick.x += x * (1 - 90 / l); stick.y += y * (1 - 90 / l); } x *= 56 / l; y *= 56 / l; }
  stick.dx = x / 56; stick.dy = y / 56; const s = $('stick'); s.classList.add('on'); s.style.left = stick.x + 'px'; s.style.top = stick.y + 'px'; s.firstElementChild.style.transform = `translate(${x}px,${y}px)`;
});
const up = e => { fingers.delete(e.pointerId); if (e.pointerId !== stick.id) return; if (e.type === 'pointerup' && !stick.far) tap(e.clientX, e.clientY); drop(); };
W.addEventListener('pointerup', up); W.addEventListener('pointercancel', up);
W.addEventListener('wheel', e => zoom(R.zoom * (e.deltaY > 0 ? .92 : 1.08)), { passive: true });
let zoomT; function zoom(z) { R.zoom = Math.max(.7, Math.min(1.5, z)); clearTimeout(zoomT); zoomT = setTimeout(fit, 60); }
document.addEventListener('contextmenu', e => { if (e.target === W) e.preventDefault(); });

function tap(px, py) { // tap a monster to fight it, a person to talk, the ground to walk there
  if (!me || dead) return; let best = null, bd = 46;
  const check = (id, e, h) => { const [a, b] = R.project(e.x, h, e.z), d = Math.hypot(a - px, (b - py) * .75); if (d < bd) { bd = d; best = id; } };
  for (const [id, e] of ents) if (id !== myId && e.x !== undefined) check(id, e, KINDS[e.k]?.big ? 1.8 : .8);
  for (const n of people()) check(n.id, n, .9);
  goal = null; chasing = false;
  if (best?.[0] === 'm') { target = best; chasing = true; }
  else if (best?.[0] === 'n') { const n = people().find(q => q.id === best); if (d2(n) < 3.4) talk(n); else goal = { x: n.x, z: n.z + 1.6, npc: n }; }
  else if (best?.[0] === 'p') playerPanel(ents.get(best));
  else { const [x, z] = R.unproject(px, py), [a, b] = resolve(x, z); goal = { x: a, z: b, t: clock }; }
}

// ---------- panels ----------
let panelDraw = null; const panel = $('panel');
function open(draw) { panelDraw = draw; draw(); if (!panel.open) panel.showModal(); keys.clear(); drop(); }
panel.addEventListener('close', () => { if (panel.open) return; panelDraw = null; panel.replaceChildren(); }); panel.addEventListener('click', e => { if (e.target === panel) panel.close(); });
const btn = (t, f, cls = '', dis = false) => el('button', { type: 'button', textContent: t, className: cls, disabled: dis, onclick: f }), closeB = () => btn('Close', () => panel.close());
const para = (t, c = '') => el('p', { textContent: t, className: c });
const doors = () => PORTALS.filter(q => !q.need || me?.crown).map(q => ({ ...q, door: true }));
const fires = MAP.props.filter(p => p.t === 'fire'), missing = () => PAGE_AT.map((q, i) => q && !(L.pages >> i & 1) ? { ...q, page: i } : null).filter(Boolean);
function beside() { // the closest thing you can do something with
  if (lines.has(myId)) return { pull: lines.get(myId).s === 'bite', fish: true };
  const c = [...people().filter(n => n.key !== 'halden' || L.tale !== 10).map(q => [q, 3.5]), ...doors().map(q => [q, 2.8]), ...missing().map(q => [q, 2.6])];
  if (L.tale === 3 && me?.q) LANTERNS.forEach((q, i) => { if (i >= L.lit) c.push([{ ...q, lan: i }, 3]); }); if (L.tale === 10) c.push([{ ...CALL, call: true }, 4.5]);
  const n = c.filter(([q, r]) => d2(q) < r).sort((a, b) => d2(a[0]) - d2(b[0]))[0]?.[0]; if (n) return n;
  const f = fires.find(q => d2(q) < 2.8); if (f && L.fish.some(n => n)) return { ...f, cook: true };
  if (L.rod && me && !me.mount && !foe(target) && !dead && you.moving < .1 && canFish(you.x, you.z)) return { fish: true };
}
const label = n => n.fish ? n.pull ? 'Pull!' : lines.has(myId) ? 'Pull' : 'Fish here' : n.cook ? 'Cook at the fire' : n.page !== undefined ? 'Pick up the page' : n.lan !== undefined ? 'Light the lantern' : n.call ? 'Say his name' : n.door ? n.label : n.key === 'smith' && !taleFor(n) ? 'Trade with Tobb' : giver(me.q) === n && me.qon && me.qn >= questAt(me.q).n ? 'Collect your reward' : 'Talk to ' + n.name;
// ---------- conversations ----------
const taleFor = n => me?.q >= 1 && (L.tale === 7 ? n.key === (L.soup ? 'hermit' : 'fisher') : TALE[L.tale]?.at === n.key);
function play(who, list, acts, start = 0) { // one line per screen. A question shows its answer, then carries on
  let i = start, answer = null;
  open(() => {
    const one = answer ?? list[i], last = i >= list.length - 1, on = () => { answer = null; i++; panelDraw(); };
    const h = el('h2', { textContent: who }); if (typeof one !== 'string') return panel.replaceChildren(h, para('What do you say?', 'dim'), ...one.q.map(([q, a]) => btn(q, () => { answer = a; panelDraw(); }, 'go')));
    panel.replaceChildren(h, para(one, 'say'), ...(last ? acts.map(a => btn(a.label, () => { panel.close(); a.run?.(); }, 'go')) : [btn('Go on', on, 'go')]), ...(last && acts.length ? [] : [btn(last ? 'Goodbye' : 'Leave', () => panel.close())]));
  });
}
function tellTale(n) {
  const k = L.tale, s = scene(k, { fish: L.fish.reduce((a, b) => a + b, 0), at: n.key, spilt: L.spilt, beat: L.beat, end: L.end }); if (!s) return;
  if (s.word) return play(n.name, s.lines, [{ label: 'Lay out the pages', run: () => setTimeout(puzzle) }]);
  play(k === 10 ? L.beat ? 'Halden' : 'The passage' : n.name, s.lines, s.acts.map(a => ({ label: a.label, run: () => { push(true); link.send({ t: 'tale', k, c: a.c }); } })));
}
function puzzle() { let put = []; open(() => { if (L.tale !== 9) return panel.close(); panel.replaceChildren(el('h2', { textContent: 'Six pages' }), para('Tap them in order, from when he was youngest to when he was oldest.', 'dim'), ...[0, 1, 2, 3, 4, 5].map(i => btn('', () => { if (put.includes(i)) put = put.filter(q => q !== i); else put.push(i); panelDraw(); })).map((b, i) => { b.className = 'leaf'; b.ariaPressed = String(put.includes(i)); b.append(el('b', { textContent: PAGES[i].b[0] }), PAGES[i].b.slice(1), el('i', { textContent: put.includes(i) ? put.indexOf(i) + 1 : '' })); return b; }),
  el('p', { className: 'code', textContent: put.map(i => PAGES[i].b[0]).join('').padEnd(6, '_') }), btn('Read it to Ode', () => { push(true); link.send({ t: 'tale', k: 9, w: put.map(i => PAGES[i].b[0]).join('') }); put = []; panelDraw(); }, 'go', put.length < 6), closeB()); }); }
function readPage(i, from) { open(() => panel.replaceChildren(el('h2', { textContent: PAGES[i].t }), el('p', { className: 'paper', textContent: PAGES[i].b }), i < 6 && !from && L.tale < 9 ? para('The first letter is much bigger than the rest. It is in your journal now.', 'dim') : '', from ? btn('Back to the journal', journal) : '', closeB())); }
function journal() { open(() => { const T = TALE[L.tale], n = PAGES.filter((q, i) => L.pages >> i & 1).length;
  panel.replaceChildren(el('h2', { textContent: 'Journal' }), ...(me.q < 1 ? [para('Finish your first job for Maren, and then ask what else is wrong in Lanternrest.')] : T ? [el('h3', { textContent: T.title }), para(T.hint)] : [el('h3', { textContent: 'The Missing Name' }), para(L.end === 1 ? 'You wrote Halden back in. He lives in Lanternrest again, by the roll stone.' : 'You let Halden rest, and you keep his name safe.')]),
    el('h3', { textContent: `Lost pages: ${n} of 12` }), ...PAGES.map((q, i) => L.pages >> i & 1 ? btn(q.t, () => readPage(i, true)) : null).filter(Boolean), para(n < 12 ? 'Pages glow gold and drop letters. Look in corners, behind houses and far from the paths.' : 'You found them all.', 'dim'),
    el('h3', { textContent: `Fish: ${L.big.filter(b => b).length} of 8 kinds` }), ...FISH.map((f, i) => el('div', { className: 'row' }, el('span', { textContent: L.big[i] ? f.name : ['Something in the river', 'Something in the library', 'Something in the north of the river'][f.where] }), el('span', { textContent: L.big[i] ? `biggest ${L.big[i]} cm, you carry ${L.fish[i]}` : 'not caught yet' }))), para(L.rod ? 'Stand still beside water to fish. Cook what you catch at any campfire.' : 'Pell, by the bridge, has a spare rod.', 'dim'),
    el('h3', { textContent: "Juno's course" }), para(L.rb ? `Best lap: ${L.rb.toFixed(1)} s. ${medal(L.rb) || 'No'} medal.` : 'Not raced yet. Juno waits outside the south gate.'), para(MEDALS.map(m => `${m[0]}: ${m[1]} s`).join('. ') + '.', 'dim'), closeB()); }); }
$('tale').onclick = () => { if (me) journal(); };
function kitchen() { open(() => { const n = L.fish.reduce((a, b) => a + b, 0); panel.replaceChildren(el('h2', { textContent: 'Cook at the fire' }), para(`You carry ${n} fish. The cheapest ones go in the pan first.${L.meal ? ' A new meal replaces the last one.' : ''}`, 'dim'), ...MEALS.map((m, i) => btn(`${m.name}: ${m.fish} fish. ${m.desc}, ${m.for / 60} minutes.`, () => { push(true); link.send({ t: 'cook', i }); panel.close(); }, 'go', n < m.fish)), closeB()); }); }
function talk(n = beside()) {
  if (!n || !me) return;
  if (n.fish) { push(true); return link.send({ t: 'fish' }); }
  if (n.cook) return kitchen();
  if (n.page !== undefined) { push(true); return link.send({ t: 'read', i: n.page }); }
  if (n.lan !== undefined) { push(true); sound('heal'); return link.send({ t: 'lit', i: n.lan }); }
  if (n.call || (n.key === 'halden' && L.tale === 10)) return tellTale({ key: 'halden', name: 'Halden' });
  if (n.door) { push(true); return link.send({ t: 'go' }); }
  const job = n.key === 'smith' || giver(me.q) === n, cash = L.fish.reduce((a, c, i) => a + c * FISH[i].gold, 0), small = idle(n.key, { step: L.tale, end: L.end });
  if (taleFor(n) && !job && !(n.key === 'fisher' && cash && L.tale > 6)) return tellTale(n);
  if (taleFor(n)) return open(() => panel.replaceChildren(el('h2', { textContent: n.name }), para(small || 'What do you need?', 'say'), btn(`${TALE[L.tale].title}: ask about it`, () => tellTale(n), 'go'), job ? btn(n.key === 'smith' ? 'See what is for sale' : me.qon && me.qn >= questAt(me.q).n ? 'Collect your reward' : 'Ask about work', () => work(n), 'go') : btn(`Sell all your fish for ${cash} gold`, () => { link.send({ t: 'sellfish' }); panel.close(); }, 'go'), closeB()));
  if (n.key === 'fisher') return open(() => { const c = L.fish.reduce((a, c, i) => a + c * FISH[i].gold, 0); panel.replaceChildren(el('h2', { textContent: n.name }), para(small, 'say'), L.rod ? btn(c ? `Sell all your fish for ${c} gold` : 'You have no fish to sell', () => link.send({ t: 'sellfish' }), 'go', !c) : '', closeB()); });
  if (n.key === 'rider') return open(() => panel.replaceChildren(el('h2', { textContent: n.name }), para(small, 'say'), para(`${MEDALS.map(m => `${m[0]}: ${m[1]} s`).join('. ')}.${L.rb ? ` Your best: ${L.rb.toFixed(1)} s.` : ''}`, 'dim'), btn('Race the course', () => { push(true); link.send({ t: 'race' }); panel.close(); }, 'go'), btn('Best times', () => link.send({ t: 'top' })), closeB()));
  if (['hermit', 'lamplighter', 'halden'].includes(n.key)) return play(n.name, [small], []);
  work(n);
}
function work(n) {
  const later = () => panel.replaceChildren(el('h2', { textContent: n.name }), para(n.key === 'elder' ? 'I have nothing for you, but someone does. I hear a voice at the bottom of the well at night, reading aloud. Climb down and see who it is.' : 'Thank you. The books are quiet again. Maren may have work for you up in Lanternrest.'), closeB());
  if (n.key !== 'smith') open(() => { if (giver(me.q) !== n) return later(); const q = questAt(me.q), done = me.qon && me.qn >= q.n;
    panel.replaceChildren(el('h2', { textContent: done ? 'Well done' : q.title }), para(n.key === 'elder' ? 'Maren, elder of Lanternrest' : 'Ode, keeper of the Drowned Library', 'dim'), para(done ? `That is ${q.title.toLowerCase()} settled. Here is what I owe you.` : q.text), para(`Reward: ${q.xp} xp and ${q.gold} gold`, 'dim'),
      !me.qon ? btn('Take the job', () => { link.send({ t: 'q' }); panel.close(); }, 'go') : done ? btn('Collect the reward', () => { link.send({ t: 'q' }); }, 'go') : para(`Progress: ${me.qn} of ${q.n}`), closeB()); });
  else open(() => { const row = (i, name, desc, cost, full) => btn(full ? `${name}: ${full}` : `${name} for ${cost} gold. ${desc}`, () => link.send({ t: 'b', i }), 'go', !!full || me.gold < cost);
    panel.replaceChildren(el('h2', { textContent: "Tobb's forge" }), para(`You have ${me.gold} gold.`, 'dim'), row('blade', `Sharpen blade to +${me.blade + 1}`, 'Hits harder.', price.blade(me.blade), me.blade >= 10 && 'as sharp as it gets'), row('coat', `Stitch coat to +${me.coat + 1}`, 'More health, less pain.', price.coat(me.coat), me.coat >= 10 && 'as tough as it gets'), row('potion', 'Potion', `You carry ${me.potions}.`, price.potion, me.potions >= 20 && 'you can carry no more'), btn(`Sell from your bag (${bag.length})`, () => bagPanel(true), '', !bag.length), closeB()); });
}
function bagPanel(shop) { $('bbag').classList.remove('new'); open(() => {
  const line = (it, ...b) => { const d = el('div', { className: 'item' }, el('div', {}, el('b', { textContent: it.n }), `${RARITY[it.r].name} ${SLOTS[it.s].toLowerCase()}, level ${it.l}`, el('br'), describe(it)), ...b); d.style.setProperty('--c', RARITY[it.r].c); return d; };
  const plain = bag.filter(b => b.r === 0);
  panel.replaceChildren(el('h2', { textContent: shop ? 'Sell to Tobb' : 'Your bag' }), para(`${bag.length} of 20 spaces used. You have ${me.gold} gold.`, 'dim'),
    ...(shop ? [btn(`Sell everything plain for ${plain.reduce((a, b) => a + worth(b), 0)} gold`, () => link.send({ t: 'x', i: 'plain' }), 'go', !plain.length)] : [el('h3', { textContent: 'Wearing' }), ...gear.map((g, i) => g ? line(g) : para(`${SLOTS[i]}: nothing yet`, 'dim')), el('h3', { textContent: 'Carrying' })]),
    ...(bag.length ? [...bag].reverse().map(it => line(it, shop ? btn(`${worth(it)} gold`, () => link.send({ t: 'x', i: it.i })) : btn('Wear', () => { link.send({ t: 'w', i: it.i }); sound('coin'); }, 'go'))) : [para('Nothing here. Monsters drop gear now and then.', 'dim')]), closeB()); }); }
$('bbag').onclick = () => { if (me) bagPanel(); };
function hall(rows, fast) { open(() => panel.replaceChildren(el('h2', { textContent: 'Hall of fame' }), para(link.solo ? 'Just you for now.' : 'The best characters of all time.', 'dim'), ...rows.map(([n, l, k], i) => el('div', { className: 'row' }, el('span', { textContent: `${i + 1}. ${n}` }), el('span', { textContent: `level ${l}, ${k} beaten` }))), el('h3', { textContent: "Juno's course" }), ...(fast.length ? fast.slice(0, 10).map(([n, s], i) => el('div', { className: 'row' }, el('span', { textContent: `${i + 1}. ${n}` }), el('span', { textContent: `${s.toFixed(1)} s` }))) : [para('Nobody has finished a lap yet.', 'dim')]), closeB())); }
function codePanel(c) { open(() => panel.replaceChildren(el('h2', { textContent: 'Move your character' }), para('On the other device, open the game and choose "I have a character on another device". Then type this code. It works once, for 10 minutes.'), el('p', { className: 'code', textContent: c }), para('The character will leave this device when you do. Do not share the code: whoever types it gets your character.', 'dim'), closeB())); }
function playerPanel(e) { const mate = party.some(o => o[0] === e.id); open(() => panel.replaceChildren(el('h2', { textContent: e.n }), para(`Level ${e.l}${e.crown ? ', wears the antler crown' : ''}`, 'dim'), btn(mate ? 'Already in your party' : 'Invite to party', () => { link.send({ t: 'ask', g: e.id }); panel.close(); }, 'go', mate), btn('Report their chat', () => { link.send({ t: 'rep', g: e.id }); muted.add(e.n); panel.close(); }), btn(muted.has(e.n) ? 'Unmute' : 'Mute their chat', () => { muted.has(e.n) ? muted.delete(e.n) : muted.add(e.n); panel.close(); }), closeB())); }
function menu() { open(() => panel.replaceChildren(el('h2', { textContent: link.solo ? 'Playing alone' : `${roster.n} in the world` }), ...(link.solo ? [para('This world is running on your device. Your progress is saved in this browser.', 'dim')] : roster.top.map(([n, l]) => el('div', { className: 'row' }, el('span', { textContent: n }), el('span', { textContent: 'level ' + l })))),
  el('div', { className: 'shouts' }, ...SHOUTS.map((t, i) => btn(t, () => { link.send({ t: 'e', i }); panel.close(); }))),
  ...(link.solo && !me.crown && /[?&]test\b/.test(location.search) ? [btn('Skip ahead to the library, at level 12', () => { link.skip(); panel.close(); })] : []),
  btn(NIGHT.name, nightPanel), btn('Journal', journal), btn('Hall of fame', () => link.send({ t: 'top' })), ...(party.length ? [btn('Leave your party', () => { link.send({ t: 'quit' }); panel.close(); })] : []),
  btn(hush ? 'Turn world chat on' : 'Turn world chat off', () => { hush = !hush; store.set('hush', hush ? '1' : '0'); menu(); }),
  btn(quiet ? 'Turn sounds on' : 'Turn sounds off', () => { quiet = !quiet; store.set('quiet', quiet ? '1' : '0'); menu(); }), btn(music.off ? 'Turn music on' : 'Turn music off', () => { music.toggle(); store.set('nomusic', music.off ? '1' : '0'); menu(); }),
  ...(link.solo ? [] : [btn('Move character to another device', () => link.send({ t: 'code' }))]),
  para('Drag anywhere to walk, or tap the ground. Tap a monster to fight it, or a player to invite them. Pinch to zoom. Start a message with /p to talk to your party only. With a controller: left stick to walk, A to attack or talk, X bolt, Y mend, B cleave, RB potion, LB horse, right trigger for the next target, View for the map, Menu for this menu. With a keyboard: WASD, Space, 2 to 4, Q, R, F to talk, B for your bag, M for the map.', 'dim'),
  closeB())); }
let mapImg; const NAMED = [['fisher', 'Pell: fishing'], ['rider', 'Juno: races'], ['hermit', 'Hesper'], ['librarian', 'Ode']], MX = (v, u) => u ? (v - 164) * 4.3 : (v + HALF) / (HALF * 2) * 480, MZ = (v, u) => u ? (v + 67) * 4.3 : (v + HALF) / (HALF * 2) * 480;
function libraryMap() { open(() => { const N = 480, c = el('canvas', { width: N, height: 540 }), x = c.getContext('2d'), X = v => (v - 164) * 4.3, Z = v => (v + 67) * 4.3; x.fillStyle = '#080a14'; x.fillRect(0, 0, N, 540); x.font = '9px ui-monospace,Menlo,monospace';
  for (const m of ROOMS) for (let z = m[2] + 1; z < m[3]; z += 2) for (let a = m[0] + .6; a < m[1]; a += 1.5) { const w = flooded(a, z); x.fillStyle = w ? '#4f9fc4' : z < -34 ? '#9a78d8' : '#a98a5e'; x.fillText(w ? '~' : 'aenorst'[Math.floor(a * 3 + z * 5) % 7], X(a), Z(z)); }
  x.font = '700 22px "Sofia Sans Extra Condensed",sans-serif'; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = '#080a14'; x.fillStyle = '#fff'; for (const [t, a, b] of [['Way up', 220, 47], ['Reading room', 220, 16], ['West stacks', 181, 16], ['East stacks', 259, 16], ['Long Gallery', 220, -15], ['The Blank Room', 220, -48]]) { x.strokeText(t, X(a), Z(b)); x.fillText(t, X(a), Z(b)); }
  const dot = (a, b, f, r) => { x.fillStyle = f; x.strokeStyle = '#000'; x.lineWidth = 3; x.beginPath(); x.arc(X(a), Z(b), r, 0, 7); x.stroke(); x.fill(); }; const g = questSpot(); for (const [n, h] of NAMED) { x.font = '700 17px "Sofia Sans Extra Condensed",sans-serif'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = '#080a14'; x.fillStyle = '#ffe9b8'; const q = NPCS.find(p => p.key === n), M = you.x > LIB_X; if (M === q.x > LIB_X) { x.strokeText(h, MX(q.x, M), MZ(q.z, M)); x.fillText(h, MX(q.x, M), MZ(q.z, M)); } } const g2 = taleSpot(); if (g2) { x.strokeStyle = '#ffd98a'; x.lineWidth = 3; x.beginPath(); x.arc(MX(g2.x, you.x > LIB_X), MZ(g2.z, you.x > LIB_X), 16, 0, 7); x.stroke(); } if (g) { x.strokeStyle = '#ff8a3c'; x.lineWidth = 3; x.beginPath(); x.arc(X(g.x), Z(g.z), 11, 0, 7); x.stroke(); } for (const o of party) if (o[0] !== myId && o[4] > LIB_X) dot(o[4], o[5], '#5cc9a7', 6); dot(you.x, you.z, '#fff', 6);
  panel.replaceChildren(el('h2', { textContent: 'The Drowned Library' }), para('White dot: you. Green dots: your party. Orange ring: your job. Gold ring: the story.', 'dim'), c, closeB()); }); }
function mapPanel() { if (you.x > LIB_X) return libraryMap(); open(() => {
  const N = 480, c = el('canvas', { width: N, height: N }), x = c.getContext('2d'), P = v => (v + HALF) / (HALF * 2) * N;
  if (!mapImg) { mapImg = el('canvas', { width: N, height: N }); const m = mapImg.getContext('2d'); m.fillStyle = '#080a14'; m.fillRect(0, 0, N, N); m.font = '9px ui-monospace,Menlo,monospace';
    const col = { village: '#c98b54', meadow: '#3c8f70', briar: '#a83d72', wood: '#2f7f94', cairn: '#7d88a3', throne: '#e0a050' }, ch = { village: '.', meadow: '/\\', briar: 'Q0', wood: 'A^', cairn: '%n', throne: '@' };
    for (let j = 0; j < N; j += 9) for (let i = 0; i < N; i += 7) { const wx = i / N * HALF * 2 - HALF, wz = j / N * HALF * 2 - HALF, g = regionAt(wx, wz), s = ch[g]; const w = riverDist(wx, wz) < 3.5, pa = pathDist(wx, wz) < 1.8; m.fillStyle = w ? '#5a86e6' : pa ? '#8b7f86' : col[g]; m.fillText(w ? '~' : pa ? ':' : s[(i * 7 + j * 3) % s.length], i, j + 8); } 
    m.font = '700 22px "Sofia Sans Extra Condensed",sans-serif'; m.textAlign = 'center'; m.lineWidth = 5; m.strokeStyle = '#080a14'; m.fillStyle = '#fff'; for (const [t, a, b] of [['Lanternrest', 0, -14], ['Bell Meadow', 8, 62], ['Rosebriar', -74, 26], ['Hollow Wood', 84, 34], ['Cairnfield', -52, -66], ["The King's Ring", 0, -108]]) { m.strokeText(t, P(a), P(b)); m.fillText(t, P(a), P(b)); } }
  x.drawImage(mapImg, 0, 0); const dot = (a, b, f, r) => { x.fillStyle = f; x.strokeStyle = '#000'; x.lineWidth = 3; x.beginPath(); x.arc(P(a), P(b), r, 0, 7); x.stroke(); x.fill(); };
  const g = questSpot(); for (const [n, h] of NAMED) { x.font = '700 17px "Sofia Sans Extra Condensed",sans-serif'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = '#080a14'; x.fillStyle = '#ffe9b8'; const q = NPCS.find(p => p.key === n), M = you.x > LIB_X; if (M === q.x > LIB_X) { x.strokeText(h, MX(q.x, M), MZ(q.z, M)); x.fillText(h, MX(q.x, M), MZ(q.z, M)); } } const g2 = taleSpot(); if (g2) { x.strokeStyle = '#ffd98a'; x.lineWidth = 3; x.beginPath(); x.arc(MX(g2.x, you.x > LIB_X), MZ(g2.z, you.x > LIB_X), 16, 0, 7); x.stroke(); } if (g) { x.strokeStyle = '#ff8a3c'; x.lineWidth = 3; x.beginPath(); x.arc(P(g.x), P(g.z), 11, 0, 7); x.stroke(); } for (const o of party) if (o[0] !== myId && o[4] < LIB_X) dot(o[4], o[5], '#5cc9a7', 6); if (tide) dot(-3.4, 1.2, '#ff5a6a', 8); if (roster.spill) { const [a, b, l, big] = roster.spill, name = big ? 'The Great Spill' : 'The Spill'; dot(a, b, '#a06bff', 10); x.font = '700 20px "Sofia Sans Extra Condensed",sans-serif'; x.lineWidth = 4; x.strokeStyle = '#080a14'; x.fillStyle = '#d9c2ff'; x.strokeText(`${name}, level ${l}`, P(a), P(b) - 15); x.fillText(`${name}, level ${l}`, P(a), P(b) - 15); } dot(you.x, you.z, '#fff', 6);
  panel.replaceChildren(el('h2', { textContent: 'Map' }), para('White dot: you. Green dots: your party. Orange ring: your job. Gold ring: the story. Purple dot: the Spill, when it is about.', 'dim'), c, closeB()); }); }
$('bmap').onclick = mapPanel; $('bmenu').onclick = menu; $('quest').onclick = () => { if (!me) return; const q = questAt(me.q); open(() => panel.replaceChildren(el('h2', { textContent: me.qon ? q.title : 'No task yet' }), para(me.qon ? q.text : giver(me.q).x > LIB_X ? 'Someone is calling from the bottom of the well in Lanternrest. Stand beside it and climb down.' : 'Maren, the elder, is standing by the well in Lanternrest. Tap Maren to talk.'), closeB())); }; $('talk').onclick = () => talk();
$('say').addEventListener('submit', e => { e.preventDefault(); const v = $('msg').value.trim(); if (v && link) link.send({ t: 'c', m: v }); $('msg').value = ''; $('msg').blur(); });

let spot = null, spotAt = 0;
function taleSpot() { // where the story goes next. Hidden pages only get a rough place
  const k = L.tale, T = TALE[k]; if (!me || me.q < 1 || !T) return null; const under = you.x > LIB_X, go = p => !p ? null : (p.x > LIB_X) === under ? p : PORTALS[under ? 1 : 0];
  if (k === 3) return null; if (k === 8) { const l = missing().filter(q => q.page < 6).map(q => q.x > LIB_X && !me.crown ? null : { x: q.x + (q.page === 4 ? 6 : -6), z: q.z + 6 }).filter(Boolean).sort((a, b) => d2(go(a)) - d2(go(b))); return go(l[0]); }
  return go(k === 10 ? L.beat ? CALL : null : NPCS.find(n => n.key === (k === 7 && L.soup ? 'hermit' : T.at)));
}
function questSpot() { // the nearest place that moves the current quest along
  if (!me) return null;
  if (L.race) return GATES[L.race.i % GATES.length];
  if (tide?.s === 'on' && Math.hypot(you.x, you.z) < 70) { let b = null, bd = 1e9; for (const [id, e] of ents) if (id.startsWith('mt') && e.x !== undefined && d2(e) < bd) { bd = d2(e); b = e; } return b || { x: -3.4, z: 1.2 }; }
  if (clock - spotAt < 1 && spot) return spot; spotAt = clock; const q = questAt(me.q);
  const under = you.x > LIB_X, go = p => (p.x > LIB_X) === under ? p : PORTALS[under ? 1 : 0];
  if (!me.qon || me.qn >= q.n) return spot = go(giver(me.q)); if (q.kind === 'fish' || q.kind === 'race') return spot = go(NPCS.find(n => n.key === (q.kind === 'fish' ? 'fisher' : 'rider'))); const list = q.kind === 'petal' ? MAP.petals : q.kind === 'letter' ? MAP.letters : MAP.spawns.filter(s => q.kind === 'any' || s.kind === q.kind); let b = null, bd = 1e9; for (const s of list) { const d = d2(s); if (d < bd) { bd = d; b = s; } } return spot = go(b);
}

// ---------- controller ----------
let held = [], padOn = false, stickHeld = false;
function gamepad() {
  let g = null; try { g = [...navigator.getGamepads()].find(p => p?.connected); } catch { /* not supported */ }
  if (!g) { if (padOn) { padOn = false; stick.dx = stick.dy = 0; } return; }
  const now = g.buttons.map(b => b.pressed || b.value > .5), hit = i => now[i] && !held[i], live = !!link && !$('game').hidden;
  let x = g.axes[0] || 0, y = g.axes[1] || 0; if (Math.hypot(x, y) < .22) x = y = 0;
  x += (now[15] ? 1 : 0) - (now[14] ? 1 : 0); y += (now[13] ? 1 : 0) - (now[12] ? 1 : 0);
  if (now.some((v, i) => v && !held[i])) wake();
  if (panel.open || !live) { // move between buttons
    if (padOn) { padOn = false; stick.dx = stick.dy = 0; }
    const list = [...(panel.open ? panel : $('title')).querySelectorAll('button:not(:disabled):not([hidden])')], i = list.indexOf(document.activeElement), big = Math.max(Math.abs(x), Math.abs(y)) > .6;
    if (big && !stickHeld && list.length) { const e = list[i < 0 ? 0 : (i + ((Math.abs(y) > Math.abs(x) ? y : x) > 0 ? 1 : -1) + list.length) % list.length]; e.focus({ focusVisible: true }); e.scrollIntoView({ block: 'nearest' }); }
    stickHeld = big; if (hit(0)) (i >= 0 ? list[i] : panel.open ? list.find(b => b.className === 'go') || list[0] : $('play'))?.click(); else if (hit(1) && panel.open) panel.close(); else if (hit(9) && panel.open) panel.close();
  } else {
    if (x || y) { const l = Math.max(1, Math.hypot(x, y)); stick.dx = x / l; stick.dy = y / l; padOn = true; } else if (padOn) { padOn = false; stick.dx = stick.dy = 0; }
    if (hit(0)) { const n = beside(); if (n && !foe(target)) talk(n); else act(0); }
    if (hit(2)) act(1); if (hit(3)) act(2); if (hit(1)) act(3); if (hit(5)) act('p'); if (hit(4)) act('r'); if (hit(7)) { target = nearest(14, target) || target; }
    if (hit(8)) mapPanel(); if (hit(9)) menu();
  }
  held = now;
}

// ---------- every frame ----------
function push(force) { // tell the server where we are, a few times a second and only while it changes
  if (!link || dead) return; const moved = Math.hypot(you.x - sent.x, you.z - sent.z) > .02 || Math.abs(you.dir - sent.d) > .3;
  if (moved && (force || clock - sentAt > .15)) { sentAt = clock; sent = { x: you.x, z: you.z, d: you.dir }; link.send({ t: 'm', x: +you.x.toFixed(2), z: +you.z.toFixed(2), d: +you.dir.toFixed(2) }); }
}
const ease = (a, b, k) => a + (b - a) * k, turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
let still = 0;
function control(dt) {
  if (!me || dead) { you.moving = ease(you.moving, 0, .2); return; }
  const k = (...a) => a.some(q => keys.has(q)); let x = (k('d', 'arrowright') ? 1 : 0) - (k('a', 'arrowleft') ? 1 : 0) + stick.dx, z = (k('s', 'arrowdown') ? 1 : 0) - (k('w', 'arrowup') ? 1 : 0) + stick.dy;
  const manual = Math.hypot(x, z) > .15, g = foe(target); if (manual) goal = null; if (!g) chasing = false;
  let want = null, stop = .15; if (!manual && chasing && g) { want = g; stop = SKILLS[0].range * .8 + (KINDS[g.k].big ? 1.6 : 0); } else if (!manual && goal) want = goal;
  if (want) { const d = d2(want); if (d > stop) { x = (want.x - you.x) / d; z = (want.z - you.z) / d; } else { x = z = 0; if (want === goal) { if (goal.npc) talk(goal.npc); goal = null; } } }
  const l = Math.hypot(x, z), sp = (me.mount ? RIDE : WALK) * Math.min(1, l) * .98;
  if (l > .15) { const nx = you.x + x / l * sp * dt, nz = you.z + z / l * sp * dt, [a, b] = resolve(nx, nz); const went = Math.hypot(a - you.x, b - you.z);
    if (went < sp * dt * .25) still += dt; else still = 0; if (still > .8 && goal) { goal = null; still = 0; }
    you.x = a; you.z = b; you.dir = turn(you.dir, Math.atan2(x, z), 1 - Math.exp(-dt * 14)); you.moving = ease(you.moving, Math.min(1, l), .25); you.walk += went * (me.mount ? 1.55 : 2.5); }
  else { you.moving = ease(you.moving, 0, .25); }
  if (chasing && g && d2(g) < SKILLS[0].range + (KINDS[g.k].big ? 1.7 : .3) && !cds0(0)) { if (!manual) you.dir = Math.atan2(g.x - you.x, g.z - you.z); push(true); cds[0] = clock + SKILLS[0].cd + .02; you.swing = 1; link.send({ t: 'a', s: 0, g: target }); }
  push();
  const [px, pz] = [you.x, you.z]; { const g = regionAt(px, pz); arrive(g); music.mood(tide?.s === 'on' && g === 'village' ? 'tide' : g); }
  const n = beside(); $('talk').hidden = !n || panel.open; if (n) { $('talk').textContent = label(n); $('talk').classList.toggle('bite', !!n.pull); } nowLine();
}
function tween(e, t, dt) { // others are shown a moment in the past, gliding between known positions
  const b = e.buf; if (!b?.length) return; let i = b.length - 1; while (i > 0 && b[i - 1][0] > t) i--; const n = b[i], p = b[i - 1] || n, k = n === p ? 1 : Math.max(0, Math.min(1, (t - p[0]) / (n[0] - p[0]))); const ox = e.x, oz = e.z;
  if (Math.hypot(n[1] - p[1], n[2] - p[2]) > 6) { e.x = n[1]; e.z = n[2]; } else { e.x = p[1] + (n[1] - p[1]) * k; e.z = p[2] + (n[2] - p[2]) * k; }
  e.dir = turn(e.dir, n[3], 1 - Math.exp(-dt * 12)); const v = Math.hypot(e.x - ox, e.z - oz); e.moving = ease(e.moving, v / dt > .3 ? 1 : 0, .2); if (v < 2) e.walk += v * (e.act >= 4 ? 1.55 : 2.5);
}
const faces = {}, DRESS = {
  lamplighter: { cloak: [.95, .7, .25], coat: [.5, .42, .4], scale: .82, weapon: 0, lantern: 1 }, fisher: { cloak: [.2, .5, .55], coat: [.4, .55, .5], hat: 'brim', weapon: 0 }, hermit: { cloak: [.45, .3, .35], coat: [.6, .5, .5], hat: 'hood', weapon: 0 },
  rider: { cloak: [.9, .3, .3], coat: [.75, .7, .6], weapon: 0 }, halden: { cloak: [.35, .25, .6], coat: [.7, .68, .8], weapon: 0 } };
const HORSE = { c: [.62, .62, .7], hair: [1, 1, 1] };
function hero(e, t) { const c = LOOKS[e.look || 0]; if ((e.act || 0) === 9) return; if (e.pet) pet(R, e, t, e.pet); if (e.lamps) myLamps(R, e, t, e.lamps); if (e.ride) { beast(R, e, t, { ...HORSE, cloth: [c[0] * .35 + .1, c[1] * .35 + .1, c[2] * .6 + .3] }); } person(R, e, t, { cloak: c, weapon: 1 + (e.b || 0), crown: e.crown }); if (e.halo) for (let i = 0; i < 7; i++) { const a = t * .9 + i * .9; R.sprite(e.x + Math.cos(a) * .75, (e.ride ? 2.9 : 2.1) + Math.sin(a * 2) * .12, e.z + Math.sin(a) * .5, .28, G('written'[i]), [1, .85, .5], .9, 3); } }

let last = performance.now(), slow = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, Math.max(.001, (now - last) / 1000)); last = now; if (document.hidden) return; clock += dt; const t = clock;
  // Drop the drawing resolution on devices that cannot keep up.
  if (++frames > 60) { slow = ease(slow, dt, .04); if (slow > .03 && R.quality > .55) { R.quality -= .15; slow = .017; frames = 0; fit(); } }
  const live = !!link && !$('game').hidden;
  gamepad(); if (live) control(dt); else { you.x = Math.sin(t * .05) * 3; you.z = 4.2 + Math.cos(t * .04); you.dir = 2.4 + Math.sin(t * .3) * .3; }
  you.swing = Math.max(0, (you.swing || 0) - dt * 3.4); R.hurt = Math.max(0, R.hurt - dt * 2.5); shake = Math.max(0, shake - dt); R.grey = ease(R.grey, dead && live ? .85 : 0, .08);
  const cam = R.cam, k = live ? 1 - Math.exp(-dt * 9) : 1; if (Math.hypot(cam.x - you.x, cam.z - you.z) > 14) { cam.x = you.x; cam.z = you.z; } cam.x = ease(cam.x, you.x, k); cam.z = ease(cam.z, you.z + (live ? .3 : .5), k);
  const sx = shake * (Math.random() - .5) * .8; cam.x += sx;
  const hw = R.w / 2 / R.S + 5, hh = R.h / 2 / R.S / .7 + 7, seen = p => Math.abs(p.x - cam.x) < hw && p.z - cam.z > -hh && p.z - cam.z < hh;
  for (const p of MAP.props) if (seen(p)) { if (p.t === 'roll') roll(R, p, t, L.tale); else if (p.x > LIB_X) library(R, p, t); else prop(R, p, t); } if (live) for (const q of doors()) if (seen(q)) ladder(R, q.x, q.z + (q.need ? 0 : .6), t); if (seen({ x: riverX(BRIDGE_Z), z: BRIDGE_Z })) bridge(R, riverX(BRIDGE_Z), BRIDGE_Z);
  if (live) { LANTERNS.forEach((q, i) => { if (seen(q)) lantern(R, q, t, L.tale > 3 || (L.tale === 3 && i < L.lit)); }); for (const q of missing()) if (seen(q)) page(R, q, t); GATES.forEach((q, i) => { if (seen(q)) gate(R, q, t, L.race && L.race.i % GATES.length === i, i + 1); }); for (const [id, f] of lines) { const e = where(id); if (e?.x !== undefined) rod(R, e, f, t); } }
  if (live && roster.night && seen({ x: -3.4, z: 1.2 })) wellLamps(R, -3.4, 1.2, t, roster.night[1]);
  for (const n of people()) if (seen(n)) { const face = Math.hypot(you.x - n.x, you.z - n.z) < 5 ? Math.atan2(you.x - n.x, you.z - n.z) : n.dir; const nd = faces[n.id] = turn(faces[n.id] ?? n.dir, face, .06); person(R, { x: n.x, z: n.z, dir: nd }, t, DRESS[n.key] || n.key === 'librarian' ? { cloak: [.75, .55, .3], coat: [.45, .6, .62], hat: 'brim', weapon: 0, lantern: 1 } : n.key === 'elder' ? { cloak: [.5, .45, .85], coat: [.8, .8, .95], hat: 'hood', weapon: 0, lantern: 1 } : { coat: [.7, .45, .3], hat: 'brim', weapon: 0 }); }
  const st = skew === null ? 0 : now / 1000 + skew - .22;
  for (const [id, e] of ents) { if (id === myId) { you.look = e.look; you.b = e.b; you.crown = e.crown; you.halo = e.halo; you.pet = e.pet; you.lamps = e.lamps; continue; } if (e.k === 'letter') { letter(R, e, t); continue; } if (e.k === 'petal') { petal(R, e, t); continue; } tween(e, st, dt); e.swing = Math.max(0, e.swing - dt * 3.4); if (e.x === undefined || !seen(e)) continue;
    if (e.k === 'player') { e.ride = e.act >= 4 && e.act < 9; hero(e, t); R.pushers.push([e.x, e.z, .9]); } else { e.top = mob(R, e, t); if (e.k !== 'wisp' && you.x < LIB_X) R.pushers.push([e.x, e.z, KINDS[e.k].big ? 2.2 : .9]); if (e.flash > t) R.light(e.x, 1.4, e.z, 2.5, [2.4, 2.2, 2]); } }
  if (live ? myId : true) { you.ride = live ? me?.mount : true; if (!live) { you.look = look; } if (!dead) hero(you, t); R.pushers.unshift([you.x, you.z, you.ride ? 1.5 : 1]); R.light(you.x, 2, you.z + .6, 6.5, [.5, .47, .5]); }
  const T = foe(target); if (T && live) R.sprite(T.x, .03, T.z, (KINDS[T.k].big ? 5 : 2) + Math.sin(t * 5) * .1, RING, [1, .35, .35], .9, 3); if (goal && !goal.npc) R.sprite(goal.x, .03, goal.z, .8, RING, [.8, .9, 1], .6, 3);
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], q = (t - f.t) / f.d; if (q >= 1) { fx.splice(i, 1); continue; } if (q < 0) continue;
    if (f.k === 'bit') { const s = q * f.d; R.sprite(f.x + f.vx * s, Math.max(.05, f.y + f.vy * s - (f.up ? 0 : 6 * s * s)), f.z + f.vz * s, .34, G(f.g), f.c, 1 - q, 3); }
    else if (f.k === 'ring') { R.sprite(f.x, .04, f.z, f.r * 2 * Math.sqrt(q), RING, f.c, 1 - q, 3); for (let j = 0; j < 22; j++) { const a = j / 22 * 6.283 + q * 2, d = f.r * Math.sqrt(q) * .95; R.sprite(f.x + Math.cos(a) * d, .4, f.z + Math.sin(a) * d, .5, G('/\\*+'[j % 4]), f.c, 1 - q, 3); } R.light(f.x, 1, f.z, f.r * 1.6, f.c.map(v => v * (1 - q))); }
    else if (f.k === 'warn') { R.sprite(f.x, .03, f.z, f.r * 2, RING, [1, .25, .2], .9, 3); R.sprite(f.x, .03, f.z, f.r * 2 * q, RING, [1, .25, .2], .8, 3); R.sprite(f.x, .02, f.z, f.r * 2.6, BLOB, [.6, .08, .06], .5 + q * .4, 3); }
    else if (f.k === 'bolt') { const x = ease(f.x, f.to.x, q), z = ease(f.z, f.to.z, q), c = f.foe ? [.4, .9, 1] : [1, .55, .18]; for (let j = 0; j < 7; j++) { const b = Math.max(0, q - j * .05); R.sprite(ease(f.x, f.to.x, b), 1.2 + Math.sin(j * 9 + t * 30) * .08, ease(f.z, f.to.z, b), .6 - j * .06, G('*&+*x\'.'[j]), c, 1 - j * .12, 3); } R.sprite(x, 1.2, z, 2, BLOB, c, .8, 3); R.light(x, 1.2, z, 5, c); } }
  R.frame(t, you); cam.x -= sx; labels(t, live); if (live && me) for (const b of BTN) { const total = b.i === 'p' ? 6 : SKILLS[b.i]?.cd; if (total > 1) b.cool.style.transform = `scaleY(${cds0(b.i) / total})`; }
  window.ok = frames > 3;
}
function labels(t, live) {
  const w = over.clientWidth, h = over.clientHeight; pen.clearRect(0, 0, w, h); if (!live) return; pen.textAlign = 'center'; pen.lineJoin = 'round';
  const text = (s, x, y, c, size, bold = 700) => { pen.font = `${bold} ${size}px "Sofia Sans Extra Condensed","Roboto Condensed","Arial Narrow",sans-serif`; pen.lineWidth = 4; pen.strokeStyle = '#04050bd9'; pen.strokeText(s, x, y); pen.fillStyle = c; pen.fillText(s, x, y); };
  const plate = (e, y, name, c, hp) => { const [a, b] = R.project(e.x, y, e.z); if (a < -60 || a > w + 60 || b < -20 || b > h + 20) return; text(name, a, b - 8, c, 16); if (hp !== undefined && hp < 100) { pen.fillStyle = '#000b'; pen.fillRect(a - 24, b - 4, 48, 5); pen.fillStyle = '#e0405f'; pen.fillRect(a - 23, b - 3, 46 * hp / 100, 3); } };
  const bubble = (id, e, y) => { const q = bubbles.get(id); if (!q) return; if (q.t < t) return bubbles.delete(id); const [a, b] = R.project(e.x, y, e.z); pen.font = '500 17px "Sofia Sans Extra Condensed","Arial Narrow",sans-serif'; const lines = []; let l = ''; for (const s of q.m.split(' ')) { if (pen.measureText(l + s).width > 180) { lines.push(l); l = ''; } l += s + ' '; } lines.push(l); const bw = Math.max(...lines.map(s => pen.measureText(s).width)) + 14, bh = lines.length * 19 + 8; pen.fillStyle = '#0b0d18e6'; pen.beginPath(); pen.roundRect(a - bw / 2, b - bh - 26, bw, bh, 5); pen.fill(); pen.fillStyle = '#eef0ff'; lines.forEach((s, i) => pen.fillText(s, a, b - bh - 8 + i * 19)); };
  for (const n of people()) plate(n, n.key === 'lamplighter' ? 2 : 2.3, n.name, '#ffd98a');
  for (const [id, e] of ents) { if (id === myId || e.x === undefined || e.k === 'petal' || e.k === 'letter' || e.act === 9) continue; if (e.k === 'player') { const y = e.ride ? 3.1 : 2.25; plate(e, y, `${e.n}  ${e.l}`, party.some(o => o[0] === id) ? '#ffd98a' : '#8fe8cc', e.hp); bubble(id, e, y); } else if (id === target || e.hp < 100 || d2(e) < 9) { const gap = e.l - (me?.lvl || 1); plate(e, e.top || 2, `${e.n}  ${e.l}`, gap > 2 ? '#ff7a7a' : gap < -3 ? '#8f95b3' : '#f3e6d0', e.hp); } }
  bubble(myId, you, you.ride ? 3 : 2.1);
  for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i], q = (t - f.t) / 1.1; if (q >= 1) { floats.splice(i, 1); continue; } const [a, b] = R.project(f.x, f.y + q * .9, f.z); pen.globalAlpha = Math.min(1, 2 - q * 2); text(f.s, a, b, f.c, 20 * f.k); pen.globalAlpha = 1; }
  const arrow = (g, c1, c2, rr) => { const d = d2(g), [a, b] = R.project(g.x, 1, g.z); if (d > 6 && (a < 20 || a > w - 20 || b < 90 || b > h - 60)) { const an = Math.atan2((g.z - you.z) * .72, g.x - you.x), r = Math.min(w, h) * rr, [cx, cy] = R.project(you.x, .8, you.z), x = cx + Math.cos(an) * r, y = cy + Math.sin(an) * r; pen.save(); pen.translate(x, y); pen.rotate(an); pen.fillStyle = c1; pen.strokeStyle = '#000'; pen.lineWidth = 3; pen.beginPath(); pen.moveTo(11, 0); pen.lineTo(-7, -8); pen.lineTo(-3, 0); pen.lineTo(-7, 8); pen.closePath(); pen.stroke(); pen.fill(); pen.restore(); text(`${Math.round(d)} m`, x, y + 24, c2, 15); } }; const g = questSpot(), g2 = !L.race && taleSpot(); if (g && !dead && !L.soup) arrow(g, '#ff8a3c', '#ffb27a', .3); if (g2 && !dead) arrow(g2, '#ffd98a', '#ffe9b8', .4);
}

// ---------- title screen ----------
let look = Math.max(0, Math.min(5, +(store.get('look') ?? 0) || 0));
['Ember', 'Indigo', 'Rose', 'Teal', 'Gold', 'Violet'].forEach((n, i) => { const c = LOOKS[i].map(v => Math.round(v * 255)).join(' '), b = el('button', { type: 'button', title: n, ariaLabel: n + ' cloak', ariaPressed: String(i === look), onclick() { look = i; store.set('look', i); [...$('cloaks').children].forEach((q, j) => q.ariaPressed = String(j === i)); } }); b.style.setProperty('--c', `rgb(${c})`); $('cloaks').append(b); });
$('name').value = store.get('name') || (account() && cleanName(account().name)) || '';
if (!account()) { $('msg').readOnly = true; $('msg').placeholder = 'Quick chat'; $('msg').onclick = () => { $('msg').blur(); if (me) chatPanel(); }; }
function chatPanel() { open(() => panel.replaceChildren(el('h2', { textContent: 'Quick chat' }), para('Everyone near you sees these. To type your own messages, sign in to Verdant Arcade with a free account.', 'dim'), el('div', { className: 'shouts' }, ...SHOUTS.map((t, i) => btn(t, () => { link.send({ t: 'e', i }); panel.close(); }))), closeB())); } $('name').oninput = () => store.set('name', $('name').value);
async function begin(alone, code) {
  const name = cleanName($('name').value) || (code ? 'Traveller' : null); if (!name) { $('err').textContent = 'Pick a name with 2 to 14 letters or numbers.'; $('name').focus(); return; }
  wake(); $('err').textContent = ''; $('play').disabled = true;
  try { link = alone ? solo({ name, look }) : await online(hello0 = { name, look, code }); if (code) hello0.code = undefined; } catch (e) { if (code) store.set('key', oldKey); $('err').textContent = e.message; $('play').disabled = false; $('solo').hidden = false; return; }
  if (!code) $('myname').textContent = name; $('title').hidden = true; $('game').hidden = false; $('log').replaceChildren(); document.activeElement?.blur();
}
$('start').addEventListener('submit', e => { e.preventDefault(); begin(realm === 'solo'); }); $('solo').onclick = () => begin(true);
let oldKey = ''; $('code').hidden = realm === 'solo';
$('code').onclick = () => open(() => { const i = el('input', { id: 'movecode', maxLength: 12, autocomplete: 'off', placeholder: '10 letters and numbers', ariaLabel: 'Code from your other device' });
  panel.replaceChildren(el('h2', { textContent: 'Bring your character here' }), para('On your other device, open Menu and choose "Move character to another device". Type the code it shows.'), i,
    btn('Bring it here', () => { const c = i.value.trim(); if (!c) return i.focus(); panel.close(); oldKey = store.get('key') || ''; store.set('key', newKey()); begin(false, c); }, 'go'), para('Any character already on this device will be replaced.', 'dim'), closeB()); });
window.ember = { R, you, ents, get me() { return me; }, get link() { return link; }, get log() { return L; }, beside, taleSpot };
requestAnimationFrame(frame);
