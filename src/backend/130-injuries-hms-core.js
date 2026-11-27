// ───────────────────────────── Injuries ─────────────────────────────
// For HUDs that do not keep wounds, run on the Re:Zero HUD's own injury law (its lorebook's
// [HMS_INJURY_*] entries), so every bot gets the same body rules:
//   · status: Raw until tended → basic field care makes it Treated that turn → Treated is NOT healed →
//     it leaves the list once healed (or at once with healing magic). Permanent never heals with time.
//     A healed moderate-or-worse wound may leave a Scar: cosmetic, no penalty.
//   · Treated → healed takes time by kind and severity (the lorebook's windows, below).
//   · A break left unset 3–4 days — or loaded before it heals — heals crooked: Permanent (malunion).
//   · A wound or burn left Raw too long risks infection, and then necrosis.
// The story reports every injury; the panel keeps how long each has been in its state; the story is
// told them with every message. A bot that keeps its own wounds owns them, and this stands down for
// the whole chat: Re:Zero and Mushoku Tensei print "Injuries: [wound] — [Tag]" only while something
// hurts, so an unhurt turn is still theirs, never ours (STATE IS GOD: an absent wound does not exist).

const INJ_KINDS = ['wound', 'fracture', 'sprain', 'burn', 'internal', 'other'];
const INJ_SEVERITY = ['minor', 'moderate', 'severe', 'critical'];
const INJ_STATUS = ['raw', 'treated', 'permanent', 'scar'];
// Treated → healed, in days [shortest, longest]; null: does not close by mundane care alone.
const INJ_WINDOWS = {
    wound: { minor: [2, 4], moderate: [7, 21], severe: [28, 56], critical: [60, 120] },
    fracture: { minor: [21, 35], moderate: [42, 70], severe: [70, 112], critical: [70, 112] },
    sprain: { minor: [3, 7], moderate: [14, 21], severe: [28, 42], critical: [28, 42] },
    burn: { minor: [2, 4], moderate: [7, 21], severe: null, critical: null },
    internal: { minor: null, moderate: null, severe: null, critical: null },
    other: { minor: [2, 4], moderate: [7, 21], severe: [28, 56], critical: [60, 120] }
};
function injKindOf(text) {
    const t = String(text || '').toLowerCase();
    if (/fractur|broken|break|shatter|cracked bone|snapped/.test(t)) return 'fracture';
    if (/sprain|twist|wrench|torn ligament/.test(t)) return 'sprain';
    if (/burn|scald|sear|scorch|frostbite/.test(t)) return 'burn';
    if (/internal|organ|rupture|hemorrhag/.test(t)) return 'internal';
    return 'wound';
}

function injCfg() {
    const c = isPlainObject(hmsCfg().injuries) ? hmsCfg().injuries : {};
    return { on: c.enabled !== false, tell: c.tellModel !== false };
}
function injHudOwns(hud) {
    if (!hud) return false;
    try { if ((hmsReadWounds(hud) || []).length) return true; } catch { /* fall through */ }
    return hud.lines.some(l => /^(Injuries|Injury|Wounds|Wound)\s*:/i.test(String(l.text || '').trim()));
}
// The core's own injury law ("Injuries: [wound] — [Tag]", "INJURIES / CONDITION") or the Re:Zero
// lorebook's [HMS_INJURY_*] entries: the bot keeps wounds itself.
const INJ_CORE_RE = /\bInjuries:\s*\[wound\]|INJURIES\s*\/\s*CONDITION/i;
const injOwnedChats = new Set();
/** Note a bot that keeps its own wounds, from its card or the assembled prompt. */
function injNoteCore(chatId, text) {
    if (chatId && !injOwnedChats.has(chatId) && INJ_CORE_RE.test(String(text || ''))) injOwnedChats.add(chatId);
}
/** Whether this chat's bot keeps injuries itself: its card says so, its lore does, or any of its HUDs has printed them. */
function injBotOwns(chat, chatId = chatIdOf(chat)) {
    if (chatId && injOwnedChats.has(chatId)) return true;
    let owns = false;
    for (const m of chat || []) {
        if (!m || m.role !== 'assistant') continue;
        const t = textOf(m.content);
        if (!/\b(?:Injuries|Injury|Wounds|Wound)\s*:/i.test(t)) continue;
        if (injHudOwns(parseHud(t))) { owns = true; break; }
    }
    // FT-4: Re:Zero and Mushoku Tensei keep wounds on their HUD (printed only while something hurts): known from the first reply
    if (!owns) {
        for (let i = (chat || []).length - 1; i >= 0; i--) {
            const m = chat[i];
            if (!m || m.role !== 'assistant') continue;
            const t = textOf(m.content);
            if (!textHasHud(t)) continue;
            const hud = parseHud(t);
            if (hud) { const w = worldOf(worldLines(hud)); owns = w === 'rezero' || w === 'mushoku'; }
            break;
        }
    }
    if (!owns && chatId) owns = getLorePool(chatId).some(e => /^\s*\[HMS_INJURY_/i.test(e.comment || '') || (e.key || []).some(k => /^\s*Injuries\s*:/i.test(k)) || INJ_CORE_RE.test(e.content || ''));
    if (owns && chatId) injOwnedChats.add(chatId);
    return owns;
}
function injActive(chat) {
    if (!injCfg().on || !Array.isArray(chat)) return false;
    return !injBotOwns(chat);
}
function injRequest(userName) {
    // with the body's blood kept, how hard each wound bleeds now
    const hb = (() => { try { const c = hlCfg(); return c.on && c.blood; } catch { return false; } })();
    return {
        json: `"injuries": [{"where": "body part", "what": "the injury, a few words", "kind": "wound|fracture|sprain|burn|internal|other", "severity": "minor|moderate|severe|critical", "status": "raw|treated|permanent|scar"${hb ? ', "bleed": "none|light|medium|heavy|arterial"' : ''}}]`,
        rules: `"injuries" lists every injury ${userName} carries at the end of this reply, old ones still healing included, worded the same way each time; empty when unhurt. Status follows the body's law: raw until tended; any basic field care (bandage, splint, stitches) makes it treated that turn; treated is not healed; leave an injury out once it has healed, or at once when healing magic closes it. Severed limbs, destroyed eyes and tissue that died are permanent. A healed moderate-or-worse wound may stay as a scar (cosmetic, no penalty).${hb ? ' "bleed" is how hard it bleeds right now: none once it is bandaged or has clotted.' : ''}`
    };
}
function injNormalize(list) {
    if (!Array.isArray(list)) return null;
    return list.filter(isPlainObject).map(r => {
        const what = immText(r.what, injTextMax()), where = immText(r.where, 40);
        let sev = String(r.severity ?? '').trim().toLowerCase();
        if (sev === 'serious') sev = 'moderate';
        else if (/^[0-3]$/.test(sev)) sev = INJ_SEVERITY[Number(sev)];                   // 0..3 as a number
        else if (!INJ_SEVERITY.includes(sev) && HL_SEV_WORD[sev] !== undefined) sev = INJ_SEVERITY[HL_SEV_WORD[sev]];   // the words the HUD path knows (mortal, extreme, light ...)
        if (!INJ_SEVERITY.includes(sev)) sev = 'minor';
        let status = String(r.status || (r.treated === true ? 'treated' : 'raw')).toLowerCase().replace(/[\s_]+/g, '-');
        if (/^(healed|magic-healed|gone)$/.test(status)) return null;          // healed leaves the list
        if (status === 'cosmetic' || status === 'scarred' || status === 'scarring') status = 'scar';
        else if (status === 'healing' || status === 'tended' || status === 'bandaged') status = 'treated';
        if (!INJ_STATUS.includes(status)) status = 'raw';
        const kind = INJ_KINDS.includes(String(r.kind || '').toLowerCase()) ? String(r.kind).toLowerCase() : injKindOf(`${what} ${where}`);
        const out = { where, what, kind, severity: sev, status };
        const bl = String(r.bleed || '').toLowerCase();                         // body & health
        if (['none', 'light', 'medium', 'heavy', 'arterial'].includes(bl)) out.bleed = bl;
        else if (/^[0-4]$/.test(bl)) out.bleed = ['none', 'light', 'medium', 'heavy', 'arterial'][Number(bl)];
        if (typeof r.dressing === 'string' && r.dressing) out.dressing = immText(r.dressing, 20);
        return out;
    }).filter(r => r && (r.what || r.where)).slice(0, 12);
}
/** Readings from 1.9.13 had severity minor/serious/critical and a treated flag. */
function injMigrate(x) {
    if (!x || x.status) return x;
    return { ...x, severity: x.severity === 'serious' ? 'moderate' : (INJ_SEVERITY.includes(x.severity) ? x.severity : 'minor'), status: x.treated ? 'treated' : 'raw', kind: x.kind || injKindOf(`${x.what} ${x.where}`), statusSince: x.since ?? null };
}
/**
 * RV-3: the Permanent and Scar marks you made on a wound are held while the list is rebuilt (by wound key; 226 injFold replays
 * them from the hand ops), so a reading that lists the wound again does not lift them. A mark goes when its wound leaves the list.
 */
function injApplyMarks(inj) {
    const marks = isPlainObject(inj.marks) ? inj.marks : null;
    if (!marks || !Array.isArray(inj.list)) return;
    for (const x of inj.list) {
        const mk = x && x.key && Object.prototype.hasOwnProperty.call(marks, x.key) ? marks[x.key] : null;
        if (!isPlainObject(mk) || x.status === mk.as) continue;
        if (mk.as === 'permanent' && x.status !== 'scar') { x.status = 'permanent'; x.statusSince = mk.at ?? null; }
        else if (mk.as === 'scar') { x.status = 'scar'; x.statusSince = mk.at ?? null; if (!/^scar \u2014 /.test(String(x.what))) x.what = `scar \u2014 ${x.what}`; }
    }
}
/** Where an injury stands under the law: how long in its state, the healing window, and any warning. */
function injAssess(x, now) {
    const inStatus = Number.isFinite(now) && Number.isFinite(x.statusSince) && now >= x.statusSince ? now - x.statusSince : null;
    const days = inStatus === null ? null : inStatus / 1440;
    const win = (INJ_WINDOWS[x.kind] || INJ_WINDOWS.wound)[x.severity];
    const out = { inStatus, window: x.status === 'scar' ? null : (win || null), progress: null, warn: null, note: null };
    if (x.status === 'treated') {
        if (win && days !== null) {
            out.progress = Math.min(100, Math.round(days / win[1] * 100));
            if (days >= win[0]) out.note = days >= win[1] ? 'past its healing time \u2014 it should be healed by now' : 'could be healed by now';
        }
        if (!win && x.kind === 'burn') out.note = x.severity === 'critical' ? 'a burn this deep does not heal' : 'a burn this deep does not close with ordinary care; infection stays a risk';
        if (!win && x.kind === 'internal') out.note = 'ordinary care cannot stop internal bleeding; it needs a healer';
        if (x.kind === 'fracture') out.note = (out.note ? out.note + '; ' : '') + 'no weight on it until it heals, or it sets crooked';
    } else if (x.status === 'raw') {
        if (x.kind === 'fracture' && days !== null && days >= 2) out.warn = days >= 3 ? 'unset for 3 days or more: it is healing crooked \u2014 a malunion is Permanent' : 'unset for 2 days: set it soon, or it heals crooked';
        else if ((x.kind === 'wound' || x.kind === 'burn') && x.severity !== 'minor' && days !== null && days >= 3) out.warn = 'left raw this long, it risks infection, and then necrosis';
        else if (x.kind === 'internal') out.warn = 'active internal bleeding: it needs a healer, not a bandage';
    } else if (x.status === 'permanent') out.note = 'time does not heal this';
    else if (x.status === 'scar') out.note = 'cosmetic: no penalty';
    return out;
}
function injBlock(st, userName, now = null) {
    const list = (isPlainObject(st.injuries) ? st.injuries.list || [] : []).map(injMigrate);
    if (!list.length) return '';
    const bits = list.map(x => {
        const a = injAssess(x, now);
        const d = a.inStatus !== null ? Math.floor(a.inStatus / 1440) : null;
        const when = x.status === 'treated' && a.window && d !== null ? `, day ${d + 1} of ${a.window[0]}\u2013${a.window[1]}` : '';
        return `${x.where ? x.where + ': ' : ''}${x.what} (${x.severity} ${x.kind === 'other' ? 'injury' : x.kind}, ${x.status}${when})${a.warn ? ` \u2014 ${a.warn}` : ''}`;
    });
    return `[RPG Companion: ${userName}'s injuries]\n${bits.join('; ')}.\nTreated is not healed: keep each one in the prose, and let it hurt when used. Heavy strain can tear a treated severe wound back to raw.\n`;
}
function injPanel(chat, st) {
    const c = injCfg();
    if (!c.on) return null;
    const m = Array.isArray(chat) ? latestHudMessage(chat) : null;
    if (injBotOwns(chat)) return { on: true, hudOwns: true, list: [] };
    const now = m ? chapterMark(m).minutes : null;
    const list = (isPlainObject(st.injuries) ? st.injuries.list || [] : []).map(injMigrate).map(x => ({ ...x, ...injAssess(x, now) }));
    return { on: true, hudOwns: false, tell: c.tell, max: injTextMax(), list };
}


// ─── HMS detection (per chat) ───

const hmsCache = new Map(); // chatId -> true once detected

function textHasHud(text) {
    const t = String(text || '');
    if (HUD_HEAD_RE.test(t) && textHasHudHead(t)) return true;
    return /WORLD STATE/i.test(t) && /<\/?(br|p|div|strong|b|span)\b/i.test(t) && !!findHud(t);   // a HUD written in HTML
}

/**
 * Decides whether a chat runs on HMS. "auto" looks at the assembled prompt
 * (preset, card and lorebook all live there) and at the chat's own replies.
 */
function isHmsChat(chatId, promptMessages = null, chat = null) {
    if (settings.hmsMode === 'on') return true;
    if (settings.hmsMode === 'off') return false;
    if (hmsCache.get(chatId)) return true;
    let found = false;
    if (Array.isArray(chat)) found = chat.some(m => m.role === 'assistant' && textHasHud(textOf(m.content)));
    if (!found && Array.isArray(promptMessages)) {
        found = promptMessages.some(m => /WORLD STATE/.test(textOf(m.content)) && /HUD|###\s*WORLD STATE/.test(textOf(m.content)));
    }
    if (found) hmsCache.set(chatId, true);
    return found;
}

// ─── Companion block ───

// Removes a leaked preset scratchpad (fn:/page:/REPORT CARD/VIOLATION LOOP) that lands
// between the HUD's *** separator and the prose. Scoped: only touches HMS replies, only
// the gap right after the separator, and only when those markers actually appear.
const LEAK_MARK_RE = /^[ \t>*_\u21e5\u27a4-]*(?:<?(?:[Ff][Nn]|[Pp][Aa][Gg][Ee]):[A-Za-z_]*\b|REPORT[ _]CARD[*_]*\s*:|VIOLATION[ _]LOOP[*_]*\s*:)/;

function stripLeakedReasoning(text) {
    if (!text) return text;
    const f = findHud(text);
    if (!f) return text;
    const src = String(text);
    // Move past the *** separator line that closes the HUD.
    const sepNl = src.indexOf('\n', f.bodyEnd);
    if (sepNl === -1) return text;
    const after = sepNl + 1;
    // Split what follows *** into paragraphs (blank-line separated) and drop the leading
    // run of paragraphs whose FIRST line is a leaked marker. Stop at the first prose paragraph.
    const crlf = /\r\n/.test(src);
    const rest = src.slice(after).replace(/\r\n/g, '\n');                 // CRLF replies: paragraphs split the same way, line ends put back below
    const paras = rest.split(/\n[ \t]*\n/);
    // Drop every paragraph whose FIRST line opens with a leaked marker, wherever it
    // sits — a spilling preset interleaves these with prose, not only ahead of it.
    // Anchoring to the first line keeps prose that merely mentions the words intact.
    const keptParas = [];
    let dropped = 0;
    for (const para of paras) {
        const firstLine = para.split('\n').find(l => l.trim()) || '';
        if (LEAK_MARK_RE.test(firstLine)) { dropped++; continue; }
        keptParas.push(para);
    }
    if (!dropped) return text;
    let kept = keptParas.join('\n\n').replace(/^\s+/, '');
    if (crlf) kept = kept.replace(/\n/g, '\r\n');
    return (src.slice(0, after) + kept).replace(/(?:\r?\n){3,}/g, crlf ? '\r\n\r\n' : '\n\n').replace(/\s+$/, '');
}
function stripCompanion(text) {
    if (!text) return text;
    // The block goes out as a marker first, so a fence the model wrapped round it can be told from two code blocks side by side.
    let out = String(text).replace(/<rpg_companion>[\s\S]*?<\/rpg_companion>/gi, '\ue000');
    out = out.replace(/<rpg_companion>[\s\S]*$/i, '\ue000');
    out = out.replace(/```[a-z]*\s*\ue000\s*```/gi, '').replace(/\ue000/g, '');   // a fence the model wrapped around the block
    out = out.replace(/<rpg_c[a-z_]*$/i, '');
    return out.replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '');
}

function parseCompanion(text, roster = [], relSt = null, immSt = null, minorSeen = null) {
    const res = { characters: null, weather: null, tempC: null, you: null, party: null, fight: null, found: false };
    if (!text) return res;
    const vis = dropThinking(text);                              // a block drafted in the model's thinking is not the block
    const m = vis.match(COMPANION_RE);
    let obj = null;
    if (m) obj = repairJSON(m[1]);
    if (!obj) {
        // Fallback: a fenced JSON block carrying characters
        const p = parseResponse(vis);
        if (p.characters || p.relations || p.party || p.contacts) obj = { characters: p.characters, relations: p.relations, party: p.party, contacts: p.contacts };
    }
    if (!obj) return res;
    res.keys = Object.keys(obj).filter(k => obj[k] !== undefined && (m || obj[k] !== null));       // the keys the reply's block carries (H2B-28); a fallback block's empty ones do not count
    const chars = normalizeCharacters(obj.characters || obj.presentCharacters || (Array.isArray(obj) ? obj : null));
    if (chars) { res.characters = chars; res.found = true; }
    if (obj.weather && typeof obj.weather === 'string') { res.weather = obj.weather.trim().slice(0, 40); res.found = true; }
    { const tc = numOrNull(obj.tempC ?? obj.temperatureC); if (tc !== null && tc > -90 && tc < 70) { res.tempC = Math.round(tc); res.found = true; } }
    if (isPlainObject(obj.wx)) {                                // the weather in detail (Sky "full")
        const w = {}, str = (v) => (typeof v === 'string' && v.trim() ? v.trim().replace(/\s+/g, ' ').slice(0, 70) : null);
        const fc = numOrNull(obj.wx.feelsC); if (fc !== null && fc > -90 && fc < 70) w.feelsC = Math.round(fc);
        for (const k of ['wind', 'fall', 'later', 'effect']) { const v = str(obj.wx[k]); if (v) w[k] = v; }
        if (Object.keys(w).length) { res.wx = w; res.found = true; }
    }
    if (isPlainObject(obj.you)) {
        const y = obj.you;
        const mind = typeof y.mind === 'string' ? y.mind.trim().toLowerCase() : '';
        const sn = numOrNull(y.sanity), xp = Number(y.xp);
        res.you = { slept: y.slept === true, ate: y.ate === true, drank: y.drank === true, rested: y.rested === true, mind: HMS_MIND_SCALE.includes(mind) ? mind : null,
            mood: partyText(y.mood, 40), stress: partyLevel(y.stress), sanity: sn !== null ? Math.max(0, Math.min(100, Math.round(sn))) : null,
            xp: Number.isFinite(xp) && xp > 0 ? Math.min(100000, Math.round(xp)) : 0, xpWhy: partyText(y.xpWhy, 100),
            spells: Array.isArray(y.spells) ? y.spells.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().slice(0, 60)).slice(0, 8) : [],
            got: pocketList(y.got), lost: pocketList(y.lost) };
        res.found = true;
    }
    if (Array.isArray(obj.party)) {
        res.party = partyNormalize(obj.party, roster);
        if (res.party) res.found = true;
    }
    if (Array.isArray(obj.relations)) { res.relations = relNormalize(obj.relations, null, relSt); if (res.relations) res.found = true; }
    // The minor guard covers character stats too: no arousal-type stat survives on a minor.
    if (res.characters) {
        // flagged in this reading, or in any earlier one (minorSeen: relMinorKeys of the chat so far, pins included); a pin to "not a minor" clears it (H2B-8)
        const minors = new Set([...(minorSeen || []), ...(res.relations || []).filter(r => r.minor).map(r => r.key), ...Object.entries(relPins(relSt)).filter(([, v]) => v && v.minor).map(([k]) => k)]);
        for (const [k, v] of Object.entries(relPins(relSt))) if (v && v.minor === false) minors.delete(k);
        if (minors.size) for (const c of res.characters) if (c && minors.has(lockKey(c.name || '')) && Array.isArray(c.stats)) c.stats = c.stats.filter(x => !/arous|desire|lust|attraction|libido/i.test(x && x.name || ''));
    }
    if (Array.isArray(obj.contacts)) { res.contacts = commsNormalize(obj.contacts); if (res.contacts) res.found = true; }
    if (Array.isArray(obj.inbox)) { res.inbox = inboxNormalize(obj.inbox) || []; res.found = true; }
    if (Array.isArray(obj.quests)) { res.quests = questNormalize(obj.quests); if (res.quests) res.found = true; }
    if (isPlainObject(obj.room)) { res.room = roomNormalize(obj.room); if (res.room) res.found = true; }
    if (Array.isArray(obj.pos)) { res.pos = posNormalize(obj.pos, res.room || null); if (res.pos) res.found = true; }
    if (Array.isArray(obj.fight) && immSt) { res.fight = immNormalize(obj.fight, immSt); if (res.fight) res.found = true; }
    if (typeof obj.hitogami === 'string' && obj.hitogami.trim() && !/^null$/i.test(obj.hitogami.trim())) { res.hitogami = obj.hitogami.trim().slice(0, 240); res.found = true; }
    if (isPlainObject(obj.plot)) { res.plot = plotNormalize(obj.plot); if (res.plot) res.found = true; }
    if (Array.isArray(obj.objectives)) { res.objectives = objectivesNormalize(obj.objectives); if (res.objectives) res.found = true; }
    if (Array.isArray(obj.moments)) { res.moments = momentsNormalize(obj.moments) || []; res.found = true; }
    // milestones in other people's lives ride with the moments, flagged
    if (Array.isArray(obj.milestones)) { const ms = (momentsNormalize(obj.milestones) || []).map(x => ({ ...x, ms: true })); res.moments = [...(res.moments || []), ...ms].slice(0, 6); res.found = true; }
    if (Array.isArray(obj.injuries)) { res.injuries = injNormalize(obj.injuries); res.found = true; }
    if (isPlainObject(obj.body)) {                                              // only what changed this reply
        const b = obj.body, o = {};
        if (['none', 'light', 'heavy'].includes(b.exert)) o.exert = b.exert;
        if (typeof b.limbs === 'string') o.limbs = b.limbs.slice(0, 12);
        for (const k of ['ate', 'drank', 'adrenaline', 'stim']) if (b[k] === true) o[k] = true;
        if (b.painkiller === true || (Number(b.painkiller) > 0 && Number(b.painkiller) <= 720)) o.painkiller = b.painkiller === true ? true : Number(b.painkiller);
        if (Number(b.slept_h) > 0) o.slept_h = Math.min(24, Number(b.slept_h));
        if (Number.isFinite(Number(b.stress)) && Number(b.stress) !== 0) o.stress = Math.max(-30, Math.min(30, Number(b.stress)));
        { const bs = numOrNull(b.sanity); if (bs !== null) o.sanity = Math.max(0, Math.min(100, Math.round(bs))); }
        if (Object.keys(o).length) { res.body = o; res.found = true; }
    }
    if (isPlainObject(obj.shape)) {                                             // the shape you are in, and which hidden parts show
        const sh = obj.shape, o = {};
        if (typeof sh.form === 'string' && sh.form.trim() && !/^(null|none)$/i.test(sh.form.trim())) o.form = immText(sh.form, 40);
        if (Array.isArray(sh.shown)) o.shown = [...new Set(sh.shown.map(x => String(x || '').toLowerCase().trim().replace(/^horn$/, 'horns').replace(/^wing$/, 'wings').replace(/^tails$/, 'tail')).filter(x => RACE_PARTS.includes(x)))];
        if (o.form || o.shown) { res.shape = o; res.found = true; }
    }
    if (isPlainObject(obj.plan)) { const pl = planNormalize(obj.plan); if (pl) { res.plan = pl; res.found = true; } }   // floor plans
    if (Array.isArray(obj.statuses)) { const sv = npcStatusNormalize(obj.statuses); if (sv && sv.length) { res.statuses = sv; res.found = true; } }   // statuses
    if (Array.isArray(obj.care)) { const c = obj.care.filter(isPlainObject).map(x => ({ where: immText(x.where, 40), act: immText(x.act, 24) })).filter(x => x.act).slice(0, 8); if (c.length) { res.care = c; res.found = true; } }
    // Minds (FrankenSIM): what moved inside the people of this reply, their agendas, what they learned, what was planted
    if (Array.isArray(obj.minds)) { res.minds = simMindsNormalize(obj.minds) || []; res.found = true; }
    if (Array.isArray(obj.agendas)) { res.agendas = simAgendasNormalize(obj.agendas) || []; res.found = true; }
    if (Array.isArray(obj.learned)) { res.learned = simLearnedNormalize(obj.learned) || []; res.found = true; }
    if (isPlainObject(obj.chekhov)) { res.chekhov = simChekhovNormalize(obj.chekhov); res.found = true; }
    // Gates: which gate of a card's progression block fired in this reply
    // Characters: a lasting profile for someone who has no card
    if (Array.isArray(obj.profiles)) { res.profiles = charProfilesNormalize(obj.profiles) || []; res.found = true; }
    // Spells: how the practice of the spell being studied went
    if (isPlainObject(obj.study)) { const sv = spellStudyNormalize(obj.study); if (sv) { res.study = sv; res.found = true; } }
    // asked as "phases" (the card's own word); "gates" is read too
    if (Array.isArray(obj.phases) || Array.isArray(obj.gates)) { res.gates = gateNormalize(Array.isArray(obj.phases) ? obj.phases : obj.gates) || []; res.found = true; }
    if (res.party) partyFill(res.party, res.relations, res.characters, roster);
    // Your state is asked once: with the survival clock on, stress is read from its state of mind.
    if (res.you && (res.you.stress === null || res.you.stress === undefined) && res.you.mind) {
        const lv = { calm: 0, uneasy: 1, agitated: 2, frightened: 3, panicked: 4, broken: 4 }[res.you.mind];
        if (lv !== undefined) res.you.stress = lv;
    }
    return res;
}

