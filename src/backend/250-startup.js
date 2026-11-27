// ───────────────────────────── Startup ─────────────────────────────

(async () => {
    try { await loadSettings(); } finally { settingsLoaded = true; settingsReadyDone(); }
    // A panel that opened before the file was read holds default settings: send it the real ones.
    for (const id of [...settingsServedEarly]) { try { await pushState(id); } catch { /* the next push does it */ } }
    settingsServedEarly.clear();
    await loadSandbox();
    await mapBankLoad();
    // A pass-through world-info interceptor. It votes on nothing and mutates nothing — it runs
    // late (priority 900) so the pool it copies is the entry list as every other extension left
    // it, and that pool is what gives our own quiet calls their lore. Returning undefined is the
    // documented no-op; the host forwards the list untouched.
    ensureLoreWatch();
    if (typeof spindle.permissions.onChanged === 'function') {
        spindle.permissions.onChanged(({ permission, granted }) => {
            spindle.log.info(`[RPG Companion HMS] Permission "${permission}" ${granted ? 'granted' : 'revoked'}`);
            // Granting world books mid-session clears the fallback so exact activation resumes.
            if (permission === 'world_books' && granted) { loreBooksDenied = false; loreActivated.clear(); }
            if (permission === 'memories' && granted) memoriesDenied = false;
            toFrontend({ type: 'state', chatId: null, settings, paletteDefault: DIALOGUE_PALETTE_DEFAULT });
        });
    }
    spindle.permissions.onDenied(({ permission, operation }) => {
        logW(`[RPG Companion HMS] Permission "${permission}" denied for ${operation}`);
    });
    spindle.log.info('[RPG Companion HMS] Backend loaded.');
})();
