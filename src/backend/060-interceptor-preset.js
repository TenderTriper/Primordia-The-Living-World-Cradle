// ───────────────────────────── Interceptor (prompt injection) ─────────────────────────────

function textOf(content) {
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) return content.filter(p => p && p.type === 'text').map(p => p.text).join('\n');
    return '';
}

function appendText(message, extra) {
    if (typeof message.content === 'string') {
        message.content = message.content + '\n\n' + extra;
    } else if (Array.isArray(message.content)) {
        message.content = [...message.content, { type: 'text', text: extra }];
    } else {
        message.content = extra;
    }
}

/** The id of the reply a swipe or regenerate is throwing away (it is left out of what the prompt reads), else null. */
function redoneReplyId(gt, chat) {
    const last = chat[chat.length - 1];
    return (gt === 'swipe' || gt === 'regenerate') && last && last.role === 'assistant' ? last.id : null;
}

/**
 * H2B-28: the generation mode each chat's reply was asked in. The prompt is built under one setting and the reply may end under another
 * (the player switched mid-reply): the reply is read the way it was asked. Noted when the prompt is built, taken when the reply ends.
 */
const replyModes = new Map();
function replyModeTake(chatId) { const m = replyModes.get(chatId); replyModes.delete(chatId); return m || genMode(chatId); }

// ───────────────────────────── Preset handshake ─────────────────────────────
// Prompt 1 (P2.2): what the extension adds to a reply is in two parts.
// - The side-panel rules (the frame, every key's example and rule, the display extras) are the same every turn of a chat, an OOC turn
//   included, so they go before the chat history, where a provider's prefix cache keeps them. A preset carries them in a slot of its
//   own, before its world info and memory:
//       {{if::{{matches::{{rpgc_on}}::^1$}}}}{{rpgc_rules}}{{/if}}
//   They start with the head line "[RPG Companion — side-panel rules]" (the display extras, when on, come first as their own paragraph).
//   Any other preset gets them from the interceptor, as a system message right after the first system message (index 0 without one). A
//   classic chat's tracker instructions go that way with every preset: the slots are empty there.
// - This reply's request (which keys, this reply's facts) and a dice result go after the chat, where the request went before:
//       {{if::{{matches::{{rpgc_on}}::^1$}}}}{{rpgc_request}}{{/if}}
//   or the interceptor's message just before the player's turn (the dice result in the context message).
// The guard matters: Lumiverse leaves an unknown macro as literal text, so without the extension {{rpgc_on}} stays "{{rpgc_on}}" and the
// slot stays empty. When a slot delivered its part, the interceptor sees its head line (or its text) and does not add it again. It looks
// only outside the chat history: a head line echoed in a reply is not a slot.
// {{rpgc_fight}} is "1" while a fight runs, for a preset's fight-craft block.

const RPGC_SLOT_HEAD = '[RPG Companion \u2014 for this reply]';

/** The prompt message outside the chat history that holds `text` (a preset's slot, anywhere in its block), or null. */
function slotMessage(messages, text) {
    return (messages || []).find(m => !m.__isChatHistory && textOf(m.content).includes(text)) || null;
}
/** The {{rpgc_request}} slot's head as the slot writes it: the side-panel rules quote the head inside a sentence, never with a line break after it. */
const RPGC_SLOT_LINE = RPGC_SLOT_HEAD + '\n';

/**
 * Puts what goes before the chat history into `out` (P2.2): right after the first system message (the preset's main prompt), else first;
 * never between two chat messages, and before the world info and memory Lumiverse puts at the history marker. Not when the preset's slot
 * carried it. `cost`: [rules, extras] for the cost list.
 */
function placeBeforeChat(chatId, out, injected, text, cost) {
    if (!text) { if (cost) { costPart(chatId, 'rules', '', ''); costPart(chatId, 'extras', '', ''); } return; }
    if (slotMessage(out, COMPANION_RULES_HEAD) || slotMessage(out, text)) return;
    const at = out.length && out[0].role === 'system' && !out[0].__isChatHistory ? 1 : 0;
    const msg = { role: 'system', content: text };
    out.splice(at, 0, msg);
    injected.push({ msg, name: `RPG Companion: side-panel rules (~${Math.round(text.length / 4)} tokens, before the chat)` });
    if (cost) {
        costPart(chatId, 'rules', 'Side-panel rules (before the chat)', cost[0], 'before');
        costPart(chatId, 'extras', 'Display extras (letters, emoji, colours, HTML\u2026)', cost[1].join('\n'), 'before');
    }
}

/** The text that goes before the chat history: the display extras as their own paragraph, then the side-panel rules. */
function rulesBlockText(extras, rules) {
    return [(extras || []).join('\n'), rules || ''].filter(Boolean).join('\n\n');
}

