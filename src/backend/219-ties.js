// ───────────────────────────── The living world: relationships (Wave 4H, task 114) ─────────────────────────────
// How the others stand with each other (tasks/design/4h/contract.md). Nothing is asked for it: the ties are the two sides of Minds' pairs
// (170), the marriages of the family links (129) and, for two people the story has not read together, what a card in the lorebooks says of
// them. What the player set by hand is in st.ties.ops and counts from the reply it was made after. With "What your character knows" on, the
// block key `ties` holds what the player's character came to know or believe; that view is made of those entries alone.

const TIE_LOVE = { 'slow-burn': 'Growing close', physical: 'More than friends', lovers: 'Lovers', committed: 'A couple', affair: 'Secret affair', poly: 'Love with others', unrequited: 'One-sided love' };
const TIE_TROUBLE = { severed: 'No longer speak', hostile: 'Enemies', strained: 'Strained' };          // the worst first
const TIE_CLASH = ['misos', 'eris', 'echthros'];              // Hate, Strife, Enmity: from RIVAL_TURNED on, two people are in conflict whatever the word
const TIE_OPS_MAX = 80, TIE_MAX = 60, TIE_READ = 4;

const tieCfg = () => hmsCfg().ties || {};
const tieOn = () => { const c = simCfg(); return tieCfg().enabled !== false && c.on && c.pairs === 'all'; };
const tieKnown = () => tieOn() && tieCfg().known === true;
const tieOps = (st, op) => (isPlainObject(st && st.ties) && Array.isArray(st.ties.ops) ? st.ties.ops.filter(o => isPlainObject(o) && o.op === op && o.a && o.b) : []);
/** The two names of an op in one order: the changes of one pair keep theirs. */
const tieNames = (o) => [lockKey(o.a), lockKey(o.b)].sort().join('|');

/** For the fold of the minds: Map(the remembered reply it counts after, -1 before the first -> the player's words for two others). */
function tieHand(st, rep) {
    const out = new Map(), ops = tieOn() ? tieOps(st, 'set') : [];
    if (!ops.length) return out;
    const places = livingPlaces(ops, rep.all, tieNames);
    let n = -1;
    for (let p = -1; p < rep.all.length; p++) {
        if (p >= 0 && rep.keep.has(rep.all[p])) n++;
        if (places.has(p)) out.set(n, [...(out.get(n) || []), ...places.get(p)]);
    }
    return out;
}

// ── the block's key ──

/** `ties` of the block: [{ a, b, as, clue }]; `as` is a word of the minds, or "nothing". */
function tieRead(v) {
    if (!tieKnown()) return null;
    const out = [];
    for (const t of Array.isArray(v) ? v : isPlainObject(v) ? [v] : []) {
        if (!isPlainObject(t)) continue;
        const a = partyText(t.a, 60), b = partyText(t.b, 60), as = /^nothing\b/i.test(String(t.as ?? '').trim()) ? 'nothing' : simMode(t.as);
        if (a && b && as) out.push({ a, b, as, clue: partyText(t.clue, 140) });
    }
    return out.length ? out.slice(0, TIE_READ) : null;
}
/** Only what is said of two others is kept. */
function tieAfter(comp, x) {
    if (!Array.isArray(comp.ties)) return;
    const id = relKnow(x.chat, x.st, x.excludeId || null, null, x.rep).id;
    const kept = comp.ties.filter(t => { const a = id(t.a), b = id(t.b); return a && b && a !== b && a !== FAM_YOU && b !== FAM_YOU; });
    if (kept.length) comp.ties = kept; else delete comp.ties;
}

const TIE_JSON = (u) => `"ties": [{"a": "name", "b": "name", "as": "a \\"mode\\" word, or nothing", "clue": "how ${u} knows, one line"}]`;
const TIE_RULE = (u) => `"ties": what ${u} comes to know or believe in this reply about how two other people stand with each other: a couple seen together, a quarrel overheard, gossip. "as": the "mode" as ${u} would see it, right or wrong; "nothing" when ${u} learns there is nothing between them. Only what reached ${u}: a secret nobody gave away stays out. Most replies have none.`;

// ── what the cards say (contract, section 3; tasks/design/4h/card-ties.mjs has the examples) ──

