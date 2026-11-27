    // ───────── letters, notes, books and texts, to read again ─────────
    const PAPER_ICON = { letter: '✉️', note: '📝', book: '📖', text: '💬', sign: '📌', doc: '📄', exam: '💯', contract: '📜' };
    // a writer's seal: wax colour and an emblem pressed into it
    function sealEl(seal, extra = '') {
        if (!seal) return null;
        return h('span', { class: 'rpgc-seal ' + extra, style: `--wax:${seal.wax}`, title: seal.desc || 'seal', 'aria-hidden': 'true' }, seal.emblem ? h('span', { class: 'em' }, seal.emblem) : (seal.letter || ''));
    }
    const SEAL_COLOURS = [['', 'No seal'], ['red', 'Red'], ['black', 'Black'], ['violet', 'Violet'], ['blue', 'Blue'], ['green', 'Green'], ['gold', 'Gold'], ['silver', 'Silver'], ['brown', 'Brown'], ['pink', 'Pink']];
    const SEAL_EMBLEMS = [['', 'Their initial'], ['crown', '👑 Crown'], ['sword', '🗡 Sword'], ['moon', '🌙 Moon'], ['sun', '☀ Sun'], ['star', '⭐ Star'], ['rose', '🌹 Rose'], ['lily', '⚜ Lily'], ['dragon', '🐉 Dragon'], ['wolf', '🐺 Wolf'], ['eagle', '🦅 Eagle'], ['lion', '🦁 Lion'], ['owl', '🦉 Owl'], ['serpent', '🐍 Serpent'], ['mask', '🎭 Mask'], ['skull', '💀 Skull'], ['key', '🗝 Key'], ['eye', '👁 Eye'], ['tower', '🏰 Tower'], ['book', '📖 Book'], ['snowflake', '❄ Snowflake'], ['flame', '🔥 Flame'], ['tree', '🌳 Tree'], ['scales', '⚖ Scales'], ['heart', '❤ Heart']];
    function paperCard(x) {
        const kind = PAPER_ICON[x.kind] ? x.kind : 'note';
        const head = [h('span', { class: 'kd' }, x.name || kind)];
        if (x.from) head.push(h('span', null, kind === 'text' ? '' : 'From ', h('b', null, x.from)));
        if (x.to) head.push(h('span', null, kind === 'exam' ? 'Name ' : 'To ', h('b', null, x.to)));
        if (x.when) head.push(h('span', { class: 'wh' }, x.when));
        const me = String(state.userName || '').trim().toLowerCase();
        const clean = (t) => String(t).replace(/\*\*([^*]+)\*\*/g, '$1').replace(/(^|\s)\*([^*]+)\*/g, '$1$2').replace(/`([^`]+)`/g, '$1');
        let body;
        if (kind === 'text') {
            const bubbles = [];
            for (const l of String(x.text || '').split('\n')) {
                const t = l.trim();
                if (!t) continue;
                const m = t.match(/^(?:\[?\d{1,2}:\d{2}\]?\s*)?([^:]{1,40}?):\s+(.+)$/);
                if (m) bubbles.push({ who: m[1].trim(), words: [m[2]] });
                else if (bubbles.length) bubbles[bubbles.length - 1].words.push(t);
                else bubbles.push({ who: x.from || '', words: [t] });
            }
            body = bubbles.map(b => h('span', { class: 'bub' + (/^(you|me)$/i.test(b.who) || (me && b.who.toLowerCase() === me) ? ' me' : '') }, b.who ? h('b', null, b.who) : null, clean(b.words.join('\n'))));
        } else if (kind === 'contract') {
            // a contract: who is bound, the numbered terms, the price of breaking it, the signatures
            const lines = String(x.text || '').split('\n').map(l => l.trim()).filter(Boolean);
            const isTerm = (l) => /^(?:\d{1,2}[.)]|[ivxlc]{1,6}[.)]|[-•*]|§\s*\d+|art(?:icle)?\.?\s*\d+|clause\s*\d+)\s+/i.test(l);
            const rest = lines.filter(l => !isTerm(l) && !/^(signed|signature|sealed by|witness)/i.test(l) && !/^(terms(?: and conditions)?|conditions|clauses?)\s*:?$/i.test(l) && !(x.penalty && x.penalty.includes(l)));
            body = [
                (x.parties || []).length ? h('p', { class: 'between' }, 'Between ' + x.parties.join(' and ')) : null,
                ...rest.map(l => h('p', null, clean(l))),
                (x.terms || []).length ? h('ol', { class: 'terms' }, x.terms.map(t => h('li', null, clean(t)))) : null,
                x.penalty ? h('p', { class: 'penalty' }, clean(x.penalty)) : null,
                h('div', { class: 'signs' }, ...((x.signed || []).length ? x.signed : x.parties || []).map(n => h('span', { class: 'sig' }, h('span', { class: 'ink' }, (x.signed || []).length ? n : ''), h('span', { class: 'line' }, n), x.sigSeals && x.sigSeals[n] ? sealEl(x.sigSeals[n]) : null)),
                    x.cseal ? h('span', { class: 'sig' }, h('span', { class: 'ink' }), h('span', { class: 'line' }, 'Seal'), sealEl(x.cseal)) : null),
            ];
        } else if (kind === 'exam') {
            body = String(x.text || '').split(/\n\s*\n/).map(p => h('p', null, ...p.trim().split('\n').flatMap((l, i) => {
                const t = l.trim(), cls = /^[✓✔]|[✓✔]\s*$/.test(t) ? 'ok' : /^[✗✘×]|[✗✘×]\s*$/.test(t) ? 'no' : /^(remarks?|comments?|teacher|examiner|feedback|note)\s*[:—-]/i.test(t) ? 'red' : '';
                return [i ? h('br') : null, cls ? h('span', { class: cls }, clean(t)) : clean(t)];
            })));
        } else body = String(x.text || '').split(/\n\s*\n/).map(p => h('p', null, clean(p.trim())));
        const showHead = !['book', 'sign', 'contract'].includes(kind) || x.from || x.to || x.when;
        const ok = kind === 'exam' && x.pass != null && x.mark != null ? x.mark >= x.pass : null;
        const stamp = x.stamp || (kind === 'exam' && ok !== null ? (ok ? 'Passed' : 'Failed') : kind === 'contract' && x.status === 'ended' ? 'Void' : '');
        return h('div', { class: 'rpgc-paper ' + kind + (kind === 'contract' && x.status === 'ended' ? ' ended' : ''), role: 'document', 'aria-label': [x.name, x.title, x.from ? 'from ' + x.from : '', kind === 'exam' && x.mark != null ? `mark ${x.mark} out of 100` : ''].filter(Boolean).join(' ') },
            kind === 'exam' ? h('span', { class: 'score' }, x.mark != null ? String(x.mark) : (x.grade || '?'), x.mark != null ? h('small', null, '/100') : null) : null,
            showHead ? h('div', { class: 'ph' }, ...head) : null,
            x.title ? h('span', { class: 'pt' }, x.title) : null,
            ...body,
            kind === 'book' && x.page ? h('p', { style: 'text-align:center;font-size:12px;opacity:.65;margin-top:8px' }, x.page) : null,
            stamp ? h('span', { class: 'stamp' + (/pass|approv|accept|granted|paid|merit|honou?r/i.test(stamp) ? ' ok' : '') }, stamp) : null,
            kind !== 'text' && kind !== 'sign' && x.seal ? sealEl(x.seal, 'onpaper') : null);
    }
    function renderPaperShelf() {
        const list = state.hms && Array.isArray(state.hms.papers) ? state.hms.papers : [];
        if (!list.length) return null;
        const items = list.slice().reverse();
        // the paper being read is kept by message and place (H2J-6), not by its position in the newest-first list: a new letter must not change it; gone -> the newest
        const sel = state.paperPick && typeof state.paperPick === 'object' ? state.paperPick : null;
        const found = sel ? items.findIndex(x => x.msgId === sel.msgId && x.n === sel.n) : -1;
        const pick = found >= 0 ? found : 0;
        const label = (x) => x.title || (x.from ? `${x.name} from ${x.from}` : x.name);
        return section('papers', 'Letters and notes', state.open, String(list.length),
            h('p', { class: 'rpgc-note' }, 'Everything written that you have read in this story, newest first. Press one to read it again.'),
            h('div', { class: 'rpgc-shelf' }, items.slice(0, 40).map((x, i) => h('button', { type: 'button', 'aria-pressed': i === pick ? 'true' : 'false', onclick: () => { state.paperPick = { msgId: x.msgId, n: x.n }; render(); } },
                h('span', { 'aria-hidden': 'true' }, PAPER_ICON[x.kind] || PAPER_ICON.note), h('span', { class: 't' }, label(x)),
                x.kind === 'exam' && x.mark != null ? h('span', { class: 'rpgc-chip' + (x.pass != null && x.mark < x.pass ? ' hot' : '') }, String(x.mark)) : null,
                x.kind === 'contract' && x.status === 'ended' ? h('span', { class: 'rpgc-chip' }, 'ended') : null))),
            paperCard(items[pick]),
            paperTools(items[pick]),
            paperGrades(list),
            paperContracts(list));
    }
    // the writer's seal by hand, and a contract ended by hand
    function paperTools(x) {
        if (!x) return null;
        const whos = x.kind === 'contract' ? (x.parties || []).slice(0, 3) : x.from ? [x.from] : [];
        const out = [];
        if (x.kind !== 'text' && x.kind !== 'sign') for (const who of whos) {
            const own = x.kind === 'contract' ? (x.sigSeals || {})[who] : x.seal;
            const cur = own && own.desc ? own.desc.toLowerCase() : '';
            const colour = (SEAL_COLOURS.find(([v]) => v && new RegExp('\\b' + v + '\\b').test(cur)) || [''])[0];
            const emblem = (SEAL_EMBLEMS.find(([v]) => v && cur.includes(v)) || [''])[0];
            const setSeal = (c, e) => send({ type: 'paper_op', chatId: state.chatId, op: 'seal', name: who, seal: c ? `${c} wax${e ? ', a ' + e : ''}` : '' });
            out.push(h('div', { class: 'rpgc-sealrow' }, h('span', null, `${who}\u2019s seal`), own ? sealEl(own) : null,
                h('select', { 'aria-label': `Wax colour of ${who}'s seal`, onchange: (e) => setSeal(e.target.value, emblem) }, SEAL_COLOURS.map(([v, l]) => h('option', { value: v, selected: v === colour ? '' : null }, l))),
                h('select', { 'aria-label': `Emblem of ${who}'s seal`, disabled: colour ? null : '', onchange: (e) => setSeal(colour || 'red', e.target.value) }, SEAL_EMBLEMS.map(([v, l]) => h('option', { value: v, selected: v === emblem ? '' : null }, l)))));
        }
        if (x.kind === 'contract' && x.id) out.push(h('div', { class: 'rpgc-actions' },
            x.status === 'ended' && !x.endedByHand ? h('span', { class: 'rpgc-note' }, 'The story ended this contract.')
                : h('button', { class: 'rpgc-btn', onclick: () => send({ type: 'paper_op', chatId: state.chatId, op: 'end', id: x.id, on: x.status !== 'ended' }) }, x.status === 'ended' ? 'It still binds' : 'Mark this contract as ended')));
        return out.length ? h('div', { class: 'rpgc-papertools' }, ...out) : null;
    }
    function paperGrades(list) {
        const ex = list.filter(x => x.kind === 'exam' && x.mark != null);
        if (!ex.length) return null;
        const avg = Math.round(ex.reduce((a, x) => a + x.mark, 0) / ex.length);
        return h('div', { class: 'rpgc-grades' }, h('h4', null, `Grades \u00B7 average ${avg}`),
            h('ul', { class: 'rpgc-plain' }, ex.slice(-12).reverse().map(x => h('li', null, h('b', null, String(x.mark)), ` ${x.title || 'Exam'}${x.to ? ` (${x.to})` : ''}`, x.pass != null ? ' ' : null, x.pass != null ? h('span', { class: 'rpgc-chip' + (x.mark < x.pass ? ' hot' : '') }, x.mark < x.pass ? `below ${x.pass}` : 'passed') : null))));
    }
    function paperContracts(list) {
        const last = new Map();
        for (const x of list) if (x.kind === 'contract' && x.id) last.set(x.id, x);
        const all = [...last.values()];
        if (!all.length) return null;
        return h('div', { class: 'rpgc-contracts' }, h('h4', null, 'Contracts'),
            h('ul', { class: 'rpgc-plain' }, all.map(x => h('li', null, '\uD83D\uDCDC ', h('b', null, x.title || 'Contract'), (x.parties || []).length ? ` \u2014 ${x.parties.join(' & ')}` : '', ' ', h('span', { class: 'rpgc-chip' + (x.status === 'ended' ? '' : ' hot') }, x.status === 'ended' ? 'ended' : 'in force')))),
            h('p', { class: 'rpgc-note' }, 'Contracts in force are told to the story with the statuses, so it keeps their terms.'));
    }

    function renderHmsQuests() {
        const sys = sysOf();
        const legacy = (state.hms && state.hms.hud && state.hms.hud.quests) || [];
        const quests = sys ? sys.quests : legacy.map(q => ({ name: q.name, state: q.state, cls: 'active' }));
        const objectives = sys ? sys.objectives : [];
        const journal = sys ? sys.journal : [];
        const dropped = journal.filter(j => j.dropped);
        const finished = journal.filter(j => !j.dropped);
        const notes = (state.hms && state.hms.questNotes) || [];
        const items = [...renderPlotObjectives()];
        const chekhov = renderChekhov();
        if (quests.length) {
            items.push(h('h4', null, 'On the HUD'));
            const focus = sys && sys.questFocus;
            const due = (m) => m === null || m === undefined ? null : m < 0 ? h('span', { class: 'rpgc-chip hot' }, 'overdue') : h('span', { class: 'rpgc-chip' + (m < 1440 ? ' hot' : '') }, `due in ${fmtSpan(m)}`);
            const sorted = quests.slice().sort((a, b) => ((b.key === focus) - (a.key === focus)) || ((a.category === 'main' ? 0 : 1) - (b.category === 'main' ? 0 : 1)));
            items.push(h('div', { class: 'rpgc-cards' }, sorted.map(q => h('div', { class: 'rpgc-qcard ' + q.cls + (q.key && q.key === focus ? ' focus' : '') },
                h('div', { class: 'qhead' },
                    q.key ? h('button', { class: 'rpgc-mini star', 'aria-label': q.key === focus ? 'Unfocus this quest' : 'Focus this quest', title: 'Focus quest', onclick: () => send({ type: 'quest_focus', chatId: state.chatId, name: q.name }) }, q.key === focus ? '\u2605' : '\u2606') : null,
                    h('span', { class: 'name' }, q.name),
                    q.category ? h('span', { class: 'rpgc-chip' }, q.category) : null,
                    q.state ? h('span', { class: 'qst ' + q.cls }, q.state) : q.fromStory ? h('span', { class: 'qst active' }, 'in the story') : null),
                q.objective ? h('div', { class: 'obj' }, '\u25B8 ' + q.objective) : null,
                q.progress !== null && q.progress !== undefined ? levelBar(q.progress, 'ok') : null,
                (q.giver || q.where || q.reward || q.dueIn !== undefined) ? h('div', { class: 'rpgc-chips' },
                    q.giver ? h('span', { class: 'rpgc-chip' }, h('em', null, 'From: '), q.giver) : null,
                    q.where ? h('span', { class: 'rpgc-chip' }, h('em', null, 'Where: '), q.where) : null,
                    q.reward ? h('span', { class: 'rpgc-chip' }, h('em', null, 'Reward: '), q.reward) : null,
                    due(q.dueIn)) : null))));
        }
        for (const g of objectives) {
            items.push(h('h4', null, g.title));
            items.push(h('ul', { class: 'rpgc-objs' }, g.items.map(o => h('li', { class: o.status },
                h('span', { class: 'mark', 'aria-hidden': 'true' }, o.status === 'done' ? '\u2713' : o.status === 'active' ? '\u25B8' : '\u25CB'),
                h('span', { class: 'sr' }, o.status === 'done' ? 'Done: ' : o.status === 'active' ? 'In progress: ' : 'Not started: '),
                o.text))));
        }
        if (dropped.length) {
            items.push(h('div', { class: 'rpgc-status warning', role: 'status' }, `${dropped.length === 1 ? 'A quest' : dropped.length + ' quests'} left the HUD while still live. The printed name is what loads a quest\u2019s entry, so if it is not over, the story can no longer see it.`));
            items.push(h('div', { class: 'rpgc-guard' }, dropped.map(j => h('div', { class: 'item' },
                h('span', { class: 'line' }, j.name + (j.last ? ` \u2014 ${j.last}` : '')),
                h('button', { class: 'rpgc-btn', title: 'Write it back onto the Quests line of the latest reply', onclick: () => send({ type: 'quest_restore', chatId: state.chatId, name: j.name, state: j.last || null }) }, 'Put back')))));
        }
        if (finished.length) {
            const list = h('ul', { class: 'rpgc-list rpgc-journal' }, finished.map(j => h('li', null,
                h('span', { class: 'grow' }, j.name),
                h('span', { class: 'qst ' + j.cls }, j.last || 'ended'),
                j.states.length > 1 ? h('span', { class: 'path', title: 'How it moved' }, j.states.map(x => x.state || '\u2014').join(' \u2192 ')) : null)));
            const det = h('details', { class: 'rpgc-subdet' }, h('summary', null, `Journal (${finished.length})`), list);
            det.open = state.open['quest-journal'] === true;
            det.dataset.openKey = 'quest-journal'; det.addEventListener('toggle', () => { state.open['quest-journal'] = det.open; });
            items.push(det);
        }
        items.push(...chekhov);
        items.push(h('h4', null, 'Your notes'));
        if (notes.length) {
            items.push(h('ul', { class: 'rpgc-list' }, notes.map(n => h('li', { class: 'rpgc-quest' },
                h('span', { class: 'grow' }, editable(n.text, v => { if (v) send({ type: 'quest_note', chatId: state.chatId, op: 'edit', id: n.id, text: v }); }, { label: 'Quest note' })),
                h('button', { class: 'st ' + (n.state || 'open'), title: 'Cycle state', onclick: () => send({ type: 'quest_note', chatId: state.chatId, op: 'cycle', id: n.id }) }, n.state || 'open'),
                h('button', { class: 'rpgc-mini', 'aria-label': `Remove ${n.text}`, onclick: () => send({ type: 'quest_note', chatId: state.chatId, op: 'remove', id: n.id }) }, '\u2715')))));
        }
        const input = h('input', { type: 'text', placeholder: 'Add a quest note', 'aria-label': 'Add a quest note' });
        const add = () => { const v = input.value.trim(); if (!v) return; input.value = ''; send({ type: 'quest_note', chatId: state.chatId, op: 'add', text: v }); };
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
        items.push(h('div', { class: 'rpgc-add' }, input, h('button', { class: 'rpgc-btn', onclick: add }, 'Add')));
        items.push(h('p', { class: 'rpgc-note' }, 'Notes are yours and never sent to the model. Quest names are never injected either: in these engines a printed name loads its entry, so only the engine writes them.'));
        const badge = dropped.length ? `${dropped.length} dropped` : quests.length ? String(quests.length) : (notes.length ? String(notes.length) : null);
        if (!items.length) return null;
        return section('quests', 'Quests', state.open, badge, ...items);
    }
    function sysCfg() {
        const s = S();
        return (s && s.hmsSystems) || {};
    }
    function sysOf() {
        return (state.hms && state.hms.systems) || null;
    }
    function fmtSpan(min) {
        if (min === null || min === undefined || !Number.isFinite(min)) return '';
        const m = Math.max(0, Math.round(min));
        if (m < 60) return `${m}m`;
        const hh = Math.floor(m / 60);
        if (hh < 48) return `${hh}h${m % 60 ? ' ' + (m % 60) + 'm' : ''}`;
        const d = Math.floor(hh / 24);
        return `${d}d${hh % 24 ? ' ' + (hh % 24) + 'h' : ''}`;
    }
    function fmtNum(n) {
        return Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 });
    }
    function levelBar(pct, level) {
        const fill = h('i', { class: level || 'ok' });
        fill.style.width = Math.max(0, Math.min(100, pct)) + '%';
        return h('div', { class: 'rpgc-bar rpgc-lvbar', role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(pct)) }, fill);
    }
    function ladder(rank, max, recovering) {
        const cells = [];
        for (let i = 1; i <= (max || 4); i++) {
            const cls = i <= rank ? (i === max ? 'on top' : 'on') : '';
            cells.push(h('i', { class: cls }));
        }
        return h('span', { class: 'rpgc-ladder' + (recovering ? ' rec' : ''), role: 'img', 'aria-label': `stage ${rank} of ${max}` }, cells);
    }

    function renderDanger() {
        const sys = sysOf();
        if (!sys || !sys.danger || !sys.danger.length) return null;
        return h('div', { class: 'rpgc-danger', role: 'alert' },
            h('strong', null, 'Critical'),
            h('span', null, sys.danger.join(' \u00B7 ')));
    }


    const WOUND_LABEL = { raw: 'untreated', treated: 'stable, still there', healed: 'closed', permanent: 'no restoration path', cosmetic: 'cosmetic', other: '' };

    function renderBody() {
        if (state.hms && state.hms.health && state.hms.health.mode === 'read' && (sysCfg().health || {}).enabled !== false) return null;   // the Body & health card shows them
        const sys = sysOf();
        const c = (sysCfg().body) || {};
        if (!sys) return null;
        const wounds = c.wounds === false ? [] : sys.wounds;
        const conds = c.conditions === false ? [] : sys.conditions.filter(x => !x.mind);
        if (!wounds.length && !conds.length && !sys.healed.length && !sys.cleared.filter(n => !sys.conditions.some(x => x.name === n)).length) return null;
        const out = [];
        if (wounds.length) {
            out.push(h('h4', null, 'Wounds'));
            out.push(h('div', { class: 'rpgc-cards' }, wounds.map(w => h('div', { class: 'rpgc-wound ' + w.cls + (w.warn ? ' warn' : '') },
                h('div', { class: 'head' },
                    h('span', { class: 'name' }, w.name),
                    w.tag ? h('span', { class: 'tag ' + w.cls, title: WOUND_LABEL[w.cls] || '' }, w.cls === 'permanent' ? '\uD83D\uDD12 ' + w.tag : w.tag) : null),
                h('div', { class: 'meta' },
                    w.inTag === null || w.inTag === undefined ? null
                        : w.inTag < 1 ? (w.age >= 1 ? `${w.tag || 'Changed'} this turn` : 'New this turn')
                        : `${w.tag || 'This'} for ${fmtSpan(w.inTag)}`,
                    w.age !== null && w.age !== undefined && w.age >= 1 && w.age !== w.inTag ? ` \u00B7 ${fmtSpan(w.age)} old` : null,
                    w.warn ? h('span', { class: 'warn' }, /fractur|broken|break|shatter/i.test(w.name) ? ' \u00B7 a break left unset 3\u20134 days heals crooked \u2014 Permanent' : /burn|scald/i.test(w.name) ? ' \u00B7 a burn left raw this long risks infection' : ' \u00B7 untreated this long risks infection and lasting damage') : null)))));
        }
        if (conds.length) {
            out.push(h('h4', null, 'Conditions'));
            out.push(h('div', { class: 'rpgc-cards' }, conds.map(condCard)));
        }
        const gone = [...sys.healed.map(n => `${n} healed`), ...sys.cleared.filter(n => !sys.conditions.some(x => x.name === n)).map(n => `${n} cleared`)];
        if (gone.length) out.push(h('p', { class: 'rpgc-note' }, 'Since the last reply: ' + gone.join(', ') + '.'));
        return section('body', 'Body', state.open, wounds.length || conds.length ? String(wounds.length + conds.length) : null, ...out);
    }

    function condCard(cd) {
        const arrow = cd.trend === 'up' ? '\u2191 worse' : cd.trend === 'down' ? '\u2193 easing' : cd.trend === 'new' ? 'new' : null;
        return h('div', { class: 'rpgc-cond' + (cd.critical ? ' critical' : '') + (cd.recovering ? ' rec' : '') },
            h('div', { class: 'head' },
                h('span', { class: 'name' }, cd.name),
                cd.rank ? ladder(cd.rank, cd.max, cd.recovering) : null,
                arrow ? h('span', { class: 'trend ' + cd.trend }, arrow) : null),
            h('div', { class: 'meta' },
                cd.stage ? cd.stage : null,
                cd.recovering ? ' \u00B7 recovering' : null,
                cd.detail ? ` \u00B7 ${cd.detail}` : null,
                cd.inStage ? ` \u00B7 ${fmtSpan(cd.inStage)} at this stage` : null));
    }

    const MIND_WORDS = ['calm', 'uneasy', 'agitated', 'frightened', 'panicked', 'broken'];

    function renderMind() {
        const sys = sysOf();
        if (!sys) return null;
        const conds = sys.conditions.filter(x => x.mind);
        const flags = sys.flags.filter(f => f.mind);
        const sv = sys.survival;
        const tracked = sv && !sv.paused && sv.mind && sv.mind.owner === 'tracked' ? sv.mind : null;
        if (!conds.length && !flags.length && !tracked && !sys.immunities.mindDampened) return null;
        const out = [];
        if (conds.length) out.push(h('div', { class: 'rpgc-cards' }, conds.map(condCard)));
        if (flags.length) out.push(h('div', { class: 'rpgc-chips' }, flags.map(f => h('span', { class: 'rpgc-chip mind', title: f.group || 'Status' }, f.group ? h('em', null, f.group + ': ') : null, f.name + (f.detail ? ` (${f.detail})` : '')))));
        if (sys.immunities.mindDampened) out.push(h('p', { class: 'rpgc-note' }, 'Emotion Suppression is active: strong feelings are forced back to calm.'));
        if (tracked) {
            const idx = Math.max(0, MIND_WORDS.indexOf(tracked.value));
            const btns = MIND_WORDS.map((w, i) => h('button', {
                class: 'rpgc-mind-step' + (i === idx ? ' on' : '') + (i >= 4 ? ' hot' : ''),
                'aria-pressed': i === idx ? 'true' : 'false',
                title: `Set state of mind: ${w}`,
                onclick: () => send({ type: 'survival_log', chatId: state.chatId, op: 'mind', value: w })
            }, w));
            out.push(h('div', { class: 'rpgc-mind-scale', role: 'group', 'aria-label': 'State of mind' }, btns));
            out.push(h('p', { class: 'rpgc-note' },
                tracked.src === 'story' ? 'Read from the story.' : tracked.src === 'you' ? 'Set by you.' : 'No reading yet.',
                tracked.since ? ` For ${fmtSpan(tracked.since)}.` : '',
                ((sysCfg().survival || {}).tellModel !== false) ? ' The story is told your state of mind with every message while it is not calm.' : ' Only you see it; the survival clock is not telling the story.'));
        } else if (sv && sv.mind && sv.mind.owner === 'hud') {
            out.push(h('p', { class: 'rpgc-note' }, 'The HUD tracks state of mind here, so the survival clock stays out of it.'));
        }
        return section('mind', 'Mind', state.open, conds.length ? conds.map(c => c.stage ? `${c.name} \u00B7 ${c.stage}` : c.name).join(', ') : (tracked ? tracked.value : null), ...out);
    }

    const TRACK_LABEL = { fatigue: 'Fatigue', hunger: 'Hunger', thirst: 'Thirst' };
    const TRACK_SINCE = { fatigue: 'awake', hunger: 'since a meal', thirst: 'since a drink' };

    function renderSurvival() {
        const sys = sysOf();
        const c = sysCfg().survival || {};
        if (!sys || !c.enabled) return null;
        const sv = sys.survival;
        const out = [];
        if (!sv || sv.paused) {
            out.push(h('p', { class: 'rpgc-note' }, (sv && sv.reason) || 'Waiting for a HUD with a clock.'));
            return section('survival', 'Survival', state.open, 'paused', ...out);
        }
        for (const t of sv.tracks) {
            if (t.owner === 'off') continue;
            let right, bar = null;
            if (t.owner === 'immune') right = h('span', { class: 'own' }, `not needed (${t.immuneReason})`);
            else if (t.owner === 'hud') right = h('span', { class: 'own' }, `the HUD owns this: ${t.hudText}`);
            else if (t.owner === 'body') right = h('span', { class: 'own' }, 'kept by Body & health');
            else {
                right = h('span', { class: 'num' }, t.minutes < 1 ? `${t.stageName} \u00B7 just now` : `${t.stageName} \u00B7 ${fmtSpan(t.minutes)} ${TRACK_SINCE[t.id]}`);
                bar = ladder(t.stage, 4, false);
            }
            out.push(h('div', { class: 'rpgc-surv' + (t.owner === 'tracked' && t.stage >= 3 ? ' hot' : '') },
                h('span', { class: 'lbl' }, TRACK_LABEL[t.id]), bar, right));
        }
        const logBtn = (kind, label, title) => h('button', { class: 'rpgc-btn', title, onclick: () => send({ type: 'survival_log', chatId: state.chatId, op: 'add', kind }) }, label);
        out.push(h('div', { class: 'rpgc-row rpgc-surv-acts' },
            logBtn('slept', 'Slept', 'A proper sleep, logged at the current HUD time'),
            logBtn('rested', 'Rested', `A short break: takes ${c.restCreditHours || 4}h off the awake counter`),
            logBtn('ate', 'Ate', 'A real meal, logged at the current HUD time'),
            logBtn('drank', 'Drank', 'A drink, logged at the current HUD time'),
            h('button', { class: 'rpgc-mini', title: 'Undo the last thing you logged', 'aria-label': 'Undo last log entry', onclick: () => send({ type: 'survival_log', chatId: state.chatId, op: 'undo' }) }, '\u21B6')));
        if (c.askCompanion && !S().hmsCompanion) out.push(h('p', { class: 'rpgc-note' }, 'Automatic tracking rides on the side-panel block, which is switched off. Use the buttons, or turn on \u201CAsk for present characters and thoughts.\u201D'));
        const worst = Math.max(0, ...sv.tracks.filter(t => t.owner === 'tracked').map(t => t.stage));
        out.push(h('p', { class: 'rpgc-note rpgc-tells' }, c.tellModel !== false
            ? 'The story is told these with every message once they are not fine \u2014 tired, hungry, thirsty \u2014 and your state of mind once it is not calm, so it can play them. The buttons log what you did; the story reports it too.'
            : 'Only you see these. Switch on \u201CTell the story\u201D under HMS systems \u2192 Survival clock to send them.'));
        return section('survival', 'Survival', state.open, worst ? sv.tracks.filter(t => t.owner === 'tracked' && t.stage === worst).map(t => t.stageName).join(', ') : 'fine', ...out);
    }

    function renderAbilities() {
        const sys = sysOf();
        const c = sysCfg().abilities || {};
        if (!sys || c.enabled === false || (!sys.abilities.length && !(sys.attributes || []).length)) return null;
        const covers = new Set((state.world && S()?.worldCard !== false && state.world.covers) || []);
        const groups = sys.abilities.map(g => ({ ...g, items: g.items.filter(it => !(it.src && covers.has(String(it.src).toUpperCase()))) })).filter(g => g.items.length);
        if (!groups.length && !(sys.attributes || []).length) return null;
        // skills (learned: they level up or evolve) apart from traits (born with: always on); anything else after
        const SKILL_RE = /skill|abilit|martial|class|talent|craft|magic|spell|technique|art\b|arts\b|school|tradition|style/i;
        const TRAIT_RE = /trait|passive|divine protection|blessing|resistan|racial|innate|gift|nature|instinct|curse/i;
        const kindOf = (g) => TRAIT_RE.test(g.category) ? 'trait' : SKILL_RE.test(g.category) ? 'skill' : 'other';
        if (c.split !== false && groups.length > 1) {
            const order = { skill: 0, trait: 1, other: 2 };
            groups.sort((a, b) => order[kindOf(a)] - order[kindOf(b)]);
        }
        let lastKind = null;
        const out = groups.flatMap(g => [c.split !== false && kindOf(g) !== lastKind ? (lastKind = kindOf(g), h('div', { class: 'rpgc-abilkind' }, h('b', null, { skill: 'Skills', trait: 'Traits', other: 'Other' }[kindOf(g)]),
            h('small', null, { skill: ' \u2014 learned: they level up or evolve', trait: ' \u2014 born with: always on', other: ' \u2014 titles, contracts, items, roles' }[kindOf(g)]))) : null, h('div', { class: 'rpgc-abil' },
            h('h4', null, g.category),
            h('div', { class: 'rpgc-chips' }, g.items.map(it => h('span', { class: 'rpgc-chip abil', title: [it.label, it.state].filter(Boolean).join(' \u00B7 ') || null },
                it.label ? h('em', null, it.label + ': ') : null,
                it.name,
                it.level ? h('span', { class: 'lv' }, ` Lv ${it.level}`) : null,
                it.state ? h('span', { class: 'st' }, ` (${it.state})`) : null))))]);
        for (const g of (sys.attributes || [])) {
            out.push(h('div', { class: 'rpgc-abil' },
                h('h4', null, g.title.replace(/^\[/, '')),
                h('div', { class: 'rpgc-attrs' }, g.items.map(it => h('span', { class: 'rpgc-attr' }, h('b', null, it.name), h('span', null, it.value))))));
        }
        const n = groups.reduce((a, g) => a + g.items.length, 0);
        return section('abilities', 'Skills & traits', state.open, n ? String(n) : null, ...out);
    }

    function renderHmsSystemsSettings() {
        const s = S();
        if (!s.hmsSystems) s.hmsSystems = {};
        const hs = s.hmsSystems;
        const node = (path) => {
            let o = hs;
            for (const k of path.slice(0, -1)) { if (!isObj(o[k])) o[k] = {}; o = o[k]; }
            return o;
        };
        const get = (path) => node(path)[path[path.length - 1]];
        const set = (path, v) => { node(path)[path[path.length - 1]] = v; };
        const tog = (label, path, note) => toggle(label, () => get(path) !== false, v => set(path, v), note);
        const area = (label, path, note, rows = 4) => h('div', { class: 'rpgc-set' },
            h('h4', null, label),
            note ? h('p', { class: 'rpgc-note' }, note) : null,
            h('textarea', { rows: String(rows), value: get(path) || '', 'aria-label': label, onchange: (e) => { set(path, e.target.value); saveSettings(false); } }));
        const num = (label, path, min, max, note) => h('div', { class: 'rpgc-row' },
            h('span', { class: 'lbl' }, label),
            h('input', { type: 'number', min: String(min), max: String(max), value: String(get(path) ?? ''), 'aria-label': label, onchange: (e) => { const v = Number(e.target.value); if (Number.isFinite(v)) { set(path, v); saveSettings(false); } } }),
            note ? h('span', { class: 'rpgc-note' }, note) : null);
        const txt = (label, path, note) => h('div', { class: 'rpgc-row' },
            h('span', { class: 'lbl' }, label),
            h('input', { type: 'text', value: get(path) || '', 'aria-label': label, onchange: (e) => { set(path, e.target.value); saveSettings(false); } }),
            note ? h('span', { class: 'rpgc-note' }, note) : null);
        const sub = (title) => h('h4', { class: 'rpgc-subhead' }, title);
        const survOn = get(['survival', 'enabled']) === true;
        return section('s-hmssys', 'HMS systems', state.open, null,
            h('p', { class: 'rpgc-note' }, 'Everything here reads what the engine already prints. Nothing edits the HUD except the explicit repair buttons.'),
            sub('Vitals'),
            tog('Show vitals', ['vitals', 'enabled']),
            txt('Resource pools', ['vitals', 'pools'], 'HUD labels read as current/max bars.'),
            txt('Health pools', ['vitals', 'healthPools'], 'The ones that can go critical.'),
            txt('Rising-is-bad meters', ['vitals', 'invertedMeters'], 'Percent meters where high is dangerous.'),
            num('Low below (%)', ['vitals', 'lowPct'], 1, 90),
            num('Critical below (%)', ['vitals', 'criticalPct'], 1, 50),
            tog('Show damage and healing since the last reply', ['vitals', 'showDeltas']),
            sub('Body and mind'),
            tog('Show wounds', ['body', 'wounds']),
            num('Warn when a wound stays Raw (hours)', ['body', 'rawWarnHours'], 1, 2000, 'Fractures set wrong after about 72h in Re:Zero.'),
            tog('Show conditions', ['body', 'conditions']),
            area('Condition ladders', ['body', 'ladders'], 'One per line — Name: first > second > \u2026 > last. Unlisted conditions still read Mild/Moderate/Severe/Critical and Stage N.', 7),
            txt('Mind conditions', ['body', 'mindNames'], 'Conditions, status flags and bracket lines ([MENTAL COUNCIL: \u2026]) shown under Mind.'),
            txt('Labels read as conditions', ['body', 'conditionFields'], 'HUD fields beside the Condition line, like the vampire\u2019s Thirst State.'),
            sub('Abilities'),
            tog('Show abilities', ['abilities', 'enabled']),
            txt('Attributes', ['abilities', 'attributes'], 'Read as NAME value anywhere in the HUD: STR 10, DEX[+3], Academics [B +2].'),
            area('What counts as an ability', ['abilities', 'vocabulary'], 'One category per line — Category: Label, [TAG]. A plain word matches a HUD label (Skills:), [TAG] matches a bracket line ([AUTHORITY: \u2026]). Add your world\u2019s own.', 8),
            h('p', { class: 'rpgc-note' }, 'Quests have their own section: Settings \u2192 Quests.'),
            sub('People'),
            tog('Track relationships', ['relations', 'enabled'], 'Everyone you deal with: how they see you and how they feel about you.'),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Layout'), (() => {
                const sel = h('select', { 'aria-label': 'People layout', onchange: (e) => { set(['relations', 'layout'], e.target.value); saveSettings(false); render(); } },
                    h('option', { value: 'cards' }, 'Cards with bars'), h('option', { value: 'compact' }, 'Compact list'), h('option', { value: 'hearts' }, 'Hearts and stars'), h('option', { value: 'codex' }, 'Codex grid'));
                sel.value = get(['relations', 'layout']) || 'cards';
                return sel;
            })()),
            txt('Standing ladder (worst to best)', ['relations', 'ladder'], 'One label is picked each reply.'),
            txt('Neutral standing', ['relations', 'neutral'], 'Where a first meeting starts; below it counts as against you.'),
            txt('Bars', ['relations', 'bars'], 'Add \u00B1 to a bar that runs -100 to 100; the rest run 0 to 100.'),
            num('Most a bar moves in one reply', ['relations', 'maxStep'], 1, 100),
            num('People remembered', ['relations', 'keep'], 10, 300, 'The most recently seen are kept.'),
            sub('Phone'),
            tog('Phone and messages', ['comms', 'enabled'], 'Texts, calls and transfers go into the story as your turn. Contacts come from the story.'),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Kind'), (() => {
                const sel = h('select', { 'aria-label': 'Kind of device', onchange: (e) => { set(['comms', 'kind'], e.target.value); saveSettings(false); render(); } },
                    h('option', { value: 'phone' }, 'Phone — texts, calls, transfers'), h('option', { value: 'mirror' }, 'Conversation mirror — speaks to its twin'),
                    h('option', { value: 'spell' }, 'Message spell — reaches anyone you have met'), h('option', { value: 'radio' }, 'Comms radio — texts and hails'));
                sel.value = get(['comms', 'kind']) || 'phone';
                return sel;
            })()),
            txt('Your device', ['comms', 'device'], 'Leave empty to read it from your HUD or inventory. Name one for a world where it never shows there.'),
            txt('Device words', ['comms', 'deviceWords'], 'What counts as a device on the Equipment, Items or ability lines.'),
            txt('Balance labels', ['comms', 'balanceLabels'], 'The HUD line read as your balance.'),
            sub('Party'),
            tog('Track the party', ['party', 'enabled'], 'Reads party members in the scene through the side-panel block.'),
            tog('Mask: band or mode, holding the act, signature tell', ['party', 'trackMask']),
            tog('Bond: contract stage, jealousy, irritation (and affection and trust when relationships are off)', ['party', 'trackBond']),
            tog('Needs: hunger, fatigue, pain, stress', ['party', 'trackNeeds']),
            tog('Progression phase and vessel front', ['party', 'trackPhase']),
            num('Alert at level (1 slight \u2026 4 extreme)', ['party', 'alertLevel'], 1, 4),
            num('Alert when rising this many replies', ['party', 'risingTurns'], 2, 10),
            h('p', { class: 'rpgc-note' }, 'Register, band, stage and phase are read in the card\u2019s own words and never defined here. A stage or phase is only allowed to move when something with a cost happened; a skipped phase is flagged.'),
            sub('Guard'),
            txt('Carrier lines', ['carriers'], 'Lines whose printed text keeps an entry loaded. Listed first and marked when dropped. [TAG] matches bracket lines.'),
            txt('Lines that clear themselves', ['selfClearing'], 'Gone by the engine\u2019s own rules when their state ends \u2014 healed wounds, a passed condition. Shown as cleared, not dropped.'),
            sub('You'),
            tog('Tell the story when you can level up', ['you', 'tellModel'], 'When the XP the extension tracks reaches your next level, the story is told the level is there to be earned. A HUD that prints its own XP is left alone.'),
            txt('XP for each level', ['you', 'xpCurve'], 'Total XP for level 2, 3, 4\u2026 separated by commas. Used only when the HUD prints no XP of its own.'),
            sub('Injuries'),
            tog('Track injuries', ['injuries', 'enabled'], 'For HUDs that do not keep wounds, on the Re:Zero HUD\u2019s injury law: raw until tended, treated is not healed, healing takes the time its kind and severity need, a break left unset heals crooked, and a healed wound may scar. A HUD that prints its own wounds owns them, and this stands down.'),
            tog('Tell the story about them', ['injuries', 'tellModel'], 'Your injuries go with every message, so the story does not forget them two replies later.'),
            h('div', { class: 'rpgc-row' },
                h('span', { class: 'lbl' }, 'Longest wound text'),
                h('input', { type: 'number', min: '40', max: '300', value: String(typeof get(['injuries', 'maxText']) === 'number' ? get(['injuries', 'maxText']) : 80), 'aria-label': 'Longest wound text', onchange: (e) => { const v = Number(e.target.value); if (Number.isFinite(v) && e.target.value !== '') { set(['injuries', 'maxText'], Math.min(300, Math.max(40, Math.round(v)))); saveSettings(false); render(); } } }),
                h('span', { class: 'rpgc-note' }, 'How many characters a wound you add by hand may have in \u201CWhat happened\u201D (40 to 300, 80 as shipped). Longer text goes to the story too, when \u201CTell the story about them\u201D is on.')),
            sub('Survival clock'),
            h('p', { class: 'rpgc-note' }, 'For bots whose HUD does not track sleep, food, water or state of mind. It measures elapsed time from the HUD clock and tells the engine the facts; the engine decides the consequences. It stands down for anything the HUD already tracks, and for immune races.'),
            toggle('Use the survival clock', () => get(['survival', 'enabled']) === true, v => set(['survival', 'enabled'], v), 'For bots whose HUD does not track sleep, food and water: it measures time on the HUD clock and tells the story the facts. It stands down for anything the HUD already tracks.'),
            survOn ? tog('Tell the model', ['survival', 'tellModel'], 'Adds a short note of elapsed time when something is past its first stage.') : null,
            survOn ? tog('Read what you did from the story', ['survival', 'askCompanion'], 'Uses the side-panel block. Without it, log with the buttons.') : null,
            survOn ? tog('Track fatigue', ['survival', 'fatigue']) : null,
            survOn ? txt('Fatigue stages (hours awake)', ['survival', 'fatigueHours'], 'Tired, Fatigued, Exhausted, Collapsing.') : null,
            survOn ? tog('Track hunger', ['survival', 'hunger']) : null,
            survOn ? txt('Hunger stages (hours)', ['survival', 'hungerHours']) : null,
            survOn ? tog('Track thirst', ['survival', 'thirst']) : null,
            survOn ? txt('Thirst stages (hours)', ['survival', 'thirstHours']) : null,
            survOn ? num('A rest takes off (hours)', ['survival', 'restCreditHours'], 0, 24) : null,
            survOn ? tog('Track state of mind', ['survival', 'mind']) : null,
            survOn ? h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn danger', onclick: async () => {
                const res = ctx.ui.showConfirm ? await ctx.ui.showConfirm({ title: 'Clear the survival log?', message: 'Removes everything you logged by hand in this chat. What the story reported stays.', variant: 'danger', confirmLabel: 'Clear' }) : { confirmed: window.confirm('Clear the survival log for this chat?') };
                if (res?.confirmed) send({ type: 'survival_log', chatId: state.chatId, op: 'clear' });
            } }, 'Clear this chat\u2019s survival log')) : null);
    }

