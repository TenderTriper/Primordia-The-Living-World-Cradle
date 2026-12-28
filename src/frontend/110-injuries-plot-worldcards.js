    // ─────────── Injuries, on the Re:Zero HUD's injury law, for HUDs that do not keep wounds ───────────
    // FT-4: the add-a-wound row; the Body card has it too, and the Injuries card is hidden while that card is on.
    // MOB-16: both inputs say how long they may be, before you type.
    function injAddRow(iv) {
        const wMax = 40, tMax = Number.isFinite(iv && iv.max) ? iv.max : 80;
        const where = h('input', { type: 'text', placeholder: 'Where', 'aria-label': 'Where the injury is', size: '10', maxlength: String(wMax) });
        const what = h('input', { type: 'text', placeholder: 'What happened', 'aria-label': 'The injury', maxlength: String(tMax) });
        const kind = h('select', { 'aria-label': 'What kind' }, ...['wound', 'fracture', 'sprain', 'burn', 'internal', 'other'].map(k => h('option', { value: k }, k)));
        const sev = h('select', { 'aria-label': 'How bad' }, ...['minor', 'moderate', 'severe', 'critical'].map(k => h('option', { value: k }, k)));
        const add = () => { if (!what.value.trim()) return; send({ type: 'injury', chatId: state.chatId, op: 'add', where: where.value, what: what.value, kind: kind.value, severity: sev.value }); where.value = ''; what.value = ''; };
        what.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
        return [h('div', { class: 'rpgc-add' }, where, what, kind, sev, h('button', { class: 'rpgc-btn', onclick: add }, 'Add')),
            h('p', { class: 'rpgc-note' }, `\u201CWhere\u201D takes up to ${wMax} characters and \u201CWhat happened\u201D up to ${tMax}. The limit is under Settings \u2192 HMS systems \u2192 Injuries.`)];
    }
    function renderInjuries() {
        const iv = state.injuries;
        if (!iv || !iv.on || iv.hudOwns) return null;          // a HUD with its own wounds: the Body card shows them
        if (state.hms && state.hms.health && (sysCfg().health || {}).enabled !== false) return null;   // the Body card keeps the wounds, and has the add row
        const STATUS = { raw: ['Raw', 'hot'], treated: ['Treated', 'warm'], permanent: ['\uD83D\uDD12 Permanent', 'perm'], scar: ['Scar', ''] };
        const out = [];
        if (iv.list.length) out.push(h('div', { class: 'rpgc-injuries' }, iv.list.map(x => {
            const [label, cls] = STATUS[x.status] || STATUS.raw;
            const d = Number.isFinite(x.inStatus) ? x.inStatus : null;
            return h('div', { class: `rpgc-injury ${x.severity} ${x.status}` },
                h('div', { class: 'rpgc-wrow' },
                    h('span', { class: 'rpgc-chip ' + cls }, label),
                    x.where ? h('b', null, x.where) : null,
                    h('span', null, x.what),
                    h('span', { class: 'rpgc-chip' }, `${x.severity}${x.kind && x.kind !== 'wound' && x.kind !== 'other' ? ' ' + x.kind : ''}`),
                    d !== null ? h('span', { class: 'rpgc-note' }, `${label.replace(/^\S+ /, '')} for ${fmtSpan(d) || 'moments'}`) : null),
                x.status === 'treated' && x.window ? h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, 'Healing'), levelBar(x.progress || 0, x.progress >= 100 ? 'ok' : 'low'),
                    h('span', { class: 'val' }, `${x.window[0]}\u2013${x.window[1]} days`)) : null,
                x.warn ? h('p', { class: 'rpgc-status warning', role: 'status' }, x.warn) : null,
                x.note ? h('p', { class: 'rpgc-note' }, x.note) : null,
                h('div', { class: 'rpgc-row' },
                    x.status === 'raw' ? h('button', { class: 'rpgc-mini', title: 'Bandaged, splinted, stitched: basic field care', onclick: () => send({ type: 'injury', chatId: state.chatId, op: 'treat', key: x.key }) }, 'Treated') : null,
                    x.status === 'treated' ? h('button', { class: 'rpgc-mini', title: 'Torn open again: back to raw', onclick: () => send({ type: 'injury', chatId: state.chatId, op: 'treat', key: x.key }) }, 'Back to raw') : null,
                    x.status === 'raw' || x.status === 'treated' ? h('button', { class: 'rpgc-mini', title: 'Healed: take it off the list', onclick: () => send({ type: 'injury', chatId: state.chatId, op: 'heal', key: x.key }) }, 'Healed') : null,
                    (x.status === 'raw' || x.status === 'treated') && x.severity !== 'minor' ? h('button', { class: 'rpgc-mini', title: 'Healed, but it left a mark: cosmetic, no penalty', onclick: () => send({ type: 'injury', chatId: state.chatId, op: 'heal', key: x.key, scar: true }) }, 'Healed with a scar') : null,
                    x.status === 'raw' || x.status === 'treated' ? h('button', { class: 'rpgc-mini', title: 'Lost for good: time will not heal it', onclick: () => send({ type: 'injury', chatId: state.chatId, op: 'permanent', key: x.key }) }, 'Permanent') : null,
                    x.status === 'scar' || x.status === 'permanent' ? h('button', { class: 'rpgc-mini', title: 'Take it off the list (a healer undid it)', onclick: () => send({ type: 'injury', chatId: state.chatId, op: 'heal', key: x.key }) }, 'Remove') : null));
        })));
        else out.push(h('p', { class: 'rpgc-note' }, 'Unhurt. When you are injured, the story reports it here.'));
        out.push(...injAddRow(iv));
        out.push(h('p', { class: 'rpgc-note' }, 'How wounds work here: raw until tended, treated is not healed, each kind and severity heals in its own time, a break left unset 3\u20134 days heals crooked for good, and a healed wound may leave a scar. ',
            iv.tell ? 'The story is told these with every message.' : 'Only you see these \u2014 switch on \u201CTell the story about them\u201D under HMS systems \u2192 Injuries to send them.'));
        const worst = iv.list.some(x => x.status === 'raw' && (x.severity === 'critical' || x.warn)) ? 'raw' : iv.list.length ? String(iv.list.filter(x => x.status !== 'scar').length || iv.list.length) : null;
        return section('injuries', 'Injuries', state.open, worst, ...out);
    }

    // ─────────── the plot and your objectives, on top of the quests ───────────
    function renderPlotObjectives() {
        const pv = state.plotView;
        if (!pv) return [];
        const out = [];
        const STATE_LABEL = { open: 'open', advanced: 'moved', resolved: 'resolved' };
        if (pv.on.plot && (pv.now || pv.threads.length || pv.resolved.length)) {
            out.push(h('div', { class: 'rpgc-set rpgc-plot' }, h('h4', null, 'The plot'),
                pv.now ? h('p', { class: 'rpgc-plotnow' }, pv.now) : null,
                pv.threads.length ? h('ul', { class: 'rpgc-threads' }, pv.threads.map(t => h('li', { class: t.state },
                    h('span', { class: 'rpgc-chip ' + (t.state === 'advanced' ? 'ok' : t.state === 'resolved' ? '' : 'hot') }, STATE_LABEL[t.state] || t.state), ' ', h('b', null, t.name), t.note ? h('span', { class: 'rpgc-note' }, ` \u2014 ${t.note}`) : null))) : null,
                pv.resolved.length ? (() => {
                    const d = h('details', { class: 'rpgc-spells' }, h('summary', null, `Resolved (${pv.resolved.length})`), h('ul', { class: 'rpgc-threads' }, pv.resolved.map(t => h('li', { class: 'resolved' }, h('b', null, t.name), t.note ? h('span', { class: 'rpgc-note' }, ` \u2014 ${t.note}`) : null))));
                    d.open = !!state.open['plot-resolved']; d.dataset.openKey = 'plot-resolved'; d.addEventListener('toggle', () => { state.open['plot-resolved'] = d.open; }); return d;
                })() : null));
        }
        if (pv.on.objectives) {
            const ICON = { active: '\u25B8', done: '\u2713', failed: '\u2717' };
            const input = h('input', { type: 'text', placeholder: 'Your own objective', 'aria-label': 'Add an objective of your own' });
            const add = () => { const v = input.value.trim(); if (!v) return; input.value = ''; send({ type: 'objective_mine', chatId: state.chatId, op: 'add', text: v }); };
            input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
            out.push(h('div', { class: 'rpgc-set rpgc-objectives' }, h('h4', null, 'Objectives'),
                pv.objectives.length ? h('ul', { class: 'rpgc-checklist' }, pv.objectives.map(o => h('li', { class: o.state === 'done' ? 'met' : o.state === 'active' ? 'active' : 'failed' },
                    h('span', { 'aria-hidden': 'true' }, ICON[o.state] || '\u25B8'), ` ${o.text}`, o.quest ? h('span', { class: 'rpgc-chip' }, o.quest) : null))) : null,
                pv.mine.length ? h('ul', { class: 'rpgc-checklist mine' }, pv.mine.map(o => h('li', { class: o.done ? 'met' : '' },
                    (() => { const cb = h('input', { type: 'checkbox', 'aria-label': `Done: ${o.text}` }); cb.checked = !!o.done; cb.addEventListener('change', () => send({ type: 'objective_mine', chatId: state.chatId, op: 'toggle', id: o.id })); return cb; })(),
                    ` ${o.text} `, h('button', { class: 'rpgc-mini', 'aria-label': `Remove: ${o.text}`, onclick: () => send({ type: 'objective_mine', chatId: state.chatId, op: 'remove', id: o.id }) }, '\u2715')))) : null,
                !pv.objectives.length && !pv.mine.length ? h('p', { class: 'rpgc-note' }, 'What you are trying to do right now shows here as the story sets it. Your own go below, just for you.') : null,
                h('div', { class: 'rpgc-add' }, input, h('button', { class: 'rpgc-btn', onclick: add }, 'Add'))));
        }
        return out;
    }

    // ─────────── a card of its own for each of the four worlds ───────────

    const ladderBar = (step, total) => {
        const wrap = h('span', { class: 'rpgc-ladder', role: 'img', 'aria-label': `step ${step + 1} of ${total}` });
        for (let i = 0; i < total; i++) wrap.appendChild(h('i', { class: i <= step ? 'on' : '' }));
        return wrap;
    };
    const fmtLeft = (m) => {
        if (m === null || m === undefined) return null;
        if (m < 0) return `${fmtSpan(-m) || 'moments'} past`;
        return `${fmtSpan(m) || 'under a minute'} left`;
    };
    const loreNote = (text) => text ? h('p', { class: 'rpgc-note rpgc-wlore' }, text) : null;
    const wDetails = (key, summary, ...body) => {
        const det = h('details', { class: 'rpgc-spells' }, h('summary', null, summary), ...body);
        det.open = !!state.open[key];
        det.dataset.openKey = key; det.addEventListener('toggle', () => { state.open[key] = det.open; });
        return det;
    };
    // A school or style on its rank ladder; open it to see what each rank you hold lets you use.
    const rankedList = (title, list, keyPrefix, noun) => h('div', { class: 'rpgc-set' }, h('h4', null, title),
        ...list.map(m => {
            const row = h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, m.name), m.step !== null ? ladderBar(m.step, 7) : null, h('span', { class: 'val' }, m.rank));
            if (!m.spells || !m.spells.length) return row;
            return wDetails(keyPrefix + m.name, row,
                ...m.spells.map(r => h('p', { class: 'rpgc-note' }, h('b', null, `${r.rank}: `), r.spells.join(' \u00B7 '))),
                m.nextRank ? h('p', { class: 'rpgc-note next' }, h('b', null, `Next \u2014 ${m.nextRank.rank}: `), m.nextRank.spells.join(' \u00B7 ')) : null);
        }),
        list.some(m => m.spells && m.spells.length) ? h('p', { class: 'rpgc-note' }, `Open one to see the ${noun} you have, from your own index.`) : null);
    const stageLadder = (label, s) => {
        if (!s) return null;
        const n = s.stages.length || 5;
        const cur = s.stages.find(x => x.stage === s.stage);
        const next = s.stages.find(x => x.stage === (s.stage || 0) + 1);
        return h('div', { class: 'rpgc-set' },
            h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, label), s.stage ? ladderBar(s.stage - 1, n) : null, h('b', null, `${s.pct}%`), h('span', null, cur ? `Stage ${cur.stage}: ${cur.name}` : s.text)),
            cur && cur.note ? h('p', { class: 'rpgc-note' }, cur.note) : null,
            next ? h('p', { class: 'rpgc-note next' }, `Next \u2014 Stage ${next.stage}: ${next.name} (${next.lo === next.hi ? `${next.lo}%` : `${Math.min(next.lo, next.hi)}\u2013${Math.max(next.lo, next.hi)}%`})`) : null);
    };
    const wRow = (label, ...value) => h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, label), h('span', { class: 'val' }, ...value));

    function renderWorldCard() {
        const w = state.world;
        if (!w || !w.id || S()?.worldCard === false) return null;
        const out = [];
        if (w.id === 'rezero') {
            if (w.deaths !== null || w.savePoint || w.scent) out.push(h('div', { class: 'rpgc-wgrid' },
                w.deaths !== null ? h('div', { class: 'rpgc-wstat' }, h('b', null, String(w.deaths)), h('span', null, 'deaths')) : null,
                w.scent ? h('div', { class: 'rpgc-wstat' }, h('b', null, w.scent), h('span', null, 'witch\u2019s scent')) : null,
                w.loops.current ? h('div', { class: 'rpgc-wstat' }, h('b', null, String(w.loops.current)), h('span', null, 'current loop')) : null));
            if (w.savePoint) out.push(wRow('Save point', w.savePoint));
            if (!w.loops.tracking && w.deaths !== null) out.push(h('p', { class: 'rpgc-note' }, 'Switch on Loops under Settings \u2192 Chapters and every life is kept: how it ended, and what you uncovered.'));
            if (w.loops.ended.length) out.push(h('div', { class: 'rpgc-set' }, h('h4', null, 'How each life ended'),
                h('ol', { class: 'rpgc-wlist', reversed: true }, w.loops.ended.map(l => h('li', null, h('b', null, `Loop ${l.no || '?'}`), ` \u2014 ${l.ended || l.title}`)))));
            if (w.loops.known) out.push(h('p', { class: 'rpgc-note' }, `You carry ${w.loops.known} thing${w.loops.known === 1 ? '' : 's'} from earlier loops \u2014 see Chapters.`));
            const mgp = state.hms && state.hms.magic, powersElsewhere = (sysCfg().magic || {}).enabled !== false && mgp && mgp.powers;
            if (powersElsewhere && (w.authorities.length || w.protections.length || (w.curses || []).length)) out.push(h('p', { class: 'rpgc-note' }, `Authorities, Divine Protections and curses, with what the lorebook says: in the Magic card (${[...w.authorities.map(a => a.name), ...w.protections.map(p => p.name), ...(w.curses || []).map(c => c.name)].join(', ')}).`));
            if (!powersElsewhere) for (const a of w.authorities) out.push(h('div', { class: 'rpgc-wability' },
                h('div', { class: 'rpgc-wrow' }, h('span', { class: 'rpgc-chip kind' }, 'Authority'), h('b', null, a.name), h('span', { class: 'rpgc-chip ' + (/awakened/i.test(a.state) ? 'ok' : 'hot') }, a.state), a.power ? h('span', { class: 'rpgc-note' }, a.power) : null),
                loreNote(a.lore)));
            if (!powersElsewhere) for (const p of w.protections) out.push(h('div', { class: 'rpgc-wability' }, h('div', { class: 'rpgc-wrow' }, h('span', { class: 'rpgc-chip kind' }, 'Divine Protection'), h('b', null, p.name)), loreNote(p.lore)));
            const mg = state.hms && state.hms.magic, magicOn = (sysCfg().magic || {}).enabled !== false;
            const spiritsElsewhere = magicOn && mg && mg.spirits;
            if (spiritsElsewhere && (w.contracts.length || w.affinity)) out.push(h('p', { class: 'rpgc-note' }, `Spirit contracts and affinity: in the Magic card${w.contracts.length ? ` (${w.contracts.map(c => c.name).join(', ')})` : ''}.`));
            if (w.contracts.length && !spiritsElsewhere) out.push(h('div', { class: 'rpgc-set' }, h('h4', null, 'Spirit contracts'),
                ...w.contracts.map(c => h('div', { class: 'rpgc-wability' },
                    h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, c.name), c.step >= 0 ? ladderBar(c.step, 5) : null, h('span', { class: 'val' }, c.rank)),
                    c.means ? loreNote(c.means) : null))));
            if (w.affinity && !spiritsElsewhere) out.push(wRow('Spirit affinity', h('b', null, w.affinity)));
            if (w.magic) out.push(h('div', { class: 'rpgc-set' }, h('h4', null, 'Magic'),
                wRow('Element', ...w.magic.elements.map(e => h('span', { class: 'rpgc-chip' }, e))),
                h('div', { class: 'rpgc-wability' }, wRow('Gate', h('b', null, w.magic.gate)), loreNote(w.magic.gateMeans)),
                h('div', { class: 'rpgc-wability' }, wRow('Pool', h('b', null, w.magic.pool)), loreNote(w.magic.poolMeans)),
                ...(magicOn && mg && mg.spells ? [] : w.magic.spells).map(sp => wDetails('rz-spells-' + sp.element, h('span', null, `${sp.element} spells`),
                    ...sp.series.map(se => h('p', { class: 'rpgc-note' }, h('b', null, `${se.name}: `), ...se.spells.map((x, i) => h('span', { title: x.text }, (i ? ' \u00B7 ' : '') + x.name))))))));
            out.push(stageLadder('Od Integrity', w.od));
            out.push(stageLadder('Corruption', w.corruption));
            if (!powersElsewhere) for (const cu of w.curses || []) out.push(h('div', { class: 'rpgc-wability' }, h('div', { class: 'rpgc-wrow' }, h('span', { class: 'rpgc-chip kind hot' }, 'Curse'), h('b', null, cu.name)), loreNote(cu.lore)));
            if (w.council.length) out.push(wRow('Mental Council', ...w.council.map(x => h('span', { class: 'rpgc-chip' }, x.sin ? `${x.name} \u00B7 ${x.sin}` : x.name))));
            if (w.arc0) {
                const pct = (w.arc0.year + 20) / 20 * 100;
                const bar = h('div', { class: 'rpgc-arc0', role: 'img', 'aria-label': `Year ${w.arc0.year} of the prequel, ${-w.arc0.year} years before Arc 1` },
                    ...w.arc0.marks.map(m => h('span', { class: 'mark', style: `left:${(m.year + 20) / 20 * 100}%`, title: `Year ${m.year}: ${m.text}` })),
                    h('i', { style: `left:${pct}%` }));
                out.push(h('div', { class: 'rpgc-set' }, h('h4', null, w.arc0.part ? `Arc 0 \u2014 Part ${w.arc0.part}${w.arc0.partName ? `: ${w.arc0.partName}` : ''}` : 'Arc 0 \u2014 the prequel years'),
                    bar, h('div', { class: 'rpgc-wrow' }, h('span', null, 'Year \u221220'), h('b', { style: 'margin:0 auto' }, `Year ${w.arc0.year} \u00B7 ${w.arc0.year === 0 ? 'the eve of Arc 1' : `${-w.arc0.year} year${w.arc0.year === -1 ? '' : 's'} before Arc 1`}`), h('span', null, 'Year 0')),
                    h('ul', { class: 'rpgc-wlist' }, w.arc0.marks.map(m => h('li', { class: m.year <= w.arc0.year ? 'past' : '' }, h('b', null, `Year ${m.year}`), ` \u2014 ${m.text}`)))));
            }
            if (w.theater) out.push(h('div', { class: 'rpgc-set rpgc-theater' }, h('h4', null, 'The Theater of Despair'),
                w.theater.reel ? wRow('Now playing', h('b', null, w.theater.season ? `Season ${w.theater.season}, episode ${w.theater.episode}${w.theater.cut ? ` (${w.theater.cut})` : ''}` : w.theater.reel)) : null,
                w.theater.scene ? wRow('Scene', w.theater.scene) : null,
                w.theater.star ? wRow('Screen star', w.theater.star) : null,
                w.theater.audience.length ? wRow('Audience', w.theater.audience.join(', ')) : null,
                w.theater.memory ? wRow('Memory', w.theater.memory) : null));
        } else if (w.id === 'overlord') {
            if (w.overall !== null) out.push(h('div', { class: 'rpgc-wgrid' },
                h('div', { class: 'rpgc-wstat' }, h('b', null, `${w.overall}`), h('span', null, 'overall level')),
                w.racialSum ? h('div', { class: 'rpgc-wstat' }, h('b', null, String(w.racialSum)), h('span', null, 'racial')) : null,
                w.job !== null ? h('div', { class: 'rpgc-wstat' }, h('b', null, String(w.job)), h('span', null, 'job')) : null));
            if (w.overall !== null) out.push(levelBar(Math.min(100, w.overall), 'ok'));
            if (w.levelsAddUp === false) out.push(h('p', { class: 'rpgc-status warning' }, `The HUD's levels do not add up: racial ${w.racialSum} + job ${w.job} is not ${w.overall}.`));
            if (w.checks && w.checks.length) out.push(h('div', { class: 'rpgc-status warning', role: 'status' }, h('b', null, 'Framework check'),
                h('ul', { class: 'rpgc-wlist' }, w.checks.map(c => h('li', null, c)))));
            if (w.race) out.push(wRow('Race', h('b', null, w.race), w.category ? h('span', { class: 'rpgc-chip' }, w.category) : null, w.origin ? h('span', { class: 'rpgc-note' }, w.origin) : null));
            if (w.racial.length) out.push(wRow('Racial', w.racial.map(t => `${t.name} ${t.lv}`).join(' \u2192 ')));
            if (w.classes.length) out.push(h('div', { class: 'rpgc-set' }, h('h4', null, 'Job classes'),
                ...w.classes.map(t => h('div', { class: 'rpgc-wrow' + (t.info && t.info.legendary ? ' legendary' : '') },
                    h('span', { class: 'lbl' }, t.name),
                    t.info && t.info.max ? levelBar(Math.min(100, t.lv / t.info.max * 100), t.lv >= t.info.max ? 'ok' : 'low') : null,
                    h('span', { class: 'val' }, t.info && t.info.max ? `${t.lv} / ${t.info.max}` : String(t.lv)),
                    t.info ? h('span', { class: 'rpgc-chip' + (t.info.legendary ? ' legendary' : '') }, t.info.tier) : null))));
            if (w.traditions && w.traditions.length) out.push(h('div', { class: 'rpgc-set' }, h('h4', null, 'Traditions'),
                ...w.traditions.map(t => {
                    const row = h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, t.name), ladderBar(Math.min(10, t.lv) - 1, 10), h('span', { class: 'rpgc-chip' + (t.lv >= 11 ? ' ok' : '') }, `LV ${t.lv}${t.lv >= 11 ? ' \u00B7 super-tier' : ''}`));
                    if (!t.spells || !t.spells.length) return row;
                    return wDetails('ov-spells-' + t.name, row, ...t.spells.map(s => h('p', { class: 'rpgc-note' }, h('b', null, `${s.tier === 11 ? 'Super-Tier' : `Tier ${s.tier}`}: `), s.spells.join(' \u00B7 '))));
                }),
                w.traditions.some(t => t.spells && t.spells.length) ? h('p', { class: 'rpgc-note' }, 'Open a tradition to see its spells up to your LV, from your own magic core.') : null));
            if (w.karma && w.karma.value !== null) {
                const pct = Math.max(0, Math.min(100, (w.karma.value + 500) / 10));
                out.push(h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, 'Karma'),
                    h('span', { class: 'rpgc-karma', role: 'meter', 'aria-valuemin': '-500', 'aria-valuemax': '500', 'aria-valuenow': String(w.karma.value) }, h('i', { style: `left:${pct}%` })),
                    h('span', { class: 'val' }, `${w.karma.value}${w.karma.label ? ` \u00B7 ${w.karma.label}` : ''}`)));
            }
            if (w.superTier) out.push(wRow('Super-Tier', h('b', null, `${w.superTier.cur} / ${w.superTier.max}`), w.superTier.cooldown ? h('span', { class: 'rpgc-chip' + (/active/i.test(w.superTier.cooldown) ? ' hot' : '') }, w.superTier.cooldown) : null));
            if (w.role) out.push(wRow('Role', h('b', null, w.role)));
            if (w.adventurer) out.push(wRow('Adventurer', h('b', null, w.adventurer.rank), w.adventurer.team ? ` \u00B7 ${w.adventurer.team}` : ''));
            if (w.worker) out.push(wRow('Worker', w.worker));
            for (const it of w.worldItems) out.push(h('div', { class: 'rpgc-wability' }, h('div', { class: 'rpgc-wrow' }, h('span', { class: 'rpgc-chip kind' }, 'World Item'), h('b', null, it.name)), loreNote(it.lore)));
        } else if (w.id === 'cote') {
            if (w.calendar) out.push(wRow('Calendar', h('b', null, `Year ${w.calendar.year} \u00B7 Month ${w.calendar.month}`), ` \u00B7 ${w.calendar.date}`,
                h('span', { class: 'rpgc-chip', title: 'Class Points are announced on the first of the month' }, `announcement ${w.calendar.next} \u2014 in ${w.calendar.daysToNext} day${w.calendar.daysToNext === 1 ? '' : 's'}`)));
            if (w.cohort) out.push(wRow('Cohort', h('b', null, w.cohort), w.standing ? ` \u00B7 ${w.standing}` : '', w.seat ? ` \u00B7 seat ${w.seat}` : ''));
            if (w.standings && w.standings.rows.length) {
                const max = Math.max(1, ...w.standings.rows.map(r => r.cp || 0));
                out.push(h('div', { class: 'rpgc-set' }, h('h4', null, `Standings \u00B7 ${w.standings.date}`),
                    ...w.standings.rows.map(r => h('div', { class: 'rpgc-wrow' + (r.mine ? ' mine' : '') },
                        h('span', { class: 'lbl' }, `${r.callsign} (${r.letter})`), levelBar(Math.max(0, (r.cp || 0) / max * 100), r.mine ? 'ok' : 'low'),
                        h('span', { class: 'val' }, `${fmtNum(r.cp)}${r.delta ? ` (${r.delta > 0 ? '+' : '\u2212'}${fmtNum(Math.abs(r.delta))})` : ''}`))),
                    w.standings.since ? h('p', { class: 'rpgc-note' }, `Changes since ${w.standings.since}.`) : null));
            }
            if (w.pp) out.push(wRow('Private Points', h('b', null, fmtNum(w.pp.value)), w.pp.delta ? h('span', { class: 'delta ' + (w.pp.delta < 0 ? 'down' : 'up') }, ` ${w.pp.delta > 0 ? '+' : '\u2212'}${fmtNum(Math.abs(w.pp.delta))}`) : null));
            if (w.surveillance) out.push(wRow('Surveillance', h('span', { class: 'rpgc-chip ' + (w.surveillance.watched ? 'hot' : 'ok') }, w.surveillance.state), w.surveillance.source ? h('span', { class: 'rpgc-note' }, ` ${w.surveillance.source}`) : null));
            for (const f of w.flags) if (f.alarm) out.push(h('p', { class: 'rpgc-status warning', role: 'status' }, f.text));
            if (w.exam) out.push(h('div', { class: 'rpgc-set' }, h('h4', null, w.exam.name), levelBar(Math.min(100, w.exam.day / Math.max(1, w.exam.of) * 100), 'ok'),
                h('p', { class: 'rpgc-note' }, `Day ${w.exam.day} of ${w.exam.of}${w.exam.state ? ` \u00B7 ${w.exam.state}` : ''}`)));
            if (w.oaa.length) out.push(wRow('OAA', ...w.oaa.map(o => h('span', { class: 'rpgc-chip' }, `${o.name} ${o.grade}`))));
            if (w.protection) out.push(wRow('Protection Point', w.protection));
            const g = w.godmother;
            if (g) {
                const left = g.decree ? fmtLeft(g.decree.minutesLeft) : null;
                out.push(h('div', { class: 'rpgc-set rpgc-godmother' }, h('h4', null, `The Godmother \u00B7 Lv ${g.level}`),
                    g.xpMax ? h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, 'XP'), levelBar(Math.min(100, g.xp / g.xpMax * 100), 'ok'), h('span', { class: 'val' }, `${fmtNum(g.xp)} / ${fmtNum(g.xpMax)} \u00B7 ${g.sp} SP \u00B7 ${g.sk} SK`)) : null,
                    g.stats.length ? wRow('Stats', g.stats.map(s => `${s.name} ${s.value}`).join(' \u00B7 ')) : null,
                    g.decree ? h('div', { class: 'rpgc-decree' + (g.decree.minutesLeft !== null && g.decree.minutesLeft <= 120 ? ' urgent' : '') },
                        h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, 'Decree'), h('b', null, g.decree.name)),
                        h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, 'Midnight'), h('span', null, g.decree.due), left ? h('span', { class: 'rpgc-chip ' + (g.decree.minutesLeft <= 120 ? 'hot' : '') }, left) : null),
                        g.conditions.length ? h('ul', { class: 'rpgc-checklist' }, g.conditions.map(c => h('li', { class: c.state }, h('span', { 'aria-hidden': 'true' }, c.state === 'met' ? '\u2713' : c.state === 'active' ? '\u25B8' : '\u25CB'), ` ${c.text}`))) : null) : null,
                    g.owed !== null ? wRow('Owed', h('b', null, fmtNum(g.owed))) : null,
                    g.reckoning ? h('p', { class: 'rpgc-status warning' }, `Reckoning: ${g.reckoning.name} \u2014 ${g.reckoning.at}`) : null));
            }
            const d = w.database;
            if (d) out.push(h('div', { class: 'rpgc-set' }, h('h4', null, 'School Database'),
                h('div', { class: 'rpgc-dnd-abils' }, d.stats.map(s => {
                    const prof = d.proficient.some(p => p.toLowerCase() === s.name.toLowerCase());
                    const def = d.deficient.some(p => p.toLowerCase() === s.name.toLowerCase());
                    return h('div', { class: 'rpgc-dnd-abil hud', title: prof ? 'Proficient' : def ? 'Deficient' : s.name },
                        h('span', { class: 'ab' }, s.name), h('span', { class: 'mod' }, `${s.grade} ${s.mod >= 0 ? '+' : '\u2212'}${Math.abs(s.mod)}`),
                        prof ? h('span', { class: 'rpgc-chip ok' }, `prof${d.pb ? ' ' + (d.pb >= 0 ? '+' : '') + d.pb : ''}`) : def ? h('span', { class: 'rpgc-chip hot' }, 'deficient') : null);
                })),
                d.defect ? h('p', { class: 'rpgc-note' }, `Defect: ${d.defect.name} \u2014 ${d.defect.when}`) : null,
                h('p', { class: 'rpgc-note' }, 'The engine rolls these itself; the sheet is read from its block.')));
        } else if (w.id === 'mushoku') {
            if (w.year !== null) out.push(h('div', { class: 'rpgc-wgrid' },
                h('div', { class: 'rpgc-wstat' }, h('b', null, `K. ${w.year}`), h('span', null, w.day ? `day ${w.day}${w.period ? ' \u00B7 ' + w.period : ''}` : 'year')),
                w.age !== null ? h('div', { class: 'rpgc-wstat' }, h('b', null, String(w.age)), h('span', null, 'years old')) : null,
                w.adventurer ? h('div', { class: 'rpgc-wstat' }, h('b', null, `${w.adventurer.rank}-Rank`), h('span', null, w.adventurer.party || (w.adventurer.solo ? 'solo' : 'adventurer'))) : null));
            if (w.race) out.push(wRow('Born', `K. ${w.birth} \u00B7 ${w.race}`, w.origin ? h('span', { class: 'rpgc-chip' + (/outworlder/i.test(w.origin) ? ' hot' : '') }, w.origin) : null));
            if (w.mana) out.push(h('div', { class: 'rpgc-wability' }, wRow('Mana capacity', h('b', null, w.mana)), loreNote(w.manaLore)));
            if (w.casting) out.push(wRow('Casting', w.casting));
            if (w.touki) out.push(h('div', { class: 'rpgc-wability' }, wRow('Touki', w.touki), loreNote(w.toukiLore)));
            if (w.martial.length) { out.push(rankedList('Sword styles', w.martial, 'mt-tech-', 'techniques')); if (w.triangle) out.push(h('p', { class: 'rpgc-note' }, h('b', null, 'The triangle: '), w.triangle)); }
            if (w.magic.length) out.push(rankedList('Magic', w.magic, 'spells-', 'spells'));
            if (w.languages.length) out.push(wRow('Languages', ...w.languages.map(l => h('span', { class: 'rpgc-chip' }, l.fluency ? `${l.name} \u00B7 ${l.fluency}` : l.name))));
            if (w.contracts) out.push(wRow('Contracts', w.contracts));
            for (const e of w.eyes) out.push(h('div', { class: 'rpgc-wability' }, h('div', { class: 'rpgc-wrow' }, h('span', { class: 'rpgc-chip kind' }, 'Demon Eye'), h('b', null, e.text)), loreNote(e.lore)));
            for (const m of w.marks) out.push(h('div', { class: 'rpgc-wability' }, h('div', { class: 'rpgc-wrow' }, h('span', { class: 'rpgc-chip kind' + (m.kind === 'CURSE' ? ' hot' : '') }, m.kind === 'CURSE' ? 'Curse' : 'Blessing'), h('b', null, m.name)), loreNote(m.lore)));
            if (w.drain) out.push(h('p', { class: 'rpgc-status warning' }, `Drain Syndrome: ${w.drain.stage}${w.drain.onset ? ` \u00B7 onset ${w.drain.onset}` : ''}`));
            if (w.term) out.push(wRow('Ranoa', `${w.term.term} \u00B7 ${w.term.role}`));
            if (w.hitogami) {
                out.push(h('div', { class: 'rpgc-set rpgc-hitogami' }, h('h4', null, 'The Man-God'),
                    wRow('Standing', h('b', null, w.hitogami.state)),
                    w.advice.length ? h('ul', { class: 'rpgc-wlist' }, w.advice.map(a => h('li', { class: a.followed === true ? 'followed' : a.followed === false ? 'ignored' : '' },
                        a.dream ? h('span', { class: 'rpgc-chip kind' }, `Dream ${a.dream}`) : null, ` \u201C${a.text}\u201D `,
                        h('span', { class: 'rpgc-row', role: 'group', 'aria-label': 'Did you follow it?' },
                            h('button', { class: 'rpgc-mini' + (a.followed === true ? ' on' : ''), 'aria-pressed': a.followed === true ? 'true' : 'false', onclick: () => send({ type: 'hitogami_mark', chatId: state.chatId, msgId: a.msgId, followed: a.followed === true ? null : true }) }, 'Followed'),
                            h('button', { class: 'rpgc-mini' + (a.followed === false ? ' on' : ''), 'aria-pressed': a.followed === false ? 'true' : 'false', onclick: () => send({ type: 'hitogami_mark', chatId: state.chatId, msgId: a.msgId, followed: a.followed === false ? null : false }) }, 'Ignored'))))) :
                        h('p', { class: 'rpgc-note' }, 'His advice is written down here the next time he speaks.')));
            }
        } else if (w.id === 'scp' && w.scp) {
            const c = w.scp;
            if (c.night !== null && c.nights) {
                out.push(h('div', { class: 'rpgc-wgrid' },
                    h('div', { class: 'rpgc-wstat' }, h('b', null, `${c.night} / ${c.nights}`), h('span', null, 'night of Weissnacht')),
                    c.phase ? h('div', { class: 'rpgc-wstat' }, h('b', null, c.phase), h('span', null, 'phase')) : null));
                out.push(h('div', { class: 'rpgc-scp-nights', role: 'img', 'aria-label': `Night ${c.night} of ${c.nights}` }, Array.from({ length: Math.min(31, c.nights) }, (x, i) => h('i', { class: i + 1 < c.night ? 'done' : i + 1 === c.night ? 'now' : '' }))));
            } else if (c.phase) out.push(wRow('Weissnacht', c.phase));
            if (c.mode) out.push(wRow('Mode', h('span', { class: 'rpgc-scp-stamp' }, c.mode)));
            if (c.household.length) out.push(wRow('Household', h('div', { class: 'rpgc-chips' }, c.household.map(n => h('span', { class: 'rpgc-chip' }, n)))));
            if (c.team) out.push(c.teamOf ? h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, 'Team'), levelBar(Math.min(100, c.teamNow / Math.max(1, c.teamOf) * 100), c.teamNow / Math.max(1, c.teamOf) <= 0.34 ? 'critical' : 'ok'), h('span', { class: 'val' }, `${c.teamNow} / ${c.teamOf} standing`)) : wRow('Team', c.team));
            if (c.conditions.length) out.push(wRow('Condition', h('div', { class: 'rpgc-chips' }, c.conditions.map(n => h('span', { class: 'rpgc-chip warn' }, n)))));
            if (c.coin || c.code) out.push(wRow('The coin', c.coin ? h('span', { class: 'rpgc-scp-code' }, c.coin) : null, c.code ? h('span', { class: 'rpgc-note' }, ` entry #${c.code}`) : null));
        } else if (w.id === 'potter' && w.potter) {
            const c = w.potter;
            const HP_COLOR = { G: '#b3202a', H: '#e3b23c', R: '#3b6fd8', S: '#2f9a55' };
            out.push(h('div', { class: 'rpgc-wgrid' },
                c.year ? h('div', { class: 'rpgc-wstat' }, h('b', null, `Year ${c.year}${c.years ? ` / ${c.years}` : ''}`), h('span', null, c.term || 'at Hogwarts')) : null,
                c.house ? h('div', { class: 'rpgc-wstat' }, h('b', null, c.house), h('span', null, 'house')) : null,
                c.age ? h('div', { class: 'rpgc-wstat' }, h('b', null, String(c.age)), h('span', null, 'years old')) : null));
            if (c.points && c.points.length) {
                const top = Math.max(1, ...c.points.map(p => p.n));
                const lead = c.points.reduce((x, y) => (y.n > x.n ? y : x));
                out.push(h('div', { class: 'rpgc-hp-glasses', role: 'list', 'aria-label': 'House points' }, c.points.map(p => {
                    const fill = h('i');
                    fill.style.height = Math.round(p.n / top * 100) + '%';
                    fill.style.background = HP_COLOR[p.id] || '#999';
                    return h('div', { class: 'rpgc-hp-glass' + (c.house && p.house === c.house ? ' mine' : ''), role: 'listitem', title: `${p.house}: ${p.n} points` },
                        h('div', { class: 'tube', 'aria-hidden': 'true' }, fill), h('b', null, fmtNum(p.n)), h('span', null, (p === lead ? '\u2605 ' : '') + p.house));
                })));
            }
            if (c.wand) out.push(wRow('Wand', ([c.wand.wood, c.wand.core, c.wand.length].filter(Boolean).join(' \u00B7 ') || c.wand.text) + ' ',
                c.wand.mod ? h('span', { class: 'rpgc-chip ' + (/broken/i.test(c.wand.mod) ? 'hot' : /borrowed/i.test(c.wand.mod) ? 'warn' : 'ok') }, c.wand.mod) : null));
            for (const st of c.studies || []) out.push(h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, st.name), levelBar(Math.min(100, st.lv / 7 * 100), 'ok'), h('span', { class: 'val' }, `LV ${st.lv} of 7`)));
            if (c.spells && c.spells.length) out.push(wRow('Extra spells', h('div', { class: 'rpgc-chips' }, c.spells.map(x => h('span', { class: 'rpgc-chip' }, x)))));
            if (c.patronus) out.push(wRow('Patronus', c.patronus));
            if (c.casting) out.push(wRow('Casting', c.casting));
            if (c.blood) out.push(wRow('Blood status', c.blood));
        } else if (w.id === 'tensura' && w.tensura) {
            const c = w.tensura, ep = c.ep;
            const chip = (x, cls = '') => h('span', { class: 'rpgc-chip' + cls }, x), said = (x) => h('span', { class: 'rpgc-note' }, x);
            const row = (label, ...bits) => wRow(label, h('div', { class: 'rpgc-chips' }, ...bits));
            if (ep) {
                out.push(h('div', { class: 'rpgc-wgrid' },
                    h('div', { class: 'rpgc-wstat' }, h('b', null, fmtNum(ep.n)), h('span', null, 'existence value')),
                    h('div', { class: 'rpgc-wstat' }, h('b', null, ep.rank), h('span', null, 'rank'))));
                if (ep.next) out.push(h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, 'Next rank'), levelBar(ep.pct, 'ok'), h('span', { class: 'val' }, `${fmtNum(ep.next.left)} EP to ${ep.next.rank}`)));
                if (ep.magicules) out.push(row('Magicules', chip(ep.magicules, /spent/i.test(ep.magicules) ? ' hot' : ' warn'),
                    said(/spent/i.test(ep.magicules) ? 'Out cold until you have rested.' : 'Skills and magic strain; no naming.')));
            }
            if (c.klass) out.push(row('Class', h('b', null, c.klass), ...c.titles.map(x => chip(x))));
            if (c.named) out.push(row('Named', h('b', null, c.named.name), c.named.by ? said(`by ${c.named.by}`) : null));
            if (c.followers) out.push(row('Followers', h('b', null, `${fmtNum(c.followers.n)} named`), ...c.followers.groups.map(x => chip(x))));
            if (c.nation) out.push(row('Nation', h('b', null, c.nation.name), ...[c.nation.role, c.nation.size].filter(Boolean).map(x => chip(x)),
                c.nation.allies.length ? said(`allied with ${c.nation.allies.join(', ')}`) : null));
            if (c.guild) out.push(row('Free Guild', h('b', null, `${c.guild.rank} Rank`), c.guild.division ? chip(c.guild.division) : null));
            if (c.spirits.length) out.push(h('div', { class: 'rpgc-set' }, h('h4', null, 'Spirits'),
                ...c.spirits.map(x => h('div', { class: 'rpgc-wability' }, h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, x.name), x.step ? ladderBar(x.step - 1, 4) : null, h('span', { class: 'val' }, x.grade)),
                    x.cap ? h('p', { class: 'rpgc-note' }, `Lends its element up to ${x.cap}.`) : null))));
            if (c.perch) {
                const p = c.perch;
                out.push(h('div', { class: 'rpgc-set' }, h('h4', null, 'Perch\u2019s system'),
                    row('Level', h('b', null, String(p.level)), p.band ? chip(p.band) : null, p.title ? chip(p.title) : null),
                    p.xp ? h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, 'XP'), levelBar(Math.min(100, p.xp.cur / Math.max(1, p.xp.max) * 100), 'ok'), h('span', { class: 'val' }, `${p.xp.cur} / ${p.xp.max}`)) : null,
                    row('Points', [['Body', p.body], ['Magic', p.magic], ['Stamina', p.stamina]].filter(([, v]) => v !== null).map(([k, v]) => `${k} ${v}`).join(' \u00B7 ') || null, p.spend ? chip(`${p.spend} to spend`, ' ok') : null,
                        p.banked ? said(`${p.banked} banked`) : null),
                    p.quest ? wRow('Main quest', p.quest) : null));
            }
            if (c.slots.length) out.push(row('Slots', ...c.slots.map(x => chip([x.name, x.state].filter(Boolean).join(' \u00B7 ')))));
            if (c.divergence.length) out.push(wDetails('ts-divergence', h('span', null, `Changed from the story as written (${c.divergence.length})`), ...c.divergence.map(x => h('p', { class: 'rpgc-note' }, x))));
        } else if (w.id === 'undertale') {
            const UT_HEX = { red: '#ff2020', cyan: '#42fcff', orange: '#fca600', blue: '#2d6bff', purple: '#d535d9', green: '#1fd11f', yellow: '#ffe600' };
            out.push(h('div', { class: 'rpgc-wgrid' },
                w.lv !== null ? h('div', { class: 'rpgc-wstat' }, h('b', null, `LV ${w.lv}`), h('span', null, 'LOVE')) : null,
                w.exp !== null ? h('div', { class: 'rpgc-wstat' }, h('b', null, fmtNum(w.exp)), h('span', null, 'EXP')) : null,
                w.gold !== null ? h('div', { class: 'rpgc-wstat' }, h('b', null, `${fmtNum(w.gold)} G`), h('span', null, 'gold')) : null));
            if (w.exp !== null && w.next !== null) out.push(h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, 'Next LV'), levelBar(Math.min(100, w.exp / Math.max(1, w.exp + w.next) * 100), 'ok'), h('span', { class: 'val' }, `${fmtNum(w.next)} EXP to go`)));
            if (w.soul) out.push(wRow('SOUL', h('span', { class: 'rpgc-soul', 'aria-hidden': 'true', style: `color:${UT_HEX[w.soulColor] || 'currentColor'}` }, '\u2665'), h('b', null, w.soulTrait || w.soul), w.soulColor ? h('span', { class: 'rpgc-note' }, w.soulColor) : null));
            if (w.route) out.push(h('div', { class: 'rpgc-set' },
                wRow('Route', h('span', { class: 'rpgc-chip ' + (/genocide/i.test(w.route) ? 'hot' : /pacifist/i.test(w.route) ? 'ok' : '') }, w.route), w.kills !== null ? h('span', { class: 'rpgc-note' }, `kills: ${w.kills}`) : null),
                w.killsOf ? h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, 'This area'), levelBar(Math.min(100, w.killsNow / w.killsOf * 100), 'critical'), h('span', { class: 'val' }, `${w.killsNow} / ${w.killsOf}`)) : null));
            if (w.savePoint) out.push(wRow('SAVE', h('span', { class: 'rpgc-savestar', 'aria-hidden': 'true' }, '\u2726'), w.savePoint));
            if (w.at || w.df) out.push(wRow('Stats', w.at ? `AT ${w.at.base}${w.at.bonus ? ` (${w.at.bonus})` : ''}` : '', w.at && w.df ? ' \u00B7 ' : '', w.df ? `DF ${w.df.base}${w.df.bonus ? ` (${w.df.bonus})` : ''}` : ''));
            if (w.weapon || w.armor) out.push(wRow('Equipped', [w.weapon, w.armor].filter(Boolean).join(' \u00B7 ')));
            if (w.kr) out.push(wRow('KR', h('span', { class: 'rpgc-chip hot' }, `${w.kr} karmic retribution`)));
            if (w.resets) out.push(wRow('Resets', h('b', null, String(w.resets)), h('span', { class: 'rpgc-note' }, 'Switch on Loops under Settings \u2192 Chapters to keep each timeline.')));
        } else if (w.id === 'darksouls') {
            out.push(h('div', { class: 'rpgc-wgrid' },
                w.level !== null ? h('div', { class: 'rpgc-wstat' }, h('b', null, String(w.level)), h('span', null, 'soul level')) : null,
                w.souls !== null ? h('div', { class: 'rpgc-wstat' }, h('b', null, fmtNum(w.souls)), h('span', null, 'souls')) : null,
                w.deaths !== null ? h('div', { class: 'rpgc-wstat' }, h('b', null, String(w.deaths)), h('span', null, 'deaths')) : null));
            if (w.bloodstain) out.push(h('p', { class: 'rpgc-status warning', role: 'status' }, `${fmtNum(w.bloodstain.souls)} souls lie at ${w.bloodstain.where}. Reach them before you die again, or they are gone.`));
            const pips = (cur, max) => h('span', { class: 'rpgc-pips', role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': String(max), 'aria-valuenow': String(cur) }, ...Array.from({ length: max }, (_, i) => h('i', { class: i < cur ? 'on' : '' })));
            if (w.estus) out.push(wRow('Estus Flask', pips(w.estus.cur, w.estus.max), h('span', { class: 'val' }, `${w.estus.cur} / ${w.estus.max}${w.estus.plus ? ` \u00B7 +${w.estus.plus}` : ''}`)));
            if (w.ashen) out.push(wRow('Ashen Estus', pips(w.ashen.cur, w.ashen.max), h('span', { class: 'val' }, `${w.ashen.cur} / ${w.ashen.max}`)));
            if (w.humanity !== null || w.form || w.hollowing !== null) out.push(wRow('Humanity', w.humanity !== null ? h('b', null, String(w.humanity)) : null,
                w.form ? h('span', { class: 'rpgc-chip ' + (/hollow/i.test(w.form) ? 'hot' : /embered|human/i.test(w.form) ? 'ok' : '') }, w.form) : null,
                w.hollowing !== null ? h('span', { class: 'rpgc-note' }, `hollowing ${w.hollowing}`) : null));
            if (w.bonfire) out.push(wRow('Bonfire', h('span', { class: 'rpgc-ember', 'aria-hidden': 'true' }, '\u2736'), w.bonfire));
            if (w.covenant) out.push(h('div', { class: 'rpgc-wability' }, wRow('Covenant', h('b', null, w.covenant.name), w.covenant.rank ? h('span', { class: 'rpgc-chip' }, `rank ${w.covenant.rank}`) : null), loreNote(w.covenant.lore)));
            if (w.weapon) out.push(wRow('Weapon', w.weapon));
        } else if (w.id === 'skyrim') {
            out.push(h('div', { class: 'rpgc-wgrid' },
                w.level !== null ? h('div', { class: 'rpgc-wstat' }, h('b', null, String(w.level)), h('span', null, 'level')) : null,
                w.dragonSouls !== null ? h('div', { class: 'rpgc-wstat' }, h('b', null, String(w.dragonSouls)), h('span', null, 'dragon souls')) : null,
                w.perks !== null ? h('div', { class: 'rpgc-wstat' + (w.perks ? ' ready' : '') }, h('b', null, String(w.perks)), h('span', null, 'perks to spend')) : null));
            if (w.nextPct !== null) out.push(h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, 'Next level'), levelBar(w.nextPct, 'ok'), h('span', { class: 'val' }, `${w.nextPct}%`)));
            if (w.race || w.stone) out.push(wRow('Race', w.race ? h('b', null, w.race) : null, w.stone ? h('span', { class: 'rpgc-chip' }, w.stone) : null));
            if (w.shouts.length) out.push(h('div', { class: 'rpgc-set' }, h('h4', null, 'Shouts'),
                ...w.shouts.map(s => h('div', { class: 'rpgc-wability' }, h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, s.name), ladderBar(s.words - 1, 3), h('span', { class: 'val' }, `${s.words} of 3 words`)), loreNote(s.lore)))));
            if (w.skills.length) out.push(h('div', { class: 'rpgc-set' }, h('h4', null, 'Skills'),
                ...w.skills.slice(0, 8).map(s => h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, s.name), levelBar(Math.min(100, s.lv), s.lv >= 100 ? 'ok' : 'low'), h('span', { class: 'val' }, String(s.lv)))),
                w.skills.length > 8 ? wDetails('sk-skills', h('span', null, `${w.skills.length - 8} more`), ...w.skills.slice(8).map(s => h('p', { class: 'rpgc-note' }, `${s.name} ${s.lv}`))) : null));
            if (w.bounties.length) out.push(wRow('Bounty', ...w.bounties.map(x => h('span', { class: 'rpgc-chip hot' }, `${x.hold} ${fmtNum(x.gold)}`))));
            if (w.factions.length) out.push(wRow('Factions', ...w.factions.map(x => h('span', { class: 'rpgc-chip' }, x.rank ? `${x.name} \u00B7 ${x.rank}` : x.name))));
            if (w.gold !== null) out.push(wRow('Gold', h('b', null, `${fmtNum(w.gold)} septims`)));
            if (w.carry) out.push(h('div', { class: 'rpgc-wrow' }, h('span', { class: 'lbl' }, 'Carry weight'), levelBar(Math.min(100, w.carry.cur / Math.max(1, w.carry.max) * 100), w.carry.cur > w.carry.max ? 'critical' : 'ok'), h('span', { class: 'val' }, `${fmtNum(w.carry.cur)} / ${fmtNum(w.carry.max)}${w.carry.cur > w.carry.max ? ' \u00B7 over-encumbered' : ''}`)));
            for (const a of w.afflictions) out.push(h('p', { class: 'rpgc-status warning' }, a));
        }
        if (!out.length) return null;
        const badge = w.id === 'rezero' ? (w.deaths !== null ? `${w.deaths} death${w.deaths === 1 ? '' : 's'}` : w.theater ? 'Theater' : null)
            : w.id === 'overlord' ? (w.overall !== null ? `Lv ${w.overall}` : null)
            : w.id === 'cote' ? (w.godmother && w.godmother.decree && w.godmother.decree.minutesLeft !== null ? fmtLeft(w.godmother.decree.minutesLeft) : w.pp ? `${fmtNum(w.pp.value)} PP` : null)
            : w.id === 'scp' ? (w.scp && w.scp.night !== null ? `Night ${w.scp.night}` : null)
            : w.id === 'potter' ? (w.potter && w.potter.year ? `Year ${w.potter.year}` : null)
            : w.id === 'tensura' ? (w.tensura && w.tensura.ep ? `${w.tensura.ep.rank} Rank` : null)
            : w.id === 'undertale' ? (w.lv !== null ? `LV ${w.lv}` : null)
            : w.id === 'darksouls' ? (w.souls !== null ? `${fmtNum(w.souls)} souls` : null)
            : w.id === 'skyrim' ? (w.level !== null ? `Level ${w.level}` : null)
            : (w.year !== null ? `K. ${w.year}` : null);
        return section('worldcard', w.label, state.open, badge, ...out);
    }

