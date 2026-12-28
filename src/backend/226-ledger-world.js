// ───────────────────────────── Ledger: the world stores (L3) ─────────────────────────────
// The stores a reply writes into the chat file and the player edits by hand, rebuilt from the kept replies' swipe records and the
// hand ops anchored to them (design tasks/design/ledger.md 2.5): the Injuries list, the Man-God's advice, the CotE standings, the
// spellbook's story entries, the song, the rooms the story drew, the missed-block count. Each fold is pure: the same chain, the
// same hand ops and the same legacy base give the same value, so a swipe, a flip, a delete and a bulk delete are one case.
// What a reply supplied lives in its record (130 hmsHandleReplyInner, 230 together): `injuries`, `survival.spells`, `advice`,
// `song`, `room`/`pos`/`posRoom`/`roomBank`, `block`, `guardOf`. A hand action is an op on the reply it followed (choice 1): it goes
// with that reply when the reply is swiped away or deleted, and comes back with it.

// ── helpers ──

/** The ids of the last few story replies of a chain: where a legacy base stops (the replay resumes after the newest one still there). */
function ledgerTailIds(chain) { return chain.slice(-6).map(e => e.msgId); }

/** Index in `chain` the replay of a legacy base resumes at: after the newest tail reply still in the chat. -1: none of them is. */
function ledgerResumeAt(chain, tail) {
    if (!Array.isArray(tail) || !tail.length) return 0;
    for (let k = tail.length - 1; k >= 0; k--) {
        const i = chain.findIndex(e => e.msgId === tail[k]);
        if (i >= 0) return i + 1;
    }
    return -1;
}

/** A store that has nothing and has never had anything stays absent: a fold never adds an empty key to a chat file. */
function ledgerKeepAbsent(old, next, empty) {
    return (old === undefined || old === null) && empty(next) ? old : next;
}

/** The story clock (HUD minutes) a reply carries, or null: what chapterMark(msg).minutes reads, from the chain's cached HUD. */
function chainMinutes(e) {
    if (!e || !e.hud) return null;
    try { const c = hmsClock(e.hud); return c && c.dated ? c.minutes : null; } catch { return null; }
}

/** The hand ops of a store that sit on this reply, in the order they were made (the STA-16 rule: msg and swipe, or no swipe). */
function ledgerOpsOn(ops, e) {
    return ops.filter(op => isPlainObject(op) && op.msgId && opOnReply(op, e.msg));
}

// ── the Injuries list (H2B-1, H2S-16, N1, N2, N3) ──

/** The list after one reply's report: its wounds as the model lists them, with the ones you added by hand kept (pure). */
function injStep(list, msgId, report, minutes) {
    const old = (list || []).map(injMigrate);
    const now = Number.isFinite(minutes) ? minutes : null;
    const next = report.map(r => {
        const key = lockKey(`${r.where} ${r.what}`);
        const was = old.find(x => x.key === key) || old.find(x => x.where && r.where && lockKey(x.where) === lockKey(r.where) && x.kind === r.kind && !x.manual);
        const status = was && was.status === 'permanent' ? 'permanent' : r.status;   // time never lifts Permanent
        return { key, where: r.where, what: r.what, kind: r.kind, severity: r.severity, status,
            since: was ? was.since : now, statusSince: was && was.status === status ? was.statusSince : now, sinceMsg: was ? was.sinceMsg : msgId, manual: false };
    });
    for (const m of old.filter(x => x.manual)) if (!next.some(x => x.key === m.key)) next.push(m);   // yours stay until you heal them
    return next;
}

