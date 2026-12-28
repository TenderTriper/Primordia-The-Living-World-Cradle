// ───────────────────────────── Party ─────────────────────────────
// Keeps tabs on the people travelling with {{user}}. Readings ride on the
// side-panel block, only for members present in the scene, and every state a
// V7.0 card names for itself (register, band or mode, contract stage, gated
// phase, vessel front, signature tell) is reported IN THE CARD'S OWN WORDS.
// The extension defines none of them and never restates card content — it
// only carries short labels forward so the next reading stays continuous.

const PARTY_LEVELS = ['none', 'slight', 'moderate', 'high', 'extreme'];
const PARTY_DIMS = [
    { id: 'affection', label: 'Affection', group: 'bond', bad: false },
    { id: 'trust', label: 'Trust', group: 'bond', bad: false },
    { id: 'jealousy', label: 'Jealousy', group: 'bond', bad: true },
    { id: 'irritation', label: 'Irritation', group: 'bond', bad: true },
    { id: 'facade', label: 'Holding the act', group: 'mask', bad: true },
    { id: 'hunger', label: 'Hunger', group: 'needs', bad: true },
    { id: 'fatigue', label: 'Fatigue', group: 'needs', bad: true },
    { id: 'pain', label: 'Pain', group: 'needs', bad: true },
    { id: 'stress', label: 'Stress', group: 'needs', bad: true }
];
const PARTY_PHRASES = {
    hunger: ['', 'a little hungry', 'hungry', 'very hungry', 'starving'],
    fatigue: ['', 'a little tired', 'tired', 'exhausted', 'about to drop'],
    pain: ['', 'sore', 'hurting', 'in serious pain', 'in agony'],
    stress: ['', 'a little tense', 'stressed', 'badly stressed', 'at breaking point'],
    jealousy: ['', 'a little jealous', 'jealous', 'very jealous', 'consumed by jealousy'],
    irritation: ['', 'a little irritated', 'irritated', 'angry', 'furious'],
    facade: ['', 'keeping up an act', 'working to hold the act', 'straining to hold the act', 'barely holding the act']
};
const PARTY_TEXT = { mood: 40, register: 60, band: 80, front: 40, stage: 80, phase: 80, jealousOf: 60, tell: 140, concern: 160 };
const PARTY_MAX = 8;

function partyLevel(v) {
    if (v === null || v === undefined || v === false) return null;
    if (typeof v === 'number' && Number.isFinite(v)) return Math.max(0, Math.min(4, Math.round(v > 10 ? v / 25 : v > 4 ? v / 2.5 : v)));
    const s = String(v).trim().toLowerCase();
    if (!s || s === 'null' || s === 'n/a' || s === '-' || s === 'none given') return null;
    const i = PARTY_LEVELS.indexOf(s);
    if (i >= 0) return i;
    if (/^(no|zero|absent|calm|nil)\b/.test(s)) return 0;
    if (/^(low|mild|a little|faint|minor|light|slightly|very (low|slight|mild|faint|minor|light|little))\b/.test(s)) return 1;
    if (/^(medium|some|noticeable|fair|moderately)\b/.test(s)) return 2;
    if (/^(strong|very|severe|intense|major|deep)\b/.test(s)) return 3;
    if (/^(overwhelming|max|maximum|critical|total|consuming|unbearable)\b/.test(s)) return 4;
    const n = Number(s);
    return Number.isFinite(n) ? partyLevel(n) : null;
}

function partyText(v, max) {
    if (v === null || v === undefined || typeof v === 'object') return null;
    const s = String(v).replace(/\s+/g, ' ').trim();
    if (!s || /^(null|none|n\/a|-|no|false)$/i.test(s)) return null;
    return s.slice(0, max);
}

function partyRoster(st) {
    return (st && isPlainObject(st.party) && Array.isArray(st.party.members)) ? st.party.members : [];
}

/** Finds the roster member a reported name refers to: exact, alias, or one name containing the other. */
function partyMatch(roster, name) {
    const k = lockKey(name);
    if (!k) return null;
    const first = k.split(/\s+/)[0];
    return roster.find(m => m.key === k)
        || roster.find(m => (m.aliases || []).some(a => lockKey(a) === k))
        || roster.find(m => m.key.split(/\s+/)[0] === first && first.length >= 3)
        || roster.find(m => (k.startsWith(m.key + ' ') || m.key.startsWith(k + ' ')))
        || null;
}

function partyActive(st, cfg) {
    const c = cfg || hmsCfg();
    return !!(c.party && c.party.enabled && partyRoster(st).length);
}

function partyFieldsOn(pc) {
    const f = ['mood', 'register'];
    if (pc.trackMask !== false) f.push('band', 'facade', 'tell');
    if (pc.trackPhase !== false) f.push('front', 'phase');
    // With the relationship tracker on, affection and trust live there for everyone, party included.
    if (pc.trackBond !== false) f.push('stage', ...(relCfg().on ? [] : ['affection', 'trust']), 'jealousy', 'jealousOf', 'irritation');
    if (pc.trackNeeds !== false) f.push('hunger', 'fatigue', 'pain', 'stress');
    f.push('concern');
    return f;
}

const PARTY_PLACEHOLDER = {
    mood: '1-3 words',
    register: 'the State Register their card names, or null',
    band: 'their Affect Band or behavioural mode, or null',
    facade: 'L: effort holding an act, or null if none',
    tell: 'their signature tell if shown, or null',
    front: 'for a shared vessel, the soul in front, or null',
    phase: 'their progression phase, or null',
    stage: 'bond stage with USER as their contract names it, or null',
    jealousOf: 'of whom, or null',
    concern: 'on their mind, one line'
};

function partyLastReadings(chat, roster) {
    const out = new Map();
    let n = 0;
    for (let i = chat.length - 1; i >= 0 && n < 300 && out.size < roster.length; i--) {
        const m = chat[i];
        if (m.role !== 'assistant') continue;
        n++;
        const d = getSwipeData(m);
        if (!d || !Array.isArray(d.party)) continue;
        for (const r of d.party) if (r && r.key && !out.has(r.key)) out.set(r.key, r);
    }
    return out;
}

/**
 * The party part of the side-panel request (Prompt 1, P2): `json` and `rules` are the side-panel rules, `lines` this reply's party. Not
 * asked now (no party): null, or with `opt.keep` (the chat had a party before, option C) the rules alone.
 */
