// ───────────────────────────── Minds (from FrankenSIM) ─────────────────────────────
// FrankenSIM 4 Mini by Wireless (Ryah), ported with permission: the Aether engine (Sola, Tide, Matrix and
// Dam; Sola's TFDY is Pyropia's), NPC agendas, who knows what, Chekhov's gun and building maps.
// In FrankenSIM the model carries the whole state in a long block every reply. Here the model reports
// only what MOVED in a reply, inside the side-panel block, and the extension keeps the rest: the
// numbers per reply and per swipe, a cap on every step, feelings that fade when nothing feeds them,
// walls between mirrored feelings, debts that stay until they are paid, and a Return by Death the
// world forgets. The state goes back to the model before each reply, as memory, never as rules.
// The bot still wins: its cards and its HUD come first, and nothing here writes a HUD line.

const SIM_AXES = ['eros', 'ludus', 'philia', 'pragma', 'storge', 'agape', 'misos', 'eris', 'echthros', 'stasis', 'adiaphora', 'phthonos'];
const SIM_AXIS = {
    eros: { emoji: '🌶️', label: 'Desire', gloss: 'desire', mirror: 'misos', warm: true },
    ludus: { emoji: '🎲', label: 'Play', gloss: 'play, teasing', mirror: 'eris', warm: true },
    philia: { emoji: '🤝', label: 'Friendship', gloss: 'friendship', mirror: 'echthros', warm: true },
    pragma: { emoji: '🛠️', label: 'Partnership', gloss: 'partnership, reliance', mirror: 'stasis', warm: true },
    storge: { emoji: '🏠', label: 'Belonging', gloss: 'belonging, familiar warmth', mirror: 'adiaphora', warm: true },
    agape: { emoji: '🕊️', label: 'Care', gloss: 'selfless care', mirror: 'phthonos', warm: true },
    misos: { emoji: '😠', label: 'Hate', gloss: 'hate', mirror: 'eros', warm: false },
    eris: { emoji: '🥊', label: 'Strife', gloss: 'strife, friction', mirror: 'ludus', warm: false },
    echthros: { emoji: '❄️', label: 'Enmity', gloss: 'enmity', mirror: 'philia', warm: false },
    stasis: { emoji: '🪨', label: 'Stuck', gloss: 'stuck, resisting each other', mirror: 'pragma', warm: false },
    adiaphora: { emoji: '🌫️', label: 'Indifference', gloss: 'indifference', mirror: 'storge', warm: false },
    phthonos: { emoji: '🐍', label: 'Envy', gloss: 'envy', mirror: 'agape', warm: false }
};
const SIM_MIRRORS = [['eros', 'misos'], ['ludus', 'eris'], ['philia', 'echthros'], ['pragma', 'stasis'], ['storge', 'adiaphora'], ['agape', 'phthonos']];
const SIM_WALL = 10;              // both sides of a mirror at least this high: a wall
const SIM_MODES = ['stranger', 'warm', 'slow-burn', 'physical', 'lovers', 'strained', 'severed', 'hostile', 'affair', 'unrequited', 'poly', 'committed'];
const SIM_ROMANTIC = new Set(['slow-burn', 'physical', 'lovers', 'affair', 'unrequited', 'poly', 'committed']);
const SIM_GATE = ['dormant', 'attentive', 'aware', 'longing', 'open'];
const SIM_FILTERS = { soc: 'social', val: 'values', comp: 'fit', rel: 'ties' };
const SIM_FILTER_LV = ['holding', 'cracked', 'giving way', 'open'];
const SIM_TFDY = { T: 'Tenderness', F: 'Fury', D: 'Dread', Y: 'Yearning' };
const SIM_TFDY_LV = ['depleted', 'simmering', 'baseline', 'active', 'consuming'];
const SIM_IW = ['frostbound', 'cool', 'temperate', 'warm', 'fervent'];
const SIM_TEMPER = { sanguine: 'T', choleric: 'F', melancholic: 'D', phlegmatic: 'Y' };
const SIM_HOW = { saw: 'saw it', heard: 'overheard it', told: 'was told', evidence: 'worked it out from evidence', message: 'got word by message', common: 'common knowledge', gossip: 'heard it as gossip', guessed: 'guessed' };
const SIM_YOU = '@you';
// Parrott's tree (2001): primary → secondary → tertiary. Emotions are named by where they lead.
const SIM_PARROTT = {
    love: { affection: 'adoration affection love fondness liking attraction caring tenderness compassion sentimentality', lust: 'arousal desire lust passion infatuation', longing: 'longing' },
    joy: { cheerfulness: 'amusement bliss cheerfulness gaiety glee jolliness joviality joy delight enjoyment gladness happiness jubilation elation satisfaction ecstasy euphoria', zest: 'enthusiasm zeal zest excitement thrill exhilaration', contentment: 'contentment pleasure', pride: 'pride triumph', optimism: 'eagerness hope optimism', enthrallment: 'enthrallment rapture', relief: 'relief' },
    surprise: { surprise: 'amazement surprise astonishment' },
    anger: { irritation: 'aggravation irritation agitation annoyance grouchiness grumpiness', exasperation: 'exasperation frustration', rage: 'anger rage outrage fury wrath hostility ferocity bitterness hate loathing scorn spite vengefulness dislike resentment', disgust: 'disgust revulsion contempt', envy: 'envy jealousy', torment: 'torment' },
    sadness: { suffering: 'agony suffering hurt anguish', sadness: 'depression despair hopelessness gloom glumness sadness unhappiness grief sorrow woe misery melancholy', disappointment: 'dismay disappointment displeasure', shame: 'guilt shame regret remorse', neglect: 'alienation isolation neglect loneliness rejection homesickness defeat dejection insecurity embarrassment humiliation insult', sympathy: 'pity sympathy' },
    fear: { horror: 'alarm shock fear fright horror terror panic hysteria mortification', nervousness: 'anxiety nervousness tenseness uneasiness apprehension worry distress dread' }
};
const SIM_EMO = { love: { icon: '💗', color: '#e06c9f' }, joy: { icon: '😊', color: '#e8b030' }, surprise: { icon: '😮', color: '#3fb6c9' },
    anger: { icon: '😠', color: '#e05050' }, sadness: { icon: '😢', color: '#6b8ad7' }, fear: { icon: '😨', color: '#9b6bd1' } };
