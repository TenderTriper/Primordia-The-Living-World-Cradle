// ───────────────────────────── Render-time cleanup ─────────────────────────────

spindle.registerMessageContentProcessor(async (ctx) => {
    noteUser(ctx.userId);
    if (ctx.origin !== 'render' || ctx.isUser) return;
    if (!ctx.content) return;
    let out = stripForDisplay(ctx.content);
    if (settings.enabled) {
        const dc = chatDisplayCfg();
        try { out = renderHudCard(out, dc); } catch (e) { logW(`[RPG Companion HMS] HUD card failed: ${e?.message || e}`); }
        try { out = renderPapers(out, dc, userNameCache.get(ctx.chatId) || null, ctx.chatId); } catch (e) { logW(`[RPG Companion HMS] Written things failed: ${e?.message || e}`); }
        try { out = await renderDialogue(out, ctx.chatId, ctx.messageId, dc); } catch (e) { logW(`[RPG Companion HMS] Dialogue display failed: ${e?.message || e}`); }
    }
    const under = settings.enabled ? chatDisplayCfg() : null;
    if (ctx.messageId && ctx.chatId && under && under.states === 'panel') {
        try {
            const sp = await getStatesFor(ctx.chatId, ctx.messageId);
            if (sp) {
                const cs = await getChatState(ctx.chatId);
                const atlas = atlasSafe(ctx.chatId);
                const html = statesPanelHtml(sp, parseHud(ctx.content), ctx.messageId, under, under.colours && isPlainObject(cs.dialogue) ? cs.dialogue.colours : null, cs.rooms, atlas);
                if (html) out = out.replace(/\s+$/, '') + '\n\n' + html;
            }
        } catch (e) {
            logW(`[RPG Companion HMS] Internal states render failed: ${e?.message || e}`);
        }
    } else if (ctx.messageId && ctx.chatId && under && under.states === 'thoughts' && thoughtsInChatEnabled()) {
        try {
            let look = '';
            try { const h = parseHud(ctx.content); look = hudCardVars(h ? hudWorld(h) : null, under); } catch { look = ''; }
            const html = buildThoughtsHtml(await getThoughtsFor(ctx.chatId, ctx.messageId), look);
            if (html) out = out.replace(/\s+$/, '') + '\n\n' + html;
        } catch (e) {
            logW(`[RPG Companion HMS] Thoughts render failed: ${e?.message || e}`);
        }
    }
    if (out !== ctx.content) return { content: out };
}, 50);

// ───────────────────────────── Separate mode generation ─────────────────────────────

async function buildCharacterInfo(chatId) {
    if (settings.narratorMode) {
        const desc = await resolveMacros('{{description}}\n{{personality}}', chatId);
        let s = 'You are acting as the narrator for this story. The narrator card provides context for the story tone and style:\n\n';
        s += `<narrator>\n${desc.trim()}\n</narrator>\n\n`;
        s += (settings.customNarratorPrompt || DEFAULT_NARRATOR_PROMPT) + '\n\n';
        return s;
    }
    const name = (await resolveMacros('{{char}}', chatId)).trim();
    const desc = (await resolveMacros('{{description}}\n{{personality}}', chatId)).trim();
    if (!name && !desc) return '';
    return `Character in this roleplay:\n\n<character="${name}">\n${desc}\n</character>\n\n`;
}

const cancelledRuns = new Set();
let runCounter = 0;
const activeRuns = new Map(); // chatId -> runId

function withTimeout(promise, ms) {
    let timer;
    return Promise.race([
        promise,
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('TIMEOUT')), ms); })
    ]).finally(() => clearTimeout(timer));
}

const separateQueue = new Map();    // chatId -> the newest reply asked for while a call ran: { targetId, swipeId } (H2B-21)

/**
 * The tracker call for one reply (`targetId`, else the newest assistant message), read from the swipe `swipeId` (else the one showing).
 * A reply that ends while a call runs waits for it and is read next, newest wait only (H2B-21); a manual Refresh while one runs is dropped.
 */
async function runSeparateUpdate(chatId, targetId = null, swipeId = null) {
    if (busyChats.has(chatId)) { if (targetId) separateQueue.set(chatId, { targetId, swipeId }); return; }
    let next = { targetId, swipeId };
    while (next) {
        await separateUpdateOnce(chatId, next.targetId, next.swipeId);
        next = separateQueue.get(chatId) || null;
        separateQueue.delete(chatId);
    }
}

