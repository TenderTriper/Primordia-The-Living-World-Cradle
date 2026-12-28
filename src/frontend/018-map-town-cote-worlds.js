
    // ── the pictures of Classroom of the Elite ──
    // This world has no map of its own, so its book opens with a board of six pictures: the campus, and the five places the class travels to.
    /** What a picture shows, for a wide window (h: how high it is there, of 888) and for a phone, which opens closer. */
    const shownWide = (x, y, w, h) => ({ x, y, w, h: w * h / 888 });
    const shownClose = (x, y, w) => ({ x, y, w, h: w });
    const TOWNS_COTE = () => {
        const campus = CAMPUS_COTE(), trips = TRIPS_COTE(campus), land = (cam) => ({ cam, up: 0.92, over: 60, ground: campus.ground, build: campus.build });
        // the campus and its parts are the same ground, seen from further and from closer; wide: what the book has elsewhere on the campus counts too
        const campusNames = {
            'dorm 1': 'dormitory building 1', 'dorm 2': 'dormitory building 2', 'dorm 3': 'dormitory building 3', 'dorm 4': 'dormitory building 4', 'main gate': 'perimeter & gate',
            'bus stop': 'arrival shuttle', 'central plaza': 'avenue & central plaza', 'second track': 'fields & track', 'baseball diamond': 'fields & track',
            'courtyards & roof gardens': 'walkways, courtyards & roof gardens'
        };
        const part = (book, view, phone, signs, names) => ({ book, wide: true, as: campusNames, relief: land, view, phone, signs, names });
        /** The fall of the river, drawn over the island. */
        const isleWithFall = (ctx, cam) => {
            inRelief(trips.isle.D)(ctx, cam);
            const see = seeing(cam, ctx.canvas.width, ctx.canvas.height), at = (x, y, z) => see.to(x, y - z * 0.95), [a, b] = at(286, 176, 74), [c, d] = at(246, 206, 20), w = 15 * see.k;
            const pool = (rx, ry, y, colour, how) => {
                ctx.globalAlpha = how;
                ctx.fillStyle = colour;
                ctx.beginPath();
                ctx.ellipse(c, y, w * rx, w * ry, 0, 0, TAU);
                ctx.fill();
                ctx.globalAlpha = 1;
            };
            pool(2.1, 0.9, d + see.k, '#bfeaf4', 0.85);
            ctx.fillStyle = '#e9f8fc';
            ctx.beginPath();
            ctx.moveTo(a - w, b);
            ctx.quadraticCurveTo(c - w, b + w * 0.6, c - w * 1.25, d);
            ctx.lineTo(c + w * 1.25, d);
            ctx.quadraticCurveTo(c + w * 1.1, b + w, a + w * 0.7, b);
            ctx.fill();
            ctx.strokeStyle = '#8fcfe2';
            ctx.lineWidth = w * 0.2;
            for (const k of [-1, 0, 1]) {
                ctx.beginPath();
                ctx.moveTo(a + k * w * 0.5, b);
                ctx.quadraticCurveTo(c + k * w * 0.6, b + w, c + k * w * 0.7, d);
                ctx.stroke();
            }
            pool(1.7, 0.55, d, '#fff', 0.8);
        };
        /** A part of a trip's picture from nearer: own: the names that lie in it, with a little land round them; more: names only it has. */
        const closer = (book, of, trip, signs, own, least = 0, more = []) => {
            const L = trip.names.filter(q => own.includes(q[0])), side = (i) => { const v = L.map(q => q[i]), a = Math.min(...v), b = Math.max(...v); return [(a + b) / 2, b - a]; }, [x, w] = side(1), [y, h] = side(2), W = Math.max(least, w * 1.5, h * 2);
            const seen = trip.names.filter(q => q[5] !== 'area' && Math.abs(q[1] - x) < W * 0.47 && Math.abs(q[2] - y) < W * 0.34);
            return { book, of, wide: true, relief: trip.D, view: shownWide(x, y, W, 620), phone: shownClose(x, y, Math.max(least, w * 1.25, h * 1.25)), signs, names: [...seen, ...more] };
        };
        const TOKYO = {
            city: 'Shinjuku, Shibuya, Chiyoda, Chuo, Minato, Koto, Nishi-Shinjuku, Marunouchi, Kasumigaseki, Harajuku, Akihabara, Ginza, Nihonbashi, Harumi, Toyosu, Ariake, Kiba, '
                + 'Shin-Kiba, Roppongi, Tsukishima, Odaiba, Shibuya Crossing', road: 'Shinjuku Station, Tokyo Station, Shinagawa Station, Shibuya Station, Causeway Interchange',
            inn: 'Kabukicho, Golden Gai', forest: 'Shinjuku Gyoen, Yoyogi Park', temple: 'Meiji Jingu, Monzen-Nakacho', castle: 'Imperial Palace', market: 'Tsukiji Outer Market',
            tower: 'Tokyo Tower', port: 'Shibaura'
        };
        const HOKKAIDO = {
            mountain: 'Ski Resort, The Advanced Runs, The Beginner Slopes', road: 'The Chairlift', shop: 'The Hire Counter', inn: 'Ryokan, The Food Hall, Banquet Hall, The Guest Rooms',
            lake: 'The Onsen', forest: 'The Garden, Odori Park', city: 'Sapporo, Susukino', tower: 'The Clock Tower', market: 'Nijo Market, The Underground Arcade', slum: 'The Ramen Alley'
        };
        const ward = (name, ...own) => closer(name, /^tokyo$/i, trips.tokyo, TOKYO, own, 3000);
        const ship = { paint: paintShip, own: true }, tile = (name, sub, paint, x, y, w) => ({ name, sub, count: 'all', picture: typeof paint === 'function' ? { paint } : paint, cam: { x, y, w } });
        return [
            {
                book: /^the anhs program$/i, high: [270, 200], signs: { school: 'The ANHS Campus', port: 'The Chartered Ship', island: 'The Exam Islands', mountain: 'The Mountain Camp, The Hokkaido Trip', city: 'Tokyo' },
                tiles: [
                    tile('The ANHS Campus', 'Home, all three years', inRelief(land), 0, 10, 1520), tile('The Chartered Ship', 'Summer', ship, 444, 280, 888),
                    tile('The Exam Islands', 'Summer', isleWithFall, 0, -60, 4200), tile('The Mountain Camp', 'Winter, all three years', inRelief(trips.camp.D), 0, -10, 520),
                    tile('The Hokkaido Trip', 'Second year, no exam', inRelief(trips.hokkaido.D), -20, -30, 2240), tile('Tokyo', 'Across the causeway, off-limits', inRelief(trips.tokyo.D), 150, 640, 13500)
                ]
            },
            part(/^the anhs campus$/i, shownWide(0, 10, 1015, 800), shownClose(20, 120, 620), {
                school: 'School Complex, The Main School Building, The Special Building, The Special Annex', city: 'Residential Zone, Dorm 1, Dorm 2, Dorm 3, Dorm 4, The Staff Apartments',
                market: 'Keyaki Mall', arena: 'Athletic Grounds, The Gymnasium, The Auditorium, The Fields & Track, The Tennis Courts, The Archery Range', manor: 'The Library, The Club Building',
                forest: 'The Park', lake: 'The Indoor Pool, The Leisure Pool', shop: 'The Goods Depot', tower: 'The Utility Blocks', road: 'The Main Gate, The Boulevard, The Causeway'
            }, [
                ['Residential Zone', -114, -186, 0, 0, 'area'], ['Keyaki Mall', -340, 226, 0, 0, 'area'], ['School Complex', 50, 118, 0, 4, 'area'], ['Athletic Grounds', 318, 114, 0, 0, 'area'],
                ['Dorm 4', -222, -232, 24, 0], ['Dorm 3', -150, -232, 24, 0], ['Dorm 2', -78, -232, 24, 0], ['Dorm 1', -6, -232, 24, 0], ['The Park', -30, -326, 0, 24],
                ['The Utility Blocks', -205, -335, 0, 20], ['The Special Building', 88, -222, 0, 4], ['The Library', -172, 66, 0, 30], ['The Gymnasium', -150, 172, 0, 0],
                ['The Main School Building', 50, 190, 0, 6], ['The Auditorium', -58, 292, 0, 8], ['The Special Annex', -8, 82, 0, -8], ['The Indoor Pool', 262, -78, 0, 4],
                ['The Leisure Pool', 374, -84, 0, -2], ['The Fields & Track', 318, 42, 0, 0], ['The Club Building', 357, 262, 0, 12], ['The Tennis Courts', 424, 160, 0, 0],
                ['The Archery Range', 372, 330, 0, 8], ['The Staff Apartments', -375, 290, 0, 0], ['The Goods Depot', -385, 344, 0, 2], ['The Main Gate', 116, 392, 0, 6],
                ['The Boulevard', 300, -142, 0, -4, 'wild'], ['The Causeway', -4, 456, 0, -6, 'wild']
            ]),
            part(/^(the )?keyaki mall$/i, shownWide(-322, 6, 436, 800), shownClose(-340, 10, 230), {
                market: 'The Central Plaza, The Supermarket, The Interior Galleries', inn: "Starbucks, Pallet, McDonald's, The Karaoke & Disco Rooms", arena: 'The Arcade, The Cinema',
                shop: 'IKEA Keyaki, Sivcamera, The Bookstore, Fairy Mart 7, Game Mate', prison: 'Mall Security Kiosk', road: 'The Service Alley'
            }, [
                ['The Central Plaza', -346, 24, 0, 30], ['The Supermarket', -340, -122, 0, 10], ['IKEA Keyaki', -340, -140, 20, -8], ['Starbucks', -398, -36, 11, -8],
                ['Pallet', -398, -89, 14, -6], ["McDonald's", -282, -36, 14, 4], ['Sivcamera', -282, -89, 11, -4], ['The Interior Galleries', -412, 24, 14, 0],
                ['The Karaoke & Disco Rooms', -268, 24, 11, 0], ['Mall Security Kiosk', -303, 30, 0, 46], ['The Bookstore', -398, 84, 11, 0], ['The Arcade', -282, 84, 8, 0],
                ['Fairy Mart 7', -398, 135, 8, 0], ['Game Mate', -282, 135, 11, 0], ['The Cinema', -340, 184, 15, 2], ['The Service Alley', -428, 172, 0, 0, 'wild'],
                ['The Library', -172, 66, 0, 30]
            ]),
            part(/^the school complex$/i, shownWide(-34, 256, 480, 740), shownClose(-10, 230, 330), { forest: 'The Courtyards & Roof Gardens', road: 'The Bus Stop' }, [
                ['The Main School Building', 50, 214, 0, 4], ['The Courtyards & Roof Gardens', 12, 176, 0, 0], ['The Special Annex', -8, 82, 0, 0], ['The Library', -172, 100, 0, 10],
                ['The Gymnasium', -150, 172, 0, 0], ['The Auditorium', -58, 290, 0, 0], ['Main Entrance', 74, 262, 0, 12], ['The Main Gate', 50, 390, 0, 0],
                ['The Bus Stop', 112, 424, 0, 8], ['The Causeway', 50, 440, 0, 4, 'wild']
            ]),
            part(/^the residential zone$/i, shownWide(-72, -262, 440, 560), shownClose(-72, -262, 330), { forest: 'The Dormitory Grounds', tower: 'The Pump House & Water Tanks, The Substation & Generator Hall' }, [
                ['The Park', -30, -326, 0, 24], ['Dormitory Building 1', -6, -222, 0, 12], ['Dormitory Building 2', -78, -222, 0, 12], ['Dormitory Building 3', -150, -222, 0, 12],
                ['Dormitory Building 4', -222, -222, 0, 12], ['The Dormitory Grounds', -114, -190, 0, 14, 'wild'], ['The Pump House & Water Tanks', -229, -350, 0, -14],
                ['The Substation & Generator Hall', -176, -316, 0, 12], ['The Special Building', 86, -236, 0, 10], ['The Boulevard', 120, -200, 0, 0, 'wild']
            ]),
            part(/^the athletic grounds$/i, shownWide(318, 118, 420, 900), shownClose(318, 118, 300), {}, [
                ['The Fields & Track', 318, 42, 0, 0], ['Second Track', 303, 170, 0, 0], ['Baseball Diamond', 250, 300, 0, 0], ['The Tennis Courts', 424, 150, 0, 0],
                ['The Club Building', 357, 262, 0, 14], ['The Archery Range', 372, 324, 0, 0], ['The Indoor Pool', 268, -78, 0, 0], ['The Leisure Pool', 380, -80, 0, 0],
                ['The Boulevard', 457, 40, 0, 0, 'wild']
            ]),
            {
                book: /^the chartered ship$/i, ...ship, still: true, line: 34, rooms: SHIP_DECKS, view: shownWide(444, 280, 888, 560), phone: shownClose(464, 280, 444),
                signs: {
                    market: 'The Shopping Arcade', arena: 'The Sun & Sports Decks, The Theatre', inn: 'The Upper Deck, The Entertainment Deck, The Dining Deck, The Cabin Decks',
                    port: 'The Bridge & Crew Decks, The Promenade', mine: 'The Engine Room & Service Spaces'
                },
                names: [
                    ['The Sun & Sports Decks', 330, 108, 0, 0], ['The Upper Deck', 345, 152, 0, 0], ['The Bridge & Crew Decks', 684, 164, 0, 0], ['The Promenade', 262, 200, 0, 0],
                    ['The Entertainment Deck', 210, 256, 0, 0], ['The Theatre', 676, 268, 0, 0], ['The Shopping Arcade', 464, 282, 0, 0], ['The Dining Deck', 210, 302, 0, 0],
                    ['The Cabin Decks', 436, 368, 0, 0], ['Deck 3', 74, 352, 0, 0, 'wild'], ['Deck 2', 86, 400, 0, 0, 'wild'], ['The Engine Room & Service Spaces', 410, 452, 0, 0]
                ]
            },
            {
                book: /^the exam islands$/i, as: { river: 'river & the waterfall', waterfall: 'river & the waterfall', speranza: 'chartered ship' }, paint: isleWithFall,
                view: shownWide(0, -80, 4350, 600), phone: shownClose(-100, 0, 3000), signs: { ruin: 'The Far Coast', mountain: 'The Highlands & Caves' }, names: trips.isle.names
            },
            {
                book: /^the mountain camp$/i, as: { grounds: 'grounds & the mountain', mountain: 'grounds & the mountain' }, relief: trips.camp.D, still: true,
                view: shownWide(0, -10, 520, 620), phone: shownClose(10, 20, 330), signs: { manor: 'The Main Lodge, The Second Lodge', inn: 'The Dining Hall', arena: 'The Dojo', lake: 'The Baths' }, names: trips.camp.names
            },
            {
                book: /^the hokkaido trip$/i, note: 'Distances are shortened', relief: trips.hokkaido.D, view: shownWide(-20, -30, 2240, 660), phone: shownClose(-420, 60, 1040),
                signs: HOKKAIDO,
                names: trips.hokkaido.names
            },
            {
                book: /^tokyo$/i, wide: true, as: { campus: 'anhs campus' }, relief: trips.tokyo.D, view: shownWide(150, 640, 14000, 830), phone: shownClose(900, 1600, 9400),
                signs: TOKYO,
                names: trips.tokyo.names
            },
            ward(/^chiyoda$/i, 'Imperial Palace', 'Tokyo Station', 'Akihabara', 'Kasumigaseki', 'Marunouchi'), ward(/^chuo$/i, 'Ginza', 'Nihonbashi', 'Tsukiji Outer Market', 'Harumi', 'Tsukishima'),
            ward(/^koto$/i, 'Ariake', 'Kiba', 'Monzen-Nakacho', 'Shin-Kiba', 'Toyosu'), ward(/^minato$/i, 'Causeway Interchange', 'Odaiba', 'Roppongi', 'Shibaura', 'Shinagawa Station', 'Tokyo Tower'),
            ward(/^shibuya$/i, 'Harajuku', 'Meiji Jingu', 'Shibuya Crossing', 'Shibuya Station', 'Yoyogi Park'), ward(/^shinjuku$/i, 'Golden Gai', 'Kabukicho', 'Nishi-Shinjuku', 'Shinjuku Gyoen', 'Shinjuku Station'),
            closer(/^(the )?ski resort$/i, /hokkaido/i, trips.hokkaido, HOKKAIDO, ['The Advanced Runs', 'The Beginner Slopes', 'The Chairlift', 'The Hire Counter', 'The Food Hall'], 1560),
            closer(/^sapporo$/i, /hokkaido/i, trips.hokkaido, HOKKAIDO, ['Odori Park', 'Susukino', 'The Clock Tower', 'Nijo Market', 'The Underground Arcade'], 760, [['The Ramen Alley', 702, 262, 0, 0]])
        ];
    };
    /** The main school building: a board of all its floors, then each of them from near. */
    const HOUSES_COTE = () => {
        const wings = { 3: ['The First-Year Classroom Wing'], 4: ['The Upper-Year Classroom Wings'], 5: ['The Specialist Rooms'] };
        const { ROOMS, plan, words, SAY } = SCHOOL_COTE(), roof = ROOMS.length - 1, close = [[93, 50, 76], [128, 82, 120], [40, 78, 118], [156, 52, 82], [24, 56, 84], [60, 56, 126], [156, 56, 100]];
        return [{
            book: /^the main school building$/i, first: 1, view: shownWide(98, 60, 218, 610),
            as: {
                kitchen: 'cafeteria', 'entrance & locker banks': ['corridors & locker banks', 'corridors, stairwells & locker banks'], reception: 'reception & administrative offices', anteroom: 'student council room',
                'administrative offices': 'reception & administrative offices', 'staff room': 'staff room & guidance room', 'guidance room': 'staff room & guidance room',
                'tea kitchen': 'staff room & guidance room', 'year offices': 'staff room & guidance room', 'second-year classroom': 'second-year classrooms',
                'third-year classroom': 'third-year classrooms', 'science laboratory': 'science laboratories', 'prep room': 'science laboratories', 'computer room': 'computer & av rooms',
                'av room': 'computer & av rooms', 'open roof': 'rooftop', 'water tanks & plant housing': 'rooftop', 'behind the plant housing': 'rooftop'
            },
            board: { high: [286, 214], cam: { x: 93, y: 60, w: 206 } },
            signs: {
                school: 'The First-Year Classroom Wing, The Upper-Year Classroom Wings, The Delta Classroom, The Bravo Classroom, The Charlie Classroom, The Alpha Classroom, '
                    + 'Second-Year Classroom, Third-Year Classroom, The Student Council Room, The Specialist Rooms, Entrance & Locker Banks',
                inn: 'The Cafeteria, The School Servery', heal: 'The Infirmary', prison: 'The Security Office', manor: "The Chairman's Office, The Guest Reception Room",
                room: 'The Staff Room, Reception, The Occult Club Room, The Photography Darkroom, The Art Room, Science Laboratory, Computer Room, The Music Room, The Tea Ceremony Room, '
                    + 'The Calligraphy Room, The Home Economics Kitchen', tower: 'The Open Roof'
            },
            floors: ROOMS.map((rooms, i) => {
                const [name, short] = i === roof ? ['The Rooftop', 'Roof'] : [floorName(i - 1)[0], i ? (i === 1 ? 'G' : `${i - 1}`) : 'B'];
                return {
                    name, short, floor: i - 1, sub: SAY[i], rooms: i === roof ? [] : rooms, names: words(i), also: wings[i], relief: (cam) => plan(i, cam), phone: shownClose(...close[i]),
                    ...(i ? {} : { view: shownWide(93, 56, 172, 610) }), note: i && i < roof ? 'Your books do not name the grey rooms' : ''
                };
            })
        }];
    };