const SIM_CHEKHOV_MAX = 20;

function simCfg(cfg) {
    const c = (cfg || hmsCfg()).minds || {};
    const int = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
    return {
        on: c.enabled !== false,
        matrix: c.matrix !== 'bars',               // the twelve feelings take the place of the classic bars
        pairs: c.pairs === 'you' ? 'you' : 'all',  // 'all': also between the people present
        maxStep: int(c.maxStep, 1, 4, 2),
        decay: int(c.decay, 2, 8, 3),
        tell: c.tell !== false,
        agendas: c.agendas !== false,
        knowledge: c.knowledge !== false,
        chekhov: c.chekhov !== false,
        buildings: c.buildings !== false
    };
}
/** Whether anything of this module is asked for in a reply. */
function simWanted(sc = simCfg()) { return !!(sc.on || sc.agendas || sc.knowledge || sc.chekhov); }

// ── reading what the model reported ──

/** A value the model left empty, or a bare true/false where a word or number was asked. */
const simBlank = (v) => v === null || v === undefined || v === '' || typeof v === 'boolean';
/** The sign of a reported step: '+' or '-' (the minus sign too), '' when there is none. */
const simSign = (sign) => sign ? (sign === '+' ? '+' : '-') : '';

let simWordIx = null;
function simEmoIndex() {
    if (simWordIx) return simWordIx;
    simWordIx = new Map();
    for (const [p, subs] of Object.entries(SIM_PARROTT)) for (const [s, words] of Object.entries(subs)) {
        if (!simWordIx.has(s)) simWordIx.set(s, { p, s });
        for (const w of words.split(' ')) if (!simWordIx.has(w)) simWordIx.set(w, { p, s });
    }
    return simWordIx;
}
/** "anger>irritation>annoyance", "Joy → Pride", "dread": { p, s, t }, Parrott's words where it has them. */
function simFeel(v) {
    if (v === null || v === undefined || typeof v === 'boolean') return null;
    const raw = isPlainObject(v) ? [v.primary, v.secondary, v.tertiary].filter(Boolean).join('>') : String(v);
    const parts = raw.toLowerCase().split(/\s*(?:>|→|->|›|\/|,|\||:)\s*/).map(x => x.replace(/\((.*?)\)/g, '').replace(/[^a-z\s'-]/g, '').trim()).filter(Boolean).slice(0, 3);
    if (!parts.length || /^(none|null|n\/a)$/.test(parts[0])) return null;
    const ix = simEmoIndex();
    const look = (w) => ix.get(w) || ix.get(w.replace(/(ness|ed)$/, '')) || null;
    let p = parts.find(w => SIM_PARROTT[w]) || null;
    if (!p) for (const w of parts) { const hit = look(w); if (hit) { p = hit.p; break; } }
    let s = p ? parts.find(w => w !== p && SIM_PARROTT[p][w]) || null : null;
    const rest = parts.filter(w => w !== p && w !== s);
    let t = rest.length ? rest[rest.length - 1] : null;
    if (p && !s && t) { const hit = look(t); if (hit && hit.p === p) s = hit.s; }
    if (t && t === s) t = null;
    if (!p && !t) return null;
    return { p, s, t: t ? t.slice(0, 24) : null };
}
function simFeelText(f) { return f ? [f.p, f.s, f.t].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join('>') : ''; }
function simFeelWord(f) { return f ? (f.t || f.s || f.p || '') : ''; }
function simLevel(v) {
    const s = String(v ?? '').trim().toLowerCase();
    if (!s) return null;
    if (/^(low|slight|mild|faint|1)\b/.test(s)) return 'low';
    if (/^(med|medium|mid|moderate|2)\b/.test(s)) return 'med';
    if (/^(high|strong|intense|extreme|3)\b/.test(s)) return 'high';
    return null;
}
function simIntIn(v, lo, hi) {
    if (simBlank(v)) return null;
    const m = String(v).match(/-?\d+/);
    if (!m) {
        const i = SIM_IW.indexOf(String(v).trim().toLowerCase().replace(/ front$/, ''));
        return i >= 0 && hi === 4 ? i : null;
    }
    return Math.max(lo, Math.min(hi, Number(m[0])));
}
function simWords(v, max, len) {
    const list = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[,;|/]/) : [];
    const out = [];
    for (const x of list) { const w = partyText(x, len); if (w && !out.some(o => o.toLowerCase() === w.toLowerCase())) out.push(w.toLowerCase()); }
    return out.slice(0, max);
}
function simTemper(v) {
    const s = String(v || '').toLowerCase();
    const got = Object.keys(SIM_TEMPER).filter(k => s.includes(k));
    return got.length ? got.slice(0, 2).join('-') : null;
}
function simMask(v) {
    const s = String(v ?? '').trim().toLowerCase();
    if (!s || /^(null|none|n\/a)$/.test(s)) return null;
    if (/off|removed|dropped|ripped|gone|down|raw/.test(s)) return 'off';
    if (/crack|slip|strain|fray|break/.test(s)) return 'cracking';
    if (/held|hold|on|intact|up|firm|steady/.test(s)) return 'held';
    return null;
}
function simMode(v) {
    const s = String(v ?? '').trim().toLowerCase().replace(/\s+/g, '-');
    if (!s) return null;
    if (SIM_MODES.includes(s)) return s;
    if (/^slow/.test(s)) return 'slow-burn';
    if (/^lover/.test(s)) return 'lovers';
    if (/^polyam/.test(s)) return 'poly';
    return null;
}
function simAxisId(k) {
    const s = String(k ?? '').toLowerCase().replace(/[️‍]/g, '').replace(/^[^\p{L}\p{Extended_Pictographic}]+|[^\p{L}\p{Extended_Pictographic}]+$/gu, '').trim();
    if (!s) return null;
    for (const id of SIM_AXES) {
        const a = SIM_AXIS[id];
        if (s === id || s === a.label.toLowerCase() || s === a.emoji.replace(/[️‍]/g, '') || s === a.gloss.split(',')[0]) return id;
    }
    if (s.length >= 3 && /^[a-z]+$/.test(s)) for (const id of SIM_AXES) if (id.startsWith(s.slice(0, 4))) return id;
    return null;
}
/**
 * The twelve feelings as reported: "philia+1 misos-1", {"philia": 1}, "🤝+2", "philia 12".
 * A step is signed, or small; a bare number above 4 is a value. With `absolute`, every number is a value.
 * Returns { axis: { d } | { abs } }.
 */
const SIM_AXIS_RE = /([^\s\d:=+\-−,;|()]+)\s*[:=]?\s*([+\-−]?)\s*(\d{1,2})(?!\d)/gu;
function simAxisParse(v, absolute = false) {
    if (simBlank(v)) return null;
    const out = {};
    const put = (k, sign, n) => {
        const id = simAxisId(k);
        if (!id || !Number.isFinite(n)) return;
        if (absolute) out[id] = { abs: Math.max(0, Math.min(20, sign === '-' ? 0 : n)) };
        else if (sign) out[id] = { d: sign === '-' ? -n : n };
        else out[id] = n > 4 ? { abs: Math.min(20, n) } : { d: n };
    };
    if (isPlainObject(v)) {
        for (const [k, x] of Object.entries(v)) {
            const m = String(x ?? '').trim().match(/^([+\-−]?)\s*(\d{1,2})$/);
            if (m) put(k, simSign(m[1]), Number(m[2]));
        }
    } else {
        const s = String(v);
        SIM_AXIS_RE.lastIndex = 0;
        let m;
        while ((m = SIM_AXIS_RE.exec(s))) put(m[1], simSign(m[2]), Number(m[3]));
    }
    return Object.keys(out).length ? out : null;
}
/** "T+1 D-1" (steps) or "T3 F1" (values), or {T: "+1"}: { T: { d } | { abs } }. */
function simTfdyParse(v) {
    if (simBlank(v)) return null;
    const out = {};
    const put = (k, sign, n) => {
        const ax = String(k).trim().charAt(0).toUpperCase();
        if (!'TFDY'.includes(ax) || !ax || !Number.isFinite(n)) return;
        out[ax] = sign ? { d: sign === '-' ? -n : n } : { abs: Math.max(0, Math.min(4, n)) };
    };
    if (isPlainObject(v)) {
        for (const [k, x] of Object.entries(v)) {
            const m = String(x ?? '').trim().match(/^([+\-−]?)\s*(\d)$/);
            const key = /^(tender|t$)/i.test(k) ? 'T' : /^(fury|f$)/i.test(k) ? 'F' : /^(dread|d$)/i.test(k) ? 'D' : /^(yearn|y$)/i.test(k) ? 'Y' : k;
            if (m) put(key, simSign(m[1]), Number(m[2]));
        }
    } else {
        const re = /\b(T|F|D|Y|tenderness|fury|dread|yearning)\s*[:=]?\s*([+\-−]?)\s*(\d)(?!\d)/gi;
        let m;
        while ((m = re.exec(String(v)))) put(m[1], simSign(m[2]), Number(m[3]));
    }
    return Object.keys(out).length ? out : null;
}
function simGateParse(v) {
    if (simBlank(v)) return null;
    const s = String(v).trim().toLowerCase();
    const i = SIM_GATE.findIndex(g => s === g || s.endsWith(' ' + g) || s.startsWith(g));
    if (i >= 0) return { abs: i };
    if (/^(up|\+|\+1|opens?|wider|forward)\b/.test(s)) return { d: 1 };
    if (/^(down|-|-1|closes?|narrower|back)\b/.test(s)) return { d: -1 };
    return null;
}
function simSluice(v) {
    const s = String(v ?? '').trim().toLowerCase();
    if (/^(o|open)/.test(s)) return 'open';
    if (/^(s|sealed|closed|shut)/.test(s)) return 'sealed';
    return null;
}
/** "soc crack, val strain" or {soc: "crack"} → { soc: 'crack'|'strain'|{abs} }. */
function simFiltersParse(v) {
    if (simBlank(v)) return null;
    const out = {};
    const key = (k) => { const s = String(k).toLowerCase(); return /^soc/.test(s) ? 'soc' : /^val/.test(s) ? 'val' : /^(comp|fit)/.test(s) ? 'comp' : /^(rel|state|tie)/.test(s) ? 'rel' : null; };
    const what = (x) => {
        const s = String(x ?? '').trim().toLowerCase();
        if (/crack|loosen|open(s|ed|ing)\b|give/.test(s) && !/^(c|cracked)$/.test(s)) return 'crack';
        if (/strain|tighten|close|harden/.test(s)) return 'strain';
        const lv = { h: 0, holding: 0, hold: 0, c: 1, cracked: 1, r: 2, 'giving way': 2, o: 3, open: 3 }[s];
        return lv === undefined ? null : { abs: lv };
    };
    const put = (k, x) => { const kk = key(k), w = what(x); if (kk && w !== null) out[kk] = w; };
    if (isPlainObject(v)) for (const [k, x] of Object.entries(v)) put(k, x);
    else for (const part of String(v).split(/[,;|]/)) { const m = part.trim().match(/^(\w+)\s*[:=]?\s*(.+)$/); if (m) put(m[1], m[2]); }
    return Object.keys(out).length ? out : null;
}
const simYes = (v) => v === true || /^(yes|true|y|paid)$/i.test(String(v ?? '').trim());

function simTowardNormalize(t) {
    if (!isPlainObject(t)) return null;
    const name = partyText(t.name ?? t.to ?? t.target, 60);
    if (!name) return null;
    const r = { name };
    const moves = simAxisParse(t.moves ?? t.move ?? t.changes ?? t.matrix, false);
    if (moves) r.moves = moves;
    const start = simAxisParse(t.start ?? t.init, true);
    if (start) r.start = start;
    if (typeof t.start === 'string') {
        const g = t.start.match(/\bgate\s*[:=]?\s*(dormant|attentive|aware|longing|open)\b/i);
        if (g) r.startGate = SIM_GATE.indexOf(g[1].toLowerCase());
        const fl = {};
        for (const m of t.start.matchAll(/\b(soc|val|comp|rel)\w*\s*[:=]?\s*(h|c|r|o|holding|cracked|open)\b/gi)) fl[m[1].toLowerCase()] = { h: 0, holding: 0, c: 1, cracked: 1, r: 2, o: 3, open: 3 }[m[2].toLowerCase()];
        if (Object.keys(fl).length) r.startFilters = fl;
    }
    const why = partyText(t.why ?? t.reason, 160);
    if (why) r.why = why;
    const gate = simGateParse(t.gate);
    if (gate) r.gate = gate;
    for (const ch of ['E', 'L']) { const s = simSluice(t[ch] ?? t[ch.toLowerCase()]); if (s) r[ch] = s; }
    if (typeof t.sluice === 'string') for (const m of t.sluice.matchAll(/\b([EL])\s*[:=]\s*(open|sealed|o|s)\b/gi)) r[m[1].toUpperCase()] = simSluice(m[2]);
    const fl = simFiltersParse(t.filters);
    if (fl) r.filters = fl;
    const debt = partyText(t.debt, 140);
    if (debt && !/^(none|no|null|false|n\/a)$/i.test(debt)) r.debt = debt;
    if (simYes(t.paid)) r.paid = true;
    const intent = partyText(t.intent ?? t.wants, 120);
    if (intent) r.intent = intent;
    const mode = simMode(t.mode);
    if (mode) r.mode = mode;
    if (simYes(t.kin) || /\b(family|kin|sibling|sister|brother|mother|father|parent|daughter|son)\b/i.test(String(t.bond || ''))) r.kin = true;
    return r;
}

function simMindsNormalize(list) {
    if (!Array.isArray(list)) return null;
    const out = [];
    for (const e of list) {
        if (!isPlainObject(e)) continue;
        const name = partyText(e.name, 60);
        if (!name || out.some(x => lockKey(x.name) === lockKey(name))) continue;
        const r = { name };
        const feel = simFeel(e.feel ?? e.emotion ?? e.parrott);
        if (feel) r.feel = feel;
        const lv = simLevel(e.level ?? e.intensity);
        if (lv) r.level = lv;
        const at = partyText(e.at ?? e.target, 60);
        if (at) r.at = at;
        const tf = simTfdyParse(e.tfdy);
        if (tf) r.tfdy = tf;
        const iw = simIntIn(e.iw, 0, 4);
        if (iw !== null) r.iw = iw;
        const facet = partyText(e.facet ?? e.leading, 40);
        if (facet) r.facet = facet.toLowerCase();
        const facets = simWords(e.facets, 7, 30);
        if (facets.length) r.facets = facets;
        const temper = simTemper(e.temperament);
        if (temper) r.temperament = temper;
        const mask = simMask(e.mask);
        if (mask) r.mask = mask;
        const toward = (Array.isArray(e.toward) ? e.toward : isPlainObject(e.toward) ? [e.toward] : []).map(simTowardNormalize).filter(Boolean);
        const seen = new Set();
        r.toward = toward.filter(t => { const k = lockKey(t.name); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 5);
        if (!r.toward.length) delete r.toward;
        out.push(r);
    }
    return out.slice(0, 10);
}

function simAgendasNormalize(list) {
    if (!Array.isArray(list)) return null;
    const out = [];
    for (const a of list) {
        if (!isPlainObject(a)) continue;
        const name = partyText(a.name ?? a.who, 60);
        if (!name || out.some(x => lockKey(x.name) === lockKey(name))) continue;
        const r = { name, where: partyText(a.where ?? a.loc ?? a.location, 120), doing: partyText(a.doing ?? a.agenda, 160), why: partyText(a.why, 140),
            until: partyText(a.until ?? a.end, 60), next: partyText(a.next ?? a.goal, 120) };
        if (r.where || r.doing) out.push(r);
    }
    return out.slice(0, 12);
}

function simHowOf(v) {
    const s = String(v ?? '').trim().toLowerCase();
    if (/^(saw|see|seen|witness|sensory|watched)/.test(s)) return 'saw';
    if (/^(heard|overheard|eavesdrop)/.test(s)) return 'heard';
    if (/^(told|tell|said|told_by)/.test(s)) return 'told';
    if (/^(evidence|deduc|clue|found)/.test(s)) return 'evidence';
    if (/^(message|letter|text|call|phone|mirror)/.test(s)) return 'message';
    if (/^(common|public|known|everyone)/.test(s)) return 'common';
    if (/^(gossip|rumou?r)/.test(s)) return 'gossip';
    if (/^(guess|infer|suspect|assum|hunch)/.test(s)) return 'guessed';
    return null;
}
function simSureOf(v) {
    const s = String(v ?? '').trim().toLowerCase();
    if (/^(certain|sure|yes|true|confirmed)/.test(s)) return 'certain';
    if (/^(part|some|half)/.test(s)) return 'partly';
    if (/^(unsure|uncertain|doubt|maybe|unclear)/.test(s)) return 'unsure';
    if (/^(wrong|false|mistaken|misbel)/.test(s)) return 'wrong';
    return null;
}
function simLearnedNormalize(list) {
    if (!Array.isArray(list)) return null;
    const out = [];
    for (const f of list) {
        if (!isPlainObject(f)) continue;
        const who = partyText(f.who ?? f.name, 60), fact = partyText(f.fact ?? f.what, 200);
        if (!who || !fact) continue;
        let how = simHowOf(f.how ?? f.vector);
        let from = partyText(f.from ?? f.by, 60);
        const tb = String(f.how ?? '').match(/told[_ ]?by[:\s]+(.+)$/i);
        if (tb && !from) from = partyText(tb[1], 60);
        if (!how && from) how = 'told';
        out.push({ who, fact, how: how || null, from: from && !/^(null|none)$/i.test(from) ? from : null, sure: simSureOf(f.sure ?? f.confidence) || 'certain' });
    }
    return out.slice(0, 12);
}

function simChekhovNormalize(o) {
    if (!isPlainObject(o)) return null;
    const hiding = hiddenOn();          // the two fields of a hidden event (127) are read only while the switch is on
    const load = (Array.isArray(o.load) ? o.load : []).map(x => {
        if (typeof x === 'string') x = { what: x };
        if (!isPlainObject(x)) return null;
        const what = partyText(x.what ?? x.desc ?? x.detail, 160);
        if (!what) return null;
        const w = Math.max(1, Math.min(3, Math.round(Number(x.w ?? x.weight)) || 1));
        const lock = partyText(x.lock, 80);
        const r = { what, w, lock: lock && !/^(null|none|no|-)$/i.test(lock) ? lock : null };
        if (hiding) {
            if (x.hidden === true || /^\s*(true|yes)\s*$/i.test(String(x.hidden))) r.hidden = true;
            const due = partyText(x.due, 40);
            if (due) r.due = due;
        }
        return r;
    }).filter(Boolean).slice(0, 4);
    const ids = (v) => (Array.isArray(v) ? v : typeof v === 'string' && v.trim() ? v.split(/[,;]/) : []).map(x => partyText(isPlainObject(x) ? (x.id ?? x.what) : x, 160)).filter(Boolean).slice(0, 6);
    const r = { load, fired: ids(o.fired ?? o.fire), drop: ids(o.drop ?? o.pruned) };
    return r.load.length || r.fired.length || r.drop.length ? r : { load: [], fired: [], drop: [] };
}

// ── the fold: the whole story, reply by reply, into the state as it stands ──
// Everything is rebuilt from the replies themselves (their current swipes), so a swipe, an edit or a
// deleted message is always reflected and nothing drifts. Fading is computed lazily from turn counts,
// so a long chat costs only as much as what was reported in it.

function simHudOf(m) {
    const text = textOf(m.content);
    const ck = `${m.id}:${m.swipe_id ?? 0}`;
    const hit = hmsParseCache.get(ck);
    if (hit && hit.text === text) return hit.hud;
    const hud = parseHud(text) || null;
    hmsParseCache.set(ck, { text, hud });
    if (hmsParseCache.size > 3000) hmsParseCache.delete(hmsParseCache.keys().next().value);
    return hud;
}
const simHasData = (d) => !!(d && (Array.isArray(d.minds) || Array.isArray(d.agendas) || Array.isArray(d.learned) || isPlainObject(d.chekhov) || Array.isArray(d.gates) || isPlainObject(d.plan) || Array.isArray(d.statuses)));

/** a HUD's rewind counters, for worlds that rewind without a clock (Undertale: RESET, LOAD, a death back to the SAVE). */
const hudCounts = new WeakMap();
const hudCounters = (hud) => (hud ? perHud(hudCounts, hud, () => hudCountersRead(hud)) : null);
function hudCountersRead(hud) {
    let lines = [];
    try { lines = worldLines(hud); } catch { return null; }
    const num = (re) => { for (const l of lines) { const m = l.match(re); if (m) return Number(String(m[1]).replace(/[,.\s]/g, '')); } return null; };
    const save = (() => { for (const l of lines) { const m = l.match(/(?:^|\|\s*)\[?SAVE\]?:\s*([^|\]]+)/i); if (m) return lockKey(m[1]); } return null; })();
    let ut = false;
    try { ut = hudWorld(hud) === 'undertale'; } catch { ut = false; }
    return { resets: num(/(?:^|\|\s*)Resets?:\s*(\d[\d,]*)/i), loads: num(/(?:^|\|\s*)Loads?:\s*(\d[\d,]*)/i), deaths: num(/(?:^|\|\s*)Deaths?:\s*(\d[\d,]*)/i), save, ut };
}
/**
 * The story replies in order, with their HUD clock, and which of them a Return by Death undid:
 * a rewind (the clock going back in a world that can rewind) undoes every reply after the moment
 * it went back to. `live` is the line the world remembers; `all` is every reply the player saw.
 */
function simReplies(chat, excludeId = null) {
    const all = [];
    let prev = null, prevCn = null;
    for (const s of storyChain(chat, { excludeId })) {         // the ledger's one list of story replies (225)
        if (!s.sim || s.hidden) continue;                     // a classic reply with only a tracker record is no simulation turn; a hidden reply is not read by the simulation folds (STA-12)
        const m = s.msg, d = s.d, hud = s.hud;
        let clock = null, reset = false;
        const c = hud ? hmsClock(hud) : null;
        if (c) {
            let min = c.minutes;
            if (prev !== null) {
                if (!c.dated) { while (min < prev) min += 1440; }
                else if (!c.yearKnown && min < prev - 90 * 1440) { while (min < prev - 90 * 1440) min += 365 * 1440; }
                else if (min < prev && hudCanRewind(hud)) reset = true;
                else if (min < prev) min = prev;            // a clock that slipped back without a rewind: held
            }
            clock = min; prev = min;
        }
        // a rewind the clock cannot show: Resets went up (the whole run starts over), or, with no clock, Loads went up or an
        // Undertale death (back to the SAVE point)
        const cn = hud ? hudCounters(hud) : null;
        if (cn && prevCn) {
            if (cn.resets != null && prevCn.resets != null && cn.resets > prevCn.resets) reset = 'all';
            else if (!c && ((cn.loads != null && prevCn.loads != null && cn.loads > prevCn.loads) || (cn.ut && cn.deaths != null && prevCn.deaths != null && cn.deaths > prevCn.deaths))) reset = 'load';
        }
        if (cn) prevCn = cn;
        all.push({ msg: m, d, hud, clock, reset, save: cn ? cn.save : null });
    }
    const live = [];
    for (const e of all) {
        if (e.reset === 'all') live.length = 0;
        else if (e.reset === 'load') {
            // back to the reply where the SAVE it loads was made: the first of the last run of replies showing it
            let j = live.length - 1;
            if (e.save) { let k = j; while (k >= 0 && live[k].save !== e.save) k--; if (k >= 0) { while (k > 0 && live[k - 1].save === e.save) k--; j = k; } }
            live.length = Math.max(0, j + 1);
        }
        else if (e.reset) while (live.length && (live[live.length - 1].clock === null || live[live.length - 1].clock > e.clock)) live.pop();
        live.push(e);
    }
    const keep = new Set(live);
    return { all, live, undone: all.filter(e => !keep.has(e)), keep };
}

