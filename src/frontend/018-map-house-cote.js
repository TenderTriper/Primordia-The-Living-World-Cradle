
    // ── the main school building of Classroom of the Elite, floor by floor, in metres ──
    // Which room lies where follows the location book; sizes, furniture and the rooms without a name are ours.
    /** { ROOMS (by floor, 0 = the basement, 6 = the roof), plan(floor, cam) for relief(), words(floor): the names on it, SAY: a line about each, put: furnishes a room }. */
    const SCHOOL_COTE = () => {
        const four = (n, dy = 0) => n.map((t, i) => [t, 164, [0, 24, 48, 78][i], 186, [24, 48, 72, 100][i], 'class']);
        // from the basement to the fourth floor: [name, x1, y1, x2, y2, what stands in it]; the blocks lie at 0-34, 76-110 and 152-186, and are 112 m long from north to south
        const ROOMS = [
            [
                ['The Occult Club Room', 76, 18, 98, 38, 'occult'], ['', 76, 38, 98, 50, 'blank'], ['The Photography Darkroom', 76, 50, 98, 66, 'dark'],
                ['Plant Room', 76, 66, 98, 98, 'plant'], ['', 76, 0, 98, 18, 'blank'], ['', 76, 98, 98, 112, 'stairs']
            ],
            [
                ['The Cafeteria', 152, 26, 186, 98, 'cafe'], ['Kitchen', 152, 0, 186, 26, 'cook'], ['The School Servery', 139, 98, 168, 112, 'servery'],
                ['', 170, 98, 186, 112, 'stairs'], ['Entrance & Locker Banks', 47, 109.5, 139, 124.5, 'lockers'],
                ['Reception', 76, 92, 110, 109.5, 'recep'], ['The Security Office', 76, 70, 93, 92, 'watch'],
                ['Administrative Offices', 93, 44, 110, 92, 'office'], ['', 76, 44, 93, 70, 'blank'], ['', 76, 14, 110, 44, 'blank'],
                ['The Infirmary', 0, 72, 22, 97, 'infirm'], ['', 0, 0, 22, 36, 'blank'], ['', 0, 36, 22, 72, 'blank'], ['', 0, 98, 14, 104, 'blank']
            ],
            [
                ['The Staff Room', 0, 6, 22, 66, 'office'], ['The Guidance Room', 0, 66, 22, 84, 'guide'], ['Tea Kitchen', 0, 84, 22, 96, 'cook'],
                ['', 0, 98, 14, 112, 'stairs'], ["The Chairman's Office", 47, 109.5, 70, 124.5, 'boss'],
                ['The Guest Reception Room', 70, 109.5, 94, 124.5, 'guest'], ['Meeting Rooms', 94, 109.5, 139, 124.5, 'meet'],
                ['Year Offices', 76, 14, 98, 50, 'office'], ['Printing & Materials', 76, 50, 98, 76, 'store'], ['', 76, 76, 98, 104, 'blank'],
                ['Above the Cafeteria', 156, 28, 186, 98, 'void'], ['', 152, 0, 186, 26, 'blank'], ['', 170, 98, 186, 112, 'stairs']
            ],
            [
                ...four(['The Delta Classroom', 'The Bravo Classroom', 'The Charlie Classroom', 'The Alpha Classroom']),
                ['', 164, 72, 186, 78, 'stairs2'], ['', 164, 100, 186, 112, 'stairs'], ['', 0, 98, 14, 112, 'stairs'], ['', 76, 14, 98, 44, 'blank'],
                ['', 76, 44, 98, 74, 'blank'], ['', 76, 74, 98, 104, 'blank'], ['', 0, 6, 22, 36, 'blank'], ['', 0, 36, 22, 66, 'blank'],
                ['', 0, 66, 22, 96, 'blank']
            ],
            [
                ...four(['Second-Year Classroom', 'Second-Year Classroom', 'Second-Year Classroom', 'Second-Year Classroom']),
                ['', 164, 72, 186, 78, 'stairs2'], ['', 164, 100, 186, 112, 'stairs'], ['', 0, 98, 14, 112, 'stairs'],
                ['The Student Council Room', 0, 46, 28, 82, 'council'], ['Anteroom', 0, 28, 28, 46, 'wait'], ['', 0, 4, 22, 28, 'blank'],
                ['', 0, 82, 22, 96, 'blank'], ['', 76, 14, 98, 44, 'blank'], ['', 76, 44, 98, 74, 'blank'], ['', 76, 74, 98, 104, 'blank']
            ],
            [
                ...four(['Third-Year Classroom', 'Third-Year Classroom', 'Third-Year Classroom', 'Third-Year Classroom']),
                ['', 164, 72, 186, 78, 'stairs2'], ['', 164, 100, 186, 112, 'stairs'], ['', 0, 98, 14, 112, 'stairs'],
                ['The Art Room', 0, 0, 34, 20, 'art'], ['Science Laboratory', 0, 22, 22, 45, 'lab'], ['Prep Room', 0, 45, 22, 53, 'prep'],
                ['Science Laboratory', 0, 53, 22, 76, 'lab'], ['Computer Room', 0, 76, 22, 97, 'comp'], ['AV Room', 14, 98, 34, 112, 'av'],
                ['The Music Room', 76, 12, 110, 36, 'music'], ['The Tea Ceremony Room', 76, 38, 98, 58, 'tea'],
                ['The Calligraphy Room', 76, 58, 98, 78, 'ink'], ['The Home Economics Kitchen', 76, 78, 98, 106, 'cook']
            ],
            [['', 170, 98, 186, 112, 'stairs']]
        ];
        const WALL = [232, 236, 240], WS = [186, 196, 206], WOOD = [184, 146, 104], WD = [150, 114, 78];
        const FL = {
            blank: [112, 120, 130], class: [206, 178, 140], office: [150, 160, 172], store: [128, 136, 146], free: [146, 148, 150], cafe: [214, 194, 164],
            cook: [208, 214, 216], servery: [206, 178, 140], lockers: [200, 204, 208], recep: [186, 196, 206], watch: [96, 106, 122],
            infirm: [216, 228, 230], occult: [70, 52, 88], dark: [84, 40, 46], plant: [120, 126, 132], stairs: [176, 182, 188], stairs2: [168, 174, 180],
            guide: [178, 164, 148], boss: [142, 92, 84], guest: [150, 120, 110], meet: [168, 176, 186], council: [112, 84, 104], wait: [150, 140, 150],
            art: [214, 206, 190], lab: [190, 206, 210], prep: [170, 184, 190], comp: [142, 156, 176], av: [66, 72, 92], music: [190, 150, 110],
            tea: [176, 186, 128], ink: [178, 186, 134], void: [58, 74, 92]
        };
        const put = (a, t, x1, y1, x2, y2) => {
            const { box, pave, paint } = a, w = x2 - x1, h = y2 - y1, cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
            const b = (x, y, ww, hh, z, c, s = c, ex = {}) => box(x, y, ww, hh, z, c, s.map ? s.map(v => v * 0.8) : s, { k: 1, bare: 1, ...ex });
            const WH = [240, 243, 246], DK = [60, 68, 82], chair = [96, 128, 170];
            const grid = (nx, ny, px, py, qx, qy, fn) => {
                for (let i = 0; i < nx; i++) {
                    for (let j = 0; j < ny; j++) {
                        fn(nx > 1 ? px + (qx - px) * i / (nx - 1) : (px + qx) / 2, ny > 1 ? py + (qy - py) * j / (ny - 1) : (py + qy) / 2, i, j);
                    }
                }
            };
            if (t === 'class' || t === 'free') {
                const n = t === 'free' ? [Math.max(2, Math.round(w / 2.6)), Math.max(2, Math.round(h / 3.4))] : [8, 5];
                b(cx, y1 + 0.7, w * 0.55, 0.3, 1.6, WH);
                b(cx - w * 0.28, y1 + 2, 1.3, 0.9, 1.1, WD);
                grid(n[0], n[1], x1 + 3, y1 + 5, x2 - 3, y2 - 2.6, (x, y) => {
                    b(x, y, 1.5, 1.1, 0.75, t === 'free' ? [176, 166, 150] : [226, 196, 148]);
                    b(x, y + 1.25, 1, 0.8, 0.5, t === 'free' ? [130, 134, 140] : chair);
                });
            } else if (t === 'office' || t === 'watch') {
                grid(Math.max(1, Math.floor(w / 6)), Math.max(1, Math.floor(h / 6)), x1 + 3.4, y1 + 3.4, x2 - 3.4, y2 - 3.4, (x, y) => {
                    b(x, y, 3.8, 2.6, 0.75, [214, 204, 186]);
                    b(x - 0.9, y, 0.9, 0.3, 1.2, DK);
                    b(x + 0.9, y, 0.9, 0.3, 1.2, DK);
                    for (const s of [-1, 1]) {
                        for (const q of [-0.9, 0.9]) b(x + q, y + s * 1.9, 0.8, 0.7, 0.5, chair);
                    }
                });
                if (t === 'watch') {
                    b(cx, y1 + 0.8, w - 3, 0.6, 1.9, [96, 190, 236]);
                    a.glow(cx, y1 + 1.4, 8, '110,200,255', 0.5, 1);
                }
            } else if (t === 'blank') return;
            else if (t === 'store') {
                grid(
                    Math.max(2, Math.floor(w / 4)), Math.max(2, Math.floor(h / 7)), x1 + 2.2, y1 + 3.6, x2 - 2.2, y2 - 3.6,
                    (x, y, i, j) => b(x, y, 1.2, 4.6, 1.5, h2(i + x1, j + y1, 3) > 0.5 ? [150, 158, 166] : [168, 152, 130])
                );
            } else if (t === 'cafe') {
                grid(4, 9, x1 + 5, y1 + 8, x2 - 5, y2 - 5, (x, y, i, j) => {
                    b(x, y, 5.6, 1.7, 0.75, [236, 214, 176]);
                    for (let k = -2; k <= 2; k++) {
                        for (const s of [-1, 1]) {
                            b(x + k * 1.1, y + s * 1.5, 0.7, 0.7, 0.45, [[206, 108, 84], [92, 146, 190], [226, 178, 92]][(i + j) % 3]);
                        }
                    }
                });
                b(cx, y1 + 1.6, w - 5, 1.4, 1.1, [196, 204, 210]);
                b(cx, y1 + 0.6, w - 5, 0.4, 1.8, [250, 214, 132]);
            } else if (t === 'cook') {
                const n = Math.max(1, Math.round(h / 9)), m = w > 18 ? 3 : 2;
                grid(m, n, x1 + w / m / 2, y1 + h / n / 2, x2 - w / m / 2, y2 - h / n / 2, (x, y) => {
                    b(x, y, w / m * 0.5, 2, 0.9, [226, 232, 236]);
                    b(x - 0.8, y, 0.8, 0.8, 1, DK);
                    b(x + 0.9, y, 0.8, 0.8, 1, [226, 120, 70]);
                });
                b(cx, y1 + 0.9, w - 2, 0.9, 1.5, [190, 198, 204]);
            } else if (t === 'servery') {
                b(cx, y1 + 2.4, w - 6, 1.3, 1.1, [214, 160, 104]);
                b(cx, y1 + 0.8, w - 6, 0.6, 1.8, [250, 220, 160]);
                grid(6, 2, x1 + 3, y1 + 6.4, x2 - 3, y2 - 2.6, (x, y) => {
                    b(x, y, 1.5, 1.5, 0.75, WH, WH, { kind: 'dome' });
                    b(x - 1.4, y, 0.7, 0.7, 0.5, WD);
                    b(x + 1.4, y, 0.7, 0.7, 0.5, WD);
                });
            } else if (t === 'lockers') {
                for (let i = 0; i < 12; i++) {
                    if (i < 5 || i > 6) {
                        for (const y of [y1 + 6.6, y1 + 10.6]) b(x1 + 6 + i * 7.3, y, 5.2, 0.9, 1.5, [206, 176, 134]);
                    }
                }
                pave(cx, y2 - 3.4, 8, 6, [170, 60, 66]);
            } else if (t === 'recep') {
                b(cx, y2 - 5, 17, 1.3, 1.1, [196, 158, 112]);
                b(cx - 8, y2 - 7.2, 1.2, 4, 1.1, [196, 158, 112]);
                b(cx + 8, y2 - 7.2, 1.2, 4, 1.1, [196, 158, 112]);
                for (const q of [-4, 4]) b(cx + q, y2 - 7.6, 1, 1, 0.6, chair);
                for (const q of [-13, 13]) { b(cx + q, y2 - 4, 1.6, 5, 0.6, [112, 140, 176]); }
            } else if (t === 'infirm') {
                for (let i = 0; i < 4; i++) {
                    const y = y1 + 3.4 + i * 5.4;
                    b(x2 - 3.2, y, 4.4, 2.2, 0.7, WH);
                    b(x2 - 1.4, y, 0.9, 1.7, 0.95, [210, 226, 240]);
                    b(x2 - 3.6, y + 2.7, 5.4, 0.18, 1.7, [168, 214, 208]);
                }
                b(x1 + 3, y1 + 3, 3.4, 1.6, 0.8, WOOD);
                b(x1 + 1, y2 - 6, 1.2, 6, 1.7, WH);
                b(x1 + 3.4, y2 - 3, 2.6, 1.2, 0.5, [112, 160, 180]);
            } else if (t === 'council') {
                b(cx, y1 + 7, 14, 1.8, 0.85, [122, 74, 58]);
                for (const s of [-1, 1]) b(cx + s * 7.4, y1 + 16, 1.8, 19.6, 0.85, [122, 74, 58]);
                for (let i = 0; i < 6; i++) {
                    for (const s of [-1, 1]) b(cx + s * 9.4, y1 + 9 + i * 3, 1.2, 1.3, 1.1, [92, 66, 132]);
                }
                b(cx, y1 + 4.6, 1.8, 1.4, 1.5, [226, 184, 92]);
                for (const q of [-4.4, 4.4]) b(cx + q, y1 + 4.8, 1.3, 1.2, 1.1, [92, 66, 132]);
                b(cx, y2 - 1.2, 9, 0.4, 1.8, [120, 190, 230]);
                b(cx, y1 + 20, 1.1, 1.1, 0.6, [170, 170, 176]);
            } else if (t === 'boss') {
                b(cx, y1 + 4.4, 5, 2, 0.8, [104, 66, 46]);
                b(cx, y1 + 2.6, 1.4, 1.2, 1.2, DK);
                b(cx - 3.6, y2 - 4.4, 1.6, 5, 0.7, [176, 130, 84]);
                b(cx + 3.6, y2 - 4.4, 1.6, 5, 0.7, [176, 130, 84]);
                b(cx, y2 - 4.4, 2.6, 3.4, 0.45, [206, 226, 232]);
                b(x1 + 1, cy, 1, h - 4, 1.8, [120, 84, 60]);
            } else if (t === 'guest' || t === 'wait' || t === 'guide') {
                b(cx - 3.4, cy, 1.7, 5, 0.7, [92, 70, 62]);
                b(cx + 3.4, cy, 1.7, 5, 0.7, [92, 70, 62]);
                b(cx, cy, 2.4, 3.6, 0.45, [200, 226, 234]);
                b(x2 - 1.4, y1 + 2, 1.4, 1.4, 1.5, [92, 150, 84], [92, 150, 84], { kind: 'dome' });
            } else if (t === 'meet') {
                const n = Math.max(1, Math.round(Math.max(w, h) / 15));
                for (let i = 0; i < n; i++) {
                    const x = w > h ? x1 + w * (i + 0.5) / n : cx, y = w > h ? cy : y1 + h * (i + 0.5) / n;
                    b(x, y, 6, 3, 0.75, WOOD);
                    for (let k = -1; k <= 1; k++) {
                        for (const s of [-1, 1]) b(x + k * 1.9, y + s * 2.2, 1, 0.8, 0.55, DK);
                    }
                    if (i) w > h ? b(x1 + w * i / n, cy, 0.3, h, 1.4, WALL) : b(cx, y1 + h * i / n, w, 0.3, 1.4, WALL);
                }
            } else if (t === 'lab') {
                grid(2, 5, x1 + 3.6, y1 + 5, x2 - 3.6, y2 - 3, (x, y) => {
                    b(x, y, 4, 1.7, 0.9, [44, 50, 60]);
                    b(x + 1.2, y, 0.7, 0.7, 0.95, [190, 220, 230]);
                    b(x - 1, y, 0.35, 0.35, 1.4, [250, 180, 90]);
                    for (const s of [-1, 1]) b(x + s, y + 1.4, 0.6, 0.6, 0.6, [190, 160, 120]);
                });
                b(cx, y1 + 0.8, w * 0.6, 0.3, 1.7, WH);
            } else if (t === 'prep') {
                b(cx, y1 + 1, w - 2, 1, 1.8, [180, 214, 224]);
                b(cx, y2 - 1, w - 2, 1, 1.8, [214, 160, 90]);
            } else if (t === 'comp') {
                grid(3, 5, x1 + 3, y1 + 4.5, x2 - 3, y2 - 2.4, (x, y) => {
                    b(x, y, 4, 1.2, 0.75, [206, 212, 218]);
                    for (const q of [-1, 1]) {
                        b(x + q, y - 0.2, 1.1, 0.25, 1.3, [96, 176, 226]);
                        b(x + q, y + 1.1, 0.7, 0.7, 0.55, DK);
                    }
                });
                b(x1 + 1.2, y1 + 1.4, 1.2, 1.4, 1.8, [40, 46, 58]);
            } else if (t === 'av') {
                b(cx, y1 + 0.9, w * 0.7, 0.3, 1.9, [170, 210, 240]);
                a.glow(cx, y1 + 2.5, 8, '140,190,255', 0.45, 1);
                grid(6, 5, x1 + 2.4, y1 + 6, x2 - 2.4, y2 - 2, (x, y) => b(x, y, 1.2, 1, 0.8, [104, 74, 130]));
            } else if (t === 'music') {
                b(x1 + 7, y1 + 6, 3.4, 5, 1, [26, 28, 34]);
                b(x1 + 5, y1 + 8.6, 0.5, 3.4, 1.05, WH);
                b(x1 + 3.6, y1 + 8.6, 1, 1.8, 0.6, DK);
                for (let r = 0; r < 3; r++) {
                    for (let k = 0; k < 6 + r * 2; k++) {
                        const t2 = Math.PI * (0.12 + 0.76 * k / (5 + r * 2)), rr = 5 + r * 3;
                        b(x2 - 12 + Math.cos(t2) * rr * 1.1, y1 + 5 + Math.sin(t2) * rr, 0.8, 0.8, 0.6, [196, 72, 68]);
                    }
                }
                b(x2 - 12, y1 + 3.6, 1.4, 1, 1, WD);
                b(x1 + 1.2, y2 - 6, 1.4, 8, 1.6, [150, 106, 70]);
            } else if (t === 'art') {
                grid(3, 1, x1 + 7, cy + 1, x2 - 7, cy + 1, (x, y) => {
                    b(x, y, 6, 2.8, 0.85, [226, 206, 170]);
                    for (const q of [-2, 0, 2]) {
                        for (const s of [-1, 1]) b(x + q, y + s * 2.2, 0.8, 0.8, 0.5, WD);
                    }
                });
                for (let k = 0; k < 9; k++) {
                    b(x1 + 3 + k * 3.4, y1 + 2.4, 1.6, 0.4, 1.7, [[232, 112, 92], [94, 160, 210], [246, 206, 104], [120, 180, 120], WH][k % 5]);
                }
                b(cx, y2 - 1.2, w - 8, 1.2, 0.9, [196, 212, 220]);
            } else if (t === 'tea' || t === 'ink') {
                paint(cx, cy, w - 0.5, h - 0.5, (u, v) => {
                    const i = Math.floor((u + 40) / 1.8), j = Math.floor((v + 40 + (i % 2) * 1.8) / 3.6);
                    const e = ((u + 40) / 1.8 % 1) < 0.07 || ((v + 40 + (i % 2) * 1.8) / 3.6 % 1) < 0.04;
                    return e ? [92, 100, 58] : [182 + (i + j) % 2 * 10, 190 + (i + j) % 2 * 8, 134];
                });
                if (t === 'tea') {
                    b(cx, cy, 2.6, 1.8, 0.4, [120, 72, 52]);
                    b(cx - 4, cy + 4, 1.6, 1.6, 0.15, [60, 44, 40]);
                    b(cx, y1 + 1.2, 5, 1.4, 0.4, [150, 108, 76]);
                    b(cx - 1.4, y1 + 0.8, 0.9, 0.2, 1.8, WH);
                    for (const q of [-3, 0, 3]) b(cx + q, cy + 2.6, 1.2, 1.2, 0.2, [150, 60, 74]);
                } else {
                    grid(3, 4, x1 + 3, y1 + 5, x2 - 3, y2 - 3.4, (x, y) => {
                        b(x, y, 2.6, 1.3, 0.4, [120, 82, 58]);
                        b(x, y, 1, 0.9, 0.42, WH);
                        b(x, y + 1.6, 1.1, 1.1, 0.2, [70, 74, 110]);
                    });
                }
            } else if (t === 'occult') {
                b(cx, cy, 5, 5, 0.75, [120, 40, 70], [90, 30, 50], { kind: 'dome' });
                for (let k = 0; k < 7; k++) b(cx + Math.cos(k * 0.9) * 4, cy + Math.sin(k * 0.9) * 4, 0.9, 0.9, 0.5, [60, 44, 74]);
                a.glow(cx, cy, 7, '190,110,255', 0.6, 0.6);
                for (let k = 0; k < 7; k++) b(x1 + 1.5 + k * 2, y1 + 0.7, 1.6, 0.4, 1.9, k % 2 ? [92, 40, 110] : [74, 32, 92]);
            } else if (t === 'dark') {
                b(cx, y1 + 1.4, w - 3, 1.4, 0.9, [120, 70, 60]);
                b(cx - 3, cy + 1, 2, 2, 1.8, [40, 44, 54]);
                for (let k = 0; k < 5; k++) b(x1 + 2.6 + k * 2.4, y2 - 2.6, 1.2, 0.2, 1.7, [250, 226, 220]);
                a.glow(cx, cy - 1, 8, '255,60,50', 0.6, 1);
            } else if (t === 'plant') {
                grid(
                    2, Math.max(2, Math.floor(h / 9)), x1 + 4, y1 + 5, x2 - 4, y2 - 5,
                    (x, y, i) => i ? b(x, y, 3.6, 5, 1.7, [120, 146, 172]) : b(x, y, 4, 4, 1.7, [190, 200, 208], [150, 160, 170], { kind: 'dome', rise: 0.5 })
                );
                b(cx, y1 + 1, w - 2, 0.5, 1.8, [206, 120, 74]);
            } else if (t === 'stairs' || t === 'stairs2') {
                const n = 11;
                for (let i = 0; i < n; i++) {
                    b(
                        x1 + 1.2 + (w - 2.4) * (i + 0.5) / n, cy - (t === 'stairs' ? h * 0.2 : 0), (w - 2.4) / n, t === 'stairs' ? h * 0.36 : h - 1.4,
                        0.12 + i * 0.13, i % 2 ? [220, 224, 228] : [196, 202, 208]
                    );
                }
                if (t === 'stairs') {
                    for (let i = 0; i < n; i++) {
                        b(
                            x2 - 1.2 - (w - 2.4) * (i + 0.5) / n, cy + h * 0.24, (w - 2.4) / n, h * 0.32, Math.max(0.02, 0.1),
                            [150 + i * 6, 156 + i * 6, 162 + i * 6]
                        );
                    }
                }
            } else if (t === 'void') {
                grid(4, 9, x1 + 4, y1 + 5, x2 - 4, y2 - 5, (x, y) => b(x, y, 5, 1.4, 0.05, [82, 96, 110]));
            }
        };
        const roof = (a, w) => {
            const { box, pave, paint, tree } = a, SO = [40, 62, 96];
            for (const b of [[0, 0, 34, 112], [76, 0, 110, 112], [152, 0, 186, 112], [34, 0, 76, 11], [110, 0, 152, 11]]) {
                for (const [x1, y1, x2, y2] of [[b[0], b[1], b[2], b[1]], [b[0], b[3], b[2], b[3]], [b[0], b[1], b[0], b[3]], [b[2], b[1], b[2], b[3]]]) w(x1, y1, x2, y2, 1.2, [150, 160, 172], [120, 130, 142]);
            }
            for (const x of [34, 76, 110, 152]) pave(x, 5.5, 1.4, 9.8, [188, 192, 196], 0.05);
            paint(169, 70, 31, 80, (u, v) => ((u + 90) / 1.6 % 1) < 0.1 ? [128, 98, 74] : [176, 138, 104]);
            box(169, 17, 24, 14, 3.4, [176, 184, 192], [146, 154, 162], { k: 1 });
            for (const q of [-6, 6]) {
                box(169 + q, 17, 8, 8, 2.6, [196, 212, 224], [156, 172, 186], { k: 1, base: 3.4, kind: 'dome', rise: 1 });
            }
            for (let i = 0; i < 4; i++) box(156 + i * 8, 28, 4, 3, 1.8, [160, 168, 176], [126, 134, 142], { k: 1 });
            box(180, 106, 11, 11, 3, [206, 212, 218], [170, 178, 186], { k: 1 });
            pave(174, 106, 1, 2, [238, 206, 150], 0.05);
            for (const [x, y] of [[17, 74], [93, 44]]) {
                pave(x, y, 22, 48, [110, 156, 88], 0.4);
                for (let k = 0; k < 8; k++) tree(x - 8 + (k % 3) * 8, y - 18 + k * 5, 2.4, [[72, 128, 62], [226, 160, 184]][k % 2]);
            }
            for (let k = 0; k < 5; k++) {
                box(17, 12 + k * 7, 24, 4.4, 1, SO, SO, { k: 1, bare: 1 });
                box(93, 78 + k * 6.4, 24, 4.4, 1, SO, SO, { k: 1, bare: 1 });
            }
        };
        // one floor, 0 the basement, 6 the roof
        const plan = (fl, cam) => {
            const T = [[58, 112, 58], [72, 128, 62], [46, 98, 60]];
            const blocks = [[0, 0, 34, 112], [76, 0, 110, 112], [152, 0, 186, 112]], up = fl > 1;
            const B = fl === 0
                ? [blocks[1]]
                : [
                    ...blocks, [34, 0, 76, 11], [110, 0, 152, 11], ...(fl === 1 || fl === 2 ? [[47, 109.5, 139, 124.5]] : []),
                    ...(fl === 1 ? [[139, 98, 152, 112]] : []),
                    ...(fl === 2 ? [[34, 44.5, 76, 48.5], [110, 44.5, 152, 48.5], [34, 78.5, 76, 82.5], [110, 78.5, 152, 82.5]] : [])
                ];
            const inB = (x, y) => B.some(b => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]);
            return {
                cam, up: 0.9, over: 6, seed: 77, storey: 1.2, shade: 0.3, grain: 1.2,
                ground: (x, y, o, N) => {
                    const g = N.n(x * 1.1, y * 1.1), t = N.fbm(x * 0.03, y * 0.03, 2), k = up ? 0.42 : 0.86;
                    if (fl === 0) {
                        o.r = 74 + t * 26 + g * 10;
                        o.g = 62 + t * 22 + g * 8;
                        o.b = 56 + t * 18 + g * 7;
                        return;
                    }
                    const pv = y > 109 && Math.abs(x - 93) < 60;
                    o.r = (pv ? 178 : 84 + t * 22) * k + g * 5;
                    o.g = (pv ? 174 : 128 + t * 20) * k + g * 5;
                    o.b = (pv ? 164 : 74 + t * 12) * k + g * 4;
                },
                build: (a) => {
                    const { box, pave, tree, paint, road } = a;
                    const w = (x1, y1, x2, y2, z = 1.5, c = WALL, s = WS, k = 1) => box((x1 + x2) / 2, (y1 + y2) / 2, Math.abs(x2 - x1) + 0.36, Math.abs(y2 - y1) + 0.36, z, c, s, { k, bare: 1 });
                    const dimT = up ? T.map(c => c.map(v => v * 0.5)) : T;
                    if (fl) {
                        for (const cx of [55, 131]) {
                            pave(cx, 60, 4, 92, up ? [80, 80, 78] : [186, 184, 178]);
                            for (let k = 0; k < 6; k++) tree(cx + (k % 2 ? 11 : -11), 20 + k * 14, up ? 4.6 : 5.4, dimT[k % 3]);
                        }
                        for (let k = 0; k < 5; k++) {
                            tree(-9, 8 + k * 23, up ? 4 : 5, dimT[k % 3]);
                            tree(195, 8 + k * 23, up ? 4 : 5, dimT[(k + 1) % 3]);
                        }
                    }
                    for (const b of B) {
                        pave(
                            (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, b[2] - b[0], b[3] - b[1],
                            fl === 6 ? [188, 192, 196] : fl === 0 ? [140, 142, 146] : [206, 208, 210], 0.05
                        );
                    }
                    if (fl === 6) return roof(a, w);
                    for (const b of B) {
                        const gl = [150, 206, 226];
                        const e = (x1, y1, x2, y2) => {
                            const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x1 === x2 ? 0.8 : 0, dy = dx ? 0 : 0.8;
                            w(x1, y1, x2, y2, 1.5, fl ? [196, 226, 238] : [120, 110, 104], fl ? gl : [96, 88, 84], 1);
                        };
                        e(b[0], b[1], b[2], b[1]);
                        e(b[0], b[3], b[2], b[3]);
                        e(b[0], b[1], b[0], b[3]);
                        e(b[2], b[1], b[2], b[3]);
                    }
                    if (fl) {
                        for (const x of [34, 76, 110, 152]) pave(x, 5.5, 1.4, 9.8, [206, 208, 210], 0.05);
                        if (fl === 2) {
                            for (const x of [34, 76, 110, 152]) {
                                for (const y of [46.5, 80.5]) pave(x, y, 1.4, 3.2, [206, 208, 210], 0.05);
                            }
                        }
                        if (fl === 1 || fl === 2) { pave(93, 111, 30, 4.4, [206, 208, 210], 0.05); }
                        if (fl === 1) {
                            pave(139, 111, 1.4, 1.6, [206, 208, 210], 0.05);
                            pave(152, 105, 1.4, 12, [206, 178, 140], 0.05);
                            pave(93, 124.5, 8, 1.6, [170, 60, 66], 0.05);
                            pave(40, 107, 14, 5, [206, 208, 210], 0.05);
                            w(34, 104, 47, 104);
                        }
                    }
                    for (const [n, x1, y1, x2, y2, t] of ROOMS[fl]) {
                        const c = FL[t], q = n || /stairs/.test(t) ? 1 : 0.86;
                        pave((x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1, c.map(v => v * q), 0.05);
                        if (/class|cafe|servery|music/.test(t)) {
                            paint((x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1, (u, v) => {
                                const s = ((v + 200) / 0.9 % 1) < 0.1;
                                return s ? c.map(z => z * 0.86) : null;
                            });
                        }
                        w(x1, y1, x2, y1);
                        w(x1, y2, x2, y2);
                        w(x1, y1, x1, y2);
                        w(x2, y1, x2, y2);
                    }
                    for (const [n, x1, y1, x2, y2, t] of ROOMS[fl]) put(a, t, x1, y1, x2, y2);
                    for (const [n, x1, y1, x2, y2, t] of ROOMS[fl]) {
                        if (t === 'lockers' || t === 'void') continue;
                        const D = (x, y, v) => pave(x, y, v ? 0.9 : 1.8, v ? 1.8 : 0.9, [238, 206, 150], 0.05);
                        const e = x1 === 164, m = (y1 + y2) / 2;
                        if (y1 >= 109) D((x1 + x2) / 2, y1, 0);
                        else if (e) {
                            D(x1, y1 + 3, 1);
                            if (t === 'class') D(x1, y2 - 3, 1);
                        } else if (x1 === 152 && t !== 'cafe') D(x2, m, 1);
                        else if (x2 === 98 || x1 === 0) D(x2, m, 1);
                        else if (t === 'av') D(26, y1, 0);
                        else if (x1 === 93) D(x1, y2 - 6, 1);
                        else if (t === 'watch') D(84, y2, 0);
                        else if (t === 'cafe') {
                            D(x2 - 20, y2, 0);
                            D(x1 + 6, y2, 0);
                        } else D((x1 + x2) / 2, y2, 0);
                    }
                    if (fl > 2 && fl < 6) {
                        for (let k = 0; k < 30; k++) {
                            if (k % 8 !== 7) {
                                if ([24, 48].every(q => Math.abs(q - 14 - k * 2.8) > 5)) box(162.6, 14 + k * 2.8, 0.9, 2.4, 1.5, [116, 150, 190], [90, 120, 158], { k: 1, bare: 1 });
                            }
                        }
                    }
                }
            };
        };
        // rooms, then what is no room
        const words = (fl) => fl === 6
            ? [
                ['Roof garden', 17, 74, 0, 0, 'wild'], ['Roof garden', 93, 44, 0, 0, 'wild'], ['Water Tanks & Plant Housing', 169, 17, 4, 0],
                ['Behind the Plant Housing', 169, 4, 0, 0], ['The Open Roof', 169, 66, 0, 0], ['East Stair', 180, 106, 3, 0]
            ]
            : [
                ...ROOMS[fl].filter(r => r[0]).map(r => [r[0], (r[1] + r[3]) / 2, (r[2] + r[4]) / 2 + (r[5] === 'class' ? 3 : 0), 0.7, r[0] === 'The Guest Reception Room' ? 32 : 0]),
                ...(fl === 0 ? [['Service corridor', 104, 28, 0, 0, 'wild']] : []),
                ...(fl === 1 ? [['To the Auditorium', 24, 108, 0, 0, 'wild'], ['Courtyard', 55, 60, 0, 0, 'wild'], ['Courtyard', 131, 60, 0, 0, 'wild']] : []),
                ...(fl === 2 ? [['Glass bridges', 55, 63, 0, 0, 'wild'], ['Glass bridges', 131, 63, 0, 0, 'wild']] : []),
                ...(fl > 2 && fl < 6 ? [['Courtyard below', 55, 62, 0, 0, 'wild'], ['Courtyard below', 131, 62, 0, 0, 'wild']] : []),
                ...(fl > 1 && fl < 6
                    ? [['East stair', 175, 106, 0, 0, 'wild'], ['West stair', 9, 105, 0, 0, 'wild'], ['Service stair', 175, 75, 0, 0, 'wild']].slice(
                        0, fl === 2 ? 2 : 3
                    )
                    : [])
            ];
        const SAY = [
            'Clubs in old store rooms, two doors apart', 'Entrance, infirmary and the cafeteria', 'The teachers: you come when you are called',
            'First-years: Delta, Bravo, Charlie, Alpha', 'Second-years, and the Student Council', 'Third-years, and the rooms for science, music and art',
            'Open sky, and one hidden strip behind the tanks'
        ];
        return { ROOMS, plan, words, SAY, put };
    };
