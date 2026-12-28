    // ── relationships (Wave 4H, tasks/design/4h/contract.md) ──
    // The Relationships card (hms.ties): how the others stand with each other, as a map of people and lines, or as a list when they do not
    // fit. Press a line: how the two stand and how they got there. Press a person: their ties. With "What your character knows" on there is a
    // second view, made of what reached the player's character alone.

    // Where the people of the map stand (tasks/design/4h/layout-check.mjs has the measurements).
    // tiesLayout(people, ties, width) -> { w, h, nodes: [{ id, x, y }], lines: [{ i, x1, y1, x2, y2, lx, ly, lw, lh }], crossed } or null (then the list).
    //   people: [id], in the order they are to be read; ties: [{ a, b, label }]; width: the inner width of the map.
    // People stand on a grid, a tie is a straight line with its word on it. Never: a line through a person, a word on a person, a word on
    // another word. Lines may cross, at most TIE.cross times, and only when no other order is better. The same input gives the same map.
    const TIE = { node: [98, 124], gapX: 82, gapY: 64, pad: 14, max: 12, rows: 4, cols: 4, cross: 2, word: 78, line: 17, em: 6.6 };

    /** The size of a tie's word: one line, or two when it is longer than the room between two people. */
    function tieWord(label) {
        const words = String(label).split(' '), len = (s) => s.length * TIE.em + 18;
        if (len(label) <= TIE.word) return [len(label), TIE.line + 7];
        let best = len(label);
        for (let i = 1; i < words.length; i++) best = Math.min(best, Math.max(len(words.slice(0, i).join(' ')), len(words.slice(i).join(' '))));
        return [best, TIE.line * 2 + 7];
    }

    function tiesLayout(people, ties, width) {
        const n = people.length, [nw, nh] = TIE.node;
        const cols = Math.min(TIE.cols, n, Math.floor((width - 2 * TIE.pad + TIE.gapX) / (nw + TIE.gapX)));
        if (n < 2 || n > TIE.max || cols < 2) return null;
        const ix = new Map(people.map((id, i) => [id, i])), E = ties.map((t, i) => ({ i, a: ix.get(t.a), b: ix.get(t.b), size: tieWord(t.label) })).filter(e => e.a !== undefined && e.b !== undefined);
        let best = null;
        for (let c = Math.max(2, cols - 1); c <= cols; c++) for (let r = Math.ceil(n / c); r <= Math.ceil(n / c) + 1; r++) {
            if (r > TIE.rows) continue;
            const R = tiePlace(n, E, c, r, width);
            if (R && (!best || R.cost < best.cost - .5)) best = R;
        }
        if (!best || best.crossed > TIE.cross) return null;
        return { w: best.w, h: best.h, crossed: best.crossed, nodes: people.map((id, i) => ({ id, x: best.xs[best.at[i] % best.c], y: best.ys[Math.floor(best.at[i] / best.c)] })), lines: best.lines };
    }

    /** The best order on a grid of c by r: from a few starts, two places changed for as long as it gets better. */
    function tiePlace(n, E, c, r, width) {
        const [nw, nh] = TIE.node, cells = c * r;
        // the columns share the room, but stay close enough to read a line
        const stepX = c > 1 ? Math.min((width - 2 * TIE.pad - nw) / (c - 1), nw + 150) : 0, left = (width - stepX * (c - 1)) / 2;
        const xs = Array.from({ length: c }, (_, i) => left + i * stepX), ys = Array.from({ length: r }, (_, i) => TIE.pad + nh / 2 + i * (nh + TIE.gapY));
        const deg = Array(n).fill(0); for (const e of E) { deg[e.a]++; deg[e.b]++; }
        const cost = (at, lim) => tieCost(at, E, c, xs, ys, null, lim);
        let best = null;
        let s = 7; const rnd = (k) => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * k); };
        for (let start = 0; start < 6; start++) {
            const at = tieStart(n, E, deg, c, r, start, rnd);
            const who = Array(cells).fill(-1); at.forEach((p, i) => { who[p] = i; });
            let now = cost(at, Infinity);
            for (let round = 0, better = true; better && round < 14; round++) {
                better = false;
                for (let p = 0; p < cells; p++) for (let q = p + 1; q < cells; q++) {
                    if (who[p] < 0 && who[q] < 0) continue;
                    const swap = () => { const a = who[p], b = who[q]; who[p] = b; who[q] = a; if (a >= 0) at[a] = q; if (b >= 0) at[b] = p; };
                    swap();
                    const v = cost(at, now - .5);
                    if (v < now - .5) { now = v; better = true; } else swap();
                }
            }
            if (!best || now < best.cost - .5) best = { cost: now, at: at.slice() };
            if (start > 2 && best.cost < 900) break;          // no line crosses: good enough
        }
        if (best.cost >= 1e6) return null;
        const out = { lines: [], crossed: 0 };
        tieCost(best.at, E, c, xs, ys, out, Infinity);
        // rows nobody stands in fall away
        const used = [...new Set(best.at.map(p => Math.floor(p / c)))].sort((a, b) => a - b), last = used[used.length - 1], first = used[0], up = ys[first] - ys[0];
        for (const l of out.lines) { l.y1 -= up; l.y2 -= up; l.ly -= up; }
        return { ...out, cost: best.cost + r * 20, at: best.at, c, w: width, h: ys[last] - up + nh / 2 + TIE.pad, xs, ys: ys.map(y => y - up) };
    }

    /** A first order: walking the ties from the person with the most of them; later starts shuffle. */
    function tieStart(n, E, deg, c, r, start, rnd) {
        const order = [], seen = new Set(), by = [...Array(n).keys()].sort((a, b) => deg[b] - deg[a] || a - b);
        for (const f of by) { if (seen.has(f)) continue; const q = [f]; seen.add(f); while (q.length) { const k = q.shift(); order.push(k); for (const e of E) for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) if (x === k && !seen.has(y)) { seen.add(y); q.push(y); } } }
        if (start > 1) for (let i = n - 1; i > 0; i--) { const j = rnd(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
        const cells = [...Array(c * r).keys()];
        if (start === 1) for (let y = 1; y < r; y += 2) cells.splice(y * c, c, ...cells.slice(y * c, y * c + c).reverse());       // like a snake
        if (start > 3) for (let i = cells.length - 1; i > 0; i--) { const j = rnd(i + 1); [cells[i], cells[j]] = [cells[j], cells[i]]; }
        const at = Array(n); order.forEach((k, i) => { at[k] = cells[i]; });
        return at;
    }

    /** What an order costs: length, crossings, and far more for a line through a person or a word without room; it stops at `lim`. `out` gets the lines. */
    function tieCost(at, E, c, xs, ys, out, lim) {
        const [nw, nh] = TIE.node, N = at.map(p => [xs[p % c], ys[Math.floor(p / c)]]);
        let v = 0;
        const L = E.map(e => { const [ax, ay] = N[e.a], [bx, by] = N[e.b]; v += Math.hypot(bx - ax, (by - ay) * 1.1); return { e, ax, ay, bx, by }; });
        if (v >= lim) return v;
        // through somebody else
        for (const l of L) for (let i = 0; i < N.length; i++) if (i !== l.e.a && i !== l.e.b && tieHits(l, N[i][0], N[i][1], nw / 2 + 5, nh / 2 + 5)) { v += 1e6; if (v >= lim) return v; }
        for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
            const p = L[i], q = L[j]; if (p.e.a === q.e.a || p.e.a === q.e.b || p.e.b === q.e.a || p.e.b === q.e.b) continue;
            const d = (ox, oy, px, py, qx, qy) => (px - ox) * (qy - oy) - (py - oy) * (qx - ox);
            if (d(p.ax, p.ay, p.bx, p.by, q.ax, q.ay) * d(p.ax, p.ay, p.bx, p.by, q.bx, q.by) < 0 && d(q.ax, q.ay, q.bx, q.by, p.ax, p.ay) * d(q.ax, q.ay, q.bx, q.by, p.bx, p.by) < 0) { v += 900; if (out) out.crossed++; }
        }
        if (v >= lim) return v;
        // the words: at the middle of what shows of the line, or a little to one side
        const words = [];
        const free = (x, y, w, h) => !N.some(([nx, ny]) => Math.abs(nx - x) < (nw + w) / 2 + 2 && Math.abs(ny - y) < (nh + h) / 2 + 2) && !words.some(o => Math.abs(o.x - x) < (o.w + w) / 2 + 3 && Math.abs(o.y - y) < (o.h + h) / 2 + 3);
        for (const l of [...L].sort((p, q) => Math.hypot(p.bx - p.ax, p.by - p.ay) - Math.hypot(q.bx - q.ax, q.by - q.ay))) {
            const [w, h] = l.e.size;
            const t = [.5, .42, .58, .35, .65, .28, .72].find(k => free(l.ax + (l.bx - l.ax) * k, l.ay + (l.by - l.ay) * k, w, h));
            if (t === undefined) { v += 1e6; if (v >= lim) return v; continue; }
            const x = l.ax + (l.bx - l.ax) * t, y = l.ay + (l.by - l.ay) * t;
            words.push({ x, y, w, h });
            if (out) out.lines.push({ i: l.e.i, x1: l.ax, y1: l.ay, x2: l.bx, y2: l.by, lx: x, ly: y, lw: w, lh: h });
        }
        return v;
    }
    /** Whether a line meets the box around x, y. */
    function tieHits(l, x, y, hw, hh) {
        let t0 = 0, t1 = 1; const dx = l.bx - l.ax, dy = l.by - l.ay;
        for (const [p, q] of [[-dx, l.ax - (x - hw)], [dx, x + hw - l.ax], [-dy, l.ay - (y - hh)], [dy, y + hh - l.ay]]) {
            if (!p) { if (q < 0) return false; continue; }
            const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r);
            if (t0 > t1) return false;
        }
        return true;
    }

    // ── the card ──

    // the words of the minds, as the card names them (219 has the same)
    const TIE_WORDS = [['warm', 'On good terms'], ['slow-burn', 'Growing close'], ['physical', 'More than friends'], ['lovers', 'Lovers'], ['committed', 'A couple'], ['affair', 'Secret affair'], ['poly', 'Love with others'],
        ['unrequited', 'One-sided love'], ['strained', 'Strained'], ['hostile', 'Enemies'], ['severed', 'No longer speak'], ['stranger', 'Strangers']];
    const TIE_HOT = new Set(['slow-burn', 'physical', 'lovers', 'committed', 'affair', 'poly', 'unrequited']);
    const TIE_THINKS = { Married: 'are married', 'On good terms': 'are on good terms', 'Growing close': 'are growing close', 'More than friends': 'are more than friends', Lovers: 'are lovers', 'A couple': 'are a couple',
        'Secret affair': 'have a secret affair', 'Love with others': 'share a love with others', 'One-sided love': 'have a one-sided love', Strained: 'are on strained terms', Enemies: 'are enemies', 'No longer speak': 'no longer speak' };
    const TIE_SHOW = [['all', 'All'], ['love', 'Love'], ['friends', 'Friends'], ['trouble', 'In trouble']];
    const TIE_LINES = [['', 'a tie'], ['bad', 'in trouble'], ['one', 'only one of them feels it'], ['book', 'only a card says so']];
    const TIE_WIDE = 640;               // from here on the entry stands beside the map
    const tieMaps = new Map();          // the map of the same ties at the same width is worked out once
    const tieSay = (op) => send({ type: 'living_edit', chatId: state.chatId, part: 'ties', ...op });
    const tieBtn = (label, press, cls) => h('button', { type: 'button', class: 'rpgc-btn' + (cls ? ' ' + cls : ''), onclick: press }, label);
    /** Takes a change by hand back. The answer draws the panel again: the focus then goes to the tie it was about. */
    const tieBack = (label, id, a, b) => h('button', { type: 'button', class: 'rpgc-btn', 'data-tie': id, onclick: () => tieSay({ op: 'undo', a, b }) }, label);
    const tieNote = (...text) => h('p', { class: 'rpgc-note' }, ...text);
    const tieQuote = (c) => `${c.who ? `${c.who}: ` : ''}\u201C${c.text}\u201D`;

    /** What is open and chosen in the card; a new one for every chat. */
    function tieState() {
        if (!state.tie || state.tie.chatId !== state.chatId) state.tie = { chatId: state.chatId, known: false, show: 'all', open: null, person: null, edit: null, form: { a: '', b: '', as: '', of: '' } };
        return state.tie;
    }
    /** The player's character in the card's words: by name, or "you" when there is none or it is long. */
    function tieMe() {
        const name = String(state.userName || '').trim(), you = !name || name === 'You' || name.length > 14;
        return { you, name: you ? 'You' : name, knows: you ? 'What you know' : `What ${name} knows`, thinks: you ? 'You think' : `${name} thinks` };
    }

    /** Everything one drawing needs: the ties of the view, the people, what is open. */
    function tieView(T, width) {
        const st = tieState(), known = T.knows && st.known, all = known ? T.seen : T.list, two = width >= TIE_WIDE;
        const ties = st.show === 'all' ? all : all.filter(t => t.group.includes(st.show));
        const who = new Map(T.people.map(p => [p.id, p])), of = (id) => ties.filter(t => t.a === id || t.b === id);
        const person = st.person && of(st.person).length ? who.get(st.person) : null;
        const open = person ? null : ties.find(t => t.id === st.open) || (two && ties[0]) || null;
        return { T, st, known, all, ties, who, of, person, open, two, me: tieMe(), name: (id) => (who.get(id) || {}).name || id };
    }

    /** The map for this width, or null: then the list is drawn. The order of the input is fixed, so a new reply does not move everybody. */
    function tieMap(V, width) {
        const ties = V.ties.map(t => ({ id: t.id, a: t.a, b: t.b, label: t.chips[0].word })).sort((p, q) => (p.id < q.id ? -1 : 1));
        const key = JSON.stringify([width, ties]);
        if (!tieMaps.has(key)) {
            const R = ties.length ? tiesLayout([...new Set(ties.flatMap(t => [t.a, t.b]))].sort(), ties, width) : null;
            if (R) R.nodes.sort((p, q) => p.y - q.y || p.x - q.x);
            tieMaps.set(key, R && { h: R.h, nodes: R.nodes, lines: R.lines.map(l => ({ ...l, id: ties[l.i].id })) });
            if (tieMaps.size > 12) tieMaps.delete(tieMaps.keys().next().value);
        }
        return tieMaps.get(key);
    }

    const tieLabel = (V, t) => `${V.name(t.a)} and ${V.name(t.b)}: ${t.chips.map(c => c.word).join(', ')}`;
    const tieChips = (t) => t.chips.map(c => h('span', { class: 'rpgc-chip' + (c.kind === 'love' ? ' on' : c.kind === 'bad' ? ' hot' : '') }, c.word));
    /** A press on a tie opens it, a second one closes it; where the entry has its own place, one is always open. */
    const tieOpen = (V, t, redraw) => () => {
        Object.assign(V.st, { open: V.open === t && !V.two ? null : t.id, person: null, edit: null });
        redraw({ tie: t.id });
    };
    const tieSvg = (attrs, paths) => { const box = document.createElement('div'); box.innerHTML = `<svg ${attrs} aria-hidden="true">${paths}</svg>`; return box.firstElementChild; };          // numbers and the card's own class names only

    function tieChart(V, R, redraw) {
        const by = new Map(V.ties.map(t => [t.id, t])), me = V.person && V.person.id, near = me && new Set(V.of(me).flatMap(t => [t.a, t.b]));
        const far = (t) => !!me && t.a !== me && t.b !== me, on = (id) => (me ? me === id : !!V.open && (V.open.a === id || V.open.b === id));
        const node = (n) => {
            const p = V.who.get(n.id) || { id: n.id, name: n.id };
            const cls = 'rpgc-fam-node' + (p.dead ? ' dead' : '') + (on(n.id) ? ' on' : '') + (near && !near.has(n.id) ? ' off' : '');
            const press = () => { Object.assign(V.st, { person: me === n.id ? null : n.id, open: null, edit: null }); redraw({ who: n.id }); };
            const el = h('button', { type: 'button', class: cls, 'aria-pressed': me === n.id ? 'true' : 'false', 'data-tie-who': n.id, onclick: press },
                famFace(p), h('span', { class: 'who' }, h('b', null, p.name), p.dead ? h('small', null, 'dead') : p.sub ? h('small', null, p.sub) : null));
            Object.assign(el.style, { left: `${n.x}px`, top: `${n.y}px` });
            return el;
        };
        const word = (l) => {
            const t = by.get(l.id), kind = t.chips[0].kind, open = V.open === t;
            const cls = 'rpgc-tie' + (kind === 'love' ? ' love' : kind === 'bad' ? ' bad' : '') + (open ? ' on' : '') + (far(t) ? ' off' : '');
            const el = h('button', { type: 'button', class: cls, 'aria-pressed': open ? 'true' : 'false', 'aria-label': tieLabel(V, t), 'data-tie': t.id, onclick: tieOpen(V, t, redraw) }, t.chips[0].word);
            Object.assign(el.style, { left: `${l.lx}px`, top: `${l.ly}px`, maxWidth: `${l.lw + 4}px` });
            return el;
        };
        const lines = R.lines.map(l => { const t = by.get(l.id); return `<path class="${t.line}${far(t) ? ' off' : ''}" d="M${l.x1} ${l.y1}L${l.x2} ${l.y2}"/>`; }).join('');
        const el = h('div', { class: 'rpgc-tiemap', role: 'group', 'aria-label': 'Relationships' }, tieSvg('', lines), R.nodes.map(node), R.lines.map(word));
        el.style.height = `${R.h}px`;
        return [el, h('div', { class: 'rpgc-tiekey' }, TIE_LINES.filter(([c]) => !c || V.ties.some(t => t.line === c)).map(([c, text]) => h('span', null, tieSvg('width="26" height="4"', `<path class="${c}" d="M0 2H26"/>`), text)))];
    }

    /** One tie as a row; in the entry of one person (`of`) with the other's name. */
    function tieRow(V, t, redraw, of = null) {
        const on = V.open === t, ids = of ? [t.a === of ? t.b : t.a] : [t.a, t.b];
        return h('button', { type: 'button', class: 'rpgc-fam-node' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', 'aria-label': tieLabel(V, t), 'data-tie': t.id, onclick: tieOpen(V, t, redraw) },
            ids.map(id => famFace(V.who.get(id) || { name: id })), h('span', { class: 'who' }, h('b', null, ids.map(V.name).join(' and '))), h('span', { class: 'rpgc-chips' }, tieChips(t)));
    }

    /** "How they got here": what the cards say of the day before, then every step; one with a reply opens it. */
    function tieSteps(t) {
        const line = (word, when, why, press) => {
            const parts = [h('span', null, word), when ? h('small', null, when) : null, why ? h('small', { class: 'why' }, why) : null];
            return h('li', null, press ? h('button', { type: 'button', title: 'Show the reply', onclick: press }, parts) : h('div', null, parts));
        };
        const steps = [...t.card.map(c => line('From the card', null, tieQuote(c))), ...t.steps.map(s => {
            const why = s.you ? 'Set by you' : s.why;
            return line(s.word, s.when || (s.reply ? `reply ${s.reply}` : null), s.who ? `${s.who}\u2019s side${why ? `: ${why}` : ''}` : why, s.msgId && s.reply ? () => jumpToReply(s.msgId) : null);
        })];
        return steps.length ? [h('h4', null, 'How they got here'), h('ol', { class: 'rpgc-tiesteps' }, steps)] : null;
    }

    /** What the player's character has of a tie, as a row of the whole story. */
    function tieKnownRow(V, t) {
        if (!V.T.knows || !t.known) return null;
        const { state: how, words } = t.known, you = V.me.you, what = words.map(w => TIE_THINKS[w]).filter(Boolean).join(' and '), knows = you ? 'know' : 'knows';
        const text = how === 'knows' ? knows : how === 'part' ? `${knows} only that they ${what}` : how === 'unknown' ? (you ? 'do not know' : 'does not know') : `${you ? 'think' : 'thinks'} ${what ? `they ${what}` : 'there is nothing between them'}`;
        return [h('dt', null, V.me.name), h('dd', null, h('span', null, text))];
    }

    const tieMode = (words) => (TIE_WORDS.find(([, w]) => words.includes(w)) || [''])[0];
    /** What "Change" starts from: the words of today, and what the player's character thinks. */
    function tieEditOf(V, t) {
        const words = t.chips.map(c => c.word), k = V.known ? { state: 'thinks', words } : t.known;
        const was = { as: tieMode(words), of: t.loves || V.name(t.a), know: !k ? '' : k.state === 'unknown' ? '-' : k.words.length ? tieMode(k.words) : 'nothing' };
        return { id: t.id, known: V.known, was, ...was };
    }
    /** "Change": the word from here on, and what the player's character thinks. Each is sent only when it was changed; the second view offers only its own. */
    function tieChange(V, t, redraw) {
        const f = V.st.edit, names = [V.name(t.a), V.name(t.b)], words = TIE_WORDS.filter(([m]) => !(t.guarded && TIE_HOT.has(m)));
        const close = () => { V.st.edit = null; redraw({ tie: t.id }); };
        const pick = (key, label, options) => {
            const el = h('select', { 'aria-label': label }, options.map(([v, text]) => h('option', { value: v }, text)));
            el.value = f[key];
            el.addEventListener('change', () => { const was = f[key]; f[key] = el.value; if (key === 'as' && (was === 'unrequited') !== (f.as === 'unrequited')) redraw({ field: label }); });
            return el;
        };
        const save = () => {
            const one = f.as === 'unrequited';
            if (f.as && (f.as !== f.was.as || (one && f.of !== f.was.of))) tieSay({ op: 'set', a: names[0], b: names[1], as: f.as, ...(one ? { of: f.of } : {}) });
            if (f.know && f.know !== f.was.know) tieSay({ op: 'know', a: names[0], b: names[1], as: f.know === '-' ? null : f.know });
            close();
        };
        const row = (label, ...fields) => h('div', { class: 'rpgc-row' }, h('span', { class: 'rpgc-note' }, label), ...fields), empty = (v) => (v ? [] : [['', 'Choose']]);
        return [
            V.known ? null : row('From here on they are', pick('as', 'How they stand', [...empty(f.was.as), ...words])),
            !V.known && f.as === 'unrequited' ? row('In love is', pick('of', 'Who is in love', names.map(n => [n, n]))) : null,
            V.T.knows ? row(V.me.thinks, pick('know', V.me.thinks, [...empty(f.was.know), ['-', V.me.you ? 'You do not know' : 'Does not know'], ['nothing', 'Nothing between them'], ...words.filter(([m]) => m !== 'stranger')])) : null,
            h('div', { class: 'acts' }, tieBtn('Save', save, 'primary'), tieBtn('Cancel', close)),
            V.known ? null : tieNote('The story is told, and goes on from there.'),
            !V.known && t.chips.some(c => c.word === 'Married') ? tieNote('A marriage is changed on the Family card.') : null];
    }

    /** How the two stand, as the whole story has it. */
    function tieStory(V, t) {
        const onlyCard = t.line === 'book', rows = t.sides.map(s => {
            const small = [s.now ? `feels ${s.now}` : null, s.wants ? `wants: ${s.wants}` : null, s.owes.length ? `not made good: ${s.owes.join('; ')}` : null].filter(Boolean).join(' \u00B7 ');
            return [h('dt', null, s.who), h('dd', null, h('span', null, s.feels.join(', '), s.feels.length && small ? h('br') : null, small ? h('small', { class: 'rpgc-note' }, small) : null))];
        });
        if (t.kin) rows.push([h('dt', null, 'Family'), h('dd', null, h('span', null, t.kin))]);
        rows.push(tieKnownRow(V, t));
        return [
            t.why ? h('p', null, t.why) : null,
            onlyCard ? [t.card.map(c => h('p', null, tieQuote(c), c.title ? h('small', { class: 'rpgc-note' }, ` \u00B7 ${c.title}`) : null)), tieNote('The story has not shown the two together yet.')] : null,
            rows.some(Boolean) ? h('dl', { class: 'rows' }, rows) : null,
            t.half ? tieNote(`Only ${t.half}\u2019s side is known so far.`) : null,
            onlyCard ? null : tieSteps(t)];
    }
    /** What the player's character has of it: a clue and when, and nothing else. */
    function tieLearned(t) {
        const when = t.when || (t.reply ? `reply ${t.reply}` : null);
        return [t.clue ? h('p', null, t.clue) : null, t.byYou ? tieNote('Set by you.') : t.undone ? tieNote('Learned before the return.') : when ? tieNote(`Learned: ${when}.`) : null];
    }

    /** The entry of an open tie. */
    function tieEntry(V, t, redraw) {
        const names = [V.name(t.a), V.name(t.b)], edit = V.st.edit, close = h('button', { type: 'button', class: 'rpgc-btn icon', 'aria-label': 'Close', onclick: () => { Object.assign(V.st, { open: null, edit: null }); redraw({ tie: t.id }); } });
        close.innerHTML = hudIcon('lost', 16);
        return h('div', { class: 'rpgc-srcpop', role: 'group', 'aria-label': names.join(' and ') },
            h('header', null, h('span', { class: 'ttl' }, h('span', { class: 'lbl' }, V.known ? V.me.knows : 'How they stand'), h('b', null, names.join(' and '))), V.two ? null : close),
            edit && edit.id === t.id && edit.known === V.known ? tieChange(V, t, redraw) : [
                h('div', { class: 'rpgc-chips' }, tieChips(t)),
                V.known ? tieLearned(t) : tieStory(V, t),
                h('div', { class: 'acts' }, V.known && t.msgId && t.reply ? tieBtn('Show the reply', () => jumpToReply(t.msgId)) : null,
                    tieBtn('Change', () => { V.st.open = t.id; V.st.edit = tieEditOf(V, t); redraw({ form: true }); }),
                    !V.known && t.byYou ? tieBack('Take my change back', t.id, names[0], names[1]) : null)]);
    }

    /** The entry of a chosen person: their ties. */
    function tiePerson(V, redraw) {
        const p = V.person, small = [p.sub, p.dead ? 'dead' : null].filter(Boolean).join(', ');
        return h('div', { class: 'rpgc-srcpop', role: 'group', 'aria-label': p.name },
            h('header', null, h('span', { class: 'ttl' }, small ? h('span', { class: 'lbl' }, small) : null, h('b', null, p.name))),
            h('div', { class: 'rpgc-tielist' }, V.of(p.id).map(t => tieRow(V, t, redraw, p.id))),
            h('div', { class: 'acts' }, p.card ? tieBtn('Open their card', () => famOpenPerson(p)) : null, tieBtn('Show everybody', () => { V.st.person = null; redraw({ who: p.id }); })));
    }

    /** "Add a tie": two people the chat knows and a word. */
    function tieForm(T, redraw) {
        const f = tieState().form, names = T.who;
        if (names.length < 2) return tieNote('The chat does not know two other people yet.');
        for (const k of ['a', 'b']) if (f[k] && !names.includes(f[k])) f[k] = '';
        const pick = (key, label, options) => {
            const el = h('select', { 'aria-label': label }, options.map(([v, text]) => h('option', { value: v }, text)));
            el.value = f[key];
            el.addEventListener('change', () => { f[key] = el.value; redraw({ add: label }); });
            return el;
        };
        const but = (other) => [['', 'Choose somebody'], ...names.filter(n => n !== other).map(n => [n, n])];
        const go = () => {
            const missing = !f.a ? 'Who' : !f.b ? 'And who' : !f.as ? 'How they stand' : null;
            if (missing) { redraw({ add: missing }); return; }
            tieSay({ op: 'set', a: f.a, b: f.b, as: f.as, ...(f.as === 'unrequited' ? { of: f.of === f.b ? f.b : f.a } : {}) });
            Object.assign(f, { a: '', b: '', as: '', of: '' });
            redraw({ add: 'Who' });
        };
        const loves = f.as === 'unrequited' && f.a && f.b;
        if (loves && f.of !== f.b) f.of = f.a;
        return h('div', { class: 'rpgc-rivalform' },
            h('div', { class: 'rpgc-row' }, pick('a', 'Who', but(f.b)), h('span', { class: 'rpgc-note' }, 'and'), pick('b', 'And who', but(f.a)), pick('as', 'How they stand', [['', 'Choose'], ...TIE_WORDS.filter(([m]) => m !== 'stranger')]),
                loves ? [h('span', { class: 'rpgc-note' }, 'In love is'), pick('of', 'Who is in love', [f.a, f.b].map(n => [n, n]))] : null, tieBtn('Add', go, 'primary')),
            tieNote('It counts from here on: the story is told, and goes on from there. A marriage is added on the Family card.'));
    }

    /** What changed lately, in the view that is open. */
    function tieNews(V) {
        const ago = (n) => (n === 0 ? 'this reply' : `${n} repl${n === 1 ? 'y' : 'ies'} ago`);
        const news = V.known ? V.all.map(t => [tieLabel(V, t), t.undone ? 'before the return' : t.byYou ? 'set by you' : t.when]).filter(([, when]) => when).slice(0, 4) : V.T.lately.map(l => [l.text, ago(l.ago)]);
        if (!news.length) return null;
        return [h('h4', null, !V.known ? 'What changed lately' : V.me.you ? 'What you learned lately' : `What ${V.me.name} learned lately`),
            h('ul', { class: 'rpgc-plain' }, news.map(([text, when]) => h('li', null, text, h('small', null, ` \u00B7 ${when}`))))];
    }

    /** Everything in the card, for a body this wide. */
    function tieContent(T, width, redraw) {
        const V = tieView(T, width), st = V.st;
        const seg = (label, list, now, set) => h('div', { class: 'rpgc-row rpgc-filters', role: 'group', 'aria-label': label }, list.map(([v, text]) =>
            h('button', { type: 'button', class: 'rpgc-btn' + (v === now ? ' primary' : ''), 'aria-pressed': v === now ? 'true' : 'false', 'data-tie-seg': text, onclick: () => { set(v); Object.assign(st, { open: null, person: null, edit: null }); redraw({ seg: text }); } }, text)));
        const R = tieMap(V, (V.two ? Math.floor((width - 12) * 1.65 / 2.65) : width) - 2);
        const entry = V.open ? tieEntry(V, V.open, redraw) : V.person ? tiePerson(V, redraw) : null, inList = !R && !V.two && !!V.open;
        const chart = R ? tieChart(V, R, redraw) : h('div', { class: 'rpgc-tielist' }, V.ties.map(t => [tieRow(V, t, redraw), inList && V.open === t ? entry : null]));
        const nobody = V.known ? `${V.me.you ? 'You have' : `${V.me.name} has`} learned nothing about the others yet.` : 'Nobody has a tie to anybody else yet. It is read when two people deal with each other in a scene.';
        return h('div', { class: 'rpgc-ties' },
            T.knows || V.all.length ? h('div', { class: 'bar' }, V.all.length ? seg('Show', TIE_SHOW, st.show, v => { st.show = v; }) : null,
                T.knows ? seg('View', [[false, 'The whole story'], [true, V.me.knows]], V.known, v => { st.known = v; }) : null) : null,
            !V.ties.length ? tieNote(V.all.length ? 'No ties of this kind.' : nobody)
                : V.two ? h('div', { class: 'two' }, h('div', { class: 'side' }, chart, tieNews(V)), h('div', { class: 'side' }, entry))
                    : [h('div', { class: 'side' }, chart), inList ? null : entry, tieNews(V)],
            V.known ? null : simSubdet('ties-add', 'Add a tie', tieForm(T, redraw)),
            V.known || !T.out.length ? null : simSubdet('ties-out', `Taken out by you (${T.out.length})`, h('ul', { class: 'rpgc-list' }, T.out.map(o =>
                h('li', null, h('span', { class: 'grow' }, `${o.a} and ${o.b}`), tieBack('Put back', o.id, o.a, o.b))))),
            tieNote(V.known ? `Only what reached ${V.me.you ? 'you' : V.me.name}. It can be out of date, or wrong.` : 'Read from the story when two people deal with each other in a scene. Family and anyone under 18 are never shown as a couple.'));
    }

    /** What in the card has the focus, in the words of `redraw`; null when it is elsewhere. */
    function tieFocused() {
        const el = root.ownerDocument.activeElement;
        if (!el || !root.contains(el) || !el.closest('details[data-open-key="ties"]')) return null;
        const { tie, tieWho: who, tieSeg: seg } = el.dataset, label = el.tagName === 'SELECT' ? el.getAttribute('aria-label') : null;
        return tie ? { tie } : who ? { who } : seg ? { seg } : label ? (el.closest('.rpgc-srcpop') ? { field: label } : { add: label }) : null;
    }

    function renderTies() {
        const T = state.hms && state.hms.ties;
        if (!T) return null;
        const count = h('span', null), sec = section('ties', 'Relationships', state.open, count), body = sec.lastElementChild;
        const find = (to) => {
            const entry = body.querySelector('.rpgc-srcpop'), one = (key, v) => [...body.querySelectorAll('button')].find(x => x.dataset[key] === v);
            const field = (box, label) => box && [...box.querySelectorAll('select')].find(x => x.getAttribute('aria-label') === label);
            return to.tie ? one('tie', to.tie) : to.who ? one('tieWho', to.who) : to.seg ? one('tieSeg', to.seg) : to.form ? entry && entry.querySelector('select') : to.field ? field(entry, to.field)
                : field(body.querySelector('details[data-open-key="ties-add"]'), to.add);
        };
        const focus = (to) => { const el = find(to); if (el) el.focus({ preventScroll: true }); };
        // drawn again by a press inside the card; the focus stays on what was pressed, or goes into the form that opened
        const draw = (width, to = null) => {
            const all = T.knows && tieState().known ? T.seen : T.list, bad = all.filter(t => t.group.includes('trouble')).length;
            count.textContent = all.length ? `${all.length} tie${all.length === 1 ? '' : 's'}${bad ? `, ${bad} in trouble` : ''}` : '';
            body.replaceChildren(tieContent(T, width, (next) => draw(body.drawnWidth, next)));
            if (!to) return;
            focus(to);
            // under a tall map the entry may be out of sight
            const entry = body.querySelector('.rpgc-srcpop');
            if (entry && width < TIE_WIDE && (to.tie || to.who) && entry.scrollIntoView) entry.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        };
        const held = tieFocused();
        if (held) queueMicrotask(() => focus(held));          // the whole panel is drawn again: once it is in the page
        drawByWidth(body, draw);
        return sec;
    }
