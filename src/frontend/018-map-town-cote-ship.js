
    // ── the ship of Classroom of the Elite, cut open from the side, bow to the right ──
    // Which decks there are and what is on them follows the location book; the drawing is ours.
    const SHIP_WATER = 424;         // the water line, in the units of the drawing: 888 wide, 560 high
    /** What of the ship can be chosen: [name, x1, y1, x2, y2]. */
    const SHIP_DECKS = [
        ['The Sun & Sports Decks', 110, 66, 580, 132], ['The Upper Deck', 60, 138, 580, 182], ['The Bridge & Crew Decks', 584, 118, 782, 182], ['The Promenade', 44, 186, 788, 230],
        ['The Entertainment Deck', 60, 232, 360, 278], ['The Shopping Arcade', 364, 232, 564, 326], ['The Theatre', 568, 232, 782, 326], ['The Dining Deck', 60, 280, 360, 326],
        ['The Cabin Decks', 40, 328, 832, 422], ['The Engine Room & Service Spaces', 78, 426, 738, 472]
    ];
    /** An old photograph: a little brown, the colours weaker but still there. */
    const faded = (ctx, W, H) => {
        const I = ctx.getImageData(0, 0, W, H), d = I.data, much = 0.42, left = 0.9;
        for (let i = 0; i < d.length; i += 4) {
            const r = d[i], g = d[i + 1], b = d[i + 2];
            const p = Math.min(255, mix(r, r * 0.393 + g * 0.769 + b * 0.189, much)), q = Math.min(255, mix(g, r * 0.349 + g * 0.686 + b * 0.168, much));
            const s = mix(b, r * 0.272 + g * 0.534 + b * 0.131, much);
            const l = p * 0.213 + q * 0.715 + s * 0.072;
            d[i] = mix(l, p, left);
            d[i + 1] = mix(l, q, left);
            d[i + 2] = mix(l, s, left);
        }
        ctx.putImageData(I, 0, 0);
    };
    /** Paints it; as paint() of a drawn place. On paper the ship is painted by itself, so that its colours fade and the sky's do not. */
    function paintShip(page, cam, paper) {
        const W = page.canvas.width, H = page.canvas.height, ctx = paper ? canvasOf(W, H).getContext('2d') : page, see = seeing(cam, W, H);
        const some = (n) => Array.from({ length: n }, (_, i) => i);
        // the tools, all in the ship's own units: a box, a disc, a shape and a line. o: how strong
        const fade = (o, draw) => {
            ctx.globalAlpha = o;
            draw();
            ctx.globalAlpha = 1;
        };
        const box = (x, y, w, h, colour, r = 0, { o = 1, rim } = {}) => fade(o, () => {
            const q = Math.min(r, w / 2, h / 2);
            ctx.beginPath();
            ctx.moveTo(x + q, y);
            for (const [a, b, c, d] of [[x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y], [x, y, x + w, y]]) ctx.arcTo(a, b, c, d, q);
            ctx.closePath();
            if (colour) {
                ctx.fillStyle = colour;
                ctx.fill();
            }
            if (rim) {
                [ctx.strokeStyle, ctx.lineWidth] = rim;
                ctx.stroke();
            }
        });
        const dot = (x, y, r, colour, { o = 1, rim } = {}) => fade(o, () => {
            ctx.beginPath();
            ctx.arc(x, y, r, 0, TAU);
            ctx.fillStyle = colour;
            ctx.fill();
            if (rim) {
                [ctx.strokeStyle, ctx.lineWidth] = rim;
                ctx.stroke();
            }
        });
        const shape = (d, colour, { o = 1, rim } = {}) => fade(o, () => {
            const p = new Path2D(d);
            ctx.fillStyle = colour;
            ctx.fill(p);
            if (rim) {
                [ctx.strokeStyle, ctx.lineWidth] = rim;
                ctx.stroke(p);
            }
        });
        const line = (d, colour, width, { o = 1, cap = 'butt' } = {}) => fade(o, () => {
            ctx.strokeStyle = colour;
            ctx.lineWidth = width;
            ctx.lineCap = cap;
            ctx.stroke(new Path2D(d));
        });
        const room = (x, y, w, h, wall, floor) => {
            box(x, y, w, h, wall);
            box(x, y + h * 0.84, w, h * 0.16, floor);
            box(x, y, w, h, null, 0, { rim: ['#dfe6ee', 2.2] });
        };
        const man = (x, y, colour, k = 1) => {
            dot(x, y - 11 * k, 2.2 * k, '#f2d3b4');
            box(x - 2.2 * k, y - 8.6 * k, 4.4 * k, 8.6 * k, colour, 1.6 * k);
        };
        const lamp = (x, y, r) => {
            dot(x, y, r, '#ffdf9a', { o: 0.2 });
            dot(x, y, 2, '#fff3d0');
        };
        const lounger = (x, y) => {
            box(x, y + 5, 16, 4, '#f6f2e8', 2);
            box(x + 12, y, 6, 8, '#f6f2e8', 2);
        };

        // the sky and the sea
        const [, top] = see.to(0, 0), [, low] = see.to(0, 560), [, sea] = see.to(0, SHIP_WATER + 2), sky = page.createLinearGradient(0, top, 0, low);
        for (const [at, colour] of paper ? [[0, '#f3e2bd'], [0.74, '#ecd3a2']] : [[0, '#0c1838'], [0.58, '#1d3560'], [0.74, '#3a5a80']]) sky.addColorStop(at, colour);
        page.fillStyle = sky;
        page.fillRect(0, 0, W, H);
        page.fillStyle = paper ? '#a9c0bb' : '#0b3a5e';
        page.fillRect(0, sea, W, Math.max(0, H - sea));
        ctx.save();
        ctx.translate(...see.to(0, 0));
        ctx.scale(see.k, see.k);
        // the moon and the stars, on paper the sun; and the waves
        if (!paper) for (const i of some(60)) dot(h2(i, 1, 1) * 888, h2(i, 2, 1) * 190, 0.6 + h2(i, 3, 1) * 0.9, '#fff', { o: 0.3 + h2(i, 4, 1) * 0.6 });
        dot(768, 62, 24, paper ? '#e9b96a' : '#f6ecd2');
        if (!paper) dot(777, 56, 21, '#101f42');
        for (const i of some(26)) box(h2(i, 1, 7) * 888, SHIP_WATER + 12 + h2(i, 2, 7) * 130, 22 + h2(i, 3, 7) * 40, 1.4, '#fff', 0.7, { o: 0.13 });

        // the hull, its blue band, what lies under water, the anchor
        shape('M30 326H872C850 392 822 440 786 474Q778 482 762 482H92Q66 482 56 462Q40 416 30 326Z', '#e6ecf2');
        shape('M40 396H836L822 418H45Z', '#2f6fb0');
        shape(`M45 ${SHIP_WATER}H824Q806 450 786 474Q778 482 762 482H92Q66 482 56 462Q50 444 45 ${SHIP_WATER}Z`, '#a4423c');
        line('M842 344q8 0 8 6v14q0 6 6 6', '#8796a6', 3);
        for (const i of some(8)) box(66 + i * 90, 178, 4, 48, '#c9d4de');

        // the engine room
        room(78, 426, 660, 46, '#2a3342', '#1b222e');
        for (const i of some(7)) {
            box(100 + i * 58, 438, 42, 28, '#6d7f92', 3);
            for (const j of some(3)) dot(110 + i * 58 + j * 11, 438, 5, '#9fb0c0');
            box(100 + i * 58, 450, 42, 3, '#e08a3c');
        }
        line('M86 432H730M520 440H730M520 448H700', '#c96f4a', 3);
        for (const i of some(4)) box(530 + i * 46, 452, 32, 16, ['#8897a6', '#6c8c74', '#a08a62'][i % 3], 2);
        man(500, 468, '#d8a24a');

        // two decks of cabins, every sixth door a corridor
        for (const [y, x, w, first, n, step] of [[376, 52, 764, 58, 23, 32.6], [328, 40, 792, 46, 24, 32.4]]) {
            room(x, y, w, 46, '#c7ab86', '#7f5f48');
            for (const i of some(n)) {
                const q = first + i * step;
                if (i % 6 === 5) {
                    box(q, y + 4, 30, 38, '#8a6f58', 1);
                    box(q + 11, y + 14, 9, 28, '#e4cda6', 1);
                    man(q + 22, y + 40, ['#4f7ec0', '#c85f5f', '#5fa06c'][i % 3], 0.95);
                    continue;
                }
                box(q, y + 4, 30, 38, ['#e9d8ba', '#dfe3e8', '#e6d3c6'][i % 3], 1);
                box(q + 2, y + 12, 15, 5, '#7b63c9', 1.5);
                box(q + 2, y + 28, 15, 6, '#5b84c4', 1.5);
                box(q + 2, y + 34, 15, 2, '#6b4a34');
                dot(q + 23, y + 16, 4.4, '#9fd8f2', { rim: ['#5d6b7c', 1.4] });
                box(q + 20, y + 30, 8, 11, '#96694a', 1);
            }
        }

        // the dining deck
        room(60, 280, 300, 46, '#f0dcb8', '#8a4b52');
        for (const i of some(9)) {
            const x = 78 + i * 32;
            box(x, 311, 20, 3, '#fff6e4', 1);
            box(x + 8.6, 314, 3, 7, '#8a5f40');
            dot(x - 2, 312, 3, '#b25a50');
            dot(x + 22, 312, 3, '#b25a50');
            if (i % 2) lamp(x + 10, 289, 13);
        }
        // the shopping arcade over two decks, under a glass roof, with its moving stairs
        room(364, 232, 200, 94, '#efe6da', '#b9a48c');
        shape('M364 232q100 -20 200 0Z', '#a6dcf0', { rim: ['#eef6fb', 2] });
        [238, 288].forEach((y, row) => [368, 400, 496, 528].forEach((x, i) => {
            box(x, y, 30, 34, '#fff4da', 1);
            box(x, y, 30, 8, ['#d86a5a', '#5f98c8', '#e0b04c', '#6aaa78', '#a874b8', '#d88ab0'][(i + row * 3) % 6], 1);
            box(x + 4, y + 12, 12, 16, '#f7cf86');
            box(x + 19, y + 13, 8, 21, '#7a5a44');
        }));
        box(364, 274, 72, 4, '#c9d2dc');
        box(492, 274, 72, 4, '#c9d2dc');
        shape('M434 322L494 278h8L442 322Z', '#9aa8b6');
        man(450, 322, '#c85f5f');
        man(468, 322, '#4f7ec0');
        man(420, 274, '#e0b04c');
        dot(464, 256, 9, '#ffe9b0', { o: 0.85 });
        // the theatre: rows of seats, the stage behind its curtain, one light
        room(568, 232, 214, 94, '#4a2438', '#33182a');
        shape('M572 318L690 318L572 276Z', '#6b3048');
        for (const i of some(9)) box(578 + i * 12, 282 + i * 4.6, 7, 7, '#d8566a', 1.5);
        box(700, 314, 76, 8, '#c08a54');
        box(706, 246, 64, 60, '#f3d79a', 1);
        shape('M702 238h72v10q-9 8 -18 0t-18 0t-18 0t-18 0Z', '#b32f45');
        box(700, 238, 9, 76, '#b32f45');
        box(768, 238, 9, 76, '#b32f45');
        man(738, 314, '#2b2f3c', 1.2);
        shape('M640 238L738 314L716 314Z', '#fff2c4', { o: 0.28 });
        // the entertainment deck: three karaoke rooms, a small cinema, the arcade machines
        room(60, 232, 300, 46, '#2c2350', '#1d1738');
        ['#ff6fb0', '#6fd0ff', '#ffc65c'].forEach((colour, i) => {
            const x = 66 + i * 44;
            box(x, 237, 40, 36, colour, 2, { o: 0.3 });
            box(x + 9, 241, 22, 11, '#eafaff', 1);
            box(x + 3, 264, 34, 8, '#6a4aa0', 2);
            dot(x + 20, 259, 2.4, '#f2d3b4');
        });
        box(202, 237, 74, 37, '#0f1322', 2);
        box(208, 241, 44, 20, '#bfe4ff', 1);
        for (const i of some(6)) {
            box(210 + i * 11, 266, 7, 7, '#c8485c', 1.5);
            box(284 + i * 12, 250, 9, 23, ['#e05a70', '#4aa0e0', '#f0b840'][i % 3], 1);
            box(285.5 + i * 12, 253, 6, 6, '#eafaff');
        }

        // the promenade: an open deck with its pool, a bar and the rail
        box(44, 226, 744, 6, '#d9b98c');
        box(330, 214, 120, 12, '#5cc8e4', 3, { rim: ['#f2f6fa', 2] });
        for (const i of some(9)) {
            const x = 90 + i * 25;
            lounger(x, 214);
            if (i % 3 !== 1) continue;
            box(x + 7, 198, 1.6, 24, '#8a6a4c');
            shape(`M${x - 5} 202q13 -14 26 0Z`, ['#e2705c', '#5b9bd0', '#ecc35a'][(i - 1) / 3]);
        }
        for (const i of some(6)) lounger(480 + i * 25, 214);
        box(655, 204, 60, 22, '#a8744a', 2);
        shape('M648 204h74l-8 -10h-58Z', '#e2705c');
        man(665, 226, '#f4f4f4');
        man(735, 226, '#5fa06c');
        line('M44 210H92M722 210H788', '#f4f8fc', 2);
        for (const i of some(6)) box(720 + i * 13, 210, 1.5, 17, '#f4f8fc');

        // the upper deck: baths, loungers and tea tables, and its open end
        room(110, 138, 470, 44, '#e6e0d2', '#9c8468');
        for (const x of [120, 196]) {
            box(x, 164, 66, 14, '#7fd6e0', 3);
            for (const i of some(3)) line(`M${x + 12 + i * 20} 160q-5 -6 0 -11t0 -9`, '#fff', 2.4, { o: 0.75 });
            man(x + 33, 170, '#f2d3b4', 0.8);
        }
        for (const i of some(5)) {
            box(284 + i * 26, 168, 19, 5, '#f8f4ec', 2);
            dot(289 + i * 26, 166, 3, '#a8d8b8');
        }
        for (const i of some(4)) {
            box(430 + i * 36, 164, 24, 13, '#7b5a9a', 4);
            lamp(442 + i * 36, 148, 12);
        }
        box(60, 178, 50, 4, '#d9b98c');
        line('M60 164H110M64 164V178M78 164V178M92 164V178M106 164V178', '#f4f8fc', 1.8);
        man(84, 178, '#4f7ec0');
        // the open top: pools, slide, parasols, the sports cage
        box(110, 132, 470, 6, '#5a8fb4');
        box(250, 119, 90, 13, '#5cc8e4', 4, { rim: ['#fff', 2] });
        box(356, 121, 44, 11, '#5cc8e4', 5, { rim: ['#fff', 2] });
        line('M430 126C456 122 424 108 446 100S470 84 452 74', '#f0b840', 6, { cap: 'round' });
        box(450, 70, 4, 62, '#dfe6ee');
        ['#e2705c', '#fff', '#5b9bd0', '#ecc35a'].forEach((colour, i) => {
            box(488 + i * 24, 110, 1.6, 22, '#8a6a4c');
            shape(`M${477 + i * 24} 114q12 -13 24 0Z`, colour);
        });
        box(118, 88, 104, 44, null, 2, { rim: ['#cfe0ec', 2] });
        for (const i of some(8)) line(`M${129.5 + i * 11.5} 88V132`, '#cfe0ec', 0.9, { o: 0.8 });
        for (const i of some(3)) line(`M118 ${99 + i * 11}H222`, '#cfe0ec', 0.9, { o: 0.8 });
        man(146, 132, '#e05a70');
        man(190, 132, '#4aa0e0');
        dot(170, 112, 3, '#f0953c');
        // the bridge with the cabins of the crew, the mast, the funnel and its smoke
        box(584, 118, 198, 64, '#eef2f6', 4, { rim: ['#cdd8e2', 2] });
        box(660, 124, 118, 18, '#8fd2ee', 2);
        for (const i of some(5)) box(679.6 + i * 19.6, 124, 2, 18, '#eef2f6');
        shape('M778 118h24l-8 12h-16Z', '#eef2f6', { rim: ['#cdd8e2', 2] });
        for (const i of some(5)) {
            box(592 + i * 37, 150, 30, 26, '#dcc9a6', 1);
            box(596 + i * 37, 166, 14, 5, '#5b84c4', 1);
            dot(616 + i * 37, 158, 3.4, '#9fd8f2');
        }
        man(690, 142, '#f4f4f4', 0.9);
        man(730, 142, '#f4f4f4', 0.9);
        box(640, 82, 8, 36, '#dfe6ee');
        dot(644, 80, 6, '#dfe6ee');
        box(624, 92, 40, 3, '#dfe6ee');
        shape('M540 132L552 76H606L614 118H584V132Z', '#d2574a', { rim: ['#eef2f6', 2] });
        box(553, 84, 54, 10, '#f4f4f4');
        for (const i of some(4)) dot(588 - i * 26, 62 - i * 7, 9 + i * 4, '#dfe7f0', { o: 0.32 - i * 0.06 });
        line(`M-10 ${SHIP_WATER + 4}${'q16 -7 32 0t32 0'.repeat(15)}`, '#fff', 2, { o: 0.5 });
        ctx.restore();
        if (!paper) return;
        faded(ctx, W, H);
        page.drawImage(ctx.canvas, 0, 0);
        ctx.canvas.width = ctx.canvas.height = 0;
    }