async function separateUpdateOnce(chatId, targetId, swipeId) {
    const runId = ++runCounter;
    activeRuns.set(chatId, runId);
    busyChats.add(chatId);
    const started = Date.now();
    setStatus(chatId, 'busy', 'Generating trackers with a separate call…');
    await pushState(chatId);
    try {
        const chat = await chatApi.getMessages(chatId);
        const target = targetId ? chat.find(m => m.id === targetId) : lastAssistant(chat);
        if (!target) {
            if (targetId) await ledgerReplyGone(chatId, { id: targetId });          // H2B-22: the reply was deleted before the call started
            else setStatus(chatId, 'info', 'There is no reply to read trackers from yet.');
            return;
        }
        // H2B-11: a call is for one swipe; when another one shows now it is not run (Refresh reads the one that shows)
        if (swipeId !== null && (target.swipe_id ?? 0) !== swipeId) {
            setStatus(chatId, 'info', 'The tracker call was skipped because the swipe it was for is not the one showing now. Press Refresh to read the swipe that is showing.');
            return;
        }
        const userName = await getUserName(chatId);
        const { data: committed } = await collectCommitted(chatId, chat, target.id);
        const locks = (await getChatState(chatId)).locks;
        const readSwipe = target.swipe_id ?? 0;          // STA-2: the swipe whose text this call reads
        // The player may swipe while the model answers: what it read goes into the swipe it was read from (H2B-11), and the
        // stores that follow the swipe showing take nothing of it (they follow the replies kept: tasks/design/ledger.md)
        const movedNote = () => setStatus(chatId, 'info', 'The reply was swiped while the tracker call was running. What it read is kept with the swipe it was read from. Press Refresh to read the swipe that is showing.');

        if (isHmsChat(chatId, null, chat)) {
            // The companion block is the only thing a separate call fetches in an HMS chat.
            // With it switched off there is nothing to ask for, so no call is made.
            const nothing = () => setStatus(chatId, 'info', 'The side-panel block is switched off, or has nothing to carry, so there is nothing to fetch. The HUD is read from the reply itself.');
            if (!companionWanted(await getChatState(chatId))) { nothing(); return; }
            setStatus(chatId, 'busy', 'Reading who is in the scene…');
            await pushState(chatId);
            // Q91-2: the keys this call asks, taken before it is made; saved with its block below
            let askedSep = null;
            try { askedSep = [...await hmsAskedKeys(chatId, chat, target)]; } catch (e) { logW(`[RPG Companion HMS] The keys asked could not be saved: ${e?.message || e}`); }
            const comp = await hmsCompanionCall(chatId, chat, target, committed, locks);
            if (cancelledRuns.has(runId) || activeRuns.get(chatId) !== runId) return;
            if (!comp) { nothing(); return; }          // the request names no key this time: no call was made
            const secs = Math.round((Date.now() - started) / 1000);
            if (!comp.found) {
                setStatus(chatId, 'warning', `The side-panel call came back without readable data (${secs}s). Try Refresh again.`);
                return;
            }
            const fresh = await chatApi.getMessages(chatId);
            const shownMsg = fresh.find(m => m.id === target.id);
            if (!shownMsg) { await ledgerReplyGone(chatId, target); return; }          // H2B-22: deleted while the call ran: nothing is applied
            const stays = (shownMsg.swipe_id ?? 0) === readSwipe;
            const msg = swipeView(shownMsg, readSwipe);
            if (comp.fight && stays) await immAfterReply(chatId, msg, 'separate', { hud: parseHud(textOf(msg.content)), fight: comp.fight });
            const existing = getSwipeData(msg) || {};
            livingAfter(comp, livingCtx({ chatId, chat: fresh, st: await getChatState(chatId), userName, excludeId: msg.id, mode: 'separate', hud: parseHud(textOf(msg.content)) }));
            const info = { ...(existing.infoBox || {}) };
            if (comp.weather) info.weather = { forecast: comp.weather, emoji: '' };
            if (Number.isFinite(comp.tempC)) info.temperature = { value: comp.tempC, unit: 'C' };
            if (comp.wx) info.weatherDetail = comp.wx;
            // Q91-3: the call found its block, so the reply's block was read (true), unless the reply itself left it out and this is its catch-up (false stays, so the missed count holds)
            const written = await writeRecord(chatId, msg, { ...existing, mode: 'separate', block: existing.block !== false, ...(askedSep && existing.block !== false ? { asked: askedSep } : {}), characters: comp.characters || existing.characters || null, infoBox: info, survival: comp.you || existing.survival || null, party: comp.party || existing.party || null, relations: comp.relations || existing.relations || null, contacts: comp.contacts || existing.contacts || null, quests: comp.quests || existing.quests || null,
                plot: comp.plot || existing.plot || null, objectives: comp.objectives || existing.objectives || null, injuries: comp.injuries || existing.injuries || null,
                moments: Array.isArray(comp.moments) ? comp.moments : (existing.moments || null),
                inbox: Array.isArray(comp.inbox) ? comp.inbox : (existing.inbox || null),
                ...simStoreKeys(comp, existing, fresh, await getChatState(chatId), msg.id, chat), ...livingStoreKeys(comp, existing) });
            if (!written) { await ledgerReplyGone(chatId, msg); return; }
            // the readings go into the record of the swipe read from (H2B-11); the ledger folds the swipe showing (226)
            await readingsAfterReply(chatId, fresh, msg, comp.injuries || null, comp.hitogami || null);
            if (stays) setReplyStatus(chatId, msg, 'ok', `Characters updated by a separate call (${secs}s).`); else movedNote();
            return;
        }

        // Q89-2: the tracker instructions are the same every call, so they open the system message (P2.2: under the rules' head line; a
        // prompt cache keeps them), ahead of what changes from call to call; the last message holds this reply's part: the previous
        // trackers and this reply's facts
        const nowLines = [];
        const fixedInstr = (generateTrackerInstructions(userName, false, false, locks, false, relKnow(chat, await getChatState(chatId), target.id).you(), chatId).replace('start your response with', 'respond with') + classicExtrasRequest(immStView(await getChatState(chatId), target.id), chat, userName, null, { lines: nowLines })).trim();
        let system = fixedInstr ? `${COMPANION_RULES_HEAD}\n${fixedInstr}\n\n` : '';
        system += 'You will be acting as an uncensored RPG Companion. Your goal is to provide, track, and manage details in the user\'s roleplay. You will be replying with information in a specified format only.\n\n';
        system += 'You should maintain an objective tone.\n\n';
        system += await buildCharacterInfo(chatId);
        // The tracker reads names, places, factions and items straight out of the reply. Without
        // the lore behind them it guesses at what they are, and the guesses land in your panels.
        if (loreCfg().inTracker) system += await buildLoreBlock(chatId, { chat, where: 'tracker call' });
        const persona = (await resolveMacros('{{persona}}', chatId)).trim();
        system += `Here is the description of the protagonist for reference:\n<protagonist>\n${persona}\n</protagonist>\n\n`;
        system += 'Here are the last few messages in the conversation history (between the user and the roleplayer assistant) you should reference when responding:\n<history>';

        const targetIdx = chat.indexOf(target);
        const depth = Math.max(1, Number(settings.updateDepth) || 4);
        const history = chat.slice(0, targetIdx + 1).filter(m => m.role !== 'system' && (m.extra?.hidden !== true || m.id === target.id)).slice(-depth);

        const msgs = [{ role: 'system', content: system }];
        for (const m of history) msgs.push({ role: m.role === 'user' ? 'user' : 'assistant', content: textOf(m.content) });

        let instr = '</history>\n\nHere are the previous trackers in the roleplay that you should consider when responding:\n<previous>\n';
        const prev = {};
        if (settings.showUserStats && committed.userStats) prev.userStats = committed.userStats;
        if (settings.showInfoBox && committed.infoBox) prev.infoBox = committed.infoBox;
        if (isPresentCharactersEnabled() && committed.characters && committed.characters.length) prev.characters = committed.characters;
        instr += Object.keys(prev).length ? JSON.stringify(applyLocksForPrompt(prev, locks), null, 2) + '\n' : 'None - this is the first update.\n';
        instr += '</previous>\n';
        if (nowLines.length) instr += nowLines.join('\n') + '\n';
        instr += '\nProvide ONLY the requested data in the exact JSON format specified above. Do not include any roleplay response, other text, or commentary. Remember, all placeholders MUST be replaced with actual content. Do NOT wrap the JSON in code fences (```json). Output the JSON object directly.';
        msgs.push({ role: 'user', content: instr });

        spindle.log.info(`[RPG Companion HMS] Tracker call started (${msgs.length} messages, thinking ${settings.trackerThinking ? 'on' : 'off'})`);
        const request = { messages: msgs, ...userOpt() };
        if (!settings.trackerThinking) request.reasoning = { source: 'off' };
        const timeoutMs = Math.max(20, Number(settings.trackerTimeoutSec) || 180) * 1000;
        const res = await quietCall(request, timeoutMs, typeof chatId !== 'undefined' ? chatId : null);
        if (cancelledRuns.has(runId) || activeRuns.get(chatId) !== runId) {
            spindle.log.info('[RPG Companion HMS] Tracker call finished after it was cancelled; result discarded.');
            return;
        }
        const secs = Math.round((Date.now() - started) / 1000);
        const parsed = parseResponse(res?.content || '');
        if (parsed.found) enforceLocks(parsed, committed, locks);
        if (!parsed.found) {
            setStatus(chatId, 'warning', `The tracker call came back without readable tracker data (${secs}s). Try Refresh again.`);
            logW(`[RPG Companion HMS] Separate update returned no tracker data (the answer was ${String(res?.content || '').length} characters)`, res?.content);
            return;
        }
        const fresh = await chatApi.getMessages(chatId);
        const shownMsg = fresh.find(m => m.id === target.id);
        if (!shownMsg) { await ledgerReplyGone(chatId, target); return; }          // H2B-22: deleted while the call ran: nothing is applied
        const stays = (shownMsg.swipe_id ?? 0) === readSwipe;
        const msg = swipeView(shownMsg, readSwipe);
        const existing = getSwipeData(msg) || {};
        const ex = classicExtras(parsed, await getChatState(chatId));
        if (ex.fight && stays) await immAfterReply(chatId, msg, 'separate', { hud: null, fight: ex.fight });
        const written = await writeRecord(chatId, msg, {
            mode: 'separate',
            userStats: parsed.userStats || existing.userStats || null,
            infoBox: parsed.infoBox || existing.infoBox || null,
            characters: parsed.characters || existing.characters || null,
            party: ex.party || existing.party || null,
            relations: ex.relations || existing.relations || null,
            contacts: ex.contacts || existing.contacts || null,
            plot: ex.plot || existing.plot || null,
            objectives: ex.objectives || existing.objectives || null,
            injuries: ex.injuries || existing.injuries || null
        });
        if (!written) { await ledgerReplyGone(chatId, msg); return; }
        await readingsAfterReply(chatId, fresh, msg, ex.injuries || null, null);
        if (stays) setReplyStatus(chatId, msg, 'ok', `Trackers updated by a separate call (${secs}s).`); else movedNote();
        spindle.log.info(`[RPG Companion HMS] Tracker call finished in ${secs}s`);
    } catch (e) {
        const msg = String(e?.message || e);
        if (cancelledRuns.has(runId)) {
            // cancelled; status already set
        } else if (msg === 'TIMEOUT') {
            setStatus(chatId, 'error', `The tracker call took longer than ${Math.max(20, Number(settings.trackerTimeoutSec) || 180)}s and was abandoned. Raise the timeout in Settings or turn off thinking for tracker calls.`);
        } else if (msg.startsWith('PERMISSION_DENIED')) {
            setStatus(chatId, 'error', 'The "generation" permission is missing. Grant it in the Extensions panel.');
        } else {
            setStatus(chatId, 'error', `Tracker call failed: ${msg}`);
        }
        logE(`[RPG Companion HMS] Separate update failed: ${msg}`);
    } finally {
        if (cancelledRuns.has(runId) || activeRuns.get(chatId) !== runId) separateQueue.delete(chatId);       // cancelled: what waited is dropped too
        if (activeRuns.get(chatId) === runId) {
            activeRuns.delete(chatId);
            busyChats.delete(chatId);
        }
        cancelledRuns.delete(runId);
        await pushState(chatId);
    }
}

