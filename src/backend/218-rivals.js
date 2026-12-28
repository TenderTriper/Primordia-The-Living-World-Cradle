// ───────────────────────────── The living world: rivals (Wave 4G, task 110) ─────────────────────────────
// A person of the story who works against the player on their own time (tasks/design/4g/contract.md). Who is a rival is the player's to say
// (st.rivals.ops); what a rival does comes from the story, in the block key `rivals` of each reply's record. A scheme is as secret as a
// hidden event: 127's scrub keeps it out of every other key of the block, and the panel gets a number until it is found out or revealed.
//
// The text of a scheme, and the name of a rival the story chose in secret, never go into a log line, a toast or a title.

const RIVAL_FAR = { contest: 'fair means only', opponent: 'tricks, rumours, bribes and pressure, but no lasting harm', enemy: 'whatever it takes' };
const RIVAL_PACE = { calm: 10, normal: 6, busy: 3 };          // replies from one step to the next
const RIVAL_FIRST = 3;                                        // the first step: at the earliest in the third reply after they were named
const RIVAL_REST = 120, RIVAL_LONG = 1440;                    // minutes on the HUD clock: at least so long between two steps; so long is time enough at any pace
const RIVAL_STAGES = ['plan', 'prepare', 'strike', 'worked', 'stopped', 'dropped'];
const RIVAL_DONE = new Set(['worked', 'stopped', 'dropped']);
const RIVAL_ENDS = ['peace', 'beaten', 'gone'];
const RIVAL_HOSTILE = ['misos', 'eris', 'echthros', 'phthonos'], RIVAL_TURNED = 10;        // Hate, Strife, Enmity, Envy toward the player
const RIVAL_BOND_RE = /(?<!\b(?:former|ex|old|not an?|no longer an?|once an?)[\s-]+)\b(?:rival|enemy|nemesis|arch-?enemy|foe)\b/i;
const RIVAL_CHILD = 10;                                       // an heir younger than this is not offered, nor a minor whose age nobody gave
const RIVAL_OPS_MAX = 120, RIVAL_NO_MAX = 60;

const rivalCfg = () => hmsCfg().rivals || {};
const rivalOn = () => rivalCfg().enabled !== false;
const rivalFar = (v) => (Object.hasOwn(RIVAL_FAR, v) ? v : 'opponent');

/** What the player decided in this chat: { ops, no }. */
function rivalState(st) {
    const s = isPlainObject(st && st.rivals) ? st.rivals : {};
    return { ops: Array.isArray(s.ops) ? s.ops.filter(isPlainObject) : [], no: Array.isArray(s.no) ? s.no : [] };
}
/** Whether the player has a rival here who was not ended by hand: what the block is asked for. */
function rivalAsks(st) {
    const on = new Set();
    for (const o of rivalState(st).ops) { if (o.op === 'add' || o.op === 'again') on.add(o.id); else if (o.op === 'end' || o.op === 'cut') on.delete(o.id); }
    return on.size > 0;
}
/** Whether any chat in memory has a rival: then a report names the side-panel block by its size only. */
function rivalKept() { return rivalOn() && [...chatStateCache.values()].some(st => rivalState(st).ops.length); }

// ── the block's key ──

/** `rivals` of the block: [{ who, scheme, step, stage, due, clue, end }], at most 3, one of each name. */
function rivalRead(v) {
    const list = Array.isArray(v) ? v : isPlainObject(v) ? [v] : null;
    if (!list) return null;
    const out = [];
    const word = (t, of) => { const w = String(t ?? '').trim().toLowerCase(); return of.includes(w) ? w : null; };
    for (const r of list) {
        if (!isPlainObject(r)) continue;
        const who = partyText(r.who ?? r.name, 60);
        if (!who || out.some(o => lockKey(o.who) === lockKey(who))) continue;
        out.push({ who, scheme: partyText(r.scheme, 160), step: partyText(r.step, 160), stage: word(r.stage, RIVAL_STAGES), due: partyText(r.due, 40), clue: partyText(r.clue, 160), end: word(r.end, RIVAL_ENDS) });
    }
    return out.slice(0, 3);
}
const rivalSays = (e) => !!(e.scheme || e.step || e.stage || e.clue || e.end);

/** What the record of the reply being read again holds (a Refresh, a Continue), or []. */
function rivalOld(x) {
    const m = x.excludeId ? x.chat.find(c => c.id === x.excludeId) : null, list = m ? (getSwipeData(m) || {}).rivals : null;
    return Array.isArray(list) ? list.filter(e => e && e.who) : [];
}

/**
 * The entries of people who are rivals, before the record is written; while the story is to choose one, the first entry of somebody who can
 * be one is the choice (`chosen`: the rival's id). A re-read cannot see a scheme in the prose, so what the record holds of one stays, with
 * the choice made there; clues and endings are the new block's.
 */
function rivalAfter(comp, x) {
    if (!Array.isArray(comp.rivals)) return;
    const F = rivalFold(x), old = rivalOld(x), open = F.list.find(r => !r.key) || null;
    if (!F.list.length) { delete comp.rivals; return; }          // nobody was asked about
    const was = open ? old.find(e => e.chosen === open.id) : null;
    const out = [];
    for (const e of comp.rivals) {
        const k = F.id(e.who);
        if (!k || k === FAM_YOU) continue;
        if (F.list.some(r => r.key === k) || (was && F.id(was.who) === k)) { if (rivalSays(e)) out.push({ ...e }); }
        else if (open && !was && !out.some(o => o.chosen) && rivalFree(x, F, k, e.who)) out.push({ ...e, chosen: open.id });
    }
    for (const o of old) {
        const at = out.findIndex(e => F.id(e.who) === F.id(o.who)), now = at < 0 ? { who: o.who, scheme: null, step: null, stage: null, due: null, clue: null, end: null } : out[at];
        const kept = { ...now, scheme: o.scheme ?? now.scheme, step: o.step ?? now.step, due: o.due ?? now.due, stage: RIVAL_DONE.has(now.stage) ? now.stage : o.stage ?? now.stage, ...(was === o ? { chosen: o.chosen } : {}) };
        if (at >= 0) out[at] = kept; else if (rivalSays(kept) || kept.chosen) out.push(kept);
    }
    comp.rivals = out;
}

