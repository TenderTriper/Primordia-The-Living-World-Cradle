// ───────────────────────────── Frontend messages ─────────────────────────────

// Actions that cost tokens or write to the chat. Refused while the extension is
// switched off — reading state, editing saved data and changing settings stay live.
const ACTIVE_ACTIONS = new Set([
    'refresh', 'world_moves', 'plot', 'generate_avatar', 'comms',
    'encounter_start', 'encounter_action', 'encounter_conclude', 'encounter_retry', 'immersive_start', 'chapter_summarize',
    'newgame_start', 'ooc_ask', 'ooc_chat', 'forge_start', 'power_forge_start', 'perch_ask'
]);
/** What the fight window sends and then waits for: each of these is answered with an `encounter` message, also when nothing comes of it (T146-5). */
const FIGHT_WAITS = /^encounter_(?:start|action|conclude|retry)$/;

// Each `fm…` handler below serves one message type (or a pair that shares a body). A bare
// `return` ends the request early, as it did when these were the bodies of the switch cases.

/** The newest story reply of a chat (the ledger's anchor: never an OOC answer or a greeting, H2B-25), or undefined. */
function fmLastReply(chat) {
    const a = ledgerAnchor(chat);
    return a ? a.msg : undefined;
}

/**
 * STA-16: a hand mark (care, Healed/Treated, a status, a form) belongs to one swipe of the reply it was made after:
 * a swipe is that message again, so what was done to the old text is not done to the new one. A mark made before
 * swipes were recorded has none and stays on every swipe.
 */
function opOnReply(op, msg) {
    if (!op || !msg || op.msgId !== msg.id) return false;
    return op.swipeId === undefined || op.swipeId === null || op.swipeId === (msg.swipe_id ?? 0);
}

/**
 * RV-6: swipe `idx` of a message was deleted and the later ones moved down: the hand marks made on it go, those on later swipes
 * follow their swipe, in every op store the ledger knows (225 LEDGER_OPS; the gate accept/dismiss refs too, N4).
 */
async function opsSwipeDeleted(chatId, msgId, idx) {
    try {
        const st = await getChatState(chatId);
        const changed = ledgerOpsSwipeDeleted(st, msgId, idx);
        if (changed) await saveChatState(chatId, st);
        return changed;
    } catch (e) {
        logW(`[RPG Companion HMS] Could not move the hand marks after a swipe was deleted: ${e?.message || e}`);
        return false;
    }
}

/** RV-6: the tracker data kept in the message by swipe number moves down with the swipes, as the host moved them; the deleted swipe's goes. */
async function swipeDataDeleted(chatId, msg, idx) {
    try {
        const store = msg && msg.metadata && msg.metadata[META_KEY] && msg.metadata[META_KEY].swipes;
        if (!isPlainObject(store)) return false;
        const metadata = { ...msg.metadata, [META_KEY]: { ...msg.metadata[META_KEY], swipes: swipeKeysShift(store, idx) } };
        await chatApi.updateMessage(chatId, msg.id, { metadata });
        msg.metadata = metadata;
        relTouched();
        thoughtsCache.delete(chatId);
        statesDrop(chatId);
        return true;
    } catch (e) {
        logW(`[RPG Companion HMS] Could not move the tracker data after a swipe was deleted: ${e?.message || e}`);
        return false;
    }
}

/** One line of free text from the panel: whitespace collapsed, cut to n characters. */
function fmClip(v, n) {
    return String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
}

async function fmGetState(payload) {
    if (payload.chatId && payload.chatId !== SANDBOX_ID) lastRealChatId = payload.chatId;
    if (payload.refreshName) userNameCache.delete(payload.chatId);
    if (payload.characterId) await autoApplyPreset(payload.characterId);
    await pushState(payload.chatId || null);
}

async function fmSaveTrackers(payload) {
    const { chatId, data } = payload;
    if (!chatId || !data) return;
    const chat = await chatApi.getMessages(chatId);
    const target = lastAssistant(chat);
    const clean = {
        userStats: data.userStats || null,
        infoBox: data.infoBox || null,
        characters: Array.isArray(data.characters) ? data.characters : null
    };
    if (target) await writeRecord(chatId, target, clean);      // T77-1: merged, so the rest of the reply's record (a fight, wounds, song) stays
    else {
        const st = await getChatState(chatId);
        st.seed = clean;
        await saveChatState(chatId, st);
    }
    await pushState(chatId);
}

async function fmSaveSettings(payload) {
    if (!isPlainObject(payload.settings)) return;
    await settingsReady;
    if (Number.isFinite(Number(payload.rev))) settingsRev = Math.max(settingsRev, Number(payload.rev));
    if (payload.settings.rpgcSettingsLoading) {
        // made from the defaults the panel was given before the file was read: taking it would overwrite the real settings
        await pushState(payload.chatId || null);
        return;
    }
    // Portraits are written by the backend alone (generate_avatar, clear_avatar); the panel's copy can be older than a portrait just made (STA-13)
    const keepAvatars = settings.npcAvatars;
    const keepRoll = settings.lastDiceRoll, keepEnded = settings.lastDiceEndedAt;
    settings = mergeDeep(DEFAULT_SETTINGS, payload.settings);
    if (isPlainObject(keepAvatars)) settings.npcAvatars = keepAvatars;
    // A roll the backend has used and ended can still sit in the panel's copy: only a newer roll (or a clear) is taken from it (H2B-26)
    settings.lastDiceRoll = dicePanelRoll(settings.lastDiceRoll, keepRoll, keepEnded);
    if (keepEnded) settings.lastDiceEndedAt = keepEnded; else delete settings.lastDiceEndedAt;
    settings.settingsVersion = DEFAULT_SETTINGS.settingsVersion;
    hmsCfgVer++;
    await saveSettings();
    ensureLoreWatch();
    await pushState(payload.chatId || null);
}

async function fmListConnections() {
    const list = await listConnections(true);
    toFrontend({ type: 'connections', available: !!list, list: list || [] });
}

async function fmResetSettings(payload) {
    await settingsReady;
    const keep = { classicStats: settings.classicStats, level: settings.level };
    settings = mergeDeep(DEFAULT_SETTINGS, keep);
    hmsCfgVer++;
    await saveSettings();
    await pushState(payload.chatId || null);
}

async function fmCancelRefresh(payload) {
    const { chatId } = payload;
    const runId = activeRuns.get(chatId);
    if (runId) {
        cancelledRuns.add(runId);
        activeRuns.delete(chatId);
    }
    busyChats.delete(chatId);
    setStatus(chatId, 'info', 'Tracker call cancelled.');
    await pushState(chatId);
}

async function fmClearChatTrackers(payload) {
    const { chatId } = payload;
    if (!chatId) return;
    const chat = await chatApi.getMessages(chatId);
    for (const m of chat) {
        if (m.metadata && m.metadata[META_KEY]) {
            const metadata = { ...m.metadata };
            delete metadata[META_KEY];
            await chatApi.updateMessage(chatId, m.id, { metadata });
            relTouched();
        }
    }
    const st = await getChatState(chatId);
    st.seed = null;
    st.locks = {};
    await saveChatState(chatId, st);
    await pushState(chatId);
}

async function fmToggleLock(payload) {
    if (!payload.chatId) return;
    await toggleLock(payload.chatId, payload.path);
    await pushState(payload.chatId);
}

async function fmPlot(payload) {
    const { chatId, kind } = payload;
    if (!chatId) return;
    const chat = await chatApi.getMessages(chatId);
    const last = chat[chat.length - 1];
    const base = kind === 'random'
        ? (settings.customPlotRandomPrompt || DEFAULT_PLOT_RANDOM_PROMPT)
        : (settings.customPlotNaturalPrompt || DEFAULT_PLOT_NATURAL_PROMPT);
    const lastIsReply = !!(last && last.role === 'assistant');
    if (chatId === SANDBOX_ID) {
        // not OOC: OOC turns are answered outside the story
        await chatApi.appendMessage(chatId, { role: 'user', content: `[Story nudge] ${resolveRandomMacros(base)}` }, { triggerGeneration: true });
        return;
    }
    toFrontend({ type: 'plot_prompt', chatId, kind, prompt: resolveRandomMacros(base), endpoint: lastIsReply ? 'continue' : 'normal', messageId: lastIsReply ? last.id : null });
}

async function fmClearCheckpoint(payload) {
    if (!payload.chatId) return;
    const st = await getChatState(payload.chatId);
    const n = (st.checkpoint?.hiddenIds || []).length;
    await releaseCheckpoint(payload.chatId, st);
    await saveChatState(payload.chatId, st);
    setStatus(payload.chatId, 'ok', `Chapter ended. ${n} message${n === 1 ? ' is' : 's are'} visible to the prompt again.`);
    await pushState(payload.chatId);
}

async function fmPreset(payload) {
    try {
        await handlePreset(payload);
    } catch (e) {
        setStatus(payload.chatId, 'error', String(e?.message || e));
    }
    await pushState(payload.chatId || null);
}

async function fmQuestNote(payload) {
    if (!payload.chatId) return;
    const cs = await getChatState(payload.chatId);
    cs.questNotes = Array.isArray(cs.questNotes) ? cs.questNotes : [];
    if (payload.op === 'add' && payload.text) {
        let qid = 'q' + Date.now().toString(36);
        for (let n = 2; cs.questNotes.some(q => q.id === qid); n++) qid = 'q' + Date.now().toString(36) + '-' + n;   // two adds in one millisecond (CLN1-3)
        cs.questNotes.push({ id: qid, text: String(payload.text).slice(0, 200), state: 'open' });
    } else if (payload.op === 'cycle' && payload.id) {
        const q = cs.questNotes.find(x => x.id === payload.id);
        if (q) {
            const order = ['open', 'live', 'closing', 'done'];
            q.state = order[(order.indexOf(q.state) + 1) % order.length];
        }
    } else if (payload.op === 'remove' && payload.id) {
        cs.questNotes = cs.questNotes.filter(x => x.id !== payload.id);
    } else if (payload.op === 'edit' && payload.id) {
        const q = cs.questNotes.find(x => x.id === payload.id);
        if (q) q.text = String(payload.text || '').slice(0, 200);
    }
    await saveChatState(payload.chatId, cs);
    await pushState(payload.chatId);
}

