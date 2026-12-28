// ───────────────────────────── User scoping ─────────────────────────────
// Operator-scoped installs must pass a userId to macros, generation and toasts.
let activeUserId = null;
function noteUser(userId) {
    if (typeof userId === 'string' && userId) activeUserId = userId;
}
function userOpt() {
    return activeUserId ? { userId: activeUserId } : {};
}
const toast = {
    info: (m) => spindle.toast.info(m, { title: 'Primordia', ...userOpt() }),
    warning: (m) => spindle.toast.warning(m, { title: 'Primordia', ...userOpt() }),
    error: (m) => spindle.toast.error(m, { title: 'Primordia', ...userOpt() })
};
let settingsRev = 0;            // the last settings change the panel sent, echoed so the panel knows it was taken
let settingsLoaded = false;     // false until settings.json has been read at startup (STA-8)
const settingsServedEarly = new Set();   // chats the panel was sent default settings for, before the file was read
function toFrontend(payload) {
    if (payload && payload.type === 'state' && payload.settings) {
        payload.settingsRev = settingsRev;
        if (!settingsLoaded) {
            // The panel got defaults, not the player's file. Mark them so a save made from this copy is refused.
            payload.settings = { ...payload.settings, rpgcSettingsLoading: true };
            settingsServedEarly.add(payload.chatId || null);
        }
    }
    spindle.sendToFrontend(payload, activeUserId || undefined);
}

// Per-chat status line shown in the panel
const chatStatus = new Map();
/** Raw host errors, in words a player can act on. */
function friendlyError(text) {
    const t = String(text || '');
    const perm = t.match(/PERMISSION_DENIED:?\s*([a-z_]+)/i);
    if (perm) {
        const name = { generation: 'Generation', chat_mutation: 'Chat mutation', image_gen: 'Image generation', world_books: 'World books', memories: 'Memories', interceptor: 'Interceptor' }[perm[1].toLowerCase()] || perm[1];
        return `This needs the \u201C${name}\u201D permission. Grant it to RPG Companion in Lumiverse\u2019s Extensions panel, then try again.`;
    }
    if (/PROVIDER_BUSY/.test(t) || providerBusyRe.test(t)) return 'Your provider allows only one request at a time and was still busy (with your reply, or Lumiverse\u2019s own after-reply work), so this call could not run. Press Refresh once the reply has finished \u2014 or Read again, which costs nothing.';
    if (/^TIMEOUT$/.test(t.trim())) return `The model did not answer within ${Math.max(20, Number(settings.trackerTimeoutSec) || 180)} seconds. Try again, or raise the timeout in Settings \u2192 General.`;
    if (/No connection profile found/i.test(t)) return 'There is no connection for RPG Companion\u2019s own calls to run on. Pick one in Settings \u2192 General \u2192 Connection for side calls, or add a connection in Lumiverse\u2019s Connections panel.';
    return t;
}

function setStatus(chatId, kind, text) {
    if (chatId) chatStatus.set(chatId, { kind, text: kind === 'error' || kind === 'warning' ? friendlyError(text) : text, at: Date.now() });
}

function clone(v) {
    return JSON.parse(JSON.stringify(v));
}

function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
}

// Deep merge where arrays from `src` replace arrays in `base`
function mergeDeep(base, src) {
    if (!isPlainObject(src)) return clone(base);
    const out = clone(base);
    for (const [k, v] of Object.entries(src)) {
        if (isPlainObject(v) && isPlainObject(out[k])) out[k] = mergeDeep(out[k], v);
        else out[k] = clone(v);
    }
    return out;
}

/**
 * Brings a stored settings blob up to the current shape. Each step is additive and
 * runs only once; settingsVersion records how far a blob has been carried.
 */
