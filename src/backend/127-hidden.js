// ───────────────────────────── The living world: hidden events (Wave 4D, task 95) ─────────────────────────────
// Something on its way that the player does not know about yet: a planted detail (Chekhov's gun) with `hidden` and `due`, in the record
// of the reply that loaded it. 150 reads the two fields, 170 folds, tells and shows them. Here: the switch, the two fold helpers, what a
// re-read keeps, the scrub that keeps the text of a hidden event out of every other text of the block, and the Reveal.
//
// The text of a hidden event never goes into a log line, a toast or a title. A Reveal op names an event by its reply, swipe and `n`, its
// place among the hidden loads of that record.

const HIDDEN_OPS_MAX = 60;
const HIDDEN_AFTER_DUE = 10;          // replies after it is due before a hidden event is pruned

/** The switch, with what it depends on: hidden events, planted details and Minds. */
function hiddenOn(sc = simCfg()) { return !!(sc.on && sc.chekhov && (hmsCfg().minds || {}).hidden === true); }

/** A planted detail the player may not read: hidden, and neither revealed nor happened. */
const hiddenSecret = (b) => !!(b.hidden && !b.revealed);

/** The events still on their way that the player does not know about, oldest first (the fold's bullets are in that order). */
function hiddenAhead(fold) { return fold.chekhov.filter(b => hiddenSecret(b) && b.status === 'live'); }

const hiddenLoads = (c) => (isPlainObject(c) && Array.isArray(c.load) ? c.load.filter(l => l && l.hidden) : []);

/** What the record of the reply being read holds (a Refresh, a Continue): { c: its chekhov, opened: the places a Reveal named }. */
function hiddenOld(x) {
    const m = x.excludeId ? x.chat.find(c => c.id === x.excludeId) : null;
    const c = m ? (getSwipeData(m) || {}).chekhov : null;
    const ops = x.st && x.st.hidden && Array.isArray(x.st.hidden.ops) ? x.st.hidden.ops : [];
    return { c: isPlainObject(c) ? c : null, opened: new Set(m ? ops.filter(o => o.msgId === m.id && o.swipeId === (m.swipe_id ?? 0)).map(o => o.n) : []) };
}

/**
 * The planted details a swipe's record keeps when its reply is read again. A record that holds hidden events keeps exactly those, first
 * and in their order (a re-read cannot see them in the prose, and a Reveal op names one by its place among them). An event the record had
 * paid off stays seen (`seen`, its text) when the new block does not pay it off again. Everything else is the new block's.
 */
function hiddenKeep(next, prev) {
    if (!next || !isPlainObject(prev)) return next;
    const held = hiddenLoads(prev);
    const paid = simRefTexts(next.fired, next.firedText);
    const seen = hiddenOn() || prev.seen ? [...new Set([...(prev.seen || []), ...simRefTexts(prev.fired, prev.firedText).filter(t => !paid.includes(t))])].slice(-12) : [];
    let out = next;
    if (held.length) out = { ...out, load: [...held, ...next.load.filter(l => !l.hidden && !held.some(h => simSameFact(h.what, l.what)))] };
    if (seen.length) out = { ...out, seen };
    return out;
}

// ── the scrub: the block before any reader sees it ──

/** The words of a text simSameFact compares. */
const hiddenWords = (s) => new Set(String(s).toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}\s]+/gu, ' ').split(/\s+/).filter(w => (w.length > 2 || /\d/.test(w)) && !ATLAS_STOP.has(w)));

/** Words that say nothing of what happens or what somebody is up to: two texts that share only these have nothing in common. */
const HIDDEN_PLAIN = new Set(`that this these those them they their theirs there then than with without within from into onto over under after before until when where which while who whom whose
what why how will would shall should can could may might must has have had having been being was were are not but nor yet you your yours his her hers him she its our ours out off all any some none one two
more most much many other others another own about against because though such only just also too very still ever never always again now here like through between toward towards upon per via
know knows known want wants wanted get gets getting got make makes making made let lets take takes taking took give gives gave keep keeps keeping kept come comes came goes going gone went put puts
way thing things something somebody someone anything anybody anyone nothing nobody everything everybody everyone himself herself itself themselves yourself`.split(/\s+/));

