// ───────────────────────────── In-chat display: HUD card and dialogue ─────────────────────────────
// Both are drawn when a message is shown, never written into it: the saved reply keeps its plain-text
// HUD (every carrier line keeps loading its lorebook entry) and its dialogue markers, so switching
// either off, or changing the colours, needs no regeneration and works on old messages too.

function chatDisplayCfg() {
    const c = isPlainObject(settings.chatDisplay) ? settings.chatDisplay : {};
    return {
        hudCard: c.hudCard !== false,
        hudTheme: c.hudTheme === 'app' || HUD_CARD_LOOKS.includes(c.hudTheme) ? c.hudTheme : 'world',
        hudRawOpen: c.hudRawOpen === true,
        colours: c.colours === true,
        emoji: c.emoji === true && c.emojiFree !== true,
        emojiFree: c.emojiFree === true,   // the model writes its own emoji, as many as it likes; nothing is drawn for it
        hudStyle: c.hudStyle === 'pills' ? 'pills' : 'card',   // the HUD card as rows, or as a row of pill buttons
        papers: c.papers !== false,        // letters, notes, book pages, texts and signs drawn as the thing itself
        contracts: c.papersContracts !== false,   // contracts in force are told to the story with the statuses
        papersAsk: c.papersAsk === true,   // also ask for them in the request (for a preset without its own block)
        names: c.names === true,
        tones: c.tones !== false,      // FrankenSIM's tone of voice: whisper, steady, tremble, bite (typography only)
        palette: typeof c.palette === 'string' ? c.palette : '',
        // under each reply: the Internal States panel, the thoughts alone, or nothing
        states: ['panel', 'thoughts', 'off'].includes(c.states) ? c.states : (settings.showThoughtsInChat === false ? 'off' : 'panel'),
        statesTab: ['scene', 'people', 'minds', 'bonds', 'plot', 'map'].includes(c.statesTab) ? c.statesTab : 'people',
        statesOpen: c.statesOpen !== false
    };
}
/** Whether replies should carry [D:…] markers at all. */
function dialogueMarksOn(cfg = chatDisplayCfg()) { return !!(settings.enabled && (cfg.colours || cfg.emoji || cfg.names)); }

// ── HUD card ──

// The four wiki looks the panel themes use, as the card's own colours. 'app' follows Lumiverse.
const HUD_CARD_THEMES = {
    app: { bg: 'color-mix(in srgb, var(--lumiverse-fill-subtle, rgba(127,127,127,.08)) 100%, transparent)', fg: 'var(--lumiverse-text, inherit)', mute: 'var(--lumiverse-text-muted, #999)',
        band: 'color-mix(in srgb, var(--lumiverse-primary, #8c82ff) 22%, transparent)', bandFg: 'var(--lumiverse-text, inherit)', acc: 'var(--lumiverse-primary, #8c82ff)',
        line: 'var(--lumiverse-border, rgba(127,127,127,.35))', soft: 'color-mix(in srgb, var(--lumiverse-primary, #8c82ff) 10%, transparent)', font: 'inherit' },
    rezero: { bg: '#100d18', fg: '#ecebf5', mute: '#b3aed0', band: 'linear-gradient(90deg, #7b5bb8, #5a3f96)', bandFg: '#fff', acc: '#2ad4cf', line: '#3a2f5c', soft: 'rgba(123, 91, 184, .16)', font: 'inherit' },
    overlord: { bg: '#141313', fg: '#eaeaea', mute: '#b8b8b8', band: 'linear-gradient(#4a4a4a, #2f2f2f)', bandFg: '#fff', acc: '#d65151', line: '#4a4a4a', soft: 'rgba(214, 81, 81, .12)', font: "Georgia, 'Times New Roman', serif" },
    cote: { bg: '#ffffff', fg: '#1d2433', mute: '#4f5b70', band: 'linear-gradient(#f0578e, #d92a62)', bandFg: '#fff', acc: '#d61f5c', line: '#f0bdd0', soft: '#fff0f5', font: "'Segoe UI', system-ui, sans-serif" },
    mushoku: { bg: '#fdf7ea', fg: '#3b2a1e', mute: '#6d5642', band: '#c0392b', bandFg: '#fff', acc: '#a2551f', line: '#e2cfae', soft: '#f6ead2', font: 'inherit' },
    scp: { bg: '#f3f2ee', fg: '#151515', mute: '#55524c', band: '#141414', bandFg: '#f3f2ee', acc: '#9c1c1c', line: '#151515', soft: '#e4e2da', font: "'Courier New', ui-monospace, monospace" },
    potter: { bg: '#17120f', fg: '#efe3c8', mute: '#bfae8c', band: 'linear-gradient(90deg, #6d1d1d, #43120f)', bandFg: '#f6e7b8', acc: '#d4a437', line: '#4a3a26', soft: 'rgba(212,164,55,.10)', font: "Georgia, 'Iowan Old Style', 'Times New Roman', serif" },
    tensura: { bg: '#0d1f26', fg: '#e6f6fa', mute: '#a3c6d1', band: 'linear-gradient(90deg, #1a6f95, #17604a)', bandFg: '#fff', acc: '#5cd0f5', line: '#28505e', soft: 'rgba(92, 208, 245, .13)', font: 'inherit' },
    // looks of the extension's own, for any world
    lantern: { bg: '#1c1510', fg: '#f2e6d2', mute: '#c2ab8a', band: 'linear-gradient(90deg, #6e4524, #3c2716)', bandFg: '#ffdca6', acc: '#f0a14c', line: '#57402e', soft: 'rgba(240, 161, 76, .13)', font: "Georgia, 'Times New Roman', serif" },
    tidepool: { bg: '#0f2427', fg: '#e4f2ef', mute: '#a0c1bc', band: 'linear-gradient(90deg, #1f5c5e, #17424b)', bandFg: '#ebfffb', acc: '#70d7c5', line: '#2c4c4f', soft: 'rgba(112, 215, 197, .13)', font: 'inherit' },
    dusk: { bg: '#221a2f', fg: '#f1e9f8', mute: '#baaace', band: 'linear-gradient(90deg, #6b4b8d, #a55b8b)', bandFg: '#fff', acc: '#f3a7c9', line: '#41335b', soft: 'rgba(243, 167, 201, .13)', font: 'inherit' },
    paper: { bg: '#f6efe2', fg: '#2e2419', mute: '#6b5a45', band: '#7b303c', bandFg: '#fff7ea', acc: '#8b3046', line: '#d9c8a9', soft: '#efe3cc', font: "Georgia, 'Times New Roman', serif" }
};
const HUD_CARD_LOOKS = ['lantern', 'tidepool', 'dusk', 'paper'];
// Each look's shape: [corner radius, chip and bar radius]. A typed report is square; a tide pool is round.
const HUD_CARD_SHAPES = { tensura: ['18px', '999px'], potter: ['6px', '6px'], scp: ['0px', '2px'], paper: ['4px', '5px'], overlord: ['4px', '4px'], mushoku: ['8px', '999px'], cote: ['12px', '999px'],
    lantern: ['12px', '999px'], tidepool: ['16px', '999px'], dusk: ['14px', '999px'] };

// Lumiverse runs markdown over text inside a card's block elements, which turns each into a paragraph.
// So every element that holds text is a <span> (laid out by the CSS), and the <div>s hold only elements.
const HUD_CARD_CSS = `
.rh{--rh-bg:#15151b;--rh-fg:#ddd;--rh-mute:#999;--rh-band:#333;--rh-band-fg:#fff;--rh-acc:#8c82ff;--rh-line:#444;--rh-soft:rgba(127,127,127,.12);
  display:block;margin:0 0 1em;border:1px solid var(--rh-line);border-radius:10px;background:var(--rh-bg);color:var(--rh-fg);overflow:hidden;line-height:1.5;font-size:.95em}
.rh *{box-sizing:border-box}
.rh p{margin:0;display:contents}
.rh-band{display:flex;flex-wrap:wrap;align-items:baseline;gap:.15em .6em;padding:.5em .85em;background:var(--rh-band);color:var(--rh-band-fg)}
.rh-band .t{font-weight:700}
.rh-dial{position:relative;display:inline-block;width:1.6em;height:1.6em;border-radius:50%;flex:0 0 auto;align-self:center;border:1.5px solid currentColor;background:conic-gradient(from 270deg,rgba(255,255,255,.34) 0 180deg,rgba(0,0,0,.18) 180deg 360deg)}
.rh-dial i{position:absolute;left:50%;top:50%;width:2px;height:44%;margin-left:-1px;background:currentColor;border-radius:2px;transform-origin:50% 0}
.rh-dial b{position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;border-radius:50%;background:currentColor}
.rh-dial.dg{width:2.4em;height:1em;border-radius:.25em;background:rgba(0,0,0,.18);overflow:hidden}
.rh-dial.dg i{left:0;top:0;bottom:0;height:auto;width:0;margin:0;border-radius:0;opacity:.6;transform:none}
.rh-dial.as{background:conic-gradient(from 270deg,color-mix(in srgb,currentColor 38%,transparent) 0 180deg,rgba(0,0,0,.28) 180deg 360deg);box-shadow:inset 0 0 0 2px rgba(255,255,255,.12)}
.rh-dial.wl{background:#fbfbfa;color:#1e1e22;border-color:var(--rh-acc)}
.rh-dial.wl i{height:30%}
.rh-dial.wl i.m{height:42%;width:1.5px;margin-left:-.75px}
.rh-dial.cr{width:1.1em;height:1.1em;border:0;border-radius:2px;transform:rotate(45deg);background:linear-gradient(135deg,#fff 0,var(--rhc) 55%,#1b1650 140%);box-shadow:0 0 .45em var(--rhc)}
.rh-dial.gm{background:conic-gradient(currentColor 0 var(--rhp),rgba(0,0,0,.28) var(--rhp) 100%);border-radius:50%}
.rh-dial.gm b{width:62%;height:62%;margin:-31% 0 0 -31%;background:var(--rh-band,#222)}
.rh-dial.sd{background:#d8c8a1;border-color:#7a6a48}
.rh-dial.sd i{background:#2a2216;height:42%;width:2.5px;margin-left:-1.25px}
.rh-dial.sd.nt{background:#8d8065}
.rh-dial.rn{background:radial-gradient(circle,#2b2e33 0 52%,#7d838b 54%,#4c5158 100%);border:1.5px dashed #c9d1d9;color:#e9eef3}
.rh-dial.rn.nt{background:radial-gradient(circle,#0b1424 0 30%,#2f6b58 31% 40%,#2b2e33 41% 52%,#7d838b 54%,#4c5158 100%)}
.rh-dial.bf{border:0;background:radial-gradient(circle at 50% 62%,#ffe7a8 0 10%,#ff9a3c 11% 22%,#140e0a 24% 56%,transparent 58%),conic-gradient(#ff9a3c 0 var(--rhp),#5a3a26 var(--rhp) 100%);box-shadow:0 0 .3em #ff8a2a}
.rh-dial.bf.nt{background:radial-gradient(circle at 50% 66%,#ff9a3c 0 8%,#e2531a 9% 14%,#140e0a 16% 56%,transparent 58%),conic-gradient(#ff9a3c 0 var(--rhp),#5a3a26 var(--rhp) 100%);box-shadow:0 0 .18em #ff8a2a}
.rh-dial.sl{width:1.7em;height:1.35em;border:0;border-radius:50% 50% 38% 38%/68% 68% 32% 32%;background:linear-gradient(0deg,#5cd0f5 0 var(--rhp),#1d4a5c var(--rhp) 100%);box-shadow:inset 0 0 0 1.5px #bdeeff}
.rh-dial.sl b{left:30%;top:52%;width:.18em;height:.3em;margin:0;border-radius:1px;background:#0b1a20;box-shadow:.52em 0 0 #0b1a20}
.rh-dial.sl.nt b{height:.09em;top:62%}
.rh-dial.px{width:2.4em;height:1em;border-radius:0;border:2px solid #fff;background:#000;color:#fff}
.rh-dial.px b{left:var(--rhp);width:.5em;height:.45em;margin:-.22em 0 0 -.25em;border-radius:0;background:#ff1a1a;clip-path:polygon(50% 100%,0 45%,0 15%,15% 0,38% 0,50% 15%,62% 0,85% 0,100% 15%,100% 45%)}
.rh-band .d{opacity:.5}
.rh-band .tag{margin-left:auto;font-size:.68em;letter-spacing:.12em;text-transform:uppercase;opacity:.85;white-space:nowrap}
.rh-path{display:flex;flex-wrap:wrap;align-items:center;gap:.1em .3em;padding:.45em .85em;border-bottom:1px solid var(--rh-line);font-size:.92em}
.rh-path .s{color:var(--rh-mute)} .rh-path .s.here{color:var(--rh-fg);font-weight:700}
.rh-path .gt{color:var(--rh-acc);opacity:.8}
.rh-grid{display:grid;grid-template-columns:minmax(6.5em,max-content) 1fr;gap:.3em .9em;padding:.6em .85em}
.rh-row{display:contents}
.rh-k{display:block;color:var(--rh-mute);font-size:.78em;font-weight:600;letter-spacing:.05em;text-transform:uppercase;padding-top:.22em;overflow-wrap:anywhere}
.rh-v{display:block;min-width:0;overflow-wrap:anywhere}
.rh-wide{grid-column:1 / -1}
.rh-c>.rh-k::after,.rh-mod.rh-c>.mt::after{content:" \\2022";color:var(--rh-acc)}
.rh-chips{display:flex;flex-wrap:wrap;gap:.3em}
.rh-chip{display:inline-block;padding:.05em .55em;border:1px solid var(--rh-line);border-radius:999px;background:var(--rh-soft);font-size:.9em}
.rh-bar{display:inline-block;vertical-align:middle;width:7em;height:.5em;margin-right:.55em;border-radius:999px;background:var(--rh-soft);border:1px solid var(--rh-line);overflow:hidden}
.rh-bar>.f{display:block;height:100%;background:var(--rh-acc)}
.rh-bar.low>.f{background:#e0a030} .rh-bar.crit>.f{background:#e05050}
.rh-q{display:flex;flex-wrap:wrap;align-items:baseline;gap:.15em .5em;padding:.1em 0}
.rh-q+.rh-q{border-top:1px dashed var(--rh-line)}
.rh-q .n{font-weight:600}
.rh-code{font-family:var(--lumiverse-font-mono, ui-monospace, monospace);font-size:.78em;color:var(--rh-mute)}
.rh-st{font-size:.8em;padding:0 .5em;border-radius:999px;border:1px solid var(--rh-line)}
.rh-st.on{border-color:var(--rh-acc);color:var(--rh-acc)} .rh-st.done{opacity:.7} .rh-st.bad{border-color:#e05050;color:#e05050}
.rh-mods{display:flex;flex-direction:column;gap:.35em;padding:0 .85em .65em}
.rh-mod{display:block;padding:.35em .6em;border-left:3px solid var(--rh-acc);border-radius:6px;background:var(--rh-soft);font-size:.92em}
.rh-mod>.mt{font-size:.78em;font-weight:700;letter-spacing:.06em;text-transform:uppercase;margin-right:.45em;color:var(--rh-acc)}
.rh-blk{display:block;margin:0 .85em .65em;padding:.45em .65em;border:1px dashed var(--rh-line);border-radius:8px}
.rh-blk>.h{display:block;margin:0 0 .3em;font-size:.75em;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--rh-acc)}
.rh-blk>.r{display:block;font-size:.92em}
.rh-blk .rh-k{display:inline;padding:0;margin-right:.4em}
.rh-legend{display:block;padding:0 .85em .5em;font-size:.72em;color:var(--rh-mute)}
.rh-legend>.dot{color:var(--rh-acc)}
details.rh-raw{display:block;border-top:1px solid var(--rh-line)}
details.rh-raw>summary{cursor:pointer;list-style:none;padding:.35em .85em;font-size:.75em;color:var(--rh-mute)}
details.rh-raw>summary::-webkit-details-marker{display:none}
details.rh-raw>summary::before{content:"\\25B8  "} details.rh-raw[open]>summary::before{content:"\\25BE  "}
details.rh-raw pre{margin:0;padding:.5em .85em .7em;white-space:pre-wrap;font-family:var(--lumiverse-font-mono, ui-monospace, monospace);font-size:.8em;color:var(--rh-fg);background:transparent;border:0}
.rh{border-radius:var(--rh-rad,10px);box-shadow:0 8px 22px -16px rgba(0,0,0,.7)}
.rh-chip,.rh-st,.rh-bar{border-radius:var(--rh-pill,999px)}
.rh-bar{height:.6em}
.rh-bar>.f{border-radius:inherit}
.rh-mod{border-radius:calc(var(--rh-rad,10px) * .6)}
.rh-blk{border-radius:calc(var(--rh-rad,10px) * .8)}
.rh-pills{display:flex;flex-wrap:wrap;gap:.4em;padding:.6em .85em .65em}
.rh-pill{display:inline-flex;align-items:baseline;gap:.5em;max-width:100%;padding:.14em .75em;border:1px solid var(--rh-line);border-radius:var(--rh-pill,999px);background:var(--rh-soft)}
.rh-pill .k{flex:0 0 auto;font-size:.72em;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--rh-mute)}
.rh-pill .pv{min-width:0;font-weight:600}
.rh-pill.rh-c>.k::after,.rh-pill.rh-c>summary>.k::after{content:" •";color:var(--rh-acc)}
details.rh-pill{display:block;padding:0}
details.rh-pill>summary{display:inline-flex;align-items:baseline;gap:.5em;padding:.14em .75em;cursor:pointer;list-style:none}
details.rh-pill>summary::-webkit-details-marker{display:none}
details.rh-pill>summary::after{content:"+";font-weight:700;color:var(--rh-acc)}
details.rh-pill[open]>summary::after{content:"–"}
details.rh-pill[open]{flex:1 1 100%;border-radius:calc(var(--rh-rad,10px) * .7)}
details.rh-pill[open]>summary .pv{display:none}
details.rh-pill>.full{display:block;padding:.05em .8em .55em}
.rh.rh-easy{letter-spacing:.03em;word-spacing:.1em;line-height:1.75;font-size:1em}
.rh.rh-easy .rh-k{font-size:.82em;letter-spacing:.07em}
`.replace(/\n\s*/g, '');

