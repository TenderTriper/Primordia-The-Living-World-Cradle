
    // ── the campus of Classroom of the Elite: an island in Tokyo Bay, in metres ──
    // Which building lies where follows the location book; sizes, trees and paths are ours.
    /** { ground, build (as relief() wants them), inside(x, y), dist(x, y): on the island, and how far from its edge }. */
    const CAMPUS_COTE = () => {
        // the island's edge: a rounded shape with a bay in the north-east
        const EDGE = [
            [-455, -300], [-430, -385], [-350, -405], [60, -405], [128, -385], [150, -330], [156, -215], [190, -168], [260, -152], [400, -150],
            [452, -128], [472, -70], [472, 320], [448, 384], [380, 402], [-400, 402], [-452, 380], [-470, 320], [-470, -240]
        ];
        const inside = (x, y) => insideOf(x, y, EDGE);
        const dist = (x, y) => lineDist(x, y, EDGE, true);
        // the line of the gate, from north to south
        const gx = 50;
        const ground = (x, y, o, N) => {
            const near = x > -520 && x < 520 && y > -455 && y < 460, d = near ? dist(x, y) : 90, ins = near && inside(x, y);
            const apron = Math.abs(x - gx) < 92 && y > 395 && y < 448;
            if (!ins && !apron) {
                const w = N.n(x * 0.05, y * 0.13), t = N.fbm(x * 0.006, y * 0.009, 2), s = sm(60, 0, d) * 0.6;
                o.r = mix(17, 46, s) + w * 7 + t * 8;
                o.g = mix(58, 118, s) + w * 9 + t * 12;
                o.b = mix(92, 146, s) + w * 10 + t * 14;
                const gl = sm(0.5, 0.95, w) * 34, fo = sm(7, 1.4, d) * (0.34 + 0.4 * N.n(x * 0.16, y * 0.16));
                o.r += gl;
                o.g += gl * 1.2;
                o.b += gl * 1.2;
                if (fo > 0) {
                    o.r = mix(o.r, 206, fo);
                    o.g = mix(o.g, 228, fo);
                    o.b = mix(o.b, 234, fo);
                }
                o.e = 0.3;
                o.u = 1;
                o.z = -5;
                return;
            }
            const g = N.n(x * 0.3, y * 0.3), t = N.fbm(x * 0.012, y * 0.012, 3);
            o.r = 88 + t * 22 + g * 6;
            o.g = 130 + t * 20 + g * 7;
            o.b = 74 + t * 12 + g * 5;
            if (apron && !ins) {
                o.r = 150 + g * 8;
                o.g = 150 + g * 8;
                o.b = 148 + g * 8;
                o.u = 0;
                o.s = 1;
                o.sr = 132;
                o.sg = 136;
                o.sb = 142;
                return;
            }
            if (d < 3.4) {
                o.r = o.g = 196 + g * 8;
                o.b = 192;
                o.z = 1.6;
                o.s = 1;
                o.sr = 150;
                o.sg = 154;
                o.sb = 158;
                o.u = 1;
                if (d < 1.3) {
                    const p = Math.floor((x + y) / 3) % 2;
                    o.z = 2.6;
                    o.r = p ? 70 : 130;
                    o.g = p ? 76 : 136;
                    o.b = p ? 88 : 144;
                }
            }
        };
        const T = [[58, 112, 58], [72, 128, 62], [46, 98, 60], [86, 138, 70]];
        const KEY = [[104, 150, 66], [122, 160, 72], [92, 140, 62]], PINK = [[232, 168, 190], [224, 150, 178], [240, 186, 204]];
        const CON = [[34, 78, 58], [28, 68, 54]], PV = [186, 184, 178], AS = [92, 98, 108], BR = [172, 112, 88];
        const WH = [226, 230, 234], CC = [206, 210, 214], BL = [160, 180, 198], SOLAR = [40, 62, 96], LAWN = [104, 152, 80];
        const build = (a) => {
            const { pave, disc, road, box, tree, row, wood, paint, h2: r } = a, kerb = { kerb: [150, 150, 146] };
            const ac = (x, y, z, m = 3) => {
                for (let i = 0; i < m; i++) {
                    box(x + (i - (m - 1) / 2) * 7, y, 4.4, 3.6, 2, [176, 182, 188], [140, 146, 152], { k: 1, base: z });
                }
            };
            // roads and paths first
            road([[-440, -170], [-300, -170], [120, -170], [175, -140], [440, -128]], 9, AS, { ...kerb, dash: 1 });
            road([[-250, -170], [-250, 372]], 8, AS, { ...kerb, dash: 1 });
            road([[-440, 372], [440, 372]], 9, AS, { ...kerb, dash: 1 });
            road([[-446, 250], [-250, 250]], 7, AS, kerb);
            road([[-446, -170], [-446, 372]], 7, AS, kerb);
            road([[195, -138], [195, 372]], 7, AS, kerb);
            const path = (P, w = 6) => road(P, w, PV);
            path([[-330, 20], [-250, 20], [-150, 20], [195, 20]], 9);
            path([[-30, -170], [-30, 100]], 7);
            path([[gx, 20], [gx, 128]], 8);
            path([[-215, -205], [70, -205]], 8);
            path([[-150, 20], [-150, 100], [-110, 120]]);
            path([[195, 104], [410, 104]], 6);
            path([[195, 236], [450, 236]], 6);
            path([[150, 190], [195, 190]], 6);
            path([[-30, -205], [-30, -270]], 6);
            path([[85, -170], [85, -205]], 6);
            path([[195, -112], [450, -112]], 5);
            path([[-250, 300], [-20, 300]], 5);
            // the Boulevard: brick, lamps, the eastern water
            road([[132, -372], [139, -212], [180, -154], [262, -138], [396, -136], [440, -116], [457, -66], [457, 318], [436, 372]], 9, BR, { brick: 1 });
            // the Park: a round lawn, benches facing the fountain
            disc(-30, -326, 60, 58, PV);
            disc(-30, -326, 54, 52, LAWN);
            path([[-84, -326], [24, -326]], 4);
            path([[-30, -384], [-30, -268]], 4);
            disc(-30, -326, 16, 15, PV);
            for (let i = 0; i < 24; i++) {
                const t = i / 24 * 6.283;
                if (i % 6 === 0) continue;
                box(-30 + Math.cos(t) * 25, -326 + Math.sin(t) * 24, 4, 2, 0.9, [150, 108, 72], [110, 78, 50], { k: 1, bare: 1 });
            }
            box(-30, -326, 18, 17, 1, [210, 206, 198], [160, 158, 152], { k: 1, kind: 'dome', rise: 0.1 });
            disc(-30, -326, 7.4, 7, [110, 200, 224], 0.4, 1.1);
            box(-30, -326, 2, 2, 5, [214, 244, 252], [190, 230, 244], { k: 1, kind: 'cone', rise: 3 });
            for (let i = 0; i < 20; i++) {
                const t = i / 20 * 6.283 + 0.16;
                if (i % 5 === 0) continue;
                tree(-30 + Math.cos(t) * 44, -326 + Math.sin(t) * 42, 6.4, PINK[i % 3]);
            }
            // four dormitory towers, fifteen floors; tower 1 is the one by the park
            for (const [i, x] of [[4, -222], [3, -150], [2, -78], [1, -6]]) {
                pave(x, -222, 58, 40, [170, 168, 162]);
                box(x, -232, 50, 17, 49, CC, [204, 204, 200], { k: 4 });
                box(x - 12, -232, 12, 9, 4, BL, [150, 156, 164], { k: 1, base: 50 });
                ac(x + 10, -232, 50);
                box(x, -219, 20, 8, 3.4, WH, [255, 224, 160], { k: 1 });
                for (const q of [-24, 24]) tree(x + q, -210, 4.2, T[(i + 2) % 4]);
                for (let k = 0; k < 3; k++) {
                    box(x + 14 + k * 2.6, -221, 2, 1.6, 2, [[80, 150, 230], [230, 90, 80], [240, 240, 244]][k], [220, 240, 255], { k: 1, bare: 1 });
                }
            }
            // the plant north of the towers: tanks, water tower, transformers
            paint(
                -205, -335, 118, 74, (u, v) => Math.max(Math.abs(u) / 59, Math.abs(v) / 37) > 0.97 ? [120, 126, 134] : [150 + a.N.n(u, v) * 6, 150, 146]
            );
            for (const x of [-242, -216]) {
                box(x, -352, 22, 21, 9, [198, 206, 212], [168, 178, 188], { k: 1, kind: 'dome', rise: 1.6 });
            }
            box(-186, -352, 12, 11, 22, [176, 196, 214], [130, 140, 152], { k: 1, kind: 'dome', rise: 5 });
            box(-228, -318, 46, 16, 6, CC, [170, 174, 178], { k: 1 });
            ac(-228, -318, 6, 4);
            box(-176, -318, 34, 18, 8, [168, 176, 184], [140, 146, 154], { k: 1 });
            for (let i = 0; i < 6; i++) {
                box(-168 + (i % 3) * 9, -352 + Math.floor(i / 3) * 12, 5, 5, 5, [120, 134, 150], [92, 104, 120], { k: 1, bare: 1 });
            }
            // the Special Building: three floors, on its own, a glass stair on the side to the court
            pave(86, -236, 60, 46, [176, 174, 166]);
            box(86, -246, 46, 20, 11.4, [190, 198, 206], [212, 214, 214], { k: 2 });
            box(102, -234, 9, 6, 13, [170, 214, 228], [150, 206, 224], { k: 5 });
            ac(78, -247, 11.4, 2);
            for (const [x, y] of [[62, -224], [70, -218], [112, -222], [118, -248], [58, -250]]) tree(x, y, 5, T[1]);
            mall(a);
            library(a);
            school(a);
            sport(a);
            corner(a);
            gate(a);
            // lamps on the Boulevard and trees everywhere there is room
            for (let i = 0; i < 26; i++) {
                const y = -56 + i * 14;
                box(451.6, y, 0.9, 0.9, 6, [250, 236, 190], [70, 74, 84], { k: 1, bare: 1 });
            }
            row(-436, -160, 110, -160, 15, 4.6, T);
            row(-240, -150, -240, 6, 15, 4.6, T);
            row(-240, 34, -240, 360, 15, 4.6, T);
            row(205, -100, 205, 8, 14, 4.4, T);
            row(-434, 361, 20, 361, 14, 4.6, T);
            row(80, 361, 430, 361, 14, 4.6, T);
            row(-436, -390, 100, -394, 13, 5, CON, true);
            row(-459, -300, -459, 360, 13, 4.6, T);
            row(443, -40, 443, 90, 13, 4, T);
            row(-14, -160, -14, -30, 14, 4.6, KEY);
            row(-46, -160, -46, -30, 14, 4.6, KEY);
            row(-140, 9, 190, 9, 15, 4.4, T);
            wood(-350, -290, 200, 220, 11, (x, y) => dist(x, y) > 12 ? 0.62 : 0, 6, [...T, ...CON], 0.35);
            wood(60, -330, 130, 110, 11, (x, y) => dist(x, y) > 16 ? 0.5 : 0, 5.4, T, 0.1);
            wood(-140, -80, 200, 150, 14, 0.42, 5.6, T);
            wood(90, -70, 200, 160, 14, 0.4, 5.6, T);
            wood(-140, 330, 200, 50, 12, 0.4, 5, T);
            wood(-60, 60, 180, 60, 13, 0.42, 5, T);
            wood(-170, 268, 150, 50, 13, 0.5, 5, T);
            wood(176, 180, 30, 180, 12, 0.5, 4.6, T);
            wood(90, 64, 170, 60, 13, 0.42, 5, [...T, ...PINK]);
            wood(-90, 190, 40, 90, 12, 0.45, 5, T);
            wood(-206, 150, 30, 110, 12, 0.5, 5, T);
            wood(300, 386, 260, 12, 11, 0.5, 4, CON, 1);
            wood(-200, 386, 380, 12, 11, 0.5, 4, CON, 1);
            wood(150, 320, 90, 80, 13, 0.4, 5, T);
            wood(330, 200, 260, 330, 13, 0.16, 4.6, T);
            wood(320, -40, 260, 180, 13, 0.18, 4.6, T);
            wood(-350, 300, 200, 130, 13, 0.18, 4.6, T);
            wood(-350, 60, 200, 460, 12, 0.12, 4.6, T);
        };
        // Keyaki Mall: one wide avenue north to south, two rows of blocks, a plaza in the middle, the tallest block at the north end
        function mall({ pave, disc, road, box, tree, row, h2: r }) {
            const X = -340;
            const SH = [[214, 96, 80], [92, 146, 196], [232, 180, 92], [104, 164, 124], [176, 116, 176], [240, 236, 226]];
            const R1 = [212, 216, 218], W1 = [224, 222, 214];
            pave(X, 20, 190, 356, [196, 190, 178]);
            pave(X, 20, 28, 356, [214, 206, 188]);
            disc(X, 24, 46, 40, [220, 210, 188]);
            disc(X, 24, 36, 31, [204, 192, 168]);
            // the service lane behind the west side
            road([[-428, -150], [-428, 190]], 6, [120, 122, 126]);
            for (let i = 0; i < 7; i++) {
                if (r(i, 3) > 0.3) {
                    box(-428, -120 + i * 44, 5, 11, 3, [[236, 238, 240], [90, 140, 190], [220, 170, 90]][i % 3], [190, 196, 200], { k: 1, bare: 1 });
                }
            }
            // the northern block over the head of the avenue: the supermarket below, the furniture shop above
            box(X, -140, 168, 40, 20, [96, 132, 172], [226, 224, 216], { k: 6 });
            box(X, -140, 70, 22, 4, [236, 196, 76], [228, 188, 70], { k: 1, base: 20 });
            for (const u of [-64, 64]) {
                for (let k = 0; k < 3; k++) box(X + u, -150 + k * 9, 24, 6, 0.7, SOLAR, SOLAR, { k: 1, base: 21, bare: 1 });
            }
            const blk = (x, y, h, z, i, side) => {
                box(x, y, 52, h, z, i % 2 ? R1 : [198, 206, 210], i % 3 ? W1 : [208, 196, 184], { k: 6 });
                box(x + side * 30, y, 8, h, 4.2, [188, 170, 146], [170, 150, 126], { k: 1, bare: 1 });
                const n = Math.floor(h / 11);
                for (let k = 0; k < n; k++) {
                    const yy = y - h / 2 + 6 + k * (h - 12) / Math.max(1, n - 1);
                    box(x + side * 27.5, yy, 6, 8.4, 5.2, SH[(k + i * 2) % 6], SH[(k + i * 2) % 6], { k: 1, bare: 1 });
                }
                if (r(i, 9) > 0.35) {
                    box(x - side * 6, y, 18, h * 0.5, 0.8, [92, 142, 82], [80, 120, 70], { k: 1, base: z + 0.4, bare: 1 });
                }
                for (let k = 0; k < 3; k++) {
                    box(x - side * 18, y - h * 0.3 + k * h * 0.3, 5, 4, 2, [170, 176, 182], [136, 142, 150], { k: 1, base: z });
                }
            };
            let i = 0;
            for (const [y, h, zw, ze] of [[-89, 48, 14, 11], [-36, 46, 11, 14], [84, 46, 11, 8], [135, 44, 8, 11]]) {
                blk(X - 58, y, h, zw, i++, 1);
                blk(X + 58, y, h, ze, i++, -1);
            }
            // round the plaza the blocks step back
            blk(X - 72, 24, 62, 14, 8, 1);
            blk(X + 72, 24, 62, 11, 9, -1);
            for (const y of [-62, 110]) box(X, y, 64, 6, 1.4, [196, 226, 236], [140, 196, 214], { k: 5, base: 7 });
            box(X, 184, 130, 30, 15, [120, 92, 132], [196, 186, 200], { k: 1 });
            box(X, 184, 46, 12, 5, [240, 206, 110], [236, 196, 96], { k: 1, base: 15 });
            // the cinema closes the avenue
            tree(X, 22, 12, [98, 150, 66]);
            for (let k = 0; k < 10; k++) {
                const t = k / 10 * 6.283;
                box(X + Math.cos(t) * 24, 24 + Math.sin(t) * 21, 4.4, 4.4, 2.6, SH[k % 6], SH[k % 6], { k: 1, kind: 'cone', rise: 1.4 });
            }
            box(X + 34, 48, 5, 5, 3.4, [70, 120, 190], [200, 230, 244], { k: 5 });
            for (const s of [-9, 9]) {
                row(X + s, -112, X + s, -24, 14, 4.6, KEY);
                row(X + s, 72, X + s, 162, 14, 4.6, KEY);
            }
        }
        // the Library: half a circle of pale wood, galleries stepping down to a round reading floor under glass
        function library({ cells, st, sd, pave, disc, tree, box, road }) {
            const x0 = -172, y0 = 66, R = 40;
            disc(x0, y0, 54, 48, PV);
            for (let i = 0; i < 9; i++) {
                const t = 3.3 + i / 8 * 2.8;
                tree(x0 + Math.cos(t) * 52, y0 - 4 + Math.sin(t) * 46, 5, KEY[i % 3]);
            }
            for (let k = 0; k < 4; k++) {
                const rr = R - k * 8;
                cells2(
                    x0, y0 - 22, rr, 11 - k * 0.4 + k * 1.7, k === 3 ? [176, 220, 232] : k % 2 ? [206, 178, 134] : [222, 196, 154], [214, 188, 146],
                    k === 3 ? 5 : 2
                );
            }
            function cells2(x, y, r, z, top, side, k) { box(x, y + r / 2, r * 2, r, z, top, side, { k, kind: 'half' }); }
        }
        // the school: three long blocks side by side, joined by a hall and glass bridges, courts with trees between them
        function school({ pave, box, tree, row, wood, disc, road }) {
            const S1 = [206, 214, 220], F = [222, 226, 228];
            const ac = (x, y, z) => {
                for (let i = 0; i < 3; i++) box(x, y + i * 7, 5, 4, 2, [176, 182, 188], [140, 146, 152], { k: 1, base: z });
            };
            pave(gx, 190, 214, 150, [190, 188, 180]);
            for (const x of [gx - 38, gx + 38]) {
                pave(x, 176, 38, 88, [112, 156, 88]);
                pave(x, 176, 5, 88, PV);
                for (let k = 0; k < 6; k++) tree(x + (k % 2 ? 11 : -11), 140 + k * 14, 6, [...T, ...PINK][(k * 3) % 7]);
            }
            for (const [i, x] of [[0, gx - 76], [1, gx], [2, gx + 76]]) {
                box(x, 182, 34, 112, 15.6, S1, F, { k: 2 });
                box(x, i === 1 ? 170 : 200, 20, 46, 0.7, [96, 148, 84], [80, 120, 70], { k: 1, base: 16, bare: 1 });
                box(x + 8, i === 1 ? 172 : 202, 5, 5, 2.4, T[1], T[0], { k: 1, base: 16, kind: 'dome', rise: 2 });
                box(x - 6, i === 1 ? 160 : 214, 5, 5, 2.4, T[0], T[0], { k: 1, base: 16, kind: 'dome', rise: 2 });
                if (i !== 2) {
                    for (let k = 0; k < (i ? 3 : 4); k++) box(x, (i ? 208 : 138) + k * 8, 24, 5, 0.8, SOLAR, SOLAR, { k: 1, base: 16, bare: 1 });
                } else {
                    box(x, 142, 22, 14, 4, [170, 178, 186], [150, 156, 164], { k: 1, base: 15.6 });
                    box(x - 5, 142, 6, 6, 4, [190, 206, 218], [150, 166, 180], { k: 1, base: 19.6, kind: 'dome', rise: 1 });
                    box(x + 5, 142, 6, 6, 4, [190, 206, 218], [150, 166, 180], { k: 1, base: 19.6, kind: 'dome', rise: 1 });
                }
            }
            for (const x of [gx - 38, gx + 38]) {
                box(x, 131, 44, 11, 15.6, S1, F, { k: 2 });
                box(x, 172, 44, 4, 1, [196, 230, 240], [150, 206, 224], { k: 5, base: 6.4 });
                box(x, 206, 44, 4, 1, [196, 230, 240], [150, 206, 224], { k: 5, base: 6.4 });
            }
            box(gx, 243, 92, 15, 8, [198, 208, 216], [214, 220, 224], { k: 5 });
            box(gx, 253, 34, 9, 4.6, WH, [230, 232, 234], { k: 1 });
            // the auditorium by the entrance, joined by a passage
            pave(-58, 290, 76, 62, [188, 186, 178]);
            box(-52, 252, 26, 5, 4, [196, 224, 232], [150, 200, 216], { k: 5 });
            box(-58, 288, 62, 46, 11, [150, 190, 176], [208, 212, 212], { k: 2, kind: 'dome', rise: 8 });
            box(-58, 314, 26, 8, 5, WH, [190, 220, 230], { k: 5 });
            // the Special Annex: one low science block and its thirty metres of corridor
            box(-6, 86, 44, 20, 7.6, [184, 196, 190], [212, 212, 204], { k: 2 });
            box(-26, 108, 5, 26, 4, [200, 210, 214], [176, 186, 192], { k: 1 });
            // the square before the doors and the way to the gate
            pave(gx, 282, 96, 52, [206, 200, 186]);
            pave(gx, 340, 24, 66, [206, 200, 186]);
            disc(gx, 284, 11, 10, [120, 166, 92]);
            tree(gx, 283, 7, PINK[1]);
            row(gx - 18, 306, gx - 18, 358, 13, 5.4, PINK);
            row(gx + 18, 306, gx + 18, 358, 13, 5.4, PINK);
            row(gx + 60, 262, gx + 108, 262, 12, 5, T);
        }
        // the sports side: gymnasium in the middle of the island, tracks, diamond, courts, clubs, both pools
        function sport({ pave, paint, disc, box, tree, row, h2: r, N }) {
            pave(-150, 178, 80, 92, [186, 184, 176]);
            box(-150, 172, 58, 70, 12, [226, 232, 236], [206, 210, 212], { k: 1, kind: 'barrel', axis: 'y', rise: 7 });
            box(-150, 210, 50, 8, 6, CC, [150, 196, 212], { k: 5 });
            row(-188, 142, -188, 212, 12, 4.4, T);
            const track = (x, y, w, h, inf) => paint(x, y, w, h, (u, v) => {
                const R = h / 2, dx = Math.max(0, Math.abs(u) - (w / 2 - R)), d = Math.hypot(dx, v), e = R - d;
                if (e < 0) return null;
                const g = N.n(u, v) * 5;
                if (e < 11) {
                    if (e % 1.9 < 0.42) return [236, 214, 206];
                    return [190 + g, 92 + g, 74 + g];
                }
                const s = Math.floor((u + 300) / 11) % 2;
                let c = [84 + s * 12 + g, 144 + s * 12 + g, 74 + s * 8 + g];
                if (inf) {
                    const iw = w / 2 - R * 0.86, ih = R - 17;
                    if (Math.abs(u) < iw + 0.6 && Math.abs(v) < ih + 0.6 && (Math.abs(Math.abs(u) - iw) < 0.6 || Math.abs(Math.abs(v) - ih) < 0.6)
                        || Math.abs(u) < 0.5 && Math.abs(v) < ih || Math.abs(Math.hypot(u, v) - 9) < 0.5
                        || Math.abs(u) > iw - 15 && Math.abs(u) < iw && Math.abs(Math.abs(v) - 16) < 0.5
                        || Math.abs(Math.abs(u) - iw + 15) < 0.5 && Math.abs(v) < 16) c = [236, 240, 232];
                }
                return c;
            });
            track(318, 42, 212, 106, 1);
            track(303, 170, 184, 92, 1);
            for (const [x, y, w] of [[318, -18, 120]]) {
                for (let k = 0; k < 4; k++) {
                    box(x, y - k * 2.6, w, 2.6, 1.4 + k * 1.3, k % 2 ? [120, 150, 184] : [226, 228, 230], [180, 184, 190], { k: 1, bare: 1 });
                }
            }
            // the diamond
            paint(250, 300, 118, 104, (u, v) => {
                const x = u, y = v - 42, d = Math.hypot(x, y), t = Math.atan2(-y, x), g = N.n(u, v) * 6;
                if (y > 5 || t < 0.72 || t > 2.42) return null;
                if (d > 96) return null;
                if (d > 91) return [120, 128, 120];
                const a = (x - y) / 1.414, b = (-x - y) / 1.414;
                if (d < 5) return [206, 172, 128];
                if (a > 0 && b > 0 && a < 27.5 && b < 27.5) {
                    if (a < 1 || b < 1) return [240, 238, 230];
                    if (Math.hypot(a - 14, b - 14) < 3) return [206, 172, 128];
                    for (const [p, q] of [[27, 0], [27, 27], [0, 27]]) {
                        if (Math.hypot(a - p, b - q) < 1.6) return [250, 250, 250];
                    }
                    if (a > 23 || b > 23 || a < 4 || b < 4) return [198 + g, 158 + g, 112 + g];
                    return [96 + g, 154 + g, 82 + g];
                }
                if (d < 48) return [198 + g, 158 + g, 112 + g];
                if (Math.abs(a) < 0.6 || Math.abs(b) < 0.6) return [240, 238, 230];
                const s = Math.floor(d / 9) % 2;
                return [82 + s * 12 + g, 142 + s * 12 + g, 72 + s * 8 + g];
            });
            // six hard courts with the clubhouse, along the eastern edge
            for (let i = 0; i < 6; i++) {
                paint(424, 98 + i * 22.4, 39, 20, (u, v) => {
                    if (Math.abs(Math.abs(u) - 11.9) < 0.5 && Math.abs(v) < 5.6 || Math.abs(Math.abs(v) - 5.5) < 0.5 && Math.abs(u) < 12
                        || Math.abs(Math.abs(u) - 6.4) < 0.4 && Math.abs(v) < 4.1 || Math.abs(v) < 0.4 && Math.abs(u) < 6.4) return [240, 244, 246];
                    if (Math.abs(u) < 0.5 && Math.abs(v) < 6.5) return [250, 250, 250];
                    if (Math.abs(u) < 12 && Math.abs(v) < 5.6) return i % 3 === 2 ? [176, 106, 78] : [60, 116, 164];
                    if (Math.abs(u) > 19 || Math.abs(v) > 9.6) return [52, 92, 70];
                    return i % 3 === 2 ? [146, 86, 66] : [72, 134, 96];
                });
            }
            box(424, 77, 24, 9, 4, [196, 120, 90], [226, 220, 206], { k: 2, kind: 'gable', rise: 2.6 });
            // the club building, and the archery range at the quiet southern end
            box(357, 262, 92, 17, 7, [178, 170, 156], [208, 198, 182], { k: 2 });
            for (let k = 0; k < 6; k++) box(325 + k * 13, 262, 6, 4, 1.6, [160, 166, 172], [130, 136, 144], { k: 1, base: 7 });
            pave(372, 322, 104, 46, [120, 160, 92]);
            pave(372, 322, 54, 34, [226, 212, 176]);
            pave(372, 322, 44, 34, [112, 162, 88]);
            box(334, 322, 16, 40, 5, [98, 84, 76], [178, 140, 100], { k: 1, kind: 'gable', axis: 'y', rise: 4 });
            box(410, 322, 9, 36, 3, [98, 84, 76], [210, 196, 160], { k: 1, kind: 'gable', axis: 'y', rise: 2.4 });
            for (let k = 0; k < 5; k++) box(404.6, 308 + k * 7, 1.6, 2.6, 2, [250, 250, 250], [250, 250, 250], { k: 1, bare: 1 });
            // the pools: the glass hall, and the open one with palms and sand by the water
            pave(268, -76, 84, 56, [190, 188, 180]);
            box(268, -82, 70, 38, 10, [190, 224, 234], [150, 206, 224], { k: 5, kind: 'barrel', axis: 'x', rise: 5 });
            box(268, -58, 40, 9, 5, CC, [206, 210, 212], { k: 2 });
            pave(388, -80, 118, 62, [226, 208, 164]);
            paint(388, -80, 118, 62, (u, v) => {
                const w = N.n(u * 0.2, v * 0.2) * 0.08;
                const d = Math.min(Math.hypot((u + 22) / 30, (v + 2) / 20), Math.hypot((u - 6) / 22, (v - 6) / 15), Math.hypot((u + 8) / 26, (v + 8) / 13)) + w;
                if (d < 0.9) return [84 + N.n(u, v) * 14, 202, 226, 0.4];
                if (d < 1.02) return [246, 246, 240];
                if (Math.abs(u - 42) < 13 && Math.abs(v - 6) < 8) {
                    if (Math.abs(Math.abs(u - 42) - 12) < 0.6 || Math.abs(Math.abs(v - 6) - 7) < 0.6) return [80, 120, 190];
                    if (Math.abs(u - 42) < 0.6) return [250, 250, 250];
                    return [242, 224, 176];
                }
                return null;
            });
            for (const [x, y] of [[338, -104], [352, -108], [372, -106], [396, -104], [418, -102], [436, -96], [440, -64], [410, -54], [372, -53], [340, -56], [334, -78]]) {
                box(x, y, 1.4, 1.4, 6, [130, 100, 70], [130, 100, 70], { k: 1, bare: 1 });
                tree(x, y, 4.6, [92, 160, 78], true);
            }
            for (let k = 0; k < 9; k++) {
                box(
                    350 + k * 7, -55, 4, 4, 2.4, [[240, 120, 100], [250, 250, 250], [90, 170, 210]][k % 3], [240, 240, 240],
                    { k: 1, kind: 'cone', rise: 1.6 }
                );
            }
        }
        // the south-western corner: two blocks of staff flats, and the depot where the lorries unload
        function corner({ pave, box, tree, row, road, h2: r }) {
            for (const x of [-404, -346]) {
                pave(x, 284, 50, 34, [176, 174, 166]);
                box(x, 280, 42, 15, 21, [206, 200, 190], [218, 208, 192], { k: 4 });
                box(x + 9, 280, 9, 7, 3, BL, [150, 156, 164], { k: 1, base: 21 });
            }
            row(-430, 303, -320, 303, 11, 4, T);
            pave(-364, 338, 158, 46, [140, 142, 146]);
            box(-392, 334, 74, 26, 9, [120, 142, 166], [196, 200, 204], { k: 1 });
            for (let k = 0; k < 5; k++) box(-420 + k * 14, 347.5, 9, 1.2, 5, [80, 90, 104], [90, 100, 112], { k: 1, bare: 1 });
            for (let k = 0; k < 3; k++) {
                box(-416 + k * 22, 354, 6, 12, 3.6, [[240, 240, 242], [96, 150, 200], [226, 172, 86]][k], [200, 204, 208], { k: 1, bare: 1 });
            }
            for (let i = 0; i < 4; i++) {
                for (let j = 0; j < 3; j++) {
                    const n = 1 + Math.floor(r(i, j, 5) * 3);
                    for (let k = 0; k < n; k++) {
                        const c = [[190, 80, 66], [70, 120, 170], [84, 146, 104], [214, 160, 74]][Math.floor(r(i, j, k + 8) * 4)];
                        box(-338 + i * 14, 324 + j * 10, 12, 5, 2.8, c, [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8], { k: 1, base: k * 2.8, bare: 1 });
                    }
                }
            }
        }
        // outside the wall: the gate, the steps, the stop by the road and the causeway to Tokyo
        function gate({ pave, box, tree, row, road, paint }) {
            road([[gx, 452], [gx, 1100]], 30, [104, 110, 120], { z: 3, side: [150, 156, 164] });
            for (const s of [-15.6, 15.6]) {
                for (let y = 446; y < 900; y += 9) box(gx + s, y, 1.4, 8.6, 4.6, [200, 206, 212], [160, 166, 174], { k: 1, bare: 1 });
            }
            for (let y = 460; y < 900; y += 12) {
                for (const s of [-7.5, 7.5]) box(gx + s, y, 0.7, 6, 3.1, [230, 228, 214], [230, 228, 214], { k: 1, bare: 1 });
            }
            for (let y = 470; y < 900; y += 38) box(gx, y, 1.6, 1.6, 12, [250, 236, 190], [150, 156, 164], { k: 1, bare: 1 });
            road([[gx - 88, 432], [gx + 88, 432]], 14, AS, { dash: 1 });
            road([[gx, 432], [gx, 456]], 30, AS);
            pave(gx, 414, 24, 20, [206, 176, 160]);
            for (let k = 0; k < 5; k++) {
                box(gx, 404 + k * 3, 24, 3, 2 - k * 0.4, k % 2 ? [214, 212, 206] : [196, 194, 188], [170, 168, 162], { k: 1, bare: 1 });
            }
            for (const s of [-15, 15]) { box(gx + s, 399, 6, 6, 7, [232, 234, 236], [214, 216, 218], { k: 1 }); }
            box(gx + 28, 392, 14, 8, 4, [90, 100, 116], [190, 220, 232], { k: 5 });
            box(gx, 399, 25, 1.4, 3.2, [70, 78, 92], [70, 78, 92], { k: 1, bare: 1 });
            row(gx - 84, 408, gx - 26, 408, 8, 5, CON, true);
            row(gx + 26, 408, gx + 84, 408, 8, 5, CON, true);
            box(gx + 46, 421, 18, 5, 3.4, [120, 170, 190], [90, 100, 110], { k: 1, kind: 'barrel', rise: 1 });
            box(gx + 60, 421, 2, 2, 4, [250, 240, 200], [90, 100, 110], { k: 1, bare: 1 });
            box(gx + 64, 430.5, 14, 5, 4, [240, 244, 246], [90, 150, 200], { k: 5 });
        }
        return { ground, build, inside, dist };
    };
