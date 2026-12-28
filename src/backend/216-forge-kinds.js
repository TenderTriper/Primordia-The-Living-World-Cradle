// ───────────────────────────── The living world: the Forge's kinds of card (Wave 4I, task 119) ─────────────────────────────
// What a card can be: nine kinds, most in three sizes, 23 cards in all. The words are the approved ones (tasks/design/4i/blueprints.md, word
// for word; tests/regress/4i-forge-text.test.mjs compares them). A card of more than about FORGE_PART_TOKENS is written in parts, one call each:
//   forgeHeadings(kind, size)       the headings of a card in order, each with its share in tokens
//   forgePlan(kind, size)           those headings in parts of about the same length
//   forgeKindBlueprint(...)         the text of one part; 215 forgeMessages puts it into the call
// The cards of before (Small, Medium, Big) are 215's own.

const FORGE_PART_TOKENS = 4500;            // tokens of card one call is asked for, about
const FORGE_THINK = 4000;                  // room for thinking in every call: some models think whatever is asked (Q98-3)
const FORGE_KIND_SIZES = { lite: 'Lite', mid: 'Mid', full: 'Full' };
const FORGE_AT = { lite: 0, mid: 1, full: 2 };

/** The kinds: the lengths a card of each size may have (`band`) and what is aimed at (`aim`), in thousand tokens; `known`: from a story the model knows; `note`: what the call says of it. */
const FORGE_KINDS = {
    minor: {
        label: 'Minor canon', known: true, band: [[.3, 1], [1.5, 3], [3, 5]], aim: [.8, 2.1, 3.7],
        note: 'They come from a known story and turn up now and then. Spend the words on the voice and on what a narrator gets wrong; leave out what any reader of that story knows.'
    },
    standard: {
        label: 'Standard canon', known: true, band: [[1, 1.5], [3, 6], [6, 9]], aim: [1.25, 4.2, 6.8],
        note: 'They come from a known story and matter in it. Spend the words on what a narrator gets wrong, on the voice, and on how far their story has come.'
    },
    key: {
        label: 'Key character', known: true, band: [[2.5, 4], [6, 12], [12, 19]], aim: [2.8, 6.8, 13.5],
        note: 'They come from a known story and are in most scenes. Show their whole range, what they say against what they mean, and how they change step by step.'
    },
    cross: {
        label: 'Cross-world', known: true, band: [[2, 3.5], [6, 12], [12, 19]], aim: [2.5, 6.8, 13.5],
        note: 'They come from a known story and live in this world instead. Their character and voice came along; their place, their past here and their powers follow the rules of this world.'
    },
    original: {
        label: 'Original', known: false, band: [[2, 3.5], [7, 13], [13, 19.5]], aim: [2.4, 7.6, 14.5],
        note: 'They were made up for this story. Nobody knows them from anywhere, so the card must say everything a narrator needs.'
    },
    split: {
        label: 'Split personality', known: false, band: [[3, 5], [7, 13], [13, 19.5]], aim: [3.4, 8, 14.5],
        note: 'They were made up for this story: two people in one body, both awake, and either may speak in any scene. Keep the two apart under every heading that names both.'
    },
    complex: {
        label: 'Complex original', known: false, band: [[3, 5], [8, 14], [14, 19.5]], aim: [3.4, 8.8, 15.5],
        note: 'They were made up for this story and hide a great deal. Show each mask, what is under it, and the two ways their story can go.'
    },
    max: {
        label: 'Maximalist', known: false, band: [null, null, [20, 30]], aim: [null, null, 22.5],
        note: 'The whole story turns on this person. Every heading is written out, with more different things under it, never the same thing at greater length.'
    },
    ultimate: {
        label: 'Ultimate', known: false, band: [null, null, [30, 40]], aim: [null, null, 31.5],
        note: 'The whole story turns on this person, and no other lorebook entry is needed beside this card: the people around them and the rules they live by stand on it too.'
    },
};
const FORGE_KNOWN = ' You know them from the story they come from. The settled facts count more than that story, and where you are not sure of something in it, leave it out.';
const forgeKindOk = (kind, size) => typeof kind === 'string' && Object.hasOwn(FORGE_KINDS, kind) && Object.hasOwn(FORGE_KIND_SIZES, size) && !!FORGE_KINDS[kind].band[FORGE_AT[size]];
/** Kinds with a long list of their own: the spells and skills of somebody who has any, else their inner life. */
const forgeMagicKind = (kind) => kind === 'max' || kind === 'ultimate';
/** [least, most] tokens of a card. */
const forgeBand = (kind, size) => FORGE_KINDS[kind].band[FORGE_AT[size]].map(x => Math.round(x * 1000));

