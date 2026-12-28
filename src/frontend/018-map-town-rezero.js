
    // ── the cities of Re:Zero ──
    // Rings, walls, water and neighbours are the books'; streets, sizes and most directions, which they leave open, are ours.
    /** What stands in them. book: the name of the place; of: the place it lies in; C: what townRelief paints; names as in townLayout. */
    const TOWNS_REZERO = () => {
        const at = (d, r) => pol(d, r).map(Math.round);
        const paint = (o, c) => {
            o.s = 1;
            o.sr = c[0];
            o.sg = c[1];
            o.sb = c[2];
        };
        const roofs = (r, w) => ({ r: [r], w });
        const up = (r, R) => (r < R ? 1 : 0);
        const step = (r, R, s) => 1 - sm(R - s, R + s, r);
        const COB = [198, 188, 168];
        const stone = (o, c = [192, 184, 170]) => paint(o, c);
        // Royal Capital of Lugunica: round tiers up to the castle, a wall between nobles and commoners, canals, the slums on the lowest rim
        const RZ = (r, s = 0.02) => 9 * step(r, 404, s) + 11 * step(r, 280, s) + 11 * step(r, 188, s) + 13 * step(r, 100, s);
        const CAN = [38, 142, 218, 322];
        const canal = (x, y) => {
            const r = Math.hypot(x, y);
            if (Math.abs(r - 291) < 5 || Math.abs(r - 414) < 5) return 1;
            if (r > 291 && r < 486) {
                for (const d of CAN) {
                    const [p, q] = pol(d, 1);
                    if (x * p + y * q > 0 && Math.abs(x * q - y * p) < 4.6) return 1;
                }
            }
            return 0;
        };
        const RIVER = [pol(38, 484), [470, 380], [560, 470], [700, 560]];
        const capital = {
            seed: 5, over: 190,
            ground: (x, y, o, N) => {
                const r = Math.hypot(x, y);
                if (r > 484) {
                    if (lineDist(x, y, RIVER) < 9 + N.n(x * 0.02, y * 0.02) * 5) {
                        paintIn.water(o, x, y, N, 0.5);
                        o.z = -2;
                        return;
                    }
                    paintIn.fields(o, x, y, N, [104, 140, 76]);
                    o.z = N.fbm(x * 0.004, y * 0.004, 2) * 6;
                    return;
                }
                o.z = RZ(r);
                stone(o);
                if (canal(x, y)) {
                    paintIn.water(o, x, y, N, 0.25);
                    o.z -= 2.4;
                    return;
                }
                paintIn.pave(o, x, y, N, r > 404 ? [150, 136, 116] : r > 280 ? COB : [210, 204, 190]);
                for (const R of [404, 280, 188, 100]) {
                    if (Math.abs(r - R) < 2.4) {
                        o.r = 196;
                        o.g = 188;
                        o.b = 174;
                        o.u = 1;
                    }
                }
            },
            build: (k) => {
                const { a, wall, gate, street, rings, manor, church, castle, market, arena, yard, quad, tower, graves, hall, park, shacks, woods } = k;
                const hz = (x, y) => RZ(Math.hypot(x, y), 13) + 0.4;
                wall(ring(478, 90), 7, 13, undefined, undefined, { every: 100, r: 7, up: 7, roof: [150, 84, 66] });
                wall(ring(272, 60), 5, 27, [226, 222, 212], [188, 182, 170], { every: 95, r: 5.4, up: 6, roof: [74, 104, 150] });
                wall(ring(181, 48), 4, 37, [232, 230, 222], [196, 192, 182], { every: 95, r: 4.6, up: 5, roof: [74, 104, 150] });
                for (const [d, w] of [[90, 16], [0, 12], [180, 12], [270, 12]]) street([pol(d, 700), pol(d, 97)], w, [214, 204, 184], hz);
                for (const d of CAN) street([pol(d + 26, 470), pol(d + 26, 200)], 7, [206, 196, 176], hz);
                street(ring(236, 60), 7, [220, 214, 200], hz);
                street(ring(348, 72), 9, [206, 196, 176], hz);
                street(ring(146, 48), 6, [222, 216, 204], hz);
                for (const [d, w] of [[90, 16], [0, 12], [180, 12], [270, 12]]) {
                    gate(...pol(d, 478), d, w, 24, [150, 84, 66]);
                    gate(...pol(d, 272), d, w, 18, [74, 104, 150], [232, 228, 220]);
                }
                castle(0, 0, 78, { tall: 1.05 });
                church(...pol(166, 146), 38, [246, 244, 238], [96, 130, 184], { twin: 1, dome: [236, 200, 110] });
                graves(...pol(198, 143), 46, 40);
                {
                    const [x, y] = pol(228, 134);
                    tower(x, y, 13, 44, [150, 152, 162], [70, 74, 90], 20);
                    a.disc(x, y, 20, 18, [176, 172, 164]);
                    for (const g of [30, 150, 270]) {
                        tower(x + Math.cos(rad(g)) * 17, y + Math.sin(rad(g)) * 15, 4.6, 18, [150, 152, 162], [70, 74, 90]);
                    }
                }
                quad(...pol(262, 145), 27, { r: [[112, 92, 150]], w: [240, 236, 240] }, { dome: [146, 116, 196] });
                quad(...pol(298, 146), 28, { r: [[236, 238, 240]], w: [250, 250, 248] }, { dome: [120, 196, 176] });
                quad(...pol(332, 147), 27, MAP_ROOFS.slate);
                {
                    const [x, y] = pol(8, 143);
                    yard(x, y - 8, 54, 44, { r: [[88, 104, 140]], w: [214, 210, 202] });
                    arena(x + 6, y + 32, 21, 18, 9);
                }
                manor(...pol(58, 144), 25, { r: [[190, 160, 84]], w: [246, 242, 232] });
                park(...pol(122, 144), 24, 20);
                k.avenue(ring(146, 48), 8, 13, 3.4);
                k.avenue([pol(90, 172), pol(90, 104)], 12, 12, 3.4);
                const N7 = [[66, 0], [112, 1], [140, 2], [30, 3], [172, 4], [338, 5], [206, 6]];
                for (const [d, i] of N7) {
                    manor(
                        ...pol(d, 230), 26,
                        {
                            r: [[[186, 60, 56]], [[214, 98, 60]], [[64, 120, 96]], [[92, 104, 164]], [[120, 112, 104]], [[150, 118, 70]], [[210, 214, 222]]][i],
                            w: MAP_ROOFS.slate.w
                        },
                        { ruin: i === 1 }
                    );
                }
                park(...pol(262, 228), 22, 18);
                park(...pol(300, 230), 26, 20);
                rings({ r0: 193, r1: 268, hw: 15, hd: 12, gap: 9, cut: 4, lane: 10, pal: MAP_ROOFS.slate, h: 10, dens: 0.8, hip: 0.6 });
                market(...pol(70, 350), 36);
                hall(...pol(104, 336), 17, MAP_ROOFS.brown);
                {
                    const [x, y] = pol(122, 352);
                    for (const [p, q] of [[-15, -8], [13, -10], [-6, 14], [17, 12]]) {
                        k.shed(x + p, y + q, 22, 14, 9, { r: [[112, 116, 126], [98, 102, 114]], w: [170, 150, 128] });
                        a.glow(x + p + 6, y + q + 8, 9, '255,150,70', 0.6, 13);
                    }
                }
                church(...pol(200, 350), 24, [236, 228, 212], [170, 96, 70]);
                rings({ r0: 298, r1: 402, pal: MAP_ROOFS.clay, h: 9, from: 44, to: 136, dens: 0.98 });
                rings({ r0: 298, r1: 402, hw: 11.5, hd: 10, gap: 6, cut: 9, lane: 6, pal: MAP_ROOFS.clay, h: 9, from: 136, to: 44 });
                shacks({
                    test: (x, y) => {
                        const r = Math.hypot(x, y);
                        return r > 421 && r < 470;
                    },
                    step: 10.5, dens: 0.86
                });
                woods((x, y) => Math.hypot(x, y) > 506 && a.N.fbm(x * 0.006 + 3, y * 0.006, 2) > 0.56, 13, 0.7);
            }
        };
        const cn = (n, d, dy = 20, r = 232) => [n, ...at(d, r), 20, dy];
        // Priestella: a bowl in a lake, water for streets, City Hall at the bottom, a floodgate tower at each compass point, the bridge in the east
        const LV = [66, 143, 218, 293, 364];
        const PZ = (r) => 4 + LV.reduce((s, R, i) => s + (1 - step(r, R + 5, 0.02)) * 7.4, 0);
        const PC = (x, y) => {
            const r = Math.hypot(x, y);
            if (r > 430) return 0;
            for (const R of LV) {
                if (Math.abs(r - R) < 5) return 1;
            }
            if (r > 66) {
                const g = (angd(x, y) + 22.5) % 45;
                if (Math.min(g, 45 - g) * r * Math.PI / 180 < 4.6) return 1;
            }
            return 0;
        };
        const priest = {
            seed: 9, over: 170,
            ground: (x, y, o, N) => {
                const r = Math.hypot(x, y);
                if (r > 440) {
                    const land = Math.hypot(x / 1.06, y) + (N.fbm(x * 0.006, y * 0.006, 3) - 0.5) * 130 - (x > 380 ? (Math.abs(y) < 210 ? -(210 - Math.abs(y)) * 0.5 : 0) : 0);
                    if (land > 612) {
                        paintIn.grass(o, x, y, N, [98, 140, 78]);
                        o.z = Math.min(9, (land - 612) * 0.12);
                        if (land < 622) {
                            o.r = 214;
                            o.g = 202;
                            o.b = 162;
                            o.u = 1;
                        }
                        return;
                    }
                    paintIn.water(o, x, y, N, 0.45 + 0.4 * sm(600, 480, land));
                    const f = sm(452, 444, r) * 0.6 + sm(600, 612, land) * 0.5;
                    o.r = mix(o.r, 220, f);
                    o.g = mix(o.g, 238, f);
                    o.b = mix(o.b, 240, f);
                    o.z = 0;
                    return;
                }
                o.z = PZ(r);
                stone(o, [214, 210, 200]);
                if (PC(x, y)) {
                    paintIn.water(o, x, y, N, 0.12);
                    o.z -= 2.2;
                    return;
                }
                paintIn.pave(o, x, y, N, [222, 214, 198]);
            },
            build: (k) => {
                const { a, wall, street, rings, church, park, tower, boat, woods, B } = k;
                const hz = (x, y) => {
                    const r = Math.hypot(x, y);
                    return 4.4 + LV.reduce((s, R) => s + sm(R - 7, R + 17, r) * 7.4, 0);
                };
                const W = [240, 238, 232];
                wall(ring(438, 90), 13, 50, [226, 222, 212], [196, 190, 178], { every: 88, r: 9, up: 5 });
                a.road([[430, 0], [760, 0]], 22, [214, 206, 190], { z: 24, side: [186, 178, 164] });
                for (let i = 0; i < 7; i++) {
                    for (const s of [-1, 1]) a.box(462 + i * 24, s * 11, 5, 4, 30, [226, 220, 206], [190, 184, 170], { k: 1 });
                }
                a.road([[446, 0], [420, 0]], 18, [214, 206, 190], { z: 42, side: [186, 178, 164] });
                for (const s of [-1, 1]) a.box(440, s * 16, 20, 15, 68, [84, 136, 168], W, { k: 2, kind: 'cone', rise: 18 });
                for (let d = 0; d < 360; d += 45) street([pol(d, 428), pol(d, 58)], d % 90 ? 7 : 11, [232, 226, 212], hz);
                a.disc(0, 0, 58, 58, [232, 226, 212]);
                for (let i = 0; i < 12; i++) {
                    const [x, y] = pol(i * 30, 48);
                    B(x, y, 3, 3, 5, [96, 150, 180], [220, 214, 202], { k: 1, kind: 'cone', rise: 2 });
                }
                B(0, -4, 58, 34, 22, [84, 136, 168], W, { kind: 'hip', rise: 9 });
                for (const s of [-1, 1]) tower(s * 28, -4, 7, 34, W, [84, 136, 168]);
                B(0, -4, 21, 21, 78, [226, 222, 212], W, { k: 2 });
                tower(0, -4, 9, 84, W, [236, 196, 104], 24);
                for (const [p, q] of [[-9, 6], [9, 6]]) B(p, q, 7, 5, 8, [250, 214, 120], [240, 190, 90], { k: 1, base: 62, kind: 'dome', rise: 3 });
                a.glow(0, 0, 26, '255,226,150', 0.5, 74);
                for (const d of [0, 90, 180, 270]) {
                    const [x, y] = pol(d, 398), b = d === 0 ? pol(-7, 392) : [x, y];
                    a.disc(...b, 23, 21, [214, 208, 194]);
                    tower(...b, 15, 58, [226, 222, 212], [70, 118, 150], 24);
                    tower(...b, 9, 78, [236, 232, 224], [84, 136, 168], 18);
                    a.glow(b[0], b[1], 24, '120,220,255', 0.6, 56);
                }
                {
                    const [x, y] = pol(120, 100);
                    tower(x, y, 9, 56, W, [180, 96, 76], 22);
                    B(x, y + 9.4, 9, 1.4, 9, [250, 244, 226], [250, 244, 226], { k: 1, base: 40 });
                    a.disc(x, y, 15, 14, [226, 218, 202]);
                }
                {
                    const [x, y] = pol(200, 180);
                    church(x, y, 34, [246, 243, 236], [84, 136, 168], { twin: 1 });
                }
                park(...pol(157, 105), 22, 18);
                {
                    const [x, y] = pol(45, 182);
                    a.pave(x, y, 74, 52, [206, 200, 188], null);
                    B(x, y, 62, 38, 26, [92, 100, 122], [206, 200, 190], { kind: 'flat', bare: 0 });
                    for (const [p, q] of [[-31, -19], [31, -19], [-31, 19], [31, 19]]) tower(x + p, y + q, 7, 34, [206, 200, 190], [92, 100, 122]);
                    B(x, y, 26, 18, 38, [84, 136, 168], [214, 208, 198], { kind: 'hip', rise: 8 });
                }
                {
                    const [x, y] = pol(12, 180);
                    a.disc(x, y, 26, 24, [120, 156, 96]);
                    for (const [p, q, w, h] of [[0, -13, 42, 11], [-17, 3, 10, 24], [17, 3, 10, 24]]) {
                        B(x + p, y + q, w, h, 8, [92, 82, 84], [236, 222, 196], { kind: 'gable', axis: w > h ? 'x' : 'y', rise: 5 });
                    }
                    a.disc(x, y + 5, 9, 6, [130, 210, 214], 0.4);
                    a.glow(x, y + 4, 14, '255,255,255', 0.5, 4);
                }
                {
                    const [x, y] = pol(142, 182);
                    a.disc(x, y, 22, 20, [170, 160, 146]);
                    B(x, y, 34, 24, 15, [104, 84, 92], [170, 156, 150], { kind: 'barrel', rise: 6 });
                }
                rings({ r0: 72, r1: 138, pal: MAP_ROOFS.teal, h: 9, dens: 0.96, hw: 12, hd: 11, gap: 9, cut: 5 });
                for (let i = 1; i < 5; i++) {
                    rings({ r0: LV[i] + 6, r1: (LV[i + 1] || 432) - 6, pal: MAP_ROOFS.teal, h: 9, dens: 0.96, hw: 12.5, hd: 11, gap: 8, cut: 6, lane: 8 });
                }
                for (let i = 0; i < 70; i++) {
                    const l = i % 5, g = h2(i, 1, 8) * 360, [x, y] = pol(g, LV[l]);
                    if (((g + 22.5) % 45) > 3) boat(x, y, 8.5, g + 90, [[236, 232, 222], [150, 104, 76]][i % 2]);
                }
                for (let i = 0; i < 9; i++) {
                    const [x, y] = pol(200 + i * 17, 490 + (i % 3) * 26);
                    boat(x, y, 15, i * 40);
                }
                woods((x, y) => Math.hypot(x, y) > 640, 14, 0.62);
            }
        };
        // Lupugana: a five-pointed star with a moat, forest between the points, one straight avenue to a palace of crystal
        const SA = [90, 18, 306, 234, 162], STAR = SA.flatMap((d) => [pol(d, 486), pol(d - 36, 276)]), RES = [-26, -168];
        const inR = (x, y, k = 1) => Math.hypot((x - RES[0]) / 92, (y - RES[1]) / 46) < k;
        const lupu = {
            seed: 21, over: 190,
            ground: (x, y, o, N) => {
                const i = insideOf(x, y, STAR), d = lineDist(x, y, STAR, 1);
                if (!i) {
                    if (d > 10 && d < 34) {
                        paintIn.water(o, x, y, N, 0.5);
                        o.z = -2;
                        return;
                    }
                    paintIn.grass(
                        o, x, y, N,
                        ((t) => [mix(92, 128, t), mix(126, 138, t), mix(70, 80, t)])(sm(500, 640, Math.hypot(x, y) + (N.fbm(x * 0.008 + 4, y * 0.008, 2) - 0.5) * 160))
                    );
                    o.z = 2;
                    return;
                }
                if (inR(x, y)) {
                    paintIn.water(o, x, y, N, 0.25);
                    o.z = 5;
                    return;
                }
                const lo = d < 56;
                o.z = (lo ? 3 : 8) + 9 * up(Math.hypot(x, y), 92);
                paint(o, [178, 152, 112]);
                paintIn.pave(
                    o, x, y, N, inR(x, y, 1.12) ? [226, 212, 180] : lo ? [150, 126, 94] : Math.hypot(x, y) < 92 ? [228, 220, 204] : [204, 180, 138]
                );
            },
            build: (k) => {
                const { a, B, wall, street, manor, market, yard, crystal, hall, grid, shacks, woods, mill, avenue } = k;
                const W = [222, 200, 160];
                wall([...STAR, STAR[0]], 11, 27, W, [184, 158, 118], { every: 74, r: 7, up: 6 });
                for (const d of SA) {
                    const [x, y] = pol(d, 448);
                    a.disc(x, y, 40, 38, [196, 172, 132]);
                    a.box(x, y, 62, 62, 34, W, [190, 162, 122], { kind: 'cone', rise: 2, k: 3 });
                    a.box(x, y, 34, 34, 56, [168, 58, 50], [190, 162, 122], { kind: 'cone', rise: 24, k: 3 });
                    for (let i = 0; i < 5; i++) {
                        const [p, q] = pol(d + i * 72, 31);
                        a.box(x + p, y + q, 15, 15, 44, [150, 52, 46], [190, 162, 122], { kind: 'cone', rise: 13, k: 3 });
                    }
                }
                street([[0, 620], [0, 96]], 25, [224, 204, 166], (x, y) => (y > 486 ? 7 : 8.6));
                for (const s of [-1, 1]) a.box(s * 19, 492, 13, 13, 40, [150, 52, 46], [190, 162, 122], { kind: 'cone', rise: 14, k: 3 });
                street([[0, 110], [0, 70]], 22, [236, 226, 206], (x, y) => 8.6 + 9 * sm(104, 84, y));
                street(ring(108, 60), 13, [222, 200, 160], () => 8.5);
                for (const d of [18, 306, 234, 162]) street([pol(d, 400), pol(d, 108)], 13, [214, 192, 150], () => 8.5);
                street([306, 18, 90, 162, 234].map((d) => pol(d, 214)), 9, [214, 192, 150], () => 8.5);
                avenue([[0, 392], [0, 118]], 18, 15, 4, [[74, 124, 62], [96, 142, 70]]);
                a.disc(0, 0, 80, 78, [236, 230, 218]);
                for (const [x, y, r, h] of [
                    [-46, 6, 13, 44], [46, 6, 13, 44], [-30, -34, 15, 62], [30, -34, 15, 62], [-24, 28, 12, 50], [24, 28, 12, 50], [-56, -22, 9, 34],
                    [56, -22, 9, 34], [0, -10, 30, 128]
                ]) crystal(x, y, r, h, r > 20 ? [174, 226, 250] : [146, 204, 240]);
                B(0, 34, 40, 20, 15, [206, 236, 250], [170, 208, 230], { kind: 'hip', rise: 9, k: 5 });
                a.glow(0, -6, 92, '150,220,255', 0.5, 50);
                a.glow(0, 0, 40, '255,255,255', 0.35, 90);
                manor(...pol(196, 168), 34, roofs([196, 74, 58], W));
                manor(...pol(-18, 172), 32, roofs([70, 96, 120], W));
                yard(104, 192, 96, 88, roofs([150, 60, 52], W));
                market(-118, 172, 40, { c: [214, 190, 148] });
                hall(-64, 232, 18, roofs([190, 130, 70], W));
                mill(-318, 62, 9);
                a.disc(...RES, 6, 6, [228, 214, 182]);
                for (let i = 0; i < 5; i++) {
                    const g = SA[i];
                    grid({
                        an: g - 90, size: 470, pal: MAP_ROOFS.sand, h: 9, cut: 6, dens: 0.96, hip: 0.1, flat: 0,
                        test: (x, y) => {
                            const r = Math.hypot(x, y);
                            return r > 120 && between(angd(x, y), (g - 36 + 360) % 360, (g + 36) % 360) && !inR(x, y, 1.24) && insideOf(x, y, STAR)
                                && lineDist(x, y, STAR, 1) > 66;
                        }
                    });
                }
                shacks({
                    test: (x, y) => {
                        if (!insideOf(x, y, STAR)) return false;
                        const d = lineDist(x, y, STAR, 1);
                        return d > 11 && d < 55;
                    },
                    step: 11, dens: 0.88, pal: { r: [[140, 104, 74], [122, 90, 68], [158, 118, 82]], w: [150, 126, 96] }
                });
                woods(
                    (x, y) => !insideOf(x, y, STAR) && lineDist(x, y, STAR, 1) > 42 && (y < 0 || Math.abs(x) > 24)
                        && Math.hypot(x, y) < 520 + 150 * a.N.fbm(x * 0.008 + 4, y * 0.008, 2),
                    12, 0.9, 6
                );
            }
        };
        return [
            {
                book: /^royal capital$/i, C: capital, view: { x: 0, y: 4, w: 1130, h: 1017 }, phone: { x: 0, y: 96, w: 640, h: 640 },
                names: [
                    ['Noble District', 0, 236, 20, 6, 'area', 12], ['Commercial District', 0, 396, 9, 2, 'area', 12],
                    ['Commoner District', -352, 60, 9, 0, 'area', 12], ['The Slums', 336, 300, 0, 0, 'area', 12], ['Royal Castle', 0, 26, 45, 0],
                    ['Grand Cathedral', ...at(166, 146), 32, 24], ['Royal Cemetery', ...at(198, 150), 32, 10],
                    ['The Prison Tower', ...at(226, 140), 32, 14], ['Royal Magic Research Institute', ...at(261, 150), 60, -16],
                    ['The Royal Treatment Center', ...at(300, 160), 32, 12], ["The Royal Knights' Academy", ...at(336, 158), 32, 0],
                    ["The Knights' Garrison", ...at(14, 162), 32, 4], ['Royal Residence', ...at(57, 150), 32, 14],
                    ['Market Square', ...at(68, 352), 9, 0], ['Dwarven Craftsman Guilds', ...at(122, 354), 9, 0], ['Guard Station', ...at(99, 282), 20, 2]
                ]
            },
            {
                book: /^noble district$/i, of: /^royal capital$/i, C: capital, view: { x: 0, y: 178, w: 470, h: 338 },
                phone: { x: 60, y: 206, w: 230, h: 230 },
                names: [
                    ['Royal Castle', 0, 30, 45, 0, 'wild', 15], cn('Auxiliary Karsten Manor', 140, 24), cn('Auxiliary Barielle Manor', 112, 24),
                    cn('Auxiliary Astrea Manor', 66, 24), cn('Juukulius Manor', 30, 24), cn("Nico Olsen's Mansion", 172, 24),
                    ['Guard Station', ...at(98, 283), 20, 0], ['Rendezvous Street', 0, 236, 20, 0, 'wild'], ['Royal Residence', ...at(57, 148), 32, 12],
                    ['Commercial District', -100, 340, 9, 0, 'area', 12], ["The Knights' Garrison", 150, 26, 32, 0],
                    ['Grand Cathedral', ...at(166, 150), 32, 20]
                ]
            },
            {
                book: /^(watergate city of )?priestella$/i, C: priest, view: { x: 0, y: -12, w: 1130, h: 1017 }, phone: { x: 20, y: 10, w: 600, h: 600 },
                names: [
                    ['First District', 306, -108, 33, 0, 'area', 12], ['Second District', 130, 300, 33, 0, 'area', 12],
                    ['Third District', -310, 100, 33, 0, 'area', 12], ['Fourth District', -120, -300, 33, 0, 'area', 12], ['City Hall', 0, -4, 98, -18],
                    ['Central Plaza', -4, 52, 4, 10], ['The First District Tower', ...at(-7, 392), 40, 12], ['The Second District Tower', 0, 398, 40, 0],
                    ['The Third District Tower', -398, 0, 40, 10], ['The Fourth District Tower', 0, -398, 40, 10],
                    ['Tigracy Bridge', 494, 34, 0, 0, 'wild'], ['Muse Company HQ', ...at(45, 186), 18, 14], ['Water Plumage Inn', ...at(12, 184), 18, 12],
                    ['Time Tower', ...at(120, 104), 74, -12], ['City Park', ...at(157, 105), 11, 0],
                    ['The Third District Church', ...at(200, 184), 18, 18], ['The Derelict Theater', ...at(142, 184), 18, 12],
                    ['The Water Cage Prison, below', -150, -232, 25, 0, 'wild']
                ]
            },
            {
                book: /^lupugana$/i, C: lupu, view: { x: 0, y: 8, w: 1170, h: 1053 }, phone: { x: 0, y: 130, w: 620, h: 620 },
                names: [
                    ['The Lower City', 0, 372, 6, 0, 'area', 12], ['The Market Ward', -120, 172, 9, 26, 'area', 12],
                    ['The Crystal Palace', 0, 34, 18, 18], ['The First Bastion', 0, 466, 34, 8], ['The Second Bastion', ...at(18, 448), 34, 22],
                    ['The Third Bastion', ...at(162, 448), 34, 22], ['The Fourth Bastion', ...at(306, 448), 34, 22],
                    ['The Fifth Bastion', ...at(234, 448), 34, 22], ['The Imperial Avenue', 0, 300, 9, 0, 'wild'], ['The Reservoir', ...RES, 5, 0],
                    ['The Imperial Garrison', 106, 196, 9, 24], ["Berstetz's Mansion", ...at(196, 168), 9, 20],
                    ['Imperial Residence', ...at(-18, 172), 9, 20], ['The Flour Mill', -318, 62, 5, 16]
                ]
            }
        ];
    };
