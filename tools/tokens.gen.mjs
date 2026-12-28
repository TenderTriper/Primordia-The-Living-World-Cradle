// Generates the Glass HUD tokens from one table (task 63; moved to tools/ in task 64; plain Node, no browser):
//   node tools/tokens.gen.mjs
// It writes src/frontend/005-tokens.js (`const TOKENS_CSS`, the panel's tokens; 010-css.js puts them first in its stylesheet),
// and, for the design notes, tasks/design/glass/tokens.css (the same CSS) and tasks/design/glass/contrast.md (the WCAG check).
// Rebuild dist/ afterwards (node scripts/build.mjs). Not shipped: dist/ holds only the generated CSS.
// Each theme names only its accent family (sampled from R2-themes-1/2, R2-light-1/2 and the round 1 You image, see samples.txt);
// everything else is derived the same way for every theme, then checked for WCAG AA and adjusted where it fails:
// text 4.5:1, large text and UI parts 3:1. The adjustments are printed in contrast.md (they are deviations from the images).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HERE = path.join(ROOT, 'tasks/design/glass');   // tokens.css and contrast.md stay beside the design contract
const PART = path.join(ROOT, 'src/frontend/005-tokens.js');

// ── colour maths (sRGB, as CSS color-mix(in srgb) does) ──
const hex2 = (h) => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const toHex = (c) => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, pa) => toHex(hex2(a).map((v, i) => v * pa + hex2(b)[i] * (1 - pa)));   // pa of a, the rest b
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const L = (h) => { const [r, g, b] = hex2(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const fix = (c, bg, min, toward) => { let x = c, i = 0; while (cr(x, bg) < min && i++ < 60) x = mix(toward, x, 0.06); return x; };
const r2 = (n) => Math.round(n * 100) / 100;

// ── the status colours: the same in every theme (green, amber, red; grey for a missing part) ──
// Wave 4B (design contract "Design 2" B9, approved 2026-12-12): four more status hues, each with a -text form: orange (badly hurt,
// burns, heat), lime (scratched, infection, sickness), violet (mana, magic, internal, the mind), ice (cold and frost). The values
// are the ones tasks/design/body2/tokens-body2.gen.mjs settled (3:1 as graphics, 4.5:1 as text, on every card).
const STATUS_DARK = { ok: '#3ee08c', okText: '#7cf0b4', warn: '#f5c13c', warnText: '#ffd76e', danger: '#ff5a5f', dangerText: '#ff8f8a', missing: '#8b98a6',
    orange: '#ff8c3a', orangeText: '#ffac71', lime: '#a6e35a', limeText: '#bfeb88', violet: '#b48cff', violetText: '#c9acff', ice: '#8fd8ff', iceText: '#aee3ff' };
const STATUS_LIGHT = { ok: '#12884a', okText: '#0a6c37', warn: '#a26d00', warnText: '#765000', danger: '#cf2a30', dangerText: '#a8161c', missing: '#7b8794',
    orange: '#c45a0c', orangeText: '#9b470a', lime: '#4f7f14', limeText: '#416810', violet: '#7348cc', violetText: '#5e3ba7', ice: '#1d6fa3', iceText: '#185b86' };
const HUES_4B = ['orange', 'lime', 'violet', 'ice'];

// ── the themes: accent (lines, meters, glow), strong (filled primary button, selected tab), the text on strong
//    ('white' or 'dark', as the image shows it; switched only if it fails), and an optional second accent ──
const DARK = [
    ['host', 'Lumiverse (follow the app)', '#2aa8ff', '#0a72e6', 'white'],
    ['rezero', 'Re:Zero (violet)', '#c77dff', '#7a2bc4', 'white'],
    ['overlord', 'Overlord (deep gold on black)', '#e8c22a', '#e2b81c', 'dark'],
    ['cote', 'Classroom of the Elite (cool silver-blue)', '#a9dcf0', '#4f7d9c', 'white'],
    ['mushoku', 'Mushoku Tensei (forest green)', '#6fe08f', '#178a35', 'white'],
    ['undertale', 'Undertale (bright yellow)', '#f7e816', '#ecd30f', 'dark'],
    ['darksouls', 'Dark Souls (ember orange)', '#f28a1e', '#df6402', 'white'],
    ['skyrim', 'Skyrim (steel grey-blue)', '#8fb8d0', '#5595be', 'white'],
    ['scp', 'SCP Foundation (clinical white on charcoal)', '#e6ebef', '#c9d0d8', 'dark'],
    ['potter', 'Harry Potter (scarlet and gold)', '#f0394a', '#e8b923', 'dark', '#f2cf55'],
    ['tensura', 'Tensura (slime blue, forest green)', '#5cd0f5', '#1478a6', 'white', '#6fe0a8'],
    ['dnd', 'D&D (crimson)', '#f0365a', '#c8102e', 'white'],
    ['heaven', 'Heaven (pale gold)', '#e2cf86', '#cdb44d', 'dark'],
    ['hell', 'Hell (blood red)', '#f0453f', '#b9232a', 'white'],
    ['space', 'Space (cyan)', '#22e3f0', '#0095ac', 'white'],
    ['midnight', 'Midnight (indigo)', '#6a78f0', '#3b48c8', 'white'],
    ['terminal', 'Terminal (phosphor green, monospaced labels)', '#39e35a', '#13a332', 'white'],
    ['sakura', 'Sakura (soft pink)', '#ee9cc6', '#a8366f', 'white'],
    ['horror', 'Horror (sickly green)', '#b5d96a', '#5a8f2c', 'white'],
    ['lantern', 'Lantern (warm amber)', '#f0a64a', '#b8692a', 'white'],
    ['tidepool', 'Tidepool (teal)', '#4fe0cf', '#0a8a77', 'white'],
    ['dusk', 'Dusk (plum)', '#d98ae0', '#7e3598', 'white'],
];
// the six themes that are light today (cote, mushoku, dnd, heaven, sakura, scp) become dark Glass HUD: confirmed by the user 2026-11-23
// light Glass HUD: base surfaces from R2-light-1 (Paper) and R2-light-2 (Parchment)
const LIGHT = [
    ['paper', 'Paper (clean off-white, ink-blue)', { bg: '#f4f2ef', glass: '#f8f9fa', glass2: '#edf0f4', head: '#e9edf2', field: '#ffffff', ink: '#0d1b2c', ink2: '#33465c', ink3: '#53667b', line: '#9fb0c4', lineSoft: '#d4dce6', lineField: '#7d91a8' }, '#0a63b8', '#0b4f91', 'white'],
    ['parchment', 'Parchment (warm parchment, brown-gold)', { bg: '#f1dcb6', glass: '#f8e7c9', glass2: '#f2dcb8', head: '#efd6af', field: '#fbefd9', ink: '#2c1a08', ink2: '#5a3d1c', ink3: '#6e4d26', line: '#b38a58', lineSoft: '#dcc097', lineField: '#9a7140' }, '#9a5f0c', '#cb8829', 'white'],
];

const rows = [];   // contrast table rows
const notes = [];  // adjustments made
const check = (theme, what, fg, bg, min) => { const c = cr(fg, bg); rows.push([theme, what, fg, bg, r2(c), min, c >= min ? 'pass' : 'FAIL']); return c; };

function darkTheme([id, name, accent, strong0, pref, accent2]) {
    const t = { id, name };
    t.bg = mix(accent, '#07111a', 0.035);
    t.bg2 = mix(accent, '#0b1722', 0.045);
    t.glass = mix(accent, '#0f1c27', 0.05);
    t.glass2 = mix(accent, '#152635', 0.06);
    t.head = mix(accent, '#122334', 0.08);
    t.field = mix(accent, '#0c1824', 0.04);
    t.line = mix(accent, '#22364a', 0.22);
    t.lineSoft = mix(accent, '#1a2b3a', 0.12);
    t.lineField = fix(mix(accent, '#3f5b76', 0.25), t.field, 3, '#ffffff');
    t.text = '#eef4fa'; t.text2 = '#b7c6d5'; t.text3 = fix('#91a6ba', t.glass2, 4.5, '#ffffff');
    t.accent = accent;
    t.accentText = fix(accent, t.glass2, 4.5, '#ffffff');
    if (t.accentText !== accent) notes.push(`${id}: accent as text lightened ${accent} -> ${t.accentText} (4.5:1 on inset panels)`);
    t.accent2 = accent2 || accent;
    t.track = mix(accent, '#223143', 0.08);
    const white = '#ffffff', dark = '#0b1016';
    let on = pref === 'white' ? white : dark, strong = strong0;
    if (cr(on, strong) < 4.5) {
        const other = on === white ? dark : white;
        if (cr(other, strong) >= 4.5 && pref !== 'white') { on = other; }
        else if (pref === 'white') { strong = fix(strong, white, 4.5, '#000000'); notes.push(`${id}: primary fill darkened ${strong0} -> ${strong} so its white text keeps 4.5:1`); }
        else { on = other; notes.push(`${id}: text on the primary fill switched to ${other === white ? 'white' : 'near-black'}`); }
    }
    t.strong = strong; t.onStrong = on;
    t.status = STATUS_DARK;
    return t;
}
function lightTheme([id, name, B, accent, strong0, pref]) {
    const t = { id, name, light: true, ...B };
    t.text = B.ink; t.text2 = B.ink2; t.text3 = fix(B.ink3, B.glass2, 4.5, '#000000');
    t.bg2 = B.bg;
    t.accent = accent; t.accentText = fix(accent, B.glass2, 4.5, '#000000');
    t.accent2 = accent;
    t.track = mix(accent, B.glass2, 0.14);
    let strong = strong0, on = pref === 'white' ? '#ffffff' : '#160c02';
    if (cr(on, strong) < 4.5) { on = on === '#ffffff' ? '#1c1003' : '#ffffff'; notes.push(`${id}: text on the primary fill switched to ${on === '#ffffff' ? 'white' : 'dark brown'} (the image's white on ${strong0} is ${r2(cr('#ffffff', strong0))}:1)`); }
    t.strong = strong; t.onStrong = on;
    t.status = STATUS_LIGHT;
    return t;
}
const themes = [...DARK.map(darkTheme), ...LIGHT.map(lightTheme)];

for (const t of themes) {
    const S = t.status;
    check(t.id, 'text on card', t.text, t.glass, 4.5);
    check(t.id, 'text on inset panel', t.text, t.glass2, 4.5);
    check(t.id, 'secondary text on card', t.text2, t.glass, 4.5);
    check(t.id, 'secondary text on inset', t.text2, t.glass2, 4.5);
    check(t.id, 'dim text / placeholder on card', t.text3, t.glass, 4.5);
    check(t.id, 'dim text on inset', t.text3, t.glass2, 4.5);
    check(t.id, 'placeholder on field', t.text3, t.field, 4.5);
    check(t.id, 'accent text on card', t.accentText, t.glass, 4.5);
    check(t.id, 'accent text on inset', t.accentText, t.glass2, 4.5);
    check(t.id, 'text on primary fill', t.onStrong, t.strong, 4.5);
    check(t.id, 'field outline vs field (UI)', t.lineField, t.field, 3);
    check(t.id, 'meter fill vs track (UI)', t.accent, t.track, 3);
    check(t.id, 'focus ring (accent) vs card (UI)', t.accent, t.glass, 3);
    check(t.id, 'ok text on card', S.okText, t.glass, 4.5);
    check(t.id, 'warn text on card', S.warnText, t.glass, 4.5);
    check(t.id, 'danger text on card', S.dangerText, t.glass, 4.5);
    check(t.id, 'danger text on danger box', S.dangerText, mix(S.danger, t.glass, t.light ? 0.10 : 0.14), 4.5);
    check(t.id, 'warn text on warn box', S.warnText, mix(S.warn, t.glass, t.light ? 0.10 : 0.12), 4.5);
    check(t.id, 'status green line vs card (UI)', S.ok, t.glass, 3);
    check(t.id, 'status amber line vs card (UI)', S.warn, t.glass, 3);
    check(t.id, 'status red line vs card (UI)', S.danger, t.glass, 3);
    for (const k of HUES_4B) {
        check(t.id, `${k} graphic on card (UI)`, S[k], t.glass, 3); check(t.id, `${k} graphic on inset (UI)`, S[k], t.glass2, 3);
        check(t.id, `${k} text on card`, S[k + 'Text'], t.glass, 4.5); check(t.id, `${k} text on inset`, S[k + 'Text'], t.glass2, 4.5);
        check(t.id, `${k} text on its -soft wash`, S[k + 'Text'], mix(S[k], t.glass, t.light ? 0.10 : 0.14), 4.5);
    }
}

// ── tokens.css ──
const block = (t) => {
    const S = t.status;
    const v = {
        '--hud-scheme': t.light ? 'light' : 'dark',
        '--hud-bg': t.bg, '--hud-bg-2': t.bg2, '--hud-glass': t.glass, '--hud-glass-2': t.glass2, '--hud-head': t.head, '--hud-field': t.field,
        '--hud-line': t.line, '--hud-line-soft': t.lineSoft, '--hud-line-field': t.lineField,
        '--hud-text': t.text, '--hud-text-2': t.text2, '--hud-text-3': t.text3,
        '--hud-accent': t.accent, '--hud-accent-text': t.accentText, '--hud-accent-2': t.accent2, '--hud-strong': t.strong, '--hud-on-strong': t.onStrong, '--hud-track': t.track,
        '--hud-ok': S.ok, '--hud-ok-text': S.okText, '--hud-warn': S.warn, '--hud-warn-text': S.warnText, '--hud-danger': S.danger, '--hud-danger-text': S.dangerText, '--hud-missing': S.missing,
        ...Object.fromEntries(HUES_4B.flatMap(k => [[`--hud-${k}`, S[k]], [`--hud-${k}-text`, S[k + 'Text']]])),
    };
    return Object.entries(v).map(([k, x]) => `${k}: ${x};`).join(' ');
};
const host = themes.find(t => t.id === 'host');
let css = `/* Glass HUD tokens (task 63). GENERATED by tools/tokens.gen.mjs from its theme table; edit the table, not this file.
   Scope: everything the panel draws. The theme class (theme-<id>) sits on .rpgc and on every other surface the panel opens
   (the wide window box, the floating panel, the round buttons and the modal roots: M1), so every surface reads the same tokens.
   Status colours (ok / warn / danger / missing) are the same in every dark theme and never follow the accent. */

/* 1. Fixed tokens: type, spacing, radii, borders, glows, blur, motion (the same in every theme) */
.rpgc, .rpgc-wide-box, .rpgc-wide-back, .rpgc-float, .rpgc-launch, .rpgc-longhint {
  --hud-font: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji";
  --hud-mono: ui-monospace, "SF Mono", "Cascadia Mono", "Roboto Mono", Menlo, Consolas, monospace;
  --hud-fs-xs: 12px;  /* small-caps labels, badges: never smaller */
  --hud-fs-s: 13px;   /* meta lines, reasons, help under a field */
  --hud-fs-m: 14px;   /* body text, desktop */
  --hud-fs-l: 16px;   /* card titles, desktop */
  --hud-fs-xl: 20px;  /* page title in the wide window */
  --hud-fs-xxl: 28px; /* big readouts (the clock) */
  --hud-lh: 1.45; --hud-lh-tight: 1.25;
  --hud-w-regular: 400; --hud-w-medium: 500; --hud-w-bold: 600; --hud-w-heavy: 700;
  --hud-caps-track: .09em;   /* letter-spacing of small-caps labels */
  --hud-s1: 4px; --hud-s2: 8px; --hud-s3: 12px; --hud-s4: 16px; --hud-s5: 24px; --hud-s6: 32px;
  --hud-r-card: 12px; --hud-r-panel: 10px; --hud-r-ctl: 8px; --hud-r-pill: 999px;
  --hud-bw: 1px;
  --hud-meter: 3px; --hud-dot: 10px; --hud-pip-w: 12px; --hud-pip-h: 8px;
  --hud-tap: 44px; --hud-ctl-h: 36px;   /* controls are 44px tall on touch screens, 36px with a mouse */
  --hud-blur: 0px;   /* no backdrop blur anywhere: every surface is an opaque fill (see contract.md, Blur) */
  --hud-fast: 120ms ease; --hud-med: 200ms ease;
  --hud-shadow: 0 10px 28px -14px rgba(0, 0, 0, .75);
  --hud-shadow-float: 0 18px 48px -12px rgba(0, 0, 0, .8);
}
@media (pointer: coarse), (max-width: 600px) {
  .rpgc, .rpgc-wide-box, .rpgc-float, .rpgc-longhint { --hud-fs-m: 15px; --hud-fs-l: 17px; --hud-ctl-h: 44px; }
}
@media (prefers-reduced-motion: reduce) {
  .rpgc, .rpgc-wide-box, .rpgc-float, .rpgc-launch { --hud-fast: 0s; --hud-med: 0s; }
}

/* 2. Colour tokens: the default dark set ("Lumiverse (follow the app)" and every surface before a theme applies).
   The host theme's accent follows the app (decided 2026-11-23, Q1): --lumiverse-accent if a host theme sets it (the docs name it),
   else --lumiverse-primary (Lumiverse's own accent, which follows the user's accent setting), else the Glass HUD blue.
   This also fixes today's fallback: the panel read only --lumiverse-accent, which Lumiverse never defines, so it never followed the app. */
.rpgc, .rpgc-wide-box, .rpgc-wide-back, .rpgc-float, .rpgc-launch, .rpgc-longhint {
  ${block(host)}
  --hud-accent: var(--lumiverse-accent, var(--lumiverse-primary, ${host.accent}));
  /* the host's accent is not known in advance: its text and fill forms are mixed from it (white on the fill keeps 4.5:1 for
     the blue default and Lumiverse's purple; a very light user accent such as yellow can drop below it: listed in contract.md) */
  --hud-accent-text: color-mix(in srgb, var(--hud-accent) 72%, #ffffff);
  --hud-strong: color-mix(in srgb, var(--hud-accent) 66%, #000000);
  --hud-accent-2: var(--hud-accent);
}

/* 3. Derived colours: written once, read by every theme (color-mix, as 010-css.js already uses) */
.rpgc, .rpgc-wide-box, .rpgc-wide-back, .rpgc-float, .rpgc-launch, .rpgc-longhint {
  --hud-glow: color-mix(in srgb, var(--hud-accent) 55%, transparent);
  --hud-glow-soft: color-mix(in srgb, var(--hud-accent) 22%, transparent);
  --hud-accent-soft: color-mix(in srgb, var(--hud-accent) 16%, transparent);   /* selected chip, picked tile */
  --hud-accent-line: color-mix(in srgb, var(--hud-accent) 70%, var(--hud-line));
  --hud-edge: color-mix(in srgb, var(--hud-accent) 75%, #ffffff 25%);          /* the lit top edge of a card */
  --hud-ok-soft: color-mix(in srgb, var(--hud-ok) 13%, transparent);
  --hud-warn-soft: color-mix(in srgb, var(--hud-warn) 12%, transparent);
  --hud-danger-soft: color-mix(in srgb, var(--hud-danger) 14%, transparent);
${HUES_4B.map(k => `  --hud-${k}-soft: color-mix(in srgb, var(--hud-${k}) 14%, transparent);\n`).join('')}  --hud-top-glow: linear-gradient(90deg, transparent 6%, var(--hud-edge) 50%, transparent 94%);
  color-scheme: var(--hud-scheme);
}

/* 4. One block per theme: the accent family. Dark Glass HUD (R2-themes-1, R2-themes-2). */
`;
for (const t of themes.filter(x => !x.light && x.id !== 'host')) {
    css += `/* ${t.name} */\n.rpgc.theme-${t.id}, .rpgc-wide-box.theme-${t.id}, .rpgc-float.theme-${t.id}, .rpgc-launch.theme-${t.id} {\n  ${block(t)}\n}\n`;
}
css += `.rpgc.theme-terminal, .rpgc-float.theme-terminal, .rpgc-wide-box.theme-terminal { --hud-font: var(--hud-mono); }   /* R2-themes-2: monospaced labels */

/* 5. Light Glass HUD (R2-light-1 Paper, R2-light-2 Parchment). To make another theme light, give it a block like these. */
`;
for (const t of themes.filter(x => x.light)) css += `/* ${t.name} */\n.rpgc.theme-${t.id}, .rpgc-wide-box.theme-${t.id}, .rpgc-float.theme-${t.id}, .rpgc-launch.theme-${t.id} {\n  ${block(t)}\n  --hud-shadow: 0 10px 24px -16px rgba(60, 40, 10, .45);\n  ${HUES_4B.map(k => `--hud-${k}-soft: color-mix(in srgb, var(--hud-${k}) 10%, transparent);`).join(' ')}\n}\n`;
css += `
/* 6. The bridge: the --lumiverse-* variables the old rules read now point at the tokens, so every rule not yet restyled
   follows the theme too. The apply phase may keep this bridge or replace each use; either way no rule names a colour twice. */
.rpgc {
  --lumiverse-text: var(--hud-text); --lumiverse-text-muted: var(--hud-text-2); --lumiverse-text-dim: var(--hud-text-3);
  --lumiverse-border: var(--hud-line); --lumiverse-border-hover: var(--hud-accent-line);
  --lumiverse-fill-subtle: var(--hud-glass-2); --lumiverse-fill: var(--hud-field); --lumiverse-bg: var(--hud-bg-2);
  --lumiverse-radius: var(--hud-r-ctl); --lumiverse-font-mono: var(--hud-mono);
}
/* Not bridged: --lumiverse-accent and --lumiverse-accent-fg. The host theme reads --lumiverse-accent to find the app's accent, so
   setting it here would make a cycle. 010-css.js reads var(--hud-accent) where it read var(--lumiverse-accent, …), and
   var(--hud-on-strong) where it read var(--lumiverse-accent-fg, …). */
`;
fs.writeFileSync(path.join(HERE, 'tokens.css'), css);
// the panel's part: the same CSS as a template literal (005 sorts before 010-css.js, so TOKENS_CSS exists when CSS is built)
const lit = css.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
fs.writeFileSync(PART, `// RPG Companion — the Glass HUD tokens (--hud-*). GENERATED by tools/tokens.gen.mjs; edit its table, not this file.
// 010-css.js puts TOKENS_CSS first in its one stylesheet (design contract §f). Orchestrator-owned once created (task 64).

const TOKENS_CSS = \`
${lit}\`;
`);

// ── contrast.md ──
const fails = rows.filter(r => r[6] !== 'pass');
let md = `# Glass HUD contrast (generated by tools/tokens.gen.mjs)\n\nWCAG AA: text 4.5:1; UI parts and large text 3:1. Colours are the opaque card (\`--hud-glass\`), inset panel (\`--hud-glass-2\`) and field (\`--hud-field\`) of each theme.\n\n`;
md += `**${rows.length} pairs, ${fails.length} below the minimum.**\n\n`;
md += `## Adjustments the check made (deviations from the sampled image colours)\n${notes.length ? notes.map(n => `- ${n}`).join('\n') : '- none'}\n\n`;
md += `## Every pair\n\n| theme | pair | fg | bg | ratio | min | |\n|---|---|---|---|---|---|---|\n${rows.map(r => `| ${r.join(' | ')} |`).join('\n')}\n`;
fs.writeFileSync(path.join(HERE, 'contrast.md'), md);
console.log(`005-tokens.js and tokens.css written; ${rows.length} contrast pairs, ${fails.length} fail`);
for (const f of fails) console.log('FAIL', f.join(' '));
for (const n of notes) console.log('adjusted:', n);
