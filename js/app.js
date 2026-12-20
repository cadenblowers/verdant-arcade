// If an ad blocker stops the ad script loading, games must still start.
window.GG = window.GG || {};
GG.ads = GG.ads || { mount() {}, checkBlocked(cb) { cb(true); }, adBreak(stage, done) { done(); return () => {}; } };
/* App: routing, rendering of every page, the game player. */
(function () {
  const C = GG.config, D = GG.data, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const money = GG.money;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const charity = id => C.charities.find(c => c.id === id) || C.charities[0];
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
    const plays = D.me.plays[g.id] || 0, best = D.me.best[g.id];
    return `<div class="card" data-play="${g.id}">
      <div class="thumb"><canvas data-thumb="${g.id}"></canvas><div class="play"><span>▶</span></div></div>
      <div class="meta"><h3>${esc(g.title)}</h3><div class="desc">${esc(g.desc)}</div>
      <div class="row"><span class="badge">${esc(g.category)}</span><span>${best ? "Best " + best : plays ? plays + " plays" : "New"}</span></div></div></div>`;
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
  function renderStats() {
    const T = D.totals();
    $("#topTotal").innerHTML = `🌍 <b>${money(T.totalToNature, 0)}</b> to nature`;
    $("#homeStats").innerHTML =
      stat("Total generated", money(T.totalRaised, 0), "ad revenue + direct donations", "") +
      stat("Sent to nature", money(T.totalToNature, 0), "receipts published", "leaf") +
      stat("Players on the board", T.players.toLocaleString(), "", "sky") +
      stat("Donation share", "90%", "of ad revenue · 10% runs the site", "sun");
    $("#trkStats").innerHTML =
      stat("Total generated", money(T.totalRaised), "ads + direct donations") +
      stat("Ad revenue received", money(T.adRevenue), D.adsLive || D.mode === "sample" ? T.impressions.toLocaleString() + " ad impressions" : "ads aren't live yet", "sky") +
      stat("Operating costs (10%)", money(T.ops), "hosting, domain, licences", "sun") +
      stat("Donated from ads (90%)", money(T.adDonations), money(T.pending) + " awaiting payout", "leaf") +
      stat("Direct donations", money(T.direct), "donor → charity directly", "leaf") +
      stat("Total sent to nature", money(T.totalToNature), "paid out + direct", "leaf");
    $("#trkStats").style.gridTemplateColumns = "repeat(auto-fill,minmax(180px,1fr))";
    const max = Math.max(1, ...C.charities.map(c => T.byCharity[c.id] + (T.directByCharity[c.id] || 0)));
    $("#trkCharities").innerHTML = C.charities.map(c => {
      const v = T.byCharity[c.id] + (T.directByCharity[c.id] || 0);
      return `<div><div style="display:flex;justify-content:space-between;font-size:14px;margin-bottom:5px"><span>${c.icon} ${c.name}</span><b>${money(v)}</b></div>
        <div class="bar"><i style="width:${v / max * 100}%;background:${c.color}"></i></div></div>`;
    }).join("");
    const L = D.ledger();
    $("#ledger tbody").innerHTML = L.length ? L.slice().reverse().map(r => `<tr>
      <td>${new Date(r.month + "-15").toLocaleString(undefined, { month: "short", year: "numeric" })}</td>
      <td class="num hide-s">${r.impressions.toLocaleString()}</td><td class="num">${money(r.adRevenue)}</td>
      <td class="num">${money(r.ops)}</td><td class="num">${money(r.donations)}</td>
      <td class="num" style="color:${r.receipts ? "var(--leaf)" : "var(--sun)"}">${r.receipts ? money(r.paidTotal) : "awaiting payout"}</td>
      <td>${r.receipts ? `<a href="#tracker" onclick="return false">View (${Object.keys(r.paid).length})</a>` : "—"}</td></tr>`).join("")
      : `<tr><td colspan="7" class="note" style="text-align:center;padding:24px">No revenue yet. The first month will appear here once the ad network pays out.</td></tr>`;
    // impact
    $("#impStats").innerHTML =
      stat("Sent to nature", money(T.totalToNature), "", "leaf") +
      stat("Charities funded", Object.values(T.byCharity).filter(Boolean).length + " / " + C.charities.length, "", "sky") +
      stat("Months reported", L.filter(r => r.receipts).length, "", "sun") +
      stat("Outcomes verified", "0", "awaiting first charity reports");
    $("#impGrid").innerHTML = C.charities.map(c => {
      const v = T.byCharity[c.id] + (T.directByCharity[c.id] || 0);
      return `<div class="panel charity"><div class="top"><div class="ico" style="background:${c.color}22">${c.icon}</div><div><h3>${c.name}</h3><div class="cause">${c.cause}</div></div></div>
        <div style="font-family:var(--display);font-size:26px;font-weight:700;color:${c.color}">${money(v)}</div>
        <div class="checks"><div class="pend">Reported outcome: <i>${c.outcomeUnit}</i>. We add it once the charity publishes it.</div></div>
        <a href="${c.url}" target="_blank" rel="noopener" class="note">Read their reports ↗</a></div>`;
    }).join("");
  }

  /* ---------------- charities ---------------- */
  function charityCard(c, pick) {
    return `<div class="panel charity ${pick ? "cause-pick" : ""} ${pick && D.me.cause === c.id ? "selected" : ""}" ${pick ? `data-cause="${c.id}" style="cursor:pointer"` : ""}>
      <div class="top"><div class="ico" style="background:${c.color}22">${c.icon}</div><div><h3>${c.name}</h3><div class="cause">${c.cause}</div></div></div>
      <div class="note">${c.what}</div>
      <div class="checks">${c.checks.map(([s, t]) => `<div class="${s}">${t}</div>`).join("")}</div>
      ${pick ? "" : `<a class="btn btn-ghost btn-sm" href="${c.url}" target="_blank" rel="noopener">Visit &amp; donate ↗</a>`}</div>`;
  }
  function renderCharities() {
    $("#criteria").innerHTML = C.vettingCriteria.map(c => `<li style="margin:4px 0">${c}</li>`).join("");
    $("#chGrid").innerHTML = C.charities.map(c => charityCard(c)).join("");
    $("#homeCharities").innerHTML = C.charities.slice(0, 3).map(c => charityCard(c)).join("");
    $("#causeSel").innerHTML = C.charities.map(c => `<option value="${c.id}">${c.icon} ${c.name} (${c.cause})</option>`).join("");
    $("#donateLinks").innerHTML = C.charities.map(c => `<a class="btn btn-ghost btn-sm" style="justify-content:space-between" href="${c.url}" target="_blank" rel="noopener"><span>${c.icon} ${c.name}</span><span>↗</span></a>`).join("");
  }

  /* ---------------- leaderboard ---------------- */
  let sortKey = "toNature";
  const colors = ["#4ade80", "#38bdf8", "#fbbf24", "#a78bfa", "#fb7185", "#2dd4bf"];
  function renderLeaderboard() {
    const P = D.players().sort((a, b) => b[sortKey] - a[sortKey]);
    $("#lbTable tbody").innerHTML = P.map((p, i) => {
      const ch = charity(p.cause);
      return `<tr class="${p.isMe ? "me" : ""}"><td class="rank ${i < 3 ? "r" + (i + 1) : ""}">${i + 1}</td>
        <td><span class="avatar" style="background:${colors[p.name.length % colors.length]}">${esc(p.name[0] || "?").toUpperCase()}</span>${esc(p.name)}<span class="lvl-tag">Lv ${p.level}</span>${p.isMe ? ' <span class="badge">you</span>' : ""}</td>
        <td class="hide-s" title="${ch.name}">${ch.icon} ${ch.cause}</td>
        <td class="num">${p.sample || D.adsLive ? "~" + money(p.adRevenue) : "—"}</td><td class="num">${money(p.donated)}</td>
        <td class="num" style="color:var(--leaf);font-weight:600">${money(p.toNature)}</td></tr>`;
    }).join("");
    $$("#lbTable th[data-sort]").forEach(th => th.textContent = th.textContent.replace(/ ▼$/, "") + (th.dataset.sort === sortKey ? " ▼" : ""));
    const me = P.find(p => p.isMe), rank = P.indexOf(me) + 1;
    $("#meStats").innerHTML = stat("Rank", "#" + rank, "of " + P.length, "sky") + (D.adsLive || D.mode === "sample" ? stat("Ad revenue", "~" + money(me.adRevenue), me.impressions + " impressions", "") : stat("Ad revenue", "—", "Ads aren't live yet", "")) + stat("To nature", money(me.toNature), "", "leaf");
    $("#nick").value = D.me.name === "Guest" ? "" : D.me.name;
    $("#causeSel").value = D.me.cause;
  }
  $("#lbTable thead").addEventListener("click", e => { const th = e.target.closest("[data-sort]"); if (th) { sortKey = th.dataset.sort; renderLeaderboard(); } });
  $("#nick").addEventListener("change", e => { D.setName(e.target.value.trim() || "Guest"); toast("Nickname saved"); });
  $("#causeSel").addEventListener("change", e => { D.setCause(e.target.value); toast("Your play now funds " + charity(e.target.value).name); });

  /* ---------------- help ---------------- */
  const shareURL = () => location.href.split("#")[0];
  const shareText = "I'm playing free games that fund rainforests, wildlife and clean energy 🌿";
  $("#shareBtn").onclick = async () => {
    if (navigator.share) { try { await navigator.share({ title: C.siteName, text: shareText, url: shareURL() }); } catch (e) { if (e.name !== "AbortError") $("#copyBtn").click(); } }
    else $("#copyBtn").click();
  };
  $("#copyBtn").onclick = async () => { try { await navigator.clipboard.writeText(shareURL()); toast("Link copied!"); } catch (e) { toast(shareURL()); } };
  $("#shareLinks").innerHTML = [
    ["X", `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=`],
    ["Facebook", "https://www.facebook.com/sharer/sharer.php?u="],
    ["Reddit", `https://www.reddit.com/submit?title=${encodeURIComponent(shareText)}&url=`]
  ].map(([n, u]) => `<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" data-share="${u}">${n}</a>`).join("");
  $("#shareLinks").addEventListener("click", e => { const a = e.target.closest("[data-share]"); if (a) a.href = a.dataset.share + encodeURIComponent(shareURL()); });
  $("#demoDon").onclick = () => { const v = +$("#demoAmt").value; if (v > 0) { D.logDemoDonation(v); toast(`Test donation of ${money(v)} logged (prototype only)`); } };

  /* ---------------- data mode toggle ---------------- */
  function renderToggle() { $$("#modeToggle button").forEach(b => b.classList.toggle("on", b.dataset.mode === D.mode)); }
  $("#modeToggle").addEventListener("click", e => { const b = e.target.closest("[data-mode]"); if (b) D.setMode(b.dataset.mode); });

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
  let stopGame = null, cancelBreak = null, current = null, sessionStart = 0;
  function openGame(id) {
    const g = gameById(id); if (!g) return;
    current = g;
    $("#pTitle").textContent = g.title; $("#pScore").textContent = "0";
    $("#pCause").innerHTML = `Your play is funding <b style="color:var(--text)">${charity(D.me.cause).icon} ${charity(D.me.cause).name}</b>. <a href="#leaderboard" id="chg">Change</a>`;
    $("#player").classList.add("open"); document.body.style.overflow = "hidden";
    GG.ads.mount($("#player"));
    const stage = $("#stage"), cv = $("#gameCanvas");
    cv.style.width = cv.style.height = "0px";
    stage.querySelectorAll(".rotate-hint").forEach(n => n.remove());
    if (!g.fill && g.w > g.h && innerHeight > innerWidth) stage.insertAdjacentHTML("beforeend", `<div class="rotate-hint">↻ Turn your phone sideways for a bigger view</div>`);
    cancelBreak = GG.ads.adBreak(stage, () => {
      cancelBreak = null; sessionStart = performance.now();
      stopGame = GG.launch(g, cv, {
        tag: D.me.name !== "Guest" ? D.me.name : "",
        pad: () => toast("🎮 Controller connected"),
        score: n => { $("#pScore").textContent = n; },
        over: n => {
          const secs = (performance.now() - sessionStart) / 1000; sessionStart = performance.now();
          const r = D.recordPlay(g.id, n, secs); setTimeout(() => D.saveGames(), 300);
          toast(`Game over · ${n} points · +${r.xp} XP`);
          if (r.levelUp) levelUp(r.levelUp);
        }
      });
    }, howtoHTML(g, false));
    if (location.hash !== "#play-" + id) location.hash = "play-" + id;
  }
  function closeGame() {
    closeHow(); if ($("#player").classList.contains("fs")) exitFS();
    if (cancelBreak) cancelBreak(); cancelBreak = null;
    if (stopGame) {
      stopGame(); stopGame = null;
      const secs = (performance.now() - sessionStart) / 1000;
      if (current && secs > 5) { const r = D.recordPlay(current.id, null, secs); if (r.levelUp) levelUp(r.levelUp); }
    }
    $("#player").classList.remove("open"); document.body.style.overflow = "";
    setTimeout(() => D.saveGames(), 50);
    current = null;
  }
  $("#closePlayer").onclick = () => { closeGame(); history.back(); };
  document.addEventListener("click", e => {
    const p = e.target.closest("[data-play]"); if (p) { e.preventDefault(); openGame(p.dataset.play); }
    if (e.target.id === "chg") closeGame();
  });
  document.addEventListener("keydown", e => {
    if (!current) return;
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
  function openAuth(t = "signup") { tab = t; renderAuth(); $("#authModal").classList.add("open"); setTimeout(() => { const f = $("#authForm input, #authForm select"); f && f.focus(); }, 50); }
  function closeAuth() { $("#authModal").classList.remove("open"); }
  $("#authClose").onclick = closeAuth;
  $("#authModal").addEventListener("click", e => { if (e.target.id === "authModal" || e.target.hasAttribute("data-close")) closeAuth(); });
  $("#authTabs").addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (b) { tab = b.dataset.tab; renderAuth(); } });
  document.addEventListener("click", e => { const b = e.target.closest("[data-auth]"); if (b) openAuth(b.dataset.auth); });

  A.onRecovery = () => { tab = "newpass"; renderAuth(); $("#authModal").classList.add("open"); };
  function renderAuth() {
    $$("#authTabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
    const real = A.mode === "supabase", f = $("#authForm");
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
        <div class="err" id="aErr"></div>
        <button class="btn btn-primary" style="width:100%;margin-top:6px" type="submit">Create account</button>
        ${real ? (C.supabase.google ? `<div class="divider">or</div><button type="button" class="btn btn-google" id="aGoogle">Continue with Google</button>` : "") : `<p class="note warn" style="font-size:12px;margin-top:10px">Prototype: accounts are saved on this device until the database is switched on. No email or password is needed yet.</p>`}`;
    } else if (real) {
      f.innerHTML = `<label class="lbl" for="aEmail">Email</label><input class="field" id="aEmail" type="email" required autocomplete="email">
        <label class="lbl" for="aPass">Password</label><input class="field" id="aPass" type="password" required autocomplete="current-password">
        <div class="err" id="aErr"></div>
        <button class="btn btn-primary" style="width:100%;margin-top:6px" type="submit">Sign in</button>
        <button type="button" class="btn btn-ghost btn-sm" id="aForgot" style="margin-top:8px">Forgot password?</button>
        ${C.supabase.google ? `<div class="divider">or</div><button type="button" class="btn btn-google" id="aGoogle">Continue with Google</button>` : ""}`;
    } else {
      const list = A.deviceAccounts();
      f.innerHTML = list.length ? `<p class="note">Accounts on this device:</p><div class="acct-list">${list.map(a => `<button type="button" class="btn btn-ghost" style="justify-content:flex-start" data-switch="${esc(a.id)}">🌿 ${esc(a.name)}</button>`).join("")}</div>`
        : `<p class="note">No accounts on this device yet. <a href="#" id="toSignup">Create one</a>.</p>`;
    }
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
    } catch (ex) { err.textContent = ex.message || "Something went wrong. Try again."; if (btn) { btn.disabled = false; btn.textContent = tab === "signup" ? "Create account" : "Sign in"; } }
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
    $("#pfActions").innerHTML = signed ? "" : `<button class="btn btn-primary" data-auth="signup">Create account</button><button class="btn btn-ghost" data-auth="signin">Sign in</button>`;
    $("#pfGuest").style.display = signed ? "none" : "";
    const plays = Object.values(m.plays).reduce((a, b) => a + b, 0), got = D.achievements().filter(a => a.at).length;
    $("#pfStats").innerHTML = stat("Games played", plays.toLocaleString(), "", "sky") + stat("Time played", fmtTime(m.playSeconds), "", "") +
      stat("Badges", `${got} / ${D.achievements().length}`, "", "sun") + (D.adsLive ? stat("Your ad revenue", "~" + money(D.estRevenue(m)), m.impressions.toLocaleString() + " impressions", "") : stat("Your ad revenue", "—", "Ads aren't live yet: waiting on Google AdSense approval", "")) +
      stat("Sent to nature", money(D.impactOf(m)), charity(m.cause).icon + " " + charity(m.cause).name, "leaf");
    $("#pfGames").innerHTML = GG.games.map(g => `<div class="panel gstat card" data-play="${g.id}"><canvas data-thumb="${g.id}"></canvas><div style="min-width:0"><div class="note" style="margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(g.title)}</div><b>${m.best[g.id] ? m.best[g.id].toLocaleString() : "—"}</b><div class="note" style="margin:0;font-size:12px">${m.plays[g.id] || 0} play${(m.plays[g.id] || 0) === 1 ? "" : "s"}</div></div></div>`).join("");
    $$("#pfGames canvas[data-thumb]").forEach(bindThumb);
    const ach = D.achievements();
    $("#pfBadgeCount").textContent = `${got} of ${ach.length} unlocked`;
    $("#pfBadges").innerHTML = ach.map(a => `<div class="badge-card ${a.at ? "got" : "locked"}"><div class="ic">${a.icon}</div><h4>${a.title}</h4><p>${a.desc}</p>${a.at ? `<p style="color:var(--leaf)">✓ ${new Date(a.at).toLocaleDateString()}</p>` : ""}</div>`).join("");
    $("#pfNick").value = m.name === "Guest" ? "" : m.name;
    $("#pfCause").innerHTML = C.charities.map(c => `<option value="${c.id}" ${c.id === m.cause ? "selected" : ""}>${c.icon} ${c.name} (${c.cause})</option>`).join("");
    $("#pfDataNote").textContent = !signed ? "You're playing as a guest. Your progress lives in this browser only. Clearing your browser data will erase it."
      : acc.provider === "device" ? "This prototype account lives in this browser. Once the database is switched on, accounts sync across devices."
      : "Your progress is saved to your account and syncs across devices. Deleting your account erases all of it.";
    $("#pfSignOut").style.display = $("#pfDelete").style.display = signed ? "" : "none";
  }
  $("#pfNick").addEventListener("change", e => { D.setName(e.target.value.trim() || "Guest"); toast("Nickname saved"); });
  $("#pfCause").addEventListener("change", e => { D.setCause(e.target.value); toast("Your play now funds " + charity(e.target.value).name); });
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
  function route() {
    const h = (location.hash || "#home").slice(1);
    if (h.startsWith("play-")) { if (!current) openGame(h.slice(5)); return; }
    if (current) closeGame();
    const v = $("#view-" + h) ? h : "home";
    $$(".view").forEach(el => el.classList.toggle("active", el.id === "view-" + v));
    $$("#nav a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + v));
    window.scrollTo(0, 0);
    requestAnimationFrame(() => {
      $$(".view.active canvas[data-thumb]").forEach(bindThumb);
      GG.ads.mount($(".view.active"));
    });
    if (v === "games") renderLibrary();
    if (v === "leaderboard") renderLeaderboard();
    if (v === "profile") renderProfile();
  }
  window.addEventListener("hashchange", route);

  /* ---------------- boot ---------------- */
  function renderAll() {
    renderStats(); renderToggle(); renderAcct();
    if ($("#view-leaderboard").classList.contains("active")) renderLeaderboard();
    if ($("#view-profile").classList.contains("active")) renderProfile();
  }
  D.on(renderAll);
  renderCharities();
  renderGrid($("#homeGrid"), GG.games.slice(0, 6), false);
  D.onUnlock(a => setTimeout(() => toast(`${a.icon} Badge unlocked: ${a.title}`), 900));
  GG.auth.onChange(renderAll);
  GG.auth.init();
  renderAll();
  route();
  setTimeout(() => $$("canvas[data-thumb]").forEach(bindThumb), 300); // re-measure after fonts load
})();
