// ───────────────────────────── Characters (the card and the story) ─────────────────────────────
// One place for what is tracked about a person. From their character card (Creation Kit): who has one, its
// sections, the phases it tags content to — read by the extension, at no token cost. From the story: a short,
// stable profile for someone who has no card (look, voice, manner), written once by the model and kept here, so
// a shopkeeper met in chapter one is the same shopkeeper in chapter nine. Feelings, agendas, knowledge and gates
// live in their own modules; this joins them on a person's card in the panel.

const CHAR_STATE_HEAD = '[RPG Companion — people]';
const CHAR_FIELDS = { role: 80, look: 220, voice: 160, persona: 140, secret: 140 };
const CHAR_FACT_RE = /^[ \t>*-]*\**(Age|Gender|Sex|Pronouns|Occupation|Role|Class|Year|Race|Species|Height|Affiliation|House|Title|Rank|Birthday|Nationality|Status)\**[ \t]*:[ \t]*\**[ \t]*(.+)$/i;
const CHAR_SECTIONS = ['SEALED KNOWLEDGE', 'DAY ONE GATE', 'ARC EVOLUTION', 'LEARNED WORDS', 'GROWING UP', 'DEFAULT PATH', 'SIGNATURE TELL', 'SPEECH STYLE', 'ABILITIES', 'SPELLBOOK', 'VESSEL'];
const charCardCache = new Map();      // chatId -> { sig, cards }

function charCfg(cfg) {
    const c = ((cfg || hmsCfg()).characters) || {};
    return { profiles: c.profiles !== false, tell: c.tell !== false };
}

