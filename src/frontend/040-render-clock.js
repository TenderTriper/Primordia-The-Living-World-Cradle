    // ── rendering ──
    let pendingRender = false;
    let deferredEl = null;
    /** One card that fails to draw costs only itself: the rest of the panel still shows the new state (FE-1). */
    function safe(fn) {
        try { return fn(); } catch (e) {
            try { console.error('[RPG Companion] a card could not be drawn (' + (fn && fn.name) + ')', e); } catch { /* no console */ }
            return h('p', { class: 'rpgc-note' }, 'This card could not be shown. The details are in the browser console.');
        }
    }
    // FE-3 / FE-4: a repaint waits only for a text field the user has typed into and not yet sent. The panel may live in the
    // pop-out window, so the focus is read from the panel's own document.
    const textFieldTypes = /^(text|search|number|url|email|tel|password|date|datetime-local|time|month|week)?$/i;
    const isTextField = (el) => !!el && (el.isContentEditable || el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && textFieldTypes.test(el.getAttribute('type') || '')));
    const fieldValue = (el) => (el.isContentEditable ? el.textContent : el.value);
    root.addEventListener('focusin', (e) => { if (isTextField(e.target)) e.target.__rpgcV0 = fieldValue(e.target); });
    // Enter in a field means "send it": what is in the box is no longer unsent, so the answer can be drawn at once.
    root.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && isTextField(e.target) && !e.isComposing) { const t = e.target; setTimeout(() => { t.__rpgcV0 = fieldValue(t); }, 0); } });
    function userTyping() {
        const a = root.ownerDocument.activeElement;
        return !!a && root.contains(a) && isTextField(a) && fieldValue(a) !== (a.__rpgcV0 === undefined ? fieldValue(a) : a.__rpgcV0);
    }
    // FE-6: what the last paint was made from, so an unchanged push can skip repainting.
    let paintSig = null;
    let shownView = null;   // the view the last paint showed (MOB-8)
    function stateSig() {
        try {
            return JSON.stringify([state.chatId, state.view, state.sandbox, state.settings, state.data, state.userName, state.busy, state.status, state.locks, state.checkpoint,
                state.encounterActive, state.encounter, state.encounterBusy, state.encounterNotice, state.song, state.hms, state.extras, state.sandboxInfo, state.cost, state.lore, state.dnd,
                state.version, state.paletteDefault, state.chapters, state.chronicle, state.newGame, state.ooc, state.world, state.plotView, state.injuries, state.hudSheet,
                state.immersive, state.immBusy, state.avatars]);
        } catch { return null; }
    }
    function render(fromBackend = false) {
        root.className = 'rpgc' + themeClass() + (panelMode() === 'wide' ? ' rpgc-is-wide' : '');
        if (encModal) encModal.root.className = 'rpgc rpgc-enc' + themeClass();
        themeSurfaces();   // M1: the wide window, the floating panel, the round buttons and the modals take the theme too
        const active = root.ownerDocument.activeElement;
        if (fromBackend && userTyping()) {
            // Repaint would blow away what the user is typing. Defer it until they leave the field,
            // but the incoming state was already applied, so nothing is lost.
            pendingRender = true;
            if (deferredEl !== active) {
                deferredEl = active;
                // After a tap on another control the repaint waits a moment, so that tap is not lost to a replaced button.
                const flush = (ev) => { deferredEl = null; if (pendingRender) { pendingRender = false; setTimeout(() => render(true), ev && ev.relatedTarget && root.contains(ev.relatedTarget) ? 350 : 0); } };
                active.addEventListener('blur', flush, { once: true });
            }
            return;
        }
        pendingRender = false;
        deferredEl = null;
        if (tornDown) return;    // a late timer after the extension was switched off (MOB-14)
        const newView = shownView !== null && shownView !== state.view;
        shownView = state.view;
        const scroll = tab.root.scrollTop;
        const wb = root.querySelector('.rpgc-wbody'), wscroll = wb ? wb.scrollTop : 0;
        const kids = (state.view === 'settings' ? renderSettings() : state.view === 'guide' ? renderGuide() : state.view === 'sandbox' ? renderSandbox() : renderTrackers()).filter(Boolean);   // a switched-off card is simply absent
        root.replaceChildren(...(panelMode() === 'wide' ? wideFrame(kids) : kids));
        tab.root.scrollTop = scroll;
        const nb = root.querySelector('.rpgc-wbody');
        if (nb) nb.scrollTop = state.wideScroll === 0 ? 0 : wscroll;
        state.wideScroll = null;
        // MOB-8: a view that was not showing starts at its top, not where the last one was scrolled to (the host's scroller keeps its offset)
        if (newView && panelMode() !== 'wide' && root.scrollIntoView) { try { root.scrollIntoView({ block: 'start' }); } catch { /* optional */ } }
        paintSig = stateSig();
        if (wideLaunch) paintLaunch();
        syncPerchButton();
        updateWeather();
    }

    // Perch, the mascot of TenderTriper (Perch): a small picture kept inside the file, so it needs no network.
    const PERCH_S = 'data:image/webp;base64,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';
    const PERCH_L = 'data:image/webp;base64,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';
    const perchOn = () => S()?.uiMascot !== false;
    function perchCard(title, text, pic = true) {
        return h('div', { class: 'rpgc-perch-card' }, pic && perchOn() ? h('img', { src: PERCH_L, alt: 'Perch, a green fish in a top hat', loading: 'lazy' }) : null, h('div', null, h('b', null, title), h('span', { class: 'rpgc-note' }, text)));
    }
    // ───────── the clock: a face for each world, and a sky above it ─────────
    // wall: Classroom of the Elite's classroom clock (12 hours, hour and minute hands). crystal: Re:Zero's time crystal, whose
    // light changes with the hour. sundial: Mushoku Tensei, Skyrim, Dark Souls. game: Overlord's YGGDRASIL ring. astrolabe:
    // Harry Potter. digital: SCP. analog: the round 24-hour dial for anything else. All drawn from numbers only.
    const DIAL_FACES = ['analog', 'wall', 'digital', 'astrolabe', 'crystal', 'sundial', 'game', 'rune', 'bonfire', 'pixel'];
    // Every world has a clock of its own; no two share one.
    const DIAL_FACE_OF_WORLD = { cote: 'wall', scp: 'digital', rezero: 'crystal', mushoku: 'sundial', skyrim: 'rune', darksouls: 'bonfire', overlord: 'game', potter: 'astrolabe', undertale: 'pixel' };
    const DIAL_FACE_OF_THEME = { cote: 'wall', scp: 'digital', terminal: 'digital', space: 'digital', rezero: 'crystal', mushoku: 'sundial', overlord: 'game', potter: 'astrolabe', parchment: 'sundial', dnd: 'sundial', skyrim: 'rune', darksouls: 'bonfire', undertale: 'pixel' };
    function dialFace() {
        const s = S() || {};
        if (DIAL_FACES.includes(s.uiDialFace)) return s.uiDialFace;
        const w = (state.world && state.world.id) || '';
        return DIAL_FACE_OF_WORLD[w] || (!w && DIAL_FACE_OF_THEME[s.uiTheme || '']) || 'analog';
    }
    const P2 = (r, a) => [(50 + r * Math.cos(a)).toFixed(1), (50 + r * Math.sin(a)).toFixed(1)];
    /** The classroom clock: white face, twelve numbers, an hour hand and a minute hand. */
    function wallSvg(n, label) {
        const hr = Math.floor(n.minute / 60) % 24, mn = n.minute % 60;
        let ticks = '';
        for (let i = 0; i < 60; i++) {
            const a = (i * 6 - 90) * Math.PI / 180, big = i % 5 === 0;
            const [x1, y1] = P2(big ? 37.5 : 40.5, a), [x2, y2] = P2(43, a);
            ticks += `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#2a2a2e" stroke-width="${big ? 1.6 : 0.6}"/>`;
        }
        let nums = '';
        for (let i = 1; i <= 12; i++) { const [x, y] = P2(31.5, (i * 30 - 90) * Math.PI / 180); nums += `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="8.5" font-family="'Helvetica Neue', Arial, sans-serif" fill="#1e1e22">${i}</text>`; }
        const ha = (((hr % 12) + mn / 60) * 30 - 90) * Math.PI / 180, ma = (mn * 6 - 90) * Math.PI / 180;
        const [hx, hy] = P2(21, ha), [mx, my] = P2(33, ma), [tx, ty] = P2(-6, ma);
        return `<svg viewBox="0 0 100 100" role="img" aria-label="${label}"><circle cx="50" cy="50" r="47" fill="#2a2a2e"/><circle cx="50" cy="50" r="44.5" fill="#fbfbfa" style="stroke:var(--hud-accent,#e0538f)" stroke-width="1.6"/>`
            + `${ticks}${nums}<text x="50" y="66" text-anchor="middle" font-size="5.5" font-family="Arial, sans-serif" fill="#8a8a90" letter-spacing=".08em">${hr < 12 ? 'AM' : 'PM'}</text>`
            + `<path d="M50 50L${hx} ${hy}" stroke="#1e1e22" stroke-width="3.6" stroke-linecap="round"/><path d="M${tx} ${ty}L${mx} ${my}" stroke="#1e1e22" stroke-width="2.2" stroke-linecap="round"/>`
            + `<circle cx="50" cy="50" r="2.6" style="fill:var(--hud-accent,#e0538f)"/></svg>`;
    }
    /** Re:Zero's time crystal: it glows a different colour through the day; the ring of lights counts the hours. */
    const CRYSTAL_LIGHT = { night: ['#5b4be0', '#1b1650'], dawn: ['#ffc1d6', '#e86f9e'], morning: ['#fff3b8', '#f2c14e'], noon: ['#f2fbff', '#8fd0ff'], afternoon: ['#ffd9a0', '#f0943f'], evening: ['#ff9a74', '#b8385f'], dusk: ['#c49bff', '#5d3fc9'] };
    function crystalSvg(n, label) {
        const part = skyPart(n.minute), [ca, cb] = CRYSTAL_LIGHT[part];
        const hour = Math.floor(n.minute / 60) % 24;
        let ring = '';
        for (let i = 0; i < 24; i++) { const [x, y] = P2(45, (i * 15 - 90) * Math.PI / 180); ring += `<circle cx="${x}" cy="${y}" r="${i === hour ? 2.4 : 1.2}" fill="${i <= hour ? ca : 'currentColor'}" opacity="${i === hour ? 1 : i < hour ? 0.7 : 0.25}"/>`; }
        const id = 'rpgc-cg-' + part;
        return `<svg viewBox="0 0 100 100" role="img" aria-label="${label}" style="filter:drop-shadow(0 0 7px ${ca})"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ca}"/><stop offset="1" stop-color="${cb}"/></linearGradient></defs>`
            + ring + `<polygon points="50,10 74,32 68,76 50,90 32,76 26,32" fill="url(#${id})" stroke="#ffffff" stroke-opacity=".7" stroke-width="1"/>`
            + `<path d="M50 10L50 90M26 32L50 44L74 32M32 76L50 44L68 76" fill="none" stroke="#ffffff" stroke-opacity=".45" stroke-width=".8"/>`
            + `<polygon points="50,14 60,26 50,40 40,26" fill="#ffffff" opacity=".35"/></svg>`;
    }
    /** A stone sundial: by day the shadow lies on the hour line; at night there is only the moon. */
    function sundialSvg(n, label) {
        const day = n.minute >= 360 && n.minute < 1080;
        const cx = 50, cy = 60;
        const at = (h) => (180 + (h - 6) * 15) * Math.PI / 180;
        const Q = (r, a) => [(cx + r * Math.cos(a)).toFixed(1), (cy + r * Math.sin(a)).toFixed(1)];
        let lines = '';
        const ROMAN = { 6: 'VI', 9: 'IX', 12: 'XII', 15: 'III', 18: 'VI' };
        for (let h = 6; h <= 18; h++) {
            const [x1, y1] = Q(8, at(h)), [x2, y2] = Q(h % 3 === 0 ? 34 : 31, at(h));
            lines += `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#6d5d3d" stroke-width="${h % 3 === 0 ? 1.1 : 0.5}"/>`;
            if (ROMAN[h]) { const [tx, ty] = Q(39.5, at(h)); lines += `<text x="${tx}" y="${ty}" text-anchor="middle" dominant-baseline="central" font-size="5.5" font-family="Georgia, serif" fill="#5a4a2c">${ROMAN[h]}</text>`; }
        }
        let shade = '';
        if (day) { const a = at(n.minute / 60); const [x1, y1] = Q(-2, a), [x2, y2] = Q(32, a), [x3, y3] = Q(32, a + 0.07); shade = `<polygon points="${x1},${y1} ${x2},${y2} ${x3},${y3}" fill="#2a2216" opacity=".7"/>`; }
        const moon = day ? '' : `<circle cx="50" cy="80" r="5" fill="#f2efe2"/><circle cx="52.6" cy="78.6" r="4.6" fill="#8d8065"/>`;
        return `<svg viewBox="0 0 100 100" role="img" aria-label="${label}"><circle cx="50" cy="50" r="47" fill="${day ? '#d8c8a1' : '#8d8065'}" stroke="#7a6a48" stroke-width="2"/>`
            + `<circle cx="50" cy="50" r="42.5" fill="none" stroke="#7a6a48" stroke-width=".6" opacity=".7"/>${lines}${shade}`
            + `<polygon points="${cx},${cy - 2} ${cx - 3},${cy + 3} ${cx + 3},${cy + 3}" fill="#5a4a2c"/>${moon}</svg>`;
    }
    /** YGGDRASIL's ring: the day as a gauge, twenty-four hour segments, the time in the middle. */
    function gameSvg(n, label) {
        const hour = Math.floor(n.minute / 60) % 24;
        let seg = '';
        for (let i = 0; i < 24; i++) {
            const a1 = (i * 15 - 90 + 1.5) * Math.PI / 180, a2 = ((i + 1) * 15 - 90 - 1.5) * Math.PI / 180;
            const [x1, y1] = P2(42, a1), [x2, y2] = P2(42, a2);
            seg += `<path d="M${x1} ${y1}A42 42 0 0 1 ${x2} ${y2}" fill="none" stroke="currentColor" stroke-width="5" opacity="${i < hour ? 0.85 : i === hour ? 1 : 0.18}"/>`;
        }
        let hex = '';
        for (let i = 0; i < 6; i++) { const [x, y] = P2(48, (i * 60 - 90) * Math.PI / 180); hex += `${i ? 'L' : 'M'}${x} ${y}`; }
        return `<svg viewBox="0 0 100 100" role="img" aria-label="${label}"><path d="${hex}Z" fill="none" stroke="currentColor" stroke-width="1" opacity=".55"/>${seg}`
            + `<circle cx="50" cy="50" r="31" fill="none" stroke="currentColor" stroke-width=".6" opacity=".4"/>`
            + `<text x="50" y="50" text-anchor="middle" dominant-baseline="central" font-size="15" font-weight="700" font-family="ui-monospace, Menlo, Consolas, monospace" fill="currentColor">${n.time}</text>`
            + `<text x="50" y="63" text-anchor="middle" font-size="5" letter-spacing=".2em" font-family="ui-monospace, Menlo, monospace" fill="currentColor" opacity=".7">${n.day !== null && n.day !== undefined ? 'DAY ' + Number(n.day) : 'NEW WORLD'}</text></svg>`;
    }
    /** Skyrim's rune stone: a carved stone ring, runes every three hours, an iron needle on the hour; at night the northern lights in the window. */
    const RUNES = ['M0 0V8M0 1L3 3M0 4L3 6', 'M0 8V0L3 3L0 6', 'M1.5 0V8M0 2L1.5 4L3 2', 'M0 0V8M3 0V8M0 2L3 6', 'M1.5 8V0M0 3L1.5 0L3 3', 'M0 8L1.5 0L3 8M0.6 5H2.4', 'M0 0L3 8M3 0L0 8', 'M1.5 0L3 4L1.5 8L0 4Z'];
    function runeSvg(n, label) {
        const day = n.minute >= 360 && n.minute < 1080, part = skyPart(n.minute);
        const ang = ((n.minute / 1440) * 360 + 180 - 90) * Math.PI / 180;
        let notch = '', runes = '';
        for (let i = 0; i < 24; i++) { const a = (i * 15 - 90) * Math.PI / 180, [x1, y1] = P2(i % 3 ? 43 : 41, a), [x2, y2] = P2(46, a); notch += `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#2b2e33" stroke-width="${i % 3 ? 0.8 : 1.6}"/>`; }
        for (let i = 0; i < 8; i++) { const a = (i * 45 - 90) * Math.PI / 180, [x, y] = P2(37.2, a); runes += `<path transform="translate(${(x - 1.5).toFixed(1)} ${(y - 4).toFixed(1)})" d="${RUNES[i]}"/>`; }
        const sky = { night: ['#0b1424', '#16243a'], dawn: ['#3b3a5a', '#c98b6a'], morning: ['#6f95b8', '#b9cfe0'], noon: ['#7fa6c9', '#cfe0ec'], afternoon: ['#7397b6', '#d9c7a4'], evening: ['#9a6a58', '#46395a'], dusk: ['#2a2a48', '#8a5a6a'] }[part];
        const aurora = day ? '' : `<path d="M24 46C34 34 44 42 52 34S68 30 76 40" fill="none" stroke="#5dffb0" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/><path d="M28 44C38 38 46 44 56 38S70 36 74 42" fill="none" stroke="#9a7bff" stroke-opacity=".4" stroke-width="2" stroke-linecap="round"/>`;
        const [nx, ny] = P2(29, ang), [bx, by] = P2(-7, ang), [lx, ly] = P2(23, ang + 0.13), [rx, ry] = P2(23, ang - 0.13);
        return `<svg viewBox="0 0 100 100" role="img" aria-label="${label}"><defs><radialGradient id="rpgc-stone" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#8d939b"/><stop offset="1" stop-color="#4c5158"/></radialGradient>`
            + `<linearGradient id="rpgc-rsky-${part}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient><clipPath id="rpgc-rwin"><circle cx="50" cy="50" r="31"/></clipPath></defs>`
            + `<circle cx="50" cy="50" r="47.5" fill="url(#rpgc-stone)" stroke="#2b2e33" stroke-width="1.5"/>${notch}<g fill="none" stroke="#e9eef3" stroke-opacity=".8" stroke-width=".9" stroke-linecap="round">${runes}</g>`
            + `<circle cx="50" cy="50" r="31.5" fill="#2b2e33"/><g clip-path="url(#rpgc-rwin)"><rect x="18" y="18" width="64" height="64" fill="url(#rpgc-rsky-${part})"/>${aurora}`
            + `<path d="M18 66L30 52L38 60L50 44L62 58L70 50L82 64V82H18Z" fill="#dfe6ee"/><path d="M18 70L32 58L42 66L52 54L64 66L82 60V82H18Z" fill="#3c4a4f"/></g>`
            + `<path d="M${bx} ${by}L${lx} ${ly}L${nx} ${ny}L${rx} ${ry}Z" fill="#1c1e22" stroke="#c9d1d9" stroke-width=".6"/>`
            + `<circle cx="50" cy="50" r="4.2" fill="#1c1e22" stroke="#c9d1d9" stroke-width=".8"/><path d="M47.8 48.5l1.4 2.8M50 47.8v3.4M52.2 48.5l-1.4 2.8" stroke="#c9d1d9" stroke-width=".5"/></svg>`;
    }
    /** Dark Souls' bonfire: the coiled sword in the ash; the fire burns high by day and sinks to embers at night; the ring of embers counts the hours. */
    function bonfireSvg(n, label) {
        const hour = Math.floor(n.minute / 60) % 24, day = n.minute >= 360 && n.minute < 1080;
        const k = day ? 1 : 0.55;
        let ring = '';
        for (let i = 0; i < 24; i++) { const [x, y] = P2(44.5, (i * 15 - 90) * Math.PI / 180); ring += `<circle cx="${x}" cy="${y}" r="${i === hour ? 2.3 : 1.1}" fill="${i <= hour ? '#ff9a3c' : '#5a3a26'}" opacity="${i === hour ? 1 : i < hour ? 0.75 : 0.6}"/>`; }
        const fl = (h, w, c) => `<path d="M${50 - w} 72C${50 - w} ${72 - h * 0.45} ${50 - w * 0.3} ${72 - h * 0.6} 50 ${72 - h}C${50 + w * 0.3} ${72 - h * 0.6} ${50 + w} ${72 - h * 0.45} ${50 + w} 72Z" fill="${c}"/>`;
        let coil = '';
        for (let y = 44; y < 66; y += 4) coil += `<path d="M47.6 ${y}L52.4 ${y + 2.6}" stroke="#2a2018" stroke-width="1.2"/>`;
        return `<svg viewBox="0 0 100 100" role="img" aria-label="${label}"><circle cx="50" cy="50" r="47.5" fill="#140e0a" stroke="#3a2a1c" stroke-width="1.5"/>${ring}`
            + `<circle cx="50" cy="62" r="${(22 * k).toFixed(1)}" fill="#ff7a1a" opacity="${day ? 0.18 : 0.1}"/>`
            + `<g style="filter:drop-shadow(0 0 3px #ff8a2a)">${fl(34 * k, 13 * k, '#e2531a')}${fl(26 * k, 9 * k, '#ff9a3c')}${fl(16 * k, 5 * k, '#ffe7a8')}</g>`
            + `<path d="M50 30L51.6 34V68H48.4V34Z" fill="#a9a196" stroke="#4a3f33" stroke-width=".5"/>${coil}<path d="M44.5 35H55.5" stroke="#4a3f33" stroke-width="2" stroke-linecap="round"/><path d="M50 35V27" stroke="#4a3f33" stroke-width="2.2" stroke-linecap="round"/>`
            + `<ellipse cx="50" cy="73" rx="18" ry="4.5" fill="#3b332c"/><ellipse cx="50" cy="71.5" rx="11" ry="2.4" fill="#5a4d40"/>`
            + `<path d="M36 74l3-3M60 72l4 2M42 76l-3 1M57 76l3 1" stroke="#7a6a58" stroke-width="1.2" stroke-linecap="round"/></svg>`;
    }
    /** Undertale's box: pixel digits in a white frame, the hours as squares, and your SOUL on the hour. */
    const PX_DIGIT = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
    const PX_HEART = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
    function pixelSvg(n, label) {
        const hour = Math.floor(n.minute / 60) % 24;
        const digits = String(n.time).replace(/[^\d]/g, '').padStart(4, '0').slice(0, 4).split('').map(Number);
        const S = 3.4, W = 3 * S, gap = S;
        let x = 50 - (4 * W + S + 4 * gap) / 2, px = '';
        const dot = (yy) => `<rect x="${x.toFixed(1)}" y="${(24 + yy * S).toFixed(1)}" width="${S}" height="${S}"/>`;
        digits.forEach((d, i) => {
            const bits = PX_DIGIT[d] || PX_DIGIT[0];
            for (let b = 0; b < 15; b++) if (bits[b] === '1') px += `<rect x="${(x + (b % 3) * S).toFixed(1)}" y="${(24 + Math.floor(b / 3) * S).toFixed(1)}" width="${S}" height="${S}"/>`;
            x += W + gap;
            if (i === 1) { px += dot(1) + dot(3); x += S + gap; }      // the colon
        });
        let row = '';
        for (let i = 0; i < 24; i++) row += `<rect x="${(14 + i * 3).toFixed(1)}" y="64" width="2.2" height="2.2" fill="#fff" opacity="${i < hour ? 0.9 : i === hour ? 1 : 0.25}"/>`;
        let heart = '';
        const hp = 1.3, hx = 14 + hour * 3 + 1.1 - 3.5 * hp, hy = 62 - 6 * hp;
        PX_HEART.forEach((r, j) => r.split('').forEach((c, i) => { if (c === '1') heart += `<rect x="${(hx + i * hp).toFixed(2)}" y="${(hy + j * hp).toFixed(2)}" width="${hp}" height="${hp}"/>`; }));
        return `<svg viewBox="0 0 100 100" role="img" aria-label="${label}" shape-rendering="crispEdges"><rect x="5" y="12" width="90" height="76" fill="#000" stroke="#fff" stroke-width="3"/>`
            + `<g fill="#fff">${px}</g>${row}<g fill="#ff1a1a">${heart}</g>`
            + `<text x="14" y="80" font-size="6.5" font-family="ui-monospace, 'Courier New', monospace" fill="#fff">* ${n.day !== null && n.day !== undefined ? 'DAY ' + Number(n.day) : (n.part ? String(n.part).toUpperCase().replace(/[^A-Z ]/g, '').slice(0, 12) : 'TIME')}</text></svg>`;
    }
    /** The weather report: an icon, the word, and the temperature in Celsius. */
    const WX_ICON = { clear: '☀️', cloud: '☁️', rain: '🌧️', storm: '⛈️', snow: '❄️', blizzard: '🌨️', mist: '🌫️', wind: '💨' };
    function weatherReport(n) {
        const word = (n.weather || weatherWordNow() || '').trim();
        const wx = skyWeather(word);
        let c = Number.isFinite(n.tempC) ? n.tempC : null;
        if (c === null) {
            const t = state.data && isObj(state.data.infoBox) ? state.data.infoBox.temperature : null;
            const v = isObj(t) ? Number(t.value) : Number(t);
            if (Number.isFinite(v)) c = isObj(t) && /^f/i.test(String(t.unit || '')) ? Math.round((v - 32) * 5 / 9) : Math.round(v);
        }
        if (!word && c === null && !n.sun) return null;
        // Press it for the weather and the day in detail
        return h('button', { type: 'button', class: 'wx' + (state.wxOpen ? ' on' : ''), 'aria-expanded': state.wxOpen ? 'true' : 'false', title: 'The weather and the day, in detail',
            onclick: () => { state.wxOpen = !state.wxOpen; render(); } },
            wx ? h('span', { class: 'ico', 'aria-hidden': 'true' }, WX_ICON[wx]) : null,
            word ? h('span', { class: 'w' }, word.charAt(0).toUpperCase() + word.slice(1)) : h('span', { class: 'w' }, 'The day'),
            c !== null ? h('b', { class: 't' }, `${c}°C`) : null, h('span', { class: 'more', 'aria-hidden': 'true' }, state.wxOpen ? '\u25B4' : '\u25BE'));
    }
    const hm = (m) => `${String(Math.floor(((m % 1440) + 1440) % 1440 / 60)).padStart(2, '0')}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`;
    const span = (m) => { m = Math.max(0, Math.round(m)); const hh = Math.floor(m / 60), mm = m % 60; return hh ? `${hh} h${mm ? ` ${mm} min` : ''}` : `${mm} min`; };
    /** The weather and the day, in plain rows: what it is now, what it was, the sun, the moon, and where it all comes from. */
    function weatherDetails(n) {
        const s = S() || {};
        const ib = state.data && isObj(state.data.infoBox) ? state.data.infoBox : {};
        const det = isObj(ib.weatherDetail) ? ib.weatherDetail : null;
        const word = (n.weather || weatherWordNow() || '').trim();
        const wx = skyWeather(word);
        let c = Number.isFinite(n.tempC) ? n.tempC : null;
        if (c === null) { const t = ib.temperature; const v = isObj(t) ? Number(t.value) : Number(t); if (Number.isFinite(v)) c = isObj(t) && /^f/i.test(String(t.unit || '')) ? Math.round((v - 32) * 5 / 9) : Math.round(v); }
        const rows = [];
        const row = (k, v, cls) => { if (v !== null && v !== undefined && v !== '') rows.push(h('div', { class: 'r' + (cls ? ' ' + cls : '') }, h('span', { class: 'k' }, k), h('span', { class: 'v' }, v))); };
        row('Now', [wx ? WX_ICON[wx] + ' ' : '', word ? word.charAt(0).toUpperCase() + word.slice(1) : 'No weather given', c !== null ? ` \u00B7 ${c}°C (${Math.round(c * 9 / 5 + 32)}°F)` : ''].join(''));
        if (det) {
            if (Number.isFinite(det.feelsC)) row('Feels like', `${det.feelsC}°C`);
            row('Wind', det.wind); row('Rain or snow', det.fall); row('Later', det.later); row('In the scene', det.effect);
        }
        if (n.prevWeather || Number.isFinite(n.prevTempC)) {
            const same = (n.prevWeather || '') === (n.weather || '') && n.prevTempC === n.tempC;
            row('Since the last reply', same ? 'No change' : `Was ${[n.prevWeather, Number.isFinite(n.prevTempC) ? `${n.prevTempC}°C` : null].filter(Boolean).join(', ')}`);
        }
        const sun = n.sun;
        if (sun) {
            const guess = sun.from === 'season' ? ' (a guess from the season)' : '';
            if (sun.polar === 'night') row('The sun', `Polar night: it does not rise today (about ${sun.lat}° north)${guess}`);
            else if (sun.polar === 'day') row('The sun', `Midnight sun: it does not set today (about ${sun.lat}° north)${guess}`);
            else {
                row('The sun', `Rises about ${hm(sun.rise)} \u00B7 sets about ${hm(sun.set)} \u00B7 ${span(sun.set - sun.rise)} of daylight${guess}`);
                const m = n.minute;
                row('Right now', m < sun.rise ? `Night: sunrise in about ${span(sun.rise - m)}` : m < sun.set ? `Day: sunset in about ${span(sun.set - m)}` : `Night: sunrise in about ${span(1440 - m + sun.rise)}`);
            }
        } else row('The sun', 'The HUD gives no month or season, so the clock counts day as 06:00\u201318:00.', 'dim');
        if (n.moon) row('The moon', `${n.moon.icon} ${n.moon.name} (${n.moon.age} days old)`);
        if (n.weekday || n.date) row('The day', [n.weekday, n.date].filter(Boolean).join(', '));
        if (n.season) row('Season', SEASON_WORD[n.season] || n.season);
        const src = n.weatherLine ? `The HUD\u2019s own line: \u201C${n.weatherLine}\u201D. The bot keeps the weather.`
            : word || c !== null ? 'The side-panel block: the model is asked for the weather (Sky above the clock: Time, weather and season).'
            : 'Nothing yet. The HUD has no weather line.';
        row('Where it comes from', src, 'dim');
        const tip = !n.weatherLine && (s.uiDialSky !== 'full' || s.uiWeatherDetail === false)
            ? h('p', { class: 'rpgc-note' }, 'For the wind, feels-like and what comes later, set Settings \u2192 Look \u2192 Sky above the clock to \u201CTime, weather and season\u201D (about 50 tokens a reply).')
            : null;
        return h('div', { class: 'rpgc-wxd', role: 'group', 'aria-label': 'The weather and the day' }, ...rows, tip);
    }

    /** An astrolabe: the day above the horizon, the night below; the sun and the moon on one rule, turning with the hour. Built from numbers only. */
    function astroSvg(n, label) {
        const ang = (n.minute / 1440) * 360 + 180, rad = (ang - 90) * Math.PI / 180;
        const P = (r, a) => `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
        let marks = '';
        for (let i = 0; i < 96; i++) {
            const a = (i * 3.75 - 90) * Math.PI / 180;
            marks += `<path d="M${P(i % 4 === 0 ? 40.5 : 43, a)}L${P(45.5, a)}" stroke-width="${i % 4 === 0 ? 1 : 0.5}"/>`;
        }
        let rete = '';
        for (let i = 0; i < 16; i++) { const a = rad + i * Math.PI / 8; rete += `${i ? 'L' : 'M'}${P(i % 2 ? 5 : 13, a)}`; }
        const stars = [[30, 62], [41, 71], [58, 66], [67, 74], [24, 70], [50, 80], [74, 61]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".7"/>`).join('');
        const sun = P(30, rad), moon = P(30, rad + Math.PI);
        let rays = '';
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, [sx, sy] = sun.split(' ').map(Number); rays += `<path d="M${(sx + 6 * Math.cos(a)).toFixed(1)} ${(sy + 6 * Math.sin(a)).toFixed(1)}L${(sx + 8.2 * Math.cos(a)).toFixed(1)} ${(sy + 8.2 * Math.sin(a)).toFixed(1)}"/>`; }
        const num = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="6.5" font-family="Georgia, serif" fill="currentColor" stroke="none">${t}</text>`;
        return `<svg viewBox="0 0 100 100" role="img" aria-label="${label}"><g fill="none" stroke="currentColor">`
            + `<circle cx="50" cy="50" r="47" stroke-width="2.2"/><circle cx="50" cy="50" r="45.5" stroke-width=".6"/>${marks}`
            + `<path d="M12 50 A38 38 0 0 1 88 50 Z" fill="currentColor" fill-opacity=".12" stroke="none"/><path d="M12 50 A38 38 0 0 0 88 50 Z" fill="currentColor" fill-opacity=".04" stroke="none"/>`
            + `<circle cx="50" cy="50" r="38" stroke-width=".6" opacity=".6"/><path d="M12 50H88" stroke-width=".6" opacity=".6"/>`
            + `<g fill="currentColor" stroke="none" opacity=".7">${stars}</g>`
            + num(50, 18, '12') + num(82, 50, '18') + num(50, 82, '0') + num(18, 50, '6')
            + `<path d="${rete}Z" stroke-width=".8" fill="currentColor" fill-opacity=".1"/>`
            + `<path d="M${moon}L${sun}" stroke-width="1.1"/>`
            + `<g stroke-width="1.1" stroke-linecap="round">${rays}</g><circle cx="${sun.split(' ')[0]}" cy="${sun.split(' ')[1]}" r="4.6" fill="currentColor" stroke="none"/>`
            + `<circle cx="${moon.split(' ')[0]}" cy="${moon.split(' ')[1]}" r="3.6" stroke-width="1.4"/>`
            + `<circle cx="50" cy="50" r="2.2" fill="currentColor" stroke="none"/></g></svg>`;
    }
    /** A digital clock: the hour and minute, with an hour strip of the day below. */
    function lcdEl(n) {
        const hh = String(n.time).slice(0, 2), mm = String(n.time).slice(3, 5);
        const hour = Math.floor(n.minute / 60);
        return h('div', { class: 'rpgc-lcd' },
            h('span', { class: 'digits', role: 'img', 'aria-label': `${n.time}${n.part ? ', ' + n.part : ''}` },
                h('span', { class: 'ghost', 'aria-hidden': 'true' }, '88:88'),
                h('span', { 'aria-hidden': 'true' }, hh, h('span', { class: 'col' }, ':'), mm)),
            h('div', { class: 'hours', 'aria-hidden': 'true' }, Array.from({ length: 24 }, (x, i) => h('i', { class: i < hour ? 'past' : i === hour ? 'now' : null }))));
    }
    const SKY_COLORS = { night: ['#060a1c', '#18224a'], dawn: ['#2a2652', '#f0a07c'], morning: ['#4f97de', '#c4e3f7'], noon: ['#2f86da', '#a3d2f4'],
        afternoon: ['#3a86d2', '#ecc98d'], evening: ['#e9824a', '#5a3d86'], dusk: ['#1c1c4a', '#c96a78'] };
    const SKY_WORD = { night: 'Night', dawn: 'Dawn', morning: 'Morning', noon: 'Midday', afternoon: 'Afternoon', evening: 'Evening', dusk: 'Dusk' };
    const WX_WORD = { clear: 'Clear', cloud: 'Cloudy', rain: 'Rain', storm: 'Storm', snow: 'Snow', blizzard: 'Blizzard', mist: 'Fog', wind: 'Windy' };
    const SEASON_WORD = { winter: 'Winter', spring: 'Spring', summer: 'Summer', autumn: 'Autumn' };
    const GROUND = { winter: ['#eef3f8', '#c9d6e4'], spring: ['#7cc06a', '#58994a'], summer: ['#4f9a3c', '#3b7d2c'], autumn: ['#c4762f', '#93501f'], none: ['#2c3140', '#1f2330'] };
    const SKY_STARS = [[6, 14], [13, 32], [19, 9], [27, 22], [34, 6], [41, 28], [48, 12], [55, 30], [62, 8], [69, 20], [76, 34], [83, 11], [90, 25], [96, 7]];
    function skyPart(min) { const hr = min / 60; return hr < 5 ? 'night' : hr < 7 ? 'dawn' : hr < 11 ? 'morning' : hr < 15 ? 'noon' : hr < 18 ? 'afternoon' : hr < 19.5 ? 'evening' : hr < 21 ? 'dusk' : 'night'; }
    function skyWeather(word) {
        const t = String(word || '').toLowerCase();
        if (!t || /indoor|inside/.test(t)) return '';
        return /blizzard/.test(t) ? 'blizzard' : /storm|thunder|lightning/.test(t) ? 'storm' : /snow|flurr|sleet/.test(t) ? 'snow' : /rain|drizzle|shower/.test(t) ? 'rain'
            : /fog|mist|haze/.test(t) ? 'mist' : /wind|gale|breeze|gust/.test(t) ? 'wind' : /cloud|overcast|grey|gray/.test(t) ? 'cloud' : /clear|sun|bright|fair/.test(t) ? 'clear' : '';
    }
    function weatherWordNow() {
        const b = state.data && state.data.infoBox;
        const w = isObj(b) ? b.weather : null;
        return isObj(w) ? (plain(w.forecast) || '') : (plain(w) || '');
    }
    /** The little window above the clock: the sky of the hour, and with "full" the weather and the season on the ground. */
    function renderScene(n) {
        const s = S() || {};
        const mode = s.uiDialSky === 'off' || s.uiDialSky === 'full' ? s.uiDialSky : 'time';
        if (mode === 'off') return null;
        const part = skyPart(n.minute);
        const full = mode === 'full';
        const wx = full ? skyWeather(n.weather || weatherWordNow()) : '';
        const season = full && SEASON_WORD[n.season] ? n.season : 'none';
        const words = [SKY_WORD[part], season !== 'none' ? SEASON_WORD[season] : '', wx ? WX_WORD[wx] : ''].filter(Boolean);
        const box = h('div', { class: `rpgc-scene ${part}${season !== 'none' ? ' ' + season : ''}${wx ? ' ' + wx : ''}${wx === 'storm' || wx === 'rain' ? ' dark' : ''}`, role: 'img', 'aria-label': words.join(', ') });
        box.style.setProperty('--sky-a', SKY_COLORS[part][0]);
        box.style.setProperty('--sky-b', SKY_COLORS[part][1]);
        const put = (cls, style) => { const el = h('i', { class: cls }); Object.assign(el.style, style); box.appendChild(el); return el; };
        if (part === 'night' || part === 'dusk' || part === 'dawn') SKY_STARS.forEach(([x, y], i) => { if (part !== 'night' && i % 3) return; put('star', { left: x + '%', top: y + '%', animationDelay: (i * 0.37).toFixed(2) + 's' }); });
        const day = n.minute >= 360 && n.minute < 1080;
        const t = day ? (n.minute - 360) / 720 : ((((n.minute - 1080) % 1440) + 1440) % 1440) / 720;
        put('orb ' + (day ? 'sun' : 'moon') + (/^(cloud|rain|storm|snow|blizzard|mist)$/.test(wx) ? ' dim' : ''), { left: (5 + t * 90).toFixed(1) + '%', top: (66 - Math.sin(Math.PI * t) * 48).toFixed(1) + '%' });
        if (/^(cloud|rain|storm|snow|blizzard)$/.test(wx)) [[8, 14, 46], [38, 8, 58], [66, 18, 40]].forEach(([x, y, w], i) => put('cloud', { left: x + '%', top: y + '%', width: w + 'px', animationDelay: (-i * 13) + 's' }));
        if (wx === 'rain' || wx === 'storm') for (let i = 0; i < 26; i++) put('drop', { left: ((i * 37) % 100) + '%', animationDelay: '-' + ((i * 0.13) % 0.7).toFixed(2) + 's' });
        if (wx === 'snow' || wx === 'blizzard') for (let i = 0; i < (wx === 'blizzard' ? 40 : 22); i++) put('flake', { left: ((i * 41) % 100) + '%', animationDelay: '-' + ((i * 0.29) % 4).toFixed(2) + 's' });
        if (wx === 'storm') put('flash', {});
        if (wx === 'mist') [30, 52].forEach((y, i) => put('mist', { top: y + '%', animationDelay: (-i * 4) + 's' }));
        if (wx === 'wind') [20, 42, 60].forEach((y, i) => put('gust', { top: y + '%', animationDelay: (i * 0.8) + 's' }));
        const g = GROUND[season];
        const wrap = h('span', null);
        wrap.innerHTML = `<svg class="ground" viewBox="0 0 300 22" preserveAspectRatio="none" aria-hidden="true"><path d="M0 14 C40 4 90 6 140 13 C190 20 240 6 300 10 L300 22 L0 22 Z" fill="${g[1]}"/><path d="M0 18 C60 10 120 12 170 17 C220 21 260 14 300 16 L300 22 L0 22 Z" fill="${g[0]}"/></svg>`;
        box.appendChild(wrap.firstChild);
        if (season === 'spring' || season === 'autumn') for (let i = 0; i < 9; i++) put('speck', { left: (4 + i * 11) + '%', bottom: (2 + (i % 3) * 3) + 'px', background: season === 'spring' ? (i % 2 ? '#f6b8cf' : '#fff') : (i % 2 ? '#e8a13a' : '#b8471f') });
        if (full && words.length > 1) box.appendChild(h('span', { class: 'tag', 'aria-hidden': 'true' }, words.slice(1).join(' · ')));
        return box;
    }

    // The day dial: a 24-hour face with noon at the top. The lit arc is the day (06:00 to 18:00); the hand is now.
    function renderNow() {
        const n = state.hms && state.hms.now;
        if (!n || S()?.uiDial === false) return null;
        const kind = dialFace();
        const ang = (n.minute / 1440) * 360 + 180, rad = (ang - 90) * Math.PI / 180;
        const px = (r) => (50 + r * Math.cos(rad)).toFixed(1), py = (r) => (50 + r * Math.sin(rad)).toFixed(1);
        const day = n.minute >= 360 && n.minute < 1080;
        let ticks = '';
        for (let i = 0; i < 24; i++) { const a = (i * 15 - 90) * Math.PI / 180, r1 = i % 6 === 0 ? 36 : i % 3 === 0 ? 39 : 41, r2 = 44; ticks += `<line x1="${(50 + r1 * Math.cos(a)).toFixed(1)}" y1="${(50 + r1 * Math.sin(a)).toFixed(1)}" x2="${(50 + r2 * Math.cos(a)).toFixed(1)}" y2="${(50 + r2 * Math.sin(a)).toFixed(1)}" stroke="currentColor" stroke-width="${i % 6 === 0 ? 1.6 : 0.8}" opacity="${i % 6 === 0 ? 0.9 : 0.45}"/>`; }
        const svg = `<svg viewBox="0 0 100 100" role="img" aria-label="${n.time}${n.part ? ', ' + String(n.part).replace(/[^\w ,.'-]/g, '') : ''}"><circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".5"/>`
            + `<path d="M 6 50 A 44 44 0 0 1 94 50" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" opacity=".85"/>`
            + `<path d="M 94 50 A 44 44 0 0 1 6 50" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2 4" opacity=".4"/>${ticks}`
            + `<circle cx="50" cy="50" r="26" fill="none" stroke="currentColor" stroke-width=".7" opacity=".35"/>`
            + `<line x1="50" y1="50" x2="${px(31)}" y2="${py(31)}" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`
            + (day ? `<circle cx="${px(31)}" cy="${py(31)}" r="5.5" fill="currentColor"/>` : `<circle cx="${px(31)}" cy="${py(31)}" r="5" fill="none" stroke="currentColor" stroke-width="2"/>`)
            + `<circle cx="50" cy="50" r="3" fill="currentColor"/></svg>`;
        const face = h('div', { class: 'face' + (kind === 'astrolabe' ? ' astro' : '') + ' ' + kind });
        const label = `${n.time}${n.part ? ', ' + String(n.part).replace(/[^\w ,.'-]/g, '') : ''}`;
        if (kind === 'digital') face.appendChild(lcdEl(n));
        else face.innerHTML = kind === 'astrolabe' ? astroSvg(n, label) : kind === 'wall' ? wallSvg(n, label) : kind === 'crystal' ? crystalSvg(n, label)
            : kind === 'sundial' ? sundialSvg(n, label) : kind === 'game' ? gameSvg(n, label) : kind === 'rune' ? runeSvg(n, label)
            : kind === 'bonfire' ? bonfireSvg(n, label) : kind === 'pixel' ? pixelSvg(n, label) : svg;
        const took = n.elapsed === null ? null : n.elapsed === 0 ? 'no time' : n.elapsed < 60 ? `${n.elapsed} min` : n.elapsed < 1440 ? `${Math.floor(n.elapsed / 60)} h${n.elapsed % 60 ? ` ${n.elapsed % 60} min` : ''}` : `${Math.floor(n.elapsed / 1440)} d${Math.floor((n.elapsed % 1440) / 60) ? ` ${Math.floor((n.elapsed % 1440) / 60)} h` : ''}`;
        const cell = (k, v) => (v === null || v === undefined || v === '' ? null : h('div', { class: 'cell' }, h('span', null, k), h('b', { title: String(v) }, String(v))));
        return h('div', { class: 'rpgc-dial ' + kind }, face,
            h('div', { class: 'read' },
                h('div', { class: 'big' }, h('b', null, n.time), n.part ? h('span', { class: 'rpgc-chip' }, n.part) : h('span', { class: 'rpgc-chip' }, day ? 'Day' : 'Night')),
                cell('Day', n.day), cell('Date', n.date), cell('Last reply took', took), weatherReport(n)), renderScene(n), state.wxOpen ? weatherDetails(n) : null);
    }

    function topBar() {
        const s = S();
        const mode = !s ? '' : !s.enabled ? 'Paused' : s.generationMode === 'separate' ? 'Separate mode' : 'Together mode';
        const st = state.busy && (!state.status || state.status.kind !== 'busy')
            ? { kind: 'busy', text: 'Generating trackers with a separate call…' }
            : state.status;
        const bar = h('div', { class: 'rpgc-top' },
            h('span', { class: 'rpgc-mode' }, mode),
            costChip(),
            state.view === 'trackers' && state.busy
                ? h('button', { class: 'rpgc-btn', onclick: cancelRefresh }, 'Cancel')
                : null,
            state.view === 'trackers' && !state.busy && !state.sandbox      // the test zone writes its own turns
                ? h('button', { class: 'rpgc-btn', title: 'Generate trackers for the latest reply with a separate call', disabled: !state.chatId || !s?.enabled ? true : null, onclick: requestRefresh }, 'Refresh')
                : null,
            s ? (() => {
                const pm = h('select', { class: 'rpgc-panelsel', 'aria-label': 'Where the panel lives', title: 'Where the panel lives', onchange: (e) => setPanelMode(e.target.value) },
                    h('option', { value: 'drawer' }, 'Drawer'), h('option', { value: 'float' }, 'Floating'), h('option', { value: 'popout' }, 'Own window'), h('option', { value: 'wide' }, 'Wide window'));
                pm.value = panelMode();
                return pm;
            })() : null,
            wideOn() || (S()?.uiTestZone === false && !state.sandbox) ? null : h('button', {
                class: 'rpgc-btn', 'aria-pressed': state.view === 'sandbox' ? 'true' : 'false', title: state.sandbox ? 'Back to your chat' : 'Try everything without a chat',
                onclick: () => (state.sandbox ? leaveSandbox() : enterSandbox())
            }, state.sandbox ? 'Leave test zone' : 'Test zone'),
            wideOn() ? null : h('button', {
                class: 'rpgc-btn', 'aria-pressed': state.view === 'guide' ? 'true' : 'false', title: 'How everything works: the bot, the preset and this panel',
                onclick: () => { state.view = state.view === 'guide' ? (state.sandbox ? 'sandbox' : 'trackers') : 'guide'; render(); }
            }, state.view === 'guide' ? 'Close the guide' : 'Guide'),
            wideOn() ? null : h('button', {
                class: 'rpgc-btn', 'aria-pressed': state.view === 'settings' ? 'true' : 'false',
                onclick: () => { state.view = state.view === 'settings' ? (state.sandbox ? 'sandbox' : 'trackers') : 'settings'; render(); }
            }, state.view === 'settings' ? (state.sandbox ? 'Back to the test zone' : 'Back to trackers') : 'Settings'));
        if (!st || !st.text || !state.chatId) return bar;
        const wrap = document.createDocumentFragment();
        wrap.appendChild(bar);
        wrap.appendChild(h('div', { class: 'rpgc-status ' + (st.kind || ''), role: 'status' }, st.text));
        return wrap;
    }

    /** 2.5: what the extension adds to each reply, on top of the bot and the preset: a chip with the total, and the parts on a press. */
    const COST_COL = ['#7c8cff', '#3fb8a4', '#e0a84a', '#d46a9a', '#6fae4f', '#c77b52', '#8e7cc3', '#4f97c7', '#b3a24a', '#9a9ab0'];
    function costChip() {
        const s = S();
        if (!s || !s.enabled || state.sandbox || !state.chatId || state.view === 'settings' && !wideOn()) return null;
        const c = state.cost;
        const fmt = (n) => Number(n || 0).toLocaleString('en-US');
        const label = c ? `~${fmt(c.total)}` : '~?';
        const chip = h('button', { type: 'button', class: 'rpgc-costchip' + (state.costOpen ? ' on' : ''), 'aria-expanded': state.costOpen ? 'true' : 'false',
            title: 'What RPG Companion adds to each reply, on top of your bot and preset (estimated tokens). Press for the parts.',
            onclick: () => { state.costOpen = !state.costOpen; render(); } },
            h('span', { class: 'ico', 'aria-hidden': 'true' }, '\u2699'), h('b', null, label), h('span', { class: 'unit' }, 'tokens'));
        if (!state.costOpen) return h('span', { class: 'rpgc-costwrap' }, chip);
        let body;
        if (!c) body = [h('p', { class: 'rpgc-note' }, 'Measured on the next reply. Send a message, and the parts show here.')];
        else {
            const parts = (c.parts || []).slice().sort((a, b) => b.tokens - a.tokens);
            const all = parts.concat(c.out ? [{ key: 'out', name: 'The hidden block the model writes back', tokens: c.out, whereText: 'written by the model' }] : []);
            const sum = Math.max(1, all.reduce((a, x) => a + x.tokens, 0));
            const bar = h('div', { class: 'bar', role: 'img', 'aria-label': all.map(x => `${x.name} ${x.tokens}`).join(', ') },
                all.map((x, i) => { const seg = h('i', { title: `${x.name}: ~${fmt(x.tokens)}` }); seg.style.width = (x.tokens / sum * 100).toFixed(2) + '%'; seg.style.background = COST_COL[i % COST_COL.length]; return seg; }));
            body = [h('div', { class: 'tot' }, h('b', null, `~${fmt(c.total)} tokens`), h('span', null, ' each reply, on top of what your bot and preset already send')), bar,
                h('div', { class: 'rows' }, all.map((x, i) => h('div', { class: 'row' }, h('i', { class: 'dot', style: `background:${COST_COL[i % COST_COL.length]}` }),
                    h('span', { class: 'n' }, x.name), h('span', { class: 'w' }, x.whereText || ''), h('b', null, `~${fmt(x.tokens)}`)))),
                h('div', { class: 'sum' }, h('span', null, `Added to the prompt: ~${fmt(c.input)}`), c.out !== null && c.out !== undefined ? h('span', null, `Written back: ~${fmt(c.out)}`) : null),
                c.separate ? h('p', { class: 'rpgc-note' }, 'Separate mode: the side-panel block comes from a second call after each reply, which also reads the recent chat.') : null,
                h('p', { class: 'rpgc-note' }, 'Only when used: ' + (c.side || []).join(' ')),
                h('p', { class: 'rpgc-note' }, `${c.kept ? 'Kept from the last reply before the reload' : 'Measured on the last reply'}${c.at ? ' at ' + new Date(c.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}. About four letters make a token. Switch parts off in Settings \u2192 Modules to save.`)];
        }
        const pop = h('div', { class: 'rpgc-costpop', role: 'dialog', 'aria-label': 'What the extension costs' },
            h('div', { class: 'hd' }, h('b', null, 'What this costs'), h('button', { type: 'button', class: 'x', 'aria-label': 'Close', onclick: () => { state.costOpen = false; render(); } }, '\u00D7')), ...body);
        return h('span', { class: 'rpgc-costwrap' }, chip, pop);
    }

    function renderTrackers() {
        const s = S();
        if (!s) return [h('p', { class: 'rpgc-note' }, 'Loading…')];
        const out = [topBar()];
        if (!state.chatId) {
            out.push(emptyState('chat', 'Open a chat to see its trackers.'));
            return out;
        }
        const ng = safe(renderNewGame);
        state.wideHms = false;
        if (hmsOn()) { const r = renderHmsTrackers(); if (ng && wideShows('world')) r.splice(1, 0, ng); const oo = safe(renderOoc); if (oo) r.push(oo); return r; }
        if (ng) out.push(ng);
        const d = state.data;
        if (!d.userStats && !d.infoBox && !(d.characters && d.characters.length)) {
            out.push(h('p', { class: 'rpgc-note' }, s.generationMode === 'separate'
                ? 'No trackers yet. They fill in after the next reply, or press Refresh to generate them now.'
                : 'No trackers yet. They fill in with the next reply. You can also set starting values below.'));
        }
        const story = safe(storyRow);
        if (story) out.push(story);
        const immEl = safe(renderImmersive);
        if (immEl) out.push(immEl);
        const songEl = safe(renderSong);
        if (songEl) out.push(songEl);
        if (s.showUserStats) out.push(safe(renderUserStats));
        { const inj = safe(renderInjuries); if (inj) out.push(inj); }
        { const dnd = safe(renderDnd); if (dnd) out.push(dnd); }
        if (s.showInfoBox) out.push(safe(renderInfoBox));
        for (const el of [safe(renderPeopleAll), safe(renderPhone)]) if (el) out.push(el);
        if (s.showUserStats && s.showInventory) out.push(safe(renderInventory));
        if (s.showUserStats && s.showQuests) out.push(safe(renderQuests));
        out.push(safe(renderChapter));
        return out;
    }

    function statBar(value, max) {
        const s = S();
        const num = Number(value);
        const pct = Number.isFinite(num) ? Math.max(0, Math.min(100, (num / (max || 100)) * 100)) : 0;
        const fill = h('i');
        fill.style.width = pct + '%';
        fill.style.backgroundColor = mixColor(s.statBarColorLow, s.statBarColorHigh, pct / 100);
        return h('div', { class: 'rpgc-bar', role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': String(max || 100), 'aria-valuenow': String(Number.isFinite(num) ? num : 0) }, fill);
    }

    function renderUserStats() {
        const s = S();
        const cfg = s.trackerConfig.userStats;
        const u = state.data.userStats || {};
        const status = isObj(u.status) ? u.status : {};
        const numberMode = cfg.statsDisplayMode === 'number';

        const lvl = cfg.showLevel !== false ? h('span', { class: 'rpgc-lvl' },
            'Level',
            h('button', { class: 'rpgc-mini', 'aria-label': 'Lower level', onclick: () => { s.level = Math.max(1, (s.level || 1) - 1); saveSettings(); } }, '−'),
            h('b', null, String(s.level || 1)),
            h('button', { class: 'rpgc-mini', 'aria-label': 'Raise level', onclick: () => { s.level = (s.level || 1) + 1; saveSettings(); } }, '+')) : null;

        const who = h('div', { class: 'rpgc-who' },
            cfg.statusSection?.enabled && cfg.statusSection.showMoodEmoji
                ? editable(plain(status.mood), (v) => { const st = us(); st.status = isObj(st.status) ? st.status : {}; st.status.mood = v; commit(); }, { class: 'rpgc-mood', placeholder: 'mood', label: 'Mood emoji' })
                : null,
            h('span', null, state.userName),
            cfg.statusSection?.enabled ? lockBtn(['status'], 'mood and status') : null,
            lvl);

        const statsEls = (cfg.customStats || []).filter(st => st && st.enabled && st.name).map(st => {
            const list = Array.isArray(u.stats) ? u.stats : [];
            const found = list.find(x => x && (x.id === st.id || String(x.name).toLowerCase() === String(st.name).toLowerCase()));
            const max = numberMode ? (st.maxValue || 100) : 100;
            const val = found ? found.value : '';
            return h('div', { class: 'rpgc-stat' },
                h('span', { class: 'rpgc-stat-name', title: st.name }, lockBtn(['stats', st.id], st.name), st.name),
                statBar(val, max),
                h('span', { class: 'rpgc-stat-val' },
                    editable(val === '' ? '' : String(val), (v) => {
                        const n = Number(v);
                        if (!Number.isFinite(n)) { render(); return; }
                        const target = us();
                        if (!Array.isArray(target.stats)) target.stats = [];
                        const ex = target.stats.find(x => x && (x.id === st.id || String(x.name).toLowerCase() === String(st.name).toLowerCase()));
                        if (ex) ex.value = n; else target.stats.push({ id: st.id, name: st.name, value: n });
                        commit();
                    }, { placeholder: '–', label: `${st.name} value` }),
                    numberMode ? `/${max}` : '%'));
        });

        const statusEls = [];
        if (cfg.statusSection?.enabled) {
            for (const field of cfg.statusSection.customFields || []) {
                const key = toFieldKey(String(field).toLowerCase());
                statusEls.push(h('span', { class: 'k' }, field),
                    editable(plain(status[key]), (v) => { const st = us(); st.status = isObj(st.status) ? st.status : {}; st.status[key] = v; commit(); }, { label: field }));
            }
        }

        let skillsEl = null;
        if (cfg.skillsSection?.enabled) {
            const skills = Array.isArray(u.skills) ? u.skills : [];
            skillsEl = h('div', null,
                h('h4', null, cfg.skillsSection.label || 'Skills'),
                listEditor(skills.map(plain), (arr) => { us().skills = arr.map(name => ({ name })); commit(); }, 'Add a skill', (t) => ['skills', lockKey(t)]));
        }

        const attrsEl = null, diceEl = null;   // ability scores and the roller live in the D&D card now

        return section('stats', 'Your stats', state.open, null,
            who,
            ...statsEls,
            statusEls.length ? h('div', { class: 'rpgc-kv' }, ...statusEls) : null,
            skillsEl,
            attrsEl,
            diceEl);
    }

    function listEditor(items, onChange, addLabel, lockPathFor) {
        const list = h('ul', { class: 'rpgc-list' }, items.map((txt, i) => h('li', null,
            lockPathFor ? lockBtn(lockPathFor(txt), txt) : null,
            h('span', { class: 'grow' }, editable(txt, (v) => { const next = items.slice(); if (v) next[i] = v; else next.splice(i, 1); onChange(next); }, { label: 'Edit entry' })),
            h('button', { class: 'rpgc-mini', 'aria-label': `Remove ${txt}`, onclick: () => { const next = items.slice(); next.splice(i, 1); onChange(next); } }, '✕'))));
        const input = h('input', { type: 'text', placeholder: addLabel, 'aria-label': addLabel });
        const add = () => { const v = input.value.trim(); if (!v) return; input.value = ''; onChange([...items, v]); };
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
        return h('div', { class: 'rpgc-set' }, list, h('div', { class: 'rpgc-add' }, input, h('button', { class: 'rpgc-btn', onclick: add }, 'Add')));
    }

    function renderInfoBox() {
        const w = S().trackerConfig.infoBox.widgets;
        const d = state.data.infoBox || {};
        const cells = [];
        const setField = (key, sub, v) => { const b = ib(); b[key] = isObj(b[key]) ? b[key] : {}; b[key][sub] = v; commit(); };

        if (w.date?.enabled) cells.push(h('div', { class: 'cell wide' }, sceneLbl('Date', 'date'), editable(plain(d.date), v => setField('date', 'value', v), { label: 'Date' })));
        if (w.time?.enabled) {
            const t = isObj(d.time) ? d.time : {};
            cells.push(h('div', { class: 'cell' }, sceneLbl('Time', 'time'),
                h('span', null, editable(t.start ?? plain(d.time), v => setField('time', 'start', v), { label: 'Time start' }), ' – ', editable(t.end ?? '', v => setField('time', 'end', v), { label: 'Time end' }))));
        }
        if (w.temperature?.enabled) {
            const t = isObj(d.temperature) ? d.temperature : { value: d.temperature };
            cells.push(h('div', { class: 'cell' }, sceneLbl('Temperature', 'temperature'),
                h('span', null, editable(t.value === undefined ? '' : String(t.value), v => { const n = Number(v); setField('temperature', 'value', Number.isFinite(n) ? n : v); }, { label: 'Temperature' }), `°${t.unit || w.temperature.unit || 'C'}`)));
        }
        if (w.weather?.enabled) {
            const wt = isObj(d.weather) ? d.weather : { forecast: d.weather };
            cells.push(h('div', { class: 'cell wide' }, sceneLbl('Weather', 'weather'),
                h('span', null, editable(wt.emoji ?? '', v => setField('weather', 'emoji', v), { class: 'weather', placeholder: 'sky', label: 'Weather emoji' }), ' ', editable(plain(wt.forecast), v => setField('weather', 'forecast', v), { label: 'Forecast' }))));
        }
        if (w.location?.enabled) cells.push(h('div', { class: 'cell wide' }, sceneLbl('Location', 'location'), editable(plain(d.location), v => setField('location', 'value', v), { label: 'Location' })));

        let events = null;
        if (w.recentEvents?.enabled) {
            const list = Array.isArray(d.recentEvents) ? d.recentEvents.map(plain) : (d.recentEvents ? [plain(d.recentEvents)] : []);
            events = h('div', null, h('h4', null, lockBtn(['infoBox', 'recentEvents'], 'recent events'), 'Recent events'), listEditor(list, (arr) => { ib().recentEvents = arr; commit(); }, 'Add an event'));
        }
        return section('scene', 'Scene', state.open, plain(d.location) || null, h('div', { class: 'rpgc-scene' }, ...cells), events);
    }

    function charCard(c, idx, opt = {}) {
        const pc = S().trackerConfig.presentCharacters;
        const fields = (pc.customFields || []).filter(f => f && f.enabled && f.name);
        const charStats = pc.characterStats?.enabled ? (pc.characterStats.customStats || []).filter(x => x && x.enabled && x.name) : [];
        const emojis = pc.relationshipEmojis || {};

        const cName = plain(c.name);
        const edit = (fn) => { const arr = chars(); fn(arr[idx]); commit(); };
        const relStatus = plain(c.relationship ?? c.Relationship);
        const details = isObj(c.details) ? c.details : {};
        const detailEls = [];
        const shownKeys = new Set();
        for (const f of fields) {
            const key = toSnakeCase(f.name);
            shownKeys.add(key);
            detailEls.push(h('span', { class: 'k' }, f.name), editable(plain(details[key]), v => edit(ch => { ch.details = isObj(ch.details) ? ch.details : {}; ch.details[key] = v; }), { label: f.name }));
        }
        for (const [k, v] of Object.entries(details)) {
            if (shownKeys.has(k)) continue;
            detailEls.push(h('span', { class: 'k' }, labelOf(k)), editable(plain(v), nv => edit(ch => { ch.details[k] = nv; }), { label: labelOf(k) }));
        }
        const statEls = charStats.map(st => {
            const arr = Array.isArray(c.stats) ? c.stats : [];
            const found = arr.find(x => x && String(x.name).toLowerCase() === st.name.toLowerCase());
            const val = found ? found.value : '';
            return h('div', { class: 'rpgc-stat' }, h('span', { class: 'rpgc-stat-name' }, st.name), statBar(val, 100),
                h('span', { class: 'rpgc-stat-val' }, editable(val === '' ? '' : String(val), v => {
                    const n = Number(v);
                    if (!Number.isFinite(n)) { render(); return; }
                    edit(ch => {
                        if (!Array.isArray(ch.stats)) ch.stats = [];
                        const ex = ch.stats.find(x => x && String(x.name).toLowerCase() === st.name.toLowerCase());
                        if (ex) ex.value = n; else ch.stats.push({ name: st.name, value: n });
                    });
                }, { placeholder: '–', label: `${plain(c.name)} ${st.name}` }), '%'));
        });
        const thought = plain(c.thoughts);
            return h('div', { class: 'rpgc-char' + (opt.merged ? ' sub' : '') },
            opt.merged ? h('div', { class: 'rpgc-psub' }, h('span', { class: 'gt' }, 'In the scene'), avatarControls(cName), lockBtn(['characters', lockKey(plain(c.name))], plain(c.name)),
                h('button', { class: 'rpgc-mini', 'aria-label': `Remove ${plain(c.name) || 'character'} from the scene`, onclick: () => { chars().splice(idx, 1); commit(); } }, '\u2715')) : h('div', { class: 'rpgc-char-head' },
                avatarImg(cName) || editable(plain(c.emoji), v => edit(ch => { ch.emoji = v; }), { class: 'emo', placeholder: 'icon', label: 'Character emoji' }),
                editable(plain(c.name), v => edit(ch => { ch.name = v; }), { class: 'name', placeholder: 'Name', label: 'Character name' }),
                pc.relationships?.enabled !== false ? h('span', { class: 'rpgc-rel' },
                    emojis[relStatus] ? h('span', { 'aria-hidden': 'true' }, emojis[relStatus]) : null,
                    editable(relStatus, v => edit(ch => { ch.relationship = { status: v }; }), { placeholder: 'Relationship', label: 'Relationship' })) : null,
                avatarControls(cName),
                relFor(cName) && relFor(cName).standing ? standingChip(relFor(cName)) : null,
                partyOf() && cName ? (inParty(cName)
                    ? h('span', { class: 'rpgc-chip here', title: 'In your party' }, 'party')
                    : h('button', { class: 'rpgc-avatar-btn', title: `Add ${cName} to the party`, onclick: () => send({ type: 'party_member', chatId: state.chatId, op: 'add', name: cName }) }, '+ Party')) : null,
                lockBtn(['characters', lockKey(plain(c.name))], plain(c.name)),
                h('button', { class: 'rpgc-mini', 'aria-label': `Remove ${plain(c.name) || 'character'}`, onclick: () => { chars().splice(idx, 1); commit(); } }, '✕')),
                detailEls.length ? h('div', { class: 'rpgc-kv' }, ...detailEls) : null,
            ...statEls,
            pc.thoughts?.enabled ? h('div', { class: 'rpgc-thought' }, editable(thought, v => edit(ch => { ch.thoughts = { content: v }; }), { placeholder: pc.thoughts.name || 'Thoughts', label: 'Thoughts', multiline: true })) : null);
    }

    function itemList(items, onChange, withQty, addLabel, lockPathFor) {
        const listEl = h('ul', { class: 'rpgc-list' }, items.map((it, i) => {
            const name = plain(it.name ?? it);
            return h('li', null,
                lockPathFor ? lockBtn(lockPathFor(name), name) : null,
                h('span', { class: 'grow' }, editable(name, v => { const next = clone(items); if (v) next[i] = { ...(isObj(next[i]) ? next[i] : {}), name: v }; else next.splice(i, 1); onChange(next); }, { label: 'Item name' })),
                withQty ? h('span', { class: 'qty' }, '×', editable(it.quantity === undefined ? '1' : String(it.quantity), v => { const n = parseInt(v); const next = clone(items); next[i] = { ...(isObj(next[i]) ? next[i] : { name }), quantity: Number.isFinite(n) ? n : 1 }; onChange(next); }, { label: `${name} quantity` })) : null,
                it.location ? h('span', { class: 'qty' }, it.location) : null,
                h('button', { class: 'rpgc-mini', 'aria-label': `Remove ${name}`, onclick: () => { const next = clone(items); next.splice(i, 1); onChange(next); } }, '✕'));
        }));
        const input = h('input', { type: 'text', placeholder: addLabel, 'aria-label': addLabel });
        const add = () => { const v = input.value.trim(); if (!v) return; input.value = ''; onChange([...clone(items), withQty ? { name: v, quantity: 1 } : { name: v }]); };
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
        return [items.length ? listEl : h('p', { class: 'rpgc-note' }, 'Empty.'), h('div', { class: 'rpgc-add' }, input, h('button', { class: 'rpgc-btn', onclick: add }, 'Add'))];
    }

    function renderInventory() {
        const cur = state.data.userStats?.inventory || {};
        const arr = (v) => Array.isArray(v) ? v : [];
        const tabs = [['onPerson', 'On person'], ['clothing', 'Clothing'], ['stored', 'Stored'], ['assets', 'Assets']];
        const tabBar = h('div', { class: 'rpgc-tabs', role: 'tablist' }, tabs.map(([k, label]) => h('button', {
            class: 'rpgc-btn' + (state.invTab === k ? ' on' : ''), role: 'tab', 'aria-selected': state.invTab === k ? 'true' : 'false',
            onclick: () => { state.invTab = k; render(); }
        }, label)));

        let body;
        if (state.invTab === 'stored') {
            const stored = isObj(cur.stored) ? cur.stored : {};
            const blocks = Object.entries(stored).map(([loc, items]) => h('div', null,
                h('div', { class: 'rpgc-loc' }, editable(loc, v => { const i = inv(); if (!v || v === loc) return render(); i.stored[v] = i.stored[loc]; delete i.stored[loc]; commit(); }, { label: 'Storage location' }),
                    h('button', { class: 'rpgc-mini', 'aria-label': `Remove ${loc}`, onclick: () => { delete inv().stored[loc]; commit(); } }, '✕')),
                ...itemList(arr(items), next => { inv().stored[loc] = next; commit(); }, true, `Add to ${loc}`, (n) => ['inventory', 'stored', loc, lockKey(n)])));
            const locInput = h('input', { type: 'text', placeholder: 'New storage location', 'aria-label': 'New storage location' });
            const addLoc = () => { const v = locInput.value.trim(); if (!v) return; const i = inv(); if (!i.stored[v]) i.stored[v] = []; commit(); };
            locInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addLoc(); } });
            body = h('div', { class: 'rpgc-set' }, blocks.length ? blocks : h('p', { class: 'rpgc-note' }, 'No storage locations.'), h('div', { class: 'rpgc-add' }, locInput, h('button', { class: 'rpgc-btn', onclick: addLoc }, 'Add location')));
        } else {
            const key = state.invTab;
            body = h('div', { class: 'rpgc-set' }, ...itemList(arr(cur[key]), next => { inv()[key] = next; commit(); }, key === 'onPerson', key === 'clothing' ? 'Add clothing' : key === 'assets' ? 'Add an asset' : 'Add an item', (n) => ['inventory', key, lockKey(n)]));
        }
        return section('inv', 'Inventory', state.open, null, tabBar, body);
    }

    function renderQuests() {
        const q = state.data.userStats?.quests || {};
        const main = plain(q.main);
        const optional = Array.isArray(q.optional) ? q.optional.map(plain) : [];
        const quests = () => { const u = us(); u.quests = isObj(u.quests) ? u.quests : {}; return u.quests; };
        return section('quests', 'Quests', state.open, null,
            ...renderPlotObjectives(),
            h('div', null, h('h4', null, lockBtn(['quests', 'main'], 'main quest'), 'Main quest'), h('div', { class: 'rpgc-quest-main' }, editable(main === 'None' ? '' : main, v => { quests().main = { title: v || 'None' }; commit(); }, { placeholder: 'No main quest', label: 'Main quest' }))),
            h('div', null, h('h4', null, 'Optional quests'), listEditor(optional, arr => { quests().optional = arr.map(title => ({ title })); commit(); }, 'Add a quest', (t) => ['quests', 'optional', lockKey(t)])));
    }