/** One hand op on the list (an op names a wound by key; one that finds none does nothing): returns the list. */
function injApplyOp(list, marks, op) {
    const now = Number.isFinite(op.now) ? op.now : null;
    if (op.op === 'add') {
        if (!isPlainObject(op.wound) || !op.wound.key || list.some(x => x.key === op.wound.key)) return list;
        return [...list, JSON.parse(JSON.stringify(op.wound))].slice(-14);
    }
    const x = list.find(i => i.key === op.key);
    if (!x) return list;
    if (op.op === 'treat') { x.status = op.to === 'treated' ? 'treated' : 'raw'; x.statusSince = now; }
    else if (op.op === 'permanent') { x.status = 'permanent'; x.statusSince = now; marks[x.key] = { as: 'permanent', at: now }; }
    else if (op.op === 'scar') { x.status = 'scar'; x.statusSince = now; x.what = `scar — ${x.what}`; x.manual = true; marks[x.key] = { as: 'scar', at: now }; }
    else if (op.op === 'heal') { delete marks[x.key]; return list.filter(i => i !== x); }
    return list;
}

/**
 * The Injuries list as a fresh replay of the kept replies makes it: each reply's own report, then the hand ops made on it. A mark
 * (Permanent, Scar) belongs to the wound it was made on and goes when that wound leaves the list (H2S-16). The legacy base (a chat
 * from before the ledger) starts the replay from the oldest saved snapshot still in the chat, so its newest replies undo right away.
 */
function injFold(chain, st, ctx) {
    const old = st.injuries;
    if (!injActive(ctx.chat)) return old;                      // the bot keeps the wounds itself, or the card is off: nothing is rebuilt
    const inj = isPlainObject(old) ? old : {};
    const ops = Array.isArray(inj.ops) ? inj.ops.filter(isPlainObject) : [];
    // marks on a wound (Treated, Permanent, Scar) belong to the WOUND (choice 2): each sits where it was made (its reply, else the reply
    // after the one before it, when its own is gone) and holds while a kept reply still lists the wound; it goes when the wound leaves
    const wm = (Array.isArray(inj.wmarks) ? inj.wmarks : []).filter(w => isPlainObject(w) && w.key);
    const wmAt = new Map(), wmPos = new Map(), alive = new Set(), unread = new Set();
    for (const w of wm) {
        let i = w.msgId ? chain.findIndex(e => e.msgId === w.msgId) : -1;
        if (i < 0 && w.prevId) { const q = chain.findIndex(e => e.msgId === w.prevId); if (q >= 0) i = q + 1; }
        if (i < 0 && !w.msgId) i = -2;                       // made before any reply: applied at the start
        wmPos.set(w, i);
        if (w.msgId && !chain.some(e => e.msgId === w.msgId) && (ctx.chat || []).some(m => m && m.id === w.msgId)) unread.add(w);      // its reply is still there but not read yet (a swipe being written)
        if (i >= 0) wmAt.set(i, [...(wmAt.get(i) || []), w]);
    }
    const loose = wm.filter(w => wmPos.get(w) === -1);       // loose: no reply of theirs left to place them: the first kept reply that lists the wound
    const base = ctx.base && isPlainObject(ctx.base.value) ? ctx.base.value : null;
    let list = [], marks = {}, from = 0;
    if (base) {
        const at = base.start ? chain.findIndex(e => e.msgId === base.start.msgId) : -1;
        if (at >= 0) { list = JSON.parse(JSON.stringify(base.start.list || [])); from = at; }
        else { list = JSON.parse(JSON.stringify(base.list || [])); const r = ledgerResumeAt(chain, base.tail); from = r < 0 ? 0 : r; }
        marks = JSON.parse(JSON.stringify(base.marks || {}));
    }
    const seen = new Set();                                    // marks only go once their wound has been in the list and left it
    const tidy = () => {
        for (const k of Object.keys(marks)) {
            if (list.some(x => x.key === k)) seen.add(k);
            else if (seen.has(k)) delete marks[k];
        }
        if (Object.keys(marks).length) { const t = { list, marks }; injApplyMarks(t); list = t.list; }
        for (const w of [...alive]) if (!list.some(x => x.key === w.key)) alive.delete(w);
    };
    const hold = (w) => { if (!list.some(x => x.key === w.key)) return false; list = injApplyOp(list, marks, w); alive.add(w); tidy(); return true; };
    if (from === 0) for (const op of ops) if (!op.msgId) list = injApplyOp(list, marks, op);       // made before any reply
    if (from === 0) for (const w of wm) if (!w.msgId) hold(w);                                                  // marks made before any reply: right after those
    for (let i = from; i < chain.length; i++) {
        const e = chain[i];
        const report = e.d && Array.isArray(e.d.injuries) ? e.d.injuries : null;
        if (report) { list = injStep(list, e.msgId, report, chainMinutes(e)); tidy(); }
        for (const op of ledgerOpsOn(ops, e)) { list = injApplyOp(list, marks, op); tidy(); }
        for (const w of wmAt.get(i) || []) { if (!hold(w) && !e.rec) unread.add(w); }      // its reply is being read (no record yet): the mark waits for it
        for (const w of [...loose]) if (hold(w)) loose.splice(loose.indexOf(w), 1);
    }
    const next = { list };
    if (ops.length) next.ops = inj.ops;
    const kept = wm.filter(w => alive.has(w) || unread.has(w));
    if (kept.length) next.wmarks = kept;
    return ledgerKeepAbsent(old, next, (v) => !v.list.length && !v.ops && !v.wmarks);
}
ledgerStore({
    name: 'injuries',
    get: (st) => st.injuries,
    put: (st, v) => { st.injuries = v; },
    fold: injFold,
    // a chat from before the ledger: its list, the oldest saved snapshot still in the chat (with the wounds you added since), its marks
    migrate: (st, chain) => {
        const has = (v) => (Array.isArray(v) ? v.length > 0 : isPlainObject(v) ? Object.keys(v).length > 0 : false);
        if (!isPlainObject(st.injuries) || !(has(st.injuries.list) || has(st.injuries.before) || has(st.injuries.marks))) return undefined;         // nothing saved: there is no legacy to keep, the replay starts from the first reply
        const inj = st.injuries;
        const before = isPlainObject(inj.before) ? inj.before : {};
        const have = new Set(chain.map(e => e.msgId));
        const startId = Object.keys(before).find(id => have.has(id)) || null;
        let list = Array.isArray(inj.list) ? JSON.parse(JSON.stringify(inj.list)) : [];
        // replies deleted after the old build saved (they sit after the newest kept one in `before`): the list is as it was before the first of them
        const ids = Object.keys(before);
        let lastKept = -1;
        ids.forEach((id, i) => { if (have.has(id)) lastKept = i; });
        const gone = ids.slice(lastKept + 1).find(id => Array.isArray(before[id]));
        if (gone) {
            const snap = JSON.parse(JSON.stringify(before[gone]));
            for (const m of list.filter(x => x && x.manual)) if (!snap.some(x => x && x.key === m.key)) snap.push(m);     // yours stay
            list = snap;
        }
        let start = null;
        if (startId) {
            const snap = JSON.parse(JSON.stringify(Array.isArray(before[startId]) ? before[startId] : []));
            for (const m of list.filter(x => x && x.manual)) if (!snap.some(x => x && x.key === m.key)) snap.push(m);     // yours stay
            start = { msgId: startId, list: snap };
        }
        return { list, start, marks: isPlainObject(inj.marks) ? JSON.parse(JSON.stringify(inj.marks)) : {}, tail: ledgerTailIds(chain) };
    }
});

