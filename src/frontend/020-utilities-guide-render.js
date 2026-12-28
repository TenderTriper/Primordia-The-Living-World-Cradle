// ─────────────────────────── utilities ───────────────────────────

function h(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs) {
        for (const [k, v] of Object.entries(attrs)) {
            if (v === undefined || v === null || v === false) continue;
            if (k === 'class') node.className = v;
            else if (k === 'text') node.textContent = v;
            else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
            else if (k === 'value') node.value = v;
            else if (k === 'checked') node.checked = !!v;
            else node.setAttribute(k, v === true ? '' : String(v));
        }
    }
    for (const c of children.flat(Infinity)) {
        if (c === null || c === undefined || c === false) continue;
        node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    }
    if (attrs && attrs.title) touchHint(node);
    return node;
}

// A touch screen has no hover, so a title (the hover text of an icon button) never shows. Holding a finger on the
// element for half a second shows the title for a moment instead. The tap that ends the hold does nothing else.
let touchHintEl = null, touchHintT = 0;
// FE-14: the finders (Find a setting / in the guide / on this page) repaint the whole panel, which is slow on a phone, so they
// wait for a pause in the typing rather than repainting on every key (phone typing runs about 300-400 ms a key).
const FIND_PAUSE_MS = 600;
// C4 ("Stay and scroll", decisions.md 2026-12-01): the hint shows the whole title, so a long one (an Atlas place text) is a box that scrolls
// under the finger. How long it stays: 2.6 s, plus 40 ms for every character beyond the 60 that one line holds, at most 15 s; scrolling it
// starts that time again. A tap on it closes it, and so does the next touch anywhere else, which goes on to do its own job (the listener
// only watches; it stops nothing).
let touchHintOff = null;
function closeTouchHint() {
    clearTimeout(touchHintT);
    if (touchHintOff) { touchHintOff(); touchHintOff = null; }
    if (touchHintEl) touchHintEl.remove();
    touchHintEl = null;
}
function showTouchHint(text) {
    closeTouchHint();
    const el = touchHintEl = document.createElement('div');
    el.className = 'rpgc-longhint';
    el.setAttribute('role', 'status');
    el.textContent = text;
    document.body.appendChild(el);
    const stay = Math.min(15000, 2600 + 40 * Math.max(0, String(text).length - 60));
    const arm = () => { clearTimeout(touchHintT); touchHintT = setTimeout(closeTouchHint, stay); };
    arm();
    const away = (e) => { if (!el.contains(e.target)) closeTouchHint(); };
    el.addEventListener('click', closeTouchHint);
    el.addEventListener('scroll', arm, { passive: true });
    document.addEventListener('pointerdown', away, true);
    touchHintOff = () => document.removeEventListener('pointerdown', away, true);
}
// S-1 / H2S-20: the click that ends a long hold is eaten however long the hold lasts. There is one eater for the whole page. It is
// released by the document (not by the held node, which render() may have replaced mid-hold): a short moment after the touch ends
// (pointerup / pointercancel, which is when the engine sends that click), at once when a new touch starts, so a tap is never lost.
let touchEat = null;
function releaseTouchEat() {
    if (!touchEat) return;
    const e = touchEat; touchEat = null;
    clearTimeout(e.t);
    document.removeEventListener('click', e.eat, true);
    for (const ev of ['pointerup', 'pointercancel']) document.removeEventListener(ev, e.end, true);
    document.removeEventListener('pointerdown', e.now, true);
}
function armTouchEat() {
    releaseTouchEat();
    const e = { t: 0 };
    e.eat = (ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); releaseTouchEat(); };
    e.end = () => { clearTimeout(e.t); e.t = setTimeout(releaseTouchEat, 400); };
    e.now = () => releaseTouchEat();
    touchEat = e;
    document.addEventListener('click', e.eat, true);
    for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, e.end, true);
    document.addEventListener('pointerdown', e.now, true);
}
function touchHint(node) {
    let t = 0, sx = 0, sy = 0;
    node.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'touch') return;
        clearTimeout(t); sx = e.clientX; sy = e.clientY;
        t = setTimeout(() => {
            t = 0;
            if (!node.isConnected) return;   // the panel was re-drawn during the hold: this node is gone
            const txt = node.getAttribute('title');
            if (!txt) return;
            showTouchHint(txt);
            armTouchEat();
        }, 500);
    });
    node.addEventListener('pointermove', (e) => { if (t && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) { clearTimeout(t); t = 0; } });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) node.addEventListener(ev, () => { clearTimeout(t); t = 0; });
    node.addEventListener('contextmenu', (e) => { if (touchHintEl) e.preventDefault(); });
}

