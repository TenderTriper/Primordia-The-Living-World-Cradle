    // ───────── Body & health: an X-ray body map, what the body can still do, the locks, what hurts, the Treat tray ─────────
    const HL_COLOR = { amputated: '#4a4a52', locked: '#b3122e', bleed: '#ff3b3b', infected: '#e2671f', dirty: '#e0a33a', raw: '#e0443e', sprain: '#e6c13a', bruise: '#9b6bd6', splint: '#4a9be0', treated: '#4fbf7a', permanent: '#8a8a92' };
    const HL_RANK = ['amputated', 'locked', 'bleed', 'infected', 'dirty', 'raw', 'sprain', 'bruise', 'splint', 'treated', 'permanent'];
    const HL_STATUS_WORD = { amputated: 'gone', locked: 'broken, unset', bleed: 'bleeding', infected: 'infected', dirty: 'dirty dressing', raw: 'raw', sprain: 'sprain or strain', bruise: 'bruised', splint: 'splinted', treated: 'tended', permanent: 'healed wrong / permanent' };
    function hlStatusOf(a) {
        if (a.kind === 'amputated') return 'amputated';
        if (a.kind === 'fracture' && a.state === 'raw') return 'locked';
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
    // zone shapes; the character faces you, so their right side is on your left (as on a medical chart)
    const HL_SHAPES = {
        head: '<ellipse cx="100" cy="28" rx="14" ry="17"/>', neck: '<rect x="93" y="45" width="14" height="10" rx="3"/>',
        chest: '<path d="M74 56Q100 50 126 56L124 100L76 100Z"/>', stomach: '<path d="M76 100L124 100L122 128L78 128Z"/>', pelvis: '<path d="M78 128L122 128L126 146L100 153L74 146Z"/>',
        r_upper_arm: '<path d="M74 57L61 60L54 104L66 106Z"/>', r_forearm: '<path d="M54 106L66 108L59 150L48 147Z"/>', r_hand: '<ellipse cx="52" cy="160" rx="6.5" ry="9.5"/>',
        r_thigh: '<path d="M75 147L99 153L97 206L81 206Z"/>', r_shin: '<path d="M81 208L97 208L94 264L84 264Z"/>', r_foot: '<path d="M83 266L95 266L97 281L75 283Z"/>',
        r_wing: '<path d="M70 62C42 34 14 40 4 76C16 72 22 82 26 92C36 84 44 90 50 100C56 88 64 80 70 80Z"/>', tail: '<path d="M106 142C110 170 120 196 120 222C120 244 124 258 134 264C142 268 150 266 154 258C158 254 162 254 164 258C162 266 154 276 142 278C128 280 116 274 112 262C108 250 108 238 108 224C108 200 94 176 90 146Z"/>',
    };
    // a dragon's parts, after the owner's dragon-girl sheets: horns swept back, clawed wings with a scalloped edge, a thick
    // spined tail down to the floor
    const HL_DRAGON = {
        r_wing: '<path d="M72 62C60 46 44 30 30 18L22 6L33 13C22 38 10 64 2 102C10 96 16 100 18 110C24 100 32 102 36 114C42 104 50 104 54 116C58 104 64 94 72 90Z"/>',
        tail: '<path d="M107 140C112 170 124 196 124 222C124 242 128 256 138 262C146 266 154 262 158 256L168 252L162 262L172 264L160 270C150 280 128 282 116 270C106 260 106 242 106 226C106 200 92 176 88 146Z"/><path d="M118 192l8-5-3 9zM122 210l8-3-4 8zM124 228l8-2-5 7zM128 246l8 0-6 6z"/>',
    };
    HL_DRAGON.l_wing = `<g transform="translate(200,0) scale(-1,1)">${HL_DRAGON.r_wing}</g>`;
    for (const k of Object.keys(HL_SHAPES)) if (k.startsWith('r_')) {
        const l = 'l_' + k.slice(2);
        if (!HL_SHAPES[l]) HL_SHAPES[l] = `<g transform="translate(200,0) scale(-1,1)">${HL_SHAPES[k]}</g>`;
    }
    const HL_BONES = '<g class="bones"><circle cx="100" cy="27" r="11"/><path d="M94 25h4M102 25h4M96 34q4 3 8 0"/><path d="M100 46V146"/>'
        + '<path d="M80 62q20-8 40 0M78 70q22-8 44 0M78 78q22-8 44 0M79 86q21-7 42 0M81 94q19-6 38 0"/><path d="M79 131q21 18 42 0M83 140q17 10 34 0"/>'
        + '<path d="M70 60L61 104M61 108L55 148M63 108L58 148M91 151L89 206M89 210L88 262M86 268L80 280"/>'
        + '<g transform="translate(200,0) scale(-1,1)"><path d="M70 60L61 104M61 108L55 148M63 108L58 148M91 151L89 206M89 210L88 262M86 268L80 280"/></g>'
        + '<circle cx="61" cy="105" r="2.2"/><circle cx="139" cy="105" r="2.2"/><circle cx="89" cy="208" r="2.4"/><circle cx="111" cy="208" r="2.4"/></g>';
    // the female chart: narrower shoulders, a bust, a narrower waist, wider hips
    const HL_SHAPES_F = {
        head: '<ellipse cx="100" cy="28" rx="13" ry="17"/>', neck: '<rect x="94" y="45" width="12" height="10" rx="3"/>',
        chest: '<path d="M78 56Q100 51 122 56L121 72C127 80 126 95 115 99L85 99C74 95 73 80 79 72Z"/>', stomach: '<path d="M85 99L115 99L113 115Q112 122 117 128L83 128Q88 122 87 115Z"/>',
        pelvis: '<path d="M83 128L117 128L129 145L100 153L71 145Z"/>',
        r_upper_arm: '<path d="M78 57L66 60L60 104L71 106Z"/>', r_forearm: '<path d="M60 106L71 108L63 150L53 147Z"/>', r_hand: '<ellipse cx="57" cy="160" rx="6" ry="9"/>',
        r_thigh: '<path d="M72 146L99 153L97 206L82 206Z"/>', r_shin: '<path d="M82 208L96 208L93 264L85 264Z"/>', r_foot: '<path d="M84 266L94 266L96 280L77 282Z"/>',
        r_wing: HL_SHAPES.r_wing, tail: HL_SHAPES.tail,
    };
    for (const k of Object.keys(HL_SHAPES_F)) if (k.startsWith('r_')) HL_SHAPES_F['l_' + k.slice(2)] = `<g transform="translate(200,0) scale(-1,1)">${HL_SHAPES_F[k]}</g>`;
    const HL_BONES_F = HL_BONES.replace(/M70 60L61 104M61 108L55 148M63 108L58 148/g, 'M74 60L65 104M65 108L59 148M67 108L62 148').replace('<circle cx="61" cy="105" r="2.2"/><circle cx="139" cy="105" r="2.2"/>', '<circle cx="65" cy="105" r="2.2"/><circle cx="135" cy="105" r="2.2"/>');
    // the main arteries (the character faces you: their right side is on your left)
    const HL_ART_R = { carotid: 'M96 44L95 56', subclavian: 'M99 61Q88 57 76 61', brachial: 'M71 63L62 104', radial: 'M62 108L55 148', femoral: 'M93 140L89 204', popliteal: 'M89 206L89 218' };
    const HL_ART_RF = { ...HL_ART_R, subclavian: 'M99 61Q90 57 80 61', brachial: 'M75 63L66 104', radial: 'M66 108L58 148', femoral: 'M93 141L89 204' };
    const HL_ART_LABEL = { carotid: 'carotid artery', subclavian: 'subclavian artery', aorta: 'aorta', brachial: 'brachial artery', radial: 'radial artery', femoral: 'femoral artery', popliteal: 'popliteal artery' };
    function hlArterySvg(H, female) {
        const R = female ? HL_ART_RF : HL_ART_R;
        const hot = new Set((H.affl || []).filter(a => a.artery && a.bleed >= 2).map(a => `${a.artery.key}|${a.artery.side || ''}`));
        const show = !H.cfg || H.cfg.arteries !== false;
        if (!show && !hot.size) return '';
        const line = (key, side, d) => {
            const on = hot.has(`${key}|${side}`) || hot.has(`${key}|`);
            if (!show && !on) return '';
            const t = `${side === 'l' ? 'Left ' : side === 'r' ? 'Right ' : ''}${HL_ART_LABEL[key]}${on ? ': open, bleeding' : ''}`;
            return `<path class="art${on ? ' hot' : ''}" d="${d}"${side === 'l' ? ' transform="translate(200,0) scale(-1,1)"' : ''}><title>${t}</title></path>`;
        };
        let out = line('aorta', '', 'M100 62C104 55 109 58 106 64L101 70V130');
        for (const [k, d] of Object.entries(R)) out += line(k, 'r', d) + line(k, 'l', d);
        return `<g class="arteries">${out}</g>`;
    }
    // organs on the X-ray (the character faces you: their right eye is on your left)
    const HL_ORGAN_SHAPE = {
        brain: '<ellipse cx="100" cy="22" rx="8" ry="6"/>', r_eye: '<circle cx="94.5" cy="29" r="2.6"/>', l_eye: '<circle cx="105.5" cy="29" r="2.6"/>',
        r_ear: '<ellipse cx="85.6" cy="30" rx="2" ry="4"/>', l_ear: '<ellipse cx="114.4" cy="30" rx="2" ry="4"/>',
        r_lung: '<ellipse cx="89" cy="77" rx="9" ry="15"/>', l_lung: '<ellipse cx="111" cy="77" rx="9" ry="15"/>', heart: '<path d="M104 78c3-5 10-2 8 4l-6 7-6-7c-2-6 3-8 4-4z"/>',
        liver: '<ellipse cx="91" cy="106" rx="11" ry="5.5"/>', stomach: '<ellipse cx="109" cy="108" rx="8" ry="6"/>', spleen: '<ellipse cx="119" cy="104" rx="3" ry="5"/>',
        kidneys: '<ellipse cx="92" cy="117" rx="3" ry="5"/><ellipse cx="108" cy="117" rx="3" ry="5"/>', guts: '<ellipse cx="100" cy="124" rx="14" ry="5.5"/>',
        gate: '<circle cx="100" cy="95" r="5"/><circle cx="100" cy="95" r="2"/>', core: '<path d="M100 82l7 8-7 8-7-8z"/>', third_eye: '<ellipse cx="100" cy="17" rx="3.4" ry="2"/>',
        horns: '<path d="M92 15C88 10 87 6 89 1C91 6 93 10 96 13Z"/><path d="M108 15C112 10 113 6 111 1C109 6 107 10 104 13Z"/>',
        horns_dragon: '<path d="M92 17C84 12 80 4 84 -6C78 0 78 10 82 16C85 20 88 22 91 22Z"/><path d="M108 17C116 12 120 4 116 -6C122 0 122 10 118 16C115 20 112 22 109 22Z"/><path d="M87 27L77 22L80 27L75 30L87 31Z"/><path d="M113 27L123 22L120 27L125 30L113 31Z"/>',
    };
    // the female chart's waist is narrower: the belly organs move in so none sits outside the body
    const HL_ORGAN_SHAPE_F = {
        ...HL_ORGAN_SHAPE,
        r_lung: '<ellipse cx="90" cy="77" rx="8.5" ry="14"/>', l_lung: '<ellipse cx="110" cy="77" rx="8.5" ry="14"/>',
        liver: '<ellipse cx="94" cy="105" rx="7" ry="4.6"/>', stomach: '<ellipse cx="107" cy="107" rx="5.6" ry="4.8"/>', spleen: '<ellipse cx="111.6" cy="101" rx="1.8" ry="3.2"/>',
        kidneys: '<ellipse cx="93" cy="117" rx="2.6" ry="4.4"/><ellipse cx="107" cy="117" rx="2.6" ry="4.4"/>', guts: '<ellipse cx="100" cy="124" rx="11.5" ry="4.8"/>',
    };
    const HL_ORGAN_COLOR = { hurt: '#e6c13a', damaged: '#e0443e', broken: '#8a8a92', lost: '#4a4a52' };
    // a broken bone is drawn on the bone: [x, y, crack angle] for their right side (the left is mirrored)
    const HL_BREAK_AT = {
        head: [100, 14, 70], neck: [100, 50, 0], chest: [86, 79, 90], stomach: [100, 112, 0], pelvis: [90, 138, 60],
        r_upper_arm: [65.5, 82, 191.6], r_forearm: [59.2, 128, 187.8], r_hand: [52, 160, 185], r_thigh: [90, 178.5, 182.1], r_shin: [88.5, 236, 181.1], r_foot: [83, 274, 206.6],
    };
    const HL_BREAK_AT_F = { ...HL_BREAK_AT, r_upper_arm: [69.5, 82, 191.6], r_forearm: [63.2, 128, 187.8], r_hand: [57, 160, 185] };
    const HL_BREAK_RANK = ['raw', 'splint', 'mend', 'crooked'];
    function hlBreakSvg(H, female, gone) {
        const AT = female ? HL_BREAK_AT_F : HL_BREAK_AT;
        const by = {};
        for (const a of H.affl || []) if (a.kind === 'fracture' && a.zone && a.state !== 'healed' && !gone.has(a.zone)) {
            const st = a.state === 'raw' ? 'raw' : a.state === 'permanent' ? 'crooked' : (a.state === 'splinted' || a.dressing === 'splint') ? 'splint' : 'mend';
            if (!by[a.zone] || HL_BREAK_RANK.indexOf(st) < HL_BREAK_RANK.indexOf(by[a.zone].st)) by[a.zone] = { st, what: a.what || a.name || 'broken bone' };
        }
        const out = [];
        for (const [z, b] of Object.entries(by)) {
            const side = z.startsWith('l_') ? 'l' : 'r', base = AT[side === 'l' ? 'r_' + z.slice(2) : z];
            if (!base) continue;
            const [x, y, r] = side === 'l' ? [200 - base[0], base[1], 180 - base[2]] : base;
            const word = { raw: 'broken, not set', splint: 'broken, splinted', mend: 'broken, mending', crooked: 'healed crooked' }[b.st];
            out.push(`<g class="brk ${b.st}" transform="translate(${x} ${y}) rotate(${r})"><title>${pEsc(hlZn(z))}: ${word} (${pEsc(b.what)})</title>`
                + '<path class="gap" d="M-6.5 0H6.5"/><path class="crack" d="M-6 -1.2L-3 1.3L-.5 -1.4L2 1.2L4.5 -1L6.5 .6"/><path class="chip" d="M-2 -3.6l1.3 1.7M2.4 3.4l-1-1.7"/>'
                + (b.st === 'splint' ? '<rect class="spl" x="-1" y="-8.5" width="1.8" height="17" rx=".8" transform="translate(-7 0)"/><rect class="spl" x="-1" y="-8.5" width="1.8" height="17" rx=".8" transform="translate(7 0)"/>' : '')
                + (b.st === 'crooked' ? '<path class="kink" d="M0 -9L2.4 0L0 9"/>' : '') + '</g>');
        }
        return out.length ? `<g class="breaks">${out.join('')}</g>` : '';
    }
    let hlMaskN = 0;
    function hlOrganSvg(H, female) {
        const out = [];
        const OS = female ? HL_ORGAN_SHAPE_F : HL_ORGAN_SHAPE;
        for (const o of H.organs || []) {
            const shape = (o.key === 'horns' && H.bio && H.bio.dragon && OS.horns_dragon) || OS[o.key];
            if (!shape) continue;
            if (o.key === 'horns' && o.status === 'hidden') continue;           // tucked away: nothing to draw
            const bad = !!HL_ORGAN_COLOR[o.status];
            out.push(`<g class="org${o.special ? ' special' : ''}${bad ? ' bad' : ''}${o.status === 'out' ? ' out' : ''}" style="${bad ? `--oc:${HL_ORGAN_COLOR[o.status]}` : ''}"><title>${o.label}: ${o.status === 'ok' ? 'fine' : o.status}</title>${shape}</g>`);
        }
        return out.join('');
    }
    function hlBodySvg(H, selected) {
        if (H.bio && H.bio.plan === 'slime') {
            // a slime in its own shape: one body, and the core inside it
            const worst = H.affl.map(hlStatusOf).sort((a, b) => HL_RANK.indexOf(a) - HL_RANK.indexOf(b))[0] || null;
            const lbl = `Body${worst ? ': ' + HL_STATUS_WORD[worst] : ': fine'}`;
            return '<svg viewBox="0 0 200 290" class="hlmap" role="group" aria-label="Your body: press it to see its wounds">'
                + '<defs><filter id="hlglow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>'
                + '<rect class="bg" x="0" y="0" width="200" height="290" rx="10"/><g class="grid">' + Array.from({ length: 13 }, (_, i) => `<path d="M0 ${i * 24 + 6}H200"/>`).join('') + '</g>'
                + '<path class="gelmap" d="M12 252C10 192 48 146 100 144C152 146 190 192 188 252C140 262 60 262 12 252Z"/>'
                + `<g class="hz slimez${worst ? ' hurt' : ''}${selected === 'chest' ? ' sel' : ''}" data-zone="chest" tabindex="0" role="button" aria-label="${lbl}" style="${worst ? `--hz:${HL_COLOR[worst]}` : ''}"><title>${lbl}</title><path d="M12 252C10 192 48 146 100 144C152 146 190 192 188 252C140 262 60 262 12 252Z"/></g>`
                + H.affl.slice(0, 8).map((a, i) => `<circle class="slimewound" cx="${[72, 128, 100, 44, 156, 84, 116, 100][i]}" cy="${[196, 200, 170, 230, 232, 244, 244, 160][i]}" r="${4 + Math.min(3, a.sev || 0) * 1.6}" style="--wc:${HL_COLOR[hlStatusOf(a)]}"><title>${pEsc(a.text)}</title></circle>`).join('')
                + `<g transform="translate(0,128)">${hlOrganSvg({ organs: (H.organs || []).filter(o => o.key === 'core') })}</g></svg>`;
        }
        const byZone = {};
        for (const a of H.affl) if (a.zone) {
            const st = hlStatusOf(a);
            if (!byZone[a.zone] || HL_RANK.indexOf(st) < HL_RANK.indexOf(byZone[a.zone])) byZone[a.zone] = st;
        }
        const locked = new Set(H.locks.flatMap(l => l.zones || (l.zone ? [l.zone] : [])));
        const female = H.figure === 'female' && !(H.bio && (H.bio.quad || H.bio.slime));
        const SH = female ? HL_SHAPES_F : HL_SHAPES;
        const back = (z) => /wing/.test(z) || z === 'tail';
        const zones = Object.keys(SH).filter(z => (!/wing/.test(z) || H.bio.wings) && (z !== 'tail' || H.bio.tail)).sort((a, b) => back(b) - back(a));
        const DRG = H.bio && H.bio.dragon ? HL_DRAGON : null;
        const shp = (z) => (DRG && DRG[z]) || SH[z];
        // a part that is gone (cut off, torn off, beheaded) is drawn as missing, unless a prosthetic took its place
        const gone = new Set((H.affl || []).filter(a => a.kind === 'amputated' && !a.prosthetic && a.zone).flatMap(a => {
            const z = a.zone, s0 = z.slice(0, 2);
            return /_(upper_arm)$/.test(z) ? [z, s0 + 'forearm', s0 + 'hand'] : /_forearm$/.test(z) ? [z, s0 + 'hand'] : /_thigh$/.test(z) ? [z, s0 + 'shin', s0 + 'foot'] : /_shin$/.test(z) ? [z, s0 + 'foot'] : z === 'head' ? ['head'] : [z];
        }));
        const label = (z) => { const n = hlZn(z); const st = byZone[z]; return `${n}${st ? ': ' + HL_STATUS_WORD[st] : ': fine'}`; };
        const shape = (z) => `<g class="hz${byZone[z] ? ' hurt' : ''}${gone.has(z) ? ' gone' : ''}${selected === z ? ' sel' : ''}" data-zone="${z}" tabindex="0" role="button" aria-label="${label(z)}${gone.has(z) ? ' (gone)' : ''}" style="${byZone[z] ? `--hz:${HL_COLOR[byZone[z]]}` : ''}"><title>${label(z)}${gone.has(z) ? ' \u2014 gone' : ''}</title>${shp(z)}</g>`;
        const lockMarks = [...locked].map(z => { const c = HL_LOCK_AT[z]; return c ? `<text class="lockmark" x="${c[0]}" y="${c[1]}" aria-hidden="true">🔒</text>` : ''; }).join('');
        const undead = H.bio.undead;
        return `<svg viewBox="0 0 200 290" class="hlmap${undead ? ' undead' : ''}" role="group" aria-label="Your body: press a part to see its wounds">`
            + '<defs><filter id="hlglow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>'
            + '<rect class="bg" x="0" y="0" width="200" height="290" rx="10"/><g class="grid">' + Array.from({ length: 13 }, (_, i) => `<path d="M0 ${i * 24 + 6}H200"/>`).join('') + '</g>'
            + (gone.size ? `<mask id="hlbm${++hlMaskN}"><g fill="#fff" stroke="#fff" stroke-width="2">${zones.filter(z => !gone.has(z)).map(shp).join('')}</g></mask>` : '')
            + `<g class="flesh">${zones.filter(z => !gone.has(z)).map(shp).join('')}</g>${gone.size ? `<g mask="url(#hlbm${hlMaskN})">${female ? HL_BONES_F : HL_BONES}</g>` : (female ? HL_BONES_F : HL_BONES)}<g class="zones">${zones.map(shape).join('')}</g>${hlArterySvg(H, female)}${hlBreakSvg(H, female, gone)}<g class="organs">${hlOrganSvg(gone.size ? { ...H, organs: (H.organs || []).filter(o => !gone.has(o.zone)) } : H, female)}</g>${lockMarks}</svg>`;
    }
    const HL_ZONE_FE = { head: 'Head', neck: 'Neck', chest: 'Chest', stomach: 'Stomach', pelvis: 'Hips', l_upper_arm: 'Left upper arm', l_forearm: 'Left forearm', l_hand: 'Left hand', r_upper_arm: 'Right upper arm', r_forearm: 'Right forearm', r_hand: 'Right hand',
        l_thigh: 'Left thigh', l_shin: 'Left shin', l_foot: 'Left foot', r_thigh: 'Right thigh', r_shin: 'Right shin', r_foot: 'Right foot', l_wing: 'Left wing', r_wing: 'Right wing', tail: 'Tail' };
    // four-legged bodies: the chart's arms are the forelegs
    let hlQuad = false, hlSlime = false;
    const hlZn = (z) => { if (hlSlime) return 'Body'; const n = HL_ZONE_FE[z] || z; return hlQuad ? n.replace('upper arm', 'foreleg (upper)').replace('forearm', 'foreleg').replace('hand', 'forepaw').replace('thigh', 'hind leg (upper)').replace('shin', 'hind leg').replace('foot', 'hind paw') : n; };
    const HL_LOCK_AT = { head: [100, 30], chest: [100, 82], l_shin: [140, 238], r_shin: [60, 238], l_forearm: [158, 130], r_forearm: [42, 130], l_hand: [158, 165], r_hand: [42, 165], l_wing: [180, 70], r_wing: [20, 70], l_foot: [140, 278], r_foot: [60, 278] };
    const HL_DEPTH_WORDS = [['none', 'None: the wounds only, no locks and no meters'], ['light', 'Light: wounds and the locks only'], ['medium', 'Medium: + blood, water, food, sleep, sanity, cold and heat, sickness'], ['heavy', 'Heavy: + stamina, strain, stress'], ['custom', 'Custom: you set each part below']];
    function hlTrayRows(H) {
        if (!H.tray || !H.tray.length) return null;
        const target = (state.hlZone && H.affl.find(a => a.zone === state.hlZone)) || H.affl.find(a => a.bleed) || H.affl.find(a => a.state === 'raw') || H.affl[0] || null;
        const where = target && target.zone ? hlZn(target.zone).toLowerCase() : null;
        const needsWound = new Set(['bandage', 'clean', 'splint', 'tourniquet', 'stitch', 'remove_object', 'healed_by_magic']);
        const say = (t) => ({ bandage: `I bandage my ${where} with the ${t.item}.`, clean: `I clean the wound on my ${where} with the ${t.item}.`, splint: `I splint my ${where} with the ${t.item}.`, tourniquet: `I tie the ${t.item} tight above the wound on my ${where}.`,
            stitch: `I stitch the wound on my ${where} with the ${t.item}.`, remove_object: `I work what is stuck in my ${where} out with the ${t.item}.`, healed_by_magic: `I use the ${t.item} on my ${where}.`,
            painkiller: `I take the ${t.item}.`, drink: `I drink from the ${t.item}.`, eat: `I eat the ${t.item}.` })[t.act];
        const btns = H.tray.filter(t => !needsWound.has(t.act) || where).map(t => h('button', { class: 'rpgc-btn', title: say(t),
            onclick: () => send({ type: 'health_edit', chatId: state.chatId, op: 'care', act: t.act === 'drink' ? 'drank' : t.act === 'eat' ? 'ate' : t.act, where: needsWound.has(t.act) ? where : '', say: say(t) }) },
            `${t.label}${needsWound.has(t.act) ? ` — ${where}` : ''}`, h('small', null, ` (${t.item})`)));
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
            gone.length ? h('p', { class: 'rpgc-note' }, h('b', null, 'Lost for good: '), gone.map(a => a.zone ? hlZn(a.zone).toLowerCase() : a.text).join(', ')) : null);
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
        const save = () => { send({ type: 'health_edit', chatId: state.chatId, op: 'measure', values: { ...vals }, form: M.form || undefined }); state.hlMeasEdit = false; state.hlMeasVals = {}; };
        return h('div', { class: 'rpgc-set' }, h('h5', null, 'Your measurements', M.form ? ` · in ${M.form}` : ''),
            h('div', { class: 'rpgc-hlmeas' }, ...cells),
            h('div', { class: 'rpgc-row' }, editing ? h('button', { class: 'rpgc-btn primary', onclick: save }, 'Save') : h('button', { class: 'rpgc-btn', onclick: () => { state.hlMeasEdit = true; state.hlMeasVals = {}; render(); } }, 'Edit'),
                editing ? h('button', { class: 'rpgc-btn', onclick: () => { state.hlMeasEdit = false; state.hlMeasVals = {}; render(); } }, 'Cancel') : null),
            editing ? h('p', { class: 'rpgc-note' }, `Type ${imp ? '5 ft 9, 69 in or 154 lb' : '175, 1.75 m or 62 kg'}; any unit works. Empty clears it. A line the HUD prints (Height:, Weight:, Measurements:) always wins.`) : null,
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
    function renderHealth() {
        const H = state.hms && state.hms.health;
        if (!H || (sysCfg().health || {}).enabled === false) return null;
        hlQuad = !!(H.bio && H.bio.quad);
        hlSlime = !!(H.bio && H.bio.plan === 'slime');
        const out = [];
        // how alive you are, and how long the blood lasts; then what is gone, loud
        if (H.vital && H.vital.rank >= 1 && (!H.cfg || H.cfg.vital !== false)) out.push(h('div', { class: `rpgc-vitality v${H.vital.rank}`, role: 'status' },
            h('span', { class: 'steps', 'aria-hidden': 'true' }, ...[1, 2, 3, 4].map(i => h('i', { class: i <= H.vital.rank ? 'on' : '' }))),
            h('b', null, H.vital.word), H.vital.clock != null ? h('span', { class: 'clock' }, ` ⏱ ${hlClock(H.vital.clock)}`) : null,
            H.vital.why && H.vital.why.length ? h('small', null, H.vital.why.join(' · ')) : null));
        if (H.gone && H.gone.length) out.push(h('div', { class: 'rpgc-hlgone', role: 'note' }, ...H.gone.map(g => h('div', null, g))));
        if (H.shape && H.shape.form !== 'own') out.push(h('p', { class: 'rpgc-note' }, `In ${H.shape.formLabel || 'another form'} now: the chart shows this shape (the Race card sets it).`));
        if (hlQuad) out.push(h('p', { class: 'rpgc-note' }, 'A four-legged body, drawn on the chart: the arms are your forelegs.'));
        if (hlSlime) out.push(h('p', { class: 'rpgc-note' }, 'A slime: one body of jelly and a core. Every wound lands on the one body.'));
        out.push(h('p', { class: 'rpgc-note' }, H.mode === 'read' ? 'Read from the HUD: the bot keeps your wounds and conditions. This card adds none; it shows what they mean for your body.' : 'Kept by the extension from the story: the injuries, a short note of what happened to your body, and the clock on the HUD.'));
        const youP = state.hms && state.hms.you;
        if (youP && youP.hpHidden && youP.hpHidden.length) out.push(h('p', { class: 'rpgc-note' }, `${youP.hpHidden.join(', ')} is not shown in this world: your body is your health here. (Settings → Body & health → HP.)`));
        const map = h('div', { class: 'rpgc-hlmap' + (H.bio && H.bio.undead ? ' undead' : '') + (H.bio && H.bio.bones === false ? ' nobones' : '') + (H.bio && H.bio.slime ? ' gel' : '') });
        map.innerHTML = hlBodySvg(H, state.hlZone || null);
        const pick = (z) => { state.hlZone = state.hlZone === z ? null : z; render(); };
        map.addEventListener('click', (e) => { const g = e.target.closest && e.target.closest('[data-zone]'); if (g) pick(g.getAttribute('data-zone')); });
        map.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; const g = e.target.closest && e.target.closest('[data-zone]'); if (g) { e.preventDefault(); pick(g.getAttribute('data-zone')); } });
        const capRow = (c) => h('div', { class: 'rpgc-hlcap' + (c.value < 30 ? ' crit' : c.value < 70 ? ' low' : '') , title: c.why.length ? `Lowered by: ${c.why.join(', ')}` : 'Not lowered' },
            h('span', { class: 'lbl' }, c.name), h('span', { class: 'bar', role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(c.value), 'aria-label': `${c.name} ${c.value}%` }, h('i', { style: `width:${c.value}%` })),
            h('span', { class: 'val' }, `${c.value}%`), c.why.length && c.value < 100 ? h('small', { class: 'why' }, c.why.join(', ')) : null);
        const meter = (m) => h('span', { class: 'rpgc-chip rpgc-hlmeter' + (m.bad ? ' hot' : ''), title: m.key === 'pain' && m.raw !== m.value ? `Felt ${m.value}% (really ${m.raw}%)` : m.key === 'sanity' ? '100 is sane, 0 is lost to madness' : null }, `${m.name} ${m.value}${m.unit || '%'}${m.word ? ` \u00B7 ${m.word}` : ''}`);
        out.push(h('div', { class: 'rpgc-hlbody' }, map, h('div', { class: 'rpgc-hlside' },
            h('div', { class: 'rpgc-hlcaps' }, ...H.capacities.map(capRow)),
            H.meters.length || H.temp ? h('div', { class: 'rpgc-row rpgc-hlmeters' }, ...H.meters.map(meter),
                H.temp ? h('span', { class: 'rpgc-chip rpgc-hlmeter' + (H.temp.word ? ' hot' : ''), title: `Feels like, here${H.temp.inside ? ' (indoors takes the edge off)' : ''}. ${H.temp.coldMin ? `${H.temp.coldMin} min in the cold. ` : ''}${H.temp.heatMin ? `${H.temp.heatMin} min in the heat.` : ''}`.trim() },
                    `🌡 ${Math.round(H.temp.feels)}°C${H.temp.wet ? ' · wet' : ''}${H.temp.word ? ` · ${H.temp.word}` : ''}`) : null) : null,
            !(H.bio && (H.bio.quad || H.bio.slime)) ? h('button', { class: 'rpgc-mini', title: 'Which body chart (Settings → Body & health)', onclick: () => { const c = (S().hmsSystems = S().hmsSystems || {}); c.health = c.health || {}; c.health.figure = H.figure === 'female' ? 'male' : 'female'; saveSettings(); } },
                H.figure === 'female' ? '♀ Female chart' : '♂ Male chart', H.figureSrc === 'hud' ? ' (from the HUD)' : '') : null,
            H.buffs.length ? h('div', { class: 'rpgc-row' }, ...H.buffs.map(b => h('span', { class: 'rpgc-chip ok', title: b.text }, `💊 ${b.name} · ${b.left} min`))) : null)));
        if (H.locks.length) out.push(h('div', { class: 'rpgc-hllocks', role: 'note' }, h('b', null, '🔒 What your body cannot do'), h('ul', null, ...H.locks.map(l => h('li', null, l.text))),
            h('small', null, 'Structure, not pain: no painkiller, adrenaline or willpower lifts these. The story is told so.')));
        if (H.misery.length) out.push(h('div', { class: 'rpgc-set' }, h('h5', null, 'Hurting'), h('ul', { class: 'rpgc-wlist' }, ...H.misery.map(m => h('li', null, m)))));
        const list = H.affl.filter(a => !state.hlZone || a.zone === state.hlZone);
        out.push(h('div', { class: 'rpgc-set' }, h('h5', null, state.hlZone ? `${hlZn(state.hlZone)} (${list.length})` : `Wounds (${H.affl.length})`,
            state.hlZone ? h('button', { class: 'rpgc-mini', onclick: () => pick(state.hlZone) }, 'Show all') : null),
            list.length ? h('ul', { class: 'rpgc-list rpgc-hlwounds' }, ...list.map(a => { const st = hlStatusOf(a); return h('li', { style: `--hz:${HL_COLOR[st]}` },
                h('span', { class: 'dot', 'aria-hidden': 'true' }), h('span', { class: 'grow' }, h('b', null, a.zone ? hlZn(a.zone) : 'Body'), ' — ', a.text),
                // a bleeding wound says how hard in its one chip; a tended wound that bleeds again gets a second
                st === 'bleed' && a.bleed ? h('span', { class: 'rpgc-chip hot' }, ['', 'light bleed', 'bleeding', 'heavy bleed', 'ARTERIAL'][a.bleed]) : h('span', { class: 'rpgc-chip' }, HL_STATUS_WORD[st]),
                a.bleed && st !== 'bleed' ? h('span', { class: 'rpgc-chip hot' }, ['', 'light bleed', 'bleeding', 'heavy bleed', 'ARTERIAL'][a.bleed]) : null,
                a.artery ? h('span', { class: 'rpgc-chip hot', title: a.artery.junction ? 'A tourniquet cannot go here: pressure and packing' : 'A tourniquet above it stops it' }, `♥ ${a.artery.label}`) : null,
                a.prosthetic ? h('span', { class: 'rpgc-chip' + (a.prosthetic.broken ? ' hot' : '') }, `${a.prosthetic.kind}${a.prosthetic.broken ? ' · broken' : ''}`) : null,
                a.venom ? h('span', { class: 'rpgc-chip hot' }, 'venom') : null,
                a.dressing && a.dressing !== 'none' && a.dressing !== 'splint' ? h('span', { class: 'rpgc-chip' + (a.dressing === 'dirty' ? ' hot' : '') }, a.dressing === 'clean' ? 'clean dressing' : a.dressing) : null,
                a.fresh ? h('span', { class: 'rpgc-chip hot', title: 'Sprinting, jumping or a hit tears it open' }, 'fresh') : null,
                a.lodged ? h('span', { class: 'rpgc-chip hot' }, 'something inside') : null,
                ...(hlInjOn(H) && hlInjOf(a) ? hlInjLines(hlInjOf(a)) : []),
                // fix a ghost injury by hand: the story is told on the next reply
                h('span', { class: 'rpgc-hlfix' },
                    ...(hlInjOn(H) && hlInjOf(a) ? hlInjButtons(hlInjOf(a)) : []),
                    a.kind === 'amputated' && a.limb ? hlProsSelect(H, a) : null,
                    a.state === 'raw' && a.kind !== 'amputated' ? h('button', { class: 'rpgc-mini', title: 'Mark it treated (bandaged, splinted)', onclick: hlMark(H, a, 'treated', 'treat', `${a.zone ? hlZn(a.zone) : 'The'} wound (${a.text}) has been treated.`) }, 'Treated') : null,
                    a.kind !== 'amputated' ? h('button', { class: 'rpgc-mini', title: 'Mark it healed: it leaves the body', onclick: hlMark(H, a, 'healed', 'heal', `${a.zone ? hlZn(a.zone) : 'The'} wound (${a.text}) is healed now.`) }, 'Healed') : null)); })) : (state.hlZone ? h('p', { class: 'rpgc-note' }, 'Nothing wrong here.') : emptyState('wounds', 'No wounds.')),
            state.hlZone ? null : hlScarRows(),
            // FT-4: add a wound by hand (where the extension keeps the body; a HUD that keeps wounds owns them)
            H.mode !== 'read' && state.injuries && state.injuries.on && !state.injuries.hudOwns ? h('div', null, ...injAddRow(state.injuries)) : null,
            H.ops && H.ops.some(o => o.mark) ? h('p', { class: 'rpgc-note' }, 'Marked by hand: ', H.ops.filter(o => o.mark).slice(-2).map(o => o.say).join(' '), ' ', h('button', { class: 'rpgc-mini', onclick: () => send({ type: 'health_edit', chatId: state.chatId, op: 'undo' }) }, 'Undo the last')) : null));
        if (H.mode === 'read' && H.conds && H.conds.length) out.push(h('div', { class: 'rpgc-set' }, h('h5', null, 'Conditions on the HUD'), h('div', { class: 'rpgc-row' }, ...H.conds.map(c => h('span', { class: 'rpgc-chip' + (c.read ? ' warm' : '') }, c.name, c.stage ? ` · ${c.stage}` : '')))));
        const orgs = hlOrganRows(H);
        if (orgs) out.push(orgs);
        const tray = hlTrayRows(H);
        if (tray) out.push(tray);
        const meas = hlMeasureRows(H);
        if (meas) out.push(meas);
        if (H.bio && (H.bio.undead || !H.bio.bleeds || !H.bio.bones)) out.push(h('p', { class: 'rpgc-note' }, `Your race (${H.race || 'your body'}): ${[!H.bio.bleeds ? 'no blood to lose' : null, !H.bio.pains ? 'feels no pain' : null, !H.bio.eats ? 'no hunger or thirst' : null, !H.bio.tires ? 'never tires' : null, !H.bio.bones ? 'no bones to break' : null].filter(Boolean).join(', ')}.`));
        const sum = H.locks.length ? `${H.locks.length} lock${H.locks.length === 1 ? '' : 's'}` : H.affl.length ? `${H.affl.length} wound${H.affl.length === 1 ? '' : 's'}` : 'fine';
        return section('health', 'Body & health', state.open, `${sum}${H.felt ? ` · pain ${H.felt}%` : ''}`, ...out);
    }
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
        const judged = !!L.mode;                    // the HUD says what you can use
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
        ['Trackers', [['You', 'hmsSystems.you.enabled'], ['Magic', 'hmsSystems.magic.enabled'], ['Spell list (in Magic)', 'hmsSystems.magic.spellList'], ['Powers (in Magic)', 'hmsSystems.magic.powers'], ['Body & health (in You)', 'hmsSystems.health.enabled'], ['Race card (in You)', 'hmsSystems.you.race'], ['On you (in You)', 'showOnYou'], ['Statuses (in People)', 'hmsSystems.statuses.enabled'], ['Party bodies (in People)', 'hmsSystems.party.trackBody'], ['Study a spell', 'hmsSystems.magic.study'], ['Party (in People)', 'hmsSystems.party.enabled'], ['People', 'hmsSystems.relations.enabled'], ['Gates (in People)', 'hmsSystems.gates.enabled'], ['Profiles (people without a card)', 'hmsSystems.characters.profiles'], ['Phone', 'hmsSystems.comms.enabled'],
            ['Vitals (in You)', 'hmsSystems.vitals.enabled'], ['Wounds', 'hmsSystems.body.wounds'], ['Conditions', 'hmsSystems.body.conditions'], ['Abilities', 'hmsSystems.abilities.enabled'], ['Quest details', 'hmsSystems.quests.details'], ['Survival clock', 'hmsSystems.survival.enabled', false]]],
        ['Story tools', [['Fights', 'encounterSettings.enabled'], ['Present characters (in People)', 'showCharacterThoughts'], ['Quests', 'showQuests'], ['D&D', 'dnd.enabled'], ['Weather', 'enableDynamicWeather', false], ['Portraits', 'enableAvatars', false], ['Thoughts in chat', 'showThoughtsInChat', false], ['Atlas (the location book)', 'showAtlas'], ['Chronicle', 'chronicle.enabled'], ['New game builder', 'showNewGame'], ['OOC guide', 'showOoc']]],
        ['Minds (from FrankenSIM)', [['Minds and feelings', 'hmsSystems.minds.enabled'], ['Agendas', 'hmsSystems.minds.agendas'], ['Who knows what', 'hmsSystems.minds.knowledge'], ['Chekhov\u2019s gun', 'hmsSystems.minds.chekhov'], ['Building maps', 'hmsSystems.minds.buildings']]],
        ['Extras', [['World card', 'worldCard'], ['Atlas (in Map)', 'showAtlas'], ['Picture prompt (in Story)', 'showPicPrompt'], ['Injuries', 'hmsSystems.injuries.enabled'], ['Chapters', 'chapters.enabled'], ['Lorebook context', 'lore.enabled'], ['Long-term memory', 'memory.enabled'], ['Test zone button', 'uiTestZone'], ['Recover a HUD from the model\u2019s thinking', 'recoverFromThinking']]]
    ];
    /** Which settings section holds the details of a module switch. */
    function modSection(path) {
        const p = String(path);
        const T = [[/^showAtlas$|^hmsSystems\.plans\./, 's-maps'], [/^hmsSystems\.(magic|abilities)\./, 's-magic'], [/^hmsSystems\.health\./, 's-health'], [/^hmsSystems\.minds\./, 's-minds'], [/^hmsSystems\.gates|^gates\./, 's-gates'], [/^hmsSystems\.quests/, 's-quests'], [/^hmsSystems\.characters/, 's-characters'], [/^hmsSystems\./, 's-hmssys'], [/^encounterSettings\./, 's-enc'], [/^dnd\./, 's-dnd'],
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
        const wrap = h('div', { class: 'rpgc-guide' });
        if (!find) wrap.appendChild(perchCard('Hi, I am Perch', 'This is the guide. Short words, one thing at a time. Use the box above to find something.'));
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
        const inc = h('input', { type: 'checkbox', 'aria-label': 'Include the latest reply' });
        const out = h('textarea', { rows: '6', readonly: true, 'aria-label': 'Bug report', placeholder: 'Your report appears here.', style: 'width:100%;font-family:ui-monospace,monospace;font-size:11px' });
        state.diagTarget = out;
        return section('s-help', 'Help & bug report', closedByDefault('s-help'), state.version ? 'v' + state.version : null,
            h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn primary', onclick: () => { state.view = 'guide'; render(); } }, 'Open the guide'), h('span', { class: 'rpgc-note' }, 'How the bot, the HMS Reporter preset and this panel fit together, and what every card and setting does.')),
            h('p', { class: 'rpgc-note' }, h('b', null, 'How it fits together. '), 'In an HMS chat the World State is your bot\u2019s own HUD, read line by line: pin a line to keep it, and the guard flags a line that vanishes. The cards below read the same HUD \u2014 You, the world card for your bot, People, Quests and the rest. Fights: Immersive keeps you in the chat with the panel as the tracker; Turn-based opens the D&D window. Chapters keep summaries of the story so far. The Test zone is a practice chat that costs no tokens in Demo. Anything you do not use can be switched off under Modules.'),
            h('p', { class: 'rpgc-note credit' }, h('b', null, 'Thanks. '), 'Minds, agendas, who knows what, Chekhov\u2019s gun and building maps are ported from FrankenSIM 4 Mini by Wireless (Ryah), with permission. TFDY (Tenderness, Fury, Dread, Yearning) is by Pyropia.'),
            h('p', { class: 'rpgc-note credit' }, h('b', null, 'Made by Perch (TenderTriper). '), 'A creator on Janitor AI, and the host of the Discord server The Appa Stand. ',
                h('a', { href: 'https://janitorai.com/profiles/cc9e471a-d758-4147-8cd9-be31afa1995a_profile-of-tender-triper', target: '_blank', rel: 'noopener noreferrer' }, 'Janitor AI profile'), ' \u00B7 ',
                h('a', { href: 'https://discord.gg/k6DQPYQMFY', target: '_blank', rel: 'noopener noreferrer' }, 'The Appa Stand on Discord'), '. More in the guide, part 13: Credits.'),
            h('p', { class: 'rpgc-note credit' }, h('b', null, 'Cleanup, bug hunt and fixes by ✨ [HΛLF_RΞDΛCTΞD] (@innsaute). '), 'Bug reports, feature ideas and the iPhone tests by KordyInsie [世界xx] (@worldxx7686).'),
            h('p', { class: 'rpgc-note' }, 'Found a bug? Copy a report and paste it in the Discord (The Appa Stand). It holds the version, your settings, what the extension read from the latest reply and recent problems \u2014 no chat text unless you tick the box.'),
            h('label', { class: 'rpgc-row' }, inc, h('span', null, 'Include the latest reply')),
            h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn primary', onclick: () => send({ type: 'diagnostics', chatId: state.chatId, includeReply: inc.checked }) }, 'Copy bug report')),
            out);
    }
    function onDiagnostics(msg) {
        const txt = '```json\n' + JSON.stringify({ ...msg.report, browser: navigator.userAgent, panel: S()?.uiPanelMode || 'drawer', theme: S()?.uiTheme || 'host' }, null, 1) + '\n```';
        if (state.diagTarget) state.diagTarget.value = txt;
        try { navigator.clipboard.writeText(txt).then(() => { state.status = { kind: 'ok', text: 'Bug report copied. Paste it in the Discord.' }; render(); }, () => {}); } catch { /* shown in the box */ }
    }

