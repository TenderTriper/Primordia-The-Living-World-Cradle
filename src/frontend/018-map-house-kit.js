
    // ── houses: a floor cut open, seen from above. Sizes and furniture are ours; which rooms there are comes from the book ──
    // the floor of a room by its kind
    const ROOM_FLOOR = {
        hall: [206, 194, 176], stair: [190, 176, 156], cor: [172, 60, 58], dining: [150, 108, 72], kitchen: [196, 190, 178], parlor: [158, 112, 80],
        baths: [214, 222, 226], beds: [176, 134, 94], guest: [170, 124, 86], sick: [198, 172, 136], bed: [166, 116, 82], archive: [122, 84, 60],
        work: [116, 112, 116], cell: [104, 102, 106], store: [128, 118, 108], study: [146, 98, 66], bar: [164, 118, 78], quest: [186, 152, 112],
        office: [168, 130, 94], train: [198, 172, 130], vault: [120, 122, 130], blank: [160, 146, 130], chapel: [196, 188, 178], altar: [204, 196, 186], throne: [196, 186, 176], garden: [104, 146, 84], doll: [150, 110, 90],
        living: [178, 130, 88],
        // of our own time (018 map-house-modern)
        lobby: [206, 212, 216], class: [206, 178, 140], lab: [190, 206, 210], comp: [142, 156, 176], desks: [160, 170, 182], meet: [168, 176, 186], cafe: [214, 194, 164], cook: [208, 214, 216], ward: [216, 228, 230],
        plant: [120, 126, 132], stock: [136, 144, 154], steps: [176, 182, 188], tatami: [176, 186, 128], ink: [178, 186, 134], music: [190, 150, 110], lounge: [178, 164, 148], passage: [198, 204, 210], empty: [150, 158, 168],
        flat: [206, 184, 152], court: [218, 170, 114], pool: [214, 226, 232], seats: [150, 160, 172], stage: [150, 112, 80], lockers: [190, 200, 208], karaoke: [58, 48, 76], onsen: [168, 162, 152], reading: [222, 196, 156],
        stacks: [214, 188, 150], white: [246, 248, 250], platform: [186, 188, 190], dance: [214, 184, 142], fish: [120, 140, 160], club: [200, 176, 144], art: [204, 190, 172], tennis: [150, 176, 160], banquet: [190, 194, 138], drugs: [214, 224, 228],
        smith: [104, 96, 94], council: [150, 110, 78], ring: [222, 196, 146], gate: [168, 148, 124], box: [176, 72, 70], stand: [190, 180, 164]        // an arena
    };
    // wood, metal and cloth
    const DARK = [58, 44, 40], WOOD = [148, 100, 66], GOLD = [226, 182, 92], WHITE = [240, 236, 228], RED = [168, 54, 56];
    const GREEN = [92, 140, 88];
    /** Furnishes a room of kind t between two corners (metres). key: a number that varies the small things. */
    function furnish(a, t, x1, y1, x2, y2, key) {
        if (furnishModern(a, t, x1, y1, x2, y2, key)) return;
        const { box, pave, glow } = a, w = x2 - x1, h = y2 - y1, cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
        const b = (x, y, ww, hh, z, c, ex = {}) => box(x, y, ww, hh, z, c, c.map(v => v * 0.72), { k: 1, bare: 1, ...ex });
        const rug = (x, y, ww, hh, c) => {
            pave(x, y, ww, hh, c, 0.05);
            pave(x, y, ww - 0.7, hh - 0.7, c.map(v => Math.min(255, v * 1.22)), 0.05);
            pave(x, y, ww - 1.2, hh - 1.2, c, 0.05);
        };
        const chair = (x, y, c = RED) => b(x, y, 0.8, 0.8, 0.55, c);
        const plant = (x, y) => {
            b(x, y, 0.9, 0.9, 0.7, [150, 92, 66]);
            b(x, y, 1.1, 1.1, 1.6, GREEN, { kind: 'dome' });
        };
        const vase = (x, y, i) => {
            b(x, y, 0.6, 0.6, 1, [96, 132, 180]);
            b(x, y, 0.8, 0.8, 1.5, [[236, 120, 140], [250, 220, 120], [240, 240, 250]][i % 3], { kind: 'dome' });
        };
        const lamp = (x, y, r = 5, k = 0.4) => glow(x, y, r, '255,206,130', k, 1);
        const books = (x, y, l, v) => {
            const n = Math.floor(l / 0.5);
            b(x, y, v ? 0.8 : l, v ? l : 0.8, 1.9, DARK);
            for (let i = 0; i < n; i++) {
                const q = -l / 2 + (i + 0.5) * l / n;
                b(
                    v ? x : x + q, v ? y + q : y, 0.45, 0.45, 2,
                    [[150, 52, 48], [70, 96, 142], [92, 124, 84], [196, 158, 92], [112, 78, 130]][Math.floor(h2(i, Math.round(x * 7 + y), key) * 5)]
                );
            }
        };
        const bed = (x, y, c, s = 1, up = 1) => {
            b(x, y, 1.5 * s, 2.2 * s, 0.6, WHITE);
            b(x, y + up * 0.4 * s, 1.5 * s, 1.4 * s, 0.7, c);
            b(x, y - up * 0.8 * s, 1.1 * s, 0.5 * s, 0.8, [250, 250, 250]);
            b(x, y - up * 1.16 * s, 1.7 * s, 0.2, 1.2, WOOD);
        };
        if (/beds|guest/.test(t)) {
            const v = h > w, n = Math.max(1, Math.round((v ? h : w) / 5.4));
            const C = t === 'guest'
                ? [[92, 120, 170], [170, 70, 74], [96, 140, 104], [190, 150, 84]]
                : [[196, 120, 136], [120, 150, 190], [150, 176, 130]];
            for (let i = 0; i < n; i++) {
                const rx1 = v ? x1 : x1 + w * i / n, rx2 = v ? x2 : x1 + w * (i + 1) / n, ry1 = v ? y1 + h * i / n : y1;
                const ry2 = v ? y1 + h * (i + 1) / n : y2, mx = (rx1 + rx2) / 2, my = (ry1 + ry2) / 2;
                if (i) v ? a.wl(x1, ry1, x2, ry1) : a.wl(rx1, y1, rx1, y2);
                rug(mx, my + 0.4, Math.min(4, (rx2 - rx1) * 0.5), 1.8, C[(i + 1) % C.length].map(q => q * 0.8));
                bed(rx1 + (v ? 2 : (rx2 - rx1) / 2), ry1 + 1.7, C[i % C.length], t === 'guest' ? 1.15 : 1);
                b(rx2 - 1, ry1 + 1.1, 1.3, 0.9, 1.9, WOOD);
                b(rx2 - 1.2, ry2 - 1.1, 1.8, 0.9, 0.8, WOOD);
                chair(rx2 - 1.2, ry2 - 2, C[i % C.length]);
                if (t === 'guest') vase(rx1 + 0.9, ry2 - 0.9, i);
                lamp(rx1 + 1, ry1 + 1, 2.6, 0.35);
            }
            return;
        }
        if (t === 'bed' || t === 'sick') {
            const c = [[150, 120, 190], [96, 150, 190], [196, 110, 120]][key % 3];
            rug(cx, cy + 0.6, w * 0.5, h * 0.42, c);
            bed(cx, y1 + 2.6, c, t === 'sick' ? 1.3 : 1.75);
            if (t === 'bed') {
                for (const s of [-1, 1]) b(cx + s * 1.5, y1 + 1, 0.3, 0.3, 2.6, GOLD);
                b(x1 + 1.2, y2 - 1.6, 1.2, 3, 0.8, WOOD);
                chair(x1 + 2.4, y2 - 1.6, c);
                b(x2 - 1, y1 + 2.6, 1, 3, 2, WOOD);
                b(x2 - 3.4, y2 - 1.6, 3, 1.2, 0.8, c);
                b(x2 - 3.4, y2 - 3.2, 1.6, 0.9, 0.5, WOOD);
            } else {
                chair(cx + 2.2, y1 + 2.8, WOOD);
                b(cx - 2, y1 + 1.6, 0.9, 0.9, 0.8, WOOD);
                vase(cx - 2, y1 + 1.6, 2);
            }
            plant(x1 + 1, y1 + 1);
            lamp(cx + 2, y1 + 1.4, 4);
            for (let i = 0; i < 2; i++) glow(cx - w * 0.2 + i * w * 0.4, y2 - 1.4, 2.6, '255,250,220', 0.4, 0.1);
        } else if (t === 'dining') {
            const V = h > w, L = Math.max(w, h) * 0.66;
            rug(cx, cy, V ? 4.4 : L + 2, V ? L + 2 : 4.4, [92, 124, 92]);
            V ? b(cx, cy, 2, L, 0.8, WOOD) : b(cx, cy, L, 2, 0.8, WOOD);
            V ? pave(cx, cy, 0.8, L, WHITE, 0.82) : pave(cx, cy, L, 0.8, WHITE, 0.82);
            const n = Math.floor(L / 1.5);
            for (let i = 0; i < n; i++) {
                for (const s of [-1, 1]) {
                    const q = -L / 2 + (i + 0.5) * L / n;
                    chair(V ? cx + s * 1.6 : cx + q, V ? cy + q : cy + s * 1.6, GREEN);
                }
            }
            chair(V ? cx : cx - L / 2 - 0.8, V ? cy - L / 2 - 0.8 : cy, GOLD);
            for (let i = -1; i < 2; i++) {
                const p = V ? [cx, cy + i * L * 0.3] : [cx + i * L * 0.3, cy];
                b(...p, 0.4, 0.4, 1.4, GOLD);
                lamp(...p, 2.6, 0.5);
            }
            b(V ? cx : x1 + 0.4, V ? y1 + 0.4 : cy, V ? 2.4 : 0.3, V ? 0.3 : 2.4, 2, GOLD);
            vase(x2 - 0.9, y1 + 0.9, 0);
            vase(x2 - 0.9, y2 - 0.9, 1);
        } else if (t === 'kitchen') {
            b(cx, y1 + 0.8, w - 1.4, 1.1, 1, [212, 216, 220]);
            for (let i = 0; i < Math.floor(w / 3); i++) {
                const x = x1 + 1.8 + i * 3;
                b(x, y1 + 0.8, 1.1, 0.8, 1.1, DARK);
                glow(x, y1 + 0.9, 1.2, '255,130,50', 0.7, 1);
            }
            b(cx, cy + 0.6, Math.min(7, w * 0.5), 2, 0.9, WOOD);
            for (let i = 0; i < 9; i++) {
                b(
                    cx - w * 0.2 + h2(i, 1, key) * w * 0.4, cy + 0.2 + h2(i, 2, key) * 1, 0.4, 0.4, 1.1,
                    [[226, 90, 70], [240, 200, 90], WHITE, [110, 160, 90]][i % 4]
                );
            }
            b(x2 - 0.7, cy + 1, 0.9, h * 0.5, 1.8, WOOD);
            for (const q of [-1.4, 0, 1.4]) b(x1 + 1.2 + (q + 1.4) * 0.8, y2 - 1.2, 0.9, 0.9, 1, [146, 98, 62], { kind: 'dome', rise: 0.2 });
        } else if (t === 'living') {
            rug(cx, y1 + 4.2, 7, 4, [186, 104, 68]);
            b(cx, y1 + 0.8, 3.8, 1, 1.9, [176, 168, 160]);
            b(cx, y1 + 1.2, 2, 0.5, 1, DARK);
            glow(cx, y1 + 1.9, 5, '255,140,50', 0.9, 0.6);
            for (const s of [-1, 1]) b(cx + s * 3, y1 + 4, 1.3, 2.8, 0.75, [196, 146, 92]);
            const ty = y2 - 4.6, L = w * 0.6;
            b(cx, ty, L, 2.6, 0.85, [158, 108, 70]);
            pave(cx, ty, L * 0.94, 0.7, [214, 186, 140], 0.86);
            const n = Math.floor(L / 1.5);
            for (let i = 0; i < n; i++) {
                for (const s of [-1, 1]) {
                    chair(
                        cx - L / 2 + (i + 0.5) * L / n, ty + s * 1.95,
                        [[190, 90, 70], [90, 130, 180], [220, 180, 90], [110, 150, 96], [150, 110, 170]][Math.floor(h2(i, s + 3, key) * 5)]
                    );
                }
            }
            for (let i = 0; i < 6; i++) {
                b(
                    cx - L * 0.4 + i * L * 0.16, ty + (h2(i, 1, 1) - 0.5) * 1.2, 0.6, 0.6, 1, [WHITE, [226, 150, 80], [150, 190, 110]][i % 3],
                    { kind: 'dome', rise: 0.1 }
                );
            }
            for (let i = 0; i < 6; i++) {
                b(
                    x1 + 1 + (i % 3) * 0.9, y1 + 5 + Math.floor(i / 3) * 1, 0.6, 0.6, 0.6,
                    [[226, 80, 80], [80, 140, 220], [246, 206, 90], [120, 190, 110]][i % 4]
                );
            }
            for (let i = 0; i < 3; i++) b(x2 - 0.8, y1 + 4.6 + i * 0.6, 0.3, 0.3, 1.8, [168, 122, 80]);
            plant(x1 + 1, y1 + 1);
            books(x2 - 3, y1 + 0.7, 3.4, 0);
            lamp(cx - L * 0.3, ty, 3.4);
            lamp(cx + L * 0.3, ty, 3.4);
        } else if (t === 'parlor') {
            rug(cx, cy + 0.6, w * 0.56, h * 0.5, [128, 52, 62]);
            b(cx, y1 + 0.8, 3.4, 1, 1.9, [176, 168, 160]);
            b(cx, y1 + 1.2, 1.8, 0.5, 1, DARK);
            glow(cx, y1 + 1.9, 4, '255,140,50', 0.85, 0.6);
            b(cx, y1 + 0.34, 1.5, 0.2, 2.2, GOLD);
            for (const s of [-1, 1]) b(cx + s * 3.2, cy + 0.8, 1.3, 3.4, 0.75, [96, 70, 120]);
            b(cx, cy + 0.8, 2.2, 1.6, 0.5, WOOD);
            b(cx, cy + 3, 3.4, 1.2, 0.75, [96, 70, 120]);
            plant(x1 + 1, y1 + 1);
            plant(x2 - 1, y1 + 1);
        } else if (t === 'baths') {
            b(cx, cy, w * 0.62, h * 0.62, 0.35, [236, 240, 240]);
            pave(cx, cy, w * 0.54, h * 0.54, [92, 188, 208], 0.36);
            b(cx, cy, 1.3, 1.3, 2.6, GOLD, { kind: 'cone', rise: 0.6 });
            for (const p of [-1, 1]) {
                for (const q of [-1, 0, 1]) b(cx + p * w * 0.39, cy + q * h * 0.36, 0.9, 0.9, 2.4, WHITE, { kind: 'cone', rise: 0.2 });
            }
            for (let i = 0; i < 7; i++) {
                glow(cx + (h2(i, 1, key) - 0.5) * w * 0.6, cy + (h2(i, 2, key) - 0.5) * h * 0.6, 2.6, '255,255,255', 0.35, 1.5);
            }
            b(x1 + 1, y2 - 1.6, 1, 2.4, 0.5, WOOD);
            b(x2 - 1, y2 - 1.6, 1, 2.4, 1.7, WOOD);
        } else if (t === 'archive' || t === 'library') {
            const V = h > w, n = Math.max(1, Math.floor(((V ? h : w) - 4) / 3.2));
            books(cx, y1 + 0.7, w - 1.4, 0);
            for (let i = 0; i < n; i++) {
                const q = (V ? y1 : x1) + 4 + i * 3.2;
                if (V) {
                    books(x1 + w * 0.29, q, w * 0.32, 0);
                    books(x2 - w * 0.29, q, w * 0.32, 0);
                } else books(q, cy + 0.8, h * 0.52, 1);
            }
            if (V) {
                for (let i = 0; i < 4; i++) {
                    const y = y1 + 5 + i * (h - 8) / 3;
                    b(cx, y, 1.1, 1.1, 1, WHITE);
                    b(cx, y, 0.7, 0.7, 1.5, [GOLD, [150, 200, 220], RED, GOLD][i], { kind: 'dome' });
                    glow(cx, y, 2, '255,220,140', 0.4, 1.4);
                }
            }
            for (let i = 0; i < 5; i++) {
                if (V) b(x2 - 0.36, y1 + 4 + i * (h - 7) / 4, 0.2, 1.6, 2, GOLD);
            }
        } else if (t === 'work') {
            for (const [p, q] of [[0.26, 0.28], [0.74, 0.28], [0.26, 0.72], [0.74, 0.72]]) {
                const x = x1 + w * p, y = y1 + h * q;
                b(x, y, Math.min(4.4, w * 0.34), 1.6, 0.9, [112, 92, 84]);
                b(x - 0.8, y, 0.5, 0.5, 1.5, [120, 210, 220], { kind: 'dome' });
                b(x + 0.7, y, 0.7, 0.5, 1.2, GOLD);
                glow(x - 0.8, y, 2.6, '110,230,255', 0.6, 1.2);
            }
            a.disc(cx, cy, 2.6, 2.6, [88, 76, 120]);
            a.disc(cx, cy, 2.1, 2.1, [108, 96, 148]);
            glow(cx, cy, 4.4, '170,130,255', 0.7, 0.2);
        } else if (t === 'smith') {      // the hearth with its fire, the anvil, a tub of water, blades on the wall
            const q = Math.min(1, w / 9);
            b(cx, y1 + 1.5, 4.6 * q, 2.4, 2, [126, 96, 88]);
            b(cx, y1 + 1, 2.4 * q, 1.4, 4.2, [104, 80, 74]);
            b(cx, y1 + 2, 2.4 * q, 1.2, 2.1, [255, 150, 60]);
            glow(cx, y1 + 2.4, 5, '255,140,50', 0.95, 2);
            b(cx - 0.4 * q, cy + 0.9, 1.5, 1.2, 0.8, WOOD);
            b(cx - 0.4 * q, cy + 0.9, 2.2 * q, 0.8, 1.4, [96, 100, 112]);
            glow(cx, cy + 0.9, 1.8, '255,180,90', 0.7, 1.5);
            b(x2 - 1.5, cy + 1.6, 1.5, 1.5, 0.9, [96, 158, 190], { kind: 'dome', rise: 0.05 });
            b(x1 + 0.8, cy, 0.7, Math.min(5, h * 0.55), 1.1, DARK);
            for (let i = 0; i < 5; i++) b(x1 + 0.7, cy - Math.min(2, h * 0.22) + i * Math.min(1, h * 0.11), 0.4, 0.3, 2.6, i % 2 ? GOLD : [196, 204, 216]);
            if (h > 8) { b(cx, y2 - 1.5, w * 0.5, 1.2, 0.9, WOOD); for (let i = -2; i < 3; i++) b(cx + i * w * 0.09, y2 - 1.5, 0.8, 0.5, 1.1, i % 2 ? [150, 156, 168] : GOLD); }
        } else if (t === 'council') {    // one long table for all, the highest chair at its head, banners behind it
            const V = h > w, m = cy + 0.8, L = Math.min((V ? h : w) - 5.4, 15), W = Math.min((V ? w : h) * 0.3, 3.6), n = Math.max(2, Math.floor(L / 1.6)), put = (x, y, l, d, z, c) => (V ? b(cx + y, m + x, d, l, z, c) : b(cx + x, m + y, l, d, z, c));
            V ? rug(cx, m, W + 4.6, L + 2.4, [84, 96, 150]) : rug(cx, m, L + 2.4, W + 4.6, [84, 96, 150]);
            put(0, 0, L, W, 0.9, WOOD); V ? pave(cx, m, W * 0.4, L * 0.92, [214, 204, 180], 0.92) : pave(cx, m, L * 0.92, W * 0.4, [214, 204, 180], 0.92);
            for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = -L / 2 + (i + 0.5) * L / n, y = s * (W / 2 + 0.9); chair(cx + (V ? y : x), m + (V ? x : y), [92, 108, 172]); }
            put(-L / 2 - 1, 0, 1, 1.3, 2.2, GOLD);
            for (const s of [-1, 1]) { b(cx + s * w * 0.26, y1 + 0.35, 1.5, 0.3, 3, s < 0 ? RED : [92, 108, 172]); put(s * L * 0.24, 0, 0.3, 0.3, 1.5, WHITE); glow(cx + (V ? 0 : s * L * 0.24), m + (V ? s * L * 0.24 : 0), 2.4, '255,214,140', 0.7, 1.6); }
        } else if (t === 'cell') {
            a.wl(cx, y1, cx, cy + 0.6);
            a.wl(x1, cy + 0.6, x2 - 2.6, cy + 0.6);
            for (let i = 0; i < 5; i++) b(x2 - 2.3 + i * 0.5, cy + 0.6, 0.16, 0.16, 2, [70, 74, 84]);
            for (const x of [x1 + 1.6, cx + 1.6]) {
                b(x, y1 + 2, 1.3, 2.4, 0.5, [150, 130, 110]);
                b(x, y1 + 1.2, 1, 0.6, 0.6, WHITE);
            }
            b(cx + 4, y1 + 1.2, 0.8, 0.8, 0.8, WOOD);
            lamp(cx + 4, y1 + 1.4, 3.4, 0.7);
            for (const [p, q] of [[cx + 5, y1 + 3], [cx + 5.8, y1 + 3.6], [cx + 4.4, y1 + 3.8]]) {
                b(p, q, 0.7, 0.7, 0.8, [[236, 150, 170], [150, 190, 230], [240, 210, 130]][Math.abs(Math.round(p)) % 3], { kind: 'dome' });
            }
        } else if (t === 'store' || t === 'vault') {
            const n = Math.floor(w / 2.4), m = Math.floor(h / 2.6);
            for (let i = 0; i < n; i++) {
                for (let j = 0; j < m; j++) {
                    if ((j === 0 || j === m - 1 || i === 0) && h2(i, j, key) > 0.25) {
                        const x = x1 + 1.4 + i * 2.4, y = y1 + 1.4 + j * 2.6;
                        t === 'vault'
                            ? (b(x, y, 1.6, 1.1, 0.9, [120, 84, 60], { kind: 'barrel', rise: 0.3 }), b(x, y + 0.5, 0.4, 0.2, 0.9, GOLD))
                            : h2(i, j, key + 1) > 0.5
                                ? b(x, y, 1.3, 1.3, 1.2, [150, 106, 70], { kind: 'dome', rise: 0.2 })
                                : b(x, y, 1.5, 1.4, 1.1 + h2(j, i, key) * 0.6, [170, 134, 92]);
                    }
                }
            }
        } else if (t === 'bar') {
            b(cx, y1 + 2.2, w * 0.7, 0.9, 1.1, WOOD);
            b(cx, y1 + 0.6, w * 0.74, 0.6, 1.9, DARK);
            for (let i = 0; i < Math.floor(w * 0.7 / 0.7); i++) {
                b(cx - w * 0.34 + i * 0.7, y1 + 0.6, 0.3, 0.3, 2.3, [[196, 90, 70], [90, 150, 110], [226, 190, 110], [120, 110, 170]][i % 4]);
            }
            for (let i = 0; i < Math.floor(w * 0.6 / 1.6); i++) chair(cx - w * 0.28 + i * 1.6, y1 + 3.4, WOOD);
            const n = Math.max(1, Math.floor((w - 2) / 4.4)), m = Math.max(1, Math.floor((h - 5) / 4));
            for (let i = 0; i < n; i++) {
                for (let j = 0; j < m; j++) {
                    const x = x1 + (i + 0.5) * w / n, y = y1 + 5 + (j + 0.5) * (h - 5.4) / m;
                    b(x, y, 1.7, 1.7, 0.8, [176, 128, 84], { kind: 'dome', rise: 0.05 });
                    for (const [p, q] of [[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]]) chair(x + p, y + q, [150, 96, 62]);
                    glow(x, y, 1.8, '255,200,120', 0.4, 0.9);
                }
            }
        } else if (t === 'quest') {
            b(cx, y1 + 0.5, w * 0.62, 0.3, 2.3, DARK);
            for (let i = 0; i < Math.floor(w * 0.58 / 0.9); i++) {
                if (h2(i, 3, key) > 0.2) {
                    b(
                        cx - w * 0.29 + i * 0.9 + 0.4, y1 + 0.74, 0.6, 0.2, 2 - h2(i, 1, key) * 0.7,
                        [[250, 240, 210], [236, 220, 180], [240, 200, 160]][i % 3]
                    );
                }
            }
            b(x2 - 1.8, cy + 0.6, 1.1, h * 0.5, 1.1, WOOD);
            for (let i = 0; i < 3; i++) chair(x2 - 0.8, cy - h * 0.14 + i * h * 0.2, [90, 120, 160]);
            rug(cx - 1, cy + 1, w * 0.34, h * 0.4, [150, 60, 56]);
            for (const [p, q] of [[-0.36, 0.3], [-0.36, -0.02]]) {
                b(cx + w * p, cy + h * q, 2.6, 1.3, 0.8, WOOD);
                for (const s of [-1, 1]) b(cx + w * p, cy + h * q + s * 1.2, 2.4, 0.5, 0.5, [150, 100, 64]);
            }
            plant(x1 + 1, y1 + 1);
        } else if (t === 'office' || t === 'study') {
            rug(cx, cy + 0.8, w * 0.5, h * 0.42, t === 'study' ? [96, 60, 110] : [90, 110, 140]);
            b(cx, cy - 0.4, Math.min(3.6, w * 0.4), 1.5, 0.85, DARK);
            chair(cx, cy - 1.7, RED);
            b(cx - 0.9, cy - 0.4, 0.7, 0.6, 0.95, WHITE);
            b(cx + 1, cy - 0.5, 0.3, 0.3, 1.2, GOLD);
            lamp(cx + 1, cy - 0.4, 3, 0.6);
            for (const s of [-1, 1]) chair(cx + s * 1.1, cy + 1.6, [120, 90, 150]);
            books(cx, y1 + 0.7, w * 0.7, 0);
            if (t === 'office') books(x1 + 0.7, cy + 1, h * 0.4, 1);
        } else if (t === 'train') {
            for (let i = 0; i < Math.floor(w / 3); i++) {
                for (let j = 0; j < Math.floor(h / 3); j++) {
                    if ((i + j) % 2) pave(x1 + 1.5 + i * 3, y1 + 1.5 + j * 3, 2.9, 2.9, [184, 154, 112], 0.05);
                }
            }
            for (let i = 0; i < 3; i++) {
                const x = x1 + (i + 0.5) * w / 3;
                b(x, y1 + 2.2, 0.4, 0.4, 1.6, WOOD);
                b(x, y1 + 2.2, 1.4, 0.3, 1.3, WOOD);
                b(x, y1 + 2.2, 0.7, 0.7, 1.9, [206, 176, 120], { kind: 'dome' });
            }
            b(x1 + 0.6, cy + 1, 0.5, h * 0.4, 1.7, DARK);
            for (let i = 0; i < 5; i++) b(x1 + 0.9, cy + 1 - h * 0.17 + i * h * 0.085, 0.2, 0.2, 2, [200, 206, 214]);
            a.disc(cx, cy + 1.4, Math.min(w, h) * 0.24, Math.min(w, h) * 0.24, [214, 190, 148]);
        } else if (t === 'doll') {
            rug(cx, cy, w * 0.5, h * 0.5, [120, 80, 120]);
            b(x1 + 1.6, y1 + 1.4, 1, 0.8, 0.8, WOOD);
            b(x1 + 1.6, y1 + 1.4, 0.6, 0.6, 1.8, [210, 60, 74], { kind: 'cone', rise: 0.4 });
            b(x1 + 1.6, y1 + 1.3, 0.4, 0.4, 2.1, WHITE, { kind: 'dome' });
            glow(x1 + 1.6, y1 + 1.6, 2.6, '200,120,255', 0.5, 1);
            books(cx + 1, y1 + 0.6, w * 0.4, 0);
        } else if (t === 'altar') {      // a chapel: the altar at the far wall, a carpet and benches
            const n = Math.max(1, Math.floor((h - 5) / 1.7)), l = Math.max(1.4, w * 0.3);
            rug(cx, cy, 2, h - 1, RED);
            b(cx, y1 + 1.6, Math.min(6, w * 0.5), 2, 0.5, [224, 216, 204]);
            b(cx, y1 + 1.5, 2.8, 1, 1.3, WHITE);
            b(cx, y1 + 0.7, 0.5, 0.4, 2.6, GOLD);
            for (const s of [-1, 1]) {
                b(cx + s * 2.2, y1 + 1.4, 0.4, 0.4, 1.8, GOLD);
                lamp(cx + s * 2.2, y1 + 1.4, 3.4, 0.55);
                for (let i = 0; i < n; i++) b(cx + s * (1.4 + l / 2), y1 + 4.4 + i * 1.7, l, 0.7, 0.6, WOOD);
            }
            for (let i = 0; i < 2; i++) glow(cx - w * 0.25 + i * w * 0.5, cy + 1, 3, i ? '150,190,255' : '255,190,150', 0.4, 0.1);
        } else if (t === 'throne') {     // the throne on its steps, a long carpet and columns
            rug(cx, cy + 0.6, 2.8, h - 1.4, RED);
            b(cx, y1 + 2, Math.min(8, w * 0.5), 3, 0.35, [226, 216, 200]);
            b(cx, y1 + 1.7, Math.min(5.4, w * 0.36), 2.2, 0.7, [236, 228, 214]);
            b(cx, y1 + 1.5, 1.5, 1.3, 1.5, RED);
            b(cx, y1 + 0.9, 1.9, 0.5, 3.3, GOLD);
            for (const s of [-1, 1]) {
                b(cx + s * 1, y1 + 1.6, 0.35, 1.4, 1.9, GOLD);
                for (let i = 0; i < 3; i++) { const x = cx + s * w * 0.32, y = y1 + h * (0.24 + 0.27 * i); b(x, y, 0.9, 0.9, 2.3, WHITE, { kind: 'cone', rise: 0.2 }); lamp(x, y + 0.6, 2.8, 0.4); }
            }
            glow(cx, y1 + 2, 4.4, '255,220,150', 0.5, 1);
        } else if (t === 'garden') {     // under the open sky, between the walls of the house
            pave(cx, cy, 1.6, h - 0.8, [206, 192, 164], 0.06);
            pave(cx, cy, w - 0.8, 1.6, [206, 192, 164], 0.06);
            a.disc(cx, cy, 2, 2, [196, 190, 178], 0.4);
            a.disc(cx, cy, 1.4, 1.4, [96, 176, 206], 0.44);
            for (const p of [-1, 1]) for (const q of [-1, 1]) {
                const x = cx + p * w * 0.29, y = cy + q * h * 0.29;
                if ((p + q + key) % 3) a.tree(x, y, Math.min(1.9, w * 0.13), [92, 146, 80]); else for (let i = 0; i < 5; i++) b(x + Math.cos(i * 1.26) * 1.1, y + Math.sin(i * 1.26) * 0.9, 0.7, 0.7, 0.6, [[236, 120, 140], [250, 220, 120], [178, 130, 214]][i % 3], { kind: 'dome' });
            }
        } else if (t === 'stair' || t === 'stairdown') {
            const n = 9, d = t === 'stairdown';
            for (let i = 0; i < n; i++) {
                b(
                    cx, y2 - 0.6 - (h - 1.2) * (i + 0.5) / n, w - 1.2, (h - 1.2) / n, d ? 0.05 : 0.15 + i * 0.22,
                    i % 2 ? [220, 208, 188] : [200, 186, 164].map(v => d ? v * (1 - i * 0.07) : v)
                );
            }
            pave(cx, cy, 1.4, h - 1.2, RED, d ? 0.07 : null);
        } else if (t === 'hall') {
            rug(cx, cy + 0.2, 3, h - 0.8, RED);
            for (const s of [-1, 1]) {
                b(cx + s * w * 0.3, cy, 0.8, 0.8, 2.3, WHITE, { kind: 'cone', rise: 0.2 });
                vase(cx + s * (w / 2 - 1), y1 + 1.6, s + 1);
                vase(cx + s * (w / 2 - 1), y2 - 1.4, s + 2);
                glow(cx + s * w * 0.3, cy, 3, '255,214,140', 0.4, 2);
            }
            glow(cx, cy, 5, '255,220,150', 0.5, 0.2);
        } else if (t === 'cor') {
            const V = h > w, n = Math.floor(Math.max(w, h) / 6);
            for (let i = 0; i < n; i++) {
                const q = (i + 0.5) * Math.max(w, h) / n;
                glow(V ? cx : x1 + q, V ? y1 + q : cy, 2.6, '255,214,140', 0.4, 0.3);
            }
        }
    }
    /** A leafy tree made of several round crowns, for pictures close enough to see one. */
    const leafy = (a, x, y, r, c) => {
        for (let k = 0; k < 8; k++) {
            const g = k * 0.785 + h2(Math.round(x), Math.round(y), 2) * 3, d = r * (0.42 + 0.14 * h2(k, Math.round(x + y), 3));
            const m = 0.88 + 0.24 * h2(k, Math.round(x - y), 4);
            a.tree(x + Math.cos(g) * d, y + Math.sin(g) * d * 0.9, r * 0.5, c.map(v => v * m));
        }
        a.tree(x, y, r * 0.72, c.map(v => v * 1.08));
    };
    /**
     * One floor as something relief() can paint. H: { floors: [{ rooms, blocks, doors, glass, wall, side, over, storey, bare (no furniture of ours) }], out(x, y, o, N, floor) the ground
     * round the house, dress(a, floor) what stands on it, over(a, floor) what comes last }. A room: [name, x1, y1, x2, y2, kind].
     */
    const houseRelief = (H, fl, cam) => ({
        cam, up: RELIEF_UP, over: H.floors[fl].over || 8, seed: 31, storey: H.floors[fl].storey || 1.4, shade: 0.3, grain: 1.1,
        ground: (x, y, o, N) => H.out(x, y, o, N, fl),
        build: (a) => {
            const { box, pave, paint } = a, L = H.floors[fl], W = L.wall || [238, 230, 216], WS = L.side || [186, 166, 142];
            a.wl = (x1, y1, x2, y2, z = 2, c = W, s = WS) => box((x1 + x2) / 2, (y1 + y2) / 2, Math.abs(x2 - x1) + 0.42, Math.abs(y2 - y1) + 0.42, z, c, s, { k: 1, bare: 1 });
            if (H.dress) H.dress(a, fl);
            for (const [x1, y1, x2, y2] of L.blocks) pave((x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1, [188, 172, 150], 0.05);
            L.rooms.forEach(([n, x1, y1, x2, y2, t]) => {
                const c = (ROOM_FLOOR[t.replace('stairdown', 'stair').replace('library', 'archive')] || ROOM_FLOOR.blank).map(v => v * (n || /hall|stair|cor|lobby|steps|passage/.test(t) ? 1 : 0.86));
                pave((x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1, c, 0.05);
                if (/beds|guest|bed|dining|parlor|living|study|office|archive|library|bar|quest|blank|sick|doll/.test(t)) {
                    paint((x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1, (u, v) => {
                        const j = Math.floor((v + 200) / 0.62);
                        const s = (v + 200) / 0.62 % 1 < 0.1 || ((u + 200 + (j % 3) * 1.6) / 4.6 % 1) < 0.02;
                        return s ? c.map(q => q * 0.84) : c.map(q => q * (0.96 + 0.07 * h2(j, Math.floor((u + 200 + (j % 3) * 1.6) / 4.6), 3)));
                    });
                } else if (/kitchen|baths|hall|stair|cell|work|vault|store|chapel|altar|throne/.test(t)) {
                    paint((x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1, (u, v) => {
                        const p = Math.floor((u + 200) / 1.3), q = Math.floor((v + 200) / 1.3);
                        return ((u + 200) / 1.3 % 1) < 0.05 || ((v + 200) / 1.3 % 1) < 0.05
                            ? c.map(z => z * 0.86)
                            : (p + q) % 2 ? c : c.map(z => z * 0.95);
                    });
                }
            });
            for (const [, x1, y1, x2, y2, t] of L.rooms) {
                if (!/^(cor|passage|ring|gate|box|stand)$/.test(t)) {
                    a.wl(x1, y1, x2, y1);
                    a.wl(x1, y2, x2, y2);
                    a.wl(x1, y1, x1, y2);
                    a.wl(x2, y1, x2, y2);
                }
            }
            for (const [x1, y1, x2, y2] of L.blocks) {
                const e = [218, 208, 192];
                for (const [p, q, r, s] of [[x1, y1, x2, y1], [x1, y2, x2, y2], [x1, y1, x1, y2], [x2, y1, x2, y2]]) {
                    if (!L.blocks.some(b => b[0] !== x1 && (p + r) / 2 > b[0] + 0.1 && (p + r) / 2 < b[2] - 0.1 && (q + s) / 2 > b[1] + 0.1 && (q + s) / 2 < b[3] - 0.1)) a.wl(p, q, r, s, 2.2, e, WS);
                }
            }
            if (!L.bare) L.rooms.forEach((r, i) => furnish(a, r[5], r[1], r[2], r[3], r[4], i + 3));
            for (const [x, y, v] of L.doors || []) pave(x, y, v ? 1 : 1.8, v ? 1.8 : 1, [214, 176, 122], 0.05);
            if (L.glass) {
                for (const [x1, y1, x2, y2] of L.glass) {
                    const n = Math.max(1, Math.round(Math.max(x2 - x1, y2 - y1) / 4));
                    for (let i = 0; i < n; i++) {
                        const x = x1 + (x2 - x1) * (i + 0.5) / n, y = y1 + (y2 - y1) * (i + 0.5) / n;
                        box(x, y, x1 === x2 ? 0.6 : 2, x1 === x2 ? 2 : 0.6, 2.3, [150, 206, 230], [120, 180, 210], { k: 1, bare: 1 });
                    }
                }
            }
            if (H.over) H.over(a, fl);
        }
    });
