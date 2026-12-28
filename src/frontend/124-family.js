    // ── the family tree (Wave 4D, task 97) ──

    // The layout: tasks/design/living/family-layout.js, ported as it is. Pure functions, no DOM.
    var LV_NODE = { min: 104, max: 136, gap: 12, tie: 28, pad: 4, lane: 10, stub: 12 };

    function familyPlan(F) {
        const by = new Map(F.people.map(p => [p.id, p])), L = F.links;
        const pets = F.people.filter(p => p.pet).map(p => p.id);
        const tied = new Set();
        for (const l of L) if (['parent', 'spouse', 'sibling'].includes(l.as) && by.has(l.a) && by.has(l.b)) { tied.add(l.a); tied.add(l.b); }
        const others = F.people.filter(p => !p.pet && !p.you && !tied.has(p.id)).map(p => p.id);
        const inTree = F.people.filter(p => !p.pet && !others.includes(p.id));
        const gens = [...new Set(inTree.map(p => p.gen))].sort((a, b) => a - b);
        // families: the same parents, their children in the next generation; brothers and sisters with no known parent get a family without parents
        const fams = new Map();
        const fam = (ps) => { const k = ps.slice().sort().join('|'); if (!fams.has(k)) fams.set(k, { parents: ps.slice(), kids: [] }); return fams.get(k); };
        for (const p of inTree) {
            const ps = L.filter(l => l.as === 'parent' && l.b === p.id && by.has(l.a) && by.get(l.a).gen === p.gen - 1).map(l => l.a);
            if (ps.length) fam(ps.slice(0, 2)).kids.push(p.id);
        }
        for (const l of L) if (l.as === 'spouse' && by.has(l.a) && by.has(l.b) && by.get(l.a).gen === by.get(l.b).gen) fam([l.a, l.b]);
        // whoever has no known parent joins the family of a brother or sister who has, from one to the next; the rest are groups of their own
        const under = (id) => [...fams.values()].find(f => f.kids.includes(id)), sibs = L.filter(l => l.as === 'sibling' && by.has(l.a) && by.has(l.b) && by.get(l.a).gen === by.get(l.b).gen);
        for (let more = true; more;) { more = false; for (const l of sibs) for (const [a, b] of [[l.a, l.b], [l.b, l.a]]) if (under(a) && !under(b)) { under(a).kids.push(b); more = true; } }
        for (const l of sibs) if (!under(l.a)) {
            const kids = new Set([l.a]);
            for (const id of kids) for (const o of sibs) if (o.a === id || o.b === id) kids.add(o.a === id ? o.b : o.a);
            fams.set('sib:' + l.a, { parents: [], kids: [...kids] });
        }
        // blocks: couples (and anyone who shares a child) stand side by side
        const rows = gens.map(g => {
            const ids = inTree.filter(p => p.gen === g).map(p => p.id), blocks = [];
            for (const id of ids) {
                if (blocks.some(b => b.includes(id))) continue;
                const b = [id];
                for (let i = 0; i < b.length; i++) for (const f of fams.values()) if (f.parents.length === 2 && f.parents.includes(b[i])) { const o = f.parents.find(x => x !== b[i]); if (!b.includes(o)) { if (i === 0 && b.length > 1) b.unshift(o), i++; else b.push(o); } }
                blocks.push(b);
            }
            return { gen: g, blocks };
        });
        return { by, pets, others, fams: [...fams.values()].filter(f => f.parents.length + f.kids.length > 1), rows };
    }

    /** Places in a row: as near as can be to where each wants to stand, in order, with the least distance kept (pool adjacent violators). */
    function lvPlace(want, sep) {
        const off = [0]; for (let i = 1; i < want.length; i++) off.push(off[i - 1] + sep[i - 1]);
        const st = [];
        want.forEach((w, i) => { st.push({ s: w - off[i], n: 1 }); while (st.length > 1 && st[st.length - 2].s / st[st.length - 2].n > st[st.length - 1].s / st[st.length - 1].n) { const b = st.pop(); const a = st[st.length - 1]; a.s += b.s; a.n += b.n; } });
        const out = []; for (const g of st) for (let k = 0; k < g.n; k++) out.push(g.s / g.n);
        return out.map((v, i) => v + off[i]);
    }

    function familyLayout(F, max, most = LV_NODE.max) {
        const P = familyPlan(F), N = LV_NODE;
        if (!P.rows.length) return null;
        const at = new Map(), famAt = (f) => f.parents.length ? f.parents.reduce((s, id) => s + at.get(id), 0) / f.parents.length : f.kids.reduce((s, id) => s + at.get(id), 0) / f.kids.length;
        const widthAt = (w) => {
            const cost = () => { let c = 0; for (const f of P.fams) for (const k of f.kids) c += Math.abs(famAt(f) - at.get(k)); return c; };
            const lay = () => {
                for (const r of P.rows) { let x = 0; for (const b of r.blocks) { for (const id of b) { at.set(id, x); x += w + (b.length > 1 ? N.tie : N.gap); } x += N.gap - (b.length > 1 ? N.tie : N.gap); } }
                for (let it = 0; it < 14; it++) {
                    const seq = it % 2 ? P.rows : P.rows.slice().reverse();
                    for (const r of seq) placeRow(r, true);
                }
                // last, from the bottom up: whoever has nobody above stands straight over their children
                for (const r of P.rows.slice().reverse()) if (!r.blocks.some(b => b.some(id => P.fams.some(f => f.parents.length && f.kids.includes(id))))) placeRow(r, false);
                return cost() + crossings(P, at) * 4000;
            };
            const placeRow = (r, up) => {
                        const want = [], sep = [], ids = [];
                        r.blocks.forEach((b, bi) => {
                            const pulls = [];
                            for (const id of b) for (const f of P.fams) { if (up && f.parents.length && f.kids.includes(id)) pulls.push(famAt(f) - (b.indexOf(id) - (b.length - 1) / 2) * (w + N.tie)); if (f.parents.includes(id) && f.kids.length) pulls.push(f.kids.reduce((s, k) => s + at.get(k), 0) / f.kids.length - (f.parents.reduce((s, q) => s + b.indexOf(q), 0) / f.parents.length - (b.length - 1) / 2) * (w + N.tie)); }
                            // whom nothing else holds stands by their brothers and sisters
                            if (!pulls.length) for (const id of b) for (const f of P.fams) if (!f.parents.length && f.kids.includes(id)) pulls.push((famAt(f) * f.kids.length - at.get(id)) / (f.kids.length - 1) - (b.indexOf(id) - (b.length - 1) / 2) * (w + N.tie));
                            const mid = (at.get(b[0]) + at.get(b[b.length - 1])) / 2;
                            want.push(pulls.length ? pulls.reduce((s, x) => s + x, 0) / pulls.length : mid);
                            if (bi) { const a = r.blocks[bi - 1]; sep.push(((a.length - 1) + (b.length - 1)) / 2 * (w + N.tie) + w + N.gap * 2); }
                            ids.push(b);
                        });
                        const mids = lvPlace(want, sep);
                        ids.forEach((b, i) => b.forEach((id, j) => at.set(id, mids[i] + (j - (b.length - 1) / 2) * (w + N.tie))));
            };
            // the order of the blocks and which of a couple stands left: try every swap that helps
            let best = lay();
            for (let pass = 0, better = true; better && pass < 4; pass++) {
                better = false;
                // a whole row turned round, or a pair of rows, which no single swap reaches
                for (let m = 1; m < 1 << P.rows.length; m++) { const turn = () => P.rows.forEach((r, i) => { if (m >> i & 1) { r.blocks.reverse(); for (const b of r.blocks) b.reverse(); } }); turn(); const c = lay(); if (c < best - .5) { best = c; better = true; } else turn(); }
                // a swap in one row, with the rows under and over it then put in the order that follows from it
                const snap = () => P.rows.map(r => r.blocks.map(b => b.slice())), back = (s) => P.rows.forEach((r, i) => { r.blocks = s[i]; });
                const spread = () => { for (const r of P.rows) { let x = 0; for (const b of r.blocks) for (const id of b) at.set(id, x++); } };
                const follow = (from) => {
                    const sortBy = (r, pull) => { spread(); const v = new Map(r.blocks.map(b => { const x = b.map(pull).filter(q => q !== null); return [b, x.length ? x.reduce((s, q) => s + q, 0) / x.length : null]; })); let last = -1; for (const b of r.blocks) { if (v.get(b) === null) v.set(b, last + .01); last = v.get(b); } r.blocks.sort((p, q) => v.get(p) - v.get(q)); for (const b of r.blocks) if (b.length === 2) { const [p, q] = b.map(pull); if (p !== null && q !== null && p > q) b.reverse(); } };
                    const above = (id) => { const q = P.fams.find(x => x.parents.length && x.kids.includes(id)); return q ? famAt(q) : null; };
                    const below = (id) => { const q = P.fams.filter(x => x.parents.includes(id) && x.kids.length); return q.length ? q.reduce((s, x) => s + x.kids.reduce((n, k) => n + at.get(k), 0) / x.kids.length, 0) / q.length : null; };
                    for (let i = from + 1; i < P.rows.length; i++) sortBy(P.rows[i], above);
                    for (let i = from - 1; i >= 0; i--) sortBy(P.rows[i], below);
                };
                P.rows.forEach((r, ri) => { for (let i = 0; i < r.blocks.length; i++) for (let j = i; j < r.blocks.length; j++) for (const flip of [0, 1]) { const s = snap(); [r.blocks[i], r.blocks[j]] = [r.blocks[j], r.blocks[i]]; if (flip) r.blocks[i].reverse(); follow(ri); spread(); if (crossings(P, at) * 4000 >= best) { back(s); continue; } const c = lay(); if (c < best - .5) { best = c; better = true; } else back(s); } });
                for (const r of P.rows) {
                    for (let i = 0; i < r.blocks.length; i++) for (let j = i + 1; j < r.blocks.length; j++) { [r.blocks[i], r.blocks[j]] = [r.blocks[j], r.blocks[i]]; const c = lay(); if (c < best - .5) { best = c; better = true; } else [r.blocks[i], r.blocks[j]] = [r.blocks[j], r.blocks[i]]; }
                    for (const b of r.blocks) if (b.length > 1) { b.reverse(); const c = lay(); if (c < best - .5) { best = c; better = true; } else b.reverse(); }
                }
                // while a line still crosses: one block taken out and put down elsewhere in its row, either way round
                for (const r of P.rows) for (let i = 0; i < r.blocks.length; i++) for (let j = 0; j < r.blocks.length && best >= 4000; j++) for (const flip of [0, 1]) {
                    const was = r.blocks, [b] = was.slice(i, i + 1), rest = was.filter(x => x !== b); if (flip && b.length < 2) continue;
                    r.blocks = [...rest.slice(0, j), flip ? b.slice().reverse() : b, ...rest.slice(j)];
                    const c = lay(); if (c < best - .5) { best = c; better = true; } else r.blocks = was;
                }
            }
            lay();
            const xs = [...at.values()], lo = Math.min(...xs) - w / 2, hi = Math.max(...xs) + w / 2;
            return { w, lo, width: hi - lo + N.pad * 2 };
        };
        let W = widthAt(most);
        if (W.width > max) W = widthAt(N.min);
        if (W.width > max) return null;
        // the widest node that still fits
        if (W.w === N.min) for (let w = most - 8; w > N.min; w -= 8) { const t = widthAt(w); if (t.width <= max) { W = t; break; } }
        W = widthAt(W.w);
        const X = (id) => Math.round((at.get(id) - W.lo + N.pad) * 2) / 2;
        const rows = P.rows.map(r => {
            const cells = r.blocks.flat().map(id => ({ id, x: X(id) - W.w / 2, w: W.w }));
            const ties = [];
            for (const f of P.fams) if (f.parents.length === 2 && r.blocks.some(b => { const i = b.indexOf(f.parents[0]), j = b.indexOf(f.parents[1]); return i >= 0 && j >= 0 && Math.abs(i - j) === 1; })) { const [a, b] = f.parents.map(X).sort((p, q) => p - q); f.tied = true; f.x = (a + b) / 2; ties.push({ x: a + W.w / 2, w: b - a - W.w, drop: f.kids.length > 0, pair: f.parents, kids: f.kids }); }
            return { gen: r.gen, cells, ties };
        });
        // the gap under each generation: one lane for each family whose lines would touch another's
        const gapFor = (parentsGen, first) => {
            const list = P.fams.filter(f => first ? !f.parents.length && P.by.get(f.kids[0]).gen === parentsGen + 1 : (f.parents.length ? P.by.get(f.parents[0]).gen === parentsGen && (f.kids.length || !f.tied) : f.kids.length && P.by.get(f.kids[0]).gen === parentsGen + 1))
                .map(f => { const drops = f.tied ? [f.x] : f.parents.map(X), kids = f.kids.map(X), all = [...drops, ...kids]; return { f, drops, kids, lo: Math.min(...all), hi: Math.max(...all) }; }).sort((a, b) => a.lo - b.lo);
            const lanes = [];
            for (const e of list) { let n = lanes.findIndex(l => l.every(o => o.hi + 6 < e.lo || e.hi + 6 < o.lo)); if (n < 0) { lanes.push([]); n = lanes.length - 1; } lanes[n].push(e); e.lane = n; }
            if (lanes.length > 1 && lanes.length < 6) {
                const cut = (ord) => { let n = 0; for (const a of list) for (const b of list) if (a !== b) { const ya = ord[a.lane], yb = ord[b.lane]; for (const d of a.drops) if (ya > yb && d > b.lo - 1 && d < b.hi + 1) n++; for (const k of a.kids) if (ya < yb && k > b.lo - 1 && k < b.hi + 1) n++; for (const d of a.drops) for (const k of b.kids) if (Math.abs(d - k) < 3 && ya > yb) n += 50; } return n; };
                const perms = (a) => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
                const order = () => { let bestO = null, bestN = Infinity; for (const o of perms(lanes.map((_, i) => i))) { const n = cut(o); if (n < bestN) { bestN = n; bestO = o; } } return { o: bestO, n: bestN }; };
                let best = order();
                // two that share a lane may need to stand over and under a third: then each gets its own
                if (best.n && lanes.length < list.length && list.length < 7) {
                    const was = list.map(e => e.lane), old = lanes.splice(0); list.forEach((e, i) => { e.lane = i; lanes.push([e]); });
                    const own = order();
                    if (own.n < best.n) best = own; else { lanes.splice(0, lanes.length, ...old); list.forEach((e, i) => { e.lane = was[i]; }); }
                }
                for (const e of list) e.lane = best.o[e.lane];
            }
            const height = list.length ? N.stub * 2 + Math.max(0, lanes.length - 1) * N.lane : 16;
            const seg = [];
            const paths = list.map(e => {
                const y = N.stub + e.lane * N.lane;
                for (const d of e.drops) seg.push({ f: e.f, v: true, x: d, a: 0, b: y });
                for (const k of e.kids) seg.push({ f: e.f, v: true, x: k, a: y, b: height });
                if (e.hi > e.lo) seg.push({ f: e.f, v: false, y, a: e.lo, b: e.hi });
                return { kids: e.f.kids, drops: e.drops, at: e.kids, y };
            });
            return { height, paths, seg };
        };
        const g0 = P.rows[0].gen, top = P.fams.some(f => !f.parents.length && P.by.get(f.kids[0]).gen === g0) ? gapFor(g0 - 1, true) : null;
        const gaps = P.rows.slice(0, -1).map(r => gapFor(r.gen, false));
        const out = { width: Math.ceil(W.width), node: W.w, top, rows, gaps, pets: P.pets, others: P.others };
        out.check = familyCheck(out);
        return out;
    }

    /** How often the lines of two families would cross, by the order of the rows. */
    function crossings(P, at) {
        let n = 0;
        const e = [];
        for (const f of P.fams) if (f.parents.length) for (const k of f.kids) e.push({ g: P.by.get(k).gen, a: f.parents.reduce((s, id) => s + at.get(id), 0) / f.parents.length, b: at.get(k), f });
        for (let i = 0; i < e.length; i++) for (let j = i + 1; j < e.length; j++) if (e[i].g === e[j].g && e[i].f !== e[j].f && (e[i].a - e[j].a) * (e[i].b - e[j].b) < 0) n++;
        // brothers and sisters with no known parent hang from a bar of their own: over or under another family's bar, whichever crosses less
        const span = (f) => { const kids = f.kids.map(k => at.get(k)), drop = f.parents.length ? [f.parents.reduce((s, id) => s + at.get(id), 0) / f.parents.length] : [], all = [...kids, ...drop]; return { kids, drop, lo: Math.min(...all), hi: Math.max(...all) }; };
        const over = (a, b) => b.drop.filter(x => x >= a.lo && x <= a.hi).length + a.kids.filter(x => x > b.lo && x < b.hi).length;       // a's bar above b's
        P.fams.forEach((f, i) => { if (f.parents.length) return; for (const [j, o] of P.fams.entries()) if (j !== i && o.kids.length && (o.parents.length || j > i) && P.by.get(o.kids[0]).gen === P.by.get(f.kids[0]).gen) { const a = span(f), b = span(o); n += Math.min(over(a, b), over(b, a)); } });
        return n;
    }

    /** What must be 0: people over each other, two families on the same stretch of line, lines that cross. */
    function familyCheck(R) {
        let nodes = 0, shared = 0, crossed = 0;
        for (const r of R.rows) { const c = r.cells.slice().sort((a, b) => a.x - b.x); for (let i = 1; i < c.length; i++) if (c[i].x < c[i - 1].x + c[i - 1].w + 8) nodes++; }
        for (const g of [R.top, ...R.gaps]) if (g) for (let i = 0; i < g.seg.length; i++) for (let j = i + 1; j < g.seg.length; j++) {
            const a = g.seg[i], b = g.seg[j]; if (a.f === b.f) continue;
            if (a.v === b.v) { if (Math.abs(a.v ? a.x - b.x : a.y - b.y) < 3 && Math.min(a.b, b.b) - Math.max(a.a, b.a) > 0) shared++; }
            else { const v = a.v ? a : b, h = a.v ? b : a; if (v.x > h.a - 1 && v.x < h.b + 1 && h.y > v.a - 1 && h.y < v.b + 1) crossed++; }
        }
        return { nodes, shared, crossed };
    }

    // ── the card ──

    var cardRO = null, famCache = null;

    /** Draws the body of a card for the width such cards had last time, and again when it turns out otherwise. `draw(width)`. */
    function drawByWidth(body, draw) {
        const at = (width) => { body.drawnWidth = width; draw(width); };
        at(state.cardWidth || 360);
        if (typeof ResizeObserver === 'undefined') return;
        if (!cardRO) cardRO = new ResizeObserver((list) => {
            for (const e of list) {
                const el = e.target, width = Math.floor(e.contentRect.width);
                if (width <= 0 || Math.abs(width - el.drawnWidth) <= 1) continue;
                state.cardWidth = width;
                // drawn at once, before the wrong width is ever painted; not watched meanwhile, for its height changes with it, and a
                // watched box that changes while its size is being reported makes the browser complain
                cardRO.unobserve(el);
                el.drawAt(width);
                el.ownerDocument.defaultView.requestAnimationFrame(() => { if (el.isConnected) cardRO.observe(el); });
            }
        });
        body.drawAt = at;
        cardRO.observe(body);
    }

    /** What is open and typed in the card; a new one for every chat. */
    function famState() {
        if (!state.fam || state.fam.chatId !== state.chatId) state.fam = { chatId: state.chatId, open: null, view: 'list', x: null, form: { name: '', as: 'parent', of: 'you', word: '' }, was: null };
        return state.fam;
    }
    const famSay = (op) => send({ type: 'living_edit', chatId: state.chatId, part: 'family', ...op });
    const famSame = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

    const FAM_EDGE = 5, FAM_NAMES = 30;                    // the tree's box: its edge, and the strip with the names of the generations
    const FAM_SCROLL = { node: 112, people: 40 };          // the tree that scrolls: its nodes, and how many it is drawn for (the layout tries every order)

    /** The tree for this width: { R, names } (whether the generations' names have room), or null when it does not fit. */
    function famLayout(F, width) {
        const others = new Set(F.others);
        const input = { people: F.people, links: F.links.filter(l => !others.has(l.a) && !others.has(l.b)) };
        const key = JSON.stringify([width, input.people.map(p => [p.id, p.gen, !!p.pet, !!p.you]), input.links.map(l => [l.a, l.as, l.b])]);
        if (famCache && famCache.key === key) return famCache.fit;
        const free = width === null ? 1e6 : width - FAM_EDGE * 2;
        // so many in one generation that no order fits: the list, without trying the orders
        const widest = Math.max(...familyPlan(input).rows.map(r => { const n = r.blocks.reduce((s, b) => s + b.length, 0); return n * LV_NODE.min + (n - 1) * LV_NODE.gap + LV_NODE.pad * 2; }));
        const fit = (names) => {
            const max = free - (names ? FAM_NAMES : 0), R = widest > max ? null : familyLayout(input, max, width === null ? FAM_SCROLL.node : LV_NODE.max);
            return R && { R, names };
        };
        famCache = { key, fit: fit(true) || fit(false) };
        return famCache.fit;
    }

    function famFace(p) {
        const url = S()?.enableAvatars ? (avatarFor(p.name) || p.pic) : null;
        return url ? h('img', { class: 'rpgc-avatar', src: url, alt: '' }) : h('span', { class: 'glyph', 'aria-hidden': 'true' }, Array.from(p.name || '?')[0]);
    }

    // a drawn face for whoever has no picture: by age (newborn, child, adult, old) and by what the word for them says (she, he, or not said).
    // Plain heads and shoulders at every age; the colours come from the line of blood (010).
    const FACE = (() => {
        const p = (cls, d) => `<path class="${cls}" d="${d}"/>`, e = (cls, x, y, rx, ry) => `<ellipse class="${cls}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
        const child = p('cloth', 'M15 66c0-14 7-20 17-20s17 6 17 20z') + p('neck', 'M28 40h8v10c0 3-8 3-8 0z') + e('skin', 32, 31, 10, 11.5);
        const she = p('cloth', 'M10 66c1-17 10-23 22-23s21 6 22 23z') + p('trim', 'M25 43l7 8 7-8') + p('neck', 'M28 34h8v12c0 3-8 3-8 0z') + e('skin', 32, 26, 9.5, 11);
        const he = p('cloth', 'M7 66c0-17 11-23 25-23s25 6 25 23z') + p('trim', 'M24 43l8 10 8-10') + p('neck', 'M28 34h8v12c0 3-8 3-8 0z') + e('skin', 32, 26, 9.5, 11);
        const swept = (y) => p('hair', `M21 ${y + 1}c-1-10 4-14.5 11-14.5s12 4.5 11 14.5c-3-1-5-4-6-8-3 4-9 7-16 8z`);
        const short = (y) => p('hair', `M21 ${y}c-1-9 4-13.5 11-13.5s12 4.5 11 13.5c-1.5-3-3-5-5-6-5 1.5-9 1.5-13 0-2 1-3 3-4 6z`);
        const beard = (n) => p('hair', `M23 29c0 11 4 ${n} 9 ${n}s9-${n - 11} 9-${n}c-3 3-5 3-9 3s-6 0-9-3z`);
        return {
            pet: e('skin', 32, 40, 11, 9) + e('skin', 18, 29, 5, 7) + e('skin', 27, 21, 5, 7) + e('skin', 38, 21, 5, 7) + e('skin', 47, 29, 5, 7),
            baby: p('cloth', 'M13 66C11 46 20 36 32 36s21 10 19 30z') + p('trim', 'M18 64c4-14 22-20 30-14') + e('hair', 32, 29, 14, 14) + e('skin', 32, 31, 10.5, 10.5),
            child: child + short(31), childf: e('hair', 18.5, 33, 5, 5) + e('hair', 45.5, 33, 5, 5) + child + swept(31), childm: child + short(31),
            adult: he + short(26), adultf: p('hair', 'M18 27c0-12 6-17 14-17s14 5 14 17c0 9 1 14 3 19H15c2-5 3-10 3-19z') + she + swept(26), adultm: he + short(26), adultmb: he + short(26) + beard(12),
            old: he + short(26), oldf: e('hair', 32, 12, 6, 6) + she + swept(26), oldm: he + short(26) + beard(17)
        };
    })();
    function famPortrait(p) {
        const url = S()?.enableAvatars ? (avatarFor(p.name) || p.pic) : null;
        if (url) return h('span', { class: 'face' }, h('img', { src: url, alt: '' }));
        const age = p.newborn ? 0 : p.age, old = age !== null && age >= 58;
        const kind = p.pet ? 'pet' : age !== null && age < 2 ? 'baby' : (age !== null && age < 14 ? 'child' : old ? 'old' : 'adult') + (p.sex || '');
        const face = h('span', { class: 'face' + (old ? ' old' : ''), 'aria-hidden': 'true' });
        face.innerHTML = `<svg viewBox="0 0 64 64">${FACE[kind === 'adultm' && age > 38 ? 'adultmb' : kind]}</svg>`;          // drawn above, nothing of the story in it
        return face;
    }

    function famNode(p, line, redraw) {
        const on = famState().open === p.id;
        const cls = `rpgc-fam-node rpgc-kin blood${p.line || 0}` + (p.you ? ' you' : '') + (p.dead ? ' dead' : '') + (p.bare ? ' bare' : '') + (line ? ' line' : '') + (on ? ' on' : '');
        const rival = rivalOf(p), age = p.age ? forgeNum(p.age) : null, mark = p.dead ? '\u{1F56F}\uFE0F' : rival ? '\u2694\uFE0F' : p.newborn ? '\u{1F331}' : null;
        // the age stands on the portrait, and a newborn's in days: the words then leave it out
        const rel = age && p.rel.endsWith(`, ${p.age}`) ? p.rel.slice(0, -`, ${p.age}`.length) : p.newborn ? p.rel.replace(/, born .*$/, '') : p.rel;
        return h('button', { type: 'button', class: cls, 'aria-pressed': on ? 'true' : 'false', 'data-fam': p.id, onclick: () => { famState().open = on ? null : p.id; redraw(p.id); } },
            famPortrait(p), h('span', { class: 'who' }, h('b', null, p.name), h('small', null, rel), p.newborn ? h('small', null, p.newborn) : null, p.dead ? h('small', null, 'dead') : null, rival ? h('small', null, '\u2694\uFE0F rival') : null, line && p.of ? h('small', null, p.of) : null),
            mark ? h('span', { class: 'mark', 'aria-hidden': 'true' }, mark) : null, age ? h('span', { class: 'age' }, age) : null);
    }

    /** The branches of one family under its parents, with round corners and a leaf where one comes down to a child. */
    function famBranch(p, height, line) {
        const r = Math.min(LV_NODE.stub, height - p.y), lo = Math.min(...p.at), hi = Math.max(...p.at), mid = (lo + hi) / 2, ways = [];
        // from each parent's line to each child; brothers and sisters with no known parent hang from the middle of their own bar
        for (const from of p.drops.length ? p.drops : [mid]) for (const to of p.at) {
            const by = to - from, turn = Math.min(r, Math.abs(by) / 2), way = Math.sign(by);
            const start = p.drops.length ? `M${from} 0${Math.abs(by) < 1 ? '' : `V${p.y - Math.min(turn, p.y)}Q${from} ${p.y} ${from + way * turn} ${p.y}`}` : `M${from} ${p.y}`;
            ways.push(Math.abs(by) < 1 ? `${start}V${height}` : `${start}H${to - way * turn}Q${to} ${p.y} ${to} ${p.y + turn}V${height}`);
        }
        if (!p.at.length) for (const from of p.drops) ways.push(`M${from} 0V${p.y}H${(Math.min(...p.drops) + Math.max(...p.drops)) / 2}`);
        const left = p.drops.length ? p.drops.reduce((s, x) => s + x, 0) / p.drops.length : mid;
        const leaf = (x) => { const s = x < left ? -1 : 1; return `<path class="leaf" d="M${x} ${p.y + 4}q${s * 3} -10 ${s * 13} -9q${-s} 10 ${-s * 13} 9z"/>`; };
        return `<g class="blood${line}"><g class="glow">${ways.map(d => `<path d="${d}"/>`).join('')}</g>${ways.map(d => `<path d="${d}"/>`).join('')}${p.at.map(leaf).join('')}</g>`;
    }

    function famChart(F, fit, redraw) {
        const { R, names } = fit, by = new Map(F.people.map(p => [p.id, p]));
        const blood = (ids) => { const p = ids.map(id => by.get(id)).find(q => q && q.line); return p ? p.line : 0; };
        const row = (r) => {
            const pair = (t) => {
                const el = h('i', { class: `tie blood${blood(t.kids.length ? t.kids : t.pair)}` + (t.drop ? ' drop' : ''), 'aria-hidden': 'true' });
                el.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/></svg>';
                return el;
            };
            const parts = [...r.cells.map(c => ({ x: c.x, w: c.w, el: famNode(by.get(c.id), false, redraw) })), ...r.ties.map(t => ({ x: t.x, w: t.w, el: pair(t) }))].sort((a, b) => a.x - b.x);
            const cols = []; let x = 0;
            for (const p of parts) { cols.push(`${p.x - x}px`, `${p.w}px`); x = p.x + p.w; }
            const el = h('div', { class: 'rpgc-fam-row' }, names ? h('span', { class: 'gen', 'aria-hidden': 'true' }, famGenTitle(r.gen)) : null,
                parts.map((p, i) => { const cell = h('span', null, p.el); cell.style.gridColumn = String(i * 2 + 2); return cell; }));
            el.style.gridTemplateColumns = cols.join(' ');
            return el;
        };
        const gap = (g) => {
            if (!g) return null;
            const box = document.createElement('div');          // the paths are numbers only
            box.innerHTML = `<svg class="rpgc-fam-gap" width="${R.width}" height="${g.height}" viewBox="0 0 ${R.width} ${g.height}" aria-hidden="true">${g.paths.map(p => famBranch(p, g.height, blood(p.kids))).join('')}</svg>`;
            return box.firstElementChild;
        };
        const el = h('div', { class: 'rpgc-fam' + (names ? ' named' : ''), role: 'group', 'aria-label': 'Family tree' }, gap(R.top), R.rows.map((r, i) => [row(r), gap(R.gaps[i])]));
        el.style.width = `${R.width}px`;
        return el;
    }

    /** The tree in its box. One wider than the card scrolls in it, and starts at you. */
    function famBox(F, fit, scrolls, redraw) {
        const box = h('div', { class: 'rpgc-fam-box' + (scrolls ? ' wide' : '') }, famChart(F, fit, redraw));
        if (!scrolls) return box;
        Object.assign(box, { tabIndex: 0 });
        const st = famState(), you = F.people.find(p => p.you), cell = fit.R.rows.flatMap(r => r.cells).find(c => c.id === you.id);
        // Safari tells of a scroll late: the box still on the screen says where the tree stands
        if (st.box && st.box.isConnected && st.box.clientWidth) st.x = st.box.scrollLeft;
        const go = () => { st.box = box; box.scrollLeft = st.x !== null ? st.x : (fit.names ? FAM_NAMES : 0) + FAM_EDGE + cell.x + cell.w / 2 - box.clientWidth / 2; };
        box.addEventListener('scroll', () => { if (box.isConnected && box.clientWidth) st.x = box.scrollLeft; }, { passive: true });
        requestAnimationFrame(go);
        return box;
    }

    /** Whose colour is whose, when there is more than one line of blood. */
    function famKey(F) {
        if ((F.lines || []).length < 2) return null;
        const by = new Map(F.people.map(p => [p.id, p]));
        const one = (cls, text) => h('span', { class: cls }, h('i', { 'aria-hidden': 'true' }), text);
        return h('div', { class: 'rpgc-fam-key' }, F.lines.map(l => one(`blood${l.line}`, by.get(l.of).you ? 'your family' : `${by.get(l.of).name}\u2019s family`)), one('you', 'you'));
    }

    /** List or tree, where the tree does not fit the card. */
    function famView(redraw) {
        const btn = (view, label) => h('button', { type: 'button', class: 'rpgc-btn' + (famState().view === view ? ' primary' : ''), 'aria-pressed': famState().view === view ? 'true' : 'false', 'data-fam': `view-${view}`, onclick: () => { famState().view = view; redraw(`view-${view}`); } }, label);
        return h('div', { class: 'rpgc-row rpgc-filters', role: 'group', 'aria-label': 'View' }, btn('list', 'List'), btn('tree', 'Tree'));
    }

    function famGenTitle(g) {
        return g <= -3 ? 'Further back' : g === -2 ? 'Grandparents' : g === -1 ? 'Parents' : g === 0 ? 'You and yours' : g === 1 ? 'Children' : g === 2 ? 'Grandchildren' : 'Further on';
    }

    /** The narrow tree: a list by generation, the open person's panel under their name. */
    function famList(F, redraw) {
        const inTree = F.people.filter(p => !p.pet && !F.others.includes(p.id));
        const gens = [...new Set(inTree.map(p => p.gen))].sort((a, b) => a - b);
        const open = famState().open;
        return h('div', { class: 'rpgc-fam-list', role: 'group', 'aria-label': 'Family tree' },
            gens.map(g => h('div', { class: 'gen' + (g === 0 ? ' you' : '') }, h('h5', null, famGenTitle(g)),
                inTree.filter(p => p.gen === g).map(p => [famNode(p, true, redraw), open === p.id ? famPanel(F, p, redraw) : null]))));
    }

    /** The People card of someone, opened and brought into view. */
    function famOpenPerson(p) {
        const find = () => {
            const sec = root.querySelector('details.rpgc-sec[data-open-key="people"]');
            if (!sec) return null;
            const names = [...sec.querySelectorAll('.rpgc-person .name')];
            const starts = (n) => { const a = n.textContent.trim().toLowerCase(), b = p.name.toLowerCase(); return a.startsWith(b + ' ') || b.startsWith(a + ' '); };
            const hit = names.find(n => famSame(n.textContent, p.name)) || names.find(starts);
            return { sec, card: hit ? hit.closest('.rpgc-person') : null };
        };
        let f = find();
        if (f && !f.card && (state.peopleFilter || 'all') !== 'all') { state.peopleFilter = 'all'; render(); f = find(); }
        if (!f) return;
        f.sec.open = true;
        for (let d = f.card && f.card.parentElement; d && d !== f.sec; d = d.parentElement) if (d.tagName === 'DETAILS') d.open = true;
        const el = f.card || f.sec;
        if (el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    /** The Forge, with this person chosen (task 98 reads state.forgePick). */
    function famForge(p) {
        state.forgePick = { name: p.name, key: p.id };
        state.open.forge = true;
        render();
        const sec = root.querySelector('details.rpgc-sec[data-open-key="forge"]');
        if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    /** "Change the tie": the fold below, filled with the tie that holds this person. */
    function famChange(F, p, redraw) {
        const st = famState(), t = p.prov;
        let { a, as, b } = t;
        if (a !== p.id && as !== 'pet') { [a, b] = [b, a]; if (as === 'parent') as = 'child'; }
        const name = (id) => (id === 'you' ? 'you' : (F.people.find(q => q.id === id) || {}).name || id);
        st.form = { name: name(a), as, of: name(b), word: (t.turned ? t.b : t.a) === a ? t.word || '' : '' };
        st.was = { id: p.id, name: st.form.name, a: t.a, as: t.as, b: t.b };
        state.open['fam-add'] = true;
        redraw(null);
        const input = root.querySelector('details[data-open-key="fam-add"] input');
        if (input) { if (input.scrollIntoView) input.scrollIntoView({ block: 'center' }); input.focus({ preventScroll: true }); }
    }

    function famPanel(F, p, redraw) {
        const close = h('button', { type: 'button', class: 'rpgc-btn icon', 'aria-label': 'Close', onclick: () => { famState().open = null; redraw(p.id); } });
        close.innerHTML = hudIcon('lost', 16);
        const rows = (p.rows || []).map(([k, v, icon]) => {
            const dd = h('dd', null, h('span', null, v));
            if (icon) dd.insertAdjacentHTML('afterbegin', hudIcon(icon, 16));
            return [h('dt', null, k), dd];
        });
        const rival = rivalOf(p);
        if (rival) rows.push([h('dt', null, 'Rival'), h('dd', null, h('span', null, rivalFarName(rival.far) + (rival.about ? `, over ${rival.about}` : '')))]);
        const forge = state.hms && state.hms.forge;
        const carded = ((state.hms && state.hms.chars && state.hms.chars.people) || []).some(c => c.carded && famSame(c.name, p.name));
        const btn = (label, press) => h('button', { type: 'button', class: 'rpgc-btn', onclick: press }, label);
        const acts = (p.you ? [] : [
            rival ? btn('Open the rivalry', () => rivalOpen(rival)) : null,
            !p.bare && !p.pet ? btn('Open their card', () => famOpenPerson(p)) : null,
            forge && forge.on !== false && !p.pet && !carded ? btn('Forge a card', () => famForge(p)) : null,
            p.prov ? btn('Change the tie', () => famChange(F, p, redraw)) : null,
            p.prov ? btn('Take out', () => { const t = p.prov; famState().open = null; famSay({ op: 'cut', a: t.a, as: t.as, b: t.b, word: t.word, turned: t.turned, who: p.id }); }) : null]).filter(Boolean);
        return h('div', { class: 'rpgc-srcpop', role: 'group', 'aria-label': p.name },
            h('header', null, h('span', { class: 'ttl' }, h('span', { class: 'lbl' }, p.you ? 'You' : p.rel), h('b', null, p.name)), close),
            h('dl', { class: 'rows' }, rows),
            acts.length ? h('div', { class: 'acts' }, acts) : null);
    }

    /** "Add someone", and the same fields when a tie is changed. */
    function famAddFold(F) {
        const st = famState(), f = st.form;
        // another person's name in the form is another tie: it is added, and the one being changed stays
        const changing = () => !!(st.was && F.people.some(p => p.id === st.was.id) && famSame(f.name, st.was.name));
        const field = (key, el) => { el.value = f[key]; el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { f[key] = el.value; }); return el; };
        const name = field('name', h('input', { type: 'text', maxlength: '60', placeholder: 'Name', 'aria-label': 'Name' }));
        const as = field('as', h('select', { 'aria-label': 'What they are' }, [['parent', 'parent'], ['child', 'child'], ['spouse', 'husband or wife'], ['sibling', 'brother or sister'], ['pet', 'pet'], ['relative', 'another relative']]
            .map(([v, l]) => h('option', { value: v }, l))));
        const names = () => ['you', ...F.people.filter(p => !p.you && !(changing() && famSame(p.name, f.name))).map(p => p.name)];
        const options = () => names().map(n => h('option', { value: n }, n));
        if (!names().includes(f.of)) f.of = 'you';
        const of = field('of', h('select', { 'aria-label': 'Of whom' }, options()));
        const word = field('word', h('input', { type: 'text', maxlength: '24', placeholder: 'The word for it, if any', 'aria-label': 'The word for it' }));
        const go = () => {
            if (!f.name.trim()) return;
            const change = changing();
            famSay({ op: change ? 'change' : 'add', a: f.name.trim(), as: f.as, b: f.of, word: f.word.trim(), ...(change ? { was: { a: st.was.a, as: st.was.as, b: st.was.b } } : {}) });
            st.form = { name: '', as: 'parent', of: 'you', word: '' };
            st.was = null;
            name.value = ''; word.value = '';
        };
        for (const el of [name, word]) el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
        const button = h('button', { type: 'button', class: 'rpgc-btn primary', onclick: go }, changing() ? 'Save' : 'Add');
        const follow = () => {
            button.textContent = changing() ? 'Save' : 'Add';
            of.replaceChildren(...options());
            if (!names().includes(f.of)) f.of = 'you';
            of.value = f.of;
        };
        name.addEventListener('input', follow);
        const fold = simSubdet('fam-add', 'Add someone',
            h('div', { class: 'rpgc-row' }, name, as, h('span', { class: 'rpgc-note' }, 'of'), of, word, button),
            h('p', { class: 'rpgc-note' }, 'For example: aunt, stepfather, warhorse. Kept in this chat; a Return by Death does not undo what you add.'));
        // closing the fold forgets the change
        fold.addEventListener('toggle', () => {
            if (fold.open || !st.was) return;
            st.was = null;
            Object.assign(f, { name: '', as: 'parent', of: 'you', word: '' });
            name.value = ''; word.value = ''; as.value = f.as;
            follow();
        });
        return fold;
    }

    /** What you took out, one row for each press, with "Put back". */
    function famTaken(F) {
        const presses = new Map();
        for (const o of F.out || []) if (!presses.has(o.at)) presses.set(o.at, o);
        if (!presses.size) return null;
        const line = (o) => {
            const subject = o.who || (o.a === 'you' ? o.b : o.a);
            const other = famSame(subject, o.a) ? o.b : o.a;
            const word = famSame(subject, o.turned ? o.b : o.a) ? o.word : null;
            if (o.as === 'parent') return `${subject} \u00B7 ${famSame(subject, o.b) ? 'child of' : 'parent of'} ${other}`;
            if (o.as === 'spouse') return `${subject} \u00B7 married to ${other}`;
            if (o.as === 'pet') return `${o.a} \u00B7 ${o.word || 'pet'} of ${o.b}`;
            return `${subject} \u00B7 ${word || (o.as === 'sibling' ? 'sibling' : 'a relative')} of ${other}`;
        };
        return simSubdet('fam-out', `Taken out by you (${presses.size})`, h('ul', { class: 'rpgc-list' }, [...presses.values()].map(o =>
            h('li', null, h('span', { class: 'grow' }, line(o)), h('button', { type: 'button', class: 'rpgc-btn', onclick: () => famSay({ op: 'restore', a: o.a, as: o.as, b: o.b }) }, 'Put back')))));
    }

    /** Everything in the card, for a body this wide. */
    function famContent(F, width, redraw) {
        const taken = famTaken(F), add = famAddFold(F);
        if (F.people.length < 2) return [h('p', { class: 'rpgc-note' }, 'No family yet. Who belongs to whom is read from the lorebook, the bonds on the People card and the story. You can add someone yourself.'), add, taken];
        const by = new Map(F.people.map(p => [p.id, p])), pets = F.people.filter(p => p.pet), who = by.get(famState().open);
        const own = famLayout(F, width), choice = !own && F.people.length - pets.length <= FAM_SCROLL.people, fit = own || (choice && famState().view === 'tree' ? famLayout(F, null) : null);
        const inFoot = who && (who.pet || F.others.includes(who.id));
        const box = (title, list, cls) => (list.length ? h('div', { class: cls }, h('h5', null, title), h('div', { class: 'in' }, list.map(p => famNode(p, true, redraw)))) : null);
        return [
            choice ? famView(redraw) : null,
            fit ? famBox(F, fit, !own, redraw) : famList(F, redraw),
            who && fit && !inFoot ? famPanel(F, who, redraw) : null,
            famKey(F),
            F.others.length || pets.length ? h('div', { class: 'rpgc-fam-foot' }, box('Other relatives', F.others.map(id => by.get(id)), 'rpgc-fam-more'), box('Pets', pets, 'rpgc-fam-more pets')) : null,
            inFoot ? famPanel(F, who, redraw) : null,
            add,
            h('p', { class: 'rpgc-note' }, 'Press a person to see where a tie comes from, or to change it.'),
            taken];
    }

    function renderFamily() {
        const F = state.hms && state.hms.family;
        if (!F) return null;
        const pets = F.people.filter(p => p.pet).length, n = F.people.length - pets;
        const sec = section('family', 'Family', state.open, n >= 2 ? `${n} people${pets ? `, ${pets} ${pets === 1 ? 'pet' : 'pets'}` : ''}` : null);
        const body = sec.lastElementChild;
        const draw = (width, focus) => {
            body.replaceChildren(...famContent(F, width, (id) => { draw(body.drawnWidth, id); }).filter(Boolean));
            if (focus) { const node = [...body.querySelectorAll('[data-fam]')].find(x => x.dataset.fam === focus); if (node) node.focus({ preventScroll: true }); }
        };
        drawByWidth(body, draw);
        return sec;
    }
