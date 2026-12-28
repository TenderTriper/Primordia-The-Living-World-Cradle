// ───────────────────────────── The living world (Wave 4D): the hook ─────────────────────────────
// Each card of the wave registers one part with livingPart, at the top level of its own file, and the rest of the backend calls the
// functions below, each from one place. With no part on, nothing is added anywhere: not a key, a line or a field.
//
// def = { id, on(), keys, order, asks(st), request(x), scrub(obj, x), read: { key: (value) => clean | null }, after(comp, x), note(x), panel(x),
//         edit(p, x), diag(x), demo: { world: { turn: { blockKey: value } } }, begin(world, st) }. Only id and on are required. `id` is also the
// `part` of living_edit. `scrub` gets the parsed block before any reader and returns it as the readers may see it (the same object: untouched).
// `asks`: a part that has something to ask in some chats only (rivals) says whether this chat's state is one. `begin`: what a scripted
// world of the test zone starts with.
// x = { chatId, chat, st, userName, excludeId, mode, block, hud, rep, fold, chain } (livingCtx); `block`, for `note` only: the reply the notes stand beside writes the side-panel block.
const LIVING = [];
function livingPart(def) { LIVING.push(def); }

/** Runs one function of a part. One that throws is logged by the part's id only (an error's text can hold a hidden event) and left out. */
function livingTry(p, fn, otherwise = null) {
    try { return fn(); } catch { logW(`[RPG Companion HMS] A part of the living world failed and was left out: ${p.id}`); return otherwise; }
}

/** The parts whose switch is on. */
function livingOn() { return LIVING.filter(p => livingTry(p, () => !!p.on(), false)); }

/** What a part is handed. `rep`, `fold`, `chain` and, when the caller has none at hand, `hud` are worked out on first use. */
function livingCtx({ chatId, chat = [], st = null, userName = null, excludeId = null, mode = null, block = false, hud, fold }) {
    const x = { chatId, chat: chat || [], st, userName, excludeId, mode, block };
    const lazy = (key, make, given) => {
        let value = given;
        Object.defineProperty(x, key, { enumerable: true, get() { if (value === undefined) value = make(); return value; } });
    };
    lazy('hud', () => { const tl = hmsTimeline(excludeId ? x.chat.filter(m => m.id !== excludeId) : x.chat); return tl.length ? tl[tl.length - 1].hud : null; }, hud);
    lazy('rep', () => simReplies(x.chat, excludeId));
    lazy('fold', () => (simWanted() ? simFold(x.chat, st, { userName, excludeId }) : null), fold);
    lazy('chain', () => storyChain(x.chat));
    return x;
}

/** The request parts of the parts that are on: each goes into the side-panel rules at its `order`. */
function livingRequests(x) {
    const out = [];
    for (const p of livingOn()) {
        const r = p.request ? livingTry(p, () => p.request(x)) : null;
        if (r) out.push({ json: r.json, rules: r.rules, lines: r.lines || [], keys: r.keys || p.keys || [], order: p.order });
    }
    return out;
}

/** Whether a part that is on asks something of the block in this chat. A part that only shows (the feed, the Forge) asks nothing. */
function livingWanted(st) { return livingOn().some(p => !!p.request && (!p.asks || livingTry(p, () => p.asks(st), false))); }

/** The parsed block as the parts let the readers see it. A part whose scrub throws leaves nothing to read: an unchecked block may not pass. */
function livingScrub(obj, x) {
    let out = obj;
    for (const p of livingOn()) if (p.scrub) out = livingTry(p, () => p.scrub(out, x), {});
    return out;
}

/** Reads each part's keys out of the parsed block into `res`. */
function livingRead(obj, res) {
    for (const p of livingOn()) {
        for (const [key, read] of Object.entries(p.read || {})) {
            if (obj[key] === undefined) continue;
            const v = livingTry(p, () => read(obj[key]));
            if (v !== null && v !== undefined) { res[key] = v; res.found = true; }
        }
    }
}

/** Each part's last word on the whole parsed block, before the record is written. A part that fails here keeps nothing of this reply. */
function livingAfter(comp, x) {
    for (const p of livingOn()) {
        if (!p.after) continue;
        if (!livingTry(p, () => { p.after(comp, x); return true; }, false)) for (const key of p.keys || []) delete comp[key];
    }
}

