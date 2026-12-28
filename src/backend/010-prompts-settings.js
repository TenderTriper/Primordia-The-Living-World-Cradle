// RPG Companion — Lumiverse Spindle backend
// Port of the RPG Companion SillyTavern extension (v3 JSON tracker format).
//
// Responsibilities:
//  - settings persistence (extension storage)
//  - per-swipe tracker storage (message metadata, like ST's extra.rpg_companion_swipes)
//  - prompt injection via interceptor (replaces ST setExtensionPrompt)
//  - parsing tracker JSON out of replies (together mode) / separate tracker generation
//  - hiding tracker JSON and hidden tags at render time

/* global spindle */

const META_KEY = 'rpg_companion';
const SETTINGS_FILE = 'settings.json';

// ───────────────────────────── Default prompts (verbatim from the original) ─────────────────────────────

const DEFAULT_HTML_PROMPT = `If appropriate, include inline HTML, CSS, and JS segments whenever they enhance visual storytelling (e.g., for in-world screens, posters, books, letters, signs, crests, labels, etc.). Style them to match the setting's theme (e.g., fantasy, sci-fi), keep the text readable, and embed all assets directly (using inline SVGs only with no external scripts, libraries, or fonts). Use these elements freely and naturally within the narrative as characters would encounter them, including animations, 3D effects, pop-ups, dropdowns, websites, and so on. Do not wrap the HTML/CSS/JS in code fences!`;
const DEFAULT_DIALOGUE_COLORING_PROMPT = `Wrap all character/NPC "dialogues" in unique <font color=######>tags</font>, exemplary: <font color=#abc123>"You're pretty good."</font> Assign a distinct color to each speaker and reuse it whenever they speak again.`;
const DEFAULT_DECEPTION_PROMPT = `When a character is lying or deceiving, you should follow up that line with the <lie> tag, containing a brief description of the truth and the lie's reason, using the template below (replace placeholders in quotation marks). This will be hidden from the user's view, but not to you, making it useful for future consequences: <lie character="name" type="lying/deceiving/omitting" truth="truth" reason="reason"/>.`;
const DEFAULT_OMNISCIENCE_FILTER_PROMPT = `You must strictly separate what the player can directly perceive from what they cannot. They should only read limited narrative content that their persona can actually see, hear, smell, touch, or otherwise directly sense. Before writing any narrative content that involves events, actions, or details the player directly cannot perceive (because they're not looking, too far away, behind them, in another room, happening silently, include NPCs' internal thoughts, etc.), you absolutely must output that hidden information inside a <ofilter> tag using this exact format:
<ofilter event="[Brief description of what is happening that the player cannot perceive]" reason="[Why the player character cannot perceive this - e.g., 'behind them', 'in another room', 'too quiet to hear', 'focused elsewhere']"/>
Example: <ofilter event="Zandik quietly takes the key from the table and slips out the back door" reason="Zandik is behind Mari, who is absorbed in reading, and he moves silently"/> You hear a faint click from somewhere behind you, but when you glance up from your newspaper, the room seems unchanged.`;
const DEFAULT_CYOA_PROMPT = `Since this is a "Choose Your Own Adventure" type of game, you must finish your response by creating a numbered list of 5 different possible action or dialogue options (depending on the scene) for the user to choose from. Make sure they all fit their persona well. They will respond with their choice on how to progress.`;
const DEFAULT_SPOTIFY_PROMPT = `If fitting for the current scene's mood and atmosphere, suggest a song that fits the ambiance. Choose music that enhances the emotional tone, setting, or action of the scene.`;
const SPOTIFY_FORMAT_INSTRUCTION = `Include it in this exact format: <spotify:Song Title - Artist Name/>.`;
const DEFAULT_NARRATOR_PROMPT = `Infer the identity and details of characters present in each scene from the story context below. Do not use fixed character references; instead, identify characters naturally based on their actions, dialogue, and descriptions in the narrative.`;
const DEFAULT_CONTEXT_INSTRUCTIONS_PROMPT = `The context above is information about the current scene, and what follows is the last message in the chat history. Ensure these details naturally reflect and influence the narrative. Character behavior, dialogue, and story events should acknowledge these conditions when relevant, such as fatigue affecting performance, low hygiene influencing social interactions, environmental factors shaping the scene, or a character's emotional state coloring their responses.`;

