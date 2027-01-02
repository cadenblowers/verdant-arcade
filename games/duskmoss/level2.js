// Levels 2 and 3. Same format as level1.js: units are tiles, y grows downward.
(function (G) {
  function kit(W, H) {
    const g = Array.from({ length: H }, () => Array(W).fill('.')), E = [], k = { W, H, grid: g, ents: E };
    k.rect = (x0, y0, x1, y1, c = '#') => { for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) g[y][x] = c; };
    k.plat = (x0, x1, y) => k.rect(x0, y, x1, y + 1, '='); k.spikes = (x0, x1, y) => k.rect(x0, y, x1, y + 1, '^'); k.liquid = (x0, x1, y) => { k.rect(x0, y, x1, y + 1, '~'); k.rect(x0, y + 1, x1, H, 'w'); };
    k.e = (t, x, y, o) => { E.push(Object.assign({ t, x, y }, o)); }; k.relics = (...p) => { for (const [x, y] of p) k.e('relic', x, y); }; k.land = (...L) => { for (const [a, b, y] of L) k.rect(a, y, b, H); }; return k;
  }
  function forge() {
    const k = kit(234, 30), { rect, plat, liquid, land, e, relics } = k;
    land([0, 16, 20], [20, 34, 19], [52, 78, 18], [102, 109, 18], [115, 118, 18], [138, 142, 18], [146, 172, 17], [172, 234, 18]); rect(0, 0, 2, 30);
    liquid(16, 20, 22); liquid(34, 52, 21); liquid(109, 115, 21); liquid(118, 138, 21); liquid(142, 146, 21);
    plat(25, 29, 16); plat(43, 46, 17);
    rect(64, 0, 66, 13); plat(73, 77, 15); plat(67, 71, 12); plat(73, 77, 9); rect(78, 6, 102, 30);
    plat(125, 128, 17); rect(150, 0, 169, 10); rect(169, 0, 172, 14); plat(157, 161, 14);
    rect(186, 0, 188, 15); rect(216, 0, 218, 15); plat(193, 197, 15); plat(207, 211, 15); rect(232, 0, 234, 30);
    e('start', 4.5, 20); e('sign', 7.5, 20, { text: 'Steam bursts from these vents. Wait for it to stop, then run past.' }); e('steam', 11.5, 20); e('pot', 13.6, 20); e('pot', 14.4, 20);
    relics([17, 17.2], [18, 16.7], [19, 17.2]); e('cinder', 27, 19); relics([26, 15.1], [27, 14.9], [28, 15.1]); e('steam', 31.5, 19, { o: 1 });
    e('mover', 36, 18.6, { x2: 41, y2: 18.6, p: 4.6 }); relics([38.5, 16.6], [44.5, 16]); e('mover', 48.3, 17.6, { x2: 50, y2: 17.6, p: 3.4 });
    e('checkpoint', 54.5, 18); e('kilnguard', 60, 18); e('crate', 63, 18);
    relics([69, 17.1], [70, 17.1]); e('steam', 69, 12, { o: .5 }); e('cinder', 71.5, 18); relics([75, 14.1], [70.3, 11.1], [75, 8.1], [75, 5]);
    e('cinder', 84, 6); e('steam', 87.5, 6); e('steam', 89.5, 6, { o: 1.5 }); relics([86, 5.1], [88.5, 4.6], [91, 5.1]); e('chest', 95, 6, { gives: 'dbl' }); e('sign', 99, 6, { text: 'Press {jump} again in the air to jump a second time.' });
    relics([103.5, 9], [103.5, 12], [103.5, 15]); e('checkpoint', 105.5, 18); relics([111, 14.6], [112, 14.2], [113, 14.6]); e('pot', 116.5, 18);
    relics([121, 13.5], [122, 13.5]); e('thornseed', 122, 11); e('orb', 126.5, 16.2); e('mover', 131, 17, { x2: 134.5, y2: 17, p: 4.4 }); relics([132.7, 15]); e('thornseed', 136, 12); relics([144, 13.8]);
    e('sign', 148.5, 17, { text: 'The far gate has no keyhole. Look for a lever and strike it.' }); e('kilnguard', 154, 17); e('steam', 156, 17); e('cinder', 160, 17); e('steam', 163, 17, { o: 1.4 }); e('kilnguard', 166, 17); e('lever', 159.5, 14); relics([157.8, 13.1], [158.6, 13.1]); e('gate', 170.5, 17, { need: 'lever' });
    e('checkpoint', 177, 18); e('pot', 180, 18); e('pot', 181, 18); e('orb', 183, 17.2); e('arena', 202, 18, { x0: 188, x1: 216, kind: 'kiln', boss: 'Kilnmaster' }); e('door', 187, 18, { arena: 1, open: true }); e('door', 217, 18, { arena: 1, open: false });
    relics([220, 17.1], [221, 17.1]); e('lantern', 225.5, 18);
    k.decor = [['iron_arch', 5.5, 20], ['brazier', 9.8, 20], ['gear_a', 22.5, 13.5, .9], ['gear_b', 24.4, 11.9, -1.35], ['furnace_b', 23.3, 19], ['charred_tree', 32.5, 19], ['iron_column_a', 56, 18], ['furnace_a', 61, 18], ['gear_d', 69, 7.4, .7], ['gear_c', 70.9, 8.7, -1.4], ['anvil', 67.5, 18], ['coal_cart', 80.5, 6], ['furnace_b', 92, 6], ['brazier', 97.2, 6], ['iron_column_b', 103, 18], ['brazier', 107.5, 18], ['brazier', 139, 18], ['gear_a', 148, 11, .6], ['furnace_a', 152, 17], ['iron_column_a', 158, 17], ['furnace_b', 161.5, 17], ['coal_cart', 164.6, 17], ['iron_arch', 174.5, 18], ['anvil', 179, 18], ['charred_tree', 183.5, 18], ['iron_column_a', 190, 18], ['furnace_a', 195, 18], ['gear_a', 202, 9.5, .5], ['gear_d', 204.6, 10.9, -.62], ['furnace_a', 209, 18], ['iron_column_a', 214, 18], ['brazier', 219, 18], ['coal_cart', 229, 18]];
    return Object.assign(k, { name: 'Lava Forge', area: 'forge', lantern: 'iron_arch' });
  }
  function cave() {
    const k = kit(250, 30), { rect, plat, liquid, spikes, land, e, relics } = k;
    land([0, 18, 20], [18, 30, 13], [48, 60, 13], [60, 82, 22], [86, 89, 21], [94, 97, 19], [102, 116, 12], [150, 168, 10], [168, 176, 4], [176, 250, 20]); rect(0, 0, 2, 30);
    liquid(30, 48, 24); liquid(82, 86, 24); liquid(89, 94, 24); liquid(97, 102, 24); liquid(116, 150, 24);
    plat(7, 10, 17); rect(66, 0, 82, 16); rect(72, 23, 75, 30); spikes(72, 75, 22); plat(68, 71, 19); plat(143, 147, 10);
    rect(200, 0, 202, 17); rect(230, 0, 232, 17); plat(206, 210, 17); plat(222, 226, 17); rect(248, 0, 250, 30);
    e('start', 4.5, 20); relics([7.8, 16.1], [8.6, 16.1], [9.4, 16.1]); e('sign', 11, 20, { text: 'Land on top of a wide mushroom and it throws you high into the air.' }); e('bounce', 15, 20); relics([15, 15], [15, 13.4], [15, 11.8]);
    e('shardwing', 24, 8.5); e('pot', 21, 13); relics([26, 12.1], [27, 12.1]); e('sign', 28.3, 13, { text: 'Cracked ledges fall soon after you land. Keep moving.' });
    for (const x of [33, 37, 41, 45]) { e('crumble', x, 13); relics([x + 2, 10.6]); } e('checkpoint', 50.5, 13); e('gloomcap', 56, 13); e('orb', 58.8, 12.2);
    relics([63, 14], [63, 16.5], [63, 19]); e('shardwing', 63, 9.5); e('mossback', 69.5, 22); relics([69, 18.1], [70, 18.1]); e('gloomcap', 79, 22); e('pot', 77, 22);
    e('bounce', 87.5, 21); relics([91.5, 13], [91.5, 14.5]); e('shardwing', 91.5, 9); e('bounce', 95.5, 19); relics([95.5, 12.5], [95.5, 11]);
    e('checkpoint', 104.5, 12); e('mossback', 110, 12); e('pot', 114, 12); relics([109, 11.1], [110, 11.1]);
    for (const [x, y] of [[121, 12], [127, 11], [133, 12], [139, 11]]) { e('crumble', x, y); relics([x - 3, y - 3], [x, y - 1]); } e('shardwing', 130, 6.5); e('shardwing', 142, 5); e('orb', 145, 9.2);
    e('checkpoint', 152.5, 10); e('gloomcap', 160, 10); relics([166.5, 7.5], [166.5, 5.5], [170, 3.1], [172, 3.1], [174, 3.1]); e('chest', 172, 4, { gives: 'dash' }); relics([178.5, 7], [178.5, 10], [178.5, 13], [178.5, 16]);
    e('mossback', 185, 20); e('gloomcap', 190, 20); e('shardwing', 187, 14.5); e('orb', 193, 19.2); e('checkpoint', 197, 20);
    e('arena', 216, 20, { x0: 202, x1: 230, kind: 'guardian', boss: 'Stone Guardian' }); e('door', 201, 20, { arena: 1, open: true }); e('door', 231, 20, { arena: 1, open: false }); relics([234, 19.1], [235, 19.1]); e('lantern', 240, 20);
    k.ents = k.ents.filter(q => q.t !== 'chest');
    k.decor = [['rock_arch', 6, 20], ['crystal_b', 12.6, 20], ['giant_mushroom_b', 22.5, 13], ['crystal_c', 29, 13], ['rib_bones', 54, 13], ['crystal_e', 77, 22], ['giant_mushroom_a', 66.5, 22], ['crystal_d', 88.3, 21], ['rock_arch', 108, 12], ['giant_mushroom_b', 113, 12], ['crystal_c', 156, 10], ['rib_bones', 163, 10], ['geode', 174.6, 4], ['crystal_e', 181, 20], ['giant_mushroom_b', 188, 20], ['rib_bones', 194, 20], ['crystal_c', 204, 20], ['crystal_e', 212, 20], ['giant_mushroom_a', 220, 20], ['crystal_c', 228, 20], ['geode', 236, 20], ['giant_mushroom_b', 244.5, 20]];
    return Object.assign(k, { name: 'Crystal Cave', area: 'cave', lantern: 'rock_arch' });
  }
  G.LEVELS.push(forge, cave);
})(typeof window === 'undefined' ? globalThis : window);
