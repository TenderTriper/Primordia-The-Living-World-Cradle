
    // ── the pictures one can ask for: job → { canvas, out }, out being plain data the panel needs with the picture ──
    /**
     * A land from above. job: { world, cam { x, y, w }, w, h, dpr, look, seen (ids), far, deep }; world.hand names a hand-laid one (018 map-worlds).
     * out: its roads and rivers, for the panel to draw over it.
     */
    scenes.land = (job) => {
        const w = { ...job.world, by: new Map(job.world.places.map(n => [n.id, n])) }, cv = canvasOf(1, 1);
        if (w.hand) { w.fix = handGround(w.hand); w.link = w.link.map(([a, b, name]) => [w.places[a], w.places[b], name]); }
        if (!w.roads) landWays(w);
        const seen = job.seen && w.places.filter(n => job.seen.includes(n.id));
        land(cv, w, job.cam, Math.round(job.w * job.dpr), Math.round(job.h * job.dpr), job.look, { dpr: job.dpr, seen, far: job.far, deep: job.deep });
        return { canvas: cv, out: { roads: w.roads, rivers: w.rivers } };
    };
    // a town or a house in relief; on paper in the colours of an old print
    const onGround = (job, D) => {
        const cv = canvasOf(Math.round(job.w * job.dpr), Math.round(job.h * job.dpr)), cx = cv.getContext('2d');
        relief(cx, cv.width, cv.height, D);
        if (job.look === 'paper') paperize(cx, cv.width, cv.height);
        return { canvas: cv, out: {} };
    };
    // a picture that paints itself (018 map-board)
    const onCanvas = (job, T) => {
        const cv = canvasOf(Math.round(job.w * job.dpr), Math.round(job.h * job.dpr));
        paintPicture(cv.getContext('2d'), T, job.cam, job.look === 'paper');
        return { canvas: cv, out: {} };
    };
    /**
     * A town laid out from the book, or a drawn picture. job: { town (bookMap's townOf), cam { x, y, w } in metres, w, h, dpr, look, narrow (the card is as narrow as a phone),
     * off (ids of places the story has not reached) }.
     */
    scenes.town = (job) => {
        const T = townLayout(job.town, job);
        return T.paint ? onCanvas(job, T) : onGround(job, T.relief(job.cam));
    };
    /** One floor of a house laid out from the book. job: { house (bookMap's houseOf), floor (its place in the list of floors), cam, w, h, dpr, look, narrow }. */
    scenes.house = (job) => {
        const H = houseLayout(job.house, job), all = H.floors[job.floor].picture;         // all floors on one board
        return all ? onCanvas(job, all) : onGround(job, H.relief(job.floor, job.cam));
    };
    /** The camera that shows a whole view { x, y, w, h } in a box of w x h pixels. */
    const fitView = (v, w, h) => ({ x: v.x, y: v.y, w: Math.max(v.w, v.h * w / h) });
    /** Where a point (metres, z up) lies on the picture of a town or a house, before dpr. */
    const onPicture = (job, x, y, z = 0) => { const k = job.w / job.cam.w; return [(x - job.cam.x) * k + job.w / 2, (y - job.cam.y) * k + job.h / 2 - z * RELIEF_UP * k]; };
    const draw = (job) => {
        if (!scenes[job.kind]) throw Error(`no such picture: ${job.kind}`);
        return scenes[job.kind](job);
    };
    /** A finished picture as a small file; its canvas gives its memory back at once (a phone has little of it). */
    const pack = async (cv) => {
        const as = (type, q) => (cv.convertToBlob ? cv.convertToBlob({ type, quality: q }) : new Promise(ok => cv.toBlob(ok, type, q)));
        let file = await as('image/webp', .9);
        if (!file || file.type !== 'image/webp') file = await as('image/jpeg', .92);   // Safari cannot write WebP
        cv.width = cv.height = 0;
        if (!file) throw Error('the picture could not be packed');
        return file;
    };
    return { draw, pack, symbol, pin, rose, landMarks, groundMarks, bookMap, handStage, townLayout, houseLayout, fitView, onPicture };
}

/** What the background worker does: one picture per message { id, job }, answered with { id, file, out } or { id, error }. */
function mapWorkerLoop(drawing) {
    const D = drawing((w, h) => new OffscreenCanvas(w, h));
    self.onmessage = async (e) => {
        const { id, job } = e.data;
        try {
            const { canvas, out } = D.draw(job);
            self.postMessage({ id, file: await D.pack(canvas), out });
        } catch (err) { self.postMessage({ id, error: String((err && err.message) || err) }); }
    };
}
/** The worker's whole program, written from the two functions above. */
const mapWorkerSource = () => `'use strict';\n(${mapWorkerLoop})(${mapDrawing});`;
