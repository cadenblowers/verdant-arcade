// The shared world on Cloudflare. One Durable Object runs one World, holds every
// player's connection, and keeps characters in its own small database.
import { DurableObject } from 'cloudflare:workers';
import { World, TICK, cleanName } from '../games/emberglyph/sim.js';
import { nightAt } from '../games/emberglyph/night.js';

const MAX_PLAYERS = 120, PER_ADDRESS = 20, IDLE = 15 * 60000, DAY = 864e5, GAG_AT = 3;

export class Realm extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS players (key TEXT PRIMARY KEY, name TEXT UNIQUE COLLATE NOCASE, data TEXT NOT NULL, seen INTEGER NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY, at INTEGER, who TEXT, about TEXT, key TEXT, said TEXT, by TEXT)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS notes (k TEXT PRIMARY KEY, v TEXT NOT NULL)'); // how far this week's Lantern Night has come
    this.sql.exec('CREATE INDEX IF NOT EXISTS reports_key ON reports (key, at)'); this.from = new Map();
    this.codes = new Map(); // short codes for moving a character to another device
    this.world = new World({
      onSave: (key, d) => this.save(key, d), top: () => this.top(), fast: () => this.fast(),
      night: nightAt, onNight: n => this.sql.exec("INSERT OR REPLACE INTO notes (k, v) VALUES ('night', ?)", JSON.stringify(n)),
      oldNight: () => { const r = this.sql.exec("SELECT v FROM notes WHERE k = 'night'").toArray()[0]; return r ? JSON.parse(r.v) : null; },
      onReport: r => { this.sql.exec('INSERT INTO reports (at, who, about, key, said, by) VALUES (?, ?, ?, ?, ?, ?)', Date.now(), r.from, r.about, r.key, JSON.stringify(r.said), r.by); for (const p of this.world.players.values()) if (p.key === r.key) p.gag = this.gagged(r.key); },
    });
    this.sockets = 0;
  }
  // Nobody is watching the chat, so three different players reporting someone within a day turns their chat off.
  gagged(key) { return this.sql.exec('SELECT COUNT(DISTINCT by) AS n FROM reports WHERE key = ? AND at > ?', key, Date.now() - DAY).one().n >= GAG_AT; }
  top() { // best characters of all time, looked up at most every five minutes, because it reads every character
    if (!this.best || Date.now() - this.best.at > 300000) this.best = { at: Date.now(), rows: this.sql.exec("SELECT name, json_extract(data, '$.lvl') AS l, json_extract(data, '$.kills') AS k FROM players WHERE l IS NOT NULL ORDER BY l DESC, json_extract(data, '$.xp') DESC LIMIT 20").toArray().map(r => [r.name, r.l, r.k || 0]) };
    return this.best.rows;
  }
  fast() { // best laps of Juno's course
    if (!this.laps || Date.now() - this.laps.at > 300000) this.laps = { at: Date.now(), rows: this.sql.exec("SELECT name, json_extract(data, '$.rb') AS s FROM players WHERE s > 0 ORDER BY s LIMIT 10").toArray().map(r => [r.name, r.s]) };
    return this.laps.rows;
  }
  newCode(key) {
    for (const [c, v] of this.codes) if (v.key === key || v.until < Date.now()) this.codes.delete(c);
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', c = [...crypto.getRandomValues(new Uint8Array(10))].map(b => abc[b & 31]).join('');
    this.codes.set(c, { key, until: Date.now() + 600000 }); return c;
  }
  // Hands the character behind a code to a new device's key. The old device loses it.
  claim(code, key) {
    const v = this.codes.get(code); if (!v || v.until < Date.now()) return null; this.codes.delete(code);
    for (const p of this.world.players.values()) if (p.key === v.key) { p.send({ t: 'bye', why: 'This character moved to another device.' }); this.world.leave(p.id); }
    if (this.sql.exec('SELECT 1 FROM players WHERE key = ?', key).toArray().length) return null;
    this.sql.exec('UPDATE players SET key = ? WHERE key = ?', key, v.key);
    return this.sql.exec('SELECT name FROM players WHERE key = ?', key).toArray()[0]?.name || null;
  }
  save(key, d) { this.sql.exec('UPDATE players SET data = ?, seen = ? WHERE key = ?', JSON.stringify(d), Date.now(), key); }

  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return Response.json({ online: this.world.players.size });
    if (this.sockets >= MAX_PLAYERS + 20) return new Response('full', { status: 503 });
    const ip = req.headers.get('CF-Connecting-IP') || '', mine = this.from.get(ip) || 0; if (mine >= PER_ADDRESS) return new Response('too many', { status: 429 });
    const [client, ws] = Object.values(new WebSocketPair());
    ws.accept(); this.sockets++; this.from.set(ip, mine + 1);
    let heard = Date.now(), tokens = 150; // someone who left the game open, or a script flooding it, uses up the free plan for everyone
    let id = null, key = null, coded = 0, joining = false, open = true;
    const send = m => { if (open) try { ws.send(JSON.stringify(m)); } catch { end(); } };
    const end = () => { if (!open) return; open = false; this.sockets--; clearTimeout(late); clearInterval(idle); const c = this.from.get(ip) - 1; if (c > 0) this.from.set(ip, c); else this.from.delete(ip); if (id) this.world.leave(id); id = null; try { ws.close(1000); } catch { /* already gone */ } if (!this.world.players.size) this.stop(); };
    const refuse = why => { send({ t: 'bye', why }); end(); };
    const late = setTimeout(() => { if (!id) end(); }, 10000);
    const idle = setInterval(() => { if (Date.now() - heard > IDLE) refuse('You were away for a while. Your character is saved.'); }, 30000);
    ws.addEventListener('close', end); ws.addEventListener('error', end);
    ws.addEventListener('message', async e => {
      const now = Date.now(); tokens = Math.min(150, tokens + (now - heard) * 0.03) - 1; heard = now; if (tokens < 0) return end();
      if (typeof e.data !== 'string' || e.data.length > 1000) return end();
      let m; try { m = JSON.parse(e.data); } catch { return end(); }
      if (id) { if (m?.t === 'code') { if (Date.now() - coded > 5000) { coded = Date.now(); send({ t: 'code', c: this.newCode(key) }); } return; } try { this.world.msg(id, m); } catch (err) { console.error(err); } return; }
      if (joining || m?.t !== 'hi') return; joining = true;
      let name = cleanName(m.name) || (m.code ? 'x' : null);
      if (!name || typeof m.key !== 'string' || !/^[0-9a-f]{48}$/.test(m.key)) return refuse('That name will not work. Try another.');
      if (this.world.players.size >= MAX_PLAYERS) return refuse('The world is full right now. Try again soon.');
      // Only a fingerprint of the secret key is stored.
      key = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(m.key)))].map(b => b.toString(16).padStart(2, '0')).join('');
      if (!open) return;
      if (m.code) { name = this.claim(String(m.code).toUpperCase(), key); if (!name) return refuse('That code is wrong or too old. Ask for a new one.'); }
      if (this.sql.exec('SELECT 1 FROM players WHERE name = ? AND key <> ?', name, key).toArray().length) return refuse(`${name} is taken. Try another name.`);
      const row = this.sql.exec('SELECT data FROM players WHERE key = ?', key).toArray()[0];
      this.sql.exec('INSERT INTO players (key, name, data, seen) VALUES (?, ?, ?, ?) ON CONFLICT (key) DO UPDATE SET name = excluded.name, seen = excluded.seen', key, name, row?.data || '{}', Date.now());
      id = this.world.join({ key, name, look: m.look, send, saved: row ? JSON.parse(row.data) : null });
      const me = this.world.players.get(id); if (me) me.gag = this.gagged(key);
      if (m.code) send({ t: 'you', n: name });
      clearTimeout(late); this.start();
    });
    return new Response(null, { status: 101, webSocket: client });
  }
  // The clock only runs while someone is here, so an empty world costs nothing.
  start() {
    if (this.timer) return; let last = Date.now();
    this.timer = setInterval(() => { let n = Math.min(5, Math.floor((Date.now() - last) / 1000 / TICK)); if (Date.now() - last > 2000) last = Date.now() - 100; while (n--) { try { this.world.tick(); } catch (e) { console.error(e); } last += TICK * 1000; } }, 50);
  }
  stop() { clearInterval(this.timer); this.timer = null; }
}

// Passes a request for the world to the one object that runs it, or returns null.
export function realmFetch(req, env) {
  const u = new URL(req.url);
  if (u.pathname !== '/realm') return null;
  const from = req.headers.get('Origin');
  if (from && new URL(from).host !== u.host) return new Response('Wrong site', { status: 403 });
  return env.REALM.get(env.REALM.idFromName('lanternrest')).fetch(req);
}
