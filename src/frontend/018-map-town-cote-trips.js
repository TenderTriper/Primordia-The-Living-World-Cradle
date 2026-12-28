
    // ── Classroom of the Elite away from the campus: Tokyo and its bay, the island of the exams, the camp in the snow, Hokkaido ──
    // Tokyo's wards, stations and shores stand where they are on the globe; the other three are ours, after the words of the location book.
    /** Each: { D(cam) for relief(), names }; campus: CAMPUS_COTE(), whose island lies in the bay. */
    const TRIPS_COTE = (campus) => {
        // a soft line through points
        const curve = (P, m = 8) => {
            const o = [];
            for (let i = 0; i + 1 < P.length; i++) {
                const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
                for (let k = 0; k < m; k++) {
                    const t = k / m;
                    const q = (n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
                    o.push([q(0), q(1)]);
                }
            }
            o.push(P[P.length - 1]);
            return o;
        };
        const within = (E) => {
            const xs = E.map(p => p[0]), ys = E.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys);
            const y1 = Math.max(...ys);
            return (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && insideOf(x, y, E);
        };
        // a point by its place on the globe, in metres round 35.655 N, 139.755 E
        const ll = (la, lo) => [(lo - 139.755) * 90500, -(la - 35.655) * 111000];
        // the mainland, then the islands of the bay
        const LAND = [
            [
                [-9500, -9500], [9500, -9500], [9500, 1300], [7900, 1900], [6000, 1900], [5800, 900], [5100, 700], [5000, -200], [4300, -500],
                [3400, -700], [2500, -900], [1500, -300], [1000, -100], [600, 500], [520, 1300], [480, 2300], [80, 2700], [180, 3700], [-80, 4600],
                [60, 5600], [-100, 9500], [-9500, 9500]
            ],
            [[1750, -250], [2600, -900], [3150, -420], [2900, 700], [2350, 900], [1700, 520]],
            [[3280, -420], [4250, -330], [4420, 500], [3700, 1200], [3050, 1000]],
            [[3000, 1650], [4600, 1500], [4720, 2600], [4300, 3450], [3300, 3300], [2900, 2500]],
            [[1500, 2560], [2600, 2300], [2780, 3100], [2850, 3800], [2200, 4000], [1400, 3400]]
        ].map(within);
        const RIV = [[3400, -7000], [3170, -6100], [2900, -3900], [2700, -2300], [2050, -900], [1480, 150], [1200, 1100]];
        // five kilometres of causeway from the shore to the campus
        const CAUSE = curve([[440, 2150], [640, 3150], [1060, 4100], [1760, 5060], [2420, 5740], [2830, 5900], [2950, 5690]]);
        const IS = [2900, 5290, 1];
        const YAM = curve([
            [1300, -7000], [1630, -4770], [1090, -2890], [270, -1220], [-620, 1000], [-1200, 2600], [-1750, 3350], [-2500, 3250], [-3350, 2050],
            [-4170, 890], [-4800, -330], [-4720, -1665], [-4960, -3885], [-4700, -7000]
        ]);
        const PAL = ll(35.685, 139.7525), YOY = ll(35.6745, 139.6975), GYO = ll(35.685, 139.71), TOW = ll(35.6586, 139.7454);
        const tokyo = (cam) => ({
            cam, up: 2.1, over: 420, seed: 41, storey: 30, shade: 0.34,
            ground: (x, y, o, N) => {
                const wob = N.n(x * 0.0016, y * 0.0016) * 90, il = campus.inside((x - IS[0]) / IS[2], (y - IS[1]) / IS[2]);
                const rd = Math.abs(x - RIV[2][0]) < 2200 ? lineDist(x + wob * 0.6, y, RIV) : 1e9;
                const wx = x + (N.n(x * 0.004, y * 0.004) - 0.5) * 150, wy = y + (N.n(x * 0.004 + 40, y * 0.004) - 0.5) * 150;
                let land = il || LAND.some(f => f(wx, wy)) && rd > 95;
                const g = N.n(x * 0.02, y * 0.02), t = N.fbm(x * 0.0007, y * 0.0007, 3);
                if (!land) {
                    const w = N.n(x * 0.006, y * 0.014);
                    o.r = 22 + w * 6 + t * 8;
                    o.g = 74 + w * 8 + t * 12;
                    o.b = 112 + w * 10 + t * 12;
                    o.e = 0.3;
                    o.u = 1;
                    return;
                }
                if (il) {
                    o.r = 78 + g * 8;
                    o.g = 128 + g * 8;
                    o.b = 72;
                    o.z = 4;
                    return;
                }
                o.r = 132 + g * 9 + t * 12;
                o.g = 134 + g * 9 + t * 12;
                o.b = 134 + g * 8 + t * 8;
                o.z = 3;
                const p = Math.hypot((x - PAL[0]) / 900, (y - PAL[1]) / 860);
                if (p < 1.06) {
                    o.r = 74 + g * 9;
                    o.g = 116 + g * 9;
                    o.b = 66;
                    o.u = 5;
                    if (p > 0.9 || p > 0.5 && p < 0.58 && y > PAL[1]) {
                        o.r = 52;
                        o.g = 104;
                        o.b = 128;
                        o.e = 0.25;
                        o.u = 1;
                    }
                }
                if (Math.hypot((x - YOY[0]) / 640, (y - YOY[1]) / 900) < 1 || Math.hypot((x - GYO[0]) / 620, (y - GYO[1]) / 380) < 1
                    || Math.hypot((x - TOW[0] - 120) / 330, (y - TOW[1] + 60) / 300) < 1) {
                    o.r = 78 + g * 10;
                    o.g = 124 + g * 10;
                    o.b = 70;
                    o.u = 5;
                }
            },
            build: (a) => {
                const { road, box, tree, h2: r, N } = a, AS = [92, 98, 110];
                const cl = [
                    [-5700, -3770, 520, 230], [900, -3000, 520, 190], [-1050, 2900, 420, 160], [-2080, -890, 420, 210], [-4800, -330, 420, 200],
                    [420, -1050, 380, 190], [3650, 200, 420, 150], [2350, 300, 380, 170], [-150, 1700, 330, 130], [-900, -2000, 300, 170],
                    [3500, 2700, 300, 90], [2100, 3000, 330, 110]
                ];
                const T = [[46, 98, 58], [60, 116, 62], [38, 84, 54]];
                for (const P of [
                    [[-9000, 3400], [-1450, 3300], [-300, 1500], [500, -900], [1300, -2800], [1700, -7000]],
                    [[-9000, -1600], [-4800, -900], [-2080, -700], [500, -900]],
                    [[-9000, -3700], [-4980, -3500], [-1400, -3700], [900, -3900], [3000, -4000], [9000, -3900]],
                    [[3400, -7000], [3700, -1800], [3750, 300], [3700, 2400], [2100, 3300]], [[9000, 300], [6300, 700], [3750, 300]],
                    [[-1450, 3300], [-900, 9000]]
                ]) road(P, 90, AS);
                road(YAM, 60, [128, 186, 110], { z: 16, side: [104, 110, 116] });
                for (const P of [[[1500, -400], [2300, 100], [3700, 300]], [[3700, 1000], [3700, 1800]], [[2700, 2900], [3100, 2700]], [[2000, -900], [2100, -500]]]) road(P, 70, [170, 172, 176], { z: 14, side: [120, 124, 130] });
                const st = 118;
                const Q = [
                    [-4600, -4200, 0.16], [-4700, -300, -0.24], [-4300, 4300, 0.08], [-1500, -4600, 0.05], [-1600, 700, 0.3], [-1100, 5200, -0.1],
                    [1300, -3000, -0.32], [1700, -5200, 0.12], [4800, -4200, -0.05], [4600, -1300, 0.14], [2350, 200, -0.55], [3700, 600, 0.35],
                    [3700, 2500, -0.18], [2100, 3200, 0.42], [6900, 300, 0.2]
                ];
                const near = (x, y) => {
                    let b = 0, d = 1e12;
                    Q.forEach(([p, q], k) => {
                        const e = (x - p) ** 2 + (y - q) ** 2;
                        if (e < d) {
                            d = e;
                            b = k;
                        }
                    });
                    return b;
                };
                Q.forEach(([qx, qy, an], zn) => {
                    const co = Math.cos(an), si = Math.sin(an);
                    for (let i = -48; i < 48; i++) {
                        for (let j = -48; j < 48; j++) {
                            if (i % 6 === 0 || j % 7 === 0) continue;
                            const lx = i * st, ly = j * st, x = qx + lx * co - ly * si, y = qy + lx * si + ly * co;
                            if (near(x, y) !== zn) continue;
                            if (Math.abs(x - cam.x) > cam.w * 0.56 || Math.abs(y - cam.y) > cam.w * 0.74 || !a.free(x, y, 52)) continue;
                            if (Math.hypot(x - IS[0], y - IS[1]) < 700) continue;
                            const n = N.fbm(x * 0.0006 + 7, y * 0.0006, 2), c = r(i, j, 3 + zn * 7);
                            if (c > 0.955) {
                                tree(x, y, 40, T[i & 1]);
                                continue;
                            }
                            let h = 16 + c * 30 + n * 22, W = 84 + r(i, j, 4) * 18;
                            for (const [p, q, s, H] of cl) {
                                const d = Math.hypot(x - p, y - q) / s;
                                if (d < 1.7) h = Math.max(h, H * Math.exp(-d * d * 0.9) * (0.45 + 0.75 * r(i, j, 5)));
                            }
                            const k = r(i, j, 6);
                            const top = k < 0.3
                                ? [204, 206, 208]
                                : k < 0.55 ? [176, 184, 194] : k < 0.75 ? [192, 178, 164] : k < 0.9 ? [154, 168, 186] : [170, 190, 176];
                            box(x, y, h > 90 ? 62 : W, h > 90 ? 58 : W, h, top, h > 90 ? [122, 158, 192] : [150, 154, 164], { k: 2, base: 3, bare: 1 });
                        }
                    }
                });
                const grove = (cx, cy, rx, ry, m, d) => {
                    for (let i = 0; i < m; i++) {
                        const t = r(i, cx, 1) * 6.283, q = Math.sqrt(r(i, cy, 2)) * d;
                        if (cx === PAL[0] && Math.hypot(Math.cos(t) * rx * q, Math.sin(t) * ry * q - 110) < 330) continue;
                        tree(cx + Math.cos(t) * rx * q, cy + Math.sin(t) * ry * q, 44 + r(i, 3, 4) * 26, T[i % 3]);
                    }
                };
                grove(...PAL, 900, 860, 150, 0.84);
                grove(...YOY, 640, 900, 190, 0.96);
                grove(...GYO, 620, 380, 60, 0.94);
                grove(TOW[0] + 120, TOW[1] - 60, 330, 300, 34, 0.9);
                box(PAL[0] - 60, PAL[1] - 60, 250, 90, 20, [96, 118, 122], [226, 222, 212], { k: 1, base: 3, kind: 'hip', rise: 20 });
                box(PAL[0], PAL[1] + 60, 330, 120, 26, [96, 118, 122], [226, 222, 212], { k: 1, base: 3, kind: 'hip', rise: 20 });
                box(TOW[0], TOW[1], 190, 190, 0, [226, 92, 60], [214, 84, 56], { k: 1, base: 3, kind: 'cone', rise: 330 });
                box(TOW[0], TOW[1], 74, 74, 150, [240, 236, 228], [226, 92, 60], { k: 1, base: 3 });
                for (const s of [-42, 42]) box(-5800 + s, -3820, 60, 70, 240, [186, 194, 204], [150, 166, 188], { k: 2, base: 3, bare: 1 });
                box(...ll(35.6812, 139.7655), 300, 80, 34, [92, 104, 118], [186, 96, 76], { k: 2, base: 3 });
                box(...ll(35.6285, 139.739), 240, 110, 30, [184, 194, 204], [150, 170, 190], { k: 2, base: 3 });
                road([[420, 1560], [1650, 2620]], 60, [232, 236, 240], { z: 60, side: [180, 188, 198] });
                for (const t of [0.3, 0.72]) {
                    for (const s of [-28, 28]) {
                        box(420 + 1230 * t + s * 0.65, 1560 + 1060 * t - s * 0.75, 26, 26, 130, [248, 250, 252], [226, 232, 238], { k: 1, bare: 1 });
                    }
                }
                road(CAUSE, 74, [118, 126, 138], { z: 18, side: [168, 176, 186] });
                for (let i = 0; i + 1 < CAUSE.length - 1; i++) {
                    for (let k = 0; k < 8; k++) {
                        box(
                            mix(CAUSE[i][0], CAUSE[i + 1][0], k / 8), mix(CAUSE[i][1], CAUSE[i + 1][1], k / 8), 10, 10, 30, [255, 236, 180],
                            [230, 220, 190], { k: 1, bare: 1 }
                        );
                    }
                }
                const isl = (x, y, w, h, z, t, s = [212, 214, 214], ex = {}) => box(IS[0] + x, IS[1] + y, w, h, z, t, s, { k: 2, base: 4, bare: 1, ...ex });
                const G = [206, 212, 218];
                for (const x of [-222, -150, -78, -6]) isl(x, -232, 50, 24, 60, G, [222, 206, 160]);
                for (const x of [-398, -282]) isl(x, 24, 60, 280, 16, G);
                isl(-340, -140, 168, 44, 24, [96, 132, 172]);
                isl(-340, 184, 130, 34, 18, [120, 92, 132]);
                for (const x of [-26, 50, 126]) isl(x, 182, 36, 116, 20, G);
                isl(50, 131, 160, 20, 20, G);
                isl(-58, 288, 66, 56, 12, [150, 190, 176], undefined, { kind: 'dome', rise: 12 });
                isl(-150, 172, 60, 76, 14, [230, 236, 240], undefined, { kind: 'barrel', axis: 'y', rise: 10 });
                isl(-172, 66, 76, 46, 14, [214, 188, 146]);
                isl(268, -82, 74, 42, 14, [160, 210, 226]);
                isl(388, -80, 80, 44, 1, [90, 200, 224], undefined, { e: 0.3 });
                isl(318, 42, 200, 100, 1, [186, 96, 78]);
                isl(318, 42, 150, 62, 1.6, [92, 154, 80]);
                isl(303, 170, 180, 88, 1, [186, 96, 78]);
                isl(303, 170, 130, 52, 1.6, [92, 154, 80]);
                isl(-376, 280, 100, 24, 26, [206, 200, 190]);
                for (let i = 0; i < 230; i++) {
                    const x = (r(i, 1, 9) - 0.5) * 900, y = (r(i, 2, 9) - 0.5) * 790;
                    if (campus.dist(x, y) > 14 && campus.inside(x, y) && a.free(IS[0] + x, IS[1] + y, 16)) tree(IS[0] + x, IS[1] + y, 15, T[i % 3]);
                }
            }
        });
        const P = (la, lo, n, ...r) => [n, ...ll(la, lo), ...r];
        const tokyoNames = [
            ['Shinjuku', -3450, -4900, 0, 0, 'area'], ['Shibuya', -5350, 420, 0, 0, 'area'], ['Chiyoda', -300, -4350, 0, 0, 'area'],
            ['Chuo', 1950, -2480, 0, 0, 'area'], ['Minato', -2300, 600, 0, 0, 'area'], ['Koto', 4700, -2300, 0, 0, 'area'],
            ['The Campus', 2900, 4760, 0, 0, 'area'], P(35.6905, 139.7005, 'Shinjuku Station', 0, 0), P(35.6965, 139.7045, 'Kabukicho', 0, 0),
            P(35.689, 139.6895, 'Nishi-Shinjuku', 0, 26), P(35.685, 139.71, 'Shinjuku Gyoen', 0, 0), P(35.676, 139.6985, 'Meiji Jingu', 0, -6),
            P(35.67, 139.7045, 'Harajuku', 0, 10), P(35.6595, 139.7004, 'Shibuya Crossing', 0, 0), P(35.6845, 139.7525, 'Imperial Palace', 0, 0),
            P(35.681, 139.767, 'Tokyo Station', 0, 0), P(35.698, 139.773, 'Akihabara', 0, 0), P(35.6735, 139.7485, 'Kasumigaseki', 0, 0),
            P(35.6705, 139.7655, 'Ginza', 0, 0), P(35.6855, 139.7785, 'Nihonbashi', 0, 0), P(35.6645, 139.771, 'Tsukiji Outer Market', 0, 6),
            P(35.6555, 139.783, 'Harumi', 0, 6), P(35.655, 139.7965, 'Toyosu', 0, 0), P(35.632, 139.7965, 'Ariake', 0, 0),
            P(35.669, 139.8085, 'Kiba', 0, 0), P(35.6725, 139.7955, 'Monzen-Nakacho', 0, 0), P(35.646, 139.8265, 'Shin-Kiba', 0, 0),
            P(35.6625, 139.7315, 'Roppongi', 0, 0), P(35.6586, 139.7454, 'Tokyo Tower', 0, 14), P(35.6425, 139.7485, 'Shibaura', 0, 0),
            P(35.6285, 139.739, 'Shinagawa Station', 0, 0), P(35.6265, 139.777, 'Odaiba', 0, 0), ['Causeway Interchange', -60, 2230, 0, 0],
            P(35.664, 139.784, 'Tsukishima', 0, 0), P(35.6717, 139.6949, 'Yoyogi Park', 0, 0), P(35.658, 139.7016, 'Shibuya Station', 0, 26),
            P(35.6815, 139.764, 'Marunouchi', 0, 0), P(35.694, 139.7047, 'Golden Gai', 0, 0), ['Causeway', 480, 4620, 0, 0, 'wild'],
            ['Rainbow Bridge', 1250, 1500, 0, 0, 'wild'], ['Tokyo Bay', 5200, 4800, 0, 0, 'wild'],
            ['Ota and Haneda, further south', -3300, 6300, 0, 0, 'wild']
        ];
        // the island of the exams: sand in the west, jungle on a low plateau, one ridge in the east; a river with a fall, a cave at the foot of the rock, islets north and east
        const RID = [[560, -430], [820, -120], [1000, 120], [1120, 420]];
        const FLOW = [[640, 60], [470, 120], [330, 170], [60, 260], [-240, 330], [-520, 520], [-660, 700], [-740, 900]];
        const ISLETS = [
            [-420, -1120, 120, 70], [180, -1190, 150, 80], [640, -1130, 90, 60], [1250, -1010, 140, 80], [1880, -560, 120, 90], [2030, 20, 90, 120],
            [1920, 600, 110, 70]
        ];
        const coast = (x, y, N) => {
            const q = 1 - Math.hypot((x + 40) / 1700, (y - 20) / 830) + N.fbm(x * 0.0017 + 3, y * 0.0017, 3) * 0.24 + 0.05 * sm(-700, -1200, x) - Math.exp(-(((x + 1500) / 260) ** 2) - (((y - 420) / 260) ** 2)) * 0.28;
            let i = -1;
            for (const [a, b, r, s] of ISLETS) i = Math.max(i, 1 - Math.hypot((x - a) / r, (y - b) / s) + N.n(x * 0.01, y * 0.01) * 0.2);
            return [q, i];
        };
        const high = (x, y, q, N) => {
            const rd = lineDist(x, y, RID), up = sm(0.02, 0.2, q), ed = 262 + (N.n(y * 0.006, 3) - N.n(1.2, 3)) * 120;
            const pl = sm(ed - 34, ed + 22, x) * 58 + 18 * sm(-1200, -700, x);
            const rg = Math.exp(-((rd / 270) ** 2)) * (300 + 130 * Math.exp(-(((x - 900) / 330) ** 2) - (((y + 20) / 300) ** 2))) * (0.86 + 0.28 * N.fbm(x * 0.006, y * 0.006, 3));
            const cl = sm(200, 900, x + (y > 0 ? y * 0.7 : -500)) * 46;
            return up * (pl + rg) + sm(0.012, 0.03, q) * cl * (1 - up * 0.4) + N.fbm(x * 0.005, y * 0.005, 2) * 14 * up;
        };
        const isle = (cam) => ({
            cam, up: 0.95, over: 420, hills: 1, seed: 19, storey: 4, slope: 0.17,
            ground: (x, y, o, N) => {
                const [q, i] = coast(x, y, N), g = N.n(x * 0.05, y * 0.05), t = N.fbm(x * 0.004, y * 0.004, 2);
                const fl = lineDist(x + N.n(x * 0.006, y * 0.006) * 34, y, FLOW);
                if (q < 0 && i < 0) {
                    const lag = sm(-0.62, -0.05, q) * sm(-500, 300, x * 0.6 - y);
                    const sh = Math.max(lag * 0.95, sm(-0.13, 0, q) * 0.8, sm(-0.9, 0, i) * 0.8), w = N.n(x * 0.02, y * 0.05);
                    o.r = mix(14, 92, sh) + w * 7 + t * 6;
                    o.g = mix(74, 200, sh) + w * 9 + t * 9;
                    o.b = mix(124, 204, sh) + w * 9 + t * 9;
                    const fo = sm(-0.022, 0, Math.max(q, i * 0.12)) * (0.5 + 0.4 * g);
                    o.r = mix(o.r, 236, fo);
                    o.g = mix(o.g, 246, fo);
                    o.b = mix(o.b, 244, fo);
                    o.e = 0.35;
                    o.u = 1;
                    return;
                }
                if (q < 0) {
                    o.z = 26 * sm(0, 0.5, i) + g * 3;
                    const s = sm(0.1, 0.3, i);
                    o.r = mix(222, 104, s);
                    o.g = mix(208, 134, s);
                    o.b = mix(166, 80, s);
                    o.u = s < 0.6 ? 1 : 0;
                    return;
                }
                const h = high(x, y, q, N);
                const sand = sm(-760, -1220, x) * sm(0.36, 0.12, q) + sm(0.035, 0.012, q) * sm(500, -200, x + y * 0.5);
                o.z = h;
                const rock = sm(215, 300, h + g * 26), cliff = sm(0.075, 0.03, q) * sm(-100, 500, x + (y > 0 ? y * 0.8 : -300));
                o.r = mix(66 + t * 16 + g * 8, 150 + g * 18, rock);
                o.g = mix(112 + t * 18 + g * 8, 142 + g * 16, rock);
                o.b = mix(56 + t * 10 + g * 5, 124 + g * 14, rock);
                if (cliff > 0.4) {
                    o.r = 150 + g * 22;
                    o.g = 138 + g * 20;
                    o.b = 118 + g * 18;
                    o.u = 1;
                }
                if (rock > 0.45) o.u = 1;
                const s = clamp(sand);
                if (s > 0) {
                    o.r = mix(o.r, 236 + g * 6, s);
                    o.g = mix(o.g, 218 + g * 6, s);
                    o.b = mix(o.b, 174 + g * 6, s);
                    if (s > 0.35) o.u = 1;
                    o.z *= 1 - s * 0.9;
                }
                const wd = 13 + sm(300, -700, x) * 15;
                if (fl < wd + 10 && x < 660) {
                    o.u = 1;
                    if (fl < wd) {
                        o.r = 70 + g * 12;
                        o.g = 168 + g * 12;
                        o.b = 196 + g * 12;
                        o.e = 0.35;
                        o.z = Math.max(0, h - 6);
                    }
                }
                const d = Math.hypot((x - 244) / 52, (y - 212) / 36);
                if (d < 1) {
                    o.r = 78;
                    o.g = 190;
                    o.b = 208;
                    o.e = 0.4;
                    o.z = 22;
                    o.u = 1;
                }
            },
            build: (a) => {
                const { box, tree, wood, N, road, pave, h2: r } = a;
                const T = [[38, 92, 50], [50, 110, 56], [66, 128, 60], [32, 80, 52]];
                wood(
                    0, 30, 3500, 1800, 31,
                    (x, y) => {
                        const [q, i] = coast(x, y, N);
                        if (q < (x + y > 700 ? 0.075 : 0.03) && i < 0.25 || Math.hypot(x - 252, y - 206) < 62) return 0;
                        const h = high(x, y, q, N);
                        return x < -1150 ? 0.25 : h > 250 ? 0 : 0.96;
                    },
                    17, T
                );
                for (const [x, y] of ISLETS) {
                    for (let k = 0; k < 7; k++) tree(x + (r(k, x, 1) - 0.5) * 90, y + (r(k, y, 2) - 0.5) * 50, 15, T[k % 4]);
                }
                for (let k = 0; k < 16; k++) tree(-1330 + r(k, 1, 3) * 260, -380 + r(k, 2, 3) * 760, 15, [92, 158, 74], true);
                a.glow(248, 204, 80, '226,246,255', 0.55, 18);
                a.cells(520, -78, 110, 74, (q, u, v) => {
                    const e = Math.hypot(u / 55, v / 37);
                    if (e < 0.72) a.st(q, [20, 18, 24]);
                    else if (e < 1) a.st(q, [128 - 40 * (1 - e), 118 - 40 * (1 - e), 104 - 30 * (1 - e)]);
                });
                const tent = (x, y, w, h, c, s = [214, 216, 218]) => box(x, y, w, h, 16, c, s, { k: 1, kind: 'gable', rise: 16, base: a.hAt(x, y) * 0.5 });
                tent(-1310, -40, 120, 60, [246, 248, 250]);
                tent(-1310, 70, 76, 46, [92, 146, 196]);
                tent(-1210, 40, 70, 46, [250, 250, 250]);
                box(-1210, 40, 34, 9, 1, [220, 60, 56], [220, 60, 56], { k: 1, bare: 1, base: 36 });
                box(-1210, 40, 9, 30, 1, [220, 60, 56], [220, 60, 56], { k: 1, bare: 1, base: 36 });
                for (let k = 0; k < 7; k++) {
                    tent(-1230 + (k % 4) * 46, 150 + Math.floor(k / 4) * 50, 30, 26, [[232, 146, 72], [104, 166, 112], [226, 196, 96]][k % 3]);
                }
                for (let k = 0; k < 4; k++) {
                    box(-1720 + k * 24, -90 + k * 74, 58, 22, 9, [244, 246, 248], [214, 100, 80], { k: 1 });
                }
                const S = [-1960, 640];
                box(...S, 300, 54, 26, [226, 232, 238], [40, 62, 100], { k: 1 });
                box(S[0] + 12, S[1], 240, 42, 26, [240, 244, 246], [240, 244, 246], { k: 4, base: 26 });
                box(S[0] + 10, S[1], 90, 24, 4, [84, 196, 222], [240, 244, 246], { k: 1, base: 52 });
                box(S[0] - 70, S[1], 26, 22, 28, [220, 96, 70], [240, 244, 246], { k: 1, base: 52 });
            }
        });
        const isleNames = [
            ['The Landing Beach & Starting Camp', -1290, 300, 0, 0], ['The Interior Forest', -520, -160, 30, 0], ['The River', -330, 470, 10, 0, 'wild'],
            ['The Waterfall', 250, 300, 20, 0], ['The Cave', 400, -110, 90, 4], ['The Highlands & Caves', 960, 10, 360, -10],
            ['The Far Coast', 1330, 640, 0, 4], ['The Islets & The Lagoon', 1420, -900, 0, 0], ['The Speranza', -1880, 790, 0, 0]
        ];
        // the camp in the snow
        const camp = (cam) => ({
            cam, up: 0.95, over: 130, hills: 1, seed: 23, slope: 0.1,
            ground: (x, y, o, N) => {
                const g = N.n(x * 0.12, y * 0.12), t = N.fbm(x * 0.012, y * 0.012, 3);
                const e = Math.max(sm(-70, -330, y) * 1.1, sm(180, 340, x) * 0.6 * sm(110, 0, y), sm(-190, -340, x) * 0.6 * sm(110, 0, y));
                const h = e * (90 + t * 34) + t * 2;
                o.z = Math.max(0, h);
                o.r = 226 + t * 14 + g * 4;
                o.g = 234 + t * 12 + g * 4;
                o.b = 246 + t * 6 + g * 3;
                const w = lineDist(x, y, [[-300, 176], [-60, 168], [40, 186], [320, 170]]);
                if (w < 7) {
                    o.r = 176 + g * 8;
                    o.g = 182 + g * 8;
                    o.b = 194 + g * 8;
                    o.u = 1;
                    o.z = 0;
                } else if (w < 9) {
                    o.r = 240;
                    o.g = 246;
                    o.b = 253;
                }
                const p = Math.min(
                    lineDist(x, y, [[-50, 160], [-50, 52]]), lineDist(x, y, [[-50, 60], [62, 60], [62, 34]]),
                    lineDist(x, y, [[-50, 60], [-140, 62], [-152, 40]]), lineDist(x, y, [[62, 60], [150, 78]])
                );
                if (p < 2.4) {
                    o.r = 204;
                    o.g = 212;
                    o.b = 226;
                    o.u = 1;
                }
            },
            build: (a) => {
                const { box, tree, wood, row, h2: r } = a;
                const SN = [[196, 214, 218], [150, 182, 178], [112, 150, 142], [214, 228, 232]], RF = [236, 241, 248];
                const WD = [126, 88, 62], WL = { k: 2 };
                const lodge = (x, y, w, h, z) => {
                    box(x, y, w, h, z, RF, WD, { k: 2, kind: 'gable', rise: 9 });
                    box(x, y + h / 2 + 3, 12, 8, 4, RF, [150, 108, 76], { k: 1, kind: 'gable', axis: 'y', rise: 3 });
                    for (const s of [-0.3, 0.3]) {
                        box(x + w * s, y - 2, 3, 3, 13, [150, 120, 104], [130, 100, 86], { k: 1, base: z - 2 });
                        a.glow(x + w * s, y - 4, 9, '255,255,255', 0.5, z + 14);
                    }
                };
                lodge(-50, 26, 86, 26, 8);
                box(-50, -4, 60, 22, 7, RF, WD, { k: 2, kind: 'gable', rise: 7 });
                lodge(70, 20, 60, 24, 8);
                box(-156, 26, 44, 28, 7, RF, [146, 112, 82], { k: 2, kind: 'hip', rise: 11 });
                box(8, -58, 44, 20, 6, RF, WD, { k: 2, kind: 'gable', rise: 7 });
                for (const s of [0, 1]) {
                    a.paint(-6 + s * 28, -40, 20, 13, (u, v) => {
                        const e = Math.hypot(u / 10, v / 6.5);
                        return e < 0.86 ? [128, 206, 214, 0.4] : e < 1 ? [120, 116, 118] : null;
                    });
                }
                for (const s of [-6, 8, 22]) a.glow(s, -42, 11, '255,255,255', 0.55, 3);
                box(166, 56, 52, 46, 11, [226, 232, 238], [178, 186, 196], { k: 1, kind: 'barrel', rise: 9 });
                for (let k = 0; k < 4; k++) box(-92 + k * 20, 146, 15, 5, 4.4, [240, 244, 248], [92, 142, 196], { k: 5 });
                wood(0, -190, 640, 210, 11, (x, y) => y < -86 - Math.abs(x) * 0.02 ? 0.72 : 0, 6.4, SN, 1);
                wood(-270, 40, 120, 260, 11, 0.6, 6.4, SN, 1);
                wood(268, 40, 110, 260, 11, 0.6, 6.4, SN, 1);
                wood(0, 226, 640, 70, 11, 0.62, 6.4, SN, 1);
                for (let k = 0; k < 9; k++) tree(-104 + k * 27 + r(k, 1, 2) * 8, 108 + r(k, 2, 2) * 20, 5, SN[k % 3], true);
                for (const [x, y] of [[52, 112], [116, 118]]) {
                    box(x, y, 3, 3, 1, RF, RF, { k: 1, kind: 'dome', rise: 2.4 });
                    box(x, y - 1, 2, 2, 3.4, RF, RF, { k: 1, kind: 'dome', rise: 1.6 });
                }
            }
        });
        const campNames = [
            ['The Main Lodge', -50, 26, 10, 0], ['The Dining Hall', -50, -8, 10, -4], ['The Second Lodge', 70, 20, 10, 0],
            ['Forty metres of snow', 10, 88, 0, 0, 'wild'], ['The Dojo', -156, 26, 12, 0], ['The Baths', 8, -58, 10, -4],
            ['The Gymnasium', 166, 56, 14, 0], ['The Grounds', -140, 118, 0, 0, 'wild'], ['The Mountain', 90, -128, 0, 0, 'wild'],
            ['The bus stop', -62, 158, 0, 0, 'wild']
        ];
        // Hokkaido: the ski mountain, the ryokan in the valley, Sapporo on the plain; the distances between them are shortened
        const hok = (cam) => ({
            cam, up: 0.95, over: 520, hills: 1, seed: 31, storey: 5, slope: 0.062, shade: 0.24,
            ground: (x, y, o, N) => {
                const g = N.n(x * 0.04, y * 0.04), t = N.fbm(x * 0.004, y * 0.004, 3);
                const m = Math.hypot((x + 640) / 780, (y + 400) / 560);
                const h = (Math.exp(-m * m * 2.3) * (330 + t * 70) - 26) * sm(330, 200, y) + sm(-200, -900, y) * sm(1300, 200, x) * 60 * (1 + t);
                o.z = Math.max(0, h);
                o.r = 228 + t * 12 + g * 4;
                o.g = 235 + t * 10 + g * 4;
                o.b = 247 + t * 5 + g * 3;
                const run = Math.min(
                    lineDist(x, y, [[-640, -350], [-520, -140], [-560, 80], [-520, 250]]) - 34,
                    lineDist(x, y, [[-600, -350], [-330, -150], [-300, 60], [-420, 260]]) - 30,
                    lineDist(x, y, [[-680, -350], [-840, -130], [-760, 90], [-600, 270]]) - 30, Math.hypot((x + 520) / 1.9, y - 285) - 92
                );
                if (run < 0) {
                    o.r = 246;
                    o.g = 249;
                    o.b = 254;
                    o.u = 1;
                    if (((x * 0.7 + y * 0.3) / 9 % 1 + 1) % 1 < 0.14) {
                        o.r -= 14;
                        o.g -= 11;
                        o.b -= 5;
                    }
                }
                const w = Math.min(lineDist(x, y, [[-1100, 470], [-300, 450], [260, 430], [1100, 440]]), lineDist(x, y, [[-420, 450], [-430, 390]]));
                if (w < 13) {
                    o.r = 172 + g * 8;
                    o.g = 178 + g * 8;
                    o.b = 190 + g * 8;
                    o.u = 1;
                    o.z = 0;
                }
                if (x > 330 && x < 1080 && y > -330 && y < 400) {
                    o.r = 200 + g * 8;
                    o.g = 206 + g * 8;
                    o.b = 218 + g * 8;
                    o.z = 0;
                    if (Math.abs(y + 60) < 34) {
                        o.r = 226;
                        o.g = 234;
                        o.b = 244;
                        o.u = 1;
                    }
                }
            },
            build: (a) => {
                const { box, tree, wood, row, road, h2: r } = a;
                const SN = [[190, 210, 214], [140, 176, 170], [104, 144, 134], [212, 226, 230]], RF = [234, 240, 248];
                const WD = [130, 92, 64];
                box(-520, 392, 170, 44, 18, RF, [168, 124, 88], { k: 2, kind: 'gable', rise: 18 });
                box(-370, 396, 80, 40, 14, RF, [176, 60, 58], { k: 2, kind: 'gable', rise: 14 });
                for (let k = 0; k < 9; k++) {
                    box(-650 + k * 9, 424, 3, 3, 10, [[230, 90, 70], [80, 150, 210], [240, 200, 90]][k % 3], [200, 200, 200], { k: 1, bare: 1 });
                }
                const A = [-700, 340], B = [-655, -330], n = 13;
                for (let i = 0; i <= n; i++) {
                    const x = mix(A[0], B[0], i / n), y = mix(A[1], B[1], i / n), h = a.hAt(x, y);
                    if (i % 2 === 0) box(x, y, 7, 7, 30, [90, 100, 116], [90, 100, 116], { k: 1, base: h, bare: 1 });
                    box(x - 11, y + 8, 11, 8, 6, [[220, 80, 66], [70, 130, 190]][i % 2], [60, 66, 78], { k: 1, base: h + 14, bare: 1 });
                    box(x + 13, y - 14, 11, 8, 6, [[220, 80, 66], [70, 130, 190]][(i + 1) % 2], [60, 66, 78], { k: 1, base: h + 14, bare: 1 });
                }
                box(...B, 46, 30, 16, RF, [150, 110, 78], { k: 2, base: a.hAt(...B), kind: 'gable', rise: 10 });
                box(...A, 50, 32, 14, RF, [92, 128, 170], { k: 2, kind: 'gable', rise: 8 });
                for (let k = 0; k < 34; k++) {
                    const x = -660 + r(k, 1, 4) * 300, y = 210 + r(k, 2, 4) * 130;
                    box(
                        x, y, 5, 5, 9, [[230, 90, 70], [80, 150, 210], [240, 200, 90], [150, 100, 190]][k % 4], [70, 76, 90],
                        { k: 1, bare: 1, base: a.hAt(x, y) }
                    );
                }
                for (const [x, y, w, h] of [[60, 356, 260, 40], [-50, 262, 40, 150], [170, 262, 40, 150]]) box(x, y, w, h, 16, RF, WD, { k: 2, kind: 'gable', rise: 14 });
                box(60, 176, 140, 36, 14, RF, WD, { k: 2, kind: 'gable', rise: 12 });
                a.paint(60, 108, 130, 50, (u, v) => {
                    const e = Math.hypot(u / 65, v / 25) + 0.08 * Math.sin(Math.atan2(v, u) * 5);
                    return e < 0.84 ? [126, 204, 212, 0.4] : e < 1 ? [112, 110, 114] : null;
                });
                for (const q of [-40, -10, 26]) a.glow(60 + q, 104, 40, '255,255,255', 0.5, 12);
                for (const [x, y] of [[18, 262], [104, 252], [60, 296], [24, 310], [98, 306]]) tree(x, y, 13, SN[1]);
                for (const [x, y] of [[62, 256], [84, 284], [36, 284]]) {
                    box(x, y, 7, 7, 9, [160, 160, 164], [255, 206, 120], { k: 1, bare: 1 });
                    a.glow(x, y, 30, '255,190,100', 0.6, 6);
                }
                for (let i = 0; i < 12; i++) {
                    for (let j = 0; j < 12; j++) {
                        const x = 362 + i * 62, y = -300 + j * 60;
                        if (Math.abs(y + 60) < 40 || x > 1080) continue;
                        const nm = Math.hypot(x - 640, y - 190) < 100, c = r(i, j, 3);
                        const h = 22 + c * 46 + (Math.abs(y + 60) < 130 ? 26 : 0);
                        if (i === 6 && j === 2) {
                            box(x, y + 10, 40, 24, 16, [172, 72, 62], [244, 246, 248], { k: 2, kind: 'gable', rise: 14 });
                            box(x, y + 10, 15, 15, 40, [172, 72, 62], [244, 246, 248], { k: 1, kind: 'hip', rise: 12 });
                            continue;
                        }
                        if (i === 9 && j === 6) {
                            for (let k = 0; k < 6; k++) {
                                box(
                                    x - 16 + (k % 3) * 16, y - 10 + Math.floor(k / 3) * 20, 14, 14, 8,
                                    [[226, 90, 72], [240, 200, 100], [90, 160, 200]][k % 3], [240, 236, 226], { k: 1, kind: 'gable', rise: 5 }
                                );
                            }
                            continue;
                        }
                        box(
                            x, y, 46, 44, h, c > 0.3 ? RF : [206, 214, 226],
                            nm ? [[96, 66, 130], [60, 80, 140], [140, 54, 90]][(i + j) % 3] : [156, 168, 186], { k: nm ? 4 : 2, bare: 1 }
                        );
                        if (nm) a.glow(x, y + 24, 44, ['255,90,170', '90,190,255', '255,190,90'][(i + j) % 3], 0.5, 14);
                    }
                }
                for (let k = 0; k < 11; k++) {
                    for (const s of [-18, 18]) tree(380 + k * 58, -60 + s, 9, SN[(k + (s > 0 ? 1 : 0)) % 3]);
                }
                box(1030, -60, 44, 44, 0, [220, 96, 72], [212, 88, 66], { k: 1, kind: 'cone', rise: 150 });
                box(1030, -60, 20, 20, 74, [240, 240, 240], [214, 92, 70], { k: 1 });
                box(560, 372, 260, 26, 12, [206, 230, 240], [150, 206, 226], { k: 5, kind: 'barrel', rise: 6 });
                wood(
                    -600, -120, 1300, 900, 25,
                    (x, y) => {
                        const m = Math.hypot((x + 640) / 780, (y + 400) / 560);
                        return m < 0.26 ? 0 : m < 1.02 ? 0.74 : 0.2;
                    },
                    13, SN, 0.95
                );
                wood(100, 40, 460, 900, 25, 0.24, 12, SN, 0.9);
                wood(0, 560, 2300, 180, 25, 0.5, 12, SN, 0.9);
            }
        });
        const tripNames = [
            ['Ski Resort', -640, 470, 0, 16, 'area'], ['Ryokan', 60, 412, 0, 4, 'area'], ['Sapporo', 700, -390, 0, -4, 'area'],
            ['The Advanced Runs', -500, -210, 200, 0], ['The Chairlift', -800, 20, 90, 0], ['The Beginner Slopes', -570, 236, 0, 0],
            ['The Food Hall', -560, 400, 14, 4], ['The Hire Counter', -345, 404, 6, 8], ['The Onsen', 60, 84, 0, 0], ['The Garden', 60, 262, 0, 0],
            ['Banquet Hall', 60, 184, 14, 0], ['The Guest Rooms', 60, 366, 14, 4], ['Odori Park', 660, -60, 0, 0], ['The Clock Tower', 734, -168, 20, 0],
            ['Susukino', 640, 190, 30, 0], ['Nijo Market', 926, 60, 0, 8], ['The Underground Arcade', 560, 372, 10, 0]
        ];
        return {
            tokyo: { D: tokyo, names: tokyoNames }, isle: { D: isle, names: isleNames }, camp: { D: camp, names: campNames },
            hokkaido: { D: hok, names: tripNames }
        };
    };