/** The top-level key names of a request fragment such as `"plot": {...}, "objectives": [...]` (a key sits outside every string and bracket). */
function topKeysOf(text) {
    const out = [];
    let depth = 0, inStr = false;
    const s = String(text || '');
    for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (inStr) { if (c === '\\') i++; else if (c === '"') inStr = false; continue; }
        if (c === '"') {
            if (depth === 0) { const m = /^"([A-Za-z_][\w]*)"\s*:/.exec(s.slice(i)); if (m) { out.push(m[1]); i += m[0].length - 1; continue; } }
            inStr = true;
        } else if (c === '{' || c === '[') depth++;
        else if (c === '}' || c === ']') depth--;
    }
    return out;
}

/** H2B-28: the keys (with a value) of the fenced JSON block(s) a classic reply carries, as the model wrote them. */
function classicBlockKeys(text) {
    const keys = new Set();
    const cleaned = dropThinking(String(text || '')).replace(/FORMAT:\s*/gi, '');
    for (const m of cleaned.matchAll(/```(?:json)?\s*\n?([\s\S]*?)```/gi)) {
        const o = repairJSON(m[1] || '');
        if (isPlainObject(o)) for (const k of Object.keys(o)) if (o[k] !== undefined && o[k] !== null) keys.add(k);
    }
    return keys;
}

/**
 * H2B-28: does the block a reply carried hold every key the tracker call would be asked for under the current settings? `carried` is
 * the set of keys it holds. Only then is the call skipped; a partial block is read and still gets the call (which merges as today).
 */
async function replyBlockComplete(chatId, chat, msg, carried) {
    const asked = new Set();
    const st = await getChatState(chatId);
    const userName = await getUserName(chatId);
    if (isHmsChat(chatId, null, chat)) {
        const { data: committed } = await collectCommitted(chatId, chat, msg.id);
        buildCompanionInstruction(committed, userName, st.locks, immStView(st, msg.id), chat, true, { excludeId: msg.id, asked });
    } else {
        for (const k of enabledTrackerKeys()) asked.add(k);
        classicExtrasRequest(immStView(st, msg.id), chat, userName, asked);
    }
    return [...asked].every(k => carried.has(k));
}

/**
 * Whether the side-panel block has anything to carry: present characters, the party,
 * or what the player did for the survival clock. Any one is enough to ask for it.
 */
function companionWanted(st, chat = null) {
    if (immReadbackWanted(st)) return true;             // a fight's numbers only move through this block
    if (!settings.hmsCompanion) return false;
    if (chat && posWanted(chat, st)) return true;
    if (Array.isArray(chat) && planCfg().tier !== 'off') { try { if (planRequest(chat, '')) return true; } catch { /* the plan is a bonus */ } }
    const sv = hmsCfg().survival;
    return isPresentCharactersEnabled() || partyActive(st) || !!(sv.enabled && sv.askCompanion) || relCfg().on || commsCfg().on || simWanted() || gateWanted(chatIdOf(chat)) || !!(isPlainObject(st && st.spells) && st.spells.study && spellCfg().on && spellCfg().study);
}

/** The extra keys a classic tracker JSON carries for the party, relationships and contacts. */
// The plot is the story itself — where it stands and the threads still open — and objectives are what
// {{user}} is trying to do right now. Both ride in the same block as the quests, only when asked for.
function plotCfg() {
    const q = (hmsCfg().quests) || {};
    return { plot: q.enabled !== false && q.plot !== false, objectives: q.enabled !== false && q.objectives !== false };
}
function plotRequest(userName) {
    const c = plotCfg();
    const json = [], rules = [];
    if (c.plot) {
        json.push('"plot": {"now": "where the main story stands, one line", "threads": [{"name": "a few words", "state": "open|advanced|resolved", "note": "one line"}]}');
        rules.push('"plot" is the story itself, not a quest: "now" says where the main story stands at the end of this reply, and "threads" are its open questions and conflicts that matter, up to six. Mark a thread advanced when this reply moved it and resolved when it closed, and keep each thread\u2019s name the same from reply to reply.');
    }
    if (c.objectives) {
        json.push('"objectives": [{"text": "one line", "state": "active|done|failed", "quest": "quest name or null"}]');
        rules.push(`"objectives" are what ${userName} is trying to do right now, as the story stands \u2014 up to five, the nearest first; done when this reply achieved one, failed when it became impossible.`);
    }
    return json.length ? { json: json.join(', '), rules: rules.join(' ') } : null;
}
function plotNormalize(p) {
    if (!isPlainObject(p)) return null;
    const now = immText(p.now, 240);
    const threads = Array.isArray(p.threads) ? p.threads.filter(isPlainObject).map(t => ({ name: immText(t.name, 60), state: ['open', 'advanced', 'resolved'].includes(t.state) ? t.state : 'open', note: immText(t.note, 200) })).filter(t => t.name).slice(0, 8) : [];
    return now || threads.length ? { now, threads } : null;
}
function objectivesNormalize(list) {
    if (!Array.isArray(list)) return null;
    const out = list.filter(isPlainObject).map(o => ({ text: immText(o.text, 160), state: ['active', 'done', 'failed'].includes(o.state) ? o.state : 'active', quest: immText(o.quest, 60) })).filter(o => o.text).slice(0, 6);
    return out.length ? out : null;
}
/** The panel's view: the latest reading, the threads resolved along the way, and your own objectives. */
function plotPanel(chat, st) {
    const c = plotCfg();
    if (!c.plot && !c.objectives) return null;
    let plot = null, objectives = null;
    const seen = new Map();
    for (const m of (chat || []).filter(x => x.role === 'assistant').slice(-80)) {
        const d = getSwipeData(m);
        if (!d) continue;
        if (d.plot) { for (const t of d.plot.threads || []) seen.set(lockKey(t.name), t); plot = d.plot; }
        if (d.objectives) objectives = d.objectives;
    }
    const current = new Set(plot ? plot.threads.map(t => lockKey(t.name)) : []);
    const resolved = [...seen.entries()].filter(([k, t]) => t.state === 'resolved' && !current.has(k)).map(([, t]) => t).slice(-10);
    return { on: c, now: plot ? plot.now : null, threads: plot ? plot.threads : [], resolved, objectives: objectives || [], mine: Array.isArray(st.myObjectives) ? st.myObjectives : [] };
}

