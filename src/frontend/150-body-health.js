    // ───────── The Body & health card: the zone figure, what the body can still do, the locks, what hurts, the Treat tray ─────────
    // a wound's state draws its zone in one of four statuses (Glass HUD contract §c3: ok, warn, danger, missing); the wound
    // list's dot (--hz) takes the colour its zone has on the figure
    const HL_ZSTATUS = { amputated: 'missing', locked: 'danger', dislocated: 'danger', bleed: 'danger', infected: 'danger', dirty: 'warn', raw: 'danger', sprain: 'warn', bruise: 'warn', splint: 'danger', treated: 'warn', permanent: 'ok' };
    const HL_COLOR = Object.fromEntries(Object.entries(HL_ZSTATUS).map(([k, s]) => [k, `var(--hud-${s})`]));
    const HL_RANK = ['amputated', 'locked', 'dislocated', 'bleed', 'infected', 'dirty', 'raw', 'sprain', 'bruise', 'splint', 'treated', 'permanent'];
    const HL_STATUS_WORD = { amputated: 'gone', locked: 'broken, unset', dislocated: 'out of its socket', bleed: 'bleeding', infected: 'infected', dirty: 'dirty dressing', raw: 'raw', sprain: 'sprain or strain', bruise: 'bruised', splint: 'splinted', treated: 'tended', permanent: 'healed wrong / permanent' };
    function hlStatusOf(a) {
        if (a.kind === 'amputated') return 'amputated';
        if (a.kind === 'fracture' && a.state === 'raw') return 'locked';
        if (a.kind === 'dislocated') return 'dislocated'; // W6: counted as a raw fracture until it is put back (the engine then makes it a sprain)
        if (a.bleed) return 'bleed';
        if (a.infected) return 'infected';
        if (a.dressing === 'dirty') return 'dirty';
        if (a.state === 'permanent') return 'permanent';
        if (a.state === 'splinted' || a.dressing === 'splint') return 'splint';
        if (a.state !== 'raw') return 'treated';
        if (a.kind === 'sprain' || a.kind === 'strain') return 'sprain';
        if (a.kind === 'bruise') return 'bruise';
        return 'raw';
    }
    /** A wound's state as its zone shows it: a lost piece (an eye, a finger) leaves the zone there, so it shows as the open or tended cut it left. */
    const hlZoneStateOf = (a) => hlStatusOf(a.piece ? { ...a, kind: 'cut' } : a);
    // ── the zone figure (markup change M2; the drawn body of Wave 4J, contract tasks/design/4j) ──
    // One <g class="hz s-<status>" data-zone> per engine zone, then the marks, then the locks. What you see of the body is a picture
    // (149-body-art.js, HL_PIX) used as a mask: the colours painted under it, part by part, show through it, so a part's skin, its edge
    // and its bones take the colour of its wound and every look keeps its own colours. The zones over it are the hit areas. hlBodySvg (the
    // people's small figures) draws the body and the marks; the player's figure (hlFigure2, Design 2) adds the layers and the badges.
    // The person faces you, so their right side is on your left; the left side is the right side mirrored about x = 100.
    const hlMirror = (s, x = 200) => `<g transform="translate(${x},0) scale(-1,1)">${s}</g>`;
    const hlR = (v) => Math.round(v * 100) / 100;
    /** Zone markup with every point moved by f (the outlines of 149 are absolute M, C and Z commands only). */
    const hlMove = (markup, f) => markup.replace(/ d="([^"]+)"/g, (_, d) => ` d="${d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => f(+x, +y).map(hlR).join(' '))}"`);
    const HL_ALL = ['head', 'neck', 'chest', 'stomach', 'pelvis', 'r_upper_arm', 'r_forearm', 'r_hand', 'l_upper_arm', 'l_forearm', 'l_hand', 'r_thigh', 'r_shin', 'r_foot', 'l_thigh', 'l_shin', 'l_foot'];
    const HL_UPPER = ['head', 'neck', 'chest', 'stomach', 'r_upper_arm', 'r_forearm', 'r_hand', 'l_upper_arm', 'l_forearm', 'l_hand'];
    // the whole person, by chart: m, f, and n, the neutral figure of everyone under 18
    const HL_PERSON = Object.fromEntries([['m', HL_MALE], ['f', HL_FEMALE], ['n', HL_YOUNG]].map(([k, half]) => [k, Object.fromEntries(HL_ALL.map(z => [z, z.startsWith('l_') ? hlMove(half['r_' + z.slice(2)], (x, y) => [200 - x, y]) : half[z]]))]));
    // the neutral figure is the plain person with the body under the chin a little narrower and shorter: x' = a x + e, y' = d y + f. What is
    // drawn on the person (bones, organs, armour, a naga's tail) is placed on it the same way; the head keeps its size
    const HL_YOUNG_AT = [.88, .93, 12, 2.87];
    // where a mark sits: [x, y, the limb's direction in degrees (0 = a part with no direction)], right side; the left mirrors
    const HL_ANCHOR = {
        head: [100, 24, 0], neck: [100, 49, 0], chest: [100, 77, 0], stomach: [100, 110, 0], pelvis: [100, 138, 0],
        r_upper_arm: [70, 85, 100], r_forearm: [61.8, 122, 106], r_hand: [53, 153, 100], r_thigh: [84.6, 172, 93], r_shin: [81, 234, 94], r_foot: [77.6, 284, 0],
    };
    const HL_ANCHOR_F = { ...HL_ANCHOR, r_upper_arm: [75, 83, 97], r_forearm: [68, 122, 105], r_hand: [61, 153, 98], r_thigh: [87, 172, 86], r_shin: [89, 234, 91], r_foot: [87.6, 284, 0] };
    const hlUpperOf = (half) => Object.fromEntries(['head', 'neck', 'chest', 'stomach', 'r_upper_arm', 'r_forearm', 'r_hand'].map(z => [z, half[z]]));
    // the other body plans, drawn on the same engine zones (decision 2026-11-23: two arm and two leg zones on every body; a
    // centaur's or an insect's leg pairs share one status). Side views face left, the near (left) side in front. fold: a zone the plan
    // has no part for is drawn on the part named there (a serpent's arm wound lands on its chest). back: drawn behind. person: a
    // person's head, torso and arms (the male, female and neutral charts), standing ox to the side of the person's own place on the
    // chart. floor: the ring it stands on, [x, y, size]. wing: where a winged body with no wings of its own carries them
    const HL_PLANS = {
        beast: {   // the arm zones are the forelegs, the leg zones the hind legs
            vb: '0 0 300 212', zones: HL_BODY_ZONES.beast, floor: [150, 200, 2.1], wing: [112, 76, 1.6],
            back: ['r_upper_arm', 'r_forearm', 'r_hand', 'r_thigh', 'r_shin', 'r_foot', 'tail'],
            anchors: { head: [49.6, 46.2, 0], neck: [80.6, 67.6, 0], chest: [100.8, 95.3, 0], stomach: [150.8, 97, 0], pelvis: [198.7, 102.1, 0], tail: [243.2, 110, 40],
                l_upper_arm: [103.3, 147.8, 88], l_forearm: [103.3, 170.1, 92], l_hand: [98.3, 191.9, 0], r_upper_arm: [84, 139.9, 108], r_forearm: [76.9, 167.6, 108], r_hand: [65.5, 191.9, 0],
                l_thigh: [216.3, 144.9, 58], l_shin: [231.4, 169.3, 80], l_foot: [229.3, 191.9, 0], r_thigh: [173, 132.7, 55], r_shin: [182.7, 162.5, 104], r_foot: [171.4, 189, 0] },
            horns: [53.3, 16.1],   // horns or antlers on the head
        },
        dragon: {   // four legs, its own horns and bat wings
            vb: '0 0 300 250', zones: HL_BODY_ZONES.dragon, floor: [135, 238, 2.2],
            back: ['r_wing', 'r_upper_arm', 'r_forearm', 'r_hand', 'r_thigh', 'r_shin', 'r_foot', 'tail'],
            anchors: { head: [34, 71.2, 0], neck: [46.6, 122.8, 0], chest: [63.6, 154.1, 0], stomach: [111.1, 155, 0], pelvis: [156.4, 147.8, 0], tail: [216.8, 181.9, 42], l_wing: [194.4, 84.7, -20], r_wing: [167.6, 37.6, -30],
                l_upper_arm: [69.9, 183.7, 92], l_forearm: [69.9, 204.3, 96], l_hand: [64.5, 229.4, 0], r_upper_arm: [46.6, 182.8, 94], r_forearm: [42.1, 206.1, 105], r_hand: [30.5, 228.5, 0],
                l_thigh: [159.5, 177.4, 70], l_shin: [175.6, 199.8, 90], l_foot: [173.8, 229.4, 0], r_thigh: [125.4, 180.1, 80], r_shin: [135.3, 199.8, 95], r_foot: [125.4, 226.7, 0] },
        },
        serpent: {   // one winding body, head to tip; no limbs
            vb: '0 0 200 300', body: ['tail'], zones: HL_BODY_ZONES.serpent, floor: [98, 290, 1.1], wing: [98, 76, .8],
            fold: { l_upper_arm: 'chest', l_forearm: 'chest', l_hand: 'chest', r_upper_arm: 'chest', r_forearm: 'chest', r_hand: 'chest', l_thigh: 'pelvis', l_shin: 'pelvis', l_foot: 'tail', r_thigh: 'pelvis', r_shin: 'pelvis', r_foot: 'tail' },
            anchors: { head: [104.5, 25.3, 0], neck: [85.6, 64.6, 0], chest: [107.4, 108.2, 0], stomach: [91.4, 157.7, 0], pelvis: [95.8, 202.1, 0], tail: [74, 248, 0] },
        },
        naga: {   // a person's head, torso and arms; the serpent half is the hips and the coiled tail (naga-1, the user's note of 2026-12-12); the leg zones fold onto it
            vb: '28 2 226 288', body: ['tail'], person: true, zones: { ...hlUpperOf(HL_MALE), ...HL_BODY_ZONES.naga.m }, fem: HL_BODY_ZONES.naga.f, floor: [140, 280, 1.7],
            fold: { l_thigh: 'pelvis', l_shin: 'tail', l_foot: 'tail', r_thigh: 'pelvis', r_shin: 'tail', r_foot: 'tail' },
            anchors: { pelvis: [96.5, 160.8, 0], tail: [174.6, 215.8, 60] },
        },
        centaur: {   // a person's torso and arms on a horse body (the hips); each leg zone is the front and the back leg of that side
            vb: '2 0 376 310', person: true, ox: -36, zones: { ...HL_BODY_ZONES.centaur.m, ...Object.fromEntries(Object.entries(hlUpperOf(HL_MALE)).map(([z, s]) => [z, hlMove(s, (x, y) => [x - 36, y])])) }, fem: HL_BODY_ZONES.centaur.f, floor: [170, 298, 2.7],
            back: ['r_thigh', 'r_shin', 'r_foot', 'tail'],
            anchors: { pelvis: [166.1, 150.4, 0], tail: [335.8, 155.9, 62], l_thigh: [70.8, 196.7, 92], l_shin: [62.8, 245.6, 104], l_foot: [45.3, 290.9, 0], r_thigh: [100.7, 201.1, 70], r_shin: [113.1, 239.8, 84], r_foot: [109.5, 285.8, 0] },
        },
        insect: {   // head, thorax (chest), abdomen (stomach and hips); the front legs on the arm zones, the middle and rear legs share the leg zones
            vb: '0 0 300 220', zones: HL_BODY_ZONES.insect, floor: [128, 208, 2.1],
            back: ['r_wing', 'r_upper_arm', 'r_forearm', 'r_hand', 'r_thigh', 'r_shin', 'r_foot'],
            fold: { tail: 'pelvis' },
            anchors: { head: [53.8, 93.8, 0], neck: [79.6, 91.5, 0], chest: [112.7, 86.9, 0], stomach: [180.3, 107.6, 0], pelvis: [226.3, 130.6, 0], l_wing: [219.4, 57, -12], r_wing: [219.4, 31.7, -20],
                l_upper_arm: [72.2, 130.6, 130], l_forearm: [46.5, 162.4, 100], l_hand: [31.7, 196, 0], r_upper_arm: [92, 143.5, 140], r_forearm: [86.9, 171.1, 70], r_hand: [85.1, 199.6, 0],
                l_thigh: [155, 130.6, 40], l_shin: [183.1, 162.4, 72], l_foot: [200.1, 196.9, 0], r_thigh: [134.3, 132.5, 60], r_shin: [148.1, 156.9, 75], r_foot: [155.9, 178.5, 0] },
        },
        spirit: {   // a dashed outline that fades into wisps below the waist; the legs fold onto the stomach
            vb: '28 2 144 294', person: true, cls: ' spirit', zones: { ...hlUpperOf(HL_MALE), ...HL_BODY_ZONES.spirit.m }, fem: HL_BODY_ZONES.spirit.f, floor: [100, 290, .8],
            fold: { pelvis: 'stomach', l_thigh: 'stomach', l_shin: 'stomach', l_foot: 'stomach', r_thigh: 'stomach', r_shin: 'stomach', r_foot: 'stomach', tail: 'stomach' },
            anchors: { stomach: [100, 136, 0] },
        },
        slime: {   // one zone, "Body" (engine zone: chest), a core inside; one notch on the outline per wound (up to 8)
            vb: '0 0 200 172', cls: ' slime', all: 'chest', zones: HL_BODY_ZONES.slime, floor: [102, 153, 1.7],
            extra: '<circle class="core" cx="100.5" cy="85.3" r="6"/>',
            anchors: { chest: [151.5, 66.6, 0] },   // only for a lock, beside the core
            woundAt: [[55.1, 33, -44], [155.1, 35.8, 49], [189.8, 102.8, 71], [12.1, 102, -61], [104, 13.6, -1], [132, 155, -3], [66, 154.9, 5], [173.4, 73.4, 65]],
        },
    };
    // the attached pieces (R2-parts-sheet-1): pictures on the person's chart (HL_PIX.partC), one piece for your left side and its mirror
    // for the other (HL_ONE: a single piece). Which ones a body shows comes from its bio (the Race card's traits, copied there by the
    // backend), never from the player's race. The wings and a plain tail are zones of the body, with a status of their own.
    const HL_ONE = ['tails_fox3', 'fins', 'stinger'], HL_ON_BODY = ['tusks', 'gills'];   // HL_ON_BODY: over the skin; the rest is behind the body
    const HL_HEAD_PART = /^(ears|horns|antlers|antennae|tusks)/, HL_SIDE_PART = /^(ears_elf|horns_ram|arms_second)$/;
    const HL_WING_MARK = [38, 64, 30];   // where a wing's mark sits, on the piece as it is drawn on the person
    /** The pieces a body shows, from its bio: [part id]. Ears follow the ear kind (no piece for round ears); horns their kind. */
    function hlPiecesOf(bio) {
        const p = [];
        if (bio.ears) p.push({ pointed: 'ears_elf', animal: 'ears_cat', rabbit: 'ears_fox' }[bio.ears]);
        if (bio.hornsOut) p.push({ antler: 'antlers', ram: 'horns_ram' }[bio.hornKind] || 'horns');
        if (bio.antennae) p.push('antennae');
        if (bio.tails > 1) p.push('tails_fox3');
        if (bio.stinger) p.push('stinger');
        if (bio.arms) p.push('arms_second');
        for (const k of ['fins', 'gills', 'tusks']) if (bio[k]) p.push(k);
        return p.filter(Boolean);
    }
    // the marks, drawn at the zone's anchor across the limb (figure-states-1: every state the panel tells)
    const HL_CRACK = '<path class="mk-gap" d="M-7 0H7"/><path class="mk-crack" d="M-7 -1.4L-3.5 1.6L-.5 -1.6L2.5 1.4L5 -1.2L7 .8"/>';
    // on the drawn bone: a fine white crack, dark under it
    const HL_CRACK_FINE = ['M-6.4 .7L-4.4 -1.5L-2.9 1.2L-1 -1.7L.7 1.5L2.4 -1.2L4.2 1L6.4 -.8', 'M-1 -1.7L-1.8 -3.4M.7 1.5L1.6 3.3'].map((d, i, a) => `<path class="${i ? 'mk-crack' : 'mk-gap'}" d="${i ? a[0] + d : d}"/>`).join('');
    const HL_MARK = {
        crack: HL_CRACK,
        splint: HL_CRACK + '<rect class="mk-splint" x="-10" y="-11" width="2" height="22" rx="1"/><rect class="mk-splint" x="8" y="-11" width="2" height="22" rx="1"/>',
        mend: '<path class="mk-mend" d="M-7 -1.4L-3.5 1.6L-.5 -1.6L2.5 1.4L5 -1.2L7 .8"/>',
        crooked: '<path class="mk-crooked" d="M-7 0L-1 -2.5L7 1"/>',
        dress: '<path class="mk-dress" d="M-6 -6L4 4M-6 -1L-1 4M-1 -6L6 1"/>',
        dirty: '<path class="mk-dress mk-dirty" d="M-6 -6L4 4M-6 -1L-1 4M-1 -6L6 1"/>',
        drop: '<path class="mk-drop" d="M0 -7C3 -2 5 1 5 3.5C5 6.5 2.8 8 0 8C-2.8 8 -5 6.5 -5 3.5C-5 1 -3 -2 0 -7Z"/>',
        cut: '<path class="mk-cut" d="M-6 3L6 -3"/>',
        sprain: '<path class="mk-sprain" d="M-6 -2Q0 -6 6 -2M-6 2Q0 -2 6 2"/>',
        bruise: '<ellipse class="mk-bruise" cx="0" cy="0" rx="5" ry="4"/>',
        infect: '<circle class="mk-infect" cx="-4" cy="-2" r="1.6"/><circle class="mk-infect" cx="3" cy="-3" r="1.3"/><circle class="mk-infect" cx="0" cy="3" r="1.8"/>',
        scar: '<path class="mk-scar" d="M-7 4Q0 -1 7 -5"/>',
    };
    // the mark of each wound state; a broken bone's own state (hlBreaksOf) draws its crack instead when it is as bad or worse
    const HL_STATE_MARK = { locked: 'crack', dislocated: 'sprain', bleed: 'drop', infected: 'infect', dirty: 'dirty', raw: 'cut', sprain: 'sprain', bruise: 'bruise', splint: 'splint', treated: 'dress', permanent: 'scar' };
    const HL_BREAK_FIG = { raw: ['danger', 'crack'], splint: ['danger', 'splint'], mend: ['warn', 'mend'], crooked: ['ok', 'crooked'] };
    const HL_ZRANK = { ok: 0, warn: 1, danger: 2, missing: 3 };
    const HL_LOCK_SVG = '<g class="mk-lock"><rect x="-5.5" y="-1" width="11" height="9" rx="2"/><path d="M-3.2 -1V-4Q-3.2 -7.5 0 -7.5Q3.2 -7.5 3.2 -4V-1" fill="none"/><circle cx="0" cy="3.5" r="1.2" class="mk-lock-hole"/></g>';
    // the main arteries (decision 2026-11-23: kept on the zone figure): thin red lines while the setting is on; an opened one
    // pulses. On a person: the right side, the left mirrored.
    const HL_ART_R = { carotid: 'M96.2 43Q96 52 97 58', subclavian: 'M98.4 60Q87 56.6 76.4 63', brachial: 'M75 66Q73 86 67.6 104', radial: 'M65.4 110L57.2 140', femoral: 'M93.6 146Q88.6 168 86 198', popliteal: 'M84.8 200L83.2 214' };
    const HL_ART_RF = { ...HL_ART_R, subclavian: 'M98.4 59Q88 55.6 80 62', brachial: 'M79.4 65Q78 84 73.4 103', radial: 'M71.6 109L64.4 139', femoral: 'M93.4 148Q89 170 90.4 198', popliteal: 'M90 200L89.6 214' };
    const HL_ART_LABEL = { carotid: 'carotid artery', subclavian: 'subclavian artery', aorta: 'aorta', brachial: 'brachial artery', radial: 'radial artery', femoral: 'femoral artery', popliteal: 'popliteal artery' };
    // on any other body each artery is a short line along the zone that draws it (or the zone it folds onto): the engine zone of
    // each artery, and where on that zone's line it sits (a step across the limb, so arteries on one zone lie side by side)
    const HL_ART_ZONE = { carotid: ['neck', 0], subclavian: ['chest', 3], aorta: ['chest', 0], brachial: ['upper_arm', 0], radial: ['forearm', 0], femoral: ['thigh', 0], popliteal: ['shin', 0] };
    /** The artery lines on the figure `F` (hlFigureOf); a person's run along the limbs as drawn, every other body's along its zones. */
    function hlArterySvg(H, F) {
        if (F.plan && F.plan.all) return '';   // a slime has none
        const hot = new Set((H.affl || []).filter(a => a.artery && a.bleed >= 2).map(a => `${a.artery.key}|${a.artery.side || ''}`));
        const show = !H.cfg || H.cfg.arteries !== false;
        if (!show && !hot.size) return '';
        const R = F.female ? HL_ART_RF : HL_ART_R;
        // the person's own paths: a person, and the person half of a naga, a centaur or a spirit (not their legs)
        const own = (key) => (!F.plan || (F.person && key !== 'femoral' && key !== 'popliteal')) ? (key === 'aorta' ? 'M100.4 63C103.6 57.6 107.6 60.6 105 66L100.8 70.6V128' : R[key]) : null;
        const along = (key, side) => {
            const [zone, step] = HL_ART_ZONE[key], z = zone === 'neck' || zone === 'chest' ? zone : `${side}_${zone}`;
            const t = F.target(z), a = t && F.anchorOf(t);
            if (!a) return null;
            const r = (a[2] || 90) * Math.PI / 180, dx = Math.cos(r), dy = Math.sin(r);
            // across the limb: the right side a little to one side, the left to the other; folded arteries spread out
            const off = (side === 'r' ? -5 : side === 'l' ? 5 : 0) + (t !== z ? (key === 'radial' || key === 'popliteal' ? 4 : -4) : 0) + step * (side === 'l' ? 1 : -1);
            const x = a[0] - dy * off, y = a[1] + dx * off, n = key === 'carotid' ? 5 : 12;
            const f = (v) => Math.round(v * 10) / 10;
            return `M${f(x - dx * n)} ${f(y - dy * n)}L${f(x + dx * n)} ${f(y + dy * n)}`;
        };
        const line = (key, side) => {
            const on = hot.has(`${key}|${side}`) || hot.has(`${key}|`);
            if (!show && !on) return '';
            const mine = own(key), d = mine || along(key, side);
            if (!d) return '';
            const t = `${side === 'l' ? 'Left ' : side === 'r' ? 'Right ' : ''}${HL_ART_LABEL[key]}${on ? ': open, bleeding' : ''}`;
            const out = `<path class="art${on ? ' hot' : ''}" d="${d}"${mine && side === 'l' ? ' transform="translate(200,0) scale(-1,1)"' : ''}><title>${t}</title></path>`;
            return mine ? hlPut(F, out) : out;
        };
        let out = line('aorta', '');
        for (const k of Object.keys(HL_ART_R)) out += line(k, 'r') + line(k, 'l');
        return `<g class="arteries">${out}</g>`;
    }
    /** The zones that are gone: an amputated part and the parts below it, unless a prosthetic took its place or only a piece of it is lost
     *  (both figures and the Selected area use it). */
    function hlGoneOf(H) {
        return new Set((H.affl || []).filter(a => a.kind === 'amputated' && !a.prosthetic && !a.piece && a.zone).flatMap(a => {
            const z = a.zone, s0 = z.slice(0, 2);
            return /_(upper_arm)$/.test(z) ? [z, s0 + 'forearm', s0 + 'hand'] : /_forearm$/.test(z) ? [z, s0 + 'hand'] : /_thigh$/.test(z) ? [z, s0 + 'shin', s0 + 'foot'] : /_shin$/.test(z) ? [z, s0 + 'foot'] : z === 'head' ? ['head'] : [z];
        }));
    }
    const HL_BREAK_RANK = ['raw', 'splint', 'mend', 'crooked'];
    /** The worst broken bone of each zone that is still there: { zone: { st, title } }. */
    function hlBreaksOf(H, gone) {
        const by = {};
        for (const a of H.affl || []) if (a.kind === 'fracture' && a.zone && a.state !== 'healed' && !gone.has(a.zone)) {
            const st = a.state === 'raw' ? 'raw' : a.state === 'permanent' ? 'crooked' : (a.state === 'splinted' || a.dressing === 'splint') ? 'splint' : 'mend';
            if (!by[a.zone] || HL_BREAK_RANK.indexOf(st) < HL_BREAK_RANK.indexOf(by[a.zone].st)) by[a.zone] = { st, what: a.what || a.name || 'broken bone' };
        }
        for (const [z, b] of Object.entries(by)) {
            const word = { raw: 'broken, not set', splint: 'broken, splinted', mend: 'broken, mending', crooked: 'healed crooked' }[b.st];
            b.title = `${pEsc(hlZn(z))}: ${word} (${pEsc(b.what)})`;
        }
        return by;
    }
    /** The box of a zone's shape markup: [x0, y0, x1, y1] (every shape is absolute commands with x y pairs). */
    function hlBox(markup) {
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (const m of String(markup).matchAll(/ d="([^"]+)"/g)) {
            const n = m[1].match(/-?\d*\.?\d+/g).map(Number);
            for (let i = 0; i + 1 < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); }
        }
        return [x0, y0, x1, y1];
    }
    /** True when the body has a male and a female chart (a person, or the person half of a naga, a centaur or a spirit). */
    function hlHasSexChart(bio) {
        const plan = HL_PLANS[bio.plan];
        return !bio.slime && (plan ? !!plan.person : !bio.quad);
    }
    /** True for someone under 18: the plain figure, neither male nor female (H.minor: other people, H.measure.minor: you). */
    const hlYoung = (H) => !!(H.minor || (H.measure && H.measure.minor));
    /** The drawing of a body: its zones, where marks go, what is drawn behind, where each engine zone is drawn (target), and its
     *  pictures: the skin on its box, and the pieces attached to it (wings and a tail are pieces with a zone). A piece lies where its
     *  numbers m = [a, d, e, f] put the person's chart: x' = a x + e, y' = d y + f. */
    function hlFigureOf(H) {
        const bio = H.bio || {}, plan = HL_PLANS[bio.plan] || null, person = !plan || !!plan.person;   // no plan: a person
        const young = person && hlYoung(H), female = !young && H.figure === 'female' && hlHasSexChart(bio);
        const who = !person ? 'm' : young ? 'n' : female ? 'f' : 'm', ox = (plan && plan.ox) || 0;
        const low = young ? HL_YOUNG_AT : [1, 1, 0, 0], right = (head) => (head ? [1, 1, ox, 0] : [low[0], low[1], low[2] + ox, low[3]]);
        const at = (m) => (x, y) => [m[0] * x + m[2], m[1] * y + m[3]];
        const own = at([low[0], low[1], low[2] + ox * (1 - low[0]), low[3]]);   // a point of this body's own chart, smaller about the person's middle
        let vb = plan ? plan.vb : young ? '28 4 144 278' : '28 4 144 296', shapes, anchors;
        if (!plan) { shapes = { ...HL_PERSON[who] }; anchors = female ? HL_ANCHOR_F : HL_ANCHOR; }
        else { shapes = { ...plan.zones, ...(female ? plan.fem : null) }; anchors = { ...plan.anchors }; }
        const cx = person ? 100 + ox : (([x, , w]) => +x + w / 2)(vb.split(' '));
        if (plan && person) {
            // a naga's, centaur's or spirit's own parts, made smaller with the rest under 18; its torso and arms are the person's
            if (young) { for (const z in plan.zones) shapes[z] = hlMove(shapes[z], own); for (const z in anchors) anchors[z] = [...own(anchors[z][0], anchors[z][1]), anchors[z][2]]; }
            for (const z of HL_UPPER) if (z !== 'stomach' || bio.plan !== 'spirit') shapes[z] = ox ? hlMove(HL_PERSON[who][z], (x, y) => [x + ox, y]) : HL_PERSON[who][z];
            for (const [z, a] of Object.entries(female ? HL_ANCHOR_F : HL_ANCHOR)) if (HL_UPPER.includes(z) && !anchors[z]) anchors[z] = [...at(right(z === 'head'))(a[0], a[1]), a[2]];
        } else if (young) anchors = Object.fromEntries(Object.entries(anchors).map(([z, a]) => [z, [...at(right(z === 'head'))(a[0], a[1]), a[2]]]));
        const back = [...((plan && plan.back) || [])], pieces = [], away = [];
        // wings and a tail only on a body that has them out (the serpent's tail is its body): a part of the picture that is not there is
        // cut out of it (away); a plan with no wings of its own takes the wings of the race's kind
        const drop = (z) => { if (shapes[z]) { away.push(shapes[z]); delete shapes[z]; } };
        const grow = (z, key, m, front) => { shapes[z] = hlMove(HL_BODY_ZONES[key], at(m)); pieces.push({ key, zone: z, ms: [m], front }); if (!front) back.unshift(z); };
        if (!bio.tail && !(plan && (plan.body || []).includes('tail'))) drop('tail');
        else if (!plan && bio.tail) grow('tail', 'tail', right());
        if (!plan && shapes.tail) anchors = { ...anchors, tail: [...at(right())(139, 221.5), 15] };
        if (!bio.wings || (plan && plan.all)) { drop('l_wing'); drop('r_wing'); }
        else if (!shapes.r_wing) {
            const key = { bat: 'wings_bat', insect: 'wings_insect' }[bio.wingKind] || 'wings_feather', r = right(), w = plan && plan.wing;
            // a person's: one on each side, behind the body; a side view's: the far one a step ahead behind the body, the near one in front of it
            const s = w && w[2], side = (x, y, k, dir) => [dir * k, k, x - dir * 80 * k, y - 64 * k];
            const R = !w ? r : bio.plan === 'serpent' ? side(w[0], w[1], s, 1) : side(w[0] - 12, w[1] - 8, s * .92, -1), L = !w ? [-r[0], r[1], 2 * cx - r[2], r[3]] : side(w[0], w[1], s, -1);
            grow('r_wing', key, R); grow('l_wing', key, L, !!w);
            anchors = { ...anchors, r_wing: [...at(R)(HL_WING_MARK[0], HL_WING_MARK[1]), 30], l_wing: [...at(L)(HL_WING_MARK[0], HL_WING_MARK[1]), 150] };
            const all = vb.split(' ').map(Number), b = hlBox(shapes.l_wing + shapes.r_wing), x = Math.min(all[0], b[0] - 4), y = Math.min(all[1], b[1] - 4);
            vb = [x, y, Math.max(all[0] + all[2], b[2] + 4) - x, all[1] + all[3] - y].map(hlR).join(' ');
        }
        // the other pieces: on a person all of them (a centaur: its head's), on a beast its horns or antlers; a piece above the head
        // widens the view upwards by the tallest one, so the body stays the same size whichever it wears
        for (const key of hlPiecesOf(bio)) {
            const head = HL_HEAD_PART.test(key), horns = plan && plan.horns;
            let ms, top = 8;
            if (person && !(ox && !head)) { const r = right(head); ms = HL_ONE.includes(key) ? [r] : [r, [-r[0], r[1], 2 * cx - r[2], r[3]]]; }
            else if (horns && /^(horns|antlers)$/.test(key)) { const [x, y] = horns; ms = [[1, 1, x - 100, y - 8], [-1, 1, x + 100, y - 8]]; top = y; }
            else continue;
            if (HL_PIX.partC.cells[key][5] < 4) { const v = vb.split(' ').map(Number), y = Math.min(v[1], top - 33); vb = [v[0], y, v[2], v[3] + v[1] - y].map(hlR).join(' '); }
            for (const m of HL_SIDE_PART.test(key) ? ms.map(m => [m]) : [ms]) pieces.push({ key, ms: m, head });
        }
        const fold = (plan && plan.fold) || {};
        const target = (z) => plan && plan.all ? plan.all : shapes[z] ? z : fold[z];
        const anchorOf = (z) => anchors[z] || (z.startsWith('l_') && anchors['r_' + z.slice(2)] ? (([x, y, a]) => [2 * cx - x, y, a ? 180 - a : 0])(anchors['r_' + z.slice(2)]) : null);
        const pix = plan ? HL_PIX[bio.plan] : HL_PIX[who], floor = plan ? plan.floor : [100, 293, 1];
        return { bio, plan, person, female, young, who, ox, front: person && !ox, vb, shapes, back, cx, target, anchorOf, extra: (plan && plan.extra) || '',
            skin: plan ? pix[who] : pix.skin, box: plan ? pix.box : [0, 0, 200, 300], pieces, away, floor: young && !(plan && plan.cls) ? [...own(floor[0], floor[1]), floor[2] * .9] : floor };
    }
    // ── the pictures (Wave 4J) ──
    const hlBoxAttr = ([x, y, w, h]) => `x="${x}" y="${y}" width="${w}" height="${h}"`;
    const hlImage = (href, box) => `<image href="${href}" ${hlBoxAttr(box)} preserveAspectRatio="none"/>`;
    /** A picture as a mask on its box: where it is light, the colour under it shows. cut: shapes in black over it, the parts left out. */
    const hlMask = (id, box, inner, cut = '') => `<mask id="${id}" maskUnits="userSpaceOnUse" ${hlBoxAttr(box)}>${inner}${cut ? `<g class="cut">${cut}</g>` : ''}</mask>`;
    /** Something drawn on the person's chart, put where this body has its person (HL_YOUNG_AT, a centaur's ox); head: a piece of the head. */
    function hlPut(F, inner, head) {
        const y = F.young && !head ? HL_YOUNG_AT : null;
        return !F.ox && !y ? inner : `<g transform="${y ? `matrix(${y[0]} 0 0 ${y[1]} ${y[2] + F.ox} ${y[3]})` : `translate(${F.ox} 0)`}">${inner}</g>`;
    }
    /** The body as pictures: { defs, behind, skin, front }. cls: { zone: the class of its colour (s-<cls>) }; gone: the zones cut out.
     *  Under the skin the plain colour everywhere, then each hurt part in its own a little past its edge, so its outline and glow take it
     *  too, and the parts beside it plain again. A piece behind the body is cut where the body covers it (in the zones too: out), and the
     *  body where a wing in front covers it. */
    function hlBodyPix(F, id, cls, gone) {
        const own = new Set(F.pieces.map(p => p.zone).filter(Boolean)), body = Object.keys(F.shapes).filter(z => !own.has(z)).sort((a, b) => F.back.includes(b) - F.back.includes(a));
        const here = body.filter(z => !gone.has(z)), hurt = here.filter(z => (cls[z] || 'ok') !== 'ok'), g = (k, z) => `<g class="${k} s-${cls[z] || 'ok'}">${F.shapes[z]}</g>`;
        const shown = F.pieces.filter(p => !(p.zone && gone.has(p.zone)) && !(p.head && gone.has('head')));
        const cut = [...gone].filter(z => body.includes(z)).concat(shown.filter(p => p.front).map(p => p.zone)).map(z => F.shapes[z]).concat(F.away).join('');
        let defs = hlMask(`${id}-skin`, F.box, hlImage(F.skin, F.box), cut), behind = '', front = '', n = 0;
        const skin = `<g class="skin" aria-hidden="true" mask="url(#${id}-skin)"><rect class="pb s-ok" ${hlBoxAttr(F.box)}/>${hurt.length ? hurt.map(z => g('pw', z)).join('') + here.filter(z => !hurt.includes(z)).map(z => g('pk', z)).join('') + hurt.map(z => g('pk', z)).join('') : ''}</g>`;
        if (F.pieces.length) defs += `<image id="${id}-part" href="${HL_PIX.part}" width="${HL_PIX.partC.w}" height="${HL_PIX.partC.h}" preserveAspectRatio="none"/><g id="${id}-sil" class="cut">${here.concat(shown.filter(p => p.front).map(p => p.zone)).map(z => F.shapes[z]).join('')}</g>`;
        for (const p of shown) {
            const [x, y, w, h, X, Y] = HL_PIX.partC.cells[p.key], over = p.front || HL_ON_BODY.includes(p.key);
            const one = ([a, d, e, f]) => {
                const box = [Math.min(a * X + e, a * (X + w) + e), d * Y + f, Math.abs(a) * w, d * h].map(hlR), m = `${id}-p${++n}`;
                defs += hlMask(m, box, `<use href="#${id}-part" transform="matrix(${a} 0 0 ${d} ${hlR(e + a * (X - x))} ${hlR(f + d * (Y - y))})"/>${over ? '' : `<use href="#${id}-sil"/>`}`);
                return `<rect class="pb s-${(p.zone && cls[p.zone]) || 'ok'}" ${hlBoxAttr(box)} mask="url(#${m})"/>`;
            };
            const drawn = p.ms.map(one).join(''), out = p.zone ? drawn : `<g class="part" data-part="${p.key}">${drawn}</g>`;
            if (over) front += out; else behind += out;
        }
        const box = F.vb.split(' ');
        if (own.size) defs += hlMask(`${id}-out`, box, `<rect class="on" ${hlBoxAttr(box)}/><use href="#${id}-sil"/>`);
        const wrap = (s) => s && `<g class="skin" aria-hidden="true" opacity=".85">${s}</g>`;
        return { defs, behind: wrap(behind), skin, front: wrap(front), out: (z) => (own.has(z) && F.back.includes(z) ? ` mask="url(#${id}-out)"` : '') };
    }
    let hlFigN = 0;   // the ids in a figure's <defs> (masks, hatch) are unique per render: several figures can be on screen
    /** The engine zones a zone of the figure stands for: itself, and the zones folded onto it (a serpent's chest: its arms too). */
    function hlZonesUnder(H, z) {
        const F = hlFigureOf(H);
        return Object.keys(HL_ZONE_FE).filter(k => k === z || F.target(k) === z);
    }
    /** The wound the Treat tray works on: the pressed zone's own, then the most urgent of the zones folded onto it (bleeding, then
     *  raw, then any), then the body's most urgent. */
    function hlTrayTarget(H, zone) {
        const affl = H.affl || [], under = zone ? hlZonesUnder(H, zone) : [], here = affl.filter(a => under.includes(a.zone));
        const urgent = (list) => list.find(a => a.bleed) || list.find(a => a.state === 'raw') || list[0] || null;
        return (zone && (affl.find(a => a.zone === zone) || urgent(here))) || urgent(affl);
    }
    /**
     * The body as a zone figure: one zone per engine zone in its status colour, the marks on top, the locks beside.
     * Every body plan of the Race card (bio.plan) has its own drawing on the same zones.
     */
    function hlBodySvg(H, selected) {
        const affl = H.affl || [];
        const F = hlFigureOf(H), { plan, shapes, back, cx, target, anchorOf } = F, id = `rpgc-fig-${++hlFigN}`;
        const byZone = {};
        for (const a of affl) if (a.zone) {
            const st = hlZoneStateOf(a);
            if (!byZone[a.zone] || HL_RANK.indexOf(st) < HL_RANK.indexOf(byZone[a.zone])) byZone[a.zone] = st;
        }
        // a part that is gone (cut off, torn off, beheaded) is drawn as missing, unless a prosthetic took its place
        const gone = hlGoneOf(H);
        const breaks = hlBreaksOf(H, gone);
        // what each drawn zone shows: the worst state of the engine zones it stands for (itself, or the zones folded onto it)
        // (a slime's one body: every wound, as it always was)
        const worst = (list) => list.sort((a, b) => HL_RANK.indexOf(a) - HL_RANK.indexOf(b))[0] || null;
        const worstOf = (t) => plan && plan.all ? worst(affl.map(hlZoneStateOf)) : worst(Object.keys(byZone).filter(z => target(z) === t).map(z => byZone[z]));
        const breakOf = (t) => Object.keys(breaks).filter(z => target(z) === t).map(z => breaks[z]).sort((a, b) => HL_BREAK_RANK.indexOf(a.st) - HL_BREAK_RANK.indexOf(b.st))[0] || null;
        const name = (z) => plan && plan.all ? 'Body' : hlZn(z);
        const label = (z, st) => `${name(z)}${st ? ': ' + HL_STATUS_WORD[st] : ': fine'}`;
        const at = (a, inner) => `<g class="mk" transform="translate(${a[0]} ${a[1]}) rotate(${a[2] ? a[2] - 90 : 0}) scale(.78)">${inner}</g>`;
        const zones = [], marks = [], cls = {};
        for (const z of Object.keys(shapes).sort((a, b) => back.includes(b) - back.includes(a))) {
            const st = worstOf(z), lbl = label(z, st), out = gone.has(z);
            // a prosthetic in place of a lost part: the part is drawn, fine
            let status = out ? 'missing' : st && st !== 'amputated' ? HL_ZSTATUS[st] : 'ok';
            let mark = !out && st && HL_STATE_MARK[st] ? { mk: HL_STATE_MARK[st], title: lbl } : null;
            const brk = !out && breakOf(z);
            if (brk) {
                const [bs, bm] = HL_BREAK_FIG[brk.st];
                if (HL_ZRANK[bs] > HL_ZRANK[status]) status = bs;
                if (!mark || HL_ZRANK[bs] >= HL_ZRANK[HL_ZSTATUS[st]]) mark = { mk: bm, title: brk.title };
            }
            cls[z] = status;
            zones.push((pix) => `<g class="hz s-${status}${back.includes(z) ? ' far' : ''}${selected === z ? ' sel' : ''}" data-zone="${z}"${pix.out(z)} tabindex="0" role="button" aria-label="${lbl}${out ? ' (gone)' : ''}"><title>${lbl}${out ? ' \u2014 gone' : ''}</title>${shapes[z]}</g>`);
            const a = mark && !(plan && plan.all) && anchorOf(z);
            if (a) marks.push(at(a, `<title>${mark.title}</title>${HL_MARK[mark.mk]}`));
        }
        // a slime: one notch on its outline per wound
        if (plan && plan.woundAt) affl.slice(0, 8).forEach((w, i) => { const [x, y, r] = plan.woundAt[i]; marks.push(`<g class="mk" transform="translate(${x} ${y}) rotate(${r})"><title>${pEsc(w.text)}</title><path class="mk-notch" d="M-4 -3V3M1 -3V3"/></g>`); });
        // a lock beside each locked zone, outside the outline
        const lockAt = new Set((H.locks || []).flatMap(l => l.zones || (l.zone ? [l.zone] : [])).map(target).filter(Boolean));
        const locks = [...lockAt].map(z => { const a = anchorOf(z); if (!a) return ''; const dx = a[0] < cx - 4 ? -17 : a[0] > cx + 4 ? 17 : 26; return `<g transform="translate(${a[0] + dx} ${a[1]}) scale(1.5)">${HL_LOCK_SVG}</g>`; }).join('');
        const pix = hlBodyPix(F, id, cls, gone);
        return `<svg class="gfig${(plan && plan.cls) || ''}" viewBox="${F.vb}" role="group" aria-label="${plan && plan.all ? 'Your body: press it to see its wounds' : 'Your body: press a part to see its wounds'}">`
            + `<defs>${pix.defs}</defs>${pix.behind}${pix.skin}${pix.front}`
            + `<g class="zones">${zones.map(z => z(pix)).join('')}</g>${F.extra}${hlArterySvg(H, F)}<g class="marks">${marks.join('')}</g><g class="locks" aria-hidden="true">${locks}</g></svg>`;
    }
    const HL_ZONE_FE = { head: 'Head', neck: 'Neck', chest: 'Chest', stomach: 'Stomach', pelvis: 'Hips', l_upper_arm: 'Left upper arm', l_forearm: 'Left forearm', l_hand: 'Left hand', r_upper_arm: 'Right upper arm', r_forearm: 'Right forearm', r_hand: 'Right hand',
        l_thigh: 'Left thigh', l_shin: 'Left shin', l_foot: 'Left foot', r_thigh: 'Right thigh', r_shin: 'Right shin', r_foot: 'Right foot', l_wing: 'Left wing', r_wing: 'Right wing', tail: 'Tail' };
    // four-legged bodies: the chart's arms are the forelegs
    let hlQuad = false, hlSlime = false;
    const hlZn = (z) => { if (hlSlime) return 'Body'; const n = HL_ZONE_FE[z] || z; return hlQuad ? n.replace('upper arm', 'foreleg (upper)').replace('forearm', 'foreleg').replace('hand', 'forepaw').replace('thigh', 'hind leg (upper)').replace('shin', 'hind leg').replace('foot', 'hind paw') : n; };
    const HL_DEPTH_WORDS = [['none', 'None: the wounds only, no locks and no meters'], ['light', 'Light: wounds and the locks only'], ['medium', 'Medium: + blood, water, food, sleep, sanity, cold and heat, sickness'], ['heavy', 'Heavy: + stamina, strain, stress'], ['custom', 'Custom: you set each part below']];
    function hlTrayRows(H) {
        // Prompt 1, P7: a dislocated joint is put back by hand, with nothing carried: the tray shows for it too
        const dislocated = [...new Set((H.affl || []).filter(a => a.kind === 'dislocated' && a.zone).map(a => a.zone))];
        if ((!H.tray || !H.tray.length) && !dislocated.length) return null;
        const target = hlTrayTarget(H, state.hlZone);
        const where = target && target.zone ? hlZn(target.zone).toLowerCase() : null;
        const needsWound = new Set(['bandage', 'clean', 'splint', 'tourniquet', 'stitch', 'cauterize', 'remove_object', 'healed_by_magic']);
        const say = (t) => ({ bandage: `I bandage my ${where} with the ${t.item}.`, clean: `I clean the wound on my ${where} with the ${t.item}.`, splint: `I splint my ${where} with the ${t.item}.`, tourniquet: `I tie the ${t.item} tight above the wound on my ${where}.`,
            stitch: `I stitch the wound on my ${where} with the ${t.item}.`, cauterize: `I sear the wound on my ${where} shut with the ${t.item}.`, remove_object: `I work what is stuck in my ${where} out with the ${t.item}.`, healed_by_magic: `I use the ${t.item} on my ${where}.`,
            painkiller: `I take the ${t.item}.`, drink: `I drink from the ${t.item}.`, eat: `I eat the ${t.item}.` })[t.act];
        const btns = (H.tray || []).filter(t => !needsWound.has(t.act) || where).map(t => h('button', { class: 'rpgc-btn', title: say(t),
            onclick: () => send({ type: 'health_edit', chatId: state.chatId, op: 'care', act: t.act === 'drink' ? 'drank' : t.act === 'eat' ? 'ate' : t.act, where: needsWound.has(t.act) ? where : '', say: say(t) }) },
            `${t.label}${needsWound.has(t.act) ? ` — ${where}` : ''}`, h('small', null, ` (${t.item})`)));
        // one button for each joint out of its socket: the act reads as the story's "put it back" (200 hlCare reduces it); it needs no item, and it names the
        // joint by its zone key (the displayed part of a four-legged body or a slime does not map back to its zone)
        for (const z of dislocated) {
            const part = hlZn(z).toLowerCase(), say = `I put my ${part} back into its socket.`;
            btns.push(h('button', { class: 'rpgc-btn', title: say, onclick: () => send({ type: 'health_edit', chatId: state.chatId, op: 'care', act: 'put_it_back', where: z, say }) }, `Put it back \u2014 ${part}`));
        }
        if (!btns.length) return null;
        return h('div', { class: 'rpgc-set' }, h('h5', null, 'Treat with what you carry'), h('div', { class: 'rpgc-row rpgc-hltray' }, ...btns),
            h('p', { class: 'rpgc-note' }, `Press a part on the body first to choose where. It goes into your next reply as what you did; the story decides how well it goes.${H.ops && H.ops.length ? ` Done: ${H.ops.map(o => o.say).filter(Boolean).slice(-2).join(' ')}` : ''}`),
            H.ops && H.ops.length ? h('button', { class: 'rpgc-btn', onclick: () => send({ type: 'health_edit', chatId: state.chatId, op: 'undo' }) }, 'Undo the last') : null);
    }
    const hlClock = (m) => m <= 0 ? 'no time left without help' : `${m < 90 ? `about ${Math.max(1, Math.round(m / 5) * 5)} min` : `about ${Math.round(m / 30) / 2} h`} to death without help`;
    const HL_PROS_KINDS = [['', 'No prosthetic'], ['peg leg', 'Peg leg'], ['hook', 'Hook'], ['metal limb', 'Metal limb'], ['magic limb', 'Magic limb'], ['prosthetic', 'Prosthetic'], ['glass eye', 'Glass eye']];
    function hlProsSelect(H, a) {
        const cur = (H.pros && H.pros[a.limb]) || null;
        const val = cur ? cur.kind : (a.prosthetic ? a.prosthetic.kind : '');
        const sel = h('select', { class: 'rpgc-mini', 'aria-label': 'Prosthetic', title: 'A peg leg, a hook, a metal arm: some use back, never bleeds, needs repairs (Kenshi, RimWorld)',
            onchange: (e) => send({ type: 'health_edit', chatId: state.chatId, op: 'prosthetic', limb: a.limb, kind: e.target.value }) },
            ...HL_PROS_KINDS.filter(([k]) => /leg|foot/.test(a.limb) ? k !== 'hook' && k !== 'glass eye' : k !== 'peg leg' && k !== 'glass eye').map(([k, l]) => h('option', { value: k }, l)));
        sel.value = val;
        const brk = val ? h('button', { class: 'rpgc-mini' + (cur && cur.broken ? ' on' : ''), title: 'Broken: it needs a repair', onclick: () => send({ type: 'health_edit', chatId: state.chatId, op: 'prosthetic', limb: a.limb, kind: val, broken: !(cur && cur.broken) }) }, cur && cur.broken ? 'Repaired' : 'Broken') : null;
        return [sel, brk];
    }
    // organs (the race's own first), and what is lost for good
    function hlOrganRows(H) {
        const orgs = H.organs || [];
        const gone = H.affl.filter(a => a.kind === 'amputated');
        if (!orgs.length && !gone.length) return null;
        const WORD = { ok: 'fine', hurt: 'hurt', damaged: 'damaged', broken: 'broken', lost: 'lost', hidden: 'hidden', out: 'out' };
        const chip = (o) => h('span', { class: `rpgc-chip rpgc-org st-${o.status}${['damaged', 'broken', 'lost'].includes(o.status) ? ' hot' : ''}`, title: [o.what, o.why].filter(Boolean).join(' \u2014 ') || null }, `${o.label} \u00B7 ${WORD[o.status] || o.status}`);
        const special = orgs.filter(o => o.special), inner = orgs.filter(o => !o.special), badInner = inner.filter(o => o.status !== 'ok');
        return h('div', { class: 'rpgc-set' }, h('h5', null, 'Organs'),
            special.length ? h('div', { class: 'rpgc-row' }, ...special.map(chip)) : null,
            badInner.length ? h('div', { class: 'rpgc-row' }, ...badInner.map(chip)) : null,
            inner.length ? h('p', { class: 'rpgc-note' }, badInner.length ? `The other ${inner.length - badInner.length} organs are fine.` : 'Brain, eyes, ears, heart, lungs, liver, stomach, spleen, kidneys and guts: all fine.')
                : h('p', { class: 'rpgc-note' }, H.bio && H.bio.slime ? 'A slime has no organs but its core.' : H.bio && H.bio.undead ? 'Undead: no soft organs left.' : H.bio && H.bio.spirit ? 'A spirit has no flesh.' : ''),
            gone.length ? h('p', { class: 'rpgc-note' }, h('b', null, 'Lost for good: '), gone.map(a => a.zone && !a.piece ? hlZn(a.zone).toLowerCase() : a.text).join(', ')) : null);
    }
    // your height, weight and measurements (the HUD's own lines win); the race's size from its book
    function hlLen(cm, imp) {
        if (cm == null) return '\u2014';
        if (!imp) return cm >= 1000 ? `${(cm / 100).toFixed(1)} m` : `${Math.round(cm)} cm`;
        const inch = Math.round(cm / 2.54);
        return inch >= 48 ? `${Math.floor(inch / 12)} ft ${inch % 12} in` : `${inch} in`;
    }
    const hlMass = (kg, imp) => kg == null ? '\u2014' : imp ? `${Math.round(kg / 0.45359)} lb` : `${Math.round(kg)} kg`;
    function hlMeasureRows(H) {
        const M = H.measure;
        if (!M) return null;
        const imp = H.units === 'imperial';
        const keys = M.minor ? ['height', 'weight'] : ['height', 'weight', 'bust', 'waist', 'hips'];
        const NAME = { height: 'Height', weight: 'Weight', bust: 'Bust', waist: 'Waist', hips: 'Hips' };
        const show = (k) => k === 'weight' ? hlMass(M[k], imp) : hlLen(M[k], imp);
        const editing = !!state.hlMeasEdit;
        const vals = state.hlMeasVals || (state.hlMeasVals = {});
        const cells = keys.map(k => h('div', null, h('small', null, NAME[k]), editing
            ? h('input', { type: 'text', 'aria-label': NAME[k], value: vals[k] ?? (M[k] == null ? '' : show(k)), placeholder: k === 'weight' ? (imp ? 'lb' : 'kg') : (imp ? 'ft and in, or in' : 'cm'), oninput: (e) => { vals[k] = e.target.value; } })
            : h('b', null, show(k)), !editing && M.src && M.src[k] === 'hud' ? h('small', null, ' from the HUD') : null));
        cells.push(h('div', null, h('small', null, 'Hair'), editing
            ? h('input', { type: 'text', 'aria-label': 'Hair', maxlength: 60, value: vals.hair ?? (M.hair || ''), placeholder: 'long, silver', oninput: (e) => { vals.hair = e.target.value; } })
            : h('b', null, M.hair || '\u2014'), !editing && M.src && M.src.hair === 'hud' ? h('small', null, ' from the HUD') : null));
        const save = () => { send({ type: 'health_edit', chatId: state.chatId, op: 'measure', values: { ...vals }, form: M.form || undefined }); state.hlMeasEdit = false; state.hlMeasVals = {}; };
        return h('div', { class: 'rpgc-set' }, h('h5', null, 'Your measurements', M.form ? ` · in ${M.form}` : ''),
            h('div', { class: 'rpgc-hlmeas' }, ...cells),
            h('div', { class: 'rpgc-row' }, editing ? h('button', { class: 'rpgc-btn primary', onclick: save }, 'Save') : h('button', { class: 'rpgc-btn', onclick: () => { state.hlMeasEdit = true; state.hlMeasVals = {}; render(); } }, 'Edit'),
                editing ? h('button', { class: 'rpgc-btn', onclick: () => { state.hlMeasEdit = false; state.hlMeasVals = {}; render(); } }, 'Cancel') : null),
            editing ? h('p', { class: 'rpgc-note' }, `Type ${imp ? '5 ft 9, 69 in or 154 lb' : '175, 1.75 m or 62 kg'}; any unit works. Empty clears it. Hair is drawn on the figure by its length and colour. A line the HUD prints (Height:, Weight:, Measurements:, Hair:) always wins.`) : null,
            M.minor ? h('p', { class: 'rpgc-note' }, 'Bust, waist and hips are not kept for a character under 18.') : null,
            M.race ? h('p', { class: 'rpgc-note' }, h('b', null, 'Your race in its book: '), M.race.say || `about ${M.race.heightM} m`) : null);
    }
    // The Injuries card is hidden while Body & health is on, so its marks live on the Body card's wound rows: the same `injury` ops, the same words.
    // They apply where the extension keeps the wounds (the add row's own condition); a HUD that keeps wounds owns them.
    const hlInjOn = (H) => H.mode !== 'read' && !!state.injuries && !!state.injuries.on && !state.injuries.hudOwns;
    const hlInjOf = (a) => (state.injuries && Array.isArray(state.injuries.list) ? state.injuries.list.find(x => x && (x.dupKey ? x.key === a.key : String(x.key).slice(0, 80) === a.key)) : null) || null;
    /** What the Injuries card showed under a wound: the healing window of a treated one, the warning, the note. */
    function hlInjLines(x) {
        const out = [];
        if (x.status === 'treated' && x.window) out.push(h('div', { class: 'rpgc-wrow', style: 'flex:1 0 100%' }, h('span', { class: 'lbl' }, 'Healing'), levelBar(x.progress || 0, x.progress >= 100 ? 'ok' : 'low'), h('span', { class: 'val' }, `${x.window[0]}\u2013${x.window[1]} days`)));
        if (x.warn) out.push(h('p', { class: 'rpgc-status warning', role: 'status', style: 'flex:1 0 100%;margin:0' }, x.warn));
        if (x.note) out.push(h('p', { class: 'rpgc-note', style: 'flex:1 0 100%;margin:0' }, x.note));
        return out;
    }
    const hlInjSend = (x, op, extra) => () => send({ type: 'injury', chatId: state.chatId, op, key: x.key, ...(extra || {}) });
    /** Treated / Healed on a wound row. A wound the Injuries list keeps (where the extension keeps the body) is marked through the same `injury` ops the
     *  Injuries card used, so the list the model is told changes with the Body card (H2S-7); any other wound is a health mark, as before. */
    const hlMark = (H, a, as, op, say) => () => {
        const x = hlInjOn(H) ? hlInjOf(a) : null;
        if (x) send({ type: 'injury', chatId: state.chatId, op, key: x.key });
        else send({ type: 'health_edit', chatId: state.chatId, op: 'mark', key: a.key, as, say });
    };
    /** Permanent and Scar, as on the Injuries card (a minor wound leaves no scar). */
    function hlInjButtons(x) {
        const open = x.status === 'raw' || x.status === 'treated';
        return [
            open && x.severity !== 'minor' ? h('button', { class: 'rpgc-mini', title: 'Healed, but it left a mark: cosmetic, no penalty', onclick: hlInjSend(x, 'heal', { scar: true }) }, 'Healed with a scar') : null,
            open ? h('button', { class: 'rpgc-mini', title: 'Lost for good: time will not heal it', onclick: hlInjSend(x, 'permanent') }, 'Permanent') : null,
            x.status === 'permanent' ? h('button', { class: 'rpgc-mini', title: 'Take it off the list (a healer undid it)', onclick: hlInjSend(x, 'heal') }, 'Remove') : null];
    }
    /** The scars: healed wounds that left a mark. They are no longer wounds, so they are listed under them. */
    function hlScarRows() {
        const scars = hlInjOn({ mode: 'sim' }) ? (state.injuries.list || []).filter(x => x && x.status === 'scar') : [];
        if (!scars.length) return null;
        return h('div', { class: 'rpgc-injuries' }, scars.map(x => h('div', { class: `rpgc-injury ${x.severity} scar` },
            h('div', { class: 'rpgc-wrow' }, h('span', { class: 'rpgc-chip' }, 'Scar'), x.where ? h('b', null, x.where) : null, h('span', null, x.what), h('span', { class: 'rpgc-note' }, 'cosmetic: no penalty')),
            h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-mini', title: 'Take it off the list (a healer undid it)', onclick: hlInjSend(x, 'heal') }, 'Remove')))));
    }
    // ───────── Body & Health 2: the figure card (Design 2, contract B2-B4; task 81) ─────────
    // The player's figure: six severity steps (B3), the Bones, Organs and Armour layers drawn as crisp hollow line art inside
    // today's outline (B4), badges on leader lines outside it (B2), the Lost tag, R and L. Today's zones stay the hit areas with
    // today's words; today's fracture marks, arteries, locks and attached pieces are kept. hlBodySvg above still draws the
    // people's small body figures (their cards). Every layer shape is path data in the person chart's own units (the male chart,
    // viewBox 28 4 144 296); the female chart, the centaur and the naga take the same drawings fitted zone by zone onto their own
    // zone boxes, so a bone or an organ always sits inside its zone. Badges and the Lost tag are HTML buttons over the drawing,
    // placed in % of the viewBox, so they keep a 44 px target whatever size the drawing is shown at.
    // ── B3: six steps ──
    const HL_STEP_CLS = ['ok', 'lime', 'warn', 'orange', 'danger', 'missing'];
    const HL_STEP_WORD = ['Fine', 'Scratched', 'Hurt', 'Badly hurt', 'Critical', 'Lost'];
    /** A wound's step (B3), from the fields the engine keeps: sev 0-3, bleed 0-4, infected, kind, state, necrotic (W2). */
    function hlStepOf(a) {
        if (a.kind === 'amputated' && !a.piece) return a.prosthetic ? 0 : 5;
        if (a.state === 'healed' || a.state === 'permanent' || a.scar) return 0;
        if ((a.sev | 0) >= 3 || (a.bleed | 0) >= 3 || a.necrotic) return 4;
        if ((a.sev | 0) === 2 || (a.kind === 'fracture' && a.state === 'raw') || a.kind === 'dislocated' || a.infected) return 3;
        if ((a.sev | 0) === 1) return 2;
        return 1;
    }
    /** The step of every drawn zone: the worst of the engine zones it stands for; a gone zone is Lost. */
    function hlZoneSteps(H, F, gone) {
        const steps = {};
        for (const z of Object.keys(F.shapes)) steps[z] = gone.has(z) ? 5 : 0;
        for (const a of H.affl || []) {
            if (!a.zone) continue;
            const t = F.plan && F.plan.all ? F.plan.all : F.target(a.zone);
            if (!t || steps[t] === 5) continue;
            steps[t] = Math.max(steps[t] || 0, hlStepOf(a));
        }
        return steps;
    }
    // ── the layers a body has (decision 1, Q1) and the ones shown (Q2: hmsSystems.health.layers) ──
    const HL_LAYERS = ['bones', 'organs', 'armour'];
    const HL_LAYER_WORD = { bones: 'Bones', organs: 'Organs', armour: 'Armour' };
    /** slime and spirit: none; beast, dragon, serpent, insect: Armour only; a person, a naga, a centaur: all three (no Bones on a
     *  body with no bones, no Organs on an undead one). */
    function hlLayersOf(H) {
        const bio = H.bio || {}, plan = bio.plan;
        if (plan === 'slime' || plan === 'spirit' || bio.slime || bio.spirit) return [];
        if (['beast', 'dragon', 'serpent', 'insect'].includes(plan)) return ['armour'];
        return HL_LAYERS.filter(l => !(l === 'bones' && bio.bones === false) && !(l === 'organs' && bio.undead));
    }
    /** The layers shown: the remembered choice cut to what this body has; unset: Bones on where the body has bones (Q1). */
    function hlLayersOn(H, saved) {
        const have = hlLayersOf(H);
        if (Array.isArray(saved)) return saved.filter(l => have.includes(l));
        return have.includes('bones') ? ['bones'] : [];
    }
    /** The remembered layer choice (hmsSystems.health.layers), or undefined while it is unset. */
    const hlLayersSaved = () => { const c = (S().hmsSystems || {}).health; return isObj(c) && Array.isArray(c.layers) ? c.layers : undefined; };
    // ── the layers drawn from sheets: a piece in two passes, its body in its colour, its lit edges lighter ──
    /** One piece of a sheet at its place on the person's chart. seen: the masks this figure already has (a left limb, a second item of the
     *  same kind use them again); fill: a style for the body pass. */
    function hlCell(id, sheet, C, key, seen, fill = '') {
        const [x, y, w, h, X, Y] = C.cells[key], box = [X, Y, w, h], name = `${id}-${sheet}-${key}`, first = !seen.has(name);
        seen.add(name);
        const pass = (hi) => (first ? hlMask(name + hi, box, `<use href="#${id}-${sheet}${hi}" x="${hlR(X - x)}" y="${hlR(Y - y)}"/>`) : '') + `<rect class="${hi ? 'ph' : 'pa'}" ${hlBoxAttr(box)} mask="url(#${name}${hi})"${hi ? '' : fill}/>`;
        return pass('') + pass('-hi');
    }
    const hlSheet = (id, sheet, href, hi, C) => [['', href], ['-hi', hi]].map(([k, u]) => `<image id="${id}-${sheet}${k}" href="${u}" width="${C.w}" height="${C.h}" preserveAspectRatio="none"/>`).join('');
    /** The layers' pictures of this body: her own on the female chart, the male chart's on every other person (hlPut places them). */
    const hlLayerPix = (F) => (!F.person ? null : F.female ? HL_PIX.f : HL_PIX.m);
    /** True when the Bones layer has a bone in this zone: a whole person's zones; a naga's and a centaur's upper body. */
    const hlBoneIn = (F, z) => F.person && (F.plan ? HL_UPPER : HL_ALL).includes(z);
    /** B4 Bones: the skeleton as a picture, a group per zone in the zone's step colour under it; none in a gone zone. */
    function hlBonesSvg(F, id, steps, gone) {
        const P = hlLayerPix(F), all = [0, 0, 200, 300];
        if (!P) return '';
        // under 18: the skull as it is, the bones below the chin placed with the body
        const at = (href) => hlPut(F, !F.young ? hlImage(href, all) : `<svg ${hlBoxAttr([0, 0, 200, 41])} viewBox="0 0 200 41">${hlImage(href, all)}</svg>`, true)
            + (F.young ? hlPut(F, `<svg ${hlBoxAttr([0, 41, 200, 259])} viewBox="0 41 200 259">${hlImage(href, all)}</svg>`) : '')
            + (F.plan ? hlPut(F, `<rect x="70" y="112" width="60" height="188" fill="url(#${id}-low)"/>`) : '');   // the spine fades out where the other half begins
        const zones = Object.keys(F.shapes).filter(z => hlBoneIn(F, z) && !gone.has(z)).sort((a, b) => (steps[a] || 0) - (steps[b] || 0));
        const cut = [...gone].filter(z => F.shapes[z]).map(z => F.shapes[z]).join('');
        return `<defs>${F.plan ? `<linearGradient id="${id}-low" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".07" stop-color="#000"/></linearGradient>` : ''}${hlMask(`${id}-bone`, F.box, at(P.bone), cut)}${hlMask(`${id}-bone-hi`, F.box, at(P.boneHi), cut)}</defs>`
            + `<g class="bones" aria-hidden="true"><g mask="url(#${id}-bone)">${zones.map(z => `<g class="bz s-${HL_STEP_CLS[steps[z] || 0]}" data-zone="${z}">${F.shapes[z]}</g>`).join('')}</g><rect class="ph" ${hlBoxAttr(F.box)} mask="url(#${id}-bone-hi)"/></g>`;
    }
    // ── B4 Organs: one per engine organ (HL_ORGANS): the zone it is in; its picture is in the sheet (HL_PIX.m.orgC), or, for the eyes, the
    // ears and the race organs (Gate, core, horns, third eye), a small drawing on the person's chart: its outline, its detail lines ──
    const hlDisc = (x, y, r) => `M${hlR(x - r)} ${y}A${r} ${r} 0 1 0 ${hlR(x + r)} ${y}A${r} ${r} 0 1 0 ${hlR(x - r)} ${y}Z`;
    const HL_ORGAN_SHAPE = {
        brain: ['head'], r_lung: ['chest'], l_lung: ['chest'], heart: ['chest'], liver: ['stomach'], stomach: ['stomach'], spleen: ['stomach'], kidneys: ['stomach'], guts: ['stomach'],
        r_eye: ['head', 'M92.7 23.1Q95.7 20.3 98.7 23.1Q95.7 25.7 92.7 23.1Z', hlDisc(95.7, 23, 1.2)],
        l_eye: ['head', 'M101.3 23.1Q104.3 20.3 107.3 23.1Q104.3 25.7 101.3 23.1Z', hlDisc(104.3, 23, 1.2)],
        r_ear: ['head', 'M87.4 21.6C84.4 21.6 84.4 28.8 87.6 30.4M87.6 24C86.2 24.4 86.4 27 87.6 27.6'],
        l_ear: ['head', 'M112.6 21.6C115.6 21.6 115.6 28.8 112.4 30.4M112.4 24C113.8 24.4 113.6 27 112.4 27.6'],
        gate: ['chest', hlDisc(100, 71, 4.2) + hlDisc(100, 71, 2)],
        core: ['chest', hlDisc(100, 88, 2.8)],
        horns: ['head', 'M94.4 8.6C91.8 4.6 91.2 .6 92.8 -3.4C94 .2 95.8 3.2 97.6 6.4ZM105.6 8.6C108.2 4.6 108.8 .6 107.2 -3.4C106 .2 104.2 3.2 102.4 6.4Z'],
        third_eye: ['head', 'M97 15.4Q100 12.6 103 15.4Q100 18.2 97 15.4Z', hlDisc(100, 15.4, .9)],
    };
    // the order they are drawn in, back to front: the kidneys and spleen behind, the heart over the lungs, the race organs on top
    const HL_ORGAN_Z = ['kidneys', 'spleen', 'r_lung', 'l_lung', 'liver', 'stomach', 'guts', 'heart', 'brain', 'r_eye', 'l_eye', 'r_ear', 'l_ear', 'gate', 'core', 'horns', 'third_eye'];
    const HL_ORGAN_LINE = new Set(['r_ear', 'l_ear']);   // drawn as lines, no fill
    const HL_ORGAN_CLS = { ok: 'ok', out: 'ok', hurt: 'warn', damaged: 'orange', broken: 'danger', lost: 'lost' };
    const HL_ORGAN_WORD = { ok: 'fine', hurt: 'hurt', damaged: 'damaged', broken: 'broken', lost: 'lost', hidden: 'hidden', out: 'out' };
    const HL_ORGAN_DEFAULT = [['brain', 'Brain'], ['r_eye', 'Right eye'], ['l_eye', 'Left eye'], ['r_ear', 'Right ear'], ['l_ear', 'Left ear'], ['heart', 'Heart'], ['r_lung', 'Right lung'], ['l_lung', 'Left lung'], ['liver', 'Liver'], ['stomach', 'Stomach'], ['spleen', 'Spleen'], ['kidneys', 'Kidneys'], ['guts', 'Guts']];
    /** B4 Organs: teal when fine, a hurt one in its rank's colour (HL_ORGAN_RANK), a lost one hatched. The title is the Organs list's
     *  chip text ("Stomach · damaged"); data-zone, so pressing an organ selects its zone. */
    function hlOrgansSvg(H, F, id, gone, hatch) {
        const P = hlLayerPix(F), seen = new Set();
        if (!P) return '';
        const list = (H.organs && H.organs.length ? H.organs : HL_ORGAN_DEFAULT.map(([key, label]) => ({ key, label, status: 'ok' })))
            .slice().sort((p, q) => HL_ORGAN_Z.indexOf(p.key) - HL_ORGAN_Z.indexOf(q.key));
        let out = '';
        for (const o of list) {
            const sh = HL_ORGAN_SHAPE[o.key]; if (!sh || o.status === 'hidden') continue;
            const [z, d, lines] = sh; if (gone.has(z)) continue;
            const cls = HL_ORGAN_CLS[o.status] || 'ok', fill = cls === 'lost' ? ` style="fill:url(#${hatch})"` : '';
            out += `<g class="og o-${cls}${o.special ? ' race' : ''}${HL_ORGAN_LINE.has(o.key) ? ' ln' : ''}" data-zone="${z}"><title>${pEsc(o.label)} · ${HL_ORGAN_WORD[o.status] || pEsc(o.status)}</title>`
                + hlPut(F, d ? `<path d="${d}"${fill}/>${lines ? `<path class="dt" d="${lines}"/>` : ''}` : hlCell(id, 'org', P.orgC, o.key, seen, fill), z === 'head') + '</g>';
        }
        return `<defs>${hlSheet(id, 'org', P.org, P.orgHi, P.orgC)}</defs><g class="organs">${out}</g>`;
    }
    // ── B4 Armour: an overlay per protective item, by its slot (Q80-2: H.protection = [{ name, slot, zones, pct, word, tint }]) ──
    // the slots with a picture (HL_PIX.m.armC): the zone it is drawn on, the right side for the limb slots
    const HL_ARMOUR_ZONE = { circlet: 'head', helm: 'head', cuirass: 'chest', pauldron: 'r_upper_arm', vambrace: 'r_forearm', gauntlet: 'r_hand', greave: 'r_shin', boot: 'r_foot', shield: 'r_forearm' };
    const HL_TINT_TONE = { gold: 'warn', violet: 'violet', steel: 'ice', bronze: 'orange', accent: 'accent' };
    /** B4 Armour: each item on its zones, by slot (task 82 sets slot and zones from the item word), in its tint; an item at 25% or less
     *  is faint. A cuirass is one piece over chest and stomach. No picture for it (no slot, a side-view body, the horse and serpent
     *  halves): the zone's own outline is the shell. */
    function hlArmourSvg(H, F, id, gone) {
        const P = hlLayerPix(F), seen = new Set();
        let out = '';
        for (const it of H.protection || []) {
            const zones = (it.zones || []).map(z => F.target(z)).filter(z => z && !gone.has(z)), tone = HL_TINT_TONE[it.tint] || 'accent', thin = it.pct != null && it.pct <= 25;
            const title = `<title>${pEsc(it.name)}${it.pct != null ? ` · ${it.pct}%` : it.word ? ` · ${pEsc(it.word)}` : ''}</title>`, drawn = new Set();
            for (const z of zones) {
                if (drawn.has(z)) continue;
                const left = z.startsWith('l_'), base = it.slot === 'cuirass' && z === 'stomach' ? 'chest' : left ? 'r_' + z.slice(2) : z;
                const pic = P && HL_ARMOUR_ZONE[it.slot] === base && !(F.plan && !HL_UPPER.includes(z));
                const cell = pic && hlCell(id, 'arm', P.armC, it.slot, seen);
                out += `<g class="arm t-${tone}${thin ? ' thin' : ''}" data-zone="${z}">${title}${pic ? hlPut(F, left ? hlMirror(cell) : cell, base === 'head') : F.shapes[z]}</g>`;
                drawn.add(z);
                if (pic && base === 'chest') { drawn.add('chest'); drawn.add('stomach'); }
            }
        }
        return `${seen.size ? `<defs>${hlSheet(id, 'arm', P.arm, P.armHi, P.armC)}</defs>` : ''}<g class="armour">${out}</g>`;
    }
    // ── B2 badges: up to three per zone (bleeding, the worst wound kind, the care), then "+n" ──
    const HL_KIND_ORDER = ['amputated', 'fracture', 'dislocated', 'burn', 'frostbite', 'internal', 'deep', 'bite', 'lodged', 'concussion', 'venom', 'infection', 'sick', 'cut', 'sprain', 'strain', 'bruise', 'other'];
    const HL_CARE_ORDER = ['tourniquet', 'cauterized', 'stitched', 'splint', 'clean', 'dirty', 'treated'];
    /** A wound's care, by B6's words: a set bone's splint (it keeps a 'clean' dressing too), else the dressing, else a tended
     *  wound's generic "treated". Shared with the Selected area's pills. */
    function hlCareOf(a) {
        if (a.state === 'splinted' || a.dressing === 'splint') return 'splint';
        if (a.dressing && a.dressing !== 'none') return a.dressing;
        if (a.state === 'treated') return 'treated';
        return null;
    }
    const hlIconTone = (id) => (HUD_ICONS[id] || {}).tone || 'accent';
    const hlIconName = (id) => (HUD_ICONS[id] || {}).name || '';
    /** The badges of each drawn zone: { zone: [{ icon, tone, label, title, pulse } | { more, tone, label }] }, in B2's order; past
     *  three, one "+n". Labels are today's words ("Zone: word"); title the bleed level or the icon's name (Q80-3). */
    function hlBadgesOf(H, F, gone) {
        const by = {}, breaks = hlBreaksOf(H, gone);
        const name = (z) => F.plan && F.plan.all ? 'Body' : hlZn(z);
        for (const a of H.affl || []) {
            if (!a.zone || a.state === 'healed') continue;
            const t = F.plan && F.plan.all ? F.plan.all : F.target(a.zone);
            if (!t || gone.has(t)) continue;
            (by[t] = by[t] || []).push(a);
        }
        const out = {};
        for (const [z, list] of Object.entries(by)) {
            const b = [], rest = [];
            const bleed = Math.max(0, ...list.map(a => a.bleed | 0));
            if (bleed) b.push({ icon: 'bleeding', tone: 'danger', label: `${name(z)}: ${HL_STATUS_WORD.bleed}`, pulse: true, title: ['', 'Light bleeding', 'Moderate bleeding', 'Heavy bleeding', 'Arterial bleeding'][Math.min(4, bleed)] });
            const open = list.filter(a => a.state !== 'healed' && (a.kind !== 'amputated' || (a.piece && !a.prosthetic)));
            const kinds = [...open].sort((x, y) => hlStepOf(y) - hlStepOf(x) || HL_KIND_ORDER.indexOf(x.kind) - HL_KIND_ORDER.indexOf(y.kind));
            kinds.forEach((a, i) => {
                const brk = a.kind === 'fracture' && breaks[a.zone];
                const it = { icon: hudIconFor('wound', a), label: brk ? brk.title : `${name(z)}: ${a.piece ? pEsc(a.text) : HL_STATUS_WORD[hlStatusOf(a)]}` };
                it.tone = hlIconTone(it.icon); if (!brk && !a.piece) it.title = hlIconName(it.icon);
                (i === 0 ? b : rest).push(it);
            });
            const cares = [...new Set(open.map(hlCareOf).filter(Boolean))].sort((x, y) => HL_CARE_ORDER.indexOf(x) - HL_CARE_ORDER.indexOf(y));
            cares.forEach((c, i) => {
                const st = c === 'dirty' ? 'dirty' : c === 'splint' ? 'splint' : 'treated', icon = hudIconFor('care', c);
                (i === 0 ? b : rest).push({ icon, tone: hlIconTone(icon), label: `${name(z)}: ${HL_STATUS_WORD[st]}`, title: hlIconName(icon) });
            });
            const shown = b.slice(0, 3), more = b.length - shown.length + rest.length;
            if (more > 0) shown.push({ more, tone: 'accent', label: `${name(z)}: ${HL_STATUS_WORD[hlZoneStateOf(open[0] || list[0])] || HL_STATUS_WORD.bleed}` });
            if (shown.length) out[z] = shown;   // only a lost limb folded onto it (a naga's shin): the Lost tag says it
        }
        return out;
    }
    /** A part's badges, one fewer: the last ones as "+n"; of two, the first alone with "+n" in its title. more: the "+n" badge's label. */
    function hlFoldBadges(list, more) {
        const n = list.reduce((k, b) => k + (b.more || 1), 0), left = list.filter(b => !b.more).slice(0, Math.max(1, list.length - 2));
        if (list.length > 2) return [...left, { more: n - left.length, tone: 'accent', label: more }];
        return [{ ...left[0], title: `${left[0].title ? left[0].title + ', ' : ''}+${n - 1}` }];
    }
    // ── the figure: zones in six steps, the layers, fracture marks, arteries, locks, leader lines; badges and Lost tags over it ──
    // HL_BADGE_PX: a badge's 44 px touch box and a 2 px gap. The badges are laid out twice, and CSS shows one by the figure's own
    // width (container hlfig, 20em): 'w' for a figure of 270 px and up (a gap close to desk-2's), 'n' for one down to 150 px (the
    // iPhone SE at UI 125% in the wide window). The gap, in the picture's own units, keeps 46 px between badges at the narrowest
    // width each layout is shown at.
    const HL_GUTTER = 52, HL_TOPBAND = 24, HL_BADGE_PX = 46, HL_FIG_MINW = { w: 270, n: 150 };
    // the player's hair (task 106): length and colour read from its words ("long, silver"); five lengths are drawn (HL_PIX.hairC)
    const HL_HAIR_COLOUR = [[/\b(platinum)\b/, '#efe6c8'], [/\b(light|sky|ice|pale) blue\b|\b(aqua|cyan)\b/, '#86cdf2'], [/\b(dark|navy|midnight) blue\b|\bnavy\b/, '#31509a'], [/\bdark brown\b/, '#4e3424'],
        [/\bstrawberry blonde?\b/, '#e8a06a'], [/\b(black|raven|jet|ebony)\b/, '#26262e'], [/\b(brown|brunette?|chestnut|chocolate|hazel)\b/, '#7d5231'], [/\bauburn\b/, '#8e3b1f'], [/\b(ginger|orange|copper)\b/, '#d9772b'],
        [/\b(red|crimson|scarlet|ruby)\b/, '#c23434'], [/\b(pink|rose|peach)\b/, '#ef8fb7'], [/\b(blonde?|gold(en)?|yellow|honey|flaxen|sandy)\b/, '#e8c65a'], [/\b(silver|gr[ae]y|ash(en)?)\b/, '#b4bdc9'], [/\b(white|snow\w*|ivory)\b/, '#f0f3f7'],
        [/\bblue\b/, '#4f86e0'], [/\b(teal|turquoise)\b/, '#2fa7a0'], [/\bmint\b/, '#9fe0c0'], [/\b(green|emerald)\b/, '#4fa366'], [/\b(lavender|lilac)\b/, '#b9a3e6'], [/\b(purple|violet|indigo)\b/, '#8b5cc7']];
    // how far down it falls (the first that fits; a colour alone is a middling length): 0 none, 1 short, 2 to the neck, 3 the shoulders, 4 the chest, 5 the waist and below
    const HL_HAIR_LEN = [[/\b(bald|hairless|shaved|shaven|no hair|none)\b/, 0], [/\b(very|extremely|really) long\b|\b(waist|hip|thigh|knee|ankle|floor)\b/, 5], [/\bshoulders?\b/, 3], [/\blong\b|\bback\b/, 4], [/\b(short|cropped|buzz\w*|crew|pixie|undercut|spik\w+)\b/, 1]];
    /** The hair as markup for this body, '' where there is none: no words, a bald head, a lost head, a body with no person's head. */
    function hlHairSvg(H, F, id, gone) {
        const text = String((H.measure && H.measure.hair) || '').toLowerCase();
        if (!text || gone.has('head') || !F.person) return '';
        const len = (HL_HAIR_LEN.find(([re]) => re.test(text)) || [null, 2])[1];
        if (!len) return '';
        const at = HL_HAIR_COLOUR.map(([re, c]) => [text.search(re), c]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0])[0], P = HL_PIX;
        return `<defs>${hlSheet(id, 'hair', P.hair, P.hairHi, P.hairC)}</defs><g class="hair" data-len="${len}" aria-hidden="true"${at ? ` style="--hair:${at[1]}"` : ''}>${hlPut(F, hlCell(id, 'hair', P.hairC, len, new Set()), true)}</g>`;
    }
    /** The Body figure (B2-B4) as markup: <div class="rpgc-hlfig2"> holding the <svg class="gfig g2"> and its buttons.
     *  selected: state.hlZone; layers: the layers on (hlLayersOn). Every zone keeps today's aria-label and <title> words. */
    function hlFigure2(H, selected, layers) {
        const affl = H.affl || [], F = hlFigureOf(H), { plan, shapes, back, cx, front, target, anchorOf } = F;
        const on = new Set(layers || []), gone = hlGoneOf(H), steps = hlZoneSteps(H, F, gone), breaks = hlBreaksOf(H, gone);
        const uid = ++hlFigN, id = `rpgc-fig-${uid}`, hatch = `rpgc-hatch-${uid}`;
        // today's words for each zone (as hlBodySvg): the worst wound state by HL_RANK
        const byZone = {};
        for (const a of affl) if (a.zone) { const st = hlZoneStateOf(a); if (!byZone[a.zone] || HL_RANK.indexOf(st) < HL_RANK.indexOf(byZone[a.zone])) byZone[a.zone] = st; }
        const worst = (l) => l.sort((a, b) => HL_RANK.indexOf(a) - HL_RANK.indexOf(b))[0] || null;
        const worstOf = (t) => plan && plan.all ? worst(affl.map(hlZoneStateOf)) : worst(Object.keys(byZone).filter(z => target(z) === t).map(z => byZone[z]));
        const name = (z) => plan && plan.all ? 'Body' : hlZn(z);
        const label = (z, st) => `${name(z)}${st ? ': ' + HL_STATUS_WORD[st] : ': fine'}`;
        let [vx, vy, vw, vh] = F.vb.split(' ').map(Number);
        const [bx, by, bw, bh] = [vx, vy, vw, vh];
        // the view: today's, with a gutter at each side for the badges and a band on top for R and L
        vx -= HL_GUTTER; vw += 2 * HL_GUTTER; vy -= HL_TOPBAND; vh += HL_TOPBAND;
        const order = Object.keys(shapes).sort((a, b) => back.includes(b) - back.includes(a));
        const cls = Object.fromEntries(order.map(z => [z, HL_STEP_CLS[steps[z] || 0]])), pix = hlBodyPix(F, id, cls, gone);
        let zones = '';
        for (const z of order) {
            const s = HL_STEP_CLS[steps[z] || 0], out = gone.has(z), lbl = label(z, worstOf(z));
            const sh = out ? shapes[z].replace(/<path /g, `<path style="fill:url(#${hatch})" `) : shapes[z];
            zones += `<g class="hz s-${s}${back.includes(z) ? ' far' : ''}${selected === z ? ' sel' : ''}" data-zone="${z}"${pix.out(z)} tabindex="0" role="button" aria-label="${lbl}${out ? ' (gone)' : ''}"><title>${lbl}${out ? ' — gone' : ''}</title>${sh}</g>`;
        }
        // the stage: a faint light behind the body and the ring it stands on
        const [gx, gy, gk] = F.floor.map(hlR), ring = (k, c = '') => `<ellipse class="fl${c}" cx="${gx}" cy="${gy}" rx="${hlR(50 * gk * k)}" ry="${hlR(5.6 * gk * k)}"/>`;
        const stage = `<g class="stage" aria-hidden="true"><ellipse cx="${hlR(bx + bw / 2)}" cy="${hlR(by + bh / 2)}" rx="${hlR(bw * .58)}" ry="${hlR(bh * .54)}" fill="url(#${id}-aura)"/>${ring(1)}${ring(.76, ' f2')}${ring(1.26, ' f3')}</g>`;
        // fracture marks: across the bone with Bones on (gap and zigzag in the step colour), today's crack mark with Bones off (one
        // per drawn zone, its worst break, as hlBodySvg; none on a slime)
        let marks = '';
        for (const z of Object.keys(shapes)) {
            const b = !(plan && plan.all) && !gone.has(z) && Object.keys(breaks).filter(k => target(k) === z).map(k => breaks[k]).sort((p, q) => HL_BREAK_RANK.indexOf(p.st) - HL_BREAK_RANK.indexOf(q.st))[0];
            const a = b && anchorOf(z); if (!a) continue;
            const bone = on.has('bones') && hlBoneIn(F, z), fine = bone && b.st !== 'crooked';
            marks += `<g class="mk${bone ? ' onbone s-' + HL_STEP_CLS[steps[z] || 0] : ''}" transform="translate(${a[0]} ${a[1]}) rotate(${a[2] ? a[2] - 90 : 0})${fine ? '' : ' scale(.78)'}"><title>${b.title}</title>${fine ? HL_CRACK_FINE : HL_MARK[HL_BREAK_FIG[b.st][1]]}</g>`;
        }
        // locks (the zones today's locks name): a small muted lock on the corner of the zone's Lost tag or first badge; a zone with
        // neither gets the same small mark on the figure, beside the zone (the orchestrator's note of 2026-12-12)
        const lockAt = new Set((H.locks || []).flatMap(l => l.zones || (l.zone ? [l.zone] : [])).map(target).filter(Boolean));
        // badges and Lost tags: two columns in the gutters, each item at its zone's height, pushed apart so none overlap
        const badges = hlBadgesOf(H, F, gone), mid = vx + vw / 2;
        // a front view keeps each limb's badges on its own side; the middle zones (head, neck, torso), and every zone of a side view
        // (the centaur), go to the column with fewer, the nearer one on a tie
        const sideOf = (a) => !front ? null : a[0] < cx - 2 ? 'L' : a[0] > cx + 2 ? 'R' : null;
        const groups = [];
        for (const z of new Set(affl.filter(a => a.kind === 'amputated' && !a.prosthetic && !a.piece && a.zone).map(a => target(a.zone)).filter(Boolean))) {
            const a = anchorOf(z); if (a) groups.push({ z, a, fixed: sideOf(a), list: [{ lost: true, label: `${label(z, worstOf(z))} (gone)` }] });
        }
        for (const z of Object.keys(badges)) { const a = anchorOf(z); if (a) groups.push({ z, a, fixed: sideOf(a), list: badges[z] }); }
        groups.sort((p, q) => !!q.list[0].lost - !!p.list[0].lost || !p.fixed - !q.fixed || p.a[1] - q.a[1]);
        for (const z of lockAt) { const g = groups.find(g => g.z === z); if (g) g.list[0] = { ...g.list[0], lock: true }; }
        const lockMarks = [...lockAt].filter(z => !groups.some(g => g.z === z)).map(z => { const a = anchorOf(z); if (!a) return '';
            const dx = a[0] < cx - 4 ? -14 : a[0] > cx + 4 ? 14 : 22; return `<svg class="lkm" x="${hiN(a[0] + dx - 6)}" y="${hiN(a[1] - 6)}" width="12" height="12" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11.5"/><g transform="translate(5 4.5)">${hudIcon('lock', 14)}</g></svg>`; }).join('');
        // the columns, one for both widths. A column holds as many as fit a figure of 270 px; past that, its groups nearest the middle move
        // across while the other has room, then the fullest parts fold into "+n", down to their first badge (the parts' own list has the rest)
        const top = vy + HL_TOPBAND + 20, bottom = vy + vh - 20, gapAt = (minW) => Math.max(42, HL_BADGE_PX * vw / minW), cap = Math.floor((bottom - top) / gapAt(HL_FIG_MINW.w)) + 1, count = { L: 0, R: 0 };
        for (const g of groups) {
            g.side = g.fixed || (count.L === count.R ? (g.a[0] < mid ? 'L' : 'R') : count.R < count.L ? 'R' : 'L');
            count[g.side] += g.list.length;
        }
        for (const [from, to] of [['L', 'R'], ['R', 'L']]) {
            const movable = groups.filter(g => g.side === from && !g.list[0].lost).sort((p, q) => Math.abs(p.a[0] - cx) - Math.abs(q.a[0] - cx));
            for (const g of movable) {
                if (count[from] <= cap) break;
                if (count[to] + g.list.length > cap) continue;
                g.side = to; count[from] -= g.list.length; count[to] += g.list.length;
            }
        }
        for (const side of ['L', 'R']) while (count[side] > cap) {
            const g = groups.filter(g => g.side === side).sort((p, q) => q.list.length - p.list.length)[0];
            if (g.list.length < 2) break;
            count[side] -= g.list.length; g.list = hlFoldBadges(g.list, label(g.z, worstOf(g.z))); count[side] += g.list.length;
        }
        // one layout per width (HL_FIG_MINW): the same items in the same order, each with its own height and leader
        const layout = (minW) => {
            const gap = gapAt(minW);
            const items = [];
            for (const { z, a, side, list } of groups) {
                const n = list.length, dir = (a[2] || 90) * Math.PI / 180;
                // the dot: on the zone, spread along the limb; a zone drawn across the middle has its dots at its edge toward the column
                const across = Math.abs(a[0] - cx) < 3 || !front;
                const edge = across && front ? (side === 'R' ? 1 : -1) * ({ head: 10, neck: 5, pelvis: 17 }[z] || 13) : 0;
                list.forEach((b, i) => {
                    const k = i - (n - 1) / 2, ox = Math.cos(dir) * k * 7, oy = Math.sin(dir) * k * 7 || k * 7;
                    const dot = b.lost ? [a[0] + (side === 'L' ? -4 : 4), a[1]] : [a[0] + edge + ox, a[1] + oy];
                    items.push({ ...b, zone: z, side, dot, want: a[1] + k * gap * .5 });
                });
            }
            for (const side of ['L', 'R']) {
                // a column closes up where it does not fit at the gap (a figure narrower than 270 px, or more parts than fit), so it never leaves the figure
                const col = items.filter(i => i.side === side).sort((p, q) => p.want - q.want), step = Math.min(gap, (bottom - top) / Math.max(1, col.length - 1));
                col.forEach((it, i) => { it.y = Math.max(it.want, top, i ? col[i - 1].y + step : -1e9); });
                for (let i = col.length - 1; i >= 0; i--) col[i].y = Math.min(col[i].y, bottom, i < col.length - 1 ? col[i + 1].y - step : 1e9);
                for (const it of col) it.x = side === 'L' ? vx + HL_GUTTER / 2 : vx + vw - HL_GUTTER / 2;
            }
            return items;
        };
        const W = layout(HL_FIG_MINW.w), N = layout(HL_FIG_MINW.n);
        const pct = (v, o, w) => `${hiN((v - o) / w * 100)}%`;
        const lead = (it) => { const ex = it.x + (it.side === 'L' ? 1 : -1) * (it.lost ? 34 : 20);
            return `<path class="ld t-${it.lost ? 'missing' : it.tone}" d="M${hiN(it.x)} ${hiN(it.y)}L${hiN(ex)} ${hiN(it.y)}L${hiN(it.dot[0])} ${hiN(it.dot[1])}"/><circle class="ldot" cx="${hiN(it.dot[0])}" cy="${hiN(it.dot[1])}" r="1.8"/>`; };
        const lk = '<span class="lk" aria-hidden="true">' + hudIcon('lock', 16) + '</span>';
        let btns = '';
        W.forEach((it, i) => {
            const n = N[i], pos = `--w-left:${pct(it.x, vx, vw)};--w-top:${pct(it.y, vy, vh)};--n-left:${pct(n.x, vx, vw)};--n-top:${pct(n.y, vy, vh)}`, mark = it.lock ? lk : '';
            if (it.lost) btns += `<button type="button" class="rpgc-hllost ${it.side === 'L' ? 'at-l' : 'at-r'}" data-zone="${it.zone}" aria-label="${it.label}" title="${it.label}" style="${pos}"><span>Lost</span>${hudIcon('lost', 16)}${mark}</button>`;
            else if (it.more) btns += `<button type="button" class="rpgc-hlbadge more" data-zone="${it.zone}" aria-label="${it.label}" title="${it.label}" style="${pos}"><span>+${it.more}</span>${mark}</button>`;
            else { const t = it.title ? `${it.label} (${it.title})` : it.label; btns += `<button type="button" class="rpgc-hlbadge t-${it.tone}${it.pulse ? ' pulse' : ''}" data-zone="${it.zone}" aria-label="${t}" title="${t}" style="${pos}">${hudIcon(it.icon, 24)}${mark}</button>`; }
        });
        // R and L: the figure faces you (a front view only: a person, a naga, a spirit)
        const rl = front ? '<span class="rpgc-hlrl r" aria-hidden="true">R</span><span class="rpgc-hlrl l" aria-hidden="true">L</span>' : '';
        const svg = `<svg class="gfig g2${(plan && plan.cls) || ''}${[...on].map(l => ' lay-' + l).join('')}" viewBox="${vx} ${vy} ${vw} ${vh}" role="group" aria-label="${plan && plan.all ? 'Your body: press it to see its wounds' : 'Your body: press a part to see its wounds'}">`
            + `<defs><pattern id="${hatch}" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)"><path class="hatch" d="M0 0V5"/></pattern>`
            + `<radialGradient id="${id}-aura"><stop offset="0" class="au0"/><stop offset="1" class="au1"/></radialGradient>${pix.defs}</defs>`
            + stage + pix.behind + pix.skin + pix.front + `<g class="zones">${zones}</g>${hlHairSvg(H, F, id, gone)}${F.extra}`
            + (on.has('organs') ? hlOrgansSvg(H, F, id, gone, hatch) : '') + (on.has('bones') ? hlBonesSvg(F, id, steps, gone) : '') + (on.has('armour') ? hlArmourSvg(H, F, id, gone) : '')
            + hlArterySvg(H, F) + `<g class="marks">${marks}</g><g class="leads lw" aria-hidden="true">${W.map(lead).join('')}</g><g class="leads ln" aria-hidden="true">${N.map(lead).join('')}</g><g class="locks" aria-hidden="true">${lockMarks}</g></svg>`;
        return `<div class="rpgc-hlfig2" style="--fig-r:${hiN(vw / vh)}">${svg}${rl}${btns}</div>`;
    }
    // The figure card and its handlers (Wave 4B seam, Design 2: task 81 owns these two; renderHealth, task 82's, calls them).
    /** The figure card (B2): the layer chips (real buttons with aria-pressed, only the layers this body has), the hint ("Tap" where
     *  there is no hover), the figure. Returns the <section class="rpgc-hlfig"> element. */
    function hlFigureCard(H, selected) {
        const have = hlLayersOf(H), layers = hlLayersOn(H, hlLayersSaved()), on = new Set(layers);
        const touch = !!(window.matchMedia && window.matchMedia('(hover: none)').matches);
        const chips = have.length ? `<div class="rpgc-hlchips" role="group">${have.map(l => `<button type="button" class="rpgc-check" data-layer="${l}" aria-pressed="${on.has(l)}"><span class="box" aria-hidden="true">${hudIcon('check', 16)}</span><span>${HL_LAYER_WORD[l]}</span></button>`).join('')}</div>` : '';
        const map = `<div class="rpgc-hlmap${H.bio && H.bio.undead ? ' undead' : ''}${H.bio && H.bio.bones === false ? ' nobones' : ''}${H.bio && H.bio.slime ? ' gel' : ''}">${hlFigure2(H, selected, layers)}</div>`;
        const card = h('section', { class: 'rpgc-hlfig' });
        card.innerHTML = `${chips}<p class="rpgc-hlhint">${touch ? 'Tap a part to inspect it' : 'Select a part to inspect it'}</p>${map}`;
        return card;
    }
    /** The figure card's handlers: a zone, an organ, an armour shell, a badge or a Lost tag picks its zone (pick, renderHealth's);
     *  a layer chip turns its layer on or off and remembers the choice in hmsSystems.health.layers (Q2). */
    function hlFigureWire(root, H, pick) {
        root.addEventListener('click', (e) => {
            const t = e.target.closest && e.target.closest('[data-layer], [data-zone]');
            if (!t) return;
            const l = t.getAttribute('data-layer');
            if (!l) { pick(t.getAttribute('data-zone')); return; }
            // the whole remembered choice, not only what this body shows, so a layer this body lacks stays as it was
            const saved = hlLayersSaved(), cur = new Set(Array.isArray(saved) ? saved : hlLayersOn(H));
            if (cur.has(l)) cur.delete(l); else cur.add(l);
            const s = S(), c = (s.hmsSystems = isObj(s.hmsSystems) ? s.hmsSystems : {});
            c.health = isObj(c.health) ? c.health : {};
            c.health.layers = HL_LAYERS.filter(x => cur.has(x));
            saveSettings();
        });
        // the zones are SVG groups (role="button"): Enter and Space press them; the badges and tags are real buttons already
        root.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const g = e.target.closest && e.target.closest('[data-zone]');
            if (!g || g.tagName === 'BUTTON') return;
            e.preventDefault(); pick(g.getAttribute('data-zone'));
        });
    }
    // ───────── Design 3 (Wave 4C, C1-C3; task 88): the wound rows open their source, a wound with no place on this body is warned about and moved ─────────
    // The shared pieces are 035's (warnHtml, srcPopHtml, moveHtml, trustAct ...); this part draws them in the Body card: the warning above the wound list, a wound's
    // text as the button that opens its pop-over (a Move to another body part under it), and the Moved line with Undo. The card's key in the trust state is 'health';
    // the wound's key is its id. The backend (200) moves the wound: hlFold applies this chat's 'wound' moves, so a moved wound arrives on its new part.
    const HL_T4 = 'health';
    const hlHtmlEl = (html) => { const t = document.createElement('template'); t.innerHTML = html; return t.content.firstElementChild; };
    const hlWoundId = (key) => `w-${String(key).replace(/[^A-Za-z0-9_-]+/g, '_')}`;      // the wound's id in the page: its key has spaces, an id may not
    const hlWoundIt = (a) => ({ id: hlWoundId(a.key), name: a.text, kind: 'wound', key: a.key, cur: a.zone || '', label: (z) => (z ? hlZn(z) : 'no body part') });
    /** The parts of this body to move a wound to, grouped as the picker shows them: the zones the figure draws (a serpent has no arms to offer). */
    function hlZoneGroups(H) {
        const F = hlFigureOf(H), zones = Object.keys(HL_ZONE_FE).filter(z => F.shapes[z]);
        const used = new Set();
        const groups = [['Head and body', /^(head|neck|chest|stomach|pelvis)$/], ['Left arm', /^l_(upper_arm|forearm|hand)$/], ['Right arm', /^r_(upper_arm|forearm|hand)$/],
            ['Left leg', /^l_(thigh|shin|foot)$/], ['Right leg', /^r_(thigh|shin|foot)$/], ['Other parts', /./]]
            .map(([label, re]) => ({ label, opts: zones.filter(z => !used.has(z) && re.test(z)).map(z => (used.add(z), { id: z, label: hlZn(z) })) })).filter(g => g.opts.length);
        return groups.length === 1 ? [{ opts: groups[0].opts }] : groups;      // a body of one part (a slime) needs no group name
    }
    /** C1: one warning above the wounds for each wound with no place on this body (hms.warn.wounds, the dismissed left out by the backend). */
    function hlWoundWarnEls() {
        return ((state.hms && state.hms.warn && state.hms.warn.wounds) || []).map(w => {
            const el = hlHtmlEl(warnHtml({ key: `wound:${w.key}`, level: 'warning',
                head: w.zone ? `${hlZn(w.zone)} is not part of this body, so this wound has no place on it.` : 'This wound has no body part, so it has no place on the body.',
                line: w.text, body: 'Move it to a part of this body, or dismiss this.',
                acts: [{ act: 'move-wound', label: 'Move to a body part', aria: `Move the wound "${w.text}" to a body part`, primary: true }, { act: 'dismiss', label: 'Dismiss', aria: `Dismiss the note about the wound "${w.text}"` }] }));
            el.addEventListener('click', (ev) => {
                const b = ev.target.closest('button[data-t4act]');
                if (!b) return;
                if (b.dataset.t4act === 'move-wound') {
                    state.hlZone = null;          // a wound with no place is in no zone's list: the picker opens in the whole list
                    trustSet(HL_T4, { what: 'move', id: hlWoundId(w.key) }, '.rpgc-movepick .rpgc-pill');
                    render();
                } else trustAct(HL_T4, b);
            });
            return el;
        });
    }
    /** C2: the wound's text, as the button that opens where it came from (a wound with no provenance stays plain text). */
    function hlWoundText(a) {
        const text = `<span class="grow"><b>${pEsc(a.zone ? hlZn(a.zone) : 'Body')}</b> — ${pEsc(a.text)}</span>`;
        if (!a.prov) return h('span', { class: 'grow' }, h('b', null, a.zone ? hlZn(a.zone) : 'Body'), ' — ', a.text);
        const open = trustGet(HL_T4), el = hlHtmlEl(`<button class="rpgc-srcrow" ${srcBtnAttrs({ id: hlWoundId(a.key), name: a.text }, !!open && open.what === 'src' && open.id === hlWoundId(a.key))}>${text}</button>`);
        el.addEventListener('click', () => trustAct(HL_T4, el, hlWoundIt(a)));
        return el;
    }
    /** The pop-over, the picker or the Moved line of the wound that is open: a row of its own under it. */
    function hlWoundPopEl(H, a) {
        const open = trustGet(HL_T4), it = hlWoundIt(a);
        const html = open.what === 'moved' ? movedHtml(open.moved)
            : open.what === 'move' ? moveHtml({ kind: 'wound', name: a.text, cur: a.zone || '', groups: hlZoneGroups(H) })
            : srcPopHtml({ id: hlWoundId(a.key), name: a.text }, a.prov, { replyN: state.hms.replyN, quote: a.prov && a.prov.quote, canMove: true, moveLabel: MOVE_TITLE.wound, previewOpen: !!open.preview,
                moved: a.moved ? { from: a.moved.from ? hlZn(a.moved.from) : 'no body part', to: hlZn(a.moved.to) } : null });
        const li = h('li', { class: 'pop' });
        li.innerHTML = html;
        li.addEventListener('click', (ev) => { const b = ev.target.closest('[data-t4act]'); if (b) trustAct(HL_T4, b, it); });
        return li;
    }
    function renderHealth() {
        const H = state.hms && state.hms.health;
        if (!H || (sysCfg().health || {}).enabled === false) return null;
        // a four-legged body names its arm zones forelegs; a centaur has hands (BP-1: bio.hands), so only a body with none does. An unset hands (a payload from before BP-1) counts as none.
        hlQuad = !!(H.bio && H.bio.quad && H.bio.hands !== true);
        hlSlime = !!(H.bio && H.bio.plan === 'slime');
        // the card's order (B1): Resources, the figure beside Selected area and Protection, the wound list, then today's card as it was: how alive you are, and
        // how long the blood lasts; what is gone, loud; the notes; the vitality strip; the rest; and last the closed Injury severity fold
        const out = [], lines = [];
        if (H.vital && H.vital.rank >= 1 && (!H.cfg || H.cfg.vital !== false)) lines.push(h('div', { class: `rpgc-vitality v${H.vital.rank}`, role: 'status' },
            h('span', { class: 'steps', 'aria-hidden': 'true' }, ...[1, 2, 3, 4].map(i => h('i', { class: i <= H.vital.rank ? 'on' : '' }))),
            h('b', null, H.vital.word), H.vital.clock != null ? h('span', { class: 'clock' }, hlIcoEl('time-left', 20), ` ${hlClock(H.vital.clock)}`) : null,
            H.vital.why && H.vital.why.length ? h('small', null, H.vital.why.join(' · ')) : null));
        if (H.gone && H.gone.length) lines.push(h('div', { class: 'rpgc-hlgone', role: 'note' }, ...H.gone.map(g => h('div', null, g))));
        if (H.shape && H.shape.form !== 'own') lines.push(h('p', { class: 'rpgc-note' }, `In ${H.shape.formLabel || 'another form'} now: the chart shows this shape (the Race card sets it).`));
        if (hlQuad) lines.push(h('p', { class: 'rpgc-note' }, 'A four-legged body, drawn on the chart: the arms are your forelegs.'));
        if (hlSlime) lines.push(h('p', { class: 'rpgc-note' }, 'A slime: one body of jelly and a core. Every wound lands on the one body.'));
        lines.push(h('p', { class: 'rpgc-note' }, H.mode === 'read' ? 'Read from the HUD: the bot keeps your wounds and conditions. This card adds none; it shows what they mean for your body.' : 'Kept by the extension from the story: the injuries, a short note of what happened to your body, and the clock on the HUD.'));
        const youP = state.hms && state.hms.you;
        if (youP && youP.hpHidden && youP.hpHidden.length) lines.push(h('p', { class: 'rpgc-note' }, `${youP.hpHidden.join(', ')} is not shown in this world: your body is your health here. (Settings → Body & health → HP.)`));
        const fig = hlFigureCard(H, state.hlZone || null);
        const pick = (z) => { state.hlZone = state.hlZone === z ? null : z; state.hlEdit = false; render(); };
        hlFigureWire(fig, H, pick);
        const capRow = (c) => h('div', { class: 'rpgc-hlcap' + (c.value < 30 ? ' crit' : c.value < 70 ? ' low' : '') , title: c.why.length ? `Lowered by: ${c.why.join(', ')}` : 'Not lowered' },
            h('span', { class: 'lbl' }, c.name), h('span', { class: 'bar', role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(c.value), 'aria-label': `${c.name} ${c.value}%` }, h('i', { style: `width:${c.value}%` })),
            h('span', { class: 'val' }, `${c.value}%`), c.why.length && c.value < 100 ? h('small', { class: 'why' }, c.why.join(', ')) : null);
        const meter = (m) => h('span', { class: 'rpgc-chip rpgc-hlmeter' + (m.bad ? ' hot' : ''), title: m.key === 'pain' && m.raw !== m.value ? `Felt ${m.value}% (really ${m.raw}%)` : m.key === 'sanity' ? '100 is sane, 0 is lost to madness' : null }, `${m.name} ${m.value}${m.unit || '%'}${m.word ? ` \u00B7 ${m.word}` : ''}`);
        const side = h('div', { class: 'rpgc-hlside' },
            h('div', { class: 'rpgc-hlcaps' }, ...H.capacities.map(capRow)),
            H.meters.length || H.temp ? h('div', { class: 'rpgc-row rpgc-hlmeters' }, ...H.meters.map(meter),
                H.temp ? h('span', { class: 'rpgc-chip rpgc-hlmeter' + (H.temp.word ? ' hot' : ''), title: `Feels like, here${H.temp.inside ? ' (indoors takes the edge off)' : ''}. ${H.temp.coldMin ? `${H.temp.coldMin} min in the cold. ` : ''}${H.temp.heatMin ? `${H.temp.heatMin} min in the heat.` : ''}`.trim() },
                    hlIcoEl('temperature', 20, H.temp.word ? 'danger' : 'ice'), ` ${Math.round(H.temp.feels)}°C${H.temp.wet ? ' · wet' : ''}${H.temp.word ? ` · ${H.temp.word}` : ''}`) : null) : null,
            hlHasSexChart(H.bio || {}) && !hlYoung(H) ? h('button', { class: 'rpgc-mini', title: 'Which body chart (Settings → Body & health)', onclick: () => { const c = (S().hmsSystems = S().hmsSystems || {}); c.health = c.health || {}; c.health.figure = H.figure === 'female' ? 'male' : 'female'; saveSettings(); } },
                H.figure === 'female' ? '♀ Female chart' : '♂ Male chart', H.figureSrc === 'hud' ? ' (from the HUD)' : '') : null,
            H.buffs.length ? h('div', { class: 'rpgc-row' }, ...H.buffs.map(b => h('span', { class: 'rpgc-chip ok', title: b.text }, hlIcoEl('medicine', 20), ` ${b.name} · ${b.left} min`))) : null);
        const rest = [];
        if (H.locks.length) rest.push(h('div', { class: 'rpgc-hllocks', role: 'note' }, h('b', null, hlIcoEl('lock', 24, 'danger'), ' What your body cannot do'), h('ul', null, ...H.locks.map(l => h('li', null, l.text))),
            h('small', null, 'Structure, not pain: no painkiller, adrenaline or willpower lifts these. The story is told so.')));
        if (H.misery.length) rest.push(h('div', { class: 'rpgc-set' }, h('h5', null, 'Hurting'), h('ul', { class: 'rpgc-wlist' }, ...H.misery.map(m => h('li', null, m)))));
        const under = state.hlZone ? hlZonesUnder(H, state.hlZone) : null, list = H.affl.filter(a => !under || under.includes(a.zone));
        // the zone's own controls (B6): the Treat tray, and for each of its wounds the injury buttons and the prosthetic picker. Edit is there only when the zone has one of them;
        // while it is open they leave their places (under the Organs, in the wound rows) for the Selected area, so none shows twice. The add form stays in the wound list.
        const tray = hlTrayRows(H);
        const ctl = new Map(list.map(a => [a, [...(hlInjOn(H) && hlInjOf(a) ? hlInjButtons(hlInjOf(a)) : []), a.kind === 'amputated' && a.limb ? hlProsSelect(H, a) : null].flat().filter(Boolean)]));
        const canEdit = !!(state.hlZone && (tray || list.some(a => ctl.get(a).length))), inEdit = canEdit && !!state.hlEdit;
        if (!canEdit) state.hlEdit = false;   // the zone lost its last control: Edit does not open by itself when one comes back
        const wounds = (h('div', { class: 'rpgc-set' }, h('h5', null, state.hlZone ? `${hlZn(state.hlZone)} (${list.length})` : `Wounds (${H.affl.length})`,
            state.hlZone ? h('button', { class: 'rpgc-mini', onclick: () => pick(state.hlZone) }, 'Show all') : null),
            list.length ? h('ul', { class: 'rpgc-list rpgc-hlwounds' }, ...list.flatMap(a => { const st = hlStatusOf(a); const li = h('li', null,
                hlIcoEl(hlWoundIcon(a), 24), hlWoundText(a),
                // a bleeding wound says how hard in its one chip; a tended wound that bleeds again gets a second
                st === 'bleed' && a.bleed ? h('span', { class: 'rpgc-chip hot' }, ['', 'light bleed', 'bleeding', 'heavy bleed', 'ARTERIAL'][a.bleed]) : h('span', { class: 'rpgc-chip' }, HL_STATUS_WORD[st]),
                a.bleed && st !== 'bleed' ? h('span', { class: 'rpgc-chip hot' }, ['', 'light bleed', 'bleeding', 'heavy bleed', 'ARTERIAL'][a.bleed]) : null,
                a.artery ? h('span', { class: 'rpgc-chip hot', title: a.artery.junction ? 'A tourniquet cannot go here: pressure and packing' : 'A tourniquet above it stops it' }, hlIcoEl('artery', 20), ` ${a.artery.label}`) : null,
                a.prosthetic ? h('span', { class: 'rpgc-chip' + (a.prosthetic.broken ? ' hot' : '') }, `${a.prosthetic.kind}${a.prosthetic.broken ? ' · broken' : ''}`) : null,
                a.venom ? h('span', { class: 'rpgc-chip hot' }, 'venom') : null,
                a.dressing && a.dressing !== 'none' && a.dressing !== 'splint' ? h('span', { class: 'rpgc-chip' + (a.dressing === 'dirty' ? ' hot' : '') }, a.dressing === 'clean' ? 'clean dressing' : a.dressing) : null,
                a.fresh ? h('span', { class: 'rpgc-chip hot', title: 'Sprinting, jumping or a hit tears it open' }, 'fresh') : null,
                a.lodged ? h('span', { class: 'rpgc-chip hot' }, 'something inside') : null,
                ...(hlInjOn(H) && hlInjOf(a) ? hlInjLines(hlInjOf(a)) : []),
                // fix a ghost injury by hand: the story is told on the next reply
                h('span', { class: 'rpgc-hlfix' },
                    ...(inEdit ? [] : ctl.get(a)),
                    a.state === 'raw' && a.kind !== 'amputated' ? h('button', { class: 'rpgc-mini', title: 'Mark it treated (bandaged, splinted)', onclick: hlMark(H, a, 'treated', 'treat', `${a.zone ? hlZn(a.zone) : 'The'} wound (${a.text}) has been treated.`) }, 'Treated') : null,
                    a.kind !== 'amputated' ? h('button', { class: 'rpgc-mini', title: 'Mark it healed: it leaves the body', onclick: hlMark(H, a, 'healed', 'heal', `${a.zone ? hlZn(a.zone) : 'The'} wound (${a.text}) is healed now.`) }, 'Healed') : null)); const tw = trustGet(HL_T4); return tw && tw.id === hlWoundId(a.key) ? [li, hlWoundPopEl(H, a)] : [li]; })) : (state.hlZone ? h('p', { class: 'rpgc-note' }, 'Nothing wrong here.') : emptyState('wounds', 'No wounds.')),
            state.hlZone ? null : hlScarRows(),
            // FT-4: add a wound by hand (where the extension keeps the body; a HUD that keeps wounds owns them)
            H.mode !== 'read' && state.injuries && state.injuries.on && !state.injuries.hudOwns ? h('div', null, ...injAddRow(state.injuries)) : null,
            H.ops && H.ops.some(o => o.mark) ? h('p', { class: 'rpgc-note' }, 'Marked by hand: ', H.ops.filter(o => o.mark).slice(-2).map(o => o.say).join(' '), ' ', h('button', { class: 'rpgc-mini', onclick: () => send({ type: 'health_edit', chatId: state.chatId, op: 'undo' }) }, 'Undo the last')) : null));
        if (H.mode === 'read' && H.conds && H.conds.length) rest.push(h('div', { class: 'rpgc-set' }, h('h5', null, 'Conditions on the HUD'), h('div', { class: 'rpgc-row' }, ...H.conds.map(c => h('span', { class: 'rpgc-chip' + (c.read ? ' warm' : '') }, c.name, c.stage ? ` · ${c.stage}` : '')))));
        if (H.mode === 'read' && state.hms && state.hms.hud && !state.hms.hud.fromHtml) rest.push(h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn', title: 'Wounds and conditions here are lines of the HUD: change, remove or add one', onclick: () => hudEditOpen(true) }, 'Change them on the HUD')));
        const orgs = hlOrganRows(H);
        if (orgs) rest.push(orgs);
        if (tray && !inEdit) rest.push(tray);
        const meas = hlMeasureRows(H);
        if (meas) rest.push(meas);
        if (H.bio && (H.bio.undead || !H.bio.bleeds || !H.bio.bones)) rest.push(h('p', { class: 'rpgc-note' }, `Your race (${H.race || 'your body'}): ${[!H.bio.bleeds ? 'no blood to lose' : null, !H.bio.pains ? 'feels no pain' : null, !H.bio.eats ? 'no hunger or thirst' : null, !H.bio.tires ? 'never tires' : null, !H.bio.bones ? 'no bones to break' : null].filter(Boolean).join(', ')}.`));
        const sum = H.locks.length ? `${H.locks.length} lock${H.locks.length === 1 ? '' : 's'}` : H.affl.length ? `${H.affl.length} wound${H.affl.length === 1 ? '' : 's'}` : 'fine';
        const chosen = (sysCfg().health || {}).resources;
        const sel = state.hlZone ? hlSelectedHtml(H, state.hlZone, { canEdit, editOpen: inEdit, onEdit: () => { state.hlEdit = !state.hlEdit; render(); },
            edit: inEdit ? [tray, ...list.filter(a => ctl.get(a).length).map(a => h('div', { class: 'rpgc-hlfix' }, h('span', { class: 'grow' }, h('b', null, a.zone ? hlZn(a.zone) : 'Body'), ' — ', a.text), ...ctl.get(a)))].filter(Boolean) : [] }) : null;
        const res = hlResourcesHtml(H, { custOpen: !!state.hlCust, chosen: Array.isArray(chosen) ? chosen : null,
            onCust: () => { state.hlCust = !state.hlCust; render(); }, onPick: (ids) => { const c = (S().hmsSystems = S().hmsSystems || {}); c.health = c.health || {}; c.health.resources = ids; saveSettings(); } });
        out.push(res, h('div', { class: 'rpgc-hl2' }, fig, sel, hlProtectionHtml(H)), ...hlWoundWarnEls(), wounds, ...lines, side, ...rest, hlSeverityKeyHtml(!!state.hlKeyOpen, (o) => { state.hlKeyOpen = o; }));
        const sec = section('health', 'Body & health', state.open, `${sum}${H.felt ? ` · pain ${H.felt}%` : ''}`, ...out);
        trustAfter(sec, HL_T4);
        return sec;
    }
    // ───────── Body & Health 2 (Wave 4B, Design 2): the card around the figure (B1, B5-B8) ─────────
    // The parts of the card's top: Resources, Selected area, Protection, the Injury severity fold and the wound list's icons. renderHealth sets their order and
    // owns state.hlZone, state.hlEdit (Selected area's Edit is open), state.hlCust (Customize is open) and state.hlKeyOpen. The names ending in Html are the plan's; they return elements.
    // The icon of hudIcon (a string) as an element, for h().
    const hlIcoEl = (id, size, tone) => hlSvgEl(hudIcon(id, size, tone));
    const hlSvgEl = (markup) => { const t = document.createElement('template'); t.innerHTML = markup; return t.content.firstChild; };

    // ── B5 Resources ──
    const HL_RES_ICON = { blood: ['blood', 'danger'], mana: ['mana', 'violet'], stamina: ['stamina', 'warn'], legStam: ['stamina', 'warn'], armStam: ['stamina', 'warn'] };
    const hlNum = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');
    /** The segmented meter: six diamond ticks (0, 20 ... 100%), the fill to pct, a dot there. A meter with a label is a role="meter"; without one it is only a picture. */
    function hlSeg(pct, tone, label, valueText) {
        const p = Math.max(0, Math.min(100, Math.round(pct) || 0));
        return h('span', { class: `rpgc-seg t-${tone}`, style: `--v:${p}%`, ...(label ? { role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(p), 'aria-label': label, 'aria-valuetext': valueText || null } : { 'aria-hidden': 'true' }) },
            ...[0, 20, 40, 60, 80, 100].map(t => h('b', { class: t <= p ? 'on' : null, style: `left:${t}%` })), h('i'));
    }
    /** B5: "4,200 mL" and "of 5,000 mL" under it for a measure with a unit; "65" and " / 100" after it for the others. The compact cards of a narrow phone hide the second
     *  part ("Mana 65"); text is the full value, for the meter's aria-valuetext ("4,200 mL of 5,000 mL", "65 of 100"). */
    function hlResValue(r) {
        return r.unit ? { cur: `${hlNum(r.cur)} ${r.unit}`, max: '', sub: `of ${hlNum(r.max)} ${r.unit}`, text: `${hlNum(r.cur)} ${r.unit} of ${hlNum(r.max)} ${r.unit}` }
            : { cur: hlNum(r.cur), max: ` / ${hlNum(r.max)}`, sub: '', text: `${hlNum(r.cur)} of ${hlNum(r.max)}` };
    }
    /** What Customize can put in the strip: H.resources, then every other meter the body card has (a percentage, so its max is 100; Awake counts hours, out of a day). */
    const hlResPool = (H) => [...(H.resources || []), ...(H.meters || []).filter(m => !(H.resources || []).some(r => r.id === m.key)).map(m => ({ id: m.key, label: m.name, cur: m.value, max: m.unit === 'h' ? 24 : 100, unit: m.unit === 'h' ? 'h' : '' }))];
    /** The Resources strip. o.custOpen: the Customize panel is open; o.chosen: the ids in hmsSystems.health.resources (null: unset, the first three of H.resources);
     *  o.onCust(): Customize pressed; o.onPick(ids): the chips changed the choice. */
    function hlResourcesHtml(H, o = {}) {
        const pool = hlResPool(H), own = H.resources || [];
        const shown = (o.chosen ? pool.filter(r => o.chosen.includes(r.id)) : own).slice(0, 3);
        if (!shown.length && !o.chosen) return null;
        const cards = shown.map(r => {
            const [ic, tone] = HL_RES_ICON[r.id] || ['injured', 'accent'], v = hlResValue(r);
            return h('div', { class: `rpgc-hlrc t-${tone}` }, hlIcoEl(ic, 36), h('span', { class: 'name' }, r.label), h('span', { class: 'val' }, v.cur, v.max ? h('span', { class: 'max' }, v.max) : null),
                v.sub ? h('span', { class: 'sub' }, v.sub) : null, hlSeg(r.max ? 100 * r.cur / r.max : 0, tone, r.label, v.text));
        });
        // Customize (Q3): every meter the card has, at most three on; the fourth is disabled until one is taken off
        const ids = shown.map(r => r.id);
        const cust = o.custOpen ? h('div', { class: 'rpgc-hlcust' }, h('p', null, 'Show up to three meters here.'), h('div', { class: 'rpgc-hlchips' }, ...pool.map(c => {
            const on = ids.includes(c.id);
            return h('button', { type: 'button', class: 'rpgc-check', 'data-res': c.id, 'aria-pressed': String(on), disabled: !on && ids.length >= 3 ? true : null,
                onclick: () => o.onPick && o.onPick(on ? ids.filter(x => x !== c.id) : [...ids, c.id]) }, h('span', { class: 'box', 'aria-hidden': 'true' }, hlIcoEl('check', 16)), h('span', null, c.label));
        }))) : null;
        // a name with a word over 8 letters does not fit the compact cards: the strip keeps its row layout (.long)
        const long = shown.some(r => String(r.label).split(/\s+/).some(w => w.length > 8));
        return h('section', { class: 'rpgc-hlres' }, h('h5', null, 'Resources', h('button', { type: 'button', class: 'rpgc-hlact', 'aria-expanded': String(!!o.custOpen), onclick: o.onCust }, 'Customize')),
            cust, h('div', { class: 'rpgc-hlrcs' + (long ? ' long' : '') }, ...cards));
    }

    // ── B6 Selected area ──
    /** The Selected area's picture: the drawn body cut to the part. The part and its bones are in its step's colour, what is beside it faint;
     *  a lost part is hatched. A part this body does not draw: the whole body, faint. */
    function hlZonePic(H, z, gone) {
        const F = hlFigureOf(H), steps = hlZoneSteps(H, F, gone), t = F.target(z), id = `rpgc-zp-${++hlFigN}`;
        const pix = hlBodyPix(F, id, Object.fromEntries(Object.keys(F.shapes).map(k => [k, HL_STEP_CLS[steps[k] || 0]])), gone), body = pix.behind + pix.skin + pix.front;
        const [vx, vy, vw, vh] = F.vb.split(' ').map(Number), [x0, y0, x1, y1] = t ? hlBox(F.shapes[t]) : [vx, vy, vx + vw, vy + vh], k = Math.max(x1 - x0, y1 - y0) * 1.12;
        const piece = F.pieces.find(p => p.zone === t);   // a wing or a tail put on this body: its own picture, not the body where they cross
        const part = !t ? '' : gone.has(t) ? `<g class="out" fill="url(#${id}-hatch)">${F.shapes[t]}</g>`
            : `<g clip-path="url(#${id}-cut)">${piece ? (piece.front ? pix.front : pix.behind) : body + (hlLayersOf(H).includes('bones') ? hlBonesSvg(F, id, steps, gone) : '')}</g>`;
        return hlSvgEl(`<svg class="gfig g2" viewBox="${[(x0 + x1 - k) / 2, (y0 + y1 - k) / 2, k, k].map(hlR).join(' ')}" width="58" height="58" aria-hidden="true" focusable="false"><defs>${pix.defs}`
            + `${t ? `<clipPath id="${id}-cut">${F.shapes[t]}</clipPath>` : ''}<pattern id="${id}-hatch" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)"><path class="hatch" d="M0 0V5"/></pattern></defs>`
            + `<g class="beside">${body}</g>${part}</svg>`);
    }
    // the pill word of a wound kind (W3, W4 by degree; an illness or a poison by its HUD_LEX name when the text has one)
    const HL_KIND_WORD = { cut: 'Cut', deep: 'Deep cut', bite: 'Bite', lodged: 'Embedded', fracture: 'Fracture', dislocated: 'Dislocated', sprain: 'Sprain', strain: 'Strain', bruise: 'Bruise',
        concussion: 'Concussion', internal: 'Internal', infection: 'Infection', venom: 'Venom', sick: 'Sick', necrotic: 'Necrotic', other: 'Injured' };
    function hlKindPill(a) {
        const icon = hudIconFor('wound', a);
        if (a.kind === 'sick' || a.kind === 'venom') { const lx = hudLex(a.text); if (lx) return { icon: lx[2], label: lx[1] }; }
        if (a.necrotic) return { icon, label: HL_KIND_WORD.necrotic };
        if (a.piece || a.kind === 'burn' || a.kind === 'frostbite') return { icon, label: HUD_ICONS[icon].name };
        return { icon, label: HL_KIND_WORD[a.kind] || HL_KIND_WORD.other };
    }
    const hlPill = (icon, label, tone, extra = '') => h('span', { class: `rpgc-chip rpgc-pill t-${tone || HUD_ICONS[icon].tone}${extra}` }, hlIcoEl(icon, 20, tone), label);
    /** The most urgent of a zone's wounds (as the Treat tray picks it): bleeding, then raw, then any. */
    const hlUrgent = (list) => list.find(a => a.bleed) || list.find(a => a.state === 'raw') || list[0] || null;
    /** The Selected area for zone z (state.hlZone). o.canEdit: the zone has controls to show (without it there is no Edit); o.editOpen: Edit is open; o.onEdit(): Edit pressed; o.edit: the nodes Edit shows (the zone's controls). */
    function hlSelectedHtml(H, z, o = {}) {
        if (!z) return null;
        const under = hlZonesUnder(H, z), gone = hlGoneOf(H);
        const open = (H.affl || []).filter(a => under.includes(a.zone) && a.state !== 'healed');
        const flesh = open.filter(a => a.kind !== 'amputated' || (a.piece && !a.prosthetic));   // not a limb that is gone: the step says that
        const step = gone.has(z) ? 5 : Math.max(0, ...open.map(hlStepOf)), tone = HL_STEP_CLS[step];
        const pills = step || !flesh.some(a => a.piece) ? [hlPill('step', HL_STEP_WORD[step], tone)] : [];   // a head without an eye is not "Fine"
        if (open.some(a => a.bleed)) pills.push(hlPill('bleeding', 'Bleeding', 'danger', ' pulse'));
        if (open.some(a => a.infected)) pills.push(hlPill('infected', 'Infected', 'lime'));
        const seen = new Set();
        for (const a of [...flesh].sort((x, y) => hlStepOf(y) - hlStepOf(x))) {
            const k = hlKindPill(a); if (seen.has(k.label)) continue; seen.add(k.label);
            pills.push(hlPill(k.icon, k.label));
        }
        for (const c of [...new Set(open.map(hlCareOf).filter(Boolean))]) { const icon = hudIconFor('care', c); if (icon) pills.push(hlPill(icon, HUD_ICONS[icon].name)); }
        const u = hlUrgent(flesh) || hlUrgent(open);
        return h('section', { class: `rpgc-hlsel t-${tone}` },
            h('header', null, h('span', { class: 'rpgc-hlzg' }, hlZonePic(H, z, gone)), h('span', { class: 'ttl' }, h('span', { class: 'lbl' }, 'Selected area'), h('h5', null, hlZn(z))),
                o.canEdit ? h('button', { type: 'button', class: 'rpgc-hlact', 'aria-expanded': String(!!o.editOpen), onclick: o.onEdit }, hlIcoEl('edit', 16), 'Edit') : null),
            h('div', { class: 'rpgc-hlpills' }, ...pills), u ? h('p', { class: 'rpgc-hlline' }, u.text) : null,
            o.editOpen && o.edit && o.edit.length ? h('div', { class: 'rpgc-hledit' }, ...o.edit) : null);
    }

    // ── B7 Protection ──
    const HL_PROT_GROUP = [['Head', 'No head protection'], ['Torso & arms', 'No torso or arm protection'], ['Legs & feet', 'No leg or foot protection']];
    const hlZoneGroup = (z) => /^(head|neck)$/.test(z) ? 0 : /(thigh|shin|foot)$/.test(z) ? 2 : 1;
    const HL_BOTH = { upper_arm: 'Both upper arms', forearm: 'Both forearms', hand: 'Both hands', thigh: 'Both thighs', shin: 'Both shins', foot: 'Both feet', wing: 'Both wings' };
    /** "Chest, stomach", "Left forearm", "Both shins": the item's zones in words. */
    function hlZonesWord(zones) {
        const z = [...new Set(zones)], out = [];
        for (const k of z) {
            const b = k.replace(/^[rl]_/, '');
            if (k.startsWith('l_') && z.includes('r_' + b)) continue;
            out.push(k.startsWith('r_') && z.includes('l_' + b) && HL_BOTH[b] ? HL_BOTH[b] : hlZn(k));
        }
        return out.map((w, i) => i ? w.charAt(0).toLowerCase() + w.slice(1) : w).join(', ');
    }
    /** An item's picture: the piece of armour the body wears, in its tint. id, seen: the list's, so the pictures are in the page once. */
    function hlArmourPic(P, id, slot, tone, seen) {
        const sheet = seen.size ? '' : `<defs>${hlSheet(id, 'arm', P.arm, P.armHi, P.armC)}</defs>`, [, , w, h, X, Y] = P.armC.cells[slot], k = Math.max(w, h) * 1.06;
        return hlSvgEl(`<svg class="hico armpic t-${tone}" viewBox="${[X + (w - k) / 2, Y + (h - k) / 2, k, k].map(hlR).join(' ')}" width="44" height="44" aria-hidden="true" focusable="false">${sheet}${hlCell(id, 'arm', P.armC, slot, seen)}</svg>`);
    }
    /** The Protection card: H.protection in three groups by each item's first zone; a row is its picture, "Name · Zone", the meter and the percentage (or the condition word). */
    function hlProtectionHtml(H) {
        const items = H.protection || [], P = hlLayerPix(hlFigureOf(H)) || HL_PIX.m, id = `rpgc-prot-${++hlFigN}`, seen = new Set();
        const groups = HL_PROT_GROUP.map(([title, none], g) => {
            const rows = items.filter(it => hlZoneGroup((it.zones || [])[0] || 'chest') === g).map(it => {
                const tone = HL_TINT_TONE[it.tint] || 'accent', zw = hlZonesWord(it.zones || []);
                return h('div', { class: `rpgc-hlprow t-${tone}` }, hlArmourPic(P, id, it.slot || 'cuirass', tone, seen), h('span', { class: 'nm' }, it.name, zw ? h('span', { class: 'zn' }, ` \u00B7 ${zw}`) : null),
                    it.pct != null ? [hlSeg(it.pct, tone, it.name, `${it.pct}%`), h('span', { class: 'pct' }, `${it.pct}%`)] : it.word ? h('span', { class: 'word' }, it.word) : null);
            });
            return [h('h6', null, title), rows.length ? rows : h('p', { class: 'none' }, none)];
        });
        return h('section', { class: 'rpgc-hlprot' }, h('h5', null, hlIcoEl('shield', 24), 'Protection'), groups, h('p', { class: 'foot' }, 'Ordinary clothing is not listed'));
    }

    // ── B8 Injury severity (the key), a closed fold ──
    function hlSeverityKeyHtml(open, onToggle) {
        const steps = [...HL_STEP_CLS.map(c => h('span', { class: `sw s-${c}`, 'aria-hidden': 'true' })), h('span', { class: 'bar', 'aria-hidden': 'true' }), ...HL_STEP_WORD.map(w => h('span', { class: 'w' }, w))];
        const care = ['clean', 'splint', 'tourniquet', 'stitched', 'cauterized'].map(c => hlPill(c, HUD_ICONS[c].name));
        const det = h('details', { class: 'rpgc-subdet rpgc-hlkey', open: open ? true : null }, h('summary', null, 'Injury severity'), h('div', { class: 'rpgc-hlsteps' }, ...steps),
            h('div', { class: 'rpgc-hlpills' }, hlPill('bleeding', 'Bleeding', 'danger', ' pulse'), hlPill('infected', 'Infected', 'lime')), h('div', { class: 'rpgc-hlpills' }, ...care));
        det.addEventListener('toggle', () => onToggle && onToggle(det.open));
        return det;
    }

    // ── the wound list (B1 item 3): the dot is the wound's icon ──
    const hlWoundIcon = (a) => a.bleed && a.state === 'raw' && a.kind !== 'fracture' ? hudIconFor('bleed', a.bleed) : hudIconFor('wound', a);

    function renderHealthSettings() {
        const s = S();
        if (!s.hmsSystems) s.hmsSystems = {};
        const C = () => (s.hmsSystems.health = isObj(s.hmsSystems.health) ? s.hmsSystems.health : {});
        const DEP = { light: { locks: true, hygiene: false, blood: false, sleep: false, stamina: false, food: false, stress: false, strain: false, sanity: false, temp: false, sickness: false }, medium: { locks: true, hygiene: true, blood: true, sleep: true, stamina: false, food: true, stress: false, strain: false, sanity: true, temp: true, sickness: true }, heavy: { locks: true, hygiene: true, blood: true, sleep: true, stamina: true, food: true, stress: true, strain: true, sanity: true, temp: true, sickness: true } };
        DEP.none = Object.fromEntries(Object.keys(DEP.light).map(k => [k, false])); DEP.custom = { ...DEP.medium };
        const dep = DEP[C().depth] ? C().depth : 'medium';
        const sw = (k) => typeof C()[k] === 'boolean' ? C()[k] : DEP[dep][k];
        // changing one part moves the dial to Custom, keeping every other part as it was
        const tog = (label, key, note) => toggle(label, () => sw(key), v => { const c = C(); if (c.depth !== 'custom') { for (const k of Object.keys(DEP.light)) c[k] = sw(k); c.depth = 'custom'; } c[key] = v; render(); }, note);
        const on = C().enabled !== false;
        return section('s-health', 'Body & health', state.open, on ? dep : 'off',
            h('p', { class: 'rpgc-note' }, 'A body, not a health bar. Where the bot keeps wounds on its HUD (Re:Zero, Mushoku Tensei) this only reads them. Where it does not (Classroom of the Elite, Harry Potter, SCP, classic chats) the extension keeps the body from the story and the HUD clock.'),
            toggle('Body & health', () => on, v => { C().enabled = v; }, 'The Body & health card on the You page, and the locks the story is told.'),
            selectRow('How much it tracks', dep, HL_DEPTH_WORDS, v => { const c = C(); if (v === 'custom') { for (const k of Object.keys(DEP.light)) c[k] = sw(k); } else for (const k of Object.keys(DEP.light)) delete c[k]; c.depth = v; saveSettings(); render(); }),
            tog('Locks from broken bones', 'locks', 'A broken or missing limb stops what it would stop: two broken legs, no jumping. Pills and adrenaline never lift these.'),
            tog('Dressings and fresh wounds', 'hygiene', 'A dressing goes dirty after a day (half a day while bleeding or running hard); a dirty one can fester. A wound that bled hard tears open if you sprint in the first half hour.'),
            tog('Blood', 'blood', 'Open wounds drain blood by the HUD clock; it comes back slowly when the bleeding stops.'),
            tog('Sleep', 'sleep', 'Hours awake. After a day you slow down; after a day and a half, microsleeps and things at the edge of sight.'),
            tog('Water and food', 'food', 'Thirst and hunger by the clock. Thirst blurs sight and shakes the hands.'),
            tog('Arm and leg stamina', 'stamina', 'Sprinting tires the legs; climbing and fighting tire the arms. A hurt limb tires sooner.'),
            tog('Delayed strain', 'strain', 'Hard work aches the next day, in the limbs that did it.'),
            tog('Stress', 'stress', 'Frights raise it, calm lowers it. High stress hears and sees things that are not there.'),
            tog('Cold and heat', 'temp', 'From the HUD’s Weather line (°C or °F) and where you are: out in the cold and wet you shiver, then hypothermia, then frostbite; heat doubles thirst, then heatstroke. Indoors takes the edge off. The dead, spirits and fire or ice races keep to their own side. No tokens in normal weather.'),
            tog('Sickness, poison and withdrawal', 'sickness', 'A cold or fever (coughing gives away hiding), food poisoning, venom that slowly takes breath and waking until an antidote, and the crash after painkillers most days.'),
            tog('Sanity', 'sanity', 'Sane, shaken, fraying, breaking, insane: from the sanity the story already reports with your own state, the HUD\u2019s Sanity line, or its conditions (Despair, Trauma, Madness). Low sanity is told to the story.'),
            toggle('Use the Race card', () => C().race !== false, v => { C().race = v; }, 'An undead does not bleed, tire or feel pain; a slime has no bones; a winged race can break a wing. The body follows the form you are in (a dragon in human form walks on two legs).'),
            toggle('Ask the model about your shape', () => C().shape !== false, v => { C().shape = v; }, 'Only for a race that can hide parts (an Oni\u2019s horn, a succubus\u2019s wings) or change form, and only when the HUD does not already say it. About 40 tokens.'),
            selectRow('Body chart', ['male', 'female'].includes(C().figure) ? C().figure : 'auto', [['auto', 'From the HUD’s Gender or Sex line'], ['male', 'Male'], ['female', 'Female']], v => { C().figure = v; saveSettings(); }),
            toggle('Show the main arteries on the chart', () => C().arteries !== false, v => { C().arteries = v; }, 'Neck, shoulders, arms, thighs and knees. An opened artery is drawn red and pulses, and the death clock runs: a tourniquet stops a limb’s, never one in the neck, chest or groin.'),
            toggle('Vitality: how alive you are', () => C().vital !== false, v => { C().vital = v; }, 'One word (hurt, badly hurt, critical, dying) and how long the blood lasts. Told to the story only when it is badly hurt or worse.'),
            selectRow('Units', C().units === 'imperial' ? 'imperial' : 'metric', [['metric', 'Metric (cm, kg)'], ['imperial', 'Imperial (ft and in, lb)']], v => { C().units = v; saveSettings(); }),
            toggle('Tell the story your measurements', () => C().tellSize === true, v => { C().tellSize = v; }, 'Off: your height, weight and measurements are only shown on the card. On: one short line before each reply (about 15 tokens), also while you are fine.'),
            toggle('Tell the story', () => C().tell !== false, v => { C().tell = v; }, 'Before each reply, a few lines: what the body can still do, the locks, what hurts. Nothing when you are fine.'),
            toggle('Ask the model for the body note', () => C().ask !== false, v => { C().ask = v; }, 'Only where the bot keeps no wounds: the body part and bleed of each injury, and one short note of what changed (ate, drank, slept, ran, took a pill).'),
            selectRow('HP', ['grounded', 'always', 'never'].includes(C().hideHp) ? C().hideHp : 'grounded', [['grounded', 'Only in worlds with hit points'], ['never', 'Always show HP'], ['always', 'Never show HP']], v => { C().hideHp = v; saveSettings(); }),
            h('p', { class: 'rpgc-note' }, 'Worlds with hit points: Overlord, Skyrim, Dark Souls, Undertale and D&D games. In the others the Body & health card is your health.'),
            h('p', { class: 'rpgc-note' }, 'Cost: nothing while you are fine. Hurt, about 60–150 tokens before a reply. Where the extension keeps the body, about 90 tokens of request and 10–40 written back. HMS Reporter has a Body slot ({{rpgc_health}}); then the extension adds no message of its own.'));
    }

    // powers by family (How to Build a Magic System V2.5): each HUD line with the lore entries it loads.
    const POWER_ORDER = ['staged', 'gift', 'affliction', 'meter', 'grade', 'plea'];
    const POWER_HUB = { staged: 'How staged powers work', gift: 'How gifts work', affliction: 'How curses work', meter: 'How the meters work', grade: 'How grades work', plea: 'How pleas work' };
    const niceLabel = (t) => { const s = String(t || '').toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); };
    function powerEntry(e, own) {
        const same = !e.name || (own && String(e.name).toLowerCase() === String(own).toLowerCase());
        return h('div', { class: 'rpgc-pentry' },
            h('div', { class: 'rpgc-wrow' }, same ? null : h('b', null, e.name),
                e.hardness === 'Veiled' ? h('span', { class: 'rpgc-chip', title: 'The book hides the rest until the story reveals it' }, 'Veiled — only what is seen') : null,
                e.hardness === 'Soft' ? h('span', { class: 'rpgc-chip', title: 'The book keeps the rules loose on purpose' }, 'Soft — nature and signs') : null),
            e.summary ? h('p', { class: 'rpgc-note' }, e.summary) : null,
            e.fields && e.fields.length ? h('dl', { class: 'rpgc-pfields' }, ...e.fields.flatMap(([k, v]) => [h('dt', null, niceLabel(k)), h('dd', null, v)])) : null);
    }
    function renderPowers(P, m) {
        const shown = P.items.filter(x => x.family !== 'grade' || x.entries.length);
        const out = [h('h4', null, `Powers (${shown.length})`)];
        const barred = new Set((m.meters || []).map(v => String(v.label).toLowerCase()));
        // a grade with no lore says nothing the chips above do not; it shows once the book explains it
        for (const fam of POWER_ORDER) for (const it of P.items.filter(x => x.family === fam && (fam !== 'grade' || x.entries.length))) {
            const st = it.state || null;
            const kind = fam === 'gift' ? niceLabel(it.label).replace(/^Divine protection$/, 'Divine Protection') : fam === 'staged' ? niceLabel(it.label) : fam === 'grade' ? 'Grade' : it.kind;
            const stCls = !st ? '' : /awakened|answered/i.test(st) ? ' ok' : /dormant|waiting/i.test(st) ? ' hot' : '';
            const det = h('details', { class: 'rpgc-power fam-' + fam },
                h('summary', null, h('span', { class: 'rpgc-chip kind' + (fam === 'affliction' ? ' hot' : '') }, kind), h('b', null, it.name),
                    st ? h('span', { class: 'rpgc-chip' + stCls }, st) : null, it.stage ? h('span', { class: 'rpgc-chip' }, it.stage) : null,
                    h('span', { class: 'rpgc-pcount' }, it.entries.length ? `${it.entries.length} lore` : 'no lore')),
                fam === 'meter' && it.pct !== undefined && !barred.has(String(it.label).toLowerCase()) ? levelBar(it.pct, it.pct >= 75 ? 'critical' : it.pct >= 50 ? 'low' : 'ok') : null,
                it.power ? h('p', { class: 'rpgc-note' }, `Awakening into: ${it.power}`) : null,
                ...it.entries.map(e => powerEntry(e, it.name)),
                !it.entries.length ? h('p', { class: 'rpgc-note' }, P.lore ? 'No lorebook entry is keyed to this line yet. The story still uses it as written.' : 'No lorebook seen in this chat yet. It shows once the bot’s books load.') : null);
            const key = 'power-' + fam + '-' + it.name;
            det.open = state.open[key] === true;
            det.addEventListener('toggle', () => { state.open[key] = det.open; });
            out.push(det);
        }
        const hubs = POWER_ORDER.filter(f => P.hubs && P.hubs[f]);
        if (hubs.length) out.push(simSubdet('powers-hubs', `The rules behind them (${hubs.length})`, ...hubs.map(f => h('div', { class: 'rpgc-pentry' }, h('h5', null, POWER_HUB[f]), powerEntry(P.hubs[f], null)))));
        out.push(h('p', { class: 'rpgc-note' }, 'Read from the HUD lines and the lorebook entries those lines load. A Veiled power shows only what is seen until the story reveals it.'));
        return h('div', { class: 'rpgc-abil rpgc-powers' }, ...out);
    }

    // the race card: the race line, the race book's entry, and a sketch of the body drawn from its words.
    const RACE_ROWS = ['Classification', 'Average Lifespan', 'LIFESPAN / AGE', 'Default Habitat', 'Power / Mana Source', 'Physical Build', 'Racial Identifiers', 'Default Resting State', 'Signature Tell', 'Social Structure', 'Core Instincts / Drives'];
    const RACE_ROW_WORD = { 'LIFESPAN / AGE': 'Lifespan and age', 'Power / Mana Source': 'Power source', 'Core Instincts / Drives': 'Drives' };
    // ── the race sketch: pure string builders (tests/regress/UI-3 reads this block). Every part the legend lists is drawn on every body plan (UI-3);
    // each drawn part carries data-part="<name>". The parts are drawn in the person's coordinates (head centre 100,52, radius 18; shoulders about 100,92);
    // a plan that is not built like a person places them on its own head, torso and rump (RACE_ANCHOR).
    const raceLook = (hidden, part) => `class="${hidden ? 'hid' : 'sh'}" data-part="${part}"`;
    const raceMirror = (inner) => `${inner}<g transform="translate(200,0) scale(-1,1)">${inner}</g>`;
    const RACE_WING = { feather: '<path d="M84 88C55 60 25 55 8 70C20 80 15 90 22 98C32 100 30 112 40 116C50 114 55 122 64 124C70 112 78 104 84 100Z"/>',
        bat: '<path d="M84 86C50 50 20 60 10 100C25 95 30 105 35 115C45 105 55 110 60 120C65 108 75 100 84 100Z"/>',
        insect: '<path class="gauze" d="M84 90C70 60 40 46 22 56C12 66 30 84 84 96Z"/><path class="gauze" d="M84 100C60 104 38 120 36 136C40 146 64 130 84 106Z"/>' };
    function raceWingsPart(t) {
        if (!t.wings) return '';
        const one = RACE_WING[t.wings] || RACE_WING.bat;
        const extra = t.wingPairs >= 2 ? `<g transform="translate(18,-30) scale(0.78)">${one}</g>` + (t.wingPairs >= 3 ? `<g transform="translate(20,62) scale(0.7)">${one}</g>` : '') : '';
        return `<g ${raceLook(t.wingsHidden, 'wings')}>${raceMirror(extra + one)}</g>`;
    }
    function raceTailPart(t) {
        if (!t.tail) return '';
        const FOX = '<path d="M110 140C140 136 168 160 166 196C164 214 150 222 140 214C152 200 146 174 112 150Z"/>';
        const n = t.tail === 'fox' ? Math.max(1, Math.min(9, t.tails || 1)) : 1;
        // several tails fan out on both sides behind the body, the middle one longest
        const fox = n === 1 ? FOX : Array.from({ length: n }, (_, j) => {
            const left = j % 2 === 1, idx = Math.floor(j / 2), per = Math.ceil(n / 2);
            const ang = -62 + idx * (per > 1 ? 70 / (per - 1) : 0);
            return `<g transform="${left ? 'translate(200,0) scale(-1,1) ' : ''}rotate(${ang.toFixed(1)} 104 146)">${FOX}</g>`;
        }).join('');
        return `<g ${raceLook(t.tailHidden, 'tail')}>${t.tail === 'spade'
            ? '<path class="line" d="M110 138C142 156 152 186 136 202"/><path d="M136 198L126 210L136 222L146 210Z"/>'
            : t.tail === 'reptile' ? '<path d="M112 136C140 150 160 190 168 228C150 195 130 160 108 146Z"/>'
            : t.tail === 'fox' ? fox
            : t.tail === 'stinger' ? '<path class="line" d="M110 140C138 150 156 130 160 100C162 84 152 74 144 78"/><path d="M144 78L132 70L140 84Z"/><path class="tex" d="M124 146l4 6M138 140l5 5M150 128l6 3M157 112l6 1"/>'
            : '<path d="M112 138C150 140 165 175 150 205C160 180 140 160 112 146Z"/>'}</g>`;
    }
    /** The parts on the head, as [part, svg] pairs in the order they are drawn. */
    function raceHeadParts(t) {
        const L = raceLook, M = raceMirror, out = [];
        if (t.ears) out.push(['ears', `<g ${L(t.earsHidden, 'ears')}>${M(t.ears === 'pointed' ? '<path d="M84 49L64 38L84 59Z"/>'
            : t.ears === 'rabbit' ? '<ellipse cx="91" cy="20" rx="5" ry="16" transform="rotate(-12 91 20)"/>'
            : t.ears === 'round' ? '<circle cx="86" cy="37" r="6"/>' : '<path d="M86 40L83 21L97 35Z"/>')}</g>`]);
        if (t.horns && t.dragon && !t.hornsBroken) out.push(['horns', `<g ${L(t.hornsHidden, 'horns')}>${M('<path d="M90 38C80 30 74 18 80 2C72 10 70 26 76 36C79 41 83 44 87 46Z"/><path d="M83 54L66 47L72 53L64 58L83 60Z"/>')}</g>`]);
        else if (t.horns) out.push(['horns', `<g ${L(t.hornsHidden, 'horns')}>${t.hornsBroken
            ? (t.horns === 1 ? '<path d="M96 36L97 28L100 31L102 27L104 36Z"/>' : M('<path d="M88 40L85 32L89 33L90 29L94 36Z"/>'))
            : t.hornKind === 'antler' ? M('<path class="line" d="M90 38C84 26 78 16 70 6M82 24L70 22M77 15L80 4M74 10L64 12"/>')
            : t.hornKind === 'ram' ? M('<path d="M90 40C78 34 68 38 66 48C64 58 74 64 80 58C84 54 80 48 76 50C74 46 80 42 86 46Z"/>')
            : (t.horns === 1 ? '<path d="M95 36C97 22 99 15 100 6C101 15 103 22 105 36Z"/>' : M('<path d="M88 40C80 26 78 18 84 9C86 20 90 28 95 36Z"/>'))}</g>`]);
        if (t.antennae) out.push(['antennae', `<g class="sh" data-part="antennae">${M('<path class="line" d="M94 36C90 22 84 14 76 10"/><circle cx="75" cy="9" r="2.6"/>')}</g>`]);
        if (t.fins) out.push(['fins', `<g class="sh" data-part="fins">${M('<path d="M83 48L70 42L74 50L68 54L83 56Z"/><path d="M70 112L58 108L64 118L60 126L68 124Z"/>')}</g>`]);
        if (t.gills) out.push(['gills', '<path class="mark" data-part="gills" d="M94 69l3 2M94 73l3 2M106 69l-3 2M106 73l-3 2"/>']);
        if (t.tusks) out.push(['tusks', '<path class="sh" data-part="tusks" d="M94 62l-1-6 3 5zM106 62l1-6-3 5z"/>']);
        if (t.halo) out.push(['halo', '<ellipse class="halo" data-part="halo" cx="100" cy="27" rx="17" ry="4.5"/>']);
        if (t.eye) out.push(['eye', '<ellipse class="mark" data-part="eye" cx="100" cy="45" rx="4" ry="2.4"/>']);
        if (t.fangs) out.push(['fangs', '<path class="mark" data-part="fangs" d="M95 60l2 4.5 2-4.5zM101 60l2 4.5 2-4.5z"/>']);
        return out;
    }
    const raceSpikes = (x0, x1, y) => { let d = ''; for (let x = x0; x < x1; x += 12) d += `M${x} ${y + 4}L${x + 5} ${y - 9}L${x + 10} ${y + 4}`; return `<path class="mark" data-part="spikes" d="${d}"/>`; };
    const RACE_BONE_EYES = '<circle cx="93" cy="50" r="3.6"/><circle cx="107" cy="50" r="3.6"/>';
    const RACE_BONE_RIBS = '<path d="M100 82V138M86 94H114M85 104H115M85 114H115M86 124H114"/>';
    const RACE_SCALES = '<path d="M64 118a3 3 0 0 0 6 0M66 126a3 3 0 0 0 6 0M130 118a3 3 0 0 0 6 0M128 126a3 3 0 0 0 6 0M86 180a3 3 0 0 0 6 0M108 190a3 3 0 0 0 6 0"/>';
    const RACE_FUR = '<path d="M66 112l-4 2M64 122l-4 2M134 112l4 2M136 122l4 2M86 172l-4 2M114 172l4 2"/>';
    const RACE_ARMS2 = '<path class="limb" data-part="arms" d="M82 104Q66 124 58 152"/><path class="limb" data-part="arms" d="M118 104Q134 124 142 152"/>';
    const RACE_ARMS4 = '<path class="limb" data-part="arms" d="M83 120Q70 138 66 162"/><path class="limb" data-part="arms" d="M117 120Q130 138 134 162"/>';
    // where a body plan that is not built like a person carries what a person carries: head [x, y, radius], torso [x, y, scale], the tail's root [x, y, side], the spine [x0, x1, y]
    const RACE_ANCHOR = {
        dragon: { head: [174, 82, 13], torso: [100, 150, 0.8], rump: [52, 160, -1], spine: [64, 136, 138] },
        beast: { head: [172, 130, 12], torso: [96, 150, 0.8], rump: [44, 152, -1], spine: [56, 134, 138] },
        serpent: { head: [150, 96, 12], torso: [110, 140, 0.8], rump: [14, 230, -1], spine: [90, 130, 128] },
        naga: { head: [100, 40, 17], torso: [100, 96, 0.9], rump: [172, 214, 1], spine: [82, 122, 130] },
        centaur: { head: [145, 74, 14], torso: [143, 123, 0.85], rump: [48, 152, -1], spine: [60, 128, 138] },
        insect: { head: [150, 156, 10], torso: [100, 160, 0.7], rump: [48, 168, -1], spine: [48, 108, 148] },
        spirit: { head: [100, 60, 18], torso: [100, 112, 1], rump: [100, 150, 1], spine: [84, 116, 76] }
    };
    // bodies not built like a person: a dragon, a beast, a serpent (one head or many), a lamia, a centaur, an insect, a spirit
    function racePlanSvg(t) {
        const look = raceLook;
        const tailOf = (d, cls = 'body') => `<g class="${t.tailHidden ? 'hid' : cls}" data-part="tail"><path d="${d}"/></g>`;
        const P = [];
        const legs = (xs, top, foot = 236) => xs.map(([x0, x1]) => `<path class="limb" d="M${x0} ${top}L${x1} ${foot}"/>`).join('');
        const spikes = raceSpikes;
        if (t.plan === 'dragon') {
            P.push(`<g ${look(t.wingsHidden, 'wings')}><path d="M92 142C78 92 56 62 22 40C38 70 32 92 44 112C56 102 66 112 72 128Z"/><path d="M112 140C114 90 126 60 150 30C146 60 152 86 142 110C134 104 126 116 122 130Z"/></g>`);
            P.push('<g class="body"><ellipse cx="100" cy="162" rx="50" ry="25"/></g>' + tailOf('M52 160C24 172 14 196 8 222C28 204 42 190 60 178Z'));
            P.push('<path class="limb" style="stroke-width:13" d="M136 150Q158 116 164 84"/>');
            P.push('<path class="body" d="M156 72L192 78L188 90L160 92Z"/>');
            P.push(`<g ${look(t.hornsHidden, 'horns')}><path d="M164 74L156 52L172 72Z"/><path d="M174 74L172 54L182 74Z"/></g>`);
            P.push(legs([[130, 178], [144, 176], [66, 180], [80, 182]].map(([x, y]) => [x, x + (x > 100 ? 4 : -4)]), 178));
            if (t.spikes) P.push(spikes(64, 136, 138));
        } else if (t.plan === 'beast') {
            P.push('<g class="body"><ellipse cx="96" cy="160" rx="54" ry="23"/><path d="M134 150Q150 128 164 120L186 124Q192 132 182 138L162 140Q152 150 146 160Z"/></g>');
            if (t.ears !== false) P.push(`<g ${look(t.earsHidden, 'ears')}><path d="M160 122L164 104L172 122Z"/></g>`);
            if (t.horns) P.push(`<g ${look(t.hornsHidden, 'horns')}><path d="M174 124L178 104L182 124Z"/></g>`);
            P.push(legs([[128, 130], [140, 144], [58, 54], [72, 70]], 172));
            P.push(t.tail === 'reptile' ? tailOf('M44 156C20 160 10 176 4 196C22 184 34 176 48 168Z') : tailOf('M44 152C26 146 16 132 14 114C24 126 36 136 48 142Z', 'sh'));
            if (t.spikes) P.push(spikes(56, 134, 138));
            if (t.wings) P.push(`<g ${look(t.wingsHidden, 'wings')}><path d="M96 140C84 104 64 84 40 70C50 92 48 108 58 124Z"/></g>`);
        } else if (t.plan === 'serpent') {
            P.push('<path class="limb" data-part="tail" style="stroke-width:20" d="M14 232C56 250 96 214 76 182C56 150 96 120 124 138C146 152 156 132 150 108"/>');   // a serpent's body is its tail
            const n = Math.max(1, Math.min(9, t.heads || 1));
            for (let i = 0; i < n; i++) {
                const a = n === 1 ? 0 : (-0.9 + (1.8 * i) / (n - 1)), x = 150 + Math.sin(a) * 34, y = 100 - Math.cos(a) * 30;
                if (n > 1) P.push(`<path class="limb" style="stroke-width:7" d="M150 112Q${150 + Math.sin(a) * 16} ${104 - Math.cos(a) * 14} ${x.toFixed(1)} ${y.toFixed(1)}"/>`);
                P.push(`<ellipse class="body" cx="${x.toFixed(1)}" cy="${(y - 4).toFixed(1)}" rx="${n > 1 ? 7 : 12}" ry="${n > 1 ? 5 : 8}"/>`);
            }
            if (t.wings) P.push(`<g ${look(t.wingsHidden, 'wings')}><path d="M92 150C78 112 60 96 36 86C48 108 46 122 56 136Z"/><path d="M108 140C118 104 136 86 162 78C154 100 158 116 146 130Z"/></g>`);
        } else if (t.plan === 'naga') {
            P.push('<g class="body"><circle cx="100" cy="40" r="17"/><rect x="94" y="54" width="12" height="10" rx="3"/><path d="M78 64Q100 57 122 64L118 126Q100 132 82 126Z"/>'
                + '<path class="limb" d="M80 68Q66 96 62 124"/><path class="limb" d="M120 68Q134 96 138 124"/></g>');
            P.push('<path class="limb" data-part="tail" style="stroke-width:24" d="M100 128C100 176 58 196 66 226C80 246 146 242 172 218C184 206 176 196 166 204"/>');   // the serpent half is the tail
        } else if (t.plan === 'centaur') {
            P.push('<g class="body"><ellipse cx="96" cy="160" rx="50" ry="22"/></g>' + tailOf('M48 152C30 150 20 168 18 186C30 174 40 168 52 166Z'));
            P.push(legs([[124, 128], [136, 140], [62, 58], [76, 74]], 172));
            P.push('<g class="body"><path d="M126 150L130 96Q146 90 160 96L156 150Z"/><circle cx="145" cy="74" r="14"/></g><path class="limb" d="M130 100Q118 120 116 140"/><path class="limb" d="M158 100Q170 120 172 140"/>');
            if (t.ears === 'pointed') P.push(`<g ${look(t.earsHidden, 'ears')}><path d="M132 72L120 64L132 80Z"/></g>`);
        } else if (t.plan === 'insect') {
            P.push('<g class="body"><ellipse cx="78" cy="168" rx="34" ry="20"/><ellipse cx="124" cy="164" rx="16" ry="12"/><circle cx="150" cy="156" r="10"/></g>');
            P.push(legs([[114, 92], [124, 120], [134, 152], [116, 104], [126, 140], [134, 170]].map(([x0, x1], i) => [x0, x1]), 172, 214));
            P.push('<path class="limb" data-part="antennae" style="stroke-width:2" d="M154 148Q164 128 176 124M150 148Q156 126 162 118"/>');
            if (t.wings) P.push(`<g ${look(t.wingsHidden, 'wings')}><path d="M110 152C96 118 74 104 52 104C64 124 80 140 104 156Z"/></g>`);
        } else if (t.plan === 'spirit') {
            P.push('<g class="hid"><circle cx="100" cy="60" r="18"/><path d="M80 82Q100 74 120 82L116 140Q100 150 84 140Z"/><path d="M84 140C82 172 98 190 92 214C110 196 112 170 116 140Z"/></g>');
            P.push('<g class="hid"><path style="fill:none;opacity:.7" d="M58 120c6-10 14-10 20 0M126 100c6-10 14-10 20 0M70 190c6-10 14-10 20 0"/></g>');   // drifting light, in the spirit's own colour
        }
        // UI-3: whatever the plan did not draw itself is drawn on its own head, torso and rump, so every part the legend lists is on the sketch
        const A = RACE_ANCHOR[t.plan];
        if (A) {
            const have = new Set([...P.join('').matchAll(/data-part="(\w+)"/g)].map(m => m[1]));
            const [hx, hy, hr] = A.head, [tx, ty, ts] = A.torso, [rx, ry, rd] = A.rump;
            const onHead = (inner) => `<g transform="translate(${hx},${hy}) scale(${(hr / 18).toFixed(3)}) translate(-100,-52)">${inner}</g>`;
            const onTorso = (inner) => `<g transform="translate(${tx},${ty}) scale(${ts}) translate(-100,-110)">${inner}</g>`;
            for (const [part, svg] of raceHeadParts(t)) if (!have.has(part)) P.push(onHead(svg));
            if (!have.has('wings') && t.wings) P.push(onTorso(raceWingsPart(t)));
            if (!have.has('tail') && t.tail) P.push(`<g transform="translate(${rx},${ry}) scale(${rd * 0.6},0.6) translate(-108,-138)">${raceTailPart(t)}</g>`);
            if ((t.arms === 4 || t.arms === 6) && !have.has('arms')) P.push(onTorso(`<g class="body">${RACE_ARMS2}${t.arms === 6 ? RACE_ARMS4 : ''}</g>`));
            if (t.spikes && !have.has('spikes')) P.push(spikes(...A.spine));
            if (t.undead) P.push(onHead(`<g class="bone" data-part="undead">${RACE_BONE_EYES}</g>`) + onTorso(`<g class="bone">${RACE_BONE_RIBS}</g>`));
            if (t.scales) P.push(onTorso(`<g class="tex" data-part="scales">${RACE_SCALES}</g>`));
            if (t.fur) P.push(onTorso(`<g class="tex" data-part="fur">${RACE_FUR}</g>`));
        }
        return P.join('');
    }
    function raceSvg(t) {
        if (t.plan && t.plan !== 'humanoid' && t.plan !== 'slime') {
            const size = t.size || 1, k = size > 1 ? 1 : Math.max(0.45, size), gk = size > 1 ? Math.max(0.16, 1 / size) : 1;
            const W = 250;
            const ghost = `<g transform="translate(${W - 34},240) scale(${(gk * 0.94).toFixed(3)}) translate(-100,-240)"><g class="ghost"><circle cx="100" cy="52" r="18"/><path d="M78 78Q100 71 122 78L118 140Q100 147 82 140Z"/><path class="limb" d="M80 82Q66 110 62 140"/><path class="limb" d="M120 82Q134 110 138 140"/><path class="limb leg" d="M91 142L87 232"/><path class="limb leg" d="M109 142L113 232"/></g></g><text x="${W - 34}" y="250" class="cap">human</text>`;
            return `<svg viewBox="0 0 ${W} 254" role="img" aria-label="A sketch of the race's body"><g transform="translate(96,240) scale(${k.toFixed(3)}) translate(-100,-240)">${racePlanSvg(t)}</g>${ghost}</svg>`;
        }
        const size = t.size || 1, ghost = size !== 1;
        const k = size > 1 ? 1 : size, gk = size > 1 ? 1 / size : 1;
        const W = ghost ? 250 : 200;
        const look = raceLook, mirror = raceMirror;
        const body = (cls) => t.slime && cls === 'body'
            ? '<g class="slime"><path d="M24 236C20 186 52 140 100 138C148 140 180 186 176 236C140 244 60 244 24 236Z"/>'
              + '<path class="shade" d="M44 232C40 206 62 190 88 196C106 182 140 186 152 206C166 214 160 232 150 234C112 240 72 240 44 232Z"/>'
              + '<ellipse class="core" cx="104" cy="214" rx="12" ry="9"/>'
              + '<ellipse class="gloss" cx="66" cy="166" rx="16" ry="8" transform="rotate(-28 66 166)"/><circle class="gloss" cx="46" cy="190" r="3.6"/></g>'
            : `<g class="${cls}${t.gel && cls === 'body' ? ' gel' : ''}"><circle cx="100" cy="52" r="18"/><rect x="94" y="66" width="12" height="12" rx="3"/><path d="M78 78Q100 71 122 78L118 140Q100 147 82 140Z"/>`
              + `<path class="limb" d="M80 82Q66 110 62 140"/><path class="limb" d="M120 82Q134 110 138 140"/>`
              + ((t.arms === 4 || t.arms === 6) && cls === 'body' ? RACE_ARMS2 : '')
              + (t.arms === 6 && cls === 'body' ? RACE_ARMS4 : '')
              + `<path class="limb leg" d="M91 142L87 232"/><path class="limb leg" d="M109 142L113 232"/></g>`;
        const parts = [];
        // a dragon (in any form) after the owner's dragon-girl sheets: big clawed wings, horns swept back, a spined tail to the floor
        if (t.dragon) {
            if (t.wings) parts.push(`<g ${look(t.wingsHidden, 'wings')}>${mirror('<path d="M84 88C70 66 50 44 32 30L24 18L35 25C24 50 14 82 4 124C14 116 22 120 26 132C32 120 42 122 48 136C54 122 64 118 70 128C74 114 78 104 84 100Z"/><path class="line" d="M33 27L26 128M33 27L47 132M33 27L69 124"/>')}</g>`);
            if (t.tail) parts.push(`<g ${look(t.tailHidden, 'tail')}><path d="M106 134C110 166 116 196 116 220C116 236 122 244 134 244C146 244 154 238 158 230L168 226L162 236L172 240L160 244C150 254 130 256 120 250C106 242 104 230 104 216C104 192 92 164 92 138Z"/><path d="M112 180l8-4-3 8zM114 198l8-3-4 8zM116 216l8-2-5 7z"/></g>`);
            t = { ...t, wings: null, tail: null };
        }
        const wings = raceWingsPart(t);
        if (wings) parts.push(wings);
        const tail = raceTailPart(t);
        if (tail) parts.push(tail);
        parts.push(body('body'));
        for (const [, svg] of raceHeadParts(t)) parts.push(svg);
        if (t.spikes) parts.push(raceSpikes(78, 122, 80));
        if (t.slime && (t.arms === 4 || t.arms === 6)) parts.push(`<g class="body">${RACE_ARMS2}${t.arms === 6 ? RACE_ARMS4 : ''}</g>`);
        if (t.undead) parts.push(`<g class="bone" data-part="undead">${RACE_BONE_EYES}${RACE_BONE_RIBS}</g>`);
        if (t.scales) parts.push(`<g class="tex" data-part="scales">${RACE_SCALES}</g>`);
        if (t.fur) parts.push(`<g class="tex" data-part="fur">${RACE_FUR}</g>`);
        const ghostG = ghost ? `<g transform="translate(${W - 50},240) scale(${gk * 0.94}) translate(-100,-240)">${body('ghost')}</g><text x="${W - 50}" y="248" class="cap">human</text>` : '';
        const kx = size < 1 ? k * 1.22 : k;          // a short race is broad, not just small
        return `<svg viewBox="0 0 ${W} 252" role="img" aria-label="A sketch of the race's body"><g transform="translate(${ghost ? 90 : 100},240) scale(${kx},${k}) translate(-100,-240)">${parts.join('')}</g>${ghostG}</svg>`;
    }
    function raceLegend(t, nw = null, r = null) {
        const rows = [];
        const canHide = (p) => !!(nw && (nw.hideable.includes(p) || (nw.form !== 'own' && nw.parts.includes(p))));
        const add = (name, hidden, what, part = null) => rows.push(h('li', { class: hidden ? 'hid' : null }, h('b', null, name), what ? ` — ${what}` : '',
            hidden ? h('span', { class: 'rpgc-chip' }, 'hidden until shown') : part && canHide(part) ? h('span', { class: 'rpgc-chip ok' }, 'out now') : null));
        if (t.horns) add(t.hornKind === 'antler' ? 'Antlers' : t.horns === 1 ? 'A horn' : 'Horns', t.hornsHidden, t.hornsBroken ? 'broken' : t.hornKind === 'ram' ? 'curled, like a ram\u2019s' : t.hornKind === 'antler' ? 'branched' : t.horns === 1 ? 'one' : 'two', 'horns');
        if (t.wings) add('Wings', t.wingsHidden, (t.wings === 'feather' ? 'feathered' : t.wings === 'insect' ? 'thin, like an insect\u2019s' : 'leathery') + (t.wingPairs ? `, ${t.wingPairs} pairs` : ''), 'wings');
        if (t.tail) add(t.tail === 'fox' && t.tails > 1 ? `${t.tails} tails` : 'Tail', t.tailHidden, { spade: 'thin, spade tip', reptile: 'thick, scaled', fur: 'furred', fox: 'big and bushy, a fox\u2019s', stinger: 'segmented, with a stinger' }[t.tail], 'tail');
        if (t.fins) add('Fins', false, 'on the head and the forearms'); if (t.gills) add('Gills', false, 'breathes under water'); if (t.antennae) add('Antennae', false); if (t.tusks) add('Tusks', false);
        if (t.ears) add('Ears', !!t.earsHidden, { pointed: 'long and pointed', animal: 'animal ears', rabbit: 'long rabbit ears', round: 'round ears' }[t.ears]);
        if (t.scales) add('Scales', false); if (t.fur) add('Fur', false);
        if (t.arms === 4 || t.arms === 6) add('Extra arms', false, `${t.arms === 6 ? 'six' : 'four'} arms`);
        if (t.size && (!t.plan || t.plan === 'humanoid')) add('Size', false, t.size > 1 ? 'far taller than a human' : 'shorter and broader than a human');
        if (t.undead) add('Undead', false, 'bone and empty eyes');
        if (t.gel && !t.slime) add('Jelly', false, 'still a slime inside this shape');
        if (t.undeadBelow) add('Undead', false, 'still bone under the guise');
        if (t.slime) add('Slime body', false); if (t.eye) add('A third eye', false); if (t.halo) add('Halo', false); if (t.fangs) add('Fangs', false);
        const PLAN = { dragon: 'a dragon: four legs, wings, a long neck and tail', beast: 'four legs: a beast', serpent: t.heads > 1 ? `a serpent with ${t.heads} heads` : 'a serpent: no limbs', naga: 'a person above, a serpent below',
            centaur: 'a person above, a horse below', insect: 'six legs: an insect body', spirit: 'a spirit: no flesh, no fixed shape', slime: 'a slime: no bones, no fixed shape' };
        if (t.plan && PLAN[t.plan]) rows.unshift(h('li', null, h('b', null, 'Body'), ` \u2014 ${PLAN[t.plan]}`));
        if (t.spikes) add('Spikes', false, 'along the back');
        if (t.plan && t.plan !== 'humanoid' && t.size) rows.push(h('li', null, h('b', null, 'Size'), ` \u2014 ${t.size >= 2.5 ? 'colossal: a human barely reaches its knee' : t.size > 1.2 ? 'bigger than a human' : t.size < 0.8 ? 'smaller than a human' : 'about a human\u2019s size'}`));
        if (!rows.length) add('A human shape', false, nw && nw.form === 'human' ? 'its own parts tucked away' : 'the book names no horns, wings, tail or ears');
        if (nw && nw.form !== 'own') rows.unshift(h('li', null, h('b', null, 'Form'), ` \u2014 ${nw.formLabel || 'another shape'} (own form: ${r ? r.top : 'the race'})`));
        return h('ul', { class: 'rpgc-racelegend' }, ...rows);
    }
    // the shape you are in now: your form, and each part that can hide (out or hidden), with who said so
    function raceShapeRows(r, nw) {
        const SRC = { hud: 'the HUD', model: 'the story', you: 'set by you' };
        const setForm = (v) => { if (!v) return; send({ type: 'race_edit', chatId: state.chatId, op: 'form', value: v }); state.raceFormText = ''; };
        const inp = h('input', { type: 'text', placeholder: 'another form: a wolf, mist…', 'aria-label': 'Another form', value: state.raceFormText || '',
            oninput: (e) => { state.raceFormText = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') setForm(state.raceFormText); } });
        const formNow = nw.form === 'own' ? `Own form (${r.top})` : niceLabel(nw.formLabel || 'another form');
        const rows = [h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Form now:'), h('b', null, formNow), nw.src && nw.src.form ? h('small', null, ` (${SRC[nw.src.form] || nw.src.form})`) : null),
            h('div', { class: 'rpgc-row', role: 'group', 'aria-label': 'Change your form' },
                h('button', { class: 'rpgc-btn' + (nw.form === 'own' ? ' primary' : ''), 'aria-pressed': nw.form === 'own' ? 'true' : 'false', onclick: () => setForm('own') }, 'Own form'),
                h('button', { class: 'rpgc-btn' + (nw.form === 'human' ? ' primary' : ''), 'aria-pressed': nw.form === 'human' ? 'true' : 'false', onclick: () => setForm('human form') }, 'Human form'),
                inp, h('button', { class: 'rpgc-btn', onclick: () => setForm(state.raceFormText) }, 'Set'))];
        const WORD = { horns: r.traits && r.traits.horns === 1 ? 'Horn' : 'Horns', wings: 'Wings', tail: 'Tail' };
        for (const p of nw.parts) {
            const st = nw.shown[p];
            rows.push(h('div', { class: 'rpgc-row rpgc-racepart', role: 'group', 'aria-label': `${WORD[p]}: ${st}` }, h('span', { class: 'lbl' }, `${WORD[p]}:`),
                ...['hidden', 'out'].map(v => h('button', { class: 'rpgc-btn' + (st === v ? ' primary' : ''), 'aria-pressed': st === v ? 'true' : 'false',
                    onclick: () => send({ type: 'race_edit', chatId: state.chatId, op: 'shown', part: p, value: v }) }, v === 'out' ? 'Out' : 'Hidden')),
                st === 'broken' ? h('span', { class: 'rpgc-chip hot' }, 'broken') : null,
                nw.src && nw.src[p] ? h('small', null, ` (${SRC[nw.src[p]] || nw.src[p]})`) : null));
        }
        const mine = Object.values(nw.src || {}).includes('you');
        rows.push(h('p', { class: 'rpgc-note' }, 'The HUD wins when it says your form or shows a part; then what you set here; then the story\u2019s own note. The Body & health card follows this shape.'),
            mine ? h('button', { class: 'rpgc-mini', onclick: () => send({ type: 'race_edit', chatId: state.chatId, op: 'reset' }) }, 'Undo what I set') : null);
        return h('div', { class: 'rpgc-set rpgc-raceshape' }, h('h5', null, 'Your shape now'), ...rows);
    }
    // the body of this race: a guess from its name and the book's anatomy, shown until you say it is right or correct it; kept for the race name
    function raceBodyRows(r) {
        const t = r.traits || {}, mine = !!r.bodyMine;
        const PLANS = [['person', 'Built like a person'], ['beast', 'Four legs: a beast'], ['dragon', 'A dragon'], ['serpent', 'A serpent'], ['naga', 'A person above, a serpent below'],
            ['centaur', 'A person above, a horse below'], ['insect', 'Six legs: an insect'], ['spirit', 'A spirit'], ['slime', 'A slime']];
        const EARS = [['none', 'No animal or pointed ears'], ['pointed', 'Pointed'], ['animal', 'Animal'], ['rabbit', 'Rabbit'], ['round', 'Round']];
        const SIZES = [[0.35, 'Tiny'], [0.5, 'Small'], [0.75, 'Smaller than a person'], [1, 'About a person'], [1.4, 'Taller than a person'], [2.4, 'Big'], [3, 'Colossal']];
        const cur = { plan: PLANS.some(([k]) => k === t.plan) ? t.plan : 'person', tails: t.tail ? Math.max(1, Math.min(9, t.tails || 1)) : 0, ears: EARS.some(([k]) => k === t.ears) ? t.ears : 'none', size: t.size || 1 };
        const save = (patch) => send({ type: 'race_edit', chatId: state.chatId, op: 'body', name: r.top, ...cur, ...patch });
        const sel = (label, opts, value, key, num) => {
            const x = h('select', { 'aria-label': label, onchange: (e) => save({ [key]: num ? Number(e.target.value) : e.target.value }) }, ...opts.map(([v, text]) => h('option', { value: String(v) }, text)));
            x.value = String(value);
            return h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, `${label}:`), x);
        };
        const sizes = SIZES.some(([v]) => v === cur.size) ? SIZES : [...SIZES, [cur.size, `About ${cur.size}× a person`]].sort((a, b) => a[0] - b[0]);
        return h('div', { class: 'rpgc-set rpgc-raceshape rpgc-racebodyset' }, h('h5', null, mine ? 'Body of this race (set by you)' : 'Is this body right?'),
            h('p', { class: 'rpgc-note' }, mine ? `Kept for “${r.top}”: the race name and its entry are no longer read for the body.`
                : `A guess from the name “${r.top}” and the entry’s anatomy. Say it is right once, or correct it; it is kept for this race name.`),
            sel('Shape', PLANS, cur.plan, 'plan'), sel('Tails', Array.from({ length: 10 }, (_, i) => [i, i === 0 ? 'None' : String(i)]), cur.tails, 'tails', true),
            sel('Ears', EARS, cur.ears, 'ears'), sel('Size', sizes, cur.size, 'size', true),
            h('div', { class: 'rpgc-row' }, mine
                ? h('button', { class: 'rpgc-mini', onclick: () => send({ type: 'race_edit', chatId: state.chatId, op: 'body_clear', name: r.top }) }, 'Back to the guess')
                : h('button', { class: 'rpgc-btn primary', onclick: () => save({}) }, 'Yes, that is right')));
    }
    function renderRace() {
        const r = state.hms && state.hms.race;
        if (!r || (sysCfg().you || {}).race === false) return null;
        const out = [];
        out.push(h('div', { class: 'rpgc-racehead' }, h('b', { class: 'nm' }, r.top),
            ...r.lineage.map(x => h('span', { class: 'rpgc-chip' }, x)),
            r.state ? h('span', { class: 'rpgc-chip' + (/hornless|severed|broken|sealed|cursed/i.test(r.state) ? ' hot' : '') }, r.state) : null,
            r.origin ? h('span', { class: 'rpgc-chip' }, h('em', null, 'Origin: '), r.origin) : null));
        if (r.floors.length > 1) out.push(h('div', { class: 'rpgc-racetower', role: 'list', 'aria-label': 'Race floors, first to latest' },
            ...r.floors.flatMap((f, i) => [i ? h('span', { class: 'up', 'aria-hidden': 'true' }, '▲') : null,
                h('span', { class: 'fl' + (f.folded ? ' folded' : '') + (i === r.floors.length - 1 ? ' now' : ''), role: 'listitem', title: f.folded ? 'Folded into the next floor' : null }, f.name, f.level ? h('small', null, ` Lv ${f.level}`) : null)]).filter(Boolean)));
        if (r.tries) out.push(h('div', { class: 'rpgc-row rpgc-filters rpgc-racetry', role: 'group', 'aria-label': 'Try another race (test zone)' },
            h('span', { class: 'lbl' }, 'Try a race: '),
            ...[null, ...r.tries.list].map(l => h('button', { class: 'rpgc-btn' + ((r.tries.now || null) === l ? ' primary' : ''), 'aria-pressed': (r.tries.now || null) === l ? 'true' : 'false',
                onclick: () => send({ type: 'sandbox_race', race: l }) }, l || 'The HUD\u2019s own'))));
        const nw = r.now || null;
        const tNow = nw && nw.traits ? nw.traits : (r.traits || {});
        const evo = Array.isArray(r.evolution) ? r.evolution : [];
        if (r.evolvedNow && evo.length) out.push(h('p', { class: 'rpgc-note rpgc-evolved', role: 'status' }, `\u2726 Evolved this reply: ${evo[evo.length - 1].from} \u2192 ${evo[evo.length - 1].to}`));
        const pic = h('div', { class: 'rpgc-racepic' }); pic.innerHTML = raceSvg({ ...tNow, dragon: /\b(dragons?|drakes?|wyrms?|wyverns?|dragonkin|dragonoid|dragonewt|ryujin)\b/i.test(`${r.top || ''} ${(r.lineage || []).join(' ')}`) });
        out.push(h('div', { class: 'rpgc-racebody' }, pic, h('div', null, raceLegend(tNow, nw, r),
            r.measure ? h('p', { class: 'rpgc-note' }, h('b', null, 'Size in the book: '), r.measure.say || `about ${r.measure.heightM} m`) : null,
            h('p', { class: 'rpgc-note' }, 'A sketch drawn from the words in the race’s entry, not its canon look. Dashed parts stay hidden until the story shows them.'))));
        if (nw) out.push(raceShapeRows(r, nw));
        out.push(raceBodyRows(r));
        if (evo.length) out.push(h('div', { class: 'rpgc-set' }, h('h5', null, `Evolution (${evo.length})`),
            h('ol', { class: 'rpgc-wlist rpgc-evo' }, ...evo.map(e => h('li', null, `${e.from} \u2192 `, h('b', null, e.to), e.when ? h('small', null, ` \u00B7 ${e.when}`) : null)))));
        for (const e of r.entries) {
            const keys = RACE_ROWS.filter(k => e.fields[k]);
            const rows = keys.length ? [h('dl', { class: 'rpgc-pfields' }, ...keys.flatMap(k => [h('dt', null, RACE_ROW_WORD[k] || k), h('dd', null, e.fields[k])]))] : [];
            const det = simSubdet('race-' + e.name, e.of && e.of.toLowerCase() !== String(e.name).toLowerCase() ? `${e.name} (for ${e.of})` : e.name,
                e.prints ? h('p', { class: 'rpgc-note' }, h('em', null, 'Prints as: '), e.prints) : null,
                e.lineage ? h('p', { class: 'rpgc-note' }, h('em', null, 'Lineage: '), e.lineage) : null,
                e.identity ? h('p', null, e.identity) : null,
                ...rows,
                e.inPlay && e.inPlay.length ? h('div', { class: 'rpgc-set' }, h('h5', null, 'In play'), h('ul', { class: 'rpgc-wlist' }, e.inPlay.map(x => h('li', null, x)))) : null,
                ...(e.laws || []).map(l => h('div', { class: 'rpgc-set' }, h('h5', null, niceLabel(l.name)), h('ul', { class: 'rpgc-wlist' }, l.rules.map(x => h('li', null, x))))),
                e.standing && e.standing.length ? h('div', { class: 'rpgc-set' }, h('h5', null, 'How each nation sees them'), h('dl', { class: 'rpgc-pfields' }, ...e.standing.flatMap(([n, v]) => [h('dt', null, n), h('dd', null, v)]))) : null);
            out.push(det);
        }
        if (!r.entries.length) out.push(h('p', { class: 'rpgc-note' }, r.lore ? `The lorebook has no entry keyed to “${r.top}”. The card shows what the race line says.` : 'No lorebook seen in this chat yet. The card shows what the race line says.'));
        const formSum = nw && nw.form !== 'own' ? ` \u00B7 ${nw.formLabel || 'another form'}` : '';
        const lin = r.lineage.filter(x => !/\bform\b/i.test(x));
        return section('race', 'Race', state.open, (lin.length ? `${r.top} · ${lin[0]}` : r.top) + formSum, ...out);
    }

    // contracted spirits: each spirit's rung, element, what the lorebook says, this contract's clauses and its arts
    const SPIRIT_RUNGS = ['Lesser', 'Quasi', 'Spirit', 'Great', 'Sovereign'];
    function renderSpirits(S) {
        const out = [h('h4', null, `Spirits${S.contracts.length ? ` (${S.contracts.length})` : ''}`)];
        if (S.affinity) out.push(h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, 'Spirit affinity'), h('b', null, `${S.affinity.band}${S.affinity.grade ? ` (${S.affinity.grade})` : ''}`)),
            S.affinity.means ? h('p', { class: 'rpgc-note' }, S.affinity.means) : null);
        if (S.groups && S.groups.length) out.push(h('p', { class: 'rpgc-note' }, `Contract group: ${S.groups.join(', ')}. The rank on the line is the group's shared stage.`));
        const rungs = SPIRIT_RUNGS.slice(0, S.rungs || 4);
        for (const c of S.contracts) {
            const det = h('details', { class: 'rpgc-spirit' },
                h('summary', null, h('b', null, c.name), c.element ? h('span', { class: 'rpgc-chip el el-' + String(c.element).toLowerCase() }, c.element) : null, h('span', { class: 'rpgc-chip' }, c.rankWord || c.rank)),
                h('div', { class: 'rpgc-rungs', role: 'img', 'aria-label': `${c.rankWord || c.rank}: rung ${c.step + 1} of ${rungs.length}` },
                    rungs.map((r, i) => h('span', { class: i < c.step ? 'past' : i === c.step ? 'now' : null }, r))),
                c.line ? h('p', { class: 'rpgc-note' }, c.line) : null,
                c.clauses && c.clauses.length ? h('div', { class: 'rpgc-clauses' }, h('span', { class: 'lbl' }, 'This contract'), h('ul', { class: 'rpgc-wlist' }, c.clauses.map(x => h('li', null, x)))) : null,
                c.arts && c.arts.length ? h('div', { class: 'rpgc-chips' }, h('span', { class: 'lbl' }, 'Spirit arts: '), ...c.arts.map(a => h('span', { class: 'rpgc-chip abil' }, a))) : null);
            det.open = state.open['spirit-' + c.name] === true;
            det.addEventListener('toggle', () => { state.open['spirit-' + c.name] = det.open; });
            out.push(det);
        }
        if (!S.contracts.length) out.push(h('p', { class: 'rpgc-note' }, 'No spirit contract yet. A contract comes only from an event in the story.'));
        if (S.befriend && S.befriend.length) out.push(simSubdet('spirits-befriend', `Spirits you may meet (${S.befriend.length})`,
            ...S.befriend.map(b => h('p', { class: 'rpgc-note' }, h('b', null, b.name), b.element ? ` \u00B7 ${b.element}` : '', b.line ? ` \u2014 ${b.line}` : ''))));
        return h('div', { class: 'rpgc-abil rpgc-spirits' }, ...out);
    }

    // The spell list from the bot's lorebook: every spell it describes, by school, with what the HUD lets you use.
    const SPELL_WORD = { known: '\u2713 Known', reach: 'Within reach', next: 'Next rank', locked: '\uD83D\uDD12 Locked', special: '\u2726 Special' };
    const SPELL_CHIP = { known: ' sknown', reach: ' sreach', next: ' snext' };
    function renderSpellList(L) {
        const edit = (p) => send({ type: 'spell_edit', chatId: state.chatId, ...p });
        // QA-7: the HUD says what you can use only when a reading names a school, element or tradition of this list as yours
        // (a Magic line that names none, such as "Magic School: None", is a reading that reports nothing)
        const judged = !!L.mode && L.schools.some(g => g.yours === true);
        const filter = state.spellFilter || (judged ? 'usable' : 'all');
        const shown = (sp) => filter === 'all' || sp.status === 'known' || sp.status === 'reach' || sp.status === 'next' || (L.study && L.study.key === sp.key);
        const out = [h('h4', null, `Spell list (${L.total})`)];
        const facts = [];
        if (L.casting) facts.push(`Casting: ${L.casting.method}${L.casting.voiceless ? ' \u2014 chants are optional for you' : ''}.`);
        if (L.gate) facts.push(L.gate.broken ? `Gate: ${L.gate.text}. Nothing can be cast through it.` : L.gate.cap ? `Gate ${L.gate.text}: up to the ${L.gate.cap} scale (${L.gate.from === 'table' ? 'from the bot\u2019s own Gate table' : 'a plain default; the bot\u2019s Gate table decides'}).` : `Gate: ${L.gate.text}.`);
        if (facts.length) out.push(h('p', { class: 'rpgc-note' }, facts.join(' ')));
        if (L.study) out.push(h('div', { class: 'rpgc-spellnote study', role: 'status' },
            h('span', null, '\uD83D\uDCD6 Studying: ', h('b', null, L.study.name), L.study.progress && L.study.progress !== 'none' ? ` \u2014 ${L.study.progress}` : L.study.progress === 'none' ? ' \u2014 no practice in the last reply' : '', L.study.note ? h('i', null, ` (${L.study.note})`) : null,
                L.study.status === 'locked' || L.study.status === 'next' ? h('span', { class: 'rpgc-note' }, ` Out of reach for now${L.study.why ? `: ${L.study.why}` : ''}.`) : null),
            h('button', { class: 'rpgc-btn', onclick: () => edit({ op: 'stop' }) }, 'Stop studying')));
        if (L.opened) for (const u of L.opened.ups) out.push(h('div', { class: 'rpgc-spellnote up' },
            h('span', null, `\u2B06 ${u.school}: ${u.from ? `${u.from} \u2192 ` : ''}${u.to}${L.opened.ago ? ` (${L.opened.ago} repl${L.opened.ago === 1 ? 'y' : 'ies'} ago)` : ''}. `, u.names.length ? `It opened: ${u.names.join(', ')}.` : 'The lorebook lists no new spell for it.')));
        const find = h('input', { type: 'search', placeholder: 'Find a spell', 'aria-label': 'Find a spell', value: state.spellFind || '' });
        const listBox = h('div', null);
        const none = h('p', { class: 'rpgc-note', style: 'display:none' }, 'No spell matches.');
        const apply = () => {
            const q = String(find.value || '').trim().toLowerCase();
            state.spellFind = find.value;
            let any = false;
            for (const g of listBox.querySelectorAll('details.rpgc-subdet')) {
                let n = 0;
                for (const r of g.querySelectorAll('details.rpgc-spell, div.rpgc-spell')) { const ok = !q || r.dataset.q.includes(q); r.style.display = ok ? '' : 'none'; if (ok) n++; }
                g.style.display = n ? '' : 'none';
                if (q && n) g.open = true;
                if (n) any = true;
            }
            none.style.display = any ? 'none' : '';
        };
        find.addEventListener('input', apply);
        out.push(h('div', { class: 'bar' },
            judged ? h('div', { class: 'rpgc-row rpgc-filters', role: 'group', 'aria-label': 'Show' }, [['usable', 'Usable and next'], ['all', 'All']].map(([k, l]) => h('button', { class: 'rpgc-btn' + (k === filter ? ' primary' : ''), 'aria-pressed': k === filter ? 'true' : 'false', onclick: () => { state.spellFilter = k; render(); } }, l))) : null,
            find));
        for (const g of L.schools) {
            const rows = g.spells.filter(shown);
            if (!rows.length) continue;
            const det = simSubdet('spells-' + g.key, `${g.name}${g.system && !/^(Elemental|Abstract)$/.test(g.system) ? ` (${g.system})` : ''}${g.rank ? ` \u00B7 ${g.rank}` : g.yours === false ? ' \u00B7 not yours' : ''} (${rows.length}${rows.length < g.spells.length ? ` of ${g.spells.length}` : ''})`,
                rows.map(sp => {
                    if (sp.thin) {
                        const thin = h('div', { class: 'rpgc-spell thin ' + sp.status }, h('span', { class: 'rpgc-chip' }, SPELL_WORD[sp.status] || sp.status), ' ', h('b', null, sp.name), sp.rank ? h('span', { class: 'rk' }, ` \u00B7 ${sp.rank}`) : null);
                        thin.dataset.q = `${sp.name} ${g.name} ${sp.rank || ''}`.toLowerCase();
                        return thin;
                    }
                    const body = [];
                    if (sp.spirit) body.push(h('span', { class: 'rpgc-note' }, sp.spirit === '*' ? 'A spirit art: cast through a contracted spirit.' : `A spirit art of ${sp.spirit}.`));
                    if (sp.effect) body.push(h('span', null, sp.effect));
                    if (sp.chant) body.push(h('span', { class: 'chant' }, 'Chant: ', sp.chant, L.casting && L.casting.voiceless ? ' (optional for you)' : ''));
                    if (sp.parts && sp.parts.length) body.push(h('span', { class: 'rpgc-note' }, `Melded from ${sp.parts.join(' + ')}.`));
                    if (sp.needs) body.push(h('span', { class: 'rpgc-note' }, `Needs: ${sp.needs}`));
                    if (sp.cost) body.push(h('span', { class: 'rpgc-note' }, `Cost: ${sp.cost}`));
                    if (sp.why && sp.status !== 'known') body.push(h('span', { class: 'rpgc-note' }, `${sp.status === 'next' ? 'Next rank' : 'Locked'}: ${sp.why}.`));
                    if (sp.special) body.push(h('span', { class: 'rpgc-note' }, `Marked ${sp.special} in the lorebook: not learned by rank.`));
                    const studying = L.study && L.study.key === sp.key;
                    body.push(h('div', { class: 'rpgc-row tight' },
                        L.canStudy && sp.status !== 'known' && !studying ? h('button', { class: 'rpgc-btn', 'aria-label': `Study ${sp.name}`, onclick: () => edit({ op: 'study', key: sp.key, name: sp.name }) }, 'Study') : null,
                        studying ? h('span', { class: 'rpgc-chip sreach' }, '\uD83D\uDCD6 studying') : null,
                        sp.status !== 'known' ? h('button', { class: 'rpgc-btn', title: 'Mark as known', 'aria-label': `Mark ${sp.name} as known`, onclick: () => edit({ op: 'mark', key: sp.key, as: 'known' }) }, '\u2713') : null,
                        sp.status === 'known' && sp.mark !== 'known' ? h('button', { class: 'rpgc-btn', title: 'I do not know this one', 'aria-label': `Mark ${sp.name} as not known`, onclick: () => edit({ op: 'mark', key: sp.key, as: 'not' }) }, '\u2715') : null,
                        sp.mark ? h('button', { class: 'rpgc-btn', title: 'Take my mark off', 'aria-label': `Take my mark off ${sp.name}`, onclick: () => edit({ op: 'mark', key: sp.key, as: null }) }, sp.mark === 'known' ? 'Unmark (set by you)' : 'Unmark (you said not known)') : null));
                    const row = h('details', { class: 'rpgc-spell ' + sp.status },
                        h('summary', null, SPELL_WORD[sp.status] ? h('span', { class: 'rpgc-chip' + (SPELL_CHIP[sp.status] || '') }, SPELL_WORD[sp.status]) : null, ' ', h('b', null, sp.name), sp.rank ? h('span', { class: 'rk' }, ` \u00B7 ${sp.rank}`) : null, sp.melded ? h('span', { class: 'rk' }, ' \u00B7 melded') : null),
                        h('div', { class: 'body' }, body));
                    row.dataset.q = `${sp.name} ${g.name} ${sp.rank || ''} ${sp.effect || ''} ${sp.series || ''}`.toLowerCase();
                    return row;
                }));
            if (state.open['spells-' + g.key] === undefined && g.yours) det.open = true;
            listBox.appendChild(det);
        }
        if (!listBox.children.length) listBox.appendChild(h('p', { class: 'rpgc-note' }, 'Nothing usable yet. Press All to see every spell the lorebook describes.'));
        out.push(listBox, none);
        const cts = [['known', 'known'], ['reach', 'within reach'], ['next', 'next rank'], ['locked', 'locked'], ['special', 'special']].filter(([k]) => L.counts[k]).map(([k, l]) => `${L.counts[k]} ${l}`);
        out.push(h('p', { class: 'rpgc-note' }, `${cts.length ? cts.join(' \u00B7 ') + '. ' : ''}Read from the bot\u2019s lorebook${judged ? '; your HUD says what you can use' : ''}. Studying a spell reminds the story of it; the world\u2019s own rules decide when it is learned.`));
        const box = h('div', { class: 'rpgc-spellbox' }, out);
        if (state.spellFind) setTimeout(apply, 0);
        return box;
    }

    // Every feature in one place. Each switch writes the setting the feature already obeys.
    const MODULES = [
        ['Trackers', [['You', 'hmsSystems.you.enabled'], ['Magic', 'hmsSystems.magic.enabled'], ['Spell list (in Magic)', 'hmsSystems.magic.spellList'], ['Powers (in Magic)', 'hmsSystems.magic.powers'], ['Power Forge (in Magic)', 'hmsSystems.powerForge.enabled'], ['Body & health (in You)', 'hmsSystems.health.enabled'], ['Race card (in You)', 'hmsSystems.you.race'], ['On you (in You)', 'showOnYou'], ['Statuses (in People)', 'hmsSystems.statuses.enabled'], ['Party bodies (in People)', 'hmsSystems.party.trackBody'], ['Study a spell', 'hmsSystems.magic.study'], ['Party (in People)', 'hmsSystems.party.enabled'], ['People', 'hmsSystems.relations.enabled'], ['Gates (in People)', 'hmsSystems.gates.enabled'], ['Profiles (people without a card)', 'hmsSystems.characters.profiles'], ['Phone', 'hmsSystems.comms.enabled'],
            ['Vitals (in You)', 'hmsSystems.vitals.enabled'], ['Wounds', 'hmsSystems.body.wounds'], ['Conditions', 'hmsSystems.body.conditions'], ['Abilities', 'hmsSystems.abilities.enabled'], ['Quest details', 'hmsSystems.quests.details'], ['Survival clock', 'hmsSystems.survival.enabled', false]]],
        ['Story tools', [['Fights', 'encounterSettings.enabled'], ['Present characters (in People)', 'showCharacterThoughts'], ['Quests', 'showQuests'], ['D&D', 'dnd.enabled'], ['Weather', 'enableDynamicWeather', false], ['Portraits', 'enableAvatars', false], ['Thoughts in chat', 'showThoughtsInChat', false], ['Atlas (the location book)', 'showAtlas'], ['Chronicle', 'chronicle.enabled'], ['New game builder', 'showNewGame'], ['OOC guide', 'showOoc']]],
        ['Minds (from FrankenSIM)', [['Minds and feelings', 'hmsSystems.minds.enabled'], ['Agendas', 'hmsSystems.minds.agendas'], ['Who knows what', 'hmsSystems.minds.knowledge'], ['Chekhov\u2019s gun', 'hmsSystems.minds.chekhov'], ['Building maps', 'hmsSystems.minds.buildings']]],
        ['Living world', [['Hidden events (in Quests)', 'hmsSystems.minds.hidden', false], ['Reputation (in You)', 'hmsSystems.renown.enabled', false], ['Family tree (in People)', 'hmsSystems.family.enabled', false], ['Rivals (in People)', 'hmsSystems.rivals.enabled'], ['Relationships (in People)', 'hmsSystems.ties.enabled'], ['Character Forge (in People)', 'hmsSystems.forge.enabled'], ['Ask Perch (in the guide)', 'askPerch']]],
        ['Extras', [['World card', 'worldCard'], ['Drawn map (in Map)', 'showAtlas'], ['Picture prompt (in Story)', 'showPicPrompt'], ['Injuries', 'hmsSystems.injuries.enabled'], ['Chapters', 'chapters.enabled'], ['Lorebook context', 'lore.enabled'], ['Long-term memory', 'memory.enabled'], ['Test zone button', 'uiTestZone'], ['Recover a HUD from the model\u2019s thinking', 'recoverFromThinking']]]
    ];
    /** Which settings section holds the details of a module switch. */
    function modSection(path) {
        const p = String(path);
        const T = [[/^showAtlas$|^hmsSystems\.plans\./, 's-maps'], [/^hmsSystems\.(magic|abilities|powerForge)\./, 's-magic'], [/^hmsSystems\.health\./, 's-health'], [/^(hmsSystems\.(minds\.hidden$|renown\.|family\.|rivals\.|ties\.|forge\.)|askPerch$)/, 's-living'], [/^hmsSystems\.minds\./, 's-minds'], [/^hmsSystems\.gates|^gates\./, 's-gates'], [/^hmsSystems\.quests/, 's-quests'], [/^hmsSystems\.characters/, 's-characters'], [/^hmsSystems\./, 's-hmssys'], [/^encounterSettings\./, 's-enc'], [/^dnd\./, 's-dnd'],
            [/^showCharacterThoughts$/, 's-chars'], [/^showQuests$/, 's-quests'], [/^(enableDynamicWeather|enableAvatars|showThoughtsInChat)$/, 's-display'], [/^chapters\./, 's-chapters'], [/^chronicle\./, 's-chronicle'],
            [/^lore\./, 's-lore'], [/^memory\./, 's-engine'], [/^characters\./, 's-characters'], [/^hmsSystems\.(statuses\.|party\.trackBody)/, 's-characters']];
        const hit = T.find(([re]) => re.test(p));
        return hit ? hit[1] : null;
    }
    function renderModulesSettings() {
        const s = S();
        const groups = MODULES.map(([title, list]) => h('div', { class: 'rpgc-modgroup' }, h('h4', { class: 'rpgc-subhead' }, title),
            h('div', { class: 'rpgc-modgrid' }, list.map(([label, path, def]) => {
                const cur = pathGet(s, path);
                const on = cur === undefined ? def !== false : cur !== false;
                const box = h('input', { type: 'checkbox', 'aria-label': label });
                box.checked = on;
                box.addEventListener('change', () => { pathSet(s, path, box.checked); saveSettings(false); render(); });
                const to = modSection(path);
                return h('span', { class: 'rpgc-modwrap' }, h('label', { class: 'rpgc-mod' + (on ? ' on' : '') }, box, h('span', null, label)),
                    to ? h('button', { type: 'button', class: 'rpgc-modgo', title: 'Open its section', 'aria-label': `Open the ${label} settings`, onclick: () => goSection(to) }, '\u203A') : null);
            }))));
        const place = h('select', { 'aria-label': 'Where the side-panel request goes', onchange: (e) => { s.injectPlacement = e.target.value; saveSettings(false); } },
            h('option', { value: 'system' }, 'Its own message before yours (recommended)'), h('option', { value: 'append' }, 'Added to your message (1.8 and earlier)'));
        place.value = s.injectPlacement === 'append' ? 'append' : 'system';
        return section('s-modules', 'Modules', closedByDefault('s-modules'), null,
            h('p', { class: 'rpgc-note' }, 'Switch off anything you do not use: it leaves the panel and the prompt, and costs no tokens. These are the same switches as in the sections below, all in one place. The small arrow opens that section.'),
            ...groups,
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Request placement'), place),
            h('p', { class: 'rpgc-note' }, 'With the HMS Reporter preset, the request sits in the preset\u2019s own slot after the chat and is not added again, so this setting does not apply. Any other preset can do the same with ',
                h('code', null, '{{if::{{matches::{{rpgc_on}}::^1$}}}}{{rpgc_request}}{{/if}}'), '.'));
    }

    // The guide (GUIDE.md, shipped inside the extension): one section per part, a find box, Start here open.
    function renderGuide() {
        const find = String(state.guideFind || '').trim().toLowerCase();
        const { intro, secs } = guideSections(GUIDE_MD);
        const out = [topBar()];
        if (!secs.length) { out.push(h('p', { class: 'rpgc-note' }, 'The guide is missing from this build. GUIDE.md in the extension folder has the same text.')); return out; }
        const box = h('input', { type: 'search', placeholder: 'Find in the guide', 'aria-label': 'Find in the guide', value: state.guideFind || '', style: 'width:100%;box-sizing:border-box' });
        box.addEventListener('input', () => { state.guideFind = box.value; clearTimeout(state.guideT); state.guideT = setTimeout(() => { const had = root.ownerDocument.activeElement === box; render(); const b = had && root.querySelector('input[aria-label="Find in the guide"]'); if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); } }, FIND_PAUSE_MS); });
        if (!root.querySelector('.rpgc-guide')) state.perchReply = null;      // Ask Perch: the tick for chat text is off each time the guide opens
        const wrap = h('div', { class: 'rpgc-guide' });
        if (!find) {
            wrap.appendChild(perchCard('Hi, I am Perch', 'This is the guide. Short words, one thing at a time. Use the box below to find something.'));
            const ask = safe(renderPerchAsk);
            if (ask) wrap.appendChild(ask);
        }
        wrap.appendChild(h('div', { class: 'rpgc-guide-intro' }, guideBlocks(intro, null)));
        wrap.appendChild(box);
        wrap.appendChild(h('p', { class: 'rpgc-note rpgc-fieldhint' }, 'For example: pin, OOC, emoji'));
        let shown = 0;
        secs.forEach((sec, i) => {
            const text = (sec.title + '\n' + sec.lines.join('\n')).toLowerCase();
            if (find && !text.includes(find)) return;
            shown++;
            const key = 'g-' + i;
            const d = section(key, sec.title, state.open, null, ...guideBlocks(sec.lines, find || null));
            if (find) d.open = true;
            else if (state.open[key] === undefined) d.open = i === 0;      // Start here opens; the rest wait
            wrap.appendChild(d);
        });
        if (find && !shown) wrap.appendChild(h('p', { class: 'rpgc-note' }, `Nothing in the guide matches \u201C${state.guideFind.trim()}\u201D.`));
        out.push(wrap);
        return out;
    }

    function renderHelpSettings() {
        // QA-4: the report lives in the panel's state, not only in the box, so a repaint (a reply landing, the notice after a
        // copy) draws it again instead of an empty box; making it and copying it are two buttons. The copy's notice is shown
        // under the buttons, where the player is looking (this section is at the foot of Settings, far from the top bar).
        // a question whose report was copied without its answer stays for one made with the tick, but not once Settings is opened anew (Q99-13)
        if (state.diagAsked?.copied && !root.querySelector('details[data-open-key="s-help"]')) { state.diagAsked = null; state.diagReport = ''; }
        const inc = h('input', { type: 'checkbox', 'aria-label': 'Include the latest reply' });
        inc.checked = !!state.diagInc;
        inc.addEventListener('change', () => { state.diagInc = inc.checked; });
        const out = h('textarea', { rows: '6', readonly: true, 'aria-label': 'Bug report', placeholder: 'Your report appears here.', style: 'width:100%;font-family:ui-monospace,monospace;font-size:11px' });
        out.value = state.diagReport || '';
        // the question and answer "Make a bug report" came with stay in a report made again, until the report has been copied
        const asked = state.diagAsked && state.diagAsked.chatId === state.chatId ? state.diagAsked.asked : null;
        // Q99-12: the report without the tick leaves out an answer that can quote the story, and says so in its place
        const leftOut = /^  "a": "\(left out: Perch had the latest reply before him; \d+ characters\)",?$/m.test(state.diagReport || '');
        const copyReport = () => {
            const txt = state.diagReport;
            if (!txt) return;
            const selectBox = () => { const b = root.querySelector('textarea[aria-label="Bug report"]'); if (b) { b.focus(); b.select(); } };
            const failed = () => { state.diagNote = { kind: 'warning', text: 'This browser did not let the panel copy. The report is selected in the box: copy it from there.' }; render(); selectBox(); };
            try {
                if (!navigator.clipboard || !navigator.clipboard.writeText) { failed(); return; }
                navigator.clipboard.writeText(txt).then(() => { if (!leftOut) state.diagAsked = null; else if (state.diagAsked) state.diagAsked.copied = true; state.diagNote = { kind: 'ok', text: 'Bug report copied. Paste it in the Discord.' }; render(); }, failed);
            } catch { failed(); }
        };
        return section('s-help', 'Help & bug report', closedByDefault('s-help'), state.version ? 'v' + state.version : null,
            h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn primary', onclick: () => { state.view = 'guide'; render(); } }, 'Open the guide'), h('span', { class: 'rpgc-note' }, 'How the bot, the HMS Reporter preset and this panel fit together, and what every card and setting does.')),
            h('p', { class: 'rpgc-note' }, h('b', null, 'How it fits together. '), 'In an HMS chat the World State is your bot\u2019s own HUD, read line by line: pin a line to keep it, and the guard flags a line that vanishes. The cards below read the same HUD \u2014 You, the world card for your bot, People, Quests and the rest. Fights: Immersive keeps you in the chat with the panel as the tracker; Turn-based opens the D&D window. Chapters keep summaries of the story so far. The Test zone is a practice chat that costs no tokens in Demo. Anything you do not use can be switched off under Modules.'),
            h('p', { class: 'rpgc-note credit' }, h('b', null, 'Thanks. '), 'Minds, agendas, who knows what, Chekhov\u2019s gun and building maps are ported from FrankenSIM 4 Mini by Wireless (Ryah), with permission. TFDY (Tenderness, Fury, Dread, Yearning) is by Pyropia.'),
            h('p', { class: 'rpgc-note credit' }, h('b', null, 'Made by Perch (TenderTriper). '), 'A creator on Janitor AI, and the host of the Discord server The Appa Stand. ',
                h('a', { href: 'https://janitorai.com/profiles/cc9e471a-d758-4147-8cd9-be31afa1995a_profile-of-tender-triper', target: '_blank', rel: 'noopener noreferrer' }, 'Janitor AI profile'), ' \u00B7 ',
                h('a', { href: 'https://discord.gg/k6DQPYQMFY', target: '_blank', rel: 'noopener noreferrer' }, 'The Appa Stand on Discord'), '. More in the guide, part 13: Credits.'),
            h('p', { class: 'rpgc-note credit' }, h('b', null, 'Cleanup, bug hunt and fixes by ✨ [HΛLF_RΞDΛCTΞD] (@innsaute). '), 'Bug reports, feature ideas and the iPhone tests by KordyInsie [世界xx] (@worldxx7686).'),
            h('p', { class: 'rpgc-note' }, 'Found a bug? Generate a report, copy it and paste it in the Discord (The Appa Stand). It holds the version, your settings, what the extension read from the latest reply and recent problems \u2014 no chat text unless you tick the box.'),
            h('label', { class: 'rpgc-row' }, inc, h('span', null, 'Include the latest reply')),
            h('div', { class: 'rpgc-row' },
                h('button', { class: 'rpgc-btn primary', onclick: () => { state.diagNote = null; send({ type: 'diagnostics', chatId: state.chatId, includeReply: inc.checked, ...(asked && { asked }) }); } }, 'Generate report'),
                h('button', { class: 'rpgc-btn', disabled: state.diagReport ? null : true, onclick: copyReport }, 'Copy')),
            state.diagNote ? h('div', { class: 'rpgc-status ' + state.diagNote.kind, role: 'status' }, state.diagNote.text) : null,
            /^ "asked": \{$/m.test(state.diagReport || '') ? h('p', { class: 'rpgc-note' }, leftOut
                ? 'Your question to Perch is in this report. The answer is left out, because it can quote your story. To add it, tick the box and generate the report again.'
                : 'Your question to Perch and the answer are in this report.') : null,
            out);
    }
    function onDiagnostics(msg) {
        state.diagReport = '```json\n' + JSON.stringify({ ...msg.report, browser: navigator.userAgent, panel: S()?.uiPanelMode || 'drawer', theme: S()?.uiTheme || 'host' }, null, 1) + '\n```';
        render();
    }

