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

/** The party part of the side-panel request, or null when there is nothing to ask. */
function partyRequest(st, chat, userName, cfg, classic = false) {
    const c = cfg || hmsCfg();
    if (!partyActive(st, c)) return null;
    const roster = partyRoster(st);
    // People and Present characters are asked in the same block. Mood and jealousy come from People,
    // what is on their mind from Present characters' thoughts — the party reading is filled from them.
    const relOn = relCfg().on;
    const thoughtsOn = isPresentCharactersEnabled() && settings.trackerConfig?.presentCharacters?.thoughts?.enabled !== false;
    // where Gates keeps every present member's phase from their own card, the party stops asking its own free-text phase
    let gatesOwnPhase = false;
    try { const gid = chatIdOf(chat); const gc = gateCfg().on && gid ? gateCards(gid) : []; gatesOwnPhase = !!(gc.length && roster.length && roster.every(m => gateCardFor(gc, m.name))); } catch { gatesOwnPhase = false; }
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
        const sexKnown = new Set();
        try { for (const e of simReplies(chat || []).live) for (const r of Array.isArray(e.d && e.d.party) ? e.d.party : []) if (r && r.sex && r.key) sexKnown.add(r.key); } catch { /* none known */ }
        if (roster.some(m => !sexKnown.has(m.key))) example.push('"sex": "male|female"');
    }
    const json = `"party": [{"name": "exact party member name", ${example.join(', ')}}]`;
    let rules = `Party: ${roster.map(m => m.name).join(', ')}. In "party", one entry per member physically present, none for the absent. `;
    rules += 'Register, band or mode, stage and phase use their own card\'s names; null where it defines none. ';
    rules += 'A stage or phase changes only if an event with a cost happened in this reply; otherwise repeat the previous value. Levels move by what happened in this reply, not by drift. Report; never let this change how you write them.';
    if (trackBody) rules += ' "wounds" is their whole list of wounds, only when it changed this reply (leave it out otherwise; [] once healed); a lost limb stays, as "permanent".';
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
    if (lines.length) rules += `\nPrevious party state — ${lines.join('. ')}.`;
    return { json, rules };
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

const REL_ROMANCE_RE = /\b(lovers?|romantic|romance|spouse|wife|husband|girlfriend|boyfriend|dating|crush|beloved|fianc\w*|sweetheart|paramour)\b/i;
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

/** Everyone the story reported as a minor in an earlier reply (sticky, like simGuards), then the player's pins: true adds, false clears. */
function relMinorKeys(chat, st, excludeId = null) {
    const out = new Set();
    for (const m of relReadings(chat || [])) {
        if (excludeId && m.id === excludeId) continue;
        const d = getSwipeData(m);
        if (d && Array.isArray(d.relations)) for (const r of d.relations) if (r && r.key && r.minor) out.add(r.key);
    }
    for (const [k, v] of Object.entries(relPins(st))) { if (v && v.minor === true) out.add(k); else if (v && v.minor === false) out.delete(k); }
    return out;
}

