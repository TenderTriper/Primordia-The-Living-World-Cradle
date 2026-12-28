
    // ── a small place: a village, an estate, a camp, a spot in the wild or rooms in the rock, with everything that lies in it at a spot of its own ──
    // what a place inside is drawn as: by its name, else by its sign on the map, else by the kind of place it lies in
    const SMALL_MODELS = [
        ['path', /\b(roads?|path|trail|crossroads|crossing|stairs?|steps|way)$/i], ['falls', /\b(water)?falls?\b|cascade/i], ['bath', /\bbaths?\b|hot spring|bathhouse|onsen/i], ['bridge', /\bbridge\b/i], ['pier', /ferr|landing|pier\b|\bdocks?\b|wharf|weirs|fishing|harbou?r|quay|\bboats?\b|moorings/i],
        ['pool', /tarn|pool|pond|spring|reservoir|cistern|\bwells?\b|\blakes?\b|fountain/i], ['pit', /\bpits?\b|\bcaves?\b|cavern|\bmines?\b|depths|\bhole\b|tunnel|sink|workings|chasm|cellar|catacomb|grotto|\bseam\b|quarry|undercroft/i],
        ['graves', /cemetery|graveyard|crypt|\bgraves?\b|barrow|\btombs?\b|mausoleum|burial/i], ['stone', /cairn|stones?\b|torii|\barch\b|memorial|obelisk|monolith|totem|statue|altar|\bseal\b|\bcross\b|pedestal/i],
        ['gate', /\bgates?\b|checkpoint|toll|border post|gatehouse/i], ['farm', /\bfarms?\b|\bbarns?\b|byre|granar|hatchery|stead\b|\bcoop\b|pasture|paddock/i], ['fields', /\bfields?\b|meadow|terraces?\b|vineyard|orchard|paddies/i],
        ['arena', /arena|colos+eum|coliseum/i], ['church', /church|temple|\bshrine\b|chapel|cathedral|sanctum|sanctuary|\bnave\b/i], ['castle', /castle|palace|citadel|\bkeep\b|fortress|bastion|stronghold/i],
        ['tower', /tower|\bwatch|lookout|perch|beacon|spire|lighthouse|eyr(ie|y)/i], ['ruin', /abandoned|\bruins?\b|derelict|burned|collapsed|\bempty\b|broken|foundations/i],
        ['inn', /\binn\b|tavern|hostel|\blodge|tea ?house|rest house|casino/i], ['yard', /\byard\b|barrack|garrison|training|muster|\bpens\b|stable|sparring|\bgrounds?\b|parade|stockade/i], ['mill', /\bmill\b|windmill/i], ['forge', /forge|smith|workshop|anvil|foundry|factor|\bworks\b|brewery|distiller|smokehouse|kiln/i],
        ['tree', /\bgreat tree|elder.?tree|\btree\b|\bpine\b|\boak\b/i], ['garden', /garden|\bpark\b/i], ['market', /market|square|plaza|bazaar|exchange|stalls?\b|forum/i],
        ['row', /\brow\b|\bstreets?\b|quarter\b|quarters\b|district|\blanes?\b|\balley\b|avenue|arcade|\btown\b/i], ['mansion', /manor|mansion|residence|estate|villa\b|city hall|\bhall of/i],
        ['camp', /\bcamp\b|\btents?\b|yurt|caravan/i], ['home', /\bhome\b|\bhut\b|cottage|cabin|(elder|healer|midwife|chief(tain)?|mayor|twins?|hunter|fisher)\S* house/i], ['store', /warehouse|storehouse|depot|\bstores?\b|\bsheds?\b|\bracks\b|customs/i],
        ['crag', /\bcliffs?\b|ledges?\b|ridge|slopes?\b|\brocks?\b|boulder|\bpeak\b|\bscar\b|gully|\bpass\b/i], ['grove', /grove|woods?\b|forest|thicket|glade|trees\b/i], ['path', /\broads?\b|\bpath\b|\btrail\b/i]
    ];
    const SMALL_SIGNS = { inn: 'inn', market: 'market', shop: 'row', forest: 'grove', mountain: 'crag', cave: 'pit', mine: 'pit', road: 'path', tower: 'tower', castle: 'castle', temple: 'church', ruin: 'ruin', port: 'store', farm: 'farm', camp: 'camp', arena: 'arena', manor: 'mansion' };
    const SMALL_ELSE = { village: 'hall', estate: 'wing', wild: 'glade', camp: 'camp' };
    // metres round each that nothing else stands on
    const SMALL_ROOM = {
        falls: 34, bath: 24, bridge: 18, pier: 20, pool: 26, pit: 24, graves: 30, stone: 16, gate: 18, farm: 30, fields: 32, arena: 40, church: 28, castle: 50, tower: 16, ruin: 28, yard: 34, mill: 20, forge: 24, tree: 22, garden: 28,
        market: 26, row: 30, mansion: 34, inn: 24, camp: 24, home: 18, store: 22, crag: 28, grove: 28, path: 14, wing: 24, glade: 22, hall: 22
    };
    // the rooms under the ground: what stands in one, by its name
    const UNDER_MODELS = [
        ['mouth', /mouth|entrance|\bgates?\b|\bdoors?\b|threshold|checkpoint/i], ['water', /water|pool|lake|river|spring|cistern|flood|tide|falls?\b|canal|well\b/i], ['tomb', /tomb|crypt|burial|mausole|ossuary|grave|coffin|sarcophag|barrow|dead/i],
        ['cells', /cells?\b|cage|prison|jail|dungeon|holding/i], ['seat', /throne|court\b|audience|council|chieftain|queen|king/i], ['altar', /altar|seal|shrine|ritual|temple|chapel|sanctum|trial|magus|pedestal|crystal|core\b/i],
        ['gold', /treasur|hoard|strongroom|\bvaults?\b|reliquary/i], ['stores', /stores?\b|cask|cellar|depot|\bshelves\b|archive|librar|ledger|armou?ry|stack/i], ['pit', /\bpits?\b|chasm|abyss|shaft|well\b|\bhole\b|depths/i],
        ['nest', /\bden\b|nest|lair|hatchery|burrow|roost|beast|dragon/i], ['forge', /forge|smith|workshop|works\b|furnace/i], ['roots', /garden|farm|grove|root|forest|moss|mushroom|fung/i], ['homes', /quarters?\b|houses?\b|barrack|town|village|market|arcade|bazaar|row\b|refuge|halt|camp/i],
        ['way', /tunnel|passage|corridor|walk\b|stair|\bway\b|trail|galler/i], ['hall', /./]
    ];
    const UNDER_ROOM = { mouth: 15, water: 26, tomb: 23, cells: 22, seat: 26, altar: 23, gold: 18, stores: 20, pit: 22, nest: 24, forge: 21, roots: 24, homes: 28, way: 15, hall: 24 };
    const SMALL_MAX = 24, SMALL_NAME = 9;       // places at most; how far under a building its name stands, in pixels
    /** The model a place inside is drawn as; k.as says it outright (set by hand in the list of a standard map). */
    const smallModel = (k, kind) => {
        const under = kind === 'under';
        if (k.as && Object.hasOwn(under ? UNDER_ROOM : SMALL_ROOM, k.as)) return k.as;
        return under ? wordKind(UNDER_MODELS, k.name) : wordKind(SMALL_MODELS, k.name) || SMALL_SIGNS[k.sign] || SMALL_ELSE[kind];
    };
    /** Spots for models of radius r, big ones first, each where score(x, y, r, model) is highest; the places of the list before those added later, which so never move them. */
    const smallSpots = (marks, taken, seed, reach, score) => {
        const out = [], order = [...marks].sort((p, q) => (p.k.added ? 1 : 0) - (q.k.added ? 1 : 0) || q.r - p.r);
        order.forEach((mark, i) => {
            const far = reach + (mark.k.added ? 14 * (i + 2) : 0);
            let best = null, most = -1e9;
            for (let t = 0; t < 900 && (t % 300 || !best); t++) {       // three hundred spots, and further out where none of them is free
                const [x, y0] = pol(h2(seed, mark.k.id * 7 + t, 1) * 360, Math.sqrt(h2(seed, mark.k.id * 7 + t, 2)) * far * (1 + 0.4 * Math.floor(t / 300))), y = y0 * 0.86;
                const gap = taken.length ? Math.min(...taken.map(s => Math.hypot(s[0] - x, (s[1] - y) / 0.9) - s[2] - mark.r)) : 40, s = gap < 9 ? null : score(x, y, mark, gap);
                if (s !== null && s > most) { most = s; best = [x, y]; }
            }
            if (!best) return;
            taken.push([...best, mark.r]);
            out.push({ ...mark, x: best[0], y: best[1] });
        });
        return out;
    };
    /** What the picture is made of, and what was added later: that changes nothing of the ground, the paths and the houses that are there. */
    const smallParts = (list) => { const own = list.filter(q => !q.k.added); return own.length ? [own, list.filter(q => q.k.added)] : [list, []]; };
    /** Paths that join points into a tree, each to the nearest one already joined, in a soft bend. joined: the points the tree has, its first one the start; it grows. */
    const smallPaths = (joined, points, seed, bent) => {
        const from = joined[0];
        return [...points].sort((p, q) => Math.hypot(p.x - from[0], p.y - from[1]) - Math.hypot(q.x - from[0], q.y - from[1])).map(q => {
            const to = joined.reduce((a, c) => (Math.hypot(c[0] - q.x, c[1] - q.y) < Math.hypot(a[0] - q.x, a[1] - q.y) ? c : a)), dx = q.x - to[0], dy = q.y - to[1], b = (h2(seed, q.k.id, 8) - 0.5) * bent;
            const at = (t) => [to[0] + dx * t - dy * b * 4 * t * (1 - t), to[1] + dy * t + dx * b * 4 * t * (1 - t)];
            joined.push(at(0.5), [q.x, q.y]);
            return Array.from({ length: 9 }, (_, i) => at(i / 8));
        });
    };
    const smallNames = (things, HS) => things.map(q => [q.k.name, q.x, q.y + q.r * 0.6, HS(q.x, q.y), SMALL_NAME, 'name', 0, q.k.id]);
    /** What the card shows of it: everything with some land round it, at least `least` metres across; on a phone a little closer. */
    const smallViews = (things, round, least) => {
        if (!things.length) return { view: { x: 0, y: 0, w: least, h: least * 0.75 }, phone: { x: 0, y: 0, w: least * 0.8, h: least * 0.8 } };
        const side = (at, d) => { const a = Math.min(...things.map(q => q[at] - q.r)), b = Math.max(...things.map(q => q[at] + q.r)); return [(a + b) / 2, b - a + d]; };
        const box = (d, w, h) => { const [x, bw] = side('x', 2 * d), [y, bh] = side('y', 2 * d); return { x, y: y + 4, w: Math.max(w, bw), h: Math.max(h, bh) }; };
        return { view: box(round, least, least * 0.72), phone: box(round * 0.6, least * 0.72, least * 0.72) };
    };

    /** The views of the places that were there first, unless one that was added lies outside of them. */
    const smallSeen = (things, round, least, water = []) => {
        const [own, more] = smallParts(things), V = smallViews([...own, ...water], round, least), v = V.view;
        return more.some(q => Math.abs(q.x - v.x) > v.w / 2 - q.r || Math.abs(q.y - v.y) > v.h / 2 - q.r) ? smallViews([...things, ...water], round, least) : V;
    };

    /** town: as townLayout, with small ('village', 'estate', 'wild', 'camp' or 'under'), its own sign, and kids [{ id, name, sign, as, added }]; ground: snow, sand, waste (bare red earth), woods, swamp, river, rift (a chasm), sea (degrees), isle, sky (an isle in the air), stars (an isle in the night between the worlds), deep (an isle on the bottom of the sea), tree (a tree as high as a hill, in the middle; on an estate it is the house), hill, wall, town (1: a small town, 2: a city), poor, ruins (nobody lives there any more), graves. */
    function smallLayout(town) {
        const kids = [...town.kids].sort((p, q) => (p.added ? 1 : 0) - (q.added ? 1 : 0)).slice(0, SMALL_MAX), base = kids.filter(k => !k.added).length || kids.length;
        const seed = hash(town.name) % 9973 || 5, big = town.small === 'village' ? (town.ground || {}).town || 0 : 0, R0 = 52 + 40 * Math.sqrt(base) + big * 46;
        const marks = kids.map(k => { const m = smallModel(k, town.small); return { k, m, r: (town.small === 'under' ? UNDER_ROOM : SMALL_ROOM)[m] }; });
        return town.small === 'under' ? smallUnder(town, marks, seed, R0) : smallOpen(town, marks, seed, R0);
    }

    function smallOpen(town, marks, seed, R0) {
        const N = noise(seed), g = town.ground || {}, kind = town.small, wild = kind === 'wild', estate = kind === 'estate', camp = kind === 'camp';
        const [own] = smallParts(marks);
        const big = kind === 'village' ? g.town || 0 : 0, sea = g.sea !== undefined || !!g.isle, wet = sea || g.river || g.rift || own.some(q => ['pier', 'bridge', 'falls'].includes(q.m)), wa = g.sea !== undefined ? g.sea : [90, 60, 120, 0, 180][Math.floor(h2(seed, 1, 3) * 5)], [wx, wy] = pol(wa, 1);
        // how far a point is from the water: a river passes by, the sea takes one side
        const shore = (x, y) => { if (!wet) return 1e9; if (g.isle) return R0 * 1.22 + 26 - Math.hypot(x, y / 0.86) + N.fbm(x * 0.014, y * 0.014, 3) * 70; const d = R0 * 0.8 - (x * wx + y * wy) + (N.fbm((x * wy - y * wx) * 0.012 + 3, 5, 2) - 0.5) * 46; return sea ? d : Math.max(d, -d - 30); };
        const HS = (x, y) => 2.5 + (g.hill ? 16 * N.fbm(x * 0.008 + 7, y * 0.008, 2) + 10 * sm(R0, R0 * 0.2, Math.hypot(x, y)) : 3 * N.fbm(x * 0.01, y * 0.01, 2)), dry = (x, y, r) => shore(x, y) > r * 0.7 + 4;
        // an estate has its house in the middle, a camp its fire; the big things of a village stand further in than the rest
        const heart = { temple: 'church', castle: 'castle', arena: 'arena', school: 'quad' }[town.sign] || 'mansion', middle = g.tree ? 62 : estate && !own.some(q => q.m === 'mansion' || q.m === 'castle' || q.m === heart) ? { church: 34, castle: 50, arena: 46, quad: 42 }[heart] || 34 : camp ? 12 : 0, taken = middle ? [[0, 0, middle]] : [];
        const lived = g.tree && estate, top = g.tree && !lived ? marks.find(q => q.m === 'castle') : null;       // a tree that is a house has its places inside; a town's has the palace in its crown
        const things = smallSpots(lived ? [] : marks.filter(q => q !== top), taken, seed, R0 + 22, (x, y, { m, r, k }, gap) => {
            const d = shore(x, y);
            if (wet && m === 'pier' ? Math.abs(d - 7) > 3 : wet && !sea && m === 'bridge' ? Math.abs(d + 15) > 9 : wet && m === 'falls' ? d < 4 || d > 30 : !dry(x, y, r)) return null;
            const rr = Math.hypot(x, y);
            return Math.min(gap, 46) * 0.05 - (['castle', 'mansion', 'market', 'wing'].includes(m) ? rr * 0.02 : m === 'gate' ? -rr * 0.03 : Math.abs(rr - R0 * 0.72) * 0.012) + h2(k.id, Math.round(x), Math.round(y)) * 0.01;
        });
        if (top) things.push({ ...top, x: 0, y: 0, r: 62 });
        if (lived) marks.forEach((q, i) => things.push({ ...q, x: 0, y: 34 - i * 38, r: 12 }));
        const [first, later] = smallParts(things), mean = (at) => first.reduce((s, q) => s + q[at], 0) / first.length, centre = middle ? [0, middle * 0.9] : first.length ? [mean('x'), mean('y')] : [0, 0];
        const leads = first.find(q => q.m === 'gate'), out = leads ? angd(leads.x, leads.y) : sea && town.sign === 'road' ? wa + 84 + h2(seed, 4, 4) * 12 : wet ? wa + 165 + h2(seed, 4, 4) * 30 : [100, 80, 200, 340][Math.floor(h2(seed, 4, 5) * 4)], away = pol(out, 620);
        const entry = leads ? [away, [leads.x, leads.y], centre] : [away, [away[0] * 0.4 + 14, away[1] * 0.4 - 10], centre], joined = [centre], stops = Array.from({ length: big * 7 }, (_, i) => { const [x, y] = pol(i * 360 / (big * 7) + h2(seed, i, 41) * 30, R0 * (0.5 + 0.55 * h2(seed, i, 42))); return { x, y: y * 0.86, k: { id: 9000 + i } }; }).filter(q => dry(q.x, q.y, 12));
        const lanes = smallPaths(joined, [...first.filter(q => q !== leads), ...stops], seed, 0.5), side = smallPaths(joined, later, seed, 0.5);
        const through = town.sign === 'road' ? [[centre, [-away[0] * 0.4 - 10, -away[1] * 0.4 + 14], [-away[0], -away[1]]]] : [];        // a road goes on
        const ways = [...(g.isle && !leads ? [] : [entry]), ...through, ...lanes], near = (list, x, y) => Math.min(1e9, ...list.map(P => lineDist(x, y, P))), nearLane = (x, y) => Math.min(near(ways, x, y), near(side, x, y));
        const set = (o, c) => { o.r = c[0]; o.g = c[1]; o.b = c[2]; }, RW = R0 + 34;
        const ground = (x, y, o) => {
            const s = shore(x, y);
            if (s < 0 && g.rift) { const d = sm(0, -26, s), n = N.fbm(x * 0.05, y * 0.05, 2) * 14; set(o, [96 - d * 82 + n, 84 - d * 74 + n, 80 - d * 66 + n]); o.z = -2 - d * 10; return; }        // a chasm, dark at the bottom
            if (s < 0 && g.deep) {      // the bottom of the sea; what stands there lies under a dome of light
                const n = N.fbm(x * 0.02, y * 0.03, 3), e = sm(-9, -2, s); set(o, [16 + n * 20 + e * 130, 50 + n * 34 + e * 160, 84 + n * 44 + e * 156]); o.z = -3 + e * 4; return;
            }
            if (s < 0 && (g.sky || g.stars)) {       // it hangs in the air: rock under its edge, then the sky and the clouds below, or the stars
                const n = N.fbm(x * 0.03, y * 0.05, 3), c = sm(-0.02, 0.2, N.fbm(x * 0.009 + 5, y * 0.016, 4)), e = sm(-15 - n * 14, -19 - n * 14, s);
                const i = Math.floor(x / 13), j = Math.floor(y / 13), b = h2(i, j, seed + 71), d = Math.hypot(x - (i + 0.2 + 0.6 * h2(i, j, 72)) * 13, y - (j + 0.2 + 0.6 * h2(i, j, 73)) * 13), star = b > 0.45 ? sm(0.7 + b * 1.1, 0.25, d) * (0.45 + 0.55 * b) : 0;
                set(o, e < 0.5 ? [138 + n * 60 + s * 3, 124 + n * 54 + s * 3, 116 + n * 50 + s * 2.6] : g.stars ? [22 + c * 46 + star * 210, 24 + c * 28 + star * 200, 58 + c * 62 + star * 170] : [104 + c * 134, 152 + c * 92, 206 + c * 44]); o.z = e < 0.5 ? s * 0.6 : -12; return;
            }
            if (s < 0) { paintIn.water(o, x, y, N, sea ? 0.35 + 0.5 * sm(0, -120, s) : 0.35); o.z = -1.5; if (s > -3) set(o, [206, 224, 222]); return; }
            const t = 0.4 + N.fbm(x * 0.012, y * 0.012, 3), far = Math.hypot(x, y);
            o.z = HS(x, y) - 0.5;
            if (g.snow) set(o, [212 + t * 28, 220 + t * 24, 234 + t * 14]);
            else if (g.sand) paintIn.grass(o, x, y, N, [200, 174, 122]);
            else if (g.waste) paintIn.grass(o, x, y, N, [150, 116, 88]);
            else if (g.deep) paintIn.grass(o, x, y, N, [118, 152, 158]);
            else if (g.swamp) { paintIn.grass(o, x, y, N, [96, 108, 70]); if (N.fbm(x * 0.02 + 9, y * 0.02, 2) < -0.2 && nearLane(x, y) > 7) { paintIn.water(o, x, y, N, 0.1); o.z -= 0.8; } }
            else paintIn.grass(o, x, y, N, wild || g.woods ? [92, 124, 70] : [112, 146, 82]);
            if (kind === 'village' && !g.snow && !g.sand && !g.waste && !g.swamp && !g.woods && far > R0 + 34 + big * 16 && N.fbm(x * 0.007 + 40, y * 0.007, 2) > 0.02) paintIn.fields(o, x, y, N, [116, 148, 82], 54);
            if (s < 9 && !g.snow) { const q = 1 - s / 9; o.r += (206 - o.r) * q; o.g += (192 - o.g) * q; o.b += (150 - o.b) * q; }
        };
        const build = (k) => {
            const pick = (list, i) => list[(seed + i) % list.length], roofs = (r, w) => ({ r: [r], w }), a = k.a, rock = { base: 0, kind: 'flat', bare: 1, k: 1 };
            const W = g.snow ? [196, 190, 188] : [226, 212, 186], PATH = g.snow ? [186, 184, 188] : g.sand ? [222, 200, 156] : g.waste ? [184, 152, 118] : [196, 172, 128], wood = [132, 104, 84], GREY = [150, 146, 140], DARK = [112, 108, 104];
            const R = g.snow ? [232, 238, 246] : pick([[160, 84, 58], [148, 108, 70], [96, 116, 150], [120, 92, 74]], 1), HOMES = g.poor ? MAP_ROOFS.shack : g.snow ? MAP_ROOFS.snow : g.sand || g.waste ? MAP_ROOFS.sand : MAP_ROOFS[pick(['brown', 'clay'], 0)], steep = { steep: g.snow ? 0.6 : 0.45, hip: 0.2 };
            const YARD = g.snow ? { green: [214, 222, 232], hedge: [188, 202, 216], trees: [[226, 234, 242], [206, 220, 232]] } : {};
            const LEAF = g.snow ? [[226, 234, 242], [206, 220, 232]] : g.deep ? [[214, 112, 122], [238, 160, 118], [150, 120, 190], [92, 176, 172]] : MAP_LEAVES, tent = (x, y, r, i) => k.tower(x, y, r, 2, [206, 190, 160], pick([[214, 198, 166], [196, 172, 134], [176, 92, 74]], i), r * 1.3);
            const cottage = (x, y, i, w = 15) => k.B(x, y, w, w * 0.76, 7, HOMES.r[(seed + i) % HOMES.r.length], HOMES.w, { rot: (h2(seed, i, 3) - 0.5) * 0.5, kind: 'gable', rise: w * 0.3 }), rocks = (x, y, n, r, h) => {
                for (let i = 0; i < n; i++) { const [p, q] = pol(i * 360 / n + seed % 90, r), s = 7 + h2(seed, i, 6) * 6; k.B(x + p, y + q * 0.7, s, s * 0.8, h * (0.5 + h2(seed, i, 7)), g.snow ? [222, 230, 240] : GREY, DARK, { ...rock, rot: i }); }
            };
            if (g.wall) {       // round a village a palisade, round a town or a stronghold a wall of stone; open where the road leaves
                const stone = big || estate, run = [], close = () => { if (run.length > 1) { if (stone) k.wall(run.splice(0), 7, 13, g.sand ? [214, 192, 152] : [188, 182, 172], g.sand ? [176, 152, 114] : [146, 140, 132], { every: 74, r: 6, up: 7, roof: g.snow ? R : [96, 104, 124] }); else k.wall(run.splice(0), 4, 9, [150, 120, 90], [118, 92, 68], { every: 900, r: 3, up: 2, roof: wood }); } run.length = 0; };
                for (let d = 0; d <= 360; d += 5) { const p = pol(out + 6 + d * 348 / 360, RW), q = [p[0], p[1] * 0.9]; if (shore(...q) > 6) run.push(q); else close(); }
                close();
            }
            for (const P of g.isle && !leads ? [] : [entry, ...through]) k.street(P, wild && !through.length ? 4.5 : 7, PATH, HS);
            for (const P of [...lanes, ...side]) k.street(P, wild ? 3.4 : 5, PATH, HS);
            if (estate && middle && !lived) {
                a.disc(0, middle - 8, 30, 16, PATH);
                if (heart === 'church') k.church(0, -6, 34, [240, 234, 224], g.snow ? R : [92, 116, 156]); else if (heart === 'castle') k.castle(0, -4, 40, { roof: g.snow ? R : [84, 100, 138], wall: [230, 224, 214] });
                else if (heart === 'arena') k.arena(0, -2, 42, 35, 17); else if (heart === 'quad') k.quad(0, -4, 34, g.snow ? MAP_ROOFS.snow : MAP_ROOFS.slate); else k.manor(0, -6, 30, roofs(R, [240, 234, 222]), YARD);
            }
            if (camp) { a.disc(0, 0, 9, 7, [92, 78, 66]); a.glow(0, 0, 12, '255,150,70', 0.7, 3); }
            const M = {
                falls: (x, y) => {      // rock with water coming down in the middle
                    for (let i = 0; i < 7; i++) { const e = Math.abs(i - 3), wetHere = i === 3; k.B(x - 21 + i * 7, y - 14 + e * 3, 9, 11, 24 - e * 4, wetHere ? [190, 222, 236] : GREY, wetHere ? [206, 232, 242] : DARK, { ...rock, rot: wetHere ? 0 : i }); }
                    a.disc(x, y + 5, 17, 10, [104, 176, 200]);
                },
                bath: (x, y) => { a.disc(x - 3, y + 5, 16, 10, [176, 170, 160]); a.disc(x - 3, y + 5, 13, 8, [120, 190, 206]); k.shed(x + 8, y - 11, 24, 12, 8, roofs(R, W)); for (const p of [-9, 0, 7]) a.glow(x + p, y + 3, 9, '240,248,255', 0.35, 6); },
                bridge: (x, y) => a.road(sea && town.sign === 'road' ? [[x + wy * 30, y - wx * 30], [x - wy * 30, y + wx * 30]] : [[x - wx * 30, y - wy * 30], [x + wx * 30, y + wy * 30]], 8, [176, 164, 146], { z: 5, side: [120, 112, 100] }),
                pier: (x, y) => { a.road([[x - wx * 8, y - wy * 8], [x + wx * 24, y + wy * 24]], 5, [150, 118, 84], { z: 3, side: [110, 84, 60] }); k.boat(x + wx * 18 - wy * 8, y + wy * 18 + wx * 8, 13, wa); k.shed(x - wx * 20, y - wy * 20, 18, 11, 7, roofs(wood, [190, 168, 138])); },
                pool: (x, y) => { a.disc(x, y, 21, 14, g.snow ? [170, 206, 226] : [86, 158, 186]); a.disc(x - 3, y - 2, 13, 8, g.snow ? [190, 220, 236] : [104, 176, 200]); },
                pit: (x, y) => { rocks(x, y - 5, 9, 16, 11); a.disc(x, y + 2, 13, 9, [84, 74, 66]); a.disc(x, y + 1, 9, 6, [30, 26, 28]); },
                graves: (x, y) => k.graves(x, y, 46, 34),
                stone: (x, y) => { a.disc(x, y, 12, 9, PATH); k.B(x, y, 5, 4, 17, [188, 186, 182], [146, 144, 142], { ...rock, rot: 0.2 }); for (let i = 0; i < 6; i++) { const [p, q] = pol(i * 60, 11); k.B(x + p, y + q * 0.75, 3, 3, 4, GREY, DARK, rock); } },
                gate: (x, y) => { k.gate(x, y, angd(x, y), 11, 15, R, W); k.shed(x - 15, y + 9, 13, 9, 6, roofs(wood, W)); },
                farm: (x, y) => { a.disc(x, y + 5, 26, 17, g.snow ? [222, 226, 232] : [176, 152, 96]); k.shed(x - 6, y - 8, 26, 15, 11, roofs([164, 66, 54], [200, 170, 140])); cottage(x + 17, y + 7, 4, 13); },
                fields: (x, y) => { for (let i = -3; i < 4; i++) a.road([[x - 22, y + i * 6], [x + 22, y + i * 6]], 3.6, g.snow ? [204, 212, 222] : i % 2 ? [176, 164, 84] : [128, 158, 76]); },
                arena: (x, y) => k.arena(x, y, 36, 30, 15), church: (x, y) => k.church(x, y, 22, [240, 234, 224], g.snow ? R : [92, 116, 156]), castle: (x, y) => k.castle(x, y, 38, { roof: g.snow ? R : [84, 100, 138], wall: [230, 224, 214] }),
                tower: (x, y) => {
                    if (!g.ruins) { k.tower(x, y, 7, 30, [196, 188, 176], g.snow ? R : [96, 84, 88]); return; }
                    // it fell in the middle: a stump with a torn edge, and its stones around it
                    for (let i = 0; i < 12; i++) { const [p, q] = pol(i * 30, 8); k.B(x + p, y + q * 0.86, 4.8, 4.2, 9 + 9 * h2(seed, i, Math.round(x) + 61), [176, 168, 156], [128, 120, 110], rock); }
                    for (let i = 0; i < 11; i++) { const [p, q] = pol(i * 137.5, 14 + 9 * h2(seed, i, Math.round(y) + 62)), w = 2 + 2.4 * h2(seed, i, 63); k.B(x + p, y + q * 0.8, w, w * 0.8, 1.4 + 2 * h2(seed, i, 64), [168, 160, 148], [120, 112, 104], rock); }
                },
                ruin: (x, y) => k.manor(x, y, 20, roofs([92, 88, 88], [160, 152, 142]), { ...YARD, green: g.snow ? [206, 214, 224] : [112, 122, 82], ruin: 1 }),
                yard: (x, y) => k.yard(x, y, 50, 38, roofs(R, W)), mill: (x, y) => k.mill(x, y, 8),
                forge: (x, y) => { k.shed(x - 7, y - 4, 22, 14, 9, roofs(g.snow ? R : [110, 112, 122], [180, 156, 130])); a.glow(x + 2, y + 6, 8, '255,150,70', 0.6, 10); k.shed(x + 13, y + 8, 14, 10, 7, roofs(wood, [190, 168, 138])); },
                tree: (x, y) => { a.tree(x, y, 17, LEAF[0]); a.disc(x, y + 15, 9, 4, PATH); },
                garden: (x, y) => { if (g.snow) for (let i = 0; i < 9; i++) { const [p, q] = pol(i * 40, 13 + (i % 3) * 5); a.tree(x + p, y + q * 0.75, 4.6, LEAF[i % 2], 1); } else k.park(x, y, 25, 19); },
                market: (x, y) => k.market(x, y, 22), row: (x, y) => { for (let i = -2; i < 3; i++) for (const s of [-1, 1]) k.B(x + i * 12, y + s * 10, 11, 9.5, 7 + h2(seed, i, s) * 3, HOMES.r[(i + s + seed + 9) % HOMES.r.length], HOMES.w, { kind: 'gable', axis: 'y', rise: 4 }); a.road([[x - 30, y], [x + 30, y]], 5, PATH); },
                mansion: (x, y) => k.manor(x, y, 26, roofs(R, [240, 234, 222]), YARD), inn: (x, y) => { k.hall(x, y, 16, roofs(R, [234, 216, 182])); a.glow(x + 9, y + 9, 6, '255,200,110', 0.6, 8); }, camp: (x, y) => [[-11, -5, 7], [10, -7, 6], [1, 9, 7]].forEach(([p, q, r], i) => tent(x + p, y + q, r, i)),
                home: (x, y, i) => { cottage(x, y - 2, i, 18); a.disc(x + 11, y + 8, 6, 4, g.snow ? [204, 212, 222] : [128, 158, 76]); }, store: (x, y) => { k.shed(x, y - 5, 30, 14, 10, roofs(wood, [190, 168, 138])); for (const p of [-9, -3, 8]) k.B(x + p, y + 9, 4, 4, 4, [170, 134, 92], [136, 104, 70], rock); },
                crag: (x, y) => { rocks(x, y, 7, 13, 22); rocks(x, y + 3, 4, 5, 12); }, grove: (x, y) => { for (let i = 0; i < 26; i++) { const [p, q] = pol(i * 137.5, 5 + Math.sqrt(i) * 4.6); a.tree(x + p, y + q * 0.8, 5 + h2(i, seed, 2) * 2, LEAF[i % LEAF.length], g.snow || i % 4 === 0); } },
                path: (x, y) => { a.disc(x, y, 8, 6, PATH); k.B(x + 4, y - 3, 1.6, 1.6, 10, wood, wood, rock); k.B(x + 4, y - 3, 8, 1.4, 2.6, [176, 142, 100], wood, { ...rock, base: 7.5 }); },
                wing: (x, y, i) => k.hall(x, y, 17, roofs(R, [240, 234, 222])), glade: (x, y) => { a.disc(x, y, 15, 11, g.snow ? [226, 232, 242] : g.sand ? [212, 188, 140] : g.waste ? [172, 138, 106] : [136, 164, 92]); if (!g.snow && !g.sand && !g.waste) for (let i = 0; i < 16; i++) { const [p, q] = pol(i * 137.5, 3 + Math.sqrt(i) * 2.8); a.disc(x + p, y + q * 0.75, 0.9, 0.8, [[240, 226, 150], [226, 160, 176], [236, 236, 240]][i % 3]); } },
                hall: (x, y) => k.hall(x, y, 16, roofs(R, W))
            };
            things.forEach((q, i) => { if (!lived && (!top || q.k !== top.k)) M[q.m](q.x, q.y, i); });
            if (g.tree) {       // roots, then branches in rings, each higher and narrower, with homes and lights on them; at the top the palace, where the place has one
                const BARK = [150, 116, 84], DIM = [112, 84, 62], RINGS = [[56, 10], [46, 30], [35, 50], [24, 70], [13, 86]];
                for (let i = 0; i < 9; i++) { const [p, q] = pol(i * 40 + seed % 40, 52); k.B(p, q * 0.84 - 4, 44, 9, 5, BARK, DIM, { rot: (i * 40 + seed % 40) * Math.PI / 180, kind: 'hip', rise: 5, k: 1 }); }
                RINGS.forEach(([r, z], t) => {
                    k.B(0, -4, r * 1.9, r * 1.62, z, BARK, DIM, { kind: 'cone', rise: 5, k: 1 });
                    const n = Math.round(r * 0.42) + 3;
                    for (let i = 0; i < n; i++) {
                        const [p, q] = pol((i + t * 0.37) * 360 / n, r), w = 17 + 6 * h2(seed, i, 71 + t), c = LEAF[(i + t) % LEAF.length], open = q > 0 && (i + t) % 3 === 0;
                        if (open && !lived) { k.B(p * 0.86, q * 0.72 - 4, 9, 7, 5, HOMES.r[i % HOMES.r.length], HOMES.w, { base: z + 1, kind: 'gable', rise: 3 }); a.glow(p * 0.86, q * 0.72, 6, '255,214,130', 0.8, z + 6); } else k.B(p, q * 0.86 - 4, w, w * 0.86, 2, c, DIM, { base: z - 3, kind: 'dome', rise: w * 0.5, k: 1 });
                        if (open && lived) a.glow(p * 0.8, q * 0.72 + 2, 6, '255,214,130', 0.9, z);
                    }
                });
                if (top) { const W = [240, 236, 224], C = [214, 176, 92]; k.B(0, -4, 17, 12, 14, C, W, { base: 88, kind: 'hip', rise: 6 }); for (const [x, y, h] of [[-9, 1, 20], [9, 1, 20], [0, -8, 32], [-6, -8, 24], [6, -8, 24]]) k.tower(x, y, 2.6, h, W, C, 9, { base: 88 }); a.glow(0, 3, 12, '255,226,150', 0.7, 100); }
            }
            const onWall = (x, y) => g.wall && Math.abs(Math.hypot(x, y / 0.9) - RW) < 12, homes = [], free = (list, x, y, m) => list.every(s => Math.hypot(s.x - x, s.y - y) > s.r + m), clear = (x, y, m, list) => !(middle && Math.hypot(x, y) < middle + m) && free(list, x, y, m), most = kind === 'village' ? (12 + R0 * 0.2) * (g.ruins ? 0.7 : (1 + big * 1.6) * (g.poor ? 1.7 : 1)) : camp ? 9 : 0;
            for (let t = 0; t < 700 * (1 + big * 3) && homes.length < most; t++) {       // homes along the paths, each turned to its own
                const [x, y] = pol(h2(seed, t, 31) * 360, 14 + Math.sqrt(h2(seed, t, 32)) * (R0 + (camp ? 0 : 22 + big * 10))), d = near(ways, x, y);
                if (d < 10 || d > 30 + big * 4 || !dry(x, y, 9) || onWall(x, y) || homes.some(q => Math.hypot(q[0] - x, q[1] - y) < (g.poor ? 14 : big ? 17 : 19)) || !clear(x, y, 8, first)) continue;
                homes.push([x, y]);
                if (near(side, x, y) < 10 || !free(later, x, y, 8)) continue;          // it made room for a place that was added
                if (camp) { tent(x, y, 6, t); continue; }
                let turn = 0, least = 1e9;
                for (const P of ways) for (let i = 1; i < P.length; i++) { const e = lineDist(x, y, [P[i - 1], P[i]]); if (e < least) { least = e; turn = Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]); } }
                if (g.graves) { for (let i = 0; i < 6; i++) k.B(x + (i % 3) * 6 - 6, y + (i > 2 ? 4 : -4), 2.4, 1.2, 3 + 1.5 * h2(seed, t, i + 60), [176, 172, 166], [120, 116, 112], rock); continue; }
                if (g.ruins) { for (const [p, q, l, m] of [[-5, 0, 2, 9], [5, 0.5, 2, 8], [0, -4.5, 11, 2], [2, 4.5, 5, 2]]) k.B(x + p, y + q, l, m, 2 + 5 * h2(seed, t, Math.round(p + 60)), g.snow ? [176, 178, 184] : [112, 104, 98], g.snow ? [122, 124, 132] : [76, 70, 68], rock); a.disc(x, y, 6, 4.5, [84, 76, 72]); continue; }
                k.house(x, y, 14, 10.5, 6.5, turn + (h2(seed, t, 33) - 0.5) * 0.3, HOMES, steep);
            }
            const dens = g.sand || g.waste ? 0.3 : g.woods ? -0.22 : wild ? 0.02 : 0.1;       // the noise lies between -0.5 and 0.5
            k.woods((x, y) => shore(x, y) > 10 && nearLane(x, y) > 8 && clear(x, y, 3, things) && homes.every(q => Math.hypot(q[0] - x, q[1] - y) > 13) && (wild || g.woods || Math.hypot(x, y) > R0 * 0.75) && !onWall(x, y)
                && N.fbm(x * 0.012 + seed, y * 0.012, 2) > dens, 12, g.sand ? 0.3 : 0.72, 5.4, LEAF, g.snow ? 1 : 0.3, 2 * R0 + 120);
        };
        return { names: smallNames(things, HS), ...smallSeen(things, wild || estate ? 40 : 48, big ? R0 * 2.3 : 230, [...(wet && !g.isle ? [{ x: wx * R0 * 0.8, y: wy * R0 * 0.8, r: 8 }] : []), ...(g.isle ? [{ x: 0, y: 0, r: R0 * 1.1 }] : []), ...(middle ? [{ x: 0, y: 0, r: middle }] : [])]), relief: (cam) => townRelief({ seed, over: 60, slope: 0.12, ground, build }, cam) };
    }

    /** Rooms under the ground, seen from above with the rock taken off: hewn ones in a tomb or a vault, natural ones in a cave. */
    function smallUnder(town, marks, seed, R0) {
        R0 *= 0.8;
        const N = noise(seed), raw = town.sign === 'cave' || /\bcaves?\b|cavern|grotto|\bden\b|\bmines?\b|hollow|\bpits?\b|nest|burrow|tunnels?|chasm|lair/i.test(town.name), ice = (town.ground || {}).snow, high = 9;
        const things = smallSpots(marks, [], seed, R0 * 0.86, (x, y, { m, r }, gap) => (Math.min(gap, 30) * 0.05 - (m === 'mouth' ? Math.hypot(x, y - R0 * 0.8) : ['seat', 'altar', 'tomb', 'gold'].includes(m) ? Math.hypot(x, y + R0 * 0.55) * 0.5 : Math.hypot(x, y)) * 0.02));
        const [own, later] = smallParts(things), first = [...own].sort((p, q) => (q.m === 'mouth') - (p.m === 'mouth') || q.y - p.y)[0], start = first ? [first.x, first.y] : [0, 0], joined = [start];
        const ways = [[[start[0] + 10, R0 * 2.4], [start[0] + 4, start[1] + 40], start], ...[own.filter(q => q !== first), later].flatMap(list => smallPaths(joined, list, seed, raw ? 0.7 : 0.16))];
        // how far a point is outside of the nearest room or way: worked out every one and a half metres, and between those by their mean (every pixel asks)
        const far = (x, y) => {
            const shift = raw ? N.fbm(x * 0.05, y * 0.05, 2) * 15 - 2 : 0;
            let d = Math.min(...ways.map(P => lineDist(x, y, P))) - (raw ? 4.5 : 3.6) + shift * 0.3;
            for (const q of things) {
                const u = Math.abs(x - q.x), v = Math.abs(y - q.y);
                d = Math.min(d, raw ? Math.hypot(u, v / 0.82) - q.r * 0.92 + shift : Math.hypot(Math.max(0, u - q.r * 0.86 + 4), Math.max(0, v - q.r * 0.7 + 4)) - 4);
            }
            return d;
        };
        const STEP = 1.5, SIDE = Math.ceil((R0 * 2.6 + 60) / STEP), grid = new Float32Array((2 * SIDE + 1) ** 2).fill(NaN);
        const spot = (i, j) => { const q = (j + SIDE) * (2 * SIDE + 1) + i + SIDE; if (Number.isNaN(grid[q])) grid[q] = far(i * STEP, j * STEP); return grid[q]; };
        const edge = (x, y) => {
            const u = x / STEP, v = y / STEP, i = Math.floor(u), j = Math.floor(v);
            if (i < -SIDE || j < -SIDE || i >= SIDE || j >= SIDE) return 1e3;
            return mix(mix(spot(i, j), spot(i + 1, j), u - i), mix(spot(i, j + 1), spot(i + 1, j + 1), u - i), v - j);
        };
        const FLOOR = ice ? [190, 208, 224] : raw ? [158, 134, 106] : [178, 168, 156], ROCK = ice ? [92, 112, 136] : raw ? [78, 66, 58] : [72, 68, 74];
        const ground = (x, y, o) => {
            const d = edge(x, y);
            if (d < 0) { if (raw) paintIn.grass(o, x, y, N, FLOOR); else paintIn.pave(o, x, y, N, FLOOR); o.z = 1; const k = 0.8 + 0.2 * sm(0, -10, d); o.r *= k; o.g *= k; o.b *= k; return; }
            const t = N.fbm(x * 0.05 + 3, y * 0.05, 3), k = (1.12 - 0.62 * sm(2, 46, d)) * (0.95 + t * 0.7);       // the rock, darker the further from a room
            o.r = ROCK[0] * k; o.g = ROCK[1] * k; o.b = ROCK[2] * k;
            o.z = 1 + high * sm(0, 1.6, d) + t * 3 * sm(4, 20, d);
            if (d < 8) { o.s = 1; o.sr = ROCK[0] * 1.5; o.sg = ROCK[1] * 1.45; o.sb = ROCK[2] * 1.4; }        // its wall
        };
        const build = (k) => {
            const a = k.a, plain = { kind: 'flat', bare: 1, k: 1 }, STONE = ice ? [206, 222, 236] : [188, 182, 174], SHADE = ice ? [150, 172, 194] : [130, 124, 118], wood = [150, 114, 78], dark = [104, 78, 54];
            const block = (x, y, w, h, z, c = STONE, s = SHADE, ex = {}) => k.B(x, y, w, h, z, c, s, { ...plain, ...ex }), fire = (x, y, z = 6, r = 8) => a.glow(x, y, r, '255,170,90', 0.55, z), pillars = (x, y, r) => { for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) block(x + p * r * 0.52, y + q * r * 0.36, 3.4, 3.4, 8); };
            const around = (n, r, fn) => { for (let i = 0; i < n; i++) { const [p, q] = pol(i * 360 / n + seed % 60, r); fn(p, q * 0.72, i); } };
            const M = {
                mouth: (x, y) => { a.glow(start[0] + 5, start[1] + 26, 20, '225,240,255', 0.5); for (const s of [-1, 1]) block(x + s * 7, y + 6, 3, 4, 9); },
                water: (x, y, r) => { a.disc(x, y, r * 0.6, r * 0.42, [44, 96, 118]); a.disc(x - 2, y - 1, r * 0.4, r * 0.26, [62, 126, 146]); },
                tomb: (x, y, r) => { block(x, y, 9, 15, 4.5); block(x, y - 0.5, 6, 12, 6, [214, 208, 198], SHADE); if (r) for (const s of [-1, 1]) block(x + s * r * 0.55, y, 5, 10, 3.4); },
                cells: (x, y) => { for (let i = -2; i < 3; i++) block(x + i * 7, y - 7, 1.6, 11, 7); for (let i = -7; i < 8; i++) block(x + i * 2, y - 1, 0.6, 0.6, 7, [70, 72, 80], [58, 60, 66]); },
                seat: (x, y, r) => { a.disc(x, y - 2, 12, 9, [146, 60, 60]); block(x, y - 8, 9, 6, 3); block(x, y - 10, 5, 3, 10, [214, 178, 96], [170, 134, 66]); pillars(x, y, r); },
                altar: (x, y, r) => { a.disc(x, y, 11, 8, [176, 170, 186]); a.disc(x, y, 8, 5.8, FLOOR); block(x, y, 7, 4.5, 4); k.crystal(x, y - 1, 2.6, 10, [170, 190, 250], 0.7); a.glow(x, y, 13, '170,190,255', 0.4, 6); pillars(x, y, r); },
                gold: (x, y) => around(9, 7, (p, q, i) => block(x + p, y + q, 4, 3.4, 2 + i % 3, [228, 188, 92], [178, 138, 60], { rot: i })), stores: (x, y, r) => { for (let i = -2; i < 3; i++) block(x + i * r * 0.28, y - r * 0.36, 4.6, 4, 6 + i % 2, wood, dark); around(5, r * 0.4, (p, q) => block(x + p, y + q + 3, 4, 3.6, 3.4, [170, 134, 92], dark)); },
                pit: (x, y, r) => { a.disc(x, y, r * 0.56, r * 0.4, ROCK); a.disc(x, y + 0.6, r * 0.48, r * 0.33, [14, 12, 16]); }, nest: (x, y, r) => { a.disc(x, y, r * 0.5, r * 0.36, [112, 88, 58]); a.disc(x, y, r * 0.34, r * 0.24, [84, 64, 44]); around(5, r * 0.6, (p, q, i) => block(x + p, y + q, 4, 3, 2, [220, 214, 200], [170, 164, 150], { rot: i })); },
                forge: (x, y) => { block(x, y - 6, 12, 7, 7, [110, 104, 104], [84, 78, 78]); fire(x, y - 2, 4, 14); block(x + 5, y + 5, 4, 2.6, 3, [84, 88, 98], [62, 64, 72]); }, roots: (x, y, r) => around(11, r * 0.5, (p, q, i) => a.tree(x + p * (0.5 + (i % 3) * 0.3), y + q * (0.5 + (i % 3) * 0.3), 2.8, [[92, 140, 96], [118, 158, 108], [150, 130, 170]][i % 3])),
                homes: (x, y, r) => around(6, r * 0.58, (p, q, i) => { k.B(x + p, y + q, 8, 6.5, 5, [[128, 96, 70], [112, 100, 92], [142, 92, 66]][i % 3], [176, 158, 132], { kind: 'gable', rise: 2.4 }); if (i % 2) fire(x + p, y + q + 4, 3, 5); }), way: () => {}, hall: (x, y, r) => (raw ? around(7, r * 0.62, (p, q, i) => block(x + p, y + q, 3 + i % 3, 3 + i % 2, 3 + (i * 5) % 6, ROCK.map(v => v * 1.7), ROCK.map(v => v * 1.2), { rot: i })) : pillars(x, y, r))
            };
            for (const q of things) { M[q.m](q.x, q.y, q.r); if (q.m !== 'mouth' && q.m !== 'way') for (const s of [-1, 1]) fire(q.x + s * q.r * 0.62, q.y - q.r * 0.6); }
        };
        return { names: smallNames(things, () => 1), ...smallSeen(things, 24, 130), relief: (cam) => townRelief({ seed, over: 40, slope: 0.12, shade: 0.42, ground, build }, cam) };
    }
