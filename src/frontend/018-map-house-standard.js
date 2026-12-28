
    // ── a house of a standard map that nobody has drawn by hand: its shape goes by what it is, and it stands on the ground of its land ──
    // what stands in the rooms that have no name, by the sign of the house (they never say a name)
    const SPARE_ROOMS = {
        manor: ['parlor', 'guest', 'living', 'bed', 'store'], castle: ['guest', 'beds', 'store', 'parlor', 'living'], school: ['study', 'beds', 'office', 'store'], temple: ['store', 'study', 'guest'],
        heal: ['beds', 'store', 'office'], inn: ['guest', 'kitchen', 'store'], shop: ['store', 'office'], market: ['store', 'office'], tower: ['store'], arena: ['store', 'beds'], prison: ['store'], village: ['living', 'bed', 'kitchen']
    };
    const FRONT_ROOMS = ['hall', 'throne', 'quest', 'bar', 'living', 'parlor', 'altar', 'store', 'work'];     // the first of these has the front door in a small house
    /** The same rooms as houseLayout gives, for a house with std: { sign, ground }. A tower is round, a small house has no corridor, a castle has corner towers and a paved yard. */
    function standardHouse(house) {
        const { sign, ground: g = {} } = house.std, seed = hash(house.name) % 997, now = !!g.modern, byFloor = houseFloors(house.kids).map(([f, L]) => [f, L.map(r => (r.kind === 'chapel' ? { ...r, kind: 'altar' } : r))]);
        const most = Math.max(1, ...byFloor.map(([, L]) => L.length)), tower = sign === 'tower' || !!g.round, ring = sign === 'arena' && !now, wide1 = now && byFloor.some(([, L]) => L.some(r => (ROOM_SIZE[r.kind] || 1) >= 2)) ? 1.5 : 1, small = tower || (now && most <= 4 && !/^(city|school|heal)$/.test(sign)) || (/^(village|shop|market|inn|camp|place|desert)$/.test(sign) && most <= 4) || (sign === 'temple' && most <= 2);
        const more = (house.more || []).map(k => ({ id: k.id, name: k.name, kind: wordKind(ROOM_KINDS, k.name) })), fit = Math.max(most, small ? 2 : 4);
        for (let i = 0; i * fit < more.length; i++) byFloor.push([FLOOR_ADDED + i, more.slice(i * fit, (i + 1) * fit)]);
        const spare = (f, i, L) => { const like = L.find(r => /^(white|stacks|reading|tatami)$/.test(r.kind)); if (like) return like.kind === 'reading' ? 'stacks' : like.kind; if (now) return f === 51 ? 'empty' : f < 0 ? 'stock' : MODERN_SPARE[sign] || 'stock'; if (f === 51) return 'blank'; if (f < 0 || f === 50) return 'store'; const S = (SPARE_ROOMS[sign] || SPARE_ROOMS.manor).filter(k => !L.some(r => r.kind === k)); return S.length ? S[(seed + f * 2 + i) % S.length] : 'store'; };
        const stairs = byFloor.length > 1, wide = small ? Math.max(tower ? 10 : 9, (7 * Math.ceil(most / 2) + 6) / 2) * wide1 : Math.max(17, Math.ceil((most + 1) / 2) * 7.5), X = ring ? Math.max(23, wide) : wide, N = ring ? -16 : small ? -9 * wide1 : -13, S = ring ? 17 : small ? 9 * wide1 : 14, HALL = 1.6, R = Math.hypot(X, S) + 0.6;
        const steps = (L) => { const i = stairs || !small ? L.findIndex(r => r.kind === 'stair') : -1; return [i < 0 ? { name: '' } : L[i], L.filter((r, j) => j !== i)]; };       // a stair with a name is the staircase
        const compact = (f, L) => {     // rooms wall to wall, the stairs in a corner
            const rooms = [], doors = [], E = stairs ? X - 6 : X, [step, list] = steps(L), up = f < 0 ? 'stairdown' : 'stair', front = f === 0 ? FRONT_ROOMS.map(k => list.findIndex(r => r.kind === k)).find(i => i >= 0) ?? -1 : -1;
            if (stairs) rooms.push([step.name, E, N, X, 0, up, step.id], ['', E, 0, X, S, f === 51 ? 'blank' : 'store']), doors.push([E, 4.5, 1]);
            if (!list.length) list.push({ name: '', kind: tower ? 'hall' : spare(f, 0, L) });
            const way = front >= 0 ? list.splice(front, 1)[0] : list.pop(), south = [way], north = [];
            list.forEach((r, i) => (i % 2 ? south : north).push(r));
            const row = (list, y1, y2) => list.map((r, i) => { const size = (q) => (now ? ROOM_SIZE[q.kind] || 1 : 1), all = list.reduce((s, q) => s + size(q), 0), w = (E + X) * size(r) / all, x = -X + (E + X) * list.slice(0, i).reduce((s, q) => s + size(q), 0) / all; rooms.push([r.name, x, y1, x + w, y2, r.kind, r.id]); if (i) doors.push([x, (y1 + y2) / 2, 1]); return x + w / 2; });
            const mid = north.length ? 0 : N, at = row(south, mid, S), top = north.length ? row(north, N, 0) : at;
            if (north.length) top.forEach(x => doors.push([x, 0]));
            if (stairs) doors.push([E, -4.5, 1]);
            if (f === 0) doors.push([at[0], S]);
            return { rooms, doors, door: at[0] };
        };
        const long = (f, L) => {        // a corridor with rooms on both sides
            const [step, list] = steps(L), c = list.findIndex(r => r.kind === 'cor'), walk = c >= 0 ? list.splice(c, 1)[0] : { name: '' }, rooms = [[step.name, X - 7, N, X, -HALL, f < 0 ? 'stairdown' : 'stair', step.id], [walk.name, -X, -HALL, X, HALL, 'cor', walk.id]], doors = [[X - 3.5, -HALL]], h = f === 0 ? list.findIndex(r => r.kind === 'hall' || r.kind === 'lobby') : -1, hall = h >= 0 ? list.splice(h, 1)[0] : { name: '' }, north = [], south = [];
            list.forEach((r, i) => ((f === 0 ? 'NSSNSN' : 'NS')[i % (f === 0 ? 6 : 2)] === 'N' ? north : south).push(r));
            let n = 0;
            const row = (list, x1, x2, y1, y2, door) => {
                const own = list.length ? list : Array.from({ length: x2 - x1 > 24 ? 2 : 1 }, () => ({ name: '', kind: spare(f, n++, L) })), all = own.reduce((s, r) => s + (ROOM_SIZE[r.kind] || 1), 0);
                let x = x1;
                for (const r of own) { const e = x + (x2 - x1) * (ROOM_SIZE[r.kind] || 1) / all; rooms.push([r.name, x, y1, e, y2, r.kind, r.id]); doors.push([(x + e) / 2, door]); x = e; }
            };
            row(north, -X, X - 7, N, -HALL, -HALL);
            if (f === 0) {
                rooms.push([hall.name, -5, HALL, 5, S, 'hall', hall.id]);
                doors.push([0, HALL], [0, S]);
                const half = Math.ceil(south.length / 2);
                row(south.slice(0, half), -X, -5, HALL, S, HALL);
                row(south.slice(half), 5, X, HALL, S, HALL);
            } else row(south, -X, X, HALL, S, HALL);
            return { rooms, doors, door: 0 };
        };
        const open = (f, L) => {        // an arena from above: the sand in the middle, the gate below it, the box above it, the stands round them
            const at = { ring: [-11, -7, 11, 8], gate: [-3, 8, 3, S], box: [-5, N, 5, -7] }, rest = L.filter(r => !at[r.kind]), of = (k) => L.find(r => r.kind === k) || { name: '' };
            return { rooms: [...['ring', 'gate', 'box'].map(k => [of(k).name, ...at[k], k, of(k).id]), ...rest.map((r, i) => [r.name, ...(i % 2 ? [11, -6 + (i >> 1) * 7, X, 1 + (i >> 1) * 7] : [-X, -6 + (i >> 1) * 7, -11, 1 + (i >> 1) * 7]), 'stand', r.id])], doors: [[0, S]], door: 0 };
        };
        const deep = !!g.deep, floors = byFloor.map(([f, L]) => {
            const [name, short] = floorName(f), { rooms, doors, door } = (ring && f === 0 ? open : small ? compact : long)(f, L);
            return {
                floor: f, name, short, blocks: ring && f === 0 ? [] : [[-X, N, X, S]], rooms: now ? rooms.map(r => r.with(5, MODERN_FOR[r[5]] || r[5])) : rooms, doors, door, ...(now && f >= 0 ? { wall: [232, 236, 240], side: [186, 196, 206] } : {}),
                ...(f < 0 || deep ? { wall: [176, 168, 160], side: [116, 108, 104] }
                    : tower || (ring && f === 0) ? {} : { glass: [[-X + 1, N, X - 1, N], ...(f === 0 ? [[-X + 1, S, door - 2, S], [door + 2, S, X - 1, S]].filter(w => w[2] - w[0] > 2) : [[-X + 1, S, X - 1, S]]), [-X, N + 2, -X, S - 2], [X, N + 2, X, S - 2]] })
            };
        });
        const LAWN = g.snow ? [216, 224, 234] : g.sand ? [214, 188, 142] : g.swamp ? [92, 108, 74] : g.waste ? [124, 96, 80] : [96, 138, 78], PATH = g.snow ? [180, 182, 192] : g.sand ? [232, 212, 170] : [190, 178, 154], yard = sign === 'castle' && !g.round, way = floors.find(q => q.floor === 0).door;
        const out = (x, y, o, noise, i) => {
            const n = noise.n(x * 1.1, y * 1.1), t = noise.fbm(x * 0.05, y * 0.05, 2), f = floors[i].floor, k = f > 0 ? (g.snow ? 0.74 : 0.62) : 1;
            const path = yard ? Math.abs(x) < X + 13 && y > N - 13 : y > (tower ? R : S) + 2.5 || (Math.abs(x - way) < 1.8 && y > 0), tile = yard && path && ((x + 200) / 2.4 % 1 < 0.06 || (y + 200) / 2.4 % 1 < 0.06) ? 0.9 : 1;
            const c = deep ? [48 + t * 20 + n * 9, 42 + t * 18 + n * 8, 56 + t * 22 + n * 9] : f < 0 ? [82 + t * 26 + n * 10, 68 + t * 22 + n * 8, 58 + t * 18 + n * 7] : path ? PATH.map((v, j) => (v + n * (14 - j)) * tile) : LAWN.map((v, j) => v + t * (g.snow ? 14 : 22 - j * 3) + (g.snow || g.sand ? n * 6 : 0));
            o.r = c[0] * k; o.g = c[1] * k; o.b = c[2] * k;
        };
        const stone = g.sand ? [214, 194, 156] : [202, 196, 188], dim = (c, k) => c.map(v => v * k);
        const dress = (a, i) => {
            const f = floors[i].floor;
            if (f < 0 || deep) return;
            if (tower) a.disc(0, 0, R, R, dim(stone, 0.86));
            if (yard) return;
            const from = tower ? R + 2.6 : X + 3, k = f > 0 ? 0.62 : 1;
            for (let j = 0; j < (g.sand ? 2 : g.woods ? 5 : 4); j++) for (const s of [-1, 1]) {
                const x = s * (from + 1.6 * h2(seed, j, s + 2) + (tower ? Math.abs(-10 + j * 7) * -0.28 : 0)), y = -12 + j * (g.woods ? 6 : 8) + 2 * h2(seed, j, s + 5);
                if (g.waste) a.box(x, y, 2 + h2(seed, j, 8), 1.7, 1 + 1.4 * h2(seed, j, 9), dim([118, 104, 100], k), dim([78, 68, 68], k), { rot: j, k: 1, bare: 1 }); else if (g.snow) a.tree(x, y, 2.3, dim([214, 226, 236], k), true); else if (g.sand) leafy(a, x, y, 1.5, dim([142, 146, 86], k)); else leafy(a, x, y, 2.2, dim(MAP_LEAVES[(j + seed) % 4], k));
            }
        };
        const over = (a, i) => {
            const f = floors[i].floor;
            if (f < 0) return;
            if (ring && f === 0) {      // six steps of stone seats, higher outwards, open at the gate; an awning over the box
                for (let q = 0; q < 6; q++) { const p = 12 + q * 1.9, r = 8.4 + q * 1.5, n = 40 + q * 6; for (let j = 0; j < n; j++) { const w = (j + 0.5) * 2 * Math.PI / n, x = Math.cos(w) * p, y = Math.sin(w) * r + 0.5; if (y > 0 && Math.abs(x) < 2.6) continue; a.box(x, y, 1.9, 2 * Math.PI * Math.hypot(Math.sin(w) * p, Math.cos(w) * r) / n + 0.25, 0.5 + q * 0.42, (j + q) % 9 ? stone : dim(stone, 0.86), dim(stone, 0.72), { rot: Math.atan2(Math.sin(w) / r, Math.cos(w) / p), k: 1, bare: 1 }); } }
                a.box(0, -13.4, 9, 3.4, 3.4, [178, 62, 60], [140, 44, 46], { k: 1, bare: 1 }); for (const x of [-3.4, 3.4]) a.box(x, 8.6, 1.4, 1.4, 3, stone, dim(stone, 0.74), { k: 1, bare: 1 });
            }
            if (tower) {        // the round wall, open where the door is
                const n = 48, gap = Math.atan2(S, way);
                for (let j = 0; j < n; j++) { const q = j * 2 * Math.PI / n; if (f === 0 && Math.abs(q - gap) < 0.15) continue; a.box(Math.cos(q) * R, Math.sin(q) * R, 1.5, 2 * Math.PI * R / n + 0.3, f === 51 ? 1.2 + (j % 2) * 0.9 : 2.7, stone, dim(stone, 0.74), { rot: q, k: 1, bare: 1 }); }
            }
            if (yard) for (const x of [-X, X]) for (const y of [N, S]) { a.box(x, y, 8, 8, 2.6, stone, dim(stone, 0.76), { kind: 'cone', rise: 0.05, k: 1, bare: 1 }); a.disc(x, y, 2.9, 2.9, [150, 124, 100], 2.66); }
        };
        const w = tower ? 2 * R + 13 : 2 * X + (yard ? 14 : 10), h = tower ? 2 * R + 5 : S - N + (yard ? 12 : 7);
        return {
            floors, first: floors.findIndex(q => q.floor === 0), view: { x: 0, y: 0, w: Math.max(w, h * 1.39), h }, phone: { x: small ? 0 : -X * 0.3, y: 0, w: small ? Math.min(w, h * 1.03) : Math.min(X * 1.24, 34), h },
            names: (i) => roomNames(floors[i]),
            relief: (i, cam) => houseRelief({ floors, out, dress, over }, i, cam)
        };
    }
