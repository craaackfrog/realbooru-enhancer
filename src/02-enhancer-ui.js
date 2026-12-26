// enhancer-ui 0.2.1 sha256:845f1ab676029d6219efb6b652935138492bdf236380d53613ef2f0809218783 Generated file: edit the enhancer-ui repo instead.
const DS = (() => {
const VERSION = '0.2.1';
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
return { VERSION, CSS, el, footer, bindTips, hideTip };
})();