// ── numbers in words, and how many lines a share buys ──
const FORGE_NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const forgeCount = (n) => FORGE_NUMBERS[n] || String(n);
/** "four to six": how many entries of about `each` tokens fit in `tokens`, `min` at least. */
const forgeMany = (tokens, each, min = 1, max = 40) => { const mid = tokens / each, lo = Math.min(max, Math.max(min, Math.floor(mid * .9))), hi = Math.min(max, Math.max(lo, Math.ceil(mid * 1.1))); return lo === hi ? forgeCount(lo) : hi > 12 ? `${lo} to ${hi}` : `${forgeCount(lo)} to ${forgeCount(hi)}`; };

// ── the headings ── c: { kind, size, minor, magic, NAME, t (tokens of this heading), lite, big }
const forgeTwo = (c, line) => (c.kind === 'split' ? `{the name of the first}\n${line}\n{the name of the second}\n${line}` : line);
const forgeHalf = (c) => (c.kind === 'split' ? c.t / 2 : c.t);
const FORGE_SECTIONS = {
    'BASIC INFO': (c) => `Name: {full name}
Age: {number}
Birthday: {only when it is settled}
Gender: {…}
Race: {…}
Occupation: {…}
Affiliation: {house, group or place they belong to}
Family: {only settled ties, "mother: Name; brother: Name"}${FORGE_KINDS[c.kind].known ? '\nStands at: {the point of their own story this card is written for}' : ''}${c.minor ? `\n${forgeMinorLines('BASIC INFO')}` : ''}`,
    CORRECTIONS: (c) => `{${forgeMany(c.t, c.lite ? 32 : 45, 2)} lines, the most common mistake first. Each names in five words or fewer what narrators make of this person, then a dash, then what is true, as something they do or say}`,
    'TWO WORLDS': (c) => `Kept: {${forgeMany(c.t * .3, 30, 1)} things they brought along: a habit, a belief, a way of talking, somebody they miss}
New: {${forgeMany(c.t * .3, 30, 1)} things this world gave them: a place, work, a duty, something they had to learn}
Where it rubs: {${forgeMany(c.t * .4, 40, 1)} lines, each "Here {how this world does it}. They {what they do instead}, and {who notices}."}`,
    'THE TWO': (c) => `{two sentences for the narrator, to be read first: two people live in this body, and in every line it must be clear which of them speaks}
First: {the name this one goes by, and in one sentence what they want}
Second: {the same for the other}
Telling them apart: {for each, one sign that can be seen and one that can be heard}
The change: {what brings the other one forward, how fast it goes, what a bystander notices}
Shared: {${forgeMany(c.t * .25, 25, 1)} things both have: a memory, a skill, a person both would protect}
Kept from each other: {one or two things}`,
    MASKS: (c) => `{${forgeMany(c.t, c.lite ? 75 : 105, 2, 5)} masks, the outermost first, each in these four lines}
Mask: {what people meet}
Worn for: {who gets to see it, and what it gains them}
Under it: {what it hides}
Slips when: {something others can see happens, and what shows for a moment}`,
    APPEARANCE: (c) => (c.minor ? forgeMinorLines('APPEARANCE') : `Height: {…}
Build: {two or three words}
Hair: {colour, length, how it is worn}
Eyes: {colour, and what they give away}
Face: {${c.lite ? 'one line' : 'two lines: its features, and the look it falls into when nobody speaks to them'}}
Clothes: {the usual outfit, not today's${c.big ? '; then what they wear for work and for a feast' : ''}}
Marks: {${c.big ? 'two or three things' : 'one thing'} people remember}${c.lite ? '' : '\nBearing: {how they stand, walk and enter a room}'}${c.big ? '\nHands: {what their work has left on them}\nOther forms: {only if they have one: what it looks like and what brings it on}' : ''}`),
    IDENTITY: (c) => `{two ${c.lite ? 'sentences' : 'or three sentences'}: who they are to a stranger, and what that stranger gets wrong}`,
    MANNERISMS: (c) => (c.kind === 'split' ? `{for each of the two, by name: ${forgeMany(c.t / 2, 28, 2)} lines, one of them a thing the other never does}` : `{${forgeMany(c.t, 28, 3)} lines: a habit of the hands, one of the eyes or the voice, one that shows only under strain${c.big ? ', and what they do when they think, wait or lie' : ''}}`),
    PERSONALITY: (c) => {
        const t = forgeHalf(c), core = 'Core: {one sentence: what they want and what they will not give up for it}\nAt odds: {two sentences: the two things in them that do not fit together, and what others see of it}';
        if (c.lite) return forgeTwo(c, t < 450 ? `{one sentence: what drives them. Then ${forgeMany(t - 30, 45, 2, 6)} traits, each a line or two: "Trait: what it makes them do, and when it fails them."}`
            : `{one sentence: what drives them. Then ${forgeMany(t - 30, 95, 3, 8)} traits, each three or four sentences: "Trait: what it makes them do, how others see it, when it fails them, and a small moment that shows it."}`);
        if (!c.big) return forgeTwo(c, `${core}
{${forgeMany(t - 200, 120, 3, 9)} traits, each three or four sentences: "Trait: what it makes them do; how that looks from outside; when it fails them; a small moment that shows it."}
Under pressure: {what goes first, and what holds longest}
With nobody there: {what they do when no one can see}`);
        return forgeTwo(c, `${core}
Holds dear: {three things in order, and what they would give up the third for}
{${forgeMany(t - 420, 200, 3, 14)} traits, each a paragraph: "Trait: what it makes them do; how it looks to somebody who does not know them; when it fails them; one moment on an ordinary day, and one when it cost them something, with a line in quotes when they speak."}
Decides by: {what they weigh first, and what they forget to weigh}
Under pressure: {what goes first, and what holds longest}
With nobody there: {what they do when no one can see}
Laughs at: {what amuses them, and how one can tell}
Can be moved by: {what changes their mind, and what never does}`);
    },
    'SPEECH STYLE': (c) => {
        const lines = (t, each = 24) => forgeMany(t, each, 3, 24);
        if (c.lite) return forgeTwo(c, `{one line: pace, words, habit}\n${forgeHalf(c) > 280 ? '{two lines: how they talk to a stranger, and how to somebody close, with an example in quotes}\n' : ''}{${forgeMany(forgeHalf(c) - (forgeHalf(c) > 280 ? 110 : 25), 20, 3, 12)} lines they would say, in quotes, each fit for a different mood}`);
        const base = `Voice: {pace, words, what they avoid saying}
Signature tell: {one thing only they say or do, and how often: once a scene at most}`;
        if (!c.big) return forgeTwo(c, `${base}
To a stranger, to a friend, to somebody above them: {what changes in the voice, with an example in quotes for each}
{${lines(forgeHalf(c) - 210)} lines they would say, in quotes, the mood before each: at ease, teasing, angry, afraid, telling the truth, and others that fit them}`);
        return forgeTwo(c, `${base}
Words of their own: {${forgeMany(forgeHalf(c) * .1, 14, 3, 12)} words or turns of phrase they like, and two they never use}
To a stranger, to a friend, to somebody above them: {one line each: what changes in the voice, with an example in quotes}
When the voice breaks: {what they sound like when it matters too much, with one line in quotes, and how rare that is}
{${lines(forgeHalf(c) * .62, 30)} lines they would say, in quotes, the moment before each: at ease, teasing, angry, afraid, sorry, proud, lying, telling the truth, and others that fit them}`);
    },
    'SAID AND MEANT': (c) => `{${forgeMany(c.t, 30, 3, 24)} lines: "what they say" → what they mean by it}
{one line: how somebody who knows them well hears the difference}`,
    MOODS: (c) => forgeTwo(c, `{${forgeMany(forgeHalf(c), 75, 2, 12)} moods that fit them, such as at ease, glad, ashamed, angry, afraid, grieving, worn out, proud. For each: "Mood: what shows first; what the hands or the voice do; one line in quotes; what brings them back."}`),
    BEHAVIOR: (c) => {
        const n = forgeMany(forgeHalf(c), c.lite ? 42 : c.big ? 60 : 50, c.lite ? 3 : 4, 40), what = `"When {something others can see happens}: {what they do}. {what they say, in quotes, if they speak}"`;
        if (c.kind === 'split') return `{for each of the two, by name: ${n} lines, ${what}. At least two of them answer the same thing, each in their own way}`;
        return `{${n} lines: ${what}}${c.big ? '\n{Spread them: danger, kindness, an order, a lie, a stranger, a child, work, boredom, losing, winning, being thanked, being left out}' : ''}`;
    },
    BACKSTORY: (c) => `{${forgeMany(c.t, c.big ? 62 : 45, 3, 16)} lines, oldest first, each one event and what it left in them${c.big ? ': a habit, a fear, a debt, somebody they still look for' : ''}}`,
    'CURRENT ROLE': (c) => `{${c.big ? 'three or four' : 'two'} sentences: what fills their days, and who counts on them${c.big ? '; what an ordinary day looks like from waking to sleep' : ''}}`,
    GOALS: (c) => forgeTwo(c, `Now: {what they are working on, and the next step}
In the long run: {what they hope it leads to}${c.big ? '\nIn the way: {who or what, and what they mean to do about it}' : ''}
Would never: {what they will not do to get there}`),
    'LIKES AND DISLIKES': (c) => forgeTwo(c, `Likes: {${forgeMany(forgeHalf(c) * .5, 22, 2, 8)} things, each with what it makes them do}
Dislikes: {${forgeMany(forgeHalf(c) * .5, 22, 2, 8)} things, each with how one notices}`),
    'SEALED KNOWLEDGE': (c) => { const n = forgeMany(c.t * .5, 28, 1, 9); return `Knows: {${n} things${c.big ? ', each with who may hear it from them' : ''}}
Does not know: {${n} things, each something they would be wrong about${FORGE_KINDS[c.kind].known ? '; what comes later in their own story is unknown to them and belongs here' : ''}}`; },
    'DAY ONE GATE': (c) => `{one line: this is how things stood when the card was written; what the story has shown since then counts more}
True so far: {${forgeMany(c.t * .4, 26, 2, 8)} lines}
Not true yet: {${forgeMany(c.t * .6, 34, 2, 10)} lines: what a narrator would bring in too early, and what is so instead}`,
    RELATIONSHIPS: (c) => (c.big || c.size === 'mid'
        ? `{up to ${forgeCount(Math.min(12, Math.max(3, Math.round(c.t / (c.big ? 75 : 50)))))} people, the player first: "Name: how they feel, and what they do because of it."${c.big ? ' Two or three sentences each; also what they never say to them.' : ''}${c.kind === 'split' ? ' Where the two feel differently, both, by name.' : ''}}`
        : `{${forgeMany(c.t, 32, 2, 6)} lines, the player first: "Name: how they feel, and what they do because of it."}`),
    FEARS: (c) => forgeTwo(c, `{${forgeMany(forgeHalf(c), c.big ? 75 : 50, 2, 9)} lines: the fear, and how others can see that it is near${c.big ? '; where it comes from, and what helps' : ''}}`),
    ABILITIES: (c) => `{${forgeMany(c.t, c.lite ? 34 : c.big ? 55 : 45, c.lite ? 1 : 3, 12)} lines: what they can do, how well, and its limit or price}${c.kind === 'split' ? '\n{one line: what only one of the two can do}' : ''}${c.big ? '\nCannot: {two or three things people expect of them that they are bad at}' : ''}`,
    EQUIPMENT: (c) => `{${forgeMany(c.t, 32, 2, 12)} lines, only things they always have with them: "Thing: where it comes from, and what they use it for."}`,
    SPELLBOOK: (c) => `{one line: their school or tradition, what they are best at, and the highest rank they reach, spelled as this world spells them}
{the full list: as many spells and skills as this person really has, up to ${Math.round(c.t * .7 / 22 / 10) * 10}. For every school and rank a line "## School — Rank", and under it one line for each: "- Name — what it does, in twelve words or fewer." Those named in the settled facts or in the lorebook come first, word for word as they stand there. Add others only as far as this world's rules allow them to somebody like this}
Together: {two or three of them they use one after the other, and for what}
Runs out: {what goes first when they do too much, and how it shows}`,
    'INNER LIFE': (c) => `What they tell themselves: {${forgeMany(c.t * .2, 45, 3)} lines: the reason they give, and the real one}
Remembered when it is quiet: {${forgeMany(c.t * .22, 55, 3)} moments, one or two sentences each}
Told to nobody: {${forgeMany(c.t * .12, 50, 2)} things, and who comes closest to guessing}
Would say if they dared: {${forgeMany(c.t * .14, 40, 3)} lines in quotes, and to whom}
How they quarrel, and how they make up: {${forgeMany(c.t * .12, 55, 3)} sentences}
Changed their mind about: {${forgeMany(c.t * .1, 50, 2)} things, and what did it}
Still working out: {one or two questions about themselves they cannot answer}`,
    'ARC EVOLUTION': (c) => (c.lite ? '{two lines, "First:" and "Later:": how they change if the story stays with them, each with the kind of event that causes it}'
        : c.big ? `Always: {two or three things that stay the same}
{${forgeMany(c.t - 50, 75, 3, 6)} steps in order, "Early:" to "Late:", each with the event that causes it, what they do from then on, and whom they see differently}`
            : '{three lines, "Early:", "Middle:", "Late:": how they change if the story stays with them, each with the kind of event that causes it}'),
    GATE: (c) => forgeGateText(c),
    'GROWING UP': () => `{one sentence: what stays the same in this person at every age}
{one line: the stage is read from the date in the story, never from what a scene needs}
{every stage of the list below, in this form}
STAGE {letter} — {ages and dates from the list}
Voice: {how they talk at this age, with one line in quotes}
Behaviour: {what fills their day, and how they ask for something}
Capability: {what they can and cannot do yet}
${FORGE_MINOR_LOOKS.filter(x => x.stage).map(x => `${x.label}: {${x.ask}}`).join('\n')}
What comes online: {one new thing this stage brings}

Stages to write:
{stages}

The phases of the gated block are about trust, courage, a duty or a skill, and no phase starts because of a birthday.`,
    'THEIR CIRCLE': (c) => `{up to ${forgeCount(Math.min(12, Math.round(c.t * .75 / 135)))} people of the settled facts and the story, the closest first, each a short paragraph: "Name: who they are; how the two talk with each other; what this one wants from them; what they are like in a scene together."}
KEY PAIRINGS
{up to ${forgeCount(Math.min(12, Math.round(c.t * .18 / 34)))} lines, each on two of those people: "Name & Name: how the two get on, and what it does to a room."}
In company: {two or three sentences: whom they watch, where they stand, when they speak up}`,
    BONDS: (c) => `{one line: a bond grows by what is done in the story, one step at a time, and a step can be lost}
{up to ${forgeCount(Math.min(8, Math.round((c.t - 40) / 180)))} bonds, the one with the player first, each in these lines}
Bond: {with whom, and ${c.minor ? 'whether it is one of family, friendship, trust, learning or duty' : 'of what kind'}}
First sign: {what they do that they do not do for others}
Grows when: {${forgeCount(3)} events that can be seen, each harder than the one before}
Opens up: {what they tell, teach or allow only from there on, with one line in quotes}
Breaks when: {what undoes it, and what it takes to begin again}`,
    'WORLD RULES': (c) => `{up to ${forgeCount(Math.round(c.t / 45 / 5) * 5)} lines, only rules that touch this person, taken from the lorebook and the settled facts and never made up: "Rule: what it is; so they {what they do, or cannot do, because of it}."}`,
    TRIVIA: (c) => `{${forgeMany(c.t, 28, 2, 12)} small true things a narrator can use in a quiet scene}`,
};

