
    // ── where the places of a book go on a land nobody has drawn ──
    const TAU = Math.PI * 2;
    // what a place is, from its own name first, then from the book's one-line note: [kind, what it is drawn as]
    const MAP_KINDS = [
        ['capital', /\b(royal|imperial)? ?capital\b/i], ['ruin', /\bruins?|\bdestroyed|\bfallen\b|abandoned|\bbarrow\b|\bwrecks?\b/i],
        ['castle', /\b(castle|palace|fortress|citadel|keep|stronghold|bastion|garrison|fort)\b/i],
        ['manor', /\b(mansion|manor|estates?|villa|residence|domain(?!'s))\b/i],
        ['temple', /\b(temple|cathedral|church|shrine|sanctuary|monastery|abbey)\b/i], ['tower', /\b((?:watch|bell|clock)?tower|lighthouse|spire)\b/i],
        ['arena', /\b(coliseum|colosseum|arena|amphitheat\w+|fighting pits?|stadium)\b/i],
        ['school', /\b(school|academy|lyceum|institute|university|campus|hogwarts)\b/i], ['port', /\b(port|harbou?r|docks?|wharf|canal city|watergate)\b/i],
        ['mine', /\b(mines?|mining|quarry)\b/i], ['cave', /\b(cave|cavern|grotto|dungeon|crypt|tomb|catacomb|crevasse)s?\b|\bunderground\b/i],
        ['swamp', /\b(swamp|marsh|bog|fen|wetlands?)\b/i], ['desert', /\b(desert|dunes?|sands?|wastes?)\b/i], ['lake', /\b(lake|lagoon|pond)\b/i],
        ['river', /\b(river|falls|stream|waterfall)\b/i], ['mountain', /\b(mountains?|mount|peaks?|volcano|cliffs?|plateau|mt\.)\b/i],
        ['forest', /\b(forest|woods?|jungle|grove|wood|thicket)\b/i], ['farm', /\b(farm|ranch|mill|vineyard|fields?)\b/i],
        ['camp', /\b(camp|outpost|waystation)\b/i], ['village', /\b(village|hamlet)s?\b/i], ['city', /\b(city|town|settlement|metropolis)\b/i],
        ['market', /\b(market|bazaar|plaza|square|mall|avenue)\b/i], ['prison', /\b(prison|jail|gaol)\b/i],
        ['heal', /\b(infirmary|hospital|treatment|clinic)\b/i], ['inn', /\b(inn|tavern|pub|bar|café|cafe)\b/i],
        ['shop', /\b((?:work)?shop|store|smith\w*|guild|crafts?)\b/i], ['slum', /\b(slums?|alley|undercity)\b/i],
        ['road', /\b(road|highway|bridge|street|pass)\b/i], ['island', /\b(island|isle)\b/i]
    ];
    // a note tells first what kind of town it is ("a mining city")
    const NOTE_KINDS = [
        ['city', /\b(capital|commerce|industrial|trade)\b/i], ['port', /\b(port|canal|harbou?r) (city|town)\b|\briver port\b/i],
        ['mine', /\bmining (city|town)\b/i], ['city', /\b[\w-]+ (city|town)\b|\bcity\b/i], ['camp', /\boutpost\b/i],
        ['village', /\b([\w-]+ )?village\b/i]
    ];
    /** What a place is drawn as. n: { name, note, words (the first words of its text), tier } */
    const kindOf = (n) => {
        const nm = String(n.name).replace(/\bsanctuary\b/i, '');
        if (/\bcapital\b/i.test(nm)) return 'capital';
        for (const [k, re] of MAP_KINDS) {
            if (k !== 'capital' && k !== 'city' && re.test(nm)) return k;
        }
        const note = String(n.note || '');
        if (/^(the )?(royal |imperial |holy )?capital\b/i.test(note)) return 'capital';
        if (/\bcity\b/i.test(nm) && !note) return 'city';
        /** What a text names first. */
        const first = (text, kinds) => {
            let best = null, at = 1e9;
            for (const [k, re] of kinds) {
                const m = re.exec(text);
                if (m && m.index < at) {
                    at = m.index;
                    best = k;
                }
            }
            return best;
        };
        const kinds = MAP_KINDS.filter(x => x[0] !== 'capital');
        return first(note, [...NOTE_KINDS, ...kinds]) || (/\bcity\b/i.test(nm) ? 'city' : first(n.words || '', kinds)) || (n.tier <= 2 ? 'nation' : 'place');
    };
    /** The direction a note names, as a vector and how far out: "southeastern", "western border", "heart of". */
    const hintOf = (n) => {
        const t = String(n.note || '').toLowerCase();
        let x = 0, y = 0, m;
        const re = /\b(north|south)?[- ]?(east|west)?(ern)?(most)?\b/g;
        while (m = re.exec(t)) {
            if (!m[0]) {
                re.lastIndex++;
                continue;
            }
            if (m[1]) y += m[1] === 'north' ? -1 : 1;
            if (m[2]) x += m[2] === 'east' ? 1 : -1;
        }
        const mid = /\b(central|centre|center|heart|middle)\b/.test(t) || (n.kind2 === 'capital' && !x && !y);
        if (mid) return { x: 0, y: 0, r: 0.08, w: 0.5, guess: n.kind2 === 'capital' };
        const l = Math.hypot(x, y);
        if (!l) return null;
        return { x: x / l, y: y / l, r: /border|frontier|coast|edge|last|outer|far/.test(t) ? 0.92 : 0.62, w: 1 };
    };
    /** For every point of a list the later points it may have to push away: all of them in a short list, in a long one those in the squares around it. */
    const pushers = (p, size) => {
        if (p.length < 60) {
            const all = p.map((_, j) => j), later = all.map(i => all.slice(i + 1));
            return (i) => later[i];
        }
        const squares = new Map(), key = (q, a = 0, b = 0) => (Math.floor(q.x / size) + a) * 1e6 + Math.floor(q.y / size) + b;
        p.forEach((q, i) => { const k = key(q); squares.has(k) ? squares.get(k).push(i) : squares.set(k, [i]); });
        const lists = p.map((q, i) => [-1, 0, 1].flatMap(a => [-1, 0, 1].flatMap(b => squares.get(key(q, a, b)) || [])).filter(j => j > i));
        return (i) => lists[i];
    };
    /**
     * Spots in a unit disc for a list of places: where the note says, else beside its neighbours, never on top of each other. near: [[i, j]];
     * start: the spots to begin from, else a throw of the dice.
     */
    function mapSpots(list, near, seed, gap, start) {
        const r = rng(seed), n = list.length, hints = list.map(hintOf);
        const p = start ? start.map(q => ({ ...q })) : hints.map((h) => {
            const a = h && h.r > 0.1 ? Math.atan2(h.y, h.x) + (r() - 0.5) * 0.5 : r() * 6.283;
            const d = h ? h.r : 0.25 + 0.6 * Math.sqrt(r());
            return { x: Math.cos(a) * d, y: Math.sin(a) * d };
        });
        const G = gap || Math.min(0.75, 1.55 / Math.sqrt(n + 1));
        let after = pushers(p, G * 1.5);
        for (let k = 0; k < 260; k++) {
            const f = 0.5 * (1 - k / 300);
            if (k && k % 5 === 0 && n >= 60) after = pushers(p, G * 1.5);       // a short list keeps its lists: they hold everyone
            for (let i = 0; i < n; i++) {
                for (const j of after(i)) {
                    let dx = p[j].x - p[i].x, dy = p[j].y - p[i].y;
                    if (dx >= G || dy >= G || -dx >= G || -dy >= G) continue;      // too far for sure, without the root
                    const d = Math.hypot(dx, dy) || 1e-3;
                    if (d < G) {
                        const m = (G - d) * 0.5 * f;
                        dx *= m / d;
                        dy *= m / d;
                        p[i].x -= dx;
                        p[i].y -= dy;
                        p[j].x += dx;
                        p[j].y += dy;
                    }
                }
            }
            for (const [i, j] of near) {
                let dx = p[j].x - p[i].x, dy = p[j].y - p[i].y, d = Math.hypot(dx, dy) || 1e-3;
                const m = (d - G * 1.05) * 0.1 * f;
                if (d > G) {
                    dx *= m / d;
                    dy *= m / d;
                    p[i].x += dx;
                    p[i].y += dy;
                    p[j].x -= dx;
                    p[j].y -= dy;
                }
            }
            for (let i = 0; i < n; i++) {
                const h = hints[i];
                if (h) {
                    const w = 0.09 * h.w * f;
                    p[i].x += (h.x * h.r - p[i].x) * w;
                    p[i].y += (h.y * h.r - p[i].y) * w;
                }
                const l = Math.hypot(p[i].x, p[i].y);
                if (l > 1) {
                    p[i].x /= l;
                    p[i].y /= l;
                }
            }
        }
        return p;
    }

    // ── the land of a book: its regions, each with its places round it ──
    const middle = (list) => {
        const xs = list.map(n => n.pos.x), ys = list.map(n => n.pos.y), a = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        return { x: (a[0] + a[1]) / 2, y: (a[2] + a[3]) / 2, w: Math.max(a[1] - a[0], (a[3] - a[2]) * 1.4) + 330, h: a[3] - a[2] + 240 };
    };
    const landPairs = (list) => {       // neighbours in the list, as pairs of numbers
        const at = new Map(list.map((n, i) => [n.id, i]));
        return list.flatMap((n, i) => n.near.filter(m => at.get(m) > i).map(m => [i, at.get(m)]));
    };
    /**
     * Gives every place of a land its spot, in the units of the land map. L: { name, regions: [{ id, name, note, near: [ids], places: [{ id, name, note,
     * near, kind2 }] }], start (where the regions stand on the picture one step up) }. Returns { seed, regions, places, mid }, plain data that a picture job can carry.
     */
    function landLayout(L) {
        const seed = hash(L.name), size = L.regions.map(n => 88 * Math.sqrt(Math.max(3, n.places.length) + 1)), one = size.length === 1;
        const K = size.reduce((a, b) => a + b, 0) / size.length * 1.25;
        const at = one ? [{ x: 0, y: 0 }] : mapSpots(L.regions, landPairs(L.regions), seed, 0.95, L.start).map(q => ({ x: q.x * K * 1.35, y: q.y * K }));
        for (let k = 0, moved = true; k < 200 && moved; k++) {      // big regions push the others away
            moved = false;
            for (let i = 0; i < at.length; i++) {
                for (let j = i + 1; j < at.length; j++) {
                    const dx = at[j].x - at[i].x, dy = at[j].y - at[i].y, d = Math.hypot(dx, dy) || 1, need = (size[i] + size[j]) * 0.93;
                    if (d >= need) continue;
                    moved = true;
                    const m = (need - d) / d * 0.25;
                    at[i].x -= dx * m; at[i].y -= dy * m;
                    at[j].x += dx * m; at[j].y += dy * m;
                }
            }
        }
        const places = [], regions = L.regions.map((n, i) => {
            const spot = n.places.length ? mapSpots(n.places, landPairs(n.places), hash(n.name || L.name)) : [];        // from its own name only: it looks the same on every picture
            const told = new Set(landPairs(n.places).flat());          // whose place the book gives: beside a neighbour, or in the north
            n.places.forEach((p, j) => places.push({ ...p, region: i, guess: !told.has(j) && (hintOf(p) || { guess: true }).guess === true, pos: { x: at[i].x + spot[j].x * size[i], y: at[i].y + spot[j].y * size[i] * 0.92 } }));
            return { id: n.id, name: n.name, note: n.note, pos: at[i], R: size[i] };
        });
        // two places of different regions that came to lie on each other
        const spots = places.map(p => p.pos);
        for (let k = 0; k < 40; k++) {
            const after = pushers(spots, 60);
            let moved = false;
            for (let i = 0; i < spots.length; i++) {
                for (const j of after(i)) {
                    const a = spots[i], b = spots[j], dx = b.x - a.x || 0.1, dy = b.y - a.y, d = Math.hypot(dx, dy);
                    if (d >= 58) continue;
                    const m = (60 - d) / d * 0.5;
                    a.x -= dx * m; a.y -= dy * m;
                    b.x += dx * m; b.y += dy * m;
                    moved = true;
                }
            }
            if (!moved) break;
        }
        return { seed, regions, places, mid: middle(places.length ? places : regions) };
    }
    /**
     * Puts more places on a land that is laid out: each on free ground near its neighbour, or in its region (region -1: the one nearest to the middle). Nothing that
     * is there moves. more: [{ id, name, note, near, kind2, region }].
     */
    function landAdd(land, more) {
        const places = [...land.places];
        for (const p of more) {
            const next = places.find(q => p.near.includes(q.id)), i = next ? next.region : p.region >= 0 ? p.region : 0, from = next ? next.pos : land.regions[i].pos, h = hash(`${p.name}|${land.regions[i].name}`);
            let pos = null, best = -1e9;
            for (let k = 0; !pos && k < 60; k++) {
                for (let j = 0; j < 24; j++) {
                    const a = h2(h, k * 24 + j, 1) * TAU, far = (next ? 84 : 30) * (1 + k * 0.4), x = from.x + Math.cos(a) * far, y = from.y + Math.sin(a) * far * 0.9;
                    const gap = places.reduce((d, q) => Math.min(d, Math.hypot(q.pos.x - x, q.pos.y - y)), 1e9), s = Math.min(gap, 140) + h2(h, k * 24 + j, 2) * 20;
                    if (gap >= 72 && s > best) { best = s; pos = { x, y }; }
                }
            }
            places.push({ ...p, region: i, guess: !next, pos: pos || { ...from } });
        }
        return { ...land, places, mid: middle(places) };
    }
    /**
     * The land of a story without a book: it grows with the story, and no place that is on it ever moves again. L as for landLayout; order: the ids of
     * its places in the order the story reached them. A new place lies near the one before it, a new region apart from the others.
     */
    function landGrow(L, order) {
        const seed = hash(L.name), when = new Map(order.map((id, i) => [id, i])), places = [];
        const all = L.regions.flatMap((n, i) => (n.places.length ? n.places : [n]).map(p => ({ p, i })));
        all.sort((a, b) => (when.get(a.p.id) ?? 1e9) - (when.get(b.p.id) ?? 1e9) || a.p.id - b.p.id);
        for (const { p, i } of all) {
            const mine = places.filter(q => q.region === i), others = places.filter(q => q.region !== i), from = mine[mine.length - 1] || places[places.length - 1], mid = mine.length ? mine[0].pos : { x: 0, y: 0 };
            const h = hash(`${p.name}|${L.regions[i].name}`), gap = (list, x, y) => list.reduce((d, q) => Math.min(d, Math.hypot(q.pos.x - x, q.pos.y - y)), 1e9);
            let pos = null, best = -1e9;
            for (let k = 0; from && !pos && k < 40; k++) {      // ring after ring round the last place, until one has room
                const far = (mine.length ? 96 : 300) * (1 + k * 0.45);
                for (let j = 0; j < 24; j++) {
                    const a = h2(h, k * 24 + j, 1) * TAU, x = from.pos.x + Math.cos(a) * far, y = from.pos.y + Math.sin(a) * far * 0.9, own = gap(mine, x, y);
                    if (own < 84 || gap(others, x, y) < (mine.length ? Math.max(84, own * 1.2) : 250)) continue;
                    const s = h2(h, k * 24 + j, 2) * 60 - Math.hypot(x - mid.x, y - mid.y) * 0.35;
                    if (s > best) { best = s; pos = { x, y }; }
                }
            }
            places.push({ ...p, region: i, pos: pos || { x: 0, y: 0 } });
        }
        const regions = L.regions.map((n, i) => {
            const mine = places.filter(q => q.region === i), m = middle(mine);
            return { id: n.id, name: n.name, note: n.note, pos: { x: m.x, y: m.y }, R: Math.max(150, ...mine.map(q => Math.hypot(q.pos.x - m.x, q.pos.y - m.y) + 60)) };
        });
        return { seed, regions, places: places.filter(q => !L.regions.some(n => n.id === q.id)), mid: middle(places) };
    }