async function fmEncounterHistory(payload) {
    if (!payload.chatId) return;
    const cs = await getChatState(payload.chatId);
    toFrontend({ type: 'encounter_history', chatId: payload.chatId, logs: cs.encounterLogs || [] });
}

async function fmHudPin(payload) {
    if (!payload.chatId || !payload.key) return;
    await hmsTogglePin(payload.chatId, String(payload.key));
    await pushState(payload.chatId);
}

async function fmHudRestore(payload) {
    if (!payload.chatId) return;
    await hmsRestore(payload.chatId, payload.key ? [String(payload.key)] : null);
    await pushState(payload.chatId);
}

async function fmHudEdit(payload) {
    if (!payload.chatId) return;
    const why = await hmsEditHud(payload.chatId, payload);
    toFrontend({ type: 'hud_edited', chatId: payload.chatId, messageId: payload.messageId, why });
    setStatus(payload.chatId, why ? 'warning' : 'ok', why || 'The HUD in the newest reply was changed. The story and every card read it from now on.');
    if (!(await ledgerSync(payload.chatId, 'hand'))) await pushState(payload.chatId);
}

async function fmHudInsert(payload) {
    if (!payload.chatId) return;
    await hmsInsertLastHud(payload.chatId);
    await pushState(payload.chatId);
}

async function fmDiagnostics(payload) {
    toFrontend({ type: 'diagnostics', chatId: payload.chatId || null, report: await hmsDiagnostics(payload.chatId || null, !!payload.includeReply, payload.asked) });
}

async function fmQuestFocus(payload) {
    if (!payload.chatId) return;
    const st = await getChatState(payload.chatId);
    st.questFocus = payload.name && lockKey(payload.name) !== st.questFocus ? lockKey(payload.name) : null;
    await saveChatState(payload.chatId, st);
    await pushState(payload.chatId);
}

async function fmXpAdjust(payload) {
    if (!payload.chatId || !Number.isFinite(Number(payload.delta))) return;
    const st = await getChatState(payload.chatId);
    // QA-3: the buttons move the XP shown (never below 0) by their step and stop at 0. The hand change starts from what is
    // shown: a part of it already hidden below 0 (a swipe took back a reply's XP) is dropped first.
    let earned = 0;
    try { earned = youXpEarned(youReadings(await chatApi.getMessages(payload.chatId))); } catch { /* no chat to read: nothing earned */ }
    const floor = -earned || 0;                 // the hand change that shows 0 XP (never -0)
    st.xpAdjust = Math.max(floor, Math.round(Math.max(Number(st.xpAdjust) || 0, floor) + Number(payload.delta)));
    await saveChatState(payload.chatId, st);
    await pushState(payload.chatId);
}

// ── the test zone ──

async function fmSandboxStart(payload) {
    if (payload.mode === 'live' && !settings.enabled) return;
    await sandboxStart(payload);
}

async function fmSandboxSay(payload) {
    if (!sandbox || typeof payload.text !== 'string' || !payload.text.trim()) return;
    if (sandbox.mode === 'live' && !settings.enabled) {
        setStatus(SANDBOX_ID, 'info', 'RPG Companion is switched off.');
        await pushState(SANDBOX_ID);
        return;
    }
    // H2J-5, TZ-1: once a Demo has played its script, the test zone's appendMessage refuses the turn and shows the notice
    await chatApi.appendMessage(SANDBOX_ID, { role: 'user', content: payload.text.slice(0, 2000) }, { triggerGeneration: true });
}

async function fmSandboxMode(payload) {
    if (!sandbox) return;
    sandbox.mode = payload.mode === 'live' ? 'live' : 'demo';
    await saveSandbox();
    await pushState(SANDBOX_ID);
}

async function fmSandboxRace(payload) {
    if (!sandbox) return;
    sandbox.raceTry = SANDBOX_RACE_TRY.some(([l]) => l === payload.race) ? payload.race : null;
    hmsCache.delete(SANDBOX_ID);
    // another race is another body: the form and parts you set for the last one do not carry over
    try {
        const tst = await getChatState(SANDBOX_ID);
        if (tst.race && Array.isArray(tst.race.ops) && tst.race.ops.length) { tst.race.ops = []; await saveChatState(SANDBOX_ID, tst); }
    } catch { /* nothing kept */ }
    await saveSandbox();
    await pushState(SANDBOX_ID);
}

async function fmSandboxReset() {
    sandbox = null;
    hmsCache.delete(SANDBOX_ID); chatStateCache.delete(SANDBOX_ID);
    // Clear also empties what the practice chat had kept (its people, minds, body, picks), not only its messages
    try { await saveChatState(SANDBOX_ID, emptyChatState()); } catch { /* nothing kept */ }
    try { setLorePool(SANDBOX_ID, []); atlasCache.delete(SANDBOX_ID); } catch { /* no book loaded */ }
    try { await spindle.storage.setJson(SANDBOX_FILE, null); } catch { /* none */ }
    await pushState(SANDBOX_ID);
}

// ── edits that hand the whole payload to a system's own editor ──

async function fmRelPin(payload) {
    if (!payload.chatId || typeof payload.name !== 'string') return;
    await hmsRelPin(payload.chatId, payload);
    await pushState(payload.chatId);
}

async function fmCharEdit(payload) {
    if (!payload.chatId) return;
    await charEdit(payload.chatId, payload);
    await pushState(payload.chatId);
}

async function fmSpellEdit(payload) {
    if (!payload.chatId) return;
    await spellEdit(payload.chatId, payload);
    await pushState(payload.chatId);
}

async function fmGateEdit(payload) {
    if (!payload.chatId) return;
    await gateEdit(payload.chatId, payload);
    await pushState(payload.chatId);
}

// ── health: the Treat tray, measurements, hand marks, prostheses ──

/** Treat: one care act on the last reply. False when there is no reply to attach it to. */
async function fmHealthCare(payload, hst) {
    const chat = await chatApi.getMessages(payload.chatId);
    const lastA = fmLastReply(chat);
    if (!lastA) return false;
    hst.health.ops.push({ msgId: lastA.id, swipeId: lastA.swipe_id ?? 0, act: fmClip(payload.act, 24), where: fmClip(payload.where, 40), say: fmClip(payload.say, 160), at: Date.now() });
    hst.health.ops = hst.health.ops.slice(-80);
    return true;
}

/** Your height, weight, measurements and hair, typed in (per form when one is named). */
async function fmHealthMeasure(payload, hst) {
    if (!isPlainObject(hst.health.measure)) hst.health.measure = {};
    // in another shape, its own numbers
    const fkey = payload.form ? lockKey(payload.form).slice(0, 40) : null;
    if (fkey) {
        if (!isPlainObject(hst.health.measureForm)) hst.health.measureForm = {};
        if (!isPlainObject(hst.health.measureForm[fkey])) hst.health.measureForm[fkey] = {};
    }
    const mtarget = fkey ? hst.health.measureForm[fkey] : hst.health.measure;
    const imp = hlCfg().units === 'imperial';
    // a character under 18 keeps a height and a weight only
    let minor = false;
    try { minor = relKnow(await chatApi.getMessages(payload.chatId), hst).you(); } catch { minor = false; }
    if (minor) for (const k of ['bust', 'waist', 'hips']) delete mtarget[k];
    for (const k of (minor ? ['height', 'weight'] : ['height', 'weight', 'bust', 'waist', 'hips'])) if (k in (payload.values || {})) {
        const v = hlMeasureParse(k, payload.values[k], imp);
        if (v == null) delete mtarget[k]; else mtarget[k] = v;
    }
    if ('hair' in (payload.values || {})) {              // words, drawn on the figure (task 106)
        const hair = String(payload.values.hair ?? '').replace(/[<>\r\n]/g, ' ').trim().slice(0, 60);
        if (hair) mtarget.hair = hair; else delete mtarget.hair;
    }
}

/** Healed / Treated by hand. False when there is nothing to mark. */
async function fmHealthMark(payload, hst) {
    const chat = await chatApi.getMessages(payload.chatId);
    const lastA = fmLastReply(chat);
    if (!lastA || !payload.key || !['healed', 'treated'].includes(payload.as)) return false;
    hst.health.ops.push({ msgId: lastA.id, swipeId: lastA.swipe_id ?? 0, mark: fmClip(payload.key, 80), as: payload.as, say: fmClip(payload.say, 160), at: Date.now() });
    hst.health.ops = hst.health.ops.slice(-80);
    return true;
}

/** A peg leg, a hook, a metal arm in place of a lost limb. False when no limb is named. */
function fmHealthProsthetic(payload, hst) {
    if (!isPlainObject(hst.health.pros)) hst.health.pros = {};
    const lk = String(payload.limb || '').replace(/[^a-z_]/g, '').slice(0, 12);
    if (!lk) return false;
    if (!payload.kind) delete hst.health.pros[lk];
    else hst.health.pros[lk] = { kind: String(payload.kind).slice(0, 24), broken: payload.broken === true };
    return true;
}