const TIE_NAME = String.raw`(?:[\p{Lu}\p{Lo}][\p{L}\p{M}\p{N}'’.-]*)(?: (?:(?:of|the|de|du|la|le|van|von|no|al|el|bin|di|da) )?[\p{Lu}\p{Lo}][\p{L}\p{M}\p{N}'’.-]*){0,4}`;
const TIE_WHO = String.raw`(${TIE_NAME}|\{\{(?:char|user)\}\})`, TIE_ASIDE = String.raw`(?:\s*\(([^)]*)\))?`, TIE_SAYS = String.raw`\s*(?::|—|–)\s*(.*)`;
const TIE_SEES_RE = new RegExp(String.raw`^How ${TIE_WHO} (?:sees|views) ${TIE_WHO}\s*:\s*(.*)$`, 'u');
const TIE_PAIR_RE = new RegExp(String.raw`^${TIE_WHO} (?:&|↔|×|and) ${TIE_WHO}${TIE_ASIDE}(?:${TIE_SAYS})?$`, 'u');
const TIE_ONE_RE = new RegExp(String.raw`^${TIE_WHO}${TIE_ASIDE}${TIE_SAYS}$`, 'u');
const TIE_NOTE_RE = /^(?:Structural Note|Conditional Relationship Dynamics|Mutual Perception|Notes?|Day One[^:]*|Purpose|Example|Later, as the chat[^:]*|(?:If|When) \{\{user\}\}[^:]*)\s*:/i;
const TIE_PRACTICE_RE = /^In Practice\b[^:]*:/i, TIE_NOBODY_RE = /^(?:She|He|They|It|Both|Together|But|And|Then|Still|If|When|How)$/;
const TIE_OWN_RE = /^[ \t>*#-]*\[RELATIONSHIPS\]/i, TIE_KEY_RE = /^[ \t>*#-]*KEY PAIRINGS\b/i;
const TIE_STOP_RE = /^[ \t>*#-]*\[[A-Z][A-Z '&/—–-]{2,}|^[ \t]*[A-Z][A-Z ]{6,}:[ \t]*$/;

/** The lines under each heading `head`, up to the next heading of its rank or a section in brackets or capitals. */
function tieLines(text, head) {
    const lines = text.split('\n'), out = [];
    for (let i = 0; i < lines.length; i++) {
        if (!head.test(lines[i])) continue;
        const rank = (lines[i].match(/^\s*(#+)/) || ['', '######'])[1].length;
        for (i++; i < lines.length; i++) {
            const h = lines[i].match(/^\s*(#{1,6}) /);
            if ((h && h[1].length <= rank) || TIE_STOP_RE.test(lines[i])) break;
            if (!/^\s*-{3,}\s*$/.test(lines[i])) out.push(lines[i]);
        }
        i--;
        out.push('');
    }
    return out;
}

/** What one text says of two people: [{ a, b, text, both }], `a`'s side of it, or (`both`) of the two; `self` is the card's own person. No word is guessed from it. */
function tieCardRead(content, self) {
    const out = [];
    let cur = null;
    const open = (a, b, text, both = false) => { cur = TIE_NOBODY_RE.test(a) || TIE_NOBODY_RE.test(b) ? null : { a, b, text: text || '', both }; if (cur) out.push(cur); };
    const read = (lines, own) => {
        cur = null;
        for (const raw of lines) {
            const l = raw.replace(/^[ \t>#*•-]+/, '').replace(/[*_`]+/g, '').trim();
            if (!l) { if (own) cur = null; continue; }
            const sees = l.match(TIE_SEES_RE), two = sees || TIE_NOTE_RE.test(l) || TIE_PRACTICE_RE.test(l) ? null : l.match(TIE_PAIR_RE);
            if (sees) { open(sees[1], sees[2], sees[3]); continue; }
            if (TIE_PRACTICE_RE.test(l)) continue;
            if (TIE_NOTE_RE.test(l)) { cur = null; continue; }
            if (two && (two[4] !== undefined || !own)) { open(two[1], two[2], two[4], true); continue; }
            const one = own ? l.match(TIE_ONE_RE) : null;
            if (one && !TIE_NOBODY_RE.test(one[1])) { if (/\bif present\b/i.test(one[2] || '')) cur = null; else open(own, one[1], one[3]); continue; }
            // a new entry that is no name ("The voice in the pond: …") belongs to nobody
            if (cur && /[.!?"”]$/.test(cur.text) && /^\p{Lu}[^:.!?]{0,40}:\s/u.test(l)) { cur = null; continue; }
            if (cur) cur.text = `${cur.text} ${l}`;
        }
    };
    const text = String(content || '').replace(/\r\n?/g, '\n');
    if (self) read(tieLines(text, TIE_OWN_RE), self);
    read(tieLines(text, TIE_KEY_RE), null);
    const name = (n) => (/^\{\{char\}\}$/i.test(n) ? self : n), user = (n) => /^\{\{user\}\}$/i.test(n);
    return out.map(t => ({ ...t, a: name(t.a), b: name(t.b), text: t.text.replace(/\s+/g, ' ').trim() }))
        .filter(t => t.a && t.b && t.a !== t.b && t.text && !user(t.a) && !user(t.b)).map(t => ({ ...t, text: t.text.length > 300 ? `${t.text.slice(0, 299).trimEnd()}…` : t.text }));
}

const tieCardCache = new Map();          // chatId -> { sig, list }
/** The same for every entry of the chat's lorebooks, with the entry's title; kept while the books do not change. {{user}} stays as it is written: the player. */
function tieCards(chatId) {
    const pool = lorePoolView(chatId);
    if (!pool) return [];
    const had = tieCardCache.get(chatId), char = loreChars.get(chatId) || null, sig = `${pool.sig} ${char || ''}`;
    if (had && had.sig === sig) return had.list;
    const own = new Map(charCards(chatId).map(c => [c.entryId, c.name])), list = [];
    for (const e of pool.p.entries) {
        const text = String(loreWritten(e).content || '');
        if (!/\[RELATIONSHIPS\]|KEY PAIRINGS/i.test(text)) continue;
        const self = own.get(String(e.id || '')) || null;
        for (const t of tieCardRead(self ? text : loreNamed(text, chatId, { char }), self)) list.push({ ...t, title: String(e.comment || e.name || '').slice(0, 120) || null });
    }
    tieCardCache.set(chatId, { sig, list });
    trimOldest(tieCardCache, LORE_POOL_MAX_CHATS);
    return list;
}

// ── one tie from two sides ──

/**
 * How two people stand: { chips: [{ word, kind }], line, group } or null (no tie). A side is { mode, love, at, clash }: its word now, the
 * love that has not ended, when it was last said, and whether Hate, Strife or Enmity stand high. The worst trouble of the two counts; the
 * later word of two loves; a love the other was read without is one-sided.
 */
function tieState(sides, { married = false, guarded = false } = {}) {
    const loves = guarded ? [] : sides.filter(s => s.love), worst = Object.keys(TIE_TROUBLE).find(k => sides.some(s => s.mode === k));
    let love = null, one = false;
    if (married && !guarded) love = 'Married';
    else if (loves.length === 2) {
        const told = [...loves].sort((p, q) => q.at - p.at).map(s => s.love).find(m => m !== 'unrequited');
        love = told ? TIE_LOVE[told] : 'In love, not said';
    } else if (loves.length) { one = sides.length === 2 || loves[0].love === 'unrequited'; love = one ? TIE_LOVE.unrequited : TIE_LOVE[loves[0].love]; }
    const trouble = worst ? TIE_TROUBLE[worst] : sides.some(s => s.clash) ? 'In conflict' : null;
    const base = !love && !trouble && sides.some(s => s.mode !== 'stranger') ? 'On good terms' : null;
    const chips = [[love, 'love'], [trouble, 'bad'], [base, 'good']].filter(([word]) => word).map(([word, kind]) => ({ word, kind }));
    return chips.length ? { chips, line: trouble ? 'bad' : one ? 'one' : '', group: [love && 'love', trouble && 'trouble', base && 'friends'].filter(Boolean) } : null;
}
/** Whether hostile feelings stand so high that two are in conflict; after a word by hand, only when one of them has moved since. */
const tieClash = (p) => TIE_CLASH.some(ax => { const c = simAxisCell(p, ax); return c.v >= RIVAL_TURNED && (p.hand === null || (c.log || []).some(l => l.turn > p.hand)); });

/** What the player's character came to know or believe of two others: Map(pair -> { two, names, said: [{ as, clue, msgId, i, undone, you }] }), oldest first. It survives a Return by Death. */
function tieBeliefs(x, id, guarded) {
    const out = new Map(), all = x.rep.all, hand = livingPlaces(tieOps(x.st, 'know'), all, tieNames);
    const put = (t, more) => {
        const a = id(t.a), b = id(t.b);
        if (!a || !b || a === b || a === FAM_YOU || b === FAM_YOU) return;
        const held = guarded(t.a, t.b);
        if (held && SIM_ROMANTIC.has(t.as)) return;
        const k = familyPair(a, b), clue = t.clue && !(held && relHotText(t.clue)) ? t.clue : null;
        if (!out.has(k)) out.set(k, { two: [a, b], names: [t.a, t.b], said: [] });
        out.get(k).said.push({ as: t.as, clue, ...more });
    };
    const mine = (p) => { for (const o of hand.get(p) || []) put({ ...o, clue: null }, { msgId: null, i: p, undone: false, you: true }); };
    mine(-1);
    all.forEach((e, i) => {
        for (const t of Array.isArray(e.d.ties) ? e.d.ties : []) if (t && t.a && t.b && t.as) put(t, { msgId: e.msg.id, i, undone: !x.rep.keep.has(e), you: false });
        mine(i);
    });
    return out;
}

/** The two strongest feelings of a side, as the Minds card names them; none before the story has given them. */
function tieFeels(p, guarded) {
    if (p.guessed) return [];
    return SIM_AXES.filter(ax => !(guarded && ax === 'eros')).map(ax => ({ ax, v: simAxisCell(p, ax).v })).filter(c => c.v >= 6).sort((a, b) => b.v - a.v).slice(0, 2)
        .map(c => `${SIM_AXIS[c.ax].emoji} ${SIM_AXIS[c.ax].label} ${c.v}`);
}

/**
 * `hms.ties`: { knows, people, list, seen, lately, out, who }. `list` is the whole story, the latest change first; `seen` what the player's
 * character knows of it (with that switch on), `out` the ties the player took out. People carry the family's one id each.
 */
function tieBuild(x) {
    const f = x.fold, rep = x.rep, K = relKnow(x.chat, x.st, x.excludeId || null, null, rep), id = K.id;
    const place = new Map(rep.all.map((e, i) => [e.msg.id, i])), whenOf = (msgId) => { const e = rep.all[place.get(msgId)]; return e ? chronWhen(e.hud) || null : null; };
    const turnOf = (at) => rep.all.reduce((n, e, i) => (i <= at && rep.keep.has(e) ? n + 1 : n), -1);
    const replyOf = (msgId) => (msgId ? provOf('story', null, null, msgId, x.chain).reply : null);
    const names = rivalPeople(x, id), called = (k) => names.get(k) || k;
    const see = (name) => { const k = id(name); if (k && k !== FAM_YOU && !names.has(k)) names.set(k, String(name).trim().slice(0, 60)); return k; };
    const met = new Set(), bonds = new Map();          // who has been in a reply the player saw; what they are to the player, as last said
    for (const e of rep.all) for (const list of [e.d.characters, e.d.relations, e.d.minds, e.d.profiles]) for (const r of Array.isArray(list) ? list : []) {
        if (!r || typeof r.name !== 'string') continue;
        const k = see(r.name);
        met.add(k);
        if (r.bond) bonds.set(k, r.bond);
    }
    const guarded = (a, b) => K.pair(a, b), ties = new Map();
    const tie = (a, b) => {
        const k = familyPair(a, b);
        if (!ties.has(k)) { const [p, q] = a < b ? [a, b] : [b, a]; ties.set(k, { id: k, a: p, b: q, pairs: new Map(), held: guarded(called(p), called(q)), married: null, card: [] }); }
        return ties.get(k);
    };

    // the two sides, as Minds have them
    for (const p of f.pairs.values()) {
        if (p.to === SIM_YOU || p.from === SIM_YOU) continue;
        const from = see(f.minds.get(p.from)?.name || p.fromName), to = see(p.toName);
        if (!from || !to || from === to || from === FAM_YOU || to === FAM_YOU) continue;
        const t = tie(from, to), had = t.pairs.get(from);
        if (!had || had.last <= p.last) t.pairs.set(from, p);
        if (simGuardedPair(f, p)) t.held = true;
    }
    // the family links: who is married, and what two relatives are to each other
    const own = new Map();                              // the marriages of the player's own tree: known without a report
    let around = () => [];
    if (familyOn()) {
        const G = familyGraph(x), word = (k) => (k === FAM_YOU ? 'you' : G.names.get(k)?.name || k);
        for (const l of G.links) {
            if (l.as !== 'spouse' || l.a === FAM_YOU || l.b === FAM_YOU) continue;
            const a = id(word(l.a)), b = id(word(l.b));
            // a marriage only a book tells of waits until both have been in the story
            if (!a || !b || a === b || guarded(word(l.a), word(l.b)) || (l.src === 'lore' && !(met.has(a) && met.has(b)))) continue;
            see(word(l.a)); see(word(l.b));
            tie(a, b).married = { msgId: l.prov && l.prov.msgId ? l.prov.msgId : null };
        }
        const F = familyOf(x), named = new Map(F.people.map(p => [p.id, p.name]));
        for (const l of F.links) if (l.as === 'spouse' && l.a !== FAM_YOU && l.b !== FAM_YOU) { const a = id(named.get(l.a)), b = id(named.get(l.b)); own.set(familyPair(a, b), [a, b]); }
        for (const p of F.people) if (!p.you && !p.pet && p.rel !== 'a relative') bonds.set(id(p.name), rivalTie(p));
        const kin = rivalKinOf(x), kept = new Map();
        around = (k) => { if (!kept.has(k)) kept.set(k, kin(called(k))); return kept.get(k); };
    }
    // the cards: two people who have both been in the story
    for (const c of tieCards(x.chatId)) {
        const a = id(c.a), b = id(c.b);
        if (!a || !b || a === b || !met.has(a) || !met.has(b) || a === FAM_YOU || b === FAM_YOU) continue;
        const t = tie(a, b);
        if (!(t.held && relHotText(c.text))) t.card.push({ who: c.both ? null : called(a), text: c.text, title: c.title });
    }

    const set = new Set(tieOps(x.st, 'set').map(o => familyPair(id(o.a) || '', id(o.b) || '')));
    const list = [], out = [];
    for (const t of ties.values()) {
        const sides = [...t.pairs].map(([k, p]) => ({ k, p, mode: p.mode, love: p.love, at: p.steps.length ? p.steps[p.steps.length - 1].turn : -1, clash: tieClash(p) }));
        const told = sides.some(s => s.p.steps.length) || !!t.married;
        const now = tieState(sides, { married: !!t.married, guarded: t.held }) || (!told && t.card.length ? { chips: [{ word: 'From the card', kind: 'card' }], line: 'book', group: [] } : null);
        const steps = tieSteps(t, called, place, turnOf);
        if (!now) {          // two strangers, by the player's hand: it can be put back
            if (steps.length && steps[steps.length - 1].you) out.push({ id: t.id, a: called(t.a), b: called(t.b) });
            continue;
        }
        const why = sides.flatMap(s => s.p.events.filter(ev => s.p.hand === null || ev.turn > s.p.hand).map(ev => ({ turn: ev.turn, text: simFeedShown(ev, t.held).why }))).filter(w => w.text).sort((p, q) => q.turn - p.turn)[0];
        // what they are to each other, from the side with the plainer word ("sister" before "sibling")
        const kin = [[t.a, t.b], [t.b, t.a]].flatMap(([k, o]) => around(k).filter(p => p.key === o && p.as !== 'spouse').map(p => ({ of: k, who: o, ...p }))).sort((p, q) => (p.word === p.as) - (q.word === q.as))[0];
        const lovers = t.held || t.married ? [] : sides.filter(s => s.love);
        list.push({
            id: t.id, a: t.a, b: t.b, ...now, guarded: t.held, byYou: set.has(t.id), half: sides.length === 1 && !t.married && sides[0].p.steps.length ? called(sides[0].k) : null,
            loves: lovers.length === 1 ? called(lovers[0].k) : null, why: why ? why.text : null, kin: kin ? `${called(kin.who)} is ${called(kin.of)}’s ${kin.word}` : null, card: t.card.slice(0, 4),
            sides: sides.map(s => {
                const mind = f.minds.get(s.p.from), feel = mind ? [...mind.feels].reverse().find(q => q.at === s.p.to && q.turn >= mind.seen - 6) : null;
                return { who: called(s.k), feels: tieFeels(s.p, t.held), now: feel ? simFeelWord(t.held ? simFeelPlain(feel) : feel) || null : null,
                    wants: simSaid(s.p.intent, t.held, s.p.intentHot, s.p.intentYoung), owes: simDebts(s.p, t.held).map(d => d.text) };
            }).filter(s => s.feels.length || s.now || s.wants || s.owes.length),
            steps: steps.map(({ at, turn, plain, ...s }) => ({ ...s, when: whenOf(s.msgId), reply: replyOf(s.msgId) })), last: steps.length ? steps[steps.length - 1].at : -1, moves: steps
        });
    }
    list.sort((p, q) => q.last - p.last);
    const shown = list.slice(0, TIE_MAX);

    const lately = shown.flatMap(t => t.moves.filter(s => !s.plain).map(s => ({ s, t }))).sort((p, q) => q.s.at - p.s.at).slice(0, 4).map(({ s, t }) => {
        const A = s.who || called(t.a), B = A === called(t.a) ? called(t.b) : called(t.a);
        const text = (s.mode ? SIM_FEED_MODE[s.mode] : '{A} and {B} are married').replace(/\{([AB])\}/g, (_, side) => (side === 'A' ? A : B));
        const why = s.you ? 'set by you' : s.why;
        return { id: t.id, text: why ? `${text}: ${why}` : text, ago: Math.max(0, f.turn - s.turn) };
    });

    // what the player's character knows of it
    let seen = [];
    if (tieKnown()) {
        const beliefs = tieBeliefs(x, id, guarded);
        for (const [k, two] of own) if (!beliefs.has(k)) beliefs.set(k, { two, names: two.map(called), said: [] });
        for (const [k, { two: [a, b], names: spelled, said: all }] of beliefs) {
            for (const name of spelled) see(name);
            const said = all.slice(all.map(q => q.as).lastIndexOf(null) + 1);          // "does not know", set by hand, ends what was said before
            let love = null;
            for (const s of said) love = SIM_ROMANTIC.has(s.as) ? s.as : s.as === 'strained' ? love : null;
            const last = said[said.length - 1] || null, held = guarded(called(a), called(b));
            const now = tieState(last ? [{ mode: last.as === 'nothing' ? 'stranger' : last.as, love, at: last.i, clash: false }] : [], { married: own.has(k), guarded: held });
            const t = shown.find(q => q.id === k), true_ = t ? t.chips.map(c => c.word) : [];
            // all of it, a part of it, or something else
            if (t && (now || last)) t.known = { state: !now || !now.chips.every(c => true_.includes(c.word)) ? 'thinks' : now.chips.length === true_.length ? 'knows' : 'part', words: now ? now.chips.map(c => c.word) : [] };
            if (now) seen.push({ id: k, a, b, ...now, guarded: held, clue: last ? last.clue : null, when: last ? whenOf(last.msgId) : null, reply: last ? replyOf(last.msgId) : null, msgId: last ? last.msgId : null,
                undone: !!last && last.undone, byYou: !!last && last.you, last: last ? last.i : -1 });
        }
        for (const t of shown) if (!t.known) t.known = { state: 'unknown', words: [] };
        seen = seen.sort((p, q) => q.last - p.last).slice(0, TIE_MAX);
    }

    const avatars = settings.enableAvatars && isPlainObject(settings.npcAvatars) ? settings.npcAvatars : {}, dead = rivalDead(x, id);
    const roles = new Map();                            // for whom neither the tree nor a bond has a word: who they are in the story
    for (const p of charFold(x.chatId, x.chat, x.st, { userName: x.userName, rep, cards: [] }).profiles.values()) if (p.role) roles.set(id(p.name), p.role);
    for (const c of charCards(x.chatId)) { const r = c.facts.find(q => /^(role|occupation|title)$/i.test(q.label)); if (r && !roles.has(id(c.name))) roles.set(id(c.name), r.value); }
    const people = [...new Set([...shown, ...seen].flatMap(t => [t.a, t.b]))].map(k => ({ id: k, name: called(k), sub: gateClip(String(bonds.get(k) || roles.get(k) || ''), 40) || null, pic: avatars[lockKey(called(k))]?.url || null,
        dead: dead.has(k), card: met.has(k) }));
    return { knows: tieKnown(), people, list: shown.map(({ last, moves, ...t }) => t), seen: seen.map(({ last, ...t }) => t), lately, out, who: [...names.values()].slice(0, 80) };
}

/**
 * How the two got here, oldest first: [{ mode, word, who, why, you, msgId, turn, at, plain }]. A word both sides came to in one reply is one
 * step; a side that only catches up with the other is none; `who`: whose word it is when the other's differs; `plain`: they were met on good terms, which is no news.
 */
function tieSteps(t, called, place, turnOf) {
    const raw = [];
    for (const [k, p] of t.pairs) for (const s of p.steps) raw.push({ k, s, mode: s.you ? s.you.as : s.mode[1], op: s.you || null, turn: s.turn, at: (s.msgId ? place.get(s.msgId) ?? -1 : -1) + (s.you ? 0.5 : 0) });
    raw.sort((a, b) => a.at - b.at);
    const out = [], now = new Map(), done = new Set();
    for (const r of raw) {
        const other = r.k === t.a ? t.b : t.a;
        now.set(r.k, r.op && r.op.as === 'unrequited' ? r.s.mode[1] : r.mode);
        if (t.held && SIM_ROMANTIC.has(r.mode)) continue;
        if (r.op) {
            if (done.has(r.op)) continue;
            done.add(r.op);
            out.push({ mode: r.mode, word: tieWord(r.mode), who: r.mode === 'unrequited' ? r.op.of : null, why: null, you: true, msgId: null, turn: r.turn, at: r.at });
            continue;
        }
        const both = raw.find(q => q !== r && !q.op && q.k === other && q.at === r.at && q.mode === r.mode), why = simFeedShown(r.s, t.held).why || (both && simFeedShown(both.s, t.held).why) || null;
        if (both) { if (done.has(both.s)) continue; done.add(r.s); }
        else if (now.get(other) === r.mode && r.mode !== 'unrequited') continue;
        out.push({ mode: r.mode, word: tieWord(r.mode), who: both || !t.pairs.has(other) && r.mode !== 'unrequited' ? null : called(r.k), why, you: false, msgId: r.s.msgId, turn: r.turn, at: r.at, plain: !!r.s.first && r.mode === 'warm' });
    }
    if (t.married && t.married.msgId && place.has(t.married.msgId)) {
        out.push({ mode: null, word: 'Married', who: null, why: null, you: false, msgId: t.married.msgId, turn: turnOf(place.get(t.married.msgId)), at: place.get(t.married.msgId) });
        out.sort((a, b) => a.at - b.at);
    }
    return out;
}
const tieWord = (mode) => TIE_LOVE[mode] || TIE_TROUBLE[mode] || (mode === 'stranger' ? 'Strangers' : 'On good terms');

const tiePanelMemo = new Map();          // chatId -> { sig, pool, panel }
const tiePanel = (x) => (x.fold ? livingKept(tiePanelMemo, x, tieBuild) : null);

// ── the player's hand ──

/** living_edit for the ties: set (a word for both sides, or for the one who loves), undo (the last word set for the two), know (what the player's character thinks; no word: does not know). */
function tieEdit(p, x) {
    const K = relKnow(x.chat, x.st, x.excludeId || null, null, x.rep), clip = (v) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
    const a = clip(p.a), b = clip(p.b), ka = K.id(a), kb = K.id(b);
    if (!ka || !kb || ka === kb || ka === FAM_YOU || kb === FAM_YOU) return false;
    const same = (o) => familyPair(K.id(o.a) || '', K.id(o.b) || '') === familyPair(ka, kb);
    const end = x.rep.all.length - 1, put = (op) => { livingOp(x.st, 'ties', { ...op, a, b, after: end >= 0 ? x.rep.all[end].msg.id : null, i: end }, TIE_OPS_MAX); return true; };
    if (p.op === 'undo') {
        const ops = isPlainObject(x.st.ties) && Array.isArray(x.st.ties.ops) ? x.st.ties.ops : [], last = ops.filter(o => o && o.op === 'set' && same(o)).pop();
        if (!last) return false;
        x.st.ties.ops = ops.filter(o => o !== last);
        return true;
    }
    if (p.op !== 'set' && p.op !== 'know') return false;
    if (SIM_ROMANTIC.has(p.as) && K.pair(a, b)) { toast.info('Family and anyone under 18 are never a couple here.'); return false; }
    if (p.op === 'know') {
        if (!tieKnown() || !(p.as === null || p.as === 'nothing' || SIM_MODES.includes(p.as))) return false;
        return put({ op: 'know', as: p.as });
    }
    if (!SIM_MODES.includes(p.as)) return false;
    if (p.as !== 'unrequited') return put({ op: 'set', as: p.as });
    const of = K.id(clip(p.of));
    return of === ka || of === kb ? put({ op: 'set', as: p.as, of: of === ka ? a : b }) : false;
}

// ── the part ──

// The test zone: the family of the Mushoku world, grown-ups all three.
const tieToward = (name, mode, why, moves, start) => ({ name, mode, why, moves, start });
const TIE_DEMO = {
    mushoku: {
        0: {
            minds: [
                { name: 'Paul Greyrat', feel: 'love>affection>tenderness', level: 'med', at: 'Zenith', toward: [tieToward('Zenith', 'committed', 'she set his jaw without a word', 'storge+1', 'eros 13, storge 14, philia 12, agape 11'),
                    tieToward('Lilia', 'affair', 'they do not meet each other’s eyes', 'eros+1', 'eros 11, storge 9, philia 10')] },
                { name: 'Zenith', feel: 'love>affection>caring', level: 'med', at: 'Paul Greyrat', toward: [tieToward('Paul Greyrat', 'committed', 'he waited up all night', 'agape+1', 'eros 12, storge 15, philia 12, agape 14'),
                    tieToward('Lilia', 'warm', 'years under one roof', 'philia+1', 'philia 13, pragma 12, storge 11')] },
                { name: 'Lilia', feel: 'sadness>shame>guilt', level: 'med', at: 'Zenith', toward: [tieToward('Zenith', 'warm', 'she is kind to her', 'storge+1', 'philia 12, storge 12, agape 10')] }],
            kin: [{ who: 'Zenith', as: 'spouse', to: 'Paul Greyrat', word: 'wife', born: false }]
        },
        1: {
            minds: [{ name: 'Zenith', feel: 'anger>irritation>annoyance', level: 'med', at: 'Paul Greyrat', toward: [tieToward('Paul Greyrat', 'strained', 'he came home late and would not say from where', 'eris+3')] }],
            ties: [{ a: 'Paul Greyrat', b: 'Zenith', as: 'strained', clue: 'They did not say a word to each other at supper.' }]
        }
    }
};

livingPart({
    id: 'ties',
    on: tieOn,
    keys: ['ties'],
    order: 10.6,
    asks: () => tieKnown(),
    request: (x) => (tieKnown() ? { json: TIE_JSON(x.userName || 'the player'), rules: TIE_RULE(x.userName || 'the player') } : null),
    read: { ties: tieRead },
    after: tieAfter,
    panel: (x) => { const ties = tiePanel(x); return ties ? { ties } : null; },
    edit: tieEdit,
    diag: (x) => { const t = tiePanel(x); return t && (t.list.length || t.seen.length) ? { ties: t.list.length, seen: t.seen.length, ops: isPlainObject(x.st.ties) && Array.isArray(x.st.ties.ops) ? x.st.ties.ops.length : 0 } : null; },
    demo: TIE_DEMO
});
