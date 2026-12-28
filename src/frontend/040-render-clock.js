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
    let redrawing = false, redrawAgain = false;     // the old cards are being taken off the page: a field among them that has the focus loses it, and what it does then may ask for a draw (T146-1)
    function stateSig() {
        try {
            return JSON.stringify([state.chatId, state.view, state.sandbox, state.settings, state.data, state.userName, state.busy, state.status, state.locks, state.checkpoint,
                state.encounterActive, state.encounter, state.encounterBusy, state.encounterNotice, state.song, state.hms, state.extras, state.sandboxInfo, state.cost, state.lore, state.dnd,
                state.version, state.paletteDefault, state.chapters, state.chronicle, state.newGame, state.ooc, state.world, state.plotView, state.injuries, state.hudSheet,
                state.immersive, state.immBusy, state.avatars, state.perch]);
        } catch { return null; }
    }
    function render(fromBackend = false) {
        if (redrawing) { redrawAgain = true; return; }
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
        if (cardRO) cardRO.disconnect();       // the cards of the last draw are gone; those that need their width are watched again as they are drawn (124 drawByWidth)
        const kids = (state.view === 'settings' ? renderSettings() : state.view === 'guide' ? renderGuide() : state.view === 'sandbox' ? renderSandbox() : renderTrackers()).filter(Boolean);   // a switched-off card is simply absent
        // Chrome holds on to an element while the page around it changes, so that it stays in view. Here that is the button just pressed, which this
        // draw replaces: it would shift the whole page (on a phone by more than a screen). So not until the new cards are laid out.
        root.style.overflowAnchor = 'none';
        const now = panelMode() === 'wide' ? wideFrame(kids) : kids;
        redrawing = true;
        try { root.replaceChildren(...now); } finally { redrawing = false; }
        tab.root.scrollTop = scroll;
        const nb = root.querySelector('.rpgc-wbody');
        if (nb) nb.scrollTop = state.wideScroll === 0 ? 0 : wscroll;
        void root.offsetHeight;
        root.style.overflowAnchor = '';
        if (!root.getAttribute('style')) root.removeAttribute('style');
        state.wideScroll = null;
        // MOB-8: a view that was not showing starts at its top, not where the last one was scrolled to (the host's scroller keeps its offset)
        if (newView && panelMode() !== 'wide' && root.scrollIntoView) { try { root.scrollIntoView({ block: 'start' }); } catch { /* optional */ } }
        paintSig = stateSig();
        if (wideLaunch) paintLaunch();
        syncPerchButton();
        updateWeather();
        if (redrawAgain) { redrawAgain = false; render(); }
    }

    // Perch, the mascot of TenderTriper (Perch), and the Primordia seal of the round button: small pictures kept inside the file,
    // so they need no network. PERCH_L and PRIMORDIA_SEAL are made from assets/ by tools/ui_images.py (do not edit them by hand).
    const PERCH_S = 'data:image/webp;base64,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';
    const PERCH_L = 'data:image/webp;base64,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';
    const PRIMORDIA_SEAL = 'data:image/webp;base64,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';
    const perchOn = () => S()?.uiMascot !== false;
    function perchCard(title, text, pic = true) {
        return h('div', { class: 'rpgc-perch-card' }, pic && perchOn() ? h('img', { src: PERCH_L, alt: 'Perch, a green fish in a top hat', loading: 'lazy' }) : null, h('div', null, h('b', null, title), h('span', { class: 'rpgc-note' }, text)));
    }
    // ───────── the clock: a face for each world, and a sky above it ─────────
    // wall: Classroom of the Elite's classroom clock (12 hours, hour and minute hands). crystal: Re:Zero's time crystal, whose
    // light changes with the hour. sundial: Mushoku Tensei, Skyrim, Dark Souls. game: Overlord's YGGDRASIL ring. astrolabe:
    // Harry Potter. digital: SCP. slime: Tensura's slime, filling up as the day goes. analog: the round 24-hour dial for anything else. All drawn from numbers only.
    const DIAL_FACES = ['analog', 'wall', 'digital', 'astrolabe', 'crystal', 'sundial', 'game', 'rune', 'bonfire', 'pixel', 'slime'];
    // Every world has a clock of its own; no two share one.
    const DIAL_FACE_OF_WORLD = { cote: 'wall', scp: 'digital', rezero: 'crystal', mushoku: 'sundial', skyrim: 'rune', darksouls: 'bonfire', overlord: 'game', potter: 'astrolabe', undertale: 'pixel', tensura: 'slime' };
    const DIAL_FACE_OF_THEME = { tensura: 'slime', cote: 'wall', scp: 'digital', terminal: 'digital', space: 'digital', rezero: 'crystal', mushoku: 'sundial', overlord: 'game', potter: 'astrolabe', parchment: 'sundial', dnd: 'sundial', skyrim: 'rune', darksouls: 'bonfire', undertale: 'pixel' };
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
    let slimeNo = 0;          // each drawing's clip path has a name of its own
    /** A slime in a ring of 24 lights: it fills up as the day goes on, sleeps from 22 to 6, and the light of the hour is the big one. */
    function slimeSvg(n, label) {
        const hour = Math.floor(n.minute / 60) % 24, asleep = hour >= 22 || hour < 6;
        const P = (r, a) => [(50 + r * Math.cos(a)).toFixed(1), (50 + r * Math.sin(a)).toFixed(1)];
        let ring = '';
        for (let i = 0; i < 24; i++) { const [x, y] = P(44, (i * 15 + 90) * Math.PI / 180); ring += `<circle cx="${x}" cy="${y}" r="${i === hour ? 3.4 : i % 6 === 0 ? 1.9 : 1.2}" opacity="${i <= hour ? 1 : 0.35}"/>`; }
        const body = 'M50 24C67 24 79 40 79 55C79 67 70 72 50 72C30 72 21 67 21 55C21 40 33 24 50 24Z';
        const top = (72 - 48 * (n.minute / 1440)).toFixed(1), id = 'rpgc-slime-' + (slimeNo = (slimeNo + 1) % 1e6);
        const eyes = asleep ? '<path d="M37 55q3.5 2.6 7 0M56 55q3.5 2.6 7 0" fill="none" stroke="#0b2430" stroke-width="2" stroke-linecap="round"/>'
            : '<path d="M36.5 53.5h7.5M56 53.5h7.5" stroke="#0b2430" stroke-width="4.2" stroke-linecap="round"/><path d="M38 52.6h2M57.5 52.6h2" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>';
        return `<svg viewBox="0 0 100 100" role="img" aria-label="${label}"><clipPath id="${id}"><path d="${body}"/></clipPath><g fill="currentColor">${ring}</g>`
            + `<path d="${body}" fill="#1d4a5c"/><g clip-path="url(#${id})"><path d="M20 ${top}q7.5 -3 15 0t15 0t15 0t15 0V74H20Z" fill="#5cd0f5"/><ellipse cx="40" cy="36" rx="8" ry="4.5" fill="#fff" opacity=".35" transform="rotate(-24 40 36)"/></g>`
            + `<path d="${body}" fill="none" stroke="#bdeeff" stroke-width="1.8"/>${eyes}</svg>`;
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
            : kind === 'bonfire' ? bonfireSvg(n, label) : kind === 'pixel' ? pixelSvg(n, label) : kind === 'slime' ? slimeSvg(n, label) : svg;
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
        wrap.appendChild(h('div', { class: 'rpgc-status ' + (st.kind || '') + (st.act ? ' rpgc-moved' : ''), role: 'status' }, st.act ? h('span', null, st.text) : st.text, st.act ? h('button', { class: 'rpgc-btn', onclick: st.act.run }, st.act.label) : null));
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