// ── the fold ──

/** A line of schemes: { open, past, last }: the one under way, those that are over, the place of the last step. */
const rivalTrack = () => ({ open: null, past: [], last: null });

function rivalClose(T, end, i) {
    if (!T.open) return;
    T.past.push({ ...T.open, end, endAt: i });
    T.open = null;
}

/** One entry of a reply on a line of schemes. `at`: { i: its place, clock, when, msgId }. */
function rivalMove(T, e, at) {
    const what = e.scheme || (T.open ? null : e.step), done = RIVAL_DONE.has(e.stage), last = T.past[T.past.length - 1];
    if (what && !(T.open && (done || simSameFact(T.open.what, what)))) {          // one that is over is the one under way, in whatever words
        if (done && !T.open && last && simSameFact(last.what, what)) return;          // told again that it is over
        rivalClose(T, 'dropped', at.i);
        T.open = { what, stage: 'plan', steps: [], due: null, dueAt: null, found: false, ...at };
        T.last = at;
    }
    if (!T.open) return;
    if (e.step) T.open.steps.push({ text: e.step, ...at });
    if (e.step || (e.stage && e.stage !== T.open.stage)) T.last = at;
    if (e.stage) T.open.stage = e.stage;
    if (e.due) { T.open.due = e.due; T.open.dueAt = hmsParseWhen(e.due, at.clock); }
    if (e.clue) T.open.found = true;
    if (done) rivalClose(T, e.stage, at.i);
}

/** The words of a name that name somebody by themselves ("Corvin Halden": corvin, halden). */
const rivalNameWords = (name) => String(name || '').toLowerCase().normalize('NFKC').split(/[^\p{L}\p{M}\p{N}]+/u).filter(w => w && nameWord(w));
const rivalNamed = (text, name) => { const said = new Set(String(text || '').toLowerCase().normalize('NFKC').split(/[^\p{L}\p{M}\p{N}]+/u)); return rivalNameWords(name).some(w => said.has(w)); };

const rivalFolds = new WeakMap();          // a living-world context -> its fold

/**
 * The rivals of a chat: { all, list, over, id, K, dead }. `list` are the active ones, `over` the ended ones, oldest first; `id` is the
 * family's one id per person. A rival: { id, ids (with those it took over), key, name, far, about, from, secret, known, since, over, now, lost, clues }.
 *
 * What the story reports counts from the replies the world remembers (`now`, a line of schemes, and the endings); a clue counts from every
 * reply the player saw. `lost`: how far they had come before a Return by Death, until they have done something since. What the player
 * decided is the player's own: it stands at its place in the chat and stays when the reply it was made after is swiped or gone. That holds
 * for the person too: whom the story chose is theirs to change with a swipe, until the player decides something about somebody they know.
 */
function rivalFold(x) {
    const had = rivalFolds.get(x);
    if (had) return had;
    const S = rivalState(x.st), all = x.rep.all, live = x.rep.live;
    const K = relKnow(x.chat, x.st, x.excludeId || null, null, x.rep);
    const F = { all: [], list: [], over: [], id: K.id, K, dead: new Map() };
    rivalFolds.set(x, F);
    if (!S.ops.length) return F;
    const byPlace = livingPlaces(S.ops, all, o => o.id);
    const people = new Map();
    let lived = 0;                             // how many of the remembered replies lie behind
    /** The player decided something about this person by name: that is who the rival is from here on, whoever the story chose. */
    const settle = (r, who) => {
        const key = r.secret && who ? F.id(who) : null;
        if (!key) return;
        if (r.key !== key) Object.assign(r, { key, name: String(who), since: lived, over: null, now: rivalTrack(), before: rivalTrack(), clues: [] });
        r.known = true;
    };
    const decide = (p) => {
        for (const o of byPlace.get(p) || []) {
            const r = people.get(o.id);
            if (o.op === 'add') {
                const key = o.secret ? null : F.id(o.who);
                if (r || (!o.secret && (!key || key === FAM_YOU))) continue;
                // a swipe back can make the story's choice somebody the player has named since: one rival, theirs
                const same = key && [...people.values()].find(q => q.key === key && !q.over);
                if (same) people.delete(same.id);
                people.set(o.id, { since: lived, over: null, now: rivalTrack(), before: rivalTrack(), clues: [], shown: [], ...same,
                    id: o.id, ids: [o.id, ...(same ? same.ids : [])], key, name: o.secret ? null : String(o.who), far: rivalFar(o.far), about: o.about || null, from: o.from || null, secret: !!o.secret, known: !o.secret });
                continue;
            }
            if (!r) continue;
            if (o.op !== 'reveal') settle(r, o.who);
            if (o.op === 'change') { r.far = rivalFar(o.far); r.about = o.about || null; }
            else if (o.op === 'reveal') r.shown.push(o);
            else if (o.op === 'end') { rivalClose(r.now, 'dropped', p); r.over = { how: 'you', when: null }; }
            else if (o.op === 'again') { r.over = null; r.since = lived; r.now.last = null; }
            else if (o.op === 'cut') people.delete(o.id);
        }
    };
    decide(-1);
    all.forEach((e, i) => {
        const now = x.rep.keep.has(e);
        const at = { i, n: lived, clock: e.clock, when: chronWhen(e.hud), msgId: e.msg.id };
        if (now) lived++;
        for (const en of Array.isArray(e.d.rivals) ? e.d.rivals : []) {
            if (!en || !en.who) continue;
            const k = F.id(en.who);
            const pick = en.chosen ? people.get(en.chosen) : null;
            if (pick && !pick.key && k && k !== FAM_YOU && ![...people.values()].some(r => r.key === k && !r.over)) { pick.key = k; pick.name = en.who; }
            const r = [...people.values()].find(q => q.key === k && !q.over);
            if (!r) continue;
            if (en.clue) {
                if (!r.clues.some(c => simSameFact(c.text, en.clue))) r.clues.push({ text: en.clue, ...at, undone: !now });
                if (rivalNamed(en.clue, r.name)) r.known = true;
            }
            rivalMove(now ? r.now : r.before, en, at);
            if (now && en.end) { rivalClose(r.now, en.end === 'beaten' ? 'stopped' : 'dropped', i); r.over = { how: en.end, when: at.when || null }; }
        }
        // a scheme whose time has long passed without a word of it came to nothing
        if (now) for (const r of people.values()) { const s = r.now.open; if (s && s.dueAt !== null && e.clock !== null && e.clock >= s.dueAt) { s.late = (s.late || 0) + 1; if (s.late > HIDDEN_AFTER_DUE) rivalClose(r.now, 'dropped', i); } }
        decide(i);
    });
    const clock = live.length ? live[live.length - 1].clock : null;
    F.dead = rivalDead(x, F.id);
    for (const r of people.values()) {
        if (F.dead.has(r.key) && !r.over) { rivalClose(r.now, 'dropped', all.length - 1); r.over = { how: 'dead', when: F.dead.get(r.key) }; }
        const s = r.now.open, shown = (what) => r.shown.some(o => F.id(o.who) === r.key && simSameFact(o.what, what));
        if (s) {
            s.shown = shown(s.what);
            s.now = s.dueAt !== null && clock !== null && clock >= s.dueAt;
        }
        if (r.shown.some(o => F.id(o.who) === r.key)) r.known = true;
        const b = r.before.open || r.before.past[r.before.past.length - 1] || null;
        r.lost = b && !r.over && r.before.last.i > (r.now.last ? r.now.last.i : -1) 
            ? { what: b.what, stage: b.end || b.stage, msgId: b.msgId, hidden: b.end === 'worked' || b.end === 'stopped' || shown(b.what) ? [] : [b.what, ...b.steps.map(q => q.text)] } : null;
        F.all.push(r);
        (r.over ? F.over : F.list).push(r);
    }
    return F;
}

