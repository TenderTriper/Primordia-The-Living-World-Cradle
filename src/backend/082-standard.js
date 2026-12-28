// ───────────────────────────── The standard maps ─────────────────────────────
// For the worlds in STANDARD the map has one list of places, the same for everyone (082-standard-<world>.js). The chat's location book is
// laid over it: its texts join the places of the list, and what only the book has is added. It is for the map alone: whatever a model reads
// still comes from the chat's book only (atlasFor).
//
// A list: "first <n>" (places from number n on came later and are laid out after the others), then a line for each place, indented by what it lies in:
//   <number> <name>|<tier> <what the book calls it>|<sign>|<its picture>|<more>|<more> ...
// A number is never given to another place: the drawing takes its dice from it. Signs are those of 017 map-symbols. Pictures: land, town, house, or for a small place
// village, estate, wild, camp, under (stone, no windows); "-" for none. More, each with its word first:
//   near 12n 40 7sw   its neighbours, with the direction     aka a; b   other names     level Northern Zone     floor 1     ground river snow sea90 keep270
//   way northeast border forest   what a land is laid out by where nobody has drawn it     at 610 380 2 deep ?   its spot on the hand-laid map: x, y, the number of the
//   country, in a wild land, a guess     stage 2 The City     later (from later in the story; "later always": also where the book has the place)     any (stands for every place of its kind)     listed (no entry of its own)
//   id human-world   the name it is kept under, where that is not made of the names above it (places moved by hand are kept under it)
//   as stone   what it is drawn as in a small place, where its name says something else (018 map-small)
//   also 5 6   the same entry stands for these too     with 5 6   these lie elsewhere, and count as places of this one too

/** A list as rows: { num, name, up (the number of the place around it, or null), tier, kind, sign, pic, near, ... }, and which numbers came first. */
function standardRead(text) {
    const rows = [], open = [];
    let first = Infinity;
    for (const line of text.split('\n')) {
        const m = line.match(/^( *)(\d+) ([^|]+)\|(\d+) ?([^|]*)\|([^|]*)\|([^|]*)(.*)$/);
        if (!m) { const f = line.match(/^first (\d+)$/); if (f) first = Number(f[1]); continue; }
        const depth = m[1].length, row = { num: Number(m[2]), name: m[3], tier: Number(m[4]), kind: m[5].toUpperCase(), sign: m[6], pic: m[7] === '-' ? null : m[7], near: [], up: depth ? open[depth - 1] : null };
        open.length = depth; open.push(row.num);
        for (const part of m[8].split('|').filter(Boolean)) {
            const [word] = part.split(' ', 1), rest = part.slice(word.length + 1), list = rest.split(' ');
            if (word === 'near') row.near = list.map(q => q.match(/^(\d+)(\w*)$/)).filter(Boolean).map(q => (q[2] ? [Number(q[1]), q[2]] : [Number(q[1])]));
            else if (word === 'aka') row.aka = rest.split('; ');
            else if (word === 'level' || word === 'way' || word === 'id' || word === 'as') row[word] = rest;
            else if (word === 'floor') row.floor = Number(rest);
            else if (word === 'also' || word === 'with') row[word] = list.map(Number);
            else if (word === 'ground') row.ground = Object.fromEntries(list.map(q => q.match(/^([a-z]+)(-?\d+)?$/)).filter(Boolean).map(q => [q[1], q[2] === undefined ? 1 : Number(q[2])]));
            else if (word === 'at') row.at = { x: Number(list[0]), y: Number(list[1]), region: Number(list[2]), ...(list.includes('deep') ? { deep: true } : {}), ...(list.includes('?') ? { guess: true } : {}) };
            else if (word === 'stage') row.stage = { n: Number(list[0]), of: list.slice(1).join(' ') };
            else row[word] = rest || true;          // later, any, listed
        }
        rows.push(row);
    }
    return { rows, first, key: hashStr(text).toString(36), open: rows.some(r => r.name.includes('{{')) };
}
/** The list with the player's own name where a place carries it ("{{user}} & Beatrice's Room"), as the reader of the lorebooks fills it in (030 loreNamed). */
function standardNamed(list, chatId) {
    if (!list || !list.open) return list;
    const name = (r) => loreNamed(loreNamed(r.name, chatId), chatId, { user: 'You', char: 'Someone' });
    return { ...list, rows: list.rows.map(r => (r.name.includes('{{') ? { ...r, name: name(r) } : r)), key: `${list.key}-${hashStr(list.rows.filter(r => r.name.includes('{{')).map(name).join()).toString(36)}` };
}
const standardLists = new Map();
/** The list of a world, or null: read when it is first asked for. */
function standardOf(series) {
    if (!series || !Object.hasOwn(STANDARD, series)) return null;
    const text = STANDARD[series], c = standardLists.get(series);
    if (c && c.text === text) return c.list;
    const list = { ...standardRead(text), series };
    standardLists.set(series, { text, list });
    return list;
}