const WEATHER_KEYWORDS_HINT = 'Valid forecast values (use one of these exactly): "blizzard", "storm", "thunder", "lightning", "wind", "breeze", "gust", "gale", "snow", "flurries", "rain", "drizzle", "shower", "mist", "fog", "haze", "sunny", "clear", "bright", "cloud", "overcast", "indoor", "inside"';

// ───────────────────────────── Settings ─────────────────────────────

// The old defaults of the lists that were later widened. A list still exactly equal to one of these was never edited.
const HMS_SYS_V3_DEFAULTS = {"vitals.pools": "HP, MP, SP, Stamina, Focus, Mana, Od, Qi, Ki, Energy, Spell Slots, Super-Tier Slots, Integrity, Vitality, Health", "abilities.vocabulary": "Authorities: [AUTHORITY], [WITCH FACTOR]\nDivine Protections: [DIVINE PROTECTION]\nContracts: [SPIRIT CONTRACT], [CONTRACT]\nBlessings: Blessings\nSkills: Skills\nAbilities: Abilities\nMartial Arts: Martial Arts\nMagic: System, Magic, Gate, Pool, Power System, Traditions\nClasses: Classes, Class, Racial Lvl\nTalents: Talent, Talents, [TALENT]\nTitles: Titles, Title\nRoles: Role\nTraits: [HEAVENLY SWORD], [AXIOM], [PERFECT WARRIOR]", "quests.labels": "Quests, Quest, Objectives, Objective, Missions, Mission", "carriers": "Arc, Quests, Memory, Blessings, Game Mode, [AUTHORITY], [DIVINE PROTECTION], [SPIRIT CONTRACT]", "body.ladders": "Blood Loss: Mild > Moderate > Severe > Extreme > Critical\nShock: Mild Shock > Shock > Severe Shock > Critical Shock\nExhaustion: Tired > Fatigued > Severe Exhaustion > Collapse\nStarvation: Hungry > Malnourished > Starving > Critical\nDehydration: Mild > Moderate > Severe > Critical\nNecrosis: Early > Spreading > Established > Systemic\nFrostbite: Frostnip > Superficial > Deep > Total\nPoisoned: Mild > Moderate > Severe > Lethal\nDisease: Mild > Moderate > Severe > Critical\nMana Poisoning: Mild > Moderate > Severe\nConcussion: Mild > Moderate > Severe\nMagic Backlash: Minor > Moderate > Severe\nDread: Mild > Moderate > Severe"};

