// ─────────────────────────── setup ───────────────────────────

export function setup(ctx) {
    const state = {
        chatId: null,
        userName: 'You',
        data: { userStats: null, infoBox: null, characters: null },
        settings: null,
        busy: false,
        busySince: 0,
        view: 'trackers',
        invTab: 'onPerson',
        open: { chapter: false },
        locks: {},
        checkpoint: null,
        encounter: null,
        encounterBusy: false,
        encounterActive: false,
        encounterFor: null,
        encounterNotice: null,
        encPick: null,
        encOrders: {},        // pending orders to allies, sent with the next action
        encOrderFor: null,    // the ally an order is being built for
        encExploit: null,     // intel the next action acts on
        encTab: 'physical',
        encOrderTab: 'physical',
        plotBusy: false,
        characterId: null,
        presetSel: '',
        song: null,
        hms: null,
        worldBusy: false,
        encHistory: null,
        showHistory: false,
        expectPush: false,
        expectPushSince: 0,
        avatars: {},
        avatarBusy: {}
    };

    // FE-10: a line the panel itself writes (a failed portrait, a blocked pop-up, a bad file) is not wiped by the next push of an
    // unchanged backend status. It stays about 15 seconds, or until the backend has something newer to say.
    // Writing state.status from the panel goes through the setter; the backend's own status goes through backendStatus().
    const LOCAL_STATUS_MS = 15000;
    let statusNow = null, statusLocalAt = 0, statusBackendJson = 'null';
    Object.defineProperty(state, 'status', {
        enumerable: true, configurable: true,
        get() { return statusNow; },
        set(v) { statusNow = v || null; statusLocalAt = v ? Date.now() : 0; }
    });
    function backendStatus(st) {
        const json = JSON.stringify(st || null);
        const unchanged = json === statusBackendJson;
        statusBackendJson = json;
        if (unchanged && statusNow && statusLocalAt && statusNow.kind !== 'busy' && Date.now() - statusLocalAt < LOCAL_STATUS_MS) return;
        statusNow = st || null; statusLocalAt = 0;
    }

    const removeStyle = ctx.dom.addStyle(CSS);
    const tab = ctx.ui.registerDrawerTab({
        id: 'rpg-companion-hms',
        title: 'Primordia — The Living World Cradle',
        shortName: 'RPG',
        headerTitle: 'Primordia — The Living World Cradle',
        description: 'The side panel for HMS bots: the HUD as cards, people, quests, the map, fights, the Chronicle, and a guide',
        keywords: ['rpg', 'hms', 'tracker', 'hud', 'quests', 'dice', 'guide'],
        iconSvg: ICON_SVG
    });
    const root = h('div', { class: 'rpgc' });
    // A collapsible saves where it is going the moment it is clicked. The browser's own toggle event
    // comes later; a repaint in between (a reply landing, the panel refreshing) used to rebuild it in its
    // old state, so a section snapped shut \u2014 or back open \u2014 as if by itself.
    root.addEventListener('click', (e) => {
        const sum = e.target && e.target.closest ? e.target.closest('summary') : null;
        if (!sum) return;
        const ctl = e.target.closest('button, a, input, select, textarea, label');
        if (ctl && ctl !== sum && sum.contains(ctl)) return;          // a control inside the header does its own thing
        const det = sum.parentElement;
        if (det && det.tagName === 'DETAILS' && det.dataset.openKey) state.open[det.dataset.openKey] = !det.open;
    }, true);
    tab.root.appendChild(root);

    const refreshAction = ctx.ui.registerInputBarAction({ id: 'rpgh-refresh', label: 'Refresh side panel', iconSvg: SMALL_ICON });
    refreshAction.onClick(() => requestRefresh());
    const openAction = ctx.ui.registerInputBarAction({ id: 'rpgh-open', label: 'Open Primordia' });
    openAction.onClick(() => tab.activate());
    const fightAction = ctx.ui.registerInputBarAction({ id: 'rpgh-fight', label: 'Start or resume a fight' });
    fightAction.onClick(() => openFightChooser());
    const worldAction = ctx.ui.registerInputBarAction({ id: 'rpgh-world', label: 'Move the world' });
    worldAction.onClick(() => { if (state.chatId) send({ type: 'world_moves', chatId: state.chatId }); });

    // The three actions that spend tokens or write to the chat follow the Enabled
    // toggle. Opening the panel stays available so the toggle can be found again.
    let actionsEnabled = null;
    function syncActionAvailability() {
        const s = state.settings;
        const on = !!(s && s.enabled) && !!state.chatId;
        // The fight button also follows "Enable fights", like the fight buttons in the panel.
        const fights = on && s.encounterSettings?.enabled !== false;
        const key = `${on}|${fights}`;
        if (key === actionsEnabled) return;
        actionsEnabled = key;
        for (const a of [refreshAction, worldAction]) {
            try { a.setEnabled?.(on); } catch { /* host may not support it */ }
        }
        try { fightAction.setEnabled?.(fights); } catch { /* host may not support it */ }
    }

    // ── backend comms ──
    const send = (payload) => ctx.sendToBackend(payload);
    const requestState = (extra = {}) => send({ type: 'get_state', chatId: state.chatId, characterId: state.characterId, ...extra });
    function requestRefresh() {
        if (!state.chatId || state.busy) return;
        state.busy = true;
        state.busySince = Date.now();
        state.status = { kind: 'busy', text: 'Generating trackers with a separate call…' };
        render();
        send({ type: 'refresh', chatId: state.chatId });
    }
    function cancelRefresh() {
        if (!state.chatId) return;
        state.busy = false;
        render();
        send({ type: 'cancel_refresh', chatId: state.chatId });
    }

    let saveTimer = null, trackersUnsent = null;
    function sendTrackers(u) { send({ type: 'save_trackers', chatId: u.chatId, data: u.data }); }
    function saveTrackers() {
        clearTimeout(saveTimer);
        const u = { chatId: state.chatId, data: clone(state.data) };
        trackersUnsent = u;
        saveTimer = setTimeout(() => { trackersUnsent = null; sendTrackers(u); }, 350);
    }
    function flushTrackers() {        // the teardown sends what is still waiting, as flushSettings does (FE-9)
        if (!trackersUnsent) return;
        clearTimeout(saveTimer);
        const u = trackersUnsent; trackersUnsent = null;
        try { sendTrackers(u); } catch { /* the page is closing */ }
    }
    let settingsTimer = null;
    // A change made here holds until the backend has taken it. Otherwise any state that arrived in between (the
    // heartbeat, a reply landing) put the old settings back for a moment, and a second change in that moment lost the first.
    let settingsRev = 0, settingsWait = 0, settingsUnsent = null;
    function saveSettings(rerender = true) {
        clearTimeout(settingsTimer);
        const settings = clone(state.settings);
        const rev = settingsRev = Math.max(settingsRev + 1, Date.now());   // FE-13: above any rev an earlier load of the panel sent
        settingsWait = Date.now() + 6000;
        settingsUnsent = { settings, rev };
        settingsTimer = setTimeout(() => { settingsUnsent = null; send({ type: 'save_settings', chatId: state.chatId, settings, rev }); }, 300);
        if (rerender) render();
    }
    function flushSettings() {
        if (!settingsUnsent) return;
        clearTimeout(settingsTimer);
        const u = settingsUnsent; settingsUnsent = null;
        try { send({ type: 'save_settings', chatId: state.chatId, settings: u.settings, rev: u.rev }); } catch { /* the page is closing */ }
    }

    function keepPaintedObjects(before) {
        for (const k of Object.keys(state)) {
            const d = Object.getOwnPropertyDescriptor(state, k);
            if (!d || d.get || d.set) continue;      // an accessor (status) keeps its own bookkeeping
            const was = before[k], now = state[k];
            if (was === now || !was || !now || typeof was !== 'object' || typeof now !== 'object') continue;
            try { if (JSON.stringify(was) === JSON.stringify(now)) state[k] = was; } catch { /* not comparable: keep the new one */ }
        }
    }

    const unsubBackend = ctx.onBackendMessage((msg) => {
        if (!msg) return;
        if (msg.type === 'diagnostics') { onDiagnostics(msg); return; }
        if (msg.type === 'hud_edited') { onHudEdited(msg); return; }
        if (msg.type === 'catalog') {
            if (msg.chatId === state.chatId) { state.catalog = msg.catalog ? { ...msg.catalog, chatId: msg.chatId } : { none: true, chatId: msg.chatId, pages: [] }; state.catReq = false; render(); }
            return;
        }
        if (msg.type === 'catalog_check') {
            if (msg.chatId === state.chatId && state.ng && msg.text === ngText()) { state.ng.warnings = msg.warnings || []; render(); }
            return;
        }
        if (msg.type === 'mapbank_view') {
            state.mapView = msg.svg ? { key: msg.key, svg: msg.svg, vars: msg.vars || '', name: msg.name || '' } : null;
            render();
            return;
        }
        if (msg.type === 'map_picture') {     // the player's own picture of a place on the map, by the place's number; null = there is none
            if (msg.chatId === state.chatId) { state.mapPics = { ...state.mapPics, [msg.map]: msg.data ? { at: msg.at, data: msg.data } : null }; render(); }
            return;
        }
        if (msg.type === 'chronicle') {
            if (msg.chatId === state.chatId) { state.chronData = msg.chronicle ? { ...msg.chronicle, chatId: msg.chatId } : { none: true, chatId: msg.chatId, version: null, entries: [] }; state.chronReq = false; render(); }
            return;
        }
        if (msg.type === 'building') {
            if (msg.chatId === state.chatId) { state.buildingView = msg.building ? { ...msg.building, key: msg.building.key || msg.key } : null; state.mapMode = 'building'; render(); }
            return;
        }
        if (msg.type === 'atlas') {
            state.atlasReq = false;   // an answer for another chat is dropped below, but the request is over either way (FE-7)
            if (msg.chatId === state.chatId) { state.atlasData = msg.atlas || { version: null, nodes: [], none: true };
                if (state.atlasData.nodes) state.atlasIndex = new Map(state.atlasData.nodes.map(n => [n.id, n])); render(); }
            return;
        }
        if (msg.type === 'connections') {
            state.connections = { available: !!msg.available, list: Array.isArray(msg.list) ? msg.list : [] };
            state.connReq = false;
            render();
            return;
        }
        if (msg.type === 'plot_prompt') {
            if (msg.chatId === state.chatId) runPlot(msg);
            return;
        }
        if (msg.type === 'encounter') {
            if (msg.chatId !== state.chatId && msg.chatId !== state.encounterFor) return;
            if (!encModal || msg.chatId === (state.encounterFor || state.chatId)) {
                state.encounter = msg.encounter || null;
                state.encounterBusy = !!msg.busy;
                // Orders and half-built picks belong to one fight; a fight that ended takes them along.
                if (!state.encounter || state.encounter.phase !== 'combat') { state.encOrders = {}; state.encOrderFor = null; state.encExploit = null; state.encPick = null; }
                if (msg.notice) state.encounterNotice = msg.notice;
            }
            if (msg.chatId === state.chatId) state.encounterActive = !!(msg.encounter && msg.encounter.active);
            renderEncounter();
            render(true);
            return;
        }
        if (msg.type === 'encounter_history') {
            if (msg.chatId === state.chatId) { state.encHistory = msg.logs || []; renderEncounter(); }
            return;
        }
        if (msg.type === 'fight_engaged') {
            if (msg.chatId !== state.chatId) return;
            if (msg.mode === 'turnbased' && dndOn()) openEncounter('dnd');
            else { state.status = { kind: 'ok', text: 'A fight started in the story. The panel is tracking it.' }; render(); }
            return;
        }
        if (msg.type === 'fight_disengaged') {
            if (msg.chatId !== state.chatId) return;
            try { if (encModal) encModal.dismiss(); } catch { /* ignore */ }
            state.status = { kind: 'info', text: 'The reply that started the fight was swiped or deleted, so the fight window closed.' };
            render();
            return;
        }
        if (msg.type === 'avatar_status') {
            const key = msg.name;
            if (msg.busy) state.avatarBusy[key] = true;
            else {
                delete state.avatarBusy[key];
                if (msg.url) state.avatars[key] = { url: msg.url };
                if (msg.error) state.status = { kind: 'error', text: msg.error };
            }
            render();
            return;
        }
        if (msg.type !== 'state') return;
        if (msg.chatId && state.chatId && msg.chatId !== state.chatId) return;
        const before = { ...state };   // FE-12: the objects the panel was painted with, put back below if this push changes nothing
        if (msg.settings) {
            const mine = settingsRev > 0 && Date.now() < settingsWait && !(Number(msg.settingsRev) >= settingsRev);
            if (!mine || !state.settings) { state.settings = msg.settings; settingsWait = 0; }
            if (!mine && Number(msg.settingsRev) > settingsRev) settingsRev = Number(msg.settingsRev);   // FE-13: continue from the backend's count
        }
        if (msg.paletteDefault) state.paletteDefault = msg.paletteDefault;
        if (msg.perch !== undefined) state.perch = msg.perch;      // Ask Perch: the player's own answers, whatever chat is open
        // A message for no chat (chatId null: a settings change made elsewhere, the startup push) carries settings only; it says nothing about the open chat
        if (msg.chatId !== undefined && msg.chatId !== null) {
            if (msg.data) state.data = msg.data;
            else if (!msg.status || msg.status.kind !== 'error') state.data = { userStats: null, infoBox: null, characters: null };
            if (msg.userName) state.userName = msg.userName;
            const wasBusy = state.busy;
            state.busy = !!msg.busy;
            if (state.busy && !wasBusy) state.busySince = Date.now();
            backendStatus(msg.status);
            state.locks = msg.locks || {};
            state.checkpoint = msg.checkpoint || null;
            if (msg.encounterActive !== undefined) state.encounterActive = !!msg.encounterActive;
            if (msg.song !== undefined) state.song = msg.song;
            if (msg.hms !== undefined) state.hms = msg.hms;
            if (msg.extras !== undefined) state.extras = msg.extras;
            if (msg.sandbox !== undefined) state.sandboxInfo = msg.sandbox;
            if (msg.cost !== undefined) state.cost = msg.cost;
            if (msg.lore !== undefined) state.lore = msg.lore;
            if (msg.dnd !== undefined) state.dnd = msg.dnd;
            if (msg.version) state.version = msg.version;
            if (msg.chapters !== undefined) state.chapters = msg.chapters;
            if (msg.chronicle !== undefined) state.chronicle = msg.chronicle;
            if (msg.newGame !== undefined) state.newGame = msg.newGame;
            if (msg.ooc !== undefined) state.ooc = msg.ooc;
            if (msg.world !== undefined) state.world = msg.world;
            if (msg.plotView !== undefined) state.plotView = msg.plotView;
            if (msg.injuries !== undefined) state.injuries = msg.injuries;
            if (msg.hudSheet !== undefined) state.hudSheet = msg.hudSheet;
            if (msg.immersive !== undefined) state.immersive = msg.immersive;
            if (msg.immBusy !== undefined) state.immBusy = !!msg.immBusy;
            if (msg.avatars) state.avatars = msg.avatars;
        }
        if (state.settings && panelMode() !== state.panelApplied) { state.panelApplied = panelMode(); applyPanelMode(); }
        state.expectPush = false;
        syncActionAvailability();
        // FE-6: a push that changes nothing the panel shows leaves the DOM alone (a selection, scroll positions and animations survive)
        // FE-12: the controls on screen hold the objects they were drawn with (a toggle writes into its settings object). Every
        // object this push replaced with an equal copy is put back, whether the repaint is skipped (FE-6) or put off while the
        // player types; else a tap or a typed setting would write into an object nothing reads any more, and the next save
        // would send the old value.
        keepPaintedObjects(before);
        const answered = mapHandAnswered();       // a refused change to the map brings the same state again, and the map shows it still
        if (!answered && !pendingRender && paintSig !== null && stateSig() === paintSig) return;
        render(true);
    });

    // ── chat tracking ──
    /** Everything the panel holds for one chat. Emptied when the chat changes, and on the way into and out of the
     *  test zone, so nothing of one shows in the other while the next state is on its way. */
    function resetChatScope() {
        state.data = { userStats: null, infoBox: null, characters: null };
        state.busy = false;
        state.locks = {};
        state.checkpoint = null;
        state.encounterActive = false;
        state.status = null;
        state.hms = null; state.extras = null;
        state.lore = null;
        state.immersive = null;
        state.immBusy = false;
        state.immEdit = null;
        state.dnd = null;
        state.chapters = null;
        state.chEdit = null;
        state.chronicle = null;
        state.chronData = null;
        state.chronReq = false;
        state.newGame = null; state.catalog = null; state.catReq = false; state.ng = null;
        state.ooc = null;
        state.world = null;
        state.hudSheet = null;
        state.plotView = null;
        state.injuries = null;
        state.cost = null; state.costOpen = false;
        state.hlZone = null; state.hlMeasEdit = false; state.hlMeasVals = {}; state.raceFormText = '';
        // the views of the old chat (FE-7, FE-11): a new chat opens on its default view
        if (state.mapHand) mapHandSend();
        state.mapHand = null; state.mapMove = null; state.mapHeld = null; state.mapSetup = null; state.mapPicOpen = null; state.mapPicAsked = null; state.mapPicSay = '';
        state.atlasReq = false; state.mapPics = null; state.atlasData = null; state.atlasIndex = null; state.mapAt = null; state.mapZoom = null; state.mapFloor = null; state.mapStages = null; state.mapTrail = null; state.atlasSel = null;
        state.phoneWith = null; state.npcEdit = null; state.planSel = null; state.planFloor = null; state.mapView = null;
        state.buildingView = null; state.sheetEdit = null; state.wxOpen = false;
        // what was typed or picked in the old chat (H2B-14): the OOC question box, the Chronicle's filter and person, the paper being read
        closeEncounterWindow();
        state.encounter = null; state.encounterNotice = null;
        state.oocDraft = ''; state.chronWho = null; state.chronFilter = null; state.paperPick = null;
    }
    function syncChat() {
        if (state.sandbox) return;   // the test zone is not a Lumiverse chat; stay in it
        let chatId = null;
        let characterId = null;
        try {
            const active = ctx.getActiveChat();
            chatId = active?.chatId ?? null;
            characterId = active?.characterId ?? null;
        } catch { chatId = null; }
        if (chatId !== state.chatId || characterId !== state.characterId) {
            const chatChanged = chatId !== state.chatId;
            state.chatId = chatId;
            state.characterId = characterId;
            if (chatChanged) resetChatScope();
            syncActionAvailability();
            render();
            requestState({ refreshName: true });
        }
    }
    let pollTick = 0;
    const pollTimer = setInterval(() => {
        syncChat();
        // If the backend never reports back, stop showing the busy state
        const limit = ((state.settings?.trackerTimeoutSec || 180) + 30) * 1000;
        if (state.busy && state.busySince && Date.now() - state.busySince > limit) {
            state.busy = false;
            state.status = { kind: 'error', text: 'No answer from the tracker call. Check the Lumiverse console for [RPG Companion] messages.' };
            render();
        }
        // Self-heal: if a reply just landed and a push was missed, re-request state.
        // Also a slow heartbeat so the panel can never sit stale for long.
        pollTick++;
        const editing = userTyping();
        if (state.chatId && !editing && (state.expectPush || pollTick % 6 === 0)) {
            if (state.expectPush && Date.now() - (state.expectPushSince || 0) > 1500) { state.expectPush = false; requestState(); }
            else if (!state.expectPush) requestState();
        }
    }, 1000);
    const evUnsubs = [];
    const onChatEvent = (p) => {
        if (p && p.chatId && p.chatId !== state.chatId) { syncChat(); return; }
        requestState();
    };
    for (const ev of ['MESSAGE_SWIPED', 'SWIPE_EDITED', 'MESSAGE_DELETED']) evUnsubs.push(ctx.events.on(ev, onChatEvent));
    evUnsubs.push(ctx.events.on('CHAT_SWITCHED', () => syncChat()));
    evUnsubs.push(ctx.events.on('PERSONA_CHANGED', () => requestState({ refreshName: true })));
    evUnsubs.push(ctx.events.on('GENERATION_STARTED', (p) => {
        if (p?.chatId === state.chatId) { state.expectPush = false; }
    }));
    evUnsubs.push(ctx.events.on('GENERATION_ENDED', (p) => {
        if (!p || p.chatId === state.chatId || p.chatId === undefined) {
            // The backend pushes after it processes the reply; mark that we're waiting for it,
            // and request once now in case the event beat us to it.
            state.expectPush = true;
            state.expectPushSince = Date.now();
            requestState();
        }
    }));

    // ── data helpers (create skeletons on first edit) ──
    const S = () => state.settings;
    function us() {
        if (!isObj(state.data.userStats)) state.data.userStats = {};
        return state.data.userStats;
    }
    function ib() {
        if (!isObj(state.data.infoBox)) state.data.infoBox = {};
        return state.data.infoBox;
    }
    function chars() {
        if (!Array.isArray(state.data.characters)) state.data.characters = [];
        return state.data.characters;
    }
    function inv() {
        const u = us();
        if (!isObj(u.inventory)) u.inventory = {};
        const i = u.inventory;
        for (const k of ['onPerson', 'clothing', 'assets']) {
            if (!Array.isArray(i[k])) i[k] = typeof i[k] === 'string' && i[k] && i[k] !== 'None' ? i[k].split(',').map(n => ({ name: n.trim() })) : [];
        }
        if (!isObj(i.stored)) i.stored = {};
        return i;
    }
    function commit() { saveTrackers(); render(); }