function partyRequest(st, chat, userName, cfg, classic = false, opt = {}) {
    const c = cfg || hmsCfg();
    const asked = partyActive(st, c);
    if (!asked && !(opt.keep && c.party && c.party.enabled)) return null;
    const roster = asked ? partyRoster(st) : [];
    // People and Present characters are asked in the same block. Mood and jealousy come from People,
    // what is on their mind from Present characters' thoughts — the party reading is filled from them.
    const relOn = relCfg().on;
    const thoughtsOn = isPresentCharactersEnabled() && settings.trackerConfig?.presentCharacters?.thoughts?.enabled !== false;
    // where Gates keeps every member's phase from their own card, the party stops asking its own free-text phase (the whole roster, asked
    // or kept, so the example stays the same from turn to turn)
    let gatesOwnPhase = false;
    try { const gid = chatIdOf(chat); const gc = gateCfg().on && gid ? gateCards(gid) : []; const all = partyRoster(st); gatesOwnPhase = !!(gc.length && all.length && all.every(m => gateCardFor(gc, m.name))); } catch { gatesOwnPhase = false; }
    const fields = partyFieldsOn(c.party).filter(f => !(relOn && (f === 'mood' || (f === 'jealousy' && relHasBar('jealousy', classic)))) && !(thoughtsOn && f === 'concern') && !(gatesOwnPhase && f === 'phase'));
    const example = fields.map(f => {
        if (PARTY_DIMS.some(d => d.id === f)) {
            if (f === 'facade') return `"facade": "${PARTY_PLACEHOLDER.facade}"`;
            return `"${f}": "L"`;
        }
        return `"${f}": "${(PARTY_PLACEHOLDER[f] || '').replace('USER', userName)}"`;
    });
    // their body, as for you: their whole wound list when it changed this reply ([] once healed), and male or female once
    const trackBody = !!(c.party && c.party.trackBody !== false);
    if (trackBody) {
        example.push('"wounds": [{"where": "left arm", "what": "…", "severity": "minor|moderate|severe|critical", "status": "raw|treated|healing|permanent", "bleed": "none|light|heavy|arterial"}]');
        // Q90-1: male or female, and the race (P7), stay in the example every reply so the side-panel rules do not change from turn to turn;
        // the rule asks for the sex once, while it is not known, and a reading that leaves either out never erases one already given
        example.push('"sex": "male|female"');
        if (hlCfg().race) example.push('"race": "their race or species, as the story names it"');
    }
    const json = `"party": [{"name": "exact party member name", ${example.join(', ')}}]`;
    const rules = `"party": one entry per member physically present, none for the absent. Register, band or mode, stage and phase use the member's own card's names; null where it has none. A stage or phase changes only for an event with a cost in this reply, else repeat it; levels move only by what happened, never by drift. "wounds": their whole wound list, only when it changed (null otherwise; [] once healed); a lost limb stays as permanent. "sex": once, while it is not known.`;
    if (!asked) return { json, rules, lines: [], asked: false };
    const prev = partyLastReadings(chat || [], roster);
    const lines = [];
    for (const m of roster) {
        const r = prev.get(m.key);
        if (!r) continue;
        const bits = [];
        for (const f of fields) {
            if (f === 'concern' || f === 'tell') continue;
            const dim = PARTY_DIMS.find(d => d.id === f);
            const v = dim ? (r[f] === null || r[f] === undefined ? null : PARTY_LEVELS[r[f]]) : r[f];
            if (v !== null && v !== undefined && v !== '') bits.push(`${f} ${v}`);
        }
        if (bits.length) lines.push(`${m.name}: ${bits.join('; ')}`);
    }
    return { json, rules, lines: [`Party: ${roster.map(m => m.name).join(', ')}.${lines.length ? `\nPrevious party state — ${lines.join('. ')}.` : ''}`], asked: true };
}

/** Normalises the model's party entries against the roster. Unknown names are dropped. */
function partyNormalize(list, roster, cfg) {
    if (!Array.isArray(list) || !roster.length) return null;
    const c = cfg || hmsCfg();
    const fields = new Set(partyFieldsOn(c.party));
    const out = [];
    for (const e of list) {
        if (!isPlainObject(e) || typeof e.name !== 'string') continue;
        const m = partyMatch(roster, e.name);
        if (!m || out.some(x => x.key === m.key)) continue;
        const r = { key: m.key, name: m.name };
        for (const d of PARTY_DIMS) r[d.id] = fields.has(d.id) ? partyLevel(e[d.id]) : null;
        for (const [f, max] of Object.entries(PARTY_TEXT)) r[f] = fields.has(f) ? partyText(e[f], max) : null;
        // their body (only when it changed; an empty list means healed)
        if (c.party && c.party.trackBody !== false) {
            if (Array.isArray(e.wounds)) r.wounds = injNormalize(e.wounds) || [];
            const sx = String(e.sex || e.gender || '').toLowerCase();
            if (/^(f|female|woman|girl)$/.test(sx)) r.sex = 'female'; else if (/^(m|male|man|boy)$/.test(sx)) r.sex = 'male';
        }
        // their race or species as the story names it (P7), for the body chart when their card names none (160 npcRaceOf)
        const race = partyText(e.race ?? e.species, 40);
        if (race && !/^(null|none|unknown|n\/a|-)$/i.test(race)) r.race = race;
        out.push(r);
    }
    return out.length ? out : null;
}

function partyPhaseNum(s) {
    const m = String(s || '').match(/\b(?:phase|stage)\s*(\d+)/i);
    return m ? Number(m[1]) : null;
}

