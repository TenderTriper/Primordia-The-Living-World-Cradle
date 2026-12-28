    // ─────────── Party ───────────

    function partyOf() {
        return (state.hms && state.hms.party) || (state.extras && state.extras.party) || null;
    }
    function inParty(name) {
        const p = partyOf();
        if (!p || !name) return false;
        const k = String(name).trim().toLowerCase();
        const first = k.split(/\s+/)[0];
        return p.members.some(m => m.key === k || (m.aliases || []).some(a => a.toLowerCase() === k) || (first.length >= 3 && m.key.split(/\s+/)[0] === first));
    }
    const PARTY_GROUPS = [['bond', 'Bond'], ['mask', 'The act'], ['needs', 'Needs']];

    function partyMeter(d) {
        const cells = [];
        for (let i = 1; i <= 4; i++) cells.push(h('i', { class: i <= d.level ? (d.bad ? (i >= 3 ? 'on hot' : 'on') : 'on good') : '' }));
        return h('span', { class: 'rpgc-ladder party', role: 'img', 'aria-label': `${d.label}: ${d.word}` }, cells);
    }

    function partyCard(m, opt = {}) {
        const cur = m.cur || {};
        const chips = [];
        const card = (label, val, cls) => { if (val) chips.push(h('span', { class: 'rpgc-chip card ' + (cls || ''), title: `${label}, in the card\u2019s own words` }, h('em', null, label + ': '), val)); };
        if (m.contract) chips.push(h('span', { class: 'rpgc-chip card stage', title: 'A contract on your HUD' }, h('em', null, 'Contract: '), m.contract));
        const rel = relFor(m.name);
        if (!opt.merged && rel && rel.standing) chips.push(standingChip(rel));
        card('Register', cur.register, 'reg');
        card('Band', cur.band, 'band');
        card('Front', cur.front, 'front');
        card('Stage', cur.stage, 'stage');
        card('Phase', cur.phase, 'phase');
        const groups = [];
        for (const [g, title] of PARTY_GROUPS) {
            const ds = m.dims.filter(d => d.group === g);
            if (!ds.length) continue;
            groups.push(h('div', { class: 'rpgc-pgroup' },
                h('span', { class: 'gt' }, title),
                ds.map(d => h('div', { class: 'rpgc-pdim' + (d.bad && d.level >= 3 ? ' hot' : '') },
                    h('span', { class: 'lbl' }, d.label),
                    partyMeter(d),
                    h('span', { class: 'w' }, d.word + (d.id === 'jealousy' && cur.jealousOf && d.level > 0 ? ` of ${cur.jealousOf}` : '')),
                    d.trend ? h('span', { class: 'trend ' + (d.bad === (d.trend === 'up') ? 'worse' : 'better'), 'aria-label': d.trend === 'up' ? 'rising' : 'falling' }, d.trend === 'up' ? '\u2191' : '\u2193') : null,
                    d.since && d.since >= 30 ? h('span', { class: 'dur' }, fmtSpan(d.since)) : null))));
        }
        const presence = m.present ? h('span', { class: 'rpgc-chip here' }, 'here')
            : m.seen ? h('span', { class: 'rpgc-chip away' }, m.lastSeen !== null && m.lastSeen !== undefined ? `away \u00B7 ${fmtSpan(m.lastSeen) || 'just now'}` : 'away')
            : h('span', { class: 'rpgc-chip away' }, 'not read yet');
        const aliasIn = h('input', { type: 'text', value: (m.aliases || []).join(', '), placeholder: 'e.g. Momonga', 'aria-label': `Other names for ${m.name}`,
            onchange: (e) => send({ type: 'party_member', chatId: state.chatId, op: 'aliases', name: m.name, aliases: e.target.value }) });
        const aliasDet = h('details', { class: 'rpgc-subdet' }, h('summary', null, 'Also called'), h('div', { class: 'rpgc-row' }, aliasIn,
            h('span', { class: 'rpgc-note' }, 'Other names the story uses. A shared vessel\u2019s souls go here too.')));
        aliasDet.open = state.open['party-alias-' + m.key] === true;
        aliasDet.dataset.openKey = 'party-alias-' + m.key; aliasDet.addEventListener('toggle', () => { state.open['party-alias-' + m.key] = aliasDet.open; });
        const worst = m.alerts.some(a => a.sev === 'high') ? ' high' : m.alerts.length ? ' warn' : '';
        return h('div', { class: 'rpgc-pcard' + worst + (m.present ? '' : ' away') + (opt.merged ? ' sub' : '') },
            h('div', { class: opt.merged ? 'rpgc-psub' : 'head' },
                opt.merged ? h('span', { class: 'gt' }, 'Party') : avatarImg(m.name),
                opt.merged ? null : h('span', { class: 'name' }, m.name),
                cur.mood && !opt.merged ? h('span', { class: 'mood' }, cur.mood) : null,
                presence,
                h('button', { class: 'rpgc-mini', 'aria-label': `Remove ${m.name} from the party`, title: 'Remove from the party', onclick: () => send({ type: 'party_member', chatId: state.chatId, op: 'remove', name: m.name }) }, '\u2715')),
            chips.length ? h('div', { class: 'rpgc-chips' }, chips) : null,
            m.alerts.length ? h('ul', { class: 'rpgc-palerts' }, m.alerts.map(a => h('li', { class: a.sev }, a.text))) : null,
            !opt.merged && rel && rel.bars.length ? h('div', { class: 'rpgc-pgroup' }, h('span', { class: 'gt' }, 'Toward you'), rel.bars.filter(b => ['affection', 'trust'].includes(b.id)).map(relBar)) : null,
            ...groups,
            cur.tell ? h('div', { class: 'rpgc-ptell' }, h('em', null, 'Tell: '), cur.tell) : null,
            cur.concern && !opt.skipConcern ? h('div', { class: 'rpgc-pconcern' }, cur.concern) : null,
            m.events && m.events.length ? h('p', { class: 'rpgc-note' }, m.events.join(' \u00B7 ')) : null,
            !m.seen ? h('p', { class: 'rpgc-note' }, `Read the next time ${m.name} is in the scene.`) : null,
            aliasDet);
    }


    // ─────────── People (relationships) ───────────

    function relOf() { return (state.hms && state.hms.relations) || (state.extras && state.extras.relations) || null; }
    function relFor(name) {
        const r = relOf();
        if (!r || !name) return null;
        const k = String(name).trim().toLowerCase();
        return r.people.find(p => p.key === k) || null;
    }
    function standingChip(p) {
        return h('span', { class: 'rpgc-chip standing ' + p.tone, title: 'How they see you' }, p.standing || 'unknown');
    }
    function relBar(b) {
        const wrap = h('div', { class: 'rpgc-relbar' + (b.two ? ' two' : ''), role: 'meter', 'aria-label': `${b.name} ${b.value}`, 'aria-valuenow': String(b.value) });
        const fill = h('i', { class: b.value < 0 ? 'neg' : 'pos' });
        if (b.two) { const w = Math.abs(b.value) / 2; fill.style.width = w + '%'; fill.style.left = b.value < 0 ? (50 - w) + '%' : '50%'; }
        else fill.style.width = Math.max(0, Math.min(100, b.value)) + '%';
        wrap.appendChild(fill);
        return h('div', { class: 'rpgc-reltile' },
            h('div', { class: 'top' }, h('span', { class: 'lbl' }, b.name), h('span', { class: 'v' }, b.two ? `${b.value > 0 ? '+' : ''}${b.value}` : `${b.value}`, h('small', null, b.two ? '' : '/100'))),
            wrap,
            b.delta ? h('div', { class: 'why ' + (b.delta > 0 ? 'up' : 'down') }, `${b.delta > 0 ? '+' : ''}${b.delta}${b.reason ? ' ' + b.reason : ''}`) : null);
    }
    function hearts(n) {
        const full = Math.max(0, Math.min(5, Math.round((n + 100) / 40)));
        return h('span', { class: 'rpgc-hearts', 'aria-label': `${full} of 5 hearts` }, '\u2665'.repeat(full), h('span', { class: 'off' }, '\u2665'.repeat(5 - full)));
    }
    function personMeta(p) {
        return [p.present ? 'here' : p.lastSeen !== null ? `seen ${fmtSpan(p.lastSeen) || 'just now'} ago` : null, p.metAgo ? `met ${fmtSpan(p.metAgo)} ago` : null, p.party ? 'party' : null].filter(Boolean).join(' \u00B7 ');
    }
    function bondEditor(p) {
        const bondIn = h('input', { type: 'text', value: p.pinned && p.pinned.bond ? p.pinned.bond : '', placeholder: p.bond || 'e.g. family — daughter to you', 'aria-label': `Bond with ${p.name}` });
        const minor = h('input', { type: 'checkbox', 'aria-label': `${p.name} is a minor` });
        minor.checked = !!(p.pinned && p.pinned.minor);
        const det = h('details', { class: 'rpgc-subdet' }, h('summary', null, p.pinned ? 'Bond (set by you)' : 'Set the bond'),
            h('p', { class: 'rpgc-note' }, 'When the story reads the relationship wrong, set it here. The model is told, and a minor or a family bond can never be romantic.'),
            h('div', { class: 'rpgc-row' }, bondIn, h('button', { class: 'rpgc-btn', onclick: () => send({ type: 'rel_pin', chatId: state.chatId, name: p.name, bond: bondIn.value }) }, 'Set')),
            h('label', { class: 'rpgc-row' }, minor, h('span', null, 'Minor — no romance, no desire')));
        minor.addEventListener('change', () => send({ type: 'rel_pin', chatId: state.chatId, name: p.name, minor: minor.checked }));
        det.open = state.open['bond-' + p.key] === true;
        det.dataset.openKey = 'bond-' + p.key; det.addEventListener('toggle', () => { state.open['bond-' + p.key] = det.open; });
        return det;
    }
    function personCard(p, opt = {}) {
        const dossier = !opt.noDossier && p.present && p.details ? Object.entries(p.details).filter(([, v]) => v && typeof v !== 'object') : [];
        return h('div', { class: 'rpgc-person ' + p.tone },
            // UI4-10: the name, chips and meta wrap inside their own line box; the star (added later) keeps the corner
            h('div', { class: 'head' }, avatarImg(p.name), h('span', { class: 'rpgc-headline' }, h('span', { class: 'name' }, p.name), standingChip(p),
                p.bond ? h('span', { class: 'rpgc-chip bond' + (p.pinned && p.pinned.bond ? ' pinned' : ''), title: 'The kind of relationship' }, p.bond) : null,
                p.minor ? h('span', { class: 'rpgc-chip minor', title: 'A minor: no romance, no desire' }, 'minor') : null,
                h('span', { class: 'meta' }, personMeta(p)))),
            p.alerts.length ? h('ul', { class: 'rpgc-palerts' }, p.alerts.map(a => h('li', { class: a.sev }, a.text))) : null,
            p.mood ? h('div', { class: 'rpgc-relmood' }, h('span', { class: 'lbl' }, 'Mood'), h('b', null, p.mood)) : null,
            opinionRow(p.name, p.minor),
            p.bars.length ? h('div', { class: 'rpgc-relgrid' }, p.bars.map(relBar)) : null,
            dossier.length ? h('div', { class: 'rpgc-dossier' }, dossier.map(([k, v]) => h('div', { class: 'row' + (/secret/i.test(k) ? ' secret' : '') }, h('span', { class: 'k' }, k), h('span', { class: 'v' }, String(v))))) : null,
            p.why ? h('div', { class: 'rpgc-pconcern' }, p.why) : null,
            p.events.length ? h('p', { class: 'rpgc-note' }, p.events.slice(-3).join(' \u00B7 ')) : null,
            bondEditor(p));
    }
    function renderPeopleLayout(list, layout) {
        if (!list.length) return null;
        if (layout === 'compact') return h('ul', { class: 'rpgc-people-compact' }, list.map(p => {
            const aff = p.bars.find(b => b.id === 'affection');
            return h('li', { class: p.tone }, h('span', { class: 'name' }, p.name), standingChip(p), p.bond ? h('span', { class: 'rpgc-chip bond' }, p.bond) : null, aff ? relBar(aff) : simYouChips(p.name, 2), h('span', { class: 'meta' }, p.present ? 'here' : ''));
        }));
        if (layout === 'hearts') return h('div', { class: 'rpgc-cards' }, list.map(p => {
            const aff = p.bars.find(b => b.id === 'affection'), att = p.bars.find(b => b.id === 'desire' || b.id === 'attraction'), tr = p.bars.find(b => b.id === 'trust');
            return h('div', { class: 'rpgc-person hearts ' + p.tone },
                h('div', { class: 'head' }, avatarImg(p.name), h('span', { class: 'name' }, p.name), standingChip(p)),
                aff ? h('div', { class: 'rpgc-relrow' }, h('span', { class: 'lbl' }, 'Affection'), hearts(aff.value)) : null,
                att ? h('div', { class: 'rpgc-relrow' }, h('span', { class: 'lbl' }, att.name), hearts(att.value * 2 - 100)) : null,
                p.bond ? h('div', { class: 'rpgc-relrow' }, h('span', { class: 'lbl' }, 'Bond'), h('span', null, p.bond)) : null,
                !aff && !att && !tr ? simYouChips(p.name, 3) : null,
                tr ? h('div', { class: 'rpgc-relrow' }, h('span', { class: 'lbl' }, 'Trust'), h('span', { class: 'rpgc-stars' }, '\u2605'.repeat(Math.max(0, Math.round((tr.value + 100) / 40))), h('span', { class: 'off' }, '\u2605'.repeat(5 - Math.max(0, Math.round((tr.value + 100) / 40)))))) : null,
                p.why ? h('div', { class: 'rpgc-pconcern' }, p.why) : null);
        }));
        if (layout === 'codex') return h('div', { class: 'rpgc-codex' }, list.map(p => h('div', { class: 'rpgc-codex-tile ' + p.tone, title: [p.standing, p.why].filter(Boolean).join(' \u2014 ') },
            avatarImg(p.name) || h('span', { class: 'glyph', 'aria-hidden': 'true' }, (p.name || '?').charAt(0)),
            h('span', { class: 'name' }, p.name), h('span', { class: 'st' }, p.standing || '?'))));
        return h('div', { class: 'rpgc-cards' }, list.map(p => personCard(p)));
    }

    // Design 3 (Wave 4C, C1; task 88): people the story keeps a profile of, seen in two or more replies, with no lorebook entry. One note at info level, folded and
    // closed, at the top of the People card; inside it a Dismiss for each person (hms.warn.people, the dismissed left out by the backend). Returns [] or [the note].
    function renderPeopleNote() {
        const W = (state.hms && state.hms.warn && state.hms.warn.people) || [];
        if (!W.length) return [];
        const t = document.createElement('template');
        t.innerHTML = warnFoldHtml({ key: 'people', open: state.open['people-note'] === true, summary: W.length === 1 ? '1 person has no lorebook entry' : `${W.length} people have no lorebook entry`,
            body: 'The story keeps a profile of them in this chat. A lorebook entry keeps them the same in every chat.', people: W.map(w => ({ key: w.key, name: w.name, seen: w.seen })) });
        const el = t.content.firstElementChild;
        el.dataset.openKey = 'people-note';
        el.addEventListener('toggle', () => { state.open['people-note'] = el.open; });
        el.addEventListener('click', (ev) => { const b = ev.target.closest('button[data-t4act]'); if (b) trustAct('people', b); });
        return [el];
    }

    // ─────────── Minds (from FrankenSIM): what goes on inside the people of the story ───────────
    // Ported from FrankenSIM 4 Mini by Wireless (Ryah), with permission; TFDY by Pyropia. The model reports
    // what moved; the extension keeps the numbers. Shown as plain words first, numbers on a second look.

    const SIM_IW_ICON = ['❄️', '🌥️', '⛅', '☀️', '🔥'];
    const SIM_TFDY_ICON = { T: '💗', F: '🔥', D: '😰', Y: '🌙' };
    const SIM_HOW_ICON = { saw: '👁️', heard: '👂', told: '🗣️', evidence: '🔎', message: '✉️', common: '🌐', gossip: '💬', guessed: '🤔' };
    const SIM_SURE_WORD = { certain: 'sure', partly: 'partly sure', unsure: 'not sure', wrong: 'a false belief' };
    const SIM_LEVEL_WORD = { low: 'a little', med: '', high: 'strongly' };
    function mindsOf() { return (state.hms && state.hms.minds) || null; }
    function mindFor(name) {
        const m = mindsOf();
        if (!m || !name) return null;
        const k = String(plain(name)).trim().toLowerCase();
        return m.people.find(p => p.key === k) || m.people.find(p => k.startsWith(p.key + ' ') || p.key.startsWith(k + ' ')) || null;
    }
    const capWord = (s) => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : '');
    function simSubdet(key, title, ...content) {
        const det = h('details', { class: 'rpgc-subdet' }, h('summary', null, title), ...content);
        det.open = state.open[key] === true;
        det.dataset.openKey = key; det.addEventListener('toggle', () => { state.open[key] = det.open; });
        return det;
    }
    function simAxisTile(a) {
        const bar = h('div', { class: 'rpgc-relbar' + (a.warm ? ' warm' : ' cold') });
        const fill = h('i', { class: a.warm ? 'pos' : 'neg' });
        fill.style.width = Math.max(0, Math.min(100, a.v * 5)) + '%';
        bar.appendChild(fill);
        if (a.s !== a.v) { const tick = h('b', { class: 'set', title: `Settles at ${a.s}` }); tick.style.left = Math.max(0, Math.min(100, a.s * 5)) + '%'; bar.appendChild(tick); }
        return h('div', { class: 'rpgc-reltile rpgc-ax', title: `${a.greek} (${a.label}): ${a.v} of 20${a.s !== a.v ? `, settles at ${a.s}` : ''}` },
            h('div', { class: 'top' }, h('span', { class: 'lbl' }, `${a.emoji} ${a.label}`), h('span', { class: 'v' }, String(a.v), a.mom > 0 ? h('span', { class: 'up' }, a.mom > 1 ? ' ↑↑' : ' ↑') : a.mom < 0 ? h('span', { class: 'down' }, a.mom < -1 ? ' ↓↓' : ' ↓') : null)),
            bar);
    }
    function simTopChips(p, n = 3) {
        return p.axes.filter(a => !a.off).slice().sort((a, b) => b.v - a.v).slice(0, n).map(a => h('span', { class: 'rpgc-chip ax ' + (a.warm ? 'warm' : 'cold'), title: `${a.label} ${a.v}/20` }, `${a.emoji} ${a.v}${a.mom > 0 ? '↑' : a.mom < 0 ? '↓' : ''}`));
    }
    /** The strongest feelings toward you, as chips, for the compact People views. */
    function simYouChips(name, n) {
        const mp = mindFor(name);
        const yp = mp && (mp.pairs || []).find(x => x.you);
        return yp ? h('span', { class: 'rpgc-chips' }, simTopChips(yp, n)) : null;
    }
    function simGateLadder(g) {
        const cells = [];
        for (let i = 1; i <= 4; i++) cells.push(h('i', { class: i <= g.i ? 'on' : '' }));
        return h('span', { class: 'rpgc-ladder gate', role: 'img', 'aria-label': `Opening up: ${g.word}` }, cells);
    }
    function simPairBlock(p, mp) {
        const shown = p.axes.filter(a => !a.off && (a.v >= 6 || a.mom || p.walls.some(w => w.a === a.id || w.b === a.id))).sort((a, b) => b.v - a.v);
        const rest = p.axes.filter(a => !a.off && !shown.includes(a));
        const dam = [];
        dam.push(h('span', { class: 'rpgc-chip', title: 'Whether the feeling comes out in what they do (E) and in what they say (L)' }, `Shows it: ${p.E === 'open' ? 'yes' : 'no'} · Says it: ${p.L === 'open' ? 'yes' : 'no'}`));
        const loose = p.filters.filter(f => f.i > 0);
        if (loose.length) dam.push(h('span', { class: 'rpgc-chip', title: 'What holds the feeling back, and how far it has given way' }, loose.map(f => `${f.label} ${f.word}`).join(', ')));
        if (p.clash) dam.push(h('span', { class: 'rpgc-chip hot', title: 'They feel very differently about each other' }, 'they see it differently'));
        return h('div', { class: 'rpgc-pair' },
            h('div', { class: 'rpgc-row tight' },
                h('span', { class: 'gt' }, p.you ? 'Toward you' : `Toward ${p.toName}`),
                h('span', { class: 'rpgc-chip gate', title: 'How far they let themselves feel: dormant, attentive, aware, longing, open' }, '🚪 ', p.gate.word, ' ', simGateLadder(p.gate)),
                p.mode && p.mode !== 'stranger' ? h('span', { class: 'rpgc-chip mode' }, p.mode) : null,
                p.guessed ? h('span', { class: 'rpgc-chip', title: 'First values are a guess until the story gives them' }, 'first guess') : null),
            p.intent ? h('div', { class: 'rpgc-pconcern' }, 'Wants: ', p.intent) : null,
            p.walls.length ? h('div', { class: 'rpgc-simwarn' }, '⚠️ Wall: ', p.walls.map(w => w.text).join(', '), h('span', { class: 'rpgc-note' }, ' — both high at once, so it comes out sideways')) : null,
            p.debts.length ? h('div', { class: 'rpgc-simwarn debt' }, '⚖️ Not made good: ', p.debts.map(d => d.text).join('; ')) : null,
            h('div', { class: 'rpgc-relgrid' }, shown.map(simAxisTile)),
            rest.length ? simSubdet(`ax-${mp.key}-${p.to}`, `All twelve feelings (${rest.length} more, all low)`, h('div', { class: 'rpgc-relgrid' }, rest.map(simAxisTile))) : null,
            h('div', { class: 'rpgc-chips' }, dam),
            p.events.length ? h('ul', { class: 'rpgc-simlog' }, p.events.slice(0, 3).map(e => h('li', null,
                h('span', { class: 'when' }, e.ago === 0 ? 'this reply' : `${e.ago} repl${e.ago === 1 ? 'y' : 'ies'} ago`),
                [e.moved, e.gate ? `gate ${e.gate}` : null, e.mode ? `mode ${e.mode}` : null, e.debt ? `wronged: ${e.debt}` : null, e.paid ? `made good: ${e.paid}` : null].filter(Boolean).join(' · '),
                e.why ? h('i', null, ' — ', e.why) : null))) : null);
    }
    function simKnowsList(mp) {
        return h('ul', { class: 'rpgc-knows' }, mp.knows.map(f => h('li', { class: f.sure === 'wrong' ? 'wrong' : '' },
            h('span', { class: 'how', title: f.howText || 'how is not known' }, SIM_HOW_ICON[f.how] || '•'),
            h('span', { class: 'fact' }, f.fact),
            h('span', { class: 'src' }, [f.how === 'told' && f.from ? `told by ${f.from}` : f.howText, SIM_SURE_WORD[f.sure] || f.sure].filter(Boolean).join(', ')),
            h('button', { class: 'rpgc-mini', title: 'They should not know this: forget it', 'aria-label': `${mp.name} forgets: ${f.fact}`, onclick: () => send({ type: 'sim_edit', chatId: state.chatId, op: 'forget', who: mp.name, fact: f.fact }) }, '✕'))));
    }
    function simAgendaLine(a) {
        if (!a) return null;
        const when = a.frozen ? `waiting: ${a.frozen}` : a.until ? (a.left === null || a.left === undefined ? `until ${a.until}` : a.overdue ? `was until ${a.until}` : `until ${a.until} (in ${fmtSpan(a.left)})`) : null;
        return h('div', { class: 'rpgc-agenda' + (a.overdue ? ' late' : '') },
            h('span', { class: 'ic', 'aria-hidden': 'true' }, '📍'),
            h('span', null, [a.where, a.doing].filter(Boolean).join(' — '), when ? h('span', { class: 'rpgc-note' }, ` · ${when}`) : null,
                a.overdue ? ' ' : null,
                a.overdue ? h('span', { class: 'rpgc-chip hot', title: 'The time they gave has passed: done, or held up?' }, `over by ${fmtSpan(-a.left)}`) : null,
                a.next ? h('span', { class: 'rpgc-note' }, ` · then: ${a.next}`) : null));
    }
    /** The Minds part of a person card: one line of what shows, the rest a click away. */
    function mindBlock(mp) {
        if (!mp) return null;
        const youPair = (mp.pairs || []).find(p => p.you) || null;
        const others = (mp.pairs || []).filter(p => !p.you);
        const top = [];
        if (mp.feel) top.push(h('span', { class: 'rpgc-chip feel', style: mp.feel.color ? `border-color:${mp.feel.color};color:${mp.feel.color}` : null, title: `Feeling (Parrott): ${mp.feel.text}` },
            `${mp.feel.icon} ${capWord(mp.feel.word)}`, SIM_LEVEL_WORD[mp.feel.level] ? h('small', null, ` · ${SIM_LEVEL_WORD[mp.feel.level]}`) : null, mp.feel.at ? h('small', null, ` → ${mp.feel.at}`) : null));
        if (mp.iw) top.push(h('span', { class: 'rpgc-chip iw', title: 'How warm they show themselves (Inner Weather), whatever they feel inside' }, `${SIM_IW_ICON[mp.iw.v]} shows ${mp.iw.word}`));
        if (mp.mask && mp.mask !== 'held') top.push(h('span', { class: 'rpgc-chip hot', title: 'The face they wear' }, mp.mask === 'off' ? '🎭 mask off' : '🎭 mask cracking'));
        if (youPair) { top.push(...simTopChips(youPair)); if (youPair.walls.length) top.push(h('span', { class: 'rpgc-chip hot', title: youPair.walls.map(w => w.text).join(', ') }, '⚠️ wall')); if (youPair.debts.length) top.push(h('span', { class: 'rpgc-chip hot', title: youPair.debts.map(d => d.text).join('; ') }, '⚖️ owed')); }
        const inside = mp.tfdy ? h('div', { class: 'rpgc-tfdy' }, mp.tfdy.map(x => {
            const cells = [];
            for (let i = 1; i <= 4; i++) cells.push(h('i', { class: (i <= x.v ? 'on' : '') + (i === x.base ? ' base' : '') }));
            return h('span', { class: 'ax', title: `${x.label}: ${x.word} (${x.v} of 4); rests at ${x.base}` }, h('span', { class: 'lbl' }, `${SIM_TFDY_ICON[x.ax]} ${x.label}`), h('span', { class: 'rpgc-ladder tf' }, cells));
        })) : null;
        const more = [];
        if (inside) more.push(h('h5', null, 'Inside'), inside);
        if (mp.facets && mp.facets.length) more.push(h('div', { class: 'rpgc-chips facets' }, h('span', { class: 'gt' }, 'Sides of them'), mp.facets.map(f => h('span', { class: 'rpgc-chip' + (f === mp.facet ? ' lead' : ''), title: f === mp.facet ? 'Leads right now' : '' }, f))),
            mp.stuck ? h('p', { class: 'rpgc-note' }, `“${mp.stuck}” has led three replies running.`) : null);
        if (mp.residual) more.push(h('p', { class: 'rpgc-note' }, `Still carrying: ${mp.residual.word}${mp.residual.at ? ` at ${mp.residual.at}` : ''} (${mp.residual.ago} repl${mp.residual.ago === 1 ? 'y' : 'ies'} ago)`));
        if (youPair) more.push(simPairBlock(youPair, mp));
        for (const p of others) more.push(simPairBlock(p, mp));
        if (mp.knows && mp.knows.length) more.push(h('h5', null, `What ${mp.name.split(/\s+/)[0]} knows`), simKnowsList(mp));
        if (mp.agenda && mp.agenda.was && mp.agenda.was.length) more.push(h('p', { class: 'rpgc-note' }, 'Before: ', mp.agenda.was.map(w => [w.where, w.doing].filter(Boolean).join(' — ')).join(' · ')));
        return h('div', { class: 'rpgc-mind' },
            top.length ? h('div', { class: 'rpgc-chips' }, h('span', { class: 'gt', title: 'Minds (from FrankenSIM)' }, '🧠'), top) : null,
            simAgendaLine(mp.agenda),
            more.length ? simSubdet('mind-' + mp.key, mp.feel || mp.tfdy ? 'Inside, feelings and what they know' : 'What they know', ...more) : null);
    }
    function mindCard(mp) {
        return h('div', { class: 'rpgc-person neutral' },
            h('div', { class: 'head' }, avatarImg(mp.name), h('span', { class: 'rpgc-headline' }, h('span', { class: 'name' }, mp.name), mp.minor ? h('span', { class: 'rpgc-chip minor' }, 'minor') : null,
                h('span', { class: 'meta' }, mp.present ? 'here' : mp.away ? 'elsewhere' : mp.ago ? `last seen ${mp.ago} repl${mp.ago === 1 ? 'y' : 'ies'} ago` : ''))),
            opinionRow(mp.name, mp.minor), mindBlock(mp));
    }

    // Characters: what their card says (read from the lorebook), or the profile the story wrote for someone without one.
    function charsOf() { const c = state.hms && state.hms.chars; return c && Array.isArray(c.people) ? c : null; }
    const SHEET_ROWS = [['role', 'Role'], ['look', 'Looks'], ['voice', 'Voice'], ['persona', 'Manner']];
    function sheetBlock(sh) {
        if (!sh) return null;
        if (sh.carded) {
            const also = [];
            if (sh.sections.includes('DAY ONE GATE')) also.push('what is not true yet');
            if (sh.sections.includes('SEALED KNOWLEDGE')) also.push('sealed knowledge');
            if (sh.sections.includes('ARC EVOLUTION')) also.push('an arc');
            if (sh.sections.includes('LEARNED WORDS')) also.push('learned words');
            if (sh.sections.includes('VESSEL')) also.push('a shared vessel');
            return h('div', { class: 'rpgc-sheet' },
                h('div', { class: 'rpgc-chips' }, h('span', { class: 'gt', title: 'From their character card, read from the lorebook' }, '\uD83D\uDCC7'), h('span', { class: 'rpgc-chip', title: 'This person has a character card in the lorebook. The card is who they are.' }, 'Has a card'),
                    sh.facts.slice(0, 4).map(f => h('span', { class: 'rpgc-chip', title: f.label }, h('em', null, f.label + ': '), f.value))),
                also.length || sh.tags.length ? h('p', { class: 'rpgc-note' }, [also.length ? `The card also holds ${also.join(', ')}.` : null, sh.tags.length ? `It keeps some content for Phase ${sh.tags.join(', ')}.` : null].filter(Boolean).join(' ')) : null);
        }
        const p = sh.profile || {};
        const edit = (o) => send({ type: 'char_edit', chatId: state.chatId, key: sh.key, name: sh.name, ...o });
        const rows = SHEET_ROWS.filter(([f]) => p[f] || state.sheetEdit === `${sh.key}:${f}`).map(([f, label]) => {
            if (state.sheetEdit === `${sh.key}:${f}`) {
                const inp = h('input', { type: 'text', value: p[f] || '', 'aria-label': `${label} of ${sh.name}` });
                const save = () => { state.sheetEdit = null; edit({ op: 'field', field: f, value: inp.value }); };
                inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } if (e.key === 'Escape') { state.sheetEdit = null; render(); } });
                return h('div', { class: 'row' }, h('span', { class: 'k' }, label), inp, h('button', { class: 'rpgc-btn', onclick: save }, 'Save'));
            }
            return h('div', { class: 'row' }, h('span', { class: 'k' }, label), h('span', { class: 'v' }, p[f]),
                h('button', { class: 'rpgc-mini', title: `Change ${label.toLowerCase()}`, 'aria-label': `Change ${label.toLowerCase()} of ${sh.name}`, onclick: () => { state.sheetEdit = `${sh.key}:${f}`; render(); } }, '\u270E'));
        });
        return h('div', { class: 'rpgc-sheet' },
            h('div', { class: 'rpgc-chips' }, h('span', { class: 'gt', title: 'A profile the story wrote for someone without a character card' }, '\uD83E\uDEAA'), h('span', { class: 'rpgc-chip', title: 'No character card in the lorebook. The story wrote this once; the extension keeps it so they stay the same person.' }, p.byYou ? 'Profile (changed by you)' : 'Profile')),
            rows,
            p.secret ? simSubdet('secret-' + sh.key, 'Spoiler: what they keep to themselves', h('p', null, p.secret)) : null,
            h('div', { class: 'rpgc-row tight' }, h('button', { class: 'rpgc-btn', title: 'Drop this profile. The story writes a new one the next time they are around.', onclick: () => edit({ op: 'forget' }) }, 'Forget and ask again')));
    }
    function sheetCard(sh) {
        return h('div', { class: 'rpgc-person neutral' },
            h('div', { class: 'head' }, avatarImg(sh.name), h('span', { class: 'rpgc-headline' }, h('span', { class: 'name' }, sh.name), h('span', { class: 'meta' }, sh.present ? 'here' : ''))),
            sheetBlock(sh));
    }
    // How much is tracked about people: three ready levels over the switches that already exist.
    const CHAR_KEYS = { present: 'showCharacterThoughts', thoughts: 'trackerConfig.presentCharacters.thoughts.enabled', relations: 'hmsSystems.relations.enabled', minds: 'hmsSystems.minds.enabled', pairs: 'hmsSystems.minds.pairs',
        agendas: 'hmsSystems.minds.agendas', knowledge: 'hmsSystems.minds.knowledge', gates: 'hmsSystems.gates.enabled', profiles: 'hmsSystems.characters.profiles', partyMask: 'hmsSystems.party.trackMask', partyNeeds: 'hmsSystems.party.trackNeeds' };
    const CHAR_LEVELS = {
        // None keeps nothing about people; Custom is your own mix (the switches below)
        none: { present: false, thoughts: false, relations: false, minds: false, pairs: 'you', agendas: false, knowledge: false, gates: false, profiles: false, partyMask: false, partyNeeds: false },
        light: { present: true, thoughts: false, relations: true, minds: false, pairs: 'you', agendas: false, knowledge: false, gates: true, profiles: false, partyMask: false, partyNeeds: false },
        standard: { present: true, thoughts: true, relations: true, minds: true, pairs: 'you', agendas: true, knowledge: false, gates: true, profiles: true, partyMask: true, partyNeeds: false },
        full: { present: true, thoughts: true, relations: true, minds: true, pairs: 'all', agendas: true, knowledge: true, gates: true, profiles: true, partyMask: true, partyNeeds: true }
    };
    const charGet = (s, k) => { const v = pathGet(s, CHAR_KEYS[k]); return k === 'pairs' ? (v === 'you' ? 'you' : 'all') : v !== false; };
    function charLevelOf(s) {
        if (s.charLevel === 'custom') return 'custom';
        for (const [name, lv] of Object.entries(CHAR_LEVELS)) if (Object.keys(lv).every(k => charGet(s, k) === lv[k])) return name;
        return 'custom';
    }
    function renderCharactersSettings() {
        const s = S();
        const level = charLevelOf(s);
        const setLevel = (name) => { if (name === 'custom') s.charLevel = 'custom'; else { delete s.charLevel; for (const [k, v] of Object.entries(CHAR_LEVELS[name])) pathSet(s, CHAR_KEYS[k], v); } saveSettings(); render(); };
        const tog = (label, k, note) => toggle(label, () => charGet(s, k), v => { pathSet(s, CHAR_KEYS[k], v); s.charLevel = 'custom'; render(); }, note);
        const c = charsOf(), g = gatesOf();
        const LV = [['none', 'None', 'Nothing about the people is kept or asked for. No tokens.'],
            ['light', 'Light', 'Who is here, how they stand with you, and the phase on their card. The fewest tokens.'],
            ['standard', 'Standard', 'Adds their thoughts, their feelings toward you, what they are doing, and profiles for people without a card.'],
            ['full', 'Full', 'Adds feelings between the others, who knows what, and your party\u2019s masks and needs. The most tokens.'],
            ['custom', 'Custom', 'Your own mix: set each switch below. Changing a switch picks this by itself.']];
        return section('s-characters', 'Characters', state.open, level === 'custom' ? 'custom' : level,
            h('p', { class: 'rpgc-note' }, 'Everything the extension keeps about the people of the story, in one place. Some of it is read from their character card at no cost. The rest the story reports as it goes. Pick a level, or set each switch yourself.'),
            h('div', { class: 'rpgc-levels', role: 'group', 'aria-label': 'Tracking level' }, LV.map(([k, name, text]) => h('button', { class: 'rpgc-level' + (level === k ? ' on' : ''), 'aria-pressed': level === k ? 'true' : 'false', onclick: () => setLevel(k) }, h('b', null, (level === k ? '\u2713 ' : '') + name), h('span', null, text)))),
            level === 'custom' ? h('p', { class: 'rpgc-note' }, 'Custom: your own mix of switches. Pick a level above to go back to one.') : null,
            h('h4', null, 'From the story'),
            tog('Who is in the scene', 'present', 'Present characters, with how they look and act right now.'),
            tog('Their thoughts', 'thoughts', 'One line of what is on their mind.'),
            tog('Standing and bond', 'relations', 'How close each person is to you, and what kind of bond it is.'),
            tog('Feelings inside and toward you', 'minds', 'Minds, from FrankenSIM: mood, mask, and twelve feelings toward you.'),
            selectRow('Feelings between the others', charGet(s, 'pairs'), [['all', 'Yes, between the people present'], ['you', 'No, only toward you']], v => { pathSet(s, CHAR_KEYS.pairs, v); saveSettings(); render(); }),
            tog('What they are doing', 'agendas', 'Where each person is, what they do, and until when.'),
            tog('Who knows what', 'knowledge', 'What each person found out, and how.'),
            tog('Profiles for people without a card', 'profiles', 'A short, lasting note on looks, voice and manner, written once by the story and kept, so a shopkeeper stays the same shopkeeper.'),
            h('h4', null, 'From the character card'),
            tog('Gates: the phase on their card', 'gates', 'Which phase of their gated progression block each person is in.'),
            h('p', { class: 'rpgc-note' }, c ? `Read in this chat: ${c.cards} character card${c.cards === 1 ? '' : 's'}${g ? `, ${g.cards} with a gated block` : ''}, and ${c.profiles} profile${c.profiles === 1 ? '' : 's'} written by the story.` : 'No character card or profile in this chat yet. Cards are read from the lorebooks when the chat opens or after the first reply.'),
            h('h4', null, 'Your party'),
            tog('Masks and tells', 'partyMask', 'The band and facade a party member\u2019s card names, and their tell.'),
            tog('Needs', 'partyNeeds', 'Hunger, fatigue, pain and stress.'),
            toggle('Their bodies', () => pathGet(s, 'hmsSystems.party.trackBody') !== false, v => { pathSet(s, 'hmsSystems.party.trackBody', v); }, 'Wounds and lost limbs on a body chart (male or female), like yours. The story reports them only when they change.'),
            h('h4', null, 'Statuses'),
            toggle('Statuses: asleep, out cold, dead, tied up, missing\u2026', () => pathGet(s, 'hmsSystems.statuses.enabled') !== false, v => { pathSet(s, 'hmsSystems.statuses.enabled', v); }, 'One badge on the person\u2019s card. Nothing is sent while everyone is fine.'),
            toggle('Ask the model when one changes', () => pathGet(s, 'hmsSystems.statuses.ask') !== false, v => { pathSet(s, 'hmsSystems.statuses.ask', v); }, 'Off: only the HUD\u2019s own lines and what you set by hand.'),
            toggle('Tell the story', () => pathGet(s, 'hmsSystems.statuses.tell') !== false, v => { pathSet(s, 'hmsSystems.statuses.tell', v); }, 'One line per person who is not as usual, before each reply.'),
            toggle('Statuses change what they do', () => pathGet(s, 'hmsSystems.statuses.hooks') !== false, v => { pathSet(s, 'hmsSystems.statuses.hooks', v); }, 'Asleep or out cold: they learn nothing until they wake. Dead: their plans stop.'),
            h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn', disabled: !state.chatId ? true : null, onclick: () => send({ type: 'char_edit', chatId: state.chatId, op: 'reset' }) }, 'Undo my profile changes in this chat'),
                h('span', { class: 'rpgc-note' }, 'Fields you changed, profiles you forgot.')),
            h('p', { class: 'rpgc-note' }, 'The fine settings are in their own sections: Minds, Gates and HMS systems. The preset has its own dial for how characters are written: Character depth.'));
    }

    // Gates: where a character stands on their own card's gated progression block (Creation Kit).
    function gatesOf() { const g = state.hms && state.hms.gates; return g && g.on && Array.isArray(g.people) ? g : null; }
    // Cards write phase names in capitals; they read easier in the panel as words.
    const gateTitle = (t) => { const v = String(t || ''); return /\p{Ll}/u.test(v) ? v : v.toLowerCase().replace(/(^|[\s\-\u2014\u2013(\[\u201C"])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()); };
    const GATE_MARK = { done: '\u2713', now: '\u25CF', open: '\uD83D\uDD13', locked: '\uD83D\uDD12', closed: '\u2715' };
    const GATE_WORD = { done: 'lived', now: 'now', open: 'open: its trigger can fire', locked: 'locked', closed: 'closed by the other branch' };
    const gateWhen = (ago) => (ago === null || ago === undefined ? '' : ago === 0 ? 'this reply' : `${ago} repl${ago === 1 ? 'y' : 'ies'} ago`);
    function gateBlock(g) {
        if (!g) return null;
        const edit = (p) => send({ type: 'gate_edit', chatId: state.chatId, ...p });
        const cur = g.cur, block = gateTitle(g.block);
        // a phase the guard keeps to its number and state has no name (Q97-16)
        const phase = (p, name = p.name) => (name ? `Phase ${p.id} \u2014 ${gateTitle(name)}` : `Phase ${p.id}`);
        const top = [h('span', { class: 'gt', title: `Gated progression: ${block}` }, '\uD83D\uDDDD\uFE0F'),
            h('span', { class: 'rpgc-chip gnow', title: `${block}: the phase ${g.name.split(/\s+/)[0]} is in${cur.with ? `, with ${cur.with}` : ''}${cur.why ? ` \u2014 ${cur.why}` : ''}` }, cur.name ? `Phase ${cur.id} \u00B7 ${gateTitle(cur.name)}` : `Phase ${cur.id}`)];
        for (const nx of (g.next || []).slice(0, 2)) top.push(h('span', { class: 'rpgc-chip gopen', title: `Open: this gate can fire next${nx.kindText ? ` (${nx.kindText})` : ''}` }, `\uD83D\uDD13 ${nx.id} ${gateTitle(nx.name)}`));
        if (g.pending.length) top.push(h('span', { class: 'rpgc-chip hot', title: 'A reported move is waiting for your yes' }, `\u23F3 ${g.pending.length} waiting`));
        const side = (p) => /optional|always open/.test(p.kindText || '');
        const map = h('div', { class: 'rpgc-gatemap', role: 'img', 'aria-label': `${block}: phase ${cur.id} of ${g.phases[g.phases.length - 1].id}${cur.name ? `, ${gateTitle(cur.name)}` : ''}` },
            g.phases.map((p, i) => [i ? h('span', { class: 'arrow', 'aria-hidden': 'true' }, '\u203A') : null,
                h('span', { class: 'st ' + p.state + (side(p) ? ' side' : ''), title: `${phase(p)}: ${GATE_WORD[p.state] || p.state}${p.kindText ? ` (${p.kindText})` : ''}` }, p.id)]));
        const pend = g.pending.map(p => h('div', { class: 'rpgc-gatepend' },
            h('span', null, p.type === 'drop' ? `The story reported a fall back to Phase ${p.to}${p.toName ? ` (${gateTitle(p.toName)})` : ''}.` : `The story reported Phase ${p.to}${p.toName ? ` (${gateTitle(p.toName)})` : ''}.`, p.why ? h('i', null, ` \u201C${p.why}\u201D`) : null),
            h('span', { class: 'rpgc-note' }, `Not taken: ${p.reason}.`),
            h('div', { class: 'rpgc-row tight' },
                h('button', { class: 'rpgc-btn primary', 'aria-label': `Accept: ${g.name} to phase ${p.to}`, onclick: () => edit({ op: 'accept', ref: p.ref }) }, 'Accept'),
                h('button', { class: 'rpgc-btn', 'aria-label': `Dismiss: ${g.name} to phase ${p.to}`, onclick: () => edit({ op: 'dismiss', ref: p.ref }) }, 'Dismiss'))));
        const said = (p) => (p.state === 'done' || p.state === 'now'
            ? [p.state === 'now' ? 'now' : 'lived', p.id === '0' ? null : p.byYou ? 'set by you' : p.auto ? 'followed by itself' : null, gateWhen(p.ago) || null].filter(Boolean).join(' \u00B7 ')
            : GATE_WORD[p.state] || p.state);
        const road = h('ul', { class: 'rpgc-gateroad' }, g.phases.map(p => h('li', { class: p.state },
            h('span', { class: 'ph' }, h('span', { 'aria-hidden': 'true' }, GATE_MARK[p.state] || ''), h('b', null, phase(p)), p.kindText ? h('span', { class: 'rpgc-chip' }, p.kindText) : null, h('span', { class: 'rpgc-note' }, said(p))),
            p.trigger && p.id !== '0' ? h('span', { class: 'trig' }, h('span', { class: 'gt' }, 'Trigger '), p.trigger) : null,
            p.scope ? h('span', { class: 'trig' }, h('span', { class: 'gt' }, 'Scope '), p.scope) : null,
            p.state === 'locked' && p.needs ? h('span', { class: 'rpgc-note' }, `Needs Phase ${p.needs} first.`) : null,
            p.why || p.with ? h('span', { class: 'rpgc-note' }, [p.with ? `With ${p.with}` : null, p.why].filter(Boolean).join(': ')) : null)));
        const sel = h('select', { 'aria-label': `Set the phase ${g.name} is in` }, g.phases.filter(p => !/always open/.test(p.kindText || '')).map(p => h('option', { value: p.id }, phase(p))));
        sel.value = cur.id;
        const setRow = h('div', { class: 'rpgc-row tight' }, h('span', { class: 'rpgc-note' }, 'Wrong? Set it yourself:'), sel,
            h('button', { class: 'rpgc-btn', onclick: () => { if (sel.value !== cur.id) edit({ op: 'set', who: g.key, to: sel.value }); } }, 'Set'),
            h('button', { class: 'rpgc-btn', title: 'Take back what you set, accepted or dismissed for this person', onclick: () => edit({ op: 'reset', who: g.key }) }, 'Undo mine'));
        const log = (g.log || []).length ? h('ul', { class: 'rpgc-simlog' }, g.log.map(l => h('li', null, h('span', { class: 'when' }, gateWhen(l.ago)),
            l.type === 'drop' ? `fell back to Phase ${l.id}` : l.type === 'set' ? `set to Phase ${l.id} by you` : `Phase ${l.id}${l.auto ? ' followed by itself' : ' fired'}`, l.name ? ` (${gateTitle(l.name)})` : '', l.why ? `: ${l.why}` : ''))) : null;
        return h('div', { class: 'rpgc-gate' },
            h('div', { class: 'rpgc-chips' }, top), map, pend,
            simSubdet('gate-' + g.key, `${block}: the road on this card`, road, g.anchor ? h('p', { class: 'rpgc-note' }, 'The anchor: ', g.anchor) : null, log ? h('h5', null, 'What moved') : null, log, setRow,
                h('p', { class: 'rpgc-note' }, 'Read from the character\u2019s own card. The card owns every phase and trigger; this only keeps the place.')));
    }
    function gateCard(g) {
        return h('div', { class: 'rpgc-person neutral' },
            h('div', { class: 'head' }, avatarImg(g.name), h('span', { class: 'rpgc-headline' }, h('span', { class: 'name' }, g.name), h('span', { class: 'meta' }, g.present ? 'here' : ''))),
            gateBlock(g));
    }
    function renderGatesSettings() {
        const s = S();
        if (!s.hmsSystems) s.hmsSystems = {};
        const G = () => (s.hmsSystems.gates = isObj(s.hmsSystems.gates) ? s.hmsSystems.gates : {});
        const tog = (label, key, note) => toggle(label, () => G()[key] !== false, v => { G()[key] = v; }, note);
        const on = G().enabled !== false;
        const g = gatesOf();
        return section('s-gates', 'Gates (card progression)', state.open, on ? 'on' : 'off',
            h('p', { class: 'rpgc-note' }, 'For characters built with the Creation Kit: a card can carry one gated progression block ([THE \u2026] \u2014 gated progression), a road of phases each behind a trigger. The extension reads that block from the card, keeps which phase each character is in, and hands it back before every reply, so the story does not forget where someone stands or jump ahead. The card owns every phase and rule; nothing is added to it.'),
            tog('Gates: keep each character\u2019s phase', 'enabled', 'Shown on their card in People. The model only reports a gate when its trigger happened in the reply.'),
            selectRow('When the story reports a gate', G().confirm === 'ask' ? 'ask' : 'auto', [['auto', 'Move by itself when the card\u2019s order allows it'], ['ask', 'Always ask me first']], v => { G().confirm = v; saveSettings(); }),
            h('p', { class: 'rpgc-note' }, 'A move the card\u2019s order does not allow (a skipped phase, two gates in one reply, the closed side of a fork, a fall of several phases) always waits for your Accept or Dismiss.'),
            tog('Hand the positions back to the model', 'tell', 'Before each reply. Off saves tokens, but the story is not reminded where anyone stands.'),
            h('p', { class: 'rpgc-note' }, g && g.cards ? `Cards read in this chat (${g.cards}): ${g.people.map(p => `${p.name} \u2014 Phase ${p.cur.id}`).join(' \u00B7 ')}.` : 'No card with a gated block is in this chat\u2019s lorebooks yet. They are read when the chat opens or after the first reply.'),
            h('p', { class: 'rpgc-note' }, 'Cost: about 150 tokens of instructions while a gated character is around, and one line of state per such character. Nothing is asked in a scene without one.'),
            h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn', disabled: !state.chatId ? true : null, onclick: () => send({ type: 'gate_edit', chatId: state.chatId, op: 'reset' }) }, 'Undo my changes in this chat'),
                h('span', { class: 'rpgc-note' }, 'Phases you set by hand, reports you accepted or dismissed.')),
            h('p', { class: 'rpgc-note' }, 'A preset can place the positions itself with {{rpgc_gates}}; then the extension does not add its own message.'));
    }

    // Chekhov's gun (FrankenSIM): details the story planted that have not paid off yet.
    function renderChekhov() {
        const m = mindsOf();
        const c = m && m.chekhov;
        if (!c || ((sysCfg().minds || {}).chekhov === false)) return [];
        const planted = c.chamber.length || c.locked.length || c.fired.length || (c.byYou || []).length;
        if (!planted && !m.hidden) return [];
        const out = planted ? [h('h4', null, '🔫 Planted details')] : [];
        // a detail that was hidden from the player (Wave 4D): shown once it is revealed or has happened
        const wasHidden = (b) => (b.revealed ? h('span', { class: 'rpgc-chip', title: 'You looked at this one' }, 'was hidden') : null);
        const drop = (b) => h('button', { class: 'rpgc-mini', title: 'This does not fit: stop reminding the story of it', 'aria-label': `Drop: ${b.what}`, onclick: () => send({ type: 'sim_edit', chatId: state.chatId, op: 'drop', what: b.what }) }, '✕');
        const row = (b, cls, lead) => h('li', { class: cls },
            h('span', { class: 'mark' }, lead), h('span', { class: 'grow' }, b.what),
            b.status === 'live' ? drop(b) : null,
            h('span', { class: 'rpgc-chips' },
                h('span', { class: 'rpgc-chip', title: 'How much it matters, 1-3' }, '★'.repeat(b.w)),
                wasHidden(b),
                b.due ? h('span', { class: 'rpgc-chip' + (b.now ? ' warm' : ''), title: 'The story means it to happen by then' }, `by ${b.due}`) : null,
                b.locked ? h('span', { class: 'rpgc-chip', title: b.lock || '' }, '🔒 ', b.lockText) : b.ripe ? h('span', { class: 'rpgc-chip warm', title: 'Planted a while ago and free to pay off' }, 'ripe') : h('span', { class: 'rpgc-chip' }, `${b.age} repl${b.age === 1 ? 'y' : 'ies'}`)));
        if (c.chamber.length || c.locked.length) out.push(h('ul', { class: 'rpgc-list rpgc-chekhov' }, ...c.chamber.map(b => row(b, b.ripe ? 'ripe' : '', '▸')), ...c.locked.map(b => row(b, 'locked', '▸'))));
        if (c.fired.length) out.push(simSubdet('chekhov-fired', `Paid off (${c.fired.length})`, h('ul', { class: 'rpgc-list rpgc-chekhov' }, c.fired.map(b => h('li', { class: 'fired' }, h('span', { class: 'mark' }, '💥'), h('span', { class: 'grow' }, b.what), h('span', { class: 'rpgc-note' }, b.ago === 0 ? 'this reply' : `${b.ago} repl${b.ago === 1 ? 'y' : 'ies'} ago`), b.revealed ? h('span', { class: 'rpgc-chips' }, wasHidden(b)) : null)))));
        if ((c.byYou || []).length) out.push(simSubdet('chekhov-mine', `Taken out by you (${c.byYou.length})`, h('ul', { class: 'rpgc-list' }, c.byYou.map(t => h('li', null, h('span', { class: 'grow' }, t), h('button', { class: 'rpgc-btn', onclick: () => send({ type: 'sim_edit', chatId: state.chatId, op: 'undrop', what: t }) }, 'Put back'))))));
        // how many events are on their way unseen: a number and one button; no text of theirs is in the panel before Reveal
        if (m.hidden) {
            const n = m.hidden.n, asking = n > 0 && state.hiddenAsk === state.chatId;
            const ask = (chat) => { state.hiddenAsk = chat; render(); };
            out.push(h('h4', null, '🌒 Hidden from you'));
            if (!n) out.push(h('p', { class: 'rpgc-note' }, 'Nothing is hidden right now.'));
            else out.push(h('div', { class: 'rpgc-status rpgc-moved' },
                h('span', null, n === 1 ? 'Something is on its way that you do not know about.' : `${n} things are on their way that you do not know about.`),
                asking ? null : h('button', { class: 'rpgc-btn', onclick: () => ask(state.chatId) }, 'Reveal one')));
            if (asking) out.push(h('div', { class: 'rpgc-status warning rpgc-warnrow', role: 'alertdialog', 'aria-label': 'Reveal one hidden event?' },
                h('p', { class: 'head' }, 'Reveal one hidden event?'),
                h('p', { class: 'why' }, 'You will read what the story is keeping from you: the oldest one first. It cannot be hidden again. The story goes on as planned.'),
                h('div', { class: 'acts' },
                    h('button', { class: 'rpgc-btn primary', onclick: () => { send({ type: 'living_edit', chatId: state.chatId, part: 'hidden', op: 'reveal', n }); ask(null); } }, 'Reveal it'),
                    h('button', { class: 'rpgc-btn', onclick: () => ask(null) }, 'Keep it hidden'))));
        }
        out.push(h('p', { class: 'rpgc-note' }, 'Planted by the story, kept by the extension (Chekhov’s gun, from FrankenSIM). The story is reminded of them and decides itself when one pays off.'));
        return out;
    }

    function renderMindsSettings() {
        const s = S();
        if (!s.hmsSystems) s.hmsSystems = {};
        const M = () => (s.hmsSystems.minds = isObj(s.hmsSystems.minds) ? s.hmsSystems.minds : {});
        const tog = (label, key, note) => toggle(label, () => M()[key] !== false, v => { M()[key] = v; }, note);
        const num = (label, key, lo, hi, def, note) => h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, label),
            h('input', { type: 'number', min: String(lo), max: String(hi), value: String(M()[key] ?? def), 'aria-label': label, onchange: (e) => { M()[key] = Math.max(lo, Math.min(hi, parseInt(e.target.value) || def)); e.target.value = String(M()[key]); saveSettings(false); } }),
            note ? h('span', { class: 'rpgc-note' }, note) : null);
        const on = M().enabled !== false;
        return section('s-minds', 'Minds (from FrankenSIM)', state.open, on ? 'on' : 'off',
            h('p', { class: 'rpgc-note' }, 'What goes on inside the people of the story: how they feel, what they show, how they feel about you and each other, what they are doing, what they know, and the details the story planted. The model only reports what moved in a reply; the extension keeps the numbers, caps each step, lets unfed feelings fade, and hands the state back before the next reply. Your bot’s cards and HUD always come first.'),
            tog('Minds: feelings inside and toward others', 'enabled', 'TFDY (tenderness, fury, dread, yearning), how warm they show themselves, their mask, and twelve feelings toward you.'),
            selectRow('Feelings toward you', M().matrix === 'bars' ? 'bars' : 'aether', [['aether', 'Twelve feelings (FrankenSIM)'], ['bars', 'Classic bars (Affection, Trust…)']], v => { M().matrix = v; saveSettings(); }),
            selectRow('Also between the others', M().pairs === 'you' ? 'you' : 'all', [['all', 'Yes, between the people present'], ['you', 'No, only toward you']], v => { M().pairs = v; saveSettings(); }),
            num('Replies before an unfed feeling eases', 'decay', 2, 8, 3, 'One step back every this many replies.'),
            tog('Hand the state back to the model', 'tell', 'Before each reply. Off saves tokens, but the story forgets between replies.'),
            h('h4', null, 'More from FrankenSIM'),
            tog('Agendas: what everyone is doing', 'agendas', 'Here and elsewhere, until when. Nobody jumps between places.'),
            tog('Who knows what', 'knowledge', 'What each person found out, and how. Nobody knows what never reached them.'),
            tog('Chekhov’s gun: planted details', 'chekhov', 'Shown in the Quests card. The story decides when one pays off.'),
            tog('Building maps', 'buildings', 'The rooms the story drew, joined into whole buildings, floor by floor, in the Map card. Needs the room map (Positions) on.'),
            h('p', { class: 'rpgc-note' }, 'Cost: with everything on, about 1,000 tokens of instructions and 300–600 tokens of state per reply, plus what the model writes in its hidden block. Each switch saves some.'),
            h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn', disabled: !state.chatId ? true : null, onclick: () => send({ type: 'sim_edit', chatId: state.chatId, op: 'reset' }) }, 'Undo my corrections in this chat'),
                h('span', { class: 'rpgc-note' }, 'Facts you made someone forget, details you dropped.')),
            h('p', { class: 'rpgc-note credit' }, 'Ported from ', h('b', null, 'FrankenSIM 4 Mini'), ' by ', h('b', null, 'Wireless (Ryah)'), ', with permission. ', h('b', null, 'TFDY'), ' (Tenderness, Fury, Dread, Yearning) is by ', h('b', null, 'Pyropia'), '. Thank you both.'));
    }

    // Building maps (from FrankenSIM's atlas): the rooms the story drew, joined into whole buildings.
    function renderBuilding() {
        const own = state.hms && state.hms.buildings;
        const b = state.buildingView && state.buildingView.key && own && state.buildingView.key !== own.key ? state.buildingView : own;
        if (!b || !b.floors || !b.floors.length) return null;
        const fk = 'bfloor-' + b.key;
        let z = state[fk];
        if (!b.floors.some(f => f.z === z)) z = (b.floors.find(f => f.here) || b.floors.find(f => f.z === 0) || b.floors[0]).z;
        const f = b.floors.find(x => x.z === z);
        const out = [];
        out.push(h('div', { class: 'rpgc-row tight' }, h('b', null, b.name), b.here ? h('span', { class: 'rpgc-chip here' }, 'you are here') : null,
            b !== own && own ? h('button', { class: 'rpgc-mini', onclick: () => { state.buildingView = null; render(); } }, 'Back to where you are') : null));
        if (b.floors.length > 1) out.push(h('div', { class: 'rpgc-row rpgc-filters', role: 'group', 'aria-label': 'Floor' }, b.floors.map(x => h('button', { class: 'rpgc-btn' + (x.z === z ? ' primary' : ''), 'aria-pressed': x.z === z ? 'true' : 'false', onclick: () => { state[fk] = x.z; render(); } }, `${x.here ? '📍 ' : ''}${x.label}`))));
        out.push(mapBox(f.svg, b.vars, `${b.name}, ${f.label}`));
        if (f.people.length) out.push(h('div', { class: 'rpgc-chips', style: 'justify-content:center;margin-top:4px' }, f.people.map(q => h('span', { class: 'rpgc-chip' }, `${q.name === 'You' ? '📍 You' : q.name} · ${q.room}`))));
        const loose = f.rooms.filter(r => !r.joined);
        if (loose.length) out.push(h('p', { class: 'rpgc-note' }, `Not joined yet (no door leads there so far): ${loose.map(r => r.name).join(', ')}.`));
        if (b.others && b.others.length) out.push(h('div', { class: 'rpgc-row rpgc-suggest' }, h('span', { class: 'rpgc-note' }, 'Other buildings:'),
            b.others.map(o => h('button', { class: 'rpgc-btn', onclick: () => send({ type: 'building_get', chatId: state.chatId, key: o.key }) }, `${o.name} (${o.rooms})`))));
        out.push(h('p', { class: 'rpgc-note' }, 'Joined from the rooms the story drew, by their doors — no tokens spent (building maps, from FrankenSIM’s atlas). Someone not in the room with you shows by their agenda.'));
        return out;
    }

    // ─────────── Phone ───────────

    function renderPhone() {
        const p = (state.hms && state.hms.comms) || (state.extras && state.extras.comms) || null;
        const c = (sysCfg().comms) || {};
        if (!p || c.enabled === false) return null;
        const out = [];
        out.push(h('div', { class: 'rpgc-phone-head' },
            h('span', null, p.device ? `${p.icon || '\uD83D\uDCF1'} ${p.device.name}${p.device.from === 'you' || p.device.from === 'chat' ? ' (set by you)' : p.device.from === 'inventory' ? ' (in your inventory)' : p.device.from === 'standard' ? ' (standard issue)' : ''}` : 'No device'),
            p.balance ? h('span', { class: 'bal' }, `${p.balance.label}: ${p.balance.value}`) : null));
        // your own device for this chat: for a story that gave you one the HUD never prints
        const devIn = h('input', { type: 'text', placeholder: p.kind === 'mirror' ? 'Conversation mirror' : p.kind === 'spell' ? 'Message spell' : 'Phone', 'aria-label': 'Your device', maxlength: '40' });
        const setDev = () => { const v = devIn.value.trim(); if (v) send({ type: 'comms', chatId: state.chatId, op: 'set_device', name: v }); };
        devIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') setDev(); });
        if (!p.device) {
            out.push(h('p', { class: 'rpgc-note' }, 'You have nothing to reach anyone with. When the story gives you a phone, a paired mirror or the like \u2014 and it shows on your HUD \u2014 this wakes up. If the story already gave you one, name it here:'));
            out.push(h('div', { class: 'rpgc-row' }, devIn, h('button', { class: 'rpgc-btn primary', onclick: setDev }, 'I have this')));
            return section('phone', p.title || 'Phone', state.open, null, ...out);
        }
        const devSet = h('details', { class: 'rpgc-subdet' }, h('summary', null, p.device.from === 'chat' ? 'Your device (set by you)' : 'Use another device'),
            h('p', { class: 'rpgc-note' }, 'For this chat only. The story still decides whether a message gets through.'),
            h('div', { class: 'rpgc-row' }, devIn, h('button', { class: 'rpgc-btn', onclick: setDev }, 'Set'),
                p.device.from === 'chat' ? h('button', { class: 'rpgc-btn', onclick: () => send({ type: 'comms', chatId: state.chatId, op: 'clear_device' }) }, 'Clear') : null));
        if (p.device.from === 'chat') devIn.value = p.device.name;
        const open = state.phoneWith;
        const th = open ? p.threads.find(t => t.name.toLowerCase() === open.toLowerCase()) : null;
        if (open) {
            const contact = p.contacts.find(x => x.name.toLowerCase() === open.toLowerCase());
            out.push(h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn', onclick: () => { state.phoneWith = null; render(); } }, '\u2190 Contacts'), h('strong', null, open), contact && contact.how ? h('span', { class: 'rpgc-note' }, contact.how) : null));
            out.push(h('div', { class: 'rpgc-thread', role: 'log' }, th && th.items.length ? th.items.map(it => h('div', { class: 'msg ' + it.dir + ' ' + it.kind },
                it.kind === 'call' ? `\uD83D\uDCDE ${it.dir === 'out' ? 'You called' : 'Call'}${it.text ? ': ' + it.text : ''}` : it.kind === 'pay' ? `\uD83D\uDCB8 You sent ${it.text}` : it.text)) : h('p', { class: 'rpgc-note' }, 'No messages yet.')));
            const input = h('input', { type: 'text', placeholder: `Message ${open}\u2026`, 'aria-label': `Message to ${open}` });
            const sendText = () => { const v = input.value.trim(); if (!v) return; input.value = ''; send({ type: 'comms', chatId: state.chatId, op: 'text', to: open, text: v }); };
            input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendText(); } });
            const callLabel = { phone: '\uD83D\uDCDE Call', mirror: '\uD83E\uDE9E Speak', spell: '\u2728 Message', radio: '\uD83D\uDCE1 Hail' }[p.kind] || '\uD83D\uDCDE Call';
            const callBtn = h('button', { class: 'rpgc-btn' + (p.canText ? '' : ' primary'), title: `Reach ${open}`, onclick: () => { const v = p.canText ? '' : input.value.trim(); input.value = ''; send({ type: 'comms', chatId: state.chatId, op: 'call', to: open, text: v }); } }, callLabel);
            if (!p.canText) input.placeholder = `What you say to ${open}\u2026 (optional)`;
            out.push(h('div', { class: 'rpgc-row' }, input, p.canText ? h('button', { class: 'rpgc-btn primary', onclick: sendText }, 'Send') : null, callBtn));
            if (p.balance && p.canPay) {
                const amt = h('input', { type: 'text', placeholder: 'Amount', 'aria-label': 'Amount to send', style: 'width:90px' });
                out.push(h('div', { class: 'rpgc-row' }, amt, h('button', { class: 'rpgc-btn', onclick: () => { const v = amt.value.trim(); if (v) send({ type: 'comms', chatId: state.chatId, op: 'pay', to: open, amount: v }); } }, `Send ${p.balance.label}`)));
            }
            out.push(h('p', { class: 'rpgc-note' }, 'Everything you send goes into the story as your turn. Whether it reaches them, and what they do, is the story\u2019s call.'));
            return section('phone', p.title || 'Phone', state.open, open, ...out);
        }
        const unknown = p.threads.filter(t => !t.known && t.items.some(i => i.dir === 'in'));
        if (!p.contacts.length) out.push(h('p', { class: 'rpgc-note' }, p.kind === 'spell' ? 'A Message reaches someone you know. Everyone you meet appears here.' : p.kind === 'mirror' ? 'A conversation mirror reaches only its paired twin. When the story hands you one, it appears here.' : 'No contacts yet. You get them in the story \u2014 swap numbers, get added to a group chat \u2014 and they appear here.'));
        out.push(h('ul', { class: 'rpgc-list rpgc-contacts' }, p.contacts.map(ct => {
            const t = p.threads.find(x => x.name.toLowerCase() === ct.name.toLowerCase());
            const last = t && t.items.length ? t.items[t.items.length - 1] : null;
            return h('li', null,
                h('button', { class: 'rpgc-linkbtn grow', onclick: () => { state.phoneWith = ct.name; render(); } }, h('b', null, ct.name), last ? h('span', { class: 'prev' }, ` ${last.dir === 'in' ? '' : 'You: '}${String(last.text || last.kind)}`) : null),
                ct.from === 'you' ? h('span', { class: 'rpgc-chip', title: 'Added by you, not by the story' }, 'yours') : ct.from === 'met' ? h('span', { class: 'rpgc-chip', title: 'Someone you have met' }, 'met') : ct.from === 'inbox' ? h('span', { class: 'rpgc-chip', title: 'They messaged you, so you can answer' }, ct.how === 'group chat' ? 'group' : 'messaged you') : null,
                ct.from === 'you' ? h('button', { class: 'rpgc-mini', 'aria-label': `Remove ${ct.name}`, onclick: () => send({ type: 'comms', chatId: state.chatId, op: 'remove_contact', name: ct.name }) }, '\u2715') : null);
        })));
        if (unknown.length) out.push(h('p', { class: 'rpgc-note' }, `Messages from people not in your contacts: ${unknown.map(t => t.name).join(', ')}.`));
        if (p.notices && p.notices.length) out.push(h('div', { class: 'rpgc-set' }, h('h4', null, '\uD83D\uDD14 Notices'),
            h('ul', { class: 'rpgc-list' }, p.notices.slice(0, 5).map(n => h('li', { style: 'display:block' }, h('b', null, n.from), ` \u2014 ${n.text}`)))));
        const nameIn = h('input', { type: 'text', placeholder: 'Name', 'aria-label': 'Contact name' });
        out.push(h('details', { class: 'rpgc-subdet' }, h('summary', null, 'Add a contact by hand'),
            h('p', { class: 'rpgc-note' }, 'Only for a number the story really gave you and the tracker missed.'),
            h('div', { class: 'rpgc-row' }, nameIn, h('button', { class: 'rpgc-btn', onclick: () => { const v = nameIn.value.trim(); if (v) send({ type: 'comms', chatId: state.chatId, op: 'add_contact', name: v }); } }, 'Add'))));
        out.push(devSet);
        return section('phone', p.title || 'Phone', state.open, p.contacts.length ? String(p.contacts.length) : null, ...out);
    }

