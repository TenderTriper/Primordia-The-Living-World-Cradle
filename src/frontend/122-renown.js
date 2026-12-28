
    // ── Reputation and money by hand (Wave 4D, task 96) ──
    const RENOWN_LEVELS = ['Unknown', 'Known to a few', 'Known', 'Well known', 'Famous'];
    // The Reputation card (hms.renown): bounties from the HUD, the place you are in, the other places in a fold, what people say, and what
    // you took out. Each deed and rumour is taken out or put back by its ref.
    function renderRenown() {
        const R = state.hms && state.hms.renown;
        if (!R) return null;
        const edit = (op, ref) => send({ type: 'living_edit', chatId: state.chatId, part: 'renown', op, ref });
        const chip = (text, cls, title) => h('span', { class: 'rpgc-chip' + (cls ? ' ' + cls : ''), title }, text);
        const cross = (text, ref) => h('button', { class: 'rpgc-mini', type: 'button', 'aria-label': `Take out: ${text}`, onclick: () => edit('drop', ref) }, '\u2715');
        const place = (p) => h('div', { class: 'rpgc-offrow' + (p.here ? ' here' : '') },
            h('div', { class: 'rpgc-row' }, h('b', null, p.name), p.here ? chip('you are here', 'here') : null,
                chip(RENOWN_LEVELS[p.level], p.level >= 3 ? 'on' : ''), p.tone ? chip(p.tone) : null,
                h('span', { class: 'rpgc-pips', 'aria-hidden': 'true' }, [1, 2, 3, 4].map(i => h('i', { class: i <= p.level ? 'on' : null })))),
            h('ul', { class: 'rpgc-list' }, p.feats.map(f => h('li', null,
                h('span', { class: 'grow' }, f.what, h('small', { class: 'rpgc-note' }, ` \u00B7 seen by ${f.seen.join(', ')}`)), cross(f.what, f.ref)))));
        const here = R.places.find(p => p.here), far = R.places.filter(p => !p.here);
        const out = [];
        if (R.bounties.length) out.push(h('div', { class: 'rpgc-row' }, R.bounties.map(b => chip(`\u2696\uFE0F ${b.text}`, 'warm', 'From the HUD')), h('span', { class: 'rpgc-note' }, 'Bounties are read from the HUD.')));
        if (here) out.push(place(here));
        if (far.length) out.push(simSubdet('renown-far', `Other places (${far.length})`, ...far.map(place)));
        if (R.rumours.length) out.push(h('h4', null, 'What people say'), h('ul', { class: 'rpgc-list' }, R.rumours.map(r => h('li', null, chip(r.about),
            h('span', { class: 'grow' }, `\u201C${r.text}\u201D`, r.where ? h('small', { class: 'rpgc-note' }, ` \u00B7 ${r.where}`) : null), cross(r.text, r.ref)))));
        if (R.places.length || R.rumours.length) out.push(h('p', { class: 'rpgc-note' }, 'Only what somebody saw or was told counts. A rumour does not have to be true.'));
        else out.push(h('p', { class: 'rpgc-note' }, 'Nobody talks about you yet. When you do something in front of people who can tell, it shows here.'));
        if (R.mine.length) out.push(simSubdet('renown-mine', `Taken out by you (${R.mine.length})`, h('ul', { class: 'rpgc-list' }, R.mine.map(m => h('li', null,
            h('span', { class: 'grow' }, m.text), h('button', { class: 'rpgc-btn', onclick: () => edit('restore', m.ref) }, 'Put back'))))));
        return section('renown', 'Reputation', state.open, here ? `${RENOWN_LEVELS[here.level]} here` : null, ...out);
    }

    // Money by hand (hms.purse, only where the HUD prints none): the row on top of On you. state.purseEdit holds what is typed, so a new
    // state from the backend does not lose it.
    function renderPurseRow(P) {
        const editing = state.purseEdit && state.purseEdit.chatId === state.chatId ? state.purseEdit : null;
        const open = () => { state.purseEdit = { chatId: state.chatId, amount: P.amount === null ? '' : String(P.amount), unit: P.unit || '' }; render(); };
        const close = () => { state.purseEdit = null; render(); };
        if (!editing) {
            return P.amount === null
                ? h('div', { class: 'rpgc-row' }, h('span', { class: 'rpgc-note' }, 'The HUD has no money line.'), h('button', { class: 'rpgc-btn', type: 'button', onclick: open }, 'Set your money'))
                : h('div', { class: 'rpgc-row rpgc-invmoney' }, h('span', { class: 'rpgc-chip', title: 'Set by you' }, `\uD83E\uDE99 ${P.amount}${P.unit ? ` ${P.unit}` : ''}`),
                    h('span', { class: 'rpgc-note' }, 'set by you'), h('button', { class: 'rpgc-btn', type: 'button', onclick: open }, 'Change'));
        }
        const amount = h('input', { type: 'number', min: '0', inputmode: 'numeric', class: 'rpgc-num', 'aria-label': 'How much money you have', placeholder: '0' });
        const unit = h('input', { type: 'text', maxlength: '16', 'aria-label': 'The coin\'s name', placeholder: 'gold' });
        amount.value = editing.amount;
        unit.value = editing.unit;
        // not a number, or less than 0: Set is off (an empty amount takes it away)
        const valid = () => !(amount.validity && amount.validity.badInput) && (amount.value === '' || Number(amount.value) >= 0);
        const set = h('button', { class: 'rpgc-btn primary', type: 'button', onclick: () => {
            if (!valid()) return;
            send({ type: 'living_edit', chatId: state.chatId, part: 'purse', op: 'set', amount: amount.value === '' ? null : Number(amount.value), unit: unit.value.trim() });
            close();
        } }, 'Set');
        set.disabled = !valid();
        amount.addEventListener('input', () => { editing.amount = amount.value; set.disabled = !valid(); });
        unit.addEventListener('input', () => { editing.unit = unit.value; });
        for (const el of [amount, unit]) el.addEventListener('keydown', (e) => { if (e.key === 'Enter') set.click(); });
        return h('div', { class: 'rpgc-row' }, amount, unit, set, h('button', { class: 'rpgc-btn', type: 'button', onclick: close }, 'Cancel'));
    }