// ───────────────────────────── Per-chat state (seed, locks, checkpoint, encounter) ─────────────────────────────

const chatStateCache = new Map();
const chatStateUnread = new WeakSet();   // empty states handed out after a failed read of the chat's file: never saved (H2B-15)
const chatStatePending = new Map();   // chatId -> in-flight read, so two cold callers share one object (STA-1)

function emptyChatState() {
    return { v: 2, seed: null, locks: {}, checkpoint: null, encounter: null, encounterLogs: [], song: null, pins: {}, questNotes: [], survival: { log: [] }, party: { members: [] }, comms: { contacts: [] }, relPins: {}, spellbook: [], questFocus: null, xpAdjust: 0, immersive: null };
}

function getChatState(chatId) {
    if (chatStateCache.has(chatId)) return Promise.resolve(chatStateCache.get(chatId));
    let p = chatStatePending.get(chatId);
    if (!p) {
        p = loadChatState(chatId).finally(() => { if (chatStatePending.get(chatId) === p) chatStatePending.delete(chatId); });
        chatStatePending.set(chatId, p);
    }
    return p;
}

async function loadChatState(chatId) {
    const r = await readJsonFile(chatSeedPath(chatId), { object: true });
    const raw = r.failed ? null : (r.value ?? null);
    let st = emptyChatState();
    if (raw && raw.v === 2) st = { ...st, ...raw };
    else if (raw && (raw.userStats || raw.infoBox || raw.characters)) {
        st.seed = { userStats: raw.userStats || null, infoBox: raw.infoBox || null, characters: raw.characters || null };
    }
    if (!isPlainObject(st.locks)) st.locks = {};
    if (!Array.isArray(st.encounterLogs)) st.encounterLogs = [];
    if (!isPlainObject(st.pins)) st.pins = {};
    if (!Array.isArray(st.questNotes)) st.questNotes = [];
    if (!isPlainObject(st.survival) || !Array.isArray(st.survival.log)) st.survival = { log: [] };
    if (!isPlainObject(st.party) || !Array.isArray(st.party.members)) st.party = { members: [] };
    if (!isPlainObject(st.comms) || !Array.isArray(st.comms.contacts)) st.comms = { contacts: [] };
    if (r.failed) {
        // The file is there but could not be read (H2B-15): this empty state is for this call only. It is not cached, so the next
        // call reads again, and saveChatState refuses it, so the empty state never goes over the chat's real one.
        chatStateUnread.add(st);
        logW(`[RPG Companion HMS] Could not read the saved state of chat ${chatId}: ${r.error?.message || r.error}`);
        return st;
    }
    chatStateCache.set(chatId, st);
    return st;
}

