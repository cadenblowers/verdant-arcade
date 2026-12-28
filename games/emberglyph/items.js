// Gear. An item is plain data: { i: id, s: slot, r: rarity, l: level, n: name, d: damage, h: health, c: crit %, m: mana a second }.
export const SLOTS = ['Blade', 'Coat', 'Charm'];
export const RARITY = [{ name: 'Plain', c: '#c9cde0' }, { name: 'Fine', c: '#6fe0a8' }, { name: 'Rare', c: '#7da2ff' }, { name: 'Storied', c: '#ffb04a' }];
const BASE = [['Sickle', 'Short sword', 'Longsword', 'Falchion', 'Glaive'], ['Jerkin', 'Quilted coat', 'Mail coat', 'Long coat', 'Brigandine'], ['Ring', 'Bell', 'Knot', 'Locket', 'Feather']];
const WORD = [['Worn', 'Farmhand\'s', 'Plain', 'Borrowed'], ['Bell-iron', 'Briarbound', 'River', 'Lamplit'], ['Moonpetal', 'Wisplight', 'Cairnstone', 'Thornwoven'], ['Kingsfall', 'Emberwritten', 'First Lantern', 'Antlered']];
const pick = (a, r) => a[Math.floor(r() * a.length)];

export function rollItem(id, lvl, rand, min = 0) {
  const q = rand(), r = Math.max(min, q < 0.6 ? 0 : q < 0.88 ? 1 : q < 0.98 ? 2 : 3), s = Math.floor(rand() * 3), p = lvl * (1 + r * 0.3) + r * 2;
  const it = { i: id, s, r, l: lvl, n: `${pick(WORD[r], rand)} ${pick(BASE[s], rand).toLowerCase()}`, d: 0, h: 0, c: 0, m: 0 };
  if (s === 0) it.d = Math.round(1 + p * 1.15); else if (s === 1) it.h = Math.round(8 + p * 6);
  const extra = r + (s === 2 ? 1 : 0); // charms are all bonus; better rarities add more to anything
  for (let k = 0; k < extra; k++) { const w = Math.floor(rand() * 4); if (w === 0) it.c += 3; else if (w === 1) it.m += 1; else if (w === 2) it.h += Math.round(5 + p * 1.6); else it.d += Math.round(1 + p * 0.3); }
  return it;
}
export const worth = it => Math.round((4 + it.l * 2.5) * (1 + it.r * 1.4));
export const describe = it => [it.d && `+${it.d} damage`, it.h && `+${it.h} health`, it.c && `+${it.c}% critical`, it.m && `+${it.m} mana a second`].filter(Boolean).join(', ');
export const totals = gear => gear.reduce((t, g) => { if (g) { t.d += g.d; t.h += g.h; t.c += g.c; t.m += g.m; } return t; }, { d: 0, h: 0, c: 0, m: 0 });
