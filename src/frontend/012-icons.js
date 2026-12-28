// ─────────────────────────── HUD icons ───────────────────────────
// Body & Health 2: the HUD icon library (design contract "Design 2", B10 and B11; the drawings of Wave 4K). Top-level, before setup(ctx):
// the figure, the rest of the Body card and the status and effects chips read HUD_ICONS, hudIcon, hudIconFor and HUD_LEX from here. The
// tone classes hudIcon writes (.hico, .t-<tone>) are in 010-css.js.
// Plain top-level consts and functions: no imports, no DOM, no raster images.
//
// HUD_ICONS: id -> { name, tone, d? }
//   name  the sheet's label. Display words come from the engine (statuses), from HUD_LEX (illnesses) or from the pill
//         words in strings.md; `name` is the icon's own name, for the icon sheet and for review.
//   tone  one of HUD_TONES (the sheet's colour snapped to the nearest tone, contract B10), or '' for an icon drawn in the text
//         colour around it (no t- class)
//   d     only on the small interface signs (move, zoom, the sources): stroke path data on the 24 grid. Every other icon's drawing is in
//         HUD_ART (013-icon-art.js), from the round 3 sheets (Half's images/Glass HUD round 3/R3-icons-*.png).
// Ids: the engine's keys where one exists (NPC_STATUS keys, wound kinds of hlKindOf, HL_CARE values and wound states);
// new statuses S1-S13 use the keys proposed in strings.md; everything else is kebab-case.

const HUD_TONES = ['accent', 'ok', 'lime', 'warn', 'orange', 'danger', 'violet', 'ice'];

const hiN = n => Math.round(n * 100) / 100;

const HUD_ICONS = {};

