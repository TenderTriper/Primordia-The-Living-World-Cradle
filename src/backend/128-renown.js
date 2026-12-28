// ───────────────────────────── The living world: reputation and money by hand (Wave 4D, task 96) ─────────────────────────────
// Reputation: the block key `renown` (deeds somebody saw, rumours), kept in the swipe record of the reply that reported it and folded over the
// line the world remembers. Only what the player took out is stored in the chat state (st.renown.ops). Bounties are the HUD's own line.
// Money by hand: where the HUD has no money line, the amount the player sets (st.purse.ops, each on the reply it was set on).

const RENOWN_JSON = '"renown": {"deeds": [{"what": "a few words", "seen": ["who saw it"], "where": "place", "fame": 1, "tone": "good|bad|mixed"}], "rumours": [{"about": "you|a name|work", "text": "one line", "where": "place"}]}';
const renownRule = (u) => `"renown": what the world gets to know of ${u}. "deeds": something ${u} did in this reply that people will talk about. "seen" names at least one witness: someone outside the party who was there, saw or heard it, and is free to tell. No witness, no deed; one that is told later counts in the reply where it is told. "fame": 1 a few people, 2 the whole town, 3 the whole land. "rumours": what people have newly started to say about ${u}, the people close to ${u} or ${u}'s work, true or not. A bounty belongs on the HUD, not here. Most replies have neither: [].`;

