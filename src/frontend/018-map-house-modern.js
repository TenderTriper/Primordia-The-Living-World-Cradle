
    // ── the rooms of our own time, for the houses of a standard map that say so (ground: modern), and for a bath or a tatami room in any house ──
    const MODERN_ROOMS = {
        cook: 'cook', meet: 'meet', plant: 'plant', desks: 'office', stock: 'store', steps: 'stairs', tatami: 'tea', ink: 'ink', music: 'music', art: 'art',
        lounge: 'guest', lobby: '', class: '', lab: '', comp: '', ward: '', passage: '', empty: '', flat: '', court: '', pool: '', seats: '', stage: '', lockers: '', karaoke: '', onsen: '', reading: '', stacks: '', white: '', platform: '', dance: '', fish: '', club: '', tennis: '', banquet: '', drugs: ''
    };
    /** What the rooms of a plain house are in a house of our own time, and what stands in a room without a name, by the sign of the house. */
    const MODERN_FOR = { hall: 'lobby', stair: 'steps', stairdown: 'steps', cor: 'passage', store: 'stock', guest: 'flat', parlor: 'lounge', living: 'lounge', bed: 'flat', beds: 'flat', study: 'desks', office: 'desks', blank: 'empty', kitchen: 'cook', quest: 'club' };
    const MODERN_SPARE = { city: 'flat', school: 'class', heal: 'ward', inn: 'karaoke', road: 'stock' };
    const modernPut = () => handOnce('modern', 'rooms', () => SCHOOL_COTE().put);
    /** Furnishes such a room between two corners (metres); false: it is none of them. */
    function furnishModern(a, t, x1, y1, x2, y2, key) {
        if (!Object.hasOwn(MODERN_ROOMS, t)) return false;
        if (MODERN_ROOMS[t]) { modernPut()(a, MODERN_ROOMS[t], x1, y1, x2, y2); return true; }
        const { pave, paint, disc } = a, w = x2 - x1, h = y2 - y1, cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, WHITE_ = [240, 243, 246], STEEL = [170, 180, 190], INK = [58, 66, 80], OAK = [214, 184, 142];
        const b = (x, y, ww, hh, z, c, ex = {}) => a.box(x, y, ww, hh, z, c, c.map(v => v * 0.76), { k: 1, bare: 1, ...ex }), some = (n, f) => { for (let i = 0; i < n; i++) f(i); }, line = (x, y, ww, hh, c) => pave(x, y, ww, hh, c, 0.06);
        const water = (x, y, ww, hh) => paint(x, y, ww, hh, (u, v) => { const q = h2(Math.floor(u * 1.4), Math.floor(v * 1.4), 5); return [70 + q * 16, 176 + q * 14, 214 + q * 10, 0.25]; });
        const plants = (...at) => at.forEach(([x, y]) => { b(x, y, 0.9, 0.9, 0.6, WHITE_); b(x, y, 1.1, 1.1, 1.5, [92, 150, 84], { kind: 'dome' }); });
        ({
            empty: () => {},
            lobby: () => {          // the front desk, seats to wait on and a wall of letter boxes
                b(cx, y1 + h * 0.3, Math.min(w * 0.6, 7), 1.1, 1.1, OAK); b(cx, y1 + h * 0.3 - 1.3, 0.8, 0.7, 0.6, INK); for (const s of [-1, 1]) { b(cx + s * (w / 2 - 1.3), y2 - h * 0.34, 1, Math.min(3.4, h * 0.36), 0.55, [92, 130, 178]); plants([cx + s * (w / 2 - 1.2), y2 - 1.2]); }
                b(cx, y1 + 0.6, Math.min(w * 0.7, 9), 0.4, 1.7, STEEL); a.glow(cx, cy, 5, '240,246,255', 0.4, 0.4);
            },
            class: () => {          // the board, the teacher's desk and rows of desks
                const n = Math.max(2, Math.floor((w - 2) / 2)), m = Math.max(2, Math.floor((h - 4.4) / 1.9)); b(cx, y1 + 0.6, w * 0.6, 0.25, 1.8, [62, 104, 86]); b(cx - w * 0.2, y1 + 2, 1.8, 0.9, 0.85, [150, 106, 70]);
                some(m, j => some(n, i => { const x = x1 + 1 + (w - 2) * (i + 0.5) / n, y = y1 + 3.9 + (h - 5) * j / Math.max(1, m - 1) * 0.96; b(x, y, 1.1, 0.7, 0.65, [226, 194, 148]); b(x, y + 0.75, 0.55, 0.5, 0.45, [98, 122, 158]); }));
            },
            lab: () => {
                const n = Math.max(1, Math.floor((w - 1.4) / 4)), m = Math.max(1, Math.floor((h - 3) / 3.2)); b(cx, y1 + 0.6, w * 0.6, 0.25, 1.8, WHITE_);
                some(m, j => some(n, i => { const x = x1 + 0.7 + (w - 1.4) * (i + 0.5) / n, y = y1 + 3 + (h - 4) * (j + 0.4) / m; b(x, y, 2.6, 1.2, 0.9, INK); b(x + 0.8, y, 0.5, 0.5, 0.95, [190, 220, 230]); b(x - 0.6, y, 0.3, 0.3, 1.3, [250, 180, 90]); for (const s of [-0.6, 0.6]) b(x + s, y + 1.1, 0.5, 0.5, 0.5, OAK); }));
            },
            comp: () => {
                const n = Math.max(1, Math.floor((w - 1.4) / 2.2)), m = Math.max(1, Math.floor((h - 1.6) / 2.8));
                some(m, j => some(n, i => { const x = x1 + 0.7 + (w - 1.4) * (i + 0.5) / n, y = y1 + 1.6 + (h - 2.4) * (j + 0.3) / m; b(x, y, 1.8, 0.9, 0.75, [206, 212, 218]); b(x, y - 0.2, 1, 0.2, 1.3, [96, 176, 226]); b(x, y + 0.95, 0.6, 0.6, 0.5, INK); }));
            },
            ward: () => {           // beds with a curtain between them
                const n = Math.max(1, Math.floor((w - 1) / 2.6)); for (const s of h > 9 ? [-1, 1] : [-1]) some(n, i => { const x = x1 + 0.5 + (w - 1) * (i + 0.5) / n, y = s < 0 ? y1 + 1.9 : y2 - 1.9; b(x, y, 1.4, 2.5, 0.6, WHITE_); b(x, y + 0.35, 1.4, 1.6, 0.7, [150, 206, 206]); b(x, y - 0.85, 0.9, 0.5, 0.8, [252, 253, 254]); if (i) b(x1 + 0.5 + (w - 1) * i / n, y, 0.12, 2.8, 1.6, [168, 214, 208]); });
                b(x2 - 0.8, cy, 0.8, 1.6, 1, STEEL);
            },
            passage: () => { const V = h > w, n = Math.floor(Math.max(w, h) / 5); some(n, i => { const q = (i + 0.5) * Math.max(w, h) / n; a.glow(V ? cx : x1 + q, V ? y1 + q : cy, 2.4, '230,240,255', 0.35, 0.3); }); },
            flat: () => {           // a student's room: bed, desk, wardrobe, the kitchen corner; as many next to each other as fit
                const V = h > w * 1.4, n = Math.max(1, Math.round((V ? h : w) / 5)); some(n, i => {
                    const p = V ? x1 : x1 + w * i / n, q = V ? y1 + h * i / n : y1, e = V ? x2 : x1 + w * (i + 1) / n, f = V ? y1 + h * (i + 1) / n : y2, c = [[112, 150, 196], [200, 124, 130], [128, 172, 140], [206, 172, 108]][(i + key) % 4];
                    if (i) V ? a.wl(x1, q, x2, q) : a.wl(p, y1, p, y2);
                    b(p + 1.4, q + 2, 1.5, 2.9, 0.5, WHITE_); b(p + 1.4, q + 2.5, 1.5, 1.9, 0.6, c); b(e - 1.5, q + 1, 2, 0.9, 0.8, OAK); b(e - 1.5, q + 2, 0.7, 0.7, 0.5, INK); b(e - 0.9, f - 1.6, 0.9, 2, 1, STEEL); b(p + 1, f - 1.2, 1.2, 1, 1.8, OAK); b((p + e) / 2 + 0.4, (q + f) / 2 + 0.8, 1.3, 1, 0.3, [186, 150, 112]);
                });
            },
            court: () => {          // boards with the lines of a court and two hoops
                paint(cx, cy, w - 0.4, h - 0.4, (u) => ((u + 200) / 0.8 % 1 < 0.08 ? [196, 146, 92] : [218, 170, 114])); const W = w - 3, H = h - 3, L = [250, 250, 246];
                for (const s of [-1, 1]) { line(cx, cy + s * H / 2, W, 0.18, L); line(cx + s * W / 2, cy, 0.18, H, L); pave(cx + s * (W / 2 - W * 0.09), cy, W * 0.18, H * 0.4, [196, 92, 72], 0.05); b(cx + s * (W / 2 + 0.2), cy, 0.3, 1.8, 2.4, WHITE_); }
                line(cx, cy, 0.18, H, L); disc(cx, cy, H * 0.14, H * 0.14, L, 0.05); disc(cx, cy, H * 0.14 - 0.2, H * 0.14 - 0.2, [218, 170, 114], 0.06);
            },
            pool: () => {           // eight lanes and the starting blocks
                water(cx, cy, w - 3, h - 3); some(7, i => { const y = y1 + 1.5 + (h - 3) * (i + 1) / 8; line(cx, y, w - 3, 0.16, i % 2 ? [236, 96, 84] : WHITE_); }); some(8, i => b(x1 + 0.8, y1 + 1.5 + (h - 3) * (i + 0.5) / 8, 0.7, 0.7, 0.7, WHITE_));
            },
            seats: () => some(Math.max(2, Math.floor((h - 2) / 1.7)), j => some(Math.max(2, Math.floor((w - 2) / 1.1)), i => b(x1 + 1.4 + i * 1.1, y1 + 1.6 + j * 1.7, 0.7, 0.7, 0.4 + (h > 5 ? 0.12 : 0) * j, [[84, 130, 190], [92, 140, 200]][(i + j) % 2]))),
            stage: () => { b(cx, y1 + h * 0.36, w - 1.4, h * 0.56, 0.7, [186, 134, 88]); for (const s of [-1, 1]) b(cx + s * (w / 2 - 1.2), y1 + 1.4, 1.6, 1.2, 2.2, [150, 44, 52]); b(cx, y1 + h * 0.4, 1.1, 0.8, 1.6, [120, 80, 54]); a.glow(cx, y1 + h * 0.4, 5, '255,236,190', 0.6, 1.6); },
            lockers: () => { for (const y of [y1 + 0.8, y2 - 0.8]) some(Math.max(3, Math.floor((w - 1) / 0.9)), i => b(x1 + 0.9 + i * 0.9, y, 0.8, 0.9, 1.7, i % 2 ? [150, 176, 196] : [164, 188, 206])); b(cx, cy, w * 0.6, 0.8, 0.45, OAK); },
            karaoke: () => { const c = [[96, 52, 130], [130, 48, 92], [48, 70, 136]][key % 3]; b(cx, y1 + 0.7, w * 0.5, 0.3, 1.7, [120, 200, 250]); a.glow(cx, y1 + 1.6, 6, ['190,110,255', '255,100,190', '110,170,255'][key % 3], 0.6, 1); b(cx, y2 - 1.1, w - 2, 1.2, 0.7, c); for (const s of [-1, 1]) b(cx + s * (w / 2 - 1.1), cy + 0.6, 1.2, h * 0.4, 0.7, c); b(cx, cy + 0.4, w * 0.36, 1.4, 0.45, INK); },
            onsen: () => { water(cx, cy - h * 0.08, w * 0.72, h * 0.56); some(16, i => { const [p, q] = pol(i * 22.5, 1); b(cx + p * w * 0.39, cy - h * 0.08 + q * h * 0.32, 1.1, 0.9, 0.5 + 0.3 * h2(i, key, 3), [130, 128, 126]); }); some(4, i => a.glow(cx + (i - 1.5) * w * 0.15, cy - h * 0.08, 3.4, '244,250,255', 0.4, 1.4)); some(4, i => b(x1 + 1.4 + i * 1.5, y2 - 0.9, 0.6, 0.6, 0.35, [186, 146, 98])); },
            reading: () => {        // the bowl of the library: desks in the round under rings of shelves
                const R = Math.min(w, h) / 2 - 0.8; for (const [r, z] of [[1, 1.9], [0.82, 1.4], [0.64, 0.9]]) some(Math.round(34 * r), i => { const [p, q] = pol(i * 360 / Math.round(34 * r), R * r); if (q > R * r * 0.9) return; b(cx + p * Math.max(1, w / h * 0.86), cy + q, 1.5, 0.8, z, i % 3 ? [204, 168, 122] : [150, 96, 72], { rot: Math.atan2(q, p) + Math.PI / 2 }); });
                some(8, i => { const [p, q] = pol(i * 45 + 22, R * 0.32); b(cx + p, cy + q, 1.9, 0.9, 0.7, [230, 206, 166], { rot: Math.atan2(q, p) + Math.PI / 2 }); }); a.glow(cx, cy, R * 0.6, '255,240,206', 0.5, 0.6);
            },
            stacks: () => some(Math.max(2, Math.floor((w - 1) / 2.6)), i => { const x = x1 + 1.6 + i * (w - 3.2) / Math.max(1, Math.floor((w - 1) / 2.6) - 1); b(x, y1 + h * 0.34, 0.9, h * 0.5, 1.8, [196, 158, 112]); b(x, y2 - 1.4, 1.3, 1, 0.75, [230, 206, 166]); b(x, y2 - 0.5, 0.6, 0.5, 0.45, [96, 128, 170]); }),
            white: () => some(Math.max(3, Math.floor(w / 2.6)), i => some(Math.max(2, Math.floor(h / 2.8)), j => { const x = x1 + 1.6 + i * (w - 3.2) / Math.max(1, Math.floor(w / 2.6) - 1), y = y1 + 1.8 + j * (h - 3.4) / Math.max(1, Math.floor(h / 2.8) - 1); b(x, y, 1.2, 0.8, 0.7, [252, 253, 254]); b(x, y + 0.9, 0.6, 0.6, 0.45, [244, 246, 249]); })),
            platform: () => {       // tracks with a train, and the platform between them
                for (const s of [-1, 1]) { const y = cy + s * h * 0.3; pave(cx, y, w - 0.4, h * 0.24, [112, 108, 106], 0.05); some(Math.floor(w / 1.4), i => line(x1 + 0.8 + i * 1.4, y, 0.4, h * 0.18, [92, 78, 68])); for (const q of [-1, 1]) line(cx, y + q * h * 0.06, w - 0.4, 0.2, [196, 200, 206]); line(cx, cy + s * h * 0.15, w - 0.4, 0.3, [242, 204, 74]); }
                const y = cy - h * 0.3; some(3, i => { const x = x1 + w * (0.2 + i * 0.3); b(x, y, w * 0.28, h * 0.17, 1.9, [226, 230, 234]); b(x, y + h * 0.085, w * 0.26, 0.12, 1.5, [98, 178, 84]); }); some(4, i => b(x1 + w * (i + 0.5) / 4, cy, 1.8, 0.6, 0.5, [90, 130, 180]));
            },
            dance: () => { b(cx, y1 + 0.6, w - 1, 0.2, 1.9, [196, 226, 240]); line(cx, y1 + 1.5, w - 2, 0.2, STEEL); some(3, i => pave(cx + (i - 1) * w * 0.26, cy + 0.8, 1.7, 2.8, [[214, 110, 140], [110, 170, 214], [236, 200, 110]][i], 0.06)); b(x2 - 1, y2 - 1, 1, 0.8, 0.9, INK); },
            fish: () => { some(Math.max(2, Math.floor((w - 1) / 2.6)), i => { const x = x1 + 1.7 + i * 2.6; b(x, y1 + 1.1, 2.1, 1, 1.1, [92, 196, 226]); a.glow(x, y1 + 1.3, 2.6, '110,220,255', 0.5, 1); }); b(cx, cy + 1, 2.6, 1.3, 0.75, OAK); some(2, i => b(cx - 0.8 + i * 1.6, cy + 2.4, 0.7, 0.7, 0.5, INK)); },
            tennis: () => { const n = Math.max(1, Math.round(w / 7)); some(n, i => { const x = x1 + w * (i + 0.5) / n; b(x, cy, 1.7, 3, 0.75, [44, 104, 150]); line(x, cy, 0.1, 3, WHITE_); b(x, cy, 2, 0.12, 1, WHITE_); }); b(x2 - 0.9, y1 + 1.2, 0.9, 1.6, 0.9, STEEL); },
            banquet: () => {        // low tables in rows on tatami, a small stage at the end
                paint(cx, cy, w - 0.4, h - 0.4, (u, v) => { const i = Math.floor((u + 40) / 1.8); return ((u + 40) / 1.8 % 1) < 0.07 || ((v + 40 + (i % 2) * 1.8) / 3.6 % 1) < 0.04 ? [110, 114, 70] : [190, 194, 138]; });
                b(cx, y1 + 1.1, w * 0.6, 1.6, 0.4, [168, 122, 82]); b(cx, y1 + 0.5, w * 0.6, 0.2, 1.8, [226, 190, 96]);
                const n = Math.max(2, Math.floor((w - 2) / 3)); some(n, i => { const x = x1 + 1 + (w - 2) * (i + 0.5) / n; b(x, cy + 1.4, 0.9, h * 0.5, 0.35, [134, 66, 52]); some(4, j => { for (const s of [-1, 1]) b(x + s * 0.9, cy + 1.4 + (j - 1.5) * h * 0.12, 0.6, 0.6, 0.15, [96, 60, 112]); }); });
            },
            drugs: () => { some(Math.max(2, Math.floor((h - 3) / 1.9)), j => { b(cx, y1 + 1.2 + j * 1.9, w - 2.4, 0.7, 1.7, WHITE_); some(Math.floor((w - 3) / 0.6), i => b(x1 + 1.6 + i * 0.6, y1 + 1.4 + j * 1.9, 0.4, 0.3, 1.5, [[104, 170, 210], [226, 110, 96], [110, 184, 130], [240, 206, 110]][Math.floor(h2(i, j, key) * 4)])); }); b(cx, y2 - 1.1, w * 0.6, 0.9, 1, OAK); },
            club: () => { b(cx, cy + 0.3, w * 0.42, h * 0.26, 0.75, OAK); for (const s of [-1, 1]) some(3, i => b(cx + (i - 1) * w * 0.14, cy + 0.3 + s * (h * 0.13 + 0.8), 0.7, 0.7, 0.5, [[206, 108, 84], [92, 146, 190], [226, 178, 92]][(i + key) % 3])); b(x1 + 0.9, y1 + h * 0.4, 0.9, h * 0.5, 1.7, [186, 160, 126]); b(cx, y1 + 0.6, w * 0.4, 0.2, 1.6, WHITE_); plants([x2 - 1.2, y1 + 1.3]); }
        })[t]();
        return true;
    }
