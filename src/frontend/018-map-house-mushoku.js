
    // ── the houses of Mushoku Tensei ──
    /** As HOUSES_REZERO. */
    const HOUSES_MUSHOKU = () => {
        // the Greyrat Residence in Sharia: one big warm ground floor
        return [{
            book: /^(the )?greyrat residence$/i, first: 0, view: { x: 0, y: 0, w: 48, h: 24 }, phone: { x: -4, y: 0, w: 30, h: 30 },
            floors: [{
                name: 'Ground floor', short: 'Ground', floor: 0, blocks: [[-17, -12, 17, 12]],
                rooms: [
                    ['The Family Hearth', -17, -12, 3, 3, 'living'], ['', 3, -12, 10, -3, 'stair'], ['', 10, -12, 17, -3, 'kitchen'],
                    ["Aisha's Study", 3, 0, 17, 12, 'office'], ["Zenith's Room", -9, 3, 3, 12, 'sick'], ["The Doll's Corner", -17, 3, -9, 12, 'doll'],
                    ['', 3, -3, 17, 0, 'cor']
                ],
                doors: [[6.5, -3], [13, -3], [10, 0], [3, -1.5, 1], [-3, 3], [-13, 3]],
                glass: [[-7, 12, 1, 12], [5, 12, 15, 12], [-15, -12, 1, -12], [-17, -10, -17, 10], [17, 2, 17, 10]]
            }],
            out: (x, y, o, N) => {
                const g = N.n(x * 1.1, y * 1.1), t = N.fbm(x * 0.05, y * 0.05, 2), st = Math.abs(x - 12) < 1.6 && y > 12;
                o.r = st ? 170 : 214 + t * 26 + g * 6;
                o.g = st ? 164 : 222 + t * 22 + g * 6;
                o.b = st ? 160 : 236 + t * 14 + g * 5;
            },
            dress: (a) => {
                for (const [x, y] of [[-20, -8], [-20, 6], [20, -9], [20, 8]]) {
                    a.tree(x, y, 2, [92, 132, 112], true);
                    a.box(x, y - 0.1, 1.3, 1.3, 4.6, [240, 246, 252], [214, 226, 238], { kind: 'cone', rise: 2.2, k: 1, bare: 1 });
                }
            }
        }];
    };