/** How many phases come after phase 0; the Complex original's last one is a fork of two. */
const forgePhases = (kind, size) => (size === 'mid' ? 3 : kind === 'max' ? 7 : kind === 'ultimate' ? 8 : 5);
const forgeGateLength = (kind, size) => 380 + (forgePhases(kind, size) + (kind === 'complex' ? 1 : 0)) * (size === 'mid' ? 170 : 350);
/** The gated block. */
function forgeGateText(c) {
    const last = forgePhases(c.kind, c.size), fork = c.kind === 'complex', nums = Array.from({ length: last + 1 }, (_, i) => String(i));
    const map = fork ? [...nums.slice(0, -1), `${last}A or ${last}B`] : nums, middle = nums.slice(2, fork ? -1 : undefined);
    const names = (list) => (list.length < 2 ? `PHASE ${list[0]}` : `PHASE ${list.slice(0, -1).join(', PHASE ')} and PHASE ${list[list.length - 1]}`);
    return `{one line: this block is for reference. The person starts in Phase 0; a later phase counts only after its trigger was seen in the story}
{one sentence: the change this block is about. Then "Play:" and how to show it, a little at a time}

Hard rules:
{four or five lines that say: phases follow the map and never skip; one scene never moves more than one phase; each step is an event that costs somebody something, never time passed or kind words alone; a step can be lost again; after the last phase nothing grows further}

PERSISTENT TRAITS
{two or three lines that stay true in every phase}

PHASE MAP: ${map.join(' → ')}

PHASE 0 — {name}
Where they are: {how they act now}
What it sounds like: {one line, in quotes}

PHASE 1 — {name}
Trigger: {one event that can be seen in the story, and what falls just short of it}
Behavioral shift: {what they do now that they did not before}
${c.big ? 'Relationship shift: {whom they see differently, and how it shows}\nNew pattern: {a habit they did not have before, and when it shows}\nWhat it sounds like: {one line, in quotes}\n' : ''}What does NOT change: {what stays}
${c.big ? 'What still bites: {what is left of the old, and when it comes back for a moment}\n' : ''}The trap: {how a narrator would overdo this phase}

{${names(middle)} in the same lines. Each needs a harder event than the one before}
${fork ? `
PHASE ${last}A — {name: the way on which they lay a mask down for good}
{the same lines}

PHASE ${last}B — {name: the way on which the mask becomes who they are}
{the same lines. Only one of the two ever happens; what they did in Phase ${last - 1} decides which}
` : ''}
REVERSAL AND DECAY
{${c.big ? 'three or four' : 'two or three'} lines: what throws them back a phase, and what wins it back}

CROSS-REFERENCES
{one line for each person or thing the phases need, or "none"}`;
}

