// Baldur's Gate 3 (HMS Lite 2.7) support: detection, the world card's data, the card's rendering, and no change
// for the six other worlds whose HUD generators ship in the backend. Run from the repo root:  node tests/bg3-check.cjs
// Loads dist/backend.js in a VM with a stub spindle, the same way the panel's backend runs. Needs no network.
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..');

function loadBackend() {
    const src = fs.readFileSync(path.join(ROOT, 'dist/backend.js'), 'utf8');
    const names = ['parseHud', 'worldOf', 'worldLines', 'worldBg3', 'lorePool', 'atlasBuild', 'atlasLocate', 'atlasHereInfo', 'tzRZ', 'tzOV', 'tzCO', 'tzUT', 'tzDS', 'tzSK'];
    const mk = () => { const f = function () { return mk(); }; return new Proxy(f, { get: (t, k) => (k in t) ? t[k] : (k === Symbol.toPrimitive ? () => '' : mk()), apply: () => mk() }); };
    const ctx = { console: { log() {}, warn() {}, error() {}, info() {}, debug() {} }, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, spindle: mk(), process, Buffer, URL, TextEncoder, TextDecoder };
    ctx.globalThis = ctx; vm.createContext(ctx);
    vm.runInContext(src + '\n;globalThis.__exp={' + names.map(n => `${n}:(typeof ${n}!=="undefined"?${n}:undefined)`).join(',') + '};', ctx, { timeout: 30000 });
    return ctx.__exp;
}
const B = loadBackend();
// Cross-realm objects: compare as JSON so prototypes from the VM do not matter.
const plain = x => JSON.parse(JSON.stringify(x));

const hud = fs.readFileSync(path.join(__dirname, 'fixtures/bg3/hud_opening.txt'), 'utf8');
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('PASS', name); } catch (e) { fail++; console.log('FAIL', name, '-', e.message.split('\n')[0]); } };

t('the opening HUD is detected as bg3', () => assert.strictEqual(B.worldOf(B.worldLines(B.parseHud(hud))), 'bg3'));
const card = plain(B.worldBg3(null, B.worldLines(B.parseHud(hud))));
t('level, armour class, gold', () => { assert.strictEqual(card.level, 1); assert.strictEqual(card.ac, 12); assert.strictEqual(card.gold, 0); });
t('HP and XP pairs', () => { assert.deepStrictEqual(card.hp, { cur: 10, max: 10 }); assert.deepStrictEqual(card.xp, { cur: 0, max: 300 }); });
t('hit dice and inspiration', () => { assert.deepStrictEqual(card.hitDice, { cur: 1, max: 1 }); assert.deepStrictEqual(card.inspiration, { cur: 0, max: 1 }); });
t('act, canon, difficulty', () => { assert.strictEqual(card.arc, 'Act I · A1-01 "The Nautiloid"'); assert.strictEqual(card.canon, 'Keep'); assert.strictEqual(card.difficulty, 'Balanced'); });
t('tadpole, condition, standing', () => { assert.strictEqual(card.tadpole, 'Dormant'); assert.strictEqual(card.powers, 'none'); assert.strictEqual(card.condition, 'Healthy'); assert.match(card.standing, /^Githyanki/); });
t('optional rows absent in the opening', () => { assert.strictEqual(card.approval, null); assert.strictEqual(card.urge, null); assert.strictEqual(card.pacts, null); });

