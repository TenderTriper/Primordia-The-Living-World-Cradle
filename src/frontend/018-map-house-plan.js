
    // ── a house nobody has drawn, laid out from its list of rooms: a corridor with rooms on both sides, on every floor ──
    const ROOM_KINDS = [
        ['cell', /dungeon|cell|jail|captive/i], ['vault', /vault|treasury|secure|strong/i], ['kitchen', /kitchen/i], ['dining', /dining|banquet/i],
        ['bar', /\bbar\b|tavern|common room|taproom/i], ['baths', /bath/i],
        ['quest', /quest|board|reception(?! parlor)|public hall|dispensary|\bhall\b/i], ['train', /training|practice|combat|yard/i],
        ['library', /library|archive|records/i], ['parlor', /lounge|parlor|salon|tea|consult/i], ['work', /laborator|workshop|ritual|alchemy|magic/i],
        ['store', /storage|cellar|store|equipment/i], ['chapel', /chapel|sanctuary/i], ['bed', /suite|apartment|chamber|bedroom|guest ?room|'s room|private/i],
        ['beds', /quarters|dormitor|rooms/i], ['office', /office|council|meeting|class|lecture/i], ['blank', /./]
    ];
    const ROOM_SIZE = { quest: 1.5, bar: 1.35, train: 1.6, library: 1.2, dining: 1.2, court: 2.4, pool: 2.4, platform: 2.4, reading: 2, stage: 1.3, banquet: 1.4 };     // wider than the others
    const ROOM_FIRST = ['quest', 'bar', 'train', 'dining', 'kitchen'];                      // nearest to the front door
    const FLOOR_NAMES = ['Ground', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
    const FLOOR_ROOMS = 6;      // rooms on a floor, unless the book puts more on it
    const FLOOR_ADDED = 90;     // from here on: floors for the rooms that a chat adds to a house of a standard map
    /** [the floor's name, its short form for a button]. 0 is the ground floor, below 0 the basements, 50 the attic, 51 the roof. */
    const floorName = (f) => {
        if (f < 0) return f === -1 ? ['Basement', 'Basement'] : [`Basement ${-f}`, `B${-f}`];
        if (f === 50) return ['Attic', 'Attic'];
        if (f === 51) return ['Roof', 'Roof'];
        if (f >= FLOOR_ADDED) return f === FLOOR_ADDED ? ['Added rooms', 'Added'] : [`Added rooms ${f - FLOOR_ADDED + 1}`, `Added ${f - FLOOR_ADDED + 1}`];
        return FLOOR_NAMES[f] ? [`${FLOOR_NAMES[f]} floor`, FLOOR_NAMES[f]] : [`Floor ${f}`, String(f)];
    };

    /** The rooms of a house by floor: where the book puts them, else where rooms of their kind usually are. kids: [{ id, name, floor }]. */
    function houseFloors(kids) {
        const at = new Map(), on = (f) => { if (!at.has(f)) at.set(f, []); return at.get(f); };
        for (const k of kids) {
            const named = /\b(roof|rooftop)\b/i.test(k.name) ? 51 : /\b(attic|loft)\b/i.test(k.name) ? 50 : /\bbasement\b/i.test(k.name) ? -1 : null, floor = k.floor ?? named;
            const kind = k.as && Object.hasOwn(ROOM_FLOOR, k.as) ? k.as : wordKind(ROOM_KINDS, k.name), sure = Number.isFinite(floor);
            on(sure ? floor : /cell|vault|store/.test(kind) ? -1 : /bed|office|library|parlor/.test(kind) ? 1 : 0).push({ id: k.id, name: k.name, kind, sure });
        }
        // a full floor passes on the rooms that the book does not place, upwards; the first floor fills the ground floor first
        const pass = (from, to) => { const L = on(from), i = L.findLastIndex(r => !r.sure); if (i < 0) return false; on(to).push(L.splice(i, 1)[0]); return true; };
        while (on(-1).length > FLOOR_ROOMS + 2 && pass(-1, 0));
        while (on(0).length > FLOOR_ROOMS && pass(0, 1));
        while (on(1).length > FLOOR_ROOMS && on(0).length < FLOOR_ROOMS && pass(1, 0));
        for (let f = 1; f < 40 && on(f).length; f++) while (on(f).length > FLOOR_ROOMS && pass(f, f + 1));
        if (!on(0).length && on(1).length > 1) pass(1, 0);
        const place = (r) => (ROOM_FIRST.includes(r.kind) ? ROOM_FIRST.indexOf(r.kind) : 8);
        on(0).sort((p, q) => place(p) - place(q));
        return [...at].filter(([f, L]) => L.length || f === 0).sort((a, b) => a[0] - b[0]);
    }

    /** The names of the rooms of a floor, each a little below the middle of its room. */
    const roomNames = (floor) => floor.rooms.filter(r => r[0]).map(([n, x1, y1, x2, y2, , id]) => [floor.says ? floor.says(n) : n, (x1 + x2) / 2, (y1 + y2) / 2 + Math.min(4, (y2 - y1) * 0.26), 0, 0, 'name', 0, id]);
    /**
     * A house with every room at its spot, in metres round the middle: { floors, first, view, phone, names(floor), relief(floor, cam) }. A floor is
     * { floor (its number), name, short, rooms: [[name, x1, y1, x2, y2, kind, place id]], ... }; first is the one with the front door.
     */
    function houseLayout(house, o = {}) {
        if (house.hand) return handHouse(house.hand, o);
        if (house.std) return standardHouse(house);
        const seed = hash(house.name) % 997, byFloor = houseFloors(house.kids), most = Math.max(...byFloor.map(([, L]) => L.length));
        // rooms added to a house of a standard map get floors of their own: the others stay as they are
        const more = (house.more || []).map(k => ({ id: k.id, name: k.name, kind: wordKind(ROOM_KINDS, k.name) })), fit = Math.max(most, 4);
        for (let i = 0; i * fit < more.length; i++) byFloor.push([FLOOR_ADDED + i, more.slice(i * fit, (i + 1) * fit)]);
        const W = Math.max(34, Math.ceil((most + 1) / 2) * 15), X = W / 2, NORTH = -13, SOUTH = 14, HALL = 1.6;        // the corridor lies between -HALL and HALL
        const floors = byFloor.map(([f, L]) => {
            const rooms = [['', X - 7, NORTH, X, -HALL, f < 0 ? 'stairdown' : 'stair'], ['', -X, -HALL, X, HALL, 'cor']], doors = [[X - 3.5, -HALL]], north = [], south = [];
            const side = f === 0 ? 'NSSNSN' : 'NS';
            L.forEach((r, i) => (side[i % side.length] === 'N' ? north : south).push(r));
            const row = (list, x1, x2, y1, y2, door) => {
                const all = list.reduce((s, r) => s + (ROOM_SIZE[r.kind] || 1), 0);
                let x = x1;
                if (!list.length) rooms.push(['', x1, y1, x2, y2, 'blank']);
                for (const r of list) {
                    const e = x + (x2 - x1) * (ROOM_SIZE[r.kind] || 1) / all;
                    rooms.push([r.name, x, y1, e, y2, r.kind, r.id]);
                    doors.push([(x + e) / 2, door]);
                    x = e;
                }
            };
            row(north, -X, X - 7, NORTH, -HALL, -HALL);
            if (f === 0) {      // the way in, in the middle of the front
                rooms.push(['', -4.5, HALL, 4.5, SOUTH, 'hall']);
                doors.push([0, HALL], [0, SOUTH]);
                const half = Math.ceil(south.length / 2);
                row(south.slice(0, half), -X, -4.5, HALL, SOUTH, HALL);
                row(south.slice(half), 4.5, X, HALL, SOUTH, HALL);
            } else row(south, -X, X, HALL, SOUTH, HALL);
            const [name, short] = floorName(f);
            return {
                floor: f, name, short, blocks: [[-X, NORTH, X, SOUTH]], rooms, doors,
                ...(f < 0 ? { wall: [176, 168, 160], side: [116, 108, 104] }
                    : { glass: [[-X + 1, NORTH, X - 1, NORTH], [-X + 1, SOUTH, -5, SOUTH], [5, SOUTH, X - 1, SOUTH], [-X, -11, -X, 12], [X, -11, X, 12]] })
            };
        });
        const out = (x, y, o, N, i) => {        // earth round a basement, a garden with a path along the front, darker seen from upstairs
            const g = N.n(x * 1.1, y * 1.1), t = N.fbm(x * 0.05, y * 0.05, 2), f = floors[i].floor, k = f > 0 ? 0.62 : 1;
            const c = f < 0 ? [82 + t * 26 + g * 10, 68 + t * 22 + g * 8, 58 + t * 18 + g * 7] : y > SOUTH ? [190 + g * 14, 178 + g * 13, 154 + g * 12] : [96 + t * 24, 138 + t * 20, 78 + t * 12];
            o.r = c[0] * k; o.g = c[1] * k; o.b = c[2] * k;
        };
        const dress = (a, i) => {
            if (floors[i].floor === 0) for (let j = 0; j < 4; j++) for (const s of [-1, 1]) leafy(a, s * (X + 3), -10 + j * 8, 2.2, MAP_LEAVES[(j + seed) % 4]);
        };
        return {
            floors, first: floors.findIndex(q => q.floor === 0), view: { x: 0, y: 0, w: Math.max(W + 8, 46), h: 33 }, phone: { x: -W * 0.16, y: 0, w: Math.min(W * 0.62, 34), h: 33 },
            names: (i) => roomNames(floors[i]),
            relief: (i, cam) => houseRelief({ floors, out, dress }, i, cam)
        };
    }