// ── which headings, and how long ──
const FORGE_LITE = { 'BASIC INFO': 60, APPEARANCE: 130, IDENTITY: 75, PERSONALITY: 760, 'SPEECH STYLE': 400, BEHAVIOR: 500, RELATIONSHIPS: 180, 'SEALED KNOWLEDGE': 140, ABILITIES: 150, 'ARC EVOLUTION': 95 };
const FORGE_MID = { 'BASIC INFO': 70, APPEARANCE: 200, IDENTITY: 120, MANNERISMS: 200, PERSONALITY: 1500, 'SPEECH STYLE': 800, BEHAVIOR: 880, BACKSTORY: 430, 'CURRENT ROLE': 130, GOALS: 130, 'LIKES AND DISLIKES': 160, 'SEALED KNOWLEDGE': 200, RELATIONSHIPS: 430, FEARS: 260, ABILITIES: 300, EQUIPMENT: 120, GATE: 1600, TRIVIA: 130 };
const FORGE_FULL = { 'BASIC INFO': 75, APPEARANCE: 460, IDENTITY: 150, MANNERISMS: 300, PERSONALITY: 2700, 'SPEECH STYLE': 1300, 'SAID AND MEANT': 580, MOODS: 780, BEHAVIOR: 1420, BACKSTORY: 800, 'CURRENT ROLE': 200, GOALS: 200, 'LIKES AND DISLIKES': 250, 'SEALED KNOWLEDGE': 300, 'DAY ONE GATE': 300, RELATIONSHIPS: 800, FEARS: 500, ABILITIES: 500, EQUIPMENT: 200, GATE: 2600, TRIVIA: 250 };
const FORGE_MAX = { ...FORGE_FULL, APPEARANCE: 600, MANNERISMS: 400, PERSONALITY: 3500, 'SPEECH STYLE': 1900, 'SAID AND MEANT': 900, MOODS: 1300, BEHAVIOR: 2700, BACKSTORY: 1100, 'CURRENT ROLE': 250, GOALS: 250, 'LIKES AND DISLIKES': 300, 'SEALED KNOWLEDGE': 450, 'DAY ONE GATE': 450, RELATIONSHIPS: 1000, FEARS: 700, ABILITIES: 700, POWERS: 2700, EQUIPMENT: 400, GATE: 3600, TRIVIA: 350 };
const FORGE_ULTIMATE = { ...FORGE_MAX, 'SPEECH STYLE': 2100, MOODS: 1500, BEHAVIOR: 3100, BACKSTORY: 1400, RELATIONSHIPS: 1200, 'THEIR CIRCLE': 2700, BONDS: 1500, FEARS: 850, ABILITIES: 850, POWERS: 3200, EQUIPMENT: 500, 'WORLD RULES': 1500, GATE: 4100 };
const FORGE_ORDER = ['BASIC INFO', 'CORRECTIONS', 'TWO WORLDS', 'THE TWO', 'MASKS', 'APPEARANCE', 'IDENTITY', 'MANNERISMS', 'PERSONALITY', 'SPEECH STYLE', 'SAID AND MEANT', 'MOODS', 'BEHAVIOR', 'BACKSTORY', 'CURRENT ROLE', 'GOALS', 'LIKES AND DISLIKES', 'SEALED KNOWLEDGE', 'DAY ONE GATE',
    'RELATIONSHIPS', 'THEIR CIRCLE', 'BONDS', 'FEARS', 'ABILITIES', 'SPELLBOOK', 'INNER LIFE', 'EQUIPMENT', 'WORLD RULES', 'ARC EVOLUTION', 'GATE', 'GROWING UP', 'TRIVIA'];