/** Card theme variables for a world, as an inline style. */
function hudCardVars(world, cfg) {
    const want = cfg.hudTheme === 'world' ? world : cfg.hudTheme;
    const key = want && Object.prototype.hasOwnProperty.call(HUD_CARD_THEMES, want) ? want : 'app';
    const t = HUD_CARD_THEMES[key];
    const sh = HUD_CARD_SHAPES[key] || ['10px', '999px'];
    return `--rh-bg:${t.bg};--rh-fg:${t.fg};--rh-mute:${t.mute};--rh-band:${t.band};--rh-band-fg:${t.bandFg};--rh-acc:${t.acc};--rh-line:${t.line};--rh-soft:${t.soft};--rh-rad:${sh[0]};--rh-pill:${sh[1]};font-family:${t.font}`;
}

const HUD_VALUE_BAR_RE = /^(\d[\d,.]*)\s*\/\s*(\d[\d,.]*)(\s.*)?$/;
const HUD_LIST_LABEL_RE = /equip|item|inventor|gear|belonging|skill|abilit|spell|trait|title|talent|blessing|condition|status|effect|part(y|ies)|member|compan|contact|language|tag|perk|feat/i;

/** A row of chips, one per item. */
function hudChipsHtml(items) {
    return `<span class="rh-chips">${items.map(x => `<span class="rh-chip">${escapeHtml(x)}</span>`).join('')}</span>`;
}

/** One value: a bar for "84/100", chips for a list, else the text. */
function hudCardValue(label, value) {
    const v = String(value || '').trim();
    if (!v) return '';
    const bm = v.match(HUD_VALUE_BAR_RE);
    if (bm && !/^(year|month|day|week|arc|floor|seat|standings?|chapter|part|volume|loop)\b/i.test(label || '') && !/\b(date|birthday|bday|birth|dob|time|clock|deadline|due|anniversary)\b/i.test(label || '')) {
        const a = Number(bm[1].replace(/,/g, '')), b = Number(bm[2].replace(/,/g, ''));
        if (b > 0 && a >= 0 && a <= b * 1.5) {
            const pct = Math.max(0, Math.min(100, Math.round(a / b * 100)));
            return `<span class="rh-bar${pct <= 15 ? ' crit' : pct <= 40 ? ' low' : ''}" aria-hidden="true"><span class="f" style="width:${pct}%"></span></span>${escapeHtml(v)}`;
        }
    }
    const dot = v.split(/\s+·\s+/);
    if (dot.length >= 3) return hudChipsHtml(dot);
    // a list of short items under a list-like label ("Equipment: Student phone, School uniform")
    if (HUD_LIST_LABEL_RE.test(label || '') && /,\s/.test(v) && !/\d,\d/.test(v)) {
        const parts = v.split(/,\s+/);
        if (parts.length >= 2 && parts.length <= 14 && parts.every(p => p.length <= 48 && !/[.;!?]$/.test(p))) {
            return hudChipsHtml(parts);
        }
    }
    return escapeHtml(v);
}

