// ───────────────────────────── Tracker storage (per message, per swipe) ─────────────────────────────

function getSwipeData(msg) {
    const store = msg?.metadata?.[META_KEY]?.swipes;
    if (!store) return null;
    return store[String(msg.swipe_id ?? 0)] || null;
}

/** H2B-6: `msg` as it reads on swipe `swipeId` (the same message with that swipe's text and record), for a reply read while another swipe shows. */
function swipeView(msg, swipeId) {
    const shown = msg.swipe_id ?? 0;
    const swipes = Array.isArray(msg.swipes) ? msg.swipes : [];
    if (!Number.isInteger(swipeId) || swipeId === shown || swipeId < 0 || swipeId >= swipes.length) return msg;
    const view = { ...msg, swipe_id: swipeId, content: swipes[swipeId] };
    if (msgChat.has(msg)) msgChat.set(view, msgChat.get(msg));
    return view;
}

/**
 * H2B-6: the swipe a GENERATION_ENDED is for. The payload carries the generated text, which names its swipe; without it a swipe or
 * regenerate appended the last one (the host stages it before generating); any other reply is the swipe showing.
 */
function generatedSwipeId(msg, p) {
    const swipes = Array.isArray(msg.swipes) ? msg.swipes : [];
    const shown = msg.swipe_id ?? 0;
    const redo = !!p && (p.generationType === 'swipe' || p.generationType === 'regenerate');
    if (p && typeof p.content === 'string' && swipes.length > 1) {
        if (swipes[shown] === p.content) return shown;
        const hits = swipes.map((t, i) => (t === p.content ? i : -1)).filter(i => i >= 0);
        if (hits.length) return redo ? hits[hits.length - 1] : hits[0];
    }
    if (redo && swipes.length > 1) return swipes.length - 1;
    return shown;
}

/** One message read from the chat right now, or null when it is gone (deleted while a reply was being read: H2B-7, H2B-22). */
async function freshMessage(chatId, msgId) {
    const chat = await chatApi.getMessages(chatId);
    return chat.find(m => m.id === msgId) || null;
}

/**
 * The one write of a swipe record: `make(old)` gives the new record of swipe `msg.swipe_id` from the one stored now (rev + 1 is added),
 * `extraPatch` goes with it (a content patch lands on that swipe even when another one shows now: H2B-6). The message is read again
 * first: gone (or that swipe gone) writes nothing and returns false; otherwise true.
 */
async function swipeRecordWrite(chatId, msg, make, extraPatch = {}) {
    const sid = msg.swipe_id ?? 0;
    const fresh = await freshMessage(chatId, msg.id);
    if (!fresh || sid >= (Array.isArray(fresh.swipes) ? fresh.swipes.length : 1)) return false;
    const shown = (fresh.swipe_id ?? 0) === sid;
    const metadata = { ...(fresh.metadata || {}) };
    const mine = { ...(metadata[META_KEY] || {}) };
    const swipes = { ...(mine.swipes || {}) };
    const old = swipes[String(sid)];
    const rec = { ...make(old || null), rev: (old && Number.isInteger(old.rev) ? old.rev : 0) + 1 };
    swipes[String(sid)] = rec;
    mine.swipes = swipes;
    metadata[META_KEY] = mine;
    const patch = { metadata, ...extraPatch };
    if (!shown && typeof patch.content === 'string') {
        const list = Array.isArray(fresh.swipes) ? [...fresh.swipes] : [fresh.content];
        list[sid] = patch.content;
        delete patch.content;
        patch.swipes = list;
    }
    await chatApi.updateMessage(chatId, msg.id, patch);
    relTouched();
    if (shown) {          // the caches stand for the swipe showing
        statesNote(chatId, msg.id, rec);
        const tc = thoughtsCache.get(chatId);
        if (tc) {
            if (Array.isArray(rec.characters) && rec.characters.length) tc.set(msg.id, rec.characters);
            else tc.delete(msg.id);
        }
    }
    msg.metadata = metadata;
    return true;
}

