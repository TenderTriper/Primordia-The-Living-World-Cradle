    // ── the mini panel: float it, minimise it, or pop it out to a second screen ──
    let floatBox = null, popWin = null, popLookObs = null;
    let tornDown = false;   // set first thing in the teardown: closing the pop-out then must not look like the user closing it (FE-8)
    function panelMode() { return (S() && S().uiPanelMode) || 'drawer'; }
    /** UI4-32/33: the host's drawer sits above the wide window and the floating panel. When the user brings either up
     *  (picks the mode, presses Open it or the round button), the drawer closes. A reload or a re-render never closes it. */
    function closeHostDrawer() { send({ type: 'close_drawer' }); }
    function setPanelMode(mode) {
        const s = S();
        if (!s) return;
        if (mode === 'wide' || mode === 'float') closeHostDrawer();
        state.wideOpenNext = mode === 'wide';
        s.uiPanelMode = mode;
        state.panelApplied = mode;
        saveSettings(false);
        applyPanelMode();
        render();
    }
    function drawerNote(text, action) {
        tab.root.replaceChildren(h('div', { class: 'rpgc rpgc-parked' + themeClass() }, h('p', { class: 'rpgc-note' }, text), h('button', { class: 'rpgc-btn primary', onclick: action }, 'Bring it back here')));
    }
    function applyPanelMode() {
        const mode = panelMode();
        if (mode !== 'wide') closeWideShell();
        if (mode === 'wide') {
            if (popWin) { const w = popWin; popWin = null; try { w.close(); } catch { /* gone */ } }
            if (floatBox) { floatBox.remove(); floatBox = null; }
            openWideShell();
            wideBox.appendChild(root);
            tab.root.replaceChildren(h('div', { class: 'rpgc rpgc-parked' + themeClass() }, h('p', { class: 'rpgc-note' }, 'The panel is in the wide window. Esc closes it.'),
                h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn primary', onclick: () => { closeHostDrawer(); showWide(true); } }, 'Open it'), h('button', { class: 'rpgc-btn', onclick: () => setPanelMode('drawer') }, 'Bring it back here'))));
        } else if (mode === 'float') {
            if (popWin) { try { popWin.close(); } catch { /* gone */ } popWin = null; }
            if (!floatBox) {
                const f = (S() && S().uiFloat) || {};
                floatBox = h('div', { class: 'rpgc-float', role: 'dialog', 'aria-label': 'Primordia' });
                themeSurface(floatBox);
                const bar = h('div', { class: 'rpgc-float-bar' }, h('span', { class: 'ttl' }, 'Primordia'),
                    h('button', { class: 'rpgc-mini', 'aria-label': 'Minimise', title: 'Minimise', onclick: () => { floatBox.classList.toggle('min'); clampFloat(); saveFloat(); } }, '\u2013'),
                    h('button', { class: 'rpgc-mini', 'aria-label': 'Enlarge', title: 'Enlarge', onclick: () => { floatBox.classList.toggle('big'); clampFloat(); saveFloat(); } }, '\u25A1'),
                    h('button', { class: 'rpgc-mini', 'aria-label': 'Pop out to a new window', title: 'Pop out (second screen)', onclick: () => setPanelMode('popout') }, '\u2197'),
                    h('button', { class: 'rpgc-mini', 'aria-label': 'Back to the drawer', title: 'Back to the drawer', onclick: () => setPanelMode('drawer') }, '\u21E5'));
                floatBox.appendChild(bar);
                floatBox.style.left = (f.x ?? 80) + 'px'; floatBox.style.top = (f.y ?? 80) + 'px';
                if (f.w) floatBox.style.width = f.w + 'px'; if (f.h) floatBox.style.height = f.h + 'px';
                if (f.min) floatBox.classList.add('min'); if (f.big) floatBox.classList.add('big');
                let drag = null;
                // FE-15: the window size is measured once when the drag starts (measuring forces a layout, too slow for every move
                // on a phone); each move clamps with it; the full clamp and the save run when the finger lifts or the drag is cancelled.
                bar.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = { x: e.clientX - floatBox.offsetLeft, y: e.clientY - floatBox.offsetTop, room: floatRoom(), minH: floatMinH() }; bar.setPointerCapture?.(e.pointerId); });
                bar.addEventListener('pointermove', (e) => { if (!drag) return; placeFloat(e.clientX - drag.x, e.clientY - drag.y, drag.room, drag.minH); });
                const endDrag = () => { if (drag) { drag = null; clampFloat(); saveFloat(); } };
                for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) bar.addEventListener(ev, endDrag);
                document.body.appendChild(floatBox);
                clampFloat();      // the saved place may be off this window (another device, a smaller window, a rotated phone): H2S-13
            }
            floatBox.appendChild(root);
            drawerNote('The panel is floating. Drag it by its bar; minimise or enlarge it there.', () => setPanelMode('drawer'));
        } else if (mode === 'popout') {
            if (!popWin || popWin.closed) {
                popWin = window.open('', 'rpgc_popout', 'width=460,height=860');
                if (!popWin) { state.status = { kind: 'warning', text: 'The browser blocked the pop-out window. Allow pop-ups for Lumiverse and try again.', act: { label: 'Open it now', run: () => { state.status = null; setPanelMode('popout'); } } };   // a tap is what a browser wants before it opens a window
                    const s = S(); s.uiPanelMode = 'drawer'; return applyPanelMode(); }
                popWin.document.title = 'Primordia — The Living World Cradle';
                syncPopoutLook(popWin);
                try { if (!popLookObs) { popLookObs = new MutationObserver(() => syncPopoutLook(popWin)); popLookObs.observe(document.documentElement, { attributes: true }); if (document.body) popLookObs.observe(document.body, { attributes: true, attributeFilter: ['class'] }); } } catch { /* optional */ }
                popWin.addEventListener('beforeunload', () => { popWin = null; if (tornDown) return; if (panelMode() === 'popout') { const s = S(); s.uiPanelMode = 'drawer'; saveSettings(false); applyPanelMode(); render(); } });
            }
            if (floatBox) { floatBox.remove(); floatBox = null; }
            let scroller = popWin.document.getElementById('rpgc-pop-scroll');
            if (!scroller) { scroller = popWin.document.createElement('div'); scroller.id = 'rpgc-pop-scroll'; scroller.tabIndex = -1; popWin.document.body.appendChild(scroller); }
            scroller.appendChild(root);
            try { scroller.focus({ preventScroll: true }); } catch { /* optional */ }
            drawerNote('The panel is in its own window.', () => setPanelMode('drawer'));
        } else {
            if (floatBox) { floatBox.remove(); floatBox = null; }
            if (popWin) { const w = popWin; popWin = null; try { w.close(); } catch { /* gone */ } }
            tab.root.replaceChildren(root);
        }
    }
    // ───────── the wide window: a side menu, a page head, cards in two columns ─────────
    // The icons are fixed drawings kept in this file (24×24, drawn in the text colour).
    const WIDE_ICONS = {
        // M4 (design contract b10, R2-icons-1): line icons on a 24 grid, stroke 1.6 (set in iconEl), round caps and joins, no fill
        world: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M4.4 7.5h15.2M4.4 16.5h15.2"/>',
        people: '<circle cx="12" cy="8" r="3"/><path d="M6.8 19.5a5.2 5.2 0 0 1 10.4 0z"/><circle cx="5.2" cy="10.2" r="2"/><path d="M2 18.5a3.6 3.6 0 0 1 3.4-3.6"/><circle cx="18.8" cy="10.2" r="2"/><path d="M22 18.5a3.6 3.6 0 0 0-3.4-3.6"/>',
        you: '<circle cx="12" cy="8" r="3.8"/><path d="M4.6 21a7.4 7.4 0 0 1 14.8 0z"/>',
        map: '<path d="M3 6.2l6-2.4 6 2.4 6-2.4v13.8l-6 2.4-6-2.4-6 2.4z"/><path d="M9 3.8v13.8M15 6.2v13.8"/><path d="M18 14.8c-1.2-1.3-1.9-2.2-1.9-3.1a1.9 1.9 0 0 1 3.8 0c0 .9-.7 1.8-1.9 3.1z"/>',
        magic: '<path d="M3.6 20.4 14 10"/><path d="M12.4 8.4l3.2 3.2"/><path d="M17 2.6l.9 2.1L20 5.6l-2.1.9L17 8.6l-.9-2.1-2.1-.9 2.1-.9z"/><path d="M20.6 11l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5z"/><path d="M8.6 3.6l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5z"/>',
        story: '<path d="M12 6.4C10.2 5 7 4.6 3 5v13.2c4-.4 7.2 0 9 1.5 1.8-1.5 5-1.9 9-1.5V5c-4-.4-7.2 0-9 1.4z"/><path d="M12 6.4v13.3"/>',
        letters: '<rect x="3" y="5.5" width="18" height="13" rx="2.2"/><path d="M3.6 7.6 12 13.2l8.4-5.6"/>',
        guide: '<path d="M12 6.4C10.2 5 7 4.6 3 5v13.2c4-.4 7.2 0 9 1.5 1.8-1.5 5-1.9 9-1.5V5c-4-.4-7.2 0-9 1.4z"/><path d="M12 15.6v-4M12 8.9h.01"/>',
        settings: '<path d="M10.3 5L10.7 2.7H13.3L13.7 5L15.7 5.8L17.7 4.5L19.5 6.3L18.2 8.3L19 10.3L21.3 10.7V13.3L19 13.7L18.2 15.7L19.5 17.7L17.7 19.5L15.7 18.2L13.7 19L13.3 21.3H10.7L10.3 19L8.3 18.2L6.3 19.5L4.5 17.7L5.8 15.7L5 13.7L2.7 13.3V10.7L5 10.3L5.8 8.3L4.5 6.3L6.3 4.5L8.3 5.8z"/><circle cx="12" cy="12" r="3"/>',
        test: '<path d="M9.4 3h5.2M10.4 3v6L5 18.9a1.7 1.7 0 0 0 1.5 2.5h11a1.7 1.7 0 0 0 1.5-2.5L13.6 9V3M7.4 15.2c1.6-.9 3-.9 4.6 0s3 .9 4.6 0"/><circle cx="10.2" cy="18" r=".6"/><circle cx="13.6" cy="17" r=".6"/>',
        trackers: '<rect x="3.5" y="3" width="17" height="18" rx="3"/><path d="M7 8.2l1.1 1.1 2-2.2M7 13.2l1.1 1.1 2-2.2M13 8.4h4.5M13 13.4h4.5M13 18h4.5"/><rect x="7" y="16.3" width="3.2" height="3.2" rx=".7"/>',
        // UI4-43: leaving the test zone is a door out, not the flask of the test zone beside it
        leave: '<path d="M13 4H7a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h6"/><path d="M10.5 12H21M17 8l4 4-4 4"/>'
    };
    function iconEl(id) {
        const el = h('span', { class: 'ico', 'aria-hidden': 'true' });
        el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${WIDE_ICONS[id] || WIDE_ICONS.trackers}</svg>`;
        return el;
    }
    const WIDE_PAGES = [
        ['world', 'World', 'The time, the place, and what the world says about it.'],
        ['people', 'People', 'Who is here, how they feel, and how far they have come.'],
        ['you', 'You', 'Your body, your mind, your skills and your bag.'],
        ['map', 'Map', 'Where everyone stands, and the places you know.'],
        ['magic', 'Magic & Skills', 'Spells, powers, skills and traits, and what you can learn next.'],
        ['story', 'Story', 'Quests, the chronicle and the chapters.'],
        ['letters', 'Letters', 'Your phone, and every letter, note and page you have read.']
    ];
    const WIDE_OTHER = { trackers: ['Trackers', 'What the story says right now.'], guide: ['Guide', 'How the bot, the preset and this panel work.'],
        settings: ['Settings', 'Everything you can switch on, off or change.'], test: ['Test zone', 'Try everything without a chat.'] };
    function wideOn() { return panelMode() === 'wide'; }
    function widePage() { return WIDE_PAGES.some(p => p[0] === state.widePage) ? state.widePage : 'world'; }
    /** Is this page's card shown now? Always outside the wide window, and in the test zone. */
    function wideShows(page) { return !wideOn() || page === '*' || widePage() === page; }      // the test zone has pages too

    function wideFrame(kids) {
        const s = S() || {};
        const view = state.view;
        const pages = !!state.wideHms;
        const page = view === 'settings' ? 'settings' : view === 'guide' ? 'guide' : view === 'sandbox' ? 'test' : pages ? widePage() : 'trackers';
        const meta = WIDE_PAGES.find(p => p[0] === page) || [page, ...(WIDE_OTHER[page] || ['', ''])];
        // the top bar goes in the head; notices go above the cards
        let bar = null;
        const lead = [], body = [];
        const take = (k) => {
            if (!k) return;
            if (k.nodeType === 11) { [...k.childNodes].forEach(take); return; }
            const cl = k.classList;
            if (!bar && cl && cl.contains('rpgc-top')) { bar = k; return; }
            // UI4-42: the Critical notice is a notice too; in a column of its own it left a large empty area beside the cards
            if (cl && (cl.contains('rpgc-status') || cl.contains('rpgc-hint') || cl.contains('rpgc-lead') || cl.contains('rpgc-danger'))) { lead.push(k); return; }
            body.push(k);
        };
        kids.forEach(take);
        const go = (v, p) => () => { state.view = v; if (p) state.widePage = p; state.wideScroll = 0; render(); };
        const item = (id, label, onclick, opt = {}) => h('button', { type: 'button', title: label, class: opt.empty ? 'empty' : null, 'aria-current': id === page ? 'page' : null, onclick },
            opt.icon || iconEl(id), h('span', { class: 'lbl' }, label), opt.n ? h('span', { class: 'n' }, String(opt.n)) : null);
        const counts = state.widePageCount || {};
        const testLabel = state.sandbox && view === 'sandbox' ? 'Leave test zone' : 'Test zone';
        const rail = h('nav', { class: 'rpgc-rail' + (s.uiWideRail !== false ? ' labels' : ''), 'aria-label': 'Pages' },
            pages ? WIDE_PAGES.map(([id, label]) => item(id, label, go('trackers', id), { empty: !counts[id] })) : state.sandbox ? null : item('trackers', 'Trackers', go('trackers')),
            h('div', { class: 'sep' }), h('div', { class: 'grow' }),
            item('guide', 'Guide', go('guide'), { icon: perchOn() ? h('span', { class: 'ico', 'aria-hidden': 'true' }, h('img', { src: PERCH_S, alt: '' })) : null }),
            s.uiTestZone === false && !state.sandbox ? null : item('test', testLabel, () => {
                if (state.sandbox && state.view !== 'sandbox') { state.view = 'sandbox'; render(); } else if (state.sandbox) leaveSandbox(); else enterSandbox();
            }),
            // on a page of the test zone, the way back to your own chat is its own button
            state.sandbox && view !== 'sandbox' ? item('leave', 'Leave test zone', () => leaveSandbox()) : null,
            item('settings', 'Settings', go('settings')));
        const pico = h('div', { class: 'pico', 'aria-hidden': 'true' }, iconEl(page));
        const head = h('header', { class: 'rpgc-whead' }, pico,
            h('div', { class: 'ttl' }, h('h2', null, meta[1]), h('p', { class: 'sub' }, meta[2])),
            h('div', { class: 'acts' }, bar,
                h('button', { type: 'button', class: 'dockbtn', title: 'Back to the drawer: the normal side panel', 'aria-label': 'Back to the drawer', onclick: () => setPanelMode('drawer') }, '\u21E5'),
                h('button', { type: 'button', class: 'xbtn', title: 'Close. The round button in the corner brings it back.', 'aria-label': 'Close the wide window', onclick: () => hideWide() }, '×')));
        const cols = view === 'trackers' || view === 'settings' || view === 'sandbox';
        let content;
        if (view === 'trackers' && pages && !body.length) content = h('div', { class: 'rpgc-wempty' }, 'Nothing on this page yet in this chat. It fills in as the story gives it something.');
        else content = h('div', { class: cols ? 'rpgc-wcols' + (body.length === 1 ? ' solo' : '') : 'rpgc-wone' }, ...body);   // one card alone takes the whole width
        return [rail, h('div', { class: 'rpgc-wmain' }, head, h('div', { class: 'rpgc-wbody' }, lead.length ? h('div', { class: 'rpgc-wlead' }, ...lead) : null, content))];
    }

    // The wide window lives on the page itself, over the chat. Closing it leaves a round button in the corner (Perch, when he is on).
    var wideBack, wideBox, wideLaunch;
    function openWideShell() {
        const fresh = !wideBox;
        if (fresh) {
            wideBack = h('div', { class: 'rpgc-wide-back', onclick: () => hideWide() });
            wideBox = h('div', { class: 'rpgc-wide-box', role: 'dialog', 'aria-label': 'Primordia' });
            wideLaunch = h('button', { type: 'button', class: 'rpgc-launch', title: 'Open Primordia (drag to move)', 'aria-label': 'Open Primordia' });
            dragLaunch(wideLaunch, () => { closeHostDrawer(); showWide(true); });
            themeSurface(wideBox); themeSurface(wideLaunch);
            document.body.append(wideBack, wideBox, wideLaunch);
            restoreLaunch(wideLaunch);
        }
        if (fresh || state.wideOpenNext) showWide(!!state.wideOpenNext, false);   // opened when picked; after a reload it waits behind its button
        state.wideOpenNext = false;
    }
    /** M1: a surface of its own (the wide window box, the floating panel, a round button, a modal root) carries the panel's theme
     *  classes too, so it reads the theme's tokens (design contract §e1). Classes of its own (min, big, dragging…) stay. */
    function themeSurface(el) {
        if (!el) return;
        const want = themeClass().split(' ').filter(Boolean);
        const have = [...el.classList].filter(c => /^(theme-|density-|text-|pscale-)/.test(c) || c === 'rpgc-easy');
        if (have.join(' ') === want.join(' ')) return;
        el.classList.remove(...have);
        if (want.length) el.classList.add(...want);
    }
    /** Every surface outside the panel root follows the theme (called on each render, as the root is). */
    function themeSurfaces() {
        const parked = tab.root.querySelector(':scope > .rpgc-parked');   // the drawer's note while the panel is elsewhere
        for (const el of [wideBox, floatBox, wideLaunch, perchBtn, parked]) themeSurface(el);
        // a fight modal: its root and the panel inside it (each .rpgc reads its own theme class's tokens)
        for (const m of [chooserModal, immModal]) if (m) { themeSurface(m.root); for (const el of m.root.querySelectorAll(':scope > .rpgc')) themeSurface(el); }
    }
    function paintLaunch() {
        // the round button carries the Primordia seal (the extension's mark, not the mascot, so it shows with Perch off too)
        for (const b of [wideLaunch, perchBtn]) if (b) b.replaceChildren(h('img', { src: PRIMORDIA_SEAL, alt: '', draggable: 'false' }));
        // "off" keeps the round button away; the drawer tab still opens the wide window
        if (wideLaunch && wideBox) wideLaunch.hidden = !wideBox.hidden || perchFloatMode() === 'off';
    }
    function perchFloatMode() { const v = S() && S().uiPerchFloat; return v === 'always' || v === 'off' ? v : 'wide'; }
    // Esc closes the wide window (not while typing, and not while a pop-up of its own is open)
    const onEscKey = (e) => {
        if (e.key !== 'Escape' || e.defaultPrevented || !wideBox || wideBox.hidden) return;
        const t = e.target;
        if (t && t.closest && (t.closest('input, textarea, select, [contenteditable="true"]') || t.closest('.rpgc-costpop, .rpgc-pop, dialog[open]'))) return;
        if (document.querySelector('.rpgc-costpop:not([hidden])')) return;
        hideWide();
    };
    document.addEventListener('keydown', onEscKey);
    // Perch can be dragged anywhere on the screen, and he stays where he is put (as a share of the window,
    // so he survives a resize). A press that does not move is a click.
    function placeLaunch(btn, x, y) {
        const w = btn.offsetWidth || 54, hh = btn.offsetHeight || 54;
        // the lowest 112px stay free for the chat's input bar (UI4-36), the clearance the button has by default (.rpgc-launch)
        const X = Math.max(4, Math.min(window.innerWidth - w - 4, x)), Y = Math.max(4, Math.min(window.innerHeight - hh - 112, y));
        btn.style.left = X + 'px'; btn.style.top = Y + 'px'; btn.style.right = 'auto'; btn.style.bottom = 'auto';
    }
    function restoreLaunch(btn) {
        const p = S() && S().uiLaunchPos;
        if (btn && p && Number.isFinite(p.fx) && Number.isFinite(p.fy)) placeLaunch(btn, p.fx * window.innerWidth, p.fy * window.innerHeight);
        else if (btn) { btn.style.left = ''; btn.style.top = ''; btn.style.right = ''; btn.style.bottom = ''; }
    }
    function dragLaunch(btn, onClick) {
        let id = null, sx = 0, sy = 0, ox = 0, oy = 0, moved = false;
        btn.addEventListener('pointerdown', (e) => {
            if (e.button !== undefined && e.button !== 0) return;
            id = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false;
            const r = btn.getBoundingClientRect(); ox = r.left; oy = r.top;
            try { btn.setPointerCapture(id); } catch { /* optional */ }
        });
        btn.addEventListener('pointermove', (e) => {
            if (id === null || e.pointerId !== id) return;
            const dx = e.clientX - sx, dy = e.clientY - sy;
            if (!moved && Math.hypot(dx, dy) < 6) return;
            moved = true; btn.classList.add('dragging');
            placeLaunch(btn, ox + dx, oy + dy);
        });
        const end = (e) => {
            if (id === null || (e && e.pointerId !== id)) return;
            id = null; btn.classList.remove('dragging');
            if (moved) {
                const r = btn.getBoundingClientRect(), s = S();
                if (s) { s.uiLaunchPos = { fx: +(r.left / window.innerWidth).toFixed(4), fy: +(r.top / window.innerHeight).toFixed(4) }; saveSettings(false); }
                for (const b of [wideLaunch, perchBtn]) if (b && b !== btn) restoreLaunch(b);
            }
        };
        btn.addEventListener('pointerup', end);
        btn.addEventListener('pointercancel', end);
        btn.addEventListener('click', (e) => { if (moved) { moved = false; e.preventDefault(); return; } onClick(); });
        btn.addEventListener('keydown', (e) => {            // the arrow keys move him too
            const step = e.shiftKey ? 40 : 10, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
            if (!d) return;
            e.preventDefault();
            const r = btn.getBoundingClientRect();
            placeLaunch(btn, r.left + d[0], r.top + d[1]);
            const s = S(); if (s) { const r2 = btn.getBoundingClientRect(); s.uiLaunchPos = { fx: +(r2.left / window.innerWidth).toFixed(4), fy: +(r2.top / window.innerHeight).toFixed(4) }; saveSettings(false); }
        });
    }
    // Perch on the screen in every window, as a quick way back to the panel (Settings → Look)
    var perchBtn;
    function openPanelFromPerch() {
        const mode = panelMode();
        if (mode === 'wide') { closeHostDrawer(); showWide(true); return; }
        if (mode === 'float' && floatBox) { closeHostDrawer(); floatBox.classList.remove('min'); saveFloat(); return; }
        if (mode === 'popout') { if (popWin && !popWin.closed) { try { popWin.focus(); } catch { /* blocked */ } } else applyPanelMode(); return; }
        try { if (tab && typeof tab.activate === 'function') tab.activate(); } catch { /* the drawer opens from its own tab */ }
    }
    function syncPerchButton() {
        const s = S();
        const want = !!s && s.uiPerchFloat === 'always' && panelMode() !== 'wide';
        if (!want) { if (perchBtn) { perchBtn.remove(); perchBtn = undefined; } return; }
        if (!perchBtn) {
            perchBtn = h('button', { type: 'button', class: 'rpgc-launch rpgc-perchfloat', title: 'Open Primordia (drag to move)', 'aria-label': 'Open Primordia' });
            themeSurface(perchBtn);
            dragLaunch(perchBtn, openPanelFromPerch);
            document.body.appendChild(perchBtn);
            restoreLaunch(perchBtn);
        }
        paintLaunch();
    }
    const onWinResize = () => { for (const b of [wideLaunch, perchBtn]) if (b) restoreLaunch(b); clampFloat(); };
    window.addEventListener('resize', onWinResize);
    function showWide(open = true, paint = true) {
        if (!wideBox) return;
        // UI4-32: the host's drawer sits above the wide window; it closes whenever the window comes up (Open it, the round button, picking Wide)
        wideBox.hidden = !open;
        wideBack.hidden = !open;
        wideLaunch.hidden = open || perchFloatMode() === 'off';
        paintLaunch();
        if (open && paint) render();
    }
    function hideWide() { if (wideBox && !wideBox.hidden) showWide(false); }
    function closeWideShell() {
        for (const el of [wideBack, wideBox, wideLaunch]) if (el) el.remove();
        wideBack = wideBox = wideLaunch = undefined;
    }

    // One rule for where the floating panel may be, on restore, after a drag, after minimise / enlarge and on a window resize (H2S-13, UI4-36):
    // its bar stays within the window (40px of it at least), and it never reaches down over the chat's input bar: the lowest 112px
    // (the same clearance as the round button, see .rpgc-launch) stay free, and its height is capped to what is left above them.
    // The window size is measured the way the CSS does (--app-scaled-viewport-*), so it holds under the host's UI scale too.
    function clampFloat() {
        const room = floatRoom();
        if (room) clampFloatTo(room);
    }
    // the window's usable size in the panel's own (UI-scaled) pixels, or null when it cannot be measured
    function floatRoom() {
        if (!floatBox || !floatBox.isConnected) return null;
        const probe = h('div', { style: 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;width:var(--app-scaled-viewport-width, calc(100vw / var(--lumiverse-ui-scale, 1)));height:calc(var(--app-scaled-viewport-height, calc(100vh / var(--lumiverse-ui-scale, 1))) - 112px - env(safe-area-inset-bottom, 0px))' });
        document.body.appendChild(probe);
        const vw = probe.offsetWidth, room = probe.offsetHeight - 1;   // 1px for rounding
        probe.remove();
        return vw && room ? { vw, room } : null;
    }
    function floatMinH() {
        const barH = (floatBox.firstChild && floatBox.firstChild.offsetHeight) || 34;
        return floatBox.classList.contains('min') ? barH : (parseFloat(getComputedStyle(floatBox).minHeight) || 160);   // UIS-1: the CSS min-height, which follows the panel size
    }
    function clampFloatTo(r) {
        if (!floatBox || !floatBox.isConnected) return;
        placeFloat(floatBox.offsetLeft, floatBox.offsetTop, r, floatMinH());
    }
    // writes only (no layout reads), so a drag can call it on every move
    function placeFloat(x0, y0, r, minH) {
        if (!r) { floatBox.style.left = x0 + 'px'; floatBox.style.top = y0 + 'px'; return; }
        const x = Math.max(0, Math.min(r.vw - 40, x0)), y = Math.max(0, Math.min(r.room - minH, y0));
        floatBox.style.left = x + 'px'; floatBox.style.top = y + 'px';
        floatBox.style.maxHeight = Math.max(minH, r.room - y) + 'px';
    }
    function saveFloat() {
        if (!floatBox) return;
        const s = S(); s.uiFloat = { x: floatBox.offsetLeft, y: floatBox.offsetTop, w: floatBox.offsetWidth || null, h: floatBox.offsetHeight || null, min: floatBox.classList.contains('min'), big: floatBox.classList.contains('big') };
        saveSettings(false);
    }
    function closedByDefault(id) { if (state.open[id] === undefined) state.open[id] = false; return state.open; }

    function renderLoreSettings() {
        const s = S();
        const L = () => (s.lore = s.lore || {});
        const rep = state.lore || null;
        // The status line is the point of this panel: it says what the last side call actually
        // carried, so "the fight ignored my lorebook" becomes something you can see.
        let note;
        if (!s.lore || s.lore.enabled === false) note = 'Off.';
        else if (!rep) note = 'Nothing sent yet.';
        else if (rep.names && rep.names.length) note = `${rep.names.length} entr${rep.names.length === 1 ? 'y' : 'ies'} sent${rep.where ? ` to the ${rep.where}` : ''}.`;
        else if (!rep.pooled) note = 'No world books are reaching this chat. Attach one to the character, the persona or the chat, or activate it globally.';
        else note = 'Nothing matched the last call. Check that your entries\' keywords appear in the scene.';

        return section('s-lore', 'Lorebook context', state.open, rep && rep.names && rep.names.length ? `${rep.names.length}` : null,
            h('p', { class: 'rpgc-note' }, 'Lumiverse gives the chat\'s own reply its world books. It does not give them to the extension\'s calls — those are direct calls to the model. Without this, fights, the tracker and the companion block ran with no lore at all.'),
            toggle('Send lore with the extension\'s calls', () => s.lore?.enabled !== false, v => { L().enabled = v; }, 'Your world books go with fights, the tracker and the side-panel block. Without this, those calls see none of your lore.'),
            h('h4', null, 'Send lore with'),
            toggle('Fight calls', () => L().inCombat !== false, v => { L().inCombat = v; }, 'The setup, every round and the aftermath. The fights themselves are set up under Fights.'),
            toggle('Tracker and companion calls', () => L().inTracker !== false, v => { L().inTracker = v; }, 'What the panels are read from.'),
            toggle('Portrait calls', () => !!L().inPortraits, v => { L().inPortraits = v; }, 'Off by default: most lore is rules, not faces.'),
            h('h4', null, 'How lore is found'),
            toggle('Watch the chat\u2019s world info', () => L().watch !== false, v => { L().watch = v; },
                'Lets fights and the tracker pull entries the chat itself never triggered \u2014 an enemy\u2019s own entry, an ability\u2019s rules. The cost: while any extension watches world info, Lumiverse builds every prompt on its main thread instead of its faster worker pool, for every chat on this server. Turning it off takes effect when the extension restarts (disable and enable it in the Extensions panel); turning it on works at once.'),
            toggle('Also match the scene itself', () => L().matchSceneTerms !== false, v => { L().matchSceneTerms = v; },
                'Lumiverse matches lore against the chat. A fight happens outside the chat, so its enemies and abilities would never pull their own entries without this.'),
            toggle('Report what was sent', () => L().showInPanel !== false, v => { L().showInPanel = v; }, 'The panel lists which entries each call carried, so a missing entry is easy to spot.'),
            h('p', { class: 'rpgc-note' }, note),
            rep && rep.names && rep.names.length ? h('p', { class: 'rpgc-note' }, rep.names.join(' · ')) : null,
            rep && rep.exact === false ? h('p', { class: 'rpgc-note' }, 'Without the "world books" permission the extension approximates activation itself. Grant it in the Extensions panel for the host\'s exact result.') : null);
    }

    function renderEngineSettings() {
        const s = S();
        const C = () => (s.hmsCore = s.hmsCore || {});
        const M = () => (s.memory = s.memory || {});
        const rep = state.lore || null;
        return section('s-engine', 'Engine core & memory', state.open, null,
            h('h4', null, 'The engine core in fights'),
            h('p', { class: 'rpgc-note' }, 'Your bot keeps its combat law in the card — the rank hierarchy, STATE IS GOD, the lethality gate, how power is actually compared. The fight calls always received the card, but as "information about the characters", so a rules engine read as flavour. It is now sent as the engine, and binding.'),
            toggle('Run the core in fights', () => C().inCombat !== false, v => { C().inCombat = v; },
                'The setup, every round and the aftermath. The aftermath renders the HUD; the JSON calls are told not to.'),

            h('h4', null, 'Long-term memory'),
            h('p', { class: 'rpgc-note' }, 'Lumiverse feeds the chat\'s own reply from the Memory Cortex and the vectorised chunk store. A fight got neither, so it knew only the last few messages. This retrieves what is relevant to the fight rather than widening the history window.'),
            toggle('Use memory', () => M().enabled !== false, v => { M().enabled = v; }, 'Lumiverse\u2019s long-term memory goes with the extension\u2019s calls.'),
            toggle('In fights', () => M().inCombat !== false, v => { M().inCombat = v; }, 'Fight setups recall what matters about the people in them.'),
            toggle('In the tracker and companion block', () => !!M().inTracker, v => { M().inTracker = v; }, 'Off by default: the tracker reads the latest reply, where recall rarely helps.'),
            toggle('Memory Cortex (entities, relations, arc)', () => M().cortex !== false, v => { M().cortex = v; }, 'Who is who and how they relate, from Lumiverse\u2019s Memory Cortex.'),
            toggle('Long-term chat chunks', () => M().longTerm !== false, v => { M().longTerm = v; }, 'Passages from far back in this chat that match the scene.'),
            rep && rep.memory && rep.memory.length ? h('p', { class: 'rpgc-note' }, `Last call recalled: ${rep.memory.join(' · ')}.`)
                : rep && rep.memoryOn === false ? h('p', { class: 'rpgc-note' }, 'Memory is off, or the "memories" permission has not been granted.')
                : h('p', { class: 'rpgc-note' }, 'Nothing recalled yet.'));
    }

    // Settings → Limits (Prompt 1, P6): every cap on what is sent to the model or kept by the panel, in one section, in the order of the list.
    // The backend keeps its own table of the ones with a reader there (010 LIMITS); tests/regress/pw-limits-panel.test.mjs holds the two to the same keys, defaults and ranges.
    // mode: how a typed value is taken, as each control did where it lived: 0 only the lowest end is kept, 1 both ends, 2 both ends, rounded, and the section repaints, 3 any number as typed. block: the note is a paragraph under the row, not beside the box.
    /* LIMITS:BEGIN */
    const LIMITS = [
        { key: 'lore.maxEntries', label: 'Lorebook entries per reply', def: 20, min: 1, max: 80, mode: 0 },
        { key: 'lore.maxChars', label: 'Lorebook text per reply (characters)', def: 6000, min: 500, max: 60000, step: 500, mode: 0 },
        { key: 'lore.scanDepth', label: 'Messages scanned for lorebook keys', def: 6, min: 1, max: 20, mode: 1 },
        { key: 'hmsCore.maxChars', label: 'HMS engine card text (characters)', def: 80000, min: 2000, max: 200000, step: 1000, mode: 0, note: 'The cores run roughly 30–52k characters (~8–13k tokens), so the default carries the largest whole. It is real cost on every fight call — but it is the same core the chat itself runs on every turn. Lowering it truncates the core, which is worse than leaving it off.', block: true },
        { key: 'memory.topK', label: 'Memories recalled per reply', def: 6, min: 1, max: 30, mode: 0 },
        { key: 'memory.maxChars', label: 'Memory text per reply (characters)', def: 4000, min: 500, max: 40000, step: 500, mode: 0 },
        { key: 'chapters.budget', label: 'Story-so-far text (characters)', def: 4000, min: 500, max: 40000, step: 500, mode: 0, note: 'When the summaries run past this limit, the newest chapters are kept.', block: true },
        { key: 'chapters.fightBudget', label: 'Story-so-far text in fights (characters)', def: 3000, min: 500, max: 20000, step: 500, mode: 1 },
        { key: 'chronicle.macroMax', label: 'Chronicle entries sent to the model', def: 12, min: 1, max: 60, mode: 1 },
        { key: 'updateDepth', label: 'Messages read by the separate tracker call', def: 4, min: 1, max: 50, mode: 0 },
        { key: 'encounterSettings.historyDepth', label: 'Messages read by fight calls', def: 8, min: 1, max: 50, mode: 0 },
        { key: 'hmsSystems.characters.tellMax', label: 'Profiles sent with each reply', def: 6, min: 1, max: 20, mode: 1 },
        { key: 'hmsSystems.characters.askMax', label: 'New profiles asked for per reply', def: 3, min: 1, max: 6, mode: 1 },
        { key: 'hmsSystems.forge.storyChars', label: 'Story text sent with a forged card (characters)', def: 16000, min: 4000, max: 60000, step: 1000, mode: 1 },
        { key: 'hmsSystems.minds.tellFull', label: 'People whose minds are sent in full', def: 4, min: 1, max: 12, mode: 1 },
        { key: 'hmsSystems.minds.maxHidden', label: 'Hidden events open at once', def: 3, min: 1, max: 6, mode: 1 },
        { key: 'hmsSystems.rivals.max', label: 'Rivals at once', def: 3, min: 1, max: 5, mode: 1 },
        { key: 'hmsSystems.quests.maxThreads', label: 'Plot threads asked for', def: 6, min: 2, max: 8, mode: 1 },
        { key: 'hmsSystems.quests.maxObjectives', label: 'Objectives asked for', def: 5, min: 1, max: 6, mode: 1 },
        { key: 'positions.maxFeatures', label: 'Map features per room', def: 12, min: 4, max: 16, mode: 1 },
        { key: 'hmsSystems.minds.maxStep', label: 'How far a feeling may move in one reply', def: 2, min: 1, max: 4, mode: 1, note: 'FrankenSIM: 2.' },
        { key: 'hmsSystems.relations.maxStep', label: 'How far a relation bar may move in one reply', def: 15, min: 1, max: 100, mode: 3 },
        { key: 'hmsSystems.relations.keep', label: 'People whose relations are kept', def: 60, min: 10, max: 300, mode: 3, note: 'The most recently seen are kept.' },
        { key: 'hmsSystems.injuries.maxText', label: 'Injury text length', def: 80, min: 40, max: 300, mode: 2, note: 'How many characters a wound you add by hand may have in \u201CWhat happened\u201D (40 to 300, 80 as shipped). Longer text goes to the story too, when \u201CTell the story about them\u201D is on.' },
        { key: 'immersive.logSize', label: 'Fight log lines kept', def: 12, min: 3, max: 50, mode: 1 },
        { key: 'trackerTimeoutSec', label: 'Seconds before a tracker call gives up', def: 180, min: 20, max: 1800, mode: 0 }
    ];
    /* LIMITS:END */
    const LIMITS_INTRO = 'Caps on what is sent to the model with each reply and what the panel keeps. The defaults are the tested values; larger numbers send more text and cost more.';
    function limitRow(L) {
        const s = S();
        const cur = pathGet(s, L.key);
        const put = (v) => pathSet(s, L.key, v);
        const take = (e) => {
            const v = Number(e.target.value);
            if (L.mode === 3) { if (Number.isFinite(v)) { put(v); saveSettings(false); } return; }
            if (L.mode === 2) { if (Number.isFinite(v) && e.target.value !== '') { put(Math.min(L.max, Math.max(L.min, Math.round(v)))); saveSettings(false); render(); } return; }
            const n = parseInt(e.target.value, 10) || L.def;
            put(L.mode === 0 ? Math.max(L.min, n) : Math.max(L.min, Math.min(L.max, n)));
            e.target.value = String(pathGet(s, L.key));
            saveSettings(false);
        };
        const attrs = { type: 'number', min: String(L.min), max: String(L.max), value: String(typeof cur === 'number' ? cur : L.def), 'aria-label': L.label, onchange: take };
        if (L.step) attrs.step = String(L.step);
        const row = h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, L.label), h('input', attrs), L.note && !L.block ? h('span', { class: 'rpgc-note' }, L.note) : null);
        return L.note && L.block ? [row, h('p', { class: 'rpgc-note' }, L.note)] : [row];
    }
    function renderLimitsSettings() {
        return section('s-limits', 'Limits', closedByDefault('s-limits'), null,
            h('p', { class: 'rpgc-note' }, LIMITS_INTRO),
            ...LIMITS.flatMap(limitRow));
    }

    function renderHmsSettings() {
        const s = S();
        const modeSel = h('select', { 'aria-label': 'HMS mode', onchange: (e) => { s.hmsMode = e.target.value; saveSettings(); } },
            h('option', { value: 'auto' }, 'Automatic (on when the chat has a WORLD STATE HUD)'),
            h('option', { value: 'on' }, 'Always on'),
            h('option', { value: 'off' }, 'Off (classic RPG Companion)'));
        modeSel.value = s.hmsMode || 'auto';
        return section('s-hms', 'HMS engine', state.open, hmsOn() ? 'active' : 'not detected',
            h('p', { class: 'rpgc-note' }, 'In HMS chats the WORLD STATE HUD is the tracker. The extension reads it and never asks the model for a competing one.'),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Mode'), modeSel),
            toggle('Ask for present characters and thoughts', () => s.hmsCompanion, v => { s.hmsCompanion = v; }, 'A small block after the prose, hidden from the chat. Off means the extension adds nothing to the reply at all.'),
            toggle('Fetch a forgotten side-panel block', () => s.catchUp !== false, v => { s.catchUp = v; }, 'Some models leave the block out now and then. Only then, it is fetched with a quick second call, so the panel does not go stale. Three misses running and the panel suggests Separate mode.'),
            toggle('Watch for dropped HUD lines', () => s.hmsGuard, v => { s.hmsGuard = v; }, 'Flags lines that vanish between replies, with a one-click restore.'),
            toggle('Remind the model of pinned lines', () => s.hmsPinReminder, v => { s.hmsPinReminder = v; }, 'Your pinned HUD lines are repeated in the prompt, so they are less likely to drop in the first place.'));
    }


    // ── start ──
    render();
    syncChat();
    if (!state.chatId) requestState();

    return () => {
        tornDown = true;                    // first: the pop-out's own beforeunload must not write "drawer" over the saved mode (FE-8)
        try { if (floatBox) floatBox.remove(); if (popWin && !popWin.closed) popWin.close(); } catch { /* gone */ }
        clearInterval(pollTimer);
        flushTrackers();                    // a tracker edit made in the last 350 ms is still saved (FE-9)
        flushSettings();                    // a change made in the last moment is still saved
        clearTimeout(settingsTimer);
        // everything the panel put on the page itself (MOB-14): the wide window and its buttons, Perch, the listeners, the observer
        try { closeWideShell(); } catch { /* gone */ }
        try { if (perchBtn) { perchBtn.remove(); perchBtn = undefined; } } catch { /* gone */ }
        document.removeEventListener('keydown', onEscKey);
        window.removeEventListener('resize', onWinResize);
        try { if (popLookObs) { popLookObs.disconnect(); popLookObs = null; } } catch { /* gone */ }
        if (cardRO) cardRO.disconnect();
        for (const t of ['setFindT', 'guideT', 'ngTimer', 'ngF']) clearTimeout(state[t]);
        mapCardStop();
        mapDrawStop();
        try { if (immModal) immModal.dismiss(); } catch { /* ignore */ }
        try { if (chooserModal) chooserModal.dismiss(); } catch { /* ignore */ }
        evUnsubs.forEach(u => { try { u(); } catch { /* ignore */ } });
        try { unsubBackend(); } catch { /* ignore */ }
        try { refreshAction.destroy(); } catch { /* ignore */ }
        try { openAction.destroy(); } catch { /* ignore */ }
        try { fightAction.destroy(); } catch { /* ignore */ }
        try { worldAction.destroy(); } catch { /* ignore */ }
        try { if (encModal) encModal.dismiss(); } catch { /* ignore */ }
        clearTimeout(plotTimer);
        try { tab.destroy(); } catch { /* ignore */ }
        removeWeather();
        removeStyle();
    };
}
