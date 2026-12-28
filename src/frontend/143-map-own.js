    // ───────── The map by hand: moved places, places put on it, and a picture of your own (Wave 4L) ─────────
    // The backend keeps both for the world (081). A moved place has its spot in the units of the drawn map, so it holds on every picture of that map.
    // An own picture lies in place of the drawing; three places that you put where they stand on it tell where all the others are.
    const MAP_STEP = 8;                 // pixels an arrow key moves a place; with Shift five times as far
    const MAP_REST = 500;               // so long after the last arrow key the spot is sent
    const MAP_REACH = 26;               // so near to a place a finger means it
    const MAP_PINS = 3;
    const MAP_PIC_SIDE = 3000;          // an own picture is made no bigger than this
    const MAP_PIC_LETTERS = 3500000;    // of its data address: Lumiverse takes no message above 4 MB from a panel
    let mapHandTimer = 0;

    // ── what was changed by hand ──
    /** What you changed on the map of a place: { of, spots: Map(id → { x, y }), pic }. A change shows at once; the backend's next state confirms it or takes it back. */
    function mapMine(W, of) {
        const kept = (W.land.maps || []).find(m => m.of === of) || { spots: [], pic: null }, spots = new Map(kept.spots.map(([id, x, y]) => [id, { x, y }]));
        const Q = state.mapHand && state.mapHand.of === of ? state.mapHand : null;
        if (Q && Q.none) spots.clear();
        if (Q) for (const [id, at] of Q.spots) if (at) spots.set(id, at); else spots.delete(id);
        return { of, spots, pic: Q && kept.pic ? { ...kept.pic, ...Q.pic } : kept.pic };
    }
    /** Keeps a change: show(Q) puts it into what is shown until the backend answers; msg is sent, after `wait` ms without another change of the same thing (what). */
    function mapHandDo(of, what, msg, show, wait = 0) {
        const land = state.hms && state.hms.land;
        if (!land) return;
        if (state.mapHand && state.mapHand.of !== of) mapHandSend();
        const Q = state.mapHand && state.mapHand.of === of ? state.mapHand : { of, chatId: state.chatId, version: land.version, spots: new Map(), pic: {}, none: false, todo: new Map() };
        state.mapHand = Q;
        show(Q);
        Q.todo.delete(what); Q.todo.set(what, msg);
        clearTimeout(mapHandTimer);
        if (wait) mapHandTimer = setTimeout(mapHandSend, wait); else mapHandSend();
    }
    function mapHandSend() {
        clearTimeout(mapHandTimer);
        const Q = state.mapHand;
        if (!Q || !Q.todo.size) return;
        for (const msg of Q.todo.values()) send({ type: 'map_edit', chatId: Q.chatId, version: Q.version, map: Q.of, ...msg });
        Q.todo.clear();
    }
    /** The backend's state is here: what was sent is in it, or was refused. True when something waited for it. */
    function mapHandAnswered() {
        if (!state.mapHand || state.mapHand.todo.size) return false;
        state.mapHand = null;
        return true;
    }
    /** Another chat, or the card looks at something else: what is still unsent goes out first. */
    function mapHandStop() {
        mapHandSend();
        state.mapMove = null; state.mapHeld = null; state.mapSetup = null; state.mapPicOpen = null; state.mapPicSay = '';
    }
    /** The spots of a map as a short text: with another one the picture is drawn anew. */
    const mapSpotKey = (mine) => (mine.spots.size ? ` moved ${[...mine.spots].map(([id, p]) => `${id}:${p.x},${p.y}`).join(';')}` : '');
    /** A land with its places where you put them, and with those it had no spot for. */
    function mapMovedLand(W, L, mine) {
        if (!mine.spots.size) return L;
        const own = new Set(L.places.map(p => p.id)), places = L.places.map(p => (mine.spots.has(p.id) ? { ...p, pos: mine.spots.get(p.id), guess: false, vague: false } : p));
        for (const [id, pos] of mine.spots) {
            const n = W.idx.get(id);
            if (own.has(id) || !n) continue;
            const chain = W.chain(id), at = L.regions.findIndex(r => r.id !== null && chain.includes(r.id)), far = (p) => Math.hypot(p.pos.x - pos.x, p.pos.y - pos.y);
            const beside = L.places.reduce((a, p) => (!a || far(p) < far(a) ? p : a), null);
            places.push({ id, name: n.name, note: '', near: (n.near || []).map(q => q[0]), kind2: W.M.kindOf(id), region: at >= 0 ? at : beside ? beside.region : 0, guess: false, pos });
        }
        return { ...L, places };
    }
    /** The names of a town where you put them, and those of the places it had no spot for. */
    function mapMovedNames(W, names, mine) {
        if (!mine.spots.size) return names;
        const own = new Set(), out = names.map(n => {
            const at = n[7] === undefined || own.has(n[7]) ? null : mine.spots.get(n[7]);        // a place may have two names on a drawing: the first one is its own
            own.add(n[7]);
            return at ? [n[0], at.x, at.y, 0, 0, ...n.slice(5)] : n;
        });
        for (const [id, at] of mine.spots) if (!own.has(id) && W.idx.has(id)) out.push([W.idx.get(id).name, at.x, at.y, 0, 0, 'name', 0, id]);
        return out;
    }

    // ── the hand on the picture ──
    /** What can be moved on the picture now: 'move' = the places of the drawn map, 'pins' = the three places on your own picture, or null. */
    const mapHandMode = () => { const V = mapFrame && mapFrame.view; return !V || !V.can ? null : V.own ? (V.own.setup ? 'pins' : null) : state.mapMove === V.id ? 'move' : null; };
    /** Pixels of the picture for one unit of the map. */
    const mapPerUnit = (F) => F.w * mapZoomNow(F.view) / 100 / F.cam.w;
    /** The place a press means while things can be moved: the one it hits, or the nearest within reach. x, y: on the picture. */
    function mapHandAt(e, x, y, reach = MAP_REACH) {
        const F = mapFrame, V = F.view, hit = e.target.closest && e.target.closest('[data-place]'), id = hit ? Number(hit.dataset.place) : null;
        if (id !== null && V.can.has(id)) return id;
        const near = F.spots.filter(q => V.can.has(q[0])).map(q => [Math.hypot(q[1] - x, q[2] - y), q[0]]).filter(q => q[0] <= reach).sort((a, b) => a[0] - b[0])[0];
        return near ? near[1] : null;
    }
    /** Puts a place on a spot { x, y } of the map, or of your picture. */
    function mapHandPut(id, to, wait = 0) {
        const F = mapFrame, V = F.view, c = V.can.get(id), half = [F.cam.w / 2, F.cam.w * F.h / F.w / 2], hold = (v, mid, r) => Math.round(clampNum(v, mid - r * 0.98, mid + r * 0.98) * 100) / 100;
        const at = { x: hold(to.x, F.cam.x, half[0]), y: hold(to.y, F.cam.y, half[1]) };
        state.mapHeld = { id, armed: false, moved: true };
        if (V.own) {
            const pins = [...V.own.pins.filter(p => p[0] !== id), [id, at.x, at.y]].slice(-MAP_PINS);
            state.mapSetup = { of: V.id, ids: V.own.ids };
            mapHandDo(V.id, 'pins', { op: 'pins', pins }, (Q) => { Q.pic.pins = pins; }, wait);
        } else mapHandDo(V.mine.of, `place ${c.id}`, { op: 'move', place: c.id, ...at }, (Q) => { Q.spots.set(c.id, at); }, wait);
        render();
    }
    /** A press on the picture while things can be moved: it takes a place, or sets down the one taken (also close to another one). */
    function mapHandClick(e, x, y) {
        const F = mapFrame, held = state.mapHeld, k = mapPerUnit(F), id = mapHandAt(e, x, y, held && held.armed ? MAP_REACH / 3 : MAP_REACH);
        if (id !== null && !(held && held.armed && held.id === id)) { state.mapHeld = { id, armed: true }; render(); return; }
        if (id !== null && F.view.own) { mapHandPut(id, F.view.can.get(id)); return; }        // it stands right already, by the two before it: pressed again, it stays there
        if (id === null && held && held.armed && F.view.can.has(held.id)) mapHandPut(held.id, { x: F.cam.x + (x - F.w * mapZoomNow(F.view) / 200) / k, y: F.cam.y + (y - F.h * mapZoomNow(F.view) / 200) / k });
    }
    /** An arrow key on a place that can be moved. dir: [x, y]. */
    function mapHandKey(id, dir, far) {
        const F = mapFrame, c = F.view.can.get(id), step = MAP_STEP * (far ? 5 : 1) / mapPerUnit(F);
        F.focus = id;
        mapHandPut(id, { x: c.x + dir[0] * step, y: c.y + dir[1] * step }, MAP_REST);
    }
    const mapHandTake = (e, id) => { mapFrame.hold = { id, by: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, on: false }; };
    function mapHandDrag(e, k) {
        const F = mapFrame, H = F.hold;
        if (e.pointerId !== H.by) return;
        H.dx = (e.clientX - H.x) / k; H.dy = (e.clientY - H.y) / k;
        if (e.pointerType === 'mouse' && !e.buttons) { mapHandDrop(true); return; }        // let go outside
        if (!H.on) {
            if (Math.hypot(H.dx, H.dy) < 5) return;
            H.on = F.dragged = true;
            try { F.el.setPointerCapture(H.by); } catch { /* it has just been let go */ }
        }
        mapHandShift(F);
    }
    /** The place in the hand, its name and its ring go with it. */
    function mapHandShift(F) {
        const H = F.hold;
        for (const m of F.over.querySelectorAll(`[data-place="${H.id}"], [data-grip="${H.id}"], [data-of="${H.id}"]`)) m.setAttribute('transform', `translate(${H.dx} ${H.dy})`);
        const from = F.spots.find(q => q[0] === H.id), svg = F.over.firstElementChild;
        if (from && svg && !svg.querySelector('.rpgc-dmap-from')) {        // where it stood
            const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            for (const [a, v] of [['class', 'rpgc-dmap-from'], ['cx', from[1]], ['cy', from[2]], ['r', 16]]) ring.setAttribute(a, v);
            svg.prepend(ring);
        }
    }
    /** The place is let go; or the drag came to nothing (off: the system took the finger away). */
    function mapHandDrop(off) {
        const F = mapFrame, H = F.hold;
        F.hold = null;
        if (!H.on) return;
        setTimeout(() => { F.dragged = false; });         // after the click that a mouse makes of it; a finger makes none
        const c = !off && F.view && F.view.can && F.view.can.get(H.id), k = mapPerUnit(F);
        F.drawn = '';
        if (c) mapHandPut(H.id, { x: c.x + H.dx / k, y: c.y + H.dy / k }); else mapPaint();
    }
    /** After the marks are written: in the hand's mode every place that can be moved is reached with Tab, and has an area big enough for a finger. */
    function mapHandMarks(F) {
        const on = !!mapHandMode();
        F.el.classList.toggle('hands', on);
        if (!on) return;
        for (const m of F.over.querySelectorAll('[data-place]')) { const can = F.view.can.has(Number(m.dataset.place)); m.setAttribute('tabindex', can ? '0' : '-1'); m.classList.toggle('still', !can); }
        const svg = F.over.firstElementChild;
        if (!svg.querySelector('[data-grip]')) svg.insertAdjacentHTML('beforeend', F.spots.filter(q => F.view.can.has(q[0])).map(q => `<circle class="rpgc-dmap-grip" data-grip="${q[0]}" cx="${q[1]}" cy="${q[2]}" r="22" aria-hidden="true"/>`).join(''));
        if (F.hold && F.hold.on) mapHandShift(F);          // the roads came meanwhile, and all was written anew
    }

    // ── the card while places are moved ──
    /** Begins or ends moving. The story moving on does not take the picture away meanwhile. */
    function mapMoveMode(V, on) {
        mapHandStop();
        if (on) { state.mapMove = V.id; if (!state.mapAt) state.mapAt = { step: 'place', id: V.id, book: V.book }; }
        render();
    }
    /** Over the picture, always equally high: the picture must not jump while something is moved on it. */
    function mapMoveCard(W, V) {
        const held = state.mapHeld, c = held && V.can.get(held.id), name = c ? W.idx.get(held.id).name : '', count = V.mine.spots.size;
        const say = c ? (held.armed ? `Now press the spot for ${name}.` : held.moved && V.mine.spots.has(c.id) ? `${name} has its new spot.` : '') : count ? `${count} place${count === 1 ? '' : 's'} moved by you.` : '';
        return h('div', { class: 'rpgc-atlas-det rpgc-dmap-card rpgc-dmap-hand' },
            h('b', null, 'Move places'),
            h('p', null, 'Drag a place to its spot. Or press the place first, then the spot.'),
            h('p', { class: 'rpgc-note' }, 'With the keyboard: Tab goes from place to place, the arrow keys move it, with Shift further. What you move stays so in every chat of this world.'),
            h('p', { class: 'rpgc-dmap-say fixed', role: 'status' }, say),
            h('div', { class: 'rpgc-row' }, mapBtn('Done', 'move done', null, () => mapMoveMode(V, false), { cls: ' primary' })));
    }
    /** Under the picture: what was moved goes back, and the places the book gives no spot come on it. */
    function mapMoveUnder(W, V) {
        const free = V.free.filter(q => !V.can.has(q)), count = V.mine.spots.size, c = state.mapHeld && V.can.get(state.mapHeld.id), mine = !!c && V.mine.spots.has(c.id), name = mine ? W.idx.get(state.mapHeld.id).name : '';
        if (!free.length && !count) return null;
        const back = (what, msg, show) => { mapHandDo(V.mine.of, what, { op: 'back', ...msg }, show); state.mapHeld = null; render(); };
        // it comes to the middle of what you see; from there it is moved like the others
        const add = (id) => {
            const F = mapFrame, k = mapPerUnit(F), z = mapZoomNow(V) / 200;
            const at = { x: Math.round((F.cam.x + (F.x + F.w / 2 - F.w * z) / k) * 100) / 100, y: Math.round((F.cam.y + (F.y + F.h / 2 - F.h * z) / k) * 100) / 100 };
            state.mapHeld = { id, armed: true }; F.focus = id;
            mapHandDo(V.mine.of, `place ${id}`, { op: 'move', place: id, ...at }, (Q) => { Q.spots.set(id, at); });
            render();
        };
        return h('div', { class: 'rpgc-atlas-det rpgc-dmap-card rpgc-dmap-hand' }, count ? [h('b', null, `Moved by you (${count})`),
                h('div', { class: 'rpgc-row' }, mine ? mapBtn(V.drawn.has(c.id) ? `Put ${name} back` : `Take ${name} off the map`, 'move back', null, () => back(`place ${c.id}`, { place: c.id }, (Q) => { Q.spots.set(c.id, null); })) : null,
                    count > (mine ? 1 : 0) ? mapBtn(count > 1 ? `Put all ${count} back` : 'Put it back', 'move all', null, () => back('all', { place: null }, (Q) => { Q.none = true; Q.spots.clear(); Q.todo.clear(); })) : null)] : null,
            free.length ? [h('b', null, `Without a spot (${free.length})`), h('p', { class: 'rpgc-note' }, 'The book does not say where these are. Press one to put it on the map.'),
                h('div', { class: 'rpgc-row rpgc-dmap-free' }, free.map(q => mapBtn(W.idx.get(q).name, `free ${q}`, null, () => add(q))))] : null);
    }

    // ── a picture of your own ──
    /** Where a spot of the drawn map lies on your picture, by the pairs [spot of the map, spot on the picture]: three stretch and turn it, two turn and size it, one only shifts it. box: the drawn map's places. */
    function mapFit(pairs, box, pic) {
        const [a, b, c] = pairs, one = Math.min(pic.w / box.w, pic.h / box.h) * 0.86;
        if (c) {
            const ux = b[0].x - a[0].x, uy = b[0].y - a[0].y, vx = c[0].x - a[0].x, vy = c[0].y - a[0].y, d = ux * vy - uy * vx;
            if (Math.abs(d) > 0.02 * Math.max(ux * ux + uy * uy, vx * vx + vy * vy)) {        // not three in a row
                return (p) => { const s = ((p.x - a[0].x) * vy - (p.y - a[0].y) * vx) / d, t = (ux * (p.y - a[0].y) - uy * (p.x - a[0].x)) / d; return { x: a[1].x + s * (b[1].x - a[1].x) + t * (c[1].x - a[1].x), y: a[1].y + s * (b[1].y - a[1].y) + t * (c[1].y - a[1].y) }; };
            }
        }
        if (b) {
            const [p, q] = c ? [[a, b], [a, c], [b, c]].sort((m, n) => Math.hypot(n[0][0].x - n[1][0].x, n[0][0].y - n[1][0].y) - Math.hypot(m[0][0].x - m[1][0].x, m[0][0].y - m[1][0].y))[0] : [a, b];        // the two furthest apart
            const ux = q[0].x - p[0].x, uy = q[0].y - p[0].y, l = ux * ux + uy * uy;
            if (l > 0) {
                const X = q[1].x - p[1].x, Y = q[1].y - p[1].y, re = (X * ux + Y * uy) / l, im = (Y * ux - X * uy) / l;
                return (r) => { const x = r.x - p[0].x, y = r.y - p[0].y; return { x: p[1].x + re * x - im * y, y: p[1].y + im * x + re * y }; };
            }
        }
        const [from, to] = a || [{ x: box.x, y: box.y }, { x: pic.w / 2, y: pic.h / 2 }];
        return (p) => ({ x: to.x + (p.x - from.x) * one, y: to.y + (p.y - from.y) * one });
    }
    /** Three places to begin with: well known ones, far from each other. have: those that are chosen already. */
    function mapThree(list, have, here) {
        const big = list.filter(p => !p.guess && ['capital', 'city', 'port', 'castle'].includes(p.kind2)), sure = list.filter(p => !p.guess), pool = [big, sure].find(l => l.length >= MAP_PINS) || list;
        const out = have.map(id => list.find(p => p.id === id)).filter(Boolean).slice(0, MAP_PINS), far = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y);
        const wide = (a, b, c) => Math.abs((b.pos.x - a.pos.x) * (c.pos.y - a.pos.y) - (b.pos.y - a.pos.y) * (c.pos.x - a.pos.x));
        while (out.length < Math.min(MAP_PINS, list.length)) {
            const rest = (out.length < pool.length ? pool : list).filter(p => !out.includes(p)), from = rest.length ? rest : list.filter(p => !out.includes(p));
            const worth = (p) => (!out.length ? (p.id === here ? 2 : p.kind2 === 'capital' ? 1 : 0) : out.length === 1 ? far(out[0], p) : wide(out[0], out[1], p));
            out.push(from.reduce((a, p) => (worth(p) > worth(a) ? p : a)));
        }
        return out.map(p => p.id);
    }
    /** Lays the places over your picture: changes the view of a land or a town into one of it. list: its places { id, name, kind2, pos, guess, vague }. */
    function mapOnPicture(W, view, list, pic) {
        const K = mapKit(), id = view.id, got = state.mapPics && state.mapPics[id], ready = got && got.at === pic.at, lost = !!state.mapPics && state.mapPics[id] === null && state.mapPicAsked === `${id} ${pic.at}`;
        if (!ready && state.mapPicAsked !== `${id} ${pic.at}`) { state.mapPicAsked = `${id} ${pic.at}`; send({ type: 'map_picture', chatId: state.chatId, version: W.land.version, map: id }); }
        const by = new Map(list.map(p => [p.id, p])), pins = (pic.pins || []).filter(p => by.has(p[0])), need = Math.min(MAP_PINS, list.length), open = !!state.mapSetup && state.mapSetup.of === id, setup = open || pins.length < need;
        const ids = mapThree(list, [...new Set([...(open ? state.mapSetup.ids : []), ...pins.map(p => p[0])])], view.here);
        const xs = list.map(p => p.pos.x), ys = list.map(p => p.pos.y), lo = [Math.min(...xs), Math.min(...ys)], hi = [Math.max(...xs), Math.max(...ys)];
        const fit = mapFit(pins.map(([q, x, y]) => [by.get(q).pos, { x, y }]), { x: (lo[0] + hi[0]) / 2, y: (lo[1] + hi[1]) / 2, w: Math.max(1, hi[0] - lo[0]), h: Math.max(1, hi[1] - lo[1]) }, pic);
        // one of the three that is still to be put down stays where a finger gets at it, wherever the others would have it: on the picture, and beside its buttons
        const reach = (p) => ({ x: clampNum(p.x, pic.w * 0.08, pic.w * 0.86), y: clampNum(p.y, pic.h * 0.26, pic.h * 0.74) });
        const spot = (p) => { const at = pins.find(q => q[0] === p.id); return at ? { x: at[1], y: at[2] } : setup && ids.includes(p.id) ? reach(fit(p.pos)) : fit(p.pos); };
        const all = !setup || pins.length > 1, places = list.filter(p => (setup && ids.includes(p.id)) || (all && !p.vague)).map(p => ({ ...p, region: 0, guess: false, quiet: false, deep: false, pos: spot(p) }));
        view.own = { ...pic, data: ready ? got.data : null, lost, setup, ids, pins, need };
        view.base = `${view.base} pic ${pic.at}`;
        view.key = `${view.base} ${setup ? 'set' : ''} ${pins.join(';')}`;
        view.mine = { ...view.mine, spots: new Map() }; view.can = setup ? new Map(places.filter(p => ids.includes(p.id)).map(p => [p.id, { id: p.id, x: p.pos.x, y: p.pos.y }])) : new Map();
        view.free = []; view.guess = () => false; view.hand = null; view.note = ''; view.group = null; view.job = null; view.zoom = 100; view.mid = null;
        view.posOf = (q) => (places.find(p => p.id === q) || {}).pos;
        view.cam = (w, h) => K.fitView({ x: pic.w / 2, y: pic.h / 2, w: pic.w, h: pic.h }, w, h);
        view.height = (w) => Math.round(Math.min(Math.max(200, w * pic.h / pic.w), Math.max(300, (window.innerHeight || 800) * 0.74)));
        view.marks = (o) => { mapKeys(mapFrame, { of: view.key }); return K.landMarks({ ...o, sel: setup && state.mapHeld ? state.mapHeld.id : o.sel, land: { places, regions: [] }, north: false, discs: new Set(pins.map(p => p[0])), must: setup ? new Set(ids) : null }); };
        const on = new Set(places.map(p => p.id)), spotOf = view.spotOf;
        view.spotOf = (q) => { const s = spotOf(q); return s !== null && on.has(s) ? s : null; };
        view.here = view.spotOf(W.hereId); view.sel = view.sel !== null && on.has(view.sel) ? view.sel : null;
    }
    /** Your picture under the places, in the size the card gives it. */
    function mapOwnPaint(F, V, W, H) {
        const k = W / F.cam.w, { w, h, data, strength } = V.own, src = data || '';
        mapLetGo('map'); mapLetGo('map sharp');
        F.sharp.hidden = true; F.shown = F.shownBase = null;
        if (src && F.base.getAttribute('src') !== src) F.base.src = src;
        F.base.hidden = !src;
        F.base.style.cssText = `left:${(w / 2 - F.cam.x) * k + W / 2 - w * k / 2}px;top:${(h / 2 - F.cam.y) * k + H / 2 - h * k / 2}px;width:${w * k}px;height:${h * k}px;opacity:${(strength || 100) / 100}`;
    }
    /** A picture file made small enough to send: { data, w, h }. */
    async function mapPicSmall(file) {
        const url = URL.createObjectURL(file), img = new Image();
        try {
            img.src = url;
            await img.decode();
            const cv = document.createElement('canvas'), big = Math.max(img.naturalWidth, img.naturalHeight);
            for (let side = Math.min(MAP_PIC_SIDE, big); side > 200; side *= 0.8) {
                const k = side / big, cx = cv.getContext('2d');
                cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
                cx.drawImage(img, 0, 0, cv.width, cv.height);
                let data = cv.toDataURL('image/webp', 0.88);
                if (!data.startsWith('data:image/webp')) {        // Safari cannot write WebP; a JPEG has nothing to see through
                    cx.globalCompositeOperation = 'destination-over'; cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
                    data = cv.toDataURL('image/jpeg', 0.88);
                }
                if (data.length <= MAP_PIC_LETTERS) return { data, w: cv.width, h: cv.height };
            }
            throw Error('too big');
        } finally { URL.revokeObjectURL(url); }
    }
    /** The picture chosen for the map of a place is sent; the backend's next state has it. */
    async function mapPicTake(id, file) {
        const chatId = state.chatId, version = state.hms && state.hms.land && state.hms.land.version;
        state.mapPicSay = 'Reading the picture\u2026'; render();
        try {
            const p = await mapPicSmall(file);
            if (state.chatId !== chatId) return;
            mapHandSend(); state.mapHand = null; state.mapSetup = null; state.mapHeld = null; state.mapPicSay = '';
            send({ type: 'map_edit', chatId, version, map: id, op: 'picture', ...p });
        } catch { if (state.chatId === chatId) state.mapPicSay = 'This picture could not be read. Try a PNG, JPEG or WebP picture.'; }
        render();
    }
    const mapPicBtn = (words, id) => {
        const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', style: 'display:none', 'aria-label': 'Picture file', onchange: (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) mapPicTake(id, f); } });
        return [mapBtn(words, 'pic choose', null, () => file.click()), file];
    };
    /** Drawn map or my picture. */
    function mapPicSwitch(V, pic) {
        const mine = !!V.own || state.mapPicOpen === V.id;
        const show = (on) => { mapHandStop(); if (pic) mapHandDo(V.id, 'show', { op: 'pictureShow', on }, (Q) => { Q.pic.on = on; }); else state.mapPicOpen = on ? V.id : null; if (!state.mapAt) state.mapAt = { step: 'place', id: V.id, book: V.book }; render(); };
        return mapGroup('Which map', [mapBtn('Drawn map', 'pic off', !mine, () => show(false)), mapBtn('My picture', 'pic on', mine, () => show(true))]);
    }
    function mapPicCard(W, V) {
        const own = V.own, id = V.id, say = state.mapPicSay ? h('p', { class: 'rpgc-dmap-say', role: 'status' }, state.mapPicSay) : null;
        if (!own) {
            return h('div', { class: 'rpgc-atlas-det rpgc-dmap-card rpgc-dmap-hand' }, h('b', null, 'My map picture'),
                h('p', null, `You can use a picture of your own as the map of ${W.idx.get(id).name}. Choose it, then put three places where they stand on it.`),
                h('div', { class: 'rpgc-chips' }, h('span', { class: 'rpgc-chip' }, 'PNG, JPEG or WebP'), h('span', { class: 'rpgc-chip' }, 'Stays in your Lumiverse')), say, h('div', { class: 'rpgc-row' }, mapPicBtn('Choose a picture', id)));
        }
        const placed = (q) => own.pins.some(p => p[0] === q), names = [...V.choice].sort((a, b) => a.name.localeCompare(b.name)), held = state.mapHeld;
        /** Another place in this row: the one it had loses its spot. */
        const swap = (was, now) => {
            const ids = own.ids.map(q => (q === was ? now : q)), pins = own.pins.filter(p => p[0] !== was);
            state.mapSetup = { of: id, ids }; state.mapHeld = { id: now, armed: true };
            if (pins.length !== own.pins.length) mapHandDo(id, 'pins', { op: 'pins', pins }, (Q) => { Q.pic.pins = pins; });
            render();
        };
        const row = (q, i) => h('li', { class: held && held.id === q ? 'on' : null }, h('span', { class: 'n' + (placed(q) ? ' ok' : ''), 'aria-hidden': 'true' }, placed(q) ? '\u2713' : String(i + 1)),
            h('span', { class: 'nm' }, h('select', { 'aria-label': `Place ${i + 1}`, 'data-mk': `pin ${i}`, onchange: (e) => swap(q, Number(e.target.value)) }, names.filter(p => p.id === q || !own.ids.includes(p.id)).map(p => h('option', { value: String(p.id), selected: p.id === q }, p.name))),
                h('small', null, placed(q) ? 'placed' : held && held.id === q && held.armed ? 'now press its spot on the picture' : 'drag it to its spot')));
        const strength = own.strength || 100;
        const body = [
            h('div', { class: 'rpgc-chips' }, h('span', { class: 'rpgc-chip' }, `${own.w} \u00D7 ${own.h}`), h('span', { class: 'rpgc-chip' }, 'Stays in your Lumiverse')),
            own.lost ? h('p', { class: 'rpgc-dmap-say', role: 'status' }, 'Your picture could not be opened. Choose it again.') : null,
            own.setup ? [h('p', { role: 'status' }, own.pins.length < own.need ? `Put ${own.need === 3 ? 'three' : own.need} place${own.need === 1 ? '' : 's'} where they stand on your picture. All the others then find their own spot.` : 'All the others stand by these. Move one of them to make it fit better.'),
                h('ol', { class: 'rpgc-dmap-pins' }, own.ids.map(row)), h('p', { class: 'rpgc-note' }, 'With the keyboard: Tab goes to a place on the picture, the arrow keys move it, with Shift further.'),
                own.pins.length >= own.need ? h('div', { class: 'rpgc-row' }, mapBtn('Done', 'pins done', null, () => { mapHandSend(); state.mapSetup = null; state.mapHeld = null; render(); }, { cls: ' primary' })) : null]
                : h('div', { class: 'rpgc-row' }, mapBtn(`Move the ${own.need === 3 ? 'three ' : ''}places`, 'pins set', null, () => { state.mapSetup = { of: id, ids: own.ids }; state.mapHeld = null; render(); })),
            h('label', { class: 'rpgc-dmap-strength' }, h('span', { class: 'k' }, 'How strong the picture shows'), h('input', { type: 'range', min: '20', max: '100', step: '5', value: String(strength), 'data-mk': 'strength',
                oninput: (e) => { if (mapFrame) mapFrame.base.style.opacity = Number(e.target.value) / 100; },
                onchange: (e) => { const n = Number(e.target.value); mapHandDo(id, 'show', { op: 'pictureShow', on: true, strength: n }, (Q) => { Q.pic.strength = n; }, MAP_REST); } })),
            say, h('div', { class: 'rpgc-row' }, mapPicBtn('Other picture', id), mapBtn('Remove', 'pic remove', null, async () => {
                const sure = ctx.ui.showConfirm ? await ctx.ui.showConfirm({ title: 'Remove your picture?', message: 'The picture and its places are deleted. The drawn map comes back.', variant: 'danger', confirmLabel: 'Remove' }) : { confirmed: window.confirm('Remove your picture?') };
                if (!sure?.confirmed) return;
                mapHandStop(); state.mapHand = null;
                send({ type: 'map_edit', chatId: state.chatId, version: state.hms.land.version, map: id, op: 'pictureOff' });
            }))];
        if (own.setup || own.lost) return h('div', { class: 'rpgc-atlas-det rpgc-dmap-card rpgc-dmap-hand' }, h('b', null, 'My map picture'), body);
        const det = h('details', { class: 'rpgc-subdet rpgc-dmap-hand' }, h('summary', null, 'My map picture'), body);
        det.open = !!state.open.mappic;
        det.addEventListener('toggle', () => { state.open.mappic = det.open; });
        return det;
    }
