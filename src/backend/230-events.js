// ───────────────────────────── Events ─────────────────────────────

onGenerationEnded(async (p, userId) => {
    genChatDrop();                                  // PRM-10b: the shared chat read of the generation that just ended
    if (p && p.chatId) generating.delete(p.chatId);
    noteUser(userId);
    const mode = p && p.chatId ? replyModeTake(p.chatId) : 'together';          // H2B-28: the mode this reply was asked in
    try {
        if (p && p.error && p.chatId) return void await oocAnswerCut(p.chatId);
        if (!settings.enabled || !p || !p.messageId || !p.chatId) return;
        const chat = await chatApi.getMessages(p.chatId);
        const found = chat.find(m => m.id === p.messageId);
        if (!found || found.role !== 'assistant') return;
        const swipeId = generatedSwipeId(found, p);       // H2B-6: the swipe that was generated, which may no longer be the one showing
        const msg = swipeView(found, swipeId);

        if (isHmsChat(p.chatId, null, chat)) {
            // the guide's OOC answer is no story turn: nothing to read, nothing to guard (225)
            if (await oocAnswerRead(p.chatId, chat, msg)) {
                setStatus(p.chatId, 'info', 'An OOC answer: the story waits where it was. Nothing in it is read as the story.');
                await pushState(p.chatId);
                return;
            }
            const out = await hmsHandleReply(p.chatId, chat, msg, p.generationType, mode);
            if (out && out.gone) return;                // deleted while it was read (H2B-7): ledgerReplyGone has put everything back
            try { await costKeep(p.chatId); } catch { /* the chip measures again on the next reply */ }
            // H2B-28: the block the reply carried was read and stripped above; the call is skipped only when that block holds every key the call would ask for
            const carried = !!(out && out.comp && out.comp.found) && await replyBlockComplete(p.chatId, chat, msg, new Set(out.comp.keys || []));
            if (mode === 'separate' && settings.autoUpdate && p.generationType !== 'continue' && !carried && (settings.hmsCompanion || immReadbackWanted(await getChatState(p.chatId)))) {
                await runSeparateUpdate(p.chatId, msg.id, swipeId);
            } else {
                await pushState(p.chatId);
            }
            return;
        }

        // H2B-28: the mode the reply was asked in, not the one set when it ended; a reply asked in Separate mode may still carry
        // the block (a card's own format): it is read and stripped all the same, and the call follows unless the block was complete
        if (mode === 'together' || parseResponse(textOf(msg.content)).found) {
            const content = textOf(msg.content);
            const parsed = parseResponse(content);
            {
                const immSt = await getChatState(p.chatId);
                const fightRep = parsed.fight && immActive(immSt) ? immNormalize(parsed.fight, immSt.immersive) : null;
                await immAfterReply(p.chatId, msg, p.generationType, { hud: null, fight: fightRep });
            }
            let blockDone = false;          // H2B-28: a Separate-mode reply whose block held every key the call would ask for
            if (parsed.found) {
                const { data: before } = await collectCommitted(p.chatId, chat, msg.id);
                enforceLocks(parsed, before, (await getChatState(p.chatId)).locks);
                const prev = getSwipeData(msg) || {};
                const cleaned = stripHiddenTags(stripTrackerBlocks(content));
                const patch = cleaned !== content ? { content: cleaned } : {};
                const ex = classicExtras(parsed, await getChatState(p.chatId));
                const written = await writeRecord(p.chatId, msg, {
                    mode,          // the mode this reply was asked in (H2B-28)
                    userStats: parsed.userStats || prev.userStats || null,
                    infoBox: parsed.infoBox || prev.infoBox || null,
                    characters: parsed.characters || prev.characters || null,
                    party: ex.party || prev.party || null,
                    relations: ex.relations || prev.relations || null,
                    contacts: ex.contacts || prev.contacts || null,
                    plot: ex.plot || prev.plot || null,
                    objectives: ex.objectives || prev.objectives || null,
                    injuries: ex.injuries || prev.injuries || null,
                    song: (settings.enableSpotifyMusic ? extractSong(content) : null) || prev.song || null      // folded into the chat's song by the ledger (226)
                }, patch);
                if (!written) { await ledgerReplyGone(p.chatId, msg); return; }       // H2B-7: deleted while it was read
                await readingsAfterReply(p.chatId, chat, msg, ex.injuries || null, null);
                if (mode !== 'together') blockDone = await replyBlockComplete(p.chatId, chat, msg, classicBlockKeys(content));
                const parts = ['userStats', 'infoBox', 'characters'].filter(k => parsed[k]).length;
                if (!parts && parsed.fight) setReplyStatus(p.chatId, msg, 'warning', 'The last reply reported the fight but carried no trackers. Press Refresh to fetch them with a separate call.');
                else setReplyStatus(p.chatId, msg, 'ok', `Trackers read from the last reply (${parts} of 3 sections).`);
                spindle.log.info(`[RPG Companion HMS] Parsed trackers from reply ${p.messageId} (${parts} sections)`);
            } else if (p.generationType !== 'continue') {
                setReplyStatus(p.chatId, msg, 'warning', 'The last reply had no tracker data. The model may be following the card\'s own format instead. Press Refresh to generate trackers separately, or switch to Separate mode.');
                logW(`[RPG Companion HMS] No tracker JSON in reply ${p.messageId}`);
            }
            if (mode !== 'together' && parsed.found && !blockDone && settings.autoUpdate && p.generationType !== 'continue') await runSeparateUpdate(p.chatId, msg.id, swipeId);       // a partial block still gets the call
            else await pushState(p.chatId);
        } else {
            // H2B-20: in Separate mode the reply reaches the fight code first (a fight it opens engages; a tracked fight takes its
            // snapshot); the tracker call, when there is one, then restores that snapshot and applies its own report.
            await immAfterReply(p.chatId, msg, p.generationType, { hud: null, fight: null });
            if (settings.autoUpdate && p.generationType !== 'continue') await runSeparateUpdate(p.chatId, msg.id, swipeId);
            else await pushState(p.chatId);
        }
    } catch (e) {
        logE(`[RPG Companion HMS] GENERATION_ENDED handler failed: ${e?.message || e}`);
    } finally {
        if (p && p.chatId && p.messageId && !p.error) await ledgerSync(p.chatId, 'reply');      // the reply is in: the ledger's one sync (225)
    }
});