/**
 * Whether a text says a whole event. One word cannot (a name alone, "Emilia"), and a short text, of three words at most, only when it
 * holds at least half of the event's words ("The Road to the Manor" is not the assassin on that road); so must a text that shares only small
 * words with it ("to know what you are").
 */
function hiddenSame(text, secret) {
    const t = hiddenWords(text), s = hiddenWords(secret);
    if (t.size < 2 && s.size >= 2) return false;
    const both = [...s].filter(w => t.has(w));
    if ((t.size <= 3 || both.every(w => HIDDEN_PLAIN.has(w))) && both.length * 2 < s.size) return false;
    return simSameFact(text, secret);
}

/** Whether these texts of one item, one by one or together, say one of the hidden events. */
function hiddenSays(secrets, ...texts) {
    const list = texts.filter(t => typeof t === 'string' && t.trim());
    if (list.length > 1) list.push(list.join(' '));
    return list.some(t => secrets.some(s => hiddenSame(t, s)));
}

/** A load of the block as simChekhovNormalize reads it: its text, and whether it is a hidden one. */
const hiddenWhat = (l) => (typeof l === 'string' ? l : isPlainObject(l) ? l.what ?? l.desc ?? l.detail : null);
const hiddenMarked = (l) => isPlainObject(l) && (l.hidden === true || /^\s*(true|yes)\s*$/i.test(String(l.hidden)));

/** The events the block must not give away: every hidden event open before this reply, those its record holds and those it loads; not one that has happened. */
function hiddenSecrets(obj, x) {
    const c = isPlainObject(obj) && isPlainObject(obj.chekhov) ? obj.chekhov : {};
    const refs = (v) => (Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[,;]/) : []).map(r => String((isPlainObject(r) ? r.id ?? r.what : r) ?? '').trim()).filter(Boolean);
    const open = x.fold ? hiddenAhead(x.fold) : [];
    const old = hiddenOld(x), was = old.c || {};
    const happened = [
        ...refs(c.fired ?? c.fire).map(ref => simBulletFind(open, ref)),          // the ids of this reply's own request; stored with their texts
        ...simRefs(was.fired, was.firedText).map(([ref, text]) => simRefFind(open, ref, text)),
        ...(was.seen || []).map(t => simRefFind(open, t, t, true))
    ];
    const paid = new Set(happened.filter(Boolean));
    const seen = [...(was.seen || []), ...simRefTexts(was.fired, was.firedText)];
    const held = hiddenLoads(was).filter((l, n) => !old.opened.has(n) && !seen.some(t => simSameFact(t, l.what)));
    const loaded = (Array.isArray(c.load) ? c.load : []).filter(hiddenMarked);
    return [...open.filter(b => !paid.has(b)).map(b => b.what), ...held.map(l => l.what), ...loaded.map(hiddenWhat)].filter(t => typeof t === 'string' && t.trim());
}

// whom or what an item is: one that says an event goes whole (a reader would put a name of its own in its place)
const HIDDEN_NAMES = ['name', 'who', 'to', 'target', 'key', 'about', 'spell'];
const HIDDEN_GONE = Symbol('gone');

/** Every text in a value. */
function hiddenTexts(v) {
    if (typeof v === 'string') return [v];
    return Array.isArray(v) || isPlainObject(v) ? Object.values(v).flatMap(hiddenTexts) : [];
}

/**
 * A value of the block without what says a hidden event: the same value when nothing does. The text that says one is taken out and what
 * holds it stays; a reader drops an item that lacks its own text. A plain text in a list goes. HIDDEN_GONE: the value itself goes.
 */
function hiddenWalk(v, says) {
    if (typeof v === 'string') return says(v) ? HIDDEN_GONE : v;
    if (Array.isArray(v)) {
        const out = v.map(item => hiddenItem(item, says));
        return out.every((item, i) => item === v[i]) ? v : out.filter(item => item !== HIDDEN_GONE);
    }
    if (!isPlainObject(v)) return v;
    let out = v;
    for (const [k, value] of Object.entries(v)) {
        const left = hiddenWalk(value, says);
        if (left === value) continue;
        if (out === v) out = { ...v };
        if (left === HIDDEN_GONE) delete out[k]; else out[k] = left;
    }
    return out;
}

/**
 * One item (of a list, or a key's object): its texts asked one by one, then together (the longest go until the rest says nothing); only one
 * whose name says an event goes whole.
 */
