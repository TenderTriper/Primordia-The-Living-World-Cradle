    // ───────── The drawn map: its pictures are made in the background, one at a time, and the last ones kept ─────────
    // The drawing itself is mapDrawing (017 to 019). Here is who asks for a picture, the queue, the worker, and what happens without one.
    const MAP_KEEP = 24;            // pictures kept, packed: about 700 KB each
    const MAP_DRAW_MAX = 60000;     // ms: a drawing that takes longer has hung
    const mapKept = new Map();      // key → { url, out }, the one used last at the end
    const mapWaiting = [];          // { key, job, askers: Map(who → done) }, in the order they were asked for
    let mapNow = null;              // the one being drawn: a waiting entry with its id
    let mapWorker = null, mapWorkerOff = false, mapDrawTimer = 0, mapDrawId = 0, mapPage = null;

    /** The drawing on the page itself: the card asks it where the names go; it paints only where there is no worker. */
    const mapKit = () => mapPage || (mapPage = mapDrawing((w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }));

    /**
     * A picture of the map. key names it (the same key is the same picture), job is what mapDrawing draws. Returns it at once when it is kept,
     * else null and calls done({ url, out }) or done({ error }) when it is ready. Every asker (who) waits for one picture: asking for another
     * one lets go of the first, and a picture nobody waits for any more is not begun.
     */
    function mapPicture(who, key, job, done) {
        mapLetGo(who);
        const pic = mapKept.get(key);
        if (pic) { mapKept.delete(key); mapKept.set(key, pic); return pic; }
        const same = mapNow && mapNow.key === key ? mapNow : mapWaiting.find(q => q.key === key);
        if (same) same.askers.set(who, done);
        else mapWaiting.push({ key, job, askers: new Map([[who, done]]) });
        mapNext();
        return null;
    }
    /** This asker waits for nothing any more (its card closed). */
    function mapLetGo(who) {
        if (mapNow) mapNow.askers.delete(who);
        for (let i = mapWaiting.length - 1; i >= 0; i--) {
            mapWaiting[i].askers.delete(who);
            if (!mapWaiting[i].askers.size) mapWaiting.splice(i, 1);
        }
    }
    function mapNext() {
        if (mapNow || !mapWaiting.length || tornDown) return;
        mapNow = mapWaiting.shift();
        mapNow.id = ++mapDrawId;
        const w = mapWorkerOn();
        if (!w) { mapOnPage(mapNow); return; }
        mapDrawTimer = setTimeout(() => mapWorkerGone('it took too long'), MAP_DRAW_MAX);
        w.postMessage({ id: mapNow.id, job: mapNow.job });
    }
    function mapDone(id, answer) {
        if (!mapNow || mapNow.id !== id) return;    // the answer of a drawing that was given up
        clearTimeout(mapDrawTimer);
        const { key, askers } = mapNow;
        mapNow = null;
        let pic = answer;
        if (!answer.error) {
            pic = { url: URL.createObjectURL(answer.file), out: answer.out };
            mapKept.set(key, pic);
            for (const [old, p] of mapKept) { if (mapKept.size <= MAP_KEEP) break; mapKept.delete(old); URL.revokeObjectURL(p.url); }
        } else console.warn('[RPG Companion] a map could not be drawn', key, answer.error);
        for (const done of askers.values()) { try { done(pic); } catch (e) { console.error('[RPG Companion] map', e); } }
        mapNext();
    }

    /** The worker, started with the first picture; null in a browser that cannot draw in one (iPhones before iOS 16.4). */
    function mapWorkerOn() {
        if (mapWorker || mapWorkerOff) return mapWorker;
        try {
            if (typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function' || !new OffscreenCanvas(1, 1).getContext('2d')) throw Error('not in this browser');
            const url = URL.createObjectURL(new Blob([mapWorkerSource()], { type: 'text/javascript' }));
            mapWorker = new Worker(url);
            URL.revokeObjectURL(url);
            mapWorker.onmessage = (e) => {
                const a = e.data;
                if (a.error && mapNow && mapNow.id === a.id) { clearTimeout(mapDrawTimer); mapOnPage(mapNow); }    // once more on the page: a browser can lack a part of what the drawing needs there
                else mapDone(a.id, a);
            };
            mapWorker.onerror = (e) => { if (e.preventDefault) e.preventDefault(); mapWorkerGone(e.message || 'it stopped'); };
        } catch (e) { mapWorker = null; mapWorkerOff = true; }
        return mapWorker;
    }
    /** The worker stopped or hangs: the page draws from now on, beginning with the picture that was in it. A drawing that hung is not tried again. */
    function mapWorkerGone(why) {
        const hung = why === 'it took too long';
        clearTimeout(mapDrawTimer);
        if (mapWorker) mapWorker.terminate();
        mapWorker = null;
        if (!hung) mapWorkerOff = true;
        if (mapNow) { if (hung) mapDone(mapNow.id, { error: why }); else mapOnPage(mapNow); }
    }
    /** Drawn by the page itself, at half the sharpness (a quarter of the work), after what is on the screen has been shown. */
    function mapOnPage(q) {
        setTimeout(async () => {
            if (mapNow !== q || tornDown) return;
            if (!q.askers.size) { mapNow = null; mapNext(); return; }    // nobody waits for it any more
            let answer;
            try {
                const { canvas, out } = mapKit().draw({ ...q.job, dpr: q.job.dpr / 2 });
                answer = { file: await mapKit().pack(canvas), out };
            } catch (e) { answer = { error: String((e && e.message) || e) }; }
            mapDone(q.id, answer);
        }, 30);
    }
    /** The panel is switched off: the worker and the kept pictures go. */
    function mapDrawStop() {
        clearTimeout(mapDrawTimer);
        if (mapWorker) mapWorker.terminate();
        mapWorker = null; mapNow = null; mapWaiting.length = 0;
        for (const p of mapKept.values()) URL.revokeObjectURL(p.url);
        mapKept.clear();
    }