function migrateSettings(stored) {
    const from = Number(stored.settingsVersion) || 0;
    if (from >= DEFAULT_SETTINGS.settingsVersion) return stored;
    const out = { ...stored };
    if (from < 2) {
        // v2: HMS chats read three panel toggles that used to be unreachable there.
        // A blob written before this could carry them off with no way to restore them.
        if (out.showCharacterThoughts === undefined) out.showCharacterThoughts = true;
        if (out.showDiceDisplay === undefined) out.showDiceDisplay = true;
        if (out.showQuests === undefined) out.showQuests = true;
    }
    if (from < 5) {
        // v5: fight settings moved under encounterSettings, where they always claimed to live.
        // The top-level copies were the ones actually read and written before.
        const es = isPlainObject(out.encounterSettings) ? { ...out.encounterSettings } : {};
        if (out.combatThinking !== undefined) es.combatThinking = !!out.combatThinking;
        if (out.combatDiceSides !== undefined) es.combatDiceSides = Number(out.combatDiceSides) || 20;
        if (out.combatDice === true) es.rollAll = true;
        delete es.combatDice;
        delete out.combatThinking; delete out.combatDiceSides; delete out.combatDice;
        out.encounterSettings = es;
    }
    if (from < 7 && isPlainObject(out.hmsSystems) && isPlainObject(out.hmsSystems.relations)) {
        // v7: the ladder stopped ending in Lover (closeness is not romance) and the bars changed.
        // Lists still at their v1.6 defaults were never edited, so they take the new ones.
        const r = out.hmsSystems.relations;
        if (r.ladder === 'Nemesis, Enemy, Hostile, Rival, Wary, Stranger, Acquaintance, Friendly, Friend, Close Friend, Best Friend, Lover') r.ladder = HMS_SYS_DEFAULTS.relations.ladder;
        if (r.bars === 'Affection \u00B1, Trust \u00B1, Respect \u00B1, Attraction, Loyalty, Fear') r.bars = HMS_SYS_DEFAULTS.relations.bars;
    }
    if (from < 6 && isPlainObject(out.encounterSettings)) {
        // v6: four resolution modes became two systems. Dice was D&D; the rest are narrative styles.
        const es = out.encounterSettings;
        if (es.resolution === 'dice') es.system = 'dnd';
        else if (es.resolution) { es.system = 'narrative'; es.style = es.resolution === 'narrative' ? 'fiction' : es.resolution; }
        if (es.rollAll !== undefined) es.fateDice = !!es.rollAll;
        delete es.resolution; delete es.rollAll;
    }
    // v3: hmsSystems arrives through mergeDeep with its defaults; nothing to rewrite.
    if (from < 4 && isPlainObject(out.hmsSystems)) {
        // v4 widened several vocabularies. A list still exactly at its old default was never
        // edited, so it takes the new default; an edited list is the user's and is left alone.
        const hs = out.hmsSystems;
        const up = (path) => {
            const keys = path.split('.');
            let o = hs, d = HMS_SYS_DEFAULTS;
            for (const k of keys.slice(0, -1)) { if (!isPlainObject(o[k])) return; o = o[k]; d = d[k]; }
            const k = keys[keys.length - 1];
            if (o[k] === HMS_SYS_V3_DEFAULTS[path]) o[k] = d[k];
        };
        Object.keys(HMS_SYS_V3_DEFAULTS).forEach(up);
    }
    if (from < 8 && isPlainObject(out.encounterSettings)) {
        // v8: fights split into two different things. "Turn-based" now always means the D&D window;
        // narrative combat is the immersive fight in the chat, and the old narrative window is a
        // legacy option. The window's rules follow that, whatever the blob said before.
        out.encounterSettings = { ...out.encounterSettings, system: 'dnd' };
    }
    if (from < 9) {
        // v9: the Cosmic Hierarchy module, its preset and its Nexus theme are gone.
        delete out.cosmic;
        if (out.uiTheme === 'nexus') out.uiTheme = 'host';
        if (isPlainObject(out.stylePresets) && out.stylePresets.active === 'w-cosmic') out.stylePresets = { ...out.stylePresets, active: 'hms' };
    }
    if (from < 10) {
        // v10: D&D was on by default in every style; now only the D&D style turns it on
        const act = isPlainObject(out.stylePresets) ? out.stylePresets.active : null;
        if (act !== 'dnd') out.dnd = { ...(isPlainObject(out.dnd) ? out.dnd : {}), enabled: false };
    }
    if (from < 11 && isPlainObject(out.hmsSystems) && isPlainObject(out.hmsSystems.comms)) {
        // v11 (H2B-10): the balance word list also feeds the Inventory's money, so its default gained PP, G, Yen, Silver and Souls.
        // A list still exactly at the old default was never edited and takes the new one; an edited list is left alone.
        if (out.hmsSystems.comms.balanceLabels === 'Private Points, Balance, Bank, Funds, Wallet, Gold, Money, Credits, Coins') out.hmsSystems.comms = { ...out.hmsSystems.comms, balanceLabels: HMS_SYS_DEFAULTS.comms.balanceLabels };
    }
    if (from < 12 && isPlainObject(out.hmsSystems) && isPlainObject(out.hmsSystems.forge)) {
        // v12 (Wave 4I): the Character Forge's three sizes became kinds of card in three sizes
        const size = { small: 'lite', medium: 'mid', big: 'full' }[out.hmsSystems.forge.size];
        if (size) out.hmsSystems = { ...out.hmsSystems, forge: { ...out.hmsSystems.forge, size } };
    }
    out.settingsVersion = DEFAULT_SETTINGS.settingsVersion;
    spindle.log.info(`[RPG Companion HMS] Settings migrated from v${from} to v${out.settingsVersion}.`);
    return out;
}