function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function toSnakeCase(name) { return String(name).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, ''); }
function toFieldKey(name) { return toSnakeCase(String(name).replace(/\s*\(.*\)\s*$/, '').trim()); }
function labelOf(key) { return String(key).replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase()); }

function plain(v) {
    if (v === null || v === undefined) return '';
    if (isObj(v)) {
        if ('value' in v) return plain(v.value);
        if ('content' in v) return plain(v.content);
        if ('title' in v) return plain(v.title);
        if ('name' in v) return plain(v.name);
        if ('status' in v) return plain(v.status);
        return '';
    }
    if (Array.isArray(v)) return v.map(plain).filter(Boolean).join(', ');
    return String(v);
}

function hexToRgb(hex) {
    const m = String(hex || '').replace('#', '').match(/^([0-9a-f]{6}|[0-9a-f]{3})$/i);
    if (!m) return [128, 128, 128];
    let s = m[1];
    if (s.length === 3) s = s.split('').map(c => c + c).join('');
    return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16));
}
function mixColor(low, high, t) {
    const a = hexToRgb(low), b = hexToRgb(high);
    const c = a.map((x, i) => Math.round(x + (b[i] - x) * Math.max(0, Math.min(1, t))));
    return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

/**
 * Inline editable text. onCommit(newText) fires on blur/Enter when changed.
 */
function editable(value, onCommit, opts = {}) {
    const span = h('span', {
        class: 'rpgc-edit' + (opts.class ? ' ' + opts.class : ''),
        contenteditable: 'plaintext-only',
        role: 'textbox',
        tabindex: '0',
        'data-ph': opts.placeholder || '—',
        'aria-label': opts.label || 'Edit value',
        spellcheck: 'false'
    });
    span.textContent = value ?? '';
    const original = span.textContent;
    span.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !(opts.multiline && e.shiftKey)) { e.preventDefault(); span.blur(); }
        if (e.key === 'Escape') { span.textContent = original; span.blur(); }
    });
    span.addEventListener('blur', () => {
        const next = span.textContent.trim();
        if (next !== original.trim()) onCommit(next);
    });
    // Firefox lacks plaintext-only
    if (span.contentEditable !== 'plaintext-only') span.contentEditable = 'true';
    return span;
}