async function saveChatState(chatId, st) {
    if (chatStateUnread.has(st)) {
        const e = new Error('this chat\u2019s saved state could not be read, and saving now would overwrite it. Try again in a moment.');
        toast.error(`Your change could not be saved: ${e.message}`);
        e.rpgcStorage = true;
        throw e;
    }
    chatStateCache.set(chatId, st);
    try {
        await spindle.storage.setJson(chatSeedPath(chatId), st, { indent: 2 });
    } catch (e) {
        // The change only lives in memory. Drop the cached copy so the next read comes from disk
        // (the change rolls back), and tell the player (STA-7).
        if (chatStateCache.get(chatId) === st) chatStateCache.delete(chatId);
        toast.error(`Your change could not be saved: ${e?.message || e}`);
        if (e && typeof e === 'object') e.rpgcStorage = true;
        throw e;
    }
}

// ───────────────────────────── Tracker locks ─────────────────────────────
// Locks live per chat (not per swipe), keyed by stat id or lower-cased name.

const LOCK_INSTRUCTION = '\n\nIMPORTANT: If an item, stat, quest, or field has "locked": true in its object, you MUST NOT change its value. Keep it exactly as it appears in the previous trackers. Only unlocked items can be modified. The "locked" field should ONLY be included if the item is actually locked - omit it for unlocked items.';