/** The headings of a card with the tokens of each: [{ id, t }], in order. */
function forgeHeadings(kind, size, { minor = false, magic = true } = {}) {
    const K = FORGE_KINDS[kind], own = { ...(size === 'lite' ? FORGE_LITE : size === 'mid' ? FORGE_MID : kind === 'max' ? FORGE_MAX : kind === 'ultimate' ? FORGE_ULTIMATE : FORGE_FULL) };
    const take = (id, part) => { const t = Math.round(own.PERSONALITY * part); own.PERSONALITY -= t; own[id] = t; };
    if (own.POWERS) { own[magic ? 'SPELLBOOK' : 'INNER LIFE'] = own.POWERS; delete own.POWERS; }
    if (kind === 'cross') { take('CORRECTIONS', .15); take('TWO WORLDS', .25); } else if (K.known) take('CORRECTIONS', .25);
    if (kind === 'split') own['THE TWO'] = size === 'lite' ? 260 : size === 'mid' ? 380 : 480;
    if (kind === 'complex') own.MASKS = size === 'lite' ? 280 : size === 'mid' ? 480 : 600;
    if (own.GATE && (kind === 'minor' || kind === 'standard')) { own['ARC EVOLUTION'] = size === 'mid' ? 180 : 380; delete own.GATE; }
    const fixed = { 'BASIC INFO': own['BASIC INFO'] };
    if (own.GATE) fixed.GATE = forgeGateLength(kind, size);
    if (minor) { own.APPEARANCE = fixed.APPEARANCE = 45; fixed['BASIC INFO'] += 25; if (own.GATE) own['GROWING UP'] = fixed['GROWING UP'] = size === 'mid' ? 650 : 850; }
    // the rest is stretched or shrunk to what is aimed at
    const aim = K.aim[FORGE_AT[size]] * 1000, rest = Object.entries(own).filter(([id]) => !fixed[id]).reduce((s, [, t]) => s + t, 0), f = (aim - Object.values(fixed).reduce((s, t) => s + t, 0)) / rest;
    const round = (t) => (t < 100 ? Math.max(20, Math.round(t / 5) * 5) : Math.round(t / 10) * 10);
    return FORGE_ORDER.filter(id => own[id]).map(id => ({ id, t: round(fixed[id] || own[id] * f) }));
}

