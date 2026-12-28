// ───────────────────────────── Chapters ─────────────────────────────
//
// A chapter is memory at the scale the story itself is cut at. JanitorAI's chat memory summarises
// "everything since you last pressed the button"; a chapter is cut where the story is cut:
//   · manual — from a message you choose (the default, and the only kind on by default)
//   · loop   — one life under Return by Death, from its save point to the rewind. The HUD clock going
//              back is the rewind, the same signal the immersive fight uses.
//   · arc    — from one Arc line to the next
//   · day    — from one Day (or date) to the next
// A summary rides upstream on top of the history — nothing is removed from the prompt unless you
// switch that on. A loop's summary is written as what it is: events the world no longer remembers,
// that only {{user}} carries. Whatever {{user}} uncovered in a loop collects into one running list.
// STATE IS GOD: a summary never outranks the HUD.

const CHAPTER_LABEL = { manual: 'Chapter', loop: 'Loop', arc: 'Arc', day: 'Day', month: 'Month' };
const CHAPTER_LEN = { short: '3 to 5 sentences', medium: 'one or two short paragraphs', long: 'three or four paragraphs' };
const CHAPTERS_MAX = 60;

function chapCfg() {
    const c = isPlainObject(settings.chapters) ? settings.chapters : {};
    return { ...DEFAULT_SETTINGS.chapters, ...c };
}

function chaptersOf(st) {
    if (!isPlainObject(st.chapters)) st.chapters = { list: [], open: {}, knowledge: [], seq: 0, loop: 0 };
    const c = st.chapters;
    if (!Array.isArray(c.list)) c.list = [];
    if (!isPlainObject(c.open)) c.open = {};
    if (!Array.isArray(c.knowledge)) c.knowledge = [];
    c.seq = Number(c.seq) || 0;
    c.loop = Number(c.loop) || 0;
    return c;
}

/** Where and when a story reply stands in the story, read from its parsed HUD. */
function chapterMarkOfHud(hud) {
    const out = { day: null, time: null, arc: null, where: null, minutes: null, month: null };
    if (!hud) return out;
    const first = hud.lines.length ? hud.lines[0].text : '';
    const mo = first.match(/\bMonth\s*(\d+)\s*\/\s*12\b/i) || first.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/i);
    if (mo) out.month = mo[1].toLowerCase();
    try {
        const c = hmsClock(hud);
        if (c && c.dated) { out.minutes = c.minutes; out.day = Math.floor(c.minutes / 1440); }
    } catch { /* no clock on this HUD */ }
    out.time = hud.time || null;
    out.arc = hud.arc || null;
    out.where = hud.location || null;
    return out;
}

/** Where and when a message stands in the story, read from its HUD. */
function chapterMark(msg) {
    return chapterMarkOfHud(msg ? parseHud(textOf(msg.content)) : null);
}

/** The default title of a new chapter: what the HUD names for its kind, else "Chapter N". `n` = { loop, manual }: the loop's number, the manual chapters so far. */
function chapterTitle(n, kind, mark) {
    if (kind === 'loop') return `Loop ${n.loop}`;
    if (kind === 'arc' && mark.arc) return mark.arc;
    if (kind === 'day' && mark.day !== null) return `Day ${mark.day + 1}`;
    if (kind === 'month' && mark.month) return /^\d+$/.test(mark.month) ? `Month ${mark.month}` : mark.month.charAt(0).toUpperCase() + mark.month.slice(1);
    return `Chapter ${n.manual + 1}`;
}

// ── Where a chapter stands in the chat (H2J-2, H2S-15) ──
// A chapter keeps its first and last message ids. When one of them is deleted, the neighbours it kept tell where it was:
// `place` = { fromPrev, fromNext, toPrev, toNext }, up to 2 ids each, nearest first: before and after its first message (fromNext
// stays inside the chapter) and before and after its last (toPrev stays inside). Refreshed on every ledger sync while its ids still
// resolve, and when a manual chapter is ended. A chapter with no `place` (an older chat) falls back to the index it was made at.
const CHAPTER_PLACE_N = 2;

/** The neighbours of chat[a..b] (b = -1: the chapter is still open, no end yet). */
function chapterPlaceOf(chat, a, b) {
    const ids = (from, to, step) => { const o = []; for (let i = from; i !== to && o.length < CHAPTER_PLACE_N && i >= 0 && i < chat.length; i += step) o.push(chat[i].id); return o; };
    const place = { fromPrev: ids(a - 1, -1, -1), fromNext: ids(a + 1, b >= 0 ? b + 1 : chat.length, 1) };
    if (b >= 0) { place.toPrev = ids(b - 1, a - 1, -1); place.toNext = ids(b + 1, chat.length, 1); }
    return place;
}

/** The chapter's `place` as the chat stands, or null while its first or last message is not there to measure from. */
function chapterPlaceNow(chat, ch) {
    const a = chat.findIndex(m => m.id === ch.fromId);
    if (a < 0) return null;
    const b = ch.toId ? chat.findIndex(m => m.id === ch.toId) : -1;
    if (ch.toId && b < a) return null;
    return chapterPlaceOf(chat, a, b);
}

/** Index in `chat` of the first of `ids` that is still there, or -1. */
function chapterFirstOf(chat, ids) {
    if (!Array.isArray(ids)) return -1;
    for (const id of ids) { const i = chat.findIndex(m => m.id === id); if (i >= 0) return i; }
    return -1;
}

/** Where the chapter starts now: its first message, else the first message of it still there, else the one after its predecessor. -1: no telling. */
function chapterStartAt(chat, ch) {
    const i = chat.findIndex(m => m.id === ch.fromId);
    if (i >= 0) return i;
    const pl = isPlainObject(ch.place) ? ch.place : null;
    if (!pl) return Number.isInteger(ch.fromIdx) ? Math.min(ch.fromIdx, chat.length - 1) : -1;      // an older chapter: the place it had (STA-10)
    const inside = chapterFirstOf(chat, pl.fromNext);
    if (inside >= 0) return inside;
    const before = chapterFirstOf(chat, pl.fromPrev);
    if (before >= 0) return before + 1;
    return Array.isArray(pl.fromPrev) && !pl.fromPrev.length && chat.length ? 0 : -1;
}

/** Where the chapter ends now: its last message, else the last message of it still there, else the one before its successor. -1: no telling. */
function chapterEndAt(chat, ch) {
    if (!ch.toId) return chat.length - 1;
    const i = chat.findIndex(m => m.id === ch.toId);
    if (i >= 0) return i;
    const pl = isPlainObject(ch.place) ? ch.place : null;
    if (!pl) return Number.isInteger(ch.toIdx) ? Math.min(ch.toIdx - 1, chat.length - 1) : -1;
    const inside = chapterFirstOf(chat, pl.toPrev);
    if (inside >= 0) return inside;
    const after = chapterFirstOf(chat, pl.toNext);
    if (after >= 0) return after - 1;
    return Array.isArray(pl.toNext) && !pl.toNext.length ? chat.length - 1 : -1;
}

/** The auto chapter kinds, with the setting that switches each on, in the order a reply's boundaries are checked. */
const CHAPTER_AUTO = [['loop', 'loops'], ['arc', 'arcs'], ['day', 'days'], ['month', 'months']];