function lockKey(v) {
    return String(v ?? '').trim().toLowerCase();
}

// two letters that are no name of their own: titles and small words
const NAME_SMALL = new Set('mr ms dr st sr jr lt fr of de la le du no to in at on by'.split(' '));
// what stands before a name and names nobody by itself
const NAME_TITLES = new Set('the old young little big great high holy lady lord sir dame miss mrs madam madame master mistress king queen prince princess duke duchess count countess baron baroness captain commander general sergeant officer doctor professor father mother brother sister uncle aunt saint elder chief'.split(' '));
/** A word of a (lower-case) name that tells people apart: "ai" and "jo" do, an initial or a title does not. */
const nameWord = (w) => w.length >= 3 || (/^\p{L}{2}$/u.test(w) && !NAME_SMALL.has(w));

function itemName(it) {
    if (it === null || it === undefined) return '';
    if (typeof it !== 'object') return String(it);
    return String(it.name ?? it.item ?? it.title ?? it.value ?? '');
}

function hasAnyLock(node) {
    if (node === true) return true;
    if (!isPlainObject(node)) return false;
    return Object.values(node).some(hasAnyLock);
}

function markLocked(v) {
    if (isPlainObject(v)) return { ...v, locked: true };
    return { value: v, locked: true };
}

function lockList(list, lockMap) {
    if (!Array.isArray(list) || !isPlainObject(lockMap)) return list;
    return list.map(it => {
        if (!lockMap[lockKey(itemName(it))]) return it;
        return it && typeof it === 'object' ? { ...it, locked: true } : { name: String(it), locked: true };
    });
}

function applyLocksForPrompt(data, locks) {
    if (!data || !hasAnyLock(locks)) return data;
    const out = clone(data);
    const L = locks;
    const u = out.userStats;
    if (isPlainObject(u)) {
        if (Array.isArray(u.stats) && isPlainObject(L.stats)) {
            u.stats = u.stats.map(s => (s && (L.stats[s.id] || L.stats[lockKey(s.name)]) ? { ...s, locked: true } : s));
        }
        if (L.status && isPlainObject(u.status)) u.status = { ...u.status, locked: true };
        u.skills = lockList(u.skills, L.skills);
        if (isPlainObject(u.inventory) && isPlainObject(L.inventory)) {
            for (const cat of ['onPerson', 'clothing', 'assets']) u.inventory[cat] = lockList(u.inventory[cat], L.inventory[cat]);
            if (isPlainObject(u.inventory.stored) && isPlainObject(L.inventory.stored)) {
                for (const loc of Object.keys(u.inventory.stored)) u.inventory.stored[loc] = lockList(u.inventory.stored[loc], L.inventory.stored[loc]);
            }
        }
        if (isPlainObject(u.quests) && isPlainObject(L.quests)) {
            if (L.quests.main && u.quests.main !== undefined) u.quests.main = markLocked(u.quests.main);
            u.quests.optional = lockList(u.quests.optional, L.quests.optional);
        }
    }
    const b = out.infoBox;
    if (isPlainObject(b) && isPlainObject(L.infoBox)) {
        for (const [k, on] of Object.entries(L.infoBox)) if (on && b[k] !== undefined) b[k] = markLocked(b[k]);
    }
    if (Array.isArray(out.characters) && isPlainObject(L.characters)) {
        out.characters = out.characters.map(c => (c && L.characters[lockKey(itemName(c))] ? { ...c, locked: true } : c));
    }
    return out;
}

// Remove "locked" flags the model echoed back, and unwrap {value: [...], locked} wrappers
function stripLockFlags(v) {
    if (Array.isArray(v)) return v.map(stripLockFlags);
    if (!isPlainObject(v)) return v;
    const keys = Object.keys(v);
    if ('locked' in v && 'value' in v && keys.every(k => k === 'value' || k === 'locked') && (Array.isArray(v.value) || typeof v.value !== 'object')) {
        return Array.isArray(v.value) ? v.value.map(stripLockFlags) : { value: v.value };
    }
    const out = {};
    for (const [k, val] of Object.entries(v)) if (k !== 'locked') out[k] = stripLockFlags(val);
    return out;
}

function mergeLockedList(freshList, prevList, lockMap) {
    if (!isPlainObject(lockMap) || !Array.isArray(prevList)) return freshList;
    const locked = Object.keys(lockMap).filter(k => lockMap[k] === true);
    if (!locked.length) return freshList;
    const out = Array.isArray(freshList) ? freshList.slice() : [];
    for (const key of locked) {
        const prevItem = prevList.find(it => lockKey(itemName(it)) === key);
        if (prevItem === undefined) continue;
        const idx = out.findIndex(it => lockKey(itemName(it)) === key);
        if (idx >= 0) out[idx] = clone(prevItem);
        else out.push(clone(prevItem));
    }
    return out;
}

