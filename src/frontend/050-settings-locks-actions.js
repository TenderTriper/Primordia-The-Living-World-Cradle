    // ─────────── settings view ───────────

    // Which connection fights, the tracker, chapter summaries, portrait prompts and the Test zone run on.
    function requestConnections() {
        state.connReq = true;
        send({ type: 'list_connections' });
    }
    function connectionPicker(s) {
        if (!state.connections && !state.connReq) requestConnections();
        const c = state.connections;
        const cur = typeof s.sideConnection === 'string' && s.sideConnection ? s.sideConnection : 'chat';
        const opts = [['chat', 'Same as my chat (recommended)'], ['default', 'Lumiverse’s default connection']];
        if (c && c.available) {
            for (const x of c.list) opts.push([x.id, `${x.name}${x.model ? ' — ' + x.model : ''}${x.isDefault ? ' (default)' : ''}`]);
        }
        if (cur !== 'chat' && cur !== 'default' && !opts.some(o => o[0] === cur)) {
            opts.push([cur, c ? 'A connection that no longer exists' : 'Loading…']);
        }
        const sel = h('select', { 'aria-label': 'Connection for side calls', onchange: (e) => { s.sideConnection = e.target.value; saveSettings(); } },
            opts.map(([v, t]) => h('option', { value: v }, t)));
        sel.value = cur;
        const reload = h('button', { class: 'rpgc-btn', title: 'Reload the list of connections', 'aria-label': 'Reload the list of connections', onclick: requestConnections }, '↻');
        let note;
        if (c && !c.available) note = 'This Lumiverse version cannot list connections, so only the first two choices are offered.';
        else if (c && !c.list.length) note = 'You have no connections yet. Add one in Lumiverse’s Connections panel.';
        else if (cur === 'chat') note = 'Fights, the tracker, chapter summaries, portrait prompts and the Test zone use the connection your own replies in that chat use. Before your first reply it follows the connection you have selected in Lumiverse, then Lumiverse’s default, then your first connection.';
        else if (cur === 'default') note = 'Lumiverse’s default connection. With no default set, your first connection is used instead.';
        else note = 'Every side call uses this connection, whatever your chat runs on. Handy for a cheaper or faster model.';
        return h('div', null,
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Use'), sel, reload),
            h('p', { class: 'rpgc-note' }, note));
    }

    function toggle(label, get, set, note) {
        const cb = h('input', { type: 'checkbox', checked: get(), onchange: (e) => { set(e.target.checked); saveSettings(); } });
        return h('div', { class: 'rpgc-row' }, h('label', null, cb, label), note ? h('span', { class: 'rpgc-note' }, note) : null);
    }
    function textInput(label, get, set, attrs = {}) {
        const inp = h('input', { type: 'text', value: get() ?? '', 'aria-label': label, ...attrs, onchange: (e) => { set(e.target.value); e.target.value = get() ?? ''; saveSettings(false); } });   // FE-5: no repaint, it would replace the field the user is moving to
        return h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, label), inp);
    }
    function promptArea(label, key, fallbackNote) {
        const s = S();
        const ta = h('textarea', { value: s[key] || '', placeholder: fallbackNote, 'aria-label': label, onchange: (e) => { s[key] = e.target.value; saveSettings(false); } });
        return h('div', { class: 'rpgc-set' }, h('h4', null, label), ta);
    }

    function renderSettings() {
        const s = S();
        if (!s) return [topBar(), h('p', { class: 'rpgc-note' }, 'Loading…')];
        const cfg = s.trackerConfig;
        const us_ = cfg.userStats;
        const pc = cfg.presentCharacters;
        const w = cfg.infoBox.widgets;

        const modeSel = h('select', { 'aria-label': 'Generation mode', onchange: (e) => { s.generationMode = e.target.value; saveSettings(); } },
            h('option', { value: 'together' }, 'Together (trackers come with the reply)'),
            h('option', { value: 'separate' }, 'Separate (extra call after the reply)'));
        modeSel.value = s.generationMode;

        const general = section('s-general', 'General', state.open, null,
            toggle('Enabled', () => s.enabled, v => { s.enabled = v; }, 'Off: the extension adds nothing to your prompts and runs nothing on its own. The panel and your saved data stay readable.'),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Mode'), modeSel),
            s.generationMode === 'separate' ? toggle('Update automatically after each reply', () => s.autoUpdate, v => { s.autoUpdate = v; }, 'Separate mode: run the tracker call by itself after every reply. Off: only when you press Refresh.') : null,
            s.generationMode === 'separate' ? h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Messages of history'),
                h('input', { type: 'number', min: '1', max: '50', value: String(s.updateDepth), 'aria-label': 'Messages of history', onchange: (e) => { s.updateDepth = Math.max(1, parseInt(e.target.value) || 4); e.target.value = String(s.updateDepth); saveSettings(false); } })) : null,
            toggle('Narrator mode', () => s.narratorMode, v => { s.narratorMode = v; }, 'Treat the card as a narrator and infer characters from the story.'),
            h('h4', null, 'Connection for side calls'),
            connectionPicker(s),
            h('h4', null, 'Separate tracker calls (Separate mode and Refresh)'),
            toggle('Let the model think', () => s.trackerThinking, v => { s.trackerThinking = v; }, 'Off is much faster with reasoning models.'),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Give up after (s)'),
                h('input', { type: 'number', min: '20', max: '1800', value: String(s.trackerTimeoutSec || 180), 'aria-label': 'Give up after (seconds)', onchange: (e) => { s.trackerTimeoutSec = Math.max(20, parseInt(e.target.value) || 180); e.target.value = String(s.trackerTimeoutSec); saveSettings(false); } })));

        const panels = section('s-panels', 'Panels', state.open, null,
            // In HMS mode the HUD replaces Your stats, Scene and Inventory, but the other
            // three toggles are still live there — so they stay on show.
            hmsOn() ? null : toggle('Your stats', () => s.showUserStats, v => { s.showUserStats = v; }, 'Your own trackers: health, needs, mood, conditions.'),
            hmsOn() ? null : toggle('Scene', () => s.showInfoBox, v => { s.showInfoBox = v; }, 'Date, time, weather, place and what just happened.'),
            toggle('Present characters', () => s.showCharacterThoughts, v => { s.showCharacterThoughts = v; },
                hmsOn() ? 'Off also stops the extension asking the model for them.' : undefined),
            hmsOn() ? null : toggle('Inventory', () => s.showInventory, v => { s.showInventory = v; }, 'What you carry, wear and own.'),
            toggle('Quests', () => s.showQuests, v => { s.showQuests = v; }, 'Your main and side quests.'),
            toggle('Dice', () => s.showDiceDisplay, v => { s.showDiceDisplay = v; }, 'The roller. It lives in the D&D card.'),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Bar colors'),
                h('label', null, 'Low', h('input', { type: 'color', value: s.statBarColorLow, 'aria-label': 'Low value color', onchange: (e) => { s.statBarColorLow = e.target.value; saveSettings(); } })),
                h('label', null, 'High', h('input', { type: 'color', value: s.statBarColorHigh, 'aria-label': 'High value color', onchange: (e) => { s.statBarColorHigh = e.target.value; saveSettings(); } }))));

        const extras = section('s-extras', 'Story extras', state.open, null,
            toggle('Immersive HTML', () => s.enableHtmlPrompt, v => { s.enableHtmlPrompt = v; }, 'Lets the model add small visual touches in HTML \u2014 a letter, a sign, a screen \u2014 inside its prose.'),
            toggle('Dialogue coloring', () => s.enableDialogueColoring, v => { s.enableDialogueColoring = v; }, 'Asks the model to give each speaker\u2019s dialogue its own colour.'),
            toggle('Deception tags', () => s.enableDeceptionSystem, v => { s.enableDeceptionSystem = v; }, 'Lies are marked for the model and hidden from you.'),
            toggle('Omniscience filter', () => s.enableOmniscienceFilter, v => { s.enableOmniscienceFilter = v; }, 'Keeps characters from acting on what they could not know: someone else\u2019s thoughts, events they did not see.'),
            toggle('Choose your own adventure', () => s.enableCYOA, v => { s.enableCYOA = v; }, hmsOn() ? 'Off in HMS chats: the engines forbid ending on options (World, not GM). Still applies in other chats.' : undefined),
            toggle('Song suggestions', () => s.enableSpotifyMusic, v => { s.enableSpotifyMusic = v; }, 'Tags are hidden; the music player is not ported yet.'));

        // stats editor
        const statRows = (us_.customStats || []).map((st, i) => h('div', { class: 'rpgc-cfg-item' },
            h('input', { type: 'checkbox', checked: st.enabled, 'aria-label': `Track ${st.name}`, onchange: (e) => { st.enabled = e.target.checked; saveSettings(); } }),
            h('input', { type: 'text', value: st.name, 'aria-label': 'Stat name', onchange: (e) => { st.name = e.target.value.trim() || st.name; e.target.value = String(st.name); saveSettings(false); } }),
            us_.statsDisplayMode === 'number' ? h('input', { type: 'number', class: 'num', value: String(st.maxValue || 100), 'aria-label': `${st.name} maximum`, onchange: (e) => { st.maxValue = Math.max(1, parseInt(e.target.value) || 100); e.target.value = String(st.maxValue); saveSettings(false); } }) : null,
            h('button', { class: 'rpgc-mini', 'aria-label': `Delete ${st.name}`, onclick: () => { us_.customStats.splice(i, 1); saveSettings(); } }, '✕')));
        const dispSel = h('select', { 'aria-label': 'Stat display', onchange: (e) => { us_.statsDisplayMode = e.target.value; saveSettings(); } },
            h('option', { value: 'percentage' }, 'Percent'), h('option', { value: 'number' }, 'Number out of a maximum'));
        dispSel.value = us_.statsDisplayMode || 'percentage';
        const attrRows = (us_.rpgAttributes || []).map((a, i) => h('div', { class: 'rpgc-cfg-item' },
            h('input', { type: 'checkbox', checked: a.enabled, 'aria-label': `Show ${a.name}`, onchange: (e) => { a.enabled = e.target.checked; saveSettings(); } }),
            h('input', { type: 'text', value: a.name, 'aria-label': 'Attribute name', onchange: (e) => { a.name = e.target.value.trim() || a.name; e.target.value = String(a.name); saveSettings(false); } }),
            h('button', { class: 'rpgc-mini', 'aria-label': `Delete ${a.name}`, onclick: () => { us_.rpgAttributes.splice(i, 1); saveSettings(); } }, '✕')));

        const statsCfg = section('s-stats', 'Your stats setup', state.open, null,
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Show values as'), dispSel),
            ...statRows,
            h('div', null, h('button', { class: 'rpgc-btn', onclick: () => { us_.customStats.push({ id: 'stat_' + Date.now().toString(36), name: 'New stat', enabled: true, maxValue: 100 }); saveSettings(); } }, 'Add stat')),
            h('h4', null, 'Status'),
            toggle('Track status', () => us_.statusSection.enabled, v => { us_.statusSection.enabled = v; }, 'Conditions such as Bleeding or Exhausted, as a line under your stats.'),
            toggle('Mood emoji', () => us_.statusSection.showMoodEmoji, v => { us_.statusSection.showMoodEmoji = v; }, 'An emoji for your current mood.'),
            textInput('Status fields', () => (us_.statusSection.customFields || []).join(', '), v => { us_.statusSection.customFields = v.split(',').map(x => x.trim()).filter(Boolean); }, { placeholder: 'Conditions, Hunger' }),
            h('h4', null, 'Skills'),
            toggle('Track skills', () => us_.skillsSection.enabled, v => { us_.skillsSection.enabled = v; }, 'Skills and how practised they are.'),
            textInput('Section name', () => us_.skillsSection.label, v => { us_.skillsSection.label = v || 'Skills'; }),
            textInput('Skill list', () => (us_.skillsSection.customFields || []).join(', '), v => { us_.skillsSection.customFields = v.split(',').map(x => x.trim()).filter(Boolean); }, { placeholder: 'Empty: model decides' }),
            h('h4', null, 'Attributes'),
            toggle('Show attributes', () => us_.showRPGAttributes !== false, v => { us_.showRPGAttributes = v; }, 'STR, DEX and the rest. You edit them in the D&D card.'),
            toggle('Show level', () => us_.showLevel !== false, v => { us_.showLevel = v; }, 'Your level, next to your attributes.'),
            toggle('Send attributes with every reply', () => us_.alwaysSendAttributes, v => { us_.alwaysSendAttributes = v; }, 'Otherwise only dice rolls are sent.'),
            ...attrRows,
            h('div', null, h('button', { class: 'rpgc-btn', onclick: () => { us_.rpgAttributes.push({ id: 'attr_' + Date.now().toString(36), name: 'NEW', enabled: true }); saveSettings(); } }, 'Add attribute')));

        const sceneCfg = section('s-scene', 'Scene setup', state.open, null,
            toggle('Date', () => w.date.enabled, v => { w.date.enabled = v; }, 'The in-story date.'),
            w.date.enabled ? textInput('Date format', () => w.date.format, v => { w.date.format = v || 'Weekday, Month, Year'; }) : null,
            toggle('Weather', () => w.weather.enabled, v => { w.weather.enabled = v; }, 'The weather in the scene.'),
            toggle('Temperature', () => w.temperature.enabled, v => { w.temperature.enabled = v; }, 'How warm or cold it is.'),
            w.temperature.enabled ? h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Unit'), (() => {
                const sel = h('select', { 'aria-label': 'Temperature unit', onchange: (e) => { w.temperature.unit = e.target.value; saveSettings(); } }, h('option', { value: 'C' }, 'Celsius'), h('option', { value: 'F' }, 'Fahrenheit'));
                sel.value = w.temperature.unit || 'C';
                return sel;
            })()) : null,
            toggle('Time', () => w.time.enabled, v => { w.time.enabled = v; }, 'The time of day.'),
            toggle('Location', () => w.location.enabled, v => { w.location.enabled = v; }, 'Where the scene is.'),
            toggle('Recent events', () => w.recentEvents.enabled, v => { w.recentEvents.enabled = v; }, 'One line on what just happened.'));

        const fieldRows = (pc.customFields || []).map((f, i) => h('div', { class: 'rpgc-cfg-item' },
            h('input', { type: 'checkbox', checked: f.enabled, 'aria-label': `Track ${f.name}`, onchange: (e) => { f.enabled = e.target.checked; saveSettings(); } }),
            h('input', { type: 'text', value: f.name, 'aria-label': 'Field name', onchange: (e) => { f.name = e.target.value.trim() || f.name; e.target.value = String(f.name); saveSettings(false); } }),
            h('input', { type: 'text', value: f.description || '', placeholder: 'What the model should write', 'aria-label': 'Field description', onchange: (e) => { f.description = e.target.value; e.target.value = String(f.description); saveSettings(false); } }),
            h('button', { class: 'rpgc-mini', 'aria-label': `Delete ${f.name}`, onclick: () => { pc.customFields.splice(i, 1); saveSettings(); } }, '✕')));
        const relText = (pc.relationshipFields || []).map(r => `${r}=${(pc.relationshipEmojis || {})[r] || ''}`).join(', ');
        const charsCfg = section('s-chars', 'Present characters setup', state.open, null,
            toggle('Relationships', () => pc.relationships?.enabled !== false, v => { pc.relationships = { ...(pc.relationships || {}), enabled: v }; }, 'A relationship label on each character in the scene.'),
            toggle('Let the model choose the wording', () => pc.relationshipFree !== false, v => { pc.relationshipFree = v; }, 'On: it writes the bond in its own words (best for HMS). Off: it must pick one of your categories.'),
            textInput(pc.relationshipFree !== false ? 'Example categories' : 'Categories', () => relText, v => {
                const fieldsOut = [], em = {};
                for (const part of v.split(',')) {
                    const [name, emoji] = part.split('=').map(x => (x || '').trim());
                    if (!name) continue;
                    fieldsOut.push(name);
                    if (emoji) em[name] = emoji;
                }
                pc.relationshipFields = fieldsOut;
                pc.relationshipEmojis = em;
            }, { placeholder: 'Family=🏡, Friend=⭐' }),
            h('p', { class: 'rpgc-note rpgc-fieldhint' }, 'A name, an equals sign and an emoji, separated by commas. For example: Family=🏡, Contracted spirit=🔗, Friend=⭐'),
            h('h4', null, 'Detail fields'),
            ...fieldRows,
            h('div', null, h('button', { class: 'rpgc-btn', onclick: () => { pc.customFields.push({ id: 'field_' + Date.now().toString(36), name: 'New field', enabled: true, description: '' }); saveSettings(); } }, 'Add field')),
            h('h4', null, 'Thoughts'),
            toggle('Track thoughts', () => pc.thoughts.enabled, v => { pc.thoughts.enabled = v; }, 'Each character\u2019s inner thoughts.'),
            textInput('Instruction', () => pc.thoughts.description, v => { pc.thoughts.description = v; }),
            h('h4', null, 'Character stats'),
            toggle('Track character stats', () => pc.characterStats.enabled, v => { pc.characterStats.enabled = v; }, 'Bars for each character in the scene, from the list below.'),
            textInput('Stat names', () => (pc.characterStats.customStats || []).filter(x => x.enabled).map(x => x.name).join(', '), v => {
                pc.characterStats.customStats = v.split(',').map(x => x.trim()).filter(Boolean).map(name => ({ id: toSnakeCase(name), name, enabled: true }));
            }, { placeholder: 'Health, Arousal' }));

        const prompts = section('s-prompts', 'Custom prompts', closedByDefault('s-prompts'), null,
            h('p', { class: 'rpgc-note' }, 'The words each feature sends. Leave a box empty to use the built-in words. The switches for these are in ', sectionLink('s-extras', 'Story extras')),
            promptArea('Tracker instructions ({userName} works here)', 'customTrackerInstructionsPrompt', 'Built-in instructions'),
            promptArea('Continue instruction (together mode)', 'customTrackerContinuationPrompt', 'Built-in instruction'),
            promptArea('Scene context note (separate mode)', 'customContextInstructionsPrompt', 'Built-in note'),
            promptArea('Narrator \u2014 words', 'customNarratorPrompt', 'Built-in narrator prompt'),
            promptArea('Immersive HTML \u2014 words', 'customHtmlPrompt', 'Built-in prompt'),
            promptArea('Dialogue coloring \u2014 words', 'customDialogueColoringPrompt', 'Built-in prompt'),
            promptArea('Deception \u2014 words', 'customDeceptionPrompt', 'Built-in prompt'),
            promptArea('Omniscience filter \u2014 words', 'customOmnisciencePrompt', 'Built-in prompt'),
            promptArea('Choose your own adventure \u2014 words', 'customCYOAPrompt', 'Built-in prompt'),
            promptArea('Song suggestions \u2014 words', 'customSpotifyPrompt', 'Built-in prompt'),
            promptArea('Plot twist ({{random::a::b}} picks one option)', 'customPlotRandomPrompt', 'Built-in plot twist prompt'),
            promptArea('Move the story', 'customPlotNaturalPrompt', 'Built-in prompt'),
            promptArea('Move the world (HMS, sent as your turn)', 'customWorldMovesPrompt', 'Built-in nudge'));
        prompts.dataset.openKey = 's-prompts'; prompts.addEventListener('toggle', () => { state.open['s-prompts'] = prompts.open; });

        const danger = section('s-reset', 'Reset', closedByDefault('s-reset'), null,
            h('div', { class: 'rpgc-row' },
                h('button', { class: 'rpgc-btn danger', disabled: !state.chatId ? true : null, onclick: async () => {
                    const res = ctx.ui.showConfirm ? await ctx.ui.showConfirm({ title: 'Clear trackers for this chat?', message: 'Every saved tracker in this chat is removed. Messages stay as they are.', variant: 'danger', confirmLabel: 'Clear trackers' }) : { confirmed: window.confirm('Clear every saved tracker in this chat?') };
                    if (res?.confirmed) send({ type: 'clear_chat_trackers', chatId: state.chatId });
                } }, 'Clear this chat\'s trackers'),
                h('button', { class: 'rpgc-btn danger', onclick: async () => {
                    const res = ctx.ui.showConfirm ? await ctx.ui.showConfirm({ title: 'Reset settings?', message: 'All settings go back to defaults. Attributes and level are kept.', variant: 'danger', confirmLabel: 'Reset settings' }) : { confirmed: window.confirm('Reset all settings to defaults?') };
                    if (res?.confirmed) { clearTimeout(settingsTimer); settingsUnsent = null; settingsWait = 0; send({ type: 'reset_settings', chatId: state.chatId }); }
                } }, 'Reset settings')));
        danger.dataset.openKey = 's-reset'; danger.addEventListener('toggle', () => { state.open['s-reset'] = danger.open; });

        // With no chat open, every box shows (the HMS ones were missing, so Minds, Gates and the rest could not be set up first)
        const list = hmsOn() || !state.chatId
            ? [renderStyleSettings(), renderLookSettings(), renderModulesSettings(), renderHmsSettings(), renderMapsSettings(), renderHmsSystemsSettings(), renderCharactersSettings(), renderMindsSettings(), renderGatesSettings(), renderHealthSettings(), renderMagicSettings(), renderQuestSettings(), renderChapterSettings(), renderChronicleSettings(), renderLoreSettings(), renderEngineSettings(), general, panels, renderDisplaySettings(), charsCfg, renderEncounterSettings(), renderDndSettings(), extras, renderPresetSettings(), prompts, renderHelpSettings(), danger]
            : [renderStyleSettings(), renderLookSettings(), renderModulesSettings(), renderHmsSettings(), renderMapsSettings(), renderSocialSettings(), renderHealthSettings(), renderQuestSettings(), renderChapterSettings(), renderChronicleSettings(), renderLoreSettings(), renderEngineSettings(), general, renderPresetSettings(), panels, renderDisplaySettings(), extras, statsCfg, sceneCfg, charsCfg, renderEncounterSettings(), renderDndSettings(), prompts, renderHelpSettings(), danger];
        return [topBar(), settingsHero(), settingsTabs(), ...settingsFilter(settingsTabbed(list.filter(Boolean)))];
    }
    /** 2.4: the top of Settings: a picture in the theme's colours, and a box that finds a switch. */
    // Settings in tabs. "All" lists every box, as before; a tab shows only its own boxes. Finding a switch looks in every tab.
    const SET_TABS = [
        ['all', 'All', null],
        ['setup', 'Setup & Look', ['s-style', 's-look', 's-modules', 's-hms', 's-general', 's-panels', 's-display', 's-presets', 's-help']],
        ['world', 'World & Maps', ['s-maps', 's-quests', 's-extras', 's-scene']],
        ['people', 'People & Minds', ['s-hmssys', 's-characters', 's-minds', 's-gates', 's-chars', 's-stats']],
        ['body', 'Body & Health', ['s-health', 's-hmssys']],
        ['magic', 'Magic & Skills', ['s-magic']],
        ['fights', 'Fights & D&D', ['s-enc', 's-dnd']],
        ['memory', 'Memory & Chapters', ['s-chapters', 's-chronicle', 's-engine', 's-lore']],
        ['advanced', 'Advanced', ['s-prompts', 's-presets', 's-engine', 's-reset']]
    ];
    function setTabNow() { const t = S() && S().uiSetTab; return SET_TABS.some(([k]) => k === t) ? t : 'all'; }
    function settingsTabs() {
        const cur = String(state.setFind || '').trim() ? 'all' : setTabNow();
        return h('div', { class: 'rpgc-settabs', role: 'tablist', 'aria-label': 'Settings tabs' }, SET_TABS.map(([k, l]) => h('button', {
            type: 'button', role: 'tab', class: 'rpgc-settab' + (k === cur ? ' on' : ''), 'aria-selected': k === cur ? 'true' : 'false',
            onclick: () => { S().uiSetTab = k; state.setFind = ''; saveSettings(false); render(); }
        }, l)));
    }
    function settingsTabbed(list) {
        if (String(state.setFind || '').trim()) return list;
        const t = SET_TABS.find(([k]) => k === setTabNow());
        if (!t || !t[2]) return list;
        const want = new Set(t[2]);
        const keep = list.filter(el => !(el.matches && el.matches('details.rpgc-sec')) || want.has(el.dataset.openKey));
        return keep.length ? keep : [h('p', { class: 'rpgc-note' }, 'Nothing in this tab for this chat. These settings are for HMS chats: open one (or set HMS mode to Always, under HMS engine) to see them.')];
    }

    // Every map in one box: the Atlas, the floor plans (Ryah | Wireless), the room map and its bank, the building maps.
    function renderMapsSettings() {
        const s = S();
        if (!s.hmsSystems || typeof s.hmsSystems !== 'object') s.hmsSystems = {};
        const hs = s.hmsSystems;
        const pl = () => (hs.plans && typeof hs.plans === 'object' ? hs.plans : (hs.plans = {}));
        const tier = ['off', 'room', 'plan', '3d'].includes(pl().tier) ? pl().tier : 'room';
        if (!s.positions || typeof s.positions !== 'object') s.positions = {};
        return section('s-maps', 'Maps', state.open, tier === 'off' ? 'floor plans off' : { room: 'room', plan: 'floor plan', '3d': '3D' }[tier],
            h('p', { class: 'rpgc-note' }, 'Everything that draws a map, in one place. The Map page shows them all.'),
            h('h4', { class: 'rpgc-subhead' }, 'Floor plans'),
            selectRow('How much to keep', tier, [['off', 'Off (no tokens)'], ['room', 'The room you are in'], ['plan', 'Every room, with the ways between them (2D)'], ['3d', 'Every floor, in 3D']],
                v => { pl().tier = v; saveSettings(); }),
            h('p', { class: 'rpgc-note' }, 'The model reports a room only when you reach one the plan does not know yet (and every eighth reply, for the people in it): about 60 tokens for the room, about 150 for the plan, plus the known rooms of the floor so new ones fit beside them. A bot that prints its own room atlas (<state:locations>) is read as it is, and asked nothing. After the room atlas of Ryah | Wireless.'),
            toggle('Show who stands where in each room', () => pl().who !== false, v => { pl().who = v; }),
            toggle('Ask the model for new rooms', () => pl().ask !== false, v => { pl().ask = v; }, 'Off: the plan only keeps what a bot’s own room atlas prints.'),
            h('h4', { class: 'rpgc-subhead' }, 'Atlas'),
            toggle('Show the Atlas', () => s.showAtlas !== false, v => { s.showAtlas = v; }, 'The bot’s location book as places you can walk through, with where you are. Read from the lorebook: no tokens.'),
            h('h4', { class: 'rpgc-subhead' }, 'Room map: where everyone stands'),
            selectRow('Track positions', ['fights', 'always'].includes(s.positions.mode) ? s.positions.mode : 'off',
                [['off', 'Off'], ['fights', 'Only in fights (recommended)'], ['always', 'Every reply (more tokens, slower)']], v => { s.positions.mode = v; saveSettings(); }),
            toggle('Map bank: keep every drawn room for the whole world', () => s.positions.bank !== false, v => { s.positions.bank = v; }),
            h('h4', { class: 'rpgc-subhead' }, 'Building maps'),
            toggle('Join drawn rooms into whole buildings', () => !hs.minds || hs.minds.buildings !== false, v => { if (!hs.minds || typeof hs.minds !== 'object') hs.minds = {}; hs.minds.buildings = v; }, 'From FrankenSIM. Needs the room map on.'),
            h('p', { class: 'rpgc-note' }, 'The round button that brings the wide window back is under Look.'));
    }

    // Magic, powers and skills in one box.
    function renderMagicSettings() {
        const s = S();
        if (!s.hmsSystems || typeof s.hmsSystems !== 'object') s.hmsSystems = {};
        const hs = s.hmsSystems;
        const n = (k) => (hs[k] && typeof hs[k] === 'object' ? hs[k] : (hs[k] = {}));
        const tog = (label, k, f, note, def = true) => toggle(label, () => (def ? n(k)[f] !== false : n(k)[f] === true), v => { n(k)[f] = v; }, note);
        return section('s-magic', 'Magic & Skills', state.open, null,
            h('p', { class: 'rpgc-note' }, 'Spells, powers, skills and traits. They show on the Magic & Skills page.'),
            h('h4', { class: 'rpgc-subhead' }, 'Magic'),
            tog('Magic card', 'magic', 'enabled'),
            tog('Spell list from the lorebook', 'magic', 'spellList'),
            tog('Study a spell', 'magic', 'study', 'Reminds the story of the spell you practise; the world’s own rules decide when it is learned.'),
            tog('Powers (Authorities, gifts, curses, meters)', 'magic', 'powers'),
            h('h4', { class: 'rpgc-subhead' }, 'Skills and traits'),
            tog('Abilities card', 'abilities', 'enabled'),
            tog('Split skills from traits', 'abilities', 'split', 'Skills are learned: they level up or evolve. Traits you are born with: they are always on. Anything else (titles, items, contracts) stays apart.'),
            h('h4', { class: 'rpgc-subhead' }, 'Stats'),
            tog('Compare stats in fights', 'abilities', 'compare', 'Your stats beside the enemy’s, side by side, when a fight or the HUD gives both.'),
            toggle('No cap on stats', () => !!(s.dnd && s.dnd.uncapped), v => { if (!s.dnd || typeof s.dnd !== 'object') s.dnd = {}; s.dnd.uncapped = v; }, 'D&D and RPG stats may go past 20 (a god, a dragon, a level 90 hero). Off keeps the usual 1 to 20 (30 for monsters).'),
            sectionLink('s-dnd', 'D&D'));
    }

    function settingsHero() {
        const box = h('input', { type: 'search', placeholder: 'Find a setting', 'aria-label': 'Find a setting', value: state.setFind || '' });
        box.addEventListener('input', () => {
            state.setFind = box.value; clearTimeout(state.setFindT);
            state.setFindT = setTimeout(() => { const had = root.ownerDocument.activeElement === box; render(); const b = had && root.querySelector('input[aria-label="Find a setting"]'); if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); } }, FIND_PAUSE_MS);
        });
        const art = h('span', { class: 'art', 'aria-hidden': 'true' });
        art.innerHTML = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="8" width="56" height="48" rx="11" stroke-opacity=".35"/><path d="M18 18v28M32 18v28M46 18v28" stroke-opacity=".5"/><circle cx="18" cy="38" r="4.6" fill="currentColor"/><circle cx="32" cy="24" r="4.6" fill="currentColor"/><circle cx="46" cy="33" r="4.6" fill="currentColor"/></svg>';
        return h('div', { class: 'rpgc-sethero rpgc-lead' }, art,
            h('div', { class: 'txt' }, h('b', null, 'Settings'), h('span', { class: 'rpgc-note' }, 'Open a heading to change it, or find a switch by name.'), box, h('p', { class: 'rpgc-note rpgc-fieldhint' }, 'For example: clock, emoji, lore')),
            perchOn() ? h('img', { class: 'perch', src: PERCH_S, alt: '' }) : null);
    }
    function settingsFilter(list) {
        const find = String(state.setFind || '').trim().toLowerCase();
        if (!find) return list;
        const hit = list.filter(el => !(el.matches && el.matches('details.rpgc-sec')) || el.textContent.toLowerCase().includes(find));
        hit.forEach(el => { if (el.matches && el.matches('details.rpgc-sec') && !el.open) { el.dataset.found = '1'; el.open = true; } });
        return hit.length ? hit : [h('p', { class: 'rpgc-note' }, `No setting matches \u201C${String(state.setFind).trim()}\u201D.`)];
    }
    /** Opens a settings section and scrolls to it: the links between sections that touch the same thing. */
    function goSection(id) {
        state.open[id] = true; state.setFind = '';
        { const t = SET_TABS.find(([k]) => k === setTabNow()); if (t && t[2] && !t[2].includes(id) && S()) S().uiSetTab = 'all'; }   // Out of the open tab
        if (state.view !== 'settings') state.view = 'settings';
        render();
        setTimeout(() => { const d = root.querySelector(`details.rpgc-sec[data-open-key="${id}"]`); if (d) { d.open = true; if (d.scrollIntoView) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, 30);
    }
    function sectionLink(id, text) { return h('button', { type: 'button', class: 'rpgc-linkbtn rpgc-seclink', onclick: () => goSection(id) }, text, ' \u203A'); }

    // ─────────── locks ───────────

    const LOCK_ON = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
    const LOCK_OFF = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/></svg>';
    function lockKey(v) { return String(v ?? '').trim().toLowerCase(); }
    function isLocked(path) {
        let node = state.locks || {};
        for (const k of path) {
            if (node === true || !node || typeof node !== 'object') return false;
            node = node[String(k)];
        }
        return node === true;
    }
    function setLockLocal(path, on) {
        if (!state.locks || typeof state.locks !== 'object') state.locks = {};
        let node = state.locks;
        for (let i = 0; i < path.length - 1; i++) {
            const k = String(path[i]);
            if (!isObj(node[k])) node[k] = {};
            node = node[k];
        }
        const last = String(path[path.length - 1]);
        if (on) node[last] = true; else delete node[last];
    }
    function lockBtn(path, what) {
        if (!S()?.showLockIcons || !state.chatId || !path || path.some(p => p === '' || p === undefined)) return null;
        const on = isLocked(path);
        const b = h('button', {
            class: 'rpgc-lock' + (on ? ' on' : ''),
            title: on ? 'Locked: the AI keeps this as it is' : 'Unlocked: the AI may change this',
            'aria-label': `${on ? 'Unlock' : 'Lock'} ${what || path[path.length - 1]}`,
            'aria-pressed': on ? 'true' : 'false',
            onclick: (e) => {
                e.preventDefault();
                e.stopPropagation();
                setLockLocal(path, !on);
                render();
                send({ type: 'toggle_lock', chatId: state.chatId, path });
            }
        });
        b.innerHTML = on ? LOCK_ON : LOCK_OFF;
        return b;
    }
    function sceneLbl(text, key) {
        return h('span', { class: 'lbl' }, lockBtn(['infoBox', key], text), text);
    }

    // ─────────── story actions (plot + encounter) ───────────

    // Two different ways to fight, plus the legacy window. While one runs the others stay hidden:
    // one fight at a time. A running immersive fight always shows End fight — even with the Fights
    // module switched off, or it could never be stopped.
    function fightButtons() {
        const s = S();
        const out = [];
        if (!s) return out;
        const imm = state.immersive;
        if (imm && imm.active) {
            out.push(h('button', { class: 'rpgc-btn primary', title: 'Stop tracking this fight', onclick: async () => {
                const res = ctx.ui.showConfirm ? await ctx.ui.showConfirm({ title: 'End the fight?', message: 'The extension stops tracking this fight and stops telling the story about it. Nothing in the chat changes.', confirmLabel: 'End fight' }) : { confirmed: true };
                if (res?.confirmed) send({ type: 'immersive_end', chatId: state.chatId });
            } }, 'End fight'));
            return out;
        }
        if (state.encounterActive) {
            out.push(h('button', { class: 'rpgc-btn primary', onclick: () => openEncounter() }, 'Resume fight'));
            return out;
        }
        if (!s.encounterSettings?.enabled) return out;
        out.push(h('button', { class: 'rpgc-btn', title: 'Keep playing in the chat. The panel tracks everyone\u2019s HP, MP, Stamina and effects, and the story is told what shape they are in.', disabled: state.immBusy ? true : null, onclick: openImmersiveStart }, state.immBusy ? 'Setting up\u2026' : 'Immersive fight'));
        if (dndOn()) out.push(h('button', { class: 'rpgc-btn', title: 'Opens the fight window with D&D rules: initiative, attack rolls, damage dice, spell slots and death saves.', onclick: () => openEncounter('dnd') }, 'Turn-based fight'));
        if (s.encounterSettings.legacyWindow) out.push(h('button', { class: 'rpgc-btn', title: 'The narrative fight window from 1.8: turns and menus, and the model judges each action.', onclick: () => openEncounter('narrative') }, 'Narrative window'));
        return out;
    }

    // One entry point for the input-bar button and the Test zone: pick how to fight.
    let chooserModal = null;
    function openFightChooser() {
        if (!state.chatId || chooserModal) return;
        if (state.immersive && state.immersive.active) { try { tab.activate(); } catch { /* optional */ } return; }
        if (state.encounterActive) { openEncounter(); return; }
        const es = S()?.encounterSettings || {};
        if (es.enabled === false) { state.status = { kind: 'info', text: 'Fights are switched off. Turn them on in Settings \u2192 Modules.' }; render(); return; }
        // With only one kind of fight available there is nothing to choose: open it.
        if (!dndOn() && !es.legacyWindow) { openImmersiveStart(); return; }
        hideWide();
        try { chooserModal = ctx.ui.showModal({ title: 'Start a fight', width: 460, maxHeight: 480 }); }
        catch { openImmersiveStart(); return; }
        chooserModal.root.classList.add('rpgc'); themeSurface(chooserModal.root);   // M1: the modal takes the theme
        chooserModal.onDismiss(() => { chooserModal = null; });
        // Close this one before opening the next: Lumiverse allows two stacked modals at most.
        const pick = (fn) => { const m = chooserModal; chooserModal = null; try { m && m.dismiss(); } catch { /* gone */ } setTimeout(fn, 60); };
        const opt = (title, text, fn) => h('button', { class: 'rpgc-btn rpgc-choice', onclick: () => pick(fn) }, h('b', null, title), h('span', null, text));
        chooserModal.root.append(h('div', { class: 'rpgc rpgc-chooser' + themeClass() },
            opt('Immersive fight', 'Stay in the chat. You fight by writing, and the side panel tracks everyone\u2019s HP, MP, Stamina and effects as the story moves them.', openImmersiveStart),
            dndOn() ? opt('Turn-based fight', 'A fight window with D&D rules. The extension rolls initiative, attacks, damage and saves; the model narrates the numbers.', () => openEncounter('dnd')) : null,
            es.legacyWindow ? opt('Narrative window (legacy)', 'The 1.8 fight window: turns and menus, and the model judges each action.', () => openEncounter('narrative')) : null));
    }

    function rulesSummary() {
        const es = S()?.encounterSettings || {};
        const style = { engine: 'the engine\u2019s own rules', power: 'power scaling', fiction: 'the fiction alone' }[es.style] || 'the engine\u2019s own rules';
        const diff = { story: 'Story', normal: 'Normal', hard: 'Hard', hardcore: 'Hardcore' }[es.difficulty] || 'Normal';
        return `Resolved by ${style} \u00B7 difficulty ${diff} \u00B7 ${es.fateDice ? `fate dice d${es.combatDiceSides || 20}` : 'no fate dice'}. Change these in Settings \u2192 Fights.`;
    }

    let immModal = null;
    function openImmersiveStart() {
        if (!state.chatId || immModal || state.immBusy) return;
        hideWide();
        try { immModal = ctx.ui.showModal({ title: 'Immersive fight', width: 520, maxHeight: 460 }); }
        catch { send({ type: 'immersive_start', chatId: state.chatId, framing: '' }); state.immBusy = true; render(); return; }
        immModal.root.classList.add('rpgc'); themeSurface(immModal.root);   // M1: the modal takes the theme
        immModal.onDismiss(() => { immModal = null; });
        const framingIn = h('input', { type: 'text', placeholder: 'Who you are fighting', 'aria-label': 'Who you are fighting' });
        const go = () => { send({ type: 'immersive_start', chatId: state.chatId, framing: framingIn.value.trim() }); state.immBusy = true; render(); immModal && immModal.dismiss(); };
        framingIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
        immModal.root.append(h('div', { class: 'rpgc' + themeClass(), style: 'padding:12px;display:flex;flex-direction:column;gap:10px' },
            h('p', { class: 'rpgc-note' }, 'No window, no turns. You keep writing in the chat. The extension reads the scene once to find who is fighting and what shape they are in, then tracks everyone\u2019s pools and effects and tells the story, with every message, what those bodies look like.'),
            h('p', { class: 'rpgc-note' }, rulesSummary()),
            framingIn,
            h('p', { class: 'rpgc-note rpgc-fieldhint' }, 'Optional. Say who you are fighting if the scene leaves it unclear.'),
            h('div', { class: 'rpgc-top' },
                h('button', { class: 'rpgc-btn primary', onclick: go }, 'Start tracking'),
                h('button', { class: 'rpgc-btn', onclick: () => immModal && immModal.dismiss() }, 'Cancel'))));
        setTimeout(() => framingIn.focus(), 30);
    }

    const IMM_COLORS = { mp: ['#1f2a4a', '#5b8def'], stamina: ['#4a3a12', '#e0a93b'] };
    function immBar(pool, enemy) {
        const pct = Number.isFinite(pool.pct) ? pool.pct : 0;
        const fill = h('i');
        fill.style.width = pct + '%';
        const pair = IMM_COLORS[pool.id];
        fill.style.backgroundColor = pair ? mixColor(pair[0], pair[1], pct / 100)
            : enemy ? mixColor('#6b1d1d', '#d9534f', pct / 100) : mixColor(S().statBarColorLow, S().statBarColorHigh, pct / 100);
        return h('div', { class: 'rpgc-bar', role: 'meter', 'aria-label': pool.label, 'aria-valuemin': '0', 'aria-valuemax': String(pool.max || 0), 'aria-valuenow': String(pool.cur || 0) }, fill);
    }

    // A correction happens in place: the number turns into a field. No browser prompt — the
    // desktop app's window does not always support one.
    function immPoolValue(c, pl, live) {
        const fromHud = pl.src === 'hud';
        const ed = state.immEdit;
        if (live && !fromHud && ed && ed.name === c.name && ed.pool === pl.id) {
            const inp = h('input', { type: 'number', min: '0', max: String(pl.max), value: String(pl.cur), 'aria-label': `${c.name} ${pl.label}` });
            let done = false;
            const commit = (save) => {
                if (done) return; done = true;
                const v = Number(inp.value);
                state.immEdit = null;
                if (save && Number.isFinite(v) && v !== pl.cur) send({ type: 'immersive_adjust', chatId: state.chatId, name: c.name, pool: pl.id, value: v });
                render();
            };
            inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') commit(true); else if (e.key === 'Escape') commit(false); });
            inp.addEventListener('blur', () => commit(true));
            setTimeout(() => { try { inp.focus(); inp.select(); } catch { /* gone */ } }, 0);
            return h('span', { class: 'val editing' }, inp, ` / ${pl.max}`);
        }
        return h('button', { class: 'val', disabled: (!live || fromHud) ? true : null,
            title: fromHud ? 'From the WORLD STATE HUD \u2014 edit the HUD line to change it' : 'Click to correct',
            onclick: () => { state.immEdit = { name: c.name, pool: pl.id }; render(); } }, `${pl.cur} / ${pl.max}`);
    }

    const IMM_OUTCOME = { spared: 'Fight over \u2014 everyone was spared', victory: 'Fight over \u2014 your side stands', defeat: 'Fight over \u2014 your side fell', escaped: 'Fight over \u2014 they got away', fled: 'Fight over \u2014 you got away' };
    const INTEL_LABEL = { intent: 'Intent', weakness: 'Weakness', resist: 'Resists', power: 'True strength', tell: 'Tell', note: 'Note' };

    // The tracker. Every number here is what the story is being told.
    function immCompare(imm) {
        const me = imm.combatants.find(c => c.isPlayer);
        const foes = imm.combatants.filter(c => c.side === 'enemy' && !c.down && !c.left).slice(0, 3);
        if (!me || !foes.length) return null;
        const cols = [me, ...foes];
        const ids = [];
        for (const c of cols) for (const pl of c.pools || []) if (!ids.some(x => x.id === pl.id)) ids.push({ id: pl.id, label: pl.label });
        if (!ids.length) return null;
        const mine = (sysOf() && sysOf().attributes) || [];
        const attrs = mine.flatMap(g => g.items).slice(0, 8);
        const cell = (c, id) => { const pl = (c.pools || []).find(p => p.id === id); return pl ? `${Math.round(pl.cur)}/${Math.round(pl.max)}` : '\u2014'; };
        const better = (id) => { const v = cols.map(c => { const pl = (c.pools || []).find(p => p.id === id); return pl ? pl.cur : null; }); const mx = Math.max(...v.filter(x => x != null)); return v.map(x => x != null && x === mx && v.filter(y => y === mx).length === 1); };
        return h('details', { class: 'rpgc-imm-cmp', open: true }, h('summary', null, 'Side by side'),
            h('table', null, h('thead', null, h('tr', null, h('th', null, ''), ...cols.map(c => h('th', { class: c.isPlayer ? 'me' : '' }, c.isPlayer ? 'You' : c.name)))),
                h('tbody', null, ...ids.map(p => { const b = better(p.id); return h('tr', null, h('th', null, p.label), ...cols.map((c, i) => h('td', { class: b[i] ? 'lead' : '' }, cell(c, p.id)))); }),
                    ...attrs.map(a => h('tr', null, h('th', null, a.name), h('td', null, a.value), ...foes.map(() => h('td', { class: 'unk', title: 'Study them to learn more' }, '?')))))));
    }
    function renderImmersive() {
        const imm = state.immersive;
        if (!imm || !Array.isArray(imm.combatants)) return null;
        const live = !!imm.active;
        const pend = imm.pending || {};
        const rules = imm.rules || {};
        const head = h('div', { class: 'rpgc-imm-head' },
            h('b', null, live ? 'Fight in progress' : (IMM_OUTCOME[imm.outcome] || 'Fight over')),
            live && imm.round ? h('span', { class: 'rpgc-note' }, `${imm.round} repl${imm.round === 1 ? 'y' : 'ies'}`) : null,
            !live ? h('button', { class: 'rpgc-mini', 'aria-label': 'Dismiss', onclick: () => send({ type: 'immersive_dismiss', chatId: state.chatId }) }, '\u2715') : null);
        const rows = [head];
        if (live && rules.styleLabel) rows.push(h('div', { class: 'rpgc-imm-chips' },
            h('span', { title: 'How the story resolves each exchange' }, rules.styleLabel),
            h('span', { title: 'Difficulty' }, rules.difficultyLabel || 'Normal'),
            rules.fateDice ? h('span', { title: 'A true-random die for every fighter with each message' }, `Fate dice d${rules.sides}`) : null));
        if (imm.environment) rows.push(h('div', { class: 'rpgc-imm-env' }, imm.environment));
        if (live && (pend.study || pend.exploit)) {
            rows.push(h('div', { class: 'rpgc-imm-flag', role: 'status' },
                h('span', null, 'With your next message:'),
                pend.study ? h('span', null, `you study ${pend.study}`) : null,
                pend.exploit ? h('span', null, `you act on \u201C${pend.exploit.text}\u201D`) : null,
                h('button', { class: 'rpgc-mini', 'aria-label': 'Clear', title: 'Clear', onclick: () => send({ type: 'immersive_clear', chatId: state.chatId, what: 'all' }) }, '\u2715')));
        }
        for (const side of ['ally', 'enemy']) {
            const list = imm.combatants.filter(c => c.side === side);
            if (!list.length) continue;
            rows.push(h('div', { class: 'rpgc-imm-side' }, side === 'ally' ? 'Your side' : 'Against you'));
            for (const c of list) {
                const enemy = side === 'enemy';
                const studying = pend.study && pend.study === c.name;
                const name = h('div', { class: 'rpgc-imm-name' },
                    h('b', null, c.name),
                    c.isPlayer ? h('span', { class: 'tag' }, 'you') : null,
                    c.level ? (() => {
                        const me = imm.combatants.find(x => x.isPlayer);
                        const gap = !c.isPlayer && me && me.level ? c.level - me.level : null;
                        return h('span', { class: 'tag' + (gap !== null && gap >= 10 ? ' down' : ''), title: gap === null ? 'Level' : gap === 0 ? 'Your level' : `${Math.abs(gap)} level${Math.abs(gap) === 1 ? '' : 's'} ${gap > 0 ? 'above' : 'below'} you` }, `Lv ${c.level}${gap ? ` (${gap > 0 ? '+' : '\u2212'}${Math.abs(gap)})` : ''}`);
                    })() : null,
                    c.down ? h('span', { class: 'tag down' }, 'down') : null,
                    c.spared ? h('span', { class: 'tag spared' }, 'spared') : c.left ? h('span', { class: 'tag' }, 'gone') : null,
                    !c.left && !c.down && c.spareable ? h('span', { class: 'tag mercy', title: 'MERCY would work now' }, 'can be spared') : null,
                    live && enemy && !c.down && !c.left ? h('button', { class: 'rpgc-mini' + (studying ? ' on' : ''), 'aria-pressed': studying ? 'true' : 'false',
                        title: 'Study them with your next message: the story reports what careful observation honestly reveals', onclick: () => send({ type: 'immersive_study', chatId: state.chatId, name: c.name }) }, studying ? 'Studying' : 'Study') : null,
                    live && !c.isPlayer ? h('button', { class: 'rpgc-mini', title: 'Take them out of the fight', 'aria-label': `Remove ${c.name}`, onclick: () => send({ type: 'immersive_remove', chatId: state.chatId, name: c.name }) }, '\u2715') : null);
                const pools = c.pools.map(pl => h('div', { class: 'rpgc-imm-pool' },
                    h('span', null, pl.label, pl.src === 'hud' ? h('span', { class: 'rpgc-imm-src' }, 'HUD') : null),
                    immBar(pl, enemy), immPoolValue(c, pl, live),
                    h('span', { class: 'band' }, pl.band)));
                const fx = (c.statuses || []).length ? h('div', { class: 'rpgc-imm-fx', 'aria-label': 'Effects' },
                    c.statuses.map(st => h('span', { class: st.fresh ? 'new' : '', title: st.fresh ? 'New this reply' : `For ${st.replies} replies` }, st.replies > 1 ? `${st.name} \u00B7 ${st.replies} replies` : st.name))) : null;
                const intel = (c.intel || []).length ? h('div', { class: 'rpgc-imm-intel' },
                    c.intel.map(f => {
                        const usable = live && enemy && !c.down && !c.left && (f.kind === 'weakness' || f.kind === 'tell' || f.kind === 'intent');
                        const on = pend.exploit && pend.exploit.text === f.text;
                        const label = [h('em', null, `${INTEL_LABEL[f.kind] || 'Note'}: `), f.text];
                        return usable ? h('button', { class: on ? 'on' : '', 'aria-pressed': on ? 'true' : 'false', title: 'Act on this with your next message (advantage if it is true)', onclick: () => send({ type: 'immersive_exploit', chatId: state.chatId, name: c.name, text: f.text }) }, ...label)
                            : h('span', null, ...label);
                    })) : null;
                rows.push(h('div', { class: 'rpgc-imm-c' + (c.down ? ' down' : '') }, name,
                    c.note ? h('div', { class: 'rpgc-imm-note' }, c.note) : null,
                    ...(pools.length ? pools : [h('div', { class: 'rpgc-imm-note' }, 'No pools tracked.')]),
                    fx,
                    c.did ? h('div', { class: 'rpgc-imm-did' }, `Last: ${c.did}`) : null,
                    c.tell ? h('div', { class: 'rpgc-imm-tell' }, `Winding up: ${c.tell}`) : null,
                    intel));
            }
        }
        const dice = imm.dice && Array.isArray(imm.dice.rolls) && imm.dice.rolls.length ? imm.dice : null;
        if (live && dice) rows.push(h('div', { class: 'rpgc-imm-dice' }, `Fate dice (d${dice.sides}): ` + dice.rolls.map(r => `${r.name} ${r.value}${r.kept ? ` (${r.kept.join('/')})` : ''}${r.player ? ` \u2014 ${r.band}` : ''}`).join(' \u00B7 ')));
        const last = Array.isArray(imm.last) && imm.last.length ? imm.last
            : (Array.isArray(imm.changes) ? imm.changes.map(x => `${x.name} ${({ hp: 'HP', mp: 'MP', stamina: 'Stamina' })[x.pool] || x.pool} ${Math.round(x.from)}\u2192${Math.round(x.to)}`) : []);
        if (last.length) rows.push(h('div', { class: 'rpgc-imm-chg' }, 'Last reply: ' + last.join(' \u00B7 ')));
        const log = Array.isArray(imm.log) ? imm.log.filter(e => e.lines && e.lines.length) : [];
        if (log.length > 1) {
            const det = h('details', { class: 'rpgc-imm-log' }, h('summary', null, `Fight log (${log.length})`),
                h('ol', null, log.slice().reverse().map(e => h('li', null, h('b', null, `Reply ${e.round}: `), e.lines.join(' \u00B7 ')))));
            det.open = !!state.open['imm-log'];
            det.dataset.openKey = 'imm-log'; det.addEventListener('toggle', () => { state.open['imm-log'] = det.open; });
            rows.push(det);
        }
        // Your numbers beside the enemy's, side by side (blokkat's idea)
        const cmp = live && ((sysCfg().abilities || {}).compare !== false) ? immCompare(imm) : null;
        if (cmp) rows.splice(rows.length - (rows[rows.length - 1] && rows[rows.length - 1].tagName === 'DETAILS' ? 1 : 0), 0, cmp);
        return h('div', { class: 'rpgc-imm' + (live ? ' live' : '') }, ...rows);
    }

    function storyRow() {
        const s = S();
        if (!s || !s.enabled || !state.chatId) return null;
        const btns = [];
        if (s.showPlotButtons) {
            btns.push(h('button', { class: 'rpgc-btn', title: 'Continue the last reply with a random twist', disabled: state.plotBusy ? true : null, onclick: () => plot('random') }, 'Plot twist'));
            btns.push(h('button', { class: 'rpgc-btn', title: 'Continue the last reply and push the story forward', disabled: state.plotBusy ? true : null, onclick: () => plot('natural') }, 'Move the story'));
        }
        btns.push(...fightButtons());
        btns.push(rereadButton());
        return btns.length ? h('div', { class: 'rpgc-story' }, btns) : null;
    }

    let plotTimer = null;
    function plot(kind) {
        if (!state.chatId || state.plotBusy) return;
        state.plotBusy = true;
        render();
        send({ type: 'plot', chatId: state.chatId, kind });
        clearTimeout(plotTimer);
        plotTimer = setTimeout(() => { if (state.plotBusy) { state.plotBusy = false; render(); } }, 15000);
    }

    async function runPlot(msg) {
        try {
            const url = msg.endpoint === 'continue' ? '/api/v1/generate/continue' : '/api/v1/generate';
            const body = { chat_id: msg.chatId, regen_feedback: msg.prompt, regen_feedback_position: 'user' };
            if (msg.endpoint === 'continue' && msg.messageId) body.message_id = msg.messageId;
            const res = await fetch(url, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify(body)
            });
            if (!res.ok) {
                let err = '';
                try { err = (await res.json())?.error || ''; } catch { /* not json */ }
                throw new Error(err || `HTTP ${res.status}`);
            }
            state.status = { kind: 'ok', text: msg.kind === 'random' ? 'Plot twist sent. Watch the chat.' : 'The story is moving on in the chat.' };
        } catch (e) {
            state.status = { kind: 'error', text: `Could not start the plot generation: ${e?.message || e}` };
        }
        state.plotBusy = false;
        clearTimeout(plotTimer);
        render();
    }

    // ─────────── settings: display, presets, plot, encounters ───────────

    function selectRow(label, value, options, onChange) {
        const sel = h('select', { 'aria-label': label, onchange: (e) => onChange(e.target.value) }, options.map(([v, t]) => h('option', { value: v }, t)));
        sel.value = value;
        return h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, label), sel);
    }

    function renderDisplaySettings() {
        const s = S();
        return section('s-display', 'Chat display', state.open, null,
            ...chatDisplaySettings(s),
            toggle('Show lock buttons', () => s.showLockIcons, v => { s.showLockIcons = v; }, 'Locked values stay as they are when the AI updates trackers.'),
            toggle('Show plot buttons', () => s.showPlotButtons, v => { s.showPlotButtons = v; }, hmsOn() ? 'Classic chats only. In HMS chats Move the world replaces them: the random twist list can break canon gating and hand out plot armor.' : undefined),
            h('h4', null, 'Weather effects'),
            toggle('Animate the weather', () => s.enableDynamicWeather, v => { s.enableDynamicWeather = v; }, 'A light overlay that follows the scene forecast and time.'),
            toggle('Draw it in front of the chat', () => s.weatherForeground, v => { s.weatherForeground = v; }, 'Off keeps it behind the chat.'),
            h('h4', null, 'Character portraits'),
            toggle('Enable portraits', () => s.enableAvatars, v => { s.enableAvatars = v; }, 'Adds a Portrait button to each present character. Uses your Lumiverse image-generation setup.'),
            s.enableAvatars ? promptArea('Portrait style', 'avatarPromptStyle', 'Built-in style instruction') : null);
    }

    // HUD card and dialogue: drawn when a message is shown, so the saved reply never changes.
    function chatDisplaySettings(s) {
        if (!s.chatDisplay || typeof s.chatDisplay !== 'object') s.chatDisplay = {};
        const d = s.chatDisplay;
        const on = (k, def) => (d[k] === undefined ? def : d[k] === true);
        const marks = on('colours', false) || on('emoji', false) || on('names', false);
        const pal = h('textarea', { rows: '8', 'aria-label': 'Emoji families', spellcheck: 'false', style: 'width:100%;font-size:13px;line-height:1.6',
            placeholder: state.paletteDefault || 'joy: 😊 😄 😁', onchange: (e) => { d.palette = e.target.value; saveSettings(false); } });
        pal.value = d.palette || '';
        const under = ['panel', 'thoughts', 'off'].includes(d.states) ? d.states : (s.showThoughtsInChat === false ? 'off' : 'panel');
        return [
            h('h4', null, 'Under each reply'),
            selectRow('Show', under, [['panel', 'Internal states: scene, people, bonds, plot'], ['thoughts', 'Thoughts only'], ['off', 'Nothing']],
                v => { d.states = v; if (v === 'thoughts') s.showThoughtsInChat = true; saveSettings(); }),
            under === 'panel' ? selectRow('Open on', ['scene', 'people', 'minds', 'bonds', 'plot', 'map'].includes(d.statesTab) ? d.statesTab : 'people',
                [['scene', 'Scene'], ['people', 'People (with thoughts)'], ['minds', 'Minds'], ['bonds', 'Bonds'], ['plot', 'Plot'], ['map', 'Map']], v => { d.statesTab = v; saveSettings(); }) : null,
            under === 'panel' ? toggle('Start open', () => on('statesOpen', true), v => { d.statesOpen = v; }, 'What the side-panel block said about each reply, with what moved. Display only; never sent to the model.') : null,
            h('h4', null, 'Map: where everyone stands'), sectionLink('s-maps', 'All the map settings are in Maps'),
            (() => { if (!s.positions || typeof s.positions !== 'object') s.positions = {}; return selectRow('Track positions', ['fights', 'always'].includes(s.positions.mode) ? s.positions.mode : 'off',
                [['off', 'Off'], ['fights', 'Only in fights (recommended)'], ['always', 'Every reply (more tokens, slower)']], v => { s.positions.mode = v; saveSettings(); }); })(),
            h('p', { class: 'rpgc-note' }, 'The model draws each room once, from the location\u2019s lorebook entry when it has one, then only moves people in it. While it is on it costs about 200 tokens of request plus a short answer per reply. The map shows in Internal states and in the side panel.'),
            toggle('Map bank: keep every drawn room for the whole world', () => !s.positions || s.positions.bank !== false, v => { if (!s.positions || typeof s.positions !== 'object') s.positions = {}; s.positions.bank = v; },
                'A place is drawn once: coming back to it, or a new chat with the same bot, uses the saved room. The bank is in the Map card; the Atlas shows a saved map for each place that has one.'),
            h('h4', null, 'HUD card'),
            toggle('Show the HUD as a card', () => on('hudCard', true), v => { d.hudCard = v; },
                'The World State drawn as a card in the chat: time, place, your lines, quests and inline blocks. The saved reply keeps its plain text, so every lorebook entry keeps loading. • marks a line that loads one.'),
            on('hudCard', true) ? selectRow('Card colours', ['app', 'lantern', 'tidepool', 'dusk', 'paper'].includes(d.hudTheme) ? d.hudTheme : 'world',
                [['world', 'The bot\u2019s world (Re:Zero, Overlord, Classroom of the Elite, Mushoku Tensei, SCP, Harry Potter)'], ['app', 'Follow Lumiverse'], ['lantern', 'Lantern (warm, dark)'], ['tidepool', 'Tidepool (teal, dark)'], ['dusk', 'Dusk (plum, dark)'], ['paper', 'Paper (light)']], v => { d.hudTheme = v; saveSettings(); }) : null,
            on('hudCard', true) ? toggle('Start with the text version open', () => on('hudRawOpen', false), v => { d.hudRawOpen = v; }) : null,
            on('hudCard', true) ? selectRow('HUD style', d.hudStyle === 'pills' ? 'pills' : 'card', [['card', 'Rows (the whole card)'], ['pills', 'Pills (short; tap a long one to open it)']], v => { d.hudStyle = v; saveSettings(); }) : null,
            h('h4', null, 'Letters, notes and books'),
            toggle('Draw them as the real thing', () => on('papers', true), v => { d.papers = v; },
                'A letter on old paper, a note, a book page, a phone thread, a sign or a file, right where it is in the reply. They also wait in the Letters and notes card, to read again.'),
            on('papers', true) ? toggle('Ask the model for them', () => on('papersAsk', false), v => { d.papersAsk = v; }, 'HMS Reporter 1.4 asks for them itself. Turn this on with another preset.') : null,
            on('papers', true) ? toggle('Remind the story of contracts in force', () => on('papersContracts', true), v => { d.papersContracts = v; }, 'A short line with each contract\u2019s terms, sent with the statuses, so the story keeps them (2.9).') : null,
            h('h4', null, 'Dialogue'),
            toggle('Emoji before each spoken line', () => on('emoji', false), v => { d.emoji = v; if (v) d.emojiFree = false; },
                'A reading aid: one emoji for the feeling the speaker shows, from the same family every time, never the same one twice in a row.'),
            toggle('Let the model add its own emoji', () => on('emojiFree', false), v => { d.emojiFree = v; if (v) d.emoji = false; },
                'The model writes the emoji itself: any emoji, as many as it likes, anywhere in the prose. Turns off the one above.'),
            toggle('Colour each speaker', () => on('colours', false), v => { d.colours = v; }, 'Each character keeps one colour for the whole chat.'),
            toggle('Speaker’s name before each line', () => on('names', false), v => { d.names = v; }),
            marks ? toggle('Tone of voice', () => on('tones', true), v => { d.tones = v; }, 'From FrankenSIM: a line can be whispered, steady, trembling or biting, and is drawn that way (italic, firm, spaced or bold). The speaker keeps their colour.') : null,
            marks ? h('p', { class: 'rpgc-note' }, 'The model now marks each spoken line as ', h('code', null, '[D:Name:mood]"…"[/D]'),
                ' and the extension draws the rest, so turning these on or off needs no new replies. Older messages redraw after you reload the page. This replaces “Dialogue coloring” under Story extras while it is on.') : null,
            on('emoji', false) ? h('div', null,
                h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Emoji families'),
                    h('button', { class: 'rpgc-mini', title: 'Copy the built-in list in, to edit it', onclick: () => { pal.value = state.paletteDefault || ''; d.palette = pal.value; saveSettings(false); } }, 'Edit the built-in list'),
                    h('button', { class: 'rpgc-mini', title: 'Go back to the built-in list', onclick: () => { pal.value = ''; d.palette = ''; saveSettings(false); } }, 'Reset')),
                pal,
                h('p', { class: 'rpgc-note' }, 'One family per line: the feeling, a colon, then its emojis. Empty uses the built-in list (42 feelings). The model is told these feeling names.')) : null
        ];
    }

    function renderPresetSettings() {
        const s = S();
        const pm = s.presetManager || {};
        const presets = Object.values(pm.presets || {}).sort((a, b) => String(a.name).localeCompare(String(b.name)));
        const sel = h('select', { 'aria-label': 'Preset', onchange: (e) => { state.presetSel = e.target.value; render(); } },
            h('option', { value: '' }, presets.length ? 'Choose a preset' : 'No presets yet'),
            presets.map(p => h('option', { value: p.id }, `${p.name}${p.id === pm.defaultPresetId ? ' (default)' : ''}${p.id === pm.activePresetId ? ' • in use' : ''}`)));
        const selected = state.presetSel && pm.presets?.[state.presetSel] ? state.presetSel : (pm.activePresetId && pm.presets?.[pm.activePresetId] ? pm.activePresetId : '');
        sel.value = selected;
        const id = () => sel.value;
        const nameIn = h('input', { type: 'text', placeholder: 'Preset name', 'aria-label': 'Preset name' });
        const op = (o, extra = {}) => send({ type: 'preset', chatId: state.chatId, op: o, id: id(), ...extra });
        const need = (fn) => () => { if (!id()) { state.status = { kind: 'info', text: 'Choose a preset first.' }; render(); return; } fn(); };
        const charId = state.characterId;
        const linked = charId ? pm.characterAssociations?.[charId] : null;
        const fileIn = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none', onchange: async (e) => {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            try {
                const data = JSON.parse(await f.text());
                send({ type: 'preset', chatId: state.chatId, op: 'import', preset: data });
            } catch {
                state.status = { kind: 'error', text: 'That file is not valid JSON.' };
                render();
            }
            e.target.value = '';
        } });
        const exportPreset = () => {
            const p = pm.presets[id()];
            const blob = new Blob([JSON.stringify({ format: 'rpg-companion-preset', name: p.name, trackerConfig: p.trackerConfig }, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `${String(p.name).replace(/[^\w\- ]+/g, '_') || 'preset'}.json`;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        };
        return section('s-presets', 'Tracker field presets', closedByDefault('s-presets'), pm.activePresetId && pm.presets?.[pm.activePresetId] ? pm.presets[pm.activePresetId].name : null,
            h('p', { class: 'rpgc-note' }, 'A preset stores your whole tracker setup: stats, status, skills, attributes, scene and character fields.'),
            h('div', { class: 'rpgc-row' }, sel),
            h('div', { class: 'rpgc-row' },
                h('button', { class: 'rpgc-btn', onclick: need(() => op('load')) }, 'Load'),
                h('button', { class: 'rpgc-btn', onclick: need(() => op('save')) }, 'Save current setup into it'),
                h('button', { class: 'rpgc-btn', onclick: need(exportPreset) }, 'Export')),
            h('div', { class: 'rpgc-row' },
                h('button', { class: 'rpgc-btn', onclick: need(() => op('set_default')) }, 'Make default'),
                pm.defaultPresetId ? h('button', { class: 'rpgc-btn', onclick: () => send({ type: 'preset', chatId: state.chatId, op: 'set_default', id: null }) }, 'Clear default') : null,
                h('button', { class: 'rpgc-btn danger', onclick: need(async () => {
                    const name = pm.presets[id()]?.name || 'this preset';
                    const res = ctx.ui.showConfirm ? await ctx.ui.showConfirm({ title: 'Delete preset?', message: `"${name}" will be removed.`, variant: 'danger', confirmLabel: 'Delete' }) : { confirmed: window.confirm(`Delete "${name}"?`) };
                    if (res?.confirmed) { state.presetSel = ''; op('delete'); }
                }) }, 'Delete')),
            charId ? h('div', { class: 'rpgc-row' },
                linked
                    ? h('span', { class: 'rpgc-note' }, `This character uses "${pm.presets?.[linked]?.name || 'a deleted preset'}".`)
                    : h('span', { class: 'rpgc-note' }, 'No preset linked to this character.'),
                linked
                    ? h('button', { class: 'rpgc-btn', onclick: () => send({ type: 'preset', chatId: state.chatId, op: 'unassociate', characterId: charId }) }, 'Unlink')
                    : h('button', { class: 'rpgc-btn', onclick: need(() => op('associate', { characterId: charId })) }, 'Link selected preset to this character')) : null,
            h('div', { class: 'rpgc-row' }, nameIn,
                h('button', { class: 'rpgc-btn', onclick: () => { const n = nameIn.value.trim(); if (!n) { nameIn.focus(); return; } send({ type: 'preset', chatId: state.chatId, op: 'create', name: n }); } }, 'Save as new'),
                h('button', { class: 'rpgc-btn', onclick: need(() => { const n = nameIn.value.trim(); if (!n) { nameIn.focus(); return; } op('rename', { name: n }); }) }, 'Rename')),
            h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn', onclick: () => fileIn.click() }, 'Import preset file'), fileIn));
    }

    const TENSES = [['story', 'Match the story'], ['present', 'Present'], ['past', 'Past']];
    const PERSONS = [['first', 'First person'], ['second', 'Second person'], ['third', 'Third person']];
    const NARRATIONS = [['omniscient', 'Omniscient'], ['limited', 'Limited']];

    function narrativeRows(title, obj) {
        return [
            h('h4', null, title),
            selectRow('Tense', obj.tense, TENSES, v => { obj.tense = v; saveSettings(false); }),
            selectRow('Person', obj.person, PERSONS, v => { obj.person = v; saveSettings(false); }),
            selectRow('Narration', obj.narration, NARRATIONS, v => { obj.narration = v; saveSettings(false); }),
            textInput('Point of view', () => obj.pov, v => { obj.pov = v.trim() || 'narrator'; }, { placeholder: 'narrator' })
        ];
    }

    function renderEncounterSettings() {
        const s = S();
        const es = s.encounterSettings;
        if (!isObj(es.dnd)) es.dnd = { deathSaves: true, crits: true, massiveDamage: true, obedienceRolls: true };
        const I = () => (s.immersive = s.immersive || {});
        const diffSel = h('select', { 'aria-label': 'Difficulty', onchange: (e) => { es.difficulty = e.target.value; saveSettings(false); render(); } },
            h('option', { value: 'story' }, 'Story \u2014 the odds lean your way; a loss is never death'),
            h('option', { value: 'normal' }, 'Normal \u2014 fair odds; death is possible but rare'),
            h('option', { value: 'hard' }, 'Hard \u2014 the odds favour the enemy; a loss can maim or kill'),
            h('option', { value: 'hardcore' }, 'Hardcore \u2014 no mercy; a loss is death'));
        diffSel.value = es.difficulty || 'normal';
        const styleSel = h('select', { 'aria-label': 'How narrative fights resolve', onchange: (e) => { es.style = e.target.value; saveSettings(false); render(); } },
            h('option', { value: 'engine' }, 'Engine rules \u2014 the bot\u2019s own system'),
            h('option', { value: 'power' }, 'Power level, feats, hax and counters'),
            h('option', { value: 'fiction' }, 'Fiction alone'));
        styleSel.value = es.style || 'engine';
        const engageSel = h('select', { 'aria-label': 'When a fight starts in the story', onchange: (e) => { I().autoEngage = e.target.value; saveSettings(false); } },
            h('option', { value: 'off' }, 'Nothing \u2014 I press a button'),
            h('option', { value: 'immersive' }, 'Start an immersive fight'),
            h('option', { value: 'turnbased', disabled: dndOn() ? null : true }, dndOn() ? 'Open the turn-based window' : 'Open the turn-based window (needs D&D)'));
        engageSel.value = ['immersive', 'turnbased'].includes(I().autoEngage) ? I().autoEngage : 'off';
        return section('s-enc', 'Fights', closedByDefault('s-enc'), null,
            toggle('Fights on', () => s.encounterSettings.enabled, v => { s.encounterSettings.enabled = v; }, 'Shows the fight buttons: Immersive, and Turn-based when D&D is on. (It was under Chat and panel extras before 2.4.)'),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'rpgc-note' }, 'Lore for fights: '), sectionLink('s-lore', 'Lorebook context')),
            h('p', { class: 'rpgc-note' }, 'Two different ways to fight. Immersive: you keep writing in the chat and the side panel tracks everyone. Turn-based: a fight window opens and the extension runs D&D rules.'),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Difficulty'), diffSel),
            h('p', { class: 'rpgc-note' }, ({ story: 'Immersive: the odds lean your way. Turn-based: enemies are weaker (HP \u00D70.7, AC and to-hit \u22122), fleeing is easier, and three failed death saves leave you out of the fight rather than dead.', normal: 'Fair odds in both.', hard: 'Immersive: the odds favour the enemy. Turn-based: enemies are tougher (HP \u00D71.25, AC and to-hit +1) and fleeing is harder.', hardcore: 'Immersive: no mercy, a loss is death. Turn-based: enemies HP \u00D71.5, AC and to-hit +2, fleeing much harder, and massive damage kills at half your max HP.' })[es.difficulty || 'normal']),

            h('h4', null, 'Immersive fights'),
            h('p', { class: 'rpgc-note' }, 'No window and no turns: you fight by writing in the chat, and HP, MP, Stamina and effects ride along with every message so the story writes the wounds, the slowing blade and the forced spells. Your own HP and MP come from the WORLD STATE HUD when your engine prints them; everyone else, and Stamina, the extension tracks.'),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'How it resolves'), styleSel),
            h('p', { class: 'rpgc-note' }, {
                engine: 'Follows the bot\u2019s engine: COTE rolls its own dice, Overlord runs on level gaps and tiers, Re:Zero on ranks and Authorities.',
                power: 'Power level and demonstrated feats decide an exchange; hax bypasses raw power only within its rules, and a counter answers hax. Study an enemy to learn their feats, hax and counters.',
                fiction: 'No system: what these fighters could plausibly do to each other decides it. Power gaps still hold.'
            }[es.style || 'engine']),
            toggle('Fate dice', () => !!es.fateDice, v => { es.fateDice = v; }, 'A true-random die for every fighter with each message you send. It leans how well an attempt goes \u2014 never whether the engine allows it. A swipe keeps its dice.'),
            es.fateDice ? h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Die sides'),
                h('input', { type: 'number', min: '2', max: '100', value: String(es.combatDiceSides || 20), 'aria-label': 'Die sides', onchange: (e) => { es.combatDiceSides = Math.max(2, Math.min(100, parseInt(e.target.value, 10) || 20)); e.target.value = String(es.combatDiceSides); saveSettings(false); } })) : null,
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'When a fight starts in the story'), engageSel),
            h('p', { class: 'rpgc-note' }, 'Watches for a clear opening \u2014 a weapon drawn on you, an attack, a charge \u2014 in a new reply. It never fires twice on the same reply, and never while a fight is running.'),
            toggle('Track effects and how long they last', () => I().statuses !== false, v => { I().statuses = v; }, 'Bleeding, stunned, pinned, inside a barrier\u2026 An effect stays on a fighter until the story ends it.'),
            toggle('Track what each fighter just did', () => I().moves !== false, v => { I().moves = v; }, 'And what each enemy is visibly winding up.'),
            toggle('Enemies keep a hidden plan', () => I().plans !== false, v => { I().plans = v; }, 'The story remembers what each enemy intends from one reply to the next; you only see the telegraph. Study an enemy to learn more.'),
            toggle('Describe everyone\u2019s condition, not only yours', () => I().tellForEveryone !== false, v => { I().tellForEveryone = v; }, 'Off: only your own condition is put into words for the story. Everyone keeps their numbers either way.'),
            toggle('Stop tracking once the fight is decided', () => I().endOnOutcome !== false, v => { I().endOnOutcome = v; }, 'One side down, or one side gone.'),
            toggle('Ask the story to report the fight each reply', () => I().askEachTurn !== false, v => { I().askEachTurn = v; }, 'Off means the numbers only move when you correct them by hand.'),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Fight log length'),
                h('input', { type: 'number', min: '3', max: '50', value: String(I().logSize ?? 12), 'aria-label': 'Replies kept in the fight log', onchange: (e) => { I().logSize = Math.max(3, Math.min(50, parseInt(e.target.value, 10) || 12)); e.target.value = String(I().logSize); saveSettings(false); } })),

            h('h4', null, 'Turn-based fights'),
            h('p', { class: 'rpgc-note' }, dndOn() ? 'Turn-based fights run D&D rules. Their settings are under ' : 'Turn-based fights run D&D rules, and D&D is switched off. Turn it on under ', sectionLink('s-dnd', 'D&D')),

            h('h4', null, 'Legacy'),
            toggle('Show the narrative fight window', () => !!es.legacyWindow, v => { es.legacyWindow = v; }, 'The fight window from 1.8, with turns and menus where the model judges each action. It uses the style, fate dice and difficulty above.'));
    }

