
    // ── a place seen from above with real heights: a city, a campus, an island, a house. North is up, everything is in metres ──
    const RELIEF_UP = 0.95;     // how much the heights of towns and houses are stretched
    /**
     * Paints D on ctx (W x H pixels). D: cam { x, y, w }, ground(x, y, o, N) fills o with colour, height and light of one point, build(api) puts
     * the roads, houses and trees on it. up = how much heights are stretched, over = the tallest thing, storey = height of a floor,
     * hills = things stand on the ground's own height. Returns at(x, y, z): the pixel of a point.
     */
    function relief(ctx, W, H, D) {
        const cam = D.cam, PX = W / cam.w, ZK = (D.up || 0.9) * PX, X0 = cam.x - cam.w / 2, Y0 = cam.y - cam.w * H / W / 2;
        const HH = H + Math.ceil((D.over || 50) * ZK), n = W * HH, Z = new Float32Array(n), C = new Uint8ClampedArray(n * 3);
        const S = new Uint8ClampedArray(n * 3), K = new Uint8Array(n), E = new Float32Array(n), U = new Uint8Array(n);
        const N = noise(D.seed || 77), G = [], ON = [], o = {}, ST = (D.storey || 3.4) * ZK;
        for (let yy = 0, q = 0; yy < HH; yy++) {
            const y = Y0 + yy / PX;
            for (let xx = 0; xx < W; xx++, q++) {
                o.r = o.g = o.b = 90;
                o.z = 0;
                o.e = 0;
                o.u = 0;
                o.s = 0;
                D.ground(X0 + xx / PX, y, o, N);
                const p = q * 3;
                C[p] = o.r;
                C[p + 1] = o.g;
                C[p + 2] = o.b;
                Z[q] = o.z * ZK;
                E[q] = o.e;
                U[q] = o.u;
                if (o.s) {
                    K[q] = 1;
                    S[p] = o.sr;
                    S[p + 1] = o.sg;
                    S[p + 2] = o.sb;
                }
            }
        }
        const at = (x, y) => [(x - X0) * PX, (y - Y0) * PX];
        const idx = (x, y) => {
            const a = Math.round((x - X0) * PX), b = Math.round((y - Y0) * PX);
            return a < 0 || b < 0 || a >= W || b >= HH ? -1 : b * W + a;
        };
        const st = (q, c, k = 1) => {
            const p = q * 3;
            C[p] = c[0] * k;
            C[p + 1] = c[1] * k;
            C[p + 2] = c[2] * k;
        };
        const sd = (q, c) => {
            const p = q * 3;
            S[p] = c[0];
            S[p + 1] = c[1];
            S[p + 2] = c[2];
        };
        const cells = (x, y, w, h, fn) => {
            const [a, b] = at(x, y), x1 = Math.max(0, Math.floor(a - w * PX / 2));
            const x2 = Math.min(W - 1, Math.ceil(a + w * PX / 2)), y1 = Math.max(0, Math.floor(b - h * PX / 2));
            const y2 = Math.min(HH - 1, Math.ceil(b + h * PX / 2));
            for (let yy = y1; yy <= y2; yy++) {
                for (let xx = x1; xx <= x2; xx++) {
                    const u = (xx - a) / PX, v = (yy - b) / PX;
                    if (Math.abs(u) <= w / 2 && Math.abs(v) <= h / 2) fn(yy * W + xx, u, v);
                }
            }
        };
        const gr = (x, y, k) => N.n(x * k, y * k);
        const T = D.grain || 0.35;
        const pave = (x, y, w, h, c, z = 0, e = 0) => cells(x, y, w, h, (q, u, v) => {
            const g = gr(x + u, y + v, T) * 8;
            st(q, [c[0] + g, c[1] + g, c[2] + g]);
            E[q] = e;
            if (z !== null) Z[q] = z * ZK;
            K[q] = 0;
            U[q] = 1;
        });
        const disc = (x, y, rx, ry, c, e = 0, z = null) => cells(x, y, rx * 2, ry * 2, (q, u, v) => {
            if (Math.hypot(u / rx, v / ry) > 1) return;
            const g = gr(x + u, y + v, T) * 8;
            st(q, [c[0] + g, c[1] + g, c[2] + g]);
            E[q] = e;
            U[q] = 1;
            if (z !== null) {
                Z[q] = z * ZK;
                K[q] = 0;
            }
        });
        /** A road along points: colour, optional kerb and centre line. */
        const road = (P, w, c, ex = {}) => {
            for (let i = 0; i + 1 < P.length; i++) {
                const [ax, ay] = P[i], [bx, by] = P[i + 1], dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
                const L = Math.sqrt(L2), pw = w / 2 + 1.6;
                cells((ax + bx) / 2, (ay + by) / 2, Math.abs(dx) + pw * 2, Math.abs(dy) + pw * 2, (q, u, v) => {
                    const x = (ax + bx) / 2 + u, y = (ay + by) / 2 + v, t = clamp(((x - ax) * dx + (y - ay) * dy) / L2);
                    const d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
                    if (d > w / 2 + (ex.kerb ? 1.3 : 0)) return;
                    if (d > w / 2) {
                        if (!U[q] || U[q] === 3) {
                            st(q, ex.kerb);
                            U[q] = 3;
                        }
                        return;
                    }
                    const g = gr(x, y, T) * 7;
                    let k = c;
                    if (ex.dash && d < Math.max(0.35, 0.6 / PX) && (t * L % 12) < 6) k = [226, 222, 206];
                    if (ex.brick && (Math.floor(x / 2.2) + Math.floor(y / 1.1)) % 2) k = [c[0] * 0.92, c[1] * 0.9, c[2] * 0.9];
                    st(q, [k[0] + g, k[1] + g, k[2] + g]);
                    if (ex.z !== undefined) {
                        Z[q] = ex.z * ZK;
                        K[q] = 1;
                        sd(q, ex.side || [120, 120, 124]);
                    } else if (ex.hz) {
                        Z[q] = ex.hz(x, y) * ZK;
                        K[q] = 1;
                        sd(q, ex.side || [150, 144, 134]);
                    } else {
                        Z[q] = Math.min(Z[q], 0.3 * ZK);
                        K[q] = 0;
                    }
                    E[q] = 0;
                    U[q] = 2;
                });
            }
        };
        /** One building. kind: flat, gable, hip, barrel, dome, fan; k: 1 plain wall, 2 window bands, 4 balconies, 5 all glass, 6 shop fronts */
        const box = (x, y, w, h, z, top, side, ex = {}) => {
            const ro = ex.rot || 0, rc = Math.cos(ro), rs = Math.sin(ro);
            return cells(x, y, ro ? Math.abs(w * rc) + Math.abs(h * rs) : w, ro ? Math.abs(w * rs) + Math.abs(h * rc) : h, (q, u, v) => {
                if (ro) {
                    const p = u * rc + v * rs;
                    v = v * rc - u * rs;
                    u = p;
                    if (Math.abs(u) > w / 2 || Math.abs(v) > h / 2) return;
                }
                const a = Math.abs(u) / (w / 2), b = Math.abs(v) / (h / 2), kind = ex.kind || 'flat', r = ex.rise || 0;
                let zz = z, t = top, sh = 1;
                if (kind === 'gable') {
                    const l = ex.axis ? ex.axis === 'x' : w >= h;
                    zz += r * (l ? 1 - b : 1 - a);
                    if ((l ? b : a) < 0.06) sh = 1.2;
                } else if (kind === 'hip') zz += r * Math.min(1, (1 - Math.max(a, b)) * 1.7);
                else if (kind === 'barrel') {
                    const l = ex.axis ? ex.axis === 'x' : w >= h, e = l ? b : a;
                    zz += r * Math.sqrt(1 - e * e * 0.96);
                    if ((((l ? u : v) / 5 % 1) + 1) % 1 < 0.1) sh = 0.88;
                } else if (kind === 'dome') {
                    const e = Math.hypot(a, b);
                    if (e > 1) return;
                    zz += r * Math.sqrt(1 - e * e);
                    if (Math.abs((Math.atan2(v, u) / 6.2832 * 16 + 32) % 1 - 0.5) < 0.05) sh = 0.86;
                } else if (kind === 'half') {
                    const e = Math.hypot(u, v + h / 2) / h;
                    if (e > 1) return;
                    if (1 - e < 0.03) sh = 1.12;
                } else if (kind === 'cone') {
                    const e = Math.hypot(a, b);
                    if (e > 1) return;
                    zz += r * (1 - e);
                } else if (kind === 'flat') {
                    const ed = Math.min((1 - a) * w / 2, (1 - b) * h / 2);
                    if (!ex.bare && ed < Math.max(0.55, 1 / PX)) {
                        zz += 0.9;
                        sh = 1.14;
                    }
                }
                zz = (zz + (ex.base || 0)) * ZK;
                if (zz < Z[q]) return;
                Z[q] = zz;
                st(q, t, sh * (0.97 + 0.06 * gr(x + u, y + v, 0.8)));
                sd(q, side);
                K[q] = ex.k === undefined ? 2 : ex.k;
                E[q] = ex.e || 0;
                U[q] = 1;
            });
        };
        const tree = (x, y, r, tone, cone) => cells(x, y, r * 2, r * 2, (q, u, v) => {
            const e = Math.hypot(u, v) / r;
            if (e > 1) return;
            const z0 = ex0(x, y);
            const z = z0 + (cone ? r * 0.3 + r * 2.5 * (1 - e) : r * 0.55 + r * 1.1 * Math.sqrt(1 - e * e) + gr(x + u, y + v, 3.2 / r) * r * 0.26) * ZK;
            if (z < Z[q]) return;
            Z[q] = z;
            st(q, tone, 0.96 + 0.2 * gr(x + u + 9, y + v, 4.5 / r) + (v < 0 ? 0.06 : -0.04));
            sd(q, [tone[0] * 0.62, tone[1] * 0.66, tone[2] * 0.66]);
            K[q] = 7;
            E[q] = 0;
            if (!U[q]) U[q] = 4;
        });
        const ex0 = (x, y) => {
            const q = idx(x, y);
            return q < 0 ? 0 : D.hills ? Z0[q] : 0;
        };
        let Z0 = null;
        if (D.hills) Z0 = Z.slice();
        const free = (x, y, r = 0) => {
            for (const [a, b] of r ? [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]] : [[0, 0]]) {
                const q = idx(x + a, y + b);
                if (q >= 0 && U[q]) return false;
            }
            return true;
        };
        const row = (x1, y1, x2, y2, step, r, tones, cone) => {
            const L = Math.hypot(x2 - x1, y2 - y1), m = Math.max(1, Math.round(L / step));
            for (let i = 0; i <= m; i++) {
                const x = x1 + (x2 - x1) * i / m, y = y1 + (y2 - y1) * i / m;
                tree(x, y, r * (0.88 + 0.24 * h2(x * 7, y * 7, 3)), tones[Math.floor(h2(x * 5, y * 5, 4) * tones.length)], cone);
            }
        };
        const wood = (x, y, w, h, step, dens, r, tones, cone = 0) => {
            for (let a = -w / 2; a < w / 2; a += step) {
                for (let b = -h / 2; b < h / 2; b += step) {
                    const i = Math.round((x + a) / step), j = Math.round((y + b) / step), k = h2(i, j, 1);
                    const px = i * step + (h2(i, j, 2) - 0.5) * step * 0.8, py = j * step + (h2(i, j, 3) - 0.5) * step * 0.8;
                    const d = typeof dens === 'function' ? dens(px, py) : dens;
                    if (k > d || !free(px, py, r * 0.8)) continue;
                    tree(px, py, r * (0.7 + 0.6 * h2(i, j, 5)), tones[Math.floor(h2(i, j, 6) * tones.length)], h2(i, j, 7) < cone);
                }
            }
        };
        const paint = (x, y, w, h, fn) => cells(x, y, w, h, (q, u, v) => {
            const r = fn(u, v);
            if (!r) return;
            st(q, r);
            E[q] = r[3] || 0;
            if (r[4] !== undefined) {
                Z[q] = r[4] * ZK;
                K[q] = 0;
            }
            U[q] = 1;
        });
        const h0 = (x, y) => {
            const q = idx(x, y);
            return q < 0 || !Z0 ? 0 : Z0[q] / ZK;
        };
        const put = (q, z, top, side, k = 1, e = 0) => {
            if (z * ZK < Z[q]) return;
            Z[q] = z * ZK;
            st(q, top);
            sd(q, side);
            K[q] = k;
            E[q] = e;
            U[q] = 1;
        };
        const lay = (q, z, top) => {
            Z[q] = z * ZK;
            st(q, top);
            K[q] = 0;
            E[q] = 0;
            U[q] = 1;
        };
        const api = {
            h0, put, lay, at, st, sd, cells, pave, disc, road, box, tree, row, wood, paint, free, h2, N, G, PX,
            /** Something thin that stands free in the air: fn(ctx, dot) draws it over the finished picture; dot(x, y, z) is the pixel of a point. */
            above: (fn) => { ON.push(fn); },
            glow: (x, y, r, c, k, z = 0) => {
                const [a, b] = at(x, y);
                G.push([a, b - z * ZK, r * PX, c, k]);
            },
            hAt: (x, y) => {
                const q = idx(x, y);
                return q < 0 ? 0 : Z[q] / ZK;
            }
        };
        D.build && D.build(api);
        // light from the north-west, cast shadows, then every column from front to back
        const I = new ImageData(W, H), P = I.data, slope = D.slope || 0.115, shd = D.shade || 0.42;
        for (let x = 0; x < W; x++) {
            let top = H;
            for (let y = HH - 1; y >= 0 && top > 0; y--) {
                const q = y * W + x, z = Z[q], sy = Math.round(y - z);
                if (sy >= top) continue;
                const zl = x ? Z[q - 1] : z, zu = y ? Z[q - W] : z, zr = x < W - 1 ? Z[q + 1] : z;
                const zd = y < HH - 1 ? Z[q + W] : z;
                let L = 0.94 + clamp((clamp(zr - zl, -2.4, 2.4) + clamp(zd - zu, -2.4, 2.4) * 0.8) * slope, -0.36, 0.34);
                for (let k = 2; k < 60; k += k < 10 ? 2 : 4) {
                    const xx = x - k, yy = y - Math.round(k * 0.7);
                    if (xx < 0 || yy < 0) break;
                    const d = Z[yy * W + xx] - z - k * 0.86;
                    if (d > 0.6) {
                        L *= 1 - Math.min(shd, 0.16 + d * 0.08);
                        break;
                    }
                }
                const e = E[q];
                L = L * (1 - e) + e * 1.06;
                const p3 = q * 3, r = C[p3] * L, g = C[p3 + 1] * L, b = C[p3 + 2] * L, y2 = Math.min(top, H);
                const kk = z - zd < 3.2 && top < H ? 0 : K[q], wm = x / PX + X0;
                for (let yy = Math.max(0, sy); yy < y2; yy++) {
                    const p = (yy * W + x) * 4;
                    let R = r, Gx = g, B = b;
                    if (kk && yy > sy) {
                        const dn = yy - sy, hh = dn / Math.max(3, z), m = 0.86 - hh * 0.16, fl = dn / ST, fr = fl % 1;
                        const fi = Math.floor(fl);
                        R = S[p3] * m;
                        Gx = S[p3 + 1] * m;
                        B = S[p3 + 2] * m;
                        if (kk === 2 && ST > 2.2 && fr > 0.3 && fr < 0.82 && dn > 1) {
                            const mu = ((wm / 3.2 % 1) + 1) % 1;
                            if (mu > 0.12) {
                                const l = h2(Math.floor(wm / 3.2), fi + (y >> 4) * 9, 6) > 0.8;
                                R = l ? 250 : 70 + 26 * (1 - fr);
                                Gx = l ? 214 : 112 + 30 * (1 - fr);
                                B = l ? 142 : 148 + 26 * (1 - fr);
                            }
                        } else if (kk === 2 && ST <= 2.2 && dn % 2 && dn > 1) {
                            R *= 0.7;
                            Gx *= 0.78;
                            B *= 0.86;
                        } else if (kk === 3) {
                            const g0 = Z0 ? Z0[q] : 0, lo = (z - dn - g0) / ST, fg = Math.floor(lo), lf = lo - fg;
                            if (lo > 0 && lf > 0.34 && lf < 0.76 && (fg + 1.05) * ST < z - g0) {
                                const mu = ((wm / 4.4 % 1) + 1) % 1;
                                if (mu > 0.28 && mu < 0.76) {
                                    const l = h2(Math.floor(wm / 4.4), fg + (y >> 4) * 9, 6) > 0.72;
                                    R = l ? 252 : 74;
                                    Gx = l ? 212 : 92;
                                    B = l ? 138 : 116;
                                }
                            }
                        } else if (kk === 4) {
                            const mu = ((wm / 4 % 1) + 1) % 1;
                            if (fr > 0.28 && mu > 0.16) {
                                const l = h2(Math.floor(wm / 4), fi + (y >> 4) * 9, 6) > 0.62;
                                R = l ? 255 : 62;
                                Gx = l ? 206 : 70;
                                B = l ? 120 : 88;
                            } else if (fr <= 0.14) {
                                R *= 1.14;
                                Gx *= 1.14;
                                B *= 1.14;
                            }
                        } else if (kk === 7) {
                            const k = 1.06 - hh * 0.5;
                            R = S[p3] * k;
                            Gx = S[p3 + 1] * k;
                            B = S[p3 + 2] * k;
                        } else if (kk === 5) {
                            const mu = ((wm / 4 % 1) + 1) % 1;
                            if (mu > 0.1 && dn > 1) {
                                R = 122 + 40 * (1 - hh);
                                Gx = 196 + 24 * (1 - hh);
                                B = 216 + 20 * (1 - hh);
                            }
                        } else if (kk === 6) {
                            const lo = (z - dn) / ST;
                            if (lo < 0.95 && lo > 0.12) {
                                const mu = ((wm / 9 % 1) + 1) % 1;
                                if (mu > 0.06) {
                                    R = 255;
                                    Gx = 216;
                                    B = 150;
                                }
                            } else if (fr > 0.3 && fr < 0.82 && (((wm / 3.2 % 1) + 1) % 1) > 0.12) {
                                R = 84;
                                Gx = 124;
                                B = 154;
                            }
                        }
                    }
                    P[p] = R;
                    P[p + 1] = Gx;
                    P[p + 2] = B;
                    P[p + 3] = 255;
                }
                top = Math.max(0, sy);
            }
            if (top > 0 && top < H) {
                const p = (top * W + x) * 4;
                for (let yy = 0; yy < top; yy++) {
                    const t = (yy * W + x) * 4;
                    P[t] = P[p];
                    P[t + 1] = P[p + 1];
                    P[t + 2] = P[p + 2];
                    P[t + 3] = 255;
                }
            }
        }
        ctx.putImageData(I, 0, 0);
        for (const [x, y, r, c, k] of G) glow(ctx, x, y, r, c, k);
        const dot = (x, y, z = 0) => {
            const [a, b] = at(x, y);
            return [a, b - z * ZK];
        };
        for (const fn of ON) fn(ctx, dot);
        return { at: dot };
    }
    /** A name on one or two lines, broken where the longer line is shortest. */
    const split = (n, m = 13) => {
        const ws = n.split(' ');
        if (n.length <= m || ws.length < 2) return [n];
        let b = 99, at = 1;
        for (let i = 1; i < ws.length; i++) {
            const t = Math.max(ws.slice(0, i).join(' ').length, ws.slice(i).join(' ').length);
            if (t < b) {
                b = t;
                at = i;
            }
        }
        return [ws.slice(0, at).join(' '), ws.slice(at).join(' ')];
    };
