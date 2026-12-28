/* Everything that talks to the CrazyGames SDK v3 lives here. The game also runs without it
 * (SDK blocked, or opened on another site): saves then go to localStorage and ads are skipped. */
(function () {
  let sdk = null, playing = false, loading = false;
  const call = fn => { try { return fn(); } catch (e) { return undefined; } };
  const later = (ms, v) => new Promise(r => setTimeout(() => r(v), ms));
  const local = {
    getItem(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    setItem(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const onMute = s => GG.audio.mute("platform", !!(s && s.muteAudio));

  window.PORTAL = {
    /* Resolves once saves can be read. On a domain the SDK doesn't know, init() takes about 7 seconds, so stop waiting. */
    async init() {
      const S = window.CrazyGames && window.CrazyGames.SDK; if (!S) return;
      const known = /(^|\.)crazygames\.|^localhost$|^127\.0\.0\.1$/.test(location.hostname) || /[?&]useLocalSdk=true/.test(location.search);
      const ok = await Promise.race([S.init().then(() => true, () => false), later(known ? 10000 : 2500, false)]);
      if (!ok || !["crazygames", "local"].includes(S.environment)) return;
      sdk = S;
      call(() => sdk.game.loadingStart()); loading = true;
      call(() => onMute(sdk.game.settings));
      call(() => sdk.game.addSettingsChangeListener(onMute));
    },
    loaded() { if (sdk && loading) { loading = false; call(() => sdk.game.loadingStop()); } },
    /* Saves go to the player's CrazyGames account when Progress Save is on, and to localStorage otherwise. */
    get(key) { if (sdk) { try { return sdk.data.getItem(key); } catch (e) {} } return local.getItem(key); },
    set(key, value) { if (sdk) { try { sdk.data.setItem(key, value); return; } catch (e) {} } local.setItem(key, value); },
    /* Call every frame with whether the player is in active play; only changes are reported. */
    gameplay(on) { if (on === playing) return; playing = on; if (sdk) call(() => on ? sdk.game.gameplayStart() : sdk.game.gameplayStop()); },
    happy() { if (sdk) call(() => sdk.game.happytime()); },
    /* Ask for a midgame ad, then call done() exactly once, whether or not an ad was shown. */
    midgame(done) {
      if (!sdk) return done();
      let ended = false, started = false;
      const end = () => { if (ended) return; ended = true; GG.audio.mute("ad", false); done(); };
      try {
        sdk.ad.requestAd("midgame", { adStarted() { if (ended) return; started = true; GG.audio.mute("ad", true); }, adFinished: end, adError: end });
      } catch (e) { return end(); }
      setTimeout(() => { if (!started) end(); }, 8000); // never leave the player stuck if no answer comes
    },
    touch() {
      const type = sdk && call(() => sdk.user.systemInfo.device.type);
      return type ? type !== "desktop" : matchMedia("(pointer: coarse)").matches;
    }
  };
})();
