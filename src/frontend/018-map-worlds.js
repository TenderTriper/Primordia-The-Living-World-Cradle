
    // ── worlds whose map is known (018-map-world-*.js): a hand-laid land under the places of the chat's own location book ──
    // A world is written in the units of its own map. A line is "x y x y ...", and a word in it stands for one of the world's shared borders. Woods, rocks and
    // the like are "radius*strength: x y x y, x y; ...": round spots along each line. A place is "name|sign|x|y|words to find it by|?" (the words only where
    // they are not the name itself; "?" means it is on no map and we put it there), a wild land "name|x|y|size|?" (1 is written always, 2 and 3 closer by).
    // A region marked over lies on others and is part of them, tiny ones share the name of F.group from afar, free ones are nobody's land, and the name of one marked
    // spill may leave it.
    const MAP_WORLDS = { rezero: WORLD_REZERO, mushoku: WORLD_MUSHOKU, overlord: WORLD_OVERLORD, tensura: WORLD_TENSURA };
    /** A world with the realm that its story founds later (F.later) is a map of its own, "overlord later". */
    for (const [key, F] of Object.entries(MAP_WORLDS)) if (F.later) MAP_WORLDS[`${key} later`] = { ...F, regions: [...F.regions, { ...F.later, over: true, founded: true }] };
    const handFamily = (key) => key.replace(/ later$/, '');
    /** The map of a world as far as the story has come: the founded realm shows once the book's place for it is no longer hidden. nodes: the book's places. */
    const handStage = (key, nodes, hidden) => { const F = MAP_WORLDS[key], n = F && F.later && nodes.find(k => F.later.book.test(k.name)); return n && !hidden.includes(n.id) ? `${key} later` : key; };
    const HAND_LEAST = 3;           // so many places of a book must stand on a known map, and one in HAND_SHARE of all it would show
    const HAND_SHARE = 6;
    const HAND_WAYS = { n: [0, -1], ne: [0.7, -0.7], e: [1, 0], se: [0.7, 0.7], s: [0, 1], sw: [-0.7, 0.7], w: [-1, 0], nw: [-0.7, -0.7] };
    const handKept = new Map();
    const handOnce = (what, key, make) => { const k = `${what} ${key}`; if (!handKept.has(k)) handKept.set(k, make(MAP_WORLDS[key])); return handKept.get(k); };
    const handRows = (text) => (text || '').split(';').map(s => s.trim()).filter(Boolean).map(s => s.split('|'));
    const handPairs = (v) => { const out = []; for (let i = 0; i + 1 < v.length; i += 2) out.push([v[i], v[i + 1]]); return out; };
    /** A line of a world as points, its shared borders written out. */
    const handLine = (F, text) => handPairs(text.trim().split(/\s+/).flatMap(t => {
        if (!/[a-z]/.test(t)) return [Number(t)];
        const p = handPairs(F.lines[t.replace('-', '')].trim().split(/\s+/).map(Number));
        return (t[0] === '-' ? p.reverse() : p).flat();
    }));
    /** A closed line a little less straight where F.rough(x, y) says it is our own; amp: how far it may go aside. */
    const handRough = (F, P, amp) => {
        if (!F.rough) return P;
        const N = noise(F.seed ^ 9), out = [];
        P.forEach(([ax, ay], i) => {
            const [bx, by] = P[(i + 1) % P.length], L = Math.hypot(bx - ax, by - ay), n = L > 900 ? 1 : Math.max(1, Math.round(L / 11));
            for (let k = 0; k < n; k++) {
                const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n, m = amp * F.rough(x, y);
                out.push([x + m * (1.5 * N.n(x / 60, y / 60) + 0.7 * N.n(x / 23, y / 23 + 9)), y + m * (1.5 * N.n(x / 60 + 40, y / 60) + 0.7 * N.n(x / 23 + 40, y / 23))]);
            }
        });
        return out;
    };
    /** Round spots { x, y, r, a } along lines, close enough to melt into each other. */
    const handSpots = (text, u, grow = 1.1) => (text || '').split(';').filter(s => s.trim()).flatMap(part => {
        const [head, lines] = part.split(':'), [r, a = 1] = head.split('*').map(Number);
        return lines.split(',').flatMap(line => {
            const p = handPairs(line.trim().split(/\s+/).map(Number)), out = [p[0]];
            for (let i = 1; i < p.length; i++) {
                const [x, y] = p[i - 1], [x2, y2] = p[i], n = Math.max(1, Math.round(Math.hypot(x2 - x, y2 - y) / (r * 0.8)));
                for (let k = 1; k <= n; k++) out.push([x + (x2 - x) * k / n, y + (y2 - y) * k / n]);
            }
            return out.map(([x, y]) => ({ x: x * u, y: y * u, r: r * u * grow, a }));
        });
    });
    const HAND_BLOCK = 16;
    /** A closed line ready to be measured: its points, and the box [x1, y1, x2, y2] round every 16 of its pieces (piece i goes from the point before to point i). */
    const handEdge = (P) => {
        const n = P.length / 2, box = [];
        for (let i = 0; i < n; i++) {
            const b = i / HAND_BLOCK | 0;
            for (const k of [i, (i || n) - 1]) {
                const q = box[b] || (box[b] = [1e12, 1e12, -1e12, -1e12]), x = P[2 * k], y = P[2 * k + 1];
                q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = Math.max(q[2], x); q[3] = Math.max(q[3], y);
            }
        }
        return { P, box: Float64Array.from(box.flat()) };
    };
    /** How far a point is from a closed line (handEdge); below 0 inside it. Pieces whose box is further away than the nearest one so far, and does not lie right of the point, change nothing. */
    const handSide = ({ P, box }, x, y) => {
        const n = P.length;
        let d = 1e12, inside = false;
        for (let b = 0; b < box.length; b += 4) {
            const dx = Math.max(box[b] - x, 0, x - box[b + 2]), dy = Math.max(box[b + 1] - y, 0, y - box[b + 3]);
            if (dx * dx + dy * dy > d + 1e-3 && (dy > 0 || x > box[b + 2] + 1e-3)) continue;
            const from = b / 4 * HAND_BLOCK * 2, to = Math.min(n, from + HAND_BLOCK * 2);
            for (let i = from, j = (from || n) - 2; i < to; j = i, i += 2) {
                const ax = P[i], ay = P[i + 1], bx = P[j], by = P[j + 1], ex = bx - ax, ey = by - ay;
                const t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)), qx = x - ax - ex * t, qy = y - ay - ey * t, q = qx * qx + qy * qy;
                if (q < d) d = q;
                if ((ay > y) !== (by > y) && x < ex * (y - ay) / ey + ax) inside = !inside;
            }
        }
        return (inside ? -1 : 1) * Math.sqrt(d);
    };
    /** The outlines of a world: far(x, y) gives, on the world's own map, how far a point is from the coast (below 0: on land) and from the border of each region. */
    const handLines = (key) => handOnce('lines', key, (F) => {
        const flat = (text, amp) => handEdge(Float64Array.from(handRough(F, handLine(F, text), amp).flat())), coast = F.coast.map(c => flat(c, 21)), borders = F.regions.map(r => flat(r.border, 17)), isles = handSpots(F.isles, 1, 1);
        return { count: borders.length + 1, far: (i, x, y) => (i ? handSide(borders[i - 1], x, y) : Math.min(...coast.map(c => handSide(c, x, y)), ...isles.map(q => Math.hypot(x - q.x, y - q.y) - q.r))) };
    });
    /** From those distances (dist(0) the coast, dist(1 ...) the regions): [how far inland, the region, how far to the next region]. */
    const handWhere = (F, dist) => {
        let first = 1e9, second = 1e9, region = 0;
        F.regions.forEach((r, i) => {
            if (r.over) return;
            const d = dist(i + 1);
            if (d < first) { second = first; first = d; region = i; } else if (d < second) second = d;
        });
        let border = second - first;
        F.regions.forEach((r, i) => {       // small countries lie over the large region they are part of
            if (!r.over) return;
            const d = dist(i + 1);
            if (d < 0) { region = i; border = -d * 2; } else border = Math.min(border, d * 2);
        });
        return [-dist(0), region, border];
    };
    /** Which region a point of the map lies in; -1 for the sea. */
    const handHome = (key) => handOnce('home', key, (F) => (x, y) => { const [inland, region] = handWhere(F, (n) => handLines(key).far(n, x / F.scale, y / F.scale)); return inland > 0 ? region : -1; });
    /** What 018 map-land needs to draw a world (w.fix). The distances stand on a grid: a picture asks for them a million times. */
    const handGround = (key) => handOnce('ground', key, (F) => {
        const u = F.scale, step = 10, W = 200, H = F.rows || 122, from = -80, { count, far } = handLines(key);
        const grids = Array.from({ length: count }, () => new Float32Array(W * H)), side = 10, slack = Math.SQRT2 * step * (side / 2 + 1);
        // square by square: a region that is too far from all of it to be the nearest or the second there (handWhere asks for no more) gets the least it can be away
        for (let J = 0; J < H; J += side) for (let I = 0; I < W; I += side) {
            const mid = grids.map((_, n) => (n ? far(n, from + (I + side / 2) * step, from + (J + side / 2) * step) : 0)), plain = mid.filter((_, n) => n && !F.regions[n - 1].over).sort((p, q) => p - q);
            const second = plain.length > 1 ? plain[1] + slack : 1e9, border = second - plain[0] + slack;
            for (let n = 0; n < count; n++) {
                const g = grids[n], least = mid[n] - slack, off = n > 0 && (F.regions[n - 1].over ? least * 2 > border + 1 : least > second + 1);
                for (let j = J; j < Math.min(H, J + side); j++) for (let i = I; i < Math.min(W, I + side); i++) g[j * W + i] = (off ? least : far(n, from + i * step, from + j * step)) * u;
            }
        }
        const sdf = (X, Y) => {
            const x = clamp((X / u - from) / step, 0, W - 1.01), y = clamp((Y / u - from) / step, 0, H - 1.01), i = x | 0, j = y | 0, a = x - i, b = y - j, k = j * W + i;
            return handWhere(F, (n) => { const g = grids[n]; return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + W] * (1 - a) + g[k + W + 1] * a) * b; });
        };
        const spots = Object.fromEntries(['rock', 'wood', 'sand', 'bog', 'red', 'dead', 'snow', 'isle', 'isles'].map(k => [k, handSpots(F[k], u)]));
        return {
            ...spots, lake: handSpots(F.lake, u, 1), sdf, pts: [], fall: F.fall, redTone: F.redTone, ground: F.regions.map(r => r.ground),
            rivers: F.rivers.map(r => handLine(F, r).map(([x, y]) => ({ x: x * u, y: y * u })))
        };
    });

    /** The numbers of the places in one, on a standard map only those of its list: what a chat adds decides nothing about the drawing. */
    const handKids = (n, by) => (n.std ? n.children.filter(c => by.has(c) && by.get(c).std) : n.children);
    const HAND_GROUP = -1;          // the name that the tiny countries share is no place of the book: a click on it goes closer
    /** The name as a map writes it: "First City Kyo" is Kyo, "The Karsten Domain Estate" the Karsten Estate. */
    const handName = (s) => s.replace(/^(?:\w+ City of|(?:First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth) City) (?=\S)/, '').replace(/^The (?=\S+ (?:Domain|Estate)$)/, '').replace(/ Domain Estate$/, ' Estate');
    /**
     * Puts the places of a location book on the map of a world: those the map knows where they belong, the rest by the book's own words ("Hanumas (south-west)"
     * among the neighbours of a village), what is left on free ground of its country. nodes: the book's places; spotOf(n): what the drawing needs of one,
     * callsOf(n): its names, more than one where it grows (bookMap); null when the book is not of this world. Positions are in the units of the land drawing.
     * Of a standard map (std, 018 map-book) the list says where the others go (at); only what a chat adds to it is placed here, and moves nothing.
     * Returns { hand, u (the units of the land drawing in one of the map's), seed, mid, places, regions, group, lands, areas, lanes, walls, link }; id is null where the book has no such place.
     */
    function handLayout(key, nodes, spotOf, callsOf) {
        const F = MAP_WORLDS[key], u = F.scale, by = new Map(nodes.map(n => [n.id, n])), at = (x, y) => ({ x: x * u, y: y * u });
        const plain = (n) => n.name.replace(/\u2019/g, "'"), kids = (n) => (n ? n.children.map(i => by.get(i)).filter(Boolean) : []), used = new Set();
        const free = (n) => !used.has(n) && !n.generic, std = nodes.some(n => n.std), listed = std ? nodes.filter(n => n.std) : nodes, most = (list) => list.reduce((a, b) => (!a || kids(b).length > kids(a).length ? b : a), null);
        const take = (n) => { if (n) used.add(n); return n; }, words = (q, n) => new RegExp(q || `^${n}`, 'i');
        const countries = F.regions.map(r => (r.book ? take(most(listed.filter(n => free(n) && r.book.test(plain(n))))) : null));
        const lands = (F.lands || []).map(l => {
            const n = countries[F.regions.findIndex(r => String(r.book) === String(l.book))] || take(most(listed.filter(k => free(k) && l.book.test(plain(k)))));
            return { id: n ? n.id : null, name: n ? n.name : l.name, label: l.name, pos: at(...l.label), regions: l.regions, view: l.view, sea: !!l.sea };
        });
        const known = F.regions.flatMap(r => [...handRows(r.places).map(q => words(q[4], q[0])), ...handRows(r.wild).map(q => words('', q[0]))]);
        const home = (n) => (F.home ? F.home(plain(n), n.level || '', by.has(n.parent) ? plain(by.get(n.parent)).toLowerCase() : '') : -1);
        const places = [], areas = [], open = [], named = new Map(), fixed = new Set();
        F.regions.forEach((r, i) => {
            const own = [...kids(countries[i]), ...nodes.filter(n => home(n) === i)].filter(free), near = [...own, ...own.flatMap(kids)];
            const called = (n, re) => free(n) && (re.test(plain(n)) || (n.stage && callsOf(n).some(s => re.test(s)))), find = (re) => take(near.find(n => (!std || n.std) && called(n, re)) || most(listed.filter(n => called(n, re))));
            for (const [name, sign, x, y, re, ours] of handRows(r.places)) {
                const n = find(words(re, name));
                if (!n && ours) continue;               // from a location book of its own: shown only where the chat's book has it
                const p = { ...(n ? spotOf(n) : { id: null, name, near: [], quiet: true }), kind2: n && n.stage ? spotOf(n).kind2 : sign, region: i, pos: at(+x, +y), ...(ours ? { guess: true } : {}) };
                places.push(p); named.set(name, p);
                if (n) fixed.add(n);
            }
            const wild = [];
            for (const [name, x, y, size, ours] of handRows(r.wild)) {
                const bare = name.replace(/^(Vast|Great|Sacred) /, ''), n = find(words('', bare === name ? name : `(${name.slice(0, -bare.length)})?${bare}`)) || (/^The /.test(name) ? null : find(words('', `The ${name}$`))) || near.find(k => / \/ /.test(k.name) && words(bare).test(plain(k)));
                if (!n && ours) continue;
                areas.push({ id: n ? n.id : null, name: n && !/ \/ /.test(n.name) ? n.name : name, pos: at(+x, +y), size: +size, region: i });
                if (n && !/ \/ /.test(n.name)) wild.push(n);
            }
            // what the map does not know: the rest of the country, what lies in a wild land, and what lies round a place whose other parts are places of their own
            const round = own.filter(n => fixed.has(n) && kids(n).filter(k => fixed.has(k)).length > 1).flatMap(kids).filter(k => !/^spot\b/i.test(k.kind || '') && !/\b(river|manor)\b/i.test(k.name));
            const rest = [...own.map(n => [n]), ...wild.flatMap(n => kids(n).map(k => [k, true])), ...round.map(k => [k])].filter(([n]) => free(n));
            for (const [n, deep] of rest) {
                if (used.has(n) || n.std || F.skip.test(plain(n)) || / \/ |[()]/.test(n.name) || /anywhere/i.test(n.level || '') || (n.stub && !(n.parent === (countries[i] || {}).id && n.summary && !kids(n).length) && (!kids(n).length || kids(n).some(k => fixed.has(k)))) || /\b(route|event)\b/i.test(n.kind || '') || (n.flags || []).some(f => /^route\b/i.test(f)) || known.some(re => re.test(plain(n)))) continue;
                used.add(n);
                const p = spotOf(n), town = p.kind2 === 'city' && !/\bcity\b/i.test(`${n.name} ${n.flags} ${p.note} ${String(n.summary).slice(0, 90)}`);        // a small town has the sign of a village
                open.push({ ...p, ...(town ? { kind2: 'village' } : {}), node: n, region: i, ...(deep ? { deep: true } : {}) });
            }
        });
        const stand = places.filter(p => p.id !== null).length;
        if (!std && (stand < HAND_LEAST || stand * HAND_SHARE < stand + open.length)) return null;

        // where the others go
        const { far } = handLines(key), seed = F.seed, lakes = handSpots(F.lake, 1, 1), spots = new Map(places.filter(p => p.id !== null).map(p => [p.id, p])), back = new Map();
        for (const a of areas) if (a.id !== null) spots.set(a.id, a);
        for (const n of nodes) for (const [m, way] of n.near || []) { if (!back.has(m)) back.set(m, []); back.get(m).push([n.id, way]); }
        const told = [];
        for (const n of listed) {
            if (!n.std || !n.std.at || used.has(n)) continue;
            const { x, y, region, deep, guess } = n.std.at, p = { ...spotOf(n), node: n, region, pos: at(x, y), told: true, ...(deep ? { deep } : {}), ...(guess ? { guess } : {}) };
            used.add(n); spots.set(p.id, p); told.push(p);
        }
        for (let pass = 0; pass < 4; pass++) {
            for (const p of open) {
                if (p.pos) continue;
                const reach = p.deep ? 0.4 : 1, L = 58 * reach;
                let x = 0, y = 0, sum = 0;
                const pull = (id, way, sign, weight) => {
                    const q = spots.get(id), d = HAND_WAYS[way];
                    if (!q || (!d && !pass)) return;
                    const w = weight || (d ? 1 : 0.3);
                    x += (q.pos.x / u + (d ? d[0] * L * sign : 0)) * w; y += (q.pos.y / u + (d ? d[1] * L * sign : 0)) * w; sum += w;
                };
                for (const [id, way] of p.node.near || []) pull(id, way, -1);
                for (const [id, way] of back.get(p.id) || []) pull(id, way, 1);
                if (!sum && pass) pull(p.node.parent, '', 1, 0.5);
                if (!sum && pass < 3) continue;
                const hint = hintOf(p), h = hint || { x: 0, y: 0 }, loose = sum ? 1 : hint ? 0.5 : 0.1, [lx, ly] = F.regions[p.region].label, tx = sum ? x / sum : lx + h.x * 200, ty = sum ? y / sum : ly + h.y * 110;
                const R = rng(seed ^ hash(p.name)), others = [...places, ...told].map(q => q.pos);
                let best = null, least = 1e9;
                for (let k = 0; k < 160; k++) {
                    const a = R() * TAU, r = (sum ? 90 * reach : hint ? 240 : 420) * Math.sqrt(R()), px = tx + Math.cos(a) * r, py = ty + Math.sin(a) * r;
                    const gap = Math.min(999, ...others.map(q => Math.hypot(q.x / u - px, q.y / u - py)));
                    const cost = r * loose + Math.max(0, (p.deep ? 22 : 40) - gap) * 3 - (sum ? 0 : Math.min(gap, 90));
                    if (cost >= least || lakes.some(q => Math.hypot(q.x - px, q.y - py) < q.r + 12)) continue;
                    if (far(0, px, py) > -16 || far(p.region + 1, px, py) > 8) continue;           // in the sea, or not in its country: seen at once
                    const [, region, border] = handWhere(F, (n) => far(n, px, py));
                    if (region !== p.region || border < 14) continue;
                    least = cost; best = at(px, py);
                }
                if (!best) continue;
                p.pos = best;
                p.told = true;
                if (!sum) p.guess = true;
                spots.set(p.id, p); told.push(p);
            }
        }
        const all = [...places, ...told.map(({ node, ...p }) => p)], gap = (F.gap || 25) * u, late = (p) => !!p.guess || !fixed.has(by.get(p.id)) && p.id !== null, share = (a, b) => (a.added !== b.added ? (a.added ? 1 : 0) : late(a) ? 0.8 : late(b) ? 0.2 : 0.5);
        const isles = handSpots(F.isles, u);
        for (const p of all) {
            p.label = handName(p.name);
            // too unsure for the picture of the whole world; or a world we know well, and this is one of the small things a book adds
            if (F.full ? !fixed.has(by.get(p.id)) && p.id !== null : p.guess && lands.length && !isles.some(q => Math.hypot(q.x - p.pos.x, q.y - p.pos.y) < 6 * u)) p.vague = true;
        }
        for (let k = 0, moved = true; k < 50 && moved; k++) {       // apart where two signs would lie on each other; what we placed ourselves gives way
            moved = false;
            for (let i = 0; i < all.length; i++) {
                for (let j = i + 1; j < all.length; j++) {
                    const a = all[i], b = all[j], dx = b.pos.x - a.pos.x || 0.1, dy = b.pos.y - a.pos.y || 0.1, d = Math.hypot(dx, dy);
                    if (d >= gap) continue;
                    const m = (gap - d) / d * 0.5, give = share(a, b);
                    a.pos.x -= dx * m * give; a.pos.y -= dy * m * give;
                    b.pos.x += dx * m * (1 - give); b.pos.y += dy * m * (1 - give);
                    moved = true;
                }
            }
        }
        // roads: the map's own, and one from each place we added to the nearest neighbour the book gives it
        const no = new Map(all.map((p, i) => [p, i])), apart = (p, q) => Math.hypot(p.pos.x - q.pos.x, p.pos.y - q.pos.y), at2 = new Map(all.filter(p => p.id !== null).map(p => [p.id, p])), link = [];
        for (const s of handRows(F.roads)) {
            const [ends, name] = s[0].split('='), [a, b] = ends.split('>').map(q => named.get(q.trim()));
            if (a && b) link.push([no.get(a), no.get(b), ...(name ? [name] : [])]);
        }
        for (const p of all.slice(places.length)) {
            const list = [...(by.get(p.id).near || []), ...(back.get(p.id) || [])].map(q => at2.get(q[0])).filter(q => q && q !== p && q.region === p.region && (p.added || !q.added)), q = list.sort((a, b) => apart(a, p) - apart(b, p))[0];
            if (q && apart(p, q) < (p.deep ? 45 : 130) * u && !/forest|lake|mountain|place/.test(p.kind2)) link.push([no.get(p), no.get(q)]);
        }
        const regions = F.regions.map((r, i) => {
            const n = countries[i];
            return { id: n ? n.id : null, name: n ? n.name : r.name, label: r.name, note: r.note || '', kind2: 'nation', pos: at(...r.label), R: (r.R || (r.over ? 60 : 300)) * u, view: r.view, over: !!r.over, sea: !!r.sea, free: !!r.free, tiny: !!r.tiny, spill: !!r.spill };
        });
        const sea = (s) => { const [a, m, b] = s.split('|'); return [named.get(a), ...handLine(F, m).map(([x, y]) => ({ pos: at(x, y) })), named.get(b)].filter(Boolean).map(p => ({ x: p.pos.x, y: p.pos.y })); };
        const group = F.group ? { id: HAND_GROUP, name: F.group.name, pos: at(...F.group.label), R: 200 * u, regions: F.regions.flatMap((r, i) => (r.tiny ? [i] : [])) } : null;
        const walls = (F.walls || []).map(s => handLine(F, s).map(([x, y]) => at(x, y)));
        return { hand: key, u, seed, mid: handView(F, F.view), places: all, regions, group, lands, areas, lanes: (F.lanes || []).map(sea), walls, link };
    }
    /**
     * What each place of the book shows of a hand-laid land: look(id) gives { view { x, y, w, h }, focus (the numbers of the regions looked at), far, deep }
     * for the world itself, its continents, its countries, and a place whose own places stand on the map; null for all others.
     */
    function handLand(key, land, by) {
        if (!land) return null;
        const F = MAP_WORLDS[key], u = F.scale, above = (id) => { const out = []; for (let n = by.get(id); n; n = by.get(n.parent)) out.push(n.id); return out; };
        const found = [...land.regions, ...land.lands].filter(r => r.id !== null).map(r => above(r.id).slice(1)), whole = new Set(found.length ? found[0].filter(id => found.every(a => a.includes(id))) : []);
        const spots = new Map([...land.areas, ...land.places].filter(p => p.id !== null).map(p => [p.id, p]));
        const box = (list, pad, least) => {
            const x = list.map(p => p.pos.x), y = list.map(p => p.pos.y), a = Math.min(...x), b = Math.max(...x), c = Math.min(...y), d = Math.max(...y);
            return { x: (a + b) / 2, y: (c + d) / 2, w: Math.max(least * u, b - a + pad * 2 * u), h: Math.max(least * 0.6 * u, d - c + pad * 1.6 * u) };
        };
        const part = (list, view) => ({ view: view ? handView(F, view) : box([...land.places.filter(p => !p.added), ...land.areas].filter(p => list.includes(p.region)).concat(list.map(i => land.regions[i])), 70, 300), focus: list });
        const look = (id) => {
            if (whole.has(id)) return { view: land.mid, far: true };
            const L = land.lands.find(l => l.id === id), i = land.regions.findIndex(r => r.id === id);
            if (L) return part(L.regions, L.view);
            if (i >= 0 && land.regions[i].tiny) return { view: { ...land.regions[i].pos, w: 270 * u, h: 170 * u }, focus: land.group.regions };      // among its neighbours, all of them small
            if (i >= 0) {       // the realm that the story founds takes places of other countries: they are at home in it too
                const r = land.regions[i], held = F.regions[i].founded ? land.places.filter(p => handLines(key).far(i + 1, p.pos.x / u, p.pos.y / u) < 0).map(p => p.region) : [];
                return { ...part([i], r.view), focus: [...new Set([i, ...held])] };
            }
            const n = by.get(id), own = spots.get(id), list = handKids(n, by), inside = list.map(c => spots.get(c)).filter(Boolean), said = !!n.std && n.std.pic === 'land';
            const league = said ? land.regions.map((r, q) => (r.id !== null && (above(r.id).includes(id) || n.children.includes(r.id)) ? q : -1)).filter(q => q >= 0) : [];
            if (league.length > 1) return part(league);        // several countries together
            if (inside.length < (own || said ? 1 : 2) || inside.length * 2 < list.length) return null;
            return { view: box([...inside, ...(own ? [own] : [])], 60, 260), focus: [...new Set(inside.map(p => p.region))], deep: true };
        };
        return { land, look };
    }
    const handView = (F, [x, y, w, h]) => ({ x: x * F.scale, y: y * F.scale, w: w * F.scale, h: h * F.scale });

    // ── the towns and houses drawn by hand ──
    const MAP_TOWNS = { rezero: TOWNS_REZERO, mushoku: TOWNS_MUSHOKU, overlord: () => [...TOWNS_OVERLORD(), ...DEPTHS_OVERLORD()], tensura: () => [...TOWNS_TENSURA(), ...DEPTHS_TENSURA()], cote: TOWNS_COTE };
    const MAP_HOUSES = { rezero: HOUSES_REZERO, mushoku: HOUSES_MUSHOKU, overlord: HOUSES_OVERLORD, cote: HOUSES_COTE };
    const handDrawn = (what, key) => { const all = what === 'town' ? MAP_TOWNS : MAP_HOUSES, world = handFamily(key); return all[world] ? handOnce(what, world, () => all[world]()) : []; };
    const handPlain = (name) => name.toLowerCase().replace(/\u2019/g, "'").replace(/^the /, '').replace(/, below$| \(.*\)$/, '');
    /** The names written on a drawn house: rooms, and what a floor or the garden says besides; and the parts of the house a floor is known by (also). */
    const houseWords = (H) => [...H.floors.flatMap(f => [...f.rooms, ...(f.names || []), ...(f.also || []).map(n => [n])]), ...(H.outside ? H.outside.names : [])].map(q => q[0]).filter(Boolean);
    /** The names written on a drawn town, or on the board of pictures that stands for one. */
    const townWords = (T) => (T.tiles ? T.tiles.map(t => t.name) : T.names.map(q => q[0]));
    /**
     * The drawing of a place of the book (what: 'town' or 'house'), or null: { what, world, no (its number), ids { name: id of the book's place }, said { name:
     * what the book calls it, for a name with the player's in it } }. The name alone is not enough: at least three of the places the book has in it, or half
     * of them, must stand on the drawing. A drawing may write a name its own way (as: { its name: the book's, or the names of several books }), and be one part of a larger ground (wide: what the
     * book has anywhere on that ground is found too); names as handPlain gives them.
     */
    function handPicture(what, key, n, by) {
        const above = by.get(n.parent), no = handDrawn(what, key).findIndex(d => d.book.test(n.name) && (!d.of || (above && d.of.test(above.name))));
        if (no < 0 || !n.children.length) return null;
        const D = handDrawn(what, key)[no], names = what === 'town' ? townWords(D) : houseWords(D), found = new Map(), kids = (q) => q.children.map(i => by.get(i)).filter(Boolean);
        // what lies in it, the nearest first; then what lies beside it
        const under = (top) => { const list = [top]; for (let i = 0; i < list.length; i++) for (const k of kids(list[i])) if (!list.includes(k)) list.push(k); return list.slice(1); };
        for (const q of [...under(n), ...(n.near || []).map(q => by.get(q[0])).filter(Boolean), ...(above ? [above, ...(D.wide ? under(above) : kids(above))] : [])]) if (!found.has(handPlain(q.name))) found.set(handPlain(q.name), q.id);
        const ids = {}, said = {};
        for (const q of names.map(handPlain)) {
            const rest = q.split('{{user}}')[1], k = rest ? [...found.keys()].find(b => b.endsWith(rest) && b.length > rest.length) : found.has(q) || !D.as || !D.as[q] ? q : [].concat(D.as[q]).find(b => found.has(b));       // the book has the player's own name there
            if (!found.has(k)) continue;
            ids[q] = found.get(k);
            if (rest) said[q] = by.get(ids[q]).name;
        }
        const on = new Set(Object.values(ids)), own = handKids(n, by), hits = own.filter(i => on.has(i)).length;
        // a board of pictures shows only what the book has: with one picture it is none
        return (D.tiles ? hits > 1 : hits >= HAND_LEAST || hits * 2 >= own.length) ? { what, world: key, no, ids, said } : null;
    }
    const handNames = (list, ids) => list.map(([name, x, y, z, dy, cls = 'name', size = 0]) => [name, x, y, z, dy, cls, size, ids[handPlain(name)]]);
    /** The signs a drawing gives its places, as handPicture found it: [[id, sign]]. A town or a house has them as { sign: 'name, name' }, a drawing of many floors on each floor. */
    const handSigns = (P) => {
        if (!P) return [];
        const D = handDrawn(P.what, P.world)[P.no], floors = D.cut ? [D.surface, ...D.floors].filter(f => f.sign).flatMap(f => [f.book, ...(f.also || [])].map(n => [n, f.sign])) : [];
        const named = Object.entries(D.signs || {}).flatMap(([sign, names]) => names.split(', ').map(n => [n, sign]));
        return [...floors, ...named].map(([n, sign]) => [P.ids[handPlain(n)], sign]).filter(q => q[0] !== undefined);
    };
    /** A drawn town as townLayout gives one; o: see there. */
    function handTown({ world, no, ids }, o) {
        const T = handDrawn('town', world)[no];
        if (T.models) return depthLayout(T, ids, o);
        if (T.tiles) return boardLayout(T.tiles.map(t => ({ ...t, id: ids[handPlain(t.name)] })).filter(t => t.id !== undefined), T.high, !!o.narrow);
        return {
            hand: true, still: !!T.still, note: T.note, line: T.line, names: handNames(T.names, ids), view: T.view, phone: T.phone, relief: T.relief || ((cam) => townRelief(T.C, cam)),
            ...(T.paint ? { paint: T.paint, own: !!T.own } : {}), ...(T.rooms ? { rooms: T.rooms.map(r => [...r, '', ids[handPlain(r[0])]]) } : {})
        };
    }
    const FLOOR_TILE = -100;        // the picture of floor n on a board of all floors is no place of the book: it has the id FLOOR_TILE - n
    /** A drawn house as houseLayout gives one; a board of all its floors, or its garden, is the first of the floors. o: { narrow }. */
    function handHouse({ world, no, ids, said }, o = {}) {
        const H = handDrawn('house', world)[no], out = H.outside || H.board ? 1 : 0;
        const named = (name) => (name.includes('{{user}}') ? said[handPlain(name)] || '' : name);
        const inside = H.floors.map(f => ({ ...f, rooms: f.rooms.map(r => [named(r[0]), ...r.slice(1), ids[handPlain(r[0])]]), names: f.names && handNames(f.names, ids), says: H.says, also: (f.also || []).map(n => ids[handPlain(n)]).filter(v => v !== undefined) }));
        const board = H.board && boardLayout(inside.map((f, i) => ({ name: f.name, sub: f.sub, id: FLOOR_TILE - i - out, picture: { paint: inRelief(f.relief) }, cam: H.board.cam })).reverse(), H.board.high, !!o.narrow);
        const before = board ? { ...board, picture: board, name: 'All floors', short: 'All', floor: null } : H.outside && { ...H.outside, floor: null, name: 'Outside', short: 'Outside', rooms: [], names: handNames(H.outside.names, ids) };
        const floors = [...(before ? [before] : []), ...inside];
        return {
            hand: true, still: !!H.still, floors, first: board ? 0 : H.first + out, tile: (id) => (board && id <= FLOOR_TILE ? FLOOR_TILE - id : null), tileOf: (i) => (board ? FLOOR_TILE - i : null), view: H.view, phone: H.phone, names: (i) => floors[i].names || roomNames(floors[i]),
            relief: (i, cam) => (floors[i].relief ? floors[i].relief(cam) : houseRelief(H, i - out, cam))
        };
    }