// A stopped generation emits GENERATION_STOPPED, not GENERATION_ENDED: the chat is no longer generating (PRM-8).
try {
    spindle.on('GENERATION_STOPPED', async (p, userId) => {
        genChatDrop(); noteUser(userId);
        if (!p || !p.chatId) return;
        generating.delete(p.chatId); replyModeTake(p.chatId);
        try { await oocAnswerCut(p.chatId); } catch (e) { logW(`[RPG Companion HMS] A stopped OOC answer was not noted: ${e?.message || e}`); }
    });
} catch { /* event not available */ }

spindle.on('PERSONA_CHANGED', (_p, userId) => { noteUser(userId); userNameCache.clear(); });
// Switching the active connection in Lumiverse moves "Same as my chat" for chats that have not replied on one yet.
try {
    spindle.on('SETTINGS_UPDATED', (p, userId) => {
        if (!p || p.key !== 'activeProfileId' || typeof p.value !== 'string' || !p.value) return;
        noteUser(userId);
        if (!connSeenLoaded) return void loadConnSeen().then(() => noteChatConnection(null, p.value, userId || activeUserId));
        noteChatConnection(null, p.value, userId || activeUserId);
    });
} catch { /* older host without this event */ }

// Every change to the chat's messages goes to the ledger's one sync (225): the caches drop at once, then the reply-written
// state is brought in line with the chat as it stands, one event after another per chat.
for (const ev of ['MESSAGE_SWIPED', 'MESSAGE_DELETED', 'SWIPE_EDITED']) {
    try {
        spindle.on(ev, (p, userId) => {
            genChatDrop();
            noteUser(userId);
            if (p && p.chatId) thoughtsCache.delete(p.chatId);
            else thoughtsCache.clear();
            statesDrop(p && p.chatId);
            if (ev === 'MESSAGE_DELETED') {
                if (p && p.chatId) hmsCache.delete(p.chatId);
                else hmsCache.clear();
            }
            if (p && p.chatId) return ledgerSync(p.chatId, 'event', { ev, p });
        });
    } catch { /* event not available */ }
}

