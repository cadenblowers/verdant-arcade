/* Duskmoss: a three-level side-scroller that lives in its own page
 * (games/duskmoss/index.html) and runs inside the player in an iframe.
 * The score is the best total over the three levels. It is sent after every
 * level, and finishing the last one counts as the end of a run. */
(function () {
  const cover = new Image();
  cover.src = "games/duskmoss/cover.jpg";
  GG.registerGame({
    id: "duskmoss", title: "Duskmoss", category: "Adventure", tags: ["platformer", "side-scroller", "action", "metroidvania", "wall jump", "boss", "fantasy", "lantern"],
    desc: "Carry the last lantern through sleeping ruins, a lava forge and a crystal cave. Run, wall jump, dash and strike your way past three big bosses.",
    w: 1, h: 1, frame: "games/duskmoss/index.html", featured: true, endless: true, // leaving after level 1 or 2 still counts the score
    howto: {
      goal: "Reach the great lantern at the end of each level and light it. A boss guards the way in all three: the ruins, the forge and the cave. Rune stones heal you and save your place, and hidden relics raise your score.",
      touch: ["Left pad to move, pull it down to aim a strike downwards", "Jump, Strike and Dash buttons on the right", "Turn your phone sideways for the best view"],
      keys: ["Arrow keys or WASD to move", "Space or Z to jump, hold to go higher · X or J to strike", "C or Shift to dash, once you find it · P to pause"],
      pad: ["Left stick or D-pad to move", "A to jump · X to strike · B to dash", "Start to pause"],
      tips: ["Jump at a wall to cling to it, then jump again to spring away", "In the air, hold down and strike to bounce off enemies and spikes", "Hold down and jump to drop through a thin ledge", "Smaller fights can be skipped, but every enemy is worth 50 points"]
    },
    thumb(ctx, w, h, t) {
      ctx.fillStyle = "#0b2b2f"; ctx.fillRect(0, 0, w, h);
      if (cover.complete && cover.naturalWidth) { const s = Math.max(w / cover.naturalWidth, h / cover.naturalHeight), a = cover.naturalWidth * s, b = cover.naturalHeight * s; ctx.drawImage(cover, (w - a) / 2, (h - b) / 2, a, b); }
      ctx.save(); // drifting motes of light
      for (let i = 0; i < 14; i++) { const k = (t * 0.07 + i * 0.618) % 1; ctx.globalAlpha = Math.sin(k * Math.PI) * 0.75; ctx.fillStyle = i % 3 ? "#8ff5e6" : "#ffcf73"; ctx.beginPath(); ctx.arc(w * ((i * 0.377) % 1) + Math.sin(t * 0.7 + i) * w * 0.02, h * (1 - k), Math.max(1, h * (0.005 + (i % 3) * 0.002)), 0, 7); ctx.fill(); }
      ctx.restore();
    }
  });
})();
