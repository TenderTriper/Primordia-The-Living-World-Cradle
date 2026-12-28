
    // ── the land: a relief drawn from its places, as lit glass or as ink on paper ──
    const MAP_LAND = {
        glass: {
            deep: [4, 13, 24], sea: [9, 37, 58], ripple: [92, 190, 235], coast: [150, 232, 255], low: [16, 58, 62], mid: [34, 88, 84],
            high: [84, 132, 150], peak: [206, 232, 242], sand: [126, 108, 74], snow: [150, 190, 214], bog: [22, 66, 58],
            tree: [[10, 46, 46], [26, 100, 84], [84, 190, 150]], river: [104, 206, 250], road: [255, 226, 160],
            tints: [[92, 128, 246], [236, 116, 84], [128, 206, 250], [226, 184, 84], [168, 112, 240], [96, 204, 140]], hi: [214, 240, 250],
            lo: [3, 14, 24], edge: [232, 244, 255], fog: [10, 24, 38], ink: [2, 12, 18]
        },
        paper: {
            deep: [190, 178, 142], sea: [204, 192, 156], ripple: [96, 100, 84], coast: [84, 56, 28], low: [240, 226, 188], mid: [234, 212, 166],
            high: [208, 178, 126], peak: [252, 244, 222], sand: [242, 212, 140], snow: [250, 247, 238], bog: [206, 208, 158],
            tree: [[70, 76, 36], [116, 126, 66], [176, 182, 110]], river: [70, 112, 134], road: [120, 52, 22],
            tints: [[196, 118, 78], [204, 92, 62], [126, 148, 162], [214, 164, 66], [150, 100, 128], [130, 156, 92]], hi: [255, 251, 238],
            lo: [100, 68, 36], edge: [150, 62, 34], fog: [232, 212, 172], ink: [84, 58, 28]
        }
    };
    // ground of its own that a region of a hand-laid world can have
    const MAP_GROUND = {
        glass: { demon: [[56, 38, 32], [106, 74, 56]], dune: [[104, 84, 52], [150, 124, 80]], cliff: [[92, 84, 84], [150, 140, 134]] },
        paper: { demon: [[216, 178, 132], [200, 154, 108]], dune: [[250, 226, 164], [240, 206, 136]], cliff: [[236, 222, 204], [222, 204, 184]] }
    };
    /** Where the woods, rocks, sands, bogs and lakes of a land lie that nobody has drawn: at the places whose name or note speaks of them. */
    function landGuess(w) {
        const pl = w.places, rg = w.regions;
        const wood = [], rock = [], sand = [], bog = [], lake = [];
        const at = (n, l, r, a = 1) => l.push({ x: n.pos.x, y: n.pos.y, r, a });
        for (const n of pl) {
            const t = `${n.note} ${n.name}`.toLowerCase(), k = n.kind2;
            if (k === 'forest' || /\bforest|\bjungle|\bwoods?\b/.test(t)) at(n, wood, k === 'forest' ? 78 : 44);
            if (k === 'mountain') at(n, rock, 92, 1.15);
            else if (/mountain|plateau|peaks?\b|mining|barrow|falls/.test(t)) at(n, rock, 58, 0.8);
            if (k === 'desert' || /\bdunes?\b|desert|arabian/.test(t)) at(n, sand, k === 'desert' ? 95 : 70);
            if (k === 'swamp') at(n, bog, 60);
            if (k === 'lake' || /western lake|in a lake/.test(t)) at(n, lake, k === 'lake' ? 34 : 40);
        }
        // the empty country between the places gets some too
        const r = rng(w.seed ^ 77);
        for (const n of rg) {
            for (let i = 0; i < (w.tame ? 3 : 9); i++) {
                const a = r() * 6.283, d = n.R * (0.35 + 0.62 * r()), x = n.pos.x + Math.cos(a) * d;
                const y = n.pos.y + Math.sin(a) * d * 0.9, k = r(), rr = 26 + 26 * r();
                if (pl.every(p => Math.hypot(p.pos.x - x, p.pos.y - y) > 46)) ((k < 0.62 || w.tame ? wood : rock).push({ x, y, r: rr, a: 0.75 }));
            }
        }
        return { wood, rock, sand, bog, lake };
    }
    /**
     * The shape of the land under a set of places. w: { seed, places, regions, fix } with positions in world units; w.fix is a hand-laid land
     * (its own outline, woods, mountains, rivers), without it the coast runs round the places. Returns field(x, y) = [height over the sea in
     * world units (below 0 = water), the region, how far to the next region] and where the woods, rocks, sands, bogs and lakes lie.
     */
    const landShapes = new WeakMap();
    const landShape = (w) => { if (!landShapes.has(w)) landShapes.set(w, shapeOf(w)); return landShapes.get(w); };
    function shapeOf(w) {
        const N = noise(w.seed), pl = w.places, rg = w.regions, { wood, rock, sand, bog, lake } = w.fix || landGuess(w);
        /** How much of a wood (rock, sand ...) there is at a point, 0 to about 1. */
        const lists = new Map();
        const inf = (l, x, y) => {
            let v = 0, at = lists.get(l);
            if (!at) lists.set(l, at = nearby(l, 60, reaching(q => 2 * q.r)));
            for (const q of at(x, y)) {
                const dx = x - q.x, dy = y - q.y, d = (dx * dx + dy * dy) / (q.r * q.r);
                if (d < 4) {
                    const e = q.a * Math.exp(-d * 1.1);
                    if (e > v) v = e;
                }
            }
            return v;
        };
        const pts = w.fix
            ? w.fix.pts
            : [...pl.map(p => ({ x: p.pos.x, y: p.pos.y, r: 64, t: p.region })), ...rg.map((n, i) => ({ x: n.pos.x, y: n.pos.y, r: n.R * 0.72, t: i }))];
        const poly = w.fix && w.fix.sdf, close = nearby(pts, 90, nearest(p => p.r, 360));      // beyond 360 a place no longer lifts the land
        const field = poly
            ? (X, Y) => {
                const wx = X + 9 * N.fbm(X / 64 + 9, Y / 64, 3) + 4 * N.fbm(X / 19, Y / 19 + 5, 2);
                const wy = Y + 9 * N.fbm(X / 64, Y / 64 + 17, 3) + 4 * N.fbm(X / 19 + 31, Y / 19, 2);
                let [l, t, b] = poly(wx, wy);
                l = Math.min(60, l + 5 * N.fbm(X / 30 + 3, Y / 30, 3));
                const k = inf(lake, wx, wy);
                if (k > 0.02) l -= 150 * k - 260 * inf(w.fix.isle, wx, wy);
                return [l, t, b];
            }
            : (X, Y) => {
                const wx = X + 34 * N.fbm(X / 190 + 9, Y / 190, 3) + 9 * N.fbm(X / 38, Y / 38 + 5, 3);
                const wy = Y + 34 * N.fbm(X / 190, Y / 190 + 17, 3) + 9 * N.fbm(X / 38 + 31, Y / 38, 3);
                let sum = 0, b1 = 1e9, b2 = 1e9, t = 0;
                for (const p of close(wx, wy)) {
                    const d = Math.hypot(wx - p.x, wy - p.y) - p.r;
                    sum += Math.exp(-d / 30);
                    if (d < b1) {
                        if (p.t !== t) b2 = b1;
                        b1 = d;
                        t = p.t;
                    } else if (d < b2 && p.t !== t) b2 = d;
                }
                let l = 30 + 30 * Math.log(sum) + 46 * N.fbm(X / 150 + 3, Y / 150, 3) + 20 * N.fbm(X / 48 + 3, Y / 48, 4);
                if (!w.fix && l < -34 && l > -210) {
                    const q = N.fbm(X / 92 + 60, Y / 92, 2) - 0.36;
                    if (q > 0) l += (q * 420) * sm(-34, -60, l);
                }
                l -= 150 * inf(lake, wx, wy);
                return [l, t, b2 - b1];
            };
        return { field, inf, wood, rock, sand, bog, lake, hand: !!poly };
    }
    /**
     * Paints the land seen by cam { x, y, w } (its middle and width in world units) on a canvas of W x H pixels.
     * o: dpr (pixels per screen pixel), seen (only the places you have been to, the rest in mist), far (a whole world), deep (small roads too).
     */
    function land(cv, w, cam, W, H, look = 'glass', o = {}) {
        const paper = look === 'paper', P = MAP_LAND[look], Z = o.dpr || 1, N = noise(w.seed), s = cam.w / W;
        const X0 = cam.x - cam.w / 2, Y0 = cam.y - (cam.w * H / W) / 2, pl = w.places, rg = w.regions;
        const { field, inf, wood, rock, sand, bog, lake, hand: poly } = landShape(w);
        const cold = rg.map((n) => /snow|\bice\b|frozen|icy/i.test(`${n.note} ${n.summary}`));
        // heavy noise is worked out on a coarse grid (one point per q pixels) and blended in between
        const q = Math.max(1, Math.round(1.6 * Z)), cw = Math.ceil(W / q) + 2, ch = Math.ceil(H / q) + 2;
        const cL = new Float32Array(cw * ch), cE = new Float32Array(cw * ch), cB = new Float32Array(cw * ch);
        const cT = new Uint16Array(cw * ch), cS = new Float32Array(cw * ch), cG = new Float32Array(cw * ch);
        const cK = new Float32Array(cw * ch), cR = new Float32Array(cw * ch), cD = new Float32Array(cw * ch);
        for (let j = 0; j < ch; j++) {
            for (let i = 0; i < cw; i++) {
                const X = X0 + i * q * s, Y = Y0 + j * q * s, k = j * cw + i, [l, t, b] = field(X, Y);
                cL[k] = l;
                cT[k] = t;
                cB[k] = b;
                if (l > -8) {
                    const m = inf(rock, X, Y);
                    cE[k] = sm(0, 60, l) * 14 + 7 * N.fbm(X / 85, Y / 85 + 40, 3) + 1.6 * N.fbm(X / 16, Y / 16 + 40, 2)
                        + (m > 0.02 ? Math.pow(m - 0.02, 1.25) * 95 * Math.pow(N.ridge(X / 54 + 7, Y / 54, 5), 1.25) * sm(0, 26, l) : 0);
                    cS[k] = inf(sand, X, Y);
                    cG[k] = inf(bog, X, Y);
                    if (poly) {
                        cK[k] = inf(w.fix.snow, X + 26 * N.fbm(X / 50, Y / 50, 2), Y + 26 * N.fbm(X / 50 + 40, Y / 50, 2));
                        cR[k] = inf(w.fix.red, X, Y);
                        cD[k] = inf(w.fix.dead, X, Y);
                    }
                }
            }
        }
        const bl = (A, x, y) => {
            const fx = x / q, fy = y / q, i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * cw + i;
            return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + cw] * (1 - u) + A[k + cw + 1] * u) * v;
        };
        // the ground, pixel by pixel: sea, coast, height, light from the north-west
        const cx = cv.getContext('2d');
        cv.width = W;
        cv.height = H;
        const im = cx.createImageData(W, H), D = im.data, many = rg.length > 1;
        for (let j = 0; j < H; j++) {
            for (let i = 0; i < W; i++) {
                const k = j * W + i, l = bl(cL, i, j);
                let c;
                if (l <= 0 && poly && w.fix.fall && inf(lake, X0 + i * s, Y0 + j * s) < 0.02) {
                    const d = -l, X = X0 + i * s, Y = Y0 + j * s, st = clamp(0.45 + 0.95 * N.fbm(X / 4.5, Y / 34 + 11, 2));
                    const len = 40 + 16 * N.fbm(X / 22, Y / 60 + 300, 2), f1 = 1 - sm(4, len, d);
                    const haze = clamp(0.25 + 0.8 * N.fbm(X / 90, Y / 60 + 500, 4)) * (1 - sm(30, 150, d));
                    c = paper ? mix3([214, 196, 154], [188, 164, 118], sm(20, 170, d)) : mix3([7, 17, 31], [3, 8, 17], sm(20, 170, d));
                    c = mix3(c, paper ? [246, 236, 210] : [58, 104, 136], haze * (paper ? 0.5 : 0.42));
                    c = mix3(c, paper ? [92, 116, 122] : [176, 226, 246], f1 * st * (paper ? 0.55 : 0.8));
                    if (d < 5) c = mix3(c, P.peak, (1 - d / 5) * 0.55);
                } else if (l <= 0 && poly && paper) c = mix3([158, 184, 184], [112, 148, 156], sm(0, 60, -l));
                else if (l <= 0) {
                    const d = -l;
                    c = mix3(P.sea, P.deep, sm(0, 120, d));
                    for (const [a0, a] of [[9, 0.34], [20, 0.2], [34, 0.11]]) {
                        const v = Math.abs(d - a0) / (1 + s * 0.6);
                        if (v < 1.6) c = mix3(c, P.ripple, a * (1 - v / 1.6));
                    }
                    if (w.fix && w.fix.fall && d > 34 && inf(lake, X0 + i * s, Y0 + j * s) < 0.02) {
                        const X = X0 + i * s, Y = Y0 + j * s, rim = 62 + 8 * N.fbm(X / 30, Y / 30 + 300, 2), g0 = d - rim;
                        if (g0 > -14) {
                            const st = 0.5 + 0.9 * N.fbm(X / 7, Y / 7 + 11, 3), fo = Math.exp(-Math.pow(g0 / 6, 2));
                            const sp = sm(0, 8, g0) * (1 - sm(18, 74, g0)) * clamp(st);
                            c = mix3(c, paper ? [150, 128, 90] : [2, 5, 10], sm(0, 46, g0) * 0.96);
                            c = mix3(c, P.peak, clamp(fo * 0.85 + sp * 0.42));
                        }
                    }
                } else {
                    const e = bl(cE, i, j), gx = bl(cE, Math.min(W - 1, i + q), j) - bl(cE, Math.max(0, i - q), j);
                    const gy = bl(cE, i, Math.min(H - 1, j + q)) - bl(cE, i, Math.max(0, j - q));
                    let sh = (-gx * 0.75 - gy * 0.66) / (2 * s * q) * 1.35;
                    const t = cT[Math.round(j / q) * cw + Math.round(i / q)], h = clamp(e / 62);
                    const gr = poly && w.fix.ground && w.fix.ground[t], gd = gr && MAP_GROUND[look][gr[0]];
                    const lo = gd ? gd[0] : poly && !paper ? [18, 64, 54] : P.low;
                    const md = gd ? gd[1] : poly && !paper ? [38, 92, 74] : P.mid;
                    const hi = poly ? (paper ? [196, 162, 112] : [96, 100, 96]) : P.high;
                    const pk = poly ? (paper ? [226, 204, 164] : [158, 150, 134]) : P.peak;
                    c = h < 0.35 ? mix3(lo, md, h / 0.35) : h < 0.75 ? mix3(md, hi, (h - 0.35) / 0.4) : mix3(hi, pk, (h - 0.75) / 0.25);
                    const sa = bl(cS, i, j);
                    if (sa > 0.03) {
                        const X = X0 + i * s, Y = Y0 + j * s;
                        c = mix3(c, P.sand, Math.min(0.85, sa * 1.1));
                        sh += 0.13 * sa * Math.sin((X * 0.55 + Y * 0.9) / 5 + 5 * N.n(X / 60, Y / 60));
                    }
                    const bo = bl(cG, i, j);
                    if (bo > 0.05) {
                        c = mix3(c, P.bog, bo * 0.8);
                        if (N.n((X0 + i * s) / 9, (Y0 + j * s) / 5) > 0.35) c = mix3(c, P.river, 0.28 * bo);
                    }
                    if (poly) {
                        const k = sm(0.2, 0.62, bl(cK, i, j)), r = bl(cR, i, j), dd = bl(cD, i, j);
                        if (k > 0) c = mix3(c, mix3(P.snow, P.peak, 0.45), k * (paper ? 0.92 : 0.74));
                        if (r > 0.05) {
                            c = mix3(
                                c, w.fix.redTone ? (paper ? [196, 148, 104] : [112, 74, 54]) : paper ? [186, 86, 58] : [150, 56, 44],
                                sm(0.1, 0.8, r) * (w.fix.redTone ? 0.8 : 0.62)
                            );
                        }
                        if (dd > 0.05) c = mix3(c, paper ? [92, 80, 78] : [16, 12, 24], sm(0.05, 0.7, dd) * 0.8);
                    } else if (cold[t]) c = mix3(c, P.snow, 0.5);
                    if (many) {
                        const b = bl(cB, i, j), tc = P.tints[(rg[t].tint ?? t) % P.tints.length];
                        c = mix3(c, tc, poly ? 0.05 + 0.3 * (1 - sm(0, 20, b)) : (paper ? 0.12 : 0.1) + 0.34 * (1 - sm(0, 24, b)));
                        if (b < 1.5 * s * Z + 0.6 && !(o.far && w.group && rg[t].tiny) && ((i + j) / (5 * Z) | 0) % 3) c = mix3(c, P.edge, 0.8);
                    }
                    sh = sh < -0.75 ? -0.75 : sh > 0.9 ? 0.9 : sh;
                    const dry = poly ? 1 - sm(0.2, 0.62, bl(cK, i, j)) : 0;
                    c = sh > 0
                        ? mix3(c, dry > 0 ? mix3(P.hi, paper ? [255, 244, 214] : [196, 204, 176], dry) : P.hi, sh * (paper ? 0.46 : 0.62 - 0.22 * dry))
                        : mix3(c, P.lo, -sh * (paper ? 0.62 : 0.85));
                    c = mix3(mix3(c, P.coast, paper ? 0.25 : 0.32), c, sm(0, 11, l));
                }
                const ed = 1 - clamp(Math.abs(l) / (1.1 * s * Z + 0.6));
                if (ed > 0) c = mix3(c, P.coast, ed * 0.95);
                const g = (((k * 2654435761) >>> 24) / 255 - 0.5) * (paper ? 7 : 3);
                D[k * 4] = c[0] + g;
                D[k * 4 + 1] = c[1] + g;
                D[k * 4 + 2] = c[2] + g;
                D[k * 4 + 3] = 255;
            }
        }
        cx.putImageData(im, 0, 0);
        if (poly && w.fix.fall && !paper) {
            const rs = rng(w.seed ^ 303), n = Math.round(W * H / 9000);
            for (let i = 0; i < n; i++) {
                const x = rs() * W, y = rs() * H, z = rs();
                if (bl(cL, Math.min(W - 2, x), Math.min(H - 2, y)) > -70 ) continue;
                cx.fillStyle = rgb([220, 238, 255], 0.25 + 0.6 * z);
                const q = (0.5 + z * 0.8) * Z;
                cx.beginPath();
                cx.arc(x, y, q * 0.6, 0, 7);
                cx.fill();
                if (z > 0.93) {
                    cx.fillRect(x - q * 3, y - 0.25 * Z, q * 6, 0.5 * Z);
                    cx.fillRect(x - 0.25 * Z, y - q * 3, 0.5 * Z, q * 6);
                }
            }
        }
        const px = (X, Y) => [(X - X0) / s, (Y - Y0) / s];
        const lAt = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -99 : bl(cL, x, y);
        // rivers, then trees: small pines and round crowns, back to front, thicker near the forests, none on a road, a river or a town
        cx.lineCap = cx.lineJoin = 'round';
        const line = (p) => {
            cx.beginPath();
            p.forEach((a, i) => {
                const [x, y] = px(a.x, a.y);
                i ? cx.lineTo(x, y) : cx.moveTo(x, y);
            });
        };
        const sc = Math.min(1.5, Math.max(0.8, 1 / (s * Z))) * Z;
        for (const rv of w.rivers || []) {
            const n = rv.pts.length;
            for (const [ww, col] of [[3.6, rgb(P.ink, 0.5)], [1.9, rgb(P.river, 0.95)]]) {
                for (let i = 1; i < n; i++) {
                    if (poly) {
                        const [qx, qy] = px(rv.pts[i].x, rv.pts[i].y);
                        if (qx > 0 && qy > 0 && qx < W && qy < H && lAt(qx, qy) < -2 && inf(lake, rv.pts[i].x, rv.pts[i].y) < 0.02) break;
                    }
                    cx.strokeStyle = col;
                    cx.lineWidth = (ww * (0.55 + 0.75 * i / n)) * sc * (poly ? (rv === w.rivers[0] ? 1.35 : 0.8) : 1);
                    line([rv.pts[i - 1], rv.pts[i]]);
                    cx.stroke();
                }
            }
        }
        const pv = poly ? pl.filter(p => (o.deep || !p.deep) && (!o.far || /capital|city|port|castle/.test(p.kind2))) : pl;
        const lines = [...(w.rivers || []).map(v => v.pts), ...(w.roads || []).filter(v => !poly || !o.far && (o.deep || !v.deep)).map(v => v.pts)].flat();
        const st = 6.6 * sc, rt = rng(w.seed ^ 5), cs = 8 + 4 * s, off = (o.far ? 9 : 21) * s * Z;
        const waysAt = nearby(lines, 40 * s, reaching(() => cs)), townsAt = nearby(pv.filter(p => p.kind2 !== 'forest').map(p => ({ x: p.pos.x, y: p.pos.y })), 60 * s, reaching(() => off + 2));
        for (let y = 0; y < H + st; y += st * 0.72) {
            for (let x = 0; x < W; x += st) {
                const xx = x + (rt() - 0.5) * st * 0.9, yy = y + (rt() - 0.5) * st * 0.6, z = rt(), z2 = rt(), X = X0 + xx * s;
                const Y = Y0 + yy * s;
                const d = inf(wood, X + 14 * N.fbm(X / 40, Y / 40, 2), Y);
                if (d < 0.14 + z * 0.5 + 0.34 * N.fbm(X / 22, Y / 22 + 70, 2) || lAt(xx, yy) < 8) continue;
                if (waysAt(X, Y).some(a => Math.abs(a.x - X) + Math.abs(a.y - Y) < cs) || townsAt(X, Y).some(p => Math.hypot(p.x - X, p.y - Y - 2) < off)) continue;
                const R = st * (0.46 + 0.2 * z2), ti = Math.min(cw - 1, Math.round(xx / q));
                const tj = Math.min(ch - 1, Math.round(yy / q));
                const c0 = poly ? cK[tj * cw + Math.max(0, ti)] > 0.4 : cold[cT[tj * cw + Math.max(0, ti)]];
                const a = c0 ? mix3(P.tree[1], P.snow, 0.35) : P.tree[1];
                const b = c0 ? mix3(P.tree[2], [255, 255, 255], 0.55) : P.tree[2];
                cx.fillStyle = rgb(P.ink, 0.42);
                cx.beginPath();
                cx.ellipse(xx + R * 0.5, yy + R * 0.25, R, R * 0.45, 0, 0, 7);
                cx.fill();
                if (z2 > 0.32) {
                    const hh = R * 2.1;
                    cx.fillStyle = rgb(P.tree[0]);
                    cx.beginPath();
                    cx.moveTo(xx, yy - hh);
                    cx.lineTo(xx + R * 0.86, yy + R * 0.2);
                    cx.lineTo(xx - R * 0.86, yy + R * 0.2);
                    cx.fill();
                    cx.fillStyle = rgb(a);
                    cx.beginPath();
                    cx.moveTo(xx, yy - hh);
                    cx.lineTo(xx + R * 0.25, yy + R * 0.05);
                    cx.lineTo(xx - R * 0.72, yy + R * 0.05);
                    cx.fill();
                    cx.fillStyle = rgb(b, 0.8);
                    cx.beginPath();
                    cx.moveTo(xx, yy - hh);
                    cx.lineTo(xx - R * 0.12, yy - R * 0.4);
                    cx.lineTo(xx - R * 0.5, yy - R * 0.4);
                    cx.fill();
                } else {
                    cx.fillStyle = rgb(P.tree[0]);
                    cx.beginPath();
                    cx.arc(xx, yy - R * 0.6, R * 0.95, 0, 7);
                    cx.fill();
                    cx.fillStyle = rgb(a);
                    cx.beginPath();
                    cx.arc(xx - R * 0.16, yy - R * 0.8, R * 0.7, 0, 7);
                    cx.fill();
                    cx.fillStyle = rgb(b, 0.8);
                    cx.beginPath();
                    cx.arc(xx - R * 0.34, yy - R * 1, R * 0.3, 0, 7);
                    cx.fill();
                }
            }
        }
        // where you have not been lies mist
        if (o.seen) {
            const f = cx.getImageData(0, 0, W, H), F = f.data, R1 = 66 / s, R2 = 26 / s, spot = (a) => { const [x, y] = px(a.x, a.y); return { x, y }; };
            const seenAt = nearby(o.seen.map(n => spot(n.pos)), 32, nearest());
            const roadsAt = nearby((w.roads || []).flatMap(v => v.pts.filter((_, i) => i % 3 === 0).map(spot)), 32, nearest());
            for (let j = 0; j < H; j++) {
                for (let i = 0; i < W; i++) {
                    let d = 9;
                    for (const { x, y } of seenAt(i, j)) {
                        const e = Math.hypot(i - x, j - y) / R1;
                        if (e < d) d = e;
                    }
                    if (d > 0.7) {
                        for (const { x, y } of roadsAt(i, j)) {
                            const e = Math.hypot(i - x, j - y) / R2;
                            if (e < d) d = e;
                        }
                    }
                    const X = X0 + i * s, Y = Y0 + j * s;
                    const u = d < 2.2 ? sm(0.72, 1.5, d + 0.55 * N.fbm(X / 34, Y / 34 + 90, 3)) : 1;
                    if (u <= 0) continue;
                    const cloud = d < 9 ? N.fbm(X / 58 + 0.6 * N.n(X / 40, Y / 40), Y / 34 + 200, 4) : 0;
                    const c = mix3(P.fog, paper ? [250, 238, 210] : [46, 84, 112], clamp(0.32 + cloud * 0.9)), k = (j * W + i) * 4;
                    const a = u * (paper ? 0.97 : 0.955);
                    F[k] = mix(F[k], c[0], a);
                    F[k + 1] = mix(F[k + 1], c[1], a);
                    F[k + 2] = mix(F[k + 2], c[2], a);
                }
            }
            cx.putImageData(f, 0, 0);
        }
        return { px, s, lAt, X0, Y0 };
    }
    /**
     * The cheapest ways over the land on a coarse grid: rivers run down to the sea, roads go round the mountains.
     * Fills w.rivers and w.roads. Roads join places that are neighbours in the book, or the pairs of w.link in a hand-laid world.
     */
    function landWays(w) {
        const GW = 210, GH = 160, cam = { x: w.mid.x, y: w.mid.y, w: w.mid.w }, c = cam.w / GW, X0 = cam.x - cam.w / 2;
        const Y0 = cam.y - GH * c / 2, g = landShape(w), N = noise(w.seed ^ 21);
        const n = GW * GH, l = new Float32Array(n), mk = new Float32Array(n);
        for (let k = 0; k < n; k++) {
            const X = X0 + (k % GW) * c, Y = Y0 + ((k / GW) | 0) * c;
            l[k] = g.field(X, Y)[0];
            mk[k] = g.inf(g.rock, X, Y);
        }
        const idx = (p) => Math.max(0, Math.min(GH - 1, Math.round((p.y - Y0) / c))) * GW + Math.max(0, Math.min(GW - 1, Math.round((p.x - X0) / c)));
        const go = (from, goal, cost) => {
            const dist = new Float32Array(n).fill(1e9), prev = new Int32Array(n).fill(-1), B = [[from]];
            dist[from] = 0;
            let end = -1;
            for (let b = 0; b < B.length && end < 0; b++) {
                const L = B[b];
                if (!L) continue;
                for (let a = 0; a < L.length; a++) {
                    const k = L[a];
                    if (Math.floor(dist[k] * 2) !== b) continue;
                    if (goal(k)) {
                        end = k;
                        break;
                    }
                    const x = k % GW, y = (k / GW) | 0;
                    for (let dy = -1; dy <= 1; dy++) {
                        for (let dx = -1; dx <= 1; dx++) {
                            if (!dx && !dy) continue;
                            const u = x + dx, v = y + dy;
                            if (u < 0 || v < 0 || u >= GW || v >= GH) continue;
                            const m = v * GW + u, d = dist[k] + cost(m) * (dx && dy ? 1.414 : 1);
                            if (d < dist[m] - 1e-4) {
                                dist[m] = d;
                                prev[m] = k;
                                const f = Math.floor(d * 2);
                                ((B[f] = B[f] || []).push(m));
                            }
                        }
                    }
                }
            }
            const P = [];
            for (let k = end; k >= 0; k = prev[k]) P.unshift({ x: X0 + (k % GW) * c, y: Y0 + ((k / GW) | 0) * c });
            return P;
        };
        const soft = (p, z = 3) => {
            let q = p;
            for (let i = 0; i < z; i++) {
                q = q.map((a, j) => j && j < q.length - 1 ? { x: (q[j - 1].x + a.x * 2 + q[j + 1].x) / 4, y: (q[j - 1].y + a.y * 2 + q[j + 1].y) / 4 } : a);
            }
            const o = [];
            q.forEach((a, j) => {
                if (j) {
                    const b = q[j - 1];
                    o.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
                }
                o.push(a);
            });
            return o;
        };
        const X = (k) => X0 + (k % GW) * c;
        const Y = (k) => Y0 + ((k / GW) | 0) * c;
        const homes = nearby(w.places.map(p => p.pos), 60, reaching(() => 26));
        const town = (k) => 6 * homes(X(k), Y(k)).filter(p => Math.abs(p.x - X(k)) + Math.abs(p.y - Y(k)) < 26).length;
        // what a square costs a road: hills, water, and a little chance so that it bends
        const toll = Float64Array.from({ length: n }, (_, k) => 1 + 2.4 * mk[k] + (l[k] < 2 ? 30 : 0) + 1.6 * Math.max(0, N.n(X(k) / 40 + 9, Y(k) / 40)));
        const road = (a, b) => {
            const t = idx(b.pos), p = go(idx(a.pos), k => k === t, k => toll[k]);
            if (p.length < 2) return null;
            p[0] = { ...a.pos };
            p[p.length - 1] = { ...b.pos };
            return soft(p);
        };
        const wob = (p, i) => {
            const o = [];
            for (let j = 1; j < p.length; j++) {
                const a = p[j - 1], b = p[j], n = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 9));
                for (let k = 0; k < n; k++) {
                    const x = a.x + (b.x - a.x) * k / n, y = a.y + (b.y - a.y) * k / n;
                    const am = w.link ? 5 : 11;
                    o.push({ x: x + am * N.n(x / 26 + i, y / 26), y: y + am * N.n(x / 26 + 50, y / 26 + i) });
                }
            }
            o.push(p[p.length - 1]);
            return soft(o, 4);
        };
        const wet = new Set();
        w.rivers = w.fix
            ? w.fix.rivers.map((p, i) => ({ pts: wob(p, i), name: '' }))
            : w.places.filter(a => /\briver|\bcanal|falls/i.test(`${a.name} ${a.note}`)).map(a => {
                const s0 = { x: a.pos.x + 12, y: a.pos.y + 14 }, f = idx(s0);
                const mean = (k) => wet.has(k) ? 0.3 : 1 + 2.6 * Math.max(0, 0.2 + N.n(X(k) / 24, Y(k) / 24)) + town(k);
                const down = go(f, k => l[k] < -3, k => mean(k) + 3 * mk[k]);
                const hill = g.rock.map(q => ({ q, d: Math.hypot(q.x - s0.x, q.y - s0.y) })).filter(q => q.d > 60 && g.field(q.q.x, q.q.y)[0] > 10).sort((p, q) => p.d - q.d)[0];
                const used = down.map(idx);
                used.forEach(k => { for (const e of [0, 1, -1, GW, -GW]) wet.add(k + e); });
                const by = (k) => {
                    let v = 0;
                    for (const q of down) {
                        if (Math.abs(q.x - X(k)) + Math.abs(q.y - Y(k)) < 34) v = 5;
                    }
                    return v;
                };
                const up = hill
                    && !w.places.some(b => b !== a && b.id < a.id && /river|canal/i.test(b.note) && Math.hypot(b.pos.x - a.pos.x, b.pos.y - a.pos.y) < 150)
                    ? go(f, k => k === idx(hill.q), k => mean(k) + by(k) + (l[k] < 4 ? 40 : 0)).reverse()
                    : [];
                return { pts: soft([...up.slice(0, -1), ...down]), name: a.name };
            }).filter(r => r.pts.length > 6);
        const seen = new Set();
        w.roads = [];
        if (w.link) {
            for (const [a, b, nm] of w.link) {
                const pts = road(a, b);
                if (pts) w.roads.push({ a: a.id, b: b.id, pts, deep: a.deep || b.deep, name: nm });
            }
            return w;
        }
        const here = new Set(w.places);
        for (const a of here) {
            for (const m of a.near || []) {
                const b = w.by.get(m), key = [a.id, m].sort((p, q) => p - q).join('-');
                if (!b || !b.pos || seen.has(key) || !here.has(b)) continue;
                seen.add(key);
                const pts = road(a, b);
                if (pts) w.roads.push({ a: a.id, b: m, pts });
            }
        }
        return w;
    }
