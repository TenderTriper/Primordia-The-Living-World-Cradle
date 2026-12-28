    // ── the Power Forge (Wave 4F, task 107) ──
    // Shows `hms.powerForge` (backend 217) on the Magic & Skills page, with the Character Forge's own pieces (125): what lies on top
    // decides what is drawn: a call at work, an answer that was not kept, a new power, an open saved one, or the form and the list.
    const PFORGE_KIND = {
        skill: ['Skill', 'trained or learned', 'Something a person can do better than others.'],
        spell: ['Spell', 'cast with magic', 'Magic with a school, a look and something that stops it.'],
        gift: ['Gift', 'born with or given', 'A blessing or a talent, with a limit and a price.'],
        stages: ['Power in stages', 'wakes step by step', 'It sleeps first. Two events in the story wake it.']
    };
    const PFORGE_CODES = {
        form: 'The answer was not in the form that was asked for.', body: 'It had intimate details.', romance: 'It had romance, or a remark on how the body looks, for someone under 18.',
        rank: 'It was stronger than the rank you chose, or of a rank this world does not have.', school: 'It named a school of magic this world does not have.', rule: 'Its rule was longer than twelve words.'
    };
    const PFORGE_WARN = { numbers: 'It has numbers that the HUD keeps.', school: 'Its school is not one the lorebook lists.', long: 'It is long for one power.' };
    const pforgeFault = (code) => (code.startsWith('missing:') ? `These parts are missing: ${code.slice(8)}.` : code.startsWith('vague:') ? `This says too little: ${code.slice(6)}.` : PFORGE_WARN[code] || '');
    const pforgeSay = (op, key, more) => send({ type: 'power_forge_edit', chatId: state.chatId, op, key, ...more });
    const pforgeMake = (ask) => send({ type: 'power_forge_start', chatId: state.chatId, ...ask });
    const pforgeStudy = (p) => send({ type: 'spell_edit', chatId: state.chatId, op: p ? 'study' : 'stop', ...(p ? { key: p.key, name: p.name } : {}) });

    function pforgeCopy(text) {
        const done = (ok) => pforgeSay('copied', null, { ok });
        if (!navigator.clipboard || !navigator.clipboard.writeText) { done(false); return; }
        navigator.clipboard.writeText(text).then(() => done(true), () => done(false));
    }

    /** What has to be said first, above everything else; `alone` when there is nothing else to show with it. */
    function pforgeTop(P) {
        const e = P.error, q = P.ask, close = (key) => forgeBtn('Close', () => (e && e.stale ? pforgeSay('discard', e.stale) : pforgeSay('close', key)));
        if (q && q.kind === 'taken') return { el: forgeStatus('warning', `“${q.name}” is already the name of something here`, 'The story may have given it meanwhile. It can be saved all the same.',
            [forgeBtn('Save it all the same', () => pforgeSay('save', q.key, { force: true }), true), forgeBtn('Not now', () => pforgeSay('close', 'ask'))], 'alert') };
        if (q) return { el: forgeStatus('warning', `Take ${q.name} out?`, q.book ? `The entry is deleted from “${q.book}”. This cannot be undone.` : 'It goes off this list. This cannot be undone.',
            [forgeBtn('Take it out', () => pforgeSay('remove', q.key, { force: true })), forgeBtn('Keep it', () => pforgeSay('close', 'ask'), true)], 'alert') };
        if (!e) return P.gone ? { el: forgeStatus('warning', null, `The lorebook “${P.gone}” is gone, and what was saved in it. Saving makes a new one.`, [close('gone')], 'status') } : null;
        const again = (label) => (e.ask ? forgeBtn(label, () => pforgeMake(e.ask), true) : null);
        if (e.kind === 'idea') return { el: forgeStatus('error', 'Your idea was not sent', e.codes.includes('body') ? 'It asks for something intimate, and the Forge does not write that.' : 'It has romance in it for someone under 18.', [close('error')], 'alert') };
        if (e.kind === 'refused') return { alone: true, el: forgeStatus('error', 'This one was not kept',
            [...e.codes.map(c => (c === 'taken' ? `“${e.taken}” is already the name of something here.` : PFORGE_CODES[c])), 'Nothing of it was saved or shown.'].join(' '), [again('Try again'), close('error')].filter(Boolean), 'alert') };
        if (e.kind === 'answer') return { alone: true, el: forgeStatus('error', 'Nothing was written', FORGE_NO_ANSWER[e.why] || `The model answered with an error: ${e.message}`, [again('Try again'), close('error')].filter(Boolean), 'alert') };
        if (e.kind === 'permission') return { el: forgeStatus('warning', 'The Forge needs the World Books permission', 'Allow it for this extension in Lumiverse’s Extensions panel, then try again.', [close('error')], 'alert') };
        return { el: forgeStatus('warning', null, 'The lorebooks could not be read, so the world’s own rules are not known. Try again in a moment.', [close('error')], 'alert') };
    }

    /** A power to read, new or saved. */
    function pforgeCard(c, saved, acts) {
        const kind = PFORGE_KIND[c.kind][0], line = c.form === 'rule', warn = saved ? [] : c.warn.map(pforgeFault).filter(Boolean);
        const lines = c.text.split('\n').filter(l => l.trim()).map(l => (/^#+ /.test(l) ? h('b', { class: 'hd' }, l.replace(/^#+ /, '')) : h('span', null, l.replace(/\*\*/g, ''))));
        const close = saved ? h('button', { type: 'button', class: 'rpgc-btn icon', 'aria-label': 'Close', onclick: () => pforgeSay('close', 'open') }) : null;
        if (close) close.innerHTML = hudIcon('lost', 16);
        const row = (k, v) => (v ? [h('dt', null, k), h('dd', null, h('span', null, v))] : null);
        return h('div', { class: 'rpgc-srcpop', role: 'group', 'aria-label': `${c.name}, ${kind}` },
            h('header', null, h('span', { class: 'ttl' }, h('span', { class: 'lbl' }, !saved ? 'New, not saved yet' : c.entry ? 'In the lorebook' : 'On your list'), h('b', null, c.name)), close),
            warn.length ? h('div', { class: 'rpgc-status warning rpgc-warnrow' }, h('p', { class: 'head' }, 'Read it before you save it'), warn.map(t => h('p', { class: 'why' }, t))) : null,
            h('dl', { class: 'rows' }, row('What it is', `${kind}, ${c.rank}`), row('School', c.school), row('For', c.yours ? 'You' : c.who || 'Nobody yet'), line ? null : row('Wakes on', c.name)),
            h('div', { class: 'rpgc-forge-card', tabindex: '0', role: 'region', 'aria-label': 'What it says' }, lines),
            line ? forgeNote('In this world a skill of your own is this one line. It has no lorebook page.') : null,
            h('div', { class: 'acts' }, acts));
    }
    function pforgeDraft(d) {
        const label = d.form === 'rule' ? 'Keep it' : 'Save to the lorebook';
        const save = (primary) => forgeBtn(primary ? label : 'Save it anyway', () => pforgeSay('save', d.key), primary), again = (primary) => forgeBtn('Make it again', () => pforgeMake(d.ask), primary);
        const copy = forgeBtn('Copy for a new game', () => pforgeCopy(d.start)), drop = forgeBtn('Throw away', () => pforgeSay('discard', d.key));
        return pforgeCard(d, false, d.warn.length ? [again(true), save(false), copy, drop] : [save(true), copy, again(false), drop]);
    }
    function pforgeOpened(c, P) {
        const study = !c.yours || !P.canStudy || c.study === 'learned' ? null : c.study === 'now' ? forgeBtn('Stop working toward it', () => pforgeStudy(null)) : forgeBtn('Work toward it', () => pforgeStudy(c), true);
        return [pforgeCard(c, true, [study, forgeBtn('Copy for a new game', () => pforgeCopy(c.start)), forgeBtn('Take it out', () => pforgeSay('remove', c.key))].filter(Boolean)),
            study && c.study !== 'now' ? forgeNote('Working toward it reminds the story of it, as with a spell you study. The world’s own rules decide when you have it.') : null];
    }

    /** What, whose, how strong, the idea, and the button. */
    function pforgeForm(P, redraw) {
        if (!state.pforge || state.pforge.chatId !== state.chatId) state.pforge = { chatId: state.chatId, kind: null, who: '@you', rank: {}, idea: '' };
        const F = state.pforge, k = P.kinds.find(q => q.id === F.kind) || P.kinds[0], rank = k.ranks.includes(F.rank[k.id]) ? F.rank[k.id] : k.ranks[Math.min(1, k.ranks.length - 1)];
        if (!/^@/.test(F.who) && !P.people.some(p => p.key === F.who)) F.who = '@you';
        const pill = (q) => h('button', { type: 'button', class: 'rpgc-pill rpgc-forge-size', role: 'radio', 'aria-checked': q.id === k.id ? 'true' : 'false', 'data-kind': q.id, onclick: () => { F.kind = q.id; redraw(`[data-kind="${q.id}"]`); } },
            h('span', null, PFORGE_KIND[q.id][0], h('small', null, PFORGE_KIND[q.id][1])));
        const who = h('select', { 'aria-label': 'Who it is for', onchange: () => { F.who = who.value; } }, h('option', { value: '@you' }, 'You'), P.people.map(p => h('option', { value: p.key }, p.name)), h('option', { value: '@none' }, 'Nobody yet'));
        who.value = F.who;
        const how = h('select', { 'aria-label': 'How strong it may be', onchange: () => { F.rank[k.id] = how.value; redraw('select[aria-label="How strong it may be"]'); } }, k.ranks.map(r => h('option', { value: r }, r)));
        how.value = rank;
        const idea = h('textarea', { rows: '3', maxlength: '400', 'aria-label': 'Your idea', placeholder: 'For example: hears who walks through the house, but not what they say' });
        idea.value = F.idea;
        idea.addEventListener('input', () => { F.idea = idea.value; });
        const go = forgeBtn('Make it', () => pforgeMake({ kind: k.id, who: F.who, rank, idea: F.idea }), true, { disabled: P.zone });
        return [h('div', { class: 'rpgc-movepick', role: 'group', 'aria-label': 'What it is' }, h('header', null, h('span', { class: 'ttl' }, h('span', { class: 'lbl' }, 'What it is'))),
            h('div', { class: 'opts', role: 'radiogroup', 'aria-label': 'What it is' }, P.kinds.map(pill)), forgeNote(PFORGE_KIND[k.id][2])),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'For'), who),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'At most'), how, k.notes ? h('span', { class: 'rpgc-note' }, `${k.notes[rank].charAt(0).toUpperCase()}${k.notes[rank].slice(1)}.`) : null),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Your idea'), h('span', { class: 'rpgc-note' }, 'Leave it empty and the model thinks of one that fits.')), idea,
            h('div', { class: 'rpgc-row' }, go, h('span', { class: 'rpgc-note' }, P.zone ? 'Not in the test zone. Leave it first, then try again.' : `One model call, up to about ${forgeNum(P.caps.in)} tokens in and ${forgeNum(P.caps.out)} out.`))];
    }

    function pforgeList(P) {
        if (!P.powers.length) return null;
        return [h('h4', null, 'What you made'), h('ul', { class: 'rpgc-list' }, P.powers.map(p => h('li', null,
            h('span', { class: 'grow' }, h('b', null, p.name), h('small', { class: 'rpgc-note' }, ` · ${PFORGE_KIND[p.kind][0]}, ${p.rank} · ${p.entry ? 'saved' : 'kept'} on ${p.on}${p.study === 'now' ? ' · working toward it' : p.study === 'learned' ? ' · learned' : ''}`)),
            forgeBtn('Open', () => pforgeSay('open', p.key), false, { 'aria-label': `Open ${p.name}` }))))];
    }

    function pforgeContent(P, redraw) {
        if (P.busy) return [h('div', { class: 'rpgc-status busy rpgc-moved', role: 'status' }, h('span', null, `Making a ${PFORGE_KIND[P.busy.kind][0].toLowerCase()}. This can take a minute…`), forgeBtn('Cancel', () => pforgeSay('cancel')))];
        const top = pforgeTop(P);
        if (top && top.alone) return [top.el];
        if (P.draft) return [top && top.el, pforgeDraft(P.draft)];
        if (P.open) return [top && top.el, ...pforgeOpened(P.open, P)];
        const saved = P.saved ? h('div', { class: 'rpgc-status ok rpgc-moved', role: 'status' }, h('span', null, P.saved.book ? `Saved: ${P.saved.name} is in the lorebook “${P.saved.book}”.` : `Kept: ${P.saved.name} is on your list.`)) : null;
        const attach = P.book && !P.attached && P.powers.some(p => p.entry) ? forgeAttach(P.book, 'The story reads what you made only when its lorebook is attached to the chat.', 'This note goes away by itself when the story first reads something from it.', () => pforgeSay('attached')) : null;
        const s = P.study, study = s ? h('div', { class: 'rpgc-spellnote study', role: 'status' }, h('span', null, 'Working toward ', h('b', null, s.name), s.progress && s.progress !== 'none' ? `: ${s.progress}` : '', s.note ? h('i', null, ` (${s.note})`) : null),
            forgeBtn('Stop', () => pforgeStudy(null), false, { 'aria-label': `Stop working toward ${s.name}` })) : null;
        const form = pforgeForm(P, redraw), list = pforgeList(P);
        return [top && top.el, saved, attach, study, !P.powers.length && !top ? forgeNote('Makes a skill, a spell or a power from your idea, in this world’s own ranks. The story still has to give it to you: nothing is put on your HUD.') : null,
            saved ? [list, form] : [form, list]];
    }

    function renderPowerForge() {
        const P = state.hms && state.hms.powerForge;
        if (!P || P.on === false) return null;
        const n = P.powers.length, sec = section('powerforge', 'Power Forge', state.open, n ? `${n} made` : null), body = sec.lastElementChild;
        const draw = (focus) => {
            body.replaceChildren(...pforgeContent(P, draw).flat(Infinity).filter(Boolean));
            const el = focus && body.querySelector(focus);
            if (el) el.focus({ preventScroll: true });
        };
        draw(null);
        return sec;
    }