function hiddenItem(item, says) {
    if (!isPlainObject(item)) return hiddenWalk(item, says);
    if (HIDDEN_NAMES.some(k => says(item[k]))) return HIDDEN_GONE;
    let out = hiddenWalk(item, says);
    const own = Object.keys(out).filter(k => typeof out[k] === 'string' && !HIDDEN_NAMES.includes(k)).sort((a, b) => out[b].length - out[a].length);
    while (own.length && says(own.map(k => out[k]).join(' '))) { out = { ...out }; delete out[own.shift()]; }
    return out;
}

/** The planted details: a hidden load and what is paid off or dropped stay as they are; every other text is asked like the rest. */
function hiddenChekhov(c, says) {
    if (!isPlainObject(c)) return hiddenWalk(c, says);
    let out = c;
    for (const [k, value] of Object.entries(c)) {
        if (k === 'fired' || k === 'fire' || k === 'drop' || k === 'pruned') continue;          // they name what happened or can no longer happen
        let left;
        if (k === 'load' && Array.isArray(value)) {
            const loads = value.map(l => (hiddenMarked(l) ? l : hiddenItem(l, says)));
            left = loads.every((l, i) => l === value[i]) ? value : loads.filter(l => l !== HIDDEN_GONE);
        } else left = hiddenWalk(value, says);
        if (left === value) continue;
        if (out === c) out = { ...c };
        if (left === HIDDEN_GONE) delete out[k]; else out[k] = left;
    }
    return out;
}

/** One key of the block: what is left of its value. Of a rival's entry only the clue is shown to the player (218). */
/** A rival's entry: the scheme and its steps are as secret as an event and stay (218 keeps them); a clue or a time that says one goes, and so does an entry with one for a name. */
function hiddenRival(e, says) {
    if (!isPlainObject(e)) return hiddenWalk(e, says);
    if (says(e.who, e.name)) return HIDDEN_GONE;
    const gone = ['clue', 'due'].filter(k => says(e[k]));
    return gone.length ? { ...e, ...Object.fromEntries(gone.map(k => [k, null])) } : e;
}
function hiddenScrubKey(key, value, says) {
    if (key === 'rivals') {
        if (!Array.isArray(value)) return hiddenRival(value, says);
        const out = value.map(e => hiddenRival(e, says));
        return out.every((e, i) => e === value[i]) ? value : out.filter(e => e !== HIDDEN_GONE);
    }
    return key === 'chekhov' ? hiddenChekhov(value, says) : isPlainObject(value) ? hiddenItem(value, says) : hiddenWalk(value, says);
}

const hiddenFailed = (key) => logW('[RPG Companion HMS] Hidden events: a key of the block could not be checked and was left out of this reply', key);

/**
 * The block as the readers may see it (126 livingScrub, on the object as it was parsed); the same object when nothing says one of the
 * secrets `list` gives. It fails closed: a key that cannot be checked is left out whole, each on its own, and when the secrets cannot be
 * listed every key with a text is left out. A block that is a list is one of characters. `one`: what is left of one key's value.
 */
function hiddenScrubList(obj, listed, one = hiddenScrubKey) {
    let secrets = null;
    try { secrets = listed(); } catch { secrets = null; }
    if (secrets && !secrets.length) return obj;
    const says = (...texts) => hiddenSays(secrets, ...texts);
    const list = Array.isArray(obj);
    const entries = list ? [['characters', obj]] : Object.entries(obj);
    const out = {};
    let changed = false;
    for (const [key, value] of entries) {
        let left;
        try {
            if (!secrets) { if (!hiddenTexts(value).length) left = value; else throw new Error('no list of hidden events'); }
            else left = one(key, value, says);
        } catch { left = HIDDEN_GONE; hiddenFailed(key); }
        if (left !== value) changed = true;
        if (left !== HIDDEN_GONE) out[key] = left;
    }
    if (!changed) return obj;
    return list ? out.characters || [] : out;
}
const hiddenScrub = (obj, x) => hiddenScrubList(obj, () => hiddenSecrets(obj, x));