/** The dead, by the family's ids: Map(key -> when, or null), by their status, else by what the family knows of them. */
function rivalDead(x, id) {
    const out = new Map();
    if (npcStCfg().on) for (const p of npcStatusFold(x.chat, x.st, { excludeId: x.excludeId }).people.values()) {
        const s = p.list.find(q => q.key === 'dead');
        if (s) { const e = x.rep.live.find(q => q.clock !== null && q.clock === s.since); out.set(id(p.name), e ? chronWhen(e.hud) || null : null); }
    }
    if (familyOn()) for (const p of familyOf(x).people) if (p.dead && !out.has(id(p.name))) out.set(id(p.name), null);
    return out;
}

/** Whether somebody could become a rival now: not the player, not of the party, alive, and not a rival already (also not one the story chose). */
function rivalFree(x, F, key, name) {
    return !!key && key !== FAM_YOU && !partyMatch(partyRoster(x.st), name) && !F.dead.has(key) && !F.all.some(r => r.key === key);
}

// ── what stays secret ──

/** Whether the player reads this rival's plan: revealed, or the setting that always shows them. */
const rivalPlanOpen = (r) => rivalCfg().showPlans === true || !!(r.now.open && r.now.open.shown);
const rivalKnown = (r) => r.known || rivalCfg().showPlans === true;

/**
 * The schemes and steps the player must not read, with whose they are: [{ key, who, text }]. Those under way before this reply, the one from
 * before a Return by Death that the story is still told of, what the record of this reply holds and what its block (`obj`) reports. Not one
 * the block says is over in the open (worked, stopped), or that strikes with something to see; not what a clue said, nor what the player
 * reads already.
 */
function rivalHidden(x, obj = null) {
    if (!rivalOn() || rivalCfg().showPlans === true) return [];
    const F = rivalFold(x);
    if (!F.all.length) return [];
    const said = rivalRead(isPlainObject(obj) ? obj.rivals : null) || [], out = [];
    const open = (e) => e.stage === 'worked' || e.stage === 'stopped' || (e.stage === 'strike' && !!e.clue);
    const seen = new Set(said.filter(open).map(e => F.id(e.who)));
    const put = (key, who, texts, clues) => { for (const text of texts) if (text && !clues.some(c => simSameFact(c, text)) && !out.some(o => o.key === key && o.text === text)) out.push({ key, who, text }); };
    for (const r of F.all) {
        const s = r.now.open, clues = r.clues.map(c => c.text);
        if (seen.has(r.key)) continue;
        if (s && !rivalPlanOpen(r)) put(r.key, r.name, [s.what, ...s.steps.map(q => q.text)], clues);
        if (r.lost) put(r.key, r.name, r.lost.hidden, clues);
    }
    for (const e of [...rivalOld(x), ...said]) {
        const key = F.id(e.who), r = F.list.find(q => q.key === key);
        const read = r && rivalPlanOpen(r) && (!e.scheme || simSameFact(e.scheme, r.now.open.what));
        if (!open(e) && !seen.has(key) && !read) put(key, e.who, [e.scheme, e.step], e.clue ? [e.clue] : []);
    }
    return out;
}
const rivalSecrets = (x) => [...new Set(rivalHidden(x).map(s => s.text))];

/** The beginnings of the words that count in a text, without those to leave out: "Corvin is buying up the debts" is buyi, debt. */
const rivalStems = (text, but = null) => new Set([...hiddenWords(text)].filter(w => !HIDDEN_PLAIN.has(w) && !(but && but.has(w))).map(w => w.slice(0, 4)));
/** Whether a text of anybody's tells a scheme inside a longer sentence: three words of it at least, and more than half. */
const rivalTold = (text, secrets) => { const t = rivalStems(text); return t.size > 2 && secrets.some(s => { const own = [...rivalStems(s)], n = own.filter(w => t.has(w)).length; return n >= 3 && n * 2 > own.length; }); };
/** Whether something said of a rival's own doings comes near their scheme: two words in common, or `few`: one when it hardly says more. */
function rivalNear(text, scheme, but, few = true) {
    const t = rivalStems(text, but), n = [...rivalStems(scheme, but)].filter(w => t.has(w)).length;
    return n >= 2 || (few && n === 1 && t.size <= 2);
}

