// Lantern Night, the weekly game night. This is the only place its day and time are set:
// the server, the game, the home page, /game-night/ and the calendar file all read it.
// After a change, run `node tools/build-pages.mjs` and update the words "Saturdays at 5 PM Pacific" in index.html and tools/.
export const NIGHT = { name: 'Lantern Night', day: 6, hour: 17, minutes: 60, zone: 'America/Los_Angeles' }; // day 0 is Sunday

const clock = new Intl.DateTimeFormat('en-US', { timeZone: NIGHT.zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
const wall = t => { const o = {}; for (const p of clock.formatToParts(t)) o[p.type] = +p.value; return Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute, o.second); }; // what a clock in that zone shows, as if it were UTC
const real = w => { let t = w; for (let i = 0; i < 3; i++) t += w - wall(t); return t; };

// The night that is on now, or the next one. Times are in milliseconds.
export function nightAt(now = Date.now()) {
  const d = new Date(wall(now)), ahead = (NIGHT.day - d.getUTCDay() + 7) % 7;
  for (let w = 0; ; w += 7) {
    const start = real(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + ahead + w, NIGHT.hour)), end = start + NIGHT.minutes * 60000;
    if (now < end) return { start, end, on: now >= start };
  }
}
// "Saturday at 5:00 PM, your time", from the clock of whoever is reading.
export const nightWhen = start => `${new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(start)} at ${new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(start)}, your time`;
export function span(ms) { // "2 days 3 h", "3 h 20 min", "12 min"
  const m = Math.max(1, Math.ceil(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24;
  return d ? `${d} day${d > 1 ? 's' : ''}${h ? ` ${h} h` : ''}` : h ? `${h} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`;
}
