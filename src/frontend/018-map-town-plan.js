
    // ── a town nobody has drawn, laid out from its places in the book: the same book always gives the same town ──
    // what the name of a district says about it, and what the name of a landmark says it looks like
    const TOWN_PARTS = [
        ['harbour', /harbou?r|docks?|\bport\b|pier|wharf|fisher/i], ['crown', /royal palace|castle district|palace district|imperial district|court/i],
        ['temple', /cathedral|temple|holy|church|shrine/i], ['army', /knight|paladin|army|garrison|barrack|arsenal|military|soldier/i],
        ['noble', /noble|estate|upper|villa|aristocra|high town/i], ['trade', /merchant|market|trade|bazaar|commerc/i],
        ['school', /academy|magic|student|scholar|school/i], ['pleasure', /red-light|gambl|pleasure|hanamachi|kakemachi|entertainment/i],
        ['work', /work|craft|forge|smith|industr|factor|artisan|dwarven/i], ['poor', /slum|lower|poor|outer|beggar/i],
        ['green', /garden|park|forest|grove/i]
    ];
    const TOWN_DISTRICT = /\bdistricts?\b|\bquarters?\b|\bward\b|estate|\bring\b|slum|town\b|\brow\b/i;
    const TOWN_MODELS = [
        ['castle', /castle|palace|citadel|keep\b|fortress/i], ['cathedral', /cathedral|great church/i], ['church', /church|temple|shrine|chapel/i],
        ['arena', /arena|coliseum|colosseum/i], ['quad', /academy|university|school|institute|library/i], ['graves', /cemetery|graveyard|crypt/i],
        ['yard', /garrison|barrack|stockyard|training|arsenal|headquarters of the knights|paladin order/i],
        ['garden', /garden|park|grove|forest|woods?\b/i], ['tower', /tower|prison|jail/i], ['market', /market|bazaar|square|plaza/i],
        ['ruin', /abandoned|ruin|derelict/i], ['mansion', /mansion|manor|residence|villa|estate|headquarters|office|council|summit/i],
        ['forge', /forge|smith|workshop|guilds?\b.*craft|craftsman|mill/i], ['hall', /./]
    ];
    const TOWN_HOUSES = {   // roofs, height, how densely built, width
        crown: ['slate', 11, 0.85, 15], temple: ['white', 10, 0.9, 13], army: ['grey', 9, 0.85, 14], noble: ['slate', 11, 0.75, 16],
        trade: ['clay', 10, 0.98, 13], school: ['slate', 10, 0.9, 14], pleasure: ['red', 10, 0.97, 13], work: ['brown', 8.5, 0.98, 12],
        poor: ['shack', 6.5, 0.98, 11], harbour: ['brown', 9, 0.96, 13], homes: ['clay', 9, 0.97, 12.5], green: ['clay', 8, 0.35, 13]
    };
    const TOWN_WANTS = { mansion: ['noble', 'trade'], market: ['trade'], forge: ['work'], garden: ['green', 'pleasure'], church: ['temple'], yard: ['army', 'work'], ruin: ['poor', 'homes'] };   // a landmark's part of town
    const TOWN_EXTRA = { trade: 'market', army: 'yard', noble: 'garden', green: 'garden', temple: 'church', work: 'forge', pleasure: 'market' };   // what a part has although the book names none
    const TOWN_ROOM = { pit: 46, pool: 44, bath: 34, cathedral: 48, arena: 48, quad: 42, graves: 48, yard: 46, garden: 36, market: 36, mansion: 34, ruin: 32, forge: 34, castle: 48 };   // metres round a landmark kept free
    const TOWN_NAME_Y = { pit: 26, pool: 0, bath: 18, cathedral: 34, castle: 24, arena: 24, quad: 22, graves: 0, yard: 22, garden: 12, tower: 14, market: 20, ruin: 16, mansion: 18, forge: 20, hall: 18, church: 20 };
    /** What a landmark is drawn as; k.as says it outright (set by hand in the list of a standard map). */
    const townModel = (k) => (k.as && Object.hasOwn(TOWN_NAME_Y, k.as) ? k.as : wordKind(TOWN_MODELS, k.name));
    const wordKind = (list, name) => (list.find(([, re]) => re.test(name)) || [])[0];
    const areNear = (a, b) => !!(a && b && ((a.near || []).includes(b.id) || (b.near || []).includes(a.id)));

    /**
     * Sorts a town's places into its districts (round the centre), its castle, its outer ring, its walls and gates, and its landmarks.
     * town: { name, ground, kids: [{ id, name, near: [ids], ground, kids: [{ id, name, more }] }] }; ground: the short marks of the reader (atlasGround).
     */
    function townPlan(town, seed) {
        const kids = town.kids, g = town.ground || {}, T = { hill: g.hill, snow: g.snow, sand: g.sand, canals: g.canals, marks: [] };
        T.wall = g.wall || kids.some(k => /\b(walls|gates?)\b/i.test(k.name));
        const keep = kids.find(k => townModel(k) === 'castle' && !TOWN_DISTRICT.test(k.name));
        let parts = kids.filter(k => k !== keep && TOWN_DISTRICT.test(k.name) && !/council|office/i.test(k.name)).map(k => ({ k, kind: wordKind(TOWN_PARTS, k.name) || 'homes' }));
        T.outer = parts.find(z => /outer/i.test(z.k.name));
        T.inner = keep ? parts.find(z => z.kind === 'crown') : null;
        if (T.outer) T.outer.kind = 'homes';
        parts = parts.filter(z => z !== T.outer && z !== T.inner).slice(0, 7);
        if (parts.length < 3) for (const kind of ['homes', 'trade', 'work']) if (parts.length < 4) parts.push({ k: null, kind });
        T.sea = g.sea === undefined && parts.some(z => z.kind === 'harbour') ? -1 : g.sea;
        if (T.sea === -1) T.sea = [90, 180, 0, 90][Math.floor(h2(seed, 1, 3) * 4)];
        // the order round the centre: neighbours in the book side by side, the harbour towards the water, else the market in front
        const n = parts.length, first = T.sea !== undefined ? T.sea : 90;
        let best = null, most = -1;
        const tryAll = (row, rest) => {
            if (rest.length) { for (const z of rest) tryAll([...row, z], rest.filter(q => q !== z)); return; }
            const harbour = row.findIndex(z => z.kind === 'harbour');
            let s = harbour === 0 ? 3 : 0;
            for (let i = 0; i < n; i++) if (areNear(row[i].k, row[(i + 1) % n].k)) s += 2;
            if (harbour < 0 && row.findIndex(z => z.kind === 'trade') === 0) s += 1;
            if (s > most) { most = s; best = row; }
        };
        tryAll([], parts);
        const w = 360 / n;
        best.forEach((z, i) => { z.mid = (first + i * w + 360) % 360; z.a = (z.mid - w / 2 + 360) % 360; z.b = (z.mid + w / 2) % 360; });
        T.zones = best;
        const side = kids.map(k => (k.ground || {}).keep).find(v => v !== undefined) ?? g.keep;
        T.keep = keep ? { k: keep, at: side === undefined ? (T.sea === undefined ? [0, 0] : pol(T.sea + 180, 40)) : pol(side, 250) } : null;
        T.gates = kids.find(k => /\bgates?\b/i.test(k.name));
        T.walls = kids.find(k => /\bwalls\b/i.test(k.name));
        // the landmarks: big places inside a district, then what stands in the town itself; at most four to a district and sixteen in all
        const inZone = (z) => T.marks.filter(m => m.z === z).length;
        const put = (k, z, big) => {
            if (z.mid !== undefined && inZone(z) > 3) z = best.map(q => [inZone(q) + (areNear(z.k, q.k) ? 0 : 0.5), q]).sort((p, q) => p[0] - q[0])[0][1];
            if (T.marks.length < 16) T.marks.push({ k, z, m: townModel(k), big });
        };
        for (const z of [...best, T.inner, T.outer]) if (z && z.k) for (const c of z.k.kids || []) if (c.more || /headquarters|hq\b/i.test(c.name)) put(c, z, 1);
        // on a standard map the hall and the market in the middle of a town are those it has, and what has no part of its own is spread over the town
        const heart = town.std && !keep ? kids.filter(k => !k.as) : [];
        T.hall = heart.find(k => /\b(city|town|council) hall\b/i.test(k.name)); T.square = heart.find(k => townModel(k) === 'market' && !TOWN_DISTRICT.test(k.name));
        const calm = () => best.map((q, i) => [inZone(q) + ((i + Math.floor(h2(seed, 3, 5) * n)) % n) * 0.01, q]).sort((p, q) => p[0] - q[0])[0][1];
        const used = new Set([keep, T.gates, T.walls, T.hall, T.square, ...best.map(z => z.k), T.outer && T.outer.k, T.inner && T.inner.k]);
        for (const k of kids) {
            if (used.has(k)) continue;
            const want = TOWN_WANTS[townModel(k)] || [];
            put(k, best.find(q => areNear(k, q.k)) || (town.std && inZone(best.find(q => want.includes(q.kind))) > 1 ? null : best.find(q => want.includes(q.kind))) || (town.std ? calm() : null) || best[Math.floor(h2(seed, k.id, 5) * n)]);
        }
        return T;
    }

    /**
     * A town with every place at its spot, in metres round the centre: { names, view, phone, relief(cam) }. names: [text, x, y, z, dy, class, size, place id].
     * A drawn one can be a picture of its own instead, of floors under the ground (018 map-depths): paint(ctx, cam) in place of relief; o: { narrow, off }, see there.
     * All of it is worked out without painting, so the panel can show the names while the picture is still being made.
     */
    function townLayout(town, o = {}) {
        if (town.hand) return handTown(town.hand, o);
        if (town.small) return smallLayout(town);
        const seed = hash(town.name) % 9973 || 5, T = townPlan(town, seed), N = noise(seed), zones = T.zones, R0 = 424;
        const short = (name) => { const at = /^the /i.test(name) ? 4 : 0, c = `${town.name} `; return name.startsWith(c, at) && name.length > at + c.length ? name.slice(0, at) + name.slice(at + c.length) : name; };
        const cx = T.keep ? T.keep.at[0] : 0, cy = T.keep ? T.keep.at[1] : 0, kr = T.keep ? 92 : 50;      // the castle, or the market in the middle
        const aside = T.keep && Math.hypot(cx, cy) > 120, high = T.hill || aside, sea = T.sea !== undefined;
        const [sdx, sdy] = sea ? pol(T.sea, 1) : [0, 0];
        // how far a point is from the water, how far out the town goes in a direction, how high the ground is (HS: without the step of the castle)
        const shore = (x, y) => (sea ? 318 - (x * sdx + y * sdy) + (N.fbm(x * 0.006 + 2, y * 0.006 + 2, 3) - 0.5) * 60 : 1e9);
        const edge = (g) => R0 + 22 * Math.sin(rad(g * 2 + seed)) + 14 * Math.sin(rad(g * 3 + seed * 2));
        const rise = (r) => (high ? 30 * sm(aside ? 360 : 330, 70, r) : 0);
        const HZ = (x, y) => { const r = Math.hypot(x - cx, y - cy); return 2 + rise(r) + (T.keep && r < kr ? 9 : 0); };
        const HS = (x, y) => { const r = Math.hypot(x - cx, y - cy); return 2.6 + rise(r) + (T.keep ? 9 * sm(kr + 8, kr - 14, r) : 0); };
        const isIn = (x, y, m = 0) => Math.hypot(x, y) < edge(angd(x, y)) - m && shore(x, y) > 22 + m * 0.5;

        // a free spot for everything that stands alone
        const taken = [], things = [], names = [];
        const free = (x, y, r) => taken.every(s => Math.hypot(s[0] - x, s[1] - y) > r + s[2]) && isIn(x, y, r * 0.7) && Math.hypot(x - cx, y - cy) > kr + r * 0.8;
        const seat = (z, r, key) => {
            const w = z.mid === undefined ? 360 : 360 / zones.length;
            let b = null, bs = -1e9;
            for (let i = 0; i < 60; i++) {
                const g = z.mid === undefined ? h2(seed, key + i, 1) * 360 : z.mid + (h2(seed, key + i, 1) - 0.5) * w * 0.74;
                const rr = z === T.inner ? 150 : z === T.outer ? 370 : 236 + h2(seed, key + i, 2) * (T.outer ? 60 : 136), [x, y] = pol(g, rr);
                if (!free(x, y, r)) continue;
                const s = -Math.abs(rr - 282) * 0.02 - Math.abs(((g - (z.mid || g) + 540) % 360) - 180) * 0.02 + h2(i, key, 4) * 0.4;
                if (s > bs) { bs = s; b = [x, y]; }
            }
            if (b) taken.push([...b, r]);
            return b;
        };
        if (T.keep) names.push([T.keep.k.name, cx, cy + 34, 14, 22, 'name', 0, T.keep.k.id]);
        if (T.hall) names.push([T.hall.name, 0, -96, 4, TOWN_NAME_Y.hall, 'name', 0, T.hall.id]);
        if (T.square) names.push([T.square.name, 0, 0, 4, TOWN_NAME_Y.market, 'name', 0, T.square.id]);
        const gate = zones.find((z, i) => i % 2 === 0 && shore(...pol(z.a, 700)) > 0);
        if (T.gates && gate) names.push([T.gates.name, ...pol(gate.a, edge(gate.a) + 6), 4, 18, 'name', 0, T.gates.id]);
        if (T.walls) names.push([T.walls.name, ...pol(300, edge(300) + 4), 30, 0, 'name', 0, T.walls.id]);
        T.marks.sort((p, q) => (q.big || 0) - (p.big || 0)).forEach((m, i) => {
            const p = seat(m.z, TOWN_ROOM[m.m] || 28, m.k.id * 7);
            if (!p) return;
            things.push([m.m, ...p, i]);
            names.push([short(m.k.name), ...p, 4 + HS(...p), TOWN_NAME_Y[m.m], 'name', 0, m.k.id]);
        });
        for (const z of zones) {
            const extra = TOWN_EXTRA[z.kind], has = T.marks.some(m => m.z === z && ['market', 'yard', 'garden', 'cathedral'].includes(m.m));
            const p = extra && !has && seat(z, TOWN_ROOM[extra] || 30, 900 + z.mid);
            if (p) things.push([extra, ...p, 1]);
            if (z.kind === 'noble') for (let i = 0; i < 3; i++) { const q = seat(z, 30, 1500 + i * 71); if (q) things.push(['mansion', ...q, i]); }
        }
        // what a chat adds to a town of a standard map stands on free ground: it comes after all the others, and moves none of them
        const later = town.more || [];
        const addLater = () => later.slice(0, 16).forEach((k, i) => {
            const m = townModel(k), want = TOWN_WANTS[m] || [], z = zones.find(q => areNear(k, q.k)) || zones.find(q => want.includes(q.kind)) || zones[Math.floor(h2(seed, k.id, 5) * zones.length)];
            const p = [z, ...zones].reduce((at, q) => at || seat(q, Math.min(TOWN_ROOM[m] || 28, 36), 3000 + k.id * 7), null);
            if (!p) return;
            things.push([m, ...p, i]);
            names.push([short(k.name), ...p, 4 + HS(...p), TOWN_NAME_Y[m], 'name', 0, k.id]);
        });
        const piers = [], sheds = [];
        if (sea) {
            for (let i = -4; i <= 4; i++) {
                let x = -sdy * i * 44, y = sdx * i * 44, n = 0;
                while (shore(x, y) > 2 && n++ < 400) { x += sdx * 2; y += sdy * 2; }
                if (Math.hypot(x, y) > 420) continue;
                piers.push([x, y]);
                const p = [x - sdx * 34, y - sdy * 34];
                if (i % 2 && free(...p, 14)) { taken.push([...p, 15]); sheds.push(p); }
            }
        }
        for (const z of zones) if (z.k) names.push([short(z.k.name), ...pol(z.mid, z.kind === 'harbour' ? 262 : T.outer ? 296 : 372), 4, 0, 'area', 12, z.k.id]);
        if (T.inner) names.push([short(T.inner.k.name), aside ? cx * 0.32 : cx, aside ? cy * 0.32 + 62 : cy - 128, 6, 0, 'area', 12, T.inner.k.id]);
        if (T.outer) names.push([short(T.outer.k.name), ...pol(58, 388), 4, 0, 'area', 12, T.outer.k.id]);

        addLater();

        // ── the painting ──
        const dry = T.snow ? [196, 204, 218] : T.sand ? [206, 182, 140] : [194, 184, 164];
        const canal = (x, y) => T.canals && (Math.abs(Math.hypot(x, y) - 208) < 5.5 || (!T.outer && Math.abs(Math.hypot(x, y) - 318) < 5.5));
        const set = (o, c) => { o.r = c[0]; o.g = c[1]; o.b = c[2]; };
        const ground = (x, y, o) => {
            const s = shore(x, y);
            if (s < 0) {
                paintIn.water(o, x, y, N, 0.35 + 0.5 * sm(0, -160, s));
                o.z = -2;
                if (s > -7) set(o, [214, 230, 228]);
            } else if (!(Math.hypot(x, y) < edge(angd(x, y)) + (T.wall ? 9 : 0) && s > 14)) {     // the country round the town
                if (s < 16) { set(o, [214, 200, 160]); o.u = 1; o.z = 0.5; return; }
                if (T.snow) { const t = N.fbm(x * 0.007, y * 0.007, 3); set(o, [214 + t * 26, 222 + t * 24, 236 + t * 14]); }
                else if (T.sand) paintIn.grass(o, x, y, N, [196, 170, 118]);
                else paintIn.fields(o, x, y, N, [108, 142, 78], 80);
                o.z = 1 + (high ? 14 * sm(560, 380, Math.hypot(x - cx, y - cy)) : 0);
            } else {
                o.z = HZ(x, y);
                o.s = 1;
                o.sr = 170; o.sg = 160; o.sb = 146;
                if (canal(x, y)) { paintIn.water(o, x, y, N, 0.2); o.z -= 2; } else paintIn.pave(o, x, y, N, dry);
            }
        };
        const build = (k) => {
            const pick = (list, i) => list[(seed + i) % list.length], roofs = (r, w) => ({ r: [r], w }), slate = MAP_ROOFS.slate;
            const W = T.snow ? [200, 204, 214] : [212, 204, 190], shade = W.map(v => v * 0.82), RC = T.snow ? [236, 241, 248] : pick(slate.r, 3), ST = T.snow ? [160, 156, 156] : [214, 202, 178];
            const land = T.snow ? MAP_ROOFS.snow : T.sand ? MAP_ROOFS.sand : null, away = (x, y, m) => Math.hypot(x - cx, y - cy) > kr + m;
            if (T.wall) {       // open where the water is
                const run = [], close = () => { if (run.length > 1) k.wall(run.splice(0), 9, aside ? 40 : 26, W, shade, { every: 96, r: 7.5, up: 8, roof: RC }); run.length = 0; };
                for (let g = 0; g <= 360; g += 5) { const p = pol(g, edge(g) + 6); if (shore(...p) > 6) run.push(p); else close(); }
                close();
            }
            zones.forEach(({ a: g }, i) => {        // a street between two districts, every other one out into the country
                const out = i % 2 === 0 && shore(...pol(g, 700)) > 0, [ux, uy] = pol(g, 1);
                if (shore(...pol(g, 330)) <= 20) return;
                k.street([pol(g, out ? 1500 : 410), pol(g, 300), pol(g, 200), aside ? [0, 0] : [cx + ux * kr, cy + uy * kr]], out ? 15 : 11, ST, HS);
                if (out && T.wall) k.gate(...pol(g, edge(g) + 6), g, 17, 36, RC, W);
            });
            k.street(ring(200, 72), 10, ST, HS);
            if (T.outer) k.street(ring(322, 72), 9, ST, HS);
            if (aside) { k.a.disc(0, 0, 40, 38, ST); k.street([[0, 0], [cx * 0.66, cy * 0.66 + 10]], 12, ST, HS); }
            if (T.keep) k.castle(cx, cy, kr - 12, { roof: pick(slate.r, 1), wall: [238, 234, 226], stone: [214, 206, 192] });
            else { k.market(0, 0, 44); k.hall(0, -96, 26, roofs(pick([[160, 84, 58], [96, 116, 150], [190, 140, 70]], 1), [236, 226, 204])); }
            const model = {
                pit: (x, y) => { k.a.disc(x, y, 42, 31, [128, 118, 108]); k.a.disc(x, y + 1, 34, 24, [84, 76, 72]); k.a.disc(x, y + 3, 24, 16, [34, 30, 34]); for (let j = 0; j < 9; j++) { const [p, q] = pol(j * 40 + seed % 40, 43); k.B(x + p, y + q * 0.75, 9, 7, 5 + j % 4 * 2, [150, 146, 140], [112, 108, 104], { base: 0, kind: 'flat', bare: 1, k: 1, rot: j }); } },
                pool: (x, y) => { k.a.disc(x, y, 42, 30, [196, 184, 158]); k.a.disc(x, y, 38, 26, [74, 142, 172]); k.a.disc(x - 5, y - 3, 25, 16, [96, 166, 194]); },
                bath: (x, y) => { k.a.disc(x, y + 12, 26, 14, [176, 170, 160]); k.a.disc(x, y + 12, 22, 11, [120, 190, 206]); k.hall(x, y - 12, 20, roofs(pick([[160, 84, 58], [96, 116, 150]], 1), [234, 222, 196])); for (const p of [-10, 0, 9]) k.a.glow(x + p, y + 11, 12, '240,248,255', 0.35, 8); },
                cathedral: (x, y) => k.church(x, y, 58, [246, 242, 234], pick(slate.r, 2), { twin: 1, dome: [230, 192, 106] }), church: (x, y) => k.church(x, y, 34),
                castle: (x, y) => k.castle(x, y, 44), arena: (x, y) => k.arena(x, y, 46, 40, 20), quad: (x, y) => k.quad(x, y, 36, slate), graves: (x, y) => k.graves(x, y, 84, 66),
                yard: (x, y) => k.yard(x, y, 82, 62, roofs([96, 104, 124], W)), garden: (x, y) => k.park(x, y, 36, 29), tower: (x, y) => k.tower(x, y, 11, 42, W, [84, 88, 104]),
                market: (x, y) => k.market(x, y, 32), ruin: (x, y) => k.manor(x, y, 26, roofs([92, 88, 88], [168, 160, 150]), { green: [112, 122, 82], ruin: 1 }),
                mansion: (x, y, i) => k.manor(x, y, 28, roofs(pick([[176, 74, 62], [92, 112, 150], [208, 164, 84], [104, 132, 96]], i), [240, 234, 222])),
                forge: (x, y) => { for (const [p, q] of [[-14, -8], [14, -8], [0, 14]]) { k.shed(x + p, y + q, 26, 16, 10, roofs([110, 112, 122], [180, 156, 130])); k.a.glow(x + p + 6, y + q + 9, 9, '255,150,70', 0.6, 13); } },
                hall: (x, y, i) => k.hall(x, y, 24, roofs(pick([[160, 84, 58], [96, 116, 150], [190, 140, 70]], i), [234, 222, 196]))
            };
            for (const [m, x, y, i] of things) model[m](x, y, i);
            for (const [x, y] of piers) {
                k.a.road([[x - sdx * 12, y - sdy * 12], [x + sdx * 46, y + sdy * 46]], 6, [150, 118, 84], { z: 3, side: [110, 84, 60] });
                for (const s of [-1, 1]) k.boat(x + sdx * 34 - sdy * s * 9, y + sdy * 34 + sdx * s * 9, 15, T.sea + 4 * s);
            }
            for (const p of sheds) k.shed(...p, 30, 16, 10, roofs([132, 104, 84], [190, 168, 138]));
            zones.forEach((z, i) => {       // the houses of a district, in rows of its own direction
                const [roof, h, dens, hw] = TOWN_HOUSES[z.kind], here = (x, y) => between(angd(x, y), z.a, z.b);
                if (z.kind === 'poor') k.shacks({ test: (x, y) => isIn(x, y, 12) && Math.hypot(x, y) > 210 && here(x, y), step: 11, dens: 0.92 });
                k.grid({
                    an: z.mid + 90 + (h2(seed, i, 12) - 0.5) * 26, size: 470, pal: land || MAP_ROOFS[roof], h, dens, hw, hd: hw * 0.86, cut: 5 + (seed + i) % 3, gap: 9,
                    steep: T.snow ? 0.6 : 0.42, hip: z.kind === 'noble' ? 0.6 : 0.2,
                    test: (x, y) => { const r = Math.hypot(x, y); return isIn(x, y, 13) && r > 210 && r < (T.outer ? 318 : 1e9) && here(x, y) && away(x, y, 10); }
                });
            });
            k.rings({ r0: aside ? 48 : kr + 12, r1: T.canals ? 190 : 192, hw: 14, hd: 12, gap: 9, cut: 4, pal: land || slate, h: 11, dens: 0.92, hip: 0.5, test: (x, y) => away(x, y, 12) && isIn(x, y, 12) });
            if (T.outer) k.rings({ r0: 332, r1: 420, hw: 12, hd: 10.5, gap: 8, cut: 7, pal: T.snow ? MAP_ROOFS.snow : MAP_ROOFS.brown, h: 8, dens: 0.97, test: (x, y) => isIn(x, y, 14) && away(x, y, 12) });
            k.woods((x, y) => !isIn(x, y, -22) && shore(x, y) > 30 && N.fbm(x * 0.007 + seed, y * 0.007, 2) > (T.sand ? 0.66 : 0.55), 13, 0.7, 5.6, T.snow ? [[226, 234, 242], [206, 220, 232]] : MAP_LEAVES, T.snow ? 1 : 0.3);
        };
        return { names, view: { x: 0, y: 6, w: 1120, h: 1010 }, phone: { x: 0, y: 60, w: 640, h: 640 }, relief: (cam) => townRelief({ seed, over: 170, slope: 0.09, ground, build }, cam) };
    }
