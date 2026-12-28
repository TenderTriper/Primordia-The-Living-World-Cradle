
    // ── a floor of the story's own plan: the rooms where the story put them, with the things it named and nothing made up ──
    const STORY_ROOMS = [
        ['out', /\b(garden|courtyard|yard|terrace|balcony|grounds|patio|meadow|stables?)\b/i], ['stair', /\bstair/i], ['cor', /corridor|hallway|passage|landing|walkway/i],
        ['dining', /dining|banquet/i], ['hall', /entrance|foyer|lobby|vestibule|\bhall\b|throne/i]
    ];
    const storyKind = (name) => wordKind(STORY_ROOMS, name) || wordKind(ROOM_KINDS, name);
    // what a room holds in the words the story gave it, when it named no thing by its spot
    const STORY_WORDS = [
        ['bed', /\bbeds?\b|\bcot\b|\bbunk/i], ['desk', /\bdesk\b/i], ['shelf', /shel(f|ves)|bookcase/i], ['fireplace', /fireplace|hearth/i], ['counter', /\bcounter\b|\bstove|\boven/i],
        ['sofa', /\bsofa|\bcouch|\bsettee/i], ['wardrobe', /wardrobe|dresser|cabinet|\bcloset/i], ['chest', /\bchest\b|\btrunk\b|\bcrates?\b|\bbarrels?\b/i], ['table', /\btables?\b/i],
        ['throne', /\bthrone\b/i], ['statue', /\bstatue|\bbust\b/i], ['plant', /\bplants?\b|\bflowers?\b/i], ['bench', /\bbench(es)?\b|\bpews?\b/i], ['rug', /\brugs?\b|\bcarpets?\b/i], ['water', /\bbath\b|\btub\b|\bpool\b|\bfountain\b/i]
    ];
    /** Spots for the things of a room of w x h metres that has only words: along the walls, a table, a rug and water in the middle. [kind, x, y, width, length] from its corner. */
    const storySpots = (words, w, h) => {
        const kinds = STORY_WORDS.filter(([, re]) => re.test(words)).map(q => q[0]), s = Math.min(1.5, Math.max(1, Math.min(w, h) / 7));
        const at = {
            rug: [w / 2, h / 2, w * 0.5, h * 0.42], water: [w / 2, h / 2, w * 0.4, h * 0.34], table: [w / 2, h / 2, Math.min(w * 0.45, 3.2 * s), 1.3 * s], throne: [w / 2, 1.4, 1.5, 1.4],
            bed: [1.5 * s, 1.7 * s, 1.7 * s, 2.4 * s], desk: [w - 1.5, h - 1.1, 1.8, 0.9], shelf: [w * 0.62, 0.7, Math.min(w * 0.5, 7), 0.7], fireplace: [w - 0.8, h * 0.42, 0.8, 2.2],
            counter: [w * 0.35, 0.8, Math.min(w * 0.5, 4), 0.9], sofa: [w * 0.4, h - 1.2, 2.4, 1], wardrobe: [w - 1.2, 0.8, 1.6, 0.8], chest: [0.9, h - 1, 1.1, 0.8],
            statue: [w - 1.2, h * 0.7, 0.9, 0.9], plant: [0.9, h * 0.62, 0.8, 0.8], bench: [w * 0.5, h - 2.4, Math.min(w * 0.4, 3), 0.6]
        };
        return kinds.filter(k => at[k][2] < w - 0.6 && at[k][3] < h - 0.6).map(k => [k, at[k][0] - at[k][2] / 2, at[k][1] - at[k][3] / 2, at[k][2], at[k][3]]);
    };
    /** One thing the story named, seen from above. x, y is its middle, w and l its size in metres. */
    function storyThing(a, kind, x, y, w, l, key) {
        const { box, pave, disc, glow } = a, long = w >= l;
        const b = (dx, dy, ww, hh, z, c, ex = {}) => box(x + dx, y + dy, ww, hh, z, c, c.map(v => v * 0.72), { k: 1, bare: 1, ...ex });
        const cloth = [[150, 120, 190], [96, 150, 190], [196, 110, 120]][key % 3];
        const make = {
            bed: () => {
                b(0, 0, w, l, 0.6, WHITE);
                if (long) { b(w * 0.14, 0, w * 0.7, l, 0.7, cloth); b(-w * 0.38, 0, w * 0.14, l * 0.7, 0.85, WHITE); b(-w * 0.49, 0, 0.16, l + 0.1, 1.2, WOOD); }
                else { b(0, l * 0.14, w, l * 0.7, 0.7, cloth); b(0, -l * 0.38, w * 0.7, l * 0.14, 0.85, WHITE); b(0, -l * 0.49, w + 0.1, 0.16, 1.2, WOOD); }
            },
            table: () => {
                const n = Math.max(1, Math.floor((long ? w : l) / 1.1));
                for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const q = ((i + 0.5) / n - 0.5) * (long ? w : l); b(long ? q : s * (w / 2 + 0.35), long ? s * (l / 2 + 0.35) : q, 0.5, 0.5, 0.5, RED); }
                b(0, 0, w, l, 0.8, WOOD);
            },
            desk: () => { b(0, long ? l / 2 + 0.4 : 0, 0.6, 0.6, 0.5, RED); b(0, 0, w, l, 0.8, WOOD); b(-w * 0.2, 0, Math.min(0.5, w * 0.3), Math.min(0.4, l * 0.5), 0.86, WHITE); glow(x + w * 0.3, y, 2.4, '255,206,130', 0.4, 1); },
            chair: () => b(0, 0, w, l, 0.55, RED), bench: () => b(0, 0, w, l, 0.5, WOOD),
            sofa: () => { b(0, 0, w, l, 0.5, cloth); if (long) b(0, -l * 0.36, w, l * 0.28, 1, cloth.map(v => v * 0.86)); else b(-w * 0.36, 0, w * 0.28, l, 1, cloth.map(v => v * 0.86)); },
            shelf: () => {
                const n = Math.max(1, Math.round((long ? w : l) / 0.45));
                b(0, 0, w, l, 1.9, DARK);
                for (let i = 0; i < n; i++) { const q = ((i + 0.5) / n - 0.5) * (long ? w : l); b(long ? q : 0, long ? 0 : q, long ? 0.36 : w * 0.7, long ? l * 0.7 : 0.36, 2, [[150, 52, 48], [70, 96, 142], [92, 124, 84], [196, 158, 92], [112, 78, 130]][Math.floor(h2(i, key, 7) * 5)]); }
            },
            wardrobe: () => { b(0, 0, w, l, 2, WOOD); b(0, 0, w * 0.86, l * 0.6, 2.04, WOOD.map(v => v * 1.14)); }, chest: () => { b(0, 0, w, l, 0.7, WOOD); b(0, 0, w, Math.min(0.14, l * 0.2), 0.74, GOLD); },
            counter: () => { b(0, 0, w, l, 1, [214, 206, 190]); const n = Math.max(1, Math.floor((long ? w : l) / 1.3)); for (let i = 0; i < n; i++) { const q = ((i + 0.5) / n - 0.5) * (long ? w : l); b(long ? q : 0, long ? 0 : q, 0.5, 0.5, 1.06, i % 2 ? [66, 66, 72] : [120, 122, 130]); } },
            fireplace: () => { b(0, 0, w, l, 1.8, [120, 112, 108]); b(0, 0, w * 0.6, l * 0.6, 1.84, [255, 150, 60]); glow(x, y, 5, '255,160,80', 0.6, 1); },
            board: () => b(0, 0, w, Math.max(l, 0.24), 1.8, [92, 132, 104]), screen: () => b(0, 0, w, Math.max(l, 0.24), 1.7, [120, 170, 210]),
            stairs: () => { const n = Math.max(4, Math.round(Math.max(w, l) * 2)); for (let i = 0; i < n; i++) { const q = ((i + 0.5) / n - 0.5) * (long ? w : l), c = i % 2 ? [206, 196, 180] : [182, 172, 156]; pave(x + (long ? q : 0), y + (long ? 0 : q), long ? w / n : w, long ? l : l / n, c, 0.1 + i * 0.1); } },
            pillar: () => b(0, 0, w, l, 2.4, [226, 222, 214], { kind: 'dome', rise: 0.2 }), statue: () => { b(0, 0, w, l, 0.6, [170, 170, 176]); b(0, 0, w * 0.5, l * 0.5, 2, [226, 226, 230], { kind: 'dome', rise: 0.4 }); },
            water: () => { b(0, 0, w + 0.5, l + 0.5, 0.35, [214, 214, 210]); pave(x, y, w, l, [84, 158, 196], 0.36); },
            plant: () => { b(0, 0, w, l, 0.6, [150, 92, 66]); b(0, 0, w * 1.3, l * 1.3, 1.4, GREEN, { kind: 'dome', rise: 0.4 }); },
            rug: () => { pave(x, y, w, l, cloth.map(v => v * 0.82), 0.05); pave(x, y, w - 0.5, l - 0.5, cloth.map(v => Math.min(255, v * 1.14)), 0.05); pave(x, y, w - 1, l - 1, cloth.map(v => v * 0.92), 0.05); },
            throne: () => { pave(x, y + 0.4, w * 2.4, l * 2.2, [150, 44, 50], 0.05); b(0, 0, w, l, 0.7, GOLD); b(0, -l * 0.4, w, l * 0.24, 2.2, GOLD); },
            light: () => { disc(x, y, w / 2, l / 2, [255, 226, 160], 1); glow(x, y, 5, '255,206,130', 0.55, 1); }, grave: () => { b(0, 0, w, l, 0.4, [150, 150, 154]); b(0, -l * 0.4, w * 0.8, 0.3, 1.2, [176, 176, 182]); },
            cage: () => { const n = 5; pave(x, y, w, l, [96, 94, 98], 0.05); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { b((i / n - 0.5) * w, s * l / 2, 0.14, 0.14, 1.9, [70, 72, 80]); b(s * w / 2, (i / n - 0.5) * l, 0.14, 0.14, 1.9, [70, 72, 80]); } }
        }[kind];
        if (make) make(); else b(0, 0, w, l, 0.7, [150, 122, 96]);
    }
    /**
     * job: { rooms: [{ name, box [x1, y1, x2, y2], has, things: [[kind, x, y, w, l]] }], doors: [[x, y, 1 = in a wall that runs north to south]], windows: [[x1, y1, x2, y2]],
     * cam, ... }, all in the plan's own metres. `has` are the words for what is in it; things given by their spot come first.
     */
    scenes.plan = (job) => {
        const rooms = job.rooms.map(r => [r.name, ...r.box, storyKind(r.name)]), inside = rooms.filter(r => r[5] !== 'out');
        const reach = (x, y) => inside.reduce((d, [, a, b, c, e]) => Math.min(d, Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - e))), 1e9);
        const out = (x, y, o, N) => {      // the ground round a house nobody described: dark, fading away from the walls
            const k = sm(16, 0, reach(x, y)), g = N.n(x * 0.9, y * 0.9) * 5 + N.fbm(x * 0.05, y * 0.05, 2) * 10;
            o.r = 14 + 26 * k + g * 0.7; o.g = 32 + 34 * k + g; o.b = 44 + 26 * k + g;
        };
        const over = (a) => {
            job.rooms.forEach((r, i) => {
                const [x1, y1, x2, y2] = r.box, w = x2 - x1, l = y2 - y1;
                if (rooms[i][5] === 'cor' && Math.max(w, l) > 6) a.pave((x1 + x2) / 2, (y1 + y2) / 2, w > l ? w - 1.6 : Math.min(1.8, w * 0.5), w > l ? Math.min(1.8, l * 0.5) : l - 1.6, [126, 48, 66], 0.05);
                const things = r.things && r.things.length ? r.things : r.has ? storySpots(r.has, w, l).map(([k, x, y, ww, ll]) => [k, x1 + x, y1 + y, ww, ll]) : [];
                for (const flat of [true, false]) for (const [k, x, y, ww, ll] of things) if (/rug|water/.test(k) === flat) storyThing(a, k, x + ww / 2, y + ll / 2, ww, ll, i + 3);
                if (rooms[i][5] !== 'out') a.glow((x1 + x2) / 2, (y1 + y2) / 2, Math.min(9, Math.max(w, l) * 0.6), '255,206,130', 0.16, 1);
            });
            for (const [x1, y1, x2, y2] of job.windows) a.box((x1 + x2) / 2, (y1 + y2) / 2, Math.max(0.6, x2 - x1), Math.max(0.6, y2 - y1), 2.3, [150, 206, 230], [120, 180, 210], { k: 1, bare: 1 });
        };
        const dress = (a) => { for (const [, x1, y1, x2, y2, k] of rooms) if (k === 'out') a.pave((x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1, [74, 112, 66], 0.02); };
        const floor = { rooms: inside, blocks: inside.map(r => r.slice(1, 5)), doors: job.doors, bare: true };
        return onGround(job, houseRelief({ floors: [floor], out, dress, over }, 0, job.cam));
    };
