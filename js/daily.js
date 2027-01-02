/* ------------------------------------------------------------------
 * Daily challenge and "play next" suggestions.
 *
 * Everyone gets the same challenge on the same day (days change at
 * midnight UTC). A game can be in the list if a run is short, ends by
 * itself, isn't helped by saved upgrades, and uses api.rng() / api.twist
 * (see engine.js). `goals` are the bronze, silver and gold scores.
 * Changing the list changes which challenge falls on which day.
 * ------------------------------------------------------------------ */
(function () {
  const LIST = [
    { game: "seed-drop", name: "Same seeds for everyone", rule: "Every player gets the same seeds in the same order today.", goals: [500, 1000, 2000] },
    { game: "thornblade", twist: "glass", name: "Glass blade", rule: "You only have 4 hearts, but every slash hits twice as hard.", goals: [200, 450, 900] },
    { game: "bee-line", name: "Same garden for everyone", rule: "Every player starts in the same garden today.", goals: [100, 250, 500] },
    { game: "wildfire-watch", twist: "dry", name: "Dry season", rule: "Your water tank holds 5 drops instead of 8.", goals: [120, 250, 450] },
    { game: "seed-drop", twist: "full", name: "Crowded planter", rule: "The planter starts with four plants already in it.", goals: [500, 1000, 2000] },
    { game: "thornblade", name: "Same waves for everyone", rule: "Every player faces the same enemies in the same places today.", goals: [250, 500, 1000] },
    { game: "bee-line", twist: "gold", name: "Gold rush", rule: "Every flower is golden, but your swarm flies much faster.", goals: [150, 350, 700] },
    { game: "wildfire-watch", name: "Same fires for everyone", rule: "Fires and wind follow the same pattern for every player today.", goals: [150, 300, 500] }
  ];
  const DAY = 864e5;
  const key = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);

  GG.daily = {
    list: LIST, key,
    of(day) {
      const n = Math.floor(Date.parse(day) / DAY);
      // Spread neighbouring days far apart, so their random numbers don't look alike.
      return Object.assign({ day, seed: Math.imul(n, 2654435761) >>> 0 }, LIST[n % LIST.length]);
    },
    today() { return this.of(key()); },
    msLeft: () => DAY - (Date.now() % DAY),
    medal: (c, score) => ["", "🥉", "🥈", "🥇"][c.goals.filter(g => score >= g).length]
  };

  // Good games to try after each one. A new game works without a line here:
  // it falls back to games of the same category and with the same tags.
  const NEXT = {
    "meadow-forager": ["emberglyph", "duskmoss", "thornblade"],
    "emberglyph": ["meadow-forager", "rootbound", "blob-haven"],
    "duskmoss": ["thornblade", "meadow-forager", "dead-acre"],
    "blob-haven": ["rewild", "emberglyph", "seed-drop"],
    "rewild": ["blob-haven", "seed-drop", "trail-rover"],
    "trail-rover": ["reef-rescue", "bee-line", "rewild"],
    "overgrowth": ["dead-acre", "thornblade", "grove-guardians"],
    "dead-acre": ["overgrowth", "thornblade", "grove-guardians"],
    "grove-guardians": ["rootwar", "wildfire-watch", "rootbound"],
    "rootbound": ["grove-guardians", "emberglyph", "rootwar"],
    "rootwar": ["grove-guardians", "rootbound", "wildfire-watch"],
    "thornblade": ["duskmoss", "overgrowth", "dead-acre"],
    "wildfire-watch": ["reef-rescue", "grove-guardians", "bee-line"],
    "reef-rescue": ["bee-line", "wildfire-watch", "trail-rover"],
    "bee-line": ["reef-rescue", "seed-drop", "wildfire-watch"],
    "seed-drop": ["bee-line", "rewild", "reef-rescue"]
  };
  // Three games like this one, ones they haven't played first.
  GG.playNext = function (id, plays = {}) {
    const g = GG.games.find(x => x.id === id); if (!g) return [];
    const pick = NEXT[id] || [];
    const like = x => pick.includes(x.id) ? 100 - pick.indexOf(x.id) : (x.category === g.category ? 5 : 0) + x.tags.filter(t => g.tags.includes(t)).length;
    return GG.games.filter(x => x.id !== id).sort((a, b) => like(b) - like(a)).slice(0, 5)
      .sort((a, b) => !!plays[a.id] - !!plays[b.id]).slice(0, 3);
  };
})();
