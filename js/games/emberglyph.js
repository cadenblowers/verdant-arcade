/* Emberglyph: Verdant Arcade's online world, drawn entirely from text characters.
 * The game lives in its own page (games/emberglyph/index.html) and runs inside the
 * player in an iframe. The shared world runs in worker/realm.js on Cloudflare.
 * Its score is the xp earned in this visit. */
(function () {
  const cover = new Image();
  cover.src = "games/emberglyph/cover.jpg";
  GG.registerGame({
    id: "emberglyph", title: "Emberglyph", category: "Adventure", tags: ["mmo", "mmorpg", "multiplayer", "online", "rpg", "ascii", "text", "fantasy", "boss", "fishing", "racing", "story"],
    desc: "Online world made of glowing text: explore with other players, fight bosses together, fish, race and solve the mystery of the missing name.",
    w: 1, h: 1, frame: "games/emberglyph/index.html", featured: true, endless: true, // there is no game over, so leaving counts the score
    howto: {
      goal: "Everyone shares one world. Find Maren by the well in Lanternrest for your first job, then level up, find better gear and work your way out to the King's Ring and the library under the well. When the Ink Tide or the Spill arrives, team up: everyone who helps gets paid.",
      touch: ["Drag anywhere to walk, or tap the ground", "Tap a monster to fight it, a person to talk", "Buttons on the right: attack, bolt, mend, cleave, potion, horse", "Pinch to zoom"],
      keys: ["WASD or arrows to walk · F to talk", "Space attack · 2 bolt · 3 mend · 4 cleave", "Q potion · R horse · B bag · M map · Enter chat"],
      pad: ["Left stick to walk · A to attack or talk", "X bolt · Y mend · B cleave · RB potion · LB horse", "View for the map · Menu for the menu"],
      tips: ["Ride your horse between places: it is almost twice as fast", "Tap another player to invite them to a party of up to five", "Come back each day for a gift that grows for a week", "Lantern Night is the weekly game night: one hour with more events and better rewards. The first screen shows when the next one is", "Sign in to the site and your character follows you to other devices"]
    },
    thumb(ctx, w, h, t) {
      ctx.fillStyle = "#07080f"; ctx.fillRect(0, 0, w, h);
      if (cover.complete && cover.naturalWidth) { const s = Math.max(w / cover.naturalWidth, h / cover.naturalHeight), a = cover.naturalWidth * s, b = cover.naturalHeight * s; ctx.drawImage(cover, (w - a) / 2, (h - b) / 2, a, b); }
      ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `700 ${Math.max(7, h * 0.05)}px ui-monospace,Menlo,Consolas,monospace`;
      for (let i = 0; i < 16; i++) { const k = (t * 0.12 + i * 0.618) % 1; ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8; ctx.fillStyle = i % 3 ? "#ff9a4a" : "#ffd98a"; ctx.fillText("ember*+glyph.'&"[i % 15], w * ((i * 0.377) % 1) + Math.sin(t + i) * w * 0.02, h * (1 - k)); }
      ctx.restore();
    }
  });
})();
