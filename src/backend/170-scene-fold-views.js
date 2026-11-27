// ───────────── who is really in the scene ─────────────
// The panel took everyone the model reported in a reply (a mind, a relation, a present-characters line) as standing in
// the room. A living-world bot keeps the absent busy too, so it reports a mind or an agenda for someone far away
// (Beatrice in her library while you stand in the capital's market) and she showed up as a person in the scene.
// Someone is "away" when the reply's own prose never names them AND either their agenda puts them somewhere the HUD's
// ◆ line is not, or the reply's present-characters list leaves them out. No prose to go by: nobody is taken out.
const SCENE_GENERIC = new Set(['room', 'rooms', 'hall', 'house', 'home', 'street', 'road', 'square', 'city', 'town', 'village', 'district', 'floor', 'building', 'tower',
    'manor', 'mansion', 'castle', 'capital', 'kingdom', 'near', 'outside', 'inside', 'front', 'back', 'area', 'place', 'shop', 'store', 'yard', 'with', 'from', 'their', 'somewhere', 'world']);
const SCENE_NAME_STOP = new Set(['the', 'and', 'von', 'van', 'der', 'del', 'los', 'las']);
function sceneWords(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/\p{M}+/gu, '').split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 4 && !SCENE_GENERIC.has(w));
}
const sceneAwayMemo = new WeakMap();      // one reading per chat array (the panel asks several times while it builds one state)
function sceneAway(chat, excludeId = null) {
    if (!Array.isArray(chat)) return new Map();
    let memo = sceneAwayMemo.get(chat);
    if (!memo) { memo = new Map(); sceneAwayMemo.set(chat, memo); }
    const mk = excludeId || '';
    if (!memo.has(mk)) memo.set(mk, sceneAwayRead(chat, excludeId));
    return memo.get(mk);
}
function sceneAwayRead(chat, excludeId = null) {
    const out = new Map();
    let live = [];
    try { live = simReplies(chat || [], excludeId).live; } catch { return out; }
    if (!live.length) return out;
    const latest = live[live.length - 1];
    const d = latest.d || {};
    let prose = '';
    try {
        const t = textOf(latest.msg.content);
        const f = findHud(t);
        prose = (f ? t.slice(f.bodyEnd) : t).replace(/<rpg_companion>[\s\S]*?(?:<\/rpg_companion>|$)/gi, ' ').toLowerCase().normalize('NFD').replace(/\p{M}+/gu, '');
    } catch { prose = ''; }
    if (prose.replace(/\s+/g, ' ').trim().length < 40) return out;
    const hudLoc = latest.hud && Array.isArray(latest.hud.location) ? latest.hud.location.map(String) : [];
    const lastSeg = hudLoc.length ? hudLoc[hudLoc.length - 1] : '';
    const spot = sceneWords(lastSeg).length ? sceneWords(lastSeg) : String(lastSeg).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 3);
    // the latest place each agenda gave
    const agenda = new Map();
    for (const e of live) for (const a of (e.d && Array.isArray(e.d.agendas) ? e.d.agendas : [])) if (a && a.name && a.where) agenda.set(lockKey(a.name), String(a.where));
    const listed = new Set((Array.isArray(d.characters) ? d.characters : []).map(c => (c && c.name ? lockKey(c.name) : null)).filter(Boolean));
    const reported = new Map();
    for (const list of [d.minds, d.relations, d.characters]) for (const r of Array.isArray(list) ? list : []) if (r && typeof r.name === 'string' && r.name.trim()) reported.set(lockKey(r.name), r.name.trim());
    const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wordIn = (w) => new RegExp(`(?:^|[^\\p{L}\\p{N}])${esc(w)}`, 'u').test(prose);
    const inProse = (name) => {
        const ws = String(name).toLowerCase().normalize('NFD').replace(/\p{M}+/gu, '').replace(/\([^)]*\)/g, ' ').split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 3 && !SCENE_NAME_STOP.has(w));
        if (!ws.length) return true;
        return ws.some(w => w.length >= 4 && wordIn(w)) || ws.every(wordIn);
    };
    const elsewhere = (k) => {
        const w = agenda.get(k);
        if (!w || !spot.length) return null;
        if (/\b(here|with (?:you|the player|them)|beside you|next to you|at your side|same (?:room|place)|nearby|following you)\b/i.test(w)) return null;
        const ww = sceneWords(w);
        if (!ww.length) return null;
        return ww.some(x => spot.includes(x)) ? null : w;
    };
    for (const [k, name] of reported) {
        const w = elsewhere(k), unlisted = listed.size > 0 && !listed.has(k);
        // never shown in the prose: away when an agenda places them elsewhere, or the present list leaves them out.
        // Named in the prose (talked about): away only when both say so.
        if (inProse(name) ? (w && unlisted) : (w || unlisted)) out.set(k, { key: k, name, where: w || agenda.get(k) || null });
    }
    return out;
}

function simYouKeys(userName) {
    const s = new Set(['you', 'player', 'the player', 'user', '{{user}}', 'protagonist', 'the protagonist', 'pc', 'mc', 'yourself']);
    if (userName) { const u = lockKey(userName); if (u) { s.add(u); const first = u.split(/\s+/)[0]; if (first.length >= 3) s.add(first); } }
    return s;
}
/** One key per person across every report: exact name, a party alias, or a longer form of a known name. */
function simKeyer(roster, you) {
    const known = new Map();
    const fn = (name) => {
        let k = lockKey(String(name ?? '').replace(/\s+/g, ' ')).replace(/^(the|a|an)\s+/, '');
        if (!k) return null;
        if (you.has(k)) return SIM_YOU;
        const m = roster && roster.length ? partyMatch(roster, name) : null;
        if (m) k = m.key;
        else if (!known.has(k)) {
            let hit = null;
            for (const kk of known.keys()) if (kk.startsWith(k + ' ') || k.startsWith(kk + ' ')) { hit = kk; break; }
            if (!hit) {
                // "Kushida" is "Kikyō Kushida" when only one known name holds every word of it
                const words = (x) => x.split(/\s+/).filter(w => w.length >= 3);
                const mine = words(k);
                const cands = mine.length ? [...known.keys()].filter(kk => kk !== SIM_YOU && (mine.every(w => words(kk).includes(w)) || (words(kk).length && words(kk).every(w => mine.includes(w))))) : [];
                if (cands.length === 1) hit = cands[0];
            }
            if (hit) k = hit;
        }
        if (!known.has(k)) known.set(k, String(name).replace(/\s+/g, ' ').trim());
        return k;
    };
    fn.known = known;
    return fn;
}
/** Minors, and the people whose bond to you is family: no desire and no romance, whatever is reported. */
function simGuards(chat, st, keyOf) {
    const minor = new Set(), kin = new Set();
    const lastBond = new Map();
    for (const m of chat || []) {
        if (!m || m.role !== 'assistant') continue;
        const d = getSwipeData(m);
        if (d && Array.isArray(d.relations)) for (const r of d.relations) {
            if (!r || !r.name) continue;
            const k = keyOf(r.name);
            if (!k || k === SIM_YOU) continue;
            if (r.minor) minor.add(k);
            if (r.bond) lastBond.set(k, r.bond);
        }
    }
    for (const [k0, v] of Object.entries(relPins(st))) {
        const k = keyOf(k0);
        if (!k || !v) continue;
        if (v.minor === true) minor.add(k); else if (v.minor === false) minor.delete(k);
        if (v.bond) lastBond.set(k, v.bond);
    }
    for (const [k, b] of lastBond) if (REL_FAMILY_RE.test(b)) kin.add(k);
    return { minor, kin };
}

/** Lets a quiet feeling fade toward where it rests: one step for every `D` replies nothing fed it. */
function simCatch(c, t, D, rest, matrix = false) {
    if (!c || t <= c.last || rest === null || rest === undefined) return;
    for (let guard = 0; c.v !== rest && guard < 40; guard++) {
        // decay is quicker than growth for a feeling far from where it rests, or near the top
        const thr = matrix && (Math.abs(c.v - rest) >= 8 || c.v >= 18) ? Math.max(1, D - 1) : D;
        if (t - c.last < thr) break;
        c.v += c.v < rest ? 1 : -1;
        c.last += thr;
    }
}