function classicExtrasRequest(st, chat, userName, asked = null) {
    const parts = [], rules = [];
    const party = partyRequest(st, chat, userName, undefined, true);
    const rel = relRequest(chat, userName, null, st, true);
    const com = commsRequest(chat, st, userName);
    const fight = immCfg().askEachTurn ? immRequest(st, userName) : null;
    const plot = plotRequest(userName);
    const inj = injActive(chat) ? injRequest(userName) : null;
    const hlq = inj ? hlRequest(userName) : null;
    for (const x of [party, rel, com, fight, plot, inj, hlq]) if (x) { parts.push(x.json); rules.push(x.rules); if (asked) for (const k of topKeysOf(x.json)) asked.add(k); }
    if (!parts.length) return '';
    return `\nIn the same JSON object, also include these keys:\n{${parts.join(',\n ')}}\n${rules.join('\n')}\n`;
}

function classicExtras(parsed, st) {
    const out = {
        party: parsed.party ? partyNormalize(parsed.party, partyRoster(st)) : null,
        relations: parsed.relations ? relNormalize(parsed.relations, null, st, true) : null,
        contacts: parsed.contacts ? commsNormalize(parsed.contacts) : null,
        fight: parsed.fight && immActive(st) ? immNormalize(parsed.fight, st.immersive) : null,
        plot: parsed.plot ? plotNormalize(parsed.plot) : null,
        objectives: parsed.objectives ? objectivesNormalize(parsed.objectives) : null,
        injuries: Array.isArray(parsed.injuries) ? injNormalize(parsed.injuries) : null
    };
    if (out.party) partyFill(out.party, out.relations, parsed.characters, partyRoster(st));
    return out;
}

/** Fill a party reading from People and Present characters, which the same block already asked. */
function partyFill(party, relations, characters, roster) {
    if (!Array.isArray(party)) return party;
    const on = new Set(partyFieldsOn(hmsCfg().party));
    const keyOf = (name) => { const m = partyMatch(roster || [], String(name || '')); return m ? m.key : lockKey(name); };
    for (const r of party) {
        const rel = Array.isArray(relations) ? relations.find(x => x && (x.key === r.key || keyOf(x.name) === r.key)) : null;
        if (rel) {
            if (on.has('mood') && (r.mood === null || r.mood === undefined) && rel.mood) r.mood = rel.mood;
            if (on.has('jealousy') && (r.jealousy === null || r.jealousy === undefined) && Number.isFinite(rel.jealousy)) {
                const v = rel.jealousy;
                r.jealousy = v <= 0 ? 0 : v < 25 ? 1 : v < 50 ? 2 : v < 75 ? 3 : 4;
            }
        }
        if (on.has('concern') && (r.concern === null || r.concern === undefined) && Array.isArray(characters)) {
            const ch = characters.find(x => x && x.name && keyOf(x.name) === r.key);
            const th = ch ? (typeof ch.thoughts === 'string' ? ch.thoughts : ch.thoughts && ch.thoughts.content) : null;
            if (th) r.concern = partyText(th, (PARTY_TEXT && PARTY_TEXT.concern) || 160);
        }
    }
    return party;
}

/**
 * Last reply's characters, as continuity for this one: who they are and what they look like.
 * Their thoughts, mood and relationship are this reply's to write fresh (relationships have their own
 * entries), and sending last reply's thoughts back only invites the model to repeat them.
 */
const PANEL_MOMENT_RE = /^(demeanou?r|mood|emotion|expression|feeling|thoughts?|pose|posture|action|doing|activity)$/i;
function leanPanelForPrompt(chars) {
    if (!Array.isArray(chars)) return chars;
    return chars.filter(c => c && c.name).map(c => {
        const o = { name: c.name };
        if (typeof c.emoji === 'string' && c.emoji) o.emoji = c.emoji;
        if (isPlainObject(c.details)) {
            const d = {};
            for (const [k, v] of Object.entries(c.details)) if (!PANEL_MOMENT_RE.test(k) && v !== null && v !== undefined && v !== '') d[k] = v;
            if (Object.keys(d).length) o.details = d;
        }
        for (const [k, v] of Object.entries(c)) if (!['name', 'emoji', 'details', 'thoughts', 'relationship'].includes(k) && !PANEL_MOMENT_RE.test(k) && v !== null && v !== undefined && v !== '') o[k] = v;
        return o;
    });
}