/** Applies the guard and any pin to one reading. Romance never survives on a minor or family bond. */
function relGuard(r, pin, rc) {
    const out = { ...r };
    if (pin) {
        if (pin.bond) out.bond = pin.bond;
        if (pin.minor !== undefined) out.minor = !!pin.minor;
    }
    const family = REL_FAMILY_RE.test(out.bond || '');
    if (out.minor || family) {
        if (out.bond && REL_ROMANCE_RE.test(out.bond)) out.bond = out.bond.replace(REL_ROMANCE_RE, '').replace(/\s*[,;/–—-]\s*$|^\s*[,;/–—-]\s*/g, '').trim() || (family ? 'family' : 'close');
        for (const b of rc.bars) if (/desire|attraction|lust|arousal/i.test(b.name)) out[b.id] = null;
    }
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
            last.set(r.key, { ...r, standing: !r.standing && had && had.standing ? had.standing : r.standing, minor: !!(r.minor || (had && had.minor)) });
        }
    }
    const pins = relPins(st);
    if (!last.size && !Object.keys(pins).length) return [];
    const recent = chat.slice(-2).map(m => textOf(m.content)).join('\n').toLowerCase();
    const lastMsg = msgs.length ? getSwipeData(msgs[msgs.length - 1]) : null;
    const justRead = new Set(lastMsg && Array.isArray(lastMsg.relations) ? lastMsg.relations.map(r => r.key) : []);
    const out = [];
    for (const r of last.values()) {
        const first = String(r.name).split(/\s+/)[0].toLowerCase();
        if (justRead.has(r.key) || pins[r.key] || (first.length >= 3 && new RegExp(`\\b${first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(recent))) out.push(relGuard(r, pins[r.key], rc));
    }
    return out.slice(-10);
}

function relRequest(chat, userName, cfg, st = null, classic = false) {
    const rc = relCfg(cfg, classic);
    if (!rc.on || !rc.ladder.length) return null;
    const barFmt = rc.bars.map(b => `"${b.id}": ${b.two ? '-100..100' : '0..100'}`).join(', ');
    const json = `"relations": [{"name": "exact name", "standing": "${rc.ladder.join('|')}", "bond": "kind of relationship, their entry's words", "minor": false, "mood": "1-3 words"${barFmt ? ', ' + barFmt + ', "reasons": {"bar": "why it moved"}' : ''}, "why": "what changed, or null"}]`;
    let rules = `In "relations", add one entry for every named character in this scene who dealt with ${userName}, never ${userName}. `;
    rules += `"standing" is closeness and regard only — how near ${userName} they feel, from enmity to devotion. It is never romance: devotion can be a child's, a sworn companion's, a friend's. `;
    rules += `"bond" is the kind of relationship, taken from their own character entry and any contract (friend, family — parent and child, mentor, contracted spirit, rival, romantic partner…). Romantic only when their entry or the story established it. `;
    rules += `Set "minor" to true for anyone who is, or appears to be, under 18. A minor is never given a romantic bond, and their desire is always 0; the same holds for every family bond. `;
    if (rc.bars.length) rules += `The numbers are how they feel toward ${userName}: ${rc.bars.filter(b => b.two).map(b => b.name).join(', ') || 'none'} run from -100 to 100 with 0 neutral; ${rc.bars.filter(b => !b.two).map(b => b.name).join(', ') || 'none'} run from 0 to 100. Move each by at most ${rc.maxStep} in a reply, and only for something that happened in it. A first meeting starts where their own character entry puts them; neutral only if it says nothing. Report what the story shows — this block never changes how you write anyone. `;
    const prev = relPrevious(chat || [], st, rc);
    const pins = relPins(st);
    if (prev.length) rules += `\nPrevious standing — ${prev.map(r => `${r.name}: ${[r.standing, r.bond ? `bond ${r.bond}${pins[r.key] && pins[r.key].bond ? ' (set by the player)' : ''}` : null, r.minor ? 'minor' : null, ...rc.bars.filter(b => r[b.id] !== null && r[b.id] !== undefined).map(b => `${b.id} ${r[b.id]}`)].filter(Boolean).join(', ')}`).join('. ')}.`;
    return { json, rules };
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
        out.push(relGuard(r, pins[key], rc));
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
    for (const m of msgs) {
        const d = getSwipeData(m);
        if (!d || !Array.isArray(d.relations)) continue;
        const at = clockOf.has(m.id) ? clockOf.get(m.id) : null;
        for (const r of d.relations) {
            if (!r || !r.key) continue;
            let p = people.get(r.key);
            if (!p) { p = { key: r.key, name: r.name, firstAt: at, readings: [] }; people.set(r.key, p); }
            const was = p.readings.length ? p.readings[p.readings.length - 1] : null;
            // minor stays set across readings (H2B-8); relGuard then lets only a pin clear it
            p.readings.push({ ...relGuard({ ...r, minor: !!(r.minor || (was && was.rawMinor)) }, pins[r.key], rc), rawMinor: !!(r.minor || (was && was.rawMinor)), standing: r.standing || (was && was.standing) || null, at, msgId: m.id });   // an unknown standing word keeps the last one (REV-19)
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

