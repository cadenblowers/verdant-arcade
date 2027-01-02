/* ------------------------------------------------------------------
 * Data layer. The UI only talks to GG.data. Progress is kept per
 * account (or per "guest" on this device), backed by localStorage.
 * When Supabase is configured, js/auth.js syncs progress to the
 * database (see /supabase/schema.sql).
 * ------------------------------------------------------------------ */
(function () {
  const C = GG.config;
  const store = {
    get(k, d) { try { const v = localStorage.getItem("va_" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("va_" + k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem("va_" + k); } catch (e) {} }
  };

  // ---- progression ----
  const levelOf = xp => Math.floor(Math.sqrt(xp / 60)) + 1;
  const xpFor = lvl => (lvl - 1) * (lvl - 1) * 60;
  const xpForGame = (score, seconds) => Math.min(120, 15 + Math.floor(Math.sqrt(Math.max(0, score || 0)) * 2) + Math.floor((seconds || 0) / 10));

  // Achievements: id, icon, title, description, test(me)
  const ACH = [
    ["first", "🌱", "First Sprout", "Play your first game", m => total(m.plays) >= 1],
    ["explorer", "🧭", "Explorer", "Play every game in the library", m => GG.games && GG.games.every(g => m.plays[g.id])],
    ["regular", "🔁", "Regular", "Play 50 games", m => total(m.plays) >= 50],
    ["hour", "⏳", "Time Well Spent", "Play for 30 minutes in total", m => m.playSeconds >= 1800],
    ["grove", "🌳", "Grove Keeper", "Score 1,000 in Grove Guardians", m => (m.best["grove-guardians"] || 0) >= 1000],
    ["blade", "⚔️", "Blightbane", "Score 500 in Thornblade", m => (m.best["thornblade"] || 0) >= 500],
    ["rts", "🏭", "Smog Breaker", "Win a game of Rootwar", m => (m.best["rootwar"] || 0) >= 1000],
    ["reef", "🐢", "Reef Guardian", "Score 200 in Reef Rescue", m => (m.best["reef-rescue"] || 0) >= 200],
    ["merge", "🌍", "World Builder", "Score 1,500 in Seed Drop", m => (m.best["seed-drop"] || 0) >= 1500],
    ["glide", "🚙", "Trailblazer", "Earn 30 stars in Trail Rover", m => (m.best["trail-rover"] || 0) >= 3000],
    ["survivor", "🌿", "Grove Restorer", "Survive 10 minutes in Overgrowth", m => (m.best["overgrowth"] || 0) >= 1000],
    ["cards", "🃏", "Rootbound Hero", "Reach Act 2 in Rootbound", m => (m.best["rootbound"] || 0) >= 300],
    ["forager", "🍄", "Deep Delver", "Score 3,000 in Meadow Forager", m => (m.best["meadow-forager"] || 0) >= 3000],
    ["bee", "🐝", "Queen Bee", "Score 200 in Bee Line", m => (m.best["bee-line"] || 0) >= 200],
    ["fire", "🚒", "Smokejumper", "Score 300 in Wildfire Watch", m => (m.best["wildfire-watch"] || 0) >= 300],
    ["lvl5", "⭐", "Rising Star", "Reach level 5", m => levelOf(m.xp) >= 5]
  ].map(([id, icon, title, desc, test]) => ({ id, icon, title, desc, test }));
  function total(o) { return Object.values(o || {}).reduce((a, b) => a + b, 0); }

  /* ---- per-game saves ----
   * Each game keeps its own progress in localStorage (va_overgrowth, va_trailrover, mf_best, ...).
   * We copy those into the player's profile (me.saves) so progress belongs to the account:
   * it follows you when you sign in on another device and is swapped out when someone else signs in. */
  const SITE_KEYS = /^va_(mode2|account|me:|audio|agegate|q_)/;
  const isGameKey = k => (k.startsWith("va_") && !SITE_KEYS.test(k)) || k.startsWith("mf_");
  function captureSaves() { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && isGameKey(k)) o[k] = localStorage.getItem(k); } } catch (e) {} return o; }
  function restoreSaves(saves) { try { const ks = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && isGameKey(k)) ks.push(k); } ks.forEach(k => localStorage.removeItem(k)); Object.entries(saves || {}).forEach(([k, v]) => { if (isGameKey(k)) localStorage.setItem(k, v); }); } catch (e) {} }
  const sameSaves = (a, b) => JSON.stringify(a || {}) === JSON.stringify(b || {});

  const dayBefore = day => new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);
  const fresh = (name = "Guest") => ({ last: {}, daily: null, id: "guest", name, cause: "giving-green-fund", plays: {}, best: {}, xp: 0, playSeconds: 0, achievements: {}, joined: Date.now() });

  class LocalProvider {
    constructor() {
      this.account = store.get("account", null);           // {id, name, provider, email?}
      this.me = this.load();
      this.listeners = []; this.unlockListeners = [];
    }
    key() { return "me:" + (this.account ? this.account.id : "guest"); }
    load() { return Object.assign(fresh(this.account ? this.account.name : "Guest"), store.get(this.key(), {})); }
    on(fn) { this.listeners.push(fn); }
    onUnlock(fn) { this.unlockListeners.push(fn); }
    emit() { store.set(this.key(), this.me); this.listeners.forEach(f => f()); if (this.sync) this.sync(this.me); }

    // ---- accounts ----
    signedIn() { return !!this.account; }
    // Called by auth.js after sign-in or sign-up. Guest progress carries over the first time.
    // Snapshot the games' saves into the current profile (call after a game closes).
    saveGames() { const s = captureSaves(); if (!sameSaves(s, this.me.saves)) { this.me.saves = s; this.emit(); } }
    useAccount(acc, remote) {
      this.me.saves = captureSaves(); store.set(this.key(), this.me);
      const guest = this.account ? null : this.me;
      this.account = acc; store.set("account", acc);
      let me = Object.assign(fresh(acc.name), store.get(this.key(), {}), remote || {});
      if (guest && total(me.plays) === 0 && total(guest.plays) > 0) {
        me = Object.assign(me, { plays: guest.plays, best: guest.best, xp: guest.xp, playSeconds: guest.playSeconds, achievements: guest.achievements, last: guest.last, daily: guest.daily, saves: guest.saves });
        store.del("me:guest");
      }
      me.id = acc.id; me.name = acc.name || me.name;
      // newest wins: a fresh device with no saves takes the account's; otherwise keep what's here
      if (me.saves && Object.keys(me.saves).length) restoreSaves(me.saves); else me.saves = captureSaves();
      this.me = me; this.emit();
    }
    signOutLocal() { this.me.saves = captureSaves(); store.set(this.key(), this.me); this.account = null; store.del("account"); this.me = this.load(); restoreSaves(this.me.saves || {}); this.emit(); }

    // ---- player ----
    setName(n) { this.me.name = (n || "Guest").slice(0, 18); if (this.account) { this.account.name = this.me.name; store.set("account", this.account); } this.emit(); }
    // A finished or abandoned session. Returns {xp, levelUp}. Daily challenge runs
    // (daily = true) don't count as a best score, because some have a twist.
    recordPlay(gameId, score, seconds, daily) {
      const m = this.me, before = levelOf(m.xp);
      m.last = Object.assign({}, m.last, { [gameId]: Date.now() });
      m.plays[gameId] = (m.plays[gameId] || 0) + 1;
      if (!daily && score != null && score > (m.best[gameId] || 0)) m.best[gameId] = score;
      m.playSeconds += Math.round(seconds || 0);
      const xp = xpForGame(score, seconds); m.xp += xp;
      this.check(); this.emit();
      return { xp, levelUp: levelOf(m.xp) > before ? levelOf(m.xp) : 0 };
    }
    // Games to go back to: latest first, then (for plays from before we kept dates) most played.
    recent() {
      const m = this.me, at = m.last || {};
      return Object.keys(m.plays).sort((a, b) => (at[b] || 0) - (at[a] || 0) || m.plays[b] - m.plays[a]);
    }
    // Daily challenge result for a day like "2026-12-29". Keeps the day's best and the streak.
    recordDaily(day, score) {
      const d = this.me.daily;
      if (d && d.day > day) return;
      if (d && d.day === day) { if (score <= d.score) return; this.me.daily = Object.assign({}, d, { score }); }
      else {
        const streak = d && d.day === dayBefore(day) ? d.streak + 1 : 1;
        this.me.daily = { day, score, streak, longest: Math.max(streak, d ? d.longest : 0) };
      }
      this.emit();
    }
    // {score, streak} as of that day; the streak survives until a whole day is missed.
    daily(day) {
      const d = this.me.daily, on = d && d.day === day;
      return { score: on ? d.score : 0, streak: d && (on || d.day === dayBefore(day)) ? d.streak : 0, longest: d ? d.longest : 0 };
    }
    check() {
      ACH.forEach(a => { if (!this.me.achievements[a.id] && a.test(this.me)) { this.me.achievements[a.id] = Date.now(); this.unlockListeners.forEach(f => f(a)); } });
    }

    // ---- derived ----
    level(xp = this.me.xp) { const l = levelOf(xp); return { level: l, into: xp - xpFor(l), need: xpFor(l + 1) - xpFor(l) }; }
    achievements() { return ACH.map(a => Object.assign({}, a, { at: this.me.achievements[a.id] || 0 })); }
  }

  GG.data = new LocalProvider();
  GG.store = store;
})();