/**
 * The reply pipeline's write (130 hmsHandleReplyInner, 230 classic together, 090 runSeparateUpdate x2) and the way later steps add
 * their keys (a fight report, advice, a song: design s.2.2): `patch` MERGES into the record stored now, so a key it does not name
 * (also one a later step added) stays. `extraPatch` as for swipeRecordWrite. -> false when the reply is gone.
 */
async function writeRecord(chatId, msg, patch, extraPatch = {}) {
    return swipeRecordWrite(chatId, msg, (old) => ({ ...(old || {}), ...patch }), extraPatch);
}


/** H2B-6: a text change to swipe `msg.swipe_id` (content, and the reasoning that goes with it when that swipe shows). false: the message is gone. */
async function writeSwipeText(chatId, msg, patch) {
    const sid = msg.swipe_id ?? 0;
    const fresh = await freshMessage(chatId, msg.id);
    if (!fresh || sid >= (Array.isArray(fresh.swipes) ? fresh.swipes.length : 1)) return false;
    if ((fresh.swipe_id ?? 0) === sid) { await chatApi.updateMessage(chatId, msg.id, patch); return true; }
    if (typeof patch.content !== 'string') return true;         // only the reasoning of a swipe that is not showing: the host keeps it per message
    const list = Array.isArray(fresh.swipes) ? [...fresh.swipes] : [fresh.content];
    list[sid] = patch.content;
    await chatApi.updateMessage(chatId, msg.id, { swipes: list });
    return true;
}

/**
 * H2B-7, H2B-22: the reply being read was deleted meanwhile. Nothing of it is kept: the stores a reply read has already written
 * are put back as a delete of that reply puts them (the delete event itself came before they were written), and the status says so.
 */
async function ledgerReplyGone(chatId, msg) {
    setStatus(chatId, 'info', 'The reply was deleted while it was being read, so nothing of it was kept.');
    spindle.log.info(`[RPG Companion HMS] Reply ${msg.id} was deleted while it was being read; nothing of it was kept.`);
    await ledgerSync(chatId, 'reply', { ev: 'MESSAGE_DELETED', p: { chatId, messageId: msg.id } });
}

function chatSeedPath(chatId) {
    return `chats/${String(chatId).replace(/[^a-zA-Z0-9_-]/g, '_')}.json`;
}

async function getChatSeed(chatId) {
    try {
        return (await getChatState(chatId)).seed;
    } catch {
        return null;
    }
}

/**
 * Latest known value for each tracker section, walking back through assistant messages.
 * @param {Array} chat - messages from chatApi.getMessages
 * @param {string|null} excludeId - message to skip (the one being swiped/regenerated)
 */
async function collectCommitted(chatId, chat, excludeId = null) {
    const out = { userStats: null, infoBox: null, characters: null };
    let source = null;
    const at = {};        // the replies your stats and the characters came from (the guard: your age at them)
    for (let i = chat.length - 1; i >= 0; i--) {
        const msg = chat[i];
        if (msg.role !== 'assistant' || msg.id === excludeId) continue;
        const d = getSwipeData(msg);
        if (!d) continue;
        if (!source) source = { messageId: msg.id, swipeId: msg.swipe_id ?? 0 };
        if (!out.userStats && d.userStats) { out.userStats = d.userStats; at.userStats = msg.id; }
        if (!out.infoBox && d.infoBox) out.infoBox = d.infoBox;
        if (!out.characters && d.characters) { out.characters = d.characters; at.characters = msg.id; }
        if (out.userStats && out.infoBox && out.characters) break;
    }
    if (!out.userStats || !out.infoBox || !out.characters) {
        const seed = await getChatSeed(chatId);
        if (seed) {
            if (!out.userStats && seed.userStats) out.userStats = seed.userStats;
            if (!out.infoBox && seed.infoBox) out.infoBox = seed.infoBox;
            if (!out.characters && seed.characters) out.characters = seed.characters;
        }
    }
    return { data: relCast(chat, await getChatState(chatId), out, at), source };
}