/**
 * The scrub of 127 for the schemes. This part's own key is read by nobody else. What the block says of a rival under their own name (their
 * plans, thoughts, moods) is asked more closely, since it is there that a scheme is told in other words; where they are stays. A rumour may
 * say what a scheme spreads, unless it names the rival.
 */
const RIVAL_OWN = ['agendas', 'characters', 'presentCharacters', 'characterThoughts', 'minds', 'relations', 'party'];
const RIVAL_LABELS = new Set([...HIDDEN_NAMES, 'where', 'loc', 'location', 'at']);          // they name somebody or a place: no scheme is told there

/** A rival's own entry without the texts that come near their scheme (`near(text, field)`), each asked by itself; HIDDEN_GONE: the value goes. */
function rivalOwn(v, near, field = null) {
    if (typeof v === 'string') return near(v, field) ? HIDDEN_GONE : v;
    if (Array.isArray(v)) {
        const out = v.map(item => rivalOwn(item, near, field));
        return out.every((item, i) => item === v[i]) ? v : out.filter(item => item !== HIDDEN_GONE);
    }
    if (!isPlainObject(v)) return v;
    const out = Object.entries(v).map(([k, value]) => [k, RIVAL_LABELS.has(k) ? value : rivalOwn(value, near, k)]);
    return out.every(([k, value]) => value === v[k]) ? v : Object.fromEntries(out.filter(([, value]) => value !== HIDDEN_GONE));
}

/** The words by which this chat calls the player and the people it knows, those of the block too. */
function rivalCast(x, obj) {
    const out = new Set(), put = (name) => rivalNameWords(name).forEach(w => out.add(w));
    const from = (d) => { for (const k of RIVAL_OWN) for (const p of Array.isArray(d[k]) ? d[k] : []) if (isPlainObject(p) && typeof p.name === 'string') put(p.name); };
    put(x.userName);
    for (const e of x.rep.all) from(e.d);
    from(obj);
    return out;
}
/** Of those, the ones a text writes as names ("a letter to Ram", not "the debts of the miller"). */
const rivalCalled = (text, cast) => (String(text).normalize('NFKC').match(/\p{Lu}[\p{L}\p{M}\p{N}]*/gu) || []).map(w => w.toLowerCase()).filter(w => cast.has(w));

function rivalScrub(obj, x) {
    let hidden = [], secrets = [], cast = null;
    const F = () => rivalFold(x), names = () => [...F().all.map(r => r.name), ...hidden.map(s => s.who)].filter(Boolean);
    const list = () => { hidden = rivalHidden(x, obj); return (secrets = [...new Set(hidden.map(s => s.text))]); };
    return hiddenScrubList(obj, list, (key, value, same) => {
        const says = (...texts) => same(...texts) || texts.some(t => typeof t === 'string' && rivalTold(t, secrets));
        if (key === 'rivals') return value;
        if (RIVAL_OWN.includes(key) && Array.isArray(value)) {
            const own = value.map(item => {
                const name = isPlainObject(item) ? item.name ?? item.who : null, k = typeof name === 'string' ? F().id(name) : null;
                const mine = k ? hidden.filter(s => s.key === k) : [];
                if (!mine.length) return item;
                cast = cast || rivalCast(x, obj);
                const asked = mine.map(s => [s.text, new Set([...rivalNameWords(name), ...rivalNameWords(s.who), ...rivalCalled(s.text, cast)])]);
                return rivalOwn(item, (text, field) => asked.some(([scheme, but]) => rivalNear(text, scheme, but, field !== 'bond')));          // a bond of a word or two ("a classmate") says what they are to you
            });
            return hiddenScrubKey(key, own.every((item, i) => item === value[i]) ? value : own, says);
        }
        if (key !== 'renown' || !isPlainObject(value) || !Array.isArray(value.rumours)) return hiddenScrubKey(key, value, says);
        const { rumours, ...rest } = value, left = hiddenScrubKey(key, rest, says);
        const kept = rumours.filter(m => !(hiddenTexts(m).some(t => says(t)) && names().some(n => hiddenTexts(m).some(t => rivalNamed(t, n)))));
        return left === rest && kept.length === rumours.length ? value : { ...(left === HIDDEN_GONE ? {} : left), rumours: kept };
    });
}

// ── the family ──

const RIVAL_KIN_WORDS = { parent: { f: 'mother', m: 'father' }, child: { f: 'daughter', m: 'son' }, spouse: { f: 'wife', m: 'husband' }, sibling: { f: 'sister', m: 'brother' } };
/** The words for somebody's own family: [{ key, name, as, word, you, dead, age }], children first; `you`: what they are to the player. */
const rivalAround = (x, name) => rivalKinOf(x)(name);
/** The same as a function of a name: what it reads of the whole family is worked out once. */
function rivalKinOf(x) {
    if (!familyOn()) return () => [];
    const G = familyGraph(x), K = rivalFold(x).K, called = (k) => G.names.get(k)?.name || k;
    const tree = new Map(familyOf(x).people.map(p => [p.id, p])), ages = familyAges(x, G.id);
    const W = familyWalk(G.links.filter(l => !(l.as === 'spouse' && (K.minor(called(l.a)) || K.minor(called(l.b))))));
    // the word the story gave, else the one their sex makes of the tie (any word a source has for them tells it)
    const sexOf = (k) => { for (const l of G.links) if ((l.turned ? l.b : l.a) === k) { const s = familySexOf(l.word); if (s) return s; } return null; };
    const wordOf = (e) => (!e.derived && familyWordFor(e.link, e.to)) || (RIVAL_KIN_WORDS[e.type] || {})[sexOf(e.to)] || e.type;
    const order = ['child', 'sibling', 'spouse', 'parent', 'relative'];
    return (name) => {
        const own = G.id(name), seen = new Set([own, FAM_YOU]), out = [];
        for (const e of W.edges.get(own) || []) {
            if (seen.has(e.to) || e.type === 'pet' || e.type === 'owner') continue;
            seen.add(e.to);
            const p = tree.get(e.to), rel = p ? rivalTie(p) : null;
            out.push({ key: K.id(called(e.to)), name: called(e.to), as: e.type, word: wordOf(e), you: rel && rel.startsWith('your ') ? rel : null,
                dead: !!(p && p.dead) || rivalFold(x).dead.has(K.id(called(e.to))), age: ages.get(e.to)?.age ?? null });
        }
        return out.sort((a, b) => order.indexOf(a.as) - order.indexOf(b.as));
    };
}
/** What a person of the tree is to the player, without the age: "your uncle", "Mira’s father". */
const rivalTie = (p) => p.rel.replace(/, (?:\d[\d,]*|born .*)$/, '');
/** The tie between the player and a rival, or null when the tree knows none. */
function rivalKin(x, r) {
    const p = rivalPerson(x, r);
    return p && p.rel !== 'a relative' ? rivalTie(p) : null;
}
/** The rival in your own family tree, or null. */
function rivalPerson(x, r) {
    return (familyOn() && r.name && familyOf(x).people.find(q => !q.you && !q.pet && q.src && rivalFold(x).id(q.name) === r.key)) || null;
}