/** PRM-4: the list as a swipe of `excludeId` starts from: the replies before it only, hand ops included. */
function injStView(st, excludeId, chat) {
    if (!excludeId || !Array.isArray(chat)) return st;
    const base = isPlainObject(st.ledger) && isPlainObject(st.ledger.base) ? st.ledger.base.injuries || null : null;
    const next = injFold(storyChain(chat, { excludeId }), st, { chat, base });
    return { ...st, injuries: next };
}

// ── the Man-God's advice (H2S-3 = H2B-4 = H2J-1) ──

ledgerStore({
    name: 'advice',
    get: (st) => (isPlainObject(st.world) ? st.world.advice : undefined),
    put: (st, v) => { if (!isPlainObject(st.world)) st.world = {}; st.world.advice = v; },
    fold: (chain, st, ctx) => {
        const old = isPlainObject(st.world) && Array.isArray(st.world.advice) ? st.world.advice : undefined;
        const ops = isPlainObject(st.world) && Array.isArray(st.world.ops) ? st.world.ops.filter(x => isPlainObject(x) && x.op === 'followed') : [];
        const inChat = new Set((ctx.chat || []).map(m => m && m.id));
        const byId = new Map(chain.map(e => [e.msgId, e]));
        const followed = (msgId, swipeId, was) => {
            let f = was === undefined ? null : was;
            for (const op of ops) if (op.msgId === msgId && (!Number.isInteger(op.swipeId) || op.swipeId === swipeId)) f = op.followed === true ? true : op.followed === false ? false : null;
            return f;
        };
        const out = [];
        const legacy = ctx.base && Array.isArray(ctx.base.value) ? ctx.base.value : [];
        for (const x of legacy) {                              // advice kept before the ledger: while its reply is there and its shown swipe has no record of its own
            if (!isPlainObject(x) || !inChat.has(x.msgId)) continue;
            const e = byId.get(x.msgId);
            if (e && e.d && e.d.advice) continue;
            out.push({ ...x, followed: followed(x.msgId, e ? e.swipeId : null, x.followed) });
        }
        for (const e of chain) {
            const a = e.d && e.d.advice;
            if (!a || typeof a.text !== 'string' || !a.text) continue;
            const was = (old || []).find(x => x && x.msgId === e.msgId && x.text === a.text);
            out.push({ msgId: e.msgId, text: a.text, dream: Number.isFinite(a.dream) ? a.dream : null, followed: followed(e.msgId, e.swipeId, null), at: was && Number.isFinite(was.at) ? was.at : Date.now() });
        }
        return ledgerKeepAbsent(old, out.slice(-40), (v) => !v.length);
    },
    migrate: (st) => (isPlainObject(st.world) && Array.isArray(st.world.advice) && st.world.advice.length ? JSON.parse(JSON.stringify(st.world.advice)) : undefined)
});

