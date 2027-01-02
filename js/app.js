// If an ad blocker stops the ad script loading, games must still start.
window.GG = window.GG || {};
GG.ads = GG.ads || { mount() {}, checkBlocked(cb) { cb(true); }, adBreak(stage, done) { done(); return () => {}; } };
/* App: routing, rendering of every page, the game player. */
(function () {
  const C = GG.config, D = GG.data, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const gameById = id => GG.games.find(g => g.id === id);

  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2600); }

  /* ---------------- thumbnails (animated only while visible) ---------------- */
  const live = new Set();
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? live.add(e.target) : live.delete(e.target))) : null;
  function bindThumb(cv) {
    const g = gameById(cv.dataset.thumb); if (!g) return;
    cv._g = g;
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(160, r.width) * dpr; cv.height = Math.max(100, r.height) * dpr;
    cv._ctx = cv.getContext("2d"); cv._dpr = dpr;
    draw(cv, 0);
    io ? io.observe(cv) : live.add(cv);
  }
  function draw(cv, t) {
    const ctx = cv._ctx; ctx.setTransform(cv._dpr, 0, 0, cv._dpr, 0, 0);
    const w = cv.width / cv._dpr, h = cv.height / cv._dpr;
    ctx.clearRect(0, 0, w, h);
    try { cv._g.thumb(ctx, w, h, t); } catch (e) { console.error(e); }
  }
  let lastThumb = 0;
  (function tick(now) {
    if (now - lastThumb > 50 && !$("#player").classList.contains("open")) {
      lastThumb = now;
      live.forEach(cv => { if (document.body.contains(cv)) draw(cv, now / 1000); else live.delete(cv); });
    }
    requestAnimationFrame(tick);
  })(0);

  /* ---------------- game cards ---------------- */
  function card(g) {
    const best = D.me.best[g.id];
    return `<div class="card" data-play="${g.id}">
      <div class="thumb"><canvas data-thumb="${g.id}"></canvas><div class="play"><span>▶</span></div></div>
      <div class="meta"><h3>${esc(g.title)}</h3><div class="desc">${esc(g.desc)}</div>
      <div class="row"><span class="badge">${esc(g.category)}</span>${best ? `<span>Best ${best}</span>` : ""}<a class="guide-link" href="/guides/${g.id}/">Guide</a></div></div></div>`;
  }
  function renderGrid(el, list, withAd) {
    let html = list.map(card);
    if (withAd && html.length > 4) html.splice(4, 0, `<div class="ad ad-inline" data-ad="inline"></div>`);
    el.innerHTML = html.join("") || `<div class="empty">No games match that search.</div>`;
    el.querySelectorAll("canvas[data-thumb]").forEach(bindThumb);
    GG.ads.mount(el);
  }

  /* ---------------- library ---------------- */
  let cat = "All";
  function renderLibrary() {
    const cats = ["All", ...new Set(GG.games.map(g => g.category))];
    $("#cats").innerHTML = cats.map(c => `<button class="chip ${c === cat ? "on" : ""}" data-cat="${c}">${c}</button>`).join("");
    const q = $("#q").value.trim().toLowerCase();
    const list = GG.games.filter(g => (cat === "All" || g.category === cat) &&
      (!q || (g.title + " " + g.desc + " " + g.category + " " + g.tags.join(" ")).toLowerCase().includes(q)));
    $("#gameCount").textContent = `${list.length} of ${GG.games.length} games · all free, no downloads`;
    renderGrid($("#libGrid"), list, true);
  }
  $("#q").addEventListener("input", renderLibrary);
  $("#cats").addEventListener("click", e => { const b = e.target.closest("[data-cat]"); if (b) { cat = b.dataset.cat; renderLibrary(); } });

  /* ---------------- stats ---------------- */
  function stat(k, v, n, cls = "") { return `<div class="stat"><div class="k">${k}</div><div class="v ${cls}">${v}</div>${n ? `<div class="n">${n}</div>` : ""}</div>`; }

  /* ---------------- share ---------------- */
  async function share(title, text, url) {
    if (navigator.share) { try { await navigator.share({ title, text, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(url); toast("Link copied. Thanks for sharing!"); } catch (e) { toast(url); }
  }
  $("#shareBtn").onclick = () => share(C.siteName, "Free browser games, no download needed", "https://verdantarcade.com/");

  /* ---------------- leaderboard: best scores per game ---------------- */
  let lbGame = "meadow-forager", lbAsk = 0;
  const colors = ["#4ade80", "#38bdf8", "#fbbf24", "#a78bfa", "#fb7185", "#2dd4bf"];
  $("#lbGame").innerHTML = GG.games.map(g => `<option value="${g.id}">${esc(g.title)}</option>`).join("");
  $("#lbGame").addEventListener("change", e => { lbGame = e.target.value; renderLeaderboard(); });
  async function renderLeaderboard() {
    const ask = ++lbAsk, body = $("#lbTable tbody"), row = msg => `<tr><td colspan="3" class="note" style="text-align:center;padding:24px">${msg}</td></tr>`;
    $("#lbGame").value = lbGame;
    const best = D.me.best[lbGame];
    $("#lbMine").innerHTML = (best ? `Your best: <b style="color:var(--text)">${best.toLocaleString()}</b>. ` : "You haven't set a score in this game yet. ") +
      (D.signedIn() ? "" : `<a href="#profile">Make a free account</a> to appear on the board.`);
    if (!body.children.length || body.dataset.game !== lbGame) body.innerHTML = row("Loading scores…");
    body.dataset.game = lbGame;
    let rows = null; try { rows = await GG.auth.gameBoard(lbGame); } catch (e) {}
    if (ask !== lbAsk) return;
    body.innerHTML = !rows ? row(GG.auth.ready ? "Scores can't be loaded right now. Please try again later." : "Loading scores…")
      : !rows.length ? row("No scores yet. Be the first!")
      : rows.map((r, i) => `<tr><td class="rank ${i < 3 ? "r" + (i + 1) : ""}">${i + 1}</td>
        <td><span class="avatar" style="background:${colors[r.nickname.length % colors.length]}">${esc(r.nickname[0] || "?").toUpperCase()}</span>${esc(r.nickname)}</td>
        <td class="num">${Number(r.score).toLocaleString()}</td></tr>`).join("");
  }

  /* ---------------- daily challenge (js/daily.js) ---------------- */
  const till = () => { const m = Math.ceil(GG.daily.msLeft() / 6e4); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
  const days = n => `${n} day${n === 1 ? "" : "s"}`;
  function renderDailyCard(el) {
    const c = GG.daily.today(), g = gameById(c.game), me = D.daily(c.day), page = el.id === "dailyCard";
    const next = c.goals.findIndex(x => me.score < x);
    el.innerHTML = `<div class="daily-thumb" data-play="daily"><canvas data-thumb="${g.id}"></canvas></div>
      <div class="daily-main"><div class="eyebrow">Today's challenge · ${esc(g.title)}</div>
        <h2>${esc(c.name)}</h2><p>${esc(c.rule)}</p>
        <div class="goals">${c.goals.map((n, i) => `<span class="${me.score >= n ? "got" : ""}">${["🥉", "🥈", "🥇"][i]} ${n.toLocaleString()}</span>`).join("")}</div>
        <p class="note" style="margin:0">${me.score ? `Your best today: <b style="color:var(--text)">${me.score.toLocaleString()}</b>. ${next < 0 ? "You got gold!" : `${(c.goals[next] - me.score).toLocaleString()} more for ${["bronze", "silver", "gold"][next]}.`} ` : ""}${me.streak ? `🔥 ${days(me.streak)} in a row${me.score ? "" : ", play today to keep it"}. ` : ""}New challenge in ${till()}.</p></div>
      <div class="daily-btns"><button class="btn btn-primary" data-play="daily">▶ ${me.score ? "Play again" : "Play today's"}</button>${page ? (me.score ? `<button class="btn btn-ghost" data-daily-share>Share my score</button>` : "") : `<a class="btn btn-ghost" href="#daily">See scores</a>`}</div>`;
    el.querySelectorAll("canvas[data-thumb]").forEach(bindThumb);
  }
  const scoreRows = (rows, max) => rows.slice(0, max).map((r, i) => `<tr class="${r.me ? "me" : ""}"><td class="rank ${i < 3 ? "r" + (i + 1) : ""}">${i + 1}</td><td>${esc(r.nickname)}</td><td class="num">${Number(r.score).toLocaleString()}</td></tr>`).join("");
  let dailyAsk = 0;
  async function renderDaily() {
    const ask = ++dailyAsk, c = GG.daily.today(), old = GG.daily.of(GG.daily.key(Date.now() - 864e5)), og = gameById(old.game);
    renderDailyCard($("#dailyCard"));
    $("#dailyMine").innerHTML = D.signedIn() ? "" : `<a href="#" data-auth="signup">Make a free account</a> to put your score on the board. A score you set today still counts.`;
    $("#dailyWas").textContent = `${og.title}: ${old.name}`;
    const none = msg => `<tr><td class="note" style="border:0;padding:14px 0">${msg}</td></tr>`;
    const show = (sel, rows, max, empty) => { $(sel + " tbody").innerHTML = rows ? (rows.length ? scoreRows(rows, max) : none(empty)) : none(A.ready ? "Scores can't be loaded right now." : "Loading scores…"); };
    const [now, was] = await Promise.all([c.day, old.day].map(d => A.dailyBoard(d).catch(() => null)));
    if (ask !== dailyAsk) return;
    show("#dailyNow", now, 50, "No scores yet today. Be the first!"); show("#dailyOld", was, 10, "Nobody put a score on the board.");
  }
  document.addEventListener("click", e => {
    if (!e.target.closest("[data-daily-share]")) return;
    const c = GG.daily.today(), s = D.daily(c.day), g = gameById(c.game);
    share("Verdant Arcade daily challenge", `I scored ${s.score.toLocaleString()} ${GG.daily.medal(c, s.score)} in today's ${g.title} challenge. Can you beat it?`, "https://verdantarcade.com/#daily");
  });
  async function dailyDone(c, score) {
    if (!(score > 0)) return;
    const had = D.daily(c.day).score; D.recordDaily(c.day, score);
    if (score > had) try { await A.submitDaily(c.day, score); } catch (e) { console.warn("Daily score not sent", e); }
  }

  /* ---------------- home rows that depend on the player ---------------- */
  function renderHome() {
    renderDailyCard($("#homeDaily"));
    const list = D.recent().map(gameById).filter(Boolean).slice(0, 4);
    $("#keepRow").hidden = !list.length;
    if (list.length) renderGrid($("#keepGrid"), list, false);
  }

  /* ---------------- after a game: what to play next (once per game per visit) ---------------- */
  const suggested = new Set();
  function suggest(g, score, daily) {
    if (!daily && suggested.has(g.id)) return; suggested.add(g.id);
    const me = daily && D.daily(daily.day);
    $("#nextTitle").textContent = me && me.score ? `Daily challenge done ${GG.daily.medal(daily, me.score)}` : `Liked ${g.title}? Try one of these`;
    $("#nextSub").innerHTML = me && me.score ? `Your best today: <b>${me.score.toLocaleString()}</b> · 🔥 ${days(me.streak)} in a row. Come back tomorrow for a new one. <a href="#daily" data-next-close>See the scores</a>` : "Free, and they start right away.";
    $("#nextList").innerHTML = GG.playNext(g.id, D.me.plays).map(x => `<button class="next-game" data-play="${x.id}"><canvas data-thumb="${x.id}"></canvas><span><b>${esc(x.title)}</b><i>${esc(x.category)}${D.me.plays[x.id] ? "" : " · new to you"}</i></span></button>`).join("");
    $("#nextMsg").href = `/contact/?game=${g.id}`; $("#nextMsg").textContent = `Tell us what you think of ${g.title}`;
    $("#nextModal").classList.add("open");
    $$("#nextList canvas").forEach(bindThumb);
  }
  const closeNext = () => $("#nextModal").classList.remove("open");
  $("#nextClose").onclick = closeNext;
  $("#nextModal").addEventListener("click", e => { if (e.target.id === "nextModal" || e.target.closest("[data-next-close]")) closeNext(); });

  /* ---------------- messages, for the site owner ---------------- */
  const KIND = { bug: "🐞 Bug", idea: "💡 Idea", feedback: "💬 Feedback", question: "❓ Question", other: "✉️ Other" };
  async function renderInbox() {
    const list = $("#inboxList");
    if (!A.owner) { $("#inboxSub").textContent = ""; list.innerHTML = `<div class="empty">${A.ready ? "Sign in with the site owner's account to read messages." : "Loading…"}</div>`; return; }
    let rows; try { rows = await A.inbox(); } catch (e) { list.innerHTML = `<div class="empty">Messages can't be loaded right now.</div>`; return; }
    $("#inboxSub").textContent = `${rows.filter(r => !r.read_at).length} new · ${rows.length} in total. Only you can see these.`;
    list.innerHTML = rows.map(r => { const g = gameById(r.game); return `<div class="panel msg ${r.read_at ? "" : "new"}" data-id="${r.id}">
      <div class="note"><b>${KIND[r.kind] || "Message"}</b>${g ? " · " + esc(g.title) : ""} · ${new Date(r.created_at).toLocaleString()}</div>
      <p>${esc(r.body)}</p>${r.device ? `<div class="note">${esc(r.device)}</div>` : ""}
      <div class="ab-btns">${r.reply_to ? `<a class="btn btn-primary btn-sm" href="https://mail.google.com/mail/?authuser=verdantarcade@gmail.com&view=cm&fs=1&to=${encodeURIComponent(r.reply_to)}&su=${encodeURIComponent("Your message to Verdant Arcade")}" target="_blank" rel="noopener">Reply by email</a>` : ""}<button class="btn btn-ghost btn-sm" data-read="${r.read_at ? "" : 1}">${r.read_at ? "Mark as new" : "Mark as read"}</button><button class="btn btn-ghost btn-sm" data-del>Delete</button></div></div>`; }).join("") || `<div class="empty">No messages yet.</div>`;
  }
  $("#inboxList").addEventListener("click", async e => {
    const b = e.target.closest("button"), m = e.target.closest(".msg"); if (!b || !m) return;
    if (b.hasAttribute("data-del") && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Tap again to delete"; return; }
    try { await (b.hasAttribute("data-del") ? A.deleteMessage(m.dataset.id) : A.markMessage(m.dataset.id, !!b.dataset.read)); } catch (x) { toast("That didn't work. Try again."); }
    renderInbox();
  });

  /* ---------------- how to play ---------------- */
  const isTouch = () => matchMedia("(hover:none),(pointer:coarse)").matches;
  const padOn = () => { try { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].some(g => g && g.connected); } catch (e) { return false; } };
  function howtoHTML(g, full) {
    const h = g.howto || {};
    let rows = [["📱", "Touch", h.touch], ["⌨️", "Keyboard", h.keys], ["🎮", "Controller", h.pad]].filter(r => r[2]);
    const first = padOn() ? "Controller" : isTouch() ? "Touch" : "Keyboard";
    rows.sort((a, b) => (b[1] === first) - (a[1] === first));
    if (!full) rows = rows.slice(0, isTouch() && !padOn() ? 1 : 2);
    return `<div class="howto"><div class="howto-h"><span class="eyebrow">How to play</span><h3>${esc(g.title)}</h3></div>
      ${h.goal ? `<p class="howto-goal">${esc(h.goal)}</p>` : ""}
      ${rows.map(([i, n, list]) => `<div class="howto-row"><b>${i} ${n}</b><ul>${list.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}
      ${full && h.tips ? `<div class="howto-row"><b>💡 Tips</b><ul>${h.tips.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
      ${!full ? `<p class="note" style="margin:0">Tap <b>?</b> during the game for all controls.</p>` : ""}</div>`;
  }
  function openHow() { if (!current) return; $("#howBody").innerHTML = howtoHTML(current, true); $("#howModal").classList.add("open"); }
  const closeHow = () => $("#howModal").classList.remove("open");
  $("#helpBtn").onclick = openHow; $("#howClose").onclick = closeHow; $("#howOk").onclick = closeHow;
  $("#howModal").addEventListener("click", e => { if (e.target.id === "howModal") closeHow(); });

  /* fullscreen (+ landscape lock for wide games on phones that allow it) */
  /* Real fullscreen where the browser allows it; everywhere else (iPhone Safari)
     the player expands to cover the whole window with the controls tucked in a corner. */
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const reflow = () => { [60, 250, 600].forEach(ms => setTimeout(() => window.dispatchEvent(new Event("resize")), ms)); };
  async function enterFS() {
    const el = $("#player");
    el.classList.add("fs"); $("#fsBtn").textContent = "✕"; $("#fsBtn").title = "Exit fullscreen";
    try {
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: "hide" });
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      if (current && !current.fill && current.w > current.h && screen.orientation && screen.orientation.lock) await screen.orientation.lock("landscape").catch(() => {});
    } catch (e) { /* CSS full-window mode still applies */ }
    reflow();
  }
  async function exitFS() {
    $("#player").classList.remove("fs", "fs-open"); $("#fsBtn").textContent = "⛶"; $("#fsBtn").title = "Fullscreen";
    try { if (fsEl()) await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen()); } catch (e) {}
    try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (e) {}
    reflow();
  }
  const sndLabel = () => { $("#sndBtn").textContent = GG.audio.label(); $("#sndBtn").title = GG.audio.title(); };
  sndLabel(); $("#sndBtn").onclick = () => { GG.audio.cycle(); sndLabel(); toast(GG.audio.title()); };
  $("#fsBtn").onclick = () => $("#player").classList.contains("fs") ? exitFS() : enterFS();
  let fsMoreT = 0;
  $("#fsMore").onclick = () => { const p = $("#player"); p.classList.add("fs-open"); clearTimeout(fsMoreT); fsMoreT = setTimeout(() => p.classList.remove("fs-open"), 5000); };
  ["fullscreenchange", "webkitfullscreenchange"].forEach(ev => document.addEventListener(ev, () => { if (!fsEl() && $("#player").classList.contains("fs")) exitFS(); else reflow(); }));
  window.addEventListener("orientationchange", reflow);
  window.addEventListener("pagehide", () => D.saveGames());
  document.addEventListener("visibilitychange", () => { if (document.hidden) D.saveGames(); });
  setInterval(() => { if (current) D.saveGames(); }, 30000);
  window.addEventListener("gamepadconnected", () => { if (current) toast("🎮 Controller connected"); });

  /* ---------------- player ---------------- */
  // openGame("daily") starts today's challenge instead of a normal game.
  let stopGame = null, cancelBreak = null, current = null, sessionStart = 0, lastScore = 0, daily = null, opened = 0;
  function openGame(id) {
    const day = id === "daily" ? GG.daily.today() : null, g = gameById(day ? day.game : id); if (!g) return;
    closeNext(); daily = day;
    current = g; lastScore = 0; opened = 0;
    $("#pTitle").textContent = day ? `Daily: ${g.title}` : g.title; $("#pScore").textContent = "0";
    $("#player").classList.add("open"); document.body.style.overflow = "hidden";
    GG.ads.mount($("#player"));
    const stage = $("#stage"), cv = $("#gameCanvas");
    cv.style.width = cv.style.height = "0px";
    stage.querySelectorAll(".rotate-hint").forEach(n => n.remove());
    if (!g.fill && g.w > g.h && innerHeight > innerWidth) stage.insertAdjacentHTML("beforeend", `<div class="rotate-hint">↻ Turn your phone sideways for a bigger view</div>`);
    cancelBreak = GG.ads.adBreak(stage, () => {
      cancelBreak = null; sessionStart = opened = performance.now();
      stopGame = GG.launch(g, cv, {
        tag: D.me.name !== "Guest" ? D.me.name : "",
        daily: day,
        pad: () => toast("🎮 Controller connected"),
        score: n => { $("#pScore").textContent = n; lastScore = n; },
        over: n => {
          const secs = (performance.now() - sessionStart) / 1000; sessionStart = performance.now();
          const r = D.recordPlay(g.id, n, secs, !!day); if (day) dailyDone(day, n); setTimeout(() => D.saveGames(), 300);
          toast(day ? `${n} points ${GG.daily.medal(day, n)} · best today ${D.daily(day.day).score}` : `Game over · ${n} points · +${r.xp} XP`);
          if (r.levelUp) levelUp(r.levelUp);
        }
      });
    }, (day ? `<div class="panel" style="width:100%;text-align:left"><span class="eyebrow">Daily challenge</span><h3 style="font-size:20px;margin:4px 0">${esc(day.name)}</h3><p class="note" style="margin:0">${esc(day.rule)} Goals: 🥉 ${day.goals[0]} · 🥈 ${day.goals[1]} · 🥇 ${day.goals[2]}</p></div>` : "") + howtoHTML(g, false));
    if (location.hash !== "#play-" + id) location.hash = "play-" + id;
  }
  function closeGame() {
    closeHow(); if ($("#player").classList.contains("fs")) exitFS();
    if (cancelBreak) cancelBreak(); cancelBreak = null;
    if (stopGame) {
      stopGame(); stopGame = null;
      const secs = (performance.now() - sessionStart) / 1000;
      if (current && secs > 5) { const r = D.recordPlay(current.id, current.endless ? lastScore : null, secs, !!daily); if (r.levelUp) levelUp(r.levelUp); }
      if (daily) dailyDone(daily, lastScore); // leaving mid-run still counts what you had
      if (performance.now() - opened > 20000) suggest(current, lastScore, daily);
    }
    $("#player").classList.remove("open"); document.body.style.overflow = "";
    setTimeout(() => D.saveGames(), 50);
    current = daily = null;
  }
  // Someone who came straight to a game from a link has no page of ours behind them, so closing shows the home page.
  let direct = location.hash.startsWith("#play-");
  $("#closePlayer").onclick = () => { closeGame(); if (direct) { direct = false; location.hash = "home"; } else history.back(); };
  /* share: /play/<id>/ has the game's own picture for link previews, then opens the game */
  $("#gameShareBtn").onclick = () => daily ? share("Verdant Arcade daily challenge", `Try today's ${current.title} challenge with me`, "https://verdantarcade.com/#daily") : current && share(current.title, `Play ${current.title} with me, free in your browser`, `https://verdantarcade.com/play/${current.id}/`);
  document.addEventListener("click", e => {
    if (e.target.closest("a.guide-link")) return;
    const p = e.target.closest("[data-play]"); if (p) { e.preventDefault(); openGame(p.dataset.play); }
  });
  document.addEventListener("keydown", e => {
    if (!current) { if (e.key === "Escape") closeNext(); return; }
    if (e.key === "Escape") { if ($("#howModal").classList.contains("open")) closeHow(); else if ($("#player").classList.contains("fs")) exitFS(); else if (!current.ownEsc) $("#closePlayer").click(); }
    if (e.key === "F11" || (e.key.toLowerCase() === "f" && e.altKey)) { e.preventDefault(); $("#fsBtn").click(); }
  });

  /* ---------------- accounts ---------------- */
  const A = GG.auth;
  function renderAcct() {
    const b = $("#acctBtn"), L = D.level();
    if (!D.signedIn()) { b.className = "acct guest"; b.innerHTML = "Sign in"; return; }
    b.className = "acct";
    b.innerHTML = `<span class="lv" style="--p:${Math.round(L.into / L.need * 100)}%"><span>${L.level}</span></span><span class="nm">${esc(D.me.name)}</span>`;
  }
  $("#acctBtn").onclick = () => D.signedIn() ? (location.hash = "profile") : openAuth("signup");

  let tab = "signup";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const birthFields = () => {
    const y = new Date().getFullYear();
    return `<label class="lbl">Date of birth</label><div class="row2">
      <select class="field" id="aMonth" required><option value="">Month</option>${months.map((m, i) => `<option value="${i + 1}">${m}</option>`).join("")}</select>
      <select class="field" id="aYear" required><option value="">Year</option>${Array.from({ length: 100 }, (_, i) => `<option>${y - i}</option>`).join("")}</select></div>
      <p class="note" style="font-size:12px;margin:6px 0 0">We only use this to check you're old enough for an account. We don't store your birthday.</p>`;
  };
  function openAuth(t = "signup") { tab = t; $("#authModal").classList.add("open"); renderAuth(); setTimeout(() => { const f = $("#authForm input, #authForm select"); f && f.focus(); }, 50); }
  function closeAuth() { $("#authModal").classList.remove("open"); A.robotCheck(null); }
  $("#authClose").onclick = closeAuth;
  $("#authModal").addEventListener("click", e => { if (e.target.id === "authModal" || e.target.hasAttribute("data-close")) closeAuth(); });
  $("#authTabs").addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (b) { tab = b.dataset.tab; renderAuth(); } });
  document.addEventListener("click", e => { const b = e.target.closest("[data-auth]"); if (b) openAuth(b.dataset.auth); });

  A.onRecovery = () => { tab = "newpass"; renderAuth(); $("#authModal").classList.add("open"); };
  function renderAuth() {
    $$("#authTabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
    const real = A.mode === "supabase", f = $("#authForm"), robotBox = real && C.supabase.robotCheckKey ? `<div id="aRobot" style="margin-top:14px;min-height:65px"></div>` : "";
    A.robotCheck(null);
    if (tab === "newpass") {
      $("#authTitle").textContent = "Choose a new password";
      f.innerHTML = `<label class="lbl" for="aNew">New password (8+ characters)</label><input class="field" id="aNew" type="password" minlength="8" required autocomplete="new-password"><div class="err" id="aErr"></div><button class="btn btn-primary" style="width:100%;margin-top:6px" type="submit">Save password</button>`;
      return;
    }
    $("#authTitle").textContent = tab === "signup" ? "Create your account" : "Welcome back";
    if (tab === "signup" && A.blocked()) {
      f.innerHTML = `<div class="panel" style="margin-top:8px"><p class="note" style="margin:0">Accounts are for players aged 13 and up. You can still play every game, and your progress is saved on this device.</p></div><button type="button" class="btn btn-primary" style="width:100%;margin-top:12px" data-close>Keep playing</button>`;
      return;
    }
    if (tab === "signup") {
      f.innerHTML = `<label class="lbl" for="aNick">Nickname (shown on the leaderboard)</label><input class="field" id="aNick" maxlength="18" required autocomplete="nickname" value="${D.me.name === "Guest" ? "" : esc(D.me.name)}">
        ${real ? `<label class="lbl" for="aEmail">Email</label><input class="field" id="aEmail" type="email" required autocomplete="email">
        <label class="lbl" for="aEmail2">Type your email again</label><input class="field" id="aEmail2" type="email" required autocomplete="off">
        <p class="note warn" style="font-size:12px;margin:6px 0 0">⚠️ Please double-check your email. You'll use it to sign in, and if it has a typo we can't recover your account.</p>
        <label class="lbl" for="aPass">Password (8+ characters)</label><input class="field" id="aPass" type="password" minlength="8" required autocomplete="new-password">` : ""}
        ${birthFields()}
        ${robotBox}<div class="err" id="aErr"></div>
        <button class="btn btn-primary" style="width:100%;margin-top:6px" type="submit">Create account</button>
        ${real ? (C.supabase.google ? `<div class="divider">or</div><button type="button" class="btn btn-google" id="aGoogle">Continue with Google</button>` : "") : `<p class="note warn" style="font-size:12px;margin-top:10px">Prototype: accounts are saved on this device until the database is switched on. No email or password is needed yet.</p>`}`;
    } else if (real) {
      f.innerHTML = `<label class="lbl" for="aEmail">Email</label><input class="field" id="aEmail" type="email" required autocomplete="email">
        <label class="lbl" for="aPass">Password</label><input class="field" id="aPass" type="password" required autocomplete="current-password">
        ${robotBox}<div class="err" id="aErr"></div>
        <button class="btn btn-primary" style="width:100%;margin-top:6px" type="submit">Sign in</button>
        <button type="button" class="btn btn-ghost btn-sm" id="aForgot" style="margin-top:8px">Forgot password?</button>
        ${C.supabase.google ? `<div class="divider">or</div><button type="button" class="btn btn-google" id="aGoogle">Continue with Google</button>` : ""}`;
    } else {
      const list = A.deviceAccounts();
      f.innerHTML = list.length ? `<p class="note">Accounts on this device:</p><div class="acct-list">${list.map(a => `<button type="button" class="btn btn-ghost" style="justify-content:flex-start" data-switch="${esc(a.id)}">🌿 ${esc(a.name)}</button>`).join("")}</div>`
        : `<p class="note">No accounts on this device yet. <a href="#" id="toSignup">Create one</a>.</p>`;
    }
    A.robotCheck($("#aRobot"));
    const g = $("#aGoogle");
    if (g) g.onclick = async () => {
      if (tab === "signup" && !ageCheck()) return;
      try { await A.google(); } catch (e) { ($("#aErr").style.color = "", $("#aErr")).textContent = e.message; }
    };
    const fg = $("#aForgot");
    if (fg) fg.onclick = async () => { if (!C.supabase.emails) { ($("#aErr").style.color = "", $("#aErr")).textContent = "Password reset emails aren't switched on yet, so double-check your password. This is coming soon!"; return; } const em = $("#aEmail").value.trim(); if (!em) { ($("#aErr").style.color = "", $("#aErr")).textContent = "Type your email first."; return; } try { await A.resetPassword(em); ($("#aErr").style.color = "", $("#aErr")).textContent = "✅ Check your email for a reset link (and your spam folder)."; $("#aErr").style.color = "#86efac"; } catch (e) { ($("#aErr").style.color = "", $("#aErr")).textContent = e.message; } };
    const ts = $("#toSignup"); if (ts) ts.onclick = e => { e.preventDefault(); tab = "signup"; renderAuth(); };
    f.querySelectorAll("[data-switch]").forEach(b => b.onclick = () => { A.demoSwitch(b.dataset.switch); closeAuth(); toast("Signed in as " + D.me.name); });
  }
  function ageCheck() {
    const m = +$("#aMonth").value, y = +$("#aYear").value;
    if (!m || !y) { ($("#aErr").style.color = "", $("#aErr")).textContent = "Please enter your date of birth."; return false; }
    if (!A.ageOk(m, y)) { A.block(); renderAuth(); return false; }
    return true;
  }
  $("#authForm").addEventListener("submit", async e => {
    e.preventDefault();
    const err = $("#aErr"), btn = e.target.querySelector("[type=submit]");
    try {
      if (tab === "newpass") { btn.disabled = true; await A.updatePassword($("#aNew").value); closeAuth(); toast("Password updated. You're signed in."); return; }
      if (tab === "signup") {
        const nick = $("#aNick").value.trim();
        if (nick.length < 2) { err.textContent = "Pick a nickname with at least 2 characters."; return; }
        if (!ageCheck()) return;
        if (A.mode === "supabase") {
          const em = $("#aEmail").value.trim(), em2 = $("#aEmail2").value.trim();
          if (em.toLowerCase() !== em2.toLowerCase()) { err.textContent = "The two emails don't match. Please check for typos."; return; }
          if ($("#aPass").value.length < 8) { err.textContent = "Your password needs at least 8 characters."; return; }
          btn.disabled = true; btn.textContent = "Creating…";
          const r = await A.signUp({ nickname: nick, email: $("#aEmail").value.trim(), password: $("#aPass").value });
          if (r === "check-email") { $("#authForm").innerHTML = `<div class="panel"><p class="note" style="margin:0">Almost there! We sent a confirmation link to your email. Open it on this device to finish.</p></div>`; return; }
        } else A.demoCreate(nick);
        closeAuth(); toast(A.mode === "supabase" ? `Welcome, ${D.me.name}! You're signed in as ${(D.account && D.account.email) || "you"}.` : `Welcome, ${D.me.name}! Your progress is now saved.`); location.hash = "profile";
      } else {
        btn.disabled = true; btn.textContent = "Signing in…";
        await A.signIn({ email: $("#aEmail").value.trim(), password: $("#aPass").value });
        closeAuth(); toast("Welcome back, " + D.me.name);
      }
    } catch (ex) { err.textContent = ex.message || "Something went wrong. Try again."; if (btn) { btn.disabled = false; btn.textContent = tab === "newpass" ? "Save password" : tab === "signup" ? "Create account" : "Sign in"; } }
  });

  function levelUp(n) {
    const d = document.createElement("div"); d.className = "lvlup"; d.innerHTML = `<div>Level ${n}!</div>`;
    document.body.appendChild(d); setTimeout(() => d.remove(), 1900);
  }

  /* ---------------- profile ---------------- */
  const fmtTime = s => s < 60 ? Math.round(s) + "s" : s < 3600 ? Math.round(s / 60) + " min" : (s / 3600).toFixed(1) + " h";
  function renderProfile() {
    const m = D.me, L = D.level(), signed = D.signedIn(), acc = D.account;
    $("#pfLevel").textContent = L.level;
    $("#pfRing").style.setProperty("--p", Math.round(L.into / L.need * 100) + "%");
    $("#pfName").textContent = m.name;
    $("#pfKind").textContent = signed ? (acc.provider === "device" ? "Account · saved on this device" : "Account · " + (acc.email || "")) : "Guest · progress saved on this device";
    $("#pfXp").style.width = Math.round(L.into / L.need * 100) + "%";
    $("#pfXpText").textContent = `${L.into} / ${L.need} XP to level ${L.level + 1} · ${m.xp.toLocaleString()} XP total`;
    $("#pfActions").innerHTML = signed ? (A.owner ? `<a class="btn btn-primary" href="#inbox">✉️ Read messages</a>` : "") : `<button class="btn btn-primary" data-auth="signup">Create account</button><button class="btn btn-ghost" data-auth="signin">Sign in</button>`;
    $("#pfGuest").style.display = signed ? "none" : "";
    const plays = Object.values(m.plays).reduce((a, b) => a + b, 0), got = D.achievements().filter(a => a.at).length;
    $("#pfStats").innerHTML = stat("Games played", plays.toLocaleString(), "", "sky") + stat("Time played", fmtTime(m.playSeconds), "", "") +
      stat("Badges", `${got} / ${D.achievements().length}`, "", "sun") + stat("Daily streak", days(D.daily(GG.daily.key()).streak), `Longest: ${days(D.daily(GG.daily.key()).longest)}`, "leaf");
    $("#pfGames").innerHTML = GG.games.map(g => `<div class="panel gstat card" data-play="${g.id}"><canvas data-thumb="${g.id}"></canvas><div style="min-width:0"><div class="note" style="margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(g.title)}</div><b>${m.best[g.id] ? m.best[g.id].toLocaleString() : "—"}</b><div class="note" style="margin:0;font-size:12px">${m.plays[g.id] || 0} play${(m.plays[g.id] || 0) === 1 ? "" : "s"}</div></div></div>`).join("");
    $$("#pfGames canvas[data-thumb]").forEach(bindThumb);
    const ach = D.achievements();
    $("#pfBadgeCount").textContent = `${got} of ${ach.length} unlocked`;
    $("#pfBadges").innerHTML = ach.map(a => `<div class="badge-card ${a.at ? "got" : "locked"}"><div class="ic">${a.icon}</div><h4>${a.title}</h4><p>${a.desc}</p>${a.at ? `<p style="color:var(--leaf)">✓ ${new Date(a.at).toLocaleDateString()}</p>` : ""}</div>`).join("");
    $("#pfNick").value = m.name === "Guest" ? "" : m.name;
    $("#pfDataNote").textContent = !signed ? "You're playing as a guest. Your progress lives in this browser only. Clearing your browser data will erase it."
      : acc.provider === "device" ? "This prototype account lives in this browser. Once the database is switched on, accounts sync across devices."
      : "Your progress is saved to your account and syncs across devices. Deleting your account erases all of it.";
    $("#pfSignOut").style.display = $("#pfDelete").style.display = signed ? "" : "none";
  }
  $("#pfNick").addEventListener("change", e => { D.setName(e.target.value.trim() || "Guest"); toast("Nickname saved"); });
  $("#pfSignOut").onclick = async () => { await A.signOut(); toast("Signed out. Playing as guest."); };
  let delArm = 0;
  $("#pfDelete").onclick = async () => {
    if (Date.now() - delArm > 4000) { delArm = Date.now(); $("#pfDelete").textContent = "Tap again to delete forever"; setTimeout(() => { $("#pfDelete").textContent = "Delete account"; }, 4000); return; }
    await A.deleteAccount(); toast("Account deleted"); $("#pfDelete").textContent = "Delete account";
  };

  /* ---------------- install as an app (Android / desktop Chrome) ---------------- */
  let installEvt = null;
  if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; const b = $("#installBtn"); if (b) b.hidden = false; });
  window.addEventListener("appinstalled", () => { installEvt = null; const b = $("#installBtn"); if (b) b.hidden = true; toast("📲 Verdant Arcade is on your home screen!"); });
  if ($("#installBtn")) $("#installBtn").onclick = async () => { if (!installEvt) return; installEvt.prompt(); try { await installEvt.userChoice; } catch (e) {} installEvt = null; $("#installBtn").hidden = true; };

  /* ---------------- router ---------------- */
  // Old links to sections that now have their own page.
  const MOVED = { tracker: "/giving/", impact: "/giving/", charities: "/giving/", why: "/giving/", help: "/about/", privacy: "/privacy/" };
  function route() {
    const h = (location.hash || "#home").slice(1);
    // A link to a game we no longer have falls through to the home page.
    if (h === "play-daily" || (h.startsWith("play-") && gameById(h.slice(5)))) { if (!current) openGame(h.slice(5)); return; }
    if (current) closeGame();
    if (MOVED[h]) { location.replace(MOVED[h]); return; }
    const v = $("#view-" + h) ? h : "home";
    $$(".view").forEach(el => el.classList.toggle("active", el.id === "view-" + v));
    $$("#nav a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + v));
    window.scrollTo(0, 0);
    requestAnimationFrame(() => {
      $$(".view.active canvas[data-thumb]").forEach(bindThumb);
      GG.ads.mount($(".view.active"));
    });
    if (v === "home") renderHome();
    if (v === "daily") renderDaily();
    if (v === "inbox") renderInbox();
    if (v === "games") renderLibrary();
    if (v === "leaderboard") renderLeaderboard();
    if (v === "profile") renderProfile();
  }
  window.addEventListener("hashchange", route);

  /* ---------------- boot ---------------- */
  function renderAll() {
    renderAcct();
    if ($("#view-leaderboard").classList.contains("active")) renderLeaderboard();
    if ($("#view-profile").classList.contains("active")) renderProfile();
  }
  D.on(renderAll);
  // Emberglyph and Meadow Forager already have the big cards at the top.
  renderGrid($("#homeGrid"), GG.games.filter(g => !["emberglyph", "meadow-forager"].includes(g.id)).slice(0, 6), false);
  D.onUnlock(a => setTimeout(() => toast(`${a.icon} Badge unlocked: ${a.title}`), 900));
  GG.auth.onChange(() => { renderAll(); if (current) return; if ($("#view-home").classList.contains("active")) renderHome(); if ($("#view-daily").classList.contains("active")) renderDaily(); if ($("#view-inbox").classList.contains("active")) renderInbox(); });
  GG.auth.init();
  renderAll();
  route();
  setTimeout(() => $$("canvas[data-thumb]").forEach(bindThumb), 300); // re-measure after fonts load
})();
