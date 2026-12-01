    // ─────────── D&D, Quests settings, pop-out styling ───────────

    const DND_ABIL_LIST = [['str', 'STR', 'Strength'], ['dex', 'DEX', 'Dexterity'], ['con', 'CON', 'Constitution'], ['int', 'INT', 'Intelligence'], ['wis', 'WIS', 'Wisdom'], ['cha', 'CHA', 'Charisma']];
    const DND_SKILL_LIST = [['acrobatics', 'Acrobatics', 'dex'], ['animal', 'Animal Handling', 'wis'], ['arcana', 'Arcana', 'int'], ['athletics', 'Athletics', 'str'], ['deception', 'Deception', 'cha'], ['history', 'History', 'int'],
        ['insight', 'Insight', 'wis'], ['intimidation', 'Intimidation', 'cha'], ['investigation', 'Investigation', 'int'], ['medicine', 'Medicine', 'wis'], ['nature', 'Nature', 'int'], ['perception', 'Perception', 'wis'],
        ['performance', 'Performance', 'cha'], ['persuasion', 'Persuasion', 'cha'], ['religion', 'Religion', 'int'], ['sleight', 'Sleight of Hand', 'dex'], ['stealth', 'Stealth', 'dex'], ['survival', 'Survival', 'wis']];
    const signed = (n) => (n >= 0 ? '+' : '\u2212') + Math.abs(n);
    function hudSheetNow() { return state.hudSheet || (state.world && state.world.dndSheet) || null; }
    function dndOn() { const s = S(); return !!s && (!isObj(s.dnd) || s.dnd.enabled !== false); }
    function dndSheet() {
        const hs = hudSheetNow();
        const d0 = state.dnd;
        if (hs && (!isObj(S()?.dnd) || S().dnd.useHud !== false)) {
            // STATE IS GOD: the bot's own sheet \u2014 level, proficiency, saves and skills as it prints them.
            const base = d0 && isObj(d0.scores) ? d0 : { scores: {}, saves: {}, skills: {}, level: 1 };
            const saves = {}, skills = {};
            for (const [a] of DND_ABIL_LIST) saves[a] = hs.saves.includes(a);
            for (const [k, name] of DND_SKILL_LIST) skills[k] = hs.skills[name.toLowerCase()] || 0;
            return { ...base, level: hs.level || base.level, saves, skills, hud: true, pb: hs.pb };
        }
        const d = d0;
        if (d && isObj(d.scores)) return d;
        const s = S() || {};
        const scores = {}, saves = {}, skills = {};
        for (const [a] of DND_ABIL_LIST) { scores[a] = Number(s.classicStats?.[a]) || 10; saves[a] = false; }
        for (const [k] of DND_SKILL_LIST) skills[k] = 0;
        return { scores, saves, skills, level: Number(s.level) || 1 };
    }
    const dndProf = (level) => { const hs = hudSheetNow(); if (hs && Number.isFinite(hs.pb) && (!isObj(S()?.dnd) || S().dnd.useHud !== false)) return hs.pb; return 2 + Math.floor((Math.max(1, Math.min(20, level)) - 1) / 4); };
    const dndMod = (score) => Math.floor((Number(score) - 10) / 2);

    /** STATE IS GOD: ability scores (or modifiers) the bot's HUD prints win over the sheet. */
    function dndHudAbils() {
        const s = S();
        if (!hmsOn() || (isObj(s?.dnd) && s.dnd.useHud === false)) return {};
        const hs = hudSheetNow();
        if (hs && hs.mods && Object.keys(hs.mods).length) {
            const out = {};
            for (const [id, v] of Object.entries(hs.mods)) out[id] = { mod: v, text: (v >= 0 ? '+' : '') + v };
            return out;
        }
        const sys = sysOf();
        const out = {};
        for (const g of (sys && sys.attributes) || []) {
            for (const it of g.items || []) {
                const name = String(it.name || '').toLowerCase();
                const hit = DND_ABIL_LIST.find(([id, short, long]) => name === short.toLowerCase() || name === long.toLowerCase() || name === id);
                if (!hit || out[hit[0]]) continue;
                const v = String(it.value || '').trim();
                if (/^[+-]\d+$/.test(v)) out[hit[0]] = { mod: Number(v), text: v };
                else if (/^\d+$/.test(v)) out[hit[0]] = { score: Number(v), mod: dndMod(Number(v)), text: v };
            }
        }
        return out;
    }
    function dndAbilMod(sheet, hud, id) { return hud[id] ? hud[id].mod : dndMod(sheet.scores[id]); }

    function dndSave(mut) {
        const sheet = JSON.parse(JSON.stringify(dndSheet()));
        mut(sheet);
        state.dnd = sheet;
        send({ type: 'dnd_set', chatId: state.chatId, sheet });
        render();
    }

    state.dndRoll = state.dndRoll || { what: 'skill:perception', adv: 'none', bonus: 0, dc: '', count: 1, sides: 20 };
    function dndDoRoll() {
        const s = S();
        const r = state.dndRoll;
        const sheet = dndSheet();
        const hud = dndHudAbils();
        const prof = dndProf(sheet.level);
        const bonus = Number(r.bonus) || 0;
        const dc = Number(r.dc) > 0 ? Number(r.dc) : null;
        const d = (n) => Math.floor(Math.random() * n) + 1;
        let roll;
        if (r.what === 'dice') {
            const n = Math.max(1, Math.min(100, Number(r.count) || 1)), sd = Math.max(2, Math.min(1000, Number(r.sides) || 20));
            const rolls = Array.from({ length: n }, () => d(sd));
            const sum = rolls.reduce((a, b) => a + b, 0);
            roll = { formula: `${n}d${sd}`, rolls, total: sum + bonus, label: `${n}d${sd}`, breakdown: `${n}d${sd} (${rolls.join(' + ')})${bonus ? ` ${signed(bonus)} bonus` : ''}` };
        } else {
            const [kind, id] = r.what.split(':');
            const rolls = r.adv === 'none' ? [d(20)] : [d(20), d(20)];
            const kept = r.adv === 'adv' ? Math.max(...rolls) : r.adv === 'dis' ? Math.min(...rolls) : rolls[0];
            let abil, label, profPart = 0;
            if (kind === 'skill') {
                const sk = DND_SKILL_LIST.find(x => x[0] === id) || DND_SKILL_LIST[11];
                abil = sk[2]; label = `a ${sk[1]} check (${abil.toUpperCase()})`;
                profPart = (sheet.skills[sk[0]] || 0) * prof;
            } else if (kind === 'save') {
                abil = id; label = `a ${id.toUpperCase()} saving throw`;
                profPart = sheet.saves[id] ? prof : 0;
            } else if (kind === 'init') { abil = 'dex'; label = 'initiative'; }
            else { abil = id; label = `a ${id.toUpperCase()} check`; }
            const mod = dndAbilMod(sheet, hud, abil);
            const parts = [`d20 ${kept}${rolls.length > 1 ? ` (${rolls.join(' / ')}, ${r.adv === 'adv' ? 'advantage' : 'disadvantage'})` : ''}${kept === 20 ? ', natural 20' : kept === 1 ? ', natural 1' : ''}`, `${abil.toUpperCase()} ${signed(mod)}${hud[abil] ? ' (HUD)' : ''}`];
            if (profPart) parts.push(`${profPart === 2 * prof ? 'expertise' : 'proficiency'} ${signed(profPart)}`);
            if (bonus) parts.push(`bonus ${signed(bonus)}`);
            roll = { formula: '1d20', rolls, total: kept + mod + profPart + bonus, label, breakdown: parts.join(' ') };
        }
        if (dc) { roll.dc = dc; roll.outcome = roll.total >= dc ? 'success' : 'failure'; }
        s.lastDiceRoll = { ...roll, chatId: state.chatId, timestamp: Date.now() };
        saveSettings();
    }

    function dndRoller() {
        const s = S();
        if (s.showDiceDisplay === false) return null;
        const r = state.dndRoll;
        const what = h('select', { 'aria-label': 'What to roll', onchange: (e) => { r.what = e.target.value; render(); } },
            h('optgroup', { label: 'Skills' }, DND_SKILL_LIST.map(([id, name, ab]) => h('option', { value: `skill:${id}` }, `${name} (${ab.toUpperCase()})`))),
            h('optgroup', { label: 'Ability checks' }, DND_ABIL_LIST.map(([id, short, long]) => h('option', { value: `check:${id}` }, `${long} check`))),
            h('optgroup', { label: 'Saving throws' }, DND_ABIL_LIST.map(([id, short, long]) => h('option', { value: `save:${id}` }, `${long} save`))),
            h('optgroup', { label: 'Other' }, h('option', { value: 'init:dex' }, 'Initiative'), h('option', { value: 'dice' }, 'Plain dice')));
        what.value = r.what;
        const adv = h('select', { 'aria-label': 'Advantage', onchange: (e) => { r.adv = e.target.value; } },
            h('option', { value: 'none' }, 'Normal'), h('option', { value: 'adv' }, 'Advantage'), h('option', { value: 'dis' }, 'Disadvantage'));
        adv.value = r.adv;
        const num = (label, key, attrs) => h('label', { class: 'rpgc-dnd-num' }, h('span', null, label),
            h('input', { type: 'number', value: String(r[key] ?? ''), 'aria-label': label, ...attrs, onchange: (e) => { r[key] = e.target.value; } }));
        const roll = s.lastDiceRoll && (!s.lastDiceRoll.chatId || s.lastDiceRoll.chatId === state.chatId) ? s.lastDiceRoll : null;
        return h('div', { class: 'rpgc-dnd-roller' },
            h('div', { class: 'rpgc-dnd-roll' },
                what,
                r.what === 'dice' ? h('span', { class: 'rpgc-dice' },
                    h('input', { type: 'number', min: '1', max: '100', value: String(r.count), 'aria-label': 'Number of dice', onchange: (e) => { r.count = e.target.value; } }), 'd',
                    h('input', { type: 'number', min: '2', max: '1000', value: String(r.sides), 'aria-label': 'Sides per die', onchange: (e) => { r.sides = e.target.value; } })) : adv,
                num('Bonus', 'bonus', { step: '1' }), num('DC', 'dc', { min: '0', placeholder: '\u2014' }),
                h('button', { class: 'rpgc-btn primary', onclick: dndDoRoll }, 'Roll')),
            roll ? h('div', { class: 'rpgc-dnd-result', role: 'status' },
                h('b', null, String(roll.total)),
                h('span', null, roll.label ? ` ${roll.label}: ${roll.breakdown}` : ` ${roll.formula}`),
                roll.dc ? h('span', { class: 'rpgc-chip ' + (roll.outcome === 'success' ? 'ok' : 'hot') }, `DC ${roll.dc} \u2014 ${roll.outcome}`) : null,
                h('button', { class: 'rpgc-mini', 'aria-label': 'Clear roll', onclick: () => { s.lastDiceRoll = null; saveSettings(); } }, '\u2715')) : null,
            h('p', { class: 'rpgc-note' }, roll ? 'This roll goes into your next reply.' : 'Your roll goes into your next reply, with its whole sum.'));
    }

    function renderDnd() {
        if (!dndOn() || !state.chatId) return null;
        const sheet = dndSheet();
        const hud = dndHudAbils();
        const prof = dndProf(sheet.level);
        const abils = h('div', { class: 'rpgc-dnd-abils' }, DND_ABIL_LIST.map(([id, short, long]) => {
            const fromHud = hud[id];
            const mod = dndAbilMod(sheet, hud, id);
            const save = h('input', { type: 'checkbox', 'aria-label': `Proficient in ${long} saves` });
            save.checked = !!sheet.saves[id];
            if (sheet.hud) save.disabled = true;
            save.addEventListener('change', () => dndSave(x => { x.saves[id] = save.checked; }));
            return h('div', { class: 'rpgc-dnd-abil' + (fromHud ? ' hud' : ''), title: fromHud ? `From the WORLD STATE HUD: ${fromHud.text}` : long },
                h('span', { class: 'ab' }, short, fromHud ? h('span', { class: 'rpgc-imm-src' }, 'HUD') : null),
                h('span', { class: 'mod' }, signed(mod)),
                fromHud ? h('span', { class: 'score' }, fromHud.score ? String(fromHud.score) : 'mod') : h('span', { class: 'score' },
                    h('button', { class: 'rpgc-mini', 'aria-label': `Lower ${long}`, onclick: () => dndSave(x => { x.scores[id] = Math.max(1, x.scores[id] - 1); }) }, '\u2212'),
                    S()?.dnd?.uncapped ? h('input', { type: 'number', class: 'rpgc-dnd-num', min: '1', max: '999', value: String(sheet.scores[id]), 'aria-label': long, onchange: (e) => { const v = Math.round(Number(e.target.value)); if (Number.isFinite(v)) dndSave(x => { x.scores[id] = Math.max(1, Math.min(999, v)); }); } })
                        : h('span', null, String(sheet.scores[id])),
                    h('button', { class: 'rpgc-mini', 'aria-label': `Raise ${long}`, onclick: () => dndSave(x => { x.scores[id] = Math.min(S()?.dnd?.uncapped ? 999 : 30, x.scores[id] + 1); }) }, '+')),
                h('label', null, save, 'Save ' + signed(mod + (sheet.saves[id] ? prof : 0))));
        }));
        const PROF_LABEL = ['\u2014', 'Prof', 'Expert'];
        const skills = h('div', { class: 'rpgc-dnd-skills' }, DND_SKILL_LIST.map(([id, name, ab]) => {
            const p = sheet.skills[id] || 0;
            const total = dndAbilMod(sheet, hud, ab) + p * prof;
            return h('div', { class: 'rpgc-dnd-skill' },
                h('span', { class: 'md' }, signed(total)),
                h('span', { class: 'nm' }, name, h('span', { class: 'ab' }, ` ${ab.toUpperCase()}`)),
                h('button', { class: 'rpgc-mini p' + p, disabled: sheet.hud ? true : null, 'aria-label': `${name}: ${['not proficient', 'proficient', 'expertise'][p]}`, title: sheet.hud ? 'From the HUD\u2019s D&D sheet' : 'Not proficient \u2192 proficient \u2192 expertise',
                    onclick: () => dndSave(x => { x.skills[id] = ((x.skills[id] || 0) + 1) % 3; }) }, PROF_LABEL[p]));
        }));
        const passive = 10 + dndAbilMod(sheet, hud, 'wis') + (sheet.skills.perception || 0) * prof;
        return section('dnd', 'D&D', state.open, `Lv ${sheet.level} \u00B7 prof ${signed(prof)}`,
            dndRoller(),
            h('div', { class: 'rpgc-row' },
                h('span', { class: 'lbl' }, 'Level'),
                h('button', { class: 'rpgc-mini', 'aria-label': 'Lower level', disabled: sheet.hud ? true : null, onclick: () => dndSave(x => { x.level = Math.max(1, x.level - 1); }) }, '\u2212'),
                h('b', null, String(sheet.level)),
                h('button', { class: 'rpgc-mini', 'aria-label': 'Raise level', disabled: sheet.hud ? true : null, onclick: () => dndSave(x => { x.level = Math.min(30, x.level + 1); }) }, '+'),
                h('span', { class: 'rpgc-note' }, `Proficiency ${signed(prof)} \u00B7 Passive Perception ${passive}`)),
            abils,
            (() => { const d = h('details', { class: 'rpgc-dnd-skillbox' }, h('summary', null, 'Skills'), skills); d.open = !!state.open['dnd-skills']; d.dataset.openKey = 'dnd-skills'; d.addEventListener('toggle', () => { state.open['dnd-skills'] = d.open; }); return d; })(),
            sheet.hud ? h('p', { class: 'rpgc-note' }, `Read from the HUD\u2019s D&D character sheet${hudSheetNow().klass ? ` (${hudSheetNow().klass})` : ''}: level, proficiency, saves and skills are the bot\u2019s own.`)
                : Object.keys(hud).length ? h('p', { class: 'rpgc-note' }, 'Scores marked HUD come from the WORLD STATE and cannot be changed here.') : null);
    }

    function renderDndSettings() {
        const s = S();
        const D = () => (s.dnd = isObj(s.dnd) ? s.dnd : {});
        const es = s.encounterSettings;
        if (!isObj(es.dnd)) es.dnd = { deathSaves: true, crits: true, massiveDamage: true, obedienceRolls: true };
        const on = D().enabled !== false;
        const dt = (label, key, note) => toggle(label, () => es.dnd[key] !== false, v => { es.dnd[key] = v; }, note);
        return section('s-dnd', 'D&D', closedByDefault('s-dnd'), on ? 'on' : 'off',
            h('p', { class: 'rpgc-note' }, 'Everything D&D in one place: your sheet (ability scores, saving throws, the 18 skills, proficiency from your level), the roller, and turn-based fights. Switch it off and all of it leaves the panel \u2014 the Turn-based fight button too.'),
            toggle('D&D', () => D().enabled !== false, v => { D().enabled = v; }, 'Off hides the D&D card, the roller and Turn-based fights.'),
            on ? toggle('The roller', () => s.showDiceDisplay !== false, v => { s.showDiceDisplay = v; }, 'Checks, saves, skills and initiative with your modifiers, advantage or disadvantage and a DC. The whole sum goes into your next reply.') : null,
            on ? toggle('Use the HUD\u2019s scores when it prints them', () => D().useHud !== false, v => { D().useHud = v; }, 'STATE IS GOD: where the bot\u2019s HUD prints STR, DEX and the rest, the sheet reads them instead of your own numbers.') : null,
            on ? h('p', { class: 'rpgc-note' }, 'Each chat keeps its own sheet. A chat that has none starts from the stats you set before.') : null,
            on ? h('h4', null, 'Turn-based fights') : null,
            on ? h('p', { class: 'rpgc-note' }, 'Initiative order, attack rolls against AC, damage dice, saving throws, spell slots and death saves. Every die is rolled by the extension and HP is applied here; the model narrates the numbers and plans what the other side does next.') : null,
            on ? dt('Death saving throws', 'deathSaves', 'Party members at 0 HP roll each turn: three successes stabilise, three failures kill.') : null,
            on ? dt('Critical hits', 'crits', 'A natural 20 doubles the damage dice.') : null,
            on ? dt('Massive damage', 'massiveDamage', 'Damage past 0 HP equal to max HP kills outright.') : null,
            on ? dt('Companions roll to obey', 'obedienceRolls', 'An irritated or distrustful companion may do it their own way.') : null,
            on ? toggle('Companions may question orders', () => es.companionsMayRefuse !== false, v => { es.companionsMayRefuse = v; }, 'An order is a request: a companion answers it as their card and current mood say.') : null,
            on ? toggle('Let the model think each combat turn', () => !!es.combatThinking, v => { es.combatThinking = v; }, 'Sharper tactics, slower turns.') : null,
            on ? h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Messages of history'),
                h('input', { type: 'number', min: '1', max: '50', value: String(es.historyDepth || 8), 'aria-label': 'Messages of chat history a fight reads', onchange: (e) => { es.historyDepth = Math.max(1, parseInt(e.target.value, 10) || 8); e.target.value = String(es.historyDepth); saveSettings(false); } })) : null,
            ...(on ? narrativeRows('Combat narration', es.combatNarrative) : []),
            ...(on ? narrativeRows('Aftermath narration', es.summaryNarrative) : []),
            on ? promptArea('Combat prose rules ({userName} works here)', 'customCombatNarrativePrompt', 'Built-in prose rules') : null);
    }

    function renderQuestSettings() {
        const s = S();
        if (!isObj(s.hmsSystems)) s.hmsSystems = {};
        const Q = () => (s.hmsSystems.quests = isObj(s.hmsSystems.quests) ? s.hmsSystems.quests : {});
        return section('s-quests', 'Quests', closedByDefault('s-quests'), s.showQuests === false ? 'off' : null,
            h('p', { class: 'rpgc-note' }, 'Everything about quests in one place. In HMS chats the Quests line on the HUD decides which quests exist; the extension reads it, keeps the details and the journal, and never invents a quest.'),
            toggle('Show the Quests panel', () => s.showQuests !== false, v => { s.showQuests = v; }, 'In HMS chats and classic chats alike.'),
            toggle('Ask for quest details', () => Q().details !== false, v => { Q().details = v; }, 'Objective, progress, giver, where, deadline and reward, carried in the side-panel block. HMS chats.'),
            toggle('Track the plot', () => Q().plot !== false, v => { Q().plot = v; }, 'Where the main story stands, and its open threads \u2014 moved or resolved as the story goes. Kept apart from quests.'),
            toggle('Track objectives', () => Q().objectives !== false, v => { Q().objectives = v; }, 'What you are trying to do right now, as the story sets it. You can add your own; those stay with you and are not sent.'),
            toggle('Keep a journal of quests that left the HUD', () => Q().journal !== false, v => { Q().journal = v; }, 'Finished, failed and dropped quests stay readable; a quest that vanishes while active is flagged.'),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Quest line labels'),
                h('input', { type: 'text', value: Q().labels || '', 'aria-label': 'Quest line labels', onchange: (e) => { Q().labels = e.target.value; saveSettings(false); } })),
            h('div', { class: 'rpgc-set' }, h('h4', null, 'Quest states'),
                h('p', { class: 'rpgc-note' }, 'class: words. Classes active, closing, done, ended, failed, hidden colour the badges; a quest leaving the HUD while active or closing is flagged.'),
                h('textarea', { rows: '4', value: Q().states || '', 'aria-label': 'Quest states', onchange: (e) => { Q().states = e.target.value; saveSettings(false); } })));
    }

    // ── the pop-out window wears Lumiverse's own look: its styles, fonts, variables and theme ──
    function syncPopoutLook(win) {
        if (!win || win.closed) return;
        const pd = win.document;
        try {
            if (!pd.getElementById('rpgc-host-base')) {
                const base = pd.createElement('base'); base.id = 'rpgc-host-base'; base.href = ((typeof window !== 'undefined' && window.location && window.location.origin) || '') + '/';
                pd.head.prepend(base);
                const sheets = [];
                for (const n of document.querySelectorAll('link[rel~="stylesheet"], style')) {
                    if (n.tagName === 'LINK') { const l = pd.createElement('link'); l.rel = 'stylesheet'; l.href = n.href; sheets.push(l); continue; }
                    let css = n.textContent || '';
                    if (!css && n.sheet) { try { css = [...n.sheet.cssRules].map(r => r.cssText).join('\n'); } catch { css = ''; } }
                    if (css) { const st = pd.createElement('style'); st.textContent = css; sheets.push(st); }
                }
                for (const sh of (document.adoptedStyleSheets || [])) {
                    try { const st = pd.createElement('style'); st.textContent = [...sh.cssRules].map(r => r.cssText).join('\n'); sheets.push(st); } catch { /* cross-origin */ }
                }
                const own = pd.createElement('style'); own.id = 'rpgc-own'; own.textContent = CSS;
                for (const sh of sheets) pd.head.appendChild(sh);
                pd.head.appendChild(own);   // ours last, so the panel's own rules win
            }
            const src = document.documentElement, dst = pd.documentElement;
            for (const a of [...src.attributes]) if (a.name === 'class' || a.name === 'style' || a.name.startsWith('data-')) dst.setAttribute(a.name, a.value);
            if (document.body) pd.body.className = document.body.className;
            const cs = getComputedStyle(src);
            let vars = '';
            for (let i = 0; i < cs.length; i++) { const p = cs[i]; if (p.startsWith('--')) vars += `${p}:${cs.getPropertyValue(p)};`; }
            const bs = document.body ? getComputedStyle(document.body) : null;
            let v = pd.getElementById('rpgc-host-vars');
            if (!v) { v = pd.createElement('style'); v.id = 'rpgc-host-vars'; pd.head.appendChild(v); }
            v.textContent = `:root{${vars}color-scheme:${cs.colorScheme || 'normal'};}
html,body{height:100%!important;margin:0;overflow:hidden!important;}
body{background:${bs ? bs.backgroundColor : '#111'};color:${bs ? bs.color : '#ddd'};font-family:${bs ? bs.fontFamily : 'system-ui, sans-serif'};font-size:${bs ? bs.fontSize : '14px'};}
#rpgc-pop-scroll{position:fixed!important;inset:0!important;zoom:1!important;overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;outline:none;}
#rpgc-pop-scroll > .rpgc{max-width:860px;margin:0 auto;zoom:var(--lumiverse-ui-scale, 1);}`;
        } catch (e) { state.status = { kind: 'warning', text: `The pop-out window could not copy Lumiverse\u2019s look: ${e?.message || e}` }; }
    }

    // ─────────── You, Magic, Modules, bug report, mini panel ───────────

    function youOf() { return (state.hms && state.hms.you) || null; }
    function magicOf() { return (state.hms && state.hms.magic) || null; }
    const LEVEL_WORDS = ['none', 'slight', 'moderate', 'high', 'extreme'];

    function renderYou() {
        const y = youOf();
        const c = sysCfg().you || {};
        const vc = sysCfg().vitals || {};
        const sys = sysOf();
        const showYou = !!y && c.enabled !== false;
        const showVitals = !!sys && vc.enabled !== false;
        if (!showYou && !showVitals) return null;
        const out = [];
        if (showYou) {
            const top = h('div', { class: 'rpgc-you-head' },
                y.mood ? h('span', { class: 'rpgc-chip' }, h('em', null, 'Mood: '), y.mood) : null,
                y.stress !== null && y.stress !== undefined ? h('span', { class: 'rpgc-chip' + (y.stress >= 3 ? ' hot' : '') }, h('em', null, 'Stress: '), LEVEL_WORDS[y.stress]) : null,
                y.balance ? h('span', { class: 'rpgc-chip' }, h('em', null, y.balance.label + ': '), y.balance.value) : null);
            if (top.childNodes.length) out.push(top);
        }
        // The body: the HUD's pools with what the last reply changed, then its meters. One place, not two.
        if (showVitals) {
            for (const v of sys.vitals) {
                const d = v.delta;
                out.push(h('div', { class: 'rpgc-vital ' + v.level },
                    h('div', { class: 'head' },
                        h('span', { class: 'lbl' }, v.label),
                        h('span', { class: 'num' }, `${fmtNum(v.cur)} / ${fmtNum(v.max)}`),
                        d ? h('span', { class: 'delta ' + (d < 0 ? 'down' : 'up'), title: 'Change since the last reply' }, (d > 0 ? '+' : '\u2212') + fmtNum(Math.abs(d))) : null),
                    levelBar(v.pct, v.level)));
            }
            for (const m of sys.meters) {
                out.push(h('div', { class: 'rpgc-vital ' + m.level },
                    h('div', { class: 'head' }, h('span', { class: 'lbl' }, m.label), h('span', { class: 'num' }, `${fmtNum(m.pct)}%`), m.stage ? h('span', { class: 'stage' }, m.stage) : null),
                    levelBar(m.pct, m.level)));
            }
        } else if (showYou) {
            for (const v of y.vitals || []) out.push(h('div', { class: 'rpgc-vital ' + v.level }, h('div', { class: 'head' }, h('span', { class: 'lbl' }, v.label), h('span', { class: 'num' }, `${fmtNum(v.cur)} / ${fmtNum(v.max)}`)), levelBar(v.pct, v.level)));
        }
        let x = {};
        if (showYou) {
            // the same breakpoints as the Body card's sanity words (below 40 is Breaking, below 20 Insane)
            if (y.sanity !== null && y.sanity !== undefined) out.push(h('div', { class: 'rpgc-vital ' + (y.sanity < 20 ? 'critical' : y.sanity < 40 ? 'low' : 'ok') }, h('div', { class: 'head' }, h('span', { class: 'lbl' }, 'Sanity'), h('span', { class: 'num' }, `${y.sanity} / 100`)), levelBar(y.sanity, y.sanity < 20 ? 'critical' : y.sanity < 40 ? 'low' : 'ok')));
            x = y.xp || {};
            // QA-3: XP taken down to 0 by hand keeps its row, its empty meter and its buttons
            if (x.mode === 'hud' || x.total || x.level || x.adjusted) {
                const lv = x.level || x.derivedLevel;
                const span = x.mode === 'hud' ? x.max : (x.nextAt ? x.nextAt - (x.prevAt || 0) : null);
                const into = x.mode === 'hud' ? x.total : x.total - (x.prevAt || 0);
                out.push(h('div', { class: 'rpgc-vital' + (x.levelUp ? ' levelup' : '') },
                    h('div', { class: 'head' }, h('span', { class: 'lbl' }, lv ? `Level ${lv}` : 'Experience'), h('span', { class: 'num' }, span ? `${fmtNum(into)} / ${fmtNum(span)} XP` : `${fmtNum(x.total)} XP`),
                        x.levelUp ? h('span', { class: 'rpgc-chip levelup' }, 'level-up ready') : null),
                    span ? levelBar(Math.max(0, Math.min(100, into / span * 100)), 'ok') : null,
                    x.lastGain ? h('p', { class: 'rpgc-note' }, `Last: +${x.lastGain.xp}${x.lastGain.why ? ' \u2014 ' + x.lastGain.why : ''}`) : null,
                    x.mode === 'tracked' ? h('div', { class: 'rpgc-row' }, h('span', { class: 'rpgc-note' }, 'Adjust:'),
                        [-100, -10, 10, 100].map(dd => h('button', { class: 'rpgc-mini', 'aria-label': `${dd > 0 ? 'Add' : 'Remove'} ${Math.abs(dd)} XP`, onclick: () => send({ type: 'xp_adjust', chatId: state.chatId, delta: dd }) }, (dd > 0 ? '+' : '') + dd))) : null));
            }
        }
        // Wounds and conditions have their own card; repeat them here only when that card is off.
        const bc = sysCfg().body || {};
        if (sys && bc.enabled === false) {
            const conds = (sys.conditions || []).map(cd => cd.stage ? `${cd.name} (${cd.stage})` : cd.name);
            const wounds = (sys.wounds || []).map(w => w.name + (w.tag ? ` \u2014 ${w.tag}` : ''));
            if (conds.length || wounds.length) out.push(h('p', { class: 'rpgc-note' }, [...wounds, ...conds].join(' \u00B7 ')));
        }
        if (showVitals) for (const n of sys.notes) out.push(h('p', { class: 'rpgc-note' }, n));
        if (showYou && y.equipment) {
            // M5: the "Equipment:" label of the HUD line is its own span (the small-caps label of R1 You); the visible text is unchanged
            const eq = /^(\s*equipment\s*:)([\s\S]*)$/i.exec(y.equipment);
            out.push(h('p', { class: 'rpgc-note' }, ...(eq ? [h('span', { class: 'lbl' }, eq[1]), eq[2]] : [y.equipment])));
        }
        if (showYou) out.push(...renderCarried(y));
        if (!out.length) return null;
        const worst = showVitals ? sys.vitals.find(v => v.health) : null;
        return section('you', 'You', state.open, x.levelUp ? 'level-up ready' : ((showYou && y.mood) || (worst ? `${worst.label} ${Math.round(worst.pct)}%` : null)), ...out);
    }

    // Where everyone stands, from the latest reply that said so (Settings → Chat and panel extras → Map).
    // a map drawn by the backend (numbers and escaped names only), in the world's card colours
    function mapBox(svg, vars, label) {
        const box = h('div', { class: 'rpgc-map', role: 'img', 'aria-label': label || 'Map' });
        box.innerHTML = svg;
        // the chat palette's variables; the panel's rules put the theme's tokens over them and draw the box (D17)
        if (vars) box.setAttribute('style', vars);
        return box;
    }
    function viewBanked(key) {
        if (state.mapView && state.mapView.key === key) { state.mapView = null; render(); return; }
        send({ type: 'mapbank_view', chatId: state.chatId, key });
    }
    // The map bank: every room drawn in this world, so a place is drawn once.
    function renderMapBank() {
        const bank = state.hms && state.hms.mapBank;
        if (!bank || !bank.rooms || !bank.rooms.length) return null;
        const n = bank.rooms.length;
        const det = h('details', { class: 'rpgc-subdet' }, h('summary', null, `\uD83D\uDDC2\uFE0F Map bank \u2014 ${n} room${n === 1 ? '' : 's'} in this world`),
            h('p', { class: 'rpgc-note' }, 'Every room the story has drawn here is kept for this world, so a place is drawn once \u2014 coming back, or a new chat with the same bot, uses the saved room and spends no tokens drawing it. Forget a room and the story draws it fresh the next time you are there.'),
            h('ul', { class: 'rpgc-list' }, bank.rooms.map(r => h('li', { style: 'display:block' },
                h('div', { class: 'rpgc-row', style: 'gap:6px;flex-wrap:nowrap' },
                    h('span', { style: 'flex:1;min-width:0' }, h('b', null, r.name), r.place && r.place !== r.name ? h('span', { class: 'rpgc-note' }, ` \u00B7 ${r.place}`) : null, r.w ? h('span', { class: 'rpgc-note' }, ` \u00B7 ${r.w}\u00D7${r.h}`) : null),
                    r.here ? h('span', { class: 'rpgc-chip' }, 'you are here') : null,
                    h('button', { class: 'rpgc-mini', 'aria-label': `${state.mapView && state.mapView.key === r.key ? 'Hide' : 'View'} ${r.name}`, onclick: () => viewBanked(r.key) }, state.mapView && state.mapView.key === r.key ? 'Hide' : 'View'),
                    h('button', { class: 'rpgc-mini', title: 'Forget it: the story draws it fresh next time', 'aria-label': `Forget ${r.name}`, onclick: () => send({ type: 'mapbank_edit', chatId: state.chatId, op: 'forget', key: r.key }) }, '\u2715')),
                state.mapView && state.mapView.key === r.key ? mapBox(state.mapView.svg, state.mapView.vars, `Saved map of ${r.name}`) : null))),
            h('div', { class: 'rpgc-row' },
                bank.chatRoom ? h('button', { class: 'rpgc-btn', title: 'The room you are in, as it is in this chat now, becomes the bank\u2019s drawing of the place', onclick: () => send({ type: 'mapbank_edit', chatId: state.chatId, op: 'save' }) }, 'Save this room as it is now') : null,
                h('button', { class: 'rpgc-btn danger', onclick: async () => {
                    const res = ctx.ui.showConfirm ? await ctx.ui.showConfirm({ title: 'Clear the map bank?', message: 'Every saved room of this world is forgotten. The story draws each one again when you are there with the map on.', variant: 'danger', confirmLabel: 'Clear' }) : { confirmed: true };
                    if (res?.confirmed) send({ type: 'mapbank_edit', chatId: state.chatId, op: 'clear' });
                } }, 'Clear this world\u2019s bank')));
        det.open = !!state.open.mapbank; det.addEventListener('toggle', () => { state.open.mapbank = det.open; });
        return det;
    }
    function renderMap() {
        const m = state.hms && state.hms.map;
        const bankEl = renderMapBank();
        const bld = renderBuilding();
        const view = bld && (state.mapMode === 'building' || !m) ? 'building' : 'room';
        const switcher = bld && m ? h('div', { class: 'rpgc-row rpgc-filters', role: 'group', 'aria-label': 'Map view' },
            [['room', 'This room'], ['building', 'Whole building']].map(([k, l]) => h('button', { class: 'rpgc-btn' + (k === view ? ' primary' : ''), 'aria-pressed': k === view ? 'true' : 'false', onclick: () => { state.mapMode = k; render(); } }, l))) : null;
        if (view === 'building') return section('map', 'Map', state.open, (state.hms.buildings && state.hms.buildings.name) || null, switcher, ...bld, bankEl);
        if (!m) return bankEl ? section('map', 'Map', state.open, null, h('p', { class: 'rpgc-note' }, 'No positions in the latest replies.'), bankEl) : null;
        const box = mapBox(m.svg, m.vars, m.name ? `Map of ${m.name}` : 'Map');
        const col = { you: '#e8b030', ally: '#3fae6a', foe: '#e05050', other: '#9a9ab0' };
        const me = (m.pos || []).find(p => p.side === 'you');
        const dist = (p) => (me && p !== me ? Math.max(Math.abs(p.x - me.x), Math.abs(p.y - me.y)) : null);
        const legend = h('div', { class: 'rpgc-chips', style: 'justify-content:center;margin-top:4px' }, (m.pos || []).map(p => { const k = dist(p);
            return h('span', { class: 'rpgc-chip', title: p.note || '' }, h('span', { class: 'rpgc-map-dot', style: `background:${col[p.side] || col.other}` }),
                `${p.name} (${p.x},${p.y})${k === null ? '' : k === 1 ? ' \u00B7 next to you' : ` \u00B7 ${k} sq`}`); }));
        return section('map', 'Map', state.open, m.name || null, switcher, box, legend,
            m.latest ? null : h('p', { class: 'rpgc-note' }, 'From an earlier reply: the latest one did not say where everyone stands.'), bankEl);
    }

    // ─────────── Atlas: the bot's location book as a map you can walk through ───────────
    // the level's colour: the theme's status text colours (red, amber, green), amber leaning red for "watched"
    const SURV = { full: ['var(--hud-danger-text)', '\uD83D\uDCF9', 'covered, no blind spot'], watched: ['color-mix(in srgb, var(--hud-warn-text) 55%, var(--hud-danger-text))', '\uD83D\uDCF9', 'watched'], partial: ['var(--hud-warn-text)', '\uD83D\uDCF9', 'blind spots'], blind: ['var(--hud-ok-text)', '\uD83D\uDD76\uFE0F', 'no cameras'], unknown: ['var(--hud-text-2)', '\uD83D\uDCF9', 'see notes'] };
    function survBadge(sv) {
        if (!sv || !SURV[sv.level]) return null;
        const [c, ic, lbl] = SURV[sv.level];
        return h('span', { class: 'rpgc-survbadge', style: `color:${c}`, title: sv.text || lbl }, ic, ' ', lbl);
    }
    function floorRank(label, name) {
        const t = String(label || '').toLowerCase(), n = String(name || '').toLowerCase();
        if (!t) return /roof/.test(n) ? 99 : /basement|cellar/.test(n) ? -1 : null;
        const nums = { basement: -1, ground: 0, first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8 };
        const hits = Object.keys(nums).filter(k => new RegExp(`\\b${k}\\b`).test(t)).map(k => nums[k]);
        if (/\bfloor|basement|storey|level\b/.test(t) && hits.length) return hits.reduce((a, b) => a + b, 0) / hits.length;
        return null;
    }