/** Restores locked values from the previous state onto freshly parsed data (mutates parsed). */
function enforceLocks(parsed, prev, locks) {
    for (const k of ['userStats', 'infoBox', 'characters']) if (parsed[k]) parsed[k] = stripLockFlags(parsed[k]);
    if (!hasAnyLock(locks) || !prev) return parsed;
    const L = locks;
    const pu = prev.userStats;
    const fu = parsed.userStats;
    if (isPlainObject(pu) && isPlainObject(fu)) {
        if (isPlainObject(L.stats) && Array.isArray(pu.stats)) {
            if (!Array.isArray(fu.stats)) fu.stats = [];
            for (const [id, on] of Object.entries(L.stats)) {
                if (on !== true) continue;
                const match = (s) => s && (s.id === id || lockKey(s.name) === id);
                const old = pu.stats.find(match);
                if (!old) continue;
                const i = fu.stats.findIndex(match);
                if (i >= 0) fu.stats[i] = clone(old);
                else fu.stats.push(clone(old));
            }
        }
        if (L.status === true && pu.status) fu.status = clone(pu.status);
        if (L.skills) fu.skills = mergeLockedList(fu.skills, pu.skills, L.skills);
        if (isPlainObject(L.inventory) && isPlainObject(pu.inventory)) {
            if (!isPlainObject(fu.inventory)) fu.inventory = {};
            for (const cat of ['onPerson', 'clothing', 'assets']) {
                if (L.inventory[cat]) fu.inventory[cat] = mergeLockedList(fu.inventory[cat], pu.inventory[cat], L.inventory[cat]);
            }
            if (isPlainObject(L.inventory.stored) && isPlainObject(pu.inventory.stored)) {
                if (!isPlainObject(fu.inventory.stored)) fu.inventory.stored = {};
                for (const [loc, map] of Object.entries(L.inventory.stored)) {
                    if (!hasAnyLock(map)) continue;
                    fu.inventory.stored[loc] = mergeLockedList(fu.inventory.stored[loc], pu.inventory.stored[loc], map);
                }
            }
        }
        if (isPlainObject(L.quests) && isPlainObject(pu.quests)) {
            if (!isPlainObject(fu.quests)) fu.quests = {};
            if (L.quests.main === true && pu.quests.main !== undefined) fu.quests.main = clone(pu.quests.main);
            if (L.quests.optional) fu.quests.optional = mergeLockedList(fu.quests.optional, pu.quests.optional, L.quests.optional);
        }
    }
    if (isPlainObject(L.infoBox) && isPlainObject(prev.infoBox) && isPlainObject(parsed.infoBox)) {
        for (const [k, on] of Object.entries(L.infoBox)) if (on === true && prev.infoBox[k] !== undefined) parsed.infoBox[k] = clone(prev.infoBox[k]);
    }
    if (isPlainObject(L.characters) && Array.isArray(prev.characters) && Array.isArray(parsed.characters)) {
        parsed.characters = mergeLockedList(parsed.characters, prev.characters, L.characters);
    }
    return parsed;
}

async function toggleLock(chatId, path) {
    if (!Array.isArray(path) || !path.length || path.length > 5) return;
    const st = await getChatState(chatId);
    const keys = path.map(p => String(p));
    if (keys.some(k => k === '__proto__' || k === 'constructor' || k === 'prototype')) return;   // STA-5
    let node = st.locks;
    for (let i = 0; i < keys.length - 1; i++) {
        if (!isPlainObject(node[keys[i]])) node[keys[i]] = {};
        node = node[keys[i]];
    }
    const last = keys[keys.length - 1];
    if (node[last] === true) delete node[last];
    else node[last] = true;
    await saveChatState(chatId, st);
}

// ───────────────────────────── Thoughts in chat ─────────────────────────────

const thoughtsCache = new Map(); // chatId -> Map(messageId -> characters[])
const thoughtsLoading = new Map();

function refreshThoughtsCache(chatId, chat) {
    const m = new Map();
    for (const msg of chat) {
        if (msg.role !== 'assistant') continue;
        const d = getSwipeData(msg);
        if (d && Array.isArray(d.characters) && d.characters.length) m.set(msg.id, d.characters);
    }
    thoughtsCache.set(chatId, m);
    statesFill(chatId, chat);
}

async function getThoughtsFor(chatId, messageId) {
    if (!thoughtsCache.has(chatId)) {
        if (!thoughtsLoading.has(chatId)) {
            thoughtsLoading.set(chatId, chatApi.getMessages(chatId)
                .then(chat => refreshThoughtsCache(chatId, chat))
                .catch(() => thoughtsCache.set(chatId, new Map()))
                .finally(() => thoughtsLoading.delete(chatId)));
        }
        await thoughtsLoading.get(chatId);
    }
    return thoughtsCache.get(chatId)?.get(messageId) || null;
}

