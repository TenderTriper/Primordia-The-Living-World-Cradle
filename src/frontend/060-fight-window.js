    // ─────────── encounter window ───────────

    let encModal = null;
    const ENV_HUES = { forest: 125, dungeon: 265, desert: 40, cave: 28, city: 215, ruins: 35, snow: 200, water: 195, castle: 285, wasteland: 22, plains: 85, mountains: 220, swamp: 100, volcanic: 8, spaceship: 190, mansion: 330 };
    const TIME_LIGHT = { dawn: 30, day: 34, dusk: 24, twilight: 20, night: 14 };

    function openEncounter(kind) {
        if (!state.chatId) return;
        if (encModal) return;
        if (kind === 'dnd' || kind === 'narrative') state.encKind = kind;
        else if (!state.encounterActive) state.encKind = 'dnd';
        try {
            hideWide();
            encModal = ctx.ui.showModal({ title: state.encounterActive ? 'Fight' : state.encKind === 'narrative' ? 'Narrative fight (legacy)' : 'Turn-based fight', width: 780, maxHeight: 880, persistent: true });
        } catch (e) {
            state.status = { kind: 'error', text: `Could not open the fight window: ${e?.message || e}` };
            render();
            return;
        }
        encModal.root.classList.add('rpgc', 'rpgc-enc');
        encModal.onDismiss(() => { encModal = null; state.encounterNotice = null; });
        state.encounterFor = state.chatId;
        state.showHistory = false;
        renderEncounter();
        send({ type: 'encounter_get', chatId: state.chatId });
    }

    // the window belongs to one chat: a chat change closes it (the fight itself goes on in its own chat; H2J-8)
    function closeEncounterWindow() {
        try { if (encModal) encModal.dismiss(); } catch { /* ignore */ }
        encModal = null;
        state.encounterFor = null;
        state.showHistory = false;
    }

    function hpBar(hp, max, enemy) {
        const pct = Math.max(0, Math.min(100, (Number(hp) / (Number(max) || 1)) * 100)) || 0;
        const fill = h('i');
        fill.style.width = pct + '%';
        fill.style.backgroundColor = enemy ? mixColor('#6b1d1d', '#d9534f', pct / 100) : mixColor(S().statBarColorLow, S().statBarColorHigh, pct / 100);
        return h('div', { class: 'rpgc-bar', role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': String(max || 0), 'aria-valuenow': String(hp || 0) }, fill);
    }

    function encLog(enc) {
        const box = h('div', { class: 'rpgc-enc-log', role: 'log', 'aria-live': 'polite' },
            (enc.entries || []).map(e => h('div', { class: e.type || '' }, e.type === 'player' ? `You: ${e.text}` : e.type === 'roll' ? `\uD83C\uDFB2 ${e.text}` : e.type === 'order' ? `\u2192 Order to ${e.text}` : e.type === 'intel' ? `\uD83D\uDD0D ${e.text}` : e.text,
                e.outcome ? h('span', { class: 'rpgc-outcome ' + e.outcome }, e.outcome === 'fail' ? 'failed' : e.outcome) : null)));
        setTimeout(() => { box.scrollTop = box.scrollHeight; }, 0);
        return box;
    }

    function encSend(payload) {
        state.encPick = null;
        state.encounterNotice = null;
        state.encounterBusy = true;
        renderEncounter();
        send({ chatId: state.encounterFor || state.chatId, ...payload });
    }

    /** Why nothing came of what was pressed. */
    const encNotice = () => (state.encounterNotice ? h('div', { class: 'rpgc-status warning', role: 'status' }, state.encounterNotice) : null);

    function renderEncounterStart() {
        const es = S().encounterSettings;
        const combat = { ...es.combatNarrative };
        const framingIn = h('textarea', { placeholder: 'Leave empty to fight whoever is hostile in the scene. Or describe it: "Garfiel challenges you to a sparring match", "bandits ambush the carriage"…', 'aria-label': 'Describe the fight', style: 'min-height:64px' });
        const summary = { ...es.summaryNarrative };
        const rows = (title, obj) => [
            h('h4', null, title),
            selectRow('Tense', obj.tense, TENSES, v => { obj.tense = v; }),
            selectRow('Person', obj.person, PERSONS, v => { obj.person = v; }),
            selectRow('Narration', obj.narration, NARRATIONS, v => { obj.narration = v; }),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Point of view'), h('input', { type: 'text', 'aria-label': 'Point of view', value: obj.pov || 'narrator', onchange: (e) => { obj.pov = e.target.value.trim() || 'narrator'; } }))
        ];
        return [
            encNotice(),
            state.encKind === 'narrative'
                ? h('p', { class: 'rpgc-note' }, 'Narrative window (legacy): turns and menus, and the model judges each action. It uses your narrative style, fate dice and difficulty from Settings \u2192 Fights.')
                : h('p', { class: 'rpgc-note' }, 'D&D rules: initiative, attack rolls against AC, damage dice, saving throws, spell slots and death saves. The extension rolls every die and applies the numbers; the model narrates them.'),
            h('p', null, 'The game master reads the recent scene, your trackers and the present characters, then sets up the fight. If nobody in the scene is hostile, it tells you instead of inventing an enemy. The aftermath is posted to the chat when it ends.'),
            h('h4', null, 'What is the fight? (optional)'),
            framingIn,
            ...rows('Combat narration', combat),
            ...rows('Aftermath narration', summary),
            h('div', { class: 'rpgc-row', style: 'margin-top:8px' },
                h('button', { class: 'rpgc-btn primary', onclick: () => { encSend({ type: 'encounter_start', system: state.encKind === 'narrative' ? 'narrative' : 'dnd', framing: framingIn.value.trim(), narrative: { combatNarrative: combat, summaryNarrative: summary } }); } }, 'Start the fight'),
                h('button', { class: 'rpgc-btn', onclick: () => encModal && encModal.dismiss() }, 'Cancel'))
        ];
    }

    // ─────────── Combat v2: categories, orders, Check, Guard, Flee ───────────

    const COMBAT_TABS = [['physical', 'Physical'], ['magical', 'Magical'], ['abilities', 'Abilities & skills'], ['items', 'Items']];
    const THREAT_LABEL = { trivial: 'looks trivial', weaker: 'looks weaker', even: 'looks evenly matched', stronger: 'looks stronger', overwhelming: 'looks overwhelming' };

    function combatOptionsOf(f, isPlayerView, enc) {
        if (enc.system === 'dnd') {
            const me = isPlayerView ? ((enc.combatStats || {}).party || []).find(m => m && m.isPlayer) || {} : f;
            const sl = me.slots || {};
            return {
                physical: (me.attacks || []).map(a => ({ name: a.name, type: 'single-target', cost: `${a.toHit >= 0 ? '+' : ''}${a.toHit} \u00B7 ${a.damage}`, note: a.note })),
                magical: (me.spells || []).map(sp => ({ name: sp.name, type: sp.heal ? (sp.aoe ? 'self' : 'ally') : (sp.aoe ? 'aoe' : 'single-target'),
                    cost: sp.level ? `L${sp.level}${sl[sp.level] ? ` (${sl[sp.level][0]}/${sl[sp.level][1]})` : ''}` : 'cantrip', note: [sp.save ? `${sp.save.toUpperCase()} save DC ${sp.dc}` : sp.attack !== null ? `+${sp.attack} to hit` : null, sp.damage || sp.heal].filter(Boolean).join(' \u00B7 '),
                    empty: sp.level > 0 && (!sl[sp.level] || sl[sp.level][0] <= 0) })),
                abilities: (me.abilities || []).map(o => typeof o === 'string' ? { name: o, type: 'single-target' } : o),
                items: isPlayerView ? (enc.playerActions?.items || []) : (me.items || [])
            };
        }
        const pa = isPlayerView ? (enc.playerActions || {}) : f;
        const out = {};
        for (const [k] of COMBAT_TABS) {
            if (k === 'items') { out.items = (Array.isArray(pa.items) ? pa.items : []).filter(Boolean); continue; }
            out[k] = (Array.isArray(pa[k]) ? pa[k] : []).filter(Boolean).map(o => typeof o === 'string' ? { name: o, type: 'single-target' } : o);
        }
        // A save from before categories carries one flat list; it reads as physical.
        if (!out.physical.length && !out.magical.length && !out.abilities.length && Array.isArray(pa.attacks)) {
            out.physical = pa.attacks.filter(Boolean).map(o => typeof o === 'string' ? { name: o, type: 'single-target' } : o);
        }
        return out;
    }

    function encKey(n) { return String(n || '').trim().toLowerCase(); }

    function mpBar(f) {
        if (!Number(f.maxMp)) return null;
        const pct = Math.max(0, Math.min(100, (Number(f.mp) / Number(f.maxMp)) * 100));
        const i = h('i', { class: 'mp' }); i.style.width = pct + '%';
        return h('div', { class: 'rpgc-bar rpgc-mpbar', role: 'meter', 'aria-label': `${f.name} MP`, 'aria-valuenow': String(Math.round(pct)) }, i);
    }

    function fighterCard(f, enemy, enc) {
        enc = enc || {};
        const down = Number(f.hp) <= 0;
        const sprite = String(f.sprite || '').trim();
        const shortSprite = sprite && [...sprite].length <= 3;
        const statuses = (Array.isArray(f.statuses) ? f.statuses : []).filter(x => x && (x.emoji || x.name));
        const key = encKey(f.name);
        const intel = enemy && enc.intel ? (enc.intel[key] || []) : [];
        const tele = enemy && enc.intents && enc.intents[key] ? enc.intents[key].telegraph : null;
        const revealedPower = intel.find(x => x.kind === 'power');
        const order = !enemy && !f.isPlayer ? (state.encOrders || {})[f.name] : null;
        return h('div', { class: 'rpgc-fighter' + (down ? ' down' : '') + (enemy ? ' foe' : '') },
            h('div', { class: 'rpgc-fighter-head' },
                enemy && shortSprite ? h('span', { class: 'sprite', 'aria-hidden': 'true' }, sprite) : null,
                h('span', null, f.name || '?'),
                !enemy && f.isPlayer ? h('span', { class: 'you' }, 'You') : null,
                enemy && f.threat ? h('span', { class: 'rpgc-chip threat ' + f.threat, title: 'How they look to you. A Check can tell you more.' }, THREAT_LABEL[f.threat] || f.threat) : null),
            hpBar(f.hp, f.maxHp, enemy),
            h('span', { class: 'hp' }, `${f.hp ?? '?'} / ${f.maxHp ?? '?'} HP${Number(f.maxMp) ? ` \u00B7 ${f.mp ?? '?'} / ${f.maxMp} MP` : ''}${f.dead ? ' \u00B7 dead' : f.stable ? ' \u00B7 stable' : down ? ' \u00B7 down' : ''}`,
                enc.system === 'dnd' && f.ac !== undefined ? h('span', { class: 'rpgc-ac', title: 'Armor Class' }, `AC ${f.ac}`) : null),
            enc.system === 'dnd' && down && !enemy && !f.dead && !f.stable ? h('span', { class: 'rpgc-deathsaves', 'aria-label': `death saves ${f.death?.s || 0} successes ${f.death?.f || 0} failures` },
                '\u2713'.repeat(f.death?.s || 0), h('span', { class: 'off' }, '\u25CB'.repeat(3 - (f.death?.s || 0))), ' ', h('span', { class: 'fail' }, '\u2717'.repeat(f.death?.f || 0)), h('span', { class: 'off' }, '\u25CB'.repeat(3 - (f.death?.f || 0)))) : null,
            enc.system === 'dnd' && f.slots && Object.keys(f.slots).length ? h('span', { class: 'power' }, 'Slots ' + Object.entries(f.slots).map(([lv, v]) => `L${lv} ${v[0]}/${v[1]}`).join(' \u00B7 ')) : null,
            ['feats', 'hax', 'counters'].some(k => Array.isArray(f[k]) && f[k].length) ? h('div', { class: 'rpgc-intel' }, ['feats', 'hax', 'counters'].flatMap(k => (f[k] || []).map(x => h('span', { class: 'rpgc-chip intel ' + (k === 'feats' ? 'power' : k === 'hax' ? 'weakness' : 'resist') }, h('em', null, k.replace(/s$/, '') + ': '), x)))) : null,
            mpBar(f),
            (!enemy && f.power) || revealedPower ? h('span', { class: 'power' }, revealedPower ? revealedPower.text : f.power) : null,
            statuses.length ? h('div', { class: 'rpgc-chips' }, statuses.map(x => { const ic = hudIconEl(hudEffectIcon(x.name), 16); return h('span', { class: 'rpgc-chip', title: x.duration ? `${x.duration} turn(s) left` : '' }, ic ? [ic, ` ${x.name || ''}`] : `${x.emoji || ''} ${x.name || ''}`.trim()); })) : null,
            tele && !down ? h('div', { class: 'telegraph', title: 'What they seem to be doing' }, tele) : null,
            intel.length ? h('div', { class: 'rpgc-intel' }, intel.map(k => {
                const usable = ['weakness', 'tell', 'intent', 'resist'].includes(k.kind) && !down && !state.encounterBusy;
                return h(usable ? 'button' : 'span', {
                    class: 'rpgc-chip intel ' + k.kind,
                    title: usable ? 'Act on this — pick how, and you get the advantage it honestly gives' : k.kind,
                    onclick: usable ? () => { state.encExploit = { target: f.name, fact: `${k.kind}: ${k.text}` }; state.encPick = null; state.encOrderFor = null; renderEncounter(); } : null
                }, h('em', null, k.kind + ': '), k.text);
            })) : null,
            enemy && (f.description || (sprite && !shortSprite)) ? h('span', { class: 'desc' }, [f.description, sprite && !shortSprite ? sprite : ''].filter(Boolean).join(' \u00B7 ')) : null,
            !enemy && !f.isPlayer && !down ? h('div', { class: 'rpgc-order' },
                order ? h('span', { class: 'o' }, `Ordered: ${order.text}`) : h('span', { class: 'o own' }, 'Own judgment'),
                order ? h('button', { class: 'rpgc-mini', 'aria-label': `Cancel the order to ${f.name}`, onclick: () => { delete state.encOrders[f.name]; renderEncounter(); } }, '\u2715') : null,
                h('button', { class: 'rpgc-btn', disabled: state.encounterBusy ? true : null, title: `Tell ${f.name} what to do this round`, onclick: () => { state.encOrderFor = f.name; state.encPick = null; state.encExploit = null; renderEncounter(); } }, 'Order')) : null);
    }

    /** Sends the player's action with every pending order, then clears the orders. */
    function sendAct(act) {
        const orders = Object.entries(state.encOrders || {}).map(([member, o]) => ({ member, text: o.text, plan: o.plan || null }));
        state.encOrders = {};
        state.encExploit = null;
        state.encOrderFor = null;
        encSend({ type: 'encounter_action', act: { ...act, orders } });
    }

    /**
     * Target choice for one option. `actor` is null for the player, or an ally's name when
     * building an order; `done` receives the finished sentence and the chosen target.
     */
    function pickTarget(enc, actor, verb, type, done) {
        const cs = enc.combatStats || {};
        const alive = (l) => (l || []).filter(x => x && Number(x.hp) > 0);
        const self = actor ? 'themself' : 'myself';
        if (type === 'aoe') return done(`${verb} on all enemies`, 'all enemies');
        if (type === 'self') return done(`${verb} on ${self}`, actor || 'yourself');
        const opts = [];
        if (type === 'ally') {
            opts.push([actor || 'yourself', actor ? actor : 'Yourself']);
            for (const m of alive(cs.party)) if (!m.isPlayer && m.name !== actor) opts.push([m.name, m.name]);
            if (actor) { const p = alive(cs.party).find(m => m.isPlayer); if (p) opts.push([p.name, `${p.name} (you)`]); }
        } else {
            for (const e of alive(cs.enemies)) opts.push([e.name, e.name]);
        }
        state.encPick = { verb, allowAll: type === 'both', opts, done };
        renderEncounter();
    }

    function targetPickerView() {
        const p = state.encPick;
        return h('div', { class: 'rpgc-enc-actions' },
            h('span', { class: 'lbl' }, `${p.verb}: choose a target`),
            p.allowAll ? h('button', { class: 'rpgc-btn', onclick: () => { const d = p.done; state.encPick = null; d(`${p.verb} on all enemies`, 'all enemies'); } }, 'All enemies') : null,
            p.opts.map(([val, label]) => h('button', { class: 'rpgc-btn', onclick: () => { const d = p.done; state.encPick = null; d(val === 'yourself' ? `${p.verb} on myself` : `${p.verb} on ${val}`, val); } }, label)),
            h('button', { class: 'rpgc-btn', onclick: () => { state.encPick = null; renderEncounter(); } }, 'Back'));
    }

    /** One category's option buttons, for the player or for an ally being given an order. */
    function optionButtons(enc, options, tab, actor, onDone) {
        const list = options[tab] || [];
        if (tab === 'items') {
            return list.map(it => h('button', { class: 'rpgc-btn', onclick: () => pickTarget(enc, actor, `Use ${String(it).replace(/\s*x\d+\s*$/i, '')}`, 'ally', (t, target) => onDone({ text: t, kind: 'item', target })) }, String(it)));
        }
        const shown = list.length ? list : (tab === 'physical' ? [{ name: actor ? 'Attack' : 'Attack with what I have', type: 'single-target' }] : []);
        return shown.map(o => h('button', {
            class: 'rpgc-btn', title: [o.type, o.cost, o.note].filter(Boolean).join(' \u00B7 '), disabled: o.empty ? true : null,
            onclick: () => pickTarget(enc, actor, `${tab === 'magical' ? 'Cast' : tab === 'physical' && enc.system === 'dnd' ? 'Attack with' : 'Use'} ${o.name}`, String(o.type || 'single-target').toLowerCase(), (t, target) => onDone({ text: t, kind: tab, target, use: o.name }))
        }, o.name, o.cost ? h('span', { class: 'cost' }, ` ${o.cost}`) : null));
    }

    function categoryMenu(enc, options, actor, onDone, tabKey) {
        const tabs = COMBAT_TABS.filter(([k]) => k === 'physical' || (options[k] && options[k].length))
            .map(([k, l]) => [k, enc.system === 'dnd' ? ({ physical: 'Attack', magical: 'Spells' }[k] || l) : l]);
        const cur = tabs.some(([k]) => k === state[tabKey]) ? state[tabKey] : tabs[0][0];
        return [
            h('div', { class: 'rpgc-enc-tabs', role: 'tablist' }, tabs.map(([k, label]) => h('button', {
                class: 'rpgc-btn' + (k === cur ? ' primary' : ''), role: 'tab', 'aria-selected': k === cur ? 'true' : 'false',
                onclick: () => { state[tabKey] = k; renderEncounter(); }
            }, label, k !== 'physical' && options[k] ? h('span', { class: 'n' }, ` ${options[k].length}`) : null))),
            h('div', { class: 'rpgc-enc-actions' }, optionButtons(enc, options, cur, actor, onDone))
        ];
    }

    function combatActions(enc) {
        const cs = enc.combatStats || {};
        const out = [];
        if (state.encPick) { out.push(targetPickerView()); return out; }
        if (state.encCheck) {
            const alive = (l) => (l || []).filter(x => x && Number(x.hp) > 0);
            const go = (target, text) => { state.encCheck = false; sendAct({ text: text || `Check ${target}: study it closely`, kind: 'check', target }); };
            const other = h('input', { type: 'text', placeholder: 'Something else', 'aria-label': 'What to check', style: 'flex:1;min-width:0' });
            other.addEventListener('keydown', (e) => { if (e.key === 'Enter' && other.value.trim()) { e.preventDefault(); go(other.value.trim()); } });
            out.push(h('div', { class: 'rpgc-enc-actions' }, h('span', { class: 'lbl' }, 'Check what?'),
                alive(cs.enemies).map(e => h('button', { class: 'rpgc-btn', onclick: () => go(e.name) }, e.name)),
                alive(cs.party).filter(m => !m.isPlayer).map(m => h('button', { class: 'rpgc-btn', title: 'Read an ally: how they are really doing', onclick: () => go(m.name) }, m.name)),
                h('button', { class: 'rpgc-btn', title: 'Terrain, cover, hazards, ways out', onclick: () => go('the surroundings', 'Check the surroundings: terrain, cover, hazards and ways out') }, 'The room / terrain')));
            out.push(h('div', { class: 'rpgc-row' }, other, h('button', { class: 'rpgc-btn', onclick: () => { if (other.value.trim()) go(other.value.trim()); } }, 'Check it'), h('button', { class: 'rpgc-btn', onclick: () => { state.encCheck = false; renderEncounter(); } }, 'Back')));
            out.push(h('p', { class: 'rpgc-note rpgc-fieldhint' }, 'For example: the door, her sword, the ceiling.'));
            return out;
        }
        if (state.encOrderFor) {
            const ally = (cs.party || []).find(m => m && m.name === state.encOrderFor);
            if (!ally) { state.encOrderFor = null; return combatActions(enc); }
            out.push(h('div', { class: 'rpgc-enc-orderhead' }, h('strong', null, `Order for ${ally.name}`),
                h('span', { class: 'rpgc-note' }, S().encounterSettings?.companionsMayRefuse === false ? 'They will carry it out in their own style.' : 'A request: they may hesitate, improvise or refuse, as their character and mood decide.')));
            out.push(...categoryMenu(enc, combatOptionsOf(ally, false, enc), ally.name, (a) => {
                state.encOrders = state.encOrders || {};
                state.encOrders[ally.name] = { text: a.text, plan: { action: a.kind === 'physical' ? 'attack' : a.kind === 'magical' ? 'spell' : a.kind, use: a.use || null, target: a.target || null } };
                state.encOrderFor = null;
                renderEncounter();
            }, 'encOrderTab'));
            const custom = h('input', { type: 'text', placeholder: 'Or give your own order…', 'aria-label': `Custom order for ${ally.name}` });
            const give = () => { const v = custom.value.trim(); if (!v) return; state.encOrders[ally.name] = { text: v }; state.encOrderFor = null; renderEncounter(); };
            custom.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); give(); } });
            out.push(h('div', { class: 'rpgc-row' }, custom, h('button', { class: 'rpgc-btn', onclick: give }, 'Give order'), h('button', { class: 'rpgc-btn', onclick: () => { state.encOrderFor = null; renderEncounter(); } }, 'Back')));
            return out;
        }
        const options = combatOptionsOf(null, true, enc);
        if (state.encExploit) {
            const ex = state.encExploit;
            out.push(h('div', { class: 'rpgc-enc-orderhead' }, h('strong', null, `Act on what you know about ${ex.target}`), h('span', { class: 'rpgc-note' }, ex.fact)));
            const done = (a) => sendAct({ ...a, text: `${a.text}, acting on what I learned (${ex.fact})`, target: ex.target, exploit: `${ex.target} — ${ex.fact}` });
            // The target is already chosen: every option goes straight at them.
            const tabs = COMBAT_TABS.filter(([k]) => k !== 'items' && (k === 'physical' || (options[k] && options[k].length)));
            out.push(h('div', { class: 'rpgc-enc-actions' }, tabs.flatMap(([k]) => (options[k].length ? options[k] : [{ name: 'Attack with what I have' }]).map(o =>
                h('button', { class: 'rpgc-btn', onclick: () => done({ text: `${k === 'magical' ? 'Cast' : 'Use'} ${o.name} on ${ex.target}`, kind: k }) }, o.name)))));
            out.push(h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn', onclick: () => { state.encExploit = null; renderEncounter(); } }, 'Back')));
            return out;
        }
        const me = (cs.party || []).find(m => m && m.isPlayer);
        if (enc.system === 'dnd' && me && Number(me.hp) <= 0) {
            out.push(h('div', { class: 'rpgc-status error', role: 'status' }, me.dead ? 'You are dead.' : me.stable ? 'You are down but stable. Your allies fight on.' : `You are dying. Death saves: ${me.death?.s || 0} \u2713 ${me.death?.f || 0} \u2717. Each round you roll one on your turn.`));
            if (!me.dead) out.push(h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn primary', onclick: () => sendAct({ text: 'Hold on', kind: 'deathsave' }) }, me.stable ? 'Wait' : 'Hold on (roll the round)')));
            return out;
        }
        out.push(...categoryMenu(enc, options, null, sendAct, 'encTab'));
        const downAllies = enc.system === 'dnd' ? (cs.party || []).filter(m => m && !m.isPlayer && Number(m.hp) <= 0 && !m.dead && !m.stable) : [];
        out.push(h('div', { class: 'rpgc-enc-tactics' },
            h('button', { class: 'rpgc-btn', title: 'Spend the round studying something: an enemy, an ally, the room, or anything you name', onclick: () => { state.encCheck = true; renderEncounter(); } }, 'Check'),
            enc.system === 'dnd'
                ? h('button', { class: 'rpgc-btn', title: 'Attacks against you have disadvantage until your next turn', onclick: () => sendAct({ text: 'Dodge', kind: 'guard' }) }, 'Dodge')
                : h('button', { class: 'rpgc-btn', title: 'Brace, or cover an ally, instead of attacking', onclick: () => pickTarget(enc, null, 'Guard', 'ally', (t, target) => sendAct({ text: target === 'yourself' ? 'Guard: brace and defend myself' : `Guard: cover ${target}`, kind: 'guard', target })) }, 'Guard'),
            downAllies.map(a => h('button', { class: 'rpgc-btn', title: `Medicine check DC 10 to stabilise ${a.name}`, onclick: () => sendAct({ text: `Help ${a.name}: stabilise them`, kind: 'help', target: a.name }) }, `Stabilise ${a.name}`)),
            h('button', { class: 'rpgc-btn danger', title: 'Try to escape. Risky: they may be faster, cut you off, or follow.', onclick: async () => {
                const res = ctx.ui.showConfirm ? await ctx.ui.showConfirm({ title: 'Try to flee?', message: 'Escape is judged by speed, distance and terrain. You may get away, be pursued, be cut off, or leave someone behind — and enemies may strike as you turn.', confirmLabel: 'Flee' }) : { confirmed: window.confirm('Try to flee? It is risky.') };
                if (res?.confirmed) sendAct({ text: 'Flee: break away and try to escape with the party', kind: 'flee' });
            } }, 'Flee')));
        const custom = h('input', { type: 'text', placeholder: 'Do or say something else…', 'aria-label': 'Custom action' });
        const sendCustom = () => { const v = custom.value.trim(); if (v) sendAct({ text: v, kind: 'custom' }); };
        custom.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendCustom(); } });
        out.push(h('div', { class: 'rpgc-row' }, custom, h('button', { class: 'rpgc-btn primary', onclick: sendCustom }, 'Act')));
        const orders = Object.entries(state.encOrders || {});
        if (orders.length) out.push(h('p', { class: 'rpgc-note' }, 'Orders go with your next action: ' + orders.map(([m, o]) => `${m} \u2192 ${o.text}`).join(' \u00B7 ')));
        return out;
    }

    function renderEncounterCombat(enc, busy) {
        const cs = enc.combatStats || { party: [], enemies: [] };
        const out = [];
        if (cs.environment) out.push(h('div', { class: 'rpgc-enc-env' }, cs.environment));
        if (enc.system === 'dnd' && Array.isArray(enc.initiative)) out.push(h('div', { class: 'rpgc-initiative', 'aria-label': 'Initiative order' },
            h('b', null, `Round ${enc.round || 1}`), ...enc.initiative.map(i => {
                const c = [...(cs.party || []), ...(cs.enemies || [])].find(x => x && x.name === i.name);
                return h('span', { class: 'slot' + (c && (c.dead || Number(c.hp) <= 0) ? ' out' : '') + (c && c.isPlayer ? ' you' : '') }, `${i.name} ${i.total}`);
            })));
        out.push(h('div', { class: 'rpgc-enc-side' }, h('h4', null, 'Enemies'), h('div', { class: 'rpgc-enc-grid' }, (cs.enemies || []).map(e => fighterCard(e, true, enc)))));
        out.push(h('div', { class: 'rpgc-enc-side' }, h('h4', null, 'Your side'), h('div', { class: 'rpgc-enc-grid' }, (cs.party || []).map(m => fighterCard(m, false, enc)))));
        out.push(encLog(enc));
        if (enc.error) {
            out.push(h('div', { class: 'rpgc-status error', role: 'alert' }, enc.error));
            out.push(h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn primary', onclick: () => encSend({ type: 'encounter_retry' }) }, 'Try again')));
        } else if (busy) {
            out.push(h('div', { class: 'rpgc-status busy', role: 'status' }, 'The game master is working out what happens…'));
        } else {
            out.push(encNotice(), ...combatActions(enc));
        }
        out.push(h('div', { class: 'rpgc-row', style: 'margin-top:4px' },
            h('button', { class: 'rpgc-btn', disabled: busy ? true : null, onclick: async () => {
                if (!(enc.log || []).length) {
                    const r0 = ctx.ui.showConfirm ? await ctx.ui.showConfirm({ title: 'Close the fight?', message: 'No rounds have been played yet, so there is nothing to write an aftermath about. The fight is closed and nothing is posted.', confirmLabel: 'Close fight' }) : { confirmed: window.confirm('No rounds played yet. Close the fight without posting anything?') };
                    if (r0?.confirmed) { send({ type: 'encounter_abandon', chatId: state.encounterFor || state.chatId }); encModal && encModal.dismiss(); }
                    return;
                }
                const res = ctx.ui.showConfirm ? await ctx.ui.showConfirm({ title: 'End the fight now?', message: 'The game master writes the aftermath from what happened so far and posts it to the chat.', confirmLabel: 'End and summarize' }) : { confirmed: window.confirm('End the fight now and post the aftermath?') };
                if (res?.confirmed) encSend({ type: 'encounter_conclude', result: 'concluded early' });
            } }, 'End fight'),
            pastFightsBtn(),
            h('button', { class: 'rpgc-btn danger', disabled: busy ? true : null, onclick: async () => {
                const res = ctx.ui.showConfirm ? await ctx.ui.showConfirm({ title: 'Abandon the fight?', message: 'Nothing is posted to the chat and the fight is discarded.', variant: 'danger', confirmLabel: 'Abandon' }) : { confirmed: window.confirm('Abandon the fight without a summary?') };
                if (res?.confirmed) { send({ type: 'encounter_abandon', chatId: state.encounterFor || state.chatId }); encModal && encModal.dismiss(); }
            } }, 'Abandon')));
        return out;
    }

    function pastFightsBtn() {
        return h('button', { class: 'rpgc-btn', onclick: () => { send({ type: 'encounter_history', chatId: state.encounterFor || state.chatId }); state.showHistory = true; renderEncounter(); } }, 'Past fights');
    }

    // The engine's result words as the player reads them (H2S-12): 'escaped' is the enemies running, 'fled' is you getting away.
    const ENC_RESULT_WORDS = { escaped: 'they got away', fled: 'you got away' };

    function historyView() {
        const logs = state.encHistory || [];
        return [
            h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn', onclick: () => { state.showHistory = false; renderEncounter(); } }, 'Back')),
            logs.length ? logs.slice().reverse().map(lg => h('details', { class: 'rpgc-sec' },
                h('summary', null, h('span', { class: 'rpgc-sec-title' }, `${new Date(lg.at).toLocaleString()} — ${ENC_RESULT_WORDS[lg.result] || lg.result || 'ended'}`)),
                h('div', { class: 'rpgc-body' },
                    h('div', { class: 'rpgc-enc-log' }, (lg.log || []).map(e => h('div', null, h('div', { class: 'player' }, e.action), h('div', null, e.result), e.roll ? h('div', { class: 'roll' }, `\uD83C\uDFB2 ${e.roll.formula}: ${e.roll.value} — ${e.roll.band}`) : null))),
                    lg.summary ? h('p', { class: 'rpgc-note' }, lg.summary) : null)))
                : h('p', { class: 'rpgc-note' }, 'No past fights in this chat yet.')
        ];
    }

    function renderEncounter() {
        if (!encModal) return;
        if (state.showHistory) { encModal.root.replaceChildren(h('div', { class: 'rpgc-enc-stage' }, historyView())); return; }
        const enc = state.encounter;
        const busy = !!state.encounterBusy;
        let content;
        if (!enc) {
            content = busy ? [h('div', { class: 'rpgc-status busy', role: 'status' }, 'Setting up the fight…')] : renderEncounterStart();
        } else if (enc.phase === 'starting') {
            content = enc.error
                ? [h('div', { class: 'rpgc-status error', role: 'alert' }, enc.error), h('div', { class: 'rpgc-row' },
                    h('button', { class: 'rpgc-btn primary', onclick: () => encSend({ type: 'encounter_retry' }) }, 'Try again'),
                    h('button', { class: 'rpgc-btn', onclick: () => { send({ type: 'encounter_abandon', chatId: state.encounterFor || state.chatId }); encModal && encModal.dismiss(); } }, 'Cancel'))]
                : [h('div', { class: 'rpgc-status busy', role: 'status' }, 'Setting up the fight…')];
        } else if (enc.phase === 'combat') {
            content = renderEncounterCombat(enc, busy);
        } else if (enc.phase === 'ending') {
            content = [encLog(enc), enc.error
                ? h('div', null, h('div', { class: 'rpgc-status error', role: 'alert' }, enc.error), h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn primary', onclick: () => encSend({ type: 'encounter_retry' }) }, 'Try again')))
                : h('div', { class: 'rpgc-status busy', role: 'status' }, 'Writing the aftermath…')];
        } else {
            const label = ENC_RESULT_WORDS[enc.result] || String(enc.result || 'Over');
            content = [
                h('div', { class: 'rpgc-enc-result' }, label.charAt(0).toUpperCase() + label.slice(1)),
                encLog(enc),
                h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn primary', onclick: () => { send({ type: 'encounter_dismiss', chatId: state.encounterFor || state.chatId }); encModal && encModal.dismiss(); } }, 'Close'))
            ];
        }
        const stage = h('div', { class: 'rpgc-enc-stage' }, content);
        const sn = enc?.combatStats?.styleNotes || {};
        const hue = ENV_HUES[String(sn.environmentType || '').toLowerCase()];
        if (hue !== undefined) {
            const light = TIME_LIGHT[String(sn.timeOfDay || '').toLowerCase()] ?? 26;
            stage.style.background = `linear-gradient(165deg, hsla(${hue}, 45%, ${light}%, .38), transparent 75%)`;
        }
        encModal.root.replaceChildren(stage);
        const kindTitle = ((enc && enc.system) || state.encKind) === 'narrative' ? 'Narrative fight (legacy)' : 'Turn-based fight';
        try { encModal.setTitle(enc && enc.phase === 'combat' ? `${kindTitle} · round ${(enc.log || []).length + 1}` : kindTitle); } catch { /* older host */ }
    }


