// RPG Companion — Lumiverse Spindle frontend
// Renders the tracker panel in a drawer tab and a settings view. All persistence goes through the backend.

const ICON_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2.5 20.5 7.3v9.4L12 21.5 3.5 16.7V7.3z"/><path d="M12 2.5 7.5 15h9z"/><path d="M3.5 7.3 7.5 15M20.5 7.3 16.5 15M7.5 15 12 21.5 16.5 15"/></svg>';
const SMALL_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>';

const CSS = `${TOKENS_CSS}
/* ── Glass HUD shared components (design contract §b; the tokens above, 005-tokens.js). The panels' own rules follow. ── */
/* the ground: every panel root (drawer, wide window, floating panel, modal roots) */
.rpgc { --rpgc-gap: 10px; display: flex; flex-direction: column; gap: var(--hud-s3); padding: var(--hud-s2) var(--hud-s2) var(--hud-s5);
  color: var(--hud-text); font-family: var(--hud-font); font-size: var(--hud-fs-m); line-height: var(--hud-lh); letter-spacing: 0; overflow-wrap: break-word; border: 0; border-radius: var(--hud-r-card);
  background: radial-gradient(120% 40% at 50% 0%, color-mix(in srgb, var(--hud-accent) 9%, transparent), transparent 70%), var(--hud-bg); }
.rpgc * { box-sizing: border-box; }
.rpgc ::selection { background: color-mix(in srgb, var(--hud-accent) 40%, transparent); }
.rpgc small, .rpgc .rpgc-note small { font-size: var(--hud-fs-s); }
/* the top bar (R2-topbar): the mode label wraps (it was cut on one line) */
.rpgc .rpgc-top { display: flex; align-items: center; gap: var(--hud-s2); flex-wrap: wrap; }
.rpgc .rpgc-top .rpgc-mode { color: var(--hud-text-2); font-size: var(--hud-fs-m); flex: 1 1 8em; white-space: normal; }
/* status lines (R2-controls-1): info, warning, error, busy, ok; the 18px icon is drawn by CSS (a mask on ::before) */
.rpgc .rpgc-status { position: relative; display: block; padding: var(--hud-s2) var(--hud-s3) var(--hud-s2) 38px; border-radius: var(--hud-r-ctl); border: var(--hud-bw) solid var(--hud-line);
  background: var(--hud-glass-2); color: var(--hud-text); font-size: var(--hud-fs-m); line-height: var(--hud-lh); }
.rpgc .rpgc-status::before { content: ''; position: absolute; left: var(--hud-s3); top: calc(var(--hud-s2) + 2px); width: 18px; height: 18px; background: currentColor;
  -webkit-mask: var(--hud-ico-info) center / contain no-repeat; mask: var(--hud-ico-info) center / contain no-repeat; color: var(--hud-accent-text); }
.rpgc .rpgc-status.warning { border-color: color-mix(in srgb, var(--hud-warn) 75%, transparent); color: var(--hud-warn-text); background: var(--hud-warn-soft); box-shadow: 0 0 12px -6px var(--hud-warn); }
.rpgc .rpgc-status.warning::before { -webkit-mask-image: var(--hud-ico-warn); mask-image: var(--hud-ico-warn); color: var(--hud-warn-text); }
.rpgc .rpgc-status.error { border-color: color-mix(in srgb, var(--hud-danger) 75%, transparent); color: var(--hud-danger-text); background: var(--hud-danger-soft); box-shadow: 0 0 12px -6px var(--hud-danger); }
.rpgc .rpgc-status.error::before { -webkit-mask-image: var(--hud-ico-error); mask-image: var(--hud-ico-error); color: var(--hud-danger-text); }
.rpgc .rpgc-status.ok { color: var(--hud-text-2); }
.rpgc .rpgc-status.busy { border-color: var(--hud-accent-line); color: var(--hud-text); }
.rpgc .rpgc-status.busy::before { -webkit-mask-image: var(--hud-ico-busy); mask-image: var(--hud-ico-busy); animation: hud-spin 1.2s linear infinite; }
@keyframes hud-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .rpgc .rpgc-status.busy::before { animation: none; } }
.rpgc, .rpgc-wide-box, .rpgc-float {
  --hud-ico-info: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round'%3E%3Ccircle cx='12' cy='12' r='9'/%3E%3Cpath d='M12 11v6M12 7.5v.01'/%3E%3C/svg%3E");
  --hud-ico-warn: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 3.5 21.5 20h-19z'/%3E%3Cpath d='M12 10v4.5M12 17.3v.01'/%3E%3C/svg%3E");
  --hud-ico-error: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round'%3E%3Ccircle cx='12' cy='12' r='9'/%3E%3Cpath d='M9 9l6 6M15 9l-6 6'/%3E%3C/svg%3E");
  --hud-ico-busy: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1' opacity='.9'/%3E%3C/svg%3E");
}
/* buttons (R2-controls-1): normal, hover, pressed, disabled, primary, danger, icon; the label wraps, never cut */
.rpgc .rpgc-btn { appearance: none; font: inherit; cursor: pointer; min-height: var(--hud-ctl-h); padding: 0 var(--hud-s3); display: inline-flex; align-items: center; justify-content: center; gap: var(--hud-s2);
  border: var(--hud-bw) solid var(--hud-line-field); border-radius: var(--hud-r-ctl); color: var(--hud-text); font-size: var(--hud-fs-m); font-weight: var(--hud-w-medium); line-height: 1.2;
  background: linear-gradient(180deg, color-mix(in srgb, var(--hud-accent) 12%, transparent), transparent), var(--hud-glass-2); box-shadow: inset 0 1px 0 color-mix(in srgb, var(--hud-accent) 28%, transparent);
  transition: border-color var(--hud-fast), background-color var(--hud-fast), box-shadow var(--hud-fast); text-align: center; white-space: normal; }
.rpgc .rpgc-btn:hover:not([disabled]) { border-color: var(--hud-accent-line); background-color: color-mix(in srgb, var(--hud-accent) 14%, var(--hud-glass-2)); box-shadow: inset 0 1px 0 color-mix(in srgb, var(--hud-accent) 40%, transparent), 0 0 10px -3px var(--hud-glow); }
.rpgc .rpgc-btn:active:not([disabled]) { background: color-mix(in srgb, var(--hud-accent) 26%, var(--hud-glass)); box-shadow: inset 0 2px 6px rgba(0, 0, 0, .45); }
:is(.rpgc, .rpgc-wide-box, .rpgc-wide-back, .rpgc-float, .rpgc-launch, .rpgc-longhint) :focus-visible { outline: 2px solid var(--hud-accent); outline-offset: 2px; }
.rpgc .rpgc-btn.primary { background: linear-gradient(180deg, color-mix(in srgb, #ffffff 12%, var(--hud-strong)), var(--hud-strong)); color: var(--hud-on-strong); border-color: var(--hud-accent);
  box-shadow: 0 0 14px -3px var(--hud-glow), inset 0 1px 0 rgba(255, 255, 255, .25); font-weight: var(--hud-w-bold); }
.rpgc .rpgc-btn.primary:hover:not([disabled]) { background: var(--hud-strong); box-shadow: 0 0 18px -2px var(--hud-glow); }
.rpgc .rpgc-btn.icon { padding: 0 var(--hud-s2); min-width: var(--hud-ctl-h); }
.rpgc .rpgc-btn.danger { color: var(--hud-danger-text); border-color: color-mix(in srgb, var(--hud-danger) 60%, var(--hud-line)); }
/* disabled: no opacity fade, so its text keeps 4.5:1 */
.rpgc .rpgc-btn[disabled] { opacity: 1; color: var(--hud-text-3); border-color: var(--hud-line-soft); background: var(--hud-glass); box-shadow: none; cursor: default; }
.rpgc .rpgc-note { color: var(--hud-text-2); font-size: var(--hud-fs-m); }
/* the card (R1 You, R2 all cards): glass fill with an accent wash at the top, the lit top edge, a chevron, a rule under an open header */
.rpgc .rpgc-sec { position: relative; border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-card);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, linear-gradient(180deg, color-mix(in srgb, var(--hud-accent) 7%, transparent), transparent 56px) border-box, var(--hud-glass);
  box-shadow: 0 -1px 12px -7px var(--hud-glow), var(--hud-shadow); }
.rpgc .rpgc-sec > summary { list-style: none; cursor: pointer; display: flex; align-items: center; flex-wrap: wrap; min-height: 48px; padding: var(--hud-s2) var(--hud-s4); gap: var(--hud-s2) var(--hud-s3);
  font-size: var(--hud-fs-l); font-weight: var(--hud-w-bold); color: var(--hud-text); border-radius: var(--hud-r-card) var(--hud-r-card) 0 0; }
.rpgc-sec > summary::-webkit-details-marker { display: none; }
.rpgc .rpgc-sec > summary::before { content: ''; flex: none; width: 0; height: 0; border-left: 5px solid transparent; border-right: 5px solid transparent; border-top: 7px solid var(--hud-text-2);
  transform: rotate(-90deg); transition: transform var(--hud-fast); }
.rpgc .rpgc-sec[open] > summary::before { transform: none; }
.rpgc .rpgc-sec[open] > summary { border-bottom: var(--hud-bw) solid var(--hud-line-soft); }
/* the title keeps its line beside the marker (and a Settings icon): never wider than what the line has left, so a long title
   wraps there instead of dropping below the marker (QA-2) */
.rpgc .rpgc-sec > summary > .rpgc-sec-title { min-width: 0; max-width: calc(100% - 10px - var(--hud-s3)); overflow-wrap: break-word; }
.rpgc .rpgc-sec > summary > .rpgc-sico + .rpgc-sec-title { max-width: calc(100% - 10px - 28px - 2 * var(--hud-s3)); }
/* the summary's extra wraps under the title when it does not fit (no ellipsis) */
.rpgc .rpgc-sec > summary .rpgc-sum-extra { margin-left: auto; font-size: var(--hud-fs-m); font-weight: var(--hud-w-regular); color: var(--hud-text-2); text-align: right; min-width: 0; overflow-wrap: break-word; }
.rpgc .rpgc-sec.alarm > summary .rpgc-sum-extra { color: var(--hud-danger-text); }
/* a card's body is the size container: layouts inside a card follow the card's width (drawer, wide window column,
   floating panel), not the screen's (UI-4 group C) */
.rpgc .rpgc-body { padding: var(--hud-s3) var(--hud-s3) var(--hud-s4); display: flex; flex-direction: column; gap: var(--hud-s3); container-type: inline-size; }
/* the inset panel: a glass box inside a card; a heading that opens it becomes its header strip. Generic here (a set that starts
   with a heading, a nested fold); each panel gives its own boxes this look in its own rules (contract §b1). */
.rpgc .rpgc-body > .rpgc-set:has(> h4:first-child, > h5:first-child), .rpgc .rpgc-body > .rpgc-subdet {
  border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); padding: var(--hud-s3);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc .rpgc-body > .rpgc-set:has(> h4:first-child, > h5:first-child) > :is(h4, h5):first-child {
  margin: calc(var(--hud-s1) * -1) calc(var(--hud-s3) * -1) var(--hud-s1); padding: 0 var(--hud-s3) var(--hud-s2); border-bottom: var(--hud-bw) solid var(--hud-line-soft);
  font-size: var(--hud-fs-m); font-weight: var(--hud-w-bold); color: var(--hud-text); text-transform: none; letter-spacing: 0; }
/* a fold placed in a card (a details straight in its body): its summary is the panel's header strip (R2 phone, quests "Paid off");
   a fold inside another box (a person card, a power) takes that box's look, set by its panel */
.rpgc .rpgc-body > details:is(.rpgc-subdet, [data-open-key]):not(.rpgc-sec) { padding: 0; }
.rpgc .rpgc-body > details:is(.rpgc-subdet, [data-open-key]):not(.rpgc-sec) > summary {
  min-height: 44px; padding: var(--hud-s2) var(--hud-s3); margin: 0; display: flex; align-items: center; gap: var(--hud-s2); color: var(--hud-text); font-size: var(--hud-fs-m); font-weight: var(--hud-w-medium);
  background: color-mix(in srgb, var(--hud-accent) 6%, transparent); border-radius: var(--hud-r-panel) var(--hud-r-panel) 0 0; list-style: none; cursor: pointer; }
.rpgc .rpgc-body > details:is(.rpgc-subdet, [data-open-key]):not(.rpgc-sec)[open] > summary { border-bottom: var(--hud-bw) solid var(--hud-line-soft); }
.rpgc .rpgc-body > details:is(.rpgc-subdet, [data-open-key]):not(.rpgc-sec) > :not(summary) { margin-left: var(--hud-s3); margin-right: var(--hud-s3); }
.rpgc .rpgc-body > details:is(.rpgc-subdet, [data-open-key]):not(.rpgc-sec) > :last-child:not(summary) { margin-bottom: var(--hud-s3); }
.rpgc .rpgc-body > details:is(.rpgc-subdet, [data-open-key]):not(.rpgc-sec) > :nth-child(2) { margin-top: var(--hud-s2); }
/* every fold that is not a card: a small chevron instead of the browser's marker (Chromium draws it as ::marker, WebKit as
   ::-webkit-details-marker); the chevron is an inline block, so it turns in a summary that is not a flex row too (QA-2) */
.rpgc details:not(.rpgc-sec) > summary { list-style: none; }
.rpgc details:not(.rpgc-sec) > summary::-webkit-details-marker { display: none; }
.rpgc details:not(.rpgc-sec):not(.rpgc-spell) > summary::before { content: ''; display: inline-block; vertical-align: middle; flex: none; width: 0; height: 0; border-left: 4px solid transparent; border-right: 4px solid transparent; border-top: 6px solid var(--hud-text-2);
  transform: rotate(-90deg); transition: transform var(--hud-fast); margin-right: 2px; }
.rpgc details:not(.rpgc-sec):not(.rpgc-spell)[open] > summary::before { transform: none; }
.rpgc-edit { border-radius: 4px; padding: 0 2px; min-width: 1ch; display: inline-block; white-space: pre-wrap; word-break: break-word; }
.rpgc-edit:hover { background: var(--hud-field); }
.rpgc-edit:empty::before { content: attr(data-ph); color: var(--hud-text-3); font-size: var(--hud-fs-s); font-style: normal; }
.rpgc-who { display: flex; align-items: center; flex-wrap: wrap; gap: var(--hud-s2); font-size: var(--hud-fs-l); font-weight: var(--hud-w-bold); }
.rpgc-who .rpgc-mood { font-size: 20px; }
.rpgc-who .rpgc-lvl { margin-left: auto; font-size: var(--hud-fs-s); font-weight: var(--hud-w-regular); color: var(--hud-text-2); display: flex; gap: var(--hud-s1); align-items: center; }
.rpgc-stat { display: grid; grid-template-columns: minmax(64px, 30%) 1fr auto; gap: var(--hud-s2); align-items: center; }
.rpgc .rpgc-stat-name { color: var(--hud-text-2); font-size: var(--hud-fs-s); min-width: 0; white-space: normal; overflow-wrap: break-word; }   /* no truncation: it wraps (was ellipsis) */
.rpgc .rpgc-bar { position: relative; height: 12px; border-radius: 0; overflow: visible; background: linear-gradient(var(--hud-track), var(--hud-track)) center / 100% var(--hud-meter) no-repeat; }
.rpgc .rpgc-bar > i { position: relative; display: block; height: var(--hud-meter); margin-top: calc((12px - var(--hud-meter)) / 2); border-radius: 2px; background: var(--hud-accent);
  box-shadow: 0 0 8px var(--hud-glow); transition: width .35s ease, background-color .35s ease; }
.rpgc .rpgc-bar > i::after { content: ''; position: absolute; right: calc(var(--hud-dot) / -2); top: 50%; width: var(--hud-dot); height: var(--hud-dot); margin-top: calc(var(--hud-dot) / -2);
  border-radius: 50%; background: #fff; box-shadow: 0 0 0 2px var(--bar-c, var(--hud-accent)), 0 0 10px var(--bar-c, var(--hud-glow)); }
.rpgc-stat-val { font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; font-size: var(--hud-fs-s); color: var(--hud-text); min-width: 42px; text-align: right; }
.rpgc-kv { display: grid; grid-template-columns: fit-content(32%) minmax(0, 1fr); gap: var(--hud-s1) var(--hud-s2); }
.rpgc-kv > .k { color: var(--hud-text-2); font-size: var(--hud-fs-s); padding-top: 1px; overflow-wrap: break-word; max-width: max(10em, 32cqi); }
/* the small text button, also on a surface outside the panel root (the floating panel's bar); the token scope of 005 */
:is(.rpgc, .rpgc-wide-box, .rpgc-wide-back, .rpgc-float, .rpgc-launch, .rpgc-longhint) .rpgc-mini { appearance: none; border: 0; background: none; cursor: pointer; font: inherit; line-height: 1; color: var(--hud-text-2); font-size: var(--hud-fs-m); padding: 0 var(--hud-s1); border-radius: 4px; }
:is(.rpgc, .rpgc-wide-box, .rpgc-wide-back, .rpgc-float, .rpgc-launch, .rpgc-longhint) .rpgc-mini:hover { color: var(--hud-text); }
:is(.rpgc, .rpgc-wide-box, .rpgc-wide-back, .rpgc-float, .rpgc-launch, .rpgc-longhint) .rpgc-mini.on { color: var(--hud-accent-text); border: 0; }
.rpgc-dice { display: flex; gap: var(--hud-s2); align-items: center; flex-wrap: wrap; }
.rpgc-dice input { width: 52px; }
.rpgc :is(input[type=text], input[type=search], input[type=number], select, textarea) { max-width: 100%; font: inherit; font-size: var(--hud-fs-m); color: var(--hud-text);
  border: var(--hud-bw) solid var(--hud-line-field); border-radius: var(--hud-r-ctl); background-color: var(--hud-field); box-shadow: inset 0 1px 3px rgba(0, 0, 0, .3); }
.rpgc :is(input[type=text], input[type=search], input[type=number], select) { min-height: var(--hud-ctl-h); padding-top: 0; padding-bottom: 0; padding-left: 10px; }
.rpgc :is(input[type=text], input[type=search], input[type=number]) { padding-right: 10px; }
.rpgc :is(input, textarea)::placeholder { color: var(--hud-text-3); opacity: 1; }
.rpgc :is(input[type=text], input[type=search], input[type=number], select, textarea):focus, .rpgc :is(input, select, textarea):focus-visible { outline: none; border-color: var(--hud-accent); box-shadow: 0 0 0 1px var(--hud-accent), 0 0 12px -2px var(--hud-glow); }
.rpgc :is(input, textarea)[aria-invalid="true"] { border-color: var(--hud-danger); box-shadow: 0 0 0 1px var(--hud-danger); }
/* WebKit paints a select's text at the length of its longest option, past the select's own box, which made the whole
   panel 200-500px wider than the screen (UI4-39); the select's painting stays inside its box */
.rpgc select { contain: paint; appearance: none; -webkit-appearance: none; padding-right: 32px; cursor: pointer;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%23b7c6d5' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-position: right 12px center; background-size: 12px 8px; background-repeat: no-repeat; }
.rpgc textarea { width: 100%; min-height: 7.5em; resize: vertical; padding: var(--hud-s2) var(--hud-s3); line-height: var(--hud-lh); }   /* a long placeholder (the fight setup) shows whole */
.rpgc-scene { display: grid; grid-template-columns: 1fr 1fr; gap: var(--hud-s2); }
.rpgc-scene .cell { display: flex; flex-direction: column; gap: 1px; min-width: 0; overflow-wrap: break-word; }
.rpgc-scene .cell.wide { grid-column: 1 / -1; }
.rpgc-scene .lbl { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); }
.rpgc-scene .weather { font-size: 18px; }
.rpgc-list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 3px; }
.rpgc-list li { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 6px; }
.rpgc-list li .grow { flex: 1 1 9em; min-width: 0; overflow-wrap: break-word; }
.rpgc-list li .qty { color: var(--hud-text-2); font-variant-numeric: tabular-nums; }
.rpgc-add { display: flex; gap: var(--hud-s2); flex-wrap: wrap; }
.rpgc-add input { flex: 1 1 15em; min-width: min(100%, 15em); }
.rpgc :is(.rpgc-add, .rpgc-row) > :is(input[type=text], input[type=search]) ~ :is(.rpgc-btn:not(.primary), .rpgc-mini) {
  min-height: var(--hud-ctl-h); padding: 0 var(--hud-s4); border: var(--hud-bw) solid var(--hud-accent); border-radius: var(--hud-r-ctl); color: var(--hud-text); font-weight: var(--hud-w-bold); font-size: var(--hud-fs-m);
  background: color-mix(in srgb, var(--hud-accent) 26%, var(--hud-glass)); box-shadow: 0 0 12px -3px var(--hud-glow), inset 0 1px 0 rgba(255, 255, 255, .14); display: inline-flex; align-items: center; justify-content: center; }
/* UI-5: a field that shares a row with a button is never narrower than its placeholder needs (the longest of these is about 24 characters,
   about 15em with the field's 10px padding): it takes the room, and when the row is too narrow the button wraps below it instead of the field shrinking
   until its placeholder is cut ("Add a party memb"). The floors are in em, so they follow the text size (14px, and 16px on touch screens). */
.rpgc-char { border-top: var(--hud-bw) solid var(--hud-line); padding-top: 8px; display: flex; flex-direction: column; gap: 5px; }
.rpgc-char:first-child { border-top: 0; padding-top: 0; }
.rpgc-char-head { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2); }   /* too narrow for one line (a phone), the controls go under the name */
.rpgc-char-head .emo { font-size: 22px; }
.rpgc-char-head .name { font-weight: var(--hud-w-bold); font-size: var(--hud-fs-l); }
/* the name and the relationship break between words only, so a squeezed head no longer read "Relatio|nship" (task 75); a word too long for the card still breaks */
.rpgc-char-head > .rpgc-edit, .rpgc-char-head .rpgc-rel > .rpgc-edit { word-break: normal; overflow-wrap: break-word; min-width: 0; }
.rpgc-rel { margin-left: auto; font-size: var(--hud-fs-s); color: var(--hud-text-2); display: flex; align-items: center; gap: 3px; }
.rpgc-thought { font-style: italic; border-left: 2px solid var(--hud-accent); padding: 2px 0 2px var(--hud-s2); color: var(--hud-text); }
.rpgc-tabs { display: flex; gap: var(--hud-s2); flex-wrap: wrap; }
.rpgc .rpgc-tabs .rpgc-btn.on { border-color: var(--hud-accent); color: var(--hud-accent-text); background: var(--hud-accent-soft); }
.rpgc-loc { font-size: var(--hud-fs-s); font-weight: var(--hud-w-bold); margin-top: var(--hud-s1); display: flex; gap: var(--hud-s2); align-items: center; flex-wrap: wrap; }
.rpgc-quest-main { font-weight: 600; }
.rpgc-set { display: flex; flex-direction: column; gap: var(--hud-s2); }
.rpgc-row { display: flex; align-items: center; gap: var(--hud-s2); flex-wrap: wrap; }
.rpgc-row > label { display: flex; align-items: center; gap: 6px; cursor: pointer; }
.rpgc .rpgc-row .lbl { min-width: 110px; color: var(--hud-text-2); font-size: var(--hud-fs-m); }
/* in a row that wraps, a text field shrinks before the button that goes with it drops below it, and a checkbox's words
   wrap beside the checkbox instead of moving to a line of their own (UI4-44) */
.rpgc-row > input[type=text]:has(+ button) { flex: 1 1 15em; min-width: min(100%, 15em); }
/* the exception: a person's bond field shows the current bond as its hint (data, often longer than any field), so it keeps its "Set" on its line (UI-4 group J) */
.rpgc-person .rpgc-row > input[type=text]:has(+ button) { flex: 1 1 8em; min-width: 0; }
label.rpgc-row > span { flex: 1 1 8em; min-width: 0; }
.rpgc-cfg-item { display: flex; flex-wrap: wrap; gap: var(--hud-s2); align-items: center; }
.rpgc-cfg-item input[type=text] { flex: 1 1 16em; min-width: min(100%, 16em); }   /* UI-5 floor; the ✕ wraps under the field on a narrow phone (task 64, MOB-17 with the Glass HUD type) */
.rpgc-cfg-item input.num { width: 72px; flex: none; padding: 0 var(--hud-s1); text-align: center; }
.rpgc h4, .rpgc h5 { margin: var(--hud-s1) 0 0; font-size: var(--hud-fs-m); font-weight: var(--hud-w-bold); color: var(--hud-text); }
.rpgc input[type=color] { width: 34px; height: 22px; padding: 0 2px; border: var(--hud-bw) solid var(--hud-line-field); border-radius: var(--hud-r-ctl); background: none; cursor: pointer; }
.rpgc input[type=checkbox] { appearance: none; -webkit-appearance: none; width: 20px; height: 20px; flex: none; margin: 0 var(--hud-s1) 0 0; border: 1.5px solid var(--hud-line-field); border-radius: 5px;
  background: var(--hud-field); display: inline-grid; place-content: center; cursor: pointer; vertical-align: middle; }
.rpgc input[type=checkbox]:checked { border-color: var(--hud-accent); box-shadow: 0 0 10px -2px var(--hud-glow);
  background: var(--hud-strong) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.5 8.5l3 3 6-7' fill='none' stroke='%23fff' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / 14px no-repeat; }
.rpgc input[type=checkbox]:focus-visible { outline: 2px solid var(--hud-accent); outline-offset: 2px; }
/* empty states (M3, R2-empty-states): an inset panel with no outline colour, a 40px line icon in a soft accent, the line under it */
.rpgc .rpgc-empty { display: flex; flex-direction: column; align-items: center; gap: var(--hud-s2); padding: var(--hud-s5) var(--hud-s4); text-align: center; color: var(--hud-text-2);
  border: var(--hud-bw) solid var(--hud-line-soft); border-top-color: transparent; border-radius: var(--hud-r-panel);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, color-mix(in srgb, var(--hud-accent) 4%, var(--hud-glass)); }
.rpgc .rpgc-empty .ico { flex: none; width: 40px; height: 40px; color: color-mix(in srgb, var(--hud-accent-text) 70%, var(--hud-text)); filter: drop-shadow(0 0 6px var(--hud-glow)); }
/* light Glass HUD (Paper, Parchment): only what the tokens cannot say */
.rpgc:is(.theme-paper, .theme-parchment) { background: linear-gradient(180deg, color-mix(in srgb, var(--hud-accent) 5%, var(--hud-bg)), var(--hud-bg)); }
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-sec { box-shadow: 0 -1px 8px -6px var(--hud-glow), var(--hud-shadow); }
.rpgc:is(.theme-paper, .theme-parchment) :is(input[type=text], input[type=search], input[type=number], select, textarea):not(:focus) { box-shadow: inset 0 1px 2px rgba(40, 30, 10, .12); }
.rpgc.theme-paper select { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%2333465c' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); }
.rpgc.theme-parchment select { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%235a3d1c' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); }
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-bar > i::after { background: var(--hud-glass); }
/* R2-light-1/2: the button beside a field is the solid primary fill on paper */
.rpgc:is(.theme-paper, .theme-parchment) :is(.rpgc-add, .rpgc-row) > :is(input[type=text], input[type=search]) ~ :is(.rpgc-btn:not(.primary), .rpgc-mini) { background: var(--hud-strong); color: var(--hud-on-strong); border-color: var(--hud-strong); }
/* the narrowest cards (Galaxy S8, iPhone SE at 125%): inset panels and fields give 2-4px of side padding back to the text */
@container (max-width: 21.33em) {
  .rpgc .rpgc-body > .rpgc-set:has(> h4:first-child, > h5:first-child), .rpgc .rpgc-body > .rpgc-subdet { padding-left: var(--hud-s2); padding-right: var(--hud-s2); }
  .rpgc .rpgc-body > .rpgc-set:has(> h4:first-child, > h5:first-child) > :is(h4, h5):first-child { margin-left: calc(var(--hud-s2) * -1); margin-right: calc(var(--hud-s2) * -1); padding-left: var(--hud-s2); padding-right: var(--hud-s2); }
  .rpgc :is(input[type=text], input[type=search]) { padding: 0 var(--hud-s2); }
}
.rpgc-lock { appearance: none; border: 0; background: none; padding: 0 2px; margin: 0 2px 0 0; cursor: pointer; color: var(--hud-text-3); opacity: .55; vertical-align: -2px; line-height: 1; }
.rpgc-lock:hover { opacity: 1; }
.rpgc-lock.on { color: var(--hud-accent, #7aa2f7); opacity: 1; }
.rpgc-story { display: flex; gap: 6px; flex-wrap: wrap; }
.rpgc-imm { border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); padding: var(--hud-s3); display: flex; flex-direction: column; gap: 6px;
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc-imm.live { border-color: color-mix(in srgb, var(--hud-danger) 60%, var(--hud-line)); box-shadow: 0 0 16px -8px var(--hud-danger); }
.rpgc-imm-head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.rpgc-imm-head b { flex: 1 1 8em; min-width: 0; font-size: var(--hud-fs-l); overflow-wrap: break-word; }
.rpgc-imm-env { font-size: var(--hud-fs-s); font-style: italic; color: var(--hud-text-2); }
.rpgc-imm-side { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); text-transform: uppercase; letter-spacing: var(--hud-caps-track); color: var(--hud-text-2); margin-top: var(--hud-s1); }
.rpgc-imm-c { display: flex; flex-direction: column; gap: 3px; padding: var(--hud-s2) 0; border-top: var(--hud-bw) solid var(--hud-line-soft); }
.rpgc-imm-c.down { opacity: .6; }
.rpgc-imm-name { display: flex; gap: 6px; align-items: baseline; flex-wrap: wrap; }
.rpgc-imm-name b { font-size: var(--hud-fs-m); overflow-wrap: break-word; min-width: 0; }
.rpgc-imm-name span.tag { font-size: var(--hud-fs-xs); border: var(--hud-bw) solid var(--hud-line-field); border-radius: var(--hud-r-pill); padding: 0 var(--hud-s2); color: var(--hud-text-2); }
.rpgc-imm-name span.tag.down { border-color: var(--hud-danger); color: var(--hud-danger-text); background: var(--hud-danger-soft); }
.rpgc-imm-note { font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc-imm-pool { display: grid; grid-template-columns: 64px minmax(0, 1fr) auto; gap: var(--hud-s2); align-items: center; font-size: var(--hud-fs-m); }
.rpgc-imm-pool > span:first-child { min-width: 0; overflow-wrap: break-word; }
.rpgc-imm-pool .val { font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; font-size: var(--hud-fs-m); text-align: right; background: none; border: 0; color: var(--hud-text); padding: 0; cursor: pointer; }
.rpgc-imm-pool .val[disabled] { cursor: default; color: var(--hud-text); opacity: 1; }
.rpgc-imm-pool .band { grid-column: 2 / 4; font-size: var(--hud-fs-s); color: var(--hud-text-2); margin-top: -2px; }
.rpgc-imm-src { font-size: var(--hud-fs-xs); border: var(--hud-bw) solid currentColor; border-radius: 3px; padding: 0 4px; margin-left: var(--hud-s1); color: var(--hud-text-2); }
.rpgc-imm-chg { font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc-imm-chips { display: flex; flex-wrap: wrap; gap: var(--hud-s1); }
.rpgc-imm-chips span { font-size: var(--hud-fs-xs); border: var(--hud-bw) solid var(--hud-line-field); border-radius: var(--hud-r-pill); padding: 0 var(--hud-s2); color: var(--hud-text-2); }
.rpgc-imm-fx { display: flex; flex-wrap: wrap; gap: var(--hud-s1); margin-top: 1px; }
.rpgc-imm-fx span { font-size: var(--hud-fs-s); border-radius: var(--hud-r-pill); padding: 0 var(--hud-s2); background: var(--hud-warn-soft); color: var(--hud-warn-text); }
.rpgc-imm-fx span.new { box-shadow: inset 0 0 0 1px var(--hud-warn); }
.rpgc-imm-did { font-size: var(--hud-fs-s); font-style: italic; color: var(--hud-text-2); }
.rpgc-imm-tell { font-size: var(--hud-fs-xs); color: var(--hud-warn-text); }
.rpgc-imm-intel { display: flex; flex-direction: column; gap: var(--hud-s1); font-size: var(--hud-fs-s); }
.rpgc-imm-intel button { text-align: left; background: color-mix(in srgb, var(--hud-accent) 6%, transparent); border: var(--hud-bw) dashed var(--hud-line-field); border-radius: var(--hud-r-ctl); color: var(--hud-text); font: inherit; font-size: var(--hud-fs-s); padding: 2px var(--hud-s2); cursor: pointer; }
.rpgc-imm-intel button.on { border-style: solid; border-color: var(--hud-accent); color: var(--hud-accent-text); background: var(--hud-accent-soft); box-shadow: 0 0 8px -3px var(--hud-glow); }
.rpgc-imm-intel em { font-style: normal; color: var(--hud-text-2); }
.rpgc-imm-intel button.on, .rpgc-mini.on { border: 1px solid #5b8def; color: #8fb0f5; }
.rpgc-imm-intel button:focus-visible, .rpgc-imm-pool .val:focus-visible { outline: 2px solid var(--hud-accent); outline-offset: 1px; }
.rpgc-imm-flag { font-size: var(--hud-fs-s); display: flex; gap: var(--hud-s2); align-items: center; flex-wrap: wrap; padding: var(--hud-s1) var(--hud-s2); border-radius: var(--hud-r-ctl); background: var(--hud-accent-soft); }
.rpgc-imm-dice { font-size: var(--hud-fs-s); font-variant-numeric: tabular-nums; color: var(--hud-text-2); }
.rpgc-imm-log summary { font-size: var(--hud-fs-s); cursor: pointer; color: var(--hud-text-2); }
.rpgc-imm-log ol { margin: var(--hud-s1) 0 0 18px; padding: 0; font-size: var(--hud-fs-s); display: flex; flex-direction: column; gap: 2px; }
.rpgc-imm-pool .val.editing input { width: 88px; padding: 0 var(--hud-s1); text-align: center; }
.rpgc-chooser { display: flex; flex-direction: column; gap: var(--hud-s3); padding: var(--hud-s3); }
.rpgc select option, .rpgc select optgroup { background-color: var(--hud-bg-2); color: var(--hud-text); }
.rpgc .rpgc-top .rpgc-panelsel { max-width: 100%; }
.rpgc-dnd-roller { display: flex; flex-direction: column; gap: var(--hud-s2); }
.rpgc-dnd-roll { display: flex; flex-wrap: wrap; gap: var(--hud-s2); align-items: center; }
.rpgc-dnd-roll select { max-width: 100%; }
.rpgc-dnd-num { display: inline-flex; align-items: center; gap: var(--hud-s1); font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc-dnd-num input, .rpgc-dnd-roll .rpgc-dice input { width: 56px; }
/* number fields keep room for their digits with the shared 10px field padding (glass.css; task 64, by main's ruling) */
.rpgc :is(.rpgc-dnd-num input, input.rpgc-dnd-num, .rpgc-dice input) { padding: 0 4px; min-width: 64px; text-align: center; }
.rpgc-dnd-result { display: flex; flex-wrap: wrap; gap: var(--hud-s2); align-items: baseline; font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; font-size: var(--hud-fs-m); }
.rpgc-dnd-result b { font-size: 20px; }
.rpgc-dnd-abils { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 86px), 1fr)); gap: var(--hud-s2); }
.rpgc-dnd-abil { border: var(--hud-bw) solid var(--hud-line-field); border-radius: var(--hud-r-ctl); background: var(--hud-glass-2); padding: var(--hud-s1) var(--hud-s2); display: flex; flex-direction: column; align-items: center; gap: 2px; }
.rpgc-dnd-abil.hud { border-style: dashed; }
.rpgc-dnd-abil .ab { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); color: var(--hud-text-2); }
.rpgc-dnd-abil .mod { font-family: var(--hud-mono); font-size: 18px; font-weight: var(--hud-w-bold); font-variant-numeric: tabular-nums slashed-zero; }
.rpgc-dnd-abil .score { display: flex; align-items: center; gap: var(--hud-s1); font-size: var(--hud-fs-s); font-variant-numeric: tabular-nums slashed-zero; }
.rpgc-dnd-abil label { font-size: var(--hud-fs-xs); display: flex; gap: var(--hud-s1); align-items: center; color: var(--hud-text-2); }
.rpgc-dnd-skillbox > summary { font-size: var(--hud-fs-m); cursor: pointer; }
.rpgc-dnd-skills { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 168px), 1fr)); gap: var(--hud-s1) var(--hud-s3); font-size: var(--hud-fs-m); margin-top: var(--hud-s1); }
.rpgc-dnd-skill { display: flex; align-items: center; gap: var(--hud-s2); }
.rpgc-dnd-skill .nm { flex: 1; min-width: 0; overflow-wrap: break-word; }
.rpgc-dnd-skill .nm .ab { font-size: var(--hud-fs-xs); color: var(--hud-text-2); }
.rpgc-dnd-skill .md { min-width: 32px; text-align: right; font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; }
.rpgc-dnd-skill button { min-width: 48px; font-size: var(--hud-fs-xs); }
.rpgc-dnd-skill button.p1 { border-color: var(--hud-accent); }
.rpgc-dnd-skill button.p2 { border-color: var(--hud-warn); }
.rpgc-psub { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 6px; padding-top: 5px; border-top: var(--hud-bw) solid var(--hud-line-soft); }
.rpgc-psub .gt { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); margin-right: auto; }
.rpgc-pcard.sub { margin: 0; }   /* the party card inside a person's card stays its own inset panel with its accent edge (R2 people-2) */
.rpgc-char.sub { border: 0; padding: 0; margin: 0; background: none; box-shadow: none; }
.rpgc-chapter { border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); padding: var(--hud-s2) var(--hud-s3); }
.rpgc-chapter > summary { cursor: pointer; display: flex; flex-wrap: wrap; gap: var(--hud-s2); align-items: baseline; overflow-wrap: anywhere; }
.rpgc-chapter.loop { border-left: 3px solid var(--hud-accent-2); }
.rpgc-chapter.arc { border-left: 3px solid var(--hud-accent); }
.rpgc-chapter.day { border-left: 3px solid var(--hud-warn); }
.rpgc-chapter.unsummarised > summary b { color: var(--hud-text-2); }
.rpgc-chsum { white-space: pre-wrap; overflow-wrap: anywhere; font-size: var(--hud-fs-m); line-height: 1.5; margin: var(--hud-s2) 0; }
.rpgc-knowledge ul, .rpgc-chapter ul { margin: var(--hud-s1) 0 var(--hud-s1) 18px; padding: 0; font-size: var(--hud-fs-m); }
.rpgc-knowledge li { display: flex; gap: var(--hud-s2); align-items: baseline; }
.rpgc-wgrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 90px), 1fr)); gap: var(--hud-s2); }
.rpgc-wstat { display: flex; flex-direction: column; align-items: center; text-align: center; min-width: 0; border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); padding: var(--hud-s2);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc-wstat b { font-size: 20px; font-variant-numeric: tabular-nums; color: var(--hud-text); }
.rpgc-wstat span { font-size: var(--hud-fs-s); color: var(--hud-text-2); text-transform: none; overflow-wrap: break-word; }
.rpgc .rpgc-wrow { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2) var(--hud-s3); font-size: var(--hud-fs-m); overflow-wrap: anywhere; }
.rpgc .rpgc-wrow .lbl { min-width: 88px; color: var(--hud-text-2); }
.rpgc .rpgc-wrow .val { color: var(--hud-text); font-size: var(--hud-fs-s); font-variant-numeric: tabular-nums; }
.rpgc-wrow > .rpgc-bar { flex: 1; min-width: 80px; }
.rpgc .rpgc-wrow.mine .lbl { color: var(--hud-text); font-weight: 600; }
.rpgc-wability { border-left: 2px solid var(--hud-line-field); padding-left: var(--hud-s2); }
.rpgc-wlore { margin: 2px 0 0; font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc .rpgc-wlist { margin: 4px 0 0 18px; padding: 0; font-size: var(--hud-fs-m); display: flex; flex-direction: column; gap: var(--hud-s1); }
.rpgc-wlist li.followed { opacity: .75; } .rpgc-wlist li.ignored { opacity: .6; text-decoration: line-through; }
.rpgc :is(.rpgc-ladder, .rpgc-pips) { display: inline-flex; gap: 3px; }
.rpgc :is(.rpgc-ladder i, .rpgc-pips i) { width: var(--hud-pip-w); height: var(--hud-pip-h); border-radius: 3px; background: color-mix(in srgb, var(--hud-text) 16%, transparent); box-shadow: none; }
.rpgc .rpgc-ladder i.on, .rpgc .rpgc-pips i.on { background: var(--hud-warn); box-shadow: 0 0 6px color-mix(in srgb, var(--hud-warn) 60%, transparent); }
.rpgc .rpgc-ladder > i.on.top, .rpgc .rpgc-ladder.party > i.on.hot { background: var(--hud-danger); box-shadow: 0 0 6px color-mix(in srgb, var(--hud-danger) 60%, transparent); }
.rpgc .rpgc-ladder.rec > i.on, .rpgc .rpgc-ladder.party > i.on.good { background: var(--hud-ok); }
.rpgc-karma { position: relative; flex: 1; min-width: 100px; height: 6px; border-radius: 3px; background: linear-gradient(90deg, #7a1f2b, #555 50%, #d8c27a); }
.rpgc-karma i { position: absolute; top: -3px; width: 3px; height: 12px; margin-left: -1px; background: var(--hud-text); border-radius: 1px; }
.rpgc-decree { border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); padding: var(--hud-s3);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); display: flex; flex-direction: column; gap: var(--hud-s1); }
.rpgc-decree.urgent { border-color: var(--hud-danger); box-shadow: 0 0 12px -6px var(--hud-danger); }
.rpgc-checklist { list-style: none; margin: 0; padding: 0; font-size: var(--hud-fs-s); display: flex; flex-direction: column; gap: 2px; overflow-wrap: anywhere; }
.rpgc-checklist li.met { color: var(--hud-text-2); } .rpgc-checklist li.active { font-weight: var(--hud-w-bold); }
.rpgc-hud-block.pointer { color: var(--hud-text-2); font-style: italic; }
.rpgc-soul { font-size: 16px; line-height: 1; }
.rpgc-savestar { color: #ffe600; }
.rpgc-ember { color: #e07b39; }
.rpgc-wstat.ready b { color: var(--hud-accent-text); }
.rpgc-plotnow { font-size: var(--hud-fs-m); line-height: var(--hud-lh); margin: 2px 0 var(--hud-s2); }
.rpgc-threads { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--hud-s1); font-size: var(--hud-fs-s); }
.rpgc-threads li.resolved { color: var(--hud-text-2); }
.rpgc-checklist li.failed { color: var(--hud-text-3); text-decoration: line-through; }
.rpgc-checklist.mine li { display: flex; align-items: center; gap: var(--hud-s2); }
.rpgc-imm-name .tag.mercy { border-color: var(--hud-warn); color: var(--hud-warn-text); }
.rpgc-imm-name .tag.spared { border-color: var(--hud-warn); background: var(--hud-warn-soft); color: var(--hud-warn-text); font-weight: var(--hud-w-bold); }
.rpgc-injuries { display: flex; flex-direction: column; gap: var(--hud-s2); }
.rpgc .rpgc-injury { display: flex; flex-direction: column; gap: var(--hud-s1); border: var(--hud-bw) solid var(--hud-line); border-left: 3px solid var(--hud-line-field); border-radius: var(--hud-r-ctl); background: var(--hud-glass-2); padding: var(--hud-s2) var(--hud-s3); }
.rpgc .rpgc-injury.moderate { border-left-color: var(--hud-warn); } .rpgc .rpgc-injury.severe { border-left-color: color-mix(in srgb, var(--hud-warn) 45%, var(--hud-danger)); } .rpgc .rpgc-injury.critical { border-left-color: var(--hud-danger); }
.rpgc-injury.scar { opacity: .75; } .rpgc-chip.perm { background: color-mix(in srgb, var(--hud-text) 18%, transparent); }
.rpgc .rpgc-injury.treated { border-left-color: var(--hud-ok); }
.rpgc-chip.crit { font-weight: 700; }
.rpgc-tells { font-style: italic; color: var(--hud-text-2); }
.rpgc-diag { font-family: var(--hud-mono); font-size: var(--hud-fs-xs); word-break: break-word; }
.rpgc-arc0 { position: relative; height: 8px; border-radius: 4px; margin: 6px 0; background: linear-gradient(90deg, #3a5a8a, #6b2a3a 50%, #2a2a2a); }
.rpgc-arc0 i { position: absolute; top: -4px; width: 4px; height: 16px; margin-left: -2px; border-radius: 2px; background: var(--hud-text); }
.rpgc-arc0 .mark { position: absolute; top: 0; width: 1px; height: 8px; background: rgba(255,255,255,.55); }
.rpgc-wlist li.past { opacity: .6; }
.rpgc .rpgc-wrow.legendary .lbl { color: var(--hud-warn-text); }
.rpgc-spells > summary { cursor: pointer; list-style: none; }
.rpgc-spells > summary::-webkit-details-marker { display: none; }
.rpgc-spells .next { color: var(--hud-text-2); }
.rpgc-chapter.month { border-left: 3px solid var(--hud-ok); }
.rpgc .rpgc-btn.rpgc-choice { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; text-align: left; min-height: 64px; padding: var(--hud-s3) var(--hud-s4); white-space: normal;
  border-color: var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc .rpgc-btn.rpgc-choice b { font-size: var(--hud-fs-l); }
.rpgc .rpgc-btn.rpgc-choice span { font-size: var(--hud-fs-m); color: var(--hud-text-2); font-weight: var(--hud-w-regular); }
.rpgc-story .rpgc-btn { flex: 1 1 auto; }
.rpgc-enc { padding: var(--hud-s3); }
.rpgc-enc-stage { border-radius: var(--hud-r-panel); padding: 0; display: flex; flex-direction: column; gap: var(--hud-s3); }
.rpgc-enc-env { font-size: var(--hud-fs-s); color: var(--hud-text-2); font-style: italic; }
.rpgc-enc-side h4 { margin: 0 0 var(--hud-s1); }
.rpgc-enc-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr)); gap: var(--hud-s2); }
.rpgc-fighter { border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); padding: var(--hud-s2) var(--hud-s3); display: flex; flex-direction: column; gap: var(--hud-s1);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); min-width: 0; }
.rpgc-fighter.down { opacity: .6; }
.rpgc-fighter-head { display: flex; align-items: center; flex-wrap: wrap; gap: var(--hud-s2); font-weight: var(--hud-w-bold); min-width: 0; overflow-wrap: break-word; }
.rpgc-fighter-head .sprite { font-size: 20px; line-height: 1; }
.rpgc-fighter-head .you { margin-left: auto; font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); color: var(--hud-accent-text); text-transform: uppercase; letter-spacing: var(--hud-caps-track); }
.rpgc-fighter .hp { font-size: var(--hud-fs-s); color: var(--hud-text-2); font-variant-numeric: tabular-nums; }
.rpgc-fighter .desc { font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc-chips { display: flex; flex-wrap: wrap; gap: 3px; min-width: 0; }
/* ── Body & Health 2 (design contract "Design 2", Wave 4B base commit): the tones and the HUD icons that 012-icons.js draws.
   The rest of the Design 2 rules come with tasks 81 (the figure) and 82 (the card). ── */
/* tones (B10): one class per tone sets --tn (graphics, 3:1), --tn-text (text, 4.5:1) and --tn-soft (a wash) */
.rpgc .t-accent { --tn: var(--hud-accent); --tn-text: var(--hud-accent-text); --tn-soft: color-mix(in srgb, var(--hud-accent) 14%, transparent); }
.rpgc .t-ok { --tn: var(--hud-ok); --tn-text: var(--hud-ok-text); --tn-soft: var(--hud-ok-soft); }
.rpgc .t-lime { --tn: var(--hud-lime); --tn-text: var(--hud-lime-text); --tn-soft: var(--hud-lime-soft); }
.rpgc .t-warn { --tn: var(--hud-warn); --tn-text: var(--hud-warn-text); --tn-soft: var(--hud-warn-soft); }
.rpgc .t-orange { --tn: var(--hud-orange); --tn-text: var(--hud-orange-text); --tn-soft: var(--hud-orange-soft); }
.rpgc .t-danger { --tn: var(--hud-danger); --tn-text: var(--hud-danger-text); --tn-soft: var(--hud-danger-soft); }
.rpgc .t-violet { --tn: var(--hud-violet); --tn-text: var(--hud-violet-text); --tn-soft: var(--hud-violet-soft); }
.rpgc .t-ice { --tn: var(--hud-ice); --tn-text: var(--hud-ice-text); --tn-soft: var(--hud-ice-soft); }
.rpgc .t-missing { --tn: var(--hud-missing); --tn-text: var(--hud-text-2); --tn-soft: color-mix(in srgb, var(--hud-missing) 12%, transparent); }
/* the icons (B10): currentColor in the icon's tone, a 3 px glow; none on the light themes */
.rpgc .hico { display: inline-block; flex: none; vertical-align: -.25em; overflow: visible; color: var(--tn, currentColor);
  filter: drop-shadow(0 0 3px color-mix(in srgb, currentColor 55%, transparent)); }
.rpgc:is(.theme-paper, .theme-parchment) .hico { filter: none; }
/* a drawn symbol (Wave 4K, 013-icon-art.js): a wash in its closed shapes, a light core line with its edge in the tone; plain ink on the light themes */
.rpgc .hico .iw { fill: currentColor; opacity: .15; }
.rpgc .hico .il { fill: color-mix(in srgb, currentColor 58%, #fff); fill-rule: evenodd; stroke: currentColor; stroke-linejoin: round; paint-order: stroke; }
.rpgc:is(.theme-paper, .theme-parchment) .hico .il { fill: currentColor; }
/* ── Maps in the panel (D17): the drawing is the chat map's, which carries the world's chat palette in --rh-* variables on the box.
   In the panel they take the theme's tokens instead, so a map is never light pink on the dark panel. The box is an inset panel. ── */
.rpgc-map { --rh-bg: var(--hud-field) !important; --rh-fg: var(--hud-text) !important; --rh-mute: var(--hud-text-2) !important; --rh-acc: var(--hud-accent) !important;
    --rh-line: color-mix(in srgb, var(--hud-accent) 25%, transparent) !important; --rh-soft: color-mix(in srgb, var(--hud-accent) 7%, transparent) !important;
    --rh-band: var(--hud-glass-2) !important; --rh-band-fg: var(--hud-text) !important; font-family: var(--hud-font) !important;
    background: var(--rh-bg); color: var(--rh-fg); border: var(--hud-bw) solid var(--rh-line); border-radius: var(--hud-r-panel); padding: 6px 4px; text-align: center; overflow-x: auto; }
.rpgc-map svg { max-width: 100%; height: auto; }
.rpgc-map-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 4px; }
/* ── Atlas: the location book as a map (R1 Atlas, R2-atlas-full) ── */
/* the trail flows like a line of text with a hanging indent: wrapped lines start under the first step, not under the 📍 (UI4-2) */
.rpgc-atlas-trail { display: block; padding-left: 1.5em; text-indent: -1.5em; font-size: var(--hud-fs-m); line-height: 1.75; margin-bottom: 6px; color: var(--hud-text-2); }
.rpgc-atlas-trail > * { text-indent: 0; }
.rpgc-atlas-trail button { background: none; border: 0; padding: 1px 3px; margin: 0 1px; border-radius: 4px; color: var(--hud-text-2); cursor: pointer; font: inherit; line-height: 1.4; }
.rpgc-atlas-trail button:hover { background: color-mix(in srgb, var(--hud-text) 9%, transparent); color: var(--hud-text); }
.rpgc-atlas-trail button.here { color: var(--hud-text); font-weight: var(--hud-w-bold); }
.rpgc-atlas-trail .sep { color: var(--hud-text-3); margin: 0 2px; }
.rpgc-atlas-focus { border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); padding: var(--hud-s3);
    background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc-atlas-head { display: flex; align-items: center; gap: var(--hud-s2); flex-wrap: wrap; margin-bottom: var(--hud-s1); }
.rpgc-atlas-head b { font-size: var(--hud-fs-l); font-weight: var(--hud-w-bold); color: var(--hud-text); overflow-wrap: anywhere; }
/* "↑ Up" and "Where am I?": a bordered control as tall as a button */
.rpgc-atlas-head .rpgc-mini { min-height: var(--hud-ctl-h); padding: 0 var(--hud-s3); border: var(--hud-bw) solid var(--hud-line-field); border-radius: var(--hud-r-ctl); background: var(--hud-glass); color: var(--hud-text); }
.rpgc-atlas-floor { margin-top: var(--hud-s2); }
.rpgc-atlas-floor > .lbl { display: block; font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); margin: 0 0 var(--hud-s1) 2px; }
.rpgc-atlas-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 104px), 1fr)); gap: var(--hud-s2); }
.rpgc-atlas-tile { position: relative; text-align: center; min-height: 64px; min-width: 0; padding: var(--hud-s2); border-radius: var(--hud-r-ctl); border: var(--hud-bw) solid var(--hud-line);
    background: linear-gradient(180deg, color-mix(in srgb, var(--hud-accent) 7%, transparent), transparent), var(--hud-glass); box-shadow: inset 0 1px 0 color-mix(in srgb, var(--hud-accent) 22%, transparent);
    color: var(--hud-text); cursor: pointer; font: inherit; font-size: var(--hud-fs-m); line-height: var(--hud-lh-tight); display: flex; flex-direction: column; gap: 3px; justify-content: center; align-items: center; overflow-wrap: anywhere; }
.rpgc-atlas-tile:hover { border-color: var(--hud-accent-line); }
.rpgc-atlas-tile .nm { font-weight: var(--hud-w-bold); }
.rpgc-plan { margin: var(--hud-s1) 0; border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); padding: var(--hud-s2);
    background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc-plan svg { display: block; width: 100%; height: auto; max-height: 460px; }
.rpgc-plan .pfl { fill: color-mix(in srgb, var(--hud-text) 6%, transparent); }
.rpgc-plan .pt > * { fill: color-mix(in srgb, var(--hud-text) 16%, transparent); stroke: color-mix(in srgb, var(--hud-text) 55%, transparent); stroke-width: .8; }
.rpgc-plan .pt .dk { fill: color-mix(in srgb, var(--hud-text) 30%, transparent); stroke: color-mix(in srgb, var(--hud-text) 60%, transparent); }
.rpgc-plan .pt text { fill: var(--hud-text); stroke: none; font: 7px var(--hud-font); text-anchor: middle; }
.rpgc-plan .pt.k-window path { stroke: #8fd3ff; stroke-width: 3.2; fill: none; stroke-linecap: butt; }
.rpgc-plan .pt.k-water > rect { fill: rgba(70, 150, 230, .45); stroke: rgba(120, 190, 255, .8); } .rpgc-plan .pt .wave { fill: none; stroke: rgba(220, 240, 255, .8); }
.rpgc-plan .pt.k-plant > circle { fill: rgba(80, 170, 90, .55); stroke: rgba(120, 210, 130, .8); } .rpgc-plan .pt.k-light > circle { fill: rgba(255, 210, 90, .7); stroke: none; }
.rpgc-plan .pt .fire { fill: #ff8a3d; stroke: none; } .rpgc-plan .pt.k-rug > rect { fill: rgba(176, 106, 160, .22); stroke-dasharray: 3 2; } .rpgc-plan .pt.k-pillar > circle { fill: color-mix(in srgb, var(--hud-text) 55%, transparent); }
.rpgc-plan .pt.k-stairs > rect { fill: color-mix(in srgb, var(--hud-accent) 22%, transparent); stroke: var(--hud-accent); }
.rpgc-plan .p3 { fill: color-mix(in srgb, var(--hud-text) 24%, transparent); stroke: color-mix(in srgb, var(--hud-text) 50%, transparent); stroke-width: .5; pointer-events: none; }
.rpgc-plan .p3.k-water { fill: rgba(70, 150, 230, .5); } .rpgc-plan .p3.k-plant { fill: rgba(80, 170, 90, .6); } .rpgc-plan .p3.k-stairs { fill: color-mix(in srgb, var(--hud-accent) 35%, transparent); } .rpgc-plan .p3.k-pillar { stroke: color-mix(in srgb, var(--hud-text) 70%, transparent); stroke-width: 2.2; }
.rpgc-plan .pg, .rpgc-plan .pgrid path { stroke: color-mix(in srgb, var(--hud-accent) 22%, transparent); stroke-width: .6; }
.rpgc-plan .pg.b, .rpgc-plan .pgrid path.b { stroke: color-mix(in srgb, var(--hud-accent) 40%, transparent); }
.rpgc-plan .pwall { fill: none; stroke: color-mix(in srgb, var(--hud-text) 80%, var(--hud-accent)); stroke-width: 2.4; }
.rpgc-plan .pdoor, .rpgc-plan .pdoor path { stroke: var(--hud-accent); stroke-width: 3.4; stroke-linecap: round; fill: none; }
.rpgc-plan .pdt { fill: var(--hud-text-2); font: 8px var(--hud-font); }
/* a room of the floor plan: a thin outline in the accent (glowing where you are or have chosen), dashed while only seen or heard of */
.rpgc-plan .proom rect { fill: color-mix(in srgb, var(--hud-accent) 8%, transparent); stroke: var(--hud-accent-line); stroke-width: 1.2; }
.rpgc-plan .proom.seen rect { fill: color-mix(in srgb, var(--hud-accent) 3%, transparent); stroke: var(--hud-line-field); stroke-dasharray: 4 3; }
.rpgc-plan .proom.here rect { fill: var(--hud-accent-soft); stroke: var(--hud-accent); stroke-width: 2; filter: drop-shadow(0 0 3px var(--hud-glow)); }
.rpgc-plan .proom.sel rect { stroke: var(--hud-accent-text); stroke-width: 2.4; filter: drop-shadow(0 0 3px var(--hud-glow)); }
.rpgc-plan .proom, .rpgc-plan .pr3 { cursor: pointer; outline: none; }
.rpgc-plan .proom:focus-visible rect { stroke: var(--hud-accent-text); stroke-width: 3; }
.rpgc-plan .proom text, .rpgc-plan .pr3 text { fill: var(--hud-text); text-anchor: middle; font-family: var(--hud-font); font-weight: var(--hud-w-bold); pointer-events: none; }
.rpgc-plan .pr3 text { font-size: 7.5px; paint-order: stroke; stroke: var(--hud-field); stroke-width: 2.4px; }
.rpgc-plan .pstair { font-size: 8px; fill: var(--hud-accent-text); }
.rpgc-plan .pway { fill: none; stroke: var(--hud-accent); stroke-opacity: .55; stroke-width: 1.3; stroke-dasharray: 3 3; pointer-events: none; }
.rpgc-plan .pexit { fill: #3fae6a; stroke: var(--hud-field); stroke-width: 1.2; }
.rpgc-plan .pw circle { fill: #9a9ab0; stroke: var(--hud-field); stroke-width: 1.4; }
.rpgc-plan .pw.me circle { fill: #e8b030; }
.rpgc-plan .pw path { stroke: #9a9ab0; stroke-width: 1.4; }
.rpgc-plan .pw.me path { stroke: #e8b030; }
.rpgc-plan .pw text { fill: #fff; text-anchor: middle; font-weight: var(--hud-w-heavy); font-family: var(--hud-font); pointer-events: none; }
.rpgc-plan .pflr { opacity: .38; } .rpgc-plan .pflr.cur { opacity: 1; }
.rpgc-plan .pr3 .fl { fill: color-mix(in srgb, var(--hud-text) 12%, var(--hud-field)); stroke: var(--hud-text); stroke-opacity: .5; stroke-width: .8; }
.rpgc-plan .pr3.seen .fl { stroke-dasharray: 3 2; fill: color-mix(in srgb, var(--hud-text) 5%, var(--hud-field)); }
.rpgc-plan .pr3 .bw { fill: color-mix(in srgb, var(--hud-text) 22%, var(--hud-field)); stroke: var(--hud-text); stroke-opacity: .35; stroke-width: .6; }
.rpgc-plan .pr3 .bw2 { fill: color-mix(in srgb, var(--hud-text) 16%, var(--hud-field)); stroke: var(--hud-text); stroke-opacity: .35; stroke-width: .6; }
.rpgc-plan .pr3 .fw, .rpgc-plan .pr3 .fw2 { fill: color-mix(in srgb, var(--hud-text) 30%, var(--hud-field)); stroke: none; }
.rpgc-plan .pr3.here .fl { fill: color-mix(in srgb, var(--hud-accent) 35%, var(--hud-field)); stroke: var(--hud-accent); stroke-opacity: 1; }
.rpgc-plan .pr3.sel .fl { stroke: var(--hud-accent-text); stroke-opacity: 1; stroke-width: 1.6; }
.rpgc-plan .pup { fill: none; stroke: var(--hud-accent); stroke-width: 1.2; stroke-dasharray: 2 2; }
.rpgc-plan-key { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; margin: 2px 0 4px; }
.rpgc-plan-key .k { display: inline-block; width: 12px; height: 8px; border-radius: 2px; border: 1.4px solid var(--hud-accent-line); }
.rpgc-plan-key .k.seen { border-style: dashed; border-color: var(--hud-line-field); } .rpgc-plan-key .k.here { border-color: var(--hud-accent); background: var(--hud-accent-soft); }
.rpgc-plan-key .k.way { border: none; border-top: 1.6px dashed var(--hud-accent); height: 0; } .rpgc-plan-key .k.exit { width: 8px; height: 8px; transform: rotate(45deg); background: #3fae6a; border: none; }
/* the key under a plan for the rooms too small for their name: "1 Upper Corridor" (M6) */
.rpgc-plan-names { list-style: none; margin: var(--hud-s1) 0; padding: var(--hud-s2) var(--hud-s3); display: flex; flex-direction: column; gap: 2px; font-size: var(--hud-fs-m); color: var(--hud-text);
    border: var(--hud-bw) solid var(--hud-line-soft); border-radius: var(--hud-r-ctl); background: var(--hud-glass-2); }
.rpgc-plan-names li { overflow-wrap: anywhere; }
.rpgc-plan-names b { color: var(--hud-accent-text); font-family: var(--hud-mono); font-variant-numeric: tabular-nums; margin-right: var(--hud-s1); }
.rpgc-plan-det { margin-top: 4px; }
.rpgc-plan-det .k, .rpgc-plan-doors .k { font-size: var(--hud-fs-xs); color: var(--hud-text-2); margin-right: 4px; }
.rpgc-plan-doors { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; margin: 4px 0; }
.rpgc-plan-door { cursor: pointer; }
/* ───────── Floor plan 2 (Design 3, C4; tasks/design/trust4c/contract-draft.md): the tools and zoom, the plan's box, the people's discs and the
   pin, the legend, the people list, the room card and Edit layout. The inset panel, its small header, the tones and --t4-gold are the shared
   Design 3 rules further down. ───────── */
.rpgc .rpgc-plan2-tools { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--hud-s2); }
.rpgc .rpgc-plan2-zoom { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border: var(--hud-bw) solid var(--hud-line-field); border-radius: var(--hud-r-ctl); background: var(--hud-glass); }
.rpgc .rpgc-plan2-zoom .rpgc-btn { border-color: transparent; background: transparent; box-shadow: none; min-width: var(--hud-tap); min-height: var(--hud-tap); }
.rpgc .rpgc-plan2-zoom .rpgc-btn[disabled] { color: var(--hud-text-3); cursor: default; }
.rpgc .rpgc-plan2-zoom output { min-width: 3.4em; text-align: center; font-variant-numeric: tabular-nums; font-weight: var(--hud-w-bold); color: var(--hud-text); }
.rpgc .rpgc-plan2-tools > .rpgc-btn { min-height: var(--hud-tap); }
/* two columns (the plan | the room and the people) once the card is 42.6em wide, as Body 2's; one column under it */
.rpgc .rpgc-plan2 { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--hud-s3); }
.rpgc .rpgc-plan2 > .main, .rpgc .rpgc-plan2 > .side { min-width: 0; display: flex; flex-direction: column; gap: var(--hud-s2); }
@container (min-width: 42.6em) { .rpgc .rpgc-plan2 { grid-template-columns: minmax(0, 1fr) minmax(16em, 21em); align-items: start; } }
/* the plan's box: today's .rpgc-plan; zoomed in, it scrolls both ways in its own overflow container (the iOS scroll guard) */
.rpgc .rpgc-plan2-canvas { margin: 0; overflow: auto; overscroll-behavior: contain; max-height: 70vh; max-height: calc(var(--app-scaled-viewport-height, 100vh) * .7); }
.rpgc .rpgc-plan2-canvas > .pz { min-width: 100%; }
.rpgc .rpgc-plan2-canvas.zoomed > .pz { min-width: 0; }
.rpgc .rpgc-plan2-canvas svg { max-height: none; }
.rpgc .rpgc-plan2-canvas:not(.zoomed) svg { max-height: 460px; }
.rpgc .rpgc-plan2-canvas:focus-visible { outline: 2px solid var(--hud-accent); outline-offset: 2px; }
/* the room you are in: today's .here, and a gold pin in its top left corner (Q84-4a) */
.rpgc .rpgc-plan .phere circle { fill: color-mix(in srgb, var(--hud-bg) 80%, var(--t4-gold)); stroke: var(--t4-gold); stroke-width: 1.2; }
.rpgc .rpgc-plan .phere path { fill: var(--t4-gold); stroke: none; }
.rpgc .rpgc-plan .phere { pointer-events: none; }
/* a person: a dark disc, an outline in their tone, the letter in its text colour (the people list draws the same); you have a gold ring */
.rpgc .rpgc-plan .pw2 .disc { fill: color-mix(in srgb, var(--hud-bg) 80%, var(--tn)); stroke: var(--tn); stroke-width: 1.6; }
.rpgc .rpgc-plan .pw2 .ring { fill: none; stroke: var(--t4-gold); stroke-width: 1.8; }
.rpgc .rpgc-plan .pw2 text { fill: var(--tn-text); text-anchor: middle; font-family: var(--hud-font); font-weight: var(--hud-w-heavy); pointer-events: none; }
.rpgc .rpgc-plan .pw2 .find { fill: none; stroke: var(--tn); stroke-width: 2; stroke-dasharray: 3 2; animation: rpgc-t4find 1.6s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
@keyframes rpgc-t4find { 50% { opacity: .35; } }
@media (prefers-reduced-motion: reduce) { .rpgc .rpgc-plan .pw2 .find { animation: none; } }
.rpgc:not(:is(.theme-paper, .theme-parchment)) .rpgc-plan .pw2 .disc { filter: drop-shadow(0 0 2px color-mix(in srgb, var(--tn) 60%, transparent)); }
/* the legend: today's .rpgc-plan-key swatches and the door, window and marker ones */
.rpgc .rpgc-plan2-key { gap: 4px 12px; margin: 0; }
.rpgc .rpgc-plan2-key .it { display: inline-flex; align-items: center; gap: 6px; }
.rpgc .rpgc-plan2-key .k.in { border-color: var(--hud-accent-line); background: color-mix(in srgb, var(--hud-accent) 8%, transparent); }
.rpgc .rpgc-plan2-key .k.door { width: 10px; height: 0; border: none; border-top: 3px solid var(--hud-accent); border-radius: 2px; }
.rpgc .rpgc-plan2-key .k.win { width: 12px; height: 0; border: none; border-top: 3px solid #8fd3ff; border-radius: 0; }
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-plan2-key .k.win { border-top-color: #2f7fb8; }
.rpgc :is(.rpgc-plan2-key, .rpgc-plan2-at) .k.me { display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: var(--hud-accent); box-shadow: 0 0 0 2px var(--hud-field), 0 0 0 3.5px var(--t4-gold); }
.rpgc .rpgc-plan2-hint, .rpgc .rpgc-plan2-foot { margin: 0; }
.rpgc .rpgc-plan2-foot { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2); }
/* the people list */
.rpgc .rpgc-plan2-ppl > p { margin: 0; }
.rpgc .rpgc-plan2-ppl ul { display: flex; flex-direction: column; gap: 4px; }
.rpgc .rpgc-plan2-who { appearance: none; font: inherit; color: var(--hud-text); width: 100%; min-height: var(--hud-tap); display: flex; align-items: center; gap: var(--hud-s3); padding: 4px var(--hud-s2);
  border: var(--hud-bw) solid transparent; border-radius: var(--hud-r-ctl); background: transparent; cursor: pointer; text-align: left; }
.rpgc .rpgc-plan2-who:hover, .rpgc .rpgc-plan2-who:focus-visible, .rpgc .rpgc-plan2-who.on { border-color: color-mix(in srgb, var(--tn) 70%, var(--hud-line)); background: color-mix(in srgb, var(--tn) 10%, var(--hud-glass)); }
.rpgc .rpgc-plan2-who .dot { flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; border: 1.6px solid var(--tn);
  background: color-mix(in srgb, var(--hud-bg) 80%, var(--tn)); color: var(--tn-text); font-weight: var(--hud-w-heavy); font-size: var(--hud-fs-s); }
.rpgc .rpgc-plan2-who.tn-me .dot { box-shadow: 0 0 0 2px var(--hud-field), 0 0 0 3.6px var(--t4-gold); }
.rpgc .rpgc-plan2-who .nm { display: flex; flex-direction: column; min-width: 0; overflow-wrap: anywhere; }
.rpgc .rpgc-plan2-who .nm > span { font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc .rpgc-plan2-at { margin: 0; padding-top: var(--hud-s2); border-top: var(--hud-bw) solid var(--hud-line-soft); display: flex; align-items: center; gap: var(--hud-s2); color: var(--hud-text-2); }
.rpgc .rpgc-plan2-at b { color: var(--hud-text); }
/* the room card */
.rpgc .rpgc-plan2-room.here { border-left: 3px solid var(--hud-accent); padding-left: calc(var(--hud-s3) - 2px);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, linear-gradient(90deg, var(--hud-accent-soft), transparent 50%), var(--hud-glass-2); }
.rpgc .rpgc-plan2-room > p { margin: 0; }
.rpgc .rpgc-plan2-room .tag-here { display: inline-flex; align-items: center; gap: 4px; border-color: color-mix(in srgb, var(--t4-gold) 70%, var(--hud-line)); }
.rpgc .rpgc-plan2-room .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(6.5em, 1fr)); gap: var(--hud-s2); }
.rpgc .rpgc-plan2-room .st { display: flex; flex-direction: column; padding: var(--hud-s1) var(--hud-s2); border: var(--hud-bw) solid var(--hud-line-soft); border-radius: var(--hud-r-ctl);
  background: color-mix(in srgb, var(--hud-bg) 50%, var(--hud-glass-2)); }
.rpgc .rpgc-plan2-room .st.size { grid-column: 1 / -1; }
.rpgc .rpgc-plan2-room .st b { font-size: var(--hud-fs-l); font-variant-numeric: tabular-nums; }
.rpgc .rpgc-plan2-room .st span { font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc .rpgc-plan2-room .rpgc-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; }
.rpgc .rpgc-plan2-room .rpgc-chips:empty { display: none; }
.rpgc .rpgc-plan2-room .k { color: var(--hud-text-2); font-size: var(--hud-fs-s); margin-right: 2px; }
.rpgc .rpgc-plan2-room .rpgc-plan-doors { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; margin: 0; }
@media (pointer: coarse) { .rpgc .rpgc-plan2-room .rpgc-plan-door { min-height: var(--hud-tap); } }
/* Edit layout, by fields (section: after the shared inset panel rule, which comes later in this file) */
.rpgc section.rpgc-plan2-edit { border-left: 3px solid var(--hud-accent); padding-left: calc(var(--hud-s3) - 2px); }
.rpgc .rpgc-plan2-edit > p { margin: 0; }
.rpgc .rpgc-plan2-edit .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 7.5em), 1fr)); gap: var(--hud-s2); }
.rpgc .rpgc-plan2-edit .fld { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-rows: auto auto; align-items: center; gap: 2px 4px; min-width: 0; }
.rpgc .rpgc-plan2-edit .fld > span { grid-column: 1 / -1; font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc .rpgc-plan2-edit .fld:has(select), .rpgc .rpgc-plan2-edit .fld.wide { grid-column: 1 / -1; }
.rpgc .rpgc-plan2-edit .fld > small { color: var(--hud-text-2); font-size: var(--hud-fs-s); }
.rpgc .rpgc-plan2-edit :is(input, select) { min-width: 0; width: 100%; box-sizing: border-box; min-height: var(--hud-tap); font-size: max(16px, var(--hud-fs-m)); }
.rpgc .rpgc-plan2-edit .fld > select, .rpgc .rpgc-plan2-edit .fld.wide > input { grid-column: 1 / -1; }
.rpgc .rpgc-plan2-ops { margin: 0; padding: var(--hud-s2) 0 0; border: 0; border-top: var(--hud-bw) solid var(--hud-line-soft); display: flex; flex-direction: column; gap: var(--hud-s2); min-width: 0; }
.rpgc .rpgc-plan2-ops > legend { padding: 0; font-size: var(--hud-fs-s); font-weight: var(--hud-w-bold); color: var(--hud-text-2); float: left; width: 100%; }
.rpgc .rpgc-plan2-ops li { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr) auto; gap: var(--hud-s2); align-items: center; }
.rpgc .rpgc-plan2-ops li:not(:has(select + select)) { grid-template-columns: minmax(0, 1fr) auto; }
.rpgc .rpgc-plan2-ops li > .rpgc-btn.icon { min-width: var(--hud-tap); min-height: var(--hud-tap); }
.rpgc .rpgc-plan2-ops > .rpgc-btn { align-self: flex-start; min-height: var(--hud-tap); }
@container (max-width: 21.3em) { .rpgc .rpgc-plan2-ops li { grid-template-columns: minmax(0, 1fr) auto; } .rpgc .rpgc-plan2-ops li > select + select { grid-column: 1; grid-row: 2; } .rpgc .rpgc-plan2-ops li > .rpgc-btn.icon { grid-column: 2; grid-row: 1 / span 2; } }
/* ───────── The Map card (Wave 4L): the trail with its buttons, the picture with its names, the card of a place ───────── */
.rpgc .rpgc-dmap > .rpgc-body { display: flex; flex-direction: column; gap: var(--hud-s3); }
.rpgc .rpgc-dmap > .rpgc-body > * { margin-top: 0; margin-bottom: 0; }
.rpgc-dmap-head { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2) var(--hud-s3); }
.rpgc-dmap-head > .acts { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2); margin-left: auto; }
.rpgc .rpgc-dmap-head .rpgc-filters { margin: 0; }
.rpgc .rpgc-dmap-head .acts > .rpgc-btn { min-height: var(--hud-ctl-h); }
.rpgc-dmap .rpgc-atlas-trail { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 4px; padding: 0; text-indent: 0; margin: 0; min-width: 0; line-height: var(--hud-lh-tight); }
.rpgc-dmap .rpgc-atlas-trail button { min-height: 24px; padding: 0 10px; margin: 0; border: var(--hud-bw) solid transparent; border-radius: 999px; overflow-wrap: anywhere; text-align: left; }
.rpgc-dmap .rpgc-atlas-trail button.on { color: var(--hud-text); font-weight: var(--hud-w-bold); background: var(--hud-accent-soft); border-color: var(--hud-accent-line); }
.rpgc-dmap .rpgc-atlas-trail button:focus-visible { outline: 2px solid var(--hud-accent); outline-offset: 1px; }
.rpgc-dmap-pin { flex: none; }
.rpgc-dmap-pin path { fill: #ffd36b; stroke: #3a2606; stroke-width: 1.4; } .rpgc-dmap-pin circle { fill: #3a2606; }
/* on touch the area to tap is taller than the button (the ::after band further down) */
@media (pointer: coarse) { .rpgc-dmap .rpgc-atlas-trail { row-gap: 4px; } .rpgc-dmap .rpgc-atlas-trail button { min-height: 36px; } }
.rpgc-dmap-map > .view { position: relative; }
.rpgc .rpgc-dmap .rpgc-atlas-trail .more { display: none; }
@container (max-width: 34em) { .rpgc .rpgc-dmap .rpgc-atlas-trail .more { display: inline-flex; align-items: center; justify-content: center; } .rpgc .rpgc-dmap .rpgc-atlas-trail button.more { min-width: 40px; } .rpgc .rpgc-dmap .rpgc-atlas-trail .mid { display: none; } }
/* the picture's box: the frame scrolls when zoomed in (the iOS scroll guard), the buttons stay in their corners */
.rpgc-dmap-map { position: relative; min-width: 0; border: var(--hud-bw) solid var(--hud-line); border-radius: var(--hud-r-panel); overflow: hidden; background: #071321; box-shadow: 0 0 22px -10px var(--hud-glow);
    --dm-text: #f1f8fd; --dm-halo: #06121d; --dm-area: #e9f6ff; --dm-quiet: #b7c9d6; --dm-wild: #a9dccb; --dm-sea: #8fd0ea; --dm-road: #f5d58c; --dm-bed: rgba(6, 18, 29, .62); --dm-came: #ffc94d; }
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-dmap-map { background: #d9c391; --dm-text: #2c1a08; --dm-halo: #fbefd9; --dm-area: #7a3f12; --dm-quiet: #6d5232; --dm-wild: #5d5a2c; --dm-sea: #1f4a5e; --dm-road: #7a4a1c; --dm-bed: rgba(251, 239, 217, .6); --dm-came: #b3261e; }
.rpgc-dmap-frame { position: relative; overflow: hidden; min-height: 200px; overscroll-behavior: contain; }
.rpgc-dmap-map.zoomed .rpgc-dmap-frame { overflow: auto; cursor: grab; }
.rpgc-dmap-frame > .pz { position: relative; }
.rpgc-dmap-pic { position: absolute; left: 0; top: 0; width: 100%; height: 100%; max-width: none; user-select: none; -webkit-user-select: none; pointer-events: none; }
.rpgc-dmap-pic[hidden] { display: none; }
.rpgc-dmap-over { position: absolute; inset: 0; }
.rpgc-dmap-over svg { display: block; }
.rpgc-dmap-over [data-place] { cursor: pointer; outline: none; }
.rpgc-dmap-over [data-place]:focus-visible { outline: 2px solid var(--hud-accent); outline-offset: 2px; border-radius: 4px; }
.rpgc-dmap-over text { font-family: var(--hud-font); paint-order: stroke; stroke: var(--dm-halo); stroke-linejoin: round; user-select: none; -webkit-user-select: none; }
.rpgc-dmap-name text { fill: var(--dm-text); font-weight: 600; stroke-width: 3.6px; }
.rpgc-dmap-name.quiet text { fill: var(--dm-quiet); font-weight: 500; }
.rpgc-dmap-area text, .rpgc-dmap-part text { fill: var(--dm-area); font-weight: 700; letter-spacing: .16em; text-transform: uppercase; stroke-width: 4px; stroke-opacity: .8; }
.rpgc-dmap-part text { letter-spacing: .12em; }
.rpgc-dmap-area.sea text { fill: var(--dm-sea); font-style: italic; }
.rpgc-dmap-area.free text { fill: var(--dm-wild); font-style: italic; letter-spacing: .09em; text-transform: none; }
.rpgc-dmap-wild text { fill: var(--dm-wild); font-style: italic; font-weight: 600; letter-spacing: .07em; stroke-width: 3.2px; stroke-opacity: .75; }
.rpgc-dmap-over .sel > text { text-decoration: underline; text-decoration-color: var(--hud-accent); text-underline-offset: 3px; }
.rpgc-dmap-roadbed { fill: none; stroke: var(--dm-bed); stroke-width: 4.4; stroke-linecap: round; }
.rpgc-dmap-road { fill: none; stroke: var(--dm-road); stroke-width: 2; stroke-linecap: round; stroke-dasharray: .1 6; }
.rpgc-dmap-road.came { stroke: var(--dm-came); stroke-width: 2.8; stroke-dasharray: 9 6; }
.rpgc-dmap-dot { fill: var(--dm-road); stroke: var(--dm-halo); stroke-width: 1.4; } .rpgc-dmap-dot.quiet { fill: var(--dm-quiet); }
.rpgc-dmap-wallbed, .rpgc-dmap-wall, .rpgc-dmap-wallgap { fill: none; stroke-linejoin: round; }
.rpgc-dmap-wallbed, .rpgc-dmap-wallgap { stroke: var(--dm-bed); }
.rpgc-dmap-wall { stroke: var(--dm-area); }
.rpgc-dmap-lane { fill: none; stroke: var(--dm-sea); stroke-width: 2; stroke-dasharray: 6 5; opacity: .8; }
.rpgc-dmap-sym.away { opacity: .55; }
.rpgc-dmap-ring { fill: color-mix(in srgb, var(--hud-accent) 24%, transparent); stroke: var(--hud-accent); stroke-width: 2.4; }
.rpgc-dmap-room { fill: transparent; stroke: transparent; stroke-width: 2.4; }
.rpgc-dmap-room:hover { fill: color-mix(in srgb, var(--hud-accent) 10%, transparent); }
.rpgc-dmap-floor { fill: transparent; stroke: transparent; stroke-width: 2.6; stroke-linejoin: round; }
.rpgc-dmap-floor:hover { stroke: color-mix(in srgb, var(--hud-accent) 55%, transparent); }
.rpgc-dmap-floor.sel { stroke: var(--hud-accent); filter: drop-shadow(0 0 7px var(--hud-accent)); }
.rpgc-dmap-room.sel { fill: color-mix(in srgb, var(--hud-accent) 16%, transparent); stroke: var(--hud-accent); }
/* places that can be moved: each has an area big enough for a finger; the others stand still */
.rpgc-dmap-frame.hands .rpgc-dmap-over [data-place] { cursor: move; touch-action: none; } .rpgc-dmap-frame.hands .rpgc-dmap-over .still { cursor: default; pointer-events: none; opacity: .6; } .rpgc-dmap-frame.hands .rpgc-dmap-over .still:has(.rpgc-dmap-disc) { opacity: 1; }
.rpgc-dmap-frame.hands { user-select: none; -webkit-user-select: none; }
.rpgc-dmap-disc { fill: #0d1a26; stroke: #fff; stroke-width: 2; } .rpgc-dmap-disc.set { stroke: #ffd36b; stroke-width: 3.4; }
.rpgc-dmap-grip { fill: transparent; cursor: move; touch-action: none; }
.rpgc-dmap-from { fill: none; stroke: var(--dm-text); stroke-width: 2; stroke-dasharray: 5 5; opacity: .8; }
.rpgc .rpgc-dmap-hand > .rpgc-row, .rpgc .rpgc-dmap-hand > .rpgc-chips { margin: var(--hud-s2) 0; }
.rpgc .rpgc-dmap-say { margin: 0; color: var(--hud-text); font-weight: var(--hud-w-bold); } .rpgc .rpgc-dmap-say:empty:not(.fixed) { display: none; }
.rpgc .rpgc-dmap-say.fixed { min-height: 1lh; } @container (max-width: 32em) { .rpgc .rpgc-dmap-say.fixed { min-height: 2lh; } }
.rpgc .rpgc-dmap-pins { list-style: none; margin: var(--hud-s2) 0; padding: 0; display: grid; gap: var(--hud-s2); }
.rpgc .rpgc-dmap-pins li { display: grid; grid-template-columns: 34px minmax(0, 1fr); gap: var(--hud-s3); align-items: center; margin: 0; }
.rpgc-dmap-pins .n { width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; border: 2px solid var(--hud-line-field); color: var(--hud-text); font-weight: var(--hud-w-bold); }
.rpgc-dmap-pins .n.ok { background: #ffd36b; border-color: #ffd36b; color: #3a2606; } .rpgc-dmap-pins li.on .n:not(.ok) { border-color: var(--hud-accent); background: var(--hud-accent-soft); }
.rpgc-dmap-pins .nm { display: grid; gap: 2px; min-width: 0; } .rpgc .rpgc-dmap-pins select { width: 100%; max-width: 320px; } .rpgc-dmap-pins small { color: var(--hud-text-2); }
.rpgc .rpgc-dmap-strength { display: grid; gap: 4px; max-width: 360px; margin: var(--hud-s2) 0; } .rpgc .rpgc-dmap-strength input { width: 100%; min-height: 28px; margin: 0; accent-color: var(--hud-accent); }
/* the buttons on the picture */
.rpgc .rpgc-dmap-up, .rpgc .rpgc-dmap-tools .rpgc-btn { background: color-mix(in srgb, var(--hud-bg) 82%, transparent); border-color: var(--hud-line-field); color: var(--hud-text); box-shadow: none; }
.rpgc .rpgc-dmap-map .rpgc-dmap-up { position: absolute; left: 10px; top: 10px; max-width: calc(100% - 90px); min-height: 40px; }
.rpgc .rpgc-dmap-up { display: inline-flex; align-items: center; gap: 7px; }
.rpgc .rpgc-dmap-up > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rpgc-dmap-tools { position: absolute; right: 10px; bottom: 10px; display: flex; flex-direction: row; align-items: center; gap: 6px; }
.rpgc .rpgc-dmap-tools .rpgc-btn { width: 40px; min-width: 40px; height: 40px; min-height: 40px; padding: 0; display: inline-flex; align-items: center; justify-content: center; }
.rpgc .rpgc-dmap-tools .rpgc-btn[disabled] { color: var(--hud-text-3); cursor: default; }
@media (pointer: coarse) { .rpgc .rpgc-dmap-tools .rpgc-btn { width: 44px; min-width: 44px; height: 44px; min-height: 44px; } .rpgc .rpgc-dmap-map .rpgc-dmap-up { min-height: 44px; } }
/* on a narrow card the buttons of a plan stand under it: its rooms cannot make way for them as the names of a map do */
.rpgc-dmap-map > .bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; padding: 6px 10px; border-top: var(--hud-bw) solid var(--hud-line-soft); background: var(--hud-glass-2); }
.rpgc .rpgc-dmap-map > .bar > .rpgc-dmap-up { position: static; max-width: 100%; }
.rpgc-dmap-map > .bar > .rpgc-dmap-tools { position: static; margin-left: auto; }
@container (min-width: 42.6em) {
    .rpgc-dmap-map.floor > .bar { display: contents; }
    .rpgc .rpgc-dmap-map.floor > .bar > .rpgc-dmap-up { position: absolute; max-width: calc(100% - 20px); }
    .rpgc-dmap-map.floor > .bar > .rpgc-dmap-tools { position: absolute; }
}
.rpgc .rpgc-dmap-tools .rpgc-plan2-zoom { display: flex; gap: 6px; padding: 0; border: 0; background: none; }
.rpgc .rpgc-dmap-tools .rpgc-plan2-zoom output { position: absolute; width: 1px; height: 1px; min-width: 0; overflow: hidden; clip-path: inset(50%); }
.rpgc .rpgc-dmap-tag { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 14px; margin: 0; padding: var(--hud-s2) var(--hud-s3); border-top: var(--hud-bw) solid var(--hud-line-soft); background: var(--hud-glass-2); }
.rpgc-dmap-tag > span { display: inline-flex; align-items: center; gap: 7px; }
.rpgc .rpgc-dmap-tag[hidden], .rpgc-dmap-tag > span[hidden] { display: none; }
.rpgc-dmap-tag i { width: 24px; height: 0; border-top: 2px dotted var(--dm-road); } .rpgc-dmap-tag i.came { border-top: 3px dashed var(--dm-came); }
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-dmap-tag i { border-top-color: var(--dm-road); }
@container (min-width: 42.6em) {
    .rpgc-dmap-map:not(.plan) .rpgc-dmap-tools { flex-direction: column; }
    .rpgc-dmap-high .rpgc-dmap-tools { top: 10px; bottom: auto; }
    .rpgc .rpgc-dmap-map:not(.plan) .rpgc-dmap-tag { position: absolute; left: 10px; bottom: 10px; max-width: calc(100% - 90px); padding: 6px 10px; border: var(--hud-bw) solid var(--hud-line-soft); border-radius: 8px; background: color-mix(in srgb, var(--hud-bg) 86%, transparent); }
}
/* the story's plan over its drawn ground: the SVG keeps its rooms, names, doors and people; its own floors and furniture make way for the drawing */
.rpgc .rpgc-dmap-map.plan > .rpgc-plan { margin: 0; border: 0; border-radius: 0; background: none; padding: 0; }
.rpgc .rpgc-dmap-map.plan > .rpgc-plan:not(.rpgc-plan2-canvas) svg, .rpgc .rpgc-dmap-map.plan .rpgc-plan2-canvas:not(.zoomed) svg { max-height: 560px; }
.rpgc-dmap-map.plan:not(:has(svg.drawn)) { background: var(--hud-glass-2); }
.rpgc .rpgc-plan svg.drawn .pgrid, .rpgc .rpgc-plan svg.drawn .pg { display: none; }
.rpgc .rpgc-plan svg.drawn .pfl { fill: transparent; }
.rpgc .rpgc-plan svg.drawn .pwall { stroke: transparent; }
.rpgc .rpgc-plan svg.drawn .pt:not(.k-window) { opacity: 0; }
.rpgc .rpgc-plan svg.drawn .pt.k-window path { stroke-width: 2.2; }
.rpgc .rpgc-plan svg.drawn .proom rect { fill: transparent; stroke: transparent; }
.rpgc .rpgc-plan svg.drawn .proom.seen rect { fill: rgba(5, 14, 24, .5); stroke: var(--hud-line-field); }
.rpgc .rpgc-plan svg.drawn .proom.here rect { fill: color-mix(in srgb, var(--hud-accent) 14%, transparent); stroke: var(--hud-accent); }
.rpgc .rpgc-plan svg.drawn .proom.sel rect { stroke: var(--hud-accent-text); }
.rpgc .rpgc-plan svg.drawn .proom:focus-visible rect { stroke: var(--hud-accent-text); }
.rpgc .rpgc-plan svg.drawn :is(.proom text, .pdt) { fill: var(--dm-text); paint-order: stroke; stroke: var(--dm-halo); stroke-width: 2.4px; stroke-linejoin: round; }
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-plan svg.drawn .proom.seen rect { fill: rgba(251, 239, 217, .55); }
.rpgc .rpgc-plan svg.drawn .pway { stroke-opacity: .4; }
/* the card of a place: what the book says, and beside it (wide) what lies next to it and what one can do */
.rpgc .rpgc-dmap-card { margin: 0; padding: var(--hud-s3); border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, linear-gradient(180deg, color-mix(in srgb, var(--hud-accent) 8%, transparent), transparent 70px), var(--hud-glass-2); }
.rpgc-dmap-card > .say, .rpgc-dmap-card > .more { min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: var(--hud-s2); }
.rpgc .rpgc-dmap-card :is(.say, .more) > * { margin: 0; max-width: 100%; }
.rpgc .rpgc-dmap-card :is(.say, .more) > :is(.rpgc-atlas-full, .rpgc-dmap-near, .rpgc-dmap-go, .rpgc-map) { align-self: stretch; }
.rpgc-dmap-card > .more { margin-top: var(--hud-s3); }
.rpgc-dmap-card .rpgc-atlas-head { flex-wrap: nowrap; gap: var(--hud-s3); }
.rpgc-dmap-ico { flex: none; display: grid; place-items: center; }
.rpgc-dmap-card .rpgc-atlas-head .rpgc-dmap-ico { width: 52px; height: 52px; border: var(--hud-bw) solid var(--hud-line); border-radius: 10px; background: radial-gradient(circle at 50% 40%, var(--hud-accent-soft), transparent 75%), var(--hud-field); }
.rpgc .rpgc-dmap-card .rpgc-chips .rpgc-chip.here { background: #ffd36b; border-color: #ffd36b; color: #241600; font-weight: var(--hud-w-bold); }
.rpgc .rpgc-dmap-go { min-height: var(--hud-tap); display: inline-flex; align-items: center; justify-content: center; gap: var(--hud-s2); }
.rpgc-dmap-near { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 11.5em), 1fr)); gap: var(--hud-s2); }
.rpgc .rpgc-dmap-near .rpgc-btn { min-height: 50px; padding: 4px 10px 4px 8px; display: flex; align-items: center; justify-content: flex-start; gap: 10px; text-align: left; font-weight: var(--hud-w-normal, 400); }
.rpgc-dmap-near .nm { min-width: 0; display: flex; flex-direction: column; overflow-wrap: anywhere; line-height: var(--hud-lh-tight); } .rpgc-dmap-near small { color: var(--hud-text-2); font-size: var(--hud-fs-s); }
@container (min-width: 42.6em) {
    .rpgc-dmap-card.two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--hud-s4, 16px) 22px; align-items: start; }
    .rpgc-dmap-card.two:not(:has(> .more)) { grid-template-columns: minmax(0, 1fr); }
    .rpgc-dmap-card.two > .more { margin-top: 0; }
}
/* the plan and its cards side by side only where the plan stays large enough to read */
@container (min-width: 42.6em) { .rpgc .rpgc-dmap .rpgc-plan2 { grid-template-columns: minmax(0, 1fr); } }
@container (min-width: 50em) { .rpgc .rpgc-dmap .rpgc-plan2 { grid-template-columns: minmax(0, 1fr) minmax(16em, 20em); } }
.rpgc .rpgc-dmap-list { margin: 0; }
/* the wide window: the Map card spans the page, as the Body card does (Q80-1, Q84-4b) */
.rpgc-wcols > details.rpgc-sec[data-open-key="map"] { column-span: all; }
.rpgc-credit { color: var(--hud-text-3); }
.rpgc-npcbody { margin-top: 4px; } .rpgc-npcbody summary { cursor: pointer; font-size: var(--hud-fs-m); }
/* a person's body chart beside its list; the list under the chart in a narrow card (UI-4 group C).
   21.43em: 300px at the 14px text it was tuned at (UIS-3, Q85-3) */
.rpgc-npcbodyrow { display: grid; grid-template-columns: 110px minmax(0, 1fr); gap: 8px; align-items: start; margin-top: 4px; } .rpgc-npcbodyrow > * { min-width: 0; overflow-wrap: break-word; }
.rpgc-npcbodyrow ul { margin: 2px 0 4px 16px; padding: 0; font-size: 12px; }
@container (max-width: 21.43em) { .rpgc-npcbodyrow { grid-template-columns: minmax(0, 1fr); } }
.rpgc-npcmap svg { width: 110px; height: auto; display: block; } .rpgc-npcbody .cause { font-weight: 600; margin: 0 0 4px; } .rpgc .rpgc-hlgone.mini { font-size: var(--hud-fs-s); padding: var(--hud-s1) var(--hud-s2); margin-bottom: var(--hud-s1); }
.rpgc-picrow { gap: var(--hud-s2); flex-wrap: wrap; align-items: flex-end; } .rpgc-picsel { display: flex; flex-direction: column; gap: 2px; } .rpgc-picsel small { color: var(--hud-text-2); }
.rpgc-pictext { width: 100%; box-sizing: border-box; font: inherit; font-size: var(--hud-fs-m); margin: var(--hud-s2) 0; }
.rpgc-abilkind { margin: var(--hud-s2) 0 var(--hud-s1); padding-bottom: var(--hud-s1); border-bottom: var(--hud-bw) solid var(--hud-line-soft); } .rpgc-abilkind small { color: var(--hud-text-2); }
.rpgc-imm-cmp { margin: var(--hud-s2) 0; } .rpgc-imm-cmp table { width: 100%; border-collapse: collapse; font-size: var(--hud-fs-xs); }
.rpgc-imm-cmp th, .rpgc-imm-cmp td { padding: 2px 6px; text-align: center; border-bottom: var(--hud-bw) solid var(--hud-line-soft); overflow-wrap: break-word; } .rpgc-imm-cmp tbody th { text-align: left; font-weight: var(--hud-w-medium); color: var(--hud-text-2); }
.rpgc-imm-cmp th.me { color: var(--hud-accent-text); } .rpgc-imm-cmp td.lead { font-weight: var(--hud-w-bold); color: var(--hud-text); } .rpgc-imm-cmp td.unk { color: var(--hud-text-3); }
input.rpgc-dnd-num { width: 48px; font: inherit; text-align: center; }
.rpgc-npcst { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin: 2px 0 4px; } .rpgc-npcst small { opacity: .75; } .rpgc-npcst select { font: inherit; font-size: 12px; }
.rpgc-npcst .st-body { border-color: var(--hud-warn); } .rpgc-npcst .st-free { border-color: var(--hud-accent); } .rpgc-npcst .st-mind { border-color: #b07ae0; }
.rpgc-person.dead { opacity: .88; } .rpgc-person.dead > .head { filter: grayscale(.85); opacity: .7; }
.rpgc-invgroup h5 { margin: var(--hud-s1) 0 0; } .rpgc-invmoney { margin-bottom: var(--hud-s1); }
/* the hurt strip (R2 body-a "Hurt"): a lit panel, four pips, the word; the two worst ranks go red */
.rpgc .rpgc-vitality { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s1) var(--hud-s3); padding: var(--hud-s2) var(--hud-s3); border-radius: var(--hud-r-panel); margin: 0; border: var(--hud-bw) solid var(--hud-accent-line);
  background: color-mix(in srgb, var(--hud-accent) 8%, var(--hud-glass-2)); box-shadow: 0 0 14px -6px var(--hud-glow); font-size: var(--hud-fs-m); }
.rpgc .rpgc-vitality b { font-size: var(--hud-fs-l); }
.rpgc .rpgc-vitality .steps { display: inline-flex; gap: 3px; } .rpgc .rpgc-vitality .steps i { width: var(--hud-pip-w); height: var(--hud-pip-h); border-radius: 3px; background: color-mix(in srgb, var(--hud-text) 16%, transparent); box-shadow: none; }
.rpgc .rpgc-vitality.v1 .steps i.on, .rpgc .rpgc-vitality.v2 .steps i.on { background: var(--hud-warn); box-shadow: 0 0 6px color-mix(in srgb, var(--hud-warn) 60%, transparent); }
.rpgc .rpgc-vitality.v3 .steps i.on, .rpgc .rpgc-vitality.v4 .steps i.on { background: var(--hud-danger); box-shadow: 0 0 6px color-mix(in srgb, var(--hud-danger) 60%, transparent); }
.rpgc .rpgc-vitality.v3, .rpgc .rpgc-vitality.v4 { border-color: var(--hud-danger); background: var(--hud-danger-soft); box-shadow: 0 0 14px -6px var(--hud-danger); }
.rpgc .rpgc-vitality .clock { font-weight: var(--hud-w-medium); color: var(--hud-danger-text); } .rpgc .rpgc-vitality small { flex-basis: 100%; color: var(--hud-text-2); font-size: var(--hud-fs-s); }
.rpgc .rpgc-hlgone { margin: 0; padding: var(--hud-s2) var(--hud-s3); border-radius: var(--hud-r-ctl); border: var(--hud-bw) solid var(--hud-danger); background: var(--hud-danger-soft); color: var(--hud-danger-text);
  box-shadow: 0 0 14px -6px var(--hud-danger); font-weight: var(--hud-w-bold); font-size: var(--hud-fs-m); }
/* the hand fixes of a wound take a line of their own under it, left-aligned (UI4-12) */
.rpgc-hlfix { display: flex; flex: 1 1 100%; gap: var(--hud-s1) var(--hud-s2); flex-wrap: wrap; align-items: center; }
.rpgc-hlfix:empty { display: none; } .rpgc-hlfix select { font: inherit; font-size: var(--hud-fs-s); }
/* the arteries on the zone figure (kept, decision 2026-11-23): thin red lines while the setting is on; an opened artery pulses. A press on
   a line goes through to the zone under it. */
.rpgc-hlmap .arteries path.art { fill: none; stroke: var(--hud-danger); stroke-width: 1.2; stroke-linecap: round; opacity: .38; vector-effect: non-scaling-stroke; pointer-events: none; }
.rpgc-hlmap .arteries path.art.hot { stroke-width: 2.6; opacity: 1; animation: rpgc-pulse 0.9s ease-in-out infinite; }
@keyframes rpgc-pulse { 0%, 100% { stroke-opacity: 1; } 50% { stroke-opacity: .35; } }
@media (prefers-reduced-motion: reduce) { .rpgc-hlmap .arteries path.art.hot { animation: none; } }
.rpgc-settabs { display: flex; flex-wrap: wrap; gap: var(--hud-s2); margin: 2px 0 10px; }
.rpgc-settab { font: inherit; font-size: var(--hud-fs-m); min-height: 40px; padding: 0 var(--hud-s4); border-radius: var(--hud-r-pill); border: var(--hud-bw) solid var(--hud-line-field); background: color-mix(in srgb, var(--hud-accent) 6%, var(--hud-glass)); color: var(--hud-text); cursor: pointer; }
.rpgc-settab.on { background: var(--hud-strong); border-color: var(--hud-accent); color: var(--hud-on-strong); font-weight: var(--hud-w-bold); box-shadow: 0 0 14px -2px var(--hud-glow); }
.rpgc-atlas-tile .sub { font-size: var(--hud-fs-s); color: var(--hud-text-2); display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; }
.rpgc-atlas-tile .bar { position: absolute; left: 0; top: 6px; bottom: 6px; width: 3px; border-radius: 3px; }
.rpgc-atlas-tile.generic { border-style: dashed; }
.rpgc-atlas-tile.stub { border-style: dotted; color: var(--hud-text-2); }
.rpgc-atlas-tile.here, .rpgc-atlas-tile.sel { border-color: var(--hud-accent); box-shadow: 0 0 0 1px var(--hud-accent) inset, 0 0 14px -3px var(--hud-glow); background: var(--hud-accent-soft); }   /* the accent is a border and a shadow, so A's keyboard focus ring (:focus-visible) still shows on these tiles */
.rpgc-atlas-tile.onpath { border-color: var(--hud-accent-line); }
.rpgc-atlas-det { margin-top: var(--hud-s3); border-top: var(--hud-bw) solid var(--hud-line-soft); padding-top: var(--hud-s3); font-size: var(--hud-fs-m); }
.rpgc-atlas-det p { margin: 3px 0; white-space: pre-line; }
/* the book's place text is always whole (C1): it wraps, and a text taller than about 60% of the screen scrolls inside its own box */
.rpgc-atlas-det .rpgc-atlas-full { max-height: calc(var(--app-scaled-viewport-height, calc(100vh / var(--lumiverse-ui-scale, 1))) * .6 / var(--rpgc-scale, 1)); overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; white-space: pre-line; overflow-wrap: anywhere; text-align: left; margin: var(--hud-s1) 0; padding: var(--hud-s2) var(--hud-s3); border: var(--hud-bw) solid var(--hud-line); border-radius: var(--hud-r-ctl); background: var(--hud-field); }
.rpgc-atlas-det .k { display: block; margin-top: var(--hud-s2); font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); }
/* ── New game: the bot's catalog ── */
.rpgc-ng-pages { display: flex; flex-wrap: wrap; gap: var(--hud-s2); margin: var(--hud-s2) 0; }
.rpgc-ng-pages .rpgc-btn { font-size: var(--hud-fs-s); padding: 0 var(--hud-s3); }
.rpgc-ng-sec { margin-top: var(--hud-s2); }
.rpgc-ng-sec > .lbl { display: block; font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); margin: var(--hud-s2) 0 var(--hud-s1) 2px; }
.rpgc-ng-item { display: block; width: 100%; text-align: left; border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); padding: var(--hud-s2) var(--hud-s3); margin: var(--hud-s1) 0; color: var(--hud-text); font: inherit; font-size: var(--hud-fs-m); cursor: pointer; line-height: 1.35; overflow-wrap: anywhere; }
.rpgc-ng-item:hover { border-color: var(--hud-accent-line); border-top-color: transparent; }
.rpgc-ng-item.on { border-color: var(--hud-accent); border-top-color: transparent; box-shadow: inset 0 0 0 1px var(--hud-accent), 0 0 12px -4px var(--hud-glow); }
.rpgc-ng-item .c { font-family: var(--hud-mono); font-size: var(--hud-fs-m); font-weight: var(--hud-w-bold); }
.rpgc-ng-item .k { font-size: var(--hud-fs-xs); text-transform: uppercase; letter-spacing: var(--hud-caps-track); margin-right: var(--hud-s2); padding: 0 var(--hud-s2); border-radius: var(--hud-r-pill); border: var(--hud-bw) solid currentColor; color: var(--hud-text-2); }
.rpgc-ng-item .d { display: block; color: var(--hud-text-2); font-size: var(--hud-fs-s); margin-top: 2px; }
.rpgc-ng-cmd { width: 100%; box-sizing: border-box; min-height: 64px; font-family: var(--hud-mono); font-size: var(--hud-fs-s); }
.rpgc-ng-warn { color: var(--hud-warn-text); font-size: var(--hud-fs-m); margin: var(--hud-s1) 0; }
/* ── OOC guide ── */
.rpgc-ooc-q { font-weight: var(--hud-w-bold); margin-top: var(--hud-s2); }
.rpgc-ooc-a { white-space: pre-wrap; overflow-wrap: anywhere; border-left: 3px solid var(--hud-accent); padding: var(--hud-s2) var(--hud-s3); margin: var(--hud-s1) 0 0; font-size: var(--hud-fs-m); line-height: var(--hud-lh); background: var(--hud-glass-2); border-radius: 0 var(--hud-r-ctl) var(--hud-r-ctl) 0; }
/* ── Chronicle: the story's timeline ── */
.rpgc-chron-add { display: flex; flex-wrap: wrap; gap: var(--hud-s2); margin: var(--hud-s2) 0; }
/* the field never goes under 15em (its whole placeholder with the 10px padding, UI-5; contract b4); a narrower row wraps the button under it */
.rpgc-chron-add input { flex: 1 1 15em; min-width: min(100%, 15em); }
/* the button that goes with the field (R2 chronicle-1 "Add"): the lit one, as the other add rows */
.rpgc .rpgc-chron-add > input[type=text] ~ .rpgc-btn:not(.primary) { min-height: var(--hud-ctl-h); padding: 0 var(--hud-s4); border: var(--hud-bw) solid var(--hud-accent); border-radius: var(--hud-r-ctl); color: var(--hud-text); font-weight: var(--hud-w-bold);
  background: color-mix(in srgb, var(--hud-accent) 26%, var(--hud-glass)); box-shadow: 0 0 12px -3px var(--hud-glow), inset 0 1px 0 rgba(255, 255, 255, .14); }
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-chron-add > input[type=text] ~ .rpgc-btn:not(.primary) { background: var(--hud-strong); color: var(--hud-on-strong); border-color: var(--hud-strong); }
.rpgc-chron-loop { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); font-size: var(--hud-fs-s); color: var(--hud-warn-text); margin: var(--hud-s3) 0 var(--hud-s1); display: flex; align-items: center; gap: var(--hud-s2); }
.rpgc-chron-loop::after { content: ''; flex: 1; border-top: var(--hud-bw) solid color-mix(in srgb, var(--hud-warn) 55%, transparent); }
.rpgc-chron-day { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); margin: var(--hud-s2) 0 var(--hud-s1) 2px; }
.rpgc-chron-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--hud-s2); }
.rpgc-chron-item { display: grid; grid-template-columns: 24px minmax(0, 1fr) auto; gap: var(--hud-s1) var(--hud-s2); align-items: start; padding: var(--hud-s3); border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); font-size: var(--hud-fs-m); line-height: 1.4; }
.rpgc-chron-item:hover { background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, color-mix(in srgb, var(--hud-accent) 6%, var(--hud-glass-2)); }
.rpgc-chron-item .ic { text-align: center; font-size: var(--hud-fs-m); line-height: 1.35; }
.rpgc-chron-item .tx { min-width: 0; overflow-wrap: break-word; }
/* a narrow card gives the text the whole width and puts ⏳ ☆ ✕ on a row under it, ruled off (UI4-5; R2 chronicle-1) */
@container (max-width: 29.33em) { .rpgc-chron-item { grid-template-columns: 24px minmax(0, 1fr); }
  .rpgc-chron-item .act { grid-column: 1 / -1; margin: var(--hud-s1) calc(var(--hud-s3) * -1) 0; padding: var(--hud-s1) var(--hud-s3) 0 calc(var(--hud-s3) + 30px); border-top: var(--hud-bw) solid var(--hud-line-soft); gap: var(--hud-s4); justify-self: stretch; } }
.rpgc-chron-item .tm { color: var(--hud-text-2); font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; font-size: var(--hud-fs-s); margin-right: var(--hud-s1); }
.rpgc-chron-item .who { display: flex; flex-wrap: wrap; gap: var(--hud-s1); margin-top: var(--hud-s1); font-weight: var(--hud-w-regular); }
.rpgc-chron-item .act { display: flex; flex-wrap: wrap; gap: 1px; align-items: center; }
.rpgc-chron-item .st { font-size: var(--hud-fs-s); width: 16px; text-align: center; }
.rpgc-chron-item .st.sent { color: var(--hud-ok-text); }
.rpgc-chron-item .st.wait { color: var(--hud-text-2); }
.rpgc-chron-item.moment, .rpgc-chron-item.note { border-color: color-mix(in srgb, var(--hud-warn) 45%, var(--hud-line)); border-top-color: transparent; }
.rpgc-chron-item.moment .ic, .rpgc-chron-item.star .ic { color: var(--hud-warn-text); }
.rpgc-chron-item.big .tx { font-weight: var(--hud-w-bold); }
.rpgc-chron-item.hidden { opacity: .5; }
.rpgc-chron-item.hidden .tx { text-decoration: line-through; }
.rpgc-chron-cortex { margin-top: var(--hud-s3); border-top: var(--hud-bw) dashed var(--hud-line-soft); padding-top: var(--hud-s2); display: flex; flex-direction: column; gap: var(--hud-s2); font-size: var(--hud-fs-m); }
.rpgc-chron-cortex .on { color: var(--hud-ok-text); font-weight: var(--hud-w-bold); }
.rpgc-chron-cortex .off { color: var(--hud-danger-text); font-weight: var(--hud-w-bold); }
.rpgc-survbadge { display: inline-flex; align-items: center; gap: 4px; font-size: var(--hud-fs-xs); padding: 0 var(--hud-s2); border-radius: 999px; border: var(--hud-bw) solid currentColor; text-align: left; overflow-wrap: anywhere; }
/* a chip is one pill: it never splits across two lines (UI-4 group D); a long one wraps inside itself */
.rpgc .rpgc-chip { display: inline-block; max-width: 100%; vertical-align: baseline; font-size: calc(var(--hud-fs-m) - 1px); line-height: 1.35; padding: 2px 10px; border: var(--hud-bw) solid var(--hud-line-field);
  border-radius: var(--hud-r-pill); color: var(--hud-text); background: color-mix(in srgb, var(--hud-accent) 6%, transparent); overflow-wrap: break-word; }
.rpgc .rpgc-chip em { font-style: normal; color: var(--hud-text-2); }
/* a chip that is a button looks like the other chips, not like a browser button (UI4-37) */
button.rpgc-chip { appearance: none; font-family: inherit; cursor: pointer; }
.rpgc :is(.rpgc-chip.lead, .rpgc-chip.bond, .rpgc-chip.gnow, .rpgc-chip.sreach, button.rpgc-chip[aria-pressed="true"], .rpgc-chip.on) { border-color: var(--hud-accent); color: var(--hud-accent-text); background: var(--hud-accent-soft); box-shadow: 0 0 8px -3px var(--hud-glow); }
.rpgc :is(.rpgc-chip.hot, .rpgc-chip.carrier, .rpgc-chip.standing.neg, .rpgc-chip.threat.stronger, .rpgc-chip.threat.overwhelming, .rpgc-chip.intel.resist) { border-color: var(--hud-danger); color: var(--hud-danger-text); background: var(--hud-danger-soft); }
.rpgc :is(.rpgc-chip.warm, .rpgc-chip.levelup, .rpgc-chip.threat.even, .rpgc-chip.snext, .rpgc-chip.gopen, .rpgc-chip.legendary) { border-color: var(--hud-warn); color: var(--hud-warn-text); background: var(--hud-warn-soft); }
.rpgc :is(.rpgc-chip.ok, .rpgc-chip.here, .rpgc-chip.minor, .rpgc-chip.sknown, .rpgc-chip.standing.pos, .rpgc-chip.threat.trivial, .rpgc-chip.threat.weaker, .rpgc-chip.intel.weakness) { border-color: var(--hud-ok); color: var(--hud-ok-text); background: var(--hud-ok-soft); }
.rpgc-enc-log { max-height: 220px; overflow-y: auto; border: var(--hud-bw) solid var(--hud-line); border-radius: var(--hud-r-ctl); background: var(--hud-field); padding: var(--hud-s2) var(--hud-s3); display: flex; flex-direction: column; gap: var(--hud-s1); font-size: var(--hud-fs-m); overflow-wrap: break-word; }
.rpgc-enc-log .player { color: var(--hud-accent-text); font-weight: var(--hud-w-bold); }
.rpgc-enc-log .enemy { color: var(--hud-danger-text); }
.rpgc-enc-log .party { color: var(--hud-ok-text); }
.rpgc-enc-log .system { color: var(--hud-text-2); font-style: italic; }
.rpgc-enc-actions { display: flex; flex-wrap: wrap; gap: var(--hud-s2); }
.rpgc-enc-actions .lbl { width: 100%; font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); text-transform: uppercase; letter-spacing: var(--hud-caps-track); color: var(--hud-text-2); margin-top: 2px; }
.rpgc-enc-result { font-size: 22px; font-weight: var(--hud-w-bold); text-align: center; padding: var(--hud-s2) 0 2px; color: var(--hud-text); }
.rpgc-hud { display: flex; flex-direction: column; gap: var(--hud-s1); padding-top: var(--hud-s2); border-top: var(--hud-bw) solid var(--hud-line-soft); }
/* the 📌 sits on the first line's baseline, not above it (UI4-45) */
.rpgc-hud-row { display: flex; align-items: baseline; gap: var(--hud-s2); padding: 2px 0; }
.rpgc-hud-row .body { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; gap: 3px 10px; }
.rpgc-hud-row.pinned { background: var(--hud-accent-soft); border-radius: var(--hud-r-ctl); }
.rpgc-hud-f { display: inline-flex; align-items: baseline; gap: 4px; min-width: 0; }
/* a field's name keeps its line; the value wraps instead (UI4-46) */
.rpgc-hud-f .l { font-size: var(--hud-fs-s); color: var(--hud-text-2); flex: none; }
.rpgc-hud-f .v { color: var(--hud-text); word-break: break-word; min-width: 0; }
.rpgc-hud-f.frac { flex: 1 1 100%; display: grid; grid-template-columns: minmax(40px, auto) 1fr auto; align-items: center; gap: 8px; }
.rpgc-hud-path { display: flex; flex-wrap: wrap; align-items: center; gap: 2px var(--hud-s1); font-size: var(--hud-fs-xs); }
.rpgc-hud-path .seg { padding: 1px var(--hud-s2); border: var(--hud-bw) solid var(--hud-line-field); border-radius: var(--hud-r-ctl); background: color-mix(in srgb, var(--hud-accent) 6%, transparent); overflow-wrap: anywhere; }
.rpgc-hud-path .seg:last-child { font-weight: var(--hud-w-bold); border-color: transparent; background: none; }
.rpgc-hud-path .sep { color: var(--hud-text-3); font-size: var(--hud-fs-xs); }
.rpgc-hud-mod { display: inline-block; font-size: var(--hud-fs-s); padding: 2px var(--hud-s2); border-radius: var(--hud-r-ctl); border: var(--hud-bw) solid var(--hud-line-field); word-break: break-word; }
.rpgc-hud-arc { font-weight: 600; }
.rpgc-hudedit { display: flex; flex-direction: column; gap: var(--hud-s2); padding-top: var(--hud-s2); border-top: var(--hud-bw) solid var(--hud-line-soft); }
.rpgc-hudedit .line { display: flex; align-items: center; gap: var(--hud-s2); } .rpgc-hudedit .line.gone textarea { text-decoration: line-through; opacity: .6; }
.rpgc .rpgc-hudedit textarea { flex: 1 1 0; width: auto; min-width: 0; min-height: 0; resize: vertical; padding: var(--hud-s1) var(--hud-s2); field-sizing: content; }
.rpgc-hudedit .line .rpgc-mini { flex: none; min-width: 4.8em; }
.rpgc-pin { appearance: none; border: 0; background: none; padding: 1px 2px; cursor: pointer; color: var(--hud-text-3); line-height: 1; flex: none; }
.rpgc-pin:hover { color: var(--hud-text); }
.rpgc-pin.on { color: var(--hud-accent-text); }
.rpgc-guard { display: flex; flex-direction: column; gap: var(--hud-s2); }
.rpgc-guard .line { font-family: var(--hud-mono); font-size: var(--hud-fs-s); color: var(--hud-text); word-break: break-word; flex: 1 1 14em; min-width: 0; }
/* a HUD line too narrow beside its chip and button takes a line of its own (UI4-26) */
.rpgc-guard .item { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.rpgc-enc-log .roll { color: var(--hud-warn-text); font-variant-numeric: tabular-nums; }
.rpgc-quest { display: flex; align-items: center; flex-wrap: wrap; gap: var(--hud-s2); }
.rpgc-quest .grow { flex: 1; min-width: 0; }
.rpgc-quest .st { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); text-transform: uppercase; letter-spacing: var(--hud-caps-track); padding: 1px var(--hud-s2); border-radius: var(--hud-r-pill); border: var(--hud-bw) solid var(--hud-line-field); cursor: pointer; }
.rpgc-quest .st.open { color: var(--hud-text-2); }
.rpgc-quest .st.live { color: var(--hud-accent-text); border-color: var(--hud-accent); }
.rpgc-quest .st.closing { color: var(--hud-warn-text); border-color: var(--hud-warn); }
.rpgc-quest .st.done { color: var(--hud-text-3); text-decoration: line-through; }
.rpgc-quest .hud { font-size: var(--hud-fs-xs); color: var(--hud-text-2); }
.rpgc-song { display: flex; align-items: center; gap: var(--hud-s2); border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); padding: var(--hud-s2) var(--hud-s3);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc-song .note { font-size: 18px; }
.rpgc-song .info { flex: 1; min-width: 0; }
.rpgc-song .info .t { font-weight: var(--hud-w-bold); white-space: normal; overflow-wrap: break-word; }
.rpgc-song .info .a { font-size: var(--hud-fs-s); color: var(--hud-text-2); white-space: normal; overflow-wrap: break-word; }
.rpgc-avatar { width: 40px; height: 40px; border-radius: 8px; object-fit: cover; flex: none; background: var(--hud-field); }
.rpgc-char-head .rpgc-avatar-wrap { position: relative; flex: none; }
.rpgc-avatar-btn { appearance: none; border: var(--hud-bw) solid var(--hud-line-field); background: var(--hud-glass-2); color: var(--hud-text-2); border-radius: var(--hud-r-ctl); padding: 2px var(--hud-s2); font: inherit; font-size: var(--hud-fs-s); cursor: pointer; }
.rpgc-avatar-btn:hover { color: var(--hud-text); border-color: var(--hud-accent-line); }
.rpgc-avatar-acts { display: inline-flex; gap: 4px; align-items: center; }
/* ── HMS systems ── */
.rpgc .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.rpgc .rpgc-danger { display: flex; gap: var(--hud-s2); align-items: baseline; flex-wrap: wrap; padding: var(--hud-s2) var(--hud-s3); border-radius: var(--hud-r-ctl); border: var(--hud-bw) solid color-mix(in srgb, var(--hud-danger) 75%, transparent);
  background: var(--hud-danger-soft); color: var(--hud-danger-text); box-shadow: 0 0 14px -6px var(--hud-danger); font-size: var(--hud-fs-m); }
.rpgc .rpgc-danger strong { color: var(--hud-danger-text); text-transform: uppercase; letter-spacing: var(--hud-caps-track); font-size: var(--hud-fs-xs); }
.rpgc-cards { display: flex; flex-direction: column; gap: 5px; }
.rpgc-subhead { margin: var(--hud-s3) 0 2px; font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); text-transform: uppercase; letter-spacing: var(--hud-caps-track); color: var(--hud-text-2); }
.rpgc-vital { display: flex; flex-direction: column; gap: var(--hud-s1); margin-bottom: var(--hud-s2); }
.rpgc-vital .head { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--hud-s3); font-size: var(--hud-fs-m); }
.rpgc-vital .lbl { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); }
.rpgc-vital .num { color: var(--hud-text); font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; }
.rpgc-vital .stage { margin-left: auto; color: var(--hud-text-2); font-size: var(--hud-fs-s); }
.rpgc-vital .delta { margin-left: auto; font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; font-size: var(--hud-fs-s); padding: 0 var(--hud-s2); border-radius: var(--hud-r-pill); }
.rpgc-vital .delta.down { color: var(--hud-danger-text); background: var(--hud-danger-soft); }
.rpgc-vital .delta.up { color: var(--hud-ok-text); background: var(--hud-ok-soft); }
/* R1 You: Adjust and its four steps, boxed; in a narrow card the label takes its own line (§b3) */
.rpgc .rpgc-vital .rpgc-row { display: grid; grid-template-columns: auto repeat(4, minmax(0, 1fr)); gap: var(--hud-s2); align-items: center; margin-top: var(--hud-s2); }
.rpgc .rpgc-vital .rpgc-row > .rpgc-note:first-child { font-variant: small-caps; font-size: var(--hud-fs-m); letter-spacing: .1em; font-weight: var(--hud-w-heavy); color: var(--hud-text); }
.rpgc .rpgc-vital .rpgc-row > .rpgc-mini { min-height: var(--hud-ctl-h); min-width: 0; border: var(--hud-bw) solid var(--hud-line-field); border-radius: var(--hud-r-ctl); color: var(--hud-text); font-family: var(--hud-mono);
  background: linear-gradient(180deg, color-mix(in srgb, var(--hud-accent) 12%, transparent), transparent), var(--hud-glass-2); }
@container (max-width: 21.33em) { .rpgc .rpgc-vital .rpgc-row { grid-template-columns: repeat(4, minmax(0, 1fr)); } .rpgc .rpgc-vital .rpgc-row > .rpgc-note:first-child { grid-column: 1 / -1; } }
.rpgc .rpgc-lvbar > i.ok { background: var(--hud-accent); }
.rpgc .rpgc-lvbar > i.low { background: var(--hud-warn); --bar-c: var(--hud-warn); box-shadow: 0 0 8px color-mix(in srgb, var(--hud-warn) 55%, transparent); }
.rpgc .rpgc-lvbar > i.critical { background: var(--hud-danger); --bar-c: var(--hud-danger); box-shadow: 0 0 8px color-mix(in srgb, var(--hud-danger) 55%, transparent); animation: rpgc-pulse 1.6s ease-in-out infinite; }
@keyframes rpgc-pulse { 50% { opacity: .55; } }
@media (prefers-reduced-motion: reduce) { .rpgc .rpgc-lvbar > i.critical { animation: none; } }
.rpgc-wound, .rpgc-cond, .rpgc-qcard { border: 1px solid var(--hud-line); border-left-width: 3px; border-radius: 6px; padding: 5px 8px; }
.rpgc .rpgc-wound, .rpgc .rpgc-cond { border-radius: var(--hud-r-ctl); background: var(--hud-glass-2); padding: var(--hud-s2) var(--hud-s3); }
.rpgc-wound .head, .rpgc-cond .head { display: flex; align-items: center; gap: var(--hud-s1) var(--hud-s2); flex-wrap: wrap; }
.rpgc .rpgc-wound .name, .rpgc .rpgc-cond .name { font-size: var(--hud-fs-m); font-weight: var(--hud-w-bold); color: var(--hud-text); overflow-wrap: break-word; }
.rpgc-wound .name, .rpgc-cond .name, .rpgc-qcard .name { font-weight: 600; font-size: 12px; }
.rpgc-wound .meta, .rpgc-cond .meta { font-size: var(--hud-fs-s); color: var(--hud-text-2); margin-top: 1px; }
.rpgc .rpgc-wound .tag { margin-left: auto; font-size: var(--hud-fs-s); line-height: 1.35; padding: 2px 10px; border-radius: var(--hud-r-pill); border: var(--hud-bw) solid currentColor; overflow-wrap: break-word; }
.rpgc .rpgc-wound.raw { border-left-color: var(--hud-danger); } .rpgc .rpgc-wound .tag.raw { color: var(--hud-danger-text); background: var(--hud-danger-soft); }
.rpgc .rpgc-wound.treated { border-left-color: var(--hud-warn); } .rpgc .rpgc-wound .tag.treated { color: var(--hud-warn-text); background: var(--hud-warn-soft); }
.rpgc .rpgc-wound.healed { border-left-color: var(--hud-ok); } .rpgc .rpgc-wound .tag.healed { color: var(--hud-ok-text); background: var(--hud-ok-soft); }
.rpgc .rpgc-wound.permanent { border-left-color: var(--hud-accent-2); } .rpgc .rpgc-wound .tag.permanent { color: var(--hud-accent-text); background: var(--hud-accent-soft); }
.rpgc .rpgc-wound.cosmetic, .rpgc .rpgc-wound.other { border-left-color: var(--hud-line-field); }
.rpgc-wound.warn .warn { color: var(--hud-danger-text); }
.rpgc .rpgc-cond { border-left-color: var(--hud-warn); }
.rpgc .rpgc-cond.rec { border-left-color: var(--hud-ok); }
.rpgc .rpgc-cond.critical { border-left-color: var(--hud-danger); background: color-mix(in srgb, var(--hud-danger) 10%, var(--hud-glass-2)); }
.rpgc-cond .trend { margin-left: auto; font-size: var(--hud-fs-s); }
.rpgc-cond .trend.up { color: var(--hud-danger-text); } .rpgc-cond .trend.down { color: var(--hud-ok-text); } .rpgc-cond .trend.new { color: var(--hud-accent-text); }
/* the state-of-mind steps: chips that are buttons (b2); the chosen one is selected, the two worst go red */
.rpgc-mind-scale { display: flex; flex-wrap: wrap; gap: var(--hud-s2); margin-top: var(--hud-s2); }
.rpgc .rpgc-mind-step { appearance: none; font: inherit; font-size: calc(var(--hud-fs-m) - 1px); line-height: 1.35; padding: 2px 10px; border-radius: var(--hud-r-pill); border: var(--hud-bw) solid var(--hud-line-field);
  background: color-mix(in srgb, var(--hud-accent) 6%, transparent); color: var(--hud-text); cursor: pointer; overflow-wrap: break-word; }
.rpgc .rpgc-mind-step.on { border-color: var(--hud-accent); color: var(--hud-accent-text); background: var(--hud-accent-soft); box-shadow: 0 0 8px -3px var(--hud-glow); }
.rpgc .rpgc-mind-step.hot.on { border-color: var(--hud-danger); color: var(--hud-danger-text); background: var(--hud-danger-soft); box-shadow: 0 0 8px -3px var(--hud-danger); }
@media (pointer: coarse) { .rpgc .rpgc-mind-step { min-height: 44px; } }
.rpgc-surv { display: flex; align-items: center; gap: var(--hud-s2) var(--hud-s3); font-size: var(--hud-fs-m); margin-bottom: var(--hud-s1); flex-wrap: wrap; }
.rpgc .rpgc-surv .lbl { min-width: 64px; font-weight: var(--hud-w-bold); color: var(--hud-text); }
.rpgc-surv .num, .rpgc-surv .own { color: var(--hud-text-2); font-size: var(--hud-fs-s); }
.rpgc-surv.hot .num { color: var(--hud-danger-text); }
.rpgc-surv-acts { margin-top: var(--hud-s2); }
.rpgc-abil { margin-bottom: var(--hud-s1); }
.rpgc-abil h4 { margin: var(--hud-s1) 0 0; font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); }
.rpgc-chip.abil .lv, .rpgc-chip.abil .st { color: var(--hud-text-2); }
.rpgc-chip.mind { border-color: #8a7fb8; color: #b7aee0; }
.rpgc-chip.carrier { flex: none; }
.rpgc-guard .item.carrier .line { color: var(--hud-danger-text); }
.rpgc-hud-block { font-family: var(--hud-mono); font-size: var(--hud-fs-s); padding: var(--hud-s1) var(--hud-s2); margin: 3px 0; border-radius: var(--hud-r-ctl); border: 1px dashed var(--hud-line-field); white-space: pre-wrap; word-break: break-word; }
.rpgc-hud-block .row:first-child { font-weight: 600; }
.rpgc-hud-path .seg.fold { font-style: italic; }
.rpgc-qcard { display: flex; align-items: center; gap: var(--hud-s2); padding: var(--hud-s2) var(--hud-s3); border-radius: var(--hud-r-ctl); background: var(--hud-glass-2); border-left-color: var(--hud-accent); }
.rpgc-qcard.closing { border-left-color: var(--hud-warn); }
.rpgc-qcard.done { border-left-color: var(--hud-ok); }
.rpgc-qcard.failed { border-left-color: var(--hud-danger); }
.rpgc-qcard.ended, .rpgc-qcard.hidden, .rpgc-qcard.other { border-left-color: var(--hud-line-field); }
.rpgc .qst { margin-left: auto; font-size: 11px; padding: 0 6px; border-radius: 99px; border: 1px solid currentColor; white-space: nowrap; }
.rpgc .qst.active { color: var(--hud-accent, #7aa2f7); } .rpgc .qst.closing { color: #e5c55a; } .rpgc .qst.done { color: #8fd18f; }
.rpgc .qst.failed { color: #ff8c87; } .rpgc .qst.ended, .rpgc .qst.hidden, .rpgc .qst.other { color: var(--hud-text-2); }
.rpgc-objs { list-style: none; margin: 0 0 var(--hud-s1); padding: 0; display: flex; flex-direction: column; gap: 2px; font-size: var(--hud-fs-s); }
.rpgc-objs li { display: flex; gap: var(--hud-s2); }
.rpgc-objs li .mark { width: 12px; flex: none; text-align: center; }
.rpgc-objs li.done { color: var(--hud-text-2); text-decoration: line-through; }
.rpgc-objs li.done .mark { color: var(--hud-ok-text); text-decoration: none; }
.rpgc-objs li.active .mark { color: var(--hud-accent-text); }
.rpgc-journal li { flex-wrap: wrap; }
.rpgc-journal .path { width: 100%; font-size: var(--hud-fs-s); color: var(--hud-text-3); }
.rpgc-subdet > summary { cursor: pointer; font-size: var(--hud-fs-s); color: var(--hud-text-2); margin: 6px 0 3px; }
/* ── Party ── */
/* a person's card and a party member's card are inset panels with a coloured left edge (R2 people-2): the lit top edge, a 3px edge that tells the standing */
.rpgc-pcard { border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-left: 3px solid var(--hud-accent); border-radius: var(--hud-r-panel); padding: var(--hud-s3); display: flex; flex-direction: column; gap: var(--hud-s2); min-width: 0;
    background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc-pcard.warn { border-left-color: var(--hud-warn); }
.rpgc-pcard.high { border-left-color: var(--hud-danger); box-shadow: inset 2px 0 10px -6px var(--hud-danger); }
.rpgc-pcard.away { opacity: .82; }
.rpgc-pcard .head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; overflow-wrap: anywhere; }
.rpgc-pcard .head .name { font-size: var(--hud-fs-l); font-weight: var(--hud-w-bold); }
.rpgc-pcard .head .mood { font-style: italic; color: var(--hud-text-2); font-size: 12px; }
.rpgc-pcard .head .rpgc-chip.here, .rpgc-pcard .head .rpgc-chip.away { margin-left: auto; }
.rpgc-pcard .head .rpgc-avatar { width: 22px; height: 22px; }
.rpgc .rpgc-chip.away { color: var(--hud-text-2); }
.rpgc-chip.card.reg { border-color: #8a7fb8; }
.rpgc-chip.card.band { border-color: #d8a33a; }
.rpgc-chip.card.stage, .rpgc-chip.card.phase { border-color: var(--hud-accent, #7aa2f7); }
.rpgc-palerts { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; font-size: 12px; }
.rpgc-palerts li { padding-left: 14px; position: relative; color: var(--hud-warn-text); }
.rpgc-palerts li::before { content: '!'; position: absolute; left: 3px; font-weight: 700; }
.rpgc-palerts li.high { color: var(--hud-danger-text); }
.rpgc-palerts li.info { color: var(--hud-text-2); }
.rpgc-pgroup { display: flex; flex-direction: column; gap: 2px; }
.rpgc-pgroup .gt { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); text-transform: uppercase; letter-spacing: var(--hud-caps-track); color: var(--hud-text-2); }
.rpgc-pdim { display: flex; align-items: center; gap: 6px; font-size: 12px; }
.rpgc-pdim .lbl { min-width: 92px; color: var(--hud-text-2); }
.rpgc-pdim .w { min-width: 58px; }
.rpgc-pdim.hot .w { color: var(--hud-danger-text); }
.rpgc-pdim .trend.worse { color: var(--hud-danger-text); } .rpgc-pdim .trend.better { color: var(--hud-ok-text); }
.rpgc-pdim .dur { color: var(--hud-text-3); font-size: 11px; }
.rpgc-ptell { font-size: 12px; color: var(--hud-text-2); }
.rpgc-ptell em { font-style: normal; color: var(--hud-warn-text); }
.rpgc-pconcern { font-size: 12px; font-style: italic; border-left: 2px solid var(--hud-accent); padding-left: 6px; }
/* ── Combat v2 ── */
.rpgc-fighter .power { font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc-fighter .telegraph { font-size: var(--hud-fs-s); font-style: italic; color: var(--hud-warn-text); border-left: 2px solid var(--hud-warn); padding-left: var(--hud-s2); }
.rpgc-chip.threat { margin-left: auto; }
.rpgc-intel { display: flex; flex-wrap: wrap; gap: var(--hud-s1); }
.rpgc-chip.intel { text-align: left; cursor: default; }
button.rpgc-chip.intel { cursor: pointer; }
button.rpgc-chip.intel:hover { border-color: var(--hud-accent, #7aa2f7); }
.rpgc-chip.intel.intent, .rpgc-chip.intel.tell { border-color: #d8a33a; } .rpgc-chip.intel.power { border-color: #8a7fb8; }
.rpgc-order { display: flex; align-items: center; gap: var(--hud-s2); font-size: var(--hud-fs-s); flex-wrap: wrap; }
.rpgc-order .o { flex: 1 1 8em; min-width: 0; color: var(--hud-accent-text); overflow-wrap: break-word; }
.rpgc-order .o.own { color: var(--hud-text-3); font-style: italic; }
.rpgc-order .rpgc-btn { font-size: var(--hud-fs-s); padding: 0 var(--hud-s2); }
.rpgc-mpbar > i.mp { background: var(--hud-accent); }
.rpgc-enc-tabs { display: flex; flex-wrap: wrap; gap: var(--hud-s2); }
.rpgc-enc-tabs .n { font-size: var(--hud-fs-xs); font-family: var(--hud-mono); }
.rpgc-enc-tactics { display: flex; flex-wrap: wrap; gap: var(--hud-s2); padding-top: var(--hud-s2); border-top: var(--hud-bw) dashed var(--hud-line); }
.rpgc-enc-orderhead { display: flex; flex-direction: column; gap: var(--hud-s1); }
.rpgc-btn .cost { opacity: .65; font-size: 10px; }
.rpgc-enc-log .order { color: var(--hud-accent-text); }
.rpgc-enc-log .intel { color: var(--hud-warn-text); }
.rpgc-enc-log .party.refused { color: var(--hud-danger-text); }
/* ── read-layer additions ── */
.rpgc-attrs { display: flex; flex-wrap: wrap; gap: var(--hud-s2); }
.rpgc-attr { display: inline-flex; justify-content: space-between; gap: var(--hud-s2); align-items: baseline; font-size: var(--hud-fs-m); padding: 2px 10px; border: var(--hud-bw) solid var(--hud-line-field); border-radius: var(--hud-r-ctl); background: var(--hud-glass-2); }
.rpgc-attr b { font-size: var(--hud-fs-xs); letter-spacing: var(--hud-caps-track); color: var(--hud-text-2); font-weight: var(--hud-w-bold); }
.rpgc-attr span { font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; font-weight: var(--hud-w-bold); }
.rpgc-rolls { display: flex; flex-direction: column; gap: 2px; margin-top: var(--hud-s2); font-size: var(--hud-fs-s); }
.rpgc-rollline.win b:last-child { color: var(--hud-ok-text); } .rpgc-rollline.lose b:last-child { color: var(--hud-danger-text); }
.rpgc-notices { list-style: none; margin: var(--hud-s1) 0 0; padding: 0; font-size: var(--hud-fs-s); color: var(--hud-warn-text); }
.rpgc-cleared { display: flex; flex-wrap: wrap; gap: var(--hud-s1); align-items: center; margin-bottom: var(--hud-s1); }
.rpgc-cleared .rpgc-chip { display: inline-flex; gap: var(--hud-s1); align-items: center; color: var(--hud-text); min-width: 0; max-width: 100%; overflow-wrap: anywhere; }
/* ── People ── */
.rpgc .rpgc-chip.standing.top { color: #ff9ec4; border-color: #d6457a; } .rpgc .rpgc-chip.standing.neutral, .rpgc .rpgc-chip.standing.unknown { color: var(--hud-text-2); }
.rpgc-person { border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-left: 3px solid var(--hud-line-field); border-radius: var(--hud-r-panel); padding: var(--hud-s3); display: flex; flex-direction: column; gap: var(--hud-s2); min-width: 0;
    background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc-person.neg { border-left-color: var(--hud-danger); box-shadow: inset 2px 0 10px -6px var(--hud-danger); } .rpgc-person.pos { border-left-color: var(--hud-ok); } .rpgc-person.top { border-left-color: #e889b4; }
.rpgc-person .head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; overflow-wrap: anywhere; } .rpgc-person .name { font-size: var(--hud-fs-l); font-weight: var(--hud-w-bold); }
/* UI4-10: name, chips and meta wrap left-aligned inside one box; the star (when there is one) keeps the head's right end */
.rpgc-person .rpgc-headline { flex: 1 1 0; min-width: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 2px 6px; }
.rpgc-person .head > .rpgc-mini.star { flex: none; margin-left: auto; align-self: flex-start; }
.rpgc-person .meta { font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc-relrow { display: flex; align-items: center; gap: 6px; font-size: var(--hud-fs-m); }
.rpgc-relrow .lbl { min-width: 70px; color: var(--hud-text); } .rpgc-relrow .v { min-width: 30px; text-align: right; font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; }
.rpgc-relrow .d.up { color: var(--hud-ok-text); font-size: 11px; } .rpgc-relrow .d.down { color: var(--hud-danger-text); font-size: 11px; }
/* the feeling bars (R2 people-2): a 3px line, green warm and red cold, a white dot at the value; the set point is a white tick */
.rpgc-relbar { position: relative; flex: 1; height: 12px; border-radius: 0; background: linear-gradient(var(--hud-track), var(--hud-track)) center / 100% var(--hud-meter) no-repeat; overflow: visible; }
.rpgc-relbar.two::after { content: ''; position: absolute; left: 50%; top: 0; bottom: 0; width: 1px; background: var(--hud-text-3); }
.rpgc-relbar > i { position: absolute; top: calc((12px - var(--hud-meter)) / 2); height: var(--hud-meter); left: 0; border-radius: 2px; }
.rpgc-relbar > i.pos { background: var(--hud-ok); box-shadow: 0 0 6px color-mix(in srgb, var(--hud-ok) 50%, transparent); }
.rpgc-relbar > i.neg { background: var(--hud-danger); box-shadow: 0 0 6px color-mix(in srgb, var(--hud-danger) 50%, transparent); }
.rpgc-relbar > i::after { content: ''; position: absolute; right: -4px; top: 50%; width: 8px; height: 8px; margin-top: -4px; border-radius: 50%; background: #fff; box-shadow: 0 0 6px rgba(255, 255, 255, .6); }
.rpgc-hearts, .rpgc-stars { color: #d6457a; letter-spacing: 1px; } .rpgc-stars { color: var(--hud-warn-text); } .rpgc-hearts .off, .rpgc-stars .off { opacity: .22; }
.rpgc-people-compact { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 3px; }
.rpgc-people-compact li { display: flex; align-items: center; gap: 6px; font-size: 12px; } .rpgc-people-compact .name { min-width: 90px; font-weight: 600; }
.rpgc-people-compact .rpgc-relrow { flex: 1; } .rpgc-people-compact .rpgc-relrow .lbl { display: none; }
.rpgc-codex { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 84px), 1fr)); gap: 6px; }
.rpgc-codex-tile { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 6px 4px; border: var(--hud-bw) solid var(--hud-line); border-radius: var(--hud-r-ctl); background: var(--hud-glass-2); text-align: center; font-size: 11px; }
.rpgc-codex-tile .glyph { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; background: color-mix(in srgb, var(--hud-accent) 22%, transparent); }
.rpgc-codex-tile .name { font-weight: 600; } .rpgc-codex-tile.neg .st { color: var(--hud-danger-text); } .rpgc-codex-tile.pos .st { color: var(--hud-ok-text); } .rpgc-codex-tile.top .st { color: #ff9ec4; }
.rpgc .rpgc-filters .rpgc-btn { font-size: var(--hud-fs-m); padding: 0 var(--hud-s3); }
/* a fold inside a person's card (the bond, minds, gates, history, the body) belongs to the card, which is already the panel (R2 people-2):
   a faint outline and a header strip with a wash and a rule under it when open */
.rpgc-person details:is(.rpgc-subdet, .rpgc-npcbody), .rpgc-pcard details:is(.rpgc-subdet, .rpgc-npcbody) { border: var(--hud-bw) solid var(--hud-line-soft); border-radius: var(--hud-r-panel); padding: 0; background: none; }
.rpgc-person details:is(.rpgc-subdet, .rpgc-npcbody) > summary, .rpgc-pcard details:is(.rpgc-subdet, .rpgc-npcbody) > summary { display: flex; align-items: center; gap: var(--hud-s2); min-height: var(--hud-tap); padding: var(--hud-s2) var(--hud-s3); margin: 0; color: var(--hud-text); font-size: var(--hud-fs-m); font-weight: var(--hud-w-medium);
    background: color-mix(in srgb, var(--hud-accent) 6%, transparent); border-radius: var(--hud-r-panel) var(--hud-r-panel) 0 0; list-style: none; cursor: pointer; }
.rpgc-person details:is(.rpgc-subdet, .rpgc-npcbody):not([open]) > summary, .rpgc-pcard details:is(.rpgc-subdet, .rpgc-npcbody):not([open]) > summary { border-radius: var(--hud-r-panel); }
.rpgc-person details:is(.rpgc-subdet, .rpgc-npcbody)[open] > summary, .rpgc-pcard details:is(.rpgc-subdet, .rpgc-npcbody)[open] > summary { border-bottom: var(--hud-bw) solid var(--hud-line-soft); }
.rpgc-person details:is(.rpgc-subdet, .rpgc-npcbody) > :not(summary), .rpgc-pcard details:is(.rpgc-subdet, .rpgc-npcbody) > :not(summary) { margin-left: var(--hud-s3); margin-right: var(--hud-s3); }
.rpgc-person details:is(.rpgc-subdet, .rpgc-npcbody) > :last-child:not(summary), .rpgc-pcard details:is(.rpgc-subdet, .rpgc-npcbody) > :last-child:not(summary) { margin-bottom: var(--hud-s3); }
.rpgc-person details:is(.rpgc-subdet, .rpgc-npcbody) > :nth-child(2), .rpgc-pcard details:is(.rpgc-subdet, .rpgc-npcbody) > :nth-child(2) { margin-top: var(--hud-s2); }
/* ── Phone ── */
.rpgc-phone-head { display: flex; justify-content: space-between; gap: 8px; font-size: var(--hud-fs-m); padding: var(--hud-s2) var(--hud-s3); border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel);
    background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc-phone-head > span:first-child { min-width: 0; overflow-wrap: anywhere; } .rpgc-phone-head .bal { font-weight: 600; font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; }
.rpgc-thread { display: flex; flex-direction: column; gap: 4px; max-height: 260px; overflow-y: auto; padding: 4px 0; }
.rpgc-thread .msg { max-width: 82%; padding: var(--hud-s1) var(--hud-s3); border-radius: 12px; font-size: var(--hud-fs-m); line-height: 1.35; }
.rpgc-thread .msg.in { align-self: flex-start; background: var(--hud-glass-2); border: var(--hud-bw) solid var(--hud-line); }
.rpgc-thread .msg.out { align-self: flex-end; background: var(--hud-strong); color: var(--hud-on-strong); }
.rpgc-thread .msg.call, .rpgc-thread .msg.pay { align-self: center; background: none; border-color: transparent; color: var(--hud-text-2); font-style: italic; }
.rpgc-contacts li { align-items: center; } .rpgc-contacts .prev { color: var(--hud-text-2); font-size: var(--hud-fs-m); }
.rpgc-linkbtn { appearance: none; background: none; border: 0; padding: 0; color: inherit; font: inherit; text-align: left; cursor: pointer; }
/* ── Fights: D&D and outcomes ── */
.rpgc-initiative { display: flex; flex-wrap: wrap; gap: var(--hud-s1); align-items: center; font-size: var(--hud-fs-s); }
.rpgc-initiative .slot { padding: 2px var(--hud-s2); border: var(--hud-bw) solid var(--hud-line-field); border-radius: var(--hud-r-pill); font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; }
.rpgc-initiative .slot.you { border-color: var(--hud-accent); color: var(--hud-accent-text); background: var(--hud-accent-soft); } .rpgc-initiative .slot.out { color: var(--hud-text-3); text-decoration: line-through; }
.rpgc-ac { margin-left: var(--hud-s2); font-size: var(--hud-fs-xs); padding: 0 5px; border: var(--hud-bw) solid var(--hud-line-field); border-radius: 4px; color: var(--hud-text-2); }
.rpgc-deathsaves { font-size: var(--hud-fs-s); letter-spacing: 2px; color: var(--hud-ok-text); } .rpgc-deathsaves .fail { color: var(--hud-danger-text); } .rpgc-deathsaves .off { color: var(--hud-text-3); }
.rpgc-outcome { margin-left: var(--hud-s2); font-size: var(--hud-fs-xs); padding: 0 6px; border-radius: var(--hud-r-pill); border: var(--hud-bw) solid currentColor; }
.rpgc-outcome.success { color: var(--hud-ok-text); } .rpgc-outcome.partial { color: var(--hud-warn-text); } .rpgc-outcome.fail { color: var(--hud-danger-text); }
/* ── Relationship cards ── */
.rpgc-relmood { display: flex; gap: 10px; align-items: baseline; font-size: 12px; }
.rpgc-relmood .lbl { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); }
.rpgc-relgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 130px), 1fr)); gap: 8px 12px; }
.rpgc-reltile { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.rpgc-reltile .top { display: flex; justify-content: space-between; align-items: baseline; font-size: var(--hud-fs-m); }
.rpgc-reltile .lbl { color: var(--hud-text); }
.rpgc-reltile .v { font-weight: 700; font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; } .rpgc-reltile .v small { font-weight: 400; opacity: .6; }
.rpgc-reltile .rpgc-relbar { flex: none; height: 12px; }
.rpgc-reltile .why { font-size: 11px; line-height: 1.3; } .rpgc-reltile .why.up { color: var(--hud-ok-text); } .rpgc-reltile .why.down { color: var(--hud-danger-text); }
.rpgc-chip.bond.pinned::after { content: ' \u2713'; }
.rpgc-dossier { display: grid; grid-template-columns: max-content 1fr; gap: 3px 12px; font-size: 12px; padding: 5px 0; border-top: 1px dashed var(--hud-line-soft); }
.rpgc-dossier .row { display: contents; }
.rpgc-dossier .k { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); padding-top: 2px; }
.rpgc-dossier .v { font-style: italic; }
.rpgc-dossier .row.secret .k { color: var(--hud-danger-text); } .rpgc-dossier .row.secret .v { color: var(--hud-danger-text); }
/* ── Test zone ── */
.rpgc-tz { display: flex; flex-direction: column; gap: var(--hud-s2); padding: var(--hud-s3); border: var(--hud-bw) dashed var(--hud-accent-line); border-radius: var(--hud-r-panel); background: color-mix(in srgb, var(--hud-accent) 6%, var(--hud-glass)); }
.rpgc-tz-banner { display: flex; flex-direction: column; gap: 2px; font-size: var(--hud-fs-m); } .rpgc-tz-banner strong { font-size: var(--hud-fs-l); color: var(--hud-accent-text); }
.rpgc-tz-log { display: flex; flex-direction: column; gap: var(--hud-s1); max-height: 280px; overflow-y: auto; font-size: var(--hud-fs-m); }
.rpgc-tz-log .msg { display: flex; gap: var(--hud-s2); align-items: baseline; } .rpgc-tz-log .who { font-weight: var(--hud-w-bold); min-width: 38px; flex: none; }
.rpgc-tz-log .msg.user .who { color: var(--hud-accent-text); } .rpgc-tz-log .txt { white-space: pre-wrap; overflow-wrap: anywhere; min-width: 0; }
/* ── Density and text size ── */
.rpgc.density-compact { gap: var(--hud-s2); padding: var(--hud-s1) var(--hud-s1) var(--hud-s4); }
.rpgc.density-compact .rpgc-body { gap: var(--hud-s1); padding: var(--hud-s2) var(--hud-s2) var(--hud-s3); } .rpgc.density-compact .rpgc-person, .rpgc.density-compact .rpgc-pcard { padding: 4px 6px; }
/* UIS-1 "Panel size": the panel's own size (Settings, Look). themeClass() puts one pscale-N class on every surface (and on every .rpgc inside
   another, which each read the theme); each sets --rpgc-scale. The zoom itself, native CSS zoom like the host's own UI scale (so the two multiply),
   is set once per surface, on the .rpgc that is not inside another .rpgc (the drawer root, a modal root, the content of the wide window, the
   float and the pop-out). The shells (.rpgc-wide-box, .rpgc-float) are not zoomed: their position, drag, clamp and saved size are real pixels, and
   they take their fixed sizes times --rpgc-scale. Lengths in viewport units are real pixels, so inside the zoomed content they divide by
   --rpgc-scale; a vw/vh unit is zoomed by Chromium but not by WebKit, so such lengths are written from the host's px variables (--app-scaled-viewport-*). 100% sets nothing. */
.pscale-80 { --rpgc-scale: .8; } .pscale-85 { --rpgc-scale: .85; } .pscale-90 { --rpgc-scale: .9; } .pscale-110 { --rpgc-scale: 1.1; } .pscale-120 { --rpgc-scale: 1.2; } .pscale-130 { --rpgc-scale: 1.3; }
.rpgc:is(.pscale-80, .pscale-85, .pscale-90, .pscale-110, .pscale-120, .pscale-130):not(.rpgc .rpgc) { zoom: var(--rpgc-scale); }
.rpgc.text-small { --hud-fs-m: 13px; --hud-fs-l: 15px; } .rpgc.text-large { --hud-fs-m: 16px; --hud-fs-l: 18px; }
@media (pointer: coarse), (max-width: 600px) { .rpgc.text-small { --hud-fs-m: 14px; --hud-fs-l: 16px; } .rpgc.text-large { --hud-fs-m: 17px; --hud-fs-l: 19px; } }
/* ── 1.9 panels ── */
.rpgc-you-head { display: flex; flex-wrap: wrap; gap: var(--hud-s2); }
.rpgc-vital.levelup .lbl { color: var(--hud-warn-text); } .rpgc-chip.levelup { margin-left: auto; }
/* R1 You: the mood beside the card's title is a lit pill; "Equipment:" and the line labels are the small-caps label (M5) */
.rpgc .rpgc-sec[data-open-key="you"] > summary .rpgc-sum-extra { padding: 2px var(--hud-s3); border: var(--hud-bw) solid var(--hud-accent-line); border-radius: var(--hud-r-pill); color: var(--hud-text); background: var(--hud-accent-soft); box-shadow: 0 0 10px -2px var(--hud-glow); }
.rpgc .rpgc-sec[data-open-key="you"] > .rpgc-body > .rpgc-note > .lbl, .rpgc .rpgc-sec[data-open-key="you"] > .rpgc-body > .rpgc-row > .lbl:first-child { font-variant: small-caps; font-size: var(--hud-fs-m); letter-spacing: .1em; font-weight: var(--hud-w-heavy); color: var(--hud-text); min-width: 0; }
.rpgc-modgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr)); gap: var(--hud-s1) var(--hud-s3); }
.rpgc-mod { display: flex; gap: var(--hud-s2); align-items: center; font-size: var(--hud-fs-m); cursor: pointer; } .rpgc-mod:not(.on) span { color: var(--hud-text-3); }
.rpgc-qcard { flex-direction: column; align-items: stretch; gap: 3px; } .rpgc-qcard .qhead { display: flex; align-items: center; flex-wrap: wrap; gap: var(--hud-s2); }
.rpgc-qcard .obj { font-size: var(--hud-fs-s); } .rpgc-qcard.focus { box-shadow: 0 0 0 1px var(--hud-warn) inset; } .rpgc .rpgc-mini.star { color: #f2cb55; }
.rpgc-float { --rpgc-vw: var(--app-scaled-viewport-width, calc(100vw / var(--lumiverse-ui-scale, 1))); --rpgc-vh: var(--app-scaled-viewport-height, calc(100vh / var(--lumiverse-ui-scale, 1)));
    position: fixed; z-index: 9990; width: calc(380px * var(--rpgc-scale, 1)); height: 70vh; min-width: min(calc(260px * var(--rpgc-scale, 1)), calc(var(--rpgc-vw) - 16px)); min-height: min(calc(160px * var(--rpgc-scale, 1)), calc(var(--rpgc-vh) - 16px)); max-width: calc(var(--rpgc-vw) - 16px); max-height: calc(var(--rpgc-vh) - 16px); display: flex; flex-direction: column; resize: both; overflow: hidden;
    color: var(--hud-text); font-family: var(--hud-font); border: var(--hud-bw) solid var(--hud-line); border-top-color: var(--hud-accent-line); border-radius: var(--hud-r-card); background: var(--hud-bg-2); box-shadow: var(--hud-shadow-float), 0 -1px 14px -6px var(--hud-glow); }
.rpgc-float.big { width: calc(640px * var(--rpgc-scale, 1)); height: 88vh; } .rpgc-float.min { height: auto !important; resize: none; } .rpgc-float.min > .rpgc { display: none; }
.rpgc-float-bar { display: flex; align-items: center; gap: var(--hud-s1); min-height: 40px; padding: var(--hud-s1) var(--hud-s2) var(--hud-s1) var(--hud-s3); cursor: move; user-select: none; touch-action: none; border-bottom: var(--hud-bw) solid var(--hud-line);
  background: var(--hud-top-glow) top / 100% 1px no-repeat, color-mix(in srgb, var(--hud-accent) 8%, var(--hud-glass)); color: var(--hud-text); }
.rpgc-float-bar button { min-width: 32px; min-height: 32px; border-radius: var(--hud-r-ctl); } .rpgc-float-bar button:hover { background: color-mix(in srgb, var(--hud-accent) 14%, transparent); color: var(--hud-text); }
.rpgc-float-bar .ttl { flex: 1; font-weight: var(--hud-w-heavy); font-size: var(--hud-fs-m); color: var(--hud-text); } .rpgc-float > .rpgc { flex: 1; overflow-y: auto; border-radius: 0 0 var(--hud-r-card) var(--hud-r-card); }
@media (pointer: coarse) { .rpgc-float-bar button { min-width: 44px; min-height: 44px; } }
.rpgc-parked { padding: 16px; }
.rpgc-weather-layer { position: fixed; inset: 0; pointer-events: none; overflow: hidden; }
.rpgc-wp { position: absolute; will-change: transform; }
.rpgc-snow { color: #fff; opacity: .85; animation: rpgc-fall linear infinite; top: -5%; }
.rpgc-rain { width: 2px; height: 14px; background: linear-gradient(transparent, rgba(174,194,224,.75)); animation: rpgc-rain linear infinite; top: -5%; }
.rpgc-mist { left: -20%; width: 140%; height: 40%; background: radial-gradient(ellipse at center, rgba(200,200,210,.16), transparent 70%); animation: rpgc-drift ease-in-out infinite alternate; }
.rpgc-leaf { color: rgba(210,200,170,.6); animation: rpgc-wind linear infinite; top: -5%; }
.rpgc-flash { position: absolute; inset: 0; background: rgba(255,255,255,.5); opacity: 0; animation: rpgc-flash ease-out infinite; }
.rpgc-glow { position: absolute; border-radius: 50%; filter: blur(30px); }
@keyframes rpgc-fall { to { transform: translateY(110vh) translateX(4vw); } }
@keyframes rpgc-rain { to { transform: translateY(110vh); } }
@keyframes rpgc-drift { to { transform: translateX(8%); } }
@keyframes rpgc-wind { to { transform: translate(110vw, 20vh) rotate(360deg); } }
@keyframes rpgc-flash { 0%,92%,100% { opacity: 0; } 94% { opacity: .8; } 96% { opacity: .1; } 98% { opacity: .6; } }
@media (prefers-reduced-motion: reduce) { .rpgc-wp, .rpgc-flash { animation: none !important; } .rpgc-flash { display: none; } }
@media (prefers-reduced-motion: reduce) { .rpgc .rpgc-bar > i { transition: none; } }
/* ── The guide: roomy lines, left-aligned, nothing justified ── */
.rpgc-guide { font-size: var(--hud-fs-m); line-height: 1.65; }
/* room between the guide's boxes: under Perch's card, and above each part's card (QA-5) */
.rpgc-guide > .rpgc-perch-card { margin-bottom: var(--hud-s2); }
.rpgc-guide > .rpgc-sec { margin-top: var(--hud-s2); }
.rpgc-guide .rpgc-body p { margin: 0 0 10px; }
.rpgc-guide h4 { margin: 14px 0 6px; font-size: var(--hud-fs-m); }
.rpgc-guide ul, .rpgc-guide ol { margin: 0 0 10px; padding-left: 20px; }
.rpgc-guide li { margin: 3px 0; }
.rpgc-guide code { font-family: var(--hud-mono); font-size: var(--hud-fs-s); padding: 0 4px; border-radius: 4px; background: var(--hud-field); overflow-wrap: anywhere; }
.rpgc-guide pre { white-space: pre-wrap; overflow-wrap: anywhere; font-family: var(--hud-mono); font-size: var(--hud-fs-s); line-height: 1.5; padding: var(--hud-s2) var(--hud-s3); border: var(--hud-bw) solid var(--hud-line-soft); border-radius: var(--hud-r-ctl); margin: 0 0 10px; background: var(--hud-field); }
.rpgc-guide table { width: 100%; border-collapse: collapse; margin: 0 0 12px; font-size: var(--hud-fs-s); line-height: 1.5; }
.rpgc-guide th, .rpgc-guide td { text-align: left; vertical-align: top; padding: 5px 6px; border-bottom: var(--hud-bw) solid var(--hud-line-soft); overflow-wrap: break-word; white-space: normal; }
.rpgc-guide th { font-weight: var(--hud-w-bold); color: var(--hud-text); }
.rpgc-guide .rpgc-guide-intro { font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc-guide input[type=search] { font-size: var(--hud-fs-m); margin: var(--hud-s2) 0 var(--hud-s3); }
.rpgc-guide mark { background: color-mix(in srgb, var(--hud-accent) 35%, transparent); color: inherit; border-radius: 3px; }
/* Minds (from FrankenSIM) */
.rpgc-mind { display: flex; flex-direction: column; gap: 4px; padding-top: 5px; margin-top: 2px; border-top: 1px dashed var(--hud-line-soft); }
.rpgc-mind .gt, .rpgc-pair .gt, .rpgc-chips.facets .gt { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); }
.rpgc-mind h5 { margin: var(--hud-s1) 0 0; font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); }
.rpgc-chip.feel { font-weight: 600; } .rpgc-chip.feel small { font-weight: 400; opacity: .85; }
.rpgc-chip.ax.warm { border-color: #5fae6e; } .rpgc-chip.ax.cold { border-color: #d9534f; }
.rpgc-chip.lead { font-weight: 600; }
.rpgc-chip.gate { display: inline-flex; align-items: center; gap: 4px; } .rpgc .rpgc-ladder.gate > i.on { background: #e889b4; }
.rpgc-chip.mode { border-color: #8a7fb8; }
.rpgc-tfdy { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr)); gap: 4px 12px; font-size: 12px; }
.rpgc-tfdy .ax { display: flex; align-items: center; justify-content: space-between; gap: 6px; } .rpgc-tfdy .lbl { color: var(--hud-text-2); }
.rpgc-ladder.tf > i.base { outline: 1px solid var(--hud-text-2); outline-offset: 1px; }
.rpgc-pair { display: flex; flex-direction: column; gap: 4px; padding: 6px 0 2px; border-top: 1px dotted var(--hud-line-soft); }
.rpgc-row.tight { gap: 6px; flex-wrap: wrap; align-items: center; }
.rpgc-ax .rpgc-relbar { position: relative; overflow: visible; } .rpgc-ax .rpgc-relbar > i { overflow: visible; }
.rpgc-ax .rpgc-relbar > b.set { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: #fff; opacity: .9; border-radius: 1px; }
.rpgc-ax .v .up { color: var(--hud-ok-text); } .rpgc-ax .v .down { color: var(--hud-danger-text); }
.rpgc-simwarn { font-size: 12px; color: var(--hud-warn-text); } .rpgc-simwarn.debt { color: var(--hud-danger-text); }
.rpgc-simlog { list-style: none; margin: 0; padding: 0; font-size: 11.5px; display: flex; flex-direction: column; gap: 2px; }
.rpgc-simlog .when { color: var(--hud-text-3); margin-right: 6px; }
.rpgc-agenda { display: flex; gap: 6px; align-items: baseline; font-size: 12px; } .rpgc-agenda.late .ic { filter: grayscale(.3); }
.rpgc-knows { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 3px; font-size: 12px; }
/* how | the fact, with where it came from on the line under it | ✕ (UI4-20: the source no longer squeezes the fact) */
.rpgc-knows li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; column-gap: 6px; align-items: baseline; }
.rpgc-knows li > .how { grid-column: 1; grid-row: 1; } .rpgc-knows li > .rpgc-mini { grid-column: 3; grid-row: 1; }
.rpgc-knows .fact { grid-column: 2; grid-row: 1; min-width: 0; overflow-wrap: break-word; } .rpgc-knows .src { grid-column: 2; grid-row: 2; font-size: 11px; color: var(--hud-text-3); }
.rpgc-knows li.wrong .fact { text-decoration: underline wavy var(--hud-danger); text-underline-offset: 3px; } .rpgc-knows li.wrong .src { color: var(--hud-danger-text); }
.rpgc-chekhov li { display: flex; gap: 6px; align-items: center; } .rpgc-chekhov li .mark { width: 14px; text-align: center; }
.rpgc-chekhov .grow { min-width: 0; overflow-wrap: break-word; } .rpgc-chekhov li.ripe .grow { font-weight: 600; } .rpgc-chekhov li.locked { opacity: .75; } .rpgc-chekhov li.fired .grow { text-decoration: line-through; opacity: .7; }
.rpgc-note.credit { border-left: 2px solid var(--hud-accent, #8c82ff); padding-left: 6px; }
/* ── 2.2 look ── */
.rpgc-thought { font-style: italic; border: var(--hud-bw) solid var(--hud-accent-line); border-left-width: 1px; border-radius: 14px; padding: 6px 11px; margin: 2px 0 9px;
    background: var(--hud-accent-soft); color: var(--hud-text); position: relative; }
.rpgc-thought::after { content: ''; position: absolute; left: 16px; bottom: -8px; width: 9px; height: 9px; border-radius: 50%; background: color-mix(in srgb, var(--hud-accent) 30%, transparent);
    box-shadow: -8px 6px 0 -2px color-mix(in srgb, var(--hud-accent) 30%, transparent); }
/* the day dial */
.rpgc-dial { display: flex; align-items: center; gap: var(--hud-s3); border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); padding: var(--hud-s3);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2);
    background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, linear-gradient(135deg, color-mix(in srgb, var(--hud-accent) 10%, transparent), transparent 70%) border-box, var(--hud-glass-2); }
.rpgc-dial .face { flex: 0 0 84px; width: 84px; height: 84px; color: var(--hud-accent-text); }
.rpgc-dial .face svg { width: 100%; height: 100%; display: block; }
/* the readings sit beside the dial while they have 200px, under it otherwise; two columns when there is room for both,
   one when the card is narrow (UI4-19) */
.rpgc-dial .read { flex: 1 1 200px; min-width: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 120px), 1fr)); gap: 2px 12px; } .rpgc-dial .read > * { min-width: 0; }
.rpgc-dial .big { grid-column: 1 / -1; display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.rpgc-dial .big b { font-size: var(--hud-fs-xxl); font-weight: var(--hud-w-heavy); letter-spacing: .01em; line-height: 1.1; font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; }
.rpgc-dial .cell { display: flex; flex-direction: column; border-top: var(--hud-bw) solid var(--hud-line-soft); padding-top: 3px; min-width: 0; }
.rpgc-dial .cell span { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); }
.rpgc-dial .cell b { font-weight: var(--hud-w-bold); font-size: var(--hud-fs-m); font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; overflow-wrap: break-word; }
/* Perch, the mascot */
.rpgc-perch-card { display: flex; align-items: center; gap: var(--hud-s3); border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); padding: var(--hud-s3);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc-perch-card img { width: 72px; height: 72px; border-radius: 14px; flex: 0 0 auto; }
.rpgc-perch-card b { display: block; font-size: var(--hud-fs-m); margin-bottom: 2px; }
/* easy reading: more air between letters, words and lines; upright text */
.rpgc.rpgc-easy { --hud-lh: 1.65; letter-spacing: .035em; word-spacing: .12em; }
.rpgc.rpgc-easy i, .rpgc.rpgc-easy em, .rpgc.rpgc-easy .rpgc-thought, .rpgc.rpgc-easy .chant { font-style: normal; }
.rpgc.rpgc-easy p, .rpgc.rpgc-easy li { max-width: 68ch; }
/* SCP Foundation (the world, not a theme): the stamp, the night grid and the code tag */
.rpgc-scp-stamp { display: inline-block; border: 2px solid #9c1c1c; color: #9c1c1c; padding: 1px 8px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; transform: rotate(-3deg); font-size: var(--hud-fs-xs); }
.rpgc-scp-nights { display: grid; grid-template-columns: repeat(12, 1fr); gap: 3px; margin: 2px 0; }
.rpgc-scp-nights i { height: 14px; border: 1px solid currentColor; display: block; } .rpgc-scp-nights i.done { background: currentColor; opacity: .55; } .rpgc-scp-nights i.now { background: #9c1c1c; border-color: #9c1c1c; }
.rpgc-scp-code { font-family: 'Courier New', ui-monospace, monospace; letter-spacing: .14em; background: #151515; color: #f3f2ee; padding: 0 6px; }
/* Characters: card facts and profiles */
.rpgc-sheet { display: flex; flex-direction: column; gap: 3px; padding-top: 5px; margin-top: 2px; border-top: 1px dashed var(--hud-line-soft); font-size: 12px; }
.rpgc-sheet .gt { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); }
.rpgc-sheet .row { display: flex; gap: 6px; align-items: baseline; } .rpgc-sheet .row .k { flex: 0 0 52px; color: var(--hud-text-2); font-size: var(--hud-fs-m); } .rpgc-sheet .row .v { flex: 1; }
.rpgc-sheet .row input { flex: 1; min-width: 0; }
.rpgc-levels { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 130px), 1fr)); gap: var(--hud-s2); }
.rpgc-level { appearance: none; text-align: left; border: var(--hud-bw) solid var(--hud-line-field); border-radius: var(--hud-r-ctl); padding: var(--hud-s2) var(--hud-s3); background: color-mix(in srgb, var(--hud-accent) 6%, var(--hud-glass)); color: var(--hud-text); font: inherit; cursor: pointer; display: flex; flex-direction: column; gap: 2px; }
.rpgc-level b { font-size: var(--hud-fs-m); } .rpgc-level span { font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc-level.on { border-color: var(--hud-accent); background: var(--hud-accent-soft); box-shadow: inset 0 0 0 1px var(--hud-accent), 0 0 12px -4px var(--hud-glow); }
/* Spell list (from the lorebook) */
.rpgc-spellbox { display: flex; flex-direction: column; gap: var(--hud-s2); padding: var(--hud-s3); border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc-spellbox .bar { display: flex; flex-wrap: wrap; gap: var(--hud-s2); align-items: center; }
.rpgc-spellbox .bar input[type=search] { flex: 1 1 10em; min-width: min(100%, 10em); }
.rpgc-spell { border-left: 3px solid var(--hud-line-field); padding-left: var(--hud-s3); margin: var(--hud-s1) 0; }
.rpgc-spell > summary { cursor: pointer; display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2); min-height: max(40px, var(--hud-ctl-h)); font-size: var(--hud-fs-m); } .rpgc-spell > summary .rk { color: var(--hud-text-2); font-size: var(--hud-fs-s); }
.rpgc-spell.known { border-left-color: var(--hud-ok); } .rpgc-spell.reach { border-left-color: var(--hud-accent); } .rpgc-spell.next { border-left-color: var(--hud-warn); border-left-style: dashed; }
.rpgc-spell.locked > summary, .rpgc-spell.special > summary { color: var(--hud-text-2); }
.rpgc-spell .body { display: flex; flex-direction: column; gap: var(--hud-s1); font-size: var(--hud-fs-m); padding: var(--hud-s1) 0 var(--hud-s2); }
.rpgc-spell .chant { font-style: italic; color: var(--hud-text-2); }
.rpgc-chip.snext { border-style: dashed; }
.rpgc-spellnote { font-size: var(--hud-fs-m); border: var(--hud-bw) solid var(--hud-line); border-radius: var(--hud-r-ctl); padding: var(--hud-s2) var(--hud-s3); display: flex; flex-wrap: wrap; gap: var(--hud-s2); align-items: center; }
.rpgc-spellnote.study { border-color: var(--hud-accent); } .rpgc-spellnote.up { border-color: var(--hud-ok); }
/* Gates (card progression) */
.rpgc-gate { display: flex; flex-direction: column; gap: 4px; padding-top: 5px; margin-top: 2px; border-top: 1px dashed var(--hud-line-soft); }
.rpgc-gate .gt, .rpgc-gateroad .gt { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); }
.rpgc-chip.gnow { font-weight: 600; }
.rpgc-chip.gopen { border-style: dashed; }
.rpgc-gatemap { display: flex; flex-wrap: wrap; align-items: center; gap: 3px; }
.rpgc-gatemap .st { min-width: 20px; height: 20px; padding: 0 5px; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; border-radius: 99px; border: var(--hud-bw) solid var(--hud-line); font-size: 11px; line-height: 1; color: var(--hud-text-3); }
.rpgc-gatemap .st.done { border-color: var(--hud-ok); color: var(--hud-ok-text); }
.rpgc-gatemap .st.now { background: var(--hud-strong); border-color: var(--hud-accent); color: var(--hud-on-strong); font-weight: 700; }
.rpgc-gatemap .st.open { border-style: dashed; border-color: var(--hud-warn); color: var(--hud-warn-text); }
.rpgc-gatemap .st.closed { text-decoration: line-through; opacity: .55; }
.rpgc-gatemap .st.side { border-radius: 4px; }
.rpgc-gatemap .arrow { color: var(--hud-text-3); font-size: 10px; }
.rpgc-gatepend { display: flex; flex-direction: column; gap: 3px; font-size: 12px; border: var(--hud-bw) solid var(--hud-warn); border-radius: 6px; padding: 4px 6px; }
.rpgc-gateroad { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; font-size: 12px; }
.rpgc-gateroad li { display: flex; flex-direction: column; gap: 1px; padding-left: 8px; border-left: 2px solid var(--hud-line); }
.rpgc-gateroad li.done { border-left-color: var(--hud-ok); } .rpgc-gateroad li.now { border-left-color: var(--hud-accent); } .rpgc-gateroad li.open { border-left-color: var(--hud-warn); border-left-style: dashed; }
.rpgc-gateroad li.locked, .rpgc-gateroad li.closed { opacity: .72; }
.rpgc-gateroad .ph { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; } .rpgc-gateroad .ph b { font-weight: 600; }
.rpgc-gateroad .trig { color: var(--hud-text-2); }
.rpgc-gatewait { font-size: 12px; color: var(--hud-warn-text); }
.rpgc-spell.thin { display: block; padding: var(--hud-s1) var(--hud-s2) var(--hud-s1) var(--hud-s3); font-size: var(--hud-fs-m); color: var(--hud-text-2); }
.rpgc-spell.thin .rpgc-chip { font-size: var(--hud-fs-xs); }
.rpgc-spirits .rpgc-spirit { margin: var(--hud-s2) 0; padding: 0; border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc-spirits .rpgc-spirit > summary { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2); cursor: pointer; min-height: var(--hud-tap); padding: var(--hud-s2) var(--hud-s3); font-size: var(--hud-fs-m); font-weight: var(--hud-w-medium);
  background: color-mix(in srgb, var(--hud-accent) 6%, transparent); border-radius: calc(var(--hud-r-panel) - 1px); list-style: none; }
.rpgc-spirits .rpgc-spirit[open] > summary { border-radius: calc(var(--hud-r-panel) - 1px) calc(var(--hud-r-panel) - 1px) 0 0; border-bottom: var(--hud-bw) solid var(--hud-line-soft); }
.rpgc-spirits .rpgc-spirit > :not(summary) { margin-left: var(--hud-s3); margin-right: var(--hud-s3); }
.rpgc-spirits .rpgc-spirit > :last-child:not(summary) { margin-bottom: var(--hud-s3); }
.rpgc-spirits .rpgc-spirit > summary + * { margin-top: var(--hud-s2); }
.rpgc-rungs { display: flex; flex-wrap: wrap; gap: var(--hud-s1); margin: var(--hud-s2) 0 var(--hud-s1); }
.rpgc-rungs span { flex: 1 1 4.5em; min-width: 0; overflow-wrap: anywhere; padding: 2px var(--hud-s1); text-align: center; font-size: var(--hud-fs-xs); border-radius: var(--hud-r-pill); border: var(--hud-bw) solid var(--hud-line-field); color: var(--hud-text-3); }
.rpgc-rungs span.past { color: var(--hud-text-2); background: var(--hud-accent-soft); }
.rpgc-rungs span.now { color: var(--hud-on-strong); background: var(--hud-strong); border-color: var(--hud-accent); font-weight: var(--hud-w-bold); }
.rpgc-chip.el-fire { border-color: #d9583b; color: #f08a6a; } .rpgc-chip.el-water { border-color: #3b7fd9; color: #7fb2f0; }
.rpgc-chip.el-wind { border-color: #3bb07a; color: #79d6a6; } .rpgc-chip.el-earth { border-color: #a27a45; color: #d1a66d; }
.rpgc-chip.el-yin { border-color: #7a52c7; color: #b494ef; } .rpgc-chip.el-yang { border-color: #d6b03a; color: #f0d27a; }
.rpgc-clauses .lbl { display: block; margin-top: var(--hud-s2); font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); }
/* ───────── 2.5: powers and race ───────── */
.rpgc-powers .rpgc-power { margin: var(--hud-s2) 0; padding: 0; border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc-powers .rpgc-power > summary { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2); cursor: pointer; min-height: var(--hud-tap); padding: var(--hud-s2) var(--hud-s3); font-size: var(--hud-fs-m); font-weight: var(--hud-w-medium);
  background: color-mix(in srgb, var(--hud-accent) 6%, transparent); border-radius: calc(var(--hud-r-panel) - 1px); list-style: none; }
.rpgc-powers .rpgc-power[open] > summary { border-radius: calc(var(--hud-r-panel) - 1px) calc(var(--hud-r-panel) - 1px) 0 0; border-bottom: var(--hud-bw) solid var(--hud-line-soft); }
.rpgc-powers .rpgc-power > :not(summary) { margin-left: var(--hud-s3); margin-right: var(--hud-s3); }
.rpgc-powers .rpgc-power > :last-child:not(summary) { margin-bottom: var(--hud-s3); }
.rpgc-powers .rpgc-power > summary + * { margin-top: var(--hud-s2); }
/* a fold placed inside one of the magic panels (the rules behind the powers, the spirits you may meet, a school of the spell list) is an inset fold as well (§b1) */
.rpgc-powers > .rpgc-subdet, .rpgc-spirits > .rpgc-subdet, .rpgc-spellbox .rpgc-subdet { margin: var(--hud-s2) 0; padding: 0; border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc-powers > .rpgc-subdet > summary, .rpgc-spirits > .rpgc-subdet > summary, .rpgc-spellbox .rpgc-subdet > summary { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2); cursor: pointer; min-height: var(--hud-tap); padding: var(--hud-s2) var(--hud-s3); margin: 0; font-size: var(--hud-fs-m); font-weight: var(--hud-w-medium);
  background: color-mix(in srgb, var(--hud-accent) 6%, transparent); border-radius: calc(var(--hud-r-panel) - 1px); list-style: none; color: var(--hud-text); }
.rpgc-powers > .rpgc-subdet[open] > summary, .rpgc-spirits > .rpgc-subdet[open] > summary, .rpgc-spellbox .rpgc-subdet[open] > summary { border-radius: calc(var(--hud-r-panel) - 1px) calc(var(--hud-r-panel) - 1px) 0 0; border-bottom: var(--hud-bw) solid var(--hud-line-soft); }
.rpgc-powers > .rpgc-subdet > :not(summary), .rpgc-spirits > .rpgc-subdet > :not(summary), .rpgc-spellbox .rpgc-subdet > :not(summary) { margin-left: var(--hud-s3); margin-right: var(--hud-s3); }
.rpgc-powers > .rpgc-subdet > :last-child:not(summary), .rpgc-spirits > .rpgc-subdet > :last-child:not(summary), .rpgc-spellbox .rpgc-subdet > :last-child:not(summary) { margin-bottom: var(--hud-s3); }
.rpgc-powers > .rpgc-subdet > summary + *, .rpgc-spirits > .rpgc-subdet > summary + *, .rpgc-spellbox .rpgc-subdet > summary + * { margin-top: var(--hud-s2); }
.rpgc-powers .fam-affliction { border-color: color-mix(in srgb, var(--hud-danger) 50%, var(--hud-line)); border-top-color: transparent; }
.rpgc-powers .fam-staged { border-color: color-mix(in srgb, var(--hud-accent) 50%, var(--hud-line)); border-top-color: transparent; }
.rpgc-powers .fam-gift { border-color: color-mix(in srgb, var(--hud-warn) 45%, var(--hud-line)); border-top-color: transparent; }
.rpgc-pcount { margin-left: auto; font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc-pentry { margin: var(--hud-s2) 0 var(--hud-s1); } .rpgc-pentry h5 { margin: var(--hud-s1) 0; font-size: var(--hud-fs-m); }
/* the names take what they need up to 40% of the card; in a narrow card each value goes under its name (UI4-21) */
.rpgc-pfields { display: grid; grid-template-columns: fit-content(40%) minmax(0, 1fr); gap: 3px 10px; margin: 4px 0; font-size: var(--hud-fs-m); }
.rpgc-pfields dt { color: var(--hud-text-2); } .rpgc-pfields dd { margin: 0; }
@container (max-width: 21.33em) { .rpgc-pfields { grid-template-columns: minmax(0, 1fr); row-gap: 0; } .rpgc-pfields dd { margin-bottom: 4px; } }
.rpgc-racehead { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2); } .rpgc-racehead .nm { font-size: var(--hud-fs-l); font-weight: var(--hud-w-bold); }
.rpgc-racetower { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2); margin: var(--hud-s2) 0 2px; font-size: var(--hud-fs-s); }
.rpgc-racetower .fl { padding: 2px 10px; border-radius: var(--hud-r-pill); border: var(--hud-bw) solid var(--hud-line-field); overflow-wrap: break-word; }
.rpgc-racetower .fl.now { border-color: var(--hud-accent); color: var(--hud-accent-text); font-weight: var(--hud-w-bold); }
.rpgc-racetower .fl.folded { opacity: .6; font-style: italic; } .rpgc-racetower .up { color: var(--hud-text-3); font-size: var(--hud-fs-xs); }
.rpgc-racebody { display: grid; grid-template-columns: 160px 1fr; gap: var(--hud-s3); align-items: start; margin: var(--hud-s2) 0; }
.rpgc-racepic svg { width: 100%; height: auto; display: block; filter: drop-shadow(0 0 3px var(--hud-glow)); }
/* the sketch: a thin glowing accent outline on an 8% accent fill (R2-race-1) */
.rpgc .rpgc-racepic .body, .rpgc .rpgc-racepic .body * { fill: color-mix(in srgb, var(--hud-accent) 8%, transparent); stroke: var(--hud-accent); stroke-width: 1.4; }
.rpgc .rpgc-racepic .limb { fill: none !important; stroke: var(--hud-accent) !important; stroke-width: 1.4; stroke-linecap: round; }
/* a limb that carries its own width (a serpent's or naga's body, a dragon's neck, antennae) is a thick band, not a limb line: it keeps that width, in the soft accent */
.rpgc .rpgc-racepic .limb[style*="stroke-width"]:not([data-part="antennae"]) { stroke: color-mix(in srgb, var(--hud-accent) 30%, transparent) !important; }
.rpgc-racepic .ghost, .rpgc-racepic .ghost * { fill: none; stroke: var(--hud-text-3); stroke-width: 1.4; stroke-dasharray: 3 3; }
.rpgc-racepic .ghost .limb { stroke-width: 1.4 !important; stroke: var(--hud-text-3) !important; }
.rpgc-racepic .sh * { fill: color-mix(in srgb, var(--hud-accent) 70%, transparent); stroke: var(--hud-accent); stroke-width: 1.2; }
.rpgc-racepic .hid * { fill: color-mix(in srgb, var(--hud-accent) 12%, transparent); stroke: var(--hud-accent); stroke-width: 1.4; stroke-dasharray: 4 3; }
.rpgc-racepic .line { fill: none !important; stroke-width: 3 !important; }
.rpgc-racepic .gauze { fill: color-mix(in srgb, var(--hud-accent) 26%, transparent) !important; stroke: color-mix(in srgb, var(--hud-accent) 80%, transparent) !important; stroke-width: 1.2 !important; }
.rpgc-racepic .halo { fill: none; stroke: var(--hud-warn); stroke-width: 2.4; } .rpgc-racepic .mark { fill: var(--hud-danger); }
.rpgc-racepic .bone { fill: var(--hud-glass); stroke: var(--hud-glass); stroke-width: 2.4; }
.rpgc-racepic .tex { fill: none; stroke: var(--hud-glass); stroke-width: 1.4; }
.rpgc-racepic .cap { font-size: 11px; text-anchor: middle; fill: var(--hud-text-3); }
/* ───────── 2.6: Body & health ───────── */
/* Body & Health 2 (Wave 4B, Design 2, B1): the card's body is a column of inset panels. Resources on top; the figure card (task 81) beside
   Selected area and Protection once the card is 42.6em wide (640 px at its 15 px text; em, so WebKit's Panel size zoom moves with it, Q80-4),
   one column below; then the wound list, today's vitality and gone lines, the vitality strip, the rest of today's card and the key. */
/* the four panels of the card's top take today's inset-panel look (contract §b1), which only reaches a body's direct children */
.rpgc :is(.rpgc-hlres, .rpgc-hlfig, .rpgc-hlsel, .rpgc-hlprot) { min-width: 0; margin: 0; padding: var(--hud-s3); border: var(--hud-bw) solid var(--hud-line);
  border-top-color: transparent; border-radius: var(--hud-r-panel); background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2);
  display: flex; flex-direction: column; gap: var(--hud-s2); }
.rpgc :is(.rpgc-hlres, .rpgc-hlprot) > h5:first-child { display: flex; align-items: center; gap: var(--hud-s2); min-height: 28px;
  margin: calc(var(--hud-s1) * -1) calc(var(--hud-s3) * -1) var(--hud-s1); padding: 0 var(--hud-s3) var(--hud-s2); border-bottom: var(--hud-bw) solid var(--hud-line-soft); }
@container (max-width: 21.3em) { .rpgc :is(.rpgc-hlres, .rpgc-hlfig, .rpgc-hlsel, .rpgc-hlprot) { padding: var(--hud-s2); }
  .rpgc :is(.rpgc-hlres, .rpgc-hlprot) > h5:first-child { margin: calc(var(--hud-s1) * -1) calc(var(--hud-s2) * -1) var(--hud-s1); padding: 0 var(--hud-s2) var(--hud-s2); } }
/* a header's action (Customize, Edit): a 44 px target that does not make the header strip taller */
.rpgc .rpgc-hlact { appearance: none; margin: -8px 0 -8px auto; min-height: var(--hud-tap); min-width: var(--hud-tap); padding: 0 var(--hud-s3); display: inline-flex; align-items: center;
  justify-content: center; gap: var(--hud-s1); border: var(--hud-bw) solid var(--hud-line-field); border-radius: var(--hud-r-ctl); background: var(--hud-glass); color: var(--hud-text);
  font: inherit; font-size: var(--hud-fs-s); font-weight: var(--hud-w-medium); cursor: pointer; white-space: nowrap; }
.rpgc .rpgc-hlact[aria-expanded="true"] { border-color: var(--hud-accent-line); background: color-mix(in srgb, var(--hud-accent) 12%, var(--hud-glass)); }
.rpgc .rpgc-hlact:focus-visible { outline: 2px solid var(--hud-accent); outline-offset: 2px; }

/* B5 Resources: up to three cards; a segmented meter each */
.rpgc .rpgc-hlrcs { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--hud-s2); }
/* the row layout (desk-2): icon, name, value at the right ("of 5,000 mL" under it), the meter across; a narrow card lists the three as rows like
   this, a wide one (42.6em and up) sets them side by side */
.rpgc .rpgc-hlrc { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; grid-template-areas: "ico name val" "ico name sub" "bar bar bar";
  gap: 0 var(--hud-s2); align-items: center; min-width: 0; padding: var(--hud-s2) var(--hud-s2) var(--hud-s1); border: var(--hud-bw) solid var(--hud-line-soft);
  border-radius: var(--hud-r-ctl); background: linear-gradient(180deg, color-mix(in srgb, var(--tn) 7%, transparent), transparent 70%); }
.rpgc .rpgc-hlrc > .hico { grid-area: ico; align-self: center; }
.rpgc .rpgc-hlrc .name { grid-area: name; min-width: 0; font-weight: var(--hud-w-bold); color: var(--hud-text); overflow-wrap: break-word; }
.rpgc .rpgc-hlrc .val { grid-area: val; justify-self: end; font-family: var(--hud-mono); font-size: var(--hud-fs-m); color: var(--hud-text); white-space: nowrap; font-variant-numeric: tabular-nums; }
.rpgc .rpgc-hlrc .sub { grid-area: sub; justify-self: end; font-size: var(--hud-fs-xs); color: var(--hud-text-2); white-space: nowrap; }
.rpgc .rpgc-hlrc:not(:has(.sub)) { grid-template-areas: "ico name val" "ico name val" "bar bar bar"; }
.rpgc .rpgc-hlrc .rpgc-seg { grid-area: bar; margin-top: var(--hud-s1); }
/* three small cards in a row (phone-2), between 21em and 42.59em of card body: the icon and the name on the first line, the value under them, "of 5,000 mL"
   under that, and the meter at the foot of the card, so the three meters line up whatever the card above them holds. The thresholds are in em, not px: WebKit
   compares a px container query with the zoomed width under the Panel size zoom, while an em one moves with the zoom in both engines (Q80-4). The name is kept
   whole beside the icon; a strip whose names have a word over 8 letters (.long, set by the renderer) keeps the row layout. */
@container (min-width: 21em) and (max-width: 42.59em) {
  .rpgc .rpgc-hlrcs:not(.long) { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--hud-s1); }
  .rpgc .rpgc-hlrcs:not(.long) > .rpgc-hlrc { grid-template-columns: auto minmax(0, 1fr); grid-template-rows: auto auto auto 1fr; grid-template-areas: "ico name" "val val" "sub sub" "bar bar";
    gap: 2px var(--hud-s1); align-items: center; padding: var(--hud-s2) 6px var(--hud-s1); }
  .rpgc .rpgc-hlrcs:not(.long) > .rpgc-hlrc > .hico { width: 26px; height: 26px; }
  .rpgc .rpgc-hlrcs:not(.long) > .rpgc-hlrc .name { font-size: var(--hud-fs-s); white-space: nowrap; }
  .rpgc .rpgc-hlrcs:not(.long) > .rpgc-hlrc :is(.val, .sub) { justify-self: start; }
  .rpgc .rpgc-hlrcs:not(.long) > .rpgc-hlrc .val { font-size: var(--hud-fs-s); }
  .rpgc .rpgc-hlrcs:not(.long) > .rpgc-hlrc .rpgc-seg { align-self: end; margin-top: var(--hud-s1); }
}
/* the compact value (phone-2's "Mana 65", "Stamina 42"): under 27em of card body (405 px at the card's 15 px text, 378 px at the desktop's 14 px: every phone in
   portrait and the desktop drawer) the value is the current amount alone, "65" and "4,200 mL"; " / 100" and "of 5,000 mL" are left out of the picture, and the
   meter's aria-valuetext keeps the full value ("65 of 100", "4,200 mL of 5,000 mL") */
@container (min-width: 21em) and (max-width: 26.99em) {
  .rpgc .rpgc-hlrcs:not(.long) > .rpgc-hlrc :is(.max, .sub) { display: none; }
}
/* a very narrow card (under 16em: the iPhone SE at UI 125% in the wide window): the value goes under the name, so neither is squeezed */
@container (max-width: 15.99em) {
  .rpgc .rpgc-hlrc, .rpgc .rpgc-hlrc:not(:has(.sub)) { grid-template-columns: auto minmax(0, 1fr); grid-template-areas: "ico name" "val val" "sub sub" "bar bar"; }
  .rpgc .rpgc-hlrc :is(.val, .sub) { justify-self: start; }
}
@container (min-width: 42.6em) { .rpgc .rpgc-hlrcs { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
/* Customize (Q3): which meters the strip shows, as check chips; the panel opens under the header */
.rpgc .rpgc-hlcust { display: flex; flex-direction: column; gap: var(--hud-s2); padding-bottom: var(--hud-s2); border-bottom: var(--hud-bw) solid var(--hud-line-soft); }
.rpgc .rpgc-hlcust > p { margin: 0; font-size: var(--hud-fs-s); color: var(--hud-text-2); }

/* the segmented meter (B5, B7): a 2 px track, six diamond ticks, the fill in the tone and a bright dot at the value */
.rpgc .rpgc-seg { position: relative; display: block; height: 12px; margin: 0 5px; background: linear-gradient(var(--hud-track), var(--hud-track)) center / 100% 2px no-repeat; }
.rpgc .rpgc-seg > b { position: absolute; top: 3px; width: 6px; height: 6px; margin-left: -3px; transform: rotate(45deg); box-sizing: border-box;
  border: var(--hud-bw) solid var(--hud-line-field); background: var(--hud-bg-2); }
.rpgc .rpgc-seg > b.on { border-color: var(--tn); background: color-mix(in srgb, var(--tn) 45%, var(--hud-bg-2)); }
.rpgc .rpgc-seg > i { position: absolute; left: 0; top: 5px; height: 2px; width: var(--v); background: var(--tn); box-shadow: 0 0 6px color-mix(in srgb, var(--tn) 60%, transparent); }
.rpgc .rpgc-seg > i::after { content: ''; position: absolute; right: -4px; top: -3px; width: 8px; height: 8px; border-radius: 50%; background: color-mix(in srgb, var(--tn) 35%, #fff); box-shadow: 0 0 8px var(--tn); }
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-seg > i { box-shadow: none; }
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-seg > i::after { background: var(--tn); box-shadow: 0 0 0 2px var(--hud-bg-2); }

/* B1 the two columns: the figure card left, the Selected area above Protection right */
.rpgc .rpgc-hl2 { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--hud-s3); align-items: start; }
@container (min-width: 42.6em) {
  .rpgc .rpgc-hl2 { grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr); grid-template-rows: auto 1fr; }
  .rpgc .rpgc-hl2 > :first-child { grid-column: 1; grid-row: 1 / span 2; }
  .rpgc .rpgc-hl2 > :is(.rpgc-hlsel, .rpgc-hlprot) { grid-column: 2; }
}
/* Q80-1: in the wide window the Body card spans the page (its cards are CSS columns 412 px wide), so it reaches the two-column layout; the cards before it
   flow above in columns, the ones after it below */
.rpgc-wcols > details.rpgc-sec[data-open-key="health"] { column-span: all; }

/* B6 Selected area: a 4 px edge in the step colour, the zone glyph, the name, Edit; pills; the wound's line */
.rpgc .rpgc-hlsel { border-left: 4px solid var(--tn); padding-left: calc(var(--hud-s3) - 2px);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, linear-gradient(90deg, var(--tn-soft), transparent 45%), var(--hud-glass-2); }
/* the header: glyph, title, Edit in one wrapping row. The title is never narrower than its longest word ("forearm"), so in a narrow card Edit goes to its own
   line before a word could break */
.rpgc .rpgc-hlsel > header { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2) var(--hud-s3); }
.rpgc .rpgc-hlsel > header > .ttl { flex: 1 1 0; min-width: min-content; display: flex; flex-direction: column; }
.rpgc .rpgc-hlsel .lbl { font-size: var(--hud-fs-xs); color: var(--hud-text-2); }
.rpgc .rpgc-hlsel > header h5 { margin: 0; font-size: var(--hud-fs-xl); line-height: var(--hud-lh-tight); overflow-wrap: break-word; }
.rpgc .rpgc-hlsel > header > .rpgc-hlact { margin: 0 0 0 auto; }
/* the picture of the part, in a box: dark, a thin outline in the step's tone, as the pills. The part and its bones in its step's colour (--sc), the rest faint */
.rpgc .rpgc-hlzg { flex: none; display: grid; place-items: center; width: 60px; height: 60px; overflow: hidden; box-sizing: border-box;
  border: var(--hud-bw) solid color-mix(in srgb, var(--tn) 75%, var(--hud-line)); border-radius: var(--hud-r-ctl);
  background: color-mix(in srgb, var(--hud-bg) 65%, var(--hud-glass-2)); box-shadow: inset 0 0 6px color-mix(in srgb, var(--tn) 16%, transparent); }
.rpgc .rpgc-hlzg .beside { opacity: .3; } .rpgc .rpgc-hlzg .beside :is(.pb, .pw > *, .pk > *) { fill: var(--hud-text-2); stroke: var(--hud-text-2); }
.rpgc .rpgc-hlzg .bz { --bone: color-mix(in srgb, var(--sc) 42%, #fff); }
.rpgc .rpgc-hlzg .out > * { stroke: var(--hud-missing); stroke-width: 1.2; stroke-dasharray: 3 3; vector-effect: non-scaling-stroke; } .rpgc .rpgc-hlzg .hatch { stroke: var(--hud-missing); stroke-width: 1.1; }
.rpgc .rpgc-hlpills { display: flex; flex-wrap: wrap; gap: 6px; }
/* a pill (desk-2): a dark frosted fill (the theme's background over the inset panel, opaque, as every surface is: no backdrop blur), a thin outline in its tone with
   a tight glow, the text bright (--hud-text) and the icon in its tone. The same on the Selected area and in the key. On Paper and Parchment the fill is their own
   light background, with no wash and no glow, and the outline is the tone 80% with the text colour (3:1 for every tone there). */
.rpgc .rpgc-pill { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 6px; border: var(--hud-bw) solid var(--tn);
  background: linear-gradient(180deg, color-mix(in srgb, var(--tn) 10%, transparent), transparent 75%), color-mix(in srgb, var(--hud-bg) 65%, var(--hud-glass-2));
  box-shadow: 0 0 6px color-mix(in srgb, var(--tn) 40%, transparent), inset 0 0 6px color-mix(in srgb, var(--tn) 16%, transparent);
  color: var(--hud-text); font-weight: var(--hud-w-medium); }
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-pill { border-color: color-mix(in srgb, var(--tn) 80%, var(--hud-text)); background: color-mix(in srgb, var(--hud-bg) 65%, var(--hud-glass-2)); box-shadow: none; }
/* the phone: the pills in two columns when they do not fit one row (phone-2); a long one takes the row */
@container (max-width: 42.59em) { .rpgc .rpgc-hlsel .rpgc-hlpills > .rpgc-pill { flex: 1 1 calc(50% - 3px); min-width: min(100%, 8.5em); } }
.rpgc .rpgc-hlline { margin: 0; color: var(--hud-text); overflow-wrap: break-word; }
/* Edit: the zone's own controls, moved in from the card (the Treat tray) */
.rpgc .rpgc-hledit { display: flex; flex-direction: column; gap: var(--hud-s2); padding-top: var(--hud-s2); border-top: var(--hud-bw) solid var(--hud-line-soft); }
.rpgc .rpgc-hledit > .rpgc-set { padding: 0; border: 0; background: none; }

/* B7 Protection: groups, rows (the armour's picture, "Name · Zone", meter and %), empty lines, the footer */
.rpgc .rpgc-hlprot { container: hlprot / inline-size; }
.rpgc .rpgc-hlprot > h6 { margin: var(--hud-s1) 0 0; font-size: var(--hud-fs-xs); font-weight: var(--hud-w-bold); color: var(--hud-text-2); letter-spacing: var(--hud-caps-track); text-transform: uppercase; }
.rpgc .rpgc-hlprow { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; grid-template-areas: "ico name pct" "ico bar bar"; gap: 2px var(--hud-s2); align-items: center; }
.rpgc .rpgc-hlprow:not(:has(.rpgc-seg)) { grid-template-areas: "ico name pct"; }
.rpgc .rpgc-hlprow > .hico { grid-area: ico; width: 34px; height: 38px; }
.rpgc .armpic .pa { fill: color-mix(in srgb, var(--tn) 82%, #fff); } .rpgc .armpic .ph { fill: color-mix(in srgb, var(--tn) 18%, #fff); }
.rpgc:is(.theme-paper, .theme-parchment) .armpic .pa { fill: var(--tn); } .rpgc:is(.theme-paper, .theme-parchment) .armpic .ph { fill: color-mix(in srgb, var(--tn) 60%, #000); }
.rpgc .rpgc-hlprow .nm { grid-area: name; min-width: 0; color: var(--hud-text); overflow-wrap: break-word; }
.rpgc .rpgc-hlprow .nm .zn { color: var(--hud-text-2); }
.rpgc .rpgc-hlprow .rpgc-seg { grid-area: bar; }
.rpgc .rpgc-hlprow .pct { grid-area: pct; justify-self: end; font-family: var(--hud-mono); font-size: var(--hud-fs-s); color: var(--hud-text); white-space: nowrap; }
.rpgc .rpgc-hlprow .word { grid-area: pct; justify-self: end; font-size: var(--hud-fs-s); color: var(--hud-text-2); }
@container hlprot (min-width: 28em) {
  .rpgc .rpgc-hlprow { grid-template-columns: 44px minmax(0, 1fr) minmax(72px, 30%) 3.5em; grid-template-areas: "ico name bar pct"; }
  .rpgc .rpgc-hlprow > .hico { width: 44px; height: 44px; }
  .rpgc .rpgc-hlprow:not(:has(.rpgc-seg)) { grid-template-areas: "ico name name pct"; }
}
.rpgc .rpgc-hlprot .none { margin: 0; font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc .rpgc-hlprot .foot { margin: var(--hud-s1) 0 0; font-size: var(--hud-fs-s); font-style: italic; color: var(--hud-text-2); }

/* the wound list (B1 item 3): today's rows, the dot replaced by the wound's icon */
.rpgc .rpgc-hlwounds > li > .hico { align-self: center; }

/* B8 Injury severity: a closed fold; the six swatches over one bar, their words; the alert pills; the care pills */
.rpgc .rpgc-hlkey .rpgc-hlsteps { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px 6px; align-items: start; }
.rpgc .rpgc-hlsteps .sw { height: 22px; margin: 0 3px; border-radius: 6px; transform: skewX(-14deg); box-sizing: border-box; border: 1.5px solid var(--sc);
  background: color-mix(in srgb, var(--sc) 14%, transparent); box-shadow: 0 0 6px -1px color-mix(in srgb, var(--sc) 60%, transparent); }
.rpgc .rpgc-hlsteps .sw.s-missing { border-style: dashed; box-shadow: none;
  background: repeating-linear-gradient(45deg, color-mix(in srgb, var(--hud-missing) 55%, transparent) 0 1.5px, transparent 1.5px 5px); }
.rpgc .rpgc-hlsteps .bar { grid-column: 1 / -1; height: 4px; border-radius: 2px;
  background: linear-gradient(90deg, var(--hud-ok) 4%, var(--hud-lime) 24%, var(--hud-warn) 42%, var(--hud-orange) 60%, var(--hud-danger) 78%, var(--hud-missing) 90%); }
.rpgc .rpgc-hlsteps .w { text-align: center; font-size: var(--hud-fs-xs); line-height: var(--hud-lh-tight); color: var(--hud-text); }
/* six steps in a row need about 62 px a step ("Scratched"); in a narrower card (under 28.6em) they go three to a row, each word under its swatch (children: 6
   swatches, the bar, 6 words), and the gradient bar is left out */
@container (max-width: 28.59em) {
  .rpgc .rpgc-hlkey .rpgc-hlsteps { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .rpgc .rpgc-hlsteps > :nth-child(-n+3) { grid-row: 1; }
  .rpgc .rpgc-hlsteps > :nth-child(n+8):nth-child(-n+10) { grid-row: 2; }
  .rpgc .rpgc-hlsteps > :nth-child(n+4):nth-child(-n+6) { grid-row: 3; }
  .rpgc .rpgc-hlsteps > :nth-child(n+11) { grid-row: 4; }
  .rpgc .rpgc-hlsteps > .bar { display: none; }
}
.rpgc .rpgc-hlkey .rpgc-hlpills { padding-top: var(--hud-s2); border-top: var(--hud-bw) solid var(--hud-line-soft); }
.rpgc .rpgc-pill.pulse .hico { animation: rpgc-hlbeat 2.4s ease-in-out infinite; }
@keyframes rpgc-hlbeat { 0%, 100% { filter: drop-shadow(0 0 2px var(--tn)); } 50% { filter: drop-shadow(0 0 6px var(--tn)); } }
@media (prefers-reduced-motion: reduce) { .rpgc .rpgc-pill.pulse .hico { animation: none; } }
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-pill.pulse .hico { animation: none; }
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-hlsteps .sw { box-shadow: none; }

/* today's vitality strip (.rpgc-hlside: the capacities, the meters, the chart switch) under the wound list: a column of its own in the card's body */
.rpgc .rpgc-body > .rpgc-hlside { display: flex; flex-direction: column; gap: var(--hud-s3); min-width: 0; }
.rpgc .rpgc-body > .rpgc-hlside > .rpgc-mini { align-self: flex-start; }
@container (max-width: 21.33em) { .rpgc .rpgc-hlcaps { padding: var(--hud-s1) var(--hud-s2); } }
/* the figure's own inset panel on a faint 16px accent grid (R2-body-a-1), the figure centred in it */
.rpgc .rpgc-hlmap { margin: 0; padding: var(--hud-s2); display: flex; align-items: center; justify-content: center;
  border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box,
    repeating-linear-gradient(0deg, color-mix(in srgb, var(--hud-accent) 7%, transparent) 0 1px, transparent 1px 16px),
    repeating-linear-gradient(90deg, color-mix(in srgb, var(--hud-accent) 7%, transparent) 0 1px, transparent 1px 16px), var(--hud-glass-2); }
@container (max-width: 21.33em) { .rpgc .rpgc-hlmap { padding: var(--hud-s1); } }
.rpgc-hlmap svg.gfig { width: 100%; height: auto; max-height: 360px; display: block; overflow: visible; }
.rpgc-awayline { margin: 2px 0 4px; font-size: 12px; } .rpgc-awayline small { color: var(--hud-text-3); }
.rpgc-person.away, .rpgc-pcard.away { opacity: .82; }
.rpgc-racepic .slime > * { fill: rgba(126, 186, 240, .38); stroke: #3d7cc9; stroke-width: 2.4; }
.rpgc-racepic .slime .shade { fill: rgba(70, 130, 205, .42); stroke: none; }
.rpgc-racepic .slime .core { fill: rgba(40, 92, 170, .7); stroke: none; }
.rpgc-racepic .slime .gloss { fill: rgba(255, 255, 255, .78); stroke: none; }
.rpgc-racepic .body.gel, .rpgc-racepic .gel .body, .rpgc-racepic .gel.body * { fill: rgba(126, 186, 240, .42) !important; }
.rpgc-racepic .gel .limb { stroke: rgba(126, 186, 240, .5) !important; }
.rpgc-raceshape .rpgc-row { flex-wrap: wrap; gap: var(--hud-s2); align-items: center; }
.rpgc .rpgc-raceshape .rpgc-row > input[type=text]:has(+ button), .rpgc-raceshape input[type=text] { flex: 1 1 17em; min-width: min(100%, 17em); }   /* the whole placeholder with the 10px field padding (task 64, by main's ruling) */
.rpgc .rpgc-raceshape .lbl { min-width: 64px; font-size: var(--hud-fs-m); color: var(--hud-text-2); }
.rpgc-evolved { color: var(--hud-accent-text); font-weight: var(--hud-w-bold); }
.rpgc-evo { padding-left: 18px; } .rpgc-evo small { color: var(--hud-text-2); }
.rpgc-org.st-hurt { border-color: var(--hud-warn); } .rpgc-org.st-out { border-color: var(--hud-ok); }
.rpgc-hlmeas { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 76px), 1fr)); gap: var(--hud-s2); margin: var(--hud-s1) 0; }
.rpgc .rpgc-hlmeas > div { border: var(--hud-bw) solid var(--hud-line); border-radius: var(--hud-r-ctl); background: var(--hud-glass-2); padding: var(--hud-s1) var(--hud-s2); font-size: var(--hud-fs-s); overflow-wrap: break-word; }
.rpgc-hlmeas b { display: block; font-size: var(--hud-fs-m); } .rpgc-hlmeas small { color: var(--hud-text-2); }
.rpgc-hlmeas input { width: 100%; box-sizing: border-box; }
.rpgc-sec .rpgc-row > select { max-width: 100%; min-width: 0; }
/* the zone figure (markup change M2; the drawn body of Wave 4J). The body is a picture used as a mask (149-body-art.js): the colours
   painted under it show through, so it is a glass body with lit edges in the theme's own colours. --sc: the colour of a zone's step, on
   any piece of a figure and on the key's swatches. The zones over the picture are the hit areas: nothing on a fine one, a wash on a
   hurt one, a hatch and a dashed line where a part is gone, an outline under the pointer, a wash and a glow on the selected one. */
.rpgc :is(.gfig, .rpgc-hlsteps) .s-ok { --sc: var(--hud-ok); }
.rpgc :is(.gfig, .rpgc-hlsteps) .s-lime { --sc: var(--hud-lime); }
.rpgc :is(.gfig, .rpgc-hlsteps) .s-warn { --sc: var(--hud-warn); }
.rpgc :is(.gfig, .rpgc-hlsteps) .s-orange { --sc: var(--hud-orange); }
.rpgc :is(.gfig, .rpgc-hlsteps) .s-danger { --sc: var(--hud-danger); }
.rpgc :is(.gfig, .rpgc-hlsteps) .s-missing { --sc: var(--hud-missing); }
.rpgc .rpgc-hlmap .gfig .hz { cursor: pointer; outline: none; }
.rpgc .rpgc-hlmap .gfig .hz > * { fill: transparent; stroke: transparent; stroke-width: 1.4; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.rpgc .rpgc-hlmap .gfig .hz:not(.s-ok) > * { fill: color-mix(in srgb, var(--sc) 15%, transparent); }
.rpgc .rpgc-hlmap .gfig .hz.s-missing > * { fill: none; stroke: var(--sc); stroke-width: 1.2; stroke-dasharray: 3 3; }
.rpgc .rpgc-hlmap .gfig .hz:is(:hover, :focus-visible) > * { stroke: var(--sc); }
.rpgc .rpgc-hlmap .gfig .hz.sel { filter: drop-shadow(0 0 2.5px color-mix(in srgb, var(--sc) 80%, transparent)); }
.rpgc .rpgc-hlmap .gfig .hz.sel > * { fill: color-mix(in srgb, var(--sc) 20%, transparent); stroke: var(--sc); stroke-width: 1.8; stroke-dasharray: none; }
/* the colours under the pictures: pb plain, everywhere; pw a hurt part, a little past its edge, so its outline and glow take its colour;
   pk the parts exactly. In a mask: cut black, what is left out of a picture; on white, what stays */
.rpgc .gfig :is(.skin, .stage, .bones, .hair) { pointer-events: none; }
.rpgc .gfig .pb { fill: var(--sc); }
.rpgc .gfig .pw > * { fill: var(--sc); stroke: var(--sc); stroke-width: 6; stroke-linejoin: round; }
.rpgc .gfig .pk > * { fill: var(--sc); stroke: var(--sc); stroke-width: .6; }
.rpgc .gfig .cut > * { fill: #000; stroke: #000; stroke-width: 1.6; }
.rpgc .gfig .on { fill: #fff; }
.rpgc .gfig .part { pointer-events: none; }
.rpgc-hlmap .gfig .mk, .rpgc-hlmap .gfig .locks, .rpgc-hlmap .gfig .core { pointer-events: none; }
.rpgc-hlmap .gfig :is(.mk-crack, .mk-cut) { fill: none; stroke: #fff; stroke-width: 1.7; stroke-linejoin: bevel; stroke-linecap: round; }
.rpgc-hlmap .gfig .mk-gap { stroke: var(--hud-bg); stroke-width: 3.6; }
.rpgc-hlmap .gfig .mk-splint { fill: #f1dfb6; stroke: none; }
.rpgc-hlmap .gfig .mk-mend { fill: none; stroke: var(--hud-warn); stroke-width: 1.8; }
.rpgc-hlmap .gfig .mk-crooked { fill: none; stroke: #c8d0d8; stroke-width: 1.8; stroke-linejoin: round; }
.rpgc-hlmap .gfig .mk-dress { fill: none; stroke: #fff4d6; stroke-width: 1.6; stroke-linecap: round; }
.rpgc-hlmap .gfig .mk-dress.mk-dirty { stroke: #b48a4e; stroke-dasharray: 2 1.5; }
.rpgc-hlmap .gfig .mk-drop { fill: var(--hud-danger); stroke: #fff; stroke-width: .8; }
.rpgc-hlmap .gfig .mk-sprain { fill: none; stroke: #fff4d6; stroke-width: 1.4; stroke-linecap: round; }
.rpgc-hlmap .gfig .mk-bruise { fill: color-mix(in srgb, #8f63c9 75%, transparent); stroke: none; }
.rpgc-hlmap .gfig .mk-infect { fill: #cfe35a; stroke: none; }
.rpgc-hlmap .gfig .mk-scar { fill: none; stroke: color-mix(in srgb, #ffffff 75%, var(--hud-ok)); stroke-width: 1.4; stroke-linecap: round; }
.rpgc-hlmap .gfig .mk-notch { stroke: var(--hud-warn); stroke-width: 2; stroke-linecap: round; }
.rpgc-hlmap .gfig .mk-lock rect { fill: #f2b70f; stroke: none; } .rpgc-hlmap .gfig .mk-lock path { stroke: #f2b70f; stroke-width: 1.8; } .rpgc-hlmap .gfig .mk-lock .mk-lock-hole { fill: #3a2a00; }
.rpgc-hlmap .gfig .core { fill: #fff8e0; filter: drop-shadow(0 0 6px var(--hud-warn)); }
/* the light themes: the crack and the cut are drawn dark on the paper */
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-hlmap .gfig :is(.mk-crack, .mk-cut) { stroke: #1b1b1b; }
/* ── Body & Health 2, the figure card (Design 2, B2-B4; task 81): the layer chips, the hint, the figure on a faint grid. The card's
   inset-panel look comes with the card's other panels (task 82). ── */
.rpgc .rpgc-hlfig { container: hlfig / inline-size; background: var(--hud-top-glow) top / 100% 1px no-repeat border-box,
    repeating-linear-gradient(0deg, color-mix(in srgb, var(--hud-accent) 6%, transparent) 0 1px, transparent 1px 16px),
    repeating-linear-gradient(90deg, color-mix(in srgb, var(--hud-accent) 6%, transparent) 0 1px, transparent 1px 16px), var(--hud-glass-2); }
/* check chips (the layer toggles; Customize reuses them): a real button with aria-pressed, a box that holds a check when on */
.rpgc .rpgc-hlchips { display: flex; flex-wrap: wrap; gap: 6px; }
.rpgc .rpgc-check { appearance: none; display: inline-flex; align-items: center; gap: 6px; min-height: var(--hud-tap); padding: 0 10px 0 var(--hud-s2);
  border: var(--hud-bw) solid var(--hud-line-field); border-radius: var(--hud-r-ctl); background: var(--hud-glass); color: var(--hud-text); font: inherit; font-size: var(--hud-fs-m); cursor: pointer; }
.rpgc .rpgc-check .box { display: inline-grid; place-items: center; width: 20px; height: 20px; box-sizing: border-box; border: 1.5px solid var(--hud-line-field); border-radius: 5px; }
.rpgc .rpgc-check .box .hico { visibility: hidden; color: var(--hud-on-strong); filter: none; }
.rpgc .rpgc-check[aria-pressed="true"] { border-color: var(--hud-accent-line); background: color-mix(in srgb, var(--hud-accent) 12%, var(--hud-glass)); }
.rpgc .rpgc-check[aria-pressed="true"] .box { border-color: var(--hud-strong); background: var(--hud-strong); }
.rpgc .rpgc-check[aria-pressed="true"] .box .hico { visibility: visible; }
.rpgc .rpgc-check:disabled { opacity: .55; cursor: default; }
.rpgc :is(.rpgc-check, .rpgc-hlbadge, .rpgc-hllost):focus-visible { outline: 2px solid var(--hud-accent); outline-offset: 2px; }
.rpgc .rpgc-hlhint { margin: 0; font-size: var(--hud-fs-s); color: var(--hud-text-2); }
/* inside the figure card the map is only the figure's box (today's inset-panel look stays on the people's small figures) */
.rpgc .rpgc-hlfig .rpgc-hlmap { display: block; padding: 0; border: 0; background: none; }
.rpgc .rpgc-hlfig2 { position: relative; width: min(100%, calc(520px * var(--fig-r))); aspect-ratio: var(--fig-r); margin: 0 auto; }
.rpgc .rpgc-hlfig2 > svg { width: 100%; height: 100%; max-height: none; display: block; overflow: visible; }
/* R and L: the figure faces you */
.rpgc .rpgc-hlrl { position: absolute; top: 1%; font: var(--hud-w-bold) var(--hud-fs-s) / 1 var(--hud-mono); color: var(--hud-text-2); letter-spacing: .08em; pointer-events: none; }
.rpgc .rpgc-hlrl.r { left: 24%; } .rpgc .rpgc-hlrl.l { right: 24%; }
/* --xray: the skeleton's cyan (a darker teal on Paper and Parchment); --xray-hi: a little brighter on the dark themes (the user's note
   of 2026-12-12: halfway back toward the concept art) */
.rpgc .gfig.g2 { --xray: #5cf2e8; --xray-hi: color-mix(in srgb, var(--xray) 90%, #fff); }
.rpgc:is(.theme-paper, .theme-parchment) .gfig.g2 { --xray: #0b7883; --xray-hi: var(--xray); }
.rpgc .rpgc-hlmap .gfig.g2 .hatch { stroke: color-mix(in srgb, var(--hud-missing) 70%, transparent); stroke-width: 1.1; }
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-hlmap .gfig .hz.sel { filter: none; }
/* the stage: a faint light behind the body, the ring on the floor */
.rpgc .gfig.g2 .au0 { stop-color: var(--hud-accent); stop-opacity: .13; } .rpgc .gfig.g2 .au1 { stop-color: var(--hud-accent); stop-opacity: 0; }
.rpgc .gfig.g2 .fl { fill: none; stroke: color-mix(in srgb, var(--hud-accent) 55%, transparent); stroke-width: 1; vector-effect: non-scaling-stroke; }
.rpgc .gfig.g2 .fl.f2 { stroke-dasharray: 2 5; } .rpgc .gfig.g2 .fl.f3 { opacity: .4; }
/* B4, the layers. Each piece is drawn twice through its picture: pa, its body, in its colour; ph, its lit edges, nearly white.
   Bones: the X-ray cyan, a hurt zone's in its step colour; a step back while the organs are on. */
.rpgc .gfig.g2 .bz { --bone: var(--xray); }
.rpgc .gfig.g2 .bz:is(.s-lime, .s-warn, .s-orange, .s-danger) { --bone: var(--sc); }
.rpgc .gfig.g2 .bz > * { fill: var(--bone); stroke: var(--bone); stroke-width: 1.2; }
.rpgc .gfig.g2 .bones .ph { fill: color-mix(in srgb, var(--xray) 12%, #fff); opacity: .85; }
.rpgc .gfig.g2.lay-organs .bones { opacity: .5; }
/* Organs: teal when fine, the rank's colour when hurt, a lost one hatched and faint. Pressing one selects its zone (data-zone). The
   eyes, ears and race organs are small line drawings. */
.rpgc .gfig.g2 .og { --og: color-mix(in srgb, var(--xray-hi) 80%, var(--hud-ok)); cursor: pointer; }
.rpgc .gfig.g2 .og.o-warn { --og: var(--hud-warn); } .rpgc .gfig.g2 .og.o-orange { --og: var(--hud-orange); }
.rpgc .gfig.g2 .og.o-danger { --og: var(--hud-danger); } .rpgc .gfig.g2 .og.o-lost { --og: var(--hud-missing); }
.rpgc .gfig.g2 .og .pa { fill: var(--og); } .rpgc .gfig.g2 .og .ph { fill: color-mix(in srgb, var(--og) 20%, #fff); opacity: .9; }
.rpgc .gfig.g2 .og.o-lost :is(.pa, .ph) { opacity: .45; }
.rpgc .gfig.g2 .og path { fill: color-mix(in srgb, var(--og) 10%, transparent); stroke: var(--og); stroke-width: 1.2; stroke-linejoin: round; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.rpgc .gfig.g2 .og .dt { fill: none; stroke: color-mix(in srgb, var(--og) 80%, transparent); stroke-width: .8; }
.rpgc .gfig.g2 .og.o-lost path { stroke-dasharray: 2 2; }
.rpgc .gfig.g2 .og.ln path { fill: none; }
/* Armour (armour-1): each item in its tint, 25% or less faint; a path is a zone's own outline, where this body has no picture of the piece */
.rpgc .gfig.g2 .arm { cursor: pointer; }
.rpgc .gfig.g2 .arm .pa { fill: var(--tn); } .rpgc .gfig.g2 .arm .ph { fill: color-mix(in srgb, var(--tn) 18%, #fff); opacity: .85; }
.rpgc .gfig.g2 .arm.thin { opacity: .55; }
.rpgc .gfig.g2 .arm > path { fill: color-mix(in srgb, var(--tn) 10%, transparent); stroke: color-mix(in srgb, var(--tn) 70%, #fff); stroke-width: 1.2; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.rpgc .gfig.g2 .arm.thin > path { stroke-dasharray: 3 2; }
/* the hair: strands in its colour, the shine lighter */
.rpgc .gfig.g2 .hair .pa { fill: color-mix(in srgb, var(--hair, var(--hud-text-3)) 34%, var(--hud-bg)); } .rpgc .gfig.g2 .hair .ph { fill: color-mix(in srgb, var(--hair, var(--hud-text-3)) 88%, #fff); }
/* fracture marks with Bones on: a fine white crack across the bone, glowing in the zone's colour */
.rpgc .rpgc-hlmap .gfig.g2 .mk.onbone .mk-gap { fill: none; stroke-width: 2.6; stroke-linejoin: round; }
.rpgc .rpgc-hlmap .gfig.g2 .mk.onbone .mk-crack { stroke-width: .85; filter: drop-shadow(0 0 1.6px var(--sc)); }
/* Paper and Parchment: dark lines instead of light ones, no glow */
.rpgc:is(.theme-paper, .theme-parchment) .gfig.g2 .arm .ph { fill: color-mix(in srgb, var(--tn) 60%, #000); opacity: .55; }
.rpgc:is(.theme-paper, .theme-parchment) .gfig.g2 .arm > path { stroke: var(--tn); }
.rpgc:is(.theme-paper, .theme-parchment) .gfig.g2 .hair .pa { fill: color-mix(in srgb, var(--hair, var(--hud-text-3)) 72%, #000); }
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-hlmap .gfig.g2 .mk.onbone .mk-crack { stroke: #1b1b1b; filter: none; }
/* B2 the badges' leader lines (in the SVG) and the badges and Lost tags (HTML buttons over it, so 44 px at any figure size). Two
   badge layouts (hlFigure2's HL_FIG_MINW): 'w' from 20em of figure width, 'n' below it; in em, so WebKit's Panel size zoom and the
   text size settings move it together with the figure */
.rpgc .gfig.g2 .leads { pointer-events: none; }
.rpgc .gfig.g2 .leads.ln { display: none; }
@container hlfig (max-width: 19.99em) {
  .rpgc .gfig.g2 .leads.lw { display: none; }
  .rpgc .gfig.g2 .leads.ln { display: inline; }
  .rpgc .rpgc-hlfig2 > :is(.rpgc-hlbadge, .rpgc-hllost) { left: var(--n-left); top: var(--n-top); }
  .rpgc .rpgc-hlfig2 > .rpgc-hllost.at-l { left: max(var(--n-left), 36px); } .rpgc .rpgc-hlfig2 > .rpgc-hllost.at-r { left: min(var(--n-left), calc(100% - 36px)); }
}
/* a locked zone (today's locks): a small muted lock on the corner of its Lost tag or first badge, no glow; on the figure, beside the
   zone, only when the zone has neither */
.rpgc :is(.rpgc-hlbadge, .rpgc-hllost) > .lk { position: absolute; top: 1px; right: -3px; width: 18px; height: 18px; display: grid; place-items: center;
  box-sizing: border-box; border-radius: 50%; border: var(--hud-bw) solid var(--hud-line-field); background: var(--hud-bg-2); color: var(--hud-text-2); }
.rpgc .rpgc-hllost > .lk { top: 4px; right: -6px; }
.rpgc :is(.rpgc-hlbadge, .rpgc-hllost) > .lk .hico { width: 12px; height: 12px; filter: none; }
.rpgc .gfig.g2 .lkm circle { fill: var(--hud-bg-2); stroke: var(--hud-line-field); stroke-width: 1.5; }
.rpgc .gfig.g2 .lkm .hico { color: var(--hud-text); filter: none; }
.rpgc .gfig.g2 .ld { fill: none; stroke: color-mix(in srgb, var(--tn) 70%, transparent); stroke-width: 1; vector-effect: non-scaling-stroke; }
.rpgc .gfig.g2 .ldot { fill: var(--hud-text); }
.rpgc :is(.rpgc-hlbadge, .rpgc-hllost) { position: absolute; z-index: 1; left: var(--w-left); top: var(--w-top); transform: translate(-50%, -50%); appearance: none; margin: 0; padding: 0; border: 0; background: none; font: inherit; cursor: pointer; }
.rpgc .rpgc-hlbadge { width: var(--hud-tap); height: var(--hud-tap); display: grid; place-items: center; border-radius: 50%; color: var(--tn); }
.rpgc .rpgc-hlbadge::before { content: ''; position: absolute; inset: 4px; border-radius: 50%; border: 1.5px solid var(--tn); background: color-mix(in srgb, var(--tn) 16%, var(--hud-bg));
  box-shadow: 0 0 10px -2px var(--tn), inset 0 0 8px -3px var(--tn); }
.rpgc .rpgc-hlbadge > * { position: relative; }
.rpgc .rpgc-hlbadge.more { --tn: var(--hud-accent); color: var(--hud-text); font: var(--hud-w-bold) var(--hud-fs-s) / 1 var(--hud-mono); }
/* bleeding: a slow pulse ring, still under prefers-reduced-motion */
.rpgc .rpgc-hlbadge.pulse::after { content: ''; position: absolute; inset: 4px; border-radius: 50%; border: 1.5px solid var(--tn); pointer-events: none; animation: rpgc-hlping 2.4s ease-out infinite; }
@keyframes rpgc-hlping { 0% { transform: scale(1); opacity: .8; } 70%, 100% { transform: scale(1.45); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .rpgc .rpgc-hlbadge.pulse::after { animation: none; transform: scale(1.2); opacity: .45; } }
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-hlbadge::before { box-shadow: none; background: color-mix(in srgb, var(--tn) 10%, var(--hud-bg)); }
/* Lost: the word and an ⊗ on a dashed grey tag; its centre is kept 36 px inside the figure's edge, so the tag never leaves the card */
.rpgc .rpgc-hllost { min-height: var(--hud-tap); display: inline-flex; align-items: center; gap: 4px; padding: 0 8px; color: var(--hud-text-2);
  font-size: var(--hud-fs-s); font-weight: var(--hud-w-bold); white-space: nowrap; }
.rpgc .rpgc-hllost::before { content: ''; position: absolute; inset: 9px 0; border: var(--hud-bw) dashed var(--hud-missing); border-radius: var(--hud-r-pill);
  background: color-mix(in srgb, var(--hud-missing) 14%, var(--hud-bg)); }
.rpgc .rpgc-hllost > * { position: relative; }
.rpgc .rpgc-hllost.at-l { left: max(var(--w-left), 36px); } .rpgc .rpgc-hllost.at-r { left: min(var(--w-left), calc(100% - 36px)); }
.rpgc .rpgc-hllost .hico { color: var(--hud-missing); }
/* the capacity panel: an inset panel (b1) of rows, name / line meter + value / reason (b5) */
.rpgc .rpgc-hlcaps { display: grid; gap: 0; padding: var(--hud-s1) var(--hud-s3); align-content: start;
  border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc .rpgc-hlcap { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "lbl lbl" "bar val" "why why"; gap: 2px var(--hud-s2); padding: var(--hud-s2) 0;
  border-bottom: var(--hud-bw) solid var(--hud-line-soft); font-size: var(--hud-fs-m); align-items: center; }
.rpgc .rpgc-hlcap:last-child { border-bottom: 0; }
.rpgc .rpgc-hlcap .lbl { grid-area: lbl; min-width: 0; font-weight: var(--hud-w-bold); color: var(--hud-text); overflow-wrap: break-word; }
.rpgc .rpgc-hlcap .bar { grid-area: bar; height: 12px; border-radius: 0; overflow: visible; background: linear-gradient(var(--hud-track), var(--hud-track)) center / 100% var(--hud-meter) no-repeat; margin-right: 6px; }
.rpgc .rpgc-hlcap .bar i { display: block; position: relative; height: var(--hud-meter); margin-top: calc((12px - var(--hud-meter)) / 2); background: var(--hud-ok); box-shadow: 0 0 8px color-mix(in srgb, var(--hud-ok) 55%, transparent); border-radius: 2px; }
.rpgc .rpgc-hlcap .bar i::after { content: ''; position: absolute; right: -5px; top: 50%; width: 10px; height: 10px; margin-top: -5px; border-radius: 50%; background: var(--hud-ok); box-shadow: 0 0 8px var(--hud-ok); }
.rpgc .rpgc-hlcap.low .bar i, .rpgc .rpgc-hlcap.low .bar i::after { background: var(--hud-warn); box-shadow: 0 0 8px color-mix(in srgb, var(--hud-warn) 60%, transparent); }
.rpgc .rpgc-hlcap.crit .bar i, .rpgc .rpgc-hlcap.crit .bar i::after { background: var(--hud-danger); box-shadow: 0 0 8px color-mix(in srgb, var(--hud-danger) 60%, transparent); }
.rpgc .rpgc-hlcap .val { grid-area: val; text-align: right; font-size: var(--hud-fs-s); color: var(--hud-text); font-variant-numeric: tabular-nums; }
.rpgc .rpgc-hlcap .why { grid-area: why; margin: 0; color: var(--hud-text-2); font-size: var(--hud-fs-s); overflow-wrap: break-word; }
.rpgc .rpgc-hlmeters { flex-wrap: wrap; gap: var(--hud-s2); margin-top: 0; }
/* the locks box: clearly red (R2 body-wounds-2, b6) */
.rpgc .rpgc-hllocks { margin: 0; padding: var(--hud-s3); border: var(--hud-bw) solid var(--hud-danger); border-radius: var(--hud-r-panel); background: color-mix(in srgb, var(--hud-danger) 16%, var(--hud-glass));
  box-shadow: 0 0 16px -6px var(--hud-danger), inset 0 1px 0 color-mix(in srgb, var(--hud-danger) 40%, transparent); color: var(--hud-text); }
.rpgc .rpgc-hllocks > b { font-size: var(--hud-fs-l); }
.rpgc-hllocks ul { margin: var(--hud-s1) 0; padding-left: 18px; } .rpgc .rpgc-hllocks small { color: var(--hud-text-2); font-size: var(--hud-fs-s); }
/* the wound rows: dot, part name, text, status chip, healing bar, text buttons (R2 body-wounds-2) */
.rpgc .rpgc-hlwounds { gap: 0; }
.rpgc .rpgc-hlwounds > li { display: flex; align-items: baseline; flex-wrap: wrap; padding: var(--hud-s2) 0; border-bottom: var(--hud-bw) solid var(--hud-line-soft); gap: var(--hud-s1) var(--hud-s2); }
.rpgc .rpgc-hlwounds > li:last-child { border-bottom: 0; }
.rpgc .rpgc-hlwounds .grow b { font-size: var(--hud-fs-l); }
.rpgc .rpgc-hlwounds .rpgc-hlfix .rpgc-mini { color: var(--hud-text-2); padding: 0 var(--hud-s2) 0 0; }
/* Design 3 (4C/C): a wound's text is the button that opens where it came from; its pop-over or Move picker is a row of its own under it */
.rpgc .rpgc-hlwounds > li:has(> .rpgc-srcrow) { align-items: center; row-gap: var(--hud-s2); }
.rpgc .rpgc-hlwounds > li.pop { display: block; padding: 0; border: 0; background: none; }
.rpgc .rpgc-hlwounds > li.pop > * + * { margin-top: var(--hud-s2); }
.rpgc-hltray { flex-wrap: wrap; gap: var(--hud-s2); }
.rpgc-racetry { flex-wrap: wrap; gap: var(--hud-s2); margin: var(--hud-s2) 0; } .rpgc-racetry .lbl { font-size: var(--hud-fs-m); color: var(--hud-text-2); }
.rpgc-racelegend { list-style: none; margin: 0; padding: 0; font-size: var(--hud-fs-m); } .rpgc-racelegend li { margin: var(--hud-s1) 0; }
.rpgc-racelegend li.hid b { text-decoration: underline dashed; } .rpgc-racelegend .rpgc-chip { margin-left: var(--hud-s2); font-size: var(--hud-fs-s); }
@container (max-width: 24em) { .rpgc-racebody { grid-template-columns: minmax(0, 1fr); } .rpgc-racepic { max-width: 160px; margin: 0 auto; } }
/* ───────── Design 3: trust and control, the shared pieces (Wave 4C base; tasks/design/trust4c/contract-draft.md C0-C3). The warning
   row, the source pop-over, the Move picker and the Moved line that 035-trust.js writes, the inset panel and small header they share
   with the Floor plan's side panels, the people tones and the gold of "you". Each card's own rules stay at that card's place. ───────── */
/* C0: a small header (label over a bold name) and the inset panel of Design 2 (.rpgc-hlsel, .rpgc-hlprot): outline, top glow, glass */
.rpgc :is(.rpgc-srcpop, .rpgc-movepick, .rpgc-plan2-room, .rpgc-plan2-edit, .rpgc-plan2-ppl) > header { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2) var(--hud-s3); }
.rpgc :is(.rpgc-srcpop, .rpgc-movepick, .rpgc-plan2-room, .rpgc-plan2-edit, .rpgc-plan2-ppl) > header .ttl { flex: 1 1 0; min-width: min-content; display: flex; flex-direction: column; } .rpgc header .ttl > b { max-width: calc(100cqi - 6.5em); }   /* one endless word may not push the × out of the card */
.rpgc :is(.rpgc-srcpop, .rpgc-movepick, .rpgc-plan2-room, .rpgc-plan2-edit, .rpgc-plan2-ppl) > header .lbl { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-bold); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); }
.rpgc :is(.rpgc-srcpop, .rpgc-movepick, .rpgc-plan2-room, .rpgc-plan2-edit, .rpgc-plan2-ppl) > header b { font-size: var(--hud-fs-l); line-height: var(--hud-lh-tight); overflow-wrap: break-word; }
.rpgc :is(.rpgc-srcpop, .rpgc-movepick) > header > .rpgc-btn.icon { margin-left: auto; min-width: var(--hud-tap); min-height: var(--hud-tap); }
.rpgc :is(.rpgc-srcpop, .rpgc-movepick, .rpgc-plan2-room, .rpgc-plan2-edit, .rpgc-plan2-ppl) { min-width: 0; margin: 0; padding: var(--hud-s3); border: var(--hud-bw) solid var(--hud-line);
  border-top-color: transparent; border-radius: var(--hud-r-panel); background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2);
  display: flex; flex-direction: column; gap: var(--hud-s2); }
.rpgc :is(.rpgc-srcpop, .rpgc-movepick, .rpgc-plan2-room, .rpgc-plan2-edit) .acts { display: flex; flex-wrap: wrap; gap: var(--hud-s2); }
.rpgc :is(.rpgc-srcpop, .rpgc-movepick, .rpgc-plan2-room, .rpgc-plan2-edit) .acts > .rpgc-btn { flex: 1 1 auto; }
/* the gold of "you" (the ring and the pin; 3:1 on its card) and the people tones, the same on the plan and in the people list */
.rpgc { --t4-gold: #e8b030; }
.rpgc:is(.theme-paper, .theme-parchment) { --t4-gold: #8a5a00; }
.rpgc .tn-violet { --tn: var(--hud-violet); --tn-text: var(--hud-violet-text); }
.rpgc .tn-orange { --tn: var(--hud-orange); --tn-text: var(--hud-orange-text); }
.rpgc .tn-ice { --tn: var(--hud-ice); --tn-text: var(--hud-ice-text); }
.rpgc .tn-lime { --tn: var(--hud-lime); --tn-text: var(--hud-lime-text); }
.rpgc .tn-me { --tn: var(--hud-accent); --tn-text: var(--hud-accent-text); }
.rpgc .tn-unk { --tn: var(--hud-text-2); --tn-text: var(--hud-text); }
/* C1 the warning row: today's .rpgc-status.warning (amber outline, soft fill, warn glyph) with the line and the buttons inside */
.rpgc .rpgc-warnrow { display: flex; flex-direction: column; gap: var(--hud-s1); }
.rpgc .rpgc-warnrow > p { margin: 0; }
.rpgc .rpgc-warnrow .head { font-weight: var(--hud-w-bold); color: var(--hud-text); }
.rpgc .rpgc-warnrow .line { font-family: var(--hud-mono); font-size: var(--hud-fs-s); color: var(--hud-text); overflow-wrap: anywhere; padding: 2px var(--hud-s2);
  border-left: 2px solid currentColor; background: color-mix(in srgb, var(--hud-bg) 45%, transparent); border-radius: 0 4px 4px 0; }
.rpgc .rpgc-warnrow .why { color: var(--hud-text-2); }
.rpgc .rpgc-warnrow .acts { display: flex; flex-wrap: wrap; gap: var(--hud-s2); margin-top: var(--hud-s1); }
.rpgc .rpgc-warnrow .acts > .rpgc-btn { flex: 1 1 auto; min-width: min(100%, 7.5em); }
/* the info note, folded: today's .rpgc-status (the info glyph) as the summary, a chevron at its end; closed by default */
.rpgc .rpgc-warnfold { margin: 0; }
.rpgc .rpgc-warnfold > summary { list-style: none; cursor: pointer; }
.rpgc .rpgc-warnfold > summary::-webkit-details-marker { display: none; }
.rpgc details.rpgc-warnfold:not(.rpgc-sec):not(.rpgc-spell) > summary::before { content: none; display: none; }
.rpgc .rpgc-warnfold > summary .rpgc-status { min-height: var(--hud-tap); box-sizing: border-box; display: flex; align-items: center; padding-right: 36px; color: var(--hud-text); }
.rpgc .rpgc-warnfold > summary .rpgc-status::after { content: ''; position: absolute; right: var(--hud-s3); top: 50%; width: 8px; height: 8px; margin-top: -6px;
  border-right: 2px solid var(--hud-text-2); border-bottom: 2px solid var(--hud-text-2); transform: rotate(45deg); transition: transform var(--hud-fast); }
.rpgc .rpgc-warnfold[open] > summary .rpgc-status::after { transform: rotate(225deg); margin-top: -2px; }
.rpgc .rpgc-warnfold > summary:focus-visible { outline: 2px solid var(--hud-accent); outline-offset: 2px; border-radius: var(--hud-r-ctl); }
.rpgc .rpgc-warnfold > .in { padding: var(--hud-s2) var(--hud-s3) 0; display: flex; flex-direction: column; gap: var(--hud-s2); }
.rpgc .rpgc-warnfold > .in > p { margin: 0; }
.rpgc .rpgc-warnfold li { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2) var(--hud-s3); }
.rpgc .rpgc-warnfold li .who { flex: 1 1 10em; min-width: 0; display: flex; flex-direction: column; }
@media (prefers-reduced-motion: reduce) { .rpgc .rpgc-warnfold > summary .rpgc-status::after { transition: none; } }
/* C2 the source pop-over: an inset panel that opens in the list, under the item that opened it */
.rpgc .rpgc-srcpop { border-left: 3px solid var(--hud-accent); padding-left: calc(var(--hud-s3) - 2px);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, linear-gradient(90deg, var(--hud-accent-soft), transparent 50%), var(--hud-glass-2); }
.rpgc .rpgc-srcpop .rows { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: var(--hud-s1) var(--hud-s3); margin: 0; align-items: start; }
.rpgc .rpgc-srcpop dt { color: var(--hud-text-2); font-size: var(--hud-fs-s); padding-top: 2px; }
.rpgc .rpgc-srcpop dd { margin: 0; display: flex; align-items: flex-start; gap: var(--hud-s2); min-width: 0; overflow-wrap: anywhere; }
.rpgc .rpgc-srcpop dd > .hico { flex: none; margin-top: 2px; }
.rpgc .rpgc-srcpop dd.q { grid-column: 2; }
.rpgc .rpgc-srcpop .quote { margin: 0; font-family: var(--hud-mono); font-size: var(--hud-fs-s); padding: 2px var(--hud-s2); border-left: 2px solid var(--hud-accent-line);
  background: color-mix(in srgb, var(--hud-bg) 45%, transparent); border-radius: 0 4px 4px 0; }
@container (max-width: 21.3em) { .rpgc .rpgc-srcpop .rows { grid-template-columns: minmax(0, 1fr); } .rpgc .rpgc-srcpop dt { padding-top: var(--hud-s1); } .rpgc .rpgc-srcpop dd.q { grid-column: 1; } }
/* the reply inside the pop-over (the host's message_preview surface), at most 12 em tall, scrolling inside */
.rpgc .rpgc-srcprev { max-height: 12em; overflow-y: auto; overscroll-behavior: contain; padding: var(--hud-s2) var(--hud-s3); border: var(--hud-bw) solid var(--hud-line-soft);
  border-radius: var(--hud-r-ctl); background: color-mix(in srgb, var(--hud-bg) 60%, var(--hud-glass-2)); white-space: pre-wrap; overflow-wrap: anywhere; }
/* the items that open it: a chip as a button (On you, Magic), a row's text as a button (the wound rows) */
.rpgc button.rpgc-chip.rpgc-srcchip { min-height: 32px; max-width: 100%; display: inline-flex; align-items: center; gap: 2px; color: var(--hud-text); overflow-wrap: anywhere; }
.rpgc button.rpgc-chip.rpgc-srcchip .mv { display: inline-flex; margin-left: 4px; }
.rpgc button.rpgc-chip.rpgc-srcchip[aria-expanded="true"] { border-color: var(--hud-accent); background: var(--hud-accent-soft); box-shadow: 0 0 8px -2px var(--hud-glow); }
@media (pointer: coarse) { .rpgc button.rpgc-chip.rpgc-srcchip { min-height: var(--hud-tap); } }
.rpgc .rpgc-srcrow { appearance: none; flex: 1 1 12em; min-width: 0; min-height: var(--hud-tap); margin: -6px 0; padding: 0; border: 0; background: none; color: inherit; font: inherit;
  text-align: left; cursor: pointer; display: flex; align-items: center; border-radius: 4px; }
.rpgc .rpgc-srcrow[aria-expanded="true"] .grow, .rpgc .rpgc-srcrow:focus-visible .grow { text-decoration: underline; text-decoration-color: var(--hud-accent-line); text-underline-offset: 3px; }
@media (hover: hover) { .rpgc .rpgc-srcrow:hover .grow { text-decoration: underline; text-decoration-color: var(--hud-accent-line); text-underline-offset: 3px; } }
/* C3 the Move picker (choices as pills, one tap moves) and the Moved line with Undo */
.rpgc .rpgc-movepick { border-left: 3px solid var(--hud-accent); padding-left: calc(var(--hud-s3) - 2px); }
.rpgc .rpgc-movepick .grp { margin: var(--hud-s1) 0 0; font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc .rpgc-movepick .opts { display: flex; flex-wrap: wrap; gap: 6px; }
.rpgc .rpgc-movepick .rpgc-pill { --tn: var(--hud-accent-line); appearance: none; font: inherit; cursor: pointer; min-height: var(--hud-tap); border-radius: var(--hud-r-ctl);
  padding: 0 var(--hud-s3); justify-content: center; flex: 1 1 calc(50% - 3px); min-width: min(100%, 8.5em); text-align: center; }
.rpgc .rpgc-movepick .rpgc-pill small { font-size: var(--hud-fs-xs); color: var(--hud-text-2); }
.rpgc .rpgc-movepick .rpgc-pill[aria-checked="true"] { --tn: var(--hud-accent); cursor: default; }
.rpgc .rpgc-movepick .rpgc-pill:focus-visible { outline: 2px solid var(--hud-accent); outline-offset: 2px; }
@container (min-width: 28em) { .rpgc .rpgc-movepick .rpgc-pill { flex: 0 1 auto; } }
.rpgc .rpgc-movepick > .rpgc-note { margin: 0; }
.rpgc .rpgc-moved { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2) var(--hud-s3); color: var(--hud-text); }
.rpgc .rpgc-moved > span { flex: 1 1 10em; }
/* ───────── 2.3: the wide window ───────── */
.rpgc-wide-back { position: fixed; inset: 0; z-index: 9000; background: rgba(2, 6, 12, .62); }
.rpgc-wide-box { --rpgc-vw: var(--app-scaled-viewport-width, calc(100vw / var(--lumiverse-ui-scale, 1))); --rpgc-vh: var(--app-scaled-viewport-height, calc(100vh / var(--lumiverse-ui-scale, 1)));
    position: fixed; z-index: 9001; left: 50%; top: 50%; transform: translate(-50%, -50%); box-sizing: border-box; width: min(calc(1180px * var(--rpgc-scale, 1)), calc(var(--rpgc-vw) * .94)); height: min(calc(880px * var(--rpgc-scale, 1)), calc(var(--rpgc-vh) * .9));
    display: flex; border-radius: 16px; overflow: hidden; background: var(--hud-bg-2); border: var(--hud-bw) solid var(--hud-line);
    box-shadow: var(--hud-shadow-float), 0 0 0 1px rgba(0, 0, 0, .4); container: rpgc-wide / inline-size; }
.rpgc-wide-back[hidden], .rpgc-wide-box[hidden], .rpgc-launch[hidden] { display: none !important; }
.rpgc.rpgc-is-wide { flex: 1; min-width: 0; height: 100%; padding: 0; gap: 0; display: grid; grid-template-columns: auto minmax(0, 1fr); overflow: hidden; border-radius: 0;
  background: radial-gradient(70% 40% at 60% 0%, color-mix(in srgb, var(--hud-accent) 8%, transparent), transparent 70%), var(--hud-bg); }
.rpgc-rail { display: flex; flex-direction: column; gap: var(--hud-s1); padding: var(--hud-s3) var(--hud-s2); min-width: 62px; box-sizing: border-box; overflow-y: auto;
    border-right: var(--hud-bw) solid var(--hud-line); background: color-mix(in srgb, var(--hud-accent) 4%, var(--hud-glass)); }
.rpgc-rail.labels { width: 216px; }
.rpgc-rail button { display: flex; align-items: center; gap: var(--hud-s3); width: 100%; box-sizing: border-box; min-height: 44px; padding: var(--hud-s2) var(--hud-s3); border: var(--hud-bw) solid transparent; border-radius: var(--hud-r-ctl);
    background: transparent; color: var(--hud-text); font: inherit; font-size: var(--hud-fs-m); font-weight: var(--hud-w-bold); text-align: left; cursor: pointer; }
.rpgc-rail button:hover { background: color-mix(in srgb, var(--hud-accent) 10%, transparent); color: var(--hud-text); }
.rpgc-rail button[aria-current="page"] { color: var(--hud-text); border-color: var(--hud-accent); background: color-mix(in srgb, var(--hud-accent) 22%, var(--hud-glass));
    box-shadow: 0 0 14px -3px var(--hud-glow), inset 0 1px 0 color-mix(in srgb, #fff 20%, transparent); }
.rpgc-rail button[aria-current="page"] .ico { color: var(--hud-accent-text); }
.rpgc-rail button.empty:not([aria-current="page"]) { color: var(--hud-text-3); }
.rpgc-rail .ico { flex: 0 0 22px; width: 22px; height: 22px; display: inline-flex; align-items: center; justify-content: center; color: var(--hud-text-2); }
.rpgc-rail .ico svg { width: 20px; height: 20px; display: block; }
.rpgc-rail .ico img { width: 24px; height: 24px; border-radius: 50%; box-shadow: 0 0 0 2px var(--hud-accent); }
.rpgc-rail .n { margin-left: auto; font-size: var(--hud-fs-xs); padding: 0 7px; border-radius: 99px; background: var(--hud-accent-soft); color: var(--hud-text); font-family: var(--hud-mono); }
.rpgc-rail:not(.labels) .lbl, .rpgc-rail:not(.labels) .n { display: none; }
.rpgc-rail:not(.labels) button { justify-content: center; padding: var(--hud-s2); }
.rpgc-rail .sep { height: 1px; margin: var(--hud-s2) var(--hud-s1); background: var(--hud-line); flex: none; }
.rpgc-rail .grow { flex: 1; }
/* a very narrow wide window (a small phone at a large UI scale) puts the pages in a row on top, as the host does with its
   own tabs on phones, so the page keeps the whole width (UI4-23) */
@container rpgc-wide (max-width: 340px) {
  /* the pages wrap onto more rows instead of scrolling sideways with nothing to say there are more (the cue the scroller never had) */
  .rpgc-wide-box:not([class*="pscale-"]) .rpgc.rpgc-is-wide { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
  .rpgc-wide-box:not([class*="pscale-"]) .rpgc-rail, .rpgc-wide-box:not([class*="pscale-"]) .rpgc-rail.labels { flex-direction: row; flex-wrap: wrap; width: auto; min-width: 0; padding: var(--hud-s2); overflow: visible; border-right: 0; border-bottom: var(--hud-bw) solid var(--hud-line); }
  .rpgc-wide-box:not([class*="pscale-"]) .rpgc-rail button { width: auto; flex: none; }
  .rpgc-wide-box:not([class*="pscale-"]) .rpgc-rail .sep { width: 1px; height: auto; margin: 4px 3px; flex: none; }
}
/* UIS-1: the box is real pixels but its content is laid out in box / panel size, so "340px of content" is 340 x panel size of box */
@container rpgc-wide (max-width: 272px) {
  .rpgc-wide-box.pscale-80 .rpgc.rpgc-is-wide { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
  .rpgc-wide-box.pscale-80 .rpgc-rail, .rpgc-wide-box.pscale-80 .rpgc-rail.labels { flex-direction: row; flex-wrap: wrap; width: auto; min-width: 0; padding: var(--hud-s2); overflow: visible; border-right: 0; border-bottom: var(--hud-bw) solid var(--hud-line); }
  .rpgc-wide-box.pscale-80 .rpgc-rail button { width: auto; flex: none; }
  .rpgc-wide-box.pscale-80 .rpgc-rail .sep { width: 1px; height: auto; margin: 4px 3px; flex: none; }
}
@container rpgc-wide (max-width: 289px) {
  .rpgc-wide-box.pscale-85 .rpgc.rpgc-is-wide { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
  .rpgc-wide-box.pscale-85 .rpgc-rail, .rpgc-wide-box.pscale-85 .rpgc-rail.labels { flex-direction: row; flex-wrap: wrap; width: auto; min-width: 0; padding: var(--hud-s2); overflow: visible; border-right: 0; border-bottom: var(--hud-bw) solid var(--hud-line); }
  .rpgc-wide-box.pscale-85 .rpgc-rail button { width: auto; flex: none; }
  .rpgc-wide-box.pscale-85 .rpgc-rail .sep { width: 1px; height: auto; margin: 4px 3px; flex: none; }
}
@container rpgc-wide (max-width: 306px) {
  .rpgc-wide-box.pscale-90 .rpgc.rpgc-is-wide { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
  .rpgc-wide-box.pscale-90 .rpgc-rail, .rpgc-wide-box.pscale-90 .rpgc-rail.labels { flex-direction: row; flex-wrap: wrap; width: auto; min-width: 0; padding: var(--hud-s2); overflow: visible; border-right: 0; border-bottom: var(--hud-bw) solid var(--hud-line); }
  .rpgc-wide-box.pscale-90 .rpgc-rail button { width: auto; flex: none; }
  .rpgc-wide-box.pscale-90 .rpgc-rail .sep { width: 1px; height: auto; margin: 4px 3px; flex: none; }
}
@container rpgc-wide (max-width: 374px) {
  .rpgc-wide-box.pscale-110 .rpgc.rpgc-is-wide { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
  .rpgc-wide-box.pscale-110 .rpgc-rail, .rpgc-wide-box.pscale-110 .rpgc-rail.labels { flex-direction: row; flex-wrap: wrap; width: auto; min-width: 0; padding: var(--hud-s2); overflow: visible; border-right: 0; border-bottom: var(--hud-bw) solid var(--hud-line); }
  .rpgc-wide-box.pscale-110 .rpgc-rail button { width: auto; flex: none; }
  .rpgc-wide-box.pscale-110 .rpgc-rail .sep { width: 1px; height: auto; margin: 4px 3px; flex: none; }
}
@container rpgc-wide (max-width: 408px) {
  .rpgc-wide-box.pscale-120 .rpgc.rpgc-is-wide { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
  .rpgc-wide-box.pscale-120 .rpgc-rail, .rpgc-wide-box.pscale-120 .rpgc-rail.labels { flex-direction: row; flex-wrap: wrap; width: auto; min-width: 0; padding: var(--hud-s2); overflow: visible; border-right: 0; border-bottom: var(--hud-bw) solid var(--hud-line); }
  .rpgc-wide-box.pscale-120 .rpgc-rail button { width: auto; flex: none; }
  .rpgc-wide-box.pscale-120 .rpgc-rail .sep { width: 1px; height: auto; margin: 4px 3px; flex: none; }
}
@container rpgc-wide (max-width: 442px) {
  .rpgc-wide-box.pscale-130 .rpgc.rpgc-is-wide { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
  .rpgc-wide-box.pscale-130 .rpgc-rail, .rpgc-wide-box.pscale-130 .rpgc-rail.labels { flex-direction: row; flex-wrap: wrap; width: auto; min-width: 0; padding: var(--hud-s2); overflow: visible; border-right: 0; border-bottom: var(--hud-bw) solid var(--hud-line); }
  .rpgc-wide-box.pscale-130 .rpgc-rail button { width: auto; flex: none; }
  .rpgc-wide-box.pscale-130 .rpgc-rail .sep { width: 1px; height: auto; margin: 4px 3px; flex: none; }
}
.rpgc-wmain { display: flex; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; container: rpgc-main / inline-size; }
.rpgc-whead { display: flex; align-items: center; gap: 14px; padding: var(--hud-s4) var(--hud-s5) var(--hud-s3); border-bottom: var(--hud-bw) solid var(--hud-line);
    background: linear-gradient(115deg, color-mix(in srgb, var(--hud-accent) 12%, transparent), transparent 60%); }
.rpgc-whead .pico { flex: 0 0 44px; width: 44px; height: 44px; border-radius: 10px; display: flex; align-items: center; justify-content: center; color: var(--hud-accent-text);
    border: var(--hud-bw) solid var(--hud-accent-line); background: color-mix(in srgb, var(--hud-accent) 12%, transparent); box-shadow: 0 0 12px -4px var(--hud-glow); }
.rpgc-whead .pico svg { width: 22px; height: 22px; }
.rpgc-whead .ttl { flex: 1 1 auto; min-width: 0; }
.rpgc-whead h2 { position: relative; margin: 0; font-size: var(--hud-fs-xl); font-weight: var(--hud-w-heavy); color: var(--hud-text); line-height: 1.2; }
.rpgc-whead h2::before { content: ''; position: absolute; left: 0; top: -8px; width: 24px; height: 3px; border-radius: 3px; background: var(--hud-accent); box-shadow: 0 0 8px var(--hud-glow); }
.rpgc-whead .sub { margin: 3px 0 0; font-size: var(--hud-fs-m); color: var(--hud-text-2); }
/* the header's tools stay on one line: the mode label shrinks and wraps, never cut (UI4-9, design contract d2) */
.rpgc-whead .acts { margin-left: auto; display: flex; align-items: center; gap: var(--hud-s2); flex: 0 1 auto; min-width: 0; flex-wrap: nowrap; justify-content: flex-end; }
.rpgc-whead .acts .rpgc-top { flex: 0 1 auto; min-width: 0; flex-wrap: nowrap; }
.rpgc-whead .acts .rpgc-top .rpgc-mode { flex: 0 1 auto; min-width: 0; white-space: normal; }
.rpgc-whead .xbtn, .rpgc-whead .dockbtn { flex: none; }
.rpgc-whead .xbtn, .rpgc-whead .dockbtn { width: 34px; height: 34px; border-radius: var(--hud-r-ctl); border: var(--hud-bw) solid var(--hud-line-field); background: var(--hud-glass-2); color: var(--hud-text); font-size: 18px; line-height: 1; cursor: pointer; }
.rpgc-whead .xbtn:hover, .rpgc-whead .dockbtn:hover { border-color: var(--hud-accent); box-shadow: 0 0 10px -3px var(--hud-glow); }
.rpgc-whead .dockbtn { font-size: 16px; }
.rpgc-wbody { flex: 1; min-height: 0; overflow-y: auto; padding: var(--hud-s4) var(--hud-s5) var(--hud-s6); display: flex; flex-direction: column; gap: var(--hud-s3); }
.rpgc-wlead { display: flex; flex-direction: column; gap: var(--hud-s2); }
/* two columns once the page has 840px (2 x 412 + the 16px gap; contract d, wide window): the window flips at about the same width as before the new rail and padding */
.rpgc-wcols { columns: 2 412px; column-gap: 16px; }
.rpgc-wcols > * { break-inside: avoid; margin: 0 0 14px; }
.rpgc-wcols.solo { columns: auto; }
.rpgc-wcols.solo .rpgc-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(380px, 1fr)); gap: 12px; align-items: start; }
.rpgc-wone { width: 100%; max-width: 860px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; }
.rpgc-wbody .rpgc-sec { border-radius: var(--hud-r-card); }
.rpgc-wbody .rpgc-sec > summary { padding: var(--hud-s2) var(--hud-s4); font-size: var(--hud-fs-l); }
.rpgc-wempty { border: var(--hud-bw) dashed var(--hud-line-soft); border-radius: var(--hud-r-panel); padding: var(--hud-s5); text-align: center; color: var(--hud-text-2); }
/* the round button (and Perch on the screen) waits above the chat's input bar on every width (UI4-34). Lumiverse's
   composer floats 12px over the bottom edge and is about 90px tall (action row 26 + gap 6 + input row 40 + padding 8/10:
   frontend/src/components/chat/InputArea.module.css), so 112px clears it with room to spare. */
.rpgc-launch { --rpgc-vw: var(--app-scaled-viewport-width, calc(100vw / var(--lumiverse-ui-scale, 1)));
    position: fixed; z-index: 8999; right: 18px; bottom: calc(112px + env(safe-area-inset-bottom, 0px)); width: 54px; height: 54px; padding: 0; border-radius: 50%; cursor: pointer;
    display: flex; align-items: center; justify-content: center; overflow: hidden; color: var(--hud-accent-text);
    border: 2px solid var(--hud-accent); background: var(--hud-bg-2); box-shadow: 0 0 18px -4px var(--hud-glow), 0 10px 26px -10px rgba(0, 0, 0, .8);
    touch-action: none; user-select: none; -webkit-user-select: none; }
.rpgc-launch img { width: 100%; height: 100%; object-fit: cover; display: block; border-radius: 50%; }
.rpgc-launch svg { width: 24px; height: 24px; }
.rpgc-launch.dragging { cursor: grabbing; transform: scale(1.06); transition: none; box-shadow: 0 0 0 4px color-mix(in srgb, var(--hud-accent) 45%, transparent), 0 14px 30px -10px rgba(0,0,0,.85); }
.rpgc-launch:hover { box-shadow: 0 0 0 4px color-mix(in srgb, var(--hud-accent) 30%, transparent), 0 0 18px -4px var(--hud-glow), 0 10px 26px -10px rgba(0,0,0,.8); }
@media (max-width: 760px) {
  .rpgc-wide-box { left: 0; top: 0; transform: none; width: var(--rpgc-vw); height: var(--rpgc-vh); border-radius: 0; padding: env(safe-area-inset-top, 0px) 0 env(safe-area-inset-bottom, 0px); }
  .rpgc-rail.labels { width: auto; } .rpgc-rail .lbl, .rpgc-rail .n { display: none; } .rpgc-rail button { justify-content: center; }
  .rpgc-whead .sub { display: none; }
  /* 2.8: one column on phones (the wide window and Settings stack instead of squeezing two) */
  .rpgc-wcols { columns: 1 !important; } .rpgc-wcols.solo .rpgc-cards, .rpgc-wbody .rpgc-cards { grid-template-columns: 1fr !important; }
  .rpgc-wbody { padding: 10px 10px 24px; } .rpgc-scene { grid-template-columns: 1fr; }
  .rpgc-settabs { flex-wrap: nowrap; overflow-x: auto; padding-bottom: 2px; -webkit-overflow-scrolling: touch; } .rpgc-settab { flex: 0 0 auto; }
  .rpgc-plan svg { max-height: 360px; }
}
/* ───────── 2.3: the clock ───────── */
.rpgc-dial { flex-wrap: wrap; position: relative; }
.rpgc-scene { position: relative; flex: 1 0 100%; height: 58px; border-radius: var(--hud-r-ctl); overflow: hidden; background: linear-gradient(var(--sky-a, #4e95dc), var(--sky-b, #bfe1f6)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--hud-accent) 30%, transparent); }
.rpgc-scene .orb { position: absolute; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; }
.rpgc-scene .orb.sun { background: #ffe9a3; box-shadow: 0 0 10px 4px rgba(255,214,120,.65); }
.rpgc-scene .orb.moon { background: #f2f0e6; box-shadow: 0 0 8px 2px rgba(240,240,255,.35); }
.rpgc-scene .orb.moon::after { content: ''; position: absolute; left: 4px; top: -2px; width: 14px; height: 14px; border-radius: 50%; background: var(--sky-a, #0b1026); }
.rpgc-scene .orb.dim { opacity: .35; }
.rpgc-scene .star { position: absolute; width: 2px; height: 2px; border-radius: 50%; background: #fff; opacity: .8; animation: rpgc-twinkle 3s ease-in-out infinite; }
.rpgc-scene .cloud { position: absolute; height: 12px; border-radius: 12px; background: rgba(255,255,255,.75); filter: blur(1px); animation: rpgc-cloud 40s linear infinite; }
.rpgc-scene.dark .cloud { background: rgba(90,96,112,.85); }
.rpgc-scene .drop { position: absolute; top: -10px; width: 1px; height: 9px; background: rgba(210,225,255,.75); animation: rpgc-drop .7s linear infinite; }
.rpgc-scene .flake { position: absolute; top: -6px; width: 3px; height: 3px; border-radius: 50%; background: #fff; animation: rpgc-flake 4s linear infinite; }
.rpgc-scene.blizzard .flake { animation-duration: 1.6s; }
.rpgc-scene .mist { position: absolute; left: -10%; right: -10%; height: 12px; background: linear-gradient(90deg, transparent, rgba(235,240,245,.55), transparent); animation: rpgc-mist 9s ease-in-out infinite alternate; }
.rpgc-scene .gust { position: absolute; height: 1px; width: 40px; background: rgba(255,255,255,.6); animation: rpgc-gust 2.4s linear infinite; }
.rpgc-scene .flash { position: absolute; inset: 0; background: #fff; opacity: 0; animation: rpgc-flash 7s infinite; }
.rpgc-scene .ground { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 22px; display: block; }
.rpgc-scene.night .ground, .rpgc-scene.dusk .ground { filter: brightness(.45); }
.rpgc-scene.night.winter .ground, .rpgc-scene.dusk.winter .ground { filter: brightness(.8) saturate(.7); }
.rpgc-scene .speck { position: absolute; bottom: 4px; width: 3px; height: 3px; border-radius: 50%; }
.rpgc-scene .tag { position: absolute; right: 7px; top: 5px; font-size: var(--hud-fs-xs); font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.7); }
@keyframes rpgc-twinkle { 50% { opacity: .25; } }
@keyframes rpgc-cloud { from { transform: translateX(0); } to { transform: translateX(60px); } }
@keyframes rpgc-drop { to { transform: translate(-4px, 76px); } }
@keyframes rpgc-flake { to { transform: translate(14px, 70px); } }
@keyframes rpgc-mist { to { transform: translateX(8%); } }
@keyframes rpgc-gust { from { transform: translateX(-60px); } to { transform: translateX(420px); } }
@media (prefers-reduced-motion: reduce) { .rpgc-scene *, .rpgc-lcd .col { animation: none !important; } }
.rpgc-dial .face.astro { color: var(--hud-accent-text); }
.rpgc-dial.digital .face { flex: 0 0 auto; width: auto; height: auto; }
.rpgc-lcd { position: relative; padding: 8px 12px 9px; border-radius: var(--hud-r-panel); min-width: 132px; box-sizing: border-box;
    border: var(--hud-bw) solid var(--hud-accent-line);
    background: repeating-linear-gradient(0deg, color-mix(in srgb, var(--hud-text) 4%, transparent) 0 1px, transparent 1px 3px), var(--hud-field); }
.rpgc-lcd .digits { position: relative; display: block; font-family: var(--hud-mono); font-size: 34px; font-weight: 300;
    line-height: 1; letter-spacing: .04em; font-variant-numeric: tabular-nums slashed-zero; color: var(--hud-accent-text); }
.rpgc-lcd .ghost { position: absolute; left: 0; top: 0; opacity: .08; }
.rpgc-lcd .col { animation: rpgc-blink 2s steps(1) infinite; }
@keyframes rpgc-blink { 50% { opacity: .25; } }
.rpgc-lcd .hours { display: grid; grid-template-columns: repeat(24, 1fr); gap: 2px; margin-top: 7px; }
.rpgc-lcd .hours i { height: 4px; border-radius: 1px; background: color-mix(in srgb, var(--hud-text) 14%, transparent); }
.rpgc-lcd .hours i.past { background: color-mix(in srgb, var(--hud-accent) 55%, transparent); }
.rpgc-lcd .hours i.now { background: var(--hud-accent); }
.rpgc-dial.digital .big b, .rpgc-dial.game .big b, .rpgc-dial.pixel .big b { display: none; }
.rpgc-dial .face.game { color: var(--hud-accent-text); }
.rpgc-dial .face.crystal { color: var(--hud-text-3); }
/* icon | weather (wraps in its own cell) | temperature | ▾, every part on the first line's baseline (UI4-11) */
.rpgc-dial .read .wx { grid-column: 1 / -1; display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; align-items: baseline; gap: 2px 8px; min-width: 0; margin-top: 4px; padding: 5px 9px; border-radius: var(--hud-r-ctl); border: var(--hud-bw) solid var(--hud-line-field); background: var(--hud-field); font-size: var(--hud-fs-m); }
.rpgc-dial .read .wx > * { grid-row: 1; }
.rpgc-dial .read .wx .ico { grid-column: 1; font-size: 16px; line-height: 1; }
.rpgc-dial .read .wx .w { grid-column: 2; min-width: 0; overflow-wrap: break-word; }
.rpgc-dial .read .wx .t { grid-column: 3; font-variant-numeric: tabular-nums; font-size: 15px; }
.rpgc-dial .read button.wx { font: inherit; color: inherit; cursor: pointer; text-align: left; width: 100%; }
.rpgc-dial .read button.wx:hover, .rpgc-dial .read button.wx.on { border-color: var(--hud-accent); }
.rpgc-dial .read .wx .more { grid-column: 4; color: var(--hud-text-2); font-size: var(--hud-fs-xs); }
.rpgc-wxd { flex: 1 0 100%; display: grid; gap: var(--hud-s1); margin-top: var(--hud-s1); border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); padding: var(--hud-s2) var(--hud-s3);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); font-size: var(--hud-fs-s); }
.rpgc-wxd .r { display: grid; grid-template-columns: 130px 1fr; gap: 8px; align-items: baseline; }
.rpgc-wxd .k { font-size: var(--hud-fs-xs); font-weight: var(--hud-w-heavy); letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); }
.rpgc-wxd .r.dim .v { color: var(--hud-text-2); }
.rpgc-easy .rpgc-wxd { font-size: 14px; } .rpgc-easy .rpgc-wxd .k { text-transform: none; letter-spacing: 0; }
/* ───────── 2.3: letters, notes, books and texts in the panel ───────── */
.rpgc-shelf { display: flex; flex-wrap: wrap; gap: var(--hud-s2); }
.rpgc-shelf button { display: inline-flex; align-items: center; gap: var(--hud-s2); max-width: 100%; min-height: var(--hud-ctl-h); padding: var(--hud-s1) var(--hud-s3); border-radius: var(--hud-r-pill); cursor: pointer; font: inherit; font-size: var(--hud-fs-m); text-align: left;
    border: var(--hud-bw) solid var(--hud-line-field); background: color-mix(in srgb, var(--hud-accent) 6%, var(--hud-glass)); color: var(--hud-text); }
.rpgc-shelf button[aria-pressed="true"] { border-color: var(--hud-accent); background: var(--hud-accent-soft); box-shadow: 0 0 14px -3px var(--hud-glow); }
.rpgc-shelf button .t { min-width: 0; overflow-wrap: anywhere; }   /* no truncation: the title wraps inside the chip (was an ellipsis at 220px) */
.rpgc-paper { position: relative; margin-top: 8px; padding: 16px 18px; font-size: 14px; line-height: 1.65; border-radius: 4px; box-shadow: 0 12px 26px -14px rgba(0,0,0,.9); }
.rpgc-paper .ph { display: flex; flex-wrap: wrap; gap: 2px 12px; align-items: baseline; margin-bottom: 10px; font-size: 11.5px; letter-spacing: .04em; }
.rpgc-paper .ph .kd { font-weight: 700; letter-spacing: .14em; text-transform: uppercase; opacity: .7; }
.rpgc-paper .ph .wh { margin-left: auto; opacity: .75; }
.rpgc-paper .pt { display: block; font-weight: 700; margin-bottom: 8px; }
.rpgc-paper p { margin: 0 0 10px; } .rpgc-paper p:last-child { margin-bottom: 0; }
.rpgc-paper.letter { color: #3a2a17; background: #f1e3c2; border: 1px solid #c9b07a; font-family: Georgia, 'Times New Roman', serif; }
.rpgc-paper.letter .ph { padding-bottom: 7px; border-bottom: 1px solid rgba(90,60,20,.35); }
.rpgc-paper.note { max-width: 380px; color: #2e2a12; background: #f7ec9c; border-radius: 2px; transform: rotate(-.6deg); }
.rpgc-paper.book { color: #2b2620; background: #f6f1e6; border: 1px solid #d9cfba; border-left: 7px solid #6b4a2b; font-family: Georgia, 'Times New Roman', serif; }
.rpgc-paper.book .pt { text-align: center; font-variant: small-caps; letter-spacing: .1em; }
.rpgc-paper.text { max-width: 400px; color: #e9edf2; background: #12161c; border: 1px solid #2b323c; border-radius: 18px; font-family: system-ui, sans-serif; }
.rpgc-paper.text .bub { display: block; width: fit-content; max-width: 86%; margin: 5px 0; padding: 6px 11px; border-radius: 16px 16px 16px 4px; background: #232a34; }
.rpgc-paper.text .bub.me { margin-left: auto; border-radius: 16px 16px 4px 16px; background: #2f6fed; color: #fff; }
.rpgc-paper.text .bub b { display: block; font-size: 11px; opacity: .78; }
.rpgc-paper.sign { max-width: 420px; text-align: center; color: #f3ead7; background: #3d2c1d; border: 3px solid #24180e; border-radius: 6px; font-family: Georgia, serif; }
.rpgc-paper.doc { color: #191919; background: #f4f3ee; border: 1px solid #191919; border-radius: 0; font-family: 'Courier New', ui-monospace, monospace; }
.rpgc-paper.doc .ph { padding-bottom: 7px; border-bottom: 2px solid #191919; }
.rpgc-seal { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 50%; vertical-align: middle; color: #f7e3d6; font: 700 14px Georgia, serif; background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--wax, #a51d16) 72%, #fff 28%), var(--wax, #a51d16) 62%, color-mix(in srgb, var(--wax, #a51d16) 70%, #000 30%)); box-shadow: 0 2px 5px rgba(0,0,0,.5), inset 0 0 0 3px rgba(0,0,0,.16); }
.rpgc-seal .em { color: transparent; text-shadow: 0 0 0 rgba(255,236,222,.88); font-weight: 400; font-family: 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif; }
.rpgc-seal.onpaper { position: absolute; right: 14px; bottom: -10px; width: 36px; height: 36px; font-size: 17px; }
.rpgc-paper .stamp { position: absolute; right: 16px; top: 14px; padding: 2px 8px; border: 3px solid #b3122e; border-radius: 5px; color: #b3122e; font: 700 13px 'Courier New', monospace; letter-spacing: .12em; text-transform: uppercase; transform: rotate(-9deg); opacity: .85; }
.rpgc-paper .stamp.ok { border-color: #1d6b3a; color: #1d6b3a; }
.rpgc-paper.exam { color: #1d2330; background: #fbfbf7 repeating-linear-gradient(#fbfbf7 0 22px, #cfdbe8 22px 23px); border: 1px solid #b9c3cf; border-left: 2px solid #e2a3a3; font-family: 'Segoe UI', system-ui, sans-serif; padding-right: 86px; }
.rpgc-paper.exam .ph { padding-bottom: 6px; border-bottom: 2px solid #1d2330; }
.rpgc-paper.exam .stamp { top: auto; bottom: 14px; }
.rpgc-paper.exam .score { position: absolute; right: 12px; top: 10px; display: flex; align-items: baseline; justify-content: center; width: 58px; height: 58px; padding-top: 15px; border: 3px solid #c4161c; border-radius: 50%; color: #c4161c; font: 700 19px 'Segoe Print', 'Bradley Hand', cursive, sans-serif; transform: rotate(-8deg); box-sizing: border-box; }
.rpgc-paper.exam .score small { font-size: 10px; opacity: .85; }
.rpgc-paper.exam .ok { color: #1d6b3a; } .rpgc-paper.exam .no { color: #c4161c; } .rpgc-paper.exam .red { color: #c4161c; font-family: 'Segoe Print', 'Bradley Hand', cursive, sans-serif; }
.rpgc-paper.contract { color: #2e2213; background: #efe2c3; border: 1px solid #b89a5e; outline: 1px solid #b89a5e; outline-offset: -6px; font-family: Georgia, 'Times New Roman', serif; padding: 20px 22px 26px; }
.rpgc-paper.contract .pt { text-align: center; font-variant: small-caps; letter-spacing: .14em; font-size: 16px; }
.rpgc-paper.contract .between { text-align: center; font-style: italic; opacity: .85; }
.rpgc-paper.contract .terms { margin: 6px 0 10px; padding-left: 28px; list-style: upper-roman; } .rpgc-paper.contract .terms li { margin-bottom: 5px; }
.rpgc-paper.contract .penalty { padding: 6px 9px; border-left: 3px solid #8a1c12; background: rgba(138,28,18,.08); }
.rpgc-paper.contract .signs { display: flex; flex-wrap: wrap; justify-content: space-around; gap: 10px 24px; margin-top: 14px; }
.rpgc-paper.contract .sig { display: flex; flex-direction: column; align-items: center; min-width: 110px; } .rpgc-paper.contract .sig .ink { min-height: 22px; font: 19px 'Segoe Script', 'Brush Script MT', 'Bradley Hand', cursive; }
.rpgc-paper.contract .sig .line { width: 100%; border-top: 1px solid #5a4630; padding-top: 2px; font-size: 11px; text-align: center; opacity: .75; }
.rpgc-paper.contract.ended { filter: saturate(.55); }
.rpgc-papertools { display: flex; flex-direction: column; gap: var(--hud-s2); margin-top: var(--hud-s4); padding: var(--hud-s3); border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); } .rpgc-sealrow { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2); font-size: var(--hud-fs-m); } .rpgc-sealrow select { font: inherit; font-size: var(--hud-fs-m); }
/* a line of text with a chip flows as text, so a long line wraps under itself, chip included (UI4-16) */
.rpgc-plain { list-style: none; padding: 0; margin: 4px 0; } .rpgc-plain li { margin: 3px 0; display: block; }
.rpgc-grades, .rpgc-contracts { margin-top: var(--hud-s3); padding: var(--hud-s3); border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
/* the heading that opens the panel is its header strip (§b1) */
.rpgc :is(.rpgc-contracts, .rpgc-grades) > h4:first-child { margin: calc(var(--hud-s1) * -1) calc(var(--hud-s3) * -1) var(--hud-s1); padding: 0 var(--hud-s3) var(--hud-s2); border-bottom: var(--hud-bw) solid var(--hud-line-soft); font-size: var(--hud-fs-m); font-weight: var(--hud-w-bold); color: var(--hud-text); text-transform: none; letter-spacing: 0; }
@container (max-width: 21.33em) { .rpgc :is(.rpgc-papertools, .rpgc-contracts, .rpgc-grades) { padding-left: var(--hud-s2); padding-right: var(--hud-s2); }
  .rpgc :is(.rpgc-contracts, .rpgc-grades) > h4:first-child { margin-left: calc(var(--hud-s2) * -1); margin-right: calc(var(--hud-s2) * -1); padding-left: var(--hud-s2); padding-right: var(--hud-s2); } }
.rpgc .rpgc-mini.star.on { color: #f2cb55; }
.rpgc-offrow { padding: var(--hud-s3); margin: 6px 0; border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel);
    background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); } .rpgc-offrow.here { border-color: var(--hud-warn); border-top-color: transparent; }
.rpgc-offrow .head { display: flex; align-items: center; gap: 8px; } .rpgc-offrow .head .rpgc-mini { margin-left: auto; } .rpgc-offrow p { margin: 4px 0; }
.rpgc-hist li { display: block; font-size: 12.5px; } .rpgc-hist small { opacity: .7; } .rpgc-grades li b { display: inline-block; min-width: 2.2em; color: var(--hud-danger-text); }
.rpgc.rpgc-easy .rpgc-paper { font-family: inherit; transform: none; letter-spacing: .03em; line-height: 1.85; }
/* ───────── 2.3: Harry Potter ───────── */
/* four glasses in a row; two by two when the card is narrow, so a house name keeps its line (UI4-22) */
/* names beside chips in a world card's row stand on one line */
.rpgc-wrow .val > .rpgc-chips { align-items: center; }
.rpgc-hp-glasses { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
@container (max-width: 24em) { .rpgc-hp-glasses { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.rpgc-hp-glass { display: flex; flex-direction: column; align-items: center; gap: 3px; border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); padding: var(--hud-s3) var(--hud-s2);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); min-width: 0; }
.rpgc-hp-glass.mine { border-color: #f2cf55; border-top-color: #f2cf55; box-shadow: 0 0 12px -3px #f2cf55; }
.rpgc-hp-glass .tube { position: relative; width: 18px; height: 58px; border-radius: 9px; overflow: hidden; border: var(--hud-bw) solid color-mix(in srgb, var(--hud-text) 35%, transparent); background: rgba(0,0,0,.25); }
.rpgc-hp-glass .tube i { position: absolute; left: 0; right: 0; bottom: 0; display: block; }
.rpgc-hp-glass b { font-size: 18px; font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; }
.rpgc-hp-glass span { font-size: var(--hud-fs-xs); line-height: 1.25; letter-spacing: var(--hud-caps-track); text-transform: uppercase; color: var(--hud-text-2); max-width: 100%; overflow-wrap: break-word; text-align: center; }
.rpgc-scene { order: -1; }
.rpgc-paper p, .rpgc-paper .bub { white-space: pre-line; }
.rpgc-perch-card img { box-shadow: 0 0 0 2px var(--hud-accent), 0 0 14px -2px var(--hud-glow); background: var(--hud-accent-soft); }
/* ── 2.5: what the extension costs ── */
/* UIS-2: the pop-over is placed in the bar that holds its chip, not at the chip: it opens on the line under the chip (its static
   position), from the bar's start edge and no wider than the bar, so it stays on screen wherever the chip sits in the bar */
.rpgc-top { position: relative; }
.rpgc-costwrap { display: inline-block; } .rpgc-costwrap > .rpgc-costchip { vertical-align: top; }
.rpgc-costchip { display: inline-flex; align-items: center; gap: 4px; font: inherit; font-size: var(--hud-fs-s); padding: 3px 9px; border-radius: 999px; cursor: pointer; border: var(--hud-bw) solid var(--hud-line-field); background: var(--hud-glass-2); color: var(--hud-text); }
.rpgc-costchip .ico { color: var(--hud-text-2); } .rpgc-costchip .unit { color: var(--hud-text-2); font-size: var(--hud-fs-xs); } .rpgc-costchip.on, .rpgc-costchip:hover { border-color: var(--hud-accent); }
.rpgc-costpop { --pop-max: calc(var(--app-scaled-viewport-width, calc(100vw / var(--lumiverse-ui-scale, 1))) * .86 / var(--rpgc-scale, 1)); position: absolute; top: auto; margin-top: 6px; left: 0; z-index: 30; width: min(360px, 100%, var(--pop-max)); padding: var(--hud-s3); border-radius: var(--hud-r-panel); background: var(--hud-bg-2); border: var(--hud-bw) solid var(--hud-line); border-top-color: var(--hud-accent-line); box-shadow: var(--hud-shadow-float); color: var(--hud-text); font-size: var(--hud-fs-s); text-align: left; }
.rpgc-costpop .hd { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--hud-s2); } .rpgc-costpop .hd b { font-size: var(--hud-fs-m); }
.rpgc-costpop .x { appearance: none; border: 0; background: none; color: var(--hud-text-2); font-size: 16px; cursor: pointer; }
.rpgc-costpop .tot b { font-size: var(--hud-fs-m); font-family: var(--hud-mono); } .rpgc-costpop .tot span { color: var(--hud-text-2); }
.rpgc-costpop .bar { display: flex; height: 10px; border-radius: 999px; overflow: hidden; margin: var(--hud-s2) 0; background: var(--hud-track); } .rpgc-costpop .bar i { display: block; height: 100%; }
.rpgc-costpop .rows { display: grid; gap: var(--hud-s1); } .rpgc-costpop .row { display: grid; grid-template-columns: 10px 1fr auto auto; gap: var(--hud-s2); align-items: baseline; }
.rpgc-costpop .row .dot { width: 9px; height: 9px; border-radius: 3px; align-self: center; } .rpgc-costpop .row .w { color: var(--hud-text-3); font-size: var(--hud-fs-xs); } .rpgc-costpop .row b { text-align: right; min-width: 52px; font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; }
.rpgc-costpop .sum { display: flex; gap: var(--hud-s3); flex-wrap: wrap; margin: var(--hud-s2) 0 var(--hud-s1); padding-top: var(--hud-s2); border-top: var(--hud-bw) solid var(--hud-line-soft); }
/* in the wide window's header the bar is short and sits at the right, so the pop-over opens leftwards from the bar's end and may be wider than the bar */
.rpgc-whead .rpgc-costpop { left: auto; right: 0; width: min(360px, var(--pop-max)); }
/* ── 2.4: pictures on the settings headings ── */
.rpgc-sico { display: inline-grid; place-items: center; width: 28px; height: 28px; flex: 0 0 28px; border-radius: 8px; color: var(--hud-accent-text); background: color-mix(in srgb, var(--hud-accent) 10%, transparent); box-shadow: inset 0 0 0 1.5px var(--hud-accent-line); }
.rpgc-sico svg { width: 17px; height: 17px; display: block; }
/* the top of Settings */
.rpgc-sethero { position: relative; display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s3); padding: var(--hud-s3) var(--hud-s4); margin: var(--hud-s1) 0 var(--hud-s3); border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); overflow: hidden;
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, linear-gradient(135deg, color-mix(in srgb, var(--hud-accent) 14%, transparent), transparent 72%) border-box, var(--hud-glass-2); }
.rpgc-sethero .art { width: 58px; height: 58px; flex: 0 0 58px; color: var(--hud-accent-text); filter: drop-shadow(0 0 6px var(--hud-glow)); } .rpgc-sethero .art svg { width: 100%; height: 100%; display: block; }
.rpgc-sethero .txt { flex: 1 1 14em; min-width: min(100%, 14em); display: flex; flex-direction: column; gap: var(--hud-s1); } .rpgc-sethero .txt b { font-size: var(--hud-fs-l); }
.rpgc-sethero input { width: 100%; box-sizing: border-box; margin-top: 2px; }
.rpgc-sethero .perch { width: 44px; height: 44px; flex: 0 0 44px; align-self: flex-end; image-rendering: auto; }
.rpgc-wbody .rpgc-sethero { margin: 0; }
/* links between sections that touch the same thing */
.rpgc-seclink { color: var(--hud-accent-text); text-decoration: underline; text-underline-offset: 2px; font-size: var(--hud-fs-s); }
.rpgc-modwrap { display: inline-flex; align-items: center; gap: 2px; min-width: 0; }
.rpgc-modgo { appearance: none; border: 0; background: none; color: var(--hud-text-3); cursor: pointer; font-size: var(--hud-fs-m); line-height: 1; padding: 0 4px; border-radius: 4px; }
.rpgc-modgo:hover, .rpgc-modgo:focus-visible { color: var(--hud-accent-text); background: var(--hud-accent-soft); }
/* page shortcuts in the narrow windows, and the test zone's page buttons */
.rpgc-jump { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2); margin: 2px 0 var(--hud-s2); }
.rpgc-jump .lbl { font-size: var(--hud-fs-s); color: var(--hud-text-2); margin-right: 2px; }
.rpgc-jump .rpgc-chip { display: inline-flex; align-items: center; gap: var(--hud-s1); cursor: pointer; font: inherit; font-size: var(--hud-fs-m); min-height: 32px; padding: 2px var(--hud-s3); background: var(--hud-glass); }
.rpgc-jump .ico { display: inline-grid; width: 16px; height: 16px; } .rpgc-jump .ico svg { width: 16px; height: 16px; }
.rpgc-jump .n { font-size: var(--hud-fs-xs); color: var(--hud-text-3); }
.rpgc-tzstrip { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2); padding: var(--hud-s2) var(--hud-s3); border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass); }
.rpgc-tzstrip .ico { display: inline-grid; width: 16px; height: 16px; color: var(--hud-accent-text); } .rpgc-tzstrip .ico svg { width: 16px; height: 16px; }
/* UI4-8: the world label grows, so the buttons sit at the right while they share its line; when they do not fit they move
   below it together, left-aligned (and wrap among themselves only in a very narrow window) */
.rpgc-tzstrip > span { color: var(--hud-text-2); font-size: var(--hud-fs-m); flex: 1 1 auto; min-width: 0; }
.rpgc-tzstrip > .ico { flex: none; }
.rpgc-tzstrip > .rpgc-tzacts { flex: 0 1 auto; max-width: 100%; color: inherit; display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2); }
/* ───────── phone layout (group I: MOB-1..20) ───────── */
.rpgc-tblwrap { overflow-x: auto; max-width: 100%; margin: 0 0 12px; } .rpgc-tblwrap > table { margin: 0; }
.rpgc-wbody > *, .rpgc-wcols > *, .rpgc-wone > * { min-width: 0; }
.rpgc-wbody .rpgc-person, .rpgc-wbody .rpgc-pcard { max-width: 100%; }
.rpgc-chekhov { gap: var(--hud-s2); } .rpgc-chekhov li { position: relative; padding-left: 20px; row-gap: 4px; } .rpgc-chekhov li .mark { position: absolute; left: 0; top: 0; height: 1.4em; display: flex; align-items: center; justify-content: center; } .rpgc-chekhov li .grow { flex-basis: 100%; }
.rpgc-pdim { flex-wrap: wrap; } .rpgc-pdim .lbl { min-width: min(92px, 100%); }
.rpgc-fieldhint { margin: -2px 0 0; }
.rpgc-longhint { position: fixed; z-index: 2147483000; left: 50%; bottom: calc(24px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%); max-width: min(92vw, 420px); padding: 8px 12px; border-radius: var(--hud-r-panel); font-size: 14px; line-height: 1.35; text-align: center; pointer-events: auto; touch-action: pan-y;
    max-height: 60vh; overflow-y: auto; overscroll-behavior: contain; overflow-wrap: anywhere;   /* a long title (the whole Atlas text, C4) scrolls under the finger; a tap closes it (decisions.md 2026-12-01 "Stay and scroll") */
    background: var(--hud-bg-2); color: var(--hud-text); border: var(--hud-bw) solid var(--hud-line); border-top-color: var(--hud-accent-line); font-family: var(--hud-font); box-shadow: var(--hud-shadow-float); }
.rpgc-plan .plbl text { fill: var(--hud-text); text-anchor: middle; font-family: var(--hud-font); font-weight: var(--hud-w-bold); font-size: 7.5px; pointer-events: none; paint-order: stroke; stroke: var(--hud-field); stroke-width: 2.4px; }
.rpgc-plan .plbl { pointer-events: none; }
@media (max-width: 600px) {
  /* the mini panel fits the phone: it starts at the left edge and takes the width */
  .rpgc-float, .rpgc-float.big { left: 8px !important; width: calc(var(--rpgc-vw) - 16px) !important; }
}
/* touch screens: 16px fields so iOS does not zoom, and 44px targets.
   Boxed controls (a border or a background) are laid out 44px tall. Plain-text controls keep their text size and get a
   44px tall tap area from an invisible ::after centred on them (UI-4 group A), so lines of text do not move apart. */
@media (pointer: coarse) {
  .rpgc input[type=text], .rpgc input[type=search], .rpgc input[type=number], .rpgc select, .rpgc textarea, .rpgc-top .rpgc-panelsel, .rpgc-guide input[type=search] { font-size: max(16px, calc(16px / var(--rpgc-scale, 1))) !important; }
  .rpgc input[type=text], .rpgc input[type=search], .rpgc input[type=number], .rpgc select { min-height: 44px; }
  /* the fields are 16px here (iOS does not zoom into 16px); the hint text inside them can be a little smaller, so a long label such as "Add a moment of your own" still fits a narrow panel (UI-5) */
  .rpgc input[type=text]::placeholder, .rpgc input[type=search]::placeholder, .rpgc input[type=number]::placeholder { font-size: 14px; }
  .rpgc-btn, .rpgc-settab { min-height: 44px; min-width: 44px; padding-top: 8px; padding-bottom: 8px; }
  .rpgc-dial .read button.wx, .rpgc-shelf > button { min-height: 44px; }
  .rpgc-linkbtn, .rpgc-atlas-trail button, .rpgc button.rpgc-chip, .rpgc details:not(.rpgc-sec) > summary { position: relative; }
  .rpgc-linkbtn::after, .rpgc-atlas-trail button::after, .rpgc button.rpgc-chip::after, .rpgc details:not(.rpgc-sec) > summary::after,
  .rpgc-mini::after { content: ''; position: absolute; left: 0; right: 0; top: calc(50% - 22px); bottom: calc(50% - 22px); }
  /* a summary's band reaches only 4px up (the control above keeps its taps) and the rest down into its own fold;
     buttons are positioned too, so one right under a summary still gets its own taps (UI-1) */
  .rpgc details:not(.rpgc-sec) > summary::after { top: -4px; bottom: calc(100% - 40px); }
  .rpgc-btn { position: relative; }
  .rpgc input[type=color] { width: 44px; height: 44px; }
  .rpgc-pin, .rpgc-modgo, .rpgc-imm-pool .val { position: relative; } .rpgc-pin::after, .rpgc-modgo::after, .rpgc-imm-pool .val::after { content: ''; position: absolute; inset: -14px -10px; }
  .rpgc-btn.icon { min-width: 44px; min-height: 44px; display: inline-flex; align-items: center; justify-content: center; }
  /* an icon button keeps 44px of width (its neighbours are often buttons too); its height comes from the tap area, which
     sits above the tap area of a summary or chip next to it (z-index 1), so the small button always gets its taps (UI-1) */
  .rpgc-mini { position: relative; z-index: 1; min-width: 44px; min-height: 24px; display: inline-flex; align-items: center; justify-content: center; }
  /* the − and + of an ability share the width of its box, so no box sticks out over the next one; each takes its half of it for a finger */
  .rpgc-dnd-abil .score { align-self: stretch; justify-content: center; } .rpgc-dnd-abil .score .rpgc-mini { flex: 1 1 0; min-width: 0; }
  .rpgc-dnd-abil .score .rpgc-mini:first-child::after { left: -9px; right: -5px; } .rpgc-dnd-abil .score .rpgc-mini:last-child::after { left: -5px; right: -9px; }
  .rpgc-dnd-abils:has(.score input) { grid-template-columns: repeat(auto-fill, minmax(min(100%, 136px), 1fr)); }
  /* rows of these controls keep a little air on touch, so one control's tap area does not reach over the next one's text */
  .rpgc-atlas-trail { line-height: 2.6; }
  .rpgc-jump, .rpgc-chron-item .who, .rpgc-plan-doors { row-gap: 24px; }
  .rpgc-chron-item { row-gap: 24px; }
  .rpgc-row > label, .rpgc-mod, .rpgc label.rpgc-row { min-height: 44px; }
  .rpgc input[type=checkbox] { width: 22px; height: 22px; margin: 6px; flex: none; }
  .rpgc-lock { position: relative; } .rpgc-lock::after { content: ''; position: absolute; inset: -12px; }
  .rpgc-rail button { min-height: 44px; }
  .rpgc-whead .xbtn, .rpgc-whead .dockbtn { width: 44px; height: 44px; }
}
/* The header is a grid when its own width cannot hold every tool on one line (decided by the header's width, not the screen's:
   a phone, an iPad, a narrow desktop window): the pages icon, the title and × on the first row (× at the top right, above the
   host's drawer tab, which sits about 15% down the screen's right edge), the tools under them: ⇥ under the icon, the select
   growing beside it, so every control is whole and nothing that closes or leaves the window sits at the right edge (UI4-9).
   57.14em: 800px at the 14px text it was tuned at (UIS-3, Q85-2) */
@container rpgc-main (max-width: 57.14em) {
  .rpgc-whead { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 12px 12px 10px; }
  .rpgc-whead .acts { display: contents; } .rpgc-whead .acts .rpgc-mode { display: none; }
  .rpgc-whead .pico { grid-column: 1; grid-row: 1; } .rpgc-whead .ttl { grid-column: 2; grid-row: 1; }
  .rpgc-whead .xbtn { grid-column: 3; grid-row: 1; }
  .rpgc-whead .acts .rpgc-top { grid-column: 2 / 4; grid-row: 2; min-width: 0; flex-wrap: wrap; justify-content: flex-start; }
  .rpgc-whead .acts .rpgc-top .rpgc-panelsel { flex: 1 1 auto; min-width: 0; }
  .rpgc-whead .dockbtn { grid-column: 1; grid-row: 2; }
}
/* Wave 4D, the living world: the family tree, the Forge, Ask Perch, and the rows of the cards that hold them. */
/* the family tree, wide: rows of people with a drawn gap between two generations */
.rpgc .rpgc-fam-box { position: relative; box-sizing: border-box; max-width: 100%; padding: var(--hud-s3) 4px; border: var(--hud-bw) solid var(--hud-line-soft); border-radius: var(--hud-r-panel);
  background: radial-gradient(60% 55% at 50% 52%, color-mix(in srgb, var(--hud-accent) 12%, transparent), transparent 70%); }
.rpgc .rpgc-fam-box.wide { overflow-x: auto; overscroll-behavior-x: contain; -webkit-overflow-scrolling: touch; }
.rpgc .rpgc-fam-box:focus-visible { outline: 2px solid var(--hud-accent); outline-offset: 2px; }
.rpgc .rpgc-fam { position: relative; display: flex; flex-direction: column; margin: 0 auto; }
.rpgc .rpgc-fam.named { padding-left: 30px; }
.rpgc .rpgc-fam-row { position: relative; display: grid; align-items: stretch; }
.rpgc .rpgc-fam-row > span { display: flex; min-width: 0; }
.rpgc .rpgc-fam-row > .gen { position: absolute; left: -28px; top: 34px; bottom: 0; writing-mode: vertical-rl; transform: rotate(180deg); justify-content: center; white-space: nowrap; font-size: var(--hud-fs-xs); letter-spacing: .06em; color: var(--hud-text-2); }
/* the lines of blood: yours in the accent, the others turned away from it on the colour wheel, so they differ in every theme; you in gold */
.rpgc :is(.rpgc-kin, .rpgc-fam, .rpgc-fam-key) { --kin-1: var(--hud-accent); --kin-2: #3fc1b0; --kin-3: #d9789f; --kin-4: #6aa5f5; }
@supports (color: oklch(from red .7 .1 calc(h + 1))) {
  .rpgc :is(.rpgc-kin, .rpgc-fam, .rpgc-fam-key) { --kin-2: oklch(from var(--hud-accent) .72 .11 calc(h + var(--kin-turn, -115))); --kin-3: oklch(from var(--hud-accent) .72 .12 calc(h + 70)); --kin-4: oklch(from var(--hud-accent) .72 .11 calc(h - 55)); }
}
.rpgc .blood0 { --kin: var(--hud-missing); } .rpgc .blood1 { --kin: var(--kin-1); } .rpgc .blood2 { --kin: var(--kin-2); } .rpgc .blood3 { --kin: var(--kin-3); } .rpgc .blood4 { --kin: var(--kin-4); }
.rpgc :is(.rpgc-kin, .rpgc-fam-key > span).you { --kin: var(--kin-you, var(--hud-warn)); }
/* where the accent is a cyan, that turn would end on your gold: the other way round; where it is a gold itself, you are ice blue */
.rpgc:is(.theme-cote, .theme-skyrim, .theme-tensura, .theme-space, .theme-tidepool) { --kin-turn: 115; }
.rpgc:is(.theme-overlord, .theme-undertale, .theme-heaven, .theme-lantern, .theme-parchment) { --kin-you: var(--hud-ice); }
.rpgc .rpgc-kin.dead { --kin: var(--hud-missing); }
/* a couple: a line at the middle of the boxes, two rings on it, and the branch to their children */
.rpgc .rpgc-fam-row .tie { position: relative; flex: 1; }
.rpgc .rpgc-fam-row .tie::before { content: ''; position: absolute; left: 0; right: 0; top: calc(50% + 15.5px); height: 3px; background: var(--hud-warn); }
.rpgc .rpgc-fam-row .tie.drop::after { content: ''; position: absolute; left: calc(50% - 1.5px); width: 3px; top: calc(50% + 17px); bottom: 0; background: var(--kin); }
.rpgc .rpgc-fam-row .tie svg { position: absolute; z-index: 1; left: 50%; top: calc(50% + 17px); width: 26px; height: 26px; box-sizing: border-box; padding: 3px; transform: translate(-50%, -50%); border-radius: 50%; border: 1px solid var(--hud-warn); background: var(--hud-bg-2); fill: none; stroke: var(--hud-warn); stroke-width: 2.4; }
.rpgc .rpgc-fam-gap { display: block; overflow: visible; }
.rpgc .rpgc-fam-gap path { fill: none; stroke: var(--kin); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.rpgc .rpgc-fam-gap .glow { opacity: .16; } .rpgc .rpgc-fam-gap .glow path { stroke-width: 9; }
.rpgc .rpgc-fam-gap path.leaf { fill: var(--kin); stroke: none; }
.rpgc .rpgc-fam-key { display: flex; flex-wrap: wrap; gap: var(--hud-s1) var(--hud-s4); font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc .rpgc-fam-key > span { display: inline-flex; align-items: center; gap: 6px; }
.rpgc .rpgc-fam-key i { width: 12px; height: 12px; box-sizing: border-box; border-radius: 50%; border: 3px solid var(--kin); }
.rpgc .rpgc-fam-node { appearance: none; font: inherit; color: var(--hud-text); cursor: pointer; flex: 1; min-width: 0; min-height: var(--hud-tap); display: flex; flex-direction: column; align-items: center; gap: var(--hud-s1); padding: var(--hud-s2) var(--hud-s1);
  border: var(--hud-bw) solid var(--hud-line-field); border-radius: var(--hud-r-ctl); background: var(--hud-glass-2); text-align: center; }
.rpgc .rpgc-fam-node:hover { border-color: var(--hud-accent-line); }
.rpgc .rpgc-fam-node:focus-visible { outline: 2px solid var(--hud-accent); outline-offset: 2px; }
.rpgc .rpgc-fam-node:is(.on, .you) { border-color: var(--hud-accent); background: linear-gradient(var(--hud-accent-soft), var(--hud-accent-soft)), var(--hud-glass-2); }
.rpgc .rpgc-fam-node.on { box-shadow: 0 0 10px -3px var(--hud-glow); }
.rpgc .rpgc-fam-node.bare { border-style: dashed; }
.rpgc .rpgc-fam-node .rpgc-avatar { width: 44px; height: 44px; border-radius: 50%; }
.rpgc .rpgc-fam-node .glyph { width: 44px; height: 44px; flex: none; border-radius: 50%; display: grid; place-items: center; font-weight: var(--hud-w-heavy); background: color-mix(in srgb, var(--hud-accent) 22%, transparent); }
.rpgc .rpgc-fam-node.dead :is(.rpgc-avatar, .glyph) { filter: grayscale(1); }
.rpgc .rpgc-fam-node .who { display: flex; flex-direction: column; min-width: 0; max-width: 100%; overflow-wrap: break-word; line-height: var(--hud-lh-tight); }
.rpgc .rpgc-fam-node small { font-size: var(--hud-fs-s); color: var(--hud-text-2); }
/* one person on one line: the narrow tree, the pets and the other relatives */
.rpgc .rpgc-fam-node.line { flex-direction: row; text-align: left; gap: var(--hud-s3); padding: var(--hud-s1) var(--hud-s2); width: 100%; box-sizing: border-box; }
/* a person in the family tree: a portrait over their box, in the colour of their line; the box is drawn behind, from half the portrait down */
.rpgc .rpgc-kin { position: relative; isolation: isolate; border: 0; background: none; gap: 6px; padding: 0 6px var(--hud-s2); border-radius: 14px; }
.rpgc .rpgc-kin::before { content: ''; position: absolute; z-index: -1; inset: 34px 0 0; border-radius: 14px; border: var(--hud-bw) solid color-mix(in srgb, var(--kin) 45%, transparent); background: linear-gradient(180deg, color-mix(in srgb, var(--kin) 24%, transparent), color-mix(in srgb, var(--kin) 5%, transparent) 70%), var(--hud-bg-2); }
.rpgc .rpgc-kin:is(:hover, .on, .you) { background: none; }
.rpgc .rpgc-kin:is(:hover, .on)::before { border-color: var(--kin); }
.rpgc .rpgc-kin.on { box-shadow: none; } .rpgc .rpgc-kin.on::before { box-shadow: 0 0 0 1px var(--kin), 0 0 18px -4px var(--kin); }
.rpgc .rpgc-kin.you::before { background: linear-gradient(180deg, color-mix(in srgb, var(--kin) 28%, transparent), color-mix(in srgb, var(--hud-accent) 14%, transparent) 75%), var(--hud-bg-2); box-shadow: 0 0 20px -6px var(--kin); }
.rpgc .rpgc-kin.bare { border-style: none; } .rpgc .rpgc-kin.bare::before { border-style: dashed; }
.rpgc .rpgc-kin .face { flex: none; box-sizing: border-box; width: 68px; height: 68px; border-radius: 50%; border: 3px solid var(--kin); outline: 3px solid var(--hud-bg-2); overflow: hidden; background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--kin) 55%, #1b2c45), #0d1a2b); }
.rpgc .rpgc-kin .face :is(svg, img) { display: block; width: 100%; height: 100%; object-fit: cover; }
.rpgc .rpgc-kin .face { --skin: color-mix(in srgb, var(--kin) 34%, #eef2ff); --hair: color-mix(in srgb, var(--kin) 62%, #0b1626); } .rpgc .rpgc-kin .face.old { --hair: color-mix(in srgb, var(--kin) 18%, #c9d2e4); }
.rpgc .rpgc-kin .face .skin { fill: var(--skin); } .rpgc .rpgc-kin .face .hair { fill: var(--hair); } .rpgc .rpgc-kin .face .cloth { fill: color-mix(in srgb, var(--kin) 80%, #16243a); }
.rpgc .rpgc-kin .face .neck { fill: color-mix(in srgb, var(--skin) 82%, #0b1626); } .rpgc .rpgc-kin .face .trim { fill: none; stroke: var(--skin); stroke-width: 1.6; opacity: .6; }
.rpgc .rpgc-kin.dead .face :is(svg, img) { filter: grayscale(1); }          /* not the ring: Safari cuts it off */
.rpgc .rpgc-kin .age { position: absolute; top: 52px; left: calc(50% + 12px); min-width: 24px; box-sizing: border-box; padding: 0 5px; border: 1px solid var(--kin); border-radius: 10px; background: var(--hud-bg-2); font-size: var(--hud-fs-xs); font-weight: var(--hud-w-bold); line-height: 18px; text-align: center; }
.rpgc .rpgc-kin .mark { position: absolute; top: -2px; left: calc(50% + 14px); width: 24px; height: 24px; box-sizing: border-box; display: grid; place-items: center; border: 1px solid var(--kin); border-radius: 50%; background: var(--hud-bg-2); font-size: 13px; line-height: 1; }
.rpgc .rpgc-kin.line { gap: var(--hud-s3); padding: 6px var(--hud-s3) 6px 8px; } .rpgc .rpgc-kin.line::before { inset: 0; background: linear-gradient(90deg, color-mix(in srgb, var(--kin) 24%, transparent), transparent 80%), var(--hud-bg-2); }
.rpgc .rpgc-kin.line .face { width: 48px; height: 48px; border-width: 2px; outline: 0; } .rpgc .rpgc-kin.line .who { flex: 1; }
.rpgc .rpgc-kin.line :is(.age, .mark) { position: static; flex: none; } .rpgc .rpgc-kin.line .mark { border: 0; background: none; font-size: 15px; }
/* the list: a stem down the left side, a leaf at every generation, a twig to every person */
.rpgc .rpgc-fam-list { display: flex; flex-direction: column; }
.rpgc .rpgc-fam-list .gen { position: relative; display: flex; flex-direction: column; gap: var(--hud-s2); padding: 0 0 var(--hud-s4) 24px; }
.rpgc .rpgc-fam-list .gen::before { content: ''; position: absolute; left: 7px; top: 10px; bottom: -10px; width: 4px; border-radius: 2px; background: var(--hud-accent); }
.rpgc .rpgc-fam-list .gen:last-child::before { bottom: 0; }
.rpgc .rpgc-fam-list .gen::after { content: ''; position: absolute; left: 0; top: 1px; width: 18px; height: 18px; box-sizing: border-box; border: 3px solid var(--hud-bg-2); border-radius: 0 60%; background: var(--hud-ok); }
.rpgc .rpgc-fam-list .rpgc-kin::after { content: ''; position: absolute; left: -13px; top: calc(50% - 1.5px); width: 13px; height: 3px; background: var(--kin); }
.rpgc :is(.rpgc-fam-list, .rpgc-fam-more) h5 { margin: 0; font-size: var(--hud-fs-m); line-height: 20px; }
.rpgc .rpgc-fam-foot { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--hud-s3); }
.rpgc .rpgc-fam-more { display: flex; flex-direction: column; gap: var(--hud-s2); min-width: min(100%, 15em); }
.rpgc .rpgc-fam-more.pets { margin-left: auto; }
.rpgc .rpgc-fam-more .in { display: flex; flex-direction: column; gap: var(--hud-s2); }
/* the tree needs the whole width of the wide window, like the floor plan and the Body card */
.rpgc-wcols > details.rpgc-sec[data-open-key="family"] { column-span: all; }
/* the Relationships card: the map (people on a grid, straight lines, a word on each), its legend, the entry's steps and the list */
.rpgc .rpgc-ties { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--hud-s3); }
.rpgc .rpgc-ties > *, .rpgc .rpgc-ties .side > * { margin: 0; }
.rpgc .rpgc-ties .bar { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--hud-s2) var(--hud-s4); }
.rpgc .rpgc-ties .side { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--hud-s3); align-content: start; min-width: 0; }
.rpgc .rpgc-ties .two { display: grid; grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr); gap: var(--hud-s3); align-items: start; }
.rpgc .rpgc-tiemap { position: relative; box-sizing: border-box; border: var(--hud-bw) solid var(--hud-line-soft); border-radius: var(--hud-r-panel); }
.rpgc .rpgc-tiemap > svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.rpgc .rpgc-tiemap path, .rpgc .rpgc-tiekey path { fill: none; stroke: var(--hud-accent-line); stroke-width: 2; }
.rpgc :is(.rpgc-tiemap, .rpgc-tiekey) path.bad { stroke: var(--hud-warn); stroke-dasharray: 7 5; }
.rpgc :is(.rpgc-tiemap, .rpgc-tiekey) path.one { stroke-dasharray: 2 5; }
.rpgc :is(.rpgc-tiemap, .rpgc-tiekey) path.book { stroke: var(--hud-text-2); stroke-width: 1; }
.rpgc .rpgc-tiemap path.off { opacity: .3; }
.rpgc .rpgc-tiemap > .rpgc-fam-node.off { border-color: var(--hud-line-soft); background: var(--hud-bg-2); } .rpgc .rpgc-tiemap > .rpgc-fam-node.off > * { opacity: .4; }
.rpgc .rpgc-tiemap > .rpgc-fam-node { position: absolute; width: 98px; height: 124px; box-sizing: border-box; padding: 6px var(--hud-s1); transform: translate(-50%, -50%); justify-content: center; }
.rpgc .rpgc-tiemap > .rpgc-fam-node :is(.rpgc-avatar, .glyph) { width: 36px; height: 36px; flex: none; }
.rpgc .rpgc-tiemap > .rpgc-fam-node :is(b, small) { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.rpgc-wcols > details.rpgc-sec[data-open-key="ties"] { column-span: all; }
.rpgc .rpgc-tie { position: absolute; width: max-content; transform: translate(-50%, -50%); box-sizing: border-box; padding: 2px 8px; border: var(--hud-bw) solid var(--hud-line); border-radius: 12px; background: var(--hud-bg-2);
  color: var(--hud-text); font: inherit; font-size: var(--hud-fs-xs); line-height: 17px; text-align: center; cursor: pointer; }
.rpgc .rpgc-tie::after { content: ''; position: absolute; inset: -11px -2px; }
.rpgc .rpgc-tie.love { border-color: var(--hud-accent); }
.rpgc .rpgc-tie.bad { border-color: var(--hud-warn); color: var(--hud-warn-text); }
.rpgc .rpgc-tie.on { background: linear-gradient(var(--hud-accent-soft), var(--hud-accent-soft)), var(--hud-bg-2); box-shadow: 0 0 10px -3px var(--hud-glow); }
.rpgc .rpgc-tie.off { border-color: var(--hud-line-soft); color: color-mix(in srgb, var(--hud-text) 45%, var(--hud-bg-2)); }
.rpgc .rpgc-tie:focus-visible { outline: 2px solid var(--hud-accent); outline-offset: 2px; }
.rpgc .rpgc-tiekey { display: flex; flex-wrap: wrap; gap: 4px var(--hud-s4); font-size: var(--hud-fs-s); color: var(--hud-text-2); }
.rpgc .rpgc-tiekey span { display: inline-flex; align-items: center; gap: 6px; }
.rpgc .rpgc-tiesteps { list-style: none; margin: 0; padding: 0; }
.rpgc .rpgc-tiesteps > li { position: relative; padding: 0 0 var(--hud-s2) 20px; }
.rpgc .rpgc-tiesteps > li::before { content: ''; position: absolute; left: 0; top: 6px; width: 10px; height: 10px; box-sizing: border-box; border-radius: 50%; border: 2px solid var(--hud-accent); }
.rpgc .rpgc-tiesteps > li:not(:last-child)::after { content: ''; position: absolute; left: 4px; top: 18px; bottom: -4px; border-left: 2px solid var(--hud-accent-line); }
.rpgc .rpgc-tiesteps > li:last-child { padding-bottom: 0; } .rpgc .rpgc-tiesteps > li:last-child::before { background: var(--hud-accent); }
.rpgc .rpgc-tiesteps > li > * { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 var(--hud-s2); align-content: start; overflow-wrap: anywhere; }
.rpgc .rpgc-tiesteps button { appearance: none; border: 0; background: none; font: inherit; color: inherit; text-align: left; padding: 0; width: 100%; min-height: 24px; cursor: pointer; }
.rpgc .rpgc-tiesteps button:focus-visible { outline: 2px solid var(--hud-accent); outline-offset: 2px; }
@media (pointer: coarse) { .rpgc .rpgc-tiesteps button { min-height: var(--hud-tap); } }
.rpgc .rpgc-tiesteps small { color: var(--hud-text-2); font-size: var(--hud-fs-s); } .rpgc .rpgc-tiesteps small.why { grid-column: 1 / -1; }
.rpgc .rpgc-tielist { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--hud-s2); }
.rpgc .rpgc-tielist > .rpgc-fam-node { flex-flow: row wrap; justify-content: flex-start; text-align: left; gap: var(--hud-s2); padding: var(--hud-s1) var(--hud-s2); }
.rpgc .rpgc-tielist .rpgc-fam-node .glyph + .glyph { margin-left: -18px; box-shadow: 0 0 0 2px var(--hud-glass-2); }
.rpgc .rpgc-tielist .rpgc-fam-node .who { flex: 1 1 7.5em; }   /* the words go under the names when there is no room beside them */
.rpgc .rpgc-tielist .rpgc-fam-node .rpgc-chips { margin: 0; padding: 0; }
/* the small cross at the end of a row in these cards: a full touch target, at the row's right end */
.rpgc .rpgc-sec[data-open-key="renown"] .rpgc-list li > .rpgc-mini { min-height: var(--hud-ctl-h); margin-left: auto; }
/* a planted detail: the ▸, the first line of the text and the cross share a line, its chips under the text (the cross is one line
   tall in the layout; on touch .rpgc-mini::after gives it its tap area) */
.rpgc .rpgc-chekhov > li { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; }
.rpgc .rpgc-chekhov > li > .rpgc-mini { height: 1.4em; min-height: 0; margin-left: auto; }
.rpgc .rpgc-chekhov > li > .rpgc-chips { grid-column: 1 / -1; padding: 0; margin: 0; }
.rpgc .rpgc-offrow > .rpgc-list { margin-top: var(--hud-s2); } .rpgc .rpgc-offrow b { min-width: 0; overflow-wrap: anywhere; }
/* the Rivals card: room between the parts of one rival and of a form */
.rpgc :is(.rpgc-rival, .rpgc-rivalform) { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--hud-s3); }   /* a list of long choices may not widen the card */
.rpgc :is(.rpgc-rival, .rpgc-rivalform) > * { margin: 0; }
.rpgc .rpgc-rival .rpgc-list { display: grid; gap: var(--hud-s2); margin: 0; }
/* the Forge */
.rpgc .rpgc-movepick .rpgc-forge-size { min-height: 56px; }
.rpgc .rpgc-movepick .rpgc-forge-size[aria-checked="true"] { background: var(--hud-accent-soft); font-weight: var(--hud-w-bold); box-shadow: inset 0 0 0 1px var(--hud-accent); }
.rpgc :is(.rpgc-srcpop, .rpgc-rival) > .rpgc-subdet > summary { min-height: var(--hud-ctl-h); display: flex; align-items: center; margin: 0; }
.rpgc .rpgc-forge-size > span { display: flex; flex-direction: column; align-items: center; }
/* what kind of card, and how much (Wave 4I): each group of kinds has its colour */
.rpgc .rpgc-fkinds { display: grid; gap: var(--hud-s3); }
.rpgc .rpgc-fgroup { --fk: var(--hud-accent); display: grid; gap: var(--hud-s2); min-width: 0; }
.rpgc .rpgc-fgroup.known { --fk: #e2a04a; }
.rpgc .rpgc-fgroup.most { --fk: #3fc1b0; }
.rpgc .rpgc-fgroup > span { font-size: var(--hud-fs-xs); letter-spacing: .08em; text-transform: uppercase; color: var(--hud-text-2); }
.rpgc .rpgc-ftiles { display: grid; gap: var(--hud-s2); grid-template-columns: repeat(auto-fill, minmax(min(100%, 136px), 1fr)); }
.rpgc :is(.rpgc-ftile, .rpgc-fsize) { appearance: none; margin: 0; min-width: 0; font: inherit; color: var(--hud-text); text-align: left; cursor: pointer; position: relative; display: grid; align-content: start; padding: 10px 12px; border-radius: 12px; background: var(--hud-bg-2); border: var(--hud-bw) solid var(--hud-line-field); overflow-wrap: break-word; }
.rpgc .rpgc-ftile { grid-template-columns: auto minmax(0, 1fr); gap: 0 10px; align-items: center; border-color: color-mix(in srgb, var(--fk) 40%, transparent); background: linear-gradient(180deg, color-mix(in srgb, var(--fk) 16%, transparent), transparent 80%), var(--hud-bg-2); }
.rpgc .rpgc-ftile > i { font-style: normal; font-size: 22px; line-height: 1; grid-row: span 2; }
.rpgc .rpgc-ftile > b { line-height: 1.2; }
.rpgc :is(.rpgc-ftile, .rpgc-fsize) > small { color: var(--hud-text-2); font-size: var(--hud-fs-s); line-height: 1.3; }
.rpgc .rpgc-ftile[aria-checked="true"] { border-color: var(--fk); box-shadow: 0 0 0 1px var(--fk), 0 0 18px -6px var(--fk); background: linear-gradient(180deg, color-mix(in srgb, var(--fk) 34%, transparent), color-mix(in srgb, var(--fk) 8%, transparent)), var(--hud-bg-2); }
.rpgc .rpgc-ftile:has(.rpgc-ftag) { padding-top: 16px; }
.rpgc .rpgc-ftag { position: absolute; top: -6px; right: 10px; padding: 0 8px; border-radius: 9px; background: #f0c45a; color: #1a1405; font-size: var(--hud-fs-xs); font-weight: var(--hud-w-bold); line-height: 17px; }
.rpgc .rpgc-fsizes { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--hud-s2); }
.rpgc .rpgc-fsize { gap: 2px; }
.rpgc .rpgc-fsize[aria-checked="true"] { border-color: var(--hud-accent); box-shadow: 0 0 0 1px var(--hud-accent), 0 0 18px -6px var(--hud-glow); background: linear-gradient(180deg, color-mix(in srgb, var(--hud-accent) 28%, transparent), transparent), var(--hud-bg-2); }
.rpgc .rpgc-fsize:disabled { opacity: 1; color: var(--hud-text-2); border-style: dashed; cursor: default; }
.rpgc .rpgc-fbar { display: flex; gap: 3px; margin: 2px 0 4px; }
.rpgc .rpgc-fbar > u { flex: 1; height: 5px; border-radius: 3px; background: color-mix(in srgb, var(--hud-text) 14%, transparent); }
.rpgc .rpgc-fbar > u.on { background: var(--hud-accent); }
.rpgc .rpgc-fsize > .say { display: none; }
@container (min-width: 29em) { .rpgc .rpgc-fsize > .say { display: block; } }
.rpgc .rpgc-fcosts { display: grid; gap: var(--hud-s2); }
.rpgc .rpgc-fcosts > * { margin: 0; }
.rpgc .rpgc-fcost { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 4px 14px; margin: 0; padding: 12px 14px; border-radius: 12px; border: var(--hud-bw) solid var(--hud-line-soft); background: color-mix(in srgb, var(--hud-text) 4%, transparent); }
.rpgc .rpgc-fcost > dt { color: var(--hud-text-2); }
.rpgc .rpgc-fcost > dd { margin: 0; }
/* the parts of a card, written and to come */
.rpgc .rpgc-forge-parts { display: grid; gap: var(--hud-s3); grid-template-columns: minmax(0, 1fr); }
.rpgc .rpgc-forge-parts > * { margin: 0; }
.rpgc .rpgc-fparts { list-style: none; padding: 0; display: grid; gap: 6px; }
.rpgc .rpgc-fparts > li { display: flex; gap: 10px; align-items: center; padding: 8px 12px; border-radius: 10px; background: color-mix(in srgb, var(--hud-text) 5%, transparent); }
.rpgc .rpgc-fparts > li > span { flex: 1; min-width: 0; }
.rpgc .rpgc-fparts > li > small { flex: none; color: var(--hud-text-2); }
.rpgc .rpgc-fparts > li::before { content: '✓'; content: '✓' / ''; flex: none; box-sizing: border-box; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; background: #25805a; color: #fff; font-weight: var(--hud-w-bold); font-size: 13px; }
.rpgc .rpgc-fparts > li.now::before { content: '…'; content: '…' / ''; background: var(--hud-accent); }
.rpgc .rpgc-fparts > li.bad::before { content: '!'; content: '!' / ''; background: var(--hud-warn); color: #1a1405; }
.rpgc .rpgc-fparts > li.next { color: var(--hud-text-2); }
.rpgc .rpgc-fparts > li.next::before { content: ''; background: none; border: 2px solid var(--hud-line-field); }
.rpgc .rpgc-forge-card { display: flex; flex-direction: column; gap: 2px; font-size: var(--hud-fs-m); line-height: var(--hud-lh); overflow-wrap: break-word; }
.rpgc .rpgc-forge-card .hd { margin-top: var(--hud-s3); color: var(--hud-accent-text); }
.rpgc .rpgc-forge-card .hd:first-child { margin-top: 0; }
.rpgc .rpgc-steps { margin: 0; padding-left: 20px; color: var(--hud-text); }
.rpgc .rpgc-steps li { margin: 2px 0; }
.rpgc .rpgc-num { width: 7em; }
/* Ask Perch */
.rpgc .rpgc-perch-ask { display: flex; flex-direction: column; gap: var(--hud-s2); margin-bottom: var(--hud-s3); }
.rpgc .rpgc-perch-ask .rpgc-row > label { min-height: var(--hud-ctl-h); }
.rpgc .rpgc-perch-ask textarea { width: 100%; box-sizing: border-box; }
.rpgc .rpgc-perch-said { min-width: 0; flex: 1; }
.rpgc .rpgc-perch-said p { margin: 0 0 var(--hud-s2); }
`;
