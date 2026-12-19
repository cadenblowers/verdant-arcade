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

  GG.ads = {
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
      box.className = "adbreak";
      let t = A.adBreakSeconds;
      box.innerHTML = `<div class="adbreak-in">${howto}
        <div class="ad"><b>Advertisement</b><span>Ad break · placeholder</span></div>
        <div class="note">Ads keep every game free. 90% of what they earn funds nature.</div>
        <button class="btn btn-ghost btn-sm" disabled>Starting in ${t}…</button></div>`;
      stageEl.appendChild(box);
      if (A.provider === "adsense") GG.data.recordImpression(1);
      const btn = box.querySelector("button");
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
