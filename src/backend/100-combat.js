// ───────────────────────────── Encounters (combat) ─────────────────────────────

const encounterBusy = new Set();
const encounterNotice = new Map(); // chatId -> one-time message for the fight window

// How much of a fight the saved state keeps.
const ENC_ENTRIES_KEEP = 300;       // window entries, narrative system
const ENC_DND_ENTRIES_KEEP = 400;   // window entries, D&D system
const ENC_LOGS_KEEP = 60;           // finished fights
const ENC_OUTCOMES = ['success', 'partial', 'fail'];

function encSettings() {
    return settings.encounterSettings || DEFAULT_SETTINGS.encounterSettings;
}

function narrStyle(which) {
    const n = encSettings()[which] || {};
    return {
        tense: n.tense || (which === 'summaryNarrative' ? 'past' : 'present'),
        person: n.person || 'third',
        narration: n.narration || 'omniscient',
        pov: n.pov || 'narrator'
    };
}

function visibleHistory(chat) {
    return chat.filter(m => m.role !== 'system' && m.extra?.hidden !== true && textOf(m.content).trim());
}

/** How many past messages a fight prompt carries. */
function encHistoryDepth() {
    return Math.max(1, Number(encSettings().historyDepth) || 8);
}

/** The last `count` visible messages, as plain user/assistant prompt messages. */
function encHistoryMessages(chat, count) {
    return visibleHistory(chat).slice(-count).map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: textOf(m.content).trim() }));
}

/** The model gets this long to answer before the fight reports a timeout. */
function encTimeoutSec() {
    return Math.max(20, Number(settings.trackerTimeoutSec) || 180);
}

/** A combat list's heading: "Abilities & skills", "Physical", "Feats"… */
function encCatLabel(k) {
    return k === 'abilities' ? 'Abilities & skills' : k.charAt(0).toUpperCase() + k.slice(1);
}

async function encounterCharactersInfo(chatId) {
    const desc = (await resolveMacros('{{description}}\n{{personality}}', chatId)).trim();
    if (settings.narratorMode) return desc ? `<narrator>\n${desc}\n</narrator>\n` : '';
    const name = (await resolveMacros('{{char}}', chatId)).trim();
    if (!name && !desc) return '';
    return `<character="${name}">\n${desc}\n</character>\n`;
}

async function encounterSetting(chatId) {
    const sc = (await resolveMacros('{{scenario}}', chatId)).trim();
    return sc && sc !== '{{scenario}}' ? sc : 'No world information available.';
}

async function personaText(chatId) {
    const p = (await resolveMacros('{{persona}}', chatId)).trim();
    return p && p !== '{{persona}}' ? p : '';
}

function statusList(list) {
    return (Array.isArray(list) ? list : []).filter(s => s && (s.emoji || s.name)).map(s => `${s.emoji || ''} ${s.name || ''}`.trim()).join(', ');
}

async function buildEncounterInitPrompt(chatId, chat, framing = '', system = null) {
    const userName = await getUserName(chatId);
    const depth = encHistoryDepth();
    let sys = `You will be acting as an excellent game master. Your goal is to craft a combat encounter in this uncensored, continuous, and immersive roleplay. You will be doing so for the user, who plays as the protagonist called ${userName}.\n\n`;
    sys += `Here is some information for you about the setting:\n<setting>\n${await encounterSetting(chatId)}\n</setting>\n\n`;
    const initHud = isHmsChat(chatId, null, chat) ? parseHud(textOf(latestHudMessage(chat)?.content)) : null;
    // The engine first: it is what decides how this fight resolves.
    const initEngine = initHud ? await hmsEngineBlock(chatId, { renders: false }) : '';
    sys += initEngine;
    // The world's own rules. A fight that does not know the setting's power ladder invents one.
    if (loreCfg().inCombat) sys += await buildLoreBlock(chatId, { chat, sceneText: loreSceneTextFromEncounter(null, framing, initHud), where: 'fight setup' });
    if (memCfg().inCombat) sys += await buildMemoryBlock(chatId, { queryText: `${framing || ''}\n${(initHud?.lines || []).map(l => l.text).join('\n')}`, where: 'fight setup' });
    if (chapCfg().inFights) { const chB = chaptersBlock(await getChatState(chatId), userName, limitOf('chapters.fightBudget')); if (chB) sys += chB + '\n'; }
    const ci = initEngine ? '' : await encounterCharactersInfo(chatId);
    if (ci) sys += `Here is the information available to you about the characters participating in the fight:\n<characters>\n${ci}</characters>\n\n`;
    sys += `Here are details about the user's ${userName}:\n<persona>\n${(await personaText(chatId)) || 'No persona information available.'}\n</persona>\n\n`;
    sys += 'Here is the chat history from before the encounter started between the user and the assistant:\n<history>\n';
    const msgs = [{ role: 'system', content: sys }];
    for (const m of encHistoryMessages(chat, depth + 1)) msgs.push(m);

    const { data: committed } = await collectCommitted(chatId, chat, null);
    let ctxText = '';
    if (committed.userStats) ctxText += `${userName}'s Current Stats:\n${JSON.stringify(committed.userStats, null, 2)}\n\n`;
    const sk = settings.trackerConfig.userStats.skillsSection;
    if (sk?.enabled && sk.customFields?.length) ctxText += `${userName}'s Skills: ${sk.customFields.join(', ')}\n`;
    const hmsOn = isHmsChat(chatId, null, chat);
    const curHud = hmsOn ? parseHud(textOf(latestHudMessage(chat)?.content)) : null;
    if (curHud) ctxText += `${userName}'s current WORLD STATE (authoritative: use these exact values for HP/MP, levels, abilities, equipment and conditions):\n${curHud.lines.map(l => l.text).join('\n')}\n\n`;
    else ctxText += `${userName}'s Attributes: ${buildAttributesString(chatId)}\n\n`;
    if (committed.characters && committed.characters.length) ctxText += `Present Characters (potential party members):\n${JSON.stringify(committed.characters, null, 2)}\n\n`;
    const pctx = combatPartyContext(await getChatState(chatId), chat);
    if (pctx) ctxText += pctx + '\n';
    const hudOpts = curHud ? hmsCombatOptions(curHud) : null;
    if (hudOpts) {
        ctxText += `${userName}'s options as the WORLD STATE lists them (use these exact names in their lists; add only what the story clearly shows they can do):\n`;
        for (const k of COMBAT_CATS) if (hudOpts[k].length) ctxText += `- ${encCatLabel(k)}: ${hudOpts[k].join(', ')}\n`;
        ctxText += '\n';
    }
    if (curHud && magicCfg().on) {
        const knownSpells = spellKnownNames(chatId, chat, await getChatState(chatId), curHud);
        if (knownSpells.length) ctxText += `Spells ${userName} has learned, by the names the world's lorebook gives them (use these exact names in the magical list):\n- ${knownSpells.join(', ')}\n\n`;
    }

    let ins = `</history>\n\nHere is some additional tracked context for the scene:\n<context>\n${ctxText}</context>\n\n${framing ? `${userName} describes the fight they are starting: "${framing}"\n\n` : ''}The combat starts now.\n\n`;
    ins += `Based on everything above, generate the initial combat state. Analyze who is in the party fighting alongside ${userName} (if anyone), and who the enemies are. Replace placeholders in [brackets] and X with actual values. Return ONLY a JSON object with the following structure:\n\n`;
    const optFmt = '[{"name": "…", "type": "single-target|AoE|both|self|ally", "cost": "e.g. 20 MP, or omit", "note": "one short line, or omit"}]';
    const ecfg = encCfg(system);
    if (ecfg.system === 'dnd') {
        const atk = '[{"name": "…", "toHit": 5, "damage": "1d8+3", "note": "…"}]';
        const spl = '[{"name": "…", "level": 0, "attack": 5 or null, "save": "dex|con|wis|… or null", "dc": 13 or null, "damage": "3d6 or null", "heal": "1d8+3 or null", "aoe": false, "note": "…"}]';
        ins += `FORMAT (D&D 5e-style stat blocks):\n{\n  "party": [\n    {"name": "${userName}", "hp": X, "maxHp": X, "ac": X, "init": DEX modifier, "saves": {"str": 0, "dex": 0, "con": 0, "int": 0, "wis": 0, "cha": 0}, "attacks": ${atk}, "spells": ${spl}, "slots": {"1": [cur, max]}, "abilities": [{"name": "…", "note": "…"}], "items": ["Item x1"], "statuses": [], "isPlayer": true}\n    // each party member present, same fields, isPlayer false, from their own character entry\n  ],\n`;
        ins += `  "enemies": [\n    {"name": "…", "hp": X, "maxHp": X, "ac": X, "init": X, "saves": {…}, "attacks": ${atk}, "spells": ${spl}, "slots": {}, "abilities": [], "statuses": [], "threat": "how dangerous they LOOK: trivial|weaker|even|stronger|overwhelming", "description": "…", "sprite": "emoji", "intent": "their real plan (hidden)", "telegraph": "what shows of it", "plan": {"action": "attack|spell|ability|dodge", "use": "attack or spell name", "target": "name"}}\n  ],\n  "environment": "…",\n  "styleNotes": {"environmentType": "…", "atmosphere": "…", "timeOfDay": "…", "weather": "…"}\n}\n\n`;
        ins += 'Use 5e numbers: AC around 10-20, toHit as the full attack bonus. Write "damage" and "heal" as dice notation only ("1d8+3", "2d6", "3d6+2"): no words, no averages, no "per hit"; null when it does neither. Scale to the story\'s power so a real power gap stays true — a far stronger foe gets far higher AC, HP and bonuses. If a D&D character sheet is in the WORLD STATE, use its exact HP, AC, DC, proficiency and modifiers for the protagonist. Spells with a save use the caster\'s DC; attack spells use "attack". Include "slots" only for casters. The extension rolls every die and applies all damage.\n\n';
    } else {
    ins += 'FORMAT:\n{\n  "party": [\n    {\n';
    const powerFmt = ecfg.resolution === 'power' ? '      "feats": ["what they have demonstrably done, one short line each"],\n      "hax": ["abilities that bypass raw power, with their limits"],\n      "counters": ["what answers them, or what they answer"],\n' : '';
    ins += `      "name": "${userName}",\n      "hp": X,\n      "maxHp": X,\n      "mp": X,\n      "maxMp": X,\n      "power": "their level, tier or rank in the story's own terms",\n${powerFmt}`;
    ins += `      "physical": ${optFmt},\n      "magical": ${optFmt},\n      "abilities": ${optFmt},\n      "items": ["Item Name x3", "Another Item x1"],\n      "statuses": [],\n      "isPlayer": true\n    }\n`;
    ins += '    // Add each party member present in the scene with the same fields and isPlayer false. Fill their physical, magical and abilities lists from their own character entry (its abilities, spellbook and equipment), in its own names.\n  ],\n  "enemies": [\n    {\n';
    ins += `      "name": "Enemy Name",\n      "hp": X,\n      "maxHp": X,\n      "power": "their level, tier or rank in the story's own terms",\n${powerFmt}      "threat": "how dangerous they LOOK to ${userName}: trivial|weaker|even|stronger|overwhelming",\n`;
    ins += `      "physical": ${optFmt},\n      "magical": ${optFmt},\n      "abilities": ${optFmt},\n      "statuses": [],\n      "description": "Brief enemy description",\n      "sprite": "emoji or brief visual description",\n      "intent": "what they mean to do this first round — hidden from ${userName}",\n      "telegraph": "what an observant fighter can see them doing, one short line"\n    }\n`;
    ins += '    // Add all enemies participating in this combat\n  ],\n  "environment": "Brief description of the combat environment",\n  "styleNotes": {\n';
    ins += '    "environmentType": "forest|dungeon|desert|cave|city|ruins|snow|water|castle|wasteland|plains|mountains|swamp|volcanic|spaceship|mansion",\n    "atmosphere": "bright|dark|foggy|stormy|calm|eerie|chaotic|peaceful",\n    "timeOfDay": "dawn|day|dusk|night|twilight",\n    "weather": "clear|rainy|snowy|windy|stormy|overcast"\n  }\n}\n\n';
    ins += 'IMPORTANT NOTES:\n- Every action lives in exactly one list: physical (weapons, fists, grapples), magical (spells and magic the combatant knows), abilities (skills, techniques, authorities, protections, martial arts). Each is an object with "name" and "type":\n  - "single-target": one target\n  - "AoE": everyone on the other side, and an indiscriminate one can catch allies too\n  - "both": one target or all\n  - "self" / "ally": used on oneself or on a friend\n- Leave a list empty rather than inventing: a warrior may have no magic, a student no weapon.\n- "power" and "threat" are separate: power is what they are, threat is how they look to the protagonist. Someone hiding their strength looks weaker than they are.\n- An enemy\'s "intent" is a real plan they will pursue unless something changes it; the "telegraph" is the part of it that shows.\n';
    ins += '- For items array: Include quantities using format "Item Name xN" (e.g., "Health Potion x3", "Bomb x1")\n  - If only one item exists, you can use "Item Name x1" or just "Item Name"\n  - Items will be consumed when used - the quantity will decrease in future turns\n';
    ins += '- Statuses array: May start empty, but don\'t have to if characters applied them before the combat\n  - Each status has a format: {"name": "Status Name", "emoji": "💀", "duration": X}\n  - Examples: Poisoned (🧪), Burning (🔥), Blessed (✨), Stunned (💫), Weakened (⬇️), Strengthened (⬆️)\n\n';
    }
    ins += 'The styleNotes object will be used to visually style the combat window - choose ONE value from each category that best fits the environment described in the chat history.\n\n';
    ins += `Use the user's current stats, inventory, and skills to populate the party data. For items, include usable items from their inventory WITH QUANTITIES (e.g., "Health Potion x3"). Set HP based on their current Health stat if available. Include "mp"/"maxMp" only for combatants who use a magic pool.\n\n`;
    ins += RESOLUTION_TEXT[encCfg().resolution] + '\n' + DIFFICULTY[difficulty()].text + '\n\n';
    if (curHud) ins += `The WORLD STATE above is the authority for ${userName}. If it lists HP/MP, use those exact numbers. If it lists no HP, derive ${userName}'s durability from the story's own rules: power gaps are physics and there is no plot armor.\n\n`;
    ins += 'Ensure all party members and enemies have realistic HP values based on the setting and their descriptions. Return ONLY the JSON object, no other text.';
    ins += `\n\nIMPORTANT: Only use enemies who are actually present in the recent scene, clearly arriving, or named in ${userName}'s fight description above. Never invent a threat just so there is something to fight, and do not turn hallucinations, shadows or objects into enemies. If there is no one to fight, return ONLY this instead: {"noCombat": true, "reason": "One short sentence, in the story's voice, on why there is nothing to fight here."}`;
    msgs.push({ role: 'user', content: ins });
    return msgs;
}

async function buildCombatActionPrompt(chatId, chat, enc, act, rolls = null) {
    const action = act.text;
    const userName = await getUserName(chatId);
    const depth = encHistoryDepth();
    const ns = narrStyle('combatNarrative');
    let sys = `You are the game master managing this combat encounter. You must not play as ${userName} - only describe what happens as a result of their actions/dialogues and control NPCs/enemies.\n\n`;
    sys += `Here is some information for you about the setting:\n<setting>\n${await encounterSetting(chatId)}\n</setting>\n\n`;
    const hudMsg2 = latestHudMessage(chat);
    const combatHud = isHmsChat(chatId, null, chat) && hudMsg2 ? parseHud(textOf(hudMsg2.content)) : null;
    const roundEngine = combatHud ? await hmsEngineBlock(chatId, { renders: false }) : '';
    sys += roundEngine;
    // Matched against this round too: the ability being used, the enemy facing it and every
    // carrier line on the HUD pull their own entries — none of which chat history would trigger.
    if (loreCfg().inCombat) sys += await buildLoreBlock(chatId, { chat, sceneText: loreSceneTextFromEncounter(enc, act?.text, combatHud), where: 'fight round' });
    if (memCfg().inCombat) sys += await buildMemoryBlock(chatId, { queryText: loreSceneTextFromEncounter(enc, act?.text, null), where: 'fight round' });
    const ci = roundEngine ? '' : await encounterCharactersInfo(chatId);
    if (ci) sys += `Here is the information available to you about the characters:\n<characters>\n${ci}</characters>\n\n`;
    if (combatHud) {
        sys += `The protagonist's current WORLD STATE (authoritative — use these exact HP/MP, levels, abilities and equipment):\n${combatHud.lines.map(l => l.text).join('\n')}\n\n`;
    } else {
        sys += `The protagonist is:\n<persona>\n${(await personaText(chatId)) || `Name: ${userName}`}\nAttributes: ${buildAttributesString(chatId)}\n</persona>\n\n`;
    }
    const msgs = [{ role: 'system', content: sys }];
    for (const m of encHistoryMessages(chat, depth)) msgs.push(m);
    if (enc.log.length) {
        let h = 'Previous Combat Actions:\n';
        for (const e of enc.log) h += `- ${e.action}\n${e.result ? `  ${e.result}\n` : ''}`;
        msgs.push({ role: 'user', content: h });
    }
    const cs = enc.combatStats || { party: [], enemies: [] };
    let s = `Current Combat State:\nEnvironment: ${cs.environment || 'Unknown location'}\n\nParty Members:\n`;
    const cfgE = encCfg(enc && enc.system);
    for (const m of cs.party || []) {
        if (!m) continue;
        const who = m.isPlayer ? { ...m, ...(enc.playerActions || {}) } : m;
        s += `- ${m.name}${m.isPlayer ? ' (Player)' : ''}: ${m.hp}/${m.maxHp} HP${m.maxMp ? `, ${m.mp}/${m.maxMp} MP` : ''}${m.power ? ` — ${m.power}` : ''}\n`;
        const ol = optionList(who);
        if (ol) s += `  ${ol}\n`;
        for (const k of ['feats', 'hax', 'counters']) if (Array.isArray(m[k]) && m[k].length) s += `  ${encCatLabel(k)}: ${m[k].join('; ')}\n`;
        const items = m.isPlayer && enc.playerActions ? enc.playerActions.items : m.items;
        if (items && items.length) s += `  Items: ${items.join(', ')}\n`;
        const st = statusList(m.statuses);
        if (st) s += `  Status Effects: ${st}\n`;
    }
    s += '\nEnemies:\n';
    for (const e of cs.enemies || []) {
        if (!e) continue;
        s += `- ${e.name} (${e.sprite || ''}): ${e.hp}/${e.maxHp} HP${e.maxMp ? `, ${e.mp}/${e.maxMp} MP` : ''}${e.power ? ` — ${e.power}` : ''}\n`;
        if (e.description) s += `  ${e.description}\n`;
        const ol = optionList(e);
        if (ol) s += `  ${ol}\n`;
        for (const k of ['feats', 'hax', 'counters']) if (Array.isArray(e[k]) && e[k].length) s += `  ${encCatLabel(k)}: ${e[k].join('; ')}\n`;
        const st = statusList(e.statuses);
        if (st) s += `  Status Effects: ${st}\n`;
        const intent = enc.intents && enc.intents[lockKey(e.name)];
        if (intent && intent.intent) s += `  Their plan from last round (hidden from ${userName}; they pursue it unless something changed): ${intent.intent}\n`;
        const known = enc.intel && enc.intel[lockKey(e.name)];
        if (known && known.length) s += `  What ${userName} has learned about them: ${known.map(k => `${k.kind}: ${k.text}`).join('; ')}\n`;
    }
    s += `\n${userName}'s Action: ${action}\n`;
    if (act.kind === 'check') s += `This is a CHECK: ${userName} spends the round studying ${act.target || 'the enemy'} instead of attacking. Reveal what careful observation could honestly learn — their intent for the next round, a tell, a weakness or resistance, their true power, a feat, a hax or its counter — and only as much as the observation earns. Report it in "intel". Someone who conceals their strength well stays partly hidden.\n`;
    if (act.kind === 'guard') s += `This is a GUARD: ${userName} braces or covers ${act.target || 'themselves'}, trading offence for protection this round.\n`;
    if (act.kind === 'flee') s += `This is a FLEE attempt, and it is risky. Judge it by physics: speed, distance, terrain, who is faster and whether the enemy wants to follow. Outcomes include a clean escape (end the combat with result "fled"), escaping but being pursued (the fight goes on somewhere worse), being cut off, or leaving someone behind. Enemies may take a free action on a fleeing target.\n`;
    if (act.exploit) s += `${userName} is acting on something they learned (${act.exploit}); if it is true, it gives them the advantage it would honestly give.\n`;
    const orders = Array.isArray(act.orders) ? act.orders : [];
    if (orders.length) {
        s += `\n${userName}'s orders to the party:\n${orders.map(o => `- ${o.member}: ${o.text}`).join('\n')}\n`;
        s += cfgE.refuse
            ? 'An order is a request. Each companion answers it as their own character entry and current state say: they may obey, obey partly, hesitate, improvise or refuse. Record how they took it in "obeyed".\n'
            : 'Companions carry out these orders as given, in their own style.\n';
    }
    const free = (cs.party || []).filter(m => m && !m.isPlayer && Number(m.hp) > 0 && !orders.some(o => lockKey(o.member) === lockKey(m.name)));
    if (free.length) s += `${free.map(m => m.name).join(', ')} act${free.length === 1 ? 's' : ''} on their own judgment this round, as their character entry would.\n`;
    s += '\n';
    if (rolls) s += describeRolls(rolls) + '\n';
    s += RESOLUTION_TEXT[cfgE.resolution] + '\n' + DIFFICULTY[difficulty()].text + '\n\n';
    s += 'Respond with the exact JSON object as below, containing ONLY these specified values. Remember to consider the user\'s party and their moves. DO NOT regenerate character descriptions, sprites, or environment.\n\n';
    s += `IMPORTANT - Update ${userName}'s attacks and items arrays based on what happens in combat:\n`;
    s += `- ${userName}'s action is already specified above - do NOT regenerate it. Only update ${userName}'s attacks/items arrays if their action consumed resources (used item, lost ability, etc.).\n`;
    s += '- If they use an item, decrement its quantity ("Health Potion x3" becomes "Health Potion x2"). If quantity reaches 0, remove the item entirely.\n';
    s += '- If they gain or lose an ability due to status effects, add or remove it from their attacks array.\n  Examples: Disarmed → remove weapon attacks. Bound → remove all attacks or set to []. Freed → restore attacks.\n';
    s += '- If they pick up a weapon/item during combat, add it to their items or attacks array.\n';
    s += '- If environmental changes enable new actions (near water → "Splash Attack"), add them. If they disable actions (fire goes out → remove "Ignite"), remove them.\n';
    s += '- Status effects should persist and decrease duration each turn. Remove statuses when duration reaches 0.\n\n';
    s += 'FORMAT:\n{\n  "combatStats": {\n    "party": [\n      {\n        "name": "Name",\n        "hp": X,\n        "maxHp": X,\n        "statuses": [{"name": "Status", "emoji": "💀", "duration": X}],\n        "isPlayer": true|false\n      }\n    ],\n    "enemies": [\n      {\n        "name": "Name",\n        "hp": X,\n        "maxHp": X,\n        "statuses": [{"name": "Status", "emoji": "💀", "duration": X}]\n      }\n    ]\n  },\n';
    s += '  "playerActions": {\n    "physical": [{"name": "…", "type": "single-target|AoE|both|self|ally"}],\n    "magical": [{"name": "…", "type": "…", "cost": "…"}],\n    "abilities": [{"name": "…", "type": "…"}],\n    "items": ["Item Name x3", "Another Item x1"]\n  },\n';
    s += '  "playerOutcome": "success|partial|fail",\n';
    s += '  "enemyActions": [{ "enemyName": "Name", "action": "what they do", "target": "target", "outcome": "success|partial|fail" }],\n  "partyActions": [{ "memberName": "Name", "action": "what they do", "target": "target", "obeyed": "yes|partly|no|own judgment", "outcome": "success|partial|fail" }],\n';
    s += '  "enemyIntents": [{ "enemyName": "Name", "intent": "their real plan for the NEXT round (hidden)", "telegraph": "what shows of it, one short line" }],\n';
    s += '  "intel": [{ "target": "Enemy Name", "facts": [{ "kind": "intent|weakness|resist|power|tell|note", "text": "one short line" }] }],\n';
    s += '  "narrative": "The roleplay description of what happens"\n}\n\n';
    s += 'Only include "playerActions" lists that changed. Include "intel" only when this round revealed something (always after a CHECK). Give every enemy still standing an entry in "enemyIntents". Include "mp" in combatStats for anyone who spends magic.\n';
    s += 'If the party escapes: add "combatEnd": true, "result": "fled". If all enemies are defeated or escape: add "combatEnd": true, "result": "victory". If all party defeated: add "combatEnd": true, "result": "defeat". It\'s also possible for the encounter to be interrupted by external interference (e.g., an explosion knocks everyone out, sudden environmental catastrophe, third party intervention, etc.). If this occurs, add "combatEnd": true, "result": "interrupted". Each status (if applied) has a format: {"name": "Status Name", "emoji": "💀", "duration": X}.\n';
    s += 'Scale combat difficulty appropriately: Powerful entities (gods, dragons, legendary creatures) should be formidable challenges requiring multiple rounds and strategic play. Weaker foes (common animals, basic enemies, minions) should be resolved more quickly, typically 2-4 rounds. Match HP damage and combat pacing to the narrative weight of the encounter. A wolf should not take 20 rounds to defeat, nor should a deity fall in one hit.\n';
    if (isHmsChat(chatId, null, chat)) s += 'This story runs on its own engine rules: power gaps are physics, there is no plot armor, and consequences stand.\n';
    s += 'Keep it unpredictable within reason: enemies adapt, press advantages, retreat, feint, call for help or change plans when the fight turns, as their nature would.\n';
    s += narrationLine(ns, 'narrative');
    if (settings.customCombatNarrativePrompt) {
        s += settings.customCombatNarrativePrompt.replace(/{userName}/g, userName) + '\n';
    } else {
        s += `Build novel prose. Break patterns from your previous responses by varying sentence structures, rhythms, formats, and openings. Track whether a sentence shape, cadence, sensory detail, or a descriptor appeared recently, and replace it with a different one or skip it entirely. If you mentioned a physical feature, mannerism, or expression once, move on. Don't fixate on the same traits every turn. Well-placed humor, unconventional similes, and subverted turns of phrase are encouraged. Avoid GPTisms, purple prose, and anaphoras, especially the negatives with "no/not/wasn't/didn't." Refrain from describing actions or emotions via negation; focus on what does happen, not what doesn't. Absolutely no asterisks, ellipses, or em-dashes. Explicit content is allowed, no plot armor. Do not play for ${userName}. Keep your response length under 150 words. Never end on handover cues; finish naturally.\n`;
        s += 'CRITICAL: Do not repeat, echo, parrot, or restate distinctive words, phrases, and dialogues from the user\'s last message. If reacting to speech, show interpretation or response, not repetition.\n';
        s += 'EXAMPLE: "Are you a gooner?" User asks.\nBAD: "Gooner?"\nGOOD: A flat look. "What type of question is that?"';
    }
    msgs.push({ role: 'user', content: s });
    return msgs;
}

