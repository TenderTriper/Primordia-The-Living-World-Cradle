// ───────────── Powers and race — read from the HUD, explained by the lore their lines load ─────────────
// How to Build a Magic System V2.5 sorts powers into families, each with its own line: named gifts
// ([DIVINE PROTECTION: …]), staged powers ([AUTHORITY: … - Dormant]), afflictions (curses on the condition line),
// meters with named stages, grade rows (Gate: D-Rank), and pleas. Lumiverse loads an entry when one of its keys is
// printed; the panel does the same with the HUD line, so the card shows the very entries the story is reading.
// A Veiled power shows only what is seen; a Soft power only its nature and signs. Nothing here is sent to the model.

/** The lore entries whose keys appear in a HUD string, as the platform would load them: most specific first. */
function loreKeyHits(chatId, text, labelText = '') {
    const pool = lorePool.get(chatId);
    if (!pool || !text) return [];
    const t = String(text).toLowerCase(), lab = String(labelText || '').toLowerCase();
    const out = [];
    for (const e of pool.entries) {
        if (!e.content || /^\s*#*\s*\[?(SECRET|NON-CANONICAL|SYSTEM LOGIC|HMS_|PIN:)/i.test(e.content)) continue;
        let best = null, labHit = false;
        for (const k of e.key || []) {
            const kk = String(k).trim().toLowerCase();
            if (kk.length < 3 || /^\/.*\/[a-z]*$/.test(kk)) continue;
            const hit = /[^a-z0-9']/.test(kk) ? t.includes(kk) : new RegExp(`(^|[^a-z0-9])${kk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`).test(t);
            if (hit && lab && lab.includes(kk)) labHit = true;
            if (hit && (!best || kk.length > best.length)) best = kk;
        }
        if (!best) continue;
        out.push({ e, key: best, hub: labHit });
    }
    return out.sort((a, b) => b.key.length - a.key.length);
}

const POWER_FIELDS = ['WHAT IT DOES', 'TRIGGER', 'LIMIT', 'PRICE', 'PERCEPTION', 'CANCELLED BY', 'LOST BY', 'KNOWN HOLDERS', 'DORMANT', 'AWAKENING', 'AWAKENED',
    'MOVES ON', 'STARTS', 'EXCLUSION', 'WORSENS WHEN', 'REMOVAL', 'NEVER REMOVED BY', 'LAYERS', 'ALLOWS', 'STRAINS', 'IMPOSSIBLE', 'MOVES BY', 'WHAT IS TRUE NOW',
    'WHAT OTHERS NOTICE', 'WHAT THE NEXT STAGE BRINGS', 'CAN LEND', 'COSTS', 'TERMS', 'WHAT BREAKS IT', 'NATURE', 'SIGNS', 'WHAT IS SEEN', 'WHAT A BODY OF THIS BAND IS', 'WHAT IT DOES NOT DECIDE'];
const POWER_FIELD_RE = new RegExp(`^[ \\t>*-]*\\**(${POWER_FIELDS.map(f => f.replace(/ /g, '\\s+')).join('|')})\\**\\s*:\\s*(.*)$`, 'i');
/** What an entry says, short: its title, its hardness, the labelled fields a player may read, and a few lines of summary. */
function powerSummary(content) {
    const c = String(content || '');
    const hardness = (c.match(/\*{0,2}Hardness:\*{0,2}\s*(Veiled|Soft|Hard)/i) || [])[1] || null;
    const lines = c.split('\n');
    let title = (c.match(/^\s*\**Name\**:\s*(.{2,60})$/m) || [])[1] || null;
    for (const l of title ? [] : lines.slice(0, 8)) {
        const m = l.match(/^\s*(?:#{1,4}\s+|\[)([^\]\n]{2,80}?)\]?\s*$/);
        if (m && !/^(PREFLIGHT|BASIC INFO|TAXONOMY|ANATOMY|COGNITION|COMBAT|COMMUNICATION|IN PLAY)/i.test(m[1])) { title = m[1].replace(/\*+/g, '').replace(/^\[|\]$/g, '').replace(/^(?:[IVX]+|\d+)\.\s*/, '').trim(); break; }
    }
    const fields = [];
    for (let i = 0; i < lines.length && fields.length < 12; i++) {
        const m = lines[i].match(POWER_FIELD_RE);
        if (!m) continue;
        let v = m[2].trim();
        // a field runs on to the next line, never into a reveal gate or the next labelled part
        for (let j = i + 1; j < lines.length && v.length < 260 && lines[j].trim() && !POWER_FIELD_RE.test(lines[j]) && !/^\s*(#|\[|---|\u26A0|\*\*|Before it:|After it:|WHO KNOWS|NEVER:|-\s)/i.test(lines[j]); j++) v += ' ' + lines[j].trim();
        const label = m[1].replace(/\s+/g, ' ').toUpperCase();
        // two fields on one line: "CANCELLED BY: … · LOST BY: …"
        const parts = v.split(new RegExp(`\\s+\u00B7\\s+(?=(?:${POWER_FIELDS.map(f => f.replace(/ /g, '\\s+')).join('|')})\\s*:)`, 'i'));
        const put = (L, t) => { if (t && !fields.some(f => f[0] === L)) fields.push([L, spellText(t.replace(/\*\*/g, ''), 240)]); };
        put(label, parts[0]);
        for (const extra of parts.slice(1)) { const em = extra.match(/^([A-Z][A-Z ]+?)\s*:\s*(.*)$/i); if (em) put(em[1].replace(/\s+/g, ' ').toUpperCase(), em[2]); }
    }
    // a few lines of prose: a short description, an identity summary, a core concept, else the first paragraph
    let summary = null;
    const lead = c.match(/\*{0,2}(?:Short Description|Identity Summary|Core Concept[^:\n]*)\*{0,2}:?\*{0,2}\s*\n+([\s\S]{20,900}?)(?:\n\s*\n|\n---|$)/i)
        || c.match(/(?:^|\n)\s*(?:#{1,4}\s*)?(?:[IVX]+\.\s*)?CORE CONCEPT[^\n]*\n+([\s\S]{20,900}?)(?:\n\s*\n|\n---|$)/i);
    if (lead) summary = lead[1];
    else {
        const paras = c.split(/\n\s*\n/).map(p => p.trim()).filter(p => p && !/^(#|\[|---|◈|\*\*System|\{\{|```)/.test(p) && !POWER_FIELD_RE.test(p.split('\n')[0]) && /[a-z]/.test(p) && p.length > 40);
        summary = paras[0] || null;
    }
    if (summary) summary = spellText(summary.replace(/\*\*/g, '').replace(/^\s*[-*]\s+/gm, '').replace(/\s+/g, ' '), 420);
    return { title, hardness, fields, summary };
}
/** One entry for the panel, cut to what the player may see: a Veiled power shows only what is seen, a Soft one its nature and signs. */
function powerEntryView(hit) {
    const sm = powerSummary(hit.e.content);
    const cm = hit.e.comment && !/^v\d|rework|added from|light pass/i.test(hit.e.comment) ? hit.e.comment : '';
    let name = cm || sm.title || hit.e.name || (hit.e.key || [])[0] || 'Entry';
    if (/^(CORE\b|WHAT\s|OVERVIEW|INTRO|DEFINITION)/i.test(name)) { const k0 = String((hit.e.key || [])[0] || hit.key).replace(/^\[|[:\]]+$/g, '').trim(); name = `${k0.charAt(0).toUpperCase()}${k0.slice(1)} \u2014 the rules`; }
    // a Veiled entry's title is often its true name: it stays hidden with the rest until the reveal
    if (/veiled/i.test(sm.hardness || '')) return { name: null, hardness: 'Veiled', fields: sm.fields.filter(f => f[0] === 'WHAT IS SEEN'), summary: null, key: hit.key };
    if (/soft/i.test(sm.hardness || '')) return { name: sm.title || name, hardness: 'Soft', fields: sm.fields.filter(f => ['NATURE', 'SIGNS', 'PRICE'].includes(f[0])), summary: null, key: hit.key };
    return { name: sm.title || name, hardness: null, fields: sm.fields, summary: sm.summary, key: hit.key };
}
const POWER_KINDS = { gift: 'Gift', staged: 'Staged power', affliction: 'Affliction', meter: 'Meter', grade: 'Grade', plea: 'Plea' };
/** Every power the latest HUD prints, by family, each with the entries its line loads. */
function powersPanel(chatId, hud) {
    if (!hud) return null;
    const lines = worldLines(hud);
    const items = [];
    const add = (family, label, name, line, extra = {}) => {
        if (!name || items.some(x => x.family === family && x.name.toLowerCase() === String(name).toLowerCase())) return;
        items.push({ family, kind: POWER_KINDS[family], label, name: String(name).trim(), line, ...extra });
    };
    for (const l of lines) {
        let m;
        if ((m = l.match(/^\[(DIVINE PROTECTIONS?|PROTECTIONS?|BLESSINGS?|GIFTS?)\s*:\s*([^\]]+)\](.*)$/i))) {
            for (const n of m[2].split(/\s*·\s*/)) add('gift', m[1].replace(/S$/i, ''), n.replace(/\s*\((?:Active|Dormant)\)$/i, ''), `[${m[1]}: ${n}]`, { label0: `[${m[1]}:` });
        } else if ((m = l.match(/^✦?\s*(Blessings?|Gifts?)\s*:\s*(.+)$/i))) {
            for (const n of m[2].split(/\s*[,·]\s*/)) add('gift', m[1].replace(/s$/i, ''), n, `${m[1]}: ${n}`, { label0: `${m[1]}:` });
        } else if ((m = l.match(/^\[(AUTHORITY|AUTHORITIES|SEAL|UNIQUE|WITCH FACTOR|POWER)\s*:\s*([^\]]+)\](?:\s*\(([^)]+)\))?/i))) {
            const raw = m[2].trim();
            const d = raw.match(/^(.+?)\s*[-–—]\s*(Dormant|Awakening|Design Pending)(?::\s*(.+))?$/i);
            add('staged', m[1], d ? d[1] : raw, l, { state: d ? d[2] : (m[3] || 'Awakened'), power: d && d[3] ? d[3].trim() : null, label0: `[${m[1]}:` });
        } else if ((m = l.match(/^(?:\[)?(?:CURSES?|AFFLICTIONS?|HEX(?:ES)?)\s*:\s*([^\]\n]+)\]?$/i))) {
            for (const n of m[1].split(/\s*[,·;]\s*/)) add('affliction', 'Curse', n, `Curse: ${n}`, { label0: 'curse:' });
        } else if ((m = l.match(/^(?:Conditions?|Status)\s*:\s*(.+)$/i))) {
            for (const n of m[1].split(/\s*[,·;|]\s*(?![^(]*\))/)) {
                if (!/\b(curse|cursed|hex|hexed|mark of|poison|blight|plague|affliction|miasma)\b/i.test(n) && !loreKeyHits(chatId, `Condition: ${n}`).some(h => /hardness:\*{0,2}\s*veiled/i.test(h.e.content))) continue;
                const st = (n.match(/\(([^)]+)\)\s*$/) || [])[1] || null;
                add('affliction', 'Condition', n.replace(/\s*\([^)]*\)\s*$/, ''), `Condition: ${n}`, { label0: 'condition: curse', state: st });
            }
        } else if ((m = l.match(/^([A-Z][A-Za-z' ]{2,30}):\s*(\d{1,3})\s*%\s*\|\s*(Stage\s*\d+\s*[:\-]?\s*[^|]+)/))) {
            add('meter', m[1].trim(), `${m[1].trim()} ${m[2]}%`, l, { pct: Number(m[2]), stage: m[3].trim() });
        } else if ((m = l.match(/^Plea:\s*(.+?)\s*[—–-]\s*(open|#\d+)\s*$/i))) {
            add('plea', 'Plea', m[1], l, { state: /open/i.test(m[2]) ? 'asked, waiting for an answer' : 'answered' });
        }
        // grades: "Gate: D-Rank" on its own line or as a segment of the magic line
        for (const seg of l.split(/\s*\|\s*/)) {
            const g = seg.match(/^(Gate|Pool|Channel|Mana Pool|Band|Witch's Scent)\s*:\s*(.{1,30})$/i);
            if (g && !/^\d{1,3}\s*%/.test(g[2].trim()) && !items.some(x => x.family === 'meter' && x.label.toLowerCase() === g[1].toLowerCase())) add('grade', g[1], `${g[1]}: ${g[2].trim()}`, `${g[1]}: ${g[2].trim()}`);
        }
    }
    if (!items.length) return null;
    const hubs = {};
    for (const it of items) {
        let hits = loreKeyHits(chatId, it.line, it.label0 || '');
        if (it.family === 'gift' || it.family === 'staged') {
            // books key a power by its long name too ("Authority of Sloth", "Divine Protection of the Sword Saint")
            const L = it.label.replace(/S$/i, '').toLowerCase().replace(/^(\w)/, c => c.toUpperCase());
            const nm = it.name.replace(/^the\s+/i, '');
            hits = loreKeyHits(chatId, `${it.line} \u00b7 ${L} of ${nm} \u00b7 ${L} of the ${nm} \u00b7 ${L}: ${nm}] \u00b7 ${nm}`, it.label0 || '');
        }
        const nmk = it.name.toLowerCase().replace(/^the\s+/, '');
        const named = (h) => h.key.includes(nmk) || nmk.includes(h.key.replace(/[\[\]:·()-]/g, ' ').trim()) ? 1 : 0;
        const own = hits.filter(h => !h.hub).sort((x, y) => named(y) - named(x) || y.key.length - x.key.length).slice(0, 2);
        it.entries = own.map(powerEntryView);
        const hub = hits.find(h => h.hub);
        if (hub && !hubs[it.family]) hubs[it.family] = powerEntryView(hub);
    }
    return { items, hubs, lore: !!lorePool.get(chatId) };
}

// ── Race: the race line and the race book ──
const RACE_LABELS = ['Name', 'Classification', 'Average Lifespan', 'Lifespan', 'Default Habitat', 'Social Structure', 'Power / Mana Source', 'Physical Build', 'Racial Identifiers',
    'Default Resting State', 'Passive Environmental Effect', 'Core Instincts / Drives', 'Signature Tell', 'SIGNATURE TELL', 'CAN', 'CANNOT', 'GIFTS OF THE RACE', 'LIFESPAN / AGE', 'MEASURE',
    'RACE STATES', 'ANATOMY', 'CULTURE AND DRIVES', 'ADDS', 'OVERRIDES', 'LOCKS', 'BUILT ON', 'APPEARANCE', 'TELLS', 'WHAT IT DOES', 'WHAT THE MIX CHANGES', 'WHAT CHANGES'];
function raceLine(hud, override = null) {
    const lines = override ? [`Race: ${override}`] : worldLines(hud);
    const line = lines.find(t => /(^|\|\s*)Race:\s*\S/i.test(t));
    if (!line) return null;
    const raw = line.match(/(?:^|\|\s*)Race:\s*([^|]+)/i)[1].trim();
    const origin = (line.match(/\|\s*Origin:\s*([^|]+)/i) || lines.join('\n').match(/(?:^|\|\s*)Origin:\s*([^|\n]+)/im) || [])[1] || null;
    const racial = (line.match(/\|\s*Racial Lvl:\s*([^|]+)/i) || [])[1] || null;
    let body = raw, state = null, lineage = [];
    const sm = body.match(/\s[—–]\s*([^()]+)$/);
    if (sm) { state = sm[1].trim(); body = body.slice(0, sm.index).trim(); }
    const lm = body.match(/\(([^()]+)\)\s*$/);
    if (lm && lm.index > 0) { lineage = lm[1].split(/\s*[·,/]\s*/).map(x => x.trim()).filter(Boolean); body = body.slice(0, lm.index).trim(); }
    const floors = body.split(/\s*▲\s*/).map(f => { const folded = /^\(.*\)$/.test(f.trim()); const t = f.replace(/^\(|\)$/g, '').trim(); const lv = t.match(/\s+Lv\.?\s*(\d+)$/i); return { name: lv ? t.slice(0, lv.index).trim() : t, level: lv ? Number(lv[1]) : null, folded }; }).filter(f => f.name);
    if (racial && floors.length === 1) {          // Overlord's older form: "Racial Lvl: Skeleton Mage (15) / Elder Lich (10)"
        const rs = racial.split(/\s*\/\s*/).map(x => { const m = x.match(/^(.+?)\s*\((\d+)\)/); return m ? { name: m[1].trim(), level: Number(m[2]), folded: false } : null; }).filter(Boolean);
        if (rs.length) { const top = floors[0].name; const fl = rs.slice(); if (!fl.some(f => f.name.toLowerCase() === top.toLowerCase())) fl.push({ name: top, level: null, folded: false }); floors.splice(0, floors.length, ...fl); }
    }
    return { line, raw, floors, lineage, state, origin: origin ? origin.trim() : null };
}
/** A book entry's [SECTION] blocks: name → body. Both "---\n[NAME]\n---" and a bare "[NAME]" line count. */
function loreSections(c) {
    const out = {};
    const re = /^\s*\[([A-Z][A-Z0-9 &\/'—–;,()-]{2,80})\]\s*$/gm;
    const marks = [...String(c).matchAll(re)];
    marks.forEach((m, i) => {
        const end = i + 1 < marks.length ? marks[i + 1].index : c.length;
        const body = c.slice(m.index + m[0].length, end).replace(/^\s*---\s*\n/, '').replace(/\n\s*---\s*$/, '').trim();
        const k = m[1].trim();
        if (body && !out[k]) out[k] = body;
    });
    return out;
}
const RACE_ANATOMY_RE = /\b(Physical Build|Build|Racial Identifiers|Default Resting State|Resting State|Size|Skin|Eyes|Hair|Marks|Height)\s*:\s*/g;
/** One race entry, read into its parts: who they are, the basics, the body, what a player of it can and cannot do, the nations. */
function raceEntryView(e) {
    const c = String(e.content || '');
    const fields = {};
    const lines = c.split('\n');
    for (let i = 0; i < lines.length; i++) {
        const m = lines[i].match(/^\s*[-*]?\s*\**([A-Za-z][A-Za-z /&]{1,34}?)\**\s*:\s*(.*)$/);
        if (!m || !RACE_LABELS.some(L => L.toLowerCase() === m[1].trim().toLowerCase())) continue;
        let v = m[2].trim();
        for (let j = i + 1; j < lines.length && !v && lines[j].trim() && !/^\s*(---|\[)/.test(lines[j]); j++) v = lines[j].trim();
        const k = m[1].trim().replace(/^SIGNATURE TELL$/i, 'Signature Tell');
        if (v && !fields[k]) fields[k] = spellText(v.replace(/\*\*/g, ''), 260);
    }
    const secs = loreSections(c);
    const sec = (re) => { const k = Object.keys(secs).find(n => re.test(n)); return k ? secs[k] : null; };
    // V1.5 entries write the body on one line: "Build: … Racial Identifiers: … Resting State: …"
    const anat = sec(/^ANATOMY/);
    if (anat) {
        const parts = [...anat.matchAll(RACE_ANATOMY_RE)];
        parts.forEach((m, i) => {
            const v = anat.slice(m.index + m[0].length, i + 1 < parts.length ? parts[i + 1].index : anat.length).trim();
            const k = { Build: 'Physical Build', 'Resting State': 'Default Resting State' }[m[1]] || m[1];
            if (v && !fields[k]) fields[k] = spellText(v, 260);
        });
        if (!parts.length && !fields.ANATOMY) fields.ANATOMY = spellText(anat, 300);
    }
    const tell = sec(/^SIGNATURE TELL/);
    if (tell && !fields['Signature Tell']) fields['Signature Tell'] = spellText(tell, 260);
    const ident = (c.match(/\*{0,2}(?:Identity Summary|Short Description)\*{0,2}:?\*{0,2}\s*\n+([\s\S]{20,700}?)(?:\n\s*\n|\n---|$)/i) || [])[1] || null;
    const bullets = (body) => String(body || '').split('\n').map(l => l.match(/^\s*[-*]\s+(.+)$/)).filter(Boolean).map(m => m[1].replace(/\*\*/g, '').trim());
    const standing = [];
    const sb = sec(/^STANDING BY NATION|^SOCIAL STANDING/) || (c.match(/Social Standing\s*:?\s*\n((?:\s*-\s*[^\n]+\n?){1,8})/i) || [])[1];
    for (const b of bullets(sb)) { const m = b.match(/^([^:]{2,40}):\s*(.+)$/); if (m) standing.push([m[1].trim(), spellText(m[2], 160)]); }
    const inPlay = bullets(sec(/^IN PLAY/)).slice(0, 6).map(b => spellText(b, 200));
    const laws = Object.keys(secs).filter(n => /\bLAW\b|\bRULE\b|\bLOCK/.test(n)).slice(0, 2)
        .map(n => ({ name: n.replace(/\s*[—–-]\s*READ FIRST.*$/i, '').trim(), rules: bullets(secs[n]).slice(0, 4).map(b => spellText(b, 180)) }));
    const lineage = (c.match(/◈\s*LINEAGE:\s*([^\n]+)/) || [])[1] || null;
    const prints = (c.match(/◈\s*PRINTS AS:\s*([^\n]+)/) || [])[1] || null;
    const cm = e.comment && !/^v\d|rework|added from|light pass/i.test(e.comment) ? e.comment : '';
    const name = fields.Name || cm || String((e.key || [])[0] || '').replace(/^Race:\s*/i, '');
    // SYS-12: the words the diagram reads are the summary and the body; the laws and the play notes name other races all the time, so they go in `more` (read for forms, size and organs, never for the body)
    const look = [ident, fields['Physical Build'], fields['Racial Identifiers'], fields['Default Resting State'], fields.ANATOMY, fields.APPEARANCE].filter(Boolean).join(' ');
    const more = [...laws.flatMap(l => [l.name, ...l.rules]), ...inPlay].filter(Boolean).join(' ');
    return { name, lineage, prints, identity: ident ? spellText(ident.replace(/\s+/g, ' '), 360) : null, fields, standing, inPlay, laws, look, more };
}
/** SYS-13: a bracket after the race counts as part of the race only when it names a race or the body ("Demon Race · Demi-Human",
 *  "Nine-Tailed Fox"); a job ("Spirit Mage", "Vampire Hunter", "Doll Maker") says what the person does, not what they are. */
const RACE_LINEAGE_NOUN = /^(undead|spirit|construct|demon|devil|beast|mabeast|monster|dragon|slime|elemental|ghost|angel|human|elf|dwarf|giant|golem|vampire|heteromorph|demi-human|half-human)s?$/i;
function raceLineageKept(lineage) {
    const l = (Array.isArray(lineage) ? lineage : []).map(x => String(x || '').trim()).filter(Boolean);
    if (l.length > 1) return l;       // a list of races, joined by "·", "," or "/"
    return l.filter(x => RACE_LINEAGE_NOUN.test(x) || /\b(race|kin|folk|blood|born)$|-human$|\b[a-z]+-?(tailed|eared|horned|winged|headed|armed|legged|scaled|furred|eyed)\b/i.test(x));
}
/** SYS-14: a name that says the race is built like a person: "<animal> girl / kin / folk / maid / eared / beastman", "Dragon Knight", "Cat Sith", "Wolf Demon". */
// H2S-11: the HEAD noun decides ("Wolf Demon" is a demon, a person; "Demon Beast" and "Pumpkin Spirit" are not), so the person words are
// tested against the last word of the name before any "of" ("King of Beasts" is a king). "kin" is a race ending only after a word
// that is not an ordinary English one ("pumpkin", "napkin"); half-/demi- and "human" say a person wherever they stand.
const RACE_PERSON_ANY = /(-human|\bhuman\b|half-|demi-?human|demi\b)/;
const RACE_PERSON_HEAD = /(\bkin\b|(?<=[a-z])(?<!pump|nap|bump|bod|fir|jer|rame|bus|lamb|pip|mani|manni|kilder|s)kin\b|newt|folk\b|\bm[ae]n\b|\bwom[ae]n\b|-?(?:girl|boy|maid|maiden|lady|eared)\b|\b(?:girl|boy|maid|maiden|lady|princess|prince|king|queen|knight|slayer|hunter|mage|wizard|witch|sith|demon|devil|oni|imp|elf|elves|elven|beastman|beastmen|beastfolk|beastkin|jin|dancer|warrior|priest|priestess|samurai|ninja|merchant|thief|noble|lord|master|child|kid)\b)/;
function racePersonName(nm) {
    const head = String(nm || '').split(/\s+of\s+/)[0].trim().split(/\s+/).pop() || '';
    return RACE_PERSON_ANY.test(nm) || RACE_PERSON_HEAD.test(head);
}
/** SYS-11: the size a book gives the race's body. A size word counts only when it describes the body: not a pack, a number, a place or one part of it. */
const RACE_SIZE_NOT = /^[^.;]{0,14}\b(packs?|numbers?|few|groups?|herds?|swarms?|hordes?|flocks?|colon\w+|communit\w+|villages?|settlements?|tribes?|clans?|families|nests?|hands?|feet|paws?|eyes?|ears?|horns?|wings?|claws?|teeth|fangs?|scales?|tails?|mouths?|jaws?|noses?|areas?|regions?|lands?|houses?|doors?|openings?|caves?|spaces?)\b/;
function raceBodySize(txt) {
    for (const [size, re] of [[3, /\b(colossal|gigantic|enormous|titanic|mountain-sized?|mountainous|size of a mountain|vast (?:body|bulk|size|frame|form|wingspan))/g],
        [1.5, /\b(giant|huge|towering|massive|draft horse)\b/g], [0.5, /\b(one meter|a meter|small|tiny|cat-sized|dog-sized)\b/g]]) {
        let m;
        while ((m = re.exec(txt))) if (!RACE_SIZE_NOT.test(txt.slice(m.index + m[0].length, m.index + m[0].length + 40))) return size;
    }
    return null;
}
/** What to draw: the traits the race book (or the race's name) gives the body, and which ones stay hidden until shown.
 *  The body is read from the race's name and the book's anatomy, never from the book's talk of other races (SYS-12). */
function raceTraits(name, views, state) {
    const nmAll = String(name || '').toLowerCase();
    const lk = views.map(v => v.look || '').join(' ').toLowerCase();
    const txt = `${nmAll} ${lk}`;
    const NEG = /\b(no|not|without|lacks?|lacking|none|nor|never)\b[^.;:]{0,22}$/;
    const finder = (src) => (re) => { const g = new RegExp(re.source, 'g'); let m; while ((m = g.exec(src))) { if (!NEG.test(src.slice(Math.max(0, m.index - 30), m.index))) return m.index; } return -1; };
    const has = finder(txt), hasName = finder(nmAll), hasLook = finder(lk);
    const hidden = (i) => {
        if (i < 0) return false;
        const w = txt.slice(Math.max(0, i - 160), i + 220);
        if (/\b(cannot|can't|can not|never|not) be hidden|\bunhid(e|a)ble|\b(cannot|can't) hide/.test(w)) return false;
        return /\b(retract|withdraw|hidden|sheath|conceal|only when|only for|passes as|disguise|does not show|draws? (it|them) out|fold(s|ed)? away|tuck)/.test(w);
    };
    // the words around a part, for its kind: other races named elsewhere in the text do not change it
    const near = (i, n = 30) => `${nmAll} ${txt.slice(Math.max(0, i - n), i + n)}`;
    // an animal's name as a race, with the person-shaped endings ("wolfkin", "catgirl", "foxfolk")
    const nameWord = (alt) => hasName(new RegExp(`\\b(?:${alt})(?:(?![a-z])|(?=kin|folk|girl|boy|man|men|maid|eared|born))`));
    const NUM = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
    const t = {};
    let i;
    if ((i = has(/\bhorn(s|ed)?\b/)) >= 0) { t.horns = /\b(one horn|single horn|a single|one-horned|unicorn)\b/.test(txt) && !/\btwo horns|pair of horns|twin horns\b/.test(txt) ? 1 : 2; t.hornsHidden = hidden(i); }
    // more parts to draw: ram horns and antlers, insect wings and extra pairs, fox tails (up to nine) and a stinger,
    // fins, gills, antennae, tusks, six arms
    if ((i = has(/\bantlers?\b/)) >= 0) { t.horns = 2; t.hornKind = 'antler'; t.hornsHidden = hidden(i); }
    else if (t.horns === 2 && /\b(ram'?s?|curl(ed|ing)?|spiral(led|ing)?|coiled|goat)\b[^.;]{0,20}horn|horns?[^.;]{0,20}\b(curl|spiral|coil)/.test(txt)) t.hornKind = 'ram';
    if ((i = has(/\bwing(s|ed)?\b/)) >= 0) {
        const wk = near(i, 40);
        t.wings = /\b(fairy|faerie|pixie|sprite|insect|butterfly|moth|dragonfly|bee|wasp|gossamer)\b/.test(wk) ? 'insect' : /feather|bird|avian|angel|harpy|seraph/.test(wk) ? 'feather' : 'bat'; t.wingsHidden = hidden(i);
        const wp = txt.match(/\b(six|three pairs of|4|four|two pairs of|6)\s+wings\b|\bseraph/);
        if (wp) t.wingPairs = /six|three|6|seraph/.test(wp[0]) ? 3 : 2;
    }
    if ((i = has(/\btail(s|ed)?\b/)) >= 0) {
        const tk = near(i);
        t.tail = /succub|demon|spade|devil|incub/.test(tk) ? 'spade' : /\b(scorpion|manticore|stinger)\b/.test(tk) ? 'stinger' : /\b(kitsune|fox|vulpine|nine[- ]tail(ed)?|kyuubi)\b/.test(tk) ? 'fox' : /lizard|dragon|serpent|reptil|scale/.test(tk) ? 'reptile' : 'fur'; t.tailHidden = hidden(i);
        const tm = txt.match(/\b(two|three|four|five|six|seven|eight|nine|[2-9])[- ]tail(s|ed)\b/) || tk.match(/\b(two|three|four|five|six|seven|eight|nine)\b[^.;]{0,12}\btails\b/);
        if (tm) t.tails = Math.min(9, Number(NUM[tm[1]] || tm[1]) || 1);
    }
    if (has(/\bfins?\b|\bfinned\b|fin-like ears/) >= 0 || hasName(/\bshark\b/) >= 0) t.fins = true;
    if (has(/\bgills?\b/) >= 0) t.gills = true;
    if (has(/\bantenna(e|s)?\b|\bfeelers\b/) >= 0) t.antennae = true;
    if (has(/\btusks?\b/) >= 0) t.tusks = true;
    // ears: a race named after one ("elf", "wolfkin", "catgirl"), or the book saying it ("pointed ears", "fox-eared", "ears like a rabbit's")
    const EARS = [['pointed', 'elf|elves|elven|half-elf', 'pointed|elf|elven|elfin'], ['rabbit', 'rabbit|usagi|hare|bunny', 'rabbit|usagi|hare|bunny'], ['round', 'bear|kuma', 'bear|kuma'],
        ['animal', 'wolf|cat|neko|fox|kitsune|tiger|leopard|dog|lion', 'wolf|cat|neko|fox|kitsune|tiger|leopard|dog|lion|feline|canine|vulpine|beast|animal']];
    for (const [kind, nameAlt, lookAlt] of EARS) {
        if (nameWord(nameAlt) >= 0 || hasLook(new RegExp(`\\b(?:${lookAlt})(?:'s|s)?[- ]?(?:like )?(?:eared|ears?)\\b|\\bears?\\b[^.;,]{0,10}\\b(?:of|like)\\b (?:a |an |the )?(?:${lookAlt})\\b`)) >= 0) { t.ears = kind; break; }
    }
    if (has(/\bscal(e|es|ed)\b|reptil/) >= 0 || hasName(/lizard|dragonkin/) >= 0) t.scales = true;
    if (has(/\bfur(red)?\b|\bpelt\b/) >= 0) t.fur = true;
    if (has(/multi-arm|four arms|six arms|extra arms|four-armed|six-armed/) >= 0) t.arms = has(/six arms|six-armed/) >= 0 ? 6 : 4;
    if (hasName(/\bgiants?\b|colossal|towering/) >= 0 || (raceBodySize(lk) || 0) >= 1.5) t.size = 1.4;
    else if (hasName(/\bdwar(f|ves)\b|halfling/) >= 0) t.size = 0.74;
    if (hasName(/skeleton|undead|\blich\b|\bbones\b/) >= 0 || has(/\bbones\b/) >= 0) t.undead = true;
    if (hasName(/\bslime\b/) >= 0) t.slime = true;
    if (has(/evil eye|third eye|jagan/) >= 0) t.eye = true;
    if (has(/\bhalo\b/) >= 0 || hasName(/\bangel/) >= 0) t.halo = true;
    if (has(/\bfangs?\b|canine teeth|sharp(ened)? teeth/) >= 0 || hasName(/vampir/) >= 0) t.fangs = true;
    if (t.horns && /hornless|horn (severed|broken|torn)|broken horn/i.test(String(state || ''))) t.hornsBroken = true;
    // the body plan, for races that are not built like a person. It is read from the name before any bracket:
    // "Kitsune (Nine-Tailed Fox)" is a kitsune; "Human (Dragon Slayer)" is a human
    const nm = nmAll.split('(')[0].trim();
    const folk = racePersonName(nm) || has(/\b(humanoid|bipedal)\s+(build|body|frame|figure|shape)|\bbuilt like (a person|a human)|\bhuman-shaped|\b(stands|walks) upright|\bon two legs/) >= 0;
    const hm = txt.match(/\b(two|three|four|five|six|seven|eight|nine|ten|\d{1,2})[- ]head(s|ed)\b|\b(two|three|four|five|six|seven|eight|nine|ten|\d{1,2}) heads\b/);
    if (hm) t.heads = Number(NUM[hm[1] || hm[3]] || hm[1] || hm[3]) || null;
    if (/\b(spirit|ghost|wraith|phantom|elemental|wisp)\b/.test(nm) && !folk) t.plan = 'spirit';
    else if (t.slime || /\b(slime|ooze)\b/.test(nm)) t.plan = 'slime';
    else if (/\b(lamia|naga|mermaid|merfolk)\b/.test(nm) || (/serpent-human|snake-human/.test(nm) && has(/serpent'?s? tail|snake'?s? tail|trade their legs/) >= 0)) t.plan = 'naga';
    else if (/\bcentaur\b/.test(nm)) t.plan = 'centaur';
    else if (!folk && /\b(insect|spider|arachn|mantis|beetle|centipede)\b/.test(nm)) t.plan = 'insect';
    else if (!folk && /\b(serpent|snake|hydra|wyrm|basilisk|coatl|earthworm|eel)\b/.test(nm) && has(/\blegs?\b|quadruped/) < 0) t.plan = 'serpent';
    else if (!folk && /\bdragon\b/.test(nm) && (/flying|true dragon|divine|ancient/.test(nm) || (t.wings && has(/\bflightless\b/) < 0))) { t.plan = 'dragon'; t.wings = t.wings || 'bat'; }
    else if (!folk && (/\b(dragon|wolf|wolgarm|hound|dog|horse|bear|boar|lion|tiger|cat|fox|rabbit|mabeast|beast|lizard)\b/.test(nm) || has(/quadruped|on all fours|four legs/) >= 0)) t.plan = 'beast';
    // a body built like a person is the default, so it adds nothing to the traits
    if (t.plan) {
        delete t.arms; delete t.halo;
        if (has(/\bflightless\b/) >= 0 && t.plan !== 'dragon') { delete t.wings; delete t.wingsHidden; }
        t.size = raceBodySize(txt) || { dragon: 2.4, beast: 0.75, serpent: 1.3, insect: 0.5, naga: 1.1, centaur: 1.3, slime: 0.6, spirit: 1 }[t.plan] || 1;
        if (/\bspikes?\b|spined|quills/.test(txt)) t.spikes = true;
        if (t.plan === 'beast' && !t.tail) t.tail = /lizard|dragon|reptil|scale/.test(txt) ? 'reptile' : 'fur';
        if (t.plan === 'serpent' || t.plan === 'naga') { delete t.tail; delete t.ears; }
    }
    return t;
}
/** The highest floor of the race line, or the whole line when it has none. */
function raceTopName(r) {
    return r.floors.length ? r.floors[r.floors.length - 1].name : r.raw;
}
function racePanel(chatId, hud, override = null) {
    const r = raceLine(hud, override);
    if (!r) return null;
    const views = [], seen = new Set();
    const names = [...r.floors.filter(f => !f.folded).map(f => f.name).reverse(), ...r.lineage];
    for (const n of names) {
        // the key must name the whole race: "Human" is inside "Demi-Human" and is not it
        const nl = n.toLowerCase(), whole = new Set([nl, `race: ${nl}`, `\u25B2 ${nl}`]);
        const hits = loreKeyHits(chatId, `Race: ${n} | \u25B2 ${n} | ${n}`).filter(h => whole.has(h.key));
        const hit = hits.find(h => !seen.has(h.e.id || h.e.content.slice(0, 40)));
        if (!hit) continue;
        seen.add(hit.e.id || hit.e.content.slice(0, 40));
        views.push({ of: n, ...raceEntryView(hit.e) });
    }
    const top = raceTopName(r);
    const kept = raceLineageKept(r.lineage.filter(x => !/\bform\b/i.test(x)));   // a "(Human Form)" is a shape, not a lineage; "(Spirit Mage)" is a job, not a race
    const bodyKey = raceBodyKey(top);
    const mine = raceBodyOf(chatId, bodyKey);
    const traits = raceBodyApply(raceTraits(kept.length ? `${top} (${kept.join(' \u00B7 ')})` : top, views.slice(0, 1), r.state), mine);
    const tries = chatId === SANDBOX_ID ? { list: SANDBOX_RACE_TRY.map(([label]) => label), now: sandbox && sandbox.raceTry || null } : null;
    // what the book says about changing shape, its size, and the organs this race has beyond the usual
    const text = views.slice(0, 2).map(v => [v.look || '', v.more || '', ...Object.values(v.fields || {})].join(' ')).join(' ');
    const canForm = /\b(human form|humanoid form|true form|transform\w*|shape-?shift\w*|polymorph\w*|mimic\w*|disguis\w* (?:itself|herself|himself|themselves) as|takes? (?:a|the) (?:shape|form) of|change[sd]? (?:its|their|her|his) (?:shape|form)|pass(?:es)? (?:flawlessly )?as (?:a )?human)\b/i.test(text);
    return { ...r, top, entries: views.slice(0, 4).map(({ look, more, ...v }) => v), traits, ...(mine ? { bodyMine: true } : {}), lore: !!lorePool.get(chatId), tries,
        canForm, measure: raceMeasureOf(text), special: raceSpecialOrgans(text, traits, hud) };
}

// ───────────── the body you are in now — forms, hidden parts, evolution, organs, sizes ─────────────
// The race card's sketch and the Body & health card follow the shape you are in NOW: a True Dragon in human form, a
// slime that has taken a person's shape, an Oni with the horn out. The HUD says it when it prints it ("— Human Form",
// "Form: Wolf", "— Horn Manifested", "— Hornless"); otherwise the model's small "shape" note says it (asked only for a
// race that can hide parts or change form); you can also set it by hand. HUD > your pick > the model, at each reply.
// ── Pattern 3 layer 2: the body you confirmed or corrected for a race name (chat state race.bodies, keyed by the lower-cased top name) ──
const RACE_BODY_PLANS = ['person', 'beast', 'dragon', 'serpent', 'naga', 'centaur', 'insect', 'spirit', 'slime'];
const RACE_BODY_EARS = ['none', 'pointed', 'animal', 'rabbit', 'round'];
const RACE_PLAN_SIZE = { dragon: 2.4, beast: 0.75, serpent: 1.3, insect: 0.5, naga: 1.1, centaur: 1.3, slime: 0.6, spirit: 1 };
/** S-2: the one key a race name is kept under (whitespace collapsed, cut to 60); the panel reads it and race_edit writes it. */
function raceBodyKey(name) {
    return lockKey(String(name || '').replace(/\s+/g, ' ').slice(0, 60));
}
function raceBodyOf(chatId, key) {
    const st = chatId && key ? chatStateCache.get(chatId) : null;
    const b = st && isPlainObject(st.race) && isPlainObject(st.race.bodies) ? st.race.bodies[key] : null;
    return isPlainObject(b) ? b : null;
}
/** The guess from the name and the book, with what you set over it: body shape, tail count, ears, size. */
function raceBodyApply(traits, b) {
    if (!b) return traits;
    const t = { ...traits };
    if (RACE_BODY_PLANS.includes(b.plan)) {
        if (b.plan === 'person') { delete t.plan; delete t.spikes; delete t.heads; }
        else { t.plan = b.plan; if (b.plan === 'slime') t.slime = true; }
    }
    if (Number.isInteger(b.tails) && b.tails >= 0 && b.tails <= 9) {
        if (b.tails === 0) { delete t.tail; delete t.tails; delete t.tailHidden; }
        else { if (!t.tail || b.tails > 1) t.tail = b.tails > 1 ? 'fox' : 'fur'; if (b.tails > 1) t.tails = b.tails; else delete t.tails; }
    }
    if (RACE_BODY_EARS.includes(b.ears)) { if (b.ears === 'none') delete t.ears; else t.ears = b.ears; }
    if (Number.isFinite(b.size) && b.size > 0) t.size = b.size;
    else if (RACE_BODY_PLANS.includes(b.plan)) t.size = RACE_PLAN_SIZE[b.plan] || (b.plan === 'person' ? undefined : 1);
    if (t.size === undefined || (!t.plan && t.size === 1)) delete t.size;
    return t;
}
const RACE_PARTS = ['horns', 'wings', 'tail'];
const RACE_PART_WORD = { horns: 'horns?', wings: 'wings?', tail: 'tails?' };
const RACE_NUM_WORD = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100, half: 0.5 };
/** A dragon has horns, wings and a tail, named in its entry or not; the traits the entry does name win. */
function raceDragonParts(traits) {
    return traits.plan === 'dragon' ? { horns: 2, wings: 'bat', tail: 'reptile', ...Object.fromEntries(Object.entries(traits).filter(([, v]) => v)) } : traits;
}
/** A form named in a few words: the race's own, a human form, or another shape. */
function raceFormOf(words, base) {
    let w = String(words || '').toLowerCase().replace(/[“”"]/g, '').trim();
    const dis = w.match(/\bdisguis\w*\s+(?:itself\s+|herself\s+|himself\s+|themselves\s+)?as\s+(?:an?\s+)?(.+)$/);
    if (dis) w = dis[1].trim();
    w = w.replace(/^(?:in\s+)?(?:a|an|the|her|his|its|their|my|your)\s+/, '').replace(/\s+(?:form|shape|guise)$/, '').trim();
    if (!w || /^(own|base|original|natural|normal|true|real|full|none|null|n\/a|-|default)$/.test(w)) return { key: 'own', label: null };
    if (/\b(human|humanoid|person|mortal|man|woman|girl|boy|people|elf|elven)\b/.test(w) && !/\b(wolf|dog|beast|dragon|serpent)\b/.test(w)) return { key: 'human', label: 'human form' };
    if (/^(dragon|demon|monster|beast|serpent|slime|spirit)$/.test(w) && base && base.plan === w) return { key: 'own', label: null };
    return { key: 'other', label: w.slice(0, 40) };
}
const RACE_SHAPE_PLANS = [
    [/\b(wolf|dog|puppy|hound|fox|cat|kitten|bear|boar|horse|lion|tiger|panther|beast|mabeast|wolgarm|rabbit|deer|stag|rat|mouse)\b/, 'beast'],
    [/\b(dragon|wyvern|drake)\b/, 'dragon'], [/\b(serpent|snake|wyrm|eel|hydra)\b/, 'serpent'], [/\b(slime|ooze|jelly)\b/, 'slime'],
    [/\b(mist|smoke|shadow|spirit|light|wisp|ghost|fog)\b/, 'spirit'], [/\b(spider|insect|beetle|mantis|centipede)\b/, 'insect'],
    [/\b(bird|raven|crow|owl|hawk|eagle|bat)\b/, 'beast'],
];
/** The traits of the shape you are in: the race's own, a human form (its parts tucked away), or another shape. */
function raceFormTraits(chatId, base, form, hud) {
    const b = { ...(base || {}) };
    if (!form || form.key === 'own') return b;
    const gel = !!(b.slime || b.plan === 'slime');
    let t = {};
    if (form.key === 'human') {
        // a dragon in human form has horns, wings and a tail even when its entry names only some of them
        const bb = raceDragonParts(b);
        for (const p of RACE_PARTS) if (bb[p]) { t[p] = bb[p]; t[p + 'Hidden'] = true; }
        // STA-14: nine tails tucked away are still nine; animal ears stay too, drawn faint
        if (t.tail && bb.tails) t.tails = bb.tails;
        if (!b.plan && b.ears) { t.ears = b.ears; if (b.ears !== 'pointed') t.earsHidden = true; }
        if (b.hornsBroken) t.hornsBroken = true;
    } else {
        let known = null;
        try { const rp = chatId ? racePanel(chatId, hud, form.label) : null; if (rp && rp.entries && rp.entries.length) known = { ...rp.traits }; } catch { known = null; }
        if (known) t = known;
        else {
            const hit = RACE_SHAPE_PLANS.find(([re]) => re.test(form.label));
            if (hit) {
                t.plan = hit[1];
                t.size = /\b(puppy|kitten|small|tiny|little|cat|mouse|rat|bird|raven|crow|owl|bat)\b/.test(form.label) ? 0.35 : /\b(huge|giant|great|colossal)\b/.test(form.label) ? 1.6
                    : { dragon: 2.4, beast: 0.75, serpent: 1.3, insect: 0.5, slime: 0.6, spirit: 1 }[t.plan] || 1;
                if (/\b(bird|raven|crow|owl|hawk|eagle)\b/.test(form.label)) t.wings = 'feather';
                if (/\bbat\b/.test(form.label) || t.plan === 'dragon') t.wings = 'bat';
                if (t.plan === 'beast') t.tail = /dragon|lizard/.test(form.label) ? 'reptile' : 'fur';
                if (t.plan === 'slime') t.slime = true;
            }
        }
    }
    if (gel && (form.key !== 'other' || t.plan !== 'slime')) t.gel = true;
    if (b.undead && form.key === 'human') t.undeadBelow = true;
    return t;
}
/** What a HUD (race line state, a "(… Form)" lineage, Form:/Shape:/Mimicry:/Disguise: lines, conditions) says about the shape. */
function raceShapeFromHud(hud) {
    if (!hud) return null;
    const bits = [];
    const lines = worldLines(hud);
    const r = raceLine(hud);
    if (r) { if (r.state) bits.push(r.state); for (const x of r.lineage) if (/\bform\b/i.test(x)) bits.push(x); if (/\(([^()]*\bform\b[^()]*)\)/i.test(r.raw)) bits.push(r.raw.match(/\(([^()]*\bform\b[^()]*)\)/i)[1]); }
    let form = null;
    for (const l of lines) {
        const m = l.match(/(?:^|\|\s*)(?:Current\s+)?(Form|Shape|Transformation|Mimicry|Disguise|Guise)\s*:\s*([^|]+)/i);
        if (m && !/^(none|no|n\/a|—|-)$/i.test(m[2].trim())) { form = /disguise|guise/i.test(m[1]) ? `disguised as ${m[2].trim()}` : m[2].trim(); bits.push(m[2]); }
        if (/^\s*(?:[^\p{L}\p{N}\s]\s*)?conditions?\s*:/iu.test(l)) bits.push(l.replace(/^[^:]*:/, ''));
    }
    const out = raceShapeWords(bits.join(' ; '));
    if (form) out.form = form;
    return out.form || Object.keys(out.shown).length ? out : null;
}
/** Free words → a form and which parts are out, hidden or broken ("Horn Manifested", "wings folded away", "Hornless"). */
function raceShapeWords(text) {
    const t = ` ${String(text || '').toLowerCase()} `;
    const out = { form: null, shown: {} };
    const fm = t.match(/\b((?:[a-z'-]+\s){0,2}?[a-z'-]+)\s+form\b/);
    if (fm && !/\b(no|any|its|the race's)\s*$/.test(fm[1])) out.form = `${fm[1]} form`;
    for (const p of RACE_PARTS) {
        const re = RACE_PART_WORD[p];
        if (p === 'horns' && /\bhornless\b|\bhorns?\s+(?:is\s+|are\s+|was\s+)?(broken|severed|torn( off)?|snapped|lost|cut( off)?|shattered)\b|\b(broken|severed|snapped|lost|shattered)\s+horns?\b/.test(t)) { out.shown.horns = 'broken'; continue; }
        if (p === 'wings' && /\bwings?\s+(?:is\s+|are\s+)?(severed|cut off|torn off|clipped|lost)\b|\bclipped wings?\b/.test(t)) { out.shown.wings = 'broken'; continue; }
        if (new RegExp(`\\b${re}\\b[^,;|.]{0,24}\\b(hidden|sheathed|retracted|withdrawn|tucked|folded away|put away|concealed|away)\\b|\\b(hid(?:es|den)?|sheath\\w*|retract\\w*|withdr[ae]w\\w*|tuck\\w*|conceal\\w*)\\s+(?:her |his |their |its |the )?${re}\\b`).test(t)) out.shown[p] = 'hidden';
        else if (new RegExp(`\\b${re}\\b[^,;|.]{0,24}\\b(out|manifest\\w*|drawn|unsheath\\w*|reveal\\w*|spread|showing|shown|extended|visible|bared)\\b|\\b(manifest\\w*|reveal\\w*|spread\\w*|unfurl\\w*|draws? out|bar(?:es|ed)|extend\\w*|grows?)\\s+(?:her |his |their |its |the |a )?${re}\\b`).test(t)) out.shown[p] = 'out';
    }
    return out;
}
/** The shape now, folded over the live replies (swipes and Return by Death followed). */
function raceNow(chatId, chat, st, raceP, hud) {
    if (!raceP) return null;
    // a dragon has horns, wings and a tail, named in its entry or not
    const base = raceDragonParts(raceP.traits || {});
    const parts = RACE_PARTS.filter(p => base[p]);
    const hideable = parts.filter(p => base[p + 'Hidden']);
    const dflt = (p) => base[p + 'Hidden'] ? 'hidden' : 'out';
    let form = { key: 'own', label: null };
    const src = { form: null };
    const shown = {};
    for (const p of parts) shown[p] = dflt(p);
    if (base.hornsBroken) shown.horns = 'broken';
    const ops = st && st.race && Array.isArray(st.race.ops) ? st.race.ops : [];
    // the race's own name as a form ("True Dragon form" for a True Dragon) is its own shape
    const topL = String(raceP.top || '').toLowerCase();
    // a dragon in human form usually keeps its horns, wings and tail out (Tensura, Overlord, the dragon-girl sheets)
    const keepOut = base.plan === 'dragon' || /\b(dragons?|drakes?|wyrms?|wyverns?|dragonkin|dragonoid|dragonewt|ryujin)\b/.test(topL);
    const formOf = (words) => {
        const f = raceFormOf(words, base);
        if (f.key === 'other' && topL) { const a = f.label.toLowerCase(); if (a === topL || a.endsWith(' ' + topL) || topL.endsWith(' ' + a) || a === topL.replace(/^(true|elder|high|greater) /, '')) return { key: 'own', label: null }; }
        return f;
    };
    // what you set by hand holds until the HUD says otherwise, or the story's own note changes from what it said before
    const mine = {}, mPrev = { form: 'own|', shown: Object.fromEntries(parts.map(p => [p, base[p + 'Hidden'] ? 'hidden' : 'out'])) };
    const apply = (w, from) => {
        if (!w) return;
        if (w.form) {
            const f = formOf(w.form);
            const was = form.key;
            form = f; src.form = from;
            // a human form tucks every part away (a dragon's stay out); back to your own shape, each part goes back to its usual way
            if (f.key === 'human' && was !== 'human') for (const p of parts) if (shown[p] !== 'broken') shown[p] = keepOut ? 'out' : 'hidden';
            if (f.key === 'own' && was !== 'own') for (const p of parts) if (shown[p] !== 'broken') shown[p] = /\btrue\b/i.test(w.form) ? 'out' : dflt(p);
        }
        for (const [p, v] of Object.entries(w.shown || {})) {
            if (!parts.includes(p) && v !== 'broken') continue;
            if (shown[p] === 'broken' && v !== 'broken' && from !== 'you') continue;
            shown[p] = v; src[p] = from;
        }
    };
    const { live } = simReplies(chat || []);
    for (const e of live) {
        const sh = e.d && isPlainObject(e.d.shape) ? e.d.shape : null;
        if (sh) {
            const s0 = {};
            const named = Array.isArray(sh.shown) ? sh.shown.map(x => String(x || '').toLowerCase().trim().replace(/^horn$/, 'horns').replace(/^wing$/, 'wings').replace(/^tails$/, 'tail')) : null;
            const w = { form: null, shown: {} };
            if (sh.form) { const f0 = formOf(sh.form), fk = `${f0.key}|${f0.label || ''}`; if (!(mine.form && fk === mPrev.form)) { w.form = sh.form; mine.form = false; } mPrev.form = fk; }
            const humanNow = w.form ? formOf(w.form).key === 'human' : form.key === 'human';
            if (named) for (const p of parts) if (hideable.includes(p) || humanNow) s0[p] = named.includes(p) ? 'out' : 'hidden';
            for (const [p, v] of Object.entries(s0)) { if (!(mine[p] && v === mPrev.shown[p])) { w.shown[p] = v; mine[p] = false; } mPrev.shown[p] = v; }
            apply(w, 'model');
        }
        for (const op of ops) if (opOnReply(op, e.msg)) {
            if (op.op === 'form') { apply({ form: op.value || 'own' }, 'you'); mine.form = true; }
            else if (op.op === 'shown') { apply({ shown: { [op.part]: op.value } }, 'you'); mine[op.part] = true; }
        }
        if (e.hud) { const hw = raceShapeFromHud(e.hud); if (hw) { apply(hw, 'hud'); if (hw.form) mine.form = false; for (const p of Object.keys(hw.shown || {})) mine[p] = false; } }
    }
    const traits = raceFormTraits(chatId, base, form, hud);
    // in another shape altogether (a wolf, mist) the race's own horns, wings and tail are not there to show or hide
    const other = form.key === 'other';
    if (!other) for (const p of RACE_PARTS) if (traits[p] && shown[p]) { traits[p + 'Hidden'] = shown[p] === 'hidden'; if (p === 'horns' && shown[p] === 'broken') traits.hornsBroken = true; }
    return { form: form.key, formLabel: form.label, src, parts: other ? [] : parts, hideable: other ? [] : hideable, shown, traits, keepOut, canForm: !!raceP.canForm || ops.some(o => o.op === 'form') || form.key !== 'own' };
}
/** Each change of the race on the HUD, oldest first (a form is not an evolution). */
function raceEvolution(chat) {
    const out = [];
    let prev = null;
    const { live } = simReplies(chat || []);
    for (const e of live) {
        if (!e.hud) continue;
        let r = null;
        try { r = raceLine(e.hud); } catch { r = null; }
        if (!r) continue;
        const top = String(raceTopName(r)).replace(/\s*\([^()]*\bform\b[^()]*\)\s*$/i, '').trim();
        const k = lockKey(top);
        if (prev && k && k !== prev.k) {
            const first = e.hud.lines.find(l => !l.block && /\b\d{1,2}:\d{2}\b/.test(l.text));
            out.push({ from: prev.name, to: top, when: first ? first.text.replace(/\s*\|\s*/g, ' · ').slice(0, 60) : null, msgId: e.msg.id });
        }
        if (k) prev = { k, name: top };
    }
    return out.slice(-12);
}
/** The race's size and weight, as its book says them ("roughly one meter long"), with a height in metres when it gives one. */
function raceMeasureOf(text) {
    const s = String(text || '').replace(/\*\*/g, '').replace(/\(test zone demo\.?\)\s*/gi, '');
    const sents = s.split(/(?<=[.;!?])\s+|\n+/).map(x => x.trim()).filter(Boolean);
    const sizeRe = /(\d+(?:[.,]\d+)?|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|hundred|half))\s*(?:-|\s)?(cm|m|met(?:er|re)s?|ft|feet|foot|kg|kilo\w*|lbs?|pounds|tons?|tonnes?)\b|\b(knee[- ]high|knee height|waist[- ]high|shoulder[- ]high|at the shoulder|height of|as tall as|stands? \w+ (?:tall|high))\b/i;
    const say = sents.find(x => sizeRe.test(x) && x.length < 260) || null;
    let heightM = null, weightKg = null;
    const hm = s.match(/(\d+(?:[.,]\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|hundred|half)\s*(?:-|\s)?(cm|centimet(?:er|re)s?|m|met(?:er|re)s?|ft|feet|foot)\b/i);
    if (hm) { const n = Number(String(hm[1]).replace(',', '.')) || RACE_NUM_WORD[hm[1].toLowerCase()] || null; if (n) heightM = /^c/i.test(hm[2]) ? n / 100 : /^(ft|feet|foot)$/i.test(hm[2]) ? n * 0.3048 : n; }
    const wm = s.match(/(\d+(?:[.,]\d+)?)\s*(kg|kilo\w*|lbs?|pounds|tons?|tonnes?)\b/i);
    if (wm) { const n = Number(wm[1].replace(',', '.')); weightKg = /^(lb|pound)/i.test(wm[2]) ? n * 0.4536 : /^ton/i.test(wm[2]) ? n * 1000 : n; }
    return say || heightM || weightKg ? { say: say ? spellText(say, 200) : null, heightM, weightKg } : null;
}
/** Organs a race has beyond the usual: a mana Gate, the horns, a core or heart stone, a third eye. */
function raceSpecialOrgans(text, traits, hud) {
    const t = String(text || '').toLowerCase();
    const out = [];
    const gateLine = hud ? worldLines(hud).some(l => /(^|\|\s*)Gate:\s*\S/i.test(l)) : false;
    const notGate = /\b(no|not|without|lacks?|never|nor)\b[^.;:]{0,50}$/;
    const gm = [...t.matchAll(/\bgate\b/g)].some(m => !notGate.test(t.slice(Math.max(0, m.index - 60), m.index)));
    if (gm || gateLine) out.push({ key: 'gate', label: 'Gate', what: 'where mana passes in and out of the body' });
    if (traits.horns) {
        const near = (t.match(/[^.]{0,120}\bhorns?\b[^.]{0,160}/g) || []).join(' ');
        out.push({ key: 'horns', label: traits.horns === 1 ? 'Horn' : 'Horns', what: /\bmana\b/.test(near) ? 'draws mana' : /\bstrength|power\b/.test(near) ? 'the source of the race’s power' : 'part of the race' });
    }
    const cm = t.match(/\b(heart ?stone|magic ?stone|magic(?:ule)? core|mana (?:core|heart|crystal)|spirit core|soul core|core)\b/);
    if (cm) out.push({ key: 'core', label: cm[1].replace(/\b\w/g, c => c.toUpperCase()).replace(/^Heartstone$/, 'Heart Stone'), what: 'the body’s life sits in it' });
    if (traits.eye) out.push({ key: 'third_eye', label: 'Third eye', what: null });
    return out;
}