// Panel requests wait for this, so a panel that opens during startup is told the real settings (STA-8).
let settingsReadyDone;
const settingsReady = new Promise((r) => { settingsReadyDone = r; });
let settingsReadFailed = false;

/**
 * Read a JSON file from the extension's storage and tell three things apart (H2B-15; the corrupt-file decision of 2026-11-22):
 *  - the file is not there:                        { missing: true }                  (a first install: start fresh)
 *  - it is there but the read failed (timeout...): { failed: true, error }            (never write defaults over it)
 *  - it is there but cannot be understood (not JSON, or not an object where `object` is set): it is renamed to a dated
 *    backup, the player is told where it is, and the result is { missing: true, backup } (start fresh). If the rename fails
 *    the file is left alone and the result is { failed: true }.
 * Else { value }. The host's getJson with a fallback hides every error as that fallback, so the text is read and parsed here.
 * A caller must never write defaults over a file whose result is `failed`.
 */
async function readJsonFile(path, { object = false } = {}) {
    let raw;
    try {
        raw = await spindle.storage.read(path);
    } catch (e) {
        let present = true;   // if even exists() fails, the file may be there: treat the read as failed
        try { present = !!(await spindle.storage.exists(path)); } catch { /* keep true */ }
        return present ? { failed: true, error: e } : { missing: true };
    }
    let value, bad = null;
    try { value = JSON.parse(raw); } catch (e) { bad = e; }
    if (!bad && object && value !== null && !isPlainObject(value)) bad = new Error('it is not an object');
    if (!bad) return { value };
    try {
        const backup = await backupCorruptFile(path);
        logW(`[RPG Companion HMS] ${path} could not be understood (${bad.message || bad}); kept as ${backup}.`);
        toast.warning(`${path} was damaged and could not be read. The old file was kept as ${backup}, and a fresh one is started.`);
        return { missing: true, backup };
    } catch (e) {
        return { failed: true, error: e };
    }
}

/** Rename `path` to `<path>.corrupt-<date>` (a time is added when that name is taken) and return the new name. */
async function backupCorruptFile(path) {
    const iso = new Date().toISOString();
    let name = `${path}.corrupt-${iso.slice(0, 10)}`;
    let taken = false;
    try { taken = !!(await spindle.storage.exists(name)); } catch { taken = true; }
    if (taken) name = `${path}.corrupt-${iso.slice(0, 10)}-${iso.slice(11, 19).replace(/:/g, '')}`;
    await spindle.storage.move(path, name);
    return name;
}