async function buildCombatSummaryPrompt(chatId, enc, result, committed, locks, hmsHud = null) {
    const userName = await getUserName(chatId);
    const ns = narrStyle('summaryNarrative');
    let sys = 'You are summarizing a combat encounter that just concluded.\n\n';
    sys += `Here is some information for you about the setting:\n<setting>\n${await encounterSetting(chatId)}\n</setting>\n\n`;
    // The aftermath is posted as a real turn of the story — the one side call whose output the
    // reader sees verbatim — so here the engine renders in full: HUD, wall, then prose.
    const sumEngine = hmsHud ? await hmsEngineBlock(chatId, { renders: true }) : '';
    sys += sumEngine;
    const sumScene = loreSceneTextFromEncounter(enc, enc?.startMessage, hmsHud);
    if (loreCfg().inCombat) sys += await buildLoreBlock(chatId, { sceneText: sumScene, where: 'fight aftermath' });
    if (memCfg().inCombat) sys += await buildMemoryBlock(chatId, { queryText: sumScene, where: 'fight aftermath' });
    const ci = sumEngine ? '' : await encounterCharactersInfo(chatId);
    if (ci) sys += `Here is the information available to you about the characters:\n<characters>\n${ci}</characters>\n\n`;
    sys += `Here are details about ${userName}:\n<persona>\n${(await personaText(chatId)) || 'No persona information available.'}\n</persona>\n\n`;
    if (enc.startMessage) sys += `Here is the last message before combat started:\n<trigger>\n${enc.startMessage}\n</trigger>\n\n`;
    const msgs = [{ role: 'system', content: sys }];

    // 'escaped' is the engine's word for "every enemy is gone, none down"; the fight prompts use 'fled' for the PARTY getting away, so say it in words.
    let s = `Combat has ended with result: ${result === 'escaped' ? 'the enemies fled and got away' : result}\n\nFull Combat Log:\n`;
    enc.log.forEach((e, i) => { s += `\nRound ${i + 1}:\n${e.action}\n${e.result}\n`; });
    if (hmsHud) {
        s += '\n\nThis aftermath is posted to the chat as a normal turn of the story, so follow the story\'s own reply format exactly. Render the WORLD STATE HUD first: carry forward the previous HUD below and update only what the fight changed (HP/MP, injuries, conditions, deaths, time, location). Then the *** rule, then the aftermath prose.\n\n';
        s += `Previous WORLD STATE:\n${hudToBlock(hmsHud)}\n\n`;
    } else {
        s += '\n\nProvide a narrative summary of the entire fight in a way that fits the style from the chat history. Start with [FIGHT CONCLUDED] on the first line, then provide the description.\n\n';
    }
    s += narrationLine(ns, 'summary');
    s += 'Dialogue Guidelines:\n- Include ALL dialogue lines spoken by enemies and NPC party members during the encounter in direct quotes.\n';
    s += `- Never quote ${userName} directly. Express their actions and dialogue using ONLY indirect speech (e.g., "${userName} swung their sword" or "${userName} asked for help").\n\n`;
    s += 'Build novel prose. Break patterns from your previous responses by varying sentence structures, rhythms, formats, and openings. If you last started with a narration, begin this one with dialogue; if with an action, switch to an internal thought. Track whether a sentence shape, cadence, sensory detail, or a descriptor appeared recently, and replace it with a different one or skip it entirely. If you mentioned a physical feature, mannerism, or expression once, move on. Don\'t fixate on the same traits every turn. Well-placed humor, unconventional similes, and subverted turns of phrase are encouraged. Avoid GPTisms, purple prose, and anaphoras, especially the negatives with "no/not/wasn\'t/didn\'t." Refrain from describing actions or emotions via negation; focus on what does happen, not what doesn\'t. Minimize asterisks, ellipses, and em-dashes. Explicit content is allowed. Never end on handover cues; finish naturally.\n\n';

    if (hmsHud) {
        const cst = await getChatState(chatId);
        if (companionWanted(cst) && genMode(chatId) === 'together') s += '\n' + buildCompanionInstruction(committed, await getUserName(chatId), locks, cst, await chatApi.getMessages(chatId));
    } else if (genMode(chatId) === 'together' && enabledTrackerKeys().length) {
        s += '\n--- TRACKER UPDATE ---\n\n';
        s += `After the [FIGHT CONCLUDED] summary, update the RPG trackers to reflect ${userName}'s state AFTER the combat encounter. Account for any injuries sustained, resources used, emotional state changes, or other consequences of the battle.\n\n`;
        const prev = {};
        if (settings.showUserStats && committed.userStats) prev.userStats = committed.userStats;
        if (settings.showInfoBox && committed.infoBox) prev.infoBox = committed.infoBox;
        if (isPresentCharactersEnabled() && committed.characters) prev.characters = committed.characters;
        if (Object.keys(prev).length) s += `Pre-combat tracker state:\n<previous>\n${JSON.stringify(applyLocksForPrompt(prev, locks), null, 2)}\n</previous>\n\n`;
        const young = relKnow(await chatApi.getMessages(chatId), await getChatState(chatId)).you();
        s += generateTrackerInstructions(userName, false, false, locks, false, young, chatId).replace('At the start of every reply, you must attach', 'After the summary, attach');
    }
    msgs.push({ role: 'user', content: s });
    return msgs;
}

function parseEncounterJSON(text) {
    if (!text) return null;
    const cleaned = String(text).replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```(?:json|markdown)?\s*/gi, '').replace(/`/g, '');
    const a = cleaned.indexOf('{');
    const b = cleaned.lastIndexOf('}');
    if (a < 0 || b <= a) return null;
    const parsed = repairJSON(cleaned.slice(a, b + 1));
    return isPlainObject(parsed) ? parsed : null;
}

// ───────────────────────────── Combat v2 ─────────────────────────────
// Categorised actions (physical, magical, abilities & skills), orders for party
// members, Check, Guard and Flee, hidden enemy intentions, persistent intel, and
// resolution that follows the story's engine unless told otherwise. The extension
// supplies what a model cannot: true randomness, and bookkeeping across rounds.

const COMBAT_CATS = ['physical', 'magical', 'abilities'];
const COMBAT_THREATS = ['trivial', 'weaker', 'even', 'stronger', 'overwhelming'];
const RESOLUTION_TEXT = {
    engine: 'Resolve every action by this story\'s own engine rules: its level, tier or rank gaps, its dice if it has them, and its special powers exactly as their own rules state. Power gaps are physics; there is no plot armor.',
    power: 'Resolve every action by power scaling. Weigh each side\'s power level, tier or rank and their demonstrated feats: a large gap decides the exchange outright, and a close match comes down to tactics, terrain and any dice below. Hax (instant death, time stop, soul or reality manipulation, resurrection) bypasses raw power only as far as its own written rules allow, and a counter answers hax; resistances and immunities stand. There is no plot armor.',
    fiction: 'Resolve every action by the fiction alone: what these combatants could plausibly do to each other given who they are, where they stand and what they know. Power gaps are physics; there is no plot armor.'
};

/** The resolution style the settings name, or the engine's own when it names none. */
function encResolutionStyle(es) {
    return RESOLUTION_TEXT[es.style] ? es.style : 'engine';
}

/** Sides of the fate/combat die, kept to 2..100. */
function encDiceSides(es) {
    return Math.max(2, Math.min(100, Number(es.combatDiceSides) || 20));
}

function encCfg(forSystem = null) {
    const es = settings.encounterSettings || {};
    const system = forSystem === 'dnd' || forSystem === 'narrative' ? forSystem : (es.system === 'narrative' ? 'narrative' : 'dnd');
    return {
        system,
        resolution: encResolutionStyle(es),
        rollAll: system === 'narrative' && !!es.fateDice,
        sides: encDiceSides(es),
        refuse: es.companionsMayRefuse !== false,
        think: !!es.combatThinking
    };
}

function rollDie(sides) {
    return Math.floor(Math.random() * sides) + 1;
}

function rollBand(value, sides) {
    if (value === 1) return 'critical failure';
    if (value === sides) return 'critical success';
    if (value <= sides * 0.35) return 'failure';
    if (value <= sides * 0.65) return 'partial success';
    return 'success';
}

/** One true-random roll per combatant who can act this round; the player's may carry advantage. */
function combatRolls(cs, playerName, advantage, cfg) {
    const rolls = [];
    const sides = cfg.sides;
    const up = (list, enemy) => {
        for (const c of list || []) {
            if (!c || Number(c.hp) <= 0) continue;
            if (!enemy && c.isPlayer) continue;
            rolls.push({ who: c.name, value: rollDie(sides), enemy });
        }
    };
    const a = rollDie(sides);
    const b = advantage ? rollDie(sides) : null;
    const player = { who: playerName, value: b === null ? a : Math.max(a, b), kept: b === null ? null : [a, b], player: true };
    player.band = rollBand(player.value, sides);
    up(cs.party, false);
    up(cs.enemies, true);
    return { sides, player, others: rolls };
}

function describeRolls(r) {
    let s = `DICE FOR THIS ROUND (true random d${r.sides} rolls; use each for that combatant's action, do not reroll or ignore them):\n`;
    s += `- ${r.player.who}: ${r.player.value}${r.player.kept ? ` (advantage: rolled ${r.player.kept.join(' and ')}, kept the higher)` : ''} — ${r.player.band}\n`;
    for (const o of r.others) s += `- ${o.who}: ${o.value}\n`;
    return s;
}

/** The player's options straight from the HUD: weapons, spells and magic, abilities and skills. */
function hmsCombatOptions(hud) {
    if (!hud) return null;
    const sys = hmsReadSystems(hud);
    const out = { physical: [], magical: [], abilities: [] };
    const push = (list, name) => { const n = String(name || '').trim(); if (n && !list.includes(n)) list.push(n); };
    // Where a HUD prints both Abilities and Skills, Abilities are the passives (YGGDRASIL:
    // "Abilities: [Passives] | Skills: [Actives]") and only Skills are things you do.
    const hasSkills = sys.abilities.some(g => /^skills?$/i.test(g.category));
    for (const g of sys.abilities) {
        if (/^magic$|tradition|spell/i.test(g.category)) {
            for (const it of g.items) {
                // Gate, Pool, reserves and slots measure magic; they are not things to cast.
                if (it.label && /gate|pool|reserve|slot|rank/i.test(it.label)) continue;
                const status = /^(active|dormant|limited|locked|none|ready|suspended)$/i.test(it.name);
                push(out.magical, status ? it.label : (it.label && !/^(system|magic|tradition)$/i.test(it.label) ? `${it.label}: ${it.name}` : it.name));
            }
            continue;
        }
        // Standing facts rather than actions: who you are, what you own, who you are bound to, what you are.
        if (/class|role|title|asset|world item|craft|passive|contract|trait/i.test(g.category)) continue;
        if (hasSkills && /^abilities$/i.test(g.category)) continue;
        for (const it of g.items) push(out.abilities, it.name);
    }
    for (const l of hud.lines) {
        if (l.block === 'fence') continue;
        const eq = l.text.match(/^\s*equipment\s*:\s*(.+)$/i);
        if (eq) push(out.physical, eq[1].split(/\s+\|\s+/)[0].split(/\s+[—–]\s+/)[0]);
        const wp = l.text.match(/^\s*weapon\s*:\s*([^|]+)/i);
        if (wp) push(out.physical, wp[1].split(/\s+[—–]\s+/)[0]);
    }
    return (out.physical.length || out.magical.length || out.abilities.length) ? out : null;
}

function normOption(o) {
    if (typeof o === 'string') return { name: o.trim(), type: 'single-target' };
    if (!isPlainObject(o) || !o.name) return null;
    const type = String(o.type || 'single-target').toLowerCase();
    return {
        name: String(o.name).trim().slice(0, 80),
        type: ['single-target', 'aoe', 'both', 'self', 'ally'].includes(type) ? type : 'single-target',
        cost: o.cost ? String(o.cost).slice(0, 40) : null,
        note: o.note ? String(o.note).slice(0, 120) : null
    };
}

/** Normalises a combatant's action lists; a legacy flat "attacks" list becomes physical. */
function normCombatant(c) {
    if (!isPlainObject(c)) return c;
    const out = { ...c };
    for (const k of COMBAT_CATS) if (Array.isArray(c[k])) out[k] = c[k].map(normOption).filter(Boolean);
    if (!COMBAT_CATS.some(k => Array.isArray(out[k]) && out[k].length) && Array.isArray(c.attacks)) out.physical = c.attacks.map(normOption).filter(Boolean);
    if (out.threat) { const t = String(out.threat).toLowerCase().trim(); out.threat = COMBAT_THREATS.includes(t) ? t : null; }
    if (out.power) out.power = String(out.power).slice(0, 80);
    return out;
}

/**
 * Fighters of one name are one fighter to every lookup (initiative, targets, effects, plans, reports), so each
 * gets its own: two "Goblin" become "Goblin 1" and "Goblin 2" (H2B-17, H2B-29). `lists` hold the raw fighter
 * objects and are renamed in place; `keep(c)` marks one that keeps its name (the player); `taken` are names
 * already in use elsewhere, which a new name never reuses.
 */
function encDistinctNames(lists, { keep = () => false, taken = [] } = {}) {
    const groups = new Map();
    for (const c of lists.flat()) {
        if (!isPlainObject(c) || !String(c.name || '').trim()) continue;
        const k = lockKey(c.name);
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(c);
    }
    const used = new Set([...groups.keys(), ...taken.map(lockKey)]);
    for (const g of groups.values()) {
        if (g.length < 2) continue;
        const held = g.find(keep);
        let n = 0;
        for (const c of g) {
            if (c === held) continue;
            const base = String(c.name).trim();
            let next;
            do { n++; next = `${base} ${n}`; } while (used.has(lockKey(next)));
            used.add(lockKey(next));
            c.name = next;
        }
    }
}

function optionList(c) {
    const parts = [];
    for (const k of COMBAT_CATS) {
        const list = Array.isArray(c[k]) ? c[k] : [];
        if (list.length) parts.push(`${encCatLabel(k)}: ${list.map(o => o.name + (o.cost ? ` (${o.cost})` : '')).join(', ')}`);
    }
    return parts.join(' | ');
}

/** Party-tracker context for a fight: who travels with the player, and how they are doing. */
function combatPartyContext(st, chat) {
    const roster = partyRoster(st);
    if (!roster.length) return '';
    const last = partyLastReadings(chat, roster);
    const lines = roster.map(m => {
        const r = last.get(m.key);
        if (!r) return `- ${m.name}`;
        const bits = [];
        for (const id of ['fatigue', 'pain', 'hunger', 'stress', 'irritation', 'trust', 'affection']) if (r[id] !== null && r[id] !== undefined && r[id] > 0) bits.push(`${id} ${PARTY_LEVELS[r[id]]}`);
        if (r.band) bits.push(r.band);
        if (r.register) bits.push(`register ${r.register}`);
        return `- ${m.name}${bits.length ? ': ' + bits.join(', ') : ''}`;
    });
    return `Party members travelling with the protagonist, with their last known state (a tired or hurt companion fights accordingly):\n${lines.join('\n')}\n`;
}

/** Merges new intel into what the player already knows about each enemy. */
function mergeIntel(known, incoming) {
    const out = isPlainObject(known) ? { ...known } : {};
    for (const it of Array.isArray(incoming) ? incoming : []) {
        if (!isPlainObject(it) || !it.target) continue;
        const k = lockKey(it.target);
        const list = Array.isArray(out[k]) ? out[k].slice() : [];
        for (const f of Array.isArray(it.facts) ? it.facts : []) {
            if (!isPlainObject(f) || !f.text) continue;
            const kind = ['intent', 'weakness', 'resist', 'power', 'tell', 'feat', 'hax', 'counter', 'note'].includes(f.kind) ? f.kind : 'note';
            const text = String(f.text).slice(0, 160);
            // A fresh reading of intent or power replaces the old one; other facts accumulate.
            const i = (kind === 'intent' || kind === 'power') ? list.findIndex(x => x.kind === kind) : list.findIndex(x => x.text.toLowerCase() === text.toLowerCase());
            if (i >= 0) list[i] = { kind, text }; else list.push({ kind, text });
        }
        out[k] = list.slice(-8);
    }
    return out;
}

// ───────────────────────────── D&D combat ─────────────────────────────
// The extension runs the rules: initiative, attack rolls against AC, damage dice,
// critical hits, saving throws, spell slots, death saves, dodging and fleeing. HP is
// applied here. The model is called once a round to narrate the final numbers and to
// plan what every non-player combatant does next round.

const DND_ABILS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

function dndNum(v, d = 0) {
    if (typeof v === 'number' && Number.isFinite(v)) return Math.round(v);
    const m = String(v ?? '').match(/[+-]?\d+/);
    return m ? Number(m[0]) : d;
}

/**
 * Reads a damage or healing expression term by term: "2d6+1d4", "1d8+1d6+2", "2d6 slashing +3",
 * "(1d8)+3", "1+3". Every die counts. A bare number counts only when a + or - joins it to a die
 * (or it leads a text with no die at all: "7", "1+3", "7 (1d8+3)" is a flat 7). Words and notes in
 * brackets ("(avg 7)", "(DC 13)", "per hit, 2 hits") are not part of the roll.
 * Returns { terms: [{ sign, n, s }], mod } or null when nothing in it is a number.
 */