/** The record's keys of the parts that are on: this block's value, else what the swipe holds, else null (no key from a part that asks in some chats only). */
function livingStoreKeys(comp, prev) {
    const out = {};
    for (const p of livingOn()) for (const key of p.keys || []) { const v = comp[key] ?? prev[key] ?? null; if (v !== null || !p.asks) out[key] = v; }
    return out;
}

/** The parts' lines of the short notes: [{ name, text }], `name` as the cost chip shows it. */
function livingNotes(x) {
    const out = [];
    for (const p of livingOn()) {
        const n = p.note ? livingTry(p, () => p.note(x)) : null;
        if (n && n.text) out.push({ name: n.name || p.id, text: n.text });
    }
    return out;
}

/** What the parts add to `hms` in the state message. */
function livingPanel(x) {
    const out = {};
    for (const p of livingOn()) if (p.panel) Object.assign(out, livingTry(p, () => p.panel(x)));
    return out;
}

/** The parts' counts for the bug report, by id; undefined when none has any, so the report gets no key. */
function livingDiag(x) {
    const out = {};
    for (const p of livingOn()) {
        const d = p.diag ? livingTry(p, () => p.diag(x)) : null;
        if (d) out[p.id] = d;
    }
    return Object.keys(out).length ? out : undefined;
}

/** A block with `add` merged in: a new key is set, an object is merged key by key, an array is appended to. */
function livingMerge(base, add) {
    const out = { ...base };
    for (const [k, v] of Object.entries(add)) {
        if (Array.isArray(out[k]) && Array.isArray(v)) out[k] = [...out[k], ...v];
        else if (isPlainObject(out[k]) && isPlainObject(v)) out[k] = livingMerge(out[k], v);
        else out[k] = v;
    }
    return out;
}

/** The scripted block of a test-zone turn (`turn`: the place in the world's script, from 0) with the parts' demo keys. */
function livingDemo(world, turn, block) {
    let out = block;
    for (const p of livingOn()) out = livingTry(p, () => { const add = p.demo?.[world]?.[turn]; return add ? livingMerge(out, add) : out; }, out);
    return out;
}

/** What the parts put into the chat state of a scripted world of the test zone before its first turn. */
function livingBegin(world, st) { for (const p of livingOn()) if (p.begin) livingTry(p, () => p.begin(world, st)); }

/** A part's panel, built again only when something it can read has changed: the replies, the chat state, the settings, the lorebooks. `memo`: chatId -> { sig, pool, panel }. */
function livingKept(memo, x, build) {
    const pool = lorePool.get(x.chatId), sig = JSON.stringify([chronVersion(x.chat, x.st, x.chatId), x.excludeId, x.userName, settings, x.st]);
    let c = memo.get(x.chatId);
    if (!c || c.sig !== sig || c.pool !== pool) {
        memo.set(x.chatId, c = { sig, pool, panel: build(x) });
        trimOldest(memo, 8);
    }
    return c.panel;
}

/** Adds a hand change to a store of the chat state (`st[key].ops`), with the time; the newest `max` are kept. */
function livingOp(st, key, op, max) {
    if (!isPlainObject(st[key])) st[key] = {};
    const ops = Array.isArray(st[key].ops) ? st[key].ops : [];
    st[key].ops = [...ops, { ...op, at: Date.now() }].slice(-max);
}

/**
 * Where the changes by hand stand among the replies the player saw: Map(place in `all` -> ops, in their order), -1 before the first. A
 * change made after a reply that is gone stands where that reply was, and never before an earlier change of the same thing (`of`).
 */
function livingPlaces(ops, all, of) {
    const place = new Map(all.map((e, i) => [e.msg.id, i])), floor = new Map(), out = new Map();
    for (const o of ops) {
        const at = place.has(o.after) ? place.get(o.after) : Math.min((Number.isInteger(o.i) ? o.i : 0) - 1, all.length - 1);
        const p = Math.max(at, -1, floor.get(of(o)) ?? -1);
        floor.set(of(o), p);
        out.set(p, [...(out.get(p) || []), o]);
    }
    return out;
}

// ── the feed: what has changed between the people you starred and others (the Off screen card) ──