// ── statuses: R3-icons-body-a-1, body-b-1, free-1, mind-a-1, mind-b-1 (NPC_STATUS keys; S1-S13 new keys) ──
Object.assign(HUD_ICONS, {
    // body-a
    asleep: { name: 'Asleep', tone: 'violet' },
    ko: { name: 'Knocked out', tone: 'violet' },
    stunned: { name: 'Stunned', tone: 'warn' },
    paralyzed: { name: 'Paralysed', tone: 'accent' },
    coma: { name: 'Coma', tone: 'ice' },
    dead: { name: 'Dead', tone: 'accent' },
    dying: { name: 'Bleeding out', tone: 'danger' },
    bleeding: { name: 'Bleeding', tone: 'danger' },
    shock: { name: 'In shock', tone: 'orange' },
    suffocating: { name: 'Suffocating', tone: 'accent' },
    crippled: { name: 'Crippled', tone: 'warn' },
    injured: { name: 'Injured', tone: 'orange' },
    // body-b
    blinded: { name: 'Blinded', tone: 'accent' },
    deafened: { name: 'Deafened', tone: 'violet' },
    silenced: { name: 'Silenced', tone: 'violet' },
    burning: { name: 'On fire', tone: 'danger' },
    // Freezing takes sickness-4's drawing (a person hugging itself, a snowflake); body-b's plain snowflake is Frostnip's
    freezing: { name: 'Freezing', tone: 'ice' },
    overheated: { name: 'Overheated', tone: 'orange' },
    exhausted: { name: 'Exhausted', tone: 'warn' },
    starving: { name: 'Starving', tone: 'warn' },
    out_of_mana: { name: 'Out of mana', tone: 'violet' },
    weakened: { name: 'Weakened', tone: 'warn' },
    regenerating: { name: 'Regenerating', tone: 'ok' },
    pregnant: { name: 'Pregnant', tone: 'violet' },
    // free-1
    tied: { name: 'Tied up', tone: 'warn' },
    grappled: { name: 'Grappled', tone: 'orange' },
    prisoner: { name: 'Prisoner', tone: 'accent' },
    sealed: { name: 'Sealed away', tone: 'violet' },
    confined: { name: 'Confined', tone: 'accent' },
    expelled: { name: 'Expelled', tone: 'danger' },
    missing: { name: 'Missing', tone: 'warn' },
    unreachable: { name: 'Unreachable', tone: 'violet' },
    hiding: { name: 'Hiding', tone: 'ok' },
    away: { name: 'Away', tone: 'accent' },
    hunted: { name: 'Hunted', tone: 'danger' },
    disguised: { name: 'In disguise', tone: 'violet' },
    // mind-a
    panicked: { name: 'Panicked', tone: 'orange' },
    frightened: { name: 'Frightened', tone: 'warn' },
    furious: { name: 'Furious', tone: 'danger' },
    grieving: { name: 'Grieving', tone: 'accent' },
    withdrawn: { name: 'Withdrawn', tone: 'violet' },
    traumatized: { name: 'Traumatized', tone: 'violet' },
    berserk: { name: 'Berserk', tone: 'danger' },
    controlled: { name: 'Controlled', tone: 'violet' },
    charmed: { name: 'Charmed', tone: 'violet' },
    name_eaten: { name: 'Name eaten', tone: 'warn' },
    amnesia: { name: 'Memory gone', tone: 'accent' },
    // mind-b
    sick: { name: 'Sick', tone: 'lime' },
    poisoned: { name: 'Poisoned', tone: 'ok' },
    drunk: { name: 'Drunk', tone: 'warn' },
    drugged: { name: 'Drugged', tone: 'violet' },
    withdrawal: { name: 'Withdrawal', tone: 'danger' },
    cursed: { name: 'Cursed', tone: 'violet' },
    blessed: { name: 'Blessed', tone: 'warn' },
    contracted: { name: 'Under contract', tone: 'warn' },
    invisible: { name: 'Invisible', tone: 'accent' },
    transformed: { name: 'Transformed', tone: 'ok' },
    shielded: { name: 'Shielded', tone: 'accent' },
    channeling: { name: 'Channeling', tone: 'violet' },
});
// ── illnesses, symptoms and afflictions: R3-icons-sickness-1 to -5 (HUD_LEX icons; kebab-case ids) ──
Object.assign(HUD_ICONS, {
    // sickness-1. Common cold and Cancer are drawn new: a nose with drops, not a tissue box; dark cells, not a ribbon
    'common-cold': { name: 'Common cold', tone: 'ok' },
    fever: { name: 'Fever', tone: 'warn' },
    cough: { name: 'Cough', tone: 'accent' },
    'shortness-of-breath': { name: 'Shortness of breath', tone: 'ok' },
    headache: { name: 'Headache', tone: 'warn' },
    migraine: { name: 'Migraine', tone: 'violet' },
    tremor: { name: 'Tremor', tone: 'violet' },
    nausea: { name: 'Nausea', tone: 'lime' },
    scratches: { name: 'Scratches', tone: 'danger' },
    lesion: { name: 'Lesion', tone: 'violet' },
    bitten: { name: 'Bitten', tone: 'warn' },
    laceration: { name: 'Laceration', tone: 'danger' },
    dizziness: { name: 'Dizziness', tone: 'accent' },
    tumour: { name: 'Tumour', tone: 'violet' },
    cancer: { name: 'Cancer', tone: 'violet' },
    zombification: { name: 'Zombification', tone: 'lime' },
    // sickness-2 (symptoms)
    chills: { name: 'Chills', tone: 'accent' },
    'night-sweats': { name: 'Night sweats', tone: 'violet' },
    'body-aches': { name: 'Body aches', tone: 'warn' },
    'joint-stiffness': { name: 'Joint stiffness', tone: 'warn' },
    sneezing: { name: 'Sneezing', tone: 'accent' },
    'sore-throat': { name: 'Sore throat', tone: 'danger' },
    wheezing: { name: 'Wheezing', tone: 'violet' },
    'hoarse-voice': { name: 'Hoarse voice', tone: 'violet' },
    vomiting: { name: 'Vomiting', tone: 'lime' },
    diarrhoea: { name: 'Diarrhoea', tone: 'warn' },
    'abdominal-cramps': { name: 'Abdominal cramps', tone: 'orange' },
    'loss-of-appetite': { name: 'Loss of appetite', tone: 'accent' },
    'blurred-vision': { name: 'Blurred vision', tone: 'accent' },
    tinnitus: { name: 'Tinnitus', tone: 'violet' },
    numbness: { name: 'Numbness', tone: 'accent' },
    palpitations: { name: 'Palpitations', tone: 'danger' },
    // sickness-3 (afflictions)
    influenza: { name: 'Influenza', tone: 'violet' },
    pneumonia: { name: 'Pneumonia', tone: 'warn' },
    asthma: { name: 'Asthma', tone: 'accent' },
    bronchitis: { name: 'Bronchitis', tone: 'orange' },
    dermatitis: { name: 'Dermatitis', tone: 'danger' },
    hives: { name: 'Hives', tone: 'violet' },
    abscess: { name: 'Abscess', tone: 'orange' },
    jaundice: { name: 'Jaundice', tone: 'warn' },
    anaemia: { name: 'Anaemia', tone: 'danger' },
    dehydration: { name: 'Dehydration', tone: 'ice' },
    'food-poisoning': { name: 'Food poisoning', tone: 'lime' },
    arthritis: { name: 'Arthritis', tone: 'warn' },
    'mana-fever': { name: 'Mana fever', tone: 'violet' },
    crystallisation: { name: 'Crystallisation', tone: 'ice' },
    petrification: { name: 'Petrification', tone: 'accent' },
    'spore-blight': { name: 'Spore blight', tone: 'ok' },
    // sickness-4 (cold and hardship); Freezing is with the statuses
    'cold-exposure': { name: 'Cold exposure', tone: 'ok' },
    hypothermia: { name: 'Hypothermia', tone: 'violet' },
    chilblains: { name: 'Chilblains', tone: 'danger' },
    frostnip: { name: 'Frostnip', tone: 'ice' },
    frostbite: { name: 'Frostbite', tone: 'ice' },
    'deep-frostbite': { name: 'Deep frostbite', tone: 'violet' },
    'snow-blindness': { name: 'Snow blindness', tone: 'ice' },
    lice: { name: 'Lice', tone: 'warn' },
    'intestinal-worms': { name: 'Intestinal worms', tone: 'lime' },
    malnourished: { name: 'Malnourished', tone: 'warn' },
    toothache: { name: 'Toothache', tone: 'danger' },
    // sickness-5 (medieval illnesses)
    consumption: { name: 'Consumption', tone: 'danger' },
    'camp-fever': { name: 'Camp Fever', tone: 'warn' },
    'slow-fever': { name: 'Slow Fever', tone: 'warn' },
    'bloody-flux': { name: 'Bloody Flux', tone: 'danger' },
    measles: { name: 'Measles', tone: 'danger' },
    smallpox: { name: 'Smallpox', tone: 'orange' },
    'bubonic-plague': { name: 'Bubonic plague', tone: 'violet' },
    leprosy: { name: 'Leprosy', tone: 'accent' },
    scurvy: { name: 'Scurvy', tone: 'warn' },
    gout: { name: 'Gout', tone: 'orange' },
    'holy-fire': { name: 'Holy Fire', tone: 'warn' },
    rabies: { name: 'Rabies', tone: 'danger' },
});

