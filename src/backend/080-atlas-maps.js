// ───────────────────────────── The atlas: the bots' location books as a map ─────────────────────────────
// All four HMS bots write their places the same way: an entry per node, opening with
//   ◆ TIER n — KIND [FLAGS]      ◈ PATH: Root → Zone → Site → (Floor) → Room
// then prose, "## ◈ TIER n NAVIGATION" / "## ◈ SCENE ANCHORS" lists, "## LINKED ENTRIES",
// and [SURVEILLANCE] / [ACCESS & HOURS] / [WHO'S USUALLY HERE] (or the world's own) blocks.
// The extension reads those entries from the lorebooks the chat already loads (no extra calls),
// builds the node graph, finds the HUD's ◆ location in it, and draws it in the Map card.

const ATLAS_TIER_RE = /^\s*◆\s*TIER\s*(\d+)(?:\s*\/\s*\d+)?\s*[—–-]+\s*([^\n]*)$/m;
const ATLAS_SPECIAL_RE = /^\s*◆\s*(SPECIAL)\s*[—–-]+\s*([^\n]*)$/m;      // a place outside the tiers ("◆ SPECIAL — FLOATING FORTRESS")
const ATLAS_OVERLAY_RE = /^\s*◆\s*([^\n]*?OVERLAY[^\n]*?)\s*[—–-]+\s*TIER\s*(\d+)/m;
const ATLAS_PATH_RE = /^\s*◈\s*PATH:\s*(.+)$/m;
const ATLAS_NEAR_RE = /^\s*◈\s*NEARBY:\s*(.+)$/gm;
const ATLAS_STAGE_RE = /^#{2,4}\s*◈?\s*STAGE\s+(\d+)\s+OF\s+(.+?)\s*$/im;
const ATLAS_ARROW = /\s*(?:→|->|⟶|➜)\s*/;
const ATLAS_STOP = new Set(['the', 'a', 'an', 'of', 'and', 'in', 'on', 'at', 'to', 'for', 'generic']);
// Words too common to identify a place on their own ("Library" alone is not "Forbidden Library").
const ATLAS_COMMON = new Set(['room', 'rooms', 'hall', 'house', 'city', 'town', 'village', 'forest', 'tower', 'district', 'building', 'floor', 'area', 'zone', 'gate', 'street', 'road',
    'square', 'market', 'palace', 'castle', 'temple', 'church', 'garden', 'gardens', 'park', 'wing', 'quarter', 'quarters', 'office', 'study', 'library', 'kitchen', 'camp', 'deck',
    'island', 'islands', 'cave', 'caves', 'world', 'kingdom', 'empire', 'shop', 'store', 'inn', 'bridge', 'river', 'lake', 'ruins', 'grounds', 'center', 'centre', 'main', 'old', 'new', 'great', 'grand', 'upper', 'lower']);
const atlasCache = new Map();     // chatId -> { pool, atlas }