function buildCompanionInstruction(committed, userName, locks, st = null, chat = null, separate = false, opts = {}) {
    // separate: its own call after the reply · 'slot': inside a preset that already sets the reply's shape · else: added to the chat prompt
    const mode = separate === 'slot' ? 'slot' : separate ? 'separate' : 'inline';
    const wantWeather = !!settings.enableDynamicWeather || (settings.uiDial !== false && settings.uiDialSky === 'full');   // the clock's sky may ask for it too
    let s = mode === 'slot' ? '' : '[RPG Companion: side-panel data]\n';      // a slot already has its head line
    s += mode === 'separate'
        ? 'Write this small data block for the player\'s side panel, describing the latest reply above. In it, L means none|slight|moderate|high|extreme.\n\n'
        : mode === 'slot'
            ? 'Side panel: after the prose, add this hidden block. In it, L means none|slight|moderate|high|extreme.\n\n'
            : 'After the prose, add this small hidden block. It never replaces, repeats or reorders the WORLD STATE HUD, which stays first. Put it right after the prose (before any closing block your instructions require). In it, L means none|slight|moderate|high|extreme.\n\n';
    const wantChars = isPresentCharactersEnabled();
    const sv = hmsCfg().survival;
    const yc = youCfg(), mc = magicCfg();
    const tlNow = chat ? hmsTimeline(chat) : [];
    // Experience is asked only where the world has levels: the HUD prints a level but no XP of its own.
    // A HUD with its own XP keeps it; a world with no levels at all (Re:Zero, CotE, Mushoku Tensei) gets none.
    const hx0 = tlNow.length ? hudXp(tlNow[tlNow.length - 1].hud) : null;
    const askXp = !!(hx0 && hx0.level !== null && hx0.level !== undefined && (hx0.cur === null || hx0.cur === undefined));
    // Spells only where the world has magic: the HUD shows a pool, a magic meter or a magic art, or a spell is already known.
    let magicSeen = false;
    if (mc.on) { try { magicSeen = !!hmsMagicPanel(chat || [], st, null, tlNow.length ? hmsReadSystems(tlNow[tlNow.length - 1].hud) : null); } catch { magicSeen = false; } }
    const wantSurvival = sv.enabled && sv.askCompanion;
    const wantYou = wantSurvival || yc.on || magicSeen;
    const party = partyRequest(st, chat, userName);
    const parts = [];
    if (wantChars) parts.push('"characters": ' + (mode === 'slot' ? buildCharactersJSONInstruction(true).replace(/\s*\n\s*/g, ' ') : indentNested(buildCharactersJSONInstruction(true))));
    if (wantWeather) parts.push(`"weather": "one word for the current weather: ${WEATHER_WORDS}"`);
    if (wantWeather && settings.uiDial !== false && settings.uiDialSky === 'full') parts.push('"tempC": the temperature where the player is, in degrees Celsius (a number)');
    if (wantWeather && settings.uiDial !== false && settings.uiDialSky === 'full' && settings.uiWeatherDetail !== false) parts.push('"wx": {"feelsC": what it feels like in degrees Celsius (a number), "wind": "a few words", "fall": "rain, snow or nothing, a few words", "later": "what the weather does in the next hours, a few words", "effect": "what it does to the scene right now, a few words"}');
    if (wantYou) {
        const yf = [];
        if (wantSurvival) yf.push('"slept": false, "ate": false, "drank": false, "rested": false', `"mind": "${HMS_MIND_SCALE.join('|')}"`);
        if (yc.on) { yf.push(wantSurvival ? '"mood": "1-3 words", "sanity": 0..100' : '"mood": "1-3 words", "stress": "L", "sanity": 0..100'); if (askXp) yf.push('"xp": 0, "xpWhy": "or null"'); yf.push('"got": [], "lost": []'); }
        if (magicSeen) yf.push('"spells": ["names learned or cast this reply"]');
        parts.push(`"you": {${yf.join(', ')}}`);
    }
    const wantQuests = questsDetailOn();
    const plotReq = plotRequest(userName);
    if (plotReq) parts.push(plotReq.json);
    const momReq = chronMomentsRequest(userName);
    if (momReq) parts.push(momReq.json);
    const injReq = injActive(chat) ? injRequest(userName) : null;
    if (injReq) parts.push(injReq.json);
    const hlReq = injReq ? hlRequest(userName) : null;      // body & health (only where the bot keeps no wounds)
    if (hlReq) parts.push(hlReq.json);
    let shReq = null;                                       // your shape, only for a race that hides parts or changes form
    try { shReq = shapeRequest(chat, userName, st); } catch { shReq = null; }
    if (shReq) parts.push(shReq.json);
    if (wantQuests) parts.push('"quests": [{"name": "…", "objective": "current step", "progress": 0..100, "giver": "or null", "where": "or null", "deadline": "in-world time or null", "reward": "or null", "category": "main|side|personal|party"}]');
    if (party) parts.push(party.json);
    const rel = relRequest(chat, userName, null, st);
    if (rel) parts.push(rel.json);
    const com = commsRequest(chat, st, userName);
    if (com) parts.push(com.json);
    const fight = immCfg().askEachTurn ? immRequest(st, userName) : null;
    if (fight) parts.push(fight.json);
    const posReq = chat && st ? posRequest(chat, st, userName) : null;
    if (posReq) parts.push(posReq.json);
    let planReq = null;                                     // floor plans, only for a room the plan does not know yet
    try { planReq = chat ? planRequest(chat, userName) : null; } catch { planReq = null; }
    if (planReq) parts.push(planReq.json);
    // Minds (FrankenSIM): only what moved, against the state the extension keeps
    let simReq = null, simFoldNow = null;
    if (simWanted() && chat && st) {
        try { simFoldNow = opts.fold || simFold(chat, st, { excludeId: opts.excludeId || null, userName }); simReq = simRequest(simFoldNow, userName); }
        catch (e) { logW(`[RPG Companion HMS] Minds request failed: ${e?.message || e}`); }
    }
    if (simReq) parts.push(simReq.json);
    // statuses of the people around (asleep, out cold, dead, tied up…), only when one changes
    let npcReq = null;
    try { npcReq = chat && (simWanted() || relCfg().on || isPresentCharactersEnabled()) ? npcStatusRequest(userName) : null; } catch { npcReq = null; }
    if (npcReq) parts.push(npcReq.json);
    // Gates: asked only while a character with a gated card is around
    let gateReq = null;
    if (chat && st && gateCfg().on) {
        try {
            const gid = opts.chatId || chatIdOf(chat);
            if (gid && gateCards(gid).length) {
                const gFold = gateFold(gid, chat, st, { excludeId: opts.excludeId || null, userName, rep: simFoldNow ? simFoldNow.rep : null });
                gateReq = gateRequest(gFold, chat, userName, mode === 'separate' || !gateCfg().tell);
            }
        } catch (e) { logW(`[RPG Companion HMS] Gates request failed: ${e?.message || e}`); }
    }
    if (gateReq) parts.push(gateReq.json);
    // Spells: how the practice went, only while a spell is being studied
    let studyReq = null;
    if (chat && st && isPlainObject(st.spells) && st.spells.study) {
        try { const sid = opts.chatId || chatIdOf(chat); studyReq = sid ? spellStudyRequest(sid, chat, st, tlNow.length ? tlNow[tlNow.length - 1].hud : null, userName, { excludeId: opts.excludeId || null, rep: simFoldNow ? simFoldNow.rep : null }) : null; }
        catch (e) { logW(`[RPG Companion HMS] Study request failed: ${e?.message || e}`); }
    }
    if (studyReq) parts.push(studyReq.json);
    // Characters: a profile for someone around who has neither a card nor a profile yet
    let charReq = null;
    if (chat && st && charCfg().profiles) {
        try { const cid = opts.chatId || chatIdOf(chat); if (cid) charReq = charRequest(charFold(cid, chat, st, { excludeId: opts.excludeId || null, userName, rep: simFoldNow ? simFoldNow.rep : null }), chat, userName); }
        catch (e) { logW(`[RPG Companion HMS] Profile request failed: ${e?.message || e}`); }
    }
    if (charReq) parts.push(charReq.json);
    if (opts.asked) for (const x of parts) for (const k of topKeysOf(x)) opts.asked.add(k);      // H2B-28: the keys this request asks for
    s += '<rpg_companion>\n{' + parts.join(',\n ') + '}\n</rpg_companion>\n\n';
    if (wantChars) s += `List only characters physically present in the current scene, never ${userName}. Use each name as the story currently knows it. `;
    s += 'Replace every placeholder with concrete content and output valid JSON.';
    s += ` Write the block complete every reply: keep every key listed above${wantChars ? ', "characters" with everyone physically present in the scene' : ''}${simReq ? `${wantChars ? ' and ' : ', '}"minds" with one entry for each of them` : ''}. A key with nothing new gets its empty value ([] or null); never leave a key out.`;
    if (party) s += '\n' + party.rules;
    if (rel) s += '\n' + rel.rules;
    if (com) s += '\n' + com.rules;
    if (fight) s += '\n' + fight.rules;
    if (posReq) s += '\n' + posReq.rules;
    if (planReq) s += '\n' + planReq.rules;
    if (npcReq) s += '\n' + npcReq.rules;
    if (wantSurvival) s += `\nIn "you", set a flag to true only if ${userName} actually did it in this reply's events: a proper sleep counts as slept; a short break or sitting down counts as rested; a real meal counts as ate. Set "mind" to ${userName}'s state of mind at the end of this reply, as one of the listed words.`;
    if (yc.on) s += `\n"you" also holds ${userName}'s own state at the end of this reply: mood, ${wantSurvival ? '' : 'stress (L), '}sanity (100 steady, 0 broken)${askXp ? ', and xp earned in this reply for a real accomplishment (0 if none) with why' : ''}. "got" and "lost": physical things ${userName} was handed, picked up, gave away, used up or lost on screen in this reply that the HUD does not list (a handout, a key, a note, a booklet), a few words each; [] when nothing changed hands. A message, a notice or news is not a thing.`;
    if (wantQuests) s += '\n"quests": details of quests active in the story, one entry each — details only; the story decides which quests exist.';
    if (plotReq) s += '\n' + plotReq.rules;
    if (momReq) s += '\n' + momReq.rules;
    if (injReq) s += '\n' + injReq.rules;
    if (hlReq) s += '\n' + hlReq.rules;
    if (shReq) s += '\n' + shReq.rules;
    if (simReq) {
        s += '\n' + simReq.rules;
        // the state itself: in its own message before the reply (or the preset's slot) — here when this is the
        // separate call, or when it is not handed back, so new people and pairs can still be told apart
        const stTxt = simFoldNow ? (mode === 'separate' ? simStateText(simFoldNow, chat, userName, { chatId: opts.chatId || chatIdOf(chat), st }) : !simCfg().tell ? simKnownLine(simFoldNow) : '') : '';
        if (stTxt) s += '\n\n' + stTxt;
    }
    if (gateReq) s += '\n' + gateReq.rules;
    if (studyReq) s += '\n' + studyReq.rules;
    if (charReq) s += '\n' + charReq.rules;
    const prev = wantChars && committed && Array.isArray(committed.characters) && committed.characters.length ? committed.characters : null;
    if (prev) s += `\nPrevious panel data: ${JSON.stringify(leanPanelForPrompt(applyLocksForPrompt({ characters: prev }, locks).characters))}`;
    const wHud = chat ? parseHud(textOf((latestHudMessage(chat) || {}).content)) : null;
    if (settings.worldCard !== false && wHud && worldLines(wHud).some(l => /^\[HITOGAMI:/i.test(l))) {     // the advice log lives on the world card
        if (opts.asked) opts.asked.add('hitogami');
        s += `\nMan-God: in the same block, add "hitogami": his advice to ${userName} in this reply, one line in his own words \u2014 only if he appeared or spoke (a dream, a voice); otherwise null. Report it; never let this decide whether he appears.`;
    }
    return s;
}

/**
 * Processes an HMS reply: pins, guard, companion. Returns cleaned content and
 * the data to store, without touching the message.
 */
async function hmsProcessContent(chatId, content, prevHud, generationType, committedBefore, chat = null, excludeId = null) {
    const st = await getChatState(chatId);
    const guard = { noHud: false, swapped: false, missing: [], restored: [], at: Date.now() };
    let out = String(content || '');
    let hud = parseHud(out);
    if (!hud) {
        if (generationType !== 'continue' && prevHud) guard.noHud = true;
    } else {
        if (Object.keys(st.pins || {}).length) {
            const r = rewriteHud(out, items => applyPins(items, st.pins, guard.restored));
            out = r.content;
            hud = r.hud || hud;
        }
        if (settings.hmsGuard && prevHud) {
            if (isHudSwap(prevHud, hud)) guard.swapped = true;
            else guard.missing = diffHud(prevHud, hud).filter(m => !guard.restored.includes(m.key));
        }
    }
    if (!chat) { try { chat = await chatApi.getMessages(chatId); } catch { chat = []; } }
    const comp = parseCompanion(out, partyRoster(st), st, immActive(st) ? st.immersive : null, relMinorKeys(chat, st, excludeId));
    if (generationType !== 'continue') costOut(chatId, out);
    if (comp.found && comp.characters) enforceLocks(comp, committedBefore || {}, st.locks);
    out = stripHiddenTags(stripCompanion(stripLeakedReasoning(out)));
    const prevInfo = committedBefore?.infoBox || {};
    const infoBox = {
        location: hud && hud.location ? { value: hud.location.join(' → ') } : (prevInfo.location || undefined),
        time: hud && hud.time ? { end: hud.time } : (prevInfo.time || undefined),
        weather: comp.weather ? { forecast: comp.weather, emoji: '' } : (prevInfo.weather || undefined),
        temperature: Number.isFinite(comp.tempC) ? { value: comp.tempC, unit: 'C' } : (prevInfo.temperature || undefined),
        weatherDetail: comp.wx || undefined          // only this reply's; an old forecast is not kept
    };
    return { content: out, hud, guard, comp, infoBox };
}

/** The reply before `msgId` that carries a readable HUD: what a reply's HUD is measured against (the dropped-lines guard). */
function previousHudMsg(chat, msgId) {
    const idx = chat.findIndex(m => m.id === msgId);
    const end = idx >= 0 ? idx : chat.length;
    for (let i = end - 1; i >= 0; i--) {
        const m = chat[i];
        if (m.role !== 'assistant') continue;
        if (parseHud(textOf(m.content))) return m;
    }
    return null;
}
function previousHudFor(chat, msgId) {
    const m = previousHudMsg(chat, msgId);
    return m ? parseHud(textOf(m.content)) : null;
}

/** The newest reply the panel shows: a story reply, with or without its HUD (then the no-HUD diagnosis); never an OOC answer (H2B-24). */
function latestHudMessage(chat) {
    for (let i = chat.length - 1; i >= 0; i--) {
        const m = chat[i];
        if (m.role !== 'assistant') continue;
        if (ledgerHidden(m)) continue;
        if (!textOf(m.content).trim()) continue;      // a reply still being written, or an empty one
        if (oocAnswerAt(chat, i)) continue;           // the guide's OOC answer: the story waits where it was
        return m;
    }
    return null;
}

/** When the latest reply has no readable HUD: what the panel sees there, so the reason is visible. */
function hudDiagnosis(msg) {
    if (!msg) return { reason: 'no-reply' };
    const raw = textOf(msg.content);
    const lines = raw.split('\n').map(l => l.trim()).filter(Boolean);
    const think = /<think(?:ing)?>[\s\S]*?WORLD STATE[\s\S]*?<\/think(?:ing)?>/i.test(raw) || /WORLD STATE/i.test(String((msg.extra && typeof msg.extra.reasoning === 'string' && msg.extra.reasoning) || (msg.reasoning && (msg.reasoning.text || msg.reasoning)) || ''));
    const wsLine = lines.find(l => /WORLD STATE/i.test(l));
    return {
        reason: think ? 'in-thinking' : wsLine ? 'not-alone' : 'missing',
        wsLine: wsLine ? wsLine.slice(0, 160) : null,
        head: lines.slice(0, 2).map(l => l.slice(0, 140)),
        html: /<[a-z][^>]*>/i.test(raw)
    };
}

function hmsStatusText(res) {
    const parts = [];
    if (res.guard.noHud) return 'This reply has no WORLD STATE HUD. Open World State to put the last one back.';
    if (res.hud) parts.push(`HUD read (${res.hud.lines.length} lines).`);
    if (res.guard.swapped) parts.push('The HUD template changed — not treated as dropped lines.');
    if (res.guard.restored.length) parts.push(`Pinned line${res.guard.restored.length === 1 ? '' : 's'} restored: ${res.guard.restored.length}.`);
    if (res.guard.missing.length) parts.push(`${res.guard.missing.length} line${res.guard.missing.length === 1 ? '' : 's'} dropped since the last reply.`);
    if (res.comp.characters) parts.push('Characters updated.');
    if (res.comp.party) parts.push(`Party read (${res.comp.party.length}).`);
    return parts.join(' ') || 'Reply read.';
}

/**
 * Some models (often reasoning models behind a proxy) write the HUD or the side-panel block into
 * their thinking instead of the reply. Move the HUD to the top of the reply and the block to its
 * end, exactly as a player would by hand, and take both out of the thinking.
 */
function recoverFromReasoning(msg, content) {
    if (settings.recoverFromThinking === false) return null;
    const reasoning = msg && msg.extra && typeof msg.extra.reasoning === 'string' ? msg.extra.reasoning : '';
    const inlineRe = /<think(?:ing)?>([\s\S]*?)<\/think(?:ing)?>/gi;
    const inline = [...String(content).matchAll(inlineRe)].map(m => m[1]);
    const visible = String(content).replace(inlineRe, '');
    let hudText = null, blockText = null;
    for (const src of [reasoning, ...inline]) {
        if (!src) continue;
        if (!hudText && !findHud(visible)) {
            const f = findHud(src);
            if (f && f.sepFound) { const nl = src.indexOf('\n', f.bodyEnd); hudText = src.slice(f.headStart, nl === -1 ? src.length : nl).trim(); }   // the *** wall goes with it
        }
        if (!blockText && !COMPANION_RE.test(visible)) { const b = src.match(/<rpg_companion>[\s\S]*?<\/rpg_companion>/i); if (b) blockText = b[0]; }
    }
    if (!hudText && !blockText) return null;
    let next = String(content);
    if (hudText) next = hudText + '\n\n' + next.replace(/^\s+/, '');
    if (blockText) next = next.replace(/\s+$/, '') + '\n\n' + blockText;
    const scrub = (t) => { let o = t; if (hudText) o = o.replace(hudText, () => ''); if (blockText) o = o.replace(blockText, () => ''); return o; };
    if (!reasoning) next = next.replace(inlineRe, (m, inner) => m.replace(inner, () => scrub(inner)));
    return { content: next, reasoning: reasoning ? scrub(reasoning).trim() : null, moved: [hudText ? 'HUD' : null, blockText ? 'side-panel block' : null].filter(Boolean) };
}

async function hmsHandleReply(chatId, chat, msg, generationType, mode = null) {
    const out = await hmsHandleReplyInner(chatId, chat, msg, generationType, mode);
    if (out && out.gone) return out;     // deleted while it was read (H2B-7): nothing of it goes on
    chronicleSyncSoon(chatId);           // the reply before this one is settled now: into the Memory Cortex
    return out;
}

/** `msg` is the reply on the swipe that was generated (040 swipeView); `mode` the generation mode its prompt was built with (H2B-28). */
async function hmsHandleReplyInner(chatId, chat, msg, generationType, mode = null) {
    let content = textOf(msg.content);
    const rec = recoverFromReasoning(msg, content);
    if (rec) {
        content = rec.content;
        const patch = { content };
        if (rec.reasoning !== null) patch.reasoning = { text: rec.reasoning };
        try { if (await writeSwipeText(chatId, msg, patch)) msg.content = content; } catch (e) { logW(`[RPG Companion HMS] Could not move the ${rec.moved.join(' and ')} out of the thinking: ${e?.message || e}`); }
        spindle.log.info(`[RPG Companion HMS] Moved the ${rec.moved.join(' and ')} out of the model's thinking into the reply.`);
    }
    // The preset's opening plus the model's own header gives "### WORLD STATE ###" twice: keep one.
    const deduped = collapseDuplicateHudHeads(content);
    const dedupChanged = deduped !== content;
    if (dedupChanged) { content = deduped; spindle.log.info('[RPG Companion HMS] The reply had the WORLD STATE header twice; kept one.'); }
    const prevHud = previousHudFor(chat, msg.id);
    const { data: before } = await collectCommitted(chatId, chat, msg.id);
    const res = await hmsProcessContent(chatId, content, prevHud, generationType, before, chat, msg.id);
    await immAfterReply(chatId, msg, generationType, { hud: res.hud, fight: res.comp.fight });
    const prev = getSwipeData(msg) || {};
    if (!res.hud && !res.comp.found && !res.guard.noHud && generationType === 'continue') return res;
    const patch = (res.content !== content || dedupChanged) ? { content: res.content } : {};
    // what the Injuries list, the World card, the spellbook, the song and the rooms keep from this reply: in its record, folded by the ledger (226)
    const hg = typeof res.comp.hitogami === 'string' && res.comp.hitogami ? worldFind(worldLines(res.hud), /^\[HITOGAMI:\s*[^\]]*Dreams:\s*(\d+)/i) : null;
    const song = settings.enableSpotifyMusic ? extractSong(content) : null;
    const roomHud = res.hud || prevHud, roomKey = !res.comp.room && res.comp.pos ? posRoomKey(roomHud) : null, banked = roomKey ? mapBankGet(roomHud) : null;
    const pm = previousHudMsg(chat, msg.id);
    const eligible = hmsCatchUpWanted(chatId, generationType, mode);
    const written = await writeRecord(chatId, msg, {
        mode: mode || genMode(chatId),          // the mode this reply was asked in (H2B-28)
        userStats: null,
        infoBox: res.infoBox,
        characters: res.comp.characters || prev.characters || null,
        hudGuard: res.guard,
        guardOf: pm ? `${pm.id}:${pm.swipe_id ?? 0}` : '',          // the reply the guard was measured against: it is measured again when that changes (H2J-3)
        advice: typeof res.comp.hitogami === 'string' && res.comp.hitogami ? { text: res.comp.hitogami, dream: hg ? Number(hg[1]) : null } : (prev.advice || null),
        song: song || prev.song || null,
        roomBank: banked || prev.roomBank || null,
        block: eligible ? !!res.comp.found : (prev.block ?? null),    // the side-panel block was there (true) or left out (false); null: not one that was asked for
        // A reply with no block keeps what this swipe already holds: it may have been processed before
        // (by the self-heal, or on an earlier pass). A new swipe starts empty, so nothing stale carries.
        survival: res.comp.you || prev.survival || null,
        party: res.comp.party || prev.party || null,
        relations: res.comp.relations || prev.relations || null,
        contacts: res.comp.contacts || prev.contacts || null,
        quests: res.comp.quests || prev.quests || null,
        plot: res.comp.plot || prev.plot || null,
        objectives: res.comp.objectives || prev.objectives || null,
        moments: Array.isArray(res.comp.moments) ? res.comp.moments : (prev.moments || null),
        inbox: Array.isArray(res.comp.inbox) ? res.comp.inbox : (prev.inbox || null),
        pos: res.comp.pos || prev.pos || null,
        room: res.comp.room || prev.room || null,
        posRoom: res.comp.pos || res.comp.room ? posRoomKey(res.hud || prevHud) : (prev.posRoom || null),
        // Body & health: the injuries at this reply, and what happened to the body in it (folded by hlFold)
        injuries: Array.isArray(res.comp.injuries) ? res.comp.injuries : (prev.injuries || null),
        body: res.comp.body || prev.body || null,
        care: res.comp.care || prev.care || null,
        shape: res.comp.shape || prev.shape || null,
        plan: res.comp.plan || prev.plan || null,
        statuses: Array.isArray(res.comp.statuses) ? res.comp.statuses : (prev.statuses || null),
        ...simStoreKeys(res.comp, prev, chat, await getChatState(chatId), msg.id)
    }, patch);
    if (!written) { await ledgerReplyGone(chatId, msg); res.gone = true; return res; }       // H2B-7: deleted while it was read
    const kind = res.guard.noHud || res.guard.missing.length ? 'warning' : 'ok';
    setReplyStatus(chatId, msg, kind, hmsStatusText(res));
    spindle.log.info(`[RPG Companion HMS] ${hmsStatusText(res)}`);
    await hmsCatchUp(chatId, chat, msg, res, generationType, mode);
    return res;
}

/** Whether a reply that left the side-panel block out is fetched with a catch-up call, and counts toward the "replies running" note; `mode` as for hmsHandleReplyInner (H2B-28). */
function hmsCatchUpWanted(chatId, generationType, mode = null) {
    return !!(settings.hmsCompanion && settings.catchUp !== false && (mode || settings.generationMode) === 'together' && chatId !== SANDBOX_ID && !rereading.has(chatId)
        && ['normal', 'swipe', 'regenerate', 'impersonate', undefined, null, ''].includes(generationType));
}

/**
 * Some models forget the side-panel block now and then. Only then, fetch it with a quick second call,
 * so the panel does not go stale; three misses running and the panel suggests Separate mode.
 */
async function hmsCatchUp(chatId, chat, msg, res, generationType, mode = null) {
    if (!hmsCatchUpWanted(chatId, generationType, mode)) return;
    try {
        const cs = await getChatState(chatId);
        // how many replies running left the block out: counted from the replies' own records (the ledger folds the same number into the chat state)
        const lb = isPlainObject(cs.ledger) && isPlainObject(cs.ledger.base) && cs.ledger.base.missedBlocks ? cs.ledger.base.missedBlocks.value : 0;
        const missedNow = ledgerMissed(storyChain(chat), lb);
        if (!res.comp.found) {
            setReplyStatus(chatId, msg, missedNow >= 3 ? 'warning' : 'info', missedNow >= 3
                ? `This model has left out the side-panel block ${missedNow} replies running; each one was fetched with a second call. Settings \u2192 General \u2192 Separate mode does that every time and saves the unused instructions.`
                : `${hmsStatusText(res)} The reply left out the side-panel block, so it is being fetched with a quick second call.`);
            const missed = missedNow;
            setTimeout(() => {
                if (isGenerating(chatId)) {      // you have already sent the next message: do not compete with it
                    setStatus(chatId, 'info', 'The last reply left out the side-panel block. Fetching it was skipped because a new reply started \u2014 press Read again or Refresh when it is done.');
                    pushState(chatId).catch(() => {});
                    return;
                }
                runSeparateUpdate(chatId, msg.id, msg.swipe_id ?? 0).then(async () => {          // H2B-11: for this swipe, not whichever shows then
                    if (missed >= 3) {
                        setStatus(chatId, 'warning', `This model has left out the side-panel block ${missed} replies running; each one was fetched with a second call. Settings \u2192 General \u2192 Separate mode does that every time and saves the unused instructions.`);
                        await pushState(chatId);
                    }
                }).catch(e => logW(`[RPG Companion HMS] Catch-up call failed: ${e?.message || e}`));
            }, CATCHUP_DELAY_MS);
        }
    } catch (e) { logW(`[RPG Companion HMS] Catch-up check failed: ${e?.message || e}`); }
}

/**
 * H2J-3: the dropped-lines guard of a reply as the chat stands now. The one saved with the reply holds while the HUD reply before it
 * is still the one it was measured against; when that reply was deleted or swiped, it is measured again against the one before it now.
 */
function hmsGuardNow(chat, msg) {
    const rec = getSwipeData(msg), g = rec && rec.hudGuard;
    if (!g || typeof rec.guardOf !== 'string') return g || null;           // none, or a record from before the key
    const pm = previousHudMsg(chat, msg.id);
    if ((pm ? `${pm.id}:${pm.swipe_id ?? 0}` : '') === rec.guardOf) return g;
    const hud = parseHud(textOf(msg.content)), prev = pm ? parseHud(textOf(pm.content)) : null;
    const out = { noHud: false, swapped: false, missing: [], restored: g.restored || [], at: g.at };
    if (!hud) out.noHud = !!prev;
    else if (settings.hmsGuard && prev) {
        if (isHudSwap(prev, hud)) out.swapped = true;
        else out.missing = diffHud(prev, hud).filter(m => !out.restored.includes(m.key));
    }
    return out;
}

/** Panel payload for the latest HUD. Always read from message content, so user edits count. */
function hmsPanelState(chatId, chat, st) {
    const msg = latestHudMessage(chat);
    const hud = msg ? parseHud(textOf(msg.content)) : null;
    const g = msg ? hmsGuardNow(chat, msg) : null;
    let guard = null;
    if (g) {
        const curKeys = new Set(hud ? hud.lines.map(l => l.key) : []);
        const cfg = hmsCfg();
        guard = {
            noHud: !!g.noHud && !hud,
            swapped: !!g.swapped,
            // Carrier lines are the ones whose printed text keeps a lorebook entry loaded.
            missing: (g.missing || []).filter(x => !curKeys.has(x.key)).map(x => ({ ...x, carrier: hmsIsCarrier(x.key, cfg) }))
                .filter(x => x.carrier || !hmsIsSelfClearing(x.key, cfg))
                .sort((a, b) => (b.carrier ? 1 : 0) - (a.carrier ? 1 : 0)),
            // Injuries healed, a condition passed, an exam resolved: gone by the engine's own rules.
            cleared: (g.missing || []).filter(x => !curKeys.has(x.key) && !hmsIsCarrier(x.key, cfg) && hmsIsSelfClearing(x.key, cfg)),
            restored: g.restored || []
        };
    }
    const pins = {};
    for (const [k, v] of Object.entries(st.pins || {})) pins[k] = v.text;
    for (const [k, v] of Object.entries(st.pins || {})) { const nk = hudLabelKey(k); if (!(nk in pins)) pins[nk] = v.text; }   // old emoji-led keys mark their line too
    return {
        active: true,
        messageId: msg ? msg.id : null,
        hud: hud ? { lines: hud.lines, time: hud.time, location: hud.location, arc: hud.arc, quests: hud.quests, fromHtml: !!hud.find.fromHtml } : null,
        noHud: hud ? null : hudDiagnosis(msg),
        guard,
        pins,
        questNotes: st.questNotes || [],
        // people the latest reply reports who are not in the scene (the People page marks them)
        away: (() => { try { return [...sceneAway(chat).values()]; } catch { return []; } })(),
        atlas: (() => { try { return atlasHereInfo(chatId, hud); } catch (e) { logW(`[RPG Companion HMS] Atlas read failed: ${e?.message || e}`); return null; } })(),
        statuses: (() => { try { return npcStatusPanel(chat, st); } catch (e) { logW(`[RPG Companion HMS] Statuses read failed: ${e?.message || e}`); return null; } })(),
        inventory: (() => { try { return invPanel(chat, st); } catch { return null; } })(),
        bodies: (() => { try { return npcBodyPanel(chat, st); } catch (e) { logW(`[RPG Companion HMS] Bodies read failed: ${e?.message || e}`); return null; } })(),
        plans: (() => { try { return planPanel(chatId, chat); } catch (e) { logW(`[RPG Companion HMS] Floor plan read failed: ${e?.message || e}`); return null; } })(),
        arcCheck: (() => { try { return arcCheck(chatId, hud); } catch { return null; } })(),
        mapBank: (() => { try { if (!posCfg().bank || !hud) return null; const rooms = mapBankList(hud); const k = posRoomKey(hud); return { rooms, here: mapBankKey(hud), chatRoom: !!(k && isPlainObject(st.rooms) && st.rooms[k]) }; } catch { return null; } })(),
        ...hmsPanelSections(chatId, chat, st, hud)
    };
}

/** The page cards of the panel payload; each one is read on its own, so one failing card leaves the others whole. */
function hmsPanelSections(chatId, chat, st, hud) {
    const userName = userNameCache.get(chatId) || null;
    const emptyMagic = () => ({ pools: [], meters: [], arts: [], cooldowns: [], spellbook: Array.isArray(st.spellbook) ? st.spellbook.slice(-60) : [] });
    let systems = null, party = null, relations = null, comms = null, you = null, magic = null, map = null, minds = null, buildings = null, gates = null, chars = null, now = null, papers = null, race = null, health = null;
    try { now = hmsNowPanel(chat); } catch { now = null; }
    try { papers = papersOf(chat, userName, st, chatId); } catch { papers = null; }
    try { map = hmsMapPanel(chat, st, chatId === SANDBOX_ID); } catch (e) { logW(`[RPG Companion HMS] Map read failed: ${e?.message || e}`); }
    try { lorePoolWake(chatId); } catch { /* the cards, spells and gates fill in after the first reply, then */ }
    let foldNow = null;
    try { if (simWanted()) { foldNow = simFold(chat, st, { userName }); minds = simPanel(foldNow); } } catch (e) { logW(`[RPG Companion HMS] Minds read failed: ${e?.message || e}`); }
    let history = null;                                      // each person's history with you and the others, and their milestones
    try { const hm = npcHistoryOf(chat, st, userName, foldNow, chatId); history = Object.fromEntries([...hm.entries()].slice(0, 60).map(([k, v]) => [k, { life: v.life.map(x => ({ kind: x.kind, text: x.text, when: x.when })), between: v.between.map(x => ({ text: x.text, ago: x.ago })) }])); } catch { history = null; }
    try { buildings = hmsBuildingsPanel(chatId, chat, st, foldNow); } catch (e) { logW(`[RPG Companion HMS] Building map failed: ${e?.message || e}`); }
    try { gates = gatePanel(chatId, chat, st, userName, foldNow ? foldNow.rep : null); } catch (e) { logW(`[RPG Companion HMS] Gates read failed: ${e?.message || e}`); }
    try { chars = charPanel(chatId, chat, st, userName, foldNow ? foldNow.rep : null); } catch (e) { logW(`[RPG Companion HMS] Characters read failed: ${e?.message || e}`); }
    try { systems = hmsSystemsPanel(chat, st); } catch (e) { logW(`[RPG Companion HMS] Systems read failed: ${e?.message || e}`); }
    try { party = hmsPartyPanel(chat, st); } catch (e) { logW(`[RPG Companion HMS] Party read failed: ${e?.message || e}`); }
    try { relations = hmsRelationsPanel(chat, st); } catch (e) { logW(`[RPG Companion HMS] Relationships read failed: ${e?.message || e}`); }
    try { comms = hmsCommsPanel(chat, st); } catch (e) { logW(`[RPG Companion HMS] Phone read failed: ${e?.message || e}`); }
    try {
        const tl = hmsTimeline(chat), sysNow = tl.length ? hmsReadSystems(tl[tl.length - 1].hud) : null;
        you = hmsYouPanel(chat, st, null, sysNow); magic = hmsMagicPanel(chat, st, null, sysNow);
        try {
            // the spell list from the lorebook rides in the Magic card, even where the HUD shows no pool
            const spl = spellPanel(chatId, chat, st, hud);
            if (spl) { magic = magic || emptyMagic(); magic.spells = spl; }
        } catch (e) { logW(`[RPG Companion HMS] Spell list failed: ${e?.message || e}`); }
        try {
            // contracted spirits ride in the Magic card too
            const spr = spiritPanel(chatId, chat, hud, userName);
            if (spr) { magic = magic || emptyMagic(); magic.spirits = spr; }
        } catch (e) { logW(`[RPG Companion HMS] Spirits failed: ${e?.message || e}`); }
        try {
            // Authorities, Divine Protections, curses, meters, grades and pleas, with the lore their lines load
            const pw = hmsCfg().magic && hmsCfg().magic.powers === false ? null : powersPanel(chatId, hud);
            if (pw) { magic = magic || emptyMagic(); magic.powers = pw; }
        } catch (e) { logW(`[RPG Companion HMS] Powers failed: ${e?.message || e}`); }
        try {
            if (!(hmsCfg().you && hmsCfg().you.race === false)) {
                const tryOne = chatId === SANDBOX_ID && sandbox && sandbox.raceTry ? (SANDBOX_RACE_TRY.find(([l]) => l === sandbox.raceTry) || [])[1] : null;
                race = racePanel(chatId, hud, tryOne || null);
                // the shape you are in now, and how the race changed over the story
                if (race) { race.now = raceNow(chatId, chat, st, race, hud); race.evolution = raceEvolution(chat); race.evolvedNow = !!(race.evolution.length && chat.length && race.evolution[race.evolution.length - 1].msgId === [...chat].reverse().find(m => m && m.role === 'assistant')?.id); }
            }
        } catch (e) { logW(`[RPG Companion HMS] Race failed: ${e?.message || e}`); }
        try {
            if (hlCfg().on) {
                // the body follows the race card: in the test zone, a race tried shows how that body takes the same wounds
                // (the model's own block, {{rpgc_health}}, always reads the HUD's own race)
                health = hlPanel(chatId, chat, st, race, userName);
                you = hlHideHp(you, hud);
            }
        } catch (e) { logW(`[RPG Companion HMS] Body read failed: ${e?.message || e}`); }
        if (you && comms && comms.balance) you.balance = comms.balance;
        if (systems) {
            // quest details from the story, joined to the quests the HUD lists
            const det = questDetailsLatest(chat), now = systems.clock;
            // the HUD writes "Name #1572188", the story block often just "Name": match without the code
            const find = (n) => { const k = questKey(n); return k ? det.find(d => { const dk = questKey(d.name || d.key); return dk && (dk === k || dk.startsWith(k) || k.startsWith(dk)); }) : null; };
            // a bare time ("08:40") is read from the clock of the reply that gave it, so a passed deadline shows overdue
            const whenOf = (d) => hmsParseWhen(d.deadline, d.readAt !== null && d.readAt !== undefined ? d.readAt : now);
            const attach = (q) => { const d = find(q.name); if (!d) return q; const when = whenOf(d); return { ...q, ...d, name: q.name, dueIn: when !== null && now !== null ? when - now : null }; };
            systems.quests = systems.quests.map(attach);
            for (const d of det) if (!systems.quests.some(q => { const k = questKey(q.name), dk = questKey(d.name || d.key); return k && dk && (k === dk || k.startsWith(dk) || dk.startsWith(k)); })) { const when = whenOf(d); systems.quests.push({ ...d, state: null, cls: 'active', fromStory: true, dueIn: when !== null && now !== null ? when - now : null }); }
            systems.questFocus = st.questFocus || null;
        }
    } catch (e) { logW(`[RPG Companion HMS] You/Magic read failed: ${e?.message || e}`); }
    // A party member in agony or at the end of their strength is a danger, not a mood.
    if (systems && party) for (const m of party.members) for (const a of m.alerts) if (a.sev === 'high' && ['hunger', 'fatigue', 'pain'].includes(a.dim)) systems.danger.push(a.text);
    return { systems, party, relations, comms, you, magic, map, minds, buildings, gates, chars, now, papers, race, health, history };
}

// ───────────────────────────── HMS systems ─────────────────────────────
// The read layer: vitals, wounds, conditions, mind, abilities, quests and inline
// blocks, all READ from the HUD the engine printed. Nothing here computes a value
// the engine owns. The survival clock adds one thing the model is bad at —
// elapsed-time arithmetic off the HUD clock — and hands it over as facts.
const HMS_MIND_SCALE = ['calm', 'uneasy', 'agitated', 'frightened', 'panicked', 'broken'];
const HMS_TRACK_NAMES = {
    fatigue: ['Rested', 'Tired', 'Fatigued', 'Exhausted', 'Collapsing'],
    hunger: ['Fed', 'Hungry', 'Very hungry', 'Starving', 'Starving (critical)'],
    thirst: ['Hydrated', 'Thirsty', 'Dehydrated', 'Severely dehydrated', 'Dehydrated (critical)']
};
const HMS_MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

function hmsCfg() {
    return mergeDeep(HMS_SYS_DEFAULTS, (settings && settings.hmsSystems) || {});
}

// ── small parsing helpers ──

function hmsList(text) {
    return String(text || '').split(/[,\n]/).map(s => s.trim()).filter(Boolean);
}

function hmsNorm(s) {
    return String(s || '').replace(/^[^\p{L}\p{N}[]+/u, '').replace(/[:\s]+$/, '').trim().toLowerCase();
}

/** Splits on a separator only where it sits outside (), [] and {}. */
function hmsSplitTop(str, sepRe) {
    const s = String(str || '');
    const out = [];
    let depth = 0, start = 0;
    for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (c === '(' || c === '[' || c === '{') depth++;
        else if ((c === ')' || c === ']' || c === '}') && depth > 0) depth--;
        else if (depth === 0) {
            sepRe.lastIndex = 0;
            const m = sepRe.exec(s.slice(i));
            if (m && m.index === 0 && m[0].length) {
                out.push(s.slice(start, i));
                i += m[0].length - 1;
                start = i + 1;
            }
        }
    }
    out.push(s.slice(start));
    return out.map(x => x.trim()).filter(Boolean);
}

function hmsNum(s) {
    const n = Number(String(s).replace(/,/g, ''));
    return Number.isFinite(n) ? n : null;
}

/** Everything after "Label:" on the raw line, so values carrying " | " stay whole. */
function hmsAfterLabel(text, label) {
    const t = String(text);
    const i = t.toLowerCase().indexOf(String(label).toLowerCase());
    if (i < 0) return '';
    const rest = t.slice(i + label.length);
    const c = rest.indexOf(':');
    return c >= 0 ? rest.slice(c + 1).trim() : rest.trim();
}

// ── inline blocks ──

const HMS_BLOCK_FENCE_RE = /^\s*[─━═]{5,}\s*$/;

/**
 * Marks lines that sit inside a ─── fenced inline block. A block is not a line:
 * it takes no slot, is rendered by its own module while that mode is active, and
 * its rows move live — so the guard and pins must leave its rows alone.
 */
function hmsMarkBlocks(lines) {
    let inBlock = false, title = null, idx = 0;
    const blocks = [];
    let cur = null;
    for (const l of lines) {
        if (HMS_BLOCK_FENCE_RE.test(l.text)) {
            l.block = 'fence';
            if (inBlock) { inBlock = false; cur = null; }
            else { inBlock = true; title = null; cur = { title: null, rows: [] }; blocks.push(cur); idx++; }
            continue;
        }
        if (!inBlock) continue;
        const t = l.text.trim();
        if (!title) {
            const m = t.match(/^\[([^\]]{2,80})\]$/);
            title = m ? m[1].trim() : `Block ${idx}`;
            cur.title = title;
        }
        l.block = title;
        cur.rows.push(l.text);
    }
    return blocks.filter(b => b.rows.length);
}