// words that many places share, beside ATLAS_COMMON: a name made of them only means the one where the story is
const STANDARD_PLAIN = new Set('alley back front side throne dock docks harbor harbour smithy smith stable stables tavern cellar cellars attic well barracks garrison yard courtyard entrance corridor stairs stairway roof rooftop chapel shrine cathedral infirmary dungeon prison treasury'.split(' '));
// and these where the place is only a spot (level 4): "The Guest Room" of an inn is not the one of a manor, while "The White Palace" is one of a kind
const STANDARD_SPOTS = new Set(('chamber field ground wall guild vault council workshop manor cell bath lodge mansion tree stone stair archive barrack training terrace court post reception guest gallery gallerie forge station trading '
    + 'merchant watch plaza residence pens rows lord apartment underground tunnel mill path exchange academy ward arena crypt elder counting home lane door grove outer inner spring tent bedroom bathroom private dining suite grave '
    + 'laboratory laboratorie parlor lounge servant maid common public command commander officer staff lecture class classroom school dormitory dormitorie student meeting audience waiting armory armoury storage storeroom warehouse depth '
    + 'hole pool pier quay landing secret hidden sealed locked empty quiet abandoned ruined broken small large little first second third fourth fifth east west north south eastern western northern southern central middle under deep high '
    + 'black white green golden hostel shelter bakery bathhouse mess drill sparring practice healer hospital clinic theater farm barn trail clearing roadside crossroad crossing passage hallway balcony basement gatehouse guard guardhouse '
    + 'alleyway slope ledge cliff pond stream mayor chief').split(' '));
const standardPlain = (name, spot) => ![...atlasTokens(name)].some(w => w.length >= 4 && !ATLAS_COMMON.has(w) && !STANDARD_PLAIN.has(w) && !(spot && STANDARD_SPOTS.has(w)));
/** Whether place n lies on the way of a story that stands in place p: further in, further out, or beside something it came through. "The Back Alley" in Chaosflame is not the one of the Royal Capital. */
function standardOnWay(nodes, p, n) {
    const lift = (m) => { const out = [m]; for (let q = nodes.get(m.parent); q && out.length < 40; q = nodes.get(q.parent)) out.push(q); return out; }, came = lift(p);
    return n.parent === null || lift(n).includes(p) || came.includes(n) || came.slice(1).includes(nodes.get(n.parent));
}