function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function plainValue(v) {
    if (v === null || v === undefined) return '';
    if (isPlainObject(v)) {
        for (const k of ['content', 'value', 'status', 'name', 'title']) if (k in v) return plainValue(v[k]);
        return '';
    }
    if (Array.isArray(v)) return v.map(plainValue).filter(Boolean).join(', ');
    return String(v);
}

// Text sits in <span>s (see HUD_CARD_CSS): the app's markdown makes a paragraph of any text inside a block element.
const THOUGHTS_CSS = `
.rt{--rh-bg:#15151b;--rh-fg:#ddd;--rh-mute:#999;--rh-band:#333;--rh-band-fg:#fff;--rh-acc:#8c82ff;--rh-line:#444;--rh-soft:rgba(127,127,127,.12);
  display:block;margin:1em 0 .25em;border:1px solid var(--rh-line);border-radius:var(--rh-rad,10px);background:var(--rh-bg);color:var(--rh-fg);font-size:.93em;line-height:1.5;overflow:hidden;box-shadow:0 8px 22px -16px rgba(0,0,0,.7)}
.rt *{box-sizing:border-box}
.rt p{display:contents;margin:0}
.rt>details>summary{cursor:pointer;list-style:none;padding:.45em .85em;background:var(--rh-band);color:var(--rh-band-fg);font-size:.78em;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
.rt>details>summary::-webkit-details-marker{display:none}
.rt-list{display:block;padding:.35em .85em .8em}
.rt-one{display:block;margin-top:.55em}
.rt-name{display:block;font-weight:700}
.rt-cloud{position:relative;display:block;margin:.8em 0 0 .35em;padding:.5em .9em;border:1px solid var(--rh-line);border-radius:1.25em;background:var(--rh-soft);font-style:italic}
.rt-cloud::before,.rt-cloud::after{content:"";position:absolute;border:1px solid var(--rh-line);border-radius:50%;background:var(--rh-bg)}
.rt-cloud::before{left:1em;top:-.55em;width:.72em;height:.72em}
.rt-cloud::after{left:.4em;top:-.95em;width:.42em;height:.42em}
.rt.rt-easy{letter-spacing:.03em;word-spacing:.1em;line-height:1.75;font-size:1em}
.rt.rt-easy .rt-cloud{font-style:normal}
`.replace(/\n\s*/g, '');

/** The thoughts alone, under a reply: one cloud each. `vars` is the card look (hudCardVars); without it, plain greys. */
function buildThoughtsHtml(characters, vars = '') {
    const label = settings.trackerConfig.presentCharacters.thoughts?.name || 'Thoughts';
    const rows = (characters || []).map(c => {
        const t = plainValue(c?.thoughts).trim();
        if (!t) return '';
        const name = plainValue(c.name) || 'Someone';
        const emoji = plainValue(c.emoji);
        return `<div class="rt-one"><span class="rt-name">${escapeHtml(emoji ? emoji + ' ' : '')}${escapeHtml(name)}</span><span class="rt-cloud">${escapeHtml(t)}</span></div>`;
    }).filter(Boolean);
    if (!rows.length) return '';
    return `<style>${THOUGHTS_CSS}</style><div class="rt not-island-prose${settings.uiEasyRead === true ? ' rt-easy' : ''}"${vars ? ` style="${vars}"` : ''} role="group" aria-label="${escapeHtml(label)}"><details open><summary><span>💭 ${escapeHtml(label)}</span></summary><div class="rt-list">${rows.join('')}</div></details></div>`;
}

function thoughtsInChatEnabled() {
    return !!(settings.enabled && settings.showThoughtsInChat && isPresentCharactersEnabled() && settings.trackerConfig.presentCharacters.thoughts?.enabled);
}

// ───────────────────────────── Plot progression ─────────────────────────────

const DEFAULT_PLOT_RANDOM_PROMPT = 'Actually, the scene is getting stale. Introduce {{random::stakes::a plot twist::a new character::a cataclysm::a fourth-wall-breaking joke::a sudden atmospheric phenomenon::a plot hook::a running gag::an ecchi scenario::Death from Discworld::a new stake::a drama::a conflict::an angered entity::a god::a vision::a prophetic dream::Il Dottore from Genshin Impact::a new development::a civilian in need::an emotional bit::a threat::a villain::an important memory recollection::a marriage proposal::a date idea::an angry horde of villagers with pitchforks::a talking animal::an enemy::a cliffhanger::a short omniscient POV shift to a completely different character::a quest::an unexpected revelation::a scandal::an evil clone::death of an important character::harm to an important character::a romantic setup::a gossip::a messenger::a plot point from the past::a plot hole::a tragedy::a ghost::an otherworldly occurrence::a plot device::a curse::a magic device::a rival::an unexpected pregnancy::a brothel::a prostitute::a new location::a past lover::a completely random thing::a what-if scenario::a significant choice::war::love::a monster::lewd undertones::Professor Mari::a travelling troupe::a secret::a fortune-teller::something completely different::a killer::a murder mystery::a mystery::a skill check::a deus ex machina::three raccoons in a trench coat::a pet::a slave::an orphan::a psycho::tentacles::"there is only one bed" trope::accidental marriage::a fun twist::a boss battle::sexy corn::an eldritch horror::a character getting hungry, thirsty, or exhausted::horniness::a need for a bathroom break need::someone fainting::an assassination attempt::a meta narration of this all being an out of hand DND session::a dungeon::a friend in need::an old friend::a small time skip::a scene shift::Aurora Borealis, at this time of year, at this time of day, at this part of the country::a grand ball::a surprise party::zombies::foreshadowing::a Spanish Inquisition (nobody expects it)::a natural plot progression}} to make things more interesting! Be creative, but stay grounded in the setting.';
const DEFAULT_PLOT_NATURAL_PROMPT = 'Actually, the scene is getting stale. Progress it, to make things more interesting! Reintroduce an unresolved plot point from the past, or push the story further towards the current main goal. Be creative, but stay grounded in the setting.';