function lastAssistant(chat, excludeId = null) {
    for (let i = chat.length - 1; i >= 0; i--) {
        if (chat[i].role === 'assistant' && chat[i].id !== excludeId) return chat[i];
    }
    return null;
}

// ───────────────────────────── Avatar generation ─────────────────────────────

const DEFAULT_AVATAR_INSTRUCTION = 'Write a concise Stable-Diffusion-style image prompt (comma-separated tags and short phrases) for a portrait of this character, capturing their appearance, clothing, expression and the current lighting or setting. Favour booru-style tags. Do not include the character name or any commentary.';
const avatarBusy = new Set();

function avatarKey(name) {
    return String(name || '').trim().toLowerCase();
}

async function buildAvatarPrompt(chatId, character) {
    const userName = await getUserName(chatId);
    let sys = 'You write image-generation prompts for character portraits.\n\n';
    // Off by default: a portrait wants appearance, and most lore is rules. Worth turning on for
    // a world whose entries describe how people actually look.
    if (loreCfg().inPortraits) sys += await buildLoreBlock(chatId, { chat: await chatApi.getMessages(chatId), sceneText: plainValue(character?.name) || '', where: 'portrait', limitEntries: 6, limitChars: 2000 });
    const ci = await encounterCharactersInfo(chatId);
    if (ci) sys += `Story characters:\n${ci}\n`;
    const name = plainValue(character?.name) || 'the character';
    const details = isPlainObject(character?.details) ? character.details : {};
    const bits = [];
    for (const [k, v] of Object.entries(details)) {
        const val = plainValue(v);
        if (val) bits.push(`${labelKey(k)}: ${val}`);
    }
    const chat = await chatApi.getMessages(chatId);
    const { data: committed } = await collectCommitted(chatId, chat, null);
    let ctx = `Character to draw: ${name}\n`;
    if (bits.length) ctx += bits.join('\n') + '\n';
    if (committed.infoBox) ctx += `\nScene: ${formatTrackerDataForContext(committed.infoBox, 'infoBox', userName)}\n`;
    const instr = (settings.avatarPromptStyle || '').trim() || DEFAULT_AVATAR_INSTRUCTION;
    const msgs = [
        { role: 'system', content: sys },
        { role: 'user', content: `${ctx}\n${instr}\n\nOutput only the prompt text.` }
    ];
    const request = { messages: msgs, ...userOpt(), reasoning: { source: 'off' } };
    const timeoutMs = Math.max(20, Number(settings.trackerTimeoutSec) || 180) * 1000;
    const res = await quietCall(request, timeoutMs, chatId);
    return String(res?.content || '').replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/^\s*prompt:\s*/i, '').trim();
}

function labelKey(key) {
    return String(key).replace(/_/g, ' ').replace(/(^|\s)\S/g, c => c.toUpperCase());
}

async function generateAvatar(chatId, name) {
    const key = avatarKey(name);
    if (!key || avatarBusy.has(chatId + '|' + key)) return;
    avatarBusy.add(chatId + '|' + key);
    toFrontend({ type: 'avatar_status', chatId, name: key, busy: true });
    try {
        const chat = await chatApi.getMessages(chatId);
        const { data } = await collectCommitted(chatId, chat, null);
        const character = (data.characters || []).find(c => avatarKey(plainValue(c?.name)) === key) || { name };
        const prompt = await buildAvatarPrompt(chatId, character);
        if (!prompt) throw new Error('The prompt for this portrait came back empty. Try again.');
        spindle.log.info('[RPG Companion HMS] Generating a portrait');
        const result = await spindle.imageGen.generate({ prompt, includeDataUrl: false, ...userOpt() });
        const url = result?.imageUrl || result?.imageDataUrl;
        if (!url) throw new Error('The image service returned nothing.');
        settings.npcAvatars = isPlainObject(settings.npcAvatars) ? settings.npcAvatars : {};
        settings.npcAvatars[key] = { url, name: plainValue(character?.name) || name, at: Date.now() };
        await saveSettings();
        toFrontend({ type: 'avatar_status', chatId, name: key, busy: false, url });
    } catch (e) {
        const msg = String(e?.message || e);
        let text;
        if (msg === 'TIMEOUT') text = 'The portrait timed out. Try again, or raise the timeout in Settings.';
        else if (msg.startsWith('PERMISSION_DENIED')) text = 'Portraits need the "image gen" permission. Grant it in the Extensions panel.';
        else if (/no default|connection/i.test(msg)) text = 'No image-generation connection is set up in Lumiverse. Add one in your Lumiverse settings first.';
        else text = `Portrait failed: ${msg}`;
        logE(`[RPG Companion HMS] Avatar failed: ${msg}`);
        toFrontend({ type: 'avatar_status', chatId, name: key, busy: false, error: text });
    } finally {
        avatarBusy.delete(chatId + '|' + key);
    }
}

