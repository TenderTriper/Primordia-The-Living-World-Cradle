    // ── the Character Forge (Wave 4D, task 98) ──
    // Shows `hms.forge` (backend 215). What lies on top decides what is drawn: a call at work, an answer that was not kept, a new card,
    // an unfinished one, an open saved card, or the form with the offers and the list.
    /** The kinds of card: [icon, name, in short, in a sentence]; the sizes: [name, in a sentence, bars]. How long each is and what it costs: `caps.kinds`. */
    const FORGE_KIND = {
        minor: ['👤', 'Minor canon', 'A known face, seen once or twice', 'Someone from a known story who shows up now and then. The card says who they are and how they talk.'],
        standard: ['⭐', 'Standard canon', 'A known character who matters', 'Someone from a known story who matters but is not always there. The card spends its words on what a model gets wrong about them.'],
        key: ['🔑', 'Key character', 'A known lead, always there', 'A known character who is in most scenes: a guide to what they say and what they mean, and how they change, step by step.'],
        cross: ['🌍', 'Cross-world', 'A known character in another world', 'A known character who lives in this world instead of their own: what they kept, what is new, and where the two rub.'],
        original: ['✨', 'Original', 'Made up for this story', 'Someone no model has heard of, so the card says everything itself. Right for most people your story brought in.'],
        split: ['🎭', 'Split personality', 'Two people in one body', 'Two personalities that can both turn up in any scene: a voice, habits and fears for each, and what they share.'],
        complex: ['🧩', 'Complex original', 'Made up, with many layers', 'Someone made up who hides a lot: masks, contradictions, more than one way they can go.'],
        max: ['👑', 'Maximalist', 'A lead with everything on the card', 'For the one or two people the whole story turns on: the full spell list or the full inner life, and a long road to change.'],
        ultimate: ['🌌', 'Ultimate', 'The whole person, no other book needed', 'Everything in Maximalist, and their ties, bonds and the rules of the world they live by, all on one card.']
    };
    const FORGE_GROUPS = [['known', 'From a known story', ['minor', 'standard', 'key', 'cross']], ['own', 'Made up for this story', ['original', 'split', 'complex']], ['most', 'The biggest', ['max', 'ultimate']]];
    const FORGE_SIZE = { lite: ['Lite', 'The cheapest card that still plays right.', 1], mid: ['Mid', 'Every part, each kept short.', 2], full: ['Full', 'Every part, written out.', 3] };
    /** The sizes of a card made before there were kinds: [name, the least and the most tokens]. */
    const FORGE_OLD = { small: ['Small', 650, 1000], medium: ['Medium', 1500, 3500], big: ['Big', 2500, 5000] };
    /** What stands under a heading, for the list of the parts. */
    const FORGE_ABOUT = {
        'BASIC INFO': 'who they are', CORRECTIONS: 'what is often told wrong', 'TWO WORLDS': 'their two worlds', 'THE TWO': 'the two of them', MASKS: 'their masks', APPEARANCE: 'looks', IDENTITY: 'what a stranger sees',
        MANNERISMS: 'manner', PERSONALITY: 'character', 'SPEECH STYLE': 'voice', 'SAID AND MEANT': 'what they say and mean', MOODS: 'moods', BEHAVIOR: 'habits and reactions', BACKSTORY: 'past', 'CURRENT ROLE': 'their place now',
        GOALS: 'goals', 'LIKES AND DISLIKES': 'likes and dislikes', 'SEALED KNOWLEDGE': 'what they keep to themselves', 'DAY ONE GATE': 'what is not true yet', RELATIONSHIPS: 'ties', 'THEIR CIRCLE': 'the people around them', BONDS: 'bonds',
        FEARS: 'fears', ABILITIES: 'abilities', SPELLBOOK: 'spells and skills', 'INNER LIFE': 'inner life', EQUIPMENT: 'what they carry', 'WORLD RULES': 'the rules of the world', 'ARC EVOLUTION': 'how far their story has come',
        GATE: 'how they change, step by step', 'GROWING UP': 'growing up', TRIVIA: 'small things'
    };
    const FORGE_WARN = {
        short: 'It is much shorter than this size.', long: 'It is much longer than this size.', cut: 'It stops in the middle of a sentence.',
        phases: 'Its phases cannot be read, so Gates will not follow them.', trigger: 'A phase has no trigger.',
        stages: 'Its stages of growing up cannot be read.', plain: 'A line about their looks was not plain and was taken out.'
    };
    const FORGE_REFUSED = {
        looks: 'It said more about the looks of someone under 18 than hair, eyes, height, build and clothes.',
        romance: 'It had romance, or a remark on how the body looks, for someone under 18.',
        body: 'It had intimate details or a detailed description of the body.', name: 'It was about someone else.', card: 'The answer was not a card.'
    };
    const FORGE_NO_ANSWER = {
        timeout: 'Your provider did not answer in time.', empty: 'The model gave no answer.',
        busy: 'Your provider is busy with another request. Wait for the reply to finish, then try again.'
    };
    const forgeNum = (n) => Number(n || 0).toLocaleString('en-US');
    /** "about 650 tokens": two digits are enough for a guess. */
    const forgeAbout = (n) => { const step = 10 ** Math.max(1, String(Math.round(n)).length - 2); return `about ${forgeNum(Math.round(n / step) * step)} tokens`; };
    const forgeFault = (code) => (code.startsWith('missing:') ? `These parts are missing: ${code.slice(8)}.` : code.startsWith('more:') ? `It has parts nobody asked for: ${code.slice(5)}.` : FORGE_WARN[code] || '');
    const forgeSay = (op, key, more) => send({ type: 'forge_edit', chatId: state.chatId, op, key, ...more });
    const forgeBtn = (label, press, primary, attrs) => h('button', { type: 'button', class: 'rpgc-btn' + (primary ? ' primary' : ''), onclick: press, ...attrs }, label);
    const forgeNote = (text) => h('p', { class: 'rpgc-note' }, text);
    /** "Original, Mid"; a card of before: "Medium". */
    const forgeWhat = (kind, size) => (kind ? `${FORGE_KIND[kind][1]}, ${FORGE_SIZE[size][0]}` : FORGE_OLD[size][0]);
    const forgeCap = (P, kind, size) => (P.caps.kinds[kind] || {})[size] || null;
    const FORGE_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];

    /** What is chosen and typed in the form; a new one for every chat. `who` null: the first of the list, '': somebody else; `age`, `kind`, `size` and `magic` null: as the panel gives them; `kind` '': as a card of before is. `grow`: what the open card is to become; `read`: the unfinished draft that is open. */
    function forgeForm() {
        if (!state.forge || state.forge.chatId !== state.chatId) state.forge = { chatId: state.chatId, who: null, name: '', age: null, kind: null, size: null, magic: null, update: null, grow: {}, read: null };
        return state.forge;
    }
    /** Puts someone into the form. */
    function forgeFill(P, name, key) {
        const F = forgeForm(), p = P.people.find(q => key && q.key === key) || P.people.find(q => famSame(q.name, name));
        Object.assign(F, { who: p ? p.key : '', name: p ? '' : name, age: null, kind: null, size: null, magic: null, update: null });
    }
    /** "Forge a card" on the family tree left a name: the form takes it, and what lay on top of the form goes. */
    function forgeTake(P) {
        const pick = state.forgePick;
        if (!pick) return;
        state.forgePick = null;
        const saved = P.cards.find(c => famSame(c.name, pick.name) || c.key === pick.key);
        if (saved) { forgeSay('open', saved.key); return; }
        for (const k of ['ask', 'error', 'open']) if (P[k]) { P[k] = null; forgeSay('close', k, { aside: true }); }
        forgeFill(P, pick.name, pick.key);
    }

    const forgeStart = (o) => { forgeForm().update = null; send({ type: 'forge_start', chatId: state.chatId, ...o }); };
    /** The same card once more: `o`, a draft or an error, `kind` its kind of card. The button says how many calls that is. */
    function forgeAgain(P, label, o, kind, primary) {
        const cap = kind ? forgeCap(P, kind, o.size) : null;
        return forgeBtn(cap && cap.parts > 1 ? `${label} (${cap.parts} calls)` : label, () => forgeStart({ name: o.name, age: o.age, ...(kind ? { kind } : {}), size: o.size, ...(typeof o.magic === 'boolean' ? { magic: o.magic } : {}), grow: o.grow || null }), primary);
    }

    function forgeCopy(text) {
        const done = (ok) => forgeSay('copied', null, { ok });
        if (!navigator.clipboard || !navigator.clipboard.writeText) { done(false); return; }
        navigator.clipboard.writeText(text).then(() => done(true), () => done(false));
    }

    function forgeStatus(kind, head, why, acts, role) {
        return h('div', { class: `rpgc-status${kind ? ' ' + kind : ''} rpgc-warnrow`, role }, head ? h('p', { class: 'head' }, head) : null, why ? h('p', { class: 'why' }, why) : null, acts && acts.length ? h('div', { class: 'acts' }, acts) : null);
    }

    /**
     * What kind of card, and how much goes on it. `cur`: { kind, size, magic }; `press(what)` changes it; `over`: a card that grows is offered only
     * what is longer than this many tokens; `pick`: the kind that is suggested.
     */
    function forgeKinds(P, title, cur, press, { over = 0, pick = null } = {}) {
        const fits = (kind, size) => { const cap = forgeCap(P, kind, size); return !!cap && cap.max > over; }, sizes = Object.keys(FORGE_SIZE);
        const take = (kind) => press({ kind, size: fits(kind, cur.size) ? cur.size : sizes.find(z => fits(kind, z)) }, `[data-kind="${kind}"]`);
        const tile = (id) => h('button', { type: 'button', class: 'rpgc-ftile', role: 'radio', 'aria-checked': id === cur.kind ? 'true' : 'false', 'data-kind': id, onclick: () => take(id) },
            h('i', { 'aria-hidden': 'true' }, FORGE_KIND[id][0]), h('b', null, FORGE_KIND[id][1]), h('small', null, FORGE_KIND[id][2]), id === pick ? h('span', { class: 'rpgc-ftag' }, 'Suggested') : null);
        const group = ([id, label, kinds]) => { const list = kinds.filter(k => sizes.some(z => fits(k, z))); return list.length ? h('div', { class: `rpgc-fgroup ${id}`, role: 'group', 'aria-label': label }, h('span', { 'aria-hidden': 'true' }, label), h('div', { class: 'rpgc-ftiles' }, list.map(tile))) : null; };
        const size = (id) => {
            const cap = forgeCap(P, cur.kind, id), ok = fits(cur.kind, id), [name, say, bars] = FORGE_SIZE[id];
            return h('button', { type: 'button', class: 'rpgc-fsize', role: 'radio', 'aria-checked': id === cur.size ? 'true' : 'false', 'data-size': id, disabled: !ok, onclick: () => press({ size: id }, `[data-size="${id}"]`) },
                h('b', null, name), h('span', { class: 'rpgc-fbar', 'aria-hidden': 'true' }, [1, 2, 3].map(n => h('u', { class: ok && n <= bars ? 'on' : '' }))),
                h('small', null, !cap ? 'Not for this kind' : ok ? `${forgeNum(cap.min)}–${forgeNum(cap.max)} tokens` : 'No longer than it is now'), ok ? h('small', { class: 'say' }, say) : null);
        };
        const magic = cur.kind !== 'max' && cur.kind !== 'ultimate' ? null : h('select', { 'aria-label': 'What fills the longest part', onchange: () => press({ magic: magic.value === 'yes' }, '.rpgc-fmagic select') },
            h('option', { value: 'yes' }, 'Magic or powers: the full list'), h('option', { value: 'no' }, 'No magic: the full inner life'));
        if (magic) magic.value = cur.magic ? 'yes' : 'no';
        return [h('h4', null, title), h('div', { class: 'rpgc-fkinds', role: 'radiogroup', 'aria-label': title }, FORGE_GROUPS.map(group)), forgeNote(FORGE_KIND[cur.kind][3]),
            h('h4', null, 'How much goes on the card?'), h('div', { class: 'rpgc-fsizes', role: 'radiogroup', 'aria-label': 'How much goes on the card?' }, sizes.map(size)),
            magic ? h('div', { class: 'rpgc-row rpgc-fmagic' }, h('span', { class: 'lbl' }, 'They have'), magic) : null];
    }

    /** What the card costs, to write and to play with. `what`: { kind, size }; `text`: the tokens of the old card that goes along with every part. */
    function forgeCost(P, what, minor, name, text = 0) {
        const cap = what.kind ? forgeCap(P, what.kind, what.size) : null, old = cap ? null : FORGE_OLD[what.size], c = cap || P.caps[what.size], parts = cap ? cap.parts : 1;
        const into = Math.round(((minor ? c.in.minor : c.in.adult) + parts * text) / 500) * 500, most = cap ? cap.max : old[2], card = cap ? cap.card : (old[1] + old[2]) / 2;
        const row = (k, v) => [h('dt', null, k), h('dd', null, v)];
        return [h('dl', { class: 'rpgc-fcost' }, row('To write it', `${parts === 1 ? '1 model call' : `${parts} model calls, one part each`}: up to about ${forgeNum(into)} tokens in and ${forgeNum(c.out)} out`),
            row('In the story', `${forgeAbout(card)} more in every reply where ${name || 'their name'} was named lately`), row('Your model', `should take ${forgeNum(Math.ceil(most * 3 / 1000) * 1000)} tokens of context or more`)),
        card >= 6000 ? forgeNote('If you set a world info token budget in Lumiverse, it must have room for the whole card. An entry that does not fit is left out.') : null];
    }

    /** The parts of a card with where each stands. `sizes`: the tokens of those that are written; `now`: [class, words] of the one after them. */
    function forgeParts(plan, sizes, now) {
        return h('ul', { class: 'rpgc-fparts' }, plan.map((ids, i) => {
            const about = ids.map(id => FORGE_ABOUT[id] || id.toLowerCase()).join(', '), [cls, say] = i < sizes.length ? ['done', `${forgeNum(sizes[i])} tokens`] : i === sizes.length && now ? now : ['next', 'not yet'];
            return h('li', { class: cls }, h('span', null, about[0].toUpperCase() + about.slice(1)), h('small', null, say));
        }));
    }

    /** A card to read, new or saved. */
    function forgeCard(c, saved, acts, shut = null) {
        const size = forgeWhat(c.kind, c.size), warn = saved ? [] : c.warn.map(forgeFault).filter(Boolean);
        const lines = c.text.split('\n').filter(l => l.trim()).map(l => (/^\[.+\](\s+[—–-].*)?$/.test(l) ? h('b', { class: 'hd' }, l) : h('span', null, l)));
        const fold = saved ? 'forge-saved' : warn.length ? 'forge-fault' : 'forge-new';
        const read = simSubdet(fold, 'Read the card', h('div', { class: 'rpgc-forge-card', tabindex: '0', role: 'region', 'aria-label': 'The card' }, lines));
        if (fold === 'forge-new') read.open = state.open[fold] !== false;          // a new card is there to be read
        const close = saved || shut ? h('button', { type: 'button', class: 'rpgc-btn icon', 'aria-label': 'Close', onclick: shut || (() => forgeSay('close', 'open')) }) : null;
        if (close) close.innerHTML = hudIcon('lost', 16);
        const row = (k, v) => (v ? [h('dt', null, k), h('dd', null, h('span', null, v))] : null);
        return h('div', { class: 'rpgc-srcpop', role: 'group', 'aria-label': `${c.name}, ${size} card` },
            h('header', null, h('span', { class: 'ttl' }, h('span', { class: 'lbl' }, saved ? 'In the lorebook' : c.part ? 'Not finished, not saved yet' : 'New card, not saved yet'), h('b', null, c.name)), close),
            warn.length ? h('div', { class: 'rpgc-status warning rpgc-warnrow' }, h('p', { class: 'head' }, 'Read it before you save it'), warn.map(t => h('p', { class: 'why' }, t))) : null,
            h('dl', { class: 'rows' }, row(c.kind ? 'Card' : 'Size', `${size}, ${forgeAbout(c.tokens)}`), c.part ? row('Written', `${c.part.done} of ${c.part.of} parts`) : null, row('Wakes on', c.keys.join(', ')), row('Tags', c.tags.join(', '))),
            read, h('div', { class: 'acts' }, acts));
    }

    function forgeDraft(P, d, redraw) {
        const F = forgeForm(), save = (primary) => forgeBtn(primary ? 'Save to the lorebook' : 'Save it anyway', () => forgeSay('save', d.key), primary);
        const copy = forgeBtn('Copy card', () => forgeCopy(d.text)), drop = forgeBtn('Throw away', () => forgeSay('discard', d.key)), again = (primary) => forgeAgain(P, 'Forge again', d, d.kind, primary);
        if (!d.part) return forgeCard(d, false, d.warn.length ? [again(true), save(false), copy, drop] : [save(true), copy, again(false), drop]);
        // some of its parts are not written: what stopped it, what there is, and going on
        const { done, of, plan, sizes } = d.part, next = done + 1, go = forgeBtn(`Go on with part ${next}`, () => forgeStart({ go: d.key }), true, { disabled: P.zone });
        if (F.read === d.key) return forgeCard(d, false, [go, save(false), copy, drop], () => { F.read = null; redraw('[data-forge-read]'); });
        const e = P.error && P.error.part === next && P.error.key === d.key ? P.error : null, kept = done === 1 ? 'The first part is kept.' : `The first ${FORGE_WORDS[done] || done} parts are kept.`;
        const why = !e ? 'You can go on whenever you like.' : e.kind === 'refused' ? forgeRefused(e) : FORGE_NO_ANSWER[e.why] || `The model answered with an error: ${e.message}`;
        return h('div', { class: 'rpgc-forge-parts' }, forgeStatus(e ? 'warning' : '', e ? `Part ${next} was not written` : `${d.name}: ${done} of ${of} parts are written`, `${why} ${kept}`, null, e ? 'alert' : 'status'),
            forgeParts(plan, sizes, e ? ['bad', e.kind === 'refused' ? 'not kept' : 'no answer'] : null),
            h('div', { class: 'rpgc-row' }, go, forgeBtn('Read what is there', () => { F.read = d.key; state.open['forge-new'] = true; redraw('.rpgc-forge-card'); }, false, { 'data-forge-read': '1' }), drop));
    }

    /** A saved card, and what it can become. */
    function forgeOpened(P, c, redraw) {
        const F = forgeForm(), over = c.part ? c.tokens : c.kind ? forgeCap(P, c.kind, c.size).max : FORGE_OLD[c.size][2];
        const card = forgeCard(c, true, [forgeBtn('Copy card', () => forgeCopy(c.text)), forgeBtn('Take it out of the lorebook', () => forgeSay('remove', c.key))]);
        const first = (kind) => { const size = Object.keys(FORGE_SIZE).find(z => { const cap = forgeCap(P, kind, z); return cap && cap.max > over; }); return size ? { kind, size } : null; };
        if (F.grow.key !== c.key) F.grow = { key: c.key };
        const start = (c.part && { kind: c.kind, size: c.size }) || [c.kind || P.kind, ...Object.keys(FORGE_KIND)].map(first).find(Boolean);
        if (!start) return [card];
        const cur = { magic: c.guess, ...(typeof c.magic === 'boolean' ? { magic: c.magic } : {}), ...start, ...F.grow }, list = cur.kind === 'max' || cur.kind === 'ultimate';
        return [card, forgeKinds(P, 'What should it become?', cur, (what, focus) => { Object.assign(F.grow, what); redraw(focus); }, { over }), forgeCost(P, cur, c.age < 18, c.name, c.tokens),
            h('div', { class: 'rpgc-row' }, forgeBtn('Grow the card', () => forgeStart({ name: c.name, age: c.age, kind: cur.kind, size: cur.size, ...(list ? { magic: !!cur.magic } : {}), grow: c.key }), true), h('span', { class: 'rpgc-note' }, 'The old card stays until you save the new one.'))];
    }

    const forgeRefused = (e) => e.codes.map(c => (c === 'age' ? `It gave another age than ${forgeNum(e.age)}.` : FORGE_REFUSED[c])).join(' ');
    /** What has to be said first, above everything else; `alone` when there is nothing else to show with it. */
    function forgeTop(P) {
        const e = P.error, q = P.ask, close = () => forgeBtn('Close', () => forgeSay('close', e ? 'error' : 'gone'));
        if (q && q.kind === 'remove') return { el: forgeStatus('warning', `Take ${q.name} out of the lorebook?`, `The entry is deleted from “${q.book}”. This cannot be undone.`,
            [forgeBtn('Take it out', () => forgeSay('remove', q.key, { force: true })), forgeBtn('Keep it', () => forgeSay('close', 'ask'), true)], 'alert') };
        if (q && q.kind === 'changed') return { el: forgeStatus('warning', 'You changed this card in Lumiverse', 'Saving puts the new text in its place.',
            [forgeBtn('Replace my changes', () => forgeSay('save', q.key, { force: true })), forgeBtn('Keep mine', () => forgeSay('close', 'ask'), true), P.draft ? forgeBtn('Copy card', () => forgeCopy(P.draft.text)) : null].filter(Boolean), 'alert') };
        if (e && e.key && P.draft && P.draft.part && P.draft.key === e.key) return null;        // said with the parts that are kept
        if (!e) return P.gone ? { el: forgeStatus('warning', null, `The lorebook “${P.gone}” is gone, and its cards with it. Saving a card makes a new one.`, [close()], 'status') } : null;
        if (e.kind === 'refused') return { alone: true, el: forgeStatus('error', 'This card was not kept',
            `${forgeRefused(e)} Nothing of it was saved or shown.`, [forgeAgain(P, 'Forge again', e, e.of, true), close()], 'alert') };
        if (e.kind === 'answer') return { alone: true, el: forgeStatus('error', 'The card was not written', FORGE_NO_ANSWER[e.why] || `The model answered with an error: ${e.message}`,
            [forgeAgain(P, 'Try again', e, e.of, true), close()], 'alert') };
        if (e.kind === 'permission') return { el: forgeStatus('warning', 'The Forge needs the World Books permission', 'Allow it for this extension in Lumiverse’s Extensions panel, then save again. Copy card works without it.', [close()], 'alert') };
        return { el: forgeStatus('warning', null, e.kind === 'entry' ? forgeHasEntry(e.name, e.title) : `The lorebooks could not be read, so it is not clear whether ${e.name} already has a card. Try again in a moment.`, [close()], 'alert') };
    }
    const forgeHasEntry = (name, title) => `${name} already has the lorebook entry “${title}”. The Forge does not write a second one.`;

    function forgeOffer(P, o, redraw) {
        const born = o.kind === 'birth', young = o.kind === 'minor', saved = young || o.kind === 'stage' || o.kind === 'mile';
        const head = young ? `${o.name} is under 18 in the story` : born ? `${o.name} was born` : o.kind === 'wed' ? `You and ${o.name} are married` : o.kind === 'stage' ? `${o.name} is ${forgeNum(o.age)} now` : `Something changed for ${o.name}`;
        const why = young ? 'This card was written for an adult, and the story still reads it. Update it or take it out.' : born ? `${o.last ? 'In the last reply. ' : ''}A card keeps ${o.name} the same person from now on, with the stages of growing up.`
            : o.kind === 'wed' ? `A card keeps ${o.name} the same person from now on.`
                : o.kind === 'stage' ? `The card still says ${forgeNum(o.old)}. Writing it again keeps what it says and brings it up to date.` : `${o.text}. The card does not know it yet.`;
        const go = () => {
            if (saved) Object.assign(forgeForm(), { update: { key: o.key, name: o.name, age: o.age, born: o.born || null, minor: !!o.minor, max: o.max ?? null }, age: null, kind: o.of || '', size: o.size, magic: null });
            else forgeFill(P, o.name, null);
            redraw('.rpgc-btn.primary[data-forge-go]');
        };
        // that the story still reads such a card cannot be put away (Q98-7)
        const other = young ? forgeBtn('Take it out', () => forgeSay('remove', o.key)) : forgeBtn('Not now', () => forgeSay('no', o.id));
        return forgeStatus(young ? 'warning' : '', head, why, [forgeBtn(saved ? 'Update the card' : `Set up a card for ${o.name}`, go, true), other], young ? 'alert' : 'status');
    }

    /** The one step in Lumiverse, for both forges: `why` it is needed, when the note goes `away`, and what "I have done this" does. */
    function forgeAttach(book, why, away, done) {
        return h('div', { class: 'rpgc-status rpgc-warnrow' }, h('p', { class: 'head' }, 'One step in Lumiverse, once for this chat'),
            h('p', { class: 'why' }, why),
            h('ol', { class: 'rpgc-steps' }, h('li', null, 'Open the Lorebook tab in Lumiverse.'), h('li', null, 'Find “This Chat Only” and press Add.'), h('li', null, `Pick “${book}”.`)),
            h('p', { class: 'why' }, away),
            h('div', { class: 'acts' }, forgeBtn('I have done this', done)));
    }

    /** Who, how old, what kind of card, how much, what it costs, and the button. */
    function forgePick(P, redraw) {
        const F = forgeForm(), up = F.update;
        const free = P.people.filter(p => !p.entry || p.key === F.who);
        if (!up && F.who && !free.some(p => p.key === F.who)) { F.who = null; F.age = null; }
        const key = F.who !== null ? F.who : free.length ? free[0].key : '', other = !up && key === '';
        // somebody typed by name whom the panel knows is that person
        const p = up || (other ? P.people.find(q => famSame(q.name, F.name)) : free.find(q => q.key === key)) || null;
        const who = h('select', { 'aria-label': 'Who the card is for', onchange: () => {
            if (who.value === '@update') return;
            Object.assign(F, { who: who.value, age: null, update: null, ...(up ? { kind: null, size: null } : {}) });
            redraw('select');
        } }, up ? h('option', { value: '@update' }, up.name) : null, free.map(q => h('option', { value: q.key }, q.name)), h('option', { value: '' }, 'Someone else…'));
        who.value = up ? '@update' : key;

        const born = !!(p && p.born), max = p && Number.isFinite(p.max) ? p.max : 99999;
        const age = () => { const v = born ? p.age : F.age !== null ? F.age : p ? p.age : null; return v === null || String(v).trim() === '' || !Number.isInteger(Number(v)) || Number(v) < 0 ? null : Math.min(Number(v), max); };
        const input = h('input', { type: 'number', min: '0', max: String(max), inputmode: 'numeric', class: 'rpgc-num', value: age() === null ? '' : String(age()), 'aria-label': 'Age in years', disabled: born });
        const from = h('span', { class: 'rpgc-note' }), young = forgeNote('Under 18: the card says only hair, eyes, height, build and clothes about their looks, and has no romance.');
        const cost = h('div', { class: 'rpgc-fcosts' }), taken = forgeNote(''), say = h('span', { class: 'rpgc-note' });
        const called = () => (up ? up.name : other ? F.name.trim() : p ? p.name : '');
        // what the panel suggests: the kind of the settings; its size for the family, a partner and the party, Lite for anyone else; never a bigger one by itself
        const kind = F.kind === null ? P.kind : F.kind, sizes = kind ? Object.keys(FORGE_SIZE).filter(z => forgeCap(P, kind, z)) : [], want = F.size || (p && p.near ? P.size : 'lite');
        const cur = { kind, size: !kind || sizes.includes(want) ? want : sizes[0], magic: F.magic === null ? !!(p && p.magic) : F.magic }, list = kind === 'max' || kind === 'ultimate';
        const go = forgeBtn('Forge the card', () => {
            const n = age(), name = up ? up.name : other ? F.name.trim() : p.name;
            if (n === null || !name) return;
            forgeStart({ name, age: n, ...(kind ? { kind } : {}), size: cur.size, ...(list ? { magic: cur.magic } : {}), grow: up ? up.key : null });
        }, true, { 'data-forge-go': '1' });
        // what follows from a name or an age still being typed, without drawing the field again
        const follow = () => {
            const q = other ? P.people.find(x => famSame(x.name, F.name)) || null : p, n = age();
            const minor = (n !== null && n < 18) || !!(q && q.minor);
            from.textContent = born ? `Born on ${p.born}, by the HUD’s date.` : n === null ? 'The card needs their age. Please type it.' : F.age !== null || !q ? '' : q.ageFrom === 'family' ? 'From the family tree.' : q.ageFrom === 'profile' ? 'From their profile.' : '';
            young.hidden = !minor;
            taken.hidden = !(q && q.entry);
            taken.textContent = q && q.entry ? forgeHasEntry(q.name, q.entry) : '';
            go.disabled = P.zone || n === null || !!(q && q.entry) || (other && !F.name.trim());
            say.textContent = P.zone ? 'Not in the test zone. Leave it first, then try again.' : up ? 'The old card stays until you save the new one.' : '';
            cost.replaceChildren(...forgeCost(P, cur, minor, called()).filter(Boolean));
        };
        input.addEventListener('input', () => { F.age = input.value; if (!up) F.who = key; follow(); });
        // a known age under 18 is not raised here
        input.addEventListener('change', () => { const n = age(); if (n !== null && String(n) !== input.value) { F.age = String(n); input.value = String(n); follow(); } });
        const name = other ? h('input', { type: 'text', maxlength: '60', placeholder: 'Name', 'aria-label': 'Name', value: F.name }) : null;
        if (name) {
            name.addEventListener('input', () => { F.name = name.value; F.who = ''; follow(); });
            name.addEventListener('change', () => redraw(null));
        }
        follow();
        return [h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Who'), who, name), taken,
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Age'), input, from), young,
            kind ? forgeKinds(P, up ? 'What should it become?' : called() ? `Who is ${called()} to the story?` : 'Who are they to the story?', cur, (what, focus) => { Object.assign(F, { kind, size: cur.size }, what); redraw(focus); }, { pick: up ? null : P.kind })
                : h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Size'), h('span', null, `${FORGE_OLD[cur.size][0]}, as it is now`), forgeBtn('Choose a kind and a size', () => { Object.assign(F, { kind: P.kind, size: P.size }); redraw('[aria-checked="true"]'); })),
            cost, h('div', { class: 'rpgc-row' }, go, say)];
    }

    function forgeList(P) {
        if (!P.cards.length) return null;
        return [h('h4', null, 'Cards in this chat’s lorebook'), h('ul', { class: 'rpgc-list' }, P.cards.map(c => h('li', null,
            h('span', { class: 'grow' }, h('b', null, c.name), h('small', { class: 'rpgc-note' }, ` · ${forgeWhat(c.kind, c.size)}${c.part ? ` (${c.part.done} of ${c.part.of} parts)` : ''} · saved on ${c.on}`)),
            forgeBtn('Open', () => forgeSay('open', c.key), false, { 'aria-label': `Open the card of ${c.name}` }))))];
    }

    function forgeContent(P, redraw) {
        const b = P.busy;
        if (b && b.plan) {
            const many = b.plan.length > 1, cancel = forgeBtn('Cancel', () => forgeSay('cancel'));
            return [h('div', { class: 'rpgc-forge-parts' },
                forgeStatus('busy', `Forging ${b.name}: ${forgeWhat(b.kind, b.size)}`, many ? `Part ${b.part} of ${b.plan.length}. You can go on playing.` : 'This can take a minute. You can go on playing.', null, 'status'),
                many ? forgeParts(b.plan, b.sizes, ['now', 'being written']) : null,
                h('div', { class: 'rpgc-row' }, many && b.part < b.plan.length ? forgeBtn(b.halt ? 'It stops after this part' : 'Stop after this part', () => forgeSay('halt'), false, { disabled: b.halt }) : null, cancel))];
        }
        if (b) return [h('div', { class: 'rpgc-status busy rpgc-moved', role: 'status' }, h('span', null, `Forging a ${FORGE_OLD[b.size][0]} card for ${b.name}. This can take a minute…`), forgeBtn('Cancel', () => forgeSay('cancel')))];
        const top = forgeTop(P);
        if (top && top.alone) return [top.el];
        if (P.draft) return [top && top.el, forgeDraft(P, P.draft, redraw)];
        if (P.open) return [top && top.el, ...forgeOpened(P, P.open, redraw)];
        const saved = P.saved ? h('div', { class: 'rpgc-status ok rpgc-moved', role: 'status' }, h('span', null, `Saved: ${P.saved.name} is in the lorebook “${P.saved.book}”.`)) : null;
        const attach = P.cards.length && P.book && !P.attached ? forgeAttach(P.book, 'The story reads a card only when its lorebook is attached to the chat.', 'This note goes away by itself when the story first reads a card from it.', () => forgeSay('attached')) : null;
        const offers = (young) => P.offers.filter(o => (o.kind === 'minor') === young).map(o => forgeOffer(P, o, redraw)), form = forgePick(P, redraw), list = forgeList(P);
        return [top && top.el, offers(true), saved, attach,
            !P.offers.length && !P.cards.length && !top ? forgeNote('Writes a character card for someone who has none and puts it into this chat’s own lorebook. The bot’s lorebooks are never touched.') : null,
            offers(false), saved ? [list, form] : [form, list]];
    }

    function renderForge() {
        const P = state.hms && state.hms.forge;
        if (!P || P.on === false) return null;
        forgeTake(P);
        const n = P.cards.length, sec = section('forge', 'Character Forge', state.open, n ? (n === 1 ? '1 card' : `${n} cards`) : null), body = sec.lastElementChild;
        const draw = (focus) => {
            body.replaceChildren(...forgeContent(P, draw).flat(Infinity).filter(Boolean));
            const el = focus && body.querySelector(focus);
            if (el) { el.focus({ preventScroll: true }); if (focus.includes('forge-go') && el.scrollIntoView) el.scrollIntoView({ block: 'center' }); }
        };
        draw(null);
        return sec;
    }