// ── for the model ──

const rivalJson = (u) => `"rivals": [{"who": "name", "scheme": "what they work at, one line", "step": "what they did for it out of sight, or null", "stage": "plan|prepare|strike|worked|stopped|dropped", "due": "or null", "clue": "what of it ${u} noticed in this reply, or null", "end": "peace|beaten|gone, or null"}]`;
const rivalRule = (u) => `"rivals": people who work against ${u} on their own time; the notes after the chat name them. An entry only for a rival whose scheme begins, moves or ends in this reply; most replies have none. Each has one scheme at a time, out of their own aim, means and character entry. They are clever, not all-knowing: a scheme rests only on what really reached them, takes the time and the travel that the HUD clock allows, costs them something, and leaves a trace ${u} could find. What ${u} does well stops it, and what was stopped stays stopped; the pushback comes from people in the story, never from the narrator. "clue": only what ${u} could see, hear or be told in the scene. Apart from that, no word of a scheme in the prose, the HUD or any other key of this block. How far a rival goes stands beside their name: "contest", fair means only; "opponent", also tricks, rumours, bribes and pressure, but no lasting harm; "enemy", whatever their entry and the world allow. Romance is never a means toward family or anyone under 18. If the bot's own rules already run this person's plans, those come first.`;
const rivalChoose = (u) => `This reply, choose a rival for ${u}: someone the story or a lorebook entry in this prompt already has, with a reason of their own, not ${u}'s party. Name them in "rivals" and give no sign of it anywhere else.`;

/** Who stands in the scene, by the family's ids: Minds' answer, else the characters the last reply named. */
function rivalPresent(x, F) {
    const f = x.fold, last = x.rep.live[x.rep.live.length - 1];
    const names = f ? [...f.present].map(k => f.minds.get(k)?.name || f.keyOf.known.get(k) || k) : ((last && last.d.characters) || []).map(c => c && c.name);
    return new Set(names.filter(Boolean).map(F.id));
}
/** Why somebody cannot act now ("tied up"), by the family's ids. */
function rivalHeld(x, F) {
    const out = new Map();
    if (npcStCfg().on) for (const p of npcStatusFold(x.chat, x.st, { excludeId: x.excludeId }).people.values()) {
        if (npcBlocks(p, 'move')) out.set(F.id(p.name), p.list.filter(s => NPC_ST[s.key] && NPC_ST[s.key].blocks.move).map(s => NPC_ST[s.key].label.toLowerCase()).join(', '));
    }
    return out;
}

/** The rival who has had time for a step: { r, span } or null; the one who has waited longest. */
function rivalDue(x, F) {
    if (immActive(x.st) || (x.st && x.st.encounter && x.st.encounter.active)) return null;
    const live = x.rep.live, clock = live.length ? live[live.length - 1].clock : null, pace = RIVAL_PACE[rivalCfg().pace] || RIVAL_PACE.normal;
    const here = rivalPresent(x, F), held = rivalHeld(x, F);
    let best = null;
    for (const r of F.list) {
        if (!r.key || here.has(r.key) || held.has(r.key) || (r.now.open && r.now.open.now)) continue;
        const last = r.now.last;
        const wait = live.length - (last ? last.n : r.since - 1);
        const span = last && last.clock !== null && clock !== null ? clock - last.clock : null;
        const due = last ? (wait >= pace && (span === null || span >= RIVAL_REST)) || (span !== null && span >= RIVAL_LONG) : wait >= RIVAL_FIRST;
        if (due && (!best || wait > best.wait)) best = { r, wait, span, first: !last };
    }
    return best;
}

/** One rival as the notes after the chat tell it. */
function rivalLine(x, F, r, u, here) {
    const said = (text, msgId) => (text && F.K.open(text, [r.name], msgId) ? text : null);
    const kin = rivalKin(x, r), s = r.now.open, bits = [];
    const head = `${r.name} (${[r.far, r.about && said(r.about) && `over ${r.about}`, kin && kin.replace(/^your /, `${u}'s `), !rivalKnown(r) && `${u} does not know that it is them`].filter(Boolean).join('; ')})`;
    if (s && said(s.what, s.msgId)) bits.push(`Scheme, hidden from ${u}: ${s.what} (${[s.stage, s.steps.length && `${s.steps.length} step${s.steps.length === 1 ? '' : 's'}`, s.due && `by ${s.due}`].filter(Boolean).join(', ')})`);
    if (x.fold && !here.has(r.key)) {
        const kn = [...x.fold.knows.values()].find(k => F.id(k.name) === r.key);
        const facts = kn ? simKnowsView(kn, x.fold).slice(0, 3).map(f => `${f.fact}${f.how ? ` (${f.how === 'told' && f.from ? `told by ${f.from}` : f.how})` : ''}`) : [];
        if (facts.length) bits.push(`Knows: ${facts.join('; ')}`);
    }
    const clues = r.clues.slice(-3).map(c => said(c.text, c.msgId)).filter(Boolean);
    if (clues.length) bits.push(`${u} has noticed: ${clues.join('; ')}`);
    const around = rivalAround(x, r.name).filter(p => !p.dead).slice(0, 3).map(p => `${p.name} (${p.word})`);
    if (around.length) bits.push(`Family: ${familyAnd(around)}`);
    if (r.lost && said(r.lost.what, r.lost.msgId)) bits.push(`Before the return${r.lost.hidden.length ? `, hidden from ${u}` : ''}: ${r.lost.what} (${r.lost.stage}), and the same causes lead there again`);
    return head + (bits.length ? ` — ${bits.join('. ')}` : '');
}

