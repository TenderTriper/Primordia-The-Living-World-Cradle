// ───────────── Body & health — a body the story cannot argue with ─────────────
// Two ways in. READ: the bot keeps wounds and conditions on its HUD (Re:Zero, Mushoku Tensei): the extension only reads
// those lines onto a body map and works out what the body can still do; it adds no wound and asks for nothing.
// SIM: the bot keeps no wounds (Classroom of the Elite, Harry Potter, SCP, classic chats): the Injuries list the model
// already reports gets a body part and a bleed, a tiny "body" note says only what changed (ate, drank, slept, exertion,
// a painkiller), and the extension runs the clocks off the HUD time: blood, dressings going dirty, painkillers wearing
// off, sleep debt, thirst. Two layers, never mixed: STRUCTURE (a broken bone, a severed limb) locks what the body can do
// and no pill, rush or will lifts it; PAIN (cuts, sprains, bruises) can be masked for a while, at a price.
// Ideas from Escape from Tarkov, Gray Zone Warfare, Project Zomboid, Barotrauma, Kenshi and RimWorld; written fresh.
const HL_HEAD = '[RPG Companion — body';
const HL_ZONES = [
    ['head', 'Head', 'head'], ['neck', 'Neck', 'torso'], ['chest', 'Chest', 'torso'], ['stomach', 'Stomach', 'torso'], ['pelvis', 'Hips', 'torso'],
    ['l_upper_arm', 'Left upper arm', 'arm'], ['l_forearm', 'Left forearm', 'arm'], ['l_hand', 'Left hand', 'arm'],
    ['r_upper_arm', 'Right upper arm', 'arm'], ['r_forearm', 'Right forearm', 'arm'], ['r_hand', 'Right hand', 'arm'],
    ['l_thigh', 'Left thigh', 'leg'], ['l_shin', 'Left shin', 'leg'], ['l_foot', 'Left foot', 'leg'],
    ['r_thigh', 'Right thigh', 'leg'], ['r_shin', 'Right shin', 'leg'], ['r_foot', 'Right foot', 'leg'],
    ['l_wing', 'Left wing', 'wing'], ['r_wing', 'Right wing', 'wing'], ['tail', 'Tail', 'tail'],
];
const HL_ZONE = Object.fromEntries(HL_ZONES.map(([id, label, group]) => [id, { id, label, group }]));
const HL_GAME_WORLDS = new Set(['overlord', 'skyrim', 'darksouls', 'undertale']);
const HL_DEPTH = {
    // None tracks only the wounds; Custom starts from Medium and every switch is set by hand
    none: { locks: false, hygiene: false, blood: false, sleep: false, stamina: false, food: false, stress: false, strain: false, sanity: false, temp: false, sickness: false },
    light: { locks: true, hygiene: false, blood: false, sleep: false, stamina: false, food: false, stress: false, strain: false, sanity: false, temp: false, sickness: false },
    medium: { locks: true, hygiene: true, blood: true, sleep: true, stamina: false, food: true, stress: false, strain: false, sanity: true, temp: true, sickness: true },
    heavy: { locks: true, hygiene: true, blood: true, sleep: true, stamina: true, food: true, stress: true, strain: true, sanity: true, temp: true, sickness: true },
};
HL_DEPTH.custom = { ...HL_DEPTH.medium };
function hlCfg() {
    const c = isPlainObject(hmsCfg().health) ? hmsCfg().health : {};
    const base = HL_DEPTH[c.depth] || HL_DEPTH.medium;
    const sw = {};
    for (const k of Object.keys(base)) sw[k] = typeof c[k] === 'boolean' ? c[k] : base[k];
    return { on: c.enabled !== false, depth: HL_DEPTH[c.depth] ? c.depth : 'medium', ...sw, race: c.race !== false, tell: c.tell !== false,
        ask: c.ask !== false, hideHp: ['grounded', 'always', 'never'].includes(c.hideHp) ? c.hideHp : 'grounded',
        shape: c.shape !== false, units: c.units === 'imperial' ? 'imperial' : 'metric', tellSize: c.tellSize === true,
        figure: ['male', 'female'].includes(c.figure) ? c.figure : 'auto', arteries: c.arteries !== false, vital: c.vital !== false };
}
/** which body chart: set by hand, or the HUD's own Gender / Sex line (zero tokens). */
function hlFigureOf(hud, cfg) {
    if (cfg && cfg.figure !== 'auto') return { figure: cfg.figure, src: 'you' };
    // a list of HUDs (newest last): the latest one that says it
    if (Array.isArray(hud)) { for (let i = hud.length - 1; i >= Math.max(0, hud.length - 40); i--) { const r = hlFigureOf(hud[i], cfg); if (r.src) return r; } return { figure: 'male', src: null }; }
    try {
        for (const l of worldLines(hud)) {
            const m = l.match(/(?:^|\|\s*)(?:Gender|Sex)\s*:\s*([^|]+)/i);
            if (!m) continue;
            if (/\b(female|woman|girl|f|she|lady|feminine)\b/i.test(m[1])) return { figure: 'female', src: 'hud' };
            if (/\b(male|man|boy|m|he|masculine)\b/i.test(m[1])) return { figure: 'male', src: 'hud' };
        }
    } catch { /* no gender line */ }
    return { figure: 'male', src: null };
}

