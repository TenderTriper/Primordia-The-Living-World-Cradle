    // ── Ask Perch (Wave 4D, task 99) ──
    // The question box under Perch's card in the guide (contract-draft §7). The panel picks the parts of the guide that fit the question and
    // sends them with the notes; the backend asks the model and hands back `state.perch` = { busy, log: [{ q, a, verdict, read, at }], error }.
    const PERCH_GUIDE_MAX = 14000;
    const PERCH_VERDICTS = { intended: ['Works as meant', 'on'], bug: ['Looks like a bug', 'warm'], unsure: ['Perch is not sure', ''] };
    // words of a question that say nothing about which part it is about
    const PERCH_STOP = new Set(('the and for are was were why does did how what when where who which can could will would should not with from this that these those '
        + 'its there here have has had but you your yours they them their his her she him some any all one out into about just still also than then now '
        + 'get got doing done dont doesnt cant wont isnt arent didnt very much many more most other only like make made use used see say says stay stays').split(' '));

    /** A heading as it is compared: without marks, a section number and a full stop. */
    const perchName = (t) => String(t || '').toLowerCase().replace(/[`*"'\u201C\u201D\u2018\u2019]/g, '').replace(/^[#\s]+/, '').replace(/^\d+\.\s*/, '').replace(/[\s.]+$/, '').trim();

    /** The guide cut at its ## and ### headings, and where something goes wrong at the rows of the table. `sec` is the section as
     *  renderGuide numbers it; a heading with nothing under it has no `text`, but can still be named. */
    let perchCut = null;
    function perchParts() {
        if (perchCut) return perchCut;
        const out = [];
        const add = (title, sec, level, body, row = false) => {
            const name = title.replace(/[*`]/g, '');
            const said = body.join('\n').replace(/^(?:\s|---)+|(?:\s|---)+$/g, '');
            out.push({ name, sec, level, row, body: said, text: said ? `${'#'.repeat(level)} ${name}\n${said}` : '' });
        };
        guideSections(GUIDE_MD).secs.forEach((sec, i) => {
            const troubles = /goes wrong/i.test(sec.title);
            let part = { title: sec.title, level: 2, body: [] }, fence = false;
            sec.lines.forEach((line, n) => {
                if (/^\s*```/.test(line)) fence = !fence;
                const head = !fence && line.match(/^###\s+(.+?)\s*$/);
                if (head) { add(part.title, i, part.level, part.body); part = { title: head[1], level: 3, body: [] }; return; }
                if (troubles && !fence && /^\s*\|/.test(line)) {
                    const cells = line.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
                    // neither the line of dashes nor the heading row above it is a row of its own
                    if (!cells.every(c => /^:?-{3,}:?$/.test(c)) && !/^\s*\|\s*:?-{3}/.test(sec.lines[n + 1] || '')) add(cells[0], i, 3, cells.slice(1), true);
                    return;
                }
                part.body.push(line);
            });
            add(part.title, i, part.level, part.body);
        });
        return (perchCut = out);
    }

    const perchStem = (w) => {
        let s = w.replace(/ies$/, 'y');
        if (s.length > 3 && s.endsWith('s') && !s.endsWith('ss')) s = s.slice(0, -1);
        if (s.length > 5) s = s.replace(/(?:ing|ed)$/, '');
        return s.length > 3 ? s.replace(/e$/, '') : s;
    };
    function perchWords(text) {
        const words = String(text).toLowerCase().replace(/['\u2019]/g, '').match(/[\p{L}\p{N}]+/gu) || [];
        return words.filter(w => w.length >= 3 && !PERCH_STOP.has(w)).map(perchStem);
    }

    /** The parts that fit a question best, whole, up to the cap. A word counts 5 in a title and 1 in the text, a rare word more. A question
     *  no part knows a word of (one in another language) gets the rows of what goes wrong. */
    function perchPick(question) {
        const parts = perchParts().filter(p => p.text);
        const sets = parts.map(p => ({ name: new Set(perchWords(p.name)), body: new Set(perchWords(p.body)) }));
        const asked = [...new Set(perchWords(question))];
        const weight = asked.map(w => Math.log(1 + parts.length / Math.max(1, sets.filter(s => s.name.has(w) || s.body.has(w)).length)));
        const scored = parts.map((p, i) => ({ p, score: asked.reduce((n, w, k) => n + ((sets[i].name.has(w) ? 5 : 0) + (sets[i].body.has(w) ? 1 : 0)) * weight[k], 0) }))
            .filter(x => x.score > 0).sort((a, b) => b.score - a.score);
        const out = [];
        let size = 0;
        for (const p of scored.length ? scored.map(x => x.p) : parts.filter(x => x.row)) {
            const more = p.text.length + (out.length ? 2 : 0);
            if (size + more > PERCH_GUIDE_MAX) continue;
            out.push(p);
            size += more;
        }
        return out;
    }

    /** The part of the guide a READ line names, or null. */
    function perchRead(title) {
        const want = perchName(title);
        return want ? perchParts().find(p => perchName(p.name) === want) || null : null;
    }
    function perchShow(part) {
        clearTimeout(state.guideT);
        state.guideFind = '';
        state.open['g-' + part.sec] = true;
        render();
        setTimeout(() => {
            const sec = root.querySelector(`.rpgc-guide details[data-open-key="g-${part.sec}"]`);
            if (!sec) return;
            const at = part.level === 3 ? [...sec.querySelectorAll(part.row ? 'tbody td:first-child' : 'h4')].find(e => perchName(e.textContent) === perchName(part.name)) : null;
            (at || sec).scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 30);
    }

    /** The tick holds for the chat it was set in, so it never sends another chat's reply. */
    const perchTicked = () => !!state.perchReply && state.perchReply === state.chatId;
    const perchInZone = () => !!state.sandbox || state.chatId === SANDBOX_ID;

    function perchAsk() {
        const q = String(state.perchQ || '').trim();
        if (!q) { const box = root.querySelector('#rpgc-perch-q'); if (box) box.focus(); return; }
        if (state.perch?.busy || perchInZone()) return;
        state.perchSent = q;
        const box = root.querySelector('#rpgc-perch-q');
        if (box) box.__rpgcV0 = box.value;      // sent: what is in the box is not unsent, so the state may be drawn though the box keeps the focus
        send({ type: 'perch_ask', chatId: state.chatId, q, guide: perchPick(q).map(p => p.text).join('\n\n'), notes: PERCH_MD, reply: perchTicked() });
    }

    /** "Make a bug report": the report of Settings → Help & bug report, made with this question and answer in it and no chat text. */
    function perchBugReport(x) {
        const asked = { q: x.q, a: x.a, verdict: x.verdict, withReply: x.withReply, chat: x.chat };
        state.diagAsked = { asked, chatId: state.chatId };
        state.diagInc = false;
        state.diagNote = null;
        state.diagReport = '';
        send({ type: 'diagnostics', chatId: state.chatId, includeReply: false, asked });
        goSection('s-help');
    }

    function perchSaid(x) {
        const [label, tone] = PERCH_VERDICTS[x.verdict] || PERCH_VERDICTS.unsure;
        const part = x.read ? perchRead(x.read) : null;
        return h('div', { class: 'rpgc-perch-card' }, h('div', { class: 'rpgc-perch-said' },
            h('b', null, x.q),
            ...String(x.a).split(/\n+/).filter(t => t.trim()).map(t => h('p', null, t)),        // text, never markup
            h('div', { class: 'rpgc-row' },
                h('span', { class: 'rpgc-chip' + (tone ? ' ' + tone : '') }, label),
                x.verdict !== 'intended' ? h('button', { type: 'button', class: 'rpgc-btn', onclick: () => perchBugReport(x) }, 'Make a bug report') : null,
                part ? h('button', { type: 'button', class: 'rpgc-btn', onclick: () => perchShow(part) }, `Read: ${part.name}`) : null)));
    }

    function renderPerchAsk() {
        if (S()?.askPerch === false) return null;
        const p = state.perch || { busy: false, log: [], error: null };
        const zone = perchInZone();
        // an answer that has come takes its question out of the box; what the player has typed since stays
        const last = p.log[p.log.length - 1];
        const newest = last ? last.at + ' ' + last.q : null;
        if (last && newest !== state.perchSeen) {
            if (String(state.perchQ || '').trim() === last.q) state.perchQ = '';
            state.perchSeen = newest;
        }
        const box = h('textarea', { id: 'rpgc-perch-q', rows: '2', maxlength: '1000', 'aria-label': 'Your question for Perch', placeholder: 'Why does the map stay empty?' });
        box.value = state.perchQ || '';
        box.addEventListener('input', () => { state.perchQ = box.value; });
        const tick = h('input', { type: 'checkbox', disabled: zone || !state.chatId ? true : null });
        tick.checked = perchTicked();
        tick.addEventListener('change', () => { state.perchReply = tick.checked ? state.chatId : null; });
        return h('div', { class: 'rpgc-perch-ask' },
            h('label', { class: 'rpgc-note', for: 'rpgc-perch-q' }, 'Ask Perch about the panel. He knows this guide, the known problems and how your panel is set.'),
            box,
            h('div', { class: 'rpgc-row' },
                h('button', { type: 'button', class: 'rpgc-btn primary', disabled: p.busy || zone ? true : null, onclick: perchAsk }, 'Ask Perch'),
                h('label', null, tick, ' ', 'Also send the latest reply')),
            h('p', { class: 'rpgc-note' }, 'Each question is one model call. Your chat is not sent unless you tick the box.'),
            zone ? h('p', { class: 'rpgc-note' }, 'Not in the test zone. Leave it first, then try again.') : null,
            p.busy ? h('div', { class: 'rpgc-status busy rpgc-moved', role: 'status' }, h('span', null, 'Perch is reading\u2026'),
                h('button', { type: 'button', class: 'rpgc-btn', onclick: () => send({ type: 'perch_ask', chatId: state.chatId, op: 'cancel' }) }, 'Cancel')) : null,
            p.error ? h('div', { class: 'rpgc-status error rpgc-warnrow', role: 'alert' },
                h('p', { class: 'head' }, 'Perch could not answer'),
                h('p', { class: 'why' }, p.error),
                h('div', { class: 'acts' }, h('button', { type: 'button', class: 'rpgc-btn primary', disabled: zone ? true : null,
                    onclick: () => { if (!String(state.perchQ || '').trim()) state.perchQ = state.perchSent || ''; perchAsk(); } }, 'Try again'))) : null,
            ...p.log.slice().reverse().map(perchSaid));
    }