/** Where the JSON-looking stretch that opens at `from` ends: after its closing bracket, else the end of the text. */
function hiddenJsonEnd(text, from) {
    let depth = 0, quote = null;
    for (let i = from; i < text.length; i++) {
        const ch = text[i];
        if (quote) { if (ch === '\\') i++; else if (ch === quote) quote = null; }
        else if (ch === '"' || (ch === "'" && /[{[,:]\s*$/.test(text.slice(Math.max(from, i - 40), i)))) quote = ch;
        else if (ch === '{' || ch === '[') depth++;
        else if ((ch === '}' || ch === ']') && --depth === 0) return i + 1;
    }
    return text.length;
}

/**
 * A reply for the bug report while hidden events are on: every fenced block, every side-panel block and every JSON-looking stretch, which
 * can hold one, is named by its size only. The prose and the HUD stay, also a HUD written inside a fence.
 */
function hiddenBlockless(text) {
    const note = (block) => `[side-panel block left out: ${block.length} characters]`;
    const hud = new RegExp(HUD_HEAD_RE.source, 'im');
    let out = String(text)
        .replace(/```[\s\S]*?(?:```|$)/g, (block) => (hud.test(block) ? block : note(block)))
        .replace(/<rpg_companion>[\s\S]*?(?:<\/rpg_companion>|$)/gi, note);
    // a bracket with a quoted key behind it, also a key cut off by the end of the text
    const open = /[{[](?=[\s{[]*(?:"(?:[^"\\\n]|\\.)*(?:"\s*:|\s*$)|'(?:[^'\\\n]|\\.)*'\s*:))/g;
    for (let m; (m = open.exec(out));) {
        const end = hiddenJsonEnd(out, m.index), put = note(out.slice(m.index, end));
        out = out.slice(0, m.index) + put + out.slice(end);
        open.lastIndex = m.index + put.length;
    }
    return out.replace(/<rpg_c[a-z_]*$/i, '');
}

// ── the Reveal ──

/** `{ op: 'reveal', n }`, `n` = the count the panel showed: the oldest hidden event becomes a normal planted detail. */
function hiddenEdit(p, x) {
    if (p.op !== 'reveal') return false;
    const ahead = hiddenAhead(x.fold);
    if (!ahead.length || Number(p.n) !== ahead.length) {
        setStatus(x.chatId, 'warning', 'That one is gone: the reply it came from has changed.');
        pushState(x.chatId).catch(() => {});
        return false;
    }
    const b = ahead[0];
    livingOp(x.st, 'hidden', { msgId: b.msgId, swipeId: b.swipeId, n: b.n }, HIDDEN_OPS_MAX);
    setStatus(x.chatId, 'ok', 'Revealed. It is with the planted details now.');
    return true;
}

// The sample events of the test zone, loaded in a world's first turn (the texts of tasks/design/living/parts.mjs, SAMPLE; cote's due time lies behind
// the scripted HUD, so it is written ahead of it).
const hiddenDemo = (...load) => ({ 0: { chekhov: { load: load.map(([what, w, due]) => ({ what, w, hidden: true, ...(due ? { due } : {}) })) } } });

livingPart({
    id: 'hidden',
    on: () => hiddenOn(),
    scrub: hiddenScrub,
    edit: hiddenEdit,
    diag: (x) => (x.fold ? hiddenAhead(x.fold).length : null),
    demo: {
        rezero: hiddenDemo(['an assassin sent for Emilia is on the road to the manor', 3, 'Day 5, 18:00'], ['the merchant Russel comes back to ask for his answer', 2, 'Day 4, 12:00']),
        overlord: hiddenDemo(['the Slane Theocracy sends a scripture unit to look at the ruins', 3]),
        cote: hiddenDemo(['Ry\u016ben has paid someone in Class D to copy the answers', 2, 'May 21, 00:00']),
        mushoku: hiddenDemo(['Philip\u2019s letter with the tutoring offer is on its way', 2, 'Day 40, 12:00']),
        undertale: hiddenDemo(['Undyne has read Papyrus\u2019s report and waits at the bridge', 3]),
        darksouls: hiddenDemo(['Lautrec means to kill the fire keeper once he is let out', 3]),
        skyrim: hiddenDemo(['a courier from the Thalmor is asking for you in Riverwood', 2, '6th of Last Seed, 20:00']),
        potter: hiddenDemo(['Malfoy has told Filch about the duel at midnight', 2, '12 September, 23:50']),
        tensura: hiddenDemo(['the Orc Lord\u2019s army has turned toward the forest', 3, 'Day 30, 12:00']),
        scp: hiddenDemo(['the footprints on the roof start again on the third night', 3, '29 December, 03:00'])
    }
});
