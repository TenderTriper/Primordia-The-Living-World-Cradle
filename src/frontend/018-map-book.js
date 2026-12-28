
    // ── a location book sorted for the drawing: which picture a place gets, and what goes into it ──
    const BOOK_AREA = /\b(nation|kingdom|empire|country|republic|federation|theocracy|principality|duchy|hold|(?:macro-)?region|province|continent|realm|territory|venue)\b/i;
    const BOOK_TOWN = /\b(city|town|capital)\b/i, BOOK_ROOM = /room|hall|chamber|office|kitchen|cellar|quarters|suite|library|study|floor/i;
    const BOOK_WILD = new Set(['nation', 'place', 'forest', 'mountain', 'desert', 'swamp', 'island']);        // what can hold other places of a land
    // the picture of a place on a standard map that its list gives none, because only the chat's book or story puts places into it: by its sign (018 map-small)
    const BOOK_SMALL = { cave: 'under', mine: 'under', camp: 'camp', manor: 'estate', castle: 'estate', school: 'estate', temple: 'estate', inn: 'house', shop: 'house', heal: 'house', tower: 'house', forest: 'wild', mountain: 'wild', desert: 'wild', swamp: 'wild', island: 'wild', lake: 'wild', river: 'wild', road: 'wild' };
    /**
     * nodes: the places as the `atlas` message sends them (or as the state names them for a story without a book); root: the place the land is drawn from;
     * order: for a story without a book, the places in the order it reached them; series: the world the HUD belongs to ('rezero'), whose hand-laid map
     * is used when the book's places stand on it (018 map-worlds; handStage tells how far its story has come). Every picture asks for its own part of it:
     * pictureOf(id) says 'land', 'town', 'house' or null (it is only a spot on the picture one step up); landOf, townOf and houseOf give what is drawn;
     * kindOf(id, room) its sign (room: it lies in a house).
     * A place of a standard map (std, backend 082) is drawn from its list alone: no text of a book changes a picture. What only the chat's book or story has is
     * added after that, on free ground; nothing that is there moves.
     */
    function bookMap({ nodes: given, root, order, series }) {
        const fixed = new Set(given.filter(n => n.std).map(n => n.id)), std = fixed.size > 0;
        const nodes = std ? given.map(n => (n.std ? { ...n, flags: [], summary: '', near: n.near.filter(q => fixed.has(q[0])) } : n)) : given;
        const by = new Map(nodes.map(n => [n.id, n])), kept = new Map();
        const once = (what, id, make) => { const k = `${what} ${id}`; if (!kept.has(k)) kept.set(k, make()); return kept.get(k); };
        const kids = (n) => n.children.map(i => by.get(i)).filter(Boolean), near = (n) => (n.near || []).map(q => q[0]);
        // A place that grows is several places of the book, one per stage. All but the first site (stage 0, the camp before the town) stand on one spot.
        const turns = (n) => (n.stage && n.stage.n > 0 && by.has(n.parent) ? kids(by.get(n.parent)).filter(k => k.stage && k.stage.of === n.stage.of && k.stage.n > 0).sort((a, b) => a.stage.n - b.stage.n) : [n]);
        const site = (n) => turns(n)[0] || n, laid = (n) => kids(n).filter(k => site(k) === k);
        /** The places of a list in two parts: those the picture is made of, and those that are added to it. */
        const parts = (n, list) => { const own = n.std ? list.filter(k => k.std) : list; return own.length ? [own, own === list ? [] : list.filter(k => !k.std)] : [list, []]; };
        const noteOf = (n) => { if (n.std) return n.std.way || ''; const p = by.get(n.parent); return (p && p.notes && p.notes[n.id]) || ''; };
        const kind = (n) => once('kind', n.id, () => (n.std ? n.std.sign : kindOf({ name: n.name, note: noteOf(n) || (n.flags || []).join(', ').toLowerCase(), words: String(n.summary || '').slice(0, 170), tier: n.tier || 9 })));
        /** Its sign on a map: what the words say, else what its own picture shows. */
        const sign = (n) => { const k = kind(n); return k === 'place' && !n.std ? { town: 'city', house: 'manor' }[sort(n)] || k : k; };
        const small = (n) => (n.std && SMALL_ELSE[n.std.pic]) || (n.std && n.std.pic === 'under') ? n.std.pic : BOOK_SMALL[kind(n)] || 'village';
        /** 'land', 'town', 'house', on a standard map 'small' too, or null. */
        const sort = (n) => once('sort', n.id, () => {
            const own = n.std && n.std.pic;
            if (own) return ['land', 'town', 'house'].includes(own) ? own : 'small';
            const said = n.std ? null : bookSort(n), K = kids(n);
            if (n.std && K.some(k => k.std)) return null;           // the list gives it none: its places stand on the picture one step up
            return said || !std || !K.length ? said : K.filter(k => BOOK_ROOM.test(k.name)).length * 2 > K.length || small(n) === 'house' ? 'house' : 'small';
        });
        const bookSort = (n) => {
            const K = kids(n);
            if (!K.length || BOOK_AREA.test(n.kind || '')) return K.length ? 'land' : null;
            const rooms = K.filter(k => BOOK_ROOM.test(k.name)).length, part = rooms < 2 ? /\b(district|quarter|ward)\b/i : /\b(district|quarter)\b/i;     // a hospital has wards too
            if (K.length >= 4 && ((n.flags || []).some(f => BOOK_TOWN.test(f)) || K.some(k => part.test(k.name)))) return 'town';
            if (rooms >= 2 && K.length >= 3 && (K.length <= 14 || rooms * 2 >= K.length)) return 'house';
            return BOOK_WILD.has(kind(n)) && (BOOK_AREA.test(n.name) || K.some(k => kids(k).length)) ? 'land' : null;
        };
        const spot = (n) => ({ id: n.id, name: n.name, note: noteOf(n), near: [...new Set(turns(n).flatMap(near).map(i => (by.has(i) ? site(by.get(i)).id : i)))], kind2: sign(n), ...(std && !n.std ? { added: true } : {}) });
        const landOf = (id) => once('land', id, () => {
            const top = by.get(id), [K, more] = parts(top, laid(top)), rest = [], inside = (n) => parts(n, laid(n));
            const area = K.filter(k => sort(k) === 'land' || BOOK_AREA.test(k.kind || '') || (kids(k).length && !sort(k) && BOOK_WILD.has(kind(k))) || !rest.push(k));
            const regions = area.map(n => ({ ...spot(n), places: inside(n)[0].map(spot) }));
            if (rest.length || !regions.length) regions.push({ ...spot(top), near: [], name: area.length ? '' : top.name, places: rest.map(spot) });     // what lies in no region
            const L = { name: top.name, regions };
            if (id !== root && area.length) {       // the picture one step up shows all of them round this place: its regions begin from there
                const all = K.map(spot), at = mapSpots(all, landPairs(all), hash(top.name)), mean = (list, c) => list.reduce((s, k) => s + at[K.indexOf(k)][c], 0) / list.length;
                L.start = [...area.map(k => at[K.indexOf(k)]), ...(rest.length ? [{ x: mean(rest, 'x'), y: mean(rest, 'y') }] : [])];
            }
            const later = [top, ...area].flatMap(kids).filter(k => site(k) !== k).map(k => ({ ...spot(k), at: site(k).id }));       // the stages that stand on another one's spot
            const land = order ? landGrow(L, order) : landLayout(L), added = [...area.flatMap((n, i) => inside(n)[1].map(k => ({ ...spot(k), region: i }))), ...more.map(k => ({ ...spot(k), region: rest.length ? regions.length - 1 : -1 }))];
            return { ...(added.length ? landAdd(land, added) : land), turns: later };
        });
        const hand = () => once('hand', '', () => (order || !MAP_WORLDS[series] ? null : handLand(series, handLayout(series, nodes.filter(n => site(n) === n), spot, (n) => turns(n).map(k => k.name)), by)));
        const handOf = (id) => { const H = hand(); return H && H.look(id); };
        /** Whether the book is of a world we have drawings of: it stands on the map of that world, or the world has pictures only. */
        const ours = () => !order && (MAP_WORLDS[series] ? !!hand() : !!MAP_TOWNS[series]);
        /** The drawing by hand of a town or a house of this world, or null. */
        const drawn = (what, id) => once(`drawn ${what}`, id, () => (ours() ? handPicture(what, series, by.get(id), by) : null));
        const townOf = (id) => once('town', id, () => {
            const n = by.get(id), hand = drawn('town', id), [own, more] = parts(n, kids(n)), inside = (k) => parts(k, kids(k))[0].map(c => ({ id: c.id, name: c.name, near: near(c), more: parts(c, kids(c))[0].length > 0 }));
            if (!hand && sort(n) === 'small') {
                const kid = (added) => (k) => ({ id: k.id, name: k.name, sign: sign(k), ...(k.std && k.std.as ? { as: k.std.as } : {}), ...(added ? { added } : {}) });
                return { small: small(n), name: n.name, sign: sign(n), ground: n.ground || null, kids: [...own.map(kid(false)), ...more.map(kid(true))] };
            }
            const part = (k) => ({ id: k.id, name: k.name, near: near(k), ground: k.ground || null, kids: inside(k), ...(k.std && k.std.as ? { as: k.std.as } : {}) });
            return { hand, ...(n.std ? { std: true } : {}), name: n.name, ground: n.ground || null, kids: own.map(part), ...(more.length ? { more: more.map(part) } : {}) };
        });
        const houseOf = (id) => once('house', id, () => { const n = by.get(id), [own, more] = parts(n, kids(n)), room = (k) => ({ id: k.id, name: k.name, floor: k.floor ?? null, ...(k.std && k.std.as ? { as: k.std.as } : {}) }); return { hand: drawn('house', id), ...(n.std ? { std: { sign: n.std.sign || kind(n), ground: n.ground || {} } } : {}), name: n.name, kids: own.map(room), ...(more.length ? { more: more.map(room) } : {}) }; });
        /** A part of the hand-laid map, or null: { ...the layout, view, focus, far, deep, turns }. */
        const partOf = (id) => once('part', id, () => {
            const look = handOf(id);
            return look && { ...hand().land, ...look, turns: nodes.filter(k => site(k) !== k).map(k => ({ ...spot(k), label: handName(k.name), at: site(k).id })) };
        });
        /** Whether the drawn house it is a part of shows its rooms already: a wing. */
        const wing = (n) => { const D = by.has(n.parent) && drawn('house', n.parent), on = D && new Set(Object.values(D.ids)); const own = parts(n, kids(n))[0]; return !!D && own.filter(k => on.has(k.id)).length * 2 >= own.length; };
        const pictureOf = (id) => {
            if (!by.has(id)) return null;
            if (drawn('town', id)) return 'town';
            if (drawn('house', id)) return 'house';
            const is = wing(by.get(id)) ? null : sort(by.get(id)), own = is === 'small' ? 'town' : is, H = handOf(id);
            return H && (!H.deep || (own !== 'town' && own !== 'house')) ? 'land' : id === root ? (!order && own) || 'land' : own;
        };
        const signs = () => once('signs', '', () => new Map(ours() ? [...(hand() ? hand().land.places.map(p => [p.id, p.kind2]) : []), ...nodes.flatMap(n => [...handSigns(drawn('town', n.id)), ...handSigns(drawn('house', n.id))])] : []));      // a map or a drawing by hand knows better what a place is
        return { root: root ?? null, pictureOf, whole: (id) => !!(handOf(id) && handOf(id).far), kindOf: (id, room) => signs().get(id) || (room ? 'room' : handOf(id) && !handOf(id).deep ? 'nation' : sign(by.get(id))), landOf: (id) => partOf(id) || landOf(id), townOf, houseOf };
    }