/** The card in parts of about the same length; neighbours stay together. */
function forgePlan(kind, size, o = {}) {
    const list = forgeHeadings(kind, size, o), n = Math.max(1, Math.ceil(FORGE_KINDS[kind].aim[FORGE_AT[size]] * 1000 / FORGE_PART_TOKENS)), sums = [0];
    for (const x of list) sums.push(sums[sums.length - 1] + x.t);
    // best[k][i]: the first i headings in k parts, with the least sum of squares; `from` is where the last of them begins
    const best = Array.from({ length: n + 1 }, () => Array(list.length + 1).fill(null));
    best[0][0] = { cost: 0 };
    for (let k = 1; k <= n; k++) for (let i = k; i <= list.length; i++) for (let j = k - 1; j < i; j++) {
        const cost = best[k - 1][j] ? best[k - 1][j].cost + (sums[i] - sums[j]) ** 2 : Infinity;
        if (cost < (best[k][i] ? best[k][i].cost : Infinity)) best[k][i] = { cost, from: j };
    }
    const out = [];
    for (let k = n, i = list.length; k > 0; i = best[k][i].from, k--) out.unshift(list.slice(best[k][i].from, i));
    return out;
}

const forgeHeading = (id, NAME) => (id === 'GATE' ? `[${NAME}] — gated progression` : `[${id}]`);
/** One part of a card as the call asks for it. */
function forgeKindBlueprint(kind, size, { minor = false, magic = true, name = 'THE NAME', part = 1, plan: P = null } = {}) {
    const parts = P || forgePlan(kind, size, { minor, magic }), NAME = name.toUpperCase();
    const body = parts[part - 1].map(({ id, t }) => `${forgeHeading(id, NAME)}\n${FORGE_SECTIONS[id]({ kind, size, minor, magic, NAME, t, lite: size === 'lite', big: size === 'full' })}`).join('\n\n');
    return (part === 1 ? `Keys: {names, comma between}\nTags: {2 to 5 words for sorting: role, place, group}\nSize: ${FORGE_KINDS[kind].label}, ${FORGE_KIND_SIZES[size]}\n\n` : '') + body;
}