/**
 * The auto chapters (loop, arc, day, month) from the story replies as they stand (H2B-9; ledger store `chapters`). A chapter opens
 * at the first story reply of its kind and closes when a reply turns it (a rewind, a new Arc line, a new day, a new month) against
 * the reply before it. Replayed over the chain from the reply the kind's first chapter opened at (`chapters.since`), so a swipe, a
 * flip or a delete moves the boundaries as a replay of the chat would. A chapter that is still drawn keeps what was made of it (its
 * id, title, summary, prompt switch), matched by kind and first message; a chapter the player deleted by hand stays deleted
 * (`chapters.gone`). Manual chapters, kinds that are switched off and the knowledge list are left alone. Pure: returns the new
 * value, the sync saves it.
 */
function chaptersFold(chain, st, ctx) {
    const cfg = chapCfg();
    const chat = Array.isArray(ctx && ctx.chat) ? ctx.chat : [];
    const had = isPlainObject(st.chapters) ? st.chapters : null;
    const kinds = cfg.enabled === false ? [] : CHAPTER_AUTO.filter(([, key]) => cfg[key]).map(([k]) => k);
    const hudE = chain.filter(e => e.hud);
    const replay = kinds.length > 0 && hudE.length > 0;
    if (!had && !replay) return had;
    const c = JSON.parse(JSON.stringify(had || { list: [], open: {}, knowledge: [], seq: 0, loop: 0 }));
    if (!Array.isArray(c.list)) c.list = [];
    if (!isPlainObject(c.open)) c.open = {};
    if (!Array.isArray(c.knowledge)) c.knowledge = [];
    c.seq = Number(c.seq) || 0;
    c.loop = Number(c.loop) || 0;
    for (const ch of c.list) { const n = Number(String(ch.id).replace(/^ch/, '')); if (n > c.seq) c.seq = n; }
    if (replay) {
        const gone = new Set(Array.isArray(c.gone) ? c.gone : []);
        const was = new Map();                      // `${kind}|${fromId}` -> the chapter as it was kept
        for (const ch of c.list) if (ch.kind !== 'manual') was.set(`${ch.kind}|${ch.fromId}`, ch);
        const marks = hudE.map(e => chapterMarkOfHud(e.hud));
        const manual = c.list.filter(x => x.kind === 'manual').length;
        const since = isPlainObject(c.since) ? c.since : {};
        const seen = new Set();                     // ids of the chapters the replay reached
        const born = [];                            // those it made new, in the order they opened
        let loopNo = 0;
        const ord = new Map();                      // chapter id -> its place in the replay's order
        for (const kind of kinds) {
            const kindIdx = CHAPTER_AUTO.findIndex(([k]) => k === kind);
            const first = since[kind] || (c.list.find(x => x.kind === kind) || {}).fromId;
            let s = first ? hudE.findIndex(e => e.msgId === first) : -1;
            if (s < 0 && first) s = 0;
            else if (s < 0) {
                // a kind with no chapter yet starts at the reply before the newest, once the newest has a clock, an Arc line or a month to go by (as it always did)
                const last = marks[hudE.length - 1];
                if (last.minutes === null && !last.arc && !last.month) continue;
                s = Math.max(0, hudE.length - 2);
            }
            since[kind] = hudE[s].msgId;
            let open = null;
            const openAt = (i) => {
                const e = hudE[i], key = `${kind}|${e.msgId}`;
                let ch = was.get(key);
                if (!ch) {
                    if (kind === 'loop') loopNo += 1;
                    ch = {
                        id: 'ch' + (++c.seq), kind, title: chapterTitle({ loop: loopNo, manual }, kind, marks[i]),
                        titleByUser: false, fromId: e.msgId, fromIdx: e.at, toId: null, toIdx: null, start: marks[i], end: null, status: 'open',
                        summary: '', ended: null, learned: [], summarizedAt: null, inPrompt: true, loopNo: kind === 'loop' ? loopNo : null, at: Date.now()
                    };
                    was.set(key, ch);
                    born.push(ch);
                } else {
                    if (kind === 'loop' && ch.loopNo) loopNo = Math.max(loopNo, ch.loopNo);
                    // a chapter nobody named or summarised is called what its first reply says (the reply may be another swipe now)
                    if (!ch.titleByUser && !ch.summarizedAt && !ch.summary) {
                        const t = chapterTitle({ loop: ch.loopNo || loopNo, manual }, kind, marks[i]);
                        if (!/^Chapter \d+$/.test(t)) ch.title = t;
                    }
                }
                Object.assign(ch, { fromIdx: e.at, toId: null, toIdx: null, start: marks[i], end: null, status: 'open' });
                ch.ghost = gone.has(key);
                seen.add(ch.id);
                // the order a replay makes them in: by the reply they were made at (a kind's first chapter, at the reply after its start), then by kind
                ord.set(ch.id, [i === s && s > 0 ? s + 1 : i, kindIdx, i]);
                open = ch;
            };
            openAt(s);
            for (let i = s + 1; i < hudE.length; i++) {
                const now = marks[i], before = marks[i - 1];
                if (now.minutes === null && !now.arc && !now.month) continue;
                const rewound = !!(before.minutes !== null && now.minutes !== null && now.minutes < before.minutes) && hudCanRewind(hudE[i].hud);
                const changed = kind === 'loop' ? rewound
                    : kind === 'arc' ? !!(before.arc && now.arc && hmsNorm(before.arc) !== hmsNorm(now.arc))
                    : kind === 'day' ? !!(before.day !== null && now.day !== null && now.day !== before.day && !rewound)
                    : !!(before.month && now.month && now.month !== before.month);
                if (!changed) continue;
                Object.assign(open, { toId: hudE[i - 1].msgId, toIdx: hudE[i - 1].at, end: before, status: 'closed' });
                openAt(i);
            }
            if (open.ghost) delete c.open[kind]; else c.open[kind] = open.id;
        }
        c.since = since;
        if (loopNo) c.loop = loopNo;
        // what stays: manual chapters, kinds switched off, the chapters the replay reached (as it left them); what the chat no longer draws is gone
        // The ones the replay reached stand in the order a replay makes them; manual chapters and kinds switched off keep their place among them.
        const reached = [...new Map([...c.list, ...born].filter(ch => seen.has(ch.id) && !ch.ghost).map(ch => [ch.id, ch])).values()]
            .sort((x, y) => { const a = ord.get(x.id), b = ord.get(y.id); return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]; });
        const merged = [];
        let used = 0, before = 0;
        for (const ch of c.list) {
            if (seen.has(ch.id)) { if (!ch.ghost) before++; continue; }
            if (ch.kind !== 'manual' && kinds.includes(ch.kind)) continue;       // the chat no longer draws it
            while (used < Math.min(before, reached.length)) merged.push(reached[used++]);
            merged.push(ch);
        }
        while (used < reached.length) merged.push(reached[used++]);
        c.list = merged;
        for (const ch of c.list) delete ch.ghost;
        while (c.list.length > CHAPTERS_MAX) { const drop = c.list.findIndex(x => x.status === 'closed'); if (drop < 0) break; c.list.splice(drop, 1); }
        for (const k of Object.keys(c.open)) if (!c.list.some(x => x.id === c.open[k])) delete c.open[k];
        if (Array.isArray(c.gone)) { c.gone = c.gone.filter(k => hudE.some(e => k.endsWith('|' + e.msgId))); if (!c.gone.length) delete c.gone; }
    }
    if (chat.length) for (const ch of c.list) { const place = chapterPlaceNow(chat, ch); if (place) ch.place = place; }
    return c;
}