async function loadSettings() {
    const r = await readJsonFile(SETTINGS_FILE, { object: true });
    let err = r.failed ? r.error : null;
    if (!err && r.value) { try { settings = mergeDeep(DEFAULT_SETTINGS, migrateSettings(r.value)); } catch (e) { err = e; } }
    if (err) {
        settingsReadFailed = true;   // the file may be fine; never write defaults over it
        logW(`[RPG Companion HMS] Could not load settings: ${err?.message || err}`);
    }
}

async function saveSettings() {
    // Every settings write goes through here: before settings.json has been read, `settings` holds the defaults (STA-8, H2S-8)
    await settingsReady;
    if (settingsReadFailed) {
        logW('[RPG Companion HMS] Settings were not saved: the settings file could not be read at startup, and writing now would overwrite it with defaults.');
        toast.warning('Your settings could not be read when the extension started, so changes this session are not saved. Restart Lumiverse or re-enable the extension.');
        return;
    }
    try {
        await spindle.storage.setJson(SETTINGS_FILE, settings, { indent: 2 });
    } catch (e) {
        logE(`[RPG Companion HMS] Could not save settings: ${e?.message || e}`);
        toast.error(`Your settings could not be saved: ${e?.message || e}`);
    }
}

function isPresentCharactersEnabled() {
    return !!settings.showCharacterThoughts;
}

// ───────────────────────────── Helpers ─────────────────────────────

function toSnakeCase(name) {
    return String(name).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '');
}

function toFieldKey(name) {
    return toSnakeCase(String(name).replace(/\s*\(.*\)\s*$/, '').trim());
}

const userNameCache = new Map();
async function getUserName(chatId) {
    if (userNameCache.has(chatId)) return userNameCache.get(chatId);
    let name = 'User';
    if (chatId === SANDBOX_ID) {
        // The test zone is no Lumiverse chat: resolve the persona through the chat you came from.
        try { const { text } = await spindle.macros.resolve('{{user}}', { ...(lastRealChatId ? { chatId: lastRealChatId } : {}), commit: false, ...userOpt() }); if (text && text.trim() && text.trim() !== '{{user}}') name = text.trim(); } catch { /* keep the default */ }
        userNameCache.set(chatId, name);
        loreRefill(chatId);
        return name;
    }
    try {
        const { text } = await spindle.macros.resolve('{{user}}', { chatId, commit: false, ...userOpt() });
        if (text && text.trim() && text.trim() !== '{{user}}') name = text.trim();
    } catch (e) {
        logW(`[RPG Companion HMS] Could not resolve {{user}}: ${e?.message || e}`);
        return name;
    }
    userNameCache.set(chatId, name);
    loreRefill(chatId);
    return name;
}

/** The player's name in a macro: the one Lumiverse gives it (what a changed persona is called from now on), else asked for. */
async function macroUserName(env, chatId) {
    const given = (env.names && String(env.names.user || '').trim()) || '';
    if (!given) return getUserName(chatId);
    if (chatId && !userNameCache.has(chatId)) { userNameCache.set(chatId, given); loreRefill(chatId); }
    return given;
}

async function resolveMacros(template, chatId) {
    try {
        const { text } = await spindle.macros.resolve(template, { chatId, commit: false, ...userOpt() });
        return text;
    } catch {
        return template;
    }
}

// ───────────────────────────── JSON repair / parsing ─────────────────────────────

/**
 * A number out of a model's value, or null when it is not one. Number(null), Number(''), Number(false)
 * and Number([]) are all 0, which reads "not given" as a real zero; this does not. A string may carry
 * a trailing % ("72%"). Anything else that is not a finite number is null.
 */
function numOrNull(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    if (typeof v !== 'string') return null;
    const s = v.trim().replace(/\s*%$/, '');
    if (!s) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
}

/** The text without the model's thinking: closed <think>/<thinking>/<reasoning>/<thought> blocks, and an unclosed one (a reply cut off inside it) to the end. */
function dropThinking(text) {
    return String(text ?? '')
        .replace(/<(think|thinking|reasoning|thought)>[\s\S]*?<\/\1>/gi, '')
        .replace(/<(?:think|thinking|reasoning|thought)>[\s\S]*$/i, '');
}

