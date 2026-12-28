// Writes or renews the list of a standard map (src/backend/082-standard-<world>.js) from the owner's location books, which are not in the repository.
//   node tools/make-standard.mjs <world> <folder of the books> <pattern of their file names>
// Only names, joins and signs go into a list, never a text of a book. A list that is there stays as it is, with everything corrected by hand: places the books
// have and the list has not are added (with numbers of their own, after "first"), and the rest is only said: gone, or lying somewhere else now.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { loadBackend } from '../tests/harness/backend-host.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [world, folder, pattern] = process.argv.slice(2);
if (!world || !folder || !pattern) { console.log('make-standard.mjs <world> <folder of the books> <pattern of their file names>'); process.exit(1); }
const FILE = path.join(ROOT, `src/backend/082-standard-${world}.js`), CONST = `STANDARD_${world.toUpperCase()}`;

// ── the books as the backend reads them, and what the drawing makes of them ──
const entries = fs.readdirSync(folder).filter(f => new RegExp(pattern, 'i').test(f)).sort().flatMap(f => {
    const j = JSON.parse(fs.readFileSync(path.join(folder, f), 'utf8'));
    return (Array.isArray(j) ? j : Object.values(j.entries || j)).map(e => ({ key: e.key, content: e.content, comment: e.comment, enabled: e.enabled }));
});
const host = await loadBackend(), inBackend = (code) => vm.runInContext(code, host.ctx);
const A = JSON.parse(inBackend(`(() => { const a = atlasBuild(${JSON.stringify(entries)}); a.version = 'tool'; a.ix = new Map([...a.nodes.keys()].map((id, i) => [id, i]));
    const p = atlasPayload(a, null), later = new Set(mapFacts(a).later.map(n => a.ix.get(n.id))), said = [...a.nodes.values()];
    p.nodes.forEach((n, i) => { n.later = later.has(n.id); n.aka = (said[i].alts || []).filter(s => !atlasSeg(n.name).alts.includes(s)); const up = said[i].parent; n.key = said[i].id === lockKey((up === null ? '' : up + ' > ') + atlasNorm(n.name)) ? null : said[i].id; }); return JSON.stringify(p); })()`));
const parts = fs.readdirSync(path.join(ROOT, 'src/frontend')).filter(f => /^01[789]-map/.test(f)).sort().map(f => fs.readFileSync(path.join(ROOT, 'src/frontend', f), 'utf8')).join('');
const K = new Function(`${parts}\nreturn mapDrawing(() => ({ getContext: () => ({}) }));`)();
const by = new Map(A.nodes.map(n => [n.id, n])), size = (n) => 1 + n.children.reduce((s, c) => s + size(by.get(c)), 0);
const root = [...A.roots].sort((a, b) => size(by.get(b)) - size(by.get(a)))[0];
// the world the maps are drawn from: the place that shows the whole hand-laid map, which can lie in others ("The Six-Faced World → ... → The Human World")
const top = A.nodes.map(n => n.id).find(id => K.bookMap({ nodes: A.nodes, root: id, series: world }).whole(id)) ?? root, M = K.bookMap({ nodes: A.nodes, root: top, series: world });
const land = M.pictureOf(top) === 'land' ? M.landOf(top) : null, spots = new Map(land && land.hand ? land.places.filter(p => p.told).map(p => [p.id, p]) : []), U = land && land.hand ? land.u : 1;

// ── what a place is, by its name and what lies in it: a first word, for the eye to correct ──
const INDOOR = /room|hall|chamber|office|kitchen|cellar|quarters|suite|library|study|floor|stair|corridor|gallery|attic|\blab|nave|lobby|cell\b|cells|archive|parlou?r|bath/i;
const UNDER = /tomb|cave|cavern|dungeon|crypt|catacomb|under|depths|mine\b|mines|sewer|labyrinth|den\b|vault|cellar|pits?\b/i, HOMES = /village|town|city|hamlet|settlement|port\b|landing|\bford\b|harbou?r/i;
const ESTATE = /manor|mansion|estate|residence|villa|castle|domain|palace|fortress|academy|temple|monastery/i, CAMP = /\bcamp|outpost|waystation|caravan/i, WILD = /forest|grove|falls|mountain|hill|field|plain|lake|marsh|glen|valley|reach|ridge|peak|coast|isle|island|ruin|grounds|crater|desert|road|pass\b/i;
const little = (n) => {
    const kids = n.children.map(c => by.get(c)), said = `${n.name} ${n.kind} ${n.flags.join(' ')}`, rooms = kids.filter(k => INDOOR.test(k.name)).length * 2 > kids.length;
    if (UNDER.test(n.name)) return 'under';
    if (rooms) return 'house';
    if (CAMP.test(said)) return 'camp';
    if (HOMES.test(said) || kids.some(k => /\binn\b|tavern|smith|market|well\b/i.test(k.name))) return 'village';
    return ESTATE.test(said) ? 'estate' : WILD.test(said) ? 'wild' : 'village';
};
const NOTE_WORDS = /\b(north-?eastern|north-?western|south-?eastern|south-?western|north-?east|north-?west|south-?east|south-?west|northern|southern|eastern|western|north|south|east|west|border|frontier|coast|edge|last|outer|far|central|centre|center|heart|middle|forest|jungle|woods?|mountains?|plateau|peaks?|mining|barrow|falls|dunes?|desert|lake|river|canal|snow|ice|frozen|icy)\b/gi;
const noteOf = (n) => { const up = by.get(n.parent); return (up && up.notes[n.id]) || ''; };
const GROUND = ['sea', 'keep'], words = (g) => Object.entries(g || {}).map(([k, v]) => (GROUND.includes(k) ? `${k}${v}` : k)).join(' ');
const onLand = new Set(A.nodes.filter(n => M.pictureOf(n.id) === 'land' && !M.landOf(n.id).hand).flatMap(n => { const L = M.landOf(n.id); return [...L.regions, ...L.places].map(p => p.id); }));