/** Puts the places of a list into a new graph, before any book is read into it (atlasBuild). add: how the graph takes a place. A list that gives one name twice is refused. */
function standardSeed(list, add) {
    const ids = new Map();
    for (const r of list.rows) {
        const seg = atlasSeg(r.name), n = add(r.up === null ? null : ids.get(r.up), { ...seg, alts: [...new Set([...seg.alts, ...(r.aka || [])])] }, { tier: r.tier, std: r.num }, r.id);
        ids.set(r.num, n.id);
    }
    if (new Set(ids.values()).size !== list.rows.length) throw new Error('two places of the standard map have one name');
    return ids;
}
/** What the list says of its places stands over what the book says: only the texts are the book's. Called twice: before the places inside each other are ordered, and at the end. */
function standardSet(list, nodes, ids, done) {
    const inside = new Map();
    if (done) for (const r of list.rows) if (r.up !== null) inside.set(r.up, [...(inside.get(r.up) || []), ids.get(r.num)]);
    for (const r of list.rows) {
        const n = nodes.get(ids.get(r.num));
        if (!done) {
            n.said = !n.stub; n.stub = !!r.listed && n.stub;
            for (const q of r.with || []) if (ids.has(q) && !n.children.includes(ids.get(q))) n.children.push(ids.get(q));
            continue;
        }
        const kids = [...(inside.get(r.num) || []), ...(r.with || []).map(q => ids.get(q)).filter(Boolean)];
        n.children = [...kids, ...n.children.filter(c => nodes.get(c).std === undefined)];         // in the order of the list, what is added after them; where a place of the list lies is up to the list
        const own = (n.links || []).filter(([id]) => nodes.get(id).std === undefined);
        Object.assign(n, {
            tier: r.tier, kind: r.kind, level: r.level || null, generic: !!r.any, floor: r.floor ?? null, ground: r.ground || null, stage: r.stage || null, later: r.later === 'always' || (!!r.later && !n.said),       // a book that has the place says itself what comes later
            also: (r.also || []).map(q => ids.get(q)).filter(Boolean), links: [...r.near.filter(([q]) => ids.has(q)).map(([q, way]) => (way ? [ids.get(q), way] : [ids.get(q)])), ...own], row: r
        });
    }
}

/**
 * A place line of a story without a book, as the list has it: the place where the reader of the HUD finds it, and behind that what the list does not know.
 * So a country may be called another way ("Kingdom of Lugunica"). A line of places nobody knows hangs from the world itself.
 */
function standardPath(bare, path) {
    const segs = path.split(' \u2192 '), at = atlasLocate(bare, segs), names = [];
    for (let n = bare.nodes.get(at ? at.id : bare.roots[0]); n; n = bare.nodes.get(n.parent)) names.unshift(n.name);
    return [...names, ...(at ? at.past : segs)].join(' \u2192 ');
}
const standardGraphs = new Map();       // chatId -> { key, graph }
const standardBare = new Map();         // series -> the graph of a list alone, to see whether a story plays there
/**
 * The places of the standard with the chat's book, or without one the places of its story, laid over it; null where there is no standard for this story:
 * its world has none, or no place line of it stands anywhere in the list below the world itself.
 */
function standardFor(chatId, series, lines) {
    const list = standardNamed(standardOf(series), chatId);
    if (!list || !lines.length) return null;
    let bare = standardBare.get(series);
    if (!bare || bare.key !== list.key) { bare = { ...atlasBuild([], list), standard: { series }, key: list.key, on: new Map() }; standardBare.set(series, bare); }
    const stands = (segs) => {
        const k = segs.join('\n');
        if (!bare.on.has(k)) { if (bare.on.size > 2000) bare.on.clear(); const at = atlasLocate(bare, segs); bare.on.set(k, !!at && bare.nodes.get(at.id).parent !== null); }
        return bare.on.get(k);
    };
    if (!lines.some(stands)) return null;
    const p = lorePool.get(chatId), book = atlasSafe(chatId) ? p : null, paths = book ? [] : [...new Set(mapPathsOf(lines).map(q => standardPath(bare, q)))];
    const key = `${series} ${list.key} ${book ? `${p.at} ${p.entries.length}` : hashStr(paths.join('\n')).toString(36)}`, c = standardGraphs.get(chatId);
    if (c && c.key === key && c.pool === book) return c.graph;
    let graph = null;
    try { graph = atlasBuild(book ? p.entries : mapPathEntries(paths), list); } catch (e) { logW(`[RPG Companion HMS] The standard map could not be laid out: ${e?.message || e}`); }
    standardGraphs.delete(chatId); standardGraphs.set(chatId, { key, pool: book, graph });
    while (standardGraphs.size > LORE_POOL_MAX_CHATS) standardGraphs.delete(standardGraphs.keys().next().value);
    if (!graph) return null;
    if (!book) for (const n of graph.nodes.values()) if (n.std === undefined) n.kind = '';
    let next = Math.max(...list.rows.map(r => r.num)) + 1;
    graph.version = `std-${key.replace(/ /g, '-')}-${graph.nodes.size}`;
    graph.standard = { series, first: list.first };
    graph.ix = new Map([...graph.nodes.values()].map(n => [n.id, n.std === undefined ? next++ : n.std]));
    return graph;
}