function simBaseOf(temper) {
    const base = { T: 1, F: 1, D: 1, Y: 1 };
    for (const t of String(temper || '').split('-')) if (SIM_TEMPER[t]) base[SIM_TEMPER[t]] = 2;
    return base;
}

function simMindNew(name, key, turn) {
    return { key, name, first: turn, seen: turn, seenMsg: null, temperament: null, base: { T: 1, F: 1, D: 1, Y: 1 }, guessedBase: true,
        tf: { T: null, F: null, D: null, Y: null }, iw: { v: 2, last: turn }, feels: [], facets: [], facetLog: [], mask: null, maskSince: null, seenTurns: [] };
}

function simPairNew(m, to, toName, turn, t, guarded) {
    const p = { key: `${m.key}>${to}`, from: m.key, fromName: m.name, to, toName, first: turn, last: turn, ax: {}, gate: 0, E: 'sealed', L: 'sealed',
        filters: { soc: 0, val: 0, comp: 0, rel: 0 }, debts: [], intent: null, mode: t.mode && !(guarded && SIM_ROMANTIC.has(t.mode)) ? t.mode : 'stranger', kin: !!t.kin, guessed: !t.start, events: [] };
    simPairSeed(p, t, turn, guarded);
    return p;
}
/** First values: the reported start (at least 3: nobody feels nothing), or a stranger's indifference. */
function simPairSeed(p, t, turn, guarded) {
    for (const id of SIM_AXES) {
        const raw = t.start ? (t.start[id] ? t.start[id].abs : 3) : (id === 'adiaphora' ? 8 : 3);
        let v = Math.max(3, Math.min(20, Math.round(raw)));
        if (guarded && id === 'eros') v = 0;
        p.ax[id] = { v, s: v, last: turn, streak: 0, dir: 0, log: [] };
    }
    if (t.startGate !== undefined && t.startGate >= 0) p.gate = t.startGate;
    if (t.startFilters) for (const [k, v] of Object.entries(t.startFilters)) if (k in p.filters && Number.isFinite(v)) p.filters[k] = v;
}

function simApplyPair(pairs, m, t, i, e, o) {
    const to = o.keyOf(t.name);
    if (!to || to === m.key) return;
    const key = `${m.key}>${to}`;
    const kinYou = to === SIM_YOU && o.guards.kin.has(m.key);
    const guardedNow = o.guards.minor.has(m.key) || (to !== SIM_YOU && o.guards.minor.has(to)) || kinYou || !!t.kin;
    let p = pairs.get(key);
    if (!p) { p = simPairNew(m, to, t.name, i, t, guardedNow); pairs.set(key, p); }
    else if (t.start && p.guessed) { simPairSeed(p, t, i, guardedNow || p.kin); p.guessed = false; }   // a first guess, set right once
    if (t.kin) p.kin = true;
    const guarded = guardedNow || p.kin;
    p.last = i; p.lastMsg = e.msg.id;
    if (to !== SIM_YOU) p.toName = String(t.name).trim();
    const moved = {};
    for (const id of SIM_AXES) {
        const c = p.ax[id];
        if (guarded && id === 'eros') { c.v = 0; c.s = 0; c.last = i; continue; }
        simCatch(c, i, o.D, c.s, true);
        const x = t.moves && t.moves[id];
        if (!x) continue;
        const want = x.abs !== undefined ? x.abs : c.v + x.d;
        const dir = Math.sign(want - c.v);
        if (!dir) continue;
        const nv = Math.max(1, Math.min(20, c.v + Math.max(-o.cap, Math.min(o.cap, want - c.v))));
        const step = nv - c.v;
        c.v = nv; c.last = i;      // pushing against the top or the floor still feeds it
        // a feeling fed the same way three times running becomes part of who they are to them
        if (c.v !== c.s && Math.sign(c.v - c.s) === dir) {
            if (c.dir === dir) c.streak++; else { c.dir = dir; c.streak = 1; }
            if (c.streak >= 3) { c.s += dir; c.streak = 0; }
        } else { c.streak = 0; c.dir = 0; }
        if (step) { moved[id] = step; c.log.push({ turn: i, d: step }); if (c.log.length > 6) c.log.shift(); }
    }
    const ev = { turn: i, msgId: e.msg.id, at: e.clock, why: t.why || null, moved };
    if (t.gate) {
        const want = t.gate.abs !== undefined ? t.gate.abs : p.gate + t.gate.d;
        const ng = Math.max(0, Math.min(4, p.gate + Math.sign(want - p.gate)));     // one step, and only for an event
        if (ng !== p.gate) { ev.gate = [p.gate, ng]; p.gate = ng; }
    }
    for (const ch of ['E', 'L']) if (t[ch] && t[ch] !== p[ch]) { ev[ch] = t[ch]; p[ch] = t[ch]; }
    if (t.filters) for (const [k, w] of Object.entries(t.filters)) {
        if (!(k in p.filters)) continue;
        const cur = p.filters[k];
        let nv = cur;
        if (w === 'crack') nv = Math.min(3, cur + 1);
        else if (w === 'strain') nv = cur >= 3 ? 3 : Math.max(0, cur - 1);     // open never closes again
        else if (w && Number.isFinite(w.abs)) nv = cur >= 3 ? 3 : cur + Math.sign(w.abs - cur);
        if (nv !== cur) { (ev.filters = ev.filters || {})[k] = [cur, nv]; p.filters[k] = nv; }
    }
    if (t.paid && p.debts.length) { ev.paid = p.debts.map(x => x.text); p.debts = []; }
    else if (t.debt && !t.paid && !p.debts.some(x => simSameFact(x.text, t.debt))) { p.debts.push({ text: t.debt, since: i, at: e.clock }); if (p.debts.length > 3) p.debts.shift(); ev.debt = t.debt; }
    if (t.intent) p.intent = t.intent;
    if (t.mode) {
        let mode = t.mode;
        if (guarded && SIM_ROMANTIC.has(mode)) mode = 'warm';
        if (mode !== p.mode) { ev.mode = [p.mode, mode]; p.mode = mode; }
    } else if (guarded && SIM_ROMANTIC.has(p.mode)) p.mode = 'warm';
    if (ev.why || Object.keys(moved).length || ev.gate || ev.debt || ev.paid || ev.mode || ev.filters) { p.events.push(ev); if (p.events.length > 10) p.events.shift(); }
}

function simApplyMind(minds, pairs, r, i, e, o) {
    const key = o.keyOf(r.name);
    if (!key || key === SIM_YOU) return;
    let m = minds.get(key);
    if (!m) { m = simMindNew(r.name, key, i); minds.set(key, m); }
    m.name = String(r.name).trim(); m.seen = i; m.seenMsg = e.msg.id; m.seenAt = e.clock;
    if (m.seenTurns[m.seenTurns.length - 1] !== i) { m.seenTurns.push(i); if (m.seenTurns.length > 12) m.seenTurns.shift(); }
    if (r.temperament && (m.guessedBase || r.temperament !== m.temperament)) {
        m.temperament = r.temperament; m.base = simBaseOf(r.temperament);
        if (m.guessedBase && m.first === i) for (const ax of 'TFDY') m.tf[ax] = { v: m.base[ax], last: i };
        m.guessedBase = false;
    }
    for (const ax of 'TFDY') {
        if (!m.tf[ax]) m.tf[ax] = { v: m.base[ax], last: i };
        const c = m.tf[ax];
        simCatch(c, i, o.D, m.base[ax]);
        const x = r.tfdy && r.tfdy[ax];
        if (!x) continue;
        const want = x.abs !== undefined ? x.abs : c.v + x.d;
        const dir = Math.sign(want - c.v);
        if (!dir) continue;
        c.v = Math.max(0, Math.min(4, c.v + dir));      // one step at most, by evidence only
        c.last = i;
    }
    simCatch(m.iw, i, o.D, 2);
    // how they show themselves is reported as it is: any report holds it, silence lets it go back to temperate
    if (r.iw !== undefined) { m.iw.v = Math.max(0, Math.min(4, m.iw.v + Math.max(-2, Math.min(2, r.iw - m.iw.v)))); m.iw.last = i; }
    if (r.feel) { m.feels.push({ ...r.feel, level: r.level || 'med', at: r.at ? o.keyOf(r.at) : null, atName: r.at || null, turn: i }); if (m.feels.length > 10) m.feels.shift(); }
    if (r.facets) m.facets = r.facets;
    if (r.facet) { m.facetLog.push({ f: r.facet, turn: i }); if (m.facetLog.length > 8) m.facetLog.shift(); }
    if (r.mask && r.mask !== m.mask) { m.mask = r.mask; m.maskSince = i; }
    for (const t of r.toward || []) simApplyPair(pairs, m, t, i, e, o);
}

