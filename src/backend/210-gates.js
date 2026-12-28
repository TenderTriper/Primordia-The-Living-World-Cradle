// ───────────────────────────── Gates (card progression) ─────────────────────────────
// A character card built with the Creation Kit can carry one gated progression block:
//   [THE FALLEN] — gated progression … PHASE 0 … PHASE N, each behind a trigger event.
// The card owns every phase, trigger and rule. This module reads the block from the lorebook entry the
// character lives in, keeps which phase each character is in (rebuilt from the replies, so a swipe, an
// edit or a Return by Death is always reflected), checks a reported move against the card's own order,
// and hands the position back as memory. It adds no phase and no rule of its own.

// The model-facing words are the card's own ("gated progression", "phase"): in some worlds a Gate is something else (Re:Zero's magic Gate).
const GATE_STATE_HEAD = '[RPG Companion — gated progression]';
const GATE_KIND_LABEL = { required: 'required gate', graded: 'hard gate', auto: 'automatic', optional: 'optional', conditional: 'conditional', standing: 'standing', apex: 'apex', residue: 'end state', permission: 'always open' };
const GATE_FIELD_RE = /^[ \t]*(Trigger|The specific shape|Behaviou?ral shift|What does NOT change|Scope|Capability change|Relationship shift|New pattern|The trap|Voice|Tell|Fires with|What breaks it|Pacing|Exit condition|Exit|Where (?:she|he|they) (?:is|are)|What (?:she|he|they) believes?|What it sounds like|What still bites|The line that closes the arc)[ \t]*:[ \t]*(.*)$/i;
const GATE_HEAD_RE = /^[ \t>*#]*\[([^\]\n]{2,60})\][ \t*]*[—–-]{1,2}[ \t]*gated progression([^\n]*)$/im;
const GATE_PHASE_RE = /^[ \t>*#-]*PHASE[ \t]+(\d{1,2})([A-Z])?[ \t]*[—–-]{1,2}[ \t]*(.*)$/;
const GATE_ALT_RE = /^[ \t>*#-]*PHASE[ \t]+(\d{1,2}[A-Z]?)[ \t]+WITHOUT[ \t]+PHASE[ \t]+(\d{1,2}[A-Z]?)\b/;
const GATE_SECTION_RE = /^[ \t>*#-]*(PATHWAYS|ALTERNATE ROUTE|REVERSAL AND DECAY|CROSS-REFERENCES|GATE QUALITY|PHASE MAP|PHASE[ \t]+\d)/;
const gateEntryCache = new Map();     // entry id + size -> card, so a card is read once
const gateCardCache = new Map();      // chatId -> { at, n, cards }
const gateLoreTried = new Map();      // chatId -> when its books were last read for the panel
/** Whether to read a chat's books now: at most once a minute, so a chat without books is not asked over and over. */
function gateLoreDue(chatId) {
    if (Date.now() - (gateLoreTried.get(chatId) || 0) < 60000) return false;
    gateLoreTried.set(chatId, Date.now());
    if (gateLoreTried.size > 60) gateLoreTried.delete(gateLoreTried.keys().next().value);
    return true;
}
/** The panel was opened before any reply was generated (or the pool was dropped): read the books once, then repaint. */
function lorePoolWake(chatId) {
    if (!chatId || chatId === SANDBOX_ID || lorePool.has(chatId) || !gateLoreDue(chatId)) return;
    loreBuildPoolFromApi(chatId).then(list => { if (list && list.length) pushState(chatId).catch(() => {}); }).catch(() => {});
}

function gateCfg(cfg) {
    const c = (cfg || hmsCfg()).gates || {};
    return { on: c.enabled !== false, confirm: c.confirm === 'ask' ? 'ask' : 'auto', tell: c.tell !== false };
}

/** Names compare without case, accents or a leading article: "Kikyō" is "Kikyo". */
function gateKey(v) {
    return String(v ?? '').normalize('NFD').replace(/\p{M}+/gu, '').replace(/\([^)]*\)/g, ' ').replace(/[^\p{L}\p{N}'’ -]+/gu, ' ')
        .replace(/\s+/g, ' ').trim().toLowerCase().replace(/^(the|a|an)\s+/, '');
}
const gateWords = (k) => String(k || '').split(/[\s-]+/).filter(nameWord);

/**
 * The name a lorebook card gives a person (gated cards and character cards alike): from its "Name:" line (`line`), else the
 * entry's title, else its first keyword; `tidy` is the reader's own clean-up. Only the name is kept, not a [book tag] ("[rezero
 * Characters 8] Eva", the title of an entry with no Name: line), a note after a spaced dash ("Beatrice — Betty in her own
 * mouth, always") or a {{macro}} ("Satella — Tella to {{user}}."): the panel showed those as the person's name and a mention of
 * "characters" counted as a mention of Eva (task 75). `raw` is the name as it was read before: replies written since then and
 * the player's saved gate choices carry it, so the card keeps it as one of its names. Both are read from the entry as it is written (loreWritten).
 */
function loreCardName(entry, line, tidy) {
    const e = loreWritten(entry) || {};
    const clean = (s) => tidy(s).replace(/\{\{[^{}]*\}\}/g, ' ').replace(/\[[^\]\n]*\]/g, ' ').replace(/\s+/g, ' ').trim()
        .split(/\s+(?:[—–]+|-{1,2})\s+/)[0].replace(/[\s.,;:!?]+$/, '').trim();
    let raw = tidy(line);
    if (!raw || raw.length > 60) raw = tidy(e.name || e.comment || (e.key || [])[0] || '');
    const own = clean(line);
    const name = (own.length <= 60 ? own : '') || clean(e.name || e.comment || '') || clean((Array.isArray(e.key) ? e.key : [])[0] || '');
    return { name, raw };
}
function gateClip(s, n) {
    const t = String(s ?? '').replace(/\s+/g, ' ').trim();
    if (t.length <= n) return t;
    const cut = t.lastIndexOf(' ', n);
    return t.slice(0, cut > n * 0.6 ? cut : n).replace(/[\s,;:—–-]+$/, '') + '…';
}
const gateSide = (p) => !!p && (p.kinds.includes('optional') || p.kinds.includes('permission'));

// ── reading a card ──

/** "1 and 2", "1-2", "4 and 5A", "1, 2 and 3" → phase ids. */
function gateIdList(text) {
    const out = [];
    for (const part of String(text || '').split(/\s*(?:,|\band\b|&|\bor\b)\s*/i)) {
        const r = part.match(/^\s*(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})\s*$/i);
        if (r) { for (let n = Number(r[1]); n <= Number(r[2]) && n < 40; n++) out.push(String(n)); continue; }
        const m = part.match(/(\d{1,2})([A-Z])?/);
        if (m) out.push(m[1] + (m[2] || ''));
    }
    return out;
}

/** One phase, from its header (which may wrap over several lines) and the labelled fields under it. */
function gatePhaseBuild(raw) {
    const head = raw.head.trim();
    const nm = head.match(/^([^(:]*)/);
    const name = (nm ? nm[1] : head).replace(/[*_`]+/g, '').replace(/[\s.—–-]+$/, '').trim();
    const groups = [];
    {
        let d = 0, s = -1;
        for (let i = 0; i < head.length; i++) {
            const c = head[i];
            if (c === '(') { if (d === 0) s = i + 1; d++; }
            else if (c === ')' && d > 0) { d--; if (d === 0 && s >= 0) { groups.push(head.slice(s, i).trim()); s = -1; } }
        }
        if (d > 0 && s >= 0) groups.push(head.slice(s).trim());
    }
    const fields = {};
    let key = null;
    for (const ln of raw.body) {
        const t = ln.trim();
        if (!t || /^-{3,}$/.test(t)) { key = null; continue; }
        const fm = t.match(GATE_FIELD_RE);
        if (fm) {
            key = fm[1].toLowerCase().replace('behavioural', 'behavioral');
            if (key === 'exit') key = 'exit condition';
            fields[key] = (fields[key] ? fields[key] + ' ' : '') + fm[2].trim();
            continue;
        }
        if (key) fields[key] += ' ' + t;
    }
    const all = groups.join(' | ');
    let trigger = '';
    const tg = groups.find(g => /\btrigger\s*:/i.test(g));
    if (tg) trigger = tg.slice(tg.search(/\btrigger\s*:/i)).replace(/^trigger\s*:\s*/i, '');
    else {
        const gg = groups.find(g => /^(REQUIRED|SECOND|THIRD|HARD)\s+GATE\b/.test(g) && g.length > 16);
        if (gg) trigger = gg;
    }
    if (!trigger && fields.trigger) trigger = fields.trigger;
    const kindSrc = `${all} | ${trigger.slice(0, 240)}`;
    trigger = trigger.replace(/^\s*(?:(?:REQUIRED|SECOND|THIRD|HARD)\s+GATE)\b(?:,\s*deliberately hard)?[\s:.—–-]*/i, '').trim();
    const bodyText = raw.body.join(' ');
    const kinds = [];
    // "REQUIRED GATE for Phase 4" inside Phase 3's own header names Phase 4's kind, not Phase 3's (Ichika)
    if ([...kindSrc.matchAll(/\bREQUIRED GATE\b(?:\s+(?:for|to|before)\s+Phase\s+(\d{1,2}[A-Z]?))?/g)].some(m => !m[1] || m[1] === `${raw.num}${raw.letter}`)) kinds.push('required');
    if (/\b(SECOND|THIRD|HARD) GATE\b/.test(kindSrc)) kinds.push('graded');
    if (/\bAUTOMATIC\b/.test(all) || /(^|[.;]\s*)automatic\b/i.test(trigger)) kinds.push('auto');
    if (/\bOPTIONAL\b/.test(all) || /\bthis phase is optional\b/i.test(bodyText) || /^\s*optional\b/i.test(trigger)) kinds.push('optional');
    if (/\bCONDITIONAL\b/.test(all)) kinds.push('conditional');
    if (/\bSTANDING\b/.test(all)) kinds.push('standing');
    if (/\bAPEX\b/.test(all)) kinds.push('apex');
    if (/^RESIDUE$/i.test(name) || /\bRESIDUE\b/.test(all) || /end state rather than a phase/i.test(kindSrc)) kinds.push('residue');
    if (/^\s*none\b/i.test(trigger) || /\ba permission, not an unlock\b/i.test(kindSrc)) kinds.push('permission');
    // AUTOMATIC "immediately following Phase 3" follows by itself; "Phase 5 completes" still has to be seen to complete
    const chain = kinds.includes('auto') && !/\b(completes?|completed|resolves?|resolved|has ended|is over|runs? its course)\b/i.test(trigger);
    // what it stands on, in the card's own words
    const need = { all: [], any: [], allPrev: false, said: false };
    const reqSrc = `${all} | ${trigger} | ${fields.trigger || ''}`;
    if (/requires?\s+all\s+(?:the\s+)?(?:previous|earlier|prior)\s+(?:gates|phases)/i.test(reqSrc)) { need.allPrev = true; need.said = true; }
    for (const m of reqSrc.matchAll(/\b(?:requires?|after|following|once)\s+phases?\s+(\d{1,2}[A-Z]?(?:\s*(?:,|and|&|or|-|–|to)\s*\d{1,2}[A-Z]?)*)/gi)) {
        if (/(?:\bnot|n[’']t|\bwithout|\bnever)\s+$/i.test(reqSrc.slice(Math.max(0, m.index - 14), m.index))) continue;   // "does not require Phase 4"
        const ids = gateIdList(m[1]);
        // "Requires Phase 3, or Phase 2 plus …" is one or the other (Airi)
        const alt = reqSrc.slice(m.index + m[0].length, m.index + m[0].length + 40).match(/^\s*,?\s*or\s+phases?\s+(\d{1,2}[A-Z]?)/i);
        if (alt) need.any.push(...ids, alt[1]);
        else if (/\bor\b/i.test(m[1])) need.any.push(...ids); else need.all.push(...ids);
        need.said = true;
    }
    for (const m of reqSrc.matchAll(/\bPhase\s+(\d{1,2}[A-Z]?)\s+(?:completes|has fired|has resolved)\b/gi)) { need.all.push(m[1]); need.said = true; }
    const id = `${raw.num}${raw.letter}`;
    need.all = [...new Set(need.all)].filter(x => x !== id && x !== '0');
    need.any = [...new Set(need.any)].filter(x => x !== id);
    const where = /^[^(]*:/.test(head) ? head.slice(head.indexOf(':') + 1).trim() : (fields['where she is'] || fields['where he is'] || fields['where they are'] || '');
    return {
        id, num: raw.num, letter: raw.letter, name: name || `Phase ${id}`, kinds, need, chain,
        trigger: gateClip(trigger, 320), scope: gateClip(fields.scope || '', 180), pacing: gateClip(fields.pacing || '', 160),
        exit: gateClip(fields['exit condition'] || '', 160), tell: gateClip(fields.tell || '', 160), where: gateClip(where, 200)
    };
}

/** "0 → 1 → 2 → 3 (required gate) → 4A or 4B → 5 (optional). Alternate route: 2 → 5, skipping 3 and 4." */
function gateParseMap(text, ids) {
    const out = { raw: gateClip(text, 400), edges: [], forks: [], notes: {} };
    for (const sentence of String(text || '').replace(/\s+/g, ' ').split(/\.\s+(?=[A-Z])/)) {
        if (!/→|->/.test(sentence)) continue;
        const toks = sentence.split(/\s*(?:→|->|=>)\s*/).map(tok => {
            const note = (tok.match(/\(([^)]*)\)/) || [])[1] || '';
            const bare = tok.replace(/\([^)]*\)/g, ' ').replace(/,.*$/, ' ');
            const nodes = [...bare.matchAll(/(\d{1,2})([A-Z])?(?![a-z\d])/g)].map(m => m[1] + (m[2] || '')).filter(id => ids.has(id));
            return { nodes: /\bor\b/i.test(bare) ? nodes : nodes.slice(-1), note };
        }).filter(t => t.nodes.length);
        for (let i = 0; i < toks.length; i++) {
            if (toks[i].nodes.length > 1) out.forks.push(toks[i].nodes);
            if (toks[i].note && toks[i].nodes.length === 1) out.notes[toks[i].nodes[0]] = toks[i].note;
            if (i) for (const a of toks[i - 1].nodes) for (const b of toks[i].nodes) if (a !== b && !out.edges.some(e => e[0] === a && e[1] === b)) out.edges.push([a, b]);
        }
    }
    return out.edges.length ? out : null;
}

/** The gated block of one card: its name, its phases in order, and what each phase stands on. */
function gateParseBlock(content) {
    const text = String(content || '').replace(/\r\n?/g, '\n');
    const hm = text.match(GATE_HEAD_RE);
    if (!hm) return null;
    const rest = text.slice(hm.index + hm[0].length);
    // the block runs to the next section header: a fenced one, or one on a line of its own above a fence
    const end = rest.search(/\n[ \t]*-{3,}[ \t]*\n[ \t]*\[[^\]\n]{2,80}\][^\n]*\n[ \t]*-{3,}|\n[ \t]*\[[A-Z][A-Z0-9 /&'’—–:-]{2,60}\][ \t]*(?:[—–-][^\n]*)?\n[ \t]*-{3,}/);
    const block = end >= 0 ? rest.slice(0, end) : rest;
    const lines = block.split('\n');
    const raws = [], alts = [];
    let cur = null;
    for (let i = 0; i < lines.length; i++) {
        const alt = lines[i].match(GATE_ALT_RE);
        if (alt) alts.push([alt[1], alt[2]]);
        const m = lines[i].match(GATE_PHASE_RE);
        if (m) {
            let head = m[3];
            const depth = () => (head.match(/\(/g) || []).length - (head.match(/\)/g) || []).length;
            let j = i;
            while (depth() > 0 && j + 1 < lines.length && j - i < 18) { j++; head += ' ' + lines[j].trim(); }
            i = j;
            cur = { num: Number(m[1]), letter: m[2] || '', head, body: [] };
            if (!raws.some(r => r.num === cur.num && r.letter === cur.letter)) raws.push(cur); else cur = null;
            continue;
        }
        if (GATE_SECTION_RE.test(lines[i])) { cur = null; continue; }
        if (cur) cur.body.push(lines[i]);
    }
    if (!raws.length) return null;
    const phases = raws.map(gatePhaseBuild);
    if (!phases.some(p => p.id === '0')) phases.unshift({ id: '0', num: 0, letter: '', name: 'The card as written', kinds: [], need: { all: [], any: [], allPrev: false, said: false }, chain: false, trigger: '', scope: '', pacing: '', exit: '', tell: '', where: '' });
    const ids = new Set(phases.map(p => p.id));
    const mm = block.match(/PHASE MAP[ \t]*:[ \t]*([\s\S]*?)(?:\n[ \t]*\n|$)/i);
    const map = mm ? gateParseMap(mm[1], ids) : null;
    const order = new Map(phases.map((p, i) => [p.id, i]));
    // the map's own words beside a number: (required gate), (automatic), (optional)…
    if (map) for (const [id, note] of Object.entries(map.notes)) {
        const p = phases.find(x => x.id === id);
        if (!p) continue;
        const add = (k) => { if (!p.kinds.includes(k)) p.kinds.push(k); };
        if (/required gate/i.test(note)) add('required');
        if (/automatic/i.test(note)) add('auto');
        if (/optional/i.test(note)) add('optional');
        if (/needs |only if|conditional/i.test(note)) add('conditional');
    }
    // what each phase stands on: what its own header says; else the map's arrows; else the phase before it
    phases.forEach((p, i) => {
        p.need.all = p.need.all.filter(id => ids.has(id));
        p.need.any = p.need.any.filter(id => ids.has(id) || id === '0');
        if (p.id === '0' || p.kinds.includes('permission')) { p.need = { all: [], any: [], allPrev: false, said: p.need.said }; return; }
        if (p.need.allPrev) p.need.all = [...new Set([...p.need.all, ...phases.slice(1, i).filter(x => !gateSide(x) && !x.kinds.includes('residue')).map(x => x.id)])];
        if (p.need.said) return;
        if (map && map.edges.some(e => e[1] === p.id)) {
            // through an optional step, the step before it counts too
            const back = new Set(), walk = (id, depth) => { for (const e of map.edges) if (e[1] === id && !back.has(e[0]) && depth < 12) { back.add(e[0]); const q = phases.find(x => x.id === e[0]); if (q && gateSide(q)) walk(e[0], depth + 1); } };
            walk(p.id, 0);
            p.need.any = [...back];
            return;
        }
        for (let j = i - 1; j >= 1; j--) if (!gateSide(phases[j])) { p.need.all = [phases[j].id]; break; }
    });
    // a road the card itself opens around a phase: either that phase, or what that phase stood on
    for (const [x, y] of alts) {
        const p = phases.find(q => q.id === x), skip = phases.find(q => q.id === y);
        if (!p || !skip || !p.need.all.includes(y)) continue;
        p.need.all = p.need.all.filter(id => id !== y);
        p.need.any = [...new Set([...p.need.any, y, ...(skip.need.all.length ? skip.need.all : ['0'])])];
    }
    const am = block.match(/^[ \t>*#-]*THE ANCHOR[ \t]*:?[ \t]*\n?([\s\S]*?)(?:\n[ \t]*\n|$)/m);
    return { block: hm[1].trim(), tag: hm[2].replace(/^[\s—–-]+/, '').replace(/[\s*]+$/, '').trim(), phases, order, map, forks: map ? map.forks : [], anchor: am ? gateClip(am[1], 220) : '' };
}

/** The phases a card tags content to: "[Phase 6] She does not deny it." belongs to Phase 6 and later. */
function gatePhaseTags(content) {
    const out = new Set();
    for (const m of String(content || '').matchAll(/^[ \t>*-]*\[Phase[ \t]+(\d{1,2})([A-Z])?(?:[ \t]*[-–][ \t]*(\d{1,2}))?\+?\]/gm)) {
        if (m[3]) { for (let n = Number(m[1]); n <= Number(m[3]) && n < 40; n++) out.add(String(n)); } else out.add(m[1] + (m[2] || ''));
    }
    return [...out].sort((a, b) => (parseInt(a, 10) - parseInt(b, 10)) || a.localeCompare(b));
}

/** A lorebook entry that is a character card with a gated block, or the block alone moved off its card. */
function gateParseCard(entry) {
    const content = String((entry && entry.content) || '');
    if (!/gated progression/i.test(content)) return null;
    const b = gateParseBlock(content);
    if (!b) return null;
    const nm = loreWritten(entry).content.match(/^[ \t]*Name[ \t]*:[ \t]*([^\n]+)$/m);
    const tidy = (s) => String(s || '').replace(/\([^)]*\)/g, ' ').replace(/[*_`"“”]+/g, '').replace(/\s*[—–-]+\s*(gated progression|arc evolution).*$/i, '').replace(/\s+/g, ' ').trim();
    const { name, raw } = loreCardName(entry, nm ? nm[1] : '', tidy);
    if (!name) return null;
    const key = gateKey(name);
    if (!key) return null;
    const aliases = [...new Set([name, raw, ...(Array.isArray(entry.key) ? entry.key : [])].map(gateKey).filter(k => k && k.length <= 48 && !/[\\/^$|]/.test(k)))];
    // `was`: the key the card had before task 75, which the player's saved Accept and Dismiss choices name
    const was = gateKey(raw);
    return { key, name, aliases, was: was && was !== key ? was : null, entryId: String(entry.id || ''), tags: gatePhaseTags(content), ...b };
}

/** Every gated card the chat's lorebooks hold. Read once per entry, then kept. */
function gateCards(chatId) {
    const p = chatId ? lorePool.get(chatId) : null;
    if (!p || !Array.isArray(p.entries) || !p.entries.length) return [];
    const c = gateCardCache.get(chatId);
    if (c && c.at === p.at && c.n === p.entries.length) return c.cards;
    const cards = [];
    for (const e of p.entries) {
        if (!e || typeof e.content !== 'string' || e.content.length < 200 || !/gated progression/i.test(e.content)) continue;
        let hash = 5381;   // the whole content, so an edit of the same length is still read again (STA-15)
        for (let i = 0; i < e.content.length; i++) hash = (Math.imul(hash, 33) + e.content.charCodeAt(i)) | 0;
        const ck = `${e.id || ''}:${e.name || e.comment || ''}:${e.content.length}:${(hash >>> 0).toString(36)}`;
        let card = gateEntryCache.get(ck);
        if (card === undefined) {
            try { card = gateParseCard(e); } catch (err) { card = null; logW(`[RPG Companion HMS] Could not read a gated block: ${err?.message || err}`); }
            gateEntryCache.set(ck, card);
            if (gateEntryCache.size > 400) gateEntryCache.delete(gateEntryCache.keys().next().value);
        }
        if (card && !cards.some(x => x.key === card.key)) cards.push(card);
    }
    gateCardCache.set(chatId, { at: p.at, n: p.entries.length, cards });
    while (gateCardCache.size > LORE_POOL_MAX_CHATS) gateCardCache.delete(gateCardCache.keys().next().value);
    return cards;
}

/** Whether this chat has anything for the module to do. */
function gateWanted(chatId) {
    try { return gateCfg().on && gateCards(chatId).length > 0; } catch { return false; }
}

/** The card a reported name belongs to: its name, one of its keys, or the one card that holds every word of it. */
function gateCardFor(cards, name) {
    const k = gateKey(name);
    if (!k || !cards.length) return null;
    const hit = cards.find(c => c.key === k) || cards.find(c => c.aliases.includes(k));
    if (hit) return hit;
    const mine = gateWords(k);
    if (!mine.length) return null;
    const cands = cards.filter(c => {
        const w = new Set(c.aliases.flatMap(gateWords)), own = gateWords(c.key);
        return mine.every(x => w.has(x)) || (own.length > 0 && own.every(x => mine.includes(x)));
    });
    return cands.length === 1 ? cands[0] : null;
}

/** The phase a report means: "2", "Phase 5B", or the phase's own name. A bare number on a lettered phase is its A. */
function gatePhaseOf(card, ref) {
    const s = String(ref ?? '').trim();
    if (!s) return null;
    const m = s.match(/(?:^|[^\d])(\d{1,2})([A-Za-z])?(?![A-Za-z\d])/);
    if (m) {
        const same = card.phases.filter(p => p.num === Number(m[1]));
        if (same.length) return (m[2] && same.find(p => p.letter === m[2].toUpperCase())) || same[0];
    }
    const k = gateKey(s.replace(/^\s*phase\b/i, ''));
    if (!k || /^\d+$/.test(k)) return null;
    return card.phases.find(p => gateKey(p.name) === k) || card.phases.find(p => { const n = gateKey(p.name); return n.length >= 4 && (k.includes(n) || (k.length >= 4 && n.includes(k))); }) || null;
}

/** What the model reported: which gate fired, for whom, and the event. */
function gateNormalize(list) {
    if (!Array.isArray(list)) return null;
    const out = [];
    for (const e of list) {
        if (!isPlainObject(e)) continue;
        const who = partyText(e.who ?? e.name, 60);
        const toRaw = e.to ?? e.phase;
        const to = toRaw === 0 || toRaw === '0' ? '0' : partyText(toRaw, 60);
        if (!who || to === null) continue;
        out.push({ who, to: String(to).replace(/^\s*phase\s+(?=\d)/i, ''), with: partyText(e.with, 60), why: partyText(e.why ?? e.event, 200) });
        if (out.length >= 6) break;
    }
    return out;
}

// ── the position, rebuilt from the replies ──

function gateNeeds(t, p) {
    const has = (id) => id === '0' || t.fired.has(id);
    const miss = p.need.all.filter(id => !has(id));
    const anyOk = !p.need.any.length || p.need.any.some(has);
    return { ok: !miss.length && anyOk, miss, any: anyOk ? [] : p.need.any };
}

/** Whether the card's own order lets this phase fire now. */
function gateCheck(t, ph, msgId) {
    if (ph.kinds.includes('permission')) return { ok: true };
    const n = gateNeeds(t, ph);
    if (!n.ok) {
        const ids = [...n.miss, ...(n.any.length ? [n.any.join(' or ')] : [])];
        return { ok: false, why: `the card asks for Phase ${ids.join(' and ')} first` };
    }
    const fork = (t.card.forks || []).find(f => f.includes(ph.id) && f.some(id => id !== ph.id && t.fired.has(id)));
    if (fork) return { ok: false, why: `Phase ${fork.find(id => id !== ph.id && t.fired.has(id))} already fired, and a fork closes its other branch` };
    if (t.lastFireMsg && t.lastFireMsg === msgId && !ph.kinds.includes('auto')) return { ok: false, why: 'a second gate in one reply: a phase does not move twice in one scene' };
    return { ok: true };
}

/** The phase she is in: the furthest one fired. Something always open is not a place on the road. */
function gateRecur(t) {
    let best = '0', bi = 0;
    for (const id of t.fired.keys()) {
        const p = t.card.phases.find(x => x.id === id);
        if (!p || p.kinds.includes('permission')) continue;
        const i = t.card.order.get(id) ?? -1;
        if (i > bi) { bi = i; best = id; }
    }
    t.cur = best;
}

function gateFire(t, ph, info) {
    t.fired.set(ph.id, { ...info, id: ph.id });
    if (!ph.kinds.includes('permission')) t.lastFireMsg = info.msgId;
    t.pending = t.pending.filter(p => p.to !== ph.id);       // an earlier report of it has come true
    t.log.push({ type: 'fire', id: ph.id, ...info });
    // what the card marks AUTOMATIC follows at once
    let last = ph.id;
    for (let guard = 0; guard < 4; guard++) {
        const nx = t.card.phases.find(p => p.chain && !t.fired.has(p.id) && (p.need.all.includes(last) || p.need.any.includes(last)) && gateNeeds(t, p).ok);
        if (!nx) break;
        const ai = { ...info, why: null, auto: true, forced: false, ref: null, after: last };
        t.fired.set(nx.id, { ...ai, id: nx.id });
        t.log.push({ type: 'fire', id: nx.id, ...ai });
        last = nx.id;
    }
    gateRecur(t);
}

function gateDrop(t, ph, info) {
    const ix = (id) => t.card.order.get(id) ?? -1;
    for (const id of [...t.fired.keys()]) if (ix(id) > ix(ph.id)) t.fired.delete(id);
    t.lastFireMsg = null;
    t.pending = t.pending.filter(p => p.to !== ph.id);
    t.log.push({ type: 'drop', id: ph.id, ...info });
    gateRecur(t);
}

/** The player set the phase by hand: everything past it is taken back, everything it stands on counts as lived. */
function gateApplySet(res, o, turn) {
    const card = res.cards.find(c => c.key === o.who) || gateCardFor(res.cards, o.who);
    if (!card) return;
    const t = res.tracks.get(card.key);
    const ph = card.phases.find(p => p.id === String(o.to));
    if (!ph) return;
    const ix = (id) => card.order.get(id) ?? -1;
    const info = { ref: null, msgId: o.after || null, turn: Math.max(0, turn), clock: null, with: null, why: null, byYou: true };
    for (const id of [...t.fired.keys()]) if (ix(id) > ix(ph.id)) t.fired.delete(id);
    const add = (p, depth) => {
        if (!p || p.id === '0' || t.fired.has(p.id) || depth > 24) return;
        for (const id of p.need.all) add(card.phases.find(x => x.id === id), depth + 1);
        if (p.need.any.length && !p.need.any.some(id => id === '0' || t.fired.has(id))) add(card.phases.find(x => x.id === p.need.any[0]), depth + 1);
        t.fired.set(p.id, { ...info, id: p.id });
    };
    add(ph, 0);
    t.lastFireMsg = null;
    t.log.push({ type: 'set', id: ph.id, ...info });
    gateRecur(t);
}

function gateApplyReport(res, r, e, turn, o) {
    const card = gateCardFor(res.cards, r.who);
    if (!card) return;
    const ph = gatePhaseOf(card, r.to);
    if (!ph) return;
    const t = res.tracks.get(card.key);
    const refFor = (key) => `${e.msg.id}:${e.msg.swipe_id ?? 0}:${key}:${ph.id}`;
    const ref = refFor(card.key), old = card.was ? refFor(card.was) : null;     // old: a choice saved under the card's earlier name
    if (o.dismiss.has(ref) || (old && o.dismiss.has(old))) return;
    const yes = o.accept.has(ref) || !!(old && o.accept.has(old));
    const ix = (id) => card.order.get(id) ?? -1;
    const wk = r.with ? ((o.you.has(lockKey(r.with)) || o.you.has(gateKey(r.with))) ? SIM_YOU : r.with) : null;
    const base = { ref, msgId: e.msg.id, turn, clock: e.clock, with: wk, why: r.why || null };
    if (ph.id === t.cur) return;                                  // said again: nothing moves
    if (ix(ph.id) < ix(t.cur) && (ph.id === '0' || t.fired.has(ph.id))) {
        // a fall back to a phase already lived
        const steps = [...t.fired.keys()].filter(id => ix(id) > ix(ph.id) && !gateSide(card.phases.find(p => p.id === id))).length;
        if (yes || (res.cfg.confirm === 'auto' && steps <= 1)) gateDrop(t, ph, base);
        else t.pending.push({ ...base, type: 'drop', to: ph.id, reason: res.cfg.confirm === 'ask' ? 'waiting for your yes' : `a fall of ${steps} phases at once` });
        return;
    }
    if (t.fired.has(ph.id)) return;
    const chk = gateCheck(t, ph, e.msg.id);
    if (!yes && res.cfg.confirm === 'ask') { t.pending.push({ ...base, type: 'fire', to: ph.id, reason: chk.ok ? 'waiting for your yes' : `waiting for your yes — and ${chk.why}` }); return; }
    if (!yes && !chk.ok) { t.pending.push({ ...base, type: 'fire', to: ph.id, reason: chk.why }); return; }
    gateFire(t, ph, { ...base, forced: yes && !chk.ok });
}

/**
 * Where every gated character stands. The replies are read in order; a reply Return by Death undid no
 * longer counts (the world forgot it), and the player's own corrections are applied where they were made.
 */
function gateFold(chatId, chat, st, opt = {}) {
    const cfg = gateCfg();
    const cards = cfg.on ? gateCards(chatId) : [];
    const tracks = new Map();
    for (const c of cards) tracks.set(c.key, { card: c, fired: new Map(), cur: '0', log: [], pending: [], lastFireMsg: null });
    const res = { cards, tracks, turn: -1, undone: 0, rep: null, cfg };
    if (!cards.length) return res;
    res.know = () => (res.K = res.K || relKnow(chat, st || {}, opt.excludeId || null));      // who is guarded, asked when it is shown or told
    const rep = opt.rep || simReplies(chat, opt.excludeId || null);
    res.rep = rep;
    res.undone = rep.undone.length;
    const you = simYouKeys(opt.userName || null);
    const ops = isPlainObject(st && st.gates) && Array.isArray(st.gates.ops) ? st.gates.ops.filter(isPlainObject) : [];
    const o = { you, accept: new Set(ops.filter(x => x.op === 'accept').map(x => x.ref)), dismiss: new Set(ops.filter(x => x.op === 'dismiss').map(x => x.ref)) };
    const sets = ops.filter(x => x.op === 'set');
    const known = new Set(rep.all.map(e => e.msg.id));
    let turn = -1;
    // H2S-14: a phase set by hand belongs to the swipe of the reply it was set after (one made before swipes were recorded holds on every swipe)
    for (const s of sets) if (!s.after || (!known.has(s.after) && s.after !== opt.excludeId)) gateApplySet(res, s, turn);
    for (const e of rep.all) {
        if (rep.keep.has(e)) {
            turn++;
            for (const r of (Array.isArray(e.d.gates) ? e.d.gates : [])) { try { gateApplyReport(res, r, e, turn, o); } catch { /* one bad entry never stops the rest */ } }
        }
        for (const s of sets) if (s.after === e.msg.id && (!Number.isInteger(s.swipeId) || s.swipeId === (e.msg.swipe_id ?? 0))) gateApplySet(res, s, turn);
    }
    res.turn = turn;
    // a report that later came true, or that is long past, is no longer waiting
    for (const t of tracks.values()) t.pending = t.pending.filter(p => p.to !== t.cur && !(p.type === 'fire' && t.fired.has(p.to)) && turn - p.turn <= 30).slice(-3);
    return res;
}

// ── what the fold looks like: for the panel, for the model, under each reply ──

const gateWith = (w, u) => (w === SIM_YOU ? (u ? `you (${u})` : 'you') : w || null);
const gateAgo = (n) => (n <= 0 ? 'this reply' : `${n} repl${n === 1 ? 'y' : 'ies'} ago`);

/**
 * The gated characters the latest reply reports, from its `lists`. By default the ones it has in the scene (its characters,
 * minds and relations, less anyone it reports from somewhere else): the panel's "here". A name in the newest messages is a
 * mention, not presence: it marked a card "here" on the panel (task 75), and only `gatePresent` counts it.
 */
const GATE_SCENE_LISTS = ['characters', 'minds', 'relations'];
function gateInScene(res, chat, lists = GATE_SCENE_LISTS) {
    const out = new Set();
    if (!res || !res.cards.length) return out;
    const latest = res.rep && res.rep.live.length ? res.rep.live[res.rep.live.length - 1] : null;
    // a mind, relation or present line for someone the reply never shows does not put them in the scene
    let gone = new Map();
    try { gone = sceneAway(chat); } catch { gone = new Map(); }
    if (latest) for (const k of lists) for (const x of (Array.isArray(latest.d[k]) ? latest.d[k] : [])) {
        if (x && x.name && k !== 'party' && k !== 'gates' && gone.has(lockKey(x.name))) continue;
        const c = x && (x.name || x.who) ? gateCardFor(res.cards, x.name || x.who) : null;
        if (c) out.add(c.key);
    }
    return out;
}

/** The gated characters the next reply is likely to include: in the latest reply, or named in the newest messages. */
function gatePresent(res, chat) {
    const out = gateInScene(res, chat, [...GATE_SCENE_LISTS, 'party', 'gates']);
    if (!res || !res.cards.length) return out;
    const recent = ` ${String((chat || []).slice(-4).map(m => textOf(m.content)).join('\n')).normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase().replace(/[^\p{L}\p{N}'’]+/gu, ' ')} `;
    const seen = new Map();          // a name word only counts when one card alone carries it
    for (const c of res.cards) for (const w of new Set(gateWords(c.key))) seen.set(w, (seen.get(w) || 0) + 1);
    for (const c of res.cards) {
        if (out.has(c.key)) continue;
        const names = [...c.aliases, ...gateWords(c.key).filter(w => w.length >= 4 && seen.get(w) === 1)];
        if (names.some(a => a.length >= 3 && recent.includes(` ${a.replace(/-/g, ' ')} `))) out.add(c.key);
    }
    return out;
}

/**
 * What of a gate may be shown or told (Q97-16). Guarded: the card's person or you as relKnow has it, or the card's person and the one
 * the phase fired `with`. Then a phase that reads romantic keeps its number and state only (`hot`), and a romantic `why` goes on any
 * phase. The record and which phase fires are as they are.
 */
function gateVeil(K, who, ph, w = null, msgId = undefined) {
    const guarded = !!K && (K.minor(who) || K.family(who) || K.you(msgId) || (!!w && K.pair(who, w === SIM_YOU ? 'you' : w, false, msgId)));
    const hot = guarded && !!ph && [ph.name, ph.trigger, ph.scope].some(relHotText);
    return { guarded, hot, why: (text) => (text && !(guarded && (hot || relHotText(text))) ? text : null) };
}

function gateTrackView(res, t, present, userName) {
    const card = t.card, K = res.know();
    const phaseOf = (id) => card.phases.find(p => p.id === id);
    const veil = (ph, info) => gateVeil(K, card.name, ph, info && info.with, (info && info.msgId) || undefined);
    const hot = new Set();               // the phases shown by number and state alone
    const phases = card.phases.map(p => {
        const f = t.fired.get(p.id) || null;
        const n = gateNeeds(t, p);
        const closed = !f && (card.forks || []).some(fk => fk.includes(p.id) && fk.some(id => id !== p.id && t.fired.has(id)));
        const state = p.id === t.cur ? 'now' : (f || p.id === '0') ? 'done' : closed ? 'closed' : n.ok ? 'open' : 'locked';
        const v = veil(p, f);
        if (v.hot) hot.add(p.id);
        return {
            id: p.id, name: v.hot ? '' : p.name, kinds: p.kinds, kindText: p.kinds.map(k => GATE_KIND_LABEL[k]).filter(Boolean).join(', '), state,
            trigger: v.hot ? null : p.trigger, scope: v.hot ? null : p.scope,
            needs: state === 'locked' ? [...n.miss, ...(n.any.length ? [n.any.join(' or ')] : [])].join(' and ') : null,
            ago: f ? Math.max(0, res.turn - f.turn) : null, with: f && !v.hot ? gateWith(f.with, null) : null, why: f ? v.why(f.why) : null,
            auto: !!(f && f.auto), byYou: !!(f && f.byYou), forced: !!(f && f.forced)
        };
    });
    const cur = phases.find(p => p.id === t.cur) || phases[0];
    const nameOf = (id) => (card.phases.find(p => p.id === id) || {}).name || '';
    /** A report or a step of the log: its phase's name, the reason and the one it was with, as they may be shown. */
    const said = (id, info) => {
        const v = veil(phaseOf(id), info);
        return { name: v.hot ? '' : nameOf(id), why: v.why(info.why), with: v.hot ? null : gateWith(info.with, null) };
    };
    // a map or an anchor that reads romantic is not shown of somebody guarded
    const guarded = veil(null, null).guarded || [...t.fired.values()].some(f => veil(null, f).guarded);
    const open = (text) => (guarded && relHotText(text) ? null : text);
    const map = card.map ? open(card.map.raw) : null;
    return {
        key: card.key, name: card.name, names: card.aliases, block: card.block, tag: card.tag, anchor: open(card.anchor), hasMap: map !== null, map,
        present, moved: t.fired.size > 0, cur: { id: cur.id, name: cur.name, kindText: cur.kindText, ago: cur.ago, with: cur.with, why: cur.why, auto: cur.auto, byYou: cur.byYou },
        phases, next: phases.filter(p => p.state === 'open' && !p.kinds.includes('permission') && !hot.has(p.id)).map(p => ({ id: p.id, name: p.name, kindText: p.kindText })),
        pending: t.pending.map(p => { const s = said(p.to, p); return { ref: p.ref, type: p.type, to: p.to, toName: s.name, reason: p.reason, why: s.why, with: s.with, ago: Math.max(0, res.turn - p.turn) }; }),
        log: t.log.slice(-6).reverse().map(l => { const s = said(l.id, l); return { type: l.type, id: l.id, name: s.name, ago: Math.max(0, res.turn - l.turn), with: s.with, why: s.why, auto: !!l.auto, byYou: !!l.byYou }; })
    };
}

function gatePanel(chatId, chat, st, userName = null, rep = null) {
    const cfg = gateCfg();
    if (!cfg.on) return null;
    const res = gateFold(chatId, chat, st, { userName, rep });
    if (!res.cards.length) return { on: true, cfg, people: [], pending: 0, cards: 0, undone: 0 };
    const present = gateInScene(res, chat);       // "here" on the panel: in the scene, not only named (task 75)
    const people = [...res.tracks.values()].map(t => gateTrackView(res, t, present.has(t.card.key), userName));
    people.sort((a, b) => (b.pending.length - a.pending.length) || (Number(b.present) - Number(a.present)) || (Number(b.moved) - Number(a.moved)) || a.name.localeCompare(b.name));
    return { on: true, cfg, people, pending: people.reduce((n, p) => n + p.pending.length, 0), cards: res.cards.length, undone: res.undone };
}

function gateLine(res, t, userName, full) {
    const card = t.card, K = res.know();
    const cur = card.phases.find(p => p.id === t.cur) || card.phases[0];
    const f = t.fired.get(t.cur) || null;
    const veil = (ph, info) => gateVeil(K, card.name, ph, info && info.with, (info && info.msgId) || undefined);
    const v = veil(cur, f);
    if (!full) return `${card.name} Phase ${cur.id}${v.hot ? '' : ` ${cur.name}`}`;
    let s = `${card.name} — [${card.block}]: Phase ${cur.id}${v.hot ? '' : `, ${cur.name}`}`;
    if (f) {
        // an automatic step carries the event of the gate it followed
        const src = f.auto && f.after && t.fired.get(f.after) ? t.fired.get(f.after) : f;
        const from = veil(card.phases.find(p => p.id === src.id), src), hot = v.hot || from.hot;
        const w = hot ? null : gateWith(src.with, userName);
        const why = src.why && !((v.guarded || from.guarded) && (hot || relHotText(src.why))) ? src.why : null;
        const how = f.byYou ? 'set by the player' : f.auto ? `followed Phase ${f.after || '?'} by itself, ${gateAgo(res.turn - f.turn)}` : `fired ${gateAgo(res.turn - f.turn)}`;
        s += ` (${how}${w ? `, with ${w}` : ''}${why ? `: ${gateClip(why, 140)}` : ''})`;
    } else s += ' (the card as written: no gate has fired)';
    const ix = (id) => card.order.get(id) ?? -1;
    const before = card.phases.filter(p => p.id !== '0' && p.id !== t.cur && t.fired.has(p.id) && !p.kinds.includes('permission')).map(p => p.id);
    if (before.length) s += `. Lived before it: ${before.join(', ')}`;
    const open = card.phases.filter(p => p.id !== '0' && !t.fired.has(p.id) && !p.kinds.includes('permission') && gateNeeds(t, p).ok && !(card.forks || []).some(fk => fk.includes(p.id) && fk.some(id => id !== p.id && t.fired.has(id)))).filter(p => !veil(p).hot);
    const say = (p) => `Phase ${p.id} ${p.name}${p.kinds.includes('required') ? ' (required gate)' : p.kinds.includes('optional') ? ' (optional)' : ''}`;
    const ahead = open.filter(p => ix(p.id) > ix(t.cur)), behind = open.filter(p => ix(p.id) < ix(t.cur));
    if (ahead.length) s += `. Next on the card: ${ahead.slice(0, 3).map(say).join(' or ')}`;
    if (behind.length) s += `. Passed by, not lived: ${behind.slice(0, 3).map(say).join(', ')}`;
    // what the card tags to a later phase is not true of them yet
    const later = (card.tags || []).filter(id => card.order.has(id) && ix(id) > ix(t.cur) && !t.fired.has(id));
    if (later.length) s += `. Not true of them yet: what the card tags ${later.map(id => `[Phase ${id}]`).join(' ')}`;
    for (const p of t.pending.slice(-1)) s += `. A ${p.type === 'drop' ? 'fall back' : 'move'} to Phase ${p.to} was reported and not taken (${p.reason}): the position above stands`;
    return s + '.';
}

const gateIntro = (res) => `Where each character stands on their own card's gated progression block, kept by the extension from the phases the story has fired. It is memory, not a rule: the card owns every phase, trigger and rule. What a card tags to a later phase has not happened yet.${res.undone ? ' A phase fired in a reply that Return by Death undid is forgotten.' : ''}`;

/** The positions, as memory for the model: the people likely in the next reply in full, the others in a word. */
function gateStateText(res, chat, userName) {
    if (!res || !res.cards.length) return '';
    const present = gatePresent(res, chat);
    const full = [], brief = [];
    for (const t of res.tracks.values()) {
        if (present.has(t.card.key)) full.push(t);
        else if (t.fired.size > 0) brief.push(t);
    }
    if (!full.length && !brief.length) return '';
    const lines = full.slice(0, 8).map(t => `• ${gateLine(res, t, userName, true)}`);
    if (brief.length) lines.push(`Not in the last reply: ${brief.slice(0, 12).map(t => gateLine(res, t, userName, false)).join('; ')}.`);
    return `${GATE_STATE_HEAD}\n${gateIntro(res)}\n${lines.join('\n')}`;
}

/**
 * What to report: asked only while a gated character is around, and worded so that most replies answer []. Prompt 1 (P2): `json` and
 * `rules` are the side-panel rules, `lines` the phases now (`withState`); nobody gated around: null, or with `opt.keep` (asked before:
 * option C) the rules alone.
 */
function gateRequest(res, chat, userName, withState = false, opt = {}) {
    if (!res || !res.cards.length) return null;
    const json = '"phases": [{"who": "name", "to": "phase number", "with": "who it fired for, or null", "why": "the event, one line"}]';
    const rules = '"phases": [] in almost every reply. For a character whose card carries a gated progression block ([THE \u2026] \u2014 gated progression), add an entry only when a phase of that block FIRED in this reply: its trigger event happened on the page, whole, with its price; not a near miss, not talk, not time passing. "to": the phase it moved to, by number ("2", "5B"); "with": the person it fired for when the change is personal; "why": the event in one line. A fall back that the card\'s REVERSAL AND DECAY names is reported the same way, with the lower phase. The card decides.';
    const present = gatePresent(res, chat);
    if (!present.size) return opt.keep ? { json, rules, lines: [], asked: false } : null;
    const lines = withState ? [`Gated cards here, and the phase each is in: ${[...res.tracks.values()].filter(t => present.has(t.card.key)).map(t => `${t.card.name} ${t.cur}`).join('; ')}.`] : [];
    return { json, rules, lines, asked: true };
}

/** The player's own hand on a card's position: accept or dismiss a report, set a phase, undo. Kept per chat. */
async function gateEdit(chatId, p) {
    const st = await getChatState(chatId);
    if (!isPlainObject(st.gates)) st.gates = {};
    const g = st.gates;
    if (!Array.isArray(g.ops)) g.ops = [];
    const text = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
    if (p.op === 'accept' || p.op === 'dismiss') {
        const ref = text(p.ref, 240);
        if (!ref) return;
        g.ops = g.ops.filter(o => o.ref !== ref);
        g.ops.push({ op: p.op, ref, at: Date.now() });
    } else if (p.op === 'set') {
        const who = gateKey(p.who), to = text(p.to, 8);
        if (!who || !to) return;
        let after = null, swipeId = null;
        try { const rep = simReplies(await chatApi.getMessages(chatId)); const last = rep.all.length ? rep.all[rep.all.length - 1] : null; after = last ? last.msg.id : null; swipeId = last ? (last.msg.swipe_id ?? 0) : null; } catch { after = null; swipeId = null; }
        g.ops.push({ op: 'set', who, to, after, ...(after ? { swipeId } : {}), at: Date.now() });
    } else if (p.op === 'reset') {
        const who = p.who ? gateKey(p.who) : null;
        // what was saved under the card's earlier name goes too (task 75)
        let card = null;
        try { card = who ? gateCards(chatId).find(c => c.key === who) : null; } catch { card = null; }
        const keys = [who, card && card.was].filter(Boolean);
        g.ops = who ? g.ops.filter(o => (o.op === 'set' ? !keys.includes(o.who) : !keys.some(k => String(o.ref || '').includes(`:${k}:`)))) : [];
    } else return;
    g.ops = g.ops.slice(-240);
    await saveChatState(chatId, st);
}

/** Under a reply: the gates that reply fired, as the story reported them. */
function gateStatesHtml(d, esc = escapeHtml, K = null, msgId = undefined, cards = []) {
    const list = Array.isArray(d && d.gates) ? d.gates.filter(x => x && x.who) : [];
    if (!list.length) return '';
    /** A report as it may be shown: of a guarded phase that reads romantic, its number alone. */
    const shown = (g) => {
        const card = gateCardFor(cards, g.who), ph = card ? gatePhaseOf(card, g.to) : null;
        const v = gateVeil(K, card ? card.name : g.who, ph || { name: String(g.to) }, g.with, msgId);
        if (!v.guarded) return g;
        const to = v.hot ? (ph ? ph.id : (String(g.to).match(/\d+[A-Za-z]?/) || [''])[0]) : g.to;
        return { who: g.who, to, with: v.hot ? null : g.with, why: v.why(g.why) };
    };
    return `<span class="rs-list">${list.map(shown).map(g => `<span class="rs-row"><span class="rs-chip on">🗝️ Phase ${esc(String(g.to))}</span><span><b>${esc(g.who)}</b>${g.with ? ` · with ${esc(g.with)}` : ''}${g.why ? ` <i>${esc(g.why)}</i>` : ''}</span></span>`).join('')}</span>`;
}

/** The {{rpgc_gates}} macro: where each gated character stands, for a preset block, or empty. Never writes anything. */
async function rpgcGatesMacro(mctx) {
    const gc = gateCfg();
    if (!settings.enabled || !gc.on || !gc.tell) return '';
    const chatId = mctx && mctx.chatId;
    if (!chatId || chatId === SANDBOX_ID || !gateCards(chatId).length) return '';
    const m = await rpgcMacroChat(mctx);
    if (!m) return '';
    return gateStateText(gateFold(chatId, m.chat, m.st, { excludeId: m.excludeId, userName: m.userName }), m.live, m.userName);
}