/** Panel payload: roster, latest reading, trends, streaks, durations and alerts per member. */
function hmsPartyPanel(chat, st, cfg) {
    const c = cfg || hmsCfg();
    const pc = c.party;
    if (!pc.enabled) return null;
    const roster = partyRoster(st);
    const tl = hmsTimeline(chat);
    const clockOf = new Map(tl.map(e => [e.msg.id, e.clock]));
    const now = tl.length ? tl[tl.length - 1].clock : null;
    let lastAssistantId = null;
    for (let i = chat.length - 1; i >= 0; i--) if (chat[i].role === 'assistant') { lastAssistantId = chat[i].id; break; }

    const assistants = [];
    for (let i = chat.length - 1; i >= 0 && assistants.length < 300; i--) if (chat[i].role === 'assistant') assistants.push(chat[i]);
    assistants.reverse();
    const series = new Map(roster.map(m => [m.key, []]));
    const presentCounts = new Map();
    assistants.forEach((m, idx) => {
        const d = getSwipeData(m);
        if (!d) return;
        if (Array.isArray(d.party)) for (const r of d.party) { const s = series.get(r.key); if (s) s.push({ ...r, at: clockOf.has(m.id) ? clockOf.get(m.id) : null, msgId: m.id }); }
        if (idx >= assistants.length - 10 && Array.isArray(d.characters)) {
            for (const ch of d.characters) if (ch && ch.name) presentCounts.set(ch.name, (presentCounts.get(ch.name) || 0) + 1);
        }
    });

    const alertLevel = Math.max(1, Math.min(4, Number(pc.alertLevel) || 3));
    const risingTurns = Math.max(2, Number(pc.risingTurns) || 3);
    const fieldsOn = new Set(partyFieldsOn(pc));
    const members = roster.map(m => {
        const rs = series.get(m.key) || [];
        const cur = rs.length ? rs[rs.length - 1] : null;
        const prev = rs.length > 1 ? rs[rs.length - 2] : null;
        const view = {
            name: m.name, key: m.key, aliases: m.aliases || [],
            present: !!(cur && cur.msgId === lastAssistantId),
            seen: rs.length,
            lastSeen: cur && cur.at !== null && now !== null ? Math.max(0, now - cur.at) : null,
            cur: cur ? Object.fromEntries(Object.keys(PARTY_TEXT).map(f => [f, cur[f]])) : null,
            dims: [], alerts: [], events: []
        };
        if (!cur) return view;
        // For someone not in the latest reply, nothing is known after their last reading:
        // durations stop there and alerts speak in the past tense.
        const ref = view.present ? now : cur.at;
        const away = !view.present;
        const seenAgo = away && view.lastSeen !== null ? ` (last seen ${hmsSpan(view.lastSeen)} ago)` : away ? ' (not in the latest reply)' : '';
        for (const d of PARTY_DIMS) {
            if (!fieldsOn.has(d.id) || cur[d.id] === null || cur[d.id] === undefined) continue;
            const vals = rs.map(r => r[d.id]).filter(v => v !== null && v !== undefined);
            const level = cur[d.id];
            const p = vals.length > 1 ? vals[vals.length - 2] : null;
            let up = 0, down = 0;
            for (let i = vals.length - 1; i > 0; i--) { if (vals[i] > vals[i - 1]) up++; else break; }
            for (let i = vals.length - 1; i > 0; i--) { if (vals[i] < vals[i - 1]) down++; else break; }
            let since = null;
            if (d.bad && level >= 2) {
                for (let i = rs.length - 1; i >= 0; i--) {
                    const v = rs[i][d.id];
                    if (v === null || v === undefined || v < 2) break;
                    if (rs[i].at !== null) since = rs[i].at;
                }
            }
            const dur = since !== null && ref !== null ? Math.max(0, ref - since) : null;
            view.dims.push({ id: d.id, label: d.label, group: d.group, bad: d.bad, level, word: PARTY_LEVELS[level], trend: p === null ? null : level > p ? 'up' : level < p ? 'down' : null, up, down, since: dur });

            const name = m.name;
            if (d.bad && level >= alertLevel) {
                let t = `${name} ${away ? 'was' : 'is'} ${PARTY_PHRASES[d.id][level]}`;
                if (d.id === 'jealousy' && cur.jealousOf) t += ` of ${cur.jealousOf}`;
                if (d.id === 'facade' && cur.band) t += ` (${cur.band})`;
                if (dur && dur >= 30) t += ` \u2014 for ${hmsSpan(dur)}`;
                view.alerts.push({ sev: level >= 4 ? 'high' : 'warn', group: d.group, dim: d.id, text: t + seenAgo });
            } else if (d.bad && up >= risingTurns) {
                view.alerts.push({ sev: 'warn', group: d.group, dim: d.id, text: `${name}'s ${d.label.toLowerCase()} ${away ? 'had risen' : 'has risen'} ${up} replies in a row${seenAgo}` });
            }
            if (!d.bad && p !== null && p - level >= 2) view.alerts.push({ sev: 'warn', group: d.group, dim: d.id, text: `${name}'s ${d.label.toLowerCase()} dropped sharply (${PARTY_LEVELS[p]} \u2192 ${PARTY_LEVELS[level]})${seenAgo}` });
            else if (!d.bad && down >= risingTurns) view.alerts.push({ sev: 'warn', group: d.group, dim: d.id, text: `${name}'s ${d.label.toLowerCase()} ${away ? 'had fallen' : 'has fallen'} ${down} replies in a row${seenAgo}` });
        }
        if (prev) {
            for (const f of ['stage', 'phase', 'front', 'band', 'register']) {
                if (!fieldsOn.has(f) || !cur[f] || !prev[f] || cur[f] === prev[f]) continue;
                if (f === 'front') { view.events.push(`${cur.front} took the front`); continue; }
                view.events.push(`${f === 'band' ? 'Band' : f.charAt(0).toUpperCase() + f.slice(1)}: ${prev[f]} \u2192 ${cur[f]}`);
                if (f === 'phase' || f === 'stage') {
                    const a = partyPhaseNum(prev[f]), b = partyPhaseNum(cur[f]);
                    if (a !== null && b !== null && b - a > 1) view.alerts.push({ sev: 'warn', group: 'card', dim: f, text: `${m.name} jumped ${prev[f]} \u2192 ${cur[f]}. ${f === 'phase' ? 'Phases' : 'Stages'} do not skip on a V7.0 card.` });
                }
            }
        }
        return view;
    });

    // A member bound by a contract on the HUD ([SPIRIT CONTRACT: Beatrice | RANK: Great]) shows it.
    const curSys = tl.length ? hmsReadSystems(tl[tl.length - 1].hud, c) : null;
    if (curSys) for (const g of curSys.abilities) if (/contract/i.test(g.category)) for (const it of g.items) {
        const mem = partyMatch(roster, it.name);
        const v = mem && members.find(x => x.key === mem.key);
        if (v) v.contract = it.state || 'held';
    }
    const inRoster = (n) => !!partyMatch(roster, n);
    const suggest = [];
    const cur = tl.length ? hmsReadSystems(tl[tl.length - 1].hud, c) : null;
    if (cur) for (const g of cur.abilities) if (/contract/i.test(g.category)) for (const it of g.items) if (!inRoster(it.name) && !suggest.includes(it.name)) suggest.push(it.name);
    for (const [n, k] of [...presentCounts.entries()].sort((a, b) => b[1] - a[1])) if (k >= 3 && !inRoster(n) && !suggest.includes(n)) suggest.push(n);

    return { members, suggest: roster.length >= PARTY_MAX ? [] : suggest.slice(0, 5), max: PARTY_MAX };
}

async function hmsPartyMember(chatId, p) {
    const st = await getChatState(chatId);
    if (!isPlainObject(st.party)) st.party = { members: [] };
    if (!Array.isArray(st.party.members)) st.party.members = [];
    const name = String(p.name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!name) return;
    const key = lockKey(name);
    if (p.op === 'add') {
        if (st.party.members.some(m => m.key === key)) return;
        if (st.party.members.length >= PARTY_MAX) { setStatus(chatId, 'info', `The party holds up to ${PARTY_MAX}. Remove someone first.`); return; }
        st.party.members.push({ name, key, aliases: [] });
    } else if (p.op === 'remove') {
        st.party.members = st.party.members.filter(m => m.key !== key);
    } else if (p.op === 'aliases') {
        const m = st.party.members.find(x => x.key === key);
        if (m) m.aliases = hmsList(p.aliases).map(a => a.slice(0, 60)).slice(0, 6);
    } else return;
    await saveChatState(chatId, st);
}

// ───────────────────────────── Relationships ─────────────────────────────
// Everyone the player has dealt with. Two separate things are tracked:
//   standing — how close they are to the player, from enmity to devotion (never romance), and
//   bond     — what KIND of relationship it is, in their own entry's words (family, mentor,
//              contracted spirit, rival, romantic partner…).
// Romance lives only in the bond, only where the character's entry or the story establishes
// it, and never for anyone who is or appears to be a minor, or for a family bond — the
// extension enforces that itself, whatever the model returns. The player can pin a bond.

