    // ─────────── weather overlay ───────────

    let weatherLayer = null;
    let weatherKey = '';

    function parseHour(timeStr) {
        if (!timeStr) return null;
        const t = String(timeStr).toLowerCase();
        if (t.includes('dawn') || t.includes('sunrise')) return 6;
        if (t.includes('early morning')) return 7;
        if (t.includes('midday') || t.includes('noon')) return 12;
        if (t.includes('late afternoon')) return 16;
        if (t.includes('afternoon')) return 14;
        if (t.includes('morning')) return 9;
        if (t.includes('evening') || t.includes('dusk') || t.includes('sunset')) return 19;
        if (t.includes('twilight')) return 20;
        if (t.includes('midnight')) return 0;
        if (t.includes('late night')) return 2;
        if (t.includes('night')) return 22;
        const ampm = t.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/);
        if (ampm) { let h = parseInt(ampm[1], 10); const pm = ampm[3] === 'pm'; if (pm && h !== 12) h += 12; if (!pm && h === 12) h = 0; return h; }
        const mil = t.match(/(\d{1,2}):(\d{2})/);
        if (mil) return parseInt(mil[1], 10);
        return null;
    }
    function timeOfDay(hour) {
        if (hour === null) return 'day';
        if (hour >= 20 || hour < 5) return 'night';
        if (hour >= 5 && hour < 7) return 'dawn';
        if (hour >= 18 && hour < 20) return 'dusk';
        return 'day';
    }
    const WEATHER_PATTERNS = [
        ['blizzard', ['blizzard']],
        ['storm', ['storm', 'thunder', 'lightning']],
        ['wind', ['wind', 'breeze', 'gust', 'gale']],
        ['snow', ['snow', 'flurries']],
        ['rain', ['rain', 'drizzle', 'shower']],
        ['mist', ['mist', 'fog', 'haze']],
        ['sunny', ['sunny', 'clear', 'bright']],
        ['none', ['cloud', 'overcast', 'indoor', 'inside']]
    ];
    function weatherType(text) {
        if (!text) return 'none';
        const t = String(text).toLowerCase();
        for (const [id, pats] of WEATHER_PATTERNS) if (pats.some(p => t.includes(p))) return id;
        return 'none';
    }
    function currentWeather() {
        const b = state.data.infoBox;
        if (!isObj(b)) return { type: 'none', tod: 'day' };
        const w = b.weather;
        const forecast = isObj(w) ? (plain(w.forecast) || plain(w.emoji)) : plain(w);
        const timeObj = b.time;
        const timeStr = isObj(timeObj) ? (timeObj.end || timeObj.start) : plain(timeObj);
        return { type: weatherType(forecast), tod: timeOfDay(parseHour(timeStr)) };
    }
    function px(el, cls, styles) {
        const d = h('div', { class: 'rpgc-wp ' + cls });
        Object.assign(d.style, styles);
        el.appendChild(d);
        return d;
    }
    function buildWeather(type, tod) {
        const layer = h('div', { class: 'rpgc-weather-layer', 'aria-hidden': 'true' });
        layer.style.zIndex = S().weatherForeground ? '9998' : '0';
        const rnd = (a, b) => a + Math.random() * (b - a);
        const add = (type2) => {
            if (type2 === 'snow') for (let i = 0; i < 40; i++) { const f = px(layer, 'rpgc-snow', { left: rnd(0, 100) + '%', fontSize: rnd(8, 16) + 'px', animationDelay: rnd(0, 10) + 's', animationDuration: rnd(9, 18) + 's' }); f.textContent = '\u2744'; }
            if (type2 === 'rain') for (let i = 0; i < 80; i++) px(layer, 'rpgc-rain', { left: rnd(0, 100) + '%', animationDelay: rnd(0, 2) + 's', animationDuration: rnd(0.5, 1) + 's' });
            if (type2 === 'mist') for (let i = 0; i < 5; i++) px(layer, 'rpgc-mist', { top: rnd(0, 80) + '%', opacity: rnd(0.1, 0.3), animationDelay: (i * 2) + 's', animationDuration: (14 + i * 2) + 's' });
            if (type2 === 'wind') for (let i = 0; i < 22; i++) { const l = px(layer, 'rpgc-leaf', { left: rnd(-10, 40) + '%', top: rnd(0, 70) + '%', fontSize: rnd(8, 14) + 'px', animationDelay: rnd(0, 6) + 's', animationDuration: rnd(4, 9) + 's' }); l.textContent = '\u2022'; }
        };
        if (type === 'storm') { add('rain'); layer.appendChild(h('div', { class: 'rpgc-flash' })); const f = layer.lastChild; f.style.animationDuration = rnd(6, 10) + 's'; }
        else if (type === 'blizzard') { add('snow'); add('wind'); }
        else if (type === 'sunny') {
            const glow = h('div', { class: 'rpgc-glow' });
            if (tod === 'night') { Object.assign(glow.style, { width: '160px', height: '160px', right: '12%', top: '10%', background: 'radial-gradient(circle, rgba(220,225,255,.5), transparent 70%)' }); }
            else if (tod === 'dawn') { Object.assign(glow.style, { width: '200px', height: '200px', left: '10%', bottom: '12%', background: 'radial-gradient(circle, rgba(255,190,140,.45), transparent 70%)' }); }
            else if (tod === 'dusk') { Object.assign(glow.style, { width: '200px', height: '200px', right: '10%', bottom: '12%', background: 'radial-gradient(circle, rgba(255,150,120,.45), transparent 70%)' }); }
            else { Object.assign(glow.style, { width: '220px', height: '220px', right: '8%', top: '6%', background: 'radial-gradient(circle, rgba(255,230,150,.4), transparent 70%)' }); }
            layer.appendChild(glow);
        }
        else add(type);
        return layer;
    }
    function updateWeather() {
        const s = S();
        const wantOn = s && s.enabled && s.enableDynamicWeather && state.chatId && state.view === 'trackers';
        if (!wantOn) { removeWeather(); return; }
        const { type, tod } = currentWeather();
        const key = type + '|' + (type === 'sunny' ? tod : '') + '|' + (s.weatherForeground ? 'fg' : 'bg');
        if (type === 'none') { removeWeather(); weatherKey = ''; return; }
        if (key === weatherKey && weatherLayer) return;
        removeWeather();
        weatherKey = key;
        weatherLayer = buildWeather(type, tod);
        document.body.appendChild(weatherLayer);
    }
    function removeWeather() {
        if (weatherLayer) { weatherLayer.remove(); weatherLayer = null; }
    }

    // ─────────── music card ───────────

    function renderSong() {
        const s = S();
        if (!s || !s.enableSpotifyMusic || !state.song || !state.song.display) return null;
        const song = state.song;
        return h('div', { class: 'rpgc-song' },
            h('span', { class: 'note', 'aria-hidden': 'true' }, '\u266A'),
            h('div', { class: 'info' },
                h('div', { class: 't', title: song.song }, song.song),
                h('div', { class: 'a', title: song.artist }, song.artist)),
            h('a', { class: 'rpgc-btn', href: song.webUrl, target: '_blank', rel: 'noopener noreferrer', title: 'Open in Spotify' }, 'Play'),
            h('button', { class: 'rpgc-mini', 'aria-label': 'Dismiss song', onclick: () => { state.song = null; render(); send({ type: 'dismiss_song', chatId: state.chatId }); } }, '\u2715'));
    }

    // ─────────── avatars ───────────

    function avatarKey(name) { return String(name || '').trim().toLowerCase(); }

    function requestAvatar(name) {
        const key = avatarKey(name);
        state.avatarBusy[key] = true;
        render();
        send({ type: 'generate_avatar', chatId: state.chatId, name });
    }
    function avatarFor(name) {
        const key = avatarKey(name);
        const a = state.avatars[key];
        return a && a.url ? a.url : null;
    }
    function avatarControls(name) {
        if (!S()?.enableAvatars) return null;
        const key = avatarKey(name);
        if (state.avatarBusy[key]) return h('span', { class: 'rpgc-note' }, 'drawing\u2026');
        const url = avatarFor(name);
        const draw = h('button', { class: 'rpgc-avatar-btn', onclick: () => requestAvatar(name) }, url ? 'Redraw' : 'Portrait');
        if (!url) return draw;
        return h('span', { class: 'rpgc-avatar-acts' }, draw,
            h('button', {
                class: 'rpgc-avatar-btn',
                'aria-label': `Remove the portrait of ${name}`,
                title: 'Remove this portrait',
                onclick: () => {
                    delete state.avatars[avatarKey(name)];
                    render();
                    send({ type: 'clear_avatar', chatId: state.chatId, name });
                }
            }, '\u2715'));
    }
    function avatarImg(name) {
        const url = avatarFor(name);
        if (!S()?.enableAvatars || !url) return null;
        return h('div', { class: 'rpgc-avatar-wrap' }, h('img', { class: 'rpgc-avatar', src: url, alt: `Portrait of ${name}`, loading: 'lazy' }));
    }


    // ─────────── HMS: World State panel ───────────

    const PIN_SVG = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M9 3h6l-1 6 4 4H6l4-4z"/><path d="M12 13v8"/></svg>';

    function hmsOn() { return !!(state.hms && state.hms.active); }

    function pinBtn(line) {
        if (!state.chatId) return null;
        const on = !!(state.hms.pins && state.hms.pins[line.key]);
        const b = h('button', {
            class: 'rpgc-pin' + (on ? ' on' : ''),
            title: on ? 'Pinned: kept exactly as it is every turn' : 'Pin this line so it is always carried forward unchanged',
            'aria-label': `${on ? 'Unpin' : 'Pin'} ${line.key.replace(/^module:/, '')}`,
            'aria-pressed': on ? 'true' : 'false',
            onclick: (e) => {
                e.preventDefault();
                if (on) delete state.hms.pins[line.key]; else state.hms.pins[line.key] = line.text;
                render();
                send({ type: 'hud_pin', chatId: state.chatId, key: line.key });
            }
        });
        b.innerHTML = PIN_SVG;
        return b;
    }

    function fracParts(value) {
        const m = String(value || '').match(/^\s*(-?[\d,.]+)\s*\/\s*([\d,.]+)/);
        if (!m) return null;
        const cur = Number(m[1].replace(/,/g, ''));
        const max = Number(m[2].replace(/,/g, ''));
        if (!Number.isFinite(cur) || !Number.isFinite(max) || max <= 1) return null;
        return { cur, max };
    }

    function hudFieldEl(f) {
        const label = f.label;
        const frac = label && !/^(year|month|day|standings|seat)\b/i.test(label) ? fracParts(f.value) : null;
        if (frac) {
            return h('span', { class: 'rpgc-hud-f frac' },
                h('span', { class: 'l' }, label),
                statBar(frac.cur, frac.max),
                h('span', { class: 'v rpgc-stat-val' }, f.value));
        }
        return h('span', { class: 'rpgc-hud-f' }, label ? h('span', { class: 'l' }, label) : null, h('span', { class: 'v' + (label && /^(current\s+)?arc$/i.test(label) ? ' rpgc-hud-arc' : '') }, f.value));
    }

    function hudLineEl(line) {
        let body;
        if (line.kind === 'location') {
            const segs = line.segments && line.segments.length ? line.segments : [line.text];
            const parts = [];
            segs.forEach((sg, i) => {
                if (i) parts.push(h('span', { class: 'sep', 'aria-hidden': 'true' }, '\u203A'));
                parts.push(h('span', { class: 'seg' + (/^\(.*\)$/.test(sg) ? ' fold' : ''), title: /^\(.*\)$/.test(sg) ? 'A folded layer: connective, with no entry of its own' : null }, sg));
            });
            body = h('div', { class: 'body rpgc-hud-path', 'aria-label': 'Location' }, parts);
        } else if (line.kind === 'module') {
            body = h('div', { class: 'body' }, h('span', { class: 'rpgc-hud-mod' }, line.text.replace(/^\[|\]$/g, '')));
        } else {
            body = h('div', { class: 'body' }, (line.fields || [{ label: null, value: line.text }]).map(hudFieldEl));
        }
        const pinned = !!(state.hms.pins && state.hms.pins[line.key]);
        return h('div', { class: 'rpgc-hud-row' + (pinned ? ' pinned' : '') }, pinBtn(line), body);
    }

    function guardEl() {
        const g = state.hms.guard;
        if (!g) return null;
        const parts = [];
        if (g.noHud) {
            parts.push(h('div', { class: 'rpgc-status warning', role: 'status' }, 'The latest reply has no WORLD STATE HUD. The engine treats a missing HUD as a render fault, not a state change.'));
            parts.push(h('div', { class: 'rpgc-row' },
                h('button', { class: 'rpgc-btn primary', onclick: () => send({ type: 'hud_insert', chatId: state.chatId }) }, 'Put the last HUD back'),
                h('button', { class: 'rpgc-btn', onclick: () => send({ type: 'hud_dismiss', chatId: state.chatId }) }, 'Dismiss')));
        }
        if (g.swapped) {
            parts.push(h('div', { class: 'rpgc-status ok', role: 'status' }, 'The HUD template changed this turn \u2014 a mode swap, not dropped lines. Nothing to restore.'));
        }
        if (g.cleared && g.cleared.length) {
            parts.push(h('div', { class: 'rpgc-cleared' },
                h('span', { class: 'rpgc-note' }, 'Cleared this turn, as their own rules allow: '),
                g.cleared.map(x => h('span', { class: 'rpgc-chip' }, x.text,
                    h('button', { class: 'rpgc-mini', title: 'If it should still be there, put it back', 'aria-label': `Put back ${x.text}`, onclick: () => send({ type: 'hud_restore', chatId: state.chatId, key: x.key }) }, '\u21BA')))));
        }
        if (g.missing && g.missing.length) {
            parts.push(h('div', { class: 'rpgc-status warning', role: 'status' }, `${g.missing.length} line${g.missing.length === 1 ? '' : 's'} dropped since the last reply. If a line ended by its own rules, dismiss it. Otherwise restore it so its lorebook entry keeps firing.`));
            if (g.missing.some(x => x.carrier)) parts.push(h('div', { class: 'rpgc-status error', role: 'status' }, 'A carrier line is gone. Its printed text is what keeps its entry loaded, so everything that entry holds is dark until it is back.'));
            parts.push(h('div', { class: 'rpgc-guard' }, g.missing.map(x => h('div', { class: 'item' + (x.carrier ? ' carrier' : '') },
                x.carrier ? h('span', { class: 'rpgc-chip carrier', title: 'Carrier line' }, 'carrier') : null,
                h('span', { class: 'line' }, x.text),
                h('button', { class: 'rpgc-btn', onclick: () => send({ type: 'hud_restore', chatId: state.chatId, key: x.key }) }, 'Restore')))));
            parts.push(h('div', { class: 'rpgc-row' },
                g.missing.length > 1 ? h('button', { class: 'rpgc-btn primary', onclick: () => send({ type: 'hud_restore', chatId: state.chatId }) }, 'Restore all') : null,
                h('button', { class: 'rpgc-btn', onclick: () => send({ type: 'hud_dismiss', chatId: state.chatId }) }, 'They ended, dismiss')));
        }
        if (g.restored && g.restored.length) {
            parts.push(h('p', { class: 'rpgc-note' }, `Pinned line${g.restored.length === 1 ? '' : 's'} put back in the last reply: ${g.restored.map(k => k.replace(/^module:/, '')).join(', ')}.`));
        }
        return parts.length ? h('div', { class: 'rpgc-set' }, parts) : null;
    }


    // "Edit the HUD" (task 106): every line of the newest reply's HUD as a field, Remove beside it, a field for a new line. Nothing is
    // sent before Save. The edit is on the lines as they were when it was opened, belongs to that reply (state.hudEdit.msg) and closes when a
    // newer one comes in. It stays open until the backend has taken it ("hud_edited"), so a refused edit loses no words.
    const hudEditName = (l) => l.kind === 'location' ? 'Location' : (l.fields && l.fields[0] && l.fields[0].label) || l.key.replace(/^module:/, '');
    /** Opens the edit on the World State card; from another card it goes there first. */
    function hudEditOpen(go = false) {
        state.hudEdit = { msg: state.hms.messageId, lines: state.hms.hud.lines.filter(l => !l.block), vals: {}, gone: {}, add: '', sent: false, why: null };
        if (go) { state.view = 'trackers'; state.open.world = true; if (wideOn()) { state.widePage = 'world'; state.wideScroll = 0; } }
        render();
        if (go) setTimeout(() => { const d = root.querySelector('details.rpgc-sec[data-open-key="world"]'); if (d) { d.open = true; if (d.scrollIntoView) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, 30);
    }
    function onHudEdited(msg) {
        if (!state.hudEdit || msg.chatId !== state.chatId || msg.messageId !== state.hudEdit.msg) return;
        if (msg.why) Object.assign(state.hudEdit, { sent: false, why: msg.why }); else state.hudEdit = null;
        render();
    }
    function hudEditEl() {
        const E = state.hudEdit, lines = E.lines;
        const box = (label, value, attrs, put) => h('textarea', { 'aria-label': label, rows: Math.min(6, Math.max(1, Math.ceil((value || '').length / 38))), ...attrs,
            oninput: (e) => put(e.target.value), onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) e.preventDefault(); } }, value || '');   // a HUD line is one line
        const save = () => {
            const set = [], remove = [];
            for (const l of lines) {
                if (E.gone[l.key]) remove.push({ key: l.key, was: l.text });
                else if (E.vals[l.key] !== undefined && E.vals[l.key].trim() !== l.text.trim()) set.push({ key: l.key, was: l.text, text: E.vals[l.key] });
            }
            const add = E.add.trim() ? [E.add] : [];
            if (!set.length && !remove.length && !add.length) state.hudEdit = null; else Object.assign(E, { sent: true, why: null });
            render();
            if (E.sent) send({ type: 'hud_edit', chatId: state.chatId, messageId: E.msg, set, remove, add });
        };
        return h('div', { class: 'rpgc-hudedit' },
            h('p', { class: 'rpgc-note' }, 'This changes the newest reply itself, so the story and every card read your words. A condition or a wound the bot keeps is changed here too.'),
            lines.map(l => {
                const gone = !!E.gone[l.key], name = hudEditName(l);
                return h('div', { class: 'line' + (gone ? ' gone' : '') }, box(name, E.vals[l.key] ?? l.text.trim(), { disabled: gone ? true : null }, v => { E.vals[l.key] = v; }),
                    h('button', { class: 'rpgc-mini', 'aria-label': `${gone ? 'Keep' : 'Remove'}: ${name}`, 'aria-pressed': gone ? 'true' : 'false', onclick: () => { E.gone[l.key] = !gone; render(); } }, gone ? 'Keep' : 'Remove'));
            }),
            h('div', { class: 'line' }, box('A new line', E.add, { placeholder: 'A new line, for example: Condition: Fever (mild)' }, v => { E.add = v; })),
            E.why ? h('p', { class: 'rpgc-status warning', role: 'alert' }, E.why) : null,
            h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn primary', disabled: E.sent ? true : null, onclick: save }, 'Save to the reply'),
                h('button', { class: 'rpgc-btn', onclick: () => { state.hudEdit = null; render(); } }, 'Cancel')));
    }

    function renderWorldState() {
        const hud = state.hms.hud;
        if (state.hudEdit && (!hud || state.hudEdit.msg !== state.hms.messageId)) state.hudEdit = null;
        const content = [];
        // the start handlers' ARC NAME LAW: an Arc line that is no key loads nothing, silently
        const ac = state.hms.arcCheck;
        if (ac && ac.ok === false) {
            content.push(h('div', { class: 'rpgc-status warning', role: 'status' }, `The Arc line "${ac.arc}" loads no arc entry from your lorebooks, so the arc and its quests are not in the story.${ac.suggest ? ` The book spells it "${ac.suggest}".` : ''}`));
            if (ac.suggest) content.push(h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn primary', onclick: () => send({ type: 'arc_fix', chatId: state.chatId, value: ac.suggest }) }, `Use "${ac.suggest}"`)));
        }
        const g = guardEl();
        if (g) content.push(g);
        if (!hud) {
            const d = state.hms.noHud || { reason: 'no-reply' };
            const why = d.reason === 'no-reply' ? 'There is no reply in this chat yet. The HUD appears here as soon as the engine renders one.'
                : d.reason === 'in-thinking' ? 'The model wrote the WORLD STATE inside its thinking, not in the reply, so there is nothing to read in the reply itself.'
                : d.reason === 'not-alone' ? `The reply mentions WORLD STATE, but not as a heading on a line of its own: \u201C${d.wsLine}\u201D. The HUD starts with a line that reads only WORLD STATE (### WORLD STATE ### works).`
                : 'The latest reply has no WORLD STATE heading.';
            content.push(d.reason === 'no-reply' ? perchCard('Nothing to read yet', why, false) : h('p', { class: 'rpgc-note' }, why));
            if (d.head && d.head.length && d.reason !== 'no-reply') content.push(h('p', { class: 'rpgc-note rpgc-diag' }, h('b', null, 'It starts with: '), d.head.join(' \u23CE ')));
            if (d.reason !== 'no-reply') content.push(h('div', { class: 'rpgc-row' }, rereadButton('Read the last reply again')));
        } else {
            const rows = [];
            let blk = null;
            const shownElsewhere = (title) => !!((state.world && S()?.worldCard !== false && (state.world.blocks || []).some(b => String(title).toUpperCase().startsWith(b)))
                || (/^D&D CHARACTER SHEET/i.test(String(title)) && hudSheetNow() && dndOn() && (!isObj(S()?.dnd) || S().dnd.useHud !== false)));
            const pointed = new Set();
            for (const l of hud.lines) {
                if (l.block === 'fence') { blk = null; continue; }
                if (l.block && shownElsewhere(l.block)) {
                    const k = String(l.block).split(/\s+[\u2014\u2013-]\s+/)[0];
                    if (!pointed.has(k)) { pointed.add(k); rows.push(h('div', { class: 'rpgc-hud-block pointer' }, h('div', { class: 'row' }, `${k} \u2014 shown in the ${/D&D/.test(k) ? 'D&D' : state.world.label} card.`))); }
                    blk = null;
                    continue;
                }
                if (l.block) {
                    if (!blk) { blk = h('div', { class: 'rpgc-hud-block', title: 'An inline block: rendered by its own module, not a HUD line. The guard and pins leave it alone.' }); rows.push(blk); }
                    blk.appendChild(h('div', { class: 'row' }, l.text.replace(/^\s{0,2}/, '')));
                    continue;
                }
                blk = null;
                rows.push(hudLineEl(l));
            }
            content.push(state.hudEdit ? hudEditEl() : h('div', { class: 'rpgc-hud' }, rows));
            const sysw = sysOf();
            if (sysw && sysw.rolls && sysw.rolls.length) content.push(h('div', { class: 'rpgc-rolls' }, sysw.rolls.map(r => h('div', { class: 'rpgc-rollline ' + (/SUCC|CRIT|PASS|HIT/.test(r.result) ? 'win' : /FAIL|MISS/.test(r.result) ? 'lose' : '') },
                '\uD83C\uDFB2 ', h('b', null, r.what), ` ${r.total}${r.dc !== null ? ` vs DC ${r.dc}` : ''} \u2192 `, h('b', null, r.result)))));
            if (sysw && sysw.notices && sysw.notices.length) content.push(h('ul', { class: 'rpgc-notices' }, sysw.notices.map(n => h('li', null, '\u2726 ' + n))));
            if (!Object.keys(state.hms.pins || {}).length) content.push(h('p', { class: 'rpgc-note' }, 'Pin a line to have it carried forward unchanged every turn.'));
            if (!state.hudEdit && !hud.fromHtml) content.push(h('div', { class: 'rpgc-row' }, h('button', { class: 'rpgc-btn', title: 'Change, remove or add a line of the newest reply\u2019s HUD', onclick: () => hudEditOpen() }, 'Edit the HUD')));
        }
        if (hud && hud.fromHtml) content.push(h('p', { class: 'rpgc-note' }, 'This HUD was written in HTML and is read through it. The guard can flag dropped lines here, but cannot put them back into the reply.'));
        return section('world', 'World State', state.open, hud && hud.time ? hud.time : null, ...content);
    }

    function hmsStoryRow() {
        const s = S();
        if (!s || !s.enabled || !state.chatId) return null;
        const btns = [
            h('button', { class: 'rpgc-btn', title: 'Sends a short nudge as your turn: you do nothing new, and one off-screen thread advances a step, within everything the engine already allows', disabled: state.worldBusy ? true : null, onclick: () => {
                state.worldBusy = true;
                render();
                send({ type: 'world_moves', chatId: state.chatId });
                setTimeout(() => { state.worldBusy = false; render(); }, 5000);
            } }, 'Move the world')
        ];
        btns.push(...fightButtons());
        btns.push(rereadButton());
        return h('div', { class: 'rpgc-story' }, btns);
    }
    // Reads the latest reply again \u2014 its HUD and its side-panel block \u2014 the same way a new reply is read.
    // No model call, so it costs nothing: the manual way when the automatic read missed something.
    function rereadButton(label = 'Read again') {
        return h('button', { class: 'rpgc-btn', title: 'Read the latest reply again \u2014 its HUD and side-panel block \u2014 the way a new reply is read. No model call, so it costs nothing.', disabled: state.rereadBusy ? true : null, onclick: () => {
            if (!state.chatId) return;
            state.rereadBusy = true; render();
            send({ type: 'reread', chatId: state.chatId });
            setTimeout(() => { state.rereadBusy = false; render(); }, 2500);
        } }, label);
    }

    // A chat whose world has a preset of its own: offer it once, so a new player is set up in one click.
    function worldHint() {
        const s = S(), w = state.world;
        if (!s || !w || !w.id || s.worldCard === false) return null;
        const pid = 'w-' + w.id;
        const preset = WORLD_STYLES.find(x => x.id === pid);
        const sp = isObj(s.stylePresets) ? s.stylePresets : { presets: {}, active: 'hms' };
        const seen = Array.isArray(sp.hintSeen) ? sp.hintSeen : [];
        if (!preset || sp.active === pid || seen.includes(pid)) return null;
        const mark = (active) => { s.stylePresets = { ...sp, presets: sp.presets || {}, ...(active ? { active } : {}), hintSeen: [...seen, pid] }; };
        return h('div', { class: 'rpgc-status info rpgc-hint', role: 'note' },
            h('p', { class: 'rpgc-note' }, `This chat is ${w.label}. Its world preset sets the panel up for this bot in one click: the right cards, carrier lines, fights and theme. You can change everything after.`),
            h('div', { class: 'rpgc-row' },
                h('button', { class: 'rpgc-btn primary', onclick: () => { mark(pid); applyStyle(preset.data); } }, `Use the ${w.label} preset`),
                h('button', { class: 'rpgc-btn', onclick: () => { mark(null); saveSettings(false); render(); } }, 'No thanks')));
    }

    function renderHmsTrackers() {
        const s = S();
        const out = [topBar()];
        // each card belongs to a page of the wide window; outside it they all show, in the same order as before
        const parts = [];
        const put = (page, el) => { if (el) parts.push([page, el]); };
        put('world', safe(worldHint));
        put('world', safe(hmsStoryRow));
        put('world', safe(renderImmersive));
        put('world', safe(renderSong));
        put('*', safe(renderDanger));
        put('world', safe(renderNow));
        put('world', safe(renderWorldState));
        put('world', safe(renderWorldCard));
        put('map', safe(renderMap));
        put('you', safe(renderYou));
        put('you', safe(renderOnYou));
        put('you', safe(renderRenown));
        put('you', safe(renderRace));
        put('you', safe(renderHealth));
        put('you', safe(renderDnd));
        put('people', safe(renderPeopleAll));
        put('people', safe(renderOffscreen));
        put('people', safe(renderFamily));
        put('people', safe(renderTies));
        put('people', safe(renderRivals));
        put('people', safe(renderForge));
        put('letters', safe(renderPhone));
        put('letters', safe(renderPaperShelf));
        put('you', safe(renderBody));
        put('you', safe(renderInjuries));
        put('you', safe(renderMind));
        put('you', safe(renderSurvival));
        put('magic', safe(renderMagic));
        put('magic', safe(renderAbilities));
        put('magic', safe(renderPowerForge));
        if (s.showQuests) put('story', safe(renderHmsQuests));
        put('story', safe(renderChronicle));
        put('story', safe(renderPicturePrompt));
        put('story', safe(renderChapter));
        state.wideHms = true;
        const counts = {};
        for (const [page] of parts) if (page !== '*') counts[page] = (counts[page] || 0) + 1;
        state.widePageCount = counts;
        for (const [page, el] of parts) if (wideShows(page)) { if (page !== '*' && el.dataset) el.dataset.rpgcPage = page; out.push(el); }
        if (!wideOn()) { const jb = pageJumpBar(); if (jb) out.splice(1, 0, jb); }
        const strip = tzStrip(); if (strip) out.splice(1, 0, strip);
        return out;
    }