// ── clock ──

/** In-world minutes from the HUD's own clock. Null when the HUD carries no time. */
function hmsClock(hud) {
    if (!hud) return null;
    const top = hud.lines.filter(l => !l.block).slice(0, 4).map(l => l.text).join(' | ');
    const tm = top.match(/\b(\d{1,2}):(\d{2})(?:\s*([AaPp])\.?[Mm]\.?)?/);
    if (!tm) return null;
    let hh = Number(tm[1]) % 24;
    const mm = Number(tm[2]);
    if (tm[3]) {
        const pm = /p/i.test(tm[3]);
        if (hh === 12) hh = pm ? 12 : 0; else if (pm) hh += 12;
    }
    const minuteOfDay = hh * 60 + mm;
    const iso = top.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);                    // 2026-03-04
    if (iso && Number(iso[2]) >= 1 && Number(iso[2]) <= 12 && Number(iso[3]) >= 1 && Number(iso[3]) <= 31) {
        return { minutes: Math.floor(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])) / 86400000) * 1440 + minuteOfDay, dated: true, yearKnown: true };
    }
    const monthAt = (w) => HMS_MONTHS.findIndex(x => x.startsWith(w.slice(0, 3).toLowerCase()));   // "Mar", "March"
    const mon = top.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\.?\s+(\d{1,2})\b/i);
    if (!mon) {
        // "23 October 1994": the day before the month, read from the clock's own line (a birthday lower down is not today)
        const clockLine = hud.lines.filter(l => !l.block).slice(0, 4).map(l => l.text).find(x => /\b\d{1,2}:\d{2}\b/.test(x)) || top;
        const dmy = clockLine.match(/\b(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\.?(?:\s+(\d{4}))?\b/i);
        if (dmy) {
            const y4 = dmy[3] ? Number(dmy[3]) : null;
            const days = Math.floor(Date.UTC(y4 || 2001, monthAt(dmy[2]), Number(dmy[1])) / 86400000);
            return { minutes: days * 1440 + minuteOfDay, dated: true, yearKnown: !!y4 };
        }
    }
    if (mon) {
        const mi = monthAt(mon[1]);
        const y = top.match(/\bYear\s+(\d+)/i);
        // "Year N" marks a school year that opens in April; January to March belong to the next calendar year.
        const yr = y ? (Number(y[1]) - 1) + (mi < 3 ? 1 : 0) : 0;
        const days = Math.floor(Date.UTC(2001 + yr, mi, Number(mon[2])) / 86400000);
        return { minutes: days * 1440 + minuteOfDay, dated: true, yearKnown: !!y };
    }
    const dm = top.match(/\bDay[:\s]+(\d+)/i);
    if (dm) return { minutes: (Number(dm[1]) - 1) * 1440 + minuteOfDay, dated: true, yearKnown: true };
    return { minutes: minuteOfDay, dated: false, yearKnown: false };
}