// ───────────────────────────── State push to frontend ─────────────────────────────

const busyChats = new Set();

const healed = new Set();
const generating = new Map();   // chatId → when its generation began; healing waits for it to end
const rereading = new Set();     // chats being read again by hand: no catch-up call from that
/** A reply of yours is being written in this chat (a mark older than three minutes is stale: a quiet call that never reported back). */
function isGenerating(chatId) { const t = chatId ? generating.get(chatId) : null; return !!t && Date.now() - t < 180000; }
const providerBusyRe = /\b429\b|concurren|rate.?limit|too many requests|requests running|overloaded/i;
const PROVIDER_WAITS = [6000, 15000];   // how long a busy provider is given, twice
let CATCHUP_DELAY_MS = 4000;            // the catch-up call waits this long after a reply

// ───────────────────────────── Which connection the extension's own calls use ─────────────────────────────
// A quiet call that names no connection runs on Lumiverse's DEFAULT connection only — not the one the player
// has selected — and fails with "No connection profile found" when no default is set. So every call names
// one: by default the connection the player's own replies in that chat last used (the interceptor sees it).
const CONN_FILE = 'connections_seen.json';
const CONN_CHAT_MAX = 300;
let connSeen = { byChat: {}, byUser: {} };   // chatId → connection id; userId → connection id
let connSeenLoaded = false;
let connSeenTimer = null;
let connSeenReadFailed = false;   // the file is there but could not be read: never write over it (H2B-15)
async function loadConnSeen() {
    connSeenLoaded = true;
    const r = await readJsonFile(CONN_FILE, { object: true });
    if (r.failed) { connSeenReadFailed = true; logW(`[RPG Companion HMS] Could not read ${CONN_FILE}: ${r.error?.message || r.error}`); return; }
    const s = r.value;
    if (isPlainObject(s)) connSeen = { byChat: isPlainObject(s.byChat) ? s.byChat : {}, byUser: isPlainObject(s.byUser) ? s.byUser : {} };
}
function saveConnSeenSoon() {
    if (connSeenReadFailed) return;
    clearTimeout(connSeenTimer);
    connSeenTimer = setTimeout(() => {
        Promise.resolve(spindle.storage.setJson(CONN_FILE, connSeen)).catch(() => { /* best effort */ });
    }, 2000);
}
/** Remember the connection the player's own reply used, for this chat and for the player. */
function noteChatConnection(chatId, connectionId, userId = activeUserId) {
    if (typeof connectionId !== 'string' || !connectionId) return;
    const u = userId || '';
    if (chatId && connSeen.byChat[chatId] === connectionId && connSeen.byUser[u] === connectionId) return;
    if (chatId) {
        delete connSeen.byChat[chatId];          // re-inserted last, so the oldest chats drop first
        connSeen.byChat[chatId] = connectionId;
        const keys = Object.keys(connSeen.byChat);
        if (keys.length > CONN_CHAT_MAX) for (const k of keys.slice(0, keys.length - CONN_CHAT_MAX)) delete connSeen.byChat[k];
    }
    connSeen.byUser[u] = connectionId;
    saveConnSeenSoon();
}
let connList = null;
let connListAt = 0;
let connListUser = null;
const connApiOk = () => !!(spindle.connections && typeof spindle.connections.list === 'function');
/** The player's connections (no keys), cached for a minute. null when this Lumiverse cannot list them. */
async function listConnections(force = false) {
    if (!connApiOk()) return null;
    const u = activeUserId || '';
    if (!force && connList && connListUser === u && Date.now() - connListAt < 60000) return connList;
    try {
        const raw = await spindle.connections.list(activeUserId || undefined);
        const arr = Array.isArray(raw) ? raw : Array.isArray(raw && raw.data) ? raw.data : [];
        connList = arr.filter(c => c && typeof c.id === 'string' && c.id).map(c => ({
            id: c.id, name: String(c.name || c.id), provider: String(c.provider || ''), model: String(c.model || ''), isDefault: !!c.is_default
        }));
        connListAt = Date.now();
        connListUser = u;
    } catch (e) {
        logW(`[RPG Companion HMS] Could not list connections: ${e?.message || e}`);
    }
    return connList;
}
const connWarned = new Set();
/**
 * The connection id an extension call should name, or null to leave the choice to Lumiverse (only when the
 * player has no connections at all, so Lumiverse's own "create one" error is the right answer).
 */