/** A chapter that closed with this sync: the notice, and the summary when that is switched on and the one it has does not already fit (H2B-9). */
async function chaptersAfterFold(chatId, old, next) {
    if (!next || !Array.isArray(next.list)) return;
    const cfg = chapCfg();
    const was = new Map(((old && old.list) || []).map(x => [x.id, x]));
    const closed = next.list.filter(ch => ch.kind !== 'manual' && ch.status === 'closed' && was.get(ch.id) && was.get(ch.id).status === 'open');
    if (!closed.length) return;
    const chat = cfg.autoSummarize ? await chatApi.getMessages(chatId) : [];
    const fits = (ch) => !!ch.summary && !chapterStale(chat, ch);       // closing the same range again reuses its summary: no second call
    for (const ch of closed) {
        setStatus(chatId, 'ok', `${CHAPTER_LABEL[ch.kind]} closed: ${ch.title}.${cfg.autoSummarize ? (fits(ch) ? ' Its summary from before still fits.' : ' Summarising it…') : ' Summarise it in the Chapters card.'}`);
    }
    const todo = cfg.autoSummarize ? closed.filter(ch => !fits(ch)) : [];
    if (!todo.length) return;
    // One after another: a chat can write only one summary at a time, so a second chapter closing on the same reply must wait its turn (CLN8-2)
    (async () => {
        for (const ch of todo) {
            try { await chapterSummarize(chatId, ch.id); } catch (e) { logW(`[RPG Companion HMS] Chapter summary failed: ${e?.message || e}`); }
            try { await pushState(chatId); } catch { /* the next push shows it */ }
        }
    })();
}

/** Plain story text for a summary: no HUD block, no side-panel block, no tracker JSON. */
function chapterPlain(text) {
    let t = String(text || '');
    const f = findHud(t);
    if (f) t = t.slice(0, f.headStart) + t.slice(f.bodyEnd);
    t = stripCompanion(t);
    t = stripTrackerBlocks(t);
    return t.replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi, '').trim();
}

const chapterBusy = new Set();

/**
 * Where a chapter sits in the chat as it is now: { a, b } message indexes, or { err } when it cannot be told. A chapter that has
 * lost its first or last message is placed by the neighbours it kept (chapterStartAt, chapterEndAt: H2J-2, H2S-15), or, for an
 * older chapter, by the place it had when it was made (STA-10). { a, b: a - 1, none: true }: every message of it is gone. Never
 * the whole chat.
 */
function chapterRange(chat, ch) {
    const a = chapterStartAt(chat, ch), b = chapterEndAt(chat, ch);
    if (a >= 0 && b >= a) return { a, b };
    if (a >= 0 && b >= 0 && isPlainObject(ch.place)) return { a, b: a - 1, none: true };
    return { err: 'This chapter\u2019s first or last message was deleted, so there is no telling which messages it covered. Delete the chapter and end a new one.' };
}

/** What a summary was written from. If this changes, the summary may be out of date. */
function chapterSig(chat, a, b) {
    const s = chat.slice(a, b + 1).filter(m => m.role === 'user' || m.role === 'assistant');
    if (!s.length) return '';
    return `${s[0].id}|${s[s.length - 1].id}|${s.length}|${s.reduce((n, m) => n + String(textOf(m.content)).length, 0)}`;
}

async function chapterSummarize(chatId, id) {
    if (chapterBusy.has(chatId)) throw new Error('A summary is already being written.');
    chapterBusy.add(chatId);
    try {
        const st = await getChatState(chatId);
        const c = chaptersOf(st);
        const ch = c.list.find(x => x.id === id);
        if (!ch) throw new Error('That chapter no longer exists.');
        const chat = await chatApi.getMessages(chatId);
        const userName = await getUserName(chatId);
        const range = chapterRange(chat, ch);
        if (range.err) throw new Error(range.err);
        const { a, b } = range;
        const slice = chat.slice(a, b + 1).filter(m => m.role === 'user' || m.role === 'assistant');
        if (!slice.length) throw new Error('This chapter has no messages yet.');
        const lastHud = [...slice].reverse().map(m => parseHud(textOf(m.content))).find(Boolean);
        const lines = slice.map(m => `${m.role === 'user' ? userName : 'Story'}: ${chapterPlain(textOf(m.content))}`).filter(l => l.length > 8);
        const cfg = chapCfg();
        let out;
        if (chatId === SANDBOX_ID && sandbox && sandbox.mode !== 'live') {
            out = { title: ch.titleByUser ? ch.title : `${CHAPTER_LABEL[ch.kind]}: ${chapterPlain(textOf(slice[0].content)).split(/[.!?\n]/)[0].slice(0, 50) || 'the test zone'}`,
                summary: `In the test zone, ${userName} played ${slice.length} messages of this ${CHAPTER_LABEL[ch.kind].toLowerCase()}.`, ended: ch.kind === 'loop' ? 'It ended with a death.' : null,
                learned: ch.kind === 'loop' ? ['Someone in the manor is watching you'] : [] };
        } else {
            // Long chapters are summarised in parts, then the parts into one.
            const chunks = [];
            let cur = '';
            for (const l of lines) { if (cur.length + l.length > 40000 && cur) { chunks.push(cur); cur = ''; } cur += l + '\n\n'; }
            if (cur) chunks.push(cur);
            let source = chunks[0];
            if (chunks.length > 1) {
                const parts = [];
                for (const [i, part] of chunks.entries()) {
                    const r = await chapterQuiet([{ role: 'system', content: 'You condense one part of a long roleplay into a faithful, dense recap. Only what the text contains; no invention, no commentary.' },
                        { role: 'user', content: `Part ${i + 1} of ${chunks.length}:\n\n${part}\n\nRecap this part in one paragraph: who did what, what changed, what was revealed.` }], chatId);
                    parts.push(String(r || '').trim());
                }
                source = parts.map((p, i) => `Part ${i + 1}: ${p}`).join('\n\n');
            }
            const loop = ch.kind === 'loop';
            let ins = `Summarise this ${loop ? 'loop' : CHAPTER_LABEL[ch.kind].toLowerCase()} of the story for the story's own long-term memory.\n\n`;
            ins += `<chapter>\n${source}\n</chapter>\n\n`;
            if (lastHud) ins += `The WORLD STATE at the end of it:\n${lastHud.lines.map(l => l.text).join('\n')}\n\n`;
            ins += `Write ${CHAPTER_LEN[cfg.length] || CHAPTER_LEN.medium}, past tense, naming ${userName} by name. Keep what later scenes will need: who did what, what changed between people, what was revealed or decided, what stands at the end. Only what these messages contain.\n`;
            if (loop) ins += `This was one life under Return by Death, and it ended in a rewind. Also give "ended": how it ended, one line. And "learned": everything ${userName} found out that is still true after the rewind — facts, dangers, motives, secrets — one short line each. Those are the only things that survive; the events themselves were undone.\n`;
            ins += `Return ONLY JSON: {"title": "a short title for this ${loop ? 'loop' : 'chapter'}", "summary": "…"${loop ? ', "ended": "…", "learned": ["…"]' : ''}}`;
            const r = await chapterQuiet([{ role: 'system', content: 'You write faithful summaries of a roleplay for its long-term memory. You reply with one JSON object and nothing else.' }, { role: 'user', content: ins }], chatId);
            out = repairJSON(String(r || '').replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi, ''));
            if (!out || !out.summary) throw new Error('The summary came back unreadable. Try again.');
        }
        const fresh = await getChatState(chatId);
        const fc = chaptersOf(fresh);
        const target = fc.list.find(x => x.id === id);
        if (!target) return null;
        target.summary = String(out.summary || '').trim().slice(0, 6000);
        if (!target.titleByUser && out.title) target.title = String(out.title).trim().slice(0, 80);
        target.ended = out.ended ? String(out.ended).trim().slice(0, 300) : target.ended;
        // Only a loop's discoveries outlive it; any other chapter's facts are in its summary.
        target.learned = target.kind === 'loop' && Array.isArray(out.learned) ? out.learned.map(x => String(x || '').trim().slice(0, 200)).filter(Boolean).slice(0, 20) : target.learned || [];
        target.summarizedAt = Date.now();
        target.msgCount = slice.length;
        target.sumSig = chapterSig(chat, a, b);
        for (const l of target.learned) {
            if (!fc.knowledge.some(k => lockKey(k.text) === lockKey(l))) fc.knowledge.push({ text: l, loop: target.loopNo, at: Date.now() });
        }
        if (fc.knowledge.length > 80) fc.knowledge = fc.knowledge.slice(-80);
        await saveChatState(chatId, fresh);
        return target;
    } finally {
        chapterBusy.delete(chatId);
    }
}