function hmsSpan(min) {
    if (min === null || min === undefined || !Number.isFinite(min)) return '';
    const m = Math.max(0, Math.round(min));
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 48) return `${h}h${m % 60 ? ' ' + (m % 60) + 'm' : ''}`;
    const d = Math.floor(h / 24);
    return `${d}d${h % 24 ? ' ' + (h % 24) + 'h' : ''}`;
}

// ── vitals and meters ──

function hmsLabelIn(label, list) {
    const n = hmsNorm(label);
    if (!n) return false;
    return list.some(x => { const k = hmsNorm(x); return k && (n === k || n.startsWith(k + ' ')); });
}

function hmsFieldsOf(l) {
    // bold around a label or a value ("**HP:** 40/100", "HP: **40/100**") is not part of it
    const bare = (t) => String(t).replace(/^[\s*]+|[\s*]+$/g, '');
    const clean = (f) => ({ ...f, label: f.label ? bare(f.label) : f.label, value: f.value == null ? f.value : bare(f.value) });
    if (l.kind === 'field' && l.fields) return l.fields.map(clean);
    const parts = String(l.text).trim().split(/\s+\|\s+/);
    return parts.map(p => {
        const fm = p.match(/^([^:]{1,40}?):\s*(.*)$/);
        return clean(fm ? { label: fm[1].trim(), value: fm[2].trim() } : { label: null, value: p.trim() });
    });
}

function hmsReadVitals(hud, cfg) {
    const pools = hmsList(cfg.vitals.pools);
    const health = hmsList(cfg.vitals.healthPools);
    const inverted = hmsList(cfg.vitals.invertedMeters);
    const vitals = [], meters = [], notes = [];
    for (const l of hud.lines) {
        if (l.block === 'fence') continue;
        const fields = hmsFieldsOf(l);
        fields.forEach((f, i) => {
            if (!f.label) return;
            const fm = String(f.value).match(/^\s*(-?[\d,.]+)\s*\/\s*([\d,.]+)/);
            if (fm && hmsLabelIn(f.label, pools)) {
                const cur = hmsNum(fm[1]), max = hmsNum(fm[2]);
                if (cur === null || !max) return;
                const pct = Math.max(0, Math.min(100, (cur / max) * 100));
                const isHealth = hmsLabelIn(f.label, health);
                let level = 'ok';
                if (isHealth && pct <= cfg.vitals.criticalPct) level = 'critical';
                else if (pct <= cfg.vitals.lowPct) level = 'low';
                vitals.push({ label: f.label.replace(/^[^\p{L}\p{N}]+/u, ''), cur, max, pct, health: isHealth, level, lineKey: l.key });
                return;
            }
            const pm = String(f.value).match(/(-?\d{1,3}(?:\.\d+)?)\s*%/);
            if (pm && !/^(stage|status)$/i.test(f.label)) {
                const pct = Math.max(0, Math.min(100, Number(pm[1])));
                const inv = hmsLabelIn(f.label, inverted);
                const next = fields[i + 1];
                const stage = next && next.label && /^(stage|status)\b/i.test(next.label) ? next.value : (String(f.value).replace(pm[0], '').replace(/[█░▓▒[\]]/g, '').replace(/^\W+|\W+$/g, '').trim() || null);
                const bad = inv ? pct : 100 - pct;
                let level = 'ok';
                if (bad >= 100 - cfg.vitals.criticalPct) level = 'critical';
                else if (bad >= 100 - cfg.vitals.lowPct) level = 'low';
                meters.push({ label: f.label.replace(/^[^\p{L}\p{N}]+/u, ''), pct, inverted: inv, stage, level, lineKey: l.key });
            }
        });
        if (/\bregen\b.*\bsuppressed\b/i.test(l.text)) notes.push(l.text.trim());
    }
    return { vitals, meters, notes };
}

// ── wounds ──

function hmsWoundTag(tag) {
    const t = String(tag || '').toLowerCase();
    if (!t) return 'other';
    if (/magic-?\s*healed|\bhealed\b|closed/.test(t)) return 'healed';
    if (/permanent|malunion|lost for good/.test(t)) return 'permanent';
    if (/cosmetic/.test(t)) return 'cosmetic';
    if (/treated|bandaged|splinted|stitched|dressed|stable|set\b/.test(t)) return 'treated';
    if (/raw|untreated|open|fresh|bleeding/.test(t)) return 'raw';
    return 'other';
}

/** Words a HUD prints for "nothing": not a wound, not a condition. */
const HMS_NOTHING_RE = /^(?:none|no(?:\s+(?:injur(?:y|ies)|wounds?|conditions?))?|nil|nothing|healthy|unharmed|unhurt|uninjured|n\/a|—|–|-)\.?$/i;
function hmsReadWounds(hud) {
    const out = [];
    for (const l of hud.lines) {
        if (l.block === 'fence') continue;
        if (!/^\s*(?:[^\p{L}\p{N}\s]\s*)?(injuries|injury|wounds?)\s*:/iu.test(l.text)) continue;
        const label = l.text.match(/(injuries|injury|wounds?)/i)[1];
        let body = hmsAfterLabel(l.text, label);
        // An Injuries line can share its row with other fields ("… | Condition: …").
        body = body.split(/\s+\|\s+(?=[^|:]{1,40}:)/)[0].replace(/[<>]/g, '');   // wound text is shown as markup in places: no angle brackets
        for (const part of hmsSplitTop(body, /,\s*/g)) {
            const m = part.match(/^(.*\S)\s+[—–-]\s+(.+)$/);
            const name = (m ? m[1] : part).trim();
            const tag = m ? m[2].trim() : '';
            if (!name || HMS_NOTHING_RE.test(name)) continue;
            out.push({ name, tag, cls: hmsWoundTag(tag), text: part, key: lockKey(name) });
        }
    }
    return out;
}

// ── conditions ──

function hmsParseLadders(text) {
    const map = {};
    for (const line of String(text || '').split('\n')) {
        const m = line.match(/^\s*([^:]{2,40}):\s*(.+)$/);
        if (!m) continue;
        const rungs = m[2].split(/\s*>\s*/).map(s => s.trim()).filter(Boolean);
        if (rungs.length >= 2) map[m[1].trim().toLowerCase()] = { name: m[1].trim(), rungs };
    }
    return map;
}

const HMS_STAGE_WORDS = [
    [/^(minor|mild|slight|light|early|tired|hungry|thirsty|frostnip)\b/i, 1],
    [/^(moderate|medium|fatigued|malnourished|spreading|superficial)\b/i, 2],
    [/^(severe|serious|heavy|major|starving|established|deep|extreme)\b/i, 3],
    [/^(critical|lethal|fatal|collapse|systemic|total|terminal)\b/i, 4]
];

function hmsStageOf(word, ladder) {
    const w = String(word || '').trim();
    if (!w) return null;
    const sm = w.match(/^stage\s*(\d+)/i);
    if (sm) return { rank: Number(sm[1]), max: ladder ? ladder.rungs.length : Math.max(4, Number(sm[1])), label: ladder && ladder.rungs[Number(sm[1]) - 1] ? `Stage ${sm[1]} — ${ladder.rungs[Number(sm[1]) - 1]}` : `Stage ${sm[1]}` };
    if (ladder) {
        const i = ladder.rungs.findIndex(r => r.toLowerCase() === w.toLowerCase());
        if (i >= 0) return { rank: i + 1, max: ladder.rungs.length, label: ladder.rungs[i] };
    }
    for (const [re, rank] of HMS_STAGE_WORDS) if (re.test(w)) return { rank, max: ladder ? ladder.rungs.length : 4, label: w };
    return null;
}

const HMS_CONDITION_NONE_RE = /^(?:none|no|nil|n\/a|healthy|normal|unharmed|unhurt|uninjured|—|–|-)\.?$/i;
function hmsReadConditions(hud, cfg) {
    const ladders = hmsParseLadders(cfg.body.ladders);
    const mindNames = hmsList(cfg.body.mindNames).map(x => x.toLowerCase());
    const isMind = (name) => { const n = name.toLowerCase(); return mindNames.some(m => n === m || n.startsWith(m + ' ') || n.endsWith(' ' + m)); };
    const out = [];
    // Labelled fields read as conditions ("Thirst State: Mild" on the vampire line).
    const cfields = hmsList(cfg.body.conditionFields);
    for (const l of hud.lines) {
        if (l.block === 'fence' || !cfields.length) continue;
        for (const f of hmsFieldsOf(l)) {
            if (!f.label || !hmsLabelIn(f.label, cfields) || !f.value || HMS_CONDITION_NONE_RE.test(f.value.trim())) continue;
            const label = f.label.replace(/^[^\p{L}\p{N}]+/u, '').trim();
            const lad = ladders[label.toLowerCase()] || null;
            const st = hmsStageOf(f.value.trim(), lad);
            out.push({ name: label, text: `${label}: ${f.value}`, key: lockKey(label), stage: st ? st.label : f.value.trim(), rank: st ? st.rank : null, max: st ? st.max : null,
                recovering: /recover/i.test(f.value), detail: null, mind: isMind(label), critical: !!(st && st.rank >= st.max) });
        }
    }
    for (const l of hud.lines) {
        if (l.block === 'fence') continue;
        if (!/^\s*(?:[^\p{L}\p{N}\s]\s*)?conditions?\s*:/iu.test(l.text)) continue;
        let body = hmsAfterLabel(l.text, l.text.match(/conditions?/i)[0]);
        body = body.split(/\s+\|\s+(?=[^|:]{1,40}:)/)[0];
        for (const part of hmsSplitTop(body, /,\s*/g)) {
            const pm = part.match(/^(.*?)\s*\((.*)\)\s*$/);
            let name = (pm ? pm[1] : part).trim();
            if (!name || HMS_CONDITION_NONE_RE.test(name)) continue;
            const inner = pm ? hmsSplitTop(pm[2], /,\s*/g) : [];
            let ladder = ladders[name.toLowerCase()] || null;
            let stage = null, recovering = false;
            const detail = [];
            for (const bit of inner) {
                if (/recover/i.test(bit)) { recovering = true; continue; }
                const s = stage ? null : hmsStageOf(bit, ladder);
                if (s) stage = s; else detail.push(bit);
            }
            if (!stage) {
                // "Severe Shock": the name itself is a rung of a ladder.
                for (const lad of Object.values(ladders)) {
                    const i = lad.rungs.findIndex(r => r.toLowerCase() === name.toLowerCase());
                    if (i >= 0) { ladder = lad; stage = { rank: i + 1, max: lad.rungs.length, label: lad.rungs[i] }; name = lad.name; break; }
                }
            }
            const top = stage ? stage.rank >= stage.max : false;
            out.push({
                name,
                text: part,
                key: lockKey(name),
                stage: stage ? stage.label : null,
                rank: stage ? stage.rank : null,
                max: stage ? stage.max : null,
                recovering,
                detail: detail.join(', ') || null,
                mind: isMind(name),
                critical: !recovering && (top || (stage && stage.max >= 4 && stage.rank / stage.max >= 0.75))
            });
        }
    }
    return out;
}

// ── status flags ──

function hmsReadFlags(hud, cfg) {
    const mindNames = hmsList(cfg.body.mindNames).map(x => x.toLowerCase());
    const out = [];
    for (const l of hud.lines) {
        if (l.block === 'fence') continue;
        const mm = l.text.trim().match(/^\[([^\]:|]{2,40}?)\s*:\s*(.*)\]$/);
        // A bracket line whose tag is a mind name ([MENTAL COUNCIL: Echidna (Greed), …]) lists who
        // lives in the mind; each one shows under Mind.
        if (mm && !/^(STATUS|WARNING)$/i.test(mm[1].trim()) && mindNames.includes(mm[1].trim().toLowerCase())) {
            const group = hmsTitle(mm[1].trim());
            for (const part of hmsSplitTop(mm[2], /,\s*/g)) {
                const pm = part.match(/^(.*?)\s*\((.*)\)\s*$/);
                out.push({ kind: 'mind', group, name: (pm ? pm[1] : part).trim(), detail: pm ? pm[2] : null, mind: true, lineKey: l.key });
            }
            continue;
        }
        const m = l.text.trim().match(/^\[(STATUS|WARNING)\s*:\s*(.*)\]$/i);
        if (!m) continue;
        for (const part of hmsSplitTop(m[2], /,\s*/g)) {
            const pm = part.match(/^(.*?)\s*\((.*)\)\s*$/);
            const name = (pm ? pm[1] : part).trim();
            const n = name.toLowerCase();
            out.push({ kind: m[1].toUpperCase() === 'WARNING' ? 'warning' : 'status', name, detail: pm ? pm[2] : null, mind: mindNames.some(x => n.includes(x)), lineKey: l.key });
        }
    }
    return out;
}