/**
 * What an HMS reply gets besides the story (Prompt 1): `rules` (the side-panel rules, same every turn: together mode only), `extras`
 * (the display extras), `request` (this reply's request: not on an OOC turn or a Continue, nor when the block has nothing to carry) and
 * `dice` (a dice result, plain). `study` is the spell the request names, or null. Writes nothing.
 */
async function hmsPromptParts(chatId, chat, gt, excludeId, userName, committed = null, slot = false) {
    const out = { rules: '', extras: extraFeaturePrompts(true, userName), request: '', dice: '', study: null };
    const ooc = oocTurnIn(chat, excludeId);                          // an OOC question: the guide answers, no side-panel block
    if (excludeId) chat = chat.filter(m => m.id !== excludeId);      // a swipe is asked as the first try was: the reply it throws away is not read (PRM-5)
    const cst = await getChatState(chatId);
    const wanted = companionWanted(cst, chat);
    if (genMode(chatId) === 'together' && (settings.hmsCompanion || wanted)) {
        const data = committed || (await collectCommitted(chatId, chat, excludeId)).data;
        const r = buildCompanionInstruction(data, userName, cst.locks, immStView(cst, excludeId), chat, slot ? 'slot' : false, { excludeId, split: true });
        out.rules = r.rules;
        if (!ooc && gt !== 'continue' && wanted) { out.request = r.turn; out.study = r.study; }
    }
    if (!ooc && gt !== 'continue') out.dice = diceRollStale(chatId, chat) ? '' : diceLine(userName, false, chatId).trim();
    return out;
}

/**
 * What a classic reply gets besides the story (Prompt 1): `rules` (the head line, then the tracker instructions and the extra keys, same
 * every turn: together mode, not on a Continue), `extras`, `lines` (this reply's facts for the extra keys) and `dice`. Writes nothing.
 */
async function classicPromptParts(chatId, chat, gt, excludeId, userName, locks) {
    const out = { rules: '', extras: extraFeaturePrompts(false, userName), lines: [], dice: '' };
    if (genMode(chatId) !== 'together' || gt === 'continue') return out;
    const lines = [];
    const instr = generateTrackerInstructions(userName, true, true, locks, false, relKnow(chat, await getChatState(chatId), excludeId).you(), chatId) + classicExtrasRequest(immStView(await getChatState(chatId), excludeId), chat, userName, null, { lines });
    if (instr.trim()) out.rules = `${COMPANION_RULES_HEAD}\n${instr.trim()}`;
    out.lines = lines;
    out.dice = diceLine(userName, shouldSendAttributes(), chatId).trim();      // RV-4: the roll goes with the main reply only
    return out;
}

/** The chat, user name and generation type a preset macro runs for, or null when the extension adds nothing to it. */
async function rpgcSlotContext(mctx) {
    if (!settings.enabled) return null;
    const chatId = mctx && mctx.chatId;
    if (!chatId || chatId === SANDBOX_ID) return null;
    const env = (mctx && mctx.env) || {};
    const gt = (env.system && env.system.lastGenerationType) || 'normal';
    if (gt === 'impersonate' || gt === 'quiet') return null;
    const chat = await genChat(chatId);
    const card = env.character ? `${env.character.personality || ''}\n${env.character.description || ''}` : '';
    const hms = isHmsChat(chatId, card ? [{ content: card }] : null, chat);
    if (hms) injNoteCore(chatId, card);                       // a bot that keeps its own wounds: no injuries asked
    const excludeId = redoneReplyId(gt, chat);
    const userName = await macroUserName(env, chatId);
    return { chatId, gt, chat, hms, excludeId, userName };
}

/** The {{rpgc_request}} macro: this reply's request and a dice result, for a preset slot after the chat. Never writes anything. */
async function rpgcSlotRequest(mctx) {
    const c = await rpgcSlotContext(mctx);
    if (!c || !c.hms) return '';                          // a classic chat's instructions come from the interceptor
    const p = await hmsPromptParts(c.chatId, c.chat, c.gt, c.excludeId, c.userName, null, true);
    costPart(c.chatId, 'request', 'The side-panel request (what the panel asks for)', p.request, 'slot');
    costPart(c.chatId, 'dice', 'A dice result', p.dice, 'slot');
    return [p.request, p.dice].filter(Boolean).join('\n\n');
}

/** The {{rpgc_rules}} macro: the side-panel rules with the display extras, for a preset slot before the chat. Never writes anything. */
async function rpgcRulesSlot(mctx) {
    const c = await rpgcSlotContext(mctx);
    // this looks at the card and the stored chat, the interceptor at the whole prompt: where only the prompt shows an HMS bot (its first
    // turn), a classic text in this slot would pass for the HMS rules, so a classic chat gets nothing here
    if (!c || !c.hms) return '';
    const { rules, extras } = await hmsPromptParts(c.chatId, c.chat, c.gt, c.excludeId, c.userName, null, true);
    costPart(c.chatId, 'rules', 'Side-panel rules (before the chat)', rules, 'slot');
    costPart(c.chatId, 'extras', 'Display extras (letters, emoji, colours, HTML\u2026)', extras.join('\n'), 'slot');
    return rulesBlockText(extras, rules);
}