/** This reply's lines. `step`: the reply they stand beside writes the block, so it is told whose turn it is and asked to choose. */
function rivalLines(x, step) {
    const F = rivalFold(x), u = x.userName || 'the player', out = [];
    const list = F.list.filter(r => r.key);
    if (list.length) {
        const here = rivalPresent(x, F);
        out.push(`Working against ${u}: ${list.map(r => rivalLine(x, F, r, u, here)).join(' | ')}.`);
        const next = step ? rivalDue(x, F) : null;
        if (next) out.push(next.first ? `${next.r.name} has had time to begin a scheme.` : `${next.r.name} has had time for a step (${next.span !== null ? hmsSpan(next.span) : `${next.wait} replies`} since the last).`);
        const due = list.filter(r => r.now.open && r.now.open.now && F.K.open(r.now.open.what, [r.name], r.now.open.msgId));
        if (due.length) out.push(`Due now, let it happen in this reply or the next: ${due.map(r => `${r.name}, ${r.now.open.what}`).join(' · ')}.`);
    }
    if (step && F.list.some(r => !r.key)) out.push(rivalChoose(u));
    return out;
}

/** The rules, from the first rival on and then for good (Prompt 1, option C); the key only while there is one. A separate call gets this reply's lines with it. */
function rivalRequest(x) {
    const F = rivalFold(x), u = x.userName || 'the player';
    if (!F.all.length && !companionUsed(x.chat, x.excludeId).has('rivals')) return null;
    return { json: rivalJson(u), rules: rivalRule(u), ...(F.list.length ? null : { keys: [] }), lines: x.mode === 'separate' ? rivalLines(x, true) : [] };
}
/** The notes after the chat. Whose turn it is stands there only when that reply writes the block: in Separate its own call is told, with the block switched off nobody is. */
function rivalNote(x) {
    const lines = rivalLines(x, x.block);
    return lines.length ? { name: 'rivals', text: lines.join('\n') } : null;
}

// ── the offers ──

/**
 * One offer at a time: an heir for a rival who died or was beaten, else somebody who has turned against the player (a hostile feeling of 10
 * or more, or a bond that says rival or enemy; not on the story's first day). { id, kind: 'heir'|'turned', name, … }, or null.
 */
function rivalOffer(x, F, S) {
    if (F.list.length >= limitOf('hmsSystems.rivals.max')) return null;
    for (const r of [...F.over].reverse()) {
        const id = `heir:${r.id}`;
        if (!['dead', 'beaten'].includes(r.over.how) || !rivalKnown(r) || S.no.includes(id) || F.all.some(q => q.from === r.id)) continue;
        const heir = rivalAround(x, r.name).find(p => ['child', 'sibling', 'spouse'].includes(p.as) && !p.dead && !(p.age !== null ? p.age < RIVAL_CHILD : F.K.minor(p.name)) && rivalFree(x, F, p.key, p.name));
        if (heir) return { id, kind: 'heir', name: heir.name, word: heir.word, of: r.name, how: r.over.how, far: r.far, about: r.about, from: r.id };
    }
    const all = x.rep.all, first = all.find(e => e.clock !== null), last = x.rep.live[x.rep.live.length - 1];
    if (!last || (first && last.clock !== null ? Math.floor(last.clock / 1440) <= Math.floor(first.clock / 1440) : all.length < 10)) return null;
    const turned = new Map();
    if (x.fold && simCfg().on) for (const p of x.fold.pairs.values()) {
        if (p.to !== SIM_YOU) continue;
        const top = RIVAL_HOSTILE.map(a => [a, simAxisCell(p, a).v]).sort((a, b) => b[1] - a[1])[0];
        if (top[1] >= RIVAL_TURNED) turned.set(F.id(p.fromName), { name: x.fold.minds.get(p.from)?.name || p.fromName, why: SIM_AXIS[top[0]].label, v: top[1] });
    }
    if (relCfg().on) {
        const bonds = new Map();
        for (const e of x.rep.live) for (const r of Array.isArray(e.d.relations) ? e.d.relations : []) if (r && r.name && r.bond) bonds.set(F.id(r.name), { name: r.name, bond: r.bond });
        for (const [k, b] of bonds) if (RIVAL_BOND_RE.test(b.bond) && !turned.has(k)) turned.set(k, { name: b.name, why: null, v: 0 });
    }
    const hit = [...turned].filter(([k, t]) => !S.no.includes(`turned:${k}`) && rivalFree(x, F, k, t.name)).sort((a, b) => b[1].v - a[1].v)[0];
    return hit ? { id: `turned:${hit[0]}`, kind: 'turned', name: hit[1].name, why: hit[1].why } : null;
}

// ── the panel ──

/** Whom the player can name: the family, the People card and the lorebook cards, without the dead and those who are rivals. Somebody the story chose in secret stays in the list. */
function rivalNames(x, F) {
    return [...rivalPeople(x, F.id)].filter(([k]) => !F.dead.has(k) && !F.list.some(r => r.key === k && rivalKnown(r))).map(([, name]) => name).slice(0, 80);
}
/** Everybody the chat knows by name, without the player and the pets: Map(key -> name), the family's ids. */
function rivalPeople(x, id) {
    const out = new Map();
    const put = (name) => {
        const k = typeof name === 'string' && name.trim() ? id(name) : null;
        if (k && k !== FAM_YOU && !out.has(k)) out.set(k, name);
    };
    const met = new Map();
    for (const e of x.rep.all) for (const r of Array.isArray(e.d.relations) ? e.d.relations : []) if (r && r.name) met.set(r.key || r.name, r.name);
    for (const name of met.values()) put(name);
    if (familyOn()) for (const p of familyOf(x).people) if (!p.you && !p.pet) put(p.name);
    for (const c of charCards(x.chatId)) put(c.name);
    return out;
}