const SIM_FEED_AXIS = {
    eros: ['{A} is more drawn to {B}', '{A} is less drawn to {B}'],
    ludus: ['{A} jokes more with {B}', '{A} jokes less with {B}'],
    philia: ['{A} thinks more kindly of {B}', '{A} has cooled towards {B}'],
    pragma: ['{A} relies more on {B}', '{A} relies less on {B}'],
    storge: ['{A} has grown fonder of {B}', '{A} feels less at home with {B}'],
    agape: ['{A} cares more for {B}', '{A} cares less for {B}'],
    misos: ['{A} has come to dislike {B} more', '{A} is less bitter about {B}'],
    eris: ['{A} quarrels more with {B}', '{A} quarrels less with {B}'],
    echthros: ['{A} has turned against {B}', '{A} is less hostile to {B}'],
    stasis: ['{A} digs in against {B}', '{A} gives way to {B} more'],
    adiaphora: ['{A} pays {B} less attention', '{A} notices {B} more'],
    phthonos: ['{A} has grown jealous of {B}', '{A} envies {B} less']
};
const SIM_FEED_MODE = {
    stranger: '{A} and {B} are strangers again',
    warm: '{A} and {B} are on good terms',
    strained: '{A} and {B} are on strained terms',
    severed: '{A} and {B} no longer speak',
    hostile: '{A} and {B} are enemies',
    'slow-burn': '{A} and {B} are slowly growing close',
    physical: '{A} and {B} are more than friends',
    lovers: '{A} and {B} are lovers',
    affair: '{A} and {B} have a secret affair',
    poly: '{A} and {B} share a love with others',
    committed: '{A} and {B} are a couple',
    unrequited: '{A} loves {B} without an answer'
};
const SIM_FEED_MAX = 20;            // six shown, the rest under "Earlier"

/**
 * What of one event of a pair may be shown or told: { mode: [from, to], moved: [[feeling, step]], why, debt, paid }. Two who are
 * guarded, now or when it happened (`young`: the player was), have no desire and no romantic state, and no words that came with one.
 */
function simFeedShown(ev, guarded) {
    const g = guarded || !!ev.young;
    const romantic = !!ev.mode && (SIM_ROMANTIC.has(ev.mode[0]) || SIM_ROMANTIC.has(ev.mode[1]));
    const hot = !!(ev.barred || (ev.moved || {}).eros || (ev.mode && SIM_ROMANTIC.has(ev.mode[1])));
    const said = (text) => (text && !(g && (hot || relHotText(text))) ? text : null);
    return { mode: ev.mode && !(g && romantic) ? ev.mode : null, moved: Object.entries(ev.moved || {}).filter(([id]) => !(g && id === 'eros')),
        why: said(ev.why), debt: said(ev.debt), paid: ev.paid && !(g && ev.paid.some(relHotText)) ? ev.paid : null };
}

/** One event of a pair as a sentence: the new state between them, else the feeling that moved most; null when neither. */
function simFeedLine(ev, guarded) {
    const shown = simFeedShown(ev, guarded);
    if (shown.mode) return SIM_FEED_MODE[shown.mode[1]];
    let top = null;
    for (const id of SIM_AXES) {
        const d = shown.moved.find(x => x[0] === id)?.[1];
        if (!d) continue;
        if (!top || Math.abs(d) > Math.abs(top.d)) top = { id, d };
    }
    return top ? SIM_FEED_AXIS[top.id][top.d > 0 ? 0 : 1] : null;
}

/** The feed, newest first: [{ text, turn, ago }], from the pairs with one side starred and the player on neither. */
function simFeed(fold) {
    const out = [];
    for (const p of fold.pairs.values()) {
        if (p.to === SIM_YOU || !(fold.stars.has(p.from) || fold.stars.has(p.to))) continue;
        const guarded = simGuardedPair(fold, p);
        const A = fold.minds.get(p.from)?.name || p.fromName, B = fold.minds.get(p.to)?.name || p.toName;
        for (const ev of p.events) {
            const line = simFeedLine(ev, guarded);
            if (!line) continue;
            const text = line.replace(/\{([AB])\}/g, (_, side) => (side === 'A' ? A : B));
            const why = simFeedShown(ev, guarded).why;
            out.push({ text: why ? `${text}: ${why}` : text, turn: ev.turn, ago: fold.turn - ev.turn });
        }
    }
    return out.sort((a, b) => b.turn - a.turn).slice(0, SIM_FEED_MAX);
}

// Nothing is stored and nothing is asked: the feed is read from the minds' pairs, which exist only with feelings between everyone.
livingPart({
    id: 'feed',
    on: () => { const c = simCfg(); return c.on && c.pairs === 'all'; },
    panel: (x) => (x.fold && x.fold.stars.size ? { feed: simFeed(x.fold) } : null)
});