async function fmHealthEdit(payload) {
    if (!payload.chatId) return;
    const hst = await getChatState(payload.chatId);
    if (!isPlainObject(hst.health)) hst.health = {};
    if (!Array.isArray(hst.health.ops)) hst.health.ops = [];
    if (payload.op === 'care') {
        if (!await fmHealthCare(payload, hst)) return;
    } else if (payload.op === 'measure') {
        await fmHealthMeasure(payload, hst);
    } else if (payload.op === 'mark') {
        if (!await fmHealthMark(payload, hst)) return;
    } else if (payload.op === 'prosthetic') {
        if (!fmHealthProsthetic(payload, hst)) return;
    } else if (payload.op === 'undo') {
        // N7: the newest op on the reply shown now, not the newest of any reply
        const shown = fmLastReply(await chatApi.getMessages(payload.chatId));
        const i = shown ? hst.health.ops.map(o => opOnReply(o, shown)).lastIndexOf(true) : -1;
        if (i >= 0) hst.health.ops.splice(i, 1);
    } else if (payload.op === 'reset') hst.health.ops = [];
    await saveChatState(payload.chatId, hst);
    await pushState(payload.chatId);
}

// ── papers, people off screen, race ──

/** A writer's seal set by hand; a contract ended by hand. */
async function fmPaperOp(payload) {
    if (!payload.chatId) return;
    const pst = await getChatState(payload.chatId);
    if (!isPlainObject(pst.papers)) pst.papers = {};
    if (payload.op === 'seal' && payload.name) {
        if (!isPlainObject(pst.papers.seals)) pst.papers.seals = {};
        const sk = lockKey(String(payload.name));            // the key papersOf() reads, uncut (H2B-30)
        const sv = String(payload.seal || '').trim().slice(0, 80);
        if (sv) pst.papers.seals[sk] = sv; else delete pst.papers.seals[sk];
    } else if (payload.op === 'end' && payload.id) {
        if (!isPlainObject(pst.papers.ended)) pst.papers.ended = {};
        const ek = String(payload.id);                        // the id papersOf() reads, uncut (H2B-30)
        if (payload.on === false) delete pst.papers.ended[ek]; else pst.papers.ended[ek] = Date.now();
    } else return;
    await saveChatState(payload.chatId, pst);
    await pushState(payload.chatId);
}

/** A person starred: they live their own lives off screen. */
async function fmNpcStar(payload) {
    if (!payload.chatId || !payload.name) return;
    const sst = await getChatState(payload.chatId);
    if (!isPlainObject(sst.offscreen)) sst.offscreen = {};
    if (!isPlainObject(sst.offscreen.stars)) sst.offscreen.stars = {};
    const sk = lockKey(String(payload.name).slice(0, 40));
    if (payload.on === false) delete sst.offscreen.stars[sk];
    else if (Object.keys(sst.offscreen.stars).length < 12) sst.offscreen.stars[sk] = String(payload.name).slice(0, 40);
    await saveChatState(payload.chatId, sst);
    await pushState(payload.chatId);
}

/** A person's status set by hand. */
async function fmNpcStatus(payload) {
    if (!payload.chatId || !payload.name) return;
    const nst = await getChatState(payload.chatId);
    if (!isPlainObject(nst.npcStatus)) nst.npcStatus = {};
    if (!Array.isArray(nst.npcStatus.ops)) nst.npcStatus.ops = [];
    if (payload.op === 'figure') {                              // male or female chart, by hand: chat-wide, on no reply
        if (!isPlainObject(nst.npcStatus.figure)) nst.npcStatus.figure = {};
        const fk = lockKey(String(payload.name).slice(0, 40));
        if (['male', 'female'].includes(payload.figure)) nst.npcStatus.figure[fk] = payload.figure; else delete nst.npcStatus.figure[fk];
        await saveChatState(payload.chatId, nst);
        await pushState(payload.chatId);
        return;
    }
    const nchat = await chatApi.getMessages(payload.chatId);
    const lastA = fmLastReply(nchat);
    if (!lastA) return;
    const now = (Array.isArray(payload.now) ? payload.now : [payload.now]).map(x => String(x || '')).filter(x => NPC_ST[x]).slice(0, 4);
    nst.npcStatus.ops.push({ msgId: lastA.id, swipeId: lastA.swipe_id ?? 0, name: String(payload.name).slice(0, 40), now, note: payload.note ? String(payload.note).slice(0, 80) : null, at: Date.now() });
    nst.npcStatus.ops = nst.npcStatus.ops.slice(-60);
    await saveChatState(payload.chatId, nst);
    await pushState(payload.chatId);
}

/** Your form and hidden parts, set by hand. */
async function fmRaceEdit(payload) {
    if (!payload.chatId) return;
    const rst = await getChatState(payload.chatId);
    if (!isPlainObject(rst.race)) rst.race = {};
    if (!Array.isArray(rst.race.ops)) rst.race.ops = [];
    if (payload.op === 'reset') rst.race.ops = [];
    else if (payload.op === 'body' || payload.op === 'body_clear') {
        // Pattern 3 layer 2: the body you confirmed or corrected for one race name (shape, tail count, ears, size)
        const key = raceBodyKey(payload.name);
        if (!key || ['__proto__', 'constructor', 'prototype'].includes(key)) return;
        const bodies = isPlainObject(rst.race.bodies) ? rst.race.bodies : {};
        if (payload.op === 'body_clear') delete bodies[key];
        else {
            const b = {};
            if (RACE_BODY_PLANS.includes(payload.plan)) b.plan = payload.plan;
            if (Number.isInteger(payload.tails) && payload.tails >= 0 && payload.tails <= 9) b.tails = payload.tails;
            if (RACE_BODY_EARS.includes(payload.ears)) b.ears = payload.ears;
            if (Number.isFinite(payload.size) && payload.size >= 0.1 && payload.size <= 5) b.size = Math.round(payload.size * 100) / 100;
            delete bodies[key];
            bodies[key] = { ...b, at: Date.now() };
        }
        const keys = Object.keys(bodies);
        for (const k of keys.slice(0, Math.max(0, keys.length - 40))) delete bodies[k];
        rst.race.bodies = bodies;
    } else {
        const rchat = await chatApi.getMessages(payload.chatId);
        const lastA = fmLastReply(rchat);
        if (!lastA) return;
        if (payload.op === 'form') {
            rst.race.ops.push({ msgId: lastA.id, swipeId: lastA.swipe_id ?? 0, op: 'form', value: String(payload.value || 'own').replace(/\s+/g, ' ').trim().slice(0, 40) || 'own', at: Date.now() });
        } else if (payload.op === 'shown' && RACE_PARTS.includes(payload.part) && ['out', 'hidden', 'broken'].includes(payload.value)) {
            rst.race.ops.push({ msgId: lastA.id, swipeId: lastA.swipe_id ?? 0, op: 'shown', part: payload.part, value: payload.value, at: Date.now() });
        }
        rst.race.ops = rst.race.ops.slice(-40);
    }
    await saveChatState(payload.chatId, rst);
    await pushState(payload.chatId);
}

async function fmSimEdit(payload) {
    if (!payload.chatId) return;
    await simEdit(payload.chatId, payload);
    await pushState(payload.chatId);
}

async function fmComms(payload) {
    if (!payload.chatId) return;
    await hmsCommsSend(payload.chatId, payload);
    await pushState(payload.chatId);
}

async function fmPartyMember(payload) {
    if (!payload.chatId || typeof payload.name !== 'string') return;
    await hmsPartyMember(payload.chatId, payload);
    await pushState(payload.chatId);
}

async function fmSurvivalLog(payload) {
    if (!payload.chatId) return;
    await hmsSurvivalLog(payload.chatId, payload);
    await pushState(payload.chatId);
}

async function fmQuestRestore(payload) {
    if (!payload.chatId || typeof payload.name !== 'string') return;
    const ok = await hmsQuestRestore(payload.chatId, payload.name.slice(0, 200), typeof payload.state === 'string' ? payload.state.slice(0, 60) : null);
    setStatus(payload.chatId, ok ? 'ok' : 'info', ok ? `"${payload.name}" is back on the Quests line, so its entry loads again.` : 'Nothing to put back — the quest is already on the line, or there is no HUD.');
    await pushState(payload.chatId);
}

async function fmHudDismiss(payload) {
    if (!payload.chatId) return;
    const chat = await chatApi.getMessages(payload.chatId);
    const msg = latestHudMessage(chat);
    // T85-1: every line and notice the row shows is kept as dismissed, so a measure again (a swipe or delete of the reply before) leaves them out
    if (msg) await updateGuard(payload.chatId, chat, msg, g => guardDismiss(g, (g.missing || []).map(x => x.key), true));
    await pushState(payload.chatId);
}

async function fmWorldMoves(payload) {
    if (!payload.chatId) return;
    try {
        await hmsWorldMoves(payload.chatId);
    } catch (e) {
        setStatus(payload.chatId, 'error', `Could not move the world: ${e?.message || e}`);
    }
    await pushState(payload.chatId);
}

async function fmClearAvatar(payload) {
    const key = avatarKey(payload.name);
    if (key && isPlainObject(settings.npcAvatars) && settings.npcAvatars[key]) {
        delete settings.npcAvatars[key];
        await saveSettings();
        await pushState(payload.chatId || null);
    }
}

// ── Design 3 (4C): a move by hand and a warning dismissed (Q84-1; 228 holds the store and the readers) ──

/** What a move may go to: an item's category (INV_KINDS or other), a room's floor (its z), a wound's body part (a zone id). */
function fmMoveTo(kind, v) {
    if (kind === 'item') return INV_KINDS.some(([k]) => k === v) || v === 'other' ? v : null;
    // a floor: an integer, or one written in plain digits ("0x10", "1e2" and " 3 " are not floors)
    if (kind === 'room') return Number.isInteger(v) ? v : typeof v === 'string' && /^-?\d+$/.test(v) ? Number(v) : null;
    return typeof v === 'string' && /^[a-z][a-z0-9_]{0,39}$/.test(v) ? v : null;
}