function rivalView(x, F, r, extra) {
    const known = rivalKnown(r), open = rivalPlanOpen(r), s = r.now.open;
    const said = (text, msgId) => (text && F.K.open(text, r.name ? [r.name] : [], msgId) ? text : null);
    const may = (text) => known || !rivalNamed(text, r.name);
    const heirOf = r.from ? F.all.find(q => q.id === r.from) : null;
    const tie = heirOf ? extra.around(r.name).find(p => p.key === heirOf.key) : null;
    return {
        id: r.id, name: known ? r.name : null, waiting: !r.key, far: r.far, about: said(r.about), pic: known ? extra.pic(r.name) : null, card: known && extra.met.has(r.key),
        kin: known ? rivalKin(x, r) : null, fam: known ? (rivalPerson(x, r) || {}).id || null : null, around: known ? extra.around(r.name).slice(0, 6).map(p => ({ name: p.name, word: p.word, you: p.you, dead: p.dead })) : [],
        from: known && heirOf ? { name: heirOf.name, word: tie ? tie.word : null } : null,
        here: known && extra.here.has(r.key), held: known ? extra.held.get(r.key) || null : null,
        up: s ? { steps: s.steps.length } : null,
        plan: s && open ? { what: said(s.what, s.msgId), stage: s.stage, due: s.due, steps: s.steps.map(q => ({ text: said(q.text, q.msgId), when: q.when || null })).filter(q => q.text) } : null,
        clues: r.clues.map(c => ({ text: said(c.text, c.msgId), when: c.when || null, undone: c.undone })).filter(c => c.text).reverse().slice(0, 12),
        past: r.now.past.map(p => ({ text: (p.found || p.end === 'worked' || rivalCfg().showPlans === true) && may(p.what) ? said(p.what, p.msgId) : null, end: p.end })).reverse().slice(0, 12),
        over: r.over ? { how: r.over.how, when: r.over.when } : null
    };
}

const rivalPanelMemo = new Map();          // chatId -> { sig, pool, panel }
const rivalPanel = (x) => livingKept(rivalPanelMemo, x, rivalBuild);
function rivalBuild(x) {
    const F = rivalFold(x), S = rivalState(x.st), max = limitOf('hmsSystems.rivals.max'), kin = new Map();
    const avatars = settings.enableAvatars && isPlainObject(settings.npcAvatars) ? settings.npcAvatars : {};
    const met = new Set();
    if (F.all.length) for (const e of x.rep.all) for (const r of Array.isArray(e.d.relations) ? e.d.relations : []) if (r && r.name) met.add(F.id(r.name));
    const extra = {
        here: F.all.length ? rivalPresent(x, F) : new Set(), held: F.all.length ? rivalHeld(x, F) : new Map(), met,
        pic: (name) => avatars[lockKey(name)]?.url || null,
        around: (name) => { if (!kin.has(name)) kin.set(name, rivalAround(x, name)); return kin.get(name); }
    };
    const view = (r) => rivalView(x, F, r, extra);
    return { list: F.list.map(view), over: F.over.map(view).reverse(), offer: rivalOffer(x, F, S), who: rivalNames(x, F), max, full: F.list.length >= max };
}

// ── the player's hand ──

/** Writes an op at the end of the chat. Over the cap, the rivalries that ended first go, whole; not the one it is written for. */
function rivalPut(x, F, op) {
    const S = rivalState(x.st), end = x.rep.all.length - 1;
    let ops = [...S.ops, { ...op, after: end >= 0 ? x.rep.all[end].msg.id : null, i: end, at: Date.now() }];
    for (const r of F.over) { if (ops.length <= RIVAL_OPS_MAX) break; if (r.id !== op.id) ops = ops.filter(o => !r.ids.includes(o.id)); }
    x.st.rivals = { ops, no: S.no };
}
const rivalNextId = (S) => `r${Math.max(0, ...S.ops.map(o => Number(String(o.id).slice(1)) || 0)) + 1}`;

/** living_edit for the rivals: add, choose (the story does, in secret), take or no (an offer), change, end, again, cut, reveal. */
function rivalEdit(p, x) {
    const F = rivalFold(x), S = rivalState(x.st), max = limitOf('hmsSystems.rivals.max');
    const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
    const full = () => {
        if (F.list.length < max) return false;
        setStatus(x.chatId, 'warning', `You have ${max} rival${max === 1 ? '' : 's'} already. End one first, or raise the number in Settings, Limits.`);
        pushState(x.chatId).catch(() => {});
        return true;
    };
    const name = (who, more) => {
        const key = F.id(who);
        if (!who || !key || key === FAM_YOU) return false;
        const had = F.all.find(r => r.key === key);
        if (had && !had.over) {
            if (rivalKnown(had)) { toast.info(`${had.name} is your rival already.`); return false; }
            rivalPut(x, F, { op: 'change', id: had.id, who: had.name, far: rivalFar(more.far), about: more.about || had.about || null });          // the one the story chose
            return true;
        }
        if (F.dead.has(key)) { toast.info(`${who} is dead.`); return false; }
        if (full()) return false;
        if (had) { rivalPut(x, F, { op: 'again', id: had.id, who: had.name }); rivalPut(x, F, { op: 'change', id: had.id, who: had.name, far: rivalFar(more.far), about: more.about || had.about || null }); return true; }
        rivalPut(x, F, { op: 'add', id: rivalNextId(S), who, far: rivalFar(more.far), about: more.about || null, ...(more.from ? { from: more.from } : {}) });
        return true;
    };
    if (p.op === 'add') return name(clip(p.who, 60), { far: p.far, about: clip(p.about, 80) });
    if (p.op === 'choose') {
        if (F.list.some(r => !r.key) || full()) return false;
        rivalPut(x, F, { op: 'add', id: rivalNextId(S), secret: true, far: rivalFar(p.far) });
        return true;
    }
    if (p.op === 'no') {
        const id = clip(p.offer, 140);
        if (!id || S.no.includes(id)) return false;
        x.st.rivals = { ops: S.ops, no: [...S.no, id].slice(-RIVAL_NO_MAX) };
        return true;
    }
    if (p.op === 'take') {
        const o = rivalOffer(x, F, S);
        if (!o || o.id !== p.offer) {
            setStatus(x.chatId, 'warning', 'That offer is gone: the story has changed.');
            pushState(x.chatId).catch(() => {});
            return false;
        }
        return name(o.name, { far: o.far, about: o.about, from: o.from });
    }
    const r = F.all.find(q => q.id === p.id);
    if (!r) return false;
    const who = rivalKnown(r) ? r.name : null;          // whom the player means; the one they do not know can only be taken out or taken up again
    if (p.op === 'change') { if (!who) return false; rivalPut(x, F, { op: 'change', id: r.id, who, far: rivalFar(p.far), about: clip(p.about, 80) || null }); return true; }
    if (p.op === 'end') { if (r.over || !who) return false; rivalPut(x, F, { op: 'end', id: r.id, who }); return true; }
    if (p.op === 'again') { if (!r.over || F.dead.has(r.key) || full()) return false; rivalPut(x, F, { op: 'again', id: r.id, ...(who ? { who } : {}) }); return true; }
    if (p.op === 'cut') { x.st.rivals = { ops: S.ops.filter(o => !r.ids.includes(o.id)), no: S.no }; return true; }
    if (p.op === 'reveal') {
        if (!r.now.open) { setStatus(x.chatId, 'warning', 'That one is gone: the reply it came from has changed.'); pushState(x.chatId).catch(() => {}); return false; }
        rivalPut(x, F, { op: 'reveal', id: r.id, who: r.name, what: r.now.open.what });
        return true;
    }
    return false;
}

