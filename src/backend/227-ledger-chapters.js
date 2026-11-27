// ───────────────────────────── Ledger store: chapters (task 58, ledger L5) ─────────────────────────────
// The auto chapters (loop, arc, day, month) are rebuilt from the story replies by every ledger sync (110 chaptersFold), so a swipe, a
// flip or a delete of the reply that turned the day moves the boundary with it (H2B-9). Registered here because the registry
// (225) is defined after the chapters code (110). A closed chapter's notice and summary run once the state is saved (chaptersAfterFold).
ledgerStore({
    name: 'chapters',
    get: (st) => (isPlainObject(st.chapters) ? st.chapters : null),
    put: (st, v) => { st.chapters = v; },
    fold: chaptersFold,
    after: chaptersAfterFold
});
