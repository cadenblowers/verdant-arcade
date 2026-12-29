/* The message box on /contact/. Messages go to the database through send_message()
 * (see supabase/schema.sql). Only the site owner can read them. */
(function () {
  const $ = s => document.querySelector(s), S = GG.config.supabase, f = $("#msgForm"), err = $("#mErr");
  const want = new URLSearchParams(location.search).get("game");
  if (want && [...$("#mGame").options].some(o => o.value === want)) $("#mGame").value = want;

  // Signed-in players can ask for a reply. The sign-in library is only loaded if this browser has a session.
  let session = null, sb = null;
  const ready = (async () => {
    try {
      if (!localStorage.getItem("sb-" + new URL(S.url).hostname.split(".")[0] + "-auth-token")) return;
      await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
      sb = window.supabase.createClient(S.url, S.anonKey);
      session = (await sb.auth.getSession()).data.session;
      if (session) $("#mReplyRow").hidden = false;
    } catch (e) { /* carry on as a guest */ }
  })();

  const note = $("#mNote"), base = note.textContent;
  $("#mKind").onchange = () => { note.textContent = base + ($("#mKind").value === "bug" ? " To help us fix it, we also send your browser and device type and screen size." : ""); };

  f.addEventListener("submit", async e => {
    e.preventDefault();
    const body = $("#mBody").value.trim(), kind = $("#mKind").value, btn = f.querySelector("[type=submit]");
    err.textContent = "";
    if (body.length < 2) { err.textContent = "Please write a message first."; return; }
    btn.disabled = true; btn.textContent = "Sending…";
    try {
      // Simple bots fill in the hidden box. People can't see it.
      if (!$("#mSite").value) {
        await Promise.race([ready, new Promise(r => setTimeout(r, 4000))]);
        if (sb && session) session = (await sb.auth.getSession()).data.session;
        const r = await fetch(S.url + "/rest/v1/rpc/send_message", {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: S.anonKey, Authorization: "Bearer " + (session ? session.access_token : S.anonKey) },
          body: JSON.stringify({ p_kind: kind, p_body: body, p_game: $("#mGame").value || null, p_reply: !!session && $("#mReply").checked,
            p_device: kind === "bug" ? (navigator.userAgent.slice(0, 240) + " · " + screen.width + "x" + screen.height).slice(0, 300) : null })
        });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || "failed");
      }
      f.innerHTML = `<h2 style="margin:0 0 8px">Thank you!</h2><p style="margin:0 0 14px">Your message is on its way to us.</p><a class="btn btn-primary" href="/#games">Back to the games</a>`;
      f.scrollIntoView({ block: "center" });
    } catch (x) {
      btn.disabled = false; btn.textContent = "Send message";
      err.textContent = x.message === "busy" ? "We're getting a lot of messages right now. Please try again in an hour." : "Your message wasn't sent. Check your connection and try again. Your text is still here.";
    }
  });
})();
