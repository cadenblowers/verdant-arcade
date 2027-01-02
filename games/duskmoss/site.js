// The game's link to Verdant Arcade: scores go to the page around it, and the
// site's sound button (saved as va_audio) turns sound off here too.
(function () {
  const inSite = parent !== window;
  if (inSite) window.vaPost = (m) => parent.postMessage(Object.assign({ va: 1 }, m), location.origin);
  const read = () => { let a = null; try { a = inSite && JSON.parse(localStorage.getItem('va_audio')); } catch (e) { } return Object.assign({ sfx: 1, music: 1 }, a); };
  window.SITE_SOUND = read();
  addEventListener('storage', (e) => { if (e.key === 'va_audio') { window.SITE_SOUND = read(); AUDIO.setVol(); } });
})();