const mid = `### WORLD STATE ###\nDay: 14 | Date: 3 Kythorn, 1492 DR | Time: 21:05 (Evening) | Weather: Rain\n◆ Baldur's Gate → Lower City → Blighted Village\nArc: Act II · A2-03 "The Blighted Village"\nGame Mode: Canon Run | Canon: Change | Difficulty: Tactical | Narrative: Strict Agency\nRole: Tav · Level 4\nHealth: 38/44 | HP: 38/44 | AC: 16 | Level: 4 | XP: 2,700/6,500\nResources: Hit Dice — 3/4 | Inspiration — 1/1\nTadpole: Awakened | Powers: Mind Blast, Levitate | Call: Loud\nSupplies: Rations — 6 · Gold — 412 · Potions — 2\nApproval: Shadowheart 40 · Lae'zel -10\nDark Urge: Bloodlust 2/6\nPacts: Mephistopheles (Hellfire pact)\nStanding: Flaming Fist — Friendly\nCondition: Poisoned\n***`;
const midLines = B.worldLines(B.parseHud(mid));
const c2 = plain(B.worldBg3(null, midLines));
t('mid-game HUD is detected as bg3', () => assert.strictEqual(B.worldOf(midLines), 'bg3'));
t('mid-game HP and XP with thousands separators', () => { assert.deepStrictEqual(c2.hp, { cur: 38, max: 44 }); assert.deepStrictEqual(c2.xp, { cur: 2700, max: 6500 }); });
t('gold from a middle-dot supplies line', () => assert.strictEqual(c2.gold, 412));
t('approval, Dark Urge, pacts, condition', () => { assert.strictEqual(c2.approval, "Shadowheart 40 · Lae'zel -10"); assert.strictEqual(c2.urge, 'Bloodlust 2/6'); assert.strictEqual(c2.pacts, 'Mephistopheles (Hellfire pact)'); assert.strictEqual(c2.condition, 'Poisoned'); });
t('mid-game resources', () => { assert.deepStrictEqual(c2.hitDice, { cur: 3, max: 4 }); assert.deepStrictEqual(c2.inspiration, { cur: 1, max: 1 }); });
t('a lone Canon line is not enough to call it bg3', () => assert.strictEqual(B.worldOf(['Canon: Keep', 'Level: 3']), null));

const fixtures = { tzRZ: 'rezero', tzOV: 'overlord', tzCO: 'cote', tzUT: 'undertale', tzDS: 'darksouls', tzSK: 'skyrim' };
for (const [gen, id] of Object.entries(fixtures)) {
    t(`other world unchanged: ${id}`, () => {
        const txt = B[gen]('X', 'Y', 'Z', {});
        assert.strictEqual(B.worldOf(B.worldLines(B.parseHud(txt))), id);
    });
}

// The frontend card: run the real renderWorldCard source with a stub UI kit.
const fsrc = fs.readFileSync(path.join(ROOT, 'src/frontend/110-injuries-plot-worldcards.js'), 'utf8');
const start = fsrc.indexOf('    const loreNote = (text)');
const endMarker = "return section('worldcard', w.label, state.open, badge, ...out);\n    }";
const end = fsrc.indexOf(endMarker, start);
const h = (tag, props, ...kids) => ({ tag, props, dataset: {}, addEventListener() {}, kids: kids.flat(Infinity).filter(x => x != null && x !== false) });
const render = world => new Function('h', 'state', 'S', 'fmtNum', 'levelBar', 'ladderBar', 'section',
    fsrc.slice(start, end + endMarker.length).replace(/^    const loreNote/, 'const loreNote') + '\nreturn renderWorldCard();')
    (h, { open: {}, world }, () => ({ worldCard: true }), n => Number(n).toLocaleString('en-US'), (pct, tone) => ({ bar: Math.round(pct), tone }), (s, n) => ({ ladder: s, of: n }),
        (key, title, open, badge, ...items) => ({ section: key, title, badge, items }));
t('the BG3 card renders with its title and level badge', () => {
    const sec = plain(render({ id: 'bg3', label: "Baldur's Gate 3", ...card }));
    assert.strictEqual(sec.section, 'worldcard'); assert.strictEqual(sec.title, "Baldur's Gate 3"); assert.strictEqual(sec.badge, 'Level 1');
    const s = JSON.stringify(sec);
    for (const x of ['10 / 10', '0 / 300', 'Act I · A1-01', 'Keep', 'Balanced', 'Dormant', 'Healthy', 'Githyanki', 'Hit Dice 1 / 1', 'Inspiration 0 / 1']) assert.ok(s.includes(x), 'missing: ' + x);
    assert.ok(!s.includes('Dark Urge') && !s.includes('Pacts'), 'optional rows must not show in the opening');
});
t('the mid-game card shows urge, pacts, approval and a critical HP bar', () => {
    const s = JSON.stringify(plain(render({ id: 'bg3', label: "Baldur's Gate 3", ...c2 })));
    for (const x of ['Dark Urge', 'Bloodlust 2/6', 'Pacts', 'Mephistopheles', 'Approval', '38 / 44', '"tone":"ok"']) assert.ok(s.includes(x), 'missing: ' + x);
    const low = JSON.stringify(plain(render({ id: 'bg3', label: 'x', ...c2, hp: { cur: 3, max: 44 } })));
    assert.ok(low.includes('"tone":"critical"'), 'HP at or below a quarter should be critical');
});