/** Makes the string values of a JSON-like text valid: raw line breaks and tabs escaped, curly and single quotes read as quotes. */
function jsonFixStrings(src) {
    const CURLY = '“”„‟';
    let out = '', opener = null;
    for (let i = 0; i < src.length; i++) {
        const ch = src[i];
        if (opener === null) {
            if (ch === '"' || ch === "'" || CURLY.includes(ch)) { opener = ch; out += '"'; } else out += ch;
            continue;
        }
        if (ch === '\\' && opener === '"') { out += ch + (src[i + 1] ?? ''); i++; continue; }
        // a closing quote is followed by , : } ] or the end; any other quote inside a string is text
        const endsHere = /^\s*(?:[,:}\]]|$)/.test(src.slice(i + 1, i + 40));
        let closes = false;
        if (opener === '"') closes = ch === '"' && endsHere;
        else if (opener === "'") closes = ch === "'" && endsHere;
        else closes = CURLY.includes(ch) || (ch === '"' && endsHere);
        if (closes) { opener = null; out += '"'; continue; }
        if (ch === '"') out += '\\"';
        else if (ch === '\n') out += '\\n';
        else if (ch === '\r') out += '\\r';
        else if (ch === '\t') out += '\\t';
        else if (ch < ' ') out += '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0');
        else out += ch;
    }
    return out;
}

/** A JSON text cut off at its end: the open string closed and every open { and [ closed; failing that, cut back to the last comma. */
function jsonCloseTail(src) {
    const stack = [];
    let inStr = false, esc = false, lastComma = -1, lastCommaStack = null;
    for (let i = 0; i < src.length; i++) {
        const ch = src[i];
        if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
        if (ch === '"') inStr = true;
        else if (ch === '{' || ch === '[') stack.push(ch === '{' ? '}' : ']');
        else if (ch === '}' || ch === ']') stack.pop();
        else if (ch === ',') { lastComma = i; lastCommaStack = stack.slice(); }
    }
    if (!stack.length && !inStr) return null;
    const close = (s, st) => s.replace(/[\s,]+$/, '') + st.slice().reverse().join('');
    const a = close(src + (inStr ? '"' : ''), stack);
    try { return JSON.parse(a); } catch { /* continue */ }
    if (lastComma > 0) { try { return JSON.parse(close(src.slice(0, lastComma), lastCommaStack)); } catch { /* continue */ } }
    return null;
}

function repairJSON(jsonString) {
    if (typeof jsonString !== 'string') return null;
    const cleaned = dropThinking(jsonString).trim();
    if (!cleaned) return null;

    // A ``` inside a string value is text, so fences are only taken off after a plain read fails:
    // first the fence around the whole value, then any fence at all.
    const attempt = (c) => {
        try { return JSON.parse(c); } catch { /* continue */ }

        // Trailing commas, and // comments that sit on their own or after a value (not inside strings like URLs)
        let repaired = c.replace(/,(\s*[}\]])/g, '$1');
        repaired = repaired.replace(/^(\s*)\/\/.*$/gm, '$1');
        repaired = repaired.replace(/([,{\[\]}"\d]|true|false|null)\s*\/\/[^\n"]*$/gm, '$1');
        repaired = repaired.replace(/\/\*[\s\S]*?\*\//g, '');
        repaired = repaired.replace(/,(\s*[}\]])/g, '$1');

        try { return JSON.parse(repaired); } catch { /* continue */ }

        const objectMatch = repaired.match(/\{[\s\S]*\}/);
        if (objectMatch) {
            try { return JSON.parse(objectMatch[0]); } catch { /* continue */ }
        }
        // Faults in the strings (raw line breaks, curly or single quotes), then a tail cut off by the token limit
        const fixedParse = (cand) => { try { return JSON.parse(jsonFixStrings(cand).replace(/,(\s*[}\]])/g, '$1')); } catch { return undefined; } };
        const tailOf = (cand) => { for (const x of [cand, jsonFixStrings(cand)]) { const r = jsonCloseTail(x); if (r !== null) return r; } return undefined; };
        for (const cand of [repaired, objectMatch && objectMatch[0]]) {
            if (!cand) continue;
            const r = fixedParse(cand);
            if (r !== undefined) return r;
        }
        const t = repaired.trim();
        if (t[0] === '{') { const r = tailOf(t); if (r !== undefined) return r; }
        const arrayMatch = repaired.match(/\[[\s\S]*\]/);
        if (arrayMatch) {
            try { return JSON.parse(arrayMatch[0]); } catch { /* continue */ }
            const r = fixedParse(arrayMatch[0]);
            if (r !== undefined) return r;
        }
        if (t[0] === '[') { const r = tailOf(t); if (r !== undefined) return r; }
        return null;
    };
    const first = attempt(cleaned);
    if (first !== null) return first;
    const edge = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    if (edge !== cleaned) { const r = attempt(edge); if (r !== null) return r; }
    const loose = cleaned.replace(/```json\s*/gi, '').replace(/```\s*/g, '');
    return loose !== cleaned && loose !== edge ? attempt(loose) : null;
}