/** One lorebook entry as a character card: its name, its aliases, the facts and sections it carries. */
function charParseCard(entry) {
    const content = String((entry && entry.content) || '');
    const bi = content.search(/^[ \t>*#-]*\[BASIC INFO\]/im);
    const gated = /gated progression/i.test(content);
    if (bi < 0 && !gated) return null;
    const head = content.slice(Math.max(0, bi), Math.max(0, bi) + 1800);
    const nm = (bi >= 0 ? head : content.slice(0, 1800)).match(/^[ \t]*Name[ \t]*:[ \t]*([^\n]+)$/m);
    const tidy = (s) => String(s || '').replace(/\([^)]*\)/g, ' ').replace(/[*_`"“”]+/g, '').replace(/\s+/g, ' ').trim();
    let name = tidy(nm ? nm[1] : '');
    if (!name || name.length > 60) name = tidy(entry.name || entry.comment || (entry.key || [])[0] || '');
    const key = gateKey(name);
    if (!name || !key) return null;
    const facts = [];
    const headLines = bi >= 0 ? head.split('\n').slice(1, 40) : [];
    for (let li = 0; li < headLines.length; li++) {
        let raw = headLines[li];
        if (/^[ \t>*#-]*\[[A-Z]/.test(raw) && !/BASIC INFO/i.test(raw)) break;      // the next section
        // "Age: Multi-axis." with "- Chronological / physical — 18." on the line below (Ayanokōji)
        if (/^[ \t>*-]*\**Age\**[ \t]*:[ \t]*[^\d\n]*$/i.test(raw)) {
            const below = headLines.slice(li + 1, li + 5).map(x => x.match(/^[ \t]*[-*•]\s*[^\n]*?\b(?:chronological|physical|actual|real|true|body)\b[^\n\d]*?(\d{1,3})\b/i)).find(Boolean);
            if (below) raw = `Age: ${below[1]} (${raw.replace(/^[^:]*:\s*/, '').replace(/[.*]+$/, '').trim() || 'see the card'})`;
        }
        const m = raw.match(CHAR_FACT_RE);
        if (m && facts.length < 5 && !facts.some(f => f.label.toLowerCase() === m[1].toLowerCase())) facts.push({ label: m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase(), value: gateClip(m[2].replace(/[*_`]+/g, ''), 60) });
    }
    const sections = [];
    // the opening gate goes by other names too: [YEAR ONE GATE — …] (Arisu), [APRIL GATE — …] (Tsubasa)
    for (const m of content.matchAll(/^[ \t>*#-]*\[([A-Z][A-Z /'’—–-]{2,60})\]/gm)) { const s = CHAR_SECTIONS.find(k => m[1].startsWith(k)) || (/^[A-Z ]{0,30}\bGATE\b/.test(m[1]) && !/PROGRESSION|GATED/.test(m[1]) ? 'DAY ONE GATE' : null); if (s && !sections.includes(s)) sections.push(s); }
    const block = gated ? (content.match(GATE_HEAD_RE) || [])[1] || null : null;
    return { key, name, aliases: [...new Set([name, ...(Array.isArray(entry.key) ? entry.key : [])].map(gateKey).filter(k => k && k.length <= 48 && !/[\\/^$|]/.test(k)))], entryId: String(entry.id || ''),
        facts, sections, tags: gatePhaseTags(content), gated, block: block ? block.trim() : null };
}

/** The chat's lorebook pool with a signature (entry count and total size) that changes when a lorebook does; null when it is empty. */
function lorePoolView(chatId) {
    const p = chatId ? lorePool.get(chatId) : null;
    if (!p || !Array.isArray(p.entries) || !p.entries.length) return null;
    let size = 0;
    for (const e of p.entries) size += (e.content || '').length;
    return { p, sig: `${p.entries.length}:${size}` };
}

/** Every character card in the chat's lorebooks. */
function charCards(chatId) {
    const pool = lorePoolView(chatId);
    if (!pool) return [];
    const { p, sig } = pool;
    const c = charCardCache.get(chatId);
    if (c && c.sig === sig) return c.cards;
    const cards = [];
    for (const e of p.entries) {
        if (!e || typeof e.content !== 'string' || e.content.length < 200 || !/\[BASIC INFO\]|gated progression/i.test(e.content)) continue;
        let card = null;
        try { card = charParseCard(e); } catch (err) { logW(`[RPG Companion HMS] Could not read a character card: ${err?.message || err}`); }
        if (card && !cards.some(x => x.key === card.key)) cards.push(card);
    }
    charCardCache.set(chatId, { sig, cards });
    while (charCardCache.size > LORE_POOL_MAX_CHATS) charCardCache.delete(charCardCache.keys().next().value);
    return cards;
}

function charProfilesNormalize(list) {
    if (!Array.isArray(list)) return null;
    const out = [];
    for (const e of list) {
        if (!isPlainObject(e)) continue;
        const name = partyText(e.name, 60);
        if (!name) continue;
        const r = { name };
        for (const [f, max] of Object.entries(CHAR_FIELDS)) r[f] = partyText(e[f], max);
        if (!r.look && !r.voice && !r.persona && !r.role) continue;
        out.push(r);
        if (out.length >= 4) break;
    }
    return out;
}

/**
 * The profiles the story has written, one per person: the first words stand (that is the point of keeping them),
 * a later report only fills what was left empty, and the player's own edits come last.
 */
function charFold(chatId, chat, st, opt = {}) {
    const cards = charCards(chatId);
    const you = simYouKeys(opt.userName || null);
    const profiles = new Map();
    const rep = opt.rep || simReplies(chat, opt.excludeId || null);
    const mine = isPlainObject(st && st.chars) ? st.chars : {};
    const forget = isPlainObject(mine.forget) ? mine.forget : {};
    // a profile the player forgot: what the story wrote up to that reply no longer counts, what it writes later does
    const cut = new Map(Object.entries(forget).map(([k, at]) => [k, rep.all.findIndex(e => e.msg.id === at)]));
    rep.all.forEach((e, i) => {
        for (const r of (Array.isArray(e.d.profiles) ? e.d.profiles : [])) {
            if (!r || typeof r.name !== 'string' || !r.name.trim()) continue;
            const key = gateKey(r.name);
            if (!key || you.has(key) || you.has(lockKey(r.name)) || gateCardFor(cards, r.name)) continue;      // a card is its own profile
            if (cut.has(key) && i <= cut.get(key)) continue;
            let p = profiles.get(key);
            if (!p) { p = { key, name: r.name, turn: i, msgId: e.msg.id }; profiles.set(key, p); }
            for (const f of Object.keys(CHAR_FIELDS)) if (!p[f] && r[f]) p[f] = r[f];
        }
    });
    const edits = isPlainObject(mine.profiles) ? mine.profiles : {};
    for (const [key, ed] of Object.entries(edits)) {
        if (!isPlainObject(ed)) continue;
        let p = profiles.get(key);
        if (!p) { if (!ed.name) continue; p = { key, name: ed.name, turn: -1, msgId: null }; profiles.set(key, p); }
        for (const f of Object.keys(CHAR_FIELDS)) if (typeof ed[f] === 'string') { p[f] = ed[f] || null; p.byYou = true; }
    }
    return { cards, profiles, rep, you };
}

/** The people around: in the latest reply, or named in the newest messages. */
function charAround(fold, chat) {
    const names = [];
    const latest = fold.rep.live.length ? fold.rep.live[fold.rep.live.length - 1] : null;
    if (latest) for (const k of ['characters', 'relations', 'minds', 'profiles']) for (const x of (Array.isArray(latest.d[k]) ? latest.d[k] : [])) if (x && x.name && !names.some(n => gateKey(n) === gateKey(x.name))) names.push(String(x.name));
    // someone the reply reports but never shows (a mind or an agenda for a person far away) is not around
    let gone = new Map();
    try { gone = sceneAway(chat); } catch { gone = new Map(); }
    return names.filter(n => { const k = gateKey(n); return k && !fold.you.has(k) && !fold.you.has(lockKey(n)) && !gone.has(lockKey(n)); });
}

/** Who has neither a card nor a profile yet. */
function charNeed(fold, chat) {
    return charAround(fold, chat).filter(n => !gateCardFor(fold.cards, n) && !fold.profiles.has(gateKey(n))).slice(0, 3);
}

function charRequest(fold, chat, userName) {
    if (!charCfg().profiles || !fold) return null;
    const need = charNeed(fold, chat);
    if (!need.length) return null;            // asked only while someone around has neither a card nor a profile
    const known = [...fold.profiles.values()].map(p => p.name).slice(-20);
    const json = '"profiles": [{"name": "…", "role": "who they are here", "look": "face | hair | eyes | build | marks | one worn thing", "voice": "how they talk, and one phrase of theirs", "persona": "lead trait | counter trait | in company | what annoys them", "secret": "one small true thing they keep to themselves"}]';
    let rules = `"profiles": a short, lasting profile for a person of this story who has no character card and no profile yet: now ${need.join(', ')}, and anyone else new in this reply who will matter again. Write it once, from what the story showed and in keeping with the world; it is kept and handed back so they stay the same person. Never for ${userName || 'the player'}, never for someone who has a character card (the card is their profile), never twice. [] when nobody needs one.`;
    if (known.length) rules += ` Already kept: ${known.join(', ')}.`;
    return { json, rules };
}

/** Handed back before a reply: the people around who have no card, as the story first drew them. */
function charStateText(fold, chat, userName) {
    if (!fold || !fold.profiles.size || !charCfg().tell) return '';
    const around = new Set(charAround(fold, chat).map(gateKey));
    const recent = ` ${String((chat || []).slice(-3).map(m => textOf(m.content)).join('\n')).normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase().replace(/[^\p{L}\p{N}'’]+/gu, ' ')} `;
    const pick = [...fold.profiles.values()].filter(p => around.has(p.key) || recent.includes(` ${p.key} `) || gateWords(p.key).some(w => w.length >= 4 && recent.includes(` ${w} `))).slice(0, 6);
    if (!pick.length) return '';
    const line = (p) => `• ${p.name}${p.role ? ` (${p.role})` : ''} — ${[p.look ? `looks: ${p.look}` : null, p.voice ? `voice: ${p.voice}` : null, p.persona ? `manner: ${p.persona}` : null, p.secret ? `keeps to themselves: ${p.secret}` : null].filter(Boolean).join('; ')}.`;
    return `${CHAR_STATE_HEAD}\nPeople of this story who have no character card, as the story first drew them, kept by the extension. Keep each the same person: same look, voice and manner. It is memory, not a rule; what they keep to themselves is for you, never for the page unless they choose to say it.\n${pick.map(line).join('\n')}`;
}

/** The panel: every card in the books and every profile the story wrote. */
function charPanel(chatId, chat, st, userName = null, rep = null) {
    const fold = charFold(chatId, chat, st, { userName, rep });
    if (!fold.cards.length && !fold.profiles.size) return null;
    const around = new Set(charAround(fold, chat).map(gateKey));
    const people = [];
    for (const c of fold.cards) people.push({ key: c.key, name: c.name, names: c.aliases, carded: true, facts: c.facts, sections: c.sections, tags: c.tags, gated: c.gated, block: c.block, profile: null });
    for (const p of fold.profiles.values()) people.push({ key: p.key, name: p.name, names: [p.key], carded: false, present: around.has(p.key),
        profile: { role: p.role || null, look: p.look || null, voice: p.voice || null, persona: p.persona || null, secret: p.secret || null, byYou: !!p.byYou } });
    return { cards: fold.cards.length, profiles: fold.profiles.size, need: charCfg().profiles ? charNeed(fold, chat) : [], people, cfg: charCfg() };
}

/** The player's hand on a profile: change a field, forget it (the story writes a new one), undo. */
async function charEdit(chatId, p) {
    const st = await getChatState(chatId);
    if (!isPlainObject(st.chars)) st.chars = {};
    const c = st.chars;
    if (!isPlainObject(c.profiles)) c.profiles = {};
    if (!isPlainObject(c.forget)) c.forget = {};
    const key = gateKey(p.key || p.name);
    if (p.op === 'field') {
        if (!key || !(p.field in CHAR_FIELDS)) return;
        if (!isPlainObject(c.profiles[key])) c.profiles[key] = { name: String(p.name || p.key || '').slice(0, 60) };
        c.profiles[key][p.field] = String(p.value ?? '').replace(/\s+/g, ' ').trim().slice(0, CHAR_FIELDS[p.field]);
    } else if (p.op === 'forget') {
        if (!key) return;
        delete c.profiles[key];
        let last = null;
        try { const rep = simReplies(await chatApi.getMessages(chatId)); last = rep.all.length ? rep.all[rep.all.length - 1].msg.id : null; } catch { last = null; }
        if (last) c.forget[key] = last;
    } else if (p.op === 'reset') { c.profiles = {}; c.forget = {}; }
    else return;
    await saveChatState(chatId, st);
}

// ───────────────────────────── Spells (from the bot's lorebook) ─────────────────────────────
// The Magic card's spell list: every spell the chat's lorebooks describe, by school, with its rank, what it
// does and its chant. The HUD says what you can use (rank per school, or elements and a Gate grade); the
// extension only reads both and sorts the list. Studying a spell is a reminder to the model and a report back:
// ───────────────────────────── Spirits ─────────────────────────────
// Re:Zero's contracted spirits: the HUD's "[SPIRIT CONTRACT: Beatrice | RANK: Great]" lines (one per spirit, or a group
// code such as LIVING-GATE for a fixed set), the "Spirit Affinity: High (A-Rank)" line, and what the spirit lorebook
// says about each spirit: its element, who it is, the clauses of this very contract, and the spirit arts it lends.
const SPIRIT_RANKS = ['Lesser', 'Quasi', 'Full', 'Great', 'Sovereign'];
const SPIRIT_RANK_WORD = { Lesser: 'Lesser spirit', Quasi: 'Quasi-spirit', Full: 'Spirit', Great: 'Great Spirit', Sovereign: 'Sovereign' };
const SPIRIT_ELEMENT_RE = /\b(Fire|Water|Wind|Earth|Yin|Yang)\b/;
// the two group codes the Re:Zero core names, for a lorebook that does not spell them out
const SPIRIT_GROUPS_DEFAULT = {
    'LIVING-GATE': [['Shami', 'Yin'], ['Aqua', 'Water'], ['Blaise', 'Fire'], ['Toph', 'Earth'], ['Aeolus', 'Wind'], ['Eon', 'Yang']],
    'SEVEN-STARS': [['Shami', 'Yin'], ['Aqua', 'Water'], ['Blaise', 'Fire'], ['Toph', 'Earth'], ['Aeolus', 'Wind'], ['Eon', 'Yang'], ['Beatrice', 'Yin']]
};
const spiritCatCache = new Map();          // chatId -> { sig, cat }

function spiritRankOf(text) {
    const t = String(text || '').trim().toLowerCase();
    if (/^sov/.test(t)) return 'Sovereign';
    if (/^great|^dai/.test(t)) return 'Great';
    if (/^quasi|^jun/.test(t)) return 'Quasi';
    if (/^lesser|^bi\b/.test(t)) return 'Lesser';
    if (/^(full|normal|spirit)\b/.test(t)) return 'Full';
    return null;
}

/** Is this name a spirit (in the lorebook, or one of the core's group codes)? */
function spiritIsKnown(chatId, name) {
    const k = lockKey(name);
    if (!k) return false;
    try { const c = spiritCatalog(chatId); if (c && c.spirits.has(k)) return true; } catch { /* no lore */ }
    return Object.values(SPIRIT_GROUPS_DEFAULT).some(g => g.some(([n]) => lockKey(n) === k));
}

/** What the spirit lorebook says: each spirit, the group codes, the contracts' own clauses, the affinity rows. */
function spiritCatalog(chatId) {
    const pool = lorePoolView(chatId);
    if (!pool) return null;
    const { p, sig } = pool;
    const c = spiritCatCache.get(chatId);
    if (c && c.sig === sig) return c.cat;
    const spirits = new Map(), groups = new Map(), contracts = [], affinity = new Map();
    const get = (name) => {
        const n = String(name || '').replace(/[*_`"]+/g, '').replace(/\s+/g, ' ').trim();
        if (n.length < 2 || n.length > 40) return null;
        const k = lockKey(n);
        if (!spirits.has(k)) spirits.set(k, { key: k, name: n, element: null, group: null, line: null, canon: null, befriend: false });
        return spirits.get(k);
    };
    for (const e of p.entries) {
        const t = typeof e.content === 'string' ? e.content.replace(/\r\n?/g, '\n') : '';
        if (t.length < 20 || !/spirit|contract/i.test(t)) continue;
        // A. a spirit index: "### Group" then "- Puck — Fire seat (ice); …[canon]" or "- Ia / Kua / Aro — Fire / Water / Wind; …"
        if (/spirit (index|roster)|roster of spirits|list of spirits/i.test(`${e.name || ''} ${e.comment || ''} ${t.slice(0, 120)}`)) {
            let group = null, friendly = false;
            for (const raw of t.split('\n')) {
                const l = raw.trim();
                let m = l.match(/^#{2,4}\s*(.+?)\s*$/);
                if (m) { group = /^ranks?\b/i.test(m[1]) || /index/i.test(m[1]) ? null : m[1].replace(/\s*\(.*?\)\s*$/, '').trim(); friendly = /friendly|befriend/i.test(m[1]); continue; }
                m = l.match(/^[-*•]\s+(.+?)\s+[—–]\s+(.+)$/);
                if (!m || !group || /non-canon|beyond spirits/i.test(group)) continue;
                const names = m[1].split(/\s*\/\s*/).map(x => x.replace(/\s*\([^)]*\)\s*/g, ' ').trim()).filter(x => /^[\p{Lu}]/u.test(x));
                const rest = m[2];
                const els = names.length > 1 ? rest.split(/;/)[0].split(/\s*\/\s*/) : null;
                names.forEach((n, i) => {
                    const sp = get(n);
                    if (!sp) return;
                    const el = els && els[i] ? (els[i].match(SPIRIT_ELEMENT_RE) || [])[1] : (rest.match(SPIRIT_ELEMENT_RE) || [])[1];
                    if (el && !sp.element) sp.element = el;
                    if (!sp.group) sp.group = group;
                    const line = (names.length > 1 ? rest.split(/;/).slice(1).join(';') : rest).replace(/\s*\[[^\]]*\]\s*$/, '').replace(/\{\{user\}\}/g, 'you').trim();
                    if (line && !sp.line) sp.line = spellText(line, 160);
                    const cn = rest.match(/\[([^\]]+)\]\s*$/);
                    if (cn && !sp.canon) sp.canon = cn[1];
                    if (friendly || /may befriend|befriend and contract/i.test(rest)) sp.befriend = true;
                });
            }
        }
        // B. group codes: "- LIVING-GATE: all six … — Shami (Yin), Aqua (Water), …"; "- SEVEN-STARS: the same six plus Beatrice"
        if (/group code|contract line shows/i.test(t.slice(0, 400))) {
            let prev = null;
            for (const m of t.matchAll(/^[-*•]\s*([A-Z][A-Z0-9-]{3,30}):\s*(.+)$/gm)) {
                let list = [...m[2].matchAll(/\b([\p{Lu}][\p{Ll}'-]{1,20})\s*\((Fire|Water|Wind|Earth|Yin|Yang)\)/gu)].map(x => [x[1], x[2]]);
                const plus = m[2].match(/\bsame\b[^.;]*?\bplus\s+([\p{Lu}][\p{Ll}'-]{1,20})/u);
                if (!list.length && plus && prev) list = [...prev, [plus[1], null]];
                if (list.length) { groups.set(m[1].toUpperCase(), list); prev = list; }
            }
        }
        // C. a contract's own clauses: "CONTRACT — PUCK & EMILIA [canon]. These clauses belong to this contract alone." then "- …"
        const cm = t.match(/^\s*CONTRACT\s*[—–-]\s*([\p{L}' -]{2,30}?)\s*&\s*([\p{L}' -]{2,30}?)\s*(?:\[[^\]]*\])?\s*[.:\n]/mu);
        if (cm) {
            const clauses = [];
            for (const raw of t.slice(cm.index + cm[0].length).split('\n')) {
                const l = raw.trim();
                if (/^(OPEN QUESTIONS?|SOUL-LEVEL|See also)\b/i.test(l)) break;
                const m = l.match(/^[-*•]\s+(.+)$/);
                if (m) clauses.push(spellText(m[1], 200));
                if (clauses.length >= 8) break;
            }
            if (clauses.length) contracts.push({ a: cm[1].trim(), b: cm[2].trim(), clauses });
        }
        // D. an affinity row: "[ROW] Spirit Affinity: High (grades A, S, SS)" then "WHAT IT ALLOWS: …"
        const am = t.match(/^\s*\[ROW\]\s*Spirit Affinity:\s*(None|Low|Medium|High)\b[^\n]*\n\s*WHAT IT ALLOWS:\s*([^\n]+)/i);
        if (am) affinity.set(am[1].toLowerCase(), spellText(am[2], 220));
    }
    const cat = spirits.size || groups.size || contracts.length || affinity.size ? { spirits, groups, contracts, affinity } : null;
    spiritCatCache.set(chatId, { sig, cat });
    while (spiritCatCache.size > LORE_POOL_MAX_CHATS) spiritCatCache.delete(spiritCatCache.keys().next().value);
    return cat;
}

/** The contracts on this HUD, a group code opened into its spirits. */
function spiritContracts(chatId, hud) {
    if (!hud) return [];
    const lines = worldLines(hud);
    const cat = spiritCatalog(chatId);
    const out = [], seen = new Set();
    const add = (name, rank, group, element) => {
        const k = lockKey(name);
        if (!k || seen.has(k)) return;
        seen.add(k);
        const sp = cat ? cat.spirits.get(k) : null;
        out.push({ name: sp ? sp.name : name, key: k, rank, step: SPIRIT_RANKS.indexOf(rank), group: group || null, element: (sp && sp.element) || element || null });
    };
    for (const m of worldAll(lines, /^\[(?:SPIRIT\s+)?CONTRACT:\s*([^|\]]+?)\s*\|\s*RANK:\s*([A-Za-z-]+)\s*\]/i)) {
        const who = m[1].trim(), rank = spiritRankOf(m[2]) || 'Full';
        const code = who.toUpperCase();
        const members = (cat && cat.groups.get(code)) || SPIRIT_GROUPS_DEFAULT[code] || null;
        if (members) {
            // a group's line tracks the shared rank; a member of a higher standing (Beatrice) keeps it below the apex
            for (const [n, el] of members) {
                const own = lockKey(n) === 'beatrice' && code === 'SEVEN-STARS' ? (rank === 'Sovereign' ? 'Sovereign' : 'Great') : rank;
                add(n, own, code, el);
            }
        } else add(who, rank, null, null);
    }
    return out.slice(0, 16);
}

/** The Spirits block of the Magic card. */
function spiritPanel(chatId, chat, hud, userName) {
    if (!hud) return null;
    const lines = worldLines(hud);
    const contracts = spiritContracts(chatId, hud);
    const af = worldFind(lines, /^Spirit Affinity:\s*(None|Low|Medium|High)\b\s*(?:\(\s*((?:SS|[A-FS])-Rank)\s*\))?/i);
    if (!contracts.length && !af) return null;
    const cat = spiritCatalog(chatId);
    const spells = spellCatalog(chatId);
    const me = userName ? lockKey(String(userName).split(/\s+/)[0]) : null;
    const rows = contracts.map(c => {
        const sp = cat ? cat.spirits.get(c.key) : null;
        // this contract's own clauses: only the entry naming this spirit and this contractor
        let clauses = null;
        if (cat && me) for (const k of cat.contracts) {
            const a = lockKey(k.a.split(/\s+/)[0]), b = lockKey(k.b.split(/\s+/)[0]), s1 = lockKey(c.name.split(/\s+/)[0]);
            if ((a === s1 && b === me) || (b === s1 && a === me)) { clauses = k.clauses; break; }
        }
        const arts = spells ? spells.spells.filter(x => x.spirit && x.spirit !== '*' && lockKey(x.spirit) === c.key).map(x => x.name).slice(0, 16) : [];
        return { name: c.name, rank: c.rank, rankWord: SPIRIT_RANK_WORD[c.rank] || c.rank, step: c.step, group: c.group, element: c.element,
            line: sp ? sp.line : null, canon: sp ? sp.canon : null, clauses, arts };
    });
    const have = new Set(contracts.map(c => c.key));
    const befriend = cat ? [...cat.spirits.values()].filter(x => x.befriend && !have.has(x.key)).map(x => ({ name: x.name, element: x.element, line: x.line })).slice(0, 12) : [];
    return {
        affinity: af ? { band: af[1].charAt(0).toUpperCase() + af[1].slice(1).toLowerCase(), grade: af[2] || null, means: cat ? cat.affinity.get(af[1].toLowerCase()) || null : null } : null,
        contracts: rows, befriend, groups: [...new Set(contracts.map(c => c.group).filter(Boolean))],
        // the apex rung is a secret of the lore: shown only once a contract has reached it
        rungs: contracts.some(c => c.rank === 'Sovereign') ? 5 : 4
    };
}

// the world's own rules on rank, mana and casting still decide what can be learned.

const SPELL_STUDY_HEAD = '[RPG Companion — study]';
const SPELL_GRADES = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS'];
const SPELL_SCALES = ['Base', 'El', 'Ul', 'Al'];
const SPELL_GATE_CAP = { F: 0, E: 0, D: 1, C: 1, B: 2, A: 2, S: 3, SS: 3 };       // only when the Gate table itself names no scale
const SPELL_PROGRESS = ['none', 'some', 'close', 'learned'];
const SPELL_MAX = 1600;                        // Overlord's traditions alone list well over a thousand
const SPELL_LABEL_RE = /^[ \t>*-]*\**(School|Element|Affinity|Type|Branch|System|Rank|Tier|Scale|Class|Grade|Level|Effect|Description|What it does|Chant|Incantation|Aria|Cost|Mana|Requires|Parts|Components|Melded from|Combines|Combination|Status|Category|Notes?)\**[ \t]*:[ \t]*\**[ \t]*(.*)$/i;
const spellCatCache = new Map();      // chatId -> { sig, cat }

function spellCfg(cfg) {
    const m = ((cfg || hmsCfg()).magic) || {};
    return { on: m.enabled !== false && m.spellList !== false, study: m.study !== false };
}

/** A rank as the world writes it: Mushoku's ladder, Re:Zero's scales, tiers, letter grades. */
function spellRank(text) {
    const s = String(text || '');
    let m = s.match(/\b(Elementary|Beginner|Intermediate|Advanced|Saint|King|Emperor|God)\b/i);
    if (m) { const step = MT_ABBR[m[1].toLowerCase()]; return { label: MT_MAGIC[step], ladder: 'mt', step }; }
    m = s.match(/\b(Base|El|Ul|Al)\b/);                         // case matters: these are words elsewhere
    if (m) return { label: m[1], ladder: 'rz', step: SPELL_SCALES.indexOf(m[1]) };
    if (/\bSuper[- ]?Tier\b/i.test(s)) return { label: 'Super-Tier', ladder: 'tier', step: 11 };
    m = s.match(/\b(?:(\d{1,2})(?:st|nd|rd|th)?[- ]?(?:Tier|Circle|Level)|(?:Tier|Circle|Level)[- ]?(\d{1,2}))\b/i);
    if (m) { const n = Number(m[1] || m[2]); return { label: `Tier ${n}`, ladder: 'tier', step: n }; }
    m = s.match(/\b(SS|[A-FS])[- ]?Rank\b/) || s.match(/^\s*(SS|[A-FS])\s*$/);
    if (m) return { label: `${m[1]}-Rank`, ladder: 'grade', step: SPELL_GRADES.indexOf(m[1]) };
    const label = s.replace(/[*_`]+/g, '').replace(/[\s.]+$/, '').trim().slice(0, 30);
    return { label: label || null, ladder: null, step: null };
}
/** Unique, forbidden, lost: outside the ladder, whatever your rank. */
function spellSpecial(text) {
    const m = String(text || '').match(/\b(unique|inherent|forbidden|lost|ancient|sealed|secret art|original|special)\b/i);
    return m ? m[1].toLowerCase() : null;
}
function spellSchoolKey(s) {
    return lockKey(String(s ?? '').replace(/\([^)]*\)/g, ' ').replace(/\b(magic|school|element|system|attack|branch|spells?)\b/gi, ' ').replace(/[—–\-:]+/g, ' ').replace(/\s+/g, ' ').trim());
}
/**
 * the school as the books write it. "Arcane (Evocation School)" is Evocation of the Arcane system;
 * "Elemental (Fire)", "Attack Magic (Water)", "Universal Law (Time)" and "Healing Magic (Detoxification school)" name
 * the school in brackets; "Time Magic" is Time; "Alternative (Fae) — The Glamour Tradition" is Fae.
 */
function spellSchoolFrom(text) {
    let t = String(text || '').replace(/[*_`]+/g, '').replace(/\s+/g, ' ').trim();
    const el = t.match(/\b(?:Elemental|Abstract)\s*\(([^)]+)\)/i);
    if (el) return { school: el[1].split(/\s*(?:\/|,|\bor\b|\band\b)\s*/i)[0].trim(), system: /abstract/i.test(t) ? 'Abstract' : 'Elemental' };
    t = t.replace(/\s+[—–]\s+(?:The\s+)?[^—–()]*\b(?:Tradition|Hierarchy|Dissolving|Entomancy)\b.*$/i, '').trim();
    const br = t.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (br && !/^(Level|Lvl|LV)\b/i.test(br[2])) {
        const inner = br[2].replace(/\b(?:School|school|Tradition|tradition)\b/g, ' ').replace(/^four schools:.*$/i, '').replace(/\s+/g, ' ').trim();
        if (inner && inner.length <= 40) return { school: inner, system: br[1].trim() };
    }
    const bare = t.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\b(Magic|Spells?)\s*$/i, '').replace(/^Special Category\s*[—–-]\s*/i, '').trim();
    return { school: bare || null, system: null };
}
const spellSchoolName = (s) => { const k = spellSchoolKey(s); return k ? k.replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : null; };
const spellText = (v, n) => { const t = String(v ?? '').replace(/[*_`]+/g, '').replace(/\s+/g, ' ').trim(); return t ? (t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t) : null; };

/** Labelled lines under a spell's header: "School: Water", "Rank: Saint", "Chant: …"; a label's text may run on. */
function spellFields(body) {
    const f = {};
    let key = null, free = [];
    for (const raw of String(body || '').split('\n')) {
        const l = raw.trim();
        if (!l || /^-{3,}$/.test(l)) { key = null; continue; }
        const m = l.match(SPELL_LABEL_RE);
        if (m) { key = m[1].toLowerCase(); f[key] = (f[key] ? f[key] + ' ' : '') + m[2].trim(); continue; }
        if (/^[ \t>*#]*\[[^\]]+\]/.test(l)) { key = null; continue; }        // another bracket header
        if (key) f[key] += ' ' + l; else if (free.length < 4) free.push(l);
    }
    if (free.length) f._free = free.join(' ');
    return f;
}

function spellMake(name, f, src) {
    const rkText = f.rank || f.tier || f.scale || f.class || f.grade || f.level || '';
    const rk = spellRank(rkText);
    const school = f.school || f.element || f.affinity || f.branch || f.system || f.type || null;
    const partsText = f['melded from'] || f.parts || f.components || f.combines || f.combination || null;
    const melded = /\b(meld|combin|fusion|compound|weav)/i.test(`${school || ''} ${f.type || ''} ${f.category || ''}`);
    const parts = partsText || (melded && f.requires && /[+&]|\band\b/i.test(f.requires) ? f.requires : null);
    return {
        name, school, rank: rk.label, ladder: rk.ladder, step: rk.step,
        effect: f.effect || f.description || f['what it does'] || f._free || null,
        chant: f.chant || f.incantation || f.aria || null, cost: f.cost || f.mana || null,
        parts: parts ? parts.split(/\s*(?:\+|&|,|\band\b)\s*/i).map(x => x.replace(/[*_`.]+/g, '').trim()).filter(x => x && x.length <= 40).slice(0, 4) : [],
        needs: !parts && f.requires ? f.requires : null,
        special: spellSpecial(`${rkText} ${school || ''} ${f.type || ''} ${f.status || ''} ${f.category || ''}`), melded, src
    };
}

/** Re:Zero prints an element's spells in its own entry; the entry says which element it is. */
function spellRzElement(text) {
    for (const [el, re] of Object.entries(RZ_ELEMENT_ENTRY)) if (re.test(text)) return el.charAt(0).toUpperCase() + el.slice(1);
    const m = text.match(/\b(Fire|Water|Wind|Earth|Yin|Yang)\s+Magic\b/i) || text.match(/^#*\s*\**\s*(.+?)\s*\**\s*[–—-]\s*Core Definition/im);
    return m ? spellSchoolName(m[1]) : null;
}

/** Every way a lorebook writes a spell down. Each spell goes to put(); an entry is read by the first way that fits. */
function spellParseEntry(e, put) {
    const text = String(e.content || '').replace(/\r\n?/g, '\n');
    if (text.length < 20) return;
    const title = `${e.name || ''} ${e.comment || ''}`;
    // 1. one entry per spell: [SPELL — Name], then School: / Rank: / Effect: / Chant:
    const heads = [...text.matchAll(/^[ \t>*#]*\[SPELL\s*[—–:\-]+\s*([^\]\n]{2,80})\][^\n]*$/gim)];
    if (heads.length) {
        heads.forEach((h, i) => put(spellMake(h[1], spellFields(text.slice(h.index + h[0].length, i + 1 < heads.length ? heads[i + 1].index : Math.min(text.length, h.index + 4000))), 'entry')));
        return;
    }
    // 1b. one entry per spell under a markdown title: "## Goa", then Tier: / School: / Status: / WHAT IT DOES:
    const tm = text.match(/^[ \t]*#{1,3}[ \t]+([^\n#]{2,90}?)[ \t]*$/m);
    if (tm && tm.index < 60) {
        const after = text.slice(tm.index + tm[0].length);
        const head = after.split('\n').slice(0, 8).join('\n');
        if (/^[ \t*]*(School|Element)\**[ \t]*:/im.test(head) && /^[ \t*]*(Tier|Rank|Class|Grade|Level)\**[ \t]*:/im.test(head)) {
            const f = spellFields(after);
            const name = tm[1].replace(/\s*\[[^\]]*\]\s*$/g, '').replace(/\*+/g, '').trim();
            const sp = spellMake(name, f, 'entry');
            const sf = spellSchoolFrom(f.school || f.element || '');
            if (sf.school) { sp.school = sf.school; sp.system = sf.system; }
            if (/\b(forbidden|\bOl\b)/i.test(`${f.school || ''} ${f.tier || ''}`)) sp.special = 'forbidden'; // a Forbidden school wins over a stray "special" in the tier note
            const art = `${f.status || ''} ${f.type || ''}`.match(/spirit art(?:\s*\(([^)]+)\))?/i);
            if (art) { sp.spirit = art[1] ? art[1].split(/\s*[,;·+]\s*/)[0].trim() : '*'; sp.special = null; }
            put(sp);
            return;
        }
    }
    // 2. one entry per element: "… – Core Definition", then "## Series" and "* **Goa** – what it does"
    if (/[–—-]\s*Core Definition/i.test(text)) {
        const el = spellRzElement(`${title}\n${text.slice(0, 600)}`);
        let series = null;
        for (const raw of text.split('\n')) {
            const h = raw.match(/^#{1,4}\s*\**\s*(.+?)\s*\**\s*$/);
            if (h) { series = /Core Definition/i.test(h[1]) ? null : h[1].replace(/\*+/g, '').trim(); continue; }
            const s = raw.match(/^\s*[*-]\s+\*\*(.+?)\*\*\s*[–—:\-]\s*(.+)$/);
            if (!s || !series || !el) continue;
            const nm = s[1].trim(), sc = (nm.match(/^(El|Ul|Al)\s+\S/) || [])[1] || 'Base';
            put({ name: nm, school: el, rank: sc, ladder: 'rz', step: SPELL_SCALES.indexOf(sc), effect: s[2], chant: null, cost: null, parts: [], needs: null, special: spellSpecial(series), melded: false, series, src: 'element' });
        }
        return;
    }
    // 3. the older lines: Name [School Magic - Rank]: what it does
    let found = 0;
    for (const m of text.matchAll(/^[ \t>*-]*\**([^\[\]\n:*]{2,60}?)\**[ \t]*\[([^\]\n\-–—]{2,40}?)[ \t]*[-–—][ \t]*([^\]\n]{2,30})\][ \t]*:?[ \t]*(.*)$/gm)) {
        const rk = spellRank(m[3]);
        if (/^\s*spell\s*$/i.test(m[1]) || !(/magic|spell/i.test(m[2]) || rk.ladder || spellSpecial(m[3]))) continue;
        const rest = text.slice(m.index + m[0].length, m.index + m[0].length + 600).split(/\n[ \t]*\n/)[0];
        const ch = `${m[4]}\n${rest}`.match(/\b(?:Chant|Incantation|Aria)\s*:\s*([^\n]+)/i);
        put({ name: m[1].trim(), school: m[2].trim(), rank: rk.label, ladder: rk.ladder, step: rk.step, effect: m[4].replace(/\b(?:Chant|Incantation|Aria)\s*:.*$/i, '').trim() || null, chant: ch ? ch[1] : null, cost: null,
            parts: [], needs: null, special: spellSpecial(`${m[2]} ${m[3]}`), melded: /\b(meld|combin|fusion)/i.test(m[2]), src: 'line' });
        found++;
    }
    if (found) return;
    // 5. a list under a school-and-rank head: "## Water — Elementary Rank", "## Arcane (Evocation) — 1st Tier (Level 1–7)",
    //    or "**System:** X" with "### 1st Tier" below; each "* Name — what it does" or "- **Name** — …" is a spell of that school and rank
    {
        let school = null, system = null, rk = null, fan = false;
        const list = [];
        for (const raw of text.split('\n')) {
            const l = raw.trim();
            if (!l) continue;
            let m;
            if ((m = l.match(/^\*\*System:\*\*\s*(.+)$/i))) { const sf = spellSchoolFrom(m[1]); school = sf.school; system = sf.system; rk = null; fan = false; continue; }
            if ((m = l.match(/^#{1,4}\s*\**\s*(.+?)\s*\**\s*$/))) {
                const hd = m[1].replace(/\s*\((?:fan-extension|level|lvl)[^)]*\)/gi, '').trim();
                const parts = hd.split(/\s+[—–]\s+/);
                const r = spellRank(parts[parts.length - 1]);
                fan = /fan-extension/i.test(m[1]);
                if (parts.length >= 2 && r.ladder && parts[parts.length - 1].length <= 24) { const sf = spellSchoolFrom(parts.slice(0, -1).join(' — ')); school = sf.school; system = sf.system || system; rk = r; continue; }
                if (parts.length === 1 && r.ladder && /\b(tier|rank|circle)\b/i.test(hd) && hd.length <= 24) { rk = r; continue; }
                if (parts.length >= 2 && /spell list|\bspells$/i.test(parts[parts.length - 1])) { if (!school) { const sf = spellSchoolFrom(parts[0]); school = sf.school; system = sf.system || system; } rk = null; continue; }
                rk = null;
                continue;
            }
            if (/^fan-extension additions/i.test(l)) { fan = true; continue; }
            if (!school || !rk) continue;
            m = l.match(/^[*\-•]\s+(?:\*\*(.+?)\*\*|([^—–:*]{2,60}?))\s*(?:[—–]|\s-\s|:)\s*(.+)$/);
            if (!m) continue;
            let name = (m[1] || m[2]).trim(), parts = [];
            if (!/^[\p{Lu}\d]/u.test(name) || name.length > 60) continue;
            const mp = name.match(/^(.+?)\s*\(([^()]*\+[^()]*)\)$/);          // "Thunderhead (Water + Wind)": a melded spell and its parts
            if (mp) { name = mp[1].trim(); parts = mp[2].split(/\s*\+\s*/).map(x => x.trim()).filter(Boolean).slice(0, 4); }
            list.push({ name, school, system, rank: rk.label, ladder: rk.ladder, step: rk.step, effect: m[3], chant: null, cost: null, parts, needs: null,
                special: spellSpecial(`${school} ${rk.label}`), melded: /\b(meld|combin|fusion)/i.test(school), series: fan ? 'Fan extension' : null, src: 'list' });
        }
        if (list.length) { for (const x of list) put(x); return; }
    }
    // 4. a spell index: ### School › **Series** › bullets
    if (!/spell|grimoire|incantation/i.test(`${title} ${text.slice(0, 300)}`) || !/^#{2,4}\s+\S/m.test(text)) return;
    const cand = [];
    let school = null, series = null;
    for (const raw of text.split('\n')) {
        const l = raw.trim();
        let m = l.match(/^#{2,4}\s*\**\s*(.+?)\s*\**\s*$/);
        if (m) { school = /\bindex\b|overview|\brules?\b|how to|legend|notes?$/i.test(m[1]) ? null : m[1].split(/\s+[—–]\s+/).pop().trim(); series = null; continue; }
        m = l.match(/^\*\*([^*]{2,60})\*\*\s*:?\s*$/);
        if (m) { series = m[1].trim(); continue; }
        m = l.match(/^[-*•]\s+(.+)$/);
        if (!m || !school) continue;
        let name = null, rest = '';
        const b = m[1].match(/^\*\*(.+?)\*\*\s*(.*)$/) || m[1].match(/^([^:(\[—–]{2,50}?)\s*((?:[:(\[—–]|\s-\s).*)?$/);
        if (!b) continue;
        name = b[1].trim(); rest = (b[2] || '').trim();
        if (!name || name.length > 50 || !/^[\p{Lu}\d]/u.test(name)) continue;
        let rk = { label: null, ladder: null, step: null };
        const par = rest.match(/^[(\[]([^)\]]{1,30})[)\]]\s*/);
        if (par) { rk = spellRank(par[1]); rest = rest.slice(par[0].length); }
        rest = rest.replace(/^[\s:—–-]+/, '');
        if (!rk.ladder) { const seg = rest.split(/\s+[—–-]\s+|:\s+/); const r2 = spellRank(seg[0]); if (r2.ladder && seg[0].length <= 24) { rk = r2; rest = seg.slice(1).join(' — '); } }
        const ch = rest.match(/\b(?:Chant|Incantation|Aria)\s*:\s*(.+)$/i);
        cand.push({ name, school, rank: rk.label, ladder: rk.ladder, step: rk.step, effect: rest.replace(/\b(?:Chant|Incantation|Aria)\s*:.*$/i, '').trim() || null, chant: ch ? ch[1] : null, cost: null,
            parts: [], needs: null, special: spellSpecial(`${school} ${series || ''} ${par ? par[1] : ''}`), melded: /\b(meld|combin|fusion)/i.test(`${school} ${series || ''}`), series, src: 'index' });
    }
    const explicit = /spell\s*(index|list|book|compendium|catalog(ue)?)|list of spells|spells by\b|grimoire/i.test(`${title} ${text.slice(0, 300)}`);
    if (cand.length >= 2 && (explicit || cand.filter(c => c.ladder || c.special).length >= cand.length * 0.6)) for (const c of cand) put(c);
}

/** The spell catalogue of this chat's lorebooks. Read once per pool, then kept. */
function spellCatalog(chatId) {
    const pool = lorePoolView(chatId);
    if (!pool) return null;
    const { p, sig } = pool;
    const c = spellCatCache.get(chatId);
    if (c && c.sig === sig) return c.cat;
    const map = new Map(), bareOf = new Map();
    const FIELDS = ['school', 'rank', 'ladder', 'step', 'effect', 'chant', 'cost', 'needs', 'special', 'series', 'system', 'spirit'];
    const put = (sp) => {
        const name = String(sp.name || '').replace(/[*_`"“”]+/g, '').replace(/\s+/g, ' ').trim().replace(/[.:;,]+$/, '');
        if (name.length < 2 || name.length > 60 || map.size >= SPELL_MAX) return;
        const key = lockKey(name);
        const clean = { key, name, school: sp.school ? spellSchoolName(sp.school) : null, schoolKey: sp.school ? spellSchoolKey(sp.school) : '', rank: sp.rank || null, ladder: sp.ladder || null,
            step: Number.isFinite(sp.step) ? sp.step : null, effect: spellText(sp.effect, 200), chant: spellText(sp.chant, 240), cost: spellText(sp.cost, 40), parts: Array.isArray(sp.parts) ? sp.parts : [],
            needs: spellText(sp.needs, 120), special: sp.special || null, melded: !!sp.melded || (Array.isArray(sp.parts) && sp.parts.length > 0), series: spellText(sp.series, 50), src: sp.src || null,
            system: sp.system ? spellText(sp.system, 40) : null, spirit: typeof sp.spirit === 'string' && sp.spirit ? sp.spirit.slice(0, 40) : null };
        // "Element Anvil (all four)" and "Element Anvil" are one spell: a note in brackets at the end does not make another
        const bare = lockKey(name.replace(/\s*\([^)]*\)\s*$/, ''));
        // — but "Rewind (Minor)" and "Rewind (Major)" stay two: only a plain name and ONE bracketed name are joined.
        const have = map.get(key) || (bare !== key && map.get(bare)) || (bareOf.get(key) && map.get(bareOf.get(key))) || null;
        if (!have) { map.set(key, clean); if (bare && bare !== key) bareOf.set(bare, bareOf.has(bare) ? '' : key); return; }
        const SRC = { entry: 5, list: 4, element: 4, line: 3, index: 2, master: 1 };
        if ((SRC[clean.src] || 0) > (SRC[have.src] || 0) && clean.school) {
            for (const k of ['school', 'schoolKey', 'rank', 'ladder', 'step', 'system']) if (clean[k] !== null && clean[k] !== undefined && clean[k] !== '') have[k] = clean[k];
            if (clean.effect && (!have.effect || clean.effect.length > have.effect.length)) have.effect = clean.effect;
            have.src = clean.src;
        }
        for (const k of FIELDS) if ((have[k] === null || have[k] === undefined || have[k] === '') && clean[k] !== null && clean[k] !== '') have[k] = clean[k];
        if (!have.schoolKey && clean.schoolKey) have.schoolKey = clean.schoolKey;
        if (!have.parts.length && clean.parts.length) { have.parts = clean.parts; have.melded = true; }
    };
    for (const e of p.entries) {
        if (!e || typeof e.content !== 'string' || !/\[SPELL\b|Core Definition|\][ \t]*:|spell|grimoire|^[ \t]*#{1,4}[^\n]*\b(?:Tier|Rank|Circle)\b|^[ \t]*\**System:|^[ \t]*\**(?:Tier|School)\**[ \t]*:/im.test(e.content)) continue;
        try { spellParseEntry(e, put); } catch (err) { logW(`[RPG Companion HMS] Could not read a spell entry: ${err?.message || err}`); }
    }
    // the older Master Spell Index: names by school and rank
    try { const idx = worldSpellIndex(chatId); if (idx) for (const [school, rows] of Object.entries(idx)) for (const r of rows) for (const n of r.spells) for (const n2 of String(n).split(/\s*,\s*/)) put({ name: n2.replace(/^[^:]{0,40}:\s*/, ''), school, rank: r.rank, ladder: 'mt', step: r.step, src: 'master' }); } catch { /* no index */ }
    const spells = [...map.values()];
    const cat = spells.length ? { spells, byKey: map } : null;
    spellCatCache.set(chatId, { sig, cat });
    while (spellCatCache.size > LORE_POOL_MAX_CHATS) spellCatCache.delete(spellCatCache.keys().next().value);
    return cat;
}

