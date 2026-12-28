// ───────────────────────────── Per-reply ledger (tasks/design/ledger.md) ─────────────────────────────
// Everything a reply writes into chat state equals what a fresh replay of the chat as it stands now would write. The ledger:
// what each reply supplied lives in the message's own swipe record (040 getSwipeData), the player's hand actions are ops
// anchored to (message id, swipe id) of the story reply they followed, and ledgerSync() rebuilds the reply-written stores
// from both, in one place, for every event. Every reply-written store is a fold (ledgerStore); the event steps (ledgerAdapter)
// only keep what is stored by swipe number in line and keep memos, inside the same sync. Nothing is undone anywhere else.

const LEDGER_V = 1;

/** A message the player hid from the story (STA-12). */
function ledgerHidden(m) {
    return !!(m && (m.hidden === true || m.is_hidden === true || (m.metadata && m.metadata.hidden === true) || (m.extra && m.extra.hidden === true)));
}

/**
 * What a HUD says, for "nothing moved": its lines without markup, spacing, list marks and the spelling of quotes, dashes and emoji, and
 * without the Narrative Mode line, the one thing an OOC turn may switch.
 */
function hudStands(f) {
    const line = (l) => String(l).normalize('NFKC').replace(/[*_`#\ufe0f]/g, '').replace(/[\u2018\u2019\u201c\u201d"]/g, "'").replace(/[\u2010-\u2015]/g, '-').replace(/^\s*[>\u2022-]\s+/, '').replace(/\s+/g, ' ').trim();
    return f.lines.map(line).filter(l => l && !/^\W*narrative mode\s*:/i.test(l)).join('\n');
}

/**
 * H2B-24/25, PRM-19: chat[i] (or `m`, the swipe of it that is being read) answers an OOC turn and nothing moved: it has no HUD, or, as the
 * newer cores want it, the HUD of the last story reply or of an answer after it (or its beginning, when the answer was stopped there). The
 * guide's answer, no story turn. An OOC turn that moved the HUD is story.
 * PRM-20: decided once, when the answer arrives (oocAnswerRead, which passes `fresh`), and kept in its record as `ooc`, the hash of the HUD it
 * was decided for: the HUD it repeats may change later (a line put back, its reply deleted), while a HUD the player corrects on the answer
 * itself is decided anew. An answer with any other record was read as story, and hand changes may be tied to it.
 */
function oocAnswerAt(chat, i, m = chat[i], fresh = false) {
    if (!m || m.role !== 'assistant') return false;
    const rec = getSwipeData(m), noted = !!rec && rec.ooc !== undefined, before = i > 0 ? chat[i - 1] : null;
    const asked = !!before && before.role === 'user' && isOocText(textOf(before.content));
    if (!asked && (fresh || !noted)) return false;
    const text = textOf(m.content), hud = findHud(text);
    if (!hud) return true;
    const says = hudStands(hud);
    if (noted && rec.ooc === relHash(says)) return true;
    if (!asked || (rec && !noted)) return false;
    const cut = !hud.sepFound && !(hud.plainText || text).slice(hud.bodyEnd).trim();
    for (let k = i - 1; k >= 0; k--) {
        const last = chat[k].role === 'assistant' ? findHud(textOf(chat[k].content)) : null;
        if (!last) continue;
        const stood = hudStands(last);
        if (stood === says || (cut && stood.startsWith(says))) return true;
        if (!oocAnswerAt(chat, k)) return false;                     // the last story HUD: another answer in between may show an older one
    }
    return false;
}

/**
 * PRM-20: decides it for a reply that just ended (or was continued, or stopped) and keeps the verdict in its record; a reply that went on into
 * the story loses the note. An answer without a HUD needs none: nothing in it could be read as story. -> whether it is an OOC answer.
 */
async function oocAnswerRead(chatId, chat, msg) {
    const is = oocAnswerAt(chat, chat.findIndex(m => m.id === msg.id), msg, true), hud = is ? findHud(textOf(msg.content)) : null;
    const note = hud ? relHash(hudStands(hud)) : undefined;
    if (note !== (getSwipeData(msg) || {}).ooc) await swipeRecordWrite(chatId, msg, (old) => { const { ooc, ...rest } = old || {}; return note === undefined ? rest : { ...rest, ooc: note }; });
    return is;
}

/** The same for an answer that was stopped or broke off with an error: the host keeps what it had, and names no message. A verdict that stands is left alone. */
async function oocAnswerCut(chatId) {
    if (!settings.enabled) return;
    const chat = await chatApi.getMessages(chatId), msg = [...chat].reverse().find(m => m.role === 'assistant');
    if (msg && (getSwipeData(msg) || {}).ooc === undefined && isHmsChat(chatId, null, chat)) await oocAnswerRead(chatId, chat, msg);
}

/** A record that holds only the note: no reading of the story. */
const oocNoteOnly = (rec) => !!rec && rec.ooc !== undefined && Object.keys(rec).every(k => k === 'ooc' || k === 'rev');

/**
 * chat[i] as a story reply, or null: an assistant reply, with a HUD, a swipe record or story data, and no OOC answer.
 * `sim` marks the stricter set the simulation folds read (a HUD, sim data or <state:locations>: simReplies). A classic chat's
 * reply that has only a tracker record is in the chain (the stores both kinds of chat write fold from it) but not in `sim`.
 */
function storyEntryAt(chat, i, excludeId) {
    const m = chat[i];
    // a hidden reply is still story (hiding only changes what the model reads; only a delete removes): it stays in the chain, flagged `hidden`
    if (!m || m.role !== 'assistant' || (excludeId && m.id === excludeId)) return null;
    const rec = getSwipeData(m);
    const d = rec || {};
    const hud = simHudOf(m);
    const sim = !!(hud || simHasData(d) || textOf(m.content).indexOf('<state:locations>') >= 0);
    if (!sim && !rec) return null;                                   // a greeting page, an OOC answer
    if (oocAnswerAt(chat, i)) return null;
    return { msg: m, msgId: m.id, swipeId: m.swipe_id ?? 0, rec, d, hud, at: i, sim, hidden: ledgerHidden(m) };
}

/**
 * The kept story replies in chat order, each on the swipe that is shown: { msg, msgId, swipeId, rec, d, hud, at, sim, hidden }. The one list
 * every fold reads and every hand op is anchored to. `excludeId` leaves out the reply being redone (a swipe's prompt, the macros).
 */
function storyChain(chat, opt = {}) {
    const list = Array.isArray(chat) ? chat : [];
    const excludeId = (opt && opt.excludeId) || null;
    const out = [];
    for (let i = 0; i < list.length; i++) {
        const e = storyEntryAt(list, i, excludeId);
        if (e) out.push(e);
    }
    return out;
}

/** The newest story reply: where a hand op made now belongs (H2B-25). Null when the chat has none. */
function ledgerAnchor(chat, excludeId = null) {
    const list = Array.isArray(chat) ? chat : [];
    for (let i = list.length - 1; i >= 0; i--) {
        const e = storyEntryAt(list, i, excludeId);
        if (e) return e;
    }
    return null;
}

// ── registries ──

/**
 * Stores rebuilt from the chain: { name, get(st, ctx), put(st, value), fold(chain, st, ctx) -> value (pure), after?(chatId, old, next, { chain, chat }),
 * migrate?(st, chain) -> legacy base value }. Folded in registration order; `after` runs once the state is saved.
 */
const LEDGER_STORES = [];
function ledgerStore(def) { LEDGER_STORES.push(def); }

/** Work that follows every fold of a chat, whether or not a store changed: fn(chatId, { chain, chat, st }), run after the save, before the stores' `after`s. */
const LEDGER_EFFECTS = [];
function ledgerEffect(fn) { LEDGER_EFFECTS.push(fn); }

/**
 * Steps run for each host event inside the sync, before the fold: (ev, payload) -> changed. Index upkeep (ledgerSwipeDeleted) and
 * memos (226 setReplyStatus) only; undo is the folds' work.
 */
const LEDGER_ADAPTERS = [];
function ledgerAdapter(fn) { LEDGER_ADAPTERS.push(fn); }

/** An op `{ msgId, swipeId, ... }` (STA-16 shape): its anchor, and the same op moved to another swipe number. */
const ledgerPlainOp = {
    anchor: (op) => (isPlainObject(op) && op.msgId ? { msgId: op.msgId, swipeId: Number.isInteger(op.swipeId) ? op.swipeId : null } : null),
    moved: (op, swipeId) => { op.swipeId = swipeId; return op; }
};
/** An op that names its reply in `after` (a gate phase set by hand, a pocket item removed by hand): `{ after: msgId, swipeId }`. */
const ledgerAfterOp = {
    anchor: (op) => (isPlainObject(op) && op.after ? { msgId: op.after, swipeId: Number.isInteger(op.swipeId) ? op.swipeId : null } : null),
    moved: (op, swipeId) => { op.swipeId = swipeId; return op; }
};
/** A gate accept/dismiss op carries its anchor in `ref` = "msgId:swipeId:card:phase" (210 gateApplyReport; card and phase hold no ':'). */
const ledgerGateRefOp = {
    anchor: (op) => {
        if (isPlainObject(op) && op.op === 'set') return ledgerAfterOp.anchor(op);          // H2S-14: a phase set by hand follows its reply
        if (!isPlainObject(op) || (op.op !== 'accept' && op.op !== 'dismiss') || typeof op.ref !== 'string') return null;
        const parts = op.ref.split(':');
        if (parts.length < 4) return null;
        const sw = Number(parts[parts.length - 3]);
        return { msgId: parts.slice(0, parts.length - 3).join(':'), swipeId: Number.isInteger(sw) ? sw : null };
    },
    moved: (op, swipeId) => {
        if (op.op === 'set') return ledgerAfterOp.moved(op, swipeId);
        const parts = op.ref.split(':'); parts[parts.length - 3] = String(swipeId); op.ref = parts.join(':'); return op;
    }
};

/**
 * Every store of hand ops anchored to a reply: { name, list(st) -> array|null, set(st, array), anchor, moved }. An op whose anchor()
 * is null is not reply-anchored (a gate set by message only, H2S-14): never moved, never pruned here.
 */
const LEDGER_OPS = [];
function ledgerOps(def) { LEDGER_OPS.push(def); }
const ledgerOpsAt = (key) => ({ list: (st) => (isPlainObject(st && st[key]) && Array.isArray(st[key].ops) ? st[key].ops : null), set: (st, a) => { st[key].ops = a; } });
ledgerOps({ name: 'health', ...ledgerOpsAt('health'), ...ledgerPlainOp });
ledgerOps({ name: 'npcStatus', ...ledgerOpsAt('npcStatus'), ...ledgerPlainOp });
ledgerOps({ name: 'race', ...ledgerOpsAt('race'), ...ledgerPlainOp });
ledgerOps({ name: 'gates', ...ledgerOpsAt('gates'), ...ledgerGateRefOp });
ledgerOps({ name: 'injuries', ...ledgerOpsAt('injuries'), ...ledgerPlainOp });                       // hand-added wounds, heals and marks (L3)
ledgerOps({ name: 'world', ...ledgerOpsAt('world'), ...ledgerPlainOp });                             // advice followed, a song dismissed (L3)
ledgerOps({ name: 'moves', ...ledgerOpsAt('moves'), ...ledgerPlainOp });                             // an item's category, a room's floor, a wound's part (4C, C3)
ledgerOps({ name: 'hidden', ...ledgerOpsAt('hidden'), ...ledgerPlainOp });                           // a hidden event revealed (4D)
ledgerOps({ name: 'renown', ...ledgerOpsAt('renown'), ...ledgerPlainOp });                           // a deed or a rumour taken out (4D)
ledgerOps({ name: 'purse', ...ledgerOpsAt('purse'), ...ledgerPlainOp });                             // money set by hand (4D)
ledgerOps({ name: 'pocketsAdded', list: (st) => (isPlainObject(st && st.pockets) && Array.isArray(st.pockets.added) ? st.pockets.added : null), set: (st, a) => { st.pockets.added = a; }, ...ledgerAfterOp });   // an item added by hand follows its reply (4C, Q87-1b; an old entry is a plain name: no anchor)
ledgerOps({ name: 'pockets', list: (st) => (isPlainObject(st && st.pockets) && Array.isArray(st.pockets.removed) ? st.pockets.removed : null), set: (st, a) => { st.pockets.removed = a; }, ...ledgerAfterOp });   // H2S-14

// L4, the fights (100): the immersive fight first, then the turn-based fight and its window (which reads the immersive one).
// Their inputs and hand ops live in the replies' swipe records, so they need no op store here.
ledgerStore({ name: 'immersive', get: (st) => st.immersive ?? null, put: (st, v) => { st.immersive = v; }, fold: immFold, migrate: immMigrate });
ledgerStore({ name: 'encounter', get: turnGet, put: turnPut, fold: turnFold, after: turnAfter, migrate: turnMigrate });

/** RV-6 / N4: swipe `idx` of a message was deleted and the later ones moved down: its ops go, those on later swipes follow their swipe. */
function ledgerOpsSwipeDeleted(st, msgId, idx) {
    let changed = false;
    for (const s of LEDGER_OPS) {
        const ops = s.list(st);
        if (!ops) continue;
        const next = [];
        for (const op of ops) {
            const a = s.anchor(op);
            if (a && a.msgId === msgId && a.swipeId !== null) {
                if (a.swipeId === idx) { changed = true; continue; }
                if (a.swipeId > idx) { s.moved(op, a.swipeId - 1); changed = true; }
            }
            next.push(op);
        }
        if (next.length !== ops.length) s.set(st, next);
    }
    return changed;
}

/**
 * RV-6: the host deleted a swipe of a reply and moved the later ones down. What is kept by swipe number moves with them before the
 * fold reads the swipe shown now: the reply's records in the message (240 swipeDataDeleted) and the hand ops (240 opsSwipeDeleted).
 */
async function ledgerSwipeDeleted(ev, p) {
    if (ev !== 'MESSAGE_SWIPED' || !p || !p.chatId || p.action !== 'deleted') return false;
    const chat = await chatApi.getMessages(p.chatId);
    const msg = chat.find(m => m.id === (p.message && p.message.id));
    if (!msg || msg.role !== 'assistant' || !Number.isInteger(p.swipeId)) return false;
    await swipeDataDeleted(p.chatId, msg, p.swipeId);
    await opsSwipeDeleted(p.chatId, msg.id, p.swipeId);
    return true;                                     // the shown swipe may have changed
}
ledgerAdapter(ledgerSwipeDeleted);

/** N8: ops whose reply is gone from the chat can never count again: dropped, so they stop using the store's cap. */
function ledgerOpsPrune(st, chat) {
    if (!Array.isArray(chat) || !chat.length) return false;          // an empty read is no proof that the replies are gone
    const ids = new Set(chat.map(m => m && m.id));
    let changed = false;
    for (const s of LEDGER_OPS) {
        const ops = s.list(st);
        if (!ops) continue;
        const next = ops.filter(op => { const a = s.anchor(op); return !a || ids.has(a.msgId); });
        if (next.length !== ops.length) { s.set(st, next); changed = true; }
    }
    return changed;
}

/** The chain's signature: which reply, which swipe, which revision of its record, plus the hand ops. Same signature, no work. */
function ledgerSig(chain, st) {
    let h = 0x811c9dc5;
    const add = (s) => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } };
    for (const e of chain) add(`${e.msgId}:${e.swipeId}:${(e.rec && Number.isInteger(e.rec.rev)) ? e.rec.rev : 0};`);
    for (const s of LEDGER_OPS) {
        const ops = s.list(st) || [];
        const last = ops.length ? ops[ops.length - 1] : null;
        add(`|${s.name}:${ops.length}:${last && last.at || 0}`);
    }
    return `${chain.length}:${h.toString(36)}`;
}

/** First sync of a chat: each store's saved value becomes its legacy base, valid up to the newest reply now (design s.3). */
function ledgerMigrate(st, chain) {
    const top = chain.length ? chain[chain.length - 1] : null;
    const base = {};
    for (const s of LEDGER_STORES) {
        if (typeof s.migrate !== 'function') continue;
        try {
            const value = s.migrate(st, chain);
            if (value !== undefined) base[s.name] = { upTo: top ? `${top.msgId}:${top.swipeId}` : null, n: chain.length, value };
        } catch (e) { logW(`[RPG Companion HMS] Could not keep the saved ${s.name} as the starting point: ${e?.message || e}`); }
    }
    return { v: LEDGER_V, sig: null, base };
}

/**
 * Design s.3: the bookkeeping of the per-store undo from before the ledger, as `key` or `store.key` in the chat state. The stores'
 * `migrate` read it once, on a chat's first sync, into their legacy bases; nothing reads it after that, so it is dropped.
 */
const LEDGER_LEGACY = ['injuries.before', 'immersive.snaps', 'immersive.startedBy', 'immersive.startedSwipe', 'immersive.endedBy',
    'immParked', 'turnParked', 'turnEngaged', 'immEngagedFor'];
function ledgerDropLegacy(st) {
    let dropped = false;
    for (const path of LEDGER_LEGACY) {
        const parts = path.split(/\./), k = parts.pop();
        const o = parts.length ? st[parts[0]] : st;
        if (isPlainObject(o) && Object.prototype.hasOwnProperty.call(o, k)) { delete o[k]; dropped = true; }
    }
    return dropped;
}

// ── the one sync ──

const ledgerRuns = new Map();     // chatId -> the sync running now: { events, again, done }
const ledgerMemo = new Map();     // chatId -> signature the stores were last folded for

/**
 * Bring a chat's reply-written state in line with the chat as it stands. why: event | reply | catchup | hand | load. `event`
 * ({ ev, p }) is a host event whose adapters run first. One sync per chat at a time: a call made while one runs joins it (its
 * event queued, the fold run once more after) and resolves when that run ends. Saves once, pushes the state once. -> changed
 */
function ledgerSync(chatId, why = 'event', event = null) {
    if (!chatId || !settings.enabled) return Promise.resolve(false);
    const running = ledgerRuns.get(chatId);
    if (running) {
        if (event) running.events.push(event);
        if (why !== 'event') running.force = true;
        running.again = true;
        return running.done;
    }
    const run = { events: event ? [event] : [], again: false, force: why !== 'event', why };
    ledgerRuns.set(chatId, run);
    run.done = ledgerRun(chatId, run);
    return run.done;
}

async function ledgerRun(chatId, run) {
    let changed = false;
    try {
        do {
            run.again = false;
            const force = run.force;
            run.force = false;
            for (const e of run.events.splice(0)) {
                for (const fn of LEDGER_ADAPTERS) {
                    try { changed = (await fn(e.ev, e.p)) || changed; } catch (err) { logW(`[RPG Companion HMS] Could not follow ${e.ev}: ${err?.message || err}`); }
                }
            }
            changed = (await ledgerPass(chatId, force)) || changed;
        } while (run.again || run.events.length);
    } catch (e) {
        logW(`[RPG Companion HMS] Could not bring the panel in line with the chat: ${e?.message || e}`);
    } finally {
        if (ledgerRuns.get(chatId) === run) ledgerRuns.delete(chatId);          // a call from here on starts a new run
    }
    if (changed) await pushState(chatId);
    return changed;
}

/**
 * One pass: read the chat once, prune dead ops, fold the stores when the chain changed, save once, then the stores' follow-ups.
 * `force` (a reply was read, a catch-up or a hand op ran: a reply's record or an op changed without the chain's signature
 * moving) folds although the signature is the same.
 */
async function ledgerPass(chatId, force = false) {
    const chat = await chatApi.getMessages(chatId);
    const st = await getChatState(chatId);
    let dirty = false, changed = false;
    const chain = storyChain(chat);
    // st.ledger is kept once a store is folded here (until then the chat file stays as it was): the first sync sets the bases.
    // A chat with no story reply yet starts none: its ledger is kept (and the file saved) only once a fold or an op changes
    // something there (a hand op before any reply); otherwise the chat file is left as it was
    const kept = LEDGER_STORES.length > 0;
    const starts = kept && (!isPlainObject(st.ledger) || st.ledger.v !== LEDGER_V);
    const ledger = starts ? ledgerMigrate(st, chain) : (kept ? st.ledger : null);
    if (starts && chain.length) { st.ledger = ledger; dirty = true; }
    if (kept && !isPlainObject(ledger.base)) ledger.base = {};
    if (kept && !ledgerMemo.has(chatId) && typeof ledger.sig === 'string') ledgerMemo.set(chatId, ledger.sig);
    if (ledgerOpsPrune(st, chat)) { dirty = true; changed = true; }
    const sig = ledgerSig(chain, st);
    const effects = [], afters = [];
    if (force || sig !== ledgerMemo.get(chatId)) {
        const ctx = { chatId, chat };
        for (const s of LEDGER_STORES) {
            try {
                const old = s.get(st, ctx);
                const next = s.fold(chain, st, { ...ctx, base: ledger.base[s.name] || null });
                if (JSON.stringify(old) === JSON.stringify(next)) continue;
                s.put(st, next);
                dirty = true; changed = true;
                if (typeof s.after === 'function') afters.push(() => s.after(chatId, old, next, { chain, chat }));
            } catch (e) { logW(`[RPG Companion HMS] Could not rebuild ${s.name} from the replies: ${e?.message || e}`); }
        }
        // the effects first, then the stores' follow-ups: a notice this sync caused (a chapter closed, a fight engaged) is the status
        // line, over the one the shown reply's reading left (H2J-4, 226)
        for (const fx of LEDGER_EFFECTS) effects.push(() => fx(chatId, { chain, chat, st }));
        effects.push(...afters);
        ledgerMemo.set(chatId, sig);
        if (kept) ledger.sig = sig;    // saved with the stores it was folded for (now, or by the next save of this state)
    }
    if (starts && dirty && st.ledger !== ledger) st.ledger = ledger;      // no story reply yet, but a fold or an op changed: kept from now on
    // the ledger kept now holds the bases its migrate read from the old bookkeeping (this pass, or an earlier one): that goes. Not
    // while a chat with no story reply yet keeps an older ledger or none: its migrate has not been stored
    if (kept && st.ledger === ledger && ledgerDropLegacy(st)) dirty = true;
    if (dirty) {
        try { await saveChatState(chatId, st); } catch (e) { ledgerMemo.delete(chatId); throw e; }    // the next read comes from disk: fold again
    }
    for (const fx of effects) { try { await fx(); } catch (e) { logW(`[RPG Companion HMS] A follow-up after the rebuild failed: ${e?.message || e}`); } }
    return changed;
}