// ── the CotE standings (the same cause: kept by date, never undone) ──

ledgerStore({
    name: 'standings',
    get: (st) => (isPlainObject(st.world) ? st.world.standings : undefined),
    put: (st, v) => { if (!isPlainObject(st.world)) st.world = {}; st.world.standings = v; },
    fold: (chain, st) => {
        const old = isPlainObject(st.world) && Array.isArray(st.world.standings) ? st.world.standings : undefined;
        const top = [...chain].reverse().find(e => e.hud);
        if (!top || hudWorld(top.hud) !== 'cote') return old;          // only the Court of the Elite keeps a standings history
        const runs = [];                                                           // newest first: of consecutive readings of one date the newest holds
        for (let i = chain.length - 1; i >= 0 && runs.length < 12; i--) {
            if (!chain[i].hud) continue;
            const sd = worldFind(worldLines(chain[i].hud), /^Standings\s+([\d/]+)\s*[—–-]\s*(.+)$/i);
            if (!sd) continue;
            const rows = worldStandingRows(sd[2]);
            if (!rows.length || (runs.length && runs[runs.length - 1].date === sd[1])) continue;
            runs.push({ date: sd[1], rows });
        }
        return ledgerKeepAbsent(old, runs.reverse(), (v) => !v.length);
    }
});

// ── the spellbook's story entries (H2B-3, H2S-5) ──

