    // ── the living world (Wave 4D): its settings section, the opinion line and the feed ──
    function renderLivingSettings() {
        const s = S();
        if (!s.hmsSystems) s.hmsSystems = {};
        const of = (from, key) => (from[key] = isObj(from[key]) ? from[key] : {});
        const M = () => of(s.hmsSystems, 'minds'), R = () => of(s.hmsSystems, 'renown'), F = () => of(s.hmsSystems, 'family'), G = () => of(s.hmsSystems, 'forge'), V = () => of(s.hmsSystems, 'rivals'), T = () => of(s.hmsSystems, 'ties');
        return section('s-living', 'Living world', state.open, null,
            h('p', { class: 'rpgc-note' }, 'The world around you: what is on its way, what people say about you, your family and your rivals. The first three add text to every reply, so they are off until you switch them on or apply the Heavy or Max level.'),
            toggle('Hidden events', () => M().hidden === true, v => { M().hidden = v; }, 'The story may prepare things you do not know about: an attack, a visitor, a debt. The Quests card shows only how many there are. Needs Chekhov’s gun in Minds. About 180 tokens of rules, the same every reply, and 20 to 50 for what is hidden.'),
            toggle('Reputation', () => R().enabled === true, v => { R().enabled = v; }, 'What people have seen you do, place by place, and what they say. About 190 tokens of rules, the same every reply, and about 40 where you are known.'),
            toggle('Family tree', () => F().enabled === true, v => { F().enabled = v; }, 'Who belongs to whom, drawn as a tree in People. It is read from the lorebook, the bonds and your own changes. The story is asked only for new ties. About 120 tokens of rules, the same every reply.'),
            toggle('Rivals', () => V().enabled !== false, v => { V().enabled = v; }, 'People who work against you on their own time, with a scheme you only see when you find out. Nobody is one before you say so, and it costs nothing until then. After that about 350 tokens of rules, the same every reply, and 35 to 220 for who they are.'),
            selectRow('How often a rival takes a step', V().pace || 'normal', [['calm', 'Calm, about every 10 replies'], ['normal', 'Normal, about every 6 replies'], ['busy', 'Busy, about every 3 replies']], v => { V().pace = v; saveSettings(); }),
            toggle('Always show their plans', () => V().showPlans === true, v => { V().showPlans = v; }, 'For reading along: every scheme stands on the card. Off, it stays hidden until you find out, it happens, or you reveal it.'),
            toggle('Relationships', () => T().enabled !== false, v => { T().enabled = v; }, 'How the others stand with each other, as a map in People: who is with whom, who are friends, who has fallen out. It shows what Minds and the character cards have, so it adds nothing to a reply. Needs “Feelings between the others”.'),
            toggle('What your character knows', () => T().known === true, v => { T().known = v; }, 'A second view of that map: only what your character saw or heard, which can be out of date or wrong. About 120 tokens of rules, the same every reply, and about 25 when they learn something.'),
            toggle('Character Forge', () => G().enabled !== false, v => { G().enabled = v; }, 'Writes a lorebook card for someone who has none. One model call for each part of a card, only when you press the button.'),
            selectRow('The kind it starts with', G().kind || 'original', Object.keys(FORGE_KIND).map(id => [id, FORGE_KIND[id][1]]), v => { G().kind = v; saveSettings(); }),
            selectRow('The size it starts with', G().size || 'mid', Object.keys(FORGE_SIZE).map(id => [id, FORGE_SIZE[id][0]]), v => { G().size = v; saveSettings(); }),
            h('p', { class: 'rpgc-note' }, 'That size is for your family, a partner and the party. For anyone else the Forge starts with Lite.'),
            toggle('Ask Perch', () => s.askPerch !== false, v => { s.askPerch = v; }, 'The question box at the top of the guide. One model call per question.'));
    }

    // what a feeling toward you reads as, at 6 to 9, 10 to 14 and 15 to 20; the order (SIM_AXES) settles two equal ones
    const OPINIONS = [
        ['eros', 'Is drawn to you.', 'Wants to be close to you.', 'Is in love with you.'],
        ['ludus', 'Likes joking with you.', 'Is always up for a game with you.', 'Comes alive when you play along.'],
        ['philia', 'Likes you.', 'Counts you as a friend.', 'Counts you as one of their closest friends.'],
        ['pragma', 'Works well with you.', 'Relies on you.', 'Plans everything with you in mind.'],
        ['storge', 'Feels at ease around you.', 'Feels at home with you.', 'Thinks of you as family.'],
        ['agape', 'Cares how you are.', 'Puts your good before their own.', 'Would give up almost anything for you.'],
        ['misos', 'Dislikes you.', 'Cannot stand you.', 'Hates you.'],
        ['eris', 'Quarrels with you now and then.', 'Picks fights with you.', 'Fights you at every turn.'],
        ['echthros', 'Is not on your side.', 'Works against you.', 'Counts you as an enemy.'],
        ['stasis', 'Digs in when you push.', 'Will not give way to you.', 'Blocks you wherever they can.'],
        ['adiaphora', 'Does not think about you much.', 'Does not care what you do.', 'Has closed the door on you.'],
        ['phthonos', 'Envies you a little.', 'Envies what you have.', 'Cannot bear to see you do well.']
    ];
    /** What they think of you, from their pair toward you: the two strongest feelings at 6 or more. No desire for a minor or family. */
    function opinionOf(pair, minor) {
        const axes = new Map(((pair && pair.axes) || []).map(a => [a.id, a]));
        return OPINIONS.map(([id, ...says], order) => ({ id, says, order, a: axes.get(id) }))
            .filter(x => x.a && !x.a.off && x.a.v >= 6 && !(minor && x.id === 'eros'))
            .sort((p, q) => q.a.v - p.a.v || p.order - q.order)
            .slice(0, 2)
            .map(x => x.says[x.a.v >= 15 ? 2 : x.a.v >= 10 ? 1 : 0])
            .join(' ');
    }
    /** The Opinion row of a person card: only with Minds on and the twelve feelings toward you. */
    function opinionRow(name, minor) {
        const m = mindsOf();
        if (!m || !m.cfg.on || !m.cfg.matrix) return null;
        const who = mindFor(name), pair = who && who.pairs.find(p => p.you);
        const text = pair ? opinionOf(pair, minor || who.minor) : '';
        return text ? h('div', { class: 'rpgc-relmood' }, h('span', { class: 'lbl' }, 'Opinion'), h('b', null, text)) : null;
    }

    /** The Off screen card's feed (hms.feed): what has changed between the people you starred and others; six shown, the rest folded. */
    function renderFeed() {
        const feed = state.hms && state.hms.feed;
        if (!feed) return [];
        const ago = (n) => (n === 0 ? 'this reply' : `${n} repl${n === 1 ? 'y' : 'ies'} ago`);
        const list = (items) => h('ul', { class: 'rpgc-plain' }, items.map(x => h('li', null, x.text, h('small', null, ` \u00B7 ${ago(x.ago)}`))));
        const older = feed.slice(6);
        return [h('h4', null, 'Between them'),
            feed.length ? list(feed.slice(0, 6)) : h('p', { class: 'rpgc-note' }, 'Nothing has changed between them yet.'),
            older.length ? simSubdet('feed-earlier', `Earlier (${older.length})`, list(older)) : null];
    }