/** One quest of the Quests line: "Name #1234 — state" as a name, its code and a state pill. */
function hudQuestHtml(q) {
    const m = q.match(/^(.*\S)\s+[—–-]\s+(.+)$/);
    const name = m ? m[1].trim() : q, state = m ? m[2].trim() : '';
    const bc = name.match(/\s*(#\d{4,})\b/);
    const bare = bc ? name.replace(bc[0], '').trim() : name;
    return `<span class="rh-q"><span class="n">${escapeHtml(bare)}</span>${bc ? `<span class="rh-code">${escapeHtml(bc[1])}</span>` : ''}${state ? `<span class="rh-st ${hudQuestState(state)}">${escapeHtml(state)}</span>` : ''}</span>`;
}

function hudQuestState(s) {
    const t = String(s || '').toLowerCase();
    if (/fail|lost|expired|abandon/.test(t)) return 'bad';
    if (/complete|done|resolved|cleared|success/.test(t)) return 'done';
    return t ? 'on' : '';
}

/** "08:10 (Before Homeroom)" was read as label "08": a label ending in a digit before a value starting with two is a time. */
function hudFieldsFixed(fields) {
    return (fields || []).map(f => (f.label && /\d$/.test(f.label) && /^\d{2}\b/.test(f.value)) ? { label: null, value: `${f.label}:${f.value}` } : f);
}

/** Which clock face a world wears (the panel picks the same way): digital for the school and the Foundation, an astrolabe for fantasy. */
const DIAL_FACE_OF_WORLD = { cote: 'wall', scp: 'digital', rezero: 'crystal', mushoku: 'sundial', skyrim: 'rune', darksouls: 'bonfire', overlord: 'game', potter: 'astrolabe', undertale: 'pixel', tensura: 'slime' };   // no two worlds share a clock
function dialFaceFor(world) {
    const f = settings.uiDialFace;
    if (['analog', 'wall', 'digital', 'astrolabe', 'crystal', 'sundial', 'game', 'rune', 'bonfire', 'pixel', 'slime'].includes(f)) return f;
    return DIAL_FACE_OF_WORLD[world || ''] || 'analog';
}
// the time crystal's light through the day (the panel uses the same colours)
const RH_CRYSTAL = [[300, '#5b4be0'], [420, '#e86f9e'], [660, '#f2c14e'], [900, '#8fd0ff'], [1080, '#f0943f'], [1170, '#b8385f'], [1260, '#5d3fc9'], [1440, '#5b4be0']];

/**
 * 2.3: the HUD's fields as a row of pills. A short value sits in its pill; a long one shows its first words and opens
 * on a click (a <details>, so it needs no script and no ids).
 */
function hudPillsHtml(cells) {
    const PILL_SHORT = 28, PILL_HEAD = 26;       // a value up to PILL_SHORT characters sits in its pill; a longer one shows its first PILL_HEAD
    const un = (v) => String(v).replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    return `<div class="rh-pills">${cells.map(({ c, k, v }) => {
        const plain = un(v);
        const kk = k ? `<span class="k">${k}</span>` : '';
        if (plain.length <= PILL_SHORT && !/class="rh-(q|bar)\b/.test(v)) return `<span class="rh-pill${c}">${kk}<span class="pv">${v}</span></span>`;
        const head = plain.slice(0, PILL_HEAD).replace(/\s+\S*$/, '') || plain.slice(0, PILL_HEAD);
        return `<details class="rh-pill${c}"><summary>${kk}<span class="pv">${escapeHtml(head)}…</span></summary><span class="full">${v}</span></details>`;
    }).join('')}</div>`;
}

/** The small day dial before the time in the card's band: noon at the top, the lit half is the day (plain CSS, so it survives any sanitiser). */
function hudDialHtml(hud, world) {
    try {
        const ck = settings.uiDial !== false ? hmsClock(hud) : null;
        if (!ck) return '';
        const mo = ((ck.minutes % 1440) + 1440) % 1440;
        const face = dialFaceFor(world);
        const lbl = `role="img" aria-label="Time of day"`;
        const daylight = mo >= 360 && mo < 1080;
        if (face === 'digital') return `<span class="rh-dial dg" ${lbl}><i style="width:${Math.round(mo / 14.4)}%"></i></span>`;
        if (face === 'wall') return `<span class="rh-dial wl" ${lbl}><i style="transform:rotate(${Math.round(((Math.floor(mo / 60) % 12) + (mo % 60) / 60) * 30)}deg)"></i><i class="m" style="transform:rotate(${(mo % 60) * 6}deg)"></i><b></b></span>`;
        if (face === 'crystal') return `<span class="rh-dial cr" ${lbl} style="--rhc:${(RH_CRYSTAL.find(([t]) => mo < t) || RH_CRYSTAL[0])[1]}"></span>`;
        if (face === 'game') return `<span class="rh-dial gm" ${lbl} style="--rhp:${Math.round(mo / 14.4)}%"><b></b></span>`;
        if (face === 'rune') return `<span class="rh-dial rn${daylight ? '' : ' nt'}" ${lbl}><i style="transform:rotate(${Math.round(mo / 4)}deg)"></i><b></b></span>`;
        if (face === 'bonfire') return `<span class="rh-dial bf${daylight ? '' : ' nt'}" ${lbl} style="--rhp:${Math.round(mo / 14.4)}%"></span>`;
        if (face === 'pixel') return `<span class="rh-dial px" ${lbl} style="--rhp:${Math.max(8, Math.min(92, Math.round(mo / 14.4)))}%"><b></b></span>`;
        if (face === 'slime') return `<span class="rh-dial sl${daylight ? '' : ' nt'}" ${lbl} style="--rhp:${Math.round(mo / 14.4)}%"><b></b></span>`;
        if (face === 'sundial') return daylight ? `<span class="rh-dial sd" ${lbl}><i style="transform:rotate(${Math.round(270 + (mo - 360) / 4)}deg)"></i></span>` : `<span class="rh-dial sd nt" ${lbl}></span>`;
        return `<span class="rh-dial${face === 'astrolabe' ? ' as' : ''}" ${lbl}><i style="transform:rotate(${Math.round(mo / 4)}deg)"></i><b></b></span>`;
    } catch { return ''; }
}

/** The card itself, from a parsed HUD. Returns an HTML island (its own <style>), or null. */
function hudCardHtml(hud, rawHud, cfg = chatDisplayCfg()) {
    if (!hud || !Array.isArray(hud.lines) || !hud.lines.length) return null;
    const hc = hmsCfg();
    const world = hudWorld(hud);
    const lines = hud.lines.filter(l => l.block !== 'fence');
    const free = lines.filter(l => !l.block);
    const locIdx = free.findIndex(l => l.kind === 'location');
    let top = locIdx > 0 ? free.slice(0, Math.min(locIdx, 2)) : [];
    if (!top.length && free[0] && free[0].kind === 'field' && /\b\d{1,2}:\d{2}\b/.test(free[0].text)) top = [free[0]];
    // The place first, then a bare date and time line ("December 26 | 02:14 (Late Night)"): that line is the band
    if (!top.length && locIdx === 0 && free[1] && free[1].kind === 'field' && /\b\d{1,2}:\d{2}\b/.test(free[1].text)
        && Array.isArray(free[1].fields) && free[1].fields.length && free[1].fields.every(f => !f.label)) top = [free[1]];
    const qLabels = new Set(hmsList(hc.quests && hc.quests.labels ? hc.quests.labels : 'Quests, Quest, Objectives, Objective, Missions, Mission').map(x => x.toLowerCase()));
    const carrier = (l) => { try { return hmsIsCarrier(l.key, hc); } catch { return false; } };
    const label = (s) => escapeHtml(String(s || '').replace(/^[^\p{L}\p{N}\[]+/u, '').trim());
    const cells = [];                                             // the same rows, kept apart for the pill style
    const row = (c, k, v) => { cells.push({ c, k, v }); return `<div class="rh-row${c}"><span class="rh-k">${k}</span><span class="rh-v">${v}</span></div>`; };

    let html = `<div class="rh not-island-prose${settings.uiEasyRead === true ? ' rh-easy' : ''}" style="${hudCardVars(world, cfg)}" role="group" aria-label="World state">`;
    // band: the date and time, written as the HUD writes them
    const bandBits = [];
    for (const l of top) for (const part of l.text.trim().split(/\s+\|\s+/)) {
        if (bandBits.length) bandBits.push('<span class="d">|</span>');
        bandBits.push(`<span class="${bandBits.length ? '' : 't'}">${escapeHtml(part)}</span>`);
    }
    const dial = bandBits.length ? hudDialHtml(hud, world) : '';
    html += `<div class="rh-band">${dial}${bandBits.join('')}<span class="tag">${escapeHtml(world ? WORLD_LABEL[world] || 'World state' : 'World state')}</span></div>`;
    // the location path
    const loc = free.find(l => l.kind === 'location');
    if (loc && loc.segments && loc.segments.length) {
        const segs = loc.segments.map((s, i) => `<span class="s${i === loc.segments.length - 1 ? ' here' : ''}">${escapeHtml(s)}</span>`);
        html += `<div class="rh-path" title="Location (keeps its lorebook entries loading)"><span aria-hidden="true">📍</span>${segs.join('<span class="gt" aria-hidden="true">›</span>')}</div>`;
    }
    // the fields
    const rows = [], mods = [];
    for (const l of free) {
        if (top.includes(l) || l === loc) continue;
        const c = carrier(l) ? ' rh-c' : '';
        if (l.kind === 'module') {
            mods.push(`<span class="rh-mod${c}">${l.value ? `<span class="mt">${escapeHtml(l.tag)}</span>${escapeHtml(l.value)}` : `<span class="mt">${escapeHtml(l.tag)}</span>`}</span>`);
            continue;
        }
        const fields = hudFieldsFixed(l.fields);
        const f0 = fields[0];
        if (f0 && f0.label && qLabels.has(f0.label.toLowerCase())) {
            const body = l.text.slice(l.text.indexOf(':') + 1).trim();
            const qs = body.split(/\s*;\s*|\s+\|\s+|\s+·\s+/).map(q => q.trim()).filter(Boolean).map(hudQuestHtml);
            rows.push(row(c, label(f0.label), qs.join('')));
            continue;
        }
        if (!f0 || !f0.label) {
            // "Standings 4/1 — DRAGON 1000 (A) · CROWN 1000 (B)": a label before a dash, then the value
            const m = l.text.trim().match(/^(.{2,40}?)\s+[—–]\s+(.+)$/);
            if (m) { rows.push(row(c, label(m[1]), hudCardValue(m[1], m[2]))); continue; }
            const wide = hudCardValue('', l.text.trim());
            cells.push({ c, k: '', v: wide });
            rows.push(`<div class="rh-row${c}"><span class="rh-v rh-wide">${wide}</span></div>`);
            continue;
        }
        // "Race: Human | Origin: Outworlder": one row per labelled part; an unlabelled part joins the one before
        const parts = [];
        for (const f of fields) {
            if (f.label || !parts.length) parts.push({ label: f.label, values: [f.value] });
            else parts[parts.length - 1].values.push(f.value);
        }
        parts.forEach((p, i) => {
            const val = p.values.length > 1 ? p.values.map(x => escapeHtml(x)).join(' <span style="opacity:.5">|</span> ') : hudCardValue(p.label, p.values[0]);
            rows.push(row(i === 0 ? c : '', label(p.label || ''), val));
        });
    }
    if (rows.length) html += cfg.hudStyle === 'pills' ? hudPillsHtml(cells) : `<div class="rh-grid">${rows.join('')}</div>`;
    if (mods.length) html += `<div class="rh-mods">${mods.join('')}</div>`;
    // inline blocks (Godmother, School Database, a D&D sheet): each its own panel
    const blocks = new Map();
    for (const l of lines) if (l.block) { if (!blocks.has(l.block)) blocks.set(l.block, []); blocks.get(l.block).push(l); }
    for (const [title, ls] of blocks) {
        const body = ls.filter(l => l.text.trim() !== `[${title}]`).map(l => {
            const fm = l.text.trim().match(/^([^:]{1,40}?):\s*(.*)$/);
            return fm && !/\d$/.test(fm[1]) ? `<span class="r"><span class="rh-k">${escapeHtml(fm[1])}</span>${hudCardValue(fm[1], fm[2])}</span>` : `<span class="r">${escapeHtml(l.text.trim())}</span>`;
        });
        html += `<span class="rh-blk"><span class="h">${escapeHtml(title)}</span>${body.join('')}</span>`;
    }
    if (rows.some(r => r.startsWith('<div class="rh-row rh-c"')) || mods.some(m => m.includes(' rh-c'))) html += '<span class="rh-legend"><span class="dot">•</span> keeps its lorebook entry loading</span>';
    html += `<details class="rh-raw"${cfg.hudRawOpen ? ' open' : ''}><summary>Show the HUD as text</summary><pre>${escapeHtml(rawHud)}</pre></details>`;
    html += '</div>';
    return `<style>${HUD_CARD_CSS}</style>${html}`;
}

/** Replaces the plain-text HUD in a displayed reply with the card. Leaves anything it cannot read alone. */
function renderHudCard(text, cfg = chatDisplayCfg()) {
    if (!cfg.hudCard || !text || !HUD_HEAD_RE.test(text)) return text;
    const f = findHud(text);
    if (!f || f.fromHtml || !f.sepFound) return text;             // still streaming, or a HUD written as HTML
    const hud = parseHud(text);
    if (!hud) return text;
    let end = text.indexOf('\n', f.bodyEnd);
    end = end === -1 ? text.length : end + 1;                   // through the *** line
    const raw = text.slice(f.headStart, end).replace(/\s+$/, '');
    const card = hudCardHtml(hud, raw, cfg);
    if (!card) return text;
    let before = text.slice(0, f.headStart).replace(/\s+$/, '');
    let after = text.slice(end).replace(/^\s+/, '');
    // A HUD the model wrapped in a code fence: the card replaces the fence too (inside it, the card would show as code).
    if (/(?:^|\n)[ \t]*```[\w-]*$/.test(before) && (before.match(/^[ \t]*```/gm) || []).length % 2 === 1 && /^```[ \t]*(?:\n|$)/.test(after)) {
        before = before.replace(/[ \t]*```[\w-]*$/, '').replace(/\s+$/, '');
        after = after.replace(/^```[ \t]*(?:\r?\n)?/, '').replace(/^\s+/, '');
    }
    return `${before ? before + '\n\n' : ''}${card}\n\n${after}`;
}

// ── Dialogue: [D:Speaker:mood]"…"[/D] ──

const DIALOGUE_PALETTE_DEFAULT = [
    'joy: 😊 😄 😁 😃 😆 ☀️ 🌻',
    'warmth: 🙂 ☺️ 🤗 💛 🫶 🌼',
    'love: 😍 🥰 💕 💖 💗 💞 😻',
    'amusement: 😂 🤣 😹 😸 🙊 😺',
    'playful: 😜 😛 🤪 😝 🎈 🐒',
    'excitement: 🤩 🥳 🎉 ✨ 🎊 💫',
    'pride: 😎 🦚 🏆 👑 🌟 💯',
    'relief: 😮‍💨 😌 🍃 🌤️ 💆 🛁',
    'hope: 🌱 🤞 🌅 🕊️ 🌈 🌠',
    'gratitude: 🙏 💐 🤲 💝 🌷 🫂',
    'awe: 😮 🌌 🗻 🎆 👁️‍🗨️ 🌄',
    'sadness: 😔 😞 😢 🥺 🌧️ 😿',
    'grief: 😭 💔 🥀 🖤 🕯️ ⚰️',
    'hurt: 😣 😥 😓 🥲 💧 😖',
    'loneliness: 🫥 🍂 🪹 🌫️ 🚪 🕳️',
    'longing: 🥹 🌙 💭 🕰️ 📜 🌊',
    'guilt: 😬 😶 🙇 ⛓️ 🪨',
    'anger: 😠 😡 💢 🤬 👊 🌋',
    'annoyance: 😤 😒 🙄 😾 🤦 🙍',
    'contempt: 😑 🫤 💁 🗑️ 🤌 🙅',
    'jealousy: 💚 🐍 🍋 🧪 🌵 🗯️',
    'fear: 😨 😰 😱 🙀 👻 🫨',
    'anxiety: 😟 😧 😦 💦 🌀 🤐',
    'shock: 😳 😲 🤯 🫢 ⚡ ‼️',
    'surprise: 😯 🤭 ❗ 🎁 🪄 💥',
    'confusion: 😕 🤔 😵‍💫 ❓ 🤷 🧩',
    'curiosity: 🧐 🔍 🤓 📖 🗝️ 🔭',
    'suspicion: 🤨 🕵️ 🧿 ⁉️ 👁️ 🗡️',
    'flirting: 😏 😉 🫦 💋 🌹 😚',
    'smugness: 😼 💅 🎩 🍷 🪞 🤴',
    'sarcasm: 🙃 🤡 📢 🃏 🫧 🧂',
    'shyness: 🙈 👉👈 😶‍🌫️ 🌸 🐇 🐣',
    'embarrassment: 😅 🫣 🤦‍♀️ 🥴 🍅 🫠',
    'exhaustion: 😩 😫 😪 🥱 😴 💤',
    'pain: 🤕 🩸 🦴 💉 🩼 😵',
    'disgust: 🤢 🤮 😷 👎 🪳 🦨',
    'calm: 😐 🧘 🍵 ☕ 🪷 🌿',
    'determination: 🔥 ✊ 🎯 🦾 🏹 ⚔️',
    'scheming: 😈 🤫 🦊 ♟️ 🕸️ 🎭',
    'menace: 👿 💀 🔪 🕷️ ☠️ 🦂',
    'coldness: 🥶 🧊 ❄️ 🗿 🌑 🌨️',
    'neutral: 💬 🗨️ 🔹 🔸 ▫️ ◽'
].join('\n');

// Words a model may use instead of the family names.
const DIALOGUE_MOOD_WORDS = {
    joy: 'happy glad cheerful delighted joyful bright elated pleased beaming',
    warmth: 'kind gentle fond tender warm friendly caring soft affectionate reassuring',
    love: 'loving adoring romantic smitten lovestruck devoted',
    amusement: 'amused laughing laughter funny giggling chuckling',
    playful: 'teasing cheeky mischief mischievous silly joking',
    excitement: 'excited eager thrilled enthusiastic giddy hyped',
    pride: 'proud confident triumphant satisfied',
    relief: 'relieved',
    hope: 'hopeful optimistic',
    gratitude: 'grateful thankful',
    awe: 'awed amazed wonder wondering impressed reverent',
    sadness: 'sad unhappy down melancholy sorrowful gloomy dejected tearful crying',
    grief: 'grieving mourning devastated heartbroken despair despairing',
    hurt: 'wounded betrayed stung hurtful',
    loneliness: 'lonely alone isolated',
    longing: 'wistful yearning nostalgic homesick pining',
    guilt: 'guilty ashamed shame regretful remorseful apologetic sorry',
    anger: 'angry furious enraged rage livid mad hostile wrathful',
    annoyance: 'annoyed irritated exasperated frustrated impatient grumpy irked',
    contempt: 'contemptuous disdain disdainful scornful dismissive condescending',
    jealousy: 'jealous envious possessive',
    fear: 'afraid scared frightened terrified panicked panic horrified dread',
    anxiety: 'anxious nervous worried uneasy tense apprehensive concerned stressed',
    shock: 'shocked stunned aghast floored',
    surprise: 'surprised startled',
    confusion: 'confused puzzled perplexed bewildered lost baffled',
    curiosity: 'curious interested intrigued inquisitive',
    suspicion: 'suspicious wary distrustful skeptical sceptical guarded doubtful',
    flirting: 'flirty flirtatious seductive coy sultry',
    smugness: 'smug cocky arrogant superior haughty',
    sarcasm: 'sarcastic wry dry deadpan ironic mocking',
    shyness: 'shy timid bashful meek quiet',
    embarrassment: 'embarrassed flustered awkward sheepish',
    exhaustion: 'tired exhausted weary sleepy drained fatigued',
    pain: 'pained agony agonized injured',
    disgust: 'disgusted revolted repulsed nauseated',
    calm: 'composed serene stoic steady collected placid even',
    determination: 'determined resolute resolved focused serious firm stern',
    scheming: 'sly cunning calculating plotting devious',
    menace: 'menacing threatening murderous cruel sinister dangerous',
    coldness: 'cold icy aloof detached indifferent distant frosty',
    neutral: 'plain flat matter-of-fact normal'
};

let dlgPaletteCache = { src: null, map: null, words: null };
/** The emoji families: the player's own list (Settings → Chat and panel extras) over the built-in one. */
function dialoguePalette(cfg = chatDisplayCfg()) {
    const src = cfg.palette && cfg.palette.trim() ? cfg.palette : DIALOGUE_PALETTE_DEFAULT;
    if (dlgPaletteCache.src === src) return dlgPaletteCache;
    const map = new Map();
    for (const line of src.split('\n')) {
        const m = line.match(/^\s*([\p{L}][\p{L}\s-]{0,30}?)\s*:\s*(.+)$/u);
        if (!m) continue;
        const list = m[2].split(/\s+/).map(x => x.trim()).filter(x => x && !/^[\p{L}\p{N}]+$/u.test(x));
        if (list.length) map.set(m[1].trim().toLowerCase(), list);
    }
    if (!map.size) return dialoguePalette({ ...cfg, palette: '' });
    if (!map.has('neutral')) map.set('neutral', ['💬']);
    const words = new Map();
    for (const [fam, w] of Object.entries(DIALOGUE_MOOD_WORDS)) for (const x of w.split(/\s+/)) if (x) words.set(x, fam);
    dlgPaletteCache = { src, map, words };
    return dlgPaletteCache;
}

/** A mood word as one of the palette's families. */
function dialogueFamily(mood, pal = dialoguePalette()) {
    const w = String(mood || '').toLowerCase().normalize('NFKC').replace(/[^\p{L}\s-]/gu, ' ').trim();
    if (!w) return 'neutral';
    const first = w.split(/[\s,/-]+/)[0];
    for (const k of [w, first]) {
        if (pal.map.has(k)) return k;
        const f = pal.words.get(k);
        if (f && pal.map.has(f)) return f;
    }
    // "worriedly", "angrily": a known word at the start
    for (const [k, f] of pal.words) if (first.length > 4 && first.startsWith(k.slice(0, Math.max(4, k.length - 2))) && pal.map.has(f)) return f;
    for (const k of pal.map.keys()) if (first.length > 3 && first.startsWith(k.slice(0, 4))) return k;
    return pal.map.has('neutral') ? 'neutral' : pal.map.keys().next().value;
}

function hashStr(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

// Speaker colours: distinct hues, drawn toward the chat's own text colour so they read on light and dark themes.
const DIALOGUE_COLOURS = ['#e06c75', '#61afef', '#98c379', '#e5a33b', '#c678dd', '#3fb6c2', '#d19a66', '#ff79c6', '#7aa2f7', '#4fc08d', '#bd93f9', '#f7768e', '#2ac3de', '#ff9e64', '#b48ead', '#8fbc5a', '#e8a0bf', '#5fb3b3', '#d4a017', '#9d7cd8'];
function dialogueColourCss(hex, base = 'var(--lumiverse-text, #d8d8d8)') { return `color:color-mix(in oklab, ${hex} 68%, ${base})`; }

/** The colour this chat gives a speaker: kept once given, never shared while a free one is left. */
function speakerColour(st, name) {
    const key = lockKey(String(name || '').replace(/\s+/g, ' '));
    if (!key) return null;
    if (!isPlainObject(st.dialogue)) st.dialogue = {};
    if (!isPlainObject(st.dialogue.colours)) st.dialogue.colours = {};
    const map = st.dialogue.colours;
    if (map[key]) return { hex: map[key], fresh: false };
    const used = new Set(Object.values(map));
    let i = hashStr(key) % DIALOGUE_COLOURS.length;
    for (let n = 0; n < DIALOGUE_COLOURS.length && used.has(DIALOGUE_COLOURS[i]); n++) i = (i + 1) % DIALOGUE_COLOURS.length;
    map[key] = DIALOGUE_COLOURS[i];
    return { hex: map[key], fresh: true };
}

const DIALOGUE_ANY_RE = /\[D:[^\]\n]{0,100}\]|\[\/D\]/gi;

// FrankenSIM's tone tags, as type: the colour stays the speaker's own
const DIALOGUE_TONES = { whisper: 'font-style:italic;font-size:.92em;opacity:.88;', steady: 'font-weight:500;', tremble: 'font-style:italic;letter-spacing:.06em;', bite: 'font-weight:700;letter-spacing:.01em;' };
/** Draws the markers: colour, emoji and name as set; with everything off, just takes them out. */
async function renderDialogue(text, chatId, msgId, cfg = chatDisplayCfg()) {
    if (!text) return text;
    if (!/\[D:/i.test(text)) return /\[\/D\]/i.test(text) ? text.replace(DIALOGUE_ANY_RE, '') : text;
    const pal = dialoguePalette(cfg);
    const st = (cfg.colours && chatId) ? await getChatState(chatId) : null;
    let freshColour = false;
    const famCount = new Map();
    const seed = hashStr(msgId || '');
    // never inside a fenced code block or the HUD card
    // A closed marker may run over paragraphs; an unclosed one (still streaming) ends at the paragraph.
    const out = text.replace(/(```[\s\S]*?```|<style>[\s\S]*?<\/style><div class="rh[\s\S]*?<\/details><\/div>)|\[D:\s*([^\]\n:]{1,60}?)\s*(?::\s*([^\]\n]{0,30}?)\s*)?\](?:((?:(?!\[D:)[\s\S]){0,12000}?)\[\/D\]|([\s\S]*?)(?=\[D:|\[\/D\]|\n\s*\n|$))|\[\/D\]/gi, (all, skip, who, mood, closed, open) => {
        if (skip) return skip;
        if (who === undefined) return '';                                   // a stray [/D]
        const name = String(who || '').trim();
        const words = String(closed !== undefined ? closed : open || '');
        if (!cfg.colours && !cfg.emoji && !cfg.names) return words;
        // "afraid:tremble", "tremble": the tone (FrankenSIM) apart from the mood
        let tone = null;
        if (mood) {
            const bits = String(mood).split(':').map(x => x.trim()).filter(Boolean);
            const ti = bits.findIndex(x => DIALOGUE_TONES[x.toLowerCase()]);
            if (ti >= 0) { tone = bits[ti].toLowerCase(); bits.splice(ti, 1); }
            mood = bits.join(' ') || undefined;
        }
        let prefix = '';
        if (cfg.emoji) {
            const fam = dialogueFamily(mood, pal);
            const list = pal.map.get(fam) || ['💬'];
            const n = famCount.get(fam) || 0;
            famCount.set(fam, n + 1);
            const emo = list[(seed + hashStr(fam) + n) % list.length];
            prefix += `<span title="${escapeHtml(mood || fam)}">${emo}</span> `;
        }
        if (cfg.names && name) prefix += `<b style="font-size:.85em;letter-spacing:.02em">${escapeHtml(name)}:</b> `;
        let style = '';
        if (cfg.colours && st && name) { const c = speakerColour(st, name); if (c) { style = dialogueColourCss(c.hex); freshColour = freshColour || c.fresh; } }
        if (tone && cfg.tones) style += DIALOGUE_TONES[tone];
        // A span must not cross a paragraph break; colour each paragraph of a long speech on its own.
        const paras = words.split(/(\n\s*\n)/);
        return paras.map((p, i) => {
            if (i % 2 === 1 || !p.trim()) return p;
            const pre = i === 0 ? prefix : '';
            return style ? `<span style="${style}">${pre}${p}</span>` : `${pre}${p}`;
        }).join('');
    });
    if (freshColour && chatId) { try { await saveChatState(chatId, st); } catch { /* colours are re-derived next time */ } }
    return out;
}

/** What the model is asked to do when markers are on. */
function dialogueMarkPrompt(userName, cfg = chatDisplayCfg()) {
    if (!dialogueMarksOn(cfg)) return '';
    const fams = [...dialoguePalette(cfg).map.keys()].join(', ');
    const u = userName || '{{user}}';
    // FrankenSIM's tone tags: how a line is said, drawn as type (never a colour of its own)
    const tones = cfg.tones ? (cfg.emoji
        ? ` When a line is said a marked way, add its tone after the mood: :whisper (quiet, intimate, secret), :steady (calm, deliberate), :tremble (shaken, fragile) or :bite (sharp, commanding, sarcastic), as in [D:Rem:afraid:tremble]; an ordinary line has none.`
        : ` When a line is said a marked way, add its tone after the speaker: :whisper (quiet, intimate, secret), :steady (calm, deliberate), :tremble (shaken, fragile) or :bite (sharp, commanding, sarcastic), as in [D:Rem:tremble]; an ordinary line has none.`) : '';
    return cfg.emoji
        ? `Dialogue markers (the player's display draws them; they are never shown as text): write every line of spoken dialogue below the wall as [D:Speaker:mood]"the spoken words"[/D]. Speaker is the name the story uses for them (or a short tag like Guard if unnamed; ${u} when ${u} speaks). Mood is one word for the feeling the speaker shows, not what they hide, from: ${fams}.${tones} Only the spoken words go inside, narration and dialogue tags stay outside, and never inside the HUD. No emoji of your own before dialogue.`
        : `Dialogue markers (the player's display draws them; they are never shown as text): write every line of spoken dialogue below the wall as [D:Speaker]"the spoken words"[/D]. Speaker is the name the story uses for them (or a short tag like Guard if unnamed; ${u} when ${u} speaks).${tones} Only the spoken words go inside, narration and dialogue tags stay outside, and never inside the HUD.`;
}

/** The model's own emoji. Any emoji, as many as the line wants; the habit is one before each spoken line. */
function emojiFreePrompt(marks = false) {
    if (!settings.enabled || !chatDisplayCfg().emojiFree) return '';
    return `Emoji: put an emoji before each line of spoken dialogue${marks ? ', in front of its [D:…] marker' : ''}, for the mood the speaker shows (😊 😐 😒 🤔 😳 😠 😈 😢 🥰 or any other). Any emoji fits, a line may carry more than one, and you may use them anywhere in the prose where they add feeling; the same one may come back as often as it is true. Never inside the HUD.`;
}

// ───────────────────────────── Written things ─────────────────────────────
// A letter, a note, a page of a book, a phone text, a sign or a document that the story lets the player read, drawn as the
// thing itself where it stands in the prose. The model writes it as a block on its own lines:
//   [LETTER: from Roswaal | to Subaru]
//   the words
//   [/LETTER]
// Only a closed block is drawn; one still being written, or never closed, stays as the plain text it is.
const PAPER_KINDS = { LETTER: 'letter', SCROLL: 'letter', MAIL: 'letter', NOTE: 'note', MEMO: 'note', BOOK: 'book', PAGE: 'book', JOURNAL: 'book', DIARY: 'book',
    TEXT: 'text', MESSAGE: 'text', SMS: 'text', CHAT: 'text', SIGN: 'sign', NOTICE: 'sign', POSTER: 'sign', PLAQUE: 'sign', DOCUMENT: 'doc', REPORT: 'doc', FILE: 'doc', EMAIL: 'doc', FORM: 'doc',
    EXAM: 'exam', TEST: 'exam', QUIZ: 'exam', GRADES: 'exam', CONTRACT: 'contract', PACT: 'contract', OATH: 'contract', AGREEMENT: 'contract', COVENANT: 'contract', TREATY: 'contract', VOW: 'contract' };
const PAPER_NAMES = { letter: 'Letter', note: 'Note', book: 'Book', text: 'Messages', sign: 'Sign', doc: 'Document', exam: 'Exam paper', contract: 'Contract' };
// A writer's own seal: the wax colour and the emblem from the words ("violet wax, a jester's mask"). The emblem is drawn
// as a silhouette pressed into the wax; with no emblem the sender's initial is.
const SEAL_WAX = [[/\b(black|obsidian|onyx|ebony|jet)\b/, '#2a2526'], [/\b(violet|purple|lilac|lavender|amethyst|plum)\b/, '#5b2a86'], [/\b(blue|azure|sapphire|navy|cobalt)\b/, '#1f4f9a'],
    [/\b(green|emerald|jade)\b/, '#1f6b3a'], [/\b(gold|golden|amber)\b/, '#a87a22'], [/\b(silver|white|grey|gray|pearl)\b/, '#7f868f'], [/\b(brown|bronze|copper)\b/, '#7a4b22'],
    [/\b(pink|rose-colou?red)\b/, '#b8406f'], [/\b(red|crimson|scarlet|blood)\b/, '#a51d16']];
const SEAL_EMBLEM = [[/\bdragon/, '🐉'], [/\b(wolf|wolves|hound|dog)\b/, '🐺'], [/\b(eagle|hawk|falcon|raven|crow|bird)\b/, '🦅'], [/\blion/, '🦁'], [/\bowl\b/, '🦉'], [/\b(snake|serpent|viper)\b/, '🐍'],
    [/\bspider/, '🕷'], [/\bbear\b/, '🐻'], [/\bfox\b/, '🦊'], [/\bcat\b/, '🐈'], [/\b(butterfly|moth)\b/, '🦋'], [/\b(horse|stallion|knight)\b/, '🐎'], [/\b(stag|deer)\b/, '🦌'],
    [/\b(mask|jester|clown)\b/, '🎭'], [/\bcrown/, '👑'], [/\b(swords?|blade|dagger)\b/, '🗡'], [/\b(moon|crescent)\b/, '🌙'], [/\bsun\b/, '☀'], [/\bstars?\b/, '⭐'], [/\bcross\b/, '✝'],
    [/\b(lily|fleur)/, '⚜'], [/\b(roses?|flower|blossom)\b/, '🌹'], [/\bskull/, '💀'], [/\b(scales?|justice)\b/, '⚖'], [/\banchor/, '⚓'], [/\bkeys?\b/, '🗝'], [/\beyes?\b/, '👁'],
    [/\bhearts?\b/, '❤'], [/\b(tower|castle)\b/, '🏰'], [/\b(lightning|thunder|bolt)\b/, '⚡'], [/\btrident/, '🔱'], [/\b(snowflake|snow|frost|ice)\b/, '❄'], [/\b(flame|fire)\b/, '🔥'],
    [/\b(feather|quill)\b/, '🪶'], [/\bshield/, '🛡'], [/\bhammer/, '🔨'], [/\b(book|tome)\b/, '📖'], [/\b(tree|oak)\b/, '🌳'], [/\b(leaf|leaves)\b/, '🍃'], [/\bwings?\b/, '🪽'],
    [/\bhand\b/, '✋'], [/\bclover/, '🍀'], [/\bspiral/, '🌀'], [/\b(gear|cog)\b/, '⚙']];
function paperSeal(desc, name) {
    const d = String(desc || '').trim();
    if (!d) return null;
    const t = d.toLowerCase();
    const wax = (SEAL_WAX.find(([re]) => re.test(t)) || [null, '#a51d16'])[1];
    const emblem = (SEAL_EMBLEM.find(([re]) => re.test(t)) || [null, null])[1];
    const letter = (t.match(/\b(?:letter|initials?)\s+([a-z])\b/) || [])[1];
    const initial = (String(name || '').match(/[\p{L}\p{N}]/u) || [''])[0].toUpperCase();
    return { desc: d.slice(0, 80), wax, emblem: letter ? null : emblem, letter: letter ? letter.toUpperCase() : emblem ? '' : initial };
}
function paperSealHtml(seal, cls = 'rp-seal') {
    if (!seal) return '';
    return `<span class="${cls}" style="--wax:${seal.wax}" title="${escapeHtml(seal.desc || 'seal')}" aria-hidden="true">${seal.emblem ? `<span class="rp-em">${seal.emblem}</span>` : escapeHtml(seal.letter || '')}</span>`;
}
const paperSealCache = new Map();   // chatId -> Map(writer key -> seal words): the seal a writer used first, and the ones set by hand
const paperPartySplit = (v) => String(v || '').split(/\s*(?:,|&|\+|\band\b)\s*/i).map(x => x.replace(/^["'“‘*_\s]+|["'”’*_\s.]+$/g, '').slice(0, 40)).filter(Boolean).slice(0, 4);
const PAPER_WORDS = Object.keys(PAPER_KINDS).join('|');
const PAPER_SKIP = '```[\\s\\S]*?```|<style>[\\s\\S]*?<\\/style><div class="rh[\\s\\S]*?<\\/details><\\/div>';
const paperRe = () => new RegExp(`(${PAPER_SKIP})|\\[(${PAPER_WORDS})\\b[ \\t]*[:\\u2014\\u2013-]?[ \\t]*([^\\]\\n]{0,200})\\][ \\t]*\\n?([\\s\\S]{1,8000}?)\\[\\/\\2\\]`, 'g');
const PAPERS_CSS = `
.rp{display:block;position:relative;margin:1.1em auto;max-width:34em;font-size:.95em;line-height:1.6;text-align:left}
.rp *{box-sizing:border-box}
.rp p{display:contents;margin:0}
.rp-head{display:flex;flex-wrap:wrap;gap:.2em .9em;align-items:baseline;margin-bottom:.65em;font-size:.8em;letter-spacing:.04em}
.rp-kind{font-weight:700;letter-spacing:.14em;text-transform:uppercase;opacity:.7}
.rp-when{margin-left:auto;opacity:.75}
.rp-title{display:block;font-weight:700}
.rp-body{display:block}
.rp-p{display:block;margin:0 0 .7em}
.rp-p:last-child{margin-bottom:0}
.rp-foot{display:block;margin-top:.8em;text-align:center;font-size:.8em;opacity:.65}
.rp-letter{padding:1.3em 1.5em 1.7em;color:#3a2a17;background:#f1e3c2;background-image:radial-gradient(ellipse at 20% 10%,rgba(255,255,255,.4),transparent 60%),radial-gradient(ellipse at 90% 100%,rgba(120,80,30,.22),transparent 55%);border:1px solid #c9b07a;border-radius:3px;box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 10px 24px -14px rgba(0,0,0,.75);font-family:Georgia,'Iowan Old Style','Times New Roman',serif}
.rp-letter .rp-head{padding-bottom:.5em;border-bottom:1px solid rgba(90,60,20,.35)}
.rp-seal{position:absolute;right:1.1em;bottom:-.7em;width:2.3em;height:2.3em;border-radius:50%;background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--wax,#a51d16) 72%,#fff 28%),var(--wax,#a51d16) 62%,color-mix(in srgb,var(--wax,#a51d16) 70%,#000 30%));color:#f7e3d6;font-family:Georgia,serif;font-weight:700;line-height:2.3em;text-align:center;box-shadow:0 2px 5px rgba(0,0,0,.5),inset 0 0 0 .2em rgba(0,0,0,.16),inset 0 0 0 .32em rgba(255,255,255,.08)}
.rp-em{color:transparent;text-shadow:0 0 0 rgba(255,236,222,.88);font-family:'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif;font-weight:400}
.rp-stamp{position:absolute;right:1.2em;top:1.1em;padding:.15em .55em;border:.18em solid #b3122e;border-radius:.3em;color:#b3122e;font-family:'Courier New',monospace;font-weight:700;letter-spacing:.12em;text-transform:uppercase;transform:rotate(-9deg);opacity:.82;mix-blend-mode:multiply}
.rp-stamp.ok{border-color:#1d6b3a;color:#1d6b3a}
.rp-exam{padding:1.2em 1.4em 1.3em;color:#1d2330;background:#fbfbf7;background-image:repeating-linear-gradient(#fbfbf7 0 1.5em,#cfdbe8 1.5em calc(1.5em + 1px));border:1px solid #b9c3cf;border-left:2px solid #e2a3a3;box-shadow:0 10px 24px -14px rgba(0,0,0,.7);font-family:'Segoe UI',system-ui,sans-serif}
.rp-exam .rp-head{padding-right:5.2em;padding-bottom:.4em;border-bottom:2px solid #1d2330}
.rp-exam .rp-title{padding-right:5.2em;font-size:1.1em}
.rp-score{position:absolute;right:.9em;top:.7em;display:flex;align-items:baseline;justify-content:center;width:3.6em;height:3.6em;padding-top:.9em;border:.17em solid #c4161c;border-radius:50%;color:#c4161c;font-family:'Segoe Print','Bradley Hand',cursive,sans-serif;font-size:1.05em;font-weight:700;line-height:1;transform:rotate(-8deg)}
.rp-score small{font-size:.55em;opacity:.85}
.rp-exam .rp-ok{color:#1d6b3a}.rp-exam .rp-no{color:#c4161c}.rp-exam .rp-red{display:block;color:#c4161c;font-family:'Segoe Print','Bradley Hand',cursive,sans-serif}
.rp-exam .rp-stamp{top:auto;bottom:1em}
.rp-contract{padding:1.5em 1.7em 2em;color:#2e2213;background:#efe2c3;background-image:radial-gradient(ellipse at 50% 0%,rgba(255,255,255,.35),transparent 60%),radial-gradient(ellipse at 100% 100%,rgba(110,70,20,.22),transparent 55%);border:1px solid #b89a5e;outline:1px solid #b89a5e;outline-offset:-.5em;box-shadow:0 10px 26px -14px rgba(0,0,0,.8);font-family:Georgia,'Iowan Old Style','Times New Roman',serif}
.rp-contract .rp-title{margin-bottom:.3em;text-align:center;font-variant:small-caps;letter-spacing:.14em;font-size:1.15em}
.rp-between{display:block;margin-bottom:.9em;text-align:center;font-style:italic;opacity:.85}
.rp-terms{display:block;margin:.4em 0 .8em;padding:0;counter-reset:t}
.rp-term{display:block;position:relative;margin:0 0 .45em;padding-left:2em;counter-increment:t}
.rp-term::before{content:counter(t,upper-roman) '.';position:absolute;left:0;font-weight:700}
.rp-penalty{display:block;margin:.6em 0;padding:.5em .7em;border-left:3px solid #8a1c12;background:rgba(138,28,18,.08)}
.rp-signs{display:flex;flex-wrap:wrap;gap:1em 2em;justify-content:space-around;margin-top:1.2em}
.rp-sig{display:flex;flex-direction:column;align-items:center;min-width:8em;position:relative}
.rp-sig .ink{font-family:'Segoe Script','Brush Script MT','Bradley Hand',cursive;font-size:1.2em;min-height:1.2em}
.rp-sig .line{display:block;width:100%;border-top:1px solid #5a4630;margin-top:.15em;padding-top:.15em;font-size:.72em;text-align:center;opacity:.75}
.rp-sig .rp-seal{position:static;margin-top:.4em;width:2em;height:2em;line-height:2em}
.rp-note{max-width:24em;padding:1.05em 1.15em .95em;color:#2e2a12;background:#f7ec9c;border-radius:2px;box-shadow:0 9px 16px -10px rgba(0,0,0,.7);transform:rotate(-.7deg);font-family:'Segoe Print','Comic Sans MS','Bradley Hand',cursive,sans-serif}
.rp-note::before{content:"";position:absolute;left:50%;top:-.5em;width:5em;height:1.1em;margin-left:-2.5em;background:rgba(255,255,255,.5);box-shadow:0 1px 2px rgba(0,0,0,.2);transform:rotate(1.5deg)}
.rp-book{padding:1.35em 1.7em 1.15em;color:#2b2620;background:#f6f1e6;border:1px solid #d9cfba;border-left:.5em solid #6b4a2b;border-radius:2px 5px 5px 2px;box-shadow:inset .6em 0 .8em -.6em rgba(0,0,0,.35),0 10px 24px -14px rgba(0,0,0,.75);font-family:Georgia,'Iowan Old Style','Times New Roman',serif}
.rp-book .rp-title{margin-bottom:.8em;padding-bottom:.5em;border-bottom:1px solid #cfc3a8;text-align:center;font-variant:small-caps;letter-spacing:.12em}
.rp-book .rp-p{text-indent:1.2em}
.rp-book .rp-p:first-child{text-indent:0}
.rp-book .rp-p:first-child::first-letter{float:left;padding-right:.08em;font-size:2.1em;font-weight:700;line-height:1}
.rp-text{max-width:24em;padding:.65em .75em .85em;color:#e9edf2;background:#12161c;border:1px solid #2b323c;border-radius:1.2em;box-shadow:0 10px 24px -14px rgba(0,0,0,.8);font-family:system-ui,-apple-system,'Segoe UI',sans-serif}
.rp-text .rp-head{justify-content:center;margin-bottom:.5em;padding-bottom:.45em;border-bottom:1px solid #2b323c}
.rp-text .rp-when{margin-left:0}
.rp-b{display:block;width:fit-content;max-width:86%;margin:.32em 0;padding:.4em .75em;border-radius:1.1em 1.1em 1.1em .3em;background:#232a34}
.rp-b.me{margin-left:auto;border-radius:1.1em 1.1em .3em 1.1em;background:#2f6fed;color:#fff}
.rp-bn{display:block;font-size:.74em;font-weight:700;opacity:.78}
.rp-sign{max-width:26em;padding:1em 1.4em;text-align:center;color:#f3ead7;background:#3d2c1d;background-image:repeating-linear-gradient(90deg,rgba(255,255,255,.035) 0 2px,transparent 2px 9px);border:3px solid #24180e;border-radius:6px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08),0 10px 24px -14px rgba(0,0,0,.8);font-family:Georgia,'Times New Roman',serif;letter-spacing:.04em}
.rp-sign .rp-title{margin-bottom:.4em;letter-spacing:.14em;text-transform:uppercase}
.rp-sign .rp-head{justify-content:center}
.rp-doc{padding:1.2em 1.4em;color:#191919;background:#f4f3ee;border:1px solid #191919;box-shadow:0 10px 24px -14px rgba(0,0,0,.75);font-family:'Courier New',ui-monospace,monospace}
.rp-doc .rp-head{padding-bottom:.5em;border-bottom:2px solid #191919}
.rp-doc .rp-title{margin-bottom:.5em;letter-spacing:.08em;text-transform:uppercase}
.rp.rp-easy{font-family:inherit;font-size:1em;letter-spacing:.03em;word-spacing:.1em;line-height:1.85}
.rp-note.rp-easy{transform:none}
.rp.rp-easy i,.rp.rp-easy em{font-style:normal}
`.replace(/\n\s*/g, '');

/** "from Roswaal | to Subaru | 16:08" → the parts. A bare first part is the sender (letter, note, text) or the title (book, sign, document). */
function paperHead(kind, head) {
    const o = { from: '', to: '', title: '', when: '', page: '', seal: '', stamp: '', mark: null, raw: '', grade: '', pass: null, parties: [], signed: [], status: '' };
    const clean = (v) => String(v || '').replace(/^["'“‘*_\s]+|["'”’*_\s]+$/g, '').slice(0, 80);
    const setMark = (v) => {
        const t = String(v || ''), mm = t.match(/(\d{1,3}(?:\.\d+)?)\s*(?:\/\s*(\d{1,3}))?/);
        if (mm) { const out = mm[2] ? +mm[2] : 100; o.mark = out > 0 ? Math.max(0, Math.min(100, Math.round(+mm[1] / out * 100))) : null; o.raw = mm[2] ? `${mm[1]}/${mm[2]}` : ''; }
        const g = t.match(/(?:^|\s)([A-F][+-]?|S)(?=\s|$|\))/);
        if (g) o.grade = g[1];
    };
    for (const raw of String(head || '').split(/\s*\|\s*/)) {
        const p = raw.trim();
        if (!p) continue;
        let m;
        // Seals, stamps, marks, the parties of a contract and whether it still binds
        if ((m = p.match(/^(?:seal(?:ed)?(?: with)?|wax)\b\s*[:—-]?\s*(.+)$/i))) o.seal = clean(m[1]);
        else if ((m = p.match(/^(?:stamp(?:ed)?)\b\s*[:—-]?\s*(.+)$/i))) o.stamp = clean(m[1]).slice(0, 24);
        else if ((m = p.match(/^(?:mark|score|grade|result|points)\b\s*[:—-]?\s*(.+)$/i))) setMark(m[1]);
        else if (kind === 'exam' && /^\d{1,3}(?:\.\d+)?\s*(?:\/\s*\d{1,3}|%|points?)?$/i.test(p)) setMark(p);
        else if ((m = p.match(/^pass(?:ing)?(?:\s+mark)?\b\s*[:—-]?\s*(\d{1,3})/i))) o.pass = Math.min(100, +m[1]);
        else if ((m = p.match(/^(?:between|parties)\b\s*[:—-]?\s*(.+)$/i))) o.parties = paperPartySplit(m[1]);
        else if ((m = p.match(/^(?:signed(?: by)?|signatures?)\b\s*[:—-]?\s*(.+)$/i))) o.signed = paperPartySplit(m[1]);
        else if ((m = p.match(/^(?:status|state)\b\s*[:—-]?\s*(.+)$/i))) o.status = /\b(ended|void|broken|fulfill?ed|dissolved|over|expired|annulled|revoked)\b/i.test(m[1]) ? 'ended' : 'in force';
        else if (/^(ended|void|broken|fulfill?ed|dissolved|expired|annulled|revoked)$/i.test(p)) o.status = 'ended';
        else if ((m = p.match(/^(?:from|by|sender|author|examiner|teacher)\b\s*[:—-]?\s*(.+)$/i))) o.from = clean(m[1]);
        else if ((m = p.match(/^(?:to|for|student|name)\b\s*[:—-]?\s*(.+)$/i))) o.to = clean(m[1]);
        else if ((m = p.match(/^(?:title|subject|re)\b\s*[:—-]?\s*(.+)$/i))) o.title = clean(m[1]);
        else if ((m = p.match(/^(?:page|p\.)\s*([\w-]{1,8})$/i))) o.page = clean(m[1]);
        else if ((m = p.match(/^(?:date|time|when|sent)\b\s*[:—-]?\s*(.+)$/i))) o.when = clean(m[1]);
        else if (/^\d{1,2}:\d{2}\b/.test(p) && !o.when) o.when = clean(p);
        else if (!o.title && (kind === 'book' || kind === 'sign' || kind === 'doc' || kind === 'exam' || kind === 'contract')) o.title = clean(p);
        else if (!o.from && (kind === 'letter' || kind === 'text' || kind === 'note')) o.from = clean(p);
        else if (!o.title) o.title = clean(p);
        else if (!o.when) o.when = clean(p);
    }
    return o;
}

/** The written words as lines: quote marks of markdown and whole-line emphasis taken off. */
function paperLines(text) {
    return String(text || '').replace(/\r/g, '').split('\n').map(l => l.replace(/^\s*>\s?/, '').trim().replace(/^([*_`]{1,3})(.*?)\1$/, '$2').trim());
}
function paperInline(s) {
    return escapeHtml(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*]+)\*(?=[\s).,;:!?]|$)/g, '$1<i>$2</i>').replace(/`([^`]+)`/g, '$1');
}
function paperBodyHtml(kind, text, head, userName) {
    const lines = paperLines(text);
    if (kind === 'text') {
        // a thread: "Name: words" starts a bubble, a line without a name goes on in the one before
        const bubbles = [];
        for (const l of lines) {
            if (!l) continue;
            const m = l.match(/^(?:\[?(\d{1,2}:\d{2})\]?\s*)?([^:\n]{1,40}?):\s+(.+)$/);
            if (m && !/^https?$/i.test(m[2])) bubbles.push({ who: m[2].trim(), words: [m[3]] });
            else if (bubbles.length) bubbles[bubbles.length - 1].words.push(l);
            else bubbles.push({ who: head.from || '', words: [l] });
        }
        const mine = (who) => /^(you|me|myself)$/i.test(who) || (!!userName && lockKey(who) === lockKey(userName));
        return bubbles.slice(0, 60).map(b => `<span class="rp-b${mine(b.who) ? ' me' : ''}">${b.who ? `<span class="rp-bn">${escapeHtml(b.who)}</span>` : ''}${b.words.map(paperInline).join('<br>')}</span>`).join('');
    }
    if (kind === 'contract') {
        const c = contractParts(lines);
        return [c.other.length ? `<span class="rp-p">${c.other.map(paperInline).join('<br>')}</span>` : '',
            c.terms.length ? `<span class="rp-terms">${c.terms.map(t => `<span class="rp-term">${paperInline(t)}</span>`).join('')}</span>` : '',
            c.penalty ? `<span class="rp-penalty">${paperInline(c.penalty)}</span>` : ''].join('');
    }
    const line = kind === 'exam'
        ? (l) => /^[✓✔]|[✓✔]\s*$/.test(l) ? `<span class="rp-ok">${paperInline(l)}</span>` : /^[✗✘×xX]\s/.test(l) || /^[✗✘×]|[✗✘×]\s*$/.test(l) ? `<span class="rp-no">${paperInline(l)}</span>`
            : /^(remarks?|comments?|teacher|examiner|feedback|note)\s*[:—-]/i.test(l) ? `<span class="rp-red">${paperInline(l)}</span>` : paperInline(l)
        : paperInline;
    const paras = [];
    let cur = [];
    for (const l of lines) { if (!l) { if (cur.length) { paras.push(cur); cur = []; } } else cur.push(l); }
    if (cur.length) paras.push(cur);
    return paras.map(p => `<span class="rp-p">${p.map(line).join('<br>')}</span>`).join('');
}
/** A contract's words: numbered terms, what happens if it is broken, who signed, and the rest as it stands. */
function contractParts(lines) {
    const terms = [], other = [], signed = [];
    let penalty = '';
    for (const l of lines) {
        if (!l) continue;
        let m;
        if (/^(terms(?: and conditions)?|conditions|the terms|clauses?)\s*:?\s*$/i.test(l)) continue;
        if ((m = l.match(/^(?:signed(?: by)?|signature|sealed by|witness(?:ed)?(?: by)?)\s*[:—-]\s*(.+)$/i))) { signed.push(...paperPartySplit(m[1])); continue; }
        if (/^(?:if (?:this|it|the (?:contract|pact|oath))?\s*(?:is )?broken|penalty|breach|forfeit|should (?:either|any|one)\b.*\bbreak)/i.test(l)) { penalty = penalty ? `${penalty} ${l}` : l; continue; }
        if ((m = l.match(/^(?:\d{1,2}[.)]|[ivxlc]{1,6}[.)]|[-•*]|§\s*\d+[.:]?|art(?:icle)?\.?\s*\d+[.:]?|clause\s*\d+[.:]?)\s+(.+)$/i))) { terms.push(m[1]); continue; }
        other.push(l);
    }
    return { terms: terms.slice(0, 20), penalty, signed: signed.slice(0, 4), other: other.slice(0, 12) };
}

function paperHtml(kind, head, text, userName, seals = null) {
    const h = paperHead(kind, head);
    const body = paperBodyHtml(kind, text, h, userName);
    if (!body) return '';
    const label = [PAPER_NAMES[kind], h.title ? `"${h.title}"` : '', h.from ? `from ${h.from}` : ''].filter(Boolean).join(' ');
    const bits = [`<span class="rp-kind">${PAPER_NAMES[kind]}</span>`];
    if (h.from) bits.push(`<span class="rp-from">${kind === 'text' ? '' : 'From '}<b>${escapeHtml(h.from)}</b></span>`);
    if (h.to) bits.push(`<span class="rp-to">${kind === 'exam' ? 'Name' : 'To'} <b>${escapeHtml(h.to)}</b></span>`);
    if (h.when) bits.push(`<span class="rp-when">${escapeHtml(h.when)}</span>`);
    const showHead = kind === 'letter' || kind === 'text' || kind === 'doc' || kind === 'exam' || ((kind === 'note' || kind === 'sign') && (h.from || h.to || h.when));
    const title = h.title ? `<span class="rp-title">${escapeHtml(h.title)}</span>` : '';
    // The writer's own seal: set by hand, then the one this paper names, then the one they used before
    const sealOf = (who) => { const k = who ? lockKey(who) : ''; const hand = seals && k ? seals.get('hand:' + k) : null; return hand || null; };
    const remembered = (who) => (seals && who ? seals.get(lockKey(who)) : null) || null;
    const sealWords = sealOf(h.from) || h.seal || remembered(h.from);
    let seal = '';
    if (kind !== 'text' && kind !== 'sign' && kind !== 'contract') {
        if (sealWords) seal = paperSealHtml(paperSeal(sealWords, h.from));
        else if (kind === 'letter' && h.from) seal = `<span class="rp-seal" aria-hidden="true">${escapeHtml((h.from.match(/[\p{L}\p{N}]/u) || [''])[0].toUpperCase())}</span>`;
    }
    const foot = kind === 'book' && h.page ? `<span class="rp-foot">${escapeHtml(h.page)}</span>` : kind === 'book' && h.from ? `<span class="rp-foot">${escapeHtml(h.from)}</span>` : '';
    let extra = '', stamp = h.stamp;
    if (kind === 'exam') {
        const ok = h.pass != null && h.mark != null ? h.mark >= h.pass : null;
        extra = `<span class="rp-score" aria-label="Mark ${h.mark != null ? h.mark + ' out of 100' : h.grade || 'not given'}">${h.mark != null ? h.mark : escapeHtml(h.grade || '?')}${h.mark != null ? '<small>/100</small>' : ''}</span>`;
        if (!stamp && ok !== null) stamp = ok ? 'Passed' : 'Failed';
        if (stamp) extra += `<span class="rp-stamp${/pass|approv|accept|ok\b|merit|honou?r/i.test(stamp) ? ' ok' : ''}">${escapeHtml(stamp)}</span>`;
    } else if (kind === 'contract') {
        const c = contractParts(paperLines(text));
        const parties = h.parties.length ? h.parties : [h.from, h.to].filter(Boolean);
        const signers = (h.signed.length ? h.signed : c.signed.length ? c.signed : parties).slice(0, 4);
        const between = parties.length ? `<span class="rp-between">Between ${parties.map(escapeHtml).join(' and ')}</span>` : '';
        const signs = signers.length ? `<span class="rp-signs">${signers.map(n => { const sw = sealOf(n) || remembered(n) || (h.seal && signers.length === 1 ? h.seal : ''); return `<span class="rp-sig"><span class="ink">${(h.signed.length || c.signed.length) ? escapeHtml(n) : ''}</span><span class="line">${escapeHtml(n)}</span>${sw ? paperSealHtml(paperSeal(sw, n)) : ''}</span>`; }).join('')}${h.seal && signers.length > 1 ? `<span class="rp-sig">${paperSealHtml(paperSeal(h.seal, h.title))}<span class="line">Seal</span></span>` : ''}</span>` : '';
        if (h.status === 'ended' && !stamp) stamp = 'Void';
        return `<div class="rp rp-contract not-island-prose${settings.uiEasyRead === true ? ' rp-easy' : ''}" role="group" aria-label="${escapeHtml(label)}">${title}${between}<div class="rp-body">${body}</div>${signs}${h.seal && !signers.length ? paperSealHtml(paperSeal(h.seal, h.from)) : ''}${stamp ? `<span class="rp-stamp">${escapeHtml(stamp)}</span>` : ''}</div>`;
    } else if (stamp) extra = `<span class="rp-stamp${/approv|accept|granted|paid/i.test(stamp) ? ' ok' : ''}">${escapeHtml(stamp)}</span>`;
    return `<div class="rp rp-${kind} not-island-prose${settings.uiEasyRead === true ? ' rp-easy' : ''}" role="group" aria-label="${escapeHtml(label)}">${showHead ? `<div class="rp-head">${bits.join('')}</div>` : ''}${title}<div class="rp-body">${body}</div>${foot}${extra}${seal}</div>`;
}

/** Draws every closed written block of a reply as its card, where it stands. */
function renderPapers(text, cfg = chatDisplayCfg(), userName = null, chatId = null) {
    if (!text || !cfg.papers || text.indexOf('[/') === -1) return text;
    const seals = chatId ? paperSealCache.get(chatId) || null : null;
    let styled = false;
    return text.replace(paperRe(), (all, skip, word, head, body) => {
        if (skip) return skip;
        const kind = PAPER_KINDS[word];
        const html = kind ? paperHtml(kind, head, body, userName, seals) : '';
        if (!html) return all;
        const css = styled ? '' : `<style>${PAPERS_CSS}</style>`;
        styled = true;
        return `\n\n${css}${html}\n\n`;
    });
}

/** What the model is asked to do, in the reply's own request. */
function papersPrompt(userName) {
    if (!settings.enabled || !chatDisplayCfg().papers || !chatDisplayCfg().papersAsk) return '';
    const u = userName || '{{user}}';
    return `Written things (the player's display draws them as the thing itself): when ${u} reads something written in the story (a letter, a note, a page of a book or journal, a phone message, a sign or notice, a document), give its words as a block on its own lines below the wall: [LETTER: from Name | to Name] then the words, then [/LETTER]. The kinds: LETTER, NOTE, BOOK (title | page), TEXT (from | time; for a thread one "Name: words" per line), SIGN, DOCUMENT (title), EXAM (subject | for Name | mark: 0-100 | pass: the pass mark | stamp: a word such as APPROVED; inside, the questions and answers, ✓ or ✗ before a marked answer, and "Remark:" for the examiner's red ink), CONTRACT (title | between Name and Name; inside, one numbered term per line, "If broken:" with the price of breaking it, then "Signed: Name, Name"; add "| ended" when a contract ends). A LETTER, BOOK, DOCUMENT, EXAM or CONTRACT may add "| seal: the wax colour and emblem" (violet wax, a jester's mask): a writer keeps the same seal every time. Inside go only the words as they stand on the page, in the hand and voice of whoever wrote them; narration stays outside, and the words are not repeated in the prose. Use it only when something is truly read, never inside the HUD.`;
}

/** The written things of the story so far, newest last, for the panel: read from the replies themselves, so a swipe or an edit is followed. */
function papersOf(chat, userName = null, st = null, chatId = null) {
    const out = [];
    if (!chatDisplayCfg().papers) return out;
    const seals = new Map();                        // a writer's first seal is their seal; the ones set by hand win
    const hand = st && isPlainObject(st.papers) && isPlainObject(st.papers.seals) ? st.papers.seals : {};
    for (const [k, v] of Object.entries(hand)) if (v) seals.set('hand:' + k, String(v).slice(0, 80));
    const ended = st && isPlainObject(st.papers) && isPlainObject(st.papers.ended) ? st.papers.ended : {};
    for (const m of relReadings(chat)) {
        const t = textOf(m.content);
        if (!t || t.indexOf('[/') === -1) continue;
        const re = paperRe();
        let x, n = 0;
        while ((x = re.exec(t)) && n < 12) {
            if (x[1] !== undefined) continue;
            const kind = PAPER_KINDS[x[2]];
            if (!kind) continue;
            const h = paperHead(kind, x[3]);
            const lines = paperLines(x[4]).join('\n').replace(/\n{3,}/g, '\n\n').trim();
            if (!lines) continue;
            if (h.seal && h.from && !seals.has(lockKey(h.from))) seals.set(lockKey(h.from), h.seal);
            const item = { kind, name: PAPER_NAMES[kind], from: h.from, to: h.to, title: h.title, when: h.when, page: h.page, text: lines.slice(0, 6000), msgId: m.id, n: n++ };
            if (h.stamp) item.stamp = h.stamp;
            if (kind === 'exam') Object.assign(item, { mark: h.mark, raw: h.raw || null, grade: h.grade || null, pass: h.pass });
            if (kind === 'contract') {
                const c = contractParts(paperLines(x[4]));
                const parties = h.parties.length ? h.parties : [h.from, h.to].filter(Boolean);
                const id = `${lockKey(h.title || 'contract')}|${parties.map(lockKey).sort().join('+')}`;
                Object.assign(item, { id, parties, signed: h.signed.length ? h.signed : c.signed, terms: c.terms, penalty: c.penalty || null, status: h.status === 'ended' || ended[id] ? 'ended' : 'in force', endedByHand: !!ended[id], cseal: h.seal ? paperSeal(h.seal, h.title) : null });
                if (h.seal && parties.length === 1 && !seals.has(lockKey(parties[0]))) seals.set(lockKey(parties[0]), h.seal);
            }
            out.push(item);
        }
    }
    const sealFor = (who) => (who && (seals.get('hand:' + lockKey(who)) || seals.get(lockKey(who)))) || null;
    for (const it of out) {
        const sw = sealFor(it.from);
        if (sw) it.seal = paperSeal(sw, it.from);
        if (it.kind === 'contract') { it.sigSeals = {}; for (const n of [...(it.signed || []), ...(it.parties || [])]) { const w = sealFor(n); if (w) it.sigSeals[n] = paperSeal(w, n); } }
    }
    if (chatId) paperSealCache.set(chatId, seals);
    return out.slice(-60);
}
/** The contracts still in force, newest version of each, for the story to keep their terms. */
function contractsInForce(papers) {
    const last = new Map();
    for (const p of papers || []) if (p.kind === 'contract') last.set(p.id, p);
    return [...last.values()].filter(p => p.status !== 'ended').slice(-4);
}
function contractLines(papers) {
    if (!chatDisplayCfg().contracts) return '';
    const live = contractsInForce(papers);
    if (!live.length) return '';
    return `Contracts in force (they bind those who made them; keep their terms until the story ends one): ${live.map(p => {
        const t = `"${p.title || 'Contract'}" (${(p.parties.length ? p.parties : ['?']).join(' & ')}): ${p.terms.length ? p.terms.map((x, i) => `${i + 1}) ${x}`).join('; ') : p.text.replace(/\s+/g, ' ')}${p.penalty ? `; ${p.penalty}` : ''}`;
        return t.length > 360 ? t.slice(0, 357) + '…' : t;
    }).join(' | ')}`;
}

// ── Internal States panel: what the side-panel block said about this reply, under the reply ──
// Scene, People (with thoughts), Bonds (with what moved) and Plot, as CSS-only tabs. Read from the
// reply's own stored block, so it is the state of the story at that reply, and a swipe shows its own.

const statesCache = new Map();    // chatId -> { order: [msgId…], data: Map(msgId -> swipe data) }
const statesLoading = new Map();

const STATES_MAP_CSS = '.rs-map{display:block;text-align:center;margin:.3em 0}.rs-legend{display:flex;flex-wrap:wrap;gap:.3em;justify-content:center}.mg-dot{display:inline-block;width:.6em;height:.6em;border-radius:50%;margin-right:.35em;vertical-align:baseline}.mg-dot.mg-you{background:#e8b030}.mg-dot.mg-ally{background:#3fae6a}.mg-dot.mg-foe{background:#e05050}.mg-dot.mg-other{background:#9a9ab0}';

function statesFill(chatId, chat) {
    const order = [], data = new Map();
    for (const msg of chat) {
        if (msg.role !== 'assistant') continue;
        const d = getSwipeData(msg);
        if (!d || oocNoteOnly(d)) continue;          // an OOC answer (225) has no state of the story
        order.push(msg.id); data.set(msg.id, d);
    }
    statesCache.set(chatId, { order, data, chat });
}
function statesNote(chatId, msgId, d) {
    const c = statesCache.get(chatId);
    if (!c || oocNoteOnly(d)) return;
    if (!c.data.has(msgId)) c.order.push(msgId);
    c.data.set(msgId, d);
    c.chat = null;      // the messages are read again: who is guarded is asked of all of them
}
function statesDrop(chatId) { if (chatId) statesCache.delete(chatId); else statesCache.clear(); }

async function getStatesFor(chatId, msgId) {
    if (!statesCache.has(chatId)) {
        if (!statesLoading.has(chatId)) {
            statesLoading.set(chatId, chatApi.getMessages(chatId)
                .then(chat => statesFill(chatId, chat))
                .catch(() => statesCache.set(chatId, { order: [], data: new Map() }))
                .finally(() => statesLoading.delete(chatId)));
        }
        await statesLoading.get(chatId);
    }
    const c = statesCache.get(chatId);
    const d = c && c.data.get(msgId);
    if (!d) return null;
    // who is guarded (relKnow), asked of the whole chat: an old reply shows what is known now
    if (!c.chat) c.chat = await chatApi.getMessages(chatId);
    const st = await getChatState(chatId);
    const sig = relSideSig(chatId, st);       // the messages are `c.chat`, the rest of what relKnow reads is this
    if (!c.know || c.know.chat !== c.chat || c.know.sig !== sig) c.know = { chat: c.chat, sig, K: relKnow(c.chat, st) };
    // each person's reading before this reply, for what moved
    const prevRel = new Map();
    const idx = c.order.indexOf(msgId);
    const want = new Set((Array.isArray(d.relations) ? d.relations : []).map(r => r && r.key).filter(Boolean));
    for (let i = idx - 1; i >= 0 && want.size; i--) {
        const pd = c.data.get(c.order[i]);
        for (const r of (pd && Array.isArray(pd.relations) ? pd.relations : [])) if (r && want.has(r.key)) { prevRel.set(r.key, { ...r, msgId: c.order[i] }); want.delete(r.key); }
    }
    return { d, prevRel, K: c.know.K, pins: relPins(st), gates: gateCards(chatId) };
}

const STATES_CSS = `
.rs{--rh-bg:#15151b;--rh-fg:#ddd;--rh-mute:#999;--rh-band:#333;--rh-band-fg:#fff;--rh-acc:#8c82ff;--rh-line:#444;--rh-soft:rgba(127,127,127,.12);
  display:block;margin:1em 0 .25em;border:1px solid var(--rh-line);border-radius:10px;background:var(--rh-bg);color:var(--rh-fg);font-size:.92em;line-height:1.5;overflow:hidden}
.rs *{box-sizing:border-box}
.rs p{display:contents;margin:0}
.rs>details>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:.5em;padding:.45em .8em;font-size:.78em;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--rh-mute)}
.rs>details>summary::-webkit-details-marker{display:none}
.rs>details>summary::before{content:"\\25B8"} .rs>details[open]>summary::before{content:"\\25BE"}
.rs>details>summary .ct{margin-left:auto;font-weight:600;letter-spacing:0;text-transform:none}
.rs input{position:absolute;opacity:0;width:1px;height:1px;margin:0;pointer-events:none}
.rs-tabs{display:flex;flex-wrap:wrap;gap:.3em;padding:0 .7em .5em;border-bottom:1px solid var(--rh-line)}
.rs-tabs label{cursor:pointer;padding:.15em .75em;border:1px solid var(--rh-line);border-radius:999px;font-size:.85em;color:var(--rh-mute);background:var(--rh-soft)}
.rs-p{display:none;padding:.6em .8em .75em}
.rs-row{display:flex;flex-wrap:wrap;align-items:baseline;gap:.2em .6em;padding:.12em 0}
.rs-k{color:var(--rh-mute);font-size:.78em;font-weight:600;letter-spacing:.05em;text-transform:uppercase;min-width:6.5em}
.rs-chip{display:inline-block;max-width:100%;overflow-wrap:anywhere;padding:0 .55em;border:1px solid var(--rh-line);border-radius:999px;background:var(--rh-soft);font-size:.88em}
.rs-chip.on{border-color:var(--rh-acc);color:var(--rh-acc)} .rs-chip.done{opacity:.7} .rs-chip.bad{border-color:#e05050;color:#e05050}
.rs-who{display:block;padding:.45em 0}
.rs-who+.rs-who{border-top:1px dashed var(--rh-line)}
.rs-name{font-weight:700}
.rs-sub{display:block;font-size:.9em;color:var(--rh-mute)}
.rs-sub b{color:var(--rh-fg);font-weight:600}
.rs-th{display:block;margin-top:.2em;font-style:italic}
.rs-bars{display:grid;grid-template-columns:max-content 1fr max-content;gap:.15em .6em;align-items:center;margin-top:.3em;font-size:.85em}
.rs-bar{position:relative;height:.5em;border-radius:999px;background:var(--rh-soft);border:1px solid var(--rh-line);overflow:hidden}
.rs-bar>.f{position:absolute;top:0;bottom:0;background:var(--rh-acc)}
.rs-bar>.f.neg{background:#e05050}
.rs-bar>.mid{position:absolute;top:0;bottom:0;left:50%;width:1px;background:var(--rh-line)}
.rs-d{font-variant-numeric:tabular-nums;color:var(--rh-mute)} .rs-d.up{color:#3fae6a} .rs-d.down{color:#e05050}
.rs-why{display:block;font-size:.85em;color:var(--rh-mute);margin-top:.2em}
.rs-now{display:block;margin-bottom:.4em}
.rs-list{display:block}
.rs-list>.rs-row{border-top:1px dashed var(--rh-line)}
.rs-prog{display:inline-block;width:5em;height:.45em;border-radius:999px;background:var(--rh-soft);border:1px solid var(--rh-line);overflow:hidden;vertical-align:middle}
.rs-prog>.f{display:block;height:100%;background:var(--rh-acc)}
.rs{border-radius:var(--rh-rad,10px);box-shadow:0 8px 22px -16px rgba(0,0,0,.7)}
.rs>details>summary{padding:.5em .85em;background:var(--rh-band);color:var(--rh-band-fg);letter-spacing:.12em}
.rs>details>summary .ct{padding:.05em .7em;border-radius:var(--rh-pill,999px);background:rgba(0,0,0,.22);font-size:.95em}
.rs-tabs{gap:.4em;padding:.6em .75em;background:var(--rh-soft)}
.rs-tabs label{padding:.24em .9em;border-radius:var(--rh-pill,999px);background:var(--rh-bg);font-weight:600;transition:color .15s,border-color .15s,background .15s}
.rs-tabs label:hover{color:var(--rh-fg);border-color:var(--rh-acc)}
.rs-p{padding:.7em .85em .85em}
.rs-k{letter-spacing:.07em}
.rs-chip{padding:.05em .65em;border-radius:var(--rh-pill,999px)}
.rs-who{margin:.5em 0;padding:.55em .75em .6em;border:1px solid var(--rh-line);border-left:3px solid var(--rh-acc);border-radius:calc(var(--rh-rad,10px) * .7);background:var(--rh-soft)}
.rs-who+.rs-who{border-top:1px solid var(--rh-line)}
.rs-who:first-child{margin-top:0} .rs-who:last-child{margin-bottom:0}
.rs-name{font-size:1.05em}
.rs-th{position:relative;margin:.85em 0 .1em .35em;padding:.5em .85em;border:1px solid var(--rh-line);border-radius:1.25em;background:var(--rh-bg)}
.rs-th::before,.rs-th::after{content:"";position:absolute;border:1px solid var(--rh-line);border-radius:50%;background:var(--rh-bg)}
.rs-th::before{left:1em;top:-.55em;width:.72em;height:.72em}
.rs-th::after{left:.4em;top:-.95em;width:.42em;height:.42em}
.rs-sub>i{display:block;margin:.05em 0 .2em 1.2em}
.rs-bars{gap:.3em .7em;margin-top:.45em}
.rs-bar{height:.62em;border-radius:var(--rh-pill,999px)}
.rs-bar>.f{border-radius:inherit}
.rs-bar>.mid{background:var(--rh-mute);opacity:.7}
.rs-prog{height:.55em;border-radius:var(--rh-pill,999px)}
.rs-now{padding:.45em .7em;border-left:3px solid var(--rh-acc);border-radius:calc(var(--rh-rad,10px) * .6);background:var(--rh-soft)}
.rs-list>.rs-row{border-top:1px solid var(--rh-soft);padding:.25em 0}
.rs-list>.rs-row:first-child{border-top:0}
.rs-mv{display:inline-block;margin:.14em .1em .14em 0;padding:0 .6em;border:1px solid var(--rh-line);border-radius:var(--rh-pill,999px);background:var(--rh-bg);color:var(--rh-fg);font-variant-numeric:tabular-nums;white-space:nowrap}
.rs-mv.up{border-color:#3fae6a;box-shadow:inset 0 -2px 0 #3fae6a} .rs-mv.down{border-color:#e05050;box-shadow:inset 0 -2px 0 #e05050}
.rs-mv .l{color:var(--rh-mute);font-size:.92em}
.rs-mb{display:inline-block;width:3.2em;height:.42em;margin-left:.45em;border:1px solid var(--rh-line);border-radius:var(--rh-pill,999px);background:var(--rh-soft);overflow:hidden;vertical-align:middle}
.rs-mb>.f{display:block;height:100%;background:var(--rh-acc)}
.rs.rs-easy{letter-spacing:.03em;word-spacing:.1em;line-height:1.75;font-size:1em}
.rs.rs-easy .rs-th,.rs.rs-easy i,.rs.rs-easy em{font-style:normal}
.rs.rs-easy .rs-k{font-size:.82em}
`.replace(/\n\s*/g, '');

// For these a rise is bad news: colour their changes the other way round.
const STATES_BAD_BAR_RE = /tension|jealous|fear|suspicio|hostil|resent|anger|hate|stress|dread|rival/i;
function statesBar(b, v, prev) {
    const lo = b.two ? -100 : 0;
    const pct = (x) => (x - lo) / (100 - lo) * 100;
    let fill;
    if (b.two) { const a = pct(Math.min(0, v)), z = pct(Math.max(0, v)); fill = `<span class="f${v < 0 ? ' neg' : ''}" style="left:${a}%;width:${z - a}%"></span><span class="mid"></span>`; }
    else fill = `<span class="f" style="left:0;width:${pct(v)}%"></span>`;
    const d = prev !== null && prev !== undefined ? v - prev : null;
    const good = STATES_BAD_BAR_RE.test(b.name) ? d < 0 : d > 0;
    const dTxt = d ? `<span class="rs-d ${good ? 'up' : 'down'}" title="${v} now">${d > 0 ? '+' : '\u2212'}${Math.abs(d)}</span>` : `<span class="rs-d">${v}</span>`;
    return `<span>${escapeHtml(b.name)}</span><span class="rs-bar" aria-hidden="true">${fill}</span>${dTxt}`;
}

/** The panel's HTML, an island of its own. Null when the reply carries nothing to show. */
function statesPanelHtml(state, hud, msgId, cfg = chatDisplayCfg(), colours = null, rooms = null, atlas = null) {
    if (!state || !state.d) return null;
    const d = state.d;
    const rc = relCfg();
    const uid = 'rs' + (hashStr(msgId || '') % 1000000).toString(36);
    const tabs = [];
    const lockedColour = (name) => { const hex = colours && colours[lockKey(String(name || '').replace(/\s+/g, ' '))]; return hex ? ` style="${dialogueColourCss(hex, 'var(--rh-fg)')}"` : ''; };
    let simH = { minds: '', scene: '', plot: '' };
    try { simH = simStatesHtml(d, lockedColour, escapeHtml, state.K, msgId); } catch { /* an older reply's block */ }
    // Scene
    {
        const rows = [];
        const loc = hud && hud.location && hud.location.length ? hud.location.slice(-2).join(' › ') : null;
        if (hud && hud.time) rows.push(`<span class="rs-row"><span class="rs-k">Time</span><span>${escapeHtml(hud.time)}</span></span>`);
        if (loc) rows.push(`<span class="rs-row"><span class="rs-k">Place</span><span>${escapeHtml(loc)}</span></span>`);
        // the location book's word on this place: how watched it is
        if (atlas && hud && hud.location) {
            const at = atlasLocate(atlas, hud.location), node = at && !at.past.length && at.transit === undefined ? atlas.nodes.get(at.id) : null;
            if (node && node.surv) {
                const first = node.surv.text.split(/(?<=[.!?])\s+/)[0];
                rows.push(`<span class="rs-row"><span class="rs-k">Cameras</span><span><span class="rs-chip">${escapeHtml(ATLAS_SURV_LABEL[node.surv.level] || '')}</span> ${escapeHtml(first)}</span></span>`);
            }
        }
        const w = d.infoBox && d.infoBox.weather && d.infoBox.weather.forecast;
        if (w) rows.push(`<span class="rs-row"><span class="rs-k">Weather</span><span>${escapeHtml(w)}</span></span>`);
        const here = (Array.isArray(d.characters) ? d.characters : []).map(c => c && c.name).filter(Boolean);
        if (here.length) rows.push(`<span class="rs-row"><span class="rs-k">Here</span><span>${here.map(n => `<span class="rs-chip">${escapeHtml(n)}</span>`).join(' ')}</span></span>`);
        const y = d.survival;
        if (y) {
            const bits = [y.mood, y.mind && y.mind !== y.mood ? y.mind : null].filter(Boolean);
            const did = ['slept', 'ate', 'drank', 'rested'].filter(k => y[k] === true);
            if (bits.length) rows.push(`<span class="rs-row"><span class="rs-k">You</span><span>${escapeHtml(bits.join(' · '))}</span></span>`);
            if (did.length) rows.push(`<span class="rs-row"><span class="rs-k">This reply</span><span>${escapeHtml(did.join(', '))}</span></span>`);
            const gotThings = Array.isArray(y.got) ? y.got.filter(n => !pocketIsMessage(n)) : [];
            if (gotThings.length) rows.push(`<span class="rs-row"><span class="rs-k">You got</span><span>${gotThings.map(n => `<span class="rs-chip">${escapeHtml(n)}</span>`).join(' ')}</span></span>`);
            // what reached the phone: the block's inbox, or (older replies) the messages it filed as things
            const msgs = Array.isArray(d.inbox) && d.inbox.length ? d.inbox.map(x => `${x.from}: ${x.text}`) : (Array.isArray(y.got) ? y.got.filter(pocketIsMessage) : []);
            if (msgs.length) rows.push(`<span class="rs-row"><span class="rs-k">Phone</span><span>${msgs.slice(0, 4).map(n => `<span class="rs-chip">\uD83D\uDCF1 ${escapeHtml(n)}</span>`).join(' ')}</span></span>`);
            if (Array.isArray(y.lost) && y.lost.length) rows.push(`<span class="rs-row"><span class="rs-k">You lost</span><span>${y.lost.map(n => `<span class="rs-chip">${escapeHtml(n)}</span>`).join(' ')}</span></span>`);
        }
        if (simH.scene) rows.push(simH.scene);
        if (rows.length) tabs.push({ id: 'scene', label: '🎬 Scene', html: rows.join('') });
    }
    // People
    {
        const ppl = (Array.isArray(d.characters) ? d.characters : []).filter(c => c && c.name);
        const items = ppl.map(c => {
            const det = isPlainObject(c.details) ? Object.entries(c.details).filter(([, v]) => plainValue(v).trim()).map(([k, v]) => `<span class="rs-sub"><b>${escapeHtml(k.charAt(0).toUpperCase() + k.slice(1))}:</b> ${escapeHtml(plainValue(v))}</span>`).join('') : '';
            const th = plainValue(c.thoughts).trim();
            return `<span class="rs-who"><span class="rs-name"${lockedColour(c.name)}>${escapeHtml(plainValue(c.emoji) ? plainValue(c.emoji) + ' ' : '')}${escapeHtml(plainValue(c.name))}</span>${det}${th ? `<span class="rs-th">💭 ${escapeHtml(th)}</span>` : ''}</span>`;
        });
        const here = new Set(ppl.map(c => lockKey(plainValue(c.name))));
        const away = (Array.isArray(d.party) ? d.party : []).filter(p => p && p.name && !here.has(lockKey(p.name))).map(p => p.name);
        if (away.length) items.push(`<span class="rs-who"><span class="rs-sub"><b>Elsewhere:</b> ${escapeHtml(away.join(', '))}</span></span>`);
        if (items.length) tabs.push({ id: 'people', label: `👥 People ${ppl.length || ''}`.trim(), html: items.join('') });
    }
    // Minds (FrankenSIM): what moved inside them in this reply
    if (simH.minds) tabs.push({ id: 'minds', label: `🧠 Minds ${(d.minds || []).length}`, html: simH.minds });
    // Bonds
    {
        // Bonds goes through the guard as the People card does
        const shown = (r, at) => (r && state.K ? relShown(state.K, r, (state.pins || {})[r.key], rc, at) : r);
        const rel = (Array.isArray(d.relations) ? d.relations : []).filter(r => r && r.name).map(r => shown(r, msgId));
        const items = rel.map(r => {
            const was = state.prevRel && state.prevRel.get(r.key), p = shown(was, was && was.msgId);
            const moved = p && p.standing && r.standing && !relSameWords(p.standing, r.standing) ? `<span class="rs-chip">${escapeHtml(p.standing)} → ${escapeHtml(r.standing)}</span>` : (r.standing ? `<span class="rs-chip on">${escapeHtml(r.standing)}</span>` : '');
            // only the bars that say something: a value away from zero, or a change since their last reading
            const bars = rc.bars.filter(b => r[b.id] !== null && r[b.id] !== undefined && (r[b.id] !== 0 || (p && p[b.id] !== null && p[b.id] !== undefined && p[b.id] !== r[b.id])))
                .map(b => statesBar(b, r[b.id], p ? p[b.id] : null)).join('');
            const why = [r.why, ...Object.entries(r.reasons || {}).map(([k, v]) => { const b = rc.bars.find(x => x.id === k); return b ? `${b.name}: ${v}` : v; })].filter(Boolean);
            return `<span class="rs-who"><span class="rs-row"><span class="rs-name"${lockedColour(r.name)}>${escapeHtml(r.name)}</span>${moved}${r.bond ? `<span class="rs-sub" style="display:inline">${escapeHtml(r.bond)}</span>` : ''}${r.mood ? `<span class="rs-sub" style="display:inline">· ${escapeHtml(r.mood)}</span>` : ''}</span>${bars ? `<span class="rs-bars">${bars}</span>` : ''}${why.length ? `<span class="rs-why">${escapeHtml(why.join(' · '))}</span>` : ''}</span>`;
        });
        if (items.length) tabs.push({ id: 'bonds', label: `💞 Bonds ${rel.length}`, html: items.join('') });
    }
    // Plot
    {
        const parts = [];
        const mom = Array.isArray(d.moments) ? d.moments.filter(x => x && x.text && (!state.K || state.K.open(x.text, x.who || [], msgId))) : [];
        if (mom.length) parts.push(`<span class="rs-list">${mom.map(x => `<span class="rs-row"><span class="rs-chip on">\u2605 moment</span><span>${escapeHtml(x.text)}</span></span>`).join('')}</span>`);
        if (d.plot && d.plot.now) parts.push(`<span class="rs-now">${escapeHtml(d.plot.now)}</span>`);
        const st = (s) => (s === 'resolved' || s === 'done' ? 'done' : s === 'failed' ? 'bad' : 'on');
        const th = d.plot && Array.isArray(d.plot.threads) ? d.plot.threads : [];
        if (th.length) parts.push(`<span class="rs-list">${th.map(t => `<span class="rs-row"><span class="rs-chip ${st(t.state)}">${escapeHtml(t.state)}</span><b>${escapeHtml(t.name)}</b>${t.note ? `<span class="rs-sub" style="display:inline">${escapeHtml(t.note)}</span>` : ''}</span>`).join('')}</span>`);
        const ob = Array.isArray(d.objectives) ? d.objectives : [];
        if (ob.length) parts.push(`<span class="rs-row"><span class="rs-k">Objectives</span></span><span class="rs-list">${ob.map(o => `<span class="rs-row"><span class="rs-chip ${st(o.state)}">${escapeHtml(o.state || 'active')}</span><span>${escapeHtml(o.text)}</span></span>`).join('')}</span>`);
        const qs = Array.isArray(d.quests) ? d.quests : [];
        if (qs.length) parts.push(`<span class="rs-row"><span class="rs-k">Quests</span></span><span class="rs-list">${qs.map(q => `<span class="rs-row"><b>${escapeHtml(q.name)}</b>${q.objective ? `<span class="rs-sub" style="display:inline">${escapeHtml(q.objective)}</span>` : ''}${Number.isFinite(q.progress) && q.progress !== null ? `<span class="rs-prog" aria-label="${q.progress}%"><span class="f" style="width:${q.progress}%"></span></span>` : ''}${q.deadline ? `<span class="rs-chip">⏳ ${escapeHtml(q.deadline)}</span>` : ''}</span>`).join('')}</span>`);
        if (simH.plot) parts.push(`<span class="rs-row"><span class="rs-k">Chekhov’s gun</span></span>${simH.plot}`);
        let gateH = '';
        try { gateH = gateStatesHtml(d, escapeHtml, state.K, msgId, state.gates); } catch { /* an older reply's block */ }
        if (gateH) parts.push(`<span class="rs-row"><span class="rs-k">Gates</span></span>${gateH}`);
        if (isPlainObject(d.study) && d.study.spell) parts.push(`<span class="rs-row"><span class="rs-k">Study</span></span><span class="rs-list"><span class="rs-row"><span class="rs-chip ${d.study.progress === 'learned' ? 'done' : 'on'}">${escapeHtml(d.study.progress === 'learned' ? 'learned' : d.study.progress === 'none' ? 'no practice' : d.study.progress)}</span><span><b>${escapeHtml(d.study.spell)}</b>${d.study.note ? ` <i>${escapeHtml(d.study.note)}</i>` : ''}</span></span></span>`);
        if (parts.length) tabs.push({ id: 'plot', label: '🧭 Plot', html: parts.join('') });
    }
    // Map: where everyone stood at the end of this reply
    if (Array.isArray(d.pos) && d.pos.length) {
        const room = d.room || (d.posRoom && isPlainObject(rooms) ? rooms[d.posRoom] : null) || null;
        const me = d.pos.find(p => p.side === 'you');
        const dist = (p) => (me && p !== me ? Math.max(Math.abs(p.x - me.x), Math.abs(p.y - me.y)) : null);
        const legend = d.pos.map(p => { const k = dist(p); return `<span class="rs-chip"><span class="mg-dot mg-${p.side}"></span>${escapeHtml(p.name)} <span class="rs-d">${p.x},${p.y}${k !== null ? ` \u00B7 ${k === 1 ? 'next to you' : `${k} sq \u2248 ${(k * 1.5).toFixed(k > 6 ? 0 : 1).replace(/\.0$/, '')} m`}` : ''}</span>${p.note ? ` \u00B7 ${escapeHtml(p.note)}` : ''}</span>`; }).join(' ');
        tabs.push({ id: 'map', label: '\uD83D\uDDFA\uFE0F Map', html: `${room && room.name ? `<span class="rs-now"><b>${escapeHtml(room.name)}</b>${room.w ? ` <span class="rs-sub" style="display:inline">${room.w}\u00D7${room.h} squares of about 1.5 m</span>` : ''}</span>` : ''}<span class="rs-map">${roomSvg(room, d.pos)}</span><span class="rs-legend">${legend}</span>` });
    }
    if (!tabs.length) return null;
    // in a fight the map matters most: open on it
    const fightMap = tabs.some(t => t.id === 'map') && posCfg().mode === 'fights';
    const first = Math.max(0, tabs.findIndex(t => t.id === (fightMap ? 'map' : cfg.statesTab)));
    const sel = tabs.map((t, i) => `#${uid}-${t.id}:checked~.rs-tabs label[for="${uid}-${t.id}"]{background:var(--rh-band);border-color:var(--rh-acc);color:var(--rh-band-fg);box-shadow:inset 0 -2px 0 var(--rh-acc)}#${uid}-${t.id}:checked~.rs-p-${t.id}{display:block}`).join('');
    const world = hud ? hudWorld(hud) : null;
    const counts = [tabs.find(t => t.id === 'people') ? `${(d.characters || []).length} here` : null, tabs.find(t => t.id === 'bonds') ? `${(d.relations || []).length} bonds` : null].filter(Boolean).join(' · ');
    let html = `<style>${STATES_CSS}${tabs.some(t => t.id === 'map') ? MAP_CSS + STATES_MAP_CSS : ''}${sel}</style><div class="rs not-island-prose${settings.uiEasyRead === true ? ' rs-easy' : ''}" style="${hudCardVars(world, cfg)}" role="group" aria-label="Internal states"><details${cfg.statesOpen ? ' open' : ''}><summary><span>Internal states</span>${counts ? `<span class="ct">${escapeHtml(counts)}</span>` : ''}</summary>`;
    html += tabs.map((t, i) => `<input type="radio" name="${uid}" id="${uid}-${t.id}"${i === first ? ' checked' : ''}>`).join('');
    html += `<div class="rs-tabs">${tabs.map(t => `<label for="${uid}-${t.id}">${escapeHtml(t.label)}</label>`).join('')}</div>`;
    html += tabs.map(t => `<div class="rs-p rs-p-${t.id}">${t.html}</div>`).join('');
    html += '</details></div>';
    return html;
}

