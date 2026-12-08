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
    function planWhoDot(p, x, y, u) {
        const me = /^(you|me)$/i.test(p.name) || (state.userName && p.name.toLowerCase() === String(state.userName).toLowerCase());
        return `<g class="pw${me ? ' me' : ''}"><title>${pEsc(p.name)}${p.st ? ' ' + pEsc(p.st) : ''}</title><circle cx="${x}" cy="${y}" r="${u * 0.55}"/><text x="${x}" y="${y + u * 0.22}" font-size="${u * 0.62}">${pEsc((me ? 'You' : p.name).charAt(0))}</text>${p.st ? `<text x="${x + u * 0.55}" y="${y - u * 0.45}" font-size="${u * 0.8}">${pEsc(firstGlyph(p.st))}</text>` : ''}</g>`;
    }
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
    /** One room by itself, from its size: its doors on their walls and the people in it. */
    function planRoomSvg(P, r, keys = []) {
        const W = r.box ? r.box[2] - r.box[0] : r.w, L = r.box ? r.box[3] - r.box[1] : r.l;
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
        for (const p of r.who || []) if (p.x !== null && p.y !== null && p.x !== undefined) s += planWhoDot(p, pad + Math.max(0.5, Math.min(W - 0.5, p.x)) * u, pad + Math.max(0.5, Math.min(L - 0.5, p.y)) * u, u);
        return s + '</svg>';
    }
    /** A floor: every room with a box, the doors, the ways between rooms (the "roads"), the way out, the people. */
    function planFloorSvg(P, map, z, sel, keys = []) {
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
        for (const r of rooms) for (const p of r.who || []) if (p.x !== null && p.x !== undefined && p.y !== null)
            s += planWhoDot(p, Number(X(r.box[0] + Math.max(0.5, Math.min(r.box[2] - r.box[0] - 0.5, p.x)))), Number(Y(r.box[1] + Math.max(0.5, Math.min(r.box[3] - r.box[1] - 0.5, p.y)))), u);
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
    function planDetail(P, r) {
        if (!r) return null;
        const size = r.box || (r.w && r.l) ? `${r.box ? r.box[2] - r.box[0] : r.w} × ${r.box ? r.box[3] - r.box[1] : r.l} m${r.h ? `, ${r.h} m high` : ''}` : null;
        const mp = P.maps.find(m => m.id === r.map);
        const fl = mp && mp.floors.find(f => f.z === r.z);
        return h('div', { class: 'rpgc-plan-det' },
            h('div', { class: 'rpgc-atlas-head' }, h('b', null, (P.here && P.here.id === r.id && P.here.map === r.map ? '📍 ' : ''), r.name),
                size ? h('span', { class: 'rpgc-chip' }, size) : null, fl ? h('span', { class: 'rpgc-chip' }, fl.name) : null,
                mp && mp.id !== '_' ? h('span', { class: 'rpgc-chip' }, mp.name) : null, r.entered ? null : h('span', { class: 'rpgc-chip', title: 'Seen or heard of, not entered yet' }, 'not entered')),
            r.has ? h('p', null, r.has) : null,
            (r.things || []).length ? h('div', { class: 'rpgc-chips' }, h('span', { class: 'k' }, 'In it'), ...Object.entries(r.things.reduce((m, t) => { const k = t.kind === 'thing' ? (t.label || 'thing') : t.kind; m[k] = (m[k] || 0) + 1; return m; }, {})).map(([k, n]) => h('span', { class: 'rpgc-chip' }, n > 1 ? `${k} \u00D7${n}` : k))) : null,
            r.sizeFrom === 'lorebook' ? h('p', { class: 'rpgc-note' }, 'Its size is the lorebook\u2019s.') : null,
            r.whoFrom === 'room map' ? h('p', { class: 'rpgc-note' }, 'Who stands where comes from the room map, every reply.') : null,
            (r.doors || []).length ? h('div', { class: 'rpgc-plan-doors' }, h('span', { class: 'k' }, 'Ways out'),
                ...r.doors.map(d => h('button', { class: 'rpgc-chip rpgc-plan-door', title: 'Show that room', onclick: () => { const t = P.rooms.find(x => x.id === d.to && x.map === r.map); if (t) { state.planSel = t.id; state.planFloor = `${t.map}|${t.z}`; render(); } } },
                    `${{ N: '↑ N', S: '↓ S', E: '→ E', W: '← W', Up: '▲ Up', Down: '▼ Down', In: 'In', Out: 'Out' }[d.dir] || '•'} ${planNameOf(P, d.to)}`))) : null,
            (r.who || []).length ? h('div', { class: 'rpgc-chips' }, h('span', { class: 'k' }, 'Here now'), ...r.who.map(p => h('span', { class: 'rpgc-chip' }, p.name))) : null);
    }
    function renderPlans() {
        const P = state.hms && state.hms.plans;
        if (!P || !Array.isArray(P.rooms)) return null;
        const views = [['room', 'This room']].concat(P.boxes ? [['plan', 'Floor plan'], ['3d', '3D']] : []);
        let view = views.some(([k]) => k === state.planView) ? state.planView : (views.some(([k]) => k === P.tier) ? P.tier : 'room');
        const here = P.here ? P.rooms.find(r => r.id === P.here.id && r.map === P.here.map) : null;
        // the floor shown: the one you chose, the one you are on, the one the bot's block names, or the first
        const floors = P.maps.flatMap(m => m.floors.map(f => ({ key: `${m.id}|${f.z}`, map: m.id, z: f.z, label: `${P.maps.length > 1 ? m.name + ' · ' : ''}${f.name}` })));
        let fk = floors.some(f => f.key === state.planFloor) ? state.planFloor
            : here ? `${here.map}|${here.z}` : P.active && floors.some(f => f.key === `${P.active.map}|${P.active.z}`) ? `${P.active.map}|${P.active.z}` : (floors[0] && floors[0].key);
        const F = floors.find(f => f.key === fk) || null;
        const switcher = views.length > 1 ? h('div', { class: 'rpgc-row rpgc-filters', role: 'group', 'aria-label': 'Floor plan view' },
            views.map(([k, l]) => h('button', { class: 'rpgc-btn' + (k === view ? ' primary' : ''), 'aria-pressed': k === view ? 'true' : 'false', onclick: () => { state.planView = k; render(); } }, l))) : null;
        const pick = (e) => { const g = e.target.closest && e.target.closest('[data-room]'); if (!g) return; state.planSel = g.getAttribute('data-room'); if (g.getAttribute('data-z') !== null && F) state.planFloor = `${F.map}|${g.getAttribute('data-z')}`; render(); };
        const out = [switcher];
        if (view === 'room') {
            if (!here) out.push(h('p', { class: 'rpgc-note' }, P.lost ? `You are at ${P.lost}: not on the plan yet${P.owner === 'bot' ? '' : '. The story draws it on the next reply'}.` : P.place ? `The HUD says ${P.place}. The plan has no room by that name yet${P.owner === 'bot' ? '' : '; the model adds it when it is next asked'}.` : 'No room yet.'));
            else {
                const keys = [], pic = planRoomSvg(P, here, keys);
                if (pic) { const box = h('div', { class: 'rpgc-plan' }); box.innerHTML = pic; out.push(box, planKeyEl(keys)); }
                out.push(planDetail(P, here));
            }
        } else if (F) {
            const sel = state.planSel && P.rooms.some(r => r.id === state.planSel && r.map === F.map) ? state.planSel : (here && here.map === F.map ? here.id : null);
            const fsel = floors.filter(f => f.map === F.map).length > 1 || P.maps.length > 1
                ? h('div', { class: 'rpgc-row rpgc-filters', role: 'group', 'aria-label': 'Floor' }, floors.map(f => h('button', { class: 'rpgc-btn' + (f.key === fk ? ' primary' : ''), 'aria-pressed': f.key === fk ? 'true' : 'false', onclick: () => { state.planFloor = f.key; state.planSel = null; render(); } }, f.label))) : null;
            const box = h('div', { class: 'rpgc-plan' + (view === '3d' ? ' iso' : ''), onclick: pick, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } } });
            const keys = [];
            box.innerHTML = view === '3d' ? planIsoSvg(P, F.map, F.z, sel, keys) : planFloorSvg(P, F.map, F.z, sel, keys);
            if (!box.innerHTML) box.appendChild(h('p', { class: 'rpgc-note' }, 'No room on this floor has a size yet.'));
            const unplaced = planRoomsOf(P, F.map, F.z).filter(r => !r.box);
            out.push(fsel, box, planKeyEl(keys),
                h('div', { class: 'rpgc-plan-key rpgc-note' }, h('span', { class: 'k in' }), 'entered ', h('span', { class: 'k seen' }), 'seen ', h('span', { class: 'k here' }), 'you are here ',
                    view === 'plan' ? [h('span', { class: 'k way' }), 'way between rooms ', h('span', { class: 'k exit' }), 'way out'] : h('span', null, '↕ stairs between floors')),
                sel ? planDetail(P, P.rooms.find(r => r.id === sel && r.map === F.map)) : null,
                unplaced.length ? h('p', { class: 'rpgc-note' }, `Known here without a size yet: ${unplaced.map(r => r.name).join(', ')}.`) : null);
        }
        out.push(h('p', { class: 'rpgc-note rpgc-credit' }, P.owner === 'bot' ? 'Read from the bot’s own room atlas. ' : '', 'Floor plans after the room atlas of Ryah | Wireless.'));
        const n = P.rooms.length;
        return section('plans', 'Floor plan', state.open, here ? here.name : `${n} room${n === 1 ? '' : 's'}`, ...out);
    }
    function renderAtlas() {
        const info = state.hms && state.hms.atlas;
        if (!info || S()?.showAtlas === false) return null;
        if (info.pending) return section('atlas', 'Atlas', state.open, null, h('p', { class: 'rpgc-note' },
            'The bot\u2019s location book is not read for this chat yet. It is read when the bot answers, or when the panel is reopened. It needs the world book to be active in this chat.'));
        if (!info.count) return section('atlas', 'Atlas', state.open, null, h('p', { class: 'rpgc-note' },
            'The location book was read for this chat, but it has no places with a route (lines with →). Check that the world book with the location entries is active.'));
        const A =state.atlasData && state.atlasData.version === info.version ? state.atlasData : null;
        if (!A && !state.atlasReq && state.open.atlas !== false) { state.atlasReq = true; send({ type: 'atlas_get', chatId: state.chatId }); }
        const idx = state.atlasIndex || new Map();
        const hereId = info.here ? info.here.id : null;
        const onPath = new Set((info.trail || []).map(t => t.id));
        const trail = h('div', { class: 'rpgc-atlas-trail', 'aria-label': 'Where you are' }, '\uD83D\uDCCD ',
            ...(info.trail || []).flatMap((t, i) => [i ? h('span', { class: 'sep' }, '\u203A') : null,
                // a room with nothing inside opens as its place among its neighbours, selected
                h('button', { class: t.id === hereId ? 'here' : '', onclick: () => { const n = idx.get(t.id); state.atlasFocus = n && !n.children.length && n.parent != null ? n.parent : t.id; state.atlasSel = t.id; render(); } }, t.name)]),
            info.here && info.here.transit != null ? h('span', { class: 'rpgc-note' }, ` \u203A on the road${info.here.transit ? ` to ${info.here.transit}` : ''}`) : null,
            info.here && info.here.past && info.here.past.length ? h('span', { class: 'rpgc-note', title: 'The HUD names a place the location book does not have' }, ` \u203A ${info.here.past.join(' \u203A ')} (not in the book)`) : null,
            info.surv ? survBadge(info.surv) : null);
        if (!A) return section('atlas', 'Atlas', state.open, `${info.count} places`, trail, h('p', { class: 'rpgc-note' }, 'Opening the location book\u2026'));
        // what to show: the place you chose, or the one around you
        const here = hereId != null ? idx.get(hereId) : null;
        let focusId = state.atlasFocus != null && idx.has(state.atlasFocus) ? state.atlasFocus : null;
        if (focusId != null && !idx.get(focusId).children.length && idx.get(focusId).parent != null) { state.atlasSel = focusId; focusId = idx.get(focusId).parent; }
        if (focusId == null) focusId = here ? (here.children.length ? here.id : (here.parent != null ? here.parent : here.id)) : (A.roots.length ? A.roots[0] : null);
        const focus = focusId != null ? idx.get(focusId) : null;
        if (!focus) return section('atlas', 'Atlas', state.open, `${info.count} places`, trail);
        const selId = state.atlasSel != null && idx.has(state.atlasSel) ? state.atlasSel : (hereId != null && focus.children.includes(hereId) ? hereId : focus.id);
        const tile = (id) => {
            const n = idx.get(id);
            if (!n) return null;
            const kids = n.children.filter(c => idx.has(c)).length;
            const sv = n.surv && SURV[n.surv.level];
            const cls = ['rpgc-atlas-tile', n.generic ? 'generic' : '', n.stub ? 'stub' : '', id === hereId ? 'here' : onPath.has(id) ? 'onpath' : '', id === selId ? 'sel' : ''].filter(Boolean).join(' ');
            return h('button', { class: cls, title: (focus.notes && focus.notes[id]) || n.summary || n.name,
                onclick: () => { state.atlasSel = id; if (n.children.length) state.atlasFocus = id; render(); } },
                sv ? h('span', { class: 'bar', style: `background:${sv[0]}` }) : null,
                h('span', { class: 'nm' }, id === hereId ? '\uD83D\uDCCD ' : '', n.name),
                h('span', { class: 'sub' }, kids ? h('span', null, `\u25B8 ${kids}`) : null, n.generic ? h('span', null, 'any') : null,
                    (n.flags || []).filter(f => /EVENT/i.test(f)).map(f => h('span', null, f.replace(/^EVENT\s*[\u2014\u2013-]?\s*/i, '').toLowerCase() || 'event')),
                A.maps && A.maps[id] ? h('span', { title: 'A saved map of this place' }, '\uD83D\uDDFA\uFE0F') : null, sv ? h('span', { style: `color:${sv[0]}` }, n.surv.level === 'full' ? 'no blind spot' : sv[2]) : null));
        };
        // group the places inside by floor, top floor first; anything else keeps the book's order
        const groups = new Map();
        for (const id of focus.children) {
            const n = idx.get(id); if (!n) continue;
            const r = floorRank(n.level, n.name);
            const key = n.level ? n.level : r === 99 ? 'Roof' : r === -1 ? 'Basement' : '';
            if (!groups.has(key)) groups.set(key, { label: key, rank: r === null ? (key ? 50 : -50) : r, ids: [] });
            groups.get(key).ids.push(id);
        }
        const ordered = [...groups.values()].sort((a, b) => b.rank - a.rank);
        const floors = ordered.length > 1 || (ordered[0] && ordered[0].label);
        const body = ordered.map(g => h('div', { class: 'rpgc-atlas-floor' }, floors ? h('span', { class: 'lbl' }, g.label || 'On this level') : null, h('div', { class: 'rpgc-atlas-grid' }, g.ids.map(tile))));
        const sel = idx.get(selId) || focus;
        // The book's text is always whole (C1). It wraps: a short text as a line of the detail, a longer one in its own box, which scrolls
        // when it is taller than about 60% of the screen. `max` is the length from which a text gets the box.
        const full = (text, max) => !text ? null : String(text).length <= max ? h('p', null, String(text)) : h('div', { class: 'rpgc-atlas-full', tabindex: '0' }, String(text));
        const det = h('div', { class: 'rpgc-atlas-det' },
            h('div', { class: 'rpgc-atlas-head' }, h('b', null, sel.name), sel.kind ? h('span', { class: 'rpgc-chip' }, `Tier ${sel.tier} \u00B7 ${sel.kind.toLowerCase()}`) : null, sel.level ? h('span', { class: 'rpgc-chip' }, sel.level) : null, survBadge(sel.surv)),
            sel.summary ? full(sel.summary, 260) : null,
            sel.surv && sel.surv.text ? [h('span', { class: 'k' }, 'Surveillance'), full(sel.surv.text, 320)] : null,
            Object.entries(sel.meta || {}).map(([k, v]) => [h('span', { class: 'k' }, k.charAt(0) + k.slice(1).toLowerCase()), full(v, 220)]),
            sel.anchors && sel.anchors.length ? [h('span', { class: 'k' }, 'Scene anchors'), h('ul', { style: 'margin:2px 0 0 16px;padding:0' }, sel.anchors.map(a => a.note ? h('li', null, h('b', null, a.name), ' \u2014 ' + a.note) : h('li', null, h('b', null, a.name), '')))] : null,
            sel.linked && sel.linked.length ? [h('span', { class: 'k' }, 'Linked'), h('p', null, sel.linked.join(' \u00B7 '))] : null,
            sel.stub ? h('p', { class: 'rpgc-note' }, 'Listed in the book without an entry of its own.') : null,
            A.maps && A.maps[sel.id] ? [h('button', { class: 'rpgc-btn', style: 'margin-top:6px', onclick: () => viewBanked(A.maps[sel.id]) }, state.mapView && state.mapView.key === A.maps[sel.id] ? 'Hide the saved map' : '\uD83D\uDDFA\uFE0F Saved map'),
                state.mapView && state.mapView.key === A.maps[sel.id] ? mapBox(state.mapView.svg, state.mapView.vars, `Saved map of ${sel.name}`) : null] : null);
        const focusBox = h('div', { class: 'rpgc-atlas-focus' },
            h('div', { class: 'rpgc-atlas-head' },
                focus.parent != null ? h('button', { class: 'rpgc-mini', title: 'Up one level', onclick: () => { state.atlasFocus = focus.parent; state.atlasSel = focus.id; render(); } }, '\u2191 Up') : null,
                h('b', null, focus.name), survBadge(focus.surv),
                hereId != null && here && focusId !== (here.children.length ? here.id : (here.parent != null ? here.parent : here.id)) ? h('button', { class: 'rpgc-mini', onclick: () => { state.atlasFocus = null; state.atlasSel = null; render(); } }, 'Where am I?') : null),
            focus.children.length ? body : h('p', { class: 'rpgc-note' }, 'Nothing listed inside this place.'),
            det);
        return section('atlas', 'Atlas', state.open, `${info.count} places`, trail, focusBox,
            info.skipped ? h('p', { class: 'rpgc-note' }, `${info.skipped} location ${info.skipped === 1 ? 'entry' : 'entries'} could not be read and ${info.skipped === 1 ? 'is' : 'are'} left out.`) : null);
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
        const out = [];
        for (const v of m.pools) out.push(h('div', { class: 'rpgc-vital ' + v.level }, h('div', { class: 'head' }, h('span', { class: 'lbl' }, v.label), h('span', { class: 'num' }, `${fmtNum(v.cur)} / ${fmtNum(v.max)}`)), levelBar(v.pct, v.level)));
        for (const v of m.meters) out.push(h('div', { class: 'rpgc-vital ' + v.level }, h('div', { class: 'head' }, h('span', { class: 'lbl' }, v.label), h('span', { class: 'num' }, `${fmtNum(v.pct)}%`), v.stage ? h('span', { class: 'stage' }, v.stage) : null), levelBar(v.pct, v.level)));
        for (const g of m.arts) out.push(h('div', { class: 'rpgc-abil' }, h('h4', null, g.category), h('div', { class: 'rpgc-chips' }, g.items.map(it => h('span', { class: 'rpgc-chip abil' }, it.label ? h('em', null, it.label + ': ') : null, it.name, it.level ? h('span', { class: 'lv' }, ` Lv ${it.level}`) : null, it.state ? h('span', { class: 'st' }, ` (${it.state})`) : null)))));
        for (const cd of m.cooldowns) out.push(h('p', { class: 'rpgc-note' }, '\u23F3 ' + cd));
        if (m.spellbook.length) out.push(h('div', { class: 'rpgc-abil' }, h('h4', null, `Spellbook (${m.spellbook.length})`),
            h('div', { class: 'rpgc-chips' }, m.spellbook.map(sp => h('span', { class: 'rpgc-chip abil', title: [sp.note, sp.from === 'fight' ? 'seen in a fight' : 'seen in the story', sp.seen > 1 ? `${sp.seen} times` : null].filter(Boolean).join(' \u00B7 ') },
                sp.name, sp.cost ? h('span', { class: 'st' }, ` ${sp.cost}`) : null)))));
        if (m.powers && m.powers.items.some(x => x.family !== 'grade' || x.entries.length)) out.push(renderPowers(m.powers, m));
        if (m.spirits) out.push(renderSpirits(m.spirits));
        const L = c.spellList === false ? null : m.spells;
        if (L) out.push(renderSpellList(L));
        const sp = m.spirits && m.spirits.contracts.length ? `${m.spirits.contracts.length} spirit${m.spirits.contracts.length === 1 ? '' : 's'}` : null;
        const pwn = m.powers ? m.powers.items.filter(x => x.family !== 'grade' || x.entries.length).length : 0;
        const pw = pwn ? `${pwn} power${pwn === 1 ? '' : 's'}` : null;
        return section('magic', 'Magic', state.open, [L ? `${L.counts.known} known \u00B7 ${L.total} listed` : m.spellbook.length ? `${m.spellbook.length} spells` : null, pw, sp].filter(Boolean).join(' \u00B7 ') || null, ...out);
    }