/** C3: `set` moves a thing (an op on the newest story reply); `undo` takes back the newest move of that thing on the shown chain. */
async function fmMove(payload) {
    if (!payload.chatId || !MOVE_KINDS.includes(payload.kind) || typeof payload.key !== 'string' || !payload.key.trim()) return;
    const key = payload.key.trim().slice(0, 160);
    const chat = await chatApi.getMessages(payload.chatId);
    const st = await getChatState(payload.chatId);
    if (!isPlainObject(st.moves)) st.moves = {};
    if (!Array.isArray(st.moves.ops)) st.moves.ops = [];
    if (payload.op === 'set') {
        const to = fmMoveTo(payload.kind, payload.to), a = ledgerAnchor(chat);
        if (to === null || !a) return;
        const from = typeof payload.from === 'string' ? payload.from.slice(0, 60) : Number.isFinite(payload.from) ? payload.from : null;
        st.moves.ops = [...st.moves.ops, { msgId: a.msgId, swipeId: a.swipeId, kind: payload.kind, key, to, from, at: Date.now() }].slice(-120);
    } else if (payload.op === 'undo') {
        const shown = new Map(storyChain(chat).map(e => [e.msgId, e.swipeId]));
        const i = st.moves.ops.map(op => isPlainObject(op) && op.kind === payload.kind && op.key === key && moveOnChain(op, shown)).lastIndexOf(true);
        if (i < 0) return;
        st.moves.ops.splice(i, 1);
    } else return;
    await saveChatState(payload.chatId, st);
    if (!(await ledgerSync(payload.chatId, 'hand'))) await pushState(payload.chatId);
}

/** A hand change on a card of the living world (4D): the part it names writes it into the chat state. */
async function fmLivingEdit(payload) {
    const p = payload.chatId ? livingOn().find(q => q.id === payload.part) : null;
    if (!p || !p.edit) return;
    const chat = await chatApi.getMessages(payload.chatId);
    const st = await getChatState(payload.chatId);
    const x = livingCtx({ chatId: payload.chatId, chat, st, userName: await getUserName(payload.chatId) });
    if (!livingTry(p, () => p.edit(payload, x), false)) return;
    await saveChatState(payload.chatId, st);
    if (!(await ledgerSync(payload.chatId, 'hand'))) await pushState(payload.chatId);
}

/**
 * C1: Dismiss on a warning. A magic line leaves the latest HUD reply's hudGuard.missing and is kept in its hudGuard.dismissed (it
 * ended in the story: the guard row drops it too, T85-1 also after a measure again); a room, wound or person goes into the newest
 * story reply's swipe record, hudWarn.dismissed, and comes back with a swipe or a delete of that reply.
 */
async function fmWarnDismiss(payload) {
    if (!payload.chatId || !['magic', 'room', 'wound', 'person'].includes(payload.kind) || typeof payload.key !== 'string' || !payload.key) return;
    const key = payload.key.slice(0, 200);
    const chat = await chatApi.getMessages(payload.chatId);
    if (payload.kind === 'magic') {
        const msg = latestHudMessage(chat);
        if (!msg) return;
        await updateGuard(payload.chatId, chat, msg, g => guardDismiss(g, [key]));
    } else {
        const a = ledgerAnchor(chat);
        if (!a) return;
        const k = `${payload.kind}:${key}`;
        await swipeRecordWrite(payload.chatId, a.msg, (old) => {
            const w = old && isPlainObject(old.hudWarn) ? old.hudWarn : {};
            const list = Array.isArray(w.dismissed) ? w.dismissed : [];
            return { ...(old || {}), hudWarn: { ...w, dismissed: list.includes(k) ? list : [...list, k].slice(-200) } };
        });
    }
    if (!(await ledgerSync(payload.chatId, 'hand'))) await pushState(payload.chatId);
}

async function fmDismissSong(payload) {
    if (!payload.chatId) return;
    // the song is folded from the replies (226): dismissing it is a hand op on the reply it followed
    const cs = await getChatState(payload.chatId);
    const a = ledgerAnchor(await chatApi.getMessages(payload.chatId));
    if (!isPlainObject(cs.world)) cs.world = {};
    cs.world.ops = [...(Array.isArray(cs.world.ops) ? cs.world.ops : []), { op: 'song', msgId: a ? a.msgId : null, swipeId: a ? a.swipeId : null, at: Date.now() }].slice(-120);
    await saveChatState(payload.chatId, cs);
    if (!(await ledgerSync(payload.chatId, 'hand'))) await pushState(payload.chatId);
}

// ── the immersive fight ──

async function fmImmersiveStart(payload) {
    const chatId = payload.chatId;
    if (!chatId) return;
    if (!settings.enabled) { setStatus(chatId, 'warning', 'The extension is switched off.'); await pushState(chatId); return; }
    if (immBusy.has(chatId)) return;
    immBusy.add(chatId);
    setStatus(chatId, 'ok', 'Reading the scene to set up the fight…');
    await pushState(chatId);
    try { await immStart(chatId, String(payload.framing || '').trim().slice(0, 500)); }
    catch (e) {
        const msg = String(e?.message || e);
        setStatus(chatId, 'warning', msg === 'TIMEOUT' ? 'Setting up the fight timed out. Try again.' : msg);
    } finally { immBusy.delete(chatId); }
    await pushState(chatId);
}

// The player's own moves on the immersive fight are hand ops kept with the newest story reply (100 fightOpAdd, choice 1: they
// follow that reply's swipe), so a later swipe, flip or delete never undoes them by accident (N5). The ledger pushes the state.

async function fmImmersiveDismiss(payload) {
    if (!payload.chatId) return;
    const st = await getChatState(payload.chatId);
    if (st.immersive && !st.immersive.active && await fightOpAdd(payload.chatId, { op: 'dismiss' })) return;
    await pushState(payload.chatId);
}

// A hand correction, for when the engine reported a pool wrong. A HUD-owned pool is
// refused: the HUD is the truth, and the place to fix it is the HUD line.
async function fmImmersiveAdjust(payload) {
    if (!payload.chatId) return;
    const st = await getChatState(payload.chatId);
    if (!immActive(st)) return;
    const c = st.immersive.combatants.find(x => x.key === immKey(payload.name));
    const pool = c && c.pools[payload.pool];
    if (!pool) return;
    if (pool.src === 'hud') { setStatus(payload.chatId, 'warning', 'That pool comes from the WORLD STATE HUD. Edit the HUD line instead.'); await pushState(payload.chatId); return; }
    const n = Number(payload.value);
    if (Number.isFinite(n) && await fightOpAdd(payload.chatId, { op: 'adjust', name: c.name, pool: payload.pool, field: payload.field === 'max' ? 'max' : 'cur', value: n })) return;
    await pushState(payload.chatId);
}

/** Study an enemy, exploit what you learned of it, or clear either: the picks the next round carries. */
async function fmImmersivePending(payload) {
    if (!payload.chatId) return;
    const st = await getChatState(payload.chatId);
    if (!immActive(st)) return;
    const imm = st.immersive;
    const pend = isPlainObject(imm.pending) ? { ...imm.pending } : {};
    const c = payload.name ? imm.combatants.find(x => x.key === immKey(payload.name)) : null;
    if (payload.type === 'immersive_study') {
        if (c && c.side === 'enemy' && !c.left) pend.study = pend.study && immKey(pend.study) === c.key ? null : c.name;
    } else if (payload.type === 'immersive_exploit') {
        const text = immText(payload.text, 160);
        if (c && text && (c.intel || []).some(f => immKey(f.text) === immKey(text))) {
            pend.exploit = pend.exploit && immKey(pend.exploit.text) === immKey(text) ? null : { name: c.name, text };
        }
    } else {
        if (payload.what === 'study' || payload.what === 'all') pend.study = null;
        if (payload.what === 'exploit' || payload.what === 'all') pend.exploit = null;
    }
    if (await fightOpAdd(payload.chatId, { op: 'pending', pending: pend.study || pend.exploit ? pend : null })) return;
    await pushState(payload.chatId);
}

/** Out of the fight: from the reply it was done after on (a swipe of that reply brings them back, choice 1). */
async function fmImmersiveRemove(payload) {
    if (!payload.chatId) return;
    const st = await getChatState(payload.chatId);
    if (!immActive(st)) return;
    if (await fightOpAdd(payload.chatId, { op: 'remove', name: String(payload.name || '') })) return;
    await pushState(payload.chatId);
}

// ── chapters ──

async function fmChapterEnd(payload) {
    const chatId = payload.chatId;
    if (!chatId) return;
    const chat = await chatApi.getMessages(chatId);
    const st = await getChatState(chatId);
    const c = chaptersOf(st);
    const prevManual = [...c.list].reverse().find(x => x.kind === 'manual');
    let from = 0;
    if (prevManual && prevManual.toId) {
        const end = chapterEndAt(chat, prevManual);       // its last message, or where it was if that is gone (STA-10, H2S-15)
        if (end >= 0) from = end + 1;
        else { setStatus(chatId, 'warning', 'The last chapter\u2019s final message was deleted, so there is no telling where this one starts. Delete that chapter first.'); await pushState(chatId); return; }
    }
    const story = chat.filter(m => m.role === 'user' || m.role === 'assistant');
    if (!story.length || from > chat.length - 1) { setStatus(chatId, 'info', 'Nothing new since the last chapter.'); await pushState(chatId); return; }
    const range = chat.slice(from);
    const hudMsgs = range.filter(m => m.role === 'assistant' && parseHud(textOf(m.content)));
    const id = 'ch' + (++c.seq);
    const title = String(payload.title || '').trim().slice(0, 80);
    c.list.push({
        id, kind: 'manual', title: title || `Chapter ${c.list.filter(x => x.kind === 'manual').length + 1}`, titleByUser: !!title,
        fromId: chat[from].id, fromIdx: from, toId: chat[chat.length - 1].id, toIdx: chat.length - 1, start: chapterMark(hudMsgs[0] || null), end: chapterMark(hudMsgs[hudMsgs.length - 1] || null),
        status: 'closed', summary: '', ended: null, learned: [], summarizedAt: null, inPrompt: true, loopNo: null, at: Date.now(),
        place: chapterPlaceOf(chat, from, chat.length - 1)
    });
    if (c.list.length > CHAPTERS_MAX) { const drop = c.list.findIndex(x => x.status === 'closed'); if (drop >= 0) c.list.splice(drop, 1); }
    await saveChatState(chatId, st);
    if (payload.summarize) {
        setStatus(chatId, 'busy', 'Writing the chapter summary\u2026');
        await pushState(chatId);
        try { await chapterSummarize(chatId, id); setStatus(chatId, 'ok', 'Chapter summarised. It now rides along with every message.'); }
        catch (e) { setStatus(chatId, 'warning', String(e?.message || e) === 'TIMEOUT' ? 'The summary timed out. Try again from the Chapters card.' : String(e?.message || e)); }
    } else setStatus(chatId, 'ok', 'Chapter ended. Summarise it whenever you like.');
    await pushState(chatId);
}