function simSameFact(a, b) {
    const n = (s) => String(s || '').toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}\s]+/gu, ' ').split(/\s+/).filter(w => (w.length > 2 || /\d/.test(w)) && !ATLAS_STOP.has(w));
    const A = new Set(n(a)), B = new Set(n(b));
    if (!A.size || !B.size) return String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
    let inter = 0;
    for (const w of A) if (B.has(w)) inter++;
    return inter / Math.min(A.size, B.size) >= 0.75 && inter >= Math.min(2, A.size, B.size);
}

function simLearn(knows, f, i, e, keyOf) {
    const key = keyOf(f.who);
    if (!key || key === SIM_YOU) return;
    let k = knows.get(key);
    if (!k) { k = { key, name: String(f.who).trim(), facts: [] }; knows.set(key, k); }
    const same = k.facts.find(x => simSameFact(x.fact, f.fact));
    if (same) {
        if (f.how) same.how = f.how;
        if (f.from) same.from = f.from;
        if (f.sure) same.sure = f.sure;
        if (f.fact.length > same.fact.length) same.fact = f.fact;
        same.turn = i; same.at = e.clock; same.msgId = e.msg.id;
        return;
    }
    k.facts.push({ fact: f.fact, how: f.how, from: f.from, sure: f.sure, turn: i, first: i, at: e.clock, msgId: e.msg.id });
    if (k.facts.length > 24) { const drop = k.facts.findIndex(x => x.sure !== 'certain'); k.facts.splice(drop >= 0 ? drop : 0, 1); }
}

