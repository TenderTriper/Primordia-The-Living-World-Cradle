
    // ── places with many floors under the ground: all of them cut out of the rock, or one from near, each floor a small carved model ──
    // For the painters of a floor: they fill one cell o (colour r g b, height z, light e, and for something upright w with its side colour sr sg sb).
    const onCell = {
        far: (x, y) => Math.sqrt(x * x + y * y),          // Math.hypot, but three times faster
        set: (o, r, g, b, k = 1) => { o.r = r * k; o.g = g * k; o.b = b * k; },
        wall: (o, z, r, g, b) => { o.z = z; o.w = 1; o.sr = r; o.sg = g; o.sb = b; },
        box: (u, v, x, y, a, b = a) => Math.abs(u - x) < a && Math.abs(v - y) < b,
        seg: (u, v, x1, y1, x2, y2) => {
            const dx = x2 - x1, dy = y2 - y1, t = clamp(((u - x1) * dx + (v - y1) * dy) / (dx * dx + dy * dy));
            return onCell.far(u - x1 - dx * t, v - y1 - dy * t);
        }
    };
    /**
     * Carves one floor: a square seen from one of its corners, drawn as columns from the back to the front, light from the left. cx, cy: its middle;
     * a, b: half its width and height on the picture; hs: how high a height of 1 stands, and nothing stands higher; T: how thick the rock under it is; all in pixels.
     * paint(u, v, o) fills the cell at u (to the lower right) and v (to the lower left), both from 0 to 1, always the same for the same cell: only the cells that can be
     * seen are painted. Gives { at(u, v, z): the pixel of a point, z(u, v): the height there }.
     */
    function carve(ctx, { cx, cy, a, b, hs, T, rock, seed }, paint) {
        const N = Math.max(8, Math.min(Math.round(a), 860)), n2 = N * N, Z = new Float32Array(n2), C = new Uint8ClampedArray(n2 * 3), S = new Uint8ClampedArray(n2 * 3);
        const E = new Float32Array(n2), K = new Uint8Array(n2), done = new Uint8Array(n2), o = {}, st = a / N, sty = b / N;
        const cell = (i, j) => {
            const q = j * N + i, p = q * 3;
            if (done[q]) return Z[q];
            done[q] = 1;
            o.z = o.e = o.w = 0;
            o.r = o.g = o.b = 90;
            paint((i + 0.5) / N, (j + 0.5) / N, o);
            E[q] = o.e;
            K[q] = o.w;
            C[p] = o.r;
            C[p + 1] = o.g;
            C[p + 2] = o.b;
            S[p] = o.w ? o.sr : o.r * 0.8;
            S[p + 1] = o.w ? o.sg : o.g * 0.78;
            S[p + 2] = o.w ? o.sb : o.b * 0.78;
            return Z[q] = clamp(o.z * hs, -T, hs);          // a cleft goes no deeper than the rock
        };
        /** Whether a cell and all within m cells of it lie outside the picture, however high they stand. */
        const away = (i, j, m) => {
            const x = cx + (i - j) * st, y = cy + (i + j + 1 - N) * sty, dx = (m + 1) * st + 3, dy = (m + 2) * sty + 3;
            return x < -dx || x > ctx.canvas.width + dx || y + T * 1.2 < -dy || y - hs > ctx.canvas.height + dy;
        };
        let top = 0;
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (!away(i, j, 48)) top = Math.max(top, cell(i, j));          // 48: the light looks 20 cells back and 20 aside
        const model = {
            at: (u, v, z = 0) => [cx + (u - v) * a, cy + (u + v - 1) * b - z * hs],
            z: (u, v) => cell(clamp(Math.floor(u * N), 0, N - 1), clamp(Math.floor(v * N), 0, N - 1)) / hs
        };
        // only the part that is on the picture
        const x0 = Math.max(0, Math.floor(cx - a - 3)), y0 = Math.max(0, Math.floor(cy - b - top - 4));
        const W = Math.min(ctx.canvas.width, Math.ceil(cx + a + 3)) - x0, H = Math.min(ctx.canvas.height, Math.ceil(cy + b + T + 14)) - y0;
        if (W <= 0 || H <= 0) return model;
        const img = new ImageData(W, H), P = img.data, pw = Math.ceil(st), nz = noise(seed), none = -1e9;
        const strip = (x1, x2, y1, y2, colour) => {
            const from = Math.max(0, x1), to = Math.min(W, x2);
            if (from >= to) return;
            for (let y = Math.max(0, y1), end = Math.min(H, y2); y < end; y++) {
                const [r, g, bl] = colour(y);
                for (let x = from, p = (y * W + from) * 4; x < to; x++, p += 4) {
                    P[p] = r;
                    P[p + 1] = g;
                    P[p + 2] = bl;
                    P[p + 3] = 255;
                }
            }
        };
        for (let j = 0; j < N; j++) {
            for (let i = 0; i < N; i++) {
                if (away(i, j, 0)) continue;
                const q = j * N + i, p = q * 3, z = Z[q], X = Math.round(cx + (i - j) * st) - x0, base = cy + (i + j + 1 - N) * sty - y0, yt = Math.round(base - z);
                const right = i < N - 1 ? Z[q + 1] : none, left = j < N - 1 ? Z[q + N] : none, behind = i ? Z[q - 1] : z, beside = j ? Z[q - N] : z;
                let L = 0.86;
                if (!K[q]) L += clamp(((right > none ? right : z) - behind - (left > none ? left : z) + beside) * 0.23 / st, -0.4, 0.42);
                for (let k = 2; k < 24; k += k < 8 ? 2 : 4) {
                    if (i < k || j + k >= N) break;
                    const d = Z[(j + k) * N + i - k] - z - k * st * 0.9;
                    if (d > 0.8) {
                        L *= 1 - Math.min(0.42, d * 0.12 + 0.12);
                        break;
                    }
                }
                const e = E[q];
                L = L * (1 - e) + e;
                const face = [C[p] * L, C[p + 1] * L, C[p + 2] * L], thick = Math.ceil(sty * 2) + 1;
                strip(X - pw, X + pw, yt, yt + thick, () => face);
                for (const [next, side, x1] of [[left, 1.02, X - pw], [right, 0.6, X]]) {
                    if (next === none) {         // the edge of the square: what stands on it, then the rock
                        const w = i * 0.7 + j;
                        strip(x1, x1 + pw, yt + thick, Math.round(base + T * (0.86 + 0.16 * nz.n(w * 5 / N + 3, side * 9))), (y) => {
                            if (y < base && K[q]) return [S[p] * side * 0.9, S[p + 1] * side * 0.9, S[p + 2] * side * 0.9];
                            const h = (y - base) / T, m = y < base ? side * (0.88 + 0.24 * nz.n(w * 30 / N, y / 9)) : side * (1 - 0.5 * h) * (0.86 + 0.3 * nz.n(w * 22 / N, h * 3.2) + 0.16 * nz.n(w * 70 / N, h * 9));
                            return [rock[0] * m, rock[1] * m, rock[2] * m];
                        });
                    } else if (z - next > 0.9) {
                        const soft = [face[0] * 0.95, face[1] * 0.95, face[2] * 0.95];
                        strip(x1, x1 + pw, yt + thick, Math.round(base - next + sty) + 1, (y) => {
                            if (!K[q]) return soft;
                            const m = side * (0.74 + 0.26 * clamp((base - y) / (z || 1)));
                            return [S[p] * m, S[p + 1] * m, S[p + 2] * m];
                        });
                    }
                }
            }
        }
        const cv = canvasOf(W, H);
        cv.getContext('2d').putImageData(img, 0, 0);
        ctx.drawImage(cv, x0, y0);
        cv.width = cv.height = 0;
        return model;
    }
    /** A closed path through points, filled. */
    const fillPath = (ctx, points, colour) => {
        ctx.fillStyle = colour;
        ctx.beginPath();
        points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fill();
    };
    /** The hollow in the rock a floor lies in, lit in its own colour. */
    const hollow = (ctx, cx, cy, a, b, T, tint, seed) => {
        const n = noise(seed), ring = (grow) => {
            ctx.beginPath();
            for (let i = 0; i <= 90; i++) {
                const c = Math.cos(i / 90 * TAU), s = Math.sin(i / 90 * TAU), q = Math.pow(Math.pow(Math.abs(c), 1.35) + Math.pow(Math.abs(s), 1.35), -1 / 1.35);
                const w = (1 + n.n(c * 2.2 + 5, s * 2.2) * 0.07) * grow;
                ctx.lineTo(cx + c * q * a * 1.045 * w, cy + s * q * w * (s < 0 ? b * 1.12 + a * 0.2 : (b + T * 0.9) * 1.03));
            }
            ctx.closePath();
        };
        ctx.save();
        ring(1.035);
        ctx.fillStyle = 'rgba(214,190,170,.16)';
        ctx.fill();
        ring(1.012);
        ctx.fillStyle = 'rgba(4,5,10,.75)';
        ctx.fill();
        ring(1);
        ctx.clip();
        const g = ctx.createRadialGradient(cx, cy - b * 0.5, 0, cx, cy - b * 0.5, a * 1.15);
        for (const [at, k] of [[0, 0.62], [0.55, 0.26], [1, 0.03]]) g.addColorStop(at, `rgba(${tint},${k})`);
        for (const fill of ['#05070e', g]) {
            ctx.fillStyle = fill;
            ctx.fillRect(cx - a * 1.4, cy - b * 3, a * 2.8, b * 6);
        }
        ctx.restore();
    };
    /** A night sky, the land under it and the rock under that. see: from pixels to the units of the picture; line(x): how deep the land goes. */
    const bedrock = (ctx, see, line, { top, deep, width }) => {
        const n = noise(17), W = ctx.canvas.width, H = ctx.canvas.height, w = Math.ceil(W / 2), h = Math.ceil(H / 2), I = new ImageData(w, h), P = I.data;
        for (let j = 0; j < h; j++) {
            for (let i = 0; i < w; i++) {
                const [x, y] = see.from(i * 2, j * 2), end = line(x), p = (j * w + i) * 4;
                let c;
                if (y < top + n.n(x / 90, 4) * 5) {
                    const t = clamp(y / top);
                    c = [mix(8, 34, t), mix(18, 72, t), mix(38, 92, t)];
                } else if (y < end) {
                    const k = 0.72 + (y - top) / (end - top) * 0.42 + n.fbm(x / 40, y / 13, 4) * 0.35 + n.n(x / 3.2, y / 2) * 0.07, e = clamp(1 - (end - y) / 5);
                    c = [mix(46 * k, 96, e), mix(98 * k, 150, e), mix(62 * k, 84, e)];
                } else {
                    const d = y - end, bands = Math.sin((y + n.n(x / 120, y / 160) * 40) / 13) * 0.05, t = clamp(d / 420);
                    const k = (0.52 + n.ridge(x / 70, y / 46, 4) * 0.42 + n.fbm(x / 26 + 9, y / 12, 3) * 0.34 + bands) * mix(1, 0.62, clamp(d / (deep - end))) * (d < 16 ? 1.35 - d / 46 : 1);
                    c = [mix(74, 44, t) * k, mix(58, 42, t) * k, mix(56, 62, t) * k];
                }
                P[p] = c[0];
                P[p + 1] = c[1];
                P[p + 2] = c[2];
                P[p + 3] = 255;
            }
        }
        const cv = canvasOf(w, h);
        cv.getContext('2d').putImageData(I, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(cv, 0, 0, w * 2, h * 2);
        cv.width = cv.height = 0;
        const r = rng(3);
        ctx.fillStyle = '#dff0ff';
        for (let i = 0; i < width / 12.7; i++) {
            ctx.globalAlpha = 0.25 + r() * 0.6;
            ctx.fillRect(...see.to(r() * width, r() * top * 0.8), 2, 2);
        }
        ctx.globalAlpha = 1;
    };
    /** From the units of a picture to its pixels and back, for a camera { x, y, w }. */
    const seeing = (cam, W, H) => {
        const k = W / cam.w;
        return { k, to: (x, y) => [(x - cam.x) * k + W / 2, (y - cam.y) * k + H / 2], from: (x, y) => [(x - W / 2) / k + cam.x, (y - H / 2) / k + cam.y] };
    };
    /** A sign on the way down: an arrow in a ring, or for a floor no way leads to the ring that takes you there. d: the direction, 0 = to the right, 90 = down. */
    const waySign = (ctx, [x, y], r, d, paper) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = paper ? '#fbefd9' : '#0a1420';
        ctx.strokeStyle = paper ? '#8a4b12' : '#ffd36b';
        ctx.lineWidth = r * 0.17;
        ctx.lineCap = ctx.lineJoin = 'round';
        if (d === null) ctx.setLineDash([r * 0.28, r * 0.24]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, 7);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        if (d === null) ctx.arc(0, r * 0.12, r * 0.4, 0, 7);
        else {
            ctx.rotate(rad(d));
            ctx.moveTo(-r * 0.42, 0);
            ctx.lineTo(r * 0.38, 0);
            ctx.moveTo(r * 0.05, -r * 0.35);
            ctx.lineTo(r * 0.42, 0);
            ctx.lineTo(r * 0.05, r * 0.35);
        }
        ctx.stroke();
        if (d === null) fillPath(ctx, [[-r * 0.2, -r * 0.3], [0, -r * 0.56], [r * 0.2, -r * 0.3], [0, -r * 0.14]], '#ff6a7a');
        ctx.restore();
    };
    /** The arrow between two floors: [x, y, direction]. */
    const wayTo = ([x, y], [u, v]) => [(x + u) / 2, (y + v) / 2, Math.round(Math.atan2(v - y, u - x) * 180 / Math.PI)];
    /** The wood round what stands on the ground: what is behind it, then (front) what is before it. The second argument: a spread, see cutaway. */
    const woodland = ({ surface: { wood } }, { size: [w], top, land, trees, surface: G }) => {
        const r = rng(13), nl = noise(29), list = [];
        for (let i = 0; i < trees; i++) {
            const x = r() * w, y = top + 4 + wood.deep(r) * (land - top - 18), q = r();
            if (Math.abs(x - G.x) / (G.a * 1.2) + Math.abs(y - G.y) / (G.b * 1.32) > 1 && !wood.bare(x, y, G, nl)) list.push([x, y, q]);
        }
        list.sort((p, q) => p[1] - q[1]);
        return (ctx, see, front) => {
            for (const [x, y, q] of list) if (y >= G.y === front) crown(ctx, ...see.to(x, y), (3.3 + (y - top) * 0.052 + q * 2) * (G.a < 100 ? 0.8 : 1) * see.k, wood.tone(q), Math.floor(q * 50));
        };
    };
    /** One of the models of D at x, y in the units of the picture. */
    const standModel = (ctx, D, see, name, { x, y, a, b, T }, rock, near) => {
        const M = D.models[name], [cx, cy] = see.to(x, y), k = see.k, high = a * k * (near ? M.near || 0.34 : M.up || 0.4);
        if (cx + a * k < 0 || cy + (b + T) * k + 20 < 0 || cx - a * k > ctx.canvas.width || cy - b * k - high * 1.4 > ctx.canvas.height) return;
        const m = carve(ctx, { cx, cy, a: a * k, b: b * k, T: T * k, hs: high, rock, seed: hash(name) % 97 }, M.paint(near));
        if (M.trim) M.trim(ctx, m, a * k, near);
    };

    /**
     * All floors of a place, for the lists of drawn towns. book, of: as there. surface: what stands over it { book, name, sub, short (for a phone), model, rock, wood { deep(r),
     * bare(x, y, G, noise), tone(q) }, under(ctx, see, G), beside(ctx, see, G, gone) }. floors, in the order of the way down: { book (the place's name), also (places on the same
     * model), later (places its text or its drawing leaves out until the story has them), name and sub (what is written under it), sign (its symbol, 017), model (or three of them), tint, rock, stack (thin floors under it), count (say how many places it has; 'deep': those in its parts) }. models: name ->
     * { paint(near), trim(ctx, m, a, near) (what stands on it), up and near (how high it is) }. wide and narrow, for a wide window and a phone: { size [w, h], a, b, T, top, land,
     * trees, sign (size of an arrow), gap (between the thin floors), at [[x, y] per floor], turns [[x, y, direction]], way (the dotted way down), surface { x, y, a, b, text [x, y] } }.
     */
    const cutaway = (D) => ({ ...D, cut: true, names: [D.surface, ...D.floors].flatMap(f => [f.book, ...(f.also || []), ...(f.later || [])]).map(n => [n]) });
    function cutLayout(D, ids, { narrow, gone }) {
        const S = narrow ? D.narrow : D.wide, { a, b, T, at, surface: G } = S, [w, h] = S.size, idOf = (n) => ids[handPlain(n)];
        const all = [...D.floors.map((f, i) => [f, ...at[i], a, b]), [D.surface, G.x, G.y, G.a, G.b]];
        const names = all.map(([f, x, y]) => {
            const top = f === D.surface, [tx, ty] = top ? G.text : [x, y + b + (f.stack ? 9 + f.stack * (S.gap - 0.5) : T) + (narrow ? 12 : 16)];
            return [f.name, tx, ty, 0, 0, 'floor', 0, idOf(f.book), { sub: top && narrow ? f.short : typeof f.sub === 'function' ? f.sub(gone) : f.sub, count: narrow ? null : f.count }];
        });
        const same = new Map(D.floors.flatMap(f => (f.also || []).filter(n => idOf(n) !== undefined && idOf(f.book) !== undefined).map(n => [idOf(n), idOf(f.book)])));
        return {
            hand: true, still: true, whole: true, high: !!D.high, note: D.note || '', names, same, view: { x: w / 2, y: h / 2, w, h }, phone: null,
            rooms: all.map(([f, x, y, p, q]) => [f.name, x - p, y - q, x + p, y + q, 'floor', idOf(f.book)]),
            paint: (ctx, cam) => cutPaint(ctx, D, S, cam, gone), after: (ctx, cam, paper) => cutSigns(ctx, S, cam, paper)
        };
    }
    function cutPaint(ctx, D, S, cam, gone) {
        const see = seeing(cam, ctx.canvas.width, ctx.canvas.height), k = see.k, { a, b, T, top, land, at, surface: G } = S, [w, h] = S.size, nl = noise(29), wood = woodland(D, S);
        bedrock(ctx, see, (x) => land + nl.fbm(x / 80, 2, 3) * 12, { top, deep: h, width: w });
        wood(ctx, see, false);
        if (D.surface.under) D.surface.under(ctx, see, G);
        standModel(ctx, D, see, D.surface.model, { ...G, T: 2 }, D.surface.rock);
        if (D.surface.beside) D.surface.beside(ctx, see, G, gone);
        wood(ctx, see, true);
        D.floors.forEach((f, i) => {
            const n = f.stack || 0, [x, y] = at[i];
            hollow(ctx, ...see.to(x, y + n * 3), a * k, (b + n * 2) * k, (T + n * 5) * k, f.tint, i + 31);
        });
        D.floors.forEach((f, i) => {
            const n = f.stack || 0, x = at[i][0], y = at[i][1] - (n ? 5 : 0), t = S.gap * 0.55;
            for (let s = n; s > 0; s--) {
                const [cx, cy] = see.to(x, y + s * S.gap), p = a * k, q = b * k, d = t * k, tone = (m) => `rgb(${f.rock.map(v => Math.min(255, v * m) | 0)})`;
                fillPath(ctx, [[cx - p, cy], [cx, cy + q], [cx, cy + q + d], [cx - p, cy + d]], tone(1.45));
                fillPath(ctx, [[cx + p, cy], [cx, cy + q], [cx, cy + q + d], [cx + p, cy + d]], tone(0.85));
                fillPath(ctx, [[cx - p, cy], [cx, cy - q], [cx + p, cy], [cx, cy + q]], tone(0.4));
            }
            const three = Array.isArray(f.model);
            [f.model].flat().forEach((name, j) => standModel(ctx, D, see, name, three
                ? { x: x + (j - 1) * a * 0.27, y: y + (j - 1) * b * 0.4 - 2, a: a * 0.7, b: b * 0.7, T: T * 0.6 }
                : { x, y, a, b, T: n ? t : T }, f.rock));
        });
    }
    function cutSigns(ctx, S, cam, paper) {
        const see = seeing(cam, ctx.canvas.width, ctx.canvas.height);
        if (S.way) {
            const [p, q, u, v] = S.way.map(z => see.to(...z));
            ctx.save();
            ctx.strokeStyle = paper ? '#8a4b12' : '#ffd36b';
            ctx.lineWidth = 2.2 * see.k;
            ctx.lineCap = 'round';
            ctx.setLineDash([2 * see.k, 6 * see.k]);
            ctx.beginPath();
            ctx.moveTo(...p);
            ctx.bezierCurveTo(...q, ...u, ...v);
            ctx.stroke();
            ctx.restore();
        }
        for (const [x, y, d] of S.turns) waySign(ctx, see.to(x, y), S.sign * see.k, d, paper);
    }

    /**
     * One floor from near, for the lists of drawn towns. models: as above; plates: which of them [[name, x, y, size]], x and y from the middle, size 1 = the whole width; rock;
     * air: the light round it; sun: a light above it; surface: as above, for what stands on the ground in a wood; names: [name, u, v, dy, class, plate]: where on the floor a place
     * is (0 to 1 from the back corner to the lower right and to the lower left; outside of that it lies beside or above it).
     */
    const NEAR = { w: 888, h: 560, a: 432, b: 216, x: 444, y: 304 };
    function nearLayout(D, ids, { gone }) {
        const { w, h, x, y } = NEAR, plates = D.plates.map(([name, px, py, s]) => ({ name, x: x + px, y: y + py, a: NEAR.a * s, b: NEAR.b * s, T: s === 1 ? 22 : 16 }));
        const painters = plates.map(p => D.models[p.name].paint(true));
        const names = D.names.map(([n, u, v, dy = 0, kind = 'name', i = 0]) => {
            const p = plates[i], o = { z: 0, e: 0, w: 0 };
            if (u >= 0 && u < 1 && v >= 0 && v < 1) painters[i](u, v, o);
            return [n, p.x + (u - v) * p.a, p.y + (u + v - 1) * p.b - Math.max(0, o.z) * p.a * (D.models[p.name].near || 0.34), 0, dy, kind, 0, ids[handPlain(n)]];
        });
        return {
            hand: true, still: true, names, view: { x: w / 2, y: h / 2, w, h }, phone: { x: w / 2, y: h * 0.56, w: 440, h: 440 },
            paint: (ctx, cam) => {
                const W = ctx.canvas.width, H = ctx.canvas.height, see = seeing(cam, W, H), k = see.k, G = D.surface && { x: plates[0].x, y: plates[0].y, a: plates[0].a, b: plates[0].b };
                const wood = G && woodland(D, { size: [w], top: 70, land: h + 30, trees: 560, surface: G });
                if (G) {
                    bedrock(ctx, see, () => 1e6, { top: 70, deep: 2e6, width: w });
                    wood(ctx, see, false);
                    if (D.surface.under) D.surface.under(ctx, see, G);
                } else {
                    ctx.fillStyle = '#060c14';
                    ctx.fillRect(0, 0, W, H);
                    const [cx, cy] = see.to(x, y), g = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.66 * k);
                    for (const [at, dim, how] of [[0, 1, 0.5], [0.7, 0.46, 0.36], [1, 0.15, 0]]) g.addColorStop(at, rgb(D.air.map(v => v * dim), how));
                    ctx.fillStyle = g;
                    ctx.fillRect(0, 0, W, H);
                }
                if (D.sun) glow(ctx, ...see.to(w / 2, 6), w * 0.34 * k, D.sun, 0.5);
                for (const p of plates) standModel(ctx, D, see, p.name, G ? { ...p, T: 3 } : p, D.rock, true);
                if (G) {
                    if (D.surface.beside) D.surface.beside(ctx, see, G, gone);
                    wood(ctx, see, true);
                }
            }
        };
    }
    /** A drawn picture that is no town in relief: all floors, or one of them. o: { narrow, off (ids of places the story has not reached) }. */
    const depthLayout = (D, ids, o) => {
        const off = new Set(o.off || []), more = { narrow: !!o.narrow, gone: (name) => off.has(ids[handPlain(name)]) };
        return D.cut ? cutLayout(D, ids, more) : nearLayout(D, ids, more);
    };