const REL_ROMANCE_RE = /\b(lovers?|love interest|in love|romantic(?:ally)?|romance|spouses?|married|betrothed|wife|wives|husbands?|girlfriends?|boyfriends?|dating|crush(?:es)?|beloved|fianc\w*|sweethearts?|paramours?)\b/i;
const REL_FAMILY_RE = /\b(family|parent|father|mother|mom|mum|dad|daughter|son|child|sibling|sister|brother|guardian|ward|aunt|uncle|niece|nephew|grand\w*)\b/i;

function relCfg(cfg, classic = false) {
    const c = (cfg || hmsCfg()).relations || {};
    const ladder = hmsList(c.ladder);
    const bars = hmsList(c.bars).map(b => {
        const two = /[±]|\+\/-/.test(b);
        const name = b.replace(/\s*(?:±|\+\/-)\s*$/, '').trim();
        return { id: lockKey(name).replace(/\s+/g, '_'), name, two };
    }).filter(b => b.name);
    const neutral = ladder.findIndex(x => x.toLowerCase() === String(c.neutral || 'Stranger').toLowerCase());
    // With the Minds matrix on (FrankenSIM's twelve feelings), the classic bars step aside: one set of numbers, not two.
    // Minds runs in HMS chats only, so a classic chat keeps its bars.
    const sc = simCfg(cfg);
    const matrix = !classic && !!(sc.on && sc.matrix);
    return { on: c.enabled !== false, ladder, bars: matrix ? [] : bars, matrix, neutral: neutral >= 0 ? neutral : Math.floor(ladder.length / 2), maxStep: Math.max(1, Number(c.maxStep) || 15), keep: Math.max(10, Number(c.keep) || 60) };
}
function relHasBar(id, classic = false) { return relCfg(undefined, classic).bars.some(b => b.id === id); }

function relRank(label, rc) {
    if (!label) return null;
    const i = rc.ladder.findIndex(x => x.toLowerCase() === String(label).trim().toLowerCase());
    return i >= 0 ? i : null;
}

function relReadings(chat) {
    const list = [];
    for (let i = chat.length - 1, n = 0; i >= 0 && n < 300; i--) {
        if (chat[i].role !== 'assistant') continue;
        n++;
        list.push(chat[i]);
    }
    return list.reverse();
}

function relPins(st) {
    return st && isPlainObject(st.relPins) ? st.relPins : {};
}

/**
 * Whether someone is a minor, after the pins. `read`: a reading said so. `aged`: familyMinors (both sets empty with the family tree
 * off). A pin to "not a minor" lifts what was read (in a reading, in a profile), never an age under 18 that follows from a birth date
 * or a card.
 */
function relMinor(key, read, pin, aged) {
    if (aged.firm.has(key)) return true;
    if (pin && pin.minor !== undefined) return !!pin.minor;
    return !!read || aged.soft.has(key);
}

const REL_NOW = '@now';                    // the reply being read, which is not in the chat yet

// ── one signature of all relKnow reads: chronVersion, the tabs under messages, the history cache and relKnow's own memory ──

const relHashes = new Map();               // text -> its hash, so a chat fetched again is not read again
let relHashSize = 0;
function relHash(s) {
    let h = relHashes.get(s);
    if (h !== undefined) return h;
    h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    h >>>= 0;
    if (relHashSize > 4e7) { relHashes.clear(); relHashSize = 0; }
    relHashes.set(s, h);
    relHashSize += s.length;
    return h;
}
// A stored record carries the number of times it was written (`rev`), so it need not be read. The numbers start over when a chat's
// data is cleared or moves between swipes, so every write of ours is counted too (relTouched).
let relWritten = 0;
const relTouched = () => { relWritten++; };
const relRecHash = (rec) => (!rec ? 0 : Number.isInteger(rec.rev) ? rec.rev : relHash(JSON.stringify(rec)));

const relMsgHashes = new WeakMap();        // a message -> what was last read of it: one event asks of the same chat many times
function relMsgHash(m) {
    const t = textOf(m.content);
    let c = relMsgHashes.get(m);
    if (!c || c.id !== m.id || c.t !== t) relMsgHashes.set(m, c = { id: m.id, t, hi: relHash(String(m.id)), ht: relHash(t) });
    return c;
}

/** Everything outside the messages: the player's hand, the party, the books, the settings. */
function relSideSig(chatId, st) {
    return JSON.stringify([relWritten, chatId, st?.relPins, st?.family, st?.forge?.cards, st?.party, st?.chars, userNameCache.get(chatId) || null,
        familyOn(), settings.hmsMode, !!hmsCache.get(chatId), lorePoolView(chatId)?.sig || null]);
}

/**
 * The side and every message as it reads now: its id, role, swipe, text, record and whether it is hidden. Two hashes of it all, so
 * that the signature of a long chat is a short word.
 */
function relSignature(chat, st, chatId = chatIdOf(chat)) {
    let a = relHash(relSideSig(chatId, st)), b = a ^ 0x5bd1e995, n = 0;
    const add = (v) => { a = Math.imul(a ^ v, 16777619); b = Math.imul(b + v, 0x5bd1e995) ^ (b >>> 15); };
    for (const m of chat || []) {
        if (!m) continue;
        n++;
        const read = relMsgHash(m);
        add(read.hi);
        add((m.swipe_id ?? 0) * 8 + (m.role === 'assistant' ? 2 : 0) + (ledgerHidden(m) ? 1 : 0));
        add(read.ht);
        add(relRecHash(getSwipeData(m)));
    }
    return `${n}.${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`;
}
const REL_HOT_RE = /desire|attraction|lust|arousal|libido/i;
/** Told to the story while the player is under 18. */
const relYoungLine = (userName) => `${userName} is under 18: no desire, no romantic bond and no romantic state from or toward ${userName}, for anyone.`;

const relMemo = new Map();                 // signature and excludeId -> relKnow's answers

/**
 * Who must be guarded: nobody known to be under 18, and no family pair, has desire, a romantic bond or a romantic state shown or told.
 * The one place this is asked, by name ('you' is the player), through the family's one id per person, so every spelling answers alike.
 * `reply`: the reading being read now; `rep`: simReplies(chat, excludeId), from a caller who holds it. Without a reply the answer is
 * kept by the signature of all it reads. Returns { minor(name), family(name), inTree(a, b), pair(a, b, mark, msgId), you(msgId),
 * named(text), open(text, who, msgId) }.
 */
