// ───────────────────────────── Music (Spotify tag) ─────────────────────────────

function extractSong(text) {
    if (!text) return null;
    const m = String(text).match(/<spotify:([^<>]+?)\s*-\s*([^<>\/]+?)\s*\/>/i);
    if (!m) return null;
    const song = m[1].trim();
    const artist = m[2].trim();
    if (!song || !artist) return null;
    const query = `${song} ${artist}`;
    return {
        song, artist,
        display: `${song} - ${artist}`,
        appUrl: `spotify:search:${encodeURIComponent(query)}`,
        webUrl: `https://open.spotify.com/search/${encodeURIComponent(query)}`
    };
}

// ───────────────────────────── Lore context (world books) ─────────────────────────────
//
// The host assembles world books for the chat's own reply. It does not assemble them for us:
// spindle.generate.quiet is a direct provider call that runs no prompt assembly, no context
// handlers and no world-info activation. So every side call this extension makes — the fight
// init, every round, the aftermath, the companion block, the separate tracker, comms, portraits
// — used to reach the model carrying the HUD and the chat history but not one line of lore. A
// fight in Nazarick knew nothing about the tier ladder; a CotE exam knew nothing about the
// School Database; an Overlord world item was just a name. This section fixes that.
//
// Two sources, because neither is sufficient alone:
//
//  - The world-info interceptor hands us every candidate entry WITH its content, every turn,
//    and costs only the "generation" permission we already hold. That is the pool. We register
//    a pass-through that changes nothing and only takes a copy.
//  - world_books.getActivated() runs the host's real activation pipeline — keyword matching,
//    selective logic, probability, sticky/cooldown/delay, group competition, budget and vector
//    search — and tells us which entries actually fired for this chat. It carries no content,
//    so we hydrate it from the pool rather than spending an RPC per entry.
//
// The pool is also what lets us match lore against text that is not in the chat yet. Host
// activation scans chat history; a fight's own vocabulary — the enemy who just walked in, the
// Martial Art being used this round — lives in the encounter state instead. Without the
// supplement, a fight would never trigger its own lore. That is matchSceneTerms.
//
// Degradation is real: without "world_books" we lose getActivated and fall back to matching the
// pool ourselves against recent history. Without a pool yet (a fresh chat, first turn) we build
// one from the world_books API. With neither, the block is simply absent and nothing breaks.

const LORE_POOL_MAX_CHATS = 12;
const LORE_ACTIVATED_TTL_MS = 20000;
const lorePool = new Map();           // chatId -> { at, entries }
const loreActivated = new Map();      // chatId -> { at, ids }
let loreBooksDenied = false;          // world_books not granted: log once, then stay quiet
let loreLastReport = new Map();       // chatId -> { at, where, names }

/** Drops the oldest entries of an insertion-ordered Map until it holds at most `max`. */
function trimOldest(map, max) {
    while (map.size > max) map.delete(map.keys().next().value);
}

function loreCfg() {
    const c = isPlainObject(settings.lore) ? settings.lore : {};
    return { ...DEFAULT_SETTINGS.lore, ...c };
}