// ── abilities ──

function hmsParseVocab(text) {
    const cats = [];
    for (const line of String(text || '').split('\n')) {
        const m = line.match(/^\s*([^:]{2,40}):\s*(.+)$/);
        if (!m) continue;
        const tags = [], labels = [];
        for (const p of hmsList(m[2])) {
            const b = p.match(/^\[(.+)\]$/);
            if (b) tags.push(b[1].trim().toUpperCase()); else labels.push(p);
        }
        cats.push({ name: m[1].trim(), tags, labels });
    }
    return cats;
}

function hmsItemsOf(value) {
    return hmsSplitTop(value, /\s*(?:,|\s·\s|\s\/\s)\s*/g).map(raw => {
        let name = raw, state = null, level = null;
        const sm = name.match(/^(.*\S)\s*\(([^()]*)\)\s*$/);
        if (sm) { name = sm[1]; state = sm[2].trim(); }
        if (state && /^\d+$/.test(state)) { level = Number(state); state = null; }   // "Necromancer (15)"
        const lv = name.match(/\s*\bL[Vv]\.?\s*(\d+)\b/);
        if (lv) { level = Number(lv[1]); name = name.replace(lv[0], ''); }
        return { name: name.trim(), state, level };
    }).filter(i => i.name);
}

function hmsSing(s) {
    return hmsNorm(s).replace(/ies$/, 'y').replace(/s$/, '');
}

/** A bracket tag matches a vocabulary tag exactly or as its leading words: [PERFECT WARRIOR ACTIVE] is [PERFECT WARRIOR]. */
function hmsTagIs(tag, want) {
    const a = String(tag).toUpperCase().trim(), b = String(want).toUpperCase().trim();
    return a === b || a.startsWith(b + ' ');
}

function hmsTitle(s) {
    return String(s).toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}

function hmsReadAbilities(hud, cfg) {
    const cats = hmsParseVocab(cfg.abilities.vocabulary);
    const groups = new Map();
    const add = (cat, item) => {
        if (!groups.has(cat)) groups.set(cat, []);
        const list = groups.get(cat);
        if (!list.some(x => x.name.toLowerCase() === item.name.toLowerCase() && (x.label || '') === (item.label || ''))) list.push(item);
    };
    for (const l of hud.lines) {
        if (l.block === 'fence') continue;
        const t = l.text.trim();
        let m = t.match(/^\[([^\]:|]{1,40}?)\s*:\s*([^\]]*)\]\s*(?:\((.*)\))?\s*$/);
        if (m) {
            const tag = m[1].trim().toUpperCase();
            const cat = cats.find(c => c.tags.some(x => hmsTagIs(tag, x)));
            if (!cat) continue;
            const bits = m[2].split(/\s*\|\s*/);
            const src = tag;
            const extra = bits.slice(1).map(b => b.replace(/^([A-Z ]+):/, (x, k) => k.charAt(0) + k.slice(1).toLowerCase() + ':')).join(' · ');
            // Keep the tag when the category name alone would not say what the value is ([AXIOM: Live]).
            const same = hmsSing(tag) === hmsSing(cat.name);
            // One bracket can hold several ([AUTHORITY: Return by Death, Authority of Sloth (…)]),
            // and a state can follow " - " ([AUTHORITY: Sloth - Awakening: Invisible Providence]).
            for (const piece of hmsSplitTop(bits[0], /,\s*/g)) {
                let name = piece, st = null;
                const pm = name.match(/^(.*\S)\s*\(([^()]*)\)\s*$/);
                if (pm) { name = pm[1]; st = pm[2]; }
                const dm = name.match(/^(.*?\S)\s+-\s+(.+)$/);
                if (dm) { name = dm[1]; st = [dm[2], st].filter(Boolean).join(' · '); }
                add(cat.name, { name: name.trim(), state: [st, m[3], extra].filter(Boolean).join(' · ') || null, level: null, label: same ? null : hmsTitle(tag), lineKey: l.key, src });
            }
            continue;
        }
        m = t.match(/^\[([^\]]{1,60})\]\s*(?:\((.*)\))?\s*$/);
        if (m) {
            const tag = m[1].split(/[:|]/)[0].trim().toUpperCase();
            const cat = cats.find(c => c.tags.some(x => hmsTagIs(tag, x)));
            if (cat) add(cat.name, { name: hmsTitle(m[1].trim()), state: m[2] || null, level: null, label: null, lineKey: l.key, src: tag });
            continue;
        }
        const fields = hmsFieldsOf(l);
        for (let i = 0; i < fields.length; i++) {
            const f = fields[i];
            if (!f.label) continue;
            const cat = cats.find(c => hmsLabelIn(f.label, c.labels));
            if (!cat) continue;
            let value = f.value;
            while (fields[i + 1] && !fields[i + 1].label) { value += ', ' + fields[i + 1].value; i++; }
            // "Talent: X | Status: Active" — a Status field right after belongs to this item.
            let status = null;
            if (fields[i + 1] && fields[i + 1].label && /^(status|state)$/i.test(fields[i + 1].label)) { status = fields[i + 1].value; i++; }
            if (/^[\d,.\s]+$/.test(value)) continue;   // "Job Lvl: 70" is a number, not an ability
            const lbl = f.label.replace(/^[^\p{L}\p{N}]+/u, '').trim();
            const showLabel = hmsSing(lbl) !== hmsSing(cat.name) ? lbl : null;
            for (const it of hmsItemsOf(value)) add(cat.name, { ...it, state: [it.state, status].filter(Boolean).join(' · ') || null, label: showLabel, lineKey: l.key, src: lbl.toUpperCase() });
        }
    }
    return cats.filter(c => groups.has(c.name)).map(c => ({ category: c.name, items: groups.get(c.name) }));
}

// ── quests and objectives ──

function hmsParseStates(text) {
    const map = [];
    for (const line of String(text || '').split('\n')) {
        const m = line.match(/^\s*([a-z]+)\s*:\s*(.+)$/i);
        if (m) map.push({ cls: m[1].toLowerCase(), words: hmsList(m[2]).map(w => w.toLowerCase()) });
    }
    return map;
}

function hmsStateClass(state, states) {
    const s = String(state || '').trim().toLowerCase();
    if (!s) return 'active';
    for (const st of states) if (st.words.some(w => s === w || s.startsWith(w + ' ') || s.startsWith(w + ' —'))) return st.cls;
    return 'other';
}

function hmsReadQuests(hud, cfg) {
    const labels = hmsList(cfg.quests.labels);
    const states = hmsParseStates(cfg.quests.states);
    const quests = [];
    let questKey = null;
    // Bracket quests ([MAIN QUEST: Survive the First Loop]) — a tag in the labels list.
    const qtags = labels.map(x => (x.match(/^\[(.+)\]$/) || [])[1]).filter(Boolean);
    for (const l of hud.lines) {
        const bm = l.text.trim().match(/^\[([^\]:|]{2,40}?)\s*:\s*(.*)\]$/);
        if (!bm || !qtags.some(t => hmsTagIs(bm[1].trim(), t))) continue;
        const tag = hmsTitle(bm[1].trim());
        const pm = bm[2].match(/^(.*\S)\s+[—–-]\s+(.+)$/);
        const name = (pm ? pm[1] : bm[2]).trim(), state = pm ? pm[2].trim() : null;
        if (name) quests.push({ name, state, cls: hmsStateClass(state, states), key: lockKey(name), kind: tag });
    }
    for (const l of hud.lines) {
        if (l.block) continue;
        const fields = hmsFieldsOf(l);
        const f = fields[0];
        if (!f || !f.label || !hmsLabelIn(f.label, labels)) continue;
        questKey = l.key;
        const body = hmsAfterLabel(l.text, f.label);
        for (const part of hmsSplitTop(body, /\s*(?:;|\s\|\s|\s·\s)\s*/g)) {
            let name = part, state = null;
            const dm = part.match(/^(.*\S)\s+[—–-]\s+(.+)$/);
            if (dm) { name = dm[1]; state = dm[2]; }
            else {
                const pm = part.match(/^(.*\S)\s*\(([^()]+)\)\s*$/);
                if (pm && hmsStateClass(pm[2], states) !== 'other') { name = pm[1]; state = pm[2]; }
            }
            name = name.trim();
            if (!name) continue;
            quests.push({ name, state: state ? state.trim() : null, cls: hmsStateClass(state, states), key: lockKey(name) });
        }
        break;
    }
    // Objective checklists: a Decree, a D&D Milestone, any ✓ / ▸ list.
    const objectives = [];
    let group = null;
    for (const l of hud.lines) {
        const t = l.text;
        const ev = t.trim().match(/^\[EVENT\s*:\s*(.+)\]$/i);
        if (ev) {
            let g = objectives.find(x => x.title === 'Events');
            if (!g) { g = { title: 'Events', items: [] }; objectives.push(g); }
            g.items.push({ text: ev[1].trim(), status: 'active' });
            continue;
        }
        const head = t.match(/^\s*(Decree|Reckoning|Milestone|Objective|Goal|Task|Exam)s?\s*:\s*(.+)$/i);
        if (head) {
            group = { title: `${head[1]}: ${head[2].trim()}`, items: [] };
            objectives.push(group);
            // A Milestone or an Exam is itself the one live objective.
            if (/^(milestone|exam)$/i.test(head[1])) {
                const bits = head[2].split(/\s+\|\s+/);
                group.title = `${hmsTitle(head[1])}: ${bits[0].trim()}`;
                group.items.push({ text: bits.slice(1).join(' \u00B7 ') || bits[0].trim(), status: 'active' });
            }
            continue;
        }
        const cm = t.match(/^\s*([✓✔☑▸►▹☐□])\s*(?:\d+\.)?\s*(.+)$/) || t.match(/^\s{2,}()(\d+\.\s+.+)$/);
        if (cm) {
            if (!group) { group = { title: 'Objectives', items: [] }; objectives.push(group); }
            const mark = cm[1];
            const status = /[✓✔☑]/.test(mark) ? 'done' : /[▸►▹]/.test(mark) ? 'active' : 'todo';
            group.items.push({ text: cm[2].replace(/^\d+\.\s+/, '').trim(), status });
        }
    }
    return { quests, questKey, objectives: objectives.filter(g => g.items.length) };
}

// ── attributes ──

/**
 * Attribute pairs ("STR 10", "STR: [10]", "STR[+2]", "Academics [B +2]", "Judgment C") read from
 * any HUD line, grouped by the block or line they came from.
 */
function hmsReadAttributes(hud, cfg) {
    const names = hmsList(cfg.abilities.attributes);
    if (!names.length) return [];
    const alt = names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|');
    const re = new RegExp(`(?:^|[\\s|·(\\[—–-])(${alt})\\b\\s*:?\\s*\\[?\\s*([A-S][+-]?(?:\\s*[+-]\\d+)?|[+-]?\\d+)\\s*\\]?(?=\\s|$|[|·,)\\]])`, 'g');
    const groups = new Map();
    for (const l of hud.lines) {
        if (l.block === 'fence') continue;
        const t = l.text;
        const title = l.block ? l.block.replace(/\s*—.*$/, '').trim() : (t.match(/^\s*([A-Z]{2,6})\s+[—–-]/) || [])[1] || 'Attributes';
        let m;
        re.lastIndex = 0;
        while ((m = re.exec(t)) !== null) {
            const name = m[1], value = m[2].replace(/\s+/g, ' ').trim();
            if (!groups.has(title)) groups.set(title, []);
            const g = groups.get(title);
            if (!g.some(x => x.name.toLowerCase() === name.toLowerCase())) g.push({ name, value });
        }
    }
    return [...groups.entries()].filter(([, items]) => items.length >= 2).map(([title, items]) => ({ title, items }));
}

// ── immunities ──

function hmsReadImmunities(hud) {
    const all = hud.lines.map(l => l.text).join('\n');
    const undead = /undead immunit/i.test(all);
    return {
        sleep: undead || /\bsleep\s*:\s*immune\b/i.test(all),
        food: undead || /\b(starvation|food)\s*:\s*immune\b/i.test(all),
        drink: undead || /\b(dehydration|drink)\s*:\s*immune\b/i.test(all),
        mindDampened: /emotion suppression/i.test(all),
        reason: undead ? 'Undead' : null
    };
}

// ── aggregate ──

const hmsSysCache = new WeakMap();
let hmsCfgVer = 0;   // bumped on every settings change so cached reads follow new vocabularies

const hmsSysTextCache = new Map();   // HUD text -> systems read from it (bounded)
function hmsReadSystems(hud, cfg) {
    if (!hud) return null;
    const c = cfg || hmsCfg();
    const textKey = hud.lines.map(l => l.text).join('\n');
    const hit = hmsSysCache.get(hud) || hmsSysTextCache.get(textKey);
    if (hit && hit.ver === hmsCfgVer) return hit.sys;
    const blocks = hmsMarkBlocks(hud.lines);
    const sys = {
        clock: hmsClock(hud),
        blocks,
        ...hmsReadVitals(hud, c),
        wounds: hmsReadWounds(hud),
        conditions: hmsReadConditions(hud, c),
        flags: hmsReadFlags(hud, c),
        abilities: hmsReadAbilities(hud, c),
        attributes: hmsReadAttributes(hud, c),
        ...hmsReadQuests(hud, c),
        immunities: hmsReadImmunities(hud)
    };
    Object.defineProperty(sys, '_lines', { value: hud.lines, enumerable: false });   // for panels; never sent
    hmsSysCache.set(hud, { ver: hmsCfgVer, sys });
    hmsSysTextCache.set(textKey, { ver: hmsCfgVer, sys });
    if (hmsSysTextCache.size > 600) hmsSysTextCache.delete(hmsSysTextCache.keys().next().value);
    return sys;
}

// ── history (derived from the chat, so swipes and edits are always honoured) ──

const hmsParseCache = new Map();

function hmsTimeline(chat, limit = 300) {
    const out = [];
    for (let i = chat.length - 1; i >= 0 && out.length < limit; i--) {
        const m = chat[i];
        if (m.role !== 'assistant') continue;
        const text = textOf(m.content);
        // One entry per message and swipe. A hit needs the very same text (a native compare, far cheaper
        // than hashing), so an in-place edit of the same length is re-read, never served stale.
        const ck = `${m.id}:${m.swipe_id ?? 0}`;
        const hit = hmsParseCache.get(ck);
        let hud;
        if (hit && hit.text === text) hud = hit.hud;
        else {
            hud = parseHud(text) || null;
            hmsParseCache.set(ck, { text, hud });
            if (hmsParseCache.size > 3000) hmsParseCache.delete(hmsParseCache.keys().next().value);
        }
        if (hud) out.push({ msg: m, hud });
    }
    out.reverse();
    // Normalise the clock so it only runs forward, except for a genuine rewind
    // (Return by Death resets the body to the Save Point, and so do its timers).
    let prev = null;
    for (const e of out) {
        const c = hmsClock(e.hud);
        e.reset = false;
        if (!c) { e.clock = null; continue; }
        let min = c.minutes;
        if (prev !== null) {
            if (!c.dated) { while (min < prev) min += 1440; }
            else if (!c.yearKnown && min < prev - 90 * 1440) { while (min < prev - 90 * 1440) min += 365 * 1440; }
            else if (min < prev) e.reset = true;
        }
        e.clock = min;
        prev = min;
    }
    return out;
}

function hmsSinceBack(timeline, idxNow, test) {
    let since = null;
    for (let i = idxNow; i >= 0; i--) {
        const e = timeline[i];
        if (!test(hmsReadSystems(e.hud))) break;
        if (e.clock !== null) since = e.clock;
        if (e.reset) break;
    }
    return since;
}

