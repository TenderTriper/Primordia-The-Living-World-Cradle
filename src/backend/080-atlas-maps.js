// ───────────────────────────── The atlas: the bots' location books as a map ─────────────────────────────
// All four HMS bots write their places the same way: an entry per node, opening with
//   ◆ TIER n — KIND [FLAGS]      ◈ PATH: Root → Zone → Site → (Floor) → Room
// then prose, "## ◈ TIER n NAVIGATION" / "## ◈ SCENE ANCHORS" lists, "## LINKED ENTRIES",
// and [SURVEILLANCE] / [ACCESS & HOURS] / [WHO'S USUALLY HERE] (or the world's own) blocks.
// The extension reads those entries from the lorebooks the chat already loads (no extra calls),
// builds the node graph, finds the HUD's ◆ location in it, and draws it in the Atlas card.

const ATLAS_TIER_RE = /^\s*◆\s*TIER\s*(\d+)\s*[—–-]+\s*([^\n]*)$/m;
const ATLAS_OVERLAY_RE = /^\s*◆\s*([^\n]*?OVERLAY[^\n]*?)\s*[—–-]+\s*TIER\s*(\d+)/m;
const ATLAS_PATH_RE = /^\s*◈\s*PATH:\s*(.+)$/m;
const ATLAS_STOP = new Set(['the', 'a', 'an', 'of', 'and', 'in', 'on', 'at', 'to', 'for', 'generic']);
// Words too common to identify a place on their own ("Library" alone is not "Forbidden Library").
const ATLAS_COMMON = new Set(['room', 'rooms', 'hall', 'house', 'city', 'town', 'village', 'forest', 'tower', 'district', 'building', 'floor', 'area', 'zone', 'gate', 'street', 'road',
    'square', 'market', 'palace', 'castle', 'temple', 'church', 'garden', 'gardens', 'park', 'wing', 'quarter', 'quarters', 'office', 'study', 'library', 'kitchen', 'camp', 'deck',
    'island', 'islands', 'cave', 'caves', 'world', 'kingdom', 'empire', 'shop', 'store', 'inn', 'bridge', 'river', 'lake', 'ruins', 'grounds', 'center', 'centre', 'main', 'old', 'new', 'great', 'grand', 'upper', 'lower']);
const atlasCache = new Map();     // chatId -> { at, n, atlas }

