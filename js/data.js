/* ------------------------------------------------------------------
 * Data layer. The UI only talks to GG.data. Progress is kept per
 * account (or per "guest" on this device). Today it is backed by
 * localStorage + clearly labelled SAMPLE data for the money pages.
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

  // ---- SAMPLE DATA (fictional, shown only in "Sample data" mode) ----
  const samplePlayers = [
    ["MossyMarauder", "rainforest-trust", 182400, 250, 14], ["ReefRunner", "ocean-conservancy", 141200, 120, 12],
    ["CanopyKing", "rainforest-trust", 96800, 500, 9], ["Thornfall", "wcs", 120500, 40, 11],
    ["SolarSprout", "catf", 88300, 75, 9], ["KelpCaptain", "ocean-conservancy", 70100, 60, 8],
    ["FernStrike", "giving-green-fund", 64250, 100, 8], ["Lichen_Lord", "wcs", 51900, 25, 7],
    ["TideTurner", "ocean-conservancy", 43800, 0, 6], ["Wildroot", "rainforest-trust", 38600, 20, 6],
    ["GridGreen", "catf", 30100, 35, 5], ["Pinecone42", "giving-green-fund", 22500, 10, 4],
    ["Sapling", "wcs", 14200, 5, 3], ["Dewdrop", "rainforest-trust", 9100, 0, 2]
  ].map(([name, cause, impressions, donated, level], i) => ({ id: "s" + i, name, cause, impressions, donated, level, sample: true }));

  const sampleLedger = [
    { month: "2026-07", adRevenue: 1180.40, impressions: 812000, paid: { "rainforest-trust": 318.71, "catf": 254.97, "wcs": 180.6, "ocean-conservancy": 169.98, "giving-green-fund": 138.1 }, receipts: true },
    { month: "2026-08", adRevenue: 1402.15, impressions: 951000, paid: { "rainforest-trust": 378.58, "catf": 302.86, "wcs": 214.53, "ocean-conservancy": 201.91, "giving-green-fund": 164.05 }, receipts: true },
    { month: "2026-09", adRevenue: 1655.90, impressions: 1103000, paid: { "rainforest-trust": 447.09, "catf": 357.67, "wcs": 253.35, "ocean-conservancy": 238.45, "giving-green-fund": 193.75 }, receipts: true },
    { month: "2026-10", adRevenue: 1890.25, impressions: 1240000, paid: { "rainforest-trust": 510.37, "catf": 408.29, "wcs": 289.21, "ocean-conservancy": 272.2, "giving-green-fund": 221.15 }, receipts: true },
    { month: "2026-11", adRevenue: 2210.60, impressions: 1415000, paid: {}, receipts: false }
  ];

  const rate = C.estimatedRevenuePerThousandImpressions / 1000;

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
    ["lvl5", "⭐", "Rising Star", "Reach level 5", m => levelOf(m.xp) >= 5],
    ["cause", "💚", "Chosen Cause", "Pick the cause your play funds", m => !!m.causePicked],
    ["donor", "🎁", "Giver", "Make a verified donation", m => m.donated > 0]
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

  const fresh = (name = "Guest") => ({ id: "guest", name, cause: "giving-green-fund", causePicked: false, impressions: 0, donated: 0, plays: {}, best: {}, xp: 0, playSeconds: 0, achievements: {}, joined: Date.now() });

  class LocalProvider {
    constructor() {
      this.mode = store.get("mode2", "live");
      this.account = store.get("account", null);           // {id, name, provider, email?}
      this.me = this.load();
      this.listeners = []; this.unlockListeners = [];
    }
    key() { return "me:" + (this.account ? this.account.id : "guest"); }
    load() { return Object.assign(fresh(this.account ? this.account.name : "Guest"), store.get(this.key(), {})); }
    on(fn) { this.listeners.push(fn); }
    onUnlock(fn) { this.unlockListeners.push(fn); }
    emit() { store.set(this.key(), this.me); this.listeners.forEach(f => f()); if (this.sync) this.sync(this.me); }
    setMode(m) { this.mode = m; store.set("mode2", m); this.emit(); }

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
        me = Object.assign(me, { plays: guest.plays, best: guest.best, xp: guest.xp, playSeconds: guest.playSeconds, achievements: guest.achievements, impressions: guest.impressions, cause: guest.cause, causePicked: guest.causePicked, saves: guest.saves });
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
    setCause(c) { this.me.cause = c; this.me.causePicked = true; this.check(); this.emit(); }
    recordImpression(n = 1) { this.me.impressions += n; this.emit(); }
    // A finished or abandoned session. Returns {xp, levelUp}
    recordPlay(gameId, score, seconds) {
      const m = this.me, before = levelOf(m.xp);
      m.plays[gameId] = (m.plays[gameId] || 0) + 1;
      if (score != null && score > (m.best[gameId] || 0)) m.best[gameId] = score;
      m.playSeconds += Math.round(seconds || 0);
      const xp = xpForGame(score, seconds); m.xp += xp;
      this.check(); this.emit();
      return { xp, levelUp: levelOf(m.xp) > before ? levelOf(m.xp) : 0 };
    }
    // Prototype only: real donations are verified by the Every.org webhook, never self-reported.
    logDemoDonation(amount) { this.me.donated += Math.max(0, +amount || 0); this.check(); this.emit(); }
    check() {
      ACH.forEach(a => { if (!this.me.achievements[a.id] && a.test(this.me)) { this.me.achievements[a.id] = Date.now(); this.unlockListeners.forEach(f => f(a)); } });
    }

    // ---- derived ----
    level(xp = this.me.xp) { const l = levelOf(xp); return { level: l, into: xp - xpFor(l), need: xpFor(l + 1) - xpFor(l) }; }
    achievements() { return ACH.map(a => Object.assign({}, a, { at: this.me.achievements[a.id] || 0 })); }
    // Real ads aren't serving until AdSense is approved and switched on: until then nobody earns anything.
    get adsLive() { return C.ads.provider !== "placeholder"; }
    estRevenue(p) { return p.sample || this.adsLive ? p.impressions * rate : 0; }
    impactOf(p) { return this.estRevenue(p) * C.split.donations + p.donated; }

    players() {
      const list = (this.mode === "sample" ? samplePlayers.slice() : []);
      list.push(Object.assign({ isMe: true, level: levelOf(this.me.xp) }, this.me));
      return list.map(p => Object.assign({}, p, { adRevenue: this.estRevenue(p), toNature: this.impactOf(p) }));
    }

    ledger() {
      const rows = this.mode === "sample" ? sampleLedger : [];
      return rows.map(r => {
        const ops = +(r.adRevenue * C.split.operations).toFixed(2);
        const don = +(r.adRevenue - ops).toFixed(2);
        const paid = Object.values(r.paid).reduce((a, b) => a + b, 0);
        return Object.assign({}, r, { ops, donations: don, paidTotal: +paid.toFixed(2) });
      });
    }

    totals() {
      const L = this.ledger(), P = this.players();
      const adRevenue = L.reduce((a, r) => a + r.adRevenue, 0);
      const ops = L.reduce((a, r) => a + r.ops, 0);
      const adDonations = L.reduce((a, r) => a + r.donations, 0);
      const paid = L.reduce((a, r) => a + r.paidTotal, 0);
      const direct = P.reduce((a, p) => a + p.donated, 0);
      const byCharity = {}; C.charities.forEach(c => byCharity[c.id] = 0);
      L.forEach(r => Object.entries(r.paid).forEach(([k, v]) => byCharity[k] = (byCharity[k] || 0) + v));
      const directByCharity = {}; P.forEach(p => directByCharity[p.cause] = (directByCharity[p.cause] || 0) + p.donated);
      return { adRevenue, ops, adDonations, paid, pending: adDonations - paid, direct, totalRaised: adRevenue + direct, totalToNature: paid + direct, byCharity, directByCharity, players: P.length, impressions: L.reduce((a, r) => a + r.impressions, 0) };
    }
  }

  GG.data = new LocalProvider();
  GG.money = (n, d = 2) => "$" + (n || 0).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d });
  GG.store = store;
})();