const row = (n) => {
    const own = M.pictureOf(n.id), pic = own || (n.children.length ? little(n) : '-'), p = spots.get(n.id), note = onLand.has(n.id) ? [...new Set((noteOf(n).match(NOTE_WORDS) || []).map(q => q.toLowerCase()))].join(' ') : '';
    const more = [
        n.near.length && `near ${n.near.map(q => q.join('')).join(' ')}`, n.aka.length && `aka ${n.aka.join('; ')}`, n.level && `level ${n.level}`, n.floor !== null && `floor ${n.floor}`, n.ground && `ground ${words(n.ground)}`, note && `way ${note}`,
        p && `at ${Math.round(p.pos.x / U)} ${Math.round(p.pos.y / U)} ${p.region}${p.deep ? ' deep' : ''}${p.guess ? ' ?' : ''}`, n.stage && `stage ${n.stage.n} ${n.stage.of}`, n.later && 'later', n.generic && 'any', n.stub && 'listed', n.also.length && `also ${n.also.join(' ')}`, n.key && `id ${n.key}`,
        n.children.some(c => by.get(c).parent !== n.id) && `with ${n.children.filter(c => by.get(c).parent !== n.id).join(' ')}`
    ].filter(Boolean);
    const line = [`${n.id} ${n.name}`, `${n.tier} ${n.kind.toLowerCase()}`.trim(), p ? p.kind2 : M.kindOf(n.id), pic, ...more];
    for (const v of line) if (/[|\n`\\]|\$\{/.test(v)) throw Error(`this cannot stand in a list: ${v}`);
    return line.join('|');
};
const write = (list) => fs.writeFileSync(FILE, `\n// The standard map of this world: its places, see 082-standard.js. New places come in with tools/make-standard.mjs; the rest is corrected by hand.\nconst ${CONST} = \`${list}\`;\n`);

if (!fs.existsSync(FILE)) {
    const out = [`first ${A.nodes.length}`], put = (id, depth) => { const n = by.get(id); out.push(' '.repeat(depth) + row(n)); n.children.filter(c => by.get(c).parent === id).forEach(c => put(c, depth + 1)); };
    A.roots.forEach(r => put(r, 0));
    if (out.length !== A.nodes.length + 1) throw Error('a place stands nowhere');
    write(out.join('\n'));
    console.log(`${world}: ${A.nodes.length} places written, ${Math.round(fs.statSync(FILE).size / 1024)} KB`);
} else {
    // which places of the books the list knows: the backend lays the books over it, as it does for a chat
    const text = fs.readFileSync(FILE, 'utf8').match(/`([^`]*)`/)[1], lines = text.split('\n');
    const G = JSON.parse(inBackend(`(() => { const L = standardRead(${JSON.stringify(text)}), g = atlasBuild(${JSON.stringify(entries)}, L); return JSON.stringify([...g.nodes.values()].map(n => ({ id: n.id, name: n.name, std: n.std, said: n.said, parent: n.parent, up: n.parent === null ? null : g.nodes.get(n.parent).std }))); })()`));
    const gone = G.filter(n => n.std !== undefined && !n.said && !lines.some(l => l.trim().startsWith(`${n.std} `) && /\|listed\b/.test(l))), fresh = G.filter(n => n.std === undefined), num = new Map();
    let next = Math.max(...lines.map(l => Number((l.match(/^ *(\d+) /) || [])[1] ?? -1))) + 1;
    for (const n of fresh) {
        const up = n.up ?? num.get(n.parent), at = up === undefined ? -1 : lines.findIndex(l => l.trim().startsWith(`${up} `)), depth = at < 0 ? 0 : lines[at].search(/\S/) + 1, k = A.nodes.find(q => q.name === n.name);
        let end = at < 0 ? lines.length : at + 1; while (end < lines.length && lines[end].search(/\S/) >= depth) end++;
        num.set(n.id, next); lines.splice(end, 0, `${' '.repeat(depth)}${next} ${n.name}|${k ? `${`${k.tier} ${k.kind.toLowerCase()}`.trim()}|${M.kindOf(k.id)}|${k.children.length ? M.pictureOf(k.id) || little(k) : '-'}` : '0 |place|-'}`); next++;
    }
    if (fresh.length) write(lines.join('\n'));
    console.log(`${world}: ${fresh.length} places added${fresh.length ? `: ${fresh.map(n => n.name).join('; ')}` : ''}\n${gone.length} of the list have no entry in the books${gone.length ? `: ${gone.map(n => `${n.std} ${n.name}`).join('; ')}` : ''}`);
}
process.exit(0);
