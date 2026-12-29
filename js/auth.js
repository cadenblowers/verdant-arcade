/* ------------------------------------------------------------------
 * Accounts.
 *  - "demo" mode (no database configured): accounts live on this device
 *    only. No email or password is collected, nothing is sent anywhere.
 *  - "supabase" mode: real accounts (email + password, or Google) with
 *    progress saved to the database. Fill in GG.config.supabase to turn on.
 * Age screen: we ask for birth month/year (a neutral question). Under-13s
 * can still play everything, but we don't create an account or collect
 * personal information from them (COPPA).
 * ------------------------------------------------------------------ */
(function () {
  const C = GG.config, D = GG.data, S = GG.store;
  const SB_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js";
  let sb = null, listeners = [];

  const auth = {
    mode: C.supabase && C.supabase.url ? "supabase" : "demo",
    owner: false,   // true only for the site owner's account, who can read messages
    ready: false,
    onChange(fn) { listeners.push(fn); },
    emit() { listeners.forEach(f => f()); },

    ageOk(month, year) {
      const now = new Date(), age = now.getFullYear() - year - (now.getMonth() + 1 < month ? 1 : 0);
      return age >= 13;
    },
    blocked() { return !!S.get("agegate", 0); },
    block() { S.set("agegate", Date.now()); },

    async init() {
      if (this.mode === "supabase") {
        try {
          await loadScript(SB_URL);
          sb = window.supabase.createClient(C.supabase.url, C.supabase.anonKey);
          const { data } = await sb.auth.getSession();
          if (data.session) await this.loadRemote(data.session.user);
          sb.auth.onAuthStateChange(async (ev, session) => {
            if (ev === "SIGNED_IN" && session) await this.loadRemote(session.user);
            if (ev === "SIGNED_OUT") { this.owner = false; D.signOutLocal(); this.emit(); }
            if (ev === "PASSWORD_RECOVERY") this.recovering = true, this.emit(), this.onRecovery && this.onRecovery();
          });
        } catch (e) { console.error("Supabase failed to load; falling back to demo accounts", e); this.mode = "demo"; }
      }
      this.ready = true; this.emit();
    },

    // ---------- demo (device-only) ----------
    deviceAccounts() { return S.get("accounts", []); },
    demoCreate(nickname) {
      const acc = { id: "dev-" + Math.random().toString(36).slice(2, 10), name: nickname.slice(0, 18), provider: "device", created: Date.now() };
      S.set("accounts", this.deviceAccounts().concat(acc));
      D.useAccount(acc); this.emit(); return acc;
    },
    demoSwitch(id) { const acc = this.deviceAccounts().find(a => a.id === id); if (acc) { D.useAccount(acc); this.emit(); } },

    // ---------- real accounts ----------
    async signUp({ nickname, email, password }) {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { nickname, is_13_plus: true }, emailRedirectTo: location.origin + location.pathname } });
      if (error) throw error;
      return data.session ? "signed-in" : "check-email";
    },
    async signIn({ email, password }) { const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error; },
    async google() { const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname } }); if (error) throw error; },
    async updatePassword(password) { const { error } = await sb.auth.updateUser({ password }); if (error) throw error; this.recovering = false; },
    async gameBoard(game) { if (this.mode !== "supabase" || !sb) return null; const { data, error } = await sb.rpc("game_leaderboard", { game }); if (error) throw error; return data || []; },
    // ---------- daily challenge ----------
    async dailyBoard(day) { if (this.mode !== "supabase" || !sb) return null; const { data, error } = await sb.rpc("daily_board", { p_day: day }); if (error) throw error; return data || []; },
    async submitDaily(day, score) { if (this.mode !== "supabase" || !sb || !D.signedIn()) return; const { error } = await sb.rpc("submit_daily", { p_day: day, p_score: score }); if (error) throw error; },
    // ---------- messages from the contact page (the database only answers the site owner) ----------
    async inbox() { const { data, error } = await sb.from("messages").select("*").order("created_at", { ascending: false }).limit(200); if (error) throw error; return data; },
    async markMessage(id, read) { const { error } = await sb.from("messages").update({ read_at: read ? new Date().toISOString() : null }).eq("id", id); if (error) throw error; },
    async deleteMessage(id) { const { error } = await sb.from("messages").delete().eq("id", id); if (error) throw error; },

    async resetPassword(email) { const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); if (error) throw error; },

    async loadRemote(user) {
      const { data: prof } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
      const { data: prog } = await sb.from("player_progress").select("stats").eq("user_id", user.id).maybeSingle();
      const name = (prof && prof.nickname) || (user.user_metadata && user.user_metadata.nickname) || "Player";
      D.useAccount({ id: user.id, name, provider: "supabase", email: user.email }, Object.assign({}, prog && prog.stats, prof ? { cause: prof.cause } : {}));
      // debounced save of progress whenever it changes
      let t = 0;
      D.sync = me => { clearTimeout(t); t = setTimeout(() => {
        // (supabase-js only sends a request once it is awaited / .then()'d)
        sb.from("player_progress").upsert({ user_id: user.id, stats: me, updated_at: new Date().toISOString() }).then(r => r.error && console.warn("Progress save failed", r.error));
        const nick = (me.name || "Player").slice(0, 18);
        if (nick.length >= 2) sb.from("profiles").update({ nickname: nick, cause: me.cause }).eq("id", user.id).then(r => r.error && console.warn("Profile save failed", r.error));
      }, 1500); };
      // upload right away, so progress carried over from playing as a guest is saved to the account
      D.saveGames(); D.sync(D.me);
      // a daily score set as a guest goes on the board once they sign in
      const today = new Date().toISOString().slice(0, 10), daily = D.daily(today);
      if (daily.score) await this.submitDaily(today, daily.score).catch(e => console.warn("Daily score not sent", e));
      this.owner = await sb.rpc("is_site_owner").then(r => r.data === true, () => false);
      this.emit();
    },

    async signOut() {
      D.sync = null; this.owner = false;
      if (this.mode === "supabase" && sb) await sb.auth.signOut();
      D.signOutLocal(); this.emit();
    },
    async deleteAccount() {
      // Real mode: call a Supabase Edge Function that deletes the user (needs the service key, so it can't run in the browser).
      if (this.mode === "supabase" && sb) { await sb.functions.invoke("delete-account"); await this.signOut(); return; }
      const id = D.account && D.account.id;
      S.set("accounts", this.deviceAccounts().filter(a => a.id !== id)); S.del("me:" + id);
      D.signOutLocal(); this.emit();
    }
  };

  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }

  GG.auth = auth;
})();