// Defaults for the HMS read layer and survival clock (the code lives with the other HMS systems).
const HMS_SYS_DEFAULTS = {
    vitals: {
        enabled: true,
        pools: 'HP, MP, SP, Stamina, Focus, Mana, Od, Qi, Ki, Energy, Spell Slots, Super-Tier Slots, Integrity, Vitality, Health, Blood Pool',
        healthPools: 'HP, Health, Vitality, Integrity',
        invertedMeters: 'Corruption, Contamination, Taint, Strain, Exposure, Heat, Overload',
        lowPct: 25,
        criticalPct: 10,
        showDeltas: true
    },
    body: {
        wounds: true,
        conditions: true,
        rawWarnHours: 72,
        ladders: [
            'Blood Loss: Mild > Moderate > Severe > Extreme > Critical',
            'Shock: Mild Shock > Shock > Severe Shock > Critical Shock',
            'Exhaustion: Tired > Fatigued > Severe Exhaustion > Collapse',
            'Starvation: Hungry > Malnourished > Starving > Critical',
            'Dehydration: Mild > Moderate > Severe > Critical',
            'Necrosis: Early > Spreading > Established > Systemic',
            'Frostbite: Frostnip > Superficial > Deep > Total',
            'Poisoned: Mild > Moderate > Severe > Lethal',
            'Disease: Mild > Moderate > Severe > Critical',
            'Mana Poisoning: Mild > Moderate > Severe',
            'Concussion: Mild > Moderate > Severe',
            'Magic Backlash: Minor > Moderate > Severe',
            'Dread: Mild > Moderate > Severe',
            'Thirst State: Mild > Severe > Frenzy Risk'
        ].join('\n'),
        conditionFields: 'Thirst State',   // HUD labels read as conditions, beside the Condition line
        mindNames: 'Dread, Madness, Sanity, Panic, Fear, Terror, Despair, Trauma, Frenzy, Blood Frenzy, Hysteria, Paranoia, Mental Council, Emotion Suppression, Berserk, Charmed, Confused'
    },
    abilities: {
        enabled: true,
        vocabulary: [
            'Authorities: [AUTHORITY], [WITCH FACTOR]',
            'Divine Protections: [DIVINE PROTECTION]',
            'Contracts: [SPIRIT CONTRACT], [CONTRACT]',
            'Blessings: Blessings',
            'Skills: Skills',
            'Unique Skills: Unique Skill, Unique Skills',
            'Extra Skills: Extra Skill, Extra Skills',
            'Ultimate Skills: Ultimate Skill, Ultimate Skills',
            'Resistances: Resistance, Resistances',
            'Abilities: Abilities',
            'Passives: Passives',
            'Martial Arts: Martial Arts',
            'Magic: System, Magic, Gate, Pool, Power System, Traditions, Tradition, Wild Magic, Blood Tradition',
            'Classes: Classes, Class, Racial Lvl',
            'Talents: Talent, Talents, [TALENT]',
            'Crafts: Runecraft',
            'World Items: [WORLD ITEM]',
            'Titles: Titles, Title',
            'Roles: Role, Adventurer, Worker',
            'Assets: Protection Point',
            'Traits: [HEAVENLY SWORD], [AXIOM], [PERFECT WARRIOR], [OVER MAGIC]'
        ].join('\n'),
        // Attribute names read as "NAME value" wherever they appear (Gamer Stats, D&D sheet,
        // School Database, the Godmother block, OAA). Values may be numbers, [+2], or letter grades.
        attributes: 'STR, DEX, CON, INT, WIS, CHA, AGI, VIT, PER, LUK, ACA, JUD, PRE, PHY, END, Academics, Academic, Intellect, Judgment, Presence, Physical, Agility, Endurance, Cooperation'
    },
    quests: {
        enabled: true,
        labels: 'Quests, Quest, Objectives, Objective, Missions, Mission, [MAIN QUEST], [SIDE QUEST], [QUEST]',
        states: [
            'active: open, live, active, ongoing, in progress, started, current',
            'closing: closing, final, finale, deadline, urgent',
            'done: done, complete, completed, resolved, succeeded, success, won, cleared',
            'ended: closed, over, finished',
            'failed: failed, lost, expired, abandoned, missed, forfeited',
            'hidden: locked, dormant, pending, unknown, rumoured, rumored'
        ].join('\n'),
        journal: true,
        details: true,     // objective, progress, giver, place, deadline, reward — read through the side-panel block
        maxThreads: 6,     // plot threads the request asks for (Limits; the reader keeps at least 8)
        maxObjectives: 5   // objectives the request asks for (Limits; the reader keeps at least 6)
    },
    carriers: 'Arc, Quests, Memory, Blessings, Game Mode, [AUTHORITY], [DIVINE PROTECTION], [SPIRIT CONTRACT], Gamemode, Now Playing, [MENTAL COUNCIL]',
    // Lines that legitimately vanish when their state ends: listed softly as cleared, not as drops.
    selfClearing: 'Injuries, Condition, Exam, [STATUS], [WARNING], [EVENT]',
    injuries: { enabled: true, tellModel: true },
    you: { enabled: true, tellModel: true, race: true, xpCurve: '100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500, 5500' },
    magic: { enabled: true, spellList: true, study: true, powers: true },
    // 2.6 Body & health: depth light|medium|heavy sets the switches; each switch can be set by itself
    health: { enabled: true, depth: 'medium', race: true, tell: true, ask: true, hideHp: 'grounded' },   // 2.5 powers: Authorities, gifts, curses, meters, grades and pleas, with their lore      // spellList: every spell the lorebook describes, in the Magic card | study: practise one, with a reminder to the model
    relations: {
        enabled: true,
        ladder: 'Nemesis, Enemy, Hostile, Wary, Stranger, Acquaintance, Friendly, Friend, Close, Devoted',   // closeness only — the kind of bond is tracked apart
        neutral: 'Stranger',
        bars: 'Affection \u00B1, Trust \u00B1, Respect \u00B1, Desire, Tension, Jealousy, Fear',   // \u00B1 = runs -100..100
        maxStep: 15,          // most a bar may move in one reply
        layout: 'cards',      // cards | compact | hearts | codex
        keep: 60
    },
    // Minds, ported from FrankenSIM (Wireless / Ryah; TFDY by Pyropia): what goes on inside the people of
    // the story, kept and capped by the extension. The model reports only what moved in each reply.
    minds: {
        enabled: true,
        matrix: 'aether',     // aether: the twelve feelings take the place of the classic bars | bars: keep the bars
        pairs: 'all',         // all: also between the people present | you: only toward you
        maxStep: 2,           // most one feeling may move in a reply (FrankenSIM: ±2)
        decay: 3,             // replies with nothing feeding a feeling before it eases one step back
        tell: true,           // hand the state back to the model before each reply
        agendas: true,        // what everyone is doing, here and elsewhere
        knowledge: true,      // who knows what, and how it reached them
        chekhov: true,        // planted details waiting to pay off
        buildings: true,      // rooms joined into whole buildings on the map
        tellFull: 4,          // people whose minds are handed back in full (Limits)
        hidden: false,        // 4D: events on their way that you do not know about (needs chekhov)
        maxHidden: 3          // how many of those are open at once (Limits)
    },
    // 2.8 Floor plans (the room atlas of Ryah | Wireless): off | room (the room you are in) | plan (every room on a floor,
    // and the ways between them) | 3d (the floors as a cutaway). The model reports a room only when it is new or changed.
    plans: { tier: 'room', ask: true, who: true, keep: 160 },
    // 2.8 NPC statuses: asleep, out cold, dead, tied up, missing, charmed… one badge each; nothing sent while everyone is fine
    statuses: { enabled: true, ask: true, tell: true, hooks: true },
    // Gates: where each character stands on their own card's gated progression block (Creation Kit).
    // The card owns every phase and trigger; the extension reads the block and keeps the position.
    gates: {
        enabled: true,
        confirm: 'auto',      // auto: a reported gate that fits the card's order moves by itself | ask: every move waits for your yes
        tell: true            // hand the positions back to the model before each reply
    },
    // Characters: what is kept about a person besides feelings and gates. Cards are read from the lorebooks at no cost;
    // a person without a card gets a short profile, written once by the model and kept here.
    characters: {
        profiles: true,       // ask for a profile (look, voice, manner) for people who have no character card
        tell: true,           // hand those profiles back before each reply
        tellMax: 6,           // profiles handed back with each reply (Limits)
        askMax: 3             // new profiles asked for per reply (Limits; the reader keeps at least 4)
    },
    comms: {
        enabled: true,
        kind: 'phone',        // phone | mirror | spell | radio — what it can do and how it is worded
        device: '',           // set by hand, or read from the HUD
        deviceWords: 'phone, smartphone, cellphone, mobile, conversation mirror, communicator, radio, walkie-talkie, pager, tablet, Message',
        balanceLabels: 'Private Points, PP, Balance, Bank, Funds, Wallet, Gold, G, Money, Credits, Coins, Yen, Silver, Souls'
    },
    party: {
        enabled: true,
        trackMask: true,     // band or mode, how hard they hold their act, signature tell
        trackBond: true,     // contract stage, affection, trust, jealousy (and of whom), irritation
        trackNeeds: true,    // hunger, fatigue, pain, stress
        trackPhase: true,    // gated progression phase, vessel front
        trackBody: true,     // their wounds and lost limbs on a body chart (male or female), reported only when they change
        alertLevel: 3,       // alert when a strain reaches this level (0 none … 4 extreme)
        risingTurns: 3       // alert when a strain climbs this many replies in a row
    },
    // 4D the living world. The trackers are off until you switch them on or a level does: each adds text to every reply.
    renown: { enabled: false },       // reputation: what people have seen you do and what they say
    family: { enabled: false },       // the family tree
    // rivals work against you off screen: nothing is asked or sent before a chat has one. pace: calm | normal | busy; showPlans: their schemes are no secret; max: at a time (Limits)
    rivals: { enabled: true, pace: 'normal', showPlans: false, max: 3 },
    // how the others stand with each other, from Minds' feelings between everyone; known: also ask what the player's character learns of it
    ties: { enabled: true, known: false },
    // the Character Forge writes a lorebook card on your click. kind and size are what it starts with (216 FORGE_KINDS; lite | mid | full); storyChars: the story it is sent (Limits)
    forge: { enabled: true, kind: 'original', size: 'mid', storyChars: 16000 },
    powerForge: { enabled: true },    // the Power Forge writes a skill, a spell or a power on your click
    survival: {
        enabled: false,
        tellModel: true,
        askCompanion: true,
        fatigue: true,
        hunger: true,
        thirst: true,
        mind: true,
        fatigueHours: '16, 24, 40, 60',
        hungerHours: '8, 24, 72, 168',
        thirstHours: '6, 18, 36, 72',
        restCreditHours: 4
    }
};