ledgerStore({
    name: 'spellbook',
    get: (st) => st.spellbook,
    put: (st, v) => { st.spellbook = v; },
    fold: (chain, st) => {
        const old = Array.isArray(st.spellbook) ? st.spellbook : [];
        if (!magicCfg().on) return old;
        const count = new Map(), first = new Map(), firstAt = new Map();
        for (const [ci, e] of chain.entries()) {
            const sp = e.d && e.d.survival && e.d.survival.spells;
            if (!Array.isArray(sp)) continue;
            const named = new Set();
            for (const n of sp) {
                const name = String(n && n.name || n || '').trim().slice(0, 60);
                const k = lockKey(name);
                if (!name || named.has(k)) continue;
                named.add(k);
                count.set(k, (count.get(k) || 0) + 1);
                if (!first.has(k)) { first.set(k, name); firstAt.set(k, ci); }
            }
        }
        // L6-1: the book reads in the order things came up on the chain, not in the order of the saved list (which follows swipe
        // history). A story spell sits at the reply that first named it; a fight's entry at the reply the fight was made after
        // (`after`, set by spellbookAdd). An entry with no such reply (saved before the field, a spell of yours, or its reply is gone)
        // was added after everything saved before it: it takes the largest place seen so far in the saved order. Entries at the same
        // place keep the saved order; a story spell not saved yet goes after them.
        const at = new Map(chain.map((e, i) => [e.msgId, i]));
        const out = [], used = new Set();
        let top = -1;
        for (const x of old) {                                   // fights and your own stay as saved; a spell only a discarded swipe named goes
            const k = lockKey(x && x.name);
            if (x && x.from === 'story') {
                if (!count.has(k)) continue;
                top = Math.max(top, firstAt.get(k));
                out.push({ item: { ...x, seen: count.get(k) }, pos: firstAt.get(k) });
            } else {
                const i = x && x.after !== undefined ? at.get(x.after) : undefined;
                if (i !== undefined) top = Math.max(top, i + 0.5);
                out.push({ item: x, pos: i !== undefined ? i + 0.5 : top });
            }
            used.add(k);
        }
        for (const [k, name] of first) if (!used.has(k)) out.push({ item: { name, cost: null, note: null, from: 'story', seen: count.get(k) }, pos: firstAt.get(k) });
        // the cap drops the oldest in the saved order, as it always did (the same entries stay on an unchanged chain); only then are they put in chain order
        return out.slice(-120).map((o, i) => ({ ...o, i })).sort((a, b) => a.pos - b.pos || a.i - b.i).map(o => o.item);
    }
});

// ── the song (H2S-5) ──

ledgerStore({
    name: 'song',
    get: (st) => st.song,
    put: (st, v) => { st.song = v; },
    fold: (chain, st, ctx) => {
        const ops = isPlainObject(st.world) && Array.isArray(st.world.ops) ? st.world.ops.filter(x => isPlainObject(x) && x.op === 'song') : [];
        let at = -1;
        for (let i = chain.length - 1; i >= 0; i--) if (chain[i].d && chain[i].d.song) { at = i; break; }
        const legacy = ctx.base && ctx.base.value !== undefined ? ctx.base.value : null;
        const song = at >= 0 ? chain[at].d.song : (legacy || null);
        if (!song) return null;
        // dismissed by hand on that reply or a later one (an op made before any reply holds back only a song from before the ledger)
        for (let i = Math.max(0, at); i < chain.length; i++) if (ledgerOpsOn(ops, chain[i]).length) return null;
        if (at < 0 && ops.some(op => !op.msgId)) return null;
        return song;
    },
    migrate: (st) => (st.song ? st.song : undefined)
});

// ── the rooms the story drew (H2S-5) ──

ledgerStore({
    name: 'rooms',
    get: (st) => st.rooms,
    put: (st, v) => { st.rooms = v; },
    fold: (chain, st, ctx) => {
        const old = isPlainObject(st.rooms) ? st.rooms : undefined;
        const ops = isPlainObject(st.world) && Array.isArray(st.world.ops) ? st.world.ops.filter(x => isPlainObject(x) && x.op === 'roomForget') : [];
        const rooms = ctx.base && isPlainObject(ctx.base.value) ? JSON.parse(JSON.stringify(ctx.base.value)) : {};
        let hud = null;
        const same = (a, b) => JSON.stringify({ ...a, at: 0 }) === JSON.stringify({ ...b, at: 0 });
        const put = (key, room) => { const was = old && old[key]; rooms[key] = was && same(was, room) ? { ...room, at: was.at } : room; };
        for (const op of ops) if (!op.msgId) delete rooms[op.key];        // forgotten before any reply
        for (const e of chain) {
            if (e.hud) hud = e.hud;
            const d = e.d || {};
            const key = d.posRoom;
            const path = hud && Array.isArray(hud.location) ? hud.location.slice(0, 12) : undefined;
            if (key && d.room) put(key, { ...d.room, path, at: Date.now() });
            else if (key && d.roomBank && !rooms[key]) put(key, { ...d.roomBank, path, at: Date.now() });
            for (const op of ledgerOpsOn(ops, e)) delete rooms[op.key];
        }
        const keys = Object.keys(rooms);
        if (keys.length > 80) for (const k of keys.sort((a, b) => (rooms[a].at || 0) - (rooms[b].at || 0)).slice(0, keys.length - 80)) delete rooms[k];
        return ledgerKeepAbsent(old, rooms, (v) => !Object.keys(v).length);
    },
    migrate: (st) => (isPlainObject(st.rooms) && Object.keys(st.rooms).length ? JSON.parse(JSON.stringify(st.rooms)) : undefined)
});

