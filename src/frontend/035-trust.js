
    // ─────────────────────────── trust and control: the shared pieces (Design 3, Wave 4C base) ───────────────────────────
    // Contract C0-C3 (tasks/design/trust4c/contract-draft.md, plan.md Contracts → Design 3). Markup helpers that return strings, in
    // the style of 150's hlCardTopHtml (a card puts them in with innerHTML), the one-open-at-a-time state of each card, the click
    // handler of their buttons and the two sends. The cards draw them: 4C/A the Floor plan, 4C/B On you and Magic, 4C/C Body and
    // People. Every button they write says what it does in data-t4act (and data-t4key: the warning's "kind:key", data-t4src: the
    // item's id, data-t4to: a choice of the picker); trustAct() runs it.
    //
    //   warnHtml(w)                    C1 one warning row. w = { key: '<kind>:<key>', level: 'warning' | 'info', head, line?, body?,
    //                                  acts: [{ act, label, aria?, primary? }] }
    //   warnFoldHtml(f)                C1 the folded info note. f = { key, summary, body, open?, people: [{ key, name, seen }] }
    //   srcWord(prov), replyWord(r)    C2 "Came from" and "First seen" words. r = { no, ago } (replyOf) or null
    //   replyOf(prov, replyN)          { no, ago } of an item's reply, or null when it is no longer in the chat
    //   srcBtnAttrs(it, open)          C2 the attributes of the item that opens its pop-over. it = { id, name }
    //   srcPopHtml(it, prov, o)        C2 the pop-over. o = { replyN, quote?, moved?: { from, to }, canMove?, moveLabel?, previewOpen? }
    //   moveHtml(m), movedHtml(m)      C3 the picker (m = { kind, name, cur, groups: [{ label?, opts: [{ id, label }] }] }) and the
    //                                  Moved line (m = { name, to, from })
    //   MOVE_TITLE                     the picker's title per kind (also the pop-over's Move button)
    //   trustGet(card), trustSet(card, open), trustAct(card, btn, it), trustAfter(el, card)   the state of one card (below)
    //   sendMove(kind, key, to, from), sendMoveUndo(kind, key), sendWarnDismiss(kind, key)  the messages (Q84-1)

    // ── C1 the warning row: today's .rpgc-status.warning carries the look; .rpgc-warnrow lays out the line and the buttons ──
    function warnHtml(w) {
        const acts = (w.acts || []).map(a => `<button type="button" class="rpgc-btn${a.primary ? ' primary' : ''}" data-t4act="${pEsc(a.act)}" data-t4key="${pEsc(w.key)}" aria-label="${pEsc(a.aria || a.label)}">${pEsc(a.label)}</button>`).join('');
        return `<div class="rpgc-status ${w.level === 'info' ? '' : 'warning '}rpgc-warnrow" role="status" data-t4warn="${pEsc(w.key)}">`
            + `<p class="head">${pEsc(w.head)}</p>`
            + (w.line ? `<p class="line">${pEsc(w.line)}</p>` : '')
            + (w.body ? `<p class="why">${pEsc(w.body)}</p>` : '')
            + (acts ? `<div class="acts">${acts}</div>` : '') + '</div>';
    }
    // the info note (people with no lorebook entry): folded, closed unless f.open; one row per person, each with Dismiss
    function warnFoldHtml(f) {
        const rows = (f.people || []).map(p => `<li><span class="who"><b>${pEsc(p.name)}</b><span class="rpgc-note">${pEsc(`seen in ${p.seen} replies`)}</span></span>`
            + `<button type="button" class="rpgc-btn" data-t4act="dismiss" data-t4key="person:${pEsc(p.key)}" aria-label="${pEsc(`Dismiss the note about ${p.name}`)}">Dismiss</button></li>`).join('');
        return `<details class="rpgc-warnfold"${f.open ? ' open' : ''} data-t4warn="${pEsc(f.key)}"><summary><span class="rpgc-status">${pEsc(f.summary)}</span></summary>`
            + `<div class="in"><p class="rpgc-note">${pEsc(f.body)}</p><ul class="rpgc-list">${rows}</ul></div></details>`;
    }

    // ── C2 the source pop-over. prov = { src: 'hud' | 'lore' | 'story' | 'you', line, title, msgId, reply } (backend provOf);
    //    the state sends the latest reply's ordinal once (hms.replyN), so "Reply 3, 1 reply ago" needs no list ──
    function srcWord(prov) {
        if (!prov) return 'Not known';
        if (prov.src === 'hud') return prov.line ? `HUD line ${prov.line}` : 'The HUD';
        if (prov.src === 'lore') return prov.title ? `Lorebook entry: ${prov.title}` : 'A lorebook entry';
        if (prov.src === 'story') return 'Story text';
        if (prov.src === 'you') return 'Added by you';
        return 'Not known';
    }
    function replyOf(prov, replyN) {
        return prov && prov.reply ? { no: prov.reply, ago: Math.max(0, (replyN || prov.reply) - prov.reply) } : null;
    }
    function replyWord(r) {
        if (!r) return 'A reply that is no longer in the chat';
        return r.ago === 0 ? `Reply ${r.no}, the latest` : `Reply ${r.no}, ${r.ago === 1 ? '1 reply' : `${r.ago} replies`} ago`;
    }
    // what an item that opens the pop-over carries: a button (keyboard, 44 px on touch), its expanded state, the pop-over's id
    function srcBtnAttrs(it, open) {
        return `type="button" data-t4src="${pEsc(it.id)}" aria-expanded="${open ? 'true' : 'false'}" aria-controls="t4src-${pEsc(it.id)}" aria-label="${pEsc(`${it.name}: where it came from`)}"`;
    }
    // Lumiverse's own message renderer (frontend-api/message-preview.md), where the host has it: "Show the reply" opens the reply
    // inside the pop-over. Without it the button scrolls the chat to the reply and the drawer stays open (contract C2).
    function srcCanPreview() {
        try { return !!(ctx.components && typeof ctx.components.listHostSurfaces === 'function' && ctx.components.listHostSurfaces().some(s => s && s.id === 'message_preview')); } catch { return false; }
    }
    // it = { id, name }; o = { replyN, quote (the HUD line, for src 'hud'; prov.quote when not given), moved: { from, to }, canMove, moveLabel,
    // previewOpen }. "First seen" shows only when the item has a reply (prov.msgId): a thing you added by hand may have none (Q87-1).
    function srcPopHtml(it, prov, o = {}) {
        const R = replyOf(prov, o.replyN);
        const qt = o.quote || (prov && prov.quote);
        const quote = prov && prov.src === 'hud' && qt ? `<p class="quote">${pEsc(qt)}</p>` : '';
        const canPrev = srcCanPreview();
        const prev = canPrev && o.previewOpen && R && prov.msgId ? `<div class="rpgc-srcprev" role="region" aria-label="${pEsc(replyWord(R))}" data-t4msg="${pEsc(prov.msgId)}"></div>` : '';
        const show = R && prov.msgId ? (canPrev
            ? `<button type="button" class="rpgc-btn" data-t4act="src-preview" aria-expanded="${o.previewOpen ? 'true' : 'false'}">${o.previewOpen ? 'Hide the reply' : 'Show the reply'}</button>`
            : `<button type="button" class="rpgc-btn" data-t4act="src-jump" data-t4msg="${pEsc(prov.msgId)}">Show the reply</button>`) : '';
        return `<div class="rpgc-srcpop" id="t4src-${pEsc(it.id)}" role="group" aria-label="${pEsc(`Where ${it.name} came from`)}">`
            + `<header><span class="ttl"><span class="lbl">Where it came from</span><b>${pEsc(it.name)}</b></span>`
            + `<button type="button" class="rpgc-btn icon" data-t4act="src-close" aria-label="Close">${hudIcon('lost', 16)}</button></header>`
            + `<dl class="rows"><dt>Came from</dt><dd>${hudIcon('src-' + ((prov && prov.src) || 'story'), 16)}<span>${pEsc(srcWord(prov))}</span></dd>${quote ? `<dd class="q">${quote}</dd>` : ''}`
            + (prov && prov.msgId ? `<dt>First seen</dt><dd>${hudIcon('reply', 16)}<span>${pEsc(replyWord(R))}</span></dd>` : '')
            + (o.moved ? `<dt>Moved</dt><dd>${hudIcon('src-you', 16)}<span>${pEsc(`By you, from ${o.moved.from} to ${o.moved.to}`)}</span></dd>` : '') + '</dl>'
            + prev
            + `<div class="acts">${show}`
            + (o.canMove ? `<button type="button" class="rpgc-btn" data-t4act="move-open">${hudIcon('move', 16)}<span>${pEsc(o.moveLabel || 'Move to…')}</span></button>` : '')
            + (o.moved ? '<button type="button" class="rpgc-btn" data-t4act="move-undo">Undo the move</button>' : '') + '</div></div>';
    }

    // ── C3 the Move picker and the Moved line ──
    const MOVE_TITLE = { item: 'Move to another category', room: 'Move to another floor in this chat', wound: 'Move to another body part' };
    function moveHtml(m) {
        const opt = (o) => `<button type="button" class="rpgc-pill" role="radio" aria-checked="${String(o.id) === String(m.cur) ? 'true' : 'false'}" data-t4act="move-to" data-t4to="${pEsc(o.id)}">`
            + `<span>${pEsc(o.label)}</span>${String(o.id) === String(m.cur) ? '<small>now</small>' : ''}</button>`;
        const groups = (m.groups || []).map(g => `${g.label ? `<p class="grp">${pEsc(g.label)}</p>` : ''}<div class="opts" role="radiogroup" aria-label="${pEsc(g.label || MOVE_TITLE[m.kind])}">${g.opts.map(opt).join('')}</div>`).join('');
        return `<div class="rpgc-movepick" role="group" aria-label="${pEsc(`${MOVE_TITLE[m.kind]}: ${m.name}`)}">`
            + `<header><span class="ttl"><span class="lbl">${pEsc(MOVE_TITLE[m.kind])}</span><b>${pEsc(m.name)}</b></span>`
            + `<button type="button" class="rpgc-btn icon" data-t4act="move-close" aria-label="Cancel">${hudIcon('lost', 16)}</button></header>`
            + groups
            + `<p class="rpgc-note">${m.kind === 'room' ? 'Only in this chat, from the latest reply on. To change the building in every chat, use Edit layout.' : 'Kept in this chat from the latest reply on. A swipe of that reply drops it.'}</p></div>`;
    }
    function movedHtml(m) {
        return `<div class="rpgc-status ok rpgc-moved" role="status"><span>${pEsc(`${m.name} moved to ${m.to}.`)}</span>`
            + `<button type="button" class="rpgc-btn" data-t4act="move-undo" aria-label="${pEsc(`Undo: move ${m.name} back to ${m.from}`)}">Undo</button></div>`;
    }

    // ── the messages (Q84-1): both answer with the state ──
    function sendMove(kind, key, to, from) { send({ type: 'move', chatId: state.chatId, op: 'set', kind, key, to, from: from ?? null }); }
    function sendMoveUndo(kind, key) { send({ type: 'move', chatId: state.chatId, op: 'undo', kind, key }); }
    function sendWarnDismiss(kind, key) { send({ type: 'warn_dismiss', chatId: state.chatId, kind, key }); }

    // ── one open at a time per card (C0): the pop-over, the picker or the Moved line of one item. Kept for the session, per chat ──
    //   open = { what: 'src' | 'move' | 'moved', id, preview?, moved?: { name, to, from, kind, key } } or null
    const trustOpen = new Map();             // card key -> { chatId, open, focus }
    const trustPrev = new Map();             // card key -> the mounted message_preview, destroyed on the next draw
    // the browser's CSS.escape: inside setup(ctx) the name CSS is 010's stylesheet string (Q87-2)
    const srcSel = (id) => `[data-t4src="${globalThis.CSS.escape(String(id))}"]`;
    function trustGet(card) {
        const t = trustOpen.get(card);
        return t && t.chatId === state.chatId ? t.open : null;
    }
    /** Scrolls the chat to a reply. */
    function jumpToReply(msgId) {
        try { const b = ctx.dom.findMessageElement(msgId); if (b) b.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch { /* the host has no bubble for it */ }
    }
    /** Open one thing in a card (closing what was open there), or close it (null). `focus`: the element to focus after the next draw. */
    function trustSet(card, open, focus = null) {
        trustOpen.set(card, { chatId: state.chatId, open: open || null, focus });
    }
    /**
     * One click on a button the helpers wrote, in card `card`. `it` describes the item the button belongs to:
     *   { id, name, kind: 'item' | 'room' | 'wound', key, cur, label?: (to) => the choice's words }
     * (for a warning's Dismiss and Restore only data-t4key is read). Returns true when it was one of the helpers' acts; the panel
     * is drawn again. A card handles its own acts (zoom, Add to the plan, Move to a body part ...) before calling this.
     */
    function trustAct(card, btn, it = null) {
        const act = btn && btn.dataset ? btn.dataset.t4act || (btn.dataset.t4src ? 'src-open' : null) : null;
        if (!act) return false;
        const open = trustGet(card);
        const wk = String(btn.dataset.t4key || ''), cut = wk.indexOf(':');
        const words = (to) => (it && typeof it.label === 'function' ? it.label(to) : String(to));
        switch (act) {
            case 'src-open': {
                const id = btn.dataset.t4src;
                trustSet(card, open && open.what === 'src' && open.id === id ? null : { what: 'src', id }, srcSel(id));
                break;
            }
            case 'src-close': case 'move-close':
                trustSet(card, null, open ? srcSel(open.id) : null);
                break;
            case 'src-preview':
                if (open) trustSet(card, { ...open, preview: !open.preview }, '[data-t4act="src-preview"]');
                break;
            case 'src-jump':
                jumpToReply(btn.dataset.t4msg);
                return true;
            case 'move-open':
                if (open) trustSet(card, { what: 'move', id: open.id }, '.rpgc-movepick [aria-checked="true"]');
                break;
            case 'move-to': {
                if (!it) return false;
                const raw = btn.dataset.t4to, to = it.kind === 'room' ? Number(raw) : raw;
                if (String(to) === String(it.cur)) { trustSet(card, null, srcSel(it.id)); break; }
                sendMove(it.kind, it.key, to, it.cur);
                trustSet(card, { what: 'moved', id: it.id, moved: { name: it.name, to: words(to), from: words(it.cur), kind: it.kind, key: it.key } }, '.rpgc-moved .rpgc-btn');
                break;
            }
            case 'move-undo': {
                const m = open && open.moved;
                const kind = m ? m.kind : it && it.kind, key = m ? m.key : it && it.key;
                if (!kind || !key) return false;
                sendMoveUndo(kind, key);
                trustSet(card, null, open ? srcSel(open.id) : null);
                break;
            }
            case 'dismiss':
                if (cut <= 0) return false;
                sendWarnDismiss(wk.slice(0, cut), wk.slice(cut + 1));
                return true;
            case 'restore':
                if (cut <= 0) return false;
                send({ type: 'hud_restore', chatId: state.chatId, key: wk.slice(cut + 1) });
                return true;
            default:
                return false;
        }
        render();
        return true;
    }
    /**
     * After a card is drawn (its element `el` built from the helpers' markup): once it is in the page, the reply is mounted in an open
     * pop-over, the focus goes where trustSet asked, and Escape closes what is open, giving the focus back to its item (C0).
     */
    function trustAfter(el, card) {
        if (!el) return;
        el.addEventListener('keydown', (ev) => {
            if (ev.key !== 'Escape') return;
            const open = trustGet(card);
            if (!open || open.what === 'moved') return;
            ev.preventDefault(); ev.stopPropagation();
            trustSet(card, null, srcSel(open.id));
            render();
        });
        setTimeout(() => {
            const old = trustPrev.get(card);
            if (old) { try { old.destroy(); } catch { /* already gone with its box */ } trustPrev.delete(card); }
            if (!el.isConnected) return;
            const box = el.querySelector('.rpgc-srcprev[data-t4msg]');
            if (box && srcCanPreview()) {
                try { trustPrev.set(card, ctx.components.mountHostSurface(box, 'message_preview', { chatId: state.chatId, messageId: box.dataset.t4msg })); } catch { /* the host refused: the box stays empty */ }
            }
            const t = trustOpen.get(card);
            if (t && t.focus) {
                const f = el.querySelector(t.focus);
                t.focus = null;
                if (f) try { f.focus({ preventScroll: true }); } catch { /* not focusable */ }
            }
        }, 0);
    }
