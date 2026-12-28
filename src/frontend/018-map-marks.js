
    // ── what lies over a picture: roads, symbols, names and the pin, as SVG that the panel puts on top ──
    // It is worked out from the places alone, so it shows at once while the picture under it is still being made. Everything one can pick is a
    // button with the place's id, and stands in `spots` as [id, x, y, how far around it a touch counts].
    const BIG_PLACES = new Set(['city', 'port', 'castle', 'mine', 'arena']);
    const touches = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    /** The attributes of a mark one can pick. o: here, sel, first (the one the Tab key stops at). */
    const picks = (id, name, o) => `data-place="${id}" role="button" tabindex="${id === o.first ? 0 : -1}" aria-label="${esc(name)}${id === o.here ? ', you are here' : ''}"${id === o.sel ? ' aria-pressed="true"' : ''}`;
    const lines = (list, x, y, fs, anchor = 'middle') => list.map((t, i) => `<text x="${r1(x)}" y="${r1(y + i * fs * 1.16)}" text-anchor="${anchor}" style="font-size:${fs}px">${esc(t)}</text>`).join('');
    const pathOf = (pts) => `M${pts.map(p => `${r1(p[0])} ${r1(p[1])}`).join('L')}`;

    /**
     * The marks of a land. o: { land (landLayout, landGrow or handLayout; roads once they are known), cam, w, h, look, here, sel, first, focus (the numbers of
     * the regions looked at), far (the whole of a big land), deep (close enough for the small places in a wild land), way (a Set of "a-b": the roads you came
     * by), keep (boxes [x1, y1, x2, y2] that buttons cover), north (false: nobody knows where it is, as on a picture of the player's own), discs (on a picture of the player's own every sign stands on a dark disc, so that it is read on any ground: a Set of the places that hold the picture; theirs have a gold ring), must (a Set of places that are always shown with sign and name) }. A hand-laid land has more on it: wild lands, continents, sea lanes, walls, and places the book lacks.
     */
    function landMarks(o) {
        const { land: L, cam, w, h, look } = o, k = w / cam.w, small = w < 520, X = (p) => [(p.x - cam.x) * k + w / 2, (p.y - cam.y) * k + h / 2];
        const taken = [...o.keep], soft = [], spots = [], seen = (p, m = 6) => p[0] > m && p[1] > m && p[0] < w - m && p[1] < h - m;
        const room = (b) => b[0] > 3 && b[1] > 3 && b[2] < w - 3 && b[3] < h - 3 && !taken.some(t => touches(t, b)), clear = (b) => !soft.some(t => touches(t, b));
        const away = (p) => o.focus != null && !o.focus.includes(p.region), hand = !!L.hand, own = (p) => p.id !== null && (p.id === o.here || p.id === o.sel || (!!o.must && o.must.has(p.id)));
        let roads = '', marks = '', text = '';
        for (const l of L.lanes || []) {
            const q = l.map(X);
            if (q.some(p => seen(p, -10))) roads += `<path class="rpgc-dmap-lane" d="${pathOf(q)}"/>`;
        }
        for (const l of L.walls || []) {
            const q = l.map(X), t = clamp(k, 0.7, 1.6);
            if (!q.some(p => seen(p, -10))) continue;
            for (const [part, wide] of [['bed', 7], ['', 4.2], ['gap', 4.2]]) roads += `<path class="rpgc-dmap-wall${part}" d="${pathOf(q)}" stroke-width="${r1(wide * t)}"${part === 'gap' ? ` stroke-dasharray="${r1(2 * t)} ${r1(5 * t)}"` : ''}/>`;
        }
        if (L.roads && !o.far) {
            for (const r of L.roads) {
                if (r.deep && !o.deep) continue;
                const q = r.pts.map(X);
                if (!q.some(p => seen(p, -20))) continue;
                const d = pathOf(q), came = o.way && (o.way.has(`${r.a}-${r.b}`) || o.way.has(`${r.b}-${r.a}`));
                roads += `<path class="rpgc-dmap-roadbed" d="${d}"/><path class="rpgc-dmap-road${came ? ' came' : ''}" d="${d}"/>`;
            }
        }
        /** Writes a name beside its symbol at the first spot that is free; the most important ones (sure) also where it is not. */
        const label = (name, p, r, id, sure, quiet, fs = small ? 11.5 : 12.5) => {
            const ln = split(name, small ? 11 : 15), lw = Math.max(...ln.map(t => t.length)) * fs * 0.56, lh = ln.length * fs * 1.16, [x, y] = p;
            const row = (b, ...parts) => parts.map(k => [x + lw * k, b, 'middle']), low = y + r * 0.8 + 3, side = y - lh / 2 - r * 0.2, high = y - r * 1.25 - lh - 2;
            const at = [...row(low, 0, 0.14, -0.14), [x + r + 4, side, 'start'], [x - r - 4, side, 'end'], ...row(high, 0, 0.14, -0.14), [x + r, y + r * 0.5, 'start'], [x - r, y + r * 0.5, 'end'],
                [x + r * 0.8, y - r - lh * 0.6, 'start'], [x - r * 0.8, y - r - lh * 0.6, 'end'], ...row(low, 0.28, -0.28, 0.4, -0.4), ...row(high, 0.3, -0.3)];
            const boxOf = ([a, b, anchor]) => { const l = anchor === 'middle' ? a - lw / 2 : anchor === 'end' ? a - lw : a; return [l - 2, b - 1, l + lw + 2, b + lh + 1]; };
            const free = at.filter(q => room(boxOf(q))), best = free.find(q => clear(boxOf(q))) || free[0] || (sure ? at[0] : null);        // rather not over the dot of another place
            if (!best) return false;
            taken.push(boxOf(best));
            text += `<g class="rpgc-dmap-name${quiet ? ' quiet' : ''}${id !== null && id === o.sel ? ' sel' : ''}"${id === null ? '' : ` data-of="${id}"`}>${lines(ln, best[0], best[1] + fs * 0.86, fs, best[2])}</g>`;
            return true;
        };
        const important = (p) => (p.id === o.here && p.id !== null ? 0 : own(p) ? 1 : p.kind2 === 'capital' ? 2 : BIG_PLACES.has(p.kind2) ? 3 : 4) + (away(p) ? 5 : 0) + (hand && p.guess ? 1.2 : 0);
        const tiny = (p) => !!L.group && L.group.regions.includes(p.region);        // in a country too small for its name
        const shown = (p) => own(p) || !((p.deep && !o.deep) || (o.far && tiny(p) && p.kind2 !== 'capital') || (o.far && hand && (p.vague || (small && p.kind2 !== 'capital' && !BIG_PLACES.has(p.kind2)))));
        const list = L.places.filter(shown).map(p => ({ p, at: X(p.pos) })).filter(q => seen(q.at)).sort((a, b) => important(a.p) - important(b.p));
        const size = small ? 27 : 34, many = o.far && list.length > 140 && !hand, dots = [], full = [];
        // on a hand-laid land with its many places the smaller ones have the smaller signs, and in a country too small for its name every one, so that the name has room beside them
        const close = (p) => hand && !own(p) && tiny(p) && L.regions[p.region].R * k < 130;
        const sizeOf = (p) => size * (close(p) ? (p.kind2 === 'capital' ? 0.66 : 0.54) : p.kind2 === 'capital' ? 1.2 : hand && !own(p) && !BIG_PLACES.has(p.kind2) ? 0.78 : 1);
        for (const q of list) {
            const s = sizeOf(q.p), box = [q.at[0] - s / 2, q.at[1] - s * 0.6, q.at[0] + s / 2, q.at[1] + s * 0.36];
            if (!own(q.p) && (q.p.quiet || (o.far && (q.p.kind2 !== 'capital' || tiny(q.p))) || (away(q.p) && !BIG_PLACES.has(q.p.kind2)) || taken.some(t => touches(t, box)))) { if (!many || q.p.kind2 === 'capital') { dots.push(q); soft.push([q.at[0] - 4, q.at[1] - 4, q.at[0] + 4, q.at[1] + 4]); } continue; }
            taken.push(box);
            full.push({ ...q, s });
        }
        const you = o.here === null ? null : full.find(q => q.p.id === o.here), heart = you || o.here === null ? null : [...(L.areas || []), ...L.regions, ...(L.lands || [])].find(r => r.id === o.here);
        if (you) taken.push([you.at[0] + you.s * 0.2, you.at[1] - 44, you.at[0] + you.s * 0.2 + 28, you.at[1] + 6]);
        const named = (p) => p.label || p.name;
        const reach = o.discs ? 0.72 : 0.5;        // of its size: so far from a sign its name begins
        for (const q of full.slice(0, 5)) if (own(q.p)) { q.named = true; label(named(q.p), q.at, q.s * reach, q.p.id, true); }
        /** Writes the name of a piece of land over it, or as near to its middle as there is room; false when there is none. steps: how far it may step aside. */
        const across = (r, cls, fs, wide, ln, steps, inside = null, home = false) => {
            const lw = Math.max(...ln.map(t => t.length)) * fs * wide, lh = ln.length * fs * 1.16, p = X(r.pos);
            const boxOf = ([dx, dy]) => [p[0] + dx - lw / 2, p[1] + dy - fs, p[0] + dx + lw / 2, p[1] + dy - fs + lh + 4];
            const cost = (q) => Math.hypot(...q) + 30 * soft.filter(t => touches(t, boxOf(q))).length;        // rather not over the dots of places
            const free = steps.filter(q => room(boxOf(q))).map(q => [cost(q), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
            // the name of a country stays on its own land; one too small for its name has it beside its middle (a continent also in the sea); home: only on its own
            const land = (q) => [-0.35, 0, 0.35].filter(s => inside((p[0] + q[0] + lw * s - w / 2) / k + cam.x, (p[1] + q[1] - fs + lh / 2 - h / 2) / k + cam.y)).length;
            const best = inside ? free.find(q => land(q) > 1) || free.find(land) || (home ? null : free.find(q => Math.hypot(...q) < (r.regions ? 64 : 42))) : free[0];
            if (best) {
                const x = p[0] + best[0], y = p[1] + best[1];
                taken.push(boxOf(best));
                text += `<g class="${cls}${r.id !== null && r.id === o.sel ? ' sel' : ''}"${r.id === null ? '' : ` ${picks(r.id, r.name, o)}`}>${lines(ln, x, y, fs)}</g>`;
                if (r.id !== null) spots.push([r.id, x, y + (lh - fs) / 2, Math.max(lw / 2, 22)]);
                return true;
            }
            return false;
        };
        // the names of the regions, the biggest first; one that finds no room is left out. On a hand-laid world the continents come first
        const all = o.focus == null ? L.regions : L.regions.filter((r, i) => o.focus.includes(i)), many2 = all.filter(r => r.name).length > 1, lands = o.far && L.lands ? L.lands : [];
        const steps = [[0, 0], [0, 26], [0, -26], [40, 0], [-40, 0], [0, 48], [0, -48]], near = [[0, 0], [0, 12], [0, -12], [14, 0], [-14, 0]];
        const about = Array.from({ length: 221 }, (_, i) => [(i % 17 - 8) * 12, ((i / 17 | 0) - 6) * 16]), wide = hand ? about : steps, fine = Array.from({ length: 459 }, (_, i) => [(i % 17 - 8) * 12, ((i / 17 | 0) - 13) * 8]), left = [];
        const home = hand ? handHome(L.hand) : null, group = o.far && L.group ? [L.group] : [];
        const within = (r) => { const list = r.regions || [L.regions.indexOf(r)]; return home && !r.spill ? (x, y) => (r.sea ? home(x, y) < 0 : list.includes(home(x, y))) : null; };
        for (const r of [...lands, ...group, ...[...all].sort((a, b) => (b.id === o.sel) - (a.id === o.sel) || b.R - a.R)]) {
            if (!r.name || (o.far && r.tiny) || (!lands.includes(r) && (lands.some(l => l.id === r.id && r.id !== null) || (lands.length && (small || r.over)) || (!o.far && !many2 && (L.places.length || hand))))) continue;
            // a small country has a smaller name
            const name = named(r), sub = lands.length && !lands.includes(r), px = r.R * k, fs = (small ? 11.5 : lands.includes(r) ? 17 : 15) * (sub || (hand && px < 58) ? 0.78 : hand && px < 95 ? (r.tiny ? 0.8 : 0.88) : 1);
            const small1 = hand && tiny({ region: L.regions.indexOf(r) }), write = (places, home) => across(r, `rpgc-dmap-area${r.sea ? ' sea' : r.free ? ' free' : ''}`, fs, 0.86, name.length > 12 ? split(name.replace(/^The /, ''), 12) : [name], places, within(r), home);
            // of the small countries side by side each first looks on its own land, so that none takes the room of another
            if (small1 && !sub) { if (!write(fine, true)) left.push(write); continue; }
            // on a land laid out from a book, towns can stand all over its middle: then anywhere on its own land
            if (!write(sub ? near : wide) && !hand) write(about.filter(q => Math.hypot(...q) < px * 0.7));
        }
        for (const write of left) write(fine);
        const wilds = (most, least = 1) => {
            for (const a of L.areas || []) if (a.size >= least && a.size <= most && (!away(a) || a.size === 1)) across(a, 'rpgc-dmap-wild', a.size === 1 ? (small ? 11.5 : 13.5) : small ? 10.5 : 12, 0.66, split(a.name, 13), [...steps, [26, 14], [-26, 14], [26, -14], [-26, -14]]);
        };
        let wild = !hand || (o.far && lands.length > 0);        // the names of the great wild lands come after those of the towns
        for (const q of full) {
            if (!wild && important(q.p) >= 4) { wild = true; wilds(1); }
            if (!q.named && !label(named(q.p), q.at, q.s * reach, q.p.id, false, away(q.p)) && q.p.kind2 !== 'capital' && !away(q.p) && (hand || full.length > 24)) q.dot = true;
        }
        if (!wild) wilds(1);
        for (const { p, at } of dots) {
            const big = BIG_PLACES.has(p.kind2);
            if ((big && !away(p) && !(small && lands.length)) || (p.quiet && !o.far)) label(named(p), at, 5, p.id, false, !hand || !!p.quiet, small ? 10.5 : 11.5);
            marks += `<circle class="rpgc-dmap-dot${p.quiet ? ' quiet' : ''}" cx="${r1(at[0])}" cy="${r1(at[1])}" r="${big ? 3.4 : 2.6}"${p.id === null ? '' : ` ${picks(p.id, p.name, o)}`}/>`;
            if (p.id !== null) spots.push([p.id, ...at, 14]);
        }
        if (hand && !o.far) wilds(3, 2);
        for (const { p, at, s, dot } of full.sort((a, b) => a.at[1] - b.at[1])) {
            const up = o.discs ? 0 : s * 0.1;
            if (p.id === o.sel && p.id !== null) marks += `<ellipse class="rpgc-dmap-ring" data-of="${p.id}" cx="${r1(at[0])}" cy="${r1(at[1] - up)}" rx="${r1(s * 0.76)}" ry="${r1(s * 0.72)}"/>`;
            marks += dot
                ? `<circle class="rpgc-dmap-dot" cx="${r1(at[0])}" cy="${r1(at[1])}" r="3.4" ${picks(p.id, p.name, o)}/>`
                : `<g class="rpgc-dmap-sym${away(p) && !own(p) ? ' away' : ''}" ${picks(p.id, p.name, o)}>${o.discs ? `<circle class="rpgc-dmap-disc${o.discs.has(p.id) ? ' set' : ''}" cx="${r1(at[0])}" cy="${r1(at[1])}" r="${r1(s * 0.56)}"/>${symbol(p.kind2, at[0], at[1] + s * 0.09, s * 0.74, 'glass')}` : symbol(p.kind2, ...at, s, look)}</g>`;
            spots.push([p.id, at[0], at[1] - up, Math.max(s / 2, 20)]);
        }
        const foot = you ? [you.at[0] + you.s * 0.45, you.at[1] + 3] : heart ? X(heart.pos) : null;
        return { svg: roads + marks + text + (foot && seen(foot, 0) ? pin(...foot, small ? 0.86 : 1) : '') + (o.north === false ? '' : rose(w - (small ? 32 : 38), small ? 34 : 42, small ? 0.75 : 1, look === 'paper')), spots };
    }

    /**
     * The marks of a town or of one floor of a house. o: { names (as townLayout and houseLayout give them), rooms (houseLayout's, for a house), cam, w, h, look,
     * here, sel, first, keep, north (whether the compass stands on it; else only outside), line (how many
     * letters a line of a name may have), pin (where you are, when that is not the mark of here) }. A name without a place id is only read. A room of the class 'floor' is one
     * of many floors drawn as a slanted square, one of the class 'tile' a picture on a board; its name has a ninth part { sub, left }: the line under it, and whether both
     * begin at its spot (else that is their middle).
     */
    function groundMarks(o) {
        const taken = [...o.keep], spots = [], small = o.w < 520, K = o.w / o.cam.w, P = (x, y, z) => onPicture(o, x, y, z);
        const inRoom = new Map();       // the width of the room a name stands in
        let under = '', text = '', foot = o.pin ? P(...o.pin) : null;
        for (const r of o.rooms || []) {
            if (r[6] === undefined) continue;
            const a = P(r[1], r[2]), b = P(r[3], r[4]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, plate = r[5] === 'floor';
            if (plate) under += `<path class="rpgc-dmap-floor${r[6] === o.sel ? ' sel' : ''}" d="${pathOf([[a[0], my], [mx, a[1]], [b[0], my], [mx, b[1]]])}Z" ${picks(r[6], r[0], o)}/>`;
            else {
                inRoom.set(r[6], b[0] - a[0]);
                under += `<rect class="rpgc-dmap-room${r[6] === o.sel ? ' sel' : ''}" x="${r1(a[0])}" y="${r1(a[1])}" width="${r1(b[0] - a[0])}" height="${r1(b[1] - a[1])}" rx="2" ${picks(r[6], r[0], o)}/>`;
            }
            if (r[6] === o.here && !foot) foot = plate ? [mx + (b[0] - a[0]) * 0.15, my] : r[5] === 'tile' ? [mx, my + (b[1] - a[1]) * 0.26] : [mx, my - 8];
            spots.push([r[6], mx, my, (plate ? b[0] - a[0] : Math.min(b[0] - a[0], b[1] - a[1])) / 2 + 4]);
        }
        const own = (n) => (n[7] === o.here ? 0 : n[7] === o.sel ? 1 : n[5] === 'area' ? 2 : 3);
        for (const [name, x, y, z, dy, kind, , id, more] of [...o.names].sort((a, b) => own(a) - own(b))) {
            if (more) {
                const p = P(x, y, z), fs = small ? 12.5 : 14, low = small ? 11 : 11.8, lw = Math.max(name.length * fs, more.sub.length * low) * 0.55, half = more.left ? 0 : lw / 2, cx = clamp(p[0], half + 5, o.w - lw + half - 5), from = more.left ? 'start' : 'middle';
                taken.push([cx - half, p[1] - fs, cx - half + lw, p[1] + low * 1.3]);
                text += `<g class="rpgc-dmap-name${id === undefined ? ' quiet' : id === o.sel ? ' sel' : ''}">${lines([name], cx, p[1], fs, from)}</g>${more.sub ? `<g class="rpgc-dmap-name quiet">${lines([more.sub], cx, p[1] + low * 1.24, low, from)}</g>` : ''}`;
                continue;
            }
            const area = kind === 'area', wild = kind === 'wild', wide = area ? 0.82 : wild ? 0.66 : 0.57, size = area ? (small ? 9.5 : 11.5) : small ? 11 : 12.5, room = inRoom.get(id) || 1e3;
            const ln = area ? (small ? split(name, 10) : [name]) : split(name, Math.min(o.line || 14, Math.floor(room / size / wide))), fs = clamp(Math.floor(room / Math.max(...ln.map(t => t.length)) / wide * 2) / 2, Math.min(10, size), size);        // a long name in a narrow room is written smaller
            const p = P(x, y, z), lw = Math.max(...ln.map(t => t.length)) * fs * wide, lh = ln.length * fs * 1.16;
            let done = false;
            for (const [a, b] of [[0, 0], [0, 15], [0, -15], [0, 28], [0, -28], [lw * 0.4, 0], [-lw * 0.4, 0]]) {
                const cx = clamp(p[0] + a, lw / 2 + 5, o.w - lw / 2 - 5), top = p[1] + dy + b - lh / 2, box = [cx - lw / 2 - 1, top - 1, cx + lw / 2 + 1, top + lh + 1];
                if (box[1] < 3 || box[3] > o.h - 3 || taken.some(t => touches(t, box))) continue;
                taken.push(box);
                const cls = `${area ? 'rpgc-dmap-part' : wild ? 'rpgc-dmap-wild' : 'rpgc-dmap-name'}${id === undefined ? ' quiet' : id === o.sel ? ' sel' : ''}`;
                text += `<g class="${cls}"${o.rooms || id === undefined ? '' : ` ${picks(id, name, o)}`}>${lines(ln, cx, top + fs * 0.86, fs)}</g>`;
                if (id === o.here && !foot) foot = [cx, top - 4];
                if (!o.rooms && id !== undefined) spots.push([id, cx, top + lh / 2, Math.max(20, lw / 2)]);
                done = true;
                break;
            }
            if (!done && !o.rooms && id !== undefined) {
                under += `<circle class="rpgc-dmap-dot" cx="${r1(p[0])}" cy="${r1(p[1])}" r="3.4" ${picks(id, name, o)}/>`;
                spots.push([id, ...p, 14]);
                if (id === o.here && !foot) foot = p;
            }
        }
        return { svg: under + text + (foot ? pin(...foot, clamp(K / 8, 0.8, 1)) : '') + (!(o.north ?? !o.rooms) ? '' : rose(o.w - (small ? 32 : 38), small ? 34 : 42, small ? 0.75 : 1, o.look === 'paper')), spots };
    }