function unwrapTrackerEnvelope(payload) {
    let current = payload;
    for (let depth = 0; depth < 4; depth++) {
        if (!isPlainObject(current)) return payload;
        if (current.userStats || current.infoBox || current.characters || current.characterThoughts || current.presentCharacters) {
            return current;
        }
        const next = current.trackers || current.tracker || current.context || current.state || null;
        if (!next || typeof next !== 'object') break;
        current = next;
    }
    return payload;
}

// Scan text for balanced top-level {...} objects. Returns [{start, end, text}]
function scanJsonObjects(text) {
    const found = [];
    let i = 0;
    while (i < text.length) {
        if (text[i] === '{') {
            let depth = 1;
            let j = i + 1;
            let inString = false;
            let escapeNext = false;
            while (j < text.length && depth > 0) {
                const ch = text[j];
                if (escapeNext) escapeNext = false;
                else if (ch === '\\') escapeNext = true;
                else if (ch === '"') inString = !inString;
                else if (!inString) {
                    if (ch === '{') depth++;
                    else if (ch === '}') depth--;
                }
                j++;
            }
            if (depth === 0) {
                found.push({ start: i, end: j, text: text.substring(i, j) });
                i = j;
            } else {
                i++;
            }
        } else {
            i++;
        }
    }
    return found;
}

/** Only entries that are a person: an object with a name (a bare name becomes {name}); null, numbers and nameless entries are dropped. */
function characterEntries(list) {
    return list.map(c => (typeof c === 'string' ? { name: c } : c)).filter(c => isPlainObject(c) && typeof c.name === 'string' && c.name.trim());
}
function normalizeCharacters(value) {
    if (!value) return null;
    if (Array.isArray(value)) return characterEntries(value);
    if (isPlainObject(value) && Array.isArray(value.characters)) return characterEntries(value.characters);
    return null;
}

function classifyPayload(parsed, result) {
    const p = unwrapTrackerEnvelope(parsed);
    if (!p || typeof p !== 'object') return false;
    let hit = false;
    // People, party and contacts ride in the same tracker object in classic chats.
    for (const k of ['relations', 'party', 'contacts', 'fight', 'objectives', 'injuries']) if (Array.isArray(p[k])) { result[k] = p[k]; hit = true; }
    if (isPlainObject(p.plot)) { result.plot = p.plot; hit = true; }
    if (p.userStats || p.infoBox || p.characters || p.characterThoughts || p.presentCharacters) {
        if (isPlainObject(p.userStats)) { result.userStats = p.userStats; hit = true; }
        if (isPlainObject(p.infoBox)) { result.infoBox = p.infoBox; hit = true; }
        const chars = normalizeCharacters(p.characters || p.presentCharacters || p.characterThoughts);
        if (chars) { result.characters = chars; hit = true; }
        return hit;
    }
    if (Array.isArray(p)) {
        result.characters = characterEntries(p);
        return true;
    }
    if (p.stats || p.status || p.skills || p.inventory || p.quests) {
        result.userStats = p;
        return true;
    }
    if (p.date || p.location || p.weather || p.temperature || p.time) {
        result.infoBox = p;
        return true;
    }
    return hit;   // a block with only the newer keys (party, people, phone, fight) is still ours
}

