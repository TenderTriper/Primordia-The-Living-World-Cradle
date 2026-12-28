
    // ── towns: terraces, walls, water, rows of houses along rings and streets, and a small model for every kind of landmark ──
    const rad = (d) => d * Math.PI / 180;
    // roofs [r] and walls [w] of a part of a town
    const MAP_ROOFS = {
        clay: { r: [[190, 94, 62], [174, 82, 56], [204, 114, 76], [160, 74, 54], [182, 106, 80]], w: [228, 214, 190] },
        slate: { r: [[78, 106, 150], [90, 120, 162], [66, 92, 134], [104, 128, 164]], w: [236, 234, 228] },
        shack: { r: [[124, 106, 88], [108, 94, 80], [140, 120, 96], [96, 86, 78], [130, 98, 76]], w: [122, 106, 90] },
        teal: { r: [[70, 134, 160], [92, 154, 176], [58, 116, 146], [204, 118, 86], [112, 168, 184]], w: [240, 236, 226] },
        brown: { r: [[136, 92, 64], [120, 80, 58], [150, 106, 74], [108, 76, 60], [160, 116, 84]], w: [214, 200, 174] },
        grey: { r: [[118, 124, 134], [104, 110, 122], [134, 138, 146], [94, 102, 116]], w: [206, 202, 192] },
        gold: { r: [[222, 178, 92], [206, 158, 78], [234, 196, 118], [190, 142, 76], [214, 170, 104]], w: [248, 242, 226] },
        sand: { r: [[176, 110, 72], [158, 96, 66], [192, 130, 86], [142, 84, 62], [200, 146, 98]], w: [222, 198, 156] },
        snow: { r: [[236, 241, 248], [224, 232, 243], [242, 246, 251], [210, 220, 234]], w: [156, 122, 96] },
        red: { r: [[170, 62, 56], [152, 52, 52], [186, 80, 66], [134, 50, 50]], w: [236, 226, 206] },
        white: { r: [[214, 220, 230], [198, 206, 220], [226, 230, 236], [122, 150, 192], [140, 166, 202]], w: [246, 246, 244] }
    };
    const MAP_LEAVES = [[58, 112, 56], [74, 130, 62], [46, 96, 56], [88, 140, 70]];
    /** How far a point is from a line of points (shut: a closed one). */
    const lineDist = (x, y, P, shut) => {
        let d = 1e9;
        for (let i = 0, n = P.length; i + (shut ? 0 : 1) < n; i++) {
            const [a, b] = P[i], [p, q] = P[(i + 1) % n], dx = p - a, dy = q - b;
            const t = clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1));
            d = Math.min(d, Math.hypot(x - a - dx * t, y - b - dy * t));
        }
        return d;
    };
    /** Is a point insideOf a closed line? */
    const insideOf = (x, y, E) => {
        let c = false;
        for (let i = 0, j = E.length - 1; i < E.length; j = i++) {
            const [a, b] = E[i], [p, q] = E[j];
            if ((b > y) !== (q > y) && x < (p - a) * (y - b) / (q - b) + a) c = !c;
        }
        return c;
    };
    const ring = (r, n = 72, c = [0, 0], ry = r) => Array.from({ length: n + 1 }, (_, i) => [c[0] + Math.cos(i / n * TAU) * r, c[1] + Math.sin(i / n * TAU) * ry]);
    /** The point r metres from the middle, d degrees round (0 = east, 90 = south). */
    const pol = (d, r) => [Math.cos(rad(d)) * r, Math.sin(rad(d)) * r];
    /** The degrees of a point round the middle. */
    const angd = (x, y) => (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
    /** Do degrees g lie between a and b, going round? */
    const between = (g, a, b) => {
        const t = ((g - a) % 360 + 360) % 360;
        return t <= ((b - a) % 360 + 360) % 360 || a === b;
    };
    /** Colours for the open country, water and paving, written into o. g: fine noise, t: wide noise. */
    const paintIn = {
        grass: (o, x, y, N, c = [96, 136, 74]) => {
            const g = N.n(x * 0.09, y * 0.09), t = N.fbm(x * 0.006, y * 0.006, 3);
            o.r = c[0] + t * 26 + g * 10;
            o.g = c[1] + t * 22 + g * 10;
            o.b = c[2] + t * 12 + g * 7;
        },
        fields: (o, x, y, N, c, s = 74) => {
            paintIn.grass(o, x, y, N, c);
            const i = Math.floor((x + N.n(y * 0.01, 1) * 20) / s), j = Math.floor((y + N.n(x * 0.01, 7) * 20) / (s * 0.8));
            const k = h2(i, j, 5);
            if (k < 0.5) return;
            const F = [[176, 164, 92], [140, 156, 82], [196, 178, 104], [118, 146, 76], [160, 134, 92]][Math.floor(h2(i, j, 6) * 5)];
            const st = ((h2(i, j, 7) > 0.5 ? x : y) / 5 % 1 + 1) % 1 < 0.3 ? 0.9 : 1;
            const e = Math.min(((x + N.n(y * 0.01, 1) * 20) % s + s) % s, ((y + N.n(x * 0.01, 7) * 20) % (s * 0.8) + s * 0.8) % (s * 0.8));
            if (e < 3) return;
            const q = 0.55;
            o.r = mix(o.r, F[0] * st, q);
            o.g = mix(o.g, F[1] * st, q);
            o.b = mix(o.b, F[2] * st, q);
        },
        water: (o, x, y, N, deep = 1) => {
            const w = N.n(x * 0.05, y * 0.12), t = N.fbm(x * 0.008, y * 0.008, 2);
            o.r = mix(64, 20, deep) + w * 9 + t * 6;
            o.g = mix(150, 86, deep) + w * 11 + t * 10;
            o.b = mix(184, 132, deep) + w * 10 + t * 10;
            o.e = 0.35;
            o.u = 1;
        },
        pave: (o, x, y, N, c) => {
            const g = N.n(x * 0.5, y * 0.5), t = N.n(x * 0.03, y * 0.03);
            o.r = c[0] + g * 9 + t * 10;
            o.g = c[1] + g * 9 + t * 10;
            o.b = c[2] + g * 8 + t * 9;
        }
    };
    /** What a town is built with, on the relief a (018-map-relief). Every piece stands on the ground's own height. */
    function townKit(a) {
        const { box, h0, free, cells, tree, road, disc, pave, glow, put, N } = a;
        const B = (x, y, w, h, z, t, s, ex = {}) => box(x, y, w, h, z, t, s, { bare: 1, k: 3, ...ex, base: h0(x, y) + (ex.base || 0) });
        const pick = (L, ...k) => L[Math.floor(h2(...k) * L.length)];
        const q3 = (x, y) => [Math.round(x * 3), Math.round(y * 3)];
        const house = (x, y, w, d, h, rot, pal, ex = {}) => {
            if (!free(x, y, Math.min(w, d) * 0.42)) return 0;
            const [i, j] = q3(x, y), c = pick(pal.r, i, j, 2), hh = h * (0.8 + 0.45 * h2(i, j, 3)), flat = ex.flat;
            B(
                x, y, w * 0.97, d * 0.97, hh, c, pal.w.map((v) => v * (0.94 + 0.1 * h2(i, j, 4))),
                {
                    rot, kind: flat ? 'flat' : h2(i, j, 5) < (ex.hip || 0.2) ? 'hip' : 'gable', rise: flat ? 0 : d * (ex.steep || 0.42),
                    bare: flat ? 0 : 1
                }
            );
            K.homes++;
            return 1;
        };
        /** Rows of houses back to back along rings: from r0 to r1, blocks of `cut` houses with a lane between. */
        const rings = (o) => {
            const { c = [0, 0], r0, r1, hw = 13, hd = 11, gap = 8, cut = 7, lane = 7, pal, h = 7, dens = 0.97, from = 0, to = 0, ry = 1, test } = o;
            for (let r = r0, n = 0; r + 2 * hd <= r1 + 1; r += 2 * hd + gap, n++) {
                const rm = r + hd, nb = Math.max(4, Math.round(TAU * rm / (cut * hw + lane))), tot = nb * (cut * hw + lane);
                for (let row = 0; row < 2; row++) {
                    const rr = r + hd / 2 + row * hd;
                    for (let b = 0; b < nb; b++) {
                        for (let i = 0; i < cut; i++) {
                            const g = (b * (cut * hw + lane) + lane / 2 + hw * (i + 0.5)) / tot * TAU + n * 0.21;
                            if (from !== to && !between(g * 180 / Math.PI % 360, from, to)) continue;
                            const x = c[0] + Math.cos(g) * rr, y = c[1] + Math.sin(g) * rr * ry;
                            if (test && !test(x, y) || h2(...q3(x, y), 9) > dens) continue;
                            house(x, y, hw * rr / rm * (TAU * rm / tot), hd, h, g + Math.PI / 2, pal, o);
                        }
                    }
                }
            }
        };
        /** The same on a straight grid, turned by `an` degrees, wherever test(x, y) says so. */
        const grid = (o) => {
            const { c = [0, 0], an = 0, size = 520, hw = 13, hd = 11, gap = 8, cut = 6, lane = 8, pal, h = 7, dens = 0.97, test } = o;
            const co = Math.cos(rad(an)), si = Math.sin(rad(an)), bw = cut * hw + lane, bh = 2 * hd + gap;
            for (let j = -Math.ceil(size / bh); j <= size / bh; j++) {
                for (let i = -Math.ceil(size / bw); i <= size / bw; i++) {
                    for (let row = 0; row < 2; row++) {
                        for (let k = 0; k < cut; k++) {
                            const lx = i * bw + lane / 2 + hw * (k + 0.5), ly = j * bh + gap / 2 + hd * (row + 0.5);
                            const x = c[0] + lx * co - ly * si, y = c[1] + lx * si + ly * co;
                            if (test && !test(x, y) || h2(...q3(x, y), 9) > dens) continue;
                            house(x, y, hw, hd, h, rad(an), pal, o);
                        }
                    }
                }
            }
        };
        /** Crooked huts, no streets to speak of. */
        const shacks = ({ test, step = 11, x0 = -560, x1 = 560, y0 = -560, y1 = 560, pal = MAP_ROOFS.shack, dens = 0.8, h = 4.5 }) => {
            for (let x = x0; x < x1; x += step) {
                for (let y = y0; y < y1; y += step) {
                    const i = Math.round(x), j = Math.round(y), px = x + (h2(i, j, 1) - 0.5) * step * 0.7;
                    const py = y + (h2(i, j, 2) - 0.5) * step * 0.7;
                    if (h2(i, j, 3) > dens || !test(px, py)) continue;
                    const s = 6.5 + h2(i, j, 4) * 4;
                    if (!free(px, py, s * 0.42)) continue;
                    B(
                        px, py, s, s * 0.8, h * (0.7 + 0.6 * h2(i, j, 5)), pick(pal.r, i, j, 6), pal.w,
                        { rot: (h2(i, j, 7) - 0.5) * 1.5, kind: h2(i, j, 8) < 0.6 ? 'gable' : 'flat', rise: 2.2, k: 1 }
                    );
                    K.homes++;
                }
            }
        };
        const tower = (x, y, r, h, wall, roof, rise = r * 2.3, ex = {}) => B(x, y, r * 2, r * 2, h, roof, wall, { kind: 'cone', rise, k: 3, ...ex });
        /** A wall along points at a height of its own, with battlements and towers; gates are cut by the streets drawn after it. */
        const wall = (P, w, z, c = [206, 200, 188], s = [170, 162, 150], ex = {}) => {
            road(P, w, c, { z, side: s });
            let L = 0;
            for (let i = 0; i + 1 < P.length; i++) {
                const [p, q] = P[i], [u, v] = P[i + 1], l = Math.hypot(u - p, v - q), n = Math.max(1, Math.round(l / 5));
                const nx = -(v - q) / l, ny = (u - p) / l;
                for (let k = 0; k < n; k++) {
                    for (const o of [-1, 1]) {
                        const x = mix(p, u, k / n) + nx * o * (w / 2 - 0.8), y = mix(q, v, k / n) + ny * o * (w / 2 - 0.8);
                        box(x, y, 2.4, 2.4, z + 1.8, c, s, { k: 1, bare: 1 });
                    }
                }
                if (ex.every) {
                    for (let d = 0; d < l; d += 1) {
                        if ((L + d) % ex.every < 1) {
                            const x = mix(p, u, d / l), y = mix(q, v, d / l);
                            box(x, y, ex.r * 2, ex.r * 2, z + (ex.up || 6), ex.roof || c, s, { k: 1, kind: 'cone', rise: ex.roof ? ex.r * 1.9 : 1.2 });
                        }
                    }
                }
                L += l;
            }
        };
        const gate = (x, y, d, w = 15, z = 22, roof = [120, 70, 60], stone = [196, 188, 174]) => {
            const nx = Math.cos(rad(d + 90)), ny = Math.sin(rad(d + 90)), b = h0(x, y);
            for (const s of [-1, 1]) {
                box(x + nx * s * (w / 2 + 5), y + ny * s * (w / 2 + 5), 12, 12, b + z, roof, stone, { k: 3, kind: 'cone', rise: 13 });
            }
        };
        const street = (P, w, c, hz) => road(P, w, c, hz ? { hz } : {});
        const church = (x, y, s, wall = [238, 234, 226], roof = [92, 116, 156], ex = {}) => {
            const w = s * 0.5;
            disc(x, y, s * 0.78, s * 0.86, ex.yard || [206, 198, 182]);
            B(x, y, w, s * 1.15, s * 0.42, roof, wall, { kind: 'gable', axis: 'y', rise: w * 0.6 });
            B(x, y - s * 0.12, s * 0.95, w * 0.62, s * 0.36, roof, wall, { kind: 'gable', axis: 'x', rise: w * 0.4 });
            if (ex.dome) {
                B(x, y - s * 0.12, w * 0.9, w * 0.9, s * 0.62, ex.dome, wall, { kind: 'dome', rise: w * 0.55, k: 3 });
            }
            const T = ex.twin ? [-1, 1] : [0];
            for (const q of T) {
                B(x + q * w * 0.52, y + s * 0.52, w * 0.42, w * 0.42, s * 0.86, roof, wall, { kind: 'hip', rise: s * 0.42 });
            }
            glow(x, y + s * 0.6, s * 0.3, '255,214,140', 0.4, h0(x, y) + s * 0.2);
        };
        /** Seats going down to the sand. */
        const arena = (x, y, rx, ry, h, wall = [214, 200, 176], sand = [222, 196, 146]) => {
            const b = h0(x, y);
            cells(x, y, rx * 2, ry * 2, (q, u, v) => {
                const e = Math.hypot(u / rx, v / ry);
                if (e > 1) return;
                if (e > 0.9) return put(q, b + h, wall.map(c => c * 1.06), wall.map(c => c * 0.86), 3);
                if (e > 0.46) {
                    const l = Math.floor((e - 0.46) / 0.44 * 7);
                    const g = Math.abs((Math.atan2(v / ry, u / rx) / TAU * 14 + 28) % 1 - 0.5) < 0.05;
                    return put(q, b + 1.5 + h * 0.84 * l / 7, wall.map(c => c * (g ? 1.12 : l % 2 ? 0.82 : 0.94)), wall.map(c => c * 0.7), 1);
                }
                const n = N.n((x + u) * 0.4, (y + v) * 0.4) * 10;
                put(q, b + 0.6, sand.map(c => c + n), sand, 0);
            });
        };
        const market = (x, y, r, ex = {}) => {
            disc(x, y, r, r, ex.c || [204, 192, 170]);
            disc(x, y, r * 0.2, r * 0.2, [176, 172, 166]);
            B(x, y, r * 0.34, r * 0.34, 1.6, [96, 184, 214], [190, 186, 180], { kind: 'dome', rise: 0.6, k: 1, e: 0.3 });
            B(x, y, r * 0.09, r * 0.09, 6, [214, 210, 202], [200, 196, 188], { k: 1 });
            const S = [[214, 86, 72], [236, 184, 84], [90, 148, 196], [112, 168, 104], [238, 232, 218], [170, 104, 168]];
            for (let k = 0, n = Math.max(6, Math.round(r * 0.5)); k < n; k++) {
                for (const e of [0.5, 0.78]) {
                    const g = k / n * TAU + e, px = x + Math.cos(g) * r * e, py = y + Math.sin(g) * r * e;
                    if (h2(k, x, e * 10) < 0.2) continue;
                    B(px, py, 5.4, 4.2, 3, S[(k + (e > 0.6 ? 2 : 0)) % 6], [170, 130, 90], { k: 1, kind: 'gable', rise: 1.8, rot: g + Math.PI / 2 });
                }
            }
        };
        const park = (x, y, rx, ry, ex = {}) => {
            disc(x, y, rx, ry, ex.c || [104, 152, 78]);
            if (ex.pond !== 0) {
                disc(x, y + ry * 0.1, rx * 0.36, ry * 0.32, [206, 200, 186]);
                disc(x, y + ry * 0.1, rx * 0.28, ry * 0.24, [86, 176, 204], 0.35);
            }
            for (let k = 0, n = Math.round(rx * ry / 26); k < n; k++) {
                const g = h2(k, x, 1) * TAU, e = Math.sqrt(0.2 + 0.72 * h2(k, y, 2));
                tree(x + Math.cos(g) * rx * e, y + Math.sin(g) * ry * e, 3.2 + h2(k, 3, 3) * 2, pick(ex.trees || MAP_LEAVES, k, 1, 4));
            }
        };
        const graves = (x, y, w, h, ex = {}) => {
            pave(x, y, w, h, ex.c || [92, 118, 82], null);
            const z = h0(x, y);
            for (const P of [
                [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2]], [[x - w / 2, y - h / 2], [x - w / 2, y + h / 2]],
                [[x + w / 2, y - h / 2], [x + w / 2, y + h / 2]], [[x - w / 2, y + h / 2], [x - 5, y + h / 2]],
                [[x + 5, y + h / 2], [x + w / 2, y + h / 2]]
            ]) road(P, 2.4, [206, 202, 194], { z: z + 4, side: [168, 162, 154] });
            for (let i = 0; i < w / 7 - 2; i++) {
                for (let j = 0; j < h / 8 - 2; j++) {
                    const px = x - w / 2 + 9 + i * 7, py = y - h / 2 + 11 + j * 8;
                    if (Math.abs(px - x) < 4 || h2(i, j, x) < 0.12) continue;
                    B(px, py, 2.6, 1.2, 2.6, [222, 222, 218], [184, 184, 182], { k: 1 });
                }
            }
            B(x, y - h * 0.33, w * 0.2, h * 0.14, 7, [176, 180, 186], [226, 224, 218], { k: 1, kind: 'gable', axis: 'y', rise: 4 });
            for (let k = 0; k < 7; k++) {
                tree(x + (h2(k, 1, x) - 0.5) * w * 0.86, y + (h2(k, 2, x) - 0.5) * h * 0.8, 4, ex.tree || [52, 88, 62], true);
            }
        };
        /** A great house with wings, a court and a hedged garden. s: half its width. */
        const manor = (x, y, s, pal = MAP_ROOFS.slate, ex = {}) => {
            const g = ex.green || [104, 148, 80], z = h0(x, y), leaves = ex.trees || MAP_LEAVES;
            pave(x, y, s * 2.1, s * 1.9, g, null);
            pave(x, y + s * 0.5, s * 0.24, s * 0.9, [214, 206, 188], null);
            disc(x, y + s * 0.42, s * 0.24, s * 0.2, [214, 206, 188]);
            disc(x, y + s * 0.42, s * 0.12, s * 0.1, [96, 184, 210], 0.3);
            for (const P of [
                [[x - s * 1.05, y - s * 0.95], [x + s * 1.05, y - s * 0.95]], [[x - s * 1.05, y - s * 0.95], [x - s * 1.05, y + s * 0.95]],
                [[x + s * 1.05, y - s * 0.95], [x + s * 1.05, y + s * 0.95]], [[x - s * 1.05, y + s * 0.95], [x - s * 0.16, y + s * 0.95]],
                [[x + s * 0.16, y + s * 0.95], [x + s * 1.05, y + s * 0.95]]
            ]) {
                road(P, 1.8, ex.hedge || [70, 116, 62], { z: z + 3, side: ex.hedge ? ex.hedge.map(v => v * 0.8) : [52, 88, 50] });
            }
            const c = pick(pal.r, Math.round(x), Math.round(y), 1), w = pal.w;
            B(x, y - s * 0.4, s * 1.4, s * 0.42, s * 0.42, c, w, { kind: 'hip', rise: s * 0.24 });
            for (const q of [-1, 1]) {
                B(x + q * s * 0.62, y - s * 0.16, s * 0.34, s * 0.7, s * 0.38, c, w, { kind: 'gable', axis: 'y', rise: s * 0.18 });
            }
            B(x, y - s * 0.26, s * 0.3, s * 0.5, s * 0.52, c, w, { kind: 'gable', axis: 'y', rise: s * 0.2 });
            if (ex.ruin) B(x + s * 0.62, y - s * 0.02, s * 0.4, s * 0.4, s * 0.1, [96, 88, 82], [110, 100, 92], { k: 1 });
            for (const [p, q] of [[-0.86, 0.72], [0.86, 0.72], [-0.86, 0.3], [0.86, 0.3], [-0.5, 0.74], [0.5, 0.74]]) tree(x + p * s, y + q * s, s * 0.12, leaves[Math.round(Math.abs(p * 7)) % leaves.length]);
        };
        const yard = (x, y, w, h, pal, ex = {}) => {
            pave(x, y, w, h, ex.c || [196, 178, 146], null);
            const c = pal.r[0];
            B(x, y - h / 2 + 5, w * 0.94, 10, 8, c, pal.w, { kind: 'gable', rise: 5 });
            for (const s of [-1, 1]) B(x + s * (w / 2 - 5), y + 2, 10, h * 0.7, 7, c, pal.w, { kind: 'gable', axis: 'y', rise: 4 });
            for (let i = 0; i < 4; i++) {
                for (let j = 0; j < 3; j++) {
                    B(x + (i - 1.5) * w * 0.13, y + (j - 0.4) * h * 0.16, 1.6, 1.6, 3, [128, 96, 68], [128, 96, 68], { k: 1 });
                }
            }
        };
        /** Four wings round a court, towers on the corners and one great tower. */
        const quad = (x, y, s, pal, ex = {}) => {
            const c = pal.r[0], w = pal.w;
            pave(x, y, s * 2, s * 1.7, ex.c || [190, 196, 176], null);
            park(x, y, s * 0.5, s * 0.36, { pond: 0, c: ex.green, trees: ex.trees });
            for (const q of [-1, 1]) {
                B(x, y + q * s * 0.68, s * 1.7, s * 0.3, s * 0.3, c, w, { kind: 'gable', rise: s * 0.14 });
                B(x + q * s * 0.82, y, s * 0.3, s * 1.2, s * 0.3, c, w, { kind: 'gable', axis: 'y', rise: s * 0.14 });
                for (const p of [-1, 1]) tower(x + q * s * 0.84, y + p * s * 0.7, s * 0.14, s * 0.46, w, c);
            }
            B(x, y - s * 0.66, s * 0.36, s * 0.36, s * 0.78, ex.dome || c, w, { kind: ex.dome ? 'dome' : 'hip', rise: s * 0.34 });
        };
        /** A royal castle: curtain wall, corner towers, a palace with a crown of spires. s: half its width. */
        const castle = (x, y, s, ex = {}) => {
            const w = ex.wall || [240, 238, 234], c = ex.roof || [70, 98, 150], st = ex.stone || [214, 208, 198], z = h0(x, y);
            const n = 8;
            disc(x, y, s, s * 0.94, ex.court || [212, 204, 188]);
            const P = ring(s * 0.94, n, [x, y], s * 0.88);
            wall(P, 4.5, z + 10, st, st.map(v => v * 0.86));
            for (let i = 0; i < n; i++) tower(P[i][0], P[i][1], s * 0.1, 17, w, c);
            if (ex.garden !== 0) {
                for (const q of [-1, 1]) park(x + q * s * 0.52, y + s * 0.42, s * 0.24, s * 0.2, { pond: 0 });
            }
            const b = (dx, dy, W, D, h, r, ax) => B(x + dx * s, y + dy * s, W * s, D * s, h, c, w, { kind: 'gable', rise: r, axis: ax, k: 3 });
            b(0, -0.28, 1.12, 0.3, 24, 9, 'x');
            b(-0.42, -0.02, 0.26, 0.66, 20, 8, 'y');
            b(0.42, -0.02, 0.26, 0.66, 20, 8, 'y');
            b(0, 0.02, 0.36, 0.6, 28, 11, 'y');
            for (const [p, q, r, h] of [
                [-0.56, -0.32, 0.1, 38], [0.56, -0.32, 0.1, 38], [-0.42, 0.32, 0.08, 30], [0.42, 0.32, 0.08, 30], [-0.2, 0.3, 0.07, 36],
                [0.2, 0.3, 0.07, 36], [0, -0.34, 0.15, 58], [-0.24, -0.4, 0.08, 46], [0.24, -0.4, 0.08, 46]
            ]) tower(x + p * s, y + q * s, r * s, h * (ex.tall || 1), w, c, r * s * 2.9);
            glow(x, y + s * 0.34, s * 0.2, '255,220,150', 0.5, z + 6);
        };
        /** A cluster of crystals. */
        const crystal = (x, y, r, h, tone = [150, 206, 240], e = 0.45) => {
            const b = h0(x, y);
            cells(x, y, r * 2.1, r * 2.1, (q, u, v) => {
                let d = 0, m = 0;
                for (let k = 0; k < 6; k++) {
                    const t = (u * Math.cos(k * TAU / 6 + 0.3) + v * Math.sin(k * TAU / 6 + 0.3)) / r;
                    if (t > d) {
                        d = t;
                        m = k;
                    }
                }
                if (d > 0.88) return;
                const s = [1.18, 1.02, 0.8, 0.72, 0.92, 1.24][m];
                put(q, b + h * (0.6 + 0.4 * (1 - d / 0.88)), tone.map(c => Math.min(255, c * s)), tone.map(c => c * (0.62 + 0.1 * (m % 2))), 1, e * 0.6);
            });
        };
        const boat = (x, y, l, g, c = [236, 230, 216]) => {
            box(x, y, l, l * 0.34, h0(x, y) + 1.6, c, [120, 84, 60], { k: 1, bare: 1, rot: rad(g) });
            box(x, y, l * 0.4, l * 0.24, h0(x, y) + 3.6, [206, 88, 74], [236, 226, 206], { k: 1, bare: 1, rot: rad(g) });
        };
        const woods = (test, step = 13, dens = 0.6, r = 5.6, tones = MAP_LEAVES, cone = 0.2, R = 620) => {
            for (let i = -Math.ceil(R / step); i < R / step; i++) {
                for (let j = -Math.ceil(R / step); j < R / step; j++) {
                    const x = (i + (h2(i, j, 21) - 0.5) * 0.8) * step, y = (j + (h2(i, j, 22) - 0.5) * 0.8) * step;
                    if (h2(i, j, 23) > dens || !test(x, y) || !free(x, y, r)) continue;
                    tree(x, y, r * (0.7 + 0.6 * h2(i, j, 24)), pick(tones, i, j, 25), h2(i, j, 26) < cone);
                }
            }
        };
        const shed = (x, y, w, h, z, pal, ex = {}) => B(x, y, w, h, z, (pal.r[1] || pal.r[0]), pal.w, { kind: 'gable', rise: Math.min(w, h) * 0.32, ...ex });
        const hall = (x, y, s, pal, ex = {}) => {
            pave(x, y + s * 0.2, s * 1.9, s * 1.6, ex.c || [204, 194, 174], null);
            B(x, y, s * 1.4, s * 0.8, s * 0.6, pal.r[0], pal.w, { kind: 'hip', rise: s * 0.34 });
            B(x, y + s * 0.34, s * 0.5, s * 0.3, s * 0.72, (pal.r[1] || pal.r[0]), pal.w, { kind: 'gable', axis: 'y', rise: s * 0.24 });
        };
        /** Round tower with four sails, facing south. */
        const mill = (x, y, r = 8, wall = [226, 214, 188], roof = [130, 78, 58]) => {
            tower(x, y, r, r * 2.6, wall, roof, r * 1.4);
            const z = h0(x, y) + r * 2.7, f = y + r;
            a.above((ctx, dot) => {
                const [cx, cy] = dot(x, f, z), l = r * 2.5 * a.PX;
                ctx.lineCap = 'round';
                for (let i = 0; i < 4; i++) {
                    const g = i * TAU / 4 + 0.5, ux = Math.cos(g), uy = Math.sin(g), w = l * 0.24;
                    ctx.fillStyle = 'rgba(244,236,218,.94)';
                    ctx.beginPath();
                    ctx.moveTo(cx + ux * l * 0.22, cy + uy * l * 0.22);
                    ctx.lineTo(cx + ux * l, cy + uy * l);
                    ctx.lineTo(cx + ux * l - uy * w, cy + uy * l + ux * w);
                    ctx.lineTo(cx + ux * l * 0.22 - uy * w, cy + uy * l * 0.22 + ux * w);
                    ctx.fill();
                    ctx.strokeStyle = '#6d5038';
                    ctx.lineWidth = Math.max(1, l * 0.05);
                    ctx.beginPath();
                    ctx.moveTo(cx, cy);
                    ctx.lineTo(cx + ux * l, cy + uy * l);
                    ctx.stroke();
                }
            });
        };
        const avenue = (P, w, gap, r = 3.6, tones = MAP_LEAVES, cone = false) => {
            for (let i = 0; i + 1 < P.length; i++) {
                const [p, q] = P[i], [u, v] = P[i + 1], l = Math.hypot(u - p, v - q), n = Math.floor(l / gap), nx = -(v - q) / l;
                const ny = (u - p) / l;
                for (let k = 0; k <= n; k++) {
                    for (const s of [-1, 1]) {
                        const x = mix(p, u, k / Math.max(1, n)) + nx * s * w, y = mix(q, v, k / Math.max(1, n)) + ny * s * w;
                        if (free(x, y, r * 0.5)) tree(x, y, r, pick(tones, k, s + 2, 3), cone);
                    }
                }
            }
        };
        const K = {
            mill, avenue, a, B, house, rings, grid, shacks, tower, wall, gate, street, church, arena, market, park, graves, manor, yard, quad, castle,
            crystal, boat, woods, shed, hall, homes: 0
        };
        return K;
    }
    /** A town description as something relief() can paint. C: { ground(x, y, o, N), build(kit), up, over, seed, slope, storey, shade }. */
    const townRelief = (C, cam) => ({
        cam, up: RELIEF_UP, over: C.over || 190, hills: 1, seed: C.seed || 5, storey: C.storey || 4.4, slope: C.slope || 0.1, shade: C.shade || 0.36,
        grain: 0.35, ground: C.ground,
        build: (a) => {
            const k = townKit(a);
            C.build(k);
            C.homes = k.homes;
        }
    });