const RENOWN_POINTS = { 1: 1, 2: 3, 3: 6 };           // by fame, at the place of the deed
const RENOWN_SPREAD = 3;                              // what a fame 3 deed gives every other known place
const RENOWN_FEATS = 3, RENOWN_RUMOURS = 8, RENOWN_OPS = 120;
const RENOWN_LEVELS = ['unknown', 'known to a few', 'known', 'well known', 'famous'];
const RENOWN_NOBODY = new Set(['nobody', 'no one', 'no-one', 'noone', 'none', 'unknown', 'no witness', 'no witnesses', 'null', 'n/a']);
// words that make a longer name somebody else than the person it names: "a friend of Emilia", "Emilia's maid", "Emilia and the guards"
const RENOWN_MENTION = /^\s*(?:some|another|one|two|three|four|five|several|many)\s|[&,+]|(?<!\p{L})(?:of|and|with|from|by|for|who|near)(?!\p{L})|['’]s?(?!\p{L})/iu;
// an entry that starts with one names a kind of person ("the guard"), not a person
const RENOWN_ARTICLE = /^\s*(?:the|a|an)\s+/i;
// what sets two apart in one entry of "seen": "you and Emilia"
const RENOWN_JOIN = /\s*(?:[&,+]|(?<!\p{L})and(?!\p{L}))\s*/iu;
// words that name no place of their own, every town has a square and a hall: the atlas's (080) and what else the HUDs print of rooms
const RENOWN_COMMON = new Set([...ATLAS_COMMON, 'corridor', 'corridors', 'courtyard', 'tavern', 'manor', 'hallway', 'yard', 'rooftop', 'classroom', 'lobby', 'infirmary',
    'stairwell', 'stairwells', 'school', 'guest', 'throne', 'north', 'south', 'east', 'west', 'ground', 'first', 'second', 'third']);

/** A value of the block as one line of at most `max` characters; '' when it is no text. */
const renownText = (v, max) => (typeof v === 'string' && immText(v.replace(/\s+/g, ' '), max)) || '';
/** A name or a place that names nobody and nowhere. */
const renownNameless = (v) => { const t = String(v || '').trim().toLowerCase().replace(/[.!?]+$/, ''); return !/[\p{L}\p{N}]/u.test(t) || RENOWN_NOBODY.has(t); };
/** A name as words, without a leading "the". */
function renownWords(v) {
    const w = String(v ?? '').normalize('NFKC').toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
    return w[0] === 'the' ? w.slice(1) : w;
}
/** A place named by such words alone ("The Square"). */
const renownBare = (words) => words.every(w => RENOWN_COMMON.has(w) || ATLAS_STOP.has(w));
/** Two names are one place when one has all the words of the other; a name of common words only is one with its equal alone. */
const renownSamePlace = (a, b) => !!(a.length && b.length) && (renownBare(a) || renownBare(b) ? a.join(' ') === b.join(' ')
    : a.every(w => b.includes(w)) || b.every(w => a.includes(w)));
/** The place of `list` that these words name: the same name first, else one that holds them or is held by them. */
function renownSpot(list, words) {
    const key = words.join(' ');
    return list.find(p => p.words.join(' ') === key) || list.find(p => renownSamePlace(p.words, words)) || null;
}
/**
 * Whether a witness's name means this person. After an article only the whole name does ("the Sword Saint"); without one also a part of the
 * name ("Subaru") or the name with a title ("Old Rom").
 */
function renownIsPerson(seen, name) {
    const a = renownWords(String(seen).replace(RENOWN_ARTICLE, '')), b = renownWords(name);
    if (!a.length || !b.length) return false;
    if (RENOWN_ARTICLE.test(seen)) return a.join(' ') === b.join(' ');
    if (a.every(w => b.includes(w))) return true;
    return b.every(w => a.includes(w)) && !RENOWN_MENTION.test(seen);
}

function renownRead(v) {
    if (!isPlainObject(v)) return null;
    const list = (a) => (Array.isArray(a) ? a.filter(isPlainObject) : []);
    const deeds = list(v.deeds).map(d => {
        const what = renownText(d.what, 120);
        if (!what) return null;
        // every name is kept here; the witness rule (after) takes some out before the four are counted
        const seen = (Array.isArray(d.seen) ? d.seen : [d.seen]).map(n => renownText(n, 40)).filter(Boolean).slice(0, 12);
        const fame = RENOWN_POINTS[Number(d.fame)] ? Number(d.fame) : 1;
        const tone = String(d.tone || '').trim().toLowerCase();
        return { what, seen, where: renownText(d.where, 80), fame, tone: ['good', 'bad', 'mixed'].includes(tone) ? tone : 'mixed' };
    }).filter(Boolean).slice(0, 4);
    const rumours = list(v.rumours).map(r => {
        const text = renownText(r.text, 160), where = renownText(r.where, 80);
        return text ? { about: renownText(r.about, 40) || 'you', text, where: renownNameless(where) ? '' : where } : null;
    }).filter(Boolean).slice(0, 3);
    return { deeds, rumours };
}

/** The people who are dead at the end of this reply: the statuses before it, then this block's and a hand change made on it. */
function renownDead(comp, x) {
    if (!npcStCfg().on) return [];
    const at = x.chat.findIndex(m => m.id === x.excludeId);
    const msg = at >= 0 ? x.chat[at] : null;
    const dead = new Map();
    for (const [k, p] of npcStatusFold(msg ? x.chat.slice(0, at) : x.chat, x.st).people) if (p.list.some(q => q.key === 'dead')) dead.set(k, p.name);
    const put = (r) => { if (Array.isArray(r.now) && r.now.includes('dead')) dead.set(lockKey(r.name), r.name); else dead.delete(lockKey(r.name)); };
    for (const r of comp.statuses || []) put(r);
    for (const op of x.st?.npcStatus?.ops || []) if (op && op.name && opOnReply(op, msg)) put(op);
    return [...dead.values()];
}

/**
 * The witness rule, on the whole block: the player, party members, the dead and words that name nobody are no witnesses (nor is an entry that
 * joins only such), and a deed with none left is not kept. A deed with no place, or one of common words only, happened at the innermost
 * place on the reply's HUD that has a name of its own, else at the innermost one. A rumour's common place is given that name too.
 */
function renownAfter(comp, x) {
    const r = comp.renown;
    if (!r) return;
    const you = simYouKeys(x.userName);
    const isPlayer = (n) => you.has(lockKey(n).replace(/^the\s+/, '')) || (!!x.userName && renownIsPerson(n, x.userName));
    const others = [...partyRoster(x.st).flatMap(m => [m.name, ...(m.aliases || [])]), ...renownDead(comp, x)];
    const nobody = (n) => renownNameless(n) || isPlayer(n) || others.some(p => renownIsPerson(n, p));
    const noWitness = (n) => { const parts = n.split(RENOWN_JOIN).filter(p => p.trim()); return nobody(n) || (parts.length > 1 && parts.every(nobody)); };
    const named = (w) => !renownNameless(w) && renownWords(w).length > 0;
    const loc = (x.hud?.location || []).map(w => renownText(w, 80)).filter(named);
    const own = [...loc].reverse().find(w => !renownBare(renownWords(w)));
    const deeds = [];
    for (const d of r.deeds || []) {
        const names = new Map();
        for (const n of d.seen || []) if (!noWitness(n)) names.set(lockKey(n), n);
        const said = named(d.where) ? d.where : '';
        const where = said && !renownBare(renownWords(said)) ? said : own || loc[loc.length - 1] || said;
        if (names.size && where) deeds.push({ ...d, seen: [...names.values()].slice(0, 4), where });
    }
    const rumours = (r.rumours || []).map(m => ({ ...m, about: isPlayer(m.about) ? 'you' : m.about, where: own && m.where && renownBare(renownWords(m.where)) ? own : m.where }));
    comp.renown = { deeds, rumours };
}

/** The name of a deed or a rumour in the panel's state: the telling it is shown by. */
const renownRef = (o) => `${o.msgId}:${o.swipeId}:${o.kind}:${o.n}`;
const renownOps = (st) => (Array.isArray(st?.renown?.ops) ? st.renown.ops.filter(isPlainObject) : []);

/**
 * The telling each mark of st.renown.ops is on: one of its own reply's, with its text and place, else with its text, else of the same fact.
 * A mark names what was taken out (a rumour also by who it is about), so a reply read again keeps it on the same one in any order.
 */
function renownMarked(tellings, ops) {
    const near = [(t, o) => t.text === o.text && t.where === o.where, (t, o) => t.text === o.text, (t, o) => simSameFact(t.text, o.text)];
    return new Map(ops.map(o => {
        const own = tellings.filter(t => t.msgId === o.msgId && t.swipeId === o.swipeId && t.kind === o.kind && lockKey(t.about || '') === lockKey(o.about || ''));
        for (const same of near) { const hit = own.find(t => same(t, o)); if (hit) return [o, hit]; }
        return [o, null];
    }));
}

/**
 * Reputation over the line the world remembers: { places: [{ key, name, words, level, tone, deeds, feats }], rumours, taken }. A deed told
 * again at the same place adds its witnesses to the first telling; with a mark on any telling of it, it is in `taken` alone, with its marks.
 * `open`: which of them may be shown or told (renownOpen); a deed that may not still counts for the level.
 */
function renownFold(rep, st, open = () => true) {
    const spots = [], deeds = [], rumours = [], tellings = [];
    let order = 0;
    rep.live.forEach((e, at) => {
        const r = e.d.renown;
        if (!isPlainObject(r)) return;
        const tell = (kind, n, text, where, about) => {
            const t = { msgId: e.msg.id, swipeId: e.msg.swipe_id ?? 0, kind, text, where, ...(about ? { about } : null) };
            tellings.push(t);
            return { ref: renownRef({ ...t, n }), tellings: [t] };
        };
        (Array.isArray(r.deeds) ? r.deeds : []).forEach((d, n) => {
            const words = renownWords(d.where);
            if (!words.length) return;
            let spot = renownSpot(spots, words);
            if (!spot) { spot = { words }; spots.push(spot); }
            else if (words.length > spot.words.length) spot.words = words;          // the fuller name is the place's name
            const t = tell('deed', n, d.what, d.where);
            const same = deeds.find(o => o.spot === spot && simSameFact(o.what, d.what));
            if (!same) { deeds.push({ ...t, spot, what: d.what, seen: [...d.seen], where: d.where, fame: d.fame, tone: d.tone, at, order: order++ }); return; }
            same.tellings.push(...t.tellings);
            for (const name of d.seen) if (!same.seen.some(s => lockKey(s) === lockKey(name))) same.seen.push(name);
        });
        (Array.isArray(r.rumours) ? r.rumours : []).forEach((m, n) => {
            const t = tell('rumour', n, m.text, m.where, m.about);
            const same = rumours.find(o => lockKey(o.about) === lockKey(m.about) && simSameFact(o.text, m.text));
            if (same) { same.tellings.push(...t.tellings); same.at = at; return; }               // still being said: as new as this telling
            rumours.push({ ...t, about: m.about, text: m.text, where: m.where, at, order: order++ });
        });
    });
    const marked = renownMarked(tellings, renownOps(st));
    for (const o of [...deeds, ...rumours]) o.marks = [...marked].filter(([, t]) => o.tellings.includes(t)).map(([op]) => op);
    const kept = deeds.filter(d => !d.marks.length);
    const places = [];
    for (const spot of spots) {
        const own = kept.filter(d => d.spot === spot);
        if (!own.length) continue;
        const name = own.reduce((best, d) => (renownWords(d.where).length > renownWords(best).length ? d.where : best), own[0].where);
        places.push({ spot, key: renownWords(name).join(' '), name, words: spot.words, deeds: own });
    }
    for (const p of places) {
        let points = 0, good = 0, bad = 0;
        const count = (d, n) => { points += n; if (d.tone === 'good') good += n; else if (d.tone === 'bad') bad += n; };
        for (const d of kept) {
            if (d.spot === p.spot) count(d, RENOWN_POINTS[d.fame]);
            else if (d.fame === 3) count(d, RENOWN_SPREAD);                          // the whole land has heard it
        }
        p.level = points >= 10 ? 4 : points >= 6 ? 3 : points >= 3 ? 2 : 1;
        p.tone = good > 0 && good >= 2 * bad ? 'liked' : bad > 0 && bad >= 2 * good ? 'disliked' : 'mixed';
        p.feats = p.deeds.filter(open).sort((a, b) => (b.fame - a.fame) || (b.at - a.at) || (a.order - b.order)).slice(0, RENOWN_FEATS);
    }
    return {
        places,
        rumours: rumours.filter(m => !m.marks.length && open(m)).sort((a, b) => (b.at - a.at) || (a.order - b.order)).slice(0, RENOWN_RUMOURS),
        taken: [...deeds, ...rumours].filter(o => o.marks.length && open(o))
    };
}

/** Whether a deed or a rumour may be shown or told: the guard's question, about the one it is about and those it names. */
function renownOpen(x) {
    let K = null;
    return (o) => { const text = o.what || o.text; return !relHotText(text) || (K = K || relKnow(x.chat, x.st, x.excludeId, null, x.rep)).open(text, [o.about || 'you'], o.tellings[0].msgId); };
}
const renownShown = (x) => renownFold(x.rep, x.st, renownOpen(x));

/** One press of ✕: a mark on every telling there is of it, all with the press's own `at`. The cap counts presses; over it the oldest go. */
function renownMark(st, tellings) {
    const old = renownOps(st);
    const at = Math.max(Date.now(), ...old.map(o => (o.at || 0) + 1));
    const ops = [...old, ...tellings.map(t => ({ ...t, at }))], keep = new Set([...new Set(ops.map(o => o.at))].slice(-RENOWN_OPS));
    st.renown = { ...(isPlainObject(st.renown) ? st.renown : {}), ops: ops.filter(o => keep.has(o.at)) };
}

/** The place you are in: the innermost part of the HUD's place line that is a known place. One of common words only counts only on a line with no other. */
function renownHere(places, hud) {
    const loc = (hud?.location || []).map(renownWords).filter(w => w.length);
    const own = loc.filter(w => !renownBare(w));
    const from = own.length ? own : loc;
    for (let i = from.length - 1; i >= 0; i--) {
        const p = renownSpot(places, from[i]);
        if (p) return p;
    }
    return null;
}

/** The HUD's Bounty line, in any world: [{ place, amount }]; a bounty of nothing is none. */
function renownBounties(hud) {
    const line = worldFind(worldLines(hud), /(?:^|\|\s*)Bount(?:y|ies):\s*([^|]+)/i);
    if (!line) return [];
    // parts are set apart by "·", ";" or a comma that is not inside a number ("Whiterun 1,200")
    return line[1].split(/\s*(?:[·;]|,(?!\d{3}(?!\d)))\s*/).map(part => {
        const t = part.trim();
        if (!t || /^(?:[-—–]+$|(?:none|nothing|no bounty|n\/a)(?!\p{L}))|[:=]\s*(?:none|nothing|[-—–])$/iu.test(t)) return null;
        const m = t.match(/^(.*?\D)(?:\s*[:=—–]\s*|\s+)(\d[\d.,]*(?:\s.*)?)$/);
        const place = m ? m[1].trim() : '', amount = m ? m[2].trim() : t;
        return /^0+(?![\d.,])/.test(amount) ? null : { place, amount };
    }).filter(Boolean);
}

livingPart({
    id: 'renown',
    on: () => !!hmsCfg().renown?.enabled,
    keys: ['renown'],
    order: 10.5,
    request: (x) => ({ json: RENOWN_JSON, rules: renownRule(x.userName || '{{user}}') }),
    read: { renown: renownRead },
    after: renownAfter,
    note(x) {
        const F = renownShown(x), here = renownHere(F.places, x.hud);
        if (!here) return null;
        const bare = (s) => String(s || '').replace(/[.!?\s]+$/, '');
        const rumour = F.rumours.find(m => renownSamePlace(renownWords(m.where), here.words));
        const feat = bare(here.feats[0]?.what), said = bare(rumour?.text);
        return { name: 'reputation', text: `What people here know of ${x.userName || '{{user}}'} (${here.name}): ${RENOWN_LEVELS[here.level]}, ${here.tone}${feat ? `, for this: ${feat}` : ''}.${said ? ` They say: ${said}.` : ''}` };
    },
    panel(x) {
        const F = renownShown(x), here = renownHere(F.places, x.hud);
        return { renown: {
            bounties: renownBounties(x.hud).map(b => ({ text: b.place ? `${b.place}: ${b.amount}` : b.amount })),
            places: [...F.places].sort((a, b) => (b === here) - (a === here)).map(p => ({ key: p.key, name: p.name, here: p === here, level: p.level, tone: p.tone, feats: p.feats.map(d => ({ what: d.what, seen: d.seen, ref: d.ref })) })),
            rumours: F.rumours.map(m => ({ about: m.about, text: m.text, where: m.where, ref: m.ref })),
            mine: F.taken.map(o => ({ text: o.what || o.text, ref: o.ref }))
        } };
    },
    edit(p, x) {
        const F = renownFold(x.rep, x.st);
        if (p.op === 'drop') {
            const item = [...F.places.flatMap(q => q.deeds), ...F.rumours].find(o => o.ref === p.ref);
            if (!item) return false;
            renownMark(x.st, item.tellings);
            return true;
        }
        if (p.op === 'restore') {
            const item = F.taken.find(o => o.ref === p.ref);
            if (!item) return false;
            // the whole press, also its marks on replies that do not count now (another swipe, an undone reply)
            const presses = new Set(item.marks.map(o => o.at));
            x.st.renown.ops = renownOps(x.st).filter(o => !presses.has(o.at));
            return true;
        }
        return false;
    },
    diag(x) {
        const F = renownFold(x.rep, x.st);
        return { places: F.places.length, deeds: F.places.reduce((n, p) => n + p.deeds.length, 0), rumours: F.rumours.length, takenOut: F.taken.length, bounties: renownBounties(x.hud).length };
    },
    // the test zone's sample (tasks/design/living/parts.mjs SAMPLE): what people know and say in each demo world
    demo: (() => {
        const deed = (what, seen, where, fame, tone = 'good') => ({ what, seen: [seen], where, fame, tone });
        const say = (text, where, about = 'you') => ({ about, text, where });
        const turn = (deeds, rumours = []) => ({ renown: { deeds, rumours } });
        const snowdin = turn([deed('spared Papyrus and went on a date with him', 'the shopkeeper', 'Snowdin', 2)], [say('a human is walking around in striped clothes', 'Snowdin')]);
        return {
            rezero: {
                0: turn([deed('brought the children back from the mabeast wood', 'the village youth guard', 'Arlam Village', 2), deed('paid for a broken cart without being asked', 'the baker', 'Arlam Village', 2),
                    deed('broke the vase in the east corridor', 'Ram', 'Roswaal Manor', 1, 'mixed')],
                    [say('the new butler talks to spirits', 'Arlam Village'), say('the blue-haired maid smiles at the new butler and at nobody else', 'Arlam Village', 'Rem')]),
                1: turn([deed('spoke out of turn in front of the knights', 'the royal guard', 'The capital', 2, 'bad')])
            },
            overlord: { 0: turn([deed('a stranger in a mask turned back the knights', 'the village headman', 'Carne Village', 2)], [say('the masked mage is a god', 'Carne Village')]) },
            cote: { 0: turn([deed('bought a test score with points', 'a student from Class C', 'the ANHS campus', 1, 'mixed')], [say('someone in Class D is holding back', 'the ANHS campus')]) },
            mushoku: { 0: turn([deed('cast saint-rank water magic at seven', 'the neighbours', 'Buena Village', 3)], [say('the Greyrat boy never says a chant', 'Buena Village')]) },
            undertale: { 0: snowdin, 2: snowdin },          // the third turn is a RESET: what the first two saw is forgotten
            darksouls: { 0: turn([deed('rang the first bell', 'the crestfallen warrior', 'Firelink Shrine', 1, 'mixed')]) },
            skyrim: {
                0: turn([deed('killed the dragon at the western watchtower', 'the Whiterun guards', 'Whiterun', 3)], [say('the Greybeards called for the new Thane', 'Whiterun')]),
                1: turn([deed('was named Thane in front of the whole court', 'the court of Dragonsreach', 'Whiterun', 3)])
            },
            tensura: { 0: turn([deed('drew the whole forest on one sheet', 'the goblin elders', 'The Goblin Village', 2)], [say('the one the slime named never gets lost', 'The Goblin Village')]) },
            potter: { 0: turn([deed('lost forty points in one night', 'Professor McGonagall', 'Hogwarts', 2, 'mixed')], [say('the Muggle-born in Gryffindor has the wrong wand', 'Hogwarts')]) }
        };
    })()
});

// ── money by hand ──

const PURSE_OPS = 60;
/** Whether this HUD prints money itself: the On you card's money lines (160) or the balance line (220). Then the hand amount is not used. */
function purseHudHasLine(hud) {
    const money = [];
    invHudItems(hud, (m) => money.push(m));
    return !!(money.length || commsBalance(hud, commsCfg()));
}
/** The money set by hand as it stands: the last op on a reply the world remembers. null when there is none, or it was taken away. */
function purseNow(rep, st) {
    const at = new Map(rep.live.map((e, i) => [`${e.msg.id}:${e.msg.swipe_id ?? 0}`, i]));
    let best = null, bestAt = -1;
    for (const o of Array.isArray(st?.purse?.ops) ? st.purse.ops : []) {
        const i = at.get(`${o.msgId}:${o.swipeId}`);
        if (i !== undefined && i >= bestAt) { best = o; bestAt = i; }
    }
    return best && typeof best.amount === 'number' ? { amount: best.amount, unit: best.unit || '' } : null;
}
const purseWords = (m) => `${m.amount}${m.unit ? ` ${m.unit}` : ''}`;

livingPart({
    id: 'purse',
    on: () => settings.showOnYou !== false,
    note(x) {
        const m = x.hud && !purseHudHasLine(x.hud) ? purseNow(x.rep, x.st) : null;
        return m ? { name: 'money', text: `${x.userName || '{{user}}'} has ${purseWords(m)}.` } : null;
    },
    panel(x) {
        // null: the HUD prints money, or there is no reply yet to set an amount on
        if (!x.hud || purseHudHasLine(x.hud) || !x.rep.live.length) return { purse: null };
        const m = purseNow(x.rep, x.st);
        return { purse: m ? { amount: m.amount, unit: m.unit, text: { label: 'Money', value: purseWords(m) } } : { amount: null } };
    },
    edit(p, x) {
        const last = x.rep.live[x.rep.live.length - 1];
        if (p.op !== 'set' || !last) return false;
        let amount = null;                                                          // an empty amount takes it away
        if (p.amount !== null && p.amount !== undefined && p.amount !== '') {
            amount = ['number', 'string'].includes(typeof p.amount) ? Number(p.amount) : NaN;
            if (!(amount >= 0 && amount <= Number.MAX_SAFE_INTEGER)) return false;
        }
        livingOp(x.st, 'purse', { msgId: last.msg.id, swipeId: last.msg.swipe_id ?? 0, amount, unit: amount === null ? '' : renownText(p.unit, 16) }, PURSE_OPS);
        return true;
    },
    diag(x) {
        const n = Array.isArray(x.st?.purse?.ops) ? x.st.purse.ops.length : 0;
        return n ? { ops: n } : null;
    }
});