// ── wounds, bleeding, burns and frost: R3-icons-wounds-a-1 and wounds-b-1 (wound kinds of hlKindOf; W1-W7; degrees) ──
Object.assign(HUD_ICONS, {
    cut: { name: 'Cut', tone: 'danger' },
    deep: { name: 'Deep wound', tone: 'danger' },
    bite: { name: 'Bite', tone: 'warn' },
    lodged: { name: 'Embedded', tone: 'warn' },
    fracture: { name: 'Fracture', tone: 'orange' },
    dislocated: { name: 'Dislocated', tone: 'orange' },
    sprain: { name: 'Sprain', tone: 'warn' },
    strain: { name: 'Strain', tone: 'warn' },
    bruise: { name: 'Bruise', tone: 'violet' },
    concussion: { name: 'Concussion', tone: 'violet' },
    internal: { name: 'Internal', tone: 'danger' },
    burn: { name: 'Burn', tone: 'orange' },
    amputated: { name: 'Lost limb', tone: 'accent' },
    infection: { name: 'Infection', tone: 'lime' },
    venom: { name: 'Venom', tone: 'ok' },
    necrotic: { name: 'Necrotic', tone: 'violet' },
    // wounds-b: burn degrees (W3), frost degrees (W4; Frostnip and Frostbite are drawn above), Infected, the bleed levels
    'burn-1': { name: '1st-degree burn', tone: 'warn' },
    'burn-2': { name: '2nd-degree burn', tone: 'orange' },
    'burn-3': { name: '3rd-degree burn', tone: 'orange' },
    'burn-4': { name: '4th-degree burn', tone: 'danger' },
    infected: { name: 'Infected', tone: 'lime' },
    'bleed-1': { name: 'Light bleeding', tone: 'danger' },
    'bleed-2': { name: 'Moderate bleeding', tone: 'danger' },
    'bleed-3': { name: 'Heavy bleeding', tone: 'danger' },
    'bleed-4': { name: 'Arterial bleeding', tone: 'danger' },
});

// ── care and healing: R3-icons-wounds-c-1 (HL_CARE values and wound states; W1 Cauterized, W5 Reopened, W7 Healed by magic), and "Treated" ──
Object.assign(HUD_ICONS, {
    clean: { name: 'Bandaged', tone: 'ok' },
    splint: { name: 'Splinted', tone: 'accent' },
    tourniquet: { name: 'Tourniquet', tone: 'warn' },
    stitched: { name: 'Stitched', tone: 'violet' },
    cauterized: { name: 'Cauterized', tone: 'orange' },
    'clean-dressing': { name: 'Clean dressing', tone: 'ok' },
    dirty: { name: 'Dirty dressing', tone: 'warn' },
    'healed-magic': { name: 'Healed by magic', tone: 'violet' },
    mending: { name: 'Mending', tone: 'accent' },
    healed: { name: 'Healed', tone: 'ok' },
    crooked: { name: 'Healed crooked', tone: 'warn' },
    permanent: { name: 'Permanent', tone: 'accent' },
    scar: { name: 'Scar', tone: 'danger' },
    reopened: { name: 'Reopened', tone: 'danger' },
    treated: { name: 'Treated', tone: 'ok' },
});