function relKnow(chat, st, excludeId = null, reply = null, rep = null) {
    if (reply) return relBuild(chat, st, excludeId, reply, rep);
    const chatId = chatIdOf(chat), key = `${relSignature(chat, st, chatId)} ${excludeId || ''}`;
    let K = relMemo.get(key);
    if (K) relMemo.delete(key);
    else {
        // the answers are worked out as they are asked, so they keep their own copy of what the player can change
        const own = JSON.parse(JSON.stringify({ relPins: st.relPins, family: st.family, forge: { cards: st.forge?.cards }, party: st.party, chars: st.chars }));
        const lore = lorePool.get(chatId);
        K = relBuild(chat, own, excludeId, null, rep, () => { if (lorePool.get(chatId) !== lore) relMemo.delete(key); });   // a book that changed since
    }
    relMemo.set(key, K);
    while (relMemo.size > 8) relMemo.delete(relMemo.keys().next().value);
    return K;
}

function relBuild(chat, st, excludeId, reply, rep0, late = () => {}) {
    let x = familyCtx(chat, st, excludeId, rep0);
    if (reply) {
        const e = { msg: { id: REL_NOW }, d: reply, hud: reply.hud || null, clock: null };
        x = { ...x, rep: { ...x.rep, all: [...x.rep.all, e], live: [...x.rep.live, e], keep: new Set(x.rep.keep).add(e) } };
    }
    const cards = familyCards(x.chatId), ids = familyIds(x, cards), id = ids.strict, on = familyApplies(chat);
    const records = [...(chat || []).filter(m => m && m.role === 'assistant' && !(excludeId && m.id === excludeId)).map(getSwipeData), reply].filter(Boolean);
    const list = (v) => (Array.isArray(v) ? v : []);
    const read = new Set(), latest = new Map(), marks = new Set(), blood = new Set();
    for (const d of records) {
        for (const r of list(d.relations)) {
            const k = r && r.name ? id(r.name) : null;
            if (!k) continue;
            if (r.minor) read.add(k);
            if (r.bond) { latest.set(k, r.bond); if (familyBlood(r.bond)) blood.add(k); }     // a parent, child or sibling word counts from any reply (Q97-12)
        }
        // a family mark the story gave, from either side
        for (const m of list(d.minds)) for (const t of list(m && m.toward)) if (t && t.kin && t.name && m.name) marks.add(familyPair(id(m.name), id(t.name)));
    }
    const pinMinor = new Map(), pinBond = new Map();
    for (const [key, pin] of Object.entries(relPins(st))) {
        const k = id(key);
        if (!k || !pin) continue;
        if (pin.minor !== undefined) pinMinor.set(k, !!pin.minor || pinMinor.get(k) === true);
        if (pin.bond) pinBond.set(k, pin.bond);
    }
    const aged = on ? familyMinors(x, id) : { soft: new Set(), firm: new Set() };
    const changed = on ? familyOps(st, id) : new Map();
    let tree = null, young = null;
    // a lorebook trigger key that stands for a card's person only adds: what either of the two is guarded for, the other is (Q97-14)
    const both = (k) => [k, ...ids.partners(k)];
    const minorOwn = (k) => relMinor(k, read.has(k), pinMinor.has(k) ? { minor: pinMinor.get(k) } : undefined, aged);
    const words = (k) => familyBonded(pinBond.get(k) || latest.get(k) || '') || (!pinBond.has(k) && blood.has(k) && !changed.has(familyPair(k, FAM_YOU)));
    /** A family mark that reaches the two only through such a key. */
    const across = (i, j) => both(i).some(p => both(j).some(q => (p !== i || q !== j) && marks.has(familyPair(p, q))));
    const inTree = (a, b) => {
        if (!tree) { tree = on ? familyKin(x) : () => false; late(); }
        return tree(a, b) || across(id(a), id(b));
    };
    const kin = (a, b) => marks.has(familyPair(id(a), id(b))) || inTree(a, b);
    const you = (msgId) => {
        if (!young) { young = familyYou(x, id); late(); }
        return young(msgId);
    };
    const minor = (name) => {
        const k = id(name);
        if (!k) return false;
        if (k === FAM_YOU) return you();
        if (minorOwn(k)) return true;
        return pinMinor.get(k) !== false && ids.partners(k).some(minorOwn);        // your "not a minor" lifts what came only that way
    };
    /** Family of the player: the bond's words (yours first), a parent, child or sibling word in any reply, the tree, or a family mark. */
    const family = (name) => {
        const k = id(name);
        if (!k || k === FAM_YOU) return false;
        return words(k) || (!pinBond.has(k) && ids.partners(k).some(words)) || kin(name, FAM_YOU);
    };
    const pair = (a, b, mark = false, msgId = undefined) => {
        const toYou = id(a) === FAM_YOU ? b : id(b) === FAM_YOU ? a : null;
        if (toYou !== null) return !!mark || you(msgId) || minor(toYou) || family(toYou);
        return !!mark || minor(a) || minor(b) || kin(a, b);
    };
    let called = null;                             // { people, words: a name or a part of one -> the people it may mean, re: all of them }
    /** The people a text names: by their name as written, or by a part of it that nobody else has. */
    const named = (text) => {
        if (!called) {
            const words = new Map(), people = new Set();
            const put = (name) => {
                const k = typeof name === 'string' ? id(name) : null, whole = k && name.replace(/\s+/g, ' ').trim();
                if (!whole) return;
                people.add(k);
                for (const w of [whole, ...whole.split(' ').filter(p => nameWord(p.toLowerCase()) && !NAME_TITLES.has(p.toLowerCase()) && !/^\p{Ll}/u.test(p))]) words.set(w, (words.get(w) || new Set()).add(k));
            };
            for (const name of ['you', 'You', x.userName, ...cards.map(c => c.name)]) put(name);
            for (const d of records) {
                for (const r of [...list(d.relations), ...list(d.characters), ...list(d.profiles), ...list(d.minds), ...list(d.minds).flatMap(m => list(m && m.toward))]) put(r && r.name);
                for (const k of list(d.kin)) { put(k && k.who); put(k && k.to); }
            }
            const any = [...words.keys()].sort((a, b) => b.length - a.length).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
            called = { people, words, re: new RegExp(`(?<![\\p{L}\\p{N}])(?:${any})(?![\\p{L}\\p{N}])`, 'gu') };
        }
        const hits = [...String(text || '').matchAll(called.re)].map(m => called.words.get(m[0])).filter(s => s.size === 1);
        return [...new Set(hits.flatMap(s => [...s]))];
    };
    /**
     * Whether a short text of or about `who` may be shown or told (Q97-21): one that reads romantic not, when two of them and of those it
     * names are guarded as a pair, or when the story knows no second person among them and one is guarded with the player.
     */
    const open = (text, who = [], msgId = undefined) => {
        if (!text || !relHotText(text)) return true;
        const all = [...new Set([...who.map(n => id(n)), ...named(text)].filter(Boolean))];
        if (all.some((a, i) => all.slice(i + 1).some(b => pair(a, b, false, msgId)))) return false;
        return all.filter(k => called.people.has(k)).length > 1 || !all.some(k => (k === FAM_YOU ? you(msgId) : pair(k, FAM_YOU, false, msgId)));
    };
    return { id, minor, family, inTree, pair, you, named, open };
}
/** A fact somebody knows: about them too, unless it names two others. */
const relFactOpen = (K, fact, knower, msgId) => K.open(fact, K.named(fact).filter(k => k !== K.id(knower)).length > 1 ? [] : [knower], msgId);