/** The {{rpgc_minds}} macro: the Minds state for a preset block, or empty. Never writes anything. */
async function rpgcMindsMacro(mctx) {
    if (!settings.enabled || !simWanted() || !simCfg().tell) return '';
    const chatId = mctx && mctx.chatId;
    if (!chatId || chatId === SANDBOX_ID) return '';
    const env = (mctx && mctx.env) || {};
    const gt = (env.system && env.system.lastGenerationType) || 'normal';
    if (gt === 'impersonate' || gt === 'quiet' || gt === 'continue') return '';
    const chat = await genChat(chatId);
    if (!isHmsChat(chatId, null, chat)) return '';
    const excludeId = redoneReplyId(gt, chat);
    if (oocTurnIn(chat, excludeId)) return '';
    const live = excludeId ? chat.filter(m => m.id !== excludeId) : chat;
    const userName = await macroUserName(env, chatId);
    const mst = await getChatState(chatId);
    return simStateText(simFold(chat, mst, { excludeId, userName }), live, userName, { chatId, st: mst });
}

function registerHandshakeMacros() {
    if (typeof spindle.registerMacro !== 'function') return;     // an older Lumiverse: the interceptor does it all
    const def = (name, description, handler) => {
        try { spindle.registerMacro({ name, category: 'Primordia', description, returnType: 'string', volatile: true, handler }); }
        catch (e) { logW(`[RPG Companion HMS] Could not register {{${name}}}: ${e?.message || e}`); }
    };
    // A state macro: its text for a preset slot, logged in the cost list; empty when it fails or takes too long.
    const slotMacro = (build, key, label) => async (mctx) => {
        try { const t = await withTimeout(build(mctx), 3500); costPart(mctx && mctx.chatId, key, label, t, 'slot'); return t; } catch { return ''; }
    };
    def('rpgc_on', 'RPG Companion: "1" while the extension is running and switched on, else empty. Guard {{rpgc_request}} with it.',
        () => (settings.enabled ? '1' : ''));
    def('rpgc_request', 'RPG Companion: what this reply is asked for besides the story (the side-panel block, a dice result, the optional extras), worded for a preset slot after the chat. Empty when nothing is needed. When a preset carries it, the extension does not add its own message.',
        // Lumiverse gives a macro 5 s and then prints a timeout notice into the prompt; give up first and leave it to the interceptor.
        async (mctx) => { try { return await withTimeout(rpgcSlotRequest(mctx), 4000); } catch (e) { logW(`[RPG Companion HMS] {{rpgc_request}} ${e?.message === 'TIMEOUT' ? 'took too long' : 'failed'}, the extension will add its own message${e?.message === 'TIMEOUT' ? '' : ': ' + (e?.message || e)}`); return ''; } });
    def('rpgc_rules', 'RPG Companion: the side-panel rules, the same every turn of a chat (how to write the side-panel block and every key it can ask for), with the display extras first. For a preset slot before the chat history and its world info, where a prompt cache keeps it. When a preset carries it, the extension does not add its own.',
        async (mctx) => { try { return await withTimeout(rpgcRulesSlot(mctx), 4000); } catch (e) { logW(`[RPG Companion HMS] {{rpgc_rules}} ${e?.message === 'TIMEOUT' ? 'took too long' : 'failed'}, the extension will add its own message${e?.message === 'TIMEOUT' ? '' : ': ' + (e?.message || e)}`); return ''; } });
    def('rpgc_marks', 'RPG Companion: "1" while replies are asked to mark dialogue as [D:Speaker:mood]"…"[/D] (the extension draws colours, emoji and names from them), else empty.',
        () => (dialogueMarksOn() ? '1' : ''));
    def('rpgc_emoji', 'RPG Companion: "1" while the extension draws emoji reading cues before dialogue, else empty. A preset\'s own emoji instruction should stand down then.',
        () => (settings.enabled && (chatDisplayCfg().emoji || chatDisplayCfg().emojiFree) ? '1' : ''));
    def('rpgc_papers', 'RPG Companion: "1" while the extension draws letters, notes, book pages, texts and signs written as [LETTER: from … | to …]…[/LETTER] blocks, else empty. A preset can ask for the blocks only then.',
        (mctx) => { const on = settings.enabled && chatDisplayCfg().papers; costPart(mctx && mctx.chatId, 'papers', 'Letters and notes (HMS Reporter\u2019s block)', '', 'slot', on ? 230 : 0); return on ? '1' : ''; });
    def('rpgc_chronicle', 'RPG Companion: the Chronicle\'s key moments so far (settled replies only), one line each, or empty. For a preset that wants the story\'s turning points without the Memory Cortex.',
        async (mctx) => { try { const id = mctx && mctx.chatId; return id ? await withTimeout(chronicleMacro(id), 3500) : ''; } catch { return ''; } });
    def('rpgc_minds', 'RPG Companion: the Minds state (from FrankenSIM): how the people in the story feel, what they are doing, what they know and the details still waiting to pay off, kept by the extension. Empty when it is off or nothing is known yet. When a preset carries it, the extension does not add its own message.',
        slotMacro(rpgcMindsMacro, 'minds', 'Minds state (how people feel, what they know)'));
    def('rpgc_gates', 'RPG Companion (Gates): where each character stands on their own card\'s gated progression block (the phase they are in, the ones lived before it, what is next on the card), kept by the extension from the gates the story has fired. Empty when it is off or no card here carries such a block. When a preset carries it, the extension does not add its own message.',
        slotMacro(rpgcGatesMacro, 'gates', 'Gates state (where each card\u2019s progression stands)'));
    def('rpgc_health', 'RPG Companion (Body & health): what the player\'s body can still do, the hard locks no pill lifts (two broken legs: no jumping), and what hurts. Empty when the body is fine, on OOC turns, and without the extension.',
        slotMacro(rpgcHealthMacro, 'health', 'Body & health (what the body can still do)'));
    def('rpgc_status', 'RPG Companion (2.8): the people who are not as usual \u2014 asleep, knocked out, dead, tied up, missing, charmed \u2014 one line each, with what that means. Empty while everyone is fine.',
        slotMacro(rpgcStatusMacro, 'statuses', 'People who are not as usual (statuses)'));
    def('rpgc_study', 'RPG Companion (2.8): while you study a spell, what the lorebook says about it and that learning takes practice and rank. Empty otherwise.',
        slotMacro(rpgcStudyMacro, 'study', 'Studying a spell'));
    def('rpgc_fight', 'RPG Companion: "1" while a fight is running in this chat, else empty.',
        async (mctx) => { try { const id = mctx && mctx.chatId; if (!settings.enabled || !id) return ''; return immActive(await getChatState(id)) ? '1' : ''; } catch { return ''; } });
}
registerHandshakeMacros();

