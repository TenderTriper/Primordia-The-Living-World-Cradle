// ───────────── floor plans (the room atlas of Ryah | Wireless, done by the extension) ─────────────
// Ryah's preset has the model keep every room of a building on a metre grid: an id, a box [x1,y1,x2,y2] on its floor,
// a height, doors at coordinates on its walls, who stands where, and what stays in it. Here the extension keeps the
// rooms instead (folded over the live replies, so swipes and Return by Death follow), and the model reports only a
// room it has just entered, seen or changed. A bot that prints Ryah's own <state:locations> block is read as it is:
// then the bot owns the plan and nothing is asked. Three ways to show it: the room you are in, a plan of every room
// on a floor with the doors and passages between them, or a cutaway of the floors in 3D.
const PLAN_TIERS = ['off', 'room', 'plan', '3d'];
function planCfg() {
    const c = isPlainObject(hmsCfg().plans) ? hmsCfg().plans : {};
    return { tier: PLAN_TIERS.includes(c.tier) ? c.tier : 'off', ask: c.ask !== false, who: c.who !== false, keep: Math.max(20, Math.min(400, Number(c.keep) || 160)) };
}
const PLAN_DIRS = { N: 'N', S: 'S', E: 'E', W: 'W', UP: 'Up', DOWN: 'Down', U: 'Up', D: 'Down', NE: 'NE', NW: 'NW', SE: 'SE', SW: 'SW', IN: 'In', OUT: 'Out' };
const planId = (v) => String(v ?? '').normalize('NFKC').toLowerCase().replace(/[⠀\s]+/g, '_').replace(/[^\p{L}\p{N}_-]+/gu, '').slice(0, 60);
const planNum = (v) => { if (v === null || v === undefined || String(v).trim() === '') return null; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) && Math.abs(n) < 1e5 ? Math.round(n * 10) / 10 : null; };
const planEmpty = (v) => v === undefined || v === null || /^\s*(∅|none|n\/a|-|—|null)?\s*$/i.test(String(v));
/** "[30,20,45,30]" or [30,20,45,30] → a box with x1 < x2 and y1 < y2, or null. */
function planBox(v) {
    let a = Array.isArray(v) ? v : String(v ?? '').match(/-?\d+(?:\.\d+)?/g);          // "30,20" is two numbers, not a decimal
    if (!a || a.length < 4) return null;
    a = a.slice(0, 4).map(planNum);
    if (a.some(n => n === null)) return null;
    const [x1, x2] = [Math.min(a[0], a[2]), Math.max(a[0], a[2])], [y1, y2] = [Math.min(a[1], a[3]), Math.max(a[1], a[3])];
    if (x2 - x1 < 0.5 || y2 - y1 < 0.5 || x2 - x1 > 2000 || y2 - y1 > 2000) return null;
    return [x1, y1, x2, y2];
}
/** "15x10x4m" → { w: 15, l: 10, h: 4 }. */
function planDim(v) {
    const m = String(v ?? '').replace(/,/g, '.').match(/(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)(?:\s*[x×*]\s*(\d+(?:\.\d+)?))?/i);
    if (!m) return null;
    const w = Number(m[1]), l = Number(m[2]), hh = m[3] ? Number(m[3]) : null;
    return w > 0 && l > 0 && w < 2000 && l < 2000 ? { w, l, h: hh && hh < 500 ? hh : null } : null;
}
/** Doors: "N:cm_bedroom [37,20] | S:hall [0,35]", ["N:hall@37,20"], or [{dir, to, x, y}]. */
function planDoors(v) {
    const out = [];
    const one = (dir, to, x, y) => {
        const d = PLAN_DIRS[String(dir || '').toUpperCase()] || null;
        const t = planId(to);
        if (!t || out.length >= 16) return;
        out.push({ dir: d, to: t, x: planNum(x), y: planNum(y) });
    };
    const list = Array.isArray(v) ? v : String(v ?? '').split(/\s*\|\s*|\s*;\s*|,\s*(?=(?:N|S|E|W|NE|NW|SE|SW|Up|Down|In|Out)\s*:)/i);
    for (const it of list) {
        if (isPlainObject(it)) { one(it.dir || it.side, it.to || it.room || it.id, it.x ?? (Array.isArray(it.at) ? it.at[0] : null), it.y ?? (Array.isArray(it.at) ? it.at[1] : null)); continue; }
        const m = String(it ?? '').match(/^\s*(N|S|E|W|NE|NW|SE|SW|Up|Down|U|D|In|Out)\s*:\s*([^\[@(]+?)\s*(?:[\[@(]\s*(-?\d+(?:[.,]\d+)?)\s*,\s*(-?\d+(?:[.,]\d+)?)(?:\s*,\s*-?\d+)?\s*[\])]?)?\s*$/i);
        if (m) one(m[1], m[2], m[3], m[4]);
    }
    return out;
}
/** People in a room: "Ryan [7,4] | Henry [20,2]", ["Henry@20,2"], or [{name, x, y}]. Coordinates are room-local. */
function planWho(v) {
    const out = [];
    const list = Array.isArray(v) ? v : String(v ?? '').split(/\s*\|\s*|\s*;\s*/);
    for (const it of list) {
        if (out.length >= 24) break;
        if (isPlainObject(it)) { const n = immText(it.name, 40); if (n) out.push({ name: n, x: planNum(it.x), y: planNum(it.y) }); continue; }
        const s = String(it ?? '').trim();
        if (planEmpty(s)) continue;
        const m = s.match(/^(.+?)\s*(?:[\[@(]\s*(-?\d+(?:[.,]\d+)?)\s*,\s*(-?\d+(?:[.,]\d+)?)\s*[\])]?)?\s*$/);
        const n = immText(m ? m[1] : s, 40);
        if (n) out.push({ name: n, x: m ? planNum(m[2]) : null, y: m ? planNum(m[3]) : null });
    }
    return out;
}
// things in a room the model can name and place: furniture, windows on a wall, stairs up or down, pillars, water.
// "bed@1,1,2x1 | window:N@3 | stairs:up@8,2,1x3" (metres from the room's north-west corner), or [{kind, x, y, w, l, side}].
const PLAN_THING_WORDS = [
    ['stairs', /\b(stairs?|staircase|stairwell|steps|ladder|ramp|spiral stair)\b/], ['window', /\b(windows?|skylight|arrow ?slits?|casement)\b/], ['pillar', /\b(pillars?|columns?|posts?|poles?)\b/],
    ['water', /\b(water|pool|pond|fountain|well|river|stream|bath(tub)?|tub|spring|moat|lake|basin|cistern)\b/], ['bed', /\b(beds?|bunks?|cots?|futon|hammock|canopy bed)\b/],
    ['throne', /\bthrones?\b/], ['sofa', /\b(sofa|couch|settee|divan|chaise)\b/], ['bench', /\b(bench(es)?|pews?)\b/], ['desk', /\b(desks?|workbench|lectern|podium)\b/],
    ['table', /\b(tables?)\b/], ['chair', /\b(chairs?|stools?|seats?|armchair)\b/], ['shelf', /\b(shel(f|ves)|bookcases?|bookshel(f|ves)|racks?)\b/],
    ['wardrobe', /\b(wardrobes?|closets?|cabinets?|cupboards?|dressers?|lockers?|armoire)\b/], ['chest', /\b(chests?|trunks?|crates?|boxes|box|barrels?|sacks?)\b/],
    ['counter', /\b(counters?|bar|altar|kitchen island|reception)\b/], ['fireplace', /\b(fireplace|hearth|brazier|stove|oven|forge|furnace|fire pit)\b/],
    ['plant', /\b(plants?|trees?|bush(es)?|flowers?|planters?|potted)\b/], ['rug', /\b(rugs?|carpets?|mats?)\b/], ['statue', /\b(statues?|busts?|idols?|monuments?)\b/],
    ['screen', /\b(screens?|curtains?|partitions?)\b/], ['light', /\b(lights?|lamps?|torch(es)?|chandeliers?|candles?|lanterns?|sconces?)\b/],
    ['grave', /\b(graves?|coffins?|tombs?|sarcophag(us|i))\b/], ['cage', /\b(cages?|cell bars|bars)\b/], ['board', /\b(blackboard|whiteboard|chalkboard|notice ?board)\b/],
];
function planThingKind(w) { const t = String(w || '').toLowerCase(); const hit = PLAN_THING_WORDS.find(([, re]) => re.test(t)); return hit ? hit[0] : 'thing'; }
function planThings(v) {
    const out = [];
    const list = Array.isArray(v) ? v : String(v ?? '').split(/\s*\|\s*|\s*;\s*/);
    for (const it of list) {
        if (out.length >= 30) break;
        let label = '', side = null, dir = null, x = null, y = null, w = null, l = null;
        if (isPlainObject(it)) {
            label = immText(it.kind || it.name || it.what || '', 40);
            const sd = PLAN_DIRS[String(it.side || it.wall || '').toUpperCase()];
            if (['N', 'S', 'E', 'W'].includes(sd)) side = sd;
            if (/^(up|down)$/i.test(String(it.dir || it.to || ''))) dir = /^up$/i.test(it.dir || it.to) ? 'Up' : 'Down';
            const dm = planDim(it.size || '');
            x = planNum(it.x); y = planNum(it.y); w = planNum(it.w) ?? (dm && dm.w); l = planNum(it.l ?? it.h) ?? (dm && dm.l);
        } else {
            const t = String(it ?? '').trim();
            if (planEmpty(t)) continue;
            const m = t.match(/^([^@\[(:]+?)\s*(?::\s*([A-Za-z]+))?\s*(?:[@\[(]\s*(-?\d+(?:\.\d+)?)?\s*(?:,\s*(-?\d+(?:\.\d+)?))?\s*(?:,\s*(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?))?\s*[\])]?)?\s*$/);
            if (!m) continue;
            label = immText(m[1], 40);
            const q = String(m[2] || '').toUpperCase(), sd = PLAN_DIRS[q];
            if (['N', 'S', 'E', 'W'].includes(sd)) side = sd; else if (sd === 'Up' || sd === 'Down') dir = sd;
            x = planNum(m[3]); y = planNum(m[4]); w = planNum(m[5]); l = planNum(m[6]);
        }
        if (!label) continue;
        const kind = planThingKind(label);
        if (kind === 'window' && !side && /\b(north|south|east|west)\b/i.test(label)) side = { north: 'N', south: 'S', east: 'E', west: 'W' }[label.toLowerCase().match(/\b(north|south|east|west)\b/)[1]];
        if (kind === 'stairs' && !dir && /\b(up|down)\b/i.test(label)) dir = /\bup\b/i.test(label) ? 'Up' : 'Down';
        out.push({ kind, label, x, y, w: w > 0 && w < 200 ? w : null, l: l > 0 && l < 200 ? l : null, side, dir });
    }
    return out;
}
/** "has: a big bed, two desks and a window" → things without a spot (the panel sets them along the walls). */
function planThingsFromText(t) {
    const out = [];
    for (const part of String(t || '').split(/\s*(?:,|;|\band\b|\bwith\b)\s*/i)) {
        const k = planThingKind(part);
        if (k === 'thing' || out.length >= 12) continue;
        const n = (part.match(/\b(two|three|four|five|six|2|3|4|5|6)\b/i) || [])[1];
        const count = n ? ({ two: 2, three: 3, four: 4, five: 5, six: 6 }[n.toLowerCase()] || Number(n)) : 1;
        for (let i = 0; i < Math.min(count, 6); i++) out.push({ kind: k, label: part.trim().slice(0, 40), x: null, y: null, w: null, l: null, side: null, dir: null });
    }
    return out;
}
/** a room's size as the lorebook writes it: "15 x 10 m", "15m by 10m", "(15x10x4m)". */
function planDimFromText(t) {
    const m = String(t || '').replace(/,(?=\d)/g, '.').match(/(\d+(?:\.\d+)?)\s*(?:m|metres?|meters?)?\s*(?:x|×|by)\s*(\d+(?:\.\d+)?)\s*(?:m\b|metres?|meters?)(?:\s*(?:x|×|by)\s*(\d+(?:\.\d+)?)\s*(?:m\b|metres?|meters?))?|\((\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)(?:\s*[x×]\s*(\d+(?:\.\d+)?))?\s*m\)/i);
    if (!m) return null;
    const w = Number(m[1] || m[4]), l = Number(m[2] || m[5]), hh = m[3] || m[6] ? Number(m[3] || m[6]) : null;
    return w > 0 && l > 0 && w < 500 && l < 500 ? { w, l, h: hh && hh < 100 ? hh : null } : null;
}
/** which floor a HUD place path names: "(Second Floor)" → 2, "Ground Floor" → 0, "Basement" → -1. */
function planFloorHint(path) {
    const W = { ground: 0, first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, top: null };
    for (const seg of [...(path || [])].reverse()) {
        const t = String(seg || '').toLowerCase();
        if (/\b(basement|cellar|crypt|dungeon|sub-?level|underground)\b/.test(t)) return -1;
        let m = t.match(/\b(ground|first|second|third|fourth|fifth|sixth)\s+floor\b/);
        if (m) return W[m[1]];
        m = t.match(/\b(?:floor|level|storey|story)\s*(-?\d{1,2})\b|\b(\d{1,2})(?:st|nd|rd|th)\s+floor\b/);
        if (m) return Number(m[1] ?? m[2]);
    }
    return null;
}
/** what the lorebook says about this room and its building, for the model drawing it (and its size, which wins). */
function planLoreFor(chatId, hud) {
    try {
        const at = chatId ? atlasFor(chatId) : null;
        if (!at || !hud || !hud.location) return null;
        const here = atlasLocate(at, hud.location);
        if (!here) return null;
        const brief = atlasRoomBrief(at, here);
        const n = at.nodes.get(here.id);
        const dim = n ? planDimFromText(`${n.walls || ''} ${n.summary || ''}`) : null;
        // the floors the book names in this building: the nearest place around you whose rooms are given by floor
        const floors = new Map();
        for (let b = n, i = 0; b && i < 4 && !floors.size; b = at.nodes.get(b.parent), i++) for (const id of b.children) {
            const m = at.nodes.get(id), q = m && m.parent === b.id ? String(m.level || '') : '';
            if (!/floor|level|basement|cellar|attic/i.test(q)) continue;
            const z = planFloorHint([q]);
            if (z !== null && !floors.has(z)) floors.set(z, q.slice(0, 30));
        }
        return { brief: brief ? (brief.length > 900 ? brief.slice(0, brief.lastIndexOf(' ', 900)) + '\u2026' : brief) : null, dim, floors: [...floors.entries()].sort((a, c) => a[0] - c[0]).slice(0, 8), name: n ? n.name : null };
    } catch { return null; }
}
/** One room, from the model's note or Ryah's block; null when it cannot be placed or named. */
function planRoom(r, dflt = {}) {
    if (!isPlainObject(r)) return null;
    const id = planId(r.id || r.name);
    const name = immText(r.name || r.id, 60);
    if (!id || !name) return null;
    const box = planBox(r.box || r.bbox);
    const dim = planDim(r.dim || r.size);
    let z = planNum(r.floor ?? r.z ?? r.level);
    const g = String(r.grid ?? '').match(/-?\d+(?:\.\d+)?/g);
    if (z === null && g && g.length >= 3) z = planNum(g[2]);
    const room = { id, name, map: planId(r.map || r.map_id || dflt.map) || null, z: z === null ? (dflt.z ?? 0) : Math.round(z),
        box, h: planNum(r.h ?? r.height) ?? (dim && dim.h) ?? null, w: box ? box[2] - box[0] : dim ? dim.w : null, l: box ? box[3] - box[1] : dim ? dim.l : null,
        doors: (r.doors ?? r.exits) == null ? null : planDoors(r.doors ?? r.exits), who: (r.who ?? r.occupants) == null ? null : planWho(r.who ?? r.occupants), has: planEmpty(r.has || r.features) ? null : immText(r.has || r.features, 300),
        things: (r.things ?? r.objects ?? r.furniture) == null ? null : planThings(r.things ?? r.objects ?? r.furniture) };
    if ((!room.things || !room.things.length) && room.has) { const tt = planThingsFromText(room.has); if (tt.length) room.things = tt; }
    if (!room.h && box) room.h = 4;
    return room;
}
/** The model's "plan" note. */
function planNormalize(p) {
    if (!isPlainObject(p)) return null;
    const out = { map: planId(p.map) || null, mapName: immText(p.mapName || p.building || (typeof p.map === 'string' && /\s/.test(p.map) ? p.map : ''), 60) || null,
        z: planNum(p.floor ?? p.z), floorName: immText(p.floorName || '', 40) || null, here: planId(p.here) || null, rooms: [], exit: null };
    if (!out.map && out.mapName) out.map = planId(out.mapName);
    const rs = Array.isArray(p.rooms) ? p.rooms : isPlainObject(p.room) ? [p.room] : [];
    for (const r of rs.slice(0, 40)) { const x = planRoom(r, { map: out.map, z: out.z }); if (x) out.rooms.push(x); }
    if (p.exit) { const d = planDoors([String(p.exit).replace(/^\s*(?!N|S|E|W)/i, 'Out:')])[0]; if (d) out.exit = d; }
    return out.rooms.length || out.here || out.map ? out : null;
}
/** Ryah's own block, as a bot or preset prints it (inside an HTML comment, with braille spaces): bot-owned. */
function planReadXml(text) {
    const t = String(text || '');
    const i = t.indexOf('<state:locations>');
    if (i < 0) return null;
    const j = t.indexOf('</state:locations>', i);
    const body = t.slice(i, j > i ? j : undefined).replace(/⠀/g, ' ');
    const tag = (s, name) => { const m = s.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`, 'i')); return m ? m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim() : null; };
    const out = { maps: [], rooms: [], active: { map: planId(tag(body, 'active_map_id')) || null, z: planNum(tag(body, 'active_level')) } };
    const idx = tag(body, 'map_index') || '';
    for (const mm of idx.split(/<\/?map>/i)) {
        const id = planId(tag(mm, 'id'));
        if (!id) continue;
        const levels = [...mm.matchAll(/<level>\s*<z>\s*(-?\d+)\s*<\/z>\s*<name>([^<]*)<\/name>\s*<\/level>/gi)].map(m => ({ z: Number(m[1]), name: immText(m[2], 40) }));
        const ex = tag(mm, 'main_exit');
        const em = ex ? ex.match(/^\s*([^\[\s]+)\s*\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/) : null;
        out.maps.push({ id, name: immText(tag(mm, 'name') || id, 60), levels, exit: em ? { room: planId(em[1]), x: planNum(em[2]), y: planNum(em[3]) } : null });
    }
    for (const kind of ['loc_rend', 'loc_load']) for (const m of body.matchAll(new RegExp(`<${kind}>([\\s\\S]*?)</${kind}>`, 'gi'))) {
        const s = m[1];
        const r = planRoom({ id: tag(s, 'id'), name: tag(s, 'name'), map: tag(s, 'map_id'), dim: tag(s, 'dim'), bbox: tag(s, 'bbox'), grid: tag(s, 'grid'),
            exits: tag(s, 'exits'), occupants: tag(s, 'occupants'), features: tag(s, 'features') });
        if (r) { r.entered = kind === 'loc_rend'; out.rooms.push(r); }
        if (out.rooms.length >= 400) break;
    }
    return out.rooms.length || out.maps.length ? out : null;
}
/**
 * The plan as it stands, over the live replies: every map, every room, where you are. Then the world's layout from Edit layout (the
 * Map bank, C4) and this chat's room moves (st.moves, C3), in that order, before the HUD's place is matched to a room. This chat's
 * state `st` comes from the caller (null: no moves).
 */
function planFold(chatId, chat, st = null) {
    const P = { maps: new Map(), rooms: new Map(), here: null, owner: null, at: 0, seenId: new Map(), edited: false };
    let live = [];
    try { live = simReplies(chat || []).live; } catch { return P; }
    const keyOf = (r) => `${r.map || '_'}|${r.id}`;
    const mapOf = (id, name) => { const k = id || '_'; if (!P.maps.has(k)) P.maps.set(k, { id: k, name: name || (id ? id.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : 'This place'), levels: new Map(), exit: null }); const m = P.maps.get(k); if (name && (m.name === k || !m.name)) m.name = name; return m; };
    let n = 0;
    for (const e of live) {
        n++;
        let x = null;
        try { x = planReadXml(textOf(e.msg.content)); } catch { x = null; }
        if (x) {
            P.owner = 'bot';
            for (const m of x.maps) { const mm = mapOf(m.id, m.name); for (const l of m.levels) mm.levels.set(l.z, l.name); if (m.exit) mm.exit = m.exit; }
            // the bot's block is the whole plan: what it no longer lists is gone
            P.rooms = new Map();
            for (const r of x.rooms) { mapOf(r.map); P.rooms.set(keyOf(r), { ...r, at: n, seen: n }); if (!P.seenId.has(keyOf(r))) P.seenId.set(keyOf(r), e.msg && e.msg.id); }
            const act = x.rooms.find(r => r.entered && r.who.some(w => /^(you|\{\{user\}\})$/i.test(w.name))) || null;
            P.here = act ? keyOf(act) : (x.active.map ? null : P.here);
            if (x.active.map) P.active = { map: x.active.map, z: x.active.z };
            continue;
        }
        const d = e.d && isPlainObject(e.d.plan) ? e.d.plan : null;
        if (!d) continue;
        const mm = mapOf(d.map, d.mapName);
        if (d.z !== null && d.z !== undefined && d.floorName) mm.levels.set(d.z, d.floorName);
        if (d.exit) mm.exit = { room: d.exit.to, x: d.exit.x, y: d.exit.y };
        for (const r of d.rooms || []) {
            const k = keyOf({ ...r, map: r.map || d.map || null });
            const old = P.rooms.get(k);
            // what the note leaves out stays as it was; an empty "who" means the room emptied
            const merged = { ...(old || {}), ...Object.fromEntries(Object.entries(r).filter(([, v]) => v !== null && v !== undefined)), map: r.map || d.map || (old && old.map) || null, at: n, seen: (old && old.seen) || n };
            if (r.who !== null && r.who !== undefined) { merged.whoAt = n; merged.whoFrom = 'plan'; }
            if (old && old.entered) merged.entered = true;
            mapOf(merged.map);
            P.rooms.set(k, merged);
            if (!P.seenId.has(k)) P.seenId.set(k, e.msg && e.msg.id);
        }
        if (d.here) {
            const hk = [...P.rooms.keys()].find(k => k.endsWith(`|${d.here}`) && (!d.map || k.startsWith(`${d.map}|`))) || null;
            if (hk) { P.here = hk; P.hereAt = n; const r = P.rooms.get(hk); r.entered = true; }
        }
        P.owner = P.owner || 'story';
    }
    planLayout(P, chatId, live, mapOf, keyOf);
    planMoves(P, chat, st);
    // the room map's own spots and furniture, when it is on and draws the same room: who stands where, every reply, for free
    for (let i = live.length - 1; i >= Math.max(0, live.length - 3); i--) {
        const d = live[i].d;
        if (!d || !isPlainObject(d.room) || !Array.isArray(d.pos) || !d.pos.length || !d.room.name) continue;
        let best = null, bs = 0;
        for (const [k, r] of P.rooms) { let sc = 0; try { sc = planNameSim(r, d.room.name, atlasSim); } catch { sc = 0; } if (sc > bs) { bs = sc; best = k; } }
        if (best && bs >= 0.8) {
            const r = P.rooms.get(best), W = r.box ? r.box[2] - r.box[0] : r.w, L = r.box ? r.box[3] - r.box[1] : r.l;
            if (W > 0 && L > 0 && d.room.w > 0 && d.room.h > 0) {
                const sx = W / d.room.w, sy = L / d.room.h;
                if (i + 1 >= (r.whoAt || 0)) { r.who = d.pos.slice(0, 24).map(p => ({ name: p.side === 'you' ? 'You' : p.name, x: Math.round((p.x + 0.5) * sx * 10) / 10, y: Math.round((p.y + 0.5) * sy * 10) / 10 })); r.whoFrom = 'room map'; }
                if ((!r.things || !r.things.length) && Array.isArray(d.room.features) && d.room.features.length)
                    r.things = d.room.features.slice(0, 16).map(f => ({ kind: planThingKind(f.name), label: String(f.name || '').slice(0, 40), x: Math.round(f.x * sx * 10) / 10, y: Math.round(f.y * sy * 10) / 10, w: Math.round((f.w || 1) * sx * 10) / 10, l: Math.round((f.h || 1) * sy * 10) / 10, side: null, dir: null }));
            }
        }
        break;
    }
    // where you are by the HUD, when the plan did not say: the room whose name the ◆ line ends with
    const last = live.length ? live[live.length - 1] : null;
    const place = last && last.hud && Array.isArray(last.hud.location) && last.hud.location.length ? String(last.hud.location[last.hud.location.length - 1]) : '';
    if (place) {
        const sim = (a, b) => { try { return atlasSim(a, b); } catch { return String(a).toLowerCase() === String(b).toLowerCase() ? 1 : 0; } };
        // every part of the place path, deepest first, and the floor it names ("(Second Floor)") breaks ties
        const path = last.hud.location.map(String);
        const zHint = planFloorHint(path);
        P.zHint = zHint;
        let best = null, bs = 0;
        for (let pi = path.length - 1; pi >= 0 && !best; pi--) {
            if (/^\(.*\)$/.test(path[pi].trim())) continue;
            for (const [k, r] of P.rooms) { const s0 = planNameSim(r, path[pi], sim); const s = s0 + (zHint !== null && r.z === zHint ? 0.05 : 0); if (s0 >= 0.8 && s > bs) { bs = s; best = k; } }
            if (best && pi < path.length - 1 && P.here && P.rooms.has(P.here) && planNameSim(P.rooms.get(P.here), path[path.length - 1], sim) < 0.8) { /* the deepest part is new: not this room */ best = null; bs = 0; break; }
        }
        const hereOk = P.here && P.rooms.has(P.here) && path.some(sg => planNameSim(P.rooms.get(P.here), sg, sim) >= 0.8) && (zHint === null || P.rooms.get(P.here).z === zHint);
        const deepest = [...path].reverse().find(sg => !/^\(.*\)$/.test(sg.trim())) || '';
        if (best && bs >= 0.8 && !hereOk) { P.here = best; P.rooms.get(best).entered = true; }
        // the HUD moved on to a place the plan does not have, and the last plan note did not say where: let the old room go
        else if (!best && !hereOk && P.here && (P.hereAt || 0) < live.length && ![...P.maps.values()].some(m => sim(m.name, deepest) >= 0.8)) { P.lost = deepest; P.lastHere = P.here; P.here = null; }
        P.place = place;
    }
    // the lorebook's size for the room you are in wins over a guess (a room drawn from its size, not a box on a floor)
    if (P.here && last && last.hud) {
        const lore = planLoreFor(chatId, last.hud);
        P.lore = lore;
        const r = P.rooms.get(P.here);
        if (r && lore && lore.dim && !r.box && lore.name && (() => { try { return planNameSim(r, lore.name, atlasSim) >= 0.8; } catch { return false; } })()) {
            r.w = lore.dim.w; r.l = lore.dim.l; if (lore.dim.h) r.h = lore.dim.h; r.sizeFrom = 'lorebook';
        }
    }
    // keep it bounded: the oldest rooms you never entered go first
    const cap = planCfg().keep;
    if (P.rooms.size > cap) for (const [k] of [...P.rooms].filter(([k2]) => k2 !== P.here).sort((a, b) => (a[1].entered - b[1].entered) || (a[1].at - b[1].at)).slice(0, P.rooms.size - cap)) P.rooms.delete(k);
    return P;
}
/**
 * C4: the world's layout (Edit layout, kept per world in the Map bank: 080 mapBankPlanGet) over the story's rooms. A field set there
 * wins; doors given replace the room's doors on its four walls (stairs and other ways are kept), windows given replace its windows,
 * and doors are spaced evenly along their wall; a room added there joins the plan. The world is the HUD's root (mapBankWorld).
 */
function planLayout(P, chatId, live, mapOf, keyOf) {
    let hud = null;
    for (let i = live.length - 1; i >= 0 && !hud; i--) if (live[i].hud && Array.isArray(live[i].hud.location) && live[i].hud.location.length) hud = live[i].hud;
    const world = mapBankWorld(hud);
    if (!world) return;
    for (const m of [...P.maps.values()]) {
        const L = mapBankPlanGet(chatId, world, m.id);
        if (!L) continue;
        for (const [id, e] of Object.entries(L)) {
            if (!isPlainObject(e)) continue;
            const k = keyOf({ id, map: m.id === '_' ? null : m.id });
            let r = P.rooms.get(k);
            if (!r) {
                if (!e.added || !e.name || !planBox(e.box)) continue;
                // as new as the latest reply: it is kept like a room the story drew now (the cap trims by age)
                r = { id, name: e.name, map: m.id === '_' ? null : m.id, z: 0, box: null, h: 4, w: null, l: null, doors: [], who: [], has: null, things: [], entered: false, at: live.length, seen: live.length, added: true };
                mapOf(r.map);
                P.rooms.set(k, r);
            }
            // a new name keeps the story's: the HUD and the room map still say that one (planNameSim)
            if (e.name && e.name !== r.name) { if (!r.added && !r.storyName) r.storyName = r.name; r.name = e.name; }
            const box = planBox(e.box);
            if (box) { r.box = box; r.w = box[2] - box[0]; r.l = box[3] - box[1]; }
            if (Number.isInteger(e.z)) r.z = e.z;
            if (planNum(e.h) > 0) r.h = planNum(e.h);
            const wall = (d) => ['N', 'E', 'S', 'W'].includes(d);
            if (Array.isArray(e.doors)) r.doors = (r.doors || []).filter(d => !wall(d.dir)).concat(e.doors.filter(d => isPlainObject(d) && wall(d.dir) && d.to).map(d => ({ dir: d.dir, to: d.to, x: null, y: null })));
            if (Array.isArray(e.windows)) r.things = (r.things || []).filter(t => t.kind !== 'window').concat(e.windows.filter(w => isPlainObject(w) && wall(w.side)).map(w => ({ kind: 'window', label: 'window', x: null, y: null, w: null, l: null, side: w.side, dir: null })));
            // doors sit evenly along their wall of the room as it now stands
            if ((box || Array.isArray(e.doors)) && r.box) {
                const [x1, y1, x2, y2] = r.box, per = {}, seen = {};
                for (const d of r.doors || []) if (wall(d.dir)) per[d.dir] = (per[d.dir] || 0) + 1;
                r.doors = (r.doors || []).map(d => {
                    if (!wall(d.dir)) return d;
                    const i = (seen[d.dir] = (seen[d.dir] || 0) + 1), f = i / (per[d.dir] + 1), q = (v) => Math.round(v * 10) / 10;
                    return { ...d, x: d.dir === 'E' ? x2 : d.dir === 'W' ? x1 : q(x1 + (x2 - x1) * f), y: d.dir === 'S' ? y2 : d.dir === 'N' ? y1 : q(y1 + (y2 - y1) * f) };
                });
            }
            P.edited = true;
        }
    }
}
/** How well a room's name matches a place's: its name now, or the story's name for it when Edit layout renamed it. */
function planNameSim(r, text, sim) { return Math.max(sim(r.name, text), r.storyName ? sim(r.storyName, text) : 0); }
/** C3: this chat's room moves (st.moves, kind 'room', key "<map id>|<room id>"): the room goes to that floor, from this chat's reply on. */
function planMoves(P, chat, st) {
    if (!st) return;
    let now;
    try { now = movesNow(st, storyChain(chat), 'room'); } catch { return; }
    for (const [k, to] of now) {
        const r = P.rooms.get(k);
        if (!r || !Number.isInteger(to) || r.z === to) continue;
        r.moved = { from: r.z, to };
        r.z = to;
    }
}
/** A floor's name: the one the plan gives it, or the plain one. m = a map as planPanel sends it, or the fold's map (its levels). */
function planFloorName(m, z) {
    const named = m && (m.levels instanceof Map ? m.levels.get(z) : (m.floors || []).find(f => f.z === z)?.name);
    return named || (z === 0 ? 'Ground floor' : z < 0 ? `Below ground ${-z}` : `Floor ${z}`);
}
/**
 * C1, the plan's warnings on the Map card (hms.warn.rooms, through 125 warnList): the HUD puts you somewhere the plan has no room for
 * (lost; key: the place's id), or the HUD names a floor and the room you are in is on another (key: "<map id>|<room id>", as its move).
 */
function planWarnRows(ctx) {
    const P = ctx && ctx.hms && ctx.hms.plans;
    if (!P || !Array.isArray(P.rooms)) return [];
    const out = [];
    if (P.lost) { const key = planId(P.lost); if (key) out.push({ key, type: 'lost', name: String(P.lost) }); }
    const here = P.here ? P.rooms.find(r => r.id === P.here.id && r.map === P.here.map) : null;
    if (here && Number.isInteger(P.zHint) && here.z !== P.zHint) {
        const m = P.maps.find(x => x.id === here.map);
        out.push({ key: `${here.map}|${here.id}`, type: 'floor', id: here.id, map: here.map, name: here.name, z: P.zHint, from: here.z, hudFloor: planFloorName(m, P.zHint), planFloor: planFloorName(m, here.z) });
    }
    return out;
}
warnList('rooms', planWarnRows);
/** For the panel. */
function planPanel(chatId, chat, st = null) {
    const c = planCfg();
    const P = planFold(chatId, chat, st);
    if (c.tier === 'off' && P.owner !== 'bot') return null;
    if (!P.rooms.size && !P.place) return null;
    const here = P.here ? P.rooms.get(P.here) : null;
    const maps = [...P.maps.values()].filter(m => [...P.rooms.values()].some(r => (r.map || '_') === m.id)).map(m => {
        const rooms = [...P.rooms.values()].filter(r => (r.map || '_') === m.id);
        const zs = [...new Set(rooms.map(r => r.z))].sort((a, b) => a - b);
        return { id: m.id, name: m.name, exit: m.exit, floors: zs.map(z => ({ z, name: planFloorName(m, z), rooms: rooms.filter(r => r.z === z).length })) };
    });
    let SF = null;
    try { SF = npcStCfg().on ? npcStatusFold(chat, null) : null; } catch { SF = null; }
    const badge = (n) => { const p = SF && SF.people.get(lockKey(n)); return p ? p.list.map(x => NPC_ST[x.key].emoji).join('') : null; };
    // where each room came from (C2): the reply it was first seen in, the lorebook for a size the book gives, you for a room added in Edit layout
    const chain = storyChain(chat);
    const provRoom = (k, r) => r.added ? provOf('you', null, null, null, chain)
        : r.sizeFrom === 'lorebook' ? provOf('lore', null, P.lore && P.lore.name, P.seenId.get(k), chain) : provOf('story', null, null, P.seenId.get(k), chain);
    const rooms = [...P.rooms].map(([k, r]) => ({ id: r.id, map: r.map || '_', name: r.name, z: r.z, box: r.box || null, h: r.h, w: r.w, l: r.l, doors: r.doors || [], who: c.who ? (r.who || []).map(w => ({ ...w, st: badge(w.name) })) : [], has: r.has || null, entered: !!r.entered, at: r.at,
        things: r.things || [], whoFrom: r.whoFrom || null, sizeFrom: r.sizeFrom || null, prov: provRoom(k, r), moved: r.moved || null }));
    const boxes = rooms.some(r => r.box);
    return { tier: c.tier === 'off' ? (boxes ? 'plan' : 'room') : c.tier, owner: P.owner, boxes, maps, rooms, here: here ? { id: here.id, map: here.map || '_', z: here.z, name: here.name } : null, place: P.place || null, active: P.active || null, lost: P.lost || null, zHint: P.zHint ?? null, edited: !!P.edited };
}
/**
 * ask for a room only when you are somewhere the plan does not know yet (or every eighth reply, for the people). Prompt 1 (P2): `json` and
 * `rules` are the side-panel rules, `lines` this reply's facts; not asked now: null, or with `opt.keep` (the plan holds rooms the
 * chat's replies drew, or the chat asked before: option C) the rules alone.
 */
function planRequest(chat, userName, st = null, opt = {}) {
    const c = planCfg();
    if (c.tier === 'off' || !c.ask || !Array.isArray(chat)) return null;
    let P;
    try { P = planFold(chatIdOf(chat), chat, st); } catch { return null; }
    if (P.owner === 'bot') return null;
    const who = c.who ? ', "who": ["Name@x,y"]' : '';
    const things = ', "things": ["bed@1,1,2x1", "window:N@3", "stairs:up@8,2,1x3"]';
    const thingRule = '"things" is what stands in it, each "kind@x,y,WxL" in metres from its north-west corner: bed, table, desk, chair, sofa, bench, shelf, wardrobe, chest, counter, fireplace, board, stairs (stairs:up or stairs:down), window (window:N@x, on that wall), pillar, water, plant, rug, statue, throne, screen, light, grave, cage.';
    const fixed = c.tier === 'room' ? {
        json: `"plan": {"here": "room_id", "rooms": [{"id": "room_id", "name": "Room name", "size": "WxLxH m", "doors": ["N:other_room"]${who}${things}, "has": "what stays in it, a few words"}]}`,
        rules: `"plan": the room ${userName} is in: its size in metres, its doors by side${c.who ? ', who is in it (x,y in metres from its north-west corner)' : ''} and what stays in it. "things": each "kind@x,y,WxL" ${c.who ? 'in metres from that corner' : 'in metres from its north-west corner'}, the kind one of bed, table, desk, chair, sofa, bench, shelf, wardrobe, chest, counter, fireplace, board, stairs:up, stairs:down, window:N@x (on that wall), pillar, water, plant, rug, statue, throne, screen, light, grave, cage.`,
    } : {
        // plan and 3d: the building on a metre grid (no Prompt 1 wording of its own: today's rule, less what is this reply's)
        json: `"plan": {"map": "building_id", "mapName": "Building name", "floor": 0, "floorName": "Ground Floor", "here": "room_id", "rooms": [{"id": "room_id", "name": "Room name", "floor": 0, "box": [x1, y1, x2, y2], "h": 4, "doors": ["N:other_room@x,y"]${who}${things}, "has": "what stays in it, a few words"}]}`,
        rules: `"plan" keeps the building ${userName} is in on a metre grid, one grid per building and floor (x east, y south; the main entrance near the south edge). List a room only when it is first seen or entered, or when its doors, people or contents change. "box" is the room's floor [x1,y1,x2,y2]; rooms on one floor never overlap and a door sits on the wall two rooms share, at its x,y. ${c.who ? '"who" is x,y from the room\u2019s north-west corner. ' : ''}${thingRule}`,
    };
    const keepOnly = () => (opt.keep || P.rooms.size ? { ...fixed, lines: [], asked: false } : null);
    const here = P.here ? P.rooms.get(P.here) : null;
    const replies = chat.filter(m => m && m.role === 'assistant').length;
    const away = !here || (P.place && (() => { try { return atlasSim(here.name, P.place) < 0.8; } catch { return true; } })());
    // a known room costs nothing; every eighth reply asks again, so the people in it do not go stale.
    // and when the people present changed (someone came in or left), unless the room map already places them
    let moved = false;
    if (!away && c.who && here && here.whoFrom !== 'room map') {
        try {
            const lastA = [...chat].reverse().find(m => m && m.role === 'assistant');
            const d0 = lastA ? getSwipeData(lastA) : null;
            const now = new Set((d0 && Array.isArray(d0.characters) ? d0.characters : []).map(x => lockKey(x && x.name || '')).filter(Boolean));
            const was = new Set((here.who || []).map(x => lockKey(x.name)).filter(k => k && !/^(you|me)$/.test(k)));
            if (now.size && ([...now].some(k => !was.has(k)) || [...was].some(k => !now.has(k)))) moved = true;
        } catch { moved = false; }
    }
    if (!away && !moved && replies % 8 !== 0) return opt.keep !== undefined ? keepOnly() : null;
    // the lorebook's own room, so the model draws it as the book has it
    let lore = null;
    try { const hud = (() => { const tl = hmsTimeline(chat); return tl.length ? tl[tl.length - 1].hud : null; })(); lore = away ? planLoreFor(chatIdOf(chat), hud) : null; } catch { lore = null; }
    const loreT = lore ? `${lore.dim ? ` The lorebook gives this room as ${lore.dim.w} x ${lore.dim.l} m${lore.dim.h ? ` x ${lore.dim.h} m` : ''}: use that size.` : ''}${lore.brief ? ` From the lorebook: ${lore.brief}` : ''}` : '';
    const planNow = `"plan": the room is new to the plan or changed${moved ? '; people came or left, so give "who" again' : ''}.${loreT}`;
    if (c.tier === 'room') return { ...fixed, lines: [planNow], asked: true };
    // plan and 3d: the rooms on this floor so far, so the model places a new room beside them
    // somewhere new in the same building: the rooms of the floor the HUD names, else of the room you just left
    const ref = here || (P.lastHere ? P.rooms.get(P.lastHere) : null);
    const map = ref ? ref.map : null;
    const list = (zz) => [...P.rooms.values()].filter(r => r.box && (r.map || null) === map && r.z === zz).sort((a, b) => b.at - a.at).slice(0, 24).map(r => `${r.id} ${r.name} [${r.box.join(',')}]`).join('; ');
    let z = P.zHint ?? (ref ? ref.z : 0);
    let known = list(z);
    if (!known && ref && ref.z !== z) { z = ref.z; known = list(z); }
    const floorsT = lore && lore.floors && lore.floors.length ? ` The lorebook's floors here: ${lore.floors.map(([fz, fn]) => `${fn} = floor ${fz}`).join(', ')}; put each room on its floor, and stairs where the floors meet.` : '';
    return { ...fixed, lines: [`${planNow} ${known ? `Known on this floor: ${known}.` : 'Nothing is known on this floor yet.'}${floorsT}`], asked: true };
}

// ───────────── NPC statuses: who is asleep, out cold, dead, tied up, missing, charmed… ─────────────
// One short badge per person, not a body chart. The model reports a status only when it changes; "fine" ends it. Folded
// over the live replies, so a Return by Death brings the dead back. Hooks: someone asleep, out cold or dead learns nothing
// (Minds), and someone dead, out cold, in a coma, tied up, a prisoner or missing keeps still (their agenda freezes).
// Everyone fine costs nothing before a reply.
// A row is [key, emoji, label, group, say, blocks, regular expression, unlisted]. The first row that reads a phrase wins, so a row's place
// matters: the thirteen unlisted rows (S1-S13) stand after today's last row, so a phrase today's rows read stays on the row that reads it today
// (the regular expressions see the whole phrase, a parenthesised note too). An unlisted row (the eighth item, true: Body & Health 2 S1-S13) is read when the model writes it, set by hand and shown with its
// icon, but is left out of the request's list of words, so the per-turn prompt does not grow (Q5); it reaches the model only through the
// people line and "What that means", while someone has it.
const NPC_STATUS = [
    ['asleep', '😴', 'Asleep', 'body', 'cannot hear normal talk; learns nothing until woken', { learn: 1, act: 1 }, /\b(asleep|sleeping|dozing|napping)\b/],
    ['ko', '😵', 'Knocked out', 'body', 'out cold; learns nothing; wakes at the time given', { learn: 1, act: 1, move: 1 }, /\b(knocked out|k\.?o\.?|unconscious|out cold|passed out|fainted)\b/],
    ['stunned', '💫', 'Stunned', 'body', 'dazed for a moment: cannot act this beat', { act: 1 }, /\b(stunned|dazed|reeling|concussed|seeing stars)\b/],
    ['paralyzed', '🗿', 'Paralysed', 'body', 'cannot move at all (paralysed or turned to stone), but still sees and hears', { act: 1, move: 1 }, /\b(paraly[sz]ed|turned to stone|stone[- ]?cursed|frozen solid|petrified(?! (with|by|of) fear))\b/],
    ['coma', '🏥', 'Coma', 'body', 'does not wake; learns nothing; needs care to live', { learn: 1, act: 1, move: 1 }, /\bcoma(tose)?\b/],
    ['dying', '🩸', 'Bleeding out', 'body', 'dying on a clock: help in time, or death', { act: 1, move: 1 }, /\b(bleeding out|dying|mortally wounded|at death'?s door)\b/],
    ['dead', '💀', 'Dead', 'body', 'dead: does not act, speak, move or learn; only the world’s own power (a rewind, a resurrection) brings them back', { learn: 1, act: 1, move: 1 }, /\b(dead|killed|deceased|slain|died|murdered|beheaded)\b/],
    ['crippled', '🩹', 'Crippled', 'body', 'the hurt part stays hurt: no sprinting on a broken leg', {}, /\b(crippled|lame|broken (arm|leg|hand|foot)|lost (an? )?(arm|leg|hand|eye)|one[- ]armed|one[- ]legged|maimed)\b/],
    ['injured', '🤕', 'Injured', 'body', 'hurt but on their feet: slower, and it shows', {}, /\b(injured|wounded|hurt|battered|bruised|beaten up)\b/],
    ['blinded', '🙈', 'Blinded', 'body', 'cannot see: no reading, aiming or knowing faces by sight', {}, /\b(blind(ed)?|cannot see|can't see|eyes (gouged|burned|bandaged))\b/],
    ['deafened', '🙉', 'Deafened', 'body', 'cannot hear: misses what is said unless they see it', {}, /\b(deaf(ened)?|cannot hear|can't hear|ears ringing)\b/],
    ['silenced', '🤐', 'Silenced', 'body', 'cannot speak, so no spoken spells or calls for help', {}, /\b(silenced|mute(d)?|cannot speak|can't speak|voiceless|tongue (cut|torn))\b/],
    ['burning', '🔥', 'On fire', 'body', 'burning: needs putting out now', { act: 1 }, /\b(on fire|ablaze|in flames|set alight|engulfed in (fire|flames))\b/],
    ['freezing', '🥶', 'Freezing', 'body', 'hypothermic: shivering, slow and clumsy', {}, /\b(freezing|frostbitten|hypothermi[ac]|frozen(?! solid))\b/],
    ['exhausted', '😮‍💨', 'Exhausted', 'body', 'spent: slow, and asleep given the chance', {}, /\b(exhausted|worn out|drained|spent|mana[- ]?burn)\b/],
    ['starving', '🍽️', 'Starving', 'body', 'weak from hunger or thirst', {}, /\b(starving|starved|famished|dehydrated|parched)\b/],
    ['tied', '🪢', 'Tied up', 'free', 'cannot leave, fight or follow their plans until freed', { act: 1, move: 1 }, /\b(tied( up)?|bound(?! (by|to) (an? |the |his |her |their )?(contract|pact|oath|geas|vow|duty|honou?r|law|promise|word))|restrained|gagged|chained|shackled)\b/],
    ['prisoner', '⛓️', 'Prisoner', 'free', 'held: cannot leave or follow their plans', { move: 1 }, /\b(prisoner|captive|captured|imprisoned|jailed|locked up|detained|hostage)\b/],
    ['sealed', '🔒', 'Sealed away', 'free', 'locked in a seal, a crystal or a pocket world: cannot come out or be reached', { act: 1, move: 1 }, /\b(sealed( away| in)?|trapped in (a|the) (seal|crystal|stone|mirror|book))\b/],
    ['confined', '🏠', 'Confined', 'free', 'kept to a room or a house (grounded, house arrest, quarantine, suspended)', { move: 1 }, /\b(grounded|confined|house arrest|quarantin\w*|suspended|in detention|on lockdown)\b/],
    ['expelled', '🚫', 'Expelled', 'free', 'gone from this place: not in class, not on the grounds', { move: 1 }, /\b(expelled|banished|exiled|kicked out|dismissed|fired)\b/],
    ['missing', '❓', 'Missing', 'free', 'nobody knows where; never simply back in the next scene', { move: 1 }, /\b(missing|vanished|disappeared|lost(?! (his|her|their|its|my|your|an?|the|one|both|all) )|abducted|kidnapped|taken)\b/],
    ['unreachable', '📵', 'Unreachable', 'free', 'messages and calls do not reach them', {}, /\b(unreachable|out of (range|reach|signal)|phone (is )?off|no signal|sealed away|cut off)\b/],
    ['hiding', '🫥', 'Hiding', 'free', 'out of sight nearby', {}, /\b(hiding|hidden|in hiding|lying low)\b/],
    ['away', '🧳', 'Away', 'free', 'away from here (travelling, an errand, a mission): not in the scene until they come back', {}, /\b(travell?ing|on the road|on a journey|away on|out of town|abroad|on a trip|on (a|an) (mission|errand|expedition|quest))\b/],
    ['hunted', '🎯', 'Hunted', 'free', 'someone is after them: wanted, hunted or on the run', {}, /\b(hunted|wanted|on the run|fugitive|being chased|pursued|has a bounty)\b/],
    ['disguised', '🎭', 'In disguise', 'free', 'passing as someone else', {}, /\b(disguised|in disguise|undercover|posing as|glamoured)\b/],
    ['sick', '🤢', 'Sick', 'mind', 'sick in bed: weak, feverish', {}, /\b(sick|ill|fever(ish)?|flu|plague|bedridden|infected|sickness|sickly|influenza|grippe|(head |common )cold|caught a cold|pneumonia|bronchitis|consumption|consumptive|phthisis|tuberculosis|typhus|typhoid|dysentery|(bloody|the) flux|measles|small ?pox|the pox|variola|black death|pestilence|leprosy|leprous|scurvy|rabies|hydrophobia|food poisoning|ptomaine|ergotism|spore blight)\b/],
    ['poisoned', '☠️', 'Poisoned', 'mind', 'poisoned: getting worse without a cure', {}, /\b(poisoned|envenomed|venom)\b/],
    ['cursed', '🌑', 'Cursed', 'mind', 'under a curse', {}, /\b(cursed|hexed|curse)\b/],
    ['drunk', '🍺', 'Drunk', 'mind', 'loose-tongued and sloppy; may forget half of it tomorrow', {}, /\b(drunk|tipsy|wasted|intoxicated|hungover)\b/],
    ['drugged', '💊', 'Drugged', 'mind', 'drugged: slow, foggy, suggestible', {}, /\b(drugged|sedated|high|stoned|dosed)\b/],
    ['contracted', '📜', 'Under contract', 'mind', 'bound by a contract, pact or oath: must keep its terms (see their contract in Letters)', {}, /\b(under (a |the )?contract|contracted( spirit)?|bound (by|to) (an? |the |his |her |their )?(contract|pact|oath|geas|vow)|pact[- ]bound|oath[- ]bound|geas)\b/],
    ['panicked', '😱', 'Panicked', 'mind', 'panicking: not thinking straight', {}, /\b(panick?(ed|ing)|hysterical|terrified|broken down|breakdown)\b/],
    ['frightened', '😨', 'Frightened', 'mind', 'afraid of someone or something: keeps away from it', {}, /\b(frightened|afraid|scared|fearful|petrified (with|by|of) fear|cowering)\b/],
    ['furious', '😠', 'Furious', 'mind', 'furious: short words, quick to snap, wants it settled', {}, /\b(furious|enraged|livid|seething|incensed|burning with (rage|anger|fury))\b/],
    ['grieving', '🖤', 'Grieving', 'mind', 'lost someone: grief colours everything they do', {}, /\b(grieving|in mourning|mourning|bereaved|heartbroken)\b/],
    ['withdrawn', '🌧️', 'Withdrawn', 'mind', 'shut in on themselves: says little, avoids people', {}, /\b(depressed|withdrawn|despairing|hopeless|catatonic|shut down)\b/],
    ['berserk', '🤯', 'Berserk', 'mind', 'raging: attacks without telling friend from foe', {}, /\b(berserk|raging|rampag\w*|frenz(y|ied)|lost control)\b/],
    ['controlled', '🌀', 'Controlled', 'mind', 'under someone else’s will: what they do is not their choice', {}, /\b(controlled|mind[- ]controlled|possessed|dominated|puppet(ed)?|enslaved|under (an? )?(illusion|spell|authority))\b/],
    ['charmed', '💗', 'Charmed', 'mind', 'charmed: sees the charmer as a dear friend', {}, /\b(charmed|enthralled|bewitched|infatuated by magic)\b/],
    ['name_eaten', '🌫️', 'Name eaten', 'mind', 'nobody else remembers they exist (only the one who was spared remembers)', {}, /\bname[- ]?(eaten|devoured)|forgotten by (all|everyone)\b/],
    ['amnesia', '🌫️', 'Memory gone', 'mind', 'remembers nobody and nothing of before', {}, /\b(amnesia|amnesiac|memory (gone|lost|wiped|eaten)|lost (his|her|their) memor(y|ies)|memory[- ]eaten)\b/],
    ['blessed', '✨', 'Blessed', 'mind', 'under a blessing or a boon for now', {}, /\b(blessed|buffed|empowered|hasted|under (a |the )?blessing)\b/],
    ['invisible', '👻', 'Invisible', 'mind', 'cannot be seen right now', {}, /\b(invisible|unseen|cloaked by magic|camouflaged)\b/],
    ['transformed', '🐉', 'Transformed', 'mind', 'in another form right now', {}, /\b(transformed|turned into|in (his|her|their|its) (true|dragon|beast|wolf|other) form|shapeshifted|zombified|undead now)\b/],
    ['bleeding', '🩸', 'Bleeding', 'body', 'bleeding but on their feet: weaker by the hour until it is bound; not dying yet', {}, /\b(bleeding|bloodied|bleeds|losing blood|blood loss)\b/, true],   // S1
    ['suffocating', '🫁', 'Suffocating', 'body', 'cannot breathe (drowning, choking, gas): air in time, or death', { act: 1 }, /\b(suffocat\w*|drowning|choking|strangl\w*|smother\w*|asphyxiat\w*|can'?t breathe|cannot breathe|gassed)\b/, true],   // S2
    ['shock', '😶', 'In shock', 'body', 'in shock after blood loss or a trauma: pale, cold, confused; keep them warm and lying down', {}, /\b(in shock|into shock|hypovol(a)?emic)\b/, true],   // S4
    ['overheated', '🥵', 'Overheated', 'body', 'heatstroke: dizzy, flushed and slow; needs shade, water and rest', {}, /\b(overheat(ed|ing)|heat ?stroke|heat exhaustion|sunstroke)\b/, true],   // S3
    ['out_of_mana', '🪫', 'Out of mana', 'body', 'no mana left: cannot cast until it comes back', {}, /\b(out of mana|mana[- ]?(drained|depleted|empty|dry)|no mana( left)?|tapped out)\b/, true],   // S5
    ['weakened', '🥀', 'Weakened', 'body', 'weakened by a curse or a debuff: blows land soft, loads feel heavy', {}, /\b(weakened|enfeebled|sapped|debuffed|strength (drained|sapped))\b/, true],   // S8
    ['regenerating', '♻️', 'Regenerating', 'body', 'healing fast by magic or nature: wounds close within the scene', {}, /\b(regenerat(ing|es|ion)|healing fast|fast[- ]healing)\b/, true],   // S10
    ['pregnant', '🤰', 'Pregnant', 'body', 'pregnant: a long-running state; tires sooner as it goes on', {}, /\b(pregnant|with child|expecting a (baby|child))\b/, true],   // S11
    ['grappled', '🤼', 'Grappled', 'free', 'held in a fight: cannot move away or use both hands until they break free', { move: 1 }, /\b(grappl(ed|ing)|pinned( down)?|held down|in a (headlock|chokehold))\b/, true],   // S7
    ['withdrawal', '😫', 'Withdrawal', 'mind', 'craving or coming down: shaky, irritable, thinks of little else', {}, /\b(withdrawals?|in withdrawal|cravings?|comedown|coming down|dope ?sick|jonesing)\b/, true],   // S6
    ['traumatized', '😣', 'Traumatized', 'mind', 'shaken by what happened: flashbacks, startles easily, avoids what brings it back', {}, /\b(traumati[sz]ed|shell[- ]?shocked|ptsd|flashbacks?|haunted by (it|what happened|the memory))\b/, true],   // S12
    ['shielded', '🛡️', 'Shielded', 'mind', 'behind a barrier or a ward: blows and spells must break it first', {}, /\b(shielded|warded|(behind|under) a (barrier|ward|shield)|protected by a (barrier|ward|shield))\b/, true],   // S9
    ['channeling', '🔮', 'Channeling', 'mind', 'holding a spell or a ritual: a hit, a shout or a break in focus can spoil it', {}, /\b(channell?ing|holding (a|the) spell|mid[- ](cast|spell|ritual)|casting|in a ritual|concentrating on (a|the) spell)\b/, true],   // S13
];
const NPC_ST = Object.fromEntries(NPC_STATUS.map(([k, e, l, g, say, blocks]) => [k, { key: k, emoji: e, label: l, group: g, say, blocks }]));
const NPC_FINE_RE = /^\s*(fine|ok|okay|well|awake|free(d)?|found|back|returned|recovered|alive|normal|none|cleared|cured|sober|calm|herself|himself|themselves|woke( up)?|released|rescued|safe|home|rested|fed|healed|unharmed|unhurt|visible|unsealed|free again)\s*$/i;
function npcStCfg() {
    const c = isPlainObject(hmsCfg().statuses) ? hmsCfg().statuses : {};
    return { on: c.enabled !== false, ask: c.ask !== false, tell: c.tell !== false, hooks: c.hooks !== false };
}
/** "asleep, crippled (left leg broken)" → [{key, note}]; "fine" → []. */
function npcStatusWords(v) {
    const parts = Array.isArray(v) ? v : String(v ?? '').split(/\s*[,;+&]\s*|\s+and\s+/i);
    const out = [];
    for (const p0 of parts) {
        const p = String(p0 || '').trim().toLowerCase();
        if (!p) continue;
        if (NPC_FINE_RE.test(p)) return [];
        let hit = NPC_ST[p.replace(/[\s-]+/g, '_')];
        if (!hit) { const row = NPC_STATUS.find(r => r[6].test(p)); hit = row ? NPC_ST[row[0]] : null; }
        if (hit && !out.some(o => o.key === hit.key)) {
            let note = (p.match(/\(([^)]+)\)/) || [])[1];
            // Q6: an illness named in place of "sick" ("consumption") is kept as the note when no other was given, so the panel can name it
            if (!note && hit.key === 'sick') { const w = (p.match(NPC_STATUS.find(r => r[0] === 'sick')[6]) || [])[0]; if (w && !/^(sick|ill|fever(ish)?|flu|plague|bedridden|infected)$/.test(w)) note = w; }
            out.push({ key: hit.key, note: note ? note.slice(0, 60) : null });
        }
    }
    return out;
}
function npcStatusNormalize(list) {
    if (!Array.isArray(list)) return null;
    const out = [];
    for (const r of list.filter(isPlainObject).slice(0, 20)) {
        const name = immText(r.name, 40);
        if (!name) continue;
        const raw = r.now ?? r.status ?? r.statuses ?? '';
        const fine = NPC_FINE_RE.test(String(Array.isArray(raw) ? raw.join(',') : raw));
        const list2 = fine ? [] : npcStatusWords(raw);
        if (!fine && !list2.length) continue;
        const until = String(r.until || '').match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
        const sx = String(r.sex || r.gender || '').toLowerCase();
        out.push({ name, now: list2.map(x => x.key), note: immText(r.note || r.cause, 80) || (list2.find(x => x.note) || {}).note || null, until: until ? `${until[1].padStart(2, '0')}:${until[2]}` : null,
            sex: /^(f|female|woman|girl)$/.test(sx) ? 'female' : /^(m|male|man|boy)$/.test(sx) ? 'male' : null });
    }
    return out;
}
/** Who has which status at the end of the live replies (and at each reply, for the hooks). */
function npcStatusFold(chat, st, opt = {}) {
    const people = new Map();
    let live = [];
    try { live = simReplies(chat || [], opt.excludeId || null).live; } catch { return { people, at: 0 }; }
    const ops = st && isPlainObject(st.npcStatus) && Array.isArray(st.npcStatus.ops) ? st.npcStatus.ops : [];
    const put = (r, e, by) => {
        const k = lockKey(r.name);
        const prev = people.get(k);
        if (!r.now.length) { if (prev) people.delete(k); return; }
        const since = prev ? Object.fromEntries(prev.list.map(x => [x.key, x.since])) : {};
        let untilMin = null;
        if (r.until && e.clock != null) { const [hh, mm] = r.until.split(':').map(Number); const day = Math.floor(e.clock / 1440) * 1440; untilMin = day + hh * 60 + mm; if (untilMin < e.clock) untilMin += 1440; }
        people.set(k, { key: k, name: r.name, by, at: e.clock, msgId: e.msg.id, note: r.note || (prev && prev.note) || null, sex: r.sex || (prev && prev.sex) || null,
            list: r.now.map(key => ({ key, since: since[key] ?? e.clock, until: key === 'ko' || key === 'dying' || key === 'asleep' ? (untilMin ?? (prev && (prev.list.find(x => x.key === key) || {}).until) ?? null) : null })) });
    };
    for (const e of live) {
        // a knock-out ends at its time; someone asleep wakes at theirs
        if (e.clock != null) for (const [k, p] of [...people]) {
            const left = p.list.filter(x => !((x.key === 'ko' || x.key === 'asleep') && x.until != null && e.clock >= x.until));
            if (left.length !== p.list.length) { if (left.length) p.list = left; else people.delete(k); }
        }
        if (Array.isArray(e.d && e.d.statuses)) for (const r of e.d.statuses) put(r, e, 'story');
        for (const op of ops) if (opOnReply(op, e.msg) && op.name) put({ name: op.name, now: Array.isArray(op.now) ? op.now.filter(x => NPC_ST[x]) : [], note: op.note || null }, e, 'you');
    }
    const last = live.length ? live[live.length - 1] : null;
    for (const p of people.values()) for (const x of p.list) if (x.key === 'dying' && x.until != null && last && last.clock != null && last.clock >= x.until) x.late = true;
    return { people, at: last ? last.clock : null };
}
const npcBlocks = (p, what) => !!(p && p.list.some(x => NPC_ST[x.key] && NPC_ST[x.key].blocks[what]));
const NPC_HEAD = '[RPG Companion — people who are not as usual';
/** The model's short reminder: only people with a status; nothing at all when everyone is fine. */
function npcStatusText(F, extra = '') {
    if (!F || !F.people.size) return extra ? `${NPC_HEAD}] ${extra}` : '';
    const hm = (m) => { const d = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(d / 60)).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`; };
    const rows = [...F.people.values()].slice(0, 14).map(p => `${p.name}: ${p.list.map(x => `${NPC_ST[x.key].emoji} ${NPC_ST[x.key].label.toLowerCase()}${x.until != null ? (x.late ? ' (time is up)' : ` until ${hm(x.until)}`) : ''}`).join(', ')}${p.note ? ` [${p.note}]` : ''}`);
    const used = [...new Set([...F.people.values()].flatMap(p => p.list.map(x => x.key)))];
    return `${NPC_HEAD}] ${rows.join(' · ')}\nWhat that means: ${used.map(k => `${NPC_ST[k].label.toLowerCase()} = ${NPC_ST[k].say}`).join('; ')}. A status holds until the story ends it.${extra ? `\n${extra}` : ''}`;
}
function npcStatusRequest(userName) {
    const c = npcStCfg();
    if (!c.on || !c.ask) return null;
    return {
        // every status the reader knows (P7: the 13 that were left out, S1-S13, after the others)
        json: `"statuses": [{"name": "…", "sex": "male|female", "now": "${NPC_STATUS.filter(r => !r[7]).map(r => r[2].toLowerCase()).join('|')}|${NPC_STATUS.filter(r => r[7]).map(r => r[2].toLowerCase()).join('|')}|fine", "note": "a few words", "until": "HH:MM or null"}]`,
        rules: `"statuses": only people (never ${userName}) whose state changed in this reply: "now" what they are (several joined with commas); "note" a few words ("left leg broken"; for the dead, how: "beheaded by Elsa"); "sex" for the dead and the crippled; "until" when a knock-out or sleep ends or a dying person runs out of time. "fine" ends a status.`,
    };
}
/** For the panel: every person with a status, the dead apart. */
function npcStatusPanel(chat, st) {
    const c = npcStCfg();
    if (!c.on) return null;
    const F = npcStatusFold(chat, st);
    const people = [...F.people.values()].map(p => ({ key: p.key, name: p.name, note: p.note, by: p.by, list: p.list.map(x => ({ key: x.key, emoji: NPC_ST[x.key].emoji, label: NPC_ST[x.key].label, group: NPC_ST[x.key].group, until: x.until, late: !!x.late })) }));
    return { people, kinds: NPC_STATUS.map(([k, e, l, g]) => ({ key: k, emoji: e, label: l, group: g })), cost: npcStatusText(F).length };
}

// ───────────── what you have on you ─────────────
// Read from the HUD's own item lines (Inventory, Items, Equipment, Gear, Weapons, Pockets…) and the You tracker: no tokens.
const INV_LABEL_RE = /^\s*(?:[^\p{L}\s]\s*)?(inventory|items|item|equipment|equipped|carried|carrying|gear|standard issue|weapons?|armou?r|pockets?|bag|backpack|pack|belt|satchel|consumables|potions|key items|loadout|on (?:you|hand|person)|tools)\s*:\s*(.+)$/iu;
// Money lines use the same word list as the You card's balance (Settings, Comms, "Balance labels"; H2B-10): one reader, one list.
const INV_KINDS = [
    ['weapon', 'Weapons', /\b(sword|blade|katana|knife|dagger|rifle|gun|pistol|revolver|shotgun|bow|crossbow|arrows?|bolts?|staff|spear|lance|axe|mace|hammer|club|whip|halberd|scythe|sickle|rapier|sabre|saber|claymore|greatsword|zweihander|kunai|shuriken|bomb|grenade|ammo|bullets?|cartridges?)\b/i],
    ['armour', 'Armour', /\b(armou?r|mail|plate|helm(et)?|shield|gauntlets?|greaves|cuirass|brigandine|vest|kevlar|pauldrons?|bracers?)\b/i],
    ['magic', 'Magic', /\b(wand|scroll|grimoire|tome|spellbook|amulet|talisman|charm|ring|crystal|gem|rune|orb|focus|catalyst|relic|artifact|artefact|mana|elixir of|world item|soul ?gem|enchanted)\b/i],
    ['medical', 'Medical', /\b(bandages?|gauze|potion|salve|ointment|painkillers?|pills?|aspirin|med(ical)? ?kit|first[- ]aid|herbs?|antidote|splints?|tourniquet|morphine|syringe|estus|healing)\b/i],
    ['food', 'Food and drink', /\b(water|canteen|flask|bottle|bread|rations?|food|apple|jerky|cheese|meat|snack|bento|onigiri|tea|wine|ale|beer|juice|cinnamon bun|pie|chocolate|candy)\b/i],
    ['money', 'Money', /\b(gold|coins?|silver|copper|money|yen|points|wallet|purse|credits|souls)\b/i],
    ['clothes', 'Clothes', /\b(tracksuit|uniform|robes?|dress|coat|cloak|jacket|gloves|boots|shoes|scarf|hat|hood|cape|capelet|tabard|sweater|shirt|trousers|pants|skirt|tie|mask)\b/i],
    ['tools', 'Tools', /\b(rope|torch|lantern|lamp|flint|tinderbox|lockpicks?|map|compass|keys?|phone|smartphone|mirror|notebook|journal|pen|pencil|knife kit|pliers|tweezers|needle|thread|lighter|matches|binoculars|radio|watch|coin)\b/i],
];
function invSplit(text) {
    const out = [];
    let depth = 0, cur = '';
    for (const ch of String(text || '')) {
        if (ch === '(' || ch === '[') depth++;
        if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
        if (!depth && /[,;|·•]/.test(ch)) { if (cur.trim()) out.push(cur.trim()); cur = ''; continue; }
        cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
}
function invItem(raw, src, prov = null) {
    let t = String(raw || '').replace(/[*_`]+/g, '').trim();
    if (!t || t.length > 120 || /^(none|nothing|empty|n\/a|-|—)$/i.test(t)) return null;
    let qty = null;
    const q = t.match(/^(\d{1,4})\s*[x×]\s*(.+)$/i) || t.match(/^(.+?)\s*[x×]\s*(\d{1,4})$/i) || t.match(/^(.+?)\s*\((\d{1,4})\)$/) || t.match(/^(\d{1,4})\s+(.+)$/);
    if (q) { const n = /^\d/.test(q[1]) ? q[1] : q[2]; const name = /^\d/.test(q[1]) ? q[2] : q[1]; qty = Number(n); t = name.trim(); }
    const note = (t.match(/\(([^)]{1,60})\)\s*$/) || [])[1] || null;
    if (note) t = t.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const kind = (INV_KINDS.find(([, , re]) => re.test(t)) || ['other'])[0];
    return { name: t.slice(0, 60), qty, note, kind, src, prov };
}
/** The items one HUD lists, each with the line it is on; `onMoney` gets the money entries (the latest HUD's only). */
function invHudItems(hud, onMoney = null) {
    const out = [];
    const moneyWords = onMoney ? commsCfg().balance : null;
    if (hud) for (const l of hud.lines || []) {
        const text = String(l.text || '');
        let label = null;                                  // the item label whose list the next label-less segment continues ("Equipment: Tracksuit | Borrowed butler gloves")
        const take = (body, lab) => { for (const p of invSplit(body)) { const it = invItem(p, 'hud'); if (it) { if (/weapon/.test(lab) && it.kind === 'other') it.kind = 'weapon'; if (/armou?r/.test(lab) && it.kind === 'other') it.kind = 'armour'; out.push({ it, line: l }); } } };
        for (const seg of text.split(/\s+\|\s+/)) {
            const m = seg.match(INV_LABEL_RE);
            if (m) { label = m[1].toLowerCase(); take(m[2], label); continue; }
            const mm = seg.match(/^\s*([^:]{1,40}?)\s*:\s*(.+)$/);
            if (!mm) { if (label) take(seg, label); continue; }      // no label of its own: it goes on with the list before it
            label = null;                                            // a labelled field ends that list
            if (onMoney && /\d/.test(mm[2]) && hmsLabelIn(mm[1], moneyWords)) onMoney({ name: mm[1].replace(/^[^\p{L}\p{N}]+/u, '').replace(/^pp$/i, 'Private Points').replace(/^g$/i, 'Gold'), value: mm[2].trim().slice(0, 40) });
        }
    }
    return out;
}
/**
 * What you have on you. Design 3 (4C, C2 and C3): each item carries its prov (where it came from, and the reply it was first on the
 * HUD of, on the shown replies), and a hand move of its category (st.moves, kind 'item', keyed by lockKey(name)) puts it in the
 * category you chose, with moved = { from, to } in the category words. `chain` is storyChain(chat) (the caller's, or read here).
 * It is the one list of what you carry, for every reader (On you, the Body card's Treat tray and its protection, "one list"): the HUD's
 * item lines, what you keep (st.you), and what you carry beyond the HUD as the You card's Carried row lists it: what you added (src
 * 'you') and what the story handed over (src 'story', from the reply that did). Returns { items (in the order read), money } or null.
 */
function invList(chat, st, chain = null) {
    const tl = hmsTimeline(chat || []);
    const hud = tl.length ? tl[tl.length - 1].hud : null;
    const items = [], money = [];
    const seen = new Set();
    const add = (it) => { if (!it) return; const k = lockKey(it.name); if (seen.has(k)) return; seen.add(k); items.push(it); };
    const story = Array.isArray(chain) ? chain : storyChain(chat || []);
    const first = new Map();
    for (const e of tl) for (const { it } of invHudItems(e.hud)) { const k = lockKey(it.name); if (!first.has(k)) first.set(k, e.msg.id); }
    for (const { it, line } of invHudItems(hud, (m) => money.push(m))) {
        it.prov = provOf('hud', hud.lines.indexOf(line) + 1, null, first.get(lockKey(it.name)) || null, story, String(line.text || '').slice(0, 200));
        add(it);
    }
    try {
        const y = isPlainObject(st && st.you) ? st.you : {};
        for (const it of [...(Array.isArray(y.carried) ? y.carried : []), ...(Array.isArray(y.items) ? y.items : [])]) add(invItem(typeof it === 'string' ? it : (it && (it.name || it.text)) || '', 'you', provOf('you', null, null, null, story)));
    } catch { /* nothing kept */ }
    try { for (const p of pocketsNow(youReadings(chat || []), st, story)) add(invItem(p.name, p.from === 'story' ? 'story' : 'you', provOf(p.from === 'story' ? 'story' : 'you', null, null, p.msgId || null, story))); } catch { /* nothing carried */ }
    if (!items.length && !money.length) return null;
    const order = ['weapon', 'armour', 'magic', 'medical', 'food', 'tools', 'clothes', 'money', 'other'];
    const names = Object.fromEntries(INV_KINDS.map(([k, n]) => [k, n]));
    names.other = 'Other';
    const moves = movesNow(st, story, 'item');
    for (const it of items) {
        const to = moves.get(lockKey(it.name));
        if (typeof to === 'string' && order.includes(to) && to !== it.kind) { it.moved = { from: names[it.kind], to: names[to] }; it.kind = to; }
    }
    return { items, money, order, names };
}
/** The list grouped as the On you card shows it (the Inventory's categories, in this order). */
function invPanel(chat, st, chain = null) {
    const L = invList(chat, st, chain);
    if (!L) return null;
    const groups = L.order.map(k => ({ key: k, name: L.names[k], items: L.items.filter(i => i.kind === k) })).filter(g => g.items.length);
    return { groups, money: L.money, count: L.items.length };
}

// ───────────── the bodies of the others: party members, the crippled and the dead ─────────────
// Party members report their wounds in the party block (only when they change); a "crippled" status's note and a "dead"
// status's cause are read as wounds too. Each gets the same chart as you (male or female), the lost limbs loud, and the
// worst of it goes to the model with the statuses, so a one-armed companion is not handed a two-handed sword.
const HL_FRESH_S = () => ({ now: 0, blood: 100, hydration: 100, energy: 100, awake: 2, stress: 0, sanity: null, pk: 0, adr: 0, crash: 0, legStam: 100, armStam: 100, stims: 0, strain: [], wounds: {}, bleeding: false, notes: [],
    env: null, coldMin: 0, heatMin: 0, pkDoses: [], venom: 0, sick: 0, foodpois: 0, withdrawal: 0, tinnitus: 0 });
const pbOn = () => { try { const pc = hmsCfg().party || {}; return pc.enabled !== false && pc.trackBody !== false; } catch { return false; } };
function hlAfflFromList(list) {
    return (Array.isArray(list) ? list : []).filter(r => r && r.status !== 'scar').map(r => hlAffliction(r.what || '', { where: r.where,
        kind: ['wound', 'other', 'internal'].includes(r.kind) && hlKindOf(r.what || '') !== 'other' ? null : r.kind === 'wound' ? 'cut' : r.kind,
        severity: r.severity, state: r.status === 'permanent' ? 'permanent' : r.status, bleed: r.bleed, dressing: r.dressing, source: 'sim' }));
}
/** A cause of death or a "crippled" note as wounds: "beheaded" takes the head; "an arrow through the heart" is the chest. */
function hlAfflFromWords(text, dead) {
    const t = String(text || '').trim();
    if (!t) return [];
    if (/\b(behead\w*|decapitat\w*|head (was |is )?(cut|chopped|torn|severed|ripped|taken|struck) off|lost (his|her|their) head)\b/i.test(t)) return [hlAffliction('head severed', { where: 'head', kind: 'amputated', severity: 'critical', state: 'permanent' })];
    return t.split(/\s*(?:;|,|\band\b)\s*/i).filter(Boolean).slice(0, 4).map(x => hlAffliction(x, { severity: dead ? 'critical' : undefined, state: dead ? 'permanent' : (hlAmputated(x) || /\b(lost|missing|gone|severed|cut off|torn off)\b/i.test(x) ? 'permanent' : 'raw') }));
}
/** H2B-31: the race a person's character card gives (its Race, Species, Species/Race or Race/Species line, kept by charParseCard apart from the facts shown) as a race panel, read like yours (body plan, parts, organs);
 *  null when they have no card, the card names no race, or the Race card is off. */
function npcRaceOf(chat, name) {
    try {
        const cfg = hlCfg();
        if (!cfg || !cfg.race) return null;
        const chatId = chatIdOf(chat);
        if (!chatId) return null;
        const card = gateCardFor(charCards(chatId), name);
        // the card's race, tidied as a HUD "Race:" line is read (no bullet, cut at "|"); racePanel then takes the state and lineage from it the same way
        let value = card && card.race ? String(card.race).replace(/^\s*[-*]\s+/, '').split('|')[0].replace(/\s+/g, ' ').trim() : '';
        // P7: a card that names no race gives way to the party's reading of it (the story's word), the newest first
        if (!value) value = partyRaceOf(chat, name);
        return value ? racePanel(chatId, null, value) : null;
    } catch { return null; }
}
/** P7: the race a party reading gives a person (the story's word, kept by 140 partyNormalize), the newest reading first; '' when none does. */
function partyRaceOf(chat, name) {
    const k = lockKey(name);
    if (!k) return '';
    for (let i = (chat || []).length - 1; i >= 0; i--) {
        const m = chat[i];
        if (!m || m.role !== 'assistant') continue;
        const d = getSwipeData(m);
        const r = d && Array.isArray(d.party) ? d.party.find(x => x && x.race && (x.key === k || lockKey(x.name) === k)) : null;
        if (r) return String(r.race).replace(/\s+/g, ' ').trim();
    }
    return '';
}
/** The body of someone else: their wounds on the body plan of their race (raceP, from npcRaceOf); with no race, a person's chart. */
function hlBodyFor(affl, figure, raceP = null) {
    const cfg = hlCfg();
    if (!cfg) return null;
    const bio = hlBiology(raceP);
    const organs = hlOrgans(affl, [], bio, raceP, null);
    const caps = hlCaps(HL_FRESH_S(), affl, cfg, bio, organs);
    const H = { affl, organs, bio, figure: figure === 'female' ? 'female' : 'male', cfg: { arteries: cfg.arteries } };
    return { ...H, locks: caps.locks, capacities: caps.capacities, vital: caps.vital, gone: hlGoneLines(H) };
}
/** Everyone but you who has a body worth drawing: wounded party members, the crippled, the dead. */
function npcBodies(chat, st, opt = {}) {
    const out = new Map();
    let live = [];
    try { live = simReplies(chat || [], opt.excludeId || null).live; } catch { return out; }
    const sexOf = new Map();
    const put = (name, patch) => { const k = lockKey(name); const o = out.get(k) || { key: k, name, wounds: null, words: [], dead: null }; Object.assign(o, patch(o)); out.set(k, o); };
    if (pbOn()) for (const e of live) for (const r of Array.isArray(e.d && e.d.party) ? e.d.party : []) {
        if (!r || !r.name) continue;
        if (r.sex) sexOf.set(lockKey(r.name), r.sex);
        if (Array.isArray(r.wounds)) put(r.name, () => ({ wounds: r.wounds, party: true }));
    }
    let F = null;
    try { F = npcStCfg().on ? npcStatusFold(chat, st, opt) : null; } catch { F = null; }
    if (F) for (const p of F.people.values()) {
        if (p.sex) sexOf.set(p.key, p.sex);
        const dead = p.list.some(x => x.key === 'dead'), crip = p.list.some(x => x.key === 'crippled');
        if (dead) put(p.name, () => ({ dead: p.note || 'unknown', words: [p.note || ''] }));
        else if (crip && p.note) put(p.name, (o) => ({ words: [...o.words, p.note] }));
    }
    const hand = st && isPlainObject(st.npcStatus) && isPlainObject(st.npcStatus.figure) ? st.npcStatus.figure : {};
    for (const o of out.values()) {
        const affl = [...hlAfflFromList(o.wounds), ...o.words.flatMap(w => hlAfflFromWords(w, !!o.dead))];
        const fig = hand[o.key] || sexOf.get(o.key) || null;
        o.figure = fig === 'female' ? 'female' : 'male';
        o.figureSrc = hand[o.key] ? 'you' : sexOf.get(o.key) ? 'story' : null;
        const raceP = affl.length || o.dead ? npcRaceOf(chat, o.name) : null;
        o.race = raceP ? raceP.top : null;
        o.body = affl.length || o.dead ? hlBodyFor(affl, o.figure, raceP) : null;
    }
    for (const [k, o] of out) if (!o.body) out.delete(k);
    return out;
}
/** For the model: the party members whose body limits them (and nothing while they are whole). */
function npcBodyLines(B) {
    const lines = [];
    for (const o of B.values()) {
        if (o.dead || !o.body) continue;      // H2B-31: with no race known the body is a person's, as before (decisions.md 2026-12-02 "H2B-31 unknown race")
        const bits = [...o.body.gone, ...o.body.capacities.filter(c => c.value < 60).map(c => `${c.name.toLowerCase()} ${c.value}%`)];
        const worst = o.body.locks.filter(l => !/GONE/.test(l.text)).slice(0, 2).map(l => l.text.replace(/\s+—.*$/, ''));
        if (bits.length || worst.length) lines.push(`${o.name}: ${[...bits, ...worst].slice(0, 4).join('; ')}`);
    }
    return lines.length ? `Bodies of the others (their wounds are as real as yours; what they cannot do, they cannot do): ${lines.slice(0, 6).join(' · ')}` : '';
}
/** The same bodies for the panel. minor: known to be under 18 (relKnow), which draws the plain figure. */
function npcBodyPanel(chat, st) {
    const B = npcBodies(chat, st), know = B.size ? relKnow(chat, st) : null;
    return [...B.values()].map(o => ({ key: o.key, name: o.name, dead: o.dead, party: !!o.party, figure: o.figure, figureSrc: o.figureSrc,
        H: { affl: o.body.affl, organs: o.body.organs, bio: o.body.bio, figure: o.body.figure, cfg: o.body.cfg, locks: o.body.locks, gone: o.body.gone, vital: o.body.vital, ...(know.minor(o.name) ? { minor: true } : {}) } }));
}