// ── the card's own symbols (not on the sheets; drawn new in their style): the Resources icons (B5), the Protection header (B7), Edit, the
//    Lost mark, the step pulse, and the signs of its lines (the time left, the temperature, a medicine, an artery) ──
Object.assign(HUD_ICONS, {
    blood: { name: 'Blood', tone: 'danger' },
    mana: { name: 'Mana', tone: 'violet' },
    stamina: { name: 'Stamina', tone: 'warn' },
    shield: { name: 'Protection', tone: 'accent' },
    edit: { name: 'Edit', tone: 'accent' },
    lost: { name: 'Lost', tone: 'accent' },
    lock: { name: 'Locked', tone: 'accent' },
    check: { name: 'Check', tone: 'accent' },
    step: { name: 'Severity', tone: 'accent' },
    'time-left': { name: 'Time left', tone: 'danger' },
    temperature: { name: 'Temperature', tone: 'ice' },
    medicine: { name: 'Medicine', tone: 'ok' },
    artery: { name: 'Artery', tone: 'danger' },
});

// ── Design 3 (trust and control, Wave 4C base; Q84-3): the source, move, zoom, door, window, reply and pin glyphs of
//    tasks/design/trust4c/strings.md §4, after the 4C reference (trust4c-lib.js). Tones as the approved reference shots
//    draw them (Q85-1): src-lore violet and window ice; the rest '' (no tone), drawn in the text colour around them. strings.md's tone
//    words are the designer's sheet labels. ──
Object.assign(HUD_ICONS, {
    'src-hud': { name: 'HUD line', tone: '', d: 'M4 5h16v14H4zM4 9h16M7 12.5h6M7 15.5h9' },
    'src-lore': { name: 'Lorebook entry', tone: 'violet', d: 'M5 4.5h9.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h9.5M9 8h5' },
    'src-story': { name: 'Story text', tone: '', d: 'M6 5h12M6 9h12M6 13h12M6 17h7' },
    'src-you': { name: 'Your own hand', tone: '', d: 'M8 12V6.5a1.5 1.5 0 0 1 3 0V11M11 10V5a1.5 1.5 0 0 1 3 0v6M14 10.5V7a1.5 1.5 0 0 1 3 0v6.5c0 3.6-2.4 6.5-6 6.5-2.6 0-4-1.4-5.4-3.6L4 13.6a1.5 1.5 0 0 1 2.4-1.8L8 14' },
    move: { name: 'Move', tone: '', d: 'M4 12h13M13 7l5 5-5 5' },
    'zoom-out': { name: 'Zoom out', tone: '', d: 'M6 12h12' },
    'zoom-in': { name: 'Zoom in', tone: '', d: 'M6 12h12M12 6v12' },
    fit: { name: 'Fit', tone: '', d: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5' },
    door: { name: 'Door', tone: '', d: 'M5 19h14M7 19V7M7 7a12 12 0 0 1 12 12' },
    window: { name: 'Window', tone: 'ice', d: 'M3 10h18v4H3zM3 12h18' },
    reply: { name: 'Reply', tone: '', d: 'M4 6h16v10H9l-4 3v-3H4z' },
    pin: { name: 'You are here', tone: '', d: 'M12 21s-6-5.6-6-10.5a6 6 0 0 1 12 0C18 15.4 12 21 12 21zM12 8.2v4.6M9.7 10.5h4.6' },
});

// ── hudIcon(id, size, tone): the <svg> for an icon. size 16 (chips), 20 (pills), 24 (badges, rows), 36 (resources). A drawn symbol is its
//    outline twice: a wash of the closed shapes, and the line, made wider with a stroke round it the smaller it is shown, so it reads at 16 px
//    and stays fine at 36. An interface sign is a stroke of the same weight at every size: 1.6 on the 24 grid at 24 px, a little heavier when
//    drawn smaller. `tone` overrides the icon's own tone (the wound list paints a kind icon in its zone's step colour). Unknown id: ''. ──
function hudIcon(id, size, tone) {
    const ic = HUD_ICONS[id];
    if (!ic) return '';
    const s = size || 16, t = tone || ic.tone, art = HUD_ART[id];
    const box = (cls, g, more) => `<svg class="hico${cls}${t ? ' t-' + t : ''}" viewBox="0 0 ${g} ${g}" width="${s}" height="${s}" aria-hidden="true" focusable="false"${more}>`;
    if (art) {
        const [own, d] = art, line = s <= 16 ? 7.6 : s <= 20 ? 6.8 : s <= 28 ? 5.8 : 4.4;   // on the 96 grid; the outline is on 480
        return `${box(' drawn', 480, '')}<path class="iw" d="${d}"/><path class="il" d="${d}" stroke-width="${Math.round(5 * Math.max(0, line - own))}"/></svg>`;
    }
    const sw = s <= 16 ? 2 : s <= 18 ? 1.8 : 1.6;
    return `${box('', 24, ` fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`)}<path d="${ic.d}"/></svg>`;
}

// ── hudIconFor(kind, state): the icon id for a wound, a care state, a bleed level or a degree. ──
//   hudIconFor('wound', a)        a = an affliction record { kind, sev, bleed, infected, state, dressing, text, necrotic, reopened, healedBy }
//                                 -> the kind's icon, with W3 burn degrees, W4 frost degrees, "Deep cut" -> deep, "Cracked rib" -> fracture
//   hudIconFor('care', value)     value = a dressing (clean, splint, tourniquet, stitched, cauterized, dirty) or a state
//                                 (treated, splinted, healed, permanent, raw, mending, crooked, scar, reopened, magic)
//   hudIconFor('bleed', 1..4)     light, moderate, heavy, arterial
//   hudIconFor('burn', sev)       sev 0..3 -> 1st..4th degree (W3)
//   hudIconFor('frost', sev)      sev 0 -> frostnip, 1..2 -> frostbite, 3 -> deep frostbite (W4)
//   hudIconFor(<wound kind>, sev) the same as 'wound' for a bare kind
const HUD_KIND_ICON = { cut: 'cut', deep: 'deep', bite: 'bite', lodged: 'lodged', fracture: 'fracture', sprain: 'sprain', dislocated: 'dislocated', strain: 'strain', bruise: 'bruise', concussion: 'concussion', internal: 'internal', burn: 'burn', frostbite: 'frostbite', amputated: 'amputated', infection: 'infection', venom: 'venom', sick: 'sick', necrotic: 'necrotic', other: 'injured' };
const HUD_CARE_ICON = { clean: 'clean', bandaged: 'clean', splint: 'splint', splinted: 'splint', tourniquet: 'tourniquet', stitched: 'stitched', cauterized: 'cauterized', dirty: 'dirty', 'clean-dressing': 'clean-dressing', treated: 'treated', healed: 'healed', permanent: 'permanent', mending: 'mending', crooked: 'crooked', scar: 'scar', reopened: 'reopened', magic: 'healed-magic', 'healed-magic': 'healed-magic' };
function hudIconFor(kind, state) {
    if (kind === 'bleed') return state >= 1 ? 'bleed-' + Math.min(4, Math.max(1, Math.round(state))) : '';
    if (kind === 'burn') return 'burn-' + (Math.min(3, Math.max(0, state | 0)) + 1);
    if (kind === 'frost') return (state | 0) >= 3 ? 'deep-frostbite' : (state | 0) >= 1 ? 'frostbite' : 'frostnip';
    if (kind === 'care') return HUD_CARE_ICON[state] || '';
    const a = kind === 'wound' ? (state || {}) : { kind, sev: typeof state === 'number' ? state : (state || {}).sev };
    if (a.necrotic) return 'necrotic';
    if (a.piece) return 'lost';                                          // an eye or a finger: not the lost limb's stump
    if (a.kind === 'burn' && a.sev != null) return hudIconFor('burn', a.sev);
    if (a.kind === 'frostbite' && a.sev != null) return hudIconFor('frost', a.sev);
    return HUD_KIND_ICON[a.kind] || 'injured';
}

// ── HUD_LEX (B11): one line per Status-Effects.txt entry that is not already a status (NPC_STATUS today, and S1-S13) or a
//    wound kind (hlKindOf, with W6 Dislocated; "Deep cut", "Deep wound" and "Cracked rib" are kinds too). The six Injury
//    severity words are left out: they are the panel's own scale, worked out from the wound fields, never read from text.
//    [id, label exactly as the file spells it, icon id, expression with the common synonyms]. Display only: the list lives in
//    the panel and never goes into a prompt (zero tokens). File order. Lines 1-68 are the illnesses, symptoms and afflictions
//    (the "about 70" of B11); the last 27 are the wound-state words (bleed levels, degrees, care, healing), so an effect
//    named "Heavy bleeding" or "Splinted" in the immersive mode or the fight window also gets its icon. ──
const HUD_LEX = [
    // Senses and movement
    ['blurred-vision', 'Blurred vision', 'blurred-vision', /\b(blurr(ed|y|ing) (vision|sight|eyes)|(vision|sight) (is )?blurr(ed|y)|double vision)\b/i],
    ['tinnitus', 'Tinnitus', 'tinnitus', /\b(tinnitus|ringing (in (the|his|her|their|my) )?ears?|ears? (are )?ringing)\b/i],
    ['numbness', 'Numbness', 'numbness', /\b(numb(ness|ed)?|pins and needles|no feeling in)\b/i],
    ['tremor', 'Tremor', 'tremor', /\b(tremors?|trembl(ing|es)|shak(ing|y) hands?|the shakes)\b/i],
    ['dizziness', 'Dizziness', 'dizziness', /\b(dizz(y|iness)|vertigo|light-?headed(ness)?|giddy|giddiness)\b/i],
    // Physical condition and nourishment
    ['malnourished', 'Malnourished', 'malnourished', /\b(malnourish(ed|ment)|malnutrition|underfed|emaciated|half-starved)\b/i],
    ['dehydration', 'Dehydration', 'dehydration', /\b(dehydrat(ed|ion)|parched|dried out)\b/i],
    ['loss-of-appetite', 'Loss of appetite', 'loss-of-appetite', /\b(loss of appetite|lost (his|her|their|my) appetite|no appetite|off (his|her|their|my) food|anorexia)\b/i],
    // Wounds and injuries
    ['scratches', 'Scratches', 'scratches', /\b(scratch(es|ed)|grazes?|grazed|scrapes?|scraped|abrasions?)\b/i],
    ['laceration', 'Laceration', 'laceration', /\b(lacerat(ion|ions|ed)|gash(es|ed)?|torn (skin|flesh))\b/i],
    ['bitten', 'Bitten', 'bitten', /\b(bitten|bite marks?|teeth marks?)\b/i],
    ['necrotic', 'Necrotic', 'necrotic', /\b(necro(tic|sis)|gangren(e|ous)|rotting (flesh|wound)|dead flesh|black(ened)? wound)\b/i],
    // Bleeding
    ['light-bleeding', 'Light bleeding', 'bleed-1', /\b((light|minor|slight) bleed(ing)?|bleeding (lightly|a little|slightly)|oozing blood)\b/i],
    ['moderate-bleeding', 'Moderate bleeding', 'bleed-2', /\b(moderate(ly)? bleed(ing)?|bleeding (moderately|steadily))\b/i],
    ['heavy-bleeding', 'Heavy bleeding', 'bleed-3', /\b((heavy|severe|profuse|bad) bleed(ing)?|bleeding (heavily|badly|profusely)|haemorrhag(e|ing)|hemorrhag(e|ing))\b/i],
    ['arterial-bleeding', 'Arterial bleeding', 'bleed-4', /\b(arterial (bleed(ing)?|spurt(ing)?)|(severed|cut|nicked) (an |the )?artery|spurting blood|blood spurting)\b/i],
    // Heat and burns
    ['1st-degree-burn', '1st-degree burn', 'burn-1', /\b((1st|first)[- ]degree burns?|superficial burns?|sunburn(ed|t)?|scald(ed)?)\b/i],
    ['2nd-degree-burn', '2nd-degree burn', 'burn-2', /\b((2nd|second)[- ]degree burns?|blister(ed|ing)? burns?|burns? blister(ed|ing)?|partial[- ]thickness burns?)\b/i],
    ['3rd-degree-burn', '3rd-degree burn', 'burn-3', /\b((3rd|third)[- ]degree burns?|full[- ]thickness burns?|charred (skin|flesh))\b/i],
    ['4th-degree-burn', '4th-degree burn', 'burn-4', /\b((4th|fourth)[- ]degree burns?|burn(ed|t) to the bone|charred to the bone)\b/i],
    // Cold and exposure
    ['cold-exposure', 'Cold exposure', 'cold-exposure', /\b(cold exposure|exposure to (the )?cold|exposed to (the )?cold|chilled to the bone|frozen through)\b/i],
    ['hypothermia', 'Hypothermia', 'hypothermia', /\b(hypotherm(ia|ic))\b/i],
    ['chilblains', 'Chilblains', 'chilblains', /\b(chilblains?|pernio)\b/i],
    ['frostnip', 'Frostnip', 'frostnip', /\b(frost ?nip(ped)?|frost-nipped|nipped by (the )?frost)\b/i],
    ['deep-frostbite', 'Deep frostbite', 'deep-frostbite', /\b((deep|severe|bad) frostbite|black(ened)? (fingers|toes)|frozen solid)\b/i],
    ['snow-blindness', 'Snow blindness', 'snow-blindness', /\b(snow[- ]?blind(ness|ed)?)\b/i],
    // Sickness and disease
    ['infected', 'Infected', 'infected', /\b(infected|festering|septic|pus|oozing pus|suppurat(ing|ion))\b/i],
    ['common-cold', 'Common cold', 'common-cold', /\b(common cold|head cold|(caught|has|got|with) a cold|sniffles|runny nose|stuffy nose|catarrh)\b/i],
    ['influenza', 'Influenza', 'influenza', /\b(influenza|flu|grippe)\b/i],
    ['pneumonia', 'Pneumonia', 'pneumonia', /\b(pneumonia|lung fever|chest infection|inflammation of the lungs)\b/i],
    ['asthma', 'Asthma', 'asthma', /\b(asthma(tic)?)\b/i],
    ['bronchitis', 'Bronchitis', 'bronchitis', /\b(bronchitis|chesty cough|bronchial)\b/i],
    ['food-poisoning', 'Food poisoning', 'food-poisoning', /\b(food poisoning|bad (meat|food|fish|water)|ptomaine)\b/i],
    ['dermatitis', 'Dermatitis', 'dermatitis', /\b(dermatitis|eczema|rash(es)?|itchy skin|skin rash)\b/i],
    ['abscess', 'Abscess', 'abscess', /\b(abscess(es)?|boils?|carbuncles?)\b/i],
    ['anaemia', 'Anaemia', 'anaemia', /\b(ana?emi(a|c))\b/i],
    ['arthritis', 'Arthritis', 'arthritis', /\b(arthritis|arthritic|rheumatism|rheumatic)\b/i],
    ['tumour', 'Tumour', 'tumour', /\b(tumou?rs?|growth on|a lump in|swelling that will not go down)\b/i],
    ['cancer', 'Cancer', 'cancer', /\b(cancer(ous)?|canker|carcinoma|wasting growth)\b/i],
    ['lice', 'Lice', 'lice', /\b(lice|louse|nits|lice-ridden|crawling with lice)\b/i],
    ['intestinal-worms', 'Intestinal worms', 'intestinal-worms', /\b(intestinal worms|tapeworms?|roundworms?|has worms|gut worms)\b/i],
    // Medieval illnesses
    ['consumption', 'Consumption', 'consumption', /\b(consumption|consumptive|phthisis|wasting cough|tuberculosis|white plague)\b/i],
    ['camp-fever', 'Camp Fever', 'camp-fever', /\b(camp fever|typhus|gaol fever|jail fever|ship fever)\b/i],
    ['slow-fever', 'Slow Fever', 'slow-fever', /\b(slow fever|typhoid|enteric fever)\b/i],
    ['bloody-flux', 'Bloody Flux', 'bloody-flux', /\b(bloody flux|dysentery|the flux|bloody stools?)\b/i],
    ['measles', 'Measles', 'measles', /\b(measles|rubeola)\b/i],
    ['smallpox', 'Smallpox', 'smallpox', /\b(smallpox|small pox|variola|the pox)\b/i],
    ['bubonic-plague', 'Bubonic plague', 'bubonic-plague', /\b(bubonic plague|black death|the plague|buboes|pestilence)\b/i],
    ['leprosy', 'Leprosy', 'leprosy', /\b(leprosy|leprous|lepers?|hansen'?s disease)\b/i],
    ['scurvy', 'Scurvy', 'scurvy', /\b(scurvy|scorbutic|scorbutus)\b/i],
    ['gout', 'Gout', 'gout', /\b(gout|gouty|podagra)\b/i],
    ['holy-fire', 'Holy Fire', 'holy-fire', /\b(holy fire|(st\.?|saint) anthony'?s fire|ergotism|ergot poisoning)\b/i],
    ['rabies', 'Rabies', 'rabies', /\b(rabies|rabid|hydrophobia)\b/i],
    // Symptoms and signs
    ['fever', 'Fever', 'fever', /\b(fever(s|ish)?|high temperature|burning up|running hot)\b/i],
    ['chills', 'Chills', 'chills', /\b(chills|the shivers|shivering fits?|rigors)\b/i],
    ['night-sweats', 'Night sweats', 'night-sweats', /\b(night sweats?|sweating at night|soaked (in|with) sweat)\b/i],
    ['body-aches', 'Body aches', 'body-aches', /\b(body aches?|aching (all over|body|limbs)|aches all over|muscle aches?)\b/i],
    ['joint-stiffness', 'Joint stiffness', 'joint-stiffness', /\b(joint stiffness|stiff (joints?|knees?|back|neck)|stiffness)\b/i],
    ['headache', 'Headache', 'headache', /\b(headaches?|head aches|pounding head|head is pounding|splitting head)\b/i],
    ['migraine', 'Migraine', 'migraine', /\b(migraines?|hemicrania|sick headache)\b/i],
    ['toothache', 'Toothache', 'toothache', /\b(toothaches?|tooth ?ache|aching tooth|bad tooth|rotten tooth)\b/i],
    ['sneezing', 'Sneezing', 'sneezing', /\b(sneez(e|es|ed|ing|y))\b/i],
    ['cough', 'Cough', 'cough', /\b(cough(s|ed|ing)?|hacking)\b/i],
    ['sore-throat', 'Sore throat', 'sore-throat', /\b(sore throat|throat is sore|raw throat|strep throat|quinsy)\b/i],
    ['hoarse-voice', 'Hoarse voice', 'hoarse-voice', /\b(hoarse(ness)?|lost (his|her|their|my) voice|raspy voice|croaky|croaking voice)\b/i],
    ['wheezing', 'Wheezing', 'wheezing', /\b(wheez(e|es|ed|ing|y))\b/i],
    ['shortness-of-breath', 'Shortness of breath', 'shortness-of-breath', /\b(short(ness)? of breath|breathless(ness)?|out of breath|can'?t catch (his|her|their|my) breath|laboured breathing|labored breathing)\b/i],
    ['palpitations', 'Palpitations', 'palpitations', /\b(palpitations?|racing heart|heart (is )?racing|pounding heart|fluttering heart|skipping heart)\b/i],
    ['nausea', 'Nausea', 'nausea', /\b(nause(a|ous|ated)|queasy|queasiness|sick to (his|her|their|my) stomach)\b/i],
    ['vomiting', 'Vomiting', 'vomiting', /\b(vomit(s|ing|ed)?|throwing up|threw up|retching|puking|spewing)\b/i],
    ['diarrhoea', 'Diarrhoea', 'diarrhoea', /\b(diarrh(o)?ea|the runs|loose bowels|the trots)\b/i],
    ['abdominal-cramps', 'Abdominal cramps', 'abdominal-cramps', /\b((abdominal|stomach|belly|gut) cramps?|cramping|colic(ky)?|griping pains?)\b/i],
    ['lesion', 'Lesion', 'lesion', /\b(lesions?|sores?|ulcers?|ulcerated)\b/i],
    ['hives', 'Hives', 'hives', /\b(hives|welts|urticaria|nettle rash)\b/i],
    ['jaundice', 'Jaundice', 'jaundice', /\b(jaundice(d)?|yellow(ed|ing)? (skin|eyes))\b/i],
    // Magic and supernatural effects
    ['mana-fever', 'Mana fever', 'mana-fever', /\b(mana fever|mana sickness|arcane fever|mana poisoning|magic sickness)\b/i],
    ['crystallisation', 'Crystallisation', 'crystallisation', /\b(crystalli[sz](ation|ing|ed)|turning (in)?to crystal|crystal growths?)\b/i],
    ['petrification', 'Petrification', 'petrification', /\b(petrif(ication|ied|ying)|turning (in)?to stone|stone skin|stoneskin curse)\b/i],
    ['spore-blight', 'Spore blight', 'spore-blight', /\b(spore blight|spore sickness|spores|fungal (rot|growth|infection)|mou?ld sickness)\b/i],
    ['zombification', 'Zombification', 'zombification', /\b(zombi(fication|fied|fying)|turning (in)?to a zombie|undeath|the rot|risen dead)\b/i],
    // Treatment and dressings
    ['treated', 'Treated', 'treated', /\b(treated|tended|patched up|seen to)\b/i],
    ['bandaged', 'Bandaged', 'clean', /\b(bandag(ed|es?)|wrapped( up)?|dressed)\b/i],
    ['splinted', 'Splinted', 'splint', /\b(splint(ed|s)?|in a splint|set and bound)\b/i],
    ['tourniquet', 'Tourniquet', 'tourniquet', /\b(tourniquets?)\b/i],
    ['stitched', 'Stitched', 'stitched', /\b(stitch(ed|es)|sutur(ed|es)|sewn( up| shut)?)\b/i],
    ['cauterized', 'Cauterized', 'cauterized', /\b(cauteri[sz](ed|ing|ation)|seared (shut|closed)|burned shut)\b/i],
    ['clean-dressing', 'Clean dressing', 'clean-dressing', /\b(clean dressing|fresh dressing|fresh bandages?|dressing changed)\b/i],
    ['dirty-dressing', 'Dirty dressing', 'dirty', /\b(dirty (dressing|bandages?)|soiled (dressing|bandages?)|filthy bandages?)\b/i],
    // Healing and lasting effects
    ['mending', 'Mending', 'mending', /\b(mending|knitting|on the mend|healing up)\b/i],
    ['healed', 'Healed', 'healed', /\b(healed|fully healed|recovered|closed up)\b/i],
    ['healed-by-magic', 'Healed by magic', 'healed-magic', /\b(healed by magic|magically healed|healing (spell|magic|potion)|mended by magic)\b/i],
    ['healed-crooked', 'Healed crooked', 'crooked', /\b(healed crooked|healed wrong|set wrong|knitted crooked|crooked)\b/i],
    ['scar', 'Scar', 'scar', /\b(scars?|scarred|scarring)\b/i],
    ['permanent', 'Permanent', 'permanent', /\b(permanent(ly)?|never heal(s|ed)?|lasting damage)\b/i],
    ['reopened', 'Reopened', 'reopened', /\b(reopen(ed|s|ing)|torn (back )?open|split open|burst open)\b/i],
];
// hudLex(text): the line whose expression matches the most text (so "camp fever" wins over "fever"), or null.
function hudLex(text) {
    let best = null, len = 0;
    for (const line of HUD_LEX) {
        const m = String(text || '').match(line[3]);
        if (m && m[0].length > len) { best = line; len = m[0].length; }
    }
    return best;
}
