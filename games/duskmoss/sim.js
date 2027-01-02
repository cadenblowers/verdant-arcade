// Game rules and physics. No drawing here, so it can also be tested without a browser.
(function (G) {
  const DT = 1 / 60, RUN = 6.6, GUP = 38, GDN = 50, VMAX = 17, VJ = 16.2, WJX = 7.6, WJY = 15.2, DASH = 15.5, DASHT = .19, HW = .24, HH = 1.06;
  const sgn = Math.sign, abs = Math.abs, max = Math.max, min = Math.min, clamp = (v, a, b) => max(a, min(b, v));
  class World {
    constructor(level, save) {
      const L = this.L = level; this.W = L.W; this.H = L.H; this.g = L.grid; this.t = 0; this.ev = []; this.relics = 0; this.totalRelics = L.ents.filter(e => e.t === 'relic').length; this.kills = 0; this.deaths = 0; this.key = false; this.hasDash = !!(save && save.dash); this.hasDbl = !!(save && save.dbl); this.won = false; this.stop = 0; this.rng = 12345;
      const st = L.ents.find(e => e.t === 'start'); this.cp = { x: st.x, y: st.y }; this.spawn();
      this.h = null; this.respawn(true);
    }
    rnd() { this.rng = (this.rng * 1103515245 + 12345) & 0x7fffffff; return this.rng / 0x7fffffff; }
    emit(n, x, y, d) { this.ev.push({ n, x, y, d }); }
    spawn() {
      const keep = this.ents || []; this.ents = this.L.ents.filter(e => e.t !== 'start').map((d, i) => {
        const o = keep[i]; if (o && ['relic', 'key', 'gate', 'checkpoint', 'chest', 'sign', 'lantern', 'mover', 'orb', 'lever'].includes(d.t)) return o; if (o && d.t === 'arena' && o.done) return o; if (o && d.t === 'door' && o.done) return o;
        const e = Object.assign({}, d, { i, hx: d.x, hy: d.y, vx: 0, vy: 0, dir: -1, st: 'idle', s: 0, inv: 0, dead: false });
        if (d.t === 'thornseed') { e.hp = 2; e.r = .42; e.fly = true; } if (d.t === 'mossback') { e.hp = 3; e.r = .45; } if (d.t === 'gloomcap') { e.hp = 2; e.r = .45; e.s = .8; } if (d.t === 'cinder') { e.hp = 2; e.r = .45; e.s = .6; } if (d.t === 'kilnguard') { e.hp = 5; e.r = .7; e.cy = 1.1; } if (d.t === 'shardwing') { e.hp = 2; e.r = .42; e.fly = true; e.s = 1; } if (d.t === 'pot' || d.t === 'crate') { e.hp = 1; } if (d.t === 'gate') e.shut = 1; if (d.t === 'door') e.shut = d.open ? 0 : 1;
        return e;
      }); this.shots = []; this.boss = null; this.extra = [];
    }
    respawn(first) { this.h = { x: this.cp.x, y: this.cp.y, vx: 0, vy: 0, dir: 1, hp: 5, ground: false, coy: 0, buf: 0, wall: 0, wallT: 0, lock: 0, dash: 0, dashCd: 0, airDash: true, airJump: true, atk: 0, atkK: 'a', atkQ: 0, combo: 0, hit: new Set(), inv: first ? 0 : 1, hurt: 0, dead: 0, anim: 'idle', at: 0, land: 0, wj: false, safe: { x: this.cp.x, y: this.cp.y }, drop: 0, step: 0, lift: 0 }; if (!first) this.spawn(); }
    // ---- collision ----
    cell(x, y) { const X = Math.floor(x), Y = Math.floor(y); if (X < 0 || X >= this.W) return '#'; if (Y < 0) return this.g[0][X] === '#' ? '#' : '.'; if (Y >= this.H) return '#'; return this.g[Y][X]; }
    solidAt(x, y) { const c = this.cell(x, y); if (c === '#') return true; if (c === '>' || c === '<') { const fx = x - Math.floor(x), fy = y - Math.floor(y), hi = c === '>' ? fx >= .5 : fx < .5; return hi || fy >= .5; } return false; }
    blockers() { return this._bl || (this._bl = this.ents.filter(e => (e.t === 'gate' || e.t === 'door') && e.shut > .35)); }
    solidBox(x, y, hw, hh) { // feet at y
      const x0 = x - hw, x1 = x + hw - 1e-4, y0 = y - hh, y1 = y - 1e-4; for (let yy = y0; ; yy = min(yy + .45, y1)) { for (let xx = x0; ; xx = min(xx + .45, x1)) { if (this.solidAt(xx, yy)) return true; if (xx >= x1) break; } if (yy >= y1) break; }
      for (const b of this.blockers()) if (x + hw > b.x - .3 && x - hw < b.x + .3 && y > b.y - 3 && y - hh < b.y) return true; return false;
    }
    moveX(o, dx, hw, hh, stepUp) {
      let n = Math.ceil(abs(dx) / .2) || 1, d = dx / n; for (let i = 0; i < n; i++) {
        if (!this.solidBox(o.x + d, o.y, hw, hh)) { o.x += d; continue; }
        if (stepUp) { let ok = false; for (let u = .1; u <= .56; u += .05) if (!this.solidBox(o.x + d, o.y - u, hw, hh)) { o.y -= u; o.step = (o.step || 0) + u; o.x += d; ok = true; break; } if (ok) continue; }
        for (let k = 0; k < 5; k++) { d /= 2; if (!this.solidBox(o.x + d, o.y, hw, hh)) o.x += d; } return true;
      } return false;
    }
    floorAt(o, y0, y1, hw) { // one-way platforms and movers between old and new feet height
      let best = null; for (let Y = Math.floor(y0 + 1e-3); Y <= Math.floor(y1); Y++) if (Y >= y0 - 1e-3 && Y <= y1) for (const xx of [o.x - hw, o.x, o.x + hw]) if (this.cell(xx, Y + .01) === '=') { best = { y: Y }; break; }
      for (const m of this.ents) if ((m.t === 'mover' || (m.t === 'crumble' && !m.gone)) && abs(m.x - o.x) < .95 + hw && m.y >= y0 - .25 && m.y <= y1 + .02) if (!best || m.y < best.y) best = { y: m.y, m }; return best;
    }
    moveY(o, dy, hw, hh, oneway) {
      let n = Math.ceil(abs(dy) / .2) || 1, d = dy / n; for (let i = 0; i < n; i++) {
        if (d > 0 && oneway) { const f = this.floorAt(o, o.y, o.y + d, hw); if (f) { o.y = f.y; o.on = f.m || null; return true; } }
        if (!this.solidBox(o.x, o.y + d, hw, hh)) { o.y += d; continue; } for (let k = 0; k < 6; k++) { d /= 2; if (!this.solidBox(o.x, o.y + d, hw, hh)) o.y += d; } if (dy > 0) o.y = Math.round(o.y * 2) / 2 - (abs(Math.round(o.y * 2) / 2 - o.y) < .04 ? 0 : Math.round(o.y * 2) / 2 - o.y); o.on = null; return true;
      } return false;
    }
    // ---- step ----
    step(I) {
      this._bl = null; if (this.stop > 0) { this.stop -= DT; if (I.jumpP) this.h.buf = .13; if (I.atkP) this.h.atkQ = .15; return; } this.t += this.won ? 0 : DT; this.movers(); this.hero(I); this.entities(); this.shotsStep(); this.bossStep();
    }
    movers() { for (const m of this.ents) if (m.t === 'mover') { const k = (1 - Math.cos(this.clock(m) * Math.PI * 2)) / 2, nx = m.hx + (m.x2 - m.hx) * k, ny = m.hy + (m.y2 - m.hy) * k; if (this.h.on === m && this.h.ground) { this.moveX(this.h, nx - m.x, HW, HH); this.h.y = ny; } m.x = nx; m.y = ny; } }
    clock(m) { m.c = (m.c || 0) + DT / m.p; return m.c; }
    hero(I) {
      const h = this.h; h.at += DT; h.step = max(0, h.step - DT * 5); if (h.dead) { h.dead += DT; h.anim = 'death'; if (!h.ground) { h.vy = min(VMAX, h.vy + GDN * DT); h.ground = this.moveY(h, h.vy * DT, HW, HH, true); } if (h.dead > 1.5) { this.deaths++; this.respawn(); this.emit('respawn', this.h.x, this.h.y); } return; }
      if (this.won) { I = { x: 0 }; } for (const k of ['coy', 'buf', 'lock', 'dashCd', 'inv', 'hurt', 'land', 'drop', 'atkQ', 'combo', 'wallT']) h[k] = max(0, h[k] - DT);
      if (I.jumpP) h.buf = h.ground ? .13 : .2; if (I.atkP) h.atkQ = .16; const wasG = h.ground;
      // dash
      if (I.dashP && this.hasDash && h.dashCd <= 0 && !h.hurt && (h.ground || h.airDash)) { h.dash = DASHT; h.dashCd = .42; h.airDash = h.ground; h.atk = 0; if (I.x) h.dir = sgn(I.x); if (h.wallT && !h.ground && !I.x) h.dir = -h.wall; h.at = 0; this.emit('dash', h.x, h.y - .5, h.dir); }
      if (h.dash > 0) { h.dash -= DT; h.vx = DASH * h.dir; h.vy = 0; if (this.moveX(h, h.vx * DT, HW, HH, h.ground)) h.dash = 0; if (h.dash <= 0) h.vx = RUN * h.dir; h.ground = h.ground && this.supported(h); if (!h.ground) h.on = null; h.anim = 'dash'; if (h.buf && h.ground) this.jump(h); this.touch(h); return; }
      // run
      const want = h.hurt ? 0 : ((h.lock || (h.wj && !I.x)) && h.ground === false ? null : I.x * RUN); if (want !== null) { const a = h.ground ? 75 : 48; h.vx += clamp(want - h.vx, -a * DT, a * DT); } if (I.x && !h.atk && !h.lock && !h.hurt) h.dir = sgn(I.x); if (h.atk && h.ground) h.vx *= .86;
      // wall
      h.wall = 0; if (!h.ground && !h.hurt) { const by = (s) => s && this.solidBox(h.x + s * .14, h.y - .25, HW, .5) && this.solidAt(h.x + s * (HW + .16), h.y - .8) ? s : 0, s = h.lock ? 0 : I.x ? by(sgn(I.x)) : h.wj ? by(1) || by(-1) : by(sgn(h.vx)); if (s) { h.wall = s; h.wallT = .24; h.wallS = s; h.wj = true; if (!I.x) h.dir = s; } }
      if (h.ground) h.wj = false; if (h.wall && h.buf && !h.hurt) { h.wallT = .24; }
      const slide = h.wall && h.vy > 0 && !h.atk; h.vy = min(slide ? 2.2 : VMAX, h.vy + (h.vy < 0 && (I.jump || h.lift > 0) ? GUP : h.vy < 0 ? GUP * 2.2 : GDN) * DT); h.lift = max(0, h.lift - DT);
      // jump
      if (h.buf && !h.hurt) { if (I.y > 0 && h.ground && (h.on || this.onPlat(h))) { h.drop = .22; h.buf = 0; h.ground = false; h.coy = 0; h.y += .06; h.on = null; } else if (h.ground || h.coy) this.jump(h); else if (h.wallT) { const up = I.x && sgn(I.x) === h.wallS; h.vx = -h.wallS * (up ? 4.4 : WJX); h.vy = -WJY; h.dir = -h.wallS; h.lock = up ? .08 : .16; h.lift = .3; h.wj = true; h.buf = 0; h.wallT = 0; h.atk = 0; h.airDash = h.airJump = true; this.emit('walljump', h.x + h.wallS * .3, h.y - .4, h.wallS); } else if (this.hasDbl && h.airJump && I.jumpP && !(h.vy > 0 && this.solidBox(h.x, h.y + .6, HW, .5))) { h.vy = -14; h.airJump = false; h.buf = 0; h.atk = 0; h.at = 0; this.emit('djump', h.x, h.y); } }
      if (this.moveX(h, h.vx * DT, HW, HH, h.ground)) h.vx = 0;
      const vy = h.vy; if (h.ground && h.vy >= 0) { // stay glued to steps going down
        h.vy = 2; const y0 = h.y; if (!this.moveY(h, .56, HW, HH, true)) { h.y = y0; h.ground = false; h.coy = .1; h.vy = 0; h.on = null; } else { if (h.y > y0 + .02) h.step -= h.y - y0; h.vy = 0; }
      } else if (this.moveY(h, h.vy * DT, HW, HH, h.vy > 0 && !h.drop)) { if (vy > 0) { h.ground = true; h.airDash = true; if (!wasG) { if (vy > 7) { h.land = .14; } this.emit('land', h.x, h.y, vy); } } h.vy = 0; }
      if (h.ground) { h.coy = .1; h.airJump = true; } if (h.wall) h.airJump = true;
      // attack
      if (h.atkQ && !h.atk && !h.hurt) { h.atkQ = 0; h.hit.clear(); if (!h.ground && I.y > 0) { h.atkK = 'air'; h.atk = .28; } else { h.atkK = h.combo && h.atkK === 'a' ? 'b' : 'a'; h.atk = .3; } h.atk0 = h.atk; h.combo = .55; if (h.ground && I.x) h.dir = sgn(I.x); if (slide) h.dir = -h.wall; this.emit('slash', h.x, h.y - .6, h.dir); }
      if (h.atk > 0) { const k = 1 - h.atk / h.atk0; if (k > .2 && k < .8) this.strike(h); h.atk = max(0, h.atk - DT); }
      // safe spot for water and spikes
      if (h.ground && !h.on && !h.hurt && this.solidAt(h.x - .7, h.y + .1) && this.solidAt(h.x + .7, h.y + .1) && !this.bad(h.x - 1, h.y) && !this.bad(h.x + 1, h.y)) h.safe = { x: h.x, y: h.y };
      this.touch(h); if (h.dead) return;
      const A = h.hurt ? 'hurt' : h.atk ? (h.atkK === 'air' ? 'attack_air' : 'attack_' + h.atkK) : slide ? 'wall_slide' : !h.ground ? (h.vy < 1.5 ? 'jump' : 'fall') : this.won ? 'lantern' : abs(h.vx) > .8 ? 'run' : h.land ? 'land' : 'idle'; if (A !== h.anim) { h.anim = A; h.at = 0; }
    }
    jump(h) { h.vy = -VJ + (h.on && h.on.vy < 0 ? h.on.vy : 0); h.ground = false; h.coy = 0; h.buf = 0; h.on = null; h.land = 0; if (h.dash > 0) { h.dash = 0; h.vx = DASH * .62 * h.dir; } h.at = 0; this.emit('jump', h.x, h.y); }
    onPlat(h) { return [h.x - HW, h.x, h.x + HW].some(x => this.cell(x, h.y + .05) === '=') && !this.solidBox(h.x, h.y + .1, HW, .2); }
    supported(h) { const o = { x: h.x, y: h.y }; return this.moveY(o, .1, HW, HH, true); }
    bad(x, y) { const c = this.cell(x, y - .3); return c === '^' || c === '~' || this.cell(x, y + .4) === '~'; }
    hurt(x, n = 1, hard) {
      const h = this.h; if (h.dead || this.won || (h.inv && !hard)) return; h.hp -= n; h.inv = 1.15; h.hurt = .24; h.atk = 0; h.dash = 0; h.vx = (h.x < x ? -1 : 1) * 6; h.vy = -7; h.ground = false; h.on = null; this.stop = .09; this.emit('hurt', h.x, h.y - .6);
      if (h.hp <= 0) { h.hp = 0; h.dead = .001; h.at = 0; h.vx = 0; this.emit('die', h.x, h.y - .6); } else if (hard) { h.x = h.safe.x; h.y = h.safe.y; h.vx = h.vy = 0; h.ground = true; h.inv = 1.4; this.emit('back', h.x, h.y); }
    }
    touch(h) {
      for (const [dx, dy] of [[-.15, -.12], [.15, -.12], [0, -.5]]) { const c = this.cell(h.x + dx, h.y + dy), fy = (h.y + dy) % 1; if ((c === '^' && fy > .45) || (c === '~' && fy > .35) || c === 'w') { this.emit(c === '^' ? 'spike' : 'splash', h.x, h.y); this.hurt(h.x - h.dir, 1, true); return; } }
      if (h.y > this.H - .2) this.hurt(h.x, 1, true);
    }
    strike(h) {
      const air = h.atkK === 'air', bx = air ? h.x + h.dir * .1 : h.x + h.dir * .75, by = air ? h.y + .05 : h.y - .6, rx = air ? .75 : .78, ry = air ? .75 : .72; let got = false;
      const near = (x, y, r) => abs(x - bx) < rx + r && abs(y - by) < ry + r;
      for (const e of this.ents.concat(this.extra)) {
        if (e.dead || h.hit.has(e) || !e.hp) continue; const cy = e.fly ? e.y : e.y - (e.cy || .4); if (!near(e.x, cy, e.r || .35)) continue; h.hit.add(e); if (e.inv > 0) { this.emit('clink', e.x, cy); got = true; continue; }
        e.hp--; got = true; this.emit('hit', e.x, cy, h.dir); if (e.hp <= 0) this.kill(e); else if (e.t === 'kilnguard') { e.inv = .15; e.fl = .12; } else { e.inv = e.t === 'mossback' ? .75 : .12; e.st = e.t === 'mossback' ? 'hide' : 'hit'; e.s = e.t === 'mossback' ? .75 : .22; e.vx = h.dir * 4; }
      }
      for (const e of this.ents) if (e.t === 'lever' && !e.opened && near(e.x, e.y - .4, .4)) { e.opened = true; got = true; this.emit('lever', e.x, e.y - .5); for (const g of this.ents) if (g.t === 'gate' && g.need === 'lever') { g.opened = true; this.emit('gate', g.x, g.y - 1.5); } }
      const b = this.boss; if (b && !b.dead && !h.hit.has(b) && b.st !== 'rise') for (const t of this.bossBoxes(b)) if (near(t.x, t.y, t.r)) { h.hit.add(b); b.hp--; b.flash = .12; got = true; this.emit('hit', clamp(bx, t.x - t.r, t.x + t.r), clamp(by, t.y - t.r, t.y + t.r), h.dir); if (b.hp <= 0) this.bossDie(b); else if (b.hp === b.max / 2 && b.kind !== 'thorn') { this.extra.push({ t: 'orb', i: 99, x: b.hx, y: b.fy - .8, inv: 0 }); this.emit('heal', b.hx, b.fy - .8); } break; }
      for (const s of this.shots) if (!s.dead && s.k !== 'wave' && s.k !== 'rock' && near(s.x, s.y, .3)) { s.dead = true; got = true; this.emit('clink', s.x, s.y); }
      if (got) { this.stop = max(this.stop, .045); if (!air) h.vx -= h.dir * 2.5; }
      if (air && !h.pogo) { let sp = got; if (!sp) for (const dx of [-.3, 0, .3]) for (const dy of [.1, .5]) if (this.cell(h.x + dx, h.y + dy) === '^') sp = true; if (sp) { h.vy = -12.5; h.lift = .18; h.airDash = h.airJump = true; h.pogo = true; this.emit('pogo', h.x, h.y); } } if (!air || h.ground) h.pogo = false; if (air && h.atk < .05) h.pogo = false;
    }
    kill(e) { e.dead = true; e.deadT = 0; if (e.t === 'pot' || e.t === 'crate') { this.emit('smash', e.x, e.y - .4); return; } this.kills++; this.emit('kill', e.x, e.fly ? e.y : e.y - .4, e.t); }
    heroHit(x, y, r) { const h = this.h; return abs(h.x - x) < r + HW && abs(h.y - .55 - y) < r + .48; }
    entities() {
      const h = this.h; for (const e of this.ents.concat(this.extra)) {
        if (e.dead) { e.deadT += DT; continue; } e.inv = max(0, e.inv - DT); const dx = h.x - e.x, far = abs(dx) > 16;
        switch (e.t) {
          case 'relic': if (!e.got && this.heroHit(e.x, e.y, .32)) { e.got = true; this.relics++; this.emit('relic', e.x, e.y); } break;
          case 'orb': if (!e.got && h.hp < 5 && this.heroHit(e.x, e.y, .35)) { e.got = true; h.hp++; this.emit('heal', e.x, e.y); } break;
          case 'key': if (!e.got && this.heroHit(e.x, e.y, .4)) { e.got = true; this.key = true; this.emit('key', e.x, e.y); } break;
          case 'gate': if (!e.opened && abs(dx) < 1.6 && abs(h.y - e.y) < 3) { if (this.key && e.need === 'key') { e.opened = true; this.emit('gate', e.x, e.y - 1.5); } else if (!e.told) { e.told = 1; this.emit('say', e.x, e.y, e.need === 'lever' ? 'The gate is shut. A lever in this hall must open it.' : 'The gate is locked. There must be a key nearby, somewhere high.'); } } if (abs(dx) > 5) e.told = 0; if (e.opened) e.shut = max(0, e.shut - DT * .9); break;
          case 'door': { const want = e.done ? 0 : this.boss && !this.boss.dead ? 1 : e.open ? 0 : 1; e.shut = clamp(e.shut + sgn(want - e.shut) * DT * 2.4, 0, 1); break; }
          case 'checkpoint': if (abs(dx) < .9 && abs(h.y - e.y) < 1.5 && h.ground) { if (!e.lit || (h.hp < 5 && !e.rest)) { if (!e.lit) this.emit('checkpoint', e.x, e.y - 1); else this.emit('heal', h.x, h.y - .6); e.lit = true; e.rest = true; h.hp = 5; this.cp = { x: e.x, y: e.y }; this.cpN = e.i; } } else if (abs(dx) > 8) e.rest = false; break;
          case 'chest': if (!e.opened && abs(dx) < .9 && abs(h.y - e.y) < 1.2 && h.ground) { e.opened = true; if (e.gives === 'dbl') this.hasDbl = true; else this.hasDash = true; this.emit(e.gives === 'dbl' ? 'dblget' : 'dashget', e.x, e.y - 1); } break;
          case 'sign': e.near = abs(dx) < 1.5 && abs(h.y - e.y) < 2; break;
          case 'arena': if (!this.boss && !e.done && h.x > e.x0 + 2.2 && h.x < e.x1 - 1) { const K = e.kind || 'thorn', HP = { thorn: 22, kiln: 28, guardian: 36 }[K]; this.boss = { kind: K, x: K === 'guardian' ? e.x : e.x + (K === 'kiln' ? 6 : 4), y: K === 'guardian' ? e.y - 2 : e.y - 9, h: 9, f: [{ x: e.x - 4, y: e.y - .8, st: 'rest', s: 0 }, { x: e.x + 4, y: e.y - .8, st: 'rest', s: 0 }], hx: e.x, hp: HP, max: HP, st: 'rise', s: 0, dir: -1, n: 0, x0: e.x0 + 1.6, x1: e.x1 - 1.6, fy: e.y, flash: 0, ar: e }; this.emit('bossstart', e.x, e.y - 9); } break;
          case 'lantern': if (!this.won && abs(dx) < 1.1 && abs(h.y - e.y) < 1.5 && h.ground) { this.won = true; h.dir = 1; this.emit('win', e.x, e.y - 1); } break;
          case 'thornseed': { if (far) break; e.s -= DT; const hy = h.y - .55, d = Math.hypot(dx, hy - e.y); if (e.st === 'idle') { const tx = e.hx + Math.sin(this.t * .9 + e.i) * 1.2, ty = e.hy + Math.sin(this.t * 1.7 + e.i) * .25; e.vx += ((tx - e.x) * 2 - e.vx) * .06; e.vy += ((ty - e.y) * 2 - e.vy) * .06; if (abs(dx) > .1) e.dir = sgn(dx); if (d < 5.5 && e.s <= 0 && !h.dead) { e.st = 'aim'; e.s = .5; this.emit('aim', e.x, e.y); } } else if (e.st === 'aim') { e.vx *= .9; e.vy *= .9; e.dir = sgn(dx) || 1; if (e.s <= 0) { const k = 6.6 / (d || 1); e.vx = dx * k; e.vy = (hy - e.y) * k; e.st = 'rush'; e.s = .6; } } else if (e.st === 'rush') { if (e.s <= 0) { e.st = 'idle'; e.s = 1.3; } } else if (e.st === 'hit') { e.vx *= .9; e.vy *= .9; if (e.s <= 0) { e.st = 'idle'; e.s = .5; } } this.fly(e); if (this.heroHit(e.x, e.y, .3)) this.hurt(e.x); break; }
          case 'mossback': { if (far) break; e.s -= DT; if (e.st === 'hide') { e.vx *= .88; if (e.s <= 0) { e.st = 'idle'; e.dir = sgn(dx) || e.dir; } } else e.vx = e.dir * 1.25; const o = { x: e.x, y: e.y }; if (this.moveX(o, e.vx * DT, .42, .6) || (!this.solidAt(o.x + sgn(e.vx) * .5, e.y + .1))) { if (e.st !== 'hide') e.dir *= -1; } else e.x = o.x; if (this.heroHit(e.x, e.y - .35, .33)) this.hurt(e.x); break; }
          case 'crumble': if (e.gone) { if ((e.s -= DT) <= 0 && !(abs(h.x - e.x) < 1.3 && h.y > e.y - .1 && h.y < e.y + 1.3)) { e.gone = false; e.s = 0; } } else if (e.s > 0) { if ((e.s -= DT) <= 0) { e.gone = true; e.s = 2.4; this.emit('crumble', e.x, e.y); } } else if (h.on === e && h.ground) { e.s = .6; this.emit('crack', e.x, e.y); } break;
          case 'bounce': { const top = e.y - 1.72; e.sq = max(0, (e.sq || 0) - DT * 3); if (h.vy > 0 && abs(dx) < .95 && h.y >= top - .05 && h.y <= top + .5 && !h.dead) { h.y = top; h.vy = -22; h.lift = .6; h.ground = false; h.airDash = h.airJump = true; h.atk = 0; h.at = 0; e.sq = 1; this.emit('bounce', e.x, top); } break; }
          case 'steam': { e.c = ((e.c === undefined ? (e.o || 0) : e.c) + DT) % 3; const on = e.c > 1.9; if (on && !e.on && !far) this.emit('steam', e.x, e.y); e.on = on; if (on && abs(dx) < .36 + HW && h.y > e.y - 2.9 && h.y <= e.y + .1) this.hurt(e.x); break; }
          case 'cinder': { if (far) break; e.s -= DT; if (e.st === 'hit') { if (e.s <= 0) { e.st = 'idle'; e.s = .5; } } else if (e.st === 'idle') { if (abs(dx) > .1) e.dir = sgn(dx); if (e.s <= 0) { e.st = 'hop'; e.s = .67; if (abs(dx) > 8 || abs(h.y - e.y) > 4) e.dir = this.rnd() > .5 ? 1 : -1; } } else { const k = 1 - e.s / .67; if (k > .2 && k < .75) { const o = { x: e.x, y: e.y }; if (this.solidAt(o.x + e.dir * .5, e.y + .1) && !this.moveX(o, e.dir * 4.6 * DT, .4, .6)) e.x = o.x; } if (e.s <= 0) { e.st = 'idle'; e.s = .55; } } e.up = e.st === 'hop' ? Math.sin(clamp(1 - e.s / .67, 0, 1) * Math.PI) * .45 : 0; if (this.heroHit(e.x, e.y - .4 - e.up, .32)) this.hurt(e.x); break; }
          case 'kilnguard': { if (far) break; e.s -= DT; e.fl = max(0, (e.fl || 0) - DT); if (e.st === 'swing') { const k = .8 - e.s; if (k > .36 && k < .56 && dx * e.dir > -.3 && dx * e.dir < 1.75 && abs(h.y - e.y) < 1.5) this.hurt(e.x); if (!e.did && k > .42) { e.did = true; this.emit('thud', e.x + e.dir * 1.3, e.y - .2); } if (e.s <= 0) { e.st = 'idle'; e.s = .8; } } else { const near = abs(dx) < 6 && abs(h.y - e.y) < 3; if (near) e.dir = sgn(dx) || e.dir; if (e.s <= 0 && abs(dx) < 1.9 && abs(h.y - e.y) < 1.6 && !h.dead) { e.st = 'swing'; e.s = .8; e.did = false; this.emit('aim', e.x, e.y - 1); } else if (e.s <= 0 || !near) { const o = { x: e.x, y: e.y }; if (abs(dx) > 1.2 || !near) { if (this.moveX(o, e.dir * 1.3 * DT, .5, 1.6) || !this.solidAt(o.x + e.dir * .6, e.y + .1)) { if (!near) e.dir *= -1; } else { e.x = o.x; e.wk = (e.wk || 0) + DT; } } } } if (this.heroHit(e.x, e.y - .9, .42)) this.hurt(e.x); break; }
          case 'shardwing': { if (far) break; e.s -= DT; const hy = h.y - .55; if (e.st === 'hit') { e.vx *= .9; e.vy *= .9; if (e.s <= 0) { e.st = 'idle'; e.s = .8; } } else if (e.st === 'idle') { const tx = e.hx + Math.sin(this.t * .8 + e.i) * 2.6, ty = e.hy + Math.sin(this.t * 2.1 + e.i) * .35; e.vx += (clamp((tx - e.x) * 2, -4, 4) - e.vx) * .06; e.vy += (clamp((ty - e.y) * 2, -4, 4) - e.vy) * .06; e.dir = sgn(e.vx) || 1; if (e.s <= 0 && abs(dx) < 4.5 && hy > e.y + .6 && hy < e.y + 7 && !h.dead) { e.st = 'aim'; e.s = .45; this.emit('aim', e.x, e.y); } } else if (e.st === 'aim') { e.vx *= .88; e.vy = -.8; e.dir = sgn(dx) || 1; if (e.s <= 0) { const d = Math.hypot(dx, hy - e.y) || 1; e.vx = dx / d * 9; e.vy = (hy - e.y) / d * 9; e.st = 'dive'; e.s = .75; } } else { e.vy -= 9 * DT; if (e.s <= 0) { e.st = 'idle'; e.s = 1.4; } } this.fly(e); if (this.heroHit(e.x, e.y, .28)) this.hurt(e.x); break; }
          case 'gloomcap': { if (far) break; e.s -= DT; if (e.st !== 'shoot' && abs(dx) > .2) e.dir = sgn(dx); if (e.st === 'hit') { if (e.s <= 0) { e.st = 'idle'; e.s = .7; } } else if (e.st === 'idle') { if (e.s <= 0 && abs(dx) < 9 && abs(h.y - e.y) < 5) { e.st = 'shoot'; e.s = .67; e.shot = false; } } else { if (e.s < .34 && !e.shot) { e.shot = true; const T = clamp(abs(dx) / 5.5, .55, 1.2), vy = (h.y - .5 - (e.y - .9) - 7 * T * T) / T; this.shots.push({ x: e.x + e.dir * .3, y: e.y - .9, vx: dx / T, vy, t: 0 }); this.emit('spit', e.x, e.y - .9); } if (e.s <= 0) { e.st = 'idle'; e.s = 1.7; } } if (this.heroHit(e.x, e.y - .45, .33)) this.hurt(e.x); break; }
        }
      }
    }
    fly(e) { const o = { x: e.x, y: e.y + .3 }; if (this.moveX(o, e.vx * DT, .3, .6)) e.vx *= -.5; if (this.moveY(o, e.vy * DT, .3, .6)) e.vy *= -.5; e.x = o.x; e.y = o.y - .3; }
    shotsStep() { for (const s of this.shots) { if (s.dead) continue; s.t += DT;
      if (s.k === 'wave') { s.x += s.vx * DT; if (s.t > 2.4 || this.solidAt(s.x + sgn(s.vx) * .3, s.y - .3) || !this.solidAt(s.x, s.y + .1)) s.dead = true; else if (this.heroHit(s.x, s.y - .35, .2)) this.hurt(s.x - s.vx); continue; }
      if (s.k === 'rock') { if (s.t < .9) continue; s.vy = min(15, s.vy + 30 * DT); s.y += s.vy * DT; if (s.y > s.fy - .3) { s.dead = true; this.emit('rock', s.x, s.fy - .2); } else if (this.heroHit(s.x, s.y - .6, .3)) { s.dead = true; this.emit('rock', s.x, s.y); this.hurt(s.x); } continue; }
      s.vy += 14 * DT; s.x += s.vx * DT; s.y += s.vy * DT; if (this.solidAt(s.x, s.y) || s.t > 4) { s.dead = true; this.emit(s.k === 'fire' ? 'burn' : 'pop', s.x, s.y); } else if (this.heroHit(s.x, s.y, s.k === 'fire' ? .24 : .18)) { s.dead = true; this.emit('pop', s.x, s.y); this.hurt(s.x); } } if (this.shots.length > 40) this.shots = this.shots.filter(s => !s.dead); }
    bossBoxes(b) { if (b.kind === 'kiln') return [{ x: b.x, y: b.y - .2, r: 1.05 }, { x: b.x, y: b.y + .9, r: .7 }]; if (b.kind === 'guardian') return [{ x: b.x, y: b.y, r: 1.75 }, ...b.f.filter(f => f.st === 'down').map(f => ({ x: f.x, y: f.y, r: .8 }))]; return [{ x: b.x, y: b.y, r: 1.05 }]; }
    wave(x, y, d, v = 7.5) { this.shots.push({ k: 'wave', x, y, vx: d * v, vy: 0, t: 0 }); }
    kiln(b, h, rage) { // Kilnmaster: walks, swings, leaps, throws embers
      const go = (st) => { b.st = st; b.s = 0; b.did = false; }, dx = h.x - b.x, F = b.fy; b.h = b.h || 0;
      if (b.st === 'rise') { if (b.s > .7 && b.h > 0) { b.vh = (b.vh || 0) + 40 * DT; b.h -= b.vh * DT; if (b.h <= 0) { b.h = 0; this.emit('thud', b.x, F); } } b.y = F - 1.7 - b.h; if (b.s > 2.2) go('walk'); return; }
      if (b.st === 'walk') { if (abs(dx) > .5) b.dir = sgn(dx); if (abs(dx) > 1.8) { b.x += b.dir * (rage ? 2.7 : 2) * DT; b.wk = (b.wk || 0) + DT; } if (abs(dx) < 2.9 && b.s > .35 && h.y > F - 3) { go('swing'); this.emit('aim', b.x, b.y); } else if (b.s > (rage ? 1.3 : 1.9)) { b.n++; go(b.n % 2 ? 'leap' : 'mortar'); this.emit('aim', b.x, b.y); } }
      else if (b.st === 'swing') { const k = b.s; if (k > .6 && k < .82 && dx * b.dir > -.4 && dx * b.dir < 3.2 && h.y > F - 2.3) this.hurt(b.x); if (!b.did && k > .66) { b.did = true; this.emit('thud', b.x + b.dir * 2.3, F); this.wave(b.x + b.dir * 2.4, F, b.dir); } if (k > 1.15) go('rest'); }
      else if (b.st === 'leap') { if (b.s < .5) { b.tx = clamp(h.x, b.x0 + 1, b.x1 - 1); b.sx = b.x; } else { const k = min(1, (b.s - .5) / .85); b.x = b.sx + (b.tx - b.sx) * k; b.h = Math.sin(k * Math.PI) * 4.2; if (k >= 1) { b.h = 0; this.emit('thud', b.x, F); this.wave(b.x - 1, F, -1, 6.5); this.wave(b.x + 1, F, 1, 6.5); go('rest'); } } }
      else if (b.st === 'mortar') { if (!b.did && b.s > .55) { b.did = true; this.emit('fire', b.x, b.y - 1.6); const n = rage ? 5 : 3; for (let i = 0; i < n; i++) { const T = 1.05 + i * .08, tx = clamp(h.x + (i - (n - 1) / 2) * 2.3, b.x0, b.x1) - b.x; this.shots.push({ k: 'fire', x: b.x, y: b.y - 1.6, vx: tx / T, vy: (F - .4 - (b.y - 1.6) - 7 * T * T) / T, t: 0 }); } } if (b.s > .95) go('rest'); }
      else if (b.st === 'rest' && b.s > (rage ? .75 : 1.15)) go('walk');
      b.x = clamp(b.x, b.x0 + .4, b.x1 - .4); b.y = F - 1.7 - b.h; if (this.heroHit(b.x, b.y + .2, .7) || this.heroHit(b.x, b.y - .8, .6)) this.hurt(b.x);
    }
    guardian(b, h, rage) { // Stone Guardian: fists, falling crystals, eye beam, then it has to rest
      const F = b.fy, go = (st) => { b.st = st; b.s = 0; b.did = false; }, to = (o, x, y, k) => { o.x += (x - o.x) * min(1, k * DT); o.y += (y - o.y) * min(1, k * DT); }, home = F - 6.5; b.dir = sgn(h.x - b.x) || 1;
      for (const [i, f] of b.f.entries()) { const S = i ? 1 : -1; f.s += DT; if (f.st === 'rest') to(f, b.x + S * 3.4, b.y + .5 + Math.sin(this.t * 2 + i) * .25, 5); else if (f.st === 'aim') { const lim = f.s < .75; to(f, lim ? clamp(h.x + (h.vx || 0) * .12, b.x0, b.x1) : f.x, F - 6 - (lim ? 0 : .5), 9); if (f.s > (rage ? .95 : 1.1)) { f.st = 'fall'; f.s = 0; f.v = 6; } } else if (f.st === 'fall') { f.v += 70 * DT; f.y += f.v * DT; if (this.heroHit(f.x, f.y, .6)) this.hurt(f.x); if (f.y > F - .8) { f.y = F - .8; f.st = 'down'; f.s = 0; this.emit('thud', f.x, F); this.wave(f.x - .9, F, -1); this.wave(f.x + .9, F, 1); } } else if (f.st === 'down' && f.s > (rage ? .75 : 1.1)) { f.st = 'rest'; f.s = 0; } }
      if (b.st === 'rise') { to(b, b.hx, b.s < .9 ? F - 1.9 : home, 2.4); if (b.s > 2.6) go('hover'); return; }
      if (b.st === 'hover') { to(b, clamp(b.hx + Math.sin(this.t * .6) * 5, b.x0 + 5, b.x1 - 5), home + Math.sin(this.t * 1.6) * .3, 2); if (b.s > (rage ? .6 : 1)) { const q = ['slam', 'rocks', 'slam', 'beam', 'tired']; go(q[b.n++ % q.length]); if (b.st !== 'tired') this.emit(b.st === 'beam' ? 'charge' : 'call', b.x, b.y); } }
      else if (b.st === 'slam') { to(b, b.hx, home, 2); const i = h.x < b.x ? 0 : 1; if (!b.did) { b.did = true; b.f[i].st = 'aim'; b.f[i].s = 0; b.o = 1 - i; } if (b.did === true && b.s > (rage ? .8 : 1.3)) { b.did = 2; b.f[b.o].st = 'aim'; b.f[b.o].s = 0; } if (b.s > 3) go('hover'); }
      else if (b.st === 'rocks') { to(b, b.hx, home - .6, 3); if (!b.did && b.s > .4) { b.did = true; const n = rage ? 8 : 6, w = (b.x1 - b.x0) / n, o = this.rnd(); for (let i = 0; i < n; i++) this.shots.push({ k: 'rock', x: b.x0 + w * (i + .2 + o * .6), y: F - 10.5, fy: F, vx: 0, vy: 0, t: -i % 3 * .22 }); const x = clamp(h.x, b.x0, b.x1); this.shots.push({ k: 'rock', x, y: F - 10.5, fy: F, vx: 0, vy: 0, t: -.3 }); } if (b.s > 2.3) go('hover'); }
      else if (b.st === 'beam') { if (!b.did) { b.did = true; b.side = h.x > (b.x0 + b.x1) / 2 ? -1 : 1; b.low = b.lastLow === undefined ? true : !b.lastLow; b.lastLow = b.low; } const sx = b.side < 0 ? b.x0 + 1.6 : b.x1 - 1.6, y = F - (b.low ? .9 : 3.7); to(b, sx, b.low ? F - 2 : y, 4.5); b.dir = -b.side; b.lane = y; b.on = b.s > 1.5 && b.s < 2.5; if (b.on && !b.hum) { b.hum = true; this.emit('beam', b.x, y); } if (b.on && abs(h.y - .55 - y) < .85 && (h.x - b.x) * b.dir > 0) this.hurt(b.x); if (b.s > 2.6) { b.hum = b.on = false; if (rage && !b.twice) { b.twice = true; go('beam'); this.emit('charge', b.x, b.y); } else { b.twice = false; go('tired'); } } }
      else if (b.st === 'tired') { to(b, b.x, F - 1.75, 4); if (b.s > (rage ? 2.2 : 2.8)) go('hover'); }
      if (b.st !== 'tired' && !(b.st === 'hover' && b.s < .9) && this.heroHit(b.x, b.y, 1.25)) this.hurt(b.x);
    }
    bossStep() { // Thornmother unless the arena names another
      const b = this.boss; if (!b) return; const h = this.h; b.s += DT; b.flash = max(0, b.flash - DT); if (b.dead) { b.deadT += DT; return; } if (b.kind !== 'thorn') return this[b.kind](b, h, b.hp <= b.max / 2); const rage = b.hp <= b.max / 2;
      const go = (tx, ty, k) => { b.vx = (b.vx || 0) + ((tx - b.x) * k - (b.vx || 0)) * .08; b.vy = (b.vy || 0) + ((ty - b.y) * k - (b.vy || 0)) * .08; b.x += b.vx * DT; b.y += b.vy * DT; };
      if (b.st === 'rise') { go(b.hx, b.fy - 5.5, 2); if (b.s > 1.6) { b.st = 'hover'; b.s = 0; } return; }
      if (b.st === 'hover') { go(clamp(h.x + Math.sin(this.t * 1.3) * 5, b.x0 + 1, b.x1 - 1), b.fy - 5.4 + Math.sin(this.t * 2) * .5, 1.8); b.dir = sgn(h.x - b.x) || 1; if (b.s > (rage ? 1.15 : 1.7)) { b.n++; b.s = 0; b.st = b.n % 3 === 0 ? 'call' : 'aim'; this.emit(b.st === 'call' ? 'call' : 'aim', b.x, b.y); } }
      else if (b.st === 'aim') { b.vx = (b.vx || 0) * .9; b.vy = (b.vy || 0) * .9; b.x += b.vx * DT - b.dir * .8 * DT; b.dir = sgn(h.x - b.x) || 1; if (b.s > (rage ? .5 : .68)) { const dx = h.x - b.x, dy = h.y - .9 - b.y, d = Math.hypot(dx, dy) || 1, v = rage ? 13.5 : 11.5; b.vx = dx / d * v; b.vy = dy / d * v; b.st = 'rush'; b.s = 0; this.emit('dash', b.x, b.y, b.dir); } }
      else if (b.st === 'rush') { b.x += b.vx * DT; b.y += b.vy * DT; let hit = false; if (b.y > b.fy - 1) { b.y = b.fy - 1; b.vy = -abs(b.vy) * .55; hit = true; } if (b.x < b.x0 + 1 || b.x > b.x1 - 1) { b.x = clamp(b.x, b.x0 + 1, b.x1 - 1); b.vx *= -.6; hit = true; } if (hit) this.emit('thud', b.x, b.y + .9); if (b.s > .85) { b.st = 'tired'; b.s = 0; } }
      else if (b.st === 'tired') { b.vx *= .93; b.vy = (b.vy || 0) * .93; b.x += b.vx * DT; b.y += b.vy * DT; if (b.s > (rage ? .7 : 1.05)) { b.st = 'hover'; b.s = 0; } }
      else if (b.st === 'call') { b.vx *= .9; b.vy *= .9; if (b.s > .7 && !b.called) { b.called = true; if (this.extra.filter(e => !e.dead).length < 3) for (const k of [-1, 1]) this.extra.push({ t: 'thornseed', i: 90 + this.extra.length, x: b.x + k, y: b.y, hx: clamp(b.x + k * 4, b.x0 + 1, b.x1 - 1), hy: b.fy - 4.5, vx: k * 5, vy: -1, dir: k, hp: 1, r: .42, fly: true, st: 'idle', s: 1.2, inv: 0 }); } if (b.s > 1.2) { b.called = false; b.st = 'hover'; b.s = 0; } }
      b.x = clamp(b.x, b.x0 + .9, b.x1 - .9); if (this.heroHit(b.x, b.y, .75)) this.hurt(b.x);
    }
    bossDie(b) { b.dead = true; b.deadT = 0; b.ar.done = true; for (const d of this.ents) if (d.t === 'door') d.done = true; for (const e of this.extra) if (!e.dead) this.kill(e); this.stop = .25; this.emit('bossdie', b.x, b.y); }
  }
  G.SIM = { World, DT, HW, HH };
})(typeof window === 'undefined' ? globalThis : window);