async function fmChapterSummarize(payload) {
    if (!payload.chatId || !payload.id) return;
    setStatus(payload.chatId, 'busy', 'Writing the chapter summary\u2026');
    await pushState(payload.chatId);
    try { await chapterSummarize(payload.chatId, payload.id); setStatus(payload.chatId, 'ok', 'Chapter summarised.'); }
    catch (e) { setStatus(payload.chatId, 'warning', String(e?.message || e) === 'TIMEOUT' ? 'The summary timed out. Try again.' : String(e?.message || e)); }
    await pushState(payload.chatId);
}

/** chapter_edit and chapter_delete share one lookup; payload.type says which. */
async function fmChapterEditOrDelete(payload) {
    if (!payload.chatId || !payload.id) return;
    const st = await getChatState(payload.chatId);
    const c = chaptersOf(st);
    const ch = c.list.find(x => x.id === payload.id);
    if (!ch) return;
    if (payload.type === 'chapter_delete') {
        c.list = c.list.filter(x => x.id !== ch.id);
        for (const k of Object.keys(c.open)) if (c.open[k] === ch.id) delete c.open[k];
        if (ch.kind !== 'manual') c.gone = [...(Array.isArray(c.gone) ? c.gone : []), `${ch.kind}|${ch.fromId}`].slice(-CHAPTERS_MAX);       // the sync rebuilds the auto chapters from the story: this one stays deleted
    } else {
        if (typeof payload.title === 'string' && payload.title.trim()) { ch.title = payload.title.trim().slice(0, 80); ch.titleByUser = true; }
        if (typeof payload.summary === 'string') { ch.summary = payload.summary.slice(0, 6000); if (!ch.summarizedAt && ch.summary) ch.summarizedAt = Date.now(); }
        if (typeof payload.inPrompt === 'boolean') ch.inPrompt = payload.inPrompt;
    }
    await saveChatState(payload.chatId, st);
    await pushState(payload.chatId);
}

/** MOB-16: how long the "What happened" of a hand-added wound may be (Settings, HMS systems, Injuries); the "Where" is 40. */
const INJ_WHERE_MAX = 40;
function injTextMax() {
    const c = isPlainObject(hmsCfg().injuries) ? hmsCfg().injuries : {};
    return typeof c.maxText === 'number' && Number.isFinite(c.maxText) ? Math.min(300, Math.max(40, Math.round(c.maxText))) : 80;
}

/**
 * A hand action on the Injuries list is an op on the reply it followed (the ledger folds the list, 226): added wounds, the
 * Treated toggle, Permanent, Scar and Healed go with that reply when it is swiped away or deleted, and come back with it.
 */
async function fmInjury(payload) {
    if (!payload.chatId) return;
    const st = await getChatState(payload.chatId);
    if (!isPlainObject(st.injuries)) st.injuries = { list: [] };
    const list = (st.injuries.list || []).map(injMigrate);
    const chat = await chatApi.getMessages(payload.chatId);
    const m = latestHudMessage(chat);
    const now = m ? chapterMark(m).minutes : null;
    const a = ledgerAnchor(chat);
    const x = list.find(i => i.key === payload.key);
    let op = null;
    if (payload.op === 'add' && String(payload.what || '').trim()) {
        const where = String(payload.where || '').replace(/[<>]/g, '').trim().slice(0, INJ_WHERE_MAX), what = String(payload.what).replace(/[<>]/g, '').trim().slice(0, injTextMax());
        const kind = INJ_KINDS.includes(payload.kind) ? payload.kind : injKindOf(`${what} ${where}`);
        // STA-6: the key stays unique (the Body card tells wounds apart by the first 80 characters of it, unless the wound says otherwise)
        const base = lockKey(`${where} ${what}`), foldKey = (i) => i.dupKey ? i.key : String(i.key).slice(0, 80);
        let key = base, dup = false, n = 1;
        while (list.some(i => foldKey(i) === (dup ? key : key.slice(0, 80)))) { dup = true; key = `${base}#${++n}`; }
        op = { op: 'add', now, wound: {
            key, ...(dup ? { dupKey: true } : {}), where, what, kind, severity: INJ_SEVERITY.includes(payload.severity) ? payload.severity : 'minor',
            status: 'raw', since: now, statusSince: now, sinceMsg: m ? m.id : null, manual: true
        } };
    } else if (x && payload.op === 'treat') op = { op: 'treat', key: x.key, to: x.status === 'raw' ? 'treated' : 'raw', now };
    else if (x && payload.op === 'permanent') op = { op: 'permanent', key: x.key, now };
    else if (x && payload.op === 'heal') op = { op: payload.scar && x.severity !== 'minor' ? 'scar' : 'heal', key: x.key, now };
    if (op) {
        const at = { ...op, msgId: a ? a.msgId : null, swipeId: a ? a.swipeId : null, at: Date.now() };
        if (op.op === 'treat' || op.op === 'permanent' || op.op === 'scar') {
            // a mark belongs to its wound (choice 2): it holds while a kept reply still lists the wound, whatever happens to this reply
            const chain = storyChain(chat);
            at.prevId = chain.length > 1 ? chain[chain.length - 2].msgId : null;
            st.injuries.wmarks = [...(Array.isArray(st.injuries.wmarks) ? st.injuries.wmarks : []).filter(w => !(w && w.key === op.key && w.op === op.op)), at].slice(-60);
        } else st.injuries.ops = [...(Array.isArray(st.injuries.ops) ? st.injuries.ops : []), at].slice(-120);
        await saveChatState(payload.chatId, st);
    }
    if (!(await ledgerSync(payload.chatId, 'hand'))) await pushState(payload.chatId);
}

// ── maps, atlas, catalog ──

/** Another building of this world, drawn in full for the Map card. */
async function fmBuildingGet(payload) {
    if (!payload.chatId) return;
    const chat = await chatApi.getMessages(payload.chatId);
    const st = await getChatState(payload.chatId);
    let fold = null;
    try { fold = simWanted() ? simFold(chat, st, { userName: userNameCache.get(payload.chatId) || null }) : null; } catch { fold = null; }
    await mapBankLoad();
    toFrontend({ type: 'building', chatId: payload.chatId, key: String(payload.key || ''), building: hmsBuildingsPanel(payload.chatId, chat, st, fold, String(payload.key || '')) });
}

async function fmAtlasGet(payload) {
    if (!payload.chatId) return;
    if (!atlasFor(payload.chatId)) await loreBuildPoolFromApi(payload.chatId);
    const chat = await chatApi.getMessages(payload.chatId), atlas = mapBook(mapGround(payload.chatId, chat));
    if (!atlas) { toFrontend({ type: 'atlas', chatId: payload.chatId, atlas: null }); return; }
    const m = latestHudMessage(chat);
    const hud = m ? parseHud(textOf(m.content)) : null;
    toFrontend({ type: 'atlas', chatId: payload.chatId, atlas: atlasPayload(atlas, hud && hud.location ? atlasLocate(atlas, hud.location) : null) });
}

async function fmCatalogGet(payload) {
    if (!payload.chatId) return;
    const chat = await chatApi.getMessages(payload.chatId);
    const cat = await catalogFor(payload.chatId, chat);
    toFrontend({ type: 'catalog', chatId: payload.chatId, catalog: cat ? { ...cat, warnings: [] } : null });
}

async function fmCatalogCheck(payload) {
    if (!payload.chatId) return;
    const chat = await chatApi.getMessages(payload.chatId);
    toFrontend({ type: 'catalog_check', chatId: payload.chatId, text: String(payload.text || ''), warnings: catalogCheck(await catalogFor(payload.chatId, chat), payload.text) });
}

// ── the new-game builder and the OOC guide ──

/** The command goes in from the Canvas page, as the bot's hub asks. */
async function fmNewgameStart(payload) {
    if (!payload.chatId) return;
    const text = String(payload.text || '').replace(/\r/g, '').trim().slice(0, 16000);   // a resume carries a whole HUD and the last messages
    if (!text) return;
    const chat = await chatApi.getMessages(payload.chatId);
    const g = catalogMessage(chat);
    if (!g) { setStatus(payload.chatId, 'warning', 'This chat has already begun; start a new chat with the bot to use the builder.'); await pushState(payload.chatId); return; }
    const cat = catalogRead(chat);
    if (cat && cat.canvas !== null && (g.swipe_id ?? 0) !== cat.canvas) {
        try { await chatApi.updateMessage(payload.chatId, g.id, { swipe_id: cat.canvas }); }
        catch (e) { logW(`[RPG Companion HMS] Could not turn to the Canvas page: ${e?.message || e}`); }
    }
    if (await chatApi.appendMessage(payload.chatId, { role: 'user', content: text }, { triggerGeneration: true }) === null) return;   // TZ-1: not added; the test zone said why
    setStatus(payload.chatId, 'ok', /_Start_Continuer\b/i.test(text) ? 'Your old campaign is in. The bot rebuilds it from your HUD now.' : 'Your start command is in. The bot builds the opening now.');
    await pushState(payload.chatId);
}

