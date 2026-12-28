
    // ── the houses of Re:Zero ──
    /**
     * The rooms are the book's; where it leaves a side or a floor open, and what stands in the gardens, is ours. book: the name of the house; floors, out,
     * dress and over as houseRelief takes them; a floor may have a view and names of its own; outside: the house from the garden.
     */
    const HOUSES_REZERO = () => {
        // the New Roswaal Manor: a wide U open to the south, five towers, the tallest in the middle with the study at its top
        const ROOF = [52, 54, 64];
        const garden = (x, y, o, N, dim = 1) => {
            const g = N.n(x * 0.5, y * 0.5), t = N.fbm(x * 0.03, y * 0.03, 2);
            const P = Math.min(
                y > 9 ? Math.abs(x) - 3.4 : 9, Math.abs(y - 40) - 1.8 + (Math.abs(x) > 74 ? 9 : 0), Math.abs(Math.hypot(x, y - 40) - 15) - 1.6,
                Math.abs(Math.hypot((x - 44) / 1.2, y - 44) - 11) - 1, Math.abs(Math.hypot((x + 44) / 1.2, y - 44) - 11) - 1,
                Math.abs(Math.abs(x) - 55) - 1.4 + (y > 40 || y < -34 ? 9 : 0), Math.abs(y + 34) - 1.4 + (Math.abs(x) > 56 ? 9 : 0)
            );
            let c = [92 + t * 24, 142 + t * 22, 74 + t * 14];
            if (P < 0 && y > -36) c = [214, 200, 172];
            else {
                const f = Math.hypot((Math.abs(x) - 44) / 1.2, y - 44);
                if (f < 9 && (Math.floor(f * 1.1) % 2)) {
                    c = [[236, 122, 140], [246, 210, 110], [178, 130, 214], [250, 246, 240]][(Math.floor(f * 1.1) + (x > 0 ? 1 : 0)) % 4];
                }
                const r = Math.hypot(x, y - 40);
                if (r > 9 && r < 13 && (Math.atan2(y - 40, x) * 4 / Math.PI % 1 + 1) % 1 > 0.2) c = [220, 92, 104];
            }
            o.r = (c[0] + g * 12) * dim;
            o.g = (c[1] + g * 12) * dim;
            o.b = (c[2] + g * 9) * dim;
        };
        const MF = [
            {
                name: 'Basement', short: 'Basement', floor: -1, wall: [176, 168, 160], side: [116, 108, 104],
                blocks: [[-28, -15, 28, 9], [-45, -21, -28, 23], [28, -21, 45, 23]],
                rooms: [
                    ['', -45, -21, -31, 0, 'store'], ['', -45, 0, -31, 23, 'store'], ['', -28, -15, -5, -4, 'store'], ['', -28, -1, -8, 9, 'store'],
                    ['', -8, -1, 8, 9, 'store'], ['The Dungeon', 5, -15, 28, -4, 'cell'], ['', 8, -1, 28, 9, 'store'], ['', -5, -15, 5, -4, 'stairdown'],
                    ['', -31, -4, 31, -1, 'cor'], ['', -31, -21, -28, 23, 'cor'], ['', 28, -21, 31, 23, 'cor'],
                    ['The East Wing Basement', 31, -21, 45, 23, 'work']
                ],
                doors: [[0, -4], [-16, -4], [16, -4], [-18, -1], [0, -1], [18, -1], [-31, -10, 1], [-31, 11, 1], [31, 1, 1]]
            },
            {
                name: 'Ground floor', short: 'Ground', floor: 0, blocks: [[-28, -16, 28, 10], [-46, -22, -28, 24], [28, -22, 46, 24]],
                rooms: [
                    ["The Maids' Rooms", -46, -22, -31, 5, 'beds'], ['The Baths', -46, 5, -31, 24, 'baths'], ['The Kitchen', -28, -16, -5, -4, 'kitchen'],
                    ['', 5, -16, 28, -4, 'blank'], ['', -5, -16, 5, -4, 'stair'], ['The Dining Room', -28, -1, -9, 10, 'dining'],
                    ['The Entrance Hall', -9, -1, 9, 10, 'hall'], ['The Reception Parlor', 9, -1, 28, 10, 'parlor'], ['', -31, -4, 31, -1, 'cor'],
                    ['', -31, -22, -28, 24, 'cor'], ['', 28, -22, 31, 24, 'cor'], ['The East Wing Archive', 31, -22, 46, 24, 'archive']
                ],
                doors: [
                    [0, -4], [0, -1], [0, 10], [-16, -4], [16, -4], [-18, -1], [18, -1], [-9, 4, 1], [9, 4, 1], [-31, -19, 1], [-31, -14, 1],
                    [-31, -8, 1], [-31, -3, 1], [-31, 2, 1], [-31, 14, 1], [31, 1, 1]
                ],
                glass: [
                    [-26, 10, -10, 10], [10, 10, 26, 10], [-46, -20, -46, 22], [46, -20, 46, 22], [-26, -16, -8, -16], [8, -16, 26, -16],
                    [-44, 24, -33, 24], [33, 24, 44, 24]
                ]
            },
            {
                name: 'First floor', short: 'First', floor: 1, blocks: [[-28, -16, 28, 10], [-46, -22, -28, 24], [28, -22, 46, 24]],
                rooms: [
                    ['The Guest Rooms', -46, -22, -31, 5, 'guest'], ["Rem's Sickroom", -46, 5, -31, 14, 'sick'], ['', -46, 14, -31, 24, 'guest'],
                    ['', -28, -16, -5, -4, 'guest'], ['', 5, -16, 28, -4, 'guest'], ['', -5, -16, 5, -4, 'stair'],
                    ["{{user}} & Beatrice's Room", -28, -1, -8, 10, 'bed'], ["Emilia's Room", -8, -1, 12, 10, 'bed'], ['', 12, -1, 28, 10, 'blank'],
                    ['', -31, -4, 31, -1, 'cor'], ['', -31, -22, -28, 24, 'cor'], ['', 28, -22, 31, 24, 'cor'], ['', 31, -22, 46, 1, 'archive'],
                    ['', 31, 1, 46, 24, 'store']
                ],
                doors: [
                    [0, -4], [-16, -4], [16, -4], [-18, -1], [2, -1], [20, -1], [-31, -19, 1], [-31, -14, 1], [-31, -8, 1], [-31, -3, 1], [-31, 2, 1],
                    [-31, 9, 1], [-31, 18, 1], [31, -10, 1], [31, 12, 1]
                ],
                glass: [
                    [-26, 10, -10, 10], [-6, 10, 10, 10], [14, 10, 26, 10], [-46, -20, -46, 22], [46, -20, 46, 22], [-26, -16, -8, -16],
                    [8, -16, 26, -16], [-44, 24, -33, 24], [33, 24, 44, 24]
                ]
            },
            {
                name: 'Tower', short: 'Tower', floor: null, view: { x: 0, y: -23.5, w: 40, h: 20 }, phone: { x: 0, y: -21, w: 26, h: 26 },
                names: [["Roswaal's Study", 0, 2.6, 24, 8]], over: 36, storey: 3.7, blocks: [], rooms: []
            }
        ];
        // Roswaal's Mansion, where the story begins, is the same house with rooms of its own: [the name of a room there, its kind]; without a name it is one of many
        const OLD = {
            'The Dungeon': ['', 'store'], 'The East Wing Basement': ['', 'store'], "The Maids' Rooms": ["The Maids' Quarters"], 'The Dining Room': ['The Kitchen & Dining Hall'], 'The Kitchen': [''],
            'The East Wing Archive': ['Forbidden Library', 'library'], 'The Guest Rooms': ['The Guest Room'], "Rem's Sickroom": ['', 'guest'], "{{user}} & Beatrice's Room": ['', 'guest']
        };
        const OF = MF.map(q => ({ ...q, rooms: q.rooms.map(([name, x1, y1, x2, y2, kind]) => { const [n = name, k = kind] = OLD[name] || []; return [n, x1, y1, x2, y2, k]; }) }));
        const outside = (a, dim = 1) => {
            const { box, glow } = a, W = [240, 238, 232];
            const q = (c) => c.map(v => v * dim);
            for (const [x, y, w, h] of [[0, -3, 58, 26], [-37, 1, 18, 46], [37, 1, 18, 46]]) box(x, y, w, h, 10.6, q(ROOF), q(W), { kind: 'hip', rise: 5.4, k: 3, bare: 1 });
            box(0, 9, 13, 5, 11.4, q(ROOF), q(W), { kind: 'gable', axis: 'y', rise: 4.4, k: 3, bare: 1 });
            for (const x of [-20, 20, -37, 37]) box(x, -8, 1.8, 1.8, 18, q([150, 110, 96]), q([128, 92, 82]), { k: 1, bare: 1 });
            for (const [x, y] of [[-46, -22], [46, -22], [-46, 24], [46, 24]]) {
                box(x, y, 9.4, 9.4, 18, q(ROOF), q(W), { kind: 'cone', rise: 11, k: 3, bare: 1 });
            }
            if (dim === 1) {
                box(0, 11.7, 3.4, 0.6, 3.8, [92, 60, 44], [104, 68, 48], { k: 1, bare: 1 });
                for (const s of [-1, 1]) box(s * 2.8, 12.2, 0.8, 0.8, 4.4, [214, 206, 192], [206, 198, 184], { k: 1, bare: 1 });
                box(0, -4, 14, 14, 30, ROOF, W, { kind: 'cone', rise: 15, k: 3, bare: 1 });
                glow(0, 4, 8, '255,214,130', 0.6, 26);
            }
            glow(0, 12, 7, '255,214,130', 0.6, 2);
        };
        const yardOf = (a, dim = 1) => {
            const { box, tree, disc, road } = a;
            const q = (c) => c.map(v => v * dim);
            const g = [66, 110, 60].map(v => v * dim);
            disc(0, 40, 6, 6, q([214, 206, 190]));
            disc(0, 40, 4.8, 4.8, q([96, 186, 212]), 0.4);
            box(0, 40, 1.2, 1.2, 3.4, q([230, 226, 216]), q([190, 186, 178]), { k: 1, bare: 1 });
            const h = [[-72, -46, 72, -46], [-72, -46, -72, 64], [72, -46, 72, 64], [-72, 64, -6, 64], [6, 64, 72, 64]];
            for (const [x1, y1, x2, y2] of h) road([[x1, y1], [x2, y2]], 1.6, g, { z: 2.4, side: g.map(v => v * 0.7) });
            for (const s of [-1, 1]) {
                box(s * 5.4, 64, 2, 2, 5, q([220, 214, 200]), q([180, 172, 158]), { k: 1, bare: 1, kind: 'cone', rise: 1.6 });
                for (let i = 0; i < 5; i++) tree(s * 6.6, 16 + i * 10 + (i > 1 ? 4 : 0), 2.1, q([74, 128, 66]), true);
                for (const [x, y] of [[62, 20], [62, 4], [62, -14], [60, -34], [44, -38], [26, -36], [8, -38], [24, 24], [27, 56], [62, 56], [16, 58], [63, 40]]) {
                    leafy(a, s * (x + h2(x, y, s + 3) * 3), y + h2(y, x, s + 3) * 3, 3.6 + h2(x, y, 7) * 1.4, q(MAP_LEAVES[Math.abs(x + y) % 4]));
                }
                for (const [x, y] of [[33, 33], [55, 33], [20, 46]]) box(s * x, y, 2.6, 0.8, 0.7, q([150, 106, 72]), q([112, 78, 54]), { k: 1, bare: 1 });
            }
            for (let i = 0; i < 260; i++) {
                const x = -150 + h2(i, 1, 5) * 300, y = -74 + h2(i, 2, 5) * 170;
                if (Math.abs(x) > 77 || y < -52) {
                    if (Math.abs(x) > 8 || y < 0) {
                        h2(i, 4, 5) < 0.4
                            ? tree(x, y, 4 + h2(i, 3, 5) * 1.8, q(MAP_LEAVES[i % 4]), true)
                            : leafy(a, x, y, 4 + h2(i, 3, 5) * 1.8, q(MAP_LEAVES[i % 4]));
                    }
                }
            }
        };
        const ground = (x, y, o, N, fl) => {
            if (fl === 0) {
                const g = N.n(x * 1.1, y * 1.1), t = N.fbm(x * 0.04, y * 0.04, 2);
                o.r = 82 + t * 26 + g * 10;
                o.g = 68 + t * 22 + g * 8;
                o.b = 58 + t * 18 + g * 7;
                return;
            }
            garden(x, y, o, N, fl === 1 ? 0.96 : fl === 2 ? 0.62 : 0.5);
        };
        const dress = (a, fl) => {
            if (fl === 1 || fl === 2) {
                const d = fl === 1 ? 0.96 : 0.62;
                const q = (c) => c.map(v => v * d);
                for (const s of [-1, 1]) {
                    for (let i = 0; i < 3; i++) a.tree(s * 6.6, 16 + i * 9, 2.1, q([74, 128, 66]), true);
                    leafy(a, s * 20, 20, 3.6, q(MAP_LEAVES[1]));
                }
                a.disc(0, 40, 6, 6, q([214, 206, 190]));
            }
            if (fl === 3) {
                yardOf(a, 0.5);
                outside(a, 0.62);
            }
        };
        const over = (a, fl) => {
            if (fl === 0) return;
            if (fl < 3) {
                for (const [x, y] of [[-46, -22], [46, -22], [-46, 24], [46, 24]]) {
                    a.box(x, y, 8, 8, 2.4, [226, 218, 204], [190, 178, 160], { kind: 'cone', rise: 0.05, k: 1, bare: 1 });
                    a.disc(x, y, 2.9, 2.9, [150, 124, 100], 2.46);
                }
                if (fl === 1) a.pave(0, 12, 6, 3.4, [206, 196, 178], null);
                return;
            }
            // the study at the top of the middle tower
            const R = 7.6, b = 24, k = 0.507;
            a.box(0, -2, R * 2 + 1.1, R * 2 + 1.1, b + 1.7, [236, 230, 218], [216, 208, 196], { kind: 'cone', rise: 0.05, k: 3, bare: 1 });
            a.cells(0, -2, R * 2, R * 2, (q, u, v) => {
                if (Math.hypot(u, v) > R - 0.1) return;
                const j = Math.floor((v + 60) / 0.6);
                const c = [146, 98, 66].map(z => z * ((v + 60) / 0.6 % 1 < 0.1 ? 0.82 : 0.95 + 0.08 * h2(j, 1, 3)));
                a.lay(q, b, c);
            });
            const B = (x, y, w, h, z, c, ex = {}) => a.box(x * k, y * k - 2, w * k, h * k, z * 0.62, c, c.map(v => v * 0.72), { k: 1, bare: 1, ...ex, base: b });
            const RB = 15;
            a.cells(0, -2, 8.6, 6.6, (q, u, v) => {
                const e = Math.hypot(u / 4.3, v / 3.3);
                if (e < 1) a.lay(q, b + 0.05, e > 0.88 || (e > 0.6 && e < 0.66) ? GOLD : [96, 58, 118]);
            });
            for (let i = 0; i < 26; i++) {
                const g = Math.PI * (1.08 + 0.84 * i / 25), x = Math.cos(g) * (RB - 1.4), y = Math.sin(g) * (RB - 1.4);
                B(x, y, 1.6, 1.5, 3, DARK);
                B(x, y, 1, 1, 3.3, [[150, 52, 48], [70, 96, 142], [92, 124, 84], [196, 158, 92], [112, 78, 130]][Math.floor(h2(i, 5, 5) * 5)]);
            }
            B(0, -2.4, 8, 3.2, 1.7, DARK);
            B(0, -2.4, 7.2, 2.4, 1.8, [128, 82, 56]);
            B(-2, -2.4, 1.6, 1.2, 2, WHITE);
            B(2.6, -2.8, 0.6, 0.6, 2.8, GOLD);
            B(0, -5.6, 2.2, 2, 2.6, [104, 60, 130]);
            for (const s of [-1, 1]) {
                B(s * 3.2, 1.8, 1.8, 1.8, 1.3, [104, 60, 130]);
                B(s * 10, 4.4, 1.6, 1.6, 2.6, [92, 140, 88], { kind: 'dome' });
            }
            a.glow(1.3, -3.4, 3.4, '255,206,120', 0.7, b + 1.6);
            for (let i = 0; i < 6; i++) {
                const g = Math.PI * (0.14 + 0.72 * i / 5), x = Math.cos(g) * (RB + 0.45), y = Math.sin(g) * (RB + 0.45);
                B(x, y, 3, 0.6, 2.9, [150, 206, 230], { rot: g + Math.PI / 2 });
            }
            B(10.4, -3, 3, 3, 0.3, [70, 60, 60]);
        };
        const manor = (book, floors, yard) => ({
            book, first: 1, view: { x: 0, y: 1, w: 104, h: 52 }, phone: { x: -14, y: 0, w: 62, h: 62 }, floors,
            out: ground, dress, over,
            outside: {
                view: { x: 0, y: 6, w: 172, h: 127 }, phone: { x: 0, y: 8, w: 104, h: 104 },
                names: [
                    ["Roswaal's Study", 0, 2, 27, 0], ['The West Wing', -37, 14, 10, 0, 'wild', 14], ['The East Wing', 37, 14, 10, 0, 'wild', 14],
                    ['The Entrance Hall', 0, 13, 0, 8], [yard, 44, 46, 0, 22], ['The Baths', -37, 27, 0, 8]
                ],
                relief: (cam) => ({
                    cam, up: 0.95, over: 52, seed: 31, storey: 3.7, shade: 0.34, grain: 0.7, ground: (x, y, o, N) => garden(x, y, o, N),
                    build: (a) => {
                        yardOf(a);
                        outside(a);
                    }
                })
            }
        });
        return [manor(/^(the )?new roswaal manor$/i, MF, 'The Garden'), manor(/^(the )?(old )?roswaal['\u2019]?s? (mansion|manor)$/i, OF, 'The Gardens')];
    };
