
    // ── several pictures on one card: all the places of a book that has no map of its own, or the floors of a tall house ──
    /** A picture that relief() paints, as { paint } of a drawn place. D(cam): what it paints. */
    const inRelief = (D) => (ctx, cam) => relief(ctx, ctx.canvas.width, ctx.canvas.height, D(cam));
    /** Paints a picture { paint(ctx, cam, paper), own (it has colours of its own for paper), after(ctx, cam, paper) } on its whole canvas; on paper in the colours of an old print. */
    const paintPicture = (ctx, T, cam, paper) => {
        T.paint(ctx, cam, paper);
        if (paper && !T.own) paperize(ctx, ctx.canvas.width, ctx.canvas.height);
        if (T.after) T.after(ctx, cam, paper);
    };
    const BOARD = { gap: 14, foot: 52, wide: 888, narrow: 340, round: 10 };         // foot: room for two lines under a picture
    /**
     * Lays pictures out in two rows, on a phone in one. tiles: [{ name, sub, count (as in cutaway), id, picture (see paintPicture), cam { x, y, w } }]; high: the height of a
     * tile [in a wide window, on a phone]. Returns what townLayout returns, and on(id, x, y, z): where a point of one of the pictures lies on the board.
     */
    function boardLayout(tiles, high, narrow) {
        const w = narrow ? BOARD.narrow : BOARD.wide, cols = narrow ? 1 : 2, tw = (w - BOARD.gap * (cols - 1)) / cols, th = high[narrow ? 1 : 0], h = Math.ceil(tiles.length / cols) * (th + BOARD.foot);
        const laid = tiles.map((t, i) => ({ ...t, x: (i % cols) * (tw + BOARD.gap), y: Math.floor(i / cols) * (th + BOARD.foot) }));
        return {
            hand: true, still: true, whole: true, board: true, own: true, note: '', view: { x: w / 2, y: h / 2, w, h }, phone: null,
            names: laid.map(t => [t.name, t.x + 6, t.y + th + 19, 0, 0, 'name', 0, t.id, { sub: t.sub, count: t.count, left: true }]),
            rooms: laid.map(t => [t.name, t.x, t.y, t.x + tw, t.y + th, 'tile', t.id]),
            on: (id, x, y, z = 0) => {
                const t = laid.find(q => q.id === id), m = tw / t.cam.w;
                return [t.x + clamp(tw / 2 + (x - t.cam.x) * m, 12, tw - 12), t.y + clamp(th / 2 + (y - t.cam.y - z * RELIEF_UP) * m, 34, th - 6)];
            },
            paint: (ctx, cam, paper) => {
                const W = ctx.canvas.width, H = ctx.canvas.height, see = seeing(cam, W, H), r = BOARD.round * see.k;
                ctx.fillStyle = paper ? '#f3e4c4' : '#0b1626';
                ctx.fillRect(0, 0, W, H);
                for (const t of laid) {
                    const [x1, y1] = see.to(t.x, t.y), [x2, y2] = see.to(t.x + tw, t.y + th), m = t.cam.w / (x2 - x1);
                    const a = Math.max(0, Math.floor(x1)), b = Math.min(W, Math.ceil(x2)), c = Math.max(0, Math.floor(y1)), d = Math.min(H, Math.ceil(y2));
                    if (b <= a || d <= c) continue;         // out of sight, when the card is zoomed in
                    const cv = canvasOf(b - a, d - c);
                    paintPicture(cv.getContext('2d'), t.picture, { x: t.cam.x + (a + b - x1 - x2) / 2 * m, y: t.cam.y + (c + d - y1 - y2) / 2 * m, w: (b - a) * m }, paper);
                    ctx.save();
                    ctx.beginPath();
                    ctx.moveTo(x1 + r, y1);
                    for (const [px, py, qx, qy] of [[x2, y1, x2, y2], [x2, y2, x1, y2], [x1, y2, x1, y1], [x1, y1, x2, y1]]) ctx.arcTo(px, py, qx, qy, r);
                    ctx.closePath();
                    ctx.clip();
                    ctx.drawImage(cv, a, c);
                    ctx.restore();
                    cv.width = cv.height = 0;
                }
            }
        };
    }
