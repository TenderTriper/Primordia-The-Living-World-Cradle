// ───────────────────────────── Communications ─────────────────────────────
// A phone (or mirror, communicator, Message spell) the HUD says you carry, contacts
// the story actually gave you, threads read back out of the chat, and a balance the
// HUD owns. Every text, call and transfer is posted into the story as the player's
// turn: the engine decides whether it can reach anyone and what happens next.

const COMMS_TEXT_RE = /^\s*\uD83D\uDCF1\s*\[Text to ([^\]]{1,60})\]\s*([\s\S]*)$/;
const COMMS_CALL_RE = /^\s*(?:\uD83D\uDCDE|\uD83E\uDE9E|\u2728|\uD83D\uDCE1)\s*\[(?:Call(?:ing)?|Mirror call to|Message to|Hailing) ([^\]]{1,60})\]\s*([\s\S]*)$/;
// How each kind of device talks, and what it can do. A mirror or a spell carries a voice, not texts.
const COMMS_KINDS = {
    phone: { title: 'Phone', icon: '\uD83D\uDCF1', call: '\uD83D\uDCDE [Calling NAME]', text: true, pay: true, medium: 'on their phone' },
    mirror: { title: 'Conversation mirror', icon: '\uD83E\uDE9E', call: '\uD83E\uDE9E [Mirror call to NAME]', text: false, pay: false, medium: 'through a paired conversation mirror, which reaches only its twin' },
    spell: { title: 'Message', icon: '\u2728', call: '\u2728 [Message to NAME]', text: false, pay: false, medium: 'with a Message spell, a voice carried by magic to someone they know' },
    radio: { title: 'Comms', icon: '\uD83D\uDCE1', call: '\uD83D\uDCE1 [Hailing NAME]', text: true, pay: false, medium: 'over comms' }
};
const COMMS_PAY_RE = /^\s*\uD83D\uDCB8\s*\[Transfer ([^\]]{1,40}) to ([^\]]{1,60})\]\s*([\s\S]*)$/;
const COMMS_IN_RE = /^\s*\uD83D\uDCF1\s*([^:\n]{1,60}):\s*(.+)$/;

function commsCfg(cfg) {
    const c = (cfg || hmsCfg()).comms || {};
    const kind = COMMS_KINDS[c.kind] ? c.kind : 'phone';
    return { on: c.enabled !== false, kind, k: COMMS_KINDS[kind], device: String(c.device || '').trim(), words: hmsList(c.deviceWords), balance: hmsList(c.balanceLabels) };
}

/** The player's device: set by hand, or found on the HUD's Equipment, Items or ability lines. */
function commsDevice(hud, cc) {
    if (cc.device) return { name: cc.device, from: 'you' };
    if (!hud) return null;
    for (const l of hud.lines) {
        if (l.block === 'fence') continue;
        for (const w of cc.words) {
            const m = l.text.match(new RegExp(`([^|,:]*\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b[^|,]*)`, 'i'));
            if (m && /^\s*(equipment|items?|inventory|gear|abilities|skills|magic|spells?)\b/i.test(l.text)) return { name: m[1].replace(/^[\s\[]+|[\s\]]+$/g, '').trim(), from: 'hud' };
        }
    }
    return null;
}

function commsBalance(hud, cc) {
    if (!hud) return null;
    for (const l of hud.lines) {
        if (l.block === 'fence') continue;
        for (const f of hmsFieldsOf(l)) {
            if (f.label && hmsLabelIn(f.label, cc.balance)) return { label: f.label.replace(/^[^\p{L}\p{N}]+/u, ''), value: String(f.value).trim() };
        }
    }
    return null;
}

/** The device in this chat: one you set here, the one in Settings, the HUD's, or the world's standard issue. */
function commsDeviceFor(chat, st, cc, hud = undefined) {
    const mine = st && isPlainObject(st.comms) && typeof st.comms.device === 'string' && st.comms.device.trim() ? st.comms.device.trim() : null;
    if (mine) return { name: mine, from: 'chat' };
    if (hud === undefined) { const tl = hmsTimeline(chat || []); hud = tl.length ? tl[tl.length - 1].hud : null; }
    let device = commsDevice(hud, cc);
    if (!device && hud) {
        // A world whose bot assumes the phone (Classroom of the Elite) never prints it on the HUD.
        const si = worldStandardIssue(hud);
        if (si && si.device && cc.kind === 'phone') device = { name: si.device, from: 'standard' };
    }
    return device;
}

/** Contacts: earned in the story (side-panel reports), anyone who messaged you, plus any the player added by hand. */
function commsContacts(chat, st) {
    const map = new Map();
    for (const m of relReadings(chat)) {
        const d = getSwipeData(m);
        if (d && Array.isArray(d.contacts)) for (const c of d.contacts) if (c && c.name && !map.has(lockKey(c.name))) map.set(lockKey(c.name), { name: c.name, how: c.how || null, from: 'story' });
        // someone who texted you, or a group chat you are in, can be answered
        if (d && Array.isArray(d.inbox)) for (const x of d.inbox) if (x && x.from && x.kind !== 'app' && !map.has(lockKey(x.from))) map.set(lockKey(x.from), { name: x.from, how: x.kind === 'group' ? 'group chat' : 'messaged you', from: 'inbox' });
    }
    const manual = st && isPlainObject(st.comms) && Array.isArray(st.comms.contacts) ? st.comms.contacts : [];
    for (const c of manual) if (c && c.name && !map.has(lockKey(c.name))) map.set(lockKey(c.name), { name: c.name, how: c.how || null, from: 'you' });
    const list = [...map.values()];
    if (!list.some(c => relHotText(c.how))) return list;
    const K = relKnow(chat, st);      // "how" you know somebody guarded is told without a romance word
    const plain = (how) => { const left = relPlain(how); return left && !relHotText(left) ? left : null; };   // what is left once the bond words are out
    return list.map(c => (relHotText(c.how) && (K.minor(c.name) || K.family(c.name) || K.you()) ? { ...c, how: plain(c.how) } : c));
}