/** The line of a forged card's settled facts: a rivalry the player knows of, never a scheme. */
function rivalFact(x, name, u) {
    if (!rivalOn()) return null;
    const F = rivalFold(x), key = F.id(name), r = F.list.find(q => q.key === key && rivalKnown(q));
    return r ? `works against ${u}${r.about ? ` over ${r.about}` : ''}; goes as far as ${RIVAL_FAR[r.far]}` : null;
}

// ── the part ──

// The test zone: one rival a world, named before the first scripted turn, with a scheme and then a clue.
const rivalDemo = (who, far, about, [scheme, step, due], [next, clue]) => ({ who, far, about,
    turns: { 0: { rivals: [{ who, scheme, step, stage: 'plan', due: due || null, clue: null, end: null }] }, 1: { rivals: [{ who, scheme: null, step: next, stage: 'prepare', due: null, clue, end: null }] } } });
const RIVAL_DEMO = {
    rezero: rivalDemo('Russel Fellow', 'opponent', 'the metia you would not sell him', ['wants to learn where the metia is kept, and buy it from whoever can reach it', 'sent a letter to one of the servants', 'Day 6, 12:00'], ['promised a month’s wages for an answer', 'Ram asks why a merchant wants to know what you keep in your pocket']),
    overlord: rivalDemo('Nigun Grid Luin', 'enemy', 'the village of Carne', ['asks for more than one scripture to deal with the mage of Carne', 'wrote a report that leaves out his own losses'], ['has the road to E-Rantel watched', 'A pedlar on the Carne road counts heads and sells nothing']),
    cote: rivalDemo('Ryūen Kakeru', 'opponent', 'the class points', ['gets somebody of Class D into debt, to have an ear in the class', 'set up a card game after lessons'], ['let him win twice first', 'Ike owes somebody in Class C money and will not say whom']),
    mushoku: rivalDemo('Somar', 'contest', 'who the village children follow', ['gathers the older boys to win the hill back', 'promised each of them a wooden sword'], ['chose the day your father is away', 'Two boys on the hill go quiet when you come up']),
    undertale: rivalDemo('Undyne', 'enemy', 'your SOUL', ['has the way back cut off before anyone reaches the bridge', 'moved two guards to the marsh'], ['told the ferryman to stay on the far bank', 'Two guards stand where nobody stood before']),
    darksouls: rivalDemo('Lautrec of Carim', 'enemy', 'the fire keeper', ['wants to know when the bonfire is left alone', 'began to talk with the crestfallen warrior'], ['learned which bell you go to next', 'The crestfallen warrior asks how long you mean to be away']),
    skyrim: rivalDemo('Ondolemar', 'opponent', 'an amulet of Talos', ['collects proof that the Dragonborn prays to Talos', 'asked for the guest lists of three inns'], ['paid a clerk of the Jarl', 'A clerk copies out your name twice, and hides one of the sheets']),
    potter: rivalDemo('Draco Malfoy', 'opponent', 'the place on the team', ['collects proof that you fly without leave', 'had Goyle keep a list'], ['asked a prefect which rule it breaks', 'Goyle writes something down when you leave the pitch']),
    tensura: rivalDemo('Gelmud', 'enemy', 'who rules the forest', ['hands out names to raise a lord of his own', 'named somebody among the lizardmen'], ['promised the same thing to two tribes', 'A lizardman boasts that a great man gave him his name']),
    scp: rivalDemo('Aksel Moen', 'opponent', 'the coin', ['wants the coin off the farm before you know what it is worth', 'telephoned from the next farm'], ['set out on foot before light', 'The line was in use when nobody in the house was calling'])
};

livingPart({
    id: 'rivals',
    on: rivalOn,
    keys: ['rivals'],
    order: 10.7,
    asks: rivalAsks,
    request: rivalRequest,
    scrub: rivalScrub,
    read: { rivals: rivalRead },
    after: rivalAfter,
    note: rivalNote,
    panel: (x) => ({ rivals: rivalPanel(x) }),
    edit: rivalEdit,
    diag: (x) => {
        const F = rivalFold(x);
        return F.all.length ? { active: F.list.length, over: F.over.length, inSecret: F.all.filter(r => r.secret).length, schemes: F.all.reduce((n, r) => n + r.now.past.length + (r.now.open ? 1 : 0), 0), ops: rivalState(x.st).ops.length } : null;
    },
    demo: Object.fromEntries(Object.entries(RIVAL_DEMO).map(([world, d]) => [world, d.turns])),
    begin: (world, st) => { const d = RIVAL_DEMO[world]; if (d) st.rivals = { ops: [{ op: 'add', id: 'r1', who: d.who, far: d.far, about: d.about, after: null, i: -1, at: 0 }], no: [] }; }
});