function atlasTitle(s) {
    const t = String(s || '').replace(/\s+/g, ' ').trim();
    if (/[a-z]/.test(t)) return t;
    return t.toLowerCase().split(' ').map((w, i) => (i > 0 && ATLAS_STOP.has(w) ? w : w.replace(/^([("'‘“]?)(\p{L})/u, (m, a, b) => a + b.toUpperCase()))).join(' ')
        .replace(/\b(Mc)(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}
function atlasNorm(s) {
    return String(s || '').toLowerCase().normalize('NFKC').replace(/\([^)]*\)/g, ' ').replace(/\[[^\]]*\]/g, ' ').replace(/['’]s\b/g, 's').replace(/[^\p{L}\p{N}&]+/gu, ' ').trim().replace(/^the\s+/, '').replace(/\s+/g, ' ');
}
// words compared without a plural "s" ("Time Towers" is "Time Tower")
function atlasTokens(s) { return new Set(atlasNorm(s).split(' ').filter(w => w && !ATLAS_STOP.has(w)).map(w => (w.length > 4 && /[^s]s$/.test(w) ? w.slice(0, -1) : w))); }
/** How alike two place names are, 0..1: "Main Building" ~ "The Main School Building", "Lugunica" ~ "Dragon Kingdom of Lugunica". */
function atlasSim(a, b) {
    const na = atlasNorm(a), nb = atlasNorm(b);
    if (!na || !nb) return 0;
    if (na === nb) return 1;
    const ta = atlasTokens(a), tb = atlasTokens(b);
    if (!ta.size || !tb.size) return 0;
    let inter = 0; for (const w of ta) if (tb.has(w)) inter++;
    const j = inter / (ta.size + tb.size - inter);
    const small = Math.min(ta.size, tb.size);
    if (inter !== small) return j;
    if (small >= 2) return Math.max(j, 0.82);
    // one shared word: enough only when it is a name, not a common noun
    const w = [...(ta.size === 1 ? ta : tb)][0];
    return Math.max(j, w.length >= 5 && !ATLAS_COMMON.has(w) ? 0.8 : 0.6);
}

/** One PATH segment: a place (with its other names) or a qualifier like "(Second Floor)" or "[Royal Capital / Flanders]". */
function atlasSeg(raw) {
    let s = String(raw || '').trim();
    if (/^\(.*\)$/.test(s)) return { qual: s.slice(1, -1).trim(), q: 'paren', name: '', alts: [], flags: [] };
    if (/^\[.*\]$/.test(s)) return { qual: s.slice(1, -1).trim(), q: 'bracket', name: '', alts: [], flags: [] };
    const flags = [];
    s = s.replace(/\s*\[([^\]]+)\]\s*/g, (m, f) => { flags.push(f.trim()); return ' '; }).replace(/\s+/g, ' ').trim();
    const name = atlasTitle(s);
    const alts = new Set([name]);
    const pm = name.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
    if (pm) { alts.add(pm[1].trim()); alts.add(pm[2].trim()); }
    for (const part of name.split(/\s+\/\s+/)) if (part.trim()) alts.add(part.replace(/\s*\([^)]*\)\s*$/, '').trim());
    return { name, alts: [...alts].filter(Boolean), flags };
}

/** One entry's text as sections: a heading, a [TAG] block or a **Label:** line starts each. */
function atlasSections(content) {
    const out = [];
    let cur = { head: '', tag: null, lines: [] };
    for (const raw of String(content).split('\n')) {
        const line = raw.replace(/\s+$/, '');
        let m;
        if (/^\s*[◆◈]\s/.test(line) && !/^\s*◈\s*(TIER|SCENE|NAVIGATION|ADDITIONAL|WORLD)/i.test(line)) continue;   // the ◆ tier and ◈ PATH lines
        if ((m = line.match(/^#{2,4}\s+\**(.+?)\**\s*$/))) { out.push(cur); cur = { head: m[1].trim(), tag: null, lines: [] }; continue; }
        if ((m = line.match(/^\[([A-Z][A-Z0-9 &'’/-]{1,40})\]\s*$/))) { out.push(cur); cur = { head: '', tag: m[1].trim(), lines: [] }; continue; }
        if ((m = line.match(/^\*\*\[?([^*\[\]\n]{2,60}?)\]?:?\*\*:?\s*(.*)$/)) && (m[2] === '' || /:\*\*|\*\*:/.test(line))) {
            out.push(cur); cur = { head: m[1].trim(), tag: null, lines: m[2] ? [m[2]] : [] }; continue;
        }
        cur.lines.push(line);
    }
    out.push(cur);
    return out;
}
/** List items: "- NAME — note", "- **Name** *(note)*" or "- **Name:** note", continuation lines joined. */
function atlasList(lines) {
    const items = [];
    for (const l of lines) {
        if (/^\s*[-•*]\s+/.test(l)) items.push(l.replace(/^\s*[-•*]\s+/, ''));
        else if (items.length && /^\s{2,}\S/.test(l)) items[items.length - 1] += ' ' + l.trim();
    }
    return items.map(t => {
        let name, note;
        const bm = t.match(/^\*\*([^*]+?)\*\*:?\s*(.*)$/);
        if (bm) { name = bm[1].replace(/:\s*$/, ''); note = bm[2]; }
        else {
            // "Priestella *(canal city, western border)*": the italic bracket is a note, not part of the name
            const im = t.match(/^(.+?)\s*[*_]\(([^)]*)\)[*_]\s*$/);
            if (im) { name = im[1]; note = im[2]; }
            else { const i = t.search(/\s+[—–]\s+/); name = i > 0 ? t.slice(0, i) : t; note = i > 0 ? t.slice(i) : ''; }
        }
        note = note.replace(/^\s*[—–:-]\s*/, '').replace(/^\*\((.*)\)\*$/, '$1').replace(/^\((.*)\)$/, '$1').replace(/\*\*/g, '').trim();
        return { name: atlasTitle(name.replace(/\*+/g, '').trim()), note };
    }).filter(x => x.name && x.name.length <= 80);
}
/** Book text without its markdown: no **bold** or *(italic)* marks, list dashes as bullets. */
const atlasPlain = (t) => String(t || '').replace(/\*\*/g, '').replace(/(^|[\s(\[])\*([^*\n]+?)\*(?=$|[\s).,;:!?\]])/gm, '$1$2').replace(/^\s*[-*]\s+/gm, '• ').replace(/[ \t]+\n/g, '\n');
const atlasText = (lines, max) => { const t = atlasPlain(lines.join('\n')).replace(/\n{3,}/g, '\n\n').trim(); return max && t.length > max ? t.slice(0, t.lastIndexOf(' ', max)) + '…' : t; };

const ATLAS_NAV_RE = /NAVIGATION|^◈\s*(ADDITIONAL\s+)?TIER\s*\d|^KEY (AREAS|LOCATIONS)$/i;
const ATLAS_LAYOUT_RE = [/FOUR WALLS|LAYOUT|FLOOR PLAN/i, /^INTERIOR$|PHYSICAL DESCRIPTION/i, /APPEARANCE|ARCHITECTURE|GEOGRAPHY/i];
const ATLAS_META_RE = /ATMOSPHERE|APPEARANCE|FUNCTION|AVAILABILITY|SECURITY|INHABITANTS|WHO LIVES|DANGER|ACCESS|CULTURE|SENSORY|HAZARD|THREAT/i;
const ATLAS_SKIP_RE = /LLM RULES|ROLE IN|TRIVIA|SYSTEM LOGIC|HISTORY|BACKSTORY|NARRATOR|INTEGRATION|INHERITS|REVEAL GATE|DYNAMIC/i;

/** One entry as a place (or an overlay to add to one). */
function atlasParseEntry(e) {
    // a switched-off entry is not a place (the book's meta notes are often off and constant)
    if (e && (e.enabled === false || e.disable === true || e.disabled === true)) return null;
    const c = String(e.content || '');
    const pm = c.match(ATLAS_PATH_RE);
    if (!pm) return null;
    const tm = c.match(ATLAS_TIER_RE), om = c.match(ATLAS_OVERLAY_RE);
    if (!tm && !om) return null;
    // a segment that is neither a place nor a qualifier ("()", "[ ]", only marks) is dropped
    const segs = pm[1].split(/\s*(?:→|->|⟶|➜)\s*/).map(s => s.trim()).filter(Boolean).map(atlasSeg).filter(s => s.name || s.qual);
    if (!segs.some(s => s.name)) return null;
    const secs = atlasSections(c);
    const node = {
        overlay: !tm, overlayKind: om ? atlasTitle(om[1].replace(/\s*OVERLAY\s*$/i, '').trim()) : null,
        // keys as the book wrote them, cleaned: stray backticks, spaces, empty ones from a double comma
        segs, tier: Number(tm ? tm[1] : om[2]), kind: '', flags: [], keys: atlasKeys(e.key), comment: String(e.comment || ''),
        summary: '', meta: {}, extra: {}, nav: [], anchors: [], linked: [], walls: '', parent: null, children: [], level: null
    };
    if (tm) {
        const kindRaw = tm[2].trim();
        node.flags = [...kindRaw.matchAll(/\[([^\]]+)\]/g)].map(m => m[1].trim()).concat(segs[segs.length - 1].flags || []);
        node.kind = kindRaw.replace(/\[[^\]]*\]/g, '').replace(/\([^)]*\)/g, '').trim();
    }
    const layout = [];
    for (const s of secs) {
        if (s.tag) { const t = atlasText(s.lines); if (t && !node.meta[s.tag]) node.meta[s.tag] = t; continue; }
        const head = s.head.replace(/^◈\s*/, '◈ ').trim();
        if (ATLAS_NAV_RE.test(head)) { node.nav.push(...atlasList(s.lines)); continue; }
        if (/SCENE ANCHORS/i.test(head)) { node.anchors.push(...atlasList(s.lines)); continue; }
        if (/^LINKED ENTRIES/i.test(head)) { node.linked.push(...atlasList(s.lines)); continue; }
        if (!node.summary && (!head || atlasSim(head, segs[segs.length - 1].name || '') > 0.5)) {
            const para = s.lines.join('\n').split(/\n\s*\n/).map(p => atlasPlain(p.replace(/\s*\n\s*/g, ' ')).trim()).find(p => p && !/^[*\[_-]|^---/.test(p)) || '';
            if (para) { node.summary = para; continue; }
        }
        if (!head || ATLAS_SKIP_RE.test(head)) continue;
        for (let i = 0; i < ATLAS_LAYOUT_RE.length; i++) if (ATLAS_LAYOUT_RE[i].test(head)) layout.push({ rank: i, text: atlasText(s.lines, 1200) });
        if (ATLAS_META_RE.test(head) && Object.keys(node.extra).length < 4) {
            const t = atlasText(s.lines); if (t) node.extra[atlasTitle(head.replace(/[:*]+$/, '').replace(/\s*\([^)]*\)\s*$/, ''))] = t;
        }
    }
    const best = layout.filter(l => l.text).sort((a, b) => a.rank - b.rank)[0];
    if (best) node.walls = best.text;
    const surv = node.meta.SURVEILLANCE || null;
    node.surv = surv ? { level: atlasSurvLevel(surv), text: surv } : null;
    return node;
}

/** Lorebook keys tidied: "`Lugunica" → "Lugunica", " Glacia" → "Glacia", "The Water Cage,, Cell 404" → two keys. */
function atlasKeys(k) {
    const list = Array.isArray(k) ? k : typeof k === 'string' ? [k] : [];
    const out = [];
    for (const raw of list) for (const part of String(raw ?? '').split(/\s*,\s*/)) {
        const t = part.replace(/[`´]+/g, '').replace(/\s+/g, ' ').trim();
        if (t && t.length <= 80 && !out.includes(t)) out.push(t);
    }
    return out;
}
// One world's names the books write two ways ("Od Lagna" is "World of Od Lagna"; a hub's "The Administrative Hub"
// is its wing's "Administrative Wing")
const ATLAS_ALIAS = [[/^(the )?(world of )?od lagna$/i, 'od lagna'], [/^the administrative (hub|wing)$|^administrative (hub|wing)$/i, 'administrative'], [/^(the )?restricted (zones?|areas?)$/i, 'restricted']];
function atlasAliasKey(name) { const t = String(name || '').trim(); for (const [re, k] of ATLAS_ALIAS) if (re.test(t)) return k; return null; }
/** The node graph from every location entry in the chat's lorebooks, however each book spells its paths. */
function atlasBuild(entries) {
    const raws = [];
    // one entry the reader cannot follow is left out; it never takes the whole atlas with it
    let skipped = 0;
    const safely = (fn) => { try { return fn(); } catch { skipped++; return undefined; } };
    (entries || []).forEach((e, i) => { const n = safely(() => atlasParseEntry(e)); if (n) { n.order = i; raws.push(n); } });
    if (!raws.some(r => !r.overlay)) return null;
    const nodes = new Map(), roots = [];
    const real = (segs) => segs.filter(s => s.name);
    // a place's own names count fully; its lorebook keywords a little less (a mansion's keys can name its library)
    const score = (n, seg) => {
        const sa = seg && Array.isArray(seg.alts) && seg.alts.length ? seg.alts : seg && seg.name ? [seg.name] : null;
        if (!n || !sa) return 0;                                           // a qualifier, or a name of marks only, is no place
        const na = Array.isArray(n.alts) && n.alts.length ? n.alts : [n.name || ''];
        const ak = (x) => atlasAliasKey(x);
        if (sa.some(b => ak(b) && na.some(a => ak(a) === ak(b)))) return 1;
        return Math.max(0, ...na.map(a => Math.max(...sa.map(b => atlasSim(a, b)))), ...(n.keys || []).map(a => 0.95 * Math.max(...sa.map(b => atlasSim(a, b)))));
    };
    const pick = (ids, seg, min) => { let best = null, bs = min; for (const id of ids) { const n = nodes.get(id); const s = score(n, seg); if (s >= bs) { bs = s; best = n; } } return best; };
    const childOf = (pid, seg, min = 0.75) => pick(pid === null ? roots : nodes.get(pid).children, seg, min);
    const anywhere = (seg) => pick([...nodes.keys()], seg, 0.86);
    const add = (pid, seg, extra = {}) => {
        const id = lockKey(`${pid === null ? '' : pid + ' > '}${atlasNorm(seg.name)}`) || lockKey(`${pid} > ${nodes.size}`);
        const n = { id, name: seg.name, alts: seg.alts, keys: [], parent: pid, children: [], tier: 0, kind: '', flags: [...(seg.flags || [])], level: null, stub: true,
            summary: '', meta: {}, extra: {}, nav: [], anchors: [], linked: [], walls: '', surv: null, generic: false, ...extra };
        nodes.set(id, n);
        if (pid === null) roots.push(id); else nodes.get(pid).children.push(id);
        return n;
    };
    // a path walked from the root: each place found among the last one's children, else anywhere, else noted as implied
    const walk = (segs, create) => {
        let cur = null, qual = null, quals = [];
        for (const sg of segs) {
            if (sg.q || !sg.name) { if (sg.qual) { qual = sg.qual; quals.push(sg); } continue; }
            let n = childOf(cur, sg) || anywhere(sg);
            if (n && n.id === cur) { qual = null; continue; }              // "World of Od Lagna → Od Lagna"
            if (!n) { if (!create) return null; n = add(cur, sg, { level: qual && !/^(any|outside)\b/i.test(qual) ? atlasTitle(qual) : null, tier: 0 }); }
            cur = n.id; qual = null;
        }
        return { cur, qual, quals };
    };
    const places = raws.filter(r => !r.overlay).sort((a, b) => real(a.segs).length - real(b.segs).length || a.order - b.order);
    for (const r of places) safely(() => {
        const segs = r.segs;
        let li = segs.length - 1; while (li >= 0 && !segs[li].name) li--;
        if (li < 0) return;
        const last = segs[li];
        const head = walk(segs.slice(0, li), true);
        const pid = head ? head.cur : null;
        const level = head && head.qual && !/^(any|outside)\b/i.test(head.qual) ? atlasTitle(head.qual) : null;
        const generic = r.flags.some(f => /REUSABLE/i.test(f)) || /\(generic\)/i.test(r.comment) || (head && head.quals.some(q => /^any\b/i.test(q.qual)));
        const same = childOf(pid, last, 0.86) || (pid === null ? anywhere(last) : null);
        const data = { tier: r.tier, kind: r.kind, flags: [...new Set([...(r.flags || [])])], keys: r.keys, comment: r.comment, summary: r.summary, meta: r.meta, extra: r.extra,
            nav: r.nav, anchors: r.anchors, linked: r.linked, walls: r.walls, surv: r.surv, generic, stub: false, path: segs.map(s => s.name || `(${s.qual})`) };
        if (same) {
            // the same place again (a META copy, a second spelling): keep the fuller text, add the rest
            const keep = same.stub || (r.summary || '').length > (same.summary || '').length;
            Object.assign(same, keep ? { ...data, nav: [...same.nav, ...r.nav], meta: { ...r.meta, ...same.meta }, extra: { ...same.extra, ...r.extra } }
                : { nav: [...same.nav, ...r.nav], keys: [...same.keys, ...r.keys], meta: { ...r.meta, ...same.meta }, extra: { ...r.extra, ...same.extra }, flags: [...new Set([...same.flags, ...r.flags])] });
            same.alts = [...new Set([...(same.alts || []), ...last.alts])];
            if (!same.level && level) same.level = level;
            return;
        }
        add(pid, last, { ...data, level });
    });
    // overlays (population and fauna, and the like) join the place they describe
    for (const r of raws.filter(x => x.overlay)) safely(() => {
        const w = walk(r.segs, false);
        const n = w && w.cur !== null ? nodes.get(w.cur) : null;
        if (!n) return;
        const text = r.summary || Object.values(r.extra)[0] || '';
        if (text) n.extra[r.overlayKind || 'Notes'] = text;
    });
    const all = [...nodes.values()];
    const below = (n) => { const out = []; const st = [...n.children]; while (st.length) { const id = st.pop(); const m = nodes.get(id); if (!m || out.includes(m)) continue; out.push(m); st.push(...m.children); } return out; };
    // the navigation lists set the order inside a place; a listed place with no entry becomes a dotted stub.
    // A listed name is looked for inside the place and among its direct neighbours only: "Throne Room" in
    // Lugunica's palace is not Vollachia's, and a wrong link is worse than a dotted tile.
    // A listed name the book spells differently from its entry ("Roswaal's Office" / "Roswaal's Study")
    // is that entry when it is a direct room nothing else in the list claims and only the plain nouns differ.
    const distinct = (t) => [...atlasTokens(t)].filter(w => w.length >= 4 && !ATLAS_COMMON.has(w));
    for (const n of all) safely(() => {
        const sibs = n.parent !== null && nodes.get(n.parent) ? nodes.get(n.parent).children.map(id => nodes.get(id)).filter(m => m && m !== n) : roots.map(id => nodes.get(id)).filter(m => m && m !== n);
        const inside = [...below(n), ...sibs];
        // a listed line that is only a note ("(Second Floor)", "[LOCKED]", "(none)") is a heading, not a place
        const picks = (n.nav || []).filter(it => it && atlasSeg(it.name).name).map(it => {
            const seg = atlasSeg(it.name);
            let best = null, bs = 0;
            for (const m of inside) {
                let s = score(m, seg);
                if (m.parent === n.id) s += 0.05;
                if (s > bs) { bs = s; best = m; }
            }
            return { it, seg, m: best && bs >= 0.78 ? best : null };
        });
        const taken = new Set(picks.filter(p => p.m).map(p => p.m.id));
        const loose = n.children.map(id => nodes.get(id)).filter(m => m && !m.stub && !taken.has(m.id));
        const want = new Map();
        for (const p of picks) {
            if (p.m || !loose.length) continue;
            // the name words must be the same, only the plain nouns differ ("Royal Knights' Academy" is not "Royal Capital")
            const keyOf = (t) => distinct(t).sort().join(' ');
            const mine = new Set(p.seg.alts.map(keyOf).filter(Boolean));
            const c = loose.filter(m => (m.alts || [m.name]).some(a => mine.has(keyOf(a))));
            if (c.length === 1) { p.cand = c[0]; want.set(c[0].id, (want.get(c[0].id) || 0) + 1); }
        }
        for (const p of picks) if (!p.m && p.cand && want.get(p.cand.id) === 1) p.m = p.cand;
        // the same room listed twice under two names (a list and its addendum): every word of the one
        // name is among the entry's names ("The Maids' Rooms" in "The Maids' Quarters (Ram & Rem's Room)")
        const own = n.children.map(id => nodes.get(id)).filter(m => m && !m.stub);
        for (const p of picks) {
            if (p.m) continue;
            const words = [...new Set(p.seg.alts.flatMap(a => [...atlasTokens(a)]))];
            if (!words.length || !words.some(w => w.length >= 4 && !ATLAS_COMMON.has(w))) continue;
            const c = own.filter(m => { const all = new Set((m.alts || [m.name]).flatMap(a => [...atlasTokens(a)])); return words.every(w => all.has(w)); });
            if (c.length === 1) p.m = c[0];
        }
        const ordered = [], notes = {};
        for (const { it, seg, m } of picks) {
            if (m) { if (!ordered.includes(m.id)) { ordered.push(m.id); notes[m.id] = it.note; } }
            else if (!ordered.some(id => score(nodes.get(id), seg) >= 0.8)) {
                const id = lockKey(`${n.id} > stub ${atlasNorm(it.name)}`);
                if (!nodes.has(id)) nodes.set(id, { id, name: seg.name, alts: seg.alts, stub: true, parent: n.id, children: [], tier: (n.tier || 0) + 1, kind: '', flags: [], level: null, meta: {}, extra: {}, nav: [], anchors: [], linked: [], summary: it.note, surv: null, keys: [] });
                ordered.push(id); notes[id] = it.note;
            }
        }
        for (const id of n.children) if (!ordered.includes(id)) ordered.push(id);
        n.children = ordered; n.childNotes = notes;
    });
    return { nodes, roots, skipped };
}

/** How watched a place is, from its [SURVEILLANCE] text. */
function atlasSurvLevel(text) {
    const t = String(text || '');
    if (!t.trim()) return null;
    if (/comprehensively covered|no (usable )?blind spots?|\btotal\b(?!ly)|every (corner|inch) of/i.test(t)) return 'full';
    if (/^\s*(none\b|no (cameras?|coverage|surveillance)\b|unmonitored|unwatched|blind\b)/i.test(t)) return 'blind';
    const neg = /not covered|no cameras?|unmonitored|unwatched|\bthin\b|\babsent\b|blind spots?|\bmiss(es)?\b|\bgaps?\b|nothing more|\bnone\b/i.test(t);
    const pos = /(?<!no )\bcameras?\b|(?<!not )\bcovered\b|(?<!un)watched|(?<!un)monitored|\bmount(ed|s)?\b|\brecord|\bpatrol|\bheavy\b/i.test(t);
    if (pos && neg) return 'partial';
    if (pos) return 'watched';
    if (neg) return 'blind';
    return 'unknown';
}

function atlasFor(chatId) {
    const p = lorePool.get(chatId);
    if (!p || !Array.isArray(p.entries) || !p.entries.length) return null;
    const c = atlasCache.get(chatId);
    if (c && c.at === p.at && c.n === p.entries.length) return c.atlas;
    let atlas = null;
    try { atlas = atlasBuild(p.entries); } catch (e) { logW(`[RPG Companion HMS] Could not read the location book: ${e?.message || e}`); }
    if (atlas) {
        atlas.version = `${p.at}-${atlas.nodes.size}`;
        atlas.ix = new Map([...atlas.nodes.keys()].map((id, i) => [id, i]));      // short ids for the panel
    }
    atlasCache.set(chatId, { at: p.at, n: p.entries.length, atlas });
    while (atlasCache.size > LORE_POOL_MAX_CHATS) atlasCache.delete(atlasCache.keys().next().value);
    return atlas;
}

/** The atlas for a chat, or null when it cannot be read. */
function atlasSafe(chatId) {
    try { return atlasFor(chatId); } catch { return null; }
}

/** Where the HUD's ◆ location is in the graph: the deepest segment the book knows, and what is past it. */
function atlasLocate(atlas, segments) {
    if (!atlas || !Array.isArray(segments) || !segments.length) return null;
    let segs = segments.filter(s => !/^\(.*\)$/.test(String(s).trim()));
    // "[In Transit: Lugunica → Vollachia]": on the road, placed at where the trip started
    let transit, after = [];
    const ti = segs.findIndex(s => /^\[?\s*in[ -]?transit\b/i.test(String(s).trim()));
    if (ti >= 0) {
        const parts = String(segs[ti]).trim().replace(/^\[|\]$/g, '').replace(/^\s*in[ -]?transit\s*:?\s*/i, '').split(/\s*(?:→|->|⟶|➜)\s*|\s+to\s+/i).map(x => x.trim()).filter(Boolean);
        transit = parts.length > 1 ? parts[parts.length - 1] : '';
        after = segs.slice(ti + 1);
        segs = [...segs.slice(0, ti), ...parts.slice(0, 1)];
    }
    const nodes = [...atlas.nodes.values()];
    const ancestors = (n) => { const out = []; let p = n.parent && atlas.nodes.get(n.parent); while (p) { out.push(p); p = p.parent && atlas.nodes.get(p.parent); } return out; };
    for (let i = segs.length - 1; i >= 0; i--) {
        let best = null, bs = 0;
        for (const n of nodes) {
            const s = Math.max(...(n.alts || [n.name]).map(a => atlasSim(segs[i], a)), ...(n.keys || []).map(k => 0.95 * atlasSim(segs[i], k)));
            if (s < 0.75) continue;
            // agreement with the HUD's earlier segments breaks ties ("The Library" of the school, not of the ship)
            const anc = ancestors(n);
            const agree = segs.slice(0, i).filter(sg => anc.some(a => Math.max(...(a.alts || [a.name]).map(x => atlasSim(sg, x)), ...(a.keys || []).map(k => atlasSim(sg, k))) >= 0.75)).length;
            const score = s + agree * 0.1 - (n.generic ? 0.05 : 0) - (n.stub ? 0.1 : 0);
            if (score > bs) { bs = score; best = n; }
        }
        if (best) return transit === undefined ? { id: best.id, past: segs.slice(i + 1) } : { id: best.id, past: after, transit };
    }
    return null;
}

/** The small part every panel state carries: where you are in the book, and the book's version. */
function atlasHereInfo(chatId, hud) {
    const atlas = atlasFor(chatId);
    // No location book read yet: say so on the card, so the Atlas is not simply missing.
    if (!atlas) return { pending: true, count: 0 };
    const here = hud && hud.location ? atlasLocate(atlas, hud.location) : null;
    const trail = [];
    let n = here ? atlas.nodes.get(here.id) : null;
    while (n) { trail.unshift({ id: atlas.ix.get(n.id), name: n.name }); n = n.parent && atlas.nodes.get(n.parent); }
    const cur = here ? atlas.nodes.get(here.id) : null;
    return { version: atlas.version, count: atlas.nodes.size, skipped: atlas.skipped || 0, here: here ? { id: atlas.ix.get(here.id), past: here.past, transit: here.transit } : null, trail,
        surv: cur && cur.surv ? { level: cur.surv.level, label: ATLAS_SURV_LABEL[cur.surv.level] || '' } : null };
}

const ATLAS_SURV_LABEL = { full: 'covered, no blind spot', watched: 'watched', partial: 'blind spots', blind: 'no cameras', unknown: 'see notes' };

/** The whole graph for the Atlas card (sent when asked, not with every state). */
function atlasPayload(atlas, here) {
    const X = (id) => (id === null || id === undefined ? null : atlas.ix.get(id));
    const nodes = [...atlas.nodes.values()].map(n => ({
        id: X(n.id), name: n.name, parent: X(n.parent), children: n.children.map(X), tier: n.tier, kind: n.kind, flags: n.flags, level: n.level, generic: !!n.generic, stub: !!n.stub,
        summary: n.summary || '', surv: n.surv ? { level: n.surv.level, text: n.surv.text || '' } : null,
        meta: Object.fromEntries([...Object.entries(n.meta || {}).filter(([k]) => k !== 'SURVEILLANCE'), ...Object.entries(n.extra || {})].slice(0, 6).map(([k, v]) => [k, v || ''])),
        anchors: (n.anchors || []).slice(0, 8).map(a => ({ name: a.name, note: a.note || '' })), linked: (n.linked || []).slice(0, 6).map(a => a.name),
        notes: Object.fromEntries(Object.entries(n.childNotes || {}).map(([k, v]) => [X(k), v || '']))
    }));
    return { version: atlas.version, roots: atlas.roots.map(X), nodes, here: here ? { id: X(here.id), past: here.past, transit: here.transit } : null };
}

/** What a model needs to draw a room the first time: the book's own walls, anchors and ways out. */
function atlasRoomBrief(atlas, here) {
    if (!atlas || !here) return null;
    const n = atlas.nodes.get(here.id);
    if (!n || here.past.length || here.transit !== undefined) return null;     // deeper than the book, or on the road
    let walls = n.walls;
    if (!walls) {
        // a room that shares a shell ("A CLASSROOM (GENERIC) — the physical shell") takes its walls from it
        const shellRef = [...(n.linked || []), ...(n.anchors || [])].find(l => /generic|shell|identical|same as/i.test(`${l.name} ${l.note}`));
        const shell = shellRef ? [...atlas.nodes.values()].find(m => m.walls && atlasSim(m.name, shellRef.name) >= 0.75) : null;
        if (shell) walls = shell.walls;
    }
    // the short facts first, then as much of the layout as fits
    const parts = [];
    // H2S-10: the summary is kept in full for the panel (UI-2); the brief keeps its old size, the first sentence of the first 300 characters
    if (n.summary) {
        const sp = n.summary.lastIndexOf(' ', 300), sum = n.summary.length > 300 ? n.summary.slice(0, sp > 0 ? sp : 300) + '\u2026' : n.summary;
        parts.push(sum.split(/(?<=[.!?])\s+/)[0]);
    }
    if (n.anchors.length) parts.push(`Anchors: ${n.anchors.map(a => a.name).join('; ')}.`);
    const parent = n.parent && atlas.nodes.get(n.parent);
    if (parent) parts.push(`It opens onto ${parent.name}${parent.children.length > 1 ? `, which also leads to ${parent.children.filter(id => id !== n.id && !atlas.nodes.get(id)?.generic).slice(0, 5).map(id => atlas.nodes.get(id)?.name).filter(Boolean).join(', ')}` : ''}.`);
    let t = parts.join(' ');
    if (walls) {
        const room = 1400 - t.length - 10;
        const w = walls.replace(/\s*\n\s*/g, ' ');
        if (room > 200) t += ` Layout: ${w.length > room ? w.slice(0, w.lastIndexOf(' ', room)) + '\u2026' : w}`;
    }
    return t;
}

// ───────────────────────────── Positions and the room map ─────────────────────────────
// Off by default. "Fights" asks for positions only while a fight runs (or the player's turn starts
// one); "Every reply" always does. The room itself is asked for once, the first time the story is
// in it, then kept per place and sent back as a short summary, so later replies only move people.
// Squares of about 1.5 m (5 ft), origin at the north-west corner, x to the east, y to the south.

const POS_FIGHT_WORDS_RE = /\b(attack(s|ed)?|strike|stab|slash|swing at|parry|dodge|lunge|shoot|fire at|punch|kick|tackle|grapple|charge at|fight|duel|ambush|kill|draw (my|the|a) (sword|blade|knife|dagger|bow|gun|weapon)|cast (a |an )?(spell|fireball|ice|wind|earth|water)|incantation|unsheathe)\b/i;
const POS_SIDES = ['you', 'ally', 'foe', 'other'];
const ROOM_MAX = 60;

let reqChatNow = null;             // the chat whose request is being built (set by hmsRequestParts)
/** The chat a message list belongs to. */
function chatIdOf(chat) {
    const m = (chat || []).find(x => x && (x.chat_id || x.chatId));
    return (m && (m.chat_id || m.chatId)) || reqChatNow || sheetChatNow || null;
}

function posCfg() {
    const p = isPlainObject(settings.positions) ? settings.positions : {};
    return { mode: ['fights', 'always'].includes(p.mode) ? p.mode : 'off', bank: p.bank !== false };
}

// ── The map bank: every room the story has drawn, kept per world, so a place is drawn once ──
// A room is asked for the first time the story is in a place. The bank keeps it for the whole world
// (the HUD's root: "ANHS Program", "World of Re:Zero"), so the Delta Classroom drawn in one chat is the
// Delta Classroom of every chat with that bot, and of the next day in this one: no tokens spent drawing
// it again. A chat keeps its own copy when the room changes there (a table went over); the bank keeps
// the first drawing unless you save a newer one into it, or forget it so the story draws it fresh.
const MAP_BANK_FILE = 'mapbank.json';
const MAP_BANK_MAX = 500;
let mapBank = null, mapBankTimer = null, mapBankReadFailed = false;
async function mapBankLoad() {
    if (mapBank) return mapBank;
    const r = await readJsonFile(MAP_BANK_FILE, { object: true });
    const b = r.failed ? null : r.value;
    mapBank = isPlainObject(b) && isPlainObject(b.rooms) ? b : { v: 1, rooms: {} };
    if (r.failed) {
        mapBankReadFailed = true;   // the file may be fine; never write an empty bank over it (H2B-15)
        logW(`[RPG Companion HMS] Could not read the map bank: ${r.error?.message || r.error}`);
    }
    return mapBank;
}
function mapBankSaveSoon() {
    clearTimeout(mapBankTimer);
    mapBankTimer = setTimeout(async () => {
        if (!mapBank) return;
        if (mapBankReadFailed) {
            logW('[RPG Companion HMS] The map bank was not saved: its file could not be read at startup, and writing now would overwrite it.');
            toast.warning('The saved rooms could not be read when the extension started, so room changes this session are not saved. Restart Lumiverse or re-enable the extension.');
            return;
        }
        try { await spindle.storage.setJson(MAP_BANK_FILE, mapBank); }
        catch (e) {
            logW(`[RPG Companion HMS] Could not save the map bank: ${e?.message || e}`);
            toast.error(`Your room changes could not be saved: ${e?.message || e}`);   // as a failed chat-state save does (STA-7; H2B-16)
        }
    }, 800);
}
function mapBankWorld(hud) { const root = hud && Array.isArray(hud.location) && hud.location.length ? hud.location[0] : ''; return lockKey(root) || null; }
function mapBankKey(hud) { const w = mapBankWorld(hud), k = posRoomKey(hud); return w && k ? `${w}|${k}` : null; }
function mapBankGet(hud) {
    if (!mapBank || !posCfg().bank) return null;
    const k = mapBankKey(hud);
    return k && mapBank.rooms[k] ? mapBank.rooms[k].room : null;
}
/** Keep a room in the bank; an existing one stays unless `replace`. */
function mapBankPut(hud, room, chatId, replace = false) {
    if (!mapBank || !room || !posCfg().bank) return false;
    const k = mapBankKey(hud);
    if (!k || (mapBank.rooms[k] && !replace)) return false;
    let wid = null; try { wid = worldOf(worldLines(hud)); } catch { wid = null; }
    mapBank.rooms[k] = { room: { ...room, at: undefined }, world: hud.location[0], wid, path: hud.location.slice(0, 12), at: Date.now(), chat: chatId || null };
    const keys = Object.keys(mapBank.rooms);
    if (keys.length > MAP_BANK_MAX) for (const x of keys.sort((a, b) => (mapBank.rooms[a].at || 0) - (mapBank.rooms[b].at || 0)).slice(0, keys.length - MAP_BANK_MAX)) delete mapBank.rooms[x];
    mapBankSaveSoon();
    return true;
}
/** The rooms of this HUD's world, for the panel. */
function mapBankList(hud) {
    if (!mapBank) return [];
    const w = mapBankWorld(hud);
    if (!w) return [];
    const here = mapBankKey(hud);
    return Object.entries(mapBank.rooms).filter(([k]) => k.startsWith(w + '|')).map(([k, e]) => ({
        key: k, name: (e.room && e.room.name) || (e.path || []).slice(-1)[0] || 'a room', place: (e.path || []).filter(x => !/^\(/.test(x)).slice(-2).join(' \u203A '),
        w: e.room ? e.room.w : null, h: e.room ? e.room.h : null, at: e.at || null, here: k === here
    })).sort((a, b) => (b.here - a.here) || String(a.place).localeCompare(String(b.place)));
}

/** Whether this reply is asked where everyone stands. */
function posWanted(chat, st) {
    const c = posCfg();
    if (c.mode === 'off') return false;
    if (c.mode === 'always') return true;
    if (immActive(st)) return true;
    const lastU = [...(chat || [])].reverse().find(m => m.role === 'user');
    return !!(lastU && POS_FIGHT_WORDS_RE.test(textOf(lastU.content)));
}

/** The place a HUD is in, as a key: its last two location segments. */
function posRoomKey(hud) {
    if (!hud || !Array.isArray(hud.location) || !hud.location.length) return null;
    return lockKey(hud.location.slice(-2).join(' > '));
}

const posInt = (v, lo, hi) => { const n = numOrNull(v); return n === null ? null : Math.max(lo, Math.min(hi, Math.round(n))); };

function roomNormalize(r) {
    if (!isPlainObject(r)) return null;
    const w = posInt(r.w ?? r.width, 2, ROOM_MAX), h = posInt(r.h ?? r.height, 2, ROOM_MAX);
    if (!w || !h) return null;
    const features = (Array.isArray(r.features) ? r.features : []).filter(isPlainObject).map(f => {
        // one square off the edge is a slip and is pulled in; far outside the room is a mistake and is dropped
        if (Number(f.x) > w + 1 || Number(f.y) > h + 1 || Number(f.x) < -2 || Number(f.y) < -2) return null;
        const x = posInt(f.x, 0, w - 1), y = posInt(f.y, 0, h - 1);
        if (x === null || y === null) return null;
        return bldFootprint({ name: partyText(f.name, 30) || 'thing', x, y, w: posInt(f.w, 1, w - x) || 1, h: posInt(f.h, 1, h - y) || 1 });
    }).filter(Boolean).slice(0, 16);
    const exits = (Array.isArray(r.exits) ? r.exits : []).filter(isPlainObject).map(e => {
        const side = String(e.side || '').trim().toUpperCase().charAt(0);
        if (!'NESW'.includes(side) || !side) return null;
        const at = posInt(e.at, 0, (side === 'N' || side === 'S' ? w : h) - 1);
        return { to: partyText(e.to, 40) || 'exit', side, at: at === null ? Math.floor((side === 'N' || side === 'S' ? w : h) / 2) : at };
    }).filter(Boolean).slice(0, 8);
    const floor = posInt(r.floor ?? r.level ?? r.z, -9, 50);
    return { name: partyText(r.name, 50), w, h, features, exits, ...(floor !== null ? { floor } : {}) };
}

function posNormalize(list, room) {
    if (!Array.isArray(list)) return null;
    const out = [];
    for (const p of list) {
        if (!isPlainObject(p) || typeof p.name !== 'string' || !p.name.trim()) continue;
        const x = posInt(p.x, 0, room ? room.w - 1 : ROOM_MAX - 1), y = posInt(p.y, 0, room ? room.h - 1 : ROOM_MAX - 1);
        if (x === null || y === null) continue;
        const side = POS_SIDES.includes(String(p.side || '').toLowerCase()) ? String(p.side).toLowerCase() : 'other';
        const name = p.name.replace(/\s+/g, ' ').trim().slice(0, 40);
        if (out.some(o => lockKey(o.name) === lockKey(name))) continue;
        out.push({ name, x, y, side, note: partyText(p.note, 60) });
    }
    return out.length ? out.slice(0, 24) : null;
}

/** A known room in a line, for the request: size, what is in it, where the ways out are. */
function roomSummary(room) {
    const f = room.features.map(x => `${x.name}[${x.x},${x.y}${x.w > 1 || x.h > 1 ? ` ${x.w}x${x.h}` : ''}]`).join(', ');
    const e = room.exits.map(x => `${x.side}${x.at}→${x.to}`).join(', ');
    return `${room.name || 'this place'}, ${room.w}x${room.h} squares${f ? `; ${f}` : ''}${e ? `; exits ${e}` : ''}`;
}

/** The latest positions in this place, from the replies themselves (so a swipe takes its own). */
function posLatest(chat, key) {
    for (const m of relReadings(chat).reverse()) {
        const d = getSwipeData(m);
        if (d && Array.isArray(d.pos) && d.pos.length) return d.posRoom === key || !key || !d.posRoom ? d.pos : null;
    }
    return null;
}

/** The part of the side-panel request that asks where everyone stands. */
function posRequest(chat, st, userName) {
    if (!posWanted(chat, st)) return null;
    const tl = hmsTimeline(chat);
    const hud = tl.length ? tl[tl.length - 1].hud : null;
    const key = posRoomKey(hud);
    // this chat's own copy first (the room as it is now), then the bank: a place is drawn once
    const room = (key && isPlainObject(st && st.rooms) ? st.rooms[key] : null) || mapBankGet(hud);
    const json = [];
    if (!room) json.push('"room": {"name": "…", "w": 12, "h": 16, "floor": 0, "features": [{"name": "fireplace", "x": 5, "y": 0, "w": 2, "h": 1}], "exits": [{"to": "where it leads", "side": "N|E|S|W", "at": 6}]}');
    json.push('"pos": [{"name": "…", "x": 0, "y": 0, "side": "you|ally|foe|other", "note": "a few words"}]');
    const last = posLatest(chat, key);
    let brief = null, bld = null;
    if (!room && hud && hud.location && chatIdOf(chat)) { try { const at = atlasFor(chatIdOf(chat)); brief = at ? atlasRoomBrief(at, atlasLocate(at, hud.location)) : null; } catch { brief = null; } }
    if (!room) { try { bld = bldKnownNames(st, hud, chatIdOf(chat)); } catch { bld = null; } }
    let rules = room
        ? `The map: ${roomSummary(room)} (squares of about 1.5 m, x east, y south, from the north-west corner). Add "room" again only if ${userName} went somewhere else or the room itself changed (a wall broke, a table went over).`
        : `"room" is the place ${userName} is in, as squares of about 1.5 m (5 ft): x runs east and y south from the north-west corner. ${brief ? `Draw it from the location book: ${brief}` : 'Take its size, furniture and ways out from the location\'s lorebook entry when one is in your context, otherwise from the story;'} Only what matters for moving around, at most 12 features. A window lies along its wall (x 0 or w-1, y 0 or h-1) and is drawn into the wall. Sizes in squares: a bed 1x2 (a double 2x2), a couch or bench 2x1, a desk, chair, shelf or cabinet 1x1, a fireplace 2x1, a pillar or statue 1x1. "floor" is the storey: 0 ground, 1 one up, -1 below.${bld && bld.names.length ? ` Rooms of ${bld.building} already drawn: ${bld.names.join(', ')}. An exit that leads into one of them names it exactly in "to".` : ''}`;
    rules += ` "pos" is where everyone in the scene stands at the end of this reply, ${userName} included (side "you"), in those squares; people move only as far as the story moved them, and "note" says how they stand or what they hold.`;
    if (last) rules += ` Positions before this reply: ${last.map(p => `${p.name} ${p.x},${p.y}`).join('; ')}.`;
    return { json: json.join(', '), rules };
}

// ── drawing ──

const MAP_ICONS = [[/fire|hearth|brazier|torch|campfire/i, '🔥'], [/bed|cot|bunk/i, '🛏️'], [/couch|sofa|settee|bench/i, '🛋️'], [/chair|stool|seat|throne/i, '🪑'],
    [/table|desk|counter|bar\b|altar/i, '▭'], [/stair|ladder|steps/i, '🪜'], [/window/i, '🪟'], [/door|gate|arch/i, '🚪'], [/pillar|column/i, '●'],
    [/shel|book/i, '📚'], [/chest|crate|box|cabinet|wardrobe|locker/i, '📦'], [/barrel|cask/i, '🛢️'], [/statue|bust/i, '🗿'], [/tree|bush|hedge/i, '🌳'],
    [/water|pool|fountain|well|river|lake/i, '💧'], [/rock|boulder|rubble/i, '🪨'], [/cart|wagon/i, '🛒'], [/screen|board|monitor/i, '🖥️']];
function mapIcon(name) { for (const [re, ic] of MAP_ICONS) if (re.test(name)) return ic; return ''; }

const MAP_CSS = `.mg-wall{fill:none;stroke:var(--rh-fg);stroke-width:2.5;opacity:.75}.mg-floor{fill:var(--rh-soft)}.mg-grid{stroke:var(--rh-line);stroke-width:.6;opacity:.7}
.mg-feat{fill:var(--rh-bg);stroke:var(--rh-mute);stroke-width:1;opacity:.95}.mg-ft{fill:var(--rh-mute);font-size:9px;font-family:system-ui,sans-serif}
.mg-exit{fill:var(--rh-bg);stroke:var(--rh-acc);stroke-width:1.5}.mg-xt{fill:var(--rh-acc);font-size:9.5px;font-weight:600;font-family:system-ui,sans-serif}
.mg-win{stroke:#6fb8e6;stroke-width:5;stroke-linecap:butt}.mg-win2{stroke:var(--rh-bg);stroke-width:1.2;opacity:.9}.mg-wt{fill:#4a9fd0;font-size:9px;font-family:system-ui,sans-serif;font-style:italic}
.mg-tok{stroke:var(--rh-bg);stroke-width:2}.mg-you{fill:#e8b030}.mg-ally{fill:#3fae6a}.mg-foe{fill:#e05050}.mg-other{fill:#9a9ab0}
.mg-in{fill:#fff;font-size:9px;font-weight:700;font-family:system-ui,sans-serif}.mg-nm{fill:var(--rh-fg);font-size:9px;font-family:system-ui,sans-serif;paint-order:stroke;stroke:var(--rh-bg);stroke-width:3px}`.replace(/\n/g, '');

const ROOM_WINDOW_RE = /\bwindows?\b|\bwindow[- ]?wall\b|\bglass wall\b|\bpanes?\b/i;
/**
 * Windows are part of a wall, not furniture: a window feature is drawn into the wall it names, or the
 * one it touches, or the nearest one. Returns the features without the windows, and the windows as
 * { side, from, len, name } along that wall.
 */
function roomWindows(room) {
    const feats = [], wins = [];
    for (const f of room.features || []) {
        if (!ROOM_WINDOW_RE.test(f.name) || /\bskylight|\bsill\b|\bseat\b|\bdesk\b/i.test(f.name)) { feats.push(f); continue; }
        const named = (f.name.match(/\b(north|south|east|west)\b/i) || [])[1];
        let side = named ? named.charAt(0).toUpperCase() : null;
        if (!side) {
            const dist = { W: f.x, E: room.w - (f.x + f.w), N: f.y, S: room.h - (f.y + f.h) };
            const tall = f.h >= f.w;
            // a window touching a wall and running along it belongs to that wall; else the nearest wall
            side = (tall && dist.E <= 0 ? 'E' : tall && dist.W <= 0 ? 'W' : !tall && dist.N <= 0 ? 'N' : !tall && dist.S <= 0 ? 'S' : null)
                || Object.entries(dist).sort((a, b) => a[1] - b[1])[0][0];
        }
        const along = side === 'N' || side === 'S';
        let from = along ? f.x : f.y, len = along ? f.w : f.h;
        // drawn the wrong way round for the wall it names ("windows (east wall)" as a row): keep its length
        const cross = along ? f.h : f.w, wall = along ? room.w : room.h;
        if (len === 1 && cross > 1) { len = Math.min(cross, wall); from = Math.max(0, Math.min(from, wall - len)); }
        wins.push({ side, from, len, name: f.name });
    }
    return { feats, wins };
}

// ── map labels: a name is wrapped onto lines, never cut (C3); one too long for its place is a number with the whole name in a key (M6) ──
const MAP_CW = 0.58;      // the width of a Latin letter, in font sizes (an estimate for the system sans the maps use)
const MAP_WIDE = 1 / MAP_CW;   // a wide letter (CJK, kana, Hangul, fullwidth forms, emoji) is about 1 em: this many Latin letters
const MAP_WIDE_RE = /[ᄀ-ᅟ⺀-〾ぁ-㏿㐀-䶿一-鿿ꀀ-꓏가-힣豈-﫿︰-﹯＀-｠￠-￦️‍]|[\u{1F000}-\u{1FAFF}\u{20000}-\u{3FFFD}]/u;
let MAP_SEG = null;
/** A text as whole letters as a reader sees them (a base with its marks, a ZWJ emoji): Intl.Segmenter, else code points. */
function mapClusters(s) {
    s = String(s || '');
    try {
        if (MAP_SEG === null) MAP_SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : false;
        if (MAP_SEG) return [...MAP_SEG.segment(s)].map(x => x.segment);
    } catch { MAP_SEG = false; }
    return [...s];
}
const mapWideCl = (c) => MAP_WIDE_RE.test(c);
/** The width of a text in Latin letters: a wide letter counts about 1.7. */
function mapWidth(s) { let w = 0; for (const c of mapClusters(s)) w += mapWideCl(c) ? MAP_WIDE : 1; return w; }
/**
 * A name as lines of at most `cols` Latin letters' width, broken at spaces (and between wide letters, which need no space);
 * with `hard`, a unit still wider than a line is split across lines, never inside a letter with its marks.
 */
function mapWrap(name, cols, hard = false) {
    const lines = [];
    let cur = '', cw = 0;
    const push = () => { if (cur) lines.push(cur); cur = ''; cw = 0; };
    for (const word of String(name || '').split(/\s+/).filter(Boolean)) {
        const units = [];
        let run = '';
        for (const c of mapClusters(word)) { if (mapWideCl(c)) { if (run) units.push(run); run = ''; units.push(c); } else run += c; }
        if (run) units.push(run);
        units.forEach((u, i) => {
            const uw = mapWidth(u), gap = i === 0 && cur ? 1 : 0;
            if (cur && cw + gap + uw > cols) push();
            else if (gap) { cur += ' '; cw += 1; }
            if (hard && uw > cols) {
                for (const c of mapClusters(u)) { const w1 = mapWideCl(c) ? MAP_WIDE : 1; if (cur && cw + w1 > cols) push(); cur += c; cw += w1; }
                return;
            }
            cur += u; cw += uw;
        });
    }
    push();
    return lines;
}
/** The lines of a name when it fits `max` lines of `cols` letters' width, else null (the caller then draws a number and keys the name). */
function mapFit(name, cols, max) {
    const c = Math.max(1, cols), lines = mapWrap(name, c);
    return lines.length && lines.length <= max && lines.every(l => mapWidth(l) <= c + 1e-9) ? lines : null;
}
/** One text from lines under each other, the first line's baseline at y. A single line is a plain text. */
function mapText(cls, x, y, lines, anchor, lh, style = '') {
    const body = lines.length > 1 ? lines.map((ln, k) => `<tspan x="${x}" dy="${k ? lh : 0}">${escapeHtml(ln)}</tspan>`).join('') : escapeHtml(lines[0] || '');
    return `<text class="${cls}" x="${x}" y="${y}"${anchor ? ` text-anchor="${anchor}"` : ''}${style ? ` style="${style}"` : ''}>${body}</text>`;
}
/** The number of a name in the key (the same name keeps its number), 1 for the first. */
function mapKeyNo(keyed, name) {
    const n = String(name), i = keyed.indexOf(n);
    return i >= 0 ? i + 1 : keyed.push(n);
}
/**
 * The key under a map: "1  Upper Corridor", one entry each with the whole name wrapped. Its letters grow with a wide drawing, so a
 * map scaled down to a narrow screen keeps a readable key. Returns its SVG and where it ends.
 */
function mapKeySvg(keyed, x0, width, top) {
    const fs = Math.max(10, Math.min(14, Math.round(width / 34))), lh = Math.round(fs * 1.2), cols = Math.max(8, Math.floor((width - 3 * fs - 16) / (fs * MAP_CW)));
    const st = `font-size:${fs}px`;
    let y = top + fs + 6, out = '';
    keyed.forEach((name, i) => {
        const lines = mapWrap(name, cols, true);
        out += `<text class="mg-nm" x="${x0 + 8}" y="${y}" style="${st}">${i + 1}</text>${mapText('mg-nm', x0 + 8 + 2.2 * fs, y, lines, '', lh, st)}`;
        y += lines.length * lh;
    });
    return { svg: out, bottom: y + 6 };
}

/** The room and who stands where, as one SVG. `standalone` adds its own styles (for the side panel). */
function roomSvg(room, pos, standalone = false) {
    if (!room) {
        const xs = (pos || []).map(p => p.x), ys = (pos || []).map(p => p.y);
        room = { name: '', w: Math.max(6, (Math.max(0, ...xs) + 3)), h: Math.max(6, (Math.max(0, ...ys) + 3)), features: [], exits: [], unknown: true };
    }
    const cell = Math.max(8, Math.min(30, Math.floor(Math.min(420 / room.w, 340 / room.h))));
    // side exits get their labels outside the walls, so the room needs room beside it
    const side = room.exits.some(e => e.side === 'W' || e.side === 'E') ? 78 : 22;
    const keyed = [];                                   // names too long for their place: their numbers are in the drawing, the whole names under it
    const lh = 10.5;
    // an exit's label: the room it leads to on up to three lines (the arrow on the first), else a number
    const exLabels = room.exits.map(e => {
        const horiz = e.side === 'N' || e.side === 'S', arrow = e.side === 'N' ? '↑ ' : e.side === 'S' ? '↓ ' : e.side === 'W' ? '← ' : '', tail = e.side === 'E' ? ' →' : '';
        const fit = mapFit(e.to, horiz ? 24 : 12, 3);
        const lines = fit || [String(mapKeyNo(keyed, e.to))];
        lines[0] = arrow + lines[0]; lines[lines.length - 1] += tail;
        return lines;
    });
    const rows = (sides) => room.exits.reduce((m, e, i) => (sides.includes(e.side) ? Math.max(m, exLabels[i].length) : m), 1);
    const padT = 22 + (rows(['N']) - 1) * lh, padB = 22 + (rows(['S']) - 1) * lh;
    const W = room.w * cell + side * 2, H = room.h * cell + padT + padB;
    const X = (x) => side + x * cell, Y = (y) => padT + y * cell;
    const parts = [];
    let minX = 0, maxX = W, maxY = H;                   // the drawing's extent, grown by names that stand outside it
    if (standalone) parts.push(`<style>${MAP_CSS}</style>`);
    parts.push(`<rect class="mg-floor" x="${X(0)}" y="${padT}" width="${room.w * cell}" height="${room.h * cell}"/>`);
    const step = room.w * room.h > 900 ? 5 : 1;
    for (let x = step; x < room.w; x += step) parts.push(`<line class="mg-grid" x1="${X(x)}" y1="${padT}" x2="${X(x)}" y2="${Y(room.h)}"/>`);
    for (let y = step; y < room.h; y += step) parts.push(`<line class="mg-grid" x1="${X(0)}" y1="${Y(y)}" x2="${X(room.w)}" y2="${Y(y)}"/>`);
    if (!room.unknown) parts.push(`<rect class="mg-wall" x="${X(0)}" y="${padT}" width="${room.w * cell}" height="${room.h * cell}"/>`);
    const { feats, wins } = roomWindows(room);
    for (const wn of wins) {
        const along = wn.side === 'N' || wn.side === 'S';
        const a = along ? X(wn.from) + 2 : Y(wn.from) + 2, b = along ? X(wn.from + wn.len) - 2 : Y(wn.from + wn.len) - 2;
        const at = wn.side === 'N' ? padT : wn.side === 'S' ? Y(room.h) : wn.side === 'W' ? X(0) : X(room.w);
        const [x1, y1, x2, y2] = along ? [a, at, b, at] : [at, a, at, b];
        parts.push(`<g><title>${escapeHtml(wn.name)}</title><line class="mg-win" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><line class="mg-win2" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/></g>`);
    }
    for (const f of feats) {
        const ic = mapIcon(f.name);
        parts.push(`<g><title>${escapeHtml(f.name)} (${f.x},${f.y})</title><rect class="mg-feat" rx="3" x="${X(f.x) + 1}" y="${Y(f.y) + 1}" width="${f.w * cell - 2}" height="${f.h * cell - 2}"/>`);
        // a feature wide enough for a label wraps its name onto up to three lines; one that does not fit shows a number
        let lines = null;
        if (f.w * cell >= 46) {
            const fit = mapFit(f.name, Math.floor((f.w * cell - 6) / (9 * MAP_CW)) - (ic ? 2 : 0), Math.max(1, Math.min(3, Math.floor((f.h * cell - 4) / 10))));
            lines = fit || [String(mapKeyNo(keyed, f.name))];
        }
        if (ic || lines) {
            const all = lines ? [...lines] : [''];
            all[0] = `${ic}${ic && all[0] ? ' ' : ''}${all[0]}`;
            parts.push(mapText('mg-ft', X(f.x) + f.w * cell / 2, Y(f.y) + f.h * cell / 2 + 3 - (all.length - 1) * 5, all, 'middle', 10));
        }
        parts.push('</g>');
    }
    room.exits.forEach((e, i) => {
        const horiz = e.side === 'N' || e.side === 'S', lines = exLabels[i];
        const ex = horiz ? X(e.at) : (e.side === 'W' ? X(0) - 3 : X(room.w) - 3), ey = horiz ? (e.side === 'N' ? padT - 3 : Y(room.h) - 3) : Y(e.at);
        parts.push(`<g><title>${escapeHtml(e.to)}</title><rect class="mg-exit" x="${ex}" y="${ey}" width="${horiz ? cell : 6}" height="${horiz ? 6 : cell}"/>`);
        if (e.side === 'N') parts.push(mapText('mg-xt', X(e.at) + cell / 2, padT - 8 - (lines.length - 1) * lh, lines, 'middle', lh));
        else if (e.side === 'S') parts.push(mapText('mg-xt', X(e.at) + cell / 2, Y(room.h) + 16, lines, 'middle', lh));
        else if (e.side === 'W') parts.push(mapText('mg-xt', X(0) - 7, Y(e.at) + cell / 2 + 3 - (lines.length - 1) * lh / 2, lines, 'end', lh));
        else parts.push(mapText('mg-xt', X(room.w) + 7, Y(e.at) + cell / 2 + 3 - (lines.length - 1) * lh / 2, lines, '', lh));
        // the label's extent (wide letters count about 1 em), so a label that runs past the drawing grows the view instead of being clipped
        const span = Math.max(...lines.map(l => mapWidth(l))) * 9.5 * MAP_CW;
        if (horiz) { minX = Math.min(minX, X(e.at) + cell / 2 - span / 2); maxX = Math.max(maxX, X(e.at) + cell / 2 + span / 2); }
        else if (e.side === 'W') minX = Math.min(minX, X(0) - 7 - span);
        else maxX = Math.max(maxX, X(room.w) + 7 + span);
        parts.push('</g>');
    });
    const seen = new Map();
    for (const p of pos || []) {
        const k = `${p.x},${p.y}`, n = seen.get(k) || 0; seen.set(k, n + 1);
        const off = n ? (n % 2 ? 1 : -1) * Math.ceil(n / 2) * cell * 0.28 : 0;
        const cx = X(p.x) + cell / 2 + off, cy = Y(p.y) + cell / 2;
        const r = Math.max(4, cell * 0.36);
        const ini = p.name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
        parts.push(`<g><title>${escapeHtml(p.name)} (${p.x},${p.y})${p.note ? ' — ' + escapeHtml(p.note) : ''}</title><circle class="mg-tok mg-${p.side}" cx="${cx}" cy="${cy}" r="${r}"/>`);
        if (cell >= 16) parts.push(`<text class="mg-in" x="${cx}" y="${cy + 3}" text-anchor="middle">${escapeHtml(ini)}</text>`);
        if (cell >= 14) {
            // the whole name, wrapped under the mark
            const nm = mapWrap(p.name, 12, true);
            parts.push(mapText('mg-nm', cx, cy + r + 10, nm, 'middle', 10));
            const half = Math.max(...nm.map(l => mapWidth(l))) * 9 * MAP_CW / 2;
            minX = Math.min(minX, cx - half); maxX = Math.max(maxX, cx + half); maxY = Math.max(maxY, cy + r + 13 + (nm.length - 1) * 10);
        }
        parts.push('</g>');
    }
    // the key under the drawing: the whole names of what got a number
    const vx = Math.floor(minX);
    let vw = Math.ceil(maxX) - vx, vh = Math.ceil(maxY);
    if (keyed.length) {
        vw = Math.max(vw, 200);
        const key = mapKeySvg(keyed, vx, vw, vh);
        parts.push(key.svg);
        vh = Math.ceil(key.bottom);
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} 0 ${vw} ${vh}" width="${vw}" height="${vh}" style="max-width:100%;height:auto" role="img" aria-label="${escapeHtml(room.name || 'Map')}">${parts.join('')}</svg>`;
}

/** The map for the latest reply, for the side panel. */
function hmsMapPanel(chat, st, force = false) {
    if (posCfg().mode === 'off' && !force) return null;
    const msgs = relReadings(chat);
    for (let i = msgs.length - 1; i >= 0; i--) {
        const d = getSwipeData(msgs[i]);
        if (!d || !Array.isArray(d.pos) || !d.pos.length) continue;
        const room = (d.posRoom && isPlainObject(st.rooms) && st.rooms[d.posRoom]) || d.room || null;
        // the same colours as the map under the reply: the world's card theme
        let vars = '';
        try { const tl = hmsTimeline(chat); const hud = tl.length ? tl[tl.length - 1].hud : null; vars = hudCardVars(hud ? worldOf(worldLines(hud)) : null, chatDisplayCfg()); } catch { vars = ''; }
        return { svg: roomSvg(room, d.pos, true), name: room && room.name || null, pos: d.pos, latest: i === msgs.length - 1, vars };
    }
    return null;
}

// ── Building maps (FrankenSIM's atlas, done by the extension) ──
// FrankenSIM has the model keep a 50 × 50 m grid of every room in a long block each reply. Here the rooms
// the story already drew (this chat's and the map bank's) are joined into whole buildings by the code,
// at no cost in tokens: the bot's location book (or the HUD path) says which building and floor a room is
// on, each room's exits say what it touches, and rooms are laid flush along their doors. An overlap moves
// the newer room, never one placed before it; a room nothing leads to yet waits beside the plan.

const BLD_WORDS_RE = /\b(building|mansion|manor|house|hall|tower|castle|palace|dorm(itory)?|inn|tomb|church|temple|cathedral|academy|school|estate|lodge|keep|fort(ress)?|villa|shop|store|tavern|guild|library|barracks|hospital|station|complex|residence|cottage|cabin|warehouse|arena|colosseum|embassy|apartments?|hotel|museum|prison|jail|monastery|abbey|shrine|chateau|château|hideout|base|ship)\b/i;
const BLD_FLOOR_WORDS = { basement: -1, cellar: -1, undercroft: -1, crypt: -1, dungeon: -1, ground: 0, first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10 };
const BLD_OPP = { N: 'S', S: 'N', E: 'W', W: 'E' };
// FrankenSIM's locked footprints, in squares of about 1.5 m: a feature named just this is never drawn larger
const BLD_FOOTPRINT = [[/^(single )?bed$/i, 1, 2], [/^double bed$|^(queen|king)( size)? bed$/i, 2, 2], [/^(couch|sofa|settee|bench)$/i, 2, 1], [/^(desk|chair|armchair|stool|nightstand|bedside table)$/i, 1, 1],
    [/^(shelf|bookshelf|bookcase|cabinet|wardrobe|dresser|chest)$/i, 1, 1], [/^fireplace$|^hearth$/i, 2, 1], [/^(pillar|column|statue)$/i, 1, 1]];

function bldFloorOf(label) {
    const t = String(label || '').toLowerCase();
    if (!t) return null;
    if (/\b(roof|rooftop|attic|loft)\b/.test(t)) return 50;
    for (const [w, n] of Object.entries(BLD_FLOOR_WORDS)) if (new RegExp(`\\b${w}\\b`).test(t) && (/\b(floor|level|storey|story|basement|cellar|crypt|dungeon|undercroft)\b/.test(t) || n < 0)) return n;
    const m = t.match(/\b(\d+)(?:st|nd|rd|th)?\s*(?:floor|level|f)\b|\b(?:floor|level)\s*(-?\d+)\b|\bb(\d)\b/);
    if (m) return m[3] ? -Number(m[3]) : Number(m[1] ?? m[2]);
    return null;
}
/** A room's FrankenSIM-style footprint fix: one bed is never 4 × 4. Plural or described items keep their size. */
function bldFootprint(f) {
    const n = String(f.name || '').trim();
    for (const [re, a, b] of BLD_FOOTPRINT) {
        if (!re.test(n)) continue;
        const long = Math.max(a, b), short = Math.min(a, b);
        const tall = f.h > f.w;
        const w = tall ? short : long, h = tall ? long : short;
        if (f.w > w + 1 || f.h > h + 1) return { ...f, w: Math.min(f.w, w), h: Math.min(f.h, h) };
        return f;
    }
    return f;
}

/** Which building and floor a room is in: from the bot's location book, else from the HUD path. */
function bldInfo(path, atlas) {
    const segs = (Array.isArray(path) ? path : []).map(s => String(s).trim()).filter(Boolean);
    if (segs.length < 2) return null;
    let floor = null, flabel = null;
    for (const s of segs) if (/^\(.*\)$/.test(s)) { const f = bldFloorOf(s.slice(1, -1)); if (f !== null) { floor = f; flabel = atlasTitle(s.slice(1, -1)); } }
    const plain = segs.filter(s => !/^[(\[].*[)\]]$/.test(s));
    let bname = null;
    if (atlas) {
        let at = null;
        try { at = atlasLocate(atlas, segs); } catch { at = null; }
        const base = at && at.transit === undefined ? atlas.nodes.get(at.id) : null;
        if (base) {
            // the building is the book's tier just above its rooms: the deepest tier is rooms and spots
            if (atlas.maxTier === undefined) { atlas.maxTier = 0; for (const n of atlas.nodes.values()) if (n.tier > atlas.maxTier) atlas.maxTier = n.tier; }
            const siteTier = Math.max(1, atlas.maxTier - 1);
            const take = (n) => { if (floor === null && n && n.level) { const f = bldFloorOf(n.level); if (f !== null) { floor = f; flabel = n.level; } } };
            // a room the book knows starts at its parent; one it does not know sits inside the deepest place it knows
            let p = at.past.length ? base : (take(base), base.parent && atlas.nodes.get(base.parent));
            while (p && (!p.tier || p.tier > siteTier)) { take(p); p = p.parent && atlas.nodes.get(p.parent); }
            if (p && p.parent) bname = p.name;          // the building the room sits in, never the world itself
        }
    }
    if (!bname) {
        const up = plain.slice(0, -1).reverse().slice(0, 3);
        bname = up.find(s => BLD_WORDS_RE.test(s)) || up[0] || null;
    }
    if (!bname) return null;
    return { key: `${lockKey(segs[0])}|${lockKey(atlasTitle(bname))}`, name: atlasTitle(bname), floor: floor === null ? 0 : floor, flabel, room: atlasTitle(plain[plain.length - 1]) };
}

/** Every room drawn in this world: this chat's own copies first, then the map bank's. */
function bldRooms(st, hud, atlas) {
    const world = hud && Array.isArray(hud.location) && hud.location.length ? hud.location[0] : null;
    const out = new Map();
    const put = (rkey, room, path, from) => {
        if (!room || !rkey || out.has(rkey)) return;
        const p = Array.isArray(path) && path.length ? path : [world || '', ...String(rkey).split(' > ')];
        const info = bldInfo(p, atlas);
        if (!info) return;
        const floor = Number.isFinite(room.floor) ? room.floor : info.floor;
        out.set(rkey, { rkey, room, info: { ...info, floor }, at: room.at || 0, from, names: [room.name, info.room, String(rkey).split(' > ').pop()].filter(Boolean) });
    };
    if (isPlainObject(st && st.rooms)) for (const [k, r] of Object.entries(st.rooms)) put(k, r, r.path, 'chat');
    if (mapBank && posCfg().bank && world) {
        const w = lockKey(world);
        for (const [k, e] of Object.entries(mapBank.rooms)) if (k.startsWith(w + '|')) put(k.slice(w.length + 1), { ...e.room, at: e.at }, e.path, 'bank');
    }
    return [...out.values()];
}

const bldOverlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
/** How well a door's "to" names a room of the same building: "the kitchen" is the Kitchen, "Hall" is the East Hall. */
function bldSim(a, b) {
    const n = (s) => atlasNorm(s).replace(/^(?:back |out )?(?:to|into|towards?)\s+/, '').replace(/^(?:the|a|an)\s+/, '');
    const x = n(a), y = n(b);
    if (!x || !y) return 0;
    if (x === y) return 1;
    const tx = atlasTokens(x), ty = atlasTokens(y);
    if (!tx.size || !ty.size) return 0;
    let inter = 0;
    for (const w of tx) if (ty.has(w)) inter++;
    if (inter && inter === Math.min(tx.size, ty.size)) return Math.max(0.76, 0.9 - 0.05 * Math.abs(tx.size - ty.size));
    return atlasSim(a, b);
}
function bldNameHit(text, r) { return Math.max(0, ...r.names.map(n => bldSim(text, n))); }
/** The drawn room an agenda's "where" text names best (whole text or any one part of it), with its score. */
function bldRoomFor(where, rooms) {
    let best = null, bs = 0;
    for (const r of rooms) { const s = Math.max(bldNameHit(where, r), ...String(where).split(/\s*[,›>→|]\s*|\s+[—-]\s+/).map(part => bldNameHit(part, r))); if (s > bs) { bs = s; best = r; } }
    return { best, bs };
}

/**
 * One floor, laid out: the first room drawn at the origin, then every room an exit leads to, flush to the
 * wall its door is in, the doors lined up. Rooms are placed in the order they were drawn, so a new room
 * never moves an old one. Returns placed rooms { r, x, y, w, h, joined } in squares.
 */
function bldLayout(rooms) {
    const list = [...rooms].sort((a, b) => (a.at || 0) - (b.at || 0));
    const placed = [];
    const at = new Map();
    const free = (box) => !placed.some(p => bldOverlap(box, p));
    const exitTo = (from, to) => (from.room.exits || []).map(e => ({ e, s: bldNameHit(e.to, to) })).filter(x => x.s >= 0.75).sort((a, b) => b.s - a.s)[0]?.e || null;
    const attach = (r) => {
        for (const p of placed) {
            const w = r.room.w, h = r.room.h;
            let side = null, eP = exitTo(p.r, r), eR = exitTo(r, p.r);
            if (eP) side = eP.side; else if (eR) side = BLD_OPP[eR.side];
            if (!side) continue;
            if (eP && eR && eR.side !== BLD_OPP[eP.side]) eR = null;     // a door on the wrong wall does not line up
            const horiz = side === 'E' || side === 'W';
            const doorP = eP ? eP.at : Math.floor((horiz ? p.h : p.w) / 2), doorR = eR ? eR.at : Math.floor((horiz ? h : w) / 2);
            let box = side === 'E' ? { x: p.x + p.w, y: p.y + doorP - doorR, w, h } : side === 'W' ? { x: p.x - w, y: p.y + doorP - doorR, w, h }
                : side === 'S' ? { x: p.x + doorP - doorR, y: p.y + p.h, w, h } : { x: p.x + doorP - doorR, y: p.y - h, w, h };
            if (!free(box)) {
                // slide along the shared wall, keeping at least one square of it shared
                let ok = null;
                for (let d = 1; d <= Math.max(w, h) && !ok; d++) for (const s of [d, -d]) {
                    const b = horiz ? { ...box, y: box.y + s } : { ...box, x: box.x + s };
                    const share = horiz ? Math.min(b.y + h, p.y + p.h) - Math.max(b.y, p.y) : Math.min(b.x + w, p.x + p.w) - Math.max(b.x, p.x);
                    if (share >= 1 && free(b)) { ok = b; break; }
                }
                if (!ok) continue;
                box = ok;
            }
            return { ...box, cluster: p.cluster };
        }
        return null;
    };
    const strip = () => {
        // beside the plan, a square apart from it and from each other
        const minY = placed.length ? Math.min(...placed.map(p => p.y)) : 0;
        const maxX = placed.length ? Math.max(...placed.map(p => p.x + p.w)) : 0;
        return { x: placed.length ? maxX + 2 : 0, y: minY };
    };
    const left = [...list];
    let clusters = 0;
    while (left.length) {
        let i = placed.length ? left.findIndex(r => attach(r)) : 0;
        let box;
        if (i >= 0 && placed.length) box = attach(left[i]);
        else {
            i = 0;
            const s = strip();
            box = { x: s.x, y: s.y, w: left[0].room.w, h: left[0].room.h, cluster: clusters++ };
            while (!free(box)) box.y += 1;
        }
        const r = left.splice(i, 1)[0];
        const p = { r, ...box };
        placed.push(p); at.set(r.rkey, p);
    }
    // the plan from its top-left corner; rooms cut off from the first one are drawn loose
    const x0 = Math.min(...placed.map(p => p.x)), y0 = Math.min(...placed.map(p => p.y));
    for (const p of placed) { p.x -= x0; p.y -= y0; p.joined = p.cluster === 0; }
    return placed;
}

/** One floor as an SVG: rooms, their doors and furniture, you, and where the others are. */
function bldSvg(placed, people, hereKey, title = '') {
    if (!placed.length) return '';
    const W = Math.max(...placed.map(p => p.x + p.w)), H = Math.max(...placed.map(p => p.y + p.h));
    const cell = Math.max(5, Math.min(22, Math.floor(Math.min(440 / W, 520 / H))));
    const pad = 14, X = (x) => pad + x * cell, Y = (y) => pad + y * cell;
    const keyed = [];                                   // names too long for their room: a number in the room, the whole name in the key (M6)
    const parts = [`<style>${MAP_CSS}.bd-room{fill:var(--rh-soft);stroke:var(--rh-fg);stroke-width:1.6;opacity:.95}.bd-room.here{stroke:var(--rh-acc);stroke-width:3}.bd-room.loose{stroke-dasharray:4 3;opacity:.7}.bd-nm{fill:var(--rh-fg);font-size:9.5px;font-weight:700;font-family:system-ui,sans-serif;paint-order:stroke;stroke:var(--rh-bg);stroke-width:3px}.bd-door{fill:var(--rh-bg);stroke:var(--rh-acc);stroke-width:1.2}.bd-who{fill:var(--rh-fg);font-size:8.5px;font-family:system-ui,sans-serif;paint-order:stroke;stroke:var(--rh-bg);stroke-width:3px}</style>`];
    for (const p of placed) {
        const room = p.r.room, here = p.r.rkey === hereKey;
        parts.push(`<g><title>${escapeHtml(p.r.info.room)}${p.joined ? '' : ' (not joined to the rest yet)'}</title><rect class="bd-room${here ? ' here' : ''}${p.joined ? '' : ' loose'}" x="${X(p.x)}" y="${Y(p.y)}" width="${p.w * cell}" height="${p.h * cell}" rx="2"/></g>`);
        for (const f0 of room.features || []) {
            if (ROOM_WINDOW_RE.test(f0.name)) continue;
            const f = bldFootprint(f0);
            const ic = mapIcon(f.name);
            parts.push(`<g><title>${escapeHtml(f.name)}</title><rect class="mg-feat" rx="2" x="${X(p.x + f.x) + 1}" y="${Y(p.y + f.y) + 1}" width="${Math.max(2, f.w * cell - 2)}" height="${Math.max(2, f.h * cell - 2)}"/>${ic && cell >= 10 ? `<text class="mg-ft" x="${X(p.x + f.x) + f.w * cell / 2}" y="${Y(p.y + f.y) + f.h * cell / 2 + 3}" text-anchor="middle">${ic}</text>` : ''}</g>`);
        }
        for (const e of room.exits || []) {
            const horiz = e.side === 'N' || e.side === 'S';
            const dx = horiz ? X(p.x + e.at) + 1 : (e.side === 'W' ? X(p.x) - 2 : X(p.x + p.w) - 2), dy = horiz ? (e.side === 'N' ? Y(p.y) - 2 : Y(p.y + p.h) - 2) : Y(p.y + e.at) + 1;
            parts.push(`<g><title>${escapeHtml(e.to)}</title><rect class="bd-door" x="${dx}" y="${dy}" width="${horiz ? cell - 2 : 4}" height="${horiz ? 4 : cell - 2}"/></g>`);
        }
        // a tall, narrow room (a corridor) gets its name along its length
        // The name is wrapped onto up to three lines inside the room (one line along a corridor); a room too small for it shows a number
        // and its whole name goes in the key under the plan.
        const upright = p.w * cell < 70 && p.h >= p.w * 1.8;
        const span = upright ? p.h * cell : p.w * cell;
        const roomName = p.r.info.room, pin = here ? '\uD83D\uDCCD ' : '';
        const nameLines = mapFit(roomName, Math.floor((span - 8) / (9.5 * MAP_CW)) - (here ? 3 : 0), upright ? 1 : Math.max(1, Math.min(3, Math.floor((p.h * cell - 6) / 11)))) || [String(mapKeyNo(keyed, roomName))];
        nameLines[0] = pin + nameLines[0];
        parts.push(upright
            ? `<text class="bd-nm" transform="rotate(90 ${X(p.x) + 6} ${Y(p.y) + 4})" x="${X(p.x) + 6}" y="${Y(p.y) + 4}">${escapeHtml(nameLines[0])}</text>`
            : mapText('bd-nm', X(p.x) + 4, Y(p.y) + 11, nameLines, '', 11));
        // who is in this room: a square of their own where the story placed them, else their name in a corner
        // The list starts below the last line of the room's name (the name may take up to three lines); along a corridor, where the name
        // runs down the left edge, it starts to the right of it.
        const here2 = people.filter(q => q.rkey === p.r.rkey);
        let row = upright ? 0 : nameLines.length - 1;
        const ox = upright ? 12 : 0;
        for (const q of here2) {
            if (Number.isFinite(q.x) && Number.isFinite(q.y) && q.x < p.w && q.y < p.h) {
                const cx = X(p.x + q.x) + cell / 2, cy = Y(p.y + q.y) + cell / 2, r = Math.max(3, cell * 0.34);
                parts.push(`<g><title>${escapeHtml(q.name)}${q.note ? ' — ' + escapeHtml(q.note) : ''}</title><circle class="mg-tok mg-${q.side || 'other'}" cx="${cx}" cy="${cy}" r="${r}"/>${cell >= 14 ? `<text class="mg-in" x="${cx}" y="${cy + 3}" text-anchor="middle">${escapeHtml(q.name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase())}</text>` : ''}</g>`);
            } else {
                // the whole name, wrapped inside the room's width; a name that no longer fits the room's height is a number with its name in the key
                let who = mapWrap(q.name, Math.max(6, Math.floor((p.w * cell - 17 - ox) / (8.5 * MAP_CW))), true);
                if (Y(p.y) + 23 + (row + who.length - 1) * 11 > Y(p.y) + p.h * cell - 2) who = [String(mapKeyNo(keyed, q.name))];
                parts.push(`<g><title>${escapeHtml(q.name)}${q.note ? ' — ' + escapeHtml(q.note) : ''}</title><circle class="mg-tok mg-${q.side || 'other'}" cx="${X(p.x) + 7 + ox}" cy="${Y(p.y) + 20 + row * 11}" r="3.5"/>${mapText('bd-who', X(p.x) + 13 + ox, Y(p.y) + 23 + row * 11, who, '', 11)}</g>`);
                row += who.length;
            }
        }
    }
    let w = W * cell + pad * 2, h = H * cell + pad * 2;
    if (keyed.length) {
        // the key under the plan: the whole names of the rooms that show a number
        w = Math.max(w, 200);
        const key = mapKeySvg(keyed, 0, w, h);
        parts.push(key.svg);
        h = Math.ceil(key.bottom);
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="max-width:100%;height:auto" role="img" aria-label="${escapeHtml(title || 'Building map')}">${parts.join('')}</svg>`;
}

/**
 * The buildings of this world: every building with two or more drawn rooms, the one you are in first.
 * `want`: the building to draw in full (default: yours); the others are listed by name.
 */
function hmsBuildingsPanel(chatId, chat, st, fold = null, want = null) {
    if (!simCfg().buildings || posCfg().mode === 'off' && !(isPlainObject(st.rooms) && Object.keys(st.rooms).length)) return null;
    const tl = hmsTimeline(chat);
    const hud = tl.length ? tl[tl.length - 1].hud : null;
    if (!hud) return null;
    const atlas = atlasSafe(chatId);
    const rooms = bldRooms(st, hud, atlas);
    if (rooms.length < 2) return null;
    const groups = new Map();
    for (const r of rooms) { if (!groups.has(r.info.key)) groups.set(r.info.key, { key: r.info.key, name: r.info.name, rooms: [] }); groups.get(r.info.key).rooms.push(r); }
    const hereKey = posRoomKey(hud);
    const hereInfo = bldInfo(hud.location, atlas);
    const list = [...groups.values()].filter(g => g.rooms.length >= 2 || (hereInfo && g.key === hereInfo.key && g.rooms.length >= 1));
    if (!list.length) return null;
    list.sort((a, b) => ((hereInfo && b.key === hereInfo.key) - (hereInfo && a.key === hereInfo.key)) || (Math.max(...b.rooms.map(r => r.at)) - Math.max(...a.rooms.map(r => r.at))));
    const pick = list.find(g => g.key === want) || list[0];
    // who is where: you and the people the latest positions show, then the others by their agendas
    const people = [];
    // where people stand counts only from the latest reply; older positions would show people who have moved on
    const lastMsg = relReadings(chat).slice(-1)[0];
    const lastData = lastMsg ? getSwipeData(lastMsg) : null;
    const latestPos = lastData && Array.isArray(lastData.pos) && lastData.pos.length && (!lastData.posRoom || lastData.posRoom === hereKey) ? lastData.pos : [];
    for (const q of latestPos) people.push({ name: q.name, x: q.x, y: q.y, side: q.side, note: q.note, rkey: hereKey });
    if (!latestPos.some(q => q.side === 'you') && pick.rooms.some(r => r.rkey === hereKey)) people.push({ name: 'You', side: 'you', rkey: hereKey });
    if (fold) for (const a of fold.agendas.values()) {
        if (!a.where || people.some(q => lockKey(q.name) === a.key || (q.name && lockKey(q.name).split(/\s+/)[0] === a.key.split(/\s+/)[0]))) continue;
        const { best, bs } = bldRoomFor(a.where, pick.rooms);
        if (best && bs >= 0.75) people.push({ name: a.name, side: 'other', rkey: best.rkey, note: a.doing || null });
    }
    const floors = new Map();
    for (const r of pick.rooms) { const z = r.info.floor; if (!floors.has(z)) floors.set(z, { z, label: r.info.flabel || null, rooms: [] }); const f = floors.get(z); f.rooms.push(r); if (!f.label && r.info.flabel) f.label = r.info.flabel; }
    const fl = [...floors.values()].sort((a, b) => b.z - a.z).map(f => {
        const placed = bldLayout(f.rooms);
        return { z: f.z, label: f.label || (f.z === 0 ? 'Ground floor' : f.z < 0 ? 'Below ground' : f.z >= 50 ? 'Roof' : `Floor ${f.z}`), here: f.rooms.some(r => r.rkey === hereKey),
            svg: bldSvg(placed, people, hereKey, `${pick.name}, ${f.label || 'floor ' + f.z}`), rooms: placed.map(p => ({ name: p.r.info.room, joined: p.joined, here: p.r.rkey === hereKey, from: p.r.from })),
            people: people.filter(q => f.rooms.some(r => r.rkey === q.rkey)).map(q => ({ name: q.name, room: (f.rooms.find(r => r.rkey === q.rkey) || {}).info?.room || null, side: q.side })) };
    });
    let vars = '';
    try { vars = hudCardVars(worldOf(worldLines(hud)), chatDisplayCfg()); } catch { vars = ''; }
    return { name: pick.name, key: pick.key, here: !!(hereInfo && pick.key === hereInfo.key), floors: fl, vars,
        others: list.filter(g => g !== pick).map(g => ({ key: g.key, name: g.name, rooms: g.rooms.length })).slice(0, 12) };
}

const NOW_TEMP_TAIL_RE = /[,;]?\s*-?\d{1,3}(?:[.,]\d)?\s*°\s*[CF]\b.*$/i;
/** A weather phrase without the temperature that trails it, or null when nothing is left. */
const nowWeatherWords = (t) => String(t).trim().replace(NOW_TEMP_TAIL_RE, '').trim() || null;
/** A temperature number as the HUD wrote it ("12", "54,5") and its unit letter, in whole degrees Celsius. */
const nowTempC = (num, unit) => { const v = Number(String(num).replace(',', '.')); return Math.round(/f/i.test(unit) ? (v - 32) * 5 / 9 : v); };

/** The moment the story is at, for the panel's dial: time of day, the day, the date as the HUD writes it, how long the last reply took. */
function hmsNowPanel(chat) {
    const tl = hmsTimeline(chat);
    if (!tl.length) return null;
    const cur = tl[tl.length - 1], c = hmsClock(cur.hud);
    if (!c) return null;
    const top = cur.hud.lines.filter(l => !l.block).slice(0, 4).map(l => l.text);
    const line = top.find(x => /\b\d{1,2}:\d{2}\b/.test(x)) || '';
    const tm = line.match(/\b(\d{1,2}):(\d{2})\b/);
    if (!tm) return null;
    const part = (line.match(/\b\d{1,2}:\d{2}\s*\(([^)]{2,24})\)/) || [])[1] || null;
    const dayM = top.join(' | ').match(/\bDay:?\s*(\d{1,5})\b/i);
    const dateM = line.match(/\b(?:\d{1,2}\s+)?(?:January|February|March|April|May|June|July|August|September|October|November|December)(?:\s+\d{1,2}(?!\d))?(?:,?\s+\d{4})?/i);
    let elapsed = null;
    if (tl.length > 1) { const p = hmsClock(tl[tl.length - 2].hud); if (p) { let d = c.minutes - p.minutes; if (!c.dated && d < 0) d += 1440; if (d >= 0 && d < 60 * 1440) elapsed = d; } }
    // the season (a word on the clock's own line or a Season: line, else the month) and a Weather: line, for the clock's sky
    const whole = cur.hud.lines.map(l => l.text).join('\n');
    const sm = line.match(/\b(Spring|Summer|Autumn|Fall|Winter)\b/i) || whole.match(/^Season:\s*(Spring|Summer|Autumn|Fall|Winter)\b/im);
    let season = sm ? sm[1].toLowerCase().replace('fall', 'autumn') : null;
    if (!season && dateM) {
        const mi = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'].findIndex(x => dateM[0].toLowerCase().includes(x));
        season = mi < 0 ? null : mi === 11 || mi <= 1 ? 'winter' : mi <= 4 ? 'spring' : mi <= 7 ? 'summer' : 'autumn';
    }
    const wm = whole.match(/^(?:Weather|Sky|Forecast):\s*([^|\n]{2,40})/im);
    // a temperature on the HUD, in Celsius ("Weather: Light rain, 12°C", "Temp: 54°F")
    let tempC = null;
    const tm2 = whole.match(/^(?:Weather|Sky|Forecast|Temp(?:erature)?)\b[^\n]*?(-?\d{1,3}(?:[.,]\d)?)\s*°\s*([CF])\b/im) || line.match(/(-?\d{1,3}(?:[.,]\d)?)\s*°\s*([CF])\b/);
    if (tm2) tempC = nowTempC(tm2[1], tm2[2]);
    // the weather and the day in detail — the line as the HUD wrote it, the reply before, the sun and the moon
    const wl = whole.match(/^((?:Weather|Sky|Forecast|Temp(?:erature)?)\b[^\n]{0,90})$/im);
    let prevWeather = null, prevTempC = null;
    if (tl.length > 1) {
        const pw = tl[tl.length - 2].hud.lines.map(l => l.text).join('\n');
        const pm = pw.match(/^(?:Weather|Sky|Forecast):\s*([^|\n]{2,40})/im);
        if (pm) prevWeather = nowWeatherWords(pm[1]);
        const pt = pw.match(/^(?:Weather|Sky|Forecast|Temp(?:erature)?)\b[^\n]*?(-?\d{1,3}(?:[.,]\d)?)\s*°\s*([CF])\b/im);
        if (pt) prevTempC = nowTempC(pt[1], pt[2]);
    }
    let world = null;
    try { world = worldOf(worldLines(cur.hud)); } catch { world = null; }
    const sky = nowSky(dateM ? dateM[0] : null, season, world);
    return { minute: (Number(tm[1]) % 24) * 60 + Number(tm[2]), time: `${String(Number(tm[1]) % 24).padStart(2, '0')}:${tm[2]}`, part, day: dayM ? Number(dayM[1]) : null, date: dateM ? dateM[0].trim() : null, elapsed,
        season, weather: wm ? nowWeatherWords(wm[1]) : null, tempC,
        weatherLine: wl ? wl[1].trim() : null, prevWeather, prevTempC, sun: sky.sun, moon: sky.moon, weekday: sky.weekday };
}

// Where each world stands on the globe, for the length of its days (a fantasy world gets a temperate 45°)
const WORLD_LAT = { cote: 35.6, potter: 56.8, scp: 70.2, skyrim: 61, darksouls: 50, mushoku: 45, rezero: 45, overlord: 45, undertale: 45 };
const SKY_MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const MOON_NAMES = [['New moon', '\uD83C\uDF11'], ['Waxing crescent', '\uD83C\uDF12'], ['First quarter', '\uD83C\uDF13'], ['Waxing gibbous', '\uD83C\uDF14'], ['Full moon', '\uD83C\uDF15'], ['Waning gibbous', '\uD83C\uDF16'], ['Last quarter', '\uD83C\uDF17'], ['Waning crescent', '\uD83C\uDF18']];
/** Sunrise and sunset for the date (or the middle of the season), at the world's latitude, in local sun time; the moon and the weekday when the date has a year. */
function nowSky(dateText, season, world) {
    const out = { sun: null, moon: null, weekday: null };
    const t = String(dateText || '').toLowerCase();
    const mi = SKY_MONTHS.findIndex(m => t.includes(m));
    const dm = t.match(/\b(\d{1,2})\b(?!\s*:)/);
    const ym = t.match(/\b(1[0-9]{3}|2[0-9]{3})\b/);
    let doy = null, from = null;
    if (mi >= 0) { const d = dm ? Math.min(31, Number(dm[1])) : 15; doy = Math.round(mi * 30.44 + d); from = 'date'; }
    else if (season) { doy = { winter: 15, spring: 105, summer: 196, autumn: 288 }[season] ?? null; from = 'season'; }
    if (doy !== null) {
        const lat = (WORLD_LAT[world] ?? 45) * Math.PI / 180;
        const decl = -23.44 * Math.PI / 180 * Math.cos(2 * Math.PI * (doy + 10) / 365);
        const x = -Math.tan(lat) * Math.tan(decl);
        if (x >= 1) out.sun = { polar: 'night', from, lat: Math.round(lat * 180 / Math.PI) };
        else if (x <= -1) out.sun = { polar: 'day', from, lat: Math.round(lat * 180 / Math.PI) };
        else { const hrs = Math.acos(x) * 180 / Math.PI / 15; out.sun = { rise: Math.round((12 - hrs) * 60), set: Math.round((12 + hrs) * 60), from, lat: Math.round(lat * 180 / Math.PI) }; }
    }
    if (mi >= 0 && dm && ym) {
        const when = Date.UTC(Number(ym[1]), mi, Number(dm[1]), 12);
        if (Number.isFinite(when)) {
            const age = (((when - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % 29.530588853 + 29.530588853) % 29.530588853;
            const i = Math.floor(((age + 1.845) % 29.530588853) / 3.6913);
            out.moon = { name: MOON_NAMES[i][0], icon: MOON_NAMES[i][1], age: Math.round(age) };
            out.weekday = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(when).getUTCDay()];
        }
    }
    return out;
}

/**
 * How far the people elsewhere are from the room you are in, counted in doors through the building the story
 * drew. It costs no tokens to keep, and it gives "nobody jumps between places" something to stand on.
 */
function bldWay(chatId, chat, st, fold) {
    const out = new Map();
    if (!simCfg().buildings || !fold || !fold.agendas || !fold.agendas.size) return out;
    const tl = hmsTimeline(chat);
    const hud = tl.length ? tl[tl.length - 1].hud : null;
    if (!hud) return out;
    const atlas = chatId ? atlasSafe(chatId) : null;
    const hereInfo = bldInfo(hud.location, atlas);
    const hereKey = posRoomKey(hud);
    if (!hereInfo || !hereKey) return out;
    const rooms = bldRooms(st, hud, atlas).filter(r => r.info.key === hereInfo.key);
    const here = rooms.find(r => r.rkey === hereKey);
    if (!here || rooms.length < 2) return out;
    const linked = (a, b) => (a.room.exits || []).some(e => bldNameHit(e.to, b) >= 0.75) || (b.room.exits || []).some(e => bldNameHit(e.to, a) >= 0.75);
    const dist = new Map([[here.rkey, 0]]);
    const queue = [here];
    while (queue.length) { const cur = queue.shift(); for (const r of rooms) if (!dist.has(r.rkey) && linked(cur, r)) { dist.set(r.rkey, dist.get(cur.rkey) + 1); queue.push(r); } }
    for (const a of fold.agendas.values()) {
        if (!a.where) continue;
        const { best, bs } = bldRoomFor(a.where, rooms);
        if (!best || bs < 0.75) continue;
        const d = dist.get(best.rkey);
        out.set(a.key, best.rkey === here.rkey ? 'in this room' : d === 1 ? 'next door' : d > 1 ? `${d} rooms` : best.info.floor !== here.info.floor ? 'another floor' : 'elsewhere in this building');
    }
    return out;
}

/** For the room the story is about to draw: the rooms of the same building it already drew, so a door can name them. */
function bldKnownNames(st, hud, chatId) {
    if (!simCfg().buildings || !hud) return null;
    const atlas = chatId ? atlasSafe(chatId) : null;
    const info = bldInfo(hud.location, atlas);
    if (!info) return null;
    const names = bldRooms(st, hud, atlas).filter(r => r.info.key === info.key && r.rkey !== posRoomKey(hud)).map(r => r.info.room);
    return names.length ? { building: info.name, names: [...new Set(names)].slice(0, 24) } : { building: info.name, names: [] };
}