function resolveRandomMacros(text) {
    return String(text).replace(/\{\{random::([\s\S]*?)\}\}/g, (_, body) => {
        const opts = body.split('::');
        return opts[Math.floor(Math.random() * opts.length)];
    });
}

// ───────────────────────────── Chapter checkpoints ─────────────────────────────
// From before 1.9: a checkpoint hid every earlier message from the prompt. Chapters replaced it; a chat
// that still has one can show those messages again from the Chapters card.

async function releaseCheckpoint(chatId, st) {
    const ids = st.checkpoint?.hiddenIds || [];
    for (let i = 0; i < ids.length; i += 500) {
        try {
            await chatApi.setMessagesHidden(chatId, ids.slice(i, i + 500), false);
        } catch (e) {
            logW(`[RPG Companion HMS] Could not unhide some messages: ${e?.message || e}`);
        }
    }
    st.checkpoint = null;
}

// ───────────────────────────── Tracker presets ─────────────────────────────

let lastPresetCharacter = null;

function loadPresetInto(id) {
    const p = settings.presetManager.presets[id];
    if (!p) return false;
    settings.trackerConfig = mergeDeep(DEFAULT_SETTINGS.trackerConfig, p.trackerConfig || {});
    settings.presetManager.activePresetId = id;
    return true;
}

async function autoApplyPreset(characterId) {
    if (!characterId || characterId === lastPresetCharacter) return false;
    lastPresetCharacter = characterId;
    const pm = settings.presetManager || {};
    const target = pm.characterAssociations?.[characterId] || pm.defaultPresetId;
    if (!target || !pm.presets?.[target] || pm.activePresetId === target) return false;
    loadPresetInto(target);
    await saveSettings();
    spindle.log.info(`[RPG Companion HMS] Loaded preset "${pm.presets[target].name}" for this character`);
    return true;
}

async function handlePreset(p) {
    const pm = settings.presetManager;
    pm.presets = isPlainObject(pm.presets) ? pm.presets : {};
    pm.characterAssociations = isPlainObject(pm.characterAssociations) ? pm.characterAssociations : {};
    const cleanName = (n, fallback) => String(n || fallback).trim().slice(0, 80) || fallback;
    switch (p.op) {
        case 'create': {
            const id = 'preset_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
            pm.presets[id] = { id, name: cleanName(p.name, 'New preset'), trackerConfig: clone(settings.trackerConfig) };
            pm.activePresetId = id;
            break;
        }
        case 'save':
            if (pm.presets[p.id]) pm.presets[p.id].trackerConfig = clone(settings.trackerConfig);
            break;
        case 'load':
            loadPresetInto(p.id);
            break;
        case 'rename':
            if (pm.presets[p.id]) pm.presets[p.id].name = cleanName(p.name, pm.presets[p.id].name);
            break;
        case 'delete':
            delete pm.presets[p.id];
            for (const [cid, pid] of Object.entries(pm.characterAssociations)) if (pid === p.id) delete pm.characterAssociations[cid];
            if (pm.activePresetId === p.id) pm.activePresetId = null;
            if (pm.defaultPresetId === p.id) pm.defaultPresetId = null;
            break;
        case 'set_default':
            pm.defaultPresetId = p.id && pm.presets[p.id] ? p.id : null;
            break;
        case 'associate':
            if (p.characterId && pm.presets[p.id]) pm.characterAssociations[p.characterId] = p.id;
            break;
        case 'unassociate':
            if (p.characterId) delete pm.characterAssociations[p.characterId];
            break;
        case 'import': {
            const src = p.preset;
            const cfg = isPlainObject(src?.trackerConfig) ? src.trackerConfig : isPlainObject(src?.preset?.trackerConfig) ? src.preset.trackerConfig : null;
            if (!cfg) throw new Error('That file is not a tracker preset.');
            const id = 'preset_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
            pm.presets[id] = { id, name: cleanName(src.name || src.preset?.name, 'Imported preset'), trackerConfig: mergeDeep(DEFAULT_SETTINGS.trackerConfig, cfg) };
            break;
        }
        default:
            return;
    }
    await saveSettings();
}

