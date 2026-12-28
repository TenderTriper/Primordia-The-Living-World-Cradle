// ───────────────────────────── The living world: the family tree (Wave 4D, task 97) ─────────────────────────────
// Who belongs to whom. One link is { a, as, b }: a is the `as` of b (a child is stored turned round, as a parent). For one pair the
// first of these sources that knows it wins: the player's changes (st.family.ops), the bond on the People card, the "Family:" line of
// a lorebook card, the story's "kin". Only the player's changes are stored; the rest is folded from the replies and the books, so a
// swipe, a deleted reply or a Return by Death changes the tree by itself. A marriage, a pet and a birth count only from the replies
// the world remembers; a blood tie from every reply the player saw.
//
// Two roads in, which never call each other: familyAges, familyYou and familyKin (who is how old, and who is family; 140 relKnow,
// the one place the guard is asked, asks them) and familyOf (the tree; it asks relKnow who is a minor).

const FAM_AS = ['parent', 'child', 'spouse', 'sibling', 'pet', 'relative'];
const FAM_KIN_MAX = 6;                    // ties a reply
const FAM_OPS_MAX = 200;
const FAM_YOU = 'you';                    // the player, in the links and in familyOf
const FAM_YEAR = 365 * 1440;              // a year has 365 days in every world, as in 150
const FAM_RANK = { you: 5, bond: 4, lore: 3, story: 2, weak: 1 };

const familyOn = () => (hmsCfg().family || {}).enabled === true;
/** The switch, in an HMS chat only: the guard and the minors are asked in classic chats too. */
const familyApplies = (chat) => familyOn() && isHmsChat(chatIdOf(chat), null, chat);

// ── the words for a tie ──

const FAM_WORDS = {
    mother: 'parent', father: 'parent', mom: 'parent', mum: 'parent', dad: 'parent', mama: 'parent', papa: 'parent', parent: 'parent',
    daughter: 'child', son: 'child', child: 'child',
    wife: 'spouse', husband: 'spouse', spouse: 'spouse',
    sister: 'sibling', brother: 'sibling', sibling: 'sibling', twin: 'sibling',
    aunt: 'relative', uncle: 'relative', cousin: 'relative', niece: 'relative', nephew: 'relative', guardian: 'relative', ward: 'relative',
    relative: 'relative', family: 'relative', 'family member': 'relative', kin: 'relative', grandma: 'relative', grandpa: 'relative', granny: 'relative',
    pet: 'pet'
};
const FAM_WORD_RE = new RegExp(`^((?:(?:adoptive|adopted|foster|older|younger|little|big|elder|baby|twin)\\s+)*)((?:(?:step|half|great|grand|god)[\\s-]*)*)(${Object.keys(FAM_WORDS).join('|')})((?:[\\s-]in[\\s-]law)?)$`);
const FAM_PLAIN = ['parent', 'child', 'spouse', 'sibling', 'pet', 'relative', 'family', 'family member', 'kin'];   // words that say no more than the tie

/** One word or phrase that names a tie and nothing else: { as, word, weak }, or null ("mother figure", "sister in arms"). */
function familyWord(text) {
    const s = String(text || '').toLowerCase().replace(/\s+/g, ' ').trim()
        .replace(/\s+(?:(?:to|of) (?:you|the player)|of yours)$/, '')
        .replace(/^(?:(?:your|her|his|their|my|the|a|an|own|only|biological|birth|blood|estranged|late|long-lost|newborn|oldest|eldest|youngest|middle)\s+)+/, '');
    const m = s.match(FAM_WORD_RE);
    if (!m) return null;
    const [, , prefix, noun, inlaw] = m;
    let as = FAM_WORDS[noun];
    if (inlaw || /great|grand|god/.test(prefix)) as = 'relative';       // a grandmother is no parent, a mother-in-law is no mother
    const word = FAM_PLAIN.includes(s) ? null : s.slice(0, 24);
    return { as, word, weak: !prefix && !inlaw && ['relative', 'family', 'family member', 'kin'].includes(noun) };
}

const familyParts = (bond) => String(bond || '').split(/\s*(?:[,;/()]|\band\b|&|\s-\s|[–—])\s*/i);
const familyTies = (bond) => familyParts(bond).map(familyWord).filter(Boolean);
const familySides = (ties) => ties.some(t => t.as === 'parent') && ties.some(t => t.as === 'child');
/** The tie a People-card bond names ("wife, and mother of your child" → wife). "Parent and child" names no side, so it is a relative. */
function familyBond(bond) {
    const ties = familyTies(bond), sure = ties.filter(t => !t.weak);
    if (familySides(sure)) return { as: 'relative', word: null, weak: true };
    return sure[0] || ties[0] || null;
}
/** Every parent, child or sibling tie a bond names, also beside another word ("wife and daughter"). "Wife and mother" is the mother of your child. */
function familyBloodTies(bond) {
    const ties = familyTies(bond).filter(t => !t.weak), wed = ties.some(t => t.as === 'spouse');
    return ties.filter(t => t.as === 'child' || t.as === 'sibling' || (t.as === 'parent' && !wed));
}

// "the mother of your child" is a parent, not yours
const FAM_COPARENT_RE = /\b(?:mother|father|mom|mum|dad|parent)\s+(?:of|to)\s+(?:your|our|their|his|her|my|the)\s+(?:\w+\s+){0,2}(?:child(?:ren)?|kids?|sons?|daughters?|baby|babies|twins?)\b|\bco-?parents?\b/gi;
const famBonds = new Map();                // bond -> { family, blood } (asked of every reading)
function familyBondSays(bond) {
    let v = famBonds.get(bond);
    if (v === undefined) {
        const parts = familyParts(bond), wed = parts.some(p => familyWord(p)?.as === 'spouse');
        // beside a spouse word a bare "mother" is the mother of the child you have
        v = { family: parts.some(p => REL_FAMILY_RE.test(p.replace(FAM_COPARENT_RE, ' ')) && !(wed && familyWord(p)?.as === 'parent')), blood: familyBloodTies(bond).length > 0 };
        if (famBonds.size > 2000) famBonds.clear();
        famBonds.set(bond, v);
    }
    return v;
}
/** Whether a bond's words say family of the player: any family word, near or far. */
const familyBonded = (bond) => familyBondSays(bond).family;
/** A parent, child or sibling word in a bond: it guards whatever a later reading calls the two. */
const familyBlood = (bond) => familyBondSays(bond).blood;

// ── the block ──

/** "kin": [{who, as, to, word, born}], at most six; an entry with an unknown "as" or no two names is dropped. */
function familyKinRead(v) {
    if (!Array.isArray(v)) return null;
    const out = [];
    for (const e of v) {
        if (!isPlainObject(e)) continue;
        const who = partyText(e.who, 60), to = partyText(e.to, 60), as = String(e.as || '').trim().toLowerCase();
        if (!who || !to || !FAM_AS.includes(as) || lockKey(who) === lockKey(to)) continue;
        out.push({ who, as, to: lockKey(to) === FAM_YOU ? FAM_YOU : to, word: partyText(e.word, 24), ...(e.born === true ? { born: true } : {}) });
        if (out.length >= FAM_KIN_MAX) break;
    }
    return out;
}

// ── the sources ──

/** "Day 12", "May 18", "12 October 1994" or "2026-03-04": the date a HUD shows, for a birth. */
function familyDate(hud) {
    if (!hud) return null;
    const top = hud.lines.filter(l => !l.block).slice(0, 4).map(l => l.text).join(' | ');
    const day = hudDay(top);
    if (day) return `Day ${day}`;
    const month = '(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)';
    const m = top.match(/\b\d{4}-\d{2}-\d{2}\b/) || top.match(new RegExp(`\\b\\d{1,2}\\s+${month}\\.?(?:\\s+\\d{4})?\\b`, 'i')) || top.match(new RegExp(`\\b${month}\\.?\\s+\\d{1,2}\\b`, 'i'));
    return m ? m[0] : null;
}

/** The HUD clock now: of the latest remembered reply that shows a date; null when none does. */
function familyNow(rep) {
    for (let i = rep.live.length - 1; i >= 0; i--) {
        const e = rep.live[i];
        if (e.clock !== null && hmsClock(e.hud)?.dated) return e.clock;
    }
    return null;
}

