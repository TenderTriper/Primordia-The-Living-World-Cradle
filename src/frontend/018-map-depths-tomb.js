
    // ── the floors of the Great Tomb of Nazarick, each a small carved model (018 map-depths) ──
    /** F: painter by name; J: where the things of the Sixth Floor stand; jungle(ctx, m, a, near): its trees, huts and gates. The shapes are ours. */
    const TOMB_FLOORS = () => {
        const { far, set, wall, box, seg } = onCell, F = {};
        F.surface = () => {
            const n = noise(3), r = rng(9);
            const G = Array.from({ length: 230 }, () => [0.06 + r() * 0.88, 0.06 + r() * 0.88, r()]).filter(([x, y]) => !box(x, y, 0.5, 0.5, 0.19) && Math.abs(x - 0.5) > 0.03
                && ![[0.5, 0.17], [0.5, 0.83], [0.17, 0.5], [0.83, 0.5]].some(q => box(x, y, q[0], q[1], 0.09)));
            const grid = new Map();
            for (const g of G) grid.set(`${Math.floor(g[0] * 40)},${Math.floor(g[1] * 40)}`, g);
            return (u, v, o) => {
                const t = n.fbm(u * 9, v * 9, 3), p = Math.abs(u - 0.5) < 0.026 && !box(u, v, 0.5, 0.5, 0.17);
                set(o, 74 + t * 34, 104 + t * 34, 70 + t * 20);
                if (p) set(o, 128 + t * 30, 120 + t * 30, 102 + t * 24);
                const e = Math.min(u, v, 1 - u, 1 - v);
                if (e < 0.026) {
                    const gate = Math.abs(u - 0.5) < 0.05 && (v < 0.03 || v > 0.97);
                    if (gate && Math.abs(u - 0.5) < 0.028) {
                        set(o, 120, 112, 96);
                        return;
                    }
                    const z = gate ? 0.3 : 0.15 + (((u + v) * 60) % 2 < 1 ? 0.02 : 0);
                    set(o, 176, 172, 164);
                    wall(o, z, 150, 146, 142);
                    return;
                }
                const g = grid.get(`${Math.floor(u * 40)},${Math.floor(v * 40)}`);
                if (g && box(u, v, g[0], g[1], 0.009, 0.005)) {
                    set(o, 178, 184, 188);
                    wall(o, 0.05 + g[2] * 0.06, 128, 134, 140);
                }
                const tomb = (x, y, s, h) => {
                    const d = Math.max(Math.abs(u - x), Math.abs(v - y)) / s;
                    if (d > 1) return;
                    if (d > 0.86) {
                        set(o, 186, 180, 170);
                        wall(o, h * 0.12, 142, 136, 130);
                        return;
                    }
                    if (d > 0.76) {
                        set(o, 196, 190, 178);
                        wall(o, h * 0.2, 150, 144, 136);
                        return;
                    }
                    if (d > 0.6) {
                        const w = Math.abs(u - x) > Math.abs(v - y) ? v - y : u - x, col = ((w / s * 5 + 50) % 1) < 0.5;
                        if (d > 0.66 && !col) {
                            set(o, 60, 56, 64);
                            wall(o, h * 0.22, 60, 56, 64);
                            return;
                        }
                        set(o, 206, 198, 184);
                        wall(o, h * 0.66, 190, 182, 168);
                        return;
                    }
                    if (d < 0.6) {
                        const k = Math.floor((0.6 - d) / 0.6 * 4) / 4;
                        set(o, 170 + k * 40, 160 + k * 40, 150 + k * 40);
                        wall(o, h * (0.7 + k * 0.4), 156 + k * 30, 148 + k * 30, 140 + k * 30);
                    }
                };
                tomb(0.5, 0.5, 0.17, 0.66);
                for (const q of [[0.5, 0.17], [0.5, 0.83], [0.17, 0.5], [0.83, 0.5]]) tomb(q[0], q[1], 0.07, 0.3);
                for (let k = 0; k < 8; k++) {
                    const t = (k + 0.5) * Math.PI / 4, x = 0.5 + Math.cos(t) * 0.225, y = 0.5 + Math.sin(t) * 0.225;
                    if (box(u, v, x, y, 0.012)) {
                        set(o, 214, 206, 190);
                        wall(o, 0.3, 168, 160, 150);
                    }
                }
            };
        };
        F.grave = (k) => {
            const n = noise(40 + k), rn = rng(k + 5), R = Array.from({ length: 200 }, () => rn());
            return (u, v, o) => {
                const t = n.fbm(u * 14, v * 14, 3);
                set(o, 96 + t * 40, 90 + t * 38, 112 + t * 40);
                const G = 7, iu = Math.floor(u * G), iv = Math.floor(v * G), cu = u * G - iu, cv = v * G - iv;
                const id = iu * 13 + iv * 7 + k * 3, sp = Math.abs(v - 0.5) < 0.071;
                if (u < 0.03 || v < 0.03) {
                    set(o, 132, 124, 146);
                    wall(o, 0.42, 98, 90, 112);
                    return;
                }
                if (k === 2) {
                    const c = 0.62 + 0.05 * Math.sin(v * 8), d = Math.abs(u - c);
                    if (d < 0.075) {
                        if (Math.abs(v - 0.5) < 0.022) {
                            set(o, 150, 110, 70);
                            wall(o, 0.01, 90, 60, 40);
                            return;
                        }
                        o.z = -0.5;
                        set(o, 26, 22, 38);
                        return;
                    }
                }
                if (sp) {
                    set(o, 120 + t * 40, 112 + t * 38, 124 + t * 40);
                    if (k === 3) set(o, 88 + t * 30, 100 + t * 30, 146 + t * 40);
                    return;
                }
                if (cu < 0.13 && Math.abs(cv - 0.5) > 0.2 || cv < 0.13 && R[id % 200] > 0.35) {
                    set(o, 140, 132, 156);
                    wall(o, 0.24, 104, 96, 120);
                    return;
                }
                if (Math.abs(cu - 0.58) < 0.2 && Math.abs(cv - 0.58) < 0.11 + 0.02 && R[(id * 5) % 200] > 0.22) {
                    set(o, 190, 186, 200);
                    wall(o, 0.08, 128, 122, 142);
                    return;
                }
                if (R[(id * 11) % 200] > 0.82 && Math.hypot(cu - 0.3, cv - 0.3) < 0.09) {
                    set(o, 120, 255, 214);
                    o.e = 1;
                }
            };
        };
        F.lake = () => {
            const n = noise(61);
            return (u, v, o) => {
                const w = n.fbm(u * 5, v * 5, 4), d = Math.hypot((u - 0.5) / 0.43, (v - 0.5) / 0.43) + w * 0.22;
                const back = sm(0.1, -0.35, u + v - 1), shore = Math.abs(u - 0.5) < 0.1 && (v < 0.13 || v > 0.87);
                if (d > 1 && !shore) {
                    const h = sm(1, 1.25, d) * (0.16 + 0.5 * n.ridge(u * 6, v * 6, 4)) * mix(0.5, 1.25, back);
                    o.z = h;
                    const s = 66 + h * 120 + w * 30;
                    set(o, s, s * 0.86, s * 1.16);
                    return;
                }
                if (shore) {
                    const s = 128 + w * 60;
                    set(o, s, s * 0.95, s * 1.02);
                    o.z = 0.012;
                    return;
                }
                const c = 1 - clamp(d), sw = n.n(u * 13 + w * 4, v * 26);
                set(o, 26 + c * 44 + sw * 10, 38 + c * 82 + sw * 18, 104 + c * 118 + sw * 26);
                o.e = 0.35 + c * 0.35;
                if (Math.abs(u - 0.5) < 0.011) {
                    set(o, 150, 176, 220);
                    o.e = 0.6;
                }
                if (box(u, v, 0.7, 0.44, 0.06, 0.05)) {
                    const q = Math.hypot((u - 0.7) / 0.06, (v - 0.44) / 0.05);
                    if (q < 1) {
                        o.z = 0.24 * Math.sqrt(1 - q * q);
                        o.e = 0;
                        set(o, 104, 98, 126);
                    }
                }
                const cu = (u * 34) % 1, cv = (v * 34) % 1;
                if (u < 0.36 && v > 0.55 && v < 0.78 && u > 0.2 && n.n(Math.floor(u * 34) * 1.7, Math.floor(v * 34) * 1.7) > 0.25 && cu < 0.6 && cv < 0.6) {
                    set(o, 120, 128, 170);
                    wall(o, 0.05, 92, 98, 140);
                }
            };
        };
        F.ice = () => {
            const n = noise(71), r = rng(23);
            const Q = Array.from({ length: 26 }, () => [r(), r(), 0.045 + r() * 0.06, 0.16 + r() * 0.42, r() * 1.5]).filter(q => Math.hypot(q[0] - 0.52, q[1] - 0.5) > 0.25 && Math.abs(q[0] - 0.52) > 0.06).map(q => [...q, Math.cos(q[4]), Math.sin(q[4])]);
            const six = Array.from({ length: 6 }, (_, i) => [0.52 + Math.cos(i * 1.047 + 0.3) * 0.17, 0.5 + Math.sin(i * 1.047 + 0.3) * 0.17]);
            return (u, v, o) => {
                const w = n.fbm(u * 5, v * 5, 4);
                let h = 0.05 + w * 0.09 + 0.1 * n.ridge(u * 4, v * 4, 3) * sm(0.05, 0.3, Math.abs(u - 0.52));
                let s = 0;
                for (const [x, y, rd, hh, , c, s1] of Q) {
                    const a = (u - x) * c + (v - y) * s1, b = (v - y) * c - (u - x) * s1;
                    const d = (Math.abs(a) + Math.abs(b) * 1.7) / rd;
                    if (d < 1) {
                        const z = hh * (1 - d);
                        if (z > s) s = z;
                    }
                }
                if (s > h) h = s;
                const cr = Math.abs(u - 0.52 - 0.02 * Math.sin(v * 12)) < 0.02 && Math.abs(v - 0.5) > 0.12;
                if (cr) h = -0.05;
                o.z = h;
                const k = clamp(0.62 + w * 0.5 + s * 0.6);
                set(o, mix(128, 236, k), mix(176, 246, k), mix(222, 255, k));
                if (cr) set(o, 92, 146, 206);
                const d = Math.hypot(u - 0.52, v - 0.5) / 0.085;
                if (d < 1) {
                    o.z = 0.1 + 0.34 * Math.sqrt(1 - d * d);
                    set(o, 226, 238, 250);
                    const g = (Math.atan2(v - 0.5, u - 0.52) * 3 + d * 2) % 1;
                    if (Math.abs(g) < 0.12) set(o, 176, 204, 232);
                }
                for (const [x, y] of six) {
                    const q = (Math.abs(u - x) + Math.abs(v - y)) / 0.02;
                    if (q < 1) {
                        o.z = 0.46 * (1 - q * 0.6);
                        set(o, 120, 226, 255);
                        o.e = 0.75;
                    }
                }
                if (box(u, v, 0.2, 0.3, 0.075)) {
                    const e = Math.max(Math.abs(u - 0.2), Math.abs(v - 0.3));
                    set(o, 176, 196, 222);
                    if (Math.min(Math.abs(Math.abs(u - 0.2) - 0.062), 9) < 0.013 && Math.abs(Math.abs(v - 0.3) - 0.062) < 0.013) wall(o, 0.5, 126, 150, 190);
                    else if (e > 0.06) wall(o, 0.3, 132, 156, 194);
                    else if (e < 0.03) { wall(o, 0.42, 120, 144, 186); } else {
                        o.z = 0.1;
                        set(o, 120, 142, 180);
                    }
                }
            };
        };
        // the Sixth Floor in full; places: what stands where, after the book's own neighbours
        const J = {
            lake: [0.5, 0.5], tree: [0.3, 0.6], arena: [0.34, 0.25], green: [0.61, 0.9], flowers: [0.42, 0.83], plains: [0.21, 0.88], pens: [0.07, 0.56],
            mang: [0.66, 0.66], swamp: [0.81, 0.81], pits: [0.89, 0.59], twist: [0.72, 0.4], ruins: [0.6, 0.22], temple: [0.46, 0.08], cave: [0.76, 0.1],
            lava: [0.9, 0.2], fey: [0.12, 0.3]
        };
        const road = [[...J.arena], [0.3, 0.4], [0.22, 0.5], [0.24, 0.66], [0.36, 0.72], [0.5, 0.76], [0.61, 0.88]];
        const legs = road.slice(1).map((p, i) => [...road[i], ...p]);
        const onRoad = (u, v) => {          // asked for every cell of the floor: no spreading in here
            let d = 9;
            for (const q of legs) d = Math.min(d, seg(u, v, q[0], q[1], q[2], q[3]));
            return d;
        };
        F.jungle = (big) => {
            const n = noise(81), pits = [[0.89, 0.59, 0.03], [0.94, 0.68, 0.018], [0.85, 0.52, 0.016], [0.95, 0.52, 0.014]];
            return (u, v, o) => {
                const w = n.fbm(u * 6, v * 6, big ? 5 : 3), wf = big ? n.n(u * 60, v * 60) : 0;
                o.z = 0.03 + w * 0.05;
                set(o, 44 + w * 26 + wf * 8, 92 + w * 34 + wf * 10, 58 + w * 18 + wf * 6);
                const D = (p, r) => far(u - p[0], v - p[1]) / r + w * 0.35;
                const hi = sm(0.27, 0.12, far(u - 0.98, (v - 0.02) * 1.05) + w * 0.12 - 0.06);
                if (hi > 0) {
                    o.z += hi * (0.34 + n.ridge(u * 7, v * 7, 4) * 0.2);
                    const s = 104 + w * 60;
                    set(o, mix(o.r, s * 1.04, hi), mix(o.g, s * 0.98, hi), mix(o.b, s * 0.86, hi));
                }
                const pl = D(J.plains, 0.17);
                if (pl < 1) {
                    const k = sm(1, 0.7, pl);
                    set(o, mix(o.r, 148, k), mix(o.g, 168, k), mix(o.b, 88, k));
                }
                const fl = D(J.flowers, 0.1);
                if (fl < 1) {
                    const k = sm(1, 0.75, fl);
                    set(o, mix(o.r, 96, k), mix(o.g, 160, k), mix(o.b, 84, k));
                    const h = n.n(u * 90, v * 90);
                    if (h > 0.12) {
                        const c = [[255, 178, 210], [255, 226, 120], [214, 180, 255]][Math.floor(Math.abs(n.n(u * 31, v * 31)) * 9) % 3];
                        set(o, ...c);
                        o.e = 0.2;
                    }
                    if (Math.hypot(u - J.flowers[0], v - J.flowers[1]) < 0.009) {
                        set(o, 230, 224, 210);
                        wall(o, 0.2, 180, 172, 160);
                    }
                }
                const riv = Math.min(
                        seg(u, v, 0.55, 0.55, 0.66, 0.66), seg(u, v, 0.66, 0.66, 0.8, 0.8), seg(u, v, 0.8, 0.8, 0.99, 0.93), seg(u, v, 0.8, 0.8, 0.92, 0.99)
                    )
                    + n.n(u * 9, v * 9) * 0.02;
                const lk = far((u - 0.5) / 0.145, (v - 0.5) / 0.125) + w * 0.4;
                const wet = (p, r, t) => {
                    const d = D(p, r);
                    return d < 1 && n.fbm(u * 22 + 9, v * 22, 2) > t;
                };
                if (lk < 1 || riv < 0.013) {
                    o.z = 0;
                    const k = lk < 1 ? 1 - lk : 0.2;
                    set(o, 34 + 20 * k, 112 + 10 * k - 34 * k, 150 + 30 * k);
                    const s = n.n(u * 40 + w * 3, v * 80);
                    if (s > 0.42) set(o, 110, 190, 214);
                    o.e = 0.12;
                    return;
                }
                if (lk < 1.12) set(o, 176, 166, 116);
                if (wet(J.mang, 0.1, 0.02)) {
                    o.z = 0;
                    set(o, 40, 104, 116);
                }
                if (wet(J.swamp, 0.13, -0.05)) {
                    o.z = 0;
                    set(o, 44, 78, 70);
                    if (n.n(u * 50, v * 50) > 0.4) set(o, 96, 128, 74);
                }
                for (const p of pits) {
                    const d = far(u - p[0], v - p[1]) / p[2];
                    if (d < 1) {
                        o.z = -0.06 * (1 - d);
                        set(o, 150, 196, 60);
                        o.e = 0.55;
                    } else if (d < 1.4) set(o, 74, 66, 58);
                }
                if (onRoad(u, v) < 0.0085 + (big ? 0 : 0.004)) set(o, 206, 190, 150);
                const ax = (u - J.arena[0]) / 0.1, ay = (v - J.arena[1]) / 0.083, ad = far(ax, ay);
                if (ad < 1) {
                    if (ad < 0.5) {
                        o.z = 0.02;
                        set(o, 218, 196, 146);
                    } else {
                        const st = Math.floor((ad - 0.5) / 0.5 * 6), an = (Math.atan2(ay, ax) / TAU * 40 + 80) % 1;
                        const q = st % 2 ? 1 : 0.84, ga = Math.abs((Math.atan2(ay, ax) / TAU * 8 + 16) % 1 - 0.5) < 0.07 ? 0.72 : 1;
                        set(o, 214 * q * ga, 196 * q * ga, 164 * q * ga);
                        wall(o, 0.03 + st * 0.027, an < 0.45 && ad > 0.9 ? 92 : 178, an < 0.45 && ad > 0.9 ? 78 : 160, an < 0.45 && ad > 0.9 ? 66 : 132);
                    }
                } else if (ad < 1.18) {
                    o.z = 0.02;
                    set(o, 190, 172, 126);
                }
                const rx = u - J.ruins[0], ry = v - J.ruins[1];
                if (Math.abs(rx) < 0.07 && Math.abs(ry) < 0.055) {
                    set(o, 118 + w * 40, 126 + w * 40, 104 + w * 30);
                    const e = Math.abs(Math.abs(rx) - 0.062) < 0.006 || Math.abs(Math.abs(ry) - 0.047) < 0.006 || Math.abs(rx) < 0.005 && ry < 0;
                    if (e && n.n(u * 40, v * 40) > -0.22) {
                        set(o, 172, 170, 156);
                        wall(o, 0.05 + 0.1 * clamp(n.n(u * 26, v * 26) + 0.4), 128, 126, 114);
                    } else if (Math.abs(ry - 0.02) < 0.006 && ((rx * 70 + 50) % 1) < 0.35) {
                        set(o, 200, 196, 180);
                        wall(o, 0.17, 160, 156, 142);
                    }
                }
                const tx = Math.abs(u - J.temple[0]), ty = Math.abs(v - J.temple[1]), td = Math.max(tx, ty);
                if (td < 0.05) {
                    set(o, 120, 140, 92);
                    if (td < 0.032) {
                        set(o, 176, 176, 168);
                        wall(o, 0.05, 140, 140, 132);
                    }
                    if (td < 0.023) {
                        set(o, 92, 112, 104);
                        wall(o, 0.2 - td * 1.2, td > 0.017 ? 170 : 90, td > 0.017 ? 170 : 88, td > 0.017 ? 160 : 90);
                    }
                }
                if (box(u, v, J.pens[0], J.pens[1], 0.055, 0.06)) {
                    const pu = (u - J.pens[0] + 0.055) / 0.11, pv = (v - J.pens[1] + 0.06) / 0.12;
                    const c = Math.min(Math.abs(pu * 2 % 1), 1 - pu * 2 % 1, Math.abs(pv * 2 % 1), 1 - pv * 2 % 1);
                    set(o, 134, 120, 78);
                    if (c < 0.07 || pu < 0.03 || pv < 0.03) {
                        set(o, 158, 116, 70);
                        wall(o, 0.07, 112, 78, 46);
                    }
                }
                for (const [gx, gy] of [[0.875, 0.215], [0.93, 0.165]]) {
                    const q = Math.hypot(u - gx, v - gy) / 0.03;
                    if (q < 1) set(o, 150, 140, 122);
                }
                if (big && D(J.green, 0.07) < 1) set(o, 150, 150, 92);
            };
        };
        F.lava = () => {
            const n = noise(91);
            return (u, v, o) => {
                const w = n.fbm(u * 6, v * 6, 4), c = 0.52 + 0.1 * Math.sin(u * 7 + 0.6), d = Math.abs(v - c) + w * 0.03;
                const back = sm(0.16, 0.02, Math.min(u, v));
                let h = 0.05 + 0.2 * n.ridge(u * 5, v * 5, 4) * sm(0.06, 0.2, d) + back * (0.42 + w * 0.3);
                const s = 46 + h * 70 + w * 26;
                set(o, s * 1.12, s * 0.92, s * 0.96);
                if (d < 0.055) {
                    const k = 1 - d / 0.055, t = n.n(u * 16 + w * 5, v * 34);
                    o.z = -0.03;
                    set(o, 255, 84 + k * 110 + t * 60, 16 + k * 40);
                    o.e = 1;
                    if (t < -0.32) {
                        set(o, 120, 34, 18);
                        o.e = 0.6;
                    }
                    if (Math.abs(u - 0.4) < 0.014) {
                        set(o, 120, 110, 112);
                        o.z = 0.07;
                        o.e = 0;
                    }
                    return;
                }
                const cr = Math.abs(n.n(u * 8 + 4, v * 8));
                if (cr < 0.022 && d > 0.09 && back < 0.2) {
                    set(o, 255, 120, 30);
                    o.e = 0.95;
                    o.z = h * 0.8;
                    return;
                }
                o.z = h;
                for (const [x, y] of [[0.2, 0.78], [0.33, 0.88], [0.12, 0.62]]) {
                    const q = Math.hypot(u - x, v - y) / 0.05;
                    if (q < 1) {
                        o.z = 0.06 + 0.3 * (1 - Math.max(q, 0.28));
                        set(o, 84, 70, 72);
                        if (q < 0.28) {
                            set(o, 255, 170, 60);
                            o.e = 1;
                        }
                    }
                }
                if (back > 0.5 && u < 0.05 && ((v * 9) % 1) > 0.3 && ((v * 9) % 1) < 0.62) {
                    o.z = Math.min(o.z, 0.14);
                    set(o, 255, 110, 40);
                    o.e = 0.35;
                }
                const x = u - 0.76, y = v - 0.24, m = Math.max(Math.abs(x) / 0.13, Math.abs(y) / 0.09);
                if (m < 1) {
                    set(o, 150, 124, 112);
                    wall(o, m > 0.9 ? 0.08 : 0.13, 104, 80, 74);
                    if (m < 0.86) {
                        const cx = ((x + 0.13) * 34) % 1, cy = ((y + 0.09) * 34) % 1, edge = m > 0.66;
                        if (edge && cx < 0.42 && cy < 0.42) {
                            const hh = 0.3 + 0.22 * clamp(n.n(Math.floor(u * 34), Math.floor(v * 34) + 0.5) + 0.3);
                            set(o, 214, 180, 156);
                            wall(o, hh, 190, 140, 116);
                        } else if (m < 0.3) {
                            set(o, 255, 150, 50);
                            o.e = 0.9;
                            o.w = 0;
                            o.z = 0.18;
                        }
                    }
                }
            };
        };
        F.wild = () => {
            const n = noise(101);
            return (u, v, o) => {
                const w = n.fbm(u * 3.4, v * 3.4, 5), r = n.n(u * 7 + w * 2, v * 30 + w * 6);
                o.z = 0.08 + w * 0.2 + r * 0.008;
                const s = 178 + w * 60 + r * 8;
                set(o, s, s * 0.9, s * 0.74);
                if (Math.abs(n.n(u * 9 + 7, v * 9)) < 0.016 && w < 0.06) set(o, 122, 102, 80);
                const k = n.n(u * 24, v * 24);
                if (k > 0.6) {
                    o.z += (k - 0.6) * 0.8;
                    set(o, 142, 130, 116);
                }
                const d = Math.hypot(u - 0.72, v - 0.3) + w * 0.05;
                if (d < 0.13) {
                    const q = sm(0.13, 0.09, d);
                    set(o, mix(o.r, 226, q), mix(o.g, 170, q), mix(o.b, 186, q));
                }
            };
        };
        F.royal = () => {
            const n = noise(111), tint = [[214, 206, 196], [196, 206, 222], [220, 200, 188], [204, 214, 200]];
            return (u, v, o) => {
                const t = n.n(u * 30, v * 30);
                set(o, 232 + t * 10, 226 + t * 10, 216 + t * 10);
                if (u < 0.025 || v < 0.025) {
                    set(o, 240, 226, 190);
                    const w = u < 0.025 ? v : u, p = (w * 12) % 1;
                    wall(o, 0.52, p < 0.2 ? 236 : 168, p < 0.2 ? 214 : 60, p < 0.2 ? 160 : 66);
                    return;
                }
                const c = (q, p, w) => Math.abs(q - p) < w;
                const car = c(u, 0.5, 0.036) || c(v, 0.5, 0.036), ed = c(u, 0.5, 0.048) || c(v, 0.5, 0.048);
                const hall = c(u, 0.5, 0.075) || c(v, 0.5, 0.075);
                if (car) {
                    set(o, 178, 30, 46);
                    return;
                }
                if (ed) {
                    set(o, 236, 196, 104);
                    return;
                }
                if (hall) return;
                const qu = u < 0.5 ? (u - 0.025) / 0.4 : (u - 0.575) / 0.425, qv = v < 0.5 ? (v - 0.025) / 0.4 : (v - 0.575) / 0.425;
                const a = Math.floor(qu * 2), b = Math.floor(qv * 2), fu = qu * 2 - a, fv = qv * 2 - b;
                const id = (u < 0.5 ? 0 : 1) + (v < 0.5 ? 0 : 2), T = tint[(id + a + b * 2) % 4];
                set(o, T[0] + t * 8, T[1] + t * 8, T[2] + t * 8);
                const door = Math.abs(fu - 0.5) < 0.14 || Math.abs(fv - 0.5) < 0.14;
                if ((fu < 0.06 || fv < 0.06 || fu > 0.95 || fv > 0.95) && !door) {
                    set(o, 250, 246, 238);
                    wall(o, 0.2, 206, 196, 186);
                    return;
                }
                const k = (id * 4 + a * 2 + b * 3) % 7, du = fu - 0.52, dv = fv - 0.52, d = Math.hypot(du, dv);
                if (k === 0 && d < 0.26) {
                    set(o, 124, 78, 50);
                    wall(o, 0.07, 88, 54, 34);
                } else if (k === 1 && d < 0.32) {
                    set(o, 88, 194, 222);
                    o.e = 0.4;
                } else if (k === 2 && Math.abs(du) < 0.3 && Math.abs(dv) < 0.13) {
                    set(o, 246, 240, 230);
                    wall(o, 0.08, 120, 78, 52);
                } else if (k === 3 && Math.abs(du) < 0.16 && dv < 0.2 && dv > -0.32) {
                    set(o, dv < -0.18 ? 252 : 120, dv < -0.18 ? 250 : 92, dv < -0.18 ? 244 : 178);
                    wall(o, 0.08, 92, 66, 128);
                } else if (k === 4 && (fu < 0.22 || fu > 0.8)) {
                    set(o, 140, 96, 62);
                    wall(o, 0.15, 170, 90, 70);
                } else if (k === 5 && Math.abs(du) < 0.1 && Math.abs(dv) < 0.3) {
                    set(o, 52, 132, 92);
                    wall(o, 0.07, 96, 62, 38);
                } else if (k === 6 && d < 0.34) {
                    set(o, 186, 60, 74);
                    if (d < 0.12) {
                        set(o, 255, 226, 150);
                        o.e = 0.9;
                    }
                }
            };
        };
        F.throne = () => {
            const n = noise(121);
            return (u, v, o) => {
                const chk = (Math.floor(u * 26) + Math.floor(v * 26)) % 2, t = n.n(u * 20, v * 20) * 6;
                set(o, 62 + chk * 14 + t, 66 + chk * 14 + t, 84 + chk * 16 + t);
                if (u < 0.03 || v < 0.03) {
                    const w = u < 0.03 ? v : u, p = (w * 14) % 1;
                    set(o, 236, 208, 140);
                    const ban = u < 0.03 && p > 0.25 && p < 0.75;
                    wall(
                        o, 0.72, ban ? [150, 60, 110, 40, 160, 90, 50][Math.floor(w * 14) % 7] : 72,
                        ban ? [40, 60, 40, 90, 120, 40, 80][Math.floor(w * 14) % 7] : 64, ban ? [60, 140, 120, 100, 60, 60, 130][Math.floor(w * 14) % 7] : 92
                    );
                    return;
                }
                if (Math.abs(v - 0.24) < 0.012 || Math.abs(v - 0.76) < 0.012) {
                    if (Math.abs(u - 0.7) > 0.05) {
                        set(o, 214, 190, 134);
                        wall(o, 0.26, 120, 108, 130);
                        return;
                    }
                }
                if (v < 0.24) {
                    const s = (u * 12) % 1;
                    if (s < 0.4 && v > 0.06 && v < 0.2) {
                        set(o, 120, 82, 54);
                        const c = Math.floor(v * 90) % 4;
                        wall(o, 0.24, [170, 64, 70, 150][c], [70, 96, 130, 120][c], [60, 140, 90, 60][c]);
                        return;
                    }
                    set(o, 116, 88, 66);
                    return;
                }
                if (v > 0.76) {
                    const s = (u * 9) % 1;
                    if (Math.abs(s - 0.5) < 0.16 && Math.abs(v - 0.9) < 0.022) {
                        set(o, 176, 190, 206);
                        wall(o, 0.27, 110, 124, 146);
                        return;
                    }
                    set(o, 74, 82, 104);
                    return;
                }
                if (Math.abs(v - 0.5) < 0.034) set(o, 190, 34, 44);
                else if (Math.abs(v - 0.5) < 0.046) set(o, 240, 200, 106);
                if (u > 0.18) {
                    const s = (u * 9) % 1;
                    for (const y of [0.33, 0.67]) {
                        const q = Math.hypot((s - 0.5) / 9, v - y);
                        if (q < 0.021) {
                            set(o, 255, 240, 206);
                            wall(o, 0.6, 232, 222, 208);
                            return;
                        }
                    }
                }
                const d = Math.max(Math.abs(u - 0.1) / 0.09, Math.abs(v - 0.5) / 0.13);
                if (d < 1) {
                    const k = Math.floor((1 - d) * 5) / 5;
                    set(o, 206 + k * 40, 190 + k * 40, 160 + k * 40);
                    wall(o, 0.04 + k * 0.14, 176, 156, 128);
                    if (Math.abs(v - 0.5) < 0.034) set(o, 200, 40, 50);
                    if (u < 0.115 && u > 0.06 && Math.abs(v - 0.5) < 0.042) {
                        const back = u < 0.085, h = back ? 0.78 - Math.abs(v - 0.5) * 7 : 0.3;
                        set(o, 168, 236, 255);
                        wall(o, h, 120, 214, 246);
                        o.e = 0.6;
                    }
                }
            };
        };
        F.gold = () => {
            const n = noise(131);
            return (u, v, o) => {
                const w = n.fbm(u * 5, v * 5, 4), d = Math.hypot(u - 0.52, v - 0.55), g = n.n(u * 120, v * 120);
                set(o, 74, 62, 60);
                if (u < 0.03 || v < 0.03) {
                    set(o, 150, 124, 78);
                    wall(o, 0.62, 78, 62, 66);
                    if (u < 0.03 && Math.abs(v - 0.55) < 0.07) { wall(o, 0.62, 6, 4, 10); }
                    return;
                }
                const lane = Math.abs(v - 0.55) < 0.04;
                if (d > 0.12 && !lane) {
                    o.z = sm(0.12, 0.3, d) * sm(0.04, 0.16, Math.abs(v - 0.55)) * (0.12 + 0.55 * Math.abs(w) + 0.16 * n.ridge(u * 3, v * 3, 2)) + g * 0.012;
                    const k = 0.8 + g * 0.35;
                    set(o, 240 * k, 184 * k, 66 * k);
                    o.e = 0.12;
                    if (g > 0.62) {
                        set(o, 255, 248, 200);
                        o.e = 1;
                    }
                    if (g < -0.7) {
                        const c = [[90, 220, 255], [255, 90, 120], [120, 255, 170]][Math.floor(u * 90) % 3];
                        set(o, ...c);
                        o.e = 0.9;
                    }
                }
                if (d < 0.018) {
                    set(o, 170, 176, 186);
                    wall(o, 0.14, 110, 116, 128);
                }
            };
        };
        const jungle = (ctx, m, a, near) => {
            const r = rng(77);
            const n = noise(81), n2 = noise(5), L = [];
            const N = near ? 2600 : 520;
            for (let i = 0; i < N; i++) {
                const u = r(), v = r();
                const w = n.fbm(u * 6, v * 6, 3);
                const by = (p, d) => Math.hypot(u - p[0], v - p[1]) + w * 0.03 < d;
                if (u < 0.012 || v < 0.012 || u > 0.985 || v > 0.985) continue;
                if (by(J.lake, 0.165) || by(J.arena, 0.125) || by(J.plains, 0.15) || by(J.flowers, 0.095) || by(J.tree, 0.075) || by(J.pens, 0.085)
                    || by(J.temple, near ? 0.05 : 0.06) || by(J.green, 0.075) || by([0.9, 0.19], 0.075) || by([0.745, 0.085], 0.045)) continue;
                if (onRoad(u, v) < (near ? 0.016 : 0.022)) continue;
                const sw = by(J.swamp, 0.13), mg = by(J.mang, 0.1), tw = by(J.twist, 0.1), ru = by(J.ruins, 0.09);
                const pit = by(J.pits, 0.055);
                if (sw && r() < 0.86 || pit && r() < 0.8 || ru && r() < 0.93) continue;
                const hi = Math.hypot(u - 0.98, v - 0.02) < 0.24;
                if (hi && r() < 0.72) continue;
                L.push([
                    u, v, (near ? 0.021 : 0.036) * (0.7 + r() * 0.6) * (mg ? 0.8 : 1) * (sw ? 0.7 : 1),
                    tw ? 'twist' : mg || sw ? 'mang' : n2.n(u * 5, v * 5) > 0.1 ? 'leaf' : 'jungle', i
                ]);
            }
            if (near) {
                for (let i = 0; i < 15; i++) {
                    const t = i * 2.4, q = 0.012 + i * 0.0036;
                    L.push([J.green[0] + Math.cos(t) * q, J.green[1] + Math.sin(t) * q, 0, 'hut', i]);
                }
            }
            L.push(
                [J.tree[0], J.tree[1], near ? 0.118 : 0.15, 'big', 0], [0.875, 0.215, near ? 0.03 : 0.05, 'gate', '255,122,40'],
                [0.93, 0.165, near ? 0.03 : 0.05, 'gate', '120,214,255'], [0.735, 0.075, near ? 0.034 : 0.05, 'cave', 0]
            );
            L.sort((p, q) => p[0] + p[1] - q[0] - q[1]);
            for (const [u, v, q, t, i] of L) {
                const [x, y] = m.at(u, v, m.z(u, v)), R = q * a;
                if (t === 'hut') {
                    const h = a * 0.017;
                    ctx.fillStyle = '#6d4a2c';
                    ctx.fillRect(x - h * 0.7, y - h * 0.8, h * 1.4, h * 0.9);
                    ctx.fillStyle = '#c99a55';
                    ctx.beginPath();
                    ctx.moveTo(x - h * 1.1, y - h * 0.7);
                    ctx.lineTo(x, y - h * 1.9);
                    ctx.lineTo(x + h * 1.1, y - h * 0.7);
                    ctx.fill();
                    ctx.fillStyle = '#ffd98a';
                    ctx.fillRect(x - h * 0.2, y - h * 0.5, h * 0.4, h * 0.5);
                } else if (t === 'gate' || t === 'cave') {
                    const w = R * 0.62;
                    const arch = (k, dy = 0) => {
                        ctx.beginPath();
                        ctx.moveTo(x - w * k, y + dy);
                        ctx.lineTo(x - w * k, y - R * 0.9);
                        ctx.arc(x, y - R * 0.9, w * k, Math.PI, 0);
                        ctx.lineTo(x + w * k, y + dy);
                        ctx.closePath();
                    };
                    arch(1.5);
                    ctx.fillStyle = t === 'cave' ? '#6f675c' : '#8d8578';
                    ctx.fill();
                    arch(1.28);
                    ctx.fillStyle = t === 'cave' ? '#4a443e' : '#b9b0a0';
                    ctx.fill();
                    arch(1);
                    ctx.fillStyle = t === 'cave' ? '#07090c' : `rgb(${i})`;
                    ctx.fill();
                    if (t === 'gate') {
                        glow(ctx, x, y - R * 0.8, R * 2.4, i, 0.6);
                        arch(0.5);
                        ctx.fillStyle = 'rgba(255,255,255,.55)';
                        ctx.fill();
                    }
                } else if (t === 'big') {
                    ctx.fillStyle = 'rgba(0,12,8,.45)';
                    ctx.beginPath();
                    ctx.ellipse(x + R * 0.5, y + R * 0.1, R * 1.1, R * 0.4, 0, 0, 7);
                    ctx.fill();
                    ctx.fillStyle = '#5c4029';
                    ctx.beginPath();
                    ctx.moveTo(x - R * 0.55, y + R * 0.12);
                    ctx.quadraticCurveTo(x - R * 0.2, y - R * 0.1, x - R * 0.22, y - R * 0.9);
                    ctx.lineTo(x + R * 0.24, y - R * 0.9);
                    ctx.quadraticCurveTo(x + R * 0.22, y - R * 0.1, x + R * 0.6, y + R * 0.14);
                    ctx.quadraticCurveTo(x, y + R * 0.02, x - R * 0.55, y + R * 0.12);
                    ctx.fill();
                    ctx.fillStyle = '#3d2a1b';
                    ctx.fillRect(x + R * 0.04, y - R * 0.9, R * 0.18, R * 0.9);
                    ctx.fillStyle = '#ffd98a';
                    for (const [dx, dy] of [[-0.1, -0.24], [0.02, -0.46], [-0.12, -0.62]]) {
                        ctx.beginPath();
                        ctx.arc(x + dx * R, y + dy * R, R * 0.05, 0, 7);
                        ctx.fill();
                    }
                    for (const [dx, dy, q2] of [[-0.62, -1.02, 0.5], [0.62, -1, 0.52], [0, -1.12, 0.66], [-0.34, -1.42, 0.5], [0.36, -1.4, 0.48], [0, -1.68, 0.42]]) crown(ctx, x + dx * R, y + dy * R + q2 * R * 0.8, q2 * R, 'leaf', Math.round(dx * 9 + 20));
                } else crown(ctx, x, y, Math.max(3, R), t, i);
            }
        };
        return { F, J, jungle };
    };
