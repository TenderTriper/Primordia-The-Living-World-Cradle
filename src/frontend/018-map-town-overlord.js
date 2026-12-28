
    // ── the cities of Overlord ──
    // Rings, walls, water and neighbours are the books'; streets, sizes and most directions, which they leave open, are ours.
    /** What stands in them. book: the name of the place; of: the place it lies in; C: what townRelief paints; names as in townLayout. */
    const TOWNS_OVERLORD = () => {
        const at = (d, r) => pol(d, r).map(Math.round);
        const paint = (o, c) => {
            o.s = 1;
            o.sr = c[0];
            o.sg = c[1];
            o.sb = c[2];
        };
        const roofs = (r, w) => ({ r: [r], w });
        const up = (r, R) => (r < R ? 1 : 0);
        // E-Rantel: three walls on flat land, the army in the outer ring, the graveyard outside in the west
        const EC = [92, 0];
        const er = (x, y) => Math.hypot(x - EC[0], y - EC[1]);
        const ep = (d, r) => {
            const [x, y] = pol(d, r);
            return [Math.round(x + EC[0]), Math.round(y)];
        };
        const erantel = {
            seed: 31, over: 120,
            ground: (x, y, o, N) => {
                const r = er(x, y);
                if (r > 424) {
                    paintIn.fields(o, x, y, N, [112, 142, 80], 80);
                    o.z = 0;
                    return;
                }
                o.z = 1;
                paintIn.pave(o, x, y, N, r > 292 ? [166, 146, 112] : r > 136 ? [188, 178, 160] : [206, 198, 182]);
                if (r > 292 && N.fbm(x * 0.012, y * 0.012, 2) > 0.6) paintIn.grass(o, x, y, N, [128, 140, 82]);
            },
            build: (k) => {
                const { a, B, wall, gate, street, rings, manor, market, hall, yard, graves, tower, shed, shacks, woods, park } = k;
                const RR = (r, n = 80) => ring(r, n, EC);
                const W = [212, 204, 190];
                const hz = () => 1.4;
                wall(RR(420, 90), 12, 34, W, [172, 164, 150], { every: 92, r: 9, up: 9, roof: [104, 84, 78] });
                wall(RR(288, 72), 9, 28, W, [172, 164, 150], { every: 92, r: 7, up: 8, roof: [104, 84, 78] });
                wall(RR(132, 48), 7, 24, [222, 216, 204], [180, 172, 160], { every: 84, r: 6, up: 8, roof: [84, 100, 132] });
                for (const d of [90, 0, 270]) street([ep(d, d === 0 ? 480 : 660), ep(d, 100)], d === 90 ? 17 : 12, [206, 194, 168], hz);
                street([ep(180, 470), ep(180, 126)], 10, [206, 194, 168], hz);
                street(RR(210), 11, [204, 194, 172], hz);
                street(RR(354), 9, [184, 168, 136], hz);
                for (const d of [90, 0, 270, 180]) {
                    gate(...ep(d, 420), d, d === 90 ? 20 : 14, 40, [104, 84, 78], W);
                    if (d !== 180) gate(...ep(d, 288), d, 13, 32, [104, 84, 78], W);
                }
                gate(...ep(90, 132), 90, 13, 28, [84, 100, 132], W);
                graves(-448, 16, 160, 250, { c: [104, 116, 84] });
                for (const s of [-1, 1]) tower(-448 + s * 9, 143, 5, 16, W, [90, 92, 104]);
                B(-448, -78, 44, 26, 15, [120, 124, 136], [206, 204, 198], { kind: 'hip', rise: 9, k: 1 });
                for (const s of [-1, 1]) B(-448 + s * 16, -62, 4, 4, 13, [222, 220, 214], [206, 204, 198], { k: 1 });
                a.glow(-448, -62, 16, '150,190,255', 0.35, 6);
                const Y = roofs([124, 92, 72], [198, 180, 150]);
                for (const [d, w, h] of [[28, 86, 62], [62, 78, 58], [122, 86, 60], [152, 78, 60], [208, 78, 58], [238, 86, 62], [302, 86, 62], [332, 78, 58]]) yard(...ep(d, 354), w, h, Y);
                for (let i = 0; i < 200; i++) {
                    const d = h2(i, 1, 4) * 360, r = 314 + h2(i, 2, 4) * 84, [x, y] = ep(d, r);
                    if (a.free(x, y, 5)) {
                        B(x, y, 8, 7, 1, [232, 224, 204], [214, 204, 180], { kind: 'gable', rise: 5, k: 1, rot: h2(i, 3, 4) * 0.6 });
                    }
                }
                market(...ep(90, 212), 33);
                hall(...ep(72, 252), 21, roofs([150, 84, 58], [230, 214, 182]));
                hall(...ep(108, 252), 20, roofs([92, 84, 140], [222, 214, 216]));
                {
                    const [x, y] = ep(110, 224);
                    tower(x - 18, y + 14, 6, 30, [222, 214, 216], [92, 84, 140]);
                }
                hall(...ep(347, 238), 18, roofs([84, 128, 96], [226, 222, 200]));
                hall(...ep(128, 240), 20, roofs([234, 190, 88], [250, 240, 214]));
                a.glow(...ep(128, 236), 26, '255,214,120', 0.5, 12);
                {
                    const [x, y] = ep(40, 214);
                    B(x, y, 26, 18, 12, [132, 96, 70], [226, 206, 170], { rise: 8, kind: 'gable' });
                    a.disc(x, y + 14, 12, 6, [196, 178, 146]);
                }
                {
                    const [x, y] = ep(8, 238);
                    B(x, y, 20, 16, 9, [110, 140, 90], [226, 214, 184], { kind: 'gable', rise: 7 });
                    for (let i = 0; i < 9; i++) {
                        a.tree(x + 16 + (i % 3) * 5, y - 6 + Math.floor(i / 3) * 6, 2.4, [[92, 150, 80], [150, 170, 84]][i % 2]);
                    }
                }
                manor(...ep(322, 220), 27, roofs([72, 78, 96], [236, 232, 224]));
                manor(...ep(-60, 58), 38, roofs([72, 98, 146], [240, 236, 228]));
                manor(...ep(28, 82), 26, roofs([140, 70, 66], [240, 236, 228]));
                for (let i = 0; i < 4; i++) shed(EC[0] - 88 + i * 4, -36 + i * 24, 34, 15, 10, roofs([112, 104, 96], [206, 196, 176]));
                park(EC[0] - 28, 58, 24, 18);
                shacks({
                    test: (x, y) => {
                        const r = er(x, y), g = (Math.atan2(y, x - EC[0]) * 180 / Math.PI + 360) % 360;
                        return r > 148 && r < 280 && g > 152 && g < 208;
                    },
                    step: 11, dens: 0.92, x1: 100, x0: -240
                });
                rings({ c: EC, r0: 142, r1: 282, pal: MAP_ROOFS.brown, h: 9.5, dens: 0.95, hw: 12.5, cut: 6, gap: 9 });
                woods(
                    (x, y) => er(x, y) > 446 && (Math.abs(x + 448) > 96 || Math.abs(y - 16) > 146) && a.N.fbm(x * 0.007 + 9, y * 0.007, 2) > 0.57, 13, 0.7
                );
            }
        };
        // Re-Estize: an old city that grew along its river; the upper town and the castle keep walls of their own
        const RV = (y) => 70 + 66 * Math.sin(y / 170 + 0.5) + 24 * Math.sin(y / 71);
        const REO = Array.from({ length: 48 }, (_, i) => {
            const g = i / 48 * 360, r = 452 + 26 * Math.sin(g * 0.052 + 1) + 20 * Math.sin(g * 0.105);
            return [Math.cos(rad(g)) * r * 1.05, Math.sin(rad(g)) * r * 0.98];
        });
        const LO = [-190, -164], LOR = 178;
        const lod = (x, y) => Math.hypot(x - LO[0], y - LO[1]);
        const reest = {
            seed: 44, over: 170,
            ground: (x, y, o, N) => {
                const rv = Math.abs(x - RV(y));
                if (rv < 25) {
                    paintIn.water(o, x, y, N, 0.4);
                    o.z = -1.5;
                    return;
                }
                if (!insideOf(x, y, REO)) {
                    paintIn.fields(o, x, y, N, [104, 140, 78]);
                    o.z = 1;
                    return;
                }
                const l = lod(x, y);
                o.z = 2 + 10 * up(l, LOR) + 10 * up(Math.hypot(x + 214, y + 208), 88);
                paint(o, [176, 168, 154]);
                paintIn.pave(o, x, y, N, rv < 32 ? [206, 198, 182] : l < LOR ? [208, 200, 184] : x > RV(y) ? [172, 156, 130] : [188, 176, 154]);
            },
            build: (k) => {
                const { a, B, wall, gate, street, rings, grid, manor, market, hall, castle, church, woods, park, boat, shed, yard, quad } = k;
                const hz = (x, y) => 2.6 + 10 * sm(LOR + 8, LOR - 14, lod(x, y));
                const W = [210, 202, 188];
                wall([...REO, REO[0]], 9, 24, W, [170, 160, 146], { every: 110, r: 8, up: 7, roof: [104, 92, 96] });
                wall(ring(LOR, 48, LO), 7, 30, [224, 218, 206], [182, 174, 162], { every: 78, r: 6, up: 8, roof: [72, 92, 136] });
                const main = [[-44, 640], [-44, 440], [-52, 300], [-84, 150], [-128, 20], [-152, -40]];
                street(main, 19, [222, 210, 184], hz);
                gate(-44, 450, 90, 20, 34, [104, 92, 96], W);
                gate(-124, 2, 80, 18, 34, [72, 92, 136], W);
                for (const y of [-300, -150, 40, 196, 350]) {
                    const x = RV(y);
                    street([[x - 240, y + 10], [x - 42, y]], 9, [206, 194, 168], hz);
                    a.road([[x - 44, y], [x + 44, y]], 13, [212, 202, 182], { z: 9, side: [168, 158, 142] });
                    street([[x + 42, y], [x + (y > 300 ? 170 : 320), y - 16]], 9, [206, 194, 168], hz);
                }
                street([[RV(-340) + 60, -340], [210, -160], [232, 40], [214, 200], [180, 360]], 10, [206, 194, 168], hz);
                street([[RV(-150) + 330, -166], [700, -190]], 11, [206, 194, 168], hz);
                castle(-214, -208, 72, { roof: [84, 88, 104], wall: [226, 222, 214], stone: [206, 200, 190] });
                church(-116, -76, 44, [240, 236, 226], [92, 112, 150], { twin: 1, dome: [226, 190, 110] });
                manor(-294, -96, 34, roofs([150, 72, 62], [240, 234, 222]));
                manor(-226, -66, 27, MAP_ROOFS.slate);
                manor(-70, -206, 27, MAP_ROOFS.slate);
                manor(-96, -270, 24, roofs([112, 120, 96], [240, 234, 222]));
                {
                    const [x, y] = [22, -96];
                    B(x, y, 15, 12, 7, [136, 96, 70], [222, 208, 180], { kind: 'gable', rise: 6 });
                    a.disc(x, y + 11, 10, 6, [118, 146, 86]);
                    a.tree(x + 9, y + 9, 4, MAP_LEAVES[0]);
                }
                yard(180, -262, 50, 42, roofs([120, 78, 58], [226, 212, 184]));
                hall(292, -186, 27, roofs([150, 84, 58], [232, 218, 188]));
                park(328, -262, 26, 20);
                quad(306, -52, 32, roofs([92, 84, 146], [226, 220, 226]), { dome: [130, 110, 190] });
                market(-120, 116, 38);
                hall(-194, 92, 19, roofs([190, 140, 70], [240, 228, 200]));
                hall(-40, 80, 16, roofs([190, 140, 70], [240, 228, 200]));
                for (let i = 0; i < 7; i++) shed(-330 + i * 38, 300 + (i % 2) * 30, 32, 17, 11, roofs([116, 104, 96], [176, 158, 134]));
                for (let i = 0; i < 5; i++) { a.glow(-322 + i * 60, 312 + (i % 2) * 24, 9, '255,150,80', 0.4, 12); }
                for (let i = 0; i < 10; i++) {
                    const y = -380 + i * 82;
                    boat(RV(y) + (i % 2 ? 9 : -9), y, 11, 90 + (i % 3) * 14);
                }
                const isIn = (x, y, m) => insideOf(x, y, REO) && lineDist(x, y, REO, 1) > m;
                const bank = (x, y) => Math.abs(x - RV(y)) > 40;
                rings({
                    c: LO, r0: 92, r1: 168, hw: 14, hd: 12, cut: 4, lane: 9, gap: 9, pal: MAP_ROOFS.slate, h: 11, dens: 0.86, hip: 0.5,
                    test: (x, y) => Math.hypot(x + 214, y + 208) > 90
                });
                grid({
                    an: 12, pal: MAP_ROOFS.brown, h: 9, dens: 0.94,
                    test: (x, y) => isIn(x, y, 17) && bank(x, y) && x < RV(y) && lod(x, y) > LOR + 14 && y > -30 && y < 236
                });
                grid({
                    an: -8, pal: { r: MAP_ROOFS.grey.r.concat(MAP_ROOFS.shack.r), w: [186, 170, 146] }, h: 7.5, hw: 11, hd: 9.5, gap: 6, dens: 0.96,
                    test: (x, y) => isIn(x, y, 17) && bank(x, y) && x < RV(y) && lod(x, y) > LOR + 14 && (y >= 236 || y < -30)
                });
                grid({ an: 24, pal: MAP_ROOFS.clay, h: 9, dens: 0.92, test: (x, y) => isIn(x, y, 17) && bank(x, y) && x > RV(y) && y < 90 });
                grid({
                    an: -14, pal: { r: MAP_ROOFS.grey.r.concat(MAP_ROOFS.shack.r), w: [186, 170, 146] }, h: 7.5, hw: 11, hd: 9.5, gap: 6, dens: 0.96,
                    test: (x, y) => isIn(x, y, 17) && bank(x, y) && x > RV(y) && y >= 90
                });
                woods(
                    (x, y) => !insideOf(x, y, REO) && lineDist(x, y, REO, 1) > 20 && Math.abs(x - RV(y)) > 36 && a.N.fbm(x * 0.007 + 2, y * 0.007, 2) > 0.56,
                    13, 0.7
                );
            }
        };
        // Arwintar: planned, paved, eight wide roads running up to the palace
        const AWZ = (r) => 20 * (1 - sm(40, 430, r));
        const arw = {
            seed: 52, over: 160, slope: 0.07,
            ground: (x, y, o, N) => {
                const r = Math.hypot(x, y);
                if (r > 462) {
                    paintIn.fields(o, x, y, N, [112, 146, 78], 84);
                    o.z = 0;
                    return;
                }
                o.z = AWZ(r);
                paintIn.pave(o, x, y, N, r < 110 ? [226, 218, 200] : [208, 200, 184]);
            },
            build: (k) => {
                const { a, B, wall, gate, street, rings, manor, market, hall, castle, church, tower, arena, quad, yard, park, woods, avenue } = k;
                const hz = (x, y) => AWZ(Math.hypot(x, y)) + 0.6;
                const W = [240, 234, 222], R = [172, 54, 50];
                wall(ring(456, 32), 10, 26, [232, 226, 212], [188, 180, 166], { every: 92, r: 8, up: 9, roof: R });
                for (let i = 0; i < 8; i++) {
                    const d = i * 45, w = i % 2 ? 13 : 20;
                    street([pol(d, i % 2 ? 452 : 660), pol(d, 92)], w, [228, 216, 190], hz);
                    if (!(i % 2)) gate(...pol(d, 456), d, 20, 34, R, W);
                }
                for (const r of [104, 200, 318]) street(ring(r, 72), 12, [228, 216, 190], hz);
                for (let i = 0; i < 8; i++) avenue([pol(i * 45, 440), pol(i * 45, 112)], i % 2 ? 9 : 13, 15, 3.6);
                castle(0, 0, 84, { roof: R, wall: [246, 242, 234], stone: [226, 218, 204], tall: 1.12 });
                quad(...pol(202, 152), 37, roofs([84, 74, 132], W), { dome: [120, 104, 180] });
                {
                    const [x, y] = pol(338, 152);
                    tower(x, y - 6, 12, 46, W, [84, 74, 132], 28);
                    hall(x, y + 16, 23, roofs([84, 74, 132], W));
                }
                {
                    const [x, y] = pol(112, 152);
                    a.disc(x, y, 34, 27, [218, 210, 194]);
                    B(x, y, 56, 28, 14, [196, 206, 214], W, { kind: 'hip', rise: 5 });
                    B(x, y, 22, 22, 19, [120, 176, 190], W, { kind: 'dome', rise: 10 });
                    for (let i = 0; i < 9; i++) B(x - 24 + i * 6, y + 16.4, 2, 2, 12, W, W, { k: 1 });
                }
                {
                    const [x, y] = pol(34, 376);
                    arena(x, y, 66, 56, 25, [226, 214, 190]);
                    for (let i = 0; i < 16; i++) {
                        const g = i / 16 * Math.PI * 2;
                        B(x + Math.cos(g) * 63, y + Math.sin(g) * 53, 2, 2, 31, R, R, { k: 1 });
                    }
                }
                manor(...pol(11, 382), 27, roofs([216, 158, 70], W));
                yard(...pol(57, 262), 64, 54, roofs([92, 100, 122], W));
                yard(...pol(56, 380), 74, 58, roofs([92, 100, 122], W));
                yard(...pol(33, 258), 58, 46, roofs([92, 100, 122], W));
                market(...pol(100, 258), 38);
                church(...pol(118, 268), 38, [246, 242, 234], [96, 120, 164], { dome: [232, 196, 112] });
                {
                    const [x, y] = pol(81, 266);
                    B(x, y, 32, 20, 14, [206, 84, 74], [248, 236, 214], { kind: 'gable', rise: 9 });
                    B(x + 11, y + 6, 13, 14, 18, [206, 84, 74], [248, 236, 214], { kind: 'gable', axis: 'y', rise: 7 });
                    a.disc(x - 2, y + 17, 17, 6, [116, 154, 84]);
                    a.tree(x - 10, y + 17, 4, [96, 146, 70]);
                    a.tree(x + 4, y + 18, 3.6, [96, 146, 70]);
                }
                market(...pol(262, 372), 38);
                market(...pol(279, 376), 30);
                park(...pol(158, 258), 34, 26);
                park(...pol(304, 258), 34, 26);
                manor(...pol(236, 258), 28, MAP_ROOFS.slate);
                manor(...pol(216, 258), 26, MAP_ROOFS.red);
                rings({
                    r0: 112, r1: 194, hw: 14, hd: 11, gap: 10, cut: 4, pal: { r: MAP_ROOFS.red.r.concat([[92, 100, 122]]), w: W }, h: 11, dens: 0.9,
                    hip: 0.7
                });
                rings({ r0: 207, r1: 311, hw: 13, hd: 11, gap: 10, cut: 6, pal: MAP_ROOFS.red, h: 10, dens: 0.98, hip: 0.35 });
                rings({ r0: 326, r1: 446, hw: 13, hd: 11, gap: 9, cut: 7, pal: { r: MAP_ROOFS.red.r.concat(MAP_ROOFS.clay.r), w: W }, h: 9, dens: 0.97 });
                woods((x, y) => Math.hypot(x, y) > 484 && a.N.fbm(x * 0.007 + 5, y * 0.007, 2) > 0.58, 13, 0.7);
            }
        };
        return [
            {
                book: /^e-rantel$/i, C: erantel, view: { x: -4, y: 4, w: 1130, h: 1017 }, phone: { x: 92, y: 150, w: 560, h: 560 },
                names: [
                    ['Outer Ring', ...ep(306, 356), 2, 26, 'area', 12], ['Middle Ring', ...ep(252, 218), 2, 0, 'area', 12],
                    ['Inner Ring', EC[0] + 4, 104, 2, 0, 'area', 12], ['The Slum District', ...ep(180, 214), 2, 22, 'area', 11],
                    ['Inn District', ...ep(28, 208), 2, 0, 'wild', 14], ['E-Rantel Cemetery', -448, 60, 2, 0],
                    ['The Innermost Mausoleum', -448, -76, 22, -8], ['The Cemetery Gate', -448, 152, 2, 14], ['The Main Gate', ...ep(90, 424), 2, 14],
                    ['The Central Plaza', ...ep(91, 210), 2, 4], ["Adventurer's Guild Building", ...ep(68, 262), 2, 18],
                    ["Magician's Guild Building", ...ep(110, 262), 2, 18], ["Pharmacist's Guild Building", ...ep(347, 246), 2, 16],
                    ['Shining Golden Pavilion', ...ep(132, 244), 2, -14], ['The Slumbering Lion', ...ep(40, 216), 2, 18],
                    ['The Bareare Pharmacy', ...ep(6, 238), 2, 14], ["Momon's Residence", ...ep(322, 222), 2, 18],
                    ["The Mayor's Residence", ...ep(-60, 58), 2, 14], ['The VIP Villa', ...ep(30, 84), 2, 12]
                ]
            },
            {
                book: /^royal capital re-estize$/i, C: reest, view: { x: 0, y: 4, w: 1130, h: 1017 }, phone: { x: -60, y: -20, w: 620, h: 620 },
                names: [
                    ['Ro-Lente District', -190, -318, 12, 0, 'area', 12], ["Merchants' Quarter", -196, 160, 3, 0, 'area', 12],
                    ['Working District', 176, 266, 3, 0, 'area', 12], ["Adventurer's Quarter", 236, -312, 3, 0, 'area', 12],
                    ["Magician's Quarter", 306, 26, 3, 0, 'area', 12], ['Ro-Lente Castle', -214, -168, 22, 14], ['Valencia Palace', -214, -196, 80, -8],
                    ['Cathedral of the Four Gods', -112, -60, 12, 18], ['The Central Road', -50, 334, 3, 0, 'wild'], ["Gazef's House", 22, -92, 3, 14],
                    ["Vesture's Dojo", 180, -250, 3, 16], ["Royal Adventurer's Guild HQ", 292, -176, 3, 18],
                    ["Royal Magician's Guild HQ", 306, -46, 3, 14], ['The Upper District Mansion', -300, -84, 12, 14]
                ]
            },
            {
                book: /^arwintar$/i, C: arw, view: { x: 0, y: 4, w: 1130, h: 1017 }, phone: { x: 60, y: 110, w: 620, h: 620 },
                names: [
                    ['Academy District', ...at(214, 172), 12, -34, 'area', 12], ["Imperial Knights' District", 226, 372, 4, 0, 'area', 12],
                    ['The Imperial Palace of Arwintar', 0, 34, 24, 18], ['Imperial Magic Academy', ...at(202, 154), 12, 22],
                    ['The Imperial Ministry of Magic', ...at(338, 152), 12, 32], ['The Imperial Art Museum', ...at(114, 156), 12, 18],
                    ['The Grand Arena', ...at(34, 380), 10, 20], ["Osk's Mansion", ...at(11, 382), 2, 20],
                    ['The Arwintar Northern Market', ...at(270, 372), 2, 0], ['The Central Market', -58, 306, 7, 0],
                    ['The Singing Apple Pavilion', 74, 276, 7, 14], ['Temple of the Four Great Gods', ...at(121, 282), 7, 18]
                ]
            }
        ];
    };
