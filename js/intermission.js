/* ------------------------------------------------------------------
 * Ad manager. All ad placements go through here so the provider can be
 * swapped (off → Google AdSense) in one place.
 * Rules we follow: no pop-ups, nothing covering gameplay, at most one
 * ad break before a game starts, never ask people to click ads.
 * ------------------------------------------------------------------ */
(function () {
  const A = GG.config.ads, LIVE = A.provider === "adsense";
  document.documentElement.classList.toggle("no-ads", !LIVE);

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
      if (!LIVE) return; // empty slots stay hidden until real ads are on
      root.querySelectorAll("[data-ad]:not([data-ad-done])").forEach(el => {
        el.setAttribute("data-ad-done", "1");
        const type = el.getAttribute("data-ad");
        adsense(el, type);
      });
    },

    // How-to-play screen shown before a game starts. With AdSense H5 Games Ads,
    // call adBreak({type:'start', adBreakDone: done}) from the Play button.
    adBreak(stageEl, done, howto = "") {
      const box = document.createElement("div");
      box.className = "intermission";
      box.innerHTML = `<div class="intermission-in">${howto}
        <button class="btn btn-primary">▶ Play</button></div>`;
      stageEl.appendChild(box);
      if (LIVE && !dismissed) checkBlocked(isBlocked => {
        if (!isBlocked || !box.isConnected) return;
        const n = document.createElement("div"); n.className = "ab-note";
        n.innerHTML = `<b>🛡️ Looks like you have an ad blocker on</b>
          <p>Verdant Arcade is free because of advertising. If you can, please allow ads on <b>verdantarcade.com</b>. They never pop up or cover the game.</p>
          <div class="ab-btns"><button class="btn btn-primary btn-sm" data-ab="reload">I turned it off, reload</button><button class="btn btn-ghost btn-sm" data-ab="skip">Play anyway</button></div>`;
        box.querySelector(".intermission-in").prepend(n);
        n.querySelector('[data-ab="reload"]').onclick = () => location.reload();
        n.querySelector('[data-ab="skip"]').onclick = () => { dismissed = true; try { sessionStorage.setItem("va_ab_ok", "1"); } catch (e) {} n.remove(); };
      });
      box.querySelector(".intermission-in > button").onclick = () => { box.remove(); done(); };
      return () => box.remove();
    }
  };
})();