async function fmOocAsk(payload) {
    if (!payload.chatId) return;
    const q = String(payload.question || '').trim();
    if (!q) return;
    setStatus(payload.chatId, 'busy', 'Asking the guide\u2026');
    await pushState(payload.chatId);
    try {
        const a = await oocAsk(payload.chatId, q, payload.guide || '');
        setStatus(payload.chatId, a ? 'ok' : 'warning', a ? 'The guide answered (in the panel; the story did not move).' : 'The guide gave no answer. Try again.');
    } catch (e) {
        setStatus(payload.chatId, 'warning', `The guide could not answer: ${e?.message || e}`);
    }
    await pushState(payload.chatId);
}

/** Asked in the story instead: the bot's own trigger, so its guide entry fires. */
async function fmOocChat(payload) {
    if (!payload.chatId) return;
    const q = String(payload.question || '').trim();
    if (!q) return;
    if (await chatApi.appendMessage(payload.chatId, { role: 'user', content: oocChatText(oocGuide(payload.chatId), q) }, { triggerGeneration: true }) === null) return;   // TZ-1: not added; the test zone said why
    setStatus(payload.chatId, 'ok', 'Your OOC question is in the chat. That turn gets no HUD and no side-panel block.');
    await pushState(payload.chatId);
}

async function fmOocClear(payload) {
    if (!payload.chatId) return;
    const st = await getChatState(payload.chatId);
    st.ooc = [];
    await saveChatState(payload.chatId, st);
    await pushState(payload.chatId);
}

async function fmArcFix(payload) {
    if (!payload.chatId) return;
    const ok = await arcFix(payload.chatId, String(payload.value || '').trim());
    setStatus(payload.chatId, ok ? 'ok' : 'info', ok ? `The Arc line now reads "${payload.value}", so its arc entry loads again.` : 'The Arc line was not changed.');
    await pushState(payload.chatId);
}

// ── the map bank ──

/** One saved room, drawn for the panel. */
async function fmMapbankView(payload) {
    await mapBankLoad();
    const e = typeof payload.key === 'string' ? mapBank.rooms[payload.key] : null;
    toFrontend({
        type: 'mapbank_view', chatId: payload.chatId || null, key: payload.key || null, name: e && e.room ? e.room.name || null : null, svg: e && e.room ? roomSvg(e.room, [], true) : null,
        vars: (() => { try { return hudCardVars(e ? e.wid || null : null, chatDisplayCfg()); } catch { return ''; } })()
    });
}

/** Forget: the bank and this chat let go of the room, so the story draws it fresh next time. */
async function fmMapbankForget(payload, st) {
    delete mapBank.rooms[payload.key];
    const local = payload.key.split('|').slice(1).join('|');
    if (isPlainObject(st.rooms) && local && st.rooms[local]) {
        // this chat's drawing is folded from the replies (226): forgetting it is a hand op on the reply it followed
        const a = ledgerAnchor(await chatApi.getMessages(payload.chatId));
        if (!isPlainObject(st.world)) st.world = {};
        st.world.ops = [...(Array.isArray(st.world.ops) ? st.world.ops : []), { op: 'roomForget', key: local, msgId: a ? a.msgId : null, swipeId: a ? a.swipeId : null, at: Date.now() }].slice(-120);
        await saveChatState(payload.chatId, st);
        await ledgerSync(payload.chatId, 'hand');
    }
    mapBankSaveSoon();
    setStatus(payload.chatId, 'ok', 'Room forgotten. The story draws it again the next time you are there with the map on.');
}

/** Save: this chat's room as it is now becomes the bank's drawing of the place. */
async function fmMapbankSave(payload, st) {
    const chat = await chatApi.getMessages(payload.chatId);
    const m = latestHudMessage(chat);
    const hud = m ? parseHud(textOf(m.content)) : null;
    const k = posRoomKey(hud);
    const room = k && isPlainObject(st.rooms) ? st.rooms[k] : null;
    if (room && mapBankPut(hud, room, payload.chatId, true)) setStatus(payload.chatId, 'ok', `${room.name || 'This room'} is the map bank's drawing of this place now.`);
    else setStatus(payload.chatId, 'info', 'This chat has no drawing of the room you are in yet.');
}

/** Clear: every saved room of the world the HUD names (all of them without a HUD). */
async function fmMapbankClear(payload) {
    const chat = await chatApi.getMessages(payload.chatId);
    const m = latestHudMessage(chat);
    const w = mapBankWorld(m ? parseHud(textOf(m.content)) : null);
    let n = 0;
    for (const k of Object.keys(mapBank.rooms)) if (!w || k.startsWith(w + '|')) { delete mapBank.rooms[k]; n++; }
    mapBankSaveSoon();
    setStatus(payload.chatId, 'ok', `${n} room${n === 1 ? '' : 's'} removed from the map bank.`);
}

/**
 * Edit layout (C4), for the world the HUD names: `layout` keeps one room's fields in the Map bank (`added`: a room only the bank has)
 * and drops this chat's move of that room, as the editor said before Save (Q84-4c); `layoutReset` gives a room (or, with no room, the
 * whole map) back to the story's layout. True when done; for a refused one, the sentence that says why; false when nothing changed.
 */
async function fmMapbankLayout(payload, st) {
    const chat = await chatApi.getMessages(payload.chatId);
    const m = latestHudMessage(chat);
    const world = mapBankWorld(m ? parseHud(textOf(m.content)) : null);
    // one map key for the plan, the Map bank and this chat's moves: planFold's (a plan id, '_' for rooms with no map)
    const map = payload.map === '_' ? '_' : typeof payload.map === 'string' ? planId(payload.map) : '';
    if (!map) return false;
    if (!world) return payload.op === 'layout' ? 'The layout was not saved: the HUD names no place, so there is no world to keep it for.' : false;
    // only a message with no room at all is about the whole map
    if (payload.room !== undefined && (typeof payload.room !== 'string' || !planId(payload.room))) return false;
    const room = payload.room === undefined ? null : planId(payload.room);
    if (payload.op === 'layoutReset') return mapBankLayoutReset(payload.chatId, world, map, room) > 0;
    if (!room) return false;
    // a room the plan does not have and the world never kept is only saved as one added
    if (payload.added !== true && !mapBankPlanGet(payload.chatId, world, map)?.[room]) {
        let P = null;
        try { P = planFold(payload.chatId, chat, st); } catch { P = null; }
        if (!P || !P.rooms.has(`${map}|${room}`)) return 'The layout was not saved: that room is not on the floor plan.';
    }
    if (!mapBankLayoutSet(payload.chatId, world, map, room, payload.set, payload.added === true)) return 'The layout was not saved: nothing in it could be kept (a room needs a name and a size above 0).';
    if (movesDrop(st, 'room', `${map}|${room}`)) {
        await saveChatState(payload.chatId, st);
        await ledgerSync(payload.chatId, 'hand');
    }
    return true;
}

async function fmMapbankEdit(payload) {
    if (!payload.chatId) return;
    await mapBankLoad();
    const st = await getChatState(payload.chatId);
    if (payload.op === 'forget' && typeof payload.key === 'string') await fmMapbankForget(payload, st);
    else if (payload.op === 'save') await fmMapbankSave(payload, st);
    else if (payload.op === 'clear') await fmMapbankClear(payload);
    else if (payload.op === 'layout' || payload.op === 'layoutReset') {
        // true: saved; a sentence: why a Save was refused (the status line says it, and the panel keeps the draft); false: nothing to do
        const r = await fmMapbankLayout(payload, st);
        if (typeof r === 'string') setStatus(payload.chatId, 'error', r);
        else if (!r) return;
    }
    else return;
    await pushState(payload.chatId);
}

/** A change by hand to the drawn map: a stage, a later place, a moved place, the own picture and its pins (081). */
async function fmMapEdit(payload) {
    if (!payload.chatId) return;
    await mapBankLoad();
    const r = await mapEdit(payload.chatId, await chatApi.getMessages(payload.chatId), await getChatState(payload.chatId), payload);
    if (typeof r === 'string') setStatus(payload.chatId, 'error', r);
    await pushState(payload.chatId);
}

/** The own picture of a map, sent when the panel asks for it: it is too big for every state. */
async function fmMapPicture(payload) {
    if (!payload.chatId) return;
    await mapBankLoad();
    const g = mapGround(payload.chatId, await chatApi.getMessages(payload.chatId));
    const at = g && g.places.version === payload.version ? [...g.places.ix].find(([, i]) => i === payload.map) : null;        // [the place, its number for the panel]
    const pic = at ? await mapPictureRead(payload.chatId, g, at[0]) : null;
    toFrontend({ type: 'map_picture', chatId: payload.chatId, map: payload.map ?? null, at: pic ? pic.at : null, data: pic ? pic.data : null });
}

// ── the chronicle ──

async function fmChronicleGet(payload) {
    if (!payload.chatId) return;
    try { toFrontend({ type: 'chronicle', chatId: payload.chatId, chronicle: await chroniclePayload(payload.chatId) }); }
    catch (e) { logW(`[RPG Companion HMS] Chronicle read failed: ${e?.message || e}`); toFrontend({ type: 'chronicle', chatId: payload.chatId, chronicle: null }); }
}

