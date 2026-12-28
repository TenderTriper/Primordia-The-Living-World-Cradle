
    // ── symbols: one drawing per kind of place, on a grid of 48. w = washed shapes, l = lines, d = dark details (doors, windows) ──
    /** A gabled house front. */
    const gable = (x, y, w, h, r) => `M${x} ${y + h}V${y + r}L${x + w / 2} ${y}L${x + w} ${y + r}V${y + h}Z`;
    /** A wall with battlements. */
    const battle = (x, y, w, h, n = 3) => {
        let d = `M${x} ${y + h}V${y}`;
        const s = w / (2 * n - 1);
        for (let i = 0; i < 2 * n - 1; i++) d += (i % 2 ? `V${y + 3}` : `V${y}`) + `H${(x + s * (i + 1)).toFixed(1)}`;
        return d + `V${y + h}Z`;
    };
    const MAP_SYMBOLS = {
        room: { tone: 'violet', w: 'M13 42V7H35V42Z', d: 'M18 12h12v9H18ZM18 25h12v12H18Z', l: 'M8 42H40M31.500 23.500v2' },
        capital: {
            tone: 'gold', w: battle(4, 26, 40, 16, 6) + battle(7, 18, 9, 24, 3) + battle(32, 18, 9, 24, 3) + 'M18 42V16L24 5L30 16V42Z',
            d: 'M21 42V35a3 3 0 0 1 6 0V42ZM22.6 21h2.8v5h-2.8ZM10 25h3v4h-3ZM35 25h3v4h-3Z', l: 'M24 5V1.5M24 1.5l6 2-6 2M16 30h16'
        },
        city: {
            tone: 'gold', w: gable(4, 22, 13, 20, 6) + 'M17 42V14L22.5 5L28 14V42Z' + gable(28, 24, 16, 18, 7),
            d: 'M8.5 42v-7h4v7ZM21 18h3v5h-3ZM21 28h3v5h-3ZM34 42v-7h4.5v7Z', l: 'M22.5 5V2M4 29h13M28 31.5h16'
        },
        village: { tone: 'gold', w: gable(4, 23, 17, 18, 8) + gable(26, 17, 18, 24, 9), d: 'M10 41v-7h5v7ZM32 41v-8h6v8Z', l: 'M4 31h17M26 26.5h18M38 20v-4h3v7' },
        castle: {
            tone: 'violet', w: battle(4, 14, 11, 28, 3) + battle(33, 14, 11, 28, 3) + battle(15, 23, 18, 19, 3),
            d: 'M20 42v-7a4 4 0 0 1 8 0v7ZM8 22h3v5h-3ZM37 22h3v5h-3Z', l: 'M9.5 14V6l6 2.2-6 2.2M38.500 14V6l-6 2.2 6 2.2'
        },
        manor: {
            tone: 'violet', w: 'M4 42V25L9 17H39L44 25V42Z' + gable(17, 9, 14, 33, 9), d: 'M21.500 42v-8h5v8ZM8 29h4v5h-4ZM36 29h4v5h-4ZM22 21h4v5h-4Z',
            l: 'M4 25h13M31 25h13M11 17v-6h3v6M34 17v-6h3v6'
        },
        temple: { tone: 'ice', w: 'M5 20L24 7L43 20ZM8 23H14V38H8ZM21 23H27V38H21ZM34 23H40V38H34ZM4 38H44V43H4Z', d: '', l: 'M5 20h38M24 7V2M21.500 4h5' },
        tower: { tone: 'violet', w: 'M17 43L18.500 18H29.500L31 43ZM14 18L24 5L34 18Z', d: 'M22 43v-7h4v7ZM22.500 23h3v6h-3Z', l: 'M24 5V1.500M14 18h20' },
        arena: {
            tone: 'orange', w: 'M4 22a20 9 0 0 1 40 0V34a20 9 0 0 1-40 0Z',
            d: 'M10 22a14 5 0 0 0 28 0a14 5 0 0 0-28 0ZM9 34v-4a2 2 0 0 1 4 0v5.500ZM17 38v-4.500a2 2 0 0 1 4 0V39ZM27 39v-5.500a2 2 0 0 1 4 0V38ZM35 35.500V30a2 2 0 0 1 4 0v4Z',
            l: 'M4 22a20 9 0 0 0 40 0'
        },
        port: {
            tone: 'ice', w: 'M5 32H43L37 42H11ZM22 28V6C31 10 36 18 37 28ZM19 28V12C14 16 11 22 10 28Z', d: '',
            l: 'M20.500 32V3M3 45c3.500-2 7-2 10.500 0s7 2 10.500 0 7-2 10.500 0 7 2 10.500 0'
        },
        mine: {
            tone: 'orange', w: 'M3 42L16 14L24 26L31 17L45 42Z', d: 'M16 42V34a7 7 0 0 1 14 0v8Z',
            l: 'M13.500 42V33a9.500 9.500 0 0 1 19 0V42M20 42l1.500-6M26 42l-1.500-6M19 39h8'
        },
        mountain: {
            tone: 'pale', w: 'M2 42L18 10L27 26L32 19L46 42Z', d: '',
            l: 'M12.500 21L16 24L18.500 20.500L21.500 24.500L24.600 21.700M29 23l3 3.500 3.500-2.500'
        },
        forest: { tone: 'green', w: 'M14 4L23 18H19L26 29H2L9 18H5ZM34 13L42 25H39L46 35H22L29 25H26Z', d: '', l: 'M14 29v9M34 35v8' },
        tomb: {
            tone: 'violet',
            w: 'M2 40H46V45H2ZM6 35H42V40H6ZM8 21H12.500V35H8ZM16 21H19.500V35H16ZM28.500 21H32V35H28.500ZM35.500 21H40V35H35.500ZM4 21L24 8L44 21Z',
            d: 'M20.500 35V26a3.500 3.500 0 0 1 7 0V35ZM22.500 14.500h3v3h-3Z', l: 'M4 21h40M24 8V3M21.500 5.200h5M2 40h44'
        },
        volcano: {
            tone: 'orange', w: 'M2 43L17 19L20.500 22L24 19.500L27.500 22L31 19L46 43Z', d: 'M17 19a7 3 0 0 1 14 0l-3.500 3-3.500-2.500-3.500 2.500Z',
            l: 'M22 14c-4-3 1-5-1.500-9M27 14c4-3-1-5 2-9M20 22l-3 8 3 5M28 22l3 9'
        },
        swamp: {
            tone: 'green', w: 'M5 37a19 6.500 0 0 1 38 0a19 6.500 0 0 1-38 0ZM14 14h4v10h-4ZM23 7h4v11h-4ZM32 17h4v9h-4Z', d: '',
            l: 'M16 24V36M16 14v-3M25 18V35M25 7V4M34 26V36M34 17v-3M25 34c-4-6-7-7-9-7M34 35c4-6 6-6 8-6M12 41h8M27 41h9'
        },
        desert: { tone: 'sand', w: 'M2 40C9 26 18 24 25 32C31 24 40 27 46 40ZM33 8a6 6 0 1 0 .1 0Z', d: '', l: 'M8 40C14 32 20 31 25 32M2 44h44' },
        lake: { tone: 'ice', w: 'M4 27a20 11 0 0 1 40 0a20 11 0 0 1-40 0Z', d: '', l: 'M11 25c3-2 6-2 9 0s6 2 9 0 6-2 8-.500M15 31c3-2 6-2 9 0s6 2 9 0' },
        river: {
            tone: 'ice', w: '', d: '',
            l: 'M4 16c6-5 10-5 16 0s10 5 16 0 6-3 8-3M4 26c6-5 10-5 16 0s10 5 16 0 6-3 8-3M4 36c6-5 10-5 16 0s10 5 16 0 6-3 8-3'
        },
        island: {
            tone: 'green', w: 'M6 38C12 30 36 30 42 38Z', d: '',
            l: 'M25 32C26 24 25 18 22 12M22 12C16 8 11 10 9 14M22 12C27 6 33 7 36 11M22 12C28 12 33 15 34 20M22 12C17 13 13 17 13 21M3 43c4-2 7-2 11 0s7 2 11 0 7-2 11 0 6 1 9 0'
        },
        ruin: { tone: 'grey', w: 'M7 42V18L10 15L13 20V42ZM21 42V26L25 23L27 28V42ZM34 42V10H40V42ZM4 42H44V45H4Z', d: '', l: 'M31 10h12M5 18h7' },
        camp: { tone: 'orange', w: 'M4 40L22 11L40 40Z', d: 'M17 40L22 26L27 40Z', l: 'M22 11V4l8 2.700-8 2.600M2 40h44' },
        cave: { tone: 'grey', w: 'M3 42C5 20 14 9 24 9S43 20 45 42Z', d: 'M14 42C14 27 19 21 24 21S34 27 34 42Z', l: 'M10 26l4 2M36 22l-3 4' },
        farm: {
            tone: 'gold', w: 'M18 43L20 22H30L32 43Z', d: 'M22.500 43v-6h5v6Z',
            l: 'M25 22L10 8M25 22L40 8M25 22L12 36M25 22L38 36M10 8l5 .500M40 8l-5 .500M12 36l.500-5M38 36l-.500-5'
        },
        market: {
            tone: 'gold', w: 'M5 20L9 9H39L43 20ZM8 27H40V41H8Z', d: 'M15 31h18v5H15Z',
            l: 'M5 20a4.750 4.750 0 0 0 9.500 0a4.750 4.750 0 0 0 9.500 0a4.750 4.750 0 0 0 9.500 0a4.750 4.750 0 0 0 9.500 0M16 9l-1.500 11M24 9v11M32 9l1.500 11'
        },
        prison: { tone: 'red', w: battle(12, 8, 24, 34, 4), d: 'M18 19h12v11H18Z', l: 'M21 19v11M24 19v11M27 19v11M8 42h32' },
        heal: { tone: 'green', w: gable(7, 10, 34, 32, 12), d: '', l: 'M24 23v13M17.500 29.500h13' },
        inn: {
            tone: 'gold', w: 'M12 16H32V38a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4Z', d: '',
            l: 'M32 21h4a5 5 0 0 1 5 5v3a5 5 0 0 1-5 5h-4M18 23v12M22 23v12M26 23v12M12 16c-3-5 3-8 6-5 2-5 9-4 10 0 5-2 7 3 4 5'
        },
        shop: { tone: 'orange', w: 'M6 17H34C38 17 41 15 43 13C43 21 37 25 30 26V31L35 41H13L18 31V26C11 25 6 22 6 17Z', d: '', l: 'M13 41h22' },
        slum: {
            tone: 'grey', w: 'M4 42L6 26L16 20L22 29L21 42ZM22 42L24 22L36 15L44 27L42 42Z', d: 'M10 42l1-7h4v7ZM30 42l.500-9h5v9Z',
            l: 'M3 27l13-8 7 10M22 23l14-9 9 13'
        },
        school: {
            tone: 'violet', w: 'M4 42V25H16V18L24 9L32 18V25H44V42Z', d: 'M21 42v-7h6v7ZM8 29h4v5H8ZM36 29h4v5h-4Z',
            l: 'M24 9V4M24 17a3.500 3.500 0 1 0 .1 0M24 19v2l1.500 1'
        },
        road: { tone: 'pale', w: 'M12 9H34L39 14L34 19H12ZM36 23H16L11 28L16 33H36Z', d: '', l: 'M24 5v4M24 19v4M24 33v11' },
        place: { tone: 'pale', w: 'M24 8L40 24L24 40L8 24Z', d: '', l: 'M24 17L31 24L24 31L17 24Z' },
        nation: { tone: 'gold', w: 'M12 6H36V34L24 28L12 34Z', d: '', l: 'M12 4v40' }
    };
    // the tones of the symbols, as lit glass and as ink on paper
    const MAP_TONES = {
        glass: {
            gold: '#ffd98a', violet: '#cdbcff', ice: '#9fe4ff', orange: '#ffb27a', green: '#8ff0b4', sand: '#f3d79a', pale: '#dcebf5', grey: '#b6c4d0',
            red: '#ff9a9a'
        },
        paper: {
            gold: '#6b4410', violet: '#5a3a78', ice: '#23566e', orange: '#8a4215', green: '#3c5a24', sand: '#7a5a1c', pale: '#4d4334', grey: '#5e5648',
            red: '#8e2a22'
        }
    };
    /** The symbol of a kind of place, its foot at x, y. o.tone: another colour than its own. */
    const symbol = (k, x, y, size, look = 'glass', o = {}) => {
        const q = MAP_SYMBOLS[k] || MAP_SYMBOLS.place, c = MAP_TONES[look][o.tone || q.tone], u = size / 48, dark = look === 'paper' ? '#f6e9c8' : '#07131f';
        return `<g transform="translate(${(x - size / 2).toFixed(1)} ${(y - size * 0.62).toFixed(1)}) scale(${u.toFixed(3)})" stroke-linejoin="round" stroke-linecap="round"><path d="${q.w}${q.l}" fill="none" stroke="${dark}" stroke-width="${7.5}" opacity="${look === 'paper' ? 0.75 : 0.72}"/><path d="${q.w}" fill="${dark}"/><path d="${q.w}" fill="${c}" fill-opacity="${look === 'paper' ? 0.2 : 0.34}" stroke="${c}" stroke-width="${2.3 / Math.max(0.6, u)}"/>${q.d
            ? `<path d="${q.d}" fill="${look === 'paper' ? c : dark}" fill-opacity="${look === 'paper' ? 0.75 : 0.9}" ${look === 'paper' ? '' : `stroke="${c}" stroke-opacity=".75" stroke-width="1.3"`}/>`
            : ''}<path d="${q.l}" fill="none" stroke="${c}" stroke-width="${2.2 / Math.max(0.6, u)}"/></g>`;
    };
    /** The pin: you are here. */
    const pin = (x, y, k = 1) => `<g class="rpgc-dmap-pin" transform="translate(${r1(x)} ${r1(y)}) scale(${k})"><ellipse cx="0" cy="1" rx="13" ry="5.500" fill="none" stroke="#ffd36b" stroke-width="1.600" opacity=".75"/><ellipse cx="0" cy="1" rx="6" ry="2.600" fill="#ffd36b" opacity=".55"/><path d="M0 0C-3-9-11-13-11-22a11 11 0 0 1 22 0C11-13 3-9 0 0Z" fill="#ffd36b" stroke="#3a2500" stroke-width="1.600"/><circle cx="0" cy="-22" r="4.200" fill="#3a2500"/></g>`;
    /** The compass rose of a map whose north is up. */
    const rose = (x, y, k, paper) => `<g transform="translate(${x} ${y}) scale(${k})" opacity=".92"><circle r="22" fill="${paper ? '#fbefd9' : '#06121d'}" fill-opacity=".55" stroke="${paper ? '#7a5426' : '#8fd6f7'}" stroke-width="1.100"/><path d="M0-19L4.500 0L0 19L-4.500 0Z" fill="${paper ? '#7a5426' : '#8fd6f7'}" opacity=".55"/><path d="M-19 0L0-4.500L19 0L0 4.500Z" fill="${paper ? '#7a5426' : '#8fd6f7'}" opacity=".35"/><path d="M0-19L4.500 0H-4.500Z" fill="${paper ? '#a33f1f' : '#ffd36b'}"/><text y="-25" text-anchor="middle" style="font:700 11px var(--hud-font);fill:${paper ? '#7a3f12' : '#ffe9b8'}">N</text></g>`;