async function sideConnectionId(chatId) {
    const pick = typeof settings.sideConnection === 'string' && settings.sideConnection ? settings.sideConnection : 'chat';
    if (!connSeenLoaded) await loadConnSeen();
    const list = await listConnections();
    const known = (id) => typeof id === 'string' && !!id && (!list || list.some(c => c.id === id));
    if (pick === 'chat') {
        const fromChat = chatId ? connSeen.byChat[chatId] : null;
        if (known(fromChat)) return fromChat;
        const fromUser = connSeen.byUser[activeUserId || ''];
        if (known(fromUser)) return fromUser;
    } else if (pick !== 'default') {
        if (known(pick)) return pick;
        if (!connWarned.has(pick)) {
            connWarned.add(pick);
            toast.warning('The connection chosen for RPG Companion’s own calls no longer exists, so another one is used. Pick a new one in Settings → General.');
        }
    }
    // Nothing chosen or seen yet: Lumiverse's default if there is one, otherwise the first connection.
    if (!list || !list.length) return null;
    const def = list.find(c => c.isDefault);
    return (def || list[0]).id;
}

const quietLines = new WeakMap();       // a line of quietCall's waiting -> the line that stood there before it
/**
 * The extension's own model calls. Some plans allow one request at a time: a call that lands while your
 * reply (or Lumiverse's own after-reply work) is still running comes back 429. Then it waits and tries
 * again — twice at most, and never while a reply of yours is being written in that chat. The wait ends when `request.signal` is
 * aborted, and the line that tells of it gives way to the one before when the call is over (Q99-10).
 */
