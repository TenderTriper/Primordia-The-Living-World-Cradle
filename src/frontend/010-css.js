// RPG Companion — Lumiverse Spindle frontend
// Renders the tracker panel in a drawer tab and a settings view. All persistence goes through the backend.

const ICON_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2.5 20.5 7.3v9.4L12 21.5 3.5 16.7V7.3z"/><path d="M12 2.5 7.5 15h9z"/><path d="M3.5 7.3 7.5 15M20.5 7.3 16.5 15M7.5 15 12 21.5 16.5 15"/></svg>';
const SMALL_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>';

const CSS = `${TOKENS_CSS}
/* ── Glass HUD shared components (design contract §b; the tokens above, 005-tokens.js). The panels' own rules follow. ── */
/* the ground: every panel root (drawer, wide window, floating panel, modal roots) */
.rpgc { --rpgc-gap: 10px; display: flex; flex-direction: column; gap: var(--hud-s3); padding: var(--hud-s2) var(--hud-s2) var(--hud-s5);
  color: var(--hud-text); font-family: var(--hud-font); font-size: var(--hud-fs-m); line-height: var(--hud-lh); letter-spacing: 0; border: 0; border-radius: var(--hud-r-card);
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
.rpgc-kv > .k { color: var(--hud-text-2); font-size: var(--hud-fs-s); padding-top: 1px; overflow-wrap: break-word; }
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
.rpgc-char-head { display: flex; align-items: center; gap: var(--hud-s2); }
.rpgc-char-head .emo { font-size: 22px; }
.rpgc-char-head .name { font-weight: var(--hud-w-bold); font-size: var(--hud-fs-l); }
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
@container (max-width: 320px) {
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
.rpgc-chapter > summary { cursor: pointer; display: flex; flex-wrap: wrap; gap: var(--hud-s2); align-items: baseline; }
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
.rpgc .rpgc-wrow { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hud-s2) var(--hud-s3); font-size: var(--hud-fs-m); }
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
.rpgc-checklist { list-style: none; margin: 0; padding: 0; font-size: var(--hud-fs-s); display: flex; flex-direction: column; gap: 2px; }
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
.rpgc-bg3-track { display: flex; flex-wrap: wrap; gap: 4px; margin: 6px 0; }
.rpgc-bg3-st { flex: 1 1 64px; min-width: 64px; display: flex; flex-direction: column; align-items: center; gap: 2px; text-align: center; font-size: .8em; opacity: .5; }
.rpgc-bg3-st i { width: 10px; height: 10px; border-radius: 50%; background: var(--hud-line); display: block; }
.rpgc-bg3-st.done { opacity: .85; }
.rpgc-bg3-st.done i { background: var(--hud-ok); }
.rpgc-bg3-st.now { opacity: 1; font-weight: 600; }
.rpgc-bg3-st.now i { background: var(--hud-accent); box-shadow: 0 0 6px var(--hud-accent); }
.rpgc-bg3-st small { color: var(--hud-text-3); }
.rpgc-bg3-ev.past { opacity: .6; }
.rpgc-bg3-ev.now { color: var(--hud-accent-text); font-weight: 600; }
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
.rpgc-chips { display: flex; flex-wrap: wrap; gap: 3px; }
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
.rpgc-credit { color: var(--hud-text-3); }
.rpgc-npcbody { margin-top: 4px; } .rpgc-npcbody summary { cursor: pointer; font-size: var(--hud-fs-m); }
/* a person's body chart beside its list; the list under the chart in a narrow card (UI-4 group C) */
.rpgc-npcbodyrow { display: grid; grid-template-columns: 110px minmax(0, 1fr); gap: 8px; align-items: start; margin-top: 4px; } .rpgc-npcbodyrow > * { min-width: 0; overflow-wrap: break-word; }
.rpgc-npcbodyrow ul { margin: 2px 0 4px 16px; padding: 0; font-size: 12px; }
@container (max-width: 300px) { .rpgc-npcbodyrow { grid-template-columns: minmax(0, 1fr); } }
.rpgc-npcmap svg { width: 110px; height: auto; display: block; } .rpgc-npcbody .cause { font-weight: 600; margin: 0 0 4px; } .rpgc .rpgc-hlgone.mini { font-size: var(--hud-fs-s); padding: var(--hud-s1) var(--hud-s2); margin-bottom: var(--hud-s1); }
.rpgc-picrow { gap: var(--hud-s2); flex-wrap: wrap; align-items: flex-end; } .rpgc-picsel { display: flex; flex-direction: column; gap: 2px; } .rpgc-picsel small { color: var(--hud-text-2); }
.rpgc-pictext { width: 100%; box-sizing: border-box; font: inherit; font-size: var(--hud-fs-m); margin: var(--hud-s2) 0; }
.rpgc-abilkind { margin: var(--hud-s2) 0 var(--hud-s1); padding-bottom: var(--hud-s1); border-bottom: var(--hud-bw) solid var(--hud-line-soft); } .rpgc-abilkind small { color: var(--hud-text-2); }
.rpgc-imm-cmp { margin: var(--hud-s2) 0; } .rpgc-imm-cmp table { width: 100%; border-collapse: collapse; font-size: var(--hud-fs-xs); }
.rpgc-imm-cmp th, .rpgc-imm-cmp td { padding: 2px 6px; text-align: center; border-bottom: var(--hud-bw) solid var(--hud-line-soft); overflow-wrap: break-word; } .rpgc-imm-cmp tbody th { text-align: left; font-weight: var(--hud-w-medium); color: var(--hud-text-2); }
.rpgc-imm-cmp th.me { color: var(--hud-accent-text); } .rpgc-imm-cmp td.lead { font-weight: var(--hud-w-bold); color: var(--hud-text); } .rpgc-imm-cmp td.unk { color: var(--hud-text-3); }
.rpgc-dnd-num { width: 48px; font: inherit; text-align: center; }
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
.rpgc-hlmap .arteries path.art { fill: none; stroke: var(--hud-danger); stroke-width: 1.2; stroke-linecap: round; opacity: .55; vector-effect: non-scaling-stroke; pointer-events: none; }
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
.rpgc-atlas-det .rpgc-atlas-full { max-height: calc(var(--app-scaled-viewport-height, calc(100vh / var(--lumiverse-ui-scale, 1))) * .6); overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; white-space: pre-line; overflow-wrap: anywhere; text-align: left; margin: var(--hud-s1) 0; padding: var(--hud-s2) var(--hud-s3); border: var(--hud-bw) solid var(--hud-line); border-radius: var(--hud-r-ctl); background: var(--hud-field); }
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
@container (max-width: 440px) { .rpgc-chron-item { grid-template-columns: 24px minmax(0, 1fr); }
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
@container (max-width: 320px) { .rpgc .rpgc-vital .rpgc-row { grid-template-columns: repeat(4, minmax(0, 1fr)); } .rpgc .rpgc-vital .rpgc-row > .rpgc-note:first-child { grid-column: 1 / -1; } }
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
.rpgc-pcard .head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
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
.rpgc-person .head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; } .rpgc-person .name { font-size: var(--hud-fs-l); font-weight: var(--hud-w-bold); }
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
.rpgc-phone-head .bal { font-weight: 600; font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; }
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
    position: fixed; z-index: 9990; width: 380px; height: 70vh; min-width: 260px; min-height: 160px; max-width: calc(var(--rpgc-vw) - 16px); max-height: calc(var(--rpgc-vh) - 16px); display: flex; flex-direction: column; resize: both; overflow: hidden;
    color: var(--hud-text); font-family: var(--hud-font); border: var(--hud-bw) solid var(--hud-line); border-top-color: var(--hud-accent-line); border-radius: var(--hud-r-card); background: var(--hud-bg-2); box-shadow: var(--hud-shadow-float), 0 -1px 14px -6px var(--hud-glow); }
.rpgc-float.big { width: 640px; height: 88vh; } .rpgc-float.min { height: auto !important; resize: none; } .rpgc-float.min > .rpgc { display: none; }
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
@container (max-width: 320px) { .rpgc-pfields { grid-template-columns: minmax(0, 1fr); row-gap: 0; } .rpgc-pfields dd { margin-bottom: 4px; } }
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
/* the chart beside its readings while the card has room for both; one column in a narrow card (UI4-18: the card's
   width, not the screen's, so the 420px desktop drawer stacks too) */
/* layout A (decision 2026-11-23, D10): the figure beside the capacity rows at every width; the figure narrows, it never moves above.
   .rpgc-hlside dissolves, so its rows join this grid: the capacity panel is column 2 (the figure panel is column 1, row 1 by auto-placement),
   everything else under them across both columns. */
.rpgc .rpgc-hlbody { display: grid; grid-template-columns: minmax(96px, min(40%, 220px)) minmax(0, 1fr); gap: var(--hud-s2); align-items: stretch; margin: 0; }
@container (max-width: 320px) { .rpgc .rpgc-hlbody { grid-template-columns: minmax(72px, 33%) minmax(0, 1fr); } .rpgc .rpgc-hlcaps { padding: var(--hud-s1) var(--hud-s2); } }
/* the figure's own inset panel on a faint 16px accent grid (R2-body-a-1), the figure centred in it */
.rpgc .rpgc-hlmap { margin: 0; padding: var(--hud-s2); display: flex; align-items: center; justify-content: center;
  border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel);
  background: var(--hud-top-glow) top / 100% 1px no-repeat border-box,
    repeating-linear-gradient(0deg, color-mix(in srgb, var(--hud-accent) 7%, transparent) 0 1px, transparent 1px 16px),
    repeating-linear-gradient(90deg, color-mix(in srgb, var(--hud-accent) 7%, transparent) 0 1px, transparent 1px 16px), var(--hud-glass-2); }
@container (max-width: 320px) { .rpgc .rpgc-hlmap { padding: var(--hud-s1); } }
.rpgc-hlmap svg { width: 100%; height: auto; max-height: 360px; display: block; overflow: visible; }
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
/* the zone figure (markup change M2): every zone in its status colour (green fine, amber hurt, red badly hurt, grey dashed missing),
   a soft glow in that colour; the marks on top; a lock beside. Colours from the tokens, never from the SVG. */
.rpgc .rpgc-hlmap .gfig .hz { filter: drop-shadow(0 0 2.5px color-mix(in srgb, var(--hz-c, var(--hud-ok)) 70%, transparent)); cursor: pointer; outline: none; }
.rpgc .rpgc-hlmap .gfig .hz > *, .rpgc .rpgc-hlmap .gfig .hz g > * { fill: color-mix(in srgb, var(--hud-ok) 14%, transparent); stroke: var(--hud-ok); stroke-width: 1.6; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.rpgc .rpgc-hlmap .gfig .hz.s-warn { --hz-c: var(--hud-warn); }
.rpgc .rpgc-hlmap .gfig .hz.s-warn > *, .rpgc .rpgc-hlmap .gfig .hz.s-warn g > * { fill: color-mix(in srgb, var(--hud-warn) 42%, transparent); stroke: var(--hud-warn); }
.rpgc .rpgc-hlmap .gfig .hz.s-danger { --hz-c: var(--hud-danger); }
.rpgc .rpgc-hlmap .gfig .hz.s-danger > *, .rpgc .rpgc-hlmap .gfig .hz.s-danger g > * { fill: color-mix(in srgb, var(--hud-danger) 38%, transparent); stroke: var(--hud-danger); }
.rpgc .rpgc-hlmap .gfig .hz.s-missing { filter: none; }
.rpgc .rpgc-hlmap .gfig .hz.s-missing > *, .rpgc .rpgc-hlmap .gfig .hz.s-missing g > * { fill: none; stroke: var(--hud-missing); stroke-dasharray: 3 3; }
.rpgc .rpgc-hlmap .gfig .hz.far > *, .rpgc .rpgc-hlmap .gfig .hz.far g > * { opacity: .7; }
.rpgc .rpgc-hlmap .gfig .hz:is(:hover, :focus-visible) > *, .rpgc .rpgc-hlmap .gfig .hz:is(:hover, :focus-visible) g > * { stroke-width: 2.6; }
.rpgc .rpgc-hlmap .gfig .hz.sel > *, .rpgc .rpgc-hlmap .gfig .hz.sel g > * { stroke: #fff; stroke-width: 2.4; stroke-dasharray: 4 2; }
.rpgc .rpgc-hlmap .gfig.spirit .hz > *, .rpgc .rpgc-hlmap .gfig.spirit .hz g > * { stroke-dasharray: 4 3; fill: color-mix(in srgb, var(--hud-ok) 6%, transparent); }
.rpgc-hlmap .gfig .mk, .rpgc-hlmap .gfig .locks, .rpgc-hlmap .gfig .part, .rpgc-hlmap .gfig .wisp, .rpgc-hlmap .gfig .core { pointer-events: none; }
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
.rpgc-hlmap .gfig .part { fill: none; stroke: var(--hud-ok); stroke-width: 1.4; opacity: .85; vector-effect: non-scaling-stroke; }
.rpgc-hlmap .gfig .core { fill: #fff8e0; filter: drop-shadow(0 0 6px var(--hud-warn)); }
.rpgc-hlmap .gfig .wisp { fill: none; stroke: color-mix(in srgb, var(--hud-ok) 45%, transparent); stroke-width: 6; stroke-linecap: round; filter: blur(3px); }
/* the light themes: the crack and the cut are drawn dark on the paper */
.rpgc:is(.theme-paper, .theme-parchment) .rpgc-hlmap .gfig :is(.mk-crack, .mk-cut) { stroke: #1b1b1b; }
/* the capacity panel: an inset panel (b1) of rows, name / line meter + value / reason (b5) */
.rpgc .rpgc-hlcaps { display: grid; grid-column: 2; grid-row: 1; gap: 0; padding: var(--hud-s1) var(--hud-s3); align-content: start;
  border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel); background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); }
.rpgc .rpgc-hlside > :not(.rpgc-hlcaps) { grid-column: 1 / -1; }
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
.rpgc .rpgc-hlside > .rpgc-mini { justify-self: start; color: var(--hud-text-2); }
/* the locks box: clearly red (R2 body-wounds-2, b6) */
.rpgc .rpgc-hllocks { margin: 0; padding: var(--hud-s3); border: var(--hud-bw) solid var(--hud-danger); border-radius: var(--hud-r-panel); background: color-mix(in srgb, var(--hud-danger) 16%, var(--hud-glass));
  box-shadow: 0 0 16px -6px var(--hud-danger), inset 0 1px 0 color-mix(in srgb, var(--hud-danger) 40%, transparent); color: var(--hud-text); }
.rpgc .rpgc-hllocks > b { font-size: var(--hud-fs-l); }
.rpgc-hllocks ul { margin: var(--hud-s1) 0; padding-left: 18px; } .rpgc .rpgc-hllocks small { color: var(--hud-text-2); font-size: var(--hud-fs-s); }
/* the wound rows: dot, part name, text, status chip, healing bar, text buttons (R2 body-wounds-2) */
.rpgc .rpgc-hlwounds { gap: 0; }
.rpgc .rpgc-hlwounds > li { display: flex; align-items: baseline; flex-wrap: wrap; padding: var(--hud-s2) 0; border-bottom: var(--hud-bw) solid var(--hud-line-soft); gap: var(--hud-s1) var(--hud-s2); }
.rpgc .rpgc-hlwounds > li:last-child { border-bottom: 0; }
.rpgc .rpgc-hlwounds .dot { width: 10px; height: 10px; border-radius: 50%; background: var(--hz); box-shadow: 0 0 6px var(--hz); flex: none; align-self: center; }
.rpgc .rpgc-hlwounds .grow b { font-size: var(--hud-fs-l); }
.rpgc .rpgc-hlwounds .rpgc-hlfix .rpgc-mini { color: var(--hud-text-2); padding: 0 var(--hud-s2) 0 0; }
.rpgc-hltray { flex-wrap: wrap; gap: var(--hud-s2); }
.rpgc-racetry { flex-wrap: wrap; gap: var(--hud-s2); margin: var(--hud-s2) 0; } .rpgc-racetry .lbl { font-size: var(--hud-fs-m); color: var(--hud-text-2); }
.rpgc-racelegend { list-style: none; margin: 0; padding: 0; font-size: var(--hud-fs-m); } .rpgc-racelegend li { margin: var(--hud-s1) 0; }
.rpgc-racelegend li.hid b { text-decoration: underline dashed; } .rpgc-racelegend .rpgc-chip { margin-left: var(--hud-s2); font-size: var(--hud-fs-s); }
@container (max-width: 360px) { .rpgc-racebody { grid-template-columns: minmax(0, 1fr); } .rpgc-racepic { max-width: 160px; margin: 0 auto; } }
/* ───────── 2.3: the wide window ───────── */
.rpgc-wide-back { position: fixed; inset: 0; z-index: 9000; background: rgba(2, 6, 12, .62); }
.rpgc-wide-box { --rpgc-vw: var(--app-scaled-viewport-width, calc(100vw / var(--lumiverse-ui-scale, 1))); --rpgc-vh: var(--app-scaled-viewport-height, calc(100vh / var(--lumiverse-ui-scale, 1)));
    position: fixed; z-index: 9001; left: 50%; top: 50%; transform: translate(-50%, -50%); box-sizing: border-box; width: min(1180px, calc(var(--rpgc-vw) * .94)); height: min(880px, calc(var(--rpgc-vh) * .9));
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
  .rpgc.rpgc-is-wide { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
  /* the pages wrap onto more rows instead of scrolling sideways with nothing to say there are more (the cue the scroller never had) */
  .rpgc-rail, .rpgc-rail.labels { flex-direction: row; flex-wrap: wrap; width: auto; min-width: 0; padding: var(--hud-s2); overflow: visible; border-right: 0; border-bottom: var(--hud-bw) solid var(--hud-line); }
  .rpgc-rail button { width: auto; flex: none; }
  .rpgc-rail .sep { width: 1px; height: auto; margin: 4px 3px; flex: none; }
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
@container (max-width: 320px) { .rpgc :is(.rpgc-papertools, .rpgc-contracts, .rpgc-grades) { padding-left: var(--hud-s2); padding-right: var(--hud-s2); }
  .rpgc :is(.rpgc-contracts, .rpgc-grades) > h4:first-child { margin-left: calc(var(--hud-s2) * -1); margin-right: calc(var(--hud-s2) * -1); padding-left: var(--hud-s2); padding-right: var(--hud-s2); } }
.rpgc .rpgc-mini.star.on { color: #f2cb55; }
.rpgc-offrow { padding: var(--hud-s3); margin: 6px 0; border: var(--hud-bw) solid var(--hud-line); border-top-color: transparent; border-radius: var(--hud-r-panel);
    background: var(--hud-top-glow) top / 100% 1px no-repeat border-box, var(--hud-glass-2); } .rpgc-offrow.here { border-color: var(--hud-warn); border-top-color: transparent; }
.rpgc-offrow .head { display: flex; align-items: center; gap: 8px; } .rpgc-offrow .head .rpgc-mini { margin-left: auto; } .rpgc-offrow p { margin: 4px 0; }
.rpgc-hist li { display: block; font-size: 12.5px; } .rpgc-hist small { opacity: .7; } .rpgc-grades li b { display: inline-block; min-width: 2.2em; color: var(--hud-danger-text); }
.rpgc.rpgc-easy .rpgc-paper { font-family: inherit; transform: none; letter-spacing: .03em; line-height: 1.85; }
/* ───────── 2.3: Harry Potter ───────── */
/* four glasses in a row; two by two when the card is narrow, so a house name keeps its line (UI4-22) */
.rpgc-hp-glasses { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
@container (max-width: 360px) { .rpgc-hp-glasses { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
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
.rpgc-costwrap { position: relative; display: inline-flex; }
.rpgc-costchip { display: inline-flex; align-items: center; gap: 4px; font: inherit; font-size: var(--hud-fs-s); padding: 3px 9px; border-radius: 999px; cursor: pointer; border: var(--hud-bw) solid var(--hud-line-field); background: var(--hud-glass-2); color: var(--hud-text); }
.rpgc-costchip .ico { color: var(--hud-text-2); } .rpgc-costchip .unit { color: var(--hud-text-2); font-size: var(--hud-fs-xs); } .rpgc-costchip.on, .rpgc-costchip:hover { border-color: var(--hud-accent); }
.rpgc-costpop { position: absolute; top: calc(100% + 6px); left: 0; z-index: 30; width: min(360px, 86vw); padding: var(--hud-s3); border-radius: var(--hud-r-panel); background: var(--hud-bg-2); border: var(--hud-bw) solid var(--hud-line); border-top-color: var(--hud-accent-line); box-shadow: var(--hud-shadow-float); color: var(--hud-text); font-size: var(--hud-fs-s); text-align: left; }
.rpgc-costpop .hd { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--hud-s2); } .rpgc-costpop .hd b { font-size: var(--hud-fs-m); }
.rpgc-costpop .x { appearance: none; border: 0; background: none; color: var(--hud-text-2); font-size: 16px; cursor: pointer; }
.rpgc-costpop .tot b { font-size: var(--hud-fs-m); font-family: var(--hud-mono); } .rpgc-costpop .tot span { color: var(--hud-text-2); }
.rpgc-costpop .bar { display: flex; height: 10px; border-radius: 999px; overflow: hidden; margin: var(--hud-s2) 0; background: var(--hud-track); } .rpgc-costpop .bar i { display: block; height: 100%; }
.rpgc-costpop .rows { display: grid; gap: var(--hud-s1); } .rpgc-costpop .row { display: grid; grid-template-columns: 10px 1fr auto auto; gap: var(--hud-s2); align-items: baseline; }
.rpgc-costpop .row .dot { width: 9px; height: 9px; border-radius: 3px; align-self: center; } .rpgc-costpop .row .w { color: var(--hud-text-3); font-size: var(--hud-fs-xs); } .rpgc-costpop .row b { text-align: right; min-width: 52px; font-family: var(--hud-mono); font-variant-numeric: tabular-nums slashed-zero; }
.rpgc-costpop .sum { display: flex; gap: var(--hud-s3); flex-wrap: wrap; margin: var(--hud-s2) 0 var(--hud-s1); padding-top: var(--hud-s2); border-top: var(--hud-bw) solid var(--hud-line-soft); }
.rpgc-whead .rpgc-costpop { left: auto; right: 0; }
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
.rpgc .rpgc-hlside { display: contents; }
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
  .rpgc input[type=text], .rpgc input[type=search], .rpgc input[type=number], .rpgc select, .rpgc textarea, .rpgc-top .rpgc-panelsel, .rpgc-guide input[type=search] { font-size: 16px !important; }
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
   growing beside it, so every control is whole and nothing that closes or leaves the window sits at the right edge (UI4-9) */
@container rpgc-main (max-width: 800px) {
  .rpgc-whead { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 12px 12px 10px; }
  .rpgc-whead .acts { display: contents; } .rpgc-whead .acts .rpgc-mode { display: none; }
  .rpgc-whead .pico { grid-column: 1; grid-row: 1; } .rpgc-whead .ttl { grid-column: 2; grid-row: 1; }
  .rpgc-whead .xbtn { grid-column: 3; grid-row: 1; }
  .rpgc-whead .acts .rpgc-top { grid-column: 2 / 4; grid-row: 2; min-width: 0; flex-wrap: wrap; justify-content: flex-start; }
  .rpgc-whead .acts .rpgc-top .rpgc-panelsel { flex: 1 1 auto; min-width: 0; }
  .rpgc-whead .dockbtn { grid-column: 1; grid-row: 2; }
}
`;