const DEFAULT_SETTINGS = {
    settingsVersion: 12,
    enabled: true,
    generationMode: 'together', // 'together' | 'separate'
    autoUpdate: true,           // separate mode: update trackers after each reply
    updateDepth: 4,             // separate mode: messages of history to include
    trackerThinking: false,     // let the model reason during tracker-only calls
    trackerTimeoutSec: 180,     // give up on a tracker-only call after this long
    // Which connection the extension's own calls run on (fights, the tracker, chapter summaries, portrait
    // prompts, the Test zone). 'chat' follows the connection the player's own replies use; 'default' is
    // Lumiverse's default connection; anything else is a connection id. A call that names no connection
    // runs on Lumiverse's default only, and fails outright when none is set, so every call names one.
    sideConnection: 'chat',
    // Lorebook context for the extension's own calls. The host gives the chat reply its world
    // books; a quiet call gets nothing unless we put it there ourselves. See the Lore context
    // section for why this needs two sources.
    lore: {
        enabled: true,
        inCombat: true,         // fights: the init, every round, and the aftermath
        inTracker: true,        // the companion block and the separate tracker call
        inPortraits: false,     // a portrait prompt rarely needs world rules
        matchSceneTerms: true,  // also match lore against the fight itself, not just chat history
        scanDepth: 6,           // messages of the chat scanned for lore keywords when the host cannot say what fired (Limits)
        maxEntries: 20,
        maxChars: 6000,
        showInPanel: true,      // report what was sent, so a miss is visible
        // Watch the chat's world info through a pass-through interceptor. It is what lets a fight pull
        // entries the chat never triggered — but while any extension watches world info, Lumiverse
        // assembles every prompt on its main thread instead of its worker pool, for every chat.
        watch: true
    },
    // The engine core itself. An HMS bot keeps its combat law in the card, so a fight that does
    // not carry it resolves on generic RPG instinct instead of the world's own physics.
    hmsCore: {
        inCombat: true,
        maxChars: 80000         // the engine cores run 30–52k; this fits the largest whole
    },
    // Immersive combat: no window, no turns — the fight is played in the chat and the pools ride
    // upstream with every message so the engine narrates the body it is describing.
    immersive: {
        tellForEveryone: true,  // spell out every fighter's condition, not only the player's
        autoEngage: 'off',      // 'off' | 'immersive' | 'turnbased' — what a fight starting does
        endOnOutcome: true,     // stop tracking once one side is down
        askEachTurn: true,      // ask the engine to report the pools in the side-panel block
        statuses: true,         // track effects (bleeding, stunned…) and how long they have lasted
        moves: true,            // what each fighter just did, and each enemy's visible telegraph
        plans: true,            // each enemy keeps a hidden plan between replies
        logSize: 12             // exchanges kept in the fight log
    },
    // Memory Cortex + the vectorised chunk store. Retrieval, not a longer history window.
    memory: {
        enabled: true,
        inCombat: true,
        inTracker: false,       // the tracker reads the latest reply; recall rarely helps it
        cortex: true,
        longTerm: true,
        topK: 6,
        maxChars: 4000
    },
    showUserStats: true,
    showInfoBox: true,
    showCharacterThoughts: true,
    showInventory: true,
    showQuests: true,
    showDiceDisplay: true,
    narratorMode: false,
    customNarratorPrompt: '',
    customContextInstructionsPrompt: '',
    customTrackerInstructionsPrompt: '',
    customTrackerContinuationPrompt: '',
    enableHtmlPrompt: false,
    customHtmlPrompt: '',
    enableDialogueColoring: false,
    customDialogueColoringPrompt: '',
    enableDeceptionSystem: false,
    customDeceptionPrompt: '',
    enableOmniscienceFilter: false,
    customOmnisciencePrompt: '',
    enableCYOA: false,
    customCYOAPrompt: '',
    enableSpotifyMusic: false,
    customSpotifyPrompt: '',
    statBarColorLow: '#cc3333',
    statBarColorHigh: '#33cc66',
    trackerConfig: {
        userStats: {
            statsDisplayMode: 'percentage',
            customStats: [
                { id: 'health', name: 'Health', enabled: true, maxValue: 100 },
                { id: 'satiety', name: 'Satiety', enabled: true, maxValue: 100 },
                { id: 'energy', name: 'Energy', enabled: true, maxValue: 100 },
                { id: 'hygiene', name: 'Hygiene', enabled: true, maxValue: 100 },
                { id: 'arousal', name: 'Arousal', enabled: true, maxValue: 100 }
            ],
            showRPGAttributes: true,
            showLevel: true,
            alwaysSendAttributes: false,
            rpgAttributes: [
                { id: 'str', name: 'STR', enabled: true },
                { id: 'dex', name: 'DEX', enabled: true },
                { id: 'con', name: 'CON', enabled: true },
                { id: 'int', name: 'INT', enabled: true },
                { id: 'wis', name: 'WIS', enabled: true },
                { id: 'cha', name: 'CHA', enabled: true }
            ],
            statusSection: { enabled: true, showMoodEmoji: true, customFields: ['Conditions'] },
            skillsSection: { enabled: false, label: 'Skills', customFields: [] }
        },
        infoBox: {
            widgets: {
                date: { enabled: true, format: 'Weekday, Month, Year' },
                weather: { enabled: true },
                temperature: { enabled: true, unit: 'C' },
                time: { enabled: true },
                location: { enabled: true },
                recentEvents: { enabled: true }
            }
        },
        presentCharacters: {
            relationships: { enabled: true },
            relationshipFields: ['Family', 'Contracted spirit', 'Lover', 'Friend', 'Ally', 'Rival', 'Enemy', 'Neutral'],
            relationshipEmojis: { Family: '🏡', 'Contracted spirit': '🔗', Lover: '❤️', Friend: '⭐', Ally: '🤝', Rival: '⚔️', Enemy: '💢', Neutral: '⚖️' },
            relationshipFree: true,
            customFields: [
                { id: 'appearance', name: 'Appearance', enabled: true, description: 'Visible physical appearance (clothing, hair, notable features)' },
                { id: 'demeanor', name: 'Demeanor', enabled: true, description: 'Observable demeanor or emotional state' }
            ],
            thoughts: {
                enabled: true,
                name: 'Thoughts',
                description: "Internal Monologue (in first person from character's POV, up to three sentences long)"
            },
            characterStats: {
                enabled: false,
                customStats: [
                    { id: 'health', name: 'Health', enabled: true },
                    { id: 'arousal', name: 'Arousal', enabled: true }
                ]
            }
        }
    },
    hmsMode: 'auto',            // 'auto' | 'on' | 'off'
    hmsCompanion: true,         // ask for the characters/thoughts block after the prose
    hmsGuard: true,             // flag HUD lines that vanish between replies
    hmsPinReminder: true,       // remind the model of pinned HUD lines
    hmsSystems: clone(HMS_SYS_DEFAULTS), // vitals, body, mind, abilities, quests, survival clock
    askPerch: true,                   // 4D: the question box in the guide, one model call per question
    uiTheme: 'host',                  // host | parchment | midnight | terminal | sakura
    uiDensity: 'comfortable',         // comfortable | compact
    uiTextSize: 'normal',             // small | normal | large
    uiPanelScale: 1,                  // the panel's own size, 0.8 to 1.3 (UIS-1): drawer, wide window, floating panel and pop-out; the rest of Lumiverse is not touched
    uiEasyRead: false,                // wider spacing, bigger text, no slanted type
    uiDial: true,                     // the day dial (panel and in-chat card)
    uiMascot: true,                   // Perch
    uiPerchFloat: 'wide',             // the round Perch button: wide (only when the wide window is closed) | always (in every window)
    uiLaunchPos: null,                // where the round button was dragged to, as shares of the window ({fx, fy})
    uiDialFace: 'auto',               // auto (by theme) | analog | digital | astrolabe
    uiDialSky: 'time',                // off | time (the sky follows the hour) | full (hour, weather and season)
    uiWideRail: true,                 // the wide window's side menu shows its labels
    uiJumpBar: true,                  // page shortcuts (World, People, You…) at the top of the drawer, floating and own windows
    uiWeatherDetail: true,            // with Sky "full", also ask for feels-like, wind, rain or snow, what comes later, and what it does to the scene
    uiPanelMode: 'drawer',            // drawer | float | popout
    uiFloat: null,                    // where the floating panel sits
    uiTestZone: true,                 // show the Test zone button
    injectPlacement: 'system',        // system (own message before yours) | append (1.8 and earlier)
    recoverFromThinking: true,        // move a HUD or block the model wrote into its thinking back into the reply
    stylePresets: { presets: {}, active: 'hms' },   // the player's own play-style presets
    customWorldMovesPrompt: '',
    showThoughtsInChat: true,
    // Drawn in the chat when a message is shown; the saved text never changes.
    positions: { mode: 'off', bank: true, maxFeatures: 12 },   // where everyone stands: off | fights | always; bank: a room drawn once serves every chat of that world; maxFeatures: features asked per room (Limits)
    chatDisplay: { hudCard: true, hudTheme: 'world', hudRawOpen: false, colours: false, emoji: false, names: false, palette: '', statesTab: 'people', statesOpen: true, hudStyle: 'card', papers: true, emojiFree: false },
    enableDynamicWeather: false,
    weatherForeground: false,
    enableAvatars: false,
    avatarPromptStyle: '',
    npcAvatars: {},
    showLockIcons: true,
    showPlotButtons: true,
    customPlotRandomPrompt: '',
    customPlotNaturalPrompt: '',
    encounterSettings: {
        enabled: true,
        historyDepth: 8,
        combatThinking: false,
        system: 'dnd',                 // the fight window's rules: dnd (Turn-based) | narrative (legacy window)
        legacyWindow: false,           // show the 1.8 narrative fight window as a third option
        difficulty: 'normal',          // story | normal | hard | hardcore
        style: 'engine',               // narrative: engine | power | fiction
        fateDice: false,               // narrative fights (immersive + legacy window): a true-random die per fighter
        combatDiceSides: 20,
        dnd: { deathSaves: true, crits: true, massiveDamage: true, obedienceRolls: true },
        companionsMayRefuse: true,     // orders are requests; a companion's card and mood decide
        combatNarrative: { tense: 'story', person: 'third', narration: 'omniscient', pov: 'narrator' },
        summaryNarrative: { tense: 'story', person: 'third', narration: 'omniscient', pov: 'narrator' }
    },
    customCombatNarrativePrompt: '',
    // D&D: the sheet (ability scores, saves, skills, proficiency), the roller, and turn-based fights.
    dnd: { enabled: false, useHud: true },          // off unless you pick the D&D style (or turn it on)
    catchUp: true,              // a reply that forgets the side-panel block gets a quick second call for it
    worldCard: true,            // a card of its own for Re:Zero, Overlord, CotE and Mushoku Tensei, found from the HUD
    // Chapters: memory at the scale the story is cut at. Manual is always there; the HUD-drawn kinds are opt-in.
    chapters: { enabled: true, loops: false, arcs: false, days: false, months: false, autoSummarize: false, inPrompt: true, inFights: true, budget: 4000, fightBudget: 3000, length: 'medium' },
    // The Chronicle: key moments, milestones, relationship history and plot points, written back into the Memory Cortex.
    // cortex: off | key (the biggest only) | most (moments, bonds, plot, milestones) | all (places too)
    chronicle: { enabled: true, moments: true, milestones: true, cortex: 'most', macroMax: 12 },
    presetManager: { presets: {}, characterAssociations: {}, activePresetId: null, defaultPresetId: null },
    level: 1,
    classicStats: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    lastDiceRoll: null
};

