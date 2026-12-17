// ───────────────────────────── New game: the bot's catalog and start handler ─────────────────────────────
// Every HMS bot opens on a catalog: its greeting swipes. Page 1 is the hub (how to start, the
// `X_Start_Handler` line that must come first), one page is the Canvas (an almost empty page the
// command is typed under), and the rest list commands: starts ("Start at Arc 3"), modifiers that
// stack onto a start ("Hell Mode", "Start with Echidna"), and whole worked examples. The builder reads
// those pages as they are, so a new page or a new bot needs nothing here. The command it builds goes
// in from the Canvas, which is what the hub asks for.

const CATALOG_SKIP_RE = /^(?:message\s*#?\d|page\s*\d|reference only|wrong|correct|swipe right|discord|https?:)/i;
const CATALOG_START_RE = /^(?:start\b|serve\b|partner with\b|cultist of\b|wh?daaa\b|sandbox\b|play as\b|start\s+d&d|resume\b)/i;
const CATALOG_MOD_PAGE_RE = /\b(?:are|is)\s+(?:a\s+)?\*{0,2}MODIFIERS?\*{0,2}[^\n]{0,60}\b(?:not|NOT)\b|NOT standalone|not a standalone|MODIFIER,\s*not a standalone|must combine|You must specify \*\*WHERE\*\*/i;
const CATALOG_EXAMPLE_RE = /EXAMPLE|QUICK START|COMBINATION|HOW TO START|CLEAN START/i;

/** The greeting with the catalog: the first assistant message that carries several swipes. */
function catalogMessage(chat) {
    if ((chat || []).some(m => m.role === 'user')) return null;      // the game has begun: no builder
    return (chat || []).find(m => m.role === 'assistant' && Array.isArray(m.swipes) && m.swipes.length >= 3) || null;
}

function catalogPlain(s) {
    return String(s || '').replace(/\*\*|__|~~/g, '').replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, '$1$2').replace(/^\s*[>#]+\s*/, '').replace(/\s+/g, ' ').trim();
}

/** One page: its title, what it is, and the commands on it. */
function catalogParsePage(text, index) {
    const t = String(text || '');
    const plainAll = t.replace(/```[\s\S]*?```/g, ' ');
    const lines = t.split('\n');
    let title = '';
    for (const l of lines) { const m = l.match(/^\s*#{1,4}\s+(.+?)\s*$/); if (m) { title = catalogPlain(m[1]).replace(/^[^\p{L}\p{N}]+/u, '').replace(/^CATALOG:\s*/i, '').replace(/\s*\((?:v[\d.]+[^)]*|reference only[^)]*)\)\s*$/i, '').trim(); break; } }
    const handler = (t.match(/\b([A-Za-z][\w]*_Start_Handler)\b/i) || [])[1] || null;       // MUSHOKU_TENSEI_START_HANDLER too
    const continuer = (t.match(/\b([A-Za-z][\w]*_Start_Continuer)\b/i) || [])[1] || null;
    const page = { index, title: title || `Page ${index + 1}`, canvas: t.trim().length < 40, hub: false, handler, continuer, modifiers: CATALOG_MOD_PAGE_RE.test(plainAll), items: [], note: '' };
    page.hub = !!handler && /HOW TO (?:PLAY|BEGIN)|CATALOG PAGES|THE CATALOG|STARTING A NEW GAME/i.test(t);
    if (page.canvas || page.hub) return page;
    // the page's own one-line purpose, for the tab
    const intro = lines.map(l => l.trim()).find(l => l && !/^[#>*-]|^\(|^---|^\*\*\(/.test(l) && l.length > 30);
    page.note = intro ? catalogPlain(intro).slice(0, 200) : '';
    let section = '', label = '', labelAt = -9, inFence = false, exampleSection = false;
    const seen = new Set();
    for (let i = 0; i < lines.length; i++) {
        const raw = lines[i];
        if (/^\s*```/.test(raw)) {
            // a fenced example is one whole command
            if (!inFence) {
                const body = [];
                let j = i + 1;
                for (; j < lines.length && !/^\s*```/.test(lines[j]); j++) body.push(lines[j]);
                const cmd = body.filter(x => x.trim() && !/_Start_(?:Handler|Continuer)\b/i.test(x)).join(' ').replace(/\s+/g, ' ').trim();
                if (cmd && cmd.length < 260 && /^(?:start|serve|partner|play|sandbox|wh?daaa|cultist)/i.test(cmd) && !seen.has(cmd.toLowerCase())) {
                    seen.add(cmd.toLowerCase());
                    page.items.push({ kind: 'example', cmd, label: section || 'Example', desc: '', section: section || 'Examples' });
                }
                i = j;
                continue;
            }
        }
        const h = raw.match(/^\s*#{2,5}\s+(.+?)\s*$/);
        if (h) { section = catalogPlain(h[1]).replace(/^[\d.]+\s*/, '').replace(/^[^\p{L}\p{N}]+/u, '').trim(); exampleSection = CATALOG_EXAMPLE_RE.test(section); label = ''; continue; }
        if (/\bWrong:/i.test(raw)) continue;                  // the page showing how not to write it
        const bl = raw.match(/^\s*(?:[-*]\s+|\d+\.\s+)?\*\*([^*`]{2,80}?)\*\*:?/);
        if (bl && !/^command:?$/i.test(bl[1].trim()) && !/^(?:examples?|correct|wrong|translation|quick start)\b/i.test(bl[1].trim())) { label = catalogPlain(bl[1]).replace(/[:.]$/, '').replace(/^[\d.]+\s*/, ''); labelAt = i; }
        const spans = [...raw.matchAll(/`([^`\n]{2,240})`/g)].map(m => m[1]);
        // commands written in plain quotes: after "Command:", or a line that is only a quoted start
        if (!spans.length && /\*\*(?:Command|Quick Start|Custom Hybrid|Archetype Hybrid|Mixed Combinations|Dual|The Full Party)[^*]*:\*\*|^\s*-\s+\*\*[^*]+:\*\*\s*"/i.test(raw)) for (const q of raw.matchAll(/"([^"\n]{3,200})"/g)) spans.push(q[1]);
        if (!spans.length) { const q = raw.match(/^\s*(?:[-*>]\s+)?\*?"((?:Start|Serve|Partner|Play as)[^"\n]{3,200})"\*?\s*$/i); if (q) spans.push(q[1]); }
        for (let s of spans) {
            s = s.trim().replace(/^["“']+|["”']+$/g, '').trim();
            if (!s || /_Start_(?:Handler|Continuer)\b/i.test(s) || /###|[{}|]/.test(s) || CATALOG_SKIP_RE.test(s)) continue;
            let kind;
            const add = raw.match(/\bAdd\s*`/i) || /^Add\s+/i.test(s);
            s = s.replace(/^Add\s+/i, '').replace(/^["“]+|["”]+$/g, '').replace(/[\s,.;:]+$/, '').trim();
            if (s.length < 3 || s.split(/\s+/).length > 40) continue;
            if (/^\[[^\]]+\]$/.test(s) || /^[a-z*"][\w*"]*$/.test(s)) continue;     // a placeholder or a word from the text, not a command
            const whole = /,/.test(s) && /^(?:start|serve|partner)/i.test(s) && !/\[[^\]]+\]/.test(s);
            if (exampleSection || whole) kind = 'example';
            else if (add || page.modifiers) kind = 'mod';
            else kind = CATALOG_START_RE.test(s) ? 'start' : 'mod';
            const key = s.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            // what it does: the rest of this line, else the italic line before it
            let desc = catalogPlain(raw.replace(/`[^`]*`/g, ' ').replace(/^\s*[-*]\s+/, '').replace(/\*\*Command:\*\*/gi, '').replace(/^[^\p{L}\p{N}(]+/u, '')).replace(/^[-—:,.\s]+|[-—:,\s]+$/g, '');
            if (desc.length < 8 || /^(?:command|or)$/i.test(desc)) {
                for (let k = i - 1; k >= Math.max(0, i - 3); k--) { const p = catalogPlain(lines[k]); if (p && !/^-+$/.test(p) && !/`/.test(lines[k])) { desc = p; break; } }
            }
            const fields = [...new Set([...s.matchAll(/\[([^\]]{1,40})\]/g)].map(m => m[1]))];
            const near = label && i - labelAt <= 1 ? label : '';
            desc = desc.replace(/^[-*•]\s+/, '').replace(/["*]+$/g, '').trim();
            // "HELL MODE: The world is…" under the label HELL MODE: say it once
            for (const lb of [near, section]) if (lb) desc = desc.replace(new RegExp('^' + loreEscapeRe(lb) + '\\s*[:\u2014\u2013-]?\\s*', 'i'), '');
            if (/^(?:correct|examples?|example|or|command example[^:]*|recommended command|learn more)[:*\s]*(?:or)?$/i.test(desc) || desc === s) desc = '';
            page.items.push({ kind, cmd: s, label: near || section || s, desc: desc.slice(0, 240), section: section || page.title, fields });
        }
    }
    return page;
}

/** The whole catalog of a fresh chat, or null when the bot has none or the game has begun. */
function catalogRead(chat) {
    const g = catalogMessage(chat);
    if (!g) return null;
    const pages = g.swipes.map((s, i) => catalogParsePage(s, i));
    const hub = pages.find(p => p.hub) || pages.find(p => p.handler) || null;
    const canvas = pages.find(p => p.canvas) || null;
    const lists = pages.filter(p => !p.hub && !p.canvas && p.items.length);
    if (!lists.length) return null;
    const cont = (hub && hub.continuer) || (pages.find(p => p.continuer) || {}).continuer || null;
    return { messageId: g.id, swipeId: g.swipe_id ?? 0, handler: hub ? hub.handler : null, continuer: cont, canvas: canvas ? canvas.index : null,
        pages: lists.map(p => ({ index: p.index, title: p.title, note: p.note, modifiers: p.modifiers, items: p.items })) };
}

/** A key the bot's lorebook answers to, like "ReZero_Start_Handler" or "MUSHOKU_TENSEI_START_CONTINUER". */
function catalogLoreLine(chatId, kind) {
    const re = kind === 'continuer' ? /^[A-Za-z][\w]*_Start_Continuer$/i : /^[A-Za-z][\w]*_Start_Handler$/i;
    for (const e of getLorePool(chatId)) for (const k of e.key || []) if (re.test(String(k).trim())) return String(k).trim();
    return null;
}

/** The catalog with the handler and continuer lines filled from the lorebook when the pages do not name them. */
async function catalogFor(chatId, chat) {
    const cat = catalogRead(chat);
    if (!cat || (cat.handler && cat.continuer)) return cat;
    if (!getLorePool(chatId).length) { try { await loreBuildPoolFromApi(chatId); } catch { /* the pages alone, then */ } }
    return { ...cat, handler: cat.handler || catalogLoreLine(chatId, 'handler'), continuer: cat.continuer || catalogLoreLine(chatId, 'continuer') };
}

/** Plain warnings before the command goes in. */
function catalogCheck(cat, text) {
    const out = [];
    const t = String(text || '');
    const lines = t.split('\n').map(x => x.trim()).filter(Boolean);
    if (cat && cat.handler && String(lines[0] || '').toLowerCase() !== cat.handler.toLowerCase()) out.push(`The first line must be ${cat.handler}; the bot's hub says nothing works without it.`);
    const body = lines.slice(cat && cat.handler ? 1 : 0).join(' ');
    if (!body) out.push('Pick a start (or type one).');
    else if (!CATALOG_START_RE.test(body)) out.push('This has add-ons but no start. Add-ons stack onto a start such as "Start at Arc 1".');
    if (/\[[^\]]+\]/.test(body)) out.push('Fill in the parts in [brackets].');
    if (cat && cat.pages.some(p => p.items.some(i => /\bRBD\b/.test(i.cmd))) && /\b(?:start at arc|start as|serve)\b/i.test(body) && !/\bRBD\b|return by death|path of the blessed|the glitch|divine protection|natsuki subaru|natsumi|partner with subaru|whdaaa/i.test(body))
        out.push('No Return by Death in this start: without "RBD" a death is Game Over. Add "with RBD" if you want the loop.');
    return out;
}

// ───────────────────────────── The OOC guide ─────────────────────────────
// Every HMS bot has an out-of-character channel: a guide entry (Echidna, Demiurge, Roxy, Sakayanagi)
// that answers questions about the world and the bot, in voice, with no HUD and no time passing.
// From the panel, the question goes in a quiet call with that entry, the catalog pages and the
// lore it names, and the answer stays in the panel: the story never sees it. Asked in the chat
// instead, it goes in with the bot's own trigger, and that turn gets no side-panel request.

const OOC_TURN_RE = /^\s*[(\[]*\s*OOC\b/i;       // the same test the HMS Reporter preset uses
const OOC_LOG_MAX = 20;
const oocBusy = new Set();

function isOocText(t) { return OOC_TURN_RE.test(String(t || '')); }

/** Whether the turn being written answers an OOC message (a swiped OOC answer counts too). */
function oocTurnIn(chat, excludeId = null) {
    const tail = (chat || []).filter(m => m.id !== excludeId);
    const last = tail[tail.length - 1];
    return !!(last && last.role === 'user' && isOocText(textOf(last.content)));
}

/** The bot's guide entry: its rules, its trigger and the default guide's name. */
function oocGuide(chatId) {
    const pool = getLorePool(chatId);
    const e = pool.find(x => /^\s*\[OOC GUIDE\b|^\s*#\s*OOC\b|OUT OF CHARACTER HANDLER|out-of-character consultation channel/i.test(x.content))
        || pool.find(x => x.key.some(k => /^\s*\[?\s*OOC\b/i.test(k)));
    if (!e) return null;
    const c = e.content;
    let trigger = ((c.match(/TRIGGER:\s*`([^`]+)`/i) || c.match(/fires on\s*[`"'“]([^`"'”\n]{2,20})[`"'”]/i) || [])[1] || 'OOC guide:').trim();
    if (!/[:]\s*$/.test(trigger)) trigger += ':';
    let name = (c.match(/Default is\s+([A-Z][\w'’. -]{1,40}?)\.\s*$/m) || [])[1] || null;
    if (!name) { const m = c.match(/DEFAULT ADVISOR\s*[—–-]\s*([A-Z][A-Za-z'’ .-]{2,40}?)\s*$/m); if (m) name = m[1].toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (x, a, b) => a + b.toUpperCase()); }
    return { entry: e, trigger, name: name || 'the guide', content: c };
}

/** The message that asks it in the chat, in the bot's own form: "[OOC: …]" or "OOC guide: …". */
function oocChatText(g, question) {
    const q = String(question || '').trim();
    const t = g ? g.trigger : 'OOC guide:';
    return /^\[/.test(t) ? `${t.replace(/:\s*$/, ':')} ${q}]` : `${t} ${q}`;
}

/** What the guide may draw on: the catalog pages and the lore the question names, clipped. */
function oocReference(chatId, chat, question, g) {
    const parts = [];
    const words = new Set(atlasNorm(question).split(' ').filter(w => w.length > 3));
    const score = (t) => { const n = atlasNorm(t); let s = 0; for (const w of words) if (n.includes(w)) s++; return s; };
    // the catalog: the greeting's pages, the ones the question touches first
    const g0 = (chat || []).find(m => m.role === 'assistant' && Array.isArray(m.swipes) && m.swipes.length >= 3);
    if (g0) {
        const pages = g0.swipes.map((t, i) => ({ t: String(t || ''), i })).filter(p => p.t.trim().length > 40)
            .map(p => ({ ...p, s: score(p.t) + (/start|command|catalog|mode|arc|page/i.test(question) ? 1 : 0) }))
            .sort((a, b) => b.s - a.s).slice(0, 3);
        for (const p of pages) parts.push(`[Catalog page ${p.i + 1}]\n${p.t.length > 7000 ? p.t.slice(0, 7000) + '\n…' : p.t}`);
    }
    // the lore the question names, the way the host would fire it on these words
    const pool = getLorePool(chatId);
    const hits = pool.filter(e => e !== (g && g.entry) && !e.constant && loreEntryHits(e, question))
        .sort((a, b) => (b.priority - a.priority) || (a.order - b.order)).slice(0, 6);
    for (const e of hits) parts.push(`[Entry: ${e.comment || e.key[0] || 'lore'}]\n${e.content.length > 5000 ? e.content.slice(0, 5000) + '\n…' : e.content}`);
    // a question about starting a game: the start handler's opening (its commands and checklist)
    if (/\bstart|begin|new game|premade|command|handler\b/i.test(question)) {
        const sh = pool.find(e => /START HANDLER|START_HANDLER/i.test(e.content.slice(0, 300)) || e.key.some(k => /_Start_Handler/i.test(k)));
        if (sh && !hits.includes(sh)) parts.push(`[Start handler]\n${sh.content.slice(0, 9000)}${sh.content.length > 9000 ? '\n…' : ''}`);
    }
    let text = parts.join('\n\n');
    if (text.length > 40000) text = text.slice(0, 40000) + '\n…';
    return text;
}

async function oocAsk(chatId, question, guideName = '') {
    const q = String(question || '').replace(/\s+$/, '').slice(0, 1500);
    if (!q.trim()) return null;
    if (oocBusy.has(chatId)) return null;
    oocBusy.add(chatId);
    try {
        const chat = await chatApi.getMessages(chatId);
        if (!getLorePool(chatId).length) { try { await loreBuildPoolFromApi(chatId); } catch { /* answer without the books */ } }
        const g = oocGuide(chatId);
        const userName = await getUserName(chatId);
        const hudMsg = latestHudMessage(chat);
        const hud = hudMsg ? findHud(textOf(hudMsg.content)) : null;
        const who = String(guideName || '').trim().slice(0, 60);
        const sys = [
            `You answer an out-of-character question from ${userName}, the player of this game. You are its OOC guide${g ? `, ${who || g.name}` : ''}. ` +
            `Follow the guide's own rules below exactly: its voice, its fourth-wall awareness and its hard rules. Never write a HUD or a WORLD STATE block, never continue the story, and no time passes. ` +
            `Answer from the reference material; when something is not in it, say plainly that you do not know rather than inventing a rule or a command. Keep it to a paragraph or two unless a list of commands is asked for.` +
            (who && g && who.toLowerCase() !== g.name.toLowerCase() ? ` The player asked for ${who} as the guide: use that character's voice and keep every rule.` : ''),
            g ? `[THE GUIDE]\n${g.content.length > 40000 ? g.content.slice(0, 40000) + '\n…' : g.content}` : '',
            hud ? `[Where the game stands — the latest HUD]\n${textOf(hudMsg.content).slice(hud.headStart, hud.bodyEnd).slice(0, 2500)}` : ''
        ].filter(Boolean).join('\n\n');
        const ref = oocReference(chatId, chat, q, g);
        const messages = [{ role: 'system', content: sys }];
        if (ref) messages.push({ role: 'system', content: `[REFERENCE — the bot's own material]\n${ref}` });
        messages.push({ role: 'user', content: q });
        const request = { messages, ...userOpt() };
        const timeoutMs = Math.max(20, Number(settings.trackerTimeoutSec) || 180) * 1000;
        const res = await quietCall(request, timeoutMs, chatId);
        let a = String(res?.content || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
        const f = findHud(a);
        if (f) a = (a.slice(0, f.headStart) + a.slice(f.bodyEnd)).trim();        // the guide never prints a HUD
        if (!a) return null;
        const st = await getChatState(chatId);
        if (!Array.isArray(st.ooc)) st.ooc = [];
        st.ooc.push({ q, a: a.slice(0, 6000), guide: who || (g ? g.name : 'the guide'), at: Date.now() });
        st.ooc = st.ooc.slice(-OOC_LOG_MAX);
        await saveChatState(chatId, st);
        return a;
    } finally {
        oocBusy.delete(chatId);
    }
}

function oocPanel(chatId, st) {
    const g = oocGuide(chatId);
    const log = Array.isArray(st.ooc) ? st.ooc.slice(-OOC_LOG_MAX) : [];
    if (!g && !log.length) return { guide: null, trigger: 'OOC guide:', log: [], busy: oocBusy.has(chatId) };
    return { guide: g ? g.name : null, trigger: g ? g.trigger : 'OOC guide:', log, busy: oocBusy.has(chatId) };
}

// ───────────────────────────── The Arc line guard ─────────────────────────────
// Every start handler says it in capitals: the Arc line is a lookup key, and an arc name that is
// misspelled, respaced or missing its track letter loads nothing — silently. The lorebooks hold the
// keys, so the extension can check the HUD's Arc line against them every turn and say so out loud.

const ARC_KEY_RE = /^\s*arc\s*\d+(?:\s*-\s*[a-z])?\b/i;

function arcCheck(chatId, hud) {
    if (!hud || !hud.arc) return null;
    const line = hud.lines.find(l => l.key === 'arc');
    const arc = String(hud.arc).trim();
    if (!line || !arc || /^sandbox\b/i.test(arc) || /^\s*(?:current\s+)?arc\s*:\s*sandbox\b/i.test(line.text)) return null;   // loads no arc entry by design
    const pool = getLorePool(chatId);
    const keys = [];
    for (const e of pool) for (const k of e.key) if (ARC_KEY_RE.test(k) && k.trim().length >= 5) keys.push({ k: k.trim(), e });
    if (!keys.length) return null;                                  // this bot keys no arcs: nothing to check
    if (keys.some(({ k, e }) => loreEntryHits({ ...e, key: [k], selective: false }, line.text))) return { ok: true, arc };
    let best = null, bs = 0;
    for (const { k } of keys) {
        const s = Math.max(atlasSim(arc, k), atlasSim(arc.replace(/^arc\s*/i, ''), k.replace(/^arc\s*/i, '')));
        if (s > bs || (s === bs && best && k.length > best.length)) { bs = s; best = k; }
    }
    return { ok: false, arc, suggest: bs >= 0.45 ? best : null };
}

/** Put the book's spelling of the arc on the latest HUD. */
async function arcFix(chatId, value) {
    const chat = await chatApi.getMessages(chatId);
    const msg = latestHudMessage(chat);
    if (!msg || !value) return false;
    const r = rewriteHud(textOf(msg.content), items => {
        const it = items.find(i => i.key === 'arc' && !i.block);
        if (!it) return false;
        // keep a label the core prints ("Arc: …", "Current Arc: …"); a line that is the arc itself is replaced whole
        const m = it.text.match(/^(\s*(?:current\s+)?arc\s*:\s*)/i);
        const next = m ? m[1] + value : value;
        if (next === it.text) return false;
        it.text = next;
        return true;
    });
    if (!r.changed) return false;
    await chatApi.updateMessage(chatId, msg.id, { content: r.content });
    return true;
}

// ───────────────────────────── World cards ─────────────────────────────
//
// Each of the four HMS bots gets a card of its own, found from its HUD — no preset needed:
//   Re:Zero        Deaths / Witch's Scent / Save Point, Authorities, Spirit Contracts, the Mental Council,
//                  the WHDAAA Theater, and the loops Chapters recorded
//   Overlord       racial and job levels, Karma, Super-Tier slots, the adventurer cover, World Items
//   CotE           cohort, the Standings table and how it moved, Private Points, Surveillance, the exam,
//                  OAA, the Godmother block with a countdown to Midnight, the School Database sheet
//   Mushoku        the K. calendar and age, Mana Capacity, sword styles and magic schools on their rank
//                  ladders, languages, Demon Eyes, the Man-God and what he told you
// Everything is read from the HUD — STATE IS GOD. The only arithmetic is on the HUD's own numbers: the
// time left on its own clock, and the change between two of its own readings.

// Arc 0's one year axis, from the Start Handler: Year -20 to Year 0, where Year 0 is the eve of Arc 1.
const RZ_ARC0_MARKS = [[-20, 'the oldest start \u2014 the whole world intact'], [-15, 'the Astrea break approaches'], [-10, 'the Oni-village attack'], [-7, 'Emilia\u2019s awakening']];
const worldLoreTried = new Set();
const bg3LoreTryAt = new Map();   // chatId -> last lorebook read for BG3's campaign timeline
const WORLD_COVERS = {
    rezero: ['AUTHORITY', 'DIVINE PROTECTION', 'SPIRIT CONTRACT', 'MENTAL COUNCIL', 'CURSE', 'MAGIC', 'SPIRIT AFFINITY'],
    overlord: ['CLASSES', 'RACIAL LVL', 'SYSTEM', 'WORLD ITEM', 'ADVENTURER', 'WORKER', 'ROLE'],
    cote: ['PROTECTION POINT'],
    mushoku: ['MARTIAL STYLE', 'MAGIC SCHOOL', 'TOUKI', 'CASTING METHOD', 'MANA CAPACITY', 'DEMON EYE', 'CURSE', 'BLESSING', 'CONTRACTS', 'TERM', 'ADVENTURER'],
    undertale: ['SOUL', 'ROUTE', 'KILLS', 'WEAPON', 'ARMOR'],
    darksouls: ['COVENANT', 'HUMANITY', 'FORM', 'HOLLOWING', 'WEAPON'],
    skyrim: ['SHOUTS', 'SHOUT', 'SKILLS', 'STANDING STONE', 'FACTIONS', 'AFFLICTION', 'RACE', 'PERKS', 'PERK']
};

// ── Undertale, Dark Souls and Skyrim ──
// Read from the lines an HMS bot for each world prints. The formats are listed in the README, so a bot
// can print exactly what the card reads; each reader also takes the common variations.

const UT_SOULS = { red: 'Determination', cyan: 'Patience', orange: 'Bravery', blue: 'Integrity', purple: 'Perseverance', green: 'Kindness', yellow: 'Justice' };

/** SCP-4666: the twelve nights of Weissnacht, the mode the story runs in, the people in the house, the coin. */
function worldScp(chatId, lines) {
    const wn = worldFind(lines, /^Weissnacht:\s*(.+)$/i);
    let night = null, nights = null, phase = null, code = null;
    if (wn) {
        const m = wn[1].match(/Night\s*(\d+)\s*(?:\/|of)\s*(\d+)/i);
        if (m) { night = Number(m[1]); nights = Number(m[2]); }
        code = (wn[1].match(/#(\d{4,})/) || [])[1] || null;
        phase = wn[1].replace(/Night\s*\d+\s*(?:\/|of)\s*\d+/i, '').replace(/#\d{4,}/, '').replace(/^[\s\u2014\u2013|:-]+|[\s\u2014\u2013|:-]+$/g, '').trim() || null;
    }
    const one = (re) => { const m = worldFind(lines, re); return m ? m[1].trim() : null; };
    const list = (v) => (v ? v.split(/\s*[,;\u00B7]\s*/).map(x => x.trim()).filter(Boolean).slice(0, 12) : []);
    const team = one(/^Team:\s*(.+)$/i);
    const tm = team ? team.match(/(\d+)\s*\/\s*(\d+)/) : null;
    return { scp: { night, nights, phase, code, mode: one(/^Mode:\s*(.+)$/i), household: list(one(/^Household:\s*(.+)$/i)), team, teamNow: tm ? Number(tm[1]) : null, teamOf: tm ? Number(tm[2]) : null,
        coin: one(/^The Coin:\s*(.+)$/i), conditions: list(one(/^Condition:\s*(.+)$/i)) } };
}

/** Harry Potter. The school year and term, the house, the four hourglasses, the wand, the four studies, the spells beyond them. */
const HP_HOUSES = { G: 'Gryffindor', H: 'Hufflepuff', R: 'Ravenclaw', S: 'Slytherin' };
function worldPotter(chatId, lines) {
    const one = (re) => { const m = worldFind(lines, re); return m ? m[1].trim() : null; };
    const list = (v) => (v ? v.split(/\s*[,;\u00B7]\s*/).map(x => x.trim()).filter(Boolean).slice(0, 24) : []);
    const ym = worldFind(lines, /^Year\s*(\d)\s*\/\s*(\d)\b(?:\s*\u00B7\s*([^\u00B7|]+?))?\s*(?:\u00B7|\||$)/i);
    const pts = one(/^House Points:\s*(.+)$/i);
    let points = null;
    if (pts) {
        points = [];
        for (const m of pts.matchAll(/\b([GHRS])\s+(\d{1,5})\b/g)) points.push({ id: m[1], house: HP_HOUSES[m[1]], n: Number(m[2]) });
        if (!points.length) points = null;
    }
    const wand = one(/^Wand:\s*(.+)$/i);
    let wandParts = null;
    if (wand) {
        const mod = (wand.match(/\((Broken|Borrowed|Won)\)/i) || [])[1] || null;
        const bits = wand.replace(/\s*\([^)]*\)\s*$/, '').split(/\s*,\s*/);
        wandParts = { text: wand, wood: bits[0] || null, core: bits[1] || null, length: bits[2] || null, mod };
    }
    const st = one(/^Studies:\s*(.+)$/i);
    const studies = st ? st.split(/\s*\u00B7\s*|\s*,\s*/).map(x => { const m = x.match(/^(.+?)\s+LV\s*(\d{1,2})$/i); return m ? { name: m[1].trim(), lv: Number(m[2]) } : null; }).filter(Boolean).slice(0, 8) : [];
    const house = one(/(?:^|\|\s*)House:\s*([^|]+)/i);
    return { potter: { year: ym ? Number(ym[1]) : null, years: ym ? Number(ym[2]) : null, term: ym && ym[3] ? ym[3].trim() : null, house,
        blood: one(/(?:^|\|\s*)Blood Status:\s*([^|]+)/i), age: one(/(?:^|\|\s*)Age:\s*(\d{1,3})\b/i), points, wand: wandParts, studies,
        spells: list(one(/^Extra Spells:\s*(.+)$/i)), casting: one(/^Casting:\s*(.+)$/i), patronus: one(/^Patronus:\s*(.+)$/i) } };
}

function worldUndertale(chatId, lines) {
    const lv = worldFind(lines, /^(?:LV|LOVE):\s*(\d+)(?:\s*\|\s*EXP:\s*([\d,]+))?(?:\s*\|\s*NEXT:\s*([\d,]+))?/i);
    const exp = lv && lv[2] ? worldNum(lv[2]) : (() => { const m = worldFind(lines, /^EXP:\s*([\d,]+)/i); return m ? worldNum(m[1]) : null; })();
    const next = lv && lv[3] ? worldNum(lv[3]) : (() => { const m = worldFind(lines, /^NEXT:\s*([\d,]+)/i); return m ? worldNum(m[1]) : null; })();
    const gold = worldFind(lines, /(?:^|\|\s*)(?:G|Gold):\s*([\d,]+)/i);
    const soul = worldFind(lines, /^SOUL:\s*(.+)$/i);
    let soulColor = null, soulTrait = null;
    if (soul) {
        const txt = soul[1];
        for (const [c, t] of Object.entries(UT_SOULS)) if (new RegExp(`\\b(${c}|${t})\\b`, 'i').test(txt)) { soulColor = c; soulTrait = t; break; }
    }
    const route = worldFind(lines, /^Route:\s*([^|]+?)(?:\s*\|\s*Kills:\s*(.+))?$/i);
    const kills = route && route[2] ? route[2].trim() : (() => { const m = worldFind(lines, /^Kills:\s*(.+)$/i); return m ? m[1].trim() : null; })();
    const km = kills ? kills.match(/^(\d+)(?:\s*\/\s*(\d+))?/) : null;
    const save = worldFind(lines, /^(?:\[)?SAVE(?: Point)?:\s*([^\]]+?)\]?$/i);
    const at = worldFind(lines, /(?:^|\|\s*)AT:\s*(\d+)(?:\s*\((\d+)\))?/i), df = worldFind(lines, /(?:^|\|\s*)DF:\s*(\d+)(?:\s*\((\d+)\))?/i);
    const weapon = worldFind(lines, /(?:^|\|\s*)Weapon:\s*([^|]+)/i), armor = worldFind(lines, /(?:^|\|\s*)Armor:\s*([^|]+)/i);
    const kr = worldFind(lines, /(?:^|\|\s*)KR:\s*(\d+)/i);
    const resets = worldFind(lines, /^Resets?:\s*(\d+)/i);
    return {
        lv: lv ? Number(lv[1]) : null, exp, next, gold: gold ? worldNum(gold[1]) : null,
        soul: soul ? soul[1].trim() : null, soulColor, soulTrait,
        route: route ? route[1].trim() : null, kills, killsNow: km ? Number(km[1]) : null, killsOf: km && km[2] ? Number(km[2]) : null,
        savePoint: save ? save[1].trim() : null,
        at: at ? { base: Number(at[1]), bonus: at[2] ? Number(at[2]) : null } : null, df: df ? { base: Number(df[1]), bonus: df[2] ? Number(df[2]) : null } : null,
        weapon: weapon ? weapon[1].trim() : null, armor: armor ? armor[1].trim() : null,
        kr: kr ? Number(kr[1]) : null, resets: resets ? Number(resets[1]) : null
    };
}

function worldDarkSouls(chatId, lines) {
    const lvl = worldFind(lines, /(?:^|\|\s*)(?:Level|SL|Soul Level):\s*(\d+)/i);
    const souls = worldFind(lines, /(?:^|\|\s*)Souls:\s*([\d,]+)/i);
    const estus = worldFind(lines, /(?:^|\|\s*)Estus(?: Flask)?:\s*(\d+)\s*\/\s*(\d+)(?:\s*\(\+(\d+)\))?/i);
    const ashen = worldFind(lines, /(?:^|\|\s*)Ashen Estus(?: Flask)?:\s*(\d+)\s*\/\s*(\d+)/i);
    const humanity = worldFind(lines, /(?:^|\|\s*)Humanity:\s*(\d+)/i);
    const form = worldFind(lines, /(?:^|\|\s*)(?:Form|Status|State):\s*(Embered|Hollow(?:ed)?|Human|Unkindled|Undead|Ashen One)\b/i);
    const hollowing = worldFind(lines, /(?:^|\|\s*)Hollowing:\s*(\d+)/i);
    const stain = worldFind(lines, /^(?:Bloodstain|Lost Souls|Dropped Souls):\s*([\d,]+)\s*(?:souls)?\s*(?:[\u2014\u2013-]|at)\s*(.+)$/i);
    const bonfire = worldFind(lines, /^(?:Bonfire|Last Bonfire|Rested at):\s*(.+)$/i);
    const cov = worldFind(lines, /^Covenant:\s*([^(|]+?)\s*(?:\((?:Rank\s*)?([^)]+)\))?\s*$/i);
    const deaths = worldFind(lines, /^Deaths:\s*(\d+)/i);
    const weapon = worldFind(lines, /(?:^|\|\s*)(?:Weapon|Right Hand):\s*([^|]+)/i);
    return {
        level: lvl ? Number(lvl[1]) : null, souls: souls ? worldNum(souls[1]) : null,
        estus: estus ? { cur: Number(estus[1]), max: Number(estus[2]), plus: estus[3] ? Number(estus[3]) : null } : null,
        ashen: ashen ? { cur: Number(ashen[1]), max: Number(ashen[2]) } : null,
        humanity: humanity ? Number(humanity[1]) : null, form: form ? form[1] : null, hollowing: hollowing ? Number(hollowing[1]) : null,
        bloodstain: stain ? { souls: worldNum(stain[1]), where: stain[2].trim() } : null,
        bonfire: bonfire ? bonfire[1].trim() : null,
        covenant: cov ? { name: cov[1].trim(), rank: cov[2] ? cov[2].trim() : null, lore: worldLore(chatId, cov[1]) } : null,
        deaths: deaths ? Number(deaths[1]) : null, weapon: weapon ? weapon[1].trim() : null
    };
}

function worldSkyrim(chatId, lines) {
    const lvl = worldFind(lines, /(?:^|\|\s*)Level:\s*(\d+)(?:\s*\((?:Next:\s*)?(\d{1,3})%\))?(?:\s*\|\s*XP:\s*([\d,]+)\s*\/\s*([\d,]+))?/i);
    const race = worldFind(lines, /(?:^|\|\s*)Race:\s*([^|]+)/i);
    const stone = worldFind(lines, /(?:^|\|\s*)(?:Standing Stone|Stone|Blessing):\s*([^|]+)/i);
    const souls = worldFind(lines, /(?:^|\|\s*)Dragon Souls:\s*(\d+)/i);
    const perks = worldFind(lines, /(?:^|\|\s*)Perks?:\s*(\d+)\s*(?:unspent|to spend|available)?/i);
    const shoutsLine = worldFind(lines, /^Shouts?:\s*(.+)$/i);
    const shouts = shoutsLine ? shoutsLine[1].split(/\s*,\s*/).map(x => { const m = x.match(/^(.+?)\s*\((\d)\s*\/\s*3\)/); return m ? { name: m[1].trim(), words: Number(m[2]), lore: worldLore(chatId, m[1]) } : null; }).filter(Boolean) : [];
    const skillsLine = worldFind(lines, /^Skills:\s*(.+)$/i);
    const skills = skillsLine ? skillsLine[1].split(/\s*[\u00B7,]\s*/).map(x => { const m = x.match(/^(.+?)\s+(\d{1,3})$/); return m ? { name: m[1].trim(), lv: Number(m[2]) } : null; }).filter(Boolean).sort((a, b) => b.lv - a.lv) : [];
    const bountyLine = worldFind(lines, /^Bount(?:y|ies):\s*(.+)$/i);
    const bounties = bountyLine && !/^none$/i.test(bountyLine[1].trim()) ? bountyLine[1].split(/\s*[\u00B7,]\s*/).map(x => { const m = x.match(/^(.+?)\s+([\d,]+)$/); return m ? { hold: m[1].trim(), gold: worldNum(m[2]) } : null; }).filter(Boolean) : [];
    const facLine = worldFind(lines, /^Factions?:\s*(.+)$/i);
    const factions = facLine ? facLine[1].split(/\s*,\s*(?![^()]*\))/).map(x => { const m = x.match(/^(.+?)\s*(?:\(([^)]+)\))?$/); return m ? { name: m[1].trim(), rank: m[2] ? m[2].trim() : null } : null; }).filter(Boolean) : [];
    const gold = worldFind(lines, /(?:^|\|\s*)(?:Gold|Septims):\s*([\d,]+)/i);
    const carry = worldFind(lines, /(?:^|\|\s*)Carry(?: Weight)?:\s*([\d,]+)\s*\/\s*([\d,]+)/i);
    const aff = worldAll(lines, /^(?:Affliction|\[AFFLICTION):\s*([^\]]+?)\]?$/i).map(m => m[1].trim());
    return {
        level: lvl ? Number(lvl[1]) : null, nextPct: lvl && lvl[2] ? Number(lvl[2]) : lvl && lvl[3] && lvl[4] ? Math.round(worldNum(lvl[3]) / Math.max(1, worldNum(lvl[4])) * 100) : null,
        race: race ? race[1].trim() : null, stone: stone ? stone[1].trim() : null,
        dragonSouls: souls ? Number(souls[1]) : null, perks: perks ? Number(perks[1]) : null,
        shouts, skills, bounties, factions,
        gold: gold ? worldNum(gold[1]) : null, carry: carry ? { cur: worldNum(carry[1]), max: worldNum(carry[2]) } : null,
        afflictions: aff
    };
}

/** The campaign's own timeline for Baldur's Gate 3: the Bhaalspawn Sagas (1368–1369 DR) and the Acts (1492 DR), read from the
 *  lorebook's CANON CLOCK entries. The HUD's Arc line says where you are; the events of that stretch say what is past, now and next. */
const BG3_ERA_OF_CODE = { BG1: 'saga1', SoD: 'saga2', BG2: 'saga3', ToB: 'saga4', A1: 'act1', A2: 'act2', A3: 'act3', EP: 'epilogue' };
const BG3_ERAS = [['saga1', 'Saga I'], ['saga2', 'Saga II'], ['saga3', 'Saga III'], ['saga4', 'Saga IV'], ['act1', 'Act I'], ['act2', 'Act II'], ['act3', 'Act III'], ['epilogue', 'Epilogue']];
const BG3_STATIC = { saga1: ['The Iron Crisis', 1368], saga2: ['Siege of Dragonspear', 1368], saga3: ['Shadows of Amn', 1369], saga4: ['Throne of Bhaal', 1369],
    act1: ['The Outlands', 1492], act2: ['The Shadow-Cursed Lands', 1492], act3: ["Baldur's Gate", 1492], epilogue: ['', null] };
const BG3_ERA_HEAD = [['saga1', /SAGA I:/i], ['saga2', /SAGA II:/i], ['saga3', /SAGA III:/i], ['saga4', /SAGA IV:/i], ['act1', /ACT I:/i], ['act2', /ACT II:/i], ['act3', /ACT III:/i], ['epilogue', /EPILOGUE/i]];
function bg3Timeline(chatId, lines) {
    const pool = lorePool.get(chatId);
    const clocks = pool ? pool.entries.filter(e => /CANON CLOCK/i.test(String(e.content || '').slice(0, 200))) : [];
    const eras = {};
    for (const e of clocks) {
        const text = String(e.content || '');
        const head = (text.split('\n').find(l => /CANON CLOCK/i.test(l)) || '').replace(/^[#\[\s]+|[\]\s]+$/g, '');
        const era = (BG3_ERA_HEAD.find(([, re]) => re.test(head)) || [])[0];
        if (!era) continue;
        const yr = head.match(/(\d{4})\s*DR/);
        const name = head.replace(/^.*?(?:SAGA [IV]+|ACT [IV]+|EPILOGUE)\s*:?\s*/i, '').replace(/\s*\(.*$/, '').replace(/^[—–-]\s*/, '').trim();
        const events = [];
        for (const l of text.split('\n')) {
            const m = l.match(/^\s*\d+\.\s*\**\s*((?:[A-Za-z0-9]+-\d{2}(?:\/[A-Za-z0-9]+-\d{2})*)?)\s*(.*)$/);
            if (!m || !m[2].trim()) continue;
            const codes = m[1] ? m[1].split('/') : [];
            const rest = m[2].replace(/\*+/g, '').trim();
            const sep = rest.match(/^(.+?)\s+[\u2014\u2013-]\s+(.+)$/);
            const name = sep ? sep[1] : rest.split(/\s+/).slice(0, 6).join(' ').replace(/[.,;:]+$/, '');
            const body = sep ? sep[2] : rest;
            events.push({ code: codes[0] || null, codes, name: name.trim(), text: body.trim().slice(0, 240) });
        }
        eras[era] = { key: era, name: name || BG3_ERAS.find(([k]) => k === era)[1], year: yr ? Number(yr[1]) : null, events };
    }
    const arc = worldFind(lines, /^Arc:\s*(.+)$/i);
    const code = arc ? (arc[1].match(/\b((?:BG1|SoD|BG2|ToB|A[1-3])-\d{2}|EP(?:-\d{2})?)\b/) || [])[1] || null : null;
    const here = code ? BG3_ERA_OF_CODE[code.split('-')[0]] || null : null;
    const dateLine = worldFind(lines, /(?:^|\|\s*)Date:\s*([^|]+)/i);
    const yrNow = dateLine ? (dateLine[1].match(/(\d{4})\s*DR/) || [])[1] : null;
    const hereIdx = here && eras[here] ? eras[here].events.findIndex(ev => ev.codes.includes(code)) : -1;
    const idx = BG3_ERAS.findIndex(([x]) => x === here);
    const stations = BG3_ERAS.map(([k, label], at) => ({ key: k, label, name: eras[k] ? eras[k].name : BG3_STATIC[k][0],
        year: (eras[k] && eras[k].year) || BG3_STATIC[k][1], count: eras[k] ? eras[k].events.length : null,
        current: k === here, done: idx >= 0 && at < idx }));
    const now = here && hereIdx >= 0 ? eras[here].events[hereIdx] : null;
    const events = here && eras[here] ? eras[here].events.map((ev, i) => ({ ...ev, state: hereIdx < 0 ? 'next' : i < hereIdx ? 'past' : i === hereIdx ? 'now' : 'next' })) : [];
    return { stations, here, eraName: here ? `${BG3_ERAS.find(([k]) => k === here)[1]}${BG3_STATIC[here][0] ? ' · ' + BG3_STATIC[here][0] : ''}` : null,
        year: yrNow ? Number(yrNow) : null, now, progress: here && eras[here] && hereIdx >= 0 ? { done: hereIdx, of: eras[here].events.length } : null, events };
}
/** Baldur's Gate 3: the sheet's HP, AC and XP, the Act and Canon, the tadpole, resources, supplies, approval and urges. */
function worldBg3(chatId, lines) {
    const hp = worldFind(lines, /(?:^|\|\s*)HP:\s*([\d,]+)\s*\/\s*([\d,]+)/i);
    const xp = worldFind(lines, /(?:^|\|\s*)XP:\s*([\d,]+)\s*\/\s*([\d,]+)/i);
    const hd = worldFind(lines, /Hit Dice\s*[—–-]\s*(\d+)\s*\/\s*(\d+)/i);
    const insp = worldFind(lines, /Inspiration\s*[—–-]\s*(\d+)\s*\/\s*(\d+)/i);
    const lvl = worldFind(lines, /(?:^|\|\s*)Level:\s*(\d+)/i);
    const ac = worldFind(lines, /(?:^|\|\s*)AC:\s*(\d+)/i);
    const arc = worldFind(lines, /^Arc:\s*(.+)$/i);
    const canon = worldFind(lines, /(?:^|\|\s*)Canon:\s*([^|]+)/i);
    const diff = worldFind(lines, /(?:^|\|\s*)Difficulty:\s*([^|]+)/i);
    const tad = worldFind(lines, /^Tadpole:\s*([^|]+)/i);
    const powers = worldFind(lines, /(?:^|\|\s*)Powers:\s*([^|]+)/i);
    const gold = worldFind(lines, /(?:^|[|·]\s*)Gold\s*[—–-]\s*([\d,]+)/i);
    const cond = worldFind(lines, /^Condition:\s*(.+)$/i);
    const standing = worldFind(lines, /^Standing:\s*(.+)$/i);
    const approval = worldFind(lines, /(?:^|\|\s*)Approval:\s*([^|]+)/i);
    const urge = worldFind(lines, /^Dark Urges?:\s*(.+)$/i);
    const pacts = worldFind(lines, /^Pacts?:\s*(.+)$/i);
    const pair = m => m ? { cur: worldNum(m[1]), max: worldNum(m[2]) } : null;
    return {
        level: lvl ? Number(lvl[1]) : null, ac: ac ? Number(ac[1]) : null,
        hp: pair(hp), xp: pair(xp), hitDice: pair(hd), inspiration: pair(insp),
        arc: arc ? arc[1].trim() : null, canon: canon ? canon[1].trim() : null, difficulty: diff ? diff[1].trim() : null,
        tadpole: tad ? tad[1].trim() : null, powers: powers ? powers[1].trim() : null,
        gold: gold ? worldNum(gold[1]) : null, condition: cond ? cond[1].trim() : null,
        standing: standing ? standing[1].trim() : null, approval: approval ? approval[1].trim() : null,
        urge: urge ? urge[1].trim() : null, pacts: pacts ? pacts[1].trim() : null,
        timeline: bg3Timeline(chatId, lines)
    };
}

/** Does this HUD belong to a story where time can run backwards (Return by Death, Undertale's SAVE and RESET)? */
function hudCanRewind(hud) {
    if (!hud) return false;
    const lines = worldLines(hud);
    const w = worldOf(lines);
    return w === 'rezero' || w === 'undertale' || lines.some(l => /Return by Death|^(Deaths|Default Save Point|Save Point):|^\[?SAVE:|^Resets?:/i.test(l));
}
// What a bot's core assumes its protagonist always carries and keeps off the HUD unless its status matters.
// Classroom of the Elite §4.7: "Standard issue (uniform, student ID, phone, dorm key, textbooks) is assumed".
const WORLD_STANDARD_ISSUE = {
    cote: { items: ['School uniform', 'Student ID', 'Student phone', 'Dorm key', 'Textbooks'], device: 'Student phone',
        note: 'Standard issue. The bot assumes every student carries these and puts one on the HUD only when something happens to it (confiscated, cracked, torn).' }
};
function worldStandardIssue(hud) { try { return hud ? WORLD_STANDARD_ISSUE[worldOf(worldLines(hud))] || null : null; } catch { return null; } }
const WORLD_LABEL = { rezero: 'Re:Zero', overlord: 'Overlord', cote: 'Classroom of the Elite', mushoku: 'Mushoku Tensei', undertale: 'Undertale', darksouls: 'Dark Souls', skyrim: 'Skyrim', scp: 'SCP Foundation', potter: 'Harry Potter', bg3: "Baldur's Gate 3" };
const RZ_RANKS = ['Lesser', 'Quasi', 'Full', 'Great', 'Sovereign'];
const MT_MARTIAL = ['Beginner', 'Intermediate', 'Advanced', 'Saint', 'King', 'Emperor', 'God'];
const MT_MAGIC = ['Elementary', 'Intermediate', 'Advanced', 'Saint', 'King', 'Emperor', 'God'];
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

function worldLines(hud) { return hud ? hud.lines.map(l => String(l.text || '').replace(/^\s*[-*]\s+/, '').trim()).filter(Boolean) : []; }

/** Which of the four bots this HUD belongs to, or null. */
function worldOf(lines) {
    const t = lines.join('\n');
    const s = {
        rezero: 2 * /^(Deaths|Witch's Scent|Default Save Point|Save Point):/m.test(t) + /\[(AUTHORITY|SPIRIT CONTRACT|MENTAL COUNCIL)\b/i.test(t) + 2 * /World of Re:Zero/i.test(t) + /Lugunica|Now Playing: \[REEL:|Arc 0\s*[\u2014\u2013-]\s*Part/i.test(t) + /^Od Integrity:|^Magic: [^|]+\| Gate:/m.test(t),
        overlord: 2 * /\b(Overall Lvl|Racial Lvl|Job Lvl)\b/i.test(t) + /^Karma:/m.test(t) + /Super-Tier Slots:|Origin: (YGGDRASIL|New World)/i.test(t) + /Great Tomb of Nazarick|The New World \u2192/i.test(t),
        cote: 2 * /^Cohort:/m.test(t) + /^Standings\b/m.test(t) + /^(Private Points|Surveillance):/m.test(t) + /\[(SCHOOL DATABASE|THE GODMOTHER)\b/.test(t) + 2 * /The ANHS Program|Advanced Nurturing/i.test(t),
        mushoku: 2 * /^Year: K\./m.test(t) + /^Mana Capacity:/m.test(t) + 2 * /Six-Faced World/i.test(t) + /\[HITOGAMI:|^Martial Style:|^Magic School:|^Touki:/m.test(t),
        undertale: 2 * /^(LV|LOVE):\s*\d+/m.test(t) + /^SOUL:/m.test(t) + /^Route:/m.test(t) + 2 * /\bThe Underground\b|Snowdin|Waterfall|Hotland|New Home|Mt\.? Ebott/i.test(t),
        darksouls: 2 * /(^|\|\s*)Souls:\s*[\d,]+/m.test(t) + /Estus/i.test(t) + /^(Bonfire|Last Bonfire):/m.test(t) + /Humanity:|Hollowing|\bEmbered\b/i.test(t) + 2 * /Lordran|Lothric|Drangleic|Firelink|Age of Fire|Kiln of the First Flame/i.test(t),
        scp: 2 * /^Weissnacht:/m.test(t) + /^The Coin:/m.test(t) + /^(Household|Team):/m.test(t) + /\bSCP-\d{3,4}\b|\bFoundation\b|#4666\d+/i.test(t),
        potter: 2 * /^House Points:/m.test(t) + /^Wand:/m.test(t) + /^Studies:/m.test(t) + 2 * /The Wizarding World/i.test(t) + /^Year \d\s*\/\s*7\b|\bHogwarts\b|\bHouse:\s*(Gryffindor|Hufflepuff|Ravenclaw|Slytherin|Unsorted)\b/im.test(t),
        bg3: 2 * /^Tadpole:/m.test(t) + /^Canon:|\bIllithid\b|Nautiloid|Githyanki|Dark Urge/i.test(t) + 2 * /Baldur'?s Gate|Forgotten Realms|Faer[uú]n|Avernus|Sword Coast/i.test(t) + /^Arc: Act (?:I{1,3}|EP)\b/m.test(t),
        skyrim: 2 * /\bMagicka\b/i.test(t) + /Dragon Souls:/i.test(t) + /^Shouts?:/m.test(t) + /Standing Stone/i.test(t) + 2 * /\bSkyrim\b|Tamriel|Whiterun|Solitude|Windhelm|Riften|Markarth/i.test(t)
    };
    let best = null, top = 1;
    for (const [k, v] of Object.entries(s)) if (v > top) { best = k; top = v; }
    return best;
}

function worldFind(lines, re) { for (const l of lines) { const m = l.match(re); if (m) return m; } return null; }
function worldAll(lines, re) { return lines.map(l => l.match(re)).filter(Boolean); }
const worldNum = (v) => { const n = Number(String(v || '').replace(/[,\s]/g, '')); return Number.isFinite(n) ? n : null; };

// ── Expansions read from the bots' own lorebooks (rulebooks included) ──

/** A lore-pool entry found by what its first lines say. */
function worldPoolEntry(chatId, re) {
    const pool = lorePool.get(chatId);
    return pool ? pool.entries.find(e => re.test(String(e.content || '').slice(0, 400))) : null;
}

/** Stage tables from a HUD module: "100% - 81%: Status: Stage 1: The Hero (…)" or "Stage 1 (Helpful Mentor): 10% – 20%". */
function worldStages(chatId, marker) {
    const e = worldPoolEntry(chatId, marker);
    if (!e) return null;
    const out = [];
    for (const raw of e.content.split('\n')) {
        const l = raw.replace(/\*\*/g, '').replace(/^\s*[*-]\s*/, '').trim();
        let m = l.match(/^(\d{1,3})%\s*(?:[-\u2013]\s*(\d{1,3})%)?\s*:\s*Status:\s*Stage\s*(\d)\s*:\s*([^(]+?)\s*(?:\(([^)]+)\))?$/i);
        if (m) { out.push({ stage: Number(m[3]), name: m[4].trim(), hi: Number(m[1]), lo: m[2] ? Number(m[2]) : Number(m[1]), note: m[5] || null }); continue; }
        m = l.match(/^Stage\s*(\d)\s*\(([^)]+)\)\s*:\s*(\d{1,3})%\s*(?:[-\u2013]\s*(\d{1,3})%)?/i);
        if (m) out.push({ stage: Number(m[1]), name: m[2].trim(), lo: Number(m[3]), hi: m[4] ? Number(m[4]) : Number(m[3]), note: null });
    }
    return out.length ? out.sort((a, b) => a.stage - b.stage) : null;
}

/** Re:Zero: what each Gate and Pool rank means, from the Magic module's own tables. */
function rzRankTables(chatId) {
    const e = worldPoolEntry(chatId, /MAGIC & GATE CHECK/i);
    if (!e) return null;
    const out = { gate: {}, pool: {} };
    let into = null;
    for (const raw of e.content.split('\n')) {
        if (/GATE QUALITY/i.test(raw)) into = 'gate';
        else if (/MANA POOL/i.test(raw)) into = 'pool';
        else if (/HUD INJECTION/i.test(raw)) into = null;
        const m = raw.match(/\[(SS|[A-FS])-Rank\]\s*-\s*(.+)$/);
        if (into && m) out[into][m[1]] = m[2].trim();
    }
    return out;
}

const RZ_ELEMENT_ENTRY = { fire: /Temperature Magic \(Hi\)/i, water: /Water Magic \(Mizu\)/i, earth: /Earth Magic \(Tsuchi\)/i, wind: /Wind Magic \(Kaze\)/i, yin: /Yin Magic \(In\)/i, yang: /Yang Magic \(Y[o\u014D]\)/i };
/** Re:Zero: an element's spell series, from the magic lorebook. */
function rzSpells(chatId, element) {
    const re = RZ_ELEMENT_ENTRY[String(element || '').toLowerCase().trim()];
    const e = re ? worldPoolEntry(chatId, re) : null;
    if (!e) return null;
    const series = [];
    let cur = null;
    for (const raw of e.content.split('\n')) {
        const h = raw.match(/^##\s*\**\s*(.+?)\s*\**\s*$/);
        if (h && !/Core Definition/i.test(h[1])) { cur = { name: h[1].replace(/\*+/g, '').trim(), spells: [] }; series.push(cur); continue; }
        const s = raw.match(/^\s*[*-]\s+\*\*(.+?)\*\*\s*[\u2013\u2014-]\s*(.+)$/);
        if (s && cur) cur.spells.push({ name: s[1].trim(), text: s[2].trim().replace(/\s+/g, ' ').slice(0, 110) });
    }
    return series.filter(x => x.spells.length).slice(0, 6);
}

/** Re:Zero: what each spirit rank is, from the spirits lorebook ("RANK 3 — SPIRIT (normal grade). …"). */
function rzSpiritRanks(chatId) {
    const pool = lorePool.get(chatId);
    if (!pool) return null;
    const out = {};
    const names = { 1: 'Lesser', 2: 'Quasi', 3: 'Full', 4: 'Great', 5: 'Sovereign' };
    for (const e of pool.entries) {
        const m = String(e.content || '').match(/^RANK (\d) \u2014 [^.]+\.\s*([^.]+\.)/);
        if (m && names[m[1]]) out[names[m[1]]] = m[2].trim();
    }
    return Object.keys(out).length ? out : null;
}

/** Overlord: a tradition's spells by tier, from the magic core ("### 3rd Tier", "- **Animate Dead** — …"). */
function ovTraditionSpells(chatId, tradition, lv) {
    const pool = lorePool.get(chatId);
    if (!pool) return null;
    const key = (String(tradition).match(/\(([^)]+)\)/) || [null, tradition])[1].trim().toLowerCase();
    const cand = pool.entries.filter(e => /###\s*(\d+(?:st|nd|rd|th)|Super)[- ]?Tier/i.test(e.content || ''));
    const keyRe = loreEscapeRe(key);
    const e = cand.find(x => new RegExp(`\\*\\*System:\\*\\*[^\\n]*\\b${keyRe}\\b`, 'i').test(x.content.slice(0, 200)))
        || cand.find(x => new RegExp(`^##\\s*${keyRe}\\b[^\\n]*Complete Spell List`, 'im').test(x.content.slice(0, 300)));
    if (!e) return null;
    const tiers = [];
    let cur = null;
    for (const raw of e.content.split('\n')) {
        const h = raw.match(/^###\s*(?:(\d+)(?:st|nd|rd|th)|(Super))[- ]?Tier/i);
        if (h) { cur = { tier: h[2] ? 11 : Number(h[1]), spells: [] }; tiers.push(cur); continue; }
        const s = raw.match(/^\s*-\s+\*\*(.+?)\*\*/);
        if (s && cur) cur.spells.push(s[1].trim());
    }
    return tiers.filter(t => t.spells.length && t.tier <= lv).map(t => ({ tier: t.tier, spells: t.spells }));
}

/** Overlord: the Being Framework's own rules, checked against the HUD. */
function ovFrameworkChecks(w) {
    const out = [];
    if (w.overall !== null && w.overall > 100) out.push(`Overall Lvl ${w.overall} is above the 100-level cap.`);
    const classSum = w.classes.reduce((a, c) => a + c.lv, 0);
    if (w.job !== null && w.classes.length && classSum !== w.job) out.push(`The job classes add up to ${classSum}, but Job Lvl says ${w.job}.`);
    for (const c of w.classes) {
        const cap = c.info && c.info.max ? c.info.max : 15;
        if (c.lv > cap) out.push(`${c.name} is at ${c.lv}, above its cap of ${cap}${c.info ? ` (${c.info.tier})` : ' (no class tier goes past 15)'}.`);
    }
    if (/humanoid/i.test(w.category || '') && w.racialSum > 0) out.push('Humanoids never have racial levels.');
    for (const t of w.traditions || []) if (t.lv >= 11 && w.job !== null && w.job < 71) out.push(`${t.name} is at LV ${t.lv}, but LV 11 needs Job Lvl 71+ (Job Lvl is ${w.job}).`);
    if (w.job !== null) {
        const slots = w.job >= 100 ? 4 : w.job >= 91 ? 3 : w.job >= 81 ? 2 : w.job >= 71 ? 1 : 0;
        if (w.superTier && w.superTier.max !== slots) out.push(`Super-Tier shows ${w.superTier.max} daily slot${w.superTier.max === 1 ? '' : 's'}; Job Lvl ${w.job} gives ${slots}${slots ? '' : ' (the line is omitted below Job Lvl 71)'}.`);
    }
    return out;
}

/** A short description of an ability from the chat's own lorebook — never a module's rulebook, never a secret. */
function worldLore(chatId, name) {
    const pool = lorePool.get(chatId);
    if (!pool || !name) return null;
    const n = String(name).toLowerCase();
    let best = null;
    for (const e of pool.entries) {
        if (!e.content || /^\s*\[(SYSTEM LOGIC|HMS_|CLASS:|PIN:|SECRET|NON-CANONICAL)/i.test(e.content) || /^\s*#*\s*\[?SECRET\b/i.test(e.content)) continue;
        // A module's rulebook ("[HEALING \u2014 CURSE-INFLICTED WOUNDS]", "[CONDITION \u2014 BURNS]") is how the engine runs it, not what it is.
        if (/^\s*\*{0,2}\[(?!LORE\b)[A-Z][A-Z0-9 &'\/:-]*\s[\u2014\u2013-]\s[^\]]*\]/.test(e.content)) continue;
        const hit = (e.key || []).find(k => { const kk = k.toLowerCase().trim(); return kk.length >= 4 && (n === kk || n.includes(kk) || kk.includes(n)); });
        if (!hit) continue;
        const score = hit.length + (n === hit.toLowerCase() ? 100 : 0) + (e.content.trim().toLowerCase().startsWith(n) ? 50 : 0);
        if (!best || score > best.score) best = { score, e };
    }
    if (!best) return null;
    const text = best.e.content.replace(/^#+\s.*$/m, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
    return text.length > 280 ? text.slice(0, 277).replace(/\s+\S*$/, '') + '\u2026' : text;
}

function worldReZero(chatId, lines, st) {
    const deaths = worldFind(lines, /^Deaths:\s*(\d+)/i);
    const scent = worldFind(lines, /^Witch's Scent:\s*(?:Lv\.?\s*)?(.+)$/i);
    const save = worldFind(lines, /^(?:Default )?Save Point:\s*(.+)$/i);
    const authorities = worldAll(lines, /^\[AUTHORITY:\s*([^\]]+?)\s*\](?:\s*\(([^)]+)\))?/i).map(m => {
        const raw = m[1];
        const d = raw.match(/^(.+?)\s*-\s*(Dormant|Awakening)(?::\s*(.+))?$/i);
        const name = d ? d[1].trim() : raw.trim();
        return { name, state: d ? d[2] : (m[2] || 'Awakened'), power: d && d[3] ? d[3].trim() : null, lore: worldLore(chatId, name) };
    });
    const protections = worldAll(lines, /^\[DIVINE PROTECTION:\s*([^\]]+?)\s*\]/i).map(m => ({ name: m[1].replace(/\s*\((?:Active|Dormant)\)$/i, '').trim(), lore: worldLore(chatId, m[1]) }));
    const contracts = worldAll(lines, /^\[SPIRIT CONTRACT:\s*([^|\]]+?)\s*\|\s*RANK:\s*([A-Za-z]+)\s*\]/i).map(m => {
        const rank = RZ_RANKS.find(r => r.toLowerCase() === m[2].toLowerCase()) || m[2];
        return { name: m[1].trim(), rank, step: RZ_RANKS.indexOf(rank) };
    });
    const cm = worldFind(lines, /^\[MENTAL COUNCIL:\s*([^\]]+)\]/i);
    const council = cm ? cm[1].split(/\s*,\s*/).map(x => { const k = x.match(/^(.+?)\s*\(([^)]+)\)$/); return k ? { name: k[1].trim(), sin: k[2].trim() } : { name: x.trim(), sin: null }; }) : [];
    let theater = null;
    const np = worldFind(lines, /^Now Playing:\s*\[REEL:\s*([^\]]+)\](?:\s*\|\s*Scene:\s*(.+))?$/i);
    if (np || worldFind(lines, /^Game Mode:.*\bWHDAAA\b/i)) {
        const code = np ? np[1].trim() : null;
        const k = code ? code.match(/^S(\d+)E(\d+)(?:-([A-Z]+))?$/i) : null;
        const aud = worldFind(lines, /^Audience:\s*(.+)$/i);
        const star = worldFind(lines, /^Screen Star:\s*(.+)$/i);
        const mem = worldFind(lines, /^Memory:\s*(.+)$/i);
        theater = { reel: code, season: k ? Number(k[1]) : null, episode: k ? Number(k[2]) : null, cut: k && k[3] ? k[3] : null, scene: np && np[2] ? np[2].trim() : null,
            audience: aud ? aud[1].split(/\s*,\s*/).filter(Boolean) : [], star: star ? star[1].trim() : null, memory: mem ? mem[1].trim() : null };
    }
    const yr = worldFind(lines, /^Year:\s*(-?\d+)\s*(?:\||$)/i);
    const part = worldFind(lines, /Arc 0\s*[\u2014\u2013-]\s*Part\s*(\d)\s*:\s*(.+)$/i);
    const arc0 = yr && Number(yr[1]) <= 0 && Number(yr[1]) >= -20 ? { year: Number(yr[1]), part: part ? Number(part[1]) : null, partName: part ? part[2].trim() : null, marks: RZ_ARC0_MARKS.map(([y, t]) => ({ year: y, text: t })) } : null;
    const c = isPlainObject(st.chapters) ? st.chapters : null;
    const loops = c ? c.list.filter(x => x.kind === 'loop') : [];
    const open = loops.find(x => x.status === 'open');
    const mg = worldFind(lines, /^Magic:\s*([^|]+?)\s*\|\s*Gate:\s*([^|]+?)\s*\|\s*Pool:\s*(.+)$/i);
    let magic = null;
    if (mg) {
        const tables = rzRankTables(chatId);
        const rankOf = (s) => (String(s).match(/\b(SS|[A-FS])-Rank\b/) || [])[1] || null;
        const gateRank = rankOf(mg[2]), poolRank = rankOf(mg[3]);
        const elements = mg[1].split(/\s*[\/,&]\s*|\s+and\s+/i).map(x => x.trim()).filter(Boolean);
        magic = { elements, gate: mg[2].trim(), gateRank, gateMeans: tables && gateRank ? tables.gate[gateRank] || null : null,
            pool: mg[3].trim(), poolRank, poolMeans: tables && poolRank ? tables.pool[poolRank] || null : null,
            spells: elements.map(el => ({ element: el, series: rzSpells(chatId, el) || [] })).filter(x => x.series.length) };
    }
    const ranks = contracts.length ? rzSpiritRanks(chatId) : null;
    if (ranks) for (const k of contracts) k.means = ranks[k.rank] || null;
    const aff = worldFind(lines, /^Spirit Affinity:\s*(.+)$/i);
    const stageLine = (re, marker) => {
        const m = worldFind(lines, re);
        if (!m) return null;
        const pct = Number(m[1]);
        const stages = worldStages(chatId, marker) || [];
        const named = (m[2].match(/Stage\s*(\d)/i) || [])[1];
        const cur = named ? Number(named) : (stages.find(s => pct <= s.hi && pct >= s.lo) || {}).stage || null;
        return { pct, text: m[2].trim(), stage: cur, stages };
    };
    const od = stageLine(/^Od Integrity:\s*(\d{1,3})%\s*\|\s*Status:\s*(.+)$/i, /OD INTEGRITY HUD MODULE/i);
    const corruption = stageLine(/^Corruption:\s*(\d{1,3})%\s*\|\s*Stage:\s*(.+)$/i, /CORRUPTION HUD MODULE/i);
    const curses = worldAll(lines, /^\[CURSE:\s*([^\]]+)\]/i).map(m => ({ name: m[1].trim(), lore: worldLore(chatId, m[1]) }));
    return {
        magic, affinity: aff ? aff[1].trim() : null, od, corruption, curses,
        deaths: deaths ? Number(deaths[1]) : null, scent: scent ? scent[1].trim() : null, savePoint: save ? save[1].trim() : null,
        authorities, protections, contracts, council, theater, arc0,
        loops: { tracking: !!chapCfg().loops, current: open ? open.loopNo : null, since: open && open.start ? open.start.time : null,
            ended: loops.filter(x => x.status === 'closed').slice(-8).reverse().map(x => ({ no: x.loopNo, title: x.title, ended: x.ended || null })),
            known: c ? c.knowledge.length : 0 }
    };
}

/** A job class's tier and level cap, read from the class's own lorebook entry. */
function worldClassInfo(chatId, name) {
    const pool = lorePool.get(chatId);
    if (!pool || !name) return null;
    const n = String(name).toLowerCase().trim();
    for (const e of pool.entries) {
        if (!e.content || !/Class Tier:/i.test(e.content)) continue;
        if (!(e.key || []).some(k => k.toLowerCase().trim() === n)) continue;
        const m = e.content.match(/Class Tier:\s*([^|\n]+?)\s*\|\s*Max Level:\s*(\d+)/i);
        if (m) return { tier: m[1].trim(), max: Number(m[2]), legendary: /legendary/i.test(m[1]) };
    }
    return null;
}

function worldOverlord(chatId, lines) {
    const race = worldFind(lines, /^Race:\s*([^|]+?)\s*\|\s*Racial Lvl:\s*([^|]+?)\s*\|\s*Origin:\s*(.+)$/i);
    const cls = worldFind(lines, /^Classes:\s*([^|]+?)\s*\|\s*Job Lvl:\s*(\d+)\s*\|\s*Overall Lvl:\s*(\d+)/i);
    const tiers = (s) => String(s || '').split(/\s*\/\s*/).map(x => { const m = x.match(/^(.+?)\s*\((\d+)\)$/); return m ? { name: m[1].trim(), lv: Number(m[2]) } : null; }).filter(Boolean);
    const racial = race ? tiers(race[2]) : [];
    const classes = cls ? tiers(cls[1]).map(t => ({ ...t, info: worldClassInfo(chatId, t.name) })) : [];
    const sys = worldFind(lines, /^System:\s*(.+)$/i);
    const traditions = sys ? sys[1].split(/\s*\|\s*/).map(x => { const m = x.match(/^(.+?)\s+LV\s*(\d+)$/i); return m ? { name: m[1].trim(), lv: Number(m[2]) } : null; }).filter(Boolean) : [];
    const job = cls ? Number(cls[2]) : null, overall = cls ? Number(cls[3]) : null;
    const racialSum = racial.reduce((a, t) => a + t.lv, 0);
    const karma = worldFind(lines, /^Karma:\s*([-+]?[\d,]+)\s*(?:\(([^)]+)\))?/i);
    const st = worldFind(lines, /^Super-Tier Slots:\s*(\d+)\s*\/\s*(\d+)(?:\s*\|\s*Cooldown:\s*(.+))?/i);
    const adv = worldFind(lines, /^Adventurer:\s*([^|]+?)(?:\s*\|\s*Team:\s*(.+))?$/i);
    const worker = worldFind(lines, /^Worker:\s*(.+)$/i);
    const role = worldFind(lines, /^Role:\s*(.+)$/i);
    const rc = race ? race[1].match(/^(.+?)\s*\(([^)]+)\)$/) : null;
    return {
        race: race ? (rc ? rc[1].trim() : race[1].trim()) : null, category: rc ? rc[2].trim() : null, origin: race ? race[3].trim() : null,
        racial, classes, job, overall, traditions,
        levelsAddUp: overall === null || !racial.length || job === null ? null : racialSum + job === overall,
        racialSum,
        karma: karma ? { value: worldNum(karma[1]), label: karma[2] ? karma[2].trim() : null } : null,
        superTier: st ? { cur: Number(st[1]), max: Number(st[2]), cooldown: st[3] ? st[3].trim() : null } : null,
        adventurer: adv ? { rank: adv[1].trim(), team: adv[2] ? adv[2].trim() : null } : null,
        worker: worker ? worker[1].trim() : null, role: role ? role[1].trim() : null,
        worldItems: worldAll(lines, /^\[WORLD ITEM:\s*([^\]]+)\]/i).map(m => ({ name: m[1].trim(), lore: worldLore(chatId, m[1]) }))
    };
}

function worldOverlordFull(chatId, lines) {
    const w = worldOverlord(chatId, lines);
    for (const t of w.traditions) t.spells = ovTraditionSpells(chatId, t.name, t.lv) || [];
    w.checks = ovFrameworkChecks(w);
    return w;
}

/** "Year 1/3 · Month 2/12 · May 14 | 16:40" or "May 14, 23:59" → minutes since the start of that year. */
function coteMinutes(text) {
    const m = String(text || '').match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})\b[^\d]*(\d{1,2}):(\d{2})/i);
    if (!m) return null;
    const month = MONTHS.indexOf(m[1].toLowerCase());
    let day = Number(m[2]) - 1;
    for (let i = 0; i < month; i++) day += DAYS_IN_MONTH[i];
    return day * 1440 + Number(m[3]) * 60 + Number(m[4]);
}

/** The rows of a Standings line: "A 120 (B) \u00B7 C 98 (C)" -> [{ callsign, cp, letter }]. */
function worldStandingRows(text) {
    return text.split(/\s*\u00B7\s*/).map(x => { const m = x.match(/^([A-Z]+)\s+([-\d,]+)\s*\(([A-Z])\)/); return m ? { callsign: m[1], cp: worldNum(m[2]), letter: m[3] } : null; }).filter(Boolean);
}

function worldCote(chatId, lines, st, prevLines, chat = null) {
    const coh = worldFind(lines, /^Cohort:\s*([^|]+?)\s*\|\s*Standing:\s*([^|]+?)\s*\|\s*Seat\s*(\d+)/i);
    const sd = worldFind(lines, /^Standings\s+([\d/]+)\s*[\u2014\u2013-]\s*(.+)$/i);
    const rows = sd ? worldStandingRows(sd[2]) : [];
    const mine = coh ? (coh[1].match(/-([A-Z]+)$/) || [])[1] : null;
    const hist = isPlainObject(st.world) && Array.isArray(st.world.standings) ? st.world.standings : [];
    let prev = sd ? [...hist].reverse().find(h => h.date !== sd[1]) : null;
    if (sd && !prev && Array.isArray(chat)) {
        // No recorded history yet (the opening message, or a chat older than this version): the last
        // HUD in the chat whose Standings carry another date is the reading before this one.
        let seen = 0;
        for (let i = chat.length - 1; i >= 0 && seen < 60; i--) {
            if (chat[i].role !== 'assistant') continue;
            seen++;
            const hh = parseHud(textOf(chat[i].content));
            const m = hh ? worldFind(worldLines(hh), /^Standings\s+([\d/]+)\s*[\u2014\u2013-]\s*(.+)$/i) : null;
            if (!m || m[1] === sd[1]) continue;
            prev = { date: m[1], rows: worldStandingRows(m[2]) };
            break;
        }
    }
    for (const r of rows) { const p = prev ? prev.rows.find(x => x.callsign === r.callsign) : null; r.delta = p && r.cp !== null && p.cp !== null ? r.cp - p.cp : null; r.mine = r.callsign === mine; }
    const pp = worldFind(lines, /^Private Points:\s*([-\d,]+)/i);
    const ppPrev = prevLines ? worldFind(prevLines, /^Private Points:\s*([-\d,]+)/i) : null;
    const surv = worldFind(lines, /^Surveillance:\s*([^(]+?)\s*(?:\(([^)]+)\))?$/i);
    const exam = worldFind(lines, /^Exam:\s*([^|]+?)\s*\|\s*Day\s*(\d+)\s*of\s*(\d+)\s*(?:\|\s*(.+))?$/i);
    const oaa = worldFind(lines, /^OAA\s*[\u2014\u2013-]\s*(.+)$/i);
    const prot = worldFind(lines, /^Protection Point:\s*(.+)$/i);
    const flags = worldAll(lines, /^\[STATUS:\s*([^\]]+)\]/i).map(m => ({ text: m[1].trim(), alarm: /expulsion/i.test(m[1]) }));
    // The Godmother, an inline block
    const gm = worldFind(lines, /^\[THE GODMOTHER\s*[\u2014\u2013-]\s*Lv\s*(\d+)\s*\u00B7\s*([\d,]+)\s*\/\s*([\d,]+)\s*XP\s*\u00B7\s*(\d+)\s*SP\s*\u00B7\s*(\d+)\s*SK\]/i);
    let godmother = null;
    if (gm) {
        const dec = worldFind(lines, /^Decree:\s*(.+?)\s*[\u2014\u2013-]\s*Midnight\s+(.+)$/i);
        const rec = worldFind(lines, /^Reckoning:\s*(.+?)\s*[\u2014\u2013-]\s*Midnight\s*(.+)$/i);
        const owed = worldFind(lines, /^Owed:\s*([\d,]+)/i);
        const stats = worldFind(lines, /^(ACA\s+\d+.*)$/);
        const conds = worldAll(lines, /^(\u2713|\u25B8)?\s*(\d+)\.\s+(.+)$/).map(m => ({ n: Number(m[2]), text: m[3].trim(), state: m[1] === '\u2713' ? 'met' : m[1] === '\u25B8' ? 'active' : 'open' }));
        const now = coteMinutes(lines[0]);
        const due = dec ? coteMinutes(dec[2]) : null;
        godmother = { level: Number(gm[1]), xp: worldNum(gm[2]), xpMax: worldNum(gm[3]), sp: Number(gm[4]), sk: Number(gm[5]),
            stats: stats ? stats[1].split(/\s*\u00B7\s*/).map(x => { const m = x.match(/^([A-Z]{3})\s+(\d+)$/); return m ? { name: m[1], value: Number(m[2]) } : null; }).filter(Boolean) : [],
            // A deadline in January set in December is next year's, not eleven months past.
            decree: dec ? { name: dec[1].trim(), due: dec[2].trim(), minutesLeft: now !== null && due !== null ? ((due - now) < -180 * 1440 ? due - now + 365 * 1440 : due - now) : null } : null,
            conditions: conds, owed: owed ? worldNum(owed[1]) : null, reckoning: rec ? { name: rec[1].trim(), at: rec[2].trim() } : null };
    }
    // The School Database, an inline block
    const db = worldFind(lines, /^\[SCHOOL DATABASE\s*[\u2014\u2013-]\s*(.+)\]$/i);
    let database = null;
    if (db) {
        const stats = [];
        for (const l of lines) for (const m of l.matchAll(/\b(Academics|Judgment|Presence|Physical|Agility|Endurance)\s*\[\s*([A-E][+-]?)\s*([+-]\d+)\s*\]/gi)) stats.push({ name: m[1], grade: m[2], mod: Number(m[3]) });
        const pb = worldFind(lines, /^PB\s*\[\s*([+-]\d+)\s*\](?:\s*\u00B7\s*Proficient:\s*([^\u00B7]+))?(?:\s*\u00B7\s*Deficient:\s*(.+))?$/i);
        const defect = worldFind(lines, /^Defect:\s*(.+?)\s*[\u2014\u2013-]\s*(.+)$/i);
        const split = (s) => String(s || '').split(/\s*,\s*/).map(x => x.trim()).filter(Boolean);
        database = { who: db[1].trim(), stats, pb: pb ? Number(pb[1]) : null, proficient: pb ? split(pb[2]) : [], deficient: pb ? split(pb[3]) : [], defect: defect ? { name: defect[1].trim(), when: defect[2].trim() } : null };
    }
    const cal = (lines[0] || '').match(/Year\s*(\d)\s*\/\s*3\s*\u00B7\s*Month\s*(\d+)\s*\/\s*12\s*\u00B7\s*(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})/i);
    let calendar = null;
    if (cal) {
        const mi = MONTHS.indexOf(cal[3].toLowerCase());
        const dim = DAYS_IN_MONTH[mi];
        const next = MONTHS[(mi + 1) % 12];
        calendar = { year: Number(cal[1]), month: Number(cal[2]), date: `${cal[3]} ${cal[4]}`, next: `${next.charAt(0).toUpperCase() + next.slice(1)} 1`, daysToNext: dim - Number(cal[4]) + 1 };
    }
    return {
        calendar,
        cohort: coh ? coh[1].trim() : null, standing: coh ? coh[2].trim() : null, seat: coh ? Number(coh[3]) : null,
        standings: sd ? { date: sd[1], rows, since: prev ? prev.date : null } : null,
        pp: pp ? { value: worldNum(pp[1]), delta: ppPrev && worldNum(ppPrev[1]) !== null && worldNum(pp[1]) !== null ? worldNum(pp[1]) - worldNum(ppPrev[1]) : null } : null,
        surveillance: surv ? { state: surv[1].trim(), source: surv[2] ? surv[2].trim() : null, watched: !/blind|none|unwatched|dead zone/i.test(surv[1]) } : null,
        exam: exam ? { name: exam[1].trim(), day: Number(exam[2]), of: Number(exam[3]), state: exam[4] ? exam[4].trim() : null } : null,
        oaa: oaa ? oaa[1].split(/\s*\|\s*/).map(x => { const m = x.match(/^(.+?)\s+([A-E][+-]?)$/); return m ? { name: m[1].trim(), grade: m[2] } : null; }).filter(Boolean) : [],
        protection: prot ? prot[1].trim() : null, flags, godmother, database
    };
}

const MT_ABBR = { elem: 0, elementary: 0, beginner: 0, int: 1, intermediate: 1, adv: 2, advanced: 2, saint: 3, king: 4, emperor: 5, god: 6 };
/** The Master Spell Index from the chat's lorebook, as school \u2192 [{ rank, step, spells }]. */
function worldSpellIndex(chatId, marker = /^\s*#+\s*Master Spell Index/i) {
    const pool = lorePool.get(chatId);
    const e = pool ? pool.entries.find(x => marker.test(x.content || '')) : null;
    if (!e) return null;
    const out = {};
    const tri = e.content.match(/###\s*THE TRIANGLE\s*\n+([^\n]+)/i);
    if (tri) Object.defineProperty(out, '_triangle', { value: tri[1].trim(), enumerable: false });
    let school = null;
    for (const raw of e.content.split('\n')) {
        const l = raw.trim();
        const h = l.match(/^#+\s*(?:ATTACK\s*[\u2014\u2013-]\s*)?(.+)$/i);
        if (h && !/Master (Spell|Technique) Index/i.test(l)) { school = h[1].split(/\s+[\u2014\u2013]\s+/)[0].trim().toLowerCase().replace(/\s+system$/, ''); continue; }
        if (!school || !l) continue;
        for (const part of l.split(/\s+\|\s+/)) {
            const m = part.match(/^(Elementary|Intermediate|Advanced|Saint|King|Emperor|God):\s*(.+)$/i);
            if (m) { (out[school] = out[school] || []).push({ rank: m[1], step: MT_ABBR[m[1].toLowerCase()], spells: m[2].split(/\s*\u00B7\s*/).filter(Boolean) }); continue; }
            const s = part.match(/^([A-Z][A-Za-z ]+):\s*(.+)$/);           // "Healing: Healing (Elem) \u00B7 X-Healing (Int)"
            if (s) {
                const sub = s[1].trim().toLowerCase();
                for (const sp of s[2].split(/\s*\u00B7\s*/)) {
                    const k = sp.match(/^(.+?)\s*\((\w+)\)$/);
                    const step = k ? MT_ABBR[k[2].toLowerCase()] : null;
                    if (step === undefined || step === null) continue;
                    const list = (out[sub] = out[sub] || []);
                    let row = list.find(r => r.step === step);
                    if (!row) { row = { rank: MT_MAGIC[step], step, spells: [] }; list.push(row); }
                    row.spells.push(k[1].trim());
                }
            }
        }
    }
    return out;
}

function worldMushoku(chatId, lines, st) {
    const yr = worldFind(lines, /^Year:\s*K\.?\s*(\d+)\s*\|\s*Day:\s*(\d+)(?:\s*\|\s*Time:\s*([\d:]+)\s*(?:\(([^)]+)\))?)?/i);
    const birth = worldFind(lines, /^Birth:\s*K\.?\s*(\d+)\s*\|\s*Race:\s*([^|]+?)\s*\|\s*Age:\s*(\d+)\s*\|\s*Origin:\s*(.+)$/i);
    const adv = worldFind(lines, /^Adventurer:\s*([A-S])-?\s*Rank(?:\s*\|\s*(Solo|Party:\s*([^|]+?)))?(?:\s*\|\s*Clan:\s*(.+))?$/i);
    const one = (re) => { const m = worldFind(lines, re); return m ? m[1].trim() : null; };
    const ladder = (s, ranks) => String(s || '').split(/\s*,\s*/).map(x => {
        const m = x.match(/^(.+?):\s*(.+)$/);
        if (!m) return null;
        const r = ranks.find(k => new RegExp(`\\b${k}\\b`, 'i').test(m[2])) || (/beginner/i.test(m[2]) ? ranks[0] : null);
        return { name: m[1].trim(), rank: m[2].trim(), step: r ? ranks.indexOf(r) : null };
    }).filter(Boolean);
    const hg = worldFind(lines, /^\[HITOGAMI:\s*([^\]]+)\]/i);
    const dreams = hg ? (hg[1].match(/Dreams:\s*(\d+)/i) || [])[1] : null;
    const w = isPlainObject(st.world) ? st.world : {};
    const techIdx = worldSpellIndex(chatId, /^\s*#+\s*Master Technique Index/i);
    return {
        year: yr ? Number(yr[1]) : null, day: yr ? Number(yr[2]) : null, period: yr && yr[4] ? yr[4] : null,
        birth: birth ? Number(birth[1]) : null, race: birth ? birth[2].trim() : null, age: birth ? Number(birth[3]) : null, origin: birth ? birth[4].trim() : null,
        adventurer: adv ? { rank: adv[1], party: adv[3] ? adv[3].trim() : null, solo: !!(adv[2] && /solo/i.test(adv[2])), clan: adv[4] ? adv[4].trim() : null } : null,
        mana: one(/^Mana Capacity:\s*(.+)$/i), casting: one(/^Casting Method:\s*(.+)$/i), touki: one(/^Touki:\s*(.+)$/i),
        manaLore: worldLore(chatId, 'mana capacity'), toukiLore: /^none/i.test(one(/^Touki:\s*(.+)$/i) || 'none') ? null : worldLore(chatId, 'touki'),
        martial: (() => {
            const list = ladder(one(/^Martial Style:\s*(.+)$/i), MT_MARTIAL);
            if (techIdx) for (const m of list) {
                const rows = techIdx[m.name.toLowerCase()] || [];
                m.spells = m.step === null ? [] : rows.filter(r => r.step <= m.step).sort((a, b) => a.step - b.step).map(r => ({ rank: r.rank === 'Elementary' ? 'Beginner' : r.rank, spells: r.spells }));
                m.nextRank = m.step === null ? null : (rows.filter(r => r.step > m.step).sort((a, b) => a.step - b.step).map(r => ({ ...r, rank: r.rank === 'Elementary' ? 'Beginner' : r.rank }))[0] || null);
            }
            return list;
        })(),
        triangle: techIdx && techIdx._triangle ? techIdx._triangle : null,
        magic: (() => {
            const list = ladder(one(/^Magic School:\s*(.+)$/i), MT_MAGIC);
            const idx = worldSpellIndex(chatId);
            let cidx = null;                // the same shape from one-entry-per-spell books and spell indexes
            try { cidx = spellCatalogIndex(chatId); } catch { cidx = null; }
            if (idx || cidx) for (const m of list) {
                const mk = m.name.toLowerCase();
                const rows = (idx && idx[mk] && idx[mk].length ? idx[mk] : null) || (cidx && (cidx[mk] || cidx[spellSchoolKey(m.name)])) || [];
                m.spells = m.step === null ? [] : rows.filter(r => r.step <= m.step).sort((a, b) => a.step - b.step).map(r => ({ rank: r.rank, spells: r.spells }));
                m.nextRank = m.step === null ? null : (rows.filter(r => r.step > m.step).sort((a, b) => a.step - b.step)[0] || null);
            }
            return list;
        })(),
        languages: (one(/^Languages:\s*(.+)$/i) || '').split(/\s*,\s*/).filter(Boolean).map(x => { const m = x.match(/^(.+?)\s*\(([^)]+)\)$/); return m ? { name: m[1].trim(), fluency: m[2].trim() } : { name: x.trim(), fluency: null }; }),
        contracts: one(/^Contracts:\s*(.+)$/i),
        eyes: worldAll(lines, /^\[DEMON EYE:\s*([^\]]+)\]/i).map(m => ({ text: m[1].trim(), lore: worldLore(chatId, m[1].split(/\s*[\u2014\u2013-]\s*/)[0]) })),
        marks: worldAll(lines, /^\[(CURSE|BLESSING):\s*([^\]]+)\]/i).map(m => ({ kind: m[1].toUpperCase(), name: m[2].trim(), lore: worldLore(chatId, m[2]) })),
        drain: (() => { const m = worldFind(lines, /^Drain Syndrome:\s*([^|]+?)(?:\s*\|\s*Onset:\s*(.+))?$/i); return m ? { stage: m[1].trim(), onset: m[2] ? m[2].trim() : null } : null; })(),
        term: (() => { const m = worldFind(lines, /^Term:\s*(.+?)\s*\|\s*Role:\s*(.+)$/i); return m ? { term: m[1].trim(), role: m[2].trim() } : null; })(),
        hitogami: hg ? { state: hg[1].trim(), dreams: dreams ? Number(dreams) : null } : null,
        advice: (Array.isArray(w.advice) ? w.advice : []).slice(-12).reverse()
    };
}

/** The panel payload for the world card, or null when the HUD is not one of the four. */
function worldPanel(chatId, chat, st) {
    if (settings.worldCard === false || !Array.isArray(chat)) return null;
    let msg = null, prevLines = null;
    for (let i = chat.length - 1; i >= 0; i--) {
        const m = chat[i];
        if (m.role !== 'assistant') continue;
        const h = parseHud(textOf(m.content));
        if (!h) continue;
        if (!msg) { msg = { m, h }; continue; }
        prevLines = worldLines(h);
        break;
    }
    if (!msg) return null;
    const lines = worldLines(msg.h);
    const id = worldOf(lines);
    if (!id) return null;
    const bg3Retry = id === 'bg3' && Date.now() - (bg3LoreTryAt.get(chatId) || 0) > 60000;
    if (!lorePool.has(chatId) && chatId !== SANDBOX_ID && (!worldLoreTried.has(chatId) || bg3Retry)) {
        // With the watch off, the pool only fills on the first side call. Read it once now, then repaint.
        // BG3's campaign timeline needs the Canon Clock entries, so it asks again (once a minute) until they arrive.
        worldLoreTried.add(chatId); if (id === 'bg3') bg3LoreTryAt.set(chatId, Date.now());
        loreBuildPoolFromApi(chatId).then(list => { if (list && list.length) pushState(chatId).catch(() => {}); }).catch(() => {});
    }
    const out = { id, label: WORLD_LABEL[id] };
    if (id === 'rezero') Object.assign(out, worldReZero(chatId, lines, st));
    else if (id === 'overlord') Object.assign(out, worldOverlordFull(chatId, lines));
    else if (id === 'cote') Object.assign(out, worldCote(chatId, lines, st, prevLines, chat));
    else if (id === 'mushoku') Object.assign(out, worldMushoku(chatId, lines, st));
    else if (id === 'undertale') Object.assign(out, worldUndertale(chatId, lines));
    else if (id === 'scp') Object.assign(out, worldScp(chatId, lines));
    else if (id === 'potter') Object.assign(out, worldPotter(chatId, lines));
    else if (id === 'darksouls') Object.assign(out, worldDarkSouls(chatId, lines));
    else if (id === 'skyrim') Object.assign(out, worldSkyrim(chatId, lines));
    else if (id === 'bg3') Object.assign(out, worldBg3(chatId, lines));
    // A D&D character sheet some Re:Zero modes print: the D&D card reads it instead of your own numbers.
    const sheet = worldFind(lines, /^\[D&D CHARACTER SHEET\]$/i) ? worldDndSheet(lines) : null;
    if (sheet) out.dndSheet = sheet;
    // HUD lines this card shows in full; the Abilities card leaves them to it.
    out.covers = WORLD_COVERS[id] || [];
    // Inline blocks this card renders in full; the World State shows a pointer instead of repeating them.
    out.blocks = [out.godmother ? 'THE GODMOTHER' : null, out.database ? 'SCHOOL DATABASE' : null, sheet ? 'D&D CHARACTER SHEET' : null].filter(Boolean);
    return out;
}

function worldDndSheet(lines) {
    const head = worldFind(lines, /^Class:\s*([^|]+?)\s*\|\s*Lvl:\s*(\d+)\s*\|\s*PB:\s*([+-]?\d+)/i);
    const stats = worldFind(lines, /^Stats:\s*(.+)$/i);
    const mods = {};
    if (stats) for (const m of stats[1].matchAll(/\b(STR|DEX|CON|INT|WIS|CHA)\s*\[\s*([+-]?\d+)\s*\]/gi)) mods[m[1].toLowerCase()] = Number(m[2]);
    const list = (re) => { const m = worldFind(lines, re); return m ? m[1].split(/\s*,\s*/).map(x => x.trim()).filter(Boolean) : []; };
    const saves = list(/^Saves:\s*(.+)$/i).map(x => x.slice(0, 3).toLowerCase());
    const skills = {};
    for (const x of list(/^Skills:\s*(.+)$/i)) skills[x.replace(/\*+$/, '').trim().toLowerCase()] = /\*$/.test(x) ? 2 : 1;
    if (!head && !Object.keys(mods).length) return null;
    return { klass: head ? head[1].trim() : null, level: head ? Number(head[2]) : null, pb: head ? Number(head[3]) : null, mods, saves, skills };
}

/**
 * A reply read outside the HMS handler (a separate update, a classic reply): what it reports goes into its record (the injuries are
 * there already; the Man-God's advice is added here), and the ledger rebuilds the Injuries list and the World card from the
 * records (226). `chat` and `injuries` are the record's own now; the arguments stay for the callers.
 */
async function readingsAfterReply(chatId, chat, msg, injuries, hitogami) {
    try {
        if (typeof hitogami === 'string' && hitogami) {
            const prev = getSwipeData(msg) || {};
            await setSwipeData(chatId, msg, { ...prev, advice: { text: hitogami, dream: prev.advice && Number.isFinite(prev.advice.dream) ? prev.advice.dream : null } });
        }
    } catch (e) { logW(`[RPG Companion HMS] Could not keep this reply's readings: ${e?.message || e}`); }
    await ledgerSync(chatId, 'reply');
}