async function chapterQuiet(messages, chatId = null) {
    const request = { messages, ...userOpt() };
    request.reasoning = { source: 'off' };
    const timeoutMs = Math.max(20, Number(settings.trackerTimeoutSec) || 180) * 1000;
    const res = await quietCall(request, timeoutMs, chatId);
    return res?.content || '';
}

/**
 * The story so far, for the prompt. Newest chapters are kept first when the budget runs out; they
 * are then written oldest first. A closed loop is framed as what it is.
 */
function chaptersBlock(st, userName, budget = null) {
    const cfg = chapCfg();
    const c = isPlainObject(st.chapters) ? st.chapters : null;
    if (!c || cfg.enabled === false) return '';
    const max = Math.max(500, Number(budget ?? cfg.budget) || 4000);
    const list = (c.list || []).filter(x => x.summary && x.inPrompt !== false);
    const picked = [];
    let used = 0;
    for (const ch of [...list].reverse()) {
        const undone = ch.kind === 'loop' && ch.status === 'closed';
        const span = ch.start && ch.start.time ? ` (${ch.start.time}${ch.end && ch.end.time ? ` \u2192 ${ch.end.time}` : ''})` : '';
        const lab = CHAPTER_LABEL[ch.kind];
        const head = ch.kind === 'loop' && ch.loopNo && !/^loop\b/i.test(ch.title) ? `Loop ${ch.loopNo}: ${ch.title}` : new RegExp(`^${lab}\\b`, 'i').test(ch.title) ? ch.title : `${lab}: ${ch.title}`;
        let piece = `\u2014 ${head}${span}${undone ? ` [UNDONE \u2014 only ${userName} remembers]` : ''}\n${ch.summary}`;
        if (undone && ch.ended) piece += `\nIt ended: ${ch.ended}`;
        if (used + piece.length > max && picked.length) break;
        picked.push(piece);
        used += piece.length;
    }
    const know = (c.knowledge || []).filter(k => k && k.text);
    if (!picked.length && !know.length) return '';
    let s = '[RPG Companion: the story so far]\n';
    s += 'Summaries of earlier chapters of this story, oldest first. They hold unless the recent messages or the WORLD STATE say otherwise \u2014 the HUD always wins.\n';
    if (picked.some(p => p.includes('[UNDONE'))) s += `A chapter marked UNDONE was erased by Return by Death: the world does not remember it and nobody in it can act on it. Only ${userName} does.\n`;
    s += '\n' + picked.reverse().join('\n\n') + '\n';
    if (know.length) {
        s += `\nWhat ${userName} knows from earlier loops (true now; only ${userName} remembers it, and no one else can act on it unless ${userName} tells them):\n`;
        s += know.slice(-30).map(k => `- ${k.text}`).join('\n') + '\n';
    }
    return s;
}

/** True when a summary was written from messages that have since changed (deleted, added or edited). */
function chapterStale(chat, ch) {
    if (!ch.summarizedAt || !chat) return false;
    const r = chapterRange(chat, ch);
    if (r.err) return true;
    return !!ch.sumSig && ch.sumSig !== chapterSig(chat, r.a, r.b);
}

/** The panel payload. */
function chaptersPanel(st, chat) {
    const c = isPlainObject(st.chapters) ? st.chapters : null;
    const idx = new Map((chat || []).map((m, i) => [m.id, i]));
    const list = c ? c.list.map(ch => {
        // RV-8: a deleted first or last message is resolved as the summary does (chapterRange); with no way to tell, the ids alone
        const r = Array.isArray(chat) ? chapterRange(chat, ch) : { err: true };
        const a = !r.err && !r.none ? r.a : idx.has(ch.fromId) ? idx.get(ch.fromId) : null;
        const b = !r.err && !r.none ? r.b : ch.toId ? (idx.has(ch.toId) ? idx.get(ch.toId) : null) : (chat ? chat.length - 1 : null);
        return {
            id: ch.id, kind: ch.kind, label: CHAPTER_LABEL[ch.kind], title: ch.title, status: ch.status,
            from: a === null ? null : a + 1, to: b === null ? null : b + 1, messages: r.none ? 0 : a !== null && b !== null ? Math.max(0, b - a + 1) : null,
            start: ch.start, end: ch.end, summary: ch.summary || '', ended: ch.ended || null, learned: ch.learned || [],
            summarized: !!ch.summarizedAt, inPrompt: ch.inPrompt !== false, loopNo: ch.loopNo || null,
            stale: chapterStale(chat, ch)
        };
    }) : [];
    return { list, open: c ? { ...c.open } : {}, knowledge: c ? c.knowledge.map(k => ({ text: k.text, loop: k.loop || null })) : [], busy: false };
}

// ───────────────────────────── The Chronicle ─────────────────────────────
// The story's timeline, read from the chat as it stands (the swipes you kept): milestones the HUD
// draws (a new arc, a rank or level, a power gained, a death and the loop it ends, quests started and
// finished, the first time at a place), relationship history (first meetings, standing and bond
// changes, with the reason the story gave), plot points (threads opened and resolved), and the key
// moments the model flags in the side-panel block (a promise, a confession, a betrayal, a secret
// learned). Nothing is stored but your own notes, stars and hides: a swipe or an edit changes the
// chronicle with it.
//
// Written back into the Memory Cortex, once a reply is settled (you answered it): each entry as a
// fact on the people it is about (the place too, for a key moment), relationships as one
// "relationship" edge per person toward you, the protagonist's own milestones on the protagonist.
// Facts carry an importance tag, so the Cortex keeps them when it trims. A loop that Return by Death
// undoes is written as undone, for the protagonist and for everyone who took part in it.
// The Cortex only adds facts: what was written stays when the chat changes later.

const CHRON_IMP = { begin: 6, loop: 9, death: 9, arc: 8, rank: 7, gained: 7, questNew: 5, questDone: 7, questFailed: 7, met: 5, metAgain: 4, standing: 6, standingBig: 8, bondKind: 8,
    threadNew: 4, threadDone: 7, objDone: 4, objFailed: 5, place: 4, moment: 8, note: 9, star: 10, debt: 6, paid: 6, maskOff: 5 };
