    // ───────── The Map card: world, country, city, house and floor, room, on one card (Wave 4L) ─────────
    // It opens where you are, and the trail leads out again. What is drawn comes from the standard map of the story's world (Wave 4M), else from the location
    // book, or without one from the places the story has named; a house shows the story's own plan first. 141 makes the pictures, 018 map-marks writes the names over them, 140 gives the floor plan's parts.
    const MAP_ZOOMS = [100, 150, 200, 300];
    const MAP_DIRS = { n: 'North', ne: 'North-east', e: 'East', se: 'South-east', s: 'South', sw: 'South-west', w: 'West', nw: 'North-west' };
    const MAP_CHIPS = 6;            // a house with more floors than this has their short names on its buttons
    const MAP_FAR = 80;             // a land with more places than this shows its regions and capitals first, the rest as dots
    const MAP_LEGS = 5;             // the last stops of your way that are drawn on the roads
    let mapSorted = null;           // the places sorted for the drawing: { key, ... }, until the book or the story changes them
    let mapFrame = null;            // the picture's own element, kept over redraws: it does not blink and stays where it was scrolled to
    let mapRO = null;
    const mapRoads = new Map();     // view key → the roads its picture came with
    const mapLook = () => (/^(paper|parchment)$/.test((S() && S().uiTheme) || '') ? 'paper' : 'glass');
    const mapPlain = (s) => String(s || '').toLowerCase().replace(/^(the|an?)\s+/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const mapSame = (a, b) => !!mapPlain(a) && mapPlain(a) === mapPlain(b);
    const mapPinSvg = (size) => `<svg class="rpgc-dmap-pin" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="M12 22s-7-7-7-12.4a7 7 0 0 1 14 0C19 15 12 22 12 22z"/><circle cx="12" cy="9.6" r="2.6"/></svg>`;

    // ── what there is to show ──
    /**
     * The places the card draws: those of the standard map (std) with the texts of the location book, the location book's, or without either those the story has named. null while there are none, or while the Atlas is switched
     * off in Settings. M (018 bookMap) is null until the book has arrived.
     */
    function mapWorld() {
        const info = (state.hms && state.hms.atlas) || null, land = (state.hms && state.hms.land) || null;
        if (S()?.showAtlas === false) return null;
        if (info && info.count) {
            const A = state.atlasData && state.atlasData.version === info.version ? state.atlasData : null, trail = (info.trail || []).map(t => t.id);
            if (!A && !state.atlasReq && state.open.map !== false) { state.atlasReq = true; send({ type: 'atlas_get', chatId: state.chatId }); }
            if (!A || !A.nodes.length) return { book: true, info, trail, names: info.trail || [], M: null, hereId: info.here ? info.here.id : null };
            const root = trail.length ? trail[0] : A.roots[0];
            const series = land && land.series ? mapKit().handStage(land.series, A.nodes, land.hidden) : null;
            return mapSort({ std: !!A.standard, key: `book ${state.chatId} ${A.version} ${root}${series ? ` ${series}` : ''}`, series, book: true, info, trail, root, hereId: info.here ? info.here.id : null, land: land && land.version === A.version ? land : null, nodes: A.nodes, idx: state.atlasIndex });
        }
        if (!land || land.book || !(land.places || []).length) return null;
        const order = land.seen.map(q => q[0]), key = `story ${state.chatId} ${land.version} ${order.join()}`;
        const hereId = land.way.length ? land.way[land.way.length - 1] : order.length ? order[order.length - 1] : null;
        let nodes = mapSorted && mapSorted.key === key ? mapSorted.nodes : null;
        if (!nodes) {
            nodes = land.places.map(([name, parent, level], id) => ({ id, name, parent, level: level || null, children: [], tier: 0, kind: '', flags: [], near: [], notes: {}, summary: '', meta: {} }));
            for (const n of nodes) if (n.parent !== null) nodes[n.parent].children.push(n.id);
            for (let i = 1; i < land.way.length; i++) {         // places reached one after the other are neighbours
                const a = nodes[land.way[i - 1]], b = nodes[land.way[i]];
                if (a !== b && a.parent === b.parent && !a.near.some(q => q[0] === b.id)) a.near.push([b.id]);
            }
        }
        const trail = [];
        for (let n = nodes[hereId]; n; n = nodes[n.parent]) trail.unshift(n.id);
        return mapSort({ key, book: false, info: null, trail, root: trail.length ? trail[0] : land.root, hereId, land, nodes, order, idx: new Map(nodes.map(n => [n.id, n])) });
    }
    /** The places with what the card asks of them. The sorting is kept while they stay the same. */
    function mapSort(W) {
        if (!mapSorted || mapSorted.key !== W.key) mapSorted = { key: W.key, nodes: W.nodes, M: mapKit().bookMap({ nodes: W.nodes, root: W.root, order: W.order, series: W.series }) };
        const M = mapSorted.M, idx = W.idx, L = W.land || { seen: [], way: [], stages: [], hidden: [], shown: [] }, old = new Map();
        const chain = (id) => { const out = []; for (let n = idx.get(id); n; n = idx.get(n.parent)) out.push(n.id); return out; };
        const stage = new Map(L.stages.map(([around, now, hand]) => [around, { now, hand }])), hidden = new Set(L.hidden);
        for (const s of stage.values()) for (const n of mapStages(idx, s.now)) if (n.stage.n > 0 && n.stage.n < idx.get(s.now).stage.n) old.set(n.id, s.now);       // the town as it was: its spot is the town's of today
        const off = new Set([...hidden, ...old.keys()]), has = (id) => M.pictureOf(id);
        const up = (id) => chain(id).find(has) ?? W.root;
        const kids = (n) => n.children.filter(c => idx.has(c) && !off.has(c));
        return { ...W, M, land: L, chain, stage, hidden, off, old, seen: new Map(L.seen), has, up, kids, names: W.trail.map(id => idx.get(id)).filter(Boolean) };
    }
    /** The stages of the growing place that this one is a stage of, the first one first. */
    const mapStages = (idx, id) => { const n = idx.get(id), up = n && n.stage ? idx.get(n.parent) : null; return up ? up.children.map(c => idx.get(c)).filter(c => c && c.stage && c.stage.of === n.stage.of).sort((a, b) => a.stage.n - b.stage.n) : []; };
    /** Where the story's plan stands among the places: { house, room }, each a place or null. The names need not agree: the room you are in tells the house. */
    function mapPlanSpot(W, P) {
        if (!W || !W.M || !P || !P.rooms.length || !P.here) return { house: null, room: null };
        const map = P.maps.find(m => m.id === P.here.map), T = W.names;
        let room = -1, house = map ? T.findIndex(n => mapSame(n.name, map.name)) : -1;
        T.forEach((n, i) => { if (i && mapSame(n.name, P.here.name)) room = i; });
        if (house < 0 && room > 0) house = room - 1;
        if (house < 0) T.forEach((n, i) => { if (W.M.pictureOf(n.id) === 'house') house = i; });
        return { house: house < 0 ? null : T[house].id, room: room > house ? T[room].id : null };
    }
    /** The plan the story has of a place of the book, or null. */
    const mapStoryOf = (W, P, spot, id) => (!P || !P.boxes || !P.rooms.length ? null : id === spot.house ? P.maps.find(m => m.id === P.here.map) || null : P.maps.find(m => mapSame(m.name, W.idx.get(id).name)) || null);

    /**
     * The step the card shows: { step: 'place', id, book } (a land, a town, a house of the book), { step: 'house', map, id } (the story's plan), 'room',
     * or 'wait' (the book is being read). What you chose with a click stays until you ask where you are; else it is where you are.
     */
    function mapWhere(W, P, sq, spot) {
        const plan = !!P && P.rooms.length > 0, boxes = plan && P.boxes, room = !!sq || plan || (!!P && !W), want = state.mapAt;
        const house = (map, id) => ({ step: 'house', map: map || (P.here ? P.here.map : P.maps[0] && P.maps[0].id), id: id ?? spot.house });
        if (want && want.step === 'room' && room) return { step: 'room' };
        if (want && want.step === 'house' && boxes) return house(want.map, want.id);
        if (want && want.step === 'place' && W && W.M && W.idx.has(want.id)) {
            const id = W.up(want.id), own = want.book ? null : mapStoryOf(W, P, spot, id);
            return own ? house(own.id, id) : { step: 'place', id, book: !!want.book };
        }
        if (plan && P.here) return boxes ? house() : { step: 'room' };
        if (W) return W.M ? { step: 'place', id: W.up(W.hereId ?? W.root) } : { step: 'wait' };
        return boxes ? house() : room ? { step: 'room' } : null;
    }
    /** Look at something else: at = { step, id, map, book }, or null for where you are. sel: the place whose card opens with it. */
    function mapGo(at, sel = null) {
        mapHandStop();
        state.mapAt = at; state.atlasSel = sel; state.mapZoom = null; state.mapFloor = null;
        if (at && at.step === 'house' && at.map) { const m = planData() && planData().maps.find(x => x.id === at.map); if (m && !String(state.planFloor || '').startsWith(`${m.id}|`)) state.planFloor = null; }
        if (!at) { state.planFloor = null; state.planSel = null; }
        if (mapFrame) mapFrame.seek = true;
        render();
    }

    // ── the picture ──
    /** One place drawn: what 141 has to make of it (job, cam, height) and what is written over it (marks). */
    function mapView(W, at, sel) {
        const K = mapKit(), id = at.id, kind = W.M.pictureOf(id), hid = W.off, view = { key: `${W.key} ${kind} ${id}`, kind, id };
        const cap = (h) => Math.round(Math.min(h, Math.max(300, (window.innerHeight || 800) * 0.74)));
        let on, same = null;    // the places that have a spot on this picture; places that share the spot of another
        /** On a phone a wide picture opens closer: where you are, else at its middle. */
        const closer = (mid, names) => { view.zoom = mapNarrow() ? 200 : 100; view.mid = mid; view.posOf = (q) => { const n = names.find(x => x[7] !== undefined && x[7] === q); return n && { x: n[1], y: n[2] }; }; };
        /** Where you are on a board of pictures: at your spot on one of them, if it has a name there. names: that picture's; tile: its id. */
        const onBoard = (B, tile, names) => {
            const n = W.hereId === null ? null : W.chain(W.hereId).map(q => names.find(x => x[7] === q)).find(Boolean);
            return n ? B.on(tile, n[1], n[2], n[3]) : null;
        };
        if (kind === 'land') {
            // a town that has grown stands where its first stage stood
            const drawn = W.M.landOf(id), mine = mapMine(W, drawn.hand ? W.chain(id).find(q => W.M.whole(q)) ?? id : id), L = mapMovedLand(W, drawn, mine);        // a country of a drawn world is a part of that world's map
            const now = new Set([...W.stage.values()].map(s => s.now)), grown = new Map(L.turns.filter(t => now.has(t.id)).map(t => [t.at, t])), as = (q) => (grown.has(q) ? grown.get(q).id : q);
            const land = { ...L, places: L.places.map(p => (grown.has(p.id) ? { ...p, ...grown.get(p.id) } : p)).filter(p => !hid.has(p.id)), regions: L.regions.map(r => (hid.has(r.id) ? { ...r, id: null, name: '', label: '' } : r)), ...(L.areas ? { areas: L.areas.filter(a => !hid.has(a.id)) } : {}) };
            const all = [...land.places, ...land.regions.filter(r => r.name), ...(land.areas || []), ...(L.lands || [])].filter(p => p.id !== null), V = L.view || L.mid;
            on = new Set(all.map(p => p.id)); on.delete(id);
            view.posOf = (q) => (all.find(p => p.id === q && q !== id) || {}).pos;
            view.base = view.key; view.key += mapSpotKey(mine);
            if (W.land.version) {
                const first = new Map([...grown].map(([at, t]) => [t.id, at])), below = (q) => q !== id && W.chain(q).includes(id), grounds = [id, ...[...land.regions, ...(land.areas || []), ...(L.lands || [])].map(r => r.id).filter(q => W.idx.has(q) && below(q))];
                view.mine = mine; view.drawn = new Set(drawn.places.map(p => p.id)); view.stand = land.places.filter(p => p.id !== null && below(p.id));
                view.can = new Map(land.places.filter(p => p.id !== null).map(p => [p.id, { id: first.get(p.id) ?? p.id, ...p.pos }]));
                view.free = [...new Set(grounds.flatMap(q => W.kids(W.idx.get(q))))].filter(q => !on.has(q) && !W.idx.get(q).generic);
            }
            view.many = L.hand ? !!L.far : land.places.length > MAP_FAR;
            view.hand = L.hand; view.deep = !!L.deep; view.group = L.far ? L.group : null;
            if (L.hand && !L.far) { view.zoom = mapNarrow() ? 200 : 100; view.mid = V; }        // a hand-laid country is too wide for a phone: it opens closer, where you are
            view.guess = (p) => { const q = land.places.find(x => x.id === p); return !W.book || !!(q && q.guess); };
            const foot = (w) => (L.hand && L.far && w < 520 ? 48 * V.w / w : 0);         // on a phone the whole of a world stands above the buttons
            view.cam = (w, h) => K.fitView(w < 520 && !L.hand ? { ...V, w: V.w - 130 } : { ...V, y: V.y + foot(w) / 2, h: V.h + foot(w) }, w, h);
            view.height = (w) => cap(L.hand && L.far ? w * (V.h + foot(w)) / V.w : w < 520 ? w * 1.12 : w * (L.hand ? clampNum(V.h / V.w, 0.45, 0.8) : 0.6));
            view.job = { kind, world: L, deep: view.deep, ...(W.book ? {} : { seen: W.order }) };
            view.marks = (o) => {
                const known = mapRoads.get(view.key) || mapRoads.get(`${view.base} ~`), roads = known ? known.map(r => ({ ...r, a: as(r.a), b: as(r.b) })).filter(r => !hid.has(r.a) && !hid.has(r.b)) : undefined, way = roads && mapWay(W, roads, view.spotOf);
                mapKeys(mapFrame, { road: !!roads && !o.far && roads.length > (way ? way.size : 0), came: !!(way && way.size) && !o.far, of: view.key });
                return K.landMarks({ ...o, here: o.here === id ? null : o.here, land: { ...land, roads }, way, focus: L.focus });        // no pin on the picture of the very land you are in
            };
        } else if (kind === 'town') {
            const town = W.M.townOf(id), off = town.hand ? Object.values(town.hand.ids).filter(q => hid.has(q)) : [], T = K.townLayout(town, { narrow: mapNarrow(), off });
            // how many places lie in one: right in it, 'deep' = in its parts, 'all' = each one below it (a book may list a place in two others)
            const inside = (q, how) => {
                const at = (k) => W.kids(W.idx.get(k)), own = at(q), all = new Set(own);
                if (how === 'all') for (const k of all) for (const c of at(k)) all.add(c);
                return how === 'deep' ? own.reduce((s, k) => s + at(k).length, 0) : all.size;
            };
            const many = (n) => (n[8] ? [...n.slice(0, 8), { ...n[8], sub: [n[8].sub, n[8].count && n[7] !== undefined ? mapMany(inside(n[7], n[8].count)) : ''].filter(Boolean).join(' \u00B7 ') }] : n);
            const mine = mapMine(W, id), loose = !T.rooms && !T.whole && !!W.land.version;        // a picture in tiles, rooms or floors stays as it is
            const names = mapMovedNames(W, T.names.filter(n => !hid.has(n[7])).map(many), loose ? mine : { spots: new Map() }), rooms = T.rooms && T.rooms.filter(r => !hid.has(r[6]));
            on = new Set(names.map(n => n[7]).filter(v => v !== undefined));
            same = T.same || null; view.note = T.note; view.high = !!T.high; view.whole = !!T.whole; view.board = !!T.board;
            if (T.whole) view.key += mapNarrow() ? ' narrow' : '';
            if (off.length) view.key += ` ${off.join('-')}`;
            if (loose) {
                const at = (n) => { const [x, y] = K.onPicture({ w: 2, h: 0, cam: { x: 1, y: 0, w: 2 } }, n[1], n[2], n[3]); return { x, y }; };
                view.mine = mine; view.drawn = new Set(T.names.map(n => n[7])); view.free = W.kids(W.idx.get(id)).filter(q => !on.has(q) && !W.idx.get(q).generic);
                view.can = new Map([...names].reverse().filter(n => n[7] !== undefined && n[7] !== id).map(n => [n[7], { id: n[7], ...at(n) }]));
                view.stand = [...view.can].map(([q, c]) => ({ id: q, name: W.idx.get(q).name, kind2: W.M.kindOf(q), pos: { x: c.x, y: c.y } }));
            }
            view.cam = (w, h) => K.fitView(w < 520 && !T.hand ? T.phone : T.view, w, h);
            view.height = (w) => (T.whole ? Math.round(w * T.view.h / T.view.w) : cap(w < 520 ? w * 1.05 : w * (T.hand ? T.view.h / T.view.w : 0.64)));       // a cut through many floors is as high as it is
            if (T.phone && T.hand) closer(T.phone, names);
            view.hand = T.hand; view.job = { kind, town, off, narrow: mapNarrow() };
            view.marks = (o) => {
                const t = T.board && o.here !== null && W.M.pictureOf(o.here) === 'town' ? K.townLayout(W.M.townOf(o.here), { narrow: false, off }).names : null;
                return K.groundMarks({ ...o, names, rooms, line: T.line, north: !T.still, pin: t && onBoard(T, o.here, t) });
            };
        } else {
            const house = W.M.houseOf(id), H = K.houseLayout(house, { narrow: mapNarrow() }), idsOf = (i) => new Set([...H.floors[i].rooms.map(r => r[6]), ...H.names(i).map(n => n[7])].filter(v => v !== undefined));
            // the floor of a room: the one it is a room of, before one that only has its name (the garden, first in a drawn house, has some of those)
            const floorOf = (q) => [(f) => f.rooms.some(r => r[6] !== undefined && r[6] === q), (f, k) => k > 0 && idsOf(k).has(q), (f, k) => idsOf(k).has(q), (f) => !!f.also && f.also.includes(q)].map(is => H.floors.findIndex(is)).find(k => k >= 0);
            const at = [sel, W.hereId].map(floorOf).find(k => k !== undefined);
            const i = state.mapFloor && state.mapFloor.of === id && H.floors[state.mapFloor.i] ? state.mapFloor.i : at ?? H.first;
            view.floor = i; view.floors = H.floors.map((f, k) => ({ i: k, name: f.name, short: f.short, floor: f.floor })); view.tile = H.tile;
            view.key += ` ${i}`;
            const F = H.floors[i], V = F.view || H.view, names = H.names(i).filter(n => !hid.has(n[7])), rooms = F.rooms.filter(r => !hid.has(r[6]));
            on = new Set([...idsOf(i)].filter(v => !hid.has(v)));
            view.cam = (w, h) => K.fitView(V, w, h);
            if (F.picture) {        // all floors on one board: a floor stands for the rooms on it
                view.key += mapNarrow() ? ' narrow' : ''; view.board = view.whole = true;
                same = new Map(H.floors.flatMap((f, k) => (k ? [...idsOf(k), ...f.also].map(q => [q, H.tileOf(k)]) : [])));
            }
            view.height = (w) => F.picture ? Math.round(w * V.h / V.w) : cap(H.hand ? w * (w < 520 ? 1.05 : Math.max(0.63, V.h / V.w)) : Math.max(230, w * V.h / V.w) + 104);          // the garden round it is where the buttons stand
            if (H.hand && V.w > 60 && !F.picture) closer(F.phone || H.phone, names);
            view.hand = H.hand; view.note = F.note; view.job = { kind, house, floor: i, narrow: mapNarrow() };
            view.marks = (o) => K.groundMarks({ ...o, names, rooms: rooms.length ? rooms : undefined, north: H.hand && !H.still && !F.picture, pin: F.picture && o.here !== null ? onBoard(F.picture, o.here, H.names(H.tile(o.here))) : null });
        }
        view.spotOf = (q) => (q === null || q === undefined ? null : W.chain(q).map(x => W.old.get(x) ?? x).map(x => (same && same.get(x)) ?? x).find(x => on.has(x)) ?? null);
        view.here = view.spotOf(W.hereId);
        view.sel = view.spotOf(sel);
        view.base = view.base || view.key;
        if (view.can) {
            view.pic = mapMine(W, id).pic; view.choice = view.stand;
            if (view.pic && view.pic.on && view.stand.length) mapOnPicture(W, view, view.stand, view.pic);
            else if (state.mapMove === id) view.sel = state.mapHeld && view.can.has(state.mapHeld.id) ? state.mapHeld.id : null;
        }
        return view;
    }
    /** The roads between the last places you came through: a Set of "a-b". */
    function mapWay(W, roads, spotOf) {
        const to = new Map(), out = new Set(), stops = [];
        for (const r of roads) for (const [a, b] of [[r.a, r.b], [r.b, r.a]]) to.has(a) ? to.get(a).push(b) : to.set(a, [b]);
        for (const id of W.land.way) { const s = spotOf(id); if (s !== null && s !== stops[stops.length - 1]) stops.push(s); }
        const last = stops.slice(-MAP_LEGS);
        for (let i = 1; i < last.length; i++) {
            const from = new Map([[last[i - 1], null]]), queue = [last[i - 1]];
            while (queue.length && !from.has(last[i])) { const a = queue.shift(); for (const b of to.get(a) || []) if (!from.has(b)) { from.set(b, a); queue.push(b); } }
            for (let b = from.has(last[i]) ? last[i] : null; b !== null && from.get(b) !== null; b = from.get(b)) out.add(`${from.get(b)}-${b}`);
        }
        return out;
    }
    const mapZoomNow = (view) => (state.mapZoom && state.mapZoom.key === view.base ? state.mapZoom.z : view.zoom || 100);
    const mapMany = (n) => (n ? `${n} place${n === 1 ? '' : 's'}` : '');
    const mapNarrow = () => ((mapFrame && mapFrame.w) || root.clientWidth || 999) < 520;

    /** The element of the picture, made once: a box that scrolls when zoomed in; in it the whole picture, the sharp part of it, and the marks. */
    function mapFrameEl() {
        if (mapFrame) return mapFrame;
        const pic = () => h('img', { class: 'rpgc-dmap-pic', alt: '', draggable: 'false', hidden: true });
        const base = pic(), sharp = pic(), over = h('div', { class: 'rpgc-dmap-over' }), pz = h('div', { class: 'pz' }, base, sharp, over);
        const el = h('div', { class: 'rpgc-dmap-frame', role: 'group' }, pz);
        const F = mapFrame = { el, pz, base, sharp, over, view: null, spots: [], x: 0, y: 0, focus: null, drawn: '', timer: 0, hold: null };
        el.addEventListener('scroll', () => { if (!el.isConnected || F.busy) return; F.x = el.scrollLeft; F.y = el.scrollTop; clearTimeout(F.timer); F.timer = setTimeout(mapSharp, 220); }, { passive: true });
        // a click takes the mark it hits, or the nearest one that a finger would have meant
        const size = () => pz.getBoundingClientRect().width / (pz.offsetWidth || 1) || 1, on = (e) => { const r = pz.getBoundingClientRect(), k = size(); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
        const at = (e) => {
            const hit = e.target.closest && e.target.closest('[data-place]');
            if (hit) return Number(hit.dataset.place);
            const [x, y] = on(e);
            const near = F.spots.map(([id, a, b, far]) => [Math.hypot(a - x, b - y) / far, id]).filter(q => q[0] <= 1).sort((a, b) => a[0] - b[0])[0];
            return near ? near[1] : null;
        };
        el.addEventListener('click', (e) => { if (F.dragged) { F.dragged = false; return; } if (mapHandMode()) { mapHandClick(e, ...on(e)); return; } const id = at(e); if (id !== null) mapPick(id); });
        el.addEventListener('keydown', (e) => {
            const mark = e.target.closest && e.target.closest('[data-place]'); if (!mark) return;
            const id = Number(mark.dataset.place), dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
            const can = mapHandMode() ? F.view.can.has(id) : null;       // null: nothing can be moved now
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (can === false) return;
                F.focus = id;
                if (can) { state.mapHeld = { id, armed: true }; render(); } else mapPick(id);
                return;
            }
            if (!dir) return;
            e.preventDefault();
            if (can) { mapHandKey(id, dir, e.shiftKey); return; }
            const own = F.spots.find(q => q[0] === id); if (!own) return;
            // the nearest in that direction; what lies more beside than ahead only when there is nothing else
            const next = F.spots.filter(q => q[0] !== id).map(q => { const dx = q[1] - own[1], dy = q[2] - own[2], ahead = dx * dir[0] + dy * dir[1], aside = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]); return [ahead > 1 ? ahead + aside * 2 + (aside > ahead * 2 ? 1e5 : 0) : Infinity, q[0]]; }).sort((a, b) => a[0] - b[0])[0];
            if (next && next[0] < Infinity) mapFocusMark(next[1]);
        });
        // a mouse drags the zoomed picture; a finger scrolls it by itself
        el.addEventListener('pointerdown', (e) => {
            if (mapHandMode() && !F.hold && (e.pointerType !== 'mouse' || e.button === 0)) { const id = mapHandAt(e, ...on(e)); if (id !== null) { mapHandTake(e, id); return; } }
            if (e.pointerType === 'mouse' && e.button === 0 && mapZoomNow(F.view) > 100) F.drag = { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop };
        });
        el.addEventListener('touchmove', (e) => { if (F.hold) e.preventDefault(); }, { passive: false });         // the finger moves a place, not the page
        el.addEventListener('pointermove', (e) => {
            if (F.hold) { mapHandDrag(e, size()); return; }
            if (!F.drag) return;
            const dx = e.clientX - F.drag.x, dy = e.clientY - F.drag.y;
            if (!F.dragged && Math.hypot(dx, dy) < 5) return;
            F.dragged = true; el.scrollLeft = F.drag.l - dx; el.scrollTop = F.drag.t - dy;
        });
        for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(ev, (e) => {
            if (F.hold) { if (e.pointerId === F.hold.by && (ev !== 'pointerleave' || !F.hold.on)) mapHandDrop(ev !== 'pointerup'); return; }
            F.drag = null; if (ev !== 'pointerup') F.dragged = false;
        });
        if (typeof ResizeObserver !== 'undefined') { mapRO = new ResizeObserver(() => { if (el.isConnected && Math.round(el.clientWidth) !== F.w) mapPaint(); }); mapRO.observe(el); }
        return F;
    }
    /** The focus on the mark of a place; on the one nearest to the middle of what is seen when the picture has no mark of it (any more). */
    function mapFocusMark(id) {
        const F = mapFrame, all = [...F.over.querySelectorAll('[data-place]')], off = (q) => Math.hypot(q[1] - F.x - F.w / 2, q[2] - F.y - F.h / 2);
        for (const m of all) m.setAttribute('tabindex', '-1');
        const mark = (q) => all.find(x => Number(x.dataset.place) === q), near = mark(id) ? null : [...F.spots].sort((a, b) => off(a) - off(b)).find(q => mark(q[0])), m = mark(near ? near[0] : id); if (!m) return;
        m.setAttribute('tabindex', '0');
        m.focus();
    }
    /** To floor i of the house on the card. */
    function mapFloorTo(i) {
        const V = mapFrame.view;
        state.mapFloor = { of: V.id, i };
        if (V.sel !== null) state.atlasSel = V.id;
        if (!state.mapAt) state.mapAt = { step: 'place', id: V.id, book: V.book };
        render();
    }
    /** A click on a place: the first one shows its card, the next one goes in, where there is something to see. */
    function mapPick(id) {
        const W = mapWorld(); if (!W || !W.M) return;
        if (state.atlasSel === id && W.has(id) && mapFrame.view && mapFrame.view.id !== id) { mapFrame.focus = null; mapGo({ step: 'place', id }, id); return; }
        const group = mapFrame.view && mapFrame.view.group, floor = mapFrame.view && mapFrame.view.tile ? mapFrame.view.tile(id) : null;
        if (floor !== null) { mapFloorTo(floor); return; }         // a floor on the board of all floors
        if (group && group.id === id) { mapZoomBy(1, group.pos); return; }         // the small countries under one name: closer, each has its own
        state.atlasSel = id;
        if (!state.mapAt && mapFrame.view) state.mapAt = { step: 'place', id: mapFrame.view.id, book: true };      // the story moving on does not take the picture away under your finger
        render();
    }
    /** Lays the marks and the picture into the frame, for the width it has now. Called once the card is on the page, and when its width changes. */
    function mapPaint() {
        const F = mapFrame, V = F && F.view, w = F && F.el.isConnected ? Math.round(F.el.clientWidth) : 0;
        if (!V || !w) { mapLetGo('map'); mapLetGo('map sharp'); return; }
        const K = mapKit(), look = mapLook(), z = mapZoomNow(V) / 100, h = V.height(w), W = Math.round(w * z), H = Math.round(h * z), cam = V.cam(w, h);
        F.w = w; F.h = h; F.cam = cam; F.busy = true;
        F.el.style.height = `${h}px`; F.pz.style.width = `${W}px`; F.pz.style.height = `${H}px`;
        const spot = F.seek && z > 1 && V.posOf && (V.posOf(V.sel) || V.posOf(V.here) || V.mid);
        if (spot) F.go = { x: (spot.x - cam.x) / cam.w + 0.5, y: (spot.y - cam.y) / (cam.w * h / w) + 0.5 };
        F.seek = false;
        if (F.go) { F.x = F.go.x * W - w / 2; F.y = F.go.y * H - h / 2; F.go = null; }
        F.x = clampNum(F.x, 0, W - w); F.y = clampNum(F.y, 0, H - h);
        if (F.el.scrollLeft !== F.x) F.el.scrollLeft = F.x;
        if (F.el.scrollTop !== F.y) F.el.scrollTop = F.y;
        // the marks: at once, from the places alone
        const far = !!V.many && z < 2, deep = V.deep || (!!V.hand && !far && z >= 2), row = w < 520, tools = 3, keep = z > 1 || V.board ? [] : [[0, 0, V.upW || 0, V.upW ? 52 : 0], row ? [w - tools * 48 - 10, h - 54, w, h] : V.high ? [w - 56, 0, w, tools * 48 + 10] : [w - 56, h - tools * 48 - 10, w, h], [w - 70, 0, w, 74]];
        if (!row && z === 1 && V.tagW) keep.push([0, h - 46, V.tagW, h]);
        const sig = [V.key, V.here, V.sel, W, H, look, far, mapRoads.has(V.key), V.legs, V.off, mapHandMode(), V.mine && mapSpotKey(V.mine)].join();
        if (F.drawn !== sig) {
            const m = V.marks({ cam, w: W, h: H, look, here: V.here, sel: V.sel, first: V.sel ?? V.here, far, deep, keep });
            const held = F.over.contains(root.ownerDocument.activeElement) && root.ownerDocument.activeElement.closest('[data-place]');       // the roads come later than the marks: the keyboard stays where it is
            if (held && F.focus === null) F.focus = Number(held.dataset.place);
            F.spots = m.spots; F.drawn = sig;
            F.over.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${m.svg}</svg>`;
            if (m.spots.length && !F.over.querySelector('[tabindex="0"]')) { const f = F.over.querySelector('[data-place]'); if (f) f.setAttribute('tabindex', '0'); }
        }
        if (F.focus !== null) { const id = F.focus; F.focus = null; mapFocusMark(id); }
        mapHandMarks(F);
        F.busy = false;
        if (V.own) { mapOwnPaint(F, V, W, H); return; }
        F.base.style.cssText = '';
        // the picture under them
        const dpr = Math.min(2, window.devicePixelRatio || 1), key = [V.key, look, w, h, dpr].join('|');
        const put = (pic) => {
            if (mapFrame !== F || F.view.key !== V.key) return;
            if (pic.error) { state.mapFailed = V.key; render(); return; }
            if (pic.out && pic.out.roads && !mapRoads.has(V.key)) { mapRoads.set(V.key, pic.out.roads); mapRoads.set(`${V.base} ~`, pic.out.roads); for (const k of mapRoads.keys()) { if (mapRoads.size <= 40) break; mapRoads.delete(k); } }
            if (F.base.src !== pic.url) F.base.src = pic.url;
            F.base.hidden = false; F.shown = V.key; F.shownBase = V.base;
        };
        if (F.shown !== V.key && F.shownBase !== V.base) { F.base.hidden = true; F.shown = F.shownBase = null; }       // a place was moved: the old ground stays until the new one is there
        if (state.mapFailed !== V.key) {
            const pic = mapPicture('map', key, { ...V.job, far: !!V.many, cam, w, h, dpr, look }, (p) => { put(p); if (!p.error) mapPaint(); });
            if (pic) { const roads = mapRoads.has(V.key); put(pic); if (!roads && mapRoads.has(V.key)) mapPaint(); }
        }
        if (z === 1) { F.sharp.hidden = true; mapLetGo('map sharp'); } else if (F.sharpAt !== `${V.key}|${look}|${z}|${F.x}|${F.y}|${w}`) { clearTimeout(F.timer); F.timer = setTimeout(mapSharp, 220); }
    }
    /** The legend names only what is drawn: known once the roads are. */
    function mapKeys(F, on) {
        if (on) F.legend = on;
        const k = F.view && F.legend && F.legend.of === F.view.key ? F.legend : {};
        if (!F.keys) return;
        F.keys[0].hidden = !k.road; F.keys[1].hidden = !k.came;
        const box = F.keys[0].parentElement;
        if (box) box.hidden = [...box.children].every(c => c.hidden);        // nothing to say: no empty box
    }
    const clampNum = (v, a, b) => Math.max(a, Math.min(Math.max(a, b), v));
    /** The part you see of a zoomed picture, drawn sharp over the large one. */
    function mapSharp() {
        const F = mapFrame, V = F && F.view, z = V ? mapZoomNow(V) / 100 : 1;
        if (!V || V.own || !F.el.isConnected || z === 1 || state.mapFailed === V.key) return;
        const { w, h, cam } = F, x = Math.round(F.x), y = Math.round(F.y), look = mapLook(), dpr = Math.min(2, window.devicePixelRatio || 1);
        const part = { x: cam.x + ((x + w / 2) / (w * z) - 0.5) * cam.w, y: cam.y + ((y + h / 2) / (h * z) - 0.5) * cam.w * h / w, w: cam.w / z }, at = `${V.key}|${look}|${z}|${x}|${y}|${w}`;
        const put = (pic) => {
            if (pic.error || mapFrame !== F || F.view.key !== V.key || mapZoomNow(V) / 100 !== z) return;
            F.sharp.src = pic.url; F.sharp.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
            F.sharp.hidden = false; F.sharpAt = at;
        };
        const pic = mapPicture('map sharp', at, { ...V.job, far: !!V.many && z < 2, ...(V.hand && z >= 2 ? { deep: true } : {}), cam: part, w, h, dpr, look }, put);
        if (pic) put(pic);
    }
    /** Bigger, smaller, or whole again (dir 0). The middle stays; from the whole picture it goes to the place you chose, or to you. to: as close as it gets, there. */
    function mapZoomBy(dir, to = null) {
        const F = mapFrame, V = F.view, old = mapZoomNow(V), i = MAP_ZOOMS.indexOf(old), z = to ? MAP_ZOOMS[MAP_ZOOMS.length - 1] : dir ? MAP_ZOOMS[clampNum(i + dir, 0, MAP_ZOOMS.length - 1)] : 100;
        const spot = old === 100 && (F.spots.find(q => q[0] === V.sel) || F.spots.find(q => q[0] === V.here)), W = F.w * old / 100, H = F.h * old / 100;
        F.go = to ? { x: (to.x - F.cam.x) / F.cam.w + 0.5, y: (to.y - F.cam.y) / (F.cam.w * F.h / F.w) + 0.5 } : spot ? { x: spot[1] / W, y: spot[2] / H } : { x: (F.x + F.w / 2) / W, y: (F.y + F.h / 2) / H };
        F.sharp.hidden = true; F.sharpAt = '';
        state.mapZoom = { key: V.base, z };
        render();
    }
    /** The panel is switched off. */
    function mapCardStop() {
        if (mapRO) mapRO.disconnect();
        mapHandSend();
        if (mapFrame) clearTimeout(mapFrame.timer);
        mapRO = null; mapFrame = null; mapSorted = null; mapRoads.clear();
    }

    /** The drawn ground under the story's plan (018 scenes.plan), laid into the plan's own SVG, so both always lie on each other. */
    let mapGround = null;           // { url, el }: the <image>, kept so that it does not blink
    /** Once the panel is in the page and the box has its width. */
    const mapUnderSoon = (...a) => queueMicrotask(() => { if (a[0].isConnected) mapUnder(...a); });
    const MAP_ROOMY = 0.72;         // a plan's picture is at least this high for its width: the buttons in its corners then stand beside the rooms
    const MAP_WALL = 1.7;           // metres of the back wall that the frame of a single room would cut off
    function mapUnder(box, ground, zoom) {
        const svg = box && box.querySelector('svg');
        if (svg && ground) {         // from the plan's own frame each time: this runs again whenever the card is drawn or opened
            const [x, y, vw, vh] = (svg.dataset.frame ||= svg.getAttribute('viewBox')).split(/[ ,]+/).map(Number), m = vw / ground.view.w;
            const [top, foot] = !box.closest('.floor') ? [MAP_WALL * m, 0] : Array(2).fill(box.clientWidth >= 520 ? Math.max(0, vw * MAP_ROOMY - vh) / 2 : 0);
            ground = { ...ground, view: { ...ground.view, y: ground.view.y + (foot - top) / 2 / m, h: ground.view.h + (top + foot) / m } };
            svg.setAttribute('viewBox', `${x} ${y - top} ${vw} ${vh + top + foot}`);
        }
        if (!svg || !ground) { mapLetGo('plan'); return; }
        const { job, view } = ground, look = mapLook(), w = Math.round(clampNum(view.w * 16, 460, 1000)), h = Math.round(w * view.h / view.w), dpr = zoom > 150 ? 2 : 1.4;
        const key = JSON.stringify([job, view, look, w, dpr]), vb = svg.viewBox.baseVal;
        const put = (pic) => {
            if (pic.error || !svg.isConnected && !svg.closest('.rpgc-dmap-map')) return;
            if (!mapGround || mapGround.url !== pic.url) {
                const el = document.createElementNS('http://www.w3.org/2000/svg', 'image');
                el.setAttribute('class', 'rpgc-dmap-ground'); el.setAttribute('preserveAspectRatio', 'none'); el.setAttribute('href', pic.url);
                mapGround = { url: pic.url, el };
            }
            for (const [k, v] of [['x', vb.x], ['y', vb.y], ['width', vb.width], ['height', vb.height]]) mapGround.el.setAttribute(k, v);
            svg.prepend(mapGround.el);
            svg.classList.add('drawn');
        };
        const pic = mapPicture('plan', key, { ...job, cam: { x: view.x, y: view.y, w: view.w }, w, h, dpr, look }, put);
        if (pic) put(pic);
    }

    // ── the parts of the card ──
    const mapBtn = (words, mk, on, onclick, more = {}) => h('button', { type: 'button', class: 'rpgc-btn' + (on ? ' primary' : '') + (more.cls || ''), 'data-mk': mk, 'aria-pressed': on === null ? null : on ? 'true' : 'false', title: more.title, 'aria-label': more.label, disabled: more.disabled, onclick }, ...[words].flat());
    const mapGroup = (label, buttons) => h('div', { class: 'rpgc-row rpgc-filters', role: 'group', 'aria-label': label }, buttons);

    /** Where you are, step by step; the step looked at is marked, also when it lies elsewhere. */
    function mapTrailEl(W, P, sq, at, spot) {
        const plan = !!P && P.rooms.length > 0, boxes = plan && P.boxes, steps = [];
        if (W) for (const n of W.names) steps.push({ id: n.id, name: n.name, here: n.id === W.hereId, go: { step: 'place', id: n.id } });
        const own = P && P.here && P.maps.find(m => m.id === P.here.map), first = own || (boxes && P.maps[0]) || null, on = (go) => steps.find(s => s.go.step === go);
        if (boxes && first) {
            const s = spot.house !== null && own ? steps.find(q => q.id === spot.house) : null;
            if (s) s.go = { step: 'house', map: first.id, id: s.id }; else steps.push({ name: first.name, aside: !own && steps.length > 0, go: { step: 'house', map: first.id } });
        }
        const room = P && P.here ? P.here.name : sq ? sq.name || 'Room' : P && !W ? P.place || 'Room' : null;
        if (room) {
            const last = steps[steps.length - 1], s = steps.find(q => q.id !== undefined && q.id === spot.room) || (last && last.id !== undefined && last.go.step === 'place' && mapSame(last.name, room) && W.M && !W.has(last.id) ? last : null);
            if (s) s.go = { step: 'room' }; else steps.push({ name: room, aside: !!sq && !(P && P.here) && steps.length > 0 && !!state.hms.map && state.hms.map.latest === false, here: !steps.some(q => q.here) || !!(P && P.here), go: { step: 'room' } });
        }
        let cur = at.step === 'place' ? steps.find(s => s.go.step === 'place' && s.id === at.id) || steps.find(s => s.id === at.id) : at.step === 'house' ? steps.find(s => s.go.step === 'house' && s.go.map === at.map) : on(at.step);
        if (!cur && at.step === 'place') steps.push(cur = { id: at.id, name: W.idx.get(at.id).name, aside: true, go: { step: 'place', id: at.id } });
        if (!cur && at.step === 'house') steps.push(cur = { name: (P.maps.find(m => m.id === at.map) || {}).name || 'House', aside: true, go: { step: 'house', map: at.map, id: at.id } });
        const info = W && W.info, fold = steps.length > 4 && !state.mapTrail, mid = (s, i) => fold && i > 0 && i < steps.length - 2 && s !== cur && !s.here;       // a narrow card folds the steps in the middle
        return h('div', { class: 'rpgc-atlas-trail', 'aria-label': 'Where you are' }, planEls(mapPinSvg(20)),
            steps.flatMap((s, i) => [i === 1 && steps.some(mid) ? [h('span', { class: 'sep more' }, '\u203A'), h('button', { type: 'button', class: 'more', 'data-mk': 'trail all', 'aria-label': 'Show every step', onclick: () => { state.mapTrail = true; render(); } }, '\u2026')] : null,
                i ? h('span', { class: 'sep' + (mid(s, i) ? ' mid' : '') }, s.aside ? '\u00B7' : '\u203A') : null,
                h('button', { type: 'button', class: [s.here && 'here', s === cur && 'on', mid(s, i) && 'mid'].filter(Boolean).join(' '), 'data-mk': `trail ${i}`, 'aria-current': s === cur ? 'true' : null, onclick: () => mapGo(s.go, s.id ?? null) }, s.name)]),
            info && info.here && info.here.transit != null ? h('span', { class: 'rpgc-note' }, ` \u203A on the road${info.here.transit ? ` to ${info.here.transit}` : ''}`) : null,
            info && info.here && info.here.past && info.here.past.length ? h('span', { class: 'rpgc-note', title: 'The HUD names a place the location book does not have' }, ` \u203A ${info.here.past.join(' \u203A ')} (not in the book)`) : null,
            info && info.surv ? survBadge(info.surv) : null);
    }
    /** The way back out, in the corner of the picture. */
    const mapUpBtn = (name, go) => h('button', { type: 'button', class: 'rpgc-btn rpgc-dmap-up', 'data-mk': 'up', 'aria-label': `Up one level: ${name}`, onclick: go }, planEls('<svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true"><path d="M9.5 2.5L4 7.500l5.500 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'), h('span', null, name));
    const mapHereBtn = () => h('button', { type: 'button', class: 'rpgc-btn icon', 'data-mk': 'here', title: 'Where am I?', 'aria-label': 'Where am I?', onclick: () => mapGo(null) }, planEls(mapPinSvg(20)));

    /** Everything the book says about a place, and what the story knows of it. inside: whether its own picture is the one on the card. */
    function mapPlaceCard(W, id, inside, wide) {
        const n = W.idx.get(id), kids = W.kids(n).length, maps = W.info && W.info.maps, look = mapLook(), P = planData(), view = mapFrame && mapFrame.view;
        // The book's text is always whole (C1). It wraps: a short text as a line, a longer one in its own box, which scrolls when it is taller than
        // about 60% of the screen. `max` is the length from which a text gets the box.
        const plain = (text) => String(text).replace(/\*(\S(?:[^*\n]*\S)?)\*/g, '$1');         // a *ship's name* is written so in the book
        const full = (text, max) => { const t = text ? plain(text) : ''; return !t ? null : t.length <= max ? h('p', null, t) : h('div', { class: 'rpgc-atlas-full', tabindex: '0' }, t); };
        const symbol = (q, size) => planEls(`<svg class="sym" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">${mapKit().symbol(W.M.kindOf(q, W.up(q) !== q && W.has(W.up(q)) === 'house'), 24, 29, 42, look)}</svg>`);
        const here = W.hereId !== null && W.chain(W.hereId).includes(id), when = W.seen.get(id), near = (n.near || []).filter(q => W.idx.has(q[0]) && !W.off.has(q[0])).slice(0, 8);
        const edit = (op, more) => send({ type: 'map_edit', chatId: state.chatId, version: W.land.version, op, ...more });
        // a place that grows: the steps the story has reached, on the card of each of them and of the place round it; the later ones not even by name
        const round = n.stage ? n.parent : id, grow = W.stage.get(round), steps = grow ? mapStages(W.idx, grow.now) : [], known = steps.filter(c => !W.hidden.has(c.id) || state.mapStages === round), ahead = steps.length - known.length;
        const mark = view && view.can && !view.own && view.sel === id ? view.can.get(id) : null, put = !!mark && view.mine.spots.has(mark.id);
        const later = W.land.hidden.filter(q => !(W.idx.get(q) || {}).stage).length, shown = W.land.shown.length;
        const say = [
            h('div', { class: 'rpgc-atlas-head' }, h('span', { class: 'rpgc-dmap-ico' }, symbol(id, 40)), h('b', null, n.name)),
            h('div', { class: 'rpgc-chips' }, n.kind ? h('span', { class: 'rpgc-chip' }, `Tier ${n.tier} \u00B7 ${n.kind.toLowerCase()}`) : null, n.level ? h('span', { class: 'rpgc-chip' }, n.level) : null,
                kids ? h('span', { class: 'rpgc-chip' }, `${kids} place${kids === 1 ? '' : 's'} inside`) : null, survBadge(n.surv), here ? h('span', { class: 'rpgc-chip here' }, 'You are here') : null),
            n.summary ? full(n.summary, 260) : null,
            when ? h('p', { class: 'rpgc-note' }, `First here: ${when}.`) : null,
            view && view.kind === 'land' && view.sel === id && view.guess(id) ? h('p', { class: 'rpgc-note' }, W.std ? 'Its spot is a guess: the books of this world do not say where it lies.' : W.book ? 'Its spot is a guess: the book does not say where it lies.' : 'Its spot is a guess: the story has not said where it lies.') : null,
            put ? h('div', { class: 'rpgc-row' }, h('span', { class: 'rpgc-note' }, 'You put it here by hand.'),
                mapBtn('Put it back', 'put back', null, () => { mapHandDo(view.mine.of, `place ${mark.id}`, { op: 'back', place: mark.id }, (Q) => { Q.spots.set(mark.id, null); }); render(); })) : null,
            id === W.hereId && P && !P.here && P.place && (P.rooms.length || W.M.pictureOf(n.parent) === 'house') ? h('p', { class: 'rpgc-note' }, `The HUD says ${P.place}. The plan has no room by that name yet${P.owner === 'bot' ? '' : '; the model adds it when it is next asked'}.`) : null,
            n.surv && n.surv.text ? [h('span', { class: 'k' }, 'Surveillance'), full(n.surv.text, 320)] : null,
            Object.entries(n.meta || {}).map(([k, v]) => [h('span', { class: 'k' }, k.charAt(0) + k.slice(1).toLowerCase()), full(v, 220)]),
            n.anchors && n.anchors.length ? [h('span', { class: 'k' }, 'Scene anchors'), h('ul', { style: 'margin:2px 0 0 16px;padding:0' }, n.anchors.map(a => h('li', null, h('b', null, a.name), a.note ? ' \u2014 ' + plain(a.note) : '')))] : null,
            n.linked && n.linked.length ? [h('span', { class: 'k' }, 'Linked'), h('p', null, n.linked.join(' \u00B7 '))] : null,
            n.std && !n.said ? h('p', { class: 'rpgc-note' }, W.land.book ? 'Your location book has no text for this place.' : 'A place of the standard map. Texts come from a location book, and this chat has none.')
                : n.stub ? h('p', { class: 'rpgc-note' }, 'Listed in the book without an entry of its own.') : null,
            W.std && !n.std ? h('p', { class: 'rpgc-note' }, W.land.book ? 'Added by your book: the standard map does not have it.' : 'Added by your story: the standard map does not have it.') : null];
        const go = !inside && W.has(id) ? h('button', { type: 'button', class: 'rpgc-btn primary rpgc-dmap-go', 'data-mk': 'closer', onclick: () => mapGo({ step: 'place', id }, id) }, hudIconEl('search', 18), 'Look closer') : null;
        const more = [
            go,
            near.length ? [h('span', { class: 'k' }, 'Next to it'), h('div', { class: 'rpgc-dmap-near' }, near.map(([q, dir]) => h('button', { type: 'button', class: 'rpgc-btn', 'data-mk': `near ${q}`, onclick: () => mapPickFrom(W, q) },
                h('span', { class: 'rpgc-dmap-ico' }, symbol(q, 28)), h('span', { class: 'nm' }, W.idx.get(q).name, dir && MAP_DIRS[dir] ? h('small', null, MAP_DIRS[dir]) : null))))] : null,
            steps.length > 1 ? [h('span', { class: 'k' }, `${steps[0].stage.of}: how far it has grown`), mapGroup('How far it has grown', known.map(c => mapBtn(c.name, `stage ${c.stage.n}`, c.id === grow.now, () => edit('stage', { place: round, n: c.stage.n })))),
                ahead ? h('div', { class: 'rpgc-row' }, h('span', { class: 'rpgc-note' }, `${ahead} later step${ahead === 1 ? '' : 's'} not shown.`), mapBtn(ahead === 1 ? 'Show it' : 'Show them', 'stages', null, () => { state.mapStages = round; render(); })) : null,
                grow.hand ? mapBtn('Follow the story again', 'stage story', null, () => edit('stage', { place: round, n: null })) : h('p', { class: 'rpgc-note' }, 'It follows the story. Choose one to set it by hand.')] : null,
            maps && maps[id] ? [mapBtn(state.mapView && state.mapView.key === maps[id] ? 'Hide the saved map' : '\uD83D\uDDFA\uFE0F Saved map', 'saved', null, () => viewBanked(maps[id])),
                state.mapView && state.mapView.key === maps[id] ? mapBox(state.mapView.svg, state.mapView.vars, `Saved map of ${n.name}`) : null] : null,
            later ? h('div', { class: 'rpgc-row' }, h('span', { class: 'rpgc-note' }, `${later} place${later === 1 ? ' comes' : 's come'} later in the story.`), mapBtn(later === 1 ? 'Show it' : 'Show them', 'later', null, () => edit('show', { place: null, on: true }))) : null,
            shown ? h('div', { class: 'rpgc-row' }, h('span', { class: 'rpgc-note' }, `${shown} place${shown === 1 ? '' : 's'} from later in the story shown.`), mapBtn('Hide again', 'later', null, () => edit('show', { place: null, on: false }))) : null].filter(Boolean);
        return h('div', { class: 'rpgc-atlas-det rpgc-dmap-card' + (wide ? ' two' : '') }, h('div', { class: 'say' }, say), more.length ? h('div', { class: 'more' }, more) : null);
    }
    /** A place chosen from a list: its card, and its spot on the picture when this picture has one, else the picture it lies on. */
    function mapPickFrom(W, id) {
        const V = mapFrame && mapFrame.view;
        if (state.mapAt === null || !V || V.spotOf(id) === null) state.mapAt = { step: 'place', id: V && V.spotOf(id) !== null ? V.id : W.up(W.idx.get(id).parent ?? id), book: true };
        state.atlasSel = id; state.mapFloor = null;
        render();
    }
    /** The places inside the chosen one, or beside it, as tiles: for a place without a spot, and for who cannot see the picture. */
    function mapListEl(W, sel, open) {
        const idx = W.idx, own = idx.get(sel), focus = W.kids(own).length || own.parent === null || own.parent === undefined ? own : idx.get(own.parent), onPath = new Set(W.trail), maps = W.info && W.info.maps;
        const tile = (id) => {
            const n = idx.get(id), kids = W.kids(n).length, sv = n.surv && SURV[n.surv.level];
            const cls = ['rpgc-atlas-tile', n.generic ? 'generic' : '', n.stub ? 'stub' : '', id === W.hereId ? 'here' : onPath.has(id) ? 'onpath' : '', id === sel ? 'sel' : ''].filter(Boolean).join(' ');
            return h('button', { type: 'button', class: cls, 'data-mk': `tile ${id}`, title: (focus.notes && focus.notes[id]) || n.summary || n.name, onclick: () => mapPickFrom(W, id) },
                sv ? h('span', { class: 'bar', style: `background:${sv[0]}` }) : null,
                h('span', { class: 'nm' }, id === W.hereId ? '\uD83D\uDCCD ' : '', n.name),
                h('span', { class: 'sub' }, kids ? h('span', null, `\u25B8 ${kids}`) : null, n.generic ? h('span', null, 'any') : null,
                    (n.flags || []).filter(f => /EVENT/i.test(f)).map(f => h('span', null, f.replace(/^EVENT\s*[\u2014\u2013-]?\s*/i, '').toLowerCase() || 'event')),
                    maps && maps[id] ? h('span', { title: 'A saved map of this place' }, '\uD83D\uDDFA\uFE0F') : null, sv ? h('span', { style: `color:${sv[0]}` }, n.surv.level === 'full' ? 'no blind spot' : sv[2]) : null));
        };
        // group the places inside by floor, top floor first; anything else keeps the book's order
        const groups = new Map(), ids = W.kids(focus);
        for (const id of ids) {
            const n = idx.get(id), r = floorRank(n.level, n.name), key = n.level ? n.level : r === 99 ? 'Roof' : r === -1 ? 'Basement' : '';
            if (!groups.has(key)) groups.set(key, { label: key, rank: r === null ? (key ? 50 : -50) : r, ids: [] });
            groups.get(key).ids.push(id);
        }
        const ordered = [...groups.values()].sort((a, b) => b.rank - a.rank), floors = ordered.length > 1 || (ordered[0] && ordered[0].label);
        const up = focus.parent === null || focus.parent === undefined ? null : idx.get(focus.parent);
        const det = h('details', { class: 'rpgc-subdet rpgc-dmap-list' }, h('summary', null, `Places in ${focus.name} (${ids.length})`),
            h('div', { class: 'rpgc-atlas-focus' },
                up ? h('div', { class: 'rpgc-atlas-head' }, h('button', { type: 'button', class: 'rpgc-mini', title: 'Up one level', 'data-mk': 'list up', onclick: () => mapPickFrom(W, up.id) }, `\u2191 ${up.name}`)) : null,
                ids.length ? ordered.map(g => h('div', { class: 'rpgc-atlas-floor' }, floors ? h('span', { class: 'lbl' }, g.label || 'On this level') : null, h('div', { class: 'rpgc-atlas-grid' }, g.ids.map(tile)))) : h('p', { class: 'rpgc-note' }, 'Nothing listed inside this place.')));
        det.open = open || !!state.open.mapplaces;
        det.addEventListener('toggle', () => { if (!open) state.open.mapplaces = det.open; });
        return det;
    }

    // ── the card ──
    /** A button or a mark that has the focus when the panel is drawn again keeps it. Call before the draw; the answer after it, with the card. */
    function mapFocusKept() {
        const a = root.ownerDocument.activeElement, card = a && a.closest && a.closest('[data-open-key="map"]');
        if (!card) return () => {};
        const mark = a.closest('[data-place]'), mk = a.closest('[data-mk]'), act = a.closest('.rpgc-plan2-zoom [data-t4act]');
        if (mark && mapFrame && mapFrame.focus === null) mapFrame.focus = Number(mark.dataset.place);
        const find = mk ? `[data-mk="${globalThis.CSS.escape(mk.dataset.mk)}"]` : act ? `.rpgc-plan2-zoom [data-t4act="${act.dataset.t4act}"]` : null;
        return (sec) => { if (find) queueMicrotask(() => { const el = sec.querySelector(find); if (el && el.isConnected && root.ownerDocument.activeElement !== el) el.focus({ preventScroll: true }); }); };
    }
    function renderMap() {
        const W = mapWorld(), P = planData(), sq = mapSquares(), bank = renderMapBank();
        if (!W && !P && !sq && !bank) return null;
        const typing = planTyping(), focus = mapFocusKept(), spot = mapPlanSpot(W, P), at = mapWhere(W, P, sq, spot), body = [];
        const step = at ? at.step : null, view3 = state.planView === '3d' || (state.planView !== 'plan' && !!P && P.tier === '3d') ? '3d' : 'plan';
        const sel = W && W.M && state.atlasSel !== null && state.atlasSel !== undefined && W.idx.has(state.atlasSel) && !W.hidden.has(state.atlasSel) ? state.atlasSel : null;
        const home = step === 'house' && W && W.M && sel !== null && sel === at.id ? sel : null;          // the house itself was chosen: its card, not a room's
        const plan = P ? planParts(step === 'house' ? view3 : step === 'room' ? 'room' : 'none', home !== null, at && at.map) : null;
        const trail = at ? mapTrailEl(W, P, sq, at, spot) : null, count = P ? P.rooms.length : 0;
        const upOf = (id) => { const n = id === null || id === undefined ? null : W.idx.get(id), p = n && n.parent !== null && n.parent !== undefined ? W.up(n.parent) : null; return p === null || p === id || W.M.whole(id) ? null : mapUpBtn(W.idx.get(p).name, () => mapGo({ step: 'place', id: p }, id)); };
        const outOf = () => (W && W.M ? (at.id !== null && at.id !== undefined ? upOf(at.id) : mapUpBtn(W.idx.get(W.up(W.hereId ?? W.root)).name, () => mapGo({ step: 'place', id: W.up(W.hereId ?? W.root), book: true }, W.hereId))) : null);
        const views = (book, now) => mapGroup('Floor plan view', [['plan', 'Plan'], ['3d', '3D']].concat(book ? [['book', 'From the book']] : []).map(([k, l]) => mapBtn(l, `view ${k}`, k === now, () => {
            if (k === 'book') { mapGo({ step: 'place', id: book.id, book: true }, null); return; }
            state.planView = k; state.mapAt = { step: 'house', map: book ? book.map : at.map, id: book ? book.id : at.id }; state.atlasSel = null; render();
        })));
        const head = (...acts) => h('div', { class: 'rpgc-dmap-head' }, trail, acts.some(Boolean) ? h('div', { class: 'acts' }, acts) : null);
        const credit = P ? h('p', { class: 'rpgc-note rpgc-credit' }, P.owner === 'bot' ? 'Read from the bot’s own room atlas. ' : '', 'Floor plans after the room atlas of Ryah | Wireless.') : null;
        const skipped = W && W.info && W.info.skipped ? h('p', { class: 'rpgc-note' }, `${W.info.skipped} location ${W.info.skipped === 1 ? 'entry' : 'entries'} could not be read and ${W.info.skipped === 1 ? 'is' : 'are'} left out.`) : null;
        const places = W ? `${W.info ? W.info.count : W.nodes.length} place${(W.info ? W.info.count : W.nodes.length) === 1 ? '' : 's'}` : null;
        const listOf = (id) => (W && W.M ? mapListEl(W, W.idx.has(id) ? id : W.hereId ?? W.root, false) : null);
        let extra = null, use = false, under = null;
        if (plan && plan.warns) body.push(plan.warns);

        if (step === 'wait') {
            extra = places;
            body.push(head(), h('p', { class: 'rpgc-note' }, state.hms.land && state.hms.land.std ? 'Opening the map\u2026' : 'Opening the location book\u2026'));
        } else if (step === 'place') {
            extra = places;
            use = true;
            const own = sel !== null ? sel : W.hereId !== null && W.chain(W.hereId).includes(at.id) ? W.hereId : at.id;
            const V = mapView(W, at, own), story = mapStoryOf(W, P, spot, at.id), F = mapFrameEl(), up = upOf(at.id), z = mapZoomNow(V), failed = state.mapFailed === V.key;
            const zoom = (dir, icon, label, off) => h('button', { type: 'button', class: 'rpgc-btn icon', 'data-mk': `zoom ${dir}`, 'aria-label': label, title: label, disabled: off, onclick: () => mapZoomBy(dir) }, icon ? hudIconEl(icon, 18) : 'Fit');
            const auto = V.own ? 'Your own picture' : V.hand ? (V.many && V.kind === 'land' ? `Press a ${V.job.world.lands.length ? 'continent' : 'country'} to look closer` : V.note || '') : W.std ? 'Standard map' : W.book ? 'Laid out from your book' : 'Grows with your story';
            V.legs = W.land.way.slice(-MAP_LEGS).join('>'); V.off = [...W.off].join('>');
            V.upW = up && !V.board ? 52 + W.idx.get(W.up(W.idx.get(at.id).parent)).name.length * 9 : 0;
            V.tagW = 30 + auto.length * 7 + (V.kind === 'land' && !(V.hand && V.many) ? 200 : 0);
            if (!F.view || F.view.base !== V.base) { F.x = F.y = 0; F.seek = true; F.sharp.hidden = true; F.sharpAt = ''; }
            F.view = V; V.book = at.book;
            F.el.setAttribute('aria-label', `Map of ${W.idx.get(at.id).name}`);
            const box = h('div', { class: 'rpgc-dmap-map' + (failed ? ' failed' : '') + (z > 100 ? ' zoomed' : '') + (V.high ? ' rpgc-dmap-high' : '') }, h('div', { class: 'view' }, F.el, V.board ? null : up,
                V.board ? null : h('div', { class: 'rpgc-dmap-tools', role: 'group', 'aria-label': 'Zoom' }, mapHereBtn(), zoom(1, 'zoom-in', 'Zoom in', z >= MAP_ZOOMS[MAP_ZOOMS.length - 1]), zoom(-1, 'zoom-out', 'Zoom out', z <= 100), z > 100 ? zoom(0, null, 'Fit the map to the card', false) : null)),
                h('p', { class: 'rpgc-dmap-tag rpgc-note' }, F.keys = [h('span', { hidden: true }, h('i', { class: 'road' }), 'road'), h('span', { hidden: true }, h('i', { class: 'came' }), 'way you came')], auto ? h('span', null, auto) : null));
            mapKeys(F);
            const floors = V.floors && V.floors.length > 1 ? mapGroup('Floor', V.floors.map(f => (V.floors.length > MAP_CHIPS ? mapBtn(f.short, `floor ${f.i}`, f.i === V.floor, () => mapFloorTo(f.i), { title: f.name, label: f.name }) : mapBtn(f.name, `floor ${f.i}`, f.i === V.floor, () => mapFloorTo(f.i))))) : null;
            const hand = !V.can ? null : V.own || (state.mapPicOpen === V.id && state.mapMove !== V.id) ? mapPicCard(W, V) : state.mapMove === V.id ? mapMoveCard(W, V) : null;
            const beside = !!V.own || (V.kind === 'house' && !V.hand), card = hand && !(V.own && !V.own.setup) ? null : mapPlaceCard(W, own, own === at.id, !beside), list = mapListEl(W, own, failed);
            const sad = failed ? h('p', { class: 'rpgc-note' }, 'This map could not be drawn. Its places are in the list below.') : null;
            body.push(head(floors, story ? views({ id: at.id, map: story.id }, 'book') : null, V.can && V.stand.length ? mapPicSwitch(V, V.pic) : null,
                V.can && !V.own && (V.can.size || V.free.length) ? mapBtn('Move places', 'move', state.mapMove === V.id, () => mapMoveMode(V, state.mapMove !== V.id)) : null));
            if (beside) body.push(h('div', { class: 'rpgc-plan2' }, h('div', { class: 'main' }, box, sad, list), h('div', { class: 'side' }, card, hand)));
            else body.push(hand, box, sad, hand && state.mapMove === V.id ? mapMoveUnder(W, V) : null, card, list);
            body.push(skipped);
        } else if (step === 'house') {
            extra = P.here ? P.here.name : `${count} room${count === 1 ? '' : 's'}`;
            const drawn = W && W.M && at.id !== null && at.id !== undefined && W.M.pictureOf(at.id) === 'house' ? { id: at.id, map: at.map } : null, up = outOf();
            const box = plan.box ? h('div', { class: 'rpgc-dmap-map plan floor' }, plan.box, h('div', { class: 'bar' }, up, h('div', { class: 'rpgc-dmap-tools', role: 'group', 'aria-label': 'Map' }, mapHereBtn(), plan.tools))) : null;
            if (box) under = [plan.box, plan.ground, PLAN_ZOOMS.includes(state.planZoom) ? state.planZoom : 100];
            body.push(head(plan.floors, views(drawn, view3), plan.edit),
                h('div', { class: 'rpgc-plan2' }, h('div', { class: 'main' }, box, plan.under, listOf(at.id)), h('div', { class: 'side' }, home !== null ? mapPlaceCard(W, home, true, false) : null, plan.side)), credit);
        } else if (step === 'room') {
            const known = !!(state.hms.map && state.hms.map.latest !== false), both = !!sq && !!plan && !!plan.here, grid = sq && (!both || (state.mapRoom ? state.mapRoom === 'grid' : known));
            extra = grid ? sq.name : P && P.here ? P.here.name : count ? `${count} room${count === 1 ? '' : 's'}` : null;
            const inBook = W && W.M ? (spot.room ?? (W.hereId !== null && !W.has(W.hereId) && mapSame(W.idx.get(W.hereId).name, extra) ? W.hereId : null)) : null, up = P && P.boxes && P.here ? mapUpBtn((P.maps.find(m => m.id === P.here.map) || {}).name || 'Floor plan', () => mapGo({ step: 'house', map: P.here.map, id: spot.house })) : outOf();
            body.push(head(both ? mapGroup('Room view', [['plan', 'Plan'], ['grid', 'Positions']].map(([k, l]) => mapBtn(l, `room ${k}`, (k === 'grid') === !!grid, () => { state.mapRoom = k; state.mapAt = { step: 'room' }; render(); }))) : null));
            const book = inBook !== null ? mapPlaceCard(W, inBook, true, false) : null;
            if (grid) body.push(up && h('div', { class: 'rpgc-row' }, up), sq.els, book, listOf(inBook));
            else {
                const box = plan.box ? h('div', { class: 'rpgc-dmap-map plan' }, plan.box, up && h('div', { class: 'bar' }, up)) : null;
                if (box) under = [plan.box, plan.ground, 100];
                body.push(h('div', { class: 'rpgc-plan2' }, h('div', { class: 'main' }, box, !box && up ? h('div', { class: 'rpgc-row' }, up) : null, plan.under, listOf(inBook)), h('div', { class: 'side' }, plan.side, book)));
            }
            body.push(credit);
        } else body.push(h('p', { class: 'rpgc-note' }, 'No positions in the latest replies.'));
        body.push(bank);

        if (!use) { mapLetGo('map'); mapLetGo('map sharp'); if (mapFrame) mapFrame.view = null; }
        if (under) mapUnderSoon(...under); else mapLetGo('plan');
        const sec = section('map', 'Map', state.open, extra, ...body);
        sec.classList.add('rpgc-dmap');
        sec.addEventListener('toggle', () => { if (sec.open) { if (use) mapPaint(); if (under) mapUnder(...under); if (W && !W.M && !state.atlasReq) render(); } });
        trustAfter(sec, 'plans');
        typing(sec);
        focus(sec);
        if (use) queueMicrotask(mapPaint);          // once the panel is in the page, and has a width
        return sec;
    }