function simLockParse(s) {
    if (!s) return null;
    const m = String(s).match(/^\s*([TCDK])\s*[:=]\s*(.+)$/i);
    return m ? { kind: m[1].toUpperCase(), arg: m[2].trim().slice(0, 80) } : { kind: 'K', arg: String(s).trim().slice(0, 80) };
}
function simBulletFind(bullets, ref) {
    const s = String(ref || '').trim();
    const id = s.match(/^#?c(\d+)$/i);
    if (id) return bullets.find(b => b.id === 'c' + id[1]) || null;
    return bullets.find(b => b.status === 'live' && simSameFact(b.what, s)) || null;
}
function simLockHeld(b, bullets, nowClock, present) {
    const l = b.lock;
    if (!l) return false;
    if (l.kind === 'T') { const when = hmsParseWhen(l.arg, b.atClock); return when === null || nowClock === null ? true : nowClock < when; }
    if (l.kind === 'C') { const k = lockKey(l.arg), first = k.split(/\s+/)[0]; return !present.some(p => p === k || (first.length >= 3 && p.split(/\s+/)[0] === first)); }
    if (l.kind === 'D') { const dep = simBulletFind(bullets, l.arg); return !(dep && dep.status === 'fired'); }
    return true;      // K: a condition only the story can judge; it fires when the story says it did
}
/** Planted details, in every reply the player saw; a payoff counts only in the line the world remembers. */
function simChekhovFold(rep, nowClock, present) {
    const bullets = [];
    let seq = 0;
    rep.all.forEach((e, ri) => {
        const c = e.d.chekhov;
        if (c) {
            for (const l of c.load || []) {
                if (bullets.some(b => b.status === 'live' && simSameFact(b.what, l.what))) continue;   // already in the chamber
                bullets.push({ id: 'c' + (++seq), what: l.what, w: l.w, lock: simLockParse(l.lock), at: ri, atClock: e.clock, status: 'live', msgId: e.msg.id });
            }
            if (rep.keep.has(e)) {
                for (const ref of c.fired || []) { const b = simBulletFind(bullets, ref); if (b && b.status === 'live') { b.status = 'fired'; b.firedAt = ri; b.firedMsg = e.msg.id; } }
                for (const ref of c.drop || []) { const b = simBulletFind(bullets, ref); if (b && b.status === 'live') { b.status = 'dropped'; b.endAt = ri; } }
            }
        }
        const live = bullets.filter(b => b.status === 'live');
        for (const b of live) if ((b.w === 1 && ri - b.at > 40) || (b.w === 2 && ri - b.at > 80)) { b.status = 'pruned'; b.endAt = ri; }      // a light promise fades
        const still = live.filter(b => b.status === 'live');
        if (still.length > SIM_CHEKHOV_MAX) still.sort((a, b) => (a.w - b.w) || (a.at - b.at)).slice(0, still.length - SIM_CHEKHOV_MAX).forEach(b => { b.status = 'pruned'; b.endAt = ri; });
    });
    const now = rep.all.length - 1;
    for (const b of bullets) {
        b.age = now - b.at;
        b.locked = b.status === 'live' ? simLockHeld(b, bullets, nowClock, present) : false;
        b.ripe = b.status === 'live' && !b.locked && b.age >= 3;
    }
    return bullets;
}

/**
 * The state of every mind, pair, agenda, piece of knowledge and planted detail after the latest reply
 * the world remembers. `excludeId`: the reply being written or read (a swipe, a separate call).
 */
function simFold(chat, st, opt = {}) {
    const sc = simCfg();
    const rep = simReplies(chat, opt.excludeId || null);
    const you = simYouKeys(opt.userName || null);
    const keyOf = simKeyer(partyRoster(st), you);
    const guards = simGuards(chat, st, keyOf);
    const o = { D: sc.decay, cap: sc.maxStep, keyOf, guards };
    const minds = new Map(), pairs = new Map(), knows = new Map(), agendas = new Map();
    // statuses at each reply, for the hooks: asleep, out cold or dead learns nothing; dead, out cold, in a coma,
    // tied up, held or missing keeps still (their agenda does not move)
    const hooks = (() => { try { return npcStCfg().on && npcStCfg().hooks; } catch { return false; } })();
    const stNow = new Map(), stOps = hooks && st && isPlainObject(st.npcStatus) && Array.isArray(st.npcStatus.ops) ? st.npcStatus.ops : [];
    const stOf = (name) => stNow.get(lockKey(name)) || null;
    rep.live.forEach((e, i) => {
        const d = e.d;
        if (hooks) {
            // a knock-out or sleep ends at its time
            if (e.clock != null) for (const [k, p] of [...stNow]) { p.list = p.list.filter(x => !((x.key === 'ko' || x.key === 'asleep') && x.until != null && e.clock >= x.until)); if (!p.list.length) stNow.delete(k); }
            const before = new Map([...stNow].map(([k, p]) => [k, new Set(p.list.map(x => x.key))]));
            for (const r of Array.isArray(d.statuses) ? d.statuses : []) if (r && r.name) {
                let until = null;
                if (r.until && e.clock != null) { const [hh, mm] = String(r.until).split(':').map(Number); until = Math.floor(e.clock / 1440) * 1440 + hh * 60 + mm; if (until < e.clock) until += 1440; }
                if (r.now && r.now.length) stNow.set(lockKey(r.name), { name: r.name, list: r.now.map(key => ({ key, until: key === 'ko' || key === 'asleep' ? until : null })) }); else stNow.delete(lockKey(r.name));
            }
            for (const op of stOps) if (opOnReply(op, e.msg) && op.name) { if (op.now && op.now.length) stNow.set(lockKey(op.name), { name: op.name, list: op.now.map(key => ({ key })) }); else stNow.delete(lockKey(op.name)); }
            // the moment someone loses their memory, what they knew and felt is gone; the moment a name is eaten,
            // everyone else forgets them (their feelings toward that person, and what they knew about them)
            for (const [lk, p] of stNow) {
                const was = before.get(lk), k = p.name ? keyOf(p.name) : null;
                if (!k || k === SIM_YOU) continue;
                const fresh = (key) => p.list.some(x => x.key === key) && !(was && was.has(key));
                if (fresh('amnesia')) { knows.delete(k); for (const pk of [...pairs.keys()]) if (pk.startsWith(k + '>')) pairs.delete(pk); }
                if (fresh('name_eaten')) {
                    for (const pk of [...pairs.keys()]) if (pk.endsWith('>' + k)) pairs.delete(pk);
                    const words = String(p.name).split(/\s+/).filter(w => w.length > 2).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
                    const re = words.length ? new RegExp(`\\b(${words.join('|')})\\b`, 'i') : null;
                    if (re) for (const kn of knows.values()) if (kn.key !== k) kn.facts = kn.facts.filter(f => !re.test(String(f.fact || '')));
                }
            }
        }
        if (Array.isArray(d.minds)) for (const r of d.minds) simApplyMind(minds, pairs, r, i, e, o);
        if (Array.isArray(d.agendas)) for (const a of d.agendas) {
            const k = keyOf(a.name);
            if (!k || k === SIM_YOU) continue;
            const prev = agendas.get(k);
            if (hooks && npcBlocks(stOf(a.name), 'move') && prev) continue;     // frozen where they are
            // what they were doing before: kept only when it really changed
            const moved = prev && (lockKey(prev.where || '') !== lockKey(a.where || '') || lockKey(prev.doing || '') !== lockKey(a.doing || ''));
            agendas.set(k, { ...a, key: k, turn: i, readAt: e.clock, msgId: e.msg.id, was: prev ? (moved ? [{ where: prev.where, doing: prev.doing, turn: prev.turn }, ...(prev.was || [])] : (prev.was || [])).slice(0, 3) : [] });
        }
        if (Array.isArray(d.learned)) for (const f of d.learned) { if (hooks && f && npcBlocks(stOf(f.who), 'learn')) continue; simLearn(knows, f, i, e, keyOf); }
    });
    if (hooks) for (const [k, a] of agendas) { const p = stNow.get(lockKey(a.name || '')); if (p && npcBlocks(p, 'move')) a.frozen = p.list.map(x => NPC_ST[x.key] ? NPC_ST[x.key].label.toLowerCase() : x.key).join(', '); }
    const turn = rep.live.length - 1;
    for (const m of minds.values()) { for (const ax of 'TFDY') simCatch(m.tf[ax], turn, o.D, m.base[ax]); simCatch(m.iw, turn, o.D, 2); }
    for (const p of pairs.values()) for (const id of SIM_AXES) simCatch(p.ax[id], turn, o.D, p.ax[id].s, true);
    const latest = rep.live.length ? rep.live[rep.live.length - 1] : null;
    const present = new Set(), away = new Map();
    if (latest) {
        let gone = new Map();
        try { gone = sceneAway(chat, opt.excludeId || null); } catch { gone = new Map(); }
        const mark = (name) => { const k = keyOf(name); if (!k || k === SIM_YOU) return; const g = gone.get(lockKey(name)); if (g) away.set(k, g); else present.add(k); };
        for (const r of latest.d.minds || []) if (r && r.name) mark(r.name);
        for (const c of latest.d.characters || []) if (c && c.name) mark(c.name);
        for (const k of away.keys()) present.delete(k);
    }
    const lastAll = rep.all.length ? rep.all[rep.all.length - 1] : null;
    const chekhov = simChekhovFold(rep, lastAll ? lastAll.clock : null, [...present]);
    // what the player took out by hand: a planted detail that does not fit, a fact that is wrong
    const edits = isPlainObject(st && st.sim) ? st.sim : {};
    for (const t of Array.isArray(edits.dropped) ? edits.dropped : []) for (const b of chekhov) if (b.status === 'live' && simSameFact(b.what, t)) { b.status = 'dropped'; b.byYou = true; b.ripe = false; b.locked = false; }
    for (const x of Array.isArray(edits.forget) ? edits.forget : []) {
        const k = x && knows.get(keyOf(x.who));
        if (k) k.facts = k.facts.filter(f => !simSameFact(f.fact, x.fact));
    }
    // the people the player starred: they live their own lives off screen, and the story keeps up with them
    const stars = new Map();
    const starsRaw = st && isPlainObject(st.offscreen) && isPlainObject(st.offscreen.stars) ? st.offscreen.stars : {};
    for (const [k0, nm] of Object.entries(starsRaw)) { const k = keyOf(String(nm || k0)) || k0; if (k && k !== SIM_YOU) stars.set(k, String(nm || k0).slice(0, 40)); }
    return { minds, pairs, knows, agendas, chekhov, turn, rep, latest, present, away, keyOf, guards, clock: latest ? latest.clock : null, undone: rep.undone.length, stars };
}

// ── what the fold looks like: for the panel, for the model, under each reply ──

const simAxisCell = (p, id) => (p && p.ax && p.ax[id]) || { v: 0, s: 0, log: [] };
function simGuardedPair(fold, p) { return !!(p.kin || fold.guards.minor.has(p.from) || (p.to !== SIM_YOU && fold.guards.minor.has(p.to)) || (p.to === SIM_YOU && fold.guards.kin.has(p.from))); }
/** Mirrored feelings both high at once: a wall the feeling has to go around. */
function simWalls(p, guarded) {
    const out = [];
    for (const [a, b] of SIM_MIRRORS) {
        if (guarded && (a === 'eros' || b === 'eros')) continue;
        if (simAxisCell(p, a).v >= SIM_WALL && simAxisCell(p, b).v >= SIM_WALL) out.push([a, b]);
    }
    return out;
}
function simWarmth(p) {
    let w = 0, c = 0;
    for (const id of SIM_AXES) { if (SIM_AXIS[id].warm) w += simAxisCell(p, id).v; else c += simAxisCell(p, id).v; }
    return (w - c) / 6;
}
function simMom(c, turn) { return (c.log || []).filter(x => x.turn >= turn - 2).reduce((a, x) => a + x.d, 0); }

function simPairView(fold, p) {
    const guarded = simGuardedPair(fold, p);
    const axes = SIM_AXES.map(id => {
        const c = simAxisCell(p, id);
        const last = (c.log || []).filter(x => x.turn === fold.turn).reduce((a, x) => a + x.d, 0);
        return { id, emoji: SIM_AXIS[id].emoji, label: SIM_AXIS[id].label, greek: id.charAt(0).toUpperCase() + id.slice(1), warm: !!SIM_AXIS[id].warm,
            v: guarded && id === 'eros' ? 0 : c.v, s: guarded && id === 'eros' ? 0 : c.s, d: last || 0, mom: simMom(c, fold.turn), off: guarded && id === 'eros' };
    });
    const rev = p.to !== SIM_YOU ? fold.pairs.get(`${p.to}>${p.from}`) : null;
    const clash = rev ? Math.sign(simWarmth(p)) !== Math.sign(simWarmth(rev)) && Math.abs(simWarmth(p) - simWarmth(rev)) >= 4 : false;
    return {
        key: p.key, to: p.to, toName: p.to === SIM_YOU ? 'you' : p.toName, you: p.to === SIM_YOU, axes,
        walls: simWalls(p, guarded).map(([a, b]) => ({ a, b, text: `${SIM_AXIS[a].emoji} ${SIM_AXIS[a].label} ↔ ${SIM_AXIS[b].emoji} ${SIM_AXIS[b].label}` })),
        gate: { i: p.gate, word: SIM_GATE[p.gate] }, E: p.E, L: p.L,
        filters: Object.entries(p.filters).map(([k, i]) => ({ k, label: SIM_FILTERS[k], i, word: SIM_FILTER_LV[i] })),
        debts: p.debts.map(d => ({ text: d.text, since: fold.turn - d.since })), intent: p.intent, mode: guarded && SIM_ROMANTIC.has(p.mode) ? 'warm' : p.mode,
        guarded, kin: !!p.kin, guessed: !!p.guessed, clash, warmth: Math.round(simWarmth(p) * 10) / 10,
        lastAgo: fold.turn - p.last, moved: p.last === fold.turn,
        events: p.events.slice(-4).reverse().map(e => ({ ago: fold.turn - e.turn, why: e.why, moved: Object.entries(e.moved).map(([id, d]) => `${SIM_AXIS[id].emoji}${d > 0 ? '+' : ''}${d}`).join(' '),
            gate: e.gate ? `${SIM_GATE[e.gate[0]]} → ${SIM_GATE[e.gate[1]]}` : null, debt: e.debt || null, paid: e.paid ? e.paid.join('; ') : null, mode: e.mode ? `${e.mode[0]} → ${e.mode[1]}` : null }))
    };
}

function simAgendaView(a, now, turn) {
    if (!a) return null;
    if (a.frozen && /\bdead\b/i.test(a.frozen)) return null;     // the dead have no plans (REV-6)
    // someone who cannot move (tied up, out cold...) keeps the plan but it waits: no countdown
    const until = a.until && !a.frozen ? hmsParseWhen(a.until, a.readAt) : null;
    const left = until !== null && now !== null ? until - now : null;
    return { where: a.where || null, doing: a.doing || null, why: a.why || null, until: a.until || null, next: a.next || null, left, overdue: left !== null && left < 0, ago: turn - a.turn, frozen: a.frozen || null,
        was: (a.was || []).map(w => ({ where: w.where, doing: w.doing, ago: turn - w.turn })) };
}
function simKnowsView(k, turn) {
    if (!k) return [];
    return [...k.facts].sort((a, b) => b.turn - a.turn).map(f => ({ fact: f.fact, how: f.how, howText: f.how ? SIM_HOW[f.how] : null, from: f.from, sure: f.sure, ago: turn - f.turn }));
}

function simMindView(fold, m) {
    const cur = m.feels.length && m.feels[m.feels.length - 1].turn === m.seen ? m.feels[m.feels.length - 1] : null;
    const LV = { low: 1, med: 2, high: 3 };
    const res = m.feels.filter(f => f !== cur && f.turn >= m.seen - 6).sort((a, b) => (LV[b.level] - LV[a.level]) || (b.turn - a.turn))[0] || null;
    const recent = m.facetLog.slice(-3);
    const stuck = recent.length === 3 && recent.every(x => x.f === recent[0].f) ? recent[0].f : null;
    const atName = (f) => (!f || !f.at ? (f && f.atName) || null : f.at === SIM_YOU ? 'you' : ((fold.minds.get(f.at) || {}).name || f.atName));
    const feel = (f) => (f ? { p: f.p, s: f.s, t: f.t, text: simFeelText(f), word: simFeelWord(f), level: f.level, at: atName(f), icon: f.p ? SIM_EMO[f.p].icon : '💭', color: f.p ? SIM_EMO[f.p].color : null } : null);
    const pairs = [...fold.pairs.values()].filter(p => p.from === m.key).sort((a, b) => ((b.to === SIM_YOU) - (a.to === SIM_YOU)) || (b.last - a.last)).map(p => simPairView(fold, p));
    return {
        key: m.key, name: m.name, present: fold.present.has(m.key), away: fold.away && fold.away.has(m.key) ? { where: fold.away.get(m.key).where || null } : null, ago: fold.turn - m.seen,
        feel: feel(cur), residual: res ? { ...feel(res), ago: m.seen - res.turn } : null,
        tfdy: ['T', 'F', 'D', 'Y'].map(ax => { const v = m.tf[ax] ? m.tf[ax].v : m.base[ax]; return { ax, label: SIM_TFDY[ax], v, base: m.base[ax], word: SIM_TFDY_LV[v] }; }),
        iw: { v: m.iw.v, word: SIM_IW[m.iw.v] }, temperament: m.temperament, guessedBase: m.guessedBase,
        facets: m.facets, facet: recent.length ? recent[recent.length - 1].f : null, stuck,
        mask: m.mask, maskFor: m.mask && m.maskSince !== null ? fold.turn - m.maskSince : null,
        pairs, agenda: simAgendaView(fold.agendas.get(m.key), fold.clock, fold.turn), knows: simKnowsView(fold.knows.get(m.key), fold.turn),
        minor: fold.guards.minor.has(m.key)
    };
}

function simChekhovView(fold) {
    const v = (b) => ({ id: b.id, what: b.what, w: b.w, age: b.age, ripe: !!b.ripe, locked: !!b.locked, lock: b.lock ? `${b.lock.kind}:${b.lock.arg}` : null, lockText: simLockText(b.lock), status: b.status });
    const live = fold.chekhov.filter(b => b.status === 'live');
    return {
        chamber: live.filter(b => !b.locked).sort((a, b) => (b.ripe - a.ripe) || (b.w - a.w) || (a.at - b.at)).map(v),
        locked: live.filter(b => b.locked).map(v),
        fired: fold.chekhov.filter(b => b.status === 'fired').sort((a, b) => b.firedAt - a.firedAt).slice(0, 8).map(b => ({ ...v(b), ago: fold.rep.all.length - 1 - b.firedAt })),
        gone: fold.chekhov.filter(b => b.status === 'dropped' || b.status === 'pruned').length,
        byYou: fold.chekhov.filter(b => b.byYou).map(b => b.what)
    };
}
function simLockText(l) {
    if (!l) return null;
    if (l.kind === 'T') return `not before ${l.arg}`;
    if (l.kind === 'C') return `when ${l.arg} is there`;
    if (l.kind === 'D') return `after ${l.arg}`;
    return `when ${l.arg}`;
}

// a person's history: what the Chronicle holds about them (meetings, standings, bonds, moments, milestones, your notes),
// and what moved between them and the others (Minds' pair events, with why). Built on demand, cached per chat and version.
const npcHistCache = new Map();
function npcHistoryOf(chat, st, userName, fold, chatId = null) {
    let list = null;
    const ver = (() => { try { return chronVersion(chat, st); } catch { return null; } })();
    const c = chatId ? npcHistCache.get(chatId) : null;
    if (c && ver && c.ver === ver && c.turn === (fold ? fold.turn : null)) return c.map;
    try { list = chronicleBuild(chat, st, userName); } catch { list = []; }
    const map = new Map();
    const bucket = (name) => { const k = lockKey(name); if (!k) return null; if (!map.has(k)) map.set(k, { name, life: [], between: [] }); return map.get(k); };
    for (const e of list || []) {
        if (!['bond', 'moment', 'milestone', 'note'].includes(e.kind) || !Array.isArray(e.who) || !e.who.length) continue;
        for (const n of e.who.slice(0, 4)) { const b = bucket(n); if (b && !b.life.some(x => x.id === e.id)) b.life.push({ id: e.id, kind: e.kind, text: e.text, when: e.when || '' }); }
    }
    if (fold && fold.pairs) for (const p of fold.pairs.values()) {
        for (const ev of (p.events || []).slice(-6)) {
            const mv = Object.entries(ev.moved || {}).map(([a, d]) => `${SIM_AXIS[a] ? SIM_AXIS[a].label.toLowerCase() : a} ${d > 0 ? '+' : ''}${d}`).join(', ');
            if (!mv && !ev.why && !ev.mode && !ev.gate) continue;
            const toN = p.to === SIM_YOU ? 'you' : (p.toName || p.to);
            const detail = [mv, ev.mode ? `now ${ev.mode[1]}` : '', ev.gate ? `gate ${ev.gate[0]}\u2192${ev.gate[1]}` : ''].filter(Boolean).join('; ');
            const text = `${p.fromName} \u2192 ${toN}${detail ? `: ${detail}` : ''}${ev.why ? ` \u2014 ${ev.why}` : ''}`;
            const ago = fold.turn - ev.turn;
            for (const nm of [p.fromName, p.to === SIM_YOU ? null : (p.toName || null)].filter(Boolean)) { const b = bucket(nm); if (b) b.between.push({ text, ago, turn: ev.turn }); }
        }
    }
    for (const b of map.values()) { b.life = b.life.slice(-14); b.between = b.between.sort((x, y) => x.turn - y.turn).slice(-10); }
    if (chatId && ver) { npcHistCache.set(chatId, { ver, turn: fold ? fold.turn : null, map }); while (npcHistCache.size > 8) npcHistCache.delete(npcHistCache.keys().next().value); }
    return map;
}
/** The panel's part: every mind the story has shown, and the chamber. */
function simPanel(fold) {
    if (!fold) return null;
    const sc = simCfg();
    const people = [...fold.minds.values()].map(m => simMindView(fold, m));
    const extra = new Map();
    for (const [k, a] of fold.agendas) if (!fold.minds.has(k)) extra.set(k, { key: k, name: a.name });
    for (const [k, kn] of fold.knows) if (!fold.minds.has(k) && !extra.has(k)) extra.set(k, { key: k, name: kn.name });
    for (const x of extra.values()) people.push({ key: x.key, name: x.name, present: fold.present.has(x.key), away: fold.away && fold.away.has(x.key) ? { where: fold.away.get(x.key).where || null } : null, pairs: [], tfdy: null, feel: null,
        agenda: simAgendaView(fold.agendas.get(x.key), fold.clock, fold.turn), knows: simKnowsView(fold.knows.get(x.key), fold.turn), minor: fold.guards.minor.has(x.key) });
    people.sort((a, b) => (b.present - a.present) || ((a.ago ?? 1e9) - (b.ago ?? 1e9)) || a.name.localeCompare(b.name));
    const offscreen = fold.stars ? [...fold.stars.entries()].map(([k, nm]) => ({ key: k, name: nm, present: fold.present.has(k), agenda: simAgendaView(fold.agendas.get(k), fold.clock, fold.turn) })) : [];
    return { cfg: { on: sc.on, matrix: sc.matrix, pairs: sc.pairs, agendas: sc.agendas, knowledge: sc.knowledge, chekhov: sc.chekhov },
        people, chekhov: sc.chekhov ? simChekhovView(fold) : null, turn: fold.turn, undone: fold.undone, clock: fold.clock, offscreen };
}

// ── for the model: the state as memory ──

const SIM_STATE_HEAD = '[RPG Companion — minds]';

function simAxesLine(p, fold) {
    const guarded = simGuardedPair(fold, p);
    const shown = [], low = [];
    for (const id of SIM_AXES) {
        if (guarded && id === 'eros') continue;
        const c = simAxisCell(p, id);
        const mom = simMom(c, fold.turn);
        if (c.v >= 6 || mom) shown.push(`${id} ${c.v}${mom > 0 ? '↑' : mom < 0 ? '↓' : ''}${Math.abs(c.v - c.s) >= 3 ? ` (settles ${c.s})` : ''}`);
        else low.push(id);
    }
    return shown.length ? `${shown.join(', ')}${low.length ? `; the rest low` : ''}` : 'all low (3-5)';
}
function simDamLine(p, fold) {
    const bits = [`gate ${SIM_GATE[p.gate]}`, `E ${p.E}`, `L ${p.L}`];
    const fl = Object.entries(p.filters).filter(([, i]) => i > 0).map(([k, i]) => `${SIM_FILTERS[k]} ${SIM_FILTER_LV[i]}`);
    bits.push(fl.length ? `filters: ${fl.join(', ')}, the rest holding` : 'filters holding');
    const mode = simGuardedPair(fold, p) && SIM_ROMANTIC.has(p.mode) ? 'warm' : p.mode;
    bits.push(`mode ${mode}`);
    if (p.intent) bits.push(`wants: ${p.intent}`);
    if (p.debts.length) bits.push(`unpaid debt: ${p.debts.map(d => d.text).join('; ')}`);
    const w = simWalls(p, simGuardedPair(fold, p));
    if (w.length) bits.push(`WALL ${w.map(([a, b]) => `${a}/${b}`).join(', ')} (both high: it comes out sideways, through another feeling)`);
    if (p.guessed) bits.push('first guess, give "start"');
    return bits.join(' · ');
}

/** Whom the next reply is likely to include: the people in the latest reply, and anyone the newest messages name. */
function simLikely(fold, chat, max = 4) {
    const out = [...fold.present].filter(k => fold.minds.has(k) || fold.agendas.has(k) || fold.knows.has(k));
    const recent = (chat || []).slice(-2).map(m => textOf(m.content)).join('\n').toLowerCase();
    for (const [k, m] of fold.minds) {
        if (out.includes(k)) continue;
        const first = String(m.name).split(/\s+/)[0].toLowerCase();
        if (first.length >= 3 && new RegExp(`\\b${first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(recent)) out.push(k);
    }
    return out.slice(0, max);
}

function simStateText(fold, chat, userName, ctx = null) {
    if (!fold) return '';
    const sc = simCfg();
    const lines = [];
    // how far the people elsewhere are, by the doors of the building the story drew: getting anywhere takes time
    let way = null;
    if (sc.agendas && ctx && ctx.st) { try { way = bldWay(ctx.chatId || null, chat, ctx.st, fold); } catch { way = null; } }
    const likely = simLikely(fold, chat);
    if (sc.on) {
        for (const k of likely) {
            const m = fold.minds.get(k);
            if (!m) continue;
            const v = simMindView(fold, m);
            const bits = [];
            if (v.feel) bits.push(`inside: ${v.feel.text || v.feel.word} (${v.feel.level})${v.feel.at ? ` at ${v.feel.at}` : ''}`);
            if (v.residual) bits.push(`carried over: ${v.residual.word} at ${v.residual.at || 'no one'} (${v.residual.level}, ${v.residual.ago} repl${v.residual.ago === 1 ? 'y' : 'ies'} ago)`);
            bits.push(`TFDY ${v.tfdy.map(x => `${x.ax}${x.v}`).join(' ')}${v.tfdy.some(x => x.v !== x.base) ? ` (rests at ${v.tfdy.map(x => `${x.ax}${x.base}`).join(' ')})` : ''}`);
            bits.push(`shows IW${v.iw.v} ${v.iw.word}`);
            if (v.facets && v.facets.length) bits.push(`facets: ${v.facets.join(', ')}${v.stuck ? ` (${v.stuck} led the last 3 replies)` : ''}`);
            if (v.mask) bits.push(`mask ${v.mask}${v.mask !== 'held' && v.maskFor ? ` for ${v.maskFor} repl${v.maskFor === 1 ? 'y' : 'ies'}` : ''}`);
            lines.push(`• ${m.name}${v.present ? '' : ' (not in the last reply)'} — ${bits.join('; ')}.`);
            for (const p of [...fold.pairs.values()].filter(x => x.from === k).sort((a, b) => ((b.to === SIM_YOU) - (a.to === SIM_YOU)) || (b.last - a.last)).slice(0, sc.pairs === 'all' ? 4 : 1)) {
                if (p.to !== SIM_YOU && sc.pairs !== 'all') continue;
                lines.push(`  → ${p.to === SIM_YOU ? `you (${userName || 'the player'})` : p.toName}: ${simAxesLine(p, fold)}. ${simDamLine(p, fold)}.`);
            }
        }
        const others = [...fold.minds.values()].filter(m => !likely.includes(m.key)).map(m => m.name);
        if (others.length) lines.push(`Known, kept as they are: ${others.slice(0, 24).join(', ')}.`);
    }
    if (sc.agendas || (fold.stars && fold.stars.size)) {
        const starred = (a) => !!(fold.stars && fold.stars.has(a.key));
        const ag = [...fold.agendas.values()].filter(a => !(a.frozen && /\bdead\b/i.test(a.frozen))).sort((a, b) => (starred(b) - starred(a)) || (b.turn - a.turn)).slice(0, 6 + Math.min(4, fold.stars ? fold.stars.size : 0)).map(a => {
            const v = simAgendaView(a, fold.clock, fold.turn);
            const when = v.frozen ? ` (waiting: ${v.frozen})` : v.until ? ` until ${v.until}${v.left !== null ? (v.overdue ? ` (passed ${hmsSpan(-v.left)} ago)` : ` (in ${hmsSpan(v.left)})`) : ''}` : '';
            const far = way ? way.get(a.key) : null;
            return `${starred(a) ? '★ ' : ''}${a.name} — ${[v.where, v.doing].filter(Boolean).join(', ')}${far && far !== 'in this room' ? ` (${far} from you)` : ''}${when}${v.ago >= 3 ? ` [said ${v.ago} replies ago]` : ''}`;
        });
        if (ag.length) lines.push(`Agendas${fold.stars && fold.stars.size ? ' (★ = lives of their own, off screen too)' : ''}: ${ag.join('; ')}.`);
    }
    // what has passed between you and the people likely in this scene, and the milestones of their lives
    if (ctx && ctx.st && (sc.on || sc.agendas)) {
        try {
            const hist = npcHistoryOf(chat, ctx.st, userName, fold, ctx.chatId || null);
            const hl = [];
            for (const k of likely) {
                const nm = (fold.minds.get(k) || fold.agendas.get(k) || {}).name;
                const hx = nm ? hist.get(lockKey(nm)) : null;
                if (!hx || !hx.life.length) continue;
                const pick = hx.life.filter(x => x.kind !== 'note').slice(-3).map(x => `${x.text}${x.when ? ` (${x.when})` : ''}`);
                if (pick.length) hl.push(`${nm}: ${pick.join('; ')}`);
            }
            if (hl.length) lines.push(`History so far: ${hl.slice(0, 4).join(' | ')}.`);
        } catch { /* no history */ }
    }
    if (sc.knowledge) {
        const kn = [];
        for (const k of likely) {
            const facts = simKnowsView(fold.knows.get(k), fold.turn);
            if (!facts.length) continue;
            const pick = [...facts.filter(f => f.sure === 'wrong'), ...facts.filter(f => f.sure !== 'wrong')].slice(0, 4);
            kn.push(`${fold.knows.get(k).name}: ${pick.map(f => `${f.fact} (${[f.how === 'told' && f.from ? `told by ${f.from}` : f.how, f.sure === 'wrong' ? 'a false belief' : f.sure].filter(Boolean).join(', ')})`).join('; ')}`);
        }
        if (kn.length) lines.push(`They know: ${kn.join('. ')}.`);
    }
    if (sc.chekhov) {
        const cv = simChekhovView(fold);
        const pick = [...cv.chamber, ...cv.locked].slice(0, 8).map(b => `${b.id} ${b.what} (w${b.w}, ${b.age} repl${b.age === 1 ? 'y' : 'ies'}${b.locked ? `, locked: ${b.lockText}` : b.ripe ? ', ripe' : ''})`);
        if (pick.length) lines.push(`Planted, not paid off yet: ${pick.join(' · ')}.`);
    }
    if (!lines.length) return '';
    return `${SIM_STATE_HEAD}\nWhat the story has shown so far, kept by the extension (from FrankenSIM). It is memory, not a rule: each character's card and the HUD come first. Inner feelings TFDY run 0-4 (T tenderness, F fury, D dread, Y yearning), IW 0-4 is how warm they show themselves, and feelings toward someone run 0-20.${fold.undone ? ' Replies undone by Return by Death are not remembered by anyone here.' : ''}\n${lines.join('\n')}`;
}

/** With the state not handed back: only who and which pairs are already known, so start values are not asked twice. */
function simKnownLine(fold) {
    if (!fold || !fold.minds.size) return '';
    const pairs = [...fold.pairs.values()].map(p => `${p.fromName}→${p.to === SIM_YOU ? 'you' : p.toName}`);
    return `Minds already known (no "temperament", "facets" or "start" for them): ${[...fold.minds.values()].map(m => m.name).slice(0, 30).join(', ')}${pairs.length ? `; pairs: ${pairs.slice(0, 30).join(', ')}` : ''}.`;
}

// ── for the model: what to report ──

function simRequest(fold, userName) {
    const sc = simCfg();
    const json = [], rules = [];
    const u = userName || 'the player';
    if (sc.on) {
        json.push(`"minds": [{"name": "…", "feel": "primary>secondary>tertiary", "level": "low|med|high", "at": "who it is aimed at", "tfdy": "T+1 D-1, or empty", "iw": 2, "facet": "the facet leading now", "mask": "held|cracking|off", "toward": [{"name": "you${sc.pairs === 'all' ? ', or someone present' : ''}", "moves": "philia+1 misos-1, or empty", "why": "what moved them", "gate": "up|down|same", "E": "open|sealed", "L": "open|sealed", "filters": "soc crack, val strain, or empty", "debt": "a wrong not made good, or null", "paid": false, "intent": "what they want from them", "mode": "${SIM_MODES.join('|')}"}]}]`);
        let r = `"minds" (FrankenSIM's Aether): one entry per named character present, never ${u}, for what goes on inside them by the end of this reply. Report what the story shows; it never decides what they do. "feel" is their emotion named by where it leads, as a Parrott path (love|joy|surprise|anger|sadness|fear > secondary > tertiary); "at" is who it is aimed at. "tfdy": only what this reply changed in their ambient feeling, T tenderness, F fury, D dread, Y yearning, each by 1 at most, and only for something that happened. "iw": how warm they show themselves (0 frostbound, 1 cool, 2 temperate, 3 warm, 4 fervent); 2 unless there is a reason. "facet": the side of them that leads right now; "mask": whether the face they wear holds.`;
        r += ` "toward": how they feel about ${u} ("you")${sc.pairs === 'all' ? ' and about anyone else present they deal with' : ''}. "moves": only the feelings this reply moved, each by ${sc.maxStep} at most: eros desire, ludus play, philia friendship, pragma partnership and reliance, storge belonging, agape selfless care, misos hate, eris strife, echthros enmity, stasis stuck and resisting, adiaphora indifference, phthonos envy. "gate" (dormant, attentive, aware, longing, open) moves one step at most, for an event, never for pressure. "E" and "L": whether the feeling shows in what they do and in what they say. "filters" hold the feeling back, soc (what others would think), val (their own values), comp (whether they fit), rel (ties they already have): "crack" loosens one, "strain" tightens it. "debt": a wrong done to them and not made good; it stays until "paid": true.`;
        r += ` Someone the minds state does not list yet also gets "temperament" (sanguine|choleric|melancholic|phlegmatic) and "facets" (5-7 words), from their card; a pair it does not list gets "start": all twelve feelings, 3-20, as their card and history put them. A minor, or family, never gets eros or a romantic mode.`;
        rules.push(r);
    }
    const starList = fold.stars ? [...fold.stars.entries()] : [];
    if (sc.agendas || starList.length) {
        json.push('"agendas": [{"name": "…", "where": "place", "doing": "what", "why": "why", "until": "HH:MM, or the event that ends it", "next": "what they mean to do after, or null"}]');
        if (sc.agendas) rules.push(`"agendas": what named characters who matter now are doing, here or elsewhere: the people present say what they were doing before this scene and whether they still mean to go back to it; the absent go on with their own lives. Nobody jumps between places: to get somewhere they travel, and the HUD clock has to allow it. Only who changed or is new, up to 8; [] when nothing changed.`);
        if (starList.length) {
            // starred people never just wait for the player: when what they were doing is over, or nothing was said for a while, ask
            const due = [];
            for (const [k, nm] of starList) {
                if (fold.present.has(k)) continue;
                const v = simAgendaView(fold.agendas.get(k), fold.clock, fold.turn);
                if (!v) due.push(`${nm} (nothing said yet)`);
                else if (v.overdue) due.push(`${nm} (${v.doing || 'what they were doing'} ended ${hmsSpan(-v.left)} ago)`);
                else if (v.ago >= 6) due.push(`${nm} (no word for ${v.ago} replies)`);
            }
            rules.push(`Lives of their own (starred by the player): ${starList.map(x => x[1]).join(', ')} live their own lives out of ${u}'s sight, by their card and the HUD clock: work, training, errands, friends, rivals, meals, sleep and their own plans, moving through the day. They never stand still waiting for ${u}, and what they did can come up later.${due.length ? ` This reply, give an "agendas" line for: ${due.slice(0, 4).join('; ')}.` : ''}`);
        }
    }
    if (sc.knowledge) {
        json.push('"learned": [{"who": "…", "fact": "one line", "how": "saw|heard|told|evidence|message|common|gossip|guessed", "from": "who told them, or null", "sure": "certain|partly|unsure|wrong"}]');
        rules.push(`"learned": what a named character newly found out in this reply that matters (about ${u}, a secret, an event) and how it reached them. Nobody knows what never reached them: no sight, word, evidence or message, no knowledge. "wrong" is a false belief they now hold. [] when nobody learned anything new.`);
    }
    if (sc.chekhov) {
        json.push('"chekhov": {"load": [{"what": "a detail this reply planted that should pay off later", "w": 1, "lock": "null, or T:HH:MM, C:name, D:id, K:condition"}], "fired": ["ids paid off in this reply"], "drop": ["ids that no longer fit"]}');
        rules.push(`"chekhov" (Chekhov's gun): "load" a detail the story just planted and has not paid off — a promise, not a description — with "w" 1-3 for how much it matters and a "lock" when it can only pay off later (T: not before a time, C: when someone is there, D: after another id, K: a condition). Never load what is already planted. "fired": ids this reply paid off; "drop": ids that no longer fit. The story decides; most replies fire nothing.`);
    }
    return json.length ? { json: json.join(',\n '), rules: rules.join('\n') } : null;
}

/** The player's own corrections: a planted detail taken out, a fact someone should not know. Kept per chat. */
async function simEdit(chatId, p) {
    const st = await getChatState(chatId);
    if (!isPlainObject(st.sim)) st.sim = {};
    const e = st.sim;
    const text = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
    if (p.op === 'drop') { const t = text(p.what, 160); if (!t) return; e.dropped = [...(e.dropped || []).filter(x => !simSameFact(x, t)), t].slice(-60); }
    else if (p.op === 'undrop') { const t = text(p.what, 160); e.dropped = (e.dropped || []).filter(x => !simSameFact(x, t)); }
    else if (p.op === 'forget') { const who = text(p.who, 60), f = text(p.fact, 200); if (!who || !f) return; e.forget = [...(e.forget || []), { who, fact: f }].slice(-120); }
    else if (p.op === 'reset') { e.dropped = []; e.forget = []; }
    else return;
    await saveChatState(chatId, st);
}

/**
 * What a reply's block adds for Minds, ready to store with the reply. A reply with no block keeps what its
 * swipe already holds. Paid-off ids are resolved to what they were, for the panel under the reply.
 */
function simStoreKeys(comp, prev, chat, st, msgId) {
    const out = {
        minds: Array.isArray(comp.minds) ? comp.minds : (prev.minds || null),
        agendas: Array.isArray(comp.agendas) ? comp.agendas : (prev.agendas || null),
        learned: Array.isArray(comp.learned) ? comp.learned : (prev.learned || null),
        chekhov: comp.chekhov || prev.chekhov || null,
        gates: Array.isArray(comp.gates) ? comp.gates : (prev.gates || null),
        study: comp.study || prev.study || null,
        profiles: Array.isArray(comp.profiles) ? comp.profiles : (prev.profiles || null)
    };
    if (comp.chekhov && comp.chekhov.fired.length && Array.isArray(chat)) {
        try {
            const idx = chat.findIndex(m => m.id === msgId);
            const f = simFold(idx >= 0 ? chat.slice(0, idx) : chat, st, {});
            out.chekhov = { ...comp.chekhov, firedText: comp.chekhov.fired.map(r => { const b = simBulletFind(f.chekhov, r); return b ? b.what : r; }) };
        } catch { /* the ids stay as they are */ }
    }
    return out;
}

// ── under each reply: what this reply's block said ──

function simStatesHtml(d, colourOf, esc = escapeHtml) {
    const out = { minds: '', scene: '', plot: '' };
    // each move is a small pill: the sign, the feeling's name, green when it is good news and red when it is not;
    // a reading given whole ("=12") gets a short bar out of twenty
    const mv = (m) => Object.entries(m || {}).map(([id, x]) => {
        const ax = SIM_AXIS[id];
        if (!ax) return '';
        if (x.d !== undefined) return `<span class="rs-mv ${(x.d > 0) === !!ax.warm ? 'up' : 'down'}">${ax.emoji}${x.d > 0 ? '+' : '−'}${Math.abs(x.d)} <span class="l">${esc(ax.label)}</span></span>`;
        const n = Math.max(0, Math.min(20, Number(x.abs) || 0));
        return `<span class="rs-mv">${ax.emoji}=${n} <span class="l">${esc(ax.label)}</span><span class="rs-mb" aria-hidden="true"><span class="f" style="width:${n * 5}%"></span></span></span>`;
    }).filter(Boolean).join(' ');
    const minds = Array.isArray(d.minds) ? d.minds : [];
    if (minds.length) {
        out.minds = minds.map(r => {
            const f = r.feel;
            const feel = f ? `<span class="rs-chip"${f.p ? ` style="border-color:${SIM_EMO[f.p].color};box-shadow:inset 0 -2px 0 ${SIM_EMO[f.p].color}"` : ''}>${f.p ? SIM_EMO[f.p].icon + ' ' : ''}${esc(simFeelText(f))}${r.level ? ` · ${esc(r.level)}` : ''}</span>` : '';
            const tf = r.tfdy ? Object.entries(r.tfdy).map(([ax, x]) => (x.d !== undefined ? `${ax}${x.d > 0 ? '+' : '−'}${Math.abs(x.d)}` : `${ax}${x.abs}`)).join(' ') : '';
            const sub = [r.at ? `at ${esc(r.at)}` : null, tf ? `TFDY ${esc(tf)}` : null, r.iw !== undefined ? `shows ${esc(SIM_IW[r.iw])}` : null, r.facet ? `leads with ${esc(r.facet)}` : null, r.mask ? `mask ${esc(r.mask)}` : null].filter(Boolean).join(' · ');
            const tw = (r.toward || []).map(t => {
                const bits = [mv(t.moves), t.gate ? (t.gate.d ? `gate ${t.gate.d > 0 ? '↑' : '↓'}` : `gate ${SIM_GATE[t.gate.abs]}`) : null, t.debt ? `⚠ ${esc(t.debt)}` : null, t.paid ? 'debt paid' : null, t.mode ? esc(t.mode) : null].filter(Boolean).join(' · ');
                return `<span class="rs-sub">→ <b>${esc(t.name)}</b> ${bits}${t.why ? ` <i>${esc(t.why)}</i>` : ''}</span>`;
            }).join('');
            return `<span class="rs-who"><span class="rs-row"><span class="rs-name"${colourOf(r.name)}>${esc(r.name)}</span>${feel}</span>${sub ? `<span class="rs-sub">${sub}</span>` : ''}${tw}</span>`;
        }).join('');
    }
    const ag = Array.isArray(d.agendas) ? d.agendas : [];
    const ln = Array.isArray(d.learned) ? d.learned : [];
    const sc = [];
    if (ag.length) sc.push(`<span class="rs-row"><span class="rs-k">Agendas</span></span><span class="rs-list">${ag.map(a => `<span class="rs-row"><b>${esc(a.name)}</b><span>${esc([a.where, a.doing].filter(Boolean).join(' — '))}${a.until ? ` <span class="rs-chip">⏳ ${esc(a.until)}</span>` : ''}</span></span>`).join('')}</span>`);
    if (ln.length) sc.push(`<span class="rs-row"><span class="rs-k">Learned</span></span><span class="rs-list">${ln.map(f => `<span class="rs-row"><b>${esc(f.who)}</b><span>${esc(f.fact)} <span class="rs-chip${f.sure === 'wrong' ? ' bad' : ''}">${esc([f.how === 'told' && f.from ? `told by ${f.from}` : f.how, f.sure].filter(Boolean).join(', '))}</span></span></span>`).join('')}</span>`);
    out.scene = sc.join('');
    const ck = isPlainObject(d.chekhov) ? d.chekhov : null;
    if (ck && (ck.load.length || ck.fired.length)) {
        const fired = Array.isArray(ck.firedText) && ck.firedText.length === ck.fired.length ? ck.firedText : ck.fired;
        out.plot = `<span class="rs-list">${ck.load.map(l => `<span class="rs-row"><span class="rs-chip on">🔫 planted w${l.w}</span><span>${esc(l.what)}${l.lock ? ` <span class="rs-chip">🔒 ${esc(l.lock)}</span>` : ''}</span></span>`).join('')}${fired.map(f => `<span class="rs-row"><span class="rs-chip done">💥 paid off</span><span>${esc(f)}</span></span>`).join('')}</span>`;
    }
    return out;
}

