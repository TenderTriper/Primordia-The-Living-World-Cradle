
    // ── the city of Tensura, which grows with its story: village, town, city, greater city ──
    // Straight roads and no wall, the river in the west, the gate that is only a sign, the colosseum over the Dungeon: the books'. The rest is ours.
    /** As TOWNS_REZERO; the same ground in each of the four stages, in metres from the middle of the plaza. */
    const TOWNS_TENSURA = () => {
        const BLOCK = [47.2, 40], MAIN = 15.2;     // a block of houses; the main road from west to east between the rows
        // of each stage: the clearings [x, y, half width, half height], how far the houses reach [west, east, north, south], the fields [west, east, north, south]
        const STAGES = [
            null,
            { open: [[-104, 32, 272, 184]], fields: [] },
            { open: [[-48, 8, 344, 240], [240, 144, 200, 168]], homes: [-272, 208, -128, 128], fields: [[240, 400, -8, 248], [80, 248, 160, 280]] },
            { open: [[-12, 8, 408, 312], [344, 152, 248, 240]], homes: [-304, 316, -224, 208], fields: [[344, 544, -48, 344], [-48, 360, 240, 352]] },
            { open: [[-40, 0, 648, 400], [380, 160, 360, 288]], homes: [-568, 448, -328, 328], fields: [[472, 680, -80, 380], [40, 520, 344, 440]] }
        ];
        const river = (y) => -328 + 20 * Math.sin(y / 129 + 0.6) + 7.2 * Math.sin(y / 55);
        const rowY = (j) => (j + 0.5) * BLOCK[1] + (j >= 0 ? MAIN : 0);
        const within = (x, y, [a, b, c, d]) => x > a && x < b && y > c && y < d;
        /** How far inside the clearing a point is (below 0: forest). */
        const clearing = (s, x, y, N) => Math.max(...STAGES[s].open.map(([p, q, rx, ry]) => 1 - Math.hypot((x - p) / rx, (y - q) / ry))) + N.fbm(x / 174 + 4, y / 174, 2) * 0.16;
        const SLATE = [92, 116, 146], BROWN = [146, 100, 70], TILE = [184, 104, 74], CREAM = [214, 198, 166], STONE = [206, 204, 198], WOOD = [132, 98, 66];
        const GOLD = [226, 188, 98], SOOT = [104, 94, 92], PINK = [226, 150, 178], ROOFS = [SLATE, BROWN, TILE];
        const BRIGHT = [[206, 92, 78], [92, 140, 190], [222, 170, 84], [106, 160, 118], [168, 112, 170]];
        /** What stands on block i, j (column, row): null = open ground. */
        const blockOf = (s, i, j) => {
            const x = (i + 0.5) * BLOCK[0], y = rowY(j), mid = i === -1 || i === 0;
            if (mid && (j === -1 || j === 0)) return 'plaza';
            if (mid && j === -2) return 'hall';
            if (mid && (j === -5 || j === -4)) return 'garden';
            if (i === 1 && j === -4) return 'spring';
            if (i === 1 && j === -1) return 'banquet';
            if (mid && (j === 3 || j === 4)) return null;           // the drill field
            if (i === -6 && (j === -1 || j === 0)) return null;     // the west gate
            if (s < 4 && mid && j < -5) return null;                // the road north
            const [west, east, north, south] = STAGES[s].homes, rag = (h2(i, j, 3) - 0.35) * 64;
            if (Math.abs(x - river(y)) < 40 || x < west + rag || x > east - rag || y < north + rag || y > south - rag) return null;
            if (s === 2) return { '-2,-1': 'log', '2,-1': 'forge', '2,0': 'shed', '3,-1': 'yard', '4,-1': 'yard' }[`${i},${j}`] || 'homes';
            if (i >= 2 && i <= 4 && j >= 2 && j <= 4) return 'arena';
            if (i === -5 && j === -1) return 'school';
            if (within(x, y, [-176, -40, -248, -80])) return 'guests';
            if (within(x, y, [-312, -40, 0, 130])) return 'shops';
            if (within(x, y, [112, 344, -128, 48])) return 'works';
            if (within(x, y, [40, 296, 48, 248])) return 'fair';
            if (s === 4) {
                if (x < -360 && (j === 0 || j === 1)) return 'rail';
                if (within(x, y, [-200, 160, -999, -248])) return 'guests';
                if (x > 344 && y < 0) return 'works';
                if (x < -360 && Math.abs(y) < 120) return 'shops';
            }
            return 'homes';
        };
        /** What is built on a block. H(x, y, w, d, height, rise, roof, side, kind, k) is one house; R(n) a fixed chance of the block. */
        const BLOCKS = {
            homes: ({ H, R, x, y, a }) => {
                for (const v of [-8.4, 8.4]) {
                    for (let n = 0; n < 3; n++) {
                        const c = R(n + (v > 0 ? 7 : 0));
                        if (c < 0.05) a.tree(x - 13.6 + n * 13.6, y + v, 4.8, MAP_LEAVES[1]);
                        else H(x - 13.6 + n * 13.6, y + v, 10.8, 10.8 + c * 2.4, 6, 4.8, ROOFS[Math.floor(c * 97) % 3], CREAM);
                    }
                }
            },
            shops: ({ H, R, x, y }) => {
                for (const v of [-8.8, 8.4]) {
                    for (let n = 0; n < 4; n++) {
                        const c = R(n + (v > 0 ? 9 : 0));
                        H(x - 15 + n * 10, y + v, 9.4, 12, 8.4 + c * 2.8, 3.6, BRIGHT[Math.floor(c * 83) % 5], CREAM);
                        H(x - 15 + n * 10, y + v + 7.4, 8.4, 2.8, 3.2, 0, [240, 226, 196], BRIGHT[Math.floor(c * 47) % 5], 'flat', 1);
                    }
                }
            },
            guests: ({ H, R, x, y, a }) => {
                a.pave(x, y, 41.6, 34.4, [92, 138, 80]);
                H(x + 1.6, y - 2.4, 24, 14.4, 8.8, 5.6, SLATE, STONE, 'hip');
                H(x - 10.4, y + 4.8, 9.6, 12, 6.8, 4, SLATE, STONE);
                for (let n = 0; n < 6; n++) a.tree(x - 18 + R(n) * 36, y + (n % 2 ? 14.4 : -15.2), 3.6 + R(n + 9) * 1.6, n % 3 ? MAP_LEAVES[1] : PINK);
            },
            works: ({ H, R, x, y, smoke }) => {
                H(x - 8, y - 4.8, 20.8, 16.8, 8.8, 5.6, [118, 104, 98], [150, 118, 92]);
                H(x + 12.8, y + 1.6, 12.8, 20, 7.2, 4.8, R(1) > 0.5 ? BROWN : [104, 112, 124], [150, 118, 92]);
                H(x - 16, y - 10.4, 4.4, 4.4, 22, 0, [70, 60, 58], [150, 92, 74], 'flat', 1);
                if (R(1) > 0.35) smoke(x - 16, y - 10.4, 22);
                for (let n = 0; n < 3; n++) H(x - 12 + n * 8, y + 12.4, 5.6, 4, 3.2, 0, [178, 134, 88], [130, 92, 58], 'flat', 1);
            },
            fair: ({ H, R, x, y, i, j }) => {
                const c = R(2), inn = c > 0.52;
                if (inn) H(x, y - 6.4, 28, 14.4, 12, 5.2, BRIGHT[Math.floor(c * 71) % 5], CREAM, 'hip');
                for (let n = 0; n < 6; n++) {
                    const row = n > 2 ? 1 : 0;
                    H(x - 16.8 + (n % 3) * 16.4, y + (inn ? 9.6 + row * 4.8 : -8.8 + row * 17.6), 8, 8, 0, 8.8, BRIGHT[(n + i + j + 20) % 5], CREAM, 'cone', 1);
                }
            },
            log: ({ H, x, y }) => H(x, y - 2.4, 34.4, 18.4, 8.8, 9.6, [112, 82, 56], WOOD),
            forge: ({ H, x, y, smoke }) => {
                H(x - 3.2, y - 3.2, 26.4, 18.4, 8, 5.6, SOOT, [140, 108, 84]);
                H(x + 13.6, y - 6.4, 5.2, 5.2, 20.8, 0, [70, 60, 58], [150, 92, 74], 'flat', 1);
                smoke(x + 13.6, y - 6.4, 20.8);
            },
            shed: ({ H, x, y }) => H(x, y, 36.8, 12, 6.4, 5.6, BROWN, WOOD),
            yard: ({ H, R, x, y, a }) => {
                a.pave(x, y, 43.2, 36, [170, 146, 108]);
                for (let n = 0; n < 7; n++) {
                    const wood = n % 2;
                    H(
                        x - 16 + (n % 4) * 10.4, y - 9.6 + Math.floor(n / 4) * 13.6, 8, 4.8, 2.4 + R(n) * 4.8, 0, wood ? [198, 156, 102] : [190, 190, 186],
                        wood ? [150, 108, 66] : [140, 140, 138], 'flat', 1
                    );
                }
            },
            school: ({ H, x, y, a }) => {
                a.pave(x, y, 41.6, 34.4, [186, 166, 120]);
                H(x, y - 7.2, 36.8, 12, 11.2, 4.8, TILE, CREAM);
                H(x, y - 7.2, 6.8, 13.6, 18, 5.6, TILE, CREAM);
            },
            spring: ({ H, x, y, a, smoke }) => {
                H(x, y, 34.4, 26.4, 5, 0, STONE, STONE, 'flat', 1);
                a.paint(x, y, 28, 20, (u) => (Math.abs(u) < 1.2 ? [...STONE, 0, 6.4] : [104, 204, 222, 0.35, 2.4]));
                for (const u of [-8, 8]) smoke(x + u, y, 4);
            }
        };
        const village = ({ H, a, smoke }) => {
            for (const [x, y, w, h] of [[-96, 0, 160, 5.2], [60, 0, 104, 5.2], [0, 68, 5.2, 80], [-96, 36, 128, 4.4], [-96, -36, 128, 4.4]]) {
                a.pave(x, y, w, h, [160, 134, 94]);
            }
            a.pave(0, 0, 80, 68, [162, 138, 98]);
            H(0, -30, 44, 20, 9.6, 11.2, [120, 88, 60], WOOD);
            H(80, -18, 28, 18.4, 8, 5.6, SOOT, [140, 108, 84]);
            H(97.6, -20.8, 5.2, 5.2, 20.8, 0, [70, 60, 58], [150, 92, 74], 'flat', 1);
            smoke(97.6, -20.8, 20.8);
            H(82, 18, 37.6, 12.8, 6.4, 5.6, BROWN, WOOD);
            const hides = [[196, 164, 120], [176, 140, 98], [210, 186, 148], [158, 122, 86]];
            for (let i = 0; i < 7; i++) {
                for (let j = 0; j < 4; j++) {
                    const c = h2(i, j, 71), x = -160 + i * 20 + (c - 0.5) * 3.2, y = -51.2 + j * 34, hide = hides[Math.floor(c * 41) % 4];
                    if (c > 0.9) {         // a house being built: its beams
                        for (const u of [-6, 0, 6]) H(x + u, y, 1.2, 11, 8, 0, [206, 160, 104], [150, 108, 66], 'flat', 1);
                        for (const v of [-5, 5]) H(x, y + v, 13, 1.2, 8, 0, [206, 160, 104], [150, 108, 66], 'flat', 1);
                    } else H(x, y, 12.8, 12, 0.8, 10.4, hide, hide, c > 0.4 ? 'gable' : 'cone', 1);
                }
            }
            a.disc(12, 18, 2.8, 2.4, [255, 190, 90], 1);
            a.glow(12, 18, 20, '255,150,60', 0.7);
            H(-304, 52, 20, 4.8, 2, 0, [172, 128, 82], [110, 78, 48], 'flat', 1);
        };
        /** The great buildings round the plaza, from the town on. */
        const centre = ({ H, a }) => {
            a.pave(0, MAIN / 2, 94.4, 80 + MAIN, [196, 188, 170]);
            H(0, -63.2, 76, 20, 14.4, 7.2, SLATE, STONE);
            H(0, -62, 20, 24.8, 20.8, 8, SLATE, STONE, 'hip');
            for (const s of [-1, 1]) H(s * 34, -56, 12.8, 24.8, 16, 6.4, SLATE, STONE);
            H(0, -63.2, 6.4, 6.4, 36.8, 12, GOLD, STONE, 'hip', 1);
            H(70.8, -20, 39.2, 33.6, 4.8, 16.8, [196, 150, 100], CREAM, 'dome');
            // the fountain
            a.disc(0, 8, 12, 10, [222, 216, 204], 0, 2.4);
            a.disc(0, 8, 9.4, 7.8, [96, 190, 216], 0.35, 1.6);
            H(0, 8, 2.4, 2.4, 9.6, 0, [200, 240, 250], [200, 240, 250], 'flat', 1);
            for (const [x, y] of [[-38, -28], [38, -28], [-38, 46], [38, 46]]) a.tree(x, y, 5.2, MAP_LEAVES[1]);
            // the hermitage in its garden
            a.pave(0, -160, 92, 76, [112, 146, 88]);
            a.disc(-22, -146, 18.5, 11.4, [184, 180, 168]);
            a.disc(-22, -146, 16, 9.6, [70, 142, 162], 0.25);
            a.pave(0, -141, 5.6, 38, [206, 200, 182]);
            for (const P of [[[-6, -122], [-45, -122], [-45, -198], [45, -198], [45, -122], [6, -122]]]) a.road(P, 2.6, [96, 82, 80], { z: 4.8, side: [232, 226, 210] });
            H(4.8, -170, 35.2, 14.4, 5.6, 7.2, [86, 90, 104], [226, 214, 190]);
            H(20.8, -156.8, 12.8, 22.4, 4.8, 6, [86, 90, 104], [226, 214, 190]);
            for (const [x, y, pink] of [[-35.2, -180, 1], [-28, -132, 1], [35.2, -136], [-38, -152], [38, -184, 1], [-12, -188]]) a.tree(x, y, 6.4, pink ? PINK : MAP_LEAVES[1]);
        };
        const drillField = ({ H, a }, y) => {
            a.paint(0, y, 116, 64, (u, v) => (Math.abs(Math.hypot(u / 1.5, v) - 18) < 0.7 ? [206, 180, 134, 0, 0] : [170, 142, 100, 0, 0]));
            a.road([[-58, y - 32], [58, y - 32], [58, y + 32], [-58, y + 32], [-58, y - 32]], 1.8, [142, 104, 66], { z: 3.2, side: [110, 78, 48] });
            for (let n = 0; n < 5; n++) H(-40 + n * 20, y - 22, 3.2, 2.4, 6.8, 0, [226, 196, 110], [206, 170, 86], 'flat', 1);
            H(44, y + 18, 20, 8.8, 4.8, 3.2, [150, 116, 78], WOOD);
        };
        /** The colosseum among its tents; the light in its sand is the way down into the Dungeon. */
        const colosseum = ({ H, a, arena }) => {
            const x = 164, y = 155.2;
            a.pave(x, y, 136, 116, [202, 184, 146]);
            for (let n = 0; n < 22; n++) {
                const t = n / 22 * TAU;
                if (Math.abs(Math.sin(t)) > 0.15) H(x + Math.cos(t) * 63.2, y + Math.sin(t) * 53.2, 7.6, 7.6, 0, 8.8, BRIGHT[n % 5], CREAM, 'cone', 1);
            }
            arena(x, y, 57, 49, 29, [222, 206, 176], [226, 200, 146]);
            a.disc(x, y, 6, 4.8, [96, 64, 170], 1, 0.8);
            a.glow(x, y, 20, '150,110,255', 0.75);
        };
        /** The gate without a wall, and the bridge before it. */
        const gateAndBridge = ({ H, a }, s) => {
            const x = river(0) + 38, y = MAIN / 2, r = river(0);
            if (s > 1) {
                for (const v of [-12, 12]) H(x, y + v, 10.4, 8, 20, 6.4, SLATE, STONE, 'hip', 1);
                H(x, y, 4.8, 18, 18.4, 0, GOLD, [150, 116, 66], 'flat', 1);
                H(x + 18, y - 25.6, 16, 11.2, 6.4, 4, TILE, CREAM);
                for (const [u, v] of [[12, 28], [30, 30], [36, -28], [2, -32]]) a.tree(x + u, y + v, 4.8, MAP_LEAVES[1]);
            }
            const [by, w, top, side] = s > 1 ? [y, 13.6, [190, 184, 170], [130, 124, 114]] : [0, 8.8, [168, 126, 82], [104, 74, 46]];
            a.road([[r - 26, by], [r + 26, by]], w, top, { z: 2.8, side });
            for (const v of [-1, 1]) a.road([[r - 26, by + v * w / 2], [r + 26, by + v * w / 2]], 1.4, top.map(c => c * 1.16), { z: 4, side });
        };
        const railway = ({ H, a }) => {
            const y = 56;
            for (let x = -900; x < -384; x += 5.8) a.pave(x, y, 2, 12, [98, 76, 58]);
            for (const v of [-3.2, 3.2]) H(-642, y + v, 516, 1.4, 2, 0, [214, 222, 232], [120, 128, 140], 'flat', 1);
            H(-412, y - 14.4, 68, 15.2, 12, 8, SLATE, STONE);
            H(-412, y - 14.4, 13.6, 17.6, 20, 8.8, GOLD, STONE, 'hip');
            H(-412, y + 11.6, 68, 5.6, 2.4, 0, [214, 206, 190], [150, 144, 134], 'flat', 1);
            for (let n = 0; n < 5; n++) H(-400 - n * 18.4, y, 16.8, 6.8, 6, 2.4, n ? [80, 150, 190] : [220, 176, 86], n ? [56, 108, 146] : [150, 112, 54]);
        };
        const LAWN = [96, 136, 74], CROPS = [[198, 170, 88], [118, 150, 74], [84, 126, 66], [168, 158, 80], [104, 138, 82]];
        const stage = (s) => ({
            seed: 77, over: 60,
            ground: (x, y, o, N) => {
                const d = Math.abs(x - river(y)) + N.n(x / 44, y / 44) * 2.4, open = clearing(s, x, y, N);
                if (d < 19) return paintIn.water(o, x, y, N, 0.45 + d / 45);
                paintIn.grass(o, x, y, N, open > 0 ? LAWN : [50, 88, 54]);
                if (d < 25) {
                    o.r = 166;
                    o.g = 154;
                    o.b = 112;
                } else if (open > 0 && STAGES[s].fields.some(f => within(x, y, f))) {
                    const i = Math.floor(x / 51.2), j = Math.floor(y / 37.6), u = x / 51.2 - i, v = y / 37.6 - j, c = CROPS[Math.floor(h2(i, j, 9) * 5)];
                    const furrow = Math.sin(h2(i, j, 4) > 0.5 ? v * 60 : u * 82) * 0.13 + 0.95, path = u < 0.05 || v < 0.07;
                    [o.r, o.g, o.b] = path ? [70, 104, 58] : c.map(q => q * furrow);
                    o.u = 1;
                }
                o.z = open > 0 ? 0 : Math.max(0, N.fbm(x / 80, y / 80, 3)) * 3;
            },
            build: (k) => {
                const { a, B, street, woods } = k, kit = { a, arena: k.arena };
                kit.H = (x, y, w, d, height, rise, roof, side, kind = 'gable', glass = 3) => B(x, y, w, d, height, roof, side, { kind, rise, k: glass });
                kit.smoke = (x, y, z) => { for (let n = 0; n < 5; n++) a.glow(x + n * n * 0.44, y - n * 3.8, 2.8 + n * 1.5, '200,206,214', 0.24 - n * 0.035, z); };
                const DIRT = [160, 138, 100], PAVED = [174, 166, 150], y0 = s > 1 ? MAIN / 2 : 0, line = (from, to, f) => Array.from({ length: 41 }, (_, n) => f(mix(from, to, n / 40)));
                const near = STAGES[s].homes ? STAGES[s].homes[1] + 40 : 0;
                street(line(-1000, -360, x => [x, y0 + 20 * Math.sin((x + 360) / 117.6)]), 12.8, DIRT);
                street([[-360, y0], [0, y0]], s > 1 ? 16 : 7, s > 1 ? PAVED : DIRT);
                street(line(-800, -200, y => [36 * Math.sin((y + 200) / 125), y]), 11, s > 1 ? PAVED : DIRT);
                street([[0, -200], [0, 0]], s > 1 ? 11 : 7, s > 1 ? PAVED : DIRT);
                if (s > 1) {
                    street(line(170, 900, y => [-72 - (y - 176) * 0.95 - 20 * Math.sin(y / 44.4), y]), 14, PAVED);
                    street([[0, y0], [near, y0]], 16, PAVED);
                    for (let i = -14; i < 14; i++) {
                        for (let j = -10; j < 11; j++) {
                            const x = (i + 0.5) * BLOCK[0], y = rowY(j), what = blockOf(s, i, j);
                            if (!what) continue;
                            const loose = ['homes', 'guests', 'shops', 'works'].includes(what);
                            if (loose && [[-24, -20], [24, -20], [-24, 20], [24, 20]].some(([u, v]) => clearing(s, x + u, y + v, a.N) < 0.03)) continue;
                            const lawn = ['homes', 'log', 'forge', 'shed'].includes(what);
                            a.pave(x, y, BLOCK[0] + 4.8, BLOCK[1] + 4.8, s === 2 && what === 'homes' ? [160, 150, 130] : [170, 164, 152]);
                            if (lawn) a.pave(x, y, BLOCK[0] - 7.2, BLOCK[1] - 7.2, [104, 130, 82]);
                            if (BLOCKS[what]) BLOCKS[what]({ ...kit, x, y, i, j, R: (n) => h2(i, j, n + 20) });
                        }
                    }
                    centre(kit);
                } else village(kit);
                drillField(kit, s > 1 ? 175.2 : 132);
                if (s > 2) colosseum(kit);
                gateAndBridge(kit, s);
                if (s === 4) railway(kit);
                const deep = [[34, 80, 52], [42, 94, 58], [54, 110, 60], [68, 126, 64]];
                woods((x, y) => clearing(s, x, y, a.N) < -0.01, 9.4, 0.98, 6.4, deep, 0.28, 800);
                woods((x, y) => clearing(s, x, y, a.N) > 0.01, 17, 0.07, 5.6, MAP_LEAVES, 0.3, 700);
            }
        });
        const view = (x, y, w) => ({ x, y, w, h: Math.round(w * 0.7) });
        return [
            {
                book: /^the new village$/i, C: stage(1), view: view(-80, 28, 600), phone: { x: -20, y: 30, w: 400, h: 400 },
                names: [
                    ['The Village Square', 0, 30, 0, 0], ['The Log Hall', 0, -30, 0, -30], ['The Tent Rows', -100, -16, 0, 0], ["Kaijin's Forge", 86, -22, 0, -32],
                    ['The Weaving Shed', 84, 28, 0, 18], ['The Drill Field', 0, 132, 0, 4], ['The Riverbank', -316, 80, 0, 0, 'wild'],
                    ['The Dwarven Road', 8, -148, 0, 0, 'wild']
                ]
            },
            {
                book: /^rimuru town$/i, C: stage(2), view: view(0, 36, 820), phone: { x: 10, y: 20, w: 520, h: 520 },
                names: [
                    ['The Central Plaza', 0, 40, 0, 0], ['The Government Building', 0, -63, 0, -4], ["Rimuru's Hermitage", 0, -160, 0, -46],
                    ['The Hot Spring', 80, -140, 0, -26], ['The Banquet Hall', 80, -12, 0, 32], ['The Log Hall', -71, -20, 0, -20],
                    ["Kaijin's Forge", 140, -20, 0, -34], ['The Weaving Shed', 120, 36, 0, 16], ["The Builders' Yard", 200, -16, 0, 6],
                    ['The Timber Rows', -168, 68, 0, 0], ['The West Gate', -256, 32, 0, 10], ['The Riverbank', -344, -144, 0, 0, 'wild'],
                    ['The Drill Field', 0, 175, 0, 4], ['The Great Farmlands', 296, 128, 0, 0, 'wild'], ['The Blumund Highway', -360, 40, 0, 0, 'wild'],
                    ['The Sarion Highway', -168, 248, 0, 0, 'wild']
                ]
            },
            {
                book: /^rimuru city$/i, C: stage(3), view: view(20, 24, 1048), phone: { x: 30, y: 40, w: 600, h: 600 },
                names: [
                    ['The Central Plaza', 0, 40, 0, 0], ['The Government Building', 0, -63, 0, -4], ["Rimuru's Hermitage", 0, -160, 0, -40],
                    ['The Hot Spring', 80, -140, 0, -26], ['The Banquet Hall', 116, -20, 0, -22], ['The Guest Quarter', -112, -140, 0, 0],
                    ['The Residential District', -232, -80, 0, 0], ['The Town School', -212, -20, 0, 14], ['The Commercial District', -172, 80, 0, 0],
                    ['The Craft District', 220, -56, 0, 0], ['The Tourism District', 164, 226, 0, 0], ['The Colosseum', 164, 155, 0, -46],
                    ['The Dungeon', 164, 155, 0, 14], ['The West Gate', -260, 32, 0, 6], ['The Riverbank', -372, 168, 0, 0, 'wild'],
                    ['The Great Farmlands', 428, 128, 0, 0, 'wild'], ['The Blumund Highway', -448, 20, 0, 0, 'wild'],
                    ['The Dwarven Road', 0, -252, 0, 0, 'wild'], ['The Sarion Highway', -200, 284, 0, 0, 'wild']
                ]
            },
            {
                book: /^greater rimuru$/i, C: stage(4), view: view(-8, 12, 1220), phone: { x: 20, y: 30, w: 640, h: 640 },
                names: [
                    ['The Central Plaza', 0, 40, 0, 0], ['The Government Building', 0, -63, 0, -4], ["Rimuru's Hermitage", 0, -160, 0, -34],
                    ['The Hot Spring', 80, -140, 0, -24], ['The Banquet Hall', 116, -20, 0, -16], ['The Guest Quarter', -112, -140, 0, 0],
                    ['The Residential District', -232, -80, 0, 0], ['The Town School', -212, -20, 0, 14], ['The Commercial District', -172, 80, 0, 0],
                    ['The Craft District', 240, -56, 0, 0], ['The Tourism District', 164, 240, 0, 0], ['The Dungeon', 164, 155, 0, 10],
                    ['The West Gate', -264, 32, 0, 4], ['The Magitrain Terminal', -416, 64, 0, 24], ['The Riverbank', -332, 200, 0, 0, 'wild'],
                    ['The Great Farmlands', 528, 160, 0, 0, 'wild']
                ]
            }
        ];
    };