async function quietCall(request, timeoutMs, chatId = null) {
    if (!request.connection_id) {
        let cid = null;
        try { cid = await sideConnectionId(chatId); } catch { /* leave it to Lumiverse */ }
        if (cid) request = { ...request, connection_id: cid };
    }
    const waits = PROVIDER_WAITS, signal = request.signal;
    let line = null, before;                  // what this call said of its waiting, and what stood there then
    try {
        for (let attempt = 0; ; attempt++) {
            try { return await withTimeout(spindle.generate.quiet(request), timeoutMs); }
            catch (e) {
                const msg = String(e?.message || e);
                if (signal?.aborted) throw e;
                if (!providerBusyRe.test(msg) || attempt >= waits.length || isGenerating(chatId)) {
                    if (providerBusyRe.test(msg)) throw new Error(`PROVIDER_BUSY: ${msg}`);
                    throw e;
                }
                logW(`[RPG Companion HMS] The provider is busy (one request at a time?); trying again in ${waits[attempt] / 1000}s.`);
                const was = chatStatus.get(chatId);
                if (!line || was !== line) before = quietLines.has(was) ? quietLines.get(was) : was;      // never the line of another call that waits
                if (chatId) { setStatus(chatId, 'busy', `Your provider is still busy with another request; trying again in ${waits[attempt] / 1000}s\u2026`); quietLines.set(line = chatStatus.get(chatId), before); try { await pushState(chatId); } catch { /* panel closed */ } }
                await waitOr(waits[attempt], signal);
                if (signal?.aborted) throw e;
                if (isGenerating(chatId)) throw new Error(`PROVIDER_BUSY: ${msg}`);
            }
        }
    } finally {
        if (line && chatStatus.get(chatId) === line) {
            if (before) chatStatus.set(chatId, before); else chatStatus.delete(chatId);
            try { await pushState(chatId); } catch { /* panel closed */ }
        }
    }
}
/** Waits `ms`, or until `signal` is aborted. */
function waitOr(ms, signal) {
    return new Promise(done => {
        if (signal?.aborted) return done();
        const end = () => { clearTimeout(timer); signal?.removeEventListener('abort', end); done(); };
        const timer = setTimeout(end, ms);
        signal?.addEventListener('abort', end);
    });
}
/** Processes any recent reply that still carries a raw side-panel block (the handler never ran for it). */
async function healRecent(chatId, chat) {
    if (!isHmsChat(chatId, null, chat)) return false;
    const since = generating.get(chatId);
    if (since && Date.now() - since < 5 * 60 * 1000) return false;   // mid-generation: the reply is not finished
    let did = false;
    const recent = chat.filter(m => m.role === 'assistant').slice(-3);
    for (const m of recent) {
        const t = textOf(m.content);
        const k = `${chatId}:${m.id}:${t.length}`;
        if (healed.has(k) || !/<rpg_companion>[\s\S]*?<\/rpg_companion>/i.test(t)) continue;
        healed.add(k);
        try { await hmsHandleReply(chatId, chat, m, 'normal'); did = true; spindle.log.info(`[RPG Companion HMS] Processed a reply that still carried its side-panel block (${m.id}).`); }
        catch (e) { logW(`[RPG Companion HMS] Could not process a leftover side-panel block: ${e?.message || e}`); }
    }
    return did;
}

/** Keep the per-chat caches bounded: the oldest chats drop out and are simply re-read when opened again. */
function trimChatCaches(keep) {
    const maps = [chatStateCache, hmsCache, userNameCache, lorePool, loreChars, loreActivated, lastInjection, thoughtsCache, statesCache];
    for (const m of maps) {
        if (!m || typeof m.size !== 'number' || m.size <= 80) continue;
        for (const k of [...m.keys()]) {
            if (m.size <= 60) break;
            if (k === keep || k === SANDBOX_ID) continue;
            m.delete(k);
        }
    }
}

/** A test-zone message as the panel shows it: no HUD, tracker block, JSON or dialogue marks. Whole: the log scrolls, and a
 *  reply cut short read as a broken contract or letter (QA-1). */
function sandboxMessageText(m) {
    const t = textOf(m.content);
    const f = findHud(t);
    return (f ? t.slice(f.bodyEnd) : t).replace(/<rpg_companion>[\s\S]*?<\/rpg_companion>/g, '').replace(/```json[\s\S]*?```/g, '').replace(DIALOGUE_ANY_RE, '').trim();
}

/** A chat still on the bot's greeting: the catalog for the New game builder, or null. */
function newGamePanel(chat) {
    try {
        const g = catalogMessage(chat);
        if (!g || settings.showNewGame === false) return null;
        const c = catalogRead(chat);
        return c ? { pages: c.pages.length, handler: c.handler, canvas: c.canvas, version: `${g.id}:${(g.swipes || []).length}` } : null;
    } catch { return null; }
}

