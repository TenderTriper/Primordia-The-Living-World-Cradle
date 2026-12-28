    // ─────────── one card per person, and chapters ───────────

    function partyMemberFor(name) {
        const p = partyOf();
        if (!p || !name) return null;
        const k = String(name).trim().toLowerCase();
        const first = k.split(/\s+/)[0];
        return p.members.find(m => m.key === k || (m.aliases || []).some(a => a.toLowerCase() === k) || (first.length >= 3 && m.key.split(/\s+/)[0] === first)) || null;
    }

    // Present characters, Party and People describe the same people. One card each: the relationship
    // first, then what the party reading adds, then who they are in the scene right now.
    // what you have on you, from the HUD's own item lines (no tokens)
    const INV_ICON = { weapon: '\u2694\uFE0F', armour: '\uD83D\uDEE1\uFE0F', magic: '\u2728', medical: '\uD83E\uDE79', food: '\uD83C\uDF5E', tools: '\uD83E\uDDF0', clothes: '\uD83D\uDC55', money: '\uD83E\uDE99', other: '\uD83D\uDCE6' };
    // a picture prompt to copy into any image tool (KordyInsie's idea): no tokens, nothing is sent anywhere
    const PIC_STYLE = { rezero: 'anime key visual, soft cel shading', overlord: 'dark fantasy anime, dramatic lighting', cote: 'anime, clean school slice-of-life look', mushoku: 'anime fantasy, warm painterly backgrounds',
        tensura: 'bright fantasy anime', potter: 'storybook illustration, warm candlelight', scp: 'grim realistic photo, cold blue light, film grain', darksouls: 'dark fantasy oil painting, ash and ember',
        skyrim: 'painterly nordic fantasy, cold daylight', undertale: 'pixel art, limited palette' };
    const PIC_SIZES = { '1:1': [1328, 1328], '3:4': [1140, 1472], '4:3': [1472, 1140], '16:9': [1664, 928], '9:16': [928, 1664] };
    function picPrompt(o) {
        const hud = state.hms && state.hms.hud;
        const place = hud && Array.isArray(hud.location) ? hud.location.slice(-2).join(', ') : '';
        const lines = hud && Array.isArray(hud.lines) ? hud.lines.map(l => String(l.text || '')) : [];
        const wx = (lines.map(l => (l.match(/(?:^|\|\s*)Weather:\s*([^|]+)/i) || [])[1]).find(Boolean) || '').trim();
        const tline = lines.find(l => /\b\d{1,2}:\d\d\b/.test(l)) || '';
        const tm = tline.match(/\b(\d{1,2}):\d\d\b/);
        const tod = (tline.match(/\((morning|afternoon|evening|night|late night|dawn|dusk|noon|midnight)\)/i) || [])[1] || (tm ? (() => { const hh = Number(tm[1]); return hh < 5 ? 'night' : hh < 8 ? 'dawn' : hh < 12 ? 'morning' : hh < 17 ? 'afternoon' : hh < 20 ? 'evening' : 'night'; })() : '');
        const chars = Array.isArray(state.data && state.data.characters) ? state.data.characters.filter(c => c && plain(c.name)) : [];
        const look = (c) => { const d = c.details || {}; return [plain(d.Appearance || d.Look || ''), plain(d.Outfit || ''), plain(d.Position || '')].filter(Boolean).join(', '); };
        const who = o.what === 'one' ? chars.filter(c => plain(c.name) === o.who).slice(0, 1) : chars.slice(0, 4);
        const style = PIC_STYLE[(state.world && state.world.id) || ''] || 'detailed illustration';
        const people = who.map(c => `${plain(c.name)}${look(c) ? ` (${look(c)})` : ''}`);
        const setting = [place, tod, wx].filter(Boolean).join(', ');
        const subject = o.what === 'one' ? (people[0] ? `a portrait of ${people[0]}` : 'a character portrait')
            : o.what === 'action' ? `a dynamic action moment${people.length ? `: ${people.join('; ')}` : ''}, motion, tension`
            : `a wide establishing shot${people.length ? ` with ${people.join('; ')}` : ''}`;
        const [w, hgt] = PIC_SIZES[o.ar] || PIC_SIZES['16:9'];
        if (o.fmt === 'nano') return `Create a ${o.ar} image: ${subject}${setting ? `, in ${setting}` : ''}. Style: ${style}. Keep faces consistent and the lighting true to the time and weather. No text or watermarks.`;
        if (o.fmt === 'qwen') return `${subject.charAt(0).toUpperCase() + subject.slice(1)}${setting ? `, ${setting}` : ''}. ${style}, highly detailed, sharp focus, coherent anatomy.\nSize: ${w}×${hgt} (${o.ar})\nNegative: text, watermark, extra limbs, blurry`;
        return `${subject}${setting ? `, ${setting}` : ''}, ${style}, cinematic composition, rich detail\nAspect ratio: ${o.ar}`;   // Krea 2
    }
    function renderPicturePrompt() {
        if (S()?.showPicPrompt === false || !hmsOn()) return null;
        const o = state.pic || (state.pic = { what: 'scene', ar: '16:9', fmt: 'krea', who: '' });
        const chars = Array.isArray(state.data && state.data.characters) ? state.data.characters.filter(c => c && plain(c.name)) : [];
        if (o.what === 'one' && !chars.some(c => plain(c.name) === o.who)) o.who = chars.length ? plain(chars[0].name) : '';
        const sel = (label, key, opts) => { const x = h('select', { 'aria-label': label, onchange: (e) => { o[key] = e.target.value; render(); } }, ...opts.map(([v, t]) => h('option', { value: v }, t))); x.value = o[key]; return h('label', { class: 'rpgc-picsel' }, h('small', null, label), x); };
        const text = picPrompt(o);
        const ta = h('textarea', { rows: '5', 'aria-label': 'Picture prompt', readonly: true, class: 'rpgc-pictext' });
        ta.value = text;
        return section('picture', 'Picture prompt', closedByDefault('picture'), null,
            h('div', { class: 'rpgc-row rpgc-picrow' },
                sel('Picture', 'what', [['scene', 'Full scene'], ['one', 'One character'], ['action', 'Action']]),
                o.what === 'one' && chars.length ? sel('Who', 'who', chars.map(c => [plain(c.name), plain(c.name)])) : null,
                sel('Shape', 'ar', [['16:9', '16:9 wide'], ['4:3', '4:3'], ['1:1', '1:1 square'], ['3:4', '3:4 portrait'], ['9:16', '9:16 phone']]),
                sel('For', 'fmt', [['krea', 'Krea 2'], ['qwen', 'Qwen Image'], ['nano', 'Nano Banana']])),
            ta,
            h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn primary', onclick: async () => { try { await navigator.clipboard.writeText(text); state.status = { kind: 'ok', text: 'Picture prompt copied.' }; } catch { ta.select(); state.status = { kind: 'info', text: 'Select the text and copy it.' }; } render(); } }, 'Copy'),
                h('span', { class: 'rpgc-note' }, 'Built from the HUD (place, time, weather) and the people in the scene. Paste it into any image tool. No tokens.')));
    }

    // The category words of the Move picker, in the order the Inventory lists them (backend INV_KINDS and Other).
    const INV_CATS = [['weapon', 'Weapons'], ['armour', 'Armour'], ['magic', 'Magic'], ['medical', 'Medical'], ['food', 'Food and drink'], ['tools', 'Tools'], ['clothes', 'Clothes'], ['money', 'Money'], ['other', 'Other']];
    // The id of an item or a spell in its card: its name's lock key as a plain word (so what is open follows the thing across a push that
    // reorders or adds things, not its place in the list); two names that read the same way get their lock key's hash too.
    const idSlug = (name) => lockKey(name).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    const idHash = (name) => { let n = 0x811c9dc5; for (const c of lockKey(name)) { n ^= c.codePointAt(0); n = Math.imul(n, 0x01000193) >>> 0; } return n.toString(36); };
    function idsOf(prefix, names) {
        const count = new Map();
        for (const n of names) count.set(idSlug(n), (count.get(idSlug(n)) || 0) + 1);
        return names.map(n => { const s = idSlug(n); return !s ? `${prefix}_${idHash(n)}` : count.get(s) > 1 ? `${s}_${idHash(n)}` : s; });
    }
    // The On you card (Design 3, C2 and C3): each item is a chip that opens where it came from, and from there moves to another
    // category. One open at a time (trustGet), the move and its Undo through the shared helpers (035).
    function renderOnYou() {
        const I = state.hms && state.hms.inventory, P = state.hms && state.hms.purse;       // P: money by hand, where the HUD has none
        if ((!I && !P) || S()?.showOnYou === false) return null;
        const card = 'inventory', open = trustGet(card), replyN = state.hms.replyN;
        const E = pEsc;
        const items = new Map();
        const all = (I ? I.groups : []).flatMap(g => g.items), allIds = idsOf('item', all.map(x => x.name));
        const idFor = new Map(all.map((it, i) => [it, allIds[i]]));
        const words = (to) => (INV_CATS.find(([k]) => k === to) || [to, String(to)])[1];
        const ref = (id, it) => ({ id, name: it.name, kind: 'item', key: lockKey(it.name), cur: it.kind, label: words });
        const out = [];
        if (P) out.push(renderPurseRow(P));
        if (I && I.money && I.money.length) out.push(h('div', { class: 'rpgc-row rpgc-invmoney' }, ...I.money.map(m => h('span', { class: 'rpgc-chip' }, `\uD83E\uDE99 ${m.name}: ${m.value}`))));
        let total = 0;
        const groups = (I ? I.groups : []).map(g => {
            const rows = g.items.map(it => { const id = idFor.get(it); items.set(id, it); return { id, it }; });
            total += rows.length;
            const chips = rows.map(({ id, it }) => `<button class="rpgc-chip rpgc-srcchip${open && open.id === id && open.what !== 'moved' ? ' on' : ''}" ${srcBtnAttrs({ id, name: it.name }, !!open && open.id === id && open.what !== 'moved')}>${E(it.name)}${it.qty ? `<b>${E(` \u00D7${it.qty}`)}</b>` : ''}${it.note ? `<small>${E(` (${it.note})`)}</small>` : ''}${it.moved ? `<span class="mv" aria-hidden="true">${hudIcon('src-you', 16)}</span>` : ''}</button>`).join('');
            const mine = open && rows.find(r => r.id === open.id);
            let more = '';
            if (mine && open.what === 'src') more = srcPopHtml({ id: mine.id, name: mine.it.name }, mine.it.prov, { replyN, moved: mine.it.moved, canMove: true, moveLabel: MOVE_TITLE.item, previewOpen: !!open.preview });
            else if (mine && open.what === 'move') more = moveHtml({ kind: 'item', name: mine.it.name, cur: mine.it.kind, groups: [{ opts: INV_CATS.map(([id, label]) => ({ id, label })) }] });
            else if (mine && open.what === 'moved') more = movedHtml(open.moved);
            const box = h('div', { class: 'rpgc-invgroup' });
            box.innerHTML = `<h5>${E(`${INV_ICON[g.key] || ''} ${g.name}`)}</h5><div class="rpgc-chips">${chips}</div>${more}`;
            return box;
        });
        out.push(...groups);
        out.push(h('p', { class: 'rpgc-note' }, 'Read from the HUD\u2019s own lines (Inventory, Items, Equipment, Weapons, Pockets, Gold): no tokens. The Body card\u2019s Treat tray uses the same list.'));
        const sec = section('inventory', 'On you', state.open, I ? `${total} item${total === 1 ? '' : 's'}` : null, ...out);
        sec.addEventListener('click', (ev) => {
            const btn = ev.target && ev.target.closest ? ev.target.closest('button[data-t4act], button[data-t4src]') : null;
            if (!btn || !sec.contains(btn)) return;
            const now = trustGet(card), id = btn.dataset.t4src || (now && now.id), it = items.get(id);
            trustAct(card, btn, it ? ref(id, it) : null);
        });
        trustAfter(sec, card);
        return sec;
    }

    // PRM-17 (Prompt 1, P5): the last reply's block left out who is here, or the minds, so the card shows the reading before it. One note each at
    // the top of the card (hms.leftOut, read by the backend when the state is built; nothing is stored). Returns [] or the notes.
    function renderLeftOutNotes() {
        const lo = (state.hms && state.hms.leftOut) || null;
        if (!lo) return [];
        return [lo.characters ? h('p', { class: 'rpgc-note' }, 'The last reply\'s block left out who is here; this is the reading before it.') : null,
            lo.minds ? h('p', { class: 'rpgc-note' }, 'The last reply\'s block left out the minds; this is the reading before it.') : null].filter(Boolean);
    }

    function renderPeopleAll() {
        const s = S();
        if (!s) return null;
        const r = relOf();
        const rc = (sysCfg().relations) || {};
        const relOn = !!r && rc.enabled !== false;
        const p = partyOf();
        const pcfg = (sysCfg().party) || {};
        const partyOn = !!p && pcfg.enabled !== false && s.enabled;
        const charsOn = !!s.showCharacterThoughts;
        const charList = charsOn && Array.isArray(state.data.characters) ? state.data.characters : [];
        const mindList = (mindsOf() && mindsOf().cfg && mindsOf().people) || [];
        const gateInfo = (sysCfg().gates || {}).enabled !== false ? gatesOf() : null;
        const gateList = gateInfo ? gateInfo.people : [];
        const sheetInfo = charsOf();
        if (!relOn && !partyOn && !charsOn && !mindList.length && !gateList.length && !(sheetInfo && sheetInfo.people.some(q => !q.carded))) return null;
        const people = new Map();
        const keyOf = (name) => { const m = partyMemberFor(plain(name)); return m ? 'p:' + m.key : 'n:' + String(plain(name) || '').trim().toLowerCase(); };
        const put = (name, patch) => {
            if (!plain(name)) return;
            const k = keyOf(name);
            if (!people.has(k)) people.set(k, { key: k, name: plain(name) });
            Object.assign(people.get(k), patch);
        };
        if (relOn) for (const pp of r.people) put(pp.name, { rel: pp });
        if (partyOn) for (const m of p.members) put(m.name, { member: m });
        charList.forEach((c, idx) => put(c.name, { char: c, charIdx: idx }));
        // Minds (FrankenSIM): joined to whoever they belong to; someone known only by an agenda or a fact gets a card of their own
        for (const mp of mindList) {
            const k = keyOf(mp.name);
            const words = (x) => String(x || '').toLowerCase().split(/\s+/).filter(w => w.length >= 3);
            const same = (n) => { if (n === mp.key || n.startsWith(mp.key + ' ') || mp.key.startsWith(n + ' ')) return true; const a = words(n), b = words(mp.key); return !!(a.length && b.length && (a.every(w => b.includes(w)) || b.every(w => a.includes(w)))); };
            const cands = [...people.values()].filter(x => same(String(x.name || '').toLowerCase()));
            const hit = people.get(k) || (cands.length === 1 ? cands[0] : null);
            if (hit) hit.mind = mp; else if (mp.feel || mp.tfdy || mp.present || (mp.knows && mp.knows.length) || mp.agenda) put(mp.name, { mind: mp });
        }
        // Gates: the phase a character is in on their own card, joined to their card here. Someone not otherwise
        // listed gets a card once it matters (in the scene, moved, or a report is waiting); the rest fold away below.
        const gateRest = [];
        const gateNorm = (t) => String(t || '').normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
        for (const gp of gateList) {
            const names = new Set(gp.names || [gp.key]);
            const gw = gp.key.split(/[\s-]+/).filter(w => w.length >= 3);
            const same = (n) => { if (names.has(n)) return true; const a = n.split(/[\s-]+/).filter(w => w.length >= 3); return !!(a.length && gw.length && (a.every(w => gw.includes(w)) || gw.every(w => a.includes(w)))); };
            const cands = [...people.values()].filter(x => same(gateNorm(x.name)));
            if (cands.length === 1) cands[0].gate = gp;
            else if (gp.present || gp.moved || gp.pending.length) put(gp.name, { gate: gp });
            else gateRest.push(gp);
        }
        // Characters: card facts for those who have a card, the story's profile for those who do not
        const profRest = [];
        if (sheetInfo) for (const sh of sheetInfo.people) {
            const names = new Set(sh.names || [sh.key]);
            const sw = sh.key.split(/[\s-]+/).filter(w => w.length >= 3);
            const same = (n) => { if (names.has(n)) return true; const a = n.split(/[\s-]+/).filter(w => w.length >= 3); return !!(a.length && sw.length && (a.every(w => sw.includes(w)) || sw.every(w => a.includes(w)))); };
            const cands = [...people.values()].filter(x => same(gateNorm(x.name)));
            if (cands.length === 1) cands[0].sheet = sh;
            else if (!sh.carded && sh.present) put(sh.name, { sheet: sh });
            else if (!sh.carded) profRest.push(sh);
        }
        // statuses (asleep, out cold, dead, tied up, missing…): on the person's card; someone known only by a status gets one
        for (const b of (state.hms && state.hms.bodies) || []) if (b.party && ![...people.values()].some(x => String(x.name || '').toLowerCase() === b.name.toLowerCase())) put(b.name, {});
        const stList = (state.hms && state.hms.statuses && state.hms.statuses.people) || [];
        for (const sp of stList) {
            const n = String(sp.name || '').trim().toLowerCase();
            const hit = [...people.values()].find(x => String(x.name || '').trim().toLowerCase() === n) || [...people.values()].find(x => { const a = String(x.name || '').toLowerCase(); return a.startsWith(n + ' ') || n.startsWith(a + ' '); });
            if (hit) hit.status = sp; else put(sp.name, { status: sp });
        }
        const all0 = [...people.values()];
        const isDead = (x) => !!(x.status && x.status.list.some(q => q.key === 'dead'));
        const deadRest = all0.filter(isDead);
        const all = all0.filter(x => !isDead(x));
        // someone the reply reports but never shows (a mind or an agenda for a person far away) is not in the scene
        const awayBy = new Map(((state.hms && Array.isArray(state.hms.away)) ? state.hms.away : []).map(a => [String(a.name || '').trim().toLowerCase(), a]));
        for (const x of all) { const a = awayBy.get(String(x.name || '').trim().toLowerCase()) || (x.mind && x.mind.away) || (x.rel && x.rel.away) || null; if (a) x.away = { where: a.where || (x.mind && x.mind.agenda && x.mind.agenda.where) || null }; }
        const here = (x) => !x.away && !!((x.rel && x.rel.present) || (x.member && x.member.present) || x.char || (x.mind && x.mind.present) || (x.gate && x.gate.present && !x.rel && !x.member && !x.mind) || (x.sheet && x.sheet.present && !x.rel && !x.member && !x.mind && !x.gate));
        const f = state.peopleFilter || 'all';
        // people you have never dealt with and who are not here (the story only follows what they do elsewhere) fold away below
        const farOnly = (x) => !here(x) && !x.rel && !x.member && !x.gate && !x.sheet && (x.away || (!x.char && x.mind && !x.mind.present && !(x.mind.pairs && x.mind.pairs.length)));
        const elseRest = all.filter(farOnly);
        const list = all.filter(x => !farOnly(x) && (f === 'all' || (f === 'here' && here(x)) || (f === 'party' && x.member) || (f === 'foes' && x.rel && x.rel.tone === 'neg')));
        // people in the scene first, then the party, then everyone else
        list.sort((a, b) => (here(b) - here(a)) || (!!b.member - !!a.member));
        const layout = rc.layout || (r && r.layout) || 'cards';
        const out = [h('div', { class: 'rpgc-row rpgc-filters', role: 'group', 'aria-label': 'Show' },
            [['all', 'All'], ['here', 'Here'], ['party', 'Party'], ['foes', 'Against you']].map(([k, l]) => h('button', { class: 'rpgc-btn' + (k === f ? ' primary' : ''), 'aria-pressed': k === f ? 'true' : 'false', onclick: () => { state.peopleFilter = k; render(); } }, l)))];
        out.unshift(...renderPeopleNote(), ...renderLeftOutNotes());   // Design 3, C1 (task 88): the folded info note, at the top of the card
        if (partyOn && !s.hmsCompanion && hmsOn()) out.push(h('p', { class: 'rpgc-note' }, 'Party readings ride on the side-panel block, which is switched off. Turn it on in Settings \u2192 HMS engine.'));
        if (gateInfo && gateInfo.pending) out.push(h('p', { class: 'rpgc-gatewait', role: 'status' }, `\uD83D\uDDDD\uFE0F ${gateInfo.pending} reported gate${gateInfo.pending === 1 ? '' : 's'} waiting for your Accept or Dismiss, on the card${gateInfo.pending === 1 ? '' : 's'} below.`));
        if (!all.length) out.push(h('p', { class: 'rpgc-note' }, 'Everyone you deal with shows up here: who is in the scene, how they feel about you, and \u2014 for your party \u2014 their mood, needs and the states their card names.'));
        else if (!list.length) out.push(emptyState('people', f === 'all' && elseRest.length ? 'Nobody is in the scene with you.' : 'Nobody matches.'));
        else if (layout !== 'cards' && relOn) {
            // The compact, hearts and codex views are relationship views; people without a reading use a card.
            const relOnly = list.filter(x => x.rel);
            const rest = list.filter(x => !x.rel);
            const view = renderPeopleLayout(relOnly.map(x => x.rel), layout);
            if (view) out.push(view);
            if (rest.length) out.push(h('div', { class: 'rpgc-cards' }, rest.map(personMerged)));
        } else out.push(h('div', { class: 'rpgc-cards' }, list.map(personMerged)));
        if (partyOn) {
            const input = h('input', { type: 'text', placeholder: 'Add a party member', 'aria-label': 'Add a party member' });
            const add = () => { const v = input.value.trim(); if (!v) return; input.value = ''; send({ type: 'party_member', chatId: state.chatId, op: 'add', name: v }); };
            input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
            if (p.members.length < (p.max || 8)) out.push(h('div', { class: 'rpgc-add' }, input, h('button', { class: 'rpgc-btn', onclick: add }, 'Add to party')));
            if (p.suggest && p.suggest.length) out.push(h('div', { class: 'rpgc-row rpgc-suggest' }, h('span', { class: 'rpgc-note' }, 'Suggested:'),
                p.suggest.map(n => h('button', { class: 'rpgc-btn', title: `Add ${n} to the party`, onclick: () => send({ type: 'party_member', chatId: state.chatId, op: 'add', name: n }) }, '+ ' + n))));
        }
        if (elseRest.length && f === 'all') out.push(simSubdet('people-elsewhere', `\uD83E\uDDED Elsewhere (${elseRest.length}): people the story follows who are not in this scene`, h('div', { class: 'rpgc-cards' }, elseRest.map(personMerged))));
        if (deadRest.length && f === 'all') out.push(simSubdet('people-dead', `\uD83D\uDC80 Deceased (${deadRest.length})`, h('div', { class: 'rpgc-cards rpgc-dead' }, deadRest.map(personMerged)),
            h('p', { class: 'rpgc-note' }, 'Their plans stop and they learn nothing more. A Return by Death (or the world\u2019s own power) that undoes it brings them back here.')));
        if (gateRest.length && f === 'all') out.push(simSubdet('gates-rest', `\uD83D\uDDDD\uFE0F Other gated cards (${gateRest.length}): not met yet, all in Phase 0`, h('div', { class: 'rpgc-cards' }, gateRest.map(gateCard))));
        if (profRest.length && f === 'all') out.push(simSubdet('profiles-rest', `\uD83E\uDEAA Other people the story has profiled (${profRest.length})`, h('div', { class: 'rpgc-cards' }, profRest.map(sheetCard))));
        if (charsOn) out.push(h('div', null, h('button', { class: 'rpgc-btn', onclick: () => { chars().push({ name: 'New character', emoji: '\uD83D\uDE42' }); commit(); } }, 'Add someone to the scene')));
        const alerts = all.reduce((a, x) => a + (x.member ? x.member.alerts.length : 0) + (x.rel ? x.rel.alerts.filter(y => y.sev === 'warn').length : 0), 0) + (gateInfo ? gateInfo.pending : 0);
        const high = all.some(x => x.member && x.member.alerts.some(a => a.sev === 'high'));
        const nHere = all.filter(here).length;
        const sec = section('people', 'People', state.open, alerts ? `${alerts} alert${alerts === 1 ? '' : 's'}` : all.length ? `${nHere} here \u00B7 ${all.length}` : null, ...out);
        if (high) sec.classList.add('alarm');
        return sec;
    }

    // The HUD icons of the status and effects chips (Body & Health 2, B10 and B11; 012-icons.js). hudIconEl: an icon as an element, null for an id
    // with no icon (the chip then keeps its emoji or its plain text). hudEffectIcon: the icon id of an effect named in words ("Stunned", "Heavy
    // bleeding", "Consumption"): an icon's own id or status label first, then the illness and wound-state word list (HUD_LEX).
    function hudIconEl(id, size) {
        const svg = id ? hudIcon(id, size || 16) : '';
        if (!svg) return null;
        const t = document.createElement('template');
        t.innerHTML = svg;
        return t.content.firstChild;
    }
    function hudEffectIcon(name) {
        const n = String(name || '').trim().toLowerCase();
        if (!n) return null;
        const id = n.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        if (HUD_ICONS[id]) return id;
        const kinds = (state.hms && state.hms.statuses && state.hms.statuses.kinds) || [];
        const k = kinds.find(q => String(q.label).toLowerCase() === n || q.key === id.replace(/-/g, '_'));
        if (k && HUD_ICONS[k.key]) return k.key;
        const lx = hudLex(n);
        return lx ? lx[2] : null;
    }
    // a person's status badges, and setting one by hand
    function npcStatusRow(x) {
        const sp = x.status;
        const kinds = (state.hms && state.hms.statuses && state.hms.statuses.kinds) || [];
        if (!kinds.length) return null;
        const hm = (m) => { const d = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(d / 60)).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`; };
        const open = state.npcEdit === x.name;
        const sel = h('select', { 'aria-label': `Status of ${x.name}`, onchange: (e) => { send({ type: 'npc_status', chatId: state.chatId, name: x.name, now: e.target.value ? [e.target.value] : [] }); state.npcEdit = null; } },
            h('option', { value: '' }, 'Fine (no status)'),
            ...['body', 'free', 'mind'].map(g => h('optgroup', { label: { body: 'Body', free: 'Where they are', mind: 'Mind and magic' }[g] }, ...kinds.filter(k => k.group === g).map(k => h('option', { value: k.key }, `${k.emoji} ${k.label}`)))));
        sel.value = sp && sp.list.length === 1 ? sp.list[0].key : '';
        return h('div', { class: 'rpgc-npcst' },
            ...(sp ? sp.list.map(q => {
                // B11: a sick person whose note names an illness ("consumption") shows that illness's icon and label, and keeps "Sick" in the title
                const lx = q.key === 'sick' && sp.note ? hudLex(sp.note) : null;
                const ic = hudIconEl(lx ? lx[2] : q.key, 16), label = lx ? lx[1] : q.label;
                const tail = `${label}${q.until != null ? (q.late ? ' \u00B7 time is up' : ` \u00B7 until ${hm(q.until)}`) : ''}`;
                return h('span', { class: `rpgc-chip st-${q.group}${q.late ? ' hot' : ''}`, title: lx ? `${q.label}: ${sp.note}` : sp.note || null }, ic ? [ic, ` ${tail}`] : `${q.emoji} ${tail}`);
            }) : []),
            sp && sp.note ? h('small', null, sp.note) : null,
            open ? sel : h('button', { class: 'rpgc-mini', title: 'Set a status by hand (asleep, out cold, dead, tied up, missing\u2026)', onclick: () => { state.npcEdit = x.name; render(); } }, sp ? 'Change' : '+ status'));
    }
    // their body, like yours: a party member's wounds, a crippled leg, how the dead died (no head, if beheaded)
    function npcBodyOf(name) {
        const B = (state.hms && state.hms.bodies) || [];
        const n = String(name || '').trim().toLowerCase();
        return B.find(o => o.name.toLowerCase() === n) || B.find(o => { const a = o.name.toLowerCase(); return a.startsWith(n + ' ') || n.startsWith(a + ' '); }) || null;
    }
    function npcBodyFold(x) {
        const b = npcBodyOf(x.name);
        if (!b) return null;
        const q0 = hlQuad, s0 = hlSlime;
        // H2B-31: their body plan sets the zone names: forelegs and paws on a beast or a dragon; a centaur keeps its person's arms, a slime has one body
        const plan = b.H.bio && b.H.bio.plan;
        hlQuad = plan === 'beast' || plan === 'dragon'; hlSlime = plan === 'slime';
        let svg = '';
        const wounds = (b.H.affl || []).filter(a => a.state !== 'healed').slice(0, 6);
        let woundTexts = [];
        try {
            woundTexts = wounds.map(a => `${a.zone ? hlZn(a.zone) + ': ' : ''}${a.text}${a.prosthetic ? ` (${a.prosthetic.kind})` : ''}`);
            svg = hlBodySvg({ ...b.H, locks: b.H.locks || [] }, null).replace(/Your body: press (a part|it) to see its wounds/, `${pEsc(b.name)}\u2019s body`);
        } finally { hlQuad = q0; hlSlime = s0; }
        const pic = h('div', { class: 'rpgc-hlmap rpgc-npcmap' });
        pic.innerHTML = svg;
        const V = b.H.vital;
        const open = b.dead ? true : !!(b.H.gone && b.H.gone.length);
        return h('details', { class: 'rpgc-npcbody', open: open ? true : null }, h('summary', null, b.dead ? '\uD83D\uDC80 How they died' : `\uD83E\uDE7A Body${V && V.rank ? ` \u00B7 ${V.word}` : ''}`),
            h('div', { class: 'rpgc-npcbodyrow' }, pic, h('div', null,
                b.dead ? h('p', { class: 'cause' }, b.dead === 'unknown' ? 'Dead. The story has not said how.' : `Dead: ${b.dead}.`) : null,
                ...(b.H.gone || []).map(g => h('div', { class: 'rpgc-hlgone mini' }, g)),
                wounds.length ? h('ul', null, ...woundTexts.map(t => h('li', null, t))) : null,
                b.H.minor ? null : h('button', { class: 'rpgc-mini', title: 'Which body chart', onclick: () => send({ type: 'npc_status', op: 'figure', chatId: state.chatId, name: b.name, figure: b.figure === 'female' ? 'male' : 'female' }) },
                    b.figure === 'female' ? '\u2640 Female chart' : '\u2642 Male chart', b.figureSrc === 'story' ? ' (from the story)' : ''))));
    }
    // starred people live their own lives off screen; each person's history with you and the others
    const starsOf = () => (state.hms && state.hms.minds && Array.isArray(state.hms.minds.offscreen)) ? state.hms.minds.offscreen : [];
    const isStarred = (name) => { const n = String(name || '').trim().toLowerCase(); return starsOf().some(o => { const a = String(o.name || '').trim().toLowerCase(); return a === n || a.split(' ')[0] === n.split(' ')[0]; }); };
    function starBtn(name) {
        const on = isStarred(name);
        return h('button', { class: 'rpgc-mini star' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', 'aria-label': on ? `Stop following ${name} off screen` : `Follow ${name}'s life off screen`, title: on ? 'Lives their own life off screen (press to stop)' : 'Star: they live their own life off screen, and the story keeps up with them',
            onclick: () => send({ type: 'npc_star', chatId: state.chatId, name, on: !on }) }, on ? '\u2605' : '\u2606');
    }
    function historyFold(x) {
        const hs = state.hms && state.hms.history;
        if (!hs) return null;
        const n = String(x.name || '').trim().toLowerCase();
        const hx = hs[n] || Object.entries(hs).find(([k]) => k.split(' ')[0] === n.split(' ')[0])?.[1];
        if (!hx || (!hx.life.length && !hx.between.length)) return null;
        const ICON = { bond: '\uD83E\uDD1D', moment: '\u2728', milestone: '\uD83C\uDFC1', note: '\uD83D\uDCDD' };
        return simSubdet('hist-' + n, `\uD83D\uDCDC History (${hx.life.length + hx.between.length})`,
            hx.life.length ? h('ul', { class: 'rpgc-plain rpgc-hist' }, hx.life.slice().reverse().map(e => h('li', null, h('span', { 'aria-hidden': 'true' }, ICON[e.kind] || '\u2022'), ' ', e.kind === 'milestone' ? h('b', null, e.text) : e.text, e.when ? h('small', null, ` \u00B7 ${e.when}`) : null))) : null,
            hx.between.length ? h('h4', null, 'Between them') : null,
            hx.between.length ? h('ul', { class: 'rpgc-plain rpgc-hist' }, hx.between.slice().reverse().map(e => h('li', null, e.text, h('small', null, ` \u00B7 ${e.ago ? `${e.ago} repl${e.ago === 1 ? 'y' : 'ies'} ago` : 'this reply'}`)))) : null);
    }
    function renderOffscreen() {
        const list = starsOf();
        if (!list.length) return null;
        const rows = list.map(o => {
            const a = o.agenda;
            const now = o.present ? 'in the scene with you' : a ? [a.where, a.doing].filter(Boolean).join(' \u2014 ') : 'nothing said yet: the story is asked on the next reply';
            const when = a && a.until ? (a.overdue ? `was until ${a.until} (over: asked again)` : `until ${a.until}`) : '';
            return h('div', { class: 'rpgc-offrow' + (o.present ? ' here' : '') },
                h('div', { class: 'head' }, avatarImg(o.name), h('b', null, o.name), starBtn(o.name)),
                h('p', null, now, when ? h('small', null, ` \u00B7 ${when}`) : null),
                a && a.next ? h('p', { class: 'rpgc-note' }, `Next: ${a.next}`) : null,
                a && a.was && a.was.length ? h('ul', { class: 'rpgc-plain rpgc-hist' }, a.was.slice(0, 5).map(w => h('li', null, [w.where, w.doing].filter(Boolean).join(' \u2014 '), h('small', null, ` \u00B7 ${w.ago} repl${w.ago === 1 ? 'y' : 'ies'} ago`)))) : null);
        });
        return section('offscreen', 'Off screen', state.open, String(list.length),
            h('p', { class: 'rpgc-note' }, 'The people you starred live their own lives out of your sight: work, training, errands, friends, plans. When what they were doing is over, the story is asked what they do next. Star someone on their card in People.'),
            ...rows, ...renderFeed());
    }
    function personMerged(x) {
        if (!x.rel && !x.member && !x.char && !x.mind && !x.gate && !x.sheet) {
            // known only by a status
            const c = h('div', { class: 'rpgc-person neutral' + (x.status && x.status.list.some(q => q.key === 'dead') ? ' dead' : '') }, h('div', { class: 'head' }, avatarImg(x.name), h('span', { class: 'name' }, x.name)), npcStatusRow(x), npcBodyFold(x));
            return c;
        }
        const card = personMergedCard(x);
        if (card) { const row = npcStatusRow(x); if (row) card.insertBefore(row, card.children[1] || null); const bf = npcBodyFold(x); if (bf) card.appendChild(bf); if (x.status && x.status.list.some(q => q.key === 'dead')) card.classList.add('dead'); }
        if (card) { const hd = card.querySelector('.head'); if (hd && !(x.status && x.status.list.some(q => q.key === 'dead'))) hd.appendChild(starBtn(x.name)); const hf = historyFold(x); if (hf) card.appendChild(hf); }
        if (card && x.away) {
            card.classList.add('away');
            card.insertBefore(h('div', { class: 'rpgc-awayline' }, h('span', { class: 'rpgc-chip' }, 'not in this scene'), x.away.where ? h('small', null, ` ${x.away.where}`) : null), card.children[1] || null);
        }
        return card;
    }
    function personMergedCard(x) {
        const thoughtsShown = !!(x.char && S().trackerConfig?.presentCharacters?.thoughts?.enabled && plain(x.char.thoughts));
        let card;
        // personCard and mindCard have their own Opinion row, under Mood
        const addMind = () => { for (const el of [x.rel ? null : opinionRow(x.mind.name, x.mind.minor), mindBlock(x.mind)]) if (el) card.appendChild(el); };
        if (x.rel) card = personCard(x.rel, { noDossier: !!x.char });
        else if (x.member) card = partyCard(x.member, { skipConcern: thoughtsShown });
        else if (x.char) { card = charCard(x.char, x.charIdx); if (x.mind) addMind(); if (x.gate) card.appendChild(gateBlock(x.gate)); if (x.sheet) card.appendChild(sheetBlock(x.sheet)); return card; }
        else if (x.mind) { card = mindCard(x.mind); if (x.gate) card.appendChild(gateBlock(x.gate)); if (x.sheet) card.appendChild(sheetBlock(x.sheet)); return card; }
        else if (x.gate) { card = gateCard(x.gate); if (x.sheet) card.appendChild(sheetBlock(x.sheet)); return card; }
        else return sheetCard(x.sheet);
        if (x.mind) addMind();
        if (x.gate) card.appendChild(gateBlock(x.gate));
        if (x.sheet) card.appendChild(sheetBlock(x.sheet));
        if (x.rel && x.member) card.appendChild(partyCard(x.member, { merged: true, skipConcern: thoughtsShown }));
        if (x.char) card.appendChild(charCard(x.char, x.charIdx, { merged: true }));
        if (x.member && x.member.alerts.some(a => a.sev === 'high')) card.classList.add('high');
        return card;
    }

    // ── chapters ──

    const CH_KIND = { manual: 'Chapter', loop: 'Loop', arc: 'Arc', day: 'Day', month: 'Month' };
    function chapterSpan(c) {
        const a = c.start && (c.start.time || c.start.where) ? [c.start.time, c.start.arc].filter(Boolean).join(', ') : null;
        const b = c.end && c.end.time ? c.end.time : null;
        const msgs = c.messages ? `${c.messages} message${c.messages === 1 ? '' : 's'}` : null;
        return [a && b ? `${a} \u2192 ${b}` : a, msgs].filter(Boolean).join(' \u00B7 ');
    }


    // ─────────── New game (the bot's catalog), the OOC guide ───────────
    // The bot's greeting pages are its catalog: pick a start, stack what you like on it, and the
    // command goes in from the Canvas page with the handler line on top, the way the hub asks.
    // the command as the picks build it (handler line, the start, the add-ons)
    function ngBuilt() {
        const ng = state.ng; const c = state.catalog;
        let body = String(ng.start || '').trim();
        for (const m of ng.mods || []) body = body ? (/^with\b/i.test(m) ? `${body} ${m}` : `${body}, ${m}`) : m;
        return c && c.handler ? `${c.handler}\n${body}` : body;
    }
    function ngText() {
        const ng = state.ng;
        if (!ng) return '';
        if (ng.edited !== null && ng.edited !== undefined) return ng.edited;
        return ngBuilt();
    }
    // A change of the picks (add, remove, swap the start) keeps what was typed by hand (H2J-7): only the phrase that changed is
    // added to / removed from / replaced in the hand-edited command, found by comparing the built command before and after.
    function ngChange(mutate) {
        const ng = state.ng;
        const had = ng.edited;
        const before = ngBuilt();
        mutate();
        if (had === null || had === undefined) { ng.edited = null; return; }
        const after = ngBuilt();
        if (had === before) { ng.edited = null; return; }
        let p = 0;
        while (p < before.length && p < after.length && before[p] === after[p]) p++;
        let q = 0;
        while (q < before.length - p && q < after.length - p && before[before.length - 1 - q] === after[after.length - 1 - q]) q++;
        const removed = before.slice(p, before.length - q), added = after.slice(p, after.length - q);
        if (removed) {
            const i = had.indexOf(removed);
            ng.edited = i >= 0 ? had.slice(0, i) + added + had.slice(i + removed.length) : had + added;
        } else if (had.startsWith(before.slice(0, p)) && had.endsWith(before.slice(before.length - q))) ng.edited = had.slice(0, p) + added + had.slice(p);
        else ng.edited = had + added;
    }
    function ngCheckSoon() {
        clearTimeout(state.ngTimer);
        state.ngTimer = setTimeout(() => send({ type: 'catalog_check', chatId: state.chatId, text: ngText() }), 250);
    }
    function ngPick(it, value) {
        const ng = state.ng;
        const cmd = value || it.cmd;
        ngChange(() => {
            if (it.kind === 'example') { ng.start = cmd; ng.mods = []; }
            else if (it.kind === 'start') ng.start = ng.start === cmd ? '' : cmd;
            else ng.mods = ng.mods.includes(cmd) ? ng.mods.filter(x => x !== cmd) : [...ng.mods, cmd];
        });
        ng.fill = null;
        ngCheckSoon(); render();
    }
    function renderNewGame() {
        const info = state.newGame;
        if (!info || S()?.showNewGame === false) return null;
        const C = state.catalog && state.catalog.chatId === state.chatId ? state.catalog : null;
        if (!C && !state.catReq && state.open.newgame !== false) { state.catReq = true; send({ type: 'catalog_get', chatId: state.chatId }); }
        if (!C) return section('newgame', 'New game', state.open, `${info.pages} catalog pages`, h('p', { class: 'rpgc-note' }, 'Reading the bot’s catalog…'));
        if (C.none || !C.pages.length) return null;
        if (!state.ng) state.ng = { page: 0, start: '', mods: [], edited: null, fill: null, warnings: [], filter: '' };
        const ng = state.ng;
        const pg = C.pages[Math.min(ng.page, C.pages.length - 1)];
        const out = [h('p', { class: 'rpgc-note' }, `Built from this bot’s own catalog (its greeting pages). Pick one start, add anything that stacks on it, then Start. The command goes in from the Canvas page${C.handler ? `, with ${C.handler} on the first line` : ''}, as the bot’s hub asks.`)];
        out.push(h('div', { class: 'rpgc-ng-pages', role: 'tablist', 'aria-label': 'Catalog pages' }, C.pages.map((p, i) => h('button', { class: 'rpgc-btn' + (i === ng.page ? ' primary' : ''), role: 'tab', 'aria-selected': i === ng.page ? 'true' : 'false', title: p.note || p.title, onclick: () => { ng.page = i; ng.fill = null; render(); } }, p.title.toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase())))));
        if (pg.note) out.push(h('p', { class: 'rpgc-note' }, pg.note));
        const fIn = h('input', { type: 'search', placeholder: 'Find on this page', 'aria-label': 'Find on this page', value: ng.filter || '' });
        fIn.addEventListener('input', () => { ng.filter = fIn.value; clearTimeout(state.ngF); state.ngF = setTimeout(render, FIND_PAUSE_MS); });
        if (pg.items.length > 12) out.push(fIn);
        const f = (ng.filter || '').toLowerCase();
        const groups = new Map();
        const READY = 'Ready-made (a start and its add-ons in one)';
        for (const it of pg.items) {
            if (f && !`${it.cmd} ${it.label} ${it.desc}`.toLowerCase().includes(f)) continue;
            const key = it.kind === 'example' ? READY : it.section;
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(it);
        }
        // the page's own options first, its worked examples last
        if (groups.has(READY)) { const r = groups.get(READY); groups.delete(READY); groups.set(READY, r); }
        const many = pg.items.length > 20 && !f;
        let firstOpen = true;
        const KIND = { start: 'start', mod: 'add-on', example: 'ready' };
        for (const [sec, items] of groups) {
            const okey = `ng:${pg.index}:${sec}`;
            const openNow = state.open[okey] !== undefined ? state.open[okey] : (!many || (firstOpen && sec !== READY));
            if (sec !== READY) firstOpen = false;
            const det = h('details', { class: 'rpgc-ng-sec' }, h('summary', null, h('span', { class: 'lbl', style: 'display:inline' }, `${sec} (${items.length})`)), ...items.map(it => {
                const on = ng.start === it.cmd || ng.mods.includes(it.cmd);
                const fill = ng.fill && ng.fill.cmd === it.cmd;
                const btn = h('button', { class: 'rpgc-ng-item' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: () => {
                    if (it.fields && it.fields.length && !on) { ng.fill = { cmd: it.cmd, values: {} }; render(); return; }
                    ngPick(it);
                } },
                    h('span', { class: 'k' }, KIND[it.kind] || it.kind), h('span', { class: 'c' }, it.cmd),
                    it.label && it.label !== sec && it.label !== it.cmd ? h('span', { class: 'rpgc-note' }, ` · ${it.label}`) : null,
                    it.desc ? h('span', { class: 'd' }, it.desc) : null);
                if (!fill) return btn;
                // the blanks in [brackets]: fill them, or leave an optional one empty
                const ins = it.fields.map(name => { const i = h('input', { type: 'text', placeholder: name, 'aria-label': name }); i.addEventListener('input', () => { ng.fill.values[name] = i.value; }); return i; });
                const done = () => {
                    let v = it.cmd;
                    for (const name of it.fields) { const val = String(ng.fill.values[name] || '').trim(); v = v.split(`[${name}]`).join(val); }
                    ngPick(it, v.replace(/\s{2,}/g, ' ').replace(/\s+,/g, ',').trim());
                };
                return h('div', null, btn, h('div', { class: 'rpgc-row' }, ...ins, h('button', { class: 'rpgc-btn primary', onclick: done }, 'Add')));
            }));
            det.open = !!openNow || !!f;
            det.addEventListener('toggle', () => { state.open[okey] = det.open; });
            out.push(det);
        }
        if (!groups.size) out.push(h('p', { class: 'rpgc-note' }, 'Nothing on this page matches.'));
        // what you have so far
        const chosen = [ng.start ? h('span', { class: 'rpgc-chip', style: 'font-weight:600' }, ng.start, ' ', h('button', { class: 'rpgc-mini', 'aria-label': 'Remove the start', onclick: () => { ngChange(() => { ng.start = ''; }); ngCheckSoon(); render(); } }, '✕')) : h('span', { class: 'rpgc-note' }, 'No start yet.'),
            ...ng.mods.map(m => h('span', { class: 'rpgc-chip' }, m, ' ', h('button', { class: 'rpgc-mini', 'aria-label': `Remove ${m}`, onclick: () => { ngChange(() => { ng.mods = ng.mods.filter(x => x !== m); }); ngCheckSoon(); render(); } }, '✕')))];
        const ta = h('textarea', { class: 'rpgc-ng-cmd', 'aria-label': 'Your start command', value: ngText(), rows: '3' });
        ta.addEventListener('input', () => { ng.edited = ta.value; ngCheckSoon(); });
        out.push(h('div', { class: 'rpgc-set' }, h('h4', null, 'Your start'), h('div', { class: 'rpgc-chips' }, ...chosen), ta,
            ...(ng.warnings || []).map(w => h('p', { class: 'rpgc-ng-warn' }, '⚠ ' + w,
                /"with RBD"/.test(w) ? h('button', { class: 'rpgc-btn', style: 'margin-left:6px', onclick: () => { ngChange(() => { if (!ng.mods.includes('with RBD')) ng.mods = ['with RBD', ...ng.mods]; }); ngCheckSoon(); render(); } }, 'Add "with RBD"') : null)),
            h('div', { class: 'rpgc-row' },
                h('button', { class: 'rpgc-btn primary', disabled: !ngText().trim() ? true : null, onclick: () => send({ type: 'newgame_start', chatId: state.chatId, text: ngText() }) }, 'Start the game'),
                h('button', { class: 'rpgc-btn', onclick: async () => { try { await navigator.clipboard.writeText(ngText()); } catch { /* no clipboard */ } } }, 'Copy'),
                h('button', { class: 'rpgc-btn', onclick: () => { state.ng = null; render(); } }, 'Clear'))));
        // A story from another chat: the bot's Start Continuer line, the old HUD, and the last messages.
        if (C.continuer) {
            const rs = state.ngResume || (state.ngResume = { hud: '', tail: '', sum: '', warn: false });
            const hudTa = h('textarea', { rows: '6', 'aria-label': 'The last HUD from your old chat', placeholder: 'Paste the last WORLD STATE HUD from your old chat (from ### WORLD STATE ### down to ***)', style: 'width:100%;box-sizing:border-box' });
            hudTa.value = rs.hud;
            hudTa.addEventListener('input', () => { rs.hud = hudTa.value; });
            const tailTa = h('textarea', { rows: '4', 'aria-label': 'Your last few messages', placeholder: 'Optional: paste your last few messages, so the story picks up mid-scene', style: 'width:100%;box-sizing:border-box' });
            tailTa.value = rs.tail;
            tailTa.addEventListener('input', () => { rs.tail = tailTa.value; });
            const sumTa = h('textarea', { rows: '4', 'aria-label': 'A summary of the story so far', placeholder: 'Optional: a summary of the story so far (the old chat\u2019s Summary, or your own notes)', style: 'width:100%;box-sizing:border-box' });
            sumTa.value = rs.sum || '';
            sumTa.addEventListener('input', () => { rs.sum = sumTa.value; });
            const resumeText = () => `${C.continuer}\nResume from this HUD.\n\n${rs.hud.trim()}${rs.tail.trim() ? `\n\nMy last messages:\n${rs.tail.trim()}` : ''}${(rs.sum || '').trim() ? `\n\nThe story so far:\n${rs.sum.trim()}` : ''}`;
            const det = h('details', { class: 'rpgc-ng-sec' },
                h('summary', null, h('span', { class: 'lbl', style: 'display:inline' }, 'Resume an old campaign instead')),
                h('p', { class: 'rpgc-note' }, `For a story you began in another chat. Paste its last HUD: that is the save file. Add your last few messages and a summary of the story if you have them, so it picks up mid-scene. The line ${C.continuer} goes first, as the bot asks.`),
                hudTa, tailTa, sumTa,
                rs.warn ? h('p', { class: 'rpgc-ng-warn' }, '⚠ Paste the HUD first: it must include the WORLD STATE heading.') : null,
                h('div', { class: 'rpgc-row' },
                    h('button', { class: 'rpgc-btn primary', onclick: () => {
                        if (!/WORLD STATE/i.test(rs.hud)) { rs.warn = true; render(); return; }
                        rs.warn = false;
                        send({ type: 'newgame_start', chatId: state.chatId, text: resumeText() });
                    } }, 'Resume the campaign'),
                    h('button', { class: 'rpgc-btn', onclick: async () => { try { await navigator.clipboard.writeText(resumeText()); } catch { /* no clipboard */ } } }, 'Copy')));
            det.open = state.open['ng:resume'] === true || !!rs.warn;
            det.addEventListener('toggle', () => { state.open['ng:resume'] = det.open; });
            out.push(det);
        }
        return section('newgame', 'New game', state.open, `${C.pages.length} pages`, ...out);
    }

    // The bot's OOC guide: a question outside the story, answered in voice, the story untouched.
    function renderOoc() {
        const o = state.ooc;
        if (!o || (!o.guide && !(o.log && o.log.length)) || S()?.showOoc === false) return null;
        const busy = !!o.busy || (state.status && state.status.kind === 'busy' && /guide/i.test(state.status.text || ''));
        const qIn = h('textarea', { rows: '2', placeholder: o.guide ? `Ask ${o.guide} anything about the world, the rules or the commands` : 'Ask about the world, the rules or the commands', 'aria-label': 'Your OOC question', style: 'width:100%;box-sizing:border-box' });
        if (state.oocDraft) qIn.value = state.oocDraft;
        qIn.addEventListener('input', () => { state.oocDraft = qIn.value; });
        const gIn = h('input', { type: 'text', placeholder: o.guide ? `Guide: ${o.guide}` : 'Guide (optional)', 'aria-label': 'Another guide (optional)', value: state.oocGuide || '', style: 'flex:1;min-width:0' });
        gIn.addEventListener('input', () => { state.oocGuide = gIn.value; });
        const ask = (inChat) => { const q = qIn.value.trim(); if (!q) return; send({ type: inChat ? 'ooc_chat' : 'ooc_ask', chatId: state.chatId, question: q, guide: (state.oocGuide || '').trim() }); state.oocDraft = ''; qIn.value = ''; };
        const out = [h('p', { class: 'rpgc-note' }, `${o.guide ? `${o.guide} is this bot’s guide. ` : ''}Ask here and the answer stays in this panel: no HUD, no time passes, the story never sees it. "Ask in the story" posts it in the chat as ${o.trigger.startsWith('[') ? `${o.trigger} …]` : `${o.trigger} …`} instead.`), qIn,
            h('div', { class: 'rpgc-row' }, gIn,
                h('button', { class: 'rpgc-btn primary', disabled: busy ? true : null, onclick: () => ask(false) }, busy ? 'Asking…' : 'Ask'),
                h('button', { class: 'rpgc-btn', title: 'Post it in the chat with the bot’s own trigger; that turn gets no HUD and no side-panel block', onclick: () => ask(true) }, 'Ask in the story'))];
        for (const x of (o.log || []).slice().reverse().slice(0, 8)) out.push(h('div', null, h('div', { class: 'rpgc-ooc-q' }, `❓ ${x.q}`), h('div', { class: 'rpgc-ooc-a' }, h('b', null, `${x.guide}: `), x.a)));
        if (o.log && o.log.length) out.push(h('button', { class: 'rpgc-btn', onclick: () => send({ type: 'ooc_clear', chatId: state.chatId }) }, 'Clear the answers'));
        return section('ooc', `OOC guide${o.guide ? ` — ${o.guide}` : ''}`, closedByDefault('ooc'), o.log && o.log.length ? String(o.log.length) : null, ...out);
    }

    // ─────────── the Chronicle ───────────
    // The story's timeline: key moments, milestones, relationship history and plot points, newest first,
    // grouped by loop and day. What is already in the Memory Cortex is ticked; the latest reply waits
    // until you answer it, because a swipe could still change it.
    const CHRON_ICON = { moment: '★', note: '✎', bond: '💞', plot: '🧭', milestone: '◆', place: '📍' };
    const CHRON_FILTERS = [['all', 'All'], ['moment', '★ Moments'], ['bond', '💞 Bonds'], ['plot', '🧭 Plot'], ['milestone', '◆ Milestones'], ['place', '📍 Places']];
    const CHRON_MODE = { off: 'writes nothing by itself', key: 'writes only the biggest moments', most: 'writes key moments, bonds, plot and milestones', all: 'writes everything, places too' };
    function chronTime(ms) { if (!ms) return ''; const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
    function renderChronicle() {
        const info = state.chronicle;
        if (!info || S()?.showChronicle === false || (isObj(S()?.chronicle) && S().chronicle.enabled === false)) return null;
        const D = state.chronData && state.chronData.chatId === state.chatId ? state.chronData : null;
        const fresh = D && D.version === info.version;
        if (!fresh && !state.chronReq && state.open.chronicle !== false) { state.chronReq = true; send({ type: 'chronicle_get', chatId: state.chatId }); }
        if (!D) return section('chronicle', 'Chronicle', state.open, null, h('p', { class: 'rpgc-note' }, 'Reading the story…'));
        const all = D.entries || [];
        const f = state.chronFilter || 'all';
        const showHidden = !!state.chronHidden;
        const who = state.chronWho || null;
        const list = all.filter(e => (showHidden || !e.hidden) && (f === 'all' || e.kind === f || (f === 'moment' && (e.kind === 'note' || e.star)))
            && (!who || (e.who || []).some(n => n.toLowerCase() === who.toLowerCase()))).slice().reverse();
        const limit = state.chronShow || 40;
        const out = [];
        out.push(h('div', { class: 'rpgc-row rpgc-filters', role: 'group', 'aria-label': 'Show' },
            CHRON_FILTERS.map(([k, l]) => h('button', { class: 'rpgc-btn' + (k === f ? ' primary' : ''), 'aria-pressed': k === f ? 'true' : 'false', onclick: () => { state.chronFilter = k; state.chronShow = 40; render(); } }, l))));
        const noteIn = h('input', { type: 'text', placeholder: 'Add a moment of your own', 'aria-label': 'Add a moment of your own', maxlength: '240' });
        const addNote = () => { const t = noteIn.value.trim(); if (!t) return; send({ type: 'chronicle_edit', chatId: state.chatId, op: 'note', text: t }); noteIn.value = ''; };
        noteIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') addNote(); });
        out.push(h('div', { class: 'rpgc-chron-add' }, noteIn, h('button', { class: 'rpgc-btn', onclick: addNote }, 'Add')));
        // one person's timeline: everything between you and them, from the first meeting on
        if (who) out.push(h('div', { class: 'rpgc-row' }, h('span', { class: 'rpgc-note' }, 'Only '), h('b', null, who),
            h('button', { class: 'rpgc-mini', 'aria-label': 'Show everyone', title: 'Show everyone', onclick: () => { state.chronWho = null; render(); } }, '\u2715')));
        if (!all.length) out.push(h('p', { class: 'rpgc-note' }, 'Nothing yet. The Chronicle fills itself from the story: a new arc, a rank or level, a power gained, a death and its loop, quests, first meetings, how people come to feel about you, and the key moments the story flags.'));
        else if (!list.length) out.push(h('p', { class: 'rpgc-note' }, 'Nothing matches.'));
        let loop = undefined, day = undefined, ul = null;
        for (const e of list.slice(0, limit)) {
            if (D.loops && e.loop !== loop) { loop = e.loop; day = undefined; out.push(h('div', { class: 'rpgc-chron-loop' }, e.loop ? `Loop ${e.loop}` : 'Before the loops')); }
            const dpart = (e.when || '').split(',')[0].trim();
            if (dpart !== day || !ul) { day = dpart; if (dpart) out.push(h('div', { class: 'rpgc-chron-day' }, dpart)); ul = h('ul', { class: 'rpgc-chron-list' }); out.push(ul); }
            const tpart = (e.when || '').includes(',') ? e.when.split(',').slice(1).join(',').trim() : (/^\d{1,2}:\d{2}/.test(e.when || '') ? e.when : '');
            const status = e.sent ? h('span', { class: 'st sent', title: 'In the Memory Cortex', 'aria-label': 'In the Memory Cortex' }, '✓')
                : !e.settled ? h('span', { class: 'st wait', title: 'Waits until you answer this reply — a swipe could still change it', 'aria-label': 'Waits for your answer' }, '⏳')
                : e.goes && !e.hidden ? h('span', { class: 'st wait', title: 'Goes into the Memory Cortex with the next write', 'aria-label': 'Next write' }, '•')
                : h('span', { class: 'st', title: 'Stays in the Chronicle (below what you chose to write)', 'aria-label': 'Stays here' }, '');
            const cls = ['rpgc-chron-item', e.kind, e.star ? 'star' : '', e.imp >= 8 ? 'big' : '', e.hidden ? 'hidden' : ''].filter(Boolean).join(' ');
            ul.appendChild(h('li', { class: cls },
                h('span', { class: 'ic', 'aria-hidden': 'true' }, CHRON_ICON[e.kind] || '•'),
                h('span', { class: 'tx' }, tpart ? h('span', { class: 'tm' }, tpart) : null, e.text,
                    e.who && e.who.length ? h('span', { class: 'who' }, e.who.map(n => h('button', { class: 'rpgc-chip', style: 'cursor:pointer;background:none;color:inherit;font:inherit;font-size:11px', title: `Only ${n}: their timeline with you`, onclick: () => { state.chronWho = n; state.chronShow = 40; render(); } }, n))) : null),
                h('span', { class: 'act' }, status,
                    h('button', { class: 'rpgc-mini star', title: e.star ? 'Unstar' : 'Star: a key moment, always written', 'aria-label': e.star ? `Unstar: ${e.text}` : `Star: ${e.text}`, onclick: () => send({ type: 'chronicle_edit', chatId: state.chatId, op: 'star', id: e.id }) }, e.star ? '★' : '☆'),
                    e.user && e.noteId ? h('button', { class: 'rpgc-mini', title: 'Delete your note', 'aria-label': `Delete your note: ${e.text}`, onclick: () => send({ type: 'chronicle_edit', chatId: state.chatId, op: 'unnote', noteId: e.noteId }) }, '🗑')
                        : h('button', { class: 'rpgc-mini', title: e.hidden ? 'Show it again' : 'Hide it: never written to the Memory Cortex', 'aria-label': e.hidden ? `Show again: ${e.text}` : `Hide: ${e.text}`, onclick: () => send({ type: 'chronicle_edit', chatId: state.chatId, op: 'hide', id: e.id }) }, e.hidden ? '↺' : '✕'))));
        }
        if (list.length > limit) out.push(h('button', { class: 'rpgc-btn', onclick: () => { state.chronShow = limit + 60; render(); } }, `Show ${Math.min(60, list.length - limit)} more`));
        if (all.some(e => e.hidden)) out.push(h('label', { class: 'rpgc-row' }, (() => { const cb = h('input', { type: 'checkbox', 'aria-label': 'Show hidden entries' }); cb.checked = showHidden; cb.addEventListener('change', () => { state.chronHidden = cb.checked; render(); }); return cb; })(), h('span', { class: 'rpgc-note' }, `Show hidden (${all.filter(e => e.hidden).length})`)));
        // the Memory Cortex
        const c = D.cortex || {};
        const busy = !!c.busy || (state.status && state.status.kind === 'busy' && /Chronicle/.test(state.status.text || ''));
        const waiting = all.filter(e => !e.settled && e.goes && !e.hidden).length;
        out.push(h('div', { class: 'rpgc-chron-cortex' },
            h('div', null, h('b', null, 'Memory Cortex: '), c.on === true ? h('span', { class: 'on' }, 'on') : c.on === false ? h('span', { class: 'off' }, 'not available') : h('span', null, 'unknown'),
                ` · ${CHRON_MODE[c.mode] || ''}`),
            c.note ? h('p', { class: 'rpgc-note' }, c.note) : null,
            h('p', { class: 'rpgc-note' }, `${c.sent || 0} written${c.last ? `, last at ${chronTime(c.last)}` : ''}.${waiting ? ` ${waiting} wait${waiting === 1 ? 's' : ''} until you answer the latest reply.` : ''} ✓ written · ⏳ waits for your answer · • next write`),
            h('div', { class: 'rpgc-row' },
                h('button', { class: 'rpgc-btn primary', disabled: busy ? true : null, onclick: () => send({ type: 'chronicle_sync', chatId: state.chatId }) }, busy ? 'Writing…' : 'Write now'),
                h('button', { class: 'rpgc-btn', disabled: busy ? true : null, title: 'Use this after a Memory Cortex rebuild. The Cortex skips facts it already has, so nothing doubles.', onclick: async () => {
                    const res = ctx.ui.showConfirm ? await ctx.ui.showConfirm({ title: 'Write everything again?', message: 'Every entry goes to the Memory Cortex once more. Facts it already has are skipped, so nothing doubles. Useful after a Cortex rebuild.', confirmLabel: 'Write again' }) : { confirmed: true };
                    if (res?.confirmed) send({ type: 'chronicle_sync', chatId: state.chatId, again: true });
                } }, 'Write everything again'))));
        const sent = all.filter(e => e.sent).length;
        return section('chronicle', 'Chronicle', state.open, `${all.filter(e => !e.hidden).length}${sent ? ` · ${sent} in the Cortex` : ''}`, ...out);
    }

    function renderChronicleSettings() {
        const s = S();
        const C = () => (s.chronicle = isObj(s.chronicle) ? s.chronicle : {});
        const mode = h('select', { 'aria-label': 'Write to the Memory Cortex', onchange: (e) => { C().cortex = e.target.value; saveSettings(false); } },
            h('option', { value: 'off' }, 'Off — only when I press Write now'),
            h('option', { value: 'key' }, 'Only the biggest moments'),
            h('option', { value: 'most' }, 'Key moments, bonds, plot and milestones (recommended)'),
            h('option', { value: 'all' }, 'Everything, places too'));
        mode.value = ['off', 'key', 'most', 'all'].includes(C().cortex) ? C().cortex : 'most';
        return section('s-chronicle', 'Chronicle', closedByDefault('s-chronicle'), null,
            h('p', { class: 'rpgc-note' }, 'The story’s timeline, read from the chat: a new arc, a rank or level, a power gained, a death and the loop it ends, quests, the first time at a place, first meetings and how people come to feel about you, and the key moments the story flags. A swipe or an edit changes it with the chat.'),
            toggle('Chronicle', () => C().enabled !== false, v => { C().enabled = v; }),
            toggle('Ask the story for its key moments', () => C().moments !== false, v => { C().moments = v; }, 'A promise, a confession, a betrayal, a death, a secret learned. About 60 tokens of request in the side-panel block; most replies answer [].'),
            C().moments !== false ? toggle('\u2026 and milestones in other people\u2019s lives', () => C().milestones !== false, v => { C().milestones = v; }, 'A promotion, an oath, a loss, a new rank, joining a group: on screen or off. About 50 tokens more. They show in each person\u2019s History (2.9).') : null,
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Write to the Memory Cortex'), mode),
            h('p', { class: 'rpgc-note' }, 'A reply is written once you answer it, so a swipe never leaves a wrong memory behind. Each entry becomes a fact on the people it is about (the place too, for a key moment), with an importance tag the Cortex keeps when it trims. Relationships become one "relationship" link per person toward you. Your own milestones go on you. A loop undone by Return by Death is written as undone. The Cortex only adds: what was written stays, even if you change the chat later — hide an entry before it is written to keep it out. Needs the Memory Cortex switched on in Lumiverse and the extension’s "Memories" permission.'),
            h('p', { class: 'rpgc-note' }, 'Without the Memory Cortex: {{rpgc_chronicle}} in a preset gives the key moments so far, one line each.'));
    }

    function renderChapter() {
        if (isObj(S()?.chapters) && S().chapters.enabled === false) return null;
        const cs = state.chapters || { list: [], knowledge: [], open: {} };
        const busy = !!cs.busy || (state.status && state.status.kind === 'busy' && /chapter summary/i.test(state.status.text || ''));
        const titleIn = h('input', { type: 'text', placeholder: 'Title (optional)', 'aria-label': 'Chapter title' });
        const out = [
            h('p', { class: 'rpgc-note' }, 'A chapter is a stretch of the story with a summary that rides along with every message, on top of the history \u2014 nothing is removed. End one where the story turns: a death and a rewind, the end of an arc, the end of a day.'),
            h('div', { class: 'rpgc-row' }, titleIn,
                h('button', { class: 'rpgc-btn primary', disabled: busy ? true : null, onclick: () => send({ type: 'chapter_end', chatId: state.chatId, title: titleIn.value.trim(), summarize: true }) }, busy ? 'Summarising\u2026' : 'End chapter and summarise'),
                h('button', { class: 'rpgc-btn', disabled: busy ? true : null, onclick: () => send({ type: 'chapter_end', chatId: state.chatId, title: titleIn.value.trim(), summarize: false }) }, 'End chapter'))
        ];
        const openNow = cs.list.filter(c => c.status === 'open');
        if (openNow.length) out.push(h('p', { class: 'rpgc-note' }, 'Now: ' + openNow.map(c => `${c.title}${c.start && c.start.time ? ` since ${c.start.time}` : ''}`).join(' \u00B7 ')));
        for (const c of cs.list.slice().reverse()) {
            const editing = state.chEdit === c.id;
            const ta = editing ? h('textarea', { rows: '6', 'aria-label': `Summary of ${c.title}`, value: c.summary }) : null;
            const tIn = editing ? h('input', { type: 'text', value: c.title, 'aria-label': 'Chapter title' }) : null;
            const det = h('details', { class: 'rpgc-chapter ' + c.kind + (c.summarized ? '' : ' unsummarised') },
                h('summary', null, h('span', { class: 'rpgc-chip kind' }, CH_KIND[c.kind] || 'Chapter'), h('b', null, c.title),
                    h('span', { class: 'rpgc-note' }, ` ${chapterSpan(c)}`), c.status === 'open' ? h('span', { class: 'rpgc-chip here' }, 'open') : null,
                    !c.summarized ? h('span', { class: 'rpgc-chip' }, 'not summarised') : c.inPrompt ? null : h('span', { class: 'rpgc-chip' }, 'left out'),
                    c.summarized && c.stale ? h('span', { class: 'rpgc-chip', title: 'Messages in this chapter changed after the summary was written.' }, 'may be out of date') : null),
                editing ? h('div', { class: 'rpgc-set' }, tIn, ta, h('div', { class: 'rpgc-row' },
                    h('button', { class: 'rpgc-btn primary', onclick: () => { send({ type: 'chapter_edit', chatId: state.chatId, id: c.id, title: tIn.value, summary: ta.value }); state.chEdit = null; } }, 'Save'),
                    h('button', { class: 'rpgc-btn', onclick: () => { state.chEdit = null; render(); } }, 'Cancel')))
                    : c.summary ? h('p', { class: 'rpgc-chsum' }, c.summary) : h('p', { class: 'rpgc-note' }, 'No summary yet.'),
                !editing && c.ended ? h('p', { class: 'rpgc-note' }, `It ended: ${c.ended}`) : null,
                !editing && c.learned && c.learned.length ? h('div', { class: 'rpgc-set' }, h('h4', null, 'What you uncovered'), h('ul', null, c.learned.map(l => h('li', null, l)))) : null,
                !editing ? h('div', { class: 'rpgc-row' },
                    h('button', { class: 'rpgc-btn', disabled: busy ? true : null, onclick: () => send({ type: 'chapter_summarize', chatId: state.chatId, id: c.id }) }, c.summarized ? (c.stale ? 'Re-summarise' : 'Summarise again') : 'Summarise'),
                    h('button', { class: 'rpgc-btn', onclick: () => { state.chEdit = c.id; state.open['ch-' + c.id] = true; render(); } }, 'Edit'),
                    c.summarized ? h('label', { class: 'rpgc-row' }, (() => { const cb = h('input', { type: 'checkbox', 'aria-label': 'Send with every message' }); cb.checked = c.inPrompt; cb.addEventListener('change', () => send({ type: 'chapter_edit', chatId: state.chatId, id: c.id, inPrompt: cb.checked })); return cb; })(), h('span', null, 'Send with every message')) : null,
                    h('button', { class: 'rpgc-btn danger', onclick: async () => {
                        const res = ctx.ui.showConfirm ? await ctx.ui.showConfirm({ title: 'Delete this chapter?', message: `"${c.title}" and its summary are removed. The messages stay.`, variant: 'danger', confirmLabel: 'Delete' }) : { confirmed: true };
                        if (res?.confirmed) send({ type: 'chapter_delete', chatId: state.chatId, id: c.id });
                    } }, 'Delete')) : null);
            det.open = !!state.open['ch-' + c.id] || editing;
            det.dataset.openKey = 'ch-' + c.id; det.addEventListener('toggle', () => { state.open['ch-' + c.id] = det.open; });
            out.push(det);
        }
        if (cs.knowledge && cs.knowledge.length) {
            const kIn = h('input', { type: 'text', placeholder: 'Add something you know', 'aria-label': 'Add something you know' });
            kIn.addEventListener('keydown', (e) => { if (e.key === 'Enter' && kIn.value.trim()) { send({ type: 'knowledge_edit', chatId: state.chatId, op: 'add', text: kIn.value.trim() }); kIn.value = ''; } });
            out.push(h('div', { class: 'rpgc-set rpgc-knowledge' }, h('h4', null, 'What you know from earlier loops'),
                h('p', { class: 'rpgc-note' }, 'Only you remember these. They ride along with every message, so the story knows what you know.'),
                h('ul', null, cs.knowledge.map(k => h('li', null, k.loop ? h('span', { class: 'rpgc-chip kind' }, `Loop ${k.loop}`) : null, ' ', k.text,
                    h('button', { class: 'rpgc-mini', 'aria-label': `Forget: ${k.text}`, onclick: () => send({ type: 'knowledge_edit', chatId: state.chatId, op: 'remove', text: k.text }) }, '\u2715')))),
                kIn));
        }
        const cp = state.checkpoint;
        if (cp) out.push(h('div', { class: 'rpgc-set' }, h('p', { class: 'rpgc-note' }, `From an older version: ${cp.hiddenCount} message${cp.hiddenCount === 1 ? ' is' : 's are'} hidden from the prompt before #${cp.index}.`),
            h('button', { class: 'rpgc-btn', onclick: () => send({ type: 'clear_checkpoint', chatId: state.chatId }) }, 'Show them again')));
        const n = cs.list.filter(c => c.summarized && c.inPrompt).length;
        return section('chapter', 'Chapters', state.open, cs.list.length ? `${cs.list.length}${n ? ` \u00B7 ${n} in the prompt` : ''}` : null, ...out);
    }

    function renderChapterSettings() {
        const s = S();
        const C = () => (s.chapters = isObj(s.chapters) ? s.chapters : {});
        const len = h('select', { 'aria-label': 'Summary length', onchange: (e) => { C().length = e.target.value; saveSettings(false); } },
            h('option', { value: 'short' }, 'Short \u2014 a few sentences'), h('option', { value: 'medium' }, 'Medium \u2014 a paragraph or two'), h('option', { value: 'long' }, 'Long \u2014 several paragraphs'));
        len.value = C().length || 'medium';
        return section('s-chapters', 'Chapters', closedByDefault('s-chapters'), null,
            h('p', { class: 'rpgc-note' }, 'Memory at the scale the story is cut at. You can always end a chapter by hand. The kinds below are found by the extension from the HUD, so they work in HMS chats.'),
            toggle('Loops (Return by Death)', () => !!C().loops, v => { C().loops = v; }, 'A new loop starts when the HUD clock goes back. Its summary is sent as what it is \u2014 undone, remembered only by you \u2014 and what you uncovered collects into one list.'),
            toggle('Arcs', () => !!C().arcs, v => { C().arcs = v; }, 'A new chapter each time the Arc line changes.'),
            toggle('Days', () => !!C().days, v => { C().days = v; }, 'A new chapter each in-story day.'),
            toggle('Months', () => !!C().months, v => { C().months = v; }, 'A new chapter each month of the calendar \u2014 the school year in Classroom of the Elite.'),
            toggle('Summarise a chapter as soon as it closes', () => !!C().autoSummarize, v => { C().autoSummarize = v; }, 'One model call per closed chapter. Off: press Summarise in the Chapters card.'),
            h('div', { class: 'rpgc-row' }, h('span', { class: 'lbl' }, 'Summary length'), len),
            toggle('Send summaries with every message', () => C().inPrompt !== false, v => { C().inPrompt = v; }, 'On top of the history; nothing is removed from the prompt.'),
            toggle('Give them to fights too', () => C().inFights !== false, v => { C().inFights = v; }, 'Fight setups read the story so far, so a fight remembers who these people are to you.'));
    }