function atlasTitle(s) {
    const t = String(s || '').replace(/\s+/g, ' ').trim();
    if (/[a-z]/.test(t)) return t;
    return t.toLowerCase().split(' ').map((w, i) => (i > 0 && ATLAS_STOP.has(w) ? w : w.replace(/^([("'‘“]?)(\p{L})/u, (m, a, b) => a + b.toUpperCase()))).join(' ')
        .replace(/\b(Mc)(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}
function atlasNorm(s) {
    return String(s || '').toLowerCase().normalize('NFKC').replace(/\([^)]*\)/g, ' ').replace(/\[[^\]]*\]/g, ' ').replace(/['’]s\b/g, 's').replace(/[^\p{L}\p{N}&]+/gu, ' ').trim().replace(/^the\s+/, '').replace(/\s+/g, ' ');
}
/** A name taken apart: its plain form and its words. A book repeats the same few thousand names, so each is taken apart once. */
const atlasNames = new Map();
function atlasName(s) {
    const k = String(s || '');
    let v = atlasNames.get(k);
    if (!v) {
        const norm = atlasNorm(k);
        // words compared without a plural "s" ("Time Towers" is "Time Tower")
        v = { norm, words: new Set(norm.split(' ').filter(w => w && !ATLAS_STOP.has(w)).map(w => (w.length > 4 && /[^s]s$/.test(w) ? w.slice(0, -1) : w))) };
        if (atlasNames.size >= 20000) atlasNames.clear();
        atlasNames.set(k, v);
    }
    return v;
}
const atlasTokens = (s) => atlasName(s).words;
/** How alike two place names are, 0..1: "Main Building" ~ "The Main School Building", "Lugunica" ~ "Dragon Kingdom of Lugunica". */
function atlasSim(a, b) {
    const { norm: na, words: ta } = atlasName(a), { norm: nb, words: tb } = atlasName(b);
    if (!na || !nb) return 0;
    if (na === nb) return 1;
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

/** Where a separator next stands in a text, outside of brackets: [from, to], or null. */
function atlasSepAt(text, sep, start = 0) {
    let deep = 0;
    for (const m of text.slice(start).matchAll(new RegExp(`[()[\\]]|${sep.source}`, 'g'))) {
        if (m[0] === '(' || m[0] === '[') deep++;
        else if (m[0] === ')' || m[0] === ']') deep = Math.max(0, deep - 1);
        else if (!deep) return [start + m.index, start + m.index + m[0].length];
    }
    return null;
}
function atlasSplit(text, sep) {
    const out = [];
    let from = 0;
    for (let at; (at = atlasSepAt(text, sep, from)); from = at[1]) out.push(text.slice(from, at[0]).trim());
    out.push(text.slice(from).trim());
    return out.filter(Boolean);
}
/** One PATH segment: a place (with its other names), a qualifier like "(Second Floor)", or several places at once ("[Rimuru Town / Rimuru City]"). */
function atlasSeg(raw) {
    let s = String(raw || '').trim();
    if (/^\(.*\)$/.test(s)) return { qual: s.slice(1, -1).trim(), q: 'paren', name: '', alts: [], flags: [] };
    if (/^\[.*\]$/.test(s)) {
        const each = s.slice(1, -1).split(/\s+\/\s+/).map(atlasSeg).filter(x => x.name);
        return { qual: s.slice(1, -1).trim(), q: 'bracket', name: '', alts: [], flags: [], ...(each.length > 1 ? { each } : {}) };
    }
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
        if ((m = line.match(/^\*\*\[?([^*\[\]\n]{2,60}?)\]?:?\*\*:?\s*(.*)$/)) && (m[2] === '' || /:\*\*|\*\*:/.test(line) || (/SCENE ANCHORS|LINKED ENTRIES/i.test(m[1]) && /^\([^)]*\)$/.test(m[2])))) {
            out.push(cur); cur = { head: m[1].trim(), tag: null, lines: m[2] ? [m[2]] : [] }; continue;
        }
        cur.lines.push(line);
    }
    out.push(cur);
    return out;
}
/** One listed place: "NAME — note", "**Name** *(note)*" or "**Name:** note". */
function atlasItem(text) {
    let name, note;
    const bm = text.match(/^(the\s+)?\*\*([^*]+?)\*\*:?\s*(.*)$/i), dash = atlasSepAt(text, /\s+[—–]\s+/);
    // "Priestella *(canal city, western border)*": the italic bracket is a note, not part of the name
    const im = !bm && !dash && text.match(/^(.+?)\s*[*_]\(([^)]*)\)[*_]\s*$/);
    if (bm) { name = (bm[1] || '') + bm[2].replace(/:\s*$/, ''); note = bm[3]; }
    else if (im) { name = im[1]; note = im[2]; }
    else { name = dash ? text.slice(0, dash[0]) : text; note = dash ? text.slice(dash[1]) : ''; }
    note = atlasPlain(note.replace(/^\s*[—–:-]\s*/, '').replace(/^\*\((.*)\)\*$/, '$1').replace(/^\((.*)\)$/, '$1')).trim();
    return { name: atlasTitle(name.replace(/\*+/g, '').trim()).replace(/^the /, 'The '), note };
}
// "- **Central Continent** (human heartland) · **Demon Continent** (deadliest)": several places on one line
const ATLAS_ONE_OF_SEVERAL = /^(?:the\s+)?\*\*[^*]+\*\*(?:\s*\([^)]*\))?\.?$/i;
/** The items of a list, continuation lines joined. With `nest`, an indented item goes into the `sub` of the one above it. */
function atlasList(lines, nest = false) {
    const rows = [];
    for (const l of lines) {
        const m = l.match(/^(\s*)[-•*]\s+(.*)$/);
        if (m) rows.push({ pad: m[1].length, text: m[2] });
        else if (rows.length && /^\s{2,}\S/.test(l)) rows[rows.length - 1].text += ' ' + l.trim();
    }
    const out = [], open = [];
    for (const { pad, text } of rows) {
        const several = atlasSplit(text, /\s+·\s+/);
        const items = (several.length > 1 && several.every(t => ATLAS_ONE_OF_SEVERAL.test(t)) ? several : [text]).map(atlasItem).filter(x => x.name && x.name.length <= 80);
        if (!items.length) continue;
        while (open.length && open[open.length - 1].pad >= pad) open.pop();
        const up = nest && open.length ? open[open.length - 1].item : null;
        if (up) up.sub = [...(up.sub || []), ...items]; else out.push(...items);
        open.push({ pad, item: items[items.length - 1] });
    }
    return out;
}
/** Book text without its markdown: no **bold** or *(italic)* marks, list dashes as bullets. */
const atlasPlain = (t) => String(t || '').replace(/\*\*/g, '').replace(/(^|[\s(\[])\*([^*\n]+?)\*(?=$|[\s).,;:!?\]])/gm, '$1$2').replace(/^\s*[-*]\s+/gm, '• ').replace(/[ \t]+\n/g, '\n');
const atlasText = (lines, max) => { const t = atlasPlain(lines.filter(l => !/^\s*-{3,}\s*$/.test(l)).join('\n')).replace(/\n{3,}/g, '\n\n').trim(); return max && t.length > max ? t.slice(0, t.lastIndexOf(' ', max)) + '…' : t; };

const ATLAS_NAV_RE = /NAVIGATION|^◈\s*(ADDITIONAL\s+)?TIER\s*\d|^KEY (AREAS|LOCATIONS)$/i;
const ATLAS_LAYOUT_RE = [/FOUR WALLS|LAYOUT|FLOOR PLAN/i, /^INTERIOR$|PHYSICAL DESCRIPTION/i, /APPEARANCE|ARCHITECTURE|GEOGRAPHY/i];
const ATLAS_META_RE = /ATMOSPHERE|APPEARANCE|FUNCTION|AVAILABILITY|SECURITY|INHABITANTS|WHO LIVES|DANGER|ACCESS|CULTURE|SENSORY|HAZARD|THREAT/i;
// a listed line that tells something about the place above it ("**Access:** only the Emperor knows it"), not a place
const ATLAS_LABEL_RE = /^(?:the )?(?:access|secrets?|rules?|notes?|history|security|surveillance|hours|purpose|function|atmosphere|appearance|layout|dangers?|hazards?|population)$/i;
const ATLAS_SKIP_RE = /LLM RULES|ROLE IN|TRIVIA|SYSTEM LOGIC|HISTORY|BACKSTORY|NARRATOR|INTEGRATION|INHERITS|REVEAL GATE|DYNAMIC/i;

// "a day's ride" or "a few doors" in front of a direction
const ATLAS_FAR = "(?:(?:about|less than|some|nearly|almost) )?(?:an?|half an?|a few|one|two|three|four|five|several|\\d+) (?:hour|day|minute|week|door|street|step|mile|kilomet(?:er|re))s?(?:['’]s?)?(?: (?:walk|ride|march|journey))? ";
const ATLAS_DIR_RE = new RegExp(`^(?:${ATLAS_FAR})?(?:(?:just|far|due|to the|up|down|out) )*(north|south)?(?:[- ]?(east|west))?(?: (?:through|across|along|past|to|toward|towards|into|on|at|up|out|down|over|under|below|behind|beyond|by|from|in)\\b.*)?$`, 'i');
/** The way a neighbour lies, from the bracket after its name: "north-east, across the border; ..." is "ne". Only a plain direction counts ("southern trade city" is none). */
function atlasDir(note) {
    for (const part of String(note || '').split(/[;—–]/)[0].split(',')) {
        const m = part.trim().replace(/\s+/g, ' ').match(ATLAS_DIR_RE);
        if (m && (m[1] || m[2])) return ((m[1] || '').charAt(0) + (m[2] || '').charAt(0)).toLowerCase();
    }
    return null;
}
/** The paths an entry stands for: a step like "[Rimuru Town / Rimuru City]" is each of these places in turn. */
function atlasPaths(segs) {
    let out = [[]];
    for (const s of segs) out = (s.each || [s]).flatMap(x => out.map(p => [...p, x])).slice(0, 60);
    return out;
}
/** The paragraph under a line that is only a place's name in bold ("**The Gnarled Thicket** (*its old name*)"), or ''. */
function atlasUnderName(content, name) {
    const L = content.split('\n');
    const at = L.findIndex(l => { const m = l.match(/^\s*\*\*([^*]+)\*\*\s*(?:\([^)]*\))?\s*:?\s*$/); return m && atlasSim(m[1], name) >= 0.8; });
    if (at < 0) return '';
    const end = L.findIndex((l, i) => i > at && /^\s*(#|\*\*|\[|◆|◈|-{3})/.test(l));
    return atlasParagraph(L.slice(at + 1, end < 0 ? L.length : end)) || '';
}
/** The first paragraph of some lines: no list, no mark, no rule. */
const atlasParagraph = (lines) => lines.join('\n').split(/\n\s*\n/).filter(p => !/^\s*(?:[-•*]\s|---)/.test(p)).map(p => atlasPlain(p.replace(/\s*\n\s*/g, ' ')).trim()).find(p => p && !/^[*\[_-]/.test(p)) || '';

// What an entry says about the ground a town stands on, and the floor a room is on, for the drawn map: short marks, never the text itself.
const ATLAS_WAY = '(north-?east|north-?west|south-?east|south-?west|north|south|east|west)';
const ATLAS_DEGREES = { east: 0, southeast: 45, south: 90, southwest: 135, west: 180, northwest: 225, north: 270, northeast: 315 };
const ATLAS_SHORE_RE = new RegExp(`${ATLAS_WAY}ern shore`, 'i'), ATLAS_HARBOUR_RE = /\b(harbou?r|seaport|port city|port town|on the coast|docks)\b/i;
const ATLAS_KEEP_RE = new RegExp(`(?:castle|citadel|palace|keep)[^.|]{0,40}\\bin the ${ATLAS_WAY}\\b`, 'i');
const ATLAS_GROUND = [['canals', /\bcanals?\b/i], ['river', /\briver\b/i], ['hill', /\b(plateau|hill|slope|high ground)\b/i], ['wall', /\b(city walls?|the walls|walled|ramparts?|fortress city)\b/i],
    ['snow', /\b(snow|frozen|ice-bound)\b/i], ['sand', /\b(desert|dunes)\b/i]];
const ATLAS_FLOORS = [[-1, /\b(?:in|to|under) (?:the|its) (?:deep )?(?:basement|cellars?)\b|\bunderground\b/i], [0, /\bground[- ]floor\b/i], [2, /\bsecond floor\b/i], [3, /\bthird floor\b/i], [1, /\b(upstairs|upper floors?|first floor|top floor)\b/i]];
/** { sea (degrees, 0 = east, 90 = south; -1 = on the water, side unknown), keep (the side its castle stands on), canals, river, hill, wall, snow, sand }, or null. */
function atlasGround(t) {
    const g = {}, way = (m) => ATLAS_DEGREES[m[1].toLowerCase().replace('-', '')], shore = t.match(ATLAS_SHORE_RE), keep = t.match(ATLAS_KEEP_RE);
    if (shore) g.sea = (way(shore) + 180) % 360;        // on the eastern shore of a lake the water is in the west
    else if (ATLAS_HARBOUR_RE.test(t)) g.sea = -1;
    if (keep) g.keep = way(keep);
    for (const [k, re] of ATLAS_GROUND) if (re.test(t)) g[k] = 1;
    return Object.keys(g).length ? g : null;
}
const atlasFloorIn = (t) => { const f = ATLAS_FLOORS.find(([, re]) => re.test(t)); return f ? f[0] : null; };

/** One entry as places (or as overlays to add to one): one for each path it stands for, usually one. */
function atlasParseEntry(e) {
    // a switched-off entry is not a place (the book's meta notes are often off and constant)
    if (e && (e.enabled === false || e.disable === true || e.disabled === true)) return [];
    const c = String(e.content || '');
    const pm = c.match(ATLAS_PATH_RE);
    if (!pm) return [];
    const om = c.match(ATLAS_OVERLAY_RE), tm = c.match(ATLAS_TIER_RE) || (om ? null : c.match(ATLAS_SPECIAL_RE));
    if (!tm && !om) return [];
    // a segment that is neither a place nor a qualifier ("()", "[ ]", only marks) is dropped
    const segs = pm[1].split(ATLAS_ARROW).map(s => s.trim()).filter(Boolean).map(atlasSeg).filter(s => s.name || s.qual);
    if (!segs.some(s => s.name || s.each)) return [];
    const last = segs[segs.length - 1], names = (last.each || [last]).map(s => s.name), stage = c.match(ATLAS_STAGE_RE);
    const secs = atlasSections(c), said = c.replace(ATLAS_NEAR_RE, '').replace(ATLAS_PATH_RE, '').replace(/\s+/g, ' ');
    const node = {
        ground: atlasGround(said), floor: atlasFloorIn(said),
        overlay: !tm, overlayKind: om ? atlasTitle(om[1].replace(/\s*OVERLAY\s*$/i, '').trim()) : null,
        // keys as the book wrote them, cleaned: stray backticks, spaces, empty ones from a double comma
        tier: Number(tm ? tm[1] : om[2]) || segs.filter(s => s.name || s.each).length, kind: '', flags: [], keys: atlasKeys(e.key), comment: String(e.comment || ''), title: '',
        summary: '', body: '', meta: {}, extra: {}, nav: [], anchors: [], linked: [], walls: '', stage: stage ? { n: Number(stage[1]), of: atlasTitle(stage[2]) } : null,
        // the ◈ NEARBY lines: "The Hot Spring (north, up the path; ...)" or a whole path to a place elsewhere
        near: [...c.matchAll(ATLAS_NEAR_RE)].flatMap(m => atlasSplit(m[1], /\s+·\s+/)).map(t => {
            const m = t.match(/^(.*?)\s*(?:\((.*)\))?\s*$/);
            return { path: m[1].split(ATLAS_ARROW).map(atlasSeg).filter(x => x.name), dir: atlasDir(m[2]) };
        }).filter(x => x.path.length)
    };
    if (tm) {
        const kindRaw = tm[2].trim();
        node.flags = [...kindRaw.matchAll(/\[([^\]]+)\]/g)].map(m => m[1].trim()).concat(last.flags || []);
        node.kind = kindRaw.replace(/\[[^\]]*\]/g, '').replace(/\([^)]*\)/g, '').trim();
    }
    const layout = [];
    for (const s of secs) {
        if (s.tag) { const t = atlasText(s.lines); if (t && !node.meta[s.tag]) node.meta[s.tag] = t; continue; }
        const head = s.head.replace(/^◈\s*/, '◈ ').trim();
        if (ATLAS_NAV_RE.test(head)) { node.nav.push(...atlasList(s.lines, true)); continue; }
        if (/SCENE ANCHORS/i.test(head)) { node.anchors.push(...atlasList(s.lines)); continue; }
        if (/^LINKED ENTRIES/i.test(head)) { node.linked.push(...atlasList(s.lines)); continue; }
        // the entry's own heading is its first one, also when it is worded differently from the name in the path
        const own = !!head && !node.title && !node.overlay && ![ATLAS_SKIP_RE, ATLAS_META_RE, ...ATLAS_LAYOUT_RE].some(re => re.test(head));
        if (own) node.title = atlasTitle(head);
        if (!node.summary && (!head || own || names.some(n => atlasSim(head, n) > 0.5))) {
            node.summary = node.overlay ? atlasText(s.lines) : atlasParagraph(s.lines);
            if (node.summary) continue;
        }
        if (!head || ATLAS_SKIP_RE.test(head)) continue;
        if (node.overlay && !node.body) node.body = atlasText(s.lines);
        for (let i = 0; i < ATLAS_LAYOUT_RE.length; i++) if (ATLAS_LAYOUT_RE[i].test(head)) layout.push({ rank: i, text: atlasText(s.lines, 1200) });
        if (ATLAS_META_RE.test(head) && Object.keys(node.extra).length < 4) {
            const t = atlasText(s.lines); if (t) node.extra[atlasTitle(head.replace(/[:*]+$/, '').replace(/\s*\([^)]*\)\s*$/, ''))] = t;
        }
    }
    const best = layout.filter(l => l.text).sort((a, b) => a.rank - b.rank)[0];
    if (best) node.walls = best.text;
    const surv = node.meta.SURVEILLANCE || null;
    node.surv = surv ? { level: atlasSurvLevel(surv), text: surv } : null;
    return atlasPaths(segs).map(p => {
        const one = { ...node, segs: p, meta: { ...node.meta }, extra: { ...node.extra } };
        if (!last.each) return one;
        // several places in one entry: each keeps the keys that name it, and the paragraph under its own name where there is one
        const me = p[p.length - 1], isNamed = (k, x) => atlasSim(k, x.name) >= 0.75;
        return { ...one, keys: node.keys.filter(k => isNamed(k, me) || !last.each.some(x => isNamed(k, x))), summary: atlasUnderName(c, me.name) || node.summary };
    });
}

/** Lorebook keys tidied: "`Lugunica" → "Lugunica", " Glacia" → "Glacia", "The Water Cage,, Cell 404" → two keys, and of a key that is a path ("Lugunica → Flanders") the place it names. */
function atlasKeys(k) {
    const list = Array.isArray(k) ? k : typeof k === 'string' ? [k] : [];
    const out = [];
    for (const raw of list) for (const part of String(raw ?? '').split(/\s*,\s*/)) {
        const t = part.replace(/[`´]+/g, '').split(ATLAS_ARROW).pop().replace(/\s+/g, ' ').trim();
        if (t && t.length <= 80 && !out.includes(t)) out.push(t);
    }
    return out;
}
// One world's names the books write two ways ("Od Lagna" is "World of Od Lagna"; a hub's "The Administrative Hub"
// is its wing's "Administrative Wing")
const ATLAS_ALIAS = [[/^(the )?(world of )?od lagna$/i, 'od lagna'], [/^the administrative (hub|wing)$|^administrative (hub|wing)$/i, 'administrative'], [/^(the )?restricted (zones?|areas?)$/i, 'restricted']];
function atlasAliasKey(name) { const t = String(name || '').trim(); for (const [re, k] of ATLAS_ALIAS) if (re.test(t)) return k; return null; }
/** How well some names fit a place, 0..1. Its own names count fully, its lorebook keywords a little less (a mansion's keys can name its library). */
function atlasScore(n, names) {
    const own = n.alts && n.alts.length ? n.alts : [n.name || ''];
    if (names.some(b => { const k = atlasAliasKey(b); return k && own.some(a => atlasAliasKey(a) === k); })) return 1;
    return Math.max(0, ...own.map(a => Math.max(...names.map(b => atlasSim(a, b)))), ...(n.keys || []).map(a => 0.95 * Math.max(...names.map(b => atlasSim(a, b)))));
}
/** Finds the places a name could mean without trying every one: atlasScore is 0 for a place that shares no word with it. */
function atlasIndex() {
    const at = new Map(), order = new Map();
    const marks = (name) => { const { norm, words } = atlasName(name), k = atlasAliasKey(name); return norm ? [`=${norm}`, ...words, ...(k ? [`~${k}`] : [])] : []; };
    return {
        add(n) {
            if (!order.has(n)) order.set(n, order.size);
            for (const name of [...(n.alts && n.alts.length ? n.alts : [n.name || '']), ...(n.keys || [])]) for (const m of marks(name)) { if (!at.has(m)) at.set(m, new Set()); at.get(m).add(n); }
        },
        /** the places that share a word with one of the names, in the book's order */
        find(names) { return [...new Set(names.flatMap(marks).flatMap(m => [...(at.get(m) || [])]))].sort((a, b) => order.get(a) - order.get(b)); }
    };
}
/**
 * The node graph from every location entry in the chat's lorebooks, however each book spells its paths.
 * std: the list of a standard map (082) that the book is laid over, for the map only; its places stand where the list has them.
 */
function atlasBuild(entries, std = null) {
    const raws = [];
    // one entry the reader cannot follow is left out; it never takes the whole atlas with it
    let skipped = 0;
    const safely = (fn) => { try { return fn(); } catch { skipped++; return undefined; } };
    (entries || []).forEach((e, i) => { for (const n of safely(() => atlasParseEntry(e)) || []) { n.order = i; raws.push(n); } });
    if (!std && !raws.some(r => !r.overlay)) return null;
    const nodes = new Map(), roots = [], index = atlasIndex(), copies = new Map();
    const real = (segs) => segs.filter(s => s.name);
    // a qualifier, or a name of marks only, is no place
    const namesOf = (seg) => (seg && Array.isArray(seg.alts) && seg.alts.length ? seg.alts : seg && seg.name ? [seg.name] : null);
    const score = (n, seg) => { const names = namesOf(seg); return n && names ? atlasScore(n, names) : 0; };
    const pick = (list, seg, min) => { let best = null, bs = min; for (const n of list) { const s = score(n, seg); if (s >= bs) { bs = s; best = n; } } return best; };
    const like = (seg) => index.find(namesOf(seg) || []);
    const childOf = (pid, seg, min = 0.75) => pick(like(seg).filter(n => n.parent === pid), seg, min);
    const anywhere = (seg) => pick(like(seg), seg, 0.86);
    const lift = (n) => { const out = []; for (let p = nodes.get(n.parent); p && out.length < 40; p = nodes.get(p.parent)) out.push(p); return out; };      // the places around it, nearest first
    const add = (pid, seg, extra = {}, given = null) => {
        const id = given || lockKey(`${pid === null ? '' : pid + ' > '}${atlasNorm(seg.name)}`) || lockKey(`${pid} > ${nodes.size}`);
        const n = { id, name: seg.name, alts: seg.alts, keys: [], parent: pid, children: [], tier: 0, kind: '', flags: [...(seg.flags || [])], level: null, stub: true,
            summary: '', meta: {}, extra: {}, nav: [], anchors: [], linked: [], walls: '', surv: null, generic: false, near: [], stage: null, title: '', ...extra };
        nodes.set(id, n);
        if (pid === null) roots.push(id); else nodes.get(pid).children.push(id);
        index.add(n);
        return n;
    };
    const beyond = (pid, seg) => (std && pid !== null && standardPlain(seg.name) ? pick(like(seg).filter(n => standardOnWay(nodes, nodes.get(pid), n)), seg, 0.86) : anywhere(seg));
    // a path walked from the root: each place found among the last one's children, else anywhere, else noted as implied
    const walk = (segs, create) => {
        let cur = null, qual = null, quals = [];
        for (const sg of segs) {
            if (sg.q || !sg.name) { if (sg.qual) { qual = sg.qual; quals.push(sg); } continue; }
            let n = childOf(cur, sg) || beyond(cur, sg);
            if (n && n.id === cur) {
                if (!create || atlasScore({ alts: n.alts }, namesOf(sg)) >= 0.86) { qual = null; continue; }      // "World of Od Lagna → Od Lagna"
                n = null;                                                  // only a keyword of the place around it ("Conflict Zone → Markien"): a place in it
            }
            if (!n) { if (!create) return null; n = add(cur, sg, { level: qual && !/^(any|outside)\b/i.test(qual) ? atlasTitle(qual) : null, tier: 0 }); }
            cur = n.id; qual = null;
        }
        return { cur, qual, quals };
    };
    // a root that other books only name at the start of their paths ("The Human World → ...") and that has its own entry deeper down: the same place
    const impliedRoot = (seg, pid) => {
        const n = like(seg).find(m => m.parent === null && m.stub && atlasName(m.name).norm === atlasName(seg.name).norm);
        if (!n || n.id === pid || lift(nodes.get(pid)).includes(n)) return null;
        roots.splice(roots.indexOf(n.id), 1); n.parent = pid; nodes.get(pid).children.push(n.id);
        return n;
    };
    // a place the list has further in than the book ("Lugunica → Fleur" is in the Lifaus Plains there), or further out: the only one of that name on the same way
    const standing = (pid, seg) => {
        const up = nodes.get(pid), c = like(seg).filter(n => n.std !== undefined && score(n, seg) >= 0.95 && (lift(n).includes(up) || (n.parent !== null && lift(up).includes(nodes.get(n.parent)))));
        return c.length === 1 ? c[0] : null;
    };
    const stood = std ? standardSeed(std, add) : null;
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
        const same = childOf(pid, last, 0.86) || (pid === null ? anywhere(last) : impliedRoot(last, pid) || (std && standing(pid, last)));
        const data = { tier: r.tier, kind: r.kind, flags: [...new Set([...(r.flags || [])])], keys: r.keys, comment: r.comment, summary: r.summary, meta: r.meta, extra: r.extra,
            nav: r.nav, anchors: r.anchors, linked: r.linked, walls: r.walls, surv: r.surv, near: r.near, stage: r.stage, ground: r.ground, floor: r.floor, title: r.title, generic, stub: false, path: segs.map(s => s.name || `(${s.qual})`) };
        let n = same;
        if (same) {
            // the same place again (a META copy, a second spelling): keep the fuller text, add the rest
            const keep = same.stub || (r.summary || '').length > (same.summary || '').length;
            const near = [...same.near, ...r.near], stage = same.stage || r.stage, ground = same.ground || r.ground ? { ...same.ground, ...r.ground } : null, floor = same.floor ?? r.floor;
            Object.assign(same, keep ? { ...data, nav: [...same.nav, ...r.nav], meta: { ...r.meta, ...same.meta }, extra: { ...same.extra, ...r.extra }, near, stage, ground, floor }
                : { nav: [...same.nav, ...r.nav], keys: [...same.keys, ...r.keys], meta: { ...r.meta, ...same.meta }, extra: { ...r.extra, ...same.extra }, flags: [...new Set([...same.flags, ...r.flags])], near, stage, ground, floor });
            same.alts = [...new Set([...(same.alts || []), ...last.alts])];
            if (!same.level && level) same.level = level;
            index.add(same);
        } else n = add(pid, last, { ...data, level });
        copies.set(r.order, [...(copies.get(r.order) || []), n.id]);
    });
    // one entry for a place in several others ("[Rimuru Town / Rimuru City] → The Central Plaza"): each knows its copies
    for (const ids of copies.values()) if (ids.length > 1) for (const id of ids) nodes.get(id).also = ids.filter(x => x !== id);
    // overlays (population and fauna, and the like) join the place they describe
    for (const r of raws.filter(x => x.overlay)) safely(() => {
        const w = walk(r.segs, false);
        const n = w && w.cur !== null ? nodes.get(w.cur) : null;
        if (!n) return;
        const text = r.summary || Object.values(r.extra)[0] || r.body;
        if (text) n.extra[r.overlayKind || 'Notes'] = text;
    });
    if (std) standardSet(std, nodes, stood, false);
    // the navigation lists set the order inside a place; a listed place with no entry becomes a dotted stub.
    // A listed name is looked for inside the place and among its direct neighbours only: "Throne Room" in
    // Lugunica's palace is not Vollachia's, and a wrong link is worse than a dotted tile.
    // A listed name the book spells differently from its entry ("Roswaal's Office" / "Roswaal's Study")
    // is that entry when it is a direct room nothing else in the list claims and only the plain nouns differ.
    const distinct = (t) => [...atlasTokens(t)].filter(w => w.length >= 4 && !ATLAS_COMMON.has(w));
    const wordsOf = (names) => new Set(names.flatMap(a => [...atlasTokens(a)]));
    const arrange = (n) => {
        // how far a place is from this one: 1 for a room of it, more for deeper ones, last its neighbours; 0 when it is neither
        const steps = (m) => { if (m === n) return 0; const up = lift(m).indexOf(n); return up >= 0 ? up + 1 : m.parent === n.parent ? 99 : 0; };
        const kids = n.children.map(id => nodes.get(id)).filter(m => m && !m.stub);
        // a listed line that is only a note ("(Second Floor)", "[LOCKED]", "(none)") is a heading, not a place
        const picks = (n.nav || []).filter(it => it && !ATLAS_LABEL_RE.test(it.name)).map(it => {
            const seg = it.name.split(ATLAS_ARROW).map(atlasSeg).filter(s => s.name).pop();
            if (!seg) return null;
            let best = null, bs = 0, bd = 0;
            for (const m of like(seg)) {
                const d = steps(m);
                if (!d) continue;
                const s = score(m, seg) + (d === 1 ? 0.05 : 0);
                if (s > bs || (s === bs && d < bd)) { bs = s; bd = d; best = m; }
            }
            const is = (name, m) => m.alts.some(a => atlasName(a).norm === atlasName(name).norm);
            if (bs < 1) {
                // one line for an entry of several places ("Dormitory Buildings 2–4"): the entry's own heading
                const all = kids.filter(m => m.also && atlasName(m.title).norm === atlasName(seg.name).norm);
                if (all.length) return { it, seg, m: all[0], more: all.slice(1), note: it.note };
                // a line over places that have entries of their own ("The West: Asura Kingdom (...)") is a heading, and says where the first one lies
                const lead = it.note.split(/\s*(?:[(,;]|→|->)|\s+·\s+/)[0], first = atlasName(lead).norm && kids.find(m => is(lead, m));
                if (first) return { it, seg, m: first, note: it.name };
            }
            return { it, seg, m: best && bs >= 0.78 ? best : null, note: it.note };
        }).filter(Boolean);
        const taken = new Set(picks.filter(p => p.m).map(p => p.m.id));
        const loose = kids.filter(m => !taken.has(m.id));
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
        // the same room listed twice under two names (a list and its addendum): every word of the one name is among the entry's names
        // ("The Maids' Rooms" in "The Maids' Quarters (Ram & Rem's Room)"), or the line says the entry's name ("Roswaal's Office: his personal study")
        for (const p of picks) {
            if (p.m) continue;
            const words = wordsOf(p.seg.alts), named = [...words].filter(w => w.length >= 4 && !ATLAS_COMMON.has(w));
            if (!named.length) continue;
            const said = new Set([...words, ...atlasTokens(p.it.note)]);
            const c = kids.filter(m => { const all = wordsOf(m.alts || [m.name]); return [...words].every(w => all.has(w)) || (named.some(w => all.has(w)) && m.alts.some(a => atlasTokens(a).size > 1 && [...atlasTokens(a)].every(w => said.has(w)))); });
            if (c.length === 1) p.m = c[0];
        }
        const ordered = [], notes = {};
        for (const { it, seg, m, more, note } of picks) {
            let at = m;
            if (m && m.stub) { m.summary = m.summary || it.note; m.tier = m.tier || (n.tier || 0) + 1; }
            if (m) for (const x of [m, ...(more || [])]) { if (!ordered.includes(x.id)) { ordered.push(x.id); notes[x.id] = note; } }
            else {
                at = ordered.map(id => nodes.get(id)).find(x => score(x, seg) >= 0.8);
                if (!at) {
                    const id = lockKey(`${n.id} > stub ${atlasNorm(it.name)}`);
                    at = nodes.get(id);
                    if (!at) { at = { id, name: seg.name, alts: seg.alts, stub: true, parent: n.id, children: [], tier: (n.tier || 0) + 1, kind: '', flags: [], level: null, meta: {}, extra: {}, nav: [], anchors: [], linked: [], near: [], stage: null, title: '', summary: it.note, surv: null, keys: [] }; nodes.set(id, at); index.add(at); }
                    ordered.push(id); notes[id] = note;
                }
            }
            // what is listed under a listed place lies in it
            if (it.sub && at.parent === n.id) { at.nav = [...it.sub, ...at.nav.filter(x => !it.sub.includes(x))]; arrange(at); }
        }
        for (const id of n.children) if (!ordered.includes(id)) ordered.push(id);
        n.children = ordered; n.childNotes = notes;
    };
    for (const n of [...nodes.values()]) safely(() => arrange(n));
    // the neighbours each entry names, as places: the one its path means, else the nearest one of that name; a name that fits two equally is left out
    for (const n of [...nodes.values()]) if (n.near.length) safely(() => {
        const mine = [n, ...lift(n)], out = new Map();
        for (const { path, dir } of n.near) {
            const seg = path[path.length - 1], up = path.slice(0, -1);
            const rank = like(seg).filter(m => m !== n && score(m, seg) >= 0.86).map(m => {
                const around = lift(m), near = around.findIndex(p => mine.includes(p));
                return { m, fit: up.filter(sg => around.some(p => score(p, sg) >= 0.75)).length, s: score(m, seg), far: near < 0 ? 99 : near + mine.indexOf(around[near]) };
            }).sort((a, b) => b.fit - a.fit || a.far - b.far || b.s - a.s);
            const [a, b] = rank;
            if (!a || a.fit < up.length - 1 || (b && b.fit === a.fit && b.far === a.far && b.s === a.s)) continue;
            if (!out.has(a.m.id) || dir) out.set(a.m.id, dir);
        }
        n.links = [...out];
    });
    if (std) standardSet(std, nodes, stood, true);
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
    if (c && c.pool === p) return c.atlas;
    let atlas = null;
    try { atlas = atlasBuild(p.entries); } catch (e) { logW(`[RPG Companion HMS] Could not read the location book: ${e?.message || e}`); }
    if (atlas) {
        atlas.version = `${p.at}-${atlas.nodes.size}`;
        atlas.ix = new Map([...atlas.nodes.keys()].map((id, i) => [id, i]));      // short ids for the panel
    }
    atlasCache.set(chatId, { pool: p, atlas });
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
    if (!atlas.index) { atlas.index = atlasIndex(); for (const n of atlas.nodes.values()) atlas.index.add(n); }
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
    const ancestors = (n) => { const out = []; let p = n.parent && atlas.nodes.get(n.parent); while (p) { out.push(p); p = p.parent && atlas.nodes.get(p.parent); } return out; };
    for (let i = segs.length - 1; i >= 0; i--) {
        let best = null, bs = 0;
        // on a standard map an everyday name ("The Kitchen") is the one of the place the story is in; where that is not known, it is none of the list's
        const std = !!atlas.standard, plain = std && standardPlain(segs[i], true), narrow = plain && standardPlain(segs[i]), from = plain && i ? atlasLocate(atlas, segs.slice(0, i)) : null, came = from && atlas.nodes.get(from.id);
        for (const n of atlas.index.find([segs[i]])) {
            const s = atlasScore(n, [segs[i]]);
            if (s < 0.75 || (plain && (narrow || n.tier >= 4) && (came ? !standardOnWay(atlas.nodes, came, n) : n.std !== undefined))) continue;
            // agreement with the HUD's earlier segments breaks ties ("The Library" of the school, not of the ship)
            const anc = ancestors(n);
            const agree = segs.slice(0, i).map(sg => Math.max(0, ...anc.map(a => atlasScore(a, [sg])))).filter(v => v >= 0.75).reduce((sum, v) => sum + (std ? v : 1), 0);      // a standard map has places with names much alike: how well each fits counts
            const score = s + agree * 0.1 - (n.generic ? 0.05 : 0) - (n.stub ? 0.1 : 0);
            if (score > bs) { bs = score; best = n; }
        }
        if (best) return transit === undefined ? { id: best.id, past: segs.slice(i + 1) } : { id: best.id, past: after, transit };
    }
    return null;
}

/** The places the map bank has a drawing of, as { atlas index: bank key }. */
function atlasMaps(atlas, hud) {
    const maps = {};
    try {
        if (hud && mapBank) for (const r of mapBankList(hud)) {
            const e = mapBank.rooms[r.key];
            const at = e && Array.isArray(e.path) ? atlasLocate(atlas, e.path) : null;
            if (at && !at.past.length && at.transit === undefined) maps[atlas.ix.get(at.id)] = r.key;
        }
    } catch { return {}; }
    return maps;
}

/** The small part every panel state carries: where you are in the book, the saved maps, and the book's version. */
function atlasHereInfo(atlas, hud) {
    if (!atlas) return null;
    const here = hud && hud.location ? atlasLocate(atlas, hud.location) : null;
    const trail = [];
    let n = here ? atlas.nodes.get(here.id) : null;
    while (n) { trail.unshift({ id: atlas.ix.get(n.id), name: n.name }); n = n.parent && atlas.nodes.get(n.parent); }
    const cur = here ? atlas.nodes.get(here.id) : null;
    return { version: atlas.version, count: atlas.nodes.size, skipped: atlas.skipped || 0, here: here ? { id: atlas.ix.get(here.id), past: here.past, transit: here.transit } : null, trail, maps: atlasMaps(atlas, hud),
        surv: cur && cur.surv ? { level: cur.surv.level, label: ATLAS_SURV_LABEL[cur.surv.level] || '' } : null };
}

const ATLAS_SURV_LABEL = { full: 'covered, no blind spot', watched: 'watched', partial: 'blind spots', blind: 'no cameras', unknown: 'see notes' };

/** The whole graph for the Map card (sent when asked, not with every state). */
function atlasPayload(atlas, here) {
    const X = (id) => (id === null || id === undefined ? null : atlas.ix.get(id));
    const nodes = [...atlas.nodes.values()].map(n => ({
        id: X(n.id), name: n.name, parent: X(n.parent), children: n.children.map(X), tier: n.tier, kind: n.kind, flags: n.flags, level: n.level, generic: !!n.generic, stub: !!n.stub,
        summary: n.summary || '', surv: n.surv ? { level: n.surv.level, text: n.surv.text || '' } : null,
        meta: Object.fromEntries([...Object.entries(n.meta || {}).filter(([k]) => k !== 'SURVEILLANCE'), ...Object.entries(n.extra || {})].slice(0, 6).map(([k, v]) => [k, v || ''])),
        near: (n.links || []).map(([id, dir]) => (dir ? [X(id), dir] : [X(id)])), stage: n.stage || null, also: (n.also || []).map(X), ground: n.ground || null, floor: (n.level && bldFloorOf(n.level)) ?? n.floor ?? null,
        anchors: (n.anchors || []).slice(0, 8).map(a => ({ name: a.name, note: a.note || '' })), linked: (n.linked || []).slice(0, 6).map(a => a.name),
        notes: Object.fromEntries(Object.entries(n.childNotes || {}).map(([k, v]) => [X(k), v || ''])),
        // a place of the standard map: what the drawing goes by (082), and whether the chat's book says something about it
        ...(n.row ? { std: { sign: n.row.sign, pic: n.row.pic, ...(n.row.way ? { way: n.row.way } : {}), ...(n.row.as ? { as: n.row.as } : {}), ...(n.row.at ? { at: n.row.at } : {}) }, said: !!n.said } : {})
    }));
    return { version: atlas.version, ...(atlas.standard ? { standard: atlas.standard } : {}), roots: atlas.roots.map(X), nodes, here: here ? { id: X(here.id), past: here.past, transit: here.transit } : null };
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

/** The chat a message list belongs to: the id its messages carry, or the chat they were read from (chatApi, 050); never "the chat being worked on now" (H2B-5). */
function chatIdOf(chat) {
    for (const m of chat || []) { const id = m && (m.chat_id || m.chatId || msgChat.get(m)); if (id) return id; }
    return null;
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
    let wid = null; try { wid = hudWorld(hud); } catch { wid = null; }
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

// ── Edit layout (Design 3, C4): a floor plan's rooms as you set them, for the whole world, beside the bank's rooms ──
// mapbank.json `plans: { "<world>|<map id>": { at, rooms: { "<room id>": { name?, box?, z?, h?, doors?, windows?, added?, at } } } }`.
// A field left out keeps the story's value; doors and windows given replace the room's (160 planFold spaces them along their wall);
// an `added` room exists only here. The test zone keeps its own in memory, per run of it (a Start begins with none), so a demo never
// changes a real world's plan. Over the caps the oldest edits go (`at`, the save time), added rooms like the others.
const MAP_BANK_PLANS_MAX = 200, MAP_BANK_PLAN_ROOMS_MAX = 200;
const mapBankDemo = new WeakMap();               // the test zone's run (050 `sandbox`) -> its own bank
/** One part of the bank: its `plans` or `lands` (081). With `write`, null when there is nothing to write to. */
function mapBankPart(chatId, part, write = false) {
    if (chatId === SANDBOX_ID && sandbox && !mapBankDemo.has(sandbox)) mapBankDemo.set(sandbox, {});
    const bank = chatId === SANDBOX_ID ? sandbox && mapBankDemo.get(sandbox) : mapBank;
    if (!bank) return write ? null : {};
    if (!isPlainObject(bank[part])) { if (!write) return {}; bank[part] = {}; }
    return bank[part];
}
const mapBankPlans = (chatId, write = false) => mapBankPart(chatId, 'plans', write);
/** The world's layout of one map (its rooms by id), or null. */
function mapBankPlanGet(chatId, world, map) {
    const e = world && map ? mapBankPlans(chatId)[`${world}|${map}`] : null;
    return isPlainObject(e) && isPlainObject(e.rooms) && Object.keys(e.rooms).length ? e.rooms : null;
}
/** What Edit layout may store for a room: the fields the contract names, each checked; null when nothing is left. */
function mapBankLayoutClean(set) {
    if (!isPlainObject(set)) return null;
    const out = {};
    const name = immText(set.name, 60);
    if (name) out.name = name;
    // a place on the plan: its north-west corner (any number, as the story's boxes), the far corner beyond it (a size above 0)
    const b = Array.isArray(set.box) && set.box.length === 4 && set.box.every(v => typeof v === 'number' && Number.isFinite(v)) ? set.box : null;
    const box = b && b[2] > b[0] && b[3] > b[1] ? planBox(b) : null;
    if (box) out.box = box;
    if (Number.isInteger(set.z) && Math.abs(set.z) < 100) out.z = set.z;
    const h = planNum(set.h);
    if (h !== null && h > 0 && h < 500) out.h = h;
    const wall = (v) => ['N', 'E', 'S', 'W'].includes(v) ? v : null;
    if (Array.isArray(set.doors)) out.doors = set.doors.filter(isPlainObject).map(d => ({ dir: wall(d.dir), to: d.to === 'outside' ? 'outside' : planId(d.to) })).filter(d => d.dir && d.to).slice(0, 16);
    if (Array.isArray(set.windows)) out.windows = set.windows.filter(isPlainObject).map(w => ({ side: wall(w.side) })).filter(w => w.side).slice(0, 16);
    return Object.keys(out).length ? out : null;
}
/** Save one room's layout (merged over what the world had for it). False when nothing could be kept. */
function mapBankLayoutSet(chatId, world, map, room, set, added = false) {
    const id = planId(room), m = planId(map) || (map === '_' ? '_' : ''), clean = mapBankLayoutClean(set);
    const plans = mapBankPlans(chatId, true);
    if (!plans || !world || !m || !id || !clean) return false;
    const k = `${world}|${m}`;
    const e = isPlainObject(plans[k]) && isPlainObject(plans[k].rooms) ? plans[k] : (plans[k] = { at: 0, rooms: {} });
    const old = isPlainObject(e.rooms[id]) ? e.rooms[id] : {};
    if (added && !old.added && !(clean.name && clean.box)) return false;          // a new room needs its name and its place
    e.rooms[id] = { ...old, ...clean, ...(added || old.added ? { added: true } : {}), at: Date.now() };
    e.at = Date.now();
    const ids = Object.keys(e.rooms);
    if (ids.length > MAP_BANK_PLAN_ROOMS_MAX) for (const x of ids.sort((a, b) => (e.rooms[a].at || 0) - (e.rooms[b].at || 0)).slice(0, ids.length - MAP_BANK_PLAN_ROOMS_MAX)) delete e.rooms[x];
    const ks = Object.keys(plans);
    if (ks.length > MAP_BANK_PLANS_MAX) for (const x of ks.sort((a, b) => (plans[a].at || 0) - (plans[b].at || 0)).slice(0, ks.length - MAP_BANK_PLANS_MAX)) delete plans[x];
    if (chatId !== SANDBOX_ID) mapBankSaveSoon();
    return true;
}
/** Drop the world's layout of one room (back to the story's), or of the whole map. How many rooms went. */
function mapBankLayoutReset(chatId, world, map, room = null) {
    const plans = mapBankPlans(chatId, true), m = planId(map) || (map === '_' ? '_' : '');
    if (!plans || !world || !m) return 0;
    const k = `${world}|${m}`, e = plans[k];
    if (!isPlainObject(e) || !isPlainObject(e.rooms)) return 0;
    let n = 0;
    if (room === null || room === undefined) { n = Object.keys(e.rooms).length; delete plans[k]; }
    else { const id = planId(room); if (id && e.rooms[id]) { delete e.rooms[id]; n = 1; } if (!Object.keys(e.rooms).length) delete plans[k]; }
    if (n && chatId !== SANDBOX_ID) mapBankSaveSoon();
    return n;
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

/**
 * The part of the side-panel request that asks where everyone stands (Prompt 1, P2): `json` and `rules` are the side-panel rules (the
 * same every turn: "room" and "pos" both), `keys` what this reply asks ("room" only while the room is not drawn yet), `lines` this
 * reply's facts. Not asked now: null, or with `opt.keep` (the chat used it before, option C) the rules alone.
 */
function posRequest(chat, st, userName, opt = {}) {
    const json = '"room": {"name": "…", "w": 12, "h": 16, "floor": 0, "features": [{"name": "fireplace", "x": 5, "y": 0, "w": 2, "h": 1}], "exits": [{"to": "where it leads", "side": "N|E|S|W", "at": 6}]}, "pos": [{"name": "…", "x": 0, "y": 0, "side": "you|ally|foe|other", "note": "a few words"}]';
    const rules = `"room": the place ${userName} is in, given only when the request asks for it, in squares of about 1.5 m (5 ft), x east and y south from the north-west corner: its size, furniture and ways out from the location's lorebook entry when you have one, else from the story; only what matters for moving, at most ${limitWord(limitOf('positions.maxFeatures'))} features. A window lies along its wall and is drawn into it. Sizes in squares: a bed 1x2 (a double 2x2), a couch or bench 2x1, a desk, chair, shelf, cabinet, pillar or statue 1x1, a fireplace 2x1. "floor" is the storey: 0 ground, 1 up, -1 below.`
        + `\n"pos": where everyone in the scene stands at the end of the reply, ${userName} included (side "you"), in those squares; people move only as far as the story moved them; "note" says how they stand or what they hold.`;
    if (!posWanted(chat, st)) return opt.keep && posCfg().mode !== 'off' ? { json, rules, keys: [], lines: [], asked: false } : null;
    const tl = hmsTimeline(chat);
    const hud = tl.length ? tl[tl.length - 1].hud : null;
    const key = posRoomKey(hud);
    // this chat's own copy first (the room as it is now), then the bank: a place is drawn once
    const room = (key && isPlainObject(st && st.rooms) ? st.rooms[key] : null) || mapBankGet(hud);
    const last = posLatest(chat, key);
    let brief = null, bld = null;
    if (!room && hud && hud.location && chatIdOf(chat)) { try { const at = atlasFor(chatIdOf(chat)); brief = at ? atlasRoomBrief(at, atlasLocate(at, hud.location)) : null; } catch { brief = null; } }
    if (!room) { try { bld = bldKnownNames(st, hud, chatIdOf(chat)); } catch { bld = null; } }
    const lines = [];
    if (room) lines.push(`The map: ${roomSummary(room)}.`);
    if (brief) lines.push(`Draw the room from the location book: ${brief}`);
    if (bld && bld.names.length) lines.push(`Rooms of ${bld.building} already drawn: ${bld.names.join(', ')}; an exit into one of them names it exactly in "to".`);
    if (last) lines.push(`Positions before this reply: ${last.map(p => `${p.name} ${p.x},${p.y}`).join('; ')}.`);
    return { json, rules, keys: room ? ['pos'] : ['room', 'pos'], lines, asked: true };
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
        try { const tl = hmsTimeline(chat); const hud = tl.length ? tl[tl.length - 1].hud : null; vars = hudCardVars(hud ? hudWorld(hud) : null, chatDisplayCfg()); } catch { vars = ''; }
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
        if (best && bs >= 0.75) people.push({ name: a.name, side: 'other', rkey: best.rkey, note: a.doing && fold.guards.open(a.doing, [a.name], a.msgId) ? a.doing : null });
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
    try { vars = hudCardVars(hudWorld(hud), chatDisplayCfg()); } catch { vars = ''; }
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
    const day = hudDay(top.join(' | '), /\bDay:?\s*(\d{1,3}(?:,\d{3})+(?!\d)|\d{1,5}\b)/i);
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
    try { world = hudWorld(cur.hud); } catch { world = null; }
    const sky = nowSky(dateM ? dateM[0] : null, season, world);
    return { minute: (Number(tm[1]) % 24) * 60 + Number(tm[2]), time: `${String(Number(tm[1]) % 24).padStart(2, '0')}:${tm[2]}`, part, day: day ? Number(day) : null, date: dateM ? dateM[0].trim() : null, elapsed,
        season, weather: wm ? nowWeatherWords(wm[1]) : null, tempC,
        weatherLine: wl ? wl[1].trim() : null, prevWeather, prevTempC, sun: sky.sun, moon: sky.moon, weekday: sky.weekday };
}

// Where each world stands on the globe, for the length of its days (a fantasy world gets a temperate 45°)
const WORLD_LAT = { cote: 35.6, potter: 56.8, scp: 70.2, skyrim: 61, darksouls: 50, mushoku: 45, rezero: 45, overlord: 45, undertale: 45, tensura: 45 };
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

