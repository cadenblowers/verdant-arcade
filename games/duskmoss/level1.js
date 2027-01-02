// Level 1: Overgrown Ruins. Units are tiles, y grows downward.
(function (G) {
  const W = 214, H = 30;
  function make() {
    const g = Array.from({ length: H }, () => Array(W).fill('.')), E = [];
    const rect = (x0, y0, x1, y1, c = '#') => { for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) for (let x = x0; x < x1; x++) g[y][x] = c; };
    const plat = (x0, x1, y) => rect(x0, y, x1, y + 1, '=');
    const spikes = (x0, x1, y) => rect(x0, y, x1, y + 1, '^');
    const water = (x0, x1, y) => { rect(x0, y, x1, y + 1, '~'); rect(x0, y + 1, x1, H, 'w'); };
    const e = (t, x, y, o) => E.push(Object.assign({ t, x, y }, o));
    const relics = (...p) => { for (const [x, y] of p) e('relic', x, y); };
    const stair = (x, y, c) => { g[y][x] = c; };
    // ground line
    for (const [x0, x1, y] of [[0, 14, 20], [14, 22, 19], [22, 30, 20], [34, 44, 20], [44, 50, 18], [58, 72, 18], [72, 80, 7], [80, 122, 19], [129, 135, 19], [142, 151, 17], [155, 166, 15], [166, 200, 18], [200, W, 18]]) rect(x0, y, x1, H);
    rect(0, 0, 2, H); stair(13, 19, '>'); stair(22, 19, '<'); water(30, 34, 21); water(50, 58, 20); water(135, 142, 21); water(151, 155, 19);
    plat(16, 20, 16); plat(38, 41, 17);
    // tower to wall-jump up
    rect(66, 5, 69, 15); plat(61, 64, 15); plat(69, 71, 12);
    // bridge over the lower path, and the way back up
    plat(81, 83, 16); plat(84, 86, 13); plat(81, 83, 10); plat(86, 89, 8); plat(91, 94, 7); rect(97, 9, 105, 11);
    // gate wall
    rect(109, 0, 112, 16);
    // dash gap
    rect(122, 21, 129, H); spikes(122, 129, 20);
    plat(130, 133, 16); plat(145, 148, 14); rect(151, 6, 153, 12); rect(157, 4, 159, 11); plat(153, 157, 6);
    spikes(146, 148, 16);
    // arena
    rect(168, 0, 170, 15); rect(198, 0, 200, 15); plat(175, 179, 16); plat(189, 193, 16); plat(182, 186, 14);
    rect(W - 2, 0, W, H);
    // things
    e('start', 4.5, 20);
    e('sign', 7.5, 20, { text: 'Move with the arrow keys. Jump with {jump}. Hold it to jump higher.' });
    e('pot', 10, 20); e('pot', 10.8, 20); e('pot', 20.5, 19); e('crate', 26.5, 20); e('pot', 47.2, 18); e('pot', 48, 18);
    relics([16.5, 15.2], [17.5, 14.9], [18.5, 14.9], [19.5, 15.2], [31, 17.4], [32, 16.9], [33, 17.4]);
    e('sign', 25, 20, { text: 'Strike with {attack}. In the air, hold down and strike to bounce off what you hit.' });
    e('thornseed', 39.5, 18.6); e('mossback', 42, 20); relics([38.7, 16], [39.5, 16], [40.3, 16]);
    e('mover', 51.6, 18.4, { x2: 56.4, y2: 18.4, p: 5 }); relics([54, 15.6], [54, 16.4]);
    e('gloomcap', 63.5, 18); e('orb', 62.5, 14.2);
    e('sign', 67.6, 18, { text: 'Jump at a wall and you cling to it. Press {jump} to spring across, then again at the next wall.' });
    relics([70.5, 15], [70.5, 12.5], [70.5, 10], [70.5, 7.5], [66.7, 4.2], [67.5, 3.9], [68.3, 4.2]);
    e('checkpoint', 76.5, 7); e('thornseed', 90, 5.5); relics([87.5, 7], [92.5, 6], [95.5, 5.2]);
    e('mossback', 101, 9); e('key', 103.5, 8.1);
    e('mossback', 90, 19); e('gloomcap', 98, 19); relics([86, 18.2], [87, 18.2], [94, 18.2], [95, 18.2], [102, 18.2], [103, 18.2]); e('crate', 105.3, 19);
    e('gate', 110.5, 19, { need: 'key' });
    e('checkpoint', 114, 19); e('chest', 118, 19, { gives: 'dash' });
    relics([123.5, 16], [125, 15.4], [126.5, 16]); e('thornseed', 131.5, 13); e('orb', 131.5, 15.2); e('pot', 133.6, 19);
    e('mover', 136.6, 18.5, { x2: 140.4, y2: 16.2, p: 4.6 }); relics([138.5, 14.6], [138.5, 15.4]);
    e('gloomcap', 149.6, 17); e('mossback', 144.4, 17); relics([146, 13.1], [147, 13.1]);
    relics([154.2, 5], [155, 5], [155.8, 5], [158, 3]); e('thornseed', 155, 9.5);
    e('mossback', 158, 15); e('checkpoint', 162.5, 15);
    e('arena', 184, 18, { x0: 170, x1: 198 }); e('door', 169, 18, { arena: 1, open: true }); e('door', 199, 18, { arena: 1, open: false });
    e('lantern', 206, 18); relics([202, 17.2], [203, 17.2]);
    const decor = [['statue', 27.5, 20], ['tree_b', 11.5, 20], ['arch_a', 5.6, 20], ['column_a', 36, 20], ['column_b', 45.2, 18], ['arch_b', 61, 18], ['tree_c', 78, 7], ['tree_a', 84, 19], ['arch_a', 92, 19], ['column_a', 104, 19], ['arch_c', 101, 9], ['tree_b', 115.5, 19], ['arch_a', 120, 19], ['dead_tree', 130.4, 19], ['column_b', 134, 19], ['tree_a', 143.6, 17], ['arch_c', 160, 15], ['tree_c', 164.5, 15], ['column_a', 172, 18], ['tree_b', 176.5, 18], ['arch_a', 184, 18], ['tree_a', 191.5, 18], ['column_a', 196, 18], ['tree_b', 209.5, 18], ['back_wall_a', 48, 18], ['back_wall_b', 31, 22], ['back_wall_b', 106, 19], ['back_wall_a', 152.5, 20], ['rune_stone_c', 202.5, 18]];
    return { W, H, grid: g, ents: E, decor, name: 'Overgrown Ruins', area: 'ruins' };
  }
  G.LEVELS = [make];
})(typeof window === 'undefined' ? globalThis : window);