/** The births the story reported in the replies the world remembers: the young one's name, when (on a dated HUD) and in which reply. */
function familyBirths(rep) {
    const out = [];
    for (const e of rep.live) {
        for (const k of (Array.isArray(e.d.kin) ? e.d.kin : [])) {
            if (!k || !k.born) continue;
            const name = k.as === 'parent' ? k.to : k.who;            // "a is the parent of b": b is the one born
            if (out.some(b => lockKey(b.name) === lockKey(name))) continue;
            const dated = e.clock !== null && hmsClock(e.hud)?.dated;
            out.push({ name, at: dated ? e.clock : null, date: dated ? familyDate(e.hud) : null, msgId: e.msg.id });
        }
    }
    return out;
}

/** The "Family:" line of one lorebook card: [{ tie, name, dead }] ("mother: Oda; husband: Tester", or one tie a line under it). */
function familyCardTies(content) {
    const text = String(content || '').replace(/\r\n?/g, '\n');
    const at = text.search(/^[ \t>*#-]*\[BASIC INFO\]/im);
    if (at < 0) return [];
    const lines = text.slice(at).split('\n').slice(1);
    const end = lines.findIndex(l => /^[ \t>*#-]*\[[A-Z]/.test(l));
    const basic = end < 0 ? lines : lines.slice(0, end);
    const i = basic.findIndex(l => /^[ \t>*-]*\**Family\**[ \t]*:/i.test(l));
    if (i < 0) return [];
    let value = basic[i].replace(/^[ \t>*-]*\**Family\**[ \t]*:\**/i, '').trim();
    if (!value) {
        const list = [];
        for (let j = i + 1; j < basic.length && /^[ \t]*[-*•]/.test(basic[j]); j++) list.push(basic[j].replace(/^[ \t]*[-*•]\s*/, ''));
        value = list.join('; ');
    }
    const out = [];
    for (const item of value.split(';')) {
        const m = item.replace(/[*_`]+/g, '').match(/^\s*([^:]+):\s*(.+)$/);
        if (!m) continue;
        const label = m[1].trim().toLowerCase();
        const tie = familyWord(label) || familyWord(label.replace(/(?:ren|s)$/, ''));      // "parents:", "children:"
        if (!tie) continue;
        for (const part of m[2].split(/\s*(?:,|&|\band\b)\s*(?![^()]*\))/i)) {
            const dead = /\((?:[^)]*\b)?(?:dead|deceased|died)\b/i.test(part);
            let name = part.replace(/\([^)]*\)/g, ' ').replace(/[."]+$/g, '').replace(/\s+/g, ' ').trim(), word = tie.word;
            if (tie.as === 'pet') { const p = name.match(/^(.+?) the (.+)$/i); if (p) { name = p[1]; word = p[2].slice(0, 24); } }
            // a name, not a remark ("unknown", "both dead")
            if (!name || name.length > 60 || name.split(' ').length > 5 || /^(none|unknown|n\/a|deceased|dead)\b/i.test(name)) continue;
            if (!/^(\{\{user\}\}|you\b|the player\b)/i.test(name) && /^(\p{Ll}|\d)/u.test(name)) continue;
            out.push({ tie: { ...tie, word }, name, dead });
        }
    }
    return out;
}

/** The lorebook cards of the chat with what each says about family: [{ name, aliases, ties, facts, title }]. {{user}} stays as it is written there: the player, however they are called. */
function familyCards(chatId) {
    const cards = charCards(chatId);
    if (!cards.length) return [];
    const byId = new Map(getLorePool(chatId).map(e => [String(e.id || ''), e]));
    return cards.map(c => {
        const entry = byId.get(c.entryId);
        return { name: c.name, aliases: c.aliases, names: c.names, facts: c.facts, ties: entry ? familyCardTies(loreNamed(loreWritten(entry).content, chatId, { char: loreChars.get(chatId) })) : [], title: String((entry && (entry.comment || entry.name)) || c.name).trim() };
    });
}

/** One statement "`who` is the `as` of `to`" as a link; a child is turned round. `turned`: the word then describes b. */
function familyLink(a, as, b, word, src, extra = {}) {
    const turned = as === 'child';
    return { a: turned ? b : a, as: turned ? 'parent' : as, b: turned ? a : b, word: word || null, turned, src, ...extra };
}
const familyPair = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** The player's ops per pair: the add that stands, or the cut. Later ops win. */
function familyOps(st, id) {
    const pairs = new Map();
    for (const op of (Array.isArray(st?.family?.ops) ? st.family.ops : [])) {
        if (!isPlainObject(op) || !FAM_AS.includes(op.as)) continue;
        const a = id(op.a), b = id(op.b);
        if (!a || !b || a === b) continue;
        const k = familyPair(a, b), had = pairs.get(k) || { add: null, cut: null };
        pairs.set(k, op.op === 'cut' ? { add: null, cut: { ...op, ai: a, bi: b } } : { add: { ...op, ai: a, bi: b }, cut: had.cut });
    }
    return pairs;
}

/**
 * The lorebook trigger keys that stand for a card's person: Map(written form -> the card's name). A trigger key is a hint, not a name
 * (the card's own name and the line it is read from are names), and it stands until something shows that somebody else goes by it
 * (Q97-20): two cards have it, a card is named so, one reply, the party or a tie names it beside the card's person, somebody was born
 * under it, or it has an age of its own (a forged card, a profile) on the other side of 18 than the card's.
 */
function familyHints(x, cards, you) {
    const owners = new Map();                      // written form -> the cards that go by it
    for (const c of cards) for (const a of c.aliases || []) owners.set(a, [...new Set([...(owners.get(a) || []), c])]);
    const hints = new Map();
    for (const [a, of] of owners) if (of.length === 1 && !you.has(a) && !cards.some(c => gateKey(c.name) === a || (c.names || []).includes(a))) hints.set(a, of[0]);
    if (!hints.size) return new Map();
    const list = (v) => (Array.isArray(v) ? v : []), keyed = (v) => (isPlainObject(v) ? v : {});
    const beside = (...names) => {                 // names that stand side by side are so many people
        const here = names.filter(n => typeof n === 'string');
        for (const n of here) {
            const a = gateKey(n), c = hints.get(a);
            const person = c && [{ key: gateKey(c.name), aliases: c.names || [] }];
            if (person && here.some(m => gateKey(m) !== a && gateCardFor(person, m))) hints.delete(a);
        }
    };
    beside(...partyRoster(x.st).map(p => p?.name));
    for (const c of cards) for (const t of c.ties) beside(c.name, t.name);
    for (const op of list(x.st?.family?.ops)) beside(op?.a, op?.b);
    for (const e of x.rep.all) {
        for (const k of list(e.d.kin)) beside(k?.who, k?.to);
        beside(...[...list(e.d.relations), ...list(e.d.characters), ...list(e.d.minds), ...list(e.d.party),
            ...list(e.d.minds).flatMap(m => list(m?.toward))].map(r => r?.name), ...list(e.d.gates).map(g => g?.who));
    }
    for (const b of familyBirths(x.rep)) hints.delete(gateKey(b.name));
    let ages = null;
    const own = (name, young) => {
        const a = typeof name === 'string' ? gateKey(name) : null, c = a && hints.get(a);
        if (!c) return;
        const card = (ages = ages || familyCardAges(x.chatId)).filter(o => o.name === c.name).map(o => o.a);
        if (card.length && card.some(o => o.young || (o.age !== null && o.age < 18)) !== young) hints.delete(a);
    };
    for (const c of Object.values(keyed(x.st?.forge?.cards))) if (c && (Number.isFinite(c.born) || Number.isFinite(c.age))) own(c.name, Number.isFinite(c.born) || c.age < 18);
    if (Object.keys(keyed(x.st?.chars?.profiles)).some(a => hints.has(a)) || x.rep.all.some(e => list(e.d.profiles).some(p => typeof p?.name === 'string' && hints.has(gateKey(p.name))))) {
        for (const p of charFold(x.chatId, x.chat, x.st, { userName: x.userName, rep: x.rep, cards: [] }).profiles.values()) {
            const age = familyProfileAge(p);
            if (age !== null) own(p.name, age < 18);
        }
    }
    return new Map([...hints].map(([a, c]) => [a, c.name]));
}

/**
 * One id per person for the family, "you" for the player: the minds' keyer (simKeyer), but two names that a tie holds apart are two
 * people, though one is the start of the other ("Horikita" and "Horikita Manabu" as sister and brother). A name that only one book
 * card goes by is that card's person, and so is a trigger key while it stands (familyHints).
 * For the guard, where a key may add and never remove: `id.strict` is the same with the names alone, and `id.partners(k)` gives the
 * strict ids that a key ties to `k`.
 */
function familyIds(x, cards) {
    const you = simYouKeys(x.userName || null);
    const apart = new Set();
    const two = (a, b) => {
        const p = lockKey(a), q = lockKey(b);
        if (!you.has(p) && !you.has(q) && (p.startsWith(q + ' ') || q.startsWith(p + ' '))) { apart.add(p); apart.add(q); }
    };
    for (const e of x.rep.all) for (const k of (Array.isArray(e.d.kin) ? e.d.kin : [])) if (k && k.who && k.to) two(k.who, k.to);
    for (const c of cards) for (const t of c.ties) two(c.name, t.name);
    for (const op of (Array.isArray(x.st?.family?.ops) ? x.st.family.ops : [])) if (op && op.a && op.b) two(op.a, op.b);
    const names = new Map();                       // a card's second written name -> the card's name
    for (const c of cards) for (const a of c.names || []) if (!cards.some(o => gateKey(o.name) === a) && cards.every(o => o === c || !(o.names || []).includes(a))) names.set(a, c.name);
    let hints = null;
    const standing = () => (hints = hints || familyHints(x, cards, you));
    const keyed = (card) => {
        const key = simKeyer(partyRoster(x.st), you);
        return (name) => {
            const own = lockKey(name);
            if (apart.has(own)) return own;
            const k = key(card(gateKey(name)) || name);
            return k === SIM_YOU ? FAM_YOU : k;
        };
    };
    const id = keyed((g) => names.get(g) || standing().get(g));
    id.strict = keyed((g) => names.get(g));
    let tied = null;
    id.partners = (k) => {
        if (!tied) {
            const groups = new Map();              // a card's person and every name a key of theirs stands for
            for (const [a, card] of standing()) {
                const p = id.strict(card);
                if (!groups.has(p)) groups.set(p, new Set([p]));
                groups.get(p).add(id.strict(a));
            }
            tied = new Map();
            for (const g of groups.values()) for (const p of g) if (p && p !== FAM_YOU) tied.set(p, [...g].filter(q => q && q !== p && q !== FAM_YOU));
        }
        return tied.get(k) || [];
    };
    return id;
}

/**
 * Every tie the sources know, one per pair: { links, names, births, cards, id }.
 * `x` = { chatId, chat, st, userName, rep }, and `chain` for the reply numbers (without it they are not worked out).
 */
function familyGraph(x) {
    const cards = familyCards(x.chatId);
    const id = familyIds(x, cards);
    const names = new Map();                       // id -> { name, rank }: the People card's spelling, else the book's, else the story's
    const see = (name, rank) => {
        const k = id(name);
        if (k && k !== FAM_YOU && !(names.get(k)?.rank >= rank)) names.set(k, { name: String(name).replace(/\s+/g, ' ').trim().slice(0, 60), rank });
        return k;
    };
    const readings = x.rep.all.map(e => ({ e, live: x.rep.keep.has(e), list: Array.isArray(e.d.relations) ? e.d.relations.filter(r => r && r.name) : [] }));
    for (const r of readings) for (const p of r.list) see(p.name, 4);
    for (const c of cards) see(c.name, 3);

    const prov = (src, title, msgId) => {
        if (src !== 'bond') return provOf(src, null, title, msgId, x.chain);
        return { ...provOf('story', null, null, msgId, x.chain), src: 'bond' };
    };
    const byPair = new Map();
    const say = (link, rank) => {
        if (!link.a || !link.b || link.a === link.b) return;
        const k = familyPair(link.a, link.b), had = byPair.get(k);
        if (had && had.rank > rank) return;
        // the same tie told again keeps its own word when the new telling has none
        if (had && had.rank === rank && !link.word && had.word && had.as === link.as && had.a === link.a) { link.word = had.word; link.turned = had.turned; }
        byPair.set(k, { ...link, rank });
    };
    const marriageOrPet = (as) => as === 'spouse' || as === 'pet';
    const blood = new Map();                       // every parent, child or sibling tie a source states, whatever the pair shows (the guard)
    const states = (link) => { if (link.a && link.b && link.a !== link.b && (link.as === 'parent' || link.as === 'sibling')) blood.set(`${link.a}|${link.as}|${link.b}`, link); };

    // the story
    for (const { e, live } of readings) for (const k of (Array.isArray(e.d.kin) ? e.d.kin : [])) {
        if (!k || !FAM_AS.includes(k.as)) continue;
        states(familyLink(id(k.who), k.as, id(k.to), k.word, 'story'));
        if (!live && (k.born || marriageOrPet(k.as))) continue;
        say(familyLink(see(k.who, 2), k.as, see(k.to, 2), k.word, 'story', { prov: prov('story', null, e.msg.id) }), FAM_RANK.story);
    }
    // the "Family:" lines of the books: "mother: Oda" on Mira's card says Oda is the mother of Mira
    for (const c of cards) for (const t of c.ties) {
        states(familyLink(id(t.name), t.tie.as, id(c.name), t.tie.word, 'lore'));
        say(familyLink(see(t.name, 3), t.tie.as, id(c.name), t.tie.word, 'lore', { prov: prov('lore', c.title, null), dead: t.dead }), t.tie.weak ? FAM_RANK.weak : FAM_RANK.lore);
    }
    // the bond on the People card: what it says now (the player's own bond first)
    const latest = new Map();                      // id -> { all, live }: the last reading that names a bond
    for (const { e, live, list } of readings) for (const r of list) {
        const k = r.bond ? id(r.name) : null;
        if (!k || k === FAM_YOU) continue;
        const v = latest.get(k) || {};
        v.all = { bond: r.bond, msgId: e.msg.id };
        if (live) v.live = v.all;
        latest.set(k, v);
    }
    const pinned = new Map();
    for (const [key, pin] of Object.entries(relPins(x.st))) if (pin && pin.bond) { const k = id(names.get(id(key))?.name || key); if (k && k !== FAM_YOU) pinned.set(k, pin.bond); }
    // a parent, child or sibling word in any reply's bond states the tie (Q97-12); your own bond stands for all of them
    const told = (k, bond) => { const ties = familyBloodTies(bond); if (!familySides(ties)) for (const t of ties) states(familyLink(k, t.as, FAM_YOU, t.word, 'bond')); };
    for (const { list } of readings) for (const r of list) {
        const k = r.bond && familyBlood(r.bond) ? id(r.name) : null;
        if (k && k !== FAM_YOU && !pinned.has(k)) told(k, r.bond);
    }
    for (const [k, bond] of pinned) told(k, bond);
    for (const k of new Set([...latest.keys(), ...pinned.keys()])) {
        const v = latest.get(k) || {};
        let tie = null, msgId = null;
        if (pinned.has(k)) tie = familyBond(pinned.get(k));
        else {
            const now = v.all && familyBond(v.all.bond);
            if (now && !marriageOrPet(now.as)) { tie = now; msgId = v.all.msgId; }       // blood: from every reply
            else if (v.live) { tie = familyBond(v.live.bond); msgId = v.live.msgId; }      // a marriage: only from a remembered one
        }
        if (tie) say(familyLink(k, tie.as, FAM_YOU, tie.word, 'bond', { prov: prov('bond', null, msgId) }), tie.weak ? FAM_RANK.weak : FAM_RANK.bond);
    }
    // the player's changes: a tie added wins over every source; a pair taken out stays out
    const ops = familyOps(x.st, (n) => see(n, 1));
    for (const [k, v] of ops) {
        if (v.add) byPair.set(k, { a: v.add.ai, as: v.add.as, b: v.add.bi, word: v.add.word || null, turned: !!v.add.turned, src: 'you', prov: prov('you', null, null), rank: FAM_RANK.you });
        else byPair.delete(k);
    }
    if (!names.has(FAM_YOU)) names.set(FAM_YOU, { name: x.userName || 'You', rank: 0 });
    for (const b of familyBirths(x.rep)) if (lockKey(b.name) !== FAM_YOU) see(b.name, 2);
    return { links: [...byPair.values()], blood: [...blood.values()].filter(l => !ops.has(familyPair(l.a, l.b))), names, cards, id };
}

// ── ages ──

/**
 * The numbers of a written age, in order: "1,200", "1.200" and "1 200" are one number. An ordinal is an age before "birthday",
 * "nameday" or "name day" ("her 16th birthday" is 16), and "in her 16th year" is 15; every other one ("17th century") is none.
 */
function familyNumbers(text) {
    const out = [];
    for (const m of text.matchAll(/\d{1,3}(?:[., \u00a0]\d{3}(?!\d))+|\d+/g)) {
        const end = m.index + m[0].length, after = text.slice(end), n = Number(m[0].replace(/\D/g, ''));
        const ordinal = after.match(/^\s*(?:st|nd|rd|th)\b/i);
        if (ordinal) {
            const rest = after.slice(ordinal[0].length);
            if (/^[\s-]*(?:birth|name)[\s-]?day/i.test(rest)) out.push({ n, at: m.index, end });
            else if (/^\s+year\b(?!\s+(?:of(?!\s+(?:life|age)\b)|at|as|in|with)\b)/i.test(rest) && /\bin\s+(?:her|his|their|its|my|your)\s+$/i.test(text.slice(0, m.index))) out.push({ n: n - 1, at: m.index, end });
        }
        else if (!/^[\s-]*centur/i.test(after)) out.push({ n, at: m.index, end });
    }
    return out;
}

/** The age a card's "Age:" line gives; `young` when it says they look under 18, whatever their years. */
function familyCardAge(facts) {
    const value = String((facts || []).find(f => f.label === 'Age')?.value || '');
    const nums = familyNumbers(value);
    if (!nums.length) return null;
    const looks = (x) => /\b(?:appears?|looks?|looking|body|physically|biologically)\b[^\d]{0,16}$/i.test(value.slice(0, x.at)) || /^\s*(?:in (?:appearance|body)|looking)\b/i.test(value.slice(x.end));
    return { age: nums[0].n, young: nums.some(x => x.n < 18 && looks(x)) };
}

/** Every age the lorebook entries give, in their order: [{ name, a: familyCardAge }]. */
const familyCardAges = (chatId) => charCards(chatId).flatMap(c => [c.facts, ...(c.moreAges || []).map(f => [f])].map(facts => ({ name: c.name, a: familyCardAge(facts) }))).filter(c => c.a);

/** The age a profile's words give, or null: not when something was ("since she was 8"), and not by how much somebody aged. */
function familyProfileAge(p) {
    const text = `${p.role || ''} | ${p.look || ''}`;
    for (const m of text.matchAll(/\b(\d{1,3}(?:[.,]\d{3})*)[\s-]*(?:years?|yrs?)[\s-]*old\b|\baged?\s*:?\s*(\d{1,3}(?:[.,]\d{3})*)(?![.,]?\d|(?:st|nd|rd|th)\b)/gi)) {
        const before = text.slice(0, m.index), after = text.slice(m.index + m[0].length);
        if (/\b(?:from|since|at|when|until|till)\s+(?:(?:he|she|they|i|you)\s+(?:was|were|turned)\s+)?(?:the\s+)?(?:age\s+(?:of\s+)?)?$/i.test(before)) continue;
        const span = m[2] !== undefined && /^aged/i.test(m[0]) && after.match(/^\s*(?:years?|yrs?)\b(?![\s-]*old)(.*)/i);
        if (span && (/(?:\b(?:has|have|had|having)|['\u2019](?:s|ve|d))\s+(?:\w+ly\s+)?$/i.test(before) || /^\s+(?:since|in|after|overnight|from|under|over)\b/i.test(span[1]))) continue;
        return Number((m[1] ?? m[2]).replace(/\D/g, ''));
    }
    return null;
}

/** The births of people who were in the story already before the reply that reports them. */
function familyKnownBefore(x, id, births) {
    const out = new Set();
    for (const b of births) {
        const key = id(b.name);
        for (const e of x.rep.all) {
            if (e.msg.id === b.msgId) break;
            if ([e.d.relations, e.d.characters, e.d.minds].some(list => Array.isArray(list) && list.some(r => r && typeof r.name === 'string' && id(r.name) === key))) { out.add(b); break; }
        }
    }
    return out;
}

/**
 * Who is how old, from the family's own sources, for those a source says something about: Map(person key -> { age, born, date, firm,
 * young }), the player apart (familyYou). In this order: the birth date and the clock; a forged card's age, counted on from its date
 * (its own lorebook entry is no second source: familyForged); the lorebook card; the profile. Somebody born in the story is `young` until the clock shows 18 full years, with no age on a HUD
 * without a date. A birth of somebody who was in the story already counts only when no other source gives an age, and the player may
 * lift it; a birth of somebody whose lorebook card gives 18 or more is none at all. A forged card saved at 18 or more does not stand
 * over an age under 18 that the story or a book gave after it was saved (Q98-6: familyLater). `firm`: the player's "not a minor" does not lift
 * it. It asks neither familyOf nor relKnow.
 */
function familyAges(x, id) {
    const out = new Map();
    const now = familyNow(x.rep);
    const years = (from) => (now !== null && Number.isFinite(from) ? Math.floor(Math.max(0, now - from) / FAM_YEAR) : 0);
    const put = (name, v) => {
        const k = id(name);
        if (k && k !== FAM_YOU && !out.has(k)) out.set(k, { born: null, date: null, firm: true, ...v, young: !!v.young || (v.age !== null && v.age < 18), name });
    };
    const { cards, own } = familyForged(x, familyCardAges(x.chatId));
    const grown = new Set(cards.filter(c => c.a.age >= 18 && !c.a.young).map(c => id(c.name)));
    const births = familyBirths(x.rep).filter(b => !grown.has(id(b.name))), known = familyKnownBefore(x, id, births);
    const birth = (b) => (b.at !== null && now !== null ? { age: years(b.at), born: b.at, date: b.date } : { age: null, date: b.date, young: true });
    for (const b of births) if (!known.has(b)) put(b.name, birth(b));
    const raised = [];                             // saved at 18 or more, by no birth date: [the card, its person]
    for (const c of Object.values(isPlainObject(x.st?.forge?.cards) ? x.st.forge.cards : {})) {
        if (!c || !c.name) continue;
        if (Number.isFinite(c.born)) put(c.name, now !== null ? { age: years(c.born), born: c.born } : { age: null, young: true });
        else if (Number.isFinite(c.age)) {
            const said = Math.min(c.age, ...own.filter(o => o.entryId === c.entryId).map(o => o.age));      // the player may have made the entry younger
            put(c.name, { age: said + years(c.clock) });
            if (c.age >= 18) raised.push([c, id(c.name), said]);
        }
    }
    for (const o of own) {                         // a forged entry this chat has no saved card of (a branch, a cleared state): when it was written is not known
        if (o.saved) continue;
        put(o.name, { age: o.age });
        if (o.age >= 18) raised.push([{ msgId: null, clock: null }, id(o.name), o.age]);
    }
    for (const c of cards) put(c.name, { age: c.a.age, young: c.a.young });
    // every profile, a carded person's too: an age the card does not give is still theirs, and one under a trigger key is that name's own
    for (const p of charFold(x.chatId, x.chat, x.st, { userName: x.userName, rep: x.rep, cards: [] }).profiles.values()) {
        const age = familyProfileAge(p);
        if (age !== null) put(p.name, { age, firm: false });
    }
    for (const b of births) if (known.has(b)) put(b.name, { ...birth(b), firm: false });
    for (const c of cards) {                       // looking under 18 on any card makes a minor, whatever gave the years
        const k = id(c.name), v = out.get(k);
        if (v && c.a.young) out.set(k, { ...v, young: true, firm: true });
    }
    for (const [c, k, said] of raised) {
        const v = out.get(k);
        if (!v || v.young || v.born !== null) continue;
        const ages = [said, ...cards.filter(o => id(o.name) === k).map(o => o.a.age)].filter(n => n < 18).map(age => ({ age, firm: true }));
        for (const b of births) if (id(b.name) === k && familyLater(x, c, b.msgId)) ages.push({ ...birth(b), firm: false });
        for (const age of familyProfileAges(x, id, k, c)) ages.push({ age, firm: false });
        const least = ages.filter(o => o.young || o.age < 18).sort((a, b) => (a.age ?? 0) - (b.age ?? 0))[0];
        if (least) out.set(k, { born: null, date: null, ...least, young: true, name: v.name });
    }
    return out;
}

const famOwnAges = new WeakMap();       // a lorebook entry of the Forge -> { text, card }
/**
 * The ages of the lorebook cards without what the Forge itself wrote: { cards, own: [{ entryId, name, age, saved }] }. Its entries are known
 * by their own mark, also where the chat knows nothing of them (Q98-14). The entry of a saved card repeats that card, so its age may only
 * make them younger, when the player changed it there.
 */
function familyForged(x, all) {
    const ids = new Set(Object.values(isPlainObject(x.st?.forge?.cards) ? x.st.forge.cards : {}).map(c => c && c.entryId).filter(Boolean));
    const cards = [...all], own = [];
    for (const e of getLorePool(x.chatId)) {
        if (!e.forged && !ids.has(String(e.id))) continue;
        let read = famOwnAges.get(e);
        if (!read || read.text !== e.content) famOwnAges.set(e, read = { text: e.content, card: charParseCard(e) });
        const a = read.card && familyCardAge(read.card.facts);
        if (!a) continue;
        own.push({ entryId: String(e.id), name: read.card.name, age: a.age, saved: ids.has(String(e.id)) });
        const at = cards.findIndex(c => gateKey(c.name) === read.card.key && c.a.age === a.age && c.a.young === a.young);     // a book of the bot may have them too
        if (at >= 0 && !a.young) cards.splice(at, 1);
    }
    return { cards, own };
}
/** Whether a reply came after a forged card was saved, by its place or else by the clock; when that cannot be told, it counts as later. */
function familyLater(x, c, msgId) {
    const at = (id) => x.rep.all.findIndex(e => e.msg.id === id), i = at(msgId), from = c.msgId ? at(c.msgId) : -1;
    if (i < 0) return true;
    if (from >= 0) return i >= from;
    const clock = x.rep.all[i].clock;
    return !(Number.isFinite(c.clock) && clock !== null && clock < c.clock);
}
/** The age a profile gave somebody last after a forged card was saved, as [age] or []: from the replies themselves, since the fold keeps the first words; the player's edit takes their place. */
function familyProfileAges(x, id, k, c) {
    const mine = isPlainObject(x.st?.chars) ? x.st.chars : {}, keyed = (v) => (isPlainObject(v) ? v : {});
    for (const [key, ed] of Object.entries(keyed(mine.profiles))) {
        const age = isPlainObject(ed) && id(ed.name || key) === k ? familyProfileAge(ed) : null;
        if (age !== null) return [age];
    }
    const cut = Math.max(-1, ...Object.entries(keyed(mine.forget)).filter(([key]) => id(key) === k).map(([, msg]) => x.rep.all.findIndex(e => e.msg.id === msg)));
    return x.rep.all.slice(cut + 1).filter(e => familyLater(x, c, e.msg.id)).flatMap(e => (Array.isArray(e.d.profiles) ? e.d.profiles : []))
        .filter(p => p && typeof p.name === 'string' && id(p.name) === k).map(familyProfileAge).filter(age => age !== null).slice(-1);
}

const famHudAges = new WeakMap();       // a parsed HUD -> the age it shows: asked of every reply at every build
function famHudAge(hud) {
    if (!hud) return null;
    if (!famHudAges.has(hud)) famHudAges.set(hud, hlAgeOf(hud));
    return famHudAges.get(hud);
}

/**
 * Whether the player is known to be under 18 at a reply (nothing: now), as (msgId) => boolean. The ages: the HUD's at that reply (the
 * last one it showed; before the first, the first), the persona's card, a forged card and the latest profile. A written age moves
 * with the story: a card's is as of the first reply and a profile's as of the reply that gave it, plus the years the HUD's age has
 * risen since. The lowest counts, except that a birth date on the clock that makes them 18 does away with the lower ones; looking
 * under 18 on a card counts whatever the years. No known age guards nothing. Whatever is true now is true of every earlier reply too.
 */
function familyYou(x, id) {
    const mine = (name) => typeof name === 'string' && !!name && id(name) === FAM_YOU;
    const written = [], profiles = [], forged = Object.values(isPlainObject(x.st?.forge?.cards) ? x.st.forge.cards : {}).filter(c => c && mine(c.name));
    let looks = false, grown = false;
    for (const c of familyCardAges(x.chatId)) {
        if (mine(c.name)) { written.push(c.a.age); looks = looks || c.a.young; grown = grown || (c.a.age >= 18 && !c.a.young); }
    }
    x.rep.all.forEach((e, i) => {
        for (const p of (Array.isArray(e.d.profiles) ? e.d.profiles : [])) {
            const age = p && mine(p.name) ? familyProfileAge(p) : null;
            if (age !== null) profiles.push({ i, age });
        }
    });
    const births = grown ? [] : familyBirths(x.rep).filter(b => mine(b.name));       // a card of 18 or more: no birth (Q97-18)
    const known = familyKnownBefore(x, id, births);
    const hud = x.rep.all.map(e => famHudAge(e.hud)), first = hud.find(a => a !== null) ?? null;
    let last = null, date = null;
    const ages = hud.map(a => { if (a !== null) last = a; return last ?? first; });
    const clocks = x.rep.all.map(e => { if (e.clock !== null && hmsClock(e.hud)?.dated) date = e.clock; return date; });
    const at = (i) => {
        const clock = i < 0 ? null : clocks[i];
        const list = forged.filter(c => !Number.isFinite(c.born) && Number.isFinite(c.age)).map(c => c.age + (clock !== null && Number.isFinite(c.clock) ? Math.floor(Math.max(0, clock - c.clock) / FAM_YEAR) : 0));
        const hudNow = i >= 0 ? ages[i] : null;
        const since = (j) => (hudNow !== null ? Math.max(0, hudNow - ages[j]) : 0);      // the years the HUD's age has risen since reply j
        const profile = [...profiles].reverse().find(p => p.i <= i) || profiles[0];
        for (const age of written) list.push(age + since(0));
        if (profile) list.push(profile.age + since(profile.i));
        if (hudNow !== null) list.push(hudNow);
        const adult = list.length > 0 && Math.min(...list) >= 18;
        // a birth of somebody who was in the story already is none when their age says they are grown
        const born = [...forged.filter(c => Number.isFinite(c.born)).map(c => c.born), ...births.filter(b => !(known.has(b) && adult)).map(b => b.at)];
        if (born.length) {
            const dated = born.filter(v => v !== null);
            if (dated.length < born.length || clock === null) return true;
            return looks || Math.floor(Math.max(0, clock - Math.max(...dated)) / FAM_YEAR) < 18;
        }
        return looks || (list.length > 0 && !adult);
    };
    const end = x.rep.all.length - 1, now = at(end), seen = new Map(x.rep.all.map((e, i) => [e.msg.id, i]));
    return (msgId) => now || (msgId !== undefined && seen.has(msgId) && at(seen.get(msgId)));
}

/** What a part of the backend without a living-world context knows about the chat. */
function familyCtx(chat, st, excludeId = null, rep = null) {
    const chatId = chatIdOf(chat);
    return { chatId, chat: chat || [], st, userName: userNameCache.get(chatId) || null, rep: rep || simReplies(chat, excludeId) };
}

/** The ids of everyone a known age makes a minor: { soft, firm } (sets); `soft` is what the player's "not a minor" lifts. */
function familyMinors(x, id) {
    const out = { soft: new Set(), firm: new Set() };
    for (const [k, v] of familyAges(x, id)) if (v.young) (v.firm ? out.firm : out.soft).add(k);
    return out;
}

// ── the guard ──

/**
 * Whether the tree knows two people (by name, "you" for the player) as family: parents and their children, brothers and sisters
 * (also by a shared parent), the line of grandparents, and toward you every relative, aunts, uncles, nieces and nephews. Never a
 * marriage and never a pet, and neither one takes the place of a parent, child or sibling tie any source states: only the player's
 * own change of that pair does. It answers the same both ways round.
 */
function familyKin(x) {
    const { links, blood, id } = familyGraph(x);
    const out = new Set();
    const add = (a, b) => { if (a !== b) out.add(familyPair(a, b)); };
    const parents = new Map(), children = new Map(), siblings = new Map();
    const into = (map, k, v) => { if (!map.has(k)) map.set(k, new Set()); map.get(k).add(v); };
    for (const l of [...links, ...blood]) {
        if (l.as === 'parent') { add(l.a, l.b); into(parents, l.b, l.a); into(children, l.a, l.b); }
        else if (l.as === 'sibling') { add(l.a, l.b); into(siblings, l.a, l.b); into(siblings, l.b, l.a); }
        else if (l.as === 'relative' && (l.a === FAM_YOU || l.b === FAM_YOU)) add(l.a, l.b);
    }
    for (const kids of children.values()) for (const a of kids) for (const b of kids) if (a !== b) { into(siblings, a, b); add(a, b); }
    const above = (k) => {                                   // every ancestor of k
        const seen = new Set(), todo = [k];
        while (todo.length) for (const p of parents.get(todo.pop()) || []) if (!seen.has(p)) { seen.add(p); todo.push(p); }
        return seen;
    };
    for (const k of parents.keys()) for (const a of above(k)) add(k, a);
    for (const a of [FAM_YOU, ...above(FAM_YOU)]) for (const s of siblings.get(a) || []) if (a !== FAM_YOU) add(FAM_YOU, s);       // aunts and uncles
    const below = [...(siblings.get(FAM_YOU) || [])];                                                                            // nieces and nephews
    const seen = new Set();
    while (below.length) for (const c of children.get(below.pop()) || []) if (!seen.has(c)) { seen.add(c); add(FAM_YOU, c); below.push(c); }
    return (a, b) => out.has(familyPair(id(a), id(b)));
}

// ── the tree, as the panel and the Forge read it ──

const FAM_SEX = [[/(mother|daughter|sister|wife|aunt|niece|mom|mum|mama)/, 'f'], [/(father|son|brother|husband|uncle|nephew|dad|papa)/, 'm']];
const familySexOf = (word) => (word ? (FAM_SEX.find(([re]) => re.test(word)) || [])[1] || null : null);
const familyAnd = (names) => (names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
/** The word of a link, when it describes `k` (the one the source was about). */
const familyWordFor = (l, k) => (l.word && (l.turned ? l.b : l.a) === k ? l.word : null);
/** What `k` is to the other end of a link: parent, child, spouse, sibling, pet, owner or relative. */
const familyTypeFor = (l, k) => (l.a === k ? l.as : l.as === 'parent' ? 'child' : l.as === 'pet' ? 'owner' : l.as);

/** The graph around the player: distances, the tie each person hangs on, the generations of the tree. */
function familyWalk(links) {
    const edges = new Map();                                 // id -> [{ to, link, type }]: type = what `to` is to id
    const join = (from, to, link, type, derived = false) => { if (!edges.has(from)) edges.set(from, []); edges.get(from).push({ to, link, type, derived }); };
    for (const l of links) { join(l.a, l.b, l, familyTypeFor(l, l.b)); join(l.b, l.a, l, familyTypeFor(l, l.a)); }
    // brothers and sisters by a shared parent: no link of their own, the child's link to that parent stands for it
    const kids = new Map();
    for (const l of links) if (l.as === 'parent') { if (!kids.has(l.a)) kids.set(l.a, []); kids.get(l.a).push(l); }
    for (const list of kids.values()) for (const p of list) for (const q of list) {
        if (p.b !== q.b && !(edges.get(p.b) || []).some(e => e.to === q.b)) join(p.b, q.b, q, 'sibling', true);
    }
    const dist = new Map([[FAM_YOU, 0]]), via = new Map(), order = [FAM_YOU];
    for (let i = 0; i < order.length; i++) for (const e of edges.get(order[i]) || []) {
        if (dist.has(e.to)) continue;
        dist.set(e.to, dist.get(order[i]) + 1);
        via.set(e.to, { from: order[i], link: e.link, type: e.type, derived: e.derived });
        order.push(e.to);
    }
    // generations: along parents, spouses, brothers and sisters only; anyone else has no known place
    const gen = new Map([[FAM_YOU, 0]]), placed = [FAM_YOU];
    for (let i = 0; i < placed.length; i++) for (const e of edges.get(placed[i]) || []) {
        if (gen.has(e.to) || !['parent', 'child', 'spouse', 'sibling'].includes(e.type)) continue;
        gen.set(e.to, gen.get(placed[i]) + (e.type === 'parent' ? -1 : e.type === 'child' ? 1 : 0));
        placed.push(e.to);
    }
    return { edges, dist, via, order, gen };
}

/** What `k` is to the player: { text, word }. `text` is the finished words of strings.md §4, without the age. */
function familyRelation(k, W, name, sex) {
    const word = (l) => familyWordFor(l, k);
    const direct = (W.edges.get(FAM_YOU) || []).find(e => e.to === k && (e.link.a === FAM_YOU || e.link.b === FAM_YOU));
    if (direct) {
        const w = word(direct.link);
        const bare = { parent: 'your parent', child: 'your child', spouse: 'your spouse', sibling: 'your sibling', pet: 'your pet' }[direct.type];
        return { text: w ? `your ${w}` : bare || 'a relative', word: w };
    }
    const step = W.via.get(k);
    if (!step) return { text: 'a relative', word: null };
    const s = sex.get(k), path = [step.type];
    for (let at = step.from; at !== FAM_YOU; at = W.via.get(at).from) path.unshift(W.via.get(at).type);
    const kin = { 'parent parent': ['grandparent', 'grandmother', 'grandfather'], 'child child': ['grandchild', 'granddaughter', 'grandson'], sibling: ['sibling', 'sister', 'brother'],
        'parent sibling': [null, 'aunt', 'uncle'], 'sibling child': [null, 'niece', 'nephew'] }[path.join(' ')];
    const own = kin && (s === 'f' ? kin[1] : s === 'm' ? kin[2] : kin[0]);
    if (own) return { text: `your ${own}`, word: s ? own : null };
    const w = step.derived ? null : word(step.link), of = name(step.from);     // the word of a shared parent's link says son, not brother
    const what = w || (step.type === 'sibling' && s ? (s === 'f' ? 'sister' : 'brother') : null);
    if (what) return { text: `${of}’s ${what}`, word: what };
    return { text: ['parent', 'child', 'spouse', 'sibling', 'pet'].includes(step.type) ? `${of}’s ${step.type}` : 'a relative', word: null };
}

const familyDaysOld = (days) => `${days} day${days === 1 ? '' : 's'} old`;
/** `hms.family`: { people, links, others, out } (contract-draft §3). task 98 reads it. */
function familyOf(x) {
    const G = familyGraph(x);
    const id = G.id;
    const name = (k) => (k === FAM_YOU ? 'you' : G.names.get(k)?.name || k);
    const K = relKnow(x.chat, x.st, x.excludeId || null, null, x.rep);
    // nobody under 18 is shown married: the link itself goes, whatever source gave it
    const all = G.links.filter(l => !(l.as === 'spouse' && (K.minor(name(l.a)) || K.minor(name(l.b)))));
    const W = familyWalk(all);
    const links = all.filter(l => W.dist.has(l.a) && W.dist.has(l.b));
    const ages = familyAges(x, id);
    const now = familyNow(x.rep);

    const sex = new Map(), pets = new Set(), deadTie = new Set();
    for (const l of G.links) {
        const k = l.turned ? l.b : l.a, s = familySexOf(l.word);
        if (s && !sex.has(k)) sex.set(k, s);
        if (l.as === 'pet') pets.add(l.a);
        if (l.dead) deadTie.add(l.turned ? l.b : l.a);
    }
    // the word a relative is derived from: "daughter" of your parents makes a sister
    const statuses = npcStCfg().on ? npcStatusFold(x.chat, x.st).people : new Map();
    const dead = new Set([...deadTie, ...[...statuses.values()].filter(p => p.list.some(s => s.key === 'dead')).map(p => id(p.name))]);
    for (const c of G.cards) if (c.facts.some(f => f.label === 'Status' && /\b(dead|deceased)\b/i.test(f.value))) dead.add(id(c.name));

    // anyone who has a card, a profile or a place in a reply; the others are only a name and a relation
    const known = new Set(G.cards.map(c => id(c.name)));
    for (const e of x.rep.all) for (const list of [e.d.relations, e.d.characters, e.d.minds, e.d.profiles]) for (const r of (Array.isArray(list) ? list : [])) if (r && typeof r.name === 'string') known.add(id(r.name));
    for (const c of Object.values(isPlainObject(x.st?.forge?.cards) ? x.st.forge.cards : {})) if (c && c.name) known.add(id(c.name));
    const avatars = settings.enableAvatars && isPlainObject(settings.npcAvatars) ? settings.npcAvatars : {};

    // the tree by distance from you, a husband or wife beside their partner
    const order = [];
    for (const k of W.order) {
        if (order.includes(k)) continue;
        order.push(k);
        for (const e of W.edges.get(k) || []) if (e.type === 'spouse' && !order.includes(e.to) && W.gen.get(e.to) === W.gen.get(k)) order.push(e.to);
    }
    const inTree = (k) => W.gen.has(k) && !pets.has(k);
    const parentsOf = (k) => links.filter(l => l.as === 'parent' && l.b === k && inTree(l.a)).map(l => l.a);
    const childrenOf = (k) => links.filter(l => l.as === 'parent' && l.a === k && inTree(l.b)).map(l => l.b);
    const spousesOf = (k) => links.filter(l => l.as === 'spouse' && (l.a === k || l.b === k)).map(l => (l.a === k ? l.b : l.a));
    const cameFrom = (l) => ({ you: ['you', 'src-you'], story: [l.prov?.reply ? `the story, reply ${l.prov.reply}` : 'the story', 'src-story'],
        lore: [`the lorebook entry “${l.prov?.title || ''}”`, 'src-lore'], bond: ['the bond on their card', 'src-story'] }[l.src]);

    const people = order.map(k => {
        const you = k === FAM_YOU, pet = pets.has(k);
        const rel = you ? { text: 'you', word: null } : familyRelation(k, W, name, sex);
        // the tie this person hangs on: their own link to you, else the one the walk came by
        const tie = you ? null : ((W.edges.get(FAM_YOU) || []).find(e => e.to === k && (e.link.a === FAM_YOU || e.link.b === FAM_YOU)) || W.via.get(k))?.link || null;
        const a = ages.get(k);
        const born = a ? a.born : null;
        const age = a ? a.age : null;
        const date = a ? a.date : null;
        const young = born !== null && date && age !== null && age < 1;
        const days = born !== null && now !== null ? Math.floor(Math.max(0, now - born) / 1440) : null;
        const up = parentsOf(k), down = childrenOf(k), wed = spousesOf(k);
        // the second line of the narrow tree: how they hang on the others, where the relation to you does not say it already
        let of = null;
        if (inTree(k) && !down.includes(FAM_YOU)) {
            const elder = W.gen.get(k) < 0, into = wed.filter(q => parentsOf(q).length);
            if (up.length && !(elder && down.length)) of = `child of ${familyAnd(up.map(name))}`;
            else if (you || wed.includes(FAM_YOU)) of = null;
            else if (down.length && (elder || !into.length)) {
                const l = links.find(q => q.as === 'parent' && q.a === k && familyWordFor(q, k));
                of = `${l ? l.word : 'parent'} of ${familyAnd(down.map(name))}`;
            } else if (wed.length) of = `married to ${familyAnd((into.length ? into : wed).map(name))}`;
        }
        const owners = links.filter(l => l.as === 'pet' && l.a === k).map(l => l.b);
        const rows = [];
        if (date && born !== null) rows.push(['Born', young && days > 0 ? `${date} (${familyDaysOld(days)})` : date, '']);
        if (up.length) rows.push(['Child of', familyAnd(up.map(name)), '']);
        if (down.length) rows.push(['Parent of', familyAnd(down.map(name)), '']);
        if (wed.length) rows.push(['Married to', familyAnd(wed.map(name)), '']);
        if (owners.length) rows.push(['Belongs to', familyAnd(owners.map(name)), '']);
        if (tie && cameFrom(tie)) rows.push(['Came from', ...cameFrom(tie)]);
        const spelled = G.names.get(k)?.name;
        return {
            id: k, name: you ? x.userName || 'You' : spelled || k, you, pet,
            rel: young ? `${rel.text}, born ${date}` : age ? `${rel.text}, ${age}` : rel.text,
            word: rel.word, of, sex: sex.get(k) || familySexOf(rel.word),
            gen: W.gen.has(k) ? W.gen.get(k) : familyGuessGen(k, W, rel.word),
            dead: dead.has(k), minor: !you && K.minor(spelled || k), age, born,
            newborn: young && days > 0 ? familyDaysOld(days) : null,
            bare: !you && !known.has(k),
            pic: you ? null : avatars[lockKey(spelled || k)]?.url || null,
            src: tie ? tie.src : null,
            prov: tie ? { ...tie.prov, a: tie.a, as: tie.as, b: tie.b, word: tie.word, turned: tie.turned } : null,
            rows
        };
    });
    const out = [];
    for (const v of familyOps(x.st, id).values()) if (!v.add && v.cut) out.push({ a: v.cut.a, as: v.cut.as, b: v.cut.b, word: v.cut.word || null, at: v.cut.at, ...(v.cut.who ? { who: v.cut.who } : {}), ...(v.cut.turned ? { turned: true } : {}) });
    return {
        people,
        links: links.map(l => ({ a: l.a, as: l.as, b: l.b, word: l.word, src: l.src })),
        others: people.filter(p => !p.pet && !W.gen.has(p.id)).map(p => p.id),
        out
    };
}

/** A generation for someone with no known place (a pet: their owner's), from the word for them. */
function familyGuessGen(k, W, word) {
    const step = W.via.get(k);
    if (!step) return 0;
    const base = W.gen.get(step.from) ?? 0;
    if (step.type === 'pet') return base;
    if (/great[\s-]*grand/.test(word || '')) return base + (/(mother|father|parent|aunt|uncle)/.test(word) ? -3 : 3);
    if (/grand/.test(word || '')) return base + (/(mother|father|parent|ma|pa)\b/.test(word) ? -2 : 2);
    if (/(aunt|uncle|guardian)/.test(word || '')) return base - 1;
    if (/(niece|nephew|ward)/.test(word || '')) return base + 1;
    return base;
}

const FAM_LINES = 4;
/**
 * The lines of blood, for the colours of the tree: { of: id -> 1 to 4, names: [{ line, of }] }. Line 1 is the player's, the next are
 * those of whoever they are married to, then the biggest of the others. Somebody's line goes up to the oldest known and then down to all
 * they are the forebears of, so a child of two lines is in the first of them. Nobody of a line of one is in it, but the player's own
 * partners are. `names` has the lines of two and more.
 */
function familyLines(people, links) {
    const near = (as, from, to) => (k) => links.filter(l => l.as === as && l[from] === k).map(l => l[to]);
    const up = near('parent', 'b', 'a'), down = near('parent', 'a', 'b'), beside = (k) => [...near('sibling', 'a', 'b')(k), ...near('sibling', 'b', 'a')(k)];
    const spread = (from, ...steps) => { const all = new Set(from); for (const k of all) for (const step of steps) for (const o of step(k)) all.add(o); return all; };
    const placed = new Set(people.filter(p => !p.pet).map(p => p.id)), of = new Map(), names = [];
    const take = (root, alone) => {
        const line = [...spread(spread([root], up, beside), down)].filter(k => placed.has(k) && !of.has(k));
        if (names.length >= FAM_LINES || !line.includes(root) || (line.length < 2 && !alone)) return;
        names.push({ line: names.length + 1, of: root, size: line.length });
        for (const k of line) of.set(k, names.length);
    };
    take(FAM_YOU, true);
    for (const l of links) if (l.as === 'spouse' && (l.a === FAM_YOU || l.b === FAM_YOU)) take(l.a === FAM_YOU ? l.b : l.a, true);
    const rest = people.map(p => p.id).filter(k => placed.has(k) && !of.has(k)).map(k => ({ k, n: [...spread(spread([k], up, beside), down)].filter(o => placed.has(o) && !of.has(o)).length }));
    for (const { k } of rest.sort((a, b) => b.n - a.n)) if (!of.has(k)) take(k, false);
    return { of, names: names.filter(l => l.size > 1).map(({ line, of }) => ({ line, of })) };
}

/** What the HUD says of the player, for their own portrait: { age, sex }. */
function familyMe(rep) {
    const huds = rep.all.map(e => e.hud).filter(Boolean), sex = hlFigureOf(huds, hlCfg());
    let age = null;
    for (let i = huds.length - 1; i >= 0 && age === null; i--) age = famHudAge(huds[i]);
    return { age, sex: sex.src ? (sex.figure === 'female' ? 'f' : 'm') : null };
}

/** The tree as the panel draws it: with each one's line of blood, and the player's own age and sex. */
function familyPanel(x) {
    const F = familyOf(x), lines = familyLines(F.people, F.links), me = familyMe(x.rep);
    return { ...F, people: F.people.map(p => ({ ...p, ...(p.you ? me : {}), line: lines.of.get(p.id) || 0 })), lines: lines.names };
}

// ── the player's hand ──

/** living_edit for the family: add, change, cut (takes `who` out of the tree) and restore. */
function familyEdit(p, x) {
    const G = familyGraph(x);
    const id = G.id;
    const clip = (v) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
    const stored = (n) => (id(n) === FAM_YOU ? FAM_YOU : G.names.get(id(n))?.name || clip(n));
    /** The ops of one tie between two names, or null when it is no tie. */
    const tie = (v) => {
        const a = clip(v && v.a), b = clip(v && v.b), as = String((v && v.as) || '');
        if (!a || !b || !FAM_AS.includes(as) || !id(a) || !id(b) || id.strict(a) === id.strict(b)) return null;
        const two = id(a) === id(b);               // one person by a trigger key alone: a tie between the two says they are not
        const l = familyLink(two ? a : stored(a), as, two ? b : stored(b), partyText(v.word, 24), 'you');
        return { a: l.a, as: l.as, b: l.b, word: l.word, ...(l.turned || v.turned ? { turned: true } : {}) };
    };
    const ops = () => (Array.isArray(x.st.family?.ops) ? x.st.family.ops : []);
    const pairOf = (o) => familyPair(id(o.a), id(o.b));
    const linkOf = (t) => G.links.find(l => familyPair(l.a, l.b) === pairOf(t));
    const same = (l, t) => l && l.as === t.as && (l.as === 'sibling' || l.as === 'spouse' || l.as === 'relative' ? true : l.a === id(t.a));

    if (p.op === 'add' || p.op === 'change') {
        const next = tie(p);
        if (!next) return false;
        const had = linkOf(next);
        const was = p.op === 'change' ? tie(p.was) : null;
        if (!was && same(had, next) && (had.word || null) === (next.word || had.word || null)) {
            const person = id(p.a), found = familyOf(x).people.find(q => q.id === person);
            if (found) toast.info(`${found.name} is already there as ${found.rel}.`);
            return false;
        }
        if (was && pairOf(was) !== pairOf(next)) livingOp(x.st, 'family', { op: 'cut', ...was }, FAM_OPS_MAX);
        livingOp(x.st, 'family', { op: 'add', ...next }, FAM_OPS_MAX);
        return true;
    }
    if (p.op === 'cut') {
        const first = tie(p);
        if (!first) return false;
        const cuts = [first];
        // taking a person out: every tie that holds them in the tree, not the ties of those further out
        const who = p.who ? id(clip(p.who)) : null;
        if (who && who !== FAM_YOU) {
            const W = familyWalk(G.links);
            for (const l of G.links) {
                const other = l.a === who ? l.b : l.b === who ? l.a : null;
                if (!other || familyPair(l.a, l.b) === pairOf(first) || !(W.dist.get(other) <= W.dist.get(who))) continue;
                cuts.push({ a: stored(l.a === FAM_YOU ? FAM_YOU : G.names.get(l.a)?.name || l.a), as: l.as, b: stored(l.b === FAM_YOU ? FAM_YOU : G.names.get(l.b)?.name || l.b), word: l.word, ...(l.turned ? { turned: true } : {}) });
            }
        }
        const at = Date.now();                   // one press, one time: "Put back" brings them all back together
        if (!isPlainObject(x.st.family)) x.st.family = {};
        const gone = who && who !== FAM_YOU ? { who: G.names.get(who)?.name || clip(p.who) } : {};
        x.st.family.ops = [...ops(), ...cuts.map(c => ({ op: 'cut', ...c, ...gone, at }))].slice(-FAM_OPS_MAX);
        return true;
    }
    if (p.op === 'restore') {
        const t = tie(p);
        if (!t) return false;
        const times = new Set(ops().filter(o => o.op === 'cut' && pairOf(o) === pairOf(t)).map(o => o.at));
        const next = ops().filter(o => !(o.op === 'cut' && times.has(o.at)));
        if (next.length === ops().length) return false;
        x.st.family.ops = next;
        return true;
    }
    return false;
}

// ── the part ──

const FAM_JSON = '"kin": [{"who": "name", "as": "parent|child|spouse|sibling|pet|relative", "to": "you|a name", "word": "or null", "born": false}]';
const familyRule = (u) => `"kin": a family tie, a marriage or a pet that this reply shows for the first time: "who" is the "as" of "to", by the names the story uses ("you" is ${u}). "word": the story's own word when it says more (aunt, stepfather, warhorse). "born": true only when the birth itself happens in this reply. Never guess a tie from a surname or a nickname. Nothing new: [].`;

// The test zone: each world's family grows over the scripted turns. "word" as the story would give it.
const famTie = (who, as, to, word = null) => ({ who, as, to, word, born: false });
const famDemo = (...ties) => ({ 0: { kin: ties.slice(0, 1) }, 1: { kin: ties.slice(1) } });
const FAMILY_DEMO = {
    rezero: famDemo(famTie('Patrasche', 'pet', 'you', 'ground dragon'), famTie('Ram', 'sibling', 'Rem', 'sister')),
    overlord: famDemo(famTie('Nemu', 'sibling', 'Enri', 'sister'), famTie('Hamsuke', 'pet', 'you')),
    cote: famDemo(famTie('Horikita Manabu', 'sibling', 'Horikita', 'brother'), famTie('Matsuo', 'relative', 'you', 'guardian')),
    mushoku: famDemo(famTie('Zenith', 'parent', 'you', 'mother'), famTie('Paul', 'parent', 'you', 'father')),
    undertale: famDemo(famTie('Toriel', 'parent', 'you', 'adoptive mother'), famTie('Papyrus', 'sibling', 'Sans', 'brother')),
    darksouls: famDemo(famTie('Gwynevere', 'sibling', 'Gwyndolin', 'sister')),
    skyrim: famDemo(famTie('Lydia', 'relative', 'you', 'cousin'), famTie('Shadowmere', 'pet', 'you', 'horse')),
    potter: famDemo(famTie('Hedwig', 'pet', 'you', 'owl'), famTie('Petunia', 'relative', 'you', 'aunt')),
    tensura: famDemo(famTie('Hayate', 'pet', 'you', 'direwolf'), famTie('Rigur', 'child', 'Rigurd', 'son')),
    scp: famDemo(famTie('Solveig', 'sibling', 'you', 'sister'))
};

livingPart({
    id: 'family',
    on: familyOn,
    keys: ['kin'],
    order: 2.5,
    request: (x) => ({ json: FAM_JSON, rules: familyRule(x.userName || 'the player') }),
    read: { kin: familyKinRead },
    panel: (x) => ({ family: familyPanel(x) }),
    edit: familyEdit,
    diag: (x) => {
        const F = familyOf(x);
        return { people: F.people.length, links: F.links.length, takenOut: F.out.length, ops: Array.isArray(x.st?.family?.ops) ? x.st.family.ops.length : 0 };
    },
    demo: FAMILY_DEMO
});