const CHRON_SEND = { off: 99, key: 7, most: 5, all: 1 };
const CHRON_RANK_RE = /^(standing|rank|guild rank|adventurer rank|class|title|tier|cohort|grade|race|level|lvl|lv|overall lvl|job lvl|racial lvl|job level|racial level|realm|cultivation)$/i;
const CHRON_POWER_RE = /^\[(AUTHORITY|DIVINE PROTECTION|SPIRIT CONTRACT|CONTRACT|BLESSING|TITLE|PACT|CURSE|WORLD ITEM|DEMON EYE)\b[^:\]]*:\s*([^\]]+)\]/i;
const CHRON_SENT_MAX = 4000;
const chronSyncing = new Set();
const chronEntityCache = new Map();      // chatId -> Map(type:key -> entity id)
const chronCortexState = new Map();      // chatId -> { on, note, at }

function chronCfg() {
    const c = isPlainObject(settings.chronicle) ? settings.chronicle : {};
    const out = { ...DEFAULT_SETTINGS.chronicle, ...c };
    if (!(out.cortex in CHRON_SEND)) out.cortex = DEFAULT_SETTINGS.chronicle.cortex;
    return out;
}

function chronOf(st) {
    if (!isPlainObject(st.chronicle)) st.chronicle = {};
    const c = st.chronicle;
    if (!Array.isArray(c.notes)) c.notes = [];
    if (!isPlainObject(c.star)) c.star = {};
    if (!isPlainObject(c.hide)) c.hide = {};
    if (!Array.isArray(c.sent)) c.sent = [];
    if (!isPlainObject(c.loopWho)) c.loopWho = {};
    c.rev = Number(c.rev) || 0;
    return c;
}

/** "Day 3, 14:20" or "April 1, 08:50": when a HUD says the reply happens. */
function chronWhen(hud) {
    if (!hud) return '';
    const top = hud.lines.filter(l => !l.block).slice(0, 3).map(l => l.text).join(' | ');
    let date = '';
    const day = hudDay(top);
    const mm = top.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})\b/i);
    if (day) date = `Day ${day}`;
    else if (mm) date = `${mm[1].charAt(0).toUpperCase()}${mm[1].slice(1).toLowerCase()} ${mm[2]}`;
    return [date, hud.time || ''].filter(Boolean).join(', ');
}

/** The key moments of one reply, from the side-panel block: [{ text, who }]. */
function momentsNormalize(list) {
    if (!Array.isArray(list)) return null;
    const out = [];
    for (const x of list) {
        const raw = typeof x === 'string' ? { what: x } : isPlainObject(x) ? x : null;
        if (!raw) continue;
        const text = immText(raw.what ?? raw.text ?? raw.moment, 240);
        if (!text || /^(none|null|n\/a)$/i.test(text)) continue;
        const who = (Array.isArray(raw.who) ? raw.who : typeof raw.who === 'string' ? raw.who.split(/\s*,\s*/) : [])
            .filter(n => typeof n === 'string' && n.trim()).map(n => n.replace(/\s+/g, ' ').trim().slice(0, 60)).slice(0, 6);
        if (!out.some(o => relSameWords(o.text, text))) out.push({ text, who });
    }
    return out.slice(0, 3);
}

function chronMomentsRequest(userName) {
    const c = chronCfg();
    if (!c.enabled || !c.moments) return null;
    const u = userName || 'the player';
    // milestones in the lives of the others, on screen or off
    const ms = c.milestones !== false ? {
        json: ', "milestones": [{"what": "one line, past tense", "who": ["the person it happened to"]}]',
        rules: ` "milestones": a turning point in the life of a named character other than ${u}, seen or not: a rise or a fall, a title, an oath or contract made or broken, a loss, a recovery, a lasting wound, joining or leaving a group, a skill mastered, coming of age. Most replies have none.`,
    } : { json: '', rules: '' };
    const base = {
        json: '"moments": [{"what": "one line, past tense, names not pronouns", "who": ["names involved"]}]',
        rules: `"moments": at most two, only what will matter many replies on: an oath, a confession, a betrayal, a death, a truth learned, a meeting or a choice that turns the story. Most replies have none; never write toward one.`
    };
    return { json: base.json + ms.json, rules: base.rules + ms.rules };
}

function chronIsUser(name, userName) {
    if (!name || !userName) return false;
    const a = lockKey(name), b = lockKey(userName);
    if (!a || !b) return false;
    return a === b || a.split(' ')[0] === b.split(' ')[0] || /^(you|yourself|the player|user|\{\{user\}\})$/i.test(String(name).trim());
}

/** A gate that fired on a card is a turning point of its own: msgId -> [{ name, id, phase, why, perm }]. */
function chronGateMarks(chat, st, userName) {
    const gateBy = new Map();
    try {
        const gid = chatIdOf(chat);
        if (gateCfg().on && gid && gateCards(gid).length) {
            const gf = gateFold(gid, chat, st, { userName });
            for (const t of gf.tracks.values()) for (const l of t.log) if (l.type === 'fire' && l.msgId && l.id !== '0') {
                const ph = t.card.phases.find(p => p.id === l.id);
                if (!gateBy.has(l.msgId)) gateBy.set(l.msgId, []);
                gateBy.get(l.msgId).push({ name: t.card.name, id: l.id, phase: ph ? ph.name : '', why: l.why || null, perm: !!(ph && ph.kinds.includes('permission')), ph, with: l.with });
            }
        }
    } catch { /* gates are a bonus here */ }
    return gateBy;
}

/** A HUD's field lines as label(lowercase) -> { label, value }. */
function chronHudFields(h) {
    const mp = new Map();
    for (const l of h.lines) if (l.kind === 'field' && !l.block) for (const f of l.fields || []) if (f.label) mp.set(f.label.trim().toLowerCase(), { label: f.label.trim(), value: String(f.value || '').trim() });
    return mp;
}

/**
 * The chronicle of a chat as it stands: every entry, oldest first. Cheap enough to build on demand —
 * the HUDs come from the parse cache, the rest from each reply's own saved reading.
 */
