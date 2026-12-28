// ─────────────────────────── the drawn map: the drawing itself (parts 017 to 019) ───────────────────────────
// Everything that paints a picture of a place: the land, a city or an island from above, a house, a floor.
// It is one function that needs nothing around it but the canvas maker it is given, because it runs in two places:
//   - in a background worker, built from this function's own text (019, mapWorkerSource), so the panel is never held up;
//   - on the page itself where a browser has no worker to draw in.
// Both must give the same picture, so nothing in here may look at the page, the clock or Math.random: chance comes from rng(seed).
// What it draws is our own. Place names and positions come from the caller (the chat's own location book) or from the parts of the
// hand-laid worlds. The panel's side of it, with the queue and the kept pictures, is in 141-map-draw.js.
function mapDrawing(canvasOf) {
    const scenes = {};   // the kinds of picture one can ask for, filled in by the parts below (see 019)

    // ── chance that is the same every time ──
    const hash = (s) => {
        let h = 2166136261;
        for (const c of String(s)) {
            h ^= c.codePointAt(0);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    };
    const rng = (seed) => () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    /** Smooth noise from a seed: n one layer, fbm several on top of each other, ridge the same with sharp crests. */
    const noise = (seed) => {
        const r = rng(seed), P = new Uint8Array(512), GX = new Float64Array(256), GY = new Float64Array(256);
        const a = [...Array(256).keys()];
        for (let i = 255; i > 0; i--) {
            const j = Math.floor(r() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        for (let i = 0; i < 512; i++) P[i] = a[i & 255];
        for (let i = 0; i < 256; i++) {
            const t = (i / 256) * Math.PI * 2;
            GX[i] = Math.cos(t);
            GY[i] = Math.sin(t);
        }
        const f = (t) => t * t * t * (t * (t * 6 - 15) + 10);
        const n = (x, y) => {
            // called millions of times for one picture: the four corners are written out
            const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, U = f(u), l = P[X & 255] + Y, r = P[(X + 1) & 255] + Y;
            const p = P[l & 255], q = P[r & 255], s = P[(l + 1) & 255], t = P[(r + 1) & 255];
            const c = GX[p] * u + GY[p] * v, d = GX[s] * u + GY[s] * (v - 1);
            const a = c + U * (GX[q] * (u - 1) + GY[q] * v - c), b = d + U * (GX[t] * (u - 1) + GY[t] * (v - 1) - d);
            return (a + f(v) * (b - a)) * 1.5;
        };
        return {
            n,
            fbm: (x, y, o = 4) => {
                let s = 0, a = 0.5, k = 1;
                for (let i = 0; i < o; i++) {
                    s += a * n(x * k, y * k);
                    a *= 0.5;
                    k *= 2.03;
                }
                return s;
            },
            ridge: (x, y, o = 4) => {
                let s = 0, a = 0.5, k = 1, w = 1;
                for (let i = 0; i < o; i++) {
                    let v = 1 - Math.abs(n(x * k, y * k));
                    v *= v * w;
                    w = Math.min(1, v * 1.8);
                    s += a * v;
                    a *= 0.5;
                    k *= 2.1;
                }
                return s;
            }
        };
    };
    /** A fixed number from 0 to 1 for a cell of a grid. */
    const h2 = (a, b, c = 0) => {
        let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177);
        h = Math.imul(h ^ (h >>> 13), 1103515245);
        return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };

    // ── numbers, colours, text ──
    const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
    const mix = (a, b, t) => a + (b - a) * t;
    const sm = (a, b, x) => {
        const t = clamp((x - a) / (b - a));
        return t * t * (3 - 2 * t);
    };
    const rgb = (c, a = 1) => `rgba(${c.map(v => v | 0).join(',')},${a})`;
    const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
    const r1 = (v) => Math.round(v * 10) / 10;
    const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    // ── light, trees, paper ──
    /** A soft light on the picture. */
    const glow = (ctx, x, y, r, c, k = 1) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${c},${k})`);
        g.addColorStop(1, `rgba(${c},0)`);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
        ctx.restore();
    };
    /**
     * Of a long list of points { x, y } only those that matter at a spot: the plane is cut into squares, and pick(list, x, y, h) chooses once for
     * each square (x, y = its middle, h = from there to a corner). A short list is given back whole.
     */
    const nearby = (list, size, pick) => {
        if (list.length < 40) return () => list;
        const squares = new Map();
        return (x, y) => {
            const i = Math.floor(x / size), j = Math.floor(y / size), k = i * 1e6 + j;
            let l = squares.get(k);
            if (!l) squares.set(k, l = pick(list, (i + 0.5) * size, (j + 0.5) * size, size * 0.7072));
            return l;
        };
    };
    /** For nearby: everything that reaches into the square; reach(q) = how far q reaches. */
    const reaching = (reach) => (list, x, y, h) => list.filter(q => Math.hypot(q.x - x, q.y - y) <= reach(q) + h);
    /** For nearby: whatever can be the nearest one somewhere in the square, or is at most `more` farther away than it; r(q) = the size of q. */
    const nearest = (r = () => 0, more = 0) => (list, x, y, h) => {
        const d = list.map(q => Math.hypot(q.x - x, q.y - y) - r(q)), m = d.reduce((a, b) => Math.min(a, b), 1e9) + 2 * h + more;
        return list.filter((q, i) => d[i] <= m);
    };
    // tree crowns, drawn once per size and colour and stamped
    const stamps = new Map();
    const crown = (ctx, x, y, r, tone, k = 0) => {
        const key = `${tone}|${Math.round(r)}|${k % 5}`;
        let c = stamps.get(key);
        if (!c) {
            const R = Math.round(r), s = Math.ceil(R * 3), rn = rng(k % 5 + 11 + R);
            const [d, m, l] = {
                jungle: ['#0d3a2c', '#1d6646', '#46a26a'], leaf: ['#1b4a26', '#35803f', '#7fbf5c'], mang: ['#133b35', '#2b6b58', '#5ea583'],
                twist: ['#2c2b3a', '#4f4a5e', '#827a92'], pink: ['#8a3f63', '#d983a8', '#ffd2e2'], night: ['#08221f', '#0f3a31', '#1b5a47']
            }[tone];
            c = canvasOf(s, s);
            const g = c.getContext('2d'), X = s / 2, Y = s * 0.5;
            g.fillStyle = 'rgba(0,10,8,.42)';
            g.beginPath();
            g.ellipse(X + R * 0.34, Y + R * 0.86, R * 0.95, R * 0.4, 0, 0, 7);
            g.fill();
            g.fillStyle = tone === 'twist' ? '#37304a' : '#3a2a1c';
            g.fillRect(X - R * 0.1, Y + R * 0.3, R * 0.22, R * 0.6);
            const bl = (n, sp, rr, col, ox, oy) => {
                g.fillStyle = col;
                for (let i = 0; i < n; i++) {
                    const t = rn() * 6.283, q = Math.sqrt(rn()) * sp * R;
                    g.beginPath();
                    g.arc(X + ox * R + Math.cos(t) * q, Y + oy * R + Math.sin(t) * q * 0.8, rr * R * (0.8 + rn() * 0.4), 0, 7);
                    g.fill();
                }
            };
            bl(12, 0.55, 0.46, d, 0.04, 0.1);
            bl(11, 0.5, 0.34, m, -0.08, -0.06);
            bl(9, 0.42, 0.17, l, -0.22, -0.26);
            stamps.set(key, c);
        }
        ctx.drawImage(c, x - c.width / 2, y - c.height * 0.5 - r * 0.8);
    };
    /** Turns a finished picture into ink on paper (the parchment look). */
    const paperize = (ctx, W, H) => {
        const I = ctx.getImageData(0, 0, W, H), d = I.data;
        for (let i = 0; i < d.length; i += 4) {
            const l = Math.pow((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, 0.62), r = mix(70, 252, l);
            const g = mix(42, 236, l), b = mix(20, 200, l);
            d[i] = mix(r, Math.min(255, d[i] * 1.25 + 26), 0.42);
            d[i + 1] = mix(g, Math.min(255, d[i + 1] * 1.2 + 22), 0.42);
            d[i + 2] = mix(b, Math.min(255, d[i + 2] * 1.1 + 10), 0.42);
        }
        ctx.putImageData(I, 0, 0);
    };
