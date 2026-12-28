    // ─────────── Play-style presets and themes ───────────

    // What a saved preset remembers: the look, how HMS runs, the panels, fights and every system.
    const STYLE_PATHS = ['positions', 'uiTheme', 'uiDensity', 'uiTextSize', 'hmsMode', 'hmsCompanion', 'hmsGuard', 'hmsPinReminder', 'showDiceDisplay', 'showCharacterThoughts', 'showQuests', 'enableDynamicWeather', 'encounterSettings', 'hmsSystems', 'immersive', 'dnd', 'chapters', 'worldCard', 'lore', 'hmsCore', 'memory', 'uiDialSky', 'uiWeatherDetail', 'trackerConfig.presentCharacters.thoughts.enabled', 'chatDisplay.papersAsk'];
    // Worlds: everything a bot's world needs, so one click makes the panel belong to it.
    // D&D is off in every style but the D&D one
    const HMS_ON = { hmsMode: 'on', hmsCompanion: true, hmsGuard: true, hmsPinReminder: true, showCharacterThoughts: true, showQuests: true, 'dnd.enabled': false };
    const WORLD_STYLES = [
        { id: 'w-rezero', name: 'Re:Zero \u2014 The Living World', hms: true,
            desc: 'HMS always on. Carriers for Authorities, Spirit Contracts, the Mental Council and WHDAAA reels; Authorities, Divine Protections and Spirit Contracts as abilities; Corruption read as a rising danger and Od Integrity as a falling one; Return by Death rewinds understood, and every life kept as a Loops chapter alongside the arcs. Conversation mirrors instead of phones. The party tracks Affect Bands, gated phases and bond stages. The world card, and D&D for the bot\u2019s D&D mode. Engine-rule immersive fights; the HUD owns wounds and conditions, so no survival clock.',
            data: { ...HMS_ON, uiTheme: 'rezero', showDiceDisplay: false, enableDynamicWeather: true, worldCard: true, chapters: { enabled: true, loops: true, arcs: true }, dnd: { enabled: false, useHud: true },
                encounterSettings: { enabled: true, style: 'engine', fateDice: false, companionsMayRefuse: true },
                hmsSystems: {
                    vitals: { enabled: true, pools: 'HP, MP, Mana, Od, Integrity, Vitality, Health', healthPools: 'HP, Health, Vitality', invertedMeters: 'Corruption, Strain, Overload', lowPct: 25, criticalPct: 10, showDeltas: true },
                    body: { wounds: true, conditions: true, rawWarnHours: 72, conditionFields: '' },
                    abilities: { enabled: true, attributes: 'STR, DEX, CON, INT, WIS, CHA, AGI, VIT, PER, LUK',
                        vocabulary: 'Authorities: [AUTHORITY], [WITCH FACTOR]\nDivine Protections: [DIVINE PROTECTION]\nContracts: [SPIRIT CONTRACT], [CONTRACT]\nMagic: Magic, Gate, Pool, Spirit Affinity\nSkills: Skills\nClasses: Class\nTraits: [HEAVENLY SWORD], [AXIOM]\nTitles: Titles, Title\nRoles: Role, Academic Rank, Academic Role' },
                    quests: { enabled: true, labels: 'Quests, Quest, Objectives, [MAIN QUEST], [SIDE QUEST], [QUEST]', journal: true },
                    carriers: 'Arc, Memory, Quests, Game Mode, Now Playing, [AUTHORITY], [DIVINE PROTECTION], [SPIRIT CONTRACT], [MENTAL COUNCIL]',
                    selfClearing: 'Injuries, Condition, [STATUS], [WARNING], [EVENT]',
                    party: { enabled: true, trackMask: true, trackBond: true, trackNeeds: true, trackPhase: true, alertLevel: 3, risingTurns: 3 },
                    relations: { enabled: true, layout: 'cards' },
                    comms: { enabled: true, kind: 'mirror', device: '', deviceWords: 'conversation mirror, dialogue mirror, metia, mirror', balanceLabels: 'Gold, Silver, Coins, Holy Coins, Money' },
                    survival: { enabled: false }, health: { enabled: true, depth: 'medium' } } } },
        { id: 'w-overlord', name: 'Overlord \u2014 The Living World', hms: true,
            desc: 'HMS always on. Carriers for Gamemode and Blessings; the Abilities line read as passives and Skills as actions; Martial Arts, talents, world items, Runecraft and Perfect Warrior understood; Focus, Super-Tier Slots and the vampire\u2019s Blood Pool as resources, Thirst State as a condition. The Message spell reaches anyone you have met (clear the device if your character cannot cast it). The world card with its framework check, arcs as chapters. Engine-rule immersive fights: every combatant has a level and the level gap is physics. No D&D: YGGDRASIL runs on its own levels.',
            data: { ...HMS_ON, uiTheme: 'overlord', showDiceDisplay: false, enableDynamicWeather: true, worldCard: true, chapters: { enabled: true, arcs: true }, dnd: { enabled: false },
                encounterSettings: { enabled: true, style: 'engine', fateDice: false, companionsMayRefuse: true },
                hmsSystems: {
                    vitals: { enabled: true, pools: 'HP, MP, Focus, Super-Tier Slots, Spell Slots, Blood Pool, Integrity', healthPools: 'HP', invertedMeters: 'Corruption, Strain', lowPct: 25, criticalPct: 10, showDeltas: true },
                    body: { wounds: true, conditions: true, rawWarnHours: 72, conditionFields: 'Thirst State' },
                    abilities: { enabled: true, attributes: 'STR, DEX, CON, INT, WIS, CHA',
                        vocabulary: 'Skills: Skills\nPassives: Abilities, Passives\nMartial Arts: Martial Arts\nMagic: System, Tradition, Traditions, Wild Magic, Blood Tradition\nClasses: Classes, Class, Racial Lvl\nTalents: Talent, Talents, [TALENT]\nCrafts: Runecraft\nWorld Items: [WORLD ITEM]\nBlessings: Blessings\nTraits: [PERFECT WARRIOR], [OVER MAGIC]\nRoles: Role, Adventurer, Worker' },
                    quests: { enabled: true, labels: 'Quests, Quest, Objectives', journal: true },
                    carriers: 'Arc, Current Arc, Gamemode, Blessings, Memory, Quests',
                    selfClearing: 'Injuries, Condition, [STATUS], [WARNING], [EVENT]',
                    party: { enabled: true, trackMask: true, trackBond: true, trackNeeds: false, trackPhase: true, alertLevel: 3, risingTurns: 3 },
                    relations: { enabled: true, layout: 'cards' },
                    comms: { enabled: true, kind: 'spell', device: 'Message spell', deviceWords: 'Message, scroll of Message', balanceLabels: 'Gold, Coins, Money' },
                    survival: { enabled: false }, health: { enabled: true, depth: 'light' } } } },
        { id: 'w-cote', name: 'Classroom of the Elite \u2014 HMS Render Engine', hms: true,
            desc: 'HMS always on. Carriers for Arc, Quests, Memory and Game Mode; Exams and resolved statuses clear themselves; OAA ratings, the School Database and Godmother stats read as attributes; the Protection Point as an asset. School smartphones with texts, calls and Private Point transfers. Relationships up front, with facades tracked for the people who wear them. The world card with the Standings, the Godmother and the School Database; the school months and arcs as chapters. The School Database rolls its own dice, so no D&D and no roller of yours.',
            data: { ...HMS_ON, uiTheme: 'cote', showDiceDisplay: false, enableDynamicWeather: false, worldCard: true, chapters: { enabled: true, months: true, arcs: true }, dnd: { enabled: false },
                encounterSettings: { enabled: true, style: 'engine', fateDice: false, companionsMayRefuse: true },
                hmsSystems: {
                    vitals: { enabled: true, pools: 'HP, Stamina, Energy', healthPools: 'HP', invertedMeters: 'Stress, Suspicion, Exposure', lowPct: 25, criticalPct: 10, showDeltas: true },
                    body: { wounds: true, conditions: true, rawWarnHours: 72, conditionFields: '' },
                    abilities: { enabled: true, attributes: 'ACA, JUD, PRE, PHY, AGI, END, Academics, Academic, Intellect, Judgment, Presence, Physical, Agility, Endurance, Cooperation',
                        vocabulary: 'Roles: Role, Committee, Club\nSkills: Skills\nTitles: Titles, Title\nAssets: Protection Point' },
                    quests: { enabled: true, labels: 'Quests, Quest', journal: true },
                    carriers: 'Arc, Quests, Memory, Game Mode',
                    selfClearing: 'Injuries, Condition, Exam, [STATUS], [EVENT]',
                    party: { enabled: true, trackMask: true, trackBond: true, trackNeeds: false, trackPhase: true, alertLevel: 3, risingTurns: 3 },
                    relations: { enabled: true, layout: 'cards' },
                    comms: { enabled: true, kind: 'phone', device: '', deviceWords: 'smartphone, phone, school phone, cellphone', balanceLabels: 'Private Points, PP' },
                    survival: { enabled: false }, health: { enabled: true, depth: 'medium' } } } },
        { id: 'w-mushoku', name: 'Mushoku Tensei \u2014 The Six-Faced World', hms: true,
            desc: 'HMS always on. Carriers for the Arc, Memory, the Man-God and Demon Eye lines and Game Mode; sword styles, magic schools, Touki, casting and contracts read as abilities; Injuries and conditions are the HUD\u2019s own, so no survival clock. No phones in this world. The world card follows the K. calendar, your age, your ranks on both ladders, languages, and writes down the Man-God\u2019s advice; arcs as chapters. No D&D. Engine-rule immersive fights.',
            data: { ...HMS_ON, uiTheme: 'mushoku', showDiceDisplay: false, enableDynamicWeather: true, worldCard: true, chapters: { enabled: true, arcs: true }, dnd: { enabled: false },
                encounterSettings: { enabled: true, style: 'engine', fateDice: false, companionsMayRefuse: true },
                hmsSystems: {
                    vitals: { enabled: true, pools: 'Mana, MP', healthPools: '', invertedMeters: '', lowPct: 25, criticalPct: 10, showDeltas: true },
                    body: { wounds: true, conditions: true, rawWarnHours: 72, conditionFields: 'Drain Syndrome' },
                    abilities: { enabled: true, attributes: '',
                        vocabulary: 'Martial: Martial Style, Touki, Active Stance\nMagic: Magic School, Casting Method, Mana Capacity\nContracts: Contracts, [SUMMON PACT], [SPIRIT]\nEyes: [DEMON EYE]\nMarks: [CURSE], [BLESSING]\nRoles: Role, Term, Adventurer' },
                    quests: { enabled: true, labels: 'Quests, Quest, Objectives', journal: true },
                    carriers: 'Current Arc, Arc, Memory, [HITOGAMI], [DEMON EYE], Game Mode',
                    selfClearing: 'Injuries, Condition, Active Stance, [STATUS]',
                    party: { enabled: true, trackMask: true, trackBond: true, trackNeeds: true, trackPhase: true, alertLevel: 3, risingTurns: 3 },
                    relations: { enabled: true, layout: 'cards' },
                    comms: { enabled: false },
                    survival: { enabled: false }, health: { enabled: true, depth: 'medium' } } } },
        { id: 'w-scp', name: 'SCP-4666 \u2014 The Yule Man', hms: true,
            desc: 'HMS always on. The panel as a typed Foundation report: paper, black rules, one red stamp. The world card counts the twelve nights of Weissnacht and shows the phase, the mode, the household or the team, and the coin. Conditions and items read from the HUD. No magic, no D&D, no roller of yours.',
            data: { ...HMS_ON, uiTheme: 'scp', showDiceDisplay: false, enableDynamicWeather: true, worldCard: true, chapters: { enabled: true, arcs: true }, dnd: { enabled: false },
                // horror, not a power fight; a farmhouse with no phone line to speak of; a body that freezes and cannot sleep
                encounterSettings: { enabled: true, style: 'fiction', fateDice: false, companionsMayRefuse: true },
                hmsSystems: { magic: { enabled: false }, comms: { enabled: false }, party: { enabled: true, trackMask: true, trackNeeds: true }, relations: { enabled: true, layout: 'cards' },
                    health: { enabled: true, depth: 'heavy' } } } },
        { id: 'w-potter', name: 'Harry Potter \u2014 The Wizarding World', hms: true,
            desc: 'HMS always on. The panel in Hogwarts colours: deep red, gold and old paper. The world card shows the school year and term, your house, the four house-point hourglasses, your wand, your four studies (LV of 7), your extra spells and your Patronus. The clock is an astrolabe. No D&D, no rolls.',
            data: { ...HMS_ON, uiTheme: 'potter', showDiceDisplay: false, enableDynamicWeather: true, worldCard: true, chapters: { enabled: true, arcs: true }, dnd: { enabled: false },
                // owls carry the letters (the Letters card), not phones; duels by the engine's own rules; a body, not hit points
                encounterSettings: { enabled: true, style: 'engine', fateDice: false, companionsMayRefuse: true },
                hmsSystems: { comms: { enabled: false }, party: { enabled: true, trackMask: true }, relations: { enabled: true, layout: 'cards' }, magic: { enabled: true, spellList: true, study: true },
                    health: { enabled: true, depth: 'medium' } } } },
        { id: 'w-tensura', name: 'Tensura \u2014 The Central World', hms: true,
            desc: 'HMS always on. The panel in slime blue and forest green. The world card shows your existence value with the way to the next rank, your class and titles, who named you, your followers and nation, your guild rank, your spirits and the bot\u2019s own Perch line. Your schools of magic by rank, with the spells each one opens. The lines that keep a lorebook entry loading (race, class, skills, magic, named, nation, spirits and the rest) are guarded. The clock is a slime that fills up with the day. No D&D, no rolls.',
            data: { ...HMS_ON, uiTheme: 'tensura', showDiceDisplay: false, enableDynamicWeather: true, worldCard: true, chapters: { enabled: true, arcs: true }, dnd: { enabled: false },
                // Thought Communication and letters, not phones; fights by the engine's own rules; a body, not hit points
                encounterSettings: { enabled: true, style: 'engine', fateDice: false, companionsMayRefuse: true },
                hmsSystems: {
                    carriers: 'Race, Arc, Class, Ultimate Skills, Unique Skills, Skills, Resistances, Magic, Slots, Divergence, Named, Followers, Nation, Free Guild, Perch, [SPIRIT], Game Mode',
                    comms: { enabled: false }, party: { enabled: true, trackMask: true }, relations: { enabled: true, layout: 'cards' }, magic: { enabled: true, spellList: true, study: true },
                    health: { enabled: true, depth: 'medium' } } } },
        { id: 'w-undertale', name: 'Undertale \u2014 The Underground', hms: true,
            desc: 'HMS always on. Carriers for the Route, the SOUL, the SAVE point and Game Mode; LV, EXP, AT and DF on the world card, KR as a rising danger; items and ACTs as abilities. Cell phones, with Papyrus\u2019s number waiting. SAVE, LOAD and RESET understood as rewinds, and each timeline kept as a Loops chapter. The world card shows your SOUL, LV, the route and its kills. Engine-rule immersive fights, where sparing a monster ends it as well as winning.',
            data: { ...HMS_ON, uiTheme: 'undertale', showDiceDisplay: false, enableDynamicWeather: true, worldCard: true, chapters: { enabled: true, loops: true, arcs: true }, dnd: { enabled: false },
                encounterSettings: { enabled: true, style: 'engine', fateDice: false, companionsMayRefuse: true },
                hmsSystems: {
                    vitals: { enabled: true, pools: 'HP', healthPools: 'HP', invertedMeters: 'KR, Karma', lowPct: 25, criticalPct: 10, showDeltas: true },
                    body: { wounds: true, conditions: true, rawWarnHours: 72, conditionFields: '' },
                    abilities: { enabled: true, attributes: '',
                        vocabulary: 'SOUL: SOUL\nMagic: Magic, Attacks\nACT: ACT, ACTs\nItems: Items\nEquipment: Weapon, Armor\nRoute: Route, Kills\nTitles: Title, Titles' },
                    quests: { enabled: true, labels: 'Quests, Quest, Objectives', journal: true },
                    carriers: 'Route, SOUL, SAVE, Arc, Memory, Game Mode',
                    selfClearing: 'Condition, [STATUS], [EVENT]',
                    party: { enabled: true, trackMask: true, trackBond: true, trackNeeds: false, trackPhase: true, alertLevel: 3, risingTurns: 3 },
                    relations: { enabled: true, layout: 'cards' },
                    comms: { enabled: true, kind: 'phone', device: '', deviceWords: 'Cell Phone, cell phone, phone', balanceLabels: 'G, Gold' },
                    survival: { enabled: false }, health: { enabled: true, depth: 'light' } } } },
        { id: 'w-darksouls', name: 'Dark Souls \u2014 The Age of Fire', hms: true,
            desc: 'HMS always on. Carriers for the Bonfire, the Covenant, the area and Game Mode; the nine stats read as attributes; HP, FP and Stamina as pools \u2014 the HUD owns your Stamina in fights \u2014 with Estus as flasks on the world card; Hollowing, Curse, Bleed, Poison and Frostbite as rising dangers. No phones. The world card shows your souls, your bloodstain, Estus, Humanity and the bonfire you rested at. Hard difficulty, engine-rule immersive fights.',
            data: { ...HMS_ON, uiTheme: 'darksouls', showDiceDisplay: false, enableDynamicWeather: true, worldCard: true, chapters: { enabled: true, arcs: true }, dnd: { enabled: false },
                encounterSettings: { enabled: true, style: 'engine', fateDice: false, companionsMayRefuse: true, difficulty: 'hard' },
                hmsSystems: {
                    vitals: { enabled: true, pools: 'HP, FP, Stamina', healthPools: 'HP', invertedMeters: 'Hollowing, Curse, Bleed, Poison, Toxic, Frostbite', lowPct: 25, criticalPct: 10, showDeltas: true },
                    body: { wounds: true, conditions: true, rawWarnHours: 72, conditionFields: '' },
                    abilities: { enabled: true, attributes: 'VIG, VIT, ATT, END, STR, DEX, RES, INT, FTH, LCK',
                        vocabulary: 'Covenant: Covenant\nSpells: Sorceries, Miracles, Pyromancies, Spells, Attuned\nRings: Rings, Ring\nEquipment: Weapon, Shield, Armor, Catalyst\nEmbers: Humanity, Form, Hollowing\nRoles: Class, Origin, Title' },
                    quests: { enabled: true, labels: 'Quests, Quest, Objectives, Lords of Cinder, Bells of Awakening, Lord Souls', journal: true },
                    carriers: 'Bonfire, Covenant, Arc, Memory, Game Mode',
                    selfClearing: 'Condition, [STATUS], [EVENT], Buildup',
                    party: { enabled: true, trackMask: true, trackBond: true, trackNeeds: false, trackPhase: true, alertLevel: 3, risingTurns: 3 },
                    relations: { enabled: true, layout: 'cards' },
                    comms: { enabled: false },
                    survival: { enabled: false }, health: { enabled: true, depth: 'light' } } } },
        { id: 'w-skyrim', name: 'Skyrim \u2014 The Last Dragonborn', hms: true,
            desc: 'HMS always on. Carriers for the Hold, Quests, factions and Game Mode; Health, Magicka and Stamina as pools \u2014 the HUD owns yours in fights; shouts, skills, perks, the Standing Stone, powers and afflictions as abilities. No phones: couriers carry letters. Followers in the party. The world card shows your level, dragon souls, every shout\u2019s words, your skills, bounties by hold and carry weight. Arcs as chapters, engine-rule immersive fights. Switch the survival clock on for Survival Mode.',
            data: { ...HMS_ON, uiTheme: 'skyrim', showDiceDisplay: false, enableDynamicWeather: true, worldCard: true, chapters: { enabled: true, arcs: true }, dnd: { enabled: false },
                encounterSettings: { enabled: true, style: 'engine', fateDice: false, companionsMayRefuse: true },
                hmsSystems: {
                    vitals: { enabled: true, pools: 'Health, Magicka, Stamina, HP, MP', healthPools: 'Health, HP', invertedMeters: 'Hunger, Fatigue, Cold, Blood Starvation', lowPct: 25, criticalPct: 10, showDeltas: true },
                    body: { wounds: true, conditions: true, rawWarnHours: 72, conditionFields: 'Disease' },
                    abilities: { enabled: true, attributes: '',
                        vocabulary: 'Shouts: Shouts, Shout, [SHOUT]\nSkills: Skills\nPerks: Perks\nStanding Stone: Standing Stone\nSpells: Spells\nPowers: Powers, Racial Power\nFactions: Factions, Faction\nAfflictions: Affliction, [AFFLICTION], Vampirism, Lycanthropy\nRoles: Race, Title, Thane' },
                    quests: { enabled: true, labels: 'Quests, Quest, Objectives, Main Quest, Side Quests, Miscellaneous', journal: true },
                    carriers: 'Hold, Quests, Factions, Arc, Memory, Game Mode',
                    selfClearing: 'Condition, [STATUS], [EVENT], Disease',
                    party: { enabled: true, trackMask: true, trackBond: true, trackNeeds: true, trackPhase: true, alertLevel: 3, risingTurns: 3 },
                    relations: { enabled: true, layout: 'cards' },
                    comms: { enabled: false },
                    survival: { enabled: false }, health: { enabled: true, depth: 'light' } } } }
    ];
    // how much the panel tracks, on top of any world or play style. Light is cheap; Heavy tracks everything.
    // six steps. None sets nothing (every switch is yours); Potato is the fewest tokens; Max is everything.
    const STYLE_TIERS = {
        none: { name: 'None / Custom', desc: 'Nothing is set for you: the world or play style still sets fights and the look, but every tracker stays exactly as you have it. For tweaking it all by hand (Characters and Body & health have their own None and Custom too).', data: {} },
        potato: { name: 'Potato', desc: 'For small or cheap models. Only who is here, how they stand with you, and the locks of a broken body. No thoughts, no Minds, no statuses asked, no maps, no profiles. About 1,400\u20132,000 tokens a reply, most of it the same text every time. Pairs with the preset\u2019s Potato mode.',
            data: { 'hmsSystems.minds.hidden': false, 'hmsSystems.renown.enabled': false, 'hmsSystems.family.enabled': false,
                'showCharacterThoughts': false, 'trackerConfig.presentCharacters.thoughts.enabled': false, 'hmsSystems.minds.enabled': false, 'hmsSystems.minds.pairs': 'you', 'hmsSystems.minds.agendas': false, 'hmsSystems.minds.knowledge': false,
                'hmsSystems.characters.profiles': false, 'hmsSystems.party.trackMask': false, 'hmsSystems.party.trackNeeds': false, 'hmsSystems.party.trackBody': false, 'hmsSystems.health.depth': 'light', 'hmsSystems.health.shape': false, 'uiDialSky': 'time', 'uiWeatherDetail': false,
                'positions.mode': 'off', 'hmsSystems.plans.tier': 'off', 'hmsSystems.statuses.ask': false } },
        light: { name: 'Light', desc: 'The story first, the fewest tokens. Who is here and how they stand with you, the phase on their card, wounds and the locks of a broken body. No Minds feelings, no profiles, no weather asks, no map. About 1,800\u20132,400 tokens a reply, most of it the same text every time.',
            data: { 'hmsSystems.minds.hidden': false, 'hmsSystems.renown.enabled': false, 'hmsSystems.family.enabled': false,
                'showCharacterThoughts': true, 'trackerConfig.presentCharacters.thoughts.enabled': false, 'hmsSystems.minds.enabled': false, 'hmsSystems.minds.pairs': 'you', 'hmsSystems.minds.agendas': false, 'hmsSystems.minds.knowledge': false,
                'hmsSystems.characters.profiles': false, 'hmsSystems.party.trackMask': false, 'hmsSystems.party.trackNeeds': false, 'hmsSystems.health.depth': 'light', 'uiDialSky': 'time', 'uiWeatherDetail': false, 'positions.mode': 'off', 'hmsSystems.plans.tier': 'off', 'hmsSystems.statuses.ask': true, 'hmsSystems.party.trackBody': false, 'chatDisplay.papersAsk': false } },
        medium: { name: 'Medium', desc: 'The balance, and the default. Adds thoughts, feelings toward you, agendas and profiles; blood, water and food, dressings, painkillers, sleep and sanity; the weather. About 2,800\u20133,500 tokens a reply, most of it the same text every time.',
            data: { 'hmsSystems.minds.hidden': false, 'hmsSystems.renown.enabled': false, 'hmsSystems.family.enabled': false,
                'showCharacterThoughts': true, 'trackerConfig.presentCharacters.thoughts.enabled': true, 'hmsSystems.minds.enabled': true, 'hmsSystems.minds.pairs': 'you', 'hmsSystems.minds.agendas': true, 'hmsSystems.minds.knowledge': false,
                'hmsSystems.characters.profiles': true, 'hmsSystems.party.trackMask': true, 'hmsSystems.party.trackNeeds': false, 'hmsSystems.health.depth': 'medium', 'uiDialSky': 'full', 'uiWeatherDetail': true, 'hmsSystems.plans.tier': 'room', 'hmsSystems.statuses.ask': true, 'hmsSystems.party.trackBody': true } },
        heavy: { name: 'Heavy', desc: 'Everything, for long campaigns and gritty play. Adds feelings between the others, who knows what, the party\u2019s needs; stamina, strain and stress; the room map in fights; hidden events, reputation and family links. About 3,600\u20134,500 tokens a reply, most of it the same text every time.',
            data: { 'hmsSystems.minds.hidden': true, 'hmsSystems.renown.enabled': true, 'hmsSystems.family.enabled': true,
                'showCharacterThoughts': true, 'trackerConfig.presentCharacters.thoughts.enabled': true, 'hmsSystems.minds.enabled': true, 'hmsSystems.minds.pairs': 'all', 'hmsSystems.minds.agendas': true, 'hmsSystems.minds.knowledge': true,
                'hmsSystems.characters.profiles': true, 'hmsSystems.party.trackMask': true, 'hmsSystems.party.trackNeeds': true, 'hmsSystems.health.depth': 'heavy', 'uiDialSky': 'full', 'uiWeatherDetail': true, 'positions.mode': 'fights', 'hmsSystems.plans.tier': 'plan', 'hmsSystems.statuses.ask': true, 'hmsSystems.party.trackBody': true } },
        max: { name: 'Max', desc: 'Everything on, for big models and long campaigns: Heavy, plus the room map every reply, the floor plans in 3D, and the full Minds. About 3,800\u20134,500 tokens a reply, most of it the same text every time. Pairs with the preset\u2019s Max mode.',
            data: { 'hmsSystems.minds.hidden': true, 'hmsSystems.renown.enabled': true, 'hmsSystems.family.enabled': true,
                'showCharacterThoughts': true, 'trackerConfig.presentCharacters.thoughts.enabled': true, 'hmsSystems.minds.enabled': true, 'hmsSystems.minds.pairs': 'all', 'hmsSystems.minds.agendas': true, 'hmsSystems.minds.knowledge': true,
                'hmsSystems.characters.profiles': true, 'hmsSystems.party.trackMask': true, 'hmsSystems.party.trackNeeds': true, 'hmsSystems.health.depth': 'heavy', 'uiDialSky': 'full', 'uiWeatherDetail': true, 'positions.mode': 'always',
                'hmsSystems.plans.tier': '3d', 'hmsSystems.statuses.ask': true, 'hmsSystems.party.trackBody': true } },
    };
    const BUILTIN_STYLES = [
        { id: 'hms', name: 'HMS Narrative', desc: 'The default. HMS always on; your engine decides immersive fights; party and relationships tracked; the world card and chapters on; no survival clock.',
            data: { ...HMS_ON, 'positions.mode': 'off', 'worldCard': true, 'chapters.enabled': true, 'encounterSettings.style': 'engine', 'encounterSettings.fateDice': false, 'encounterSettings.companionsMayRefuse': true, 'hmsSystems.relations.enabled': true, 'hmsSystems.party.enabled': true, 'hmsSystems.survival.enabled': false, 'uiTheme': 'host', 'showDiceDisplay': true } },
        { id: 'dnd', name: 'D&D', desc: 'HMS always on, with full tabletop rules: your sheet and the roller, and turn-based fights with initiative, attack rolls against AC, damage dice, criticals, saving throws, spell slots and death saves. The extension rolls and does the math. The map tracks positions in fights.',
            data: { ...HMS_ON, 'encounterSettings.system': 'dnd', 'dnd.enabled': true, 'positions.mode': 'fights', 'encounterSettings.dnd': { deathSaves: true, crits: true, massiveDamage: true, obedienceRolls: true }, 'showDiceDisplay': true, 'hmsSystems.abilities.enabled': true, 'uiTheme': 'parchment' } },
        { id: 'power', name: 'Power scaling', desc: 'HMS always on. Immersive fights settled by power level, feats, hax and counters, with fate dice for close matches.',
            data: { ...HMS_ON, 'encounterSettings.style': 'power', 'encounterSettings.fateDice': true, 'positions.mode': 'fights', 'uiTheme': 'midnight' } },
        { id: 'story', name: 'Pure narrative', desc: 'HMS always on. No dice anywhere: no roller, no D&D, no fate dice. The fiction decides, and fights ask the story for the least \u2014 lightest on tokens.',
            data: { ...HMS_ON, 'positions.mode': 'off', 'encounterSettings.style': 'fiction', 'encounterSettings.fateDice': false, 'showDiceDisplay': false, 'dnd.enabled': false, 'immersive.moves': false, 'immersive.plans': false } },
        { id: 'gritty', name: 'Gritty survival', desc: 'HMS always on. Survival clock on, wounds flagged sooner, companions question orders, hard difficulty, engine-rule fights.',
            data: { ...HMS_ON, 'encounterSettings.difficulty': 'hard', 'positions.mode': 'fights', 'hmsSystems.survival.enabled': true, 'hmsSystems.survival.tellModel': true, 'hmsSystems.health.depth': 'heavy', 'hmsSystems.body.rawWarnHours': 48, 'encounterSettings.style': 'engine', 'encounterSettings.companionsMayRefuse': true, 'uiTheme': 'host' } },
        { id: 'social', name: 'Social & romance', desc: 'HMS always on. Relationships up front in the hearts layout, party moods and bonds tracked closely, the phone on.',
            data: { ...HMS_ON, 'positions.mode': 'off', 'hmsSystems.comms.enabled': true, 'hmsSystems.relations.enabled': true, 'hmsSystems.relations.layout': 'hearts', 'hmsSystems.party.enabled': true, 'hmsSystems.party.trackBond': true, 'hmsSystems.party.trackMask': true, 'uiTheme': 'sakura' } }
    ];
    const THEMES = [['host', 'Lumiverse (follow the app)'], ['rezero', 'Re:Zero (wiki)'], ['overlord', 'Overlord (wiki)'], ['cote', 'Classroom of the Elite (wiki)'], ['mushoku', 'Mushoku Tensei (wiki)'], ['undertale', 'Undertale'], ['darksouls', 'Dark Souls'], ['skyrim', 'Skyrim'], ['scp', 'SCP Foundation'], ['potter', 'Harry Potter (Hogwarts)'], ['tensura', 'Tensura (slime blue)'],
        ['lantern', 'Lantern (warm, dark)'], ['tidepool', 'Tidepool (teal, dark)'], ['dusk', 'Dusk (plum, dark)'], ['paper', 'Paper (light)'],
        ['dnd', 'D&D'], ['heaven', 'Heaven'], ['horror', 'Horror'], ['hell', 'Hell'], ['space', 'Space'], ['parchment', 'Parchment'], ['midnight', 'Midnight'], ['terminal', 'Terminal'], ['sakura', 'Sakura']];

    function pathGet(o, path) { return path.split('.').reduce((a, k) => (a && typeof a === 'object' ? a[k] : undefined), o); }
    function pathSet(o, path, v) {
        const ks = path.split('.');
        let cur = o;
        for (const k of ks.slice(0, -1)) { if (!isObj(cur[k])) cur[k] = {}; cur = cur[k]; }
        const last = ks[ks.length - 1];
        // Deep: a preset changes what it names and leaves everything else as you had it.
        const merge = (base, add) => {
            if (!isObj(base) || !isObj(add)) return JSON.parse(JSON.stringify(add));
            const out = { ...base };
            for (const [k, x] of Object.entries(add)) out[k] = isObj(x) && isObj(base[k]) ? merge(base[k], x) : JSON.parse(JSON.stringify(x));
            return out;
        };
        cur[last] = merge(cur[last], v);
    }
    // A preset changes only what it names. A section it names is merged into yours, not swapped for it:
    // your chapter budget, your D&D rules and your XP curve stay as you set them.
    function applyStyle(data) {
        const s = S();
        if (data && Object.keys(data).some(k => /^(showCharacterThoughts|trackerConfig\.presentCharacters|hmsSystems\.(relations|minds|gates|characters|party))/.test(k))) delete s.charLevel;   // 2.9: a style's level replaces Custom
        const merge = (dst, src) => { for (const [k, v] of Object.entries(src)) { if (isObj(v) && isObj(dst[k])) merge(dst[k], v); else dst[k] = clone(v); } return dst; };
        for (const [path, v] of Object.entries(data || {})) {
            const cur = pathGet(s, path);
            if (isObj(v) && isObj(cur)) merge(cur, v);
            else pathSet(s, path, clone(v));
        }
        saveSettings(false);
        render();
    }
    function captureStyle() {
        const s = S(), out = {};
        for (const path of STYLE_PATHS) { const v = pathGet(s, path); if (v !== undefined) out[path] = JSON.parse(JSON.stringify(v)); }
        return out;
    }
    // UIS-1: the panel's own size. The steps the select offers; a stored value is clamped to 0.8..1.3 and taken to the nearest step.
    const PANEL_SCALES = [80, 85, 90, 100, 110, 120, 130];
    function panelScalePct(s) {
        const v = Number(s && s.uiPanelScale);
        if (!Number.isFinite(v) || v <= 0) return 100;
        const pct = Math.max(80, Math.min(130, v * 100));
        return PANEL_SCALES.reduce((best, p) => Math.abs(p - pct) < Math.abs(best - pct) ? p : best, 100);
    }
    function themeClass() {
        const s = S() || {};
        const t = s.uiTheme;
        const pct = panelScalePct(s);
        return (t && t !== 'host' ? ' theme-' + t : '') + (s.uiDensity === 'compact' ? ' density-compact' : '') + (s.uiTextSize && s.uiTextSize !== 'normal' ? ' text-' + s.uiTextSize : '') + (s.uiEasyRead ? ' rpgc-easy' : '') + (pct !== 100 ? ' pscale-' + pct : '');
    }

    function renderStyleSettings() {
        const s = S();
        if (!isObj(s.stylePresets)) s.stylePresets = { presets: {}, active: 'hms' };
        const sp = s.stylePresets;
        const user = Object.entries(sp.presets || {}).map(([id, p]) => ({ id, ...p })).sort((a, b) => String(a.name).localeCompare(String(b.name)));
        const sel = h('select', { 'aria-label': 'Play style preset', onchange: (e) => { state.stylePick = e.target.value; render(); } },
            h('optgroup', { label: 'Worlds' }, WORLD_STYLES.map(b => h('option', { value: b.id }, b.name))),
            h('optgroup', { label: 'Play styles' }, BUILTIN_STYLES.map(b => h('option', { value: b.id }, b.name))),
            user.length ? h('optgroup', { label: 'Yours' }, user.map(u => h('option', { value: 'user:' + u.id }, u.name))) : null);
        const pick = state.stylePick || sp.active || 'hms';
        const tier = STYLE_TIERS[state.styleTier] ? state.styleTier : STYLE_TIERS[sp.tier] ? sp.tier : 'medium';
        sel.value = pick;
        const chosen = pick.startsWith('user:') ? user.find(u => 'user:' + u.id === pick) : [...WORLD_STYLES, ...BUILTIN_STYLES].find(b => b.id === pick);
        const nameIn = h('input', { type: 'text', placeholder: 'Preset name', 'aria-label': 'Preset name' });
        return section('s-style', 'Play style', state.open, chosen ? chosen.name : null,
            h('p', { class: 'rpgc-note' }, 'One click sets fights, trackers and the look to fit how you want to play. Everything stays adjustable afterwards.'),
            h('div', { class: 'rpgc-row' }, sel, h('button', { class: 'rpgc-btn primary', disabled: chosen ? null : true, onclick: () => {
                if (!chosen) return;
                sp.active = pick;
                // a world or play style, then how much of it (a saved preset of yours keeps exactly what you saved)
                if (pick.startsWith('user:')) applyStyle(chosen.data);
                else { sp.tier = tier; applyStyle({ ...chosen.data }); if (tier !== 'none') applyStyle(STYLE_TIERS[tier].data); }
            } }, 'Apply')),
            chosen ? h('p', { class: 'rpgc-note' }, chosen.desc || (chosen.at ? `Saved ${new Date(chosen.at).toLocaleString()}.` : '')) : null,
            !pick.startsWith('user:') ? h('div', { class: 'rpgc-row rpgc-tiers', role: 'group', 'aria-label': 'How much to track' }, h('span', { class: 'lbl' }, 'How much:'),
                ...Object.entries(STYLE_TIERS).map(([k, t]) => h('button', { class: 'rpgc-btn' + (tier === k ? ' primary' : ''), 'aria-pressed': tier === k ? 'true' : 'false', onclick: () => { state.styleTier = k; render(); } }, t.name))) : null,
            !pick.startsWith('user:') ? h('p', { class: 'rpgc-note' }, STYLE_TIERS[tier].desc, sp.tier ? ` (Applied last: ${STYLE_TIERS[sp.tier] ? STYLE_TIERS[sp.tier].name : sp.tier}.)` : '') : null,
            chosen && pick.startsWith('user:') ? h('div', { class: 'rpgc-row' },
                h('button', { class: 'rpgc-btn', title: 'Overwrite it with your current settings', onclick: () => { sp.presets[chosen.id] = { ...sp.presets[chosen.id], data: captureStyle(), at: Date.now() }; saveSettings(false); render(); } }, 'Update from current'),
                h('button', { class: 'rpgc-btn danger', onclick: () => { delete sp.presets[chosen.id]; state.stylePick = 'hms'; saveSettings(false); render(); } }, 'Delete')) : null,
            h('div', { class: 'rpgc-row' }, nameIn, h('button', { class: 'rpgc-btn', onclick: () => {
                const n = nameIn.value.trim();
                if (!n) return;
                const id = 'p' + Date.now().toString(36);
                sp.presets[id] = { name: n.slice(0, 40), data: captureStyle(), at: Date.now() };
                sp.active = 'user:' + id; state.stylePick = 'user:' + id;
                saveSettings(false); render();
            } }, 'Save current as preset')));
    }

    /** how the panel looks, on its own (it was inside Play style): the theme, the text, the clock, the wide window, Perch. */
    function renderLookSettings() {
        const s = S();
        const themeSel = h('select', { 'aria-label': 'Panel theme', onchange: (e) => { s.uiTheme = e.target.value; saveSettings(false); render(); } }, THEMES.map(([v, l]) => h('option', { value: v }, l)));
        themeSel.value = s.uiTheme || 'host';
        const themeName = (THEMES.find(([v]) => v === (s.uiTheme || 'host')) || [0, ''])[1];
        return section('s-look', 'Look', state.open, themeName || null,
            h('p', { class: 'rpgc-note' }, 'The panel\u2019s colours, its text, its clock and its window. The chat\u2019s own look (the HUD card, letters, emoji) is under Chat display.'),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Theme'), themeSel),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Density'), (() => { const x = h('select', { 'aria-label': 'Panel density', onchange: (e) => { s.uiDensity = e.target.value; saveSettings(false); render(); } }, h('option', { value: 'comfortable' }, 'Comfortable'), h('option', { value: 'compact' }, 'Compact')); x.value = s.uiDensity || 'comfortable'; return x; })()),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Text size'), (() => { const x = h('select', { 'aria-label': 'Text size', onchange: (e) => { s.uiTextSize = e.target.value; saveSettings(false); render(); } }, h('option', { value: 'small' }, 'Small'), h('option', { value: 'normal' }, 'Normal'), h('option', { value: 'large' }, 'Large')); x.value = s.uiTextSize || 'normal'; return x; })()),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Panel size'), (() => { const x = h('select', { 'aria-label': 'Panel size', onchange: (e) => { s.uiPanelScale = Number(e.target.value) / 100; saveSettings(false); render(); } }, PANEL_SCALES.map(p => h('option', { value: String(p) }, p + '%'))); x.value = String(panelScalePct(s)); return x; })(),
                h('span', { class: 'rpgc-note' }, 'Makes the panel smaller or larger without changing the rest of Lumiverse. 85 to 90% suits a phone.')),
            toggle('Easy reading', () => !!s.uiEasyRead, v => { s.uiEasyRead = v; render(); }, 'More air between letters, words and lines, bigger text, and no slanted type. Made for dyslexic readers.'),
            toggle('The day dial', () => s.uiDial !== false, v => { s.uiDial = v; render(); }, 'A small clock at the top of the panel: the time of day, the day, the date, and how long the last reply took in the story.'),
            s.uiDial !== false ? selectRow('Clock face', DIAL_FACES.includes(s.uiDialFace) ? s.uiDialFace : 'auto',
                [['auto', 'Fits the world'], ['wall', 'Wall clock (Classroom of the Elite)'], ['crystal', 'Time crystal (Re:Zero)'], ['sundial', 'Sundial (Mushoku Tensei)'], ['game', 'YGGDRASIL ring (Overlord)'], ['astrolabe', 'Astrolabe (Harry Potter)'], ['digital', 'Digital (SCP)'], ['rune', 'Rune stone (Skyrim)'], ['bonfire', 'Bonfire (Dark Souls)'], ['pixel', 'Pixel box (Undertale)'], ['slime', 'Slime (Tensura)'], ['analog', 'Round 24-hour dial']], v => { s.uiDialFace = v; saveSettings(); }) : null,
            s.uiDial !== false ? selectRow('Sky above the clock', ['off', 'full'].includes(s.uiDialSky) ? s.uiDialSky : 'time',
                [['off', 'Off'], ['time', 'The sky follows the time of day'], ['full', 'Time, weather and season (asks the model for the weather and the temperature)']], v => { s.uiDialSky = v; saveSettings(); }) : null,
            s.uiDial !== false && s.uiDialSky === 'full' ? toggle('More weather detail', () => s.uiWeatherDetail !== false, v => { s.uiWeatherDetail = v; }, 'With the full sky, the model also gives what the weather feels like, the wind, rain or snow, what comes later and what it does to the scene (about 50 tokens a reply). Press the weather under the clock to read it.') : null,
            toggle('Labels in the wide window\u2019s menu', () => s.uiWideRail !== false, v => { s.uiWideRail = v; render(); }, 'Off leaves only the icons, for more room. Pick the wide window under Where the panel lives, at the top.'),
            toggle('Perch, the mascot', () => s.uiMascot !== false, v => { s.uiMascot = v; render(); }, 'A small fish in a top hat. He opens the guide.'),
            selectRow('The round button on the screen', perchFloatMode(),
                [['wide', 'Only when the wide window is closed'], ['always', 'Always, in every window (opens the panel)'], ['off', 'Never (open the panel from its drawer tab)']], v => { s.uiPerchFloat = v; saveSettings(); paintLaunch(); syncPerchButton(); }),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'rpgc-note' }, 'Drag the round button anywhere; it stays there. The arrow keys move it too.'),
                h('button', { class: 'rpgc-btn', onclick: () => { s.uiLaunchPos = null; saveSettings(false); for (const b of [wideLaunch, perchBtn]) if (b) restoreLaunch(b); } }, 'Put it back in the corner')),
            toggle('Page shortcuts in the other windows', () => s.uiJumpBar !== false, v => { s.uiJumpBar = v; render(); }, 'A row of buttons at the top of the drawer, the floating window and the own window: World, People, You, Map, Magic, Story, Letters. Each one jumps to its cards. The wide window has its menu instead.'));
    }

    /** Classic chats: the People, Phone and Party parts of the systems settings, nothing that needs a HUD. */
    function renderSocialSettings() {
        const secEl = renderHmsSystemsSettings();
        const tn = [...secEl.querySelector('summary').childNodes].find(x => x.nodeType === 3);   // the title, after the picture
        if (tn) tn.textContent = 'People, party & phone';
        const body = secEl.querySelector('.rpgc-body') || secEl;
        let keep = false;
        for (const el of [...body.children]) {
            if (el.classList.contains('rpgc-subhead')) keep = ['People', 'Phone', 'Party'].includes(el.textContent);
            else if (el.tagName === 'P' && !keep && !el.previousElementSibling) { el.textContent = 'Everyone you deal with, your party, and any way you have to reach people. In a chat without a HUD they are read from the tracker reply.'; continue; }
            if (!keep && !(el.tagName === 'P' && !el.previousElementSibling)) el.remove();
        }
        return secEl;
    }

    // ─────────── Test zone ───────────

    const SANDBOX_ID = '__rpgc_test_zone__';
    function enterSandbox() {
        state.sandbox = true;
        state.chatId = SANDBOX_ID;
        state.characterId = null;
        state.view = 'sandbox';
        resetChatScope();
        state.wideHms = false; state.widePage = 'world';
        render();
        send({ type: 'get_state', chatId: SANDBOX_ID });
    }
    function leaveSandbox() {
        state.sandbox = false;
        state.chatId = null; state.characterId = null;
        state.view = 'trackers';
        resetChatScope();
        state.sandboxInfo = null; state.wideHms = false;
        syncChat();
        render();
    }
    // H2J-5: what a Demo says when it has played its last scripted turn (the backend says the same when a typed turn is refused)
    const TZ_ENDED = 'The demo has ended. Press Start over to play it again.';
    function renderSandbox() {
        const info = state.sandboxInfo || { none: true };
        const out = [topBar()];
        if (info.none) state.wideHms = false;
        const cards = info.none ? [] : renderTrackers().slice(1);      // also counts the cards on each page, for the menu
        const worldSel = h('select', { 'aria-label': 'Test world', onchange: (e) => { state.tzWorld = e.target.value; } },
            h('option', { value: 'rezero' }, 'Re:Zero'), h('option', { value: 'overlord' }, 'Overlord'), h('option', { value: 'cote' }, 'Classroom of the Elite'), h('option', { value: 'mushoku' }, 'Mushoku Tensei'), h('option', { value: 'potter' }, 'Harry Potter'), h('option', { value: 'tensura' }, 'Tensura'), h('option', { value: 'scp' }, 'SCP-4666 (Weissnacht)'), h('option', { value: 'undertale' }, 'Undertale'), h('option', { value: 'darksouls' }, 'Dark Souls'), h('option', { value: 'skyrim' }, 'Skyrim'), h('option', { value: 'classic' }, 'A classic chat (no HUD)'));
        worldSel.value = state.tzWorld || info.world || 'rezero';
        const modeSel = h('select', { 'aria-label': 'Test mode', onchange: (e) => { state.tzMode = e.target.value; if (!info.none) send({ type: 'sandbox_mode', chatId: SANDBOX_ID, mode: e.target.value }); } },
            h('option', { value: 'demo' }, 'Demo — scripted turns, no tokens'), h('option', { value: 'live' }, 'Live — your model plays the world'));
        modeSel.value = state.tzMode || info.mode || 'demo';
        const start = () => send({ type: 'sandbox_start', chatId: SANDBOX_ID, world: worldSel.value, mode: modeSel.value });
        const box = [h('div', { class: 'rpgc-tz-banner' }, h('strong', null, 'Test zone'), h('span', null, 'A practice chat inside the extension. Everything runs exactly as in a real chat — prompts, replies, the guard, fights, the phone — and none of it touches your chats.')),
            h('div', { class: 'rpgc-row' }, worldSel, modeSel),
            h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn primary', disabled: info.busy ? true : null, onclick: start }, info.none ? 'Start' : 'Start over'),
                !info.none ? h('button', { class: 'rpgc-btn danger', onclick: () => send({ type: 'sandbox_reset', chatId: SANDBOX_ID }) }, 'Clear') : null)];
        if (!info.none) {
            box.push(h('p', { class: 'rpgc-note' }, `${info.worldName || info.world} · ${info.mode === 'live' ? 'Live: replies cost tokens' : 'Demo: scripted, free'}${info.busy ? ' · writing…' : ''}`));
            if (info.ended) box.push(h('p', { class: 'rpgc-note', role: 'status' }, TZ_ENDED));      // H2J-5
            box.push(h('div', { class: 'rpgc-tz-log', role: 'log' }, (info.messages || []).map(m => h('div', { class: 'msg ' + m.role },
                h('span', { class: 'who' }, m.role === 'user' ? 'You' : 'Story'), m.hud ? h('span', { class: 'rpgc-chip', title: 'This reply carried a WORLD STATE HUD' }, 'HUD') : null, h('span', { class: 'txt' }, m.text || '…')))));
            const input = h('input', { type: 'text', placeholder: 'Act or speak', 'aria-label': 'Your turn in the test zone' });
            const say = () => { const v = input.value.trim(); if (!v) return; input.value = ''; send({ type: 'sandbox_say', chatId: SANDBOX_ID, text: v }); };
            input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); say(); } });
            box.push(h('div', { class: 'rpgc-row' }, input, h('button', { class: 'rpgc-btn primary', disabled: info.busy ? true : null, onclick: say }, 'Send')));
            box.push(h('div', { class: 'rpgc-row' },
                info.mode !== 'live' ? h('button', { class: 'rpgc-btn', disabled: info.busy || info.ended ? true : null, onclick: () => send({ type: 'sandbox_say', chatId: SANDBOX_ID, text: 'Continue.' }) }, 'Next turn') : null,
                h('button', { class: 'rpgc-btn', onclick: openFightChooser }, 'Test a fight'),
                h('button', { class: 'rpgc-btn', onclick: () => {
                    for (const k of ['phone', 'people', 'party']) state.open[k] = true;
                    // FT-6: take the user to them. In the wide window they are on the People page; in the drawer they are cards below the test zone.
                    if (wideOn() && state.wideHms) { state.view = 'trackers'; state.widePage = 'people'; state.wideScroll = 0; render(); return; }
                    render();
                    setTimeout(() => { const el = root.querySelector('details[data-open-key="phone"], details[data-open-key="people"], details[data-open-key="party"]'); if (el) { el.open = true; if (el.scrollIntoView) el.scrollIntoView({ block: 'start' }); } }, 30);
                } }, 'Open phone, people & party')));
            if (wideOn() && state.wideHms) { const jb = pageJumpBar(); if (jb) box.push(jb); box.push(h('p', { class: 'rpgc-note' }, 'The cards are on the pages in the menu, as in a real chat. Each page has a Next turn button at the top.')); }
        }
        out.push(h('div', { class: 'rpgc-tz' }, box));
        if (!(wideOn() && state.wideHms)) out.push(...cards);      // the wide window shows them on their pages
        return out;
    }
    /** On a page of the wide window while in the test zone: where you are, the next turn, and the way back. */
    function tzStrip() {
        if (!state.sandbox || state.view !== 'trackers') return null;
        const info = state.sandboxInfo || { none: true };
        if (info.none) return null;
        return h('div', { class: 'rpgc-hint rpgc-tzstrip', role: 'group', 'aria-label': 'Test zone' }, iconEl('test'), h('b', null, 'Test zone'),
            h('span', null, `${info.worldName || info.world} \u00B7 ${info.mode === 'live' ? 'Live' : 'Demo'}${info.busy ? ' \u00B7 writing\u2026' : ''}`),
            info.ended ? h('span', { role: 'status' }, TZ_ENDED) : null,      // H2J-5
            // UI4-8: the buttons are one block, so a narrow window moves them below the label together
            h('span', { class: 'rpgc-tzacts' },
                info.mode !== 'live' ? h('button', { class: 'rpgc-btn', disabled: info.busy || info.ended ? true : null, onclick: () => send({ type: 'sandbox_say', chatId: SANDBOX_ID, text: 'Continue.' }) }, 'Next turn') : null,
                h('button', { class: 'rpgc-btn', onclick: () => { state.view = 'sandbox'; render(); } }, 'Back to the test zone'),
                h('button', { class: 'rpgc-btn', title: 'Back to your own chat', onclick: () => leaveSandbox() }, 'Leave')));
    }
    /** the pages as buttons. In the wide window they open the page; in every other window they jump to its first card. */
    function pageJumpBar() {
        const s = S() || {};
        const counts = state.widePageCount || {};
        const wide = wideOn();
        const pages = WIDE_PAGES.filter(([id]) => counts[id]);
        if (!state.wideHms || pages.length < (wide ? 1 : 3) || (!wide && s.uiJumpBar === false)) return null;
        return h('nav', { class: 'rpgc-jump', 'aria-label': wide ? 'Pages' : 'Jump to a page' }, h('span', { class: 'lbl' }, wide ? 'See it on' : 'Jump to'),
            pages.map(([id, label, desc]) => h('button', { type: 'button', class: 'rpgc-chip', title: desc, onclick: (e) => {
                if (wide) { state.view = 'trackers'; state.widePage = id; state.wideScroll = 0; render(); return; }
                const rn = e.currentTarget.getRootNode();
                const el = rn && rn.querySelector ? rn.querySelector(`[data-rpgc-page="${id}"]`) : null;
                if (!el) return;
                if (el.tagName === 'DETAILS' && !el.open) el.open = true;
                if (el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } }, iconEl(id), h('span', null, label), h('span', { class: 'n' }, String(counts[id])))));
    }