/** A bond with every romance word out, and the words left holding them together; '' when nothing is left that says anything. */
function relPlain(bond) {
    const parts = String(bond || '').split(/(\s*(?:[,;/+&]|\s-+\s|[–—]|\band\b|\bbut\b)\s*)/i);
    const word = new RegExp(REL_ROMANCE_RE.source, 'gi');
    const loose = /^(?:\s|[-'’]|(?:of|to|with|and|the|a|an|turned)\b)+|(?:\s|[-'’(]|\b(?:of|to|with|and|the|a|an|turned|is|now)\b)+$/gi;
    const only = /^(?:(?:secret|former|ex|old|new|first|mutual|forbidden|childhood|her|his|their|my|your|also|once)\b[\s-]*)*$/i;
    let out = '';
    for (let i = 0; i < parts.length; i += 2) {
        let s = parts[i];
        const cut = s.replace(word, ' ');
        if (cut !== s) { s = cut.replace(/\s+/g, ' ').replace(loose, ''); if (only.test(s)) continue; }
        if (s.trim()) out += (out ? parts[i - 1] : '') + s.trim();
    }
    return out.trim();
}
const relRomantic = (text) => REL_ROMANCE_RE.test(String(text || ''));

// What a sentence says that a bond never does (Q97-19). A bond is asked of relRomantic, which also says which words to cut.
const REL_HOT_TEXT_RE = /\bfirst[\s-]+(?:kiss|date)\b|(?<!blood[\s-])\blust(?:s|ing|ful\w*)?\b|\barous(?:al|ed)\b|\blibido\b|\battracted\s+to\b|\battractions?\b|\bseduc\w*|\bsex(?:ual\w*)?\b|\berotic\w*|\bintima(?:te(?:ly)?|cy)\b|\b(?:make|makes|made|making)\s+(?:love\b|out\s+with\b)|\bdesir(?:e|es|ed|ing)\s+(?:for\s+)?(?:you|him|her|them)\b|\bconfess\w*\b[^.;!?]{0,30}?\b(?:love|loves|feelings)\b|\b(?:love|feelings)\b[^.;!?]{0,30}?\bconfess\w*/i;
const REL_HOT_NAMED_RE = /\b[Dd]esir(?:e|es|ed|ing)\s+(?:for\s+)?\p{Lu}\p{Ll}+|\b[Ss](?:lept|leeps?|leeping)\s+with\s+\p{Lu}\p{Ll}+/u;     // somebody by name
const REL_SLEPT_RE = /\b(?:slept|sleeps?|sleeping)\s+with\s+(?:(?:him|them|you|me|someone|somebody|anyone|anybody|each\s+other|one\s+another)\b|her(?!\s+(?!(?:last|that|again|twice|before|in|at|on|for|and|but|when|after|once|yesterday|tonight)\b)\p{L})|(?:the|a|an|his|her|their|my|your)\s+(?:\p{L}+\s+)?(?:girl|boy|woman|man|maid|knight|captain|teacher|student|stranger|friend|prince|princess|queen|king|wife|husband)\b)/iu;
const REL_KISS_RE = /\bkiss(?:es|ed|ing)?\b/gi;
// the kiss family gives: on the forehead, the hand and the like, or good night and goodbye
const REL_KISS_KIN_AFTER_RE = /^(?:\s+(?!(?:on|to|upon|and|then|while|before|after|as|but)\b)[\p{L}'’]+){0,3}?\s+(?:(?:(?:on|to|upon)\s+)?(?:(?:the|her|his|their|my|your|its|\p{L}+['’]s)\s+)?(?:top\s+of\s+(?:the|her|his|their|my|your|\p{L}+['’]s)\s+)?(?:forehead|cheek|brow|hand|head|hair|nose)s?|good[\s-]?night|good[\s-]?bye)\b/iu;
const REL_KISS_KIN_BEFORE_RE = /\b(?:good[\s-]?night|good[\s-]?bye|forehead|cheek|brow|hand|head|hair|nose)[\s-]+$/i;
/** A sentence that reads romantic or sexual: the one question for a reason, a want, a debt, a mood, how you know someone, a gate. */
function relHotText(text) {
    const s = String(text || '');
    if (!s) return false;
    if (REL_ROMANCE_RE.test(s) || REL_HOT_TEXT_RE.test(s) || REL_HOT_NAMED_RE.test(s) || REL_SLEPT_RE.test(s)) return true;
    for (const m of s.matchAll(REL_KISS_RE)) if (!REL_KISS_KIN_BEFORE_RE.test(s.slice(0, m.index)) && !REL_KISS_KIN_AFTER_RE.test(s.slice(m.index + m[0].length))) return true;
    return false;
}

/**
 * Applies the guard and a pinned bond to one reading, whose `minor` is relKnow's answer (in the record: what was read and pinned).
 * `kin`: family of the player; `young`: the player is under 18. Then no romance word stays, no desire, and no reason that came with one.
 */
function relGuard(r, pin, rc, kin = false, young = false) {
    const out = { ...r };
    if (pin && pin.bond) out.bond = pin.bond;
    const family = kin || familyBonded(out.bond || '');
    if (out.minor || family || young) {
        const hot = [...new Set([...rc.bars.filter(b => REL_HOT_RE.test(b.name)).map(b => b.id), ...Object.keys(out).filter(k => k !== 'reasons' && REL_HOT_RE.test(k))])];
        if (hot.some(k => out[k] > 0) || relRomantic(out.bond) || relRomantic(r.bond) || relHotText(out.why)) out.why = null;
        if (relHotText(out.mood)) out.mood = null;
        if (relRomantic(out.bond)) out.bond = relPlain(out.bond) || (family ? 'family' : 'close');
        for (const k of hot) out[k] = null;
        if (out.reasons) out.reasons = Object.fromEntries(Object.entries(out.reasons).filter(([k, v]) => !hot.includes(k) && !REL_HOT_RE.test(k) && !relHotText(v)));
    }
    return out;
}

/** One reading as a view that applies no pin of its own shows it: unchanged when nothing guards it, else relGuard's. */
function relShown(K, r, pin, rc, msgId) {
    const minor = K.minor(r.name), kin = K.family(r.name), young = K.you(msgId);
    if (!minor && !kin && !young && !familyBonded((pin && pin.bond) || r.bond || '')) return r;
    return relGuard({ ...r, minor: minor || !!r.minor }, pin, rc, kin, young);
}

/** The arousal-type stats out of a list; everything else as it was. */
const relCalm = (stats) => (Array.isArray(stats) ? stats.filter(x => !REL_HOT_RE.test((x && (x.name || x.id)) || '')) : stats);

/**
 * The tracker record as it may be shown and told: no arousal-type stat and no romance word in the relationship of a guarded character,
 * and none of your own stats of that kind while you are under 18. `at`: the replies the two came from.
 */
function relCast(chat, st, data, at = {}) {
    const relOf = (c) => c.relationship ?? c.Relationship;
    const relText = (v) => String((isPlainObject(v) ? v.status : v) || '');
    const marked = (c) => !!c && ((Array.isArray(c.stats) && c.stats.length !== relCalm(c.stats).length) || relRomantic(relText(relOf(c))));
    const chars = Array.isArray(data.characters) && data.characters.some(marked);
    const mine = data.userStats && Array.isArray(data.userStats.stats) && data.userStats.stats.length !== relCalm(data.userStats.stats).length;
    if (!chars && !mine) return data;
    const K = relKnow(chat, st), out = { ...data };
    if (mine && K.you(at.userStats)) out.userStats = { ...data.userStats, stats: relCalm(data.userStats.stats) };
    if (chars) out.characters = data.characters.map((c) => {
        if (!marked(c) || !(K.minor(c.name) || K.family(c.name) || K.you(at.characters))) return c;
        const o = { ...c };
        if (Array.isArray(o.stats)) o.stats = relCalm(o.stats);
        for (const key of ['relationship', 'Relationship']) {
            if (!relRomantic(relText(o[key]))) continue;
            const plain = relPlain(relText(o[key]));
            if (!plain) delete o[key];
            else o[key] = isPlainObject(o[key]) ? { ...o[key], status: plain } : plain;
        }
        return o;
    });
    return out;
}

/** Short carried-forward labels for people the next reply is likely to include. */
function relPrevious(chat, st, rc) {
    const msgs = relReadings(chat);
    const last = new Map();
    for (const m of msgs) {
        const d = getSwipeData(m);
        if (d && Array.isArray(d.relations)) for (const r of d.relations) if (r && r.key) {
            const had = last.get(r.key);
            // a reading with no usable standing word keeps the last one (REV-19); a person once reported as a minor stays one (H2B-8, like simGuards)
            last.set(r.key, { ...r, standing: !r.standing && had && had.standing ? had.standing : r.standing, minor: !!(r.minor || (had && had.minor)), msgId: m.id });
        }
    }
    const pins = relPins(st);
    if (!last.size && !Object.keys(pins).length) return [];
    const recent = chat.slice(-2).map(m => textOf(m.content)).join('\n').toLowerCase();
    const lastMsg = msgs.length ? getSwipeData(msgs[msgs.length - 1]) : null;
    const justRead = new Set(lastMsg && Array.isArray(lastMsg.relations) ? lastMsg.relations.map(r => r.key) : []);
    const out = [];
    const K = relKnow(chat, st);
    for (const r of last.values()) {
        const first = String(r.name).split(/\s+/)[0].toLowerCase();
        if (justRead.has(r.key) || pins[r.key] || (first.length >= 3 && new RegExp(`\\b${first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(recent))) out.push(relGuard({ ...r, minor: K.minor(r.name) }, pins[r.key], rc, K.family(r.name), K.you(r.msgId)));
    }
    return out.slice(-10);
}

function relRequest(chat, userName, cfg, st = null, classic = false) {
    let rc = relCfg(cfg, classic);
    if (!rc.on || !rc.ladder.length) return null;
    // nobody is asked how much they desire a player under 18
    if (rc.bars.some(b => REL_HOT_RE.test(b.name)) && relKnow(chat || [], st).you()) rc = { ...rc, bars: rc.bars.filter(b => !REL_HOT_RE.test(b.name)) };
    const barFmt = rc.bars.map(b => `"${b.id}": ${b.two ? '-100..100' : '0..100'}`).join(', ');
    const json = `"relations": [{"name": "exact name", "standing": "${rc.ladder.join('|')}", "bond": "kind of relationship, their entry's words", "minor": false, "mood": "1-3 words"${barFmt ? ', ' + barFmt + ', "reasons": {"bar": "why it moved"}' : ''}, "why": "what changed, or null"}]`;
    let rules = `"relations": one entry per named character in the scene who dealt with ${userName}, never ${userName}. "standing": closeness and regard only, from enmity to devotion; never romance (devotion can be a child's or a friend's). "bond": the kind of relationship, in the words of their character entry or contract (friend, parent and child, mentor, contracted spirit, rival, romantic partner\u2026); romantic only where their entry or the story made it so. "minor": true for anyone who is or looks under 18. A minor, and anyone in a family bond, never gets a romantic bond, and their desire is 0.`;
    if (rc.bars.length) rules += ` The numbers are how they feel toward ${userName}: ${rc.bars.filter(b => b.two).map(b => b.name).join(', ') || 'none'} run -100 to 100 (0 neutral); ${rc.bars.filter(b => !b.two).map(b => b.name).join(', ') || 'none'} run 0 to 100. Each moves at most ${rc.maxStep} a reply, and only for something that happened in it. A first meeting starts where their character entry puts them.`;
    const prev = relPrevious(chat || [], st, rc);
    const pins = relPins(st);
    const lines = prev.length ? [`Previous standing — ${prev.map(r => `${r.name}: ${[r.standing, r.bond ? `bond ${r.bond}${pins[r.key] && pins[r.key].bond ? ' (set by the player)' : ''}` : null, r.minor ? 'minor' : null, ...rc.bars.filter(b => r[b.id] !== null && r[b.id] !== undefined).map(b => `${b.id} ${r[b.id]}`)].filter(Boolean).join(', ')}`).join('. ')}.`] : [];
    return { json, rules, lines };
}

function relNormalize(list, cfg, st = null, classic = false) {
    if (!Array.isArray(list)) return null;
    const rc = relCfg(cfg, classic);
    const pins = relPins(st);
    const out = [];
    for (const e of list) {
        if (!isPlainObject(e) || typeof e.name !== 'string' || !e.name.trim()) continue;
        const name = e.name.replace(/\s+/g, ' ').trim().slice(0, 60);
        const key = lockKey(name);
        if (out.some(x => x.key === key)) continue;
        const r = { key, name, standing: null, bond: partyText(e.bond, 60), minor: e.minor === true, mood: partyText(e.mood, 40), why: partyText(e.why, 140), reasons: {} };
        const i = relRank(e.standing, rc);
        if (i !== null) r.standing = rc.ladder[i];
        for (const b of rc.bars) {
            const v = numOrNull(e[b.id]);
            r[b.id] = v !== null ? Math.round(Math.max(b.two ? -100 : 0, Math.min(100, v))) : null;
        }
        if (isPlainObject(e.reasons)) for (const [k, v] of Object.entries(e.reasons)) {
            const b = rc.bars.find(x => x.id === lockKey(k).replace(/\s+/g, '_') || x.name.toLowerCase() === String(k).toLowerCase());
            const t = partyText(v, 80);
            if (b && t) r.reasons[b.id] = t;
        }
        out.push(relGuard({ ...r, minor: relMinor(key, r.minor, pins[key], { soft: new Set(), firm: new Set() }) }, pins[key], rc));   // the record holds what was read and pinned
    }
    return out.length ? out : null;
}

async function hmsRelPin(chatId, p) {
    const st = await getChatState(chatId);
    if (!isPlainObject(st.relPins)) st.relPins = {};
    const key = lockKey(String(p.name || ''));
    if (!key) return;
    const pin = { ...(st.relPins[key] || {}) };
    if (p.bond !== undefined) { const b = String(p.bond || '').replace(/\s+/g, ' ').trim().slice(0, 60); if (b) pin.bond = b; else delete pin.bond; }
    if (p.minor !== undefined) pin.minor = !!p.minor;
    if (Object.keys(pin).length) st.relPins[key] = pin; else delete st.relPins[key];
    await saveChatState(chatId, st);
}

/** Two readings that differ only in capitals, punctuation, spacing or a leading "a/the" say the same thing. */
function relSameWords(a, b) {
    const n = (v) => String(v ?? '').toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/^(?:a|an|the)\s+/, '');
    return n(a) === n(b);
}

function hmsRelationsPanel(chat, st, cfg, classic = false) {
    const c = cfg || hmsCfg();
    const rc = relCfg(c, classic);
    if (!rc.on) return null;
    const pins = relPins(st);
    const tl = hmsTimeline(chat);
    const clockOf = new Map(tl.map(e => [e.msg.id, e.clock]));
    const now = tl.length ? tl[tl.length - 1].clock : null;
    const msgs = relReadings(chat);
    const lastId = msgs.length ? msgs[msgs.length - 1].id : null;
    const lastData = msgs.length ? getSwipeData(msgs[msgs.length - 1]) : null;
    // a reading for someone the reply never shows is not a person in the scene
    let gone = new Map();
    try { gone = sceneAway(chat); } catch { gone = new Map(); }
    const people = new Map();
    const K = relKnow(chat, st);
    for (const m of msgs) {
        const d = getSwipeData(m);
        if (!d || !Array.isArray(d.relations)) continue;
        const at = clockOf.has(m.id) ? clockOf.get(m.id) : null;
        for (const r of d.relations) {
            if (!r || !r.key) continue;
            let p = people.get(r.key);
            if (!p) { p = { key: r.key, name: r.name, firstAt: at, readings: [] }; people.set(r.key, p); }
            const was = p.readings.length ? p.readings[p.readings.length - 1] : null;
            // a minor is one in every reading (H2B-8); only a pin clears what was read
            p.readings.push({ ...relGuard({ ...r, minor: K.minor(r.name) }, pins[r.key], rc, K.family(r.name), K.you(m.id)), standing: r.standing || (was && was.standing) || null, at, msgId: m.id });   // an unknown standing word keeps the last one (REV-19)
            p.name = r.name;
        }
    }
    const roster = partyRoster(st);
    const out = [];
    for (const p of people.values()) {
        const rs = p.readings;
        const cur = rs[rs.length - 1], prev = rs.length > 1 ? rs[rs.length - 2] : null;
        const rank = relRank(cur.standing, rc);
        // What the present-characters block says about them right now (outfit, position, agenda…).
        const ch = cur.msgId === lastId && lastData && Array.isArray(lastData.characters) ? lastData.characters.find(x => x && lockKey(x.name || '') === p.key) : null;
        const view = {
            key: p.key, name: p.name, standing: cur.standing, rank, max: rc.ladder.length - 1, neutral: rc.neutral,
            tone: rank === null ? 'unknown' : rank < rc.neutral ? 'neg' : rank === rc.neutral ? 'neutral' : rank === rc.ladder.length - 1 ? 'top' : 'pos',
            bond: cur.bond || null, minor: !!cur.minor, pinned: pins[p.key] || null, mood: cur.mood || null,
            why: cur.why, present: cur.msgId === lastId && !gone.has(p.key), away: gone.has(p.key) ? { where: gone.get(p.key).where || null } : null, seen: rs.length,
            metAgo: p.firstAt !== null && now !== null ? Math.max(0, now - p.firstAt) : null,
            lastSeen: cur.at !== null && now !== null ? Math.max(0, now - cur.at) : null,
            party: !!partyMatch(roster, p.name),
            details: ch && isPlainObject(ch.details) ? ch.details : null,
            bars: rc.bars.map(b => ({ id: b.id, name: b.name, two: b.two, value: cur[b.id], delta: prev && prev[b.id] !== null && prev[b.id] !== undefined && cur[b.id] !== null ? cur[b.id] - prev[b.id] : null, reason: (cur.reasons || {})[b.id] || null }))
                .filter(b => b.value !== null && b.value !== undefined),
            events: [], alerts: []
        };
        if (rs.length === 1) view.events.push(`Met — ${cur.standing || 'first impression'}`);
        for (let i = Math.max(1, rs.length - 6); i < rs.length; i++) {
            const a = rs[i - 1].standing, b = rs[i].standing;
            if (a && b && !relSameWords(a, b)) view.events.push(`${a} \u2192 ${b}`);
            if (rs[i - 1].bond && rs[i].bond && !relSameWords(rs[i - 1].bond, rs[i].bond)) view.events.push(`Bond: ${rs[i - 1].bond} \u2192 ${rs[i].bond}`);
        }
        if (prev && prev.standing && cur.standing && !relSameWords(prev.standing, cur.standing)) {
            const a = relRank(prev.standing, rc), b = rank;
            if (a !== null && b !== null) {
                if (a >= rc.neutral && b < rc.neutral) view.alerts.push({ sev: 'warn', text: `${p.name} has turned against you (${prev.standing} \u2192 ${cur.standing})` });
                else if (a - b >= 2) view.alerts.push({ sev: 'warn', text: `${p.name}'s view of you fell sharply (${prev.standing} \u2192 ${cur.standing})` });
                else if (b - a >= 2) view.alerts.push({ sev: 'info', text: `${p.name} warmed to you quickly (${prev.standing} \u2192 ${cur.standing})` });
            }
        }
        for (const b of view.bars) {
            if (b.delta === null) continue;
            // relations.maxStep is a request to the model; a bigger move is kept, but the player is told (REV-9)
            const over = Math.abs(b.delta) > rc.maxStep;
            if (b.delta <= -25 || over) view.alerts.push({ sev: 'warn', text: `${p.name}'s ${b.name.toLowerCase()} ${b.delta < 0 ? `dropped by ${-b.delta}` : `rose by ${b.delta}`}${over ? ` in one reply, more than the ${rc.maxStep} it should move. Edit or regenerate the reply if that is too much.` : ''}` });
        }
        out.push(view);
    }
    out.sort((a, b) => (b.present - a.present) || ((a.lastSeen ?? 1e12) - (b.lastSeen ?? 1e12)) || a.name.localeCompare(b.name));
    return { people: out.slice(0, rc.keep), ladder: rc.ladder, neutral: rc.neutral, layout: (c.relations && c.relations.layout) || 'cards' };
}