// A small picture on every settings heading. Line icons in the theme's accent; each theme gives the badge its own shape (see .rpgc-sico).
const SET_ICONS = {
    's-style': '<path d="M12 2.5l8.5 4.9v9.2L12 21.5l-8.5-4.9V7.4z"/><path d="M12 2.5v19M3.5 7.4L12 12l8.5-4.6"/>',
    's-look': '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.6-.9 1.2-1.8-.5-1-.2-2.2 1.2-2.2H17a4 4 0 0 0 4-4c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>',
    's-modules': '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><path d="M17 13.5v7M13.5 17h7"/>',
    's-hms': '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9"/>',
    's-hmssys': '<path d="M12 3l9 4.5-9 4.5-9-4.5z"/><path d="M3 12l9 4.5 9-4.5M3 16.5L12 21l9-4.5"/>',
    's-characters': '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.5A5 5 0 0 1 21 19"/>',
    's-minds': '<path d="M9 4a3.5 3.5 0 0 0-3.4 4.3A3.5 3.5 0 0 0 6 15a3.5 3.5 0 0 0 6 3V5.5A3 3 0 0 0 9 4zM15 4a3.5 3.5 0 0 1 3.4 4.3A3.5 3.5 0 0 1 18 15a3.5 3.5 0 0 1-6 3"/>',
    's-living': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
    's-gates': '<path d="M5 21V10a7 7 0 0 1 14 0v11"/><path d="M3 21h18M9 21v-7a3 3 0 0 1 6 0v7"/>',
    's-health': '<path d="M12 20.5s-7.5-4.6-7.5-10A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.9c0 5.4-7.5 10-7.5 10z"/><path d="M6.5 12.5h3l1.5-3 2 5 1.5-2h3"/>',
    's-quests': '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    's-chapters': '<path d="M6 3h12v18l-6-4-6 4z"/>',
    's-chronicle': '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7M8 11h7"/>',
    's-lore': '<path d="M3 5.5C5.5 4 8.5 4 12 6c3.5-2 6.5-2 9-.5v14c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5z"/><path d="M12 6v14"/>',
    's-engine': '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>',
    's-limits': '<path d="M4 17a8.5 8.5 0 1 1 16 0"/><path d="M12 15l4-5"/><circle cx="12" cy="15.5" r="1.4"/><path d="M3 20h18"/>',
    's-general': '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    's-panels': '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M3 10h6"/>',
    's-display': '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    's-chars': '<circle cx="12" cy="9" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/><path d="M2.5 9.5C4.5 6 8 4 12 4s7.5 2 9.5 5.5"/>',
    's-enc': '<path d="M4 4l9 9M4 4h4M4 4v4M20 4l-9 9M20 4h-4M20 4v4"/><path d="M8 15l-3 3 1 1 3-3M16 15l3 3-1 1-3-3"/>',
    's-dnd': '<path d="M12 2.5l8.5 5v9L12 21.5l-8.5-5v-9z"/><path d="M12 7.5l4 7h-8z"/>',
    's-extras': '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    's-presets': '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.5 6l1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17"/>',
    's-prompts': '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
    's-help': '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7"/><path d="M12 17h.01"/>',
    's-reset': '<path d="M4 4v6h6"/><path d="M5.5 15a7.5 7.5 0 1 0 1.3-8.2L4 10"/>',
    's-stats': '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    's-scene': '<path d="M3 19l6-8 4 5 3-3 5 6z"/><circle cx="16.5" cy="6.5" r="2.5"/>',
    's-maps': '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
    's-magic': '<path d="M5 19L15 9"/><path d="M15 9l2-2M17 3v2M21 7h-2M19.5 4.5l-1.4 1.4"/><path d="M8 4l.7 1.8L10.5 6.5l-1.8.7L8 9l-.7-1.8L5.5 6.5l1.8-.7zM17 13l.6 1.4 1.4.6-1.4.6L17 17l-.6-1.4-1.4-.6 1.4-.6z"/>'
};
function setIcon(id) {
    const d = SET_ICONS[id];
    if (!d) return null;
    const el = h('span', { class: 'rpgc-sico', 'aria-hidden': 'true' });
    el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    return el;
}
// M3 (design contract §e1, R2-empty-states): an empty state is its one line of text under a 24-grid line icon
const EMPTY_ICONS = {
    chat: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h8A2.5 2.5 0 0 1 17 6.5v5A2.5 2.5 0 0 1 14.5 14H9l-4 3.5V14A2.5 2.5 0 0 1 4 11.5z"/><path d="M17 8.5h.5A2.5 2.5 0 0 1 20 11v5a2.5 2.5 0 0 1-1 2v2.5L16 19h-4a2.5 2.5 0 0 1-2-1"/><path d="M8 9.2h.01M10.5 9.2h.01M13 9.2h.01"/>',
    wounds: '<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M10 10h.01M14 10h.01M10 14h.01M14 14h.01"/>',
    people: '<circle cx="12" cy="8" r="3"/><path d="M6.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="5.5" cy="10" r="2"/><path d="M2.5 17.5a3.5 3.5 0 0 1 4-3"/><circle cx="18.5" cy="10" r="2"/><path d="M21.5 17.5a3.5 3.5 0 0 0-4-3"/>'
};
function emptyState(icon, text) {
    const el = h('p', { class: 'rpgc-note rpgc-empty' });
    el.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${EMPTY_ICONS[icon]}</svg>`;
    el.append(text);
    return el;
}
function section(id, title, openState, extra, ...content) {
    // the title is an element of its own, so a long one wraps beside the fold marker instead of dropping below it (QA-2)
    const d = h('details', { class: 'rpgc-sec' },
        h('summary', null, String(id).startsWith('s-') ? setIcon(id) : null, h('span', { class: 'rpgc-sec-title' }, title), extra ? h('span', { class: 'rpgc-sum-extra' }, extra) : null),
        h('div', { class: 'rpgc-body' }, ...content));
    // Settings sections start closed, so Settings opens as a short list of headings; cards start open.
    d.open = String(id).startsWith('s-') ? openState[id] === true : openState[id] !== false;
    d.dataset.openKey = id;
    // A section the settings finder opened is shown open, not remembered as opened (it opened by itself after a reload)
    d.addEventListener('toggle', () => { if (d.dataset.found === '1') { if (d.open) return; delete d.dataset.found; } openState[id] = d.open; });
    return d;
}

// ─────────────────────────── the guide ───────────────────────────
// A small markdown reader for GUIDE.md: headings, paragraphs, lists, tables, code, **bold** and `code`.
// Everything is built as elements, never as HTML, so the text can hold any character.

function guideInline(text, find) {
    const out = [];
    // [words](https://…) is a link that opens in a new tab. Only http(s) links; anything else stays text.
    for (const part of String(text).split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]\n]{1,120}\]\(https?:\/\/[^)\s]{4,300}\))/)) {
        if (!part) continue;
        const ln = part.match(/^\[([^\]\n]{1,120})\]\((https?:\/\/[^)\s]{4,300})\)$/);
        if (ln) { out.push(h('a', { href: ln[2], target: '_blank', rel: 'noopener noreferrer' }, guideMark(ln[1], find))); continue; }
        if (/^\*\*[^*]+\*\*$/.test(part)) out.push(h('b', null, guideMark(part.slice(2, -2), find)));
        else if (/^`[^`]+`$/.test(part)) out.push(h('code', null, part.slice(1, -1)));
        else out.push(...guideMark(part, find));
    }
    return out;
}
function guideMark(text, find) {
    const t = String(text);
    if (!find) return [t];
    const out = [];
    const low = t.toLowerCase();
    let at = 0, i;
    while ((i = low.indexOf(find, at)) >= 0) { if (i > at) out.push(t.slice(at, i)); out.push(h('mark', null, t.slice(i, i + find.length))); at = i + find.length; }
    if (at < t.length) out.push(t.slice(at));
    return out;
}
function guideSections(md) {
    const secs = [];
    let intro = [];
    let cur = null;
    for (const line of String(md || '').replace(/\r/g, '').split('\n')) {
        const m = line.match(/^##\s+(.+?)\s*$/);
        if (m && !/^###/.test(line)) { cur = { title: m[1], lines: [] }; secs.push(cur); continue; }
        if (/^#\s/.test(line)) continue;
        (cur ? cur.lines : intro).push(line);
    }
    return { intro, secs };
}
function guideBlocks(lines, find) {
    const out = [];
    let i = 0;
    const isTable = (l) => /^\s*\|/.test(l);
    const isItem = (l) => /^\s*(?:[-*]|\d+\.)\s+/.test(l);
    while (i < lines.length) {
        const l = lines[i];
        if (!l.trim() || /^\s*---+\s*$/.test(l)) { i++; continue; }
        if (/^\s*```/.test(l)) {
            const body = [];
            for (i++; i < lines.length && !/^\s*```/.test(lines[i]); i++) body.push(lines[i]);
            i++;
            out.push(h('pre', null, body.join('\n')));
            continue;
        }
        const hm = l.match(/^###\s+(.+)$/);
        if (hm) { out.push(h('h4', null, guideInline(hm[1], find))); i++; continue; }
        if (isTable(l)) {
            const rows = [];
            for (; i < lines.length && isTable(lines[i]); i++) {
                const cells = lines[i].trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
                if (cells.every(c => /^:?-{3,}:?$/.test(c))) continue;
                rows.push(cells);
            }
            if (rows.length) out.push(h('div', { class: 'rpgc-tblwrap' }, h('table', null,
                h('thead', null, h('tr', null, rows[0].map(c => h('th', null, guideInline(c, find))))),
                h('tbody', null, rows.slice(1).map(r => h('tr', null, r.map(c => h('td', null, guideInline(c, find)))))))));
            continue;
        }
        if (isItem(l)) {
            const ordered = /^\s*\d+\./.test(l);
            const list = h(ordered ? 'ol' : 'ul', null);
            let last = null;
            for (; i < lines.length && (isItem(lines[i]) || (lines[i].trim() && /^\s{2,}/.test(lines[i]))); i++) {
                const raw = lines[i];
                const deep = /^\s{2,}/.test(raw);
                const text = raw.replace(/^\s*(?:[-*]|\d+\.)\s+/, '').trim();
                if (deep && last) {
                    let sub = last.querySelector(':scope > ul, :scope > ol');
                    if (!sub) { sub = h(/^\s*\d+\./.test(raw) ? 'ol' : 'ul', null); last.appendChild(sub); }
                    sub.appendChild(h('li', null, guideInline(text, find)));
                } else {
                    last = h('li', null, guideInline(text, find));
                    list.appendChild(last);
                }
            }
            out.push(list);
            continue;
        }
        const para = [];
        for (; i < lines.length && lines[i].trim() && !isTable(lines[i]) && !isItem(lines[i]) && !/^\s*```|^###\s|^\s*---+\s*$/.test(lines[i]); i++) para.push(lines[i].trim());
        out.push(h('p', null, guideInline(para.join(' '), find)));
    }
    return out;
}

