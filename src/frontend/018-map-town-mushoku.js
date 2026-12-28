
    // ── the cities of Mushoku Tensei ──
    // Rings, walls, water and neighbours are the books'; streets, sizes and most directions, which they leave open, are ours.
    /** What stands in them. book: the name of the place; of: the place it lies in; C: what townRelief paints; names as in townLayout. */
    const TOWNS_MUSHOKU = () => {
        const at = (d, r) => pol(d, r).map(Math.round);
        const paint = (o, c) => {
            o.s = 1;
            o.sr = c[0];
            o.sg = c[1];
            o.sb = c[2];
        };
        const roofs = (r, w) => ({ r: [r], w });
        // Millishion: golden city round a lake, the White Palace on its island, seven towers, a quarter on every side
        const NI = [[-60, -700], [-54, -470], [-30, -300], [0, -120]];
        const NO = [[60, 120], [150, 260], [196, 380], [262, 470], [330, 700]];
        const TW = [0, 1, 2, 3, 4, 5, 6].map((i) => 276.43 + i * 360 / 7), GOLD = [226, 178, 82], CREAM = [248, 242, 228];
        const milli = {
            seed: 61, over: 170,
            ground: (x, y, o, N) => {
                const r = Math.hypot(x, y);
                if (r < 58 + N.n(x * 0.05, y * 0.05) * 5) {
                    paintIn.pave(o, x, y, N, [232, 226, 208]);
                    o.z = 6;
                    paint(o, [206, 198, 180]);
                    return;
                }
                if (r < 152 + N.fbm(x * 0.014, y * 0.014, 2) * 14 || Math.min(lineDist(x, y, NI), lineDist(x, y, NO)) < 13) {
                    paintIn.water(o, x, y, N, r < 140 ? 0.55 * sm(156, 100, r) + 0.1 : 0.35);
                    o.z = -1.5;
                    return;
                }
                if (r > 466) {
                    paintIn.fields(o, x, y, N, [126, 154, 82], 80);
                    o.z = 0;
                    return;
                }
                o.z = 2;
                paintIn.pave(o, x, y, N, [222, 208, 172]);
            },
            build: (k) => {
                const { a, B, wall, gate, street, rings, manor, market, hall, castle, church, tower, yard, quad, park, woods, avenue, boat } = k;
                const hz = () => 2.6;
                const S = [238, 228, 204];
                wall(ring(460, 90), 10, 27, S, [200, 184, 150], { every: 104, r: 8, up: 8, roof: GOLD });
                for (const d of [270, 90, 0, 180]) {
                    const e = d === 270 ? 14 : 0;
                    street(
                        [[Math.cos(rad(d)) * 700 + e, Math.sin(rad(d)) * 700], [Math.cos(rad(d)) * 166 + e, Math.sin(rad(d)) * 166]], d === 270 ? 22 : 17,
                        [238, 226, 196], hz
                    );
                    a.road([pol(d, 170), pol(d, 50)], 10, [238, 230, 210], { z: 8, side: [206, 196, 172] });
                    if (d !== 270) gate(...pol(d, 460), d, 19, 34, GOLD, S);
                }
                for (const s of [-1, 1]) {
                    a.box(14 + s * 25, -460, 26, 26, 56, GOLD, CREAM, { k: 3, kind: 'cone', rise: 28 });
                    a.box(14 + s * 25, -434, 10, 10, 38, GOLD, CREAM, { k: 3, kind: 'cone', rise: 14 });
                }
                a.glow(14, -436, 40, '255,220,130', 0.5, 20);
                for (const r of [178, 262, 356]) street(ring(r, 84), r === 178 ? 13 : 10, [236, 224, 194], hz);
                for (const [x, y, g] of [[-37, -356, 0], [-26, -262, 0], [106, 178, 38], [152, 262, 60], [186, 356, 72]]) {
                    a.road(
                        [[x - 22 * Math.cos(rad(g)), y - 14 * Math.sin(rad(g))], [x + 22 * Math.cos(rad(g)), y + 14 * Math.sin(rad(g))]], 11,
                        [236, 224, 194], { z: 7, side: [198, 184, 152] }
                    );
                }
                for (const d of [45, 135, 225, 315]) street([pol(d, 452), pol(d, 184)], 11, [236, 224, 194], hz);
                avenue([[14, -440], [14, -186]], 15, 15, 3.8);
                castle(0, 0, 54, { wall: [252, 250, 246], roof: [226, 224, 220], stone: [240, 234, 220], court: [226, 220, 204], tall: 1.1 });
                for (const d of TW) {
                    const [x, y] = pol(d, 122);
                    a.disc(x, y, 11, 10, [232, 224, 200], 1.6);
                    tower(x, y, 7.6, 58, CREAM, [122, 168, 214], 24);
                    a.glow(x, y, 16, '150,210,255', 0.55, 58);
                }
                church(...pol(180, 316), 66, [250, 246, 236], GOLD, { twin: 1, dome: [236, 194, 96], yard: [238, 230, 210] });
                quad(...pol(207, 300), 33, roofs(GOLD, CREAM), { dome: [236, 194, 96], green: [130, 166, 88] });
                quad(...pol(152, 302), 30, roofs([150, 98, 78], CREAM));
                yard(...pol(167, 408), 78, 60, roofs([92, 116, 164], CREAM));
                hall(...pol(80, 306), 34, roofs([176, 86, 62], [244, 228, 196]));
                {
                    const [x, y] = pol(80, 306);
                    tower(x + 30, y + 6, 8, 34, [244, 228, 196], [176, 86, 62]);
                }
                market(...pol(-6, 312), 46, { c: [236, 220, 184] });
                hall(...pol(12, 398), 20, roofs([204, 140, 66], CREAM));
                hall(...pol(-20, 392), 20, roofs([204, 140, 66], CREAM));
                {
                    const [x, y] = pol(292, 312);
                    B(x, y, 38, 17, 12, [196, 118, 82], CREAM, { kind: 'gable', rise: 8 });
                    a.disc(x, y + 17, 20, 9, [122, 158, 84]);
                    a.tree(x - 13, y + 17, 4, MAP_LEAVES[1]);
                    a.tree(x + 12, y + 18, 4.4, MAP_LEAVES[0]);
                }
                manor(...pol(236, 316), 33, roofs([92, 118, 168], CREAM));
                {
                    const [x, y] = pol(318, 402);
                    manor(x, y, 26, roofs([128, 146, 84], [226, 206, 168]), { hedge: [82, 124, 66] });
                }
                park(...pol(256, 392), 26, 22);
                park(...pol(118, 392), 28, 22);
                park(...pol(26, 230), 22, 18);
                rings({ r0: 190, r1: 254, hw: 14, hd: 12, gap: 10, cut: 5, pal: MAP_ROOFS.gold, h: 10.5, dens: 0.95, hip: 0.4 });
                rings({ r0: 270, r1: 348, hw: 13, hd: 11.5, gap: 9, cut: 6, pal: MAP_ROOFS.gold, h: 9.5, dens: 0.96 });
                rings({
                    r0: 365, r1: 450, hw: 12.5, hd: 11, gap: 8, cut: 7,
                    pal: { r: MAP_ROOFS.gold.r.concat([[204, 126, 76], [190, 112, 72]]), w: MAP_ROOFS.gold.w }, h: 8.5, dens: 0.96
                });
                for (let i = 0; i < 12; i++) {
                    const [x, y] = pol(i * 31 + 8, 92 + (i % 3) * 16);
                    boat(x, y, 10, i * 50);
                }
                woods(
                    (x, y) => Math.hypot(x, y) > 484 && Math.min(lineDist(x, y, NI), lineDist(x, y, NO)) > 22 && a.N.fbm(x * 0.007 + 1, y * 0.007, 2) > 0.57,
                    13, 0.7
                );
            }
        };
        // Ars: silver palace on the hill, mansions round it, boulevards out through a wall of magic brick
        const AZ = (x, y) => {
            const r = Math.hypot(x, y);
            return 34 * sm(150, 92, r) + 12 * sm(262, 158, r);
        };
        const AR = [[-700, 392], [-420, 430], [-160, 486], [120, 478], [380, 440], [700, 470]];
        const ars = {
            seed: 71, over: 210, slope: 0.09,
            ground: (x, y, o, N) => {
                const r = Math.hypot(x, y);
                if (r > 452) {
                    if (lineDist(x, y, AR) < 22 + N.n(x * 0.02, y * 0.02) * 6) {
                        paintIn.water(o, x, y, N, 0.5);
                        o.z = -2;
                        return;
                    }
                    paintIn.fields(o, x, y, N, [110, 148, 76], 78);
                    o.z = 0;
                    return;
                }
                o.z = 2 + AZ(x, y);
                if (r > 94 && r < 152) paintIn.grass(o, x, y, N, [104, 148, 82]);
                else paintIn.pave(o, x, y, N, r < 95 ? [226, 226, 228] : [204, 198, 188]);
            },
            build: (k) => {
                const { a, B, wall, gate, street, rings, manor, market, hall, castle, church, arena, quad, yard, park, woods, avenue, boat } = k;
                const hz = (x, y) => 2.5 + AZ(x, y);
                const W = [244, 244, 242], BL = [70, 104, 168];
                wall(ring(446, 80), 12, 34, [196, 206, 226], [150, 166, 200], { every: 92, r: 9, up: 9, roof: BL });
                for (let i = 0; i < 80; i += 2) a.glow(...pol(i * 4.5, 446), 15, '130,170,255', 0.35, 34);
                for (let i = 0; i < 6; i++) {
                    const d = 90 + i * 60;
                    street([pol(d, 700), pol(d, 78)], 20, [224, 218, 204], hz);
                    gate(...pol(d, 446), d, 21, 42, BL, W);
                    avenue([pol(d, 430), pol(d, 160)], 14, 15, 3.8);
                }
                for (const r of [170, 262, 356]) street(ring(r, 84), 11, [220, 214, 200], hz);
                castle(0, 0, 80, { wall: [238, 242, 248], roof: [178, 190, 210], stone: [214, 220, 230], court: [222, 222, 222], tall: 1.2 });
                a.glow(0, 0, 80, '220,232,255', 0.3, 60);
                for (let i = 0; i < 12; i++) {
                    const d = 90 + 30 * (i + 0.5);
                    if (i % 2) {
                        manor(
                            ...pol(d - 6, 216), 25,
                            roofs([BL, [150, 62, 60], [86, 130, 104], [120, 100, 150], [196, 146, 72], [92, 112, 132]][(i - 1) / 2], W)
                        );
                    } else {
                        manor(
                            ...pol(d + 6, 216), 25, roofs([[176, 92, 62], [92, 112, 132], BL, [150, 62, 60], [96, 140, 110], [140, 120, 100]][i / 2], W)
                        );
                    }
                }
                arena(...pol(136, 312), 54, 46, 23, [222, 216, 204]);
                market(...pol(56, 312), 42);
                for (const d of [47, 65]) hall(...pol(d, 396), 19, roofs([196, 140, 74], W));
                church(...pol(0, 316), 60, W, BL, { twin: 1, dome: [206, 214, 228] });
                church(...pol(14, 396), 26, W, [206, 176, 104]);
                church(...pol(-15, 396), 26, W, [206, 176, 104]);
                quad(...pol(240, 312), 42, roofs(BL, W), { dome: [150, 176, 220] });
                quad(...pol(300, 312), 42, roofs([112, 84, 142], W), { dome: [168, 140, 200] });
                {
                    const [x, y] = pol(180, 316);
                    yard(x, y, 74, 58, roofs([64, 130, 156], W), { c: [206, 200, 180] });
                    a.disc(x, y + 6, 16, 10, [86, 184, 212], 0.4);
                }
                {
                    const [x, y] = pol(76, 396);
                    B(x, y, 32, 20, 16, [214, 164, 70], [250, 240, 214], { kind: 'hip', rise: 9 });
                    a.glow(x, y + 12, 16, '255,210,120', 0.5, 6);
                }
                park(...pol(270, 312), 36, 28);
                park(...pol(206, 384), 30, 24);
                park(...pol(334, 384), 30, 24);
                rings({ r0: 270, r1: 349, hw: 13.5, hd: 12, gap: 9, cut: 6, pal: MAP_ROOFS.white, h: 11, dens: 0.97, hip: 0.4 });
                rings({
                    r0: 364, r1: 434, hw: 12.5, hd: 11, gap: 9, cut: 7,
                    pal: { r: MAP_ROOFS.white.r.concat(MAP_ROOFS.clay.r.slice(0, 2)), w: MAP_ROOFS.white.w }, h: 9.5, dens: 0.97
                });
                rings({ r0: 176, r1: 256, hw: 14, hd: 12, gap: 9, cut: 3, lane: 12, pal: MAP_ROOFS.white, h: 11, dens: 0.72, hip: 0.8 });
                woods(
                    (x, y) => {
                        const r = Math.hypot(x, y);
                        return r > 97 && r < 148 && a.N.n(x * 0.03, y * 0.03) > 0.4;
                    },
                    10, 0.7, 4.4
                );
                woods((x, y) => Math.hypot(x, y) > 470 && lineDist(x, y, AR) > 34 && a.N.fbm(x * 0.007 + 6, y * 0.007, 2) > 0.57, 13, 0.7);
                for (let i = 0; i < 5; i++) boat(-380 + i * 200, [440, 474, 484, 456, 446][i], 13, i * 14 - 12);
            }
        };
        // Sharia: snow, four quarters meeting at one square, the great academy in the east
        const sharia = {
            seed: 81, over: 120,
            ground: (x, y, o, N) => {
                const r = Math.hypot(x, y), g = N.n(x * 0.08, y * 0.08), t = N.fbm(x * 0.007, y * 0.007, 3);
                if (r > 458) {
                    o.r = 214 + t * 26 + g * 6;
                    o.g = 222 + t * 24 + g * 6;
                    o.b = 236 + t * 14 + g * 4;
                    o.z = t * 12;
                    return;
                }
                o.z = 1;
                o.r = 196 + t * 24 + g * 10;
                o.g = 204 + t * 22 + g * 10;
                o.b = 218 + t * 16 + g * 8;
            },
            build: (k) => {
                const { a, B, wall, gate, street, rings, manor, hall, tower, quad, woods } = k;
                const hz = () => 1.5;
                const ST = [150, 146, 146], W = [176, 140, 108], SNT = [[226, 234, 242], [206, 220, 232], [150, 180, 172]];
                wall(ring(452, 90), 10, 27, [226, 232, 242], [150, 156, 170], { every: 100, r: 8, up: 9, roof: [236, 241, 248] });
                for (const d of [0, 90, 180, 270]) {
                    street([pol(d, 700), pol(d, 30)], 18, ST, hz);
                    gate(...pol(d, 452), d, 20, 34, [90, 112, 150], [176, 180, 190]);
                }
                for (const d of [45, 135, 225, 315]) street([pol(d, 444), pol(d, 60)], 12, ST, hz);
                for (const r of [152, 258, 356]) street(ring(r, 72), 10, ST, hz);
                a.disc(0, 0, 62, 60, [172, 168, 166]);
                a.disc(0, 0, 18, 17, [196, 200, 208]);
                tower(0, 0, 6, 30, [206, 210, 220], [90, 112, 150], 16);
                a.glow(0, 0, 30, '255,214,140', 0.5, 14);
                for (let i = 0; i < 10; i++) {
                    const [x, y] = pol(i * 36 + 18, 44);
                    B(x, y, 7, 5, 3.4, [[206, 92, 78], [90, 140, 190], [236, 196, 110]][i % 3], W, { kind: 'gable', rise: 2, k: 1 });
                }
                {
                    const [x, y] = [306, -6], R = [84, 108, 156], w = [214, 206, 196];
                    a.pave(x, y, 226, 188, [206, 214, 226], null);
                    quad(x, y - 22, 54, roofs(R, w), { dome: [104, 140, 200], c: [214, 222, 232], green: [206, 218, 226], trees: SNT });
                    B(x, y - 58, 30, 30, 64, [104, 140, 200], w, { kind: 'cone', rise: 30 });
                    a.glow(x, y - 58, 34, '140,190,255', 0.45, 60);
                    for (const [p, q, W2, H2] of [[-88, -56, 26, 54], [-88, 18, 26, 62], [88, -56, 26, 54], [88, 18, 26, 62], [-42, 70, 60, 20], [44, 70, 60, 20]]) {
                        B(x + p, y + q, W2, H2, 14, [232, 238, 246], w, { kind: 'gable', axis: W2 > H2 ? 'x' : 'y', rise: 8 });
                    }
                }
                hall(...pol(168, 330), 34, roofs([92, 116, 164], [200, 184, 168]));
                {
                    const [x, y] = pol(168, 330);
                    for (const q of [-20, -8]) {
                        B(x + q, y - 14, 5, 5, 34, [120, 110, 108], [140, 124, 118], { k: 1 });
                        a.glow(x + q, y - 14, 10, '160,200,255', 0.6, 34);
                    }
                }
                quad(...pol(193, 322), 31, roofs([106, 86, 146], [214, 206, 214]), { dome: [150, 126, 196], green: [206, 218, 226], trees: SNT });
                for (const [d, r] of [[176, 226], [186, 408], [160, 408]]) hall(...pol(d, r), 17, roofs([232, 238, 246], W));
                hall(...pol(82, 308), 27, roofs([168, 84, 66], [206, 178, 142]));
                for (const [d, r] of [[98, 214], [104, 306], [66, 216], [74, 404], [106, 404]]) {
                    const [x, y] = pol(d, r);
                    B(x, y, 30, 18, 14, [236, 241, 248], [196, 150, 106], { kind: 'gable', rise: 10 });
                    a.glow(x, y + 11, 11, '255,190,100', 0.55, 4);
                }
                hall(...pol(278, 220), 24, roofs([196, 152, 84], [220, 206, 180]));
                for (let i = 0; i < 5; i++) {
                    const [x, y] = pol(250 + i * 10, 312);
                    a.disc(x, y, 21, 18, [150, 142, 136]);
                    B(x, y - 6, 30, 13, 9, [150, 146, 150], [120, 104, 94], { kind: 'flat', k: 1 });
                    for (const q of [-9, 0, 9]) B(x + q, y + 7, 6, 5, 4, [96, 92, 96], [84, 78, 78], { k: 1 });
                }
                {
                    const [x, y] = pol(36, 306);
                    B(x, y, 40, 24, 11, [236, 241, 248], [206, 196, 184], { kind: 'hip', rise: 8 });
                    a.disc(x, y + 22, 18, 10, [150, 206, 216], 0.4);
                    for (const q of [-9, 2, 10]) a.glow(x + q, y + 18, 12, '255,255,255', 0.5, 9);
                }
                manor(...pol(140, 306), 28, roofs([232, 238, 246], [214, 190, 160]), { green: [212, 222, 232], hedge: [178, 196, 198] });
                manor(...pol(222, 310), 24, roofs([232, 238, 246], [196, 166, 136]), { green: [212, 222, 232], hedge: [178, 196, 198] });
                hall(...pol(316, 312), 22, roofs([88, 92, 104], [170, 166, 170]));
                hall(...pol(289, 176), 18, roofs([72, 78, 92], [180, 176, 178]));
                hall(...pol(250, 248), 18, roofs([112, 124, 96], [196, 176, 148]));
                {
                    const [x, y] = pol(216, 190);
                    B(x, y, 24, 16, 11, [204, 110, 126], [226, 206, 190], { kind: 'gable', rise: 8 });
                }
                {
                    const [x, y] = pol(-31, 214);
                    for (let i = -2; i < 3; i++) {
                        B(
                            x + i * 12, y, 11, 14, 11 + (i & 1) * 2, [[150, 84, 72], [84, 112, 150], [120, 132, 90]][(i + 2) % 3], [206, 182, 150],
                            { kind: 'gable', axis: 'y', rise: 7 }
                        );
                    }
                }
                for (const [a0, a1] of [[70, 146], [158, 250], [264, 350]]) {
                    rings({ r0: a0, r1: a1, hw: 13, hd: 11.5, gap: 9, cut: 5, pal: MAP_ROOFS.snow, h: 9.5, dens: 0.96, steep: 0.62 });
                }
                rings({ r0: 364, r1: 442, hw: 12.5, hd: 11, gap: 9, cut: 6, pal: MAP_ROOFS.snow, h: 8.5, dens: 0.95, steep: 0.62 });
                woods((x, y) => Math.hypot(x, y) > 476 && a.N.fbm(x * 0.006 + 3, y * 0.006, 2) > 0.48, 13, 0.8, 5.6, SNT, 1);
            }
        };
        // Rikarisu: clay houses in a crater, a ruined black castle in the middle
        const rika = {
            seed: 91, over: 130, shade: 0.42,
            ground: (x, y, o, N) => {
                const r = Math.hypot(x, y), g = Math.atan2(y, x), w = N.fbm(Math.cos(g) * 2 + 5, Math.sin(g) * 2 + 5, 3);
                const R = 372 + w * 44;
                const cut = Math.min(...[90, 212, 330].map((d) => {
                    const t = Math.abs(((g * 180 / Math.PI - d) % 360 + 540) % 360 - 180);
                    return t * r * Math.PI / 180;
                }));
                const pass = sm(26, 44, cut), rim = sm(R, R + 26, r) * (1 - sm(R + 44, R + 190, r));
                const n = N.fbm(x * 0.02, y * 0.02, 3), f = N.n(x * 0.12, y * 0.12);
                o.z = 3 + rim * (70 + n * 34) * pass + (r > R ? n * 8 : 0);
                const s = rim * pass;
                if (r < R + 4) {
                    o.r = mix(178, 150, s) + f * 14;
                    o.g = mix(136, 104, s) + f * 11;
                    o.b = mix(102, 82, s) + f * 9;
                } else {
                    const band = Math.sin((o.z + n * 9) / 6) * 0.5 + 0.5;
                    o.r = mix(150, 128 + band * 34, s) + n * 26 + f * 9;
                    o.g = mix(112, 86 + band * 26, s) + n * 20 + f * 8;
                    o.b = mix(88, 72 + band * 18, s) + n * 16 + f * 7;
                }
                if (r < R) paint(o, [132, 92, 70]);
            },
            build: (k) => {
                const { a, B, street, rings, market, hall, castle, church, crystal } = k;
                const hz = () => 3.5;
                const CL = { r: [[190, 140, 100], [172, 122, 88], [204, 156, 112], [156, 110, 84]], w: [206, 160, 118] };
                for (const d of [90, 212, 330]) {
                    street([pol(d, 720), pol(d, 80)], 15, [200, 164, 126], hz);
                    for (const s of [-1, 1]) {
                        a.box(
                            ...((p) => [p[0] - Math.sin(rad(d)) * s * 16, p[1] + Math.cos(rad(d)) * s * 16])(pol(d, 396)), 12, 12, 30, [120, 70, 60],
                            [176, 132, 100], { kind: 'cone', rise: 12, k: 1 }
                        );
                    }
                }
                for (const r of [96, 196, 288]) street(ring(r, 60), 9, [200, 164, 126], hz);
                castle(0, 0, 78, { wall: [92, 86, 96], roof: [54, 48, 62], stone: [112, 104, 110], court: [128, 110, 100], tall: 1.05, garden: 0 });
                a.box(38, -16, 40, 40, 11, [120, 108, 104], [98, 90, 92], { k: 1, bare: 1 });
                for (let i = 0; i < 26; i++) {
                    const x = 20 + h2(i, 1, 3) * 52, y = -40 + h2(i, 2, 3) * 60;
                    B(x, y, 4 + h2(i, 3, 3) * 5, 4 + h2(i, 4, 3) * 4, 3 + h2(i, 5, 3) * 5, [138, 126, 124], [104, 96, 98], { k: 1, rot: i });
                }
                a.glow(0, 20, 30, '200,120,255', 0.4, 10);
                market(...pol(68, 240), 38, { c: [196, 154, 116] });
                hall(...pol(108, 246), 26, roofs([150, 72, 56], [214, 172, 130]));
                {
                    const [x, y] = pol(292, 238);
                    a.disc(x, y, 30, 27, [170, 128, 104]);
                    church(x, y, 32, [150, 130, 150], [92, 66, 122], { yard: [170, 128, 104] });
                    a.glow(x, y + 16, 22, '190,120,255', 0.6, 8);
                }
                rings({ r0: 104, r1: 190, hw: 14, hd: 12.5, gap: 9, cut: 5, pal: CL, h: 9, flat: 1, dens: 0.93 });
                rings({ r0: 206, r1: 282, hw: 14, hd: 12, gap: 9, cut: 6, pal: CL, h: 8, flat: 1, dens: 0.92 });
                rings({ r0: 298, r1: 372, hw: 13, hd: 12, gap: 9, cut: 6, pal: CL, h: 7, flat: 1, dens: 0.8 });
                for (let i = 0; i < 60; i++) {
                    const [x, y] = pol(i * 6 + h2(i, 1, 7) * 4, 384 + h2(i, 2, 7) * 26);
                    if ([90, 212, 330].every((d) => Math.abs(((i * 6 - d) % 360 + 540) % 360 - 180) > 8)) {
                        crystal(x, y, 5 + h2(i, 3, 7) * 5, 14 + h2(i, 4, 7) * 14, [240, 190, 120], 0.8);
                        a.glow(x, y, 15, '255,190,100', 0.4, 14);
                    }
                }
                for (let i = 0; i < 160; i++) {
                    const g = h2(i, 1, 9) * 360, r = 560 + h2(i, 2, 9) * 240, [x, y] = pol(g, r);
                    if (a.free(x, y, 6)) {
                        B(
                            x, y, 7 + h2(i, 3, 9) * 9, 6 + h2(i, 4, 9) * 8, 5 + h2(i, 5, 9) * 10, [168, 124, 96], [122, 86, 68],
                            { k: 1, kind: 'cone', rise: 5, rot: i }
                        );
                    }
                }
            }
        };
        return [
            {
                book: /^millishion$/i, C: milli, view: { x: 0, y: 4, w: 1130, h: 1017 }, phone: { x: -30, y: 40, w: 640, h: 640 },
                names: [
                    ['The Residential District', -160, -374, 3, 0, 'area', 12], ['The Holy District', -330, 208, 3, 0, 'area', 12],
                    ["The Adventurers' District", -20, 384, 3, 0, 'area', 12], ['The Commercial District', 340, 96, 3, 0, 'area', 12],
                    ['The White Palace', 0, 18, 26, 20], ['The Seven Magic Towers', ...at(TW[2], 128), 2, 14],
                    ['The Great Church', ...at(180, 316), 12, 34], ['The Papal Palace', ...at(207, 300), 12, 22],
                    ['The Seminary', ...at(152, 302), 10, 22], ["The Temple Knights' Barracks", ...at(166, 412), 4, 26],
                    ["The Adventurers' Guild Main HQ", ...at(82, 306), 8, 22], ['The Grand Bazaar', ...at(-6, 312), 3, 0],
                    ['The Orphanage', ...at(292, 306), 6, 14], ['House Latreia', ...at(236, 316), 6, 22],
                    ['The Beast Race Envoy House', ...at(319, 402), 6, 16], ['The Pilgrim Gate', 14, -446, 10, 24]
                ]
            },
            {
                book: /^ars$/i, C: ars, view: { x: 0, y: 4, w: 1130, h: 1017 }, phone: { x: 40, y: 110, w: 620, h: 620 },
                names: [
                    ['The Silver Palace', 0, 34, 40, 20], ['The Notos Townhouse', ...at(69, 216), 12, 18],
                    ['The Boreas Townhouse', ...at(111, 216), 12, 18], ['The Great Coliseum', ...at(136, 312), 12, 26],
                    ['The Grand Market & Trading Houses', ...at(55, 322), 3, 16], ['The Grand Cathedral', ...at(0, 316), 8, 34],
                    ['The Temples of Saint Milis', ...at(14, 396), 3, 18], ['The Asura Royal Academy', ...at(240, 312), 8, 26],
                    ['Ariel National University', ...at(300, 312), 8, 26], ['Water God Style Headquarters', ...at(180, 316), 3, 30],
                    ['The Golden Lion Inn', ...at(77, 398), 3, 16]
                ]
            },
            {
                book: /^(magic city of )?sharia$/i, C: sharia, view: { x: 0, y: 4, w: 1130, h: 1017 }, phone: { x: 70, y: 20, w: 620, h: 620 },
                names: [
                    ['Student District', 328, 118, 2, 0, 'area', 12], ['Workshop District', -330, 0, 2, 0, 'area', 12],
                    ['Lodging District', 20, 362, 2, 0, 'area', 12], ['Commerce District', 0, -374, 2, 0, 'area', 12], ['The Town Square', 0, 0, 3, 24],
                    ['Ranoa Magic Academy', 306, 8, 12, 0], ['The Neris Magical Implements Workshop', ...at(168, 330), 4, 24],
                    ["The Magicians' Guild Headquarters", ...at(193, 322), 6, 22], ["The Adventurers' Guild Branch", ...at(82, 308), 4, 22],
                    ['The Slave Markets', ...at(270, 306), 3, 6], ['The Snowdrop Tavern', ...at(98, 214), 4, 14],
                    ["Bookbinders' Row", ...at(-31, 214), 4, 14], ['The Bathhouse', ...at(36, 308), 4, 18],
                    ['The Greyrat Residence', ...at(140, 306), 3, 20], ["Rudeus's Home", ...at(222, 310), 3, 18],
                    ['The Orsted Corporation Office', ...at(317, 314), 3, 16], ['Anti-Hitogami Headquarters', ...at(289, 172), 3, 14],
                    ['The Rude Mercenary Company HQ', ...at(250, 246), 3, 14], ["Zanoba's Doll Company", ...at(216, 190), 3, 13]
                ]
            },
            {
                book: /^rikarisu$/i, C: rika, view: { x: 0, y: 0, w: 1060, h: 954 }, phone: { x: 0, y: 60, w: 620, h: 620 },
                names: [
                    ['Castle Kishirisu', 0, 34, 10, 24], ['The Market Quarter', ...at(66, 244), 4, 12, 'area', 12],
                    ["The Adventurers' Guild & Inn", ...at(108, 250), 4, 24], ['The Shrine of Kishirika', ...at(292, 236), 4, 22]
                ]
            }
        ];
    };