/** Choice 6: the map bank takes a room from a settled reply only (a later reply is there), never from a swipe thrown away. */
ledgerEffect(async (chatId, { chain }) => {
    if (chatId === SANDBOX_ID || chain.length < 2) return;
    let hud = null, loaded = false;
    for (let i = 0; i < chain.length - 1; i++) {
        const e = chain[i];
        if (e.hud) hud = e.hud;
        const d = e.d || {};
        if (!d.room || !d.posRoom || !hud) continue;
        try { if (!loaded) { await mapBankLoad(); loaded = true; } mapBankPut(hud, d.room, chatId); } catch { /* the bank is a convenience */ }
    }
});

// ── the blocks the model left out (the catch-up counter) ──

/** How many replies running the model left the side-panel block out of: the trailing run of replies that read `block: false`. */
function ledgerMissed(chain, legacy = 0) {
    let n = 0;
    for (let i = chain.length - 1; i >= 0; i--) {
        const b = chain[i].d && chain[i].d.block;
        if (b === true) return n;
        if (b === false) n++;
    }
    return n + (Number(legacy) || 0);
}
ledgerStore({
    name: 'missedBlocks',
    get: (st) => st.missedBlocks,
    put: (st, v) => { st.missedBlocks = v; },
    fold: (chain, st, ctx) => ledgerKeepAbsent(st.missedBlocks, ledgerMissed(chain, ctx.base ? ctx.base.value : 0), (v) => !v),
    migrate: (st) => (Number(st.missedBlocks) > 0 ? Number(st.missedBlocks) : undefined)
});

// ── the panel status line follows the swipe shown (H2J-4) ──

const replyStatusMemo = new Map();      // chatId -> Map('msgId:swipeId' -> the status that reading left)
const statusFlipped = new Map();        // chatId -> the message a swipe was flipped to, until the next sync has put its status back

/** The status a reply's reading leaves, kept for the swipe it was read from; the line itself is set as setStatus does. */
function setReplyStatus(chatId, msg, kind, text) {
    setStatus(chatId, kind, text);
    if (!chatId || !msg) return;
    const memo = replyStatusMemo.get(chatId) || new Map();
    memo.set(`${msg.id}:${msg.swipe_id ?? 0}`, chatStatus.get(chatId));
    if (memo.size > 60) memo.delete(memo.keys().next().value);
    replyStatusMemo.set(chatId, memo);
}

ledgerAdapter((ev, p) => {
    if (ev !== 'MESSAGE_SWIPED' || !p || !p.chatId || !p.message) return false;
    if (p.action === 'deleted') { const memo = replyStatusMemo.get(p.chatId); if (memo) for (const k of [...memo.keys()]) if (k.startsWith(`${p.message.id}:`)) memo.delete(k); }
    if (p.action === 'navigated' || p.action === 'deleted') { statusFlipped.set(p.chatId, p.message.id); return true; }
    return false;
});
ledgerEffect(async (chatId, { chain }) => {
    const id = statusFlipped.get(chatId);
    if (!id) return;
    statusFlipped.delete(chatId);
    const top = chain.length ? chain[chain.length - 1] : null;
    if (!top || top.msgId !== id) return;                     // only the newest reply's status is the panel's
    const memo = replyStatusMemo.get(chatId);
    const s = memo && memo.get(`${top.msgId}:${top.swipeId}`);
    if (s) chatStatus.set(chatId, s); else chatStatus.delete(chatId);
});
