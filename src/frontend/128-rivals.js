    // ── the rivals (Wave 4G, tasks/design/4g/contract.md) ──
    // The Rivals card (hms.rivals): who works against you, what you have found out, and never what they are up to. A scheme is a number of
    // steps here; its text is in the state only once it is over, found out or revealed.
    const RIVAL_FAR = [['contest', 'Contest', 'fair means only'], ['opponent', 'Opponent', 'tricks, no lasting harm'], ['enemy', 'Enemy', 'whatever it takes']];
    const RIVAL_STAGE = { plan: 'planning', prepare: 'preparing', strike: 'under way' };
    const RIVAL_ENDED = { worked: 'it worked', stopped: 'it was stopped', dropped: 'they gave it up' };
    const RIVAL_OVER = { dead: 'dead', beaten: 'beaten', peace: 'peace made', gone: 'gone', you: 'ended by you' };
    const rivalFarName = (far) => (RIVAL_FAR.find(f => f[0] === far) || RIVAL_FAR[1])[1];
    const rivalSay = (op) => send({ type: 'living_edit', chatId: state.chatId, part: 'rivals', ...op });

    /** What is open and typed in the card; a new one for every chat. */
    function rivalState() {
        if (!state.riv || state.riv.chatId !== state.chatId) state.riv = { chatId: state.chatId, ask: null, edit: null, form: { pick: '', who: '', far: 'opponent', about: '' } };
        return state.riv;
    }
    const rivalBtn = (label, press, cls) => h('button', { type: 'button', class: 'rpgc-btn' + (cls ? ' ' + cls : ''), onclick: press }, label);
    const rivalLine = (label, ...text) => h('div', { class: 'rpgc-relmood' }, h('span', { class: 'lbl' }, label), h('b', null, ...text));
    const rivalItem = (text, small, ...more) => h('li', null, h('span', { class: 'grow' }, text, small ? h('small', { class: 'rpgc-note' }, ` \u00B7 ${small}`) : null), ...more);

    /** A field of a form, bound to one key of the object that keeps what is typed. */
    function rivalField(form, key, el, enter) {
        el.value = form[key];
        el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { form[key] = el.value; });
        if (enter) el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); enter(); } });
        return el;
    }
    const rivalFarSelect = (form) => rivalField(form, 'far', h('select', { 'aria-label': 'How far they go' }, RIVAL_FAR.map(([v, name, what]) => h('option', { value: v }, `${name}: ${what}`))));
    const rivalAbout = (form, enter) => rivalField(form, 'about', h('input', { type: 'text', maxlength: '80', placeholder: 'What it is about, if you know', 'aria-label': 'What it is about' }), enter);

    /** The rival a person of the family tree is, or null (124 marks them). */
    const rivalOf = (p) => (((state.hms && state.hms.rivals) || {}).list || []).find(r => r.fam && r.fam === p.id) || null;
    /** The Rivals card, opened at this one. */
    function rivalOpen(r) {
        state.open.rivals = true;
        render();
        const el = [...root.querySelectorAll('[data-rival]')].find(x => x.dataset.rival === r.id);
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    /** What a rival is working on: a count and the way to read it, or the plan once it is revealed. */
    function rivalScheme(r, redraw) {
        if (!r.up) return h('p', { class: 'rpgc-note' }, 'They have no scheme under way.');
        const n = r.up.steps, asking = rivalState().ask === r.id;
        const ask = (id) => { rivalState().ask = id; redraw(r.id); };
        if (r.plan) return [h('h4', null, 'What they are up to'),
            h('p', null, r.plan.what || 'Something this card cannot show.'),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'rpgc-chip on' }, RIVAL_STAGE[r.plan.stage] || r.plan.stage), r.plan.due ? h('span', { class: 'rpgc-chip' }, `by ${r.plan.due}`) : null),
            r.plan.steps.length ? h('ul', { class: 'rpgc-list' }, r.plan.steps.map(s => rivalItem(s.text, s.when))) : null];
        if (asking) return h('div', { class: 'rpgc-status warning rpgc-warnrow', role: 'alertdialog', 'aria-label': 'Reveal their plan?' },
            h('p', { class: 'head' }, 'Reveal their plan?'),
            h('p', { class: 'why' }, `You will read what ${r.name || 'this person'} is working on, until it is over.${r.name ? '' : ' You will also see who it is.'} It cannot be hidden again. The story goes on as planned.`),
            h('div', { class: 'acts' }, rivalBtn('Reveal it', () => { rivalState().ask = null; rivalSay({ op: 'reveal', id: r.id }); redraw(r.id); }, 'primary'), rivalBtn('Keep it hidden', () => ask(null))));
        return h('div', { class: 'rpgc-status rpgc-moved' }, h('span', null, `Working on something.${n ? ` ${n} step${n === 1 ? '' : 's'} so far.` : ''}`), rivalBtn('Reveal their plan', () => ask(r.id)));
    }

    /** "Change": how far they go and what it is about. */
    function rivalChange(r, redraw) {
        const st = rivalState(), f = st.edit;
        const close = () => { st.edit = null; redraw(r.id); };
        const save = () => { rivalSay({ op: 'change', id: r.id, far: f.far, about: f.about.trim() }); close(); };
        return h('div', { class: 'rpgc-rivalform' }, h('div', { class: 'rpgc-row' }, rivalFarSelect(f)),
            h('div', { class: 'rpgc-row' }, rivalAbout(f, save), rivalBtn('Save', save, 'primary'), rivalBtn('Cancel', close)));
    }

    function rivalCard(r, redraw) {
        const st = rivalState(), chip = (text, cls, title) => h('span', { class: 'rpgc-chip' + (cls ? ' ' + cls : ''), title }, text);
        const cut = () => rivalBtn('Take out', () => rivalSay({ op: 'cut', id: r.id }));
        const head = (name, ...chips) => h('div', { class: 'rpgc-row' }, h('b', null, name), ...chips, chip(rivalFarName(r.far), r.far === 'enemy' ? 'warm' : 'on', RIVAL_FAR.find(f => f[0] === r.far)[2]));
        const box = (...parts) => h('div', { class: 'rpgc-offrow rpgc-rival', 'data-rival': r.id, tabindex: '-1' }, ...parts);
        if (r.waiting) return box(head('Someone you do not know'), h('p', { class: 'rpgc-note' }, 'The story picks them in its next reply.'), h('div', { class: 'rpgc-row' }, cut()));
        const forge = state.hms.forge, carded = ((state.hms.chars && state.hms.chars.people) || []).some(c => c.carded && famSame(c.name, r.name));
        const family = r.around.map(p => `${p.name} (${[p.word, p.you, p.dead ? 'dead' : null].filter(Boolean).join(', ')})`).join(', ');
        return box(
            head(r.name || 'Someone you do not know', r.kin ? chip(r.kin) : null, r.here ? chip('in this scene', '', 'They do nothing out of sight while they are with you') : null, r.held ? chip('cannot act', '', r.held) : null),
            r.about ? rivalLine('Over', r.about) : null,
            r.from ? h('p', { class: 'rpgc-note' }, `Took it up from ${r.from.name}${r.from.word ? `, their ${r.from.word}` : ''}.`) : null,
            h('h4', null, 'What you have found out'),
            r.clues.length ? h('ul', { class: 'rpgc-list' }, r.clues.map(c => rivalItem(c.text, c.undone ? 'before the return' : c.when))) : h('p', { class: 'rpgc-note' }, 'Nothing yet.'),
            rivalScheme(r, redraw),
            family ? rivalLine('Their family', family) : null,
            r.past.length ? simSubdet(`rival-past-${r.id}`, `Earlier schemes (${r.past.length})`, h('ul', { class: 'rpgc-list' }, r.past.map(p => rivalItem(p.text || 'One you never heard of', RIVAL_ENDED[p.end] || p.end)))) : null,
            st.edit && st.edit.id === r.id ? rivalChange(r, redraw) : h('div', { class: 'rpgc-row' },
                r.card ? rivalBtn('Open their card', () => famOpenPerson(r)) : null,
                r.name && forge && forge.on !== false && !carded ? rivalBtn('Forge a card', () => famForge({ name: r.name, id: null })) : null,
                r.name ? rivalBtn('Change', () => { st.edit = { id: r.id, far: r.far, about: r.about || '' }; redraw(r.id); }) : null,
                r.name ? rivalBtn('End it', () => rivalSay({ op: 'end', id: r.id })) : cut()));
    }

    function rivalOfferRow(o) {
        const heir = o.kind === 'heir';
        const text = heir ? `${o.of} is ${o.how === 'dead' ? 'dead' : 'beaten'}. ${o.name}, their ${o.word}, could take up the feud.` : `${o.name} has turned against you${o.why ? ` (${o.why})` : ''}. Make them a rival?`;
        return h('div', { class: 'rpgc-rivalform' }, h('div', { class: 'rpgc-status rpgc-moved' }, h('span', null, text)),
            h('div', { class: 'rpgc-row' }, rivalBtn(heir ? 'Let them' : 'Make them a rival', () => rivalSay({ op: 'take', offer: o.id }), 'primary'), rivalBtn(heir ? 'No' : 'Not now', () => rivalSay({ op: 'no', offer: o.id }))));
    }

    /** "Name a rival": somebody the chat knows, or a name of your own; and the story's own choice. */
    function rivalForm(R, redraw) {
        if (R.full) return h('p', { class: 'rpgc-note' }, `You have ${R.max} rival${R.max === 1 ? '' : 's'}. End one first, or raise the number in Settings, Limits.`);
        const f = rivalState().form, OTHER = '*';
        if (f.pick !== OTHER && !R.who.includes(f.pick)) f.pick = R.who.length ? '' : OTHER;          // somebody who has left the list is not replaced by another
        const go = () => {
            const who = f.pick === OTHER ? f.who.trim() : f.pick;
            if (!who) { (own || pick).focus(); return; }
            rivalSay({ op: 'add', who, far: f.far, about: f.about.trim() });
            Object.assign(f, { pick: '', who: '', far: 'opponent', about: '' });
            redraw(null);
        };
        const pick = rivalField(f, 'pick', h('select', { 'aria-label': 'Who' }, h('option', { value: '' }, 'Choose somebody'), R.who.map(n => h('option', { value: n }, n)), h('option', { value: OTHER }, 'Someone else')));
        pick.addEventListener('change', () => { if ((f.pick === OTHER) !== !!own) redraw('form'); });
        const own = f.pick === OTHER ? rivalField(f, 'who', h('input', { type: 'text', maxlength: '60', placeholder: 'Name', 'aria-label': 'Name' }), go) : null;
        return h('div', { class: 'rpgc-rivalform' },
            h('div', { class: 'rpgc-row' }, R.who.length ? pick : null, own, rivalFarSelect(f)),
            h('div', { class: 'rpgc-row' }, rivalAbout(f, go), rivalBtn('Make them a rival', go, 'primary')),
            R.list.some(r => r.waiting) ? null : [h('p', { class: 'rpgc-note' }, 'Or let the story pick someone. You will not be told who.'),
                h('div', { class: 'rpgc-row' }, rivalBtn('Let the story choose', () => rivalSay({ op: 'choose', far: f.far })))]);
    }

    function rivalContent(R, redraw) {
        const over = R.over.map(r => {
            const worked = r.past.filter(p => p.end === 'worked').length, n = r.past.length;
            const how = `${RIVAL_OVER[r.over.how] || r.over.how}${r.over.when ? `, ${r.over.when}` : ''}${n ? `; ${n} scheme${n === 1 ? '' : 's'}, ${worked} worked` : ''}`;
            return rivalItem(`${r.name || 'Someone you did not know'}${r.about ? ` \u00B7 over ${r.about}` : ''}`, how,
                r.over.how === 'dead' || R.full ? null : rivalBtn('Take it up again', () => rivalSay({ op: 'again', id: r.id })), rivalBtn('Take out', () => rivalSay({ op: 'cut', id: r.id })));
        });
        return [
            S().hmsCompanion ? null : h('p', { class: 'rpgc-note' }, 'Rivals move through the side-panel block, which is switched off. Turn on \u201CAsk for present characters and thoughts\u201D in Settings \u2192 HMS engine.'),
            R.offer ? rivalOfferRow(R.offer) : null,
            ...R.list.map(r => rivalCard(r, redraw)),
            R.list.length || R.offer ? null : h('p', { class: 'rpgc-note' }, 'Nobody works against you. Name a rival, or wait: when somebody has turned against you, you are asked here.'),
            over.length ? simSubdet('rival-over', `Over (${over.length})`, h('ul', { class: 'rpgc-list' }, over)) : null,
            simSubdet('rival-add', 'Name a rival', rivalForm(R, redraw)),
            h('p', { class: 'rpgc-note' }, 'A rival acts on their own time and knows only what reached them. What they are up to stays hidden until you find out, it happens, or you reveal it.')];
    }

    function renderRivals() {
        const R = state.hms && state.hms.rivals;
        if (!R) return null;
        const n = R.list.length, extra = [n ? `${n} rival${n === 1 ? '' : 's'}` : null, R.offer ? '1 offer' : null].filter(Boolean).join(', ');
        const sec = section('rivals', 'Rivals', state.open, extra || null), body = sec.lastElementChild;
        // drawn again by a press inside the card; the focus stays with the rival it was about, or in the form
        const draw = (focus) => {
            body.replaceChildren(...rivalContent(R, draw).filter(Boolean));
            const who = focus === 'form' && body.querySelector('select[aria-label="Who"]');
            if (who) { who.focus({ preventScroll: true }); return; }
            const el = focus && [...body.querySelectorAll('[data-rival]')].find(x => x.dataset.rival === focus);
            if (el) (el.querySelector('[role="alertdialog"] button, .rpgc-rivalform select') || el).focus({ preventScroll: true });
        };
        draw(null);
        return sec;
    }