// The world picker lists BG3, and the panel's version label matches spindle.json.
const fe = fs.readFileSync(path.join(ROOT, 'dist/frontend.js'), 'utf8');
t('world picker has the BG3 preset', () => assert.ok(/id: 'w-bg3', name: "Baldur's Gate 3/.test(fe)));
t('version label is 2.9.1-beta', () => assert.ok(/const RPGC_VERSION = '2\.9\.1-beta';/.test(fs.readFileSync(path.join(ROOT, 'dist/backend.js'), 'utf8'))));
t('spindle.json version is 2.9.1', () => assert.strictEqual(JSON.parse(fs.readFileSync(path.join(ROOT, 'spindle.json'), 'utf8')).version, '2.9.1'));

// The look: the Baldur's Gate 3 theme, its d20 clock face, and the mapping that picks them.
t('BG3 theme block exists and the preset uses it', () => {
    assert.ok(/\.rpgc\.theme-bg3, /.test(fe));
    assert.ok(/uiTheme: 'bg3'/.test(fe));
});
t('the d20 clock face is mapped to BG3 and listed in the settings', () => {
    assert.ok(/rezero: 'crystal', bg3: 'd20', mushoku/.test(fe));
    assert.ok(/\['d20', 'D20 \(Baldur\\'s Gate 3\)'\]/.test(fe) || /\['d20', 'D20 \(Baldur/.test(fe));
    assert.ok(/'bonfire', 'pixel', 'd20'\]/.test(fe));
});
t('the d20 face renders a 24-hour ring for each part of the day', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src/frontend/040-render-clock.js'), 'utf8');
    const a = src.indexOf('    const D20_LIGHT'), b = src.indexOf('    /** A stone sundial: by day');
    assert.ok(a > 0 && b > a, 'd20 source not found');
    const skyPart = m => { const hr = m / 60; return hr < 5 ? 'night' : hr < 7 ? 'dawn' : hr < 11 ? 'morning' : hr < 15 ? 'noon' : hr < 18 ? 'afternoon' : hr < 21 ? 'evening' : 'dusk'; };
    const P2 = (r, ang) => [(50 + r * Math.cos(ang)).toFixed(1), (50 + r * Math.sin(ang)).toFixed(1)];
    const d20Svg = new Function('skyPart', 'P2', src.slice(a, b) + '\nreturn d20Svg;')(skyPart, P2);
    for (const min of [120, 360, 780, 1320]) {
        const svg = d20Svg({ minute: min }, 'Time');
        assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'));
        assert.strictEqual((svg.match(/<circle/g) || []).length, 24);
    }
});

// The campaign timeline, read from the lorebook's CANON CLOCK entries.
const clocks = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/bg3/canon_clock.json'), 'utf8'));
const setPool = entries => B.lorePool.set('test-chat', { at: Date.now(), entries });
setPool(clocks);
const tlOpen = plain(B.worldBg3('test-chat', B.worldLines(B.parseHud(hud)))).timeline;
t('campaign: eight stations are the Sagas, Acts and Epilogue, in order', () => {
    assert.deepStrictEqual(tlOpen.stations.map(s => s.key), ['saga1', 'saga2', 'saga3', 'saga4', 'act1', 'act2', 'act3', 'epilogue']);
    assert.strictEqual(tlOpen.stations[0].year, 1368); assert.strictEqual(tlOpen.stations[4].year, 1492);
});
t('campaign: the opening is Act I, first event, nothing done', () => {
    assert.strictEqual(tlOpen.here, 'act1'); assert.strictEqual(tlOpen.now.code, 'A1-01');
    assert.deepStrictEqual(tlOpen.progress, { done: 0, of: 10 }); assert.strictEqual(tlOpen.year, 1492);
    assert.ok(tlOpen.stations.slice(0, 4).every(s => s.done) && tlOpen.stations[4].current);
});
t('campaign: event counts match the lorebook (Act I 10, Act II 7, Act III 11)', () => {
    const counts = Object.fromEntries(B.worldBg3('test-chat', B.worldLines(B.parseHud(hud))).timeline.stations.map(s => [s.key, s.count]));
    assert.strictEqual(counts.act1, 10);
    const act2 = plain(B.worldBg3('test-chat', B.worldLines(B.parseHud(hud.replace('Arc: Act I · A1-01 "The Nautiloid"', 'Arc: Act II · A2-03 "The Blighted Village"'))))).timeline;
    assert.strictEqual(act2.stations.find(s => s.key === 'act2').count, 7);
});
t('campaign: in Act II, the events before A2-03 are past and the Act I station is done', () => {
    const act2 = plain(B.worldBg3('test-chat', B.worldLines(B.parseHud(hud.replace('Arc: Act I · A1-01 "The Nautiloid"', 'Arc: Act II · A2-03 "The Blighted Village"'))))).timeline;
    assert.strictEqual(act2.here, 'act2'); assert.strictEqual(act2.now.code, 'A2-03');
    assert.deepStrictEqual(act2.progress, { done: 2, of: 7 });
    assert.deepStrictEqual(act2.events.map(e => e.state).slice(0, 4), ['past', 'past', 'now', 'next']);
    assert.ok(act2.stations.find(s => s.key === 'act1').done);
});
t('campaign: without the lorebook the track still shows, with no events', () => {
    setPool([]);
    const none = plain(B.worldBg3('empty-chat', B.worldLines(B.parseHud(hud)))).timeline;
    assert.strictEqual(none.stations.length, 8);
    assert.strictEqual(none.here, 'act1'); assert.strictEqual(none.stations[4].current, true);
    assert.deepStrictEqual(none.events, []); assert.strictEqual(none.now, null); assert.strictEqual(none.progress, null);
    setPool(clocks);
});
// The user's Act III save: the track must mark Act III, with Sagas I-IV and Act I-II done.
const hud3 = fs.readFileSync(path.join(__dirname, 'fixtures/bg3/hud_act3.txt'), 'utf8');
t('campaign: an Act III save marks Act III and the earlier stations done, with or without the lorebook', () => {
    setPool([]);
    const bare = plain(B.worldBg3('empty-chat', B.worldLines(B.parseHud(hud3)))).timeline;
    assert.strictEqual(bare.here, 'act3'); assert.strictEqual(bare.stations[6].current, true);
    assert.deepStrictEqual(bare.stations.map(s => s.done), [true, true, true, true, true, true, false, false]);
    assert.strictEqual(bare.year, 1492); assert.strictEqual(bare.eraName, "Act III · Baldur's Gate");
    setPool(clocks);
    const full = plain(B.worldBg3('test-chat', B.worldLines(B.parseHud(hud3)))).timeline;
    assert.strictEqual(full.stations[6].count, 11);
    assert.strictEqual(full.now.code, 'A3-01');
    assert.deepStrictEqual(full.progress, { done: 0, of: 11 });
});
t('the card shows the Campaign track and the Act\'s events', () => {
    const sec = JSON.stringify(plain(render({ id: 'bg3', label: "Baldur's Gate 3", ...card, timeline: tlOpen })));
    assert.ok(sec.includes('Campaign'), 'no Campaign heading');
    assert.ok(sec.includes('Act I · THE OUTLANDS · 10 events') || sec.includes('Act I'), 'no act label');
    assert.ok(sec.includes('rpgc-bg3-st now'), 'current station not marked');
    assert.ok(sec.includes('rpgc-bg3-ev now'), 'current event not marked');
});
// The Atlas: the BG3 location book (its trails) builds a graph and places the HUD's location in it.
const atlasEntries = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/bg3/atlas_entries.json'), 'utf8'));
const atlas = B.atlasBuild(atlasEntries);
t('atlas: the BG3 location book builds a graph', () => assert.ok(atlas && atlas.nodes.size > 100, 'expected 100+ places'));
t('atlas: Act II and Act III places are found from the HUD', () => {
    const a2 = plain(B.atlasLocate(atlas, ['Sword Coast', 'Chionthar Wilderness', 'Blighted Village']));
    assert.ok(a2 && a2.id.endsWith('blighted village') && a2.past.length === 0);
    const a3 = plain(B.atlasLocate(atlas, ['Faerûn', 'Sword Coast', "Baldur's Gate", 'Rivington', 'Town Crossroads']));
    assert.ok(a3 && /rivington/.test(a3.id), 'Rivington not found: ' + JSON.stringify(a3));
});
t('atlas: a place the book does not have is reported as past', () => {
    const a = plain(B.atlasLocate(atlas, ['Avernus', 'Nautiloid', 'Pod Chamber', 'Your Pod']));
    assert.deepStrictEqual(a.past, ['Pod Chamber', 'Your Pod']);
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