/** Your own note on the last reply, tagged with the people it names. False when nothing was added. */
async function fmChronicleNote(payload, ch) {
    const text = String(payload.text || '').replace(/\s+/g, ' ').trim().slice(0, 240);
    if (!text) return false;
    const chat = await chatApi.getMessages(payload.chatId);
    const last = lastAssistant(chat);
    if (!last) { setStatus(payload.chatId, 'warning', 'There is no reply yet to add a note to.'); await pushState(payload.chatId); return false; }
    const hm = latestHudMessage(chat);
    // the people it names, from everyone the story has met
    const names = new Set();
    for (const m of chat) { const d = m.role === 'assistant' ? getSwipeData(m) : null; if (d && Array.isArray(d.relations)) for (const r of d.relations) if (r && r.name) names.add(r.name); }
    const who = [...names].filter(n => { const f = String(n).split(/\s+/)[0]; return f.length >= 2 && new RegExp(`\\b${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text); }).slice(0, 6);
    ch.notes.push({ id: (Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), msgId: last.id, text, who, when: hm ? chronWhen(parseHud(textOf(hm.content))) : '', at: Date.now() });
    if (ch.notes.length > 300) ch.notes = ch.notes.slice(-300);
    return true;
}

/** Star / unstar, hide / show, add or remove your own note. */
async function fmChronicleEdit(payload) {
    if (!payload.chatId) return;
    const st = await getChatState(payload.chatId);
    const ch = chronOf(st);
    const id = typeof payload.id === 'string' ? payload.id.slice(0, 40) : '';
    if (payload.op === 'star' && id) { if (ch.star[id]) delete ch.star[id]; else ch.star[id] = 1; }
    else if (payload.op === 'hide' && id) { if (ch.hide[id]) delete ch.hide[id]; else ch.hide[id] = 1; }
    else if (payload.op === 'note') { if (!await fmChronicleNote(payload, ch)) return; }
    else if (payload.op === 'unnote' && payload.noteId) ch.notes = ch.notes.filter(n => n.id !== payload.noteId);
    else return;
    ch.rev++;
    await saveChatState(payload.chatId, st);
    toFrontend({ type: 'chronicle', chatId: payload.chatId, chronicle: await chroniclePayload(payload.chatId) });
    await pushState(payload.chatId);
}

/**
 * Write now; "again" first forgets what was written, so everything goes once more
 * (the Cortex drops a fact it already has, so nothing doubles).
 */
async function fmChronicleSync(payload) {
    if (!payload.chatId) return;
    if (payload.again) { const st = await getChatState(payload.chatId); const ch = chronOf(st); ch.sent = []; ch.loopWho = {}; ch.rev++; chronEntityCache.delete(payload.chatId); await saveChatState(payload.chatId, st); }
    setStatus(payload.chatId, 'busy', 'Writing the Chronicle into the Memory Cortex\u2026');
    await pushState(payload.chatId);
    const r = await chronicleSync(payload.chatId, { manual: true });
    setStatus(payload.chatId, r.written ? 'ok' : 'info', r.written ? `Chronicle: ${r.written} entr${r.written === 1 ? 'y' : 'ies'} written to the Memory Cortex.${r.note ? ' ' + r.note : ''}` : (r.note || 'Chronicle: nothing new to write. The latest reply waits until you answer it, since a swipe could still change it.'));
    toFrontend({ type: 'chronicle', chatId: payload.chatId, chronicle: await chroniclePayload(payload.chatId) });
    await pushState(payload.chatId);
}

// ── pockets, objectives, knowledge, sheets ──

async function fmPocket(payload) {
    if (!payload.chatId) return;
    const chat = await chatApi.getMessages(payload.chatId);            // read before the state, so a save that lands in between is never overwritten
    const st = await getChatState(payload.chatId);
    if (!isPlainObject(st.pockets)) st.pockets = { added: [], removed: [] };
    const pk = st.pockets;
    pk.added = Array.isArray(pk.added) ? pk.added : []; pk.removed = Array.isArray(pk.removed) ? pk.removed : [];
    const name = String(payload.name || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    const key = lockKey(payload.key || name);
    const keyOf = (x) => (typeof x === 'string' ? x : x && x.key);
    const addedKey = (x) => lockKey(typeof x === 'string' ? x : x && x.name);          // an add is its name (before 4C) or { name, after, swipeId }
    if (payload.op === 'add' && name) {
        pk.removed = pk.removed.filter(x => keyOf(x) !== key);
        // 4C (Q87-1b): an item you add belongs to the reply and swipe it was added after, as a removal does (H2S-14): a swipe of that reply takes it
        // away, a delete too. Kept per anchor: adding it again on another swipe is another add; the same item on the same swipe is not added twice.
        const a = ledgerAnchor(chat);
        const here = (x) => typeof x === 'string' || (!!a && isPlainObject(x) && x.after === a.msgId && x.swipeId === a.swipeId);
        if (!pk.added.some(x => addedKey(x) === key && here(x))) pk.added.push(a ? { name, after: a.msgId, swipeId: a.swipeId } : name);
    }
    else if (payload.op === 'remove' && key) {
        const rs = youReadings(chat);
        pk.added = pk.added.filter(n => addedKey(n) !== key);
        pk.removed = pk.removed.filter(x => keyOf(x) !== key);
        // H2S-14: the removal belongs to the swipe of the reply it was made after, like every hand mark
        pk.removed.push({ key, after: rs.length ? rs[rs.length - 1].msgId : null, ...(rs.length ? { swipeId: rs[rs.length - 1].swipeId } : {}) });
    }
    pk.added = pk.added.slice(-40); pk.removed = pk.removed.slice(-200);
    await saveChatState(payload.chatId, st);
    if (!(await ledgerSync(payload.chatId, 'hand'))) await pushState(payload.chatId);
}

async function fmReread(payload) {
    if (!payload.chatId || payload.chatId === SANDBOX_ID) return;
    const chat = await chatApi.getMessages(payload.chatId);
    const msg = latestHudMessage(chat) || [...chat].reverse().find(m => m.role === 'assistant');
    if (!msg) { setStatus(payload.chatId, 'info', 'There is no reply in this chat to read yet.'); await pushState(payload.chatId); return; }
    rereading.add(payload.chatId);
    try {
        // A swipe is "this message again": every system applies it once, replacing what it read before.
        if (rpgcGenEnded) await rpgcGenEnded({ chatId: payload.chatId, messageId: msg.id, generationType: 'swipe' }, activeUserId);
    } finally { rereading.delete(payload.chatId); }
    const hud = parseHud(textOf(msg.content));
    const d = getSwipeData(msg) || {};
    const hasBlock = !!(d.characters || d.party || d.relations || d.userStats);
    setStatus(payload.chatId, hud ? 'ok' : 'warning', hud
        ? `Read the last reply again: HUD found (${hud.lines.length} lines)${hud.find.fromHtml ? ', read through HTML' : ''}; ${hasBlock ? 'side-panel data found.' : 'no side-panel block in it \u2014 Refresh fetches one with a model call.'}`
        : 'Read the last reply again: no WORLD STATE HUD the panel can read. World State shows what it found there.');
    await pushState(payload.chatId);
}

async function fmObjectiveMine(payload) {
    if (!payload.chatId) return;
    const st = await getChatState(payload.chatId);
    const list = Array.isArray(st.myObjectives) ? st.myObjectives : [];
    const text = String(payload.text || '').trim().slice(0, 160);
    if (payload.op === 'add' && text) list.push({ id: 'o' + Date.now().toString(36), text, done: false });
    else if (payload.op === 'toggle') { const o = list.find(x => x.id === payload.id); if (o) o.done = !o.done; }
    else if (payload.op === 'remove') { const i = list.findIndex(x => x.id === payload.id); if (i >= 0) list.splice(i, 1); }
    st.myObjectives = list.slice(-20);
    await saveChatState(payload.chatId, st);
    await pushState(payload.chatId);
}

async function fmHitogamiMark(payload) {
    if (!payload.chatId || !payload.msgId) return;
    const st = await getChatState(payload.chatId);
    const log = isPlainObject(st.world) && Array.isArray(st.world.advice) ? st.world.advice : [];
    const e = log.find(x => x.msgId === payload.msgId);
    if (!e) return;
    // a hand mark on that advice: it belongs to the swipe of its reply, and the ledger folds it into the entry (226)
    const chat = await chatApi.getMessages(payload.chatId);
    const at = storyChain(chat).find(x => x.msgId === payload.msgId);
    const followed = payload.followed === true ? true : payload.followed === false ? false : null;
    const ops = (Array.isArray(st.world.ops) ? st.world.ops : []).filter(o => !(o && o.op === 'followed' && o.msgId === payload.msgId));
    ops.push({ op: 'followed', msgId: payload.msgId, swipeId: at ? at.swipeId : null, followed, at: Date.now() });
    st.world.ops = ops.slice(-120);
    await saveChatState(payload.chatId, st);
    if (!(await ledgerSync(payload.chatId, 'hand'))) await pushState(payload.chatId);
}

async function fmKnowledgeEdit(payload) {
    if (!payload.chatId) return;
    const st = await getChatState(payload.chatId);
    const c = chaptersOf(st);
    const text = String(payload.text || '').trim().slice(0, 200);
    if (payload.op === 'add' && text && !c.knowledge.some(k => lockKey(k.text) === lockKey(text))) c.knowledge.push({ text, loop: null, at: Date.now() });
    if (payload.op === 'remove') c.knowledge = c.knowledge.filter(k => lockKey(k.text) !== lockKey(text));
    await saveChatState(payload.chatId, st);
    await pushState(payload.chatId);
}

async function fmDndSet(payload) {
    if (!payload.chatId || !isPlainObject(payload.sheet)) return;
    const st = await getChatState(payload.chatId);
    st.dnd = dndSheetClean(payload.sheet);
    await saveChatState(payload.chatId, st);
    await pushState(payload.chatId);
}

// ── turn-based encounters ──

async function fmEncounterStart(payload) {
    if (payload.chatId && payload.system !== 'narrative' && settings.dnd && settings.dnd.enabled === false) {
        setStatus(payload.chatId, 'info', 'Turn-based fights run D&D rules, and D&D is switched off. Turn it on in Settings \u2192 D&D.');
        await encounterRefused(payload.chatId);
        return;
    }
    if (payload.chatId) await encounterStart(payload.chatId, payload.narrative, payload.framing, payload.system);
    if (payload.chatId) await pushState(payload.chatId);
}

/** encounter_abandon and encounter_dismiss do the same: drop the saved encounter unless a round is running. */
async function fmEncounterDrop(payload) {
    if (!payload.chatId || encounterBusy.has(payload.chatId)) return;
    const st = await getChatState(payload.chatId);
    st.encounter = null;
    await saveChatState(payload.chatId, st);
    // H2S-2: the window a reply opened by itself is closed on that reply too (a hand op: it follows the reply's swipe)
    const a = ledgerAnchor(await chatApi.getMessages(payload.chatId));
    if (a && turnOpenOn(a, null)) await fightOpAdd(payload.chatId, { op: 'turnClose' }, a);
    await pushEncounter(payload.chatId);
    await pushState(payload.chatId);
}
/** UI4-32: the wide window opens over the chat, but the host's drawer sits above it; close the drawer so it does not cover the window. */
async function fmCloseDrawer() {
    if (spindle.ui && typeof spindle.ui.closeDrawer === 'function') await spindle.ui.closeDrawer(userOpt());
}

spindle.onFrontendMessage(async (payload, userId) => {
    noteUser(userId);
    if (!payload || typeof payload !== 'object') return;
    // Until settings.json has been read `settings` holds the defaults: an action taken on them would be lost when the file loads
    // (and must never be written over it). Wait, in arrival order (H2S-8). get_state does not wait: it serves the defaults marked as loading (STA-8).
    if (payload.type !== 'get_state') await settingsReady;
    if (!settings.enabled && ACTIVE_ACTIONS.has(payload.type)) {
        if (payload.chatId) {
            setStatus(payload.chatId, 'info', 'RPG Companion is switched off. Turn it back on in Settings → General.');
            await (FIGHT_WAITS.test(payload.type) ? encounterRefused : pushState)(payload.chatId);
        }
        return;
    }
    try {
        switch (payload.type) {
            case 'get_state': await fmGetState(payload); break;
            case 'save_trackers': await fmSaveTrackers(payload); break;
            case 'save_settings': await fmSaveSettings(payload); break;
            case 'list_connections': await fmListConnections(); break;
            case 'reset_settings': await fmResetSettings(payload); break;
            case 'refresh':
                if (payload.chatId) await runSeparateUpdate(payload.chatId);
                break;
            case 'cancel_refresh': await fmCancelRefresh(payload); break;
            case 'close_drawer': await fmCloseDrawer(); break;
            case 'clear_chat_trackers': await fmClearChatTrackers(payload); break;
            case 'toggle_lock': await fmToggleLock(payload); break;
            case 'plot': await fmPlot(payload); break;
            case 'clear_checkpoint': await fmClearCheckpoint(payload); break;
            case 'preset': await fmPreset(payload); break;
            case 'quest_note': await fmQuestNote(payload); break;
            case 'encounter_history': await fmEncounterHistory(payload); break;
            case 'hud_pin': await fmHudPin(payload); break;
            case 'hud_restore': await fmHudRestore(payload); break;
            case 'hud_edit': await fmHudEdit(payload); break;
            case 'hud_insert': await fmHudInsert(payload); break;
            case 'diagnostics': await fmDiagnostics(payload); break;
            case 'quest_focus': await fmQuestFocus(payload); break;
            case 'xp_adjust': await fmXpAdjust(payload); break;

            case 'sandbox_start': await fmSandboxStart(payload); break;
            case 'sandbox_say': await fmSandboxSay(payload); break;
            case 'sandbox_mode': await fmSandboxMode(payload); break;
            case 'sandbox_race': await fmSandboxRace(payload); break;
            case 'sandbox_reset': await fmSandboxReset(); break;

            case 'rel_pin': await fmRelPin(payload); break;
            case 'char_edit': await fmCharEdit(payload); break;
            case 'spell_edit': await fmSpellEdit(payload); break;
            case 'gate_edit': await fmGateEdit(payload); break;
            case 'health_edit': await fmHealthEdit(payload); break;
            case 'paper_op': await fmPaperOp(payload); break;
            case 'npc_star': await fmNpcStar(payload); break;
            case 'npc_status': await fmNpcStatus(payload); break;
            case 'race_edit': await fmRaceEdit(payload); break;
            case 'sim_edit': await fmSimEdit(payload); break;
            case 'comms': await fmComms(payload); break;
            case 'party_member': await fmPartyMember(payload); break;
            case 'survival_log': await fmSurvivalLog(payload); break;
            case 'quest_restore': await fmQuestRestore(payload); break;
            case 'hud_dismiss': await fmHudDismiss(payload); break;
            case 'world_moves': await fmWorldMoves(payload); break;
            case 'generate_avatar':
                if (payload.chatId && payload.name) await generateAvatar(payload.chatId, payload.name);
                break;
            case 'clear_avatar': await fmClearAvatar(payload); break;
            case 'dismiss_song': await fmDismissSong(payload); break;
            case 'move': await fmMove(payload); break;
            case 'warn_dismiss': await fmWarnDismiss(payload); break;
            case 'encounter_get':
                if (payload.chatId) await pushEncounter(payload.chatId);
                break;

            case 'immersive_start': await fmImmersiveStart(payload); break;
            case 'immersive_end':
                if (payload.chatId) { await immEnd(payload.chatId, payload.why || 'ended by you'); await pushState(payload.chatId); }
                break;
            case 'immersive_dismiss': await fmImmersiveDismiss(payload); break;
            case 'immersive_adjust': await fmImmersiveAdjust(payload); break;
            case 'immersive_study':
            case 'immersive_exploit':
            case 'immersive_clear': await fmImmersivePending(payload); break;
            case 'immersive_remove': await fmImmersiveRemove(payload); break;

            case 'chapter_end': await fmChapterEnd(payload); break;
            case 'chapter_summarize': await fmChapterSummarize(payload); break;
            case 'chapter_edit':
            case 'chapter_delete': await fmChapterEditOrDelete(payload); break;

            case 'injury': await fmInjury(payload); break;
            case 'building_get': await fmBuildingGet(payload); break;
            case 'atlas_get': await fmAtlasGet(payload); break;
            case 'catalog_get': await fmCatalogGet(payload); break;
            case 'catalog_check': await fmCatalogCheck(payload); break;
            case 'newgame_start': await fmNewgameStart(payload); break;
            case 'ooc_ask': await fmOocAsk(payload); break;
            case 'ooc_chat': await fmOocChat(payload); break;
            case 'ooc_clear': await fmOocClear(payload); break;
            case 'arc_fix': await fmArcFix(payload); break;
            case 'mapbank_view': await fmMapbankView(payload); break;
            case 'mapbank_edit': await fmMapbankEdit(payload); break;
            case 'map_edit': await fmMapEdit(payload); break;
            case 'map_picture': await fmMapPicture(payload); break;
            case 'chronicle_get': await fmChronicleGet(payload); break;
            case 'chronicle_edit': await fmChronicleEdit(payload); break;
            case 'chronicle_sync': await fmChronicleSync(payload); break;
            case 'pocket': await fmPocket(payload); break;
            case 'reread': await fmReread(payload); break;
            case 'objective_mine': await fmObjectiveMine(payload); break;
            case 'hitogami_mark': await fmHitogamiMark(payload); break;
            case 'knowledge_edit': await fmKnowledgeEdit(payload); break;
            case 'dnd_set': await fmDndSet(payload); break;
            case 'living_edit': await fmLivingEdit(payload); break;
            case 'forge_start': await fmForgeStart(payload); break;
            case 'forge_edit': await fmForgeEdit(payload); break;
            case 'power_forge_start': await fmPowerForgeStart(payload); break;
            case 'power_forge_edit': await fmPowerForgeEdit(payload); break;
            case 'perch_ask': await fmPerchAsk(payload); break;

            case 'encounter_start': await fmEncounterStart(payload); break;
            case 'encounter_action':
                if (payload.chatId) await encounterAction(payload.chatId, isPlainObject(payload.act) ? payload.act : { text: payload.action, kind: 'custom' });
                break;
            case 'encounter_conclude':
                if (payload.chatId) await encounterEnd(payload.chatId, payload.result || 'concluded early');
                break;
            case 'encounter_retry':
                if (payload.chatId) await encounterRetry(payload.chatId);
                break;
            case 'encounter_abandon':
            case 'encounter_dismiss': await fmEncounterDrop(payload); break;

            default:
                break;
        }
    } catch (e) {
        const msg = String(e?.message || e);
        logE(`[RPG Companion HMS] Frontend request "${payload.type}" failed: ${msg}`);
        if (msg.startsWith('PERMISSION_DENIED')) {
            toast.error('A permission is missing. Grant it in the Extensions panel.');
        }
        // A failed save was already toasted; refresh the panel so it shows what is really stored (STA-7)
        if (e && e.rpgcStorage && payload.chatId) { try { await pushState(payload.chatId); } catch { /* the panel keeps what it has */ } }
        // whatever went wrong before the fight itself took over: the window that waits hears of it
        if (payload.chatId && FIGHT_WAITS.test(payload.type)) { try { await pushEncounter(payload.chatId); } catch { /* the chat is gone */ } }
    }
});