async function pushState(chatId) {
    trimChatCaches(chatId);
    if (!chatId) {
        toFrontend({ type: 'state', chatId: null, settings, paletteDefault: DIALOGUE_PALETTE_DEFAULT, perch: perchView() });
        return;
    }
    try {
        const chat = await chatApi.getMessages(chatId);
        if (await healRecent(chatId, chat)) chat.splice(0, chat.length, ...(await chatApi.getMessages(chatId)));
        const { data } = await collectCommitted(chatId, chat, null);
        const target = lastAssistant(chat);
        const cs = await getChatState(chatId);
        refreshThoughtsCache(chatId, chat);
        toFrontend({
            type: 'state',
            chatId,
            version: RPGC_VERSION,
            paletteDefault: DIALOGUE_PALETTE_DEFAULT,
            userName: await getUserName(chatId),
            data,
            target: target ? { messageId: target.id, swipeId: target.swipe_id ?? 0 } : null,
            busy: busyChats.has(chatId),
            status: chatStatus.get(chatId) || null,
            locks: cs.locks,
            checkpoint: cs.checkpoint ? { index: cs.checkpoint.index, messageId: cs.checkpoint.messageId, hiddenCount: (cs.checkpoint.hiddenIds || []).length } : null,
            encounterActive: !!(cs.encounter && cs.encounter.active),
            dnd: dndSheetClean(cs.dnd),
            chapters: { ...chaptersPanel(cs, chat), busy: chapterBusy.has(chatId) },
            chronicle: chronCfg().enabled ? { version: chronVersion(chat, cs, chatId), mode: chronCfg().cortex } : null,
            // a chat still on the bot's greeting: the catalog, for the New game builder
            newGame: newGamePanel(chat),
            ooc: (() => { try { return oocPanel(chatId, cs); } catch { return null; } })(),
            plotView: plotPanel(chat, cs),
            injuries: injPanel(chat, cs),
            world: worldPanel(chatId, chat, cs),
            hudSheet: (() => {
                try {
                    const m = latestHudMessage(chat);
                    const lines = worldLines(m ? parseHud(textOf(m.content)) : null);
                    return worldFind(lines, /^\[D&D CHARACTER SHEET\]$/i) ? worldDndSheet(lines) : null;
                } catch { return null; }
            })(),
            song: cs.song || null,
            immersive: immPanel(cs),
            immBusy: immBusy.has(chatId),
            // What lore the last side call actually carried. Silence here is the symptom to look
            // for: no books attached, nothing matched, or the permission is missing.
            lore: loreCfg().showInPanel ? (() => {
                const r = loreReportFor(chatId);
                const m = memoryReportFor(chatId);
                return {
                    names: r ? r.names : [], where: r ? r.where : null, at: r ? r.at : 0,
                    pooled: getLorePool(chatId).length, exact: !loreBooksDenied,
                    memory: m ? m.names : [], memoryOn: memCfg().enabled && !memoriesDenied,
                    engineOn: !!(isPlainObject(settings.hmsCore) ? settings.hmsCore.inCombat : true)
                };
            })() : null,
            avatars: settings.npcAvatars || {},
            cost: (() => { try { return costView(chatId, cs); } catch { return null; } })(),
            sandbox: chatId === SANDBOX_ID ? (sandbox ? { world: sandbox.world, worldName: (SANDBOX_WORLDS[sandbox.world] || {}).name, mode: sandbox.mode, busy: !!sandbox.busy, ended: sandboxEnded(cs),
                messages: sandbox.messages.slice(-14).map(m => ({ id: m.id, role: m.role, text: sandboxMessageText(m), hud: !!findHud(textOf(m.content)) })) } : { none: true }) : null,
            hms: isHmsChat(chatId, null, chat) ? hmsPanelState(chatId, chat, cs) : null,
            // Classic chats: the same people, party and phone panels, read from the tracker JSON.
            extras: isHmsChat(chatId, null, chat) ? null : (() => {
                const x = {};
                try { x.party = hmsPartyPanel(chat, cs); } catch { x.party = null; }
                try { x.relations = hmsRelationsPanel(chat, cs, undefined, true); } catch { x.relations = null; }
                try { x.comms = hmsCommsPanel(chat, cs); } catch { x.comms = null; }
                return x;
            })(),
            settings,
            perch: perchView()
        });
    } catch (e) {
        logW(`[RPG Companion HMS] pushState failed: ${e?.message || e}`);
        toFrontend({ type: 'state', chatId, settings, busy: busyChats.has(chatId), status: { kind: 'error', text: `Could not read this chat: ${e?.message || e}`, at: Date.now() } });
    }
}

