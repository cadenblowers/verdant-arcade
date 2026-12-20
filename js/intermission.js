/* ------------------------------------------------------------------
 * Ad manager. All ad placements go through here so the provider can be
 * swapped (placeholder → Google AdSense / H5 Games ad breaks) in one place.
 * Rules we follow: no pop-ups, nothing covering gameplay, at most one
 * ad break before a game starts, never ask people to click ads.
 * ------------------------------------------------------------------ */
(function () {
  const A = GG.config.ads;
  const sizes = { leaderboard: "728×90 / responsive", rectangle: "300×250", inline: "Responsive in-feed" };

  function placeholder(el, type) {
    el.classList.add("ad");
    el.innerHTML = `<b>Advertisement</b><span>${sizes[type] || "Ad"} · placeholder</span>`;
  }

  function adsense(el, type) {
    el.innerHTML = `<ins class="adsbygoogle" style="display:block" data-ad-client="${A.adsenseClient}"
      data-ad-slot="${A.slots[type]}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
  }

  // Ad-blocker check: a "bait" box that blockers hide, plus whether Google's ad script loaded.
  let blocked = null;
  function checkBlocked(cb) {
    if (blocked !== null) return cb(blocked);
    const bait = document.createElement("div");
    bait.className = "adsbox ad-banner textads banner-ads pub_300x250";
    bait.style.cssText = "position:absolute;left:-9999px;top:-9999px;width:300px;height:250px;";
    bait.innerHTML = "&nbsp;"; document.body.appendChild(bait);
    setTimeout(() => {
      const cs = getComputedStyle(bait), hidden = !bait.offsetParent || bait.offsetHeight === 0 || cs.display === "none" || cs.visibility === "hidden";
      bait.remove();
      const tag = document.querySelector('script[src*="adsbygoogle"]');
      const scriptBlocked = !!tag && !(window.adsbygoogle && window.adsbygoogle.loaded);
      blocked = hidden || scriptBlocked; cb(blocked);
    }, 1500);
  }
  let dismissed = false; try { dismissed = sessionStorage.getItem("va_ab_ok") === "1"; } catch (e) {}

  GG.ads = {
    checkBlocked,
    // Render every [data-ad] element inside root.
    mount(root = document) {
      root.querySelectorAll("[data-ad]:not([data-ad-done])").forEach(el => {
        el.setAttribute("data-ad-done", "1");
        const type = el.getAttribute("data-ad");
        (A.provider === "adsense" ? adsense : placeholder)(el, type);
        if (A.provider === "adsense") GG.data.recordImpression(1);
      });
    },

    // Short ad break shown before a game starts. With AdSense H5 Games Ads,
    // replace the body with adBreak({type:'start', adBreakDone: done}).
    adBreak(stageEl, done, howto = "") {
      const box = document.createElement("div");
      box.className = "intermission";
      let t = A.adBreakSeconds;
      box.innerHTML = `<div class="intermission-in">${howto}
        <div class="ad"><b>Advertisement</b><span>Ad break · placeholder</span></div>
        <div class="note">Ads keep every game free. 90% of what they earn funds nature.</div>
        <button class="btn btn-ghost btn-sm" disabled>Starting in ${t}…</button></div>`;
      stageEl.appendChild(box);
      if (!dismissed) checkBlocked(isBlocked => {
        if (!isBlocked || !box.isConnected) return;
        const n = document.createElement("div"); n.className = "ab-note";
        n.innerHTML = `<b>🛡️ Looks like you have an ad blocker on</b>
          <p>Ads are how Verdant Arcade stays free and funds nature: 90% of what they earn goes to environmental charities. Please pause your ad blocker for <b>verdantarcade.com</b>, then reload. Our ads never pop up or cover the game.</p>
          <div class="ab-btns"><button class="btn btn-primary btn-sm" data-ab="reload">I turned it off, reload</button><button class="btn btn-ghost btn-sm" data-ab="skip">Play anyway</button></div>`;
        box.querySelector(".intermission-in").prepend(n);
        n.querySelector('[data-ab="reload"]').onclick = () => location.reload();
        n.querySelector('[data-ab="skip"]').onclick = () => { dismissed = true; try { sessionStorage.setItem("va_ab_ok", "1"); } catch (e) {} n.remove(); };
      });
      if (A.provider === "adsense") GG.data.recordImpression(1);
      const btn = box.querySelector(".intermission-in > button");
      const iv = setInterval(() => {
        t--;
        if (t <= 0) {
          clearInterval(iv);
          btn.disabled = false; btn.textContent = "▶ Play";
          btn.className = "btn btn-primary";
          btn.onclick = () => { box.remove(); done(); };
        } else btn.textContent = `Starting in ${t}…`;
      }, 1000);
      return () => { clearInterval(iv); box.remove(); };
    }
  };
})();