function hmsQuestJournal(timeline) {
    const map = new Map();
    const cfg = hmsCfg();
    timeline.forEach((e, idx) => {
        const sys = hmsReadQuests(e.hud, cfg);
        for (const q of (sys && sys.quests) || []) {
            let j = map.get(q.key);
            if (!j) { j = { name: q.name, first: e.clock, states: [], last: null, lastIdx: idx, cls: q.cls }; map.set(q.key, j); }
            if (!j.states.length || j.states[j.states.length - 1].state !== (q.state || '')) j.states.push({ state: q.state || '', cls: q.cls, at: e.clock });
            j.last = q.state; j.cls = q.cls; j.lastIdx = idx; j.lastAt = e.clock;
        }
    });
    const lastIdx = timeline.length - 1;
    return [...map.values()]
        // A quest that leaves the line while still live has not ended — its name was the
        // only thing loading its entry, so the story can no longer see it.
        .map(j => ({ ...j, current: j.lastIdx === lastIdx, dropped: j.lastIdx !== lastIdx && ['active', 'closing', 'other'].includes(j.cls) }))
        .sort((a, b) => (b.lastIdx - a.lastIdx) || String(a.name).localeCompare(b.name))
        .slice(0, 80);
}

// ── survival clock ──

function hmsHours(text) {
    const hs = String(text || '').split(/[,\s]+/).map(Number).filter(n => Number.isFinite(n) && n > 0);
    return hs.length >= 4 ? hs.slice(0, 4).sort((a, b) => a - b) : null;
}

function hmsStageFor(minutes, hours) {
    if (!hours) return 0;
    const h = minutes / 60;
    let s = 0;
    hours.forEach((t, i) => { if (h >= t) s = i + 1; });
    return s;
}

function hmsSurvival(timeline, st, cfg, sys) {
    const sv = cfg.survival;
    if (!sv.enabled) return null;
    const now = timeline.length ? timeline[timeline.length - 1].clock : null;
    if (now === null) return { paused: true, reason: 'The HUD shows no clock, so elapsed time cannot be measured.', tracks: [], mind: null };

    // Baseline: the story start, or the latest rewind.
    let base = null;
    for (const e of timeline) {
        if (e.clock === null) continue;
        if (base === null || e.reset) base = e.clock;
    }
    const events = [];
    for (const e of timeline) {
        if (e.clock === null || e.clock < base) continue;
        const d = getSwipeData(e.msg);
        const y = d && d.survival;
        if (!y) continue;
        for (const k of ['slept', 'ate', 'drank', 'rested']) if (y[k]) events.push({ kind: k, at: e.clock, src: 'story' });
        if (y.mind) events.push({ kind: 'mind', value: y.mind, at: e.clock, src: 'story' });
    }
    const log = (st.survival && Array.isArray(st.survival.log)) ? st.survival.log : [];
    for (const ev of log) if (Number.isFinite(ev.at) && ev.at >= base && ev.at <= now) events.push({ ...ev, src: 'you' });
    events.sort((a, b) => a.at - b.at);

    let slept = base, ate = base, drank = base, restCredit = 0;
    let mind = null;
    for (const ev of events) {
        if (ev.kind === 'slept') { slept = ev.at; restCredit = 0; }
        else if (ev.kind === 'rested') restCredit += (Number(sv.restCreditHours) || 0) * 60;
        else if (ev.kind === 'ate') ate = ev.at;
        else if (ev.kind === 'drank') drank = ev.at;
        else if (ev.kind === 'mind' && HMS_MIND_SCALE.includes(ev.value)) mind = { value: ev.value, at: ev.at, src: ev.src };
    }
    const awake = Math.max(0, now - slept - Math.min(restCredit, now - slept));
    const conds = sys ? sys.conditions : [];
    const hudOwns = (re) => conds.find(c => re.test(c.name));
    const imm = sys ? sys.immunities : {};
    // where Body & health keeps water and food (or sleep), the survival clock stands down for them: one clock, not two
    let body = null;
    try { const hc = hlCfg(); body = hc.on ? { food: !!hc.food, sleep: !!hc.sleep } : null; } catch { body = null; }
    const mk = (id, on, minutes, hours, re, immune) => {
        const hudC = hudOwns(re);
        let owner = 'tracked';
        if (!on) owner = 'off';
        else if (body && ((id === 'fatigue' && body.sleep) || ((id === 'hunger' || id === 'thirst') && body.food))) owner = 'body';
        else if (immune) owner = 'immune';
        else if (hudC) owner = 'hud';
        const stage = owner === 'tracked' ? hmsStageFor(minutes, hmsHours(hours)) : 0;
        return { id, owner, minutes, stage, stageName: HMS_TRACK_NAMES[id][stage], hudText: hudC ? hudC.text : null, immuneReason: immune ? (imm.reason || 'Immune') : null };
    };
    const tracks = [
        mk('fatigue', sv.fatigue, awake, sv.fatigueHours, /exhaust|fatigue|sleep\s*depriv/i, imm.sleep),
        mk('hunger', sv.hunger, now - ate, sv.hungerHours, /starv|hunger|malnourish/i, imm.food),
        mk('thirst', sv.thirst, now - drank, sv.thirstHours, /dehydrat|thirst/i, imm.drink)
    ];
    const hudMind = conds.find(c => c.mind) || (sys ? sys.flags.find(f => f.mind) : null);
    let mindOut = null;
    if (sv.mind) {
        if (hudMind) mindOut = { owner: 'hud', value: null, hudText: hudMind.text || hudMind.name };
        else mindOut = { owner: 'tracked', value: mind ? mind.value : 'calm', since: mind ? now - mind.at : null, src: mind ? mind.src : null, dampened: !!imm.mindDampened };
    }
    return { paused: false, now, base, tracks, mind: mindOut, events: events.slice(-12) };
}

function hmsSurvivalReminder(sv, userName) {
    if (!sv || sv.paused) return null;
    const parts = [];
    for (const t of sv.tracks) {
        if (t.owner !== 'tracked' || t.stage === 0) continue;
        const what = t.id === 'fatigue' ? 'since last proper sleep' : t.id === 'hunger' ? 'since last meal' : 'since last drink';
        parts.push(`${hmsSpan(t.minutes)} ${what} (${t.stageName})`);
    }
    const mind = sv.mind && sv.mind.owner === 'tracked' && sv.mind.value && sv.mind.value !== 'calm' ? sv.mind.value : null;
    if (!parts.length && !mind) return null;
    const worst = Math.max(0, ...sv.tracks.filter(t => t.owner === 'tracked').map(t => t.stage));
    let s = `[RPG Companion: survival clock for ${userName} — measured from the WORLD STATE clock]\n`;
    if (parts.length) s += `Elapsed: ${parts.join('; ')}.\n`;
    if (mind) s += `State of mind: ${mind}.\n`;
    s += 'These are facts about elapsed time, not HUD lines. Do not print them as lines of their own. ';
    s += 'The engine decides what they mean for the body and the story, and records any resulting Condition in its own HUD line under its own rules. ';
    if (worst >= 4) s += `At this stage the body is failing: collapse, lasting harm or death are real outcomes if ${userName} does not address it.`;
    else if (worst >= 3) s += 'This is severe enough to impair judgment and action, and it worsens if ignored.';
    else s += 'Let it colour the prose proportionately.';
    return s;
}

// ── engine rolls and notices (below the wall) ──

/** Dice the engine itself rolled ("[JUDGMENT (Prof) — d20 14 +3 +2 = 19 vs DC 15 → SUCCESS]") and ✦ notices. */
function hmsReadProseSignals(text) {
    const f = findHud(text);
    const after = f ? String(text).slice(f.bodyEnd) : String(text || '');
    const rolls = [], notices = [];
    for (const line of after.split('\n').slice(0, 80)) {
        const t = line.trim();
        const r = t.match(/^\[[^\]]*?\bd\d+\b[^\]]*?=\s*(-?\d+)\s*(?:vs\.?\s*DC\s*(\d+))?[^\]]*?(?:→|->)\s*([A-Z][A-Z ]+?)\s*\]$/);
        if (r) {
            const what = (t.match(/^\[([^—–\-]+?)\s*[—–-]/) || [])[1] || 'Check';
            rolls.push({ what: what.trim(), total: Number(r[1]), dc: r[2] ? Number(r[2]) : null, result: r[3].trim(), text: t });
            continue;
        }
        if (/^✦\s+\S/.test(t) && t.length <= 160) notices.push(t.replace(/^✦\s+/, ''));
    }
    return { rolls: rolls.slice(-3), notices: notices.slice(0, 4) };
}

// ── panel payload ──

function hmsSystemsPanel(chat, st, cfg) {
    const c = cfg || hmsCfg();
    const timeline = hmsTimeline(chat);
    if (!timeline.length) return null;
    const lastIdx = timeline.length - 1;
    const cur = timeline[lastIdx];
    const sys = hmsReadSystems(cur.hud, c);
    const prevSys = lastIdx > 0 ? hmsReadSystems(timeline[lastIdx - 1].hud, c) : null;
    const latestAssistant = latestHudMessage(chat);
    const now = cur.clock;

    const vitals = sys.vitals.map(v => {
        const p = prevSys ? prevSys.vitals.find(x => x.label.toLowerCase() === v.label.toLowerCase()) : null;
        return { ...v, delta: p && c.vitals.showDeltas ? v.cur - p.cur : null };
    });
    const wounds = sys.wounds.map(w => {
        const since = hmsSinceBack(timeline, lastIdx, s => s.wounds.some(x => x.key === w.key && x.cls === w.cls));
        const first = hmsSinceBack(timeline, lastIdx, s => s.wounds.some(x => x.key === w.key));
        const inTag = since !== null && now !== null ? now - since : null;
        const warn = w.cls === 'raw' && inTag !== null && inTag >= (Number(c.body.rawWarnHours) || 72) * 60;
        return { ...w, inTag, age: first !== null && now !== null ? now - first : null, warn };
    });
    const conditions = sys.conditions.map(cd => {
        const p = prevSys ? prevSys.conditions.find(x => x.key === cd.key) : null;
        let trend = null;
        if (!p) trend = 'new';
        else if (p.rank !== null && cd.rank !== null) trend = cd.rank > p.rank ? 'up' : cd.rank < p.rank ? 'down' : null;
        if (!trend && cd.recovering) trend = 'down';
        const since = hmsSinceBack(timeline, lastIdx, s => s.conditions.some(x => x.key === cd.key && x.rank === cd.rank));
        return { ...cd, trend, inStage: since !== null && now !== null ? now - since : null };
    });
    const cleared = prevSys ? prevSys.conditions.filter(p => !sys.conditions.some(x => x.key === p.key)).map(p => p.name) : [];
    const healed = prevSys ? prevSys.wounds.filter(p => !sys.wounds.some(x => x.key === p.key)).map(p => p.name) : [];

    const danger = [];
    for (const v of vitals) if (v.level === 'critical') danger.push(`${v.label} ${Math.round(v.pct)}%`);
    for (const m of sys.meters) if (m.level === 'critical') danger.push(`${m.label} ${Math.round(m.pct)}%`);
    for (const cd of conditions) if (cd.critical) danger.push(cd.stage ? `${cd.name}: ${cd.stage}` : cd.name);
    for (const w of wounds) if (w.warn) danger.push(`${w.name} untreated for ${hmsSpan(w.inTag)}`);
    for (const f of sys.flags) if (f.kind === 'warning') danger.push(f.name);

    const survival = hmsSurvival(timeline, st, c, sys);
    if (survival && !survival.paused) for (const t of survival.tracks) if (t.owner === 'tracked' && t.stage >= 4) danger.push(`${t.id === 'fatigue' ? 'Fatigue' : t.id === 'hunger' ? 'Hunger' : 'Thirst'}: ${t.stageName}`);
    const journal = hmsQuestJournal(timeline).filter(j => !j.current);
    for (const j of journal) if (j.dropped) danger.push(`Quest "${j.name}" left the HUD while ${j.last || 'live'}`);

    return {
        stale: !!(latestAssistant && latestAssistant.id !== cur.msg.id),
        clock: now,
        clockDated: sys.clock ? sys.clock.dated : false,
        vitals,
        meters: sys.meters,
        notes: sys.notes,
        wounds,
        healed,
        conditions,
        cleared,
        flags: sys.flags,
        abilities: sys.abilities,
        quests: sys.quests,
        objectives: sys.objectives,
        journal: c.quests.journal ? journal : journal.filter(j => j.dropped),
        blocks: sys.blocks,
        attributes: sys.attributes,
        ...hmsReadProseSignals(textOf(cur.msg.content)),
        immunities: sys.immunities,
        survival,
        danger
    };
}

function hmsIsSelfClearing(key, cfg) {
    const c = cfg || hmsCfg();
    return hmsIsCarrier(key, { carriers: c.selfClearing || '' });
}

function hmsIsCarrier(key, cfg) {
    const k = String(key || '').toLowerCase();
    for (const tok of hmsList((cfg || hmsCfg()).carriers)) {
        const b = tok.match(/^\[(.+)\]$/);
        if (b) { if (k.startsWith('module:' + b[1].trim().toLowerCase())) return true; continue; }
        const n = hmsNorm(tok);
        const kk = hmsNorm(k);
        if (n && (kk === n || kk.startsWith(n + ' ') || kk.startsWith(n + '#'))) return true;
    }
    return false;
}


/** Puts a quest back on the Quests line of the latest HUD, where its name loads its entry. */
async function hmsQuestRestore(chatId, name, stateText) {
    const chat = await chatApi.getMessages(chatId);
    const msg = latestHudMessage(chat);
    if (!msg || !name) return false;
    const content = textOf(msg.content);
    if (!parseHud(content)) return false;
    const cfg = hmsCfg();
    const labels = hmsList(cfg.quests.labels);
    const entry = stateText ? `${name} \u2014 ${stateText}` : name;
    const r = rewriteHud(content, items => {
        const q = items.find(it => {
            if (it.block) return false;
            const m = it.text.match(/^\s*([^:|]{1,40}):/);
            return m && hmsLabelIn(m[1], labels);
        });
        if (q) {
            if (q.text.toLowerCase().includes(String(name).toLowerCase())) return false;
            const body = q.text.slice(q.text.indexOf(':') + 1);
            const sep = /;/.test(body) ? '; ' : /\s\|\s/.test(body) ? ' | ' : '; ';
            q.text = q.text.replace(/\s+$/, '') + sep + entry;
            return true;
        }
        return insertHudItem(items, { key: 'quests', text: `Quests: ${entry}`, kind: 'field', after: null });
    });
    if (!r.changed) return false;
    await chatApi.updateMessage(chatId, msg.id, { content: r.content });
    return true;
}

async function hmsSurvivalLog(chatId, payload) {
    const st = await getChatState(chatId);
    if (!isPlainObject(st.survival)) st.survival = { log: [] };
    if (!Array.isArray(st.survival.log)) st.survival.log = [];
    const chat = await chatApi.getMessages(chatId);
    const tl = hmsTimeline(chat);
    const now = tl.length ? tl[tl.length - 1].clock : null;
    if (payload.op === 'clear') st.survival.log = [];
    else if (payload.op === 'undo') st.survival.log.pop();
    else {
        if (now === null) { setStatus(chatId, 'warning', 'The HUD shows no clock, so this cannot be placed in time.'); return; }
        if (payload.op === 'add' && ['slept', 'ate', 'drank', 'rested'].includes(payload.kind)) st.survival.log.push({ kind: payload.kind, at: now });
        else if (payload.op === 'mind' && HMS_MIND_SCALE.includes(payload.value)) st.survival.log.push({ kind: 'mind', value: payload.value, at: now });
        else return;
    }
    if (st.survival.log.length > 200) st.survival.log = st.survival.log.slice(-200);
    await saveChatState(chatId, st);
}