let settings = clone(DEFAULT_SETTINGS);

// Settings → Limits (Prompt 1, P6): the limits that used to be fixed numbers, and those added since. One table for every reader. The panel keeps its own copy
// (frontend 160 LIMITS); tests/regress/pw-limits-panel.test.mjs holds the two to the same keys, defaults and ranges.
const LIMITS = [
    { key: 'lore.scanDepth', def: 6, min: 1, max: 20 },
    { key: 'chapters.fightBudget', def: 3000, min: 500, max: 20000 },
    { key: 'chronicle.macroMax', def: 12, min: 1, max: 60 },
    { key: 'hmsSystems.characters.tellMax', def: 6, min: 1, max: 20 },
    { key: 'hmsSystems.characters.askMax', def: 3, min: 1, max: 6 },
    { key: 'hmsSystems.forge.storyChars', def: 16000, min: 4000, max: 60000 },
    { key: 'hmsSystems.minds.tellFull', def: 4, min: 1, max: 12 },
    { key: 'hmsSystems.minds.maxHidden', def: 3, min: 1, max: 6 },
    { key: 'hmsSystems.rivals.max', def: 3, min: 1, max: 5 },
    { key: 'hmsSystems.quests.maxThreads', def: 6, min: 2, max: 8 },
    { key: 'hmsSystems.quests.maxObjectives', def: 5, min: 1, max: 6 },
    { key: 'positions.maxFeatures', def: 12, min: 4, max: 16 }
];
/** A limit as set: a missing or bad value reads as the default, a value outside the range as its nearest end. */
function limitOf(key) {
    const L = LIMITS.find(x => x.key === key);
    if (!L) throw new Error(`unknown limit ${key}`);
    let v = settings;
    for (const k of key.split('.')) v = isPlainObject(v) ? v[k] : undefined;
    const n = typeof v === 'number' || (typeof v === 'string' && v.trim() !== '') ? Math.round(Number(v)) : NaN;
    return Number.isFinite(n) ? Math.max(L.min, Math.min(L.max, n)) : L.def;
}
/** A limit written into the model's text as the text always read: a word up to ten ("up to six"), digits above ("at most 12"). */
function limitWord(n) {
    return ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || String(n);
}

