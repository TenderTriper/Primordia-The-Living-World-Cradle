
// ───────────────────────────── Trust and control: the shared pieces (Design 3, Wave 4C base) ─────────────────────────────
// tasks/design/trust4c/contract-draft.md C1-C3 (plan.md Contracts → Design 3): where a thing came from (prov, C2), the hand moves
// (st.moves, C3) and the warnings (hms.warn, C1). The cards' own folds fill them: 4C/A the rooms, 4C/B the items and spells,
// 4C/C the wounds and people.
//   provOf(src, line, title, msgId, chain, quote) the prov of one item: { src, line, title, msgId, reply, quote }; chain = storyChain(chat)
//   hudLineNo(hud, key)                    a HUD line's number in its block (1 = the first line), for prov.line
//   movesNow(st, chain, kind)              Map(key -> to): this chat's moves of one kind on the shown chain, in order, the last wins
//   movesDrop(st, kind, key)               drop every move of one thing (Edit layout's Save, C4) -> how many went
//   warnList(kind, fn)                     a card's warning list: fn(ctx) -> [{ key, ... }], ctx = { chatId, chat, st, chain, hms }
//   warnDismissed(chat, chain)             Set of 'room:<key>' ... dismissed on the shown chain (hudWarn.dismissed, per swipe)
//   hmsWarn(ctx)                           hms.warn { magic, rooms, wounds, people }, the dismissed left out

/**
 * C2: the provenance of one item. src 'hud' (line: its number in that reply's HUD block), 'lore' (title: the lorebook entry's title),
 * 'story' or 'you'; msgId the reply it was first seen in on the shown chain; reply that reply's ordinal among the chat's story replies
 * (1 = the first), null when it is no longer in the chat. `chain` is the fold's storyChain(chat) (225): the ordinal is the place there.
 * quote: for 'hud', the text of that HUD line in the same reply, shown under "Came from" (C2; Q88-2), at most 200 characters.
 * This part loads before every card part (130 on), so a card registers its warning list with warnList at its own top level (Q86-1).
 */
function provOf(src, line, title, msgId, chain, quote) {
    if (!['hud', 'lore', 'story', 'you'].includes(src)) return null;
    const id = typeof msgId === 'string' && msgId ? msgId : null;
    return {
        src,
        line: src === 'hud' && Number.isInteger(line) && line > 0 ? line : null,
        title: src === 'lore' && typeof title === 'string' && title.trim() ? title.trim().slice(0, 120) : null,
        msgId: id,
        reply: id && Array.isArray(chain) ? (chain.findIndex(e => e && e.msgId === id) + 1 || null) : null,
        quote: src === 'hud' && typeof quote === 'string' && quote.trim() ? quote.trim().slice(0, 200) : null
    };
}
function hudLineNo(hud, key) {
    const i = hud && Array.isArray(hud.lines) ? hud.lines.findIndex(l => l && l.key === key) : -1;
    return i >= 0 ? i + 1 : null;
}

// ── C3: the hand moves. st.moves = { ops: [{ msgId, swipeId, kind, key, to, from, at }] }, anchored to the reply they were made
//    after (225 ledgerOps 'moves': a deleted swipe takes its moves with it, RV-6). Each fold applies its own kind ──
const MOVE_KINDS = ['item', 'room', 'wound'];
function movesOps(st) { return isPlainObject(st && st.moves) && Array.isArray(st.moves.ops) ? st.moves.ops : []; }
/** True when op's reply is on `chain` as it is shown (an op from before swipes were recorded holds on every swipe, STA-16). */
function moveOnChain(op, shown) {
    if (!isPlainObject(op) || !shown.has(op.msgId)) return false;
    return op.swipeId === undefined || op.swipeId === null || op.swipeId === shown.get(op.msgId);
}
function movesNow(st, chain, kind) {
    const shown = new Map((Array.isArray(chain) ? chain : []).map(e => [e.msgId, e.swipeId]));
    const out = new Map();
    for (const op of movesOps(st)) if (op.kind === kind && typeof op.key === 'string' && moveOnChain(op, shown)) out.set(op.key, op.to);
    return out;
}
function movesDrop(st, kind, key) {
    const ops = movesOps(st);
    const next = ops.filter(op => !(isPlainObject(op) && op.kind === kind && op.key === key));
    if (next.length !== ops.length) st.moves.ops = next;
    return ops.length - next.length;
}

// ── C1: the warnings. Each card gives its list; a dismissed one stays hidden while a reply on the shown chain holds its key ──
const WARN_KINDS = { magic: 'magic', rooms: 'room', wounds: 'wound', people: 'person' };     // hms.warn list -> warn_dismiss kind
const WARN_LISTS = {};
function warnList(kind, fn) { if (kind in WARN_KINDS && typeof fn === 'function') WARN_LISTS[kind] = fn; }
function warnDismissed(chat, chain) {
    const out = new Set();
    for (const e of (Array.isArray(chain) ? chain : storyChain(chat))) {
        const w = e && e.rec && e.rec.hudWarn;
        if (isPlainObject(w) && Array.isArray(w.dismissed)) for (const k of w.dismissed) if (typeof k === 'string') out.add(k);
    }
    return out;
}
function hmsWarn(ctx) {
    const chain = ctx.chain || storyChain(ctx.chat);
    const gone = warnDismissed(ctx.chat, chain);
    const out = {};
    for (const [list, kind] of Object.entries(WARN_KINDS)) {
        let rows = [];
        try { rows = WARN_LISTS[list] ? WARN_LISTS[list]({ ...ctx, chain }) : []; } catch (e) { logW(`[RPG Companion HMS] Warnings read failed: ${e?.message || e}`); }
        out[list] = (Array.isArray(rows) ? rows : []).filter(w => isPlainObject(w) && typeof w.key === 'string' && !gone.has(`${kind}:${w.key}`));
    }
    return out;
}