function parseDice(expr) {
    let t = String(expr || '');
    t = t.replace(/^(\s*[+-]?\d+)\s*(?:\([^()]*\)\s*)+/, '$1 ');                                   // "7 (1d8+3)": the note after a flat figure is its average
    t = t.replace(/\([^()]*\)/g, (g) => /[A-Za-z]{2,}/.test(g) && !/\d*d\d+/i.test(g) ? ' ' : g);     // "(avg 7)", "(DC 13)"
    const re = /([+-]?)\s*(?<![A-Za-z\d])(\d*)d(\d+)|([+-]?)\s*(?<![A-Za-z])(\d+)/gi;
    const terms = [];
    let mod = 0, dieSeen = false, prevEnd = 0, m;
    while ((m = re.exec(t))) {
        const gap = t.slice(prevEnd, m.index);
        prevEnd = re.lastIndex;
        if (m[3] !== undefined) {
            dieSeen = true;
            const n = Math.min(40, Number(m[2] || 1)), s = Math.max(1, Number(m[3]));
            if (n > 0) terms.push({ sign: m[1] === '-' ? -1 : 1, n, s });
        } else {
            const joinedBefore = m[4] && dieSeen && !/[,;(]/.test(gap);
            const joinedAfter = /^\s*[+-]\s*\d*d\d/i.test(t.slice(re.lastIndex));
            if (joinedBefore || joinedAfter) mod += (m[4] === '-' ? -1 : 1) * Number(m[5]);
        }
    }
    if (dieSeen) return { terms, mod };
    const lead = t.match(/^\s*[+-]?\s*\d+(?:\s*[+-]\s*\d+)*/);
    if (!lead) return null;
    const sum = (lead[0].replace(/\s+/g, '').match(/[+-]?\d+/g) || []).reduce((a, x) => a + Number(x), 0);
    return { terms: [], mod: sum };
}

function rollExpr(expr, crit = false) {
    const d = parseDice(expr);
    if (!d) return { total: 0, text: '0' };
    let sum = 0, expText = '', rollText = '';
    for (const term of d.terms) {
        const n = crit ? term.n * 2 : term.n;
        const rolls = [];
        for (let i = 0; i < n; i++) rolls.push(rollDie(term.s));
        sum += term.sign * rolls.reduce((a, b) => a + b, 0);
        expText += `${expText ? (term.sign < 0 ? '-' : '+') : (term.sign < 0 ? '-' : '')}${n}d${term.s}`;
        rollText += `${rollText ? (term.sign < 0 ? '-' : '+') : (term.sign < 0 ? '-' : '')}${rolls.join(term.sign < 0 ? '-' : '+')}`;
    }
    const total = Math.max(0, sum + d.mod);
    const mod = d.mod ? (d.mod > 0 ? `+${d.mod}` : `${d.mod}`) : '';
    return { total, text: expText ? `${expText}${mod} (${rollText}${mod}) = ${total}` : `${total}` };
}

function d20(adv, dis) {
    const a = rollDie(20);
    if (!!adv === !!dis) return { nat: a, text: `${a}` };
    const b = rollDie(20);
    const nat = adv ? Math.max(a, b) : Math.min(a, b);
    return { nat, text: `${adv ? 'adv' : 'dis'} ${a}/${b} \u2192 ${nat}` };
}

function dndCfg() {
    const d = (settings.encounterSettings && settings.encounterSettings.dnd) || {};
    return { deathSaves: d.deathSaves !== false, crits: d.crits !== false, massive: d.massiveDamage !== false, obedience: d.obedienceRolls !== false };
}

function dndNorm(c) {
    if (!isPlainObject(c)) return c;
    const o = normCombatant(c);
    o.ac = dndNum(c.ac, 10);
    o.init = dndNum(c.init ?? c.initiative, 0);
    o.hp = dndNum(c.hp, 1);
    o.maxHp = Math.max(1, dndNum(c.maxHp, o.hp));
    o.saves = {};
    for (const a of DND_ABILS) o.saves[a] = dndNum(isPlainObject(c.saves) ? c.saves[a] : 0, 0);
    o.attacks = (Array.isArray(c.attacks) ? c.attacks : []).filter(a => isPlainObject(a) && a.name).map(a => ({ name: String(a.name).slice(0, 60), toHit: dndNum(a.toHit, 0), damage: String(a.damage || '1d4').slice(0, 30), note: a.note ? String(a.note).slice(0, 100) : null }));
    o.spells = (Array.isArray(c.spells) ? c.spells : []).filter(sp => isPlainObject(sp) && sp.name).map(sp => ({
        name: String(sp.name).slice(0, 60), level: Math.max(0, Math.min(9, dndNum(sp.level, 0))),
        attack: sp.attack === null || sp.attack === undefined || sp.attack === '' ? null : dndNum(sp.attack, 0),
        save: sp.save && DND_ABILS.includes(String(sp.save).toLowerCase().slice(0, 3)) ? String(sp.save).toLowerCase().slice(0, 3) : null,
        dc: sp.dc === null || sp.dc === undefined ? null : dndNum(sp.dc, 10),
        damage: sp.damage ? String(sp.damage).slice(0, 30) : null, heal: sp.heal ? String(sp.heal).slice(0, 30) : null,
        aoe: !!sp.aoe, note: sp.note ? String(sp.note).slice(0, 100) : null
    }));
    o.slots = {};
    if (isPlainObject(c.slots)) for (const [k, v] of Object.entries(c.slots)) { const cur = dndNum(Array.isArray(v) ? v[0] : v, 0), max = dndNum(Array.isArray(v) ? v[1] : v, cur); if (max > 0) o.slots[k] = [Math.min(cur, max), max]; }
    o.abilities = (Array.isArray(c.abilities) ? c.abilities : []).map(normOption).filter(Boolean);
    o.death = isPlainObject(c.death) ? { s: dndNum(c.death.s, 0), f: dndNum(c.death.f, 0) } : { s: 0, f: 0 };
    o.dead = !!c.dead; o.stable = !!c.stable; o.dodging = !!c.dodging;
    return o;
}

function dndInitiative(cs) {
    const all = [...(cs.party || []), ...(cs.enemies || [])].filter(Boolean);
    return all.map(c => { const r = rollDie(20); return { name: c.name, roll: r, total: r + (c.init || 0), init: c.init || 0 }; })
        .sort((a, b) => (b.total - a.total) || (b.init - a.init));
}

/** Resolves one round mechanically, in initiative order. Returns the log and how it ended. */
function dndRound(enc, act, userName, st, chat) {
    const cs = enc.combatStats;
    const cfg = dndCfg();
    const log = [];
    const party = cs.party, enemies = cs.enemies;
    const key = (n) => lockKey(n);
    const find = (n) => [...party, ...enemies].find(c => c && key(c.name) === key(n || ''));
    const isParty = (c) => party.includes(c);
    const foes = (c) => (isParty(c) ? enemies : party).filter(x => x && x.hp > 0 && !x.dead);
    const pc = (c) => isParty(c) && cfg.deathSaves;
    let fled = false, lastFoeGone = null;   // lastFoeGone: how the most recent enemy left the field, 'down' or 'fled'

    // Three death-save failures: on Story difficulty the fighter is beaten but alive, otherwise dead.
    const thirdFailure = (t) => {
        if (difficulty() === 'story') { t.stable = true; log.push(`  ${t.name} is beaten but alive — out of the fight.`); }
        else { t.dead = true; log.push(`  ${t.name} dies.`); }
    };

    const damage = (t, amount, crit, src) => {
        if (t.dead) return;
        if (t.hp > 0) {
            t.hp -= amount;
            if (t.hp <= 0) {
                const over = -t.hp;
                t.hp = 0;
                if (!isParty(t)) lastFoeGone = 'down';
                if (!pc(t)) { log.push(`  ${t.name} falls.`); return; }
                t.death = { s: 0, f: 0 }; t.stable = false;
                if (cfg.massive && over >= (difficulty() === 'hardcore' ? Math.ceil(t.maxHp / 2) : t.maxHp)) { t.dead = true; log.push(`  ${t.name} is killed outright (${over} damage past 0 \u2265 ${t.maxHp} max HP).`); }
                else log.push(`  ${t.name} drops to 0 HP and is dying.`);
            }
        } else if (pc(t)) {
            // Hit while stable: dying again with the counters cleared (5e). A fighter beaten on Story difficulty keeps their three failures.
            if (t.stable && t.death.f < 3) t.death = { s: 0, f: 0 };
            t.death.f = Math.min(3, t.death.f + (crit ? 2 : 1)); t.stable = false;
            log.push(`  ${t.name}, already down, takes ${crit ? 'a critical hit — two' : 'a'} death save failure${crit ? 's' : ''} (${t.death.f}/3).`);
            if (t.death.f >= 3) thirdFailure(t);
        }
    };
    const heal = (t, amount) => {
        if (t.dead) return;
        const was = t.hp;
        t.hp = Math.min(t.maxHp, t.hp + amount);
        if (was <= 0 && t.hp > 0) { t.death = { s: 0, f: 0 }; t.stable = false; log.push(`  ${t.name} is back on their feet.`); }
    };
    const attack = (c, w, t, adv) => {
        const r = d20(adv || t.hp <= 0, t.dodging);   // attacks against a downed creature have advantage
        const total = r.nat + w.toHit;
        const crit = r.nat === 20 && cfg.crits;
        const hit = r.nat === 20 || (r.nat !== 1 && total >= t.ac);
        if (!hit) { log.push(`${c.name} \u2192 ${t.name} with ${w.name}: d20 ${r.text} ${w.toHit >= 0 ? '+' : ''}${w.toHit} = ${total} vs AC ${t.ac} \u2014 ${r.nat === 1 ? 'critical miss' : 'miss'}.`); return; }
        const dmg = rollExpr(w.damage, crit);
        log.push(`${c.name} \u2192 ${t.name} with ${w.name}: d20 ${r.text} ${w.toHit >= 0 ? '+' : ''}${w.toHit} = ${total} vs AC ${t.ac} \u2014 ${crit ? 'CRITICAL HIT' : 'hit'}. Damage ${dmg.text}. ${t.name} ${Math.max(0, t.hp - dmg.total)}/${t.maxHp}.`);
        damage(t, dmg.total, crit, c);
    };
    const pickTarget = (c, name, friendly) => {
        const pool = friendly ? (isParty(c) ? party : enemies).filter(x => x && !x.dead) : foes(c);
        // A named target may be down: an enemy who means to finish someone off gets to try.
        const reach = friendly ? pool : (isParty(c) ? enemies : party).filter(x => x && !x.dead);
        const named = name ? reach.find(x => key(x.name) === key(name)) : null;
        if (named) return named;
        if (!pool.length) return null;
        if (!friendly && !isParty(c)) { const p = pool.find(x => x.isPlayer); if (p && Math.random() < 0.5) return p; }
        return pool.slice().sort((a, b) => a.hp - b.hp)[0];
    };
    const obeys = (c) => {
        if (!cfg.obedience || !encCfg().refuse) return true;
        const r = partyLastReadings(chat, partyRoster(st)).get(key(c.name));
        const irr = r && r.irritation ? r.irritation : 0;
        const rel = hmsRelationsPanel(chat, st);
        const trust = rel ? (rel.people.find(p => p.key === key(c.name)) || { bars: [] }).bars.find(b => b.id === 'trust') : null;
        // with the Minds matrix, distrust is enmity and hate over partnership and friendship toward you
        let distrust = !!(trust && trust.value < 0);
        if (!trust && simCfg().on) { try { const f = simFold(chat, st, {}); const pr = f.pairs.get(`${f.keyOf(c.name)}>${SIM_YOU}`); if (pr) distrust = (pr.ax.echthros.v + pr.ax.misos.v) > (pr.ax.pragma.v + pr.ax.philia.v); } catch { /* no minds */ } }
        const dc = 1 + irr * 3 + (distrust ? 5 : 0);
        if (dc <= 1) return true;
        const roll = rollDie(20);
        const ok = roll >= dc;
        log.push(`${c.name} weighs the order: d20 ${roll} vs DC ${dc} \u2014 ${ok ? 'goes along with it' : 'does it their own way'}.`);
        return ok;
    };
    const resolve = (c, plan) => {
        const a = String(plan.action || 'attack').toLowerCase();
        if (a === 'dodge' || a === 'guard') { c.dodging = true; log.push(`${c.name} takes the Dodge action: attacks against them have disadvantage until their next turn.`); return; }
        if (a === 'flee') {
            const r = rollDie(20) + (c.saves.dex || 0) + (isParty(c) ? DIFFICULTY[difficulty()].flee : 0);
            const best = foes(c).map(f => ({ f, v: rollDie(20) + (f.saves.dex || 0) })).sort((x, y) => y.v - x.v)[0];
            if (!best || r > best.v) {
                // An enemy or companion that breaks away leaves the fight; the player's own flight ends it.
                if (isParty(c) && c.isPlayer) fled = true;
                else if (isParty(c)) { const i = party.indexOf(c); if (i >= 0) party.splice(i, 1); }
                else { const i = enemies.indexOf(c); if (i >= 0) enemies.splice(i, 1); lastFoeGone = 'fled'; }
                log.push(`${c.name} breaks away: DEX ${r}${best ? ` beats ${best.f.name}'s ${best.v}` : ''} \u2014 escaped.`); return; }
            log.push(`${c.name} tries to break away: DEX ${r} vs ${best.f.name}'s ${best.v} \u2014 cut off. ${best.f.name} strikes as they turn.`);
            const w = best.f.attacks[0] || { name: 'a blow', toHit: 0, damage: '1d4' };
            attack(best.f, w, c, false);
            return;
        }
        if (a === 'check') {
            const t = find(plan.target);
            const what = t ? t.name : (plan.target || 'the field');
            const skill = t ? 'Insight' : 'Investigation';
            const r = rollDie(20), total = r + (c.saves[t ? 'wis' : 'int'] || 0);
            log.push(`${c.name} studies ${what}: ${skill} d20 ${r} = ${total}.`);
            enc.lastCheck = { who: c.name, target: what, total };
            return;
        }
        if (a === 'help') {
            const t = pickTarget(c, plan.target, true);
            if (t && t.hp <= 0 && !t.dead) {
                const r = rollDie(20), total = r + (c.saves.wis || 0);
                if (total >= 10) { t.stable = true; log.push(`${c.name} stabilises ${t.name}: Medicine ${total} vs DC 10 \u2014 stable.`); }
                else log.push(`${c.name} tries to stabilise ${t.name}: Medicine ${total} vs DC 10 \u2014 fails.`);
            } else log.push(`${c.name} helps where they can.`);
            return;
        }
        if (a === 'spell' || a === 'cast' || a === 'magical') {
            const sp = c.spells.find(x => key(x.name) === key(plan.use || '')) || null;
            if (!sp) { log.push(`${c.name} attempts ${plan.use || 'a spell'} (${plan.text || 'resolved by the story'}): d20 ${rollDie(20)}.`); return; }
            if (sp.level > 0) {
                const sl = c.slots[String(sp.level)];
                if (!sl || sl[0] <= 0) { log.push(`${c.name} reaches for ${sp.name} but has no level ${sp.level} slots left.`); return; }
                sl[0] -= 1;
            }
            const targets = sp.aoe ? (sp.heal ? (isParty(c) ? party : enemies).filter(x => x && !x.dead) : foes(c)) : [pickTarget(c, plan.target, !!sp.heal)].filter(Boolean);
            log.push(`${c.name} casts ${sp.name}${sp.level ? ` (level ${sp.level})` : ''}${sp.aoe ? ' on everyone in reach' : ''}.`);
            for (const t of targets) {
                if (sp.heal) { const h = rollExpr(sp.heal); log.push(`  ${t.name} heals ${h.text}.`); heal(t, h.total); continue; }
                if (sp.attack !== null) { attack(c, { name: sp.name, toHit: sp.attack, damage: sp.damage || '1d6' }, t, false); continue; }
                if (sp.save && sp.dc !== null) {
                    const r = rollDie(20), total = r + (t.saves[sp.save] || 0), saved = total >= sp.dc;
                    const d = sp.damage ? rollExpr(sp.damage) : null;
                    const amt = d ? (saved ? Math.floor(d.total / 2) : d.total) : 0;
                    log.push(`  ${t.name} ${sp.save.toUpperCase()} save: d20 ${r} ${t.saves[sp.save] >= 0 ? '+' : ''}${t.saves[sp.save] || 0} = ${total} vs DC ${sp.dc} \u2014 ${saved ? 'saved' : 'failed'}.${d ? ` Damage ${d.text}${saved ? `, halved to ${amt}` : ''}.` : ''}`);
                    if (amt) damage(t, amt, false, c);
                    continue;
                }
                log.push(`  ${t.name} is affected; the story decides how.`);
            }
            return;
        }
        if (a === 'attack' || a === 'physical') {
            const t = pickTarget(c, plan.target, false);
            if (!t) return;
            const w = c.attacks.find(x => key(x.name) === key(plan.use || '')) || c.attacks[0] || { name: 'an unarmed strike', toHit: c.saves.str || 0, damage: `1+${Math.max(0, c.saves.str || 0)}` };
            attack(c, w, t, !!plan.exploit);
            return;
        }
        // Abilities, items and anything else: the dice are rolled here, the story rules on them.
        const r = rollDie(20);
        log.push(`${c.name}: ${plan.text || plan.use || a} \u2014 d20 ${r} (the story adds the right modifier and rules on it).`);
        enc.lastOpen = enc.lastOpen || [];
        enc.lastOpen.push({ who: c.name, what: plan.text || plan.use || a, roll: r });
    };

    enc.lastCheck = null;
    enc.lastOpen = [];
    for (const slot of enc.initiative || []) {
        if (fled) break;
        const c = find(slot.name);
        if (!c || c.dead) continue;
        c.dodging = false;
        if (c.hp <= 0) {
            if (!pc(c) || c.stable) continue;
            const r = rollDie(20);
            if (r === 20) { c.hp = 1; c.death = { s: 0, f: 0 }; log.push(`${c.name} death save: natural 20 \u2014 back up with 1 HP!`); }
            else if (r === 1) { c.death.f = Math.min(3, c.death.f + 2); log.push(`${c.name} death save: natural 1 \u2014 two failures (${c.death.f}/3).`); }
            else if (r >= 10) { c.death.s += 1; log.push(`${c.name} death save: ${r} \u2014 success (${c.death.s}/3).`); }
            else { c.death.f += 1; log.push(`${c.name} death save: ${r} \u2014 failure (${c.death.f}/3).`); }
            if (c.death.s >= 3) { c.stable = true; log.push(`  ${c.name} is stable.`); }
            if (c.death.f >= 3) thirdFailure(c);
            continue;
        }
        let plan;
        if (c.isPlayer) plan = act;
        else {
            const order = (act.orders || []).find(o => key(o.member) === key(c.name));
            plan = order && isPlainObject(order.plan) && obeys(c) ? { ...order.plan, text: order.text } : (enc.plans && enc.plans[key(c.name)]) || { action: 'attack' };
        }
        resolve(c, plan || { action: 'attack' });
    }
    enc.round = (enc.round || 1) + 1;
    return { log, end: dndOutcome(cs, fled, lastFoeGone) };
}

/**
 * How a D&D fight stands: 'fled' (the player got away), 'escaped' (the last enemy ran), 'victory', 'defeat', or null
 * while it goes on. A dying party member is still in it: they roll saves, can be finished off, spared, or come back
 * on a natural 20. It is over only when everyone is dead or unconscious and stable. Used after a round's dice and
 * again after the game master's own HP effects (H2B-18).
 */
function dndOutcome(cs, fled = false, lastFoeGone = null) {
    const saves = dndCfg().deathSaves;
    const partyUp = (cs.party || []).some(c => c && !c.dead && (c.hp > 0 || (saves && !c.stable)));
    const enemiesUp = (cs.enemies || []).some(c => c && c.hp > 0 && !c.dead);
    return fled ? 'fled' : !enemiesUp ? (lastFoeGone === 'fled' ? 'escaped' : 'victory') : !partyUp ? 'defeat' : null;
}

function dndStateLines(cs) {
    const line = (c) => `- ${c.name}${c.isPlayer ? ' (Player)' : ''}: ${c.dead ? 'DEAD' : c.hp <= 0 ? (c.stable ? '0 HP, stable' : `0 HP, dying (saves ${c.death.s}✓ ${c.death.f}✗)`) : `${c.hp}/${c.maxHp} HP`}, AC ${c.ac}${statusList(c.statuses) ? `, ${statusList(c.statuses)}` : ''}`;
    return `Party:\n${(cs.party || []).map(line).join('\n')}\nEnemies:\n${(cs.enemies || []).map(line).join('\n')}`;
}

function mergeCombatants(prevList, nextList) {
    if (!Array.isArray(nextList)) return prevList || [];
    const next = nextList.filter(x => isPlainObject(x) && x.name);
    // Someone a turn does not mention has not changed: they stay exactly as they were. Being
    // left out of one reply is common and must never remove a fighter; HP 0 is what downs one.
    const out = (prevList || []).filter(Boolean).map(old => {
        const raw = next.find(n => lockKey(n.name) === lockKey(old.name));
        if (!raw) return old;
        const merged = { ...old, ...normCombatant(raw) };
        // A turn that does not restate a combatant's options leaves them as they were.
        for (const k of COMBAT_CATS) if (!Array.isArray(raw[k])) merged[k] = old[k];
        return merged;
    });
    // Newcomers — reinforcements, a summon, an ally who arrives — join at the end. Two of one name each get their own (H2B-29).
    const fresh = next.filter(raw => !out.some(o => lockKey(o.name) === lockKey(raw.name))).map(raw => ({ ...raw }));
    encDistinctNames([fresh], { taken: out.map(o => o.name) });
    for (const raw of fresh) out.push(normCombatant(raw));
    return out;
}

async function encounterQuiet(messages, think = null, chatId = null) {
    if (chatId === SANDBOX_ID && sandbox && sandbox.mode !== 'live') return sandboxFightReply(messages);
    const request = { messages, ...userOpt() };
    const wantThink = think === null ? settings.trackerThinking : think;
    if (!wantThink) request.reasoning = { source: 'off' };
    const timeoutMs = encTimeoutSec() * 1000;
    const res = await quietCall(request, timeoutMs, chatId && chatId !== SANDBOX_ID ? chatId : null);
    return String(res?.content || '');
}

/**
 * What the fight window may see. Enemy plans stay with the game master: the window gets
 * each enemy's telegraph, and their intent only once a Check has revealed it as intel.
 * The round's other dice stay hidden until the round resolves.
 */
function encounterForWindow(enc) {
    if (!enc) return enc;
    const out = { ...enc, pendingRolls: null, pendingKey: null, plans: null };
    const intents = isPlainObject(enc.intents) ? enc.intents : {};
    out.intents = Object.fromEntries(Object.entries(intents).map(([k, v]) => [k, { telegraph: v && v.telegraph ? v.telegraph : null }]));
    // An enemy's true power is theirs to hide; the window shows how they look until a Check says more.
    if (enc.combatStats) out.combatStats = { ...enc.combatStats, enemies: (enc.combatStats.enemies || []).map(e => { const { intent, power, feats, hax, counters, plan, ...rest } = e || {}; return rest; }) };
    return out;
}

/** Records each enemy's next-round intent and telegraph from a model reply. */
function encApplyIntents(enc, list) {
    for (const it of Array.isArray(list) ? list : []) {
        if (!isPlainObject(it) || !it.enemyName) continue;
        enc.intents[lockKey(it.enemyName)] = { intent: it.intent ? String(it.intent).slice(0, 200) : null, telegraph: it.telegraph ? String(it.telegraph).slice(0, 160) : null };
    }
}

/** Adds a window entry for each intel report that carries facts. */
function encPushIntelEntries(enc, list) {
    for (const it of Array.isArray(list) ? list : []) {
        if (isPlainObject(it) && it.target && Array.isArray(it.facts) && it.facts.length) enc.entries.push({ type: 'intel', text: `${it.target}: ${it.facts.map(f => f && f.text).filter(Boolean).join('; ')}` });
    }
}

/** Adds one window entry per non-empty line of the model's narrative. */
function encPushNarrative(enc, narrative) {
    for (const line of String(narrative || '').split('\n').map(l => l.trim()).filter(Boolean)) enc.entries.push({ type: 'narrative', text: line });
}

async function pushEncounter(chatId) {
    const st = await getChatState(chatId);
    const notice = encounterNotice.get(chatId) || null;
    encounterNotice.delete(chatId);
    toFrontend({ type: 'encounter', chatId, encounter: encounterForWindow(st.encounter), busy: encounterBusy.has(chatId), logsCount: st.encounterLogs.length, notice });
}

/** After a status that says why no fight can start: the fight window covers the page and waits for an answer, so it is told the reason too (T146-5). */
async function encounterRefused(chatId) {
    encounterNotice.set(chatId, chatStatus.get(chatId).text);
    await pushEncounter(chatId);
    await pushState(chatId);
}

async function runEncounterTask(chatId, task) {
    if (encounterBusy.has(chatId)) return false;
    encounterBusy.add(chatId);
    const st = await getChatState(chatId);
    if (st.encounter) st.encounter.error = null;
    await pushEncounter(chatId);
    let ok = true;
    try {
        await task(st);
    } catch (e) {
        ok = false;
        const msg = String(e?.message || e);
        const text = msg === 'TIMEOUT'
            ? `The game master took longer than ${encTimeoutSec()}s. Try again, or raise the timeout in Settings.`
            : msg.startsWith('PERMISSION_DENIED') ? 'The "generation" permission is missing. Grant it in the Extensions panel.' : friendlyError(msg);
        if (st.encounter) st.encounter.error = text;
        else toast.error(text);
        logE(`[RPG Companion HMS] Encounter step failed: ${msg}`);
    } finally {
        encounterBusy.delete(chatId);
        try { await saveChatState(chatId, st); } catch (e) { logE(`[RPG Companion HMS] Could not save encounter: ${e?.message || e}`); }
        await pushEncounter(chatId);
    }
    if (turnAwaitingRound.delete(chatId)) {
        // the reply this fight follows was swiped or deleted while the round ran: put the fight away now (L4 turnFold)
        fightRefold(chatId, await getChatState(chatId));
        await ledgerSync(chatId, 'hand');
    }
    return ok;
}

async function encounterStart(chatId, narrative, framing = '', system = null) {
    framing = String(framing || '').trim().slice(0, 500);
    // Turn-based means the D&D window. The narrative window is the legacy option and is only ever
    // asked for by name.
    const fightSystem = system === 'narrative' ? 'narrative' : 'dnd';
    if (isPlainObject(narrative)) {
        const es = settings.encounterSettings;
        if (isPlainObject(narrative.combatNarrative)) es.combatNarrative = { ...es.combatNarrative, ...narrative.combatNarrative };
        if (isPlainObject(narrative.summaryNarrative)) es.summaryNarrative = { ...es.summaryNarrative, ...narrative.summaryNarrative };
        await saveSettings();
    }
    const imSt = await getChatState(chatId);
    if (immActive(imSt)) {
        setStatus(chatId, 'warning', 'An immersive fight is being tracked in this chat. End it before opening the turn-based window.');
        await encounterRefused(chatId);
        return;
    }
    await runEncounterTask(chatId, async (st) => {
        const chat = await chatApi.getMessages(chatId);
        const hist = visibleHistory(chat);
        if (!hist.length) throw new Error('There is no scene to start a fight from yet.');
        st.encounter = {
            active: true, phase: 'starting', startedAt: Date.now(),
            startMessage: textOf(hist[hist.length - 1].content),
            combatStats: null, playerActions: null, log: [], entries: [],
            result: null, error: null, lastRequest: { type: 'start' }, pendingAction: null, framing, system: fightSystem
        };
        // choice 1: the fight follows the story reply it was started after (put away when that swipe is not shown, back on a flip)
        const a = ledgerAnchor(chat);
        if (a) st.encounter.anchor = { msgId: a.msgId, swipeId: a.swipeId };
        await pushEncounter(chatId);
        const text = await encounterQuiet(await buildEncounterInitPrompt(chatId, chat, framing, fightSystem), encCfg(fightSystem).think, chatId);
        const data = parseEncounterJSON(text);
        if (data && data.noCombat) {
            st.encounter = null;
            encounterNotice.set(chatId, String(data.reason || 'There is no one to fight here.').slice(0, 400));
            spindle.log.info('[RPG Companion HMS] Game master found nothing to fight');
            return;
        }
        if (!data || !Array.isArray(data.party) || !Array.isArray(data.enemies) || !data.enemies.length) {
            logW(`[RPG Companion HMS] Bad encounter setup (the answer was ${text.length} characters)`, text);
            throw new Error('The game master did not return a usable fight setup. Try again.');
        }
        const enc = st.encounter;
        encDistinctNames([data.party, data.enemies], { keep: c => c.isPlayer === true });       // H2B-17 / H2B-29: two "Goblin" are two fighters
        enc.combatStats = { party: data.party.filter(Boolean).map(normCombatant), enemies: data.enemies.filter(Boolean).map(normCombatant), environment: data.environment || '', styleNotes: isPlainObject(data.styleNotes) ? data.styleNotes : {} };
        const player = enc.combatStats.party.find(m => m.isPlayer) || enc.combatStats.party[0];
        enc.playerActions = { items: Array.isArray(player?.items) ? player.items : [] };
        for (const k of COMBAT_CATS) enc.playerActions[k] = Array.isArray(player?.[k]) ? player[k] : [];
        // The setup saw the HUD and judged what is usable in a fight (Return by Death is not an
        // attack). The HUD only fills a menu the setup left empty; it never overrides the judgment.
        if (isHmsChat(chatId, null, chat)) {
            const hudOpts = hmsCombatOptions(parseHud(textOf(latestHudMessage(chat)?.content)));
            if (hudOpts) for (const k of COMBAT_CATS) if (!enc.playerActions[k].length) {
                enc.playerActions[k] = hudOpts[k].map(name => ({ name, type: k === 'abilities' ? 'both' : 'single-target', cost: null, note: 'from your HUD' }));
            }
        }
        if (magicCfg().on) spellbookAdd(st, enc.playerActions.magical || [], 'fight');
        enc.intents = {};
        enc.intel = {};
        for (const e of enc.combatStats.enemies) if (e.intent || e.telegraph) enc.intents[lockKey(e.name)] = { intent: e.intent || null, telegraph: e.telegraph || null };
        enc.system = fightSystem;
        if (enc.system === 'dnd') {
            enc.combatStats.party = enc.combatStats.party.map(dndNorm);
            enc.combatStats.enemies = dndScaleEnemies(enc.combatStats.enemies.map(dndNorm));
            enc.initiative = dndInitiative(enc.combatStats);
            enc.round = 1;
            enc.plans = {};
            for (const c of [...data.party, ...data.enemies]) if (isPlainObject(c) && isPlainObject(c.plan) && c.name) enc.plans[lockKey(c.name)] = c.plan;
            enc.entries.push({ type: 'roll', text: 'Initiative: ' + enc.initiative.map(i => `${i.name} ${i.total}`).join(' \u2192 ') });
        }
        enc.phase = 'combat';
        enc.entries.push({ type: 'system', text: enc.combatStats.environment ? `The fight begins. ${enc.combatStats.environment}` : 'The fight begins.' });
        spindle.log.info(`[RPG Companion HMS] Encounter started: ${enc.combatStats.enemies.length} enemies`);
    });
}

/** Builds the round's action text from a structured request from the fight window. */
function combatActText(p) {
    const a = isPlainObject(p) ? p : { text: String(p || '') };
    const text = String(a.text || a.action || '').trim().slice(0, 1000);
    const kind = ['physical', 'magical', 'abilities', 'item', 'check', 'guard', 'flee', 'custom'].includes(a.kind) ? a.kind : 'custom';
    const orders = (Array.isArray(a.orders) ? a.orders : []).filter(o => isPlainObject(o) && o.member && o.text)
        .slice(0, 8).map(o => ({ member: String(o.member).slice(0, 60), text: String(o.text).slice(0, 300), plan: isPlainObject(o.plan) ? { action: String(o.plan.action || 'attack').slice(0, 20), use: o.plan.use ? String(o.plan.use).slice(0, 60) : null, target: o.plan.target ? String(o.plan.target).slice(0, 60) : null } : null }));
    return { text, kind: ['help', 'deathsave'].includes(a.kind) ? a.kind : kind, use: a.use ? String(a.use).slice(0, 60) : null, target: a.target ? String(a.target).slice(0, 60) : null, exploit: a.exploit ? String(a.exploit).slice(0, 160) : null, orders };
}

async function buildDndNarratePrompt(chatId, chat, enc, act, round) {
    const userName = await getUserName(chatId);
    const depth = encHistoryDepth();
    let sys = `You are the game master narrating a D&D-style combat. You must not play as ${userName}.\n\n<setting>\n${await encounterSetting(chatId)}\n</setting>\n\n`;
    const dndHud = isHmsChat(chatId, null, chat) ? parseHud(textOf(latestHudMessage(chat)?.content)) : null;
    const dndEngine = dndHud ? await hmsEngineBlock(chatId, { renders: false }) : '';
    sys += dndEngine;
    const dndScene = loreSceneTextFromEncounter(enc, `${act?.text || ''}\n${(round?.log || []).join('\n')}`, dndHud);
    if (loreCfg().inCombat) sys += await buildLoreBlock(chatId, { chat, sceneText: dndScene, where: 'fight round' });
    if (memCfg().inCombat) sys += await buildMemoryBlock(chatId, { queryText: dndScene, where: 'fight round' });
    const ci = dndEngine ? '' : await encounterCharactersInfo(chatId);
    if (ci) sys += `<characters>\n${ci}</characters>\n\n`;
    const msgs = [{ role: 'system', content: sys }];
    for (const m of encHistoryMessages(chat, depth)) msgs.push(m);
    const cs = enc.combatStats;
    let s = `Round ${round.n}. ${userName}'s declared action: ${act.text}\n`;
    if ((act.orders || []).length) s += `Orders: ${act.orders.map(o => `${o.member}: ${o.text}`).join('; ')}\n`;
    s += `\nTHE ROUND, ALREADY ROLLED AND RESOLVED — these numbers are final; do not change any HP, hit or miss:\n${round.log.join('\n')}\n\nState now:\n${dndStateLines(cs)}\n\n`;
    if (enc.lastCheck) s += `${enc.lastCheck.who}'s Insight total is ${enc.lastCheck.total}. Reveal in "intel" what that result earns about ${enc.lastCheck.target || 'the enemy'} against how well they hide it.\n`;
    if ((enc.lastOpen || []).length) s += `Rule on these with the d20 given (add the right modifier; report any HP change in "effects"): ${enc.lastOpen.map(o => `${o.who} — ${o.what} (d20 ${o.roll})`).join('; ')}\n`;
    const known = cs.enemies.map(e => { const k = enc.intel && enc.intel[lockKey(e.name)]; return k && k.length ? `${e.name}: ${k.map(x => x.text).join('; ')}` : null; }).filter(Boolean);
    if (known.length) s += `What ${userName} knows: ${known.join(' | ')}\n`;
    s += `\nNarrate the round in order, true to the numbers. Then plan what every living non-player combatant does NEXT round, using an attack or spell from their list by name.\n`;
    s += `Combatants and their options:\n${[...cs.party, ...cs.enemies].filter(c => c && !c.isPlayer && c.hp > 0).map(c => `- ${c.name}: attacks ${c.attacks.map(a => a.name).join(', ') || 'none'}; spells ${c.spells.map(x => x.name).join(', ') || 'none'}`).join('\n')}\n\n`;
    s += 'Return ONLY JSON:\n{\n  "narrative": "…",\n  "statuses": [{"name": "Combatant", "statuses": [{"name": "Prone", "emoji": "⬇️", "duration": 1}]}],\n  "effects": [{"name": "Combatant", "hp": 0, "reason": "only for abilities, items or custom actions ruled above"}],\n  "plans": [{"name": "Combatant", "action": "attack|spell|ability|dodge|flee", "use": "name from their list", "target": "name"}],\n  "enemyIntents": [{"enemyName": "Name", "intent": "real plan (hidden)", "telegraph": "what shows"}],\n  "intel": [{"target": "Name", "facts": [{"kind": "intent|weakness|resist|power|tell|note", "text": "…"}]}]\n}\n';
    s += 'Add "combatEnd": true with "result": "surrender" or "interrupted" only if the story ends the fight another way; hit points already decide victory and defeat.\n';
    s += DIFFICULTY[difficulty()].text + '\n';
    s += narrationLine(narrStyle('combatNarrative'), 'narrative');
    msgs.push({ role: 'user', content: s });
    return msgs;
}

async function encounterDndRound(chatId, act) {
    const key = JSON.stringify(act);
    await runEncounterTask(chatId, async (st) => {
        const enc = st.encounter;
        if (!enc || enc.phase !== 'combat') throw new Error('No fight is in progress.');
        const userName = await getUserName(chatId);
        const chat = await chatApi.getMessages(chatId);
        // A retry reuses the round already resolved; the dice never change.
        let round = enc.pendingKey === key && enc.pendingRound ? enc.pendingRound : null;
        if (!round) {
            enc.pendingSnapshot = JSON.parse(JSON.stringify(enc.combatStats));
            const plan = { action: act.kind === 'physical' ? 'attack' : act.kind === 'magical' ? 'spell' : act.kind === 'guard' ? 'dodge' : act.kind, use: act.use || null, target: act.target, text: act.text, exploit: act.exploit };
            const r = dndRound(enc, { ...plan, orders: act.orders }, userName, st, chat);
            round = { n: (enc.round || 2) - 1, log: r.log, end: r.end };
            enc.entries.push({ type: 'player', text: act.text });
            for (const o of act.orders || []) enc.entries.push({ type: 'order', text: `${o.member}: ${o.text}` });
            for (const l of r.log) enc.entries.push({ type: 'roll', text: l });
            enc.pendingKey = key; enc.pendingRound = round;
        }
        enc.lastRequest = { type: 'action' };
        enc.pendingAction = act;
        await pushEncounter(chatId);
        const text = await encounterQuiet(await buildDndNarratePrompt(chatId, chat, enc, act, round), encCfg().think, chatId);
        const result = parseEncounterJSON(text);
        if (!result) { logW(`[RPG Companion HMS] Bad D&D narration (the answer was ${text.length} characters)`, text); throw new Error('The game master returned malformed data. Try again — the dice stay as rolled.'); }
        const find = (n) => [...enc.combatStats.party, ...enc.combatStats.enemies].find(c => c && lockKey(c.name) === lockKey(n || ''));
        for (const u of Array.isArray(result.statuses) ? result.statuses : []) { const c = isPlainObject(u) && find(u.name); if (c && Array.isArray(u.statuses)) c.statuses = u.statuses.filter(isPlainObject).slice(0, 8); }
        for (const ef of Array.isArray(result.effects) ? result.effects : []) {
            const c = isPlainObject(ef) && find(ef.name);
            const d = c ? Math.max(-c.maxHp, Math.min(c.maxHp, dndNum(ef.hp, 0))) : 0;
            if (c && d && !c.dead) { const was = c.hp; c.hp = Math.max(0, Math.min(c.maxHp, c.hp + d)); enc.entries.push({ type: 'roll', text: `${c.name} ${d > 0 ? '+' : ''}${d} HP (${ef.reason ? String(ef.reason).slice(0, 80) : 'effect'}): ${was} \u2192 ${c.hp}` }); }
        }
        enc.plans = {};
        for (const pl of Array.isArray(result.plans) ? result.plans : []) if (isPlainObject(pl) && pl.name) enc.plans[lockKey(pl.name)] = { action: pl.action, use: pl.use, target: pl.target };
        encApplyIntents(enc, result.enemyIntents);
        enc.intel = mergeIntel(enc.intel, result.intel);
        encPushIntelEntries(enc, result.intel);
        encPushNarrative(enc, result.narrative);
        enc.log.push({ action: `Round ${round.n}: ${act.text}\n${round.log.join('\n')}`, result: result.narrative || 'Round resolved', roll: null });
        if (enc.entries.length > ENC_DND_ENTRIES_KEEP) enc.entries = enc.entries.slice(-ENC_DND_ENTRIES_KEEP);
        enc.pendingKey = null; enc.pendingRound = null; enc.pendingAction = null; enc.pendingSnapshot = null;
        const end = round.end || dndOutcome(enc.combatStats) || (result.combatEnd ? String(result.result || 'interrupted') : null);
        if (end) { enc.phase = 'ending'; enc.result = end; enc.lastRequest = { type: 'end' }; }
    });
    const st = await getChatState(chatId);
    if (st.encounter?.phase === 'ending' && !st.encounter.error) await encounterEnd(chatId, st.encounter.result);
}

async function encounterAction(chatId, payload) {
    const act = combatActText(payload);
    if (!act.text) return pushEncounter(chatId);
    const stNow = await getChatState(chatId);
    if (stNow.encounter && stNow.encounter.system === 'dnd') return encounterDndRound(chatId, act);
    const key = JSON.stringify(act);
    await runEncounterTask(chatId, async (st) => {
        const enc = st.encounter;
        if (!enc || enc.phase !== 'combat') throw new Error('No fight is in progress.');
        const cfgE = encCfg(enc.system);
        const userName = await getUserName(chatId);
        const retry = enc.pendingKey === key;
        // A retried round keeps its dice: "Try again" is for a malformed reply, never a reroll.
        const rolls = retry ? enc.pendingRolls || null : (cfgE.rollAll ? combatRolls(enc.combatStats || {}, userName, !!act.exploit, cfgE) : null);
        if (!retry) {
            enc.entries.push({ type: 'player', text: act.text });
            for (const o of act.orders) enc.entries.push({ type: 'order', text: `${o.member}: ${o.text}` });
            if (rolls) enc.entries.push({ type: 'roll', text: `${rolls.player.who} ${rolls.player.value}${rolls.player.kept ? ' (advantage)' : ''} — ${rolls.player.band}${rolls.others.length ? ' · ' + rolls.others.map(r => `${r.who} ${r.value}`).join(', ') : ''}` });
        }
        enc.pendingAction = act;
        enc.pendingKey = key;
        enc.pendingRolls = rolls;
        enc.lastRequest = { type: 'action' };
        await pushEncounter(chatId);
        const chat = await chatApi.getMessages(chatId);
        const text = await encounterQuiet(await buildCombatActionPrompt(chatId, chat, enc, act, rolls), cfgE.think, chatId);
        const result = parseEncounterJSON(text);
        if (!result || !isPlainObject(result.combatStats)) {
            logW(`[RPG Companion HMS] Bad combat turn (the answer was ${text.length} characters)`, text);
            throw new Error('The game master returned malformed combat data. Try again.');
        }
        enc.pendingAction = null;
        enc.pendingKey = null;
        enc.pendingRolls = null;
        const cs = result.combatStats;
        enc.combatStats = {
            ...enc.combatStats,
            party: mergeCombatants(enc.combatStats.party, cs.party),
            enemies: mergeCombatants(enc.combatStats.enemies, cs.enemies)
        };
        if (isPlainObject(result.playerActions)) {
            const pa = enc.playerActions || {};
            const next = { items: Array.isArray(result.playerActions.items) ? result.playerActions.items : (pa.items || []) };
            for (const k of COMBAT_CATS) next[k] = Array.isArray(result.playerActions[k]) ? result.playerActions[k].map(normOption).filter(Boolean) : (pa[k] || []);
            enc.playerActions = next;
        }
        enc.intel = mergeIntel(enc.intel, result.intel);
        enc.intents = isPlainObject(enc.intents) ? enc.intents : {};
        encApplyIntents(enc, result.enemyIntents);
        let full = act.text;
        for (const o of act.orders) full += `\nOrder to ${o.member}: ${o.text}`;
        for (const a of Array.isArray(result.enemyActions) ? result.enemyActions : []) {
            if (!a) continue;
            enc.entries.push({ type: 'enemy', text: `${a.enemyName}: ${a.action}`, outcome: ENC_OUTCOMES.includes(a.outcome) ? a.outcome : null });
            full += `\n${a.enemyName}: ${a.action}`;
        }
        for (const a of Array.isArray(result.partyActions) ? result.partyActions : []) {
            if (!a) continue;
            const ob = String(a.obeyed || '').toLowerCase();
            const tag = ob === 'no' ? ' (refused)' : ob === 'partly' ? ' (partly)' : '';
            enc.entries.push({ type: 'party' + (ob === 'no' ? ' refused' : ''), text: `${a.memberName}${tag}: ${a.action}`, outcome: ENC_OUTCOMES.includes(a.outcome) ? a.outcome : null });
            full += `\n${a.memberName}${tag}: ${a.action}`;
        }
        encPushIntelEntries(enc, result.intel);
        const po = ENC_OUTCOMES.includes(result.playerOutcome) ? result.playerOutcome : null;
        if (po) { const pe = [...enc.entries].reverse().find(e => e.type === 'player'); if (pe) pe.outcome = po; }
        encPushNarrative(enc, result.narrative);
        enc.log.push({ action: full, result: result.narrative || 'Action resolved', roll: rolls ? { value: rolls.player.value, formula: `1d${rolls.sides}`, band: rolls.player.band } : null });
        if (enc.entries.length > ENC_ENTRIES_KEEP) enc.entries = enc.entries.slice(-ENC_ENTRIES_KEEP);
        if (result.combatEnd) {
            enc.phase = 'ending';
            enc.result = String(result.result || 'concluded');
            enc.lastRequest = { type: 'end' };
        }
    });
    const st = await getChatState(chatId);
    if (st.encounter?.phase === 'ending' && !st.encounter.error) await encounterEnd(chatId, st.encounter.result);
}

// The engine's result words as the player reads them: 'escaped' is the enemies running, 'fled' is the player getting away (H2S-12).
const ENC_RESULT_WORDS = { escaped: 'they got away', fled: 'you got away' };

async function encounterEnd(chatId, result) {
    let newMessageId = null;
    await runEncounterTask(chatId, async (st) => {
        const enc = st.encounter;
        if (!enc || !enc.combatStats) throw new Error('There is no fight to conclude.');
        if (!enc.log.length) {
            st.encounter = null;
            encounterNotice.set(chatId, 'No rounds were played, so nothing was posted to the chat.');
            setStatus(chatId, 'info', 'The fight ended before a round was played, so nothing was posted to the chat.');
            return;
        }
        enc.phase = 'ending';
        enc.result = String(result || enc.result || 'concluded');
        enc.lastRequest = { type: 'end' };
        await pushEncounter(chatId);
        const chat = await chatApi.getMessages(chatId);
        const { data: committed } = await collectCommitted(chatId, chat, null);
        const hmsOn = isHmsChat(chatId, null, chat);
        const prevHud = hmsOn ? previousHudFor(chat, '__end__') : null;
        const text = await encounterQuiet(await buildCombatSummaryPrompt(chatId, enc, enc.result, committed, st.locks, prevHud), encCfg().think, chatId);
        let summary = text.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/\[FIGHT CONCLUDED\]\s*/i, '').trim();
        let metadata, hmsRes = null;
        if (hmsOn) {
            const r = hmsRes = await hmsProcessContent(chatId, summary, prevHud, 'normal', committed);
            summary = r.content;
            // the living world's last word on the block, as on any reply (Q95-2)
            livingAfter(r.comp, livingCtx({ chatId, chat, st, userName: await getUserName(chatId), mode: genMode(chatId), hud: r.hud || null }));
            // the same readings a reply keeps, so the Chronicle, the plot and the phone see the aftermath too
            metadata = { [META_KEY]: { swipes: { '0': { userStats: null, infoBox: r.infoBox, characters: r.comp.characters || committed.characters || null, hudGuard: r.guard, survival: r.comp.you || null, party: r.comp.party || null, relations: r.comp.relations || null, contacts: r.comp.contacts || null, quests: r.comp.quests || null,
                plot: r.comp.plot || null, objectives: r.comp.objectives || null, moments: Array.isArray(r.comp.moments) ? r.comp.moments : null, inbox: Array.isArray(r.comp.inbox) ? r.comp.inbox : null,
                ...simStoreKeys(r.comp, {}, chat, st, '__end__'), ...livingStoreKeys(r.comp, {}) } } } };
            if (r.guard.noHud) logW('[RPG Companion HMS] Fight aftermath came back without a HUD');
        } else if (genMode(chatId) === 'together') {
            const parsed = parseResponse(summary);
            if (parsed.found) {
                enforceLocks(parsed, committed, st.locks);
                summary = stripHiddenTags(stripTrackerBlocks(stripLeakedReasoning(summary)));
                metadata = { [META_KEY]: { swipes: { '0': {
                    userStats: parsed.userStats || committed.userStats || null,
                    infoBox: parsed.infoBox || committed.infoBox || null,
                    characters: parsed.characters || committed.characters || null
                } } } };
            }
        }
        summary = stripHiddenTags(summary);
        if (!summary) throw new Error('The fight summary came back empty. Try again.');
        thoughtsCache.delete(chatId); statesDrop(chatId);
        const res = await chatApi.appendMessage(chatId, { role: 'assistant', content: summary, ...(metadata ? { metadata } : {}) });
        newMessageId = res?.id || null;
        if (hmsRes && newMessageId) await readingsAfterReply(chatId, chat, { id: newMessageId, content: summary }, hmsRes.comp.injuries || null, hmsRes.comp.hitogami || null);
        st.encounterLogs.push({ at: Date.now(), result: enc.result, log: enc.log, summary });
        if (st.encounterLogs.length > ENC_LOGS_KEEP) st.encounterLogs = st.encounterLogs.slice(-ENC_LOGS_KEEP);
        enc.phase = 'ended';
        enc.active = false;
        enc.entries.push({ type: 'system', text: 'The aftermath was posted to the chat.' });
        setStatus(chatId, 'ok', `The fight ended (${ENC_RESULT_WORDS[enc.result] || enc.result}). The aftermath was posted to the chat.`);
        spindle.log.info(`[RPG Companion HMS] Encounter ended: ${enc.result}`);
    });
    if (newMessageId && genMode(chatId) === 'separate' && settings.autoUpdate) await runSeparateUpdate(chatId, newMessageId);
    else await pushState(chatId);
}

async function encounterRetry(chatId) {
    const st = await getChatState(chatId);
    const enc = st.encounter;
    if (!enc) return pushEncounter(chatId);          // the fight is gone meanwhile: the window that waits is told so
    const req = enc.lastRequest || {};
    if (req.type === 'start' || enc.phase === 'starting') await encounterStart(chatId, null, enc.framing, enc.system);
    else if (req.type === 'action' && enc.pendingAction) await encounterAction(chatId, enc.pendingAction);   // same key → same dice
    else if (req.type === 'end' || enc.phase === 'ending') await encounterEnd(chatId, enc.result);
    else await pushEncounter(chatId);
}


// ═════════════════════════════ HMS EDITION ═════════════════════════════
// Cooperates with the HMS engine: the WORLD STATE HUD is the source of truth.
// The extension reads it, guards its lines, and never asks the model for a
// competing tracker. The only thing it adds is a small companion block (present
// characters + thoughts) placed after the prose.

// The heading line: "WORLD STATE" under any normal title. Either decorated ("### WORLD STATE [PANEL] ###", "**WORLD STATE:**",
// "[WORLD STATE]", "> ### WORLD STATE ###", an emoji or box line in front, up to ~30 characters of tag or day after it) or bare.
// No sentence punctuation after it, so a prose line that mentions the world state is not a heading. Every part is a different
// character class (no two neighbouring quantifiers can take the same character), so it cannot backtrack badly.
const HUD_HEAD_RE = /^(?:[ \t\u00a0]*[#*_\[=>~\u2500-\u257f\u2013\u2014\u2600-\u27bf\u2b00-\u2bff\ud800-\udfff][#*_\[\]=>~\u2500-\u257f\u2013\u2014\u2600-\u27bf\u2b00-\u2bff\ud800-\udfff\ufe0f\u200d\u200b \t\u00a0]{0,15}WORLD[ _-]?STATE(?:[ \t\u00a0]*[:(\[|\u00b7\u2013\u2014-][^\r\n.,;!?]{0,30})?|[ \t\u00a0]*WORLD[ _-]?STATE)[#*_\]=>~\u2500-\u257f\u2013\u2014\u2600-\u27bf\u2b00-\u2bff\ud800-\udfff\ufe0f\u200d\u200b:) \t\u00a0]*$/im;
const HUD_SEP_RE = /^[ \t]*(?:\*[ \t]*){3,}$|^[ \t]*(?:-[ \t]*){3,}$|^[ \t]*(?:_[ \t]*){3,}$/;
const LOC_MARK_RE = /^[◆◇⌖►▶•]/;
const LOC_ARROW_RE = /\s*(?:→|⟶|➜|›|»)\s*/;
const COMPANION_RE = /<rpg_companion>\s*([\s\S]*?)\s*<\/rpg_companion>/i;
const WEATHER_WORDS = 'clear, sunny, cloud, overcast, rain, drizzle, storm, thunder, snow, blizzard, mist, fog, wind, indoor';
// Not marked OOC: an OOC message is answered out of character and moves nothing, and this is a story turn.
const DEFAULT_WORLD_MOVES_PROMPT = '[RPG Companion: the world moves] This turn the player takes no new action and lets the world move for a beat. Advance one off-screen thread, agenda or scheduled event by a single step, consistent with the current arc and everything already established. Nothing surfaces before its time, the protagonist learns only what they could plausibly perceive, and nobody is pulled toward canon. This is not the protagonist avoiding or ignoring anything, and it sets no status flag of its own. It is an ordinary story turn, not an out-of-character message: write it as every turn is written.';

function hudLinesEqual(a, b) {
    return String(a || '').trim() === String(b || '').trim();
}

const HUD_ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", rarr: '\u2192', larr: '\u2190', mdash: '\u2014', ndash: '\u2013', hellip: '\u2026', middot: '\u00b7', bull: '\u2022', lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201c', rdquo: '\u201d', raquo: '\u00bb', rsaquo: '\u203a' };
/** Numeric and the common named HTML entities, in one pass (so "&amp;lt;" stays "&lt;"). */
function hudDecodeEntities(s) {
    return String(s).replace(/&(?:#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6})|([a-zA-Z]{2,8}));/g, (all, dec, hex, name) => {
        if (name) return Object.prototype.hasOwnProperty.call(HUD_ENTITIES, name) ? HUD_ENTITIES[name] : all;
        const cp = dec ? parseInt(dec, 10) : parseInt(hex, 16);
        return cp > 0 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff) ? String.fromCodePoint(cp) : all;
    });
}

/** Locates the HUD block. Returns offsets into the text plus the raw lines. */
function findHud(text) {
    if (!text) return null;
    const direct = findHudRaw(text);
    if (direct || !/<\/?(br|p|div|span|strong|b|em|i|font|h[1-6]|li|ul|pre|code)\b[^>]*>/i.test(text)) return direct;
    // Some presets and models write the reply as HTML. Read the HUD through the markup; such a HUD is
    // only read, never written back into the message (its offsets belong to the plain text).
    // A tag that ends a line also takes the file's own newline after it, so a pretty-printed page ("<br>\n", "<p>...</p>\n")
    // is not one blank line per line; "<hr>" is the wall.
    const plain = hudDecodeEntities(String(text).replace(/<hr\b[^>]*>[ \t]*\r?\n?/gi, '\n***\n').replace(/<br\s*\/?>[ \t]*\r?\n?/gi, '\n')
        .replace(/<\/(?:p|div|li|h[1-6]|pre|ul|ol)>[ \t]*\r?\n?/gi, '\n').replace(/<(?:p|div|ul|ol|li|h[1-6]|pre)\b[^>]*>[ \t]*\r?\n/gi, '')
        .replace(/<[^>]+>/g, ''));
    const f = findHudRaw(plain);
    if (f) { f.fromHtml = true; f.plainText = plain; }
    return f;
}
function findHudRaw(text) {
    if (!text) return null;
    // Mask reasoning blocks with same-length blanks: a HUD drafted inside <think> is not the state,
    // and every offset stays valid for the rewrites that use them.
    // A block that never closes (cut off by the token limit) hides everything after it.
    const src = String(text).replace(/<(think(?:ing)?|reasoning|thought)>[\s\S]*?(?:<\/\1>|$)/gi, (m) => m.replace(/[^\n]/g, ' '));
    const re = new RegExp(HUD_HEAD_RE.source, 'gim');
    const heads = [];
    let hm;
    while ((hm = re.exec(src)) !== null) { heads.push(hm); if (!hm[0].length) re.lastIndex++; }
    if (!heads.length) return null;
    const first = findHudAt(src, heads[0]);
    // An engine that catches its own violation issues "(OOC: Correction)" and renders again,
    // so one reply can carry a faulty HUD and then the corrected one. Take the corrected one —
    // but only on evidence of a correction, so a HUD-like line in prose cannot hijack the read.
    for (let i = heads.length - 1; i >= 1; i--) {
        const later = findHudAt(src, heads[i]);
        if (!later || !later.sepFound) continue;
        const between = src.slice(first ? first.bodyEnd : 0, heads[i].index);
        if (!first || !first.sepFound || /\(\s*OOC\b/i.test(between)) return later;
    }
    return first;
}

/**
 * A header written twice in a row ("### WORLD STATE ###" from the preset's opening, then the
 * model writing its own) is one header. Drops the repeats and the blank lines between them.
 */
function collapseDuplicateHudHeads(text) {
    if (!text || typeof text !== 'string') return text;
    if (!HUD_HEAD_RE.test(text)) return text;            // multiline: any line
    const head = new RegExp(HUD_HEAD_RE.source, 'i');     // one line at a time
    const lines = text.split('\n');
    const out = [];
    let lastHead = -1;                     // index in `out` of a header with nothing but blanks after it
    for (const line of lines) {
        const bare = line.replace(/\r$/, '');
        if (head.test(bare)) {
            if (lastHead >= 0) { out.length = lastHead + 1; continue; }
            out.push(line); lastHead = out.length - 1; continue;
        }
        out.push(line);
        if (bare.trim()) lastHead = -1;
    }
    return out.join('\n');
}

/** A line that could be part of a HUD: a ◆ location, a [MODULE], "Label: value", or a "|" row. A sentence is not. */
function hudLooksLikeLine(raw) {
    const t = String(raw).trim();
    if (t.length > 300) return false;
    if (LOC_MARK_RE.test(t) || /^\[[^\]]+\]/.test(t) || /\s\|\s/.test(t)) return true;
    if (/^(?:she|he|they|it|i|you|we|the|a|an|his|her|their|its|there|this|that)\b/i.test(t)) return false;   // a sentence that happens to hold a colon
    return /^(?:[^\p{L}\p{N}\s"'“‘(]+\s*)?[\p{L}\p{N}][^:\n]{0,28}:\s/u.test(t) && t.split(':')[0].trim().split(/\s+/).length <= 3 && !/[.!?…"”]$/.test(t);   // a spoken line ("Mara: Hi.") is prose, a HUD value does not end like a sentence
}

/**
 * A heading counts only when what follows looks like a HUD: the `***` wall, or a HUD-looking line (◆ location, [MODULE],
 * "Label: value", a "|" row), within the next few lines. A prose line such as "**World state:** the city sleeps" is not one.
 */
function hudHeadHasBody(src, pos) {
    let seen = 0;
    while (pos < src.length && seen < 5) {
        let nl = src.indexOf('\n', pos);
        if (nl === -1) nl = src.length;
        const raw = src.slice(pos, nl).replace(/\r$/, '');
        pos = nl + 1;
        if (!raw.trim()) continue;
        if (HUD_SEP_RE.test(raw)) return true;
        if (HUD_HEAD_RE.test(raw)) continue;                  // the same header written twice
        if (hudLooksLikeLine(raw)) return true;
        seen++;
    }
    return false;
}

/** True when some heading line in the text is followed by something HUD-like (see hudHeadHasBody). */
function textHasHudHead(text) {
    const re = new RegExp(HUD_HEAD_RE.source, 'gim');
    let hm;
    while ((hm = re.exec(text)) !== null) {
        if (!hm[0].length) { re.lastIndex++; continue; }
        let pos = hm.index + hm[0].length;
        if (text[pos] === '\r') pos++;
        if (text[pos] === '\n') pos++;
        if (hudHeadHasBody(text, pos)) return true;
    }
    return false;
}

function findHudAt(src, m) {
    let pos = m.index + m[0].length;
    if (src[pos] === '\r') pos++;
    if (src[pos] === '\n') pos++;
    if (!hudHeadHasBody(src, pos)) return null;
    let bodyStart = pos;
    let bodyEnd = null;
    let sepFound = false;
    const lines = [];
    while (pos < src.length && lines.length < 60) {
        let nl = src.indexOf('\n', pos);
        if (nl === -1) nl = src.length;
        const raw = src.slice(pos, nl).replace(/\r$/, '');
        if (HUD_SEP_RE.test(raw)) { bodyEnd = pos; sepFound = true; break; }
        // A second header before any HUD line is the same header again, never a HUD line.
        if (!lines.length && HUD_HEAD_RE.test(raw)) { pos = nl + 1; bodyStart = pos; continue; }
        if (!raw.trim()) {
            if (lines.length) {
                // A blank line only stays inside the HUD when the separator follows it, with nothing but HUD-looking
                // lines in between (a spacer between two blocks of the HUD).
                let p2 = nl + 1;
                let ahead = lines.length + 1;
                let keep = false;
                while (p2 < src.length && ahead < 60) {
                    let n2 = src.indexOf('\n', p2);
                    if (n2 === -1) n2 = src.length;
                    const r2 = src.slice(p2, n2).replace(/\r$/, '');
                    p2 = n2 + 1;
                    if (!r2.trim()) continue;
                    if (HUD_SEP_RE.test(r2)) { keep = true; break; }
                    if (!hudLooksLikeLine(r2)) break;
                    ahead++;
                }
                if (!keep) { bodyEnd = pos; break; }
            }
        } else {
            lines.push(raw);
        }
        pos = nl + 1;
    }
    if (bodyEnd === null) bodyEnd = Math.min(pos, src.length);
    if (!lines.length) return null;
    return { headStart: m.index, headLine: m[0], bodyStart, bodyEnd, sepFound, lines };
}

/** A label as a line's identity: lower case, without the emphasis marks or the emoji round it ("**Day**", "❤ HP"). */
function hudLabelKey(label) {
    return String(label).replace(/^[\s*_~`]+|[\s*_~`]+$/g, '').replace(/^(?:\p{Extended_Pictographic}\ufe0f?\s*)+/u, '').replace(/^[\s*_~`]+/, '').toLowerCase();
}
/** Every label of a field line (a line may carry several, "Day: 3 | Time: 14:20"), as keys. */
function hudLabelsOf(l) {
    return l && l.kind === 'field' && Array.isArray(l.fields) ? l.fields.map(f => f.label ? hudLabelKey(f.label) : '').filter(Boolean) : [];
}

function classifyHudLine(raw) {
    const text = String(raw).replace(/\s+$/, '');
    // a label some models put before the mark ("Location: ◆ …") is not part of the path
    const t = text.trim().replace(/^(?:Location|Place)\s*:\s*(?=[◆◇⌖►▶])/i, '');
    // A bullet, an emoji, bold and a "Location:" label in front of a path ("- ◆ A → B", "📍 A → B", "**Location:** A → B")
    // are not part of its first segment.
    let lt = t.replace(/^(?:[-*>]\s+)+/, '').replace(/^(?:\p{Extended_Pictographic}\ufe0f?\s*)+/u, '');
    const lab = lt.match(/^(?:\*\*|__)?(?:Location|Place)(?:\*\*|__)?\s*:\s*(?:\*\*|__)?\s*/i);
    if (lab && /→/.test(lt.slice(lab[0].length)) && !/^[^:→]{1,40}:\s/.test(lt.slice(lab[0].length))) lt = lt.slice(lab[0].length).replace(/^(?:\p{Extended_Pictographic}\ufe0f?\s*)+/u, '');
    let m;
    if (LOC_MARK_RE.test(lt) || (LOC_ARROW_RE.test(lt) && /→/.test(lt) && !/^[^:→]{1,40}:\s/.test(lt))) {
        // an arrow inside brackets belongs to its segment: "[In Transit: Lugunica → Vollachia]" is one
        const body = lt.replace(LOC_MARK_RE, '').trim().replace(/\[[^\]]*\]/g, (m) => m.replace(/\s*(?:→|⟶|➜|›|»)\s*/g, '\u0001'));
        const segments = body.split(LOC_ARROW_RE).map(x => x.trim()).filter(Boolean).map(x => x.replace(/\u0001/g, ' → '));
        return { key: 'location', kind: 'location', text, segments };
    }
    if ((m = t.match(/^\[([^\]:|]{1,40}?)\s*:\s*([\s\S]*)\]$/))) {
        const tag = m[1].trim().toUpperCase();
        const value = m[2].trim();
        // Key by tag AND value. A HUD may legitimately carry several lines under the
        // same tag ([SPIRIT CONTRACT: …] x7, two [STATUS: …] lines); keying by tag alone
        // made their identity positional, so dropping one renamed the survivors.
        const key = 'module:' + tag + ':' + lockKey(value.replace(/\s*\(.*$/, ''));
        return { key, kind: 'module', text, tag, value };
    }
    if (/^\[[^\]]+\]$/.test(t)) {
        const inner = t.slice(1, -1);
        return { key: 'module:' + inner.split(/[:|]/)[0].trim().toUpperCase(), kind: 'module', text, tag: inner, value: '' };
    }
    const parts = t.split(/\s+\|\s+/);
    const split = parts.map(p => {
        const fm = p.match(/^([^:]{1,40}?):\s*(.*)$/);
        return fm ? { label: fm[1].trim(), value: fm[2].trim() } : { label: null, value: p.trim() };
    });
    // "12:40 (Midday)" is a time, not a label "12": shown whole. The key keeps the old split, so a
    // line's identity (pins, the guard) is what it always was.
    const fields = hudFieldsFixed(split);
    let key;
    if (split[0].label) key = hudLabelKey(split[0].label);
    else {
        const wm = t.match(/^([A-Za-z][A-Za-z' ]{0,30}?)(?=\s*[\d(\[—–·\-:]|$)/);
        key = (wm ? wm[1] : t.slice(0, 24)).trim().toLowerCase();
    }
    if (/^(current\s+)?arc\b/.test(key)) key = 'arc';
    return { key, kind: 'field', text, fields };
}

function parseHud(text) {
    const f = findHud(text);
    if (!f) return null;
    const lines = f.lines.map(classifyHudLine);
    const seen = {};
    for (const l of lines) {
        // Content-derived suffix: a line keeps its identity when a sibling is removed.
        // Two byte-identical lines still need distinct keys, so fall back to a counter.
        if (seen[l.key] === undefined) { seen[l.key] = 1; continue; }
        seen[l.key]++;
        let next = `${l.key}#${lockKey(l.text).slice(0, 24)}`;
        if (seen[next] !== undefined) { seen[next]++; next = `${next}~${seen[next]}`; } else seen[next] = 1;
        l.key = next;
    }
    const loc = lines.find(l => l.kind === 'location');
    const arc = lines.find(l => l.key === 'arc');
    let time = null;
    for (const l of lines.slice(0, 3)) {
        const tm = l.text.match(/\b(\d{1,2}:\d{2})(?:\s*([AaPp][Mm]))?/);
        if (tm) { time = tm[0]; break; }
    }
    let questsLine = null;
    for (const l of lines) {
        if (l.kind === 'field' && l.fields && l.fields[0].label && /^quests?$/i.test(l.fields[0].label)) {
            // The whole line: a " | " between quests would otherwise cut every quest after the first.
            questsLine = l.text.slice(l.text.indexOf(':') + 1).trim();
            break;
        }
    }
    let arcText = null;
    if (arc) arcText = arc.fields && arc.fields[0].label && /^(current\s+)?arc$/i.test(arc.fields[0].label) ? arc.fields[0].value : arc.text.trim();
    const quests = questsLine ? questsLine.split(/\s*;\s*|\s+\|\s+|\s+·\s+/).map(q => q.trim()).filter(Boolean).map(q => {
        const m = q.match(/^(.*\S)\s+[—–-]\s+(.+)$/);
        return m ? { name: m[1].trim(), state: m[2].trim().toLowerCase() } : { name: q, state: null };
    }) : null;
    hmsMarkBlocks(lines);
    return { lines, find: f, time, location: loc ? loc.segments : null, arc: arcText, quests };
}

const HUD_DAY_RE = /\bDay[:\s]+(\d{1,3}(?:,\d{3})+(?!\d)|\d+)/i;
/** The day number in a text, as digits: "12" of "Day 12", "2202" of "Day: 2,202"; or null. `re`: another way it may be written. */
function hudDay(text, re = HUD_DAY_RE) {
    const m = text.match(re);
    return m ? m[1].replace(/,/g, '') : null;
}

/**
 * True when the HUD was replaced wholesale rather than edited — a sanctioned
 * template swap (Re:Zero's WHDAAA theater) or a Start Handler rebuild. Restoring
 * the old lines into a swapped HUD is exactly what those modules forbid, so the
 * guard stands down and says the template changed instead.
 */
function isHudSwap(prevHud, curHud) {
    if (!prevHud || !curHud) return false;
    if (curHud.lines.some(l => /^\s*game mode\s*:/i.test(l.text) && /WHDAAA/i.test(l.text))) {
        return !prevHud.lines.some(l => /WHDAAA/i.test(l.text));
    }
    if (prevHud.lines.some(l => /WHDAAA/i.test(l.text)) && !curHud.lines.some(l => /WHDAAA/i.test(l.text))) return true;
    const prevLines = prevHud.lines.filter(l => !l.block);
    if (prevLines.length < 5) return false;
    const curKeys = new Set(curHud.lines.filter(l => !l.block).map(l => l.key));
    const kept = prevLines.filter(l => curKeys.has(l.key)).length;
    return kept / prevLines.length < 0.3;
}

/** Lines present in the previous HUD that the new HUD no longer has. */
function diffHud(prevHud, curHud) {
    if (!prevHud || !curHud) return [];
    // Rows inside an inline block (─── fenced) are not lines: they take no slot and move
    // live under their own module. Diffing them would flag every XP tick as a drop.
    const prevLines = prevHud.lines.filter(l => !l.block);
    const curKeys = new Set(curHud.lines.filter(l => !l.block).map(l => l.key));
    // The same fields in another order are the same line: a label that still heads or sits in a line of the new HUD is kept.
    const curSets = curHud.lines.filter(l => !l.block).map(hudLabelsOf);
    const out = [];
    prevLines.forEach((l, i) => {
        const mine = hudLabelsOf(l);
        if (!curKeys.has(l.key) && !(mine.length && curSets.some(set => mine.every(k => set.includes(k))))) out.push({ key: l.key, text: l.text, kind: l.kind, after: i > 0 ? prevLines[i - 1].key : null });
    });
    return out;
}

function insertHudItem(items, entry) {
    if (items.some(i => i.key === entry.key)) return false;
    const mine = entry.kind === 'field' ? hudLabelsOf(classifyHudLine(entry.text)) : [];
    if (mine.length && items.some(i => !i.block && i.labels && mine.every(k => i.labels.includes(k)))) return false;   // the same fields, written in another order
    // Inline blocks sit last, directly above the wall; a restored line never lands inside or below one.
    const blockStart = items.findIndex(i => i.block);
    const end = blockStart >= 0 ? blockStart : items.length;
    let idx = entry.after ? items.findIndex(i => i.key === entry.after && !i.block) : -1;
    if (idx >= 0) idx = Math.min(idx + 1, end);
    else if (entry.kind === 'module') idx = end;
    else {
        const firstModule = items.findIndex(i => i.kind === 'module' && !i.block);
        idx = firstModule >= 0 && firstModule < end ? firstModule : end;
    }
    items.splice(idx, 0, { key: entry.key, text: entry.text, kind: entry.kind });
    return true;
}

/** Rewrites the HUD block inside the text through a mutator over {key,text,kind} items. */
function rewriteHud(content, mutate) {
    const hud = parseHud(content);
    if (!hud) return { content, hud: null, changed: false };
    const items = hud.lines.map(l => ({ key: l.key, text: l.text, kind: l.kind, block: l.block || null, labels: hudLabelsOf(l) }));
    const changed = mutate(items);
    if (!changed) return { content, hud, changed: false };
    const f = hud.find;
    if (f.fromHtml) return { content, hud, changed: false };   // read through HTML: never spliced back
    const next = content.slice(0, f.bodyStart) + items.map(i => i.text).join('\n') + '\n' + content.slice(f.bodyEnd);
    return { content: next, hud: parseHud(next), changed: true };
}

function applyPins(items, pins, restored) {
    let changed = false;
    for (const [key, pin] of Object.entries(pins || {})) {
        if (!pin || !pin.text) continue;
        // a pin made under an older key ("❤ hp") still finds its line ("hp"); so does a line with the same fields in another order
        const nk = hudLabelKey(key);
        const pinSet = (pin.kind || 'field') === 'field' ? hudLabelsOf(classifyHudLine(pin.text)).sort().join('|') : '';
        const it = items.find(i => i.key === key && !i.block) || items.find(i => !i.block && (i.key === nk || (pinSet && i.labels && i.labels.length > 1 && i.labels.slice().sort().join('|') === pinSet)));
        if (it) {
            if (!hudLinesEqual(it.text, pin.text)) { it.text = pin.text; changed = true; restored.push(key); }
        } else if (insertHudItem(items, { key, text: pin.text, kind: pin.kind || 'field', after: pin.after || null })) {
            changed = true;
            restored.push(key);
        }
    }
    return changed;
}

function hudToBlock(hud) {
    return '### WORLD STATE ###\n' + hud.lines.map(l => l.text).join('\n') + '\n***';
}

// ───────────────────────────── Immersive combat ─────────────────────────────
//
// Two different ways to fight, and they are not variants of each other:
//
//   TURN-BASED (the window) is a game played in a window: D&D rules, initiative, dice the
//   extension rolls, an aftermath posted to the chat. The narrative window from 1.8 still exists
//   as a legacy option.
//
//   IMMERSIVE is the story itself. Nothing opens. You keep writing in the chat; the side panel is
//   the live tracker. The extension holds HP, MP and Stamina for everyone in the fight, the
//   effects on them (bleeding, stunned, pinned…) and how long each has lasted, what each fighter
//   just did, what each enemy is winding up, and what you have learned about them. All of that
//   rides upstream with your next message, so the engine narrates the body it is describing, and
//   the engine reports where everything ends in the hidden side-panel block.
//
// WHO OWNS A NUMBER. The HUD is RANK 1 and STATE IS GOD — but a HUD only ever describes {{user}},
// and only some engines print pools at all (Overlord does; Re:Zero, Mushoku Tensei and CotE print
// none). So the rule is per pool, not per fight:
//   · {{user}}'s HP/MP, on an engine whose HUD prints them → the HUD owns it, always. We read.
//   · {{user}}'s Stamina, on a HUD that prints it (Dark Souls, Skyrim) → the HUD owns that too.
//   · everything else — every ally, every enemy, and Stamina where no HUD prints it → the extension owns it.
// A pool the HUD owns is marked src:'hud' and is never written by the extension.
//
// THE ENGINE'S LAW OUTRANKS THE DICE. Fate dice lean how well an attempt goes. They never make
// the impossible possible: a level gap stays physics (Overlord), the Plan Gate still decides what
// can be attempted (CotE), an immunity stays an immunity.

const IMM_POOLS = [
    { id: 'hp', label: 'HP', hudOwned: true },
    { id: 'mp', label: 'MP', hudOwned: true },
    { id: 'stamina', label: 'Stamina', hudOwned: true }    // printed by Dark Souls and Skyrim HUDs; ours everywhere else
];

// Bands, worst-first. `tell` is what the engine is told to show.
const IMM_BANDS = {
    hp: [
        { at: 0, name: 'down', tell: 'is down — unconscious or dying, and out of the fight until something changes that' },
        { at: 10, name: 'critical', tell: 'is at the edge: bleeding badly, vision going, one more solid hit ends them' },
        { at: 25, name: 'badly hurt', tell: 'is bloodied and struggling for breath, every movement costing something, guard failing' },
        { at: 50, name: 'hurt', tell: 'is carrying real wounds now — slower, favouring one side, breathing hard' },
        { at: 80, name: 'grazed', tell: 'has taken hits but is still moving well' },
        { at: 99.9999, name: 'grazed', tell: 'has taken hits but is still moving well', quiet: true },   // any loss is a graze; the engine is only told from 80% down
        { at: 101, name: 'unhurt', tell: 'is unhurt', quiet: true }
    ],
    mp: [
        { at: 0, name: 'empty', tell: 'has nothing left to cast with — attempting a spell now does not work, and trying hurts' },
        { at: 10, name: 'nearly empty', tell: 'is scraping the bottom: a spell has to be dragged out, comes slow, and lands weaker than it should' },
        { at: 25, name: 'low', tell: 'is running dry — casting takes visible effort and the results are thinner than intended' },
        { at: 50, name: 'drawn down', tell: 'has spent a good deal; the easy casting is over' },
        { at: 90, name: 'lightly spent', tell: 'has cast enough to feel it, but nothing is limited yet', quiet: true },
        { at: 101, name: 'full', tell: 'can cast freely', quiet: true }
    ],
    stamina: [
        { at: 0, name: 'spent', tell: 'is finished — legs gone, arms dead, can barely lift a weapon, and cannot run' },
        { at: 10, name: 'exhausted', tell: 'is exhausted: the blade is heavy and slow, the guard drops between exchanges, every action costs' },
        { at: 25, name: 'labouring', tell: 'is labouring — strikes are slower and wider, footwork getting sloppy, breath ragged' },
        { at: 50, name: 'winded', tell: 'is winded and noticeably slower than they started' },
        { at: 85, name: 'warmed up', tell: 'is breathing harder but still moving well', quiet: true },
        { at: 101, name: 'fresh', tell: 'is fresh', quiet: true }
    ]
};

const IMM_STYLE_LABEL = { engine: 'Engine rules', power: 'Power scaling', fiction: 'Fiction alone' };
const IMM_INTEL_KINDS = ['intent', 'weakness', 'resist', 'power', 'tell', 'note'];
const IMM_OUTCOME_TEXT = {
    victory: 'Every enemy is down. The fight is over — no longer tracking.',
    spared: 'Every monster was spared. The fight is over — no longer tracking.',
    escaped: 'The enemy got away. The fight is over — no longer tracking.',
    defeat: 'Your side is down. The fight is over — no longer tracking.',
    fled: 'You got away. The fight is over — no longer tracking.'
};

function immCfg() {
    const c = isPlainObject(settings.immersive) ? settings.immersive : {};
    return { ...DEFAULT_SETTINGS.immersive, ...c };
}

/** Resolution style, difficulty and fate dice. Shared with the legacy narrative window. */
function immRules() {
    const es = settings.encounterSettings || {};
    return {
        style: encResolutionStyle(es),
        difficulty: difficulty(),
        fateDice: !!es.fateDice,
        sides: encDiceSides(es)
    };
}

function immBand(poolId, pct) {
    const table = IMM_BANDS[poolId] || IMM_BANDS.hp;
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    for (const b of table) if (p <= b.at) return b;
    return table[table.length - 1];
}

function immPct(pool) {
    if (!isPlainObject(pool)) return null;
    const max = Number(pool.max), cur = Number(pool.cur);
    if (!max || !Number.isFinite(cur)) return null;
    return Math.max(0, Math.min(100, (cur / max) * 100));
}

function immKey(name) { return lockKey(String(name || '')); }
function immText(v, max = 160) { const s = typeof v === 'string' ? v.trim() : ''; return s ? s.slice(0, max) : null; }

function immStatusNames(list) {
    if (!Array.isArray(list)) return [];
    const out = [], seen = new Set();
    for (const raw of list) {
        const name = immText(typeof raw === 'string' ? raw : (isPlainObject(raw) ? raw.name : ''), 40);
        if (!name) continue;
        const k = immKey(name);
        if (!k || seen.has(k)) continue;
        seen.add(k);
        out.push(name);
        if (out.length >= 8) break;
    }
    return out;
}

/** One pool value as an engine may write it: 40, "40", "40/60" or "40%". Anything else is null. */
function immPoolRead(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? { cur: v } : null;
    if (typeof v !== 'string') return null;
    const t = v.replace(/[,\s]/g, '');
    let m = t.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
    if (m) return { cur: Number(m[1]), max: Number(m[2]) };
    m = t.match(/^(-?\d+(?:\.\d+)?)%$/);
    if (m) return { pct: Number(m[1]) };
    return /^-?\d+(?:\.\d+)?$/.test(t) ? { cur: Number(t) } : null;
}

function immNewCombatant(raw, { isPlayer = false, side = 'enemy' } = {}) {
    const name = String(raw?.name || '').trim();
    if (!name) return null;
    const pools = {};
    for (const p of IMM_POOLS) {
        const src = isPlainObject(raw[p.id]) ? raw[p.id] : null;
        let cur = src ? Number(src.cur ?? src.current) : Number(raw[`${p.id}Cur`]);
        let max = src ? Number(src.max) : Number(raw[`${p.id}Max`]);
        if (!src && !Number.isFinite(cur)) {
            // A plain number ("hp": 40 is a full pool), "40/60" or "40%" written straight on the fighter.
            const r = immPoolRead(raw[p.id]);
            if (r && r.pct !== undefined) { if (max > 0) cur = Math.round(max * r.pct / 100); else { cur = r.pct; max = 100; } }
            else if (r) { cur = r.cur; max = r.max || (max > 0 ? max : r.cur); }
        }
        if (Number.isFinite(cur) && Number.isFinite(max) && max > 0) {
            pools[p.id] = { cur: Math.max(0, Math.min(cur, max)), max, src: 'own' };
        }
    }
    const enemy = side !== 'ally';
    return {
        key: immKey(name), name, side: enemy ? 'enemy' : 'ally', isPlayer: !!isPlayer,
        pools, down: false, left: false, note: immText(raw?.note || raw?.description, 200),
        level: Number.isFinite(Number(raw?.level)) && Number(raw.level) > 0 ? Math.round(Number(raw.level)) : null,
        statuses: immStatusNames(raw?.status || raw?.statuses).map(n => ({ name: n, since: 0 })),
        did: null,
        tell: enemy ? immText(raw?.tell || raw?.telegraph) : null,
        plan: enemy ? immText(raw?.plan || raw?.intent, 240) : null,
        intel: [], at: Date.now()
    };
}

/**
 * The player's HUD-owned pools, if this engine prints any. Returns { hp: {cur,max}, mp: {...} }.
 * Only HP and MP — Stamina is on no HUD anywhere.
 */
function immHudPools(hud) {
    const out = {};
    if (!hud) return out;
    // T89-1: the shared magic pool words (130), plus Od, which a fight reads as the magic pool wherever a HUD prints one by that name
    const MP_NAMES = [...HMS_MAGIC_POOL_SURE, 'od'].join('|');
    const MP_WORDS = new RegExp('^(' + MP_NAMES + ')\\b');
    const MP_EXACT = new RegExp('^(' + MP_NAMES + ')$');
    const take = (label, cur, max) => {
        if (/^(hp|health|vitality|integrity)\b/.test(label)) { if (!out.hp) out.hp = { cur, max }; }
        else if (MP_WORDS.test(label)) { if (!out.mp) out.mp = { cur, max }; }
        else if (/^(stamina|sp)\b/.test(label)) { if (!out.stamina) out.stamina = { cur, max }; }
    };
    try {
        const v = hmsReadVitals(hud, hmsCfg());
        for (const row of (v.vitals || [])) {
            const label = hmsNorm(row.label);
            if (!label || !Number.isFinite(row.cur) || !row.max) continue;
            take(label, row.cur, row.max);
        }
        // The vitals settings decide the other pools (Od among them); the fight reads the magic pool by its own name too.
        if (!out.mp) {
            for (const l of hud.lines || []) {
                if (l.block === 'fence') continue;
                for (const f of hmsFieldsOf(l)) {
                    const fm = f.label ? String(f.value).match(/^\s*(-?[\d,.]+)\s*\/\s*([\d,.]+)/) : null;
                    if (!fm) continue;
                    const label = hmsNorm(f.label), cur = hmsNum(fm[1]), max = hmsNum(fm[2]);
                    if (MP_EXACT.test(label) && cur !== null && max) take(label, cur, max);
                }
            }
        }
    } catch { /* a HUD with no pools is the normal case for three of four engines */ }
    return out;
}

/** STATE IS GOD: where the HUD prints one of the player's pools, it wins and we only read. */
function immApplyHud(imm, hud) {
    if (!imm || !Array.isArray(imm.combatants)) return;
    const me = imm.combatants.find(c => c.isPlayer);
    if (!me) return;
    const hp = immHudPools(hud);
    for (const id of ['hp', 'mp', 'stamina']) {
        if (!hp[id]) continue;
        me.pools[id] = { cur: hp[id].cur, max: hp[id].max, src: 'hud' };
    }
    if (immPct(me.pools.hp) === 0) me.down = true;
}

function immActive(st) {
    return !!(st && isPlainObject(st.immersive) && st.immersive.active);
}

/** An HMS side-panel block is worth asking for while a fight needs its numbers read back. */
function immReadbackWanted(st) {
    return immActive(st) && immCfg().askEachTurn !== false;
}

function immLiving(imm, side) {
    return (imm.combatants || []).filter(c => c.side === side && !c.down && !c.left);
}

function immRepliesFor(imm, since) {
    return Math.max(1, (Number(imm.round) || 0) - (Number(since) || 0) + 1);
}

/**
 * Fate dice for the exchange that answers `anchorId`. One true-random die per fighter still in
 * it; the player's is rolled twice and the higher kept when they act on something they learned.
 * A swipe or regenerate answers the same message, so it keeps the same dice.
 */
function immDiceFor(imm, anchorId, advantage, rules, { skipPlayer = false } = {}) {
    if (!rules.fateDice) return null;
    if (anchorId && imm.dice && imm.dice.forId === anchorId) {
        const d = { ...imm.dice, fresh: false };
        if (skipPlayer) d.rolls = d.rolls.filter(r => !r.player);
        return d;
    }
    const sides = rules.sides;
    const rolls = [];
    for (const c of imm.combatants || []) {
        if (c.down || c.left) continue;
        if (c.isPlayer) {
            if (skipPlayer) continue;                     // they rolled for themselves
            const a = rollDie(sides), b = advantage ? rollDie(sides) : null;
            const value = b === null ? a : Math.max(a, b);
            rolls.push({ name: c.name, value, kept: b === null ? null : [a, b], band: rollBand(value, sides), player: true });
        } else {
            const value = rollDie(sides);
            rolls.push({ name: c.name, value, kept: null, band: rollBand(value, sides), player: false });
        }
    }
    imm.dice = { forId: anchorId || null, sides, rolls, at: Date.now() };
    return { ...imm.dice, fresh: true };
}

/**
 * What goes upstream with the player's next message. This is the whole mechanism: the engine is
 * handed the state of every body in the fight and told, in words, what that state looks like.
 */
function immReminder(imm, userName, { dice = null, manual = null } = {}) {
    if (!imm || !Array.isArray(imm.combatants) || !imm.combatants.length) return null;
    const cfg = immCfg();
    const rules = immRules();
    const lines = [];
    const tells = [];
    const plans = [];
    const known = [];

    for (const side of ['ally', 'enemy']) {
        const list = (imm.combatants || []).filter(c => c.side === side);
        if (!list.length) continue;
        lines.push(side === 'ally' ? `${userName}'s side:` : 'Against them:');
        for (const c of list) {
            const bits = [];
            for (const p of IMM_POOLS) {
                const pool = c.pools[p.id];
                const pct = immPct(pool);
                if (pct === null) continue;
                bits.push(`${p.label} ${Math.round(pool.cur)}/${pool.max}`);
                const band = immBand(p.id, pct);
                if (!band.quiet && (c.isPlayer || cfg.tellForEveryone)) tells.push(`- ${c.isPlayer ? userName : c.name} ${band.tell}.`);
            }
            if (c.level) bits.unshift(`Lv ${c.level}`);
            if (c.down) bits.push('DOWN');
            if (c.left) bits.push('GONE');
            let line = `  ${c.isPlayer ? `${c.name} (${userName})` : c.name}: ${bits.join(' · ') || 'no pools tracked'}`;
            if (cfg.statuses && Array.isArray(c.statuses) && c.statuses.length) {
                line += ` — effects: ${c.statuses.map(s => `${s.name} (${immRepliesFor(imm, s.since)} repl${immRepliesFor(imm, s.since) === 1 ? 'y' : 'ies'})`).join(', ')}`;
            }
            if (c.note) line += ` — ${c.note}`;
            lines.push(line);
            if (side === 'enemy' && !c.down && !c.left && cfg.plans && c.plan) plans.push(`- ${c.name} means to: ${c.plan}${c.tell ? ` (what shows of it: ${c.tell})` : ''}`);
            if (Array.isArray(c.intel) && c.intel.length) known.push(`- about ${c.name}: ${c.intel.map(f => `${f.kind}: ${f.text}`).join('; ')}`);
        }
    }

    let s = '[RPG Companion: the fight in progress]\n';
    s += 'A fight is underway. These are the live pools and effects the player\'s panel is tracking. They are true as of this moment:\n';
    s += lines.join('\n') + '\n';
    if (tells.length) {
        s += '\nWrite these bodies as they are — show each condition in the prose and in what each fighter can still do:\n';
        s += tells.join('\n') + '\n';
    }
    if (cfg.statuses) s += 'An effect listed above is on that fighter right now and changes what they can do until something in the story ends it.\n';
    if (plans.length) {
        s += `\nWhat each enemy is planning — hidden from ${userName}. They pursue it unless something in this exchange changes it; show only what an observant fighter could see:\n${plans.join('\n')}\n`;
    }
    if (known.length) s += `\nWhat ${userName} has learned so far (true — it stays true):\n${known.join('\n')}\n`;
    const pend = isPlainObject(imm.pending) ? imm.pending : {};
    if (pend.study) {
        s += `\nThis exchange, ${userName} is also studying ${pend.study} — watching for intent, tells, weaknesses and true strength while they act. Reveal only what that careful observation could honestly learn; someone who hides their strength well stays partly hidden.\n`;
    }
    if (isPlainObject(pend.exploit) && pend.exploit.text) {
        s += `\n${userName} is acting on something they learned about ${pend.exploit.name}: ${pend.exploit.text}. If it is true, it gives them the advantage it honestly would — no more.\n`;
    }
    s += `\n${RESOLUTION_TEXT[rules.style]}\n${DIFFICULTY[rules.difficulty].text}\n`;
    if (manual) s += `\n${userName} rolled their own die for this exchange (${manual.label || manual.formula}: ${manual.total}); it decides their action, and they get no fate die.\n`;
    if (dice && Array.isArray(dice.rolls) && dice.rolls.length) {
        s += `\nFATE DICE for this exchange (true random d${dice.sides}; use each for that fighter's action, never reroll or ignore them):\n`;
        s += dice.rolls.map(r => `- ${r.name}: ${r.value}${r.kept ? ` (advantage: rolled ${r.kept.join(' and ')}, kept the higher)` : ''} — ${r.band}`).join('\n') + '\n';
        s += 'A die leans how well an attempt goes. It never makes the impossible possible and never overturns the story\'s own law — a level or power gap, a gate that forbids the attempt, an immunity.\n';
    }
    s += '\nThis is the ordinary story, not a turn-based game: no initiative, no rounds, no menus, and never end on a question or a list of options. ';
    s += 'A spent fighter cannot act as a fresh one; an empty pool means the thing it powers does not work. ';
    s += 'Do not print these numbers, bars or this list in the story itself. If this story has a WORLD STATE HUD it still renders first, exactly as the engine requires — this note never changes it. ';
    s += 'The data block your instructions ask for still goes where it always does, and the fight is reported there.';
    return s;
}

/**
 * The read-back request, mirroring partyRequest()'s shape (Prompt 1, P2): `json` and `rules` are the side-panel rules (the same every
 * turn; "learned" and MERCY in them whenever they can apply), `lines` this reply's fight. Not asked now: null, or with `opt.keep` (the
 * chat fought before, option C) the rules alone; `opt.world` is the chat's world when no fight runs.
 */
function immRequest(st, userName, opt = {}) {
    const imm = immActive(st) ? st.immersive : null;
    const cfg = immCfg();
    const undertale = (imm && imm.world === 'undertale') || opt.world === 'undertale';
    const extra = [];
    if (cfg.statuses) extra.push('"status": ["short effect name"]');
    if (cfg.moves) extra.push('"did": "what they did in this reply, one short line, or null"', '"tell": "enemies only: what shows of their next move"');
    if (cfg.plans) extra.push('"plan": "enemies only: what they really mean to do next — never shown to the player"');
    extra.push('"learned": [{"kind": "intent|weakness|resist|power|tell|note", "text": "one short line"}]');
    if (undertale) extra.push('"spareable": false', '"spared": false');
    const json = `"fight": [{"name": "exact combatant name", "hp": 0, "mp": 0, "stamina": 0, "down": false, "left": false${extra.length ? ', ' + extra.join(', ') : ''}}]`;
    const rules = `"fight": one entry per combatant the request names, with each pool's current value at the end of the reply as a plain number on the panel's scale; leave out a pool they do not have. "down": unconscious, dying or otherwise out of it; "left": fled or removed from the scene. A pool moves only by what your prose did: an exchange costs stamina, a landed blow HP, a cast MP; a real rest or a heal gives some back; unchanged repeats the number. Never above its maximum; never restore anyone the story did not heal.${cfg.statuses ? ' "status": the effects on them at the end of the reply (bleeding, stunned, pinned, burning\u2026), a word or two each; [] for none.' : ''}${cfg.moves ? ' "did": what they did in this reply; "tell": for each enemy still fighting, what an observant fighter could see of their next move.' : ''}${cfg.plans ? ' "plan": that enemy\'s real intent for the next exchange, true to what they want and know.' : ''} "learned": only for a combatant the request says ${userName} studied: what that observation honestly revealed (it may be nothing).${undertale ? ` MERCY: "spareable" is true when sparing the monster would work now; "spared" is true when ${userName} spared it this reply (it leaves unharmed).` : ''}`;
    const names = imm ? (imm.combatants || []).filter(c => !c.left).map(c => c.name) : [];
    if (!names.length) return opt.keep ? { json, rules, lines: [], asked: false } : null;
    const pend = isPlainObject(imm.pending) ? imm.pending : {};
    const prev = (imm.combatants || []).filter(c => !c.left).map(c => {
        const bits = IMM_POOLS.map(p => { const pool = c.pools[p.id]; return pool ? `${p.label} ${Math.round(pool.cur)}/${pool.max}` : null; }).filter(Boolean);
        const fx = cfg.statuses && c.statuses && c.statuses.length ? ` [${c.statuses.map(s => s.name).join(', ')}]` : '';
        return bits.length || fx ? `${c.name}: ${bits.join(', ')}${c.down ? ' (down)' : ''}${fx}` : null;
    }).filter(Boolean);
    const line = `Fight: ${names.join(', ')}.${prev.length ? ` Where they stand now — ${prev.join('. ')}.` : ''}${pend.study ? ` ${userName} studied ${pend.study} this reply.` : ''}`;
    return { json, rules, lines: [line], asked: true };
}

/** Normalise the engine's report against the roster. Unknown names are dropped. */
function immNormalize(list, imm) {
    if (!Array.isArray(list) || !imm) return null;
    const byKey = new Map((imm.combatants || []).map(c => [c.key, c]));
    const out = [];
    const unread = new Set();     // fighters named with a pool number nobody could read
    for (const raw of list) {
        if (!isPlainObject(raw)) continue;
        const k = immKey(raw.name);
        if (!k || !byKey.has(k)) continue;
        const e = { key: k, down: raw.down === true, left: raw.left === true, pools: {} };
        for (const p of IMM_POOLS) {
            const v = isPlainObject(raw[p.id]) ? raw[p.id].cur : raw[p.id];
            if (v === null || v === undefined || v === '') continue;
            const pool = byKey.get(k).pools[p.id];
            const r = immPoolRead(v);
            if (!r) { if (pool && pool.src !== 'hud') unread.add(byKey.get(k).name); continue; }
            let n = r.cur;
            if (r.pct !== undefined) n = pool ? Math.round(pool.max * r.pct / 100) : null;
            else if (r.max && pool && r.max !== pool.max) n = Math.round(r.cur / r.max * pool.max);   // "40/60" of a pool that is really 120: the same share
            if (n !== null && Number.isFinite(n)) e.pools[p.id] = n;
        }
        if (Array.isArray(raw.status) || Array.isArray(raw.statuses)) e.status = immStatusNames(raw.status || raw.statuses);
        if (raw.did !== undefined) e.did = immText(raw.did);
        if (raw.spareable !== undefined) e.spareable = raw.spareable === true;
        if (raw.spared === true) { e.spared = true; e.left = true; }
        if (raw.tell !== undefined) e.tell = immText(raw.tell);
        if (raw.plan !== undefined) e.plan = immText(raw.plan, 240);
        if (Array.isArray(raw.learned)) {
            e.learned = raw.learned.filter(isPlainObject).map(f => ({ kind: IMM_INTEL_KINDS.includes(f.kind) ? f.kind : 'note', text: immText(f.text) })).filter(f => f.text).slice(0, 6);
        }
        out.push(e);
    }
    if (!out.length) return null;
    out.unread = [...unread];
    return out;
}

/**
 * Apply the engine's report. A pool the HUD owns is skipped — the HUD writes that one, not this.
 * Returns { changes, lines }: the pool moves, and a readable line for everything that changed.
 */
function immApplyReport(imm, report, at = Date.now()) {
    if (!imm || !Array.isArray(report)) return { changes: [], lines: [] };
    const cfg = immCfg();
    const round = (Number(imm.round) || 0) + 1;
    const changes = [];
    const lines = [];
    for (const e of report) {
        const c = (imm.combatants || []).find(x => x.key === e.key);
        if (!c) continue;
        const moves = [];
        for (const p of IMM_POOLS) {
            const pool = c.pools[p.id];
            if (!pool || pool.src === 'hud') continue;        // STATE IS GOD
            const next = e.pools[p.id];
            if (!Number.isFinite(next)) continue;
            const clamped = Math.max(0, Math.min(next, pool.max));
            if (clamped !== pool.cur) {
                changes.push({ name: c.name, pool: p.id, from: pool.cur, to: clamped });
                moves.push(`${p.label} ${Math.round(pool.cur)}→${Math.round(clamped)}`);
                pool.cur = clamped;
            }
        }
        const wasDown = !!c.down, wasLeft = !!c.left;
        if (e.left) c.left = true;
        if (e.spareable !== undefined) c.spareable = e.spareable;
        if (e.spared && !c.spared) { c.spared = true; moves.push('spared'); }
        // Down: HP at zero, or the engine says so — knocked out, pinned for good, surrendered.
        const hpPct = immPct(c.pools.hp);
        c.down = hpPct === 0 || e.down === true;
        if (cfg.statuses && Array.isArray(e.status)) {
            const before = new Map((c.statuses || []).map(s => [immKey(s.name), s]));
            const next = e.status.map(n => before.get(immKey(n)) || { name: n, since: round });
            const added = next.filter(s => s.since === round).map(s => s.name);
            const ended = [...before.values()].filter(s => !e.status.some(n => immKey(n) === immKey(s.name))).map(s => s.name);
            c.statuses = next;
            if (added.length) moves.push(added.join(', '));
            if (ended.length) moves.push(`${ended.join(', ')} ended`);
        }
        if (e.did !== undefined) c.did = e.did;
        if (c.side === 'enemy') {
            if (e.tell !== undefined) c.tell = e.tell;
            if (e.plan !== undefined) c.plan = e.plan;
        }
        // Q90-1: "learned" is in the fight's example every reply now, but intel still comes only through a Study: it is taken only for
        // the combatant studied this reply (the pending study, cleared once the reply is read)
        const studied = isPlainObject(imm.pending) && imm.pending.study ? immKey(imm.pending.study) : null;
        if (Array.isArray(e.learned) && e.learned.length && studied === c.key) {
            c.intel = Array.isArray(c.intel) ? c.intel : [];
            let n = 0;
            for (const f of e.learned) {
                if (c.intel.some(x => immKey(x.text) === immKey(f.text))) continue;
                c.intel.push({ kind: f.kind, text: f.text, round });
                n++;
            }
            if (c.intel.length > 8) c.intel = c.intel.slice(-8);
            if (n) moves.push(`learned ${n} thing${n === 1 ? '' : 's'}`);
        }
        if (c.down && !wasDown) moves.push('down');
        if (c.left && !wasLeft && !c.spared) moves.push('gone');
        if (moves.length) lines.push(`${c.name}: ${moves.join(' · ')}`);
        if (cfg.moves && c.did) lines.push(`${c.name} — ${c.did}`);
    }
    imm.round = round;
    imm.log = Array.isArray(imm.log) ? imm.log : [];
    imm.log.push({ round, at, lines: lines.slice(0, 16) });
    const keep = Math.max(3, Math.min(50, Number(cfg.logSize) || 12));
    if (imm.log.length > keep) imm.log = imm.log.slice(-keep);
    return { changes, lines };
}

/**
 * The fight as it stood before `msgId` was written: what a swipe of that message starts from. The fold keeps the fight as it
 * stood before the newest story reply (`before`, L4); for any other message the fight is as it stands.
 */
function immViewFor(imm, msgId) {
    if (!isPlainObject(imm) || !msgId || !isPlainObject(imm.before) || imm.before.msgId !== msgId) return imm;
    return imm.before.state || { ...imm, active: false, combatants: [], before: null };
}

function immStView(st, msgId) {
    return immActive(st) && msgId ? { ...st, immersive: immViewFor(st.immersive, msgId) } : st;
}

// ── the fight ledger (tasks/design/ledger.md s.2.5, L4) ──
// What a reply did to the fight is kept in its own swipe record: `fight` (its report), `fightStart` (it opened a fight by
// itself), `fightOps` (what the player did right after it: a fight started by hand, a pool corrected, a study, an end) and
// `turnSetup` (a turn-based fight put away with that swipe). The fight is the fold of the story replies shown now, so a
// swipe, flip or delete of any reply, in any order, leaves it as a fresh replay of the chat would (H2B-2, H2S-1, N5, N6).

const FIGHT_OPS_MAX = 60;           // hand ops kept on one reply swipe (a start always stays)

/** The fight state was changed outside the fold (ahead of it, or held back by a running round): the next sync folds again. */
function fightRefold(chatId, st) {
    ledgerMemo.delete(chatId);
    if (st && isPlainObject(st.ledger)) st.ledger.sig = null;
}
const fightKey = (msgId, swipeId) => `${msgId}:${swipeId ?? 0}`;
const immClone = (v) => (v === null || v === undefined ? null : JSON.parse(JSON.stringify(v)));
/**
 * FC-1: a fight begun from its setup (the setup call's result) keeps that setup in `setup`, so every reply read during the fight
 * can keep it in its record (immAfterReply) and the fight can be rebuilt from a later reply when the one that started it goes.
 */
function immBegin(setup) {
    const bare = immClone(setup);
    delete bare.setup; delete bare.before;
    const imm = immClone(bare);
    imm.setup = bare;
    return imm;
}
/** The fight a hand op starts (its setup), or null. */
const immOpStart = (o) => (isPlainObject(o) && o.op === 'start' && isPlainObject(o.setup) ? o.setup : null);

/**
 * One reply applied to a live fight: the HUD first (STATE IS GOD), its report, the HUD again, then the outcome.
 * `imm` is changed in place. -> 'rewind' (the story clock went back past the fight's start: drop it), 'outcome', or null.
 */
function immStep(imm, hud, report, at, cfg) {
    if (hud && Number.isFinite(imm.startClock) && hudCanRewind(hud)) {
        let c = null;
        try { c = hmsClock(hud); } catch { c = null; }
        if (c && c.dated && c.minutes < imm.startClock) return 'rewind';
    }
    immApplyHud(imm, hud);
    if (Array.isArray(report) && report.length) {
        const res = immApplyReport(imm, report, at);
        imm.lastChanges = res.changes;
        imm.lastLines = res.lines;
        imm.pending = null;                            // the study / exploit was this reply's
    } else {
        imm.lastChanges = [];
        imm.lastLines = [];
    }
    immApplyHud(imm, hud);                             // and again, in case the report touched it
    const out = immOutcome(imm);
    if (out && cfg.endOnOutcome) {
        imm.active = false;
        imm.outcome = out;
        imm.endedAt = at;
        return 'outcome';
    }
    return null;
}

/** One hand op on the fight (made right after a reply, on that reply's swipe). -> the fight after it (null: none). */
function immHandOp(imm, op) {
    if (!isPlainObject(op)) return imm;
    const live = !!(imm && imm.active);
    const kind = op.op;
    if (kind === 'start') return live || !isPlainObject(op.setup) ? imm : immBegin(op.setup);
    if (kind === 'end') return live ? null : imm;
    if (kind === 'dismiss') return imm && !imm.active ? null : imm;
    if (!live) return imm;
    if (kind === 'adjust') {
        const c = (imm.combatants || []).find(x => x.key === immKey(op.name));
        const pool = c && c.pools[op.pool];
        const n = Number(op.value);
        if (!pool || pool.src === 'hud' || !Number.isFinite(n)) return imm;
        if (op.field === 'max' && n > 0) { pool.max = n; pool.cur = Math.min(pool.cur, n); }
        else pool.cur = Math.max(0, Math.min(n, pool.max));
        const hpPct = immPct(c.pools.hp);
        if (hpPct !== null) c.down = hpPct === 0;
    } else if (kind === 'pending') {
        imm.pending = isPlainObject(op.pending) ? immClone(op.pending) : null;
    } else if (kind === 'remove') {
        const gone = immKey(op.name);
        if (imm.pending && immKey(imm.pending.study) === gone) imm.pending.study = null;
        imm.combatants = (imm.combatants || []).filter(x => x.isPlayer || x.key !== gone);
    }
    return imm;
}

/** A story reply's fight inputs: its report, the fight it opened, the player's ops after it (the legacy base fills in for old chats). */
function immInputsOf(e, legacy) {
    const rec = isPlainObject(e.rec) ? e.rec : {};
    const key = fightKey(e.msgId, e.swipeId);
    const rep = isPlainObject(rec.fight) ? rec.fight : (legacy && isPlainObject(legacy.reports) ? legacy.reports[key] || null : null);
    let start = isPlainObject(rec.fightStart) && rec.fightStart.kind === 'immersive' ? rec.fightStart : null;
    if (!start && legacy && isPlainObject(legacy.starts) && legacy.starts[key]) start = { setup: legacy.starts[key] };
    return { rep, start, ops: Array.isArray(rec.fightOps) ? rec.fightOps : [] };
}

/** Where a legacy base stands in the chain: the index of the reply it was saved after (-1: before the first). */
function immBasePos(chain, b) {
    if (!b || !b.upTo) return -1;
    const i = chain.findIndex(e => e.msgId === b.upTo);
    if (i >= 0) return i;
    return Math.min(Number(b.n) || 0, chain.length) - 1;       // that reply was deleted: the replies after it still follow it
}

/**
 * FC-1: every fight's setup the kept replies hold, by fight id (its startedAt): the fight a reply started by itself, one started
 * by hand after a reply, the setup a reply that continued it carries; the legacy base's starts for an old chat. Pure.
 */
function immSetups(chain, legacy = null) {
    const out = new Map();
    const put = (s) => { if (isPlainObject(s) && s.startedAt !== undefined && s.startedAt !== null && !out.has(s.startedAt)) out.set(s.startedAt, s); };
    for (const e of chain) {
        const rec = isPlainObject(e.rec) ? e.rec : {};
        if (isPlainObject(rec.fightStart)) put(rec.fightStart.setup);
        for (const o of Array.isArray(rec.fightOps) ? rec.fightOps : []) put(immOpStart(o));
        if (isPlainObject(rec.fight) && isPlainObject(rec.fight.setup) && rec.fight.setup.startedAt === rec.fight.fightId) put(rec.fight.setup);
    }
    if (legacy && isPlainObject(legacy.starts)) for (const s of Object.values(legacy.starts)) put(s);
    return out;
}

/**
 * The fight over the chain, from the legacy base (or none). Pure. -> { imm, before } (before: the fight before the newest reply).
 * FC-1 (decisions.md 2026-11-22 "Fight continuation"): the chain decides which fight is live, not which fight was made first. A
 * report applies only to its own fight (its `fightId`; a report with none, from before fight ids, to the fight that is live). A
 * kept reply whose report is of another fight continues that fight: from where it was put aside, or, the first time, from its
 * setup (taken from any kept reply that holds it), so every kept report of it counts, old records without a setup too. A fight
 * that ended in this fold (by hand, an outcome, a rewind) is never brought back by a later report. `stopAt`: stop at that reply,
 * once the fight its record names is live and before its report is applied (immLateReport): the fight the full fold has there.
 */
function immFoldChain(chain, legacy, hmsOn, cfg, stopAt = -1) {
    const setups = immSetups(chain, legacy);
    let imm = legacy ? immClone(legacy.fight) : null;
    let before;
    const idOf = (f) => (f && f.startedAt !== undefined && f.startedAt !== null ? f.startedAt : null);
    const liveId = () => (imm && imm.active ? idOf(imm) : null);
    const held = new Map();             // fights put aside because a later kept reply continued another: id -> the fight then
    const over = new Set();             // fights that ended in this fold
    const ended = (was) => { if (was !== null && liveId() !== was && !held.has(was)) over.add(was); };
    for (let i = immBasePos(chain, legacy) + 1; i < chain.length; i++) {
        const e = chain[i];
        if (i === chain.length - 1) before = immClone(imm);
        const { rep, start, ops } = immInputsOf(e, legacy);
        const id = rep && rep.fightId !== undefined && rep.fightId !== null ? rep.fightId : null;
        if (id !== null && liveId() !== id && !over.has(id)) {
            const back = held.get(id) || (setups.has(id) ? immBegin(setups.get(id)) : null);
            if (back) {
                if (liveId() !== null) held.set(liveId(), imm);
                held.delete(id);
                imm = back;
            }
        }
        if (i === stopAt) return { imm, before: undefined };
        if (imm && imm.active) {
            const was = liveId();
            const own = id === null || was === null || id === was;
            const at = rep && Number.isFinite(rep.at) ? rep.at : 0;
            if (immStep(imm, hmsOn ? e.hud : null, rep && own ? rep.report : null, at, cfg) === 'rewind') imm = null;
            ended(was);
        }
        if (start && isPlainObject(start.setup) && !(imm && imm.active)) imm = immBegin(start.setup);
        if (i === chain.length - 1 && !(before && before.active)) {
            // a fight this reply started (by itself, or by hand right after it) is what a read again of the same swipe starts from
            const s = start && isPlainObject(start.setup) ? start.setup : (ops.map(immOpStart).find(Boolean) || null);
            if (s) before = immBegin(s);
        }
        for (const op of ops) { const was = liveId(); imm = immHandOp(imm, op); ended(was); }
    }
    return { imm, before };
}

/** The immersive store's fold: the fight the kept replies make, with the dice already rolled for the next exchange and `before`. */
function immFold(chain, st, ctx) {
    const legacy = ctx && ctx.base && isPlainObject(ctx.base.value) ? ctx.base.value : null;
    const hmsOn = !!(ctx && isHmsChat(ctx.chatId, null, ctx.chat));
    const { imm, before } = immFoldChain(chain, legacy, hmsOn, immCfg());
    if (!imm) return null;
    delete imm.before;
    const cur = st.immersive;
    if (isPlainObject(cur) && cur.dice && cur.startedAt === imm.startedAt) imm.dice = cur.dice;      // carried: the dice of the next exchange (060)
    if (before !== undefined && chain.length) {
        if (before) { delete before.before; delete before.dice; }
        imm.before = { msgId: chain[chain.length - 1].msgId, state: before };
    }
    return imm;
}

/** Fields that are bookkeeping, not the fight: left out when a migrated fold is checked against the saved fight. */
function immComparable(imm) {
    if (!isPlainObject(imm)) return null;
    const out = immClone(imm);
    for (const k of ['snaps', 'startedBy', 'startedSwipe', 'endedBy', 'endedAt', 'dice', 'before']) delete out[k];
    delete out.setup;                  // FC-1: the fight's setup (immBegin), which an old chat's saved fight does not have
    if (out.outcome === null || out.outcome === undefined) delete out.outcome;
    for (const l of Array.isArray(out.log) ? out.log : []) delete l.at;
    return JSON.stringify(out);
}

/**
 * First sync of an old chat (design s.3): the saved fight is the starting point. Its snapshots (up to 12 replies) become the
 * reports of those replies and the fight before the oldest of them, so the newest rounds can be undone on day one; a fight a
 * reply started (RV-9 startedBy, immParked) becomes that swipe's start. Kept only when it folds back to the saved fight.
 */
function immMigrate(st, chain) {
    const saved = isPlainObject(st.immersive) && Array.isArray(st.immersive.combatants) ? st.immersive : null;
    const parked = isPlainObject(st.immParked) && isPlainObject(st.immParked.fights) ? st.immParked : null;
    if (!saved && !parked) return undefined;
    const top = chain.length ? chain[chain.length - 1] : null;
    const bare = (f) => immClone({ ...f, snaps: undefined, startedBy: undefined, startedSwipe: undefined, endedBy: undefined, before: undefined });
    const plain = { fight: saved ? bare(saved) : null, upTo: top ? top.msgId : null, n: chain.length };
    const starts = {};
    if (parked) for (const [sw, f] of Object.entries(parked.fights)) if (isPlainObject(f)) starts[fightKey(parked.msgId, Number(sw))] = bare(f);
    const hmsOn = chain.some(e => e.hud);
    const tryBase = (b) => {
        try {
            const { imm } = immFoldChain(chain, b, hmsOn, immCfg());
            return immComparable(imm) === immComparable(saved) ? b : null;
        } catch { return null; }
    };
    let base = null;
    const snaps = saved && Array.isArray(saved.snaps) ? saved.snaps.filter(s => isPlainObject(s) && s.id && isPlainObject(s.state)) : [];
    if (saved && snaps.length) {
        const i0 = chain.findIndex(e => e.msgId === snaps[0].id);
        if (i0 >= 0) {
            const fight = bare({ ...saved, ...snaps[0].state, active: true, outcome: null, endedAt: undefined });
            const reports = {};
            for (const s of snaps) {
                const round = (Number(s.state.round) || 0) + 1;
                const logAt = (Array.isArray(saved.log) ? saved.log : []).find(l => l && l.round === round);
                for (const [sw, r] of Object.entries(isPlainObject(s.reports) ? s.reports : {})) {
                    if (isPlainObject(r) && Array.isArray(r.fight)) reports[fightKey(s.id, Number(sw))] = { report: immClone(r.fight), at: logAt ? logAt.at : 0 };
                }
            }
            base = tryBase({ fight, upTo: i0 > 0 ? chain[i0 - 1].msgId : null, n: i0, reports, starts });
        }
    } else if (saved && saved.startedBy) {
        const i0 = chain.findIndex(e => e.msgId === saved.startedBy);
        if (i0 >= 0) {
            starts[fightKey(saved.startedBy, saved.startedSwipe)] = bare(saved);
            base = tryBase({ fight: null, upTo: i0 > 0 ? chain[i0 - 1].msgId : null, n: i0, starts });
        }
    }
    if (!base && parked && !saved) {
        const i0 = chain.findIndex(e => e.msgId === parked.msgId);
        if (i0 >= 0) base = { fight: null, upTo: i0 > 0 ? chain[i0 - 1].msgId : null, n: i0, starts };
    }
    return base || plain;
}

/**
 * A hand op on the fight: kept in the record of the newest story reply's shown swipe (choice 1: it follows that reply), then the
 * ledger folds it in. -> false when the chat has no story reply to keep it with.
 */
async function fightOpAdd(chatId, op, anchor = null) {
    const a = anchor || ledgerAnchor(await chatApi.getMessages(chatId));
    if (!a) return false;
    const rec = isPlainObject(a.rec) ? a.rec : {};
    let ops = Array.isArray(rec.fightOps) ? [...rec.fightOps] : [];
    // a value set again replaces the one it overwrites (the same pool and field, nothing on that pool between; the picks for the
    // next round), so a run of corrections does not push older ops out of the cap
    if (op.op === 'pending') ops = ops.filter(o => !(isPlainObject(o) && o.op === 'pending'));
    if (op.op === 'adjust') {
        const same = (o) => isPlainObject(o) && o.op === 'adjust' && immKey(o.name) === immKey(op.name) && o.pool === op.pool;
        for (let i = ops.length - 1; i >= 0 && same(ops[i]); i--) if (ops[i].field === op.field) { ops.splice(i, 1); break; }
    }
    ops.push({ ...op, at: Date.now() });
    while (ops.length > FIGHT_OPS_MAX) { const i = ops.findIndex(o => o.op !== 'start'); if (i < 0) break; ops.splice(i, 1); }
    if (!(await writeRecord(chatId, a.msg, { fightOps: ops }))) return false;
    await ledgerSync(chatId, 'hand');
    return true;
}

/**
 * FC-1: a reply read again after newer replies came in (a tracker call in Separate mode, 090, that ends late). Its report is then
 * kept with the fight the full fold has at that reply (immFoldChain `stopAt`), never with the fight live now, so a later fight is never
 * pulled back to start at an older reply; the fight itself is left to the ledger's fold. A reply read for the first time (no
 * record yet) is the newest, and so is the newest reply the fold has seen: neither reads the chat here.
 * -> true when `msg` is such an older reply (handled here).
 */
async function immLateReport(chatId, st, msg, fight, cfg) {
    if (!getSwipeData(msg)) return false;
    if (!fight && !immActive(st)) return false;          // no report and no fight: nothing would be kept with any fight
    if (isPlainObject(st.immersive) && isPlainObject(st.immersive.before) && st.immersive.before.msgId === msg.id) return false;
    const chat = await chatApi.getMessages(chatId);
    const chain = storyChain(chat);
    const i = chain.findIndex(e => e.msgId === msg.id);
    if (i < 0 || i === chain.length - 1) return false;
    const base = isPlainObject(st.ledger) && isPlainObject(st.ledger.base) && st.ledger.base.immersive && isPlainObject(st.ledger.base.immersive.value) ? st.ledger.base.immersive.value : null;
    // a reply older than an old chat's saved starting point: the fight before it is not known, so its report is not kept
    const then = immBasePos(chain, base) < i ? immFoldChain(chain, base, isHmsChat(chatId, null, chat), cfg, i).imm : null;
    if (fight && isPlainObject(then) && then.active) {
        await writeRecord(chatId, msg, { fight: { report: immClone(fight), at: Date.now(), fightId: then.startedAt ?? null, setup: immClone(then.setup) } });
    }
    fightRefold(chatId, st);
    await saveChatState(chatId, st);
    return true;
}

/**
 * After a reply: keep its fight report in its swipe record (the ledger folds it, 225), say what it did, and, when no fight is
 * running, decide whether this reply just started one. The fight is moved here too, as the fold will have it, so what runs
 * before the reply's sync reads it right. Shared by HMS and classic chats. Never throws.
 */
async function immAfterReply(chatId, msg, generationType, { hud = null, fight = null } = {}) {
    try {
        const st = await getChatState(chatId);
        const cfg = immCfg();
        if (await immLateReport(chatId, st, msg, fight, cfg)) return;
        const view = immViewFor(st.immersive, msg.id);            // the fight as it stood before this reply
        if (isPlainObject(view) && view.active) {
            const at = Date.now();
            const fightId = view.startedAt ?? null;
            // a continue with no report keeps the reply's own (when it is of this fight)
            const had = (getSwipeData(msg) || {}).fight;
            const own = !fight && isPlainObject(had) && (had.fightId === undefined || had.fightId === null || had.fightId === fightId) ? had : null;
            if (!own) {
                // FC-1 (decisions.md 2026-11-22 "Fight continuation"): every reply read while the fight is live keeps the fight it
                // belongs to (fightId, its startedAt) and its setup (the fight carries it: immBegin; none for an old chat's fight),
                // so the fight stays while this reply is kept, even when the reply that started it goes. Its report, or none (the
                // HUD alone moved it)
                await writeRecord(chatId, msg, { fight: { report: fight ? immClone(fight) : null, at, fightId, setup: immClone(view.setup) } });
            }
            const next = immClone(view);
            delete next.before;
            const ev = immStep(next, hud, fight || (isPlainObject(own) ? own.report : null), isPlainObject(own) && Number.isFinite(own.at) ? own.at : at, cfg);
            // The fight is moved ahead of the ledger's fold here, so the next sync must fold again even when the chain it sees
            // is the one it last folded (a reply deleted while it was read: N6).
            fightRefold(chatId, st);
            if (ev === 'rewind') {
                st.immersive = null;
                await saveChatState(chatId, st);
                setStatus(chatId, 'ok', 'The story clock went back past the start of this fight — a rewind. It is no longer being tracked.');
                return;
            }
            if (isPlainObject(st.immersive) && st.immersive.dice && st.immersive.startedAt === next.startedAt) next.dice = st.immersive.dice;
            const prior = immClone(view);
            if (prior) { delete prior.before; delete prior.dice; }
            next.before = { msgId: msg.id, state: prior };
            st.immersive = next;
            if (ev === 'outcome') {
                setStatus(chatId, 'ok', IMM_OUTCOME_TEXT[next.outcome] || 'The fight is over — no longer tracking.');
            } else if (fight && fight.unread && fight.unread.length) {
                setStatus(chatId, 'warning', `The last reply gave numbers for ${fight.unread.slice(0, 4).join(', ')} that could not be read, so those did not move. Correct them by hand if the story changed them.`);
            } else if (!fight && cfg.askEachTurn && generationType !== 'continue') {
                setStatus(chatId, 'warning', 'The last reply did not report the fight, so the numbers did not move. Correct them by hand if the story changed them.');
            }
            await saveChatState(chatId, st);
            return;
        }
        await immAutoEngage(chatId, st, msg, generationType, cfg);
    } catch (e) {
        spindle.log.warn(jsonErrSafe(`[RPG Companion HMS] Immersive fight update failed: ${String(e?.message || e)}`));
    }
}

// ── the turn-based window (design s.2.5 "turn-based window: derived", L4) ──
// The window a reply opened by itself is open while that reply is the newest story reply on that swipe and the player has not
// closed it. A turn-based fight follows the reply it was started after (choice 1): when that swipe is not shown, the fight is put
// away in that swipe's record (`turnSetup`) and comes back when it is shown again. The panel is told only when what the window
// shows really changes, and "the reply that started the fight was swiped or deleted" only when that reply went (H2S-1, H2S-2, H2S-19).

const turnAwaitingRound = new Set();   // chats whose fight lost its reply while a round ran: put it away once the round is in
const turnShown = new Map();           // chatId -> the window the panel was last told about ('msgId:swipeId' or null)

/** The window `e` opened by itself is open: it opened one on this swipe, and the player did not close it. */
function turnOpenOn(e, legacy) {
    const rec = isPlainObject(e && e.rec) ? e.rec : {};
    const key = fightKey(e.msgId, e.swipeId);
    const opened = (isPlainObject(rec.fightStart) && rec.fightStart.kind === 'turn') || !!(legacy && Array.isArray(legacy.opens) && legacy.opens.includes(key));
    if (!opened || (legacy && Array.isArray(legacy.closed) && legacy.closed.includes(key))) return false;
    return !(Array.isArray(rec.fightOps) && rec.fightOps.some(o => isPlainObject(o) && o.op === 'turnClose'));
}

/** The reply a turn-based fight follows (an old chat's: from its legacy base). */
function turnAnchorOf(enc, legacy) {
    if (!isPlainObject(enc)) return null;
    if (isPlainObject(enc.anchor)) return enc.anchor;
    return legacy && isPlainObject(legacy.anchor) && legacy.encAt === enc.startedAt ? legacy.anchor : null;
}

/** What the window shows: the reply its fight follows, else the reply whose window is open. */
function turnToken(v, legacy) {
    const a = turnAnchorOf(v && v.enc, legacy);
    return a ? fightKey(a.msgId, a.swipeId) : (v && v.win) || null;
}

/** The encounter store's fold. Pure: the put-away and brought-back fights are written to their records by turnAfter. */
function turnFold(chain, st, ctx) {
    const legacy = ctx && ctx.base && isPlainObject(ctx.base.value) ? ctx.base.value : null;
    const shown = new Set(chain.map(e => fightKey(e.msgId, e.swipeId)));
    let enc = isPlainObject(st.encounter) ? st.encounter : null, from = null;
    const a = turnAnchorOf(enc, legacy);
    if (a && !shown.has(fightKey(a.msgId, a.swipeId))) {
        if (encounterBusy.has(ctx.chatId)) turnAwaitingRound.add(ctx.chatId);
        else enc = null;
    }
    if (!enc && !immActive(st)) {
        for (let i = chain.length - 1; i >= 0 && !enc; i--) {
            const e = chain[i], key = fightKey(e.msgId, e.swipeId);
            const t = isPlainObject(e.rec) && isPlainObject(e.rec.turnSetup) ? e.rec.turnSetup : (legacy && isPlainObject(legacy.parked) && isPlainObject(legacy.parked[key]) ? legacy.parked[key] : null);
            if (t) { enc = immClone(t); from = { msgId: e.msgId, swipeId: e.swipeId, legacy: !(isPlainObject(e.rec) && isPlainObject(e.rec.turnSetup)) }; }
        }
    }
    const newest = chain.length ? chain[chain.length - 1] : null;
    const v = { chatId: ctx.chatId, enc, win: newest && turnOpenOn(newest, legacy) ? fightKey(newest.msgId, newest.swipeId) : null };
    if (from) v.from = from;
    return v;
}

function turnGet(st, ctx) {
    const chatId = ctx && ctx.chatId;
    if (!turnShown.has(chatId)) {
        // first sync of this chat since the backend started: the chat as it stands is the starting point (no notice)
        const chain = storyChain(ctx && ctx.chat);
        const newest = chain.length ? chain[chain.length - 1] : null;
        turnShown.set(chatId, newest && turnOpenOn(newest, null) ? fightKey(newest.msgId, newest.swipeId) : null);
    }
    return { chatId, enc: isPlainObject(st.encounter) ? st.encounter : null, win: turnShown.get(chatId) };
}

function turnPut(st, v) {
    st.encounter = v.enc || null;
    turnShown.set(v.chatId, v.win || null);
}

/** After the save: a fight put away goes into its swipe's record, one brought back leaves it; then the window notices. */
async function turnAfter(chatId, old, next) {
    const st = await getChatState(chatId);
    const legacy = st.ledger && isPlainObject(st.ledger.base) && st.ledger.base.encounter ? st.ledger.base.encounter.value : null;
    const was = turnToken(old, legacy), now = turnToken(next, legacy);
    const away = old.enc && old.enc !== next.enc ? turnAnchorOf(old.enc, legacy) : null;
    if (!away && !next.from && was === now) return;
    const chat = await chatApi.getMessages(chatId);
    const writeAt = async (anchor, patch) => {
        const m = chat.find(x => x.id === anchor.msgId);
        if (!m || (Array.isArray(m.swipes) && anchor.swipeId >= m.swipes.length)) return false;      // that reply or swipe is gone: so is its fight
        try { return await writeRecord(chatId, (m.swipe_id ?? 0) === anchor.swipeId ? m : swipeView(m, anchor.swipeId), patch); }
        catch (e) { logW(`[RPG Companion HMS] Could not keep the turn-based fight with its reply: ${e?.message || e}`); return false; }
    };
    if (away) await writeAt(away, { turnSetup: { ...old.enc, anchor: { msgId: away.msgId, swipeId: away.swipeId } } });
    if (next.from && next.from.legacy) {
        if (legacy && isPlainObject(legacy.parked)) { delete legacy.parked[fightKey(next.from.msgId, next.from.swipeId)]; await saveChatState(chatId, st); }
    } else if (next.from) await writeAt(next.from, { turnSetup: null });
    if (was && was !== now) {
        const shown = new Set(storyChain(chat).map(e => fightKey(e.msgId, e.swipeId)));
        if (!shown.has(was)) toFrontend({ type: 'fight_disengaged', chatId });
    }
    if (now && now !== was) toFrontend({ type: 'fight_engaged', chatId, mode: 'turnbased' });
}

/** First sync of an old chat: the RV-9 window bookkeeping (turnEngaged, turnParked) becomes the encounter store's legacy base. */
function turnMigrate(st, chain) {
    const te = isPlainObject(st.turnEngaged) && st.turnEngaged.msgId ? st.turnEngaged : null;
    const tp = isPlainObject(st.turnParked) && st.turnParked.msgId && isPlainObject(st.turnParked.encs) ? st.turnParked : null;
    if (!te && !tp) return undefined;
    const out = { opens: [], closed: [], parked: {} };
    if (te) {
        for (const sw of Array.isArray(te.swipes) ? te.swipes : []) out.opens.push(fightKey(te.msgId, sw));
        const e = chain.find(x => x.msgId === te.msgId);
        if (e && te.open !== e.swipeId) out.closed.push(fightKey(e.msgId, e.swipeId));
        const enc = st.encounter;
        // as before the ledger, only a fight with no round played followed the reply that opened its window
        if (te.open !== null && isPlainObject(enc) && !enc.anchor && Array.isArray(enc.log) && !enc.log.length) { out.anchor = { msgId: te.msgId, swipeId: te.open }; out.encAt = enc.startedAt; }
    }
    if (tp) for (const [sw, enc] of Object.entries(tp.encs)) if (isPlainObject(enc)) out.parked[fightKey(tp.msgId, Number(sw))] = enc;
    return out;
}

/** RV-6: an object keyed by swipe index, after swipe `idx` was removed: its key goes, the higher ones move down by one. */
function swipeKeysShift(obj, idx) {
    const out = {};
    for (const k of Object.keys(obj)) {
        const n = Number(k);
        if (!Number.isInteger(n)) { out[k] = obj[k]; continue; }
        if (n === idx) continue;
        out[String(n > idx ? n - 1 : n)] = obj[k];
    }
    return out;
}

const immBusy = new Set();

/**
 * Auto-engage: only on a brand-new reply, only once per message, and only when asked for. Either
 * asks the window to open (turn-based) or starts tracking the fight in the side panel (immersive).
 */
async function immAutoEngage(chatId, st, msg, generationType, cfg) {
    if (cfg.autoEngage === 'off' || !['normal', 'swipe', 'regenerate'].includes(generationType)) return;     // RV-9: a new swipe of the newest reply can start a fight too
    if (cfg.autoEngage === 'turnbased' && settings.dnd && settings.dnd.enabled === false) return;
    if ((settings.encounterSettings || {}).enabled === false) return;
    if (st.encounter && st.encounter.active) return;
    if (isPlainObject((getSwipeData(msg) || {}).fightStart)) return;                 // RV-9: once per swipe
    if (!immShouldEngage(textOf(msg.content))) return;
    if (cfg.autoEngage === 'turnbased') {
        if (settings.dnd && settings.dnd.enabled === false) return;   // turn-based fights live under D&D
        // RV-9: the window belongs to this reply and swipe; the ledger's sync opens it (fight_engaged) and follows the swipe
        await writeRecord(chatId, msg, { fightStart: { kind: 'turn', at: Date.now() } });
        setStatus(chatId, 'ok', 'A fight just started. Opening the turn-based fight window.');
        return;
    }
    // tried once per swipe, even when the setup finds nothing to fight; the setup lands in this record when it comes back
    await writeRecord(chatId, msg, { fightStart: { kind: 'immersive', at: Date.now(), setup: null } });
    immBusy.add(chatId);
    pushState(chatId).catch(() => {});
    immStart(chatId, '', { msgId: msg.id, swipeId: msg.swipe_id ?? 0 })
        .then(async (imm) => {
            if (!imm) return;                                          // RV-9: that reply was swiped or deleted meanwhile
            toFrontend({ type: 'fight_engaged', chatId, mode: 'immersive' });
            try { toast.info(`A fight started: ${immLiving(imm, 'enemy').map(c => c.name).join(', ')}. The side panel is tracking it.`); } catch { /* optional */ }
        })
        .catch(e => setStatus(chatId, 'warning', `A fight seemed to start, but it could not be tracked: ${e?.message || e}`))
        .finally(() => { immBusy.delete(chatId); pushState(chatId).catch(() => {}); });
}

/**
 * Has the fight resolved itself? 'victory' (every enemy down or gone, at least one down),
 * 'escaped' (every enemy gone, none down), 'defeat' (your whole side down), 'fled' (you got away).
 */
function immOutcome(imm) {
    if (!imm || !Array.isArray(imm.combatants)) return null;
    const enemies = imm.combatants.filter(c => c.side === 'enemy');
    const allies = imm.combatants.filter(c => c.side === 'ally');
    if (!enemies.length) return null;
    const me = allies.find(c => c.isPlayer);
    if (me && me.left && !me.down) return 'fled';
    if (!enemies.some(c => !c.down && !c.left)) return enemies.some(c => c.down) ? 'victory' : enemies.every(c => c.spared) ? 'spared' : 'escaped';
    if (allies.length && allies.every(c => c.down || c.left)) return 'defeat';
    return null;
}

/** The panel payload. Hidden plans never leave the backend. */
function immPanel(st) {
    if (!st || !isPlainObject(st.immersive) || !Array.isArray(st.immersive.combatants)) return null;
    const imm = st.immersive;
    const cfg = immCfg();
    const rules = immRules();
    const pend = isPlainObject(imm.pending) ? imm.pending : {};
    return {
        active: !!imm.active, round: imm.round || 0, environment: imm.environment || null, startedAt: imm.startedAt || 0,
        outcome: imm.outcome || immOutcome(imm),
        rules: { style: rules.style, styleLabel: IMM_STYLE_LABEL[rules.style], difficulty: rules.difficulty, difficultyLabel: DIFFICULTY[rules.difficulty].label, fateDice: rules.fateDice, sides: rules.sides },
        track: { statuses: !!cfg.statuses, moves: !!cfg.moves, plans: !!cfg.plans },
        pending: { study: pend.study || null, exploit: isPlainObject(pend.exploit) ? { name: pend.exploit.name, text: pend.exploit.text } : null },
        dice: imm.dice && Array.isArray(imm.dice.rolls) ? { sides: imm.dice.sides, rolls: imm.dice.rolls } : null,
        combatants: (imm.combatants || []).map(c => ({
            name: c.name, side: c.side, isPlayer: !!c.isPlayer, down: !!c.down, left: !!c.left, note: c.note || null, level: c.level || null, spareable: !!c.spareable, spared: !!c.spared,
            pools: IMM_POOLS.map(p => {
                const pool = c.pools[p.id];
                if (!pool) return null;
                const pct = immPct(pool);
                return { id: p.id, label: p.label, cur: Math.round(pool.cur), max: pool.max, pct, src: pool.src, band: immBand(p.id, pct).name };
            }).filter(Boolean),
            statuses: (c.statuses || []).map(s => ({ name: s.name, replies: immRepliesFor(imm, s.since), fresh: Number(s.since) === Number(imm.round) && imm.round > 0 })),
            did: c.did || null,
            tell: c.side === 'enemy' && !c.down && !c.left ? (c.tell || null) : null,
            intel: (c.intel || []).map(f => ({ kind: f.kind, text: f.text }))
        })),
        changes: Array.isArray(imm.lastChanges) ? imm.lastChanges : [],
        last: Array.isArray(imm.lastLines) ? imm.lastLines : [],
        log: (Array.isArray(imm.log) ? imm.log : []).map(e => ({ round: e.round, lines: e.lines || [] }))
    };
}

const IMM_SEED_SYSTEM = 'You set up a fight for a story that is already in progress. You reply with one JSON object and nothing else.';

/**
 * Seed the fight. One light call — no action menus, no dice: who is fighting, what shape they are
 * in, and what each enemy means to do first. It gets the engine core, the lore and the memory like
 * every other call here, so the pools it invents are on the scale the world actually uses.
 */
async function immBuildSeedPrompt(chatId, chat, framing) {
    const userName = await getUserName(chatId);
    const cfg = immCfg();
    const hud = isHmsChat(chatId, null, chat) ? parseHud(textOf(latestHudMessage(chat)?.content)) : null;
    let sys = `${IMM_SEED_SYSTEM}\n\nHere is the setting:\n<setting>\n${await encounterSetting(chatId)}\n</setting>\n\n`;
    const engine = hud ? await hmsEngineBlock(chatId, { renders: false }) : '';
    sys += engine;
    const scene = loreSceneTextFromEncounter(null, framing, hud);
    if (loreCfg().inCombat) sys += await buildLoreBlock(chatId, { chat, sceneText: scene, where: 'immersive fight' });
    if (memCfg().inCombat) sys += await buildMemoryBlock(chatId, { queryText: scene, where: 'immersive fight' });
    if (chapCfg().inFights) { const chB = chaptersBlock(await getChatState(chatId), userName, limitOf('chapters.fightBudget')); if (chB) sys += chB + '\n'; }
    if (!engine) {
        const ci = await encounterCharactersInfo(chatId);
        if (ci) sys += `<characters>\n${ci}</characters>\n\n`;
    }
    if (hud) sys += `${userName}'s current WORLD STATE (authoritative — use these exact values where they exist):\n${hud.lines.map(l => l.text).join('\n')}\n\n`;
    else sys += `About ${userName}:\n<persona>\n${(await personaText(chatId)) || `Name: ${userName}`}\n</persona>\n\n`;

    const msgs = [{ role: 'system', content: sys }];
    const depth = encHistoryDepth();
    for (const m of encHistoryMessages(chat, depth)) msgs.push(m);

    const pctx = combatPartyContext(await getChatState(chatId), chat);
    let ins = 'A fight is beginning, in the scene above.\n\n';
    if (pctx) ins += pctx + '\n';
    if (framing) ins += `${userName} describes it: "${framing}"\n\n`;
    const enemyExtra = [cfg.statuses ? '"status": []' : null, cfg.moves ? '"tell": "what an observant fighter can see them doing"' : null, cfg.plans ? '"plan": "what they really mean to do first — hidden from the player"' : null].filter(Boolean).join(', ');
    ins += `List every combatant — ${userName}, anyone fighting alongside them who is actually present, and every enemy actually present. Return ONLY:\n`;
    ins += `{\n  "environment": "one short line on where this is happening",\n  "allies": [\n    {"name": "${userName}", "hp": {"cur": X, "max": X}, "mp": {"cur": X, "max": X}, "stamina": {"cur": X, "max": X}${cfg.statuses ? ', "status": []' : ''}, "note": "one short line"}\n  ],\n  "enemies": [\n    {"name": "…", "hp": {"cur": X, "max": X}, "mp": {"cur": X, "max": X}, "stamina": {"cur": X, "max": X}${enemyExtra ? ', ' + enemyExtra : ''}, "note": "one short line on what they look like and how dangerous they seem"}\n  ]\n}\n\n`;
    ins += 'RULES:\n';
    ins += `- Scale every pool to this world's own rules and to the power gap between these fighters. A far stronger combatant gets far larger pools; the numbers are how the gap becomes real.\n`;
    if (hud && hudWorld(hud) === 'overlord') ins += `- This world runs on levels, and the level gap is physics. Give every combatant "level": their overall level on the 1\u2013100 scale; copy ${userName}'s from Overall Lvl in the WORLD STATE.\n`;
    ins += `- If the WORLD STATE above gives ${userName} an HP or MP value, copy it EXACTLY — do not rescale it, do not invent a different maximum.\n`;
    ins += `- Give everyone who tires a stamina pool, scaled to their condition and training; if the WORLD STATE prints ${userName}'s Stamina, copy it exactly. Omit it for anyone who never tires (the undead, constructs).\n`;
    ins += '- Omit a pool a combatant genuinely does not have (no MP for someone who cannot cast). Omit the key entirely; do not write 0.\n';
    ins += `- Everyone begins at full unless the story has already hurt them — a wound in the WORLD STATE or in the scene above means they start below maximum, and an effect already on them goes in "status".\n`;
    ins += `- Only people actually present. Never invent an enemy to make a fight; if nobody is fighting, return {"noCombat": true, "reason": "one short sentence"}.\n`;
    ins += '- Return ONLY the JSON object, no prose, no code fences.';
    msgs.push({ role: 'user', content: ins });
    return msgs;
}

async function immStart(chatId, framing = '', owner = null) {
    const st = await getChatState(chatId);
    if (immActive(st)) throw new Error('A fight is already being tracked.');
    if (st.encounter && st.encounter.active) throw new Error('A turn-based fight is already running. End it first.');
    const chat = await chatApi.getMessages(chatId);
    if (!owner && !ledgerAnchor(chat)) throw new Error('There is no scene to start a fight from yet.');      // a hand start follows a story reply (choice 1)
    const userName = await getUserName(chatId);
    let obj;
    if (chatId === SANDBOX_ID && sandbox && sandbox.mode !== 'live') {
        obj = sandboxImmSeed(sandbox.world, userName);        // the Test zone demo spends no tokens
    } else {
        const msgs = await immBuildSeedPrompt(chatId, chat, framing);
        const request = { messages: msgs, ...userOpt() };
        request.reasoning = { source: 'off' };
        const timeoutMs = encTimeoutSec() * 1000;
        const res = await quietCall(request, timeoutMs, typeof chatId !== 'undefined' ? chatId : null);
        obj = repairJSON(String(res?.content || '').replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi, ''));
    }
    if (!obj) throw new Error('The fight setup came back unreadable. Try again.');
    if (obj.noCombat) throw new Error(String(obj.reason || 'There is nothing to fight here.'));

    encDistinctNames([Array.isArray(obj.allies) ? obj.allies : [], Array.isArray(obj.enemies) ? obj.enemies : []],
        { keep: c => c.isPlayer === true || immKey(c.name) === immKey(userName) });                  // H2B-29: two "Goblin" are two fighters
    const combatants = [];
    for (const raw of (Array.isArray(obj.allies) ? obj.allies : [])) {
        const isPlayer = immKey(raw?.name) === immKey(userName) || raw?.isPlayer === true;
        if (isPlayer && combatants.some(c => c.isPlayer)) continue;
        const c = immNewCombatant(raw, { isPlayer, side: 'ally' });
        if (c && !combatants.some(x => x.key === c.key)) combatants.push(c);
    }
    for (const raw of (Array.isArray(obj.enemies) ? obj.enemies : [])) {
        const c = immNewCombatant(raw, { side: 'enemy' });
        if (c && !combatants.some(x => x.key === c.key)) combatants.push(c);
    }
    if (!combatants.some(c => c.isPlayer)) {
        combatants.unshift({ key: immKey(userName), name: userName, side: 'ally', isPlayer: true, pools: {}, down: false, left: false, note: null, statuses: [], did: null, tell: null, plan: null, intel: [], at: Date.now() });
    }
    if (!combatants.some(c => c.side === 'enemy')) throw new Error('No enemies were found in the scene.');

    const imm = { active: true, startedAt: Date.now(), round: 0, environment: immText(obj.environment, 200), combatants, lastChanges: [], lastLines: [], log: [], pending: null, dice: null };
    const hud = isHmsChat(chatId, null, chat) ? parseHud(textOf(latestHudMessage(chat)?.content)) : null;
    imm.world = hud ? hudWorld(hud) : null;   // some worlds fight their own way (Undertale's MERCY)
    if (imm.world === 'overlord') {                // the HUD's own level wins
        const ov = worldOverlord(chatId, worldLines(hud));
        const me = combatants.find(c => c.isPlayer);
        if (me && ov.overall) me.level = ov.overall;
    }
    immApplyHud(imm, hud);
    // Where the story clock stood when the fight began. A HUD that later reads EARLIER than this
    // is a rewind — Return by Death, or any engine's own reset — and the fight never happened.
    try { const c = hud ? hmsClock(hud) : null; imm.startClock = c && c.dated ? c.minutes : null; } catch { imm.startClock = null; }
    const fresh = await getChatState(chatId);                 // the call took a while; re-check
    if (immActive(fresh) || (fresh.encounter && fresh.encounter.active)) throw new Error('Another fight started while this one was being set up.');
    // The fight is kept with the reply it follows (choice 1) and folded in by the ledger (225): a fight a reply started, in that
    // reply's own swipe record (RV-9: if it was swiped or deleted during the call, the fight is not live); one started by hand,
    // as a hand op on the newest story reply.
    const now = await chatApi.getMessages(chatId);
    if (owner) {
        const m = now.find(x => x.id === owner.msgId);
        if (!m || (Array.isArray(m.swipes) && owner.swipeId >= m.swipes.length)) return null;
        const view = (m.swipe_id ?? 0) === owner.swipeId ? m : swipeView(m, owner.swipeId);
        const rec = getSwipeData(view) || {};
        if (!(await writeRecord(chatId, view, { fightStart: { ...(isPlainObject(rec.fightStart) ? rec.fightStart : {}), kind: 'immersive', setup: imm } }))) return null;
        await ledgerSync(chatId, 'hand');
    } else {
        const a = ledgerAnchor(now);
        if (!a) throw new Error('There is no scene to start a fight from yet.');         // the fight follows a story reply (choice 1)
        await fightOpAdd(chatId, { op: 'start', setup: imm }, a);
    }
    const live = await getChatState(chatId);
    if (!immActive(live) || live.immersive.startedAt !== imm.startedAt) return null;
    setStatus(chatId, 'ok', `Tracking a fight: ${immLiving(imm, 'enemy').map(c => c.name).join(', ')}. Keep playing in the chat.`);
    return live.immersive;
}

async function immEnd(chatId, why = 'ended') {
    const st = await getChatState(chatId);
    if (!immActive(st)) return;
    if (!(await fightOpAdd(chatId, { op: 'end' }))) return;
    setStatus(chatId, 'ok', `The fight is no longer being tracked (${why}).`);
}

/**
 * Auto-engage. Deliberately conservative: it fires only on an explicit fight opening in the most
 * recent reply, below the HUD, never on a mention of a past fight and never twice.
 */
const IMM_ENGAGE_RE = /\b(draws? (?:his|her|their|its) (?:sword|blade|weapon)|attacks? (?:you|him|her|them)|lunges? at|charges? (?:at|toward)|swings? at you|strikes? at you|raises? (?:his|her|their|its) (?:sword|blade|weapon|staff) at|the fight begins|combat begins|battle begins|opens? hostilities)\b/i;

function immShouldEngage(text) {
    const t = String(text || '');
    if (!t) return false;
    const below = (() => { const f = findHud(t); return f ? t.slice(f.bodyEnd) : t; })();
    return IMM_ENGAGE_RE.test(below);
}

// ── Test zone: an immersive fight in Demo mode, scripted, spending no tokens ──

function sandboxImmSeed(world, userName) {
    const me = (x) => ({ name: userName, ...x });
    switch (world) {
        case 'overlord': return {
            environment: 'The Sixth Floor amphitheatre, sand churned by the intruders',
            allies: [me({ hp: { cur: 2050, max: 2050 }, mp: { cur: 1200, max: 1200 }, note: 'Undead — never tires' }), { name: 'Albedo', hp: { cur: 9800, max: 9800 }, mp: { cur: 3000, max: 3000 }, stamina: { cur: 500, max: 500 }, note: 'Guardian Overseer, halberd drawn' }],
            enemies: [{ name: 'Worker Warrior', hp: { cur: 420, max: 420 }, stamina: { cur: 150, max: 150 }, tell: 'He shifts his weight onto his back foot', plan: 'Charge the Overlord while the priest casts', note: 'An adamantite-plated intruder, far out of his depth' },
                { name: 'Worker Priest', hp: { cur: 300, max: 300 }, mp: { cur: 220, max: 220 }, stamina: { cur: 90, max: 90 }, tell: 'Her lips move in a whispered chant', plan: 'Shield the warrior, then run', note: 'Clutching a holy symbol' }]
        };
        case 'cote': return {
            environment: 'The special-building rooftop, out of the cameras\u2019 sight',
            allies: [me({ hp: { cur: 100, max: 100 }, stamina: { cur: 100, max: 100 }, note: 'Cornered, back to the railing' })],
            enemies: [{ name: 'Albert Yamada', hp: { cur: 160, max: 160 }, stamina: { cur: 140, max: 140 }, tell: 'He squares up and says nothing', plan: 'Pin you against the railing', note: 'Huge, silent — Ry\u016Bun\u2019s enforcer' }]
        };
        case 'classic': return {
            environment: 'The Gilded Stoat, tables going over',
            allies: [me({ hp: { cur: 100, max: 100 }, stamina: { cur: 100, max: 100 } }), { name: 'Mira', hp: { cur: 90, max: 90 }, stamina: { cur: 100, max: 100 }, note: 'Ranger, knife out' }],
            enemies: [{ name: 'Tavern Brawler', hp: { cur: 80, max: 80 }, stamina: { cur: 90, max: 90 }, tell: 'He grabs a bottle by the neck', plan: 'Break the bottle over your head', note: 'Big, drunk, angry' }]
        };
        case 'mushoku': return {
            environment: 'The road below Buena Village, where the wheat gives way to forest',
            allies: [me({ hp: { cur: 60, max: 60 }, mp: { cur: 900, max: 900 }, stamina: { cur: 50, max: 50 }, note: 'Seven years old; the mana of a court mage' }), { name: 'Paul Greyrat', hp: { cur: 400, max: 400 }, stamina: { cur: 300, max: 300 }, note: 'Sword King-level swordsman, blade already out' }],
            enemies: [{ name: 'Bandit swordsman', hp: { cur: 120, max: 120 }, stamina: { cur: 100, max: 100 }, tell: 'He glances at the smallest target', plan: 'Take the child as a hostage', note: 'Deserter, Water God style at Beginner rank' },
                { name: 'Bandit mage', hp: { cur: 80, max: 80 }, mp: { cur: 120, max: 120 }, stamina: { cur: 60, max: 60 }, tell: 'His lips move in a long chant', plan: 'Burn the cart with a Fireball', note: 'A chanting caster \u2014 slow' }]
        };
        case 'undertale': return {
            environment: 'Snowdin Forest, a clearing of blue-lit snow',
            allies: [me({ hp: { cur: 24, max: 24 }, stamina: { cur: 40, max: 40 }, note: 'LV 2 \u2014 a SOUL full of determination' })],
            enemies: [{ name: 'Snowdrake', hp: { cur: 74, max: 74 }, stamina: { cur: 40, max: 40 }, tell: 'It rehearses a pun under its breath', plan: 'Make you laugh, then hit you with ice', note: 'A teenage bird monster who wants to be a comedian' }]
        };
        case 'darksouls': return {
            environment: 'The Undead Burg, a rain-slick rampart',
            allies: [me({ hp: { cur: 780, max: 780 }, stamina: { cur: 110, max: 110 }, note: 'Chosen Undead, Longsword +5' }), { name: 'Solaire of Astora', hp: { cur: 900, max: 900 }, stamina: { cur: 130, max: 130 }, note: 'Summoned in golden light' }],
            enemies: [{ name: 'Hollow Soldier', hp: { cur: 220, max: 220 }, stamina: { cur: 80, max: 80 }, tell: 'He raises his shield and waits for you to swing', plan: 'Bait a swing, then riposte', note: 'Rusted armour, a broken sword' },
                { name: 'Undead Knight', hp: { cur: 420, max: 420 }, stamina: { cur: 100, max: 100 }, tell: 'He winds up a heavy overhead', plan: 'Crush whoever runs out of stamina first', note: 'A greatsword taller than he is' }]
        };
        case 'skyrim': return {
            environment: 'Bleak Falls Barrow, the burial hall',
            allies: [me({ hp: { cur: 270, max: 270 }, mp: { cur: 110, max: 110 }, stamina: { cur: 230, max: 230 }, note: 'Dragonborn, steel sword' }), { name: 'Lydia', hp: { cur: 300, max: 300 }, stamina: { cur: 250, max: 250 }, note: 'Housecarl, shield raised' }],
            enemies: [{ name: 'Draugr Wight', hp: { cur: 180, max: 180 }, stamina: { cur: 150, max: 150 }, tell: 'Blue light flares in its eyes', plan: 'Shout you off your feet', note: 'An ancient Nord corpse in iron armour' }]
        };
        case 'tensura': return {
            environment: 'The palisade of the goblin village, torches burning low',
            allies: [me({ hp: { cur: 140, max: 140 }, mp: { cur: 90, max: 90 }, stamina: { cur: 110, max: 110 }, note: 'Hobgoblin, D Rank, a short spear' }), { name: 'Rigurd', hp: { cur: 180, max: 180 }, stamina: { cur: 130, max: 130 }, note: 'Village chief, a club in both hands' }],
            enemies: [{ name: 'Direwolf Leader', hp: { cur: 220, max: 220 }, stamina: { cur: 160, max: 160 }, tell: 'It looks past you, at the gap in the wall', plan: 'Send the pack round and take the gate', note: 'C Rank, a star-shaped mark on its brow' },
                { name: 'Direwolf', hp: { cur: 90, max: 90 }, stamina: { cur: 110, max: 110 }, tell: 'It circles just outside the light', plan: 'Go for the torchbearer', note: 'D Rank, thin and quick' }]
        };
        default: return {
            environment: 'The forest edge below Roswaal Manor, dusk',
            allies: [me({ hp: { cur: 100, max: 100 }, stamina: { cur: 100, max: 100 } }), { name: 'Beatrice', hp: { cur: 300, max: 300 }, mp: { cur: 1000, max: 1000 }, stamina: { cur: 80, max: 80 }, note: 'Great Spirit of Yin \u2014 annoyed to be outdoors' }],
            enemies: [{ name: 'Urugarum Alpha', hp: { cur: 180, max: 180 }, stamina: { cur: 120, max: 120 }, tell: 'Its horn starts to glow', plan: 'Bite the weakest target and curse them', note: 'A horned mabeast, bigger than the rest' },
                { name: 'Urugarum', hp: { cur: 90, max: 90 }, stamina: { cur: 90, max: 90 }, tell: 'It circles to your left', plan: 'Flank while the alpha charges', note: 'Lean and hungry' }]
        };
    }
}

/** One scripted exchange, shaped like a real reply: the world's HUD, prose, and the hidden block. */
function sandboxImmReply(imm, userName) {
    const k = (Number(imm.round) || 0) + 1;
    const pend = isPlainObject(imm.pending) ? imm.pending : {};
    const report = [];
    const prose = [];
    for (const c of imm.combatants || []) {
        if (c.left) continue;
        const e = { name: c.name };
        const cut = (id, frac) => { const p = c.pools[id]; if (p) e[id] = Math.max(0, Math.round(p.cur - p.max * frac)); };
        if (c.side === 'enemy') {
            cut('hp', c.down ? 0 : 0.4); cut('stamina', 0.2); cut('mp', 0.25);
            const hpLeft = e.hp === undefined ? 1 : e.hp;
            e.down = hpLeft === 0;
            e.status = hpLeft === 0 ? [] : k === 1 ? ['Off-balance'] : ['Bleeding'];
            e.did = hpLeft === 0 ? 'went down hard' : k === 1 ? 'lunged and overreached' : 'pressed in despite the wound';
            if (hpLeft) { e.tell = k === 1 ? 'It favours its left side now' : 'It backs off, gathering itself'; e.plan = k === 1 ? 'Go for the throat' : 'Flee if hurt again'; }
            if (pend.study && immKey(pend.study) === c.key) e.learned = [{ kind: 'weakness', text: 'Its left side is slow to guard' }, { kind: 'intent', text: 'It will flee if badly hurt' }];
        } else {
            if (c.pools.hp && c.pools.hp.src !== 'hud') cut('hp', c.isPlayer ? 0.12 : 0.05);
            cut('stamina', 0.15); if (!c.isPlayer) cut('mp', 0.1);
            e.status = c.isPlayer && k >= 2 ? ['Winded'] : [];
            e.did = c.isPlayer ? (pend.exploit ? `struck at the opening: ${pend.exploit.text}` : 'traded blows and held the line') : 'covered your flank';
        }
        report.push(e);
    }
    prose.push(k === 1 ? 'Steel and teeth in the half-light. You give ground, then take it back.' : 'The exchange turns ugly and close. Something gives on the other side.');
    if (pend.study) prose.push(`You watch ${pend.study} between blows, reading how it moves.`);
    const block = { fight: report, characters: [], party: [], relations: [], contacts: [] };
    const lastHud = [...(sandbox.messages || [])].reverse().map(m => textOf(m.content)).find(t => findHud(t));
    let hudText = '';
    if (lastHud) {
        const f = findHud(lastHud);
        hudText = lastHud.slice(f.headStart, f.bodyEnd).trim();
        // The HUD owns the player's own pools: the engine prints the damage there.
        hudText = hudText.replace(/HP: ([\d,]+)\/([\d,]+)/, (m, a, b) => `HP: ${Math.max(0, Number(a.replace(/,/g, '')) - Math.round(Number(b.replace(/,/g, '')) * 0.06)).toLocaleString('en-US')}/${b}`)
            .replace(/MP: ([\d,]+)\/([\d,]+)/, (m, a, b) => `MP: ${Math.max(0, Number(a.replace(/,/g, '')) - 150).toLocaleString('en-US')}/${b}`);
        if (!/\*\*\*\s*$/.test(hudText)) hudText += '\n***';
        return `${hudText}\n${prose.join('\n\n')}` + tzBlock(block);
    }
    return prose.join('\n\n') + '\n\n```json\n' + JSON.stringify({ userStats: { stats: [{ name: 'Health', value: 80 }] }, infoBox: { location: imm.environment || 'The fight' }, fight: report }) + '\n```';
}

