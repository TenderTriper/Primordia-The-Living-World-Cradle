    // ─────────── Floor plans: the room atlas of Ryah | Wireless ───────────
    // Three views of the rooms the story has shown: the room you are in, a plan of a floor with the doors and the ways
    // between the rooms, and the floors as a cutaway in 3D. The backend keeps the rooms; this only draws them.
    // one whole character, so a joined emoji (😮‍💨) or one with its style mark (⛓️) stays whole
    const firstGlyph = (t) => { const v = String(t || ''); try { const it = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(v)[Symbol.iterator]().next(); return it.done ? '' : it.value.segment; } catch { return [...v][0] || ''; } };
    const pEsc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const PLAN_U = 8;                       // drawing units per metre
    const pNice = (id) => String(id || '').replace(/_/g, ' ').replace(/\b\p{L}/gu, c => c.toUpperCase());
    // Names on a plan are wrapped, never cut (C3); a name that does not fit its room gets a number and goes whole in the key under the plan (M6).
    // A wide letter (CJK, kana, Hangul, fullwidth forms, emoji) is about 1 em, so it counts 1.8 Latin letters; letters are whole graphemes.
    const PLAN_WIDE = 1.8;
    const PLAN_WIDE_RE = /[ᄀ-ᅟ⺀-〾ぁ-㏿㐀-䶿一-鿿ꀀ-꓏가-힣豈-﫿︰-﹯＀-｠￠-￦️‍]|[\u{1F000}-\u{1FAFF}\u{20000}-\u{3FFFD}]/u;
    let planSeg = null;
    function planClusters(s) {
        s = String(s || '');
        try {
            if (planSeg === null) planSeg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : false;
            if (planSeg) return [...planSeg.segment(s)].map(x => x.segment);
        } catch { planSeg = false; }
        return [...s];
    }
    function planWidth(s) { let w = 0; for (const c of planClusters(s)) w += PLAN_WIDE_RE.test(c) ? PLAN_WIDE : 1; return w; }
    // The name's lines (broken at spaces, and between wide letters) of at most `cols` Latin letters' width; null when it needs more than
    // `max` lines or one unit is wider than a line.
    function planWrapFit(name, cols, max) {
        const lines = []; let cur = '', cw = 0;
        for (const word of String(name || '').split(/\s+/).filter(Boolean)) {
            const units = []; let run = '';
            for (const c of planClusters(word)) { if (PLAN_WIDE_RE.test(c)) { if (run) units.push(run); run = ''; units.push(c); } else run += c; }
            if (run) units.push(run);
            units.forEach((u, i) => {
                const uw = planWidth(u), gap = i === 0 && cur ? 1 : 0;
                if (cur && cw + gap + uw > cols) { lines.push(cur); cur = ''; cw = 0; } else if (gap) { cur += ' '; cw += 1; }
                cur += u; cw += uw;
            });
        }
        if (cur) lines.push(cur);
        return lines.length && lines.length <= max && lines.every(l => planWidth(l) <= cols + 1e-9) ? lines : null;
    }
    // How the floor plan labels a room: its name on up to three lines at its own font size, or null (a number). A pure function of the room.
    function planFloorLabel(r) {
        const [a, b, c, d] = r.box, w = (c - a) * PLAN_U, hh = (d - b) * PLAN_U;
        const fs = Math.max(6, Math.min(13, (w / Math.max(4, r.name.length)) * 1.7, hh / 2.4)), lh = fs * 1.15, yRel = Math.min(hh / 2 + fs * 0.35, fs * 1.25 + 2);
        const lines = w > 26 && hh > 12 ? planWrapFit(r.name, Math.max(1, Math.floor((w - 4) / (fs * 0.55))), 3) : null;
        return lines && yRel + (lines.length - 1) * lh <= hh - 2 ? { lines, fs, lh, yRel } : null;
    }
    // How the 3D view labels a room: its name on up to three lines inside the room's drawn floor (the label is centred, at 7.5 px, and every
    // line has to stay inside the floor's outline at its own height), or null (a number). A pure function of the room.
    const PLAN_ISO_U = 5.2, PLAN_ISO_C = Math.cos(Math.PI / 6);
    function planIsoLabel(r) {
        const [a, b, c, d] = r.box, u = PLAN_ISO_U, C = PLAN_ISO_C;
        const poly = [[a, b], [c, b], [c, d], [a, d]].map(([x, y]) => [(x - y) * C * u, (x + y) * 0.5 * u]);
        const cx = (poly[0][0] + poly[2][0]) / 2, cy = (poly[0][1] + poly[2][1]) / 2;
        const ends = (y) => {                       // where the outline is at height y
            let lo = Infinity, hi = -Infinity;
            for (let i = 0; i < 4; i++) {
                const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % 4];
                if (y < Math.min(y1, y2) || y > Math.max(y1, y2)) continue;
                if (y1 === y2) { lo = Math.min(lo, x1, x2); hi = Math.max(hi, x1, x2); continue; }
                const x = x1 + ((y - y1) * (x2 - x1)) / (y2 - y1);
                lo = Math.min(lo, x); hi = Math.max(hi, x);
            }
            return [lo, hi];
        };
        for (let n = 1; n <= 3; n++) {
            let room = Infinity;
            for (const y of [cy + 3 - (n - 1) * 4 - 6, cy + 3 + (n - 1) * 4 + 2]) { const [lo, hi] = ends(y); room = Math.min(room, cx - lo, hi - cx); }
            const cols = (2 * room - 3) / (7.5 * 0.55);
            const lines = cols >= 1 ? planWrapFit(r.name, cols, n) : null;
            if (lines) return lines;
        }
        return null;
    }
    // The numbers of one building (a map): every name that needs one in any of its drawings, the floor plan of each floor, the 3D view and the
    // doors of the room you are in, in the plan's own order (floor by floor, room by room), counted 1..n. It depends on the plan alone, so
    // the same plan has the same numbers in every view, in every chat and in whatever order it is looked at; a drawing's key lists only the
    // numbers it uses.
    function planNumbers(P, map) {
        const names = [];
        const need = (n) => { n = String(n); if (!names.includes(n)) names.push(n); };
        const zs = [...new Set(planRoomsOf(P, map).filter(r => r.box).map(r => r.z))].sort((p, q) => p - q);
        for (const z of zs) for (const r of planRoomsOf(P, map, z)) if (r.box && (!planFloorLabel(r) || !planIsoLabel(r))) need(r.name);
        const here = P.here && P.here.map === map ? P.rooms.find(r => r.id === P.here.id && r.map === map) : null;
        for (const d of (here && here.doors) || []) { const n = planNameOf(P, d.to); if (['N', 'S', 'E', 'W'].includes(d.dir) && !planWrapFit(n, 18, 3)) need(n); }
        return new Map(names.map((n, i) => [n, i + 1]));
    }
    // a name's number, noted in `keys` (what this drawing numbered; its key lists only those)
    function planKeyNo(keys, name, nums) {
        const n = String(name);
        let no = nums.get(n);
        if (!no) { no = nums.size + 1; nums.set(n, no); }
        if (!keys.some(k => k.no === no)) keys.push({ no, name: n });
        return no;
    }
    // the key under a plan: "1 Upper Corridor", one line each, in number order
    function planKeyEl(keys) {
        return keys.length ? h('ul', { class: 'rpgc-plan-names', 'aria-label': 'Names of the numbered rooms' }, [...keys].sort((a, b) => a.no - b.no).map(k => h('li', null, h('b', null, String(k.no)), ' ' + k.name))) : null;
    }
    function planRoomsOf(P, map, z) { return P.rooms.filter(r => r.map === map && (z === undefined || r.z === z)); }
    function planNameOf(P, id) { const r = P.rooms.find(x => x.id === id); return r ? r.name : (id === 'outside' ? 'Outside' : pNice(id)); }
    // A person on a plan (C4): a dark disc with an outline in their tone and their letter in its text colour, the same as in the people
    // list; you have the accent and a gold ring, a dashed ring marks the one picked in the list. p = a planPeople entry (letter, tone).
    function planWhoDot(p, x, y, u, find = false) {
        const r = u * 0.62, cx = Number(x).toFixed(1), cy = Number(y).toFixed(1), letter = p.letter || '?';
        return `<g class="pw2 tn-${p.tone || 'unk'}" data-who="${pEsc(p.name)}"><title>${pEsc(p.name)}${p.st ? ' ' + pEsc(p.st) : ''}</title>`
            + (p.me ? `<circle class="ring" cx="${cx}" cy="${cy}" r="${(r + 2.4).toFixed(1)}"/>` : '')
            + (find ? `<circle class="find" cx="${cx}" cy="${cy}" r="${(r + 5).toFixed(1)}"/>` : '')
            + `<circle class="disc" cx="${cx}" cy="${cy}" r="${r.toFixed(1)}"/><text x="${cx}" y="${(Number(y) + u * 0.24).toFixed(1)}" font-size="${(u * (letter.length > 1 ? 0.58 : 0.7)).toFixed(1)}">${pEsc(letter)}</text></g>`;
    }
    // Everyone in a building (a map), for the plan and the people list: you first, then the others in the plan's order, each with a letter
    // (two when names share the first) and a tone (violet, orange, ice, lime in turn; "?" in a neutral tone for someone not named yet).
    const PLAN_TONES = ['violet', 'orange', 'ice', 'lime'];
    const planIsMe = (n) => /^(you|me)$/i.test(String(n)) || (!!state.userName && String(n).toLowerCase() === String(state.userName).toLowerCase());
    const planIsUnk = (n) => /^(\?|someone|somebody|a stranger|stranger|unknown|a figure|figure)$/i.test(String(n).trim());
    function planPeople(P, map) {
        const rooms = planRoomsOf(P, map), here = P.here && P.here.map === map ? rooms.find(r => r.id === P.here.id) : null;
        const list = [];
        for (const r of rooms) for (const p of r.who || []) {
            const it = { name: p.name, room: r.name, roomId: r.id, z: r.z };
            const i = list.findIndex(q => q.name === p.name);
            if (i < 0) list.push(it); else if (r === here) list[i] = it;          // someone drawn twice is where the plan says you are
        }
        // you are where the plan says; with no room of yours on the plan (the HUD puts you in one it lacks) you are listed there, not drawn
        const meAt = list.findIndex(p => planIsMe(p.name));
        if (meAt >= 0 && !here && P.lost) list[meAt] = { ...list[meAt], room: P.lost, roomId: null, z: null };
        list.sort((a, b) => planIsMe(b.name) - planIsMe(a.name));
        const firsts = new Map(), first = (p) => firstGlyph(planIsMe(p.name) ? 'You' : p.name).toUpperCase();
        for (const p of list) firsts.set(first(p), (firsts.get(first(p)) || 0) + 1);
        let k = 0;
        return list.map(p => {
            const me = planIsMe(p.name), unk = !me && planIsUnk(p.name), f = first(p);
            return { ...p, me, unk, letter: unk ? '?' : me ? 'Y' : firsts.get(f) > 1 ? f + (planClusters(p.name)[1] || '').toLowerCase() : f, tone: me ? 'me' : unk ? 'unk' : PLAN_TONES[k++ % PLAN_TONES.length] };
        });
    }
    const planWhoOf = (ppl, w) => ({ ...(ppl.find(q => q.name === w.name) || { name: w.name, letter: '?', tone: 'unk' }), st: w.st });
    // each person is drawn once, in the room planPeople puts them in
    const planDrawnIn = (ppl, w, r) => { const q = ppl.find(x => x.name === w.name); return !q || q.roomId === r.id; };
    // the things in a room, drawn to scale from the room's north-west corner (ox, oy in pixels, u pixels a metre).
    // A thing with no spot stands along the walls in the order it was named; a window sits on its wall.
    const PLAN_THING_SIZE = { bed: [2, 1.4], table: [1.6, 1], desk: [1.4, 0.7], chair: [0.5, 0.5], sofa: [2, 0.9], bench: [1.8, 0.5], shelf: [2, 0.4], wardrobe: [1.2, 0.6], chest: [0.9, 0.6],
        counter: [2.4, 0.7], fireplace: [1.6, 0.6], board: [2.4, 0.2], stairs: [1.2, 3], window: [1.4, 0.25], pillar: [0.6, 0.6], water: [3, 2], plant: [0.7, 0.7], rug: [2.4, 1.6],
        statue: [0.8, 0.8], throne: [1, 1], screen: [1.6, 0.2], light: [0.4, 0.4], grave: [1, 2], cage: [2, 2], thing: [0.8, 0.8] };
    function planThingSpots(things, W, L) {
        const out = [], perSide = {}, seenSide = {};
        for (const t of things) if (t.kind === 'window') perSide[t.side || 'N'] = (perSide[t.side || 'N'] || 0) + 1;
        let cx = 0.3, cy = 0.3, rowH = 0;
        for (const t of (things || []).slice(0, 30)) {
            const [dw, dl] = PLAN_THING_SIZE[t.kind] || PLAN_THING_SIZE.thing;
            let w = Math.min(t.w || dw, W), l = Math.min(t.l || dl, L), x = t.x, y = t.y;
            if (t.kind === 'window') {
                const side = t.side || 'N', along = side === 'N' || side === 'S', len = Math.min(w, along ? W : L), k = (seenSide[side] = (seenSide[side] || 0) + 1);
                const at = x !== null && x !== undefined ? x : (along ? W : L) * k / (perSide[side] + 1) - len / 2;
                out.push({ ...t, side, at: Math.max(0, Math.min((along ? W : L) - len, at)), len });
                continue;
            }
            if (x === null || x === undefined || y === null || y === undefined) {
                if (cx + w > W - 0.3) { cx = 0.3; cy += rowH + 0.4; rowH = 0; }
                x = cx; y = cy; cx += w + 0.4; rowH = Math.max(rowH, l);
            }
            out.push({ ...t, x: Math.max(0, Math.min(W - w, x)), y: Math.max(0, Math.min(L - l, y)), w, l });
        }
        return out;
    }
    function planThingsSvg(things, ox, oy, u, W, L) {
        if (!Array.isArray(things) || !things.length || !(W > 0 && L > 0)) return '';
        let o = '';
        for (const t of planThingSpots(things, W, L)) {
            const tt = `<title>${pEsc(t.label || t.kind)}${t.dir ? ` (${t.dir === 'Up' ? 'up' : 'down'})` : ''}</title>`;
            if (t.kind === 'window') {
                const a = t.at * u, n = t.len * u;
                const d = t.side === 'N' ? `M${ox + a} ${oy}h${n}` : t.side === 'S' ? `M${ox + a} ${oy + L * u}h${n}` : t.side === 'W' ? `M${ox} ${oy + a}v${n}` : `M${ox + W * u} ${oy + a}v${n}`;
                o += `<g class="pt k-window">${tt}<path d="${d}"/></g>`;
                continue;
            }
            const x = ox + t.x * u, y = oy + t.y * u, w = t.w * u, l = t.l * u, cxp = x + w / 2, cyp = y + l / 2, r = Math.min(w, l) / 2;
            let g = '';
            switch (t.kind) {
                case 'bed': g = `<rect x="${x}" y="${y}" width="${w}" height="${l}" rx="1.5"/><rect class="dk" x="${x + 1.5}" y="${y + 1.5}" width="${Math.max(1, w - 3)}" height="${Math.max(1, l * 0.24)}" rx="1"/>`; break;
                case 'sofa': case 'throne': g = `<rect x="${x}" y="${y}" width="${w}" height="${l}" rx="2"/><path class="dk" d="M${x + 1} ${y + 1.6}h${Math.max(0, w - 2)}"/>`; break;
                case 'shelf': g = `<rect x="${x}" y="${y}" width="${w}" height="${l}"/><path class="dk" d="M${x} ${cyp}h${w}"/>`; break;
                case 'fireplace': g = `<rect x="${x}" y="${y}" width="${w}" height="${l}"/><circle class="fire" cx="${cxp}" cy="${cyp}" r="${Math.max(1.2, r * 0.6)}"/>`; break;
                case 'stairs': { const steps = Math.max(3, Math.round(Math.max(t.w, t.l) * 3)); const long = l >= w; let lines = ''; for (let i = 1; i < steps; i++) lines += long ? `M${x} ${y + (l * i) / steps}h${w}` : `M${x + (w * i) / steps} ${y}v${l}`; g = `<rect x="${x}" y="${y}" width="${w}" height="${l}"/><path class="dk" d="${lines}"/>${t.dir ? `<text x="${cxp}" y="${cyp + 3}">${t.dir === 'Up' ? '▲' : '▼'}</text>` : ''}`; break; }
                case 'pillar': case 'statue': g = `<circle cx="${cxp}" cy="${cyp}" r="${Math.max(1.5, r)}"/>${t.kind === 'statue' ? `<circle class="dk" cx="${cxp}" cy="${cyp}" r="${Math.max(0.8, r * 0.45)}"/>` : ''}`; break;
                case 'plant': case 'light': g = `<circle cx="${cxp}" cy="${cyp}" r="${Math.max(1.2, r)}"/>`; break;
                case 'water': g = `<rect x="${x}" y="${y}" width="${w}" height="${l}" rx="${Math.min(6, r)}"/><path class="wave" d="M${x + w * 0.15} ${cyp}q${w * 0.1} -2 ${w * 0.2} 0t${w * 0.2} 0t${w * 0.2} 0"/>`; break;
                case 'cage': { let bars = ''; for (let i = 1; i < 6; i++) bars += `M${x + (w * i) / 6} ${y}v${l}`; g = `<rect x="${x}" y="${y}" width="${w}" height="${l}"/><path class="dk" d="${bars}"/>`; break; }
                case 'grave': g = `<rect x="${x}" y="${y}" width="${w}" height="${l}" rx="${Math.min(4, r)}"/><path class="dk" d="M${cxp} ${y + l * 0.2}v${l * 0.45}M${cxp - w * 0.2} ${y + l * 0.35}h${w * 0.4}"/>`; break;
                default: g = `<rect x="${x}" y="${y}" width="${w}" height="${l}" rx="1"/>`;
            }
            o += `<g class="pt k-${t.kind}">${tt}${g}</g>`;
        }
        return `<g class="pth">${o}</g>`;
    }
    const planTenth = (v) => Math.round(Number(v) * 10) / 10;              // the story's numbers are to a tenth (planNum)
    // a room's width and length in metres: from its box, to a tenth (the difference of two corners carries float noise), or its own size
    function planWL(r) { return r.box ? [planTenth(r.box[2] - r.box[0]), planTenth(r.box[3] - r.box[1])] : [r.w, r.l]; }
    /** One room by itself, from its size: its doors on their walls and the people in it. */
    function planRoomSvg(P, r, keys = []) {
        const [W, L] = planWL(r);
        if (!(W > 0 && L > 0)) return '';
        const u = Math.max(4, Math.min(16, 220 / Math.max(W, L))), pad = 14;
        const vw = W * u + pad * 2, vh = L * u + pad * 2;
        let s = `<svg viewBox="0 0 ${vw} ${vh}" class="planroom" role="img" aria-label="${pEsc(r.name)}, ${W} by ${L} metres">`;
        s += `<rect class="pfl" x="${pad}" y="${pad}" width="${W * u}" height="${L * u}" rx="2"/>`;
        for (let i = 1; i < W; i++) s += `<path class="pg${i % 5 ? '' : ' b'}" d="M${pad + i * u} ${pad}v${L * u}"/>`;
        for (let i = 1; i < L; i++) s += `<path class="pg${i % 5 ? '' : ' b'}" d="M${pad} ${pad + i * u}h${W * u}"/>`;
        s += planThingsSvg(r.things, pad, pad, u, W, L);
        s += `<rect class="pwall" x="${pad}" y="${pad}" width="${W * u}" height="${L * u}" rx="2"/>`;
        const side = {}, nums = planNumbers(P, r.map);
        for (const d of r.doors || []) {
            if (!['N', 'S', 'E', 'W'].includes(d.dir)) continue;
            side[d.dir] = (side[d.dir] || 0) + 1;
            const k = side[d.dir];
            let x, y;
            if (r.box && d.x !== null && d.y !== null && d.x !== undefined) { x = pad + (d.x - r.box[0]) * u; y = pad + (d.y - r.box[1]) * u; }
            else { x = pad + (d.dir === 'E' ? W * u : d.dir === 'W' ? 0 : (W * u * k) / ((r.doors.filter(q => q.dir === d.dir).length) + 1)); y = pad + (d.dir === 'S' ? L * u : d.dir === 'N' ? 0 : (L * u * k) / ((r.doors.filter(q => q.dir === d.dir).length) + 1)); }
            x = Math.max(pad, Math.min(pad + W * u, x)); y = Math.max(pad, Math.min(pad + L * u, y));
            const along = d.dir === 'N' || d.dir === 'S';
            const dl = Math.min(u * 1.2, 14);
            s += `<g class="pdoor"><title>${pEsc(`${d.dir} → ${planNameOf(P, d.to)}`)}</title><path d="${along ? `M${x - dl / 2} ${y}h${dl}` : `M${x} ${y - dl / 2}v${dl}`}"/></g>`;
            const tx = along ? x : (d.dir === 'E' ? x - 3 : x + 3), ty = along ? (d.dir === 'N' ? y + 10 : y - 4) : y + 3;
            // the room behind the door: its name on up to three lines, or a number when it needs more (the name is then in the key)
            const dn = planNameOf(P, d.to), dlines = planWrapFit(dn, 18, 3) || [String(planKeyNo(keys, dn, nums))], lh = 9;
            const ty0 = along ? (d.dir === 'N' ? ty : ty - (dlines.length - 1) * lh) : ty - (dlines.length - 1) * lh / 2;
            s += `<text class="pdt" x="${tx}" y="${ty0}" text-anchor="${along ? 'middle' : d.dir === 'E' ? 'end' : 'start'}">${dlines.length > 1 ? dlines.map((ln, k) => `<tspan x="${tx}" dy="${k ? lh : 0}">${pEsc(ln)}</tspan>`).join('') : pEsc(dlines[0])}</text>`;
        }
        const ppl = planPeople(P, r.map);
        for (const p of r.who || []) if (p.x !== null && p.y !== null && p.x !== undefined && planDrawnIn(ppl, p, r)) s += planWhoDot(planWhoOf(ppl, p), pad + Math.max(0.5, Math.min(W - 0.5, p.x)) * u, pad + Math.max(0.5, Math.min(L - 0.5, p.y)) * u, u);
        return s + '</svg>';
    }
    /**
     * A floor: every room with a box, the doors, the ways between rooms (the "roads"), the way out, the people (C4: their discs, the one
     * picked in the people list ringed, o.find = a name), and a gold pin in the top left corner of the room you are in (Q84-4a).
     */
    function planFloorSvg(P, map, z, sel, keys = [], o = {}) {
        const rooms = planRoomsOf(P, map, z).filter(r => r.box);
        if (!rooms.length) return '';
        let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
        for (const r of rooms) { x1 = Math.min(x1, r.box[0]); y1 = Math.min(y1, r.box[1]); x2 = Math.max(x2, r.box[2]); y2 = Math.max(y2, r.box[3]); }
        const m = 4; x1 -= m; y1 -= m; x2 += m; y2 += m;
        const u = PLAN_U, X = (v) => ((v - x1) * u).toFixed(1), Y = (v) => ((v - y1) * u).toFixed(1);
        const vw = (x2 - x1) * u, vh = (y2 - y1) * u;
        let s = `<svg viewBox="0 0 ${vw.toFixed(0)} ${vh.toFixed(0)}" class="planmap" role="group" aria-label="Floor plan">`;
        s += '<g class="pgrid">';
        for (let gx = Math.ceil(x1 / 5) * 5; gx <= x2; gx += 5) s += `<path class="${gx % 10 ? '' : 'b'}" d="M${X(gx)} 0V${vh.toFixed(0)}"/>`;
        for (let gy = Math.ceil(y1 / 5) * 5; gy <= y2; gy += 5) s += `<path class="${gy % 10 ? '' : 'b'}" d="M0 ${Y(gy)}H${vw.toFixed(0)}"/>`;
        s += '</g>';
        const hereId = P.here && P.here.map === map ? P.here.id : null, nums = planNumbers(P, map);
        const ctr = (r) => [(r.box[0] + r.box[2]) / 2, (r.box[1] + r.box[3]) / 2];
        const byId = new Map(rooms.map(r => [r.id, r]));
        // the ways between rooms: centre, door, centre
        const ways = new Set();
        let wayS = '';
        for (const r of rooms) for (const d of r.doors || []) {
            const t = byId.get(d.to);
            if (!t || d.x === null || d.x === undefined || d.y === null) continue;
            const k = [r.id, t.id].sort().join('|');
            if (ways.has(k)) continue;
            ways.add(k);
            const [ax, ay] = ctr(r), [bx, by] = ctr(t);
            wayS += `<path class="pway" d="M${X(ax)} ${Y(ay)}L${X(d.x)} ${Y(d.y)}L${X(bx)} ${Y(by)}"/>`;
        }
        for (const r of rooms) {
            const [a, b, c, d] = r.box, w = (c - a) * u, hh = (d - b) * u;
            const cls = ['proom', r.entered ? 'in' : 'seen', r.id === hereId ? 'here' : '', r.id === sel ? 'sel' : ''].filter(Boolean).join(' ');
            // The name near the top of the room, so the people standing in it do not cover it. It wraps onto up to three lines at its font size;
            // a room too small for that shows a number, and its whole name is in the key under the plan.
            const top = Number(Y(b)), cx = X((a + c) / 2), L = planFloorLabel(r);
            let label;
            if (L) {
                label = `<text x="${cx}" y="${(top + L.yRel).toFixed(1)}" font-size="${L.fs.toFixed(1)}">${L.lines.length > 1 ? L.lines.map((ln, k) => `<tspan x="${cx}" dy="${k ? L.lh.toFixed(1) : 0}">${pEsc(ln)}</tspan>`).join('') : pEsc(L.lines[0])}</text>`;
            } else {
                const no = String(planKeyNo(keys, r.name, nums)), nfs = Math.max(5, Math.min(10, hh * 0.8, w / (no.length * 0.62)));
                label = `<text x="${cx}" y="${(top + hh / 2 + nfs * 0.35).toFixed(1)}" font-size="${nfs.toFixed(1)}">${no}</text>`;
            }
            const vert = (r.doors || []).filter(x => x.dir === 'Up' || x.dir === 'Down').map(x => x.dir === 'Up' ? '▲' : '▼');
            s += `<g class="${cls}" data-room="${pEsc(r.id)}" tabindex="0" role="button" aria-label="${pEsc(r.name)}${r.id === hereId ? ', you are here' : ''}"><title>${pEsc(r.name)}${r.has ? ' — ' + pEsc(r.has) : ''}</title><rect x="${X(a)}" y="${Y(b)}" width="${w.toFixed(1)}" height="${hh.toFixed(1)}" rx="2"/>${label}${vert.length ? `<text class="pstair" x="${(Number(X(c)) - 3).toFixed(1)}" y="${(Number(Y(b)) + 9).toFixed(1)}" text-anchor="end">${[...new Set(vert)].join('')}</text>` : ''}</g>`;
        }
        for (const r of rooms) if ((r.things || []).length) s += planThingsSvg(r.things, Number(X(r.box[0])), Number(Y(r.box[1])), u, r.box[2] - r.box[0], r.box[3] - r.box[1]);
        s += wayS;
        const doorSeen = new Set();
        for (const r of rooms) for (const d of r.doors || []) {
            if (!['N', 'S', 'E', 'W'].includes(d.dir) || d.x === null || d.x === undefined || d.y === null) continue;
            const k = `${d.x},${d.y}`;
            if (doorSeen.has(k)) continue;
            doorSeen.add(k);
            const along = d.dir === 'N' || d.dir === 'S';
            s += `<path class="pdoor" d="${along ? `M${(Number(X(d.x)) - u * 0.6).toFixed(1)} ${Y(d.y)}h${(u * 1.2).toFixed(1)}` : `M${X(d.x)} ${(Number(Y(d.y)) - u * 0.6).toFixed(1)}v${(u * 1.2).toFixed(1)}`}"><title>${pEsc(`${r.name} ↔ ${planNameOf(P, d.to)}`)}</title></path>`;
        }
        const mp = P.maps.find(x => x.id === map);
        if (mp && mp.exit && mp.exit.x !== null && mp.exit.x !== undefined && (z === 0 || rooms.some(r => mp.exit.x >= r.box[0] && mp.exit.x <= r.box[2] && mp.exit.y >= r.box[1] && mp.exit.y <= r.box[3]))) {
            const ex = Number(X(mp.exit.x)), ey = Number(Y(mp.exit.y)), q = u * 0.9;
            s += `<path class="pexit" d="M${ex} ${ey - q}L${ex + q} ${ey}L${ex} ${ey + q}L${ex - q} ${ey}Z"><title>The way out</title></path>`;
        }
        const hereR = hereId ? rooms.find(r => r.id === hereId) : null;
        if (hereR) {
            // the pin, clear of the room's name (centred near its top) and of most people; its words are the room's label, the legend's and the room card's
            const px = (Number(X(hereR.box[0])) + 7).toFixed(1), py = (Number(Y(hereR.box[1])) + 7).toFixed(1);
            s += `<g class="phere" data-cx="${px}" data-cy="${py}"><title>${PLAN_HERE}</title><circle cx="${px}" cy="${py}" r="5"/><path d="M${px} ${(Number(py) + 3).toFixed(1)}c-2.2-2.1-3-3.4-3-4.6a3 3 0 0 1 6 0c0 1.2-.8 2.5-3 4.6z"/></g>`;
        }
        const ppl = o.people || planPeople(P, map);
        for (const r of rooms) for (const p of r.who || []) if (p.x !== null && p.x !== undefined && p.y !== null && planDrawnIn(ppl, p, r))
            s += planWhoDot(planWhoOf(ppl, p), Number(X(r.box[0] + Math.max(0.5, Math.min(r.box[2] - r.box[0] - 0.5, p.x)))), Number(Y(r.box[1] + Math.max(0.5, Math.min(r.box[3] - r.box[1] - 0.5, p.y)))), u, !!o.find && o.find === p.name);
        return s + '</svg>';
    }
    /** The floors of a building as an isometric cutaway: low front walls, so you see into every room. */
    function planIsoSvg(P, map, zSel, sel, keys = []) {
        const all = planRoomsOf(P, map).filter(r => r.box);
        if (!all.length) return '';
        const zs = [...new Set(all.map(r => r.z))].sort((a, b) => a - b).slice(-5);
        const u = 5.2, C = Math.cos(Math.PI / 6), gap = 4;
        // floors pulled apart (an exploded view), so an upper floor does not hide the one under it
        let sMin = Infinity, sMax = -Infinity;
        for (const r of all) { sMin = Math.min(sMin, r.box[0] + r.box[1]); sMax = Math.max(sMax, r.box[2] + r.box[3]); }
        const lift = Math.max(10, (sMax - sMin) * 0.5 * 0.62);
        const base = {}; let acc = 0;
        for (const z of zs) { base[z] = acc; acc += Math.max(lift, Math.max(3, ...all.filter(r => r.z === z).map(r => Math.min(9, r.h || 4))) * 0.7 + gap); }
        const iso = (x, y, hgt) => [(x - y) * C * u, ((x + y) * 0.5 - hgt) * u];
        let mnX = Infinity, mnY = Infinity, mxX = -Infinity, mxY = -Infinity;
        for (const r of all) for (const [x, y] of [[r.box[0], r.box[1]], [r.box[2], r.box[1]], [r.box[2], r.box[3]], [r.box[0], r.box[3]]]) for (const hh of [base[r.z], base[r.z] + 6]) {
            const [px, py] = iso(x, y, hh); mnX = Math.min(mnX, px); mxX = Math.max(mxX, px); mnY = Math.min(mnY, py); mxY = Math.max(mxY, py);
        }
        const pad = 16, ox = -mnX + pad, oy = -mnY + pad;
        const P2 = (x, y, hh) => { const [a, b] = iso(x, y, hh); return `${(a + ox).toFixed(1)},${(b + oy).toFixed(1)}`; };
        const hereId = P.here && P.here.map === map ? P.here.id : null;
        const labels = {}, nums = planNumbers(P, map);
        let s = `<svg viewBox="0 0 ${(mxX - mnX + pad * 2).toFixed(0)} ${(mxY - mnY + pad * 2).toFixed(0)}" class="planiso" role="group" aria-label="The floors in 3D">`;
        for (const z of zs) {
            const b0 = base[z];
            const fl = all.filter(r => r.z === z).sort((a, b) => (a.box[0] + a.box[1]) - (b.box[0] + b.box[1]));
            s += `<g class="pflr${z === zSel ? ' cur' : ''}">`;
            for (const r of fl) {
                const [a, b, c, d] = r.box, wh = Math.min(4, (r.h || 4) * 0.5), lo = 0.6;
                const cls = ['pr3', r.entered ? 'in' : 'seen', r.id === hereId ? 'here' : '', r.id === sel ? 'sel' : ''].filter(Boolean).join(' ');
                s += `<g class="${cls}" data-room="${pEsc(r.id)}" data-z="${z}" tabindex="0" role="button" aria-label="${pEsc(r.name)}"><title>${pEsc(r.name)}</title>`;
                s += `<polygon class="bw" points="${P2(a, b, b0)} ${P2(c, b, b0)} ${P2(c, b, b0 + wh)} ${P2(a, b, b0 + wh)}"/>`;          // north wall
                s += `<polygon class="bw2" points="${P2(a, b, b0)} ${P2(a, d, b0)} ${P2(a, d, b0 + wh)} ${P2(a, b, b0 + wh)}"/>`;        // west wall
                s += `<polygon class="fl" points="${P2(a, b, b0)} ${P2(c, b, b0)} ${P2(c, d, b0)} ${P2(a, d, b0)}"/>`;
                s += `<polygon class="fw" points="${P2(a, d, b0)} ${P2(c, d, b0)} ${P2(c, d, b0 + lo)} ${P2(a, d, b0 + lo)}"/>`;          // low south wall
                s += `<polygon class="fw2" points="${P2(c, b, b0)} ${P2(c, d, b0)} ${P2(c, d, b0 + lo)} ${P2(c, b, b0 + lo)}"/>`;        // low east wall
                // the things on the floor: footprints, pillars standing to the wall's height, water in blue
                for (const t of planThingSpots(r.things || [], c - a, d - b)) {
                    if (t.kind === 'window') continue;
                    const x0 = a + t.x, y0 = b + t.y, x1 = x0 + t.w, y1 = y0 + t.l;
                    if (t.kind === 'pillar') { const [px, py] = iso((x0 + x1) / 2, (y0 + y1) / 2, b0); s += `<path class="p3 k-pillar" d="M${(px + ox).toFixed(1)} ${(py + oy).toFixed(1)}v${(-wh * u).toFixed(1)}"><title>${pEsc(t.label)}</title></path>`; continue; }
                    const hh = t.kind === 'water' || t.kind === 'rug' ? 0.02 : t.kind === 'stairs' ? 0.6 : 0.25;
                    s += `<polygon class="p3 k-${t.kind}" points="${P2(x0, y0, b0 + hh)} ${P2(x1, y0, b0 + hh)} ${P2(x1, y1, b0 + hh)} ${P2(x0, y1, b0 + hh)}"><title>${pEsc(t.label)}</title></polygon>`;
                }
                for (const p of r.who || []) if (p.x !== null && p.x !== undefined && p.y !== null) {
                    const [px, py] = iso(a + Math.max(0.5, Math.min(c - a - 0.5, p.x)), b + Math.max(0.5, Math.min(d - b - 0.5, p.y)), b0 + 0.9);
                    const me = /^(you|me)$/i.test(p.name);
                    s += `<g class="pw${me ? ' me' : ''}"><title>${pEsc(p.name)}</title><path d="M${(px + ox).toFixed(1)} ${(py + oy + 5).toFixed(1)}v-6"/><circle cx="${(px + ox).toFixed(1)}" cy="${(py + oy - 2).toFixed(1)}" r="2.6"/></g>`;
                }
                // the room's name is drawn after every room, so a room in front never covers it; a name wraps onto up to three lines instead
                // of being cut, and one that needs more shows a number (the whole name is in the key under the plan): the same rule as the
                // floor plan, whatever the room's area
                {
                    const [tx, ty] = iso((a + c) / 2, (b + d) / 2, b0);
                    const lines = planIsoLabel(r) || [String(planKeyNo(keys, r.name, nums))];
                    const y0 = ty + oy + 3 - (lines.length - 1) * 4;
                    (labels[z] = labels[z] || []).push(`<text x="${(tx + ox).toFixed(1)}" y="${y0.toFixed(1)}">${lines.map((ln, k) => `<tspan x="${(tx + ox).toFixed(1)}" dy="${k ? 8 : 0}">${pEsc(ln)}</tspan>`).join('')}</text>`);
                }
                s += '</g>';
            }
            s += '</g>';
        }
        for (const z of zs) if (labels[z]) s += `<g class="plbl pflr${z === zSel ? ' cur' : ''}">${labels[z].join('')}</g>`;
        // stairs and lifts: a dashed line between rooms on different floors
        const byId = new Map(all.map(r => [r.id, r]));
        const done = new Set();
        for (const r of all) for (const d of r.doors || []) {
            if (d.dir !== 'Up' && d.dir !== 'Down') continue;
            const t = byId.get(d.to);
            if (!t || t.z === r.z) continue;
            const k = [r.id, t.id].sort().join('|');
            if (done.has(k)) continue;
            done.add(k);
            const c1 = [(r.box[0] + r.box[2]) / 2, (r.box[1] + r.box[3]) / 2], c2 = [(t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2];
            s += `<polyline class="pup" points="${P2(c1[0], c1[1], base[r.z])} ${P2(c2[0], c2[1], base[t.z])}"><title>${pEsc(`${r.name} ↕ ${t.name}`)}</title></polyline>`;
        }
        return s + '</svg>';
    }
    // ─────────── Floor plan 2 (Design 3, C4): tools, zoom, people, the room card, the legend, Edit layout ───────────
    // The story's plan on the Map card (142) is drawn from markup (in the style of 035), so its buttons say what they do in data-t4act; the
    // card's own acts are run by planAct, the shared ones (Where it came from, Move, Undo, Dismiss) by 035 trustAct.
    const PLAN_HERE = 'You are here';           // the pin's title and the room card's tag
    const PLAN_ZOOMS = [50, 75, 100, 125, 150, 200, 300];
    const PLAN_WALLS = [['N', 'North'], ['E', 'East'], ['S', 'South'], ['W', 'West']];
    const PLAN_DOOR_WORD = { N: '↑ N', S: '↓ S', E: '→ E', W: '← W', Up: '▲ Up', Down: '▼ Down', In: 'In', Out: 'Out' };
    const planTouch = () => !!(window.matchMedia && window.matchMedia('(hover: none)').matches);
    // markup → elements (each top-level element of it)
    function planEls(html) { const t = document.createElement('template'); t.innerHTML = html; return [...t.content.children]; }
    // the card's panel state that belongs to this chat only (the person picked in the list, the Edit layout draft)
    const planMine = (v) => (v && v.chatId === state.chatId ? v : null);
    function planFloorWord(P, map, z) {
        const mp = P.maps.find(m => m.id === map), f = mp && mp.floors.find(x => x.z === z);
        return f ? f.name : z === 0 ? 'Ground floor' : z < 0 ? `Below ground ${-z}` : `Floor ${z}`;
    }
    // what 035 trustAct needs to move a room (C3): key "<map id>|<room id>", the floor's z
    const planMoveIt = (P, r) => ({ id: 'room-' + r.id, name: r.name, kind: 'room', key: `${r.map}|${r.id}`, cur: r.z, label: (z) => planFloorWord(P, r.map, Number(z)) });
    // the zoom in the corner of the plan (plus, minus, Fit, the percentage), and Edit layout beside the trail (a pressed toggle)
    function planToolsHtml(zoom) {
        const i = PLAN_ZOOMS.indexOf(zoom);
        return '<div class="rpgc-plan2-zoom" role="group" aria-label="Zoom">'
            + `<button type="button" class="rpgc-btn icon" data-t4act="zoom-in" aria-label="Zoom in"${i >= PLAN_ZOOMS.length - 1 ? ' disabled' : ''}>${hudIcon('zoom-in', 18)}</button>`
            + `<button type="button" class="rpgc-btn icon" data-t4act="zoom-out" aria-label="Zoom out"${i <= 0 ? ' disabled' : ''}>${hudIcon('zoom-out', 18)}</button>`
            + `<button type="button" class="rpgc-btn" data-t4act="zoom-fit" aria-label="Fit the plan to the card" aria-pressed="${zoom === 100 ? 'true' : 'false'}">Fit</button>`
            + `<output aria-live="polite" aria-label="Zoom level">${zoom}%</output></div>`;
    }
    const planEditBtnHtml = (on) => `<button type="button" class="rpgc-btn${on ? ' primary' : ''}" data-t4act="edit" aria-pressed="${on ? 'true' : 'false'}">${hudIcon('edit', 16)}<span>Edit layout</span></button>`;
    // the legend: today's words and the door, window and marker swatches, then the hint
    function planLegendHtml(touch) {
        const it = (k, w) => `<span class="it"><span class="${k}"></span>${w}</span>`;
        return '<div class="rpgc-plan-key rpgc-note rpgc-plan2-key">' + it('k here', 'you are here') + it('k in', 'entered') + it('k seen', 'seen') + it('k door', 'door') + it('k win', 'window')
            + it('k way', 'way between rooms') + it('k exit', 'way out') + it('k me', 'your marker') + '</div>'
            + `<p class="rpgc-note rpgc-plan2-hint">${touch ? 'Tap a room to see its details.' : 'Select a room to see its details.'} Your marker has a gold ring.</p>`;
    }
    // the people list: the same letters and colours as the plan; a name is a button that rings them on the plan
    function planPeopleHtml(ppl, find, touch) {
        const me = ppl.find(p => p.me);
        return `<section class="rpgc-plan2-ppl" aria-label="People inside"><header><span class="lbl">People inside</span><b>${ppl.length === 1 ? '1 person' : `${ppl.length} people`}</b></header>`
            + `<p class="rpgc-note">Colours and letters match the plan. ${touch ? 'Tap a name to find them.' : 'Point at a name to find them.'}</p>`
            + `<ul class="rpgc-list">${ppl.map(p => `<li><button type="button" class="rpgc-plan2-who tn-${p.tone}${find === p.name ? ' on' : ''}" data-t4act="find" data-t4who="${pEsc(p.name)}" aria-pressed="${find === p.name ? 'true' : 'false'}" aria-label="${pEsc(p.me ? `Find yourself on the plan, in the ${p.room}` : `Find ${p.name} on the plan, in the ${p.room}`)}">`
                + `<span class="dot" aria-hidden="true">${pEsc(p.letter)}</span><span class="nm"><b>${pEsc(p.me ? 'You' : p.name)}</b><span>${pEsc(p.room)}${p.me ? ' · You' : p.unk ? ' · Not named yet' : ''}</span></span></button></li>`).join('')}</ul>`
            + (me ? `<p class="rpgc-plan2-at"><span class="k me" aria-hidden="true"></span>You are in <b>${pEsc(me.room)}</b></p>` : '') + '</section>';
    }
    /**
     * The room card (C4): "Your current room" or "Selected room", its four numbers, today's details, then Where it came from (C2) and Move
     * to another floor in this chat (C3, two floors or more), with the pop-over inside it and the picker or the Moved line under it.
     */
    // one element of the room card's markup: attributes escaped (null ones left out; class may be a list), the body as given
    const planTag = (tag, attrs, body) => `<${tag}${Object.entries(attrs).map(([k, v]) => (v === null || v === undefined ? '' : ` ${k}="${pEsc(Array.isArray(v) ? v.filter(Boolean).join(' ') : v)}"`)).join('')}>${body}</${tag}>`;
    function planDetail(P, r) {
        if (!r) return '';
        const isHere = !!(P.here && P.here.id === r.id && P.here.map === r.map);
        const [W, L] = planWL(r);
        const things = (r.things || []).filter(t => t.kind !== 'window');
        const opens = (r.doors || []).length + (r.things || []).filter(t => t.kind === 'window').length, ppl = (r.who || []).length;
        const mp = P.maps.find(m => m.id === r.map), fl = mp && mp.floors.find(f => f.z === r.z), floors = mp ? mp.floors.length : 0;
        const kinds = Object.entries(things.reduce((m, t) => { const k = t.kind === 'thing' ? (t.label || 'thing') : t.kind; m[k] = (m[k] || 0) + 1; return m; }, {}));
        const stat = (v, l, k = '') => `<div class="st${k ? ' ' + k : ''}"><b>${pEsc(v)}</b><span>${pEsc(l)}</span></div>`;
        const open = trustGet('plans'), mine = !!open && open.id === 'room-' + r.id;
        const fw = (z) => planFloorWord(P, r.map, z);
        const pop = mine && open.what === 'src' ? srcPopHtml({ id: 'room-' + r.id, name: r.name }, r.prov, { replyN: state.hms && state.hms.replyN, canMove: floors > 1, moveLabel: MOVE_TITLE.room,
            moved: r.moved ? { from: fw(r.moved.from), to: fw(r.moved.to) } : null, previewOpen: !!open.preview }) : '';
        const below = mine && open.what === 'move' && mp ? moveHtml({ kind: 'room', name: r.name, cur: r.z, groups: [{ opts: mp.floors.map(f => ({ id: f.z, label: f.name })) }] })
            : open && open.what === 'moved' && open.moved ? movedHtml(open.moved) : '';
        return planTag('section', { class: ['rpgc-plan-det', 'rpgc-plan2-room', isHere && 'here'], 'aria-label': isHere ? 'Your current room' : 'Selected room' }, `<header><span class="ttl"><span class="lbl">${isHere ? 'Your current room' : 'Selected room'}</span><b>${pEsc(r.name)}</b></span>${isHere ? `<span class="rpgc-chip tag-here">${hudIcon('pin', 16)}${PLAN_HERE}</span>` : ''}</header>`
            + '<div class="stats">' + (W && L ? stat(r.h ? `${W} × ${L} × ${r.h} m` : `${W} × ${L} m`, r.h ? 'size (width × length × height)' : 'size (width × length)', 'size') : '')
            + stat(String(things.length), things.length === 1 ? 'furnishing' : 'furnishings') + stat(String(opens), opens === 1 ? 'opening' : 'openings') + stat(String(ppl), ppl === 1 ? 'person' : 'people') + '</div>'
            + `<div class="rpgc-chips">${fl ? `<span class="rpgc-chip">${pEsc(fl.name)}</span>` : ''}${r.entered ? '' : planTag('span', { class: 'rpgc-chip', title: 'Seen or heard of, not entered yet' }, 'not entered')}</div>`
            + (r.has ? `<p>${pEsc(r.has)}</p>` : '')
            + (kinds.length ? `<div class="rpgc-chips">${planTag('span', { class: 'k' }, 'In it')}${kinds.map(([k, n]) => `<span class="rpgc-chip">${pEsc(n > 1 ? `${k} ×${n}` : k)}</span>`).join('')}</div>` : '')
            // a door to a room on this map shows that room; a way outside is only named
            + ((r.doors || []).length ? planTag('div', { class: 'rpgc-plan-doors' }, planTag('span', { class: 'k' }, 'Ways out') + r.doors.map(d => {
                const word = pEsc(`${PLAN_DOOR_WORD[d.dir] || '•'} ${planNameOf(P, d.to)}`), to = P.rooms.some(x => x.id === d.to && x.map === r.map);
                return to ? planTag('button', { type: 'button', class: 'rpgc-chip rpgc-plan-door', title: 'Show that room', 'data-t4act': 'door', 'data-t4to': d.to, 'data-t4map': r.map }, word) : planTag('span', { class: 'rpgc-chip' }, word);
            }).join('')) : '')
            + (ppl ? `<div class="rpgc-chips">${planTag('span', { class: 'k' }, 'Here now')}${r.who.map(p => `<span class="rpgc-chip">${pEsc(p.name)}</span>`).join('')}</div>` : '')
            + (r.sizeFrom === 'lorebook' ? planTag('p', { class: 'rpgc-note' }, 'Its size is the lorebook\u2019s.') : '')
            + (r.whoFrom === 'room map' ? planTag('p', { class: 'rpgc-note' }, 'Who stands where comes from the room map, every reply.') : '')
            + `<div class="acts"><button class="rpgc-btn" ${srcBtnAttrs({ id: 'room-' + r.id, name: r.name }, mine && open.what === 'src')}>${hudIcon('src-' + ((r.prov && r.prov.src) || 'story'), 16)}<span>Where it came from</span></button>`
            + (floors > 1 ? `<button type="button" class="rpgc-btn" data-t4act="move-room" data-t4room="${pEsc(r.id)}">${hudIcon('move', 16)}<span>Move to another floor in this chat</span></button>` : '') + '</div>'
            + pop
            + `<p class="rpgc-note">${isHere ? 'Select a room on the plan to see it here. Use Edit layout to change it.' : 'Select your own room again, or another room, to see it here.'}</p>`) + below;
    }
    // Edit layout's fields of one room as the world has it now (a move this chat made is said in words, not set in the Floor field)
    function planRoomNow(P, r) {
        const [W, L] = planWL(r);
        const d = { id: r.id, map: r.map, name: r.name, x: r.box ? planTenth(r.box[0]) : 0, y: r.box ? planTenth(r.box[1]) : 0, w: W || 4, l: L || 4, h: planTenth(r.h || 4), z: r.moved ? r.moved.from : r.z,
            doors: (r.doors || []).filter(x => ['N', 'E', 'S', 'W'].includes(x.dir)).map(x => ({ dir: x.dir, to: x.to })),
            windows: (r.things || []).filter(t => t.kind === 'window').map(t => ({ side: t.side || 'N' })),
            added: !!(r.prov && r.prov.src === 'you'), chatMove: r.moved ? planFloorWord(P, r.map, r.moved.to) : null };
        return d;
    }
    /*
     * Edit layout keeps a draft per room (map|id) in the panel: { map, id, added, typed, base, sent }. typed holds only the fields the
     * user changed; the editor shows the room as it is now with them over it, so a swipe or a layout saved elsewhere shows in the rest.
     * base: the fields of a room being added (it has no "now" yet). sent: saved, kept until the plan shows the edit (a refused Save keeps it).
     */
    const planDraftKey = (d) => `${d.map}|${d.id}`;
    function planDraftOf(P, r, base = null) {
        let D = planMine(state.planDrafts);
        if (!D) D = state.planDrafts = { chatId: state.chatId, list: {} };
        const k = planDraftKey(r), d = D.list[k] || (D.list[k] = { map: r.map, id: r.id, added: !!base, typed: {}, base, sent: false });
        d.sent = false;                                                     // open again: the user's to change, not one waiting for the plan
        return d;
    }
    function planDraftDrop(d) { const D = planMine(state.planDrafts); if (D && d) delete D.list[planDraftKey(d)]; }
    // the editor's values: the room now (or a new room's own), the typed fields over it; a number left blank shows the room's
    function planDraftView(P, d) {
        const r = P.rooms.find(x => x.id === d.id && x.map === d.map), now = r ? planRoomNow(P, r) : d.base;
        if (!now) return null;
        const v = { ...now, added: d.added || now.added };
        for (const [k, x] of Object.entries(d.typed)) if (!(PLAN_NUMS.includes(k) && String(x).trim() === '')) v[k] = x;
        return v;
    }
    const PLAN_NUMS = ['w', 'l', 'h', 'x', 'y'];
    // what the Map bank keeps (080 mapBankLayoutClean, 160 planBox/planNum): a name of 60 characters, a height below 500, a width and
    // length of 2000 m at most, every corner below 100000 m either way (so a place at most 99999.9 m west or north of 0, and its far
    // corner, a place plus up to 2000 m, within the bound too), 16 doors and 16 windows; the form asks for no more, so a valid form is
    // stored as typed. [min, max] for each number.
    const PLAN_KEEP = { name: 60, ops: 16, w: [0.5, 2000], l: [0.5, 2000], h: [0.5, 499.9], x: [-99999.9, 97999.9], y: [-99999.9, 97999.9] };
    // the typed fields that differ from the room now (a field typed back to its value is no change)
    function planDraftChanges(P, d) {
        const r = P.rooms.find(x => x.id === d.id && x.map === d.map), now = r ? planRoomNow(P, r) : null, out = {};
        for (const [k, x] of Object.entries(d.typed)) {
            const same = !now ? false : k === 'name' ? String(x).trim() === now.name : k === 'z' ? Number(x) === now.z
                : PLAN_NUMS.includes(k) ? String(x).trim() === '' || planTenth(x) === planTenth(now[k]) : JSON.stringify(x) === JSON.stringify(now[k]);
            if (!same) out[k] = x;
        }
        return out;
    }
    /** Edit layout, by fields (C4): it takes the room card's place. d = the editor's values (planDraftView); z = the floor looked at. */
    function planEditHtml(P, d, z, touch) {
        const rooms = planRoomsOf(P, d.map), mp = P.maps.find(m => m.id === d.map);
        const num = (k, label, v, req) => `<label class="fld"><span>${label}</span><input type="number" inputmode="decimal" min="${PLAN_KEEP[k][0]}" max="${PLAN_KEEP[k][1]}"${req ? ' required' : ''} step="0.1" value="${pEsc(v)}" data-t4f="${k}"><small>m</small></label>`;
        const sel = (k, label, cur, opts) => `<label class="fld"><span>${label}</span><select data-t4f="${k}">${opts.map(([v, l]) => `<option value="${pEsc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${pEsc(l)}</option>`).join('')}</select></label>`;
        const wall = (cur, aria, f, i) => `<select aria-label="${pEsc(aria)}" data-t4f="${f}" data-t4i="${i}">${PLAN_WALLS.map(([v, l]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
        const toOpts = (cur) => { const o = rooms.filter(r => r.id !== d.id && r.z === d.z).map(r => [r.id, r.name]); if (cur && cur !== 'outside' && !o.some(([v]) => v === cur)) o.push([cur, planNameOf(P, cur)]); return o.concat([['outside', 'Outside']]); };
        const to = (cur, aria, i) => `<select aria-label="${pEsc(aria)}" data-t4f="door-to" data-t4i="${i}">${toOpts(cur).map(([v, l]) => `<option value="${pEsc(v)}"${v === cur ? ' selected' : ''}>${pEsc(l)}</option>`).join('')}</select>`;
        const roomOpts = rooms.filter(r => r.z === z || r.id === d.id).map(r => [r.id, r.name]).concat(d.added && !rooms.some(r => r.id === d.id) ? [[d.id, `${d.name} (new)`]] : []);
        const rm = (what, i) => `<button type="button" class="rpgc-btn icon" data-t4act="rm-${what}" data-t4i="${i}" aria-label="${pEsc(`Remove ${what} ${i + 1}`)}">${hudIcon('lost', 16)}</button>`;
        return '<section class="rpgc-plan2-edit" aria-label="Edit layout">'
            + `<header><span class="ttl"><span class="lbl">Edit layout · this world</span><b>${pEsc(d.name || 'New room')}</b></span></header>`
            + `<p class="rpgc-note"><b>For this world, in every chat.</b> ${touch ? 'Tap a room on the plan, or pick it here.' : 'Select a room on the plan, or pick it here.'}</p>`
            + (d.chatMove ? `<p class="rpgc-status rpgc-plan2-chatmove">${pEsc(`This chat has moved ${d.name} to ${d.chatMove}. Saving puts the world’s layout in its place.`)}</p>` : '')
            + `<div class="grid">${sel('room', 'Room', d.id, roomOpts)}`
            + `<label class="fld wide"><span>Name</span><input type="text" value="${pEsc(d.name)}" data-t4f="name" autocomplete="off" required maxlength="${PLAN_KEEP.name}" pattern=".*\\S.*"></label>`
            + num('w', 'Width', d.w, true) + num('l', 'Length', d.l, true) + num('h', 'Height', d.h, true) + num('x', 'From the left', d.x, false) + num('y', 'From the top', d.y, false)
            + sel('z', 'Floor', d.z, (mp ? mp.floors : []).map(f => [f.z, f.name])) + '</div>'
            + `<fieldset class="rpgc-plan2-ops"><legend>Doors</legend><ul class="rpgc-list">${d.doors.map((x, i) => `<li>${wall(x.dir, `Door ${i + 1}: wall`, 'door-dir', i)}${to(x.to, `Door ${i + 1}: leads to`, i)}${rm('door', i)}</li>`).join('')}</ul>`
            + `<button type="button" class="rpgc-btn" data-t4act="add-door"${d.doors.length >= PLAN_KEEP.ops ? ' disabled' : ''}>Add a door</button></fieldset>`
            + `<fieldset class="rpgc-plan2-ops"><legend>Windows</legend><ul class="rpgc-list">${d.windows.map((x, i) => `<li>${wall(x.side, `Window ${i + 1}: wall`, 'win-side', i)}${rm('window', i)}</li>`).join('')}</ul>`
            + `<button type="button" class="rpgc-btn" data-t4act="add-window"${d.windows.length >= PLAN_KEEP.ops ? ' disabled' : ''}>Add a window</button></fieldset>`
            + '<div class="acts"><button type="button" class="rpgc-btn primary" data-t4act="edit-save">Save</button><button type="button" class="rpgc-btn" data-t4act="edit-cancel">Cancel</button>'
            + (d.added ? '<button type="button" class="rpgc-btn danger" data-t4act="edit-remove">Remove this room</button>' : '<button type="button" class="rpgc-btn" data-t4act="edit-reset">Use the story’s layout</button>') + '</div></section>';
    }
    // What Save sends (mapbank_edit layout): the typed fields that differ from the room now, over its other values (a box is sent
    // whole); a room being added sends them all. v = planDraftView of the draft.
    function planEditSet(P, d, v) {
        const t = d.added ? { name: 1, x: 1, z: 1, h: 1, doors: 1, windows: 1 } : planDraftChanges(P, d), set = {}, n = (k) => planTenth(v[k]);
        if ('name' in t) set.name = String(v.name).trim();
        if (['x', 'y', 'w', 'l'].some(k => k in t)) set.box = [n('x'), n('y'), planTenth(n('x') + n('w')), planTenth(n('y') + n('l'))];
        if ('z' in t) set.z = Number(v.z);
        if ('h' in t) set.h = n('h');
        if ('doors' in t) set.doors = v.doors;
        if ('windows' in t) set.windows = v.windows;
        return set;
    }
    /**
     * After the plan is in the page, and whenever its box changes size (a zoom, a narrower card): a whole floor fitted into a phone's card
     * draws at about half size, so the people's discs are scaled up to at least 16 px across and the pin to 16 px, never down, and the pin stays off the room's name; a zoom
     * just chosen scrolls the plan to the room you are in. Run by a ResizeObserver: once the box has its size, and again on a resize.
     */
    function planScaleMarks(box) {
        const svg = box.querySelector('svg');
        const vb = svg && svg.viewBox && svg.viewBox.baseVal, w = svg ? svg.getBoundingClientRect().width : 0;
        if (!vb || !vb.width || !w) return;
        const k = w / vb.width;                                       // screen px per drawing unit
        const grow = (g, cx, cy, r) => { const s = Math.max(1, 8 / (r * k)); if (s > 1) g.setAttribute('transform', `translate(${cx} ${cy}) scale(${s.toFixed(3)}) translate(${-cx} ${-cy})`); else g.removeAttribute('transform'); };
        for (const g of svg.querySelectorAll('.pw2')) { const d = g.querySelector('.disc'); grow(g, +d.getAttribute('cx'), +d.getAttribute('cy'), +d.getAttribute('r')); }
        const t = svg.querySelector('.phere');
        if (t) {
            // the pin steps to the left of the room's name when the name is as wide as the room, however large the pin has to be here
            const cx = +t.dataset.cx, cy = +t.dataset.cy, s = Math.max(1, 8 / (5 * k)), name = svg.querySelector('.proom.here > text:not(.pstair)'), b = name && name.getBBox();
            const left = b && b.width && b.y < cy + 5 * s && b.y + b.height > cy - 5 * s ? Math.min(0, b.x - 1 / k - 5.5 * s - cx) : 0;
            t.setAttribute('transform', `translate(${(cx + left).toFixed(2)} ${cy}) scale(${s.toFixed(3)}) translate(${-cx} ${-cy})`);
        }
        if (box.dataset.t4scroll) {
            delete box.dataset.t4scroll;
            const here = box.querySelector('.proom.here rect');
            if (here) { const a = here.getBoundingClientRect(), b = box.getBoundingClientRect(); box.scrollLeft += a.left + a.width / 2 - (b.left + b.width / 2); box.scrollTop += a.top + a.height / 2 - (b.top + b.height / 2); }
        }
    }
    let planRO = null;
    function planObserve(box) {
        if (typeof ResizeObserver === 'undefined') return;
        if (!planRO) planRO = new ResizeObserver((list) => { for (const e of list) if (e.target.isConnected) planScaleMarks(e.target); else planRO.unobserve(e.target); });
        planRO.observe(box);
    }
    /** The card's own acts (C4) on a click; the shared ones go to 035 trustAct. True when the click was one of them. */
    function planAct(P, F, btn) {
        const act = btn.dataset.t4act, ed = planMine(state.planEdit);
        const roomOf = (id, map) => P.rooms.find(r => r.id === id && r.map === map) || null;
        const warnOf = () => ((state.hms.warn && state.hms.warn.rooms) || []).find(x => `room:${x.key}` === btn.dataset.t4key);
        switch (act) {
            case 'zoom-in': case 'zoom-out': case 'zoom-fit': {
                const i = PLAN_ZOOMS.indexOf(PLAN_ZOOMS.includes(state.planZoom) ? state.planZoom : 100);
                state.planZoom = act === 'zoom-fit' ? 100 : PLAN_ZOOMS[Math.max(0, Math.min(PLAN_ZOOMS.length - 1, i + (act === 'zoom-in' ? 1 : -1)))];
                state.planZoomGo = state.planZoom > 100;
                break;
            }
            case 'edit': {
                if (ed) { state.planEdit = null; break; }
                const r = (F && roomOf(state.planSel, F.map)) || (P.here && F && P.here.map === F.map ? roomOf(P.here.id, P.here.map) : null) || (F && planRoomsOf(P, F.map, F.z).find(x => x.box));
                if (r) { state.planEdit = { chatId: state.chatId, draft: planDraftOf(P, r) }; trustSet('plans', null); }
                break;
            }
            case 'find': {
                const n = btn.dataset.t4who, cur = planMine(state.planFind);
                state.planFind = cur && cur.name === n ? null : { chatId: state.chatId, name: n };
                break;
            }
            case 'door': {
                const t = P.rooms.find(x => x.id === btn.dataset.t4to && x.map === btn.dataset.t4map);
                if (!t) return true;
                state.planSel = t.id; state.planFloor = `${t.map}|${t.z}`;
                break;
            }
            case 'move-room': {
                const r = P.rooms.find(x => x.id === btn.dataset.t4room && (!F || x.map === F.map));
                if (r) trustSet('plans', { what: 'move', id: 'room-' + r.id }, '.rpgc-movepick [aria-checked="true"]');
                break;
            }
            case 'room-floor': {                    // the floor warning's Move to {floor}: this chat's move (C3), then the Moved line
                const w = warnOf(), r = w && roomOf(w.id, w.map);
                if (!r) return true;
                const it = planMoveIt(P, r);
                sendMove('room', it.key, w.z, r.z);
                trustSet('plans', { what: 'moved', id: it.id, moved: { name: r.name, to: it.label(w.z), from: it.label(r.z), kind: 'room', key: it.key } }, '.rpgc-moved .rpgc-btn');
                break;
            }
            case 'add-room': {                      // the lost warning's Add to the plan: Edit layout, a new room of that name on the floor looked at
                const w = warnOf(), map = F ? F.map : (P.maps[0] && P.maps[0].id);
                if (!w || !map) return true;
                const on = planRoomsOf(P, map, F ? F.z : 0).filter(r => r.box);
                const x = on.length ? Math.ceil(Math.max(...on.map(r => r.box[2]))) + 2 : 0, y = on.length ? Math.floor(Math.min(...on.map(r => r.box[1]))) : 0;
                const d = { id: w.key, map, name: w.name, x, y, w: 8, l: 8, h: 4, z: F ? F.z : 0, doors: [], windows: [], added: true, chatMove: null };
                state.planEdit = { chatId: state.chatId, draft: planDraftOf(P, d, d) };
                state.planView = 'plan'; state.mapAt = { step: 'house', map };
                trustSet('plans', null);
                break;
            }
            case 'add-door': { const L = ed && planDraftList(P, ed.draft, 'doors'); if (L && L.length < PLAN_KEEP.ops) L.push({ dir: 'N', to: 'outside' }); break; }
            case 'add-window': { const L = ed && planDraftList(P, ed.draft, 'windows'); if (L && L.length < PLAN_KEEP.ops) L.push({ side: 'N' }); break; }
            case 'rm-door': if (ed) planDraftList(P, ed.draft, 'doors').splice(Number(btn.dataset.t4i), 1); break;
            case 'rm-window': if (ed) planDraftList(P, ed.draft, 'windows').splice(Number(btn.dataset.t4i), 1); break;
            case 'edit-cancel': if (ed) planDraftDrop(ed.draft); state.planEdit = null; break;
            case 'edit-save': {
                if (!ed) break;
                // the fields' own rules (a name, sizes above 0): the browser says what is wrong, in its own words, at the field
                const sec = btn.closest('.rpgc-plan2-edit'), bad = sec && [...sec.querySelectorAll('input')].find(i => !i.checkValidity());
                if (bad) { bad.reportValidity(); return true; }
                const d = ed.draft, v = planDraftView(P, d), set = v ? planEditSet(P, d, v) : {};
                // sent: the draft stays until the plan shows the edit (planParts); a refused Save keeps it, and the status line says why
                if (Object.keys(set).length) { send({ type: 'mapbank_edit', chatId: state.chatId, op: 'layout', map: d.map, room: d.id, set, ...(d.added ? { added: true } : {}) }); d.sent = true; }
                else planDraftDrop(d);
                state.planEdit = null; state.planSel = d.id;
                break;
            }
            case 'edit-reset': case 'edit-remove':
                if (ed) { send({ type: 'mapbank_edit', chatId: state.chatId, op: 'layoutReset', map: ed.draft.map, room: ed.draft.id }); planDraftDrop(ed.draft); }
                state.planEdit = null;
                break;
            default: return false;
        }
        render();
        return true;
    }
    // a door or window list to change: the draft takes the room's own the first time (a copy), then keeps its own
    function planDraftList(P, d, k) {
        if (!d.typed[k]) { const v = planDraftView(P, d); d.typed[k] = ((v && v[k]) || []).map(x => ({ ...x })); }
        return d.typed[k];
    }
    // Edit layout's fields: the draft takes what is typed (no repaint); the Room and Floor choices draw the editor again
    function planEditField(P, el) {
        const ed = planMine(state.planEdit), f = el && el.dataset && el.dataset.t4f;
        if (!ed || !f) return;
        const d = ed.draft, i = Number(el.dataset.t4i);
        if (f === 'room') { const r = P.rooms.find(x => x.id === el.value && x.map === d.map); if (r) { ed.draft = planDraftOf(P, r); state.planSel = r.id; render(); } return; }
        if (f === 'name' || PLAN_NUMS.includes(f)) d.typed[f] = el.value;
        else if (f === 'z') { d.typed.z = Number(el.value); render(); }
        else if (f === 'door-dir' || f === 'door-to') { const L = planDraftList(P, d, 'doors'); if (L[i]) L[i][f === 'door-dir' ? 'dir' : 'to'] = el.value; }
        else if (f === 'win-side') { const L = planDraftList(P, d, 'windows'); if (L[i]) L[i].side = el.value; }
    }
    const planData = () => { const P = state.hms && state.hms.plans; return P && Array.isArray(P.rooms) ? P : null; };
    /**
     * The floor plan for the Map card (142). view: 'room' (the room you are in), 'plan', '3d', or 'none' for the warnings alone; look: the building looked at; home: the book's card of the house takes the room card's place.
     * Gives { P, F (the floor looked at), here, sel (the room chosen), warns, floors, edit, tools, box (the drawing), ground (what to draw under it), under, side }.
     */
    function planParts(view, home, look) {
        const P = planData();
        if (planRO) planRO.disconnect();                // the boxes of the last draw are gone or drawn again (observed again below)
        const here = P.here ? P.rooms.find(r => r.id === P.here.id && r.map === P.here.map) || null : null;
        // the floor shown: the one you chose, the one you are on, the one the bot's block names, or the first
        const floors = P.maps.flatMap(m => m.floors.map(f => ({ key: `${m.id}|${f.z}`, map: m.id, z: f.z, label: `${P.maps.length > 1 ? m.name + ' · ' : ''}${f.name}` })));
        const other = view !== 'room' && look && !(here && here.map === look) ? floors.find(f => f.map === look && f.z === 0) || floors.find(f => f.map === look) : null;
        const fk = view !== 'room' && floors.some(f => f.key === state.planFloor) ? state.planFloor
            : other ? other.key : here ? `${here.map}|${here.z}` : P.active && floors.some(f => f.key === `${P.active.map}|${P.active.z}`) ? `${P.active.map}|${P.active.z}` : (floors[0] && floors[0].key);
        const F = floors.find(f => f.key === fk) || null;
        let ed = view === 'plan' ? planMine(state.planEdit) : null;
        // the room under edit left the plan (a swipe, a deleted reply) and is not one being added: the editor closes
        if (ed && !ed.draft.added && !P.rooms.some(r => r.id === ed.draft.id && r.map === ed.draft.map)) { planDraftDrop(ed.draft); state.planEdit = null; ed = null; }
        // a saved draft goes once the plan shows its room with the typed fields (a refused Save leaves it for the next Edit layout)
        const DR = planMine(state.planDrafts);
        if (DR) for (const d of Object.values(DR.list)) if (d.sent && (!ed || ed.draft !== d) && P.rooms.some(r => r.id === d.id && r.map === d.map) && !Object.keys(planDraftChanges(P, d)).length) planDraftDrop(d);
        const pick = (e) => {
            // a person's disc is drawn over the rooms: a tap on it picks the room under it
            const disc = e.target.closest && e.target.closest('.pw2');
            const under = disc && typeof e.clientX === 'number' && document.elementsFromPoint ? document.elementsFromPoint(e.clientX, e.clientY).find(x => !disc.contains(x) && x.closest && x.closest('[data-room]')) : null;
            const g = under ? under.closest('[data-room]') : e.target.closest && e.target.closest('[data-room]'); if (!g) return;
            state.planSel = g.getAttribute('data-room'); if (g.getAttribute('data-z') !== null && F) state.planFloor = `${F.map}|${g.getAttribute('data-z')}`;
            state.atlasSel = null;                                              // the room's card again, when the house's stood in its place
            const r = ed && P.rooms.find(x => x.id === state.planSel && x.map === ed.draft.map);
            if (r) ed.draft = planDraftOf(P, r);                                // a room picked on the plan is the one Edit layout edits
            render();
        };
        const onKey = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('[data-room]')) { e.preventDefault(); pick(e); } };
        // one click handler for every part drawn from markup: the card's acts first, then the shared ones (035)
        const onClick = (e) => {
            const btn = e.target.closest && e.target.closest('[data-t4act], [data-t4src]');
            if (!btn) return;
            if (btn.dataset.t4act && planAct(P, F, btn)) return;
            const open = trustGet('plans'), id = open ? String(open.id || '').replace(/^room-/, '') : '';
            const r = id ? (F && P.rooms.find(x => x.id === id && x.map === F.map)) || P.rooms.find(x => x.id === id) : null;
            trustAct('plans', btn, r ? planMoveIt(P, r) : null);
        };
        const wire = (els) => {
            for (const el of els) {
                el.addEventListener('click', onClick);
                el.addEventListener('input', (e) => { if (e.target.tagName === 'INPUT') planEditField(P, e.target); });
                el.addEventListener('change', (e) => { if (e.target.tagName === 'SELECT') planEditField(P, e.target); });
            }
            return els;
        };
        const card = (r) => (r ? wire(planEls(planDetail(P, r))) : null);
        const touch = planTouch();
        // C1: the warnings, at the top of the card's body, on every step
        const rows = (state.hms.warn && state.hms.warn.rooms) || [];
        const warns = rows.map(w => warnHtml(w.type === 'floor'
            ? { key: `room:${w.key}`, level: 'warning', head: `${w.name}: the HUD says ${w.hudFloor}, the floor plan says ${w.planFloor}.`,
                acts: [{ act: 'room-floor', label: `Move to ${w.hudFloor}`, aria: `Move ${w.name} to ${w.hudFloor}`, primary: true }, { act: 'dismiss', label: 'Dismiss', aria: `Dismiss the note about ${w.name}` }] }
            : { key: `room:${w.key}`, level: 'warning', head: `${w.name} is not on the floor plan, but the HUD puts you there.`, body: 'Add it with Edit layout, or dismiss this if the plan does not need it.',
                acts: [{ act: 'add-room', label: 'Add to the plan', aria: `Add ${w.name} to the floor plan`, primary: true }, { act: 'dismiss', label: 'Dismiss', aria: `Dismiss the note about ${w.name}` }] })).join('');
        const out = { P, F, here, sel: null, warns: warns ? wire(planEls(warns)) : null, floors: null, edit: null, tools: null, box: null, ground: null, under: [], side: [] };
        if (view === 'none') return out;
        if (view === 'room') {
            // a place the plan has no room for is the warning's (C1) while it is shown
            if (!here) {
                if (!(P.lost && rows.some(w => w.type === 'lost'))) out.under.push(h('p', { class: 'rpgc-note' }, P.place ? `The HUD says ${P.place}. The plan has no room by that name yet${P.owner === 'bot' ? '' : '; the model adds it when it is next asked'}.` : 'No room yet.'));
                return out;
            }
            const keys = [], pic = planRoomSvg(P, here, keys);
            if (pic) {
                out.box = h('div', { class: 'rpgc-plan' });
                out.box.innerHTML = pic;
                planObserve(out.box);
                out.under.push(planKeyEl(keys));
                out.ground = planGroundRoom(P, here);
            }
            out.side.push(card(here));
            out.sel = here;
            return out;
        }
        if (!F) return out;
        const sel = state.planSel && P.rooms.some(r => r.id === state.planSel && r.map === F.map) ? state.planSel : (here && here.map === F.map ? here.id : null);
        if (floors.filter(f => f.map === F.map).length > 1 || P.maps.length > 1) {
            out.floors = h('div', { class: 'rpgc-row rpgc-filters', role: 'group', 'aria-label': 'Floor' }, floors.map(f => h('button', { class: 'rpgc-btn' + (f.key === fk ? ' primary' : ''), 'data-mk': `floor ${f.key}`, 'aria-pressed': f.key === fk ? 'true' : 'false', onclick: () => { state.planFloor = f.key; state.planSel = null; render(); } }, f.label)));
        }
        const keys = [], unplaced = planRoomsOf(P, F.map, F.z).filter(r => !r.box);
        const unplacedEl = unplaced.length ? h('p', { class: 'rpgc-note' }, `Known here without a size yet: ${unplaced.map(r => r.name).join(', ')}.`) : null;
        if (view === '3d') {
            out.box = h('div', { class: 'rpgc-plan iso', onclick: pick, onkeydown: onKey });
            out.box.innerHTML = planIsoSvg(P, F.map, F.z, sel, keys);
            if (!out.box.innerHTML) out.box.appendChild(h('p', { class: 'rpgc-note' }, 'No room on this floor has a size yet.'));
            out.sel = (sel && P.rooms.find(r => r.id === sel && r.map === F.map)) || null;
            out.under.push(planKeyEl(keys), h('div', { class: 'rpgc-plan-key rpgc-note' }, h('span', { class: 'k in' }), 'entered ', h('span', { class: 'k seen' }), 'seen ', h('span', { class: 'k here' }), 'you are here ', h('span', null, '↕ stairs between floors')), unplacedEl);
            if (!home) out.side.push(card(out.sel));
            return out;
        }
        // the plan: the drawing with its tools; its key, the legend and the floor's size under it; the room card (or Edit layout) and the people beside it
        const zoom = PLAN_ZOOMS.includes(state.planZoom) ? state.planZoom : 100;
        const ppl = planPeople(P, F.map), find = planMine(state.planFind);
        const svg = planFloorSvg(P, F.map, F.z, ed ? ed.draft.id : sel, keys, { people: ppl, find: find && find.name });
        const canvas = planEls(`<div class="rpgc-plan rpgc-plan2-canvas${zoom !== 100 ? ' zoomed' : ''}" tabindex="0" role="region" aria-label="${pEsc(`Floor plan, ${zoom}%`)}"><div class="pz" style="width:${zoom}%">${svg}</div></div>`)[0];
        if (!svg) canvas.replaceChildren(h('p', { class: 'rpgc-note' }, 'No room on this floor has a size yet.'));
        canvas.addEventListener('click', pick); canvas.addEventListener('keydown', onKey);
        if (state.planZoomGo) { canvas.dataset.t4scroll = '1'; state.planZoomGo = false; }
        planObserve(canvas);
        const on = planRoomsOf(P, F.map, F.z).filter(r => r.box);
        const ext = on.length ? [Math.max(...on.map(r => r.box[2])) - Math.min(...on.map(r => r.box[0])), Math.max(...on.map(r => r.box[3])) - Math.min(...on.map(r => r.box[1]))] : null;
        const foot = ext ? `<p class="rpgc-note rpgc-plan2-foot">${pEsc(`${on.length} rooms on this floor · ${ext[0]} × ${ext[1]} m`)}${P.edited ? ` · <span class="rpgc-chip">${hudIcon('src-you', 16)}Layout changed by you</span>` : ''}</p>` : '';
        out.sel = P.rooms.find(r => r.id === (sel || (here && here.id)) && r.map === F.map) || null;
        out.box = canvas;
        out.ground = svg ? planGroundFloor(P, F.map, F.z) : null;
        out.edit = wire(planEls(planEditBtnHtml(!!ed)));
        out.tools = wire(planEls(planToolsHtml(zoom)));
        out.under.push(planKeyEl(keys), planEls(planLegendHtml(touch) + foot), unplacedEl);
        if (ed) out.side.push(wire(planEls(planEditHtml(P, planDraftView(P, ed.draft), F.z, touch))));
        else if (!home) out.side.push(card(out.sel));
        if (ppl.length) out.side.push(wire(planEls(planPeopleHtml(ppl, find && find.name, touch))));
        return out;
    }
    // ── what is drawn under a plan (018 scenes.plan): the rooms in metres, their things where planThingSpots puts them, doors and windows ──
    function planGroundOf(P, rooms, view) {
        const windows = [], doors = [], had = new Set();
        const list = rooms.map(r => {
            const [x1, y1, x2, y2] = r.box, W = x2 - x1, L = y2 - y1, things = [];
            for (const t of planThingSpots(r.things || [], W, L)) {
                if (t.kind !== 'window') things.push([t.kind, x1 + t.x, y1 + t.y, t.w, t.l]);
                else if (t.side === 'N' || t.side === 'S') windows.push([x1 + t.at, t.side === 'N' ? y1 : y2, x1 + t.at + t.len, t.side === 'N' ? y1 : y2]);
                else windows.push([t.side === 'W' ? x1 : x2, y1 + t.at, t.side === 'W' ? x1 : x2, y1 + t.at + t.len]);
            }
            for (const d of r.doors || []) {
                if (!['N', 'S', 'E', 'W'].includes(d.dir) || typeof d.x !== 'number' || typeof d.y !== 'number' || had.has(`${d.x},${d.y}`)) continue;
                had.add(`${d.x},${d.y}`);
                doors.push([d.x, d.y, d.dir === 'E' || d.dir === 'W' ? 1 : 0]);
            }
            return { name: r.name, box: r.box, has: r.has || '', things };
        });
        return { job: { kind: 'plan', rooms: list, doors, windows }, view };
    }
    /** A whole floor. view: the metres its drawing shows, as planFloorSvg measures them. */
    function planGroundFloor(P, map, z) {
        const rooms = planRoomsOf(P, map, z).filter(r => r.box), m = 4;
        const x1 = Math.min(...rooms.map(r => r.box[0])) - m, y1 = Math.min(...rooms.map(r => r.box[1])) - m, x2 = Math.max(...rooms.map(r => r.box[2])) + m, y2 = Math.max(...rooms.map(r => r.box[3])) + m;
        return planGroundOf(P, rooms, { x: (x1 + x2) / 2, y: (y1 + y2) / 2, w: x2 - x1, h: y2 - y1 });
    }
    /** One room, with what lies round it when the plan knows; as planRoomSvg measures it (a margin of 14 of its units, a metre being 4 to 16 of them). */
    function planGroundRoom(P, r) {
        const [W, L] = planWL(r), pad = 28 / Math.max(4, Math.min(16, 220 / Math.max(W, L)));
        const rooms = r.box ? planRoomsOf(P, r.map, r.z).filter(q => q.box) : [{ ...r, box: [0, 0, W, L] }], b = r.box || [0, 0, W, L];
        return planGroundOf(P, rooms, { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, w: W + pad, h: L + pad });
    }
    /** Edit layout's field being typed in when the panel is drawn again: its successor gets the focus and the caret back. Call before the draw; the answer after it, with the card. */
    function planTyping() {
        const fa = document.activeElement;
        const typing = fa && fa.closest && fa.closest('.rpgc-plan2-edit') && fa.dataset && fa.dataset.t4f
            ? { f: fa.dataset.t4f, i: fa.dataset.t4i || '', ...(() => { try { return { s: fa.selectionStart, e: fa.selectionEnd }; } catch { return {}; } })() } : null;
        return (sec) => {
            if (typing) queueMicrotask(() => {                 // once the panel is in the page
                const el = sec.querySelector(`.rpgc-plan2-edit [data-t4f="${typing.f}"]${typing.i !== '' ? `[data-t4i="${typing.i}"]` : ''}`);
                if (!el || !el.isConnected || el === document.activeElement) return;
                el.focus({ preventScroll: true });
                try { if (typeof typing.s === 'number') el.setSelectionRange(typing.s, typing.e); } catch { /* a number field has no caret to set */ }
            });
        };
    }

    // What you carry beyond the HUD: what the bot assumes (standard issue) and what the story handed you.
    function renderCarried(y) {
        const out = [];
        const carried = Array.isArray(y.carried) ? y.carried : [];
        if (y.standard && y.standard.items && y.standard.items.length) {
            out.push(h('div', { class: 'rpgc-row', title: y.standard.note || '' }, h('span', { class: 'lbl' }, 'Standard issue'),
                h('span', { class: 'rpgc-chips' }, y.standard.items.map(n => h('span', { class: 'rpgc-chip' }, n)))));
        }
        out.push(h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Carried'),
            carried.length ? h('span', { class: 'rpgc-chips' }, carried.map(it => h('span', { class: 'rpgc-chip', title: it.from === 'you' ? 'Added by you' : 'Handed over in the story' }, it.name, ' ',
                h('button', { class: 'rpgc-mini', 'aria-label': `Remove ${it.name}`, title: 'Not carried any more', onclick: () => send({ type: 'pocket', chatId: state.chatId, op: 'remove', key: it.key }) }, '\u2715'))))
                : h('span', { class: 'rpgc-note' }, 'Nothing yet. Things you are handed in the story land here.')));
        const inp = h('input', { type: 'text', placeholder: 'Add something you carry', 'aria-label': 'Add something you carry' });
        const add = () => { const v = inp.value.trim(); if (!v) return; inp.value = ''; send({ type: 'pocket', chatId: state.chatId, op: 'add', name: v }); };
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
        out.push(h('div', { class: 'rpgc-row' }, inp, h('button', { class: 'rpgc-mini', onclick: add }, 'Add')));
        return out;
    }

    function renderMagic() {
        const m = magicOf();
        const c = sysCfg().magic || {};
        if (!m || c.enabled === false) return null;
        const card = 'magic', open = trustGet(card), replyN = state.hms.replyN;
        const out = [];
        // C1: a magic line that dropped with no cause the story gave (the HUD card's guard row keeps its own words)
        for (const w of (state.hms.warn && state.hms.warn.magic) || []) {
            const box = document.createElement('template');
            box.innerHTML = warnHtml({ key: `magic:${w.key}`, level: 'warning', head: 'A magic line is gone, and nothing in the story ended it.', line: w.text,
                body: w.carrier ? 'It carries its lorebook entry: until it is back, what that entry holds is dark. Restore puts it back in the last reply.' : 'Restore puts it back in the last reply. Dismiss it if it ended in the story.',
                acts: [{ act: 'restore', label: 'Restore', aria: `Restore ${w.text}`, primary: true }, { act: 'dismiss', label: 'Dismiss', aria: `Dismiss: ${w.text} ended` }] });
            out.push(...box.content.childNodes);
        }
        for (const v of m.pools) out.push(h('div', { class: 'rpgc-vital ' + v.level }, h('div', { class: 'head' }, h('span', { class: 'lbl' }, v.label), h('span', { class: 'num' }, `${fmtNum(v.cur)} / ${fmtNum(v.max)}`)), levelBar(v.pct, v.level)));
        for (const v of m.meters) out.push(h('div', { class: 'rpgc-vital ' + v.level }, h('div', { class: 'head' }, h('span', { class: 'lbl' }, v.label), h('span', { class: 'num' }, `${fmtNum(v.pct)}%`), v.stage ? h('span', { class: 'stage' }, v.stage) : null), levelBar(v.pct, v.level)));
        for (const g of m.arts) out.push(h('div', { class: 'rpgc-abil' }, h('h4', null, g.category), h('div', { class: 'rpgc-chips' }, g.items.map(it => h('span', { class: 'rpgc-chip abil' }, it.label ? h('em', null, it.label + ': ') : null, it.name, it.level ? h('span', { class: 'lv' }, ` Lv ${it.level}`) : null, it.state ? h('span', { class: 'st' }, ` (${it.state})`) : null)))));
        for (const cd of m.cooldowns) out.push(h('p', { class: 'rpgc-note' }, '\u23F3 ' + cd));
        if (m.spellbook.length) {
            // C2: a spell's name opens where it came from (the story text, and the reply that named it first)
            const sids = idsOf('spell', m.spellbook.map(sp => sp.name));
            const rows = m.spellbook.map((sp, i) => ({ id: `spell_${sids[i]}`, sp }));
            const chips = rows.map(({ id, sp }) => `<button class="rpgc-chip abil rpgc-srcchip${open && open.id === id ? ' on' : ''}" ${srcBtnAttrs({ id, name: sp.name }, !!open && open.id === id)} title="${pEsc([sp.note, sp.from === 'fight' ? 'seen in a fight' : 'seen in the story', sp.seen > 1 ? `${sp.seen} times` : null].filter(Boolean).join(' \u00B7 '))}">${pEsc(sp.name)}${sp.cost ? `<span class="st">${pEsc(` ${sp.cost}`)}</span>` : ''}</button>`).join('');
            const mine = open && open.what === 'src' && rows.find(r => r.id === open.id);
            const box = h('div', { class: 'rpgc-abil' });
            box.innerHTML = `<h4>${pEsc(`Spellbook (${m.spellbook.length})`)}</h4><div class="rpgc-chips">${chips}</div>${mine ? srcPopHtml({ id: mine.id, name: mine.sp.name }, mine.sp.prov, { replyN, previewOpen: !!open.preview }) : ''}`;
            out.push(box);
        }
        if (m.powers && m.powers.items.some(x => x.family !== 'grade' || x.entries.length)) out.push(renderPowers(m.powers, m));
        if (m.spirits) out.push(renderSpirits(m.spirits));
        const L = c.spellList === false ? null : m.spells;
        if (L) out.push(renderSpellList(L));
        const sp = m.spirits && m.spirits.contracts.length ? `${m.spirits.contracts.length} spirit${m.spirits.contracts.length === 1 ? '' : 's'}` : null;
        const pwn = m.powers ? m.powers.items.filter(x => x.family !== 'grade' || x.entries.length).length : 0;
        const pw = pwn ? `${pwn} power${pwn === 1 ? '' : 's'}` : null;
        const sec = section('magic', 'Magic', state.open, [L ? `${L.counts.known} known \u00B7 ${L.total} listed` : m.spellbook.length ? `${m.spellbook.length} spells` : null, pw, sp].filter(Boolean).join(' \u00B7 ') || null, ...out);
        sec.addEventListener('click', (ev) => {
            const btn = ev.target && ev.target.closest ? ev.target.closest('button[data-t4act], button[data-t4src]') : null;
            if (!btn || !sec.contains(btn)) return;
            trustAct(card, btn);                                  // a spell only opens its source; Restore and Dismiss are the warning's
        });
        trustAfter(sec, card);
        return sec;
    }

