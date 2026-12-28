
// ───────────────────────────── What the map remembers ─────────────────────────────
// Where the story has been is read from the place lines of its own replies, each on the swipe that is shown, so a swipe or a deleted reply
// takes it back and nothing is stored for it. Stored are only the player's own marks: in the chat state (`map`) the stage of a place that
// grows and the later places switched on, and in mapbank.json (`lands`), for every story of the world, the moved places and the own pictures.

/** A place that only comes later in the story, by its entry's marks: "[LATE-ARC CANON]", "[ORIGINAL — ONCE THE BRIDGE IS BUILT]". */
const MAP_LATER_RE = /\bLATE[- ](?:ARC|STATE)\b|(?:^|[—–;·]\s*)ONCE\s/i;
const MAP_WAY_MAX = 60;

const mapLandCache = new Map();     // chatId -> { key, land }
/** The place lines of a story as paths, each once. */
function mapPathsOf(lines) {
    const paths = new Set();
    for (const segs of lines) {
        // "[In Transit: A → B]" ends the path; the place the trip started from is on it already
        const at = segs.findIndex(s => /^\s*\[/.test(s)), path = (at < 0 ? segs : segs.slice(0, at)).map(s => String(s).trim()).filter(Boolean);
        if (path.some(s => !/^\(.*\)$/.test(s))) paths.add(path.join(' → '));
    }
    return [...paths];
}
const mapPathEntries = (paths) => paths.map(p => ({ content: `◆ TIER 0 — PLACE\n◈ PATH: ${p}` }));
/** The places of a story without a location book, as its own place lines name them: the same graph a book gives. Kept while the lines stay the same. */
function mapLandOf(chatId, lines) {
    const paths = mapPathsOf(lines);
    if (!paths.length) return null;
    const key = paths.join('\n'), c = mapLandCache.get(chatId);
    if (c && c.key === key) return c.land;
    const land = atlasBuild(mapPathEntries(paths));
    if (land) { land.version = `land-${hashStr(key).toString(36)}`; land.ix = new Map([...land.nodes.keys()].map((id, i) => [id, i])); }
    mapLandCache.delete(chatId); mapLandCache.set(chatId, { key, land });
    while (mapLandCache.size > LORE_POOL_MAX_CHATS) mapLandCache.delete(mapLandCache.keys().next().value);
    return land;
}

/** What the map asks of a graph again and again, worked out once per graph: the main root, the places that grow, the later places, the place lines read so far. */
function mapFacts(places) {
    if (places.facts) return places.facts;
    const size = (id) => 1 + places.nodes.get(id).children.reduce((a, c) => a + size(c), 0);
    const grow = new Map(), later = [];
    for (const n of places.nodes.values()) {
        if (n.stage) { const of = `${n.parent}|${n.stage.of}`; if (!grow.has(of)) grow.set(of, []); grow.get(of).push(n); }
        else if (n.later || n.flags.some(f => MAP_LATER_RE.test(f))) later.push(n);
    }
    return (places.facts = {
        root: [...places.roots].sort((a, b) => size(b) - size(a))[0] || null, later, lines: new Map(),
        grow: [...grow.values()].filter(g => g.length > 1).map(g => g.sort((a, b) => a.stage.n - b.stage.n))
    });
}

/** The places one line of the story stands in, outermost first. A stage counts only when the line names it: a square two stages share does not tell which. */
function mapStandsIn(places, segments) {
    const { lines } = mapFacts(places), key = segments.join('\n');
    if (!lines.has(key)) {
        const at = atlasLocate(places, segments), out = [];
        for (let n = at ? places.nodes.get(at.id) : null; n; n = places.nodes.get(n.parent))
            if (!n.stage || segments.some(s => atlasScore(n, [s]) >= 0.86)) out.unshift(n.id);
        lines.set(key, out);
    }
    return lines.get(key);
}

/** The key a world's maps are kept under: the book's main root, or without a book the root of the story's first place line. */
function mapWorldKey(places, book, lines) {
    return (book ? mapFacts(places).root : mapBankWorld({ location: (lines[0] || []).filter(s => !/^\s*[([]/.test(s)) })) || null;
}

/**
 * The graph the map of this chat stands on, and the story's place lines: { places, book, std, series, tl, world }, or null while there is neither. The standard map of
 * the story's world (std) comes first, with the chat's book or the story's own places laid over it; then the book; then the land that grows with the story.
 */
function mapGround(chatId, chat) {
    const own = new Set(storyChain(chat).map(e => e.msgId));
    const tl = hmsTimeline(chat, chat.length).filter(e => own.has(e.msg.id) && Array.isArray(e.hud.location) && e.hud.location.length);
    const atlas = atlasSafe(chatId), lines = tl.map(e => e.hud.location), series = tl.map(e => hudWorld(e.hud)).filter(Boolean).pop() || null;
    const std = standardFor(chatId, series, lines), places = std || atlas || mapLandOf(chatId, lines);
    return places ? { places, book: !!atlas, std: !!std, series, tl, world: mapWorldKey(places, !!(std || atlas), lines) } : null;
}

/** The places the panel asks for as a book (`atlas`): the standard map or the chat's own book; null for a story that has neither. g: mapGround. */
const mapBook = (g) => (g && (g.std || g.book) ? g.places : null);

/** The marks the player set in this chat: { stages: { "<place>": n }, shown: { "<place>": true } }. */
function mapMarks(st, write = false) {
    const m = isPlainObject(st.map) ? st.map : (write ? (st.map = {}) : {});
    for (const k of ['stages', 'shown']) if (!isPlainObject(m[k])) { if (!write) return { stages: {}, shown: {}, ...m, [k]: {} }; m[k] = {}; }
    return m;
}

/**
 * What the Map card needs beside the places themselves (g: mapGround). Places are given by their number in the graph (`version` says which):
 * series: the world the HUD belongs to ('rezero'), as the newest reply that shows one says; seen [[place, when]] in the order they were reached; way: where you came through since the last rewind, oldest first; stages [[place around it,
 * the stage that stands, set by hand]]; hidden: places from later in the story; shown: those switched on by hand; maps: moved places and pictures.
 */
function mapMemory(chatId, st, g) {
    if (!g) return null;
    const { places, tl } = g, facts = mapFacts(places), X = (id) => places.ix.get(id), marks = mapMarks(st);
    const seen = new Map();
    let way = [];
    for (const e of tl) {
        if (e.reset && hudCanRewind(e.hud)) way = [];              // a Return by Death: nobody walked from there to the save point
        const at = mapStandsIn(places, e.hud.location);
        if (!at.length) continue;
        const when = chronWhen(e.hud), last = at[at.length - 1];
        for (const id of at) if (!seen.has(id)) seen.set(id, when);
        if (way[way.length - 1] !== last) way.push(last);
    }
    const hidden = new Set(), stages = [];
    for (const list of facts.grow) {
        const set = Number(marks.stages[list[0].parent]), hand = list.find(n => n.stage.n === set) || null;
        const now = hand || [...list].reverse().find(n => seen.has(n.id)) || list[0];
        stages.push([X(list[0].parent), X(now.id), hand ? 1 : 0]);
        for (const n of list) if (n.stage.n > now.stage.n) hidden.add(n.id);
    }
    const shown = facts.later.filter(n => marks.shown[n.id] === true && !seen.has(n.id));
    for (const n of facts.later) if (!seen.has(n.id) && marks.shown[n.id] !== true) hidden.add(n.id);
    // what lies in a hidden place is hidden with it
    const inside = (id) => { for (let n = places.nodes.get(places.nodes.get(id).parent); n; n = places.nodes.get(n.parent)) if (hidden.has(n.id)) return true; return false; };
    return {
        version: places.version, book: g.book, ...(g.std ? { std: true } : {}), root: X(facts.root), series: g.series,
        ...(g.book || g.std ? {} : { places: [...places.nodes.values()].map(n => [n.name, n.parent === null ? null : X(n.parent), n.level]) }),
        seen: [...seen].map(([id, when]) => [X(id), when]), way: way.slice(-MAP_WAY_MAX).map(X), stages, hidden: [...hidden].filter(id => !inside(id)).map(X), shown: shown.map(n => X(n.id)),
        maps: mapLands(chatId, g)
    };
}

// ── The player's own hand on a map: mapbank.json `lands: { "<world>|<place the map is of>": { at, spots: { "<place>": [x, y] }, pic?, pins? } }` ──
// Spots are in the units of the drawn map. `pic: { file, w, h, at, on, strength? }` names the own picture, kept in a file of its own (strength: how much of it shows, in percent); `pins: [[place, x, y]]`,
// three at most, tie it to the places. The test zone keeps its own in memory, as it does for the floor plans.
const MAP_LANDS_MAX = 200, MAP_SPOTS_MAX = 1000, MAP_PINS_MAX = 3;
const MAP_PICTURE_MAX = 3600000;                // Lumiverse takes no message above 4 MB from a panel
const MAP_PICTURE_RE = /^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;
const mapNum = (v) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e6 ? Math.round(v * 100) / 100 : null);

/** The maps of this world that the player changed, by place numbers. A place the book no longer has stays in the file and is left out here. */
function mapLands(chatId, { places, world }) {
    const out = [], X = (id) => places.ix.get(id);
    if (!world) return out;
    for (const [k, e] of Object.entries(mapBankPart(chatId, 'lands'))) {
        if (!k.startsWith(`${world}|`) || !isPlainObject(e)) continue;
        const of = X(k.slice(world.length + 1));
        if (of === undefined) continue;
        const pic = isPlainObject(e.pic) ? { w: e.pic.w, h: e.pic.h, at: e.pic.at, on: e.pic.on !== false, ...(e.pic.strength ? { strength: e.pic.strength } : {}), pins: (Array.isArray(e.pins) ? e.pins : []).filter(p => X(p[0]) !== undefined).map(([id, x, y]) => [X(id), x, y]) } : null;
        out.push({ of, spots: Object.entries(isPlainObject(e.spots) ? e.spots : {}).filter(([id]) => X(id) !== undefined).map(([id, [x, y]]) => [X(id), x, y]), pic });
    }
    return out;
}

/** Take an own picture out of the storage: its file is emptied. */
async function mapPictureDrop(pic) {
    if (!pic || !pic.file) return;
    try { await spindle.storage.setJson(pic.file, null); } catch (e) { logW(`[RPG Companion HMS] An old map picture could not be removed: ${e?.message || e}`); }
}

/** Keep a new own picture for a map: the file first, then the entry, so a failed write leaves the old picture as it was. */
async function mapPictureSave(chatId, land, p) {
    const w = Math.round(mapNum(p.w) || 0), h = Math.round(mapNum(p.h) || 0);
    if (typeof p.data !== 'string' || p.data.length > MAP_PICTURE_MAX || !MAP_PICTURE_RE.test(p.data) || w < 1 || h < 1) return 'This picture could not be used. Try a PNG, JPEG or WebP picture.';
    const old = land.pic, at = Date.now();
    if (chatId === SANDBOX_ID) land.pic = { data: p.data, w, h, at, on: true };
    else {
        const file = `mappic_${at.toString(36)}${Math.random().toString(36).slice(2, 8)}.json`;
        try { await spindle.storage.setJson(file, { v: 1, data: p.data }); } catch (e) { return `The picture could not be saved: ${e?.message || e}`; }
        land.pic = { file, w, h, at, on: true };
    }
    land.pins = [];
    await mapPictureDrop(old);
    return true;
}

/** The own picture of a map as a data address, or null. */
async function mapPictureRead(chatId, { world }, of) {
    const e = world && of ? mapBankPart(chatId, 'lands')[`${world}|${of}`] : null, pic = isPlainObject(e) && isPlainObject(e.pic) ? e.pic : null;
    if (!pic) return null;
    if (pic.data) return { at: pic.at, data: pic.data };
    const r = await readJsonFile(pic.file, { object: true });
    return !r.failed && isPlainObject(r.value) && MAP_PICTURE_RE.test(r.value.data) ? { at: pic.at, data: r.value.data } : null;
}

/**
 * One change by hand to the map: true when something was kept, a sentence when it was refused, false when there was nothing to do.
 * `map` and `place` are place numbers of the graph `version`; with another version the panel is behind, and gets the new state instead.
 */
async function mapEdit(chatId, chat, st, p) {
    const g = mapGround(chatId, chat);
    if (!g || p.version !== g.places.version) return false;
    const ids = new Map([...g.places.ix].map(([id, i]) => [i, id])), idOf = (v) => ids.get(v), place = idOf(p.place), of = idOf(p.map);
    const facts = mapFacts(g.places);
    if (p.op === 'stage') {
        const list = facts.grow.find(l => l[0].parent === place), marks = mapMarks(st, true);
        if (!list) return false;
        if (list.some(n => n.stage.n === p.n)) marks.stages[place] = p.n; else delete marks.stages[place];
        await saveChatState(chatId, st);
        return true;
    }
    if (p.op === 'show') {
        const list = p.place === null ? facts.later : facts.later.filter(n => n.id === place), marks = mapMarks(st, true);
        if (!list.length) return false;
        for (const n of list) if (p.on) marks.shown[n.id] = true; else delete marks.shown[n.id];
        await saveChatState(chatId, st);
        return true;
    }
    if (!g.world || !of) return false;
    // the rest changes the map of a place, for every story of this world
    const lands = mapBankPart(chatId, 'lands', true), key = `${g.world}|${of}`;
    if (!lands) return false;
    if (mapBankReadFailed && chatId !== SANDBOX_ID) { mapBankSaveSoon(); return false; }       // it says why nothing can be kept
    const land = isPlainObject(lands[key]) ? lands[key] : { at: 0, spots: {} };
    if (!isPlainObject(land.spots)) land.spots = {};
    const x = mapNum(p.x), y = mapNum(p.y);
    if (p.op === 'move' && place && x !== null && y !== null) { delete land.spots[place]; land.spots[place] = [x, y]; }
    else if (p.op === 'back' && (place ? land.spots[place] : Object.keys(land.spots).length)) { if (place) delete land.spots[place]; else land.spots = {}; }
    else if (p.op === 'picture') { const r = await mapPictureSave(chatId, land, p); if (r !== true) return r; }
    else if (p.op === 'pictureOff' && land.pic) { const old = land.pic; delete land.pic; delete land.pins; await mapPictureDrop(old); }
    else if (p.op === 'pictureShow' && land.pic) {
        land.pic.on = !!p.on;
        if (mapNum(p.strength) !== null) land.pic.strength = Math.min(100, Math.max(20, Math.round(p.strength)));
    }
    else if (p.op === 'pins' && land.pic && Array.isArray(p.pins)) {
        land.pins = p.pins.filter(Array.isArray).map(([v, a, b]) => [idOf(v), mapNum(a), mapNum(b)]).filter(([id, a, b], i, all) => id && a !== null && b !== null && all.findIndex(o => o[0] === id) === i).slice(0, MAP_PINS_MAX);
    }
    else return false;
    const spots = Object.keys(land.spots);
    for (const id of spots.slice(0, Math.max(0, spots.length - MAP_SPOTS_MAX))) delete land.spots[id];      // the oldest first
    land.at = Date.now();
    if (spots.length || land.pic) lands[key] = land; else delete lands[key];
    const keys = Object.keys(lands);
    if (keys.length > MAP_LANDS_MAX) for (const k of keys.sort((a, b) => (lands[a].at || 0) - (lands[b].at || 0)).slice(0, keys.length - MAP_LANDS_MAX)) { const old = lands[k].pic; delete lands[k]; await mapPictureDrop(old); }
    if (chatId !== SANDBOX_ID) mapBankSaveSoon();
    return true;
}
