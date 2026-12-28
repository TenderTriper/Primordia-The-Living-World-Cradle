
    // ── the floors of the Dungeon under Rimuru's city, each a small carved model (018 map-depths) ──
    /** F: painter by name; deck(ctx, k, m, a): the trees and lights that stand on floor k. The shapes are ours; which monster waits on a floor is the book's. */
    const DUNGEON_FLOORS = () => {
        const { set, wall, box } = onCell, F = {};
        // maze: n x n cells, all of them reached; inMaze: what a point of it is; halls: a floor of such ways round the room of its guardian; blob: a round thing
        const maze = (n, seed) => {
            const r = rng(seed), R = Array(n * n).fill(1), D = Array(n * n).fill(1), seen = new Set([0]), st = [0];
            while (st.length) {
                const c = st[st.length - 1], x = c % n, y = (c / n) | 0, o = [];
                if (x) o.push([c - 1, 0]);
                if (x < n - 1) o.push([c + 1, 1]);
                if (y) o.push([c - n, 2]);
                if (y < n - 1) o.push([c + n, 3]);
                const p = o.filter(q => !seen.has(q[0]));
                if (!p.length) {
                    st.pop();
                    continue;
                }
                const [q, d] = p[(r() * p.length) | 0];
                if (d === 0) R[q] = 0;
                if (d === 1) R[c] = 0;
                if (d === 2) D[q] = 0;
                if (d === 3) D[c] = 0;
                seen.add(q);
                st.push(q);
            }
            return { n, R, D, r: Array.from({ length: n * n }, () => r()) };
        };
        const inMaze = (m, u, v, t = 0.13) => {
            const x = u * m.n, y = v * m.n, i = Math.min(m.n - 1, x | 0), j = Math.min(m.n - 1, y | 0), a = x - i, b = y - j;
            const c = j * m.n + i;
            return { w: a > 1 - t && m.R[c] || b > 1 - t && m.D[c] || a > 1 - t && b > 1 - t || i === 0 && a < t || j === 0 && b < t, a, b, c, k: m.r[c] };
        };
        const halls = (seed, fl, wl, extra, room = 0.17) => {
            const m = maze(11, seed), n = noise(seed);
            return (u, v, o) => {
                const t = n.fbm(u * 9, v * 9, 3), q = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5));
                set(o, fl[0] + t * 30, fl[1] + t * 30, fl[2] + t * 30);
                if (q < room) {
                    const e = room - q;
                    if (e < 0.018 && !(Math.abs(v - 0.5) < 0.03 && u > 0.5)) {
                        set(o, wl[0] * 1.2, wl[1] * 1.2, wl[2] * 1.2);
                        wall(o, 0.27, wl[0] * 0.9, wl[1] * 0.9, wl[2] * 0.9);
                        return;
                    }
                    set(o, fl[0] * 1.25 + t * 20, fl[1] * 1.2 + t * 20, fl[2] * 1.2 + t * 20);
                    extra && extra(u, v, o, null, t, n);
                    return;
                }
                const z = inMaze(m, u, v);
                if (z.w) {
                    set(o, wl[0] + t * 24, wl[1] + t * 24, wl[2] + t * 24);
                    wall(o, 0.15, wl[0] * 0.72, wl[1] * 0.72, wl[2] * 0.72);
                    return;
                }
                if (z.k > 0.93 && box(z.a, z.b, 0.45, 0.45, 0.16)) {
                    set(o, 255, 206, 96);
                    wall(o, 0.05, 190, 130, 40);
                    o.e = 0.5;
                    return;
                }
                if (z.k < 0.06 && box(z.a, z.b, 0.45, 0.45, 0.1)) {
                    set(o, 255, 170, 80);
                    o.e = 1;
                    return;
                }
                extra && extra(u, v, o, z, t, n);
            };
        };
        const blob = (u, v, o, x, y, r, h, c, e = 0) => {
            const q = Math.hypot(u - x, v - y) / r;
            if (q < 1) {
                o.z = Math.max(o.z, h * Math.sqrt(1 - q * q));
                o.w = 0;
                set(o, ...c);
                o.e = e;
                return true;
            }
            return false;
        };
        F.d10 = () => halls(11, [104, 118, 112], [146, 156, 160], (u, v, o, z, t, n) => {
            if (n.n(u * 14, v * 14) > 0.3) set(o, 84, 124, 82);
            if (!z) {
                for (let k = 0; k < 8; k++) {
                    const a = k * 0.785 + 0.3, x = (u - 0.5) * Math.cos(a) + (v - 0.5) * Math.sin(a);
                    const y = (v - 0.5) * Math.cos(a) - (u - 0.5) * Math.sin(a);
                    if (x > 0.02 && x < 0.095 && Math.abs(y) < 0.005) {
                        set(o, 20, 16, 26);
                        wall(o, 0.07 - Math.abs(x - 0.05) * 0.6, 12, 10, 18);
                    }
                }
                blob(u, v, o, 0.5, 0.5, 0.05, 0.13, [34, 26, 44]);
                blob(u, v, o, 0.53, 0.53, 0.026, 0.1, [54, 30, 46]);
                if (box(u, v, 0.548, 0.548, 0.006)) {
                    set(o, 255, 60, 60);
                    o.e = 1;
                }
            }
        });
        F.d20 = () => halls(29, [132, 108, 80], [156, 128, 96], (u, v, o, z) => {
            if (!z) {
                for (let k = 0; k < 12; k++) {
                    const x = 0.4 + k * 0.018, y = 0.5 + Math.sin(k * 0.9) * 0.05;
                    blob(u, v, o, x, y, 0.021, 0.08, k % 2 ? [150, 44, 34] : [110, 30, 30]);
                }
            }
        });
        F.d30 = () => halls(37, [118, 78, 62], [150, 100, 76], (u, v, o, z) => {
            if (!z) {
                if (Math.hypot(u - 0.5, v - 0.5) < 0.022) {
                    set(o, 255, 150, 50);
                    o.e = 1;
                }
                for (let k = 0; k < 6; k++) {
                    const a = k * 1.047, x = 0.5 + Math.cos(a) * 0.09, y = 0.5 + Math.sin(a) * 0.09;
                    if (box(u, v, x, y, k ? 0.012 : 0.017)) {
                        set(o, 196, 74, 62);
                        wall(o, k ? 0.13 : 0.2, 150, 50, 46);
                    }
                }
            }
        });
        F.d40 = () => halls(43, [58, 104, 110], [92, 132, 136], (u, v, o, z, t, n) => {
            if (n.n(u * 7, v * 7) > 0.02 && z) {
                set(o, 40, 126, 150);
                o.e = 0.2;
            }
            if (!z) {
                for (let k = 0; k < 26; k++) {
                    const a = k * 0.33, r = 0.1 - k * 0.0028;
                    blob(
                        u, v, o, 0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r, 0.022, 0.05 + k * 0.006,
                        k > 23 ? [226, 214, 120] : k % 3 ? [54, 66, 118] : [92, 104, 168]
                    );
                }
            }
        });
        F.dtrap = () => halls(53, [98, 94, 108], [132, 124, 140], (u, v, o, z, t, n) => {
            if (z) {
                if (z.k > 0.62 && z.k < 0.76 && box(z.a, z.b, 0.45, 0.45, 0.3)) {
                    o.z = -0.12;
                    set(o, 12, 8, 16);
                    return;
                }
                if (z.k > 0.76 && z.k < 0.86 && Math.abs(z.b - 0.45) < 0.05) {
                    set(o, 255, 60, 80);
                    o.e = 1;
                    o.z = 0.05;
                    return;
                }
                if (z.k > 0.86 && z.k < 0.93 && box(z.a, z.b, 0.45, 0.45, 0.3) && (((z.a * 5) | 0) + ((z.b * 5) | 0)) % 2) {
                    set(o, 196, 196, 210);
                    wall(o, 0.06, 120, 120, 134);
                    return;
                }
                if (z.k > 0.4 && z.k < 0.52) {
                    const q = Math.hypot(z.a - 0.45, z.b - 0.45);
                    if (q < 0.36) {
                        o.z = 0.09 * Math.sqrt(1 - q * q / 0.13);
                        set(o, 90, 214, 170);
                        o.e = 0.35;
                    }
                }
                return;
            }
            for (const [x, c] of [[0.44, [170, 92, 60]], [0.56, [92, 104, 170]]]) {
                if (box(u, v, x, 0.5, 0.022)) {
                    set(o, ...c);
                    wall(o, 0.24, c[0] * 0.7, c[1] * 0.7, c[2] * 0.7);
                }
            }
        });
        F.dmach = () => {
            const n = noise(59);
            return (u, v, o) => {
                const gx = u * 9 % 1, gy = v * 9 % 1, i = (u * 9) | 0, j = (v * 9) | 0, k = Math.abs(n.n(i * 3.1, j * 2.7)) * 3 % 1;
                set(o, 96, 110, 126);
                if (gx < 0.05 || gy < 0.05) set(o, 54, 64, 78);
                if (u < 0.02 || v < 0.02) {
                    set(o, 150, 164, 180);
                    wall(o, 0.42, 78, 92, 110);
                    if (((u + v) * 18 % 1) < 0.2) {
                        o.sr = 80;
                        o.sg = 220;
                        o.sb = 255;
                    }
                    return;
                }
                const q = Math.hypot(u - 0.5, v - 0.5);
                if (q < 0.17) {
                    set(o, 70, 82, 98);
                    if (Math.abs(q - 0.155) < 0.007) {
                        set(o, 80, 220, 255);
                        o.e = 1;
                    }
                    if (box(u, v, 0.5, 0.5, 0.05, 0.036)) {
                        set(o, 196, 176, 130);
                        wall(o, 0.4, 150, 128, 88);
                        if (box(u, v, 0.505, 0.5, 0.022, 0.018)) {
                            set(o, 220, 200, 150);
                            wall(o, 0.54, 168, 146, 102);
                        }
                    }
                    for (const y of [-0.056, 0.056]) {
                        if (box(u, v, 0.5, 0.5 + y, 0.02, 0.018)) {
                            set(o, 170, 150, 108);
                            wall(o, 0.33, 128, 108, 72);
                        }
                    }
                    return;
                }
                if (Math.abs(u - 0.5) < 0.012 || Math.abs(v - 0.5) < 0.012) {
                    set(o, 80, 210, 250);
                    o.e = 0.85;
                    return;
                }
                if (k > 0.62 && box(gx, gy, 0.5, 0.5, 0.3)) {
                    const h = 0.08 + k * 0.16;
                    set(o, 140, 152, 168);
                    wall(o, h, 88, 100, 118);
                    const c = Math.hypot(gx - 0.5, gy - 0.5);
                    if (k > 0.86 && c < 0.2) {
                        set(o, 255, 150, 60);
                        o.e = 0.9;
                    }
                } else if (k < 0.12 && Math.hypot(gx - 0.5, gy - 0.5) < 0.3) {
                    set(o, 184, 160, 110);
                    wall(o, 0.17, 130, 108, 70);
                } else if (k > 0.3 && k < 0.36 && Math.abs(gx - 0.5) < 0.05) {
                    set(o, 255, 70, 90);
                    o.e = 1;
                }
            };
        };
        F.ddead = () => {
            const n = noise(67);
            return (u, v, o) => {
                const t = n.fbm(u * 8, v * 8, 3), G = 10, i = (u * G) | 0, j = (v * G) | 0, a = u * G - i, b = v * G - j;
                const k = Math.abs(n.n(i * 2.3 + 1, j * 3.7)) * 4 % 1, d = Math.max(Math.abs(u - 0.4), Math.abs(v - 0.4));
                set(o, 78 + t * 26, 74 + t * 24, 92 + t * 28);
                if (d < 0.17) {
                    const s = Math.floor((0.17 - d) / 0.17 * 6);
                    set(o, 74 + s * 12, 68 + s * 11, 90 + s * 13);
                    wall(o, 0.06 + s * 0.085, 52, 46, 68);
                    if (s > 4) {
                        set(o, 120, 255, 190);
                        o.e = 1;
                    }
                    if (Math.abs(v - 0.4) < 0.018 && u > 0.4) {
                        set(o, 110, 230, 176);
                        o.e = 0.5;
                    }
                    return;
                }
                if (d < 0.2) return;
                if (Math.abs(v - 0.4) < 0.026 || Math.abs(u - 0.4) < 0.026) {
                    set(o, 120 + t * 20, 112 + t * 20, 132 + t * 20);
                    return;
                }
                if (k > 0.5 && box(a, b, 0.5, 0.5, 0.3, 0.26)) {
                    set(o, 124, 116, 142);
                    wall(o, 0.08 + k * 0.16, 82, 74, 100);
                    if (b > 0.5 && b < 0.56) set(o, 160, 152, 178);
                } else if (k < 0.34) {
                    const x = a * 3 % 1, y = b * 3 % 1;
                    if (Math.abs(x - 0.5) < 0.18 && Math.abs(y - 0.5) < 0.1) {
                        set(o, 168, 162, 184);
                        wall(o, 0.07, 112, 104, 130);
                    }
                } else if (k > 0.44 && Math.hypot(a - 0.5, b - 0.5) < 0.12) {
                    set(o, 120, 255, 190);
                    o.e = 1;
                }
            };
        };
        F.dbug = () => {
            const n = noise(73);
            return (u, v, o) => {
                const t = n.fbm(u * 6, v * 6, 3), S = 11, y = v * S / 0.866, j = Math.round(y), x = u * S - (j & 1) * 0.5;
                const i = Math.round(x), dx = Math.abs(x - i), dy = Math.abs(y - j) * 0.866;
                const hx = Math.max(dx, dx * 0.5 + dy * 0.866), k = Math.abs(n.n(i * 1.9, j * 2.9)) * 4 % 1;
                const comb = n.fbm(i * 0.22, j * 0.22, 2) > -0.06;
                if (!comb) {
                    set(o, 70 + t * 30, 100 + t * 36, 52 + t * 20);
                    o.z = 0.03 + t * 0.06;
                    return;
                }
                const h = 0.08 + 0.26 * k * sm(0.95, 0.2, (u + v) / 2);
                if (hx > 0.42) {
                    set(o, 246, 196, 96);
                    wall(o, h + 0.05, 176, 116, 40);
                    return;
                }
                if (k > 0.75) {
                    set(o, 255, 190, 60);
                    o.e = 0.75;
                    o.z = h;
                } else if (k < 0.18) {
                    set(o, 244, 236, 206);
                    wall(o, h + 0.02, 176, 150, 96);
                } else {
                    set(o, 120, 78, 32);
                    o.z = h - 0.02;
                }
            };
        };
        F.dbeast = () => {
            const n = noise(79);
            return (u, v, o) => {
                const w = n.fbm(u * 4, v * 4, 4), d = Math.hypot(u - 0.62, v - 0.6);
                set(o, 148 + w * 50, 170 + w * 40, 84 + w * 26);
                o.z = 0.04 + Math.max(0, w) * 0.22;
                const back = sm(0.62, 0.2, u + v);
                if (back > 0) {
                    o.z += back * (0.2 + 0.32 * n.ridge(u * 6, v * 6, 3));
                    set(o, mix(o.r, 168, back), mix(o.g, 150, back), mix(o.b, 122, back));
                }
                if (Math.abs(v - 0.3 - 0.12 * Math.sin(u * 6)) < 0.016 && back < 0.4) {
                    set(o, 70, 160, 190);
                    o.z = 0.02;
                    o.e = 0.2;
                }
                if (d < 0.17) {
                    set(o, 206, 192, 158);
                    o.z = 0.045;
                    const x = u - 0.62, y = v - 0.6;
                    if (box(x, y, 0, 0, 0.075, 0.05)) {
                        const r = 1 - Math.abs(y) / 0.05;
                        set(o, 150, 54, 58);
                        wall(o, 0.16 + r * 0.1, 236, 224, 200);
                    }
                    if (box(x, y, 0.02, 0, 0.03, 0.03)) {
                        const r = 1 - Math.abs(y) / 0.03;
                        set(o, 170, 62, 62);
                        wall(o, 0.3 + r * 0.08, 236, 224, 200);
                    }
                    if (d > 0.158) {
                        set(o, 180, 70, 62);
                        wall(o, 0.08, 140, 50, 46);
                    }
                }
            };
        };
        F.dwork = () => {
            const n = noise(83);
            return (u, v, o) => {
                const g = n.n(u * 40, v * 40), a = u < 0.5, b = v < 0.5;
                if (Math.abs(u - 0.5) < 0.022 || Math.abs(v - 0.5) < 0.022) {
                    set(o, 150, 146, 140);
                    return;
                }
                if (a && b) {
                    set(o, 104, 88, 80);
                    const h = 0.32 * Math.max(0, n.fbm(u * 9, v * 9, 3) + 0.24) * sm(0, 0.08, Math.min(0.5 - u, 0.5 - v));
                    o.z = h;
                    set(o, 150 + g * 26, 92 + g * 18, 66 + g * 12);
                    if (g > 0.6) set(o, 206, 214, 226);
                } else if (!a && b) {
                    const x = (u - 0.5) * 2, y = v * 2;
                    set(o, 92, 90, 98);
                    if (box(x, y, 0.42, 0.42, 0.24, 0.2)) {
                        set(o, 124, 128, 142);
                        wall(o, 0.24 + ((x * 6 % 1) * 0.05), 96, 88, 92);
                    }
                    for (const c of [0.26, 0.44, 0.62]) {
                        if (Math.hypot(x - c, y - 0.34) < 0.055) {
                            set(o, 60, 52, 52);
                            wall(o, 0.52, 150, 92, 72);
                            if (Math.hypot(x - c, y - 0.34) < 0.03) {
                                set(o, 255, 140, 40);
                                o.e = 1;
                            }
                        }
                    }
                    if (box(x, y, 0.5, 0.78, 0.36, 0.04)) {
                        set(o, 255, 140, 40);
                        o.e = 1;
                    }
                } else if (a) {
                    set(o, 92, 146, 76);
                    const r = Math.floor(v * 40) % 3;
                    if (r && n.n(u * 80, v * 80) > -0.2) {
                        set(o, ...[[246, 190, 214], [252, 232, 150], [196, 172, 250]][Math.floor(v * 13) % 3]);
                        o.z = 0.02;
                        o.e = 0.12;
                    }
                } else {
                    set(o, 176, 140, 84);
                    const x = (u - 0.5) * 12, y = (v - 0.5) * 12, i = x | 0, j = y | 0;
                    if (Math.hypot(x - i - 0.5, y - j - 0.5) < 0.36 && (i + j * 2) % 3) {
                        set(o, 255, 198, 70);
                        wall(o, 0.13, 206, 140, 40);
                        o.e = 0.25;
                    }
                }
            };
        };
        F.dlab = () => {
            const n = noise(89), r = rng(8);
            const H = Array.from({ length: 46 }, () => [0.34 + r() * 0.42, 0.36 + r() * 0.4, r()]).filter(([x, y]) => Math.hypot(x - 0.55, y - 0.56) < 0.2 && Math.abs(x - 0.55) > 0.02 && Math.abs(y - 0.56) > 0.02);
            return (u, v, o) => {
                const w = n.fbm(u * 6, v * 6, 3), d = Math.hypot(u - 0.55, v - 0.56);
                set(o, 52 + w * 24, 98 + w * 30, 60 + w * 18);
                o.z = 0.03 + w * 0.05;
                if (d < 0.22) {
                    set(o, 132, 150, 96);
                    o.z = 0.035;
                    if (Math.abs(u - 0.55) < 0.013 || Math.abs(v - 0.56) < 0.013 || Math.abs(d - 0.12) < 0.009) set(o, 214, 200, 166);
                    for (const [x, y, k] of H) {
                        if (box(u, v, x, y, 0.017, 0.013)) {
                            const q = 1 - Math.abs(v - y) / 0.013;
                            set(o, ...(k > 0.6 ? [92, 128, 160] : k > 0.3 ? [178, 104, 74] : [120, 150, 96]));
                            wall(o, 0.09 + q * 0.035, 232, 214, 170);
                        }
                    }
                    if (box(u, v, 0.55, 0.48, 0.034, 0.022)) {
                        set(o, 196, 120, 80);
                        wall(o, 0.17, 240, 220, 176);
                    }
                    if (box(u, v, 0.66, 0.6, 0.026, 0.02)) {
                        set(o, 104, 206, 224);
                        wall(o, 0.05, 210, 204, 196);
                        o.e = 0.3;
                    }
                }
                if (box(u, v, 0.86, 0.36, 0.06, 0.05)) {
                    set(o, 206, 214, 222);
                    wall(o, box(u, v, 0.86, 0.36, 0.034, 0.028) ? 0.17 : 0.09, 150, 164, 182);
                    if (box(u, v, 0.87, 0.37, 0.012)) {
                        set(o, 120, 226, 255);
                        o.e = 1;
                    }
                }
                const rv = Math.abs(v - 0.88 - 0.04 * Math.sin(u * 8));
                if (rv < 0.014) {
                    set(o, 64, 150, 180);
                    o.z = 0.01;
                    o.e = 0.2;
                }
            };
        };
        F.dquake = () => {
            const n = noise(97), r = rng(4), P = Array.from({ length: 34 }, () => [r(), r(), r()]);
            return (u, v, o) => {
                let a = 9, b = 9, k = 0;
                const x = u + n.n(u * 8, v * 8) * 0.02, y = v + n.n(u * 8 + 5, v * 8) * 0.02;
                for (const p of P) {
                    const d = Math.hypot(x - p[0], y - p[1]);
                    if (d < a) {
                        b = a;
                        a = d;
                        k = p[2];
                    } else if (d < b) b = d;
                }
                const t = n.fbm(u * 12, v * 12, 3);
                if (b - a < 0.014) {
                    o.z = -0.12;
                    set(o, 70, 34, 22);
                    if (k > 0.5) {
                        set(o, 255, 130, 50);
                        o.e = 0.8;
                    }
                    return;
                }
                const h = 0.06 + k * 0.32;
                set(o, 176 + t * 40 - k * 20, 138 + t * 34 - k * 16, 96 + t * 26);
                wall(o, h, 122, 90, 62);
                for (const [cx, cy] of [[0.3, 0.68], [0.74, 0.36]]) {
                    const q = Math.hypot(u - cx, v - cy) / 0.075;
                    if (q < 1) {
                        o.w = 0;
                        o.z = 0.05 * q;
                        set(o, 60 + 90 * (1 - q), 30, 110 + 120 * (1 - q));
                        o.e = 0.7;
                        if (Math.abs(q - 0.7) < 0.08 || Math.abs(q - 0.35) < 0.06) set(o, 206, 150, 255);
                    }
                }
            };
        };
        F.dbolt = () => {
            const n = noise(103);
            return (u, v, o) => {
                const w = n.fbm(u * 5, v * 5, 4), c = n.n(u * 7, v * 7);
                set(o, 74 + w * 30, 82 + w * 32, 116 + w * 40);
                o.z = 0.05 + Math.max(0, w) * 0.24;
                for (const [x, y] of [[0.24, 0.3], [0.7, 0.24], [0.5, 0.55], [0.24, 0.76], [0.78, 0.7]]) {
                    const d = Math.max(Math.abs(u - x), Math.abs(v - y));
                    if (d < 0.034) {
                        set(o, 176, 186, 214);
                        wall(o, d < 0.013 ? 0.6 : 0.16, 104, 112, 146);
                        if (d < 0.013) {
                            set(o, 236, 246, 255);
                            o.e = 1;
                        }
                    } else if (d < 0.1 && Math.abs(c) < 0.05) {
                        set(o, 200, 220, 255);
                        o.e = 1;
                    }
                }
            };
        };
        F.dfrost = () => {
            const n = noise(107), r = rng(31);
            const Q = Array.from({ length: 30 }, () => [r(), r(), 0.04 + r() * 0.05, 0.18 + r() * 0.44]);
            return (u, v, o) => {
                const w = n.fbm(u * 5, v * 5, 4);
                let h = 0.05 + w * 0.12, s = 0;
                for (const [x, y, rd, hh] of Q) {
                    const d = (Math.abs(u - x) + Math.abs(v - y) * 1.2) / rd;
                    if (d < 1) s = Math.max(s, hh * (1 - d));
                }
                if (s > h) h = s;
                o.z = h;
                const k = clamp(0.6 + w * 0.5 + s * 0.7);
                set(o, mix(120, 238, k), mix(174, 248, k), mix(224, 255, k));
                if (Math.abs(n.n(u * 6 + 3, v * 6)) < 0.025 && s < 0.05) {
                    set(o, 70, 150, 214);
                    o.e = 0.3;
                    o.z = 0;
                }
            };
        };
        F.dfire = () => {
            const n = noise(109);
            return (u, v, o) => {
                const w = n.fbm(u * 5, v * 5, 4), l = n.fbm(u * 3.4 + 7, v * 3.4, 3);
                if (l > 0.1) {
                    const t = n.n(u * 22, v * 22 + w * 6);
                    o.z = -0.02;
                    set(o, 255, 110 + t * 60 + l * 80, 24 + l * 60);
                    o.e = 1;
                    if (t < -0.45) {
                        set(o, 140, 40, 20);
                        o.e = 0.6;
                    }
                    return;
                }
                o.z = 0.05 + (0.1 - l) * 0.34 + 0.12 * n.ridge(u * 7, v * 7, 3);
                const s = 60 + w * 30 + o.z * 50;
                set(o, s * 1.16, s * 0.86, s * 0.84);
                if (0.1 - l < 0.03) {
                    set(o, 214, 92, 40);
                    o.e = 0.6;
                }
                const q = Math.hypot(u - 0.3, v - 0.3) / 0.17;
                if (q < 1) {
                    o.z = Math.max(o.z, 0.08 + 0.52 * (1 - Math.max(q, 0.24)));
                    set(o, 92 - q * 20, 66 - q * 10, 66 - q * 10);
                    o.e = 0;
                    if (q < 0.24) {
                        set(o, 255, 190, 80);
                        o.e = 1;
                    } else if (Math.abs(Math.sin(Math.atan2(v - 0.3, u - 0.3) * 2.5 + q * 3)) < 0.16) {
                        set(o, 255, 120, 40);
                        o.e = 0.95;
                    }
                }
            };
        };
        F.dlast = () => {
            const n = noise(113);
            return (u, v, o) => {
                const chk = (Math.floor(u * 18) + Math.floor(v * 18)) % 2, t = n.n(u * 20, v * 20) * 6;
                set(o, 70 + chk * 14 + t, 60 + chk * 12 + t, 92 + chk * 18 + t);
                if (u < 0.025 || v < 0.025) {
                    set(o, 222, 190, 120);
                    wall(o, 0.55, 70, 56, 96);
                    return;
                }
                const wl = Math.abs(u - 0.36) < 0.013 && Math.abs(v - 0.55) > 0.05
                    || u < 0.36 && (Math.abs(v - 0.3) < 0.012 || Math.abs(v - 0.55) < 0.012 && u < 0.22 || Math.abs(v - 0.78) < 0.012);
                if (wl) {
                    set(o, 226, 200, 140);
                    wall(o, 0.24, 110, 92, 130);
                    return;
                }
                if (u < 0.36) {
                    const x = u / 0.36;
                    if (v < 0.3) {
                        set(o, 150, 112, 76);
                        if (v < 0.07 || x > 0.2 && x < 0.8 && v > 0.14 && v < 0.18) {
                            const c = Math.floor(u * 110) % 4;
                            set(o, 130, 88, 56);
                            wall(o, 0.2, [190, 70, 74, 220][c], [80, 110, 150, 190][c], [70, 170, 90, 90][c]);
                        }
                    } else if (v < 0.55) {
                        set(o, 60, 78, 104);
                        if (u < 0.07) {
                            set(o, 110, 220, 255);
                            wall(o, 0.24, 80, 200, 255);
                            o.e = 0.9;
                        }
                    } else if (v < 0.78) {
                        set(o, 176, 186, 196);
                        if (box(x, v, 0.5, 0.67, 0.22, 0.03)) {
                            set(o, 120, 236, 190);
                            wall(o, 0.09, 150, 160, 176);
                            o.e = 0.4;
                        }
                    } else {
                        set(o, 190, 170, 200);
                        if (box(x, v, 0.5, 0.89, 0.2, 0.03)) {
                            set(o, 246, 170, 226);
                            wall(o, 0.09, 150, 130, 170);
                            o.e = 0.4;
                        }
                    }
                    return;
                }
                const x = u - 0.68, y = v - 0.52, d = Math.hypot(x, y), a = Math.atan2(y, x);
                if (d < 0.27) {
                    const w = Math.sin(a * 3 - d * 34);
                    set(o, 80 + 50 * (1 - d / 0.27), 50 + 40 * (1 - d / 0.27), 150 + 70 * (1 - d / 0.27));
                    if (w > 0.72) {
                        set(o, 236, 206, 120);
                        o.e = 0.9;
                    } else o.e = 0.35;
                    if (d > 0.258) {
                        set(o, 236, 206, 120);
                        o.e = 0.6;
                    }
                }
                if (d < 0.09) {
                    const k = Math.floor((0.09 - d) / 0.09 * 4);
                    set(o, 120 + k * 30, 96 + k * 28, 160 + k * 22);
                    wall(o, 0.05 + k * 0.045, 82, 64, 120);
                    o.e = 0;
                }
                for (let k = 0; k < 8; k++) {
                    const t2 = k * 0.785 + 0.39;
                    if (Math.hypot(x - Math.cos(t2) * 0.225, y - Math.sin(t2) * 0.225) < 0.017) {
                        set(o, 246, 226, 170);
                        wall(o, 0.5, 130, 108, 166);
                        o.e = 0;
                    }
                }
            };
        };
        F.dtop = () => {
            const n = noise(127), r = rng(5);
            const Q = [];
            for (let i = 0; i < 19; i++) {
                for (let j = 0; j < 19; j++) {
                    const x = (i + 0.5) / 19, y = (j + 0.5) / 19;
                    if (Math.hypot(x - 0.5, y - 0.5) > 0.27 && i % 5 !== 2 && j % 5 !== 2) Q[j * 19 + i] = r();
                }
            }
            return (u, v, o) => {
                const t = n.n(u * 30, v * 30), q = Math.hypot(u - 0.5, v - 0.5);
                set(o, 172 + t * 10, 164 + t * 10, 146 + t * 10);
                const i = (u * 19) | 0, j = (v * 19) | 0, a = u * 19 - i, b = v * 19 - j, k = Q[j * 19 + i];
                if (k != null && box(a, b, 0.5, 0.5, 0.36, 0.33)) {
                    const g = 1 - Math.abs(b - 0.5) / 0.33;
                    set(o, ...(k > 0.66 ? [92, 116, 150] : k > 0.33 ? [184, 98, 72] : [150, 108, 78]));
                    wall(o, 0.09 + g * 0.05, 226, 208, 170);
                    return;
                }
                if (q < 0.22) {
                    if (q < 0.1) {
                        set(o, 226, 200, 146);
                        if (q < 0.035) {
                            set(o, 130, 80, 255);
                            o.e = 1;
                        }
                        return;
                    }
                    const s = Math.floor((q - 0.1) / 0.12 * 6);
                    const g = Math.abs((Math.atan2(v - 0.5, u - 0.5) / TAU * 14 + 28) % 1 - 0.5) < 0.07;
                    set(o, s % 2 ? 222 : 194, s % 2 ? 206 : 178, s % 2 ? 172 : 144, g ? 0.74 : 1);
                    wall(o, 0.05 + s * 0.05, 196, 176, 140);
                }
            };
        };
        const deck = (ctx, k, m, a) => {
            const r = rng(21);
            const g = (u, v, z, q, c, w) => glow(ctx, ...m.at(u, v, z), a * q, c, w);
            if (k === 'dlab' || k === 'dbeast') {
                const L = [], lab = k === 'dlab';
                for (let i = 0; i < (lab ? 460 : 120); i++) {
                    const u = 0.02 + r() * 0.95, v = 0.02 + r() * 0.95;
                    if (lab
                        ? Math.hypot(u - 0.55, v - 0.56) < 0.235 || Math.abs(u - 0.86) < 0.09 && Math.abs(v - 0.36) < 0.08
                            || Math.abs(v - 0.88 - 0.04 * Math.sin(u * 8)) < 0.03 || Math.hypot(u - 0.24, v - 0.3) < 0.07
                        : Math.hypot(u - 0.62, v - 0.6) < 0.2 || u + v < 0.5 || r() < 0.35) continue;
                    L.push([u, v, 0.034 * (0.7 + r() * 0.6), lab ? (r() > 0.5 ? 'leaf' : 'jungle') : r() > 0.8 ? 'pink' : 'leaf', i]);
                }
                if (lab) L.push([0.24, 0.3, 0.13, 'leaf', 1]);
                L.sort((p, q) => p[0] + p[1] - q[0] - q[1]);
                for (const [u, v, q, t, i] of L) {
                    const [x, y] = m.at(u, v, m.z(u, v));
                    crown(ctx, x, y, Math.max(2.5, q * a), t, i);
                }
            }
            if (k === 'dbolt') {
                ctx.save();
                ctx.lineJoin = 'round';
                for (const [u, v] of [[0.24, 0.3], [0.78, 0.7], [0.5, 0.55]]) {
                    const [x, y] = m.at(u, v, 0.6), h = a * (0.42 + r() * 0.12);
                    glow(ctx, x, y - h * 0.4, a * 0.34, '150,180,255', 0.5);
                    for (const [w, c] of [[a * 0.03, 'rgba(140,170,255,.6)'], [a * 0.012, '#f4f8ff']]) {
                        const q = rng(Math.round(u * 100));
                        ctx.strokeStyle = c;
                        ctx.lineWidth = w;
                        ctx.beginPath();
                        ctx.moveTo(x, y);
                        for (let i = 1; i < 6; i++) ctx.lineTo(x + (q() - 0.5) * a * 0.17, y - h * i / 5);
                        ctx.stroke();
                    }
                }
                ctx.restore();
            }
            if (k === 'dfire') {
                g(0.3, 0.3, 0.5, 0.4, '255,130,40', 0.6);
                g(0.6, 0.6, 0, 0.6, '255,100,30', 0.35);
            }
            if (k === 'dlast') {
                g(0.68, 0.52, 0.2, 0.55, '170,120,255', 0.6);
                g(0.06, 0.42, 0.2, 0.25, '110,210,255', 0.5);
            }
            if (k === 'ddead') g(0.4, 0.4, 0.5, 0.5, '110,255,190', 0.45);
            if (k === 'dmach') g(0.5, 0.5, 0.1, 0.45, '80,210,255', 0.4);
            if (k === 'dwork') g(0.75, 0.2, 0.2, 0.4, '255,140,50', 0.5);
            if (k === 'dquake') {
                g(0.3, 0.68, 0, 0.24, '170,110,255', 0.6);
                g(0.74, 0.36, 0, 0.24, '170,110,255', 0.6);
            }
            if (k === 'dfrost') g(0.5, 0.4, 0.3, 0.6, '170,225,255', 0.3);
            if (k === 'dtop') g(0.5, 0.5, 0, 0.3, '150,100,255', 0.75);
        };
        return { F, deck };
    };
