/* Meadow Forager — a full pixel-art adventure that lives in its own page
 * (games/meadow-forager/index.html) and runs inside the player in an iframe.
 * It reports its score back with postMessage, so XP, badges and best scores
 * work the same as the built-in games. */
(function () {
  const sheet = new Image();
  sheet.src = "games/meadow-forager/sheet.png";
  const T = 16;
  const tile = (ctx, i, x, y) => ctx.drawImage(sheet, (i % 8) * T, Math.floor(i / 8) * T, T, T, x, y, T, T);
  const spr = (ctx, sx, sy, x, y) => ctx.drawImage(sheet, sx, sy, T, T, Math.round(x), Math.round(y), T, T);

  // A small hand-placed scene: meadow, path, pond, trees, mushrooms, the hero and a slime.
  function scene(ctx, t) {
    const r = GG.seeded(5);
    for (let y = 0; y < 10; y++) for (let x = 0; x < 16; x++) tile(ctx, r() < 0.08 ? 2 : r() < 0.5 ? 0 : 1, x * T, y * T);
    for (let x = 0; x < 16; x++) { tile(ctx, 7, x * T, 6 * T); tile(ctx, 13, x * T, 7 * T); }
    const pond = [[19, 20, 20, 21], [22, 23, 23, 24], [25, 26, 26, 27]];
    pond.forEach((row, j) => row.forEach((ti, i) => tile(ctx, ti, (11 + i) * T, (1 + j) * T)));
    spr(ctx, 112, 64, 12 * T, 2 * T);
    [[1, 3], [4, 2], [8, 4], [15, 3]].forEach(([x, y]) => { spr(ctx, 0, 96, x * T, y * T); spr(ctx, 0, 80, x * T + Math.round(Math.sin(t + x) * 0.6), (y - 1) * T); });
    [[3, 5], [7, 8.3], [10, 4.6], [13, 8.4]].forEach(([x, y]) => spr(ctx, 48, 64, x * T, y * T - 2 + Math.sin(t * 3 + x) * 0.8));
    spr(ctx, 96, 64, 14 * T, 4.5 * T);
    spr(ctx, 16, 64, 6 * T, 1 * T); spr(ctx, 0, 64, 9 * T, 8.6 * T);
    const px = 2 * T + ((t * 22) % (9 * T));
    spr(ctx, 64 + (Math.floor(t * 6) % 2) * 16, 112, px, 5.9 * T);
    spr(ctx, Math.sin(t * 5) > 0 ? 0 : 16, 128, 11 * T, 6.2 * T);
    for (let i = 0; i < 3; i++) spr(ctx, 32, 128, 4 + i * 13, 2);
  }

  GG.registerGame({
    id: "meadow-forager", title: "Meadow Forager", category: "Adventure", tags: ["adventure", "rpg", "pixel art", "zelda", "dungeon", "boss"],
    desc: "Pixel-art adventure: forage mushrooms, fight monsters, collect blessings, explore 5 biomes, caves and dungeons, and beat five bosses to relight the Hollow.",
    w: 1, h: 1, frame: "games/meadow-forager/index.html", featured: true,
    howto: {
      goal: "Every level hides a treasure chest that only opens once you've picked every mushroom. Collect them all, reach the chest, and choose a new power each time you go deeper. A boss guards every 5th level, and the Gloom waits at level 25. Your run is saved at the start of every level.",
      touch: ["Drag anywhere to walk", "Tap ⚔ to swing your sword, or hold it and let go to spin", "Tap » to dash out of trouble"],
      keys: ["Arrow keys or WASD to walk", "Space or J to swing, hold and let go to spin · Shift or K to dash", "P to pause"],
      pad: ["Left stick to walk", "A to swing, hold and let go to spin · B to dash", "Start to pause"],
      tips: ["The arrow at the screen edge points to the nearest mushroom", "Golden mushrooms are worth 50 points", "Beat a boss to upgrade your sword and wake a waystone you can start from", "Bushes and pots can hide coins and hearts", "Defeat monsters quickly, one after another, for a score combo"]
    },
    thumb(ctx, w, h, t) {
      if (!sheet.complete || !sheet.naturalWidth) { ctx.fillStyle = "#3f8f3a"; ctx.fillRect(0, 0, w, h); return; }
      ctx.save(); ctx.imageSmoothingEnabled = false;
      const s = Math.max(w / (16 * T), h / (10 * T)); ctx.translate((w - 16 * T * s) / 2, (h - 10 * T * s) / 2); ctx.scale(s, s);
      scene(ctx, t);
      ctx.restore();
    }
  });
})();
