// enhancer-ui 0.3.0 sha256:ac12cd2b633998ed6399c5481fc58d7491ca0bb0330b0832c90a46e5de355efe Generated file: edit the enhancer-ui repo instead.
const DS = (() => {
const VERSION = '0.3.0';
const CSS = `
:root {
  /* User settings. Set them from JS: root.style.setProperty('--ds-accent', value) */
  --ds-accent: #f97316;              /* presets: #f97316 #ff24af #22d3ee #a78bfa */
  --ds-on-accent: #111;
  --ds-font: system-ui, sans-serif;  /* always keep the fallbacks */
  --ds-mo: 1;                        /* motion multiplier: 100 / speed percent (200% speed = .5) */
  --ds-blur: 12px;

  /* Accent surfaces: always derived, never typed by hand */
  --ds-accent-soft: color-mix(in srgb, var(--ds-accent) 14%, transparent);  /* current page, drop target */
  --ds-accent-sel: color-mix(in srgb, var(--ds-accent) 22%, transparent);   /* selected row, switch on, chip on */
  --ds-accent-line: color-mix(in srgb, var(--ds-accent) 60%, transparent);  /* border of anything "on" */

  /* Neutrals */
  --ds-bg-input: #0f0f14;
  --ds-bg-0: #0f0f0f;
  --ds-bg-1: #161616;
  --ds-bg-2: #1a1a1a;
  --ds-bg-3: #262626;
  --ds-bg-media: #0a0a0c;
  --ds-bg-dialog: #17171d;
  --ds-line-1: #2a2a2a;
  --ds-line-2: #333;
  --ds-line-3: #3a3a3a;
  --ds-line-glass: rgba(255, 255, 255, .10);
  --ds-line-glass-strong: rgba(255, 255, 255, .14);
  --ds-text-0: #fff;
  --ds-text-1: #ddd;
  --ds-text-2: #bbb;
  --ds-text-3: #9a9aa6;
  --ds-text-4: #888;
  --ds-text-5: #666;

  /* White veils: fills that sit on glass or on the page */
  --ds-veil-1: rgba(255, 255, 255, .04);  /* card, tile */
  --ds-veil-2: rgba(255, 255, 255, .08);  /* hover, quiet pill */
  --ds-veil-3: rgba(255, 255, 255, .12);  /* bar track */

  /* Glass surfaces */
  --ds-glass-panel: rgba(18, 18, 18, .97);  /* command palette */
  --ds-glass-menu: rgba(18, 18, 22, .96);   /* dropdowns */
  --ds-glass-card: rgba(18, 18, 22, .78);   /* detail card, sidebar */
  --ds-glass-bar: rgba(24, 24, 28, .78);    /* sticky search bar */
  --ds-glass-btn: rgba(16, 16, 19, .85);    /* round buttons over media */
  --ds-glass-tip: rgba(20, 20, 26, .97);    /* tooltip */

  /* Semantic */
  --ds-pink: #f472b6;                       /* favorites only */
  --ds-pink-tint: rgba(236, 72, 153, .20);
  --ds-gold: #facc15;                       /* the "+1" next to a star */
  --ds-error-bg: #7f1d1d;
  --ds-error-line: #ef4444;
  --ds-error-icon: #fecaca;
  --ds-error-text: #fca5a5;                 /* inline error text */

  /* Category colors: only for content types, only through --tc (see .ds-tag) */
  --ds-cat-1: #ffdf80;
  --ds-cat-2: #ff99c7;
  --ds-cat-3: #d258ff;
  --ds-cat-4: #4aff26;
  --ds-cat-5: #ff9000;
  --ds-cat-6: #ff3b3b;

  /* Radius */
  --ds-r-pill: 999px;
  --ds-r-card: 20px;    /* floating detail card, dropdown under the search bar */
  --ds-r-sheet: 18px;   /* bottom sheets, top corners only */
  --ds-r-box: 16px;     /* media stage, menus, sidebar, page cards, dialog */
  --ds-r-panel: 14px;   /* command palette, inner cards */
  --ds-r-lg: 12px;      /* thumbnails, toasts, text fields */
  --ds-r-md: 10px;      /* menu items, tooltips, bar rows */
  --ds-r-sm: 8px;       /* buttons, icon boxes, sidebar rows */
  --ds-r-key: 6px;      /* keyboard keys */

  /* Elevation */
  --ds-shadow-panel: 0 24px 64px rgba(0, 0, 0, .8);
  --ds-shadow-media: 0 0 0 1px rgba(255, 255, 255, .14), 0 32px 80px rgba(0, 0, 0, .65);
  --ds-shadow-card: 0 8px 24px rgba(0, 0, 0, .5), 0 24px 60px rgba(0, 0, 0, .5);
  --ds-shadow-bar: 0 12px 40px rgba(0, 0, 0, .5);
  --ds-shadow-tip: 0 8px 24px rgba(0, 0, 0, .5);

  /* Motion: one easing, five durations */
  --ds-ease: cubic-bezier(.16, 1, .3, 1);
  --ds-t-tap: calc(120ms * var(--ds-mo));
  --ds-t-hover: calc(180ms * var(--ds-mo));
  --ds-t-enter: calc(300ms * var(--ds-mo));
  --ds-t-move: calc(450ms * var(--ds-mo));
  --ds-t-celebrate: calc(700ms * var(--ds-mo));

  /* Density */
  --ds-row-h: 56px;
  --ds-head-h: 26px;
  --ds-btn-h: 34px;
  --ds-tile-w: 190px;
  --ds-card-w: min(400px, 92vw);
  --ds-card-gap: 16px;

  /* Layers */
  --ds-z-top: 2147483647;
}
/* .ds-root goes on the outermost element of each piece of UI. */
.ds-root, .ds-root * { font-family: var(--ds-font) !important; box-sizing: border-box; }
.ds-root :focus-visible { outline: 2px solid var(--ds-accent); outline-offset: 2px; }

/* Reduced motion: the system preference, or .ds-reduce-motion on the html element. */
@media (prefers-reduced-motion: reduce) {
  .ds-root, .ds-root * { transition: none !important; animation: none !important; }
}
.ds-reduce-motion .ds-root, .ds-reduce-motion .ds-root * { transition: none !important; animation: none !important; }
/* Key cap, and the footer of a panel: groups of keys, each followed by what they do. */
.ds-kbd {
  display: inline-grid; place-items: center; box-sizing: border-box; min-width: 20px; height: 20px; padding: 0 5px; border-radius: var(--ds-r-key);
  background: var(--ds-bg-3); border: 1px solid var(--ds-line-2); border-bottom-width: 2px; color: var(--ds-text-1); font-family: inherit; font-size: 11px; font-weight: 600; line-height: 1;
}
.ds-panel-foot {
  flex: none; box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 14px;
  border-top: 1px solid var(--ds-line-1); font-size: 12px; color: var(--ds-text-4);
}
.ds-hints { display: inline-flex; align-items: center; gap: 14px; }
.ds-hint { display: inline-flex; align-items: center; gap: 6px; }
/* Tooltip: one shared element. [popover] beats the browser's own popover styles. */
.ds-tip, .ds-tip[popover] {
  position: fixed; inset: auto; z-index: var(--ds-z-top); box-sizing: border-box; width: max-content; max-width: 240px; height: auto; margin: 0; padding: 7px 11px;
  border-radius: var(--ds-r-md); background: var(--ds-glass-tip); border: 1px solid var(--ds-line-glass); box-shadow: var(--ds-shadow-tip);
  color: var(--ds-text-0); font-size: 12.5px; font-weight: 500; line-height: 1.35; text-align: center; overflow-wrap: anywhere;
  pointer-events: none; visibility: hidden; opacity: 0; transition: opacity var(--ds-t-hover);
}
.ds-tip.show { visibility: visible; opacity: 1; }
/* Switch. <span class="ds-switch" role="switch" aria-checked="true"><i></i></span> */
.ds-switch {
  position: relative; flex: none; width: 46px; height: 26px; padding: 0; border-radius: var(--ds-r-pill); cursor: pointer;
  border: 1px solid var(--ds-line-3); background: var(--ds-bg-2);
  transition: background var(--ds-t-hover), border-color var(--ds-t-hover);
}
.ds-switch i {
  position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: var(--ds-r-pill); background: var(--ds-text-4);
  transition: transform var(--ds-t-hover) var(--ds-ease), width var(--ds-t-tap) var(--ds-ease), background var(--ds-t-hover);
}
.ds-switch[aria-checked="true"] { border-color: var(--ds-accent-line); background: var(--ds-accent-sel); }
.ds-switch[aria-checked="true"] i { transform: translateX(20px); background: var(--ds-accent); }
.ds-switch:active i { width: 24px; }                                   /* the thumb squishes under the finger */
.ds-switch[aria-checked="true"]:active i { transform: translateX(14px); }

/* Segment, 2 to 4 options. <div class="ds-seg" role="group" style="--n:3"><i></i><button aria-pressed="true">..</button>..</div> */
.ds-seg {
  position: relative; flex: none; display: inline-grid; grid-auto-flow: column; grid-auto-columns: 1fr;
  padding: 2px; border-radius: var(--ds-r-pill); background: var(--ds-bg-2); border: 1px solid var(--ds-line-3);
}
.ds-seg > i {
  position: absolute; top: 2px; bottom: 2px; left: 2px; width: calc((100% - 4px) / var(--n, 3)); border-radius: var(--ds-r-pill);
  background: var(--ds-accent-sel); border: 1px solid var(--ds-accent-line); pointer-events: none;
  transition: transform var(--ds-t-enter) var(--ds-ease);
}
.ds-seg button {
  position: relative; min-width: 38px; height: 24px; padding: 0 10px; border: 0; border-radius: var(--ds-r-pill); background: transparent;
  color: var(--ds-text-4); font-size: 12px; font-weight: 600; white-space: nowrap; cursor: pointer; transition: color var(--ds-t-hover);
}
.ds-seg button:is(:hover, [aria-pressed="true"], [aria-checked="true"]) { color: #fff; }
.ds-seg:not(:has(> :is([aria-pressed="true"], [aria-checked="true"]))) > i { visibility: hidden; }
.ds-seg:has(> :nth-child(3):is([aria-pressed="true"], [aria-checked="true"])) > i { transform: translateX(100%); }
.ds-seg:has(> :nth-child(4):is([aria-pressed="true"], [aria-checked="true"])) > i { transform: translateX(200%); }
.ds-seg:has(> :nth-child(5):is([aria-pressed="true"], [aria-checked="true"])) > i { transform: translateX(300%); }

/* Slider with its value beside it. Built by DS.range, which also keeps --fill right. */
.ds-range { -webkit-appearance: none; appearance: none; width: 130px; min-width: 0; height: 4px; margin: 0; padding: 0; border: 0; border-radius: 2px; background: linear-gradient(90deg, var(--ds-accent) var(--fill), var(--ds-line-3) var(--fill)); cursor: pointer; }
.ds-range::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; border: 0; border-radius: 50%; background: #fff; }
.ds-range::-moz-range-thumb { width: 14px; height: 14px; border: 0; border-radius: 50%; background: #fff; }
.ds-root .ds-range:focus-visible { outline-offset: 6px; }
.ds-range-value { flex: none; width: 48px; color: var(--ds-text-0); font-size: 12px; font-weight: 600; text-align: right; font-variant-numeric: tabular-nums; }

/* Color choice. <button class="ds-swatch" aria-pressed="true" aria-label="Pink" style="--swatch: #ff24af"></button> */
.ds-swatch { flex: none; width: 24px; height: 24px; padding: 0; border: 2px solid transparent; border-radius: 50%; background: var(--swatch); cursor: pointer; }
.ds-swatch[aria-pressed="true"] { border-color: #fff; box-shadow: 0 0 0 2px var(--swatch); }
/* Command palette: a list on the left, the selected row on the right. docs/palette-settings.html shows it in use. */
.ds-backdrop {
  position: fixed; inset: 0; z-index: var(--ds-z-top); display: flex; align-items: flex-start; justify-content: center;
  padding: clamp(24px, calc(100vh - 802px), 16vh) 0 24px;  /* short windows move the panel up first, then shrink its body */
  background: rgba(0, 0, 0, .5); backdrop-filter: blur(var(--ds-blur)); -webkit-backdrop-filter: blur(var(--ds-blur));
  opacity: 0; visibility: hidden; transition: opacity var(--ds-t-enter) var(--ds-ease), visibility 0s linear var(--ds-t-enter);
}
.ds-backdrop.open { opacity: 1; visibility: visible; transition: opacity var(--ds-t-enter) var(--ds-ease), visibility 0s; }
.ds-panel {
  display: flex; flex-direction: column; width: min(1186px, 94vw); max-height: 100%; overflow: hidden;
  background: var(--ds-glass-panel); border: 1px solid var(--ds-line-2); border-radius: var(--ds-r-panel); box-shadow: var(--ds-shadow-panel);
  color: var(--ds-text-1); transform: translateY(40px) scale(.95); transition: transform var(--ds-t-enter) var(--ds-ease);
}
.ds-backdrop.open .ds-panel { transform: none; }
.ds-panel-head { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-bottom: 1px solid var(--ds-line-1); }
.ds-panel-head > svg { flex: none; color: var(--ds-accent); }
.ds-root .ds-panel-head input { flex: 1; min-width: 0; padding: 6px 0; border: 0; outline: 0; background: transparent; color: var(--ds-text-1); font-size: 17px; }
.ds-panel-body { flex: 0 1 640px; min-height: 0; display: grid; grid-template: minmax(0, 1fr) / 430px 1fr; }
.ds-list { position: relative; overflow-y: auto; padding: 4px 0; border-right: 1px solid var(--ds-line-1); scrollbar-width: thin; }
.ds-detail { min-width: 0; overflow-y: auto; padding: 20px 22px; }
.ds-section {
  display: flex; align-items: center; height: var(--ds-head-h); padding: 0 12px;
  font-size: 11px; font-weight: 600; letter-spacing: .7px; text-transform: uppercase; color: var(--ds-text-4);
}
.ds-row { position: relative; display: flex; align-items: center; gap: 12px; height: var(--ds-row-h); padding: 0 12px; color: var(--ds-text-1); cursor: pointer; }
.ds-row.sel { background: var(--ds-accent-sel); color: #fff; }
.ds-row-ico {
  flex: none; display: grid; place-items: center; width: 36px; height: 36px; border-radius: var(--ds-r-sm); overflow: hidden;
  background: #1d1d1d; border: 1px solid var(--ds-line-1); color: #aaa;
}
.ds-row-ico.thumb { width: 64px; border-radius: 5px; }
.ds-row-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.ds-row-title, .ds-row-sub { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ds-row-title { font-size: 14px; font-weight: 600; letter-spacing: -.01em; color: #f2f2f2; }
.ds-row-sub { font-size: 12px; line-height: 1.25; color: #8a8a8a; }
.ds-row.sel .ds-row-title { color: #fff; }
.ds-row.sel .ds-row-sub { color: #c4c4c4; }
/* One highlight that slides between rows. With it in the list, the rows paint no background of their own. */
.ds-hl { position: absolute; inset: 0 0 auto; height: var(--ds-row-h); background: var(--ds-accent-sel); pointer-events: none; transition: transform var(--ds-t-hover) var(--ds-ease); }
.ds-list:has(> .ds-hl) .ds-row.sel { background: none; }
/* The control of a row: a switch, a slider, a segment, swatches or a chevron. */
.ds-row-end { flex: none; display: flex; align-items: center; gap: 10px; color: var(--ds-text-4); }
.ds-row .ds-seg button { min-width: 0; }
.ds-row.armed .ds-row-title { color: var(--ds-error-text); }
/* The name of the open page, at the end of the search field. */
.ds-panel-chip { flex: none; padding: 6px 12px; border: 1px solid var(--ds-line-3); border-radius: var(--ds-r-pill); background: var(--ds-bg-3); color: var(--ds-text-1); font-size: 12px; font-weight: 500; line-height: 14px; }
.ds-panel-chip[hidden] { display: none; }

/* ---------- Right side ---------- */
.ds-detail-title { color: #fff; font-size: 20px; font-weight: 700; line-height: 1.2; letter-spacing: -.02em; }
.ds-detail p { max-width: 560px; margin: 6px 0 0; color: var(--ds-text-3); font-size: 13px; line-height: 1.55; }
.ds-detail-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }

/* Live preview: a small copy of what the setting changes, drawn with gradients. Each script fills it. */
.ds-preview { position: relative; margin-top: 20px; overflow: hidden; border: 1px solid var(--ds-line-1); border-radius: var(--ds-r-panel); background: var(--ds-bg-0); }
.ds-preview.stage { aspect-ratio: 16 / 9; background: var(--ds-bg-media); }
.ds-preview.tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(var(--pv-tile, 130px), 1fr)); gap: var(--pv-gap, 8px); padding: 16px; }
.ds-preview-tile { overflow: hidden; border-radius: var(--ds-r-lg); background: var(--ds-veil-1); }
.ds-preview-tile.on { box-shadow: 0 0 0 2px var(--ds-accent); }
.ds-preview-tile > i { display: block; aspect-ratio: 1; }
.ds-preview-tile > span { display: block; padding: 8px 10px; overflow: hidden; color: var(--ds-text-1); font-size: 12px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
/* Font sample. The font is set on the sample as --sample. */
.ds-preview.font { padding: 22px; }
.ds-root .ds-preview.font * { font-family: var(--sample) !important; }
.ds-preview.font > b { display: block; color: #fff; font-size: 34px; font-weight: 700; line-height: 1.2; }

/* Info, built by DS.info. */
.ds-info-icon { display: block; margin-bottom: 12px; color: #fff; }
.ds-detail .ds-info-version { margin-bottom: 14px; color: var(--ds-text-2); font-size: 15px; font-weight: 500; }
.ds-info-heading { margin: 22px 0 10px; color: var(--ds-text-3); font-size: 11px; font-weight: 600; letter-spacing: .7px; text-transform: uppercase; }
.ds-info-keys { display: grid; grid-template-columns: max-content 1fr; gap: 8px 16px; align-items: center; margin: 0; color: var(--ds-text-2); font-size: 12px; }
.ds-info-keys dt { display: flex; gap: 4px; }
.ds-info-keys dd { margin: 0; }

/* ---------- Phones: .ds-mobile on the html element ---------- */
.ds-mobile .ds-panel-foot { display: none; }
.ds-mobile .ds-root .ds-panel-head input { font-size: 16px; }  /* below 16px the browser zooms in on focus */
.ds-mobile .ds-backdrop { align-items: flex-end; padding: 0; background: rgba(0, 0, 0, .55); backdrop-filter: none; -webkit-backdrop-filter: none; }
.ds-mobile .ds-panel { width: 100%; max-width: 560px; height: min(88dvh, 820px); border-radius: var(--ds-r-sheet) var(--ds-r-sheet) 0 0; transform: translateY(40px); }
.ds-mobile .ds-panel-body { display: block; flex: 1; }          /* one pane at a time: list, then detail with a Back button */
.ds-mobile .ds-list { height: 100%; border-right: 0; }
.ds-mobile .ds-detail { display: none; height: 100%; padding: 14px 16px; }
.ds-mobile .ds-panel.drill .ds-list { display: none; }
.ds-mobile .ds-panel.drill .ds-detail { display: block; }
.ds-mobile .ds-row { gap: 10px; }
.ds-mobile .ds-row .ds-range { width: 96px; }
`;
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
// Fills a .ds-panel-foot. Each side is a list of [keys, label], such as [['Esc'], 'Close'].
function footer(node, left, right) {
  const side = (hints) => {
    const group = el('span', 'ds-hints');
    hints.forEach(([keys, label]) => {
      const hint = el('span', 'ds-hint');
      keys.forEach((k) => hint.appendChild(el('kbd', 'ds-kbd', k)));
      hint.append(label);
      group.appendChild(hint);
    });
    return group;
  };
  node.replaceChildren(side(left), side(right));
}
const TIP = { node: null, text: null, host: null, timer: 0 };

function hideTip() {
  clearTimeout(TIP.timer);
  TIP.host = null;
  if (!TIP.node) return;
  TIP.node.classList.remove('show');
  if (TIP.node.hidePopover) { try { TIP.node.hidePopover(); } catch (e) { /* already closed */ } }
}

function showTip(host, attr) {
  const text = host.getAttribute(attr);
  if (!text || !host.isConnected) return;
  if (!TIP.node) {
    TIP.node = el('div', 'ds-tip ds-root');
    TIP.node.setAttribute('popover', 'manual');
    TIP.node.setAttribute('aria-hidden', 'true'); // the control has its own label
    TIP.text = TIP.node.appendChild(document.createTextNode(''));
  }
  const n = TIP.node;
  if (!n.isConnected) document.body.appendChild(n);
  TIP.text.data = text; // Realbooru watches the page for added nodes; new text in the same node is not one
  // The top layer keeps it above everything, also when a video is full screen.
  if (n.showPopover) { try { n.showPopover(); } catch (e) { /* older browser: the z-index has to do */ } }
  const r = host.getBoundingClientRect(), width = document.documentElement.clientWidth;
  const above = r.top - n.offsetHeight - 8;
  n.style.left = Math.max(8, Math.min(r.left + r.width / 2 - n.offsetWidth / 2, width - n.offsetWidth - 8)) + 'px';
  n.style.top = (above >= 8 ? above : r.bottom + 8) + 'px';
  n.classList.add('show');
}

// Shows the text of the attribute after 400ms of mouse hover or keyboard focus. Call it once; not for touch layouts.
function bindTips(attr) {
  const aim = (target) => {
    const host = target && target.closest ? target.closest('[' + attr + ']') : null;
    if (host === TIP.host) return;
    hideTip();
    if (!host) return;
    TIP.host = host;
    TIP.timer = setTimeout(() => showTip(host, attr), 400);
  };
  document.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') aim(e.target); }, true);
  document.documentElement.addEventListener('pointerleave', hideTip);
  document.addEventListener('focusin', (e) => { if (e.target.matches && e.target.matches('[' + attr + ']:focus-visible')) aim(e.target); }, true);
  document.addEventListener('focusout', hideTip, true);
  // Not 'scroll': a page that scrolls by itself under a still pointer would swallow the tooltip.
  ['pointerdown', 'keydown', 'wheel'].forEach((t) => window.addEventListener(t, hideTip, { capture: true, passive: true }));
}
// A slider and its value: DS.range('Grid gap', { min: 4, max: 24, step: 2, unit: ' px' }, 8). Goes in a .ds-row-end.
function range(label, { min, max, step = 1, unit = '' }, value) {
  const input = el('input', 'ds-range'), both = document.createDocumentFragment();
  input.type = 'range';
  Object.assign(input, { min, max, step, tabIndex: -1 });
  input.dataset.unit = unit;
  input.setAttribute('aria-label', label);
  both.append(input, el('span', 'ds-range-value'));
  setRange(input, value);
  return both;
}

// Moves a slider in place. Call it on every input event too: drawing the row again would end the drag.
function setRange(input, value) {
  input.value = value;
  input.style.setProperty('--fill', ((input.value - input.min) / (input.max - input.min)) * 100 + '%');
  if (input.nextElementSibling) input.nextElementSibling.textContent = input.value + input.dataset.unit;
}
// Fills the right side of the palette with the Info page of a script. `lines` are paragraphs, `shortcuts` is a list of [keys, label].
function info(node, { icon, name, version, lines, shortcuts }) {
  const list = el('dl', 'ds-info-keys');
  shortcuts.forEach(([keys, label]) => {
    const dt = el('dt');
    keys.forEach((k) => dt.appendChild(el('kbd', 'ds-kbd', k)));
    list.append(dt, el('dd', null, label));
  });
  const mark = el('span', 'ds-info-icon');
  if (icon) mark.appendChild(icon);
  node.replaceChildren(mark, el('div', 'ds-detail-title', name), el('p', 'ds-info-version', 'Version ' + version),
    ...lines.map((line) => el('p', null, line)), el('div', 'ds-info-heading', 'Shortcuts'), list);
}
return { VERSION, CSS, el, footer, bindTips, hideTip, range, setRange, info };
})();