function chronicleBuild(chat, st, userName = null) {
    const cfg = hmsCfg();
    const rc = relCfg(cfg);
    const ch = chronOf(st);
    const tl = hmsTimeline(chat, 3000);
    const hudOf = new Map(tl.map(e => [e.msg.id, e]));
    const idxOf = new Map(chat.map((m, i) => [m.id, i]));
    let lastUser = -1;
    for (let i = chat.length - 1; i >= 0; i--) if (chat[i].role === 'user') { lastUser = i; break; }
    const out = [], seenIds = new Set();
    const seenPlace = new Set(), powers = new Set(), quests = new Map(), threads = new Map(), people = new Map(), objectives = new Map(), everMet = new Set();
    let loop = 1, rewindWorld = false, arc = null, prevE = null, began = false;
    const notesBy = new Map();
    for (const n of ch.notes) { if (!notesBy.has(n.msgId)) notesBy.set(n.msgId, []); notesBy.get(n.msgId).push(n); }
    const gateBy = chronGateMarks(chat, st, userName);
    const K = relKnow(chat, st);      // who is guarded: what is chronicled of them carries no romance
    for (const m of chat) {
        if (m.role !== 'assistant') continue;
        const e = hudOf.get(m.id) || null;
        const hud = e ? e.hud : null;
        if (hud && hudCanRewind(hud)) rewindWorld = true;
        const prevHud = prevE ? prevE.hud : null;
        const when = chronWhen(hud || prevHud);
        const placeNow = (hud || prevHud) && (hud || prevHud).location ? (hud || prevHud).location.filter(s => !/^\[/.test(s)).slice(-1)[0] || null : null;
        const settled = idxOf.get(m.id) < lastUser;
        // `raw`: the line as the story told it, which keeps its id (a star, a hidden mark) when the guard changes what is shown
        const add = (kind, text, imp, extra = {}, raw = text) => {
            const id = 'c' + hashStr(`${m.id}:${m.swipe_id ?? 0}:${kind}:${raw}`).toString(36);
            if (seenIds.has(id)) return null;
            seenIds.add(id);
            const x = { id, msgId: m.id, kind, text, imp, when, loop: rewindWorld ? loop : null, arc, where: placeNow, who: [], settled, ...extra };
            if (ch.star[id]) { x.star = true; x.imp = CHRON_IMP.star; }
            if (ch.hide[id]) x.hidden = true;
            out.push(x);
            return x;
        };
        if (hud) {
            const swap = prevHud && isHudSwap(prevHud, hud);
            // a death that sends the clock back: the loop it ends
            if (e.reset && rewindWorld) {
                add('milestone', `Loop ${loop} ended in a Return by Death${prevHud ? ` at ${chronWhen(prevHud)}` : ''}; time went back to ${when || 'the save point'}.`, CHRON_IMP.loop, { ended: loop, loop: loop + 1 });
                loop++;
                people.clear();                                      // nobody remembers the loop that ended
            }
            if (hud.arc && (!arc || hmsNorm(arc) !== hmsNorm(hud.arc))) {
                arc = hud.arc;
                if (!began) add('milestone', `The story begins — ${hud.arc}${placeNow ? `, at ${placeNow}` : ''}.`, CHRON_IMP.begin);
                else add('plot', `A new arc begins: ${hud.arc}.`, CHRON_IMP.arc);
                began = true;
            } else if (!began) { began = true; add('milestone', `The story begins${placeNow ? ` at ${placeNow}` : ''}.`, CHRON_IMP.begin); }
            // the first time at a place
            const pk = posRoomKey(hud);
            if (pk && placeNow && !seenPlace.has(pk)) {
                const firstHud = seenPlace.size === 0;
                seenPlace.add(pk);
                if (!firstHud) { const segs = hud.location.filter(s => !/^\[/.test(s)); add('place', `First time at ${placeNow}${segs.length > 1 ? ` (${segs[segs.length - 2]})` : ''}.`, CHRON_IMP.place, { place: placeNow }); }
            }
            // ranks, levels, standing; a death the clock did not show; a power gained
            const now = chronHudFields(hud);
            if (prevHud && !swap) {
                const was = chronHudFields(prevHud);
                for (const [k, v] of now) {
                    const p = was.get(k);
                    if (!p || !p.value || !v.value || relSameWords(p.value, v.value)) continue;
                    if (/^deaths?$/.test(k)) {
                        const num = (x) => { const mt = String(x).replace(/,/g, '').match(/-?\d+/); return mt ? Number(mt[0]) : null; };
                        const a = num(p.value), b = num(v.value);
                        if (a !== null && b !== null && b > a && !e.reset) add('milestone', `Died — Return by Death (deaths: ${v.value}).`, CHRON_IMP.death);
                        continue;
                    }
                    if (CHRON_RANK_RE.test(k) && v.value.length <= 80) add('milestone', `${v.label}: ${p.value} → ${v.value}.`, CHRON_IMP.rank);
                }
            }
            for (const l of hud.lines) {
                const pm = String(l.text || '').trim().match(CHRON_POWER_RE);
                if (!pm) continue;
                const key = lockKey(`${pm[1]}:${pm[2]}`);
                if (powers.has(key)) continue;
                powers.add(key);
                if (prevHud && !swap) add('milestone', `Gained — ${pm[1].charAt(0).toUpperCase()}${pm[1].slice(1).toLowerCase()}: ${pm[2].trim()}.`, CHRON_IMP.gained);
            }
            // quests on the HUD: started, done, failed
            let qs = [];
            try { qs = ((hmsReadQuests(hud, cfg) || {}).quests) || []; } catch { qs = []; }
            for (const q of qs) {
                const p = quests.get(q.key);
                if (!p) add('plot', `Quest: ${q.name}${q.state ? ` — ${q.state}` : ''}.`, CHRON_IMP.questNew, { quest: q.name });
                else if (p.cls !== q.cls && (q.cls === 'done' || q.cls === 'failed')) add('plot', `Quest ${q.cls === 'done' ? 'done' : 'failed'}: ${q.name}.`, q.cls === 'done' ? CHRON_IMP.questDone : CHRON_IMP.questFailed, { quest: q.name });
                quests.set(q.key, q);
            }
            prevE = e;
        }
        const d = getSwipeData(m) || {};
        // the moments the model flagged
        if (isPlainObject(d.study) && d.study.progress === 'learned' && d.study.spell) add('milestone', `Learned a spell — ${d.study.spell}.`, CHRON_IMP.gained);
        for (const mo of Array.isArray(d.moments) ? d.moments : []) {
            if (mo && mo.text && K.open(mo.text, mo.who || [], m.id)) add(mo.ms ? 'milestone' : 'moment', mo.text, mo.ms ? CHRON_IMP.gained : CHRON_IMP.moment, { who: (mo.who || []).filter(n => !chronIsUser(n, userName)) });
        }
        for (const g of gateBy.get(m.id) || []) if (!g.perm) {
            const v = gateVeil(K, g.name, g.ph, g.with, m.id);
            const line = (phase, why) => `${g.name} reached Phase ${g.id}${phase ? ` \u2014 ${phase}` : ''}${why ? ` (${why})` : ''}.`;
            add('bond', line(v.hot ? '' : g.phase, v.why(g.why)), CHRON_IMP.standingBig, { who: [g.name], gate: true }, line(g.phase, g.why));
        }
        // relationship history
        for (const r of Array.isArray(d.relations) ? d.relations : []) {
            if (!r || !r.key || !r.name) continue;
            const p = people.get(r.key);
            const seen = relShown(K, r, null, rc, m.id);
            const was = p && p.bond ? relShown(K, { name: r.name, bond: p.bond, minor: r.minor }, null, rc, m.id).bond : null;
            const bond = r.bond || (p && p.bond) || null;
            const rel = { name: r.name, standing: r.standing || (p && p.standing) || null, bond: r.bond ? seen.bond : was, rank: relRank(r.standing || (p && p.standing), rc), max: rc.ladder.length - 1, neutral: rc.neutral };
            const again = !p && everMet.has(r.key);
            everMet.add(r.key);
            const met = (b) => `${again ? 'Met again' : 'Met'}: ${r.name}${r.standing ? ` — ${r.standing}` : ''}${b ? ` (${b})` : ''}.`;
            if (!p) add('bond', met(seen.bond), again ? CHRON_IMP.metAgain : CHRON_IMP.met, { who: [r.name], rel }, met(r.bond));
            else {
                if (p.standing && r.standing && !relSameWords(p.standing, r.standing)) {
                    const a = relRank(p.standing, rc), b = relRank(r.standing, rc);
                    const big = a !== null && b !== null && (Math.abs(a - b) >= 2 || (a >= rc.neutral) !== (b >= rc.neutral));
                    const moved = (why) => `${r.name}: ${p.standing} → ${r.standing}${why ? ` — ${why}` : ''}`;
                    add('bond', moved(seen.why), big ? CHRON_IMP.standingBig : CHRON_IMP.standing, { who: [r.name], rel }, moved(r.why));
                }
                // two words that read the same once the guard is through them are no change
                if (p.bond && r.bond && !relSameWords(p.bond, r.bond) && !relSameWords(was, seen.bond)) {
                    const turned = (a, b, why) => `${r.name}: ${a} → ${b}${why ? ` — ${why}` : ''}`;
                    add('bond', turned(was, seen.bond, seen.why), CHRON_IMP.bondKind, { who: [r.name], rel }, turned(p.bond, r.bond, r.why));
                }
            }
            people.set(r.key, { standing: rel.standing, bond });
        }
        // Minds (FrankenSIM): a wrong held against someone, a wrong made good, a mask that came off
        for (const mr of Array.isArray(d.minds) ? d.minds : []) {
            if (!mr || !mr.name) continue;
            if (mr.mask === 'off') add('bond', `${mr.name}'s mask came off.`, CHRON_IMP.maskOff, { who: [mr.name] });
            for (const t of mr.toward || []) {
                const toYou = chronIsUser(t.name, userName) || /^(you|the player|player)$/i.test(String(t.name || '').trim());
                const whom = toYou ? 'you' : t.name;
                const who = toYou ? [mr.name] : [mr.name, t.name];
                const guarded = K.pair(mr.name, toYou ? 'you' : t.name, !!t.kin, m.id), hot = guarded && (!!(t.moves && t.moves.eros) || SIM_ROMANTIC.has(t.mode));
                const said = (s) => (s && !(guarded && (hot || relHotText(s))) ? s : null);
                const held = (x) => `${mr.name} holds it against ${whom}: ${x}`, good = (why) => `${mr.name} and ${whom}: made good${why ? ` \u2014 ${why}` : ''}.`;
                if (t.debt && !t.paid && said(t.debt)) add('bond', held(t.debt), CHRON_IMP.debt, { who });
                if (t.paid) add('bond', good(said(t.why)), CHRON_IMP.paid, { who }, good(t.why));
            }
        }
        // plot threads and objectives
        for (const t of d.plot && Array.isArray(d.plot.threads) ? d.plot.threads : []) {
            const k = lockKey(t.name);
            if (!k) continue;
            const p = threads.get(k);
            if (!p && t.state !== 'resolved') add('plot', `New thread: ${t.name}${t.note ? ` — ${t.note}` : ''}`, CHRON_IMP.threadNew);
            else if (t.state === 'resolved' && (!p || p.state !== 'resolved')) add('plot', `Resolved: ${t.name}${t.note ? ` — ${t.note}` : ''}`, CHRON_IMP.threadDone);
            threads.set(k, t);
        }
        for (const o of Array.isArray(d.objectives) ? d.objectives : []) {
            const k = lockKey(o.text);
            const p = objectives.get(k);
            if ((o.state === 'done' || o.state === 'failed') && (!p || p.state !== o.state)) add('plot', `${o.state === 'done' ? 'Done' : 'Failed'}: ${o.text}`, o.state === 'done' ? CHRON_IMP.objDone : CHRON_IMP.objFailed);
            objectives.set(k, o);
        }
        // your own notes on this reply
        for (const n of notesBy.get(m.id) || []) {
            const x = add('note', n.text, CHRON_IMP.note, { who: (n.who || []).filter(w => !chronIsUser(w, userName)), noteId: n.id, user: true });
            if (x && n.when) x.when = n.when;
        }
    }
    // notes on replies that are gone stay, at the end
    const ids = new Set(chat.map(m => m.id));
    for (const n of ch.notes) if (!ids.has(n.msgId)) out.push({ id: 'n' + n.id, msgId: n.msgId, kind: 'note', text: n.text, imp: CHRON_IMP.note, when: n.when || '', loop: null, arc: null, where: null, who: n.who || [], settled: true, noteId: n.id, user: true, hidden: !!ch.hide['n' + n.id] });
    return out;
}

/** A small token that changes whenever the chronicle could have: for the panel to know when to ask again. */
function chronVersion(chat, st, chatId = null) {
    const ch = chronOf(st);
    const last = chat.length ? chat[chat.length - 1] : null;
    // every message counts, not only the last: an edit, a swipe or a replacement of an older reply changes the chronicle too (STA-11);
    // so does all that decides who is guarded with the text unchanged (T97-2, T97-3), which is the guard's own signature
    const sig = relSignature(chat, st, chatId || chatIdOf(chat));
    return `${chat.length}:${last ? last.id : ''}:${last ? last.swipe_id ?? 0 : ''}:${last ? textOf(last.content).length : 0}:${sig}:${ch.rev}:${ch.sent.length}`;
}

/** The fact the Cortex keeps for an entry: importance tag, loop, when, what. */
function chronFact(e, imp = e.imp) {
    const t = `[i:${Math.max(1, Math.min(10, Math.round(imp)))}] ${e.loop ? `Loop ${e.loop} · ` : ''}${e.when ? `${e.when} — ` : ''}${e.text}`;
    return t.length > 300 ? t.slice(0, t.lastIndexOf(' ', 300)) + '…' : t;
}

async function chronEntity(chatId, name, type, cache) {
    const k = `${type}:${lockKey(name)}`;
    if (cache.has(k)) return cache.get(k);
    const uid = activeUserId || undefined;
    let ent = null;
    try { ent = await spindle.memories.entities.findByName(chatId, name, uid); } catch (e) { if (memDenied(e)) throw e; ent = null; }
    if (!ent) ent = await spindle.memories.entities.upsert(chatId, { name, type, confidence: 0.9 }, userOpt());
    const id = ent && ent.id ? ent.id : null;
    if (id) cache.set(k, id);
    return id;
}

async function chronFacts(chatId, name, type, facts, cache) {
    const id = await chronEntity(chatId, name, type, cache);
    if (!id) return false;
    try { await spindle.memories.entities.addFacts(id, facts, activeUserId || undefined); }
    catch (e) {
        if (memDenied(e)) throw e;
        // the Cortex was rebuilt and the entity went with it: find or make it again, once
        cache.delete(`${type}:${lockKey(name)}`);
        const again = await chronEntity(chatId, name, type, cache);
        if (!again) return false;
        await spindle.memories.entities.addFacts(again, facts, activeUserId || undefined);
    }
    return true;
}

/** One entry into the Cortex. Throws only when the permission is missing. */
async function chronWrite(chatId, e, userName, cache, ch) {
    const fact = chronFact(e);
    const user = userName || 'the protagonist';
    const others = (e.who || []).filter(n => n && !chronIsUser(n, userName));
    const noteLoop = (name) => { if (!e.loop) return; const k = String(e.loop); const list = Array.isArray(ch.loopWho[k]) ? ch.loopWho[k] : (ch.loopWho[k] = []); if (!list.includes(name)) list.push(name); };
    if (e.kind === 'moment' || e.kind === 'note') {
        if (others.length) for (const n of others) { await chronFacts(chatId, n, 'character', [fact], cache); noteLoop(n); }
        else await chronFacts(chatId, user, 'character', [fact], cache);
        if (e.where && e.imp >= 7) await chronFacts(chatId, e.where, 'location', [fact], cache);
        return;
    }
    if (e.kind === 'bond') {
        const n = others[0];
        if (!n) return;
        await chronFacts(chatId, n, 'character', [fact], cache);
        noteLoop(n);
        const r = e.rel || {};
        let sentiment = 0;
        if (r.rank !== null && r.rank !== undefined && Number.isFinite(r.max) && Number.isFinite(r.neutral)) {
            sentiment = r.rank >= r.neutral ? (r.max > r.neutral ? (r.rank - r.neutral) / (r.max - r.neutral) : 0) : (r.neutral > 0 ? (r.rank - r.neutral) / r.neutral : 0);
        }
        await chronEntity(chatId, user, 'character', cache);
        const label = [r.bond, r.standing].filter(Boolean).join(' · ');
        try {
            await spindle.memories.relations.upsert(chatId, { source: n, target: user, type: 'relationship', label: label || 'known', sentiment: Math.max(-1, Math.min(1, Math.round(sentiment * 100) / 100)) }, userOpt());
        } catch (err) { if (memDenied(err)) throw err; logW(`[RPG Companion HMS] Chronicle: a relationship was not written: ${err?.message || err}`, `${n} → ${user}`); }
        return;
    }
    if (e.kind === 'place') { if (e.place) await chronFacts(chatId, e.place, 'location', [chronFact({ ...e, text: 'First visited.' })], cache); return; }
    // milestones and plot points are the protagonist's own path
    await chronFacts(chatId, user, 'character', [fact], cache);
    if (e.ended) {
        // the loop that ended is undone for everyone who was in it
        const k = String(e.ended);
        const who = Array.isArray(ch.loopWho[k]) ? ch.loopWho[k] : [];
        await chronFacts(chatId, user, 'character', [`[i:9] Loop ${e.ended} was undone by Return by Death. Only ${user} remembers what happened in it.`], cache);
        for (const n of who) await chronFacts(chatId, n, 'character', [`[i:9] Loop ${e.ended} was undone by Return by Death: ${n} does not remember anything from it.`], cache);
    }
}

async function chronCortexOn(chatId) {
    if (memoriesDenied || !spindle.memories || !spindle.memories.cortex || chatId === SANDBOX_ID) return { on: false, note: memoriesDenied ? 'The extension has no "Memories" permission.' : 'The Memory Cortex is not available here.' };
    try {
        const conf = await spindle.memories.cortex.getConfig(activeUserId || undefined);
        if (conf && conf.enabled === false) return { on: false, note: 'The Memory Cortex is off in Lumiverse (Settings → Memory Cortex).' };
        return { on: true, note: '' };
    } catch (e) {
        if (memDenied(e)) return { on: false, note: 'The extension has no "Memories" permission.' };
        return { on: null, note: `Could not ask the Memory Cortex: ${e?.message || e}` };
    }
}

/**
 * Write the settled entries the Cortex does not have yet. `manual`: the button, which also writes
 * when the setting is Off. Returns { written, waiting, note }.
 */
async function chronicleSync(chatId, { manual = false } = {}) {
    const cc = chronCfg();
    if (!chatId || chatId === SANDBOX_ID || !cc.enabled) return { written: 0, note: '' };
    if (cc.cortex === 'off' && !manual) return { written: 0, note: '' };
    if (chronSyncing.has(chatId)) return { written: 0, note: 'Already writing.' };
    chronSyncing.add(chatId);
    try {
        const cs = await chronCortexOn(chatId);
        chronCortexState.set(chatId, { ...cs, at: Date.now() });
        if (!cs.on) return { written: 0, note: cs.note };
        const chat = await chatApi.getMessages(chatId);
        const st = await getChatState(chatId);
        const ch = chronOf(st);
        const userName = await getUserName(chatId);
        const min = manual && cc.cortex === 'off' ? CHRON_SEND.most : CHRON_SEND[cc.cortex];
        const sent = new Set(ch.sent);
        const all = chronicleBuild(chat, st, userName);
        const todo = all.filter(e => e.settled && !e.hidden && e.imp >= min && !sent.has(e.id));
        const waiting = all.filter(e => !e.settled && !e.hidden && e.imp >= min).length;
        if (!chronEntityCache.has(chatId)) chronEntityCache.set(chatId, new Map());
        const cache = chronEntityCache.get(chatId);
        let written = 0;
        for (const e of todo.slice(0, manual ? 200 : 40)) {
            try { await chronWrite(chatId, e, userName, cache, ch); }
            catch (err) {
                if (memDenied(err)) { chronCortexState.set(chatId, { on: false, note: 'The extension has no "Memories" permission.', at: Date.now() }); break; }
                logW(`[RPG Companion HMS] Chronicle: an entry was not written to the Memory Cortex: ${err?.message || err}`);
                continue;
            }
            ch.sent.push(e.id); sent.add(e.id); written++;
        }
        if (ch.sent.length > CHRON_SENT_MAX) ch.sent = ch.sent.slice(-CHRON_SENT_MAX);
        if (written) { ch.last = Date.now(); ch.rev++; try { await spindle.memories.cortex.invalidateCache(chatId); } catch { /* the cache ages out on its own */ } }
        await saveChatState(chatId, st);
        if (written) spindle.log.info(`[RPG Companion HMS] Chronicle: ${written} entr${written === 1 ? 'y' : 'ies'} written to the Memory Cortex.`);
        return { written, waiting, note: todo.length > written ? `${todo.length - written} more next time.` : '' };
    } catch (e) {
        if (!memDenied(e)) logW(`[RPG Companion HMS] Chronicle write failed: ${e?.message || e}`);
        return { written: 0, note: String(e?.message || e) };
    } finally {
        chronSyncing.delete(chatId);
    }
}

function chronicleSyncSoon(chatId) {
    const cc = chronCfg();
    if (!cc.enabled || cc.cortex === 'off' || memoriesDenied || !chatId || chatId === SANDBOX_ID) return;
    setTimeout(() => { chronicleSync(chatId).catch(e => logW(`[RPG Companion HMS] Chronicle write failed: ${e?.message || e}`)); }, 1500);
}

/** What the Chronicle card shows. */
async function chroniclePayload(chatId) {
    const chat = await chatApi.getMessages(chatId);
    const st = await getChatState(chatId);
    const ch = chronOf(st);
    const cc = chronCfg();
    const userName = await getUserName(chatId);
    const list = chronicleBuild(chat, st, userName);
    const sent = new Set(ch.sent);
    let cs = chronCortexState.get(chatId);
    if (!cs || cs.on !== true || Date.now() - cs.at > 60000) { cs = { ...(await chronCortexOn(chatId)), at: Date.now() }; chronCortexState.set(chatId, cs); }
    const min = CHRON_SEND[cc.cortex];
    return {
        version: chronVersion(chat, st, chatId),
        entries: list.slice(-800).map(e => ({ id: e.id, kind: e.kind, text: e.text, when: e.when || '', loop: e.loop, arc: e.arc, who: e.who || [], where: e.where || null, imp: e.imp,
            settled: !!e.settled, sent: sent.has(e.id), hidden: !!e.hidden, star: !!e.star, user: !!e.user, noteId: e.noteId || null, goes: e.imp >= min })),
        cortex: { mode: cc.cortex, on: cs.on, note: cs.note || '', sent: ch.sent.length, last: ch.last || null, busy: chronSyncing.has(chatId) },
        loops: list.some(e => e.loop)
    };
}

/** {{rpgc_chronicle}}: the key moments so far, settled ones only, for a preset that wants them. */
async function chronicleMacro(chatId, max = limitOf('chronicle.macroMax')) {
    const cc = chronCfg();
    if (!settings.enabled || !cc.enabled || !chatId) return '';
    const chat = await chatApi.getMessages(chatId);
    const st = await getChatState(chatId);
    const list = chronicleBuild(chat, st, await getUserName(chatId)).filter(e => e.settled && !e.hidden && e.imp >= 7 && e.kind !== 'place');
    if (!list.length) return '';
    const lines = list.slice(-Math.max(1, max)).map(e => `- ${e.loop ? `Loop ${e.loop} · ` : ''}${e.when ? `${e.when} — ` : ''}${e.text}`);
    return `[Chronicle — key moments so far, oldest first]\n${lines.join('\n')}`;
}