registerInterceptorKeep(async (messages, context) => {
    const dry = !!(context && context.dryRun);                       // Prompt Breakdown / Itemizer: no reply follows, so nothing is marked or saved (PRM-9)
    const aborted = () => !!(context && context.signal && context.signal.aborted);      // the host gave up on us and sent the prompt as it was (PRM-10)
    if (!dry && context && context.chatId && context.generationType !== 'quiet') generating.set(context.chatId, Date.now());
    // The connection the player's own reply runs on is what "Same as my chat" follows for the extension's calls.
    if (context && context.chatId && context.connectionId && context.generationType !== 'quiet' && context.chatId !== SANDBOX_ID) {
        noteUser(context.userId);
        if (!dry) noteChatConnection(context.chatId, context.connectionId, context.userId || activeUserId);
    }
    try {
        if (!settings.enabled) return messages;
        const ctx = context || {};
        noteUser(ctx.userId);
        const gt = ctx.generationType || 'normal';
        if (gt === 'impersonate' || gt === 'quiet') return messages;
        const chatId = ctx.chatId;
        if (!chatId) return messages;
        if (!dry) replyModes.set(chatId, genMode(chatId));

        const chatFull = await genChat(chatId, true);
        if (aborted()) return messages;
        const excludeId = redoneReplyId(gt, chatFull);
        // a swipe or regenerate is asked as the first try was: the reply it throws away is read by no part of the prompt (PRM-1, 2, 5, 6)
        const chat = excludeId ? chatFull.filter(m => m.id !== excludeId) : chatFull;
        // an OOC question is answered by the bot's guide: no HUD, no story, so no request, notes or dice. In an HMS chat the text before the
        // chat stays as on every other turn (P2.2: the prefix cache keeps it; the rules ask nothing on their own), as a preset's slot has it
        if (oocTurnIn(chat, excludeId)) {
            if (!isHmsChat(chatId, messages, chatFull)) return messages;
            for (const m of messages) injNoteCore(chatId, textOf(m.content));
            const hp = await hmsPromptParts(chatId, chat, gt, excludeId, await getUserName(chatId));
            if (aborted()) return messages;
            const out = messages.map(m => ({ ...m })), injected = [];
            placeBeforeChat(chatId, out, injected, rulesBlockText(hp.extras, hp.rules), [hp.rules, hp.extras]);
            if (!injected.length) return messages;
            const breakdown = injected.map(({ msg, name }) => ({ messageIndex: out.indexOf(msg), name }));
            lastInjection.set(chatId, { at: new Date().toISOString(), parts: breakdown.map(b => b.name) });
            return { messages: out, breakdown };
        }
        // a dice roll belongs to the player's turn it was first sent with: a swipe or regenerate keeps it, the next player message ends it (PRM-3)
        if (gt !== 'continue' && !dry && settings.lastDiceRoll) {
            if (diceRollStale(chatId, chat)) { diceRollEnd(); await saveSettings(); }
            else await diceRollUsed(chatId, chat);
        }
        const { data: committed } = await collectCommitted(chatId, chat, excludeId);
        if (aborted()) return messages;
        const userName = await getUserName(chatId);
        const locks = (await getChatState(chatId)).locks;

        const out = messages.map(m => ({ ...m }));
        const injected = []; // { msg, name }

        // Positions relative to chat history (depth semantics like ST extension prompts)
        let lastHistoryIdx = -1;
        let lastAssistantHistoryIdx = -1;
        out.forEach((m, i) => {
            if (m.__isChatHistory) {
                lastHistoryIdx = i;
                if (m.role === 'assistant') lastAssistantHistoryIdx = i;
            }
        });
        if (lastHistoryIdx === -1) lastHistoryIdx = out.length - 1;

        const trailing = []; // depth 0 content
        let exampleMsg = null;
        let contextMsg = null;

        const hmsOn = isHmsChat(chatId, messages, chatFull);
        for (const m of messages) injNoteCore(chatId, textOf(m.content));     // a bot that keeps its own wounds
        let contextName = 'RPG Companion: scene context';
        const presetHas = (head) => !!slotMessage(out, head);      // the preset already carries this block
        // Adds a block to the context message: after what is there, or as the message's start (named for it).
        const addContext = (text, sep, suffix, freshName) => {
            if (contextMsg) { contextMsg.content = `${contextMsg.content}${sep}${text}`; contextName = `${contextName}${suffix}`; }
            else { contextMsg = { role: 'system', content: text }; contextName = freshName; }
        };
        const trailingName = hmsOn ? 'side-panel request' : 'tracker instructions';
        // A preset with the {{rpgc_request}} slot (HMS Reporter) already carries this reply's request, and one with {{rpgc_rules}} the
        // side-panel rules: then they are not added a second time (P2.2: the head line, or the very text, is the handshake).
        const slotted = hmsOn && presetHas(RPGC_SLOT_LINE);
        let beforeText = '';            // the side-panel rules and the display extras: before the chat history
        let beforeCost = null;          // [rules, extras] for the cost list, when the interceptor places them
        if (hmsOn) {
            // HMS: the HUD is the tracker. Only ask for the companion block, and never touch the HUD.
            const hp = await hmsPromptParts(chatId, chat, gt, excludeId, userName, committed);
            beforeText = rulesBlockText(hp.extras, hp.rules);
            beforeCost = [hp.rules, hp.extras];
            if (!dry && hp.request) studyAsked.set(chatId, hp.study);          // the reading of this reply is filed under it
            if (!slotted) {
                if (hp.request) trailing.push(hp.request);
                costPart(chatId, 'request', 'The side-panel request (what the panel asks for)', hp.request, 'request');
            }
            const ctxParts = [], ctxNames = [];
            if (settings.hmsPinReminder) {
                const rem = pinsReminder(await getChatState(chatId));
                if (rem) { ctxParts.push(rem); ctxNames.push('pinned HUD lines'); }
            }
            const sv = hmsCfg().survival;
            if (sv.enabled && sv.tellModel && gt !== 'continue') {
                try {
                    const tl = hmsTimeline(chat);
                    const cur = tl.length ? hmsReadSystems(tl[tl.length - 1].hud) : null;
                    const rem = hmsSurvivalReminder(hmsSurvival(tl, await getChatState(chatId), hmsCfg(), cur), userName);
                    if (rem) { ctxParts.push(rem); ctxNames.push('survival clock'); }
                } catch (e) { logW(`[RPG Companion HMS] Survival clock failed: ${e?.message || e}`); }
            }
            {
                const lastU = [...chat].reverse().find(m => m.role === 'user');
                if (lastU && lastU === chat[chat.length - 1] && textOf(lastU.content).trim() === WORLD_MOVES_MARK) {
                    ctxParts.push((settings.customWorldMovesPrompt || '').trim() || DEFAULT_WORLD_MOVES_PROMPT);
                    ctxNames.push('world moves');
                }
            }
            if (commsCfg().on && gt !== 'continue') {
                const lastUser = [...chat].reverse().find(m => m.role === 'user');
                const note = lastUser ? commsNote(textOf(lastUser.content), userName) : null;
                if (note && lastUser === chat[chat.length - 1]) { ctxParts.push(note); ctxNames.push('phone'); }
            }
            if (youCfg().on && youCfg().tell && gt !== 'continue') {
                try { const tl = hmsTimeline(chat); const r = youReminder(hmsYouPanel(chat, await getChatState(chatId), null, tl.length ? hmsReadSystems(tl[tl.length - 1].hud) : null), userName); if (r) { ctxParts.push(r); ctxNames.push('level-up'); } } catch { /* optional */ }
            }
            // the living world: what people know of you, money set by hand
            if (gt !== 'continue') for (const n of livingNotes(livingCtx({ chatId, chat, st: await getChatState(chatId), userName, excludeId, mode: genMode(chatId), block: !!hp.request }))) { ctxParts.push(n.text); ctxNames.push(n.name); }
            // a dice result goes in plain (PRM-13), as its own line of the context message, unless the preset's slot carried it
            if (hp.dice && !presetHas(hp.dice)) { ctxParts.push(hp.dice); ctxNames.push('dice'); costPart(chatId, 'dice', 'A dice result', hp.dice, 'context'); }
            else if (!hp.dice) costPart(chatId, 'dice', 'A dice result', '', 'context');
            if (ctxParts.length) { contextMsg = { role: 'system', content: ctxParts.join('\n\n') }; contextName = `RPG Companion: ${ctxNames.join(' + ')} (~${Math.round(ctxParts.join('').length / 4)} tokens)`; }
            costPart(chatId, 'notes', ctxNames.length ? `Short notes (${ctxNames.join(', ')})` : '', ctxParts.join('\n\n'));
        } else if (genMode(chatId) === 'together') {
            const cp = await classicPromptParts(chatId, chat, gt, excludeId, userName, locks);
            beforeText = rulesBlockText(cp.extras, cp.rules);
            beforeCost = [cp.rules, cp.extras];
            if (gt !== 'continue') {
                // this reply's facts for the extra keys and the dice result, plain, in the context message (the rules are before the chat)
                const now = [...cp.lines, cp.dice].filter(Boolean).join('\n');
                if (now) { contextMsg = { role: 'system', content: now }; contextName = `RPG Companion: ${trailingName} (~${Math.round(now.length / 4)} tokens)`; }
                costPart(chatId, 'request', 'Tracker instructions', now, 'context');
                const example = buildTrackerExample(applyLocksForPrompt(committed, locks));
                if (example && lastAssistantHistoryIdx > 0) {
                    exampleMsg = { role: 'assistant', content: '```json\n' + example + '\n```' };
                }
                costPart(chatId, 'example', 'The trackers from the last reply', exampleMsg ? exampleMsg.content : '', 'context');
            }
        } else {
            beforeText = rulesBlockText(extraFeaturePrompts(false, userName), '');
            beforeCost = ['', extraFeaturePrompts(false, userName)];
            const summary = generateContextualSummary(chatId, committed, userName);
            if (summary) {
                const instr = settings.customContextInstructionsPrompt || DEFAULT_CONTEXT_INSTRUCTIONS_PROMPT;
                contextMsg = { role: 'system', content: `<context>\n${summary}\n${instr}\n</context>` };
                costPart(chatId, 'scene', 'Scene context (Separate mode)', contextMsg.content);
            }
        }

        if (gt !== 'continue' && chapCfg().inPrompt) {
            const chB = chaptersBlock(await getChatState(chatId), userName);
            costPart(chatId, 'chapters', 'The story so far (chapter summaries)', chB || '');
            if (chB) {
                if (contextMsg) { contextMsg.content = `${chB}\n\n${contextMsg.content}`; contextName = `RPG Companion: the story so far + ${String(contextName || '').replace(/^RPG Companion:\s*/, '')}`; }
                else { contextMsg = { role: 'system', content: chB }; contextName = `RPG Companion: the story so far (~${Math.round(chB.length / 4)} tokens)`; }
            }
        }

        if (gt !== 'continue' && injCfg().on && injCfg().tell && injActive(chat)) {
            const ist = await getChatState(chatId);
            const lastHud = latestHudMessage(chat);
            const iB = injBlock(injStView(ist, excludeId, chat), userName, lastHud ? chapterMark(lastHud).minutes : null);
            costPart(chatId, 'injuries', 'Injuries', iB || '');
            if (iB) addContext(iB, '\n', ' + injuries', `RPG Companion: injuries (~${Math.round(iB.length / 4)} tokens)`);
        }

        // Body & health: the locks and what hurts, before the player's turn; nothing when the body is fine.
        if (hmsOn && gt !== 'continue' && hlCfg().on && hlCfg().tell && !presetHas(HL_HEAD)) {
            try {
                const hst = await getChatState(chatId);
                const H = hlFold(chatId, chat, hst, { excludeId });
                if (H) H.done = hlDoneSince(hst, chat);
                const hB = hlBlock(H, userName);
                costPart(chatId, 'health', 'Body & health (what the body can still do)', hB || '');
                if (hB) addContext(hB, '\n', ' + body', `RPG Companion: body (~${Math.round(hB.length / 4)} tokens)`);
            } catch (e) { logW(`[RPG Companion HMS] Body block failed: ${e?.message || e}`); }
        }

        // people who are not as usual (asleep, out cold, dead, tied up, missing…). Nothing while everyone is fine.
        if (hmsOn && gt !== 'continue' && npcStCfg().on && npcStCfg().tell && !presetHas(NPC_HEAD)) {
            try {
                const nst0 = await getChatState(chatId);
                let bl = '';
                try { bl = npcBodyLines(npcBodies(chat, nst0, { excludeId })); } catch { bl = ''; }
                try { const cl = contractLines(papersOf(excludeId ? chat.filter(m => m.id !== excludeId) : chat, null, nst0, chatId)); if (cl) bl = bl ? `${bl}\n${cl}` : cl; } catch { /* no contracts */ }
                const nTxt = npcStatusText(npcStatusFold(chat, nst0, { excludeId }), bl);
                costPart(chatId, 'statuses', 'People who are not as usual (statuses)', nTxt || '');
                if (nTxt) addContext(nTxt, '\n', ' + statuses', `RPG Companion: statuses (~${Math.round(nTxt.length / 4)} tokens)`);
            } catch (e) { logW(`[RPG Companion HMS] Statuses failed: ${e?.message || e}`); }
        }

        // Minds (FrankenSIM): the state of the people in the story, as memory, before the player's turn.
        // A preset that carries {{rpgc_minds}} (HMS Reporter) already has it in its own block.
        if (hmsOn && gt !== 'continue' && simWanted() && simCfg().tell && !presetHas(SIM_STATE_HEAD)) {
            try {
                const sSt = await getChatState(chatId);
                const sTxt = simStateText(simFold(chat, sSt, { excludeId, userName }), chat, userName, { chatId, st: sSt });
                costPart(chatId, 'minds', 'Minds state (how people feel, what they know)', sTxt || '');
                if (sTxt) addContext(sTxt, '\n\n', ' + minds', `RPG Companion: minds (~${Math.round(sTxt.length / 4)} tokens)`);
            } catch (e) { logW(`[RPG Companion HMS] Minds state failed: ${e?.message || e}`); }
        }

        // Gates: where each gated character stands on their own card, as memory, before the player's turn.
        // A preset that carries {{rpgc_gates}} already has it in its own block.
        if (hmsOn && gt !== 'continue' && gateCfg().on && gateCfg().tell && !presetHas(GATE_STATE_HEAD)) {
            try {
                if (!lorePool.has(chatId) && gateLoreDue(chatId)) { try { await withTimeout(loreBuildPoolFromApi(chatId), 2500); } catch { /* next reply, then */ } }
                const gTxt = gateCards(chatId).length ? gateStateText(gateFold(chatId, chat, await getChatState(chatId), { excludeId, userName }), chat, userName) : '';
                costPart(chatId, 'gates', 'Gates state (where each card\u2019s progression stands)', gTxt || '');
                if (gTxt) addContext(gTxt, '\n\n', ' + gates', `RPG Companion: gates (~${Math.round(gTxt.length / 4)} tokens)`);
            } catch (e) { logW(`[RPG Companion HMS] Gates state failed: ${e?.message || e}`); }
        }

        // Spells: while one is being studied, what the lorebook says about it, and that learning takes practice and rank.
        if (hmsOn && gt !== 'continue' && spellCfg().on && !presetHas(SPELL_STUDY_HEAD)) {
            try {
                const pSt = await getChatState(chatId);
                if (isPlainObject(pSt.spells) && pSt.spells.study) {
                    const ptl = hmsTimeline(chat).filter(x => x.msg.id !== excludeId);
                    const pTxt = spellStudyText(chatId, chat, pSt, ptl.length ? ptl[ptl.length - 1].hud : null, userName, { excludeId });
                    costPart(chatId, 'study', 'Studying a spell', pTxt || '');
                    if (pTxt) addContext(pTxt, '\n\n', ' + study', `RPG Companion: study (~${Math.round(pTxt.length / 4)} tokens)`);
                }
            } catch (e) { logW(`[RPG Companion HMS] Study reminder failed: ${e?.message || e}`); }
        }

        // Characters: the people around who have no card, as the story first drew them.
        if (hmsOn && gt !== 'continue' && charCfg().profiles && charCfg().tell && !presetHas(CHAR_STATE_HEAD)) {
            try {
                const cTxt = charStateText(charFold(chatId, chat, await getChatState(chatId), { excludeId, userName }), chat, userName);
                costPart(chatId, 'people', 'People without a card (their profiles)', cTxt || '');
                if (cTxt) addContext(cTxt, '\n\n', ' + people', `RPG Companion: people (~${Math.round(cTxt.length / 4)} tokens)`);
            } catch (e) { logW(`[RPG Companion HMS] People state failed: ${e?.message || e}`); }
        }

        // The immersive fight rides upstream here, in every mode — HMS and classic alike. This is
        // the whole mechanism: the live pools, plus what each body looks like at that level in
        // words, so the engine writes the wound instead of forgetting it between replies. It goes
        // ahead of any other context because a fighter's condition governs everything else in the
        // reply. A continue is mid-sentence, so it is left alone.
        if (gt !== 'continue') {
            const immSt = await getChatState(chatId);
            if (immActive(immSt)) {
                const view = immViewFor(immSt.immersive, excludeId);
                // The exchange this reply answers: the last message, or the one before a reply being redone.
                const anchor = chat[chat.length - 1];
                const lr = settings.lastDiceRoll;
                const manual = lr && (!lr.chatId || lr.chatId === chatId) && !(settings.dnd && settings.dnd.enabled === false) && !diceRollStale(chatId, chat) ? lr : null;
                const dice = immDiceFor(immSt.immersive, anchor ? anchor.id : null, !!(view.pending && view.pending.exploit), immRules(), { skipPlayer: !!manual });
                if (dice && dice.fresh && !dry && !aborted()) await saveChatState(chatId, immSt);
                const rem = immReminder(view, userName, { dice, manual });
                costPart(chatId, 'fight', 'The fight (everyone\u2019s condition)', rem || '');
                if (rem) {
                    if (contextMsg) {
                        contextMsg.content = `${rem}\n\n${contextMsg.content}`;
                        contextName = `RPG Companion: the fight + ${String(contextName || '').replace(/^RPG Companion:\s*/, '')}`;
                    } else {
                        contextMsg = { role: 'system', content: rem };
                        contextName = 'RPG Companion: the fight';
                    }
                }
            }
        }

        // depth 0: right after the last history message
        if (trailing.length) {
            const block = trailing.join('\n\n');
            const anchor = out[lastHistoryIdx];
            const approx = Math.round(block.length / 4);
            // Default: its own system message just before the player's turn, so the turn stays the last
            // thing the model reads; the request's own head says what it is (PRM-13: no wrapper)
            if (settings.injectPlacement !== 'append' && anchor && anchor.role === 'user' && anchor.__isChatHistory) {
                const msg = { role: 'system', content: block };
                out.splice(lastHistoryIdx, 0, msg);
                lastHistoryIdx++;
                injected.push({ msg, name: `RPG Companion: ${trailingName} (~${approx} tokens, before your message)` });
            } else if (anchor && anchor.role === 'user' && anchor.__isChatHistory) {
                appendText(anchor, block);
                injected.push({ msg: anchor, name: `RPG Companion: ${trailingName} (~${approx} tokens, added to your message)` });
            } else {
                const msg = { role: 'user', content: block };
                out.splice(lastHistoryIdx + 1, 0, msg);
                injected.push({ msg, name: `RPG Companion: ${trailingName}` });
            }
        }
        // depth 1: before the last history message
        if (contextMsg) {
            out.splice(Math.max(0, lastHistoryIdx), 0, contextMsg);
            injected.push({ msg: contextMsg, name: contextName });
            if (lastAssistantHistoryIdx >= lastHistoryIdx) lastAssistantHistoryIdx++;
        }
        // previous tracker state: just before the last assistant reply in history
        if (exampleMsg) {
            out.splice(lastAssistantHistoryIdx, 0, exampleMsg);
            injected.push({ msg: exampleMsg, name: 'RPG Companion: previous trackers' });
        }

        placeBeforeChat(chatId, out, injected, beforeText, beforeCost);
        if (aborted()) return messages;          // the host sent the prompt unmodified: record nothing as sent
        if (slotted) {
            const sl = slotMessage(out, RPGC_SLOT_LINE);
            const tok = sl ? Math.round(textOf(sl.content).slice(textOf(sl.content).indexOf(RPGC_SLOT_LINE)).length / 4) : 0;
            spindle.log.info(`[RPG Companion HMS] Side-panel request: in the preset's slot (~${tok} tokens), not added again.`);
            if (!injected.length) { lastInjection.set(chatId, { at: new Date().toISOString(), parts: [`side-panel request (~${tok} tokens, in the preset)`] }); return messages; }
        }
        if (!injected.length) return messages;
        spindle.log.info(`[RPG Companion HMS] Injected (${hmsOn ? 'HMS, ' : ''}${genMode(chatId)}, ${gt}): ${injected.map(i => i.name.replace('RPG Companion: ', '')).join(', ')}`);

        const breakdown = injected
            .map(({ msg, name }) => ({ messageIndex: out.indexOf(msg), name }))
            .filter(b => b.messageIndex >= 0);
        if (context && context.chatId) lastInjection.set(context.chatId, { at: new Date().toISOString(), parts: (breakdown || []).map(b => b.name).concat(slotted ? ['side-panel request (in the preset)'] : []) });
        return { messages: out, breakdown };
    } catch (e) {
        logE(`[RPG Companion HMS] Interceptor error: ${e?.message || e}`);
        return messages;
    }
}, 60);

