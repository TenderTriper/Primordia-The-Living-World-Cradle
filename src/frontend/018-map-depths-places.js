
    // ── the Great Tomb of Nazarick and the Dungeon: all their floors in one picture, and single floors from near ──
    // Which places there are and what lies next to what comes from the books; where on a floor they stand is ours.
    const upstairs = (n) => Array.from({ length: n }, (_, i) => i);
    const DEPTHS_OVERLORD = () => {
        const { F, J, jungle } = TOMB_FLOORS(), light = (m, ctx, u, v, z, r, c, k) => glow(ctx, ...m.at(u, v, z), r, c, k);
        /** A gate between two floors: an arch with light in it. */
        const gate = (ctx, m, a, u, v, colour) => {
            const [x, y] = m.at(u, v, Math.max(0, m.z(clamp(u, 0, 0.99), clamp(v, 0, 0.99)))), w = a * 0.022, arch = (k) => {
                ctx.beginPath();
                ctx.moveTo(x - w * k, y);
                ctx.lineTo(x - w * k, y - w * 1.6);
                ctx.arc(x, y - w * 1.6, w * k, Math.PI, 0);
                ctx.lineTo(x + w * k, y);
                ctx.closePath();
            };
            for (const [k, fill] of [[1.5, '#8d8578'], [1.28, '#b9b0a0'], [1, `rgb(${colour})`]]) {
                arch(k);
                ctx.fillStyle = fill;
                ctx.fill();
            }
            glow(ctx, x, y - w * 1.4, w * 4, colour, 0.6);
            arch(0.5);
            ctx.fillStyle = 'rgba(255,255,255,.55)';
            ctx.fill();
        };
        const models = {
            surface: { paint: () => F.surface() },
            grave1: { paint: () => F.grave(1) }, grave2: { paint: () => F.grave(2) }, grave3: { paint: () => F.grave(3) },
            lake: {
                paint: () => F.lake(),
                trim: (ctx, m, a, near) => {
                    const [x, y] = m.at(0.5, 0.5);
                    ctx.save();
                    ctx.translate(x, y);
                    ctx.scale(1, 0.45);
                    glow(ctx, 0, 0, a * 0.62, '110,150,255', 0.42);
                    ctx.restore();
                    if (near) gate(ctx, m, a, 0.5, 0.05, '150,215,255');
                }
            },
            ice: {
                paint: () => F.ice(),
                trim: (ctx, m, a, near) => {
                    light(m, ctx, 0.52, 0.5, 0.3, a * 0.42, '150,230,255', 0.35);
                    if (near) gate(ctx, m, a, 0.93, 0.42, '110,230,140');
                }
            },
            jungle: { paint: (near) => F.jungle(near), up: 0.3, trim: jungle },
            lava: {
                paint: () => F.lava(),
                trim: (ctx, m, a) => { for (const [u, v, q] of [[0.2, 0.62, 0.26], [0.5, 0.48, 0.3], [0.8, 0.46, 0.26], [0.76, 0.24, 0.2]]) light(m, ctx, u, v, 0.05, a * q, '255,110,30', 0.42); }
            },
            wild: {
                paint: () => F.wild(),
                trim: (ctx, m, a) => {
                    for (const i of upstairs(15)) {
                        const t = i * 2.4, q = 0.02 + i * 0.005, u = 0.72 + Math.cos(t) * q, v = 0.3 + Math.sin(t) * q;
                        crown(ctx, ...m.at(u, v, m.z(u, v)), a * 0.042, 'pink', i);
                    }
                }
            },
            royal: { paint: () => F.royal(), trim: (ctx, m, a) => { for (const [u, v] of [[0.5, 0.5], [0.25, 0.5], [0.75, 0.5], [0.5, 0.25], [0.5, 0.75]]) light(m, ctx, u, v, 0.1, a * 0.17, '255,214,140', 0.32); } },
            throne: { paint: () => F.throne(), trim: (ctx, m, a) => light(m, ctx, 0.09, 0.5, 0.55, a * 0.42, '150,226,255', 0.55) },
            gold: { paint: () => F.gold(), trim: (ctx, m, a) => light(m, ctx, 0.5, 0.45, 0.2, a * 0.75, '255,206,90', 0.3) }
        };
        const surface = {
            book: 'The Surface', later: ['The Log Cabin'], name: 'The Surface', sign: 'tomb', sub: (gone) => (gone('The Log Cabin') ? 'Mausoleums and graves' : 'Mausoleums, graves, log cabin'), short: 'Mausoleums', count: true, model: 'surface', rock: [70, 100, 66],
            wood: {
                deep: (r) => r() * r(), tone: () => 'night',
                bare: (x, y, G, n) => n.n(x / 70, y / 40 + 3) < -0.16 || (Math.abs(x - G.x - G.a * 0.86) < G.a * 0.42 && y > G.y - 6)
            },
            under: (ctx, see, G) => {
                const [x, y] = see.to(G.x, G.y), R = G.a * see.k;
                ctx.save();
                ctx.translate(x, y);
                ctx.scale(1, 0.44);
                const g = ctx.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 1.2);
                g.addColorStop(0, 'rgba(120,150,96,.75)');
                g.addColorStop(1, 'rgba(120,150,96,0)');
                ctx.fillStyle = g;
                ctx.fillRect(-R * 1.3, -R * 1.3, R * 2.6, R * 2.6);
                ctx.restore();
            },
            beside: (ctx, see, G, gone) => {         // the log cabin outside the walls, once it is built
                if (gone('The Log Cabin')) return;
                const [x, y] = see.to(G.x + G.a * 0.92, G.y + G.b * 0.62), k = G.a / 132 * see.k, part = (c, dx, dy, w, h) => {
                    ctx.fillStyle = c;
                    ctx.fillRect(x + dx * k, y + dy * k, w * k, h * k);
                };
                ctx.fillStyle = 'rgba(0,10,8,.4)';
                ctx.beginPath();
                ctx.ellipse(x + 7 * k, y + 3 * k, 25 * k, 5 * k, 0, 0, 7);
                ctx.fill();
                part('#7a5030', -15, -13, 30, 16);
                for (const i of upstairs(4)) part('#50321c', -15, -9.5 + i * 4, 30, 1);
                fillPath(ctx, [[-19, -12], [-11, -25], [11, -25], [19, -12]].map(([p, q]) => [x + p * k, y + q * k]), '#a8713f');
                part('#ffd98a', -10, -8, 5, 5);
                part('#ffd98a', 5, -8, 5, 5);
                part('#3a2314', -3, -8, 6, 11);
            }
        };
        const floors = [
            { book: 'The Catacombs', name: 'Catacombs', sign: 'tomb', sub: 'Floors 1 to 3', count: 'deep', model: ['grave1', 'grave2', 'grave3'], tint: [120, 104, 190], rock: [84, 74, 92] },
            { book: 'The Fourth Floor', name: 'Underground Lake', sign: 'lake', sub: 'Fourth Floor', model: 'lake', tint: [70, 96, 255], rock: [70, 62, 84] },
            { book: 'The Fifth Floor', name: 'Glacier', sign: 'mountain', sub: 'Fifth Floor', model: 'ice', tint: [150, 215, 255], rock: [118, 146, 176] },
            { book: 'The Sixth Floor', name: 'Jungle', sign: 'forest', sub: 'Sixth Floor', model: 'jungle', tint: [90, 220, 130], rock: [92, 72, 54] },
            { book: 'The Seventh Floor', name: 'Lava', sign: 'volcano', sub: 'Seventh Floor', model: 'lava', tint: [255, 96, 34], rock: [64, 46, 46] },
            { book: 'The Eighth Floor', name: 'Wilderness', sign: 'desert', sub: 'Eighth Floor', model: 'wild', tint: [224, 196, 150], rock: [122, 100, 78] },
            { book: 'The Ninth Floor', name: 'Royal Suite', sign: 'manor', sub: 'Ninth Floor', model: 'royal', tint: [255, 214, 150], rock: [112, 96, 92] },
            { book: 'The Tenth Floor', name: 'Throne', sign: 'castle', sub: 'Tenth Floor', model: 'throne', tint: [150, 226, 255], rock: [88, 84, 104] },
            { book: 'The Treasury', name: 'Treasury', sign: 'market', sub: 'Only with the ring', model: 'gold', tint: [255, 206, 90], rock: [96, 78, 52] }
        ].map(f => ({ count: f.model !== 'gold', ...f }));
        const ways = (at) => upstairs(7).map(i => wayTo(at[i], at[i + 1]));
        const wide = [[149, 300], [444, 300], [739, 300], [592, 445], [296, 445], [149, 590], [444, 590], [739, 590], [296, 735]], narrow = upstairs(9).map(i => [i % 2 ? 248 : 92, i ? 196 + i * 70 : 212]);
        const tomb = cutaway({
            book: /^(the )?great (underground )?tomb of nazarick$/i, models, surface, floors,
            wide: {
                size: [888, 852], a: 141, b: 61, T: 18, top: 44, land: 176, trees: 620, sign: 11, gap: 6.5, at: wide, turns: [[227, 198, 118], ...ways(wide), [296, 652, null]],
                surface: { x: 293, y: 104, a: 132, b: 57, text: [606, 96] }
            },
            narrow: {
                size: [340, 848], a: 91, b: 40, T: 9, top: 62, land: 126, trees: 170, sign: 8.5, gap: 4.5, at: narrow, turns: [[92, 140, 90], ...ways(narrow), [92, 706, null]],
                surface: { x: 102, y: 97, a: 78, b: 33, text: [252, 88] }
            }
        });
        const of = /nazarick/i, near = (book, plates, rock, air, names, more = {}) => ({ book, of, models, plates: Array.isArray(plates) ? plates : [[plates, 0, 0, 1]], rock, air, names, ...more });
        return [
            tomb,
            near(/^the surface$/i, [['surface', 0, 4, 0.8]], [70, 100, 66], null, [
                ['The Central Mausoleum', 0.5, 0.5, 46], ['The North Mausoleum', 0.5, 0.17, 34], ['The South Mausoleum', 0.5, 0.83, 34], ['The West Mausoleum', 0.17, 0.5, 34], ['The East Mausoleum', 0.83, 0.5, 34],
                ['The Graveyard', 0.24, 0.76, 0, 'wild'], ['The Statue Rows', 0.7, 0.32, 0], ['The Front Gate', 0.5, 1.04, 12], ['The Back Gate', 0.5, -0.02, -14], ['The Perimeter Wall', 0.86, 1.02, 14], ['The Concealment Boundary', -0.12, 1.02, 0, 'wild'],
                ['The Log Cabin', 1.27, 0.35, 26], ['The Wagon Yard', 1.12, 0.62, 22]
            ], { surface }),
            near(/^the catacombs$/i, [['grave1', -215, -118, 0.48], ['grave2', 0, 0, 0.48], ['grave3', 215, 118, 0.48]], [84, 74, 92], [120, 104, 190], [
                ['The First Floor', 0.9, -0.34, 0, 'area'], ['The Great Descent', 0.06, 0.2, 0], ['The Entrance Hall', 0.3, 0.2, 0], ['The Hall of Tribute', 0.08, 0.62, 0], ['The Ossuary Galleries', 0.5, 0.5, 0], ["The Gatekeeper's Post", 0.28, 0.9, 0], ['The Wight Barracks', 0.78, 0.76, 0],
                ['The Sundered Stair', 0.66, 0.2, 0], ['The First Gate Chamber', 0.94, 0.42, 0],
                ['The Second Floor', 0.9, -0.34, 0, 'area', 1], ['The Catacomb Crossroads', 0.34, 0.5, 0, 'name', 1], ['The Derelict Rope Bridge', 0.62, 0.5, 0, 'name', 1], ['The Embalming Halls', 0.2, 0.2, 0, 'name', 1], ['The Windowless Underground Chapel', 0.16, 0.86, 0, 'name', 1],
                ['The Grave Vault of Adipocere', 0.88, 0.8, 0, 'name', 1], ['The Black Capsule', 0.86, 0.24, 0, 'name', 1],
                ['The Third Floor', 0.62, -0.13, 0, 'area', 2], ['The Sealed Cells', 0.24, 0.24, 0, 'name', 2], ["Shalltear's Muster", 0.24, 0.74, 0, 'name', 2], ['The Silence', 0.64, 0.5, 0, 'name', 2], ['The Lakeward Descent', 0.9, 0.52, 0, 'name', 2]
            ]),
            near(/^the fourth floor$/i, 'lake', [70, 62, 84], [70, 96, 255], [
                ['The Underground Lake', 0.6, 0.34, 0, 'area'], ['The Causeway', 0.5, 0.64, 0], ["Gargantua's Berth", 0.7, 0.44, -8], ['The Submerged Ruins', 0.28, 0.66, 0], ['The Black Water', 0.34, 0.42, 0], ['The Landing Shore', 0.5, 0.93, 0],
                ['The Far Shore', 0.44, 0.13, 6], ['The Glacial Gate', 0.52, 0.03, -34], ["The Ferryman's Stage", 0.7, 0.72, 0], ['The Drowned Gallery', 0.86, 0.6, 0], ['The Cavern Vault', 0.1, 0.16, -20]
            ]),
            near(/^the fifth floor$/i, 'ice', [118, 146, 176], [150, 215, 255], [
                ['Snowball Earth', 0.52, 0.5, 34], ['The Six Crystals', 0.7, 0.44, 22], ['The Frozen Prison', 0.2, 0.3, 40], ['The Crevasse Route', 0.52, 0.8, 0], ['The Under-Ice', 0.55, 0.96, 0], ['The Ice Field', 0.78, 0.76, 0, 'area'],
                ['The Arrival Shelf', 0.14, 0.78, 0], ['The Jungle Gate', 0.93, 0.42, 14], ['The Glacier Sky', -0.16, -0.12, 0, 'wild']
            ]),
            near(/^the sixth floor$/i, 'jungle', [92, 72, 54], [60, 150, 110], [
                ['The Huge Lake', ...J.lake, 0, 'wild'], ['The Gigantic Tree', ...J.tree, 24], ['The Amphitheater', 0.41, 0.33, 14], ['The Green Hole', ...J.green, 30], ['The Field of Flowers', 0.385, 0.865, 14], ['The Plains', ...J.plains, 0],
                ['The Beast Pens', ...J.pens, 34], ['The Mangrove Forest', ...J.mang, 0], ['The Bottomless Swamps', ...J.swamp, 0], ['The Poisonous Pits', ...J.pits, 24], ['The Twisted Trees', ...J.twist, 8], ['The Overgrown Ruins', ...J.ruins, 24],
                ['The Little Temple', ...J.temple, -34], ['The Large Cave', 0.715, 0.085, 16], ['The Lava Gate', 0.9, 0.235, 28], ['The Trail of the Fey', ...J.fey, 0], ['The Deep Jungle', 0.1, 0.11, -14, 'wild'], ["The Moon's Road", 0.515, 0.72, 0],
                ['The Artificial Sun', 0, -0.2, 0], ['The Night Sky', -0.2, 0, 0]
            ], { sun: '255,226,150' }),
            near(/^the seventh floor$/i, 'lava', [64, 46, 46], [200, 80, 36], [
                ['The Blazing Temple', 0.76, 0.24, 34], ['The River of Lava', 0.82, 0.5, 0, 'wild'], ['The Bridge of Chains', 0.4, 0.49, 0], ['The Furnace Vents', 0.24, 0.82, 0], ['The Slag Fields', 0.68, 0.78, 0, 'area'],
                ['The Ashfall Approach', 0.94, 0.42, 0], ['The Obsidian Galleries', 0.08, 0.34, 0], ['The Old Boss Chamber', 0.3, 0.08, 0]
            ]),
            near(/^the eighth floor$/i, 'wild', [122, 100, 78], [180, 150, 110], [
                ['The Wilderness', 0.5, 0.62, 0, 'area'], ['The Cherry Blossom Sanctuary', 0.72, 0.3, 36], ['The Royal Descent', 0.88, 0.76, 0], ['Sephiroth', 0.24, 0.3, 0], ['The World Item on the Eighth', 0.2, 0.78, 0]
            ]),
            near(/^the tenth floor$/i, 'throne', [88, 84, 104], [120, 180, 220], [
                ['The Throne Hall', 0.5, 0.5, 0, 'area'], ['The Throne of Kings', 0.09, 0.5, -6], ['Ashurbanipal', 0.6, 0.1, 0], ['Lemegeton', 0.42, 0.9, 0], ['The Gates of Judgement', 0.9, 0.5, 0], ['The Room of the Pleiades Six Stars', 0.92, 0.88, 0]
            ]),
            near(/^the treasury$/i, 'gold', [96, 78, 52], [200, 160, 70], [
                ['The Treasure Halls', 0.62, 0.22, 0, 'area'], ['The Treasury Door', 0.04, 0.55, -30], ['The Nazarick Armory', 0.24, 0.8, 0], ['The Treasury Lobby', 0.52, 0.55, 14], ["The Chief Manager's Room", 0.88, 0.5, 0], ['The Mausoleum', 0.84, 0.82, 0],
                ['The Hammer That Will Not Move', 0.5, 0.22, 34]
            ])
        ];
    };

    /** The Ninth Floor as a house: a level of rooms along red corridors. */
    const HOUSES_OVERLORD = () => {
        // [the book's name, x1, y1, x2, y2, kind], in metres from the corner; [kind, x, y, w, l] in `things`: what stands in it besides (018 map-house-story)
        const R = [
            ["Ainz's Office", 0, 0, 15, 12, 'office'], ['The Round Table Room', 15, 0, 31, 12, 'chapel'], ["The Guild Members' Wing", 31, 0, 52, 12, 'guest'], ['Photo Studio Tabula', 56, 0, 71, 12, 'blank'], ['The Nazarick Theatre', 71, 0, 92, 12, 'blank'],
            ['The Nazarick Class Room', 0, 15, 12, 26, 'blank'], ['The Nazarick Courthouse', 12, 15, 24, 26, 'chapel'], ['The Harem Room', 24, 15, 34, 26, 'parlor'], ["Albedo's Quarters", 34, 15, 52, 26, 'bed'], ["The Butlers' Quarters", 56, 15, 69, 26, 'beds'],
            ['The NPC Quarters', 69, 15, 81, 26, 'beds'], ['The Laundry', 81, 15, 92, 26, 'chapel'], ['The Amenity Rooms', 95, 0, 108, 15, 'store'], ['The Nazarick Manicure Salon', 95, 15, 108, 26, 'parlor'], ["Renner's Personal Quarters", 0, 29, 13, 41, 'bed'],
            ['The Nazarick Guest Room', 13, 29, 26, 41, 'bed'], ['The Grand Dining Hall', 26, 29, 52, 41, 'dining'], ['The Nazarick Kitchens', 56, 29, 69, 41, 'kitchen'], ['The Nazarick Bar', 69, 29, 79, 41, 'bar'], ['The Staff Canteen', 79, 29, 92, 41, 'dining'],
            ['The Nazarick Beauty Parlor', 95, 26, 108, 41, 'parlor'], ['The Nazarick Funeral Home', 0, 44, 11, 57, 'chapel'], ['Yamaiko Shrine', 11, 44, 23, 57, 'chapel'], ['The Japanese-Style Room', 23, 44, 35, 57, 'blank'], ['Yo Za Shitzu', 35, 44, 43, 57, 'blank'],
            ['The Nazarick Quiz Room', 43, 44, 52, 57, 'blank'], ['Casino Resort Nazarick', 56, 44, 72, 57, 'blank'], ['Maid Cafe Pleiades', 72, 44, 83, 57, 'bar'], ['Spa Resort Nazarick', 83, 44, 108, 60, 'chapel'], ['Shazai Kaiken', 0, 60, 13, 72, 'blank'],
            ['The Nazarick Dojo', 13, 60, 28, 72, 'train'], ['The Ninja Mansion', 28, 60, 41, 72, 'library'], ['The Nazarick Panic Room', 41, 60, 52, 72, 'vault'], ['The Throne Descent', 52, 60, 66, 72, 'stairdown'], ['Water Park Nazarick', 69, 60, 108, 72, 'chapel'],
            ['', 0, 12, 95, 15, 'cor'], ['The Residential Corridors', 0, 26, 52, 29, 'cor'], ['', 52, 26, 95, 29, 'cor'], ['', 0, 41, 108, 44, 'cor'], ['', 0, 57, 83, 60, 'cor'], ['', 52, 0, 56, 60, 'cor'], ['', 92, 0, 95, 44, 'cor'], ['', 66, 60, 69, 72, 'cor']
        ];
        const seats = (x, y, n, rows, gap = 1.7) => upstairs(n * rows).map(i => ['chair', x + (i % n) * gap, y + Math.floor(i / n) * 1.7, 0.9, 0.8]);
        const things = [
            ...upstairs(20).map(i => ['chair', 23 + Math.cos(i * TAU / 20) * 5.3, 6 + Math.sin(i * TAU / 20) * 4.6, 0.8, 0.8]),
            ['screen', 63.5, 1.2, 8, 0.4], ['light', 59, 9, 1.4, 1.4], ['light', 68, 9, 1.4, 1.4], ['sofa', 63.5, 8, 3, 1.1], ['screen', 81.5, 0.9, 16, 0.4], ...seats(74.2, 6.6, 9, 3, 1.85),
            ['board', 6, 15.9, 6, 0.4], ['desk', 6, 18, 2.2, 0.9], ...seats(2.4, 21, 5, 3, 1.8), ['bench', 18, 17.4, 8, 1.2], ['desk', 18, 18.8, 3, 0.9], ...seats(14.4, 22.4, 5, 2, 1.8), ['water', 83.8, 18, 1.8, 1.8], ['water', 86.8, 18, 1.8, 1.8], ['water', 89.6, 18, 1.8, 1.8],
            ['counter', 86.5, 24.6, 7, 0.9], ['grave', 3, 48, 1.4, 2.8], ['grave', 5.5, 48, 1.4, 2.8], ['grave', 8, 48, 1.4, 2.8], ['light', 5.5, 45.4, 1.2, 0.6], ['statue', 17, 46.2, 2, 1.6], ['pillar', 13.4, 47, 1, 1], ['pillar', 20.6, 47, 1, 1], ['pillar', 13.4, 54, 1, 1], ['pillar', 20.6, 54, 1, 1],
            ['table', 29, 50, 3, 1.4], ['screen', 29, 45.2, 9, 0.4], ['plant', 24.4, 45.6, 0.9, 0.9], ['table', 39, 50, 2.4, 1.4], ['screen', 39, 45.2, 6, 0.4], ['screen', 47.5, 45, 7, 0.4], ...seats(44.8, 50.4, 4, 2, 1.8),
            ['fireplace', 6.5, 61, 2.6, 0.9], ...seats(2.6, 65, 5, 3, 2)
        ];
        const pools = [[88, 47.6, 7, 4.2], [96, 47.4, 5.4, 3.6], [103.4, 47.6, 6.6, 4.2], [86.8, 57, 4.8, 3.2], [95.4, 57.2, 8, 2.9], [104, 57, 5.2, 3.2], [77.4, 66, 13, 8.4], [101.2, 66, 10.6, 8.4]];
        const at = (x, y) => [x - 54, y - 36];
        return [{
            book: /^the ninth floor$/i, of: /nazarick/i, still: true, first: 0, view: { x: 0, y: -2.6, w: 124, h: 86 }, phone: { x: -28, y: -14, w: 52, h: 52 },
            says: (n) => n.replace(/^The (Nazarick )?/, '').replace(/ Nazarick$/, ''),
            floors: [{
                name: 'Ninth Floor', short: 'Ninth', floor: 0, blocks: [[-54, -36, 54, 36]],
                rooms: R.map(([n, x1, y1, x2, y2, kind]) => [n, ...at(x1, y1), ...at(x2, y2), kind]),
                doors: R.flatMap(([, x1, y1, x2, y2, kind]) => (kind === 'cor' ? [] : x1 === 95 || x2 - x1 === 39 ? [[...at(x1, (y1 + y2) / 2), 1]] : [[...at((x1 + x2) / 2, [0, 29].includes(y1) ? y2 : y1), 0]]))
            }],
            out: (x, y, o, N) => {          // the rock round it
                const t = N.fbm(x * 0.06, y * 0.06, 3), g = N.n(x * 0.9, y * 0.9) * 5, k = 0.75 + N.ridge(x * 0.05, y * 0.05, 3) * 0.5;
                o.r = (44 + t * 26) * k + g;
                o.g = (38 + t * 22) * k + g;
                o.b = (50 + t * 24) * k + g;
            },
            dress: () => {},
            over: (a) => {
                const { box, pave, disc, glow } = a, solid = (x, y, w, h, z, c, ex = {}) => box(...at(x, y), w, h, z, c, c.map(v => v * 0.72), { k: 1, bare: 1, ...ex });
                solid(23, 6, 8, 6.6, 0.9, [120, 78, 50], { kind: 'dome', rise: 0 });
                disc(...at(23, 6), 2.6, 2.1, [196, 156, 104], 0.95);
                things.forEach(([kind, x, y, w, l], i) => storyThing(a, kind, ...at(x, y), w, l, i));
                for (const [x, y, w, l] of pools) {
                    solid(x, y, w + 0.6, l + 0.6, 0.35, [226, 224, 216]);
                    pave(...at(x, y), w, l, [72, 168, 208], 0.36);
                    pave(...at(x - w * 0.12, y - l * 0.14), w * 0.5, 0.2, [186, 232, 246], 0.37);
                    pave(...at(x + w * 0.14, y + l * 0.16), w * 0.4, 0.2, [186, 232, 246], 0.37);
                }
                for (const i of upstairs(9)) solid(86.4 + i * 1.1, 63 + Math.sin(i * 0.8) * 1.6 + i * 0.3, 1.5, 1.2, 1.6 - i * 0.12, [246, 170, 70]);       // the water slide
                for (const [x, y] of [[59.5, 47.5], [64, 47.5], [68.5, 47.5], [59.5, 53], [64, 53], [68.5, 53]]) {          // the casino
                    solid(x, y, 2.8, 2, 0.8, [120, 76, 50]);
                    pave(...at(x, y), 2.4, 1.6, [52, 146, 100], 0.82);
                    for (const s of [-1, 1]) solid(x + s * 1.9, y, 0.7, 0.7, 0.5, RED);
                }
                for (const y of [13.5, 27.5, 42.5, 58.5]) for (let x = 7; x < 92; x += 14) glow(...at(x, y), 5, '255,206,130', 0.4, 1);
            }
        }];
    };

    const DEPTHS_TENSURA = () => {
        const { F, deck } = DUNGEON_FLOORS();
        /** [painter, what is written under it, its floors, who waits there, the book's places on it, light, rock, thin floors under it, its sign] */
        const L = [
            ['d10', 'Upper Floors', '1 to 10', 'black spider', ['The Upper Floors', 'The First Floor', 'The Tenth Floor'], [120, 170, 150], [84, 88, 92], 3, 'cave'], ['d20', 'Floors 11 to 20', '', 'evil centipede', ['The Twentieth Floor'], [226, 170, 110], [104, 82, 62], 3, 'cave'],
            ['d30', 'Floors 21 to 30', '', 'ogre lord', ['The Thirtieth Floor'], [255, 120, 80], [98, 66, 54], 3, 'cave'], ['d40', 'Floors 31 to 40', '', 'tempest serpent', ['The Fortieth Floor'], [80, 190, 220], [58, 84, 92], 3, 'cave'],
            ['dtrap', 'Trap Floors', '41 to 50', 'Gozul or Mezul', ['The Trap Floors', 'The Slime Floor', 'The Fiftieth Floor'], [190, 110, 230], [82, 76, 94], 3, 'cave'], ['dmach', 'Machine Floors', '51 to 60', 'Demon Colossus', ['The Machine Floors', 'The Sixtieth Floor'], [80, 210, 255], [74, 84, 98], 3, 'mine'],
            ['ddead', 'Haven of the Dead', '61 to 70', 'Adalmann', ['The Haven of the Dead', 'Deathtopia'], [110, 255, 190], [62, 56, 76], 3, 'tomb'], ['dbug', 'Insect Floors', '71 to 80', 'Zegion', ['The Insect Floors', 'The Seventy-Ninth Floor', 'The Eightieth Floor'], [255, 200, 80], [104, 78, 44], 3, 'cave'],
            ['dbeast', 'Beast Floors', '81 to 90', 'Kumara', ['The Beast Floors', 'The Ninetieth Floor'], [180, 220, 110], [96, 82, 58], 3, 'forest'], ['dwork', 'Industrial Floors', '91 to 94', 'no monsters', ['The Industrial Floors'], [255, 160, 80], [88, 78, 74], 2, 'mine'],
            ['dlab', 'Labyrinth City', '95', 'inn, shop, bath', ['Labyrinth City'], [120, 230, 150], [84, 70, 54], 0, 'village'], ['dquake', 'Tremor Floor', '96', 'Boreas', ['The Tremor Floor'], [240, 170, 100], [96, 72, 52], 0, 'mountain'],
            ['dbolt', 'Thunder Floor', '97', 'Notos', ['The Thunder Floor'], [150, 180, 255], [66, 70, 96], 0, 'mountain'], ['dfrost', 'Frozen Floor', '98', 'Zephyrus', ['The Frozen Floor'], [150, 220, 255], [112, 146, 178], 0, 'mountain'],
            ['dfire', 'Blaze Floor', '99', 'Euros', ['The Blaze Floor'], [255, 100, 36], [66, 46, 46], 0, 'volcano'], ['dlast', 'Hundredth Floor', '100', 'Veldora', ['The Hundredth Floor', 'The Hundred-and-First Floor'], [180, 130, 255], [74, 60, 96], 0, 'castle']
        ];
        const models = Object.fromEntries([...L.map(q => q[0]), 'dtop'].map(k => [k, { paint: () => F[k](), up: /^d\d0|dtrap/.test(k) ? 0.4 : k === 'dtop' ? 0.34 : 0.42, trim: (ctx, m, a) => deck(ctx, k, m, a) }]));
        // four in a row, there and back again; two in a row on a phone
        const wide = L.map((_, i) => { const r = Math.floor(i / 4); return [115 + (r % 2 ? 3 - i % 4 : i % 4) * 219, 304 + r * 155]; }), narrow = L.map((_, i) => [i % 4 === 0 || i % 4 === 3 ? 92 : 248, 190 + Math.floor(i / 2) * 112]);
        const ways = (at, up, side) => at.slice(1).map((b, i) => { const a = at[i], [x, y, d] = wayTo(a, b); return a[1] === b[1] ? [x, a[1] - up, d] : [side(a[0]), y, 90]; });
        const dungeon = cutaway({
            book: /^the dungeon$/i, of: /rimuru/i, models, high: true, note: 'Floor 101 only appears in an emergency',
            surface: {
                book: 'The Colosseum', name: 'The Colosseum', sub: 'Rimuru City, the way in', short: 'The way in', model: 'dtop', rock: [92, 110, 78],
                wood: { deep: (r) => r(), bare: () => false, tone: (q) => (q > 0.6 ? 'leaf' : 'jungle') }
            },
            floors: L.map(([model, name, floors, who, [book, ...also], tint, rock, stack, sign]) => ({ model, name, sign, sub: [floors, who].filter(Boolean).join(' \u00B7 '), book, also, tint, rock, stack })),
            wide: {
                size: [888, 918], a: 100, b: 43, T: 9, top: 40, land: 188, trees: 760, sign: 10, gap: 6.5, at: wide, turns: [[159, 255, 135], ...ways(wide, 26, (x) => x + (x > 444 ? 92 : -92))],
                way: [[404, 167], [354, 222], [265, 204], [167, 249]], surface: { x: 444, y: 98, a: 152, b: 65, text: [680, 92] }
            },
            narrow: {
                size: [340, 1124], a: 85, b: 37, T: 7, top: 60, land: 130, trees: 210, sign: 7.5, gap: 4.5, at: narrow, turns: ways(narrow, 24, (x) => (x < 170 ? 12 : 328)),
                surface: { x: 170, y: 92, a: 84, b: 36, text: [286, 40] }
            }
        });
        const near = (book, plate, rock, air, names) => ({ book, of: /dungeon/i, models, plates: [[plate, 0, 0, 1]], rock, air, names });
        return [
            dungeon,
            near(/^labyrinth city$/i, 'dlab', [84, 70, 54], [90, 180, 120], [
                ["The Adventurers' Inn", 0.55, 0.48, -14], ['The Equipment Shop', 0.44, 0.6, 14], ['The Elf Cabaret', 0.6, 0.72, 10], ['The Great Bath', 0.68, 0.6, 14], ['The Treant Grove', 0.24, 0.3, 26], ['The Research Facility', 0.86, 0.36, 30]
            ]),
            near(/^the hundredth floor$/i, 'dlast', [74, 60, 96], [150, 110, 230], [
                ['The Final Chamber', 0.68, 0.52, 34, 'area'], ['The Reading Room', 0.18, 0.2, 0], ['The Control Room', 0.18, 0.44, 0], ["The Lord's Laboratory", 0.2, 0.71, 0], ["The Fairy's Laboratory", 0.2, 0.93, 0]
            ])
        ];
    };
