// Fills in when the next Emberglyph game night is, in the visitor's own time zone.
// The day and time are set in games/emberglyph/night.js.
import { nightAt, nightWhen, span } from "/games/emberglyph/night.js";
const put = (k, s) => document.querySelectorAll(`[data-night="${k}"]`).forEach(e => { if (e.textContent !== s) e.textContent = s; });
function draw() {
  const now = Date.now(), n = nightAt(now);
  put("label", n.on ? "On now · Emberglyph" : "Weekly game night · Emberglyph");
  put("when", n.on ? `On now, for ${span(n.end - now)} more` : `${nightWhen(n.start)} (in ${span(n.start - now)})`);
  put("play", n.on ? "▶ Join now" : "▶ Play Emberglyph");
}
draw();
setInterval(draw, 20000);
document.addEventListener("visibilitychange", draw);