function loreEscapeRe(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// The names a lorebook text leaves open ({{user}}, {{char}}). Lumiverse fills them in where it writes the prompt itself; the cards
// here and the extension's own model calls get the entry as it was written, so they are filled in when an entry is read, and again
// when the chat's name for either becomes known or changes (loreRefill). The story's own prompt never waits for one.
const loreChars = new Map();         // chatId -> {{char}}
const loreOpen = (e) => [e.content, e.comment, e.name].some(t => t.includes('{{'));
/** An entry as it stands in the book: for a reader that looks for the open names, or for a name as it is written. */
const loreWritten = (e) => (e && e.written ? { ...e, ...e.written } : e);
function loreFill(entry, chatId) {
    const { written, ...e } = entry, own = written || { content: e.content, comment: e.comment, name: e.name };
    if (!loreOpen(own)) return e;
    return { ...e, content: loreNamed(own.content, chatId), comment: loreNamed(own.comment, chatId), name: loreNamed(own.name, chatId), written: own };
}
function loreRefill(chatId) {
    const p = lorePool.get(chatId);
    if (!p || !p.entries.some(e => e.written)) return;
    const entries = p.entries.map(e => (e.written ? loreFill(e, chatId) : e));
    if (entries.some((e, i) => e.content !== p.entries[i].content || e.comment !== p.entries[i].comment || e.name !== p.entries[i].name)) lorePool.set(chatId, { at: Math.max(Date.now(), p.at + 1), entries });
}
async function loreCharRead(chatId) {
    const c = String(await resolveMacros('{{char}}', chatId) || '').trim();
    if (!c || c.includes('{{') || c === loreChars.get(chatId)) return;
    loreChars.set(chatId, c);
    loreRefill(chatId);
}
function loreNamed(text, chatId, names = { user: userNameCache.get(chatId), char: loreChars.get(chatId) }) {
    return text.includes('{{') ? text.replace(/\{\{\s*(user|char)\s*\}\}/gi, (as, k) => names[k.toLowerCase()] || as) : text;
}

/** Normalise one interceptor/API entry into the shape the matcher wants. */
function loreNormEntry(e, chatId) {
    if (!isPlainObject(e)) return null;
    const content = String(e.content || '').trim();
    if (!content) return null;
    if (e.disabled === true) return null;
    return loreFill({
        id: String(e.id || ''),
        comment: String(e.comment || '').trim(),
        name: String(e.name || '').trim(),
        content,
        ...(typeof e.written?.content === 'string' ? { written: e.written } : {}),
        key: Array.isArray(e.key) ? e.key.map(String).filter(Boolean) : [],
        keysecondary: Array.isArray(e.keysecondary) ? e.keysecondary.map(String).filter(Boolean) : [],
        constant: !!e.constant,
        selective: !!e.selective,
        // Host semantics (world-info-matcher.service.ts): 0 AND all, 1 none, 2 any, 3 not all.
        selectiveLogic: Number(e.selective_logic) || 0,
        caseSensitive: !!e.case_sensitive,
        wholeWords: e.match_whole_words !== false,
        useRegex: !!e.use_regex,
        order: Number.isFinite(Number(e.order_value)) ? Number(e.order_value) : 100,
        priority: Number.isFinite(Number(e.priority)) ? Number(e.priority) : 10,
        book: String(e.world_book_id || e.bookId || ''),
        scope: e.book_source || e.bookSource || null,
        ...(e.forged || isPlainObject(e.extensions?.rpgc) ? { forged: true } : {})      // the Character Forge's own mark (215 forgeSave)
    }, chatId);
}

/** Are these the entries the pool already holds? The host hands the whole list over at every reply. */
const loreSame = (a, b) => a.length === b.length && a.every((e, i) => {
    const o = b[i], keys = Object.keys(e);
    return keys.length === Object.keys(o).length && keys.every(k => e[k] === o[k] || (typeof e[k] === 'object' && JSON.stringify(e[k]) === JSON.stringify(o[k])));
});
/** Returns a promise when a text names {{char}} and that is being read: a caller that uses the texts at once can wait for it. */
function setLorePool(chatId, entries) {
    if (!chatId || !Array.isArray(entries)) return;
    const keep = entries.map(e => loreNormEntry(e, chatId)).filter(Boolean);
    const old = lorePool.get(chatId);
    if (!keep.length && old) return;   // keep the last good pool
    lorePool.delete(chatId);
    lorePool.set(chatId, old && loreSame(old.entries, keep) ? old : { at: Date.now(), entries: keep });
    trimOldest(lorePool, LORE_POOL_MAX_CHATS);
    if (chatId !== SANDBOX_ID && keep.some(e => e.written && /\{\{\s*char\s*\}\}/i.test(`${e.written.content} ${e.written.comment} ${e.written.name}`))) return loreCharRead(chatId).catch(() => { /* it stays open */ });
}

function getLorePool(chatId) {
    const p = lorePool.get(chatId);
    return p && Array.isArray(p.entries) ? p.entries : [];
}

/**
 * Does this entry's key set fire against `hay`? Mirrors the host matcher, including its
 * \b whole-word boundaries and its four selective_logic branches, so a supplement match
 * agrees with what the host would have done on the same text.
 */
function loreEntryHits(entry, hay) {
    if (!entry || !hay) return false;
    const flags = entry.caseSensitive ? '' : 'i';
    const test = (k) => {
        const kk = String(k || '').trim();
        if (!kk) return false;
        try {
            if (entry.useRegex) {
                const m = kk.match(/^\/(.*)\/([gimsuy]*)$/);
                const re = m ? new RegExp(m[1], m[2].replace(/g/g, '')) : new RegExp(kk, flags);
                re.lastIndex = 0;
                return re.test(hay);
            }
            const pattern = entry.wholeWords ? `\\b${loreEscapeRe(kk)}\\b` : loreEscapeRe(kk);
            return new RegExp(pattern, flags).test(hay);
        } catch { return false; }
    };
    if (!entry.key.some(test)) return false;
    if (!entry.selective || !entry.keysecondary.length) return true;
    const hits = entry.keysecondary.filter(test).length;
    const total = entry.keysecondary.length;
    switch (entry.selectiveLogic) {
        case 0: return hits === total;
        case 1: return hits === 0;
        case 2: return hits > 0;
        case 3: return hits < total;
        default: return true;
    }
}

/** Ask the host which entries actually fired for this chat. Content-less; cached briefly. */
async function loreActivatedIds(chatId) {
    if (loreBooksDenied || !chatId || chatId === SANDBOX_ID) return null;
    const hit = loreActivated.get(chatId);
    if (hit && Date.now() - hit.at < LORE_ACTIVATED_TTL_MS) return hit.ids;
    try {
        const list = await spindle.world_books.getActivated(chatId, activeUserId || undefined);
        const arr = Array.isArray(list) ? list : [];
        const ids = arr.map(e => String(e?.id || '')).filter(Boolean);
        const books = [...new Set(arr.map(e => String(e?.bookId || e?.book_id || e?.world_book_id || '')).filter(Boolean))];
        loreActivated.set(chatId, { at: Date.now(), ids, books });
        trimOldest(loreActivated, LORE_POOL_MAX_CHATS);
        forgeSeen(chatId, books);
        return ids;
    } catch (e) {
        const msg = String(e?.message || e);
        if (/^PERMISSION_DENIED/.test(msg)) {
            if (!loreBooksDenied) {
                loreBooksDenied = true;
                spindle.log.info('[RPG Companion HMS] No "world books" permission: lore falls back to matching the candidate pool against recent history. Grant it in the Extensions panel for exact activation.');
            }
        } else {
            spindle.log.warn(`[RPG Companion HMS] Could not read activated world info: ${msg}`);
        }
        return null;
    }
}

/**
 * The pass-through world-info interceptor, registered only while "Watch the chat's world info" is
 * on. It votes on nothing and mutates nothing — it runs late (priority 900) so the pool it copies
 * is the entry list as every other extension left it. Lumiverse has no way to unregister one, so
 * switching the setting off takes effect when the extension restarts.
 */
let loreWatching = false;
function ensureLoreWatch() {
    if (loreWatching || loreCfg().watch === false || typeof spindle.registerWorldInfoInterceptor !== 'function') return;
    try {
        spindle.registerWorldInfoInterceptor(async (ctx) => {
            try { if (loreCfg().watch !== false) setLorePool(ctx?.chatId, ctx?.entries); } catch { /* never disturb activation */ }
            return undefined;
        }, 900);
        loreWatching = true;
    } catch (e) {
        spindle.log.warn(`[RPG Companion HMS] Could not watch world info: ${String(e?.message || e)}`);
    }
}

/** The books the host's last activation answer drew from, for this chat. */
function loreActivatedBooks(chatId) {
    const hit = loreActivated.get(chatId);
    return hit && Array.isArray(hit.books) ? hit.books : [];
}

/** Last resort: no pool yet (fresh chat, no generation has run). Build one from the API. */
async function loreBuildPoolFromApi(chatId) {
    if (loreBooksDenied) return [];
    try {
        // Only the books this chat actually draws on — the ones its live entries come from. Listing
        // every book the user owns (as an earlier version did) let a fight in one world pull another world's lore.
        await loreActivatedIds(chatId);
        const books = loreActivatedBooks(chatId);
        if (!books.length) return [];
        const out = [];
        for (const id of books) {
            // The host gives at most 200 entries per request: page through until the book's total is read (CLN1-1). A world's location books
            // can hold well over a thousand entries, so there is no other end; the interceptor's pool has none either.
            for (let offset = 0; ;) {
                const res = await spindle.world_books.entries.list(id, { limit: 200, offset, ...userOpt() });
                const entries = Array.isArray(res?.data) ? res.data : [];
                for (const e of entries) {
                    const n = loreNormEntry({ ...e, world_book_id: e?.world_book_id || id }, chatId);
                    if (n) out.push(n);
                }
                offset += entries.length;
                if (!entries.length || offset >= (Number(res?.total) || 0)) break;
            }
        }
        if (out.length) await setLorePool(chatId, out.map(e => ({ ...e, selective_logic: e.selectiveLogic, case_sensitive: e.caseSensitive, match_whole_words: e.wholeWords, use_regex: e.useRegex, order_value: e.order, world_book_id: e.book })));
        return out.length ? getLorePool(chatId) : out;
    } catch (e) {
        const msg = String(e?.message || e);
        if (/^PERMISSION_DENIED/.test(msg)) loreBooksDenied = true;
        else spindle.log.warn(`[RPG Companion HMS] Could not read world books: ${msg}`);
        return [];
    }
}

/** Recent chat text, used as the scan surface when the host cannot tell us what fired. */
function loreHistoryText(chat, depth = limitOf('lore.scanDepth')) {
    try {
        return visibleHistory(chat || []).slice(-depth).map(m => textOf(m.content)).join('\n');
    } catch { return ''; }
}

/**
 * The lore block for a side call.
 *
 * `sceneText` is whatever this particular call is about that the chat does not know yet —
 * the enemy roster, the declared action, the round log. It is matched on top of the base so
 * a fight pulls in its own vocabulary's lore.
 */
async function buildLoreBlock(chatId, { chat = null, sceneText = '', where = 'call', limitChars = null, limitEntries = null } = {}) {
    const cfg = loreCfg();
    if (!cfg.enabled) return '';
    try {
        let pool = getLorePool(chatId);
        if (!pool.length) pool = await loreBuildPoolFromApi(chatId);
        if (!pool.length) return '';

        const byId = new Map(pool.map(e => [e.id, e]));
        const chosen = new Map();
        const add = (e, why) => { if (e && e.content && !chosen.has(e.id)) chosen.set(e.id, { ...e, why }); };

        // 1. What the host says is live for this chat right now.
        const ids = await loreActivatedIds(chatId);
        if (ids && ids.length) {
            for (const id of ids) add(byId.get(id), 'active');
        } else {
            // No host answer: approximate it. Constants always, then history matches.
            const hist = loreHistoryText(chat);
            for (const e of pool) {
                if (e.constant) add(e, 'constant');
                else if (hist && loreEntryHits(e, hist)) add(e, 'history');
            }
        }

        // 2. This call's own text — the part the chat has not seen.
        const scene = String(sceneText || '').trim();
        if (cfg.matchSceneTerms && scene) {
            for (const e of pool) if (!chosen.has(e.id) && loreEntryHits(e, scene)) add(e, 'scene');
        }
        if (!chosen.size) return '';

        // Scene matches earn their place — they are why this call differs from the chat.
        const rank = { scene: 0, active: 1, constant: 2, history: 3 };
        const list = [...chosen.values()].sort((a, b) =>
            (rank[a.why] - rank[b.why]) || (a.order - b.order) || (b.priority - a.priority));

        const maxEntries = Math.max(1, Number(limitEntries ?? cfg.maxEntries) || 20);
        const maxChars = Math.max(500, Number(limitChars ?? cfg.maxChars) || 6000);
        const parts = [];
        const names = [];
        let used = 0;
        for (const e of list) {
            if (parts.length >= maxEntries) break;
            const label = e.comment || (e.key[0] ? e.key.slice(0, 3).join(', ') : 'Lore');
            let piece = `[${label}]\n${e.content.trim()}`;
            if (!parts.length && piece.length > maxChars) piece = piece.slice(0, maxChars) + '\n…';      // the first entry obeys the limit too (PRM-14)
            if (used + piece.length > maxChars && parts.length) break;
            parts.push(piece);
            names.push(label);
            used += piece.length + 2;
        }
        if (!parts.length) return '';

        loreLastReport.set(chatId, { at: Date.now(), where, names });
        trimOldest(loreLastReport, LORE_POOL_MAX_CHATS);

        return `Here is the established lore for this world. Treat it as true and binding — it is the same world information the story itself runs on, and it outranks your own assumptions about the setting:\n<lore>\n${parts.join('\n\n')}\n</lore>\n\n`;
    } catch (e) {
        spindle.log.warn(`[RPG Companion HMS] Lore context failed, continuing without it: ${String(e?.message || e)}`);
        return '';
    }
}

/**
 * Everything about a fight the chat history does not already carry.
 *
 * The HUD goes in whole, and that is the point. Every HMS core says the same thing: each line
 * is a KEYWORD CARRIER, and printing it is what keeps its entry loaded. Abilities, Skills,
 * System/Magic/Gate, Classes, Racial Lvl, Equipment, [AUTHORITY], [SPIRIT CONTRACT], Martial
 * Style, Blessings and the whole ◆ location path are all carriers. Feeding the HUD to the
 * matcher is therefore the same act the engine performs every turn — the fight loads exactly
 * the entries the bot itself would have loaded, instead of only what the last few messages said (Settings → Limits → Messages scanned for lorebook keys).
 */
function loreSceneTextFromEncounter(enc, extra = '', hud = null) {
    const bits = [];
    if (hud && Array.isArray(hud.lines)) for (const l of hud.lines) bits.push(String(l?.text || ''));
    if (!isPlainObject(enc)) { if (extra) bits.push(String(extra)); return bits.filter(Boolean).join('\n'); }
    const cs = isPlainObject(enc.combatStats) ? enc.combatStats : {};
    for (const c of [...(cs.party || []), ...(cs.enemies || [])]) {
        if (!isPlainObject(c)) continue;
        bits.push(c.name || '');
        if (c.description) bits.push(String(c.description));
        if (c.power) bits.push(String(c.power));
        for (const k of ['physical', 'magical', 'abilities', 'attacks', 'spells']) {
            for (const a of (Array.isArray(c[k]) ? c[k] : [])) bits.push(typeof a === 'string' ? a : String(a?.name || ''));
        }
        for (const it of (Array.isArray(c.items) ? c.items : [])) bits.push(String(it));
    }
    if (cs.environment) bits.push(String(cs.environment));
    for (const e of (Array.isArray(enc.log) ? enc.log.slice(-3) : [])) bits.push(`${e?.action || ''} ${e?.result || ''}`);
    if (extra) bits.push(String(extra));
    return bits.filter(Boolean).join('\n');
}

function loreReportFor(chatId) {
    const r = loreLastReport.get(chatId);
    return r && Array.isArray(r.names) && r.names.length ? r : null;
}

// ───────────────────────────── The engine core in combat ─────────────────────────────
//
// An HMS bot keeps its engine in the card — the rank hierarchy, STATE IS GOD, the lethality
// gate, and the world's own physics for how a fight is decided. The card was always passed to
// the fight calls, but it was passed as "information available to you about the characters",
// which frames a rules engine as flavour text. The model read a 900-line simulator as a
// character description and then resolved the fight on generic RPG instincts instead.
//
// So the core is sent as what it is: the engine, and binding on the fight. What makes this
// safe is that the fight calls never render a HUD — RANK 1 governs a turn of the story, and a
// side call is not one. The directive below says so explicitly, so the core's combat law
// applies without the model trying to print a WORLD STATE block into a JSON response.

const HMS_LAW_MARKERS = [
    [/matchup triangle/i, 'the Matchup Triangle (Sword God ▸ North God ▸ Water God ▸ Sword God) biases the clash, and a large rank gap still overrides it'],
    // Must be a real Touki system, not a passing mention — the Overlord core names "Touki: None"
    // only as an example of a value that reads as absence but still renders.
    [/touki\s*[/(]?\s*battle aura|Touki:\s*\[Active/i, 'Touki decides who survives a physical blow, and Touki: None means genuinely fragile'],
    [/no[- ]regrowth|can never regrow/i, 'the no-regrowth law: what is lost is tagged Permanent on the spot and no healing restores it'],
    [/level gap is physics|level-gap/i, 'level gap is physics — no saves, no exceptions'],
    [/tier power scale|super-?tier/i, 'the tier ladder and the Super-Tier slot table decide what a caster can actually do'],
    [/karma firewall/i, 'the Karma Firewall: Karma has no sensory presence and no divination reads it'],
    [/system lockouts|martial arts\s+new world natives only/i, 'the system lockouts — Martial Arts, Wild Magic, Talents and Runecraft are gated by origin and never granted around'],
    [/\[authority:/i, 'Authorities, Divine Protections and the Oil-and-Water rule'],
    [/spirit contract/i, 'Spirit Contracts are granted, never inferred'],
    [/plan gate|the four tests/i, 'the PLAN GATE and its four tests, which outrank the dice: a plan failing a test is not rolled for'],
    [/the freeze|class points|private points/i, 'School Law — the freeze, the arithmetic, and the expulsion gate'],
    [/drain syndrome/i, 'the Drain Syndrome clock and the Outworlder mana lock'],
    [/return by death/i, 'Return by Death governs the aftermath of a death, never whether the kill lands'],
    [/lethality gate/i, 'the LETHALITY GATE: decide fatal-or-not on world physics first, and never stall a fatal blow across turns']
];

/** Name the engine, when the core says plainly what it is. */
function hmsEngineName(core) {
    const m = String(core).match(/\[ABSOLUTE PRIORITY[^\]]*\]|\[HMS[^\]]*\]/i);
    if (m) {
        const t = m[0].replace(/[[\]]/g, '').replace(/ABSOLUTE PRIORITY\s*—?\s*/i, '').replace(/\s*—\s*RANK:.*/i, '').trim();
        if (t) return t;
    }
    if (/YGGDRASIL Engine/i.test(core)) return 'HMS CORE (YGGDRASIL Engine)';
    if (/Six-Faced World/i.test(core)) return 'HMS Render Engine (Six-Faced World)';
    if (/Advanced Nurturing High School|ANHS/i.test(core)) return 'HMS Render Engine (ANHS)';
    if (/Od Lagna|World of Re:Zero/i.test(core)) return 'HMS Render Engine (Re:Zero)';
    return 'the HMS engine';
}

/**
 * The core, framed as law for a fight.
 *
 * `renders` is false for the JSON calls (setup, rounds) — they must not try to print a HUD.
 * The aftermath posts to the chat as a real turn, so there it is true and RANK 1 applies in full.
 */
async function hmsEngineBlock(chatId, { renders = false } = {}) {
    const cfg = isPlainObject(settings.hmsCore) ? { ...DEFAULT_SETTINGS.hmsCore, ...settings.hmsCore } : { ...DEFAULT_SETTINGS.hmsCore };
    if (!cfg.inCombat) return '';
    try {
        const core = (await resolveMacros('{{description}}\n{{personality}}', chatId)).trim();
        if (!core || core.length < 200) return '';   // not an engine card; the normal path covers it
        const cap = Math.max(2000, Number(cfg.maxChars) || 60000);
        const body = core.length > cap ? core.slice(0, cap) + '\n\n[…core truncated to fit the budget…]' : core;
        const name = hmsEngineName(core);
        const laws = HMS_LAW_MARKERS.filter(([re]) => re.test(core)).map(([, t]) => t);

        let out = `This world runs on ${name}. Its core follows, in full. It is not a character description and not flavour — it is the simulator this story is resolved by, and it is BINDING on this fight:\n<engine>\n${body}\n</engine>\n\n`;
        out += 'HOW THE CORE APPLIES TO THIS CALL:\n';
        out += '- Resolve this fight by the core\'s own law, never by generic RPG or D&D instinct. Where the core states how power is compared, that comparison decides the outcome.\n';
        out += '- STATE IS GOD. The WORLD STATE HUD quoted below is true. Never contradict it, never soften it, never invent a value it does not carry.\n';
        out += '- NO PLOT ARMOUR, for the protagonist and for allies alike. A gap the core calls physics is physics. Equally, never manufacture a threat the core\'s own numbers do not support.\n';
        if (laws.length) out += `- This core's combat law specifically includes ${laws.join('; ')}. Apply all of it.\n`;
        if (renders) {
            out += '- This reply IS a turn of the story, so RANK 1 applies in full: render the WORLD STATE HUD first, then the *** rule, then the prose, exactly as the core specifies.\n';
        } else {
            out += '- This call is NOT a turn of the story. It returns only the JSON asked for below. Do NOT render a WORLD STATE HUD, do NOT write the *** rule, and do NOT write prose. RANK 1 governs story turns; this is a side calculation feeding the player\'s fight window. Every other law in the core still applies to what you decide here.\n';
        }
        return out + '\n';
    } catch (e) {
        spindle.log.warn(`[RPG Companion HMS] Could not read the engine core: ${String(e?.message || e)}`);
        return '';
    }
}

// ───────────────────────────── Memory (Cortex + long-term) ─────────────────────────────
//
// The host feeds the chat's own reply from the Memory Cortex and the vectorised chunk store
// through {{memories}} during prompt assembly. A quiet call gets neither, so a fight knew only
// the last few messages — it could not know who this enemy is to you, or what was sworn forty
// replies ago. Retrieval, not a bigger history window, is the answer: the Cortex already ranks
// by salience, recency and entity context, so we ask it about THIS fight and take the top few.

let memoriesDenied = false;
let memoryLastReport = new Map();

function memCfg() {
    const c = isPlainObject(settings.memory) ? settings.memory : {};
    return { ...DEFAULT_SETTINGS.memory, ...c };
}

function memDenied(e) {
    const msg = String(e?.message || e);
    if (/PERMISSION_DENIED|memories/i.test(msg) && /permission/i.test(msg)) {
        if (!memoriesDenied) {
            memoriesDenied = true;
            spindle.log.info('[RPG Companion HMS] No "memories" permission: fights and the tracker run without long-term memory. Grant it in the Extensions panel.');
        }
        return true;
    }
    return false;
}

/**
 * Long-term context for a side call.
 * `queryText` is what this call is about — the enemy roster, the declared action, the scene.
 */
async function buildMemoryBlock(chatId, { queryText = '', where = 'call' } = {}) {
    const cfg = memCfg();
    if (!cfg.enabled || memoriesDenied || !chatId || chatId === SANDBOX_ID) return '';
    if (!spindle.memories) return '';
    const q = String(queryText || '').trim().slice(0, 2000);
    const parts = [];
    const names = [];

    if (cfg.cortex) {
        try {
            const res = await spindle.memories.cortex.query({
                ...userOpt(),
                chatId, queryText: q || 'the current scene',
                topK: Math.max(1, Number(cfg.topK) || 6),
                includeConsolidations: true, includeRelationships: true
            });
            const mems = Array.isArray(res?.memories) ? res.memories : [];
            if (mems.length) {
                parts.push(mems.map(m => `- ${String(m?.content || '').trim()}`).filter(l => l.length > 2).join('\n'));
                names.push(`${mems.length} cortex`);
            }
            const ents = Array.isArray(res?.entityContext) ? res.entityContext : [];
            if (ents.length) {
                const list = ents.slice(0, 12).map(e => {
                    const n = String(e?.name || '').trim();
                    const fl = Array.isArray(e?.topFacts) ? e.topFacts : Array.isArray(e?.facts) ? e.facts : [];
                    const facts = fl.slice(-2).join('; ');
                    const st = e?.status && e.status !== 'active' ? ` [${e.status}]` : '';
                    return n ? `- ${n}${st}${facts ? `: ${facts}` : ''}` : '';
                }).filter(Boolean);
                if (list.length) { parts.push(`Who and what is involved:\n${list.join('\n')}`); names.push(`${list.length} entities`); }
            }
            if (res?.arcContext) { parts.push(`The story so far: ${String(res.arcContext).trim()}`); names.push('arc'); }
        } catch (e) { if (!memDenied(e)) spindle.log.warn(`[RPG Companion HMS] Cortex query failed: ${String(e?.message || e)}`); }
    }

    if (cfg.longTerm && !memoriesDenied) {
        try {
            const payload = await spindle.memories.chatMemory.get(chatId, { topK: Math.max(1, Number(cfg.topK) || 6), ...userOpt() });
            const chunks = Array.isArray(payload?.chunks) ? payload.chunks : (Array.isArray(payload) ? payload : []);
            const text = chunks.map(c => String(c?.content || '').trim()).filter(Boolean);
            if (text.length) { parts.push(`Earlier in this story:\n${text.map(t => `- ${t}`).join('\n')}`); names.push(`${text.length} chunks`); }
        } catch (e) { if (!memDenied(e)) spindle.log.warn(`[RPG Companion HMS] Long-term memory failed: ${String(e?.message || e)}`); }
    }

    if (!parts.length) return '';
    let body = parts.join('\n\n');
    const cap = Math.max(500, Number(cfg.maxChars) || 4000);
    if (body.length > cap) body = body.slice(0, cap) + '\n…';

    memoryLastReport.set(chatId, { at: Date.now(), where, names });
    trimOldest(memoryLastReport, LORE_POOL_MAX_CHATS);

    return `What this story already established. This is recalled history, not the present scene — treat it as true, and do not re-narrate it:\n<memory>\n${body}\n</memory>\n\n`;
}

function memoryReportFor(chatId) {
    const r = memoryLastReport.get(chatId);
    return r && Array.isArray(r.names) && r.names.length ? r : null;
}

// ───────────────────────────── Prompt building (ported) ─────────────────────────────

function buildUserStatsJSONInstruction(young = false) {
    const cfg = settings.trackerConfig.userStats;
    const asked = (cfg.customStats || []).filter(s => s && s.enabled && s.name);
    const enabledStats = young ? relCalm(asked) : asked;      // nobody under 18 is asked how aroused they are
    const displayMode = cfg.statsDisplayMode || 'percentage';

    let s = '{\n  "stats": [\n';
    enabledStats.forEach((stat, i) => {
        const comma = i < enabledStats.length - 1 ? ',' : '';
        const range = displayMode === 'number' ? `0 to ${stat.maxValue || 100}` : '0 to 100 (percentage)';
        s += `    {"id": "${stat.id}", "name": "${stat.name}", "value": X}${comma}  // ${range}\n`;
    });
    s += '  ],\n';

    if (cfg.statusSection?.enabled) {
        const lines = [];
        if (cfg.statusSection.showMoodEmoji) lines.push('    "mood": "Mood Emoji"');
        for (const field of cfg.statusSection.customFields || []) {
            const lower = String(field).toLowerCase();
            lines.push(`    "${toFieldKey(lower)}": "[${lower}]"`);
        }
        s += '  "status": {\n' + lines.join(',\n') + '\n  },\n';
    }

    if (cfg.skillsSection?.enabled) {
        const named = (cfg.skillsSection.customFields || []).filter(Boolean);
        if (named.length) {
            s += '  "skills": [\n' + named.map((n, i) => `    {"name": "${n}"}${i < named.length - 1 ? ',' : ''}`).join('\n') + '\n  ],\n';
        } else {
            s += '  "skills": [\n    {"name": "Skill1"},\n    {"name": "Skill2"}\n  ],\n';
        }
    }

    if (settings.showInventory) {
        s += '  "inventory": {\n';
        s += '    "onPerson": [\n      {"name": "Item1", "quantity": X},\n      {"name": "Item2", "quantity": X}\n    ],\n';
        s += '    "clothing": [\n      {"name": "Clothing1"}\n    ],\n';
        s += '    "stored": {\n      "Location1": [\n        {"name": "Item", "quantity": X}\n      ]\n    },\n';
        s += '    "assets": [\n      {"name": "Asset1", "location": "Location"}\n    ]\n';
        s += '  },\n';
    }

    s += '  "quests": {\n    "main": {"title": "Quest title"},\n    "optional": [\n      {"title": "Quest1"},\n      {"title": "Quest2"}\n    ]\n  }\n}';
    return s;
}

function buildInfoBoxJSONInstruction() {
    const w = settings.trackerConfig.infoBox.widgets || {};
    const parts = [];
    if (w.date?.enabled) parts.push(`  "date": {"value": "${w.date.format || 'Weekday, Month, Year'}"}`);
    if (w.weather?.enabled) parts.push(`  "weather": {"emoji": "Weather Emoji", "forecast": "Forecast"}  // ${WEATHER_KEYWORDS_HINT}`);
    if (w.temperature?.enabled) parts.push(`  "temperature": {"value": X, "unit": "${w.temperature.unit === 'F' ? 'F' : 'C'}"}`);
    if (w.time?.enabled) parts.push('  "time": {"start": "TimeStart", "end": "TimeEnd"}');
    if (w.location?.enabled) parts.push('  "location": {"value": "Location"}');
    if (w.recentEvents?.enabled) parts.push('  "recentEvents": ["Event1", "Event2", "Event3"]');
    return '{\n' + parts.join(',\n') + '\n}';
}

function buildCharactersJSONInstruction(hms = false, young = false) {
    const pc = settings.trackerConfig.presentCharacters;
    const fields = (pc.customFields || []).filter(f => f && f.enabled && f.name);
    // In HMS chats People tracks how everyone feels, so the old relationship word would say it twice,
    // and per-character stats (Health, Arousal…) are off unless asked for: they cost tokens and
    // must never be asked of a child-appearing character.
    const relEnabled = pc.relationships?.enabled !== false && !(hms && relCfg().on);
    const thoughts = pc.thoughts;
    const listed = pc.characterStats?.enabled && !(hms && !(settings.hmsSystems && settings.hmsSystems.characterStats)) ? (pc.characterStats.customStats || []).filter(s => s && s.enabled && s.name) : [];
    const charStats = young ? relCalm(listed) : listed;

    let s = '[\n  {\n    "name": "CharacterName",\n    "emoji": "Character Emoji"';
    if (fields.length) {
        s += ',\n    "details": {\n';
        fields.forEach((f, i) => {
            s += `      "${toSnakeCase(f.name)}": "${f.description}"${i < fields.length - 1 ? ',' : ''}\n`;
        });
        s += '    }';
    }
    if (relEnabled) {
        if (pc.relationshipFree) {
            const eg = (pc.relationshipFields || []).slice(0, 6).join(', ');
            s += `,\n    "relationship": {"status": "their bond with the protagonist in 1-3 words as the story frames it${eg ? ` (e.g. ${eg})` : ''} — not a romance label unless the story is romantic"}`;
        } else {
            s += ',\n    "relationship": {"status": "(choose one: ' + (pc.relationshipFields || []).join('/') + ')"}';
        }
    }
    if (charStats.length) {
        s += ',\n    "stats": [\n';
        charStats.forEach((st, i) => {
            s += `      {"name": "${st.name}", "value": X}${i < charStats.length - 1 ? ',' : ''}\n`;
        });
        s += '    ]';
    }
    if (thoughts?.enabled) {
        s += `,\n    "thoughts": {"content": "${thoughts.description || 'Internal monologue'}"}`;
    }
    s += '\n  }\n]';
    return s;
}

function indentNested(json) {
    return json.split('\n').map((line, i) => (i === 0 ? line : '  ' + line)).join('\n');
}

const SHEET_ABILS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const SHEET_SKILLS = ['acrobatics', 'animal', 'arcana', 'athletics', 'deception', 'history', 'insight', 'intimidation', 'investigation', 'medicine', 'nature', 'perception', 'performance', 'persuasion', 'religion', 'sleight', 'stealth', 'survival'];

function dndSheetClean(raw) {
    const r = isPlainObject(raw) ? raw : {};
    const scores = {}, saves = {}, skills = {};
    const cap = settings.dnd && settings.dnd.uncapped ? 999 : 30;
    for (const a of SHEET_ABILS) {
        const v = Number(r.scores && r.scores[a]);
        // "No cap on stats" lets a god or a dragon go past 30
        scores[a] = Number.isFinite(v) ? Math.max(1, Math.min(cap, Math.round(v))) : (Number(settings.classicStats && settings.classicStats[a]) || 10);
        saves[a] = !!(r.saves && r.saves[a]);
    }
    for (const k of SHEET_SKILLS) { const v = Number(r.skills && r.skills[k]); skills[k] = v === 1 || v === 2 ? v : 0; }
    const lv = Number(r.level);
    return { scores, saves, skills, level: Number.isFinite(lv) ? Math.max(1, Math.min(cap, Math.round(lv))) : (Number(settings.level) || 1) };
}

/** The chat's D&D sheet. A chat without one starts from the global stats that predate per-chat sheets. */
function dndSheetFor(chatId) {
    const st = chatId ? chatStateCache.get(chatId) : null;
    return dndSheetClean(st && st.dnd);
}

function buildAttributesString(chatId) {
    const cfg = settings.trackerConfig.userStats;
    const attrs = (cfg.rpgAttributes || []).filter(a => a && a.enabled && a.name && a.id);
    const sheet = dndSheetFor(chatId);
    const parts = attrs.map(a => `${a.name} ${sheet.scores[a.id] ?? settings.classicStats[a.id] ?? 10}`);
    if (cfg.showLevel !== false) parts.push(`LVL ${sheet.level}`);
    return parts.join(', ');
}

function shouldSendAttributes() {
    const cfg = settings.trackerConfig.userStats;
    return !!(cfg.alwaysSendAttributes && cfg.showRPGAttributes !== false);
}

function diceLine(userName, withAttributes, chatId) {
    const roll = settings.lastDiceRoll;
    if (!roll) return '';
    if (settings.dnd && settings.dnd.enabled === false) return '';
    if (roll.chatId && chatId && roll.chatId !== chatId) return '';   // rolled in another chat
    if (roll.label && roll.breakdown) {
        const dc = Number(roll.dc) > 0 ? ` against DC ${roll.dc} \u2014 ${roll.outcome === 'success' ? 'a success' : 'a failure'}` : '';
        return `${userName} rolled ${roll.label}: ${roll.breakdown} = ${roll.total}${dc}. Use this result for the attempt it was rolled for. It decides how well the attempt goes, within what the story allows; it never makes the impossible possible.\n\n`;
    }
    return withAttributes
        ? `${userName} rolled ${roll.total} on the last ${roll.formula} roll. Based on their attributes, decide whether they succeeded or failed the action they attempted.\n\n`
        : `${userName} rolled ${roll.total} on the last ${roll.formula} roll. Decide whether they succeeded or failed the action they attempted.\n\n`;
}

/**
 * A dice roll belongs to the player's turn it was first sent with (PRM-3): a swipe or regenerate of that turn
 * is asked with it again, and the next player message ends it. `chat` is the live chat (a reply being redone left out).
 * The turn is written into the roll itself (`usedOn`: the player message id, '' when there was none) and saved with the
 * settings, so a restart does not give the roll a second turn (H2B-27).
 */
function lastUserIdOf(chat) { for (let i = (chat || []).length - 1; i >= 0; i--) if (chat[i] && chat[i].role === 'user') return chat[i].id; return null; }
function diceRollStale(chatId, chat) {
    const roll = settings.lastDiceRoll;
    if (!roll || !chatId || (roll.chatId && roll.chatId !== chatId)) return false;
    return typeof roll.usedOn === 'string' && roll.usedOn !== (lastUserIdOf(chat) || '');
}
async function diceRollUsed(chatId, chat) {
    const roll = settings.lastDiceRoll;
    if (!roll || !chatId || (roll.chatId && roll.chatId !== chatId)) return;
    if (typeof roll.usedOn === 'string') return;
    roll.usedOn = lastUserIdOf(chat) || '';
    await saveSettings();
}
/** The panel keeps its own settings copy and sends it whole with every change, so a roll the backend has used and ended can
 *  come back in it (H2B-26, H2S-18). The timestamp of the newest ended roll is saved with the settings (`lastDiceEndedAt`),
 *  so a restart does not forget it either. */
function diceRollEnd() {
    const roll = settings.lastDiceRoll;
    if (roll && typeof roll.timestamp === 'number') settings.lastDiceEndedAt = Math.max(settings.lastDiceEndedAt || 0, roll.timestamp);
    settings.lastDiceRoll = null;
}
/** The roll to keep when the panel saves its settings copy: its own roll only when it is newer than the saved roll and than
 *  the last ended one (or a clear). `current` and `endedAt` are the backend's values from before the panel's copy was taken. */
function dicePanelRoll(panelRoll, current, endedAt) {
    if (!panelRoll) return null;                                  // the player cleared it
    const ts = panelRoll.timestamp;
    if (typeof ts !== 'number') return panelRoll;
    const known = Math.max(endedAt || 0, current && typeof current.timestamp === 'number' ? current.timestamp : 0);
    return ts <= known ? (current || null) : panelRoll;           // the backend's value: ended, or the same roll with its `usedOn`
}

function enabledTrackerKeys() {
    const keys = [];
    if (settings.showUserStats) keys.push('userStats');
    if (settings.showInfoBox) keys.push('infoBox');
    if (isPresentCharactersEnabled()) keys.push('characters');
    return keys;
}

/** For the chat `chatId` (its own D&D sheet and dice roll). `withDice` (RV-4): the roll line goes only into the main reply's request (the interceptor), never into the tracker-only calls that come after the attempt was narrated. */
function generateTrackerInstructions(userName, includeContinuation, includeAttributes, locks = null, withDice = false, young = false, chatId = null) {
    const keys = enabledTrackerKeys();
    if (!keys.length) return '';

    let s = '\nAt the start of every reply, you must attach an update to the trackers in EXACTLY the JSON format shown below as a single unified JSON object containing all enabled tracker fields. ';
    if (settings.customTrackerInstructionsPrompt) {
        s += settings.customTrackerInstructionsPrompt.replace(/{userName}/g, userName);
    } else {
        s += `Replace X with actual numbers (e.g., 69) and replace all placeholders with concrete in-world details that ${userName} perceives about the current scene and the present characters. For example: "Location" becomes "Forest Clearing", "Mood Emoji" becomes "😊". DO NOT include ${userName} in the characters section, only NPCs. `;
        s += 'Consider the last trackers in the conversation (if they exist). Manage them accordingly and realistically; raise, lower, change, or keep the values unchanged based on the user\'s actions, the passage of time, and logical consequences.';
    }

    s += '\n\nFORMAT:\n\nProvide EXACTLY ONE JSON code block with ALL tracker sections wrapped in a single object:\n\n```json\n{\n';
    const blocks = [];
    if (settings.showUserStats) blocks.push('  "userStats": ' + indentNested(buildUserStatsJSONInstruction(young)));
    if (settings.showInfoBox) blocks.push('  "infoBox": ' + indentNested(buildInfoBoxJSONInstruction()));
    if (isPresentCharactersEnabled()) blocks.push('  "characters": ' + indentNested(buildCharactersJSONInstruction(false, young)));
    s += blocks.join(',\n');
    s += '\n}\n```\n\nDo NOT output multiple separate JSON objects. Everything must be in ONE unified object with the keys shown above.';
    if (hasAnyLock(locks)) s += LOCK_INSTRUCTION;
    if (young) s += '\n\n' + relYoungLine(userName);

    if (includeContinuation) {
        if (settings.customTrackerContinuationPrompt) {
            s += '\n\n' + settings.customTrackerContinuationPrompt + '\n\n';
        } else {
            s += '\n\nAfter updating the trackers, continue directly from where the last message in the chat history left off. Ensure the trackers you provide naturally reflect and influence the narrative. Character behavior, dialogue, and story events should acknowledge these conditions when relevant, such as fatigue affecting the protagonist\'s performance, low hygiene influencing their social interactions, environmental factors shaping the scene, a character\'s emotional state coloring their responses, and so on. Remember, all bracketed placeholders (e.g., [Location], [Mood Emoji]) MUST be replaced with actual content without the square brackets.\n\n';
        }
    }

    const withAttrs = includeAttributes && shouldSendAttributes();
    if (withAttrs) s += `${userName}'s attributes: ${buildAttributesString(chatId)}\n`;
    if (withDice) s += diceLine(userName, withAttrs, chatId);
    return s;
}

const HMS_STYLE_WALL = ' Keep the WORLD STATE HUD and everything above the *** wall as plain text; styling belongs to the prose below it.';

function extraFeaturePrompts(hms = false, userName = null) {
    const out = [];
    if (settings.enableHtmlPrompt) out.push(`- ${settings.customHtmlPrompt || DEFAULT_HTML_PROMPT}${hms ? HMS_STYLE_WALL : ''}`);
    // Dialogue markers replace the old font-colour tags: the colours are then drawn, not written.
    const marks = dialogueMarkPrompt(userName);
    if (marks) out.push(`- ${marks}`);
    else if (settings.enableDialogueColoring) out.push(`- ${settings.customDialogueColoringPrompt || DEFAULT_DIALOGUE_COLORING_PROMPT}${hms ? HMS_STYLE_WALL : ''}`);
    const freeEmoji = emojiFreePrompt(!!marks);
    if (freeEmoji) out.push(`- ${freeEmoji}`);
    const papers = papersPrompt(userName);
    if (papers) out.push(`- ${papers}`);
    if (settings.enableDeceptionSystem) out.push(`- ${settings.customDeceptionPrompt || DEFAULT_DECEPTION_PROMPT}`);
    if (settings.enableOmniscienceFilter) out.push(settings.customOmnisciencePrompt || DEFAULT_OMNISCIENCE_FILTER_PROMPT);
    if (settings.enableSpotifyMusic) out.push(`- ${settings.customSpotifyPrompt || DEFAULT_SPOTIFY_PROMPT} ${SPOTIFY_FORMAT_INSTRUCTION}`);
    // HMS engines forbid ending on options (Law 6: World, not GM), so CYOA stands down there.
    if (settings.enableCYOA && !hms) out.push(`- ${settings.customCYOAPrompt || DEFAULT_CYOA_PROMPT}`);
    return out;
}

// Readable summary of committed data (separate mode context)
function formatTrackerDataForContext(data, trackerType, userName) {
    if (!data) return '';
    const getValue = (field) => {
        if (field === null || field === undefined) return '';
        if (isPlainObject(field) && 'value' in field) return getValue(field.value);
        if (typeof field !== 'object') return String(field);
        if (Array.isArray(field)) return field.map(getValue).filter(Boolean).join(', ');
        if ('mood' in field) {
            const parts = [];
            const mood = getValue(field.mood);
            if (mood) parts.push(mood);
            for (const [k, v] of Object.entries(field)) {
                if (k === 'mood') continue;
                const fv = getValue(v);
                if (fv && fv !== 'None') parts.push(fv);
            }
            return parts.join(' - ');
        }
        if ('name' in field) {
            const name = getValue(field.name);
            return 'quantity' in field && field.quantity > 1 ? `${name} (x${field.quantity})` : name;
        }
        if ('title' in field) return getValue(field.title);
        if ('start' in field && 'end' in field) return `${getValue(field.start)} - ${getValue(field.end)}`;
        if ('emoji' in field && 'forecast' in field) return `${getValue(field.emoji)} ${getValue(field.forecast)}`;
        const keys = Object.keys(field);
        if (keys.length > 0 && keys.length <= 3) {
            const vals = keys.map(k => { const v = getValue(field[k]); return v ? `${k}: ${v}` : null; }).filter(Boolean);
            if (vals.length) return vals.join(', ');
        }
        return '';
    };

    let f = '';
    if (trackerType === 'userStats') {
        f += `${userName}'s Stats:\n`;
        const cfg = settings.trackerConfig.userStats;
        const displayMode = cfg.statsDisplayMode || 'percentage';
        const maxOf = (id) => (cfg.customStats || []).find(s => s.id === id)?.maxValue || 100;
        if (Array.isArray(data.stats)) {
            for (const stat of data.stats) {
                if (!stat || stat.value === undefined) continue;
                const name = stat.name || stat.id || 'Unknown';
                const id = stat.id || String(name).toLowerCase();
                f += `${name}: ${displayMode === 'number' ? `${stat.value}/${maxOf(id)}` : stat.value}\n`;
            }
        }
        if (data.status) f += `Status: ${getValue(data.status)}\n`;
        if (Array.isArray(data.skills)) {
            const list = data.skills.map(getValue).filter(Boolean).join(', ');
            if (list) f += `Skills: ${list}\n`;
        }
        if (data.inventory) {
            const inv = data.inventory;
            const line = (label, arr) => {
                if (Array.isArray(arr) && arr.length) {
                    const items = arr.map(getValue).filter(Boolean);
                    if (items.length) f += `${label}: ${items.join(', ')}\n`;
                }
            };
            line('On Person', inv.onPerson);
            line('Clothing', inv.clothing);
            if (isPlainObject(inv.stored)) for (const [loc, items] of Object.entries(inv.stored)) line(loc, items);
            line('Assets', inv.assets);
        }
        if (data.quests) {
            const main = getValue(data.quests.main);
            if (main) f += `Main Quest: ${main}\n`;
            if (Array.isArray(data.quests.optional) && data.quests.optional.length) {
                const list = data.quests.optional.map(getValue).filter(Boolean);
                if (list.length) f += `Optional Quests: ${list.join(', ')}\n`;
            }
        }
    } else if (trackerType === 'infoBox') {
        f += 'Info Box:\n';
        const known = ['location', 'date', 'time', 'weather', 'temperature'];
        for (const k of known) {
            if (data[k]) f += `${k.charAt(0).toUpperCase() + k.slice(1)}: ${getValue(data[k])}\n`;
        }
        for (const [k, v] of Object.entries(data)) {
            if (known.includes(k)) continue;
            const val = getValue(v);
            if (val) f += `${k.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase()).trim()}: ${val}\n`;
        }
    } else if (trackerType === 'characters' && Array.isArray(data)) {
        f += 'Present Characters:\n';
        for (const ch of data) {
            f += `- ${getValue(ch.name) || 'Unknown'}:\n`;
            if (isPlainObject(ch.details)) {
                for (const [k, v] of Object.entries(ch.details)) {
                    const val = getValue(v);
                    if (val) f += `  ${k.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase())}: ${val}\n`;
                }
            }
            const rel = ch.relationship || ch.Relationship;
            if (rel) {
                const rv = isPlainObject(rel) && 'status' in rel ? getValue(rel.status) : getValue(rel);
                if (rv) f += `  Relationship: ${rv}\n`;
            }
            if (ch.thoughts) {
                const tv = isPlainObject(ch.thoughts) && 'content' in ch.thoughts ? getValue(ch.thoughts.content) : getValue(ch.thoughts);
                if (tv) f += `  Thoughts: ${tv}\n`;
            }
            if (Array.isArray(ch.stats) && ch.stats.length) {
                const list = ch.stats.map(s => (s && s.name !== undefined ? `${s.name}: ${s.value}` : null)).filter(Boolean).join(', ');
                if (list) f += `  Stats: ${list}\n`;
            }
        }
    }
    return f;
}

function generateContextualSummary(chatId, committed, userName) {
    let summary = '';
    if (settings.showUserStats && committed.userStats) summary += formatTrackerDataForContext(committed.userStats, 'userStats', userName) + '\n';
    if (settings.showInfoBox && committed.infoBox) summary += formatTrackerDataForContext(committed.infoBox, 'infoBox', userName) + '\n';
    if (isPresentCharactersEnabled() && committed.characters) summary += formatTrackerDataForContext(committed.characters, 'characters', userName) + '\n';
    const withAttrs = shouldSendAttributes();
    if (withAttrs) summary += `${userName}'s attributes: ${buildAttributesString(chatId)}\n`;
    summary += diceLine(userName, withAttrs, chatId);
    return summary.trim();
}

function buildTrackerExample(committed) {
    const obj = {};
    if (settings.showUserStats && committed.userStats) obj.userStats = committed.userStats;
    if (settings.showInfoBox && committed.infoBox) obj.infoBox = committed.infoBox;
    if (isPresentCharactersEnabled() && committed.characters) obj.characters = committed.characters;
    return Object.keys(obj).length ? JSON.stringify(obj, null, 2) : '';
}