/**
 * Parses tracker data out of a reply.
 * @returns {{userStats: object|null, infoBox: object|null, characters: array|null, found: boolean}}
 */
function parseResponse(responseText) {
    const result = { userStats: null, infoBox: null, characters: null, relations: null, party: null, contacts: null, fight: null, found: false };
    if (!responseText) return result;

    let cleaned = dropThinking(responseText);
    cleaned = cleaned.replace(/FORMAT:\s*/gi, '');

    // 1) fenced json blocks
    const fenced = [...cleaned.matchAll(/```(?:json)?\s*\n?([\s\S]*?)```/gi)];
    for (const m of fenced) {
        const parsed = repairJSON(m[1] || '');
        if (parsed && classifyPayload(parsed, result)) result.found = true;
    }
    if (result.found) return result;

    // 2) bare balanced objects
    for (const obj of scanJsonObjects(cleaned)) {
        const parsed = repairJSON(obj.text);
        if (parsed && classifyPayload(parsed, result)) {
            result.found = true;
            if (result.userStats && result.infoBox) break;
        }
    }
    return result;
}

function looksLikeTracker(text) {
    return /"(userStats|infoBox|characters|presentCharacters|characterThoughts|trackers|relations|party|contacts|fight|plot|objectives|injuries)"\s*:/.test(text);
}

/**
 * Removes tracker JSON from reply text (stored content), like the original's regex script.
 */
function stripTrackerBlocks(text) {
    if (!text) return text;
    let out = text;
    // fenced blocks that contain tracker keys
    out = out.replace(/```(?:json|markdown)?\s*\n?[\s\S]*?```/gi, (block) => (looksLikeTracker(block) ? '' : block));
    // bare tracker objects
    const objs = scanJsonObjects(out).filter(o => looksLikeTracker(o.text));
    for (let k = objs.length - 1; k >= 0; k--) {
        out = out.slice(0, objs[k].start) + out.slice(objs[k].end);
    }
    out = out.replace(/<trackers>[\s\S]*?<\/trackers>/gi, '');
    out = out.replace(/^\s*FORMAT:\s*$/gim, '');
    out = out.replace(/\n{3,}/g, '\n\n');
    return out.trim();
}

// Remove hidden-to-user tags from STORED content (lie/ofilter/spotify), keeping prose.
function stripHiddenTags(text) {
    if (!text) return text;
    return String(text)
        .replace(/<lie\b[^>]*\/>/gi, '')
        .replace(/<ofilter\b[^>]*\/>/gi, '')
        .replace(/<spotify:[^>]*\/>/gi, '')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

/**
 * Display-only cleanup (also handles an unterminated tracker block mid-stream).
 */
function stripForDisplay(text) {
    let out = stripTrackerBlocks(stripCompanion(stripLeakedReasoning(collapseDuplicateHudHeads(text))));
    // unterminated fenced block at the very start (streaming)
    const lead = out.match(/^\s*```(?:json)?\s*\n?[\s\S]*$/i);
    if (lead && !/```[\s\S]*```/.test(out)) {
        const body = out.replace(/^\s*```(?:json)?/i, '');
        if (looksLikeTracker(body) || body.trim().length === 0 || /^\s*\{/.test(body)) out = '';
    }
    // unterminated bare object at the very start (streaming)
    if (/^\s*\{/.test(out) && scanJsonObjects(out).length === 0) {
        const head = out.slice(0, 300);
        if (looksLikeTracker(head) || out.trim() === '{' || /^\s*\{\s*"?$/.test(out)) out = '';
    }
    // hidden-to-user tags
    out = out.replace(/<lie\b[^>]*\/>/gi, '');
    out = out.replace(/<ofilter\b[^>]*\/>/gi, '');
    out = out.replace(/<spotify:[^>]*\/>/gi, '');
    return out;
}