/** Threads rebuilt from the chat itself, so a swipe or an edit is always reflected. */
function commsThreads(chat, contacts) {
    const threads = new Map();
    const t = (name) => { const k = lockKey(name); if (!threads.has(k)) threads.set(k, { name, items: [] }); return threads.get(k); };
    const tl = hmsTimeline(chat);
    const clockOf = new Map(tl.map(e => [e.msg.id, e.clock]));
    let clock = null;
    for (const m of chat.slice(-400)) {
        if (clockOf.has(m.id)) clock = clockOf.get(m.id);
        const text = textOf(m.content);
        if (m.role === 'user') {
            let x;
            if ((x = text.match(COMMS_TEXT_RE))) t(x[1].trim()).items.push({ dir: 'out', kind: 'text', text: x[2].trim(), at: clock, id: m.id });
            else if ((x = text.match(COMMS_CALL_RE))) t(x[1].trim()).items.push({ dir: 'out', kind: 'call', text: x[2].trim(), at: clock, id: m.id });
            else if ((x = text.match(COMMS_PAY_RE))) t(x[2].trim()).items.push({ dir: 'out', kind: 'pay', text: `${x[1].trim()}${x[3].trim() ? ' — ' + x[3].trim() : ''}`, at: clock, id: m.id });
            continue;
        }
        if (m.role !== 'assistant') continue;
        const f = findHud(text);
        const body = f ? text.slice(f.bodyEnd) : text;
        const here = [];
        for (const line of body.split('\n')) {
            const x = line.match(COMMS_IN_RE);
            if (x && !/^\[/.test(x[1])) { const it = { dir: 'in', kind: 'text', text: x[2].trim().slice(0, 500), at: clock, id: m.id }; t(x[1].trim()).items.push(it); here.push(it); }
        }
        // what the side-panel block says reached the device: texts, group chats, app notices
        const d = getSwipeData(m);
        if (d && Array.isArray(d.inbox)) for (const x of d.inbox) {
            if (!x || !x.from || !x.text) continue;
            if (here.some(it => relSameWords(it.text, x.text) || it.text.includes(x.text) || x.text.includes(it.text))) continue;
            const th = t(x.from);
            th.kind = x.kind || th.kind || 'person';
            th.items.push({ dir: 'in', kind: x.kind === 'app' ? 'notice' : 'text', text: x.text, at: clock, id: m.id });
        }
    }
    const known = new Set(contacts.map(c => lockKey(c.name)));
    return [...threads.values()].map(th => ({ ...th, kind: th.kind || 'person', known: known.has(lockKey(th.name)), items: th.items.slice(-40) }))
        .sort((a, b) => (b.items.length ? 1 : 0) - (a.items.length ? 1 : 0));
}

function commsRequest(chat, st, userName, cfg) {
    const cc = commsCfg(cfg);
    if (!cc.on) return null;
    const out = {
        json: `"contacts": [{"name": "who", "how": "phone number, mirror link or the like"}]`,
        rules: `"contacts": only when ${userName} got a way to reach someone in this reply (swapped numbers, a paired mirror).`
    };
    // the device's inbox: only when there is a device that can receive messages
    let device = null;
    try { device = cc.k.text ? commsDeviceFor(chat, st, cc) : null; } catch { device = null; }
    if (device) {
        out.json += `, "inbox": [{"from": "who or which app or group", "kind": "person|group|app", "text": "the message, shortened"}]`;
        out.rules += ` "inbox": messages that reached ${userName}'s ${device.name} in this reply (texts, group chats, app or school notices, mail): from whom, and what they say.`;
    }
    return out;
}

function inboxNormalize(list) {
    if (!Array.isArray(list)) return null;
    const out = [];
    for (const x of list) {
        if (!isPlainObject(x)) continue;
        const from = partyText(x.from ?? x.sender ?? x.name, 40), text = partyText(x.text ?? x.message, 300);
        if (!from || !text) continue;
        const kind = ['person', 'group', 'app'].includes(String(x.kind || '').toLowerCase()) ? String(x.kind).toLowerCase() : (/\b(app|system|notice|notification|school|academy|administration|office|bank|news|alert|official)\b/i.test(from) ? 'app' : 'person');
        if (!out.some(o => lockKey(o.from) === lockKey(from) && relSameWords(o.text, text))) out.push({ from, kind, text });
    }
    return out.slice(0, 6);
}

function commsNormalize(list) {
    if (!Array.isArray(list)) return null;
    const out = [];
    for (const c of list) {
        if (!isPlainObject(c) || typeof c.name !== 'string' || !c.name.trim()) continue;
        const name = c.name.replace(/\s+/g, ' ').trim().slice(0, 60);
        if (!out.some(x => lockKey(x.name) === lockKey(name))) out.push({ name, how: partyText(c.how, 60) });
    }
    return out.length ? out : null;
}

/** The note the engine gets when the player's turn is a phone action. */
function commsNote(lastUserText, userName) {
    const t = String(lastUserText || '');
    let x;
    const k = commsCfg().k;
    const common = `${k.text ? 'Received texts appear in the prose as their own lines, exactly "\uD83D\uDCF1 Name: message". ' : ''}It connects only if it can: ${userName} needs a real way to reach them, and they need something that can receive it — a world without phones has no phones. If it cannot reach them, say so plainly in the story without inventing a way.`;
    if ((x = t.match(COMMS_TEXT_RE))) return `[RPG Companion: ${userName} just sent a text message to ${x[1].trim()} on their device.] ${common} If it arrives, ${x[1].trim()} answers when and how they would, or not at all; the scene around ${userName} goes on.`;
    if ((x = t.match(COMMS_CALL_RE))) return `[RPG Companion: ${userName} is reaching ${x[1].trim()} ${k.medium}.] ${common} If it connects and they answer, play it as dialogue; they may not answer.`;
    if ((x = t.match(COMMS_PAY_RE))) return `[RPG Companion: ${userName} is transferring ${x[1].trim()} to ${x[2].trim()}.] Resolve it under the story's own rules; if it goes through, the balance line of the WORLD STATE changes accordingly, and it cannot exceed what ${userName} has.`;
    return null;
}

function hmsCommsPanel(chat, st, cfg) {
    const c = cfg || hmsCfg();
    const cc = commsCfg(c);
    if (!cc.on) return null;
    const tl = hmsTimeline(chat);
    const hud = tl.length ? tl[tl.length - 1].hud : null;
    let contacts = commsContacts(chat, st);
    // A Message spell needs no number, only someone the caster knows: everyone they have met.
    if (cc.kind === 'spell') {
        const rel = hmsRelationsPanel(chat, st, c);
        for (const pp of rel ? rel.people : []) if (!contacts.some(x => lockKey(x.name) === pp.key)) contacts.push({ name: pp.name, how: 'someone you have met', from: 'met' });
    }
    let device = commsDeviceFor(chat, st, cc, hud);
    if (!device && !hud) {
        // Classic chats have no HUD: look for the device in the tracked inventory instead.
        for (const m of relReadings(chat).reverse()) {
            const d = getSwipeData(m);
            const inv = d && d.userStats && d.userStats.inventory ? JSON.stringify(d.userStats.inventory) : '';
            if (!inv) continue;
            for (const x of cc.words) {
                const m = inv.match(new RegExp(`[^"\\[\\],{}:]*\\b${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b[^"\\[\\],{}:]*`, 'i'));
                if (m) { device = { name: m[0].trim(), from: 'inventory' }; break; }   // the item as the inventory writes it
            }
            break;
        }
    }
    const threads = commsThreads(chat, contacts);
    // app and school notices: the newest first, a few
    const notices = threads.filter(t => t.kind === 'app').flatMap(t => t.items.map(it => ({ from: t.name, text: it.text, at: it.at, id: it.id }))).slice(-8).reverse();
    return { kind: cc.kind, title: cc.k.title, icon: cc.k.icon, canText: cc.k.text, canPay: cc.k.pay, device, balance: commsBalance(hud, cc), contacts, threads: threads.filter(t => t.kind !== 'app'), notices,
        canSet: true };
}

async function hmsCommsSend(chatId, p) {
    const st = await getChatState(chatId);
    if (p.op === 'set_device' || p.op === 'clear_device') {
        // the quick fix for a story that gave you a device the HUD never prints: name it here, for this chat
        if (!isPlainObject(st.comms)) st.comms = { contacts: [] };
        const name = p.op === 'set_device' ? String(p.name || '').replace(/\s+/g, ' ').trim().slice(0, 40) : '';
        if (name) st.comms.device = name; else delete st.comms.device;
        await saveChatState(chatId, st);
        setStatus(chatId, 'ok', name ? `Your device in this chat: ${name}.` : 'Your own device for this chat is cleared; the HUD or the world decides again.');
        return;
    }
    if (p.op === 'add_contact' || p.op === 'remove_contact') {
        if (!isPlainObject(st.comms)) st.comms = { contacts: [] };
        if (!Array.isArray(st.comms.contacts)) st.comms.contacts = [];
        const name = String(p.name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
        if (!name) return;
        if (p.op === 'add_contact' && !st.comms.contacts.some(x => lockKey(x.name) === lockKey(name))) st.comms.contacts.push({ name, how: String(p.how || '').slice(0, 60) || null });
        if (p.op === 'remove_contact') st.comms.contacts = st.comms.contacts.filter(x => lockKey(x.name) !== lockKey(name));
        await saveChatState(chatId, st);
        return;
    }
    const chat = await chatApi.getMessages(chatId);
    const panel = hmsCommsPanel(chat, st);
    if (!panel || !panel.device) { setStatus(chatId, 'warning', 'You have nothing to reach anyone with. Get a device in the story, or set one under Settings.'); return; }
    const to = String(p.to || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!to || !panel.contacts.some(x => lockKey(x.name) === lockKey(to))) { setStatus(chatId, 'warning', `You have no way to reach ${to || 'them'} yet.`); return; }
    const body = String(p.text || '').replace(/\s+$/, '').slice(0, 1000);
    let content;
    const k = commsCfg().k;
    if ((p.op === 'text' && !k.text) || (p.op === 'pay' && !k.pay)) { setStatus(chatId, 'info', `A ${k.title.toLowerCase()} cannot do that.`); return; }
    if (p.op === 'text') { if (!body.trim()) return; content = `\uD83D\uDCF1 [Text to ${to}] ${body}`; }
    else if (p.op === 'call') content = `${k.call.replace('NAME', to)}${body.trim() ? ' ' + body : ''}`;
    else if (p.op === 'pay') {
        const amount = String(p.amount || '').replace(/\s+/g, ' ').trim().slice(0, 40);
        if (!amount) return;
        content = `\uD83D\uDCB8 [Transfer ${amount} to ${to}]${body.trim() ? ' ' + body : ''}`;
    } else return;
    if (await chatApi.appendMessage(chatId, { role: 'user', content, metadata: { source: 'rpg_companion_hms' } }, { triggerGeneration: true }) === null) return;   // TZ-1: not added; the test zone said why
    setStatus(chatId, 'ok', p.op === 'call' ? `Calling ${to}\u2026` : p.op === 'pay' ? `Transfer to ${to} sent to the story.` : `Text sent to ${to}. Watch the chat.`);
}

// ───────────────────────────── You, Magic, quests, difficulty ─────────────────────────────

function youCfg(cfg) {
    const c = ((cfg || hmsCfg()).you) || {};
    const curve = String(c.xpCurve || '').split(/[,\s]+/).map(Number).filter(n => Number.isFinite(n) && n > 0);
    return { on: c.enabled !== false, tell: c.tellModel !== false, curve: curve.length ? curve : [100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500, 5500] };
}
function magicCfg(cfg) { return { on: (((cfg || hmsCfg()).magic) || {}).enabled !== false }; }
function questsDetailOn(cfg) { const q = ((cfg || hmsCfg()).quests) || {}; return q.enabled !== false && q.details !== false; }

/** XP and level as the HUD prints them: "XP: 120/300", "Lv 4 · 120/300 XP", "Level: 5", "Overall Lvl: 100". */
function hudXp(hud) {
    if (!hud) return null;
    let cur = null, max = null, level = null;
    for (const l of hud.lines) {
        const t = l.text;
        const a = t.match(/\b(?:XP|EXP|Experience)\s*:?\s*([\d,]+)\s*\/\s*([\d,]+)/i) || t.match(/([\d,]+)\s*\/\s*([\d,]+)\s*(?:XP|EXP)\b/i);
        if (a && cur === null) { cur = Number(a[1].replace(/,/g, '')); max = Number(a[2].replace(/,/g, '')); }
        const lv = t.match(/\b(?:Overall\s+Lvl|Level|Lvl|Lv)\.?\s*:?\s*(\d{1,4})\b/i);
        if (lv && level === null && !/racial|job/i.test(t.slice(0, lv.index))) level = Number(lv[1]);
    }
    return cur === null && level === null ? null : { cur, max, level };
}

function youReadings(chat) {
    const out = [];
    for (const m of relReadings(chat)) { const d = getSwipeData(m); if (d && isPlainObject(d.survival)) out.push({ msgId: m.id, swipeId: m.swipe_id ?? 0, ...d.survival }); }
    return out;
}

/** The XP the kept replies gave (their survival readings), before any hand change. */
function youXpEarned(readings) { return readings.reduce((a, r) => a + (Number(r.xp) || 0), 0); }

function hmsYouPanel(chat, st, cfg, sys) {
    const c = cfg || hmsCfg();
    const yc = youCfg(c);
    if (!yc.on) return null;
    const rs = youReadings(chat);
    const lastWith = (k) => { for (let i = rs.length - 1; i >= 0; i--) if (rs[i][k] !== null && rs[i][k] !== undefined) return rs[i][k]; return null; };
    const hx = sys ? hudXp({ lines: (sys._lines || []) }) : null;
    // QA-3: tracked XP is never below 0 (a hand change, or a swipe that took back a reply's XP, cannot make it negative)
    const adjust = Number(st && st.xpAdjust) || 0;
    const tracked = Math.max(0, youXpEarned(rs) + adjust);
    const lastGain = [...rs].reverse().find(r => Number(r.xp) > 0) || null;
    const xp = { mode: hx && hx.cur !== null ? 'hud' : 'tracked', total: hx && hx.cur !== null ? hx.cur : tracked, max: hx && hx.max ? hx.max : null, level: hx ? hx.level : null, lastGain: lastGain ? { xp: Number(lastGain.xp), why: lastGain.xpWhy || null } : null,
        adjusted: adjust !== 0 };
    if (xp.mode === 'tracked') {
        const passed = yc.curve.filter(t => tracked >= t).length;
        xp.derivedLevel = passed + 1;
        const idx = xp.level ? Math.max(0, xp.level - 1) : passed;
        xp.nextAt = yc.curve[idx] || null;
        xp.prevAt = idx > 0 ? yc.curve[idx - 1] : 0;
        if (xp.level && tracked < xp.prevAt) { xp.nextAt = null; xp.prevAt = 0; }   // the HUD's level and the tracked XP disagree: show the total only (REV-12)
        xp.levelUp = !!(xp.level && xp.nextAt && tracked >= xp.nextAt);
    } else xp.levelUp = !!(xp.max && xp.total >= xp.max);
    const tl = hmsTimeline(chat);
    const si = worldStandardIssue(tl.length ? tl[tl.length - 1].hud : null);
    return { mood: lastWith('mood'), stress: lastWith('stress'), sanity: lastWith('sanity'), xp,
        vitals: sys ? sys.vitals.filter(v => /^(hp|mp|health|mana|stamina|sp)$/i.test(v.label)) : [],
        equipment: sys && sys._lines ? (sys._lines.find(l => /^\s*equipment\s*:/i.test(l.text)) || {}).text || null : null,
        carried: pocketsNow(rs, st, storyChain(chat)), standard: si ? { items: si.items, note: si.note } : null };
}

/** A message that reached a phone is not a thing in your pocket ("pairing notification on phone"). */
function pocketIsMessage(n) {
    const t = String(n || '');
    return /\b(notification|notice|message|texts?|e-?mail|alert|announcement|ping)\b/i.test(t) && /\b(phone|app|device|screen|school|inbox|mail|group chat)\b/i.test(t);
}

/** A "got"/"lost" list from the side-panel block: short names only. */
function pocketList(v) {
    if (!Array.isArray(v)) return [];
    return v.map(x => (typeof x === 'string' ? x : isPlainObject(x) ? x.name || x.item : '')).filter(x => typeof x === 'string' && x.trim())
        .map(x => x.trim().replace(/\s+/g, ' ').slice(0, 60)).slice(0, 8);
}

/**
 * What the player carries that the HUD does not list: everything the story reported handed over,
 * minus what it reported gone, plus and minus the player's own edits. Read from the replies
 * themselves, so a swiped-away reply takes its items with it.
 * `chain` is storyChain(chat): an item you added after a reply (4C, Q87-1b) holds while that reply and swipe are on the shown chain.
 */
function pocketsNow(readings, st, chain = null) {
    const items = new Map();
    const same = (a, b) => a === b || (a.length > 3 && b.length > 3 && (a.includes(b) || b.includes(a)));
    const drop = (name) => { const k = lockKey(name); for (const key of [...items.keys()]) if (same(key, k)) items.delete(key); };
    const pk = st && isPlainObject(st.pockets) ? st.pockets : {};
    // A removal holds from the reply it was made after: if the story hands the thing over again later, it is back.
    const removed = (Array.isArray(pk.removed) ? pk.removed : []).map(x => (typeof x === 'string' ? { key: x, after: null } : x)).filter(x => x && x.key);
    const ids = new Set((readings || []).map(r => r.msgId));
    for (const r of readings || []) {
        for (const n of r.lost || []) drop(n);
        for (const n of r.got || []) { if (pocketIsMessage(n)) continue; const k = lockKey(n); if (![...items.keys()].some(key => same(key, k))) items.set(k, { name: n, from: 'story', msgId: r.msgId }); }
        // H2S-14: a removal belongs to the swipe it was made after, like every hand mark (a removal from before swipes were recorded holds on every swipe)
        for (const x of removed) if (x.after === r.msgId && (!Number.isInteger(x.swipeId) || x.swipeId === r.swipeId)) items.delete(x.key);
    }
    // 4C (Q87-1b): an add made after a reply holds while that reply and swipe are on the shown chain, whatever the replies read; an older entry (a plain name) holds always
    const shown = new Map((Array.isArray(chain) ? chain : []).map(e => [e.msgId, e.swipeId]));
    for (const x of Array.isArray(pk.added) ? pk.added : []) {
        const n = typeof x === 'string' ? x : x && x.name;
        if (typeof n !== 'string' || !n) continue;
        const after = isPlainObject(x) && x.after ? x.after : null;
        if (after && !(shown.has(after) && (!Number.isInteger(x.swipeId) || shown.get(after) === x.swipeId))) continue;
        if (!items.has(lockKey(n))) items.set(lockKey(n), { name: n, from: 'you', ...(after ? { msgId: after } : {}) });
    }
    for (const x of removed) if (!x.after || (!Number.isInteger(x.swipeId) && !ids.has(x.after))) items.delete(x.key);
    return [...items.entries()].map(([key, v]) => ({ key, ...v })).slice(-40);
}

function youReminder(you, userName) {
    if (!you || !you.xp || !you.xp.levelUp || you.xp.mode !== 'tracked') return null;
    return `[RPG Companion: experience] ${userName} has ${you.xp.total} experience — enough for level ${(you.xp.level || you.xp.derivedLevel) + 1} by this story's curve. The engine decides whether and how a level-up happens; do not print this as a HUD line.`;
}

/**
 * The spellbook as the Magic card shows it (4C, C2): each entry with its prov. A story spell came from the story text, first in the
 * reply that named it on the shown chain; a spell seen in a fight, from the reply that fight followed (its `after`). `chain` is
 * storyChain(chat) (the caller's, or read here).
 */
function spellbookView(chat, st, chain = null) {
    const book = st && Array.isArray(st.spellbook) ? st.spellbook.slice(-60) : [];
    if (!book.length) return book;
    const story = Array.isArray(chain) ? chain : storyChain(chat);
    const first = new Map();
    for (const e of story) {
        const sp = e.d && e.d.survival && e.d.survival.spells;
        if (Array.isArray(sp)) for (const n of sp) { const k = lockKey(String(n && n.name || n || '').trim().slice(0, 60)); if (k && !first.has(k)) first.set(k, e.msgId); }
    }
    return book.map(x => {
        const msgId = x && x.from === 'story' ? first.get(lockKey(x.name)) || null : x && typeof x.after === 'string' ? x.after : null;
        return { ...x, prov: provOf('story', null, null, msgId, story) };
    });
}

// T87-1 (P4): the broad words (od, focus, slots, pool, qi, ki, essence; the corruption and integrity meters) count as magic only beside a sure
// sign of it. The sure pool words are the one list of 130 (HMS_MAGIC_POOL_SURE, T89-1); the signed ones are its HMS_MAGIC_POOL_SIGNED.
const hmsLabelRe = (words) => new RegExp('\\b(' + words.join('|') + ')\\b', 'i');
const HMS_POOL_SURE_RE = hmsLabelRe(HMS_MAGIC_POOL_SURE);
const HMS_POOL_SIGNED_RE = hmsLabelRe(HMS_MAGIC_POOL_SIGNED);
const HMS_METER_SURE_RE = /\b(mana|magic)\b/i;
const HMS_METER_SIGNED_RE = /\b(od|corruption|integrity)\b/i;
const HMS_ART_RE = /magic|tradition|spell/i;

/** A sure sign that the world has magic: a sure pool, a sure meter, a magic art, or a known spell (`spellKnown`: the chat's spellbook is not empty). */
function hmsMagicSign(sys, spellKnown = false) {
    return !!spellKnown || sys.vitals.some(v => HMS_POOL_SURE_RE.test(v.label)) || sys.meters.some(m => HMS_METER_SURE_RE.test(m.label)) || sys.abilities.some(g => HMS_ART_RE.test(g.category));
}

/**
 * The parts of a HUD's systems the Magic card shows: its pools, meters, arts and cooldowns. The one rule for "a magic line": the card's and the
 * warning's. `sign` says the world has a sure sign of magic from outside `sys` (a known spell; the warning reads one dropped line alone).
 */
function hmsMagicParts(sys, sign = false) {
    const signed = hmsMagicSign(sys, sign);
    return {
        pools: sys.vitals.filter(v => HMS_POOL_SURE_RE.test(v.label) || (signed && HMS_POOL_SIGNED_RE.test(v.label))),
        meters: sys.meters.filter(m => HMS_METER_SURE_RE.test(m.label) || (signed && HMS_METER_SIGNED_RE.test(m.label))),
        arts: sys.abilities.filter(g => HMS_ART_RE.test(g.category)),
        cooldowns: (sys._lines || []).filter(l => /cooldown|recharg/i.test(l.text)).map(l => l.text.trim()).slice(0, 4)
    };
}

function hmsMagicPanel(chat, st, cfg, sys, chain = null) {
    const c = cfg || hmsCfg();
    if (!magicCfg(c).on || !sys) return null;
    const book = st && Array.isArray(st.spellbook) ? st.spellbook.slice(-60) : [];
    const { pools, meters, arts, cooldowns } = hmsMagicParts(sys, book.length > 0);
    if (!pools.length && !meters.length && !arts.length && !cooldowns.length && !book.length) return null;
    return { pools, meters, arts, cooldowns, spellbook: spellbookView(chat, st, chain) };
}

/**
 * C1, the Magic card's warning: a line of the latest HUD that dropped with no cause the story gave (hudGuard.missing, the lines that end
 * by their own rules already left out) and that the Magic card would show: read as a HUD of that line alone, the card's own readers find
 * a pool, a meter, an art or a cooldown (hmsMagicParts), a power (powersPanel) or a spirit (spiritPanel). Dismiss takes the line out of
 * hudGuard.missing, so the HUD card's guard row drops it too (240 fmWarnDismiss); Restore is hud_restore as today.
 */
function hmsIsMagicLine(chatId, chat, x, sign = false) {
    const hud = parseHud(`### WORLD STATE ###\n${String(x.text || '').replace(/\n/g, ' ')}\n***\n`);
    if (!hud || !hud.lines.length) return false;
    const p = hmsMagicParts(hmsReadSystems(hud), sign);
    if (p.pools.length || p.meters.length || p.arts.length || p.cooldowns.length) return true;
    const pw = hmsCfg().magic && hmsCfg().magic.powers === false ? null : powersPanel(chatId, hud);
    if (pw && pw.items.some(i => i.family !== 'grade' || i.entries.length)) return true;
    return !!spiritPanel(chatId, chat, hud, userNameCache.get(chatId) || null);
}
function hmsMagicWarn(ctx) {
    const g = ctx && ctx.hms && ctx.hms.guard;
    if (!g || !Array.isArray(g.missing) || !magicCfg().on) return [];
    // one line whose check throws is left out alone; the others still warn
    // the line is read alone, so the world's sign of magic (T87-1) comes from the HUD it was dropped from (the reply before, where it still stood:
    // a sign that vanished in the same reply counts), a spell the chat knows, or what the Magic card shows now
    const m = ctx.hms.magic;
    let sign = !!(m && ((m.pools || []).length || (m.meters || []).length || (m.arts || []).length || (m.spellbook || []).length));
    if (!sign) {
        try {
            const latest = latestHudMessage(ctx.chat), pm = latest ? previousHudMsg(ctx.chat, latest.id) : null, prev = pm ? parseHud(textOf(pm.content)) : null;
            sign = !!(prev && hmsMagicSign(hmsReadSystems(prev), Array.isArray(ctx.st && ctx.st.spellbook) && ctx.st.spellbook.length > 0));
        } catch { /* the card's own sign stays */ }
    }
    const magic = (x) => { try { return hmsIsMagicLine(ctx.chatId, ctx.chat, x, sign); } catch (e) { logW(`[RPG Companion HMS] A dropped line could not be read as magic: ${e?.message || e}`); return false; } };
    return g.missing.filter(x => x && typeof x.key === 'string' && magic(x)).map(x => ({ key: x.key, text: String(x.text || ''), carrier: !!x.carrier }));
}
warnList('magic', hmsMagicWarn);

/** Adds spells to the chat's spellbook: from fights, and from what the story reports you learned or cast. */
function spellbookAdd(st, spells, from, after = null) {
    if (!Array.isArray(spells) || !spells.length) return false;
    if (!Array.isArray(st.spellbook)) st.spellbook = [];
    let changed = false;
    for (const sp of spells) {
        const name = String(sp && sp.name || sp || '').trim().slice(0, 60);
        if (!name) continue;
        const k = lockKey(name);
        const have = st.spellbook.find(x => lockKey(x.name) === k);
        if (have) { have.seen = (have.seen || 1) + 1; if (sp.cost && !have.cost) have.cost = String(sp.cost).slice(0, 40); continue; }
        const entry = { name, cost: sp && sp.cost ? String(sp.cost).slice(0, 40) : null, note: sp && sp.note ? String(sp.note).slice(0, 100) : null, from, seen: 1 };
        // L6-1: an entry records the reply it was made after (the newest kept reply when it is added), so the ledger fold (226 spellbook)
        // can place it in chat order. The caller says which (`after`); without it, the reply the running fight follows (st.encounter.anchor,
        // set when the turn-based fight starts). With neither, the entry has no `after` and the fold places it behind everything saved before it.
        const at = after || (st.encounter && st.encounter.anchor && st.encounter.anchor.msgId) || null;
        if (at) entry.after = at;
        st.spellbook.push(entry);
        changed = true;
    }
    if (st.spellbook.length > 120) st.spellbook = st.spellbook.slice(-120);
    return changed;
}

/** A quest's name for matching: no barcode ("#1572188"), quotes, brackets or case. */
function questKey(v) {
    return lockKey(String(v ?? '').replace(/\s*#\d{4,}\b/g, '').replace(/^[\s"'“”‘’\[(]+|[\s"'“”‘’\])]+$/g, '').replace(/\s+/g, ' '));
}

function questNormalize(list) {
    if (!Array.isArray(list)) return null;
    const out = [];
    for (const q of list.slice(0, 12)) {
        if (!isPlainObject(q) || typeof q.name !== 'string' || !q.name.trim()) continue;
        const cat = String(q.category || '').toLowerCase();
        const pr = numOrNull(q.progress);
        out.push({ key: lockKey(q.name), name: q.name.trim().slice(0, 80), objective: partyText(q.objective, 160), progress: pr !== null ? Math.max(0, Math.min(100, Math.round(pr))) : null,
            giver: partyText(q.giver, 60), where: partyText(q.where, 80), deadline: partyText(q.deadline, 60), reward: partyText(q.reward, 100),
            category: ['main', 'side', 'personal', 'party'].includes(cat) ? cat : null });
    }
    return out.length ? out : null;
}

const HMS_COUNT_WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const HMS_DAYS_AHEAD_RE = new RegExp('\\bin\\s+(\\d{1,3}|an?|' + HMS_COUNT_WORDS.join('|') + ')\\s+(day|week)s?\\b(?!\\s+or\\b)', 'i');          // not "in a day or two"
// The months of the Elder Scrolls calendar, which the clock does not place. A number beside one of these names a day.
const HMS_TES_MONTHS = "(?:Morning Star|Sun['’]?s Dawn|First Seed|Rain['’]?s Hand|Second Seed|Mid ?Year|Sun['’]?s Height|Last Seed|Hearthfire|Frostfall|Sun['’]?s Dusk|Evening Star)";
// Wordings that clearly name a day: a weekday, "next week", a number beside one of those months, "6th of <Name>", "6th day of the <Name>",
// "the 6th" on its own. A number and a capitalised word ("2 Guards") names none.
const HMS_DAY_NAMED_RE = new RegExp('\\b(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|morndas|tirdas|middas|turdas|fredas|loredas|sundas|next\\s+(?:day|week|month))\\b'
    + '|\\b\\d{1,2}(?:st|nd|rd|th)?\\s+' + HMS_TES_MONTHS + '\\b|\\b' + HMS_TES_MONTHS + '\\s+\\d{1,2}\\b', 'i');
const HMS_ORDINAL_DAY_RE = /\b\d{1,2}(?:st|nd|rd|th)\s+(?:day\s+of\s+(?:the\s+)?|of\s+)\p{Lu}|(?:^|,|\b(?:the|on|by|The|On|By))\s*\d{1,2}(?:st|nd|rd|th)(?=\s*(?:,|$))/u;

/** How many days ahead a relative wording points ("tomorrow", "in 3 days", "in a week"); null when it has none. */
function hmsDaysAhead(t) {
    if (/\btomorrow\b/i.test(t)) return /\bday\s+after\s+tomorrow\b/i.test(t) ? 2 : 1;
    const m = t.match(HMS_DAYS_AHEAD_RE);
    if (!m) return null;
    const word = m[1].toLowerCase();
    const n = /^\d/.test(word) ? Number(word) : /^an?$/.test(word) ? 1 : HMS_COUNT_WORDS.indexOf(word) + 1;
    return n * (m[2].toLowerCase() === 'week' ? 7 : 1);
}

/** A day written without a year: its first occurrence from 90 days before \`now\` on (the 90 days simReplies gives a clock without a year). */
function hmsInStoryYear(minutes, now) {
    if (now >= 0 && now < 365 * 1440) return minutes;          // a "Day N" clock or a bare time: there is no year to take
    const day = new Date(minutes * 60000), year = new Date(now * 60000).getUTCFullYear();
    const inYear = (y) => Date.UTC(y, day.getUTCMonth(), day.getUTCDate(), day.getUTCHours(), day.getUTCMinutes()) / 60000;
    return [year - 1, year, year + 1].map(inYear).find(m => m >= now - 90 * 1440);
}

/**
 * An in-world time written freely ("Day 5, 18:00", "May 15, 00:00", "tomorrow, 18:00", "18:00") as HUD-clock minutes, read from \`now\`.
 * Null when there is no time to read, and when the text names a day the clock cannot place ("6th of Last Seed, 20:00").
 */
function hmsParseWhen(text, now) {
    if (!text) return null;
    const t = String(text);
    const c = hmsClock({ lines: [{ text: t.replace(/,(?!\d{3}(?!\d))/, ' |') }] });       // not the comma of "Day 2,210"
    const known = now !== null && now !== undefined;
    if (c && c.dated) return c.yearKnown || !known ? c.minutes : hmsInStoryYear(c.minutes, now);
    const d = c ? null : hudDay(t, /\bDay\s*(\d{1,3}(?:,\d{3})+(?!\d)|\d+)/i);
    if (d) return (Number(d) - 1) * 1440 + 23 * 60 + 59;
    if (!known) return null;
    const ahead = hmsDaysAhead(t);
    if (ahead !== null) return (Math.floor(now / 1440) + ahead) * 1440 + (c ? c.minutes : 23 * 60 + 59);
    if (!c || HMS_DAY_NAMED_RE.test(t) || HMS_ORDINAL_DAY_RE.test(t)) return null;
    let m = Math.floor(now / 1440) * 1440 + c.minutes;
    if (m < now) m += 1440;
    return m;
}

/** The latest quest details, each with the HUD clock of the reply that gave them: "08:40" said at 08:20 is that morning. */
function questDetailsLatest(chat) {
    for (const m of relReadings(chat).reverse()) {
        const d = getSwipeData(m);
        if (d && Array.isArray(d.quests) && d.quests.length) { const at = chapterMark(m).minutes; return d.quests.map(q => ({ ...q, readAt: Number.isFinite(at) ? at : null })); }
    }
    return [];
}

const DIFFICULTY = {
    story: { label: 'Story', text: 'Difficulty: story. Lean the odds toward the protagonist: setbacks sting but rarely cripple, and a defeat means being driven off, captured or saved at the last moment — never death.', hp: 0.7, ac: -2, hit: -2, flee: 3 },
    normal: { label: 'Normal', text: 'Difficulty: normal. Fair odds. A defeat has real, lasting consequences; death is possible but rare.', hp: 1, ac: 0, hit: 0, flee: 0 },
    hard: { label: 'Hard', text: 'Difficulty: hard. The odds favour the enemy; mistakes are punished, and a defeat can mean serious lasting injury or death.', hp: 1.25, ac: 1, hit: 1, flee: -2 },
    hardcore: { label: 'Hardcore', text: 'Difficulty: hardcore. No mercy. Enemies fight to win, one bad exchange can decide the fight, and a defeat is death.', hp: 1.5, ac: 2, hit: 2, flee: -4 }
};
function difficulty() { const d = (settings.encounterSettings || {}).difficulty; return DIFFICULTY[d] ? d : 'normal'; }

/** Scales enemies once, at the start of a D&D fight. */
function dndScaleEnemies(enemies) {
    const d = DIFFICULTY[difficulty()];
    if (d.hp === 1 && !d.ac && !d.hit) return enemies;
    for (const e of enemies) {
        e.maxHp = Math.max(1, Math.round(e.maxHp * d.hp)); e.hp = Math.min(e.maxHp, Math.max(1, Math.round(e.hp * d.hp)));
        e.ac = Math.max(5, e.ac + d.ac);
        for (const a of e.attacks || []) a.toHit += d.hit;
        for (const sp of e.spells || []) { if (sp.attack !== null) sp.attack += d.hit; if (sp.dc !== null) sp.dc += d.hit; }
    }
    return enemies;
}

// ── the bug report ──
// T99-1: without the tick for chat text the report holds no text of the story, and Ask Perch is sent exactly that report (216 perchReport).

/** A piece of the story as a report may carry it: without the side-panel block while hidden events are on or a chat has a rival, cleaned first, cut after. */
function diagQuote(text, max) { return (hiddenOn() || rivalKept() ? hiddenBlockless(text) : String(text)).slice(0, max); }

/** HUD labels and module tags the extension knows: they name a kind of line, not the story. The player's own lists count too. */
const DIAG_HUD_LABELS = 'abilities, adventurer, affliction, age, arc, armor, at, audience, banner, birth, blessing, blessings, bloodstain, bonfire, bounties, bounty, casting method, classes, cohort, condition, conditions, contracts, covenant, curse, date, day, deaths, decree, demon eye, dragon souls, equipment, estus flask, exam, exp, extra spells, factions, form, game mode, gamemode, gender, gear, gold, hollowing, house, house points, household, hp, humanity, injuries, inventory, items, karma, kills, languages, level, location, lv, magic, magic school, mana capacity, martial style, memory, mode, money, now playing, oaa, origin, party, perk, perks, private points, protection point, quest, quests, race, racial lvl, reckoning, resets, role, route, save, save point, default save point, screen star, shout, shouts, skills, soul, spirit affinity, standing stone, standings, stats, studies, super-tier slots, surveillance, system, temperature, term, time, touki, wand, weapon, weapons, weather, weissnacht, witch\'s scent, worker, world item, year';
const DIAG_HUD_TAGS = 'adventurer, armor, authority, blessing, blessings, casting method, contract, contracts, curse, d&d character sheet, demon eye, divine protection, event, hitogami, letter, magic, magic school, main quest, mental council, note, quest, reel, school database, side quest, spirit contract, status, the godmother, warning, world item';
/** A HUD word without the marks a bot puts in front of it, in small letters. */
const diagHudWord = (w) => String(w || '').replace(/^[^\p{L}\p{N}]+/u, '').trim().toLowerCase();

/** A HUD line in a report without the tick: its label or module tag when the extension knows it, else only its kind. */
function diagHudKey(line) {
    if (line.kind === 'location') return 'location';
    const hs = isPlainObject(settings.hmsSystems) ? settings.hmsSystems : {};
    const own = [hs.vitals?.pools, hs.vitals?.healthPools, hs.vitals?.invertedMeters, hs.body?.conditionFields, hs.abilities?.attributes,
        hs.quests?.labels, hs.carriers, hs.selfClearing, hs.comms?.balanceLabels].flatMap(v => String(v || '').split(',')).map(w => w.trim());
    if (line.kind === 'module') {
        const tag = diagHudWord(String(line.tag || '').split(/[:|]/)[0]);
        const known = DIAG_HUD_TAGS.split(', ').includes(tag) || own.some(w => /^\[.+\]$/.test(w) && diagHudWord(w.slice(1, -1)) === tag);
        return known ? `module:${tag.toUpperCase()}` : 'module';
    }
    const key = diagHudWord(String(line.key).split('#')[0]);
    if (DIAG_HUD_LABELS.split(', ').includes(key) || own.some(w => diagHudWord(w) === key)) return key;
    return line.fields?.[0]?.label ? 'field' : 'line';
}

/** An error inside a report: whole, but for what a JSON error quotes. */
const diagError = (e) => jsonErrSafe(e?.message || e);

/** What the player asked Perch and what he answered, as the panel hands it back for the report ("Make a bug report"). An answer given
 *  with the latest reply before him can quote it: without the tick it is left out, with the tick it is cleaned as the last reply is
 *  (Q99-12). A question asked in another chat than the report's is marked; no chat is named. */
function diagAsked(asked, chatId, includeReply) {
    if (!isPlainObject(asked)) return undefined;
    const a = String(asked.a || '');
    return { q: String(asked.q || '').slice(0, 1000),
        a: includeReply ? diagQuote(a, 6000) : asked.withReply ? `(left out: Perch had the latest reply before him; ${a.length} characters)` : a.slice(0, 6000),
        verdict: ['intended', 'bug', 'unsure'].includes(asked.verdict) ? asked.verdict : 'unsure',
        ...((asked.chat || null) !== (chatId || null) ? { otherChat: true } : {}) };
}

async function hmsDiagnostics(chatId, includeReply, asked = null) {
    const chat = chatId ? await chatApi.getMessages(chatId) : [];
    if (chatId) await getChatState(chatId);          // diagQuote asks the states in memory
    const hms = chatId ? isHmsChat(chatId, null, chat) : false;
    const hudMsg = [...chat].reverse().find(m => m.role === 'assistant');
    const hud = hudMsg ? parseHud(textOf(hudMsg.content)) : null;
    const trim = (v) => typeof v === 'string' ? (v.length > 160 ? `(${v.length} chars)` : v) : v;
    const slim = JSON.parse(JSON.stringify(settings, (k, v) => (/^custom.*Prompt$/.test(k) && typeof v === 'string' ? `(custom, ${v.length} chars)` : k === 'npcAvatars' ? '(portraits)' : trim(v))));
    return {
        extension: 'rpg_companion_hms', version: RPGC_VERSION, at: new Date().toISOString(),
        asked: diagAsked(asked, chatId, includeReply),
        chat: { hmsDetected: hms, testZone: chatId === SANDBOX_ID, messages: chat.length, lastReplyHasHud: !!hud, hudLines: hud ? hud.lines.length : 0,
            hudKeys: hud ? hud.lines.map(includeReply ? (l => l.key) : diagHudKey).slice(0, 40) : [], lastReplyHasRawBlock: !!(hudMsg && /<rpg_companion>/i.test(textOf(hudMsg.content))),
            lastReplyReasoningHasHud: !!(hudMsg && hudMsg.extra && typeof hudMsg.extra.reasoning === 'string' && HUD_HEAD_RE.test(hudMsg.extra.reasoning)) },
        lastInjection: lastInjection.get(chatId) || null,
        features: await (async () => {
            if (!chatId) return null;
            try {
                const st = await getChatState(chatId);
                const w = worldPanel(chatId, chat, st);
                const ch = isPlainObject(st.chapters) ? st.chapters : null;
                const byKind = {};
                if (ch) for (const c of ch.list) byKind[c.kind] = (byKind[c.kind] || 0) + 1;
                return {
                    world: w ? { id: w.id, blocks: w.blocks, dndSheet: !!w.dndSheet } : null,
                    chapters: ch ? { total: ch.list.length, byKind, summarised: ch.list.filter(c => c.summary).length, open: Object.keys(ch.open || {}), knowledge: ch.knowledge.length } : null,
                    immersive: st.immersive ? { active: !!st.immersive.active, round: st.immersive.round || 0, combatants: (st.immersive.combatants || []).length, outcome: st.immersive.outcome || null } : null,
                    encounter: st.encounter ? { system: st.encounter.system || null, phase: st.encounter.phase || null, active: !!st.encounter.active } : null,
                    dnd: { enabled: !(settings.dnd && settings.dnd.enabled === false), ownSheet: !!st.dnd },
                    lore: { watching: loreWatching, pool: (lorePool.get(chatId) || { entries: [] }).entries.length, booksDenied: loreBooksDenied },
                    memoriesDenied,
                    characters: (() => { try { const c = charPanel(chatId, chat, st); return c ? { cards: c.cards, profiles: c.profiles, need: c.need.length, cfg: c.cfg } : { cards: 0, profiles: 0 }; } catch (e) { return { error: diagError(e) }; } })(),
                    spells: (() => { try { const c = spellCatalog(chatId); return { on: spellCfg().on, listed: c ? c.spells.length : 0, studying: !!(isPlainObject(st.spells) && st.spells.study) }; } catch (e) { return { error: diagError(e) }; } })(),
                    gates: (() => { try { const g = gatePanel(chatId, chat, st); return g ? { on: true, cfg: g.cfg, cards: g.cards, moved: g.people.filter(x => x.moved).length, waiting: g.pending, undone: g.undone, where: g.people.map(x => includeReply ? `${x.name}: ${x.cur.id}` : x.cur.id).slice(0, 40) } : { on: false }; } catch (e) { return { error: diagError(e) }; } })(),
                    living: livingDiag(livingCtx({ chatId, chat, st, userName: userNameCache.get(chatId) || null })),
                    minds: (() => { try { if (!simWanted()) return { on: false }; const f = simFold(chat, st, {}); return { on: true, cfg: simCfg(), minds: f.minds.size, pairs: f.pairs.size, agendas: f.agendas.size, knows: f.knows.size, planted: f.chekhov.filter(b => b.status === 'live' && !hiddenSecret(b)).length, replies: f.rep.all.length, undone: f.undone, reportedInLast: !!(f.latest && Array.isArray(f.latest.d.minds)) }; } catch (e) { return { error: diagError(e) }; } })()
                };
            } catch (e) { return { error: diagError(e) }; }
        })(),
        recentProblems: diagLog.slice(-40).map(({ said, ...p }) => includeReply && said ? { ...p, said: diagQuote(said, 300) } : p),
        settings: slim,
        lastReply: includeReply && hudMsg ? diagQuote(textOf(hudMsg.content), 3000) : undefined
    };
}
const lastInjection = new Map();

// ── What the extension adds to each reply, measured while it is built (about 4 characters a token) ──
// Every part is noted where it is made: the request, the context message, the preset's slots, and what the
// model writes back in the hidden block. One generation's parts arrive within seconds of each other; a part
// more than 20 s after the last one starts a new reading.
const costLog = new Map();   // chatId → { at, parts: [{ key, name, tokens, where }], out, outAt }
const COST_WHERE = { request: 'added to the prompt', context: 'added to the prompt', slot: 'in the preset\u2019s slot', out: 'written by the model', before: 'before the chat' };
function costTokens(text) { return Math.round(String(text || '').length / 4); }
function costPart(chatId, key, name, text, where = 'context', tokens = null) {
    if (!chatId || chatId === SANDBOX_ID) return;
    const now = Date.now();
    let c = costLog.get(chatId);
    if (!c || now - c.at > 20000) { c = { at: now, parts: [], out: c ? c.out : null, outAt: c ? c.outAt : 0 }; costLog.set(chatId, c); }
    c.at = now;
    const t = tokens === null ? costTokens(text) : Math.max(0, Math.round(Number(tokens) || 0));
    const i = c.parts.findIndex(x => x.key === key);
    if (!t) { if (i >= 0) c.parts.splice(i, 1); return; }
    const row = { key, name, tokens: t, where };
    if (i >= 0) c.parts[i] = row; else c.parts.push(row);
    while (costLog.size > LORE_POOL_MAX_CHATS) costLog.delete(costLog.keys().next().value);
}
function costOut(chatId, text) {
    if (!chatId || chatId === SANDBOX_ID) return;
    const m = String(text || '').match(/<rpg_companion>[\s\S]*?<\/rpg_companion>/i);
    let c = costLog.get(chatId);
    if (!c) { c = { at: 0, parts: [], out: null, outAt: 0 }; costLog.set(chatId, c); }
    c.out = m ? costTokens(m[0]) : 0;
    c.outAt = Date.now();
}
/** Keep the last reading with the chat, so the chip still shows it after a reload (it said "~?" until the next reply). */
async function costKeep(chatId) {
    const c = costLog.get(chatId);
    if (!chatId || chatId === SANDBOX_ID || !c || (!c.parts.length && c.out === null)) return;
    const st = await getChatState(chatId);
    st.costLast = { at: c.at || c.outAt, parts: c.parts.slice(0, 30).map(x => ({ key: x.key, name: x.name, tokens: x.tokens, where: x.where })), out: c.out };
    await saveChatState(chatId, st);
}
/** For the panel: the parts of the last reply, what they add up to, and the side calls that cost only when used. */
function costView(chatId, st = null) {
    let c = costLog.get(chatId), kept = false;
    if ((!c || (!c.parts.length && c.out === null)) && st && isPlainObject(st.costLast) && Array.isArray(st.costLast.parts)) { c = st.costLast; kept = true; }
    if (!c || (!c.parts.length && c.out === null)) return null;
    const parts = c.parts.filter(x => x && Number.isFinite(x.tokens)).map(x => ({ ...x, whereText: COST_WHERE[x.where] || x.where }));
    const input = parts.reduce((a, x) => a + x.tokens, 0);
    return { at: c.at || c.outAt, kept, parts, input, out: c.out ?? null, total: input + (c.out || 0),
        separate: genMode(chatId) === 'separate',
        side: ['A fight round: one call each (the fight window and the immersive fight).', 'The OOC guide: one call per question.',
            'A chapter summary: one call when a chapter closes.', 'A forgotten side-panel block: one quick call to fetch it.',
            'The Character Forge: one call per card.', 'Ask Perch: one call per question.'] };
}

async function updateGuard(chatId, chat, msg, mutate) {
    // T77-1: changed in the record stored now, so keys written since `msg` was read stay
    // T85-1: changed as the panel shows it: a guard measured again since it was saved (H2J-3) is stored with the reply it was measured against
    await swipeRecordWrite(chatId, msg, (data) => {
        const now = hmsGuardNow(chat, msg, data);
        const g = now || { missing: [], restored: [], noHud: false, swapped: false };
        mutate(g);
        return { ...(data || {}), hudGuard: g, ...(now && typeof data.guardOf === 'string' ? { guardOf: guardKey(previousHudMsg(chat, msg.id)) } : {}) };
    });
}

async function hmsRestore(chatId, keys) {
    const chat = await chatApi.getMessages(chatId);
    const msg = latestHudMessage(chat);
    if (!msg) return;
    const g = hmsGuardNow(chat, msg);             // T85-1: the lines the row shows, measured again when the reply before changed
    if (!g || !g.missing) return;
    const wanted = g.missing.filter(x => !keys || keys.includes(x.key));
    if (!wanted.length) return;
    const content = textOf(msg.content);
    const r = rewriteHud(content, items => {
        let changed = false;
        for (const w of wanted) if (insertHudItem(items, w)) changed = true;
        return changed;
    });
    if (r.changed) {
        await chatApi.updateMessage(chatId, msg.id, { content: r.content });
        msg.content = r.content;
    }
    await updateGuard(chatId, chat, msg, gg => { gg.missing = (gg.missing || []).filter(x => !wanted.some(w => w.key === x.key)); });
    setStatus(chatId, 'ok', `Restored ${wanted.length} HUD line${wanted.length === 1 ? '' : 's'} in the saved reply.`);
}

/**
 * The World State card's "Edit the HUD" (task 106): lines of the newest reply's HUD changed, removed or added by the player. The reply's own
 * text is what changes, so the story and every card read it as if the bot had written it. `p`: messageId (the reply the player had open),
 * set [{ key, was, text }], remove [{ key, was }], add [text]. All of it or nothing: returns null when done, or why nothing was changed.
 */
async function hmsEditHud(chatId, p) {
    if (isGenerating(chatId)) return 'A reply is being written. Wait until it is done, then save again.';      // it would be saved over the edit
    const chat = await chatApi.getMessages(chatId);
    const msg = latestHudMessage(chat);
    if (!msg || msg.id !== p.messageId) return 'A newer reply came in, so the HUD you edited is not the newest one. Nothing was changed.';
    const list = (v) => (Array.isArray(v) ? v.slice(0, 80) : []), obj = (v) => list(v).filter(x => isPlainObject(x) && typeof x.key === 'string');
    const clean = (v) => String(v ?? '').replace(/\s*[\r\n]+\s*/g, ' ').trim();
    const set = obj(p.set), remove = obj(p.remove), add = list(p.add).map(clean).filter(Boolean);
    const gone = [], renamed = [], want = [];           // keys that leave the HUD; [old key, new text]; every line as it must read back
    let why = null, lines = 0;
    const r = rewriteHud(textOf(msg.content), items => {
        const at = (x) => items.findIndex(i => !i.block && i.key === x.key && hudLinesEqual(i.text, x.was));
        for (const x of [...set, ...remove]) if (at(x) < 0) { why = 'The HUD changed while you were editing it, so nothing was saved. Press Cancel and open the edit again.'; return false; }
        for (const x of set) {
            const it = items[at(x)], text = clean(x.text);
            if (!text) { why = 'An empty line cannot be saved. Use Remove to take a line out.'; return false; }
            it.next = it.text.match(/^\s*/)[0] + text;
        }
        for (const x of remove) { items.splice(at(x), 1); gone.push(x.key); }
        for (const it of items) if (it.next !== undefined) { renamed.push([it.key, it.next]); want.push(it.next); it.text = it.next; it.key = classifyHudLine(it.next).key; }
        for (const text of add) {
            const l = classifyHudLine(text);
            if (!insertHudItem(items, { key: l.key, text, kind: l.kind, after: null })) { why = `The HUD already has a line "${l.key.replace(/^module:/, '')}". Change that one instead.`; return false; }
            want.push(text);
        }
        lines = items.length;
        return set.length + remove.length + add.length > 0;
    });
    if (why) return why;
    if (!r.changed) return r.hud && r.hud.find.fromHtml ? 'This HUD was written in HTML, so its lines cannot be changed here.' : 'Nothing was changed.';
    // a line that opens a block or closes the HUD ("***", "───") would swallow the lines after it: read back before it is written
    if (!r.hud || r.hud.lines.length !== lines || !want.every(t => r.hud.lines.some(l => !l.block && hudLinesEqual(l.text, t)))) return 'One of those lines would break the HUD (it reads as a divider or a heading). Nothing was changed.';
    await chatApi.updateMessage(chatId, msg.id, { content: r.content });
    msg.content = r.content;
    // a pin follows its line: the new words are what is carried forward, and a removed line is no longer pinned
    const st = await getChatState(chatId), pins = isPlainObject(st.pins) ? st.pins : {};
    const pinOf = (key) => Object.keys(pins).find(k => k === key || hudLabelKey(k) === key);
    let pinned = false;
    for (const key of gone) { const k = pinOf(key); if (k) { delete pins[k]; pinned = true; } }
    for (const [key, text] of renamed) {
        const k = pinOf(key), l = r.hud.lines.find(x => hudLinesEqual(x.text, text));
        if (k && l) { const pin = pins[k]; delete pins[k]; pins[l.key] = { ...pin, text: l.text, kind: l.kind }; pinned = true; }
    }
    if (pinned) await saveChatState(chatId, st);
    // taken out on purpose: the dropped-lines guard does not ask for it back
    const now = new Set(r.hud.lines.map(l => l.key));
    const left = [...gone, ...renamed.map(([key]) => key)].filter(k => !now.has(k));
    if (left.length) await updateGuard(chatId, chat, msg, g => guardDismiss(g, left));
    return null;
}

async function hmsInsertLastHud(chatId) {
    const chat = await chatApi.getMessages(chatId);
    const msg = latestHudMessage(chat);
    if (!msg) return;
    const content = textOf(msg.content);
    if (parseHud(content)) return;
    const prevHud = previousHudFor(chat, msg.id);
    if (!prevHud) {
        setStatus(chatId, 'info', 'There is no earlier HUD to put back.');
        return;
    }
    const next = hudToBlock(prevHud) + '\n\n' + content.replace(/^\s+/, '');
    await chatApi.updateMessage(chatId, msg.id, { content: next });
    msg.content = next;
    await updateGuard(chatId, chat, msg, gg => { gg.noHud = false; });
    setStatus(chatId, 'ok', 'The last HUD was put back at the top of the reply. Update any values the reply changed.');
}

async function hmsTogglePin(chatId, key) {
    const st = await getChatState(chatId);
    st.pins = isPlainObject(st.pins) ? st.pins : {};
    // a pin saved under an older key ("❤ hp") is the same pin as the line's key now ("hp")
    for (const k of Object.keys(st.pins)) if (k !== key && !st.pins[key] && hudLabelKey(k) === key) { st.pins[key] = st.pins[k]; delete st.pins[k]; }
    if (st.pins[key]) {
        delete st.pins[key];
    } else {
        const chat = await chatApi.getMessages(chatId);
        const msg = latestHudMessage(chat);
        const hud = msg ? parseHud(textOf(msg.content)) : null;
        const idx = hud ? hud.lines.findIndex(l => l.key === key) : -1;
        if (idx < 0) return;
        const line = hud.lines[idx];
        st.pins[key] = { text: line.text, kind: line.kind, after: idx > 0 ? hud.lines[idx - 1].key : null };
    }
    await saveChatState(chatId, st);
}

const WORLD_MOVES_MARK = '\u27F3 The world moves.';

async function hmsWorldMoves(chatId) {
    const text = (settings.customWorldMovesPrompt || '').trim() || DEFAULT_WORLD_MOVES_PROMPT;
    // The chat shows only a short marker; the full nudge is added to that one generation's prompt.
    void text;
    if (await chatApi.appendMessage(chatId, { role: 'user', content: WORLD_MOVES_MARK, metadata: { source: 'rpg_companion_hms' } }, { triggerGeneration: true }) === null) return;   // TZ-1: not added; the test zone said why
    setStatus(chatId, 'ok', 'The world is moving. Watch the chat.');
}

function pinsReminder(st) {
    const pins = Object.values(st.pins || {}).filter(p => p && p.text);
    if (!pins.length) return null;
    return '[RPG Companion: pinned HUD lines]\nThe player pinned these WORLD STATE lines. Carry each one forward exactly as written, in its usual place in the HUD:\n' + pins.map(p => p.text).join('\n');
}

// ═════════════════════════════ END HMS EDITION ═════════════════════════════

// Separate mode for HMS chats: only the companion block comes from an extra call. null when the request names no key: no call is made.
async function hmsCompanionCall(chatId, chat, target, committed, locks) {
    const userName = await getUserName(chatId);
    const cst = await getChatState(chatId);
    // Q89-1: the side-panel rules are the same every call, so they open the system message (P2.2: the message starts with their head line;
    // a prompt cache keeps them), ahead of the lore and memory of this reply; the last message is only this reply's request
    const req = buildCompanionInstruction(committed, userName, locks, immStView(cst, target.id), chat, true, { excludeId: target.id, split: true });
    if (!req.turn) return null;
    const depth = Math.max(1, Number(settings.updateDepth) || 4);
    const targetIdx = chat.findIndex(m => m.id === target.id);
    const history = chat.slice(0, targetIdx + 1).filter(m => m.role !== 'system' && (m.extra?.hidden !== true || m.id === target.id)).slice(-depth);
    // Who is present, what they are and how they relate all live in their lorebook entries.
    const compHud = isHmsChat(chatId, null, chat) ? parseHud(textOf(latestHudMessage(chat)?.content)) : null;
    const compScene = compHud ? (compHud.lines || []).map(l => l.text).join('\n') : '';
    const compLore = loreCfg().inTracker ? await buildLoreBlock(chatId, { chat, sceneText: compScene, where: 'companion block' }) : '';
    const compMem = memCfg().inTracker ? await buildMemoryBlock(chatId, { queryText: compScene, where: 'companion block' }) : '';
    const msgs = [{ role: 'system', content: req.rules + '\n\nYou read a roleplay and report who is present in the latest scene, for the player\'s side panel. You reply with the requested data block only.\n\n' + compLore + compMem }];
    for (const m of history) msgs.push({ role: m.role === 'user' ? 'user' : 'assistant', content: stripCompanion(textOf(m.content)) });
    msgs.push({ role: 'user', content: req.turn });
    const request = { messages: msgs, ...userOpt() };
    if (!settings.trackerThinking) request.reasoning = { source: 'off' };
    const timeoutMs = Math.max(20, Number(settings.trackerTimeoutSec) || 180) * 1000;
    const res = await quietCall(request, timeoutMs, typeof chatId !== 'undefined' ? chatId : null);
    const comp = parseCompanion(res?.content || '', partyRoster(cst), cst, immActive(cst) ? cst.immersive : null, (reply) => relKnow(chat, cst, target.id, reply),
        (obj) => livingScrub(obj, livingCtx({ chatId, chat, st: cst, excludeId: target.id })));
    if (comp.found && comp.characters) enforceLocks(comp, committed, locks);
    comp.studyAsked = req.study;
    return comp;
}

function narrationLine(ns, what) {
    if (ns.tense === 'story') return `For the ${what}, match the story's established narration exactly: the same person, tense and voice as the recent messages.\n`;
    return `For the ${what}, write it with intent in ${ns.tense} tense ${ns.person}-person ${ns.narration} from ${ns.pov}'s point of view.\n`;
}