/** Which body part a few words name: "left forearm laceration" → l_forearm. The side may be left out. */
function hlZoneOf(text) {
    const t = ` ${String(text || '').toLowerCase()} `;
    const side = /\b(left|l\.)\b/.test(t) ? 'l' : /\b(right|r\.)\b/.test(t) ? 'r' : null;
    const s = side || 'r';
    const pick = (z) => ({ zone: z, sided: !!side });
    if (/\bwings?\b/.test(t)) return pick(`${s}_wing`);
    if (/\btail\b/.test(t)) return pick('tail');
    // four legs: the forelegs are the arms' zones, the hind legs the legs'
    if (/\b(fore ?legs?|front legs?|fore ?limbs?)\b/.test(t)) return pick(`${s}_forearm`);
    if (/\b(fore ?paws?|front paws?|front claws?)\b/.test(t)) return pick(`${s}_hand`);
    if (/\b(hind ?legs?|back legs?|hind ?limbs?)\b/.test(t)) return pick(`${s}_shin`);
    if (/\b(hind ?paws?|back paws?|paws?|hoof|hooves)\b/.test(t)) return pick(`${s}_foot`);
    if (/\b(toes?|foot|feet|ankle|heel|sole|instep)\b/.test(t)) return pick(`${s}_foot`);
    if (/\b(shin|calf|calves|tibia|fibula|knee|kneecap|lower leg)\b/.test(t)) return pick(`${s}_shin`);
    if (/\b(thigh|femur|hamstring|quad)\b/.test(t)) return pick(`${s}_thigh`);
    if (/\b(fingers?|thumb|hand|palm|knuckles?|wrist|nails?)\b/.test(t) && !/\bforearm\b/.test(t)) return pick(/\bwrist\b/.test(t) ? `${s}_forearm` : `${s}_hand`);
    if (/\b(forearm|radius|ulna)\b/.test(t)) return pick(`${s}_forearm`);
    if (/\b(shoulder|upper arm|bicep|tricep|elbow|humerus|arm)\b/.test(t)) return pick(`${s}_upper_arm`);
    if (/\blegs?\b/.test(t)) return pick(`${s}_shin`);
    if (/\b(neck|throat|windpipe)\b/.test(t)) return pick('neck');
    if (/\b(head|skull|face|scalp|forehead|temple|jaw|cheek|eyes?|ears?|nose|brow|lip|mouth|teeth|tooth|concuss)/.test(t)) return pick('head');
    if (/\b(hips?|pelvis|groin|tailbone|buttock)\b/.test(t)) return pick('pelvis');
    if (/\b(stomach|abdomen|belly|gut|liver|spleen|kidneys?|flank|side|lower back|waist|midriff)\b/.test(t)) return pick('stomach');
    if (/\b(chest|ribs?|rib cage|thorax|sternum|collarbone|clavicle|lungs?|heart|breast|back|spine|shoulder blade|torso)\b/.test(t)) return pick('chest');
    return { zone: null, sided: false };
}
// an amputation that is feared, planned or ruled out: "may need amputation", "has to be amputated"; "amputation likely". One that was done
// stays done beside such words: "could not be saved and was amputated"
const HL_AMPUTATION_DONE = /\b(was|were|been|got|had to be)\s+amputated/i;
const HL_AMPUTATION_AHEAD = /\b(may|might|could|must|should|will|would|needs?|needing|requires?|requiring|risks?|threat\w*|faces|facing|avoid\w*|prevent\w*|pending|ha(s|ve) to|not|no)(\s+\w+){0,6}\s+amputat/i;
const HL_AMPUTATION_OPEN = /\bamputations?\b[^.,;:]*\b(may|might|could|risk|likely|possible|needed|required|advised|recommended|considered|feared|avoided|averted|prevented|pending|planned|scheduled)\b/i;
/** True when the words tell of an amputation that has happened. */
const hlAmputated = (text) => /\bamput(at|ee)/i.test(text) && (HL_AMPUTATION_DONE.test(text) || !(HL_AMPUTATION_AHEAD.test(text) || HL_AMPUTATION_OPEN.test(text)));
// a lost limb in plain words: "lost his left leg", "left arm gone"; not "lost her left hand's grip", "left leg gone numb"
const HL_LOST_LIMB = /\blost (?:(?:an?|the|his|her|their|my|your|both|left|right|lower|upper) )*(?:(?:fore)?arms?|hands?|legs?|shins?|thighs?|foot|feet|wings?|tail)\b(?!['’-]|\s+(?:grip|strength|feeling|sensation|function|use|mobility|movement)\b)|\b(?:(?:fore)?arms?|hands?|legs?|shins?|thighs?|foot|feet|wings?|tail) (?:(?:is|are|was|were) )?(?:lost|gone)\s*(?=$|[.,;:()—–-])/;
/** What kind of harm the words name, and how bad. */
function hlKindOf(text) {
    const t = String(text || '').toLowerCase();
    // an illness or a poison with no wound in the words is not a wound
    const amputated = hlAmputated(t), woundy = amputated || /\b(cut|stab|bite|bitten|wound|gash|slash|lacerat|burn|fractur|broken|bruis|sprain|arrow|bullet|claw|sting|severed|stump)/.test(t);
    if (!woundy && /\b(food poison|fever|flu|influenza|\bcold\b|caught a cold|cough|pneumonia|plague|disease|illness|sick|nausea|vomit|dysentery|infection of the)/.test(t)) return 'sick';
    if (!woundy && /\b(venom|poison|toxin|envenom|toxic)/.test(t)) return 'venom';
    if (/\b(prosthe|peg leg|hook hand|metal arm|metal leg|artificial (arm|leg|hand|eye)|false (arm|leg|hand|eye)|glass eye|mechanical (arm|leg|hand))/.test(t)) return 'amputated';
    if (amputated || HL_LOST_LIMB.test(t) || /\b(severed|cut off|torn off|missing|lost (an? |the |his |her |their )?(fingers?|eye|ear)|stump)\b/.test(t)) return 'amputated';
    // W6: a joint out of its socket is its own kind (it was a sprain): it is put back, not splinted
    if (/\b(fractur|broken|break|shatter|snapped|crushed|cracked (rib|bone|skull)|malunion|dislocat)/.test(t)) return /dislocat/.test(t) ? 'dislocated' : 'fracture';
    if (/\b(sprain|twist|wrench|ligament|torn tendon|tendon)/.test(t)) return 'sprain';
    if (/\b(frostbit|frost-bit)/.test(t)) return 'frostbite';
    if (/\b(burn|scald|sear|scorch|blister|charred)/.test(t)) return 'burn';
    if (/\b(internal|organ|ruptur|hemorrhag|haemorrhag|punctured lung|collapsed lung)/.test(t)) return 'internal';
    if (/\b(lodged|embedded|bullet in|shard in|arrow in|splinter|shrapnel|glass in)/.test(t)) return 'lodged';
    if (/\bconcuss/.test(t)) return 'concussion';
    if (/\b(bite|bitten|claw marks|clawed|gored)/.test(t)) return 'bite';
    if (/\b(stab|puncture|gash|impaled|deep (cut|wound)|run through)/.test(t)) return 'deep';
    if (/\b(bruis|contusion|welt|black eye|stubbed|swollen|bump)/.test(t)) return 'bruise';
    if (/\b(strain|pulled muscle|cramp|sore|aching|stiff)/.test(t)) return 'strain';
    if (/\b(cut|lacerat|slash|scratch|graze|scrape|wound|nick|split lip)/.test(t)) return 'cut';
    if (/\b(infect|fester|gangren|necros|rot)/.test(t)) return 'infection';
    return 'other';
}
const HL_SEV_WORD = { minor: 0, light: 0, mild: 0, slight: 0, moderate: 1, serious: 2, severe: 2, critical: 3, extreme: 3, mortal: 3 };
function hlSevOf(text, kind, given = null) {
    if (given && HL_SEV_WORD[String(given).toLowerCase()] !== undefined) return HL_SEV_WORD[String(given).toLowerCase()];
    const t = String(text || '').toLowerCase();
    if (/\b(critical|mortal|massive|compound|shattered|crushed)\b/.test(t)) return 3;
    if (/\b(severe|serious|deep|bad|heavy|gaping)\b/.test(t)) return 2;
    if (/\b(minor|light|slight|small|shallow|scratch|graze|little|stubbed|mild)\b/.test(t)) return 0;
    return { fracture: 2, amputated: 3, internal: 2, deep: 2, lodged: 2, bruise: 0, strain: 0 }[kind] ?? 1;
}
const HL_BLEEDS = new Set(['cut', 'deep', 'bite', 'lodged', 'amputated']);
const HL_PAIN = { cut: [6, 12, 22, 35], deep: [10, 18, 28, 40], bite: [8, 14, 24, 36], lodged: [12, 20, 30, 42], fracture: [15, 25, 35, 45], sprain: [6, 12, 18, 26], dislocated: [10, 18, 26, 36],
    burn: [8, 18, 32, 50], frostbite: [6, 14, 26, 40], internal: [12, 22, 35, 50], bruise: [2, 5, 9, 14], strain: [3, 6, 10, 14], concussion: [6, 12, 20, 30],
    amputated: [30, 35, 40, 45], infection: [8, 14, 22, 32], other: [4, 8, 14, 20], sick: [3, 6, 10, 16], venom: [6, 12, 20, 30] };
// the arteries that kill fastest when opened, and where they run
const HL_ARTERIES = [
    ['carotid', 'Carotid artery', /\bcarotid|\bjugular|\bneck artery/, 'neck', true],
    ['subclavian', 'Subclavian artery', /\bsubclavian/, 'chest', true],
    ['aorta', 'Aorta', /\baort(a|ic)/, 'chest', true],
    ['brachial', 'Brachial artery', /\bbrachial|\baxillary/, 'upper_arm', false],
    ['radial', 'Radial artery', /\bradial artery|\bulnar artery/, 'forearm', false],
    ['femoral', 'Femoral artery', /\bfemoral|\binner thigh/, 'thigh', false],
    ['popliteal', 'Popliteal artery', /\bpopliteal|back of the knee/, 'shin', false],
];
/** Which artery a wound opened: named, or "arterial" words placed by the body part. Junctional ones take no tourniquet. */
function hlArteryOf(text, zone, kind, sev, bleedWord) {
    const t = String(text || '').toLowerCase();
    let hit = HL_ARTERIES.find(([, , re]) => re.test(t));
    const said = hit || bleedWord === 'arterial' || /\barter(y|ies|ial)\b|\bspurt|\bpumping blood|bright red spray/.test(t);
    // a limb torn or cut off bleeds from its artery until it is tied off
    const severed = kind === 'amputated' && /_(upper_arm|forearm|thigh|shin)$/.test(zone || '') && !/\b(prosthe|peg|hook|metal|artificial|false|glass|mechanical)\b/.test(t);
    if (!said && !severed) return null;
    if (!hit && zone) {
        const z = zone.replace(/^[lr]_/, '');
        const by = { neck: 'carotid', chest: 'subclavian', stomach: 'aorta', pelvis: 'femoral', upper_arm: 'brachial', forearm: 'radial', hand: 'radial', thigh: 'femoral', shin: 'popliteal', foot: 'popliteal' }[z];
        hit = HL_ARTERIES.find(a => a[0] === by) || null;
    }
    if (!hit) return null;
    const side = /^l_/.test(zone || '') ? 'l' : /^r_/.test(zone || '') ? 'r' : null;
    return { key: hit[0], label: `${side ? (side === 'l' ? 'Left ' : 'Right ') + hit[1].charAt(0).toLowerCase() + hit[1].slice(1) : hit[1]}`, side, junction: hit[4] || (hit[0] === 'femoral' && (/groin|hip|pelvis/.test(t) || /pelvis/.test(zone || ''))) };
}
const HL_PROS = [[/\bpeg leg|\bpeg\b/, 'peg leg', { leg: 0.55, arm: 0.2 }], [/\bhook/, 'hook', { arm: 0.35, leg: 0.3 }], [/\bmagic(al)? (arm|leg|hand|limb|eye)|\bmana (arm|leg|limb)|\bspirit (arm|limb)/, 'magic limb', { arm: 0.85, leg: 0.85 }],
    [/\bmetal|\bmechanical|\biron|\bsteel|\bbionic|\bcybernetic|\bclockwork/, 'metal limb', { arm: 0.6, leg: 0.65 }], [/\bglass eye|\bfalse eye|\bartificial eye/, 'glass eye', { eye: 0 }],
    [/\bprosthe|\bartificial|\bfalse (arm|leg|hand)|\bwooden (arm|leg|hand)/, 'prosthetic', { arm: 0.45, leg: 0.55 }]];
/** A limb that is gone but replaced: "peg leg", "metal arm" (Kenshi, RimWorld). */
function hlProstheticOf(text) { const t = String(text || '').toLowerCase(); const hit = HL_PROS.find(([re]) => re.test(t)); return hit ? { kind: hit[1], f: hit[2], broken: /\b(broken|cracked|jammed|damaged|needs? repair)\b/.test(t) } : null; }

// words that take only a piece: a chunk of flesh, the tip of a tail; and the head itself lost, not something on it
const HL_SCRAP = /\b(chunks?|pieces?|patch(es)?|strips?|bits?) of\b|\btip\b|\b(missing|lost|torn off)\s+(flesh|skin|feathers?|scales?)\b/i;
const HL_HEAD_OFF = /\b(behead\w*|decapitat\w*|severed head|head (was |is )?(severed|(cut|chopped|torn|ripped|taken|struck) off)(?!\s+((an?|the|his|her|their|left|right)\s+)*(ears?|eyes?|nose|tongue|lips?|jaw|horns?|scalp|tooth|teeth))|head (was |is )?(missing|gone)\s*$|lost (his|her|their|the) head)\b/i;
// the pieces a body lives on without: losing one is no worse than the words say (an eye, an ear, an organ stays grave)
const HL_SMALL = /\b(fingers?|fingertips?|fingernails?|thumbs?|pinky|knuckles?|toes?|toenails?|tooth|teeth|fangs?)\b/i;
/** True when a lost part is only a piece of its zone (an eye, a tooth, a finger, a rib), so the zone itself is still there. */
function hlIsPiece(zone, words) {
    if (!zone) return false;
    if (HL_SCRAP.test(words)) return true;
    if (/_hand$/.test(zone)) return /\b(fingers?|fingertips?|fingernails?|thumbs?|pinky|knuckles?)\b/i.test(words) && !/\b(all|every)\b[^.,;]*\bfingers?\b/i.test(words);
    if (/_foot$/.test(zone)) return /\b(toes?|toenails?)\b/i.test(words) && !/\b(all|every)\b[^.,;]*\btoes?\b/i.test(words);
    if (zone === 'head') return !HL_HEAD_OFF.test(words);
    return zone !== 'neck' && !hlLimbKey(zone);                          // a rib, an organ: the trunk is never gone; a neck, an arm, a leg, a wing, a tail is
}

/** One harm on the body, from a HUD wound line or an injury the model reported. */
function hlAffliction(text, opt = {}) {
    // opt.zone: a wound moved to another part by hand (C3) is built as the story would have built it on that part: its artery, tourniquet, lost-limb and part flags follow the part
    const z = opt.zone && HL_ZONE[opt.zone] ? { zone: opt.zone, sided: /^[lr]_/.test(opt.zone) } : hlZoneOf(`${opt.where || ''} ${text}`);
    const partOk = (re) => !opt.zone || re.test(z.zone);
    let kind = opt.kind && HL_PAIN[opt.kind] ? opt.kind : hlKindOf(text);
    // W6: the model's injury kinds (wound, fracture, sprain, burn, internal, other) have no "dislocated": a joint out of its socket arrives as a sprain
    if (kind === 'sprain' && /dislocat/i.test(text)) kind = 'dislocated';
    const words = `${opt.where || ''} ${text}`, piece = kind === 'amputated' && hlIsPiece(z.zone, words);
    const sev = hlSevOf(text, piece && (HL_SMALL.test(words) || HL_SCRAP.test(words)) ? null : kind, opt.severity);
    let state = opt.state || 'raw';
    if (state === 'treated' && kind === 'fracture' && !/\bunset\b/i.test(text)) state = 'splinted';
    if (/\bsplint/i.test(`${text} ${opt.dressing || ''}`) && kind === 'fracture' && state !== 'permanent') state = 'splinted';
    if (/\b(malunion|crooked|set wrong)\b/i.test(text)) state = 'permanent';
    let bleed = 0;
    const b = String(opt.bleed ?? '').toLowerCase();
    if (/^[0-4]$/.test(b)) bleed = Number(b);
    else if (b) bleed = { none: 0, light: 1, medium: 2, moderate: 2, heavy: 3, severe: 3, arterial: 4 }[b] ?? 0;
    else if (state === 'raw' && HL_BLEEDS.has(kind)) bleed = Math.min(3, sev + (kind === 'cut' && sev === 0 ? 0 : 1));
    if (/\bbleed/i.test(text) && !bleed && state === 'raw') bleed = 1;
    // an opened artery, and a lost limb that has been replaced
    const pros = kind === 'amputated' ? hlProstheticOf(`${text} ${opt.where || ''}`) : null;
    const artery = pros ? null : hlArteryOf(words, z.zone, piece ? null : kind, sev, b);
    if (artery && state === 'raw') bleed = 4;
    if (pros) { bleed = 0; state = 'permanent'; }
    const t2 = String(text).toLowerCase();
    return { artery, prosthetic: pros, venom: kind === 'venom' || /\b(venom|poison|toxin|envenom)/.test(t2), sick: kind === 'sick', foodpoison: /food poison/.test(t2),
        blast: /\b(blast|explosi|shockwave|grenade|bomb|thunderclap|concuss)/.test(t2) || kind === 'concussion', key: lockKey(`${opt.where || ''} ${text}`).slice(0, 80), text: String(text).trim(), where: opt.where || '', zone: z.zone, sided: z.sided, kind, sev, state, bleed,
        dressing: (opt.dressing === 'tourniquet' && !hlTourniquetZone(z.zone) ? '' : opt.dressing) || (state === 'treated' || state === 'splinted' ? 'clean' : 'none'), infected: /\binfect|fester/i.test(text), fresh: false,
        lodged: kind === 'lodged', toe: /\btoes?\b/i.test(text) && partOk(/_foot$/), finger: /\bfingers?|thumb\b/i.test(text) && partOk(/_hand$/), eye: /\beyes?\b/i.test(text) && partOk(/^head$/), ribs: /\bribs?\b/i.test(text) && partOk(/^chest$/),
        spine: /\b(spine|spinal|vertebra)/i.test(text) && partOk(/^(neck|chest|stomach|pelvis)$/), lung: /\b(lung)/i.test(text) && partOk(/^chest$/), source: opt.source || 'sim', since: opt.since ?? null, ...(/\b(gangren|necros|necrot)/i.test(text) ? { necrotic: true } : {}), ...(piece ? { piece: true } : {}) };   // W2: necrotic is a flag (Q7), never a kind: the wound keeps its kind
}

// Conditions on the HUD that read as the body's meters (the Re:Zero condition lorebook's stage ladders).
const HL_COND = [
    [/^blood\s*loss$/i, 'blood', { mild: 85, moderate: 70, severe: 55, extreme: 42, critical: 30 }],
    [/^dehydrat/i, 'hydration', { mild: 70, moderate: 45, severe: 25, extreme: 12, critical: 5 }],
    [/^(starv|hunger|hungry)/i, 'energy', { mild: 70, moderate: 45, severe: 25, extreme: 12, critical: 5 }],
    [/^(exhaust|fatigue|sleep)/i, 'awake', { mild: 22, moderate: 30, severe: 40, extreme: 60, critical: 80, collapse: 96 }],
    [/^shock$/i, 'shock', { mild: 1, moderate: 2, severe: 3, extreme: 4, critical: 4 }],
    [/^concuss/i, 'concussion', { mild: 1, moderate: 2, severe: 3, critical: 4 }],
    [/^(dread|panic|terror|fear)/i, 'stress', { mild: 25, moderate: 45, severe: 65, extreme: 85, critical: 95 }],
    [/^(despair|trauma|madness|insan|psychos|hallucinat|paranoi|broken mind|mental (break|collapse)|hysteri|delusion)/i, 'sanity', { mild: 75, moderate: 55, severe: 35, extreme: 20, critical: 10 }],
    [/^(vision|sight)\s*loss|^blind/i, 'sight', { mild: 0.8, moderate: 0.6, severe: 0.35, critical: 0.1, total: 0 }],
    [/^hearing\s*loss|^deaf/i, 'hearing', { mild: 0.8, moderate: 0.6, severe: 0.35, critical: 0.1, total: 0 }],
    // sickness, poison, a crash, ringing ears and the weather in the body
    [/^food\s*poison/i, 'foodpois', { mild: 1, moderate: 2, severe: 3, critical: 4 }],
    [/^(poison|venom|toxin|envenom)/i, 'venom', { mild: 1, moderate: 2, severe: 3, lethal: 4, critical: 4 }],
    [/^(disease|fever|flu|influenza|common cold|head cold|chest cold|caught a cold|sick|illness|plague|pneumonia|cough)/i, 'sick', { mild: 1, moderate: 2, severe: 3, critical: 4 }],
    [/^(withdrawal|crash|comedown|hangover)/i, 'withdrawal', { mild: 1, moderate: 2, severe: 3, critical: 4 }],
    [/^(tinnitus|ringing|ears? ringing|deafened)/i, 'tinnitus', { mild: 1, moderate: 2, severe: 3 }],
    [/^(hypotherm|frostbit|freezing|chilled|shiver)/i, 'coldC', { mild: 1, moderate: 2, severe: 3, critical: 4 }],
    [/^(heat\s*stroke|heatstroke|heat\s*exhaust|overheat|sunstroke)/i, 'heatC', { mild: 1, moderate: 2, severe: 3, critical: 4 }],
];
function hlCondRead(name, stage, rank, max) {
    for (const [re, key, ladder] of HL_COND) {
        if (!re.test(String(name || '').trim())) continue;
        const s = String(stage || '').toLowerCase();
        // SYS-4: a rung named with a word of the scale (mild, moderate, severe, extreme, critical, collapse...) reads as that word; any other
        // rung (Hungry, Malnourished, Starving, Tired, Fatigued) is read by its place on the ladder, not as the "mild" default
        let hit = Object.keys(ladder).find(k => s.includes(k));
        if (!hit && Number.isFinite(rank) && Number.isFinite(max) && rank >= 1 && max >= 1) {
            const scale = ['mild', 'moderate', 'severe', 'extreme', 'critical'].filter(k => k in ladder);
            const n = scale.length;
            // the top rung is the worst the ladder has; a ladder as long as the scale maps one to one; others spread over mild..severe below it
            const i = rank >= max ? n - 1 : n === max ? rank - 1 : Math.min(Math.max(0, n - 2), Math.round((rank - 1) * Math.max(0, n - 2) / Math.max(1, max - 1)));
            hit = scale[Math.min(Math.max(i, 0), n - 1)];
        }
        return { key, value: hit ? ladder[hit] : ladder.mild ?? ladder[Object.keys(ladder)[0]], stage: stage || null };
    }
    return null;
}

/** The body plan and biology from the Race card: who bleeds, who tires, who has wings to break. */
function hlBiology(raceP) {
    const base = raceP && raceP.traits ? raceP.traits : {};
    // what you are made of comes from the race; the shape (four legs, wings out) from the form you are in now
    const t = raceP && raceP.now && raceP.now.traits ? raceP.now.traits : base;
    // SYS-13: the race and its race-like brackets, not a job in the brackets ("Human (Spirit Mage)" is a living human)
    const name = String(raceP ? `${raceP.top} ${raceLineageKept(raceP.lineage).join(' ')}` : '').toLowerCase();
    const undead = !!base.undead || /\b(undead|skeleton|lich|zombie|ghoul|wight|death knight|revenant|vampire)\b/.test(name);
    const construct = /\b(golem|construct|automaton|homunculus|doll)\b/.test(name);
    const spirit = base.plan === 'spirit' || /\b(spirit|ghost|wraith|phantom|elemental)\b/.test(name);
    const slime = base.plan === 'slime' || !!base.slime;
    const quad = t.plan === 'beast' || t.plan === 'dragon' || t.plan === 'centaur';
    const out = (p) => !!t[p] && !t[p + 'Hidden'];          // a part tucked away cannot be hurt or used
    // the pieces the body figure draws (Glass HUD M2, contract §c6): display only, never told to the model; set only when the
    // race has them out
    const look = {};
    if (out('ears')) look.ears = t.ears;
    if (out('wings') && typeof t.wings === 'string') look.wingKind = t.wings;   // feather, bat or insect
    if (out('horns') && t.hornKind) look.hornKind = t.hornKind;
    if (out('tail') && t.tails > 1) look.tails = t.tails;
    if (out('tail') && t.tail === 'stinger') look.stinger = true;
    for (const k of ['fins', 'gills', 'antennae', 'tusks']) if (t[k]) look[k] = true;
    if (t.arms) look.arms = t.arms;
    return { ...look, plan: t.plan || (slime && !(raceP && raceP.now && raceP.now.form !== 'own') ? 'slime' : 'humanoid'), quad, wings: out('wings'), tail: out('tail'), horns: !!t.horns, hornsOut: out('horns'), undead, construct, spirit, slime,
        form: raceP && raceP.now ? raceP.now.form : 'own', formLabel: raceP && raceP.now ? raceP.now.formLabel : null,
        bleeds: !(undead && !/vampire/.test(name)) && !construct && !spirit && !slime, pains: !undead && !construct, fears: !undead && !construct, tires: !undead && !construct && !spirit,
        eats: !undead && !construct && !spirit, bones: !slime && !spirit, name: raceP ? raceP.top : null,
        // BP-1: four legs and hands are two things: a centaur has four legs and a person's arms and hands; a beast or a dragon has no hands
        hands: !(quad && t.plan !== 'centaur'),
        dragon: /\b(dragons?|drakes?|wyrms?|wyverns?|dragonkin|dragonoid|dragonewt|ryujin)\b/.test(name),   // drawn with dragon horns, wings and tail
        // the weather in the body: the dead, spirits and constructs feel none; fire and ice keep to their own side
        coldProof: undead || construct || spirit || /\b(ice|frost|snow|winter|yeti|glacier|cryo|frost giant|white dragon)\b/.test(name),
        heatProof: undead || construct || spirit || /\b(fire|flame|salamander|ifrit|efreet|phoenix|lava|magma|infernal|red dragon|hellhound|demon)\b/.test(name) };
}
/** the weather where you are, from the HUD's Weather line (°C or °F) and the companion's temperature. Indoors takes the edge off. */
const HL_INSIDE_RE = /\b(room|hall|library|house|home|inn|tavern|kitchen|corridor|office|cabin|tent|cave|inside|indoors|bedroom|study|chamber|mansion|manor|castle|keep|tower|dorm|dormitory|classroom|school|shop|store|church|temple|chapel|lab|laboratory|bunker|ship|train|carriage|barracks|cell|vault|tomb|crypt|throne|palace|guild|bath|infirmary|clinic|hospital|apartment|flat|farmhouse|barn|shelter|nazarick|lounge|cafeteria|gym|bar)\b/;
function hlEnvOf(e) {
    const d = (e && e.d) || {}, hud = e && e.hud;
    let tC = null, feels = null, words = '';
    if (hud) {
        let wl = null;
        try { wl = worldLines(hud).find(l => /(?:^|\|\s*)(?:[^\p{L}\s]\s*)?Weather\s*:/iu.test(l)) || null; } catch { wl = null; }
        if (wl) {
            words = wl;
            const m = wl.match(/(-?\d+(?:[.,]\d+)?)\s*°\s*([CF])?/i);
            if (m) { tC = Number(m[1].replace(',', '.')); if (/f/i.test(m[2] || '')) tC = (tC - 32) * 5 / 9; }
        }
    }
    if (Number.isFinite(Number(d.tempC)) && d.tempC !== null) tC = Number(d.tempC);
    if (isPlainObject(d.wx) && Number.isFinite(Number(d.wx.feelsC)) && d.wx.feelsC !== null) feels = Number(d.wx.feelsC);
    if (tC === null && feels === null) return null;
    const place = hud && Array.isArray(hud.location) ? hud.location.slice(-2).join(' ').toLowerCase() : '';
    const inside = HL_INSIDE_RE.test(place);
    const wet = !inside && /\b(rain|snow|sleet|storm|drizzle|downpour|blizzard|hail|showers?|wet|soak)/i.test(words);
    let f = feels !== null ? feels : tC;
    if (inside) f = f + (18 - f) * 0.7;
    else if (wet && f < 15) f -= 4;
    f = Math.round(f * 10) / 10;
    return { tC: tC === null ? null : Math.round(tC), feels: f, wet, inside, cold: f <= 5 && (wet || f <= 0), freezing: f <= -10, hot: f >= 32, scorching: f >= 38 };
}
/** time out in the cold or the heat adds up; shelter and a fire take it back off. A long skip counts three hours at most. */
function hlExpose(S, mins, cfg, bio) {
    const m = Math.min(mins, 180), env = S.env;
    if (!cfg.temp || !env) { S.coldMin = Math.max(0, S.coldMin - 2 * m); S.heatMin = Math.max(0, S.heatMin - 2 * m); return; }
    if (env.cold && !bio.coldProof) S.coldMin = Math.min(600, S.coldMin + m * (env.freezing ? 2 : env.wet ? 1.5 : 1)); else S.coldMin = Math.max(0, S.coldMin - 2 * m);
    if (env.hot && !bio.heatProof) S.heatMin = Math.min(600, S.heatMin + m * (env.scorching ? 2 : 1)); else S.heatMin = Math.max(0, S.heatMin - 2 * m);
}

/** The HUD of the newest reply that has one, or null. */
function hlLastHud(chat) {
    const tl = hmsTimeline(chat);
    return tl.length ? tl[tl.length - 1].hud : null;
}
const hlClamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
/**
 * RV-2: a bleed that is not an artery slows down by itself: linearly from its start rate (% of the blood an hour) to nothing over
 * its clot time (minutes), counted from when that bleed started. Light 4 over 120 (4 in all), moderate 10 over 300 (25), heavy 28 over 300 (70);
 * a level-4 bleed without an artery counts as heavy. The one table to change that rule.
 */
const HL_BLEED = [null, [4, 120], [10, 300], [28, 300], [28, 300]];
/** the blood (%) a bleed of level `lv` takes between its ages `a1` and `a2` (minutes since it started) */
function hlBleedLoss(lv, a1, a2) {
    const c = HL_BLEED[lv];
    if (!c) return 0;
    const T = c[1], x = Math.min(T, Math.max(0, a1)), y = Math.min(T, Math.max(0, a2));
    return c[0] * ((y - x) - (y * y - x * x) / (2 * T)) / 60;
}
/** the rate (% an hour) of a bleed of level `lv` at `age` minutes */
function hlBleedRate(lv, age) { const c = HL_BLEED[lv]; return !c || age >= c[1] ? 0 : c[0] * (1 - Math.max(0, age) / c[1]); }
/** Run the clocks for `mins` minutes of story time. */
function hlTick(S, mins, cfg, bio, affl, exert, bloodOnly = false) {
    if (!(mins > 0)) return;
    const h = Math.min(mins, 14 * 1440) / 60, now = S.now;
    // exertion counts for the hour after the reply that reported it, not for a whole night after
    const exH = Math.min(h, 1), ex = 1 + ((exert === 'heavy' ? 1 : exert === 'light' ? 0.3 : 0) * exH) / Math.max(h, 0.01);
    if (cfg.blood && bio.bleeds) {
        let rate = 0;
        for (const a of affl) {
            const w = S.wounds[a.key] || {};
            const dr = w.dressing || a.dressing;
            // an open artery: a tourniquet stops a limb's, never a junction's (neck, chest, groin); pressure slows it for
            // about two hours while it clots; stitches close it. Two hours at most per gap: a story that skips on has dealt with it.
            if (a.artery && !w.healed && !a.prosthetic) {
                if (dr === 'stitched' || dr === 'cauterized' || (dr === 'tourniquet' && !a.artery.junction)) continue;
                const hb = Math.min(h, 2);
                if (dr === 'clean' || dr === 'dirty') { const since = (now - mins) - (w.dressedAt ?? (now - mins)); rate += 10 * Math.max(0, Math.min(hb, (120 - since) / 60)); }
                else rate += 60 * hb;
                continue;
            }
            const bl = w.reopened ? Math.max(1, a.bleed) : a.bleed;
            if (!bl || dr === 'tourniquet' || ((dr === 'clean' || dr === 'dirty' || dr === 'stitched' || dr === 'cauterized') && !w.reopened)) continue;
            const at = w.bleedAt ?? w.first ?? (now - mins);      // when this bleed started (RV-2); a hand-made record has no clock of its own: it starts at the gap
            rate += hlBleedLoss(Math.min(4, w.bleedLv || bl), (now - mins) - at, now - at);
        }
        S.bleeding = rate > 0;
        S.blood = hlClamp(S.blood - rate, 5);
        if (rate === 0) S.blood = hlClamp(S.blood + 3 * h * (cfg.food && (S.hydration < 50 || S.energy < 50) ? 0.25 : 1));
    }
    // REV-3: where the bot's HUD keeps the body, only the blood runs here (a wound the HUD still lists as raw bleeds on from its first sighting, and slows down: RV-2); the HUD is the clock for the rest
    if (bloodOnly) return;
    // a long skip between replies is ordinary life: meals happen, and ten hours or more holds a night's sleep
    const lived = Math.min(h, 6);
    if (cfg.food && bio.eats) {
        // heat doubles the thirst, food poisoning drains water and food
        const hot = S.env && S.env.hot && !bio.heatProof && cfg.temp ? 2 : 1, fp = (S.foodpois || 0) > 0 ? 1.8 : 1;
        S.hydration = hlClamp(S.hydration - 2.5 * lived * ex * hot * fp); S.energy = hlClamp(S.energy - 1.1 * lived * ex * fp);
        // ten hours or more between replies: ordinary meals and drinks happened in it
        if (h >= 10) { S.hydration = Math.max(S.hydration, 90); S.energy = Math.max(S.energy, 85); }
        // a skip of three hours or more ("after school", "the walk to town") is ordinary life too: it never leaves you
        // thirsty or hungry by itself
        else if (h >= 3) { S.hydration = Math.max(S.hydration, 62); S.energy = Math.max(S.energy, 58); }
    }
    // after a long skip, awake since this morning's waking (about 07:00), at most a full day's 16 hours
    if (cfg.sleep && bio.tires) S.awake = h >= 10 ? Math.min(16, ((((now % 1440) + 1440) % 1440) / 60 - 7 + 24) % 24) : S.awake + h;
    if (S.pk > 0) S.pk = Math.max(0, S.pk - mins);
    if (S.adr > 0) { if (mins >= S.adr) S.crash = 45; S.adr = Math.max(0, S.adr - mins); }
    else if (S.crash > 0) S.crash = Math.max(0, S.crash - mins);
    if (cfg.stamina) { S.legStam = hlClamp(S.legStam + 40 * h); S.armStam = hlClamp(S.armStam + 40 * h); }
    if (cfg.stress) S.stress = hlClamp(S.stress + (S.awake > 36 ? 3 * h : -1.5 * h));
    if (cfg.hygiene) for (const a of affl) {
        const w = S.wounds[a.key];
        if (!w || w.dressedAt == null || !['clean', 'dirty'].includes(w.dressing)) continue;
        const dirtyAfter = (a.bleed || exert === 'heavy') ? 12 * 60 : 24 * 60;
        if (now - w.dressedAt > dirtyAfter) w.dressing = 'dirty';
        if (w.dressing === 'dirty' && now - w.dressedAt > dirtyAfter + 12 * 60 && ['cut', 'deep', 'bite', 'burn', 'lodged'].includes(a.kind)) { w.infected = true; if (w.infectedAt == null) w.infectedAt = w.dressedAt + dirtyAfter + 12 * 60; }
        // W2: an infected wound left dirty for a day more turns necrotic; only healing (a healer, magic) ends it, and cleaning does not
        if (w.infected && w.infectedAt != null && w.dressing === 'dirty' && now - w.infectedAt > 24 * 60) w.necrotic = true;
    }
}
/** zones a tourniquet can go on: a limb, never the neck, chest, stomach, head or a wing */
const hlTourniquetZone = (z) => /_(upper_arm|forearm|hand|thigh|shin|foot)$/.test(String(z || ''));
const HL_CARE = { bandage: 'clean', dressing: 'clean', dress: 'clean', change_dressing: 'clean', clean: 'clean', disinfect: 'clean', splint: 'splint', tourniquet: 'tourniquet', stitch: 'stitched', suture: 'stitched', sew: 'stitched', cauterize: 'cauterized', cauterise: 'cauterized', sear: 'cauterized', burn_shut: 'cauterized' };
// W6: the act words that put a joint back
const HL_REDUCE_RE = /^(reduc(e|ed|ing|tion)|set|setting|pop(ped)?_back|put(_it)?_back)(?![a-z])/;
function hlCare(S, affl, act, where, at) {
    const a0 = String(act || '').toLowerCase().replace(/[\s-]+/g, '_');
    if (/painkill|pill|analges|morphine/.test(a0)) { S.pk = 240; if (Array.isArray(S.pkDoses)) S.pkDoses.push(at); return; }
    if (/adrenal|stim/.test(a0)) { S.adr = 20; S.stims = (S.stims || 0) + 1; return; }
    // the Treat tray's water and food
    if (/^(drink|drank|water)/.test(a0)) { S.hydration = hlClamp(S.hydration + 45); return; }
    if (/^(eat|ate|food|meal)/.test(a0)) { S.energy = hlClamp(S.energy + 40); return; }
    const zoneKey = HL_ZONE[String(where || '')] ? String(where) : null;      // the Treat tray's Put it back names its joint by its own zone key: the words of a four-legged body or a slime do not map back
    const z = zoneKey || hlZoneOf(where).zone, wk = lockKey(where || '');
    const hits = affl.filter(a => (z && a.zone === z) || (wk && a.key.includes(wk)));
    // W6: putting a joint back (from the story, or from the Treat tray's "Put it back" button); only a dislocated joint is reduced, and a splint does not do it
    if (HL_REDUCE_RE.test(a0)) {
        // a zone key (the button) reduces exactly that joint, and nothing if it is not out of its socket; the story's own words map as before, and when nothing maps the first joint
        const outs = zoneKey ? affl.filter(x => x.zone === zoneKey && x.kind === 'dislocated') : hits.length ? hits.filter(x => x.kind === 'dislocated') : affl.filter(x => x.kind === 'dislocated').slice(0, 1);
        for (const a of outs) (S.wounds[a.key] || (S.wounds[a.key] = { first: at })).reduced = true;
        return;
    }
    for (const a of hits.length ? hits : affl.filter(a => a.state === 'raw').slice(0, 1)) {
        const w = S.wounds[a.key] || (S.wounds[a.key] = { first: at });
        if (/heal|magic|potion|cure/.test(a0)) { w.healed = true; continue; }
        if (/remove|tweez|extract|pull/.test(a0)) { w.unlodged = true; continue; }
        const d = HL_CARE[a0] || (/bandag|wrap|gauze|cloth/.test(a0) ? 'clean' : /^(cauteri[sz]|sear(ed|ing)$|burn(ed|ing)?_shut)/.test(a0) ? 'cauterized' : null);
        if (!d) continue;
        // W1: only an open wound can be seared shut
        if (d === 'cauterized' && !HL_BLEEDS.has(a.kind)) continue;
        if (d === 'cauterized') { w.seared = true; w.sears = (w.sears || 0) + 1; }      // sears: how many Treats seared it (the burn's reply is the latest one's, 4C/C)
        if (d === 'clean') { w.infected = false; w.infectedAt = null; if (Math.max(a.bleed || 0, w.bleedMax || 0) >= 2 && !w.dressedAt && HL_BLEEDS.has(a.kind)) w.freshUntil = at + 30; }
        if (d === 'splint' && a.kind !== 'fracture' && a.kind !== 'sprain') continue;
        if (d === 'tourniquet' && !hlTourniquetZone(a.zone)) continue;
        w.dressing = d; w.dressedAt = at; w.reopened = false;
    }
}

/** organs. The usual ones for a body of flesh, and the race's own (a Gate, the horns, a core, a third eye). */
const HL_ORGANS = [['brain', 'Brain', 'head'], ['r_eye', 'Right eye', 'head'], ['l_eye', 'Left eye', 'head'], ['r_ear', 'Right ear', 'head'], ['l_ear', 'Left ear', 'head'],
    ['heart', 'Heart', 'chest'], ['r_lung', 'Right lung', 'chest'], ['l_lung', 'Left lung', 'chest'], ['liver', 'Liver', 'stomach'], ['stomach', 'Stomach', 'stomach'],
    ['spleen', 'Spleen', 'stomach'], ['kidneys', 'Kidneys', 'stomach'], ['guts', 'Guts', 'stomach']];
const HL_ORGAN_RE = [
    ['eye', /\b(?:(left|right)\s+)?eye(?:ball)?(s)?\b/], ['ear', /\b(?:(left|right)\s+)?ear(?:drum)?(s)?\b/], ['brain', /\bbrain\b|\bskull fracture\b/],
    ['heart', /\bheart\b(?!\s*stone)/], ['lung', /\b(?:(left|right)\s+)?lung(s)?\b|\bpneumothorax\b/], ['liver', /\bliver\b/], ['kidneys', /\bkidneys?\b/],
    ['spleen', /\bspleen\b/], ['stomach', /\b(?:ruptured|perforated|punctured|torn|pierced)\s+stomach\b|\bstomach (?:lining|wall)\b/], ['guts', /\b(?:intestines?|bowels?|guts?)\b/],
    ['gate', /\bgate\b/], ['horns', /\bhorn(?:s)?\b|\bhornless\b/], ['core', /\bheart ?stone\b|\bmagic ?stone\b|\bcore\b/], ['third_eye', /\bthird eye\b|\bevil eye\b/],
];
const HL_ORGAN_RANK = { ok: 0, hidden: 0, out: 0, hurt: 1, damaged: 2, broken: 3, lost: 3 };
function hlOrganStatus(text, sev, kind, state) {
    const t = String(text || '').toLowerCase();
    if (kind === 'amputated' || /\b(lost|gone|gouged|put out|destroyed|removed|torn out|ripped out|plucked out|cut out|missing|blinded|blind in)\b/.test(t) || /\beyes?\b[^.]{0,20}\bburn(?:t|ed)? out\b/.test(t)) return 'lost';
    if (/\b(broken|snapped|shattered|burn(?:t|ed)? out|severed|torn off|sealed shut)\b|\bhornless\b/.test(t)) return 'broken';
    if (state === 'permanent') return 'damaged';
    return sev >= 2 || /\b(ruptur\w*|punctur\w*|pierc\w*|collaps\w*|burst|crack\w*|overload\w*|torn)\b/.test(t) ? 'damaged' : 'hurt';
}
/** Each organ's state now, from the wounds, the HUD's conditions and the race line. */
function hlOrgans(affl, conds, bio, raceP, shapeNow) {
    const list = [];
    const flesh = bio.bleeds && !bio.slime && !bio.spirit && !bio.construct;
    if (flesh) for (const [key, label, zone] of HL_ORGANS) list.push({ key, label, zone, status: 'ok', why: null, special: false });
    for (const o of (raceP && Array.isArray(raceP.special) ? raceP.special : [])) list.push({ key: o.key, label: o.label, zone: o.key === 'horns' || o.key === 'third_eye' ? 'head' : 'chest', status: 'ok', why: null, special: true, what: o.what || null });
    if (bio.slime && !list.some(o => o.key === 'core')) list.push({ key: 'core', label: 'Core', zone: 'chest', status: 'ok', why: null, special: true, what: 'the body’s life sits in it' });
    const set = (key, status, why) => { const o = list.find(x => x.key === key); if (o && HL_ORGAN_RANK[status] > HL_ORGAN_RANK[o.status]) { o.status = status; o.why = why; } };
    const hit = (text, sev, kind, state) => {
        const t = String(text || '').toLowerCase();
        for (const [k, re] of HL_ORGAN_RE) {
            const m = t.match(re);
            if (!m) continue;
            if (k === 'eye' && /\b(third|evil) eye\b/.test(t)) continue;
            if (k === 'heart' && /\bheart ?stone\b/.test(t)) continue;
            if (k === 'core' && !list.some(o => o.key === 'core')) continue;
            if (k === 'gate' && !list.some(o => o.key === 'gate')) continue;
            if (k === 'brain' && /\bconcuss/.test(t) && sev < 2) continue;
            const st = hlOrganStatus(t, sev, kind, state);
            const why = String(text).trim().slice(0, 60);
            if (k === 'eye' || k === 'ear' || k === 'lung') {
                const both = !!m[2] || /\bboth\b/.test(t) || (k === 'eye' && /\bblind(ed)?\b(?! in)/.test(t) && !m[1]);
                const sides = m[1] ? [m[1][0]] : both ? ['l', 'r'] : [list.find(o => o.key === `r_${k}`) && HL_ORGAN_RANK[list.find(o => o.key === `r_${k}`).status] > 0 ? 'l' : 'r'];
                for (const s of sides) set(`${s}_${k}`, st, why);
            } else set(k, st, why);
        }
    };
    for (const a of affl) if (a.state !== 'healed') hit(`${a.where || ''} ${a.text}`, a.sev, a.kind, a.state);
    for (const c of conds || []) {
        const sev = /critical|extreme|total|destroy/i.test(c.stage || '') ? 3 : /severe/i.test(c.stage || '') ? 2 : /moderate/i.test(c.stage || '') ? 1 : 0;
        if (!/damag|injur|hurt|wound|broken|crack|burn|ruptur|punctur|pierc|loss|lost|blind|deaf|fail|strain|overload|bleed|infect|sever|torn|seal|collaps|shatter|snapp|hornless|gone|missing/i.test(c.name)) continue;
        hit(`${c.name} ${c.stage || ''}`, sev, null, null);
    }
    // a dragon's horns, named in its entry or not
    if (bio && bio.dragon && !list.some(o => o.key === 'horns') && shapeNow && shapeNow.traits && shapeNow.traits.horns) list.push({ key: 'horns', label: 'Horns', zone: 'head', status: 'ok', why: null, special: true, what: null });
    // the horns: hidden, out or broken, as the race card has them
    const hn = list.find(o => o.key === 'horns');
    if (hn && shapeNow && shapeNow.shown && shapeNow.shown.horns) {
        if (shapeNow.shown.horns === 'broken') set('horns', 'broken', 'the race line: broken');
        else if (hn.status === 'ok') hn.status = shapeNow.shown.horns;
    }
    return list;
}

// ── Design 3 (4C/C): where a wound came from (C2), a wound moved to another body part by hand (C3: hlFold's `mk`) and the zone check (C1) ──
/**
 * C1: the harms with no single part by nature. A wound of one of these kinds (or a blast) with no part in its words is not warned about:
 *   sick (an illness is in the whole body), venom (a poison is in the blood), infection (it spreads; the words name no part), internal (damage inside the trunk is
 *   no one drawn part), other (a generic harm: dazed, a blast, exhaustion, a bleed). A concussion is not here: hlZoneOf places it on the head by its name.
 */
const HL_WHOLE_BODY = new Set(['sick', 'venom', 'infection', 'internal', 'other']);
const HL_WOUND_LINE_RE = /^\s*(?:[^\p{L}\p{N}\s]\s*)?(injuries|injury|wounds?)\s*:/iu;
/** The HUD line that lists a wound the HUD keeps (prov.line and prov.quote): the Injuries line that holds its words; null when none does. */
function hlWoundLine(hud, w) {
    const on = (re) => hud.lines.find(x => x && x.block !== 'fence' && re.test(x.text) && (x.text.includes(w.text) || x.text.includes(w.name)));
    return hud && Array.isArray(hud.lines) ? on(HL_WOUND_LINE_RE) || on(HMS_COND_LINE_RE) || null : null;
}
/**
 * C3: the wound moves a reply sees: the ones anchored to it and to the replies before it, as movesNow replays them (order, last wins, undo). movesNow runs once for each
 * distinct place the moves are anchored at (few), on the chain up to it, and a reply takes the map of the latest of those at or before its own place. Returns fn(e): e a
 * story entry of the chain (a reply that is not on the shown chain sees none), or null for the whole chain.
 */
function hlMovesAt(st, chain) {
    const at = new Map(chain.map((c, i) => [c.msgId, i]));
    const all = movesNow(st, chain, 'wound'), none = new Map();
    if (!all.size) return () => none;
    const shown = new Map(chain.map(c => [c.msgId, c.swipeId]));
    const places = [...new Set(movesOps(st).filter(op => isPlainObject(op) && op.kind === 'wound' && moveOnChain(op, shown)).map(op => at.get(op.msgId)))].sort((a, b) => a - b);
    const maps = new Map(places.map(i => [i, movesNow(st, chain.slice(0, i + 1), 'wound')]));
    return (e) => {
        if (!e) return all;
        const i = at.get(e.msg.id);
        if (i === undefined) return none;
        let best = -1;
        for (const q of places) { if (q <= i) best = q; else break; }
        return best < 0 ? none : maps.get(best);
    };
}
/**
 * C1: does this body have a part for the zone? The same answer as the player's figure (150 hlFigureOf, target(): HL_PLANS, its folds and
 * its wings and tail rules): every plan draws or folds the 17 limb and trunk zones; wings only on a body that has them out; a tail on a
 * body that has one, and on the serpent, naga, insect and spirit plans, which draw or fold it whatever the race says. The drift test is
 * tests/regress/4c-C1-wound.test.mjs.
 */
function hlZonePlace(bio, zone) {
    if (!zone || !HL_ZONE[zone]) return false;
    const b = bio || {};
    if (b.plan === 'slime') return true;                                  // one body: every wound lands on it
    if (zone === 'l_wing' || zone === 'r_wing') return !!b.wings;
    if (zone === 'tail') return ['serpent', 'naga', 'insect', 'spirit'].includes(b.plan) || !!b.tail;
    return true;
}

/** The limbs a HUD's Condition line names as lost ("Amputated (left forearm, bandaged)", "Missing lower leg"), each as { c: the condition, a: the
 *  wound it is }. With no state said it is an old loss. A lost eye or finger stays a condition, and so does a limb that lost its blood or feeling. */
function hlLostOnCond(hud) {
    return hmsReadSystems(hud).conditions.filter(c => hlKindOf(c.text) === 'amputated' && !/\b(circulation|blood (flow|supply)|feeling|sensation)\b/i.test(c.text)).map(c => {
        const tag = hmsWoundTag(c.text);
        return { c, a: hlAffliction(c.text, { state: tag === 'raw' || tag === 'treated' ? tag : 'permanent', source: 'hud' }) };
    }).filter(({ a }) => hlLimbKey(a.zone) && !a.piece);
}
/** True when the lost limb x takes the limb of a with it: the same one, or the arm or leg that a hand or foot is on. A side nobody named fits both. */
function hlTakesLimb(x, a) {
    if (x.kind !== 'amputated' || x.piece) return false;
    const limb = (w) => String(hlLimbKey(w.zone) || '').replace(x.sided && a.sided ? '' : /^[lr]_/, ''), own = limb(a);
    return [own, own.replace('hand', 'arm').replace('foot', 'leg')].includes(limb(x));
}

/** Walk the replies on the live path (swipes and Return by Death rewinds followed) and keep the body. */
function hlFold(chatId, chat, st, opt = {}) {
    const cfg = hlCfg();
    if (!cfg.on) return null;
    const read = !injActive(chat);
    const tl = hmsTimeline(chat);
    const lastHud = tl.length ? tl[tl.length - 1].hud : null;
    if (!lastHud) return null;
    let raceP = null;
    try { raceP = cfg.race ? (opt.race !== undefined ? opt.race : racePanel(chatId, lastHud)) : null; } catch { raceP = null; }
    try { if (raceP && !raceP.now) raceP = { ...raceP, now: raceNow(chatId, chat, st, raceP, lastHud) }; } catch { /* the race's own shape */ }
    const bio = cfg.race ? hlBiology(raceP) : hlBiology(null);
    const S = { now: 0, blood: 100, hydration: 100, energy: 100, awake: 2, stress: 0, sanity: null, pk: 0, adr: 0, crash: 0, legStam: 100, armStam: 100, stims: 0, strain: [], wounds: {}, bleeding: false, notes: [],
        env: null, coldMin: 0, heatMin: 0, pkDoses: [], venom: 0, sick: 0, foodpois: 0, withdrawal: 0, tinnitus: 0 };
    let prev = null, affl = [], exert = null;
    const { live } = simReplies(chat, opt.excludeId || null);
    // Design 3: where each wound came from (the reply that first lists it on the shown chain), and this chat's moves of wounds to other parts
    const chain = storyChain(chat, { excludeId: opt.excludeId || null });
    // this chat's wound moves hold from the reply they were made on: a reply sees the moves anchored to it and to the replies before it (the chain up to it). e null: the whole chain
    const movesFor = hlMovesAt(st, chain);
    const made = new WeakMap();           // the input each wound of this fold was built from: a wound a reply only carries on is built again from it
    /** hlAffliction for the wound the story gave, on the part it was moved to when it was (key: the wound's key when it is not the words'). */
    const mk = (e, text, o, key = null) => {
        const k = key || lockKey(`${o.where || ''} ${text}`).slice(0, 80), to = movesFor(e).get(k);
        let a;
        if (!to || !HL_ZONE[to]) a = hlAffliction(text, o);
        else {
            const from = hlZoneOf(`${o.where || ''} ${text}`).zone || null;
            a = hlAffliction(text, { ...o, zone: to });
            if (from !== to) a.moved = { from, to };
        }
        made.set(a, { text, o, k });
        return a;
    };
    /** A reply that lists no wounds carries the last list on: a wound moved after it is built again on its new part (or back on its own). */
    const carry = (list, e) => list.map(a => {
        const m = made.get(a);
        if (!m) return a;
        const want = movesFor(e).get(m.k), now = a.moved ? a.moved.to : null;
        if ((HL_ZONE[want] ? want : null) === now) return a;
        const b = mk(e, m.text, m.o, m.k);
        b.prov = a.prov;
        if (!!a.artery === !!b.artery) b.bleed = a.bleed;
        return b;
    });
    // where each wound came from: the first reply of the unbroken stretch of replies that list it (a wound that healed and came back points at its return)
    const run = new Map();
    const seenIn = (a, e, src, line, quote) => { if (!run.has(a.key)) run.set(a.key, provOf(src, line, null, e.msg.id, chain, quote)); a.prov = run.get(a.key); return a; };
    const endRuns = () => { for (const k of [...run.keys()]) if (!affl.some(x => x.key === k)) run.delete(k); };
    // the reply a wound was seared shut after (its Treat op's reply, or the story's care), and whose act it was
    const searAt = new Map(), searSeen = new Map();
    const noteSear = (e, src) => { for (const [k, w] of Object.entries(S.wounds)) if ((w.sears || 0) > (searSeen.get(k) || 0)) { searSeen.set(k, w.sears); searAt.set(k, { msgId: e.msg.id, src }); } };
    for (const e of live.slice(-300)) {
        const d = e.d || {};
        // read mode: the wounds this reply's HUD lists (the bot's own word)
        const readNow = read ? (e.hud ? hmsReadWounds(e.hud).filter(w => w.cls !== 'healed').map(w => [mk(e, w.name, { state: /permanent/i.test(w.tag) ? 'permanent' : /treated|bandag|splint|stitch|regenerating/i.test(w.tag) ? 'treated' : /heal/i.test(w.tag) ? 'healed' : 'raw', source: 'hud' }), w]).filter(([a]) => a.state !== 'healed').map(([a, w]) => { const l = hlWoundLine(e.hud, w); return seenIn(a, e, 'hud', l ? hudLineNo(e.hud, l.key) : null, l ? l.text : null); }) : affl) : null;
        // the clocks run only where the extension keeps the body; where the bot does, its HUD is the clock (the blood alone runs, REV-3: while a wound stays listed as raw on both sides of a gap)
        if (e.clock != null) {
            S.now = e.clock;
            if (prev != null && e.clock > prev) { hlTick(S, e.clock - prev, cfg, bio, read ? affl.filter(a => readNow.some(c => c.key === a.key && c.state === 'raw')) : affl, exert, read); hlExpose(S, e.clock - prev, cfg, bio); }
            prev = e.clock;
        }
        const env = hlEnvOf(e);                                              // the weather of this reply runs until the next
        if (env) S.env = env;
        // sanity as the model reports it with your own state ("you": … "sanity": 0..100), both ways (it is not a wound)
        const ys = e.d && isPlainObject(e.d.survival) ? (numOrNull(e.d.survival.sanity) ?? NaN) : NaN;   // null is "not reported", not 0 (REV-1)
        if (Number.isFinite(ys)) S.sanity = hlClamp(ys);
        else if (e.d && isPlainObject(e.d.body) && Number.isFinite(Number(e.d.body.sanity))) S.sanity = hlClamp(Number(e.d.body.sanity));
        // the harm on the body at this reply
        if (read) {
            affl = readNow;
        } else if (Array.isArray(d.injuries)) {
            affl = d.injuries.filter(r => r && r.status !== 'scar').map(r => {
                const a = mk(e, r.what || '', { where: r.where, kind: ['wound', 'other', 'internal'].includes(r.kind) && hlKindOf(r.what || '') !== 'other' ? null : r.kind === 'wound' ? 'cut' : r.kind, severity: r.severity, state: r.status === 'permanent' ? 'permanent' : r.status, bleed: r.bleed, dressing: r.dressing, source: 'sim' });
                // REV-4: a wound listed again without "bleed" keeps the bleed of its last report, not a new guess from its severity
                const was = S.wounds[a.key];
                if ((r.bleed === undefined || r.bleed === null || r.bleed === '') && was && was.lastBleed != null && a.state === 'raw' && !a.artery) a.bleed = was.lastBleed;
                return seenIn(a, e, 'story', null, null);
            });
        }
        if (read ? !e.hud : !Array.isArray(d.injuries)) affl = carry(affl, e);
        endRuns();
        for (const a of affl) {
            const w = S.wounds[a.key] || (S.wounds[a.key] = { first: S.now });
            // RV-2: a new bleed starts its curve when the model raises the level (the first sighting counts as a raise); the same level
            // goes on, a lower one switches to the lower curve at the same age, so the loss never jumps
            if (!a.artery) { const eff = Math.min(4, w.reopened ? Math.max(1, a.bleed) : a.bleed), was = w.bleedLv || 0; if (eff > was) { w.bleedAt = S.now; w.bleedLv = eff; } else if (eff < was) w.bleedLv = eff; }
            w.bleedMax = Math.max(w.bleedMax || 0, a.bleed || 0, a.kind === 'deep' || a.kind === 'lodged' ? 2 : 0);
            if (!read) w.lastBleed = a.bleed;
            // tended this reply: a dressing goes on; a wound that bled hard is a fresh wound for half an hour
            if (a.state !== 'raw' && w.dressedAt == null && !read) { w.dressedAt = S.now; w.dressing = a.state === 'splinted' ? 'splint' : 'clean'; if (w.bleedMax >= 2 && HL_BLEEDS.has(a.kind)) w.freshUntil = S.now + 30; }
        }
        exert = null;
        const b = isPlainObject(d.body) ? d.body : null;
        if (b && !read) {
            exert = ['none', 'light', 'heavy'].includes(b.exert) ? b.exert : null;
            if (b.ate) S.energy = hlClamp(S.energy + 40);
            if (b.drank) S.hydration = hlClamp(S.hydration + 45);
            const sl = Number(b.slept_h) || 0;
            if (sl > 0) S.awake = sl >= 6 ? 0 : Math.max(0, S.awake - sl * 3);
            if (b.painkiller) { S.pk = typeof b.painkiller === 'number' ? hlClamp(b.painkiller, 10, 720) : 240; S.pkDoses.push(S.now); }
            if (b.adrenaline) S.adr = 20;
            if (b.stim) S.stims += 1;
            if (Number.isFinite(Number(b.stress)) && cfg.stress) S.stress = hlClamp(S.stress + hlClamp(Number(b.stress), -30, 30));
            if (exert === 'heavy') {
                if (cfg.stamina) { S.legStam = hlClamp(S.legStam - 60); S.armStam = hlClamp(S.armStam - 40); }
                if (cfg.strain) { const limbs = String(b.limbs || 'legs'); for (const g of /all/.test(limbs) ? ['arm', 'leg'] : /arm/.test(limbs) ? ['arm'] : ['leg']) S.strain.push({ group: g, at: S.now + 8 * 60, until: S.now + 40 * 60 }); }
                for (const a of affl) { const w = S.wounds[a.key]; if (w && w.freshUntil && S.now <= w.freshUntil) { w.reopened = true; w.reopenedAt = S.now; w.freshUntil = null; if (!a.artery) { w.bleedAt = S.now; w.bleedLv = Math.min(4, Math.max(1, a.bleed)); } S.notes.push({ at: S.now, text: `${HL_ZONE[a.zone] ? HL_ZONE[a.zone].label.toLowerCase() : a.text}: the fresh wound tore open again` }); } }
            }
        }
        if (Array.isArray(d.care) && !read) for (const c of d.care.slice(0, 8)) if (isPlainObject(c)) hlCare(S, affl, c.act, c.where, S.now);
        noteSear(e, 'story');
        // your own care, from the Treat tray, at the reply it was given after
        for (const op of (st && st.health && Array.isArray(st.health.ops) ? st.health.ops : [])) {
            if (!opOnReply(op, e.msg)) continue;
            // a wound marked Healed or Treated by hand (both ways: it fixes a ghost injury the story forgot)
            if (op.mark) { const w = S.wounds[op.mark] || (S.wounds[op.mark] = { first: S.now }); if (op.as === 'healed') w.healed = true; else if (op.as === 'treated') { w.dressing = 'clean'; w.dressedAt = S.now; w.marked = 'treated'; w.reopened = false; } continue; }
            if (!read) hlCare(S, affl, op.act, op.where, S.now);
        }
        noteSear(e, 'you');
    }
    // manual injuries added in the Injuries card stay until healed; with no list on any reply, the card's list is the body
    const anyList = live.some(e => e.d && Array.isArray(e.d.injuries));
    // Permanent and Scar marks made on the Body card (the `injury` ops) reach the wound the model wrote too: Permanent stays on it, a scar is cosmetic and leaves the wounds
    if (!read && st && st.injuries && Array.isArray(st.injuries.list)) for (const r of st.injuries.list) {
        if (!r || (r.status !== 'permanent' && r.status !== 'scar') || !r.key) continue;
        const k = r.dupKey ? r.key : String(r.key).slice(0, 80), i = affl.findIndex(x => x.key === k);
        if (i < 0) continue;
        if (r.status === 'scar') affl.splice(i, 1); else affl[i].state = 'permanent';
    }
    if (!read && st && st.injuries && Array.isArray(st.injuries.list)) for (const r of st.injuries.list) {
        if (!r || r.status === 'scar' || (!r.manual && anyList)) continue;
        const a = mk(null, r.what || '', { where: r.where, kind: r.kind, severity: r.severity, state: r.status, source: 'you' }, r.dupKey ? r.key : null);
        if (r.dupKey) a.key = r.key;          // STA-6: two hand-added wounds that read alike stay two wounds
        a.prov = provOf(r.manual ? 'you' : 'story', null, null, r.sinceMsg, chain);
        if (!affl.some(x => x.key === a.key)) affl.push(a);
    }
    // a limb the latest HUD's Condition line names as lost is gone, whoever keeps the wounds; one that is lost among them already is there once
    for (const { c, a: own } of hlLostOnCond(lastHud)) {
        if (affl.some(x => hlTakesLimb(x, own))) continue;
        let from = tl[tl.length - 1], said = c;                              // the first reply of the run whose HUD lists it
        for (let i = tl.length - 2; i >= 0; i--) {
            const was = hlLostOnCond(tl[i].hud).find(x => hlTakesLimb(x.a, own));
            if (!was) break;
            from = tl[i]; said = was.c;
        }
        const a = mk(null, c.text, { state: own.state, source: 'hud' }), l = from.hud.lines.find(x => x.block !== 'fence' && HMS_COND_LINE_RE.test(x.text) && x.text.includes(said.text));
        a.prov = provOf('hud', l ? hudLineNo(from.hud, l.key) : null, null, from.msg.id, chain, l ? l.text : null);
        affl.push(a);
    }
    // the wounds' own state from the clocks
    for (const a of affl) {
        const w = S.wounds[a.key];
        if (!w) continue;
        if (w.healed) { a.state = 'healed'; a.bleed = 0; continue; }
        if (w.dressing) a.dressing = w.dressing;
        if (w.infected) a.infected = true;
        if (w.necrotic) { a.necrotic = true; a.infected = true; }
        // W6: a joint put back mends like a sprain, in a sprain's own words
        if (w.reduced && a.kind === 'dislocated') { a.kind = 'sprain'; a.reduced = true; }
        if (w.unlodged) a.lodged = false;
        if (w.reopened) { a.reopened = true; a.bleed = Math.max(a.bleed, 1); }      // how long it bleeds is the curve's (RV-2)
        if (w.freshUntil && S.now <= w.freshUntil) a.fresh = true;
        if (w.dressing === 'splint' && a.kind === 'fracture' && a.state === 'raw') a.state = 'splinted';
        if (['clean', 'dirty', 'stitched', 'tourniquet', 'cauterized'].includes(w.dressing) && !w.reopened) a.bleed = 0;
        if (w.dressing === 'tourniquet' && w.dressedAt != null && S.now - w.dressedAt > 120) a.tourniquetLong = true;
        a.since = w.first;
        // marked treated by hand; an artery under pressure oozes for about two hours, one under a tourniquet at a junction does not stop
        if (w.marked === 'treated' && a.state === 'raw') { a.state = a.kind === 'fracture' ? 'splinted' : 'treated'; a.bleed = 0; }
        // RV-2: a bleed whose curve has run out has stopped (no "bleeding", no clock); one still running carries its level and start for the clock
        if (!a.artery && a.bleed > 0) { const lv = Math.min(4, w.bleedLv || a.bleed), at = w.bleedAt ?? S.now; if (S.now - at >= HL_BLEED[lv][1]) a.bleed = 0; else Object.defineProperties(a, { bleedLv: { value: lv, writable: true }, bleedAt: { value: at, writable: true } }); }      // not enumerable: the clock reads them, the panel's wound does not carry them
        if (a.artery && a.state === 'raw' && !w.healed) {
            if (w.dressing === 'tourniquet' && a.artery.junction) a.bleed = 4;
            else if ((w.dressing === 'clean' || w.dressing === 'dirty') && !w.marked && w.dressedAt != null && S.now - w.dressedAt < 120) a.bleed = 2;
        }
    }
    // W1: searing a wound shut leaves a minor burn on its zone, for as long as the wound is listed
    for (const a of [...affl]) {
        const w = S.wounds[a.key];
        if (!w || !w.seared || w.healed || a.state === 'healed') continue;
        // the burn is on the part the wound is on now (a wound moved by hand: the part it was moved to); its reply is the one the sear was done after
        const burn = hlAffliction('Burn from searing the wound shut', { where: a.moved && HL_ZONE[a.zone] ? HL_ZONE[a.zone].label : a.where || (HL_ZONE[a.zone] ? HL_ZONE[a.zone].label : ''), kind: 'burn', severity: 'minor', state: 'raw', source: 'sim' });
        const sr = searAt.get(a.key);
        burn.prov = provOf(sr ? sr.src : 'you', null, null, sr ? sr.msgId : null, chain);
        if (!affl.some(x => x.key === burn.key)) affl.push(burn);
    }
    // a lost limb replaced by hand (a peg leg, a metal arm), and what the words already said
    const prosSet = st && st.health && isPlainObject(st.health.pros) ? st.health.pros : {};
    for (const a of affl) {
        if (a.kind !== 'amputated' || !a.zone) continue;
        const g = a.piece ? null : hlLimbKey(a.zone);
        const p = g && isPlainObject(prosSet[g]) ? prosSet[g] : null;
        if (p && p.kind) { const hit = HL_PROS.find(x => x[1] === p.kind) || HL_PROS[HL_PROS.length - 1]; a.prosthetic = { kind: p.kind, f: hit[2], broken: !!p.broken }; }
        if (a.prosthetic) { a.bleed = 0; a.artery = null; a.state = 'permanent'; a.limb = g; }
        else a.limb = g;
    }
    // what the wounds carry in the blood, and the ears ringing after a blast or a blow to the head
    for (const a of affl) {
        if (a.state === 'healed') continue;
        if (a.venom && a.state !== 'permanent') S.venom = Math.max(S.venom, Math.min(4, a.sev + 1));
        if (a.sick) S[a.foodpoison ? 'foodpois' : 'sick'] = Math.max(S[a.foodpoison ? 'foodpois' : 'sick'], Math.min(4, a.sev + 1));
        if (a.blast && a.zone === 'head' && a.since != null && S.now - a.since <= 60) S.tinnitus = Math.max(S.tinnitus, a.sev >= 2 ? 2 : 1);
    }
    // painkillers most days, then none for half a day: the crash
    if (cfg.sickness) { const recent = S.pkDoses.filter(t => S.now - t <= 3 * 1440); if (recent.length >= 3 && S.pk <= 0 && S.now - recent[recent.length - 1] >= 12 * 60) S.withdrawal = Math.max(S.withdrawal, recent.length >= 6 ? 2 : 1); }
    const live2 = affl.filter(a => a.state !== 'healed');
    // conditions on the latest HUD (both ways: they are the bot's, and they win)
    const conds = [];
    try {
        for (const c of hmsReadConditions(lastHud, hmsCfg())) {
            const r = hlCondRead(c.name, c.stage, c.rank, c.max);
            conds.push({ name: c.name, stage: c.stage, text: c.text, read: r });
            if (!r) continue;
            if (r.key === 'blood' || r.key === 'hydration' || r.key === 'energy') S[r.key] = Math.min(S[r.key], r.value);
            else if (r.key === 'awake') S.awake = Math.max(S.awake, r.value);
            else if (r.key === 'stress') S.stress = Math.max(S.stress, r.value);
            else if (r.key === 'sanity') S.sanity = Math.min(S.sanity ?? 100, r.value);
            else S[r.key] = Math.max(S[r.key] || 0, r.value);
        }
    } catch { /* no conditions line */ }
    // the HUD's own "Condition:" words that are a wound by another name
    if (read) for (const c of conds) if (!c.read && /\b(fractur|broken|sprain|burn|frostbit|concuss|lacerat|bleed)/i.test(c.name)) { const a = mk(null, `${c.name} ${c.stage || ''}`, { source: 'hud' }); a.prov = provOf('hud', null, null, tl[tl.length - 1].msg.id, chain); live2.push(a); }
    // a "Sanity:" line on the HUD is the bot's own word on it
    try { const sl = worldLines(lastHud).map(l => l.match(/(?:^|\|\s*)Sanity:\s*(\d{1,3})\s*(?:%|\/\s*(\d{1,3}))?/i)).find(Boolean); if (sl) S.sanity = hlClamp(sl[2] ? Math.round(100 * Number(sl[1]) / Number(sl[2])) : Number(sl[1])); } catch { /* none */ }
    const organs = hlOrgans(live2, conds, bio, raceP, raceP && raceP.now);
    const caps = hlCaps(S, live2, cfg, bio, organs);
    const fig = hlFigureOf(tl.map(x => x.hud).filter(Boolean), cfg);
    return { mode: read ? 'read' : 'sim', cfg, bio, S, affl: live2, conds, organs, figure: fig.figure, figureSrc: fig.src,
        temp: S.env ? { ...S.env, coldMin: Math.round(S.coldMin), heatMin: Math.round(S.heatMin), word: hlTempWord(S, bio, cfg) } : null, shape: raceP && raceP.now ? { form: raceP.now.form, formLabel: raceP.now.formLabel, shown: raceP.now.shown } : null, ...caps, race: raceP ? raceP.top : null, at: S.now, world: hudWorld(lastHud),
        build: cfg.tellSize ? hlBuildLine(st, lastHud, raceP, cfg, relKnow(chat, st).you()) : null };
}

/** which limb a zone belongs to, for prosthetics: l_arm, r_hand, l_leg, r_foot, l_wing, tail. */
function hlLimbKey(zone) {
    const z = String(zone || '');
    const s = z.startsWith('l_') ? 'l_' : z.startsWith('r_') ? 'r_' : '';
    if (/_hand$/.test(z)) return s + 'hand';
    if (/_(upper_arm|forearm)$/.test(z)) return s + 'arm';
    if (/_foot$/.test(z)) return s + 'foot';
    if (/_(thigh|shin)$/.test(z)) return s + 'leg';
    if (/_wing$/.test(z)) return s + 'wing';
    return z === 'tail' ? 'tail' : null;
}
function hlTempWord(S, bio, cfg) {
    const e = S.env;
    if (!e || !cfg.temp) return null;
    if (e.cold && !bio.coldProof) return S.coldMin >= 120 ? 'Hypothermia' : S.coldMin >= 30 ? 'Shivering' : 'Cold';
    if (e.hot && !bio.heatProof) return S.heatMin >= 150 && e.scorching ? 'Heatstroke risk' : S.heatMin >= 60 ? 'Overheating' : 'Hot';
    return null;
}
/**
 * How long the blood lasts, in minutes (25% is the end in this body), and the rate it falls at now (% an hour).
 * RV-2: bleeds that slow down by themselves are followed along their curves; when the blood stays above the end line until
 * every one of them has stopped (and no artery bleeds) there is no clock at all.
 */
function hlDeathClock(S, affl, bio) {
    if (!bio.bleeds) return null;
    const curves = [];
    let flat = 0;
    for (const a of affl) {
        if (a.state === 'healed' || !a.bleed) continue;
        if (a.artery) flat += a.bleed >= 4 ? 60 : 10;
        else if (a.bleedLv) curves.push([a.bleedLv, S.now - a.bleedAt]);
        else flat += [0, 0, 10, 30, 30][a.bleed] || 0;      // a wound with no curve of its own (added by hand) bleeds at the old flat rate
    }
    if (!curves.length) return flat > 0 ? { rate: flat, mins: Math.max(0, Math.round(((S.blood - 25) / flat) * 60)) } : null;
    const lost = (t) => flat * t / 60 + curves.reduce((n, [lv, age]) => n + hlBleedLoss(lv, age, age + t), 0);
    const rate = flat + curves.reduce((n, [lv, age]) => n + hlBleedRate(lv, age), 0);
    if (rate <= 0) return null;
    if (!flat && S.blood - lost(1e6) > 25) return null;
    let lo = 0, hi = 1500;
    if (S.blood - lost(hi) > 25) return null;
    for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (S.blood - lost(mid) > 25) lo = mid; else hi = mid; }
    return { rate: Math.round(rate), mins: Math.max(0, Math.round(hi)) };
}
/** wave 3 (user, 2026-11-21): bleeding that stops by itself before it kills (no death clock) is still told: how fast now, and when it stops */
function hlBleedNow(S, affl, bio) {
    if (!bio.bleeds) return null;
    let rate = 0, stop = 0;
    for (const a of affl) {
        if (a.state === 'healed' || !a.bleed || a.artery || !a.bleedLv) continue;
        const age = S.now - a.bleedAt, r = hlBleedRate(a.bleedLv, age);
        if (r > 0) { rate += r; stop = Math.max(stop, HL_BLEED[a.bleedLv][1] - age); }
    }
    return rate > 0 ? { rate: Math.max(1, Math.round(rate)), stop: Math.round(stop) } : null;
}
/** REV-16: "about 2 h to death without help"; at the end of the clock "no time left without help" (never "now to death") */
const hlClockPhrase = (m) => m <= 0 ? 'no time left without help' : `${hlClockWord(m)} to death without help`;
const hlClockWord = (m) => m <= 0 ? 'now' : m < 90 ? `about ${Math.max(1, Math.round(m / 5) * 5)} min` : `about ${Math.round(m / 30) / 2} h`;
const HL_VITAL = [['fine', 'Fine'], ['hurt', 'Hurt'], ['bad', 'Badly hurt'], ['critical', 'Critical'], ['dying', 'Dying']];

/** What the body can still do (RimWorld's capacities), and what it cannot do at all (the structure locks). */
const HL_SANITY = [[80, 'Sane'], [60, 'Shaken'], [40, 'Fraying'], [20, 'Breaking'], [0, 'Insane']];
const hlSanityWord = (v) => (HL_SANITY.find(([min]) => v >= min) || HL_SANITY[HL_SANITY.length - 1])[1];
function hlCaps(S, affl, cfg, bio, organs = []) {
    const os = (k) => { const o = organs.find(x => x.key === k); return o ? o.status : null; };
    const bad = (st) => st && HL_ORGAN_RANK[st] >= 2;
    const INNER = ['liver', 'stomach', 'spleen', 'kidneys', 'guts'];
    const side = { l: 'Left', r: 'Right' };
    const centaur = bio.plan === 'centaur';
    const limb = (s, grp) => {
        const zones = grp === 'leg' ? [`${s}_thigh`, `${s}_shin`, `${s}_foot`] : [`${s}_upper_arm`, `${s}_forearm`, `${s}_hand`];
        let f = 1; const why = [];
        for (const a of affl) {
            if (!zones.includes(a.zone)) continue;
            const end = a.zone.endsWith('_foot') || a.zone.endsWith('_hand');
            let m = 1;
            if (a.piece) m = 0.85;
            else if (a.kind === 'amputated' && a.prosthetic) m = a.prosthetic.broken ? (grp === 'leg' ? 0.2 : 0) : (a.prosthetic.f[grp] ?? 0.45) * (end ? 1.15 : 1);
            else if (a.kind === 'amputated') m = end ? (grp === 'leg' ? 0.3 : 0) : 0;
            else if (a.kind === 'fracture' && bio.bones) m = a.state === 'raw' ? (end && (a.toe || a.finger) ? 0.85 : end ? 0.3 : 0) : a.state === 'splinted' || a.state === 'treated' ? (end && (a.toe || a.finger) ? 0.95 : 0.45) : 0.75;
            else if (a.kind === 'dislocated' && bio.bones) m = end ? 0.3 : 0;      // W6: out of its socket counts as a raw fracture until it is put back
            else if (a.kind === 'sprain') m = a.state === 'raw' ? [0.75, 0.6, 0.45, 0.3][a.sev] : [0.9, 0.8, 0.7, 0.6][a.sev];
            else if (a.kind === 'bruise') m = a.toe || a.finger ? 0.97 : 1 - 0.04 * (a.sev + 1);
            else if (['cut', 'deep', 'bite', 'lodged', 'burn', 'frostbite'].includes(a.kind)) m = 1 - (a.state === 'raw' ? 0.08 : 0.04) * (a.sev + 1);
            else if (a.kind === 'strain') m = 0.9;
            if (a.necrotic) m *= 0.8; else if (a.infected) m *= 0.9;
            if (m < 1) { f *= m; why.push(a); }
        }
        if (cfg.strain && S.strain.some(x => x.group === grp && S.now >= x.at && S.now < x.until)) { f *= 0.85; why.push({ text: 'delayed muscle strain', kind: 'strain', zone: null }); }
        return { f: Math.max(0, f), why };
    };
    const L = limb('l', 'leg'), R = limb('r', 'leg'), LA = limb('l', 'arm'), RA = limb('r', 'arm');
    const spine = affl.some(a => a.spine && (a.kind === 'fracture' || a.sev >= 3) && a.state !== 'permanent' && bio.bones);
    // pain, and what masks it
    let pain = 0;
    if (bio.pains) {
        for (const a of affl) {
            if (a.prosthetic) continue;                                         // never bleeds, never hurts
            const p = (HL_PAIN[a.kind] || HL_PAIN.other)[a.sev] * (a.state === 'raw' ? 1 : a.state === 'permanent' ? 0.25 : 0.5);
            pain += p + (a.necrotic ? 20 : a.infected ? 10 : 0) + (a.reopened ? 6 : 0);
        }
        if (S.crash > 0) pain += 10;
        for (const k of INNER) if (bad(os(k))) pain += 8;
        pain = hlClamp(pain);
    }
    const masked = S.pk > 0 || S.adr > 0;
    const felt = hlClamp(pain * (S.pk > 0 ? 0.25 : 1) * (S.adr > 0 ? 0.4 : 1));
    // consciousness
    let con = 1;
    const reasons = { con: [], move: [], hands: [], breath: [], sight: [], hear: [] };
    const pen = (x, why) => { if (x > 0.005) { con -= x; reasons.con.push(why); } };
    if (felt > 10) pen((felt - 10) / 225, `pain ${Math.round(felt)}%`);
    if (cfg.blood || S.blood < 100) { const b = S.blood; pen(b >= 80 ? 0 : b >= 60 ? (80 - b) / 100 : 0.2 + (60 - b) / 50, `blood ${Math.round(b)}%`); }
    if (S.awake > 24) pen(Math.min(0.45, (S.awake - 24) / 120), `awake ${Math.round(S.awake)} h`);
    if (S.hydration < 25) pen((25 - S.hydration) / 100, 'thirst');
    if (S.energy < 15) pen((15 - S.energy) / 100, 'hunger');
    if (S.shock) pen(0.08 * S.shock, 'shock');
    const conc = Math.max(S.concussion || 0, affl.filter(a => a.kind === 'concussion' && a.state === 'raw').reduce((m, a) => Math.max(m, a.sev + 1), 0));
    if (conc) pen(0.07 * conc, 'concussion');
    if (S.crash > 0) pen(0.08, 'the crash after adrenaline');
    // poison, sickness and the weather in the body
    if (S.venom) pen(0.07 * S.venom, 'venom');
    if (S.sick && cfg.sickness !== false) pen(0.04 * S.sick, 'fever');
    if (S.foodpois) pen(0.04 * S.foodpois, 'food poisoning');
    if (S.coldC || (cfg.temp && S.coldMin >= 120 && !bio.coldProof)) pen(0.1 + 0.04 * (S.coldC || 0), 'hypothermia');
    if (S.heatC || (cfg.temp && S.heatMin >= 150 && S.env && S.env.scorching && !bio.heatProof)) pen(0.1 + 0.04 * (S.heatC || 0), 'heatstroke');
    if (bad(os('heart'))) pen(HL_ORGAN_RANK[os('heart')] >= 3 ? 0.5 : 0.12, 'heart');
    if (os('brain') && HL_ORGAN_RANK[os('brain')] >= 2) pen(HL_ORGAN_RANK[os('brain')] >= 3 ? 0.6 : 0.15, 'brain');
    con = hlClamp(con, 0, 1);
    const cf = Math.min(1, 0.4 + con * 0.6);
    // moving: two legs; one useless leg leaves hopping, two leave crawling
    let move;
    if (spine) { move = 0; reasons.move.push('spine'); }
    else if (bio.quad && bio.hands === false) {
        // four legs and no hands (a beast, a dragon): one useless leg leaves a hobble, two leave a drag
        const legs = [L.f, R.f, LA.f, RA.f], gone = legs.filter(f => f === 0).length;
        move = gone >= 2 ? 0.15 : gone === 1 ? 0.6 * (legs.reduce((a, b) => a + b, 0) / 3) : legs.reduce((a, b) => a + b, 0) / 4;
        for (const a of [...L.why, ...R.why, ...LA.why, ...RA.why]) reasons.move.push(a.text);
    }
    else {
        const lo = Math.min(L.f, R.f), hi = Math.max(L.f, R.f);
        move = lo === 0 ? hi * 0.35 : (L.f + R.f) / 2;
        for (const a of [...L.why, ...R.why]) reasons.move.push(a.text);
    }
    if (bio.plan === 'serpent' || bio.plan === 'slime') move = Math.max(move, 0.6);
    move *= cf;
    if (cfg.stamina) move = Math.min(move, 0.35 + 0.65 * (S.legStam / 100));
    let hands = bio.quad && bio.hands === false ? (affl.some(a => a.zone === 'head' && (a.kind === 'fracture' || a.sev >= 2)) ? 0.5 : 1) * cf : ((LA.f + RA.f) / 2) * cf;
    for (const a of [...LA.why, ...RA.why]) reasons.hands.push(a.text);
    const shiver = !!(S.coldC || (cfg.temp && S.coldMin >= 30 && !bio.coldProof));
    if (shiver) { hands *= 0.85; reasons.hands.push('shivering'); }
    if (S.withdrawal) { hands *= 0.9; reasons.hands.push('shaky hands (withdrawal)'); }
    if ((S.sick >= 3 || S.coldC >= 2) && !bio.quad) { move *= 0.8; reasons.move.push(S.sick >= 3 ? 'too sick for long walks' : 'numb with cold'); }
    if (cfg.stamina) hands = Math.min(hands, 0.45 + 0.55 * (S.armStam / 100));
    let breath = 1;
    for (const a of affl) if (a.zone === 'chest' || a.zone === 'neck') {
        const m = !a.lung && a.kind === 'internal' && a.zone === 'chest' ? (a.state === 'raw' ? 0.45 : 0.7) : a.lung ? 1 : a.kind === 'fracture' ? (a.state === 'raw' ? 0.75 : 0.85) : a.zone === 'neck' && a.sev >= 2 ? 0.7 : 1;
        if (m < 1) { breath *= m; reasons.breath.push(a.text); }
    }
    const lungF = (st) => ({ hurt: 0.9, damaged: 0.65, broken: 0.5, lost: 0.5 })[st] || 1;
    if (os('r_lung') !== null) { const f = lungF(os('l_lung')) * lungF(os('r_lung')); if (f < 1) { breath *= f; reasons.breath.push(...organs.filter(o => /_lung$/.test(o.key) && o.status !== 'ok').map(o => `${o.label.toLowerCase()} ${o.status}`)); } }
    if (S.shock) breath *= 1 - 0.05 * S.shock;
    if (S.venom) { breath *= 1 - 0.1 * S.venom; reasons.breath.push('venom'); }
    let sight = S.sight != null ? S.sight : 1, hear = S.hearing != null ? S.hearing : 1;
    // the eyes and ears as organs (one eye lost still sees, without depth; both lost is blind)
    if (os('r_eye') !== null) {
        const eyeF = (st) => st === 'lost' || st === 'broken' ? 0 : st === 'damaged' ? 0.5 : st === 'hurt' ? 0.85 : 1;
        const L = eyeF(os('l_eye')), R = eyeF(os('r_eye')), f = Math.max(L, R) * (Math.min(L, R) < 0.5 ? 0.8 : 1);
        if (f < 1) { sight *= f; reasons.sight.push(...organs.filter(o => /_eye$/.test(o.key) && o.status !== 'ok').map(o => `${o.label.toLowerCase()} ${o.status}`)); }
    } else for (const a of affl) if (a.zone === 'head' && a.eye && a.kind !== 'bruise') { sight *= a.kind === 'amputated' ? 0.5 : 0.75; reasons.sight.push(a.text); }
    if (os('r_ear') !== null) {
        const earF = (st) => ({ hurt: 0.9, damaged: 0.5, broken: 0.6, lost: 0.6 })[st] || 1;
        const f = (earF(os('l_ear')) + earF(os('r_ear'))) / 2;
        if (f < 1) { hear *= f; reasons.hear.push(...organs.filter(o => /_ear$/.test(o.key) && o.status !== 'ok').map(o => `${o.label.toLowerCase()} ${o.status}`)); }
    }
    if (conc) { sight *= 1 - 0.06 * conc; hear *= 1 - 0.04 * conc; reasons.sight.push('concussion'); }
    // a blast or a hard blow to the head: ears ringing (people sound muffled) and blurred sight, for a while
    if (S.tinnitus) { hear *= S.tinnitus >= 2 ? 0.35 : 0.55; sight *= 0.88; reasons.hear.push('ears ringing'); reasons.sight.push('blurred'); }
    if (S.heatC || (cfg.temp && S.heatMin >= 150 && S.env && S.env.scorching && !bio.heatProof)) { sight *= 0.88; reasons.sight.push('heat haze'); }
    if (cfg.food && S.hydration < 20) { sight *= 0.85; reasons.sight.push('thirst haze'); }
    const pct = (x) => Math.round(hlClamp(x * 100));
    const capacities = [['Consciousness', pct(con), reasons.con], ['Moving', pct(move), reasons.move], [bio.quad && bio.hands === false ? 'Jaws and claws' : 'Manipulation', pct(hands), reasons.hands], ['Breathing', pct(breath), reasons.breath], ['Sight', pct(sight), reasons.sight], ['Hearing', pct(hear), reasons.hear]]
        .map(([name, value, why]) => ({ name, value, why: [...new Set(why)].slice(0, 4) }));
    // the locks: structure first, then what the body forces
    const locks = [];
    if (cfg.locks) {
        const nm = (s, g) => `${side[s]} ${g}`;
        const legNote = (s, X) => { const a = X.why.find(w => w.kind === 'fracture' || (w.kind === 'amputated' && !w.piece)) || X.why.find(w => !w.piece) || X.why[0]; return a && a.text ? ` (${a.text})` : ''; };
        if (spine) locks.push({ text: 'Spine hurt — CANNOT walk or stand; any move risks worse. Lie still and be carried.', zone: 'chest' });
        else if (bio.quad && bio.hands === false) { /* four legs and no hands: counted with the forelegs below */ }
        // BP-1: a centaur's leg zones are a side's front and hind leg (a pair), its arms are a person's
        else if (L.f === 0 && R.f === 0) locks.push({ text: centaur ? 'Both leg pairs useless — CANNOT stand or walk; drags itself.' : 'Both legs useless — CANNOT stand, walk, run or jump. Crawl only, or be carried.', zone: 'l_shin', zones: ['l_shin', 'r_shin'] });
        else for (const [s, X] of [['l', L], ['r', R]]) {
            if (X.f === 0) locks.push({ text: centaur ? `${side[s]} front and hind leg useless — CANNOT run or leap; hobbles on the other side.` : `${nm(s, 'leg')} useless${legNote(s, X)} — CANNOT run or jump; walks only with support (a crutch, a wall, a shoulder), slowly.`, zone: `${s}_shin` });
            else if (!centaur && X.why.some(a => a.kind === 'fracture' && a.state === 'splinted' && !(a.toe))) locks.push({ text: `${nm(s, 'leg')} splinted — limps; CANNOT run, jump or kick with it.`, zone: `${s}_shin` });
        }
        if (bio.quad && bio.hands === false) { const g = [L.f, R.f, LA.f, RA.f].filter(f => f === 0).length; if (g) locks.push({ text: g >= 2 ? `${g} legs useless \u2014 CANNOT run, leap or stand for long; drags itself.` : 'One leg useless \u2014 CANNOT run or leap; hobbles on three.', zone: 'l_shin' }); }
        else if (LA.f === 0 && RA.f === 0) locks.push({ text: 'Both arms useless — CANNOT grip, lift, climb or fight with the hands at all.', zone: 'l_forearm', zones: ['l_forearm', 'r_forearm'] });
        else for (const [s, X] of [['l', LA], ['r', RA]]) {
            if (X.f === 0) locks.push({ text: `${nm(s, 'arm')} useless${legNote(s, X)} — CANNOT grip, lift, swing or block with it. One-handed only.`, zone: `${s}_forearm` });
            else if (X.why.some(a => a.kind === 'fracture' && a.zone === `${s}_hand` && !a.finger)) locks.push({ text: `${side[s]} hand broken — CANNOT grip a weapon or a ledge with it.`, zone: `${s}_hand` });
        }
        for (const a of affl) if (a.kind === 'amputated' && a.zone && !/_(shin|forearm|upper_arm|thigh)$/.test(a.zone)) locks.push({ text: a.prosthetic ? `${a.text} — replaced by a ${a.prosthetic.kind}${a.prosthetic.broken ? ' that is BROKEN (it needs a repair, not a bandage)' : ''}: no feeling in it, weaker and slower than flesh.` : `${a.text} — gone. Nothing but the world's own healing (if any) brings it back.`, zone: a.zone });
        // an open artery comes first: it kills in minutes
        const clock0 = hlDeathClock(S, affl, bio);
        for (const a of affl) if (a.artery && a.bleed >= 2 && bio.bleeds) locks.unshift({ text: `${a.artery.label.toUpperCase()} OPEN (${a.text}) — ${a.bleed >= 4 ? 'spurting' : 'oozing under pressure'}; ${clock0 ? hlClockPhrase(clock0.mins) : 'deadly'}. ${a.artery.junction ? 'Hard pressure and packing only: a tourniquet cannot go here.' : 'A tourniquet above it, or hard pressure, now.'}`, zone: a.zone, artery: a.artery.key });
        if (S.venom >= 3) locks.push({ text: 'Venom deep in the blood — breathing and waking are failing; without an antidote or healing magic soon, the body stops.', zone: 'chest' });
        if (bio.bones && affl.some(a => a.ribs && a.kind === 'fracture' && a.state !== 'permanent')) locks.push({ text: 'Broken ribs — every deep breath stabs; CANNOT sprint, shout or lift heavy without the break shifting. Pills hide the pain, not the break.', zone: 'chest' });
        if (bio.wings && affl.some(a => /wing/.test(a.zone || '') && (a.kind === 'fracture' || (a.kind === 'amputated' && !a.piece) || a.sev >= 2))) locks.push({ text: 'A wing is hurt — CANNOT fly. Gliding down, at best.', zone: 'l_wing' });
        if (con < 0.3) locks.push({ text: 'Unconscious — CANNOT act, speak or decide until woken.', zone: 'head' });
        if (S.blood < 40 && bio.bleeds) locks.push({ text: 'Too little blood — any effort brings collapse. Rest does not fix this; blood or healing does.', zone: 'chest' });
        if (S.awake >= 96 && bio.tires) locks.push({ text: 'The body forces sleep — no will, Authority or Divine Protection stops it.', zone: 'head' });
        // organs, and the race's own (a Gate, the horns, a core)
        if (sight <= 0.02 && os('r_eye') !== null) locks.push({ text: 'Blind — CANNOT see: every action by touch, sound and help.', zone: 'head' });
        if (bad(os('heart'))) locks.push({ text: 'Heart hurt — CANNOT sprint or fight for long; hard effort brings collapse.', zone: 'chest' });
        if (os('gate') === 'damaged') locks.push({ text: 'Gate damaged — magic through it strains and hurts; the world\u2019s own rule for a damaged Gate applies.', zone: 'chest', organ: 'gate' });
        if (os('gate') === 'broken' || os('gate') === 'lost') locks.push({ text: 'Gate broken — CANNOT cast through it; forcing mana through it tears at the body.', zone: 'chest', organ: 'gate' });
        if (os('horns') === 'broken' || os('horns') === 'lost') locks.push({ text: 'Horn broken — CANNOT draw power through it; the race\u2019s own law for a lost horn applies.', zone: 'head', organ: 'horns' });
        if (os('core') === 'damaged') locks.push({ text: 'Core cracked — it holds your life: one more blow there may end you.', zone: 'chest', organ: 'core' });
        if (os('core') === 'broken' || os('core') === 'lost') locks.push({ text: 'Core shattered — the body cannot hold itself together; only the world\u2019s own healing can save it.', zone: 'chest', organ: 'core' });
        for (const a of affl) if (a.tourniquetLong) locks.push({ text: `Tourniquet on too long (${a.text}) — the limb below it is dying. It must come off or the limb is lost.`, zone: a.zone });
    }
    const meters = [];
    if (bio.bleeds && (cfg.blood || S.blood < 100)) meters.push({ key: 'blood', name: 'Blood', value: Math.round(S.blood), bad: S.blood < 60 });
    if (bio.pains) meters.push({ key: 'pain', name: masked ? 'Pain (masked)' : 'Pain', value: Math.round(felt), raw: Math.round(pain), invert: true, bad: felt >= 50 });
    if (bio.eats && (cfg.food || S.hydration < 100)) meters.push({ key: 'hydration', name: 'Water', value: Math.round(S.hydration), bad: S.hydration < 30 });
    if (bio.eats && (cfg.food || S.energy < 100)) meters.push({ key: 'energy', name: 'Food', value: Math.round(S.energy), bad: S.energy < 25 });
    if (bio.tires && (cfg.sleep || S.awake > 20)) meters.push({ key: 'awake', name: 'Awake', value: Math.round(S.awake), unit: 'h', invert: true, bad: S.awake >= 30 });
    if ((cfg.stress || S.stress > 0) && bio.fears) meters.push({ key: 'stress', name: 'Stress', value: Math.round(S.stress), invert: true, bad: S.stress >= 60 });
    if (S.sanity != null && bio.fears && (cfg.sanity || S.sanity < 60)) meters.push({ key: 'sanity', name: 'Sanity', value: Math.round(S.sanity), word: hlSanityWord(S.sanity), bad: S.sanity < 40 });
    if (cfg.stamina) { meters.push({ key: 'legStam', name: 'Legs stamina', value: Math.round(Math.min(S.legStam, 100 * Math.max(0.2, (L.f + R.f) / 2))) }); meters.push({ key: 'armStam', name: 'Arms stamina', value: Math.round(Math.min(S.armStam, 100 * Math.max(0.2, (LA.f + RA.f) / 2))) }); }
    const misery = [];
    if (S.blood < 80 && bio.bleeds) misery.push(S.blood < 60 ? `blood ${Math.round(S.blood)}% (grey, cold, the world tilts when standing)` : `blood ${Math.round(S.blood)}% (pale, dizzy standing up)`);
    if (S.hydration < 40 && bio.eats) misery.push(S.hydration < 20 ? 'badly dehydrated (hazy, doubled sight; shaking hands; headache)' : 'thirsty (dry mouth, headache)');
    if (S.energy < 30 && bio.eats) misery.push(S.energy < 12 ? 'starving (weak, slow, cold)' : 'hungry (low energy)');
    if (S.awake >= 24 && bio.tires) misery.push(S.awake >= 36 ? `awake ${Math.round(S.awake)} h (microsleeps, things at the edge of sight)` : `awake ${Math.round(S.awake)} h (slow, irritable)`);
    if (S.stress >= 30) misery.push(S.stress >= 60 ? `stress ${Math.round(S.stress)}% (sees things that are not there; trusts no one)` : `stress ${Math.round(S.stress)}% (jumpy, hears faint noises that are not there)`);
    if (S.crash > 0) misery.push('crashing after adrenaline (shaking, sick, heavy limbs)');
    if (S.stims >= 3) misery.push('too many stimulants (headache, nausea when they wear off)');
    for (const a of affl) {
        if (a.necrotic) misery.push(`${a.text}: necrotic (the flesh is dying; it must be cut away, or it spreads)`);
        else if (a.infected) misery.push(`${a.text}: infected (hot, throbbing; slows healing)`);
        else if (a.dressing === 'dirty') misery.push(`${a.text}: dirty dressing (change it, or it festers)`);
        if (a.fresh) misery.push(`${a.text}: fresh wound (sprinting, jumping or a hit tears it open)`);
        if (a.lodged) misery.push(`${a.text}: something is still in it (out first, then stitch)`);
        if (a.kind === 'dislocated') misery.push(`${a.text}: out of its socket (put it back first; a splint does not fix it)`);
        if (a.kind === 'sprain' && a.state === 'raw' && masked) misery.push(`${a.text}: pushing on a masked sprain makes it worse`);
    }
    for (const n of S.notes.filter(n => S.now - n.at <= 360).slice(-2)) misery.push(n.text);
    // the weather in the body, sickness, a crash, ringing ears
    if (cfg.temp && S.env && !bio.coldProof && (S.env.cold || S.coldC)) {
        if (S.coldC >= 2 || S.coldMin >= 120) misery.push('hypothermia (slurred words, clumsy, sleepy; get warm and dry now)');
        else if (S.coldMin >= 30 || S.coldC) misery.push(`cold${S.env.wet ? ' and wet' : ''} (shivering, shaky hands)`);
        if (S.env.feels <= -5 && S.coldMin >= 90) misery.push('fingers, toes and ears at risk of frostbite');
    }
    if (cfg.temp && S.env && !bio.heatProof && (S.env.hot || S.heatC)) {
        if (S.heatC >= 2 || (S.heatMin >= 150 && S.env.scorching)) misery.push('heatstroke coming (dizzy, hazy eyes, nausea; shade and water now)');
        else if (S.heatMin >= 60 || S.heatC) misery.push('overheating (thirst comes twice as fast)');
    }
    if (S.venom) misery.push(`venom in the blood (${['', 'mild', 'spreading', 'severe', 'lethal'][S.venom]}): breath and waking slip until an antidote or healing`);
    if (S.sick) misery.push(`sick (${['', 'a cold', 'fever', 'high fever', 'gravely ill'][S.sick]}: coughing gives away hiding; heals slower)`);
    if (S.foodpois) misery.push('food poisoning (nausea, cramps, losing water fast)');
    if (S.withdrawal) misery.push('painkiller withdrawal (headache, shaky hands, short temper)');
    if (S.tinnitus) misery.push('ears ringing (voices sound muffled, far away), sight blurred');
    // the mind, and the organs inside
    if (S.sanity != null && bio.fears && (cfg.sanity || S.sanity < 60) && S.sanity < 80) misery.push(S.sanity < 20 ? `insane (sanity ${Math.round(S.sanity)}%: cannot tell what is real; hallucinations, voices)`
        : S.sanity < 40 ? `breaking (sanity ${Math.round(S.sanity)}%: sees and hears things that are not there; intrusive thoughts; trusts no one)`
        : S.sanity < 60 ? `fraying (sanity ${Math.round(S.sanity)}%: jumpy, sleeps badly, things move at the edge of sight)` : `shaken (sanity ${Math.round(S.sanity)}%: on edge)`);
    for (const k of INNER) if (bad(os(k))) misery.push(`${(organs.find(o => o.key === k) || {}).label || k} ${os(k)} (inside; it needs a healer and does not close by itself)`);
    if (bio.eats && (bad(os('stomach')) || bad(os('guts')))) misery.push('cannot keep food down');
    if (os('horns') === 'damaged') misery.push('cracked horn: drawing on it hurts');
    if (os('third_eye') && HL_ORGAN_RANK[os('third_eye')] >= 2) misery.push(`third eye ${os('third_eye')}`);
    const buffs = [];
    if (S.pk > 0) buffs.push({ name: 'Painkillers', left: Math.round(S.pk), text: 'pain dulled; the locks still hold' });
    if (S.adr > 0) buffs.push({ name: 'Adrenaline', left: Math.round(S.adr), text: 'pain pushed back; a crash follows' });
    const hurt = !!(affl.length || locks.length || misery.length || buffs.length || capacities.some(c => c.value < 100));
    // how alive you are, in one word, and how long the blood lasts
    const clock = hlDeathClock(S, affl, bio);
    const vitalOrgan = ['heart', 'brain', 'core'].some(k => HL_ORGAN_RANK[os(k)] >= 3);
    const lungsGone = ['l_lung', 'r_lung'].every(k => HL_ORGAN_RANK[os(k)] >= 2);
    let lv = hurt ? 1 : 0;
    const why = [], bleedNow = clock ? null : hlBleedNow(S, affl, bio);
    if (bio.bleeds && (S.blood < 80 || clock || bleedNow)) why.push(`blood ${Math.round(S.blood)}%${clock ? `, falling about ${clock.rate}% an hour` : bleedNow ? `, falling about ${bleedNow.rate}% an hour and slowing; the bleeding stops by itself in ${hlClockWord(bleedNow.stop)}` : ''}`);
    for (const o of organs) if (HL_ORGAN_RANK[o.status] >= 2 && !/eye|ear/.test(o.key)) why.push(`${o.label.toLowerCase()} ${o.status}`);
    if (S.venom >= 2) why.push('venom spreading');
    if (con < 0.6) why.push(`awareness ${Math.round(con * 100)}%`);
    if (S.blood < 65 || con < 0.6 || move < 0.4 || locks.length >= 2 || INNER.some(k => bad(os(k)))) lv = Math.max(lv, 2);
    if (S.blood < 45 || con < 0.35 || affl.some(a => a.artery && a.bleed >= 2) || (os('heart') && bad(os('heart'))) || lungsGone || S.venom >= 3 || (clock && clock.mins <= 180)) lv = Math.max(lv, 3);
    if (S.blood < 30 || con < 0.15 || vitalOrgan || (clock && clock.mins <= 30)) lv = Math.max(lv, 4);
    const vital = { level: HL_VITAL[lv][0], word: HL_VITAL[lv][1], rank: lv, clock: clock ? clock.mins : null, rate: clock ? clock.rate : null, why: why.slice(0, 4), ...(bleedNow ? { bleeding: true } : {}) };
    return { capacities, locks, meters, misery, buffs, pain: Math.round(pain), felt: Math.round(felt), hurt, vital };
}

/** The few lines the model reads before a reply — nothing at all when the body is fine. */
function hlBlock(H, userName) {
    if (!H || !H.cfg.tell || (!H.hurt && !H.build)) return '';
    const who = userName || 'the player';
    // only your build to say (the body is fine): one short line
    if (!H.hurt) return `${HL_HEAD} of ${who}] ${H.build}`;
    const low = H.capacities.filter(c => c.value < 100);
    const lines = [`${HL_HEAD} of ${who}] ${H.mode === 'read' ? '(read from the HUD’s own Injuries and Condition lines; it adds no injury)' : '(kept by the extension from the story)'}`];
    // what is gone, loud and first: models forget a lost arm fast
    const gone = hlGoneLines(H);
    if (gone.length) lines.push(...gone.map(g => `!! ${g}`));
    // how alive, and how long the blood lasts
    if (H.vital && H.cfg.vital && (H.vital.rank >= 2 || H.vital.bleeding)) lines.push(`VITALITY: ${H.vital.word}${H.vital.why.length ? ` — ${H.vital.why.join('; ')}` : ''}${H.vital.clock != null ? `. ${hlClockPhrase(H.vital.clock).replace(/^./, c => c.toUpperCase())}` : ''}.`);
    const many = H.affl.length >= 5;
    if (low.length) lines.push(`Can do: ${H.capacities.filter(c => ['Consciousness', 'Moving', 'Manipulation', 'Breathing'].includes(c.name) || c.value < 100).map(c => `${c.name} ${c.value}%`).join(' · ')}`);
    if (H.shape && H.shape.form !== 'own') lines.push(`Shape now: ${H.shape.formLabel || 'another form'}${H.bio && H.bio.quad ? ' (four legs)' : ''}.`);
    // many wounds at once: only the worst, so the note stays short
    const locks = many ? H.locks.slice(0, 5) : H.locks;
    if (locks.length) lines.push(`HARD LOCKS — no pill, rush, will or power overrides these; if ${who} tries, show the body fail: ${locks.map(l => l.text).join(' ')}${H.locks.length > locks.length ? ` (+${H.locks.length - locks.length} smaller)` : ''}`);
    const orgBad = (H.organs || []).filter(o => HL_ORGAN_RANK[o.status] >= 2);
    if (orgBad.length) lines.push(`Organs: ${orgBad.map(o => `${o.label.toLowerCase().replace(/^gate$/, 'the Gate')} ${o.status}`).join('; ')}.`);
    const mis = H.mode === 'read' ? H.misery.filter(m => /awake|stress|crash|stimulant/.test(m)) : H.misery;
    if (mis.length) lines.push(`Hurting: ${mis.slice(0, many ? 4 : 6).join(' · ')}.`);
    if (many) lines.push(`Wounds: ${H.affl.length} in all; only the worst are named here.`);
    if (H.buffs.length) lines.push(`Masked: ${H.buffs.map(b => `${b.name.toLowerCase()}, ${b.left} min left`).join('; ')} — pain hidden; the locks still hold, and pushing on cuts and sprains makes them worse.`);
    if (H.done && H.done.length) lines.push(`Just done by ${who}: ${H.done.join('; ')}.`);
    if (H.build && lines.length > 1) lines.push(H.build);
    return lines.length > 1 ? lines.join('\n') : '';
}

/** lost limbs and eyes in capitals, for the top of the note: "LEFT ARM GONE — ONE-HANDED ONLY". */
function hlGoneLines(H) {
    const out = [], seen = new Set();
    const by = {};
    for (const a of H.affl || []) {
        if (a.kind !== 'amputated' || !a.zone || a.piece) continue;
        const k = a.limb || hlLimbKey(a.zone);
        if (!k || seen.has(k)) continue;
        seen.add(k);
        by[k] = a;
    }
    const side = (k) => (k.startsWith('l_') ? 'LEFT ' : k.startsWith('r_') ? 'RIGHT ' : '');
    // H2B-31: a beast or a dragon (by plan, not bio.quad) has forelegs, forepaws, hind legs and hind paws, not arms and hands; a centaur keeps
    // its person's arms and hands, and each of its leg zones is the front and the hind leg of that side
    const plan = H.bio && H.bio.plan;
    const beast = plan === 'beast' || plan === 'dragon', centaur = plan === 'centaur';
    const what = beast ? { arm: 'HOBBLES ON THREE; CANNOT RUN OR LEAP', hand: 'LIMPS; CANNOT RUN', leg: 'HOBBLES ON THREE; CANNOT RUN OR LEAP', foot: 'LIMPS; CANNOT RUN', wing: 'CANNOT FLY', tail: 'NO TAIL' }
        : { arm: 'ONE-HANDED ONLY', hand: 'ONE-HANDED ONLY', leg: centaur ? 'HOBBLES ON THE OTHER SIDE; CANNOT RUN OR LEAP' : 'CANNOT WALK WITHOUT A CRUTCH OR A PROSTHETIC', foot: 'LIMPS; CANNOT RUN', wing: 'CANNOT FLY', tail: 'NO TAIL' };
    const word = beast ? { arm: 'FORELEG', hand: 'FOREPAW', leg: 'HIND LEG', foot: 'HIND PAW' } : centaur ? { leg: 'FRONT AND HIND LEG', foot: 'HOOF' } : {};
    const both = (p) => by[`l_${p}`] && by[`r_${p}`] && !by[`l_${p}`].prosthetic && !by[`r_${p}`].prosthetic;
    if (both('arm') || (both('hand') && !by.l_arm && !by.r_arm)) {
        out.push(beast ? `BOTH ${both('arm') ? 'FORELEGS' : 'FOREPAWS'} GONE — DRAGS ITSELF; CANNOT RUN OR LEAP` : `BOTH ${both('arm') ? 'ARMS' : 'HANDS'} GONE — NO HANDS AT ALL`);
        for (const s of ['l_', 'r_']) { delete by[s + 'arm']; delete by[s + 'hand']; }
    }
    if (both('leg')) { out.push(beast ? 'BOTH HIND LEGS GONE — DRAGS ITS HINDQUARTERS; CANNOT RUN OR LEAP' : centaur ? 'BOTH LEG PAIRS GONE — CANNOT STAND OR WALK; DRAGS ITSELF' : 'BOTH LEGS GONE — CANNOT STAND OR WALK; CARRIED OR A CHAIR'); delete by.l_leg; delete by.r_leg; }
    for (const [k, a] of Object.entries(by)) {
        const part = k.replace(/^[lr]_/, '');
        if (by[k.replace(/hand$/, 'arm')] && part === 'hand' && k.replace(/hand$/, 'arm') !== k) continue;   // the arm says it
        const name = word[part] || part.toUpperCase();
        out.push(a.prosthetic ? `${side(k)}${name} GONE — ${a.prosthetic.kind.toUpperCase()} IN ITS PLACE${a.prosthetic.broken ? ' (BROKEN: needs a repair)' : ''}: no feeling, weaker than flesh; never bleeds; repairs, not bandages`
            : `${side(k)}${name} GONE — ${what[part] || 'GONE FOR GOOD'}`);
    }
    const eyes = (H.organs || []).filter(o => /_eye$/.test(o.key) && (o.status === 'lost' || o.status === 'broken'));
    if (eyes.length >= 2) out.push('BOTH EYES GONE — BLIND');
    else if (eyes.length) out.push(`${eyes[0].key.startsWith('l_') ? 'LEFT' : 'RIGHT'} EYE GONE — NOTHING SEEN ON THAT SIDE; NO DEPTH`);
    return out.slice(0, 5);
}

/** ask for the shape only where it can change and the HUD does not already say it. */
function shapeRequest(chat, userName, st) {
    const c = hlCfg();
    if (!c.shape || (hmsCfg().you && hmsCfg().you.race === false) || !Array.isArray(chat)) return null;
    const hud = hlLastHud(chat);
    if (!hud) return null;
    let rp = null;
    try { rp = racePanel(chatIdOf(chat), hud); } catch { rp = null; }
    if (!rp) return null;
    const hideable = RACE_PARTS.filter(p => rp.traits[p] && rp.traits[p + 'Hidden']);
    const formsUsed = !!(st && st.race && Array.isArray(st.race.ops) && st.race.ops.some(o => o.op === 'form'));
    const asksForm = rp.canForm || formsUsed;
    if (!hideable.length && !asksForm) return null;
    const fromHud = raceShapeFromHud(hud);
    if (fromHud && (fromHud.form || !asksForm) && hideable.every(p => fromHud.shown[p])) return null;
    let now = null;
    try { now = raceNow(chatIdOf(chat), chat, st, rp, hud); } catch { now = null; }
    // in a human form every part of the race can come out; in its own shape only the ones it can hide
    const askParts = now && now.form === 'human' ? now.parts : now && now.form === 'other' ? [] : hideable;
    const outNow = now ? askParts.filter(p => now.shown[p] === 'out') : [];
    const formNow = now && now.form !== 'own' ? (now.formLabel || 'another form') : 'own';
    const keys = [];
    if (asksForm) keys.push(`"form": ${JSON.stringify(formNow)}`);
    if (askParts.length) keys.push(`"shown": ${JSON.stringify(outNow)}`);
    if (!keys.length) return null;
    return { json: `"shape": {${keys.join(', ')}}`,
        rules: `"shape" is ${userName}'s body at the end of this reply, as the story shows it${asksForm ? `: "form" is "own" in the ${rp.top}'s own shape, or the shape taken (like "human form")` : ''}${askParts.length ? `${asksForm ? ';' : ':'} "shown" lists which of ${askParts.join(', ')} are out (empty while hidden)` : ''}.${now && now.keepOut && asksForm ? ` A ${rp.top} in human form usually keeps its horns, wings and tail out; list them unless the story hides them.` : ''} The example holds it as it stands now; change it only when the story does.` };
}
function hlRequest(userName) {
    const c = hlCfg();
    if (!c.on || !c.ask) return null;
    const keys = ['"exert": "none|light|heavy"', '"limbs": "legs|arms|all"', '"ate": false', '"drank": false', '"slept_h": 0', '"painkiller": false', '"adrenaline": false'];
    if (c.stress) keys.push('"stress": 0');
    // sanity comes with "you"; asked here only where the You tracker is off
    let askSan = false;
    try { askSan = c.sanity && !youCfg(hmsCfg()).on; } catch { askSan = false; }
    if (askSan) keys.push('"sanity": 100');
    return {
        json: `"body": {${keys.join(', ')}}, "care": [{"where": "body part", "act": "bandage|clean|change_dressing|splint|tourniquet|stitch|remove_object|healed_by_magic"}]`,
        rules: `"body": what happened to ${userName}'s body in this reply (heavy exertion such as a sprint, a fight or a climb; eating; drinking; hours slept; a painkiller or stimulant${c.stress ? '; a fright raises "stress", calm lowers it, -30 to 30' : ''}${askSan ? '; "sanity": the mind now, 100 steady, 0 broken' : ''}); null when nothing did. "care": treatment given in this reply. In "injuries", "where" names the part with its side ("left shin"), and an open wound always has "bleed".`
    };
}

/** HP does not fit a world without hit points: hide it where the health card shows the body instead. */
function hlHideHp(you, hud) {
    const c = hlCfg();
    if (!c.on || !you || !Array.isArray(you.vitals) || c.hideHp === 'never') return you;
    const w = hudWorld(hud);
    if (c.hideHp === 'grounded' && (HL_GAME_WORLDS.has(w) || /Game Mode:\s*D&D|\bTHE SYSTEM\b|\[STATUS\]|\bGamer\b/i.test(hud ? hud.lines.map(l => l.text).join('\n') : ''))) return you;
    const gone = you.vitals.filter(v => /^(hp|health|hit points)$/i.test(v.label)).map(v => v.label);
    if (gone.length) { you.vitals = you.vitals.filter(v => !gone.includes(v.label)); you.hpHidden = gone; }
    return you;
}

/** a length or a weight typed in any usual way → centimetres or kilograms ("175", "1.75 m", "5'9\"", "69 in", "154 lb"). */
function hlMeasureParse(k, v, imperial) {
    const t = String(v ?? '').trim().toLowerCase().replace(',', '.');
    if (!t) return null;
    if (k === 'weight') {
        const m = t.match(/^(\d+(?:\.\d+)?)\s*(kg|kilo\w*|lbs?|pounds?|st|stone)?$/);
        if (!m) return null;
        const n = Number(m[1]), u = m[2] || (imperial ? 'lb' : 'kg');
        const kg = /^(lb|pound)/.test(u) ? n * 0.45359 : /^st/.test(u) ? n * 6.35 : n;
        return kg > 0 && kg < 1e6 ? Math.round(kg * 10) / 10 : null;
    }
    let m = t.match(/^(\d+)\s*(?:'|ft|feet|foot)\s*(?:(\d+(?:\.\d+)?)\s*(?:"|''|in|inch(?:es)?)?)?$/);
    if (m) return Math.round((Number(m[1]) * 30.48 + Number(m[2] || 0) * 2.54) * 10) / 10;
    m = t.match(/^(\d+(?:\.\d+)?)\s*(mm|cm|m|met(?:er|re)s?|in|inch(?:es)?|"|ft|feet|foot)?$/);
    if (!m) return null;
    const n = Number(m[1]);
    let u = m[2];
    if (!u) u = k === 'height' ? (n < 3 ? 'm' : imperial && n < 100 ? 'in' : 'cm') : (imperial ? 'in' : 'cm');
    const cm = u === 'mm' ? n / 10 : /^(m$|met)/.test(u) ? n * 100 : /^(in|inch|")/.test(u) ? n * 2.54 : /^(ft|feet|foot)/.test(u) ? n * 30.48 : n;
    return cm > 0 && cm < 1e7 ? Math.round(cm * 10) / 10 : null;
}
/** How old the HUD says you are (an "Age:" line; Harry Potter's school year). */
function hlAgeOf(hud) {
    if (!hud) return null;
    const lines = worldLines(hud);
    for (const l of lines) { const m = l.match(/(?:^|\|\s*)Age:\s*(\d{1,4})\b/i); if (m) return Number(m[1]); }
    if (hudWorld(hud) === 'cote') for (const l of lines) { const m = l.match(/\bClass\s*([123])\s*-\s*[A-D]\b/i); if (m) return 14 + Number(m[1]); }   // a first-year is 15
    if (hudWorld(hud) === 'potter') for (const l of lines) {
        const m = l.match(/(?:^|\|\s*)Year:?\s*(\d)\s*\/\s*7\b/i) || l.match(/\b(first|second|third|fourth|fifth|sixth|seventh)[- ]year\b/i);
        if (m) return 10 + (Number(m[1]) || ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'].indexOf(String(m[1]).toLowerCase()) + 1);
    }
    return null;
}
/** One line of your build for the story (only with "Tell the story your measurements" on). */
function hlBuildLine(st, hud, raceP, cfg, young = false) {
    let M = null;
    try { M = hlMeasures(st, hud, raceP, young); } catch { M = null; }
    if (!M) return null;
    const imp = cfg && cfg.units === 'imperial';
    const len = (cm) => { if (!imp) return `${Math.round(cm)} cm`; const i = Math.round(cm / 2.54); return i >= 48 ? `${Math.floor(i / 12)} ft ${i % 12} in` : `${i} in`; };
    const a = [];
    if (M.height != null) a.push(len(M.height));
    if (M.weight != null) a.push(imp ? `${Math.round(M.weight / 0.45359)} lb` : `${Math.round(M.weight)} kg`);
    const b = M.minor ? [] : ['bust', 'waist', 'hips'].filter(k => M[k] != null).map(k => `${k} ${imp ? Math.round(M[k] / 2.54) : Math.round(M[k])}`);
    if (!a.length && !b.length) return null;
    return `Build: ${[a.join(', '), b.length ? `${b.join(', ')} ${imp ? 'in' : 'cm'}` : ''].filter(Boolean).join('; ')}.`;
}
/** Your height, weight and measurements: the HUD's own lines first, then what you typed. The race's size from its book. */
function hlMeasures(st, hud, raceP, young = false) {
    // another shape keeps its own numbers (a dragon's human form is not the dragon's size)
    const fk = raceP && raceP.now && raceP.now.form && raceP.now.form !== 'own' ? lockKey(raceP.now.formLabel || raceP.now.form).slice(0, 40) : null;
    const forms = st && st.health && isPlainObject(st.health.measureForm) ? st.health.measureForm : {};
    const mine = fk ? (isPlainObject(forms[fk]) ? forms[fk] : {}) : st && st.health && isPlainObject(st.health.measure) ? st.health.measure : {};
    const out = { height: null, weight: null, bust: null, waist: null, hips: null, hair: null, src: {}, form: fk ? (raceP.now.formLabel || raceP.now.form) : null, formKey: fk };
    for (const k of ['height', 'weight', 'bust', 'waist', 'hips']) if (Number.isFinite(mine[k])) { out[k] = mine[k]; out.src[k] = 'you'; }
    const lines = hud ? worldLines(hud) : [];
    const field = (re) => { for (const l of lines) { const m = l.match(re); if (m) return m[1].trim(); } return null; };
    if (typeof mine.hair === 'string' && mine.hair) { out.hair = mine.hair; out.src.hair = 'you'; }
    const hr = field(/(?:^|\|\s*)Hair:\s*([^|]+)/i);
    if (hr) { out.hair = hr.replace(/[<>]/g, '').slice(0, 60); out.src.hair = 'hud'; }
    const hh = field(/(?:^|\|\s*)Height:\s*([^|]+)/i), ww = field(/(?:^|\|\s*)Weight:\s*([^|]+)/i);
    if (hh) { const v = hlMeasureParse('height', hh.replace(/\s*[(\[].*$/, '').replace(/\s*(tall|high)$/i, ''), false); if (v) { out.height = v; out.src.height = 'hud'; } }
    if (ww) { const v = hlMeasureParse('weight', ww.replace(/\s*[(\[].*$/, ''), false); if (v) { out.weight = v; out.src.weight = 'hud'; } }
    const sz = field(/(?:^|\|\s*)(?:Measurements|Three Sizes|BWH|Sizes|Figure):\s*([^|]+)/i);
    if (sz) {
        const nums = (sz.match(/\d+(?:\.\d+)?/g) || []).map(Number).slice(0, 3);
        if (nums.length === 3) { const inch = nums.every(n => n < 60); ['bust', 'waist', 'hips'].forEach((k, i) => { out[k] = Math.round((inch ? nums[i] * 2.54 : nums[i]) * 10) / 10; out.src[k] = 'hud'; }); }
    }
    // a character under 18 keeps no bust, waist or hip measurements (`young`: relKnow knows you are, by the HUD or otherwise)
    out.age = hlAgeOf(hud);
    out.minor = young || (out.age != null && out.age < 18);
    if (out.minor) { out.bust = null; out.waist = null; out.hips = null; for (const k of ['bust', 'waist', 'hips']) delete out.src[k]; }
    out.race = raceP && raceP.measure ? raceP.measure : null;
    return out;
}

/** The panel's view of the body, and the Treat tray from what the player carries. */
const HL_TREAT = [
    [/\b(bandages?|gauze|dressings?|cloth|rags?|handkerchief|first[- ]aid|med(ical)? kit|plasters?)\b/i, 'bandage', 'Bandage'],
    [/\b(antiseptic|disinfectant|alcohol|vodka|iodine|spirits)\b/i, 'clean', 'Clean the wound'],
    [/\b(splints?|sticks?|planks?|crutch|brace)\b/i, 'splint', 'Splint'],
    [/\b(tourniquet|belt)\b/i, 'tourniquet', 'Tourniquet'],
    [/\b(needle|thread|sutures?|stitch)/i, 'stitch', 'Stitch'],
    [/\b(cauteri[sz]\w*|hot (iron|knife|blade|poker)|branding iron|torch|brand)\b/i, 'cauterize', 'Cauterize'],
    [/\b(tweezers?|pliers|forceps|knife)\b/i, 'remove_object', 'Take it out'],
    [/\b(painkillers?|pills?|aspirin|ibuprofen|paracetamol|morphine|analgin|willow bark)\b/i, 'painkiller', 'Painkiller'],
    [/\b(healing potion|potion|elixir|salve|ointment)\b/i, 'healed_by_magic', 'Heal'],
    [/\b(water|canteen|bottle|flask|tea|juice|drink)\b/i, 'drink', 'Drink'],
    [/\b(food|bread|ration|rations|bento|onigiri|apple|jerky|snack|meal|chocolate)\b/i, 'eat', 'Eat'],
];
function hlPanel(chatId, chat, st, raceP, userName = null) {
    const H = hlFold(chatId, chat, st, { race: raceP });
    if (!H) return null;
    // the Treat tray reads the one list of what you carry (160 invList: HUD, kept, added and handed over, moves applied; "one list" with On you)
    const items = [];
    try { for (const it of (invList(chat, st) || { items: [] }).items) items.push(it.note ? `${it.name} (${it.note})` : it.name); } catch { /* nothing carried */ }
    const tray = [];
    for (const raw of items.map(s => String(s).trim()).filter(Boolean).slice(0, 60)) for (const [re, act, label] of HL_TREAT) if (re.test(raw) && !tray.some(t => t.act === act)) tray.push({ act, label, item: raw.slice(0, 40) });
    const ops = st.health && Array.isArray(st.health.ops) ? st.health.ops.slice(-6) : [];
    let measure = null;
    try { measure = hlMeasures(st, hlLastHud(chat), raceP && !raceP.now && H.shape ? { ...raceP, now: { form: H.shape.form, formLabel: H.shape.formLabel } } : raceP, relKnow(chat, st).you()); } catch { measure = null; }
    const pros = st.health && isPlainObject(st.health.pros) ? st.health.pros : {};
    return { ...H, cfg: H.cfg, tray, ops, measure, pros, gone: hlGoneLines(H), units: H.cfg.units, block: hlBlock(H, userName), S: { blood: H.S.blood, hydration: H.S.hydration, energy: H.S.energy, awake: H.S.awake, stress: H.S.stress, pk: H.S.pk, adr: H.S.adr },
        resources: hlResources(H, measure, hlLastHud(chat)), protection: hlProtection(chat, st) };
}

// Design 3 (4C/C, C1): the wounds that have no place on this body: a zone the body plan has no part for, or none at all. The harms with no single part by nature
// (HL_WHOLE_BODY) have no zone to miss. Shown above the wound rows, with Move to a body part and Dismiss; hms.warn.wounds (228/125).
warnList('wounds', ({ hms }) => {
    const H = hms && hms.health;
    if (!H || !Array.isArray(H.affl)) return [];
    // a wound with a part this body has not, or with no part when its kind belongs on one; HL_WHOLE_BODY kinds and a blast with no part are left alone
    return H.affl.filter(a => a && a.state !== 'healed' && !hlZonePlace(H.bio, a.zone) && !(!a.zone && (HL_WHOLE_BODY.has(a.kind) || a.blast || a.sick || a.venom))).map(a => ({ key: a.key, zone: a.zone || null, text: a.text }));
});

// Body & Health 2 (Wave 4B, contract B5, B7; Q80-2): two fields of the panel's health payload, display only (no storage, no model text).
/** B5: the Resources strip's meters. Blood in mL for any body that bleeds, whatever the depth setting says and even at 100% (the engine's blood % of the body's volume: 70 mL a kg of the
 *  measured weight, else 5,000 mL); Mana and Stamina as the HUD prints them (the fight's own reader, immHudPools); a pool the HUD does not report is left out. [{ id, label, cur, max, unit }] */
function hlResources(H, measure, hud) {
    const out = [];
    try {
        if (H.bio && H.bio.bleeds) {
            const vol = measure && Number.isFinite(measure.weight) && measure.weight > 0 ? Math.round(measure.weight * 70) : 5000;
            out.push({ id: 'blood', label: 'Blood', cur: Math.round(vol * hlClamp(H.S.blood) / 100), max: vol, unit: 'mL' });
        }
        const pools = immHudPools(hud);
        if (pools.mp) out.push({ id: 'mana', label: 'Mana', cur: Math.round(pools.mp.cur), max: Math.round(pools.mp.max), unit: '' });
        if (pools.stamina) out.push({ id: 'stamina', label: 'Stamina', cur: Math.round(pools.stamina.cur), max: Math.round(pools.stamina.max), unit: '' });
    } catch { /* no resources */ }
    return out;
}
/** B7: the one word list that reads a protective item's slot, in the contract's order, specific words before the generic ones ("plate gauntlets" is a gauntlet).
 *  slot → the engine zones it covers (a side word in the item's text takes that side only; a shield is carried on the left arm unless it says right). */
const HL_SLOT_WORDS = [
    ['circlet', /\b(circlet|crown|diadem|tiara)\b/i], ['helm', /\b(helm|helmet|casque|bascinet)\b/i],
    ['pauldron', /\bpauldrons?\b/i], ['vambrace', /\b(vambraces?|bracers?)\b/i], ['gauntlet', /\bgauntlets?\b/i], ['greave', /\bgreaves?\b/i], ['boot', /\bboots?\b/i], ['shield', /\b(shield|buckler)\b/i],
    ['cuirass', /\b(cuirass|brigandine|breastplate|hauberk|chain ?mail)\b/i],
];
const HL_SLOT_ZONES = { circlet: ['head'], helm: ['head'], cuirass: ['chest', 'stomach'], pauldron: ['upper_arm'], vambrace: ['forearm'], gauntlet: ['hand'], greave: ['shin'], boot: ['foot'], shield: ['forearm'] };
const HL_TINT_WORDS = [['gold', /\b(gold|golden|gilded|crown|circlet)\b/i], ['violet', /\b(runed|warded|enchanted|arcane|blessed)\b/i], ['steel', /\b(steel|iron|plate|mail|vambrace)\b/i], ['bronze', /\b(leather|hide|fur)\b/i]];
const HL_WEAR_WORDS = /\b(worn|damaged|battered|dented|cracked|broken|ruined|torn|frayed|rusty|rusted|scorched|pristine|intact)\b/i;
function hlProtection(chat, st) {
    const out = [];
    try {
        const inv = invPanel(chat, st);
        const items = inv ? inv.groups.flatMap(g => g.items) : [];
        for (const it of items) {
            const text = `${it.name} ${it.note || ''}`;
            const hit = HL_SLOT_WORDS.find(([, re]) => re.test(it.name));
            // an item the Inventory reads as armour with no slot word ("Dragon armour", "Kevlar vest") is body armour; clothing is never listed (a slot word, "boots", wins over the clothes word)
            const slot = hit ? hit[0] : it.kind === 'armour' ? 'cuirass' : null;
            // money, food and medicine are never worn; nor is a weapon, but a shield or a buckler is listed whichever group the Inventory put it in (B7 lists shield as a slot)
            if (!slot || it.kind === 'money' || it.kind === 'food' || it.kind === 'medical' || (it.kind === 'weapon' && slot !== 'shield')) continue;
            const left = /\bleft\b/i.test(text), right = /\bright\b/i.test(text), base = HL_SLOT_ZONES[slot];
            const zones = base.flatMap(z => /^(head|chest|stomach)$/.test(z) ? [z] : slot === 'shield' ? [right ? 'r_' + z : 'l_' + z] : left && !right ? ['l_' + z] : right && !left ? ['r_' + z] : ['r_' + z, 'l_' + z]);
            let pct = null;
            const pm = text.match(/(\d{1,3})\s*%/), fm = text.match(/(\d{1,4})\s*\/\s*(\d{1,4})/);
            if (pm) pct = hlClamp(Number(pm[1])); else if (fm && Number(fm[2]) > 0) pct = hlClamp(Math.round(100 * Number(fm[1]) / Number(fm[2])));
            const wear = pct === null ? (it.note || '').match(HL_WEAR_WORDS) : null;
            out.push({ name: it.name, slot, zones, pct, word: wear ? wear[1].toLowerCase() : null, tint: (HL_TINT_WORDS.find(([, re]) => re.test(it.name)) || ['accent'])[0] });
        }
    } catch { /* nothing worn */ }
    return out.slice(0, 12);
}

/** {{rpgc_status}} and {{rpgc_study}}: the same text the extension would add by itself, for a preset slot. */
async function rpgcMacroChat(mctx) {
    const chatId = mctx && mctx.chatId;
    if (!settings.enabled || !chatId || chatId === SANDBOX_ID) return null;
    const env = (mctx && mctx.env) || {};
    const gt = (env.system && env.system.lastGenerationType) || 'normal';
    if (gt === 'impersonate' || gt === 'quiet' || gt === 'continue') return null;
    const chat = await genChat(chatId);
    if (!isHmsChat(chatId, null, chat)) return null;
    const last = chat[chat.length - 1];
    const excludeId = (gt === 'swipe' || gt === 'regenerate') && last && last.role === 'assistant' ? last.id : null;
    if (oocTurnIn(chat, excludeId)) return null;
    const userName = await macroUserName(env, chatId);
    // `live`: the chat as the turn is asked, without the reply being redone (H2S-4); `chat` stays whole for the folds' excludeId
    const live = excludeId ? chat.filter(m => m.id !== excludeId) : chat;
    return { chatId, chat, live, excludeId, userName, st: await getChatState(chatId) };
}
async function rpgcStatusMacro(mctx) {
    if (!npcStCfg().on || !npcStCfg().tell) return '';
    const c = await rpgcMacroChat(mctx);
    if (!c) return '';
    let bl = '';
    try { bl = npcBodyLines(npcBodies(c.chat, c.st, { excludeId: c.excludeId })); } catch { bl = ''; }
    try { const cl = contractLines(papersOf(c.excludeId ? c.chat.filter(m => m.id !== c.excludeId) : c.chat, null, c.st, c.chatId)); if (cl) bl = bl ? `${bl}\n${cl}` : cl; } catch { /* no contracts */ }
    return npcStatusText(npcStatusFold(c.chat, c.st, { excludeId: c.excludeId }), bl);
}
async function rpgcStudyMacro(mctx) {
    if (!spellCfg().on) return '';
    const c = await rpgcMacroChat(mctx);
    if (!c || !isPlainObject(c.st.spells) || !c.st.spells.study) return '';
    const ptl = hmsTimeline(c.chat).filter(x => x.msg.id !== c.excludeId);
    return spellStudyText(c.chatId, c.chat, c.st, ptl.length ? ptl[ptl.length - 1].hud : null, c.userName, { excludeId: c.excludeId }) || '';
}

async function rpgcHealthMacro(mctx) {
    const c = hlCfg();
    if (!settings.enabled || !c.on || !c.tell) return '';
    const m = await rpgcMacroChat(mctx);
    if (!m) return '';
    const H = hlFold(m.chatId, m.chat, m.st, { excludeId: m.excludeId });
    if (H) H.done = hlDoneSince(m.st, m.excludeId ? m.chat.filter(x => x.id !== m.excludeId) : m.chat);
    return hlBlock(H, m.userName);
}
/** What the player did from the Treat tray since the last reply, for the next one. */
function hlDoneSince(st, chat) {
    const ops = st && st.health && Array.isArray(st.health.ops) ? st.health.ops : [];
    const anchor = ledgerAnchor(chat);           // the reply the Treat tray's ops are anchored to (H2B-25)
    const lastA = anchor ? anchor.msg : null;
    return ops.filter(o => lastA && opOnReply(o, lastA)).map(o => o.say).filter(Boolean).slice(-3);
}

/** The catalogue as school → rows by rank, the shape the Mushoku world card reads. */
function spellCatalogIndex(chatId) {
    const cat = spellCatalog(chatId);
    if (!cat) return null;
    const out = {};
    for (const sp of cat.spells) {
        if (sp.ladder !== 'mt' || sp.step === null || !sp.schoolKey || sp.special) continue;
        const list = (out[sp.schoolKey] = out[sp.schoolKey] || []);
        let row = list.find(r => r.step === sp.step);
        if (!row) { row = { rank: MT_MAGIC[sp.step], step: sp.step, spells: [] }; list.push(row); }
        if (!row.spells.includes(sp.name)) row.spells.push(sp.name);
    }
    return Object.keys(out).length ? out : null;
}

/** What the HUD says you can use: a rank per school (Mushoku Tensei), or elements and a Gate grade (Re:Zero). */
function spellReach(chatId, hud) {
    const out = { mode: null, schools: new Map(), elements: new Set(), all: false, cap: null, capFrom: null, gate: null, grade: null, broken: false, casting: null, voiceless: false,
        tiers: new Map(), systems: new Map(), spirits: new Map() };
    if (!hud) return out;
    // the spirits on the HUD, so a spirit art can be cast through its spirit
    try { for (const c of spiritContracts(chatId, hud)) out.spirits.set(lockKey(c.name), c); } catch { /* no contracts */ }
    const lines = worldLines(hud);
    const cm = worldFind(lines, /^Casting Method:\s*(.+)$/i);
    if (cm) { out.casting = cm[1].trim(); out.voiceless = /voiceless|silent|chantless/i.test(cm[1]); }
    const ms = worldFind(lines, /^Magic School:\s*(.+)$/i);
    if (ms) {
        out.mode = 'mt';
        for (const part of ms[1].split(/\s*,\s*/)) {
            const m = part.match(/^(.+?):\s*(.+)$/);
            if (!m) continue;
            const rk = spellRank(m[2]);
            out.schools.set(spellSchoolKey(m[1]), { name: m[1].trim(), rank: m[2].trim(), step: rk.ladder === 'mt' ? rk.step : null });
        }
        return out;
    }
    // Overlord: "System: Arcane (Evocation) LV 7" (a tradition and its tier; LV 11 is Super-Tier), one or more
    const sy = worldAll(lines, /^System:\s*(.+)$/i);
    if (sy.length) {
        for (const m of sy) for (const part of m[1].split(/\s*(?:\/|,|;|\|)\s*/)) {
            const pm = part.match(/^(.+?)\s+(?:LV|Lv|Lvl|Level)\.?\s*(\d{1,2})\b/);
            if (!pm) continue;
            const sf = spellSchoolFrom(pm[1]);
            const lv = Math.min(11, Number(pm[2]));
            if (sf.system) out.tiers.set(spellSchoolKey(sf.school), { name: `${sf.system} (${sf.school})`, lv });
            else out.systems.set(spellSchoolKey(sf.school), { name: sf.school, lv });
        }
        if (out.tiers.size || out.systems.size) { out.mode = 'tier'; return out; }
    }
    // Tensura: "Magic: Aspectual (Fire): Advanced | Holy (Basic): Elementary", a rank for each school held; with no line, no school is held
    if (worldOf(lines) === 'tensura') {
        out.mode = 'ts';
        const ml = worldFind(lines, /^Magic:\s*(.+)$/i);
        for (const unit of ml ? ml[1].split(/\s+\|\s+/) : []) {
            const m = unit.match(/^(.+?):\s*([^:]+)$/);
            if (!m) continue;
            const sf = spellSchoolFrom(m[1]);
            out.schools.set(tsSchoolKey(sf.system, sf.school), { name: m[1].trim(), rank: m[2].trim(), step: tsStep(m[2]) });
        }
        return out;
    }
    const mg = worldFind(lines, /^Magic:\s*([^|]+?)\s*\|\s*Gate:\s*([^|]+?)(?:\s*\|.*)?$/i);
    if (mg) {
        out.mode = 'rz';
        out.all = /\ball elements\b/i.test(mg[1]);
        for (const el of mg[1].replace(/\([^)]*\)/g, ' ').split(/\s*[·\/,&]\s*|\s+and\s+/i)) { const k = spellSchoolKey(el); if (k) out.elements.add(k); }
        out.gate = mg[2].trim();
        out.broken = /^\s*broken\b/i.test(out.gate);
        out.grade = (out.gate.match(/\b(SS|[A-FS])-Rank\b/) || [])[1] || null;
        if (out.grade && !out.broken) {
            // the Gate row decides the scale: read the bot's own table, and only without one use a plain default
            let row = null;
            try { const t = rzRankTables(chatId); row = t && t.gate ? t.gate[out.grade] || null : null; } catch { row = null; }
            let cap = null;
            if (row) for (const m of row.matchAll(/\b(Base|El|Ul|Al)\b/g)) {
                // "cannot cast Ul", "Ul strains the Gate": named, but not freely castable
                if (/\b(cannot|can't|not|never|no|impossible|beyond|fails?|out of reach|strain\w*|risk\w*)\b[^.;]{0,24}$/i.test(row.slice(Math.max(0, m.index - 40), m.index))) continue;
                if (/^[^.;,]{0,14}\b(strain\w*|impossible|fails?|backfire\w*|beyond|risk\w*|cannot|not)\b/i.test(row.slice(m.index + m[0].length, m.index + m[0].length + 40))) continue;
                cap = Math.max(cap === null ? -1 : cap, SPELL_SCALES.indexOf(m[1]));
            }
            if (cap !== null) { out.cap = cap; out.capFrom = 'table'; } else { out.cap = SPELL_GATE_CAP[out.grade]; out.capFrom = 'default'; }
        }
    }
    return out;
}

/** What each reply reported about the spell being studied; a Return by Death forgets practice like everything else. */
function spellStudyFold(chat, excludeId = null, rep = null) {
    const out = { learned: new Map(), last: new Map() };
    const r = rep || simReplies(chat, excludeId);
    r.live.forEach((e, i) => {
        const s = e.d && isPlainObject(e.d.study) ? e.d.study : null;
        if (!s || typeof s.spell !== 'string' || !s.spell.trim()) return;
        const key = lockKey(s.spell);
        out.last.set(key, { name: s.spell, progress: s.progress, note: s.note || null, ago: r.live.length - 1 - i });
        if (s.progress === 'learned' && !out.learned.has(key)) out.learned.set(key, { name: s.spell, ago: r.live.length - 1 - i });
    });
    return out;
}
function spellStudyNormalize(v) {
    if (!isPlainObject(v)) return null;
    const spell = partyText(v.spell ?? v.name, 60) || '';          // '' is filed under the spell the request named (spellStudyFiled)
    if (!spell && !v.progress && !v.note) return null;
    const p = String(v.progress ?? '').toLowerCase().trim();
    const progress = SPELL_PROGRESS.includes(p) ? p : /learn|master|clean|success/.test(p) ? 'learned' : /clos|almost|near/.test(p) ? 'close' : /some|part|progress|practi/.test(p) ? 'some' : 'none';
    return { spell, progress, note: partyText(v.note, 160) };
}

/** The spell each chat's last prompt named as being studied (null: none), noted when the prompt is built (060). */
const studyAsked = new Map();
/**
 * What a reply's record keeps as its study reading: filed under the spell the request named, whatever the model wrote in "spell" (the
 * example names none). Which one that was: the separate call's own (`comp.studyAsked`), the one this swipe's record already has, or for the
 * newest reply the one its prompt named (the spell being studied when nothing was noted). An older reply read for the first time, and a
 * reply asked with no spell being studied, keep what the model wrote.
 */
function spellStudyFiled(comp, prev, chat, st, msgId) {
    const s = comp.study;
    if (!s) return prev.study || null;
    let name = comp.studyAsked;
    if (name === undefined && prev.study) name = prev.study.spell;
    if (name === undefined) {
        const list = Array.isArray(chat) ? chat : [], at = list.findIndex(m => m && m.id === msgId);
        const newest = at < 0 || !list.slice(at + 1).some(m => m && m.role === 'assistant');
        const noted = at >= 0 ? studyAsked.get(chatIdOf(chat)) : undefined;
        if (newest) name = noted !== undefined ? noted : (isPlainObject(st && st.spells) && isPlainObject(st.spells.study) ? st.spells.study.name : null);
    }
    const spell = name || s.spell;
    return spell ? { ...s, spell } : (prev.study || null);
}

/** Everything the list needs for one chat: the catalogue, what the HUD allows, what is known, and a status per spell. */
function spellView(chatId, chat, st, hud, opt = {}) {
    const cat = spellCatalog(chatId);
    if (!cat) return null;
    const reach = spellReach(chatId, hud);
    const fold = spellStudyFold(chat, opt.excludeId || null, opt.rep || null);
    const marks = isPlainObject(st && st.spells) && isPlainObject(st.spells.marks) ? st.spells.marks : {};
    const known = new Set(fold.learned.keys());
    for (const b of (st && Array.isArray(st.spellbook) ? st.spellbook : [])) known.add(lockKey(String(b.name || '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim()));
    const memo = new Map();
    const statusOf = (sp, depth = 0) => {
        if (memo.has(sp.key)) return memo.get(sp.key);
        let s, why = null;
        if (marks[sp.key] === 'known' || (marks[sp.key] !== 'not' && known.has(sp.key))) s = 'known';
        else if (sp.spirit) {
            // a spirit art is cast through its spirit: a contract with it. An art named after a person (Julius's) or no
            // one needs a contracted spirit of its element.
            const named = sp.spirit !== '*' && spiritIsKnown(chatId, sp.spirit);
            const multi = /composite|multiplefold/i.test(sp.school || '');
            const all = [...reach.spirits.values()];
            const own = named ? reach.spirits.get(lockKey(sp.spirit)) : multi ? new Set(all.map(c => c.element).filter(Boolean)).size >= 2 : all.find(c => c.element && spellSchoolKey(c.element) === sp.schoolKey);
            if (own) s = 'reach';
            else { s = 'locked'; why = named ? `a spirit art: needs a contract with ${sp.spirit}` : `a spirit art${sp.spirit !== '*' ? ` (${sp.spirit}'s)` : ''}: needs ${multi ? 'contracted spirits of several elements' : `a contracted ${sp.school ? sp.school + ' ' : ''}spirit`}`; }
        }
        else if (sp.special && !(reach.mode === 'ts' && sp.special === 'forbidden')) s = 'special';     // Forbidden is a rank of Tensura's ladder
        else if (sp.parts.length && depth < 3) {
            const miss = sp.parts.filter(part => {
                const k = spellSchoolKey(part);
                if (reach.mode === 'ts') { const sf = spellSchoolFrom(part), own = reach.schools.get(tsSchoolKey(sf.system, sf.school)); if (own) return (own.step ?? -1) < (tsStep(sp.rank) ?? 0); }
                if (reach.mode === 'mt' && reach.schools.has(k)) return (reach.schools.get(k).step ?? -1) < (sp.ladder === 'mt' && sp.step !== null ? sp.step : 0);
                if (reach.mode === 'rz' && (reach.all || reach.elements.has(k))) return false;
                const other = cat.byKey.get(lockKey(part));
                if (other) { const o = statusOf(other, depth + 1).s; return !(o === 'known' || o === 'reach'); }
                return true;
            });
            if (miss.length) { s = 'locked'; why = `needs ${miss.join(' and ')}`; } else s = reach.mode ? 'reach' : 'listed';
        } else if (reach.mode === 'mt' && sp.ladder === 'mt' && sp.step !== null) {
            const sc = reach.schools.get(sp.schoolKey), have = sc && sc.step !== null ? sc.step : -1;
            s = sp.step <= have ? 'reach' : sp.step === have + 1 ? 'next' : 'locked';
            if (s !== 'reach') why = sc ? `${sc.name} is ${sc.rank}` : `no rank in ${sp.school || 'this school'} yet`;
        } else if (reach.mode === 'ts' && tsStep(sp.rank) !== null) {
            const sc = reach.schools.get(tsSchoolKey(sp.system, sp.school)), have = sc && sc.step !== null ? sc.step : -1, step = tsStep(sp.rank);
            s = step <= have ? 'reach' : sc && step === have + 1 ? 'next' : 'locked';
            if (s !== 'reach') why = sc ? `${sc.name} is ${sc.rank}` : `no rank in ${sp.system ? `${sp.system} (${sp.school})` : sp.school || 'this school'} yet`;
        } else if (reach.mode === 'tier' && sp.ladder === 'tier' && sp.step !== null) {
            const t = reach.tiers.get(sp.schoolKey) || (sp.system ? reach.systems.get(spellSchoolKey(sp.system)) : null) || reach.systems.get(sp.schoolKey);
            if (!t) { s = 'locked'; why = `${sp.school || 'this school'} is not your tradition`; }
            else { s = sp.step <= t.lv ? 'reach' : sp.step === t.lv + 1 ? 'next' : 'locked'; if (s !== 'reach') why = `${t.name} LV ${t.lv}`; }
        } else if (reach.mode === 'rz' && sp.ladder === 'rz' && sp.step !== null) {
            if (!(reach.all || reach.elements.has(sp.schoolKey))) { s = 'locked'; why = `${sp.school || 'this element'} is not on your Magic line`; }
            else if (reach.broken) { s = 'locked'; why = 'your Gate is broken'; }
            else if (reach.cap === null) s = 'reach';
            else { s = sp.step <= reach.cap ? 'reach' : sp.step === reach.cap + 1 ? 'next' : 'locked'; if (s !== 'reach') why = `Gate ${reach.gate}`; }
        } else s = 'listed';
        const r = { s, why };
        memo.set(sp.key, r);
        return r;
    };
    return { cat, reach, fold, marks, known, statusOf };
}

/** The names of the spells you know, for a fight's setup. */
function spellKnownNames(chatId, chat, st, hud) {
    try { const v = spellCfg().on ? spellView(chatId, chat, st, hud) : null; return v ? v.cat.spells.filter(sp => v.statusOf(sp).s === 'known').map(sp => sp.name).slice(0, 40) : []; } catch { return []; }
}

/** The spell being studied, while it is still being studied. */
function spellStudyNow(chatId, chat, st, hud, opt = {}) {
    const s = isPlainObject(st && st.spells) && isPlainObject(st.spells.study) ? st.spells.study : null;
    if (!s || !s.name || !spellCfg().on || !spellCfg().study) return null;
    const v = spellView(chatId, chat, st, hud, opt);
    const key = s.key || lockKey(s.name);
    const sp = v ? v.cat.byKey.get(key) || null : null;
    const fold = v ? v.fold : spellStudyFold(chat, opt.excludeId || null, opt.rep || null);
    if (fold.learned.has(key) || (v && v.marks[key] === 'known')) return null;        // learned: the study is over
    return { key, name: sp ? sp.name : s.name, sp, status: sp ? v.statusOf(sp) : null, last: fold.last.get(key) || null, reach: v ? v.reach : null };
}

/** The Magic card's spell list. */
function spellPanel(chatId, chat, st, hud) {
    if (!spellCfg().on) return null;
    const v = spellView(chatId, chat, st, hud);
    if (!v) return null;
    const { cat, reach } = v;
    const ORDER = { known: 0, reach: 1, next: 2, listed: 3, locked: 4, special: 5 };
    const counts = { known: 0, reach: 0, next: 0, locked: 0, special: 0, listed: 0 };
    const groups = new Map();
    for (const sp of cat.spells) {
        const r = v.statusOf(sp);
        counts[r.s]++;
        const ts = reach.mode === 'ts';
        const gk = (ts ? tsSchoolKey(sp.system, sp.school) : sp.schoolKey) || '~';
        if (!groups.has(gk)) {
            const hs = reach.mode === 'mt' || ts ? reach.schools.get(gk) : null;
            const tt = reach.mode === 'tier' ? (reach.tiers.get(gk) || (sp.system ? reach.systems.get(spellSchoolKey(sp.system)) : null) || reach.systems.get(gk)) : null;
            groups.set(gk, { key: gk, name: ts && sp.system ? `${sp.system} (${sp.school})` : sp.school || 'Other', system: ts ? null : sp.system || null, yours: reach.mode === 'mt' || ts ? !!hs : reach.mode === 'rz' ? (reach.all || reach.elements.has(gk)) : reach.mode === 'tier' ? !!tt : null,
                rank: hs ? hs.rank : tt ? `LV ${tt.lv}` : null, spells: [] });
        }
        const lean = cat.spells.length > 600 && (r.s === 'locked' || r.s === 'listed');
        if (lean && cat.spells.length > 900 && groups.get(gk).yours !== true && !(v.marks[sp.key])) { groups.get(gk).spells.push({ key: sp.key, name: sp.name, rank: sp.rank, step: sp.step, status: r.s, thin: true }); continue; }
        groups.get(gk).spells.push({ key: sp.key, name: sp.name, rank: sp.rank, step: sp.step, status: r.s, why: r.why, effect: lean && sp.effect ? spellText(sp.effect, 90) : sp.effect, chant: lean ? null : sp.chant, cost: sp.cost, parts: sp.parts, needs: sp.needs,
            special: sp.special, melded: sp.melded, series: sp.series, spirit: sp.spirit, mark: v.marks[sp.key] || null });
    }
    const schools = [...groups.values()];
    if (reach.mode === 'ts') for (const g of schools) for (const x of g.spells) x.step = tsStep(x.rank);
    for (const g of schools) g.spells.sort((a, b) => ((a.step ?? 99) - (b.step ?? 99)) || (ORDER[a.status] - ORDER[b.status]) || a.name.localeCompare(b.name));
    schools.sort((a, b) => (Number(!!b.yours) - Number(!!a.yours)) || (a.key === '~' ? 1 : b.key === '~' ? -1 : a.name.localeCompare(b.name)));
    // a rank-up on the HUD: which spells it opened (the newest one, while it is still recent)
    let opened = null;
    try {
        const tl = hmsTimeline(chat).slice(-8);
        for (let i = tl.length - 1; i >= 1 && !opened; i--) {
            const now = spellReach(chatId, tl[i].hud), was = spellReach(chatId, tl[i - 1].hud);
            if (now.mode !== was.mode || !now.mode) continue;
            const ups = [];
            if (now.mode === 'mt') for (const [k, sc] of now.schools) { const p = was.schools.get(k), from = p && p.step !== null ? p.step : -1; if (sc.step !== null && sc.step > from) ups.push({ school: sc.name, from: p ? p.rank : null, to: sc.rank, names: cat.spells.filter(sp => sp.schoolKey === k && sp.ladder === 'mt' && sp.step > from && sp.step <= sc.step && !sp.special).map(sp => sp.name) }); }
            if (now.mode === 'ts') for (const [k, sc] of now.schools) { const p = was.schools.get(k), from = p && p.step !== null ? p.step : -1; if (sc.step !== null && sc.step > from) ups.push({ school: sc.name, from: p ? p.rank : null, to: sc.rank, names: cat.spells.filter(sp => tsSchoolKey(sp.system, sp.school) === k && tsStep(sp.rank) !== null && tsStep(sp.rank) > from && tsStep(sp.rank) <= sc.step).map(sp => sp.name) }); }
            if (now.mode === 'tier') for (const [k, t] of now.tiers) { const p = was.tiers.get(k), from = p ? p.lv : 0; if (t.lv > from) ups.push({ school: t.name, from: p ? `LV ${p.lv}` : null, to: `LV ${t.lv}`, names: cat.spells.filter(sp => sp.ladder === 'tier' && sp.schoolKey === k && sp.step > from && sp.step <= t.lv).map(sp => sp.name) }); }
            if (now.mode === 'rz' && now.cap !== null && was.cap !== null && now.cap > was.cap) ups.push({ school: 'Gate', from: was.gate, to: now.gate, names: cat.spells.filter(sp => sp.ladder === 'rz' && (now.all || now.elements.has(sp.schoolKey)) && sp.step > was.cap && sp.step <= now.cap).map(sp => sp.name) });
            if (ups.length) opened = { ago: tl.length - 1 - i, ups: ups.map(u => ({ ...u, names: u.names.slice(0, 24) })) };
        }
    } catch { opened = null; }
    const now = spellStudyNow(chatId, chat, st, hud), sn = now && !now.sp && pforgeOn() && pforgeMade(st, now.key) ? null : now;      // what no spell list holds stands in the Power Forge
    return {
        total: cat.spells.length, counts, schools, mode: reach.mode, opened,
        casting: reach.casting ? { method: reach.casting, voiceless: reach.voiceless } : null,
        gate: reach.mode === 'rz' ? { text: reach.gate, cap: reach.cap !== null ? SPELL_SCALES[reach.cap] : null, from: reach.capFrom, broken: reach.broken } : null,
        study: sn ? { key: sn.key, name: sn.name, status: sn.status ? sn.status.s : null, why: sn.status ? sn.status.why : null, progress: sn.last ? sn.last.progress : null, note: sn.last ? sn.last.note : null, ago: sn.last ? sn.last.ago : null } : null,
        canStudy: spellCfg().study
    };
}

/** While a spell is being studied: what the lorebook says about it, and that learning takes practice and rank. */
function spellStudyText(chatId, chat, st, hud, userName, opt = {}) {
    const sn = spellStudyNow(chatId, chat, st, hud, opt);
    if (!sn) return '';
    const sp = sn.sp, who = userName || 'the player', made = sp ? null : pforgeMade(st, sn.key);
    if (made) return pforgeStudyText(made, who, sn.last, pforgeOwn(made, chatId));          // a power of the Power Forge that no spell list holds
    const bits = [];
    if (sp) {
        bits.push(`${sp.name}${[sp.school, sp.rank].filter(Boolean).length ? ` (${[sp.school, sp.rank].filter(Boolean).join(', ')})` : ''}`);
        if (sp.effect) bits.push(`what it does: ${sp.effect}`);
        if (sp.chant) bits.push(`chant: ${sp.chant}${sn.reach && sn.reach.voiceless ? ' (the HUD says voiceless casting, so the chant is optional)' : ''}`);
        if (sp.parts.length) bits.push(`made from: ${sp.parts.join(' + ')}`);
        if (sp.needs) bits.push(`needs: ${sp.needs}`);
    } else bits.push(sn.name);
    let s = `${SPELL_STUDY_HEAD}\n${who} is studying a spell. From the lorebook — ${bits.join('; ')}.`;
    s += ` This is a reminder, not a rule: the core's own rules on rank, mana and casting decide what can be learned and how fast. Learning takes practice over time, and a first try is rarely clean.`;
    if (sn.status && sn.status.s === 'locked') s += ` By the HUD this spell is out of reach for now (${sn.status.why || 'above their rank'}): practice can build toward it, but it cannot be cast yet.`;
    else if (sn.status && sn.status.s === 'next') s += ` By the HUD it sits one rank above what they can cast (${sn.status.why || 'the next rank'}): it comes with that rank, not before.`;
    else if (sn.status && sn.status.s === 'special') s += ` The lorebook marks it ${sp && sp.special ? sp.special : 'special'}: it is not learned by rank or ordinary practice.`;
    if (sn.last && sn.last.progress && sn.last.progress !== 'none') s += ` So far: ${sn.last.progress}${sn.last.note ? ` (${sn.last.note})` : ''}.`;
    return s;
}

/**
 * What to report while a spell is being studied (Prompt 1, P2): `json` and `rules` are the side-panel rules (the spell named by the
 * request, not in them), `lines` the spell studied now. Not studying: null, or with `opt.keep` (studied before: option C) the rules alone.
 */
function spellStudyRequest(chatId, chat, st, hud, userName, opt = {}) {
    const who = userName || 'the player';
    const json = '"study": {"spell": "\u2026", "progress": "none|some|close|learned", "note": "what the practice showed, one line"}';
    const rules = `"study": how ${who}'s practice of the spell the request names went in this reply: "none" when not practised, "some" or "close" as real practice builds, "learned" only for the first clean cast, once the practice, the rank and the casting the world asks for are all there.`;
    const sn = isPlainObject(st && st.spells) && st.spells.study ? spellStudyNow(chatId, chat, st, hud, opt) : null;
    if (!sn) return opt.keep && spellCfg().on && spellCfg().study ? { json, rules, lines: [], asked: false } : null;
    return { json, rules, lines: [`${who} is studying ${sn.name}.`], asked: true, study: sn.name };
}

/** The player's hand: study a spell, stop, mark one known or not known. Kept per chat. */
async function spellEdit(chatId, p) {
    const st = await getChatState(chatId);
    if (!isPlainObject(st.spells)) st.spells = {};
    const s = st.spells;
    if (!isPlainObject(s.marks)) s.marks = {};
    const name = String(p.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
    const key = p.key ? lockKey(p.key) : lockKey(name);
    if (p.op === 'study') { if (!key) return; s.study = { key, name: name || key, at: Date.now() }; if (s.marks[key] === 'known') delete s.marks[key]; }
    else if (p.op === 'stop') s.study = null;
    else if (p.op === 'mark') {
        if (!key) return;
        if (p.as === 'known' || p.as === 'not') s.marks[key] = p.as; else delete s.marks[key];
        if (p.as === 'known' && s.study && s.study.key === key) s.study = null;
    } else if (p.op === 'reset') { s.marks = {}; s.study = null; }
    else return;
    const keys = Object.keys(s.marks);
    if (keys.length > 300) for (const k of keys.slice(0, keys.length - 300)) delete s.marks[k];
    await saveChatState(chatId, st);
}

