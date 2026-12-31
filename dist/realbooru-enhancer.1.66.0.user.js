// ==UserScript==
// @name         Realbooru Enhancer
// @namespace    http://tampermonkey.net/
// @version      1.66.0
// @description  A personal feed on the home page, full-size viewer, keyboard navigation, favorites, shake-to-preview, infinite scroll, an upload drawer (Shift+D), a command palette (Shift+Space) and a touch-friendly mobile mode for Realbooru
// @author       crackfrog
// @updateURL    https://raw.githubusercontent.com/craaackfrog/realbooru-enhancer/main/dist/realbooru-enhancer.user.js
// @downloadURL  https://raw.githubusercontent.com/craaackfrog/realbooru-enhancer/main/dist/realbooru-enhancer.user.js
// @match        https://realbooru.com/*
// @match        https://www.realbooru.com/*
// @connect      realbooru.com
// @connect      www.realbooru.com
// @connect      workers.dev
// @icon         https://www.google.com/s2/favicons?sz=64&domain=realbooru.com
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        GM_xmlhttpRequest
// @run-at       document-end
// ==/UserScript==

(function () {
  'use strict';

  if (window.__rbEnhancerLoaded) return;
  window.__rbEnhancerLoaded = true;

  const VERSION = '1.66.0';

  // Mobile mode (1.51.0): touch layout, swipe viewer, tap-to-open thumbs. No palette, drawer or floating buttons.
  // Auto-detects phones and tablets. Force it with ?rbmobile=1 (on) or ?rbmobile=0 (off) once; the choice is remembered.
  const MOBILE = (() => {
    try {
      const q = new URLSearchParams(location.search).get('rbmobile');
      if (q === '1' || q === '0') localStorage.setItem('rbe:mobile', q);
      const forced = localStorage.getItem('rbe:mobile');
      if (forced === '1') return true;
      if (forced === '0') return false;
    } catch (e) { /* storage blocked: fall through to detection */ }
    try {
      if (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '')) return true;
      return window.matchMedia('(pointer: coarse)').matches && window.matchMedia('(hover: none)').matches;
    } catch (e) { return false; }
  })();

  // Realbooru pages load Prototype.js. It adds Array.prototype.toJSON, which makes JSON.stringify([...]) return a
  // quoted string, and it replaces Array.from. These helpers keep storage and loops correct on those pages.
  function jstr(v, replacer, space) {
    const ta = Array.prototype.toJSON;
    try {
      if (ta) delete Array.prototype.toJSON;
      return JSON.stringify(v, replacer, space);
    } finally { if (ta) Array.prototype.toJSON = ta; }
  }
  // Also repairs a value that an earlier build saved double-encoded (a JSON string that holds JSON).
  function jparse(text) {
    const r = JSON.parse(text);
    if (typeof r === 'string' && /^\s*[\[{]/.test(r)) { try { return JSON.parse(r); } catch (e) { return r; } }
    return r;
  }
  function mapN(n, fn) {
    const out = [];
    for (let i = 0; i < n; i++) out.push(fn(i));
    return out;
  }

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
  /* ==========================================================================
   * settings
   * ======================================================================== */
  const defaults = {
    accentColor: '#f97316',
    fontFamily: 'system-ui',
    logoFont: 'helvetica',
    showInsults: true,
    heartbeatSound: true,
    soulsInsults: false,
    showBadges: true,
    keyboardNav: true,
    reduceMotion: false,
    panicKey: true,
    sounds: true,
    searchBgBlur: 12,
    debugBlur: false,
    debugBlurPx: 4,
    siteTheme: true,
    homeFeed: true,
    // Where a tapped tag shows its results: palette | page.
    tagsPhone: 'palette',
    tagsDesktop: 'palette',
    devOrbitDots: 5,
    devFocusPhotos: 8,
    devDust: 1,
    devShootRate: 1,
    fxShoot: true, fxSat: true, 
    devWobble: 'default',
    devNavIdle: 2600,
    devHistoryMax: 20,
    devScanThreads: 3,
    devHoverDelay: 0,
    devToastMs: 3200,
    motionSpeed: 100, // percent: higher is faster
    // Infinite scroll.
    infiniteSite: true,
    infinitePalette: true,
    infiniteViewer: true,
    showPaginator: false,
    infinitePreloadPx: 800,
    infiniteMaxPages: 20,
    // Display name for favorites greeting.
    displayName: '',
    // Shake-to-preview.
    shakePreview: true,
    shakeSensitivity: 'normal', // low | normal | high
    devMiniSize: 100, // percent of the default mini preview size
    devSkyEvents: 'rare', // off | rare | often
    skySuggest: true,
    skyStyle: 'night', // night | antique
    shakePopSound: true,
    // H and S keys.
    hideHeader: false,
    hideSide: false,
    // Upload drawer (Shift+D) and the upload page restyle.
    drawerEnabled: true,
  };
  const WOBBLE = { off: [0, 0], loose: [0.03, 0.93], default: [0.045, 0.9], tight: [0.08, 0.85] };

  const FONT_OPTIONS = [
    ['system-ui', 'System UI'],
    ['Inter', 'Inter'],
    ['Roboto', 'Roboto'],
    ['Segoe UI', 'Segoe UI'],
    ['Arial', 'Arial'],
    ['Verdana', 'Verdana'],
    ['Georgia', 'Georgia'],
    ['monospace', 'Monospace'],
  ];

  // Custom fonts (1.55.0): a name plus an https stylesheet URL, added from the palette for the Logo font and Font options.
  // Stored values are 'custom:<name>', so they never collide with the built-in names.
  const CF_NAME_RE = /^[A-Za-z0-9][A-Za-z0-9 _-]{0,39}$/;
  const CF_URL_RE = /^https:\/\/[^\s"'<>]{4,500}$/;
  let CUSTOM_FONTS = [];
  try {
    const raw = jparse(GM_getValue('rb_custom_fonts', '[]'));
    if (Array.isArray(raw)) {
      CUSTOM_FONTS = raw.filter((f) => f && typeof f.name === 'string' && typeof f.url === 'string'
        && CF_NAME_RE.test(f.name) && CF_URL_RE.test(f.url)).slice(0, 20);
    }
  } catch (e) { CUSTOM_FONTS = []; }
  function customName(v) { const t = String(v); return t.startsWith('custom:') ? t.slice(7) : null; }
  function persistCustomFonts() { try { GM_setValue('rb_custom_fonts', jstr(CUSTOM_FONTS)); cloudTouch(); } catch (e) { /* best-effort */ } }
  const CF_LOADED = new Set();
  // One stylesheet link per custom font, added once.
  function loadCustomFonts() {
    try {
      if (!document.head) return;
      CUSTOM_FONTS.forEach((f) => {
        if (CF_LOADED.has(f.url)) return;
        CF_LOADED.add(f.url);
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = f.url;
        document.head.appendChild(link);
      });
    } catch (e) { /* fonts are cosmetic */ }
  }

  // Web fonts (1.52.0): phones rarely have these installed, so each option also loads from Google Fonts.
  // Value = full CSS stack: the installed font wins, the web font backs it up. Segoe UI, Verdana, Arial and Georgia
  // are not free fonts: Open Sans, Nunito Sans, Arimo and Gelasio stand in for them.
  const WEB_FONTS = {
    'Inter': ["'Inter'", 'Inter:wght@400;500;600;700;900'],
    'Roboto': ["'Roboto'", 'Roboto:wght@400;500;700'],
    'Segoe UI': ["'Segoe UI', 'Open Sans'", 'Open+Sans:wght@400;600;700'],
    'Arial': ["Arial, 'Arimo'", 'Arimo:wght@400;700'],
    'Verdana': ["Verdana, 'Nunito Sans'", 'Nunito+Sans:wght@400;600;700'],
    'Georgia': ["Georgia, 'Gelasio'", 'Gelasio:wght@400;600;700'],
    'monospace': ["'JetBrains Mono', monospace", 'JetBrains+Mono:wght@400;600'],
  };
  const WEB_LOGO = { helvetica: 'Inter:wght@400;500;600;700;900', futura: 'Jost:wght@500;800' };
  const SOULS_FONT = 'EB+Garamond:wght@400'; // insult banner
  function fontStackFor(v) {
    const cn = customName(v);
    if (cn) return "'" + cn + "', system-ui, sans-serif";
    if (String(v).includes(',')) return v;
    const w = WEB_FONTS[v];
    return (w ? w[0] : v) + ', system-ui, sans-serif';
  }
  const WF_LOADED = new Set();
  // Adds the Google Fonts stylesheet for the chosen fonts (all = every option, for the picker previews).
  function loadWebFonts(all) {
    try {
      const want = [];
      if (all) { Object.values(WEB_FONTS).forEach((w) => want.push(w[1])); Object.values(WEB_LOGO).forEach((f) => want.push(f)); }
      else {
        const w = WEB_FONTS[settings.fontFamily];
        if (w) want.push(w[1]);
        if (settings.soulsInsults) want.push(SOULS_FONT);
        if (WEB_LOGO[settings.logoFont]) want.push(WEB_LOGO[settings.logoFont]);
      }
      let changed = false;
      want.forEach((f) => { if (!WF_LOADED.has(f)) { WF_LOADED.add(f); changed = true; } });
      if (!changed || !document.head) return;
      let link = document.getElementById('rb-webfonts');
      if (!link) {
        link = document.createElement('link');
        link.id = 'rb-webfonts';
        link.rel = 'stylesheet';
        document.head.appendChild(link);
      }
      link.href = 'https://fonts.googleapis.com/css2?family=' + [...WF_LOADED].join('&family=') + '&display=swap';
    } catch (e) { /* fonts are cosmetic */ }
  }

  const ACCENT_PRESETS = [
    ['#f97316', 'Orange'],
    ['#ff24af', 'Pink'],
    ['#22d3ee', 'Cyan'],
    ['#a78bfa', 'Violet'],
  ];

  const settings = {};
  for (const [k, v] of Object.entries(defaults)) {
    settings[k] = GM_getValue(k, v);
  }
  // Mobile mode: these stay off in memory only, so the desktop choices in storage are untouched.
  const mobileLimits = () => { if (MOBILE) Object.assign(settings, { keyboardNav: false, shakePreview: false, drawerEnabled: false }); };
  mobileLimits();

  // Stores and applies a value. save() also draws the palette again, which would end the drag of a slider.
  function store(key, value) {
    settings[key] = value;
    GM_setValue(key, value);
    cloudTouch();
    apply();
  }
  function save(key, value) {
    store(key, value);
    if (PAL.open) renderPalette(true);
  }

  // Sword draw for Dark Souls insults (MP3, base64): "sword-unsheathe" from artisticdude's RPG Sound Pack (CC0),
  // pitched down, with a little room reverb. https://opengameart.org/content/rpg-sound-pack
  const SWORD_MP3 = '//t0xAAAAAAAABQAACNvrGj3NaACEovF42Hw8Hg6HYuEoB/95shL3//vIc1ucf7/26QzJoyY3/aqAQJndZuxf/4kPMGWKKpnQBjOBpIn/5rzKf5iSJ/KzMgcJ///wUfOA6NgWZSZxsZECbU+IxZf059n///87Wo6RgtIYQgDkBryhnxrSyQCZMDPBYx////52JBEVCgc3t06ps5LkiZBzQFFFmCFuc0G4IyC/////2WMssWL0cfhtAOxDLiOAJAga4hLNW1IY///////56imPcKlix4kKXqzlqFOhAhLS/SpAQP/////////////////trzZqcdGMoACWhp0Po0CJww/w7JtAoMg4YIYCDfo0zzRCNxpBkzSVKA60wJgXcyw//t0xBeAFOUvVf2XgAIBomw89g7hMR+DcQgsguDhZ36mHIGREb3hdww0epyR3JgQ9R2i3SY30fEXkPNNFlPPHfqt5JEXMB9VqZEPZiAF4vKullTzM7yPBPcr1veY/+2Wx2VVlFAwGg4Mt7v16BZTvnFqiQmuOp1uyqpBSDyB6/OKXz6NikgSTb1LL1IwXLRDopkSAAAkCEGs+LAhiaLxFcTyLucEr4c6UVp+JBTFxeRYq0xqlDE3FmPiMd4Hh48sOaPrjhRhu22d6VCwfFsUqyuUw3fXxxuV5DU3t8pcOht0EKAHBmnhP3g7VP/StvuHAxbgAgAAEpZEfTyBUUDARigl6KKgP+FDnyaL+ja6lnZ5EAAAAAhjGe+NY/ztKFRE//t0xAkAkEDxXce8ccIQIis5h4rg9UicN2XKnixVCwp4vbMyns3Nj1dC23gOshjkNU6rlPlxVy8imQ0jKQlYb2gW9jYkLNwuSuVQWU88jVKq6tpfD0LsXZClaqTdGKrXq7cRlIJjYYejDLSDTR+YhcqMZUMJBqWcP0Oy+DMtdRg9ZTFRrrpWdzAAADFtqoPIm5ImbWmut441yJR+vEZyvE4vBrlTtyN3rdvGBqPj1WSxF1XrbHE0S+Mzg5FINgFrQuKoUoqT4w2CLIYwr4NJ6hMdxciatNFKX5pQpJHOYpIa2bl3klYqqQ9TIkPMTPR7jmQpghjBhQQEGFdch4yva2C3m8GsIJRQE4pkYhAAAAAAGCIpwuqux9VjwM7DJGkY//t0xAuA0O0RVew8twn3I2s49hdRO5LaaG5R7jxiM3bselFW2+csTksWXDjoxmB5AjW9lCQ0VqQZFQDmj+DgCSGEsvD4LCpCNgNTZMoXqkE+gYQqNl4lVajVPBcI9nYOFXRzz1JYeP+RgucDYqhrqEyo6dXS7KMTcZnYYjW6i3gw9PuqkVUIzmQAARwVOzGOouJwIcwoJTIJzbE0tsSvb1ehK6Uxzq/SuXZmqh1LGCglPDVkpEnfhvY2REl/ePHHBKSjVTA9rUELQDI7GS3ENRCjL5JJa9OXFgl+vVqxSoSk06ODBZt5Cx7YQdBcHRhFEV7Ne7IhWnddqMi/c8osqtsCOdW3Y1AAAAAADFILsqzAUqWcTmglG/T3lQo/JRal//t0xA4Akd0tV8e9ccH8JWu8x5apWXmGswYBbks5RUI3CP3YyRPmYy2JD1SsURZjnCATMjGzw3ZOCXFtOCDCIGDeVTYbpDVIGclcP1EYrGh5oEGHePqEm0gaC5bdDQOI6mAu8HOI8j+5soJTjCl48Rfw/uXwinPxfPHFTX+UU6SYZ52/Ue+Vk7So4kAAAAoBYbKgBx3Rg0KgtC1IohXhQnA4T9Lg7n5SMU61ZQD6p/KwFGQklCmYGQ81C9J+j3BpQjnuqYLFKXpte6KGd21HiPFXNrjnLnGYGQ4yck9cEC5zss24TXuOuymzqPLjKlOhzo6AYe/d9GItrL9G/Q7INIgx8PhwQh65iJZBEAAAACgodzekxND+SbGgYpcz/vMf//t0xAyAjgURY+ewr8G8l+x8x6cIC5Oar8roWsLxJGFC48ho5Hlw1Hxq4/nhkExoRg8WxLeRxVIhJQlw1kVCPlbydbySFD5StEgRQMK7eQaRzGGi4WBOdHurmWVvzUbbI6jmrlKbxjX0FhCKbVzJIQAABgLQ5oAalUAUKw2OQk0rLER8UDoxOl5witAhoJm8e0P4uwR2XaF0X+yBY6WxgwIrMrUyX5kUauwpDtTrjSWnE0dBNgmeQPCgFSSk6RSSxKsuQjka8N1I+ZiYPNPxGXnA+YU7Uk/jg3Djqqu6WDAAAAAIoaacHpG8hZlpOOeiROSx8ouBp09iK1rD07ElSPhRuzawcIMr2CoYYtoEhiSBLaLhyrbQz4m3JSgwRN3s//t0xCIAjj0jY8ewccnKHu15h6G7SyuoxcZKzpSmJJwtsoXMF5U5e9qXpO3vjbh2Zo9YwZFcpL/eW/Sn/+V//g1cBvCqqGQgA0ByGgswZsoqz+B1swE8SpXCdGiqw3NMs0SIuIqj8CPR0/hey9S1NPlZNdxYKM1q2VMhIVXHnvuywlaLkvcYpMcKi8COAYHMx8SDiz7RyQLfiuhaZc4PGVmqFlEn+K8cUEowhA1hZ3dnP/YdnnWbaFJQEAAABAzWl0PCBxOIahCMH1g/DRdlQ5iYpchJSLQ4Yjb/gaCyu/xTsR0Mlk9JpHc1QrVEXRucWvd0eT9kgjSW8IW0ay3LtDlaJIbShccbUypY8wImVyWJROOtyVi8yABJ9A/cztfF//t0xDUAjmj1ZcY8eMG8pG049heLy/xBLGfaU4lkGhmRDIRAGGIUBPjNhhmGELYVt1CPWzUONxQ+VYiq5SwmGDaLEf0e/q9Cbz7uhTmrEk5v0tEu+fM7dBnmpGbQ1TxxexWyLv4eHlhcBqUBdR3V1bZKilXSnna23f2o7SPo5bLfq5ggUQS3v7L+UWkiyt2YdEEAAAAYVpAxXjpJ2QddophN9Wns+fHbdtqo5ZGWG5wmZG6RNC+x6kbS0J5JBcaxC6DMUL9Qucx7RDhhwHK8h3gcVLvtUJHDw1K8VJfjDPNLrTPu5xxO9g4+lo20aAXUy6Caaanw3R5RIif00EOsqnfy5lDAAAUCtI81pVCH8eCIOpIrx/xLJB94zrdX2dWf//t0xEkAjkjxZceYvgGuJC089IvB/a4tuOxr5j9/uzJSp1OKhiuU+nBnGmlpq2mPlxx31WskJi3jqV6oVOaCdPqJSsXKqA8w3cSasovOMmXKokf0oiPztVGMf760b+Ixlp2adVIQAAAcAHIwMBeDYthBhMK5IEtpcRmGkM/56E/UeUiStb6NI+IIHayKLeNOJ5nNMq0VS8VPD6BSJdljMzcZLI8UClw/NHVZFOrm6RTEiLu7iYQbAyahtDco1xBtob5m81J1SXhyCqgOF322t5BRO8i6WDIACwpS5HknNIQiSkPEua2dysYyexWBsmleRM2T621b372hA9EFp/4Tk/UyPPdqQmWyIgIWuHU6dnUSwVji5ptmdHce3XKTsaDC//t0xF+AjjDNZcY9NQHAnuz49heIILrVghU5kHfhCPOn1+ReiOoiMP0ftZsIXONIKmt6h7tR8QXMqqVCEAAAFBwpA0DebSfkFN42S3tp26gJC6mgPcxoUCEuRXNWg6hyPwxnrFG8dY0sta4aC7SYUzGZY3YlTQfQZ6xIKc3CTVq1Xl9khqs9hb5o9gPNWBp1lgoGq2YMJRqFRQsfpRbo3GCpFKyRcv7+9F71yyIQABiHQjwFvLAbx1HAXdcq9Xy5jvG1Yc4NIk0tT+QmOt1gx1ySKLBSlozPD6ahI4/YcJsYRcB6m5I9EEzVheECmDlZXRavsZKEieGhU4v2w9omjtDLdHCWp+881Zko9EQIxd/+S/MgiPUV99BWI8urmIIQ//t0xHQAjiT7Z8egvgHHnmz49g+IAAAsL89VB7nZEOJmL+fIfIYyNOAvOW/ESVqhTWhJJbeozcqZiBrOueMOG5XqX7oxmcqH+mYqZiOSimT45S0QGg9s8pnU7J0QyESY2SGnxKk9YmL4mPS++CLwoKNKKTI8bl6GIYSCZSRWWUQ2PL9mZLswgABgAQGxECYZgFYAFHsdjsQB8UnTZxGtuy/q/C6rwjv2csoImg1a1SdK3FiuTDKwKx0HCYyvlOp8fpJES6kLCa20RnOcQmusNggx7OhltL3MOLmCy0p5JK1xR0yjdw4ix29miBhY6d5DhkGXKtzulFQgAAAUF2M1DVwYIv0IRKfZoCpeOKRtCYGKDEYXLUkdVRT88FXQi7rK//t0xIgAjlT/ZcekXEHCHqy8x4sYnVV/nXcYsZcRrMxPhcgoCijLMFvKTEOMcT9dHYecXEa5ChPIvoIi4wVVndqt5dXS5DR1qDl7lLZaW7s9m/pG+m8fJljEABhMNxCLqZEKBeJYZjUHpKoePPiYPrJ0haa3KarQF02pYZRrcFH7g3iYZpJ1a80qFOaIOo8F81okMWQlLMvtjllnrhyfdyiQLJ6XPI1CP/cWNXMa2fSmJ3zIiYStoyOrjpuapyzEo/8oN96qus6DMTAAAAEaATIm6OHGrBczNYGFHbUTFRdd6vHizO4ECG31a6j2gvz0hDcK+Q1ocrdJRS5cTnfwELcTyAUUaukIhHqMBYcuVmG0PPo+dmYcjOgz/EvGAJpx//t0xJuAjYkPZcekvEHBIWv4x56oRfehP90fRYo2twOiN72JWjts8ZbLHncqz0hoO1d3BmIAAWLOY+6LfLnW+8bsxmGakUiV2N5Wo86ndXKfUteCejQwGfjMNvYMMhp6txarK4mRLHBLNyhsq6JqMp+rVpkL+klbSAvuGnnyjntGzLrK9q0pQqldVw5by8tv/4t69AWlvzqpsY15R6TvnTm/QlWbvJhCAAAAABgnm0dtikMrREhp9rpaa1ls74chntWNOLX+SZS247zfRMKmv6hmJDKE8JI1wGp0wR2C8AZDPRPkiUYO2M1MrIyuCNWV0icx33lVVn0bOVKb834DA/EHUL27v/e/zVVlVah5N4xxJC+VXwEfFCczVQpAAAHE//t0xLKAjrzlW+elfAHKJCr5h57gpbNQOo9C+nBa5EHFdvkcwiGeMrlHaerP3a0mi+gAWrF8Zcu8obLjxw1R6Mx6MdVpCtoYxn8ASJ6CucJ2MLq6YyTO9sXzuk0RxSSvXovsDiS0DUMJilUVrLfq39497uspyuYn6O7i3SqaWEAAAABDLIARmL72GHtwht0HVjLUmQPK6VwgAJVixSGurCyCAXAAgYeDLAnTfMHUtQlEAUL1Skg9qsDMIAh931HGiDQiczsM5cIUCEAqCM2SBLCyh62BEYRGjlskdUmkWu9EMPlbe9NCKv0yxlKbAgLc63Tl5W4Ywy0dt5p8ZyWy6pnlUvyC5CIQqNAYBG7ItyxZhgLmx0tjDhp2fve/jdTf//t0xMOAjpzPVew9FsG6Iip5h5bYoMVP4rOiKvJmqUz02Za1umiTxQ4vBmi+4IZUSCUfYwn0mQla05opiyY1fZAfZzZS8YaKATNXRaasKW1Z+pSmA11QEQCENVKxIcvZy0m38BD4KNxJjL2PNDA0Vrjp0k48W9iDXlMJe0eWlUbSx0LytwZ0BnNCs0FCUEaNBd6TxaUQK1eRX6VldLbeI0z8NPj+EXVEZ9GjAn3NdbrMKW1YXiRD/Lh9uzTEAAA+l5uiSTouIXhdZ9m2mk+SUGHgVrsEy8REJhIAkuxkqAKfCIS4QoDDS8vA9EIDg9l5ZQxoYwyEFFWoltC7YKCBgQGCAQVLOuOCBDIQYKrGGBl8jOoTXNzGiQaWHgTsgU2G//t0xNcBlNURP41lFwqJHqdtrC9RxDMjgcCYiHj0LMzBmkrHZUIMEJR6dErEs7GBDwuw3rUDAkyI427AmNoXR92E4pp2J2UwTH2zr9UQi6JpaDpEU6foBSgJFzpCQpVQQ87VQ7VzY1z29aBHHFP8pDWZTCAG2zZIsLJHgh6hsuUoo3AkBxQIHUbct6MC9IJ6QIATBoKDAeJB4EBIQDkAAoQAcJGIOAwBFp6DJowTAkAGCNIbCQdEQFKwsGCgczR0RGg4OF00kdolWgwmYRAYWkbE0NMDcCAsNKpA5Uw2LhEZzzWBB0Ov4LCiYqwoeEoSaJB4u+nOisg+1JlTzmCSixVB1erCRYwr3sikkocb32jcQqRSURTOpUHQkCWa7w4w//t0xLgB2EkTMo3plUs+JaXRzTKxAzXCR1HVorxcSDeh+qJIkaro3XTrtTYetzksZ3Vu/NH5kRgABhfk0FzVE2lK09xWvqDlUSKwRVKVIBgoMh0evwRgi/VVCgdbUGkQ0FtkPpIE0EvYQIwJBiJsAVMEAgIBoomFAK3jy4SNgZCDjKdJggiqYOYiwsaTCjgssAjYNLlsltGC7GtVM1LnGENh05xQQhYKQBE+G7iISX5L2mdAFzCAcX6gyXFQEjiiknSo8GIb0HoitzoJPYruzBrbMjQTzppaKy65dOqVnq1cXFjVkrll6dUbQPouYmXaUp19v9FuVlG+eKwH4uS56Iu868FK1wytrT2srIQ4mCEeGokgqpaZiFM+MABQIAly//t0xHSB2IkjLq3plVs0pOWhvSbpjBg8wERHBxP9CSHsqFAcDGJhbCTDYgmyRCCmPBgoM4SAVhTfBglLYAjRkqh3UpEJow60xZkzbAoCovGFZBBkxQgMFBQMEABGLPS6JkSAsRqFIEIBm0vUuAopvjNCgKDIACuJRAaQyu1bX/GAReloT7LnW/LaKNymgirqW6aGn8pJMySmu7jPJLKKChgpvbmAiSKJCsojaSRST1jI0REiaXXUZ89uaz14ChkAAACbu3UunaXXLnDlr6NYU4IAoaCUy4Snu1oHPzP2bKUYJ5lxzCDQgAFvnKhL6N0VimyRcA8i+zPlkqkkQKETrBQQYILDRYKBB4kvclDF7z9JDCLx4aW6MQUGACqIDDmJ//t0xDEB1/UtLQ3o1YJnHmaRp5uJFstBoc9RAmODodCeRCU7ku4ypw3ErDgouCgSZLjyuC6o8jYVEVbHHmm6v8rJPzjYYBoYs81upSyGs/RKAgW9PRzk5hJ5PLsL8th6RFpxel451Nclm6fVv3fNRaskQIVRy4o+9eD3vBKm4rAS9zFUlCWYwtrCiw0WUFg6ceRFadCATFmdmwDQ65bRnUAhsBaYJtM+bEuxiy5hwE0xCxS1arxMfXMREwtFgtwwIFaA6aH6KTUXAMG9cdkB+ruOV5znacpYQvBzAbHTMrjDDKS8cnjY0roljVLeC4NcB8npp2lj0Jjdqj94bczG1AsBJhKZnWCMT8/4erVEeVQAAAAAPNoxtQJKYxYk5Kcy//t0xAmBj40vP8ekfEISJGd5hiOJFl5O4+myymPQuT1sZoiQ2eL64AnfNSSQsEmGSfyQYrIXhrZg3E2YTO0m+pS6hEEXDIVAUqEj7RjUAvHnGFTR0fNpOJJyC5nmhHMhyR7ekvkPn2XP4Md7z3194MZli+U3IrsXbS/rRSkg5q8KYWSuWUi7V0uKyiIvLWeVlj1PLavV2eOXAEpgaGoZjTVZZFyzFerFZQOpnXohNjGVWV/tFT5fZiLq4Og5kEglkD1kvXuaq56iMM3E6YFmA8eKcIpTk4HC4WiEYN6OBGHillXcbLL7OTje18oD0fPPxzVwyjFdJdeK76nWKfm4k5XvIjt6wAAAAAXBE0qCCGmah0FhLi3HcGmvJprgPSAH//t0xA6AkATNO6fh9AoEHab1h49RN2VhgRmpVxqnfEnYJlo6lf88UlYqdlfjVMtQlxV6mQs7gdyJRj1ibhhiyjr0uQaUJTh3abVhZVbKzHa9OFNXwJwzw7xH9dxXWfjWNN2MUxnbWotdT3c1izUQtp3JX5YQnajLqv1AgABQai7qr/btRu65VeGoYhiDHy/sSTaWrGfjcbhen8tzS2tvU3SsFDjW8JqzLINiLk3nia+40Dxd3X0BTxGBMxbN1DRygXTiqhqgWXqvg3SjIpmAlqDNMdThNVCosV1S0Hw5t7pPLp/Ya0t/+lmx5GCoERS/LP/n+JCZXDHq1VLfkAAAAAHBO/Q1GKE20pKpUSEeOAwiJYsKUzj6cdpFX4foQ0qw//t0xBMAz6T1OafhFQnTnacRhIuJdLPWl84IACyqzeQDVl2r9rr6UEbtx9p6woBCs29JIk/8hfOZkrHcKzswfuMRKSTdE2aVtJnf0EuhVCvZ5UPC+RzHdy3zW/fd8wNRzEJCfm8B1ipJZ/tLrb6kgiruQQ+6cal8qpXFfzVR8pnkw6TFZZlYoa+LLmVSBPu1OsxqEKm2m28tYSa7YeqPuS90IoIQ1ZWRHGXyaXag1+ViahiG5dgKzXMF2INAOJj874KVOCRiHQq/3Pce0t4LqyGWz6qKBBIt03+Um+qBl/PXMtqJAAABBDBoIAwDUiCA0/o54EJjcgYD9jKhXK9NqQvBSGQCA23GY9AeiwJkWJhVywr0OPErRAi2oa1CRKsm//t0xB+Ajky/M4Y9j4nunuYw95Y4IbB5xGo6BzqMUEVPF2YN69UoCCYo1DboM+vxHcrzTNqudSk36rnerjvvJ+72SJ3w3ffDQOtQAACiWmzyJWEoUBdkYa6YLpQ1ExRnSaEqFqPRXGgXYl5qOAIu5/JdSncap1i+ZnzCrSEBnqE1UwQ5SIkOgJwTSBAORxGyrlLEMEPEdlF1dwGS63Hb2uGnYlNCm3gMkmLRbuWtY9qT1Z6hP2RuL51I41VHJWWYoUX3DRLMiGAAAYZ8iLrv6+sYuQS3aMXp17YlqGW6urGoejVSrEmkt5BKsEvmnBiasrswSs6T09+INNf12LDbU8qgFOIMW48Ifl9pUqimi2spjCFed8+LlGVrEAyBQSGv//t0xC4AjsztMYwkXEmynWYw9guJLTI8VWIn1Gxffc0k6qXgD7N994xV83nRfKUiW0sAAcNcvpzmWb7GrESm4S+1q1PxdKcsbQf72PO/ajpevt5XngurNOwN0E4IsyUNFXYVm1aBVEcBQoxXolkF3SotunMlruKFiOCNCiWYlcIfa0Xu3m4svRz+3bTdlOxkA237p4gx26htNtaYD10JAAABBjKJRgaQuVUJJ6hSZY0m5L+YB+kU/RE0ZyUoYLDoQpUNkY6UMy4o29TVqeZnN6cQpNOAfRMgGMFu7VY3kWcopILVmeEFVjgifQmXUcKQuBQWfOQZm6NF5u9N6u7p3HP3KD138HgLFfNEQ3Kxw1aht/NSGpNu7FYArwbPUnYn//t0xEIBjejNL4elfAHJnqWxh47gG23jOo5P09doUo9HWcblHYGKpoTJ1DEY0PUrCoUApj8W3iFPAIpEGP0y1sZOScsR/IJW1YNdzbYb9WODpS43k9XcmGNyv2Ks/8LHnOuxIHP7qfTPxTkoMYlHD2Gg+hE23AAAAYayruLMzs/qKzkojbc7Unh2WPumfK3Zk0psP8s2xKF8S+PVKhI5tHpeetdiErirkxB9ZTYlb0vaqkBYSawpdDsqawuirH28iMpB3zbIE0yAhE4ufahFFJMrD1Ei2+n2sqm5P3T7HOoMYc2GncwPSABMszkaakIVFko4Ka6TukbMRmClOJyMxLUe3DjPN0YaInWZxQvMNkkrw2I4/sDtbaXjNS1xnZYe//t0xFaAjmT1LYwkXEHOmeSg/DKYu9Q0ARbV9mItAka0mASiUAI/YDBBBSmwkHi06QtRtuVnxJZKaT5Rs9+JppS1emaP1bSNa43PhCofqhoQAAAIMYiMSofPnFK4vQy0SFS8Hlvv1Iph9WOOCuDllvqCtEfCrSNkARuYrrudNpKGrk5vBILLXH0pBIkTlzaxSNNyLmPI76VEb7Dd+Vy7OQOzbXO6NmL2KU9AkCUsXhTg56yZ55xk5LFKNL3iQqee5MiBwWQNczjEUTLCkivXNTQyvL9FTokBlK1WvUKQ03w0hAbE0fXlho0MQk0L6OrCYm0Dj/0idbss1dvFj68k6Uv5azRr7KI2pUpCBL5AXLmxCCqKtyCTF8Z4DcAY/q6p//t0xGiBjojNJSZhD8HQmOQg/LKYLb8oY/cXFUHzeXNQs2XLB6CrWubS/731hSIligycpzcS+wbkOW20low/bJZLDDvM9dCDG7Jr3IIeZ1BjI0FjTavpbkr1w01poz5vQ+1O5rntSEG0+3dbjGnTLqIwNhfEAoruuPaJmRUIWlkm4oaKiBLgaDc9hwkLeN55/efXW1b/Hp8K+txgToaqTDCeoBJspdiZZYsbNmJnkNusZqIEdKw5JxWlITE2UMT4sCFGAXHQi6GuBjppvjoeWNeNCiety6kepkHgBpXzuMKe9/l9M5U+9ZQF39QBCNyu3FaCAGAQ9bt0VVGWTxDfF106Q8jpKX6MTOZmxOPQxiHKk2+pDIAEKz++KRa2iuaI//t0xHmBzrDPHgZh7cHFGePg/DMQajyfUlKgEA1Il6zH+VJdwPCKQ5mVbAhYS0r2VkcViMYet+lD51wGuO9eVUWSDDobOJbUBjzVHwaoq7BWq1LSYWcfXDudLwvFUZwkgEBWuvEv9OdrZ+WGmH5tX/5o5qmcTp+lAKNpCufbhXtcJr6Qbp1JKCZJmpMPFGJG3dhqcMvXvBMTgV8FaKsGO1LqkVemlUrZDImdSy00+2CDCA9U5TdOgyi1IwRcEv8xMhN48JzaoR0l+JumGlhtsMZyUqjeLXlmfx/CriI4+T63K1urJohe4NuYheiXRvIk0mnRSEAdMomSRFildZ1nsghrCVbuw0mZMwz1lgjYPIYCnDSS5qdt2oeZsvpurBnD//t0xIuAzezNHqfhloHImeNUzD3oEQWZOcKoU2cth7kS9YI0gpnxRficrajCqC1MwIrc8LkP3AFJPcJQMMZo9G2DVd/NKpPkfwd03Yi2AGCidacpUcShc85lMPH1FQbVGkuy0mD5exqOF136zCHQcyRPdu4KGHZZlSu1BsCWmao2L9UQgmJ5IAHPMBRMzm08BvU7bCgqR5H9QYnKUWJ9553M7Esf6kVEVz53lKpoVXPME6ra12WkaT2t7YzSn+pHDBIlRIJJs0oABgAAByqkqSHY/blMFiZaZflWVcNJTRGUODskDHnbLu1mZMalIpuZxjlWXu3OS9k0PNvAkajS8m6F5mR39NEpY6yBzlWQUo62loKTqCpeqKlQ+DW846Ra//t0xKADzljRGAThj8HTmyLAnD3wXlKqFb0Jus9nla7mbQrZVzVPr6qROYx4BCEjycwdBEjieoulOljSwDPTUupAaOIzYsLNnTM7RaUXHKk54+4bFrz+McZG4qk3ApLCmYdJhDFiuVKXU47C+v3IOovLUoLwplSq2FFGGdC/F/OQi1xRcmqxQq2n+NW3b+f77miM31FTL3M/ptrzI6aVHLJBYgcNtUQ6C1mPRq5QRWULJeyhSgh101MWvkEA8U/gxDLXawxKo4xQCSjtL+9IOLKEpQTMuTLSDSoBnIWuQJFkVx92kwmVYyHKqIJ8MtLFEq3yqcFmzaV+P7R9bjb+86uoL//WJtR38kuoBkoOEJA9+JIkblqJXLBUBUZmcquD//t0xLGCjZDPGyThbcHEGaKEbD16jxyYTElSJc3FWFNFKkisDLxSXFyJLU7DtH+U4VR/Mw+XIBSIdFKBhLwOYDCbS1IqpG9PUgQqqUwjKPVBBJ3lIkqFJPag3GX3Tlq1M2zW0Ld80d63/8TWvSkTf+tlAAACo3Fy8cteWFSFHYo7XluGSJe6jJUq0cnhT1WpwgjcpEKiCTAiD/b4UiDfqw2i3Pa2PG0wKLDoyYkCQ6tWJMoS9qOtKW6SmEPHn/aCejGTcpS1a9zJHSakd5YKOfMr1rdbHSFKbY1RE2nru1uLACipe3NWNVtfhlD0NSL8ppnpG+SupQOSzRfaNjtsNCDyh3l3qqAXqoWxpJ7pU6pM9SomuMBaVG77CoPQYEpF//t0xMgDjfzbFANl7QnHG2JIbL1oBH7d5tknkUUGpTHm9iztyF86WdfiPL6bErZbQutSnASh8GzhwkV6TG7X4zZvzI6oUDPfBi5p+s4JyJev1p01ozCKFQAAyforb71b/5Vt0MZmKmoFlSqg9k9zJH/WIrmqglUlfLiTEYbmiqIO0L4W+8rayoJHY+mGxBlSc8bg9PpR1Bg5mV6vkhSzsgCcASFn4CV84smC4jyapIvPO0tVnsMixktq3xkw0LgMZDYODpcLT5QmfVRdHdDEH6nkDQYUVCigKxmwn2TAsIl21SZG+EzwIigIDOOxkQoiel8aDZa6HgKsiWxJBO1xfC20fxgMWqTMqui0xrriJ9FpVwo+KHWGNl8WYChYhsL4//t0xNyDjeTHFGfg2IIEpSGNhgvALJkjW1Vk5xo1746tOHH3Af0JkdJ9KIoi1GVCHqNVq6GY5+RS+oJCY6WH5bNS/WYWTHc6Yn7P94+JgKRAhWKPaX5TsQAAh2DyYyvtdcVSEMiAHohQU5A6oNJOlOPTEFLI8XRh+jC4kgYUnwrEKRDV8NPZfZErEnuigm4mOhcgazOLqLJoFg8C5whyy5cCNaYARCy6GZh2pCqUFInSRlmsEpSqgH6VyFxyBIWmIzqi6mLy31ixXsrYdctn2415D5t4GmjZg0q4z3vcISahhcW8K1yN0l+/nVoYMjDytlxbkOmM4rqmdSHGbxRyxommCEYVDar1yDOENOa7sugBTh7HkgWEPtA7FpVLWCAA//t0xOmDkLTdCEy8fgIUm2DEnL24oRJJJmcHUThRgqUNHkeJeVayqZzX2lAohmHQRS0Hw8Zp0PVq5tdNQIqTK/e7RtOnEwJ3UiitNyZ10aazX/8V6AAAynpKZ378Yllmes12Bw1CIJfeEDjCYsBposroSY0BDiC5uZ9tXZoEFZUafESWyKHN+WALNYFLzEdGxlQWYwfVeKlQiHOPVOpajDUxniZI5sJa856kXUYVD714Ns9Kz4FTYU4QfhMojaXshiV96F6wXGYy31PhXjNNSRy7JPEOQ0eqC0xVV2lRBbTB3mmL1p0XRMirjar/Vx/VJ3vx2gn5Uk4gSf1Vlt6WKs9LqIhMfND5dDSCKHiGKfLS2CugvJg71M3lLDmTPcrH//t0xOmDkUjNBEZl7dH3IiDFl4tQPxlxwENDF1mXZypZK7WfQLTzFV3orD0laDa401+3nVOzStUigcHxdgJy+1FGN97UC9eQjI6AFZxkYOWorejxJMh4xYAAABF3+2aeXaq00QrxeNyDcOWHwKDbTYnBaGzmPggSCWTGWQ5aZclUNLitDUfXU46q6eSX7frQTSa4hC0l/F0IA0NzJkQguSGfuLsYcwSFlQdE92TEc3sdDDgJ6GKsownqHyzE7VyhVK6VS4nUJlN1rRYC5tFCFVqb/tft/O1napdMwka6ovyh8uJaWrtwfRcvrLhCD1eQ3TchwjDYi2ELqQOYFI3AbkHNiz6NfgsZM5TdG+tPKmg/bMVAl1pMxx0skNke0FRX//t0xOsD0oD7AExlGMHmHiCBhhfAY9F3JNIG4KrIxrV0wJkzSadoFeafR9m0dBCtGpOCLQmVNJae78xDEu0zMvFI6O9ZsXq2erKBfbEP4joGvMdX8sxhRUh2L5XBAAAAAAIGZVCfhKpLQD8ELyEDw44BwDEhlCtJYkbEhV2yNpaIBPu6UMUL7F4bXEyaZHJJiEUzMWYKSXQ/d9/HVeZaxiFJcE0LLdWsyHGcoG1zWCSmlyFeFPhg89j5dFNx2BH0mLOV/HumQPC2IGadmZbitVWRwSZ///xN3OwrbbL+UWmKBKRxpXChkkgusShfeUyl2WktGWI7QCa8K/m6sQFUKANna/NPUUHtpeuAhLTxWYie1dtkOzhoB6Jp8dl7zl0k//t0xOmBkXDzAsy83EIOHqBA/Bo4C4BmFb5qGECkgLV1MmgLqL5JgQE7Ugl00Wj55a6lJqtcWErckl8JnMbjgrz6/5h63XxssbNb591LV9WBj2tqlVgAAFF+tC/0sP8mqQ1yCtFAPrvfmIOo77bx9+mvw4X6kqOru1GnJcUFyCILl+DeBYQ0Z+ICYVB9OqKKqaL8dxtqR0SEiwTfP23BprdkZys1mKMFjTW3iSHWmzRs9fh8N3C6EiZAKZwVV2MltKsUMNRUpKiGZpORs/CpnP/urVtqos9QMecC0Sm26Fb4hyGA3HuzLl6W4bqrema+7M27LFSOR6lKAyGHdehVxi/pAvAoC+DdV0RtIp5mdwCgRbD6tzhgZ4lbjLJV0r6Q//t0xOeBj90pB0Tgs4IRnuAAzDH49RSTIZ2j2hLd9siM6ueM0cKH2dDIQCBQ8aTEo1XjbpNEh5n2pTFW0ZtFq3Gu9uQ2yRCuUcB4Tf7d6tNw479RjUrpOTHphhf0qgCT8GWNlUYEwbKn1mmQVW/OwEz1lrTV0PxA1h06ztM+ZmAO1JstciWXWgQ8lcx1Otxkinfp0915FRNYk+5TNoQW7YAweHWzNBb9m25XKKZlz/Q9HFRrXQytRauAgS2ojGFjATGb1bBGeeNEtJxoZEtvq3W1jHV6R/lJpwv0/PikEed81YcYeIUydOhjTb5wnHaHa9O2SQu5/Hpi8WgtOtxB+IiAAjd1g1evDJUz2krUVtCCKsIXv026aoCURHMsFqp7//t0xOsBkMz3AsZhj8IzH5+A/KY4MbkEVWEQei7Pi9MreVYN7ppw3eRQaCsCpokYDZsX7TjCLD5UMDWr1qHVQRefo31xdyKiZREIJHmhHciDlXLn3+MBtKFHFWKcRH81r/HuPxhNQgAAAPtz9V68jUz521VQmKWjQ8ymBPC0JVEsFVyUCjBfqkscC7Ai1Klm47xclEzzEbBIAQV0dBaG4kQVyOJokwV6gZi7bzs306d0c91cHEzML4aizGcF0zVpQtt25H6l/ttSeL0Z9yYsTmxU4VV/0wAAY7vPvDiuRCy0zaJyt+Vw+1h5qZwVKHVgZplSnVRYESHIrMKW9BMQcFwYylbG1VGIvzbT0TLBBWMNeU+zRNZURnQ1pbr1l3Lk//t0xOaBz/T3ACTlb8JMJN+U/CJygYbR/KWjr9ZOrS4r7OBDN6yJaxObBKER8bgyO2bUlW5DMKJp2Mzhtrc4905HnzN5Toohj27UtUPJvNoDAAAAAj1zny+0mI6Hyu2q7ifAiT04SfUVLWTopj1Itqkjiv+O0IlLAK6WbDzJ4xIxkDhFQZatTemSfZmdhOSrGyNQFTJIUnOoyyVhIi6RDgBYC/uq6UNvW116HVdWmnH4EAkoHMsS11K0Btmo8t08xVuRA4WKpKALuodYwrFBAXZGmFwuGnOGxm+lLfG1hhAM2sE/+2rQsaUU1EILC2XxOn4cZNEWBZQOgpTRYhJRkPpayJADFb8HxGqsaAYfhkvk6KZo6YD2MdV1W0rnnHAp//t0xOKBjfzPBwS9k0ITHqAkbDH4NQqDnJApn6VlT6ikfvSGLQXStig9kEB1MVBkoXKf59eSrdFNS6luw9WjDvwJUJmQDt9miAGtGgZHrlmjL7/6+caO6yAAABH3WSuN79KTZQUN0pzMFUnUiZJBScSdimistZeIyF3F/F+HOW5JIYjUdjrOXwhot19hWJtyKoLYv6hLowCh6KFL5sGoA0sYrQa6r4wdA7+rCySPy2RxD5kqHb1R2KSl1r8dhqRWrm5mkxhBaQJ1CToMG3qrpHbTUPtYvLX1J2UY/79W0cTgYqX09mQUl3mu3KkKmWLPDm4KTyLc9EGXU5emWtxpbI9xOpOIqO+KrtBWW2GAHidbOSOnLX8SJe3gYAy0DPHT//t0xO2BkeUe/SfgtUoPoh+UzCI4RFFfjS8HkgKbo0c97PC0eWAtLkYJNS+xz9Exy5E4izWFgG2HAlU+U71OmRCe4qxMGkvqC5Rc0GPT+BaG5MdfuPohVKUVEBYo2/ygwxvxosFUAAGLN/VrDLuuW9X67Z45TUCdy14huvCm3ziUXxPZXmhbpPyIiqjaq1eH6jvSqemrctgps2ksmWBwTp+8sRPCPsrU0DjR7MINIqxKoiRHgioMj7bKQelWoCaJMhTxEqqait//itS1Fi11rGiExf/utpt0rnQkI6uVh4Kvz3N+DHogANE2Mtc3zWm/SQplNqcHYbbO3Poq4tRXcTUUvrtQ4xsGFER04227sdk0lhulrKG53UErdFNwLYp5//t0xOmB0TEM+Mfhc4I+I94Vl5eR9X6hqKjICcTqO2jjzkAWaqjF6gwrY0Mhv7yAOFAhHCCDMsU1Ry5T7PUFAST44X2gf2Vc+V98f/HVf9QSL3VGAGoQAAAAUFWdg2BKGgzlmFPyiXwViZe9rYywehmQtZorziQEMhGX4G5l1hQpFC+QzsYMqqpu2ePr9Ys5QELrXcRfzUZYYcGkGpIw/liBdoqCJ5VcQmDDjyYpFEGpbAJgv0wGSbh4oemlIwkKVnZwUI/S7Mhvl6net3teWCsvG3UuM4hiOqHXt5JWGPdwtgpNBBA6Epofef+mcbK/3bLJ0e6KswK5SR3lNJ89fT7vtgTjgGzECE5vHehqB7MXtUsSjprVSJh44AtACoDw//t0xOKBkAkg8Ew8XIHqJR3c/KJpuTfXt0U5KSqBF4girjMw409QE2ihopZCxFmtxXMQH2bat9JEys0XAhJbsAsIGA1W9CeiQywGpt2tOUtK+q2kSO4Hg8KfPojDRF9ecoBzztgLcnUAAAGitSV4xZnL9/dmvaaMq7lqVEoxMBKIej8zLqkNRakMWOqtlMuGUZ1OIy6l2hsZ4shanBrH4R6BUsSKAxS+i6qJKl1VYEiU8VfaXsB+mCtJy+SS0nnMOrVarhcrjnqyfLJBmzm1aSPbcFS356q26veRa3Tu6fPSP4wFAY+tKXQkdHlXr47wVkQvgLkFkoRMzGovni6krXzAUBmFVI6J1nvLCrjyd486tPOWV3P04TkuZWJQ4TDo//t0xOqBlC0k4u09PIHsHhzFliOIKFZOrG2OAmEveHCKF1VhtVE9CMJQvX9YbdMLC0Q3COwOfTNfIxwtYzL70e/HBj+5HUdkmsgezyijsspHbSRajpqCH6qIPOzRzkNyObr7KhYiZurg7I6OJwi13EeF9lsymG0oVzFXmxYYGb1AOS5jVatosE9bitrDrLQqen83dXz3tLCjhe0mMNl5IhKAaCS7JQ0J4EoDhqJM1msGpTzKsik1ApPFpiH37YnE3A6rKsdxaros1xl7bODav56vVn+qE5uQ6Qi+pWkbF0n7hZ7dOl2Njd6o8kYVoGTiZBgrw1SvWazhAi1nYdjYIpc4gKIeTaoaSflWb6140I7WI0yy2gynlhE8bk5VrPRj//t0xOGDj4kg5my8+onzJFxJl5eKSQ5WsMjoGaEq8X5pKb2yrBNA43fHFhkVDlZJEsPm0thxoEzBBVaYLGR/xVT/I7TL+vnk55OOnrc0yOHXy/44zx6N8kNrZ9jdZXnVgAAAWat5s/7Nw9ZtS2peKgSjNFXp2MkSs9RUHtrRwuH7Iitd1GdhzzOwPLQYnxIa06/M219p8tb+MSRwZ0HLF/Efh1DfDnWECCEBKpIMk44K7cbE2V12pMpORYZcMxZEOkjMLy9lHmX6hQJ4ljGws2jL1H3mD1082DYhXr6y71CQMxqtMyhXsPOZGIHgyL1oaJSCLa/YegsdLjx1g1SM5sXgJejQoaMHEhpH1FV2h3gZ5j4D7AbePCozERQBONgC//t0xOqBk0kE1g1ldUHoJZyo/C3xJCsM8MpZGNtMbESaQZckEls1yJk6HQLLNYfx2ocj6/n5di3ImwxVKuWV44spqV+3SObaryqR02dBO0Mo7bY6UEYKS5OhudkcFdHlxdoCrmF3f9uZeIUAAYqTVBI8Jqva+X19p3OfLpTSoFzkTmbss17/WcREuiWz8Xg4kKI25QJFtyZcGU5FO8VRSK8kxARwpQmkdcMRzjabyfq1unmlou4MtodU5n0ZuI5qI1VmtzI5kFGtWLT5oFghWFE88yhCnGH2Zw5D4uJD8GSudh2OwcMsEyT5yaJCBkeKZtEGwSGG2kuKylyjDubcUFlqh7kMiIAQ4Jypc5SerHG5ImvygYnlIy/TCxIV9HEY//t0xOWBkGDq3My8+opKHdqBrCKpHGnQgxg4yOTIu2WRaFAqeaG0aj5SlxMhjUZMYWWFUn+9kgH9aIq4rDAnjUUroPtn6ROR7povpq52pSZcXu3y3xFaY9CF5ePdCQAFipSTDtQmN9iNDnaoSUS443M1U9SZV+C6kfll59YZukg4k7C6pE0SPqdreltM0aGbI4JqT0OItrYpzgViOUJXK9iUSFjtH7oNhVYq/kQLbGeysUiYrLk4RWI5t/fPyO3eqpqmcaO3Jb1SDJce/9YpjXbvfxxKEKDHVmhwbvOI6TR4BnqWLDrksnakS52ujXnCYjL5S7UhfF2Y2KYiQhcwOChHLBTFdz61GkQ+7q/1NlRIDl0NjUxgYOOgLhEFV3tf//t0xOADjXjO3kw8dQJIH5nBl5uJtlRfWKzrU3tplRsNRPLwhKRDJkI8uwrlhLOYYGTrjxFVrd1l0CtxAQGg4GLohbzOo5Shpjru238awqJB2x1gEHKKARsTntKdxVRwaaGoDjEumhkSUWNx33oEnOS4FLEYc23d2XaEcbSbP5Givn0zlefkc8YuSqNZiO9RF1DgUQFQWk3i+wUngR4NchjUQlZSRIks3IJ4wrrDplbGFsqkHQBsIMsLAKOVXY5zqLd3aHRzNp5acOKN4SuNrMqbpgi9mf1CwxsUyshStls257kzU/E4OIBEa6Sllw4FQOLFKsqbLTwiGMxlhsbKV9Tgihd90B5IWrGpPuY3T+VIHQ6aKpRAC8nRwF7cUOTo//t0xOaDjvTm0kw82IovJRjFhg+LyBli8uf0d/ZVdbgP1YknitXTx3pJql4wyOqwYs9PfFr0NJFEoKLXFnWSRN6GHkUeI25k3MTLRenwu4iDaRXm34pVAJoFMiDSDOPmSEnY0FxnDGEs2nwxCCI2aLiIosSqIRkkfKJlNGUhQo8KAl1Z238o4hRwrsNxR3mVevxLWQ1XSnJfRPW0HlmtVFaTYoSLFiUVikM3rYCiklXQD93C6ujt01JZpWKspIne4vTjW3JDGTdJpLWEEwoFmV+az+8mQAQW/0qOQ6S8nKSZHRHdYdCiI9xeyDuHTtZY4rjApFVwHSOkFcokwDrNAZqRUMbehZmAuSkOKVEp4MpyjKNjMmreLqHTFPFkiLSj//t0xOoDkDTuxCw81QoiIpfFl5rhELb6nSt4ftNqCAPq2p6jehPrRZBO2ZGxOSiiLInHJbbFwSPqNWpsk7aQ51f/lLQkipv8IqvVQVoZul9B6zlWnajVy7ZUcWtK5mMqdJIuDCZThTZP1IZCSBaBRrqYEIxCwn/hmzbicsiMO3HoQ5MvnIEYScBzUEqaxmRUj9MxYjCXjpI8AYXKBomYaeISFgs8sKpBr2gniplqUpQ8qGAgJLlRBtrtsWassFfCboEcFA4a3pVBTEwMSZex+vLeSGhtn0CPWkSksBhm2gtaoVCYA1OEM6l8GOOXhjQBSEiwwFrQgFDDQKkbJyeUWwl4UBCAYcjb2AkRjr7oqtdfQAjIXQKAMKhLIohKz0BQ//t0xOoAD6j0vEfhMwn7Idck9huJvAi2sMiUWj0Fg+DktBKHqY+WoQjNl0RaQklSdPdq2A+tVVveTtOCuc1omgsLImI5vk1GtpyKv6OJY8zlabjWRRxMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//t0xPGAEAUEqswkfEJjpVCBlhtQVVVVVVVVVVVVVVVVVVVVVVVVVVVVVRJMQU1FMy4xMDCqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//t0xHqDwBQCAACAACAAADSAAAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq';

  /* ==========================================================================
   * favorites (one storage key per post, so tabs cannot overwrite each other)
   * ======================================================================== */
  const SEARCH_HISTORY_KEY = 'rb_search_history';

  // Tags arrive space-separated from the site, or comma-separated from older saves.
  // Snake case is kept as-is; URL escapes are decoded.
  function splitTags(str) {
    return String(str || '')
      .split(/[\s,]+/)
      .map((t) => { try { return decodeURIComponent(t); } catch (e) { return t; } })
      .filter(Boolean);
  }

  // Canonical tag names from either save format: comma separated (grid titles, where a
  // multi-word tag has spaces) or space separated (the favorites page, snake case).
  function tagList(str) {
    const s = String(str || '');
    return (s.includes(',') ? s.split(',') : s.split(/\s+/)).map((t) => t.trim().replace(/\s+/g, '_').toLowerCase()).filter(Boolean);
  }

  // Local-only favorites were replaced by the server-backed list in 1.10.1. Remove them once.
  const PURGE_FLAG = 'rb_local_favs_purged';
  function purgeLocalFavorites() {
    try {
      if (GM_getValue(PURGE_FLAG, false)) return;
      GM_listValues()
        .filter((k) => k.startsWith('fav:') || k === 'realbooru_favorited_posts')
        .forEach((k) => GM_deleteValue(k));
      GM_setValue(PURGE_FLAG, true);
    } catch (e) { /* storage unavailable: nothing to purge */ }
  }

  // Favorites live on Realbooru. This cache mirrors your account list for badges and * mode.
  const FAV_ADD_URL = (id) => 'https://realbooru.com/public/addfav.php?id=' + id;
  const FAV_DEL_URL = (id) => 'https://realbooru.com/index.php?page=favorites&s=delete&id=' + id;
  const FAV_REFERRER = (id) => 'https://realbooru.com/index.php?page=post&s=view&id=' + id;
  const favPending = new Set();
  let FAVS = { ids: new Set(), items: [] };

  function refreshFavCache() {
    const items = loadSiteFavs().items;
    FAVS = { ids: new Set(items.map((r) => String(r.id))), items };
    if (typeof syncPostFavBtn === 'function') syncPostFavBtn();
  }

  function saveFavCache(items) {
    const cur = loadSiteFavs();
    GM_setValue(SITE_FAV_KEY, jstr({ syncedAt: cur.syncedAt, uid: cur.uid, items }));
    refreshFavCache();
  }

  function isFav(id) {
    return !!id && FAVS.ids.has(String(id));
  }

  // When you favorite, kept for the Taste page (it only knows the time from now on).
  const FAVLOG_KEY = 'rb_fav_log';
  function favLog() {
    try {
      const a = jparse(GM_getValue(FAVLOG_KEY, '[]'));
      return Array.isArray(a) ? a.filter(Number.isFinite) : [];
    } catch (e) { return []; }
  }
  function logFav(id) {
    const t = Date.now();
    GM_setValue(FAVLOG_KEY, jstr([...favLog(), t].slice(-2000)));
    if (id) setFavAt(id, t);
  }

  // Adds or removes the favorite on the site. Resolves to the new state.
  async function toggleFavorite(item, opts) {
    const back = !!(opts && opts.back);
    if (!item || !item.id) {
      showToast('This post has no ID, so it cannot be favorited.', 'error');
      return false;
    }
    const id = String(item.id);
    if (favPending.has(id)) return isFav(id);
    const was = isFav(id);
    favPending.add(id);
    try {
      const res = await fetch(was ? FAV_DEL_URL(id) : FAV_ADD_URL(id), {
        headers: was
          ? {
            accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/jxl,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
            'accept-language': 'en-GB,en;q=0.9',
            priority: 'u=0, i',
            'upgrade-insecure-requests': '1',
          }
          : {
            accept: '*/*',
            'accept-language': 'en-GB,en;q=0.9',
            priority: 'u=1, i',
            'x-requested-with': 'XMLHttpRequest',
          },
        referrer: FAV_REFERRER(id),
        body: null,
        method: 'GET',
        mode: 'cors',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const items = loadSiteFavs().items.filter((r) => String(r.id) !== id);
      if (was) {
        saveFavCache(items);
        setFavAt(id, 0);
        sfx('unfav');
        showToast('Removed from favorites.', 'neutral', { undo: () => toggleFavorite(item, { back: true }) });
      } else {
        items.unshift({
          id,
          thumb: item.thumb || null,
          tags: item.tags || '',
          video: !!item.video,
          rating: item.rating || '',
        });
        saveFavCache(items);
        logFav(id);
        sfx('fav');
        if (settings.showInsults && !back) showInsult();
        else showToast(back ? 'Back in favorites.' : 'Added to favorites.', 'pink', { undo: () => toggleFavorite(item, { back: true }) });
      }
      document.dispatchEvent(new CustomEvent('rb-fav-fx', { detail: { id, on: !was } }));
      return !was;
    } catch (e) {
      showToast('Could not update the favorite on Realbooru: ' + e.message, 'error');
      return was;
    } finally {
      favPending.delete(id);
      refreshBadges();
    }
  }

  /* ==========================================================================
   * site favorites: your Realbooru favorites page, read into a local list.
   * Pages are fetched with pid steps of 50, like the site's own pagination.
   * ======================================================================== */
  const SITE_FAV_KEY = 'rb_site_favs';
  const SITE_SYNC_MAX_AGE = 24 * 60 * 60 * 1000;
  const SYNC = { running: false };

  function loadSiteFavs() {
    try {
      const d = jparse(GM_getValue(SITE_FAV_KEY, 'null'));
      return d && Array.isArray(d.items) ? d : { syncedAt: 0, items: [] };
    } catch (e) { return { syncedAt: 0, items: [] }; }
  }

  // Your user id appears in the favorites URL and in the pagination links,
  // which only carry it inside onclick="" attributes, so scan the page HTML.
  function getFavUserId() {
    const hay = location.search + ' ' + document.documentElement.innerHTML;
    const m = hay.match(/page=favorites(?:&amp;|&)s=view(?:&amp;|&)id=(\d+)/);
    return m ? m[1] : null;
  }

  function parseFavPage(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const ratings = {};
    for (const m of html.matchAll(/posts\[(\d+)\]\s*=\s*\{[^}]*?'rating':'([^']*)'/g)) {
      ratings[m[1]] = m[2];
    }
    const out = [];
    doc.querySelectorAll('span.thumb, .col.thumb').forEach((span) => {
      const a = span.querySelector('a[href*="page=post"]');
      const img = span.querySelector('img');
      const m = a && a.getAttribute('href').match(/[?&]id=(\d+)/);
      if (!m) return;
      const tags = img ? (img.getAttribute('title') || '') : '';
      out.push({
        id: m[1],
        thumb: img ? new URL(img.getAttribute('src'), location.origin).href : null,
        tags,
        video: /(^|[\s,])(webm|mp4|animated)([\s,]|$)/.test(tags),
        rating: ratings[m[1]] || '',
      });
    });
    return out;
  }

  function fetchFavPage(uid, pid) {
    const url = location.origin + '/index.php?page=favorites&s=view&id=' + uid + (pid ? '&pid=' + pid : '');
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url,
        timeout: 20000,
        onload: (r) => resolve(r.responseText),
        onerror: () => reject(new Error('network error')),
        ontimeout: () => reject(new Error('timed out')),
      });
    });
  }

  async function syncSiteFavorites() {
    if (SYNC.running) return;
    const uid = getFavUserId();
    if (!uid) {
      showToast('No favorites link found. Log in to Realbooru first.', 'error');
      return;
    }
    SYNC.running = true;
    const items = [];
    const seen = new Set();
    try {
      for (let page = 0; page < 100; page++) {
        const rows = parseFavPage(await fetchFavPage(uid, page * 50));
        let fresh = 0;
        rows.forEach((r) => {
          if (!seen.has(r.id)) {
            seen.add(r.id);
            items.push(r);
            fresh++;
          }
        });
        if (!fresh) break;
        showToast('Syncing site favorites: ' + items.length + ' so far…', 'neutral');
        await new Promise((res) => setTimeout(res, 400));
      }
      if (!items.length) {
        showToast('No favorites found. Kept the previous list.', 'error');
        return;
      }
      GM_setValue(SITE_FAV_KEY, jstr({ syncedAt: Date.now(), uid, items }));
      refreshFavCache();
      showToast('Synced ' + items.length + ' site favorites.', 'neutral');
    } catch (e) {
      showToast('Favorite sync failed: ' + e.message, 'error');
    } finally {
      SYNC.running = false;
      if (PAL.open) renderPalette(true);
    }
  }

  function clearSiteFavs() {
    GM_deleteValue(SITE_FAV_KEY);
    refreshFavCache();
    showToast('Site favorite list cleared. Your account is unchanged.', 'neutral');
  }

  function siteSyncedText() {
    const s = loadSiteFavs();
    if (!s.syncedAt) return 'Never synced';
    return s.items.length + ' posts · synced ' + new Date(s.syncedAt).toLocaleString();
  }

  function maybeAutoSync() {
    const s = loadSiteFavs();
    if (getFavUserId() && Date.now() - (s.syncedAt || 0) > SITE_SYNC_MAX_AGE) syncSiteFavorites();
  }

  // Full tags per favorite. The listing's thumbnail title is partial, so each post page is read once.
  const FT_KEY = 'rb_fav_tags';
  const TT_KEY = 'rb_tag_types';
  let FT = null;
  let TT = null;
  function favTagMap() {
    if (!FT) { try { FT = jparse(GM_getValue(FT_KEY, '{}')) || {}; } catch (e) { FT = {}; } }
    return FT;
  }
  function tagTypes() {
    if (!TT) { try { TT = jparse(GM_getValue(TT_KEY, '{}')) || {}; } catch (e) { TT = {}; } }
    return TT;
  }
  function favTagList(r) {
    const full = favTagMap()[r.id];
    return full && full.length ? full : tagList(r.tags);
  }
  const SCAN = { running: false, done: 0, total: 0, fns: new Set() };
  async function scanFavTags() {
    if (SCAN.running) return;
    const map = favTagMap();
    const types = tagTypes();
    const todo = FAVS.items.filter((r) => !(map[r.id] || []).length);
    if (!todo.length) return;
    Object.assign(SCAN, { running: true, done: 0, total: todo.length });
    const emit = () => SCAN.fns.forEach((f) => f());
    const save = () => {
      GM_setValue(FT_KEY, jstr(map));
      GM_setValue(TT_KEY, jstr(types));
    };
    let next = 0;
    let fails = 0;
    let streak = 0;
    const worker = async () => {
      while (next < todo.length && streak < 5) {
        const r = todo[next++];
        try {
          const res = await fetch(postPageUrl(r.id), { credentials: 'include' });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const d = parsePostDetails(await res.text());
          if (!d.tags.length) throw new Error('no tags');
          map[r.id] = d.tags.map((t) => canonTag(t.name));
          d.tags.forEach((t) => { types[canonTag(t.name)] = t.type; });
          streak = 0;
        } catch (e) { fails++; streak++; }
        SCAN.done++;
        if (SCAN.done % 10 === 0) save();
        emit();
        await new Promise((ok) => setTimeout(ok, 150));
      }
    };
    await Promise.all(mapN(settings.devScanThreads, worker));
    save();
    SCAN.running = false;
    emit();
    showToast(streak >= 5 ? 'Tag scan stopped: the site stopped answering.' : fails ? 'Scanned with ' + fails + ' failures.' : 'Scanned tags for ' + todo.length + ' favorites.', streak >= 5 || fails ? 'error' : 'neutral');
  }

  function favoriteRows(query) {
    const q = (query || '').toLowerCase();
    return FAVS.items
      .map((r) => ({ ...r, source: 'site' }))
      .filter((r) => !q || (r.id + ' ' + (r.tags || '')).toLowerCase().includes(q));
  }

  /* ==========================================================================
   * search history (palette only; Realbooru's API is offline)
   * ======================================================================== */
  function getSearchHistory() {
    try {
      const a = jparse(GM_getValue(SEARCH_HISTORY_KEY, '[]'));
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function pushSearchHistory(q) {
    const t = queryTokens(q).join(' ');
    if (!t) return;
    const next = [t, ...getSearchHistory().filter((x) => x !== t)].slice(0, settings.devHistoryMax);
    GM_setValue(SEARCH_HISTORY_KEY, jstr(next));
  }
  function clearSearchHistory() {
    GM_setValue(SEARCH_HISTORY_KEY, '[]');
  }

  /* ==========================================================================
   * messages (optional; toggled by "Insult toasts")
   * ======================================================================== */
  const starMessages = [
    "Fucking loser.", "Pathetic stroker.", "More brainrot...", "Hopeless addict.",
    "Feed your addiction.", "Keep gooning, beta.", "Good boy, porn slave!",
    "No wonder you're single...", "This made you a faggot...", "You'll never fuck her!",
    "This pussy isn't for you!", "Hot girls are for real men...", "She'd never want a fag!",
    "You'll die a gooner!", "Never fucking pussy this hot...", "This is all you'll ever get.",
    "Cucks don't get to fuck.", "Total fucking failure.", "Keep edging, virgin.",
    "Beta bitch forever.", "Addicted porn puppet.", "She left for real dick.",
    "Your hand is your girlfriend.", "Goon harder, loser.", "No pussy for cucks.",
    "Pathetic cum eater.", "Brain fried gooner.", "She's laughing at you.",
    "Doomed to jerk forever.", "Real men get laid.", "You're just pixel pussy.",
    "Hopeless little fag.", "Stroke your shame away.", "Ex wouldn't touch that.",
    "Die stroking, simp.", "Good little denial boy.", "This is your sex life.",
    "Ruined by hentai.", "Never gonna breed.", "Beta orbiter vibes.",
    "Keep feeding the urge.", "Worthless goon slave.", "She upgraded, you didn't.",
    "Porn is your only friend.", "Cum rag for pixels.", "Eternal virgin loser.",
    "Touch grass? Nah, touch dick.", "Your ex is getting railed.",
    "Accept your place, cuck.", "More tabs, more shame.", "You're not a man anymore."
  ];
  /* ---------- heartbeat: a lub-dub like PMVHaven's favorite cue (sine thumps, no recordings) ---------- */
  const BEAT_MS = 1400;            // one lub-dub cycle, as in the favorite cue
  let AUDIO = null;
  let beatTimer = null;
  let beatStop = null;

  function audioCtx() {
    try {
      if (!AUDIO) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        AUDIO = new C();
      }
      if (AUDIO.state === 'suspended') AUDIO.resume();
      return AUDIO;
    } catch (e) { return null; }
  }

  // One thump: a sine that drops from 120 Hz to 45 Hz, then fades in about 0.16 s.
  function heartThump(ctx, t, level) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.5 * level, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  // Lub (strong) then dub (softer), 0.39 s apart.
  function playHeartbeat() {
    if (!settings.heartbeatSound) return;
    const ctx = audioCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.02;
    heartThump(ctx, t0, 1);
    heartThump(ctx, t0 + 0.392, 0.7);
  }

  function stopHeartbeat() {
    clearInterval(beatTimer);
    clearTimeout(beatStop);
    beatTimer = null;
    beatStop = null;
  }

  // Beats repeat for as long as the toast is up, then stop.
  function startHeartbeat() {
    stopHeartbeat();
    playHeartbeat();
    beatTimer = setInterval(playHeartbeat, BEAT_MS);
    beatStop = setTimeout(stopHeartbeat, settings.devToastMs);
  }

  /* ---------- Dark Souls insults: a sword being drawn ---------- */
  let swordBuffer = null; // promise of the decoded sound
  let swordNode = null;
  let swordToken = 0;

  function stopSoulsSound() {
    swordToken++;
    if (!swordNode) return;
    swordNode.disconnect();
    swordNode = null;
  }

  async function playSoulsSound() {
    stopSoulsSound();
    if (!settings.heartbeatSound) return;
    const ctx = audioCtx();
    if (!ctx) return;
    const token = swordToken;
    try {
      if (!swordBuffer) swordBuffer = ctx.decodeAudioData(Uint8Array.from(atob(SWORD_MP3), (c) => c.charCodeAt(0)).buffer);
      const buffer = await swordBuffer;
      if (token !== swordToken) return; // stopped or replaced while decoding
      swordNode = ctx.createBufferSource();
      swordNode.buffer = buffer;
      swordNode.connect(ctx.destination);
      swordNode.start();
    } catch (e) { /* sound is optional */ }
  }

  // Every insult goes through here so the sound always comes with it.
  function showInsult() {
    if (settings.soulsInsults) {
      showSoulsBanner(randomMessage());
      playSoulsSound();
    } else {
      showToast(randomMessage(), 'pink');
      startHeartbeat();
    }
  }

  // Full-width banner in the style of Dark Souls' "BONFIRE LIT". Clicks pass through it.
  function showSoulsBanner(message) {
    document.querySelectorAll('.rb-souls').forEach((b) => b.remove());
    const text = message.replace(/([^.])\.$/, '$1'); // the game's banners have no full stop
    const banner = el('div', 'rb-souls rb-root');
    const line = el('span', 'rb-souls-text', text);
    line.dataset.t = text; // drawn again as the glow
    banner.style.setProperty('--n', String(text.length));
    banner.style.setProperty('--rb-souls-ms', settings.devToastMs + 'ms');
    banner.setAttribute('role', 'status');
    banner.appendChild(line);
    banner.setAttribute('popover', 'manual');
    document.body.appendChild(banner);
    // Top layer, like the toasts, so it also shows over the viewer.
    if (typeof banner.showPopover === 'function') {
      try { banner.showPopover(); } catch (e) { /* older browser: z-index fallback */ }
    }
    void banner.offsetWidth; // start the fade from the hidden state
    banner.classList.add('show');
    setTimeout(() => {
      banner.classList.remove('show');
      setTimeout(() => banner.remove(), 900);
    }, settings.devToastMs);
  }

  function randomMessage() {
    return starMessages[Math.floor(Math.random() * starMessages.length)];
  }

  /* ==========================================================================
   * URLs and thumbnail helpers
   * ======================================================================== */
  function postPageUrl(id) {
    return location.origin + '/index.php?page=post&s=view&id=' + encodeURIComponent(id);
  }

  // Spaces separate tags, like the site's search box. The URL joins them with '+'.
  function queryTokens(q) {
    return String(q || '').trim().split(/\s+/).filter(Boolean);
  }

  function tagSearchUrl(tags) {
    return '/index.php?page=post&s=list&tags=' + queryTokens(tags).map(encodeURIComponent).join('+');
  }

  function getPostIdFromAlt(img) {
    const m = (img.getAttribute('alt') || '').match(/Image:\s*(\d+)/i);
    return m ? m[1] : null;
  }

  // Video thumbnails: blue border on the site, or tags webm/mp4/video.
  function mediaTags(img) {
    return String(img && (img.dataset.rbTags ?? img.getAttribute('title') ?? '') || '').toLowerCase();
  }
  function isVideoThumb(img) {
    // The browser rewrites #0000ff to rgb(0, 0, 255) once script touches img.style.
    if (/#0000ff|rgb\(0,\s*0,\s*255\)/i.test((img && img.getAttribute('style')) || '')) return true;
    const t = mediaTags(img);
    return /(^|[\s,_])(webm|mp4|video)([\s,_]|$)/.test(t) && !/(^|[\s,_])gif([\s,_]|$)/.test(t);
  }
  function isGifThumb(img) {
    const t = mediaTags(img);
    return /(^|[\s,_])(gif|animated_gif)([\s,_]|$)/.test(t) ||
      (/(^|[\s,_])animated([\s,_]|$)/.test(t) && !/(^|[\s,_])(webm|mp4|video)([\s,_]|$)/.test(t));
  }

  // Reads one grid cell: col.thumb / span.thumb (favorites use a[id=pNNN]).
  function readThumb(container) {
    const a = container.querySelector('a[href*="page=post"], a[id^="p"]') || container.querySelector('a');
    const img = container.querySelector('img');
    const href = (a && a.getAttribute('href')) || '';
    const m1 = href.match(/[?&]id=(\d+)/);
    const m2 = (container.id || '').match(/^s(\d+)$/);
    const m3 = a && (a.id || '').match(/^p(\d+)$/);
    let id = null;
    if (m1) id = m1[1];
    else if (m2) id = m2[1];
    else if (m3) id = m3[1];
    else if (img) id = getPostIdFromAlt(img);
    const tags = img ? (img.dataset.rbTags ?? img.getAttribute('title') ?? '') : '';
    return {
      el: container,
      id,
      thumb: img ? img.getAttribute('src') : null,
      tags,
      video: !!img && isVideoThumb(img),
      gif: !!img && isGifThumb(img),
    };
  }

  /* ==========================================================================
   * full-size resolution: ask the post page for the real file URL.
   * Replaces the old thumbnail -> .jpeg/.mp4 guessing, which broke PNG, WebP and WebM.
   * ======================================================================== */
  const fullCache = new Map();

  function parsePostPage(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    let src = null;

    const main = doc.querySelector('#image');
    if (main && main.tagName === 'IMG') src = main.getAttribute('src');

    if (!src) {
      const v = doc.querySelector('video');
      if (v) {
        const s = v.querySelector('source');
        src = v.getAttribute('src') || (s && s.getAttribute('src')) || null;
      }
    }

    if (!src) {
      const orig = [...doc.querySelectorAll('a')].find((a) => a.textContent.trim() === 'Original');
      src = orig ? orig.getAttribute('href') : null;
    }

    if (!src) throw new Error('No full-size URL on post page');
    const url = new URL(src, location.origin).href;
    return { url, kind: /\.(mp4|webm)(\?|#|$)/i.test(url) ? 'video' : 'image' };
  }

  function resolveFull(id) {
    const key = String(id);
    if (!fullCache.has(key)) {
      const p = new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
          method: 'GET',
          url: postPageUrl(key),
          timeout: 15000,
          onload: (r) => {
            try { resolve(parsePostPage(r.responseText)); } catch (e) { reject(e); }
          },
          onerror: () => reject(new Error('network error')),
          ontimeout: () => reject(new Error('timed out')),
        });
      }).catch((err) => {
        fullCache.delete(key); // allow a retry later
        throw err;
      });
      fullCache.set(key, p);
    }
    return fullCache.get(key);
  }

  /* ==========================================================================
   * icons (Lucide style, inline SVG, currentColor)
   * ======================================================================== */
  function icon(name, size) {
    size = size || 18;
    const paths = {
      x: '<path d="M18 6 6 18"/> <path d="m6 6 12 12"/>',
      star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
      heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
      search: '<circle cx="11" cy="11" r="8"/> <path d="m21 21-4.3-4.3"/>',
      cmd: '<path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3"/>',
      tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/> <circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
      settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/> <circle cx="12" cy="12" r="3"/>',
      shuffle: '<path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/> <path d="m18 2 4 4-4 4"/> <path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/> <path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/> <path d="m18 14 4 4-4 4"/>',
      image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/> <circle cx="9" cy="9" r="2"/> <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
      chevron: '<path d="m9 18 6-6-6-6"/>',
      back: '<path d="m15 18-6-6 6-6"/>',
      trash: '<path d="M3 6h18"/> <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/> <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/> <line x1="10" x2="10" y1="11" y2="17"/> <line x1="14" x2="14" y1="11" y2="17"/>',
      check: '<path d="M20 6 9 17l-5-5"/>',
      play: '<polygon points="6 3 20 12 6 21 6 3"/>',
      info: '<circle cx="12" cy="12" r="10"/> <path d="M12 16v-4"/> <path d="M12 8h.01"/>',
      terminal: '<polyline points="4 17 10 11 4 5"/> <line x1="12" x2="20" y1="19" y2="19"/>',
      starOff: '<path d="M8.34 8.34 2 9.27l5 4.87L5.82 21 12 17.77 18.18 21l-.59-3.43"/> <path d="M18.42 12.76 22 9.27l-6.91-1L12 2l-1.78 3.6"/> <path d="m2 2 20 20"/>',
      pause: '<rect x="14" y="3" width="5" height="18" rx="1"/> <rect x="5" y="3" width="5" height="18" rx="1"/>',
      back15: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/> <path d="M3 3v5h5"/>',
      fwd15: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/> <path d="M21 3v5h-5"/>',
      maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3"/>',
      mute: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/> <line x1="22" x2="16" y1="9" y2="15"/> <line x1="16" x2="22" y1="9" y2="15"/>',
      volume: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/> <path d="M16 9a5 5 0 0 1 0 6"/> <path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
      menu: '<line x1="4" x2="20" y1="12" y2="12"/> <line x1="4" x2="20" y1="6" y2="6"/> <line x1="4" x2="20" y1="18" y2="18"/>',
      plus: '<path d="M5 12h14"/> <path d="M12 5v14"/>',
      minus: '<path d="M5 12h14"/>',
      user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/> <circle cx="12" cy="7" r="4"/>',
      pools: '<rect width="7" height="7" x="3" y="3" rx="1"/> <rect width="7" height="7" x="14" y="3" rx="1"/> <rect width="7" height="7" x="14" y="14" rx="1"/> <rect width="7" height="7" x="3" y="14" rx="1"/>',
      edit: '<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/> <path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"/>',
      copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
      upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
      file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
      panel: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/>',
      wand: '<path d="M15 4V2"/><path d="M15 16v-2"/><path d="M8 9h2"/><path d="M20 9h2"/><path d="M17.8 11.8 19 13"/><path d="M15 9h.01"/><path d="M17.8 6.2 19 5"/><path d="m3 21 9-9"/><path d="M12.2 6.2 11 5"/>',
      erase: '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
      constellation: '<circle cx="5" cy="17" r="2.5"/><circle cx="12" cy="6" r="2.5"/><circle cx="19" cy="15" r="2.5"/><path d="m6.4 14.9 4.2-6.8"/><path d="m13.6 7.9 3.8 5.2"/>',
      compass: '<circle cx="12" cy="12" r="10"/><path d="m16 8-2 6-6 2 2-6z"/>',
      pin: '<path d="M12 17v5"/><path d="M9 10.8a2 2 0 0 1-1.1 1.8l-1.8.9A2 2 0 0 0 5 15.2V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.8a2 2 0 0 0-1.1-1.7l-1.8-.9a2 2 0 0 1-1.1-1.8V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
      refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
      palette: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
      type: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
      keyboard: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="M6 8h.01"/><path d="M10 8h.01"/><path d="M14 8h.01"/><path d="M18 8h.01"/><path d="M8 12h.01"/><path d="M12 12h.01"/><path d="M16 12h.01"/><path d="M7 16h10"/>',
      bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
      gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
      droplet: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
      comment: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    };
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
  }

  function iconNode(name, size, cls) {
    const t = document.createElement('template');
    t.innerHTML = icon(name, size);
    const node = t.content.firstElementChild;
    if (cls) node.setAttribute('class', cls);
    return node;
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }


  /* ==========================================================================
   * styles (tokens follow the Design System; all owned classes use rb-)
   * ======================================================================== */
  // Wordmark faces: name for the menu, CSS stack, weight.
  const LOGO_FONTS = {
    helvetica: ['Helvetica Black', "'Helvetica Neue', Helvetica, Inter, Arial, sans-serif", 900],
    futura: ['Futura Heavy', "Futura, 'Century Gothic', Jost, sans-serif", 800],
  };
  // [label, css stack, weight] for any logo value, built-in or custom.
  function logoStyle(v) {
    const cn = customName(v);
    if (cn) return [cn, "'" + cn + "', system-ui, sans-serif", 800];
    return LOGO_FONTS[v] || LOGO_FONTS.helvetica;
  }

  /* ---------- motion helpers ---------- */
  const moOff = () => !!settings.reduceMotion || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const moScale = () => 100 / (Number(settings.motionSpeed) || 100);
  // Restarts a CSS animation by toggling its class.
  function retrig(n, cls, ms) {
    if (!n || moOff()) return;
    n.classList.remove(cls);
    void n.offsetWidth;
    n.classList.add(cls);
    setTimeout(() => n.classList.remove(cls), ms || 900);
  }
  function plusSky(chip) {
    if (!chip || moOff()) return;
    const p = el('span', 'rb-plus', '+1 in Sky');
    chip.appendChild(p);
    setTimeout(() => p.remove(), 1000);
  }
  function sparks(host, count) {
    if (!host || moOff()) return;
    const box = el('span', 'rb-sparks');
    for (let i = 0; i < count; i++) {
      const s = el('span', 'rb-spark');
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const d = 18 + Math.random() * 10;
      s.style.setProperty('--dx', Math.round(Math.cos(a) * d) + 'px');
      s.style.setProperty('--dy', Math.round(Math.sin(a) * d) + 'px');
      box.appendChild(s);
    }
    host.appendChild(box);
    setTimeout(() => box.remove(), 900);
  }
  function countUp(node, to, ms) {
    if (!node) return;
    node.textContent = String(to);
    if (moOff() || !(to > 0)) return;
    const t0 = performance.now();
    const dur = (ms || 700) * moScale();
    node.textContent = '0';
    const step = (t) => {
      if (!node.isConnected) { node.textContent = String(to); return; }
      const k = Math.min(1, (t - t0) / dur);
      node.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function rootCss() {
    const logo = logoStyle(settings.logoFont);
    const fontStack = fontStackFor(settings.fontFamily);
    return `
:root {
  /* User settings go to the shared tokens. The --rb-* names below are old names for them; the values live in 02-enhancer-ui.js. */
  --ds-accent: ${settings.accentColor};
  --rb-accent: var(--ds-accent);
  --rb-on-accent: var(--ds-on-accent);
  --ds-mo: ${100 / (Number(settings.motionSpeed) || 100)};
  --rb-mo: var(--ds-mo);
  --ds-font: ${fontStack};
  --rb-font: var(--ds-font);
  --rb-logo-font: ${logo[1]};
  --rb-logo-weight: ${logo[2]};
  --rb-bg-input: var(--ds-bg-input);
  --rb-bg-0: var(--ds-bg-0);
  --rb-bg-1: var(--ds-bg-1);
  --rb-bg-2: var(--ds-bg-2);
  --rb-bg-3: var(--ds-bg-3);
  --rb-line-1: var(--ds-line-1);
  --rb-line-2: var(--ds-line-2);
  --rb-line-3: var(--ds-line-3);
  --rb-line-glass: var(--ds-line-glass);
  --rb-line-glass-strong: var(--ds-line-glass-strong);
  --rb-text-0: var(--ds-text-0);
  --rb-text-1: var(--ds-text-1);
  --rb-text-2: var(--ds-text-2);
  --rb-text-3: var(--ds-text-3);
  --rb-text-4: var(--ds-text-4);
  --rb-text-5: var(--ds-text-5);
  --rb-pink: var(--ds-pink);
  --rb-pink-tint: var(--ds-pink-tint);
  --rb-gold: var(--ds-gold);
  /* Tag types. Mirrors the site's classes: a.model, a.tag-type-*. Edit here to retheme. */
  --rb-tag-model: var(--ds-cat-1);
  --rb-tag-artist: var(--ds-cat-2);
  --rb-tag-copyright: var(--ds-cat-3);
  --rb-tag-character: var(--ds-cat-4);
  --rb-tag-meta: var(--ds-cat-5);
  --rb-tag-general: var(--ds-cat-6);
  /* Detail card */
  --rb-card-w: var(--ds-card-w);
  --rb-card-gap: var(--ds-card-gap);
  --rb-card-r: var(--ds-r-card);
  --rb-r-pill: var(--ds-r-pill);
  --rb-r-panel: var(--ds-r-panel);
  --rb-r-lg: var(--ds-r-lg);
  --rb-r-sm: var(--ds-r-sm);
  --rb-shadow-panel: var(--ds-shadow-panel);
  --rb-shadow-tip: var(--ds-shadow-tip);
  --ds-blur: ${Number(settings.searchBgBlur) || 12}px;
  --rb-blur: var(--ds-blur);
  --rb-ease: var(--ds-ease);
  --rb-z-top: var(--ds-z-top);
  --rb-debug-blur: ${Math.max(0, Number(settings.debugBlurPx) || 0)}px;
}`;
  }

  const CSS_BASE = `
body, body *, .rb-root, .rb-root * {
  font-family: var(--rb-font) !important;
}
.searchButton, input.searchButton, button.searchButton {
  background: var(--rb-accent) !important;
  color: var(--rb-on-accent) !important;
  border: 1px solid color-mix(in srgb, var(--rb-accent) 70%, #000) !important;
  border-radius: var(--rb-r-sm) !important;
  font-weight: 600 !important;
}
.searchBox, input.searchBox, input[name="tags"] {
  background: var(--rb-bg-2) !important;
  color: var(--rb-text-1) !important;
  border: 1px solid var(--rb-line-2) !important;
  border-radius: var(--rb-r-sm) !important;
  outline: none !important;
}
.searchBox:focus, input[name="tags"]:focus { border-color: var(--rb-accent) !important; }
.navbar .nav-item.active > .nav-link {
  background: transparent !important;
  color: var(--rb-accent) !important;
  box-shadow: inset 0 -2px 0 var(--rb-accent);
  border-radius: 0 !important;
}
.navbar .nav-item:not(.active) .nav-link:hover { color: var(--rb-accent) !important; }
.flex_side_items { background: var(--rb-bg-0) !important; border-right: 1px solid var(--rb-line-1) !important; }
#tag-sidebar li { font-size: 12px !important; line-height: 1.45 !important; }
#tag-sidebar a:hover { color: var(--rb-accent) !important; }
.tag-type-metadata a { color: var(--rb-accent) !important; }
.tag-type-model a { color: var(--rb-pink) !important; }
.tag-type-copyright a { color: #a78bfa !important; }
.tag-type-general a { color: var(--rb-text-2) !important; }

/* ---------- Grid cells: badge, keyboard cursor, filter ---------- */
.rb-thumb { position: relative; border-radius: 6px; }
span.thumb.rb-thumb { display: inline-block; }
.rb-thumb a:hover img { outline: 2px solid var(--rb-accent); outline-offset: 2px; }
.rb-thumb.rb-cursor { outline: 2px solid var(--rb-accent); outline-offset: 3px; border-radius: 6px; }
.rb-thumb.rb-hidden, .rb-hidden { display: none !important; }
.rb-badge {
  position: absolute; top: 6px; right: 6px; z-index: 2;
  width: 22px; height: 22px; border-radius: 50%;
  background: rgba(0,0,0,.7); color: var(--rb-pink);
  display: none; align-items: center; justify-content: center; pointer-events: none;
}
.rb-badge svg { width: 13px; height: 13px; fill: currentColor; }
.rb-thumb.rb-fav .rb-badge { display: flex; }
html.rb-no-badges .rb-badge { display: none !important; }

/* ---------- Viewer (full-size) ---------- */
.rb-modal {
  position: fixed; inset: 0; z-index: var(--rb-z-top);
  display: flex; align-items: center; justify-content: center;
  background: rgba(0,0,0,.62);
  backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
  opacity: 0; visibility: hidden;
  transition: opacity .3s var(--rb-ease), visibility .3s;
}
.rb-modal.open { opacity: 1; visibility: visible; }
.rb-content-wrapper {
  position: relative; display: inline-block;
  transform: scale(.97); transition: transform .3s var(--rb-ease);
}
.rb-modal.open .rb-content-wrapper { transform: none; }
/* Only the Viewer dims and blurs while it is open; layers beneath it must not stack on top of it. */
html.rb-viewing #rb-pal-backdrop, html.rb-viewing .rb-shake-layer {
  background: transparent; backdrop-filter: none; -webkit-backdrop-filter: none;
}
.rb-modal.rb-handoff, .rb-modal.rb-handoff .rb-content-wrapper { transition: none !important; }
.rb-modal.rb-covered .rb-content-wrapper { visibility: hidden; }
.rb-expanded {
  display: block; max-width: 90vw; max-height: 90vh; object-fit: contain;
  border-radius: 16px; box-shadow: 0 0 0 1px rgba(255,255,255,.14), 0 32px 80px rgba(0,0,0,.65);
  transition: filter .3s, opacity .3s;
}
.rb-expanded.rb-loading { filter: blur(8px); opacity: .9; }
@keyframes rb-sharpen { from { filter: blur(10px); opacity: .55; } to { filter: none; opacity: 1; } }
.rb-sharpen { animation: rb-sharpen .35s var(--rb-ease) both; }
html.rb-reduce-motion .rb-sharpen { animation: none; }
.rb-btn-stack {
  position: absolute; top: 12px; right: 12px;
  display: flex; flex-direction: column; gap: 8px; z-index: 1;
}
.rb-icon-btn {
  width: 36px; height: 36px; padding: 0; border-radius: 50%;
  border: 1px solid var(--rb-line-glass-strong);
  background: rgba(16,16,19,.85);
  backdrop-filter: blur(var(--rb-blur)); -webkit-backdrop-filter: blur(var(--rb-blur));
  color: var(--rb-text-2);
  display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
  transition: color .15s, border-color .15s, background .15s, transform .15s;
  box-shadow: 0 8px 24px rgba(0,0,0,.45);
}
.rb-icon-btn:hover { color: var(--rb-text-0); border-color: var(--rb-accent); }
.rb-icon-btn:active { transform: scale(.94); }
.rb-icon-btn.favorited {
  color: var(--rb-pink);
  border-color: color-mix(in srgb, var(--rb-pink) 50%, transparent);
  background: color-mix(in srgb, var(--rb-pink) 12%, transparent);
}
.rb-icon-btn.favorited svg { fill: currentColor; }
.rb-counter {
  position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
  display: flex; align-items: center; gap: 14px;
  padding: 5px 16px 5px 5px; border-radius: var(--rb-r-pill); white-space: nowrap;
  background: rgba(14,14,17,.72); border: 1px solid var(--rb-line-glass);
  box-shadow: var(--rb-shadow-tip);
  color: var(--rb-text-3); font-size: 12px;
  backdrop-filter: blur(16px) saturate(140%); -webkit-backdrop-filter: blur(16px) saturate(140%);
}
.rb-counter-pos {
  font-variant-numeric: tabular-nums; font-weight: 700; font-size: 12px;
  color: var(--rb-on-accent); background: var(--rb-accent);
  padding: 4px 11px; border-radius: var(--rb-r-pill);
}
.rb-counter-hint { display: inline-flex; align-items: center; gap: 6px; }
.rb-counter-sep { width: 1px; height: 14px; background: var(--rb-line-glass-strong); }
@media (max-width: 640px) { .rb-counter-hint.rb-opt, .rb-counter-sep:has(+ .rb-opt) { display: none; } }

/* ---------- Toast ---------- */
.rb-toast {
  position: fixed; bottom: 24px; right: 24px; z-index: var(--rb-z-top);
  display: flex; align-items: center; gap: 8px;
  max-width: min(360px, calc(100vw - 48px));
  padding: 10px 14px; border-radius: var(--rb-r-lg);
  background: linear-gradient(var(--rb-pink-tint), var(--rb-pink-tint)), rgba(15,15,15,.8);
  border: 1px solid var(--rb-line-glass);
  backdrop-filter: blur(var(--rb-blur)); -webkit-backdrop-filter: blur(var(--rb-blur));
  color: var(--rb-pink); font-size: 13px; font-weight: 500; line-height: 1.35;
  pointer-events: none; opacity: 0; transform: translateY(16px);
  transition: opacity .35s var(--rb-ease), transform .35s var(--rb-ease);
  box-shadow: var(--rb-shadow-tip);
}
.rb-toast.show { opacity: 1; transform: none; }
.rb-toast[popover] { inset: auto; bottom: 24px; right: 24px; margin: 0; width: auto; height: auto; }
.rb-toast svg { flex: none; }
.rb-toast.rb-toast-neutral {
  background: rgba(15,15,15,.8); color: var(--rb-text-1);
}
.rb-toast.rb-toast-error {
  background: #7f1d1d; border-color: #ef4444; color: #fff;
}
.rb-toast.rb-toast-error svg { color: #fecaca; }

/* ---------- Dark Souls insults ("BONFIRE LIT") ---------- */
.rb-souls, .rb-souls[popover] {
  position: fixed; inset: 53% 0 auto; z-index: var(--rb-z-top);
  display: flex; align-items: center; justify-content: center;
  width: 100%; max-width: none; height: auto; margin: 0; border: 0; overflow: visible;
  box-sizing: border-box; min-height: 25vh; padding: 8vh 5vw;
  background: linear-gradient(transparent, rgba(0,0,0,.72) 25%, rgba(0,0,0,.72) 75%, transparent);
  pointer-events: none; opacity: 0; transform: translateY(-50%);
  transition: opacity .8s ease;
}
.rb-souls.show { opacity: 1; }
.rb-souls-text {
  position: relative; text-align: center; text-transform: uppercase; text-wrap: balance;
  font-family: 'EB Garamond', 'Adobe Garamond Pro', Garamond, 'Times New Roman', serif !important;
  font-size: clamp(34px, calc(124vw / var(--n)), 104px); font-weight: 400; line-height: 1; letter-spacing: .02em;
  color: #ffe45c; transform: scaleY(1.5); /* tall letters, as in the game */
}
/* Zoom blur: two larger, softer copies behind the text */
.rb-souls-text::before, .rb-souls-text::after {
  content: attr(data-t); position: absolute; inset: 0; z-index: -1;
  color: #fb853c; filter: blur(.03em); opacity: .5; transform: scale(1.05);
}
.rb-souls-text::after { filter: blur(.06em); opacity: .3; transform: scale(1.12); }

/* ---------- Debug blur: screenshot-safe mode (blurs every image and video) ---------- */
html.rb-debug-blur .col.thumb img,
html.rb-debug-blur span.thumb img,
html.rb-debug-blur .rb-expanded,
html.rb-debug-blur .rb-detail-thumb,
html.rb-debug-blur .ds-row-ico img,
html.rb-debug-blur .imageContainer img,
html.rb-debug-blur .imageContainer video,
html.rb-debug-blur video {
  filter: blur(var(--rb-debug-blur)) !important;
}

@media (prefers-reduced-motion: reduce) {
  .rb-modal, .rb-content-wrapper, .rb-icon-btn, .rb-toast, .rb-souls, .rb-expanded,
  #rb-pal-backdrop, #rb-pal { transition: none !important; }
}
html.rb-reduce-motion .rb-modal, html.rb-reduce-motion .rb-modal *,
html.rb-reduce-motion .rb-toast, html.rb-reduce-motion .rb-souls, html.rb-reduce-motion #rb-pal-backdrop,
html.rb-reduce-motion #rb-pal-backdrop *, html.rb-reduce-motion #rb-pal {
  transition: none !important; animation: none !important;
}
/* favorite tags: hover widens the chip and shows a star; favourites pulse without the star */
.rb-tag.rb-tag-link { position: relative; transition: padding-right .25s var(--rb-ease), box-shadow .3s var(--rb-ease), border-color .3s; }
.rb-tag.rb-tag-link:hover, .rb-tag.rb-tag-link.show { padding-right: 28px; transition-delay: .3s; }
.rb-tag.rb-tag-link.is-starred { animation: rb-chip-glow 2.6s ease-in-out infinite; }
.rb-tag-star {
  position: absolute; right: 8px; top: 50%; width: 12px; height: 12px; margin-top: -6px;
  display: flex; align-items: center; justify-content: center; color: var(--rb-text-2);
  opacity: 0; pointer-events: none; transition: opacity .2s, transform .2s, color .15s;
}
.rb-tag.rb-tag-link:hover .rb-tag-star, .rb-tag.rb-tag-link.show .rb-tag-star { opacity: .8; pointer-events: auto; transition-delay: .3s; }
.rb-tag-star:hover { opacity: 1; transform: scale(1.25); color: var(--rb-accent); }
.rb-tag.rb-tag-link.is-starred .rb-tag-star { color: var(--rb-accent); }
.rb-tag.rb-tag-link.is-starred .rb-tag-star svg { fill: currentColor; }
@keyframes rb-chip-glow {
  0%, 100% { box-shadow: 0 0 8px 0 color-mix(in srgb, var(--rb-accent) 40%, transparent); }
  50% { box-shadow: 0 0 18px 2px color-mix(in srgb, var(--rb-accent) 70%, transparent); }
}

/* video player: Viewer and post page */
.rb-vp { position: relative; display: block; line-height: 0; border-radius: 16px; background: #000; overflow: hidden; box-shadow: 0 0 0 1px rgba(255,255,255,.14), 0 32px 80px rgba(0,0,0,.65); }
.rb-vp video { cursor: pointer; background: #000; }
.rb-vp-bar {
  position: absolute; left: 0; right: 0; bottom: 0; z-index: 2; padding: 26px 12px 10px; line-height: 1.2;
  background: linear-gradient(to top, rgba(0,0,0,.88), rgba(0,0,0,.55) 55%, transparent);
  border-radius: 0 0 16px 16px; transition: opacity .25s;
}
.rb-vp.rb-vp-idle .rb-vp-bar { opacity: 0; pointer-events: none; }
.rb-vp.rb-vp-idle video { cursor: none; }
.rb-vp-track { position: relative; height: 16px; display: flex; align-items: center; cursor: pointer; touch-action: none; }
.rb-vp-rail { position: relative; width: 100%; height: 4px; border-radius: 999px; background: rgba(255,255,255,.2); transition: height .15s; }
.rb-vp-track:hover .rb-vp-rail, .rb-vp.rb-vp-scrub .rb-vp-rail { height: 6px; }
.rb-vp-buf, .rb-vp-played { position: absolute; top: 0; bottom: 0; left: 0; border-radius: 999px; }
.rb-vp-buf { background: rgba(255,255,255,.3); }
.rb-vp-played { background: var(--rb-accent); }
.rb-vp-thumb {
  position: absolute; top: 50%; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%;
  background: var(--rb-accent); box-shadow: 0 0 10px color-mix(in srgb, var(--rb-accent) 60%, transparent);
  transform: scale(0); transition: transform .15s;
}
.rb-vp-track:hover .rb-vp-thumb, .rb-vp.rb-vp-scrub .rb-vp-thumb { transform: scale(1); }
.rb-vp-row { display: flex; align-items: center; gap: 4px; margin-top: 2px; }
.rb-vp-btn {
  width: 32px; height: 32px; padding: 0; border: 0; border-radius: 10px; background: transparent; color: #fff; cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center; transition: background .15s;
}
.rb-vp-btn:hover { background: color-mix(in srgb, var(--rb-accent) 24%, transparent); }
.rb-vp-volbox { display: flex; align-items: center; }
.rb-vp-vol { width: 0; opacity: 0; overflow: hidden; display: flex; align-items: center; transition: width .2s var(--rb-ease), opacity .2s; }
.rb-vp-volbox:hover .rb-vp-vol, .rb-vp-vol:focus-within { width: 84px; opacity: 1; }
.rb-vp-vol input { width: 76px; accent-color: var(--rb-accent); }
.rb-vp-time { font: 500 12px/1 var(--rb-font); color: #fff; padding: 0 8px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.rb-vp-time span { color: rgba(255,255,255,.6); }
.rb-vp-grow { flex: 1; }
.rb-vp:fullscreen { display: flex; align-items: center; justify-content: center; width: 100vw; height: 100vh; border-radius: 0; }
.rb-vp:fullscreen video { max-width: 100vw; max-height: 100vh; width: 100%; height: 100%; border-radius: 0; box-shadow: none; }
.rb-vp:fullscreen .rb-vp-bar { border-radius: 0; }
.rb-vp-page { border-radius: 12px; box-shadow: 0 0 0 1px var(--ds-line-glass-strong); }
.rb-vp-page .rb-vp-bar { border-radius: 0; }
.rb-vp-page video { display: block; }
.rb-vp-page video:focus-visible { outline: 2px solid var(--ds-accent); outline-offset: -2px; }

/* taste page */
.rb-taste { display: flex; flex-direction: column; gap: 18px; }
.rb-taste-stats { display: flex; gap: 8px; }
.rb-taste-stat { flex: 1; padding: 12px 14px; border-radius: 14px; background: rgba(255,255,255,.04); border: 1px solid var(--rb-line-glass); }
.rb-taste-num { font: 700 22px/1.1 var(--rb-font); color: #fff; font-variant-numeric: tabular-nums; }
.rb-taste-lbl { margin-top: 4px; font-size: 11px; color: var(--rb-text-3); }
.rb-taste-sec { display: flex; flex-direction: column; gap: 6px; }
.rb-taste-h { margin-bottom: 2px; font: 600 11px/1 var(--rb-font); letter-spacing: .08em; text-transform: uppercase; color: var(--rb-text-3); }
.rb-taste-bar {
  position: relative; display: flex; align-items: center; justify-content: space-between; height: 30px; padding: 0 12px;
  border: 0; border-radius: 10px; overflow: hidden; cursor: pointer; background: rgba(255,255,255,.04);
  font: 500 12px/1 var(--rb-font); color: #fff; text-align: left;
}
.rb-taste-bar:hover { background: rgba(255,255,255,.08); }
.rb-taste-fill { position: absolute; top: 0; bottom: 0; left: 0; background: color-mix(in srgb, var(--rb-accent) 24%, transparent); }
.rb-taste-name, .rb-taste-n { position: relative; display: inline-flex; align-items: center; gap: 6px; }
.rb-taste-name svg { color: var(--rb-accent); }
.rb-taste-n { color: var(--rb-text-3); font-variant-numeric: tabular-nums; }
.rb-taste-split { height: 8px; border-radius: 999px; background: rgba(255,255,255,.12); overflow: hidden; }
.rb-taste-split span { display: block; height: 100%; background: var(--rb-accent); }
.rb-taste-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.rb-taste-chips span { padding: 5px 10px; border-radius: 999px; background: rgba(255,255,255,.06); font-size: 11px; color: var(--rb-text-2); }
.rb-taste-note { font-size: 12px; color: var(--rb-text-3); }
.rb-taste-hours { display: flex; align-items: flex-end; gap: 3px; height: 56px; }
.rb-taste-hr { flex: 1; border-radius: 3px; background: rgba(255,255,255,.18); }
.rb-taste-hr.on { background: var(--rb-accent); }
.rb-taste-axis { display: flex; justify-content: space-between; font-size: 10px; color: var(--rb-text-3); }

/* info & backup */
.rb-info-text { margin-top: 14px; max-width: 560px; white-space: pre-line; font: 400 13px/1.6 var(--rb-font); color: var(--rb-text-3); }
.rb-info-h { margin-top: 22px; }
.rb-store-row { display: flex; align-items: center; gap: 12px; padding: 6px 0; font-size: 13px; color: var(--rb-text-1); }
.rb-store-name { flex: 0 0 120px; }
.rb-store-bar { flex: 1; height: 6px; border-radius: 999px; background: rgba(255,255,255,.08); overflow: hidden; }
.rb-store-bar i { display: block; height: 100%; background: var(--rb-accent); border-radius: 999px; }
.rb-store-size { flex: 0 0 64px; text-align: right; color: var(--rb-text-3); }
.rb-store-row .rb-btn { height: 28px; padding: 0 12px; font-size: 12px; }
.rb-store-row .rb-btn:disabled { opacity: .4; cursor: default; }
.rb-store-note { margin-top: 8px; font-size: 12px; color: var(--rb-text-3); }
.rb-info-btns { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }

/* taste: scan + insights */
.rb-taste-scan { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 8px 8px 14px; border-radius: 14px; background: rgba(255,255,255,.04); font-size: 12px; color: var(--rb-text-2); }
.rb-scan-state { display: inline-flex; align-items: center; gap: 8px; height: 28px; padding: 0 12px; border-radius: 999px; color: #fff; background: color-mix(in srgb, var(--ds-accent) 28%, transparent); font: 600 12px/1 var(--ds-font); font-variant-numeric: tabular-nums; }
.rb-scan-state svg { flex: none; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.rb-scan-ring { transform: rotate(-90deg); }
.rb-scan-ring circle:first-child { opacity: .25; }
.rb-scan-ring circle + circle { stroke-dasharray: 1; stroke-dashoffset: 1; }
.rb-scan-state.done { background: rgba(74,222,128,.14); color: #4ade80; }
.rb-taste-ins { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 12px 14px; border-radius: 14px; background: rgba(255,255,255,.04); font-size: 13px; line-height: 1.45; color: #e8e8ee; }
.rb-taste-ins .rb-sky-go { flex-shrink: 0; }

.rb-taste-list { display: flex; flex-direction: column; gap: 8px; }
.rb-taste-list:empty { display: none; }
.rb-taste-ins .rb-ins-text { flex: 1; }
.rb-ins-undo { padding: 6px 8px 6px 14px; font-size: 12px; color: var(--ds-text-2); }
.rb-ins-verdict { background: rgba(255,255,255,.08); font-weight: 600; }
.rb-ins-x { flex-shrink: 0; display: grid; place-items: center; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 999px; background: transparent; color: var(--rb-text-3); cursor: pointer; transition: background .2s, color .2s; }
.rb-ins-x:hover { background: rgba(255,255,255,.1); color: #fff; }
.rb-taste-tools { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.rb-taste-tools + .rb-taste-list { margin-top: 8px; }
.rb-taste-sigil { display: flex; align-items: center; gap: 16px; }
.rb-taste-sigil .rb-taste-note { flex: 1; }

/* favorite constellation: focus on one star */
.rb-sky-focus {
  position: absolute; left: 0; right: 0; bottom: 0; z-index: 2; display: flex; align-items: flex-end; justify-content: space-between; gap: 16px;
  padding: 64px 24px 22px; background: linear-gradient(to top, rgba(2,3,10,.94) 42%, transparent);
  opacity: 0; transform: translateY(12px); pointer-events: none; transition: opacity .35s var(--rb-ease), transform .45s var(--rb-ease);
}
.rb-sky-focus.on { opacity: 1; transform: none; pointer-events: auto; }
.rb-sky-fname { font: 700 24px/1.15 var(--rb-font); color: #fff; }
.rb-sky-fsub { margin-top: 4px; font: 500 13px/1.3 var(--rb-font); color: var(--rb-text-2); }
.rb-sky-fline { margin-top: 10px; max-width: 480px; font: 400 13px/1.5 var(--rb-font); color: var(--rb-text-3); }
.rb-sky-fbtns { display: flex; gap: 8px; flex-shrink: 0; }
.rb-sky-fbtn, .rb-sky-back {
  width: 36px; height: 36px; padding: 0; border-radius: 50%; border: 1px solid var(--rb-line-glass-strong); background: rgba(16,16,19,.85);
  color: var(--rb-text-2); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: color .15s, background .15s;
}
.rb-sky-fbtn:hover, .rb-sky-back:hover { color: #fff; background: color-mix(in srgb, var(--rb-accent) 26%, rgba(16,16,19,.85)); }
.rb-sky-back { position: absolute; top: 14px; left: 14px; z-index: 2; opacity: 0; pointer-events: none; transition: opacity .3s, color .15s, background .15s; }
.rb-sky-back.on { opacity: 1; pointer-events: auto; }

/* Sky page: the list beside it, the suggestion bar, the summary */
#rb-pal.sky .ds-panel-body { grid-template-columns: 320px 1fr; }
.rb-sky-new { border-style: dashed; }
.rb-sky-chart canvas { display: block; width: 100%; height: 100%; object-fit: cover; }
.rb-sky-facts { display: grid; grid-template-columns: auto 1fr; gap: 6px 16px; margin: 16px 0; font-size: 13px; color: var(--ds-text-3); }
.rb-sky-facts b { color: var(--ds-text-1); font-weight: 600; }
.rb-sky-label { padding: 0 2px 0 12px; font: 600 12px/28px var(--rb-font); color: #fff; white-space: nowrap; }
.rb-sky-name + .rb-sky-mini { margin-left: -8px; }
.rb-sky-mini { flex: none; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 50%; background: none; color: var(--ds-text-3); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
.rb-sky-mini:hover, .rb-sky-mini:focus-visible { color: #fff; background: var(--ds-veil-3); outline: none; }
.rb-sky-ask {
  position: absolute; left: 50%; bottom: 18px; z-index: 2; transform: translateX(-50%); width: max-content; max-width: calc(100% - 36px); box-sizing: border-box;
  display: flex; align-items: center; gap: 10px 18px; padding: 10px 10px 10px 18px; border-radius: 20px;
  background: var(--ds-glass-menu); border: 1px solid var(--ds-line-glass-strong); box-shadow: 0 12px 34px rgba(0,0,0,.45); transition: opacity .25s;
}
.rb-sky-wrap.focused .rb-sky-ask { opacity: 0; visibility: hidden; }
.rb-sky-ask-text { flex: 1 1 auto; min-width: 0; display: grid; gap: 2px; font-size: 13px; line-height: 1.4; color: var(--ds-text-3); }
.rb-sky-ask-text b { font-size: 15px; font-weight: 650; color: #fff; }
/* The button is taller than the line; the margins keep the bar's height. */
.rb-sky-ask-line { display: flex; align-items: center; gap: 4px; }
.rb-sky-ask-line .rb-sky-mini { margin: -5px 0; color: var(--ds-text-1); }
html.rb-mobile .rb-sky-ask-line { justify-content: space-between; }
html.rb-mobile .rb-sky-ask-line .rb-sky-mini { margin: -8px -4px -8px 0; }
.rb-sky-ask-tags { color: var(--ds-text-1); }
.rb-sky-ask-text i { font-style: normal; }
.rb-sky-ask .rb-sky-input { width: 100%; height: 34px; font-size: 14px; }
.rb-sky-ask-btns { display: flex; gap: 6px; }
.rb-sky-pill {
  height: 34px; padding: 0 14px; border: 1px solid var(--ds-line-glass-strong); border-radius: 999px; background: var(--ds-veil-2); color: #fff;
  font: 600 13px/1 var(--rb-font); white-space: nowrap; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: background .15s;
}
.rb-sky-pill:hover, .rb-sky-pill:focus-visible { background: rgba(255,255,255,.18); outline: none; }
.rb-sky-pill.on { background: var(--ds-accent-sel); border-color: var(--ds-accent-line); }
.rb-sky-pill.on:hover { background: color-mix(in srgb, var(--ds-accent) 40%, transparent); }
.rb-sky-pill.ico { width: 34px; padding: 0; }
html.rb-mobile .rb-sky-ask { left: 10px; right: 10px; bottom: 10px; width: auto; max-width: none; transform: none; flex-wrap: wrap; }
.rb-sky-ask-x {
  position: absolute; top: -10px; right: -10px; width: 28px; height: 28px; padding: 0; border-radius: 50%; border: 1px solid var(--ds-line-glass-strong);
  background: var(--ds-bg-dialog); color: var(--ds-text-2); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: color .15s, background .15s;
}
.rb-sky-ask-x::after { content: ''; position: absolute; inset: -8px; } /* a bigger target than it looks */
.rb-sky-ask-x:hover, .rb-sky-ask-x:focus-visible { color: #fff; background: color-mix(in srgb, var(--ds-accent) 30%, var(--ds-bg-dialog)); outline: none; }
html.rb-mobile .rb-sky-ask-x { right: -4px; top: -14px; }
html.rb-mobile .rb-sky-ask-text { flex-basis: 100%; }
.rb-sky-wrap.antique .rb-sky-focus { background: linear-gradient(to top, rgba(24,13,5,.94) 42%, transparent); }
html.rb-mobile .rb-sky-ask-btns { width: 100%; }
html.rb-mobile .rb-sky-pill { height: 44px; flex: 1; padding: 0 8px; }
html.rb-mobile .rb-sky-pill.ico { flex: none; width: 44px; }
html.rb-mobile .rb-sky-ask .rb-sky-input { height: 44px; font-size: 16px; }
html.rb-mobile .rb-sky-mini { width: 44px; height: 44px; }

/* favorite constellation: fills the palette detail pane */
.ds-detail.rb-pal-detail-sky { padding: 0; overflow: hidden; position: relative; }
.rb-sky-wrap { position: absolute; inset: 0; background: #04050f; overflow: hidden; }
.rb-sky { position: absolute; inset: 0; width: 100%; height: 100%; display: block; cursor: grab; animation: rb-sky-in .7s var(--rb-ease) both; }
.rb-sky.rb-sky-still { animation: none; }
.rb-thumb.rb-star-hit { animation: rb-chip-glow 2.6s ease-in-out infinite; }
.rb-sky-go {
  height: 28px; padding: 0 12px; border: 0; border-radius: 999px; cursor: pointer; white-space: nowrap;
  font: 600 12px/1 var(--rb-font); color: #fff; background: color-mix(in srgb, var(--rb-accent) 28%, transparent); transition: background .15s;
}
.rb-sky-go:hover { background: color-mix(in srgb, var(--rb-accent) 48%, transparent); }
.rb-sky-muted { color: var(--rb-text-3); font-weight: 500; }
.rb-sky-input {
  height: 28px; width: 170px; padding: 0 12px; border: 0; outline: 0; border-radius: 999px;
  background: rgba(255,255,255,.08); font: 500 12px/1 var(--rb-font); color: #fff;
}
.rb-sky-input::placeholder { color: var(--rb-text-3); }
@keyframes rb-sky-in { from { opacity: 0; transform: scale(1.04); } to { opacity: 1; transform: none; } }
.rb-sky-hint {
  position: absolute; left: 0; right: 0; top: 50%; margin-top: 56px; text-align: center; pointer-events: none;
  font-size: 13px; color: rgba(220,228,255,.7); animation: rb-sky-hint 3.2s ease-in-out infinite;
}
@keyframes rb-sky-hint { 0%, 100% { opacity: .45; } 50% { opacity: .9; } }
.rb-sky-zoom {
  position: absolute; right: 14px; top: 14px; padding: 3px 9px; border-radius: 999px; pointer-events: none;
  font: 600 11px/1.4 var(--rb-font); color: rgba(220,228,255,.85);
  background: rgba(10,12,26,.6); border: 1px solid rgba(255,255,255,.1);
  opacity: 0; transform: translateY(4px); transition: opacity .25s, transform .25s var(--rb-ease);
}
.rb-sky-zoom.on { opacity: 1; transform: none; }
.rb-sky-tip {
  position: absolute; display: flex; align-items: center; gap: 2px; padding: 3px; z-index: 2;
  transform: translate(-50%, 10px) scale(.96); opacity: 0; pointer-events: none;
  transition: opacity .18s, transform .22s var(--rb-ease);
  border-radius: 999px; background: rgba(10,12,26,.84); border: 1px solid rgba(255,255,255,.14);
  backdrop-filter: blur(10px); box-shadow: 0 8px 24px rgba(0,0,0,.4);
}
.rb-sky-tip::before { content: ''; position: absolute; left: -16px; right: -16px; top: calc(-1 * var(--bridge, 20px)); height: var(--bridge, 20px); }
.rb-sky-tip.up::before { top: auto; bottom: calc(-1 * var(--bridge, 20px)); }
.rb-sky-tip.on { opacity: 1; pointer-events: auto; transform: translate(-50%, 18px) scale(1); }
.rb-sky-tip.up { transform: translate(-50%, calc(-100% - 10px)) scale(.96); }
.rb-sky-tip.up.on { transform: translate(-50%, calc(-100% - 18px)) scale(1); }
.rb-sky-name {
  height: 28px; padding: 0 12px; border: 0; border-radius: 999px; background: none; cursor: pointer;
  font: 600 12px/1 var(--rb-font); color: #fff; white-space: nowrap; transition: color .15s, background .15s;
}
.rb-sky-name:hover { color: var(--rb-accent); }
`;

  /* palette CSS: PMVHaven layout (1186 px wide, 430 | 1fr, 640 px body) */
  const CSS_PAL = `
/* Panel, rows, controls and previews are the ds-* parts of enhancer-ui. Only what is Realbooru's own is here. */
/* !important: on the live site the icon came out white, not in the accent. */
.rb-pal-mode, .rb-pal-mode svg { color: var(--ds-accent) !important; }
.rb-pal-mode { display: flex; flex: none; }
.rb-pal-back {
  width: 32px; height: 32px; margin-left: -8px; padding: 0; flex: none; border: 0; border-radius: 50%; background: transparent;
  color: var(--ds-text-2); display: none; align-items: center; justify-content: center; cursor: pointer;
}
.rb-pal-back:hover, .rb-pal-back:focus-visible { background: color-mix(in srgb, var(--ds-accent) 22%, transparent); color: #fff; outline: none; }
#rb-pal.inner .rb-pal-back { display: inline-flex; }
#rb-pal-input::placeholder { color: var(--ds-text-5); }
.rb-pal-prefixes { display: flex; gap: 8px; padding: 8px 14px; border-bottom: 1px solid var(--rb-line-1); }
.rb-pal-prefixes[hidden] { display: none; }
.rb-pal-prefixes button {
  display: inline-flex; align-items: center; gap: 6px;
  height: 28px; box-sizing: border-box; padding: 0 12px;
  background: var(--rb-bg-3); border: 1px solid var(--rb-line-3); color: var(--rb-text-1);
  border-radius: var(--rb-r-pill); font-size: 12px; font-weight: 500; white-space: nowrap; cursor: pointer;
  transition: border-color .18s, color .18s, background .18s;
}
.rb-pal-prefixes button b { color: var(--rb-accent); font-weight: 600; }
.rb-pal-prefixes button:hover { border-color: var(--rb-accent); color: #fff; }
.rb-pal-prefixes button.on {
  border-color: color-mix(in srgb, var(--rb-accent) 60%, transparent); color: #fff;
  background: color-mix(in srgb, var(--rb-accent) 22%, transparent);
}
.ds-row-ico img { width: 100%; height: 100%; object-fit: cover; }
.rb-pal-empty { padding: 16px 12px; font-size: 13px; color: #777; }
.rb-detail-thumb {
  width: 100%; aspect-ratio: 16 / 9; object-fit: contain; background: #111;
  border-radius: 10px; margin-bottom: 14px; display: block;
}
.rb-cf-note { font-size: 12px; color: var(--rb-text-4); line-height: 1.4; margin-bottom: 12px; }
.rb-cf-form { display: flex; flex-direction: column; gap: 10px; }
.rb-cf-form label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--rb-text-3); }
.rb-cf-in { width: 100%; box-sizing: border-box; height: 40px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--rb-line-glass-strong); background: var(--rb-bg-2); color: var(--rb-text-0); font: inherit; font-size: 16px; outline: none; }
.rb-cf-in:focus { border-color: var(--rb-accent); }
.rb-sync { width: 100%; }
.rb-sync-form { max-width: 420px; margin: 10px 0 0; }
.rb-store-note.rb-sync-bad { color: #fca5a5; }
.rb-cf-err { font-size: 12px; color: #ff6b8a; min-height: 16px; }
.rb-pal-detail-sub { font-size: 13px; color: var(--rb-text-3); margin-bottom: 18px; line-height: 1.4; }
.rb-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.rb-tag-link { text-decoration: none; cursor: pointer; transition: border-color .15s, color .15s; }
.rb-tag-link:hover { color: var(--rb-accent); border-color: var(--rb-accent); }
.rb-tag {
  font-size: 11.5px; color: var(--rb-text-1); background: var(--rb-bg-3);
  border: 1px solid var(--rb-line-3); border-radius: var(--rb-r-pill); padding: 2px 9px;
}
/* ---------- Tag types (one modifier per site tag class) ---------- */
.rb-tag { --tc: var(--rb-text-2); }
.rb-tag-model { --tc: var(--rb-tag-model); }
.rb-tag-artist { --tc: var(--rb-tag-artist); }
.rb-tag-copyright { --tc: var(--rb-tag-copyright); }
.rb-tag-character { --tc: var(--rb-tag-character); }
.rb-tag-meta { --tc: var(--rb-tag-meta); }
.rb-tag-general { --tc: var(--rb-tag-general); }
.rb-tag[class*="rb-tag-"]:not(.rb-tag-link) { color: var(--tc); }
button.rb-tag[class*="rb-tag-m"], button.rb-tag[class*="rb-tag-a"], button.rb-tag[class*="rb-tag-c"], button.rb-tag[class*="rb-tag-g"] {
  color: color-mix(in srgb, var(--tc) 55%, #fff);
  background: color-mix(in srgb, var(--tc) 16%, var(--rb-bg-3));
  border-color: color-mix(in srgb, var(--tc) 45%, transparent);
}
button.rb-tag-link[class*="rb-tag-"]:hover, button.rb-tag-link[class*="rb-tag-"]:focus-visible {
  color: #fff; background: color-mix(in srgb, var(--tc) 38%, var(--rb-bg-3));
  border-color: var(--tc); outline: none;
}

/* ---------- Detail card: slides in from the right, stage shifts and scales ---------- */
.rb-modal.open .rb-content-wrapper,
.rb-counter { transition: transform .45s var(--rb-ease), left .45s var(--rb-ease), opacity .3s; }
.rb-counter.rb-idle { opacity: 0; pointer-events: none; transform: translateX(-50%) translateY(14px); }
.rb-modal.open.rb-info-open .rb-content-wrapper {
  transform: translateX(var(--rb-info-dx, calc((var(--rb-card-w) + var(--rb-card-gap) * 2) / -2))) scale(var(--rb-info-s, .78));
}
/* The motion rules below set transform: none with a higher specificity; this one keeps the stage shrunk beside the card. */
html:not(.rb-none) .rb-modal.open.rb-info-open .rb-content-wrapper {
  transform: translateX(var(--rb-info-dx, calc((var(--rb-card-w) + var(--rb-card-gap) * 2) / -2))) scale(var(--rb-info-s, .78));
}
.rb-modal.rb-info-open .rb-counter {
  left: calc((100vw - var(--rb-card-w) - var(--rb-card-gap) * 2) / 2);
}
.rb-card {
  position: fixed; top: var(--rb-card-gap); right: var(--rb-card-gap); bottom: var(--rb-card-gap);
  width: var(--rb-card-w); z-index: 2;
  display: flex; flex-direction: column; overflow: hidden;
  border-radius: var(--rb-card-r);
  background: rgba(18,18,22,.78); border: 1px solid var(--rb-line-glass);
  box-shadow: var(--rb-shadow-tip), 0 24px 60px rgba(0,0,0,.5);
  backdrop-filter: blur(22px) saturate(140%); -webkit-backdrop-filter: blur(22px) saturate(140%);
  transform: translateX(calc(100% + var(--rb-card-gap) * 2)); opacity: 0; visibility: hidden;
  transition: transform .45s var(--rb-ease), opacity .3s var(--rb-ease), visibility 0s linear .45s;
}
.rb-info-open .rb-card {
  transform: none; opacity: 1; visibility: visible;
  transition: transform .45s var(--rb-ease), opacity .3s var(--rb-ease), visibility 0s;
}
.rb-card-head {
  position: relative; padding: 18px 56px 14px 20px;
  border-bottom: 1px solid var(--rb-line-glass);
}
.rb-card-title { overflow-wrap: anywhere; display: inline-block; font-size: 18px; font-weight: 700; color: var(--rb-text-0); letter-spacing: -.02em; text-decoration: none; }
a.rb-card-title:hover, a.rb-card-title:focus-visible { color: var(--rb-accent); outline: none; }
.rb-card-sub { margin-top: 4px; font-size: 12px; color: var(--rb-text-3); }
.rb-card-user { color: var(--rb-text-1); font-weight: 600; text-decoration: none; }
.rb-card-user:hover { color: var(--rb-accent); }
.rb-card-x.rb-icon-btn { position: absolute; top: 14px; right: 14px; width: 30px; height: 30px; box-shadow: none; }
.rb-card-body {
  flex: 1; overflow-y: auto; padding: 6px 20px 20px;
  scrollbar-width: thin; scrollbar-color: var(--rb-line-glass-strong) transparent;
}
.rb-card-group { margin-top: 16px; }
.rb-card-group-title {
  display: flex; align-items: center; justify-content: space-between;
  margin: 18px 0 8px; font-size: 11px; font-weight: 700; letter-spacing: .8px; text-transform: uppercase;
  color: var(--tc, var(--rb-accent));
}
.rb-card-group .rb-card-group-title { margin-top: 0; }
.rb-card-count {
  font-variant-numeric: tabular-nums; font-size: 11px; font-weight: 600; letter-spacing: 0;
  color: var(--rb-text-3); background: var(--rb-bg-3); border-radius: var(--rb-r-pill); padding: 1px 8px;
}
.rb-card .rb-tags { margin-top: 0; }
.rb-card-comments { margin-top: 22px; padding-top: 4px; border-top: 1px solid var(--rb-line-glass); }
.rb-card-empty { font-size: 12.5px; color: var(--rb-text-4); padding: 6px 0; }
.rb-comment {
  margin-top: 10px; padding: 10px 12px; border-radius: 14px;
  background: var(--rb-bg-3); border: 1px solid var(--rb-line-glass);
}
.rb-comment-top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.rb-comment-author { font-size: 12.5px; font-weight: 700; color: var(--rb-accent); }
.rb-comment-meta { font-size: 11px; color: var(--rb-text-4); white-space: nowrap; }
.rb-comment-text { margin-top: 6px; font-size: 13px; line-height: 1.5; color: var(--rb-text-1); white-space: pre-wrap; overflow-wrap: anywhere; }
body:has(.rb-info-open) .rb-toast { right: calc(var(--rb-card-w) + var(--rb-card-gap) * 2 + 8px); }
@media (max-width: 760px) {
  .rb-modal.open.rb-info-open .rb-content-wrapper,
  html:not(.rb-none) .rb-modal.open.rb-info-open .rb-content-wrapper { transform: scale(.7) translateY(-12vh); }
  .rb-modal.rb-info-open .rb-counter { left: 50%; }
}
.rb-btn {
  height: 34px; padding: 0 14px; border-radius: var(--rb-r-sm); border: 0;
  background: var(--rb-accent); color: var(--rb-on-accent); font-size: 13px; font-weight: 600; cursor: pointer;
}
.rb-btn-ghost { background: var(--rb-bg-2); color: #ccc; border: 1px solid var(--rb-line-3); }

/* ---------- Settings previews ---------- */
.ds-preview-tile > .rb-pv-heart { position: absolute; top: 8px; right: 8px; padding: 0; color: var(--ds-pink); }
.rb-pv-heart svg { fill: currentColor; }
.ds-preview-tile { position: relative; }
.rb-pv-toast { position: absolute; right: 16px; bottom: 16px; display: flex; align-items: center; gap: 8px; padding: 12px 14px; border-radius: var(--ds-r-lg); background: rgba(131,24,67,.9); color: #fff; font-size: 13px; }
.rb-pv-toast i { position: absolute; left: 14px; right: 14px; bottom: 4px; height: 2px; border-radius: 2px; background: currentColor; opacity: .35; transform-origin: left; animation: rb-barout linear forwards; }
.rb-pv-souls { position: absolute; inset: 38% 0 auto; padding: 14px 0; background: linear-gradient(90deg, transparent, rgba(0,0,0,.85) 25%, rgba(0,0,0,.85) 75%, transparent); color: #e8c069; font-family: 'EB Garamond', serif !important; font-size: 30px; letter-spacing: .12em; text-align: center; }
.rb-pv-veil { position: absolute; inset: 0; background: rgba(0,0,0,.5); }
.rb-pv-panel { position: absolute; inset: 22% 18%; border: 1px solid var(--ds-line-2); border-radius: var(--ds-r-panel); background: var(--ds-glass-panel); box-shadow: var(--ds-shadow-panel); }
.rb-pv-move .ds-preview-tile { animation: rb-rowin calc(450ms * var(--ds-mo)) var(--ds-ease) backwards; animation-delay: calc(var(--i) * 60ms * var(--ds-mo)); }
.rb-pv-mini { position: absolute; left: 50%; top: 50%; width: calc(34% * var(--k)); aspect-ratio: 4 / 5; max-height: none; border-radius: var(--ds-r-lg); transform: translate(-50%, -50%); box-shadow: var(--ds-shadow-panel); }
.rb-pv-small { position: absolute; left: 6%; bottom: 8%; width: 12%; aspect-ratio: 4 / 5; border-radius: var(--ds-r-sm); }
.rb-pv-speck { position: absolute; width: 2px; height: 2px; border-radius: 50%; background: #fff; }
.rb-pv-star { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); color: var(--ds-accent); }
.rb-pv-star svg { fill: currentColor; display: block; }
.rb-pv-orbit { position: absolute; left: 50%; top: 50%; border-radius: 50%; }
.rb-pv-orbit.dot { width: 6px; height: 6px; margin: -3px; background: var(--ds-accent); }
.rb-pv-orbit.photo { width: 30px; height: 30px; margin: -15px; }
.rb-pv-page { display: grid; grid-template: auto 1fr / auto 1fr; }
.rb-pv-page > .top { grid-column: 1 / -1; height: 34px; border-bottom: 1px solid var(--ds-line-1); background: var(--ds-bg-2); }
.rb-pv-page > .side { width: 110px; border-right: 1px solid var(--ds-line-1); background: var(--ds-bg-1); }
.rb-pv-page > .tiles { grid-column: 2; display: grid; grid-template-columns: repeat(4, 1fr); grid-auto-rows: 1fr; gap: 8px; padding: 12px; }
.rb-pv-page > .tiles i { border-radius: var(--ds-r-sm); }
`;
  /* ==========================================================================
   * site redesign. Everything sits under html.rb-site so the setting can switch it off.
   * Tag colors come from the site's own custom.css (tokens above).
   * ======================================================================== */
  const CSS_SITE = `
.rb-hdr { display: none; }
html.rb-site { --rb-tile-w: 190px; }
html.rb-site body {
  background: #0f0f0f !important; background-image: none !important;
  color: var(--rb-text-1); font-family: var(--rb-font); font-size: 14px;
}
html.rb-site #header, html.rb-site body > .container-fluid > nav, html.rb-site .submenu-nav { display: none !important; }

/* header */
html.rb-site .rb-hdr {
  position: sticky; top: 0; z-index: 2000; height: 60px; box-sizing: border-box;
  display: flex; align-items: center; gap: 12px; padding: 0 20px;
  background: rgba(15,15,15,.78); border-bottom: 1px solid var(--rb-line-glass);
  backdrop-filter: blur(var(--rb-blur-pill, 14px)); -webkit-backdrop-filter: blur(14px);
}
.rb-hspacer { flex: 1; }
.rb-hbtn {
  width: 36px; height: 36px; padding: 0; border-radius: 50%; box-sizing: border-box;
  border: 1px solid var(--rb-line-glass-strong); background: rgba(16,16,19,.8); color: var(--rb-text-2);
  display: inline-flex; align-items: center; justify-content: center; cursor: pointer; text-decoration: none;
  transition: border-color .15s, color .15s;
}
.rb-hbtn:hover, .rb-hbtn:focus-visible { border-color: var(--rb-accent); color: #fff; outline: none; }
.rb-hburger { width: 40px; height: 40px; }
.rb-logo { display: flex; align-items: center; text-decoration: none; }
.rb-logo svg { display: block; }
.rb-logo text { font-family: var(--rb-logo-font) !important; font-weight: var(--rb-logo-weight) !important; }
.rb-hkbd {
  display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 8px 0 12px; box-sizing: border-box;
  border-radius: var(--rb-r-pill); border: 1px solid var(--rb-line-glass); background: rgba(16,16,19,.8);
  color: var(--rb-text-3); cursor: pointer;
}
.rb-hkbd:hover { border-color: var(--rb-accent); }
@media (max-width: 720px) { .rb-hkbd { display: none; } }
.rb-menu {
  position: absolute; top: 68px; left: 20px; width: 380px; max-width: calc(100vw - 40px); box-sizing: border-box;
  padding: 12px; display: none; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px;
  border-radius: 16px; background: rgba(18,18,22,.96); border: 1px solid var(--rb-line-glass);
  box-shadow: 0 32px 80px rgba(0,0,0,.65); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
}
.rb-hdr.open .rb-menu { display: grid; }
.rb-menu-head {
  grid-column: 1 / -1; height: 26px; display: flex; align-items: center; padding: 0 12px;
  font-size: 11px; font-weight: 600; color: var(--rb-text-4); text-transform: uppercase; letter-spacing: .7px;
}
.rb-menu-link {
  height: 36px; box-sizing: border-box; display: flex; align-items: center; padding: 0 12px; border-radius: 10px;
  font-size: 13px; font-weight: 500; color: var(--rb-text-1) !important; text-decoration: none;
}
.rb-menu-link:hover { background: rgba(255,255,255,.07); }
.rb-menu-link.on { background: color-mix(in srgb, var(--rb-accent) 22%, transparent); color: #fff !important; font-weight: 600; }
.rb-menu-muted { grid-column: 1 / -1; color: var(--rb-text-4) !important; }

/* search */
html.rb-site form[action*="page=search"] {
  position: sticky; top: 8px; z-index: 20; display: flex; align-items: center; gap: 14px; height: 64px; box-sizing: border-box;
  max-width: 920px; margin: 24px auto 16px; padding: 0 10px 0 56px; border-radius: 999px;
  background: rgba(24,24,28,.78) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22' viewBox='0 0 24 24' fill='none' stroke='%23a1a1aa' stroke-width='2' stroke-linecap='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='M20 20l-3.5-3.5'/%3E%3C/svg%3E") no-repeat 22px center;
  backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
  border: 1px solid var(--rb-line-glass-strong); box-shadow: 0 12px 40px rgba(0,0,0,.5);
}
html.rb-site form[action*="page=search"]:focus-within { border-color: var(--rb-accent); }
html.rb-site .searchBox {
  flex: 1; min-width: 0; width: auto; height: 100%; box-sizing: border-box; padding: 0; border: 0 !important; border-radius: 0 !important;
  background: transparent !important; color: #fff; font: 500 18px var(--rb-font); outline: 0; box-shadow: none;
}
html.rb-site .searchButton, html.rb-site input.searchButton {
  width: auto !important; height: 44px !important; margin: 0 !important; padding: 0 26px !important;
  border-radius: 999px !important; border: 0 !important; box-shadow: 0 0 24px color-mix(in srgb, var(--rb-accent) 35%, transparent);
  background: var(--rb-accent) !important; color: var(--rb-on-accent) !important; font: 600 14px var(--rb-font) !important; cursor: pointer;
  transition: filter .15s, transform .15s var(--rb-ease);
}
html.rb-site .searchButton:hover { filter: brightness(1.1); }
html.rb-site .searchButton:active { transform: scale(.97); }
/* tag suggestion dropdown (jQuery UI autocomplete) */
html.rb-site ul.ui-autocomplete {
  z-index: 9999 !important; margin-top: 8px !important; padding: 6px !important; list-style: none; box-sizing: border-box;
  background: rgba(24,24,28,.96) !important; backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
  border: 1px solid var(--rb-line-glass-strong) !important; border-radius: 20px !important; box-shadow: 0 18px 50px rgba(0,0,0,.6) !important;
  max-height: 340px; overflow-y: auto; font: 500 15px var(--rb-font);
}
html.rb-site ul.ui-autocomplete li { margin: 0 !important; padding: 0 !important; border: 0 !important; background: none !important; }
html.rb-site ul.ui-autocomplete li > a, html.rb-site ul.ui-autocomplete li > div, html.rb-site ul.ui-autocomplete .ui-menu-item-wrapper {
  display: block; padding: 10px 16px !important; margin: 0 !important; border: 0 !important; border-radius: 12px !important;
  background: transparent !important; color: var(--rb-text-1) !important; font-weight: 500 !important; cursor: pointer;
}
html.rb-site ul.ui-autocomplete li > a:hover, html.rb-site ul.ui-autocomplete .ui-state-active, html.rb-site ul.ui-autocomplete .ui-state-focus,
html.rb-site ul.ui-autocomplete .ui-state-hover, html.rb-site ul.ui-autocomplete li.ui-state-focus > a {
  background: color-mix(in srgb, var(--rb-accent) 22%, transparent) !important; color: #fff !important; border: 0 !important; margin: 0 !important;
}

/* layout + masonry */
html.rb-site .content { padding: 0 20px; }
html.rb-site .flex_container { max-width: 1840px; margin: 0 auto; gap: 20px; align-items: flex-start; }
html.rb-site .flex_content_main > div[style*="height: 150px"] { height: auto !important; margin: 0 !important; }
html.rb-site .items { display: grid !important; grid-template-columns: repeat(auto-fill, minmax(var(--rb-tile-w), 1fr)); gap: 6px; padding: 0 !important; text-align: left !important; }
html.rb-site .col.thumb { display: block; max-width: none; width: auto; margin: 0; aspect-ratio: 4 / 5; font-size: inherit; }
html.rb-site .col.thumb { position: relative; }
html.rb-site .col.thumb a { position: absolute; inset: 0; display: block; }
html.rb-site .col.thumb img {
  position: absolute; inset: 0; display: block; width: 100%; height: 100%; max-width: 100%; max-height: none; margin: 0;
  border: 0 !important; border-radius: 12px; vertical-align: bottom; object-fit: cover;
}
html.rb-site .rb-thumb { border-radius: 12px; overflow: hidden; box-shadow: inset 0 0 0 1px rgba(255,255,255,.06); }
html.rb-site .rb-thumb a:hover img { outline: 0; }
html.rb-site .rb-thumb::before {
  content: ''; position: absolute; inset: 0; z-index: 1; pointer-events: none; opacity: 0;
  background: linear-gradient(to top, rgba(0,0,0,.6), transparent 42%); transition: opacity .3s var(--rb-ease);
}
html.rb-site .rb-thumb:hover::before { opacity: 1; }
.rb-vid, .rb-vmute, .rb-gif {
  position: absolute; top: 8px; z-index: 2; height: 24px; border-radius: 999px; pointer-events: none; box-sizing: border-box;
  background: rgba(16,16,19,.72); border: 1px solid var(--rb-line-glass-strong); color: #fff;
  display: flex; align-items: center; justify-content: center;
}
.rb-vid, .rb-vmute { width: 24px; border-radius: 50%; }
.rb-vid { left: 8px; }
.rb-vmute { left: 38px; color: var(--rb-text-2); cursor: pointer; padding: 0; opacity: 0; transition: opacity .3s var(--rb-ease); }
.rb-vmute:hover { color: #fff; border-color: var(--rb-accent); }
.rb-thumb:hover .rb-vmute { opacity: 1; pointer-events: auto; }
.rb-gif {
  left: 8px; padding: 0 8px; font: 700 10px/1 var(--rb-font); letter-spacing: .04em;
  color: #fff; background: rgba(16,16,19,.78); border-color: color-mix(in srgb, var(--rb-accent) 50%, transparent);
}
.rb-hover {
  position: absolute; inset: 0; z-index: 0; width: 100%; height: 100%; object-fit: cover;
  border-radius: 12px; opacity: 0; transition: opacity .3s var(--rb-ease); pointer-events: none;
}
.rb-hover.on { opacity: 1; }

/* shake-to-preview mini modal */
.rb-shake-layer {
  position: fixed; inset: 0; z-index: 99980; pointer-events: none;
  background: rgba(6,6,8,.45); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
  opacity: 0; transition: opacity .28s var(--rb-ease);
}
.rb-shake-layer.on { opacity: 1; }
/* Launching: end on the Viewer's exact look, so swapping one for the other is invisible. */
.rb-shake-layer.is-launch {
  background: rgba(0,0,0,.62); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
  transition: opacity .28s var(--rb-ease), background .28s, backdrop-filter .28s, -webkit-backdrop-filter .28s;
}
.rb-shake-hq { opacity: 0; transition: opacity .25s ease; z-index: 1; }
.rb-shake-hq.on { opacity: 1; }
html.rb-debug-blur .rb-shake-mini img, html.rb-debug-blur .rb-shake-mini video { filter: blur(var(--rb-debug-blur)) !important; }
.rb-shake-mini {
  position: fixed; z-index: 99981; pointer-events: auto; overflow: hidden;
  border-radius: 14px; background: #0a0a0c;
  border: 1px solid var(--rb-line-glass-strong);
  box-shadow: 0 18px 50px rgba(0,0,0,.55), 0 0 0 1px rgba(255,255,255,.04);
  transform-origin: center center;
  will-change: left, top, width, height, transform, opacity;
  transition:
    left .28s var(--rb-ease),
    top .28s var(--rb-ease),
    width .28s var(--rb-ease),
    height .28s var(--rb-ease),
    border-radius .28s var(--rb-ease),
    transform .18s var(--rb-ease),
    opacity .2s ease;
}
html.rb-reduce-motion .rb-shake-mini { transition: none; }
.rb-shake-mini.is-open { border-radius: 16px; }
.rb-shake-mini.is-closing { pointer-events: none; }
.rb-shake-mini.is-launch {
  z-index: var(--rb-z-top); border-radius: 16px; border: 0; background: transparent; pointer-events: none;
  box-shadow: 0 0 0 1px rgba(255,255,255,.14), 0 32px 80px rgba(0,0,0,.65);
}
.rb-shake-mini.is-launch { transform: none !important; } /* the button is still held: no :active squeeze */
.rb-shake-mini.is-launch .rb-shake-close { opacity: 0; }
.rb-shake-mini.is-open:active { transform: scale(.985); }
.rb-shake-mini img, .rb-shake-mini video {
  position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; background: #0a0a0c;
  display: block;
}
.rb-shake-mini .rb-shake-ph {
  position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
  filter: blur(8px); transform: scale(1.06); opacity: .85;
}
.rb-shake-mini .rb-shake-close {
  position: absolute; top: 8px; right: 8px; z-index: 3;
  width: 28px; height: 28px; border-radius: 50%; border: 1px solid var(--rb-line-glass-strong);
  background: rgba(16,16,19,.8); color: var(--rb-text-2); cursor: pointer;
  display: flex; align-items: center; justify-content: center; padding: 0;
  opacity: 0; transition: opacity .2s, border-color .15s, color .15s;
}
.rb-shake-mini:hover .rb-shake-close, .rb-shake-mini:focus-within .rb-shake-close { opacity: 1; }
.rb-shake-mini .rb-shake-close:hover { border-color: #fff; color: #fff; }
.rb-thumb.rb-shake-src { opacity: 0; pointer-events: none; }

/* tag sidebar */
html.rb-site .flex_side_items {
  flex: 0 0 232px; min-width: 232px; max-width: 232px; box-sizing: border-box; padding: 8px; margin: 10px 0 0;
  position: sticky; top: 76px; max-height: calc(100vh - 92px); overflow-y: auto;
  border-radius: 16px; background: rgba(18,18,22,.78); border: 1px solid var(--rb-line-glass);
}
html.rb-site ul#tag-sidebar { max-width: none; font-size: 13px; }
html.rb-site ul#tag-sidebar li { --tc: var(--rb-tag-general); background: transparent !important; margin: 0; padding: 0; border-radius: 8px; }
html.rb-site ul#tag-sidebar li:hover { background: rgba(255,255,255,.05) !important; }
html.rb-site ul#tag-sidebar li.tag-type-model { --tc: var(--rb-tag-model); }
html.rb-site ul#tag-sidebar li.tag-type-artist { --tc: var(--rb-tag-artist); }
html.rb-site ul#tag-sidebar li.tag-type-copyright { --tc: var(--rb-tag-copyright); }
html.rb-site ul#tag-sidebar li.tag-type-character { --tc: var(--rb-tag-character); }
html.rb-site ul#tag-sidebar li.tag-type-metadata { --tc: var(--rb-tag-meta); }
.rb-trow { display: flex; align-items: center; gap: 8px; height: 30px; padding: 0 6px 0 10px; }
.rb-dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--tc); }
html.rb-site ul#tag-sidebar .rb-tname {
  flex: 1; min-width: 0; color: var(--rb-text-1) !important; background: transparent !important;
  font-weight: 500; text-decoration: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.rb-tcount { flex: none; font-size: 11px; color: var(--rb-text-4); font-variant-numeric: tabular-nums; }
.rb-tpm {
  flex: none; width: 20px; height: 20px; padding: 0; border-radius: 50%; opacity: 0; transition: opacity .15s;
  border: 1px solid var(--rb-line-3); background: var(--rb-bg-1); color: var(--rb-text-2);
  display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
}
.rb-trow:hover .rb-tpm, .rb-tpm:focus-visible { opacity: 1; }
.rb-tpm:hover { color: #fff; border-color: var(--rb-accent); }

/* H and S: hide the header and the tag sidebar; hover the screen edge to bring them back.
   Content gets a push animation (same easing/feel as the O details card) so the grid slides into the freed space. */
.rb-edge { position: fixed; z-index: 1900; display: none; }
.rb-edge-top { top: 0; left: 0; right: 0; height: 8px; }
.rb-edge-left { top: 0; left: 0; bottom: 0; width: 8px; }
html.rb-hide-header .rb-edge-top, html.rb-hide-side .rb-edge-left { display: block; }
html.rb-hide-header .rb-hdr { position: fixed; top: 0; left: 0; right: 0; transform: translateY(-100%); transition: transform .3s var(--rb-ease); }
html.rb-hide-header .rb-hdr:hover, html.rb-hide-header:has(.rb-edge-top:hover) .rb-hdr, html.rb-hide-header .rb-hdr.open { transform: none; }
html.rb-hide-header .flex_side_items { top: 16px; max-height: calc(100vh - 32px); }
html.rb-hide-side .flex_side_items {
  position: fixed; left: 0; top: 16px; bottom: 16px; width: 232px; max-height: none; z-index: 1800;
  transform: translateX(calc(-100% - 8px)); transition: transform .3s var(--rb-ease);
}
html.rb-hide-side .flex_side_items:hover, html.rb-hide-side:has(.rb-edge-left:hover) .flex_side_items { transform: none; }

/* Push the main grid the same way the viewer stage moves for the O card */
html.rb-site .flex_content_main {
  transition: transform .45s var(--rb-ease), margin .45s var(--rb-ease);
}
html.rb-hide-side .flex_content_main {
  transform: translateX(-12px);
}
html.rb-hide-header .flex_content_main {
  /* slight upward settle when header is gone */
  margin-top: -8px;
}
html.rb-hide-side.rb-hide-header .flex_content_main {
  transform: translateX(-12px);
  margin-top: -8px;
}

/* post card: actions and forms */
.rb-card-actions { display: flex; flex-wrap: wrap; gap: 8px; padding: 14px 0 2px; }
.rb-cact {
  display: inline-flex; align-items: center; gap: 8px; height: 34px; padding: 0 14px; box-sizing: border-box;
  border-radius: var(--rb-r-sm); border: 1px solid var(--rb-line-3); background: var(--rb-bg-2);
  color: var(--rb-text-2) !important; font: 600 13px/1 var(--rb-font); text-decoration: none; margin: 0 !important;
  transition: border-color .15s, color .15s;
}
.rb-cact { cursor: pointer; }
.rb-cact:hover { border-color: var(--rb-accent); color: #fff !important; }
.rb-card-actions .rb-cact {
  width: 36px; height: 36px; padding: 0; border-radius: 50%; justify-content: center;
  background: rgba(16,16,19,.85); border: 1px solid var(--rb-line-glass-strong); box-shadow: 0 8px 24px rgba(0,0,0,.45);
}
.rb-card-actions .rb-cact:hover { border-color: var(--rb-accent); }
.rb-card-actions .rb-cact-label { display: none; }
.rb-card-actions .rb-cact svg { width: 16px; height: 16px; }
.rb-cact-fav { color: var(--rb-pink) !important; border-color: color-mix(in srgb, var(--rb-pink) 50%, transparent) !important; }
.rb-cact-fav.on { background: color-mix(in srgb, var(--rb-pink) 12%, transparent) !important; }
.rb-cact-fav.on svg { fill: currentColor; }
html.rb-site #notice, html.rb-site #long-notice { display: none !important; }
.rb-cact img { height: 15px !important; width: 15px; margin: 0 !important; vertical-align: middle; }
.rb-card-forms form {
  margin-top: 12px; padding: 14px; border-radius: 14px; background: var(--rb-bg-3); border: 1px solid var(--rb-line-glass);
}
.rb-card-forms h3 { margin: 0 0 10px; font-size: 13px; font-weight: 700; color: var(--rb-text-0); }
.rb-card-forms table, .rb-card-forms tbody, .rb-card-forms tr, .rb-card-forms td { display: block; width: 100%; }
.rb-card-forms td { font-size: 12px; color: var(--rb-text-3); padding: 0 0 10px; }
.rb-card-forms input[type="text"], .rb-card-forms textarea {
  box-sizing: border-box; max-width: 100%; border-radius: 12px; background: var(--rb-bg-input) !important;
  border: 1px solid var(--rb-line-glass-strong) !important; color: var(--rb-text-0) !important; padding: 8px 12px !important; font-size: 13px; outline: none;
}
.rb-card-forms input:focus, .rb-card-forms textarea:focus { border-color: var(--rb-accent) !important; }
.rb-card-forms input[type="submit"] {
  height: 34px; padding: 0 14px !important; border: 0 !important; border-radius: var(--rb-r-sm);
  background: var(--rb-accent) !important; color: var(--rb-on-accent) !important; font-size: 13px; font-weight: 600; cursor: pointer;
}
.rb-card-forms .g-recaptcha { margin: 6px 0; }

/* paginator */
html.rb-site div#paginator a, html.rb-site div.pagination a {
  display: inline-flex; align-items: center; justify-content: center; min-width: 36px; height: 36px; box-sizing: border-box;
  padding: 0 10px; margin: 0 3px; border-radius: var(--rb-r-pill); border: 1px solid var(--rb-line-3);
  background: var(--rb-bg-2); color: var(--rb-text-2) !important; font-size: 13px; font-weight: 600; text-decoration: none;
}
html.rb-site div#paginator a:hover, html.rb-site div.pagination a:hover { background: var(--rb-bg-2); border-color: var(--rb-accent); color: #fff !important; }
html.rb-site div#paginator b, html.rb-site div.pagination b {
  display: inline-flex; align-items: center; justify-content: center; min-width: 36px; height: 36px; box-sizing: border-box;
  padding: 0 10px; margin: 0 3px; border-radius: var(--rb-r-pill); font-size: 13px; color: var(--rb-accent);
  background: color-mix(in srgb, var(--rb-accent) 14%, transparent); border: 1px solid color-mix(in srgb, var(--rb-accent) 60%, transparent);
}
html.rb-hide-paginator div#paginator,
html.rb-hide-paginator div.pagination { display: none !important; }

/* post page */
html.rb-site .imageContainer { border-radius: 20px; background: #0a0a0a !important; border: 1px solid var(--rb-line-glass); }
html.rb-site .imageContainer img#image { border-radius: 12px; }
html.rb-site .imageContainer a {
  background: var(--rb-bg-2) !important; border: 1px solid var(--rb-line-3); border-radius: var(--rb-r-sm);
  padding: 6px 12px; margin: 4px; color: var(--rb-text-2) !important; text-decoration: none;
}
html.rb-site .imageContainer a:hover { border-color: var(--rb-accent); color: #fff !important; }
html.rb-site #tagLink a.model, html.rb-site #tagLink a[class^="tag-type-"] { display: none; }
html.rb-has-card.rb-site #tagLink { display: none; }
html.rb-has-card.rb-site .userComment, html.rb-has-card.rb-site .col-md-7 h5, html.rb-has-card.rb-site .col-md-7 > .userComment + br { display: none; }
html.rb-has-card.rb-site div#paginator:not(:has(a)) { display: none; }
html.rb-site .row > [class*="col-md-5"] { flex: 0 0 400px; max-width: 400px; }
html.rb-site .row > [class*="col-md-7"] { flex: 1 1 0; max-width: none; }
html.rb-site .rb-card-page {
  position: sticky; top: 76px; right: auto; bottom: auto; width: auto; height: 750px; max-height: calc(100vh - 92px);
  transform: none; opacity: 1; visibility: visible; transition: none;
}

/* account pages: home, profile, options */
html.rb-site.rb-pg-home #content, html.rb-site.rb-pg-profile #content, html.rb-site.rb-pg-options .content > .container {
  max-width: 880px; margin: 0 auto; padding: 28px 20px 64px; box-sizing: border-box; color: var(--rb-text-1);
}
html.rb-site #content h2, html.rb-site .rb-acct-h { margin: 0 0 18px; font: 700 26px/1.2 var(--rb-font); letter-spacing: -0.02em; color: #fff; }
html.rb-site.rb-pg-profile #content h4 { margin: 28px 0 12px; font: 700 12px/1 var(--rb-font); letter-spacing: .08em; text-transform: uppercase; color: var(--rb-text-3); }
html.rb-site.rb-pg-profile #content h4 a { color: inherit; }
html.rb-site .rb-acct-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; }
html.rb-site a.rb-acct-card {
  display: flex; gap: 14px; align-items: flex-start; padding: 16px; border-radius: 16px; text-decoration: none;
  background: rgba(255,255,255,.04); border: 1px solid var(--rb-line-glass); color: var(--rb-text-1);
  transition: background .2s var(--rb-ease), border-color .2s var(--rb-ease), transform .2s var(--rb-ease);
}
html.rb-site a.rb-acct-card:hover { background: rgba(255,255,255,.07); border-color: var(--rb-line-glass-strong); transform: translateY(-1px); }
html.rb-site .rb-acct-ico {
  flex: none; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  background: color-mix(in srgb, var(--rb-accent) 18%, transparent); color: var(--rb-accent);
}
html.rb-site a.rb-acct-card.danger .rb-acct-ico { background: rgba(239,68,68,.14); color: #fca5a5; }
html.rb-site .rb-acct-title { font: 600 14px/1.3 var(--rb-font); color: #fff; }
html.rb-site .rb-acct-desc { margin-top: 4px; font: 400 12.5px/1.45 var(--rb-font); color: var(--rb-text-3); }
html.rb-site.rb-pg-profile #content table.highlightable {
  width: 100%; border-collapse: separate; border-spacing: 0; border-radius: 16px; overflow: hidden;
  background: rgba(255,255,255,.04); border: 1px solid var(--rb-line-glass);
}
html.rb-site.rb-pg-profile #content table.highlightable td {
  padding: 11px 16px; border-bottom: 1px solid rgba(255,255,255,.06); background: transparent !important;
  color: var(--rb-text-2); font-size: 13.5px;
}
html.rb-site.rb-pg-profile #content table.highlightable tr:last-child td { border-bottom: 0; }
html.rb-site.rb-pg-profile #content table.highlightable tr:hover td { background: rgba(255,255,255,.03) !important; }
html.rb-site.rb-pg-profile #content table.highlightable td strong { color: var(--rb-text-3); font: 600 12px/1 var(--rb-font); letter-spacing: .04em; text-transform: uppercase; }
html.rb-site.rb-pg-profile #content a { color: var(--rb-accent); text-decoration: none; }
html.rb-site.rb-pg-profile #content a:hover { text-decoration: underline; }
html.rb-site.rb-pg-profile #content > div[style*="float"] { float: none !important; clear: both; width: 100%; margin: 0 !important; }
html.rb-site.rb-pg-profile #content span.thumb { position: relative; display: inline-block; width: 150px; aspect-ratio: 4 / 5; margin: 0 8px 8px 0; vertical-align: top; }
html.rb-site.rb-pg-profile #content span.thumb > a { position: absolute; inset: 0; display: block; }
html.rb-site.rb-pg-profile #content span.thumb img { width: 100%; height: 100%; object-fit: cover; display: block; border-radius: 12px; }
html.rb-site.rb-pg-profile #content p { color: var(--rb-text-3); }
html.rb-site.rb-pg-options .content { padding: 0 20px; }
html.rb-site.rb-pg-options #user-edit > p { margin: 0 0 18px; color: var(--rb-text-3); font-size: 13px; line-height: 1.5; }
html.rb-site.rb-pg-options table.form, html.rb-site.rb-pg-options table.form tbody, html.rb-site.rb-pg-options table.form tfoot { display: block; width: 100%; }
html.rb-site.rb-pg-options table.form tr {
  display: grid; grid-template-columns: 300px 1fr; gap: 8px 24px; align-items: start; padding: 18px 20px; margin-bottom: 10px;
  border-radius: 16px; background: rgba(255,255,255,.04); border: 1px solid var(--rb-line-glass);
}
html.rb-site.rb-pg-options table.form th, html.rb-site.rb-pg-options table.form td { display: block; width: auto !important; padding: 0; text-align: left; font-weight: 400; color: var(--rb-text-2); }
html.rb-site.rb-pg-options table.form label.block { display: block; font: 600 14px/1.3 var(--rb-font); color: #fff; }
html.rb-site.rb-pg-options table.form th p { margin: 6px 0 0; font: 400 12.5px/1.5 var(--rb-font); color: var(--rb-text-3); }
html.rb-site.rb-pg-options table.form textarea, html.rb-site.rb-pg-options table.form input[type="text"] {
  width: 100%; box-sizing: border-box; padding: 10px 12px; border-radius: 12px; outline: none;
  background: #0a0a0c; color: var(--rb-text-1); border: 1px solid var(--rb-line-glass-strong); font: 13px/1.5 var(--rb-font);
}
html.rb-site.rb-pg-options table.form textarea:focus, html.rb-site.rb-pg-options table.form input[type="text"]:focus { border-color: var(--rb-accent); }
html.rb-site.rb-pg-options table.form input[type="checkbox"], html.rb-site.rb-pg-options table.form input[type="radio"] { accent-color: var(--rb-accent); width: 16px; height: 16px; vertical-align: middle; }
html.rb-site.rb-pg-options table.form tr:has(.g-recaptcha), html.rb-site.rb-pg-options table.form tfoot tr { display: block; padding: 0; background: none; border: 0; }
html.rb-site.rb-pg-options table.form input[type="submit"] {
  height: 40px; padding: 0 24px; border: 0; border-radius: 999px; cursor: pointer;
  background: var(--rb-accent); color: #fff; font: 600 13px/1 var(--rb-font); transition: filter .15s;
}
html.rb-site.rb-pg-options table.form input[type="submit"]:hover { filter: brightness(1.12); }
@media (max-width: 760px) { html.rb-site.rb-pg-options table.form tr { grid-template-columns: 1fr; } }

/* panic page */
html.rb-panic, html.rb-panic body { overflow: hidden !important; }
html.rb-panic body > *:not(.rb-panic-page) { visibility: hidden !important; }
.rb-panic-page { position: fixed; inset: 0; z-index: 2147483647; overflow: auto; background: #fff; color: #202122; font: 14px/1.6 system-ui, "Segoe UI", Arial, sans-serif; }
.rb-panic-page * { box-sizing: border-box; }
.rb-pp-top { display: flex; align-items: center; gap: 16px; padding: 10px 24px; border-bottom: 1px solid #c8ccd1; background: #f8f9fa; }
.rb-pp-brand { font: 600 20px/1 Georgia, serif; color: #202122; }
.rb-pp-search { flex: 1; max-width: 480px; height: 32px; padding: 0 10px; border: 1px solid #a2a9b1; border-radius: 2px; background: #fff; color: #72777d; font: 13px/30px system-ui, Arial, sans-serif; }
.rb-pp-tabs { display: flex; gap: 18px; padding: 8px 24px 0; border-bottom: 1px solid #c8ccd1; font-size: 13px; color: #0645ad; }
.rb-pp-tabs span { padding-bottom: 8px; } .rb-pp-tabs .on { color: #202122; border-bottom: 2px solid #202122; }
.rb-pp-main { max-width: 960px; margin: 0 auto; padding: 24px; }
.rb-pp-main h1 { margin: 0 0 6px; padding-bottom: 4px; border-bottom: 1px solid #a2a9b1; font: 400 30px/1.25 Georgia, "Times New Roman", serif; }
.rb-pp-main h2 { margin: 24px 0 8px; padding-bottom: 2px; border-bottom: 1px solid #a2a9b1; font: 400 22px/1.3 Georgia, "Times New Roman", serif; }
.rb-pp-main p { margin: 8px 0; } .rb-pp-main a, .rb-pp-main sup { color: #0645ad; }
.rb-pp-sub { margin: 0 0 14px; color: #54595d; font-size: 12.5px; }
.rb-pp-info { float: right; width: 260px; margin: 6px 0 12px 20px; padding: 8px; border: 1px solid #a2a9b1; background: #f8f9fa; font-size: 12.5px; }
.rb-pp-info b { display: block; text-align: center; padding: 4px 0 8px; font-size: 14px; }
.rb-pp-info div { display: flex; justify-content: space-between; gap: 10px; padding: 4px 0; border-top: 1px solid #eaecf0; }
.rb-pp-toc { display: inline-block; min-width: 200px; margin: 10px 0; padding: 8px 14px; border: 1px solid #a2a9b1; background: #f8f9fa; font-size: 13px; }
.rb-pp-toc ol { margin: 4px 0 0; padding-left: 20px; } .rb-pp-toc b { display: block; text-align: center; }
.rb-pp-main ol.rb-pp-refs { font-size: 13px; color: #202122; }
.rb-panic-page { position: fixed !important; inset: 0 !important; margin: 0 !important; border-radius: 0 !important; width: auto !important; height: auto !important; background: #fff !important; filter: none !important; }
.rb-panic-page, .rb-panic-page div, .rb-panic-page p, .rb-panic-page span, .rb-panic-page li, .rb-panic-page ol, .rb-panic-page b, .rb-panic-page i, .rb-panic-page h1, .rb-panic-page h2 { color: #000 !important; opacity: 1 !important; }
.rb-panic-page .rb-pp-sub, .rb-panic-page .rb-pp-foot, .rb-panic-page .rb-pp-search { color: #54595d !important; }
.rb-panic-page .rb-pp-tabs span, .rb-panic-page a, .rb-panic-page sup { color: #0645ad !important; }
.rb-panic-page .rb-pp-tabs span.on { color: #000 !important; }
.rb-pp-foot { margin-top: 28px; padding-top: 12px; border-top: 1px solid #c8ccd1; color: #54595d; font-size: 12px; }
@media (max-width: 700px) { .rb-pp-info { float: none; width: auto; margin: 10px 0; } }

/* legacy pages: mail, tag history, report. Generic: styles the site's own tables and forms. */
html.rb-site.rb-pg-legacy #content, html.rb-site.rb-pg-legacy .content > .container, html.rb-site.rb-pg-legacy .content > .container-fluid {
  max-width: 1000px; margin: 24px auto 48px; padding: 0 20px; box-sizing: border-box; float: none; color: var(--rb-text-1);
}
html.rb-site.rb-pg-legacy h1, html.rb-site.rb-pg-legacy h2, html.rb-site.rb-pg-legacy h3 { margin: 0 0 16px; font: 700 26px/1.2 var(--rb-font); letter-spacing: -.02em; color: #fff; }
html.rb-site.rb-pg-legacy h4, html.rb-site.rb-pg-legacy h5, html.rb-site.rb-pg-legacy legend { margin: 22px 0 10px; font: 700 12px/1 var(--rb-font); letter-spacing: .08em; text-transform: uppercase; color: var(--rb-text-3); }
html.rb-site.rb-pg-legacy #content a, html.rb-site.rb-pg-legacy .content a:not(.rb-btn):not(.pagination a) { color: var(--rb-accent); text-decoration: none; }
html.rb-site.rb-pg-legacy #content a:hover, html.rb-site.rb-pg-legacy .content a:hover { text-decoration: underline; }
html.rb-site.rb-pg-legacy table {
  width: 100%; border-collapse: separate; border-spacing: 0; overflow: hidden; border-radius: 16px;
  background: rgba(255,255,255,.04); border: 1px solid var(--rb-line-glass);
}
html.rb-site.rb-pg-legacy th { padding: 12px 16px; text-align: left; font: 600 11px/1 var(--rb-font); letter-spacing: .08em; text-transform: uppercase; color: var(--rb-text-3); background: rgba(255,255,255,.04) !important; border: 0 !important; }
html.rb-site.rb-pg-legacy td { padding: 12px 16px; border: 0 !important; border-bottom: 1px solid var(--rb-line-glass) !important; background: transparent !important; color: var(--rb-text-1); font-size: 13.5px; }
html.rb-site.rb-pg-legacy tr:last-child td { border-bottom: 0 !important; }
html.rb-site.rb-pg-legacy tr:hover td { background: rgba(255,255,255,.03) !important; }
html.rb-site.rb-pg-legacy input[type="text"], html.rb-site.rb-pg-legacy input[type="search"], html.rb-site.rb-pg-legacy input[type="password"], html.rb-site.rb-pg-legacy textarea, html.rb-site.rb-pg-legacy select {
  box-sizing: border-box; max-width: 100%; padding: 10px 14px; border-radius: 12px; border: 1px solid var(--rb-line-glass-strong) !important;
  background: rgba(0,0,0,.35) !important; color: #fff !important; font: 500 14px var(--rb-font); outline: 0;
}
html.rb-site.rb-pg-legacy textarea { width: 100%; min-height: 140px; line-height: 1.5; resize: vertical; }
html.rb-site.rb-pg-legacy input:focus, html.rb-site.rb-pg-legacy textarea:focus, html.rb-site.rb-pg-legacy select:focus { border-color: var(--rb-accent) !important; }
html.rb-site.rb-pg-legacy input[type="checkbox"], html.rb-site.rb-pg-legacy input[type="radio"] { accent-color: var(--rb-accent); width: 16px; height: 16px; vertical-align: middle; }
html.rb-site.rb-pg-legacy input[type="submit"], html.rb-site.rb-pg-legacy input[type="button"], html.rb-site.rb-pg-legacy button:not(.rb-btn) {
  height: 40px; padding: 0 22px; border-radius: 999px; border: 0 !important; background: var(--rb-accent) !important;
  color: var(--rb-on-accent) !important; font: 600 14px var(--rb-font); cursor: pointer;
}
html.rb-site.rb-pg-legacy input[type="submit"]:hover { filter: brightness(1.1); }
html.rb-site.rb-pg-legacy hr { border: 0; border-top: 1px solid var(--rb-line-glass); margin: 20px 0; }
html.rb-site.rb-pg-legacy p { color: var(--rb-text-2); line-height: 1.5; }

/* favorites page */
html.rb-site .rb-fav-wrap {
  max-width: 1840px; margin: 0 auto; padding: 24px 28px 48px;
}
html.rb-site .rb-fav-eyebrow {
  display: inline-flex; align-items: center; padding: 6px 14px; border-radius: 999px; margin-top: 16px;
  background: var(--rb-glass, rgba(255,255,255,.06)); border: 1px solid var(--rb-line-glass-strong);
  font: 600 12px/1 var(--rb-font); letter-spacing: .08em; text-transform: uppercase; color: var(--rb-text-2);
}
html.rb-site .rb-fav-hero { display: flex; align-items: flex-end; gap: 40px; flex-wrap: wrap; margin: 4px 0 6px; }
html.rb-site .rb-fav-big {
  font: 800 clamp(120px, 15vw, 260px)/.86 var(--rb-font); letter-spacing: -.07em; color: var(--rb-accent);
  text-shadow: 0 0 80px color-mix(in srgb, var(--rb-accent) 35%, transparent);
}
html.rb-site .rb-fav-hl-wrap { flex: 1 1 360px; padding-bottom: 14px; }
html.rb-site .rb-fav-hl { margin: 0; font: 800 clamp(44px, 5.6vw, 84px)/.95 var(--rb-font); letter-spacing: -.04em; color: #fff; }
html.rb-site .rb-fav-sub { font: 800 clamp(44px, 5.6vw, 84px)/.95 var(--rb-font); letter-spacing: -.04em; color: #8a8a94; }
html.rb-site .rb-fav-sassy { margin: 18px 0 0; max-width: 800px; font: 500 clamp(16px, 1.7vw, 24px)/1.35 var(--rb-font); color: #e4e4e8; }
html.rb-site .rb-fav-sassy em { color: var(--rb-accent); font-style: normal; font-weight: 600; }
html.rb-site .rb-fav-bar {
  position: sticky; top: 8px; z-index: 20; display: flex; align-items: center; gap: 14px; height: 64px; margin: 18px 0 14px;
  padding: 0 10px 0 22px; border-radius: 999px; box-sizing: border-box;
  background: rgba(24,24,28,.78); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
  border: 1px solid var(--rb-line-glass-strong); box-shadow: 0 12px 40px rgba(0,0,0,.5);
}
html.rb-site .rb-fav-bar > svg { flex: none; color: var(--rb-text-2); }
html.rb-site .rb-fav-q {
  flex: 1; min-width: 0; height: 100%; background: transparent; border: 0; outline: 0; box-shadow: none;
  color: #fff; font: 500 18px var(--rb-font);
}
html.rb-site .rb-fav-kbd { padding: 4px 10px; border-radius: 8px; background: rgba(255,255,255,.08); font: 600 12px var(--rb-font); color: var(--rb-text-2); }
html.rb-site .rb-fav-n { font: 500 13px var(--rb-font); color: var(--rb-text-2); white-space: nowrap; }
html.rb-site .rb-fav-chips { display: flex; gap: 8px; }
html.rb-site .rb-fav-chip {
  padding: 10px 18px; border-radius: 999px; border: 0; background: rgba(255,255,255,.08); color: #fff;
  font: 500 14px var(--rb-font); cursor: pointer; transition: background .15s;
}
html.rb-site .rb-fav-chip:hover { background: rgba(255,255,255,.14); }
html.rb-site .rb-fav-chip.on { background: var(--rb-accent); color: #1a0010; font-weight: 600; }
@media (max-width: 760px) { html.rb-site .rb-fav-chips, html.rb-site .rb-fav-kbd { display: none; } }
html.rb-site .rb-fav-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(var(--rb-tile-w), 1fr)); gap: 8px; grid-auto-flow: dense;
  margin: 0; padding: 0;
}
/* 1.55.0: the grid sizes rows from tiles only. Tiles are fixed 4:5 boxes and stray children cannot add height. */
html.rb-site .rb-fav-grid { align-items: start; grid-auto-rows: min-content; }
html.rb-site .rb-fav-grid > :not(span.thumb, #rb-scroll-sentinel) { display: none !important; } /* hidden, the sentinel never loads a page */
html.rb-site .rb-fav-grid > span.thumb { contain: size layout; }
html.rb-site .rb-fav-grid > span.thumb {
  position: relative; display: block; float: none; width: auto; height: auto; aspect-ratio: 4 / 5;
  margin: 0; padding: 0; border: 0; overflow: hidden; border-radius: 12px; background: var(--rb-bg-2);
}
html.rb-site .rb-fav-grid > span.thumb.rb-fav-dim { opacity: .12; filter: blur(2px) saturate(.4); transform: scale(.94); pointer-events: none; }
html.rb-site .rb-fav-grid > span.thumb > a[id],
html.rb-site .rb-fav-grid > span.thumb > a[href*="page=post"] { position: absolute; inset: 0; display: block; }
html.rb-site .rb-fav-grid > span.thumb img {
  position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0;
  border: 0 !important; object-fit: cover;
}
html.rb-site .rb-fav-remove {
  position: absolute; right: 8px; bottom: 8px; z-index: 3; display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; border-radius: 50%; box-sizing: border-box; padding: 0;
  background: rgba(16,16,19,.8); border: 1px solid var(--rb-line-glass-strong); color: var(--rb-text-2);
  opacity: 0; transition: opacity .3s var(--rb-ease), border-color .15s, color .15s;
}
html.rb-site .rb-fav-grid > span.thumb:hover .rb-fav-remove, .rb-fav-remove:focus-visible { opacity: 1; }
html.rb-site .rb-fav-remove:hover { border-color: #ef4444; color: #fecaca; }

`;

  /* drawer: the info card's glass, on every page */
  const CSS_DRAWER = `
.rb-dr, .rb-dr * { box-sizing: border-box; }
.rb-dr.rb-card { z-index: 99990; color: var(--rb-text-1); font-size: 13px; transition: transform calc(.45s * var(--rb-mo)) var(--rb-ease), opacity calc(.3s * var(--rb-mo)) var(--rb-ease), visibility 0s linear calc(.45s * var(--rb-mo)); }
.rb-dr.rb-card.open { transform: none; opacity: 1; visibility: visible; transition: transform calc(.45s * var(--rb-mo)) var(--rb-ease), opacity calc(.3s * var(--rb-mo)) var(--rb-ease), visibility 0s; }
.rb-dr .rb-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; margin: 0; }
.rb-dr .rb-btn:hover { filter: brightness(1.12); }
.rb-dr .rb-dr-clear { position: absolute; top: 14px; right: 52px; height: 30px; border-radius: var(--rb-r-pill); font-size: 12px; }
.rb-dr .rb-dr-clear.arm { background: #7f1d1d; border-color: #ef4444; color: #fff; }
.rb-dr .rb-card-body { display: flex; flex-direction: column; gap: 14px; padding-top: 16px; }
.rb-dr .rb-card-body > * { flex: none; }
.rb-dr-sec { display: flex; flex-direction: column; gap: 8px; margin: 0; }
.rb-dr-sec > .rb-taste-h { display: flex; align-items: center; justify-content: space-between; min-height: 18px; margin: 0; }
.rb-dr .rb-dr-input { display: block; width: 100%; margin: 0; padding: 8px 12px; border-radius: var(--rb-r-lg); border: 1px solid var(--rb-line-glass); background: rgba(0,0,0,.35); color: #fff; font-size: 13px; line-height: 1.45; outline: none; }
.rb-dr .rb-dr-input:focus { border-color: var(--rb-accent); }
.rb-dr textarea.rb-dr-input { min-height: 76px; resize: vertical; }
.rb-dr-cloud { display: flex; flex-wrap: wrap; gap: 6px; }
.rb-dr button.rb-dr-chip { padding: 4px 11px; font-size: 12px; cursor: pointer; transition: background calc(.18s * var(--rb-mo)), border-color calc(.18s * var(--rb-mo)), color calc(.18s * var(--rb-mo)); }
.rb-dr button.rb-dr-chip:hover { border-color: var(--rb-accent); color: #fff; }
.rb-dr button.rb-dr-chip.on { background: var(--rb-accent); border-color: var(--rb-accent); color: var(--rb-on-accent); font-weight: 600; }
.rb-dr-actions { display: grid; grid-template-columns: 1fr 1.6fr; gap: 8px; }
.rb-dr .rb-dr-drop { display: flex; flex-direction: column; align-items: center; gap: 8px; width: 100%; padding: 20px 12px; border-radius: var(--rb-r-panel); border: 1px dashed var(--rb-line-glass-strong); background: transparent; color: var(--rb-text-3); font-size: 13px; cursor: pointer; transition: border-color .2s, background .2s, color .2s, transform calc(.3s * var(--rb-mo)) var(--rb-ease); }
.rb-dr .rb-dr-drop svg { width: 20px; height: 20px; }
.rb-dr .rb-dr-drop:hover, .rb-dr .rb-dr-drop.over { border-color: var(--rb-accent); color: #fff; }
.rb-dr .rb-dr-drop.over { background: color-mix(in srgb, var(--rb-accent) 14%, transparent); transform: scale(1.02); }
.rb-dr-list { display: flex; flex-direction: column; }
.rb-dr-item { display: flex; gap: 10px; align-items: center; margin-bottom: 8px; padding: 8px; border-radius: var(--rb-r-panel); border: 1px solid var(--rb-line-glass); background: rgba(255,255,255,.04); transition: opacity calc(.3s * var(--rb-mo)) var(--rb-ease); }
.rb-dr-item.posted .rb-dr-thumb, .rb-dr-item.posted .rb-dr-info { opacity: .42; }
.rb-dr-thumb { position: relative; flex: none; width: 60px; height: 60px; overflow: hidden; border-radius: var(--rb-r-sm); background: #0b0b0d; transition: opacity calc(.3s * var(--rb-mo)); }
.rb-dr-thumb img, .rb-dr-thumb video { display: block; width: 100%; height: 100%; object-fit: cover; }
.rb-dr-thumb svg { position: absolute; left: 4px; bottom: 4px; color: #fff; fill: currentColor; filter: drop-shadow(0 1px 3px #000); }
.rb-dr-info { flex: 1; min-width: 0; transition: opacity calc(.3s * var(--rb-mo)); }
.rb-dr-name { margin-bottom: 6px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 12px; color: var(--rb-text-2); }
.rb-dr-itemacts { display: flex; gap: 6px; }
.rb-dr .rb-dr-sm { height: 28px; padding: 0 10px; font-size: 12px; }
.rb-dr .rb-dr-posted { position: relative; flex: none; align-self: flex-start; display: grid; place-items: center; width: 24px; height: 24px; padding: 0; border-radius: 50%; border: 1px solid var(--rb-line-glass-strong); background: rgba(0,0,0,.35); color: var(--rb-on-accent); cursor: pointer; }
.rb-dr .rb-dr-posted > svg path { stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset calc(.35s * var(--rb-mo)) var(--rb-ease); }
.rb-dr .rb-dr-posted[aria-checked="true"] { background: var(--rb-accent); border-color: var(--rb-accent); }
.rb-dr .rb-dr-posted[aria-checked="true"] > svg path { stroke-dashoffset: 0; }
.rb-dr-posted .rb-sparks { color: var(--rb-accent); }
.rb-dr button:focus-visible, .rb-dr-fab:focus-visible { outline: 2px solid var(--rb-accent); outline-offset: 2px; }
.rb-dr-fab { position: fixed; right: 24px; bottom: 24px; z-index: 99980; display: grid; place-items: center; width: 48px; height: 48px; padding: 0; border-radius: 50%; border: 0; background: var(--rb-accent); color: var(--rb-on-accent); box-shadow: var(--rb-shadow-tip); cursor: pointer; opacity: 0; transition: opacity calc(.2s * var(--rb-mo)), transform calc(.3s * var(--rb-mo)) var(--rb-ease); transform: scale(.85); }
.rb-dr-fab:hover, .rb-dr-fab:focus-visible { opacity: 1; transform: none; }
.rb-dr-fab::after { content: ''; position: absolute; inset: -10px; }
body:has(.rb-dr.open) .rb-dr-fab { visibility: hidden; }
@media (min-width: 761px) { body:has(.rb-dr.open) .rb-toast { right: calc(var(--rb-card-w) + var(--rb-card-gap) * 2 + 8px); } }
html.rb-debug-blur .rb-dr-thumb img { filter: blur(var(--rb-debug-blur)) !important; }
@media (prefers-reduced-motion: reduce) { .rb-dr, .rb-dr.rb-card, .rb-dr *, .rb-dr-fab { transition: none !important; animation: none !important; } }
html.rb-reduce-motion .rb-dr, html.rb-reduce-motion .rb-dr.rb-card, html.rb-reduce-motion .rb-dr *, html.rb-reduce-motion .rb-dr-fab { transition: none !important; animation: none !important; }

/* upload pages */
html.rb-site.rb-pg-upload .content, html.rb-site.rb-pg-upload .container-fluid { max-width: 760px; margin-left: auto; margin-right: auto; }
html.rb-site.rb-pg-upload .content h3 { margin-bottom: 8px; color: #fff; font-weight: 700; letter-spacing: -.02em; }
html.rb-site.rb-pg-upload .content p, html.rb-site.rb-pg-upload .content li { color: var(--rb-text-2); line-height: 1.5; }
html.rb-site.rb-pg-upload .content form table { width: 100%; }
html.rb-site.rb-pg-upload .content input[type="text"], html.rb-site.rb-pg-upload .content input[type="file"], html.rb-site.rb-pg-upload .content textarea {
  width: 100% !important; max-width: 100% !important; box-sizing: border-box; padding: 9px 12px !important; font-size: 14px !important;
  background: var(--rb-bg-2) !important; border: 1px solid var(--rb-line-2) !important; border-radius: var(--rb-r-lg) !important; color: #fff !important;
}
html.rb-site.rb-pg-upload .content textarea { min-height: 72px; }
html.rb-site.rb-pg-upload .content input[type="submit"] { margin-top: 8px; padding: 10px 22px !important; border: 0 !important; border-radius: var(--rb-r-sm) !important; background: var(--rb-accent) !important; color: var(--rb-on-accent) !important; font-weight: 600 !important; cursor: pointer; }
html.rb-site.rb-pg-upload #imgpreview { margin-top: 10px; max-height: 280px; border-radius: var(--rb-r-lg); object-fit: contain; }
`;

  /* ==========================================================================
   * microinteractions (1.49.0). Durations scale with --rb-mo (Developer > Motion speed).
   * Animations use fill-mode "backwards" so hover and loading transforms are never overridden.
   * ======================================================================== */
  const CSS_MOBILE = `
/* ========== Mobile mode (html.rb-mobile) ========== */
html.rb-mobile {
  --rb-tile-w: 42vw;
  --rb-card-w: min(100vw - 16px, 420px);
}
/* 1.55.1: Favorites on phones use two equal columns, like the other grids */
html.rb-mobile.rb-site .rb-fav-hero { row-gap: 10px; }
html.rb-mobile.rb-site .rb-fav-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; }
/* Same side margins as For you, whatever padding the site puts around the page */
html.rb-mobile.rb-site .rb-fav-wrap { width: 100vw; max-width: none; margin-left: calc(50% - 50vw); box-sizing: border-box; padding: 12px 6px 48px; }
html.rb-mobile.rb-site .rb-fav-eyebrow, html.rb-mobile.rb-site .rb-fav-hero { margin-left: 4px; margin-right: 4px; }
/* Edge-hover panels and keyboard hints make no sense on touch */
html.rb-mobile .rb-vmute,
html.rb-mobile .rb-edge,
html.rb-mobile .rb-counter-hint,
html.rb-mobile .rb-counter-sep { display: none !important; }

/* Palette entry point: an icon button in the header (no floating button) */
html.rb-mobile .rb-hkbd {
  display: inline-flex !important; width: 44px; height: 44px; padding: 0; justify-content: center;
  border-color: color-mix(in srgb, var(--rb-accent) 70%, transparent); color: var(--rb-accent);
}
html.rb-mobile .rb-hkbd kbd { display: none; }
html.rb-mobile .rb-logo svg { width: 104px; height: auto; }
@media (max-width: 339px) { html.rb-mobile .rb-hdr a[aria-label="Favorites"] { display: none; } }

/* Palette: bottom sheet with drill-in panes */
html.rb-mobile .ds-panel-head { padding: 6px 6px 6px 14px; min-height: 56px; }
html.rb-mobile .rb-pal-prefixes { overflow-x: auto; padding: 10px 12px; flex: none; }
html.rb-mobile .rb-pal-prefixes button { min-height: 36px; flex: none; }
html.rb-mobile #rb-pal.drill .rb-pal-prefixes,
html.rb-mobile #rb-pal.drill .rb-pal-mode,
html.rb-mobile #rb-pal.drill #rb-pal-input { display: none; }
.rb-pal-x {
  width: 44px; height: 44px; flex: none; border: 0; border-radius: 50%; background: transparent;
  color: var(--rb-text-2); align-items: center; justify-content: center; cursor: pointer;
}
html.rb-mobile .rb-pal-x { display: inline-flex; }
html.rb-mobile .rb-pal-back { width: 44px; height: 44px; margin-left: 0; }
html.rb-mobile #rb-pal.drill .rb-pal-back { display: inline-flex; }
html.rb-mobile #rb-pal.inner .rb-pal-mode { display: none; }
html.rb-mobile #rb-pal.inner .ds-panel-head { padding-left: 6px; }
html.rb-mobile #rb-pal.drill .ds-panel-head { justify-content: space-between; }
html.rb-mobile .ds-row .ds-seg button { padding: 0 5px; }
html.rb-mobile .ds-row:active { background: color-mix(in srgb, var(--rb-accent) 18%, transparent); }
html.rb-mobile .rb-icon-btn,
html.rb-mobile .rb-hbtn,
html.rb-mobile .rb-sky-fbtn,
html.rb-mobile .rb-sky-back {
  width: 44px; height: 44px; min-width: 44px; min-height: 44px;
}
html.rb-mobile .rb-btn { height: 44px; padding: 0 18px; font-size: 15px; }
html.rb-mobile .rb-toast {
  left: 12px; right: 12px; bottom: max(16px, env(safe-area-inset-bottom));
  max-width: none; transform: translateY(12px);
}
html.rb-mobile .rb-toast.show { transform: none; }

/* Viewer fills the screen; close/fav/info/open are fat touch targets */
html.rb-mobile .rb-modal {
  align-items: stretch; justify-content: stretch;
  background: #000;
  backdrop-filter: none; -webkit-backdrop-filter: none;
}
html.rb-mobile .rb-content-wrapper {
  width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
  transform: none !important;
}
html.rb-mobile .rb-expanded {
  max-width: 100vw; max-height: 100vh; width: auto; height: auto;
  border-radius: 0; box-shadow: none;
}
html.rb-mobile .rb-btn-stack {
  top: max(10px, env(safe-area-inset-top));
  right: max(10px, env(safe-area-inset-right));
  gap: 12px;
}
html.rb-mobile .rb-counter {
  bottom: max(18px, env(safe-area-inset-bottom));
  padding: 8px;
  font-size: 13px;
}

/* Denser grid, bigger header and search */
html.rb-mobile.rb-site .items {
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)) !important;
  gap: 4px;
}
html.rb-mobile.rb-site .col.thumb { aspect-ratio: 3 / 4; }
html.rb-mobile.rb-site .rb-hdr { height: 54px; padding: 0 12px; gap: 8px; }
html.rb-mobile.rb-site form[action*="page=search"] {
  margin: 12px 10px 10px; height: 52px; padding: 0 8px 0 44px;
  max-width: none;
}
html.rb-mobile.rb-site .searchBox { font-size: 16px !important; }
html.rb-mobile.rb-site .searchButton, html.rb-mobile.rb-site input.searchButton {
  height: 40px !important; padding: 0 16px !important; font-size: 13px !important;
}
html.rb-mobile.rb-site .flex_side_items { display: none !important; }
html.rb-mobile.rb-site .flex_container { gap: 0; }
html.rb-mobile.rb-site .flex_content_main { transform: none !important; margin-top: 0 !important; }
html.rb-mobile.rb-site .content { padding: 0 6px; }

/* Info card slides up from the bottom instead of in from the side */
html.rb-mobile .rb-card {
  top: auto; left: 0; right: 0; bottom: 0; width: 100%;
  max-height: 78vh; border-radius: 18px 18px 0 0;
  transform: translateY(110%);
}
html.rb-mobile .rb-info-open .rb-card { transform: none; }
@media (min-width: 600px) {
  html.rb-mobile .rb-card { left: 50%; right: auto; max-width: 560px; transform: translate(-50%, 110%); }
  html.rb-mobile .rb-info-open .rb-card { transform: translate(-50%, 0); }
}
html.rb-mobile .rb-modal.open.rb-info-open .rb-content-wrapper { transform: none !important; scale: none; }
html.rb-mobile .rb-modal.rb-info-open .rb-counter { left: 50%; }

/* Touch feedback */
html.rb-mobile .rb-thumb:active img { opacity: .85; }

/* Kill browser image long-press menus on thumbs and viewer media */
html.rb-mobile .rb-thumb,
html.rb-mobile .rb-thumb a,
html.rb-mobile .rb-thumb img,
html.rb-mobile .rb-expanded,
html.rb-mobile .rb-vp,
html.rb-mobile .rb-vp video {
  -webkit-touch-callout: none !important;
  -webkit-user-select: none !important;
  user-select: none !important;
  touch-action: manipulation;
}
html.rb-mobile .rb-thumb a { -webkit-user-drag: none; }

/* Post page info card: full usable width */
html.rb-mobile.rb-site .rb-card-page {
  position: relative !important;
  top: auto !important;
  width: 100% !important;
  max-width: 100% !important;
  height: auto !important;
  max-height: none !important;
  margin: 12px 0 24px !important;
  border-radius: 16px !important;
  transform: none !important;
  opacity: 1 !important;
  visibility: visible !important;
}
html.rb-mobile.rb-site .row > [class*="col-md-5"] {
  width: 100% !important; max-width: 100% !important; flex: 0 0 100% !important;
  padding-left: 8px !important; padding-right: 8px !important;
}
html.rb-mobile.rb-site .row > [class*="col-md-7"],
html.rb-mobile.rb-site .imageContainer {
  width: 100% !important; max-width: 100% !important; flex: 0 0 100% !important;
}
html.rb-mobile .rb-card-page .rb-card-body { max-height: none; }
html.rb-mobile .rb-card-actions .rb-cact { min-width: 44px; min-height: 44px; }

/* Drawer FAB on the upload form (1.54.0): a bottom-right button, the drawer rises as a sheet */
/* 1.54.1: the drawer opens from the header on phones, so the floating button stays hidden */
html.rb-mobile .rb-dr-fab { display: none !important; }
/* Room for the drawer button on the upload form: Favorites stays in the menu there */
html.rb-mobile .rb-hdr:has(.rb-hdr-drawer) a[aria-label="Favorites"] { display: none !important; }
html.rb-mobile .rb-hdr-drawer { flex: none; }
html.rb-mobile .rb-dr.rb-card { left: 8px; right: 8px; width: auto; border-radius: 18px; max-height: 82vh; }
html.rb-mobile .rb-dr .rb-card-head { display: flex; align-items: center; gap: 8px; padding: 12px 12px 12px 16px; }
html.rb-mobile .rb-dr .rb-card-title { flex: 1; min-width: 0; }
html.rb-mobile .rb-dr .rb-dr-clear { position: static; height: 40px; padding: 0 12px; flex: none; }
html.rb-mobile .rb-dr .rb-card-x { position: static; flex: none; }
html.rb-mobile .rb-dr .rb-card-body { max-height: none; }

/* Upload page on phones (1.53.0): one column, 16px fields (no iOS zoom), 44px targets, stacked form rows */
html.rb-mobile.rb-site.rb-pg-upload .content,
html.rb-mobile.rb-site.rb-pg-upload .container-fluid { max-width: none; padding: 0 12px; }
html.rb-mobile.rb-site.rb-pg-upload .content h3 { font-size: 20px; margin: 14px 0 10px; }
html.rb-mobile.rb-site.rb-pg-upload .content form table,
html.rb-mobile.rb-site.rb-pg-upload .content form tbody,
html.rb-mobile.rb-site.rb-pg-upload .content form tr,
html.rb-mobile.rb-site.rb-pg-upload .content form td,
html.rb-mobile.rb-site.rb-pg-upload .content form th { display: block; width: 100% !important; }
html.rb-mobile.rb-site.rb-pg-upload .content form tr { margin-bottom: 12px; }
html.rb-mobile.rb-site.rb-pg-upload .content form td,
html.rb-mobile.rb-site.rb-pg-upload .content form th { padding: 0 !important; text-align: left !important; }
html.rb-mobile.rb-site.rb-pg-upload .content input[type="text"],
html.rb-mobile.rb-site.rb-pg-upload .content input[type="file"] { min-height: 44px; font-size: 16px !important; }
html.rb-mobile.rb-site.rb-pg-upload .content textarea { font-size: 16px !important; min-height: 96px; }
html.rb-mobile.rb-site.rb-pg-upload .content input[type="submit"] {
  width: 100%; min-height: 48px; margin-top: 12px; font-size: 15px !important; padding: 0 18px !important;
}
html.rb-mobile.rb-site.rb-pg-upload #imgpreview { max-height: 240px; width: auto; max-width: 100%; }
`;

  const CSS_MO = `
.rb-icon-btn, .rb-cact-fav { position: relative; }
.rb-sparks { position: absolute; inset: 0; pointer-events: none; overflow: visible; }
.rb-spark { position: absolute; left: 50%; top: 50%; width: 4px; height: 4px; margin: -2px; border-radius: 50%; background: currentColor; }
.rb-toast { pointer-events: auto; }
.rb-toast-bar { display: none; }
.rb-toast-undo {
  margin-left: auto; flex: none; height: 28px; padding: 0 12px; border-radius: 999px;
  border: 1px solid rgba(255,255,255,.14); background: rgba(255,255,255,.06); color: #fff;
  font: 600 12px/1 var(--rb-font); cursor: pointer;
  transition: transform calc(120ms * var(--rb-mo, 1)) var(--rb-ease), background .15s;
}
.rb-toast-undo:hover { background: rgba(255,255,255,.14); }
.rb-toast-undo:active { transform: scale(.94); }
.rb-plus {
  position: absolute; left: 50%; top: -2px; z-index: 3; font-size: 11px; font-weight: 600; color: var(--rb-gold);
  white-space: nowrap; pointer-events: none; opacity: 0;
}
.rb-btn-stack .rb-icon-btn:first-child svg { transition: transform calc(180ms * var(--rb-mo, 1)) var(--rb-ease); }
.rb-btn-stack .rb-icon-btn:first-child:hover svg { transform: rotate(90deg); }
.rb-counter { padding: 4px 16px 4px 5px; gap: 10px; }
.rb-counter-nav {
  flex: none; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 50%; background: transparent;
  color: var(--rb-text-1); display: grid; place-items: center; cursor: pointer;
  transition: background calc(120ms * var(--rb-mo, 1)), transform calc(120ms * var(--rb-mo, 1)) var(--rb-ease), opacity .15s;
}
.rb-counter-nav:hover { background: rgba(255,255,255,.1); }
.rb-counter-nav:active { transform: scale(.85); }
.rb-counter-nav:disabled { opacity: .3; pointer-events: none; }
.rb-ticks { display: flex; align-items: center; gap: 5px; }
.rb-tickdot { height: 6px; width: 6px; border-radius: 999px; background: rgba(255,255,255,.25); }
.rb-tickdot.on { width: 22px; background: var(--rb-accent); }
@media (max-width: 640px) { .rb-ticks { display: none; } }
.rb-taste-ins.rb-out { height: 0 !important; opacity: 0; padding-top: 0; padding-bottom: 0; margin-top: 0; margin-bottom: 0; overflow: hidden; border-width: 0; transition: all calc(300ms * var(--rb-mo)) var(--rb-ease); }
html.rb-site .rb-fav-chips.rb-sl { position: relative; }
html.rb-site .rb-fav-chips.rb-sl .rb-fav-chip { position: relative; z-index: 1; transition: color calc(200ms * var(--rb-mo)); }
html.rb-site .rb-fav-chips.rb-sl .rb-fav-chip.on { background: transparent; }
.rb-fav-slide { position: absolute; left: 0; top: 0; bottom: 0; width: 0; border-radius: 999px; background: var(--rb-accent); z-index: 0; transition: transform calc(300ms * var(--rb-mo)) var(--rb-ease), width calc(300ms * var(--rb-mo)) var(--rb-ease); }
@media (prefers-reduced-motion: no-preference) {
@keyframes rb-pop { 0% { transform: scale(1); } 35% { transform: scale(1.3); } 65% { transform: scale(.92); } 100% { transform: scale(1); } }
@keyframes rb-spark { from { transform: translate(0,0) scale(1); opacity: 1; } to { transform: translate(var(--dx), var(--dy)) scale(.2); opacity: 0; } }
@keyframes rb-spinstar { 0% { transform: rotate(0) scale(1); } 50% { transform: rotate(180deg) scale(1.5); } 100% { transform: rotate(360deg) scale(1); } }
@keyframes rb-tick { from { transform: translateY(45%); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes rb-press { 50% { transform: translateY(2px); border-bottom-width: 1px; } }
@keyframes rb-morph { from { transform: scale(.6); opacity: 0; filter: blur(3px); } }
@keyframes rb-rowin { from { opacity: 0; transform: translateY(6px); } }
@keyframes rb-tilein { from { opacity: 0; transform: translateY(16px); } }
@keyframes rb-barin { from { transform: scaleX(0); } }
@keyframes rb-barout { from { transform: scaleX(1); } to { transform: scaleX(0); } }
@keyframes rb-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes rb-slr { from { opacity: 0; transform: translateX(36px); } }
@keyframes rb-sll { from { opacity: 0; transform: translateX(-36px); } }
@keyframes rb-whirl { to { transform: rotate(360deg); } }
@keyframes rb-fadein { from { opacity: 0; } }
@keyframes rb-plus { 0% { opacity: 0; transform: translate(-50%, 6px); } 25% { opacity: 1; } 100% { opacity: 0; transform: translate(-50%, -22px); } }
@keyframes rb-tickgrow { from { width: 6px; } }
@M .rb-plus { animation: rb-plus calc(900ms * var(--rb-mo)) var(--rb-ease) forwards; }
@M .rb-tickdot.on { animation: rb-tickgrow calc(300ms * var(--rb-mo)) var(--rb-ease) backwards; }
@M .rb-pop { animation: rb-pop calc(450ms * var(--rb-mo)) var(--rb-ease) backwards; }
@M .rb-spark { animation: rb-spark calc(600ms * var(--rb-mo)) var(--rb-ease) forwards; }
@M .rb-tag-star.rb-spin { animation: rb-spinstar calc(500ms * var(--rb-mo)) var(--rb-ease); }
@M .rb-toast-bar { display: block; position: absolute; left: 14px; right: 14px; bottom: 4px; height: 2px; border-radius: 2px; background: currentColor; opacity: .35; transform-origin: left; animation: rb-barout 3200ms linear forwards; }
@M .rb-toast:hover .rb-toast-bar { animation-play-state: paused; }
@keyframes rb-souls-grow { from { transform: scale(.96, 1.44); } to { transform: scale(1.03, 1.545); } }
@keyframes rb-souls-glow { from { transform: scale(1); opacity: .9; } }
@M .rb-souls-text { animation: rb-souls-grow calc(var(--rb-souls-ms) + 900ms) linear both; }
@M .rb-souls-text::before, @M .rb-souls-text::after { animation: rb-souls-glow calc(2400ms * var(--rb-mo)) ease-out .25s both; }
@M .rb-content-wrapper { transform: translate(var(--rb-dx, 0px), var(--rb-dy, 0px)) scale(var(--rb-s, .97)); transition: transform calc(450ms * var(--rb-mo)) var(--rb-ease); }
@M .rb-modal.open .rb-content-wrapper { transform: none; }
@M .rb-modal.rb-from-mini .rb-counter, @M .rb-modal.rb-from-mini:not(.rb-covered) .rb-btn-stack { animation: rb-fadein .25s ease backwards; }
@M .rb-slide-r { animation: rb-slr calc(300ms * var(--rb-mo)) var(--rb-ease) backwards; }
@M .rb-slide-l { animation: rb-sll calc(300ms * var(--rb-mo)) var(--rb-ease) backwards; }
@M .rb-content-wrapper.rb-wait::after { content: ''; position: absolute; left: 50%; top: 50%; width: 34px; height: 34px; margin: -17px 0 0 -17px; border-radius: 50%; border: 2px solid rgba(255,255,255,.25); border-top-color: var(--rb-accent); pointer-events: none; animation: rb-whirl .8s linear infinite, rb-fadein .25s ease .3s backwards; }
@M .rb-counter-pos.rb-tick { animation: rb-tick calc(260ms * var(--rb-mo)) var(--rb-ease) backwards; }
@M .rb-counter-hint kbd.rb-press { animation: rb-press 180ms ease; }
@M .ds-panel-chip.rb-morph, @M .rb-pal-mode.rb-morph { animation: rb-morph calc(300ms * var(--rb-mo)) var(--rb-ease) backwards; }
@M .ds-row.rb-stag { animation: rb-rowin calc(260ms * var(--rb-mo)) var(--rb-ease) backwards; animation-delay: calc(var(--i, 0) * 22ms * var(--rb-mo)); }
@M .rb-fav-grid > span.thumb.rb-rise { animation: rb-tilein calc(500ms * var(--rb-mo)) var(--rb-ease) backwards; animation-delay: calc(var(--i, 0) * 30ms * var(--rb-mo)); }
@M .rb-fav-grid > span.thumb { transition: opacity calc(300ms * var(--rb-mo)) var(--rb-ease), filter calc(300ms * var(--rb-mo)) var(--rb-ease), transform calc(300ms * var(--rb-mo)) var(--rb-ease), box-shadow calc(300ms * var(--rb-mo)) var(--rb-ease); }
@M .rb-fav-grid > span.thumb:hover { transform: translateY(-4px); box-shadow: 0 14px 30px rgba(0,0,0,.45); }
@M .rb-taste-fill { transform-origin: left; animation: rb-barin calc(600ms * var(--rb-mo)) var(--rb-ease) backwards; animation-delay: calc(var(--i, 0) * 40ms * var(--rb-mo)); }
@M .rb-ins-undo { animation: rb-rowin calc(300ms * var(--rb-mo)) var(--rb-ease) backwards; }
@M .rb-scan-ring circle + circle { transition: stroke-dashoffset 200ms linear; }
@M .rb-scan-check { stroke-dasharray: 1; animation: rb-draw calc(450ms * var(--rb-mo)) var(--rb-ease) backwards; }
@M .rb-sig-cur { stroke-dasharray: 1; animation: rb-draw calc(1100ms * var(--rb-mo)) var(--rb-ease) backwards; }
@M input[name="tags"] { transition: border-color calc(180ms * var(--rb-mo)), box-shadow calc(300ms * var(--rb-mo)) var(--rb-ease); }
@M input[name="tags"]:focus { box-shadow: 0 0 0 4px color-mix(in srgb, var(--rb-accent) 18%, transparent); }
@keyframes rb-dr-flash { from { box-shadow: 0 0 0 6px color-mix(in srgb, var(--rb-accent) 55%, transparent); } to { box-shadow: 0 0 0 6px transparent; } }
@M .rb-dr.rb-dr-in .rb-card-body > * { animation: rb-rowin calc(320ms * var(--rb-mo)) var(--rb-ease) backwards; animation-delay: calc((var(--i, 0) * 30ms + 60ms) * var(--rb-mo)); }
@M .rb-dr-item.rb-dr-new { animation: rb-rowin calc(300ms * var(--rb-mo)) var(--rb-ease) backwards; animation-delay: calc(var(--i, 0) * 30ms * var(--rb-mo)); }
@M .rb-dr-chip.rb-dr-new { animation: rb-rowin calc(260ms * var(--rb-mo)) var(--rb-ease) backwards; animation-delay: calc(var(--i, 0) * 22ms * var(--rb-mo)); }
@M .rb-dr-morph { animation: rb-morph calc(300ms * var(--rb-mo)) var(--rb-ease) backwards; }
@M .rb-dr-filled, .rb-dr-item.rb-dr-sent { animation: rb-dr-flash calc(800ms * var(--rb-mo)) var(--rb-ease); }
@M .rb-dr-item.rb-dr-out { height: 0 !important; margin: 0; padding-top: 0; padding-bottom: 0; border-width: 0; opacity: 0; overflow: hidden; transition: all calc(300ms * var(--rb-mo)) var(--rb-ease); }
}
`.replace(/@M /g, 'html:not(.rb-reduce-motion) ');

  function injectStyles() {
    let node = document.getElementById('rb-enhancer-css');
    if (!node) {
      node = document.createElement('style');
      node.id = 'rb-enhancer-css';
      document.head.appendChild(node);
    }
    node.textContent = DS.CSS + rootCss() + CSS_BASE + CSS_PAL + CSS_SITE + CSS_DRAWER + CSS_MO + CSS_FEED + (MOBILE ? CSS_MOBILE : '');
    loadWebFonts(false);
    loadCustomFonts();
  }

  // Re-applies everything that depends on settings. Called at start and after every change.
  function apply() {
    injectStyles();
    const root = document.documentElement;
    root.classList.toggle('rb-mobile', MOBILE);
    root.classList.toggle('ds-mobile', MOBILE);
    if (MOBILE && document.head && !document.querySelector('meta[name="viewport"]')) {
      const m = document.createElement('meta'); // without it a phone lays the page out 980 px wide
      m.name = 'viewport';
      m.content = 'width=device-width, initial-scale=1';
      document.head.appendChild(m);
    }
    root.classList.toggle('rb-reduce-motion', !!settings.reduceMotion);
    root.classList.toggle('ds-reduce-motion', !!settings.reduceMotion);
    root.classList.toggle('rb-no-badges', !settings.showBadges);
    root.classList.toggle('rb-debug-blur', !!settings.debugBlur);
    root.classList.toggle('rb-site', !!settings.siteTheme);
    root.classList.toggle('rb-hide-header', !!settings.hideHeader);
    root.classList.toggle('rb-hide-side', !!settings.hideSide);
    root.classList.toggle('rb-hide-paginator', !settings.showPaginator);
    if (document.body && !document.querySelector('.rb-edge')) {
      ['top', 'left'].forEach((side) => document.body.appendChild(el('div', 'rb-edge rb-edge-' + side)));
    }
    syncDrawer();
    if (!settings.keyboardNav) setCursor(null);
    // Re-bind infinite scroll when its settings change (safe no-op off list pages).
    if (typeof setupInfiniteScroll === 'function') setupInfiniteScroll();
  }

  /* ==========================================================================
   * mobile: swipe in the viewer, tap on thumbs (no tap-left/right zones)
   * ======================================================================== */
  function bindViewerSwipe(stage) {
    if (!stage || stage.dataset.rbSwipe) return;
    stage.dataset.rbSwipe = '1';
    let x0 = 0, y0 = 0, t0 = 0, tracking = false;
    const threshold = 56;
    stage.addEventListener('touchstart', (e) => {
      if (!VIEW.open || e.touches.length !== 1) return;
      if (VIEW.zoom.s > 1.001) return; // zoomed in: the finger pans, it does not page
      // Leave video controls, buttons and the info card alone.
      if (e.target.closest('.rb-vp-bar, .rb-btn-stack, .rb-card, button, input, a')) return;
      const t = e.touches[0];
      x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); tracking = true;
    }, { passive: true });
    stage.addEventListener('touchend', (e) => {
      if (!tracking || !VIEW.open) { tracking = false; return; }
      tracking = false;
      const t = e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - x0;
      const dy = t.clientY - y0;
      if (Date.now() - t0 > 700) return;
      if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.15) stepViewer(dx < 0 ? 1 : -1);
      else if (dy > threshold) closeViewer();
    }, { passive: true });
  }

  // A short tap on a thumb opens the viewer. Android long-press menus (Sideraven, Chrome) are blocked.
  function mobileThumbTap(container) {
    if (!container || container.dataset.rbTap) return;
    container.dataset.rbTap = '1';
    const killMenu = (e) => { e.preventDefault(); e.stopPropagation(); };
    container.addEventListener('contextmenu', killMenu, true);
    const img = container.querySelector('img');
    if (img) {
      img.setAttribute('draggable', 'false');
      img.addEventListener('contextmenu', killMenu, true);
    }
    const link = container.querySelector('a');
    if (link) link.addEventListener('contextmenu', killMenu, true);

    let sx = 0, sy = 0, t0 = 0, moved = false, opened = false;
    const open = (e) => {
      if (moved || opened || VIEW.open) return;
      opened = true;
      if (e) {
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      }
      openViewerFrom(container);
      setTimeout(() => { opened = false; }, 400);
    };
    container.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      sx = e.clientX; sy = e.clientY; t0 = Date.now(); moved = false; opened = false;
    }, { passive: true });
    container.addEventListener('pointermove', (e) => {
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 14) moved = true;
    }, { passive: true });
    // Fast path: fire on lift, before the browser decides this is a long-press.
    container.addEventListener('pointerup', (e) => {
      if (moved || Date.now() - t0 > 420) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target.closest && e.target.closest('.rb-vmute, .rb-why')) return;
      open(e);
    }, true);
    container.addEventListener('click', (e) => {
      if (e.target.closest && e.target.closest('.rb-vmute, .rb-why')) return;
      if (VIEW.open) { e.preventDefault(); e.stopPropagation(); return; }
      if (moved) return;
      open(e);
    }, true);
  }

  /* ==========================================================================
   * toast
   * ======================================================================== */
  // kind: 'pink' (default), 'neutral', 'error'
  function showToast(message, kind, opts) {
    if (!message) return;
    if (kind === 'error') sfx('error');
    document.querySelectorAll('.rb-toast').forEach((t) => t.remove());
    const toast = el('div', 'rb-toast rb-root' +
      (kind === 'neutral' ? ' rb-toast-neutral' : kind === 'error' ? ' rb-toast-error' : ''));
    toast.appendChild(iconNode(kind === 'error' ? 'x' : kind === 'neutral' ? 'check' : 'heart', 16));
    toast.appendChild(el('span', null, message));
    if (opts && typeof opts.undo === 'function') {
      const ub = el('button', 'rb-toast-undo', 'Undo');
      ub.type = 'button';
      ub.addEventListener('click', (e) => { e.stopPropagation(); clearTimeout(tm); out(); opts.undo(); });
      toast.appendChild(ub);
    }
    const bar = el('span', 'rb-toast-bar');
    bar.style.animationDuration = settings.devToastMs + 'ms';
    toast.appendChild(bar);
    toast.setAttribute('popover', 'manual');
    document.body.appendChild(toast);
    // Popover puts the toast in the browser's top layer, above any z-index on the page.
    if (typeof toast.showPopover === 'function') {
      try { toast.showPopover(); } catch (e) { /* older browser: z-index fallback */ }
    }
    requestAnimationFrame(() => toast.classList.add('show'));
    // Hovering a toast pauses its countdown.
    let left = settings.devToastMs, started = 0, tm = 0;
    const out = () => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 400); };
    const arm = () => { started = Date.now(); tm = setTimeout(out, Math.max(300, left)); };
    toast.addEventListener('pointerenter', () => { clearTimeout(tm); left -= Date.now() - started; });
    toast.addEventListener('pointerleave', arm);
    arm();
  }

  /* ==========================================================================
   * tooltip: replaces the browser's own title= tooltips
   * ======================================================================== */
  // The label also names controls that have no visible text of their own.
  function setTip(node, text) {
    node.setAttribute('data-rb-tip', text);
    node.setAttribute('aria-label', text);
  }
  function bindTips() {
    if (!MOBILE) DS.bindTips('data-rb-tip');
  }

  function consume(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  /* ==========================================================================
   * viewer (full-size preview with prev/next, favorite and open-post)
   * ======================================================================== */
  const VIEW = {
    open: false,
    pending: null, // a video that is still loading, not yet shown
    cover: null, // the launched mini, on top until the Viewer shows the same media
    items: [],
    index: 0,
    token: 0,
    backdrop: null,
    stage: null,
    stack: null,
    media: null,
    zoom: { s: 1, x: 0, y: 0, moved: false, drag: null },
    star: null,
    counter: null,
  };

  function buildViewer() {
    if (VIEW.backdrop) return;
    const backdrop = el('div', 'rb-modal rb-root');
    const stage = el('div', 'rb-content-wrapper');
    const stack = el('div', 'rb-btn-stack');

    const closeBtn = el('button', 'rb-icon-btn');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.innerHTML = icon('x', 18);
    closeBtn.addEventListener('click', closeViewer);

    const star = el('button', 'rb-icon-btn');
    star.type = 'button';
    star.setAttribute('aria-label', 'Favorite');
    star.innerHTML = icon('heart', 18);
    star.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleCurrentFavorite();
    });

    const info = el('aside', 'rb-card');
    info.setAttribute('aria-label', 'Post details');
    info.setAttribute('aria-hidden', 'true');

    const counter = el('div', 'rb-counter');
    stack.append(closeBtn, star);
    if (MOBILE) {
      // Phones have no O key and no side card hotkey: give Info and Open-post their own buttons.
      const infoBtn = el('button', 'rb-icon-btn');
      infoBtn.type = 'button';
      infoBtn.setAttribute('aria-label', 'Post info');
      infoBtn.innerHTML = icon('info', 18);
      infoBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleInfo(); });
      const openPostBtn = el('button', 'rb-icon-btn');
      openPostBtn.type = 'button';
      openPostBtn.setAttribute('aria-label', 'Open post page');
      openPostBtn.innerHTML = icon('maximize', 18);
      openPostBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const it = VIEW.items[VIEW.index];
        if (it && it.id) location.href = postPageUrl(it.id);
      });
      stack.append(infoBtn, openPostBtn);
      backdrop.addEventListener('contextmenu', (e) => {
        if (e.target.closest('.rb-expanded, .rb-vp, video, img')) { e.preventDefault(); e.stopPropagation(); }
      }, true);
    }
    stage.appendChild(stack);
    backdrop.append(stage, info, counter);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeViewer();
    });
    document.body.appendChild(backdrop);

    Object.assign(VIEW, { backdrop, stage, stack, star, counter, info });
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => fitInfo()).observe(stage);
    window.addEventListener('resize', fitInfo);
  }

  function makeImg(src, loading) {
    const img = el('img', 'rb-expanded' + (loading ? ' rb-loading' : ''));
    img.alt = '';
    img.draggable = false;
    img.src = src;
    if (!loading) {
      img.onerror = () => showToast('Full-size image failed to load.', 'error');
    } else {
      // The thumbnail is tiny: stretch it to the space the real file will fill, so the blur reads as the same picture.
      img.addEventListener('load', () => {
        const nw = img.naturalWidth;
        const nh = img.naturalHeight;
        if (!nw || !nh) return;
        const k = Math.min(window.innerWidth * 0.9 / nw, window.innerHeight * 0.9 / nh);
        img.style.width = Math.round(nw * k) + 'px';
        img.style.height = Math.round(nh * k) + 'px';
      });
    }
    return img;
  }

  // Video player of the Viewer and the post page: PMVHaven-style bar (play, J/L 15 s skips, volume, time, scrubber, fullscreen).
  // In the Viewer the default is 100% with sound, and only a mute that the user chose is remembered.
  // The old key, rb_player_vol, also held mutes that the browser caused, so it is not read anymore.
  const VOL_KEY = 'rb_player_mute';
  function playerVol() {
    try {
      const v = jparse(GM_getValue(VOL_KEY, '{}'));
      return { v: 1, m: !!v.m };
    } catch (e) { return { v: 1, m: false }; }
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const x = String(sec % 60).padStart(2, '0');
    return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : m + ':' + x;
  }

  function makeVideo(src) {
    const v = el('video', 'rb-expanded');
    v.src = src;
    v.playsInline = true;
    v.preload = 'metadata';
    const saved = playerVol();
    v.volume = 1;
    v.muted = saved.m;
    let forced = false;
    v.addEventListener('volumechange', () => {
      if (forced && v.muted) return;
      forced = false;
      GM_setValue(VOL_KEY, jstr({ v: v.volume, m: v.muted }));
    });
    const wrap = dressVideo(v, () => { v.volume = 1; });
    v.autoplay = true;
    // An interrupted start is tried again with sound. If that fails too, or the browser refuses sound before a click,
    // the video plays muted, which is not saved as the user's choice (volumechange fires later, so the flag stays up until the sound is back).
    const start = (again) => {
      const p = v.play();
      if (p) p.catch((e) => {
        if (!v.hasAttribute('src')) return; // killMedia dropped it
        if (e.name !== 'NotAllowedError' && !again) { start(true); return; }
        if (v.muted) return;
        forced = true;
        v.muted = true;
        start(true);
      });
    };
    start();
    wrap._vp.start = () => { if (v.paused) start(); };
    return wrap;
  }

  // Puts a <video> inside the player, where it stands. onUnmute sets the volume that Mute comes back to.
  function dressVideo(v, onUnmute) {
    const wrap = el('div', 'rb-vp');
    if (v.parentNode) v.replaceWith(wrap);
    const btn = (ico, title, fn) => {
      const b = el('button', 'rb-vp-btn');
      b.type = 'button';
      setTip(b, title);
      b.appendChild(iconNode(ico, 18));
      b.addEventListener('click', (e) => { e.stopPropagation(); fn(); b.blur(); });
      return b;
    };
    const toggle = () => { if (v.paused) { const p = v.play(); if (p) p.catch(() => {}); } else v.pause(); };
    const skip = (d) => { if (isFinite(v.duration)) v.currentTime = Math.min(v.duration, Math.max(0, v.currentTime + d)); };
    const mute = () => { v.muted = !v.muted; if (!v.muted) onUnmute(); };
    const fs = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (wrap.requestFullscreen) wrap.requestFullscreen().catch(() => {}); };

    const buf = el('div', 'rb-vp-buf');
    const played = el('div', 'rb-vp-played');
    const thumb = el('div', 'rb-vp-thumb');
    const rail = el('div', 'rb-vp-rail');
    rail.append(buf, played, thumb);
    const track = el('div', 'rb-vp-track');
    track.appendChild(rail);

    const playBtn = btn('play', 'Play or pause', toggle);
    const muteBtn = btn('volume', 'Mute', mute);
    const slider = el('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.setAttribute('aria-label', 'Volume');
    slider.addEventListener('input', () => { v.volume = slider.value / 100; v.muted = v.volume === 0; });
    slider.addEventListener('keydown', (e) => e.stopPropagation());
    const volWrap = el('div', 'rb-vp-vol');
    volWrap.appendChild(slider);
    const volBox = el('div', 'rb-vp-volbox');
    volBox.append(muteBtn, volWrap);
    const time = el('div', 'rb-vp-time');
    const row = el('div', 'rb-vp-row');
    row.append(playBtn, btn('back15', 'Back 15 seconds', () => skip(-15)), btn('fwd15', 'Forward 15 seconds', () => skip(15)), volBox, time, el('div', 'rb-vp-grow'), btn('maximize', 'Fullscreen', fs));
    const bar = el('div', 'rb-vp-bar');
    bar.append(track, row);
    wrap.append(v, bar);

    const paint = () => {
      const d = v.duration;
      const p = isFinite(d) && d > 0 ? v.currentTime / d : 0;
      played.style.width = p * 100 + '%';
      thumb.style.left = p * 100 + '%';
      const b = v.buffered;
      buf.style.width = isFinite(d) && d > 0 && b.length ? (b.end(b.length - 1) / d) * 100 + '%' : '0';
      time.replaceChildren(document.createTextNode(fmtTime(v.currentTime)), el('span', null, ' / '), document.createTextNode(fmtTime(d)));
    };
    ['timeupdate', 'progress', 'loadedmetadata', 'durationchange', 'seeked'].forEach((ev) => v.addEventListener(ev, paint));
    const playIcon = () => playBtn.replaceChildren(iconNode(v.paused ? 'play' : 'pause', 18));
    v.addEventListener('play', playIcon);
    v.addEventListener('pause', playIcon);
    v.addEventListener('volumechange', () => {
      muteBtn.replaceChildren(iconNode(v.muted || v.volume === 0 ? 'mute' : 'volume', 18));
      slider.value = v.muted ? 0 : Math.round(v.volume * 100);
    });
    v.addEventListener('click', (e) => {
      if (VIEW.open && VIEW.zoom.moved) return;
      if (VIEW.open && e.pointerType === 'touch') wrap._vp.wake(); // a tap in the Viewer only shows the bar
      else toggle();
    });
    v.addEventListener('dblclick', fs);

    // Scrub by pressing and dragging on the rail.
    const seekTo = (e) => {
      const r = rail.getBoundingClientRect();
      if (isFinite(v.duration)) v.currentTime = v.duration * Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    };
    track.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      track.setPointerCapture(e.pointerId);
      wrap.classList.add('rb-vp-scrub');
      seekTo(e);
    });
    track.addEventListener('pointermove', (e) => { if (wrap.classList.contains('rb-vp-scrub')) seekTo(e); });
    ['pointerup', 'pointercancel'].forEach((ev) => track.addEventListener(ev, () => wrap.classList.remove('rb-vp-scrub')));

    // Controls fade while playing and the pointer is still; paused always shows them.
    let idleT = 0;
    const wake = () => {
      wrap.classList.remove('rb-vp-idle');
      clearTimeout(idleT);
      if (!v.paused) idleT = setTimeout(() => { if (!wrap.classList.contains('rb-vp-scrub')) wrap.classList.add('rb-vp-idle'); }, 2500);
    };
    wrap.addEventListener('pointermove', wake);
    v.addEventListener('play', wake);
    v.addEventListener('pause', wake);

    wrap._vp = { toggle, skip, mute, wake };
    playIcon();
    v.dispatchEvent(new Event('volumechange'));
    paint();
    return wrap;
  }

  // A removed <video> keeps loading and (it autoplays) keeps playing sound, so stop and unload it before dropping it.
  function killMedia(node) {
    if (!node) return;
    (node.tagName === 'VIDEO' ? [node] : [...node.querySelectorAll('video')]).forEach((v) => {
      v.pause();
      v.removeAttribute('src');
      v.load();
    });
    node.remove();
  }

  // Keep the blurred thumbnail until the real file has loaded, then sharpen into it (as in Shake-to-Preview).
  function revealMedia(node, token, isVideo) {
    let done = false;
    let tm = 0;
    const show = () => {
      if (done) return;
      done = true;
      clearTimeout(tm);
      if (!VIEW.open || token !== VIEW.token) { killMedia(node); return; }
      VIEW.pending = null;
      VIEW.stage.classList.remove('rb-wait');
      const covered = VIEW.cover && VIEW.cover.hq;
      if (!covered) node.classList.add('rb-sharpen'); // the mini already showed it sharp
      setMedia(node);
      if (node._vp) node._vp.start(); // a browser can pause a video that is not on the page yet
      if (covered) uncover();
    };
    tm = setTimeout(show, 15000);
    const src = isVideo ? node.querySelector('video') : node;
    if (!src) { show(); return; }
    if (VIEW.cover && VIEW.cover.hq) {
      // The swap must be invisible: wait for a decoded image, or for the video to reach the mini's moment.
      if (isVideo) {
        const ready = () => { if (!src.seeking && src.readyState >= 2) show(); };
        ['loadeddata', 'seeked', 'canplay'].forEach((ev) => src.addEventListener(ev, ready));
        src.addEventListener('error', show, { once: true });
      } else src.decode().then(show, show);
      return;
    }
    if (isVideo) {
      src.addEventListener('loadeddata', show, { once: true });
      src.addEventListener('error', show, { once: true });
    } else if (src.complete && src.naturalWidth) show();
    else {
      src.addEventListener('load', show, { once: true });
      src.addEventListener('error', show, { once: true });
    }
  }

  function dropCover(fade) {
    const c = VIEW.cover;
    if (!c) return;
    VIEW.cover = null;
    if (!fade || moOff()) { killMedia(c.node); return; }
    c.node.style.opacity = '0';
    setTimeout(() => killMedia(c.node), 220);
  }
  // Show the Viewer's media under the mini, then take the mini away once it has painted.
  function uncover() {
    const c = VIEW.cover;
    VIEW.backdrop.classList.remove('rb-covered');
    if (!c) return;
    c.node.style.transition = 'none';
    c.node.style.boxShadow = 'none'; // the media brings its own
    requestAnimationFrame(() => requestAnimationFrame(() => { if (VIEW.cover === c) dropCover(); }));
  }

  function setMedia(node) {
    killMedia(VIEW.media);
    resetZoom();
    VIEW.media = node;
    if (node) VIEW.stage.insertBefore(node, VIEW.stack);
  }

  function refreshStar() {
    const item = VIEW.items[VIEW.index];
    VIEW.star.classList.toggle('favorited', !!(item && isFav(item.id)));
  }

  async function toggleCurrentFavorite() {
    await toggleFavorite(VIEW.items[VIEW.index]);
    refreshStar();
  }

  // Position badge, then keycap hints. Hints drop out on narrow screens.
  function renderCounter() {
    const hints = [
      [['←', '→'], 'navigate', ''],
      [['F'], 'favorite', ''],
      [['O'], 'open post', 'rb-opt'],
    ];
    const cur = VIEW.items[VIEW.index];
    if (cur && cur.video) {
      hints.push([['Space'], 'play', 'rb-opt']);
      hints.push([['J', 'L'], '15 s', 'rb-opt']);
    }
    hints.push([['Scroll'], 'zoom', 'rb-opt']);
    hints.push([['Esc'], 'close', '']);
    const total = VIEW.items.length, cur0 = VIEW.index;
    const nav = (dir) => {
      const b = el('button', 'rb-counter-nav');
      b.type = 'button';
      b.setAttribute('aria-label', dir < 0 ? 'Previous' : 'Next');
      b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (dir < 0 ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6') + '"/></svg>';
      b.disabled = dir < 0 && cur0 <= 0;
      b.addEventListener('click', (e) => { e.stopPropagation(); stepViewer(dir); });
      return b;
    };
    const ticks = el('span', 'rb-ticks');
    const win = Math.min(7, total), start = Math.max(0, Math.min(cur0 - 3, total - win));
    for (let i = start; i < start + win; i++) ticks.appendChild(el('span', 'rb-tickdot' + (i === cur0 ? ' on' : '')));
    const pos = el('span', 'rb-counter-pos', (cur0 + 1) + ' / ' + total);
    const nodes = [nav(-1), ticks, pos, nav(1)];
    hints.forEach(([keys, label, cls]) => {
      nodes.push(el('span', 'rb-counter-sep'));
      const h = el('span', 'rb-counter-hint' + (cls ? ' ' + cls : ''));
      keys.forEach((k) => h.appendChild(el('kbd', 'ds-kbd', k)));
      h.appendChild(el('span', null, label));
      nodes.push(h);
    });
    const oldPos = VIEW.counter.querySelector('.rb-counter-pos');
    const moved = oldPos && oldPos.textContent !== pos.textContent;
    VIEW.counter.replaceChildren(...nodes);
    if (moved) retrig(pos, 'rb-tick', 500);
  }

  // A keycap in the counter bar presses down when its key is used.
  function pressKey(k) {
    const map = { ArrowLeft: '\u2190', ArrowRight: '\u2192', Escape: 'Esc', ' ': 'Space' };
    const want = map[k] || (k && k.length === 1 ? k.toUpperCase() : '');
    if (!want) return;
    setTimeout(() => {
      if (VIEW.counter) VIEW.counter.querySelectorAll('kbd').forEach((n) => { if (n.textContent === want) retrig(n, 'rb-press', 300); });
    }, 0);
  }

  /* ---------- Post info card (O) ---------- */
  const TAG_GROUPS = [
    ['model', 'Model'], ['artist', 'Artist'], ['copyright', 'Copyright'],
    ['character', 'Character'], ['meta', 'Meta'], ['general', 'General'],
  ];
  const DETAILS = new Map();

  function tagTypeOf(a) {
    if (a.classList.contains('model')) return 'model';
    for (const t of ['artist', 'copyright', 'character']) if (a.classList.contains(t)) return t;
    if (a.classList.contains('metadata')) return 'meta';
    const m = (a.className || '').match(/tag-type-([a-z]+)/);
    if (!m) return 'general';
    return m[1] === 'metadata' || m[1] === 'tagme' ? 'meta' : m[1];
  }

  function parsePostDetails(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const out = { tags: [], comments: [], by: '', date: '', score: '', title: '' };
    const h6 = doc.querySelector('#tagLink h6');
    if (h6) out.title = h6.textContent.replace(/\s+/g, ' ').trim();
    const seen = new Set();
    doc.querySelectorAll('a.model, a.artist, a.copyright, a.character, a.metadata, a[class*="tag-type-"]').forEach((a) => {
      const m = (a.getAttribute('href') || '').match(/[?&]tags=([^&]+)/);
      if (!m) return;
      const name = decodeURIComponent(m[1].replace(/\+/g, ' '));
      if (seen.has(name)) return;
      seen.add(name);
      out.tags.push({ name, type: tagTypeOf(a) });
    });
    const tl = doc.querySelector('#tagLink');
    if (tl) {
      const txt = tl.textContent.replace(/\s+/g, ' ');
      const d = txt.match(/Posted at (.+?) by (\S+)/);
      if (d) { out.date = d[1].trim(); out.by = d[2].trim(); }
      const pl = tl.querySelector('a[href*="s=profile"]');
      if (pl) out.profile = new URL(pl.getAttribute('href'), location.origin).href;
      const sc = tl.querySelector('[id^="psc"]');
      if (sc) out.score = sc.textContent.trim();
    }
    doc.querySelectorAll('.userComment').forEach((c) => {
      const head = c.firstElementChild;
      const author = head && head.querySelector('a') ? head.querySelector('a').textContent.trim() : 'anonymous';
      const meta = (c.querySelector('b') || {}).textContent || '';
      const dm = meta.match(/Posted on (\S+ \S+)/);
      const sm = meta.match(/Score:\s*(-?\d+)/);
      const body = c.querySelector('div[style*="font-size: .8em"]');
      out.comments.push({
        author, date: dm ? dm[1] : '', score: sm ? sm[1] : '',
        text: body ? body.textContent.trim() : '',
      });
    });
    return out;
  }

  function fetchPostDetails(id) {
    if (DETAILS.has(id)) return DETAILS.get(id);
    const pr = fetch(postPageUrl(id), { credentials: 'include' })
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(parsePostDetails);
    pr.catch(() => DETAILS.delete(id));
    DETAILS.set(id, pr);
    if (DETAILS.size > 60) DETAILS.delete(DETAILS.keys().next().value);
    return pr;
  }

  // With the details card open the media shrinks to the space left of it instead of sitting under it.
  function fitInfo() {
    const b = VIEW.backdrop, w = VIEW.stage;
    if (!b || !w || !VIEW.info || !b.classList.contains('rb-info-open') || MOBILE) return;
    const gap = parseFloat(getComputedStyle(VIEW.info).right) || 16;
    const cardW = VIEW.info.offsetWidth;
    const ww = w.offsetWidth;
    if (!ww) return;
    const s = Math.min(1, (window.innerWidth - cardW - gap * 4) / ww);
    w.style.setProperty('--rb-info-s', Math.max(0.3, s).toFixed(4));
    w.style.setProperty('--rb-info-dx', (-(cardW + gap * 2) / 2).toFixed(1) + 'px');
  }

  function toggleInfo() {
    if (!VIEW.info) return;
    const on = !VIEW.backdrop.classList.contains('rb-info-open');
    VIEW.backdrop.classList.toggle('rb-info-open', on);
    if (on) fitInfo();
    VIEW.info.setAttribute('aria-hidden', on ? 'false' : 'true');
    if (on) renderInfo();
    syncBack();
  }

  // Starred tags: canonical names (underscores, lowercase), kept in the order they were starred.
  const STAR_KEY = 'rb_star_tags';
  let starSetCache = null;
  function canonTag(name) { return String(name || '').trim().replace(/\s+/g, '_').toLowerCase(); }
  // Stars, constellations and pins: read tolerantly, mirrored into localStorage on every write.
  // If the Tampermonkey copy is missing or unparseable, the _prev copy or the mirror is used and written back.
  const PREF_KEYS_LIVE = ['rb_star_tags', 'rb_star_names', 'rb_star_pos', 'rb_star_cuts', 'rb_star_links', 'rb_search_pins'];
  const PREF_MIRROR = 'rbe:';
  const prefOk = (v) => { if (typeof v !== 'string') return false; try { jparse(v); return true; } catch (e) { return false; } };
  function mirrorGet(k) { try { return localStorage.getItem(PREF_MIRROR + k); } catch (e) { return null; } }
  function setPref(k, v, quiet) {
    GM_setValue(k, v);
    if (!quiet) cloudTouch();
    try { localStorage.setItem(PREF_MIRROR + k, v); } catch (e) { /* mirror is optional */ }
  }
  function getPref(k, def) {
    let v = GM_getValue(k);
    if (v !== undefined && typeof v !== 'string') { try { v = jstr(v); } catch (e) { v = undefined; } } // older builds could store raw arrays or objects
    if (prefOk(v)) return v;
    for (const c of [GM_getValue(k + '_prev'), mirrorGet(k)]) {
      if (!prefOk(c)) continue;
      GM_setValue(k, c);
      if (c !== '[]' && c !== '{}') setTimeout(() => { try { showToast('Restored your stars from a backup copy.', 'neutral'); } catch (e) { /* page not ready */ } }, 1500);
      return c;
    }
    return def;
  }
  function dropPref(k) {
    cloudWipe([k]);
    GM_deleteValue(k);
    GM_deleteValue(k + '_prev');
    try { localStorage.removeItem(PREF_MIRROR + k); } catch (e) { /* mirror is optional */ }
  }
  function syncPrefMirror() {
    PREF_KEYS_LIVE.forEach((k) => { const v = getPref(k, null); if (v != null) { try { localStorage.setItem(PREF_MIRROR + k, v); } catch (e) { /* mirror is optional */ } } });
  }

  function starTags() {
    try {
      const v = jparse(getPref(STAR_KEY, '[]'));
      return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
    } catch (e) { return []; }
  }
  function isStarTag(name) { return starTags().includes(canonTag(name)); }
  function toggleStarTag(name) {
    const k = canonTag(name);
    const raw = getPref(STAR_KEY, '[]');
    let list;
    try { list = jparse(raw); } catch (e) { list = null; }
    if (!Array.isArray(list)) { showToast('Star list unreadable, nothing was changed.', 'error'); return isStarTag(k); }
    list = list.filter((x) => typeof x === 'string');
    const next = list.includes(k) ? list.filter((x) => x !== k) : [...list, k];
    GM_setValue(STAR_KEY + '_prev', raw); // one step back, in case a save ever goes wrong
    setPref(STAR_KEY, jstr(next));
    starSetCache = null;
    document.dispatchEvent(new CustomEvent('rb-stars'));
    sfx(next.includes(k) ? 'starOn' : 'starOff');
    return next.includes(k);
  }

  function starSet() { return starSetCache || (starSetCache = new Set(starTags())); }
  // Tile tags are comma separated, so a multi-word tag matches exactly.
  function markStarTile(c, img) {
    const set = starSet();
    c.classList.toggle('rb-star-hit', set.size > 0 && tagList(img.dataset.rbTags).some((t) => set.has(t)));
  }
  function refreshStarTiles() {
    document.querySelectorAll('.rb-thumb').forEach((c) => {
      const img = c.querySelector('img');
      if (img) markStarTile(c, img);
    });
  }

  // Constellation names: stored per member tag, so a cluster keeps its name as stars join it.
  const NAMES_KEY = 'rb_star_names';
  function starNames() {
    try {
      const v = jparse(getPref(NAMES_KEY, '{}'));
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch (e) { return {}; }
  }
  function nameConstellation(members, label) {
    const all = starNames();
    const text = String(label).trim().slice(0, 40);
    members.forEach((n) => { if (text) all[n] = text; else delete all[n]; });
    setPref(NAMES_KEY, jstr(all));
    sfx('rename');
  }

  // Positions you dragged stars to, and links you cut (so co-occurrence does not bring them back).
  const POS_KEY = 'rb_star_pos';
  const CUT_KEY = 'rb_star_cuts';
  function starPos() {
    try {
      const v = jparse(getPref(POS_KEY, '{}'));
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch (e) { return {}; }
  }
  function saveStarPos(n, nx, ny) {
    const all = starPos();
    all[n] = [+nx.toFixed(4), +ny.toFixed(4)];
    setPref(POS_KEY, jstr(all));
  }
  function starCuts() {
    try {
      const v = jparse(getPref(CUT_KEY, '[]'));
      return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
    } catch (e) { return []; }
  }
  // Cut every link of one star, so it leaves its constellation. Returns how many links were cut.
  function detachStar(n) {
    const links = starLinks();
    const mine = links.filter((k) => k.split('|').includes(n));
    if (!mine.length) return 0;
    sfx('cut');
    setPref(LINK_KEY, jstr(links.filter((k) => !mine.includes(k))));
    setPref(CUT_KEY, jstr([...new Set([...starCuts(), ...mine])]));
    return mine.length;
  }
  // Link two stars, or cut the link if they already have one. Returns true when they end up linked.
  function toggleStarLink(a, b) {
    const key = [a, b].sort().join('|');
    const links = starLinks();
    const cuts = starCuts();
    if (links.includes(key)) {
      sfx('cut');
      setPref(LINK_KEY, jstr(links.filter((k) => k !== key)));
      if (!cuts.includes(key)) setPref(CUT_KEY, jstr([...cuts, key]));
      return false;
    }
    sfx('link');
    setPref(LINK_KEY, jstr([...links, key]));
    setPref(CUT_KEY, jstr(cuts.filter((k) => k !== key)));
    return true;
  }

  // Links are made by hand only: drop one star on another.
  const LINK_KEY = 'rb_star_links';
  function starLinks() {
    try {
      const v = jparse(getPref(LINK_KEY, '[]'));
      return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
    } catch (e) { return []; }
  }
  // Favorite Constellation: starred tags are stars; linked tags are pulled together by a small force layout.
  const SKY = { seen: new Set(), grew: new Map(), edgeSeen: new Set(), edgeGrew: new Map(), cam: null, layout: null, keep: false };
  // The map is bigger than the pane: one canvas of room on every side (3 x 3 canvases), zoom out to 0.3x to see it all.
  const SKY_PAD = 1;
  const SKY_MIN_ZOOM = 0.3;
  const SKY_TINTS = ['#c2674a', '#5e8f86', '#8b9a4a', '#5a74a0', '#c99a3f', '#8a5a86', '#b0607a', '#4f8f6a'];
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const clampTo = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const TAU = Math.PI * 2;
  const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
  const easeOutBack = (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
  const hexToRgb = (hex) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    const n = m ? parseInt(m[1], 16) : 0xf97316;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  // Sky colours by local hour; neighbouring hours blend, so the sky drifts through night, dawn, day and dusk.
  // Rows: hour, top, middle, bottom, horizon glow colour, horizon strength, how visible the dust is.
  const SKY_NIGHT = [[12, 19, 71], [8, 13, 46], [4, 5, 15], [0, 0, 0], 0, 1];
  const SKY_DAY = [[22, 48, 111], [29, 79, 154], [46, 123, 191], [255, 255, 255], 0.1, 0.35];
  const SKY_HOURS = [
    [0, ...SKY_NIGHT], [5, ...SKY_NIGHT],
    [6.5, [30, 34, 98], [88, 58, 128], [120, 70, 110], [255, 150, 110], 0.35, 0.6],
    [9, ...SKY_DAY], [16.5, ...SKY_DAY],
    [18.5, [24, 28, 84], [74, 44, 120], [140, 64, 100], [255, 120, 90], 0.38, 0.6],
    [21, ...SKY_NIGHT], [24, ...SKY_NIGHT],
  ];
  function skyPalette(date) {
    const hr = date.getHours() + date.getMinutes() / 60;
    let i = 1;
    while (i < SKY_HOURS.length - 1 && SKY_HOURS[i][0] < hr) i++;
    const a = SKY_HOURS[i - 1];
    const b = SKY_HOURS[i];
    const k = clamp01((hr - a[0]) / (b[0] - a[0]));
    const mix = (x, y) => (Array.isArray(x) ? x.map((v, j) => Math.round(v + (y[j] - v) * k)) : x + (y - x) * k);
    return { top: mix(a[1], b[1]), mid: mix(a[2], b[2]), bot: mix(a[3], b[3]), hor: mix(a[4], b[4]), ha: mix(a[5], b[5]), dust: mix(a[6], b[6]) };
  }
  const rgbStr = (c) => 'rgb(' + c.join(',') + ')';

  // Soft round glow: a radial gradient that fades to nothing at its edge.
  function skyGlow(c, x, y, rad, rgb, alpha) {
    if (alpha <= 0.001 || rad <= 0) return;
    const col = rgb[0] + ',' + rgb[1] + ',' + rgb[2];
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(' + col + ',' + alpha.toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + col + ',0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, rad, 0, TAU);
    c.fill();
  }
  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function seededRandom(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Deterministic force layout: stars repel, linked stars pull to a short distance, everything drifts to the middle.
  function starLook(n) {
    const r = seededRandom(hashStr(n) ^ 0x9e3779b9);
    return { ph: r() * 6.283, tint: ['#ffffff', '#e4ecff', '#fff1d6', '#ffd6ea'][Math.floor(r() * 4)] };
  }
  // The satellite sends "HELLO GOONER" in Morse (50 ms per unit, about 6 s). One click at a time.
  const MORSE = { H: '....', E: '.', L: '.-..', O: '---', G: '--.', N: '-.', R: '.-.' };
  let morseUntil = 0;
  function playBeep() {
    try {
      const ctx = audioCtx();
      if (!ctx || !settings.sounds || performance.now() < morseUntil) return;
      const U = 0.05;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      g.gain.value = 0.0001;
      osc.connect(g);
      g.connect(ctx.destination);
      let t = ctx.currentTime + 0.05;
      const tone = (len) => {
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.1, t + 0.006);
        g.gain.setValueAtTime(0.1, t + len * U - 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len * U);
        t += (len + 1) * U; // the tone plus one unit of silence
      };
      'HELLO GOONER'.split('').forEach((c) => {
        if (c === ' ') { t += 4 * U; return; } // 1 + 4 + 2 from the letter gap = the 7-unit word gap
        MORSE[c].split('').forEach((m) => tone(m === '.' ? 1 : 3));
        t += 2 * U; // letter gap: 1 already added, 2 more makes 3
      });
      osc.start();
      osc.stop(t + 0.05);
      morseUntil = performance.now() + (t - ctx.currentTime) * 1000;
    } catch (e) { /* sound is optional */ }
  }
  // The same dots and dashes as the beep, in 50 ms units from the start of the message.
  const MORSE_TL = (() => {
    const tl = [];
    let u = 1;
    'HELLO GOONER'.split('').forEach((c) => {
      if (c === ' ') { u += 4; return; }
      MORSE[c].split('').forEach((m) => { const len = m === '.' ? 1 : 3; tl.push([u, u + len]); u += len + 1; });
      u += 2;
    });
    return tl;
  })();
  // Words you can type while the Sky is open (the search field ignores letters then).
  const SKY_WORDS = { sat: 'sat' };
  const SKY_FX = ['sat'];
  const SKY_FX_LABELS = ['Satellite'];
  function layoutStars(names, edgeKeys, fixed, pinned) {
    if (fixed) return names.map((n) => ({ n, nx: fixed.get(n)[0], ny: fixed.get(n)[1], ...starLook(n) }));
    const idx = new Map(names.map((n, i) => [n, i]));
    // More stars get a bigger field (same spacing rules), so a full sky spreads out instead of piling up.
    const D = clampTo(Math.sqrt(names.length / 12), 1, 2.6);
    const P = names.map((n) => { const r = seededRandom(hashStr(n)); return [r() * D, r() * D]; });
    const locked = new Set();
    names.forEach((n, i) => {
      const p = pinned && pinned.get(n);
      if (p) { P[i] = [(p[0] - 0.5) / 0.84 + D / 2, (p[1] - 0.5) / 0.74 + D / 2]; locked.add(i); }
    });
    const E = edgeKeys.map((k) => k.split('|').map((x) => idx.get(x)));
    for (let it = 0; it < 240; it++) {
      const F = P.map(() => [0, 0]);
      for (let i = 0; i < P.length; i++) {
        for (let j = i + 1; j < P.length; j++) {
          const dx = P[i][0] - P[j][0];
          const dy = P[i][1] - P[j][1];
          const d = Math.sqrt(dx * dx + dy * dy) + 1e-6;
          const f = 0.00035 / (d * d + 0.003);
          F[i][0] += dx / d * f; F[i][1] += dy / d * f;
          F[j][0] -= dx / d * f; F[j][1] -= dy / d * f;
        }
      }
      E.forEach(([i, j]) => {
        const dx = P[j][0] - P[i][0];
        const dy = P[j][1] - P[i][1];
        const d = Math.sqrt(dx * dx + dy * dy) + 1e-6;
        const f = (d - 0.12) * 0.25;
        F[i][0] += dx / d * f; F[i][1] += dy / d * f;
        F[j][0] -= dx / d * f; F[j][1] -= dy / d * f;
      });
      const step = 0.5 * (1 - it / 240) + 0.04;
      P.forEach((p, i) => {
        if (locked.has(i)) return;
        p[0] = clampTo(p[0] + (F[i][0] + (D / 2 - p[0]) * 0.01) * step, 0, D);
        p[1] = clampTo(p[1] + (F[i][1] + (D / 2 - p[1]) * 0.01) * step, 0, D);
      });
    }
    return names.map((n, i) => {
      const p = pinned && pinned.get(n);
      return { n, nx: p ? p[0] : 0.5 + (P[i][0] - D / 2) * 0.84, ny: p ? p[1] : 0.5 + (P[i][1] - D / 2) * 0.74, ...starLook(n) };
    });
  }

  // Favorites that carry any of these tags, best match first. Tile tags are comma separated.
  function favsWithTags(names) {
    const want = new Set(names.map(canonTag));
    return FAVS.items
      .map((r) => ({ r, hit: favTagList(r).filter((t) => want.has(t)).length }))
      .filter((x) => x.hit && x.r.thumb)
      .sort((a, b) => b.hit - a.hit)
      .map((x) => x.r);
  }

  // "fn line:col" from a stack frame, for short error messages.
  function stackLine(x) {
    const m = /^\s*(?:at\s+)?(?:(.+?)\s+\()?.*?:(\d+):(\d+)\)?\s*$/.exec(x);
    return m ? (m[1] || 'anon').slice(0, 28) + ' ' + m[2] + ':' + m[3] : x.trim().replace(/^at /, '').slice(0, 40);
  }

  // The stars with their places and the constellations they form. Unnamed constellations get a generated name.
  function skyModel() {
    const names = starTags(), nameSet = new Set(names);
    const edgeKeys = starLinks().filter((k) => k.split('|').every((x) => nameSet.has(x)));
    // Unstarring only removes a star, so the rest stay where they are; a new star or link re-lays the sky.
    const prev = SKY.layout;
    const reuse = prev && names.every((n) => prev.pos.has(n)) && edgeKeys.every((k) => prev.edges.has(k));
    const pinned = new Map(Object.entries(starPos()).filter(([, p]) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)));
    const stars = layoutStars(names, edgeKeys, reuse ? prev.pos : null, pinned);
    SKY.layout = { pos: new Map(stars.map((st) => [st.n, [st.nx, st.ny]])), edges: new Set(edgeKeys) };
    const byName = new Map(stars.map((st) => [st.n, st]));
    stars.forEach((st) => { st.hk = 0; st.rgb = hexToRgb(st.tint); });
    // Brightness follows how many favorites carry the tag.
    const favN = stars.map((st) => favsWithTags([st.n]).length);
    const maxFav = Math.max(1, ...favN);
    stars.forEach((st, i) => { st.fav = favN[i]; st.bright = Math.log1p(favN[i]) / Math.log1p(maxFav); });
    const edges = edgeKeys.map((k) => {
      const [a, b] = k.split('|');
      return { a: byName.get(a), b: byName.get(b), key: k, ph: (hashStr(k) % 1000) / 1000 };
    });
    // Connected stars share a faint halo, so each constellation reads as one shape.
    const parent = stars.map((_, i) => i);
    const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    const at = new Map(stars.map((st, i) => [st.n, i]));
    edges.forEach((e) => { parent[find(at.get(e.a.n))] = find(at.get(e.b.n)); });
    const groups = new Map();
    stars.forEach((st, i) => {
      const r = find(i);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(st);
    });
    const saved = starNames();
    const taken = new Set(Object.values(saved));
    const clusters = [...groups.values()].filter((g) => g.length > 1).map((members) => {
      members.sort((a, b) => b.fav - a.fav || a.n.localeCompare(b.n));
      const named = members.find((st) => saved[st.n]);
      const auto = freeSkyName(members.map((st) => st.n), taken)[0];
      taken.add(auto);
      return { members, label: named ? saved[named.n] : auto, auto, isAuto: !named, hk: 0, lk: 0, cx: 0, cy: 0, rad: 0, top: 0, bot: 0 };
    });
    edges.forEach((e) => { e.cl = clusters.find((c) => c.members.includes(e.a)) || null; });
    // Its color in the list and on the antique map. Neighbours in the list never share one.
    let last = -1;
    clusters.forEach((cl) => {
      let i = hashStr(cl.members[0].n) % SKY_TINTS.length;
      if (i === last) i = (i + 1) % SKY_TINTS.length;
      cl.tint = SKY_TINTS[last = i];
    });
    return { stars, edgeKeys, edges, clusters };
  }

  function renderSkyPane(d) {
    const names = starTags();
    const now = performance.now();
    let fresh = 0;
    // New stars arrive one after another instead of all at once.
    names.forEach((n) => {
      if (!SKY.seen.has(n)) { SKY.seen.add(n); SKY.grew.set(n, now + 250 + fresh++ * 160); }
    });
    d.classList.add('rb-pal-detail-sky');
    const wrap = el('div', 'rb-sky-wrap');
    const cv = el('canvas', 'rb-sky');
    const tip = el('div', 'rb-sky-tip');
    const zoomEl = el('div', 'rb-sky-zoom');
    wrap.append(cv, tip, zoomEl);
    if (!names.length) wrap.appendChild(el('div', 'rb-sky-hint', 'Star a tag to start your constellation'));
    d.appendChild(wrap);

    const ctx = cv.getContext('2d');
    const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const [ar, ag, ab] = hexToRgb(settings.accentColor);
    const accRgb = [ar, ag, ab];
    const acc = (a) => 'rgba(' + ar + ',' + ag + ',' + ab + ',' + a.toFixed(3) + ')';

    const model = SKY.model || skyModel();
    SKY.model = null;
    const { stars, edgeKeys, edges, clusters } = model;
    edgeKeys.forEach((k) => {
      if (SKY.edgeSeen.has(k)) return;
      SKY.edgeSeen.add(k);
      const [a, b] = k.split('|');
      SKY.edgeGrew.set(k, Math.max(now, SKY.grew.get(a) || 0, SKY.grew.get(b) || 0) + 300);
    });
    const fontFam = window.getComputedStyle(wrap).fontFamily || 'system-ui';

    // Three depth layers of dust; nearer layers drift more when you pan and zoom.
    const rnd = seededRandom(1234);
    const layer = (count, rMin, rMax, k) => ({
      k, pts: mapN(count, () => [rnd(), rnd(), rMin + rnd() * (rMax - rMin), rnd()]),
    });
    const dm = settings.devDust;
    const dustLayers = [layer(Math.round(170 * dm), 0.3, 0.7, 0.1), layer(Math.round(90 * dm), 0.5, 1.0, 0.25), layer(Math.round(28 * dm), 0.9, 1.5, 0.5)];

    const cam = SKY.keep && SKY.cam ? SKY.cam : { s: 1, ox: 0, oy: 0 };
    const view = { ...cam };
    const goal = { ...cam };
    if (SKY.keep) cv.classList.add('rb-sky-still');
    const bg = document.createElement('canvas');
    const antique = antiqueSky();
    wrap.classList.toggle('antique', antique);
    const minZoom = antique ? 1 / (1 + 2 * SKY_PAD) : SKY_MIN_ZOOM; // the paper always fills the pane
    const lite = antique ? MAP_INK.join(',') : '255,255,255';
    const shoots = [];
    const parts = [];
    const burst = new Set();
    let w = 0, h = 0, dpr = 1, hovered = null, hoveredCl = null, renaming = false, skyDust = 1, lastMin = new Date().getMinutes();
    const imgs = new Map();
    const orbit = { s: null, n: 0, k: 0, t: 0 }; // hover: a few blinking dots circle the star
    let focus = null; // click: the star centres and its favorites orbit, clickable
    const mouse = { x: -1e4, y: -1e4 };
    let orbitDown = -1, orbitHover = -1;
    let miniGeo = null, miniK = 0, miniDrag = false;
    let sat = null;
    let pointed = null; // the constellation whose row is selected in the list
    let hideT = 0, drag = null, clDrag = null, starDrag = null, dropTarget = null, zoomT = 0, last = 0, nextShoot = now + 1800;

    // The still parts of the sky are painted once per size, not every frame.
    const paintBg = () => {
      bg.width = Math.round(w * dpr);
      bg.height = Math.round(h * dpr);
      const b = bg.getContext('2d');
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      const pal = skyPalette(new Date());
      skyDust = pal.dust;
      const base = b.createLinearGradient(0, 0, 0, h);
      base.addColorStop(0, rgbStr(pal.top));
      base.addColorStop(0.55, rgbStr(pal.mid));
      base.addColorStop(1, rgbStr(pal.bot));
      b.fillStyle = base;
      b.fillRect(0, 0, w, h);
      const R = Math.max(w, h);
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        skyGlow(b, w * (-0.05 + 1.1 * t), h * (0.95 - 0.9 * t), R * (0.2 + 0.05 * Math.sin(i * 1.7)),
          i % 3 ? [110, 125, 255] : [190, 150, 255], 0.06 * (0.4 + 0.6 * pal.dust));
      }
      skyGlow(b, w / 2, h * 1.05, R * 0.8, pal.hor, pal.ha);
      skyGlow(b, w * 0.82, h * 0.18, R * 0.4, accRgb, 0.1);
      skyGlow(b, w * 0.15, h * 0.8, R * 0.35, [60, 120, 255], 0.09);
      const vg = b.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, R * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,0.55)');
      b.fillStyle = vg;
      b.fillRect(0, 0, w, h);
    };
    // Keep the map covering the pane: centred when zoomed out, never dragged past its edges.
    const fit = (v) => {
      v.s = clampTo(v.s, minZoom, 4);
      const ww = (1 + 2 * SKY_PAD) * w * v.s;
      const wh = (1 + 2 * SKY_PAD) * h * v.s;
      v.ox = ww <= w ? (w - w * v.s) / 2 : clampTo(v.ox, w - (1 + SKY_PAD) * w * v.s, SKY_PAD * w * v.s);
      v.oy = wh <= h ? (h - h * v.s) / 2 : clampTo(v.oy, h - (1 + SKY_PAD) * h * v.s, SKY_PAD * h * v.s);
    };
    const resize = () => {
      dpr = window.devicePixelRatio || 1;
      w = wrap.clientWidth || 360;
      h = wrap.clientHeight || 300;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintBg();
      fit(view);
      fit(goal);
    };
    const ro = window.ResizeObserver ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(wrap);
    resize();

    const pos = (s) => [(s.rx ?? s.nx) * w * view.s + view.ox, (s.ry ?? s.ny) * h * view.s + view.oy];
    const starAt = (x, y) => {
      let best = null;
      let bd = 20;
      stars.forEach((s) => {
        const [px, py] = pos(s);
        const dist = Math.hypot(px - x, py - y);
        if (dist < bd) { bd = dist; best = s; }
      });
      return best;
    };
    // A dragged star leans toward the nearest star it is not linked to. The wobble spring smooths the move.
    const MAGNET = 90;
    const magnet = (s, x, y) => {
      const reach = MAGNET * Math.min(1, view.s);
      let best = reach, out = [x, y];
      stars.forEach((o) => {
        if (o === s || edges.some((e) => (e.a === s && e.b === o) || (e.b === s && e.a === o))) return;
        const [px, py] = pos(o);
        const dist = Math.hypot(px - x, py - y);
        if (dist >= best) return;
        best = dist;
        const pull = 0.3 * (1 - dist / reach);
        out = [x + (px - x) * pull, y + (py - y) * pull];
      });
      return out;
    };
    const thumbImg = (r) => {
      let im = imgs.get(r.id);
      if (!im) { im = new Image(); im.src = r.thumb; imgs.set(r.id, im); }
      return im;
    };
    const orbitAt = (x, y) => (focus ? focus.hit : []).findIndex((o) => o && Math.hypot(o.x - x, o.y - y) < o.r + 6);
    const clusterAt = (x, y) => clusters.find((cl) => Math.hypot(x - cl.cx, y - cl.cy) < cl.rad + 40) || null;
    const hideTip = () => { hovered = null; hoveredCl = null; hoveredGhost = null; tip.classList.remove('on'); };
    const scheduleHide = () => { clearTimeout(hideT); hideT = setTimeout(() => { if (!renaming) hideTip(); }, 450); };
    const showTip = (s) => {
      tip.replaceChildren();
      const name = el('button', 'rb-sky-name', s.n.replace(/_/g, ' '));
      name.type = 'button';
      name.addEventListener('click', () => enterFocus(s));
      tip.append(name);
      const [px, py] = pos(s);
      tip.style.left = clampTo(px, 110, w - 110) + 'px';
      // Leave room for the dots that circle the star.
      const up = py > h * 0.8;
      const dy = favsWithTags([s.n]).length ? 30 : 0;
      tip.style.top = (py + (up ? -dy : dy)) + 'px';
      tip.style.setProperty('--bridge', Math.max(4, dy + 2) + 'px');
      tip.classList.toggle('up', up);
      tip.classList.add('on');
    };
    // The suggestion: faint stars on dashed lines, in the nearest empty spot, with one bar to answer it.
    const sug = PAL.settingsView === 'sky' || MOBILE ? currentSuggestion() : null;
    const ghosts = [];
    let ghostLinks = [], hoveredGhost = null;
    if (sug) {
      const base = [w, h], ring = 78, gap = (x, y) => Math.min(1e4, ...stars.map((s) => Math.hypot(s.nx * base[0] - x, s.ny * base[1] - y)));
      let spot = [w / 2, h / 2], best = Infinity;
      for (let gx = -0.8; gx <= 1.8; gx += 0.08) {
        for (let gy = -0.8; gy <= 1.8; gy += 0.08) {
          const x = gx * w, y = gy * h, far = Math.hypot(x - w / 2, y - h * 0.42);
          if (far < best && gap(x, y) > ring + 85) { best = far; spot = [x, y]; }
        }
      }
      const rnd = seededRandom(hashStr(sug.tags.join('|')));
      sug.tags.forEach((n, i) => {
        const an = (i / sug.tags.length) * TAU - 2.2 + rnd() * 0.5, len = ring * (0.75 + rnd() * 0.45);
        ghosts.push({ n, nx: (spot[0] + Math.cos(an) * len * 1.25) / w, ny: (spot[1] + Math.sin(an) * len) / h });
      });
      ghostLinks = suggestionLinks(sug.tags).map((k) => k.map((n) => ghosts.find((g) => g.n === n)));
      wrap.appendChild(suggestionBar());
    }
    const ghostAt = (x, y) => (focus ? null : ghosts.find((g) => { const [px, py] = pos(g); return Math.hypot(px - x, py - y) < 18; }) || null);
    const showGhostTip = (g) => {
      tip.replaceChildren(el('span', 'rb-sky-label', g.n.replace(/_/g, ' ')));
      const no = el('button', 'rb-sky-mini');
      no.type = 'button';
      setTip(no, 'Never suggest this tag');
      no.appendChild(iconNode('x', 14));
      no.addEventListener('click', () => { sugSkip('tags', g.n); document.dispatchEvent(new CustomEvent('rb-stars')); focusPalInput(); });
      tip.append(no);
      const [px, py] = pos(g);
      tip.style.left = clampTo(px, 110, w - 110) + 'px';
      tip.style.top = py + 'px';
      tip.style.setProperty('--bridge', '20px');
      tip.classList.remove('up');
      tip.classList.add('on');
    };
    function suggestionBar() {
      const bar = el('div', 'rb-sky-ask'), text = el('div', 'rb-sky-ask-text'), btns = el('div', 'rb-sky-ask-btns');
      const pill = (label, cls, fn) => { const b = el('button', 'rb-sky-pill' + cls, label); b.type = 'button'; b.addEventListener('click', fn); return b; };
      const setName = (name) => { SKY.sug.name = name; renameSkyRow(sug.tags[0], name); };
      let input = null;
      const accept = () => { if (input) setName(input.value.trim() || SKY.sug.name); acceptSuggestion(sug.tags, ghosts.map((g) => [g.nx, g.ny]), SKY.sug.name); focusPalInput(); };
      const draw = (editing) => {
        text.replaceChildren();
        input = null;
        if (editing) {
          input = text.appendChild(el('input', 'rb-sky-input'));
          input.type = 'text';
          input.maxLength = 40;
          input.value = SKY.sug.name;
          input.setAttribute('aria-label', 'Constellation name');
          input.addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'Enter') accept();
            else if (e.key === 'Escape') { e.preventDefault(); draw(false); focusPalInput(); }
          });
          setTimeout(() => { if (input) { input.focus(); input.select(); } }, 0);
        } else {
          const tagLine = el('div', 'rb-sky-ask-line');
          tagLine.append(el('span', 'rb-sky-ask-tags', sug.tags.map((t) => t.replace(/_/g, ' ')).join(', ')), searchAll(sug.tags));
          text.append(el('b', null, SKY.sug.name + '?'), tagLine, el('i', null, skyNote(sug.tags, sug.n)));
        }
        const other = pill('', ' ico', () => {
          const [name, turn] = freeSkyName(sug.tags, new Set([...clusters.map((cl) => cl.label), SKY.sug.name]), SKY.sug.turn + 1);
          SKY.sug.turn = turn;
          setName(name);
          draw(false);
          focusPalInput();
        });
        other.appendChild(iconNode('shuffle', 16));
        setTip(other, 'Another name');
        btns.replaceChildren(pill('Accept', ' on', accept), pill(editing ? 'Cancel' : 'Rename', '', () => draw(!editing)), other,
          pill('Dismiss', '', () => { sugSkip('groups', [...sug.tags].sort().join('|')); document.dispatchEvent(new CustomEvent('rb-stars')); focusPalInput(); }));
      };
      const off = el('button', 'rb-sky-ask-x');
      off.type = 'button';
      setTip(off, 'Stop suggestions');
      off.setAttribute('aria-label', 'Stop suggestions');
      off.appendChild(iconNode('x', 14));
      // Same as the switch in Settings. The Sky is drawn again in place, so the camera stays.
      const show = (on) => { store('skySuggest', on); document.dispatchEvent(new CustomEvent('rb-stars')); focusPalInput(); };
      off.addEventListener('click', () => { show(false); showToast('No more suggestions. Settings > Sky brings them back.', 'neutral', { undo: () => show(true) }); });
      bar.append(text, btns, off);
      if (!SKY.sug.name) SKY.sug.name = suggestionName(model);
      draw(false);
      return bar;
    }
    const ghostK = (t) => (sug && SKY.sug ? clamp01((t - SKY.sug.at) / 600) * (focus ? 1 - clamp01(focus.k) : 1) : 0);
    const drawGhosts = (t) => {
      const k = ghostK(t);
      if (k <= 0) return;
      const lit = pointed === sug.tags || !!hoveredGhost;
      ctx.save();
      ctx.globalAlpha = k;
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(214,224,255,' + (lit ? 0.75 : 0.42) + ')';
      ghostLinks.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(...pos(a)); ctx.lineTo(...pos(b)); ctx.stroke(); });
      ctx.setLineDash([]);
      ghosts.forEach((g) => {
        const [x, y] = pos(g);
        skyGlow(ctx, x, y, 16, [214, 224, 255], g === hoveredGhost ? 0.6 : 0.25);
        ctx.fillStyle = 'rgba(20,26,60,.9)';
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, TAU);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    };
    const paintMap = antique ? mapPainter(ctx, { stars, edges, clusters, ghosts, ghostLinks }) : null;
    // The list beside the Sky talks to it through these two.
    const fly = (members) => {
      closeFocus();
      hideTip();
      const at = [...stars, ...ghosts].filter((s) => members.includes(s.n));
      if (!at.length) return;
      const mean = (key) => at.reduce((a, s) => a + s[key], 0) / at.length;
      goal.s = Math.max(goal.s, 1);
      goal.ox = w / 2 - mean('nx') * w * goal.s;
      goal.oy = h * (ghosts.length ? 0.42 : 0.5) - mean('ny') * h * goal.s;
      fit(goal);
    };
    SKY.fly = (members) => { if (cv.isConnected) fly(members); };
    SKY.point = (members) => { pointed = members; };
    // A suggestion that lands out of view is brought in, after an accepted one had its moment.
    if (ghosts.length) setTimeout(() => {
      const hidden = ghosts.some((g) => { const [x, y] = pos(g); return x < 20 || x > w - 20 || y < 20 || y > h - wrap.querySelector('.rb-sky-ask').offsetHeight - 30; });
      if (cv.isConnected && hidden && !focus && !drag && !starDrag && !clDrag) fly(sug.tags);
    }, SKY.keep ? 2200 : 700);
    const beginRename = (cl, btn) => {
      renaming = true;
      const input = el('input', 'rb-sky-input');
      input.type = 'text';
      input.maxLength = 40;
      input.placeholder = 'Name this constellation';
      input.value = cl.label;
      btn.replaceWith(input);
      input.focus();
      input.select();
      const done = (save) => {
        if (!renaming) return;
        renaming = false;
        if (save) {
          const text = input.value.trim();
          const custom = !!text && text !== cl.auto;
          cl.label = custom ? text : cl.auto;
          cl.isAuto = !custom;
          nameConstellation(cl.members.map((st) => st.n), custom ? text : '');
          renameSkyRow(cl.members[0].n, cl.label);
        }
        if (tip.isConnected) showClusterTip(cl);
      };
      input.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') done(true);
        else if (e.key === 'Escape') { e.preventDefault(); done(false); }
      });
      input.addEventListener('blur', () => done(true));
    };
    // One search for the posts that carry every tag of a constellation.
    function searchAll(tags) {
      const b = el('button', 'rb-sky-mini rb-sky-search');
      b.type = 'button';
      setTip(b, 'Search all ' + tags.length + ' tags together');
      b.setAttribute('aria-label', 'Search all ' + tags.length + ' tags together');
      b.appendChild(iconNode('search', 14));
      b.addEventListener('click', () => openTag(tags.join(' ')));
      return b;
    }
    const showClusterTip = (cl) => {
      tip.replaceChildren();
      const label = el('button', 'rb-sky-name' + (cl.isAuto ? ' rb-sky-muted' : ''), cl.label);
      label.type = 'button';
      setTip(label, 'Rename constellation');
      label.addEventListener('click', () => beginRename(cl, label));
      const other = el('button', 'rb-sky-mini');
      other.type = 'button';
      setTip(other, 'Another name');
      other.appendChild(iconNode('shuffle', 14));
      other.addEventListener('click', () => {
        const tags = cl.members.map((st) => st.n);
        const [name, turn] = freeSkyName(tags, new Set(clusters.map((c) => c.label)), (cl.turn || 0) + 1);
        Object.assign(cl, { turn, label: name, isAuto: name === cl.auto });
        nameConstellation(tags, cl.isAuto ? '' : name);
        renameSkyRow(tags[0], name);
        showClusterTip(cl);
      });
      tip.append(label, other, searchAll(cl.members.map((st) => st.n)));
      const up = cl.bot > h * 0.78;
      tip.style.left = clampTo(cl.cx, 130, w - 130) + 'px';
      tip.style.top = (up ? cl.top : cl.bot + 8) + 'px';
      tip.style.setProperty('--bridge', '20px');
      tip.classList.toggle('up', up);
      tip.classList.add('on');
    };
    tip.addEventListener('mouseenter', () => clearTimeout(hideT));
    tip.addEventListener('mouseleave', scheduleHide);
    wrap.addEventListener('mouseleave', scheduleHide);
    wrap.addEventListener('mouseleave', () => { mouse.x = -1e4; mouse.y = -1e4; });

    const focusUi = el('div', 'rb-sky-focus');
    const backBtn = el('button', 'rb-sky-back');
    backBtn.type = 'button';
    setTip(backBtn, 'Back');
    backBtn.appendChild(iconNode('back', 18));
    wrap.append(focusUi, backBtn);
    focusUi.addEventListener('click', () => setTimeout(focusPalInput, 0));
    backBtn.addEventListener('click', () => setTimeout(focusPalInput, 0));
    const closeFocus = () => {
      if (!cv.isConnected || !focus || !focus.goal) return false;
      focus.goal = 0;
      wrap.classList.remove('focused');
      focusUi.classList.remove('on');
      backBtn.classList.remove('on');
      return true;
    };
    backBtn.addEventListener('click', closeFocus);
    SKY.closeFocus = closeFocus;
    const enterFocus = (st) => {
      hideTip();
      const all = favsWithTags([st.n]);
      const info = tagInsight(st.n);
      focus = { s: st, k: 0, goal: 1, items: all.slice(0, settings.devFocusPhotos), t: 0, speed: 1, hk: [], hit: [], hover: -1 };
      focus.hk = focus.items.map(() => 0);
      focusUi.replaceChildren();
      const text = el('div');
      text.append(
        el('div', 'rb-sky-fname', st.n.replace(/_/g, ' ')),
        el('div', 'rb-sky-fsub', info.n + (info.n === 1 ? ' favorite' : ' favorites') + (all.length > focus.items.length ? ' · showing ' + focus.items.length : '')),
        el('div', 'rb-sky-fline', info.line)
      );
      const btns = el('div', 'rb-sky-fbtns');
      const mk = (ico, title, fn) => {
        const b = el('button', 'rb-sky-fbtn');
        b.type = 'button';
        setTip(b, title);
        b.appendChild(iconNode(ico, 18));
        b.addEventListener('click', fn);
        return b;
      };
      btns.append(mk('search', 'Search this tag', () => openTag(st.n)));
      if (edgeKeys.some((k) => k.split('|').includes(st.n))) {
        btns.append(mk('x', 'Remove from constellation', () => {
          detachStar(st.n);
          document.dispatchEvent(new CustomEvent('rb-stars'));
        }));
      }
      btns.append(mk('starOff', 'Unstar', () => toggleStarTag(st.n)));
      focusUi.append(text, btns);
      wrap.classList.add('focused');
      requestAnimationFrame(() => { focusUi.classList.add('on'); backBtn.classList.add('on'); });
      setTimeout(focusPalInput, 0);
    };

    const localXY = (e) => {
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    cv.addEventListener('pointerdown', (e) => {
      goal.s = view.s;
      cv.setPointerCapture(e.pointerId);
      const [x, y] = localXY(e);
      const oi = orbitAt(x, y);
      if (oi >= 0) { orbitDown = oi; return; }
      if (sat && Math.hypot(x - sat.sx, y - sat.sy) < 14) {
        sat.ping = performance.now();
        if (!sat.mt || performance.now() - sat.mt > 5200) sat.mt = sat.ping;
        playBeep();
        return;
      }
      if (miniGeo && miniK > 0.3 && !focus && Math.hypot(x - miniGeo.cx, y - miniGeo.cy) < miniGeo.r) { miniDrag = true; hideTip(); miniTo(x, y); return; }
      if (focus) { closeFocus(); return; }
      hideTip();
      const grab = starAt(x, y);
      const ghost = grab ? null : ghostAt(x, y);
      if (ghost) { hoveredGhost = ghost; showGhostTip(ghost); return; }
      if (grab) {
        starDrag = { s: grab, x0: x, y0: y, moved: false };
        cv.style.cursor = 'grabbing';
        return;
      }
      const grabCl = clusterAt(x, y);
      if (grabCl) {
        clDrag = { cl: grabCl, x0: x, y0: y, moved: false, orig: grabCl.members.map((st) => [st.nx, st.ny]) };
        cv.style.cursor = 'grabbing';
        return;
      }
      drag = { x: e.clientX, y: e.clientY, ox: view.ox, oy: view.oy };
    });
    // Click or drag on the round map: the camera centres on that spot of the sky.
    const miniTo = (x, y) => {
      const g = miniGeo;
      if (!g) return;
      const nx = -SKY_PAD + clamp01((x - g.ql) / g.q) * (1 + 2 * SKY_PAD);
      const ny = -SKY_PAD + clamp01((y - g.qt) / g.q) * (1 + 2 * SKY_PAD);
      goal.ox = w / 2 - nx * w * goal.s;
      goal.oy = h / 2 - ny * h * goal.s;
      fit(goal);
    };
    cv.addEventListener('pointermove', (e) => {
      if (miniDrag) { const [mx0, my0] = localXY(e); miniTo(mx0, my0); return; }
      if (clDrag) {
        const [x, y] = localXY(e);
        if (Math.hypot(x - clDrag.x0, y - clDrag.y0) > 4) { if (!clDrag.moved) sfx('grab'); clDrag.moved = true; }
        if (clDrag.moved) {
          const xs = clDrag.orig.map((o) => o[0]);
          const ys = clDrag.orig.map((o) => o[1]);
          const dx = clampTo((x - clDrag.x0) / (w * view.s), 0.01 - SKY_PAD - Math.min(...xs), 0.99 + SKY_PAD - Math.max(...xs));
          const dy = clampTo((y - clDrag.y0) / (h * view.s), 0.01 - SKY_PAD - Math.min(...ys), 0.99 + SKY_PAD - Math.max(...ys));
          clDrag.cl.members.forEach((st, i) => { st.nx = clDrag.orig[i][0] + dx; st.ny = clDrag.orig[i][1] + dy; });
        }
        return;
      }
      if (starDrag) {
        const [x, y] = localXY(e);
        if (Math.hypot(x - starDrag.x0, y - starDrag.y0) > 4) { if (!starDrag.moved) sfx('grab'); starDrag.moved = true; }
        if (starDrag.moved) {
          // Shaking the mouse while holding a star pulls it out of its constellation.
          const sd = starDrag, tn = performance.now();
          (sd.trail || (sd.trail = [])).push([x, y, tn]);
          while (sd.trail.length && tn - sd.trail[0][2] > 450) sd.trail.shift();
          if (!sd.shook && sd.trail.length > 6) {
            let path = 0, rx = 0, ry = 0;
            for (let i = 1; i < sd.trail.length; i++) {
              const dx = sd.trail[i][0] - sd.trail[i - 1][0], dy = sd.trail[i][1] - sd.trail[i - 1][1];
              path += Math.hypot(dx, dy);
              if (i > 1) {
                const px = sd.trail[i - 1][0] - sd.trail[i - 2][0], py = sd.trail[i - 1][1] - sd.trail[i - 2][1];
                if (dx * px < 0 && Math.abs(dx) > 3) rx++;
                if (dy * py < 0 && Math.abs(dy) > 3) ry++;
              }
            }
            const net = Math.hypot(x - sd.trail[0][0], y - sd.trail[0][1]);
            if (path > 160 && net < 45 && Math.max(rx, ry) >= 3) {
              sd.shook = true;
              if (detachStar(sd.s.n)) {
                saveStarPos(sd.s.n, sd.s.nx, sd.s.ny);
                starDrag = null;
                dropTarget = null;
                cv.style.cursor = 'grab';
                document.dispatchEvent(new CustomEvent('rb-stars'));
                return;
              }
            }
          }
          const [sx, sy] = magnet(sd.s, x, y);
          sd.s.nx = clampTo((sx - view.ox) / (w * view.s), 0.01 - SKY_PAD, 0.99 + SKY_PAD);
          sd.s.ny = clampTo((sy - view.oy) / (h * view.s), 0.01 - SKY_PAD, 0.99 + SKY_PAD);
          dropTarget = null;
          let bd = 14; // linking needs a drop right on top of another star
          stars.forEach((o) => {
            if (o === starDrag.s) return;
            const [px, py] = pos(o);
            const dist = Math.hypot(px - x, py - y);
            if (dist < bd) { bd = dist; dropTarget = o; }
          });
        }
        return;
      }
      if (drag) {
        goal.ox = view.ox = drag.ox + (e.clientX - drag.x);
        goal.oy = view.oy = drag.oy + (e.clientY - drag.y);
        fit(view);
        fit(goal);
        cv.style.cursor = 'grabbing';
        return;
      }
      const [x, y] = localXY(e);
      mouse.x = x;
      mouse.y = y;
      if (miniGeo && miniK > 0.3 && !focus && Math.hypot(x - miniGeo.cx, y - miniGeo.cy) < miniGeo.r) { cv.style.cursor = 'crosshair'; return; }
      orbitHover = orbitAt(x, y);
      if (orbitHover >= 0) { clearTimeout(hideT); cv.style.cursor = 'pointer'; return; }
      if (focus) { cv.style.cursor = 'default'; return; }
      const best = starAt(x, y);
      const ghost = best ? null : ghostAt(x, y);
      if (ghost) {
        clearTimeout(hideT);
        cv.style.cursor = 'pointer';
        if (hoveredGhost !== ghost) { hideTip(); hoveredGhost = ghost; showGhostTip(ghost); }
        return;
      }
      if (best) hoveredGhost = null;
      const near = best || hoveredGhost ? null : clusterAt(x, y);
      cv.style.cursor = best ? 'pointer' : 'grab';
      if (best) {
        clearTimeout(hideT);
        hoveredCl = null;
        if (!hovered || hovered.n !== best.n) { hovered = best; showTip(best); }
      } else if (near && !hovered) {
        clearTimeout(hideT);
        hovered = null;
        if (hoveredCl !== near) { hoveredCl = near; showClusterTip(near); }
      } else if (hovered || hoveredCl || hoveredGhost) {
        scheduleHide();
      }
    });
    // Letting go of a dragged star saves where it is; on top of another star it links or cuts the two.
    const dropStar = () => {
      const sd = starDrag;
      const target = dropTarget;
      starDrag = null;
      dropTarget = null;
      if (!sd || !sd.moved) return;
      if (!target) sfx('drop');
      let linkedKey = '';
      if (target) {
        if (toggleStarLink(sd.s.n, target.n)) {
          linkedKey = [sd.s.n, target.n].sort().join('|');
          if (!SKY.pulse) SKY.pulse = new Map();
          SKY.pulse.set(sd.s.n, performance.now());
          SKY.pulse.set(target.n, performance.now());
        }
      }
      saveStarPos(sd.s.n, sd.s.nx, sd.s.ny);
      if (SKY.layout) {
        SKY.layout.pos.set(sd.s.n, [sd.s.nx, sd.s.ny]);
        if (linkedKey) SKY.layout.edges.add(linkedKey);
      }
      if (target) document.dispatchEvent(new CustomEvent('rb-stars'));
    };
    // Letting go of a dragged constellation saves every star where it now sits.
    const dropCluster = () => {
      const cd = clDrag;
      clDrag = null;
      if (!cd || !cd.moved) return;
      sfx('drop');
      cd.cl.members.forEach((st) => {
        saveStarPos(st.n, st.nx, st.ny);
        if (SKY.layout) SKY.layout.pos.set(st.n, [st.nx, st.ny]);
      });
    };
    const endDrag = (e) => {
      miniDrag = false;
      if (orbitDown >= 0) {
        const i = orbitDown;
        orbitDown = -1;
        const [x, y] = localXY(e);
        if (focus && focus.items[i] && orbitAt(x, y) === i) {
          const items = favsWithTags([focus.s.n]);
          const at = items.findIndex((r) => r.id === focus.items[i].id);
          closePalette();
          openViewer(items, Math.max(0, at), true);
        }
        return;
      }
      drag = null;
      dropStar();
      dropCluster();
      cv.style.cursor = 'grab';
    };
    cv.addEventListener('pointerup', endDrag);
    cv.addEventListener('pointercancel', () => { orbitDown = -1; miniDrag = false; drag = null; clDrag = null; starDrag = null; dropTarget = null; cv.style.cursor = 'grab'; });
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (focus) return;
      const [mx, my] = localXY(e);
      const next = clampTo(goal.s * (e.deltaY < 0 ? 1.18 : 1 / 1.18), minZoom, 4);
      const k = next / goal.s;
      goal.ox = mx - (mx - goal.ox) * k;
      goal.oy = my - (my - goal.oy) * k;
      goal.s = next;
      fit(goal);
      hideTip();
      zoomEl.textContent = goal.s.toFixed(1) + '×';
      zoomEl.classList.add('on');
      clearTimeout(zoomT);
      zoomT = setTimeout(() => zoomEl.classList.remove('on'), 900);
    }, { passive: false });
    cv.addEventListener('dblclick', () => { goal.s = 1; goal.ox = 0; goal.oy = 0; fit(goal); hideTip(); });

    // Sky events. They are counted in time spent in the Sky and turn pale and quiet by daylight (night = 1 at night, 0 at midday).
    const nightK = () => clamp01((skyDust - 0.35) / 0.65);
    const spawn = {
      sat: (t) => {
        if (sat) return false;
        const dirx = Math.random() < 0.5 ? 1 : -1;
        const dur = 28000 + Math.random() * 14000;
        sat = { t0: t, x0: dirx > 0 ? -20 : w + 20, y0: h * (0.12 + Math.random() * 0.6), vx: dirx * (w + 40) / dur, vy: (Math.random() - 0.5) * h * 0.25 / dur, dur, ping: -1e9, sx: -1e4, sy: -1e4 };
        return true;
      },
    };
    // Each event can be switched off in Settings; a disabled one never starts, however it is asked for.
    const FX_KEY = { sat: 'fxSat' };
    Object.keys(spawn).forEach((k) => {
      const f = spawn[k];
      spawn[k] = (t, force) => (settings[FX_KEY[k]] === false ? false : f(t, force));
    });
    const CADENCE = { sat: [70000, 150000] };
    const runSkyEvents = (t) => {
      while (SKY.queue && SKY.queue.length) spawn[SKY.queue.shift()](t, true);
      const rate = { rare: 1, often: 0.3 }[settings.devSkyEvents];
      if (!rate) return;
      const F = SKY.fxNext || (SKY.fxNext = {});
      Object.keys(CADENCE).forEach((k) => {
        const [lo, hi] = CADENCE[k];
        if (F[k] == null) F[k] = SKY.openMs + lo * rate * (0.3 + Math.random() * 0.4);
        if (SKY.openMs >= F[k] && spawn[k](t)) F[k] = SKY.openMs + (lo + Math.random() * (hi - lo)) * rate;
      });
    };

    const frameBody = (t) => {
      if (!cv.isConnected) { if (ro) ro.disconnect(); return; }
      const dt = Math.min(48, t - (last || t));
      last = t;
      const mi = new Date().getMinutes();
      if (mi !== lastMin) { lastMin = mi; paintBg(); }

      SKY.openMs = (SKY.openMs || 0) + dt;
      const night = nightK();
      if (!calm) runSkyEvents(t);

      // Wobble: each star's drawn spot chases its real spot on an underdamped spring.
      const [wk, wd] = WOBBLE[settings.devWobble] || WOBBLE.default;
      stars.forEach((st) => {
        if (calm || !wk || st.rx === undefined) { st.rx = st.nx; st.ry = st.ny; st.vx = 0; st.vy = 0; return; }
        for (let i = 0; i < Math.max(1, Math.round(dt / 8)); i++) {
          st.vx = (st.vx + (st.nx - st.rx) * wk) * wd;
          st.vy = (st.vy + (st.ny - st.ry) * wk) * wd;
          st.rx += st.vx;
          st.ry += st.vy;
        }
      });

      if (focus) {
        focus.k += (focus.goal - focus.k) * Math.min(1, dt * 0.01);
        if (!focus.goal && focus.k < 0.01) focus = null;
      }
      const fk = focus ? easeOutCubic(clamp01(focus.k)) : 0;

      // Ease the camera toward where the wheel and double-click want it.
      const f = calm ? 1 : Math.min(1, dt * 0.012);
      view.s += (goal.s - view.s) * f;
      view.ox += (goal.ox - view.ox) * f;
      view.oy += (goal.oy - view.oy) * f;
      fit(view);
      SKY.cam = { s: goal.s, ox: goal.ox, oy: goal.oy };

      if (!antique) ctx.drawImage(bg, 0, 0, w, h);
      if (!calm && !antique) {
        skyGlow(ctx, w * 0.7 + Math.sin(t / 9000) * w * 0.05, h * 0.3 + Math.cos(t / 11000) * h * 0.05, Math.max(w, h) * 0.3, accRgb, 0.05);
        skyGlow(ctx, w * 0.25 + Math.cos(t / 12000) * w * 0.05, h * 0.65 + Math.sin(t / 8000) * h * 0.05, Math.max(w, h) * 0.28, [90, 130, 255], 0.05);
      }

      if (!antique) dustLayers.forEach(({ k, pts }) => {
        const sk = 1 + (view.s - 1) * k;
        const offX = (view.ox - (w - w * view.s) / 2) * k;
        const offY = (view.oy - (h - h * view.s) / 2) * k;
        pts.forEach(([x, y, r, a]) => {
          const px = (((x * w - w / 2) * sk + w / 2 + offX) % w + w) % w;
          const py = (((y * h - h / 2) * sk + h / 2 + offY) % h + h) % h;
          const tw = calm ? 0.8 : 0.5 + 0.5 * Math.sin(t / (500 + a * 1100) + x * 40);
          ctx.fillStyle = 'rgba(214,226,255,' + ((0.18 + a * 0.55) * (0.45 + 0.55 * tw) * skyDust).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(px, py, r * (0.8 + 0.4 * tw), 0, TAU);
          ctx.fill();
        });
      });

      clusters.forEach((cl, gi) => {
        let cx = 0;
        let cy = 0;
        let arrive = 0;
        let top = Infinity;
        let bot = -Infinity;
        cl.members.forEach((st) => {
          const [px, py] = pos(st);
          cx += px;
          cy += py;
          top = Math.min(top, py);
          bot = Math.max(bot, py);
          arrive = Math.max(arrive, SKY.grew.get(st.n) || 0);
        });
        cx /= cl.members.length;
        cy /= cl.members.length;
        let rad = 0;
        cl.members.forEach((st) => { const [px, py] = pos(st); rad = Math.max(rad, Math.hypot(px - cx, py - cy)); });
        Object.assign(cl, { cx, cy, rad, top, bot });
        cl.hk += ((cl === hoveredCl ? 1 : 0) - cl.hk) * Math.min(1, dt * 0.01);
        const lit = cl === hoveredCl || (!!pointed && pointed.includes(cl.members[0].n)) || (!!hovered && cl.members.includes(hovered)) || (!!starDrag && cl.members.includes(starDrag.s)) || (!!clDrag && clDrag.cl === cl);
        cl.lk += ((lit ? 1 : 0) - cl.lk) * Math.min(1, dt * 0.012);
        const born = clamp01((t - arrive) / 1200);
        if (!antique) skyGlow(ctx, cx, cy, rad + 80, accRgb, (0.1 + 0.08 * cl.hk) * born * (calm ? 1 : 0.8 + 0.2 * Math.sin(t / 2400 + gi)));
      });

      // Shooting stars: a short run of two now and then, each with a tapered tail and a bright head.
      if (!calm && !antique && settings.fxShoot && settings.devShootRate > 0 && t > nextShoot) {
        const count = Math.random() < 0.2 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const ang = Math.PI * (0.78 + Math.random() * 0.1);
          shoots.push({
            x: w * (0.3 + Math.random() * 0.8), y: -10 + Math.random() * h * 0.3,
            dx: Math.cos(ang), dy: Math.sin(ang), v: 0.7 + Math.random() * 0.7,
            len: 90 + Math.random() * 90, life: 950 + Math.random() * 600, t0: t + i * 260,
            tint: Math.random() < 0.3 ? [255, 214, 234] : [225, 236, 255],
          });
        }
        nextShoot = t + (3500 + Math.random() * 6500) * (1 + 1.2 * (1 - nightK())) / settings.devShootRate;
      }
      for (let i = shoots.length - 1; i >= 0; i--) {
        const sh = shoots[i];
        const age = (t - sh.t0) / sh.life;
        if (age < 0) continue;
        if (age >= 1) { shoots.splice(i, 1); continue; }
        const dist = (t - sh.t0) * sh.v;
        const hx = sh.x + sh.dx * dist;
        const hy = sh.y + sh.dy * dist;
        const tx = hx - sh.dx * sh.len;
        const ty = hy - sh.dy * sh.len;
        const fade = (age < 0.1 ? age / 0.1 : 1) * (age > 0.7 ? (1 - age) / 0.3 : 1) * (0.4 + 0.6 * nightK());
        const col = sh.tint.join(',');
        ctx.lineCap = 'round';
        [[4, 0.12], [1.8, 0.9]].forEach(([lw, a]) => {
          const sg = ctx.createLinearGradient(tx, ty, hx, hy);
          sg.addColorStop(0, 'rgba(' + col + ',0)');
          sg.addColorStop(1, 'rgba(' + col + ',' + (a * fade).toFixed(3) + ')');
          ctx.strokeStyle = sg;
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(hx, hy);
          ctx.stroke();
        });
        ctx.lineCap = 'butt';
        skyGlow(ctx, hx, hy, 10, sh.tint, 0.8 * fade);
      }

      // Satellite: a slow dot. Steady at night (and it slips into Earth's shadow), a rare glint at dusk and dawn, faint by day. Click it.
      if (sat) {
        const a = (t - sat.t0) / sat.dur;
        if (a >= 1) sat = null;
        else if (antique) {
          // It belongs to the paper: it moves with the map, not with the pane.
          sat.mx = sat.x0 + sat.vx * (t - sat.t0);
          sat.my = sat.y0 + sat.vy * (t - sat.t0);
          sat.sx = sat.mx * view.s + view.ox;
          sat.sy = sat.my * view.s + view.oy;
        }
        else {
          const nk = nightK();
          sat.sx = sat.x0 + sat.vx * (t - sat.t0);
          sat.sy = sat.y0 + sat.vy * (t - sat.t0);
          const edge = Math.min(1, a / 0.04, (1 - a) / 0.04);
          const shadow = nk > 0.5 ? 1 - 0.9 * Math.exp(-Math.pow((a - 0.58) / 0.05, 2)) : 1;
          const flare = (1 - nk) * Math.exp(-Math.pow((a - 0.35) / 0.025, 2));
          const ping = t - sat.ping < 800 ? 1 - (t - sat.ping) / 800 : 0;
          const al = (0.4 + 0.55 * nk) * edge * shadow;
          skyGlow(ctx, sat.sx, sat.sy, 6 + 16 * ping + 10 * flare, [255, 244, 214], 0.3 * al + 0.7 * flare + 0.5 * ping);
          ctx.fillStyle = 'rgba(255,248,228,' + Math.min(1, al + flare).toFixed(3) + ')';
          ctx.fillRect(sat.sx - 1.1, sat.sy - 1.1, 2.4, 2.4);
          if (ping > 0) {
            ctx.strokeStyle = 'rgba(255,248,228,' + (0.6 * ping).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(sat.sx, sat.sy, 4 + 26 * (1 - ping), 0, TAU);
            ctx.stroke();
          }
          // The satellite blinks the message in Morse while it plays.
          if (sat.mt) {
            const mu = (t - sat.mt) / 50;
            if (MORSE_TL.some(([a, b]) => mu >= a && mu < b)) skyGlow(ctx, sat.sx, sat.sy, 22, [255, 248, 228], 0.9);
          }
        }
      }

      // Links: drawn from one end, brighter around the hovered star, with a small spark travelling along each.
      if (!antique) edges.forEach((e) => {
        const k = easeOutCubic(clamp01((t - (SKY.edgeGrew.get(e.key) || 0)) / 900));
        const lk = e.cl ? e.cl.lk : 0;
        if (k <= 0 || lk < 0.01) return;
        const [ax, ay] = pos(e.a);
        const [bx, by] = pos(e.b);
        const lit = !!hovered && (hovered.n === e.a.n || hovered.n === e.b.n);
        const dim = !!hovered && !lit;
        const base = (lit ? 0.85 : dim ? 0.12 : 0.34) * lk;
        const lg = ctx.createLinearGradient(ax, ay, bx, by);
        lg.addColorStop(0, 'rgba(200,214,255,' + (base * 0.5).toFixed(3) + ')');
        lg.addColorStop(0.5, lit ? acc(0.9 * lk) : 'rgba(200,214,255,' + base.toFixed(3) + ')');
        lg.addColorStop(1, 'rgba(200,214,255,' + (base * 0.5).toFixed(3) + ')');
        ctx.strokeStyle = lg;
        ctx.lineWidth = lit ? 1.6 : 1;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax + (bx - ax) * k, ay + (by - ay) * k);
        ctx.stroke();
        if (!calm && k >= 1) {
          const u = (t / 3200 + e.ph) % 1;
          skyGlow(ctx, ax + (bx - ax) * u, ay + (by - ay) * u, 7, [220, 230, 255], (dim ? 0.15 : 0.55) * lk);
        }
      });

      if (sug && !antique) drawGhosts(t);
      if (antique) {
        paintMap({ t, dt, w, h, view, dark: nightK(), calm, mouse, hovered, hoveredGhost, pointed, dropTarget, dragged: starDrag && starDrag.moved ? starDrag.s : null, sat, ghostK: ghostK(t), hidden: focus && fk > 0.01 ? focus.s : null });
      }
      if (fk > 0.01) {
        ctx.fillStyle = (antique ? 'rgba(34,19,8,' : 'rgba(4,5,15,') + ((antique ? 0.82 : 0.72) * fk).toFixed(3) + ')';
        ctx.fillRect(0, 0, w, h);
      }
      const zr = clampTo(Math.sqrt(view.s), 0.8, 1.7);
      stars.forEach((s) => {
        if (antique && !(focus && focus.s === s && fk > 0.01)) return;
        const age = t - (SKY.grew.get(s.n) || 0);
        if (age < 0) return;
        let [px, py0] = pos(s);
        if (!burst.has(s.n)) {
          burst.add(s.n);
          if (!calm && age < 600) {
            for (let i = 0; i < 10; i++) {
              const an = TAU * i / 10 + Math.random();
              const sp = 0.05 + Math.random() * 0.1;
              parts.push({ x: px, y: py0, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, t0: t, life: 700 + Math.random() * 500 });
            }
          }
        }
        const isHover = (!!hovered && hovered.n === s.n) || (!!pointed && pointed.length === 1 && pointed[0] === s.n) || (!!starDrag && starDrag.s === s);
        s.hk += ((isHover ? 1 : 0) - s.hk) * Math.min(1, dt * 0.015);
        const linked = !!hovered && edges.some((e) => (e.a.n === hovered.n && e.b.n === s.n) || (e.b.n === hovered.n && e.a.n === s.n));
        const isFocus = !!focus && focus.s === s;
        let py = py0 + (calm ? 0 : Math.sin(t / 1500 + s.ph) * 1.4);
        if (isFocus) { px += (w / 2 - px) * fk; py += (h * 0.36 - py) * fk; }
        const R = (8.5 + 4 * s.hk) * (0.85 + 0.35 * s.bright) * easeOutBack(clamp01(age / 800)) * zr * (calm ? 1 : 0.88 + 0.12 * Math.sin(t / 700 + s.ph)) * (isFocus ? 1 + 2.4 * fk : 1);
        ctx.globalAlpha = (hovered && !isHover && !linked ? 0.45 : 1) * (focus && !isFocus ? 1 - 0.9 * fk : 1);

        if (age < 1100) {
          const a = age / 1100;
          ctx.strokeStyle = 'rgba(255,255,255,' + ((1 - a) * 0.55).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, 6 + easeOutCubic(a) * 40, 0, TAU);
          ctx.stroke();
        }
        skyGlow(ctx, px, py, R * 4, s.rgb, (0.32 + 0.2 * s.hk) * (0.55 + 0.45 * s.bright));
        if (dropTarget === s && starDrag && starDrag.moved) {
          const [ax, ay] = pos(starDrag.s);
          ctx.save();
          ctx.setLineDash([4, 5]);
          ctx.strokeStyle = acc(0.6);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.restore();
        }
        const pu = SKY.pulse && SKY.pulse.get(s.n);
        if (pu && t - pu < 900) {
          const pa = (t - pu) / 900;
          ctx.strokeStyle = acc((1 - pa) * 0.8);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, R * 2 + easeOutCubic(pa) * 34, 0, TAU);
          ctx.stroke();
        }
        if (dropTarget === s) {
          ctx.strokeStyle = acc(0.85);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, R * 2.6, 0, TAU);
          ctx.stroke();
        }
        if (s.hk > 0.02) {
          skyGlow(ctx, px, py, R * 3.2, accRgb, 0.45 * s.hk);
          ctx.strokeStyle = acc(0.6 * s.hk);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, R * 2 + (calm ? 0 : Math.sin(t / 300) * 2), 0, TAU);
          ctx.stroke();
        }
        // A real star: a soft dot that blinks.
        const tw = calm ? 1 : 0.62 + 0.38 * Math.abs(Math.sin(t / (420 + ((s.ph * 100) % 5) * 110) + s.ph * 5));
        const core = R * 0.4 * (0.9 + 0.2 * tw);
        skyGlow(ctx, px, py, R * 1.7, s.rgb, 0.5 * tw * (0.6 + 0.4 * s.bright));
        const ga = ctx.globalAlpha;
        ctx.globalAlpha = ga * (0.7 + 0.3 * tw) * (0.65 + 0.35 * s.bright);
        ctx.fillStyle = s.hk > 0.5 ? '#fff' : s.tint;
        ctx.beginPath();
        ctx.arc(px, py, core, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(px, py, core * 0.5, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      // Hover: a few blinking dots circle the star, one per favorite (up to 5).
      const dotWant = !focus && !starDrag ? hovered : null;
      if (dotWant && orbit.s !== dotWant) {
        orbit.s = dotWant;
        orbit.n = Math.min(settings.devOrbitDots, favsWithTags([dotWant.n]).length);
        orbit.k = 0;
      }
      orbit.k += ((dotWant && orbit.s === dotWant ? 1 : 0) - orbit.k) * Math.min(1, dt * 0.012);
      if (orbit.k < 0.01 && !dotWant) { orbit.s = null; orbit.n = 0; }
      if (!calm) orbit.t += dt;
      if (orbit.s && orbit.n && orbit.k > 0.02) {
        const [ox, oy] = pos(orbit.s);
        const e1 = easeOutCubic(clamp01(orbit.k));
        ctx.save();
        for (let i = 0; i < orbit.n; i++) {
          const tilt = (i * Math.PI) / orbit.n + 0.35;
          const A = 30 * e1;
          const B = 12 * e1;
          ctx.strokeStyle = 'rgba(' + lite + ',' + ((antique ? 0.35 : 0.1) * e1).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(ox, oy, A, B, tilt, 0, TAU);
          ctx.stroke();
          const ph = (orbit.t / (2600 + i * 480)) * TAU * (i % 2 ? -1 : 1) + i * 2.4;
          const lx = Math.cos(ph) * A;
          const ly = Math.sin(ph) * B;
          const x = ox + lx * Math.cos(tilt) - ly * Math.sin(tilt);
          const y = oy + lx * Math.sin(tilt) + ly * Math.cos(tilt);
          const tw = calm ? 1 : 0.55 + 0.45 * Math.abs(Math.sin(t / 300 + i * 2));
          if (!antique) skyGlow(ctx, x, y, 7, [255, 255, 255], 0.55 * tw * e1);
          ctx.fillStyle = 'rgba(' + lite + ',' + (0.95 * tw * e1).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(x, y, 1.7, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }

      // Focus: the favorites of the chosen star orbit it slowly, and can be clicked.
      if (focus && fk > 0.02) {
        const n = focus.items.length;
        const cx = w / 2;
        const cy = h * 0.36;
        focus.hover = focus.hit.findIndex((o) => o && Math.hypot(o.x - mouse.x, o.y - mouse.y) < o.r + 6);
        orbitHover = focus.hover;
        focus.speed += ((focus.hover >= 0 ? 0 : 1) - focus.speed) * Math.min(1, dt * 0.014);
        if (!calm) focus.t += dt * focus.speed;
        const A0 = Math.min(w * 0.3, 170);
        const draws = [];
        focus.hit = [];
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.1 * fk).toFixed(3) + ')';
        ctx.lineWidth = 1;
        focus.items.forEach((r, i) => {
          const A = A0 * (0.62 + 0.38 * (i % 2)) * fk;
          const B = A * 0.4;
          const tilt = (i * Math.PI) / n + 0.25;
          ctx.beginPath();
          ctx.ellipse(cx, cy, A, B, tilt, 0, TAU);
          ctx.stroke();
          const ph = (focus.t / (14000 + i * 1800)) * TAU * (i % 2 ? -1 : 1) + i * 2.1;
          const lx = Math.cos(ph) * A;
          const ly = Math.sin(ph) * B;
          const x = cx + lx * Math.cos(tilt) - ly * Math.sin(tilt);
          const y = cy + lx * Math.sin(tilt) + ly * Math.cos(tilt);
          focus.hk[i] += ((focus.hover === i ? 1 : 0) - focus.hk[i]) * Math.min(1, dt * 0.02);
          const depth = Math.sin(ph);
          const rad = (19 + 4 * depth + 7 * focus.hk[i]) * fk;
          focus.hit[i] = { x, y, r: rad };
          draws.push({ r, i, x, y, rad, depth });
        });
        ctx.restore();
        draws.sort((p, q) => p.depth - q.depth).forEach(({ r, i, x, y, rad }) => {
          const im = thumbImg(r);
          ctx.save();
          ctx.globalAlpha = fk;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, TAU);
          ctx.fillStyle = '#0b0d1c';
          ctx.fill();
          ctx.clip();
          if (im.complete && im.naturalWidth) {
            const side = Math.min(im.naturalWidth, im.naturalHeight);
            ctx.drawImage(im, (im.naturalWidth - side) / 2, (im.naturalHeight - side) / 2, side, side, x - rad, y - rad, rad * 2, rad * 2);
          }
          ctx.restore();
          ctx.save();
          ctx.globalAlpha = fk;
          ctx.strokeStyle = focus.hk[i] > 0.4 ? acc(0.9) : 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, TAU);
          ctx.stroke();
          ctx.restore();
        });
      }

      const labelA = antique ? 0 : clamp01((view.s - 1.15) / 0.35); // the map writes its own names
      if (labelA > 0.01) {
        ctx.save();
        ctx.font = '600 11px ' + fontFam;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
        ctx.shadowColor = 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = 8;
        ctx.fillStyle = 'rgba(232,238,255,' + (0.9 * labelA).toFixed(3) + ')';
        clusters.forEach((cl) => {
          if (cl.label && cl !== hoveredCl) ctx.fillText(cl.label.toUpperCase(), cl.cx, cl.bot + 30);
        });
        ctx.restore();
      }

      // Round map: the whole 3 x 3 sky in a circle, with the part you see outlined. Click or drag to jump.
      miniK += ((!focus && goal.s > 0.36 ? 1 : 0) - miniK) * Math.min(1, dt * 0.012);
      if (miniK > 0.02) {
        const r = 52;
        const mcx = r + 16;
        const mcy = r + 16;
        const q = r * Math.SQRT2;
        const ql = mcx - q / 2;
        const qt = mcy - q / 2;
        const W = 1 + 2 * SKY_PAD;
        const mxf = (nx) => ql + ((nx + SKY_PAD) / W) * q;
        const myf = (ny) => qt + ((ny + SKY_PAD) / W) * q;
        ctx.save();
        ctx.globalAlpha = miniK;
        ctx.beginPath();
        ctx.arc(mcx, mcy, r, 0, TAU);
        ctx.fillStyle = antique ? 'rgba(52,32,16,.88)' : 'rgba(6,8,22,0.72)';
        ctx.fill();
        ctx.clip();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1;
        ctx.strokeRect(mxf(0), myf(0), q / W, q / W);
        stars.forEach((s) => {
          ctx.fillStyle = 'rgba(235,240,255,' + (0.55 + 0.4 * s.bright).toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(mxf(s.nx), myf(s.ny), 1.3 + s.bright, 0, TAU);
          ctx.fill();
        });
        const vx0 = clampTo(-view.ox / (w * view.s), -SKY_PAD, 1 + SKY_PAD);
        const vx1 = clampTo((w - view.ox) / (w * view.s), -SKY_PAD, 1 + SKY_PAD);
        const vy0 = clampTo(-view.oy / (h * view.s), -SKY_PAD, 1 + SKY_PAD);
        const vy1 = clampTo((h - view.oy) / (h * view.s), -SKY_PAD, 1 + SKY_PAD);
        ctx.strokeStyle = acc(0.9);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mxf(vx0), myf(vy0), mxf(vx1) - mxf(vx0), myf(vy1) - myf(vy0));
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = miniK;
        ctx.strokeStyle = 'rgba(255,255,255,0.24)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(mcx, mcy, r, 0, TAU);
        ctx.stroke();
        ctx.restore();
        miniGeo = { cx: mcx, cy: mcy, r, ql, qt, q };
      } else {
        miniGeo = null;
      }

      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        const age = (t - p.t0) / p.life;
        if (age >= 1) { parts.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.97;
        p.vy *= 0.97;
        ctx.fillStyle = 'rgba(255,236,200,' + (1 - age).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.6 * (1 - age) + 0.2, 0, TAU);
        ctx.fill();
      }
      requestAnimationFrame(frame);
    };
    // A failure in the draw loop is shown in the pane instead of leaving it blank.
    const frame = (t) => {
      try { frameBody(t); } catch (e) {
        console.error('[Realbooru Enhancer] Sky:', e);
        { const h = el('div', 'rb-sky-hint', 'Sky error: ' + (e && e.message ? e.message : e) + '\n' + String(e && e.stack || '').split('\n').slice(1, 6).map(stackLine).join('\n')); h.style.whiteSpace = 'pre-wrap'; wrap.appendChild(h); }
      }
    };
    requestAnimationFrame(frame);
  }

  /* ==========================================================================
   * Sky suggestions (1.64.0): groups of tags that share favorites more often than chance, and names for them.
   * Everything is computed here, from the favorites list. Nothing is sent anywhere.
   * ======================================================================== */

  // Tags that say little about taste: counts of people, basic body and hair words, framing, file and site words.
  const SUG_GENERIC = new RegExp('^(?:' + [
    '\\d+\\+?(?:girl|boy|female|male|futa)s?.*', '(?:multiple|two|three)_.*', '(?:fe)?male(?:s|_only|_focus|_solo)?', 'solo.*', 'wom[ae]n', 'girls?', 'm[ae]n', 'boys?', 'couple', 'duo', 'group',
    'straight', 'hetero(?:sexual)?', 'sex', 'nsfw', 'porn(?:star)?', 'nude.*', 'naked.*', '.*_nude', 'topless.*', 'bottomless.*', 'nudity', 'undressed', 'exposed_.*', 'uncensored', 'erotic', 'sexy', 'hot', 'human', 'real(?:istic)?(?:_person)?',
    '(?:[a-z-]+_)*(?:breasts?|boobs?|tits?|ass|butt|buttocks|hair|eyes|skin|skinned(?:_(?:fe)?male)?|nipples?|areolae?|pussy|penis|testicles|balls|anus|labia|clitoris|thighs?|hips|legs?|feet|foot|toes|hands?|fingers?|nails|lips|face|ears?|nose|mouth|teeth|tongue|neck|shoulders?|arms?|armpits?|back|belly|stomach|navel|midriff|waist|body|figure|cleavage|knees|collarbone|eyebrows|eyelashes)',
    // "tan-skinned_woman", "plump_female": a look plus the word for a person. Acts and roles stay.
    '(?:[a-z_-]*(?:skinned|haired|dressed|clothed|breasted|bodied)|chubby|plump|curvy|white|black|asian|light|dark|pale|tan|caucasian|latina?|tattooed|nude|naked|clothed|busty|petite|slim|thick|pregnant|partially_clothed|japanese|korean|chinese)_(?:.*_)?(?:fe)?(?:male|man|woman|girl|boy)s?', '.*_only', '\\d*trans', 'trap', 'faceless.*', 'fem', 'femme', 'women?_.*',
    'vagina', 'vulva', 'pussy_slit', 'smug', 'labia.*', 'clitor.*', 'asshole', 'butthole', 'tummy', 'plump', 'hangers', 'underboob', 'sideboob', 'cellulite', 'acne', 'glands_of.*', 'belly_rolls', 'moles?', 'freckles', 'veins?', 'fingernails', 'toenails', 'eyelashes', 'intraracial', 'clothes', 'clothing', 'clothed', 'partially_.*', 'fully_.*', '(?:av|jav|porn)_.*', 'close_up', 'above', 'below', 'top', 'bottom', 'backside', 'foot_up', 'front', 'behind', 'side', 'laying.*', 'presenting.*', 'posing', 'pose', '.*_forward', 'accessories', 'jewelry', 'leg_up', 'legs_.*', 'arms_.*', 'moan.*', 'eye_contact', 'happy', 'laugh.*', 'talking',
    'blondes?', 'brunettes?', 'redheads?', 'gingers?', 'bust[ye].*', 'curvy.*', 'curvaceous', 'voluptuous', 'thick.*', 'chubby', 'slim.*', 'skinny', 'petite', 'feminine', 'hourglass.*', 'shaved', 'vaginal.*', 'penetration', 'erect.*', 'erection', 'genitals', 'mammal',
    'looking_.*', 'facing_.*', '.*_view', '.*_focus', 'view_.*', '.*_shot', 'close-?up', 'standing', 'sitting', 'lying.*', 'on_.*', 'from_.*', 'pov', 'smil(?:e|ing)', 'open_.*', 'closed_.*', 'indoors?', 'outdoors?', 'inside', 'outside', 'bed(?:room)?', 'room', 'wall', 'floor', 'white', 'black', 'vertical(?:_video)?', 'portrait',
    '.*video.*', '.*audio.*', 'webm', 'mp4', 'gif', 'animated.*', 'sound.*', 'loop.*', '.*res(?:olution)?', 'hd', '\\d+k?', '\\d+p', 'photo.*', 'image', 'tagme', 'source.*', 'text', 'english.*', 'watermark.*', 'logo', 'signature', 'username', 'url', 'twitter', 'x\\.com', 'onlyfans.*', 'instagram', 'tiktok', 'reddit', 'patreon', 'pornhub', 'manyvids', 'amateur', 'professional', 'model', 'female_model', 'censored', '.*_filter',
  ].join('|') + ')$');
  // Never suggested, whatever the counts say.
  const SUG_NEVER = /(?:^|_)(?:loli|shota|child|children|kid|kids|underage|toddler|teen|teens|teenager|young|younger|minor|schoolgirl)(?:_|$)/;

  const SUG_KEY = 'rb_sky_sug'; // { tags: blocked tags, groups: dismissed groups }
  function sugOff() {
    try {
      const v = jparse(GM_getValue(SUG_KEY, '{}'));
      const list = (x) => (Array.isArray(x) ? x.filter((s) => typeof s === 'string') : []);
      return { tags: list(v && v.tags), groups: list(v && v.groups) };
    } catch (e) { return { tags: [], groups: [] }; }
  }
  function sugSkip(kind, value) {
    const off = sugOff();
    off[kind] = [...new Set([...off[kind], value])].slice(-200);
    GM_setValue(SUG_KEY, jstr(off));
    SKY.sug = null;
  }

  // The groups worth suggesting now, best first: [{ tags, n }], where n counts favorites that carry two or more of the tags.
  function skySuggestions() {
    const N = FAVS.items.length;
    if (N < 20) return [];
    const off = sugOff(), blocked = new Set(off.tags), dismissed = off.groups.map((g) => g.split('|')), types = tagTypes();
    const linked = new Set(starLinks().flatMap((k) => k.split('|'))), stars = new Set(starTags());
    const useful = (t) => !linked.has(t) && !blocked.has(t) && !TASTE_SKIP.has(t) && /[a-z]{3}/.test(t) && !SUG_GENERIC.test(t) && !SUG_NEVER.test(t) && (!types[t] || types[t] === 'general');
    const has = new Map(); // tag -> the favorites that carry it
    FAVS.items.forEach((r, i) => new Set(favTagList(r)).forEach((t) => {
      if (!has.has(t)) has.set(t, new Set());
      has.get(t).add(i);
    }));
    const tags = [...has.keys()].filter((t) => { const n = has.get(t).size; return n >= 3 && n <= N * 0.12 && useful(t); })
      .sort((a, b) => has.get(b).size - has.get(a).size).slice(0, 500);
    const both = (a, b) => { let n = 0; const B = has.get(b); has.get(a).forEach((i) => { if (B.has(i)) n++; }); return n; };
    const words = new Map(tags.map((t) => [t, t.split(/[_-]/).filter((x) => x.length > 2).map((x) => x.replace(/(?:ing|s)$/, ''))]));
    const alike = (a, b) => words.get(a).some((x) => words.get(b).includes(x)); // two spellings of one idea
    const bond = new Map();
    const get = (a, b) => bond.get(a < b ? a + '|' + b : b + '|' + a) || 0;
    const pairs = [];
    for (let i = 0; i < tags.length; i++) {
      for (let j = i + 1; j < tags.length; j++) {
        const a = tags[i], b = tags[j], n = both(a, b);
        if (n < 3 || alike(a, b)) continue;
        // How far above chance they meet, from 0 to 1 (normalized pointwise mutual information).
        const s = Math.log((n * N) / (has.get(a).size * has.get(b).size)) / -Math.log(n / N);
        if (s < 0.35) continue;
        const v = s * Math.min(1, Math.log1p(n) / Math.log(9));
        bond.set(a < b ? a + '|' + b : b + '|' + a, v);
        pairs.push([a, b, v]);
      }
    }
    pairs.sort((p, q) => q[2] - p[2] || (p[0] < q[0] ? -1 : 1));
    const used = new Set(), out = [];
    pairs.forEach(([a, b]) => {
      if (used.has(a) || used.has(b)) return;
      const group = [a, b];
      while (group.length < 5) {
        let best = null, top = 0.28;
        tags.forEach((t) => {
          if (used.has(t) || group.some((g) => g === t || alike(g, t))) return;
          const v = group.reduce((x, g) => x + get(g, t), 0) / group.length + (stars.has(t) ? 0.05 : 0);
          if (v > top && group.filter((g) => get(g, t)).length > group.length / 2) { top = v; best = t; }
        });
        if (!best) break;
        group.push(best);
      }
      if (group.length < 3) return;
      group.forEach((t) => used.add(t));
      if (dismissed.some((d) => group.filter((t) => d.includes(t)).length * 2 > group.length)) return;
      const hits = new Map();
      group.forEach((t) => has.get(t).forEach((i) => hits.set(i, (hits.get(i) || 0) + 1)));
      const n = [...hits.values()].filter((x) => x > 1).length;
      let sum = 0;
      group.forEach((x, i) => group.slice(i + 1).forEach((y) => { sum += get(x, y); }));
      group.sort((x, y) => has.get(y).size - has.get(x).size);
      out.push({ tags: group, n, score: (sum / (group.length * (group.length - 1) / 2)) * Math.log1p(n) + 0.3 * group.filter((t) => stars.has(t)).length + (skyThemes(group).length ? 0.8 : 0) });
    });
    return out.sort((x, y) => y.score - x.score);
  }

  /* ---------- names ---------- */
  // Built from parts: a theme gives mock Latin, creatures and objects; every tag can also carry a sky word.
  const SKY_THEMES = [
    { re: /(?:^|_)(?:(?:deep)?throat|gag|swallow|blowjob|fellatio|oral|gokkun|drinking|drool|saliva|spit)/, latin: ['Gula Profunda', 'Gula Majoris', 'Fauces Minor', 'Silentium Magnum'], who: ['Serpent', 'Pelican', 'Funnel', 'Sword Swallower'], how: ['Gagless', 'Compliant', 'Bottomless', 'Speechless'],
      note: ['Visible to the naked eye. Frequently observed. Never refluxed.', 'Depth unknown. The line ran out.'] },
    { re: /(?:^|_)(?:matur|milf|mom|mother|gilf|stretch_mark|tiger_stripe|wife|cougar|sag)/, latin: ['Ursa Matura', 'Matrona Major', 'Voluptas Major', 'Domina Vetus'], who: ['Matron', 'She-Bear', 'Titaness', 'Settee'], how: ['Well-Worn', 'Seasoned', 'Unbothered', 'Distinguished'],
      note: ['An elder bear. She has earned every stripe.', 'Older than most stars, and better informed.'] },
    { re: /(?:^|_)(?:dildo|fleshlight|toy|vibrator|strap|machine|plug|silicone|doll)/, latin: ['Lux Carnea', 'Lascivia Minor', 'Machina Dulcis', 'Equus Silicis'], who: ['Sleeve', 'Stallion', 'Contraption', 'Toolbox'], how: ['Overworked', 'Rechargeable', 'Ambitious', 'Unlicensed'],
      note: ['Astronomers confirm: nothing that large should fit. It does.', 'Batteries not included in the survey.'] },
    { re: /(?:^|_)(?:anal|gape|twerk|bent|doggy|spread|thong|panties|squat|jiggle)/, latin: ['Luna Plena', 'Tergum Majus', 'Porta Australis', 'Gemini Posteriores'], who: ['Peach', 'Mare', 'Pendulum', 'Moon'], how: ['Restless', 'Unapologetic', 'Generous', 'Southern'],
      note: ['Rises late. Sets off alarms.', 'A full moon, regardless of the calendar.'] },
    { re: /(?:^|_)(?:cum|creampie|facial|bukkake|squirt|orgasm|ejac|wet|oil)/, latin: ['Via Lactea Altera', 'Fons Aeternus', 'Pluvia Alba', 'Diluvium Minor'], who: ['Fountain', 'Otter', 'Comet', 'Weather Front'], how: ['Unmopped', 'Overflowing', 'Punctual', 'Slippery'],
      note: ['A second milky way. Bring a towel.', 'Meteor shower expected. Cover the furniture.'] },
    { re: /(?:^|_)(?:bondage|bdsm|rope|collar|leash|choke|slap|spank|dominat|submis|latex|leather|femdom|rough)/, latin: ['Vincula Major', 'Catena Dulcis', 'Domina Ferrea', 'Nodus Gordianus'], who: ['Knot', 'Falcon', 'Governess', 'Hound'], how: ['Obedient', 'Tightly Wound', 'Strict', 'Patient'],
      note: ['Fixed in place. By request.', 'Does not move until told.'] },
    { re: /(?:^|_)(?:gangbang|threesome|orgy|double|group|foursome)/, latin: ['Concilium Plenum', 'Turba Felix', 'Corona Densa'], who: ['Committee', 'Swarm', 'Parliament', 'Queue'], how: ['Crowded', 'Overbooked', 'Cooperative', 'Well-Attended'],
      note: ['Too many bodies for a stable orbit. Nobody minds.'] },
    { re: /(?:^|_)(?:stocking|lingerie|heel|boots|fishnet|dress|skirt|corset|pantyhose|cosplay|uniform|glasses|makeup|lipstick|jewel|choker)/, latin: ['Vestis Brevis', 'Lyra Vestita', 'Cassiopeia Ornata'], who: ['Peacock', 'Seamstress', 'Magpie', 'Wardrobe'], how: ['Overdressed', 'Half-Buttoned', 'Immaculate', 'Expensive'],
      note: ['Dressed for a party that never needed clothes.'] },
    { re: /(?:^|_)(?:tattoo|pierc|goth|alt|punk|emo|dyed)/, latin: ['Corvus Pictus', 'Umbra Picta', 'Noctua Major'], who: ['Raven', 'Moth', 'Black Cat', 'Drummer'], how: ['Inked', 'Nocturnal', 'Moody', 'Well-Pierced'],
      note: ['Only visible in the dark. Prefers it that way.'] },
    { re: /(?:^|_)(?:lesbian|yuri|girl_on_girl|tribad|scissor|kiss)/, latin: ['Gemini Dulces', 'Sappho Major', 'Lyra Duplex'], who: ['Twins', 'Swans', 'Tangle', 'Duet'], how: ['Inseparable', 'Entwined', 'Mutual', 'Unhurried'],
      note: ['A binary system. Third parties may observe.'] },
    { re: /(?:^|_)(?:beach|pool|shower|bath|bikini|swim|public|car|kitchen|office|nature|couch|sofa|mirror|selfie|webcam|phone)/, latin: ['Speculum Vanum', 'Terra Cognita', 'Domus Aperta'], who: ['Neighbor', 'Lighthouse', 'Otter', 'Tourist'], how: ['Curious', 'Well-Lit', 'Misplaced', 'Off-Duty'],
      note: ['Location disclosed by the subject.'] },
  ];
  // These describe people, not acts. They only get the plain forms: no creatures and no jokes.
  const SKY_PLAIN = /(?:^|[_-])(?:bbc|bwc|(?:black|white|dark|pale|light)(?:[_-](?:skin(?:ned)?|(?:fe)?male|wom[ae]n|m[ae]n|girls?|boys?))|interracial|asian|japanese|chinese|korean|thai|filipina|indian|latina|latino|hispanic|brazilian|ebony|african|arab|arabic|israeli|jewish|jew|muslim|islam|hijab|christian|trans|transgender|futa|raceplay|caucasian|russian|ukrainian|mixed|maga)(?:[_-]|$)/;
  const SKY_BODY = ['Nebula', 'Belt', 'Impact Crater', 'Supernova', 'Meteor Shower', 'Crown', 'Cluster', 'Veil', 'Drift', 'Expanse', 'Arc', 'Eclipse'];
  const SKY_RANK = ['Major', 'Minor', 'Borealis', 'Australis'];
  const SKY_NOTES = ['Sighted {n} times, chiefly after midnight.', 'Observed {n} times. The observer blames the telescope.', 'Seen {n} times. Records do not say by accident.', 'Logged {n} times. Science required every one of them.', 'Returns every few nights. {n} sightings so far.'];
  const tagWords = (t) => t.replace(/_/g, ' ').replace(/(^|[ -])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(?:Bbc|Bwc|Milf|Gilf|Bdsm|Pawg|Maga)\b/g, (m) => m.toUpperCase());
  const skyThemes = (tags) => (tags.some((t) => SKY_PLAIN.test(t)) ? [] : SKY_THEMES.map((th) => [th, tags.filter((t) => th.re.test(t)).length]).filter((x) => x[1] * 3 >= tags.length).sort((a, b) => b[1] - a[1]).map((x) => x[0]));

  // Name number `turn` for these tags, main tag first. The same tags and turn always give the same name.
  function skyName(tags, turn = 0) {
    const h = hashStr([...tags].sort().join('|')), at = (list, salt) => list[(hashStr(salt + h) + turn) % list.length];
    const theme = skyThemes(tags)[0], short = tags.filter((t) => t.length <= 20 && t.split('_').length < 4);
    const fit = theme ? short.filter((t) => theme.re.test(t)) : [], from = fit.length ? fit : short.length ? short : tags;
    const tag = tagWords(from[(turn >> 1) % Math.min(3, from.length)]);
    const forms = theme
      ? [() => at(theme.latin, 'l'), () => 'The ' + tag + ' ' + at(SKY_BODY, 'b'), () => 'The ' + at(theme.how, 'h') + ' ' + at(theme.who, 'w')]
      : [() => 'The ' + tag + ' ' + at(SKY_BODY, 'b'), () => tag + ' ' + at(SKY_RANK, 'r')];
    return forms[(h + turn) % forms.length]();
  }
  function skyNote(tags, n) {
    const h = hashStr('note' + [...tags].sort().join('|')), theme = skyThemes(tags)[0];
    const pool = [...(theme ? theme.note : []), ...SKY_NOTES];
    return pool[theme && h % 3 ? h % theme.note.length : h % pool.length].replace('{n}', n);
  }
  // Two constellations never show the same generated name.
  function freeSkyName(tags, taken, turn = 0) {
    for (let i = turn; i < turn + 24; i++) { const name = skyName(tags, i); if (!taken.has(name)) return [name, i]; }
    return [skyName(tags, turn), turn];
  }

  /* ---------- the one suggestion on show ---------- */
  // Kept until the stars, links, favorites or blocked tags change, so opening the Sky twice does not count again.
  function currentSuggestion() {
    if (!settings.skySuggest) return null;
    const sig = [getPref(STAR_KEY, ''), getPref(LINK_KEY, ''), FAVS.items.length, Object.keys(favTagMap()).length, GM_getValue(SUG_KEY, '')].join('/');
    if (!SKY.sug || SKY.sug.sig !== sig) SKY.sug = { sig, best: skySuggestions()[0] || null, turn: 0, at: performance.now() + 700 };
    return SKY.sug.best;
  }
  // Which of its stars are joined: a chain around the middle, closed for some groups.
  const suggestionLinks = (tags) => tags.slice(1).map((t, i) => [tags[i], t]).concat(tags.length > 3 && hashStr(tags.join()) % 2 ? [[tags[tags.length - 1], tags[0]]] : []);

  // Stars, links, place and name in one go. The other stars stay where they are.
  function acceptSuggestion(tags, spots, name) {
    GM_setValue(STAR_KEY + '_prev', getPref(STAR_KEY, '[]'));
    setPref(STAR_KEY, jstr([...new Set([...starTags(), ...tags])]));
    starSetCache = null;
    const keys = suggestionLinks(tags).map((k) => [...k].sort().join('|'));
    setPref(LINK_KEY, jstr([...new Set([...starLinks(), ...keys])]));
    setPref(CUT_KEY, jstr(starCuts().filter((k) => !keys.includes(k))));
    const now = performance.now();
    tags.forEach((t, i) => {
      saveStarPos(t, ...spots[i]);
      if (SKY.layout) SKY.layout.pos.set(t, spots[i]);
      if (!SKY.seen.has(t)) { SKY.seen.add(t); SKY.grew.set(t, now + i * 160); }
    });
    if (SKY.layout) keys.forEach((k) => SKY.layout.edges.add(k));
    nameConstellation(tags, name);
    document.dispatchEvent(new CustomEvent('rb-stars'));
  }

  /* ---------- the Sky page of the palette ---------- */
  function openSkyView() {
    openSettingsView('sky');
    PAL.index = 0;
    renderPalette(true);
  }
  // The list beside the Sky: constellations, the suggestion, then stars without links.
  function skyRows() {
    const model = SKY.model = skyModel(), sug = currentSuggestion(), rows = [];
    const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
    if (model.clusters.length || sug) rows.push({ kind: 'hdr', title: 'Constellations' });
    [...model.clusters].sort((a, b) => b.members.length - a.members.length || a.label.localeCompare(b.label)).forEach((cl) => rows.push({
      kind: 'const', id: 'const-' + cl.members[0].n, title: cl.label, sub: plural(cl.members.length, 'star'), ico: 'constellation', tint: cl.tint, members: cl.members.map((st) => st.n),
    }));
    if (sug) rows.push({ kind: 'const', id: 'const-new', title: SKY.sug.name || (SKY.sug.name = suggestionName(model)), sub: 'Suggested', ico: 'constellation', dashed: true, members: sug.tags });
    const lone = model.stars.filter((st) => !model.clusters.some((cl) => cl.members.includes(st))).sort((a, b) => b.fav - a.fav);
    if (lone.length) rows.push({ kind: 'hdr', title: 'Single stars' });
    lone.forEach((st) => rows.push({ kind: 'const', id: 'star-' + st.n, title: st.n.replace(/_/g, ' '), sub: plural(st.fav, 'favorite'), ico: 'star', members: [st.n] }));
    if (!rows.length) rows.push({ kind: 'empty', title: 'No stars yet. Star a tag to start your Sky.' });
    return rows;
  }
  function suggestionName(model) {
    const [name, turn] = freeSkyName(SKY.sug.best.tags, new Set(model.clusters.map((cl) => cl.label)), SKY.sug.turn);
    SKY.sug.turn = turn;
    return name;
  }
  // A name changed inside the Sky: only its row is written again, so the Sky keeps running.
  function renameSkyRow(member, title) {
    if (PAL.settingsView !== 'sky') return;
    const i = PAL.rows.findIndex((r) => r.members && r.members.includes(member));
    if (i < 0) return;
    PAL.rows[i].title = title;
    PAL.list.querySelectorAll('.ds-row')[i].querySelector('.ds-row-title').textContent = title;
  }

  // What the palette shows before you open the Sky.
  function renderSkySummary(d) {
    const { stars, clusters, edges } = skyModel(), top = [...stars].sort((a, b) => b.fav - a.fav)[0];
    d.appendChild(el('div', 'ds-detail-title', 'Favorite Constellation'));
    d.appendChild(el('p', null, stars.length ? clusters.length + (clusters.length === 1 ? ' constellation' : ' constellations') + ' from ' + stars.length + (stars.length === 1 ? ' star' : ' stars') + '.' : 'Star a tag and it shows up here.'));
    d.appendChild(skyChart({ stars, clusters, edges }));
    const facts = el('div', 'rb-sky-facts');
    const fact = (label, value) => facts.append(el('span', null, label), el('b', null, value));
    const big = [...clusters].sort((a, b) => b.members.length - a.members.length)[0];
    if (big) fact('Largest', big.label);
    if (top && top.fav) fact('Brightest', top.n.replace(/_/g, ' '));
    const sug = currentSuggestion();
    if (sug) fact('Suggested', SKY.sug.name || (SKY.sug.name = suggestionName({ clusters })));
    d.appendChild(facts);
    const bar = el('div', 'ds-detail-actions'), go = el('button', 'rb-btn', 'Open the Sky');
    go.type = 'button';
    go.addEventListener('click', openSkyView);
    bar.append(go);
    d.appendChild(bar);
  }
  // A still, small copy of the Sky, scaled to hold every star.
  function skyChart({ stars, clusters, edges }) {
    const box = el('div', 'ds-preview stage rb-sky-chart'), cv = box.appendChild(el('canvas')), W = 640, H = 360, c = cv.getContext('2d');
    cv.width = W;
    cv.height = H;
    const antique = antiqueSky();
    const pal = skyPalette(new Date()), g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgbStr(pal.top));
    g.addColorStop(1, rgbStr(pal.bot));
    c.fillStyle = g;
    if (antique) c.drawImage(vellum(), 300, 120, 960, 540, 0, 0, W, H);
    else c.fillRect(0, 0, W, H);
    if (!stars.length) return box;
    const xs = stars.map((s) => s.nx), ys = stars.map((s) => s.ny), x0 = Math.min(...xs), y0 = Math.min(...ys);
    const kx = Math.max(0.3, Math.max(...xs) - x0), ky = Math.max(0.3, Math.max(...ys) - y0);
    const at = (s) => [50 + ((s.nx - x0) / kx) * (W - 100), 45 + ((s.ny - y0) / ky) * (H - 90)];
    if (antique) clusters.forEach((cl) => mapWash(c, mapRegion(cl.members.map(at), hashStr(cl.members[0].n), 20).path, cl.tint, 1));
    c.strokeStyle = antique ? MAP_PEN : 'rgba(200,214,255,.5)';
    c.lineWidth = 2;
    edges.forEach((e) => { c.beginPath(); c.moveTo(...at(e.a)); c.lineTo(...at(e.b)); c.stroke(); });
    stars.forEach((s) => {
      const [x, y] = at(s), R = 3 + 3 * s.bright;
      if (antique) { mapStar(c, x, y, R * 2, MAP_PEN, 1); return; }
      skyGlow(c, x, y, R * 5, hexToRgb(s.tint), 0.5);
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(x, y, R, 0, TAU);
      c.fill();
    });
    return box;
  }
  /* ==========================================================================
   * the Sky as an antique map (1.65.0): Settings > Sky > Sky style.
   * Same stars, links and gestures as the night Sky. Only the drawing is replaced.
   * ======================================================================== */
  const antiqueSky = () => settings.skyStyle === 'antique';
  const MAP_INK = [58, 34, 18], MAP_PEN = '#3a2212', MAP_PAPER = '#efdcae';
  const MAP_SERIF = '"IM Fell English", Georgia, serif', MAP_CAPS = '"IM Fell English SC", Georgia, serif';
  const mapInk = (a) => 'rgba(' + MAP_INK.join(',') + ',' + a + ')';
  // The accent as an old ink: mixed down, so any accent reads on paper.
  const mapAccent = () => rgbStr(hexToRgb(settings.accentColor).map((v, i) => Math.round(v * 0.58 + MAP_INK[i] * 0.42)));

  // Engravings: [outline, detail lines], about 200 units wide.
  const MAP_FIG = {
    crown: ['M-80 40L-96 -40L-50 2L-32 -66L0 -6L32 -66L50 2L96 -40L80 40Q0 62 -80 40Z M-82 44Q0 68 82 44L79 66Q0 90 -79 66Z',
      'M-102 -48a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M-39 -76a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M25 -76a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M90 -48a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M0 18l9 13l-9 13l-9 -13zM-46 14l7 10l-7 10l-7 -10zM46 14l7 10l-7 10l-7 -10z'],
    whale: ['M-118 12C-112 -48 -30 -64 34 -34C70 -16 88 -26 98 -52C82 -58 78 -72 84 -84C98 -82 108 -74 112 -62C122 -74 138 -76 150 -70C148 -54 134 -46 118 -46C118 -20 108 0 92 18C62 54 -30 66 -78 46C-104 38 -118 28 -118 12Z M-20 34C-14 62 8 74 24 72C22 58 14 44 4 34Z',
      'M-116 14C-96 24 -76 22 -58 10M-66 -8a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M-72 -16q10 -8 20 0M-60 -52C-62 -80 -84 -88 -92 -76M-60 -52C-58 -82 -36 -90 -28 -78M-60 -52V-88M-96 30Q-60 46 -28 40M-84 38Q-56 50 -34 48'],
    bow: ['M-34 -104C62 -84 62 84 -34 104C40 64 40 -64 -34 -104Z M84 -9L112 0L84 9L92 0Z', 'M-34 -104L-66 0L-34 104M-84 0H92M-84 0l-14 -11h16l14 11l-14 11h-16zM38 -12H50M38 -6H50M38 6H50M38 12H50'],
    cloud: ['M-96 30C-128 22 -124 -24 -88 -22C-88 -58 -40 -70 -22 -44C-4 -80 54 -72 56 -36C92 -48 122 -10 96 12C108 38 72 54 52 38C34 60 0 58 -14 40C-36 60 -80 56 -96 30Z',
      'M-60 -4q12 -16 26 -4M-52 14q12 10 24 0M2 -22q14 -14 28 -2M20 10q12 10 26 0M62 -14q10 -4 14 6M-70 62l-8 22M-44 66l-9 26M-16 62l-8 22M12 64l-9 26M40 62l-8 22M66 56l-8 22'],
    paw: ['M0 -6C34 -6 62 34 50 58C38 78 18 62 0 62C-18 62 -38 78 -50 58C-62 34 -34 -6 0 -6Z M-66 -22c16 -8 30 12 26 30c-6 16 -26 10 -32 -4c-4 -10 -2 -22 6 -26Z M66 -22c-16 -8 -30 12 -26 30c6 16 26 10 32 -4c4 -10 2 -22 -6 -26Z M-28 -66c18 -2 24 24 16 40c-10 12 -26 2 -28 -14c-2 -12 2 -24 12 -26Z M28 -66c-18 -2 -24 24 -16 40c10 12 26 2 28 -14c2 -12 -2 -24 -12 -26Z',
      'M-72 -26q-6 -12 0 -22M72 -26q6 -12 0 -22M-30 -70q-4 -12 4 -22M30 -70q4 -12 -4 -22M-24 34q24 -26 48 0'],
    crater: ['M-92 0C-88 -46 -30 -58 6 -54C58 -50 96 -30 92 4C88 44 34 56 -8 54C-56 52 -96 36 -92 0Z M-60 4C-54 -22 -20 -32 6 -30C40 -28 64 -14 60 6C54 28 22 34 -6 32C-36 30 -62 22 -60 4Z',
      'M-104 -20l-24 -8M-84 -46l-18 -18M-44 -62l-10 -24M8 -66l2 -26M56 -58l12 -22M96 -30l24 -12M106 12l26 4M80 44l20 16M30 64l8 22M-30 64l-8 22M-78 46l-20 16M-104 18l-24 6M-20 4l10 -9l10 9M4 12l12 -11l12 11'],
    goblet: ['M-58 -78H58C60 -20 34 8 8 14V56C30 60 44 66 46 78H-46C-44 66 -30 60 -8 56V14C-34 8 -60 -20 -58 -78Z', 'M-55 -56Q0 -40 55 -56M-10 24h20M-12 32h24M-10 40h20M-30 -34l6 10l-6 10l-6 -10zM0 -28l6 10l-6 10l-6 -10zM30 -34l6 10l-6 10l-6 -10z'],
    belt: ['M-108 -20C-60 -38 60 -38 108 -20V16C60 -2 -60 -2 -108 16Z M-22 -44H22V8H-22Z', 'M-12 -32H12V-4H-12ZM0 -18H26M-92 -4a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M-72 -8a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M-52 -11a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M34 -26L100 -13M34 -9L100 6'],
    veil: ['M-84 -60C-40 -82 40 -82 84 -60C62 -20 92 20 72 72C52 52 42 82 22 68C6 86 -14 62 -30 78C-46 58 -62 82 -78 66C-60 20 -100 -20 -84 -60Z', 'M-56 -66C-40 -20 -60 20 -48 64M-20 -74C-10 -20 -24 20 -14 66M18 -74C28 -20 10 20 24 62M54 -68C44 -20 62 20 54 58M-84 -60a7 7 0 1 0 -8 -10M84 -60a7 7 0 1 1 8 -10'],
    sun: ['M44 0C44 24 24 44 0 44C-24 44 -44 24 -44 0C-44 -24 -24 -44 0 -44C24 -44 44 -24 44 0Z', 'M50 -6L92 0L50 6ZM48 13L67 28L43 25ZM40 30L65 65L30 40ZM25 43L28 67L13 48ZM6 50L0 92L-6 50ZM-13 48L-28 67L-25 43ZM-30 40L-65 65L-40 30ZM-43 25L-67 28L-48 13ZM-50 6L-92 0L-50 -6ZM-48 -13L-67 -28L-43 -25ZM-40 -30L-65 -65L-30 -40ZM-25 -43L-28 -67L-13 -48ZM-6 -50L-0 -92L6 -50ZM13 -48L28 -67L25 -43ZM30 -40L65 -65L40 -30ZM43 -25L67 -28L48 -13Z M-20 -10q6 -6 12 0M8 -10q6 -6 12 0M0 -8L-5 10H4M-16 20q16 12 32 0'],
  };
  // A word in the name picks the engraving; other names get one by chance, always the same.
  const MAP_WORDS = [['crown', /crown|corona|matrona|domina/], ['whale', /drift|pelican|otter|whale|lactea|fons|diluvium|fountain/], ['bow', /\barc\b|lyra|falcon|vincula|catena/], ['cloud', /nebula|cloud|weather|pluvia|expanse/],
    ['paw', /ursa|bear|cat\b|hound|paw/], ['crater', /crater|impact|terra|porta/], ['goblet', /gula|fauces|silentium|throat|funnel|goblet/], ['belt', /belt|knot|nodus/], ['veil', /veil|vestis|wardrobe|peacock|seamstress/], ['sun', /nova|meteor|eclipse|cluster|lux|sun|luna|moon/]];
  function mapFigure(name) {
    const hit = MAP_WORDS.find(([, re]) => re.test(name.toLowerCase()));
    return hit ? hit[0] : MAP_WORDS[hashStr(name) % MAP_WORDS.length][0];
  }
  const MAP_SHIP = ['M-30 8H28L34 0C32 16 24 24 14 24H-18C-26 22 -30 16 -30 8Z M-18 -30Q2 -22 -4 2H-24Q-12 -12 -18 -30Z M2 -38Q26 -24 18 2H-2Q10 -16 2 -38Z', 'M-14 8V-38M8 8V-46M-14 -38l-12 4l12 4M8 -46l-13 4l13 4M28 2L44 -10M-26 14H24'];
  const MAP_SERPENT = [
    'M-120 20C-120 -30 -98 -58 -74 -54C-54 -62 -34 -52 -26 -38L-46 -34L-30 -28C-44 -20 -60 -24 -70 -30C-84 -24 -90 0 -88 20Z M-40 20C-36 -28 24 -28 30 20H8C4 -2 -16 -2 -20 20Z M56 20C60 -12 104 -12 110 20H92C88 4 78 4 74 20Z M128 20C130 2 142 -10 156 -26C152 -36 158 -46 170 -50C168 -40 174 -34 184 -34C180 -22 170 -18 162 -18C152 -4 148 8 148 20Z',
    'M-66 -44a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M-88 -56l-8 -14l14 8l2 -14l8 16M-112 -20h20M-116 -6h24M-118 8h28M-26 -4l12 8M-6 -16l0 14M14 -8l-10 10M-146 24q12 -9 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0M-130 34q12 -9 24 0t24 0M-20 34q12 -9 24 0t24 0t24 0M100 34q12 -9 24 0t24 0',
  ];


  // An eight-pointed engraved star: one half of every ray is inked.
  function mapStar(ctx, x, y, R, color, a) {
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha *= a; ctx.lineWidth = .8; ctx.strokeStyle = ctx.fillStyle = color;
    for (const long of [0, 1]) for (let i = 0; i < 4; i++) {
      const an = i * TAU / 4 + (long ? 0 : TAU / 8), q = long ? R : R * .62, b = R * .27;
      const P = (r, t) => [Math.cos(t) * r, Math.sin(t) * r];
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(...P(b, an - TAU / 8)); ctx.lineTo(...P(q, an)); ctx.closePath(); ctx.fillStyle = MAP_PAPER; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(...P(b, an + TAU / 8)); ctx.lineTo(...P(q, an)); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // The vellum: grain, stains and folds, painted once.
  let mapPaper = null;
  function vellum() {
    if (mapPaper) return mapPaper;
    const W = 1840, H = 1220, paper = document.createElement('canvas');
    paper.width = W;
    paper.height = H;
    const p = paper.getContext('2d'), r = seededRandom(7);
    p.fillStyle = '#dcc48f'; p.fillRect(0, 0, W, H);
    const blot = (x, y, R, c, a) => { const g = p.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); p.fillStyle = g; p.fillRect(x - R, y - R, R * 2, R * 2); };
    for (let i = 0; i < 90; i++) blot(r() * W, r() * H, 60 + r() * 260, i % 2 ? '246,229,185' : '160,112,55', 0.05 + r() * 0.13);
    for (let i = 0; i < 9000; i++) { p.fillStyle = `rgba(${i % 3 ? '92,58,24' : '255,243,210'},${r() * 0.16})`; p.fillRect(r() * W, r() * H, 1 + r() * 2, 1); }
    for (let i = 0; i < 26; i++) blot(r() * W, r() * H, 3 + r() * 9, '104,60,20', 0.35);
    [[1010, 520], [180, 960]].forEach(([x, y]) => { p.strokeStyle = 'rgba(120,72,28,.16)'; for (let i = 0; i < 5; i++) { p.lineWidth = 1 + r() * 4; p.beginPath(); p.arc(x + r() * 4, y + r() * 4, 62 + r() * 5, r() * 6, r() * 6 + 4); p.stroke(); } });
    const fold = (x, y, w, h) => { const g = w < h ? p.createLinearGradient(x, 0, x + w, 0) : p.createLinearGradient(0, y, 0, y + h); [[0, '90,54,20', 0], [.48, '90,54,20', .2], [.52, '255,244,214', .35], [1, '255,244,214', 0]].forEach(([o, c, a]) => g.addColorStop(o, `rgba(${c},${a})`)); p.fillStyle = g; p.fillRect(x, y, w, h); };
    [W / 3, W * 2 / 3].forEach((x) => fold(x - 14, 0, 28, H)); fold(0, H * .55, W, 28);
    return (mapPaper = paper);
  }

  const mapPaths = new Map();
  const mapPath = (d) => { if (!mapPaths.has(d)) mapPaths.set(d, new Path2D(d)); return mapPaths.get(d); };
  function engrave(ctx, [shape, detail], x, y, s, a, tint) {
    const body = mapPath(shape);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineCap = ctx.lineJoin = 'round';
    if (tint) { ctx.fillStyle = tint; ctx.globalAlpha = a * 0.3; ctx.fill(body); }
    ctx.globalAlpha = a;
    ctx.save();
    ctx.clip(body);
    ctx.strokeStyle = mapInk(0.42);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let i = -40; i < 260; i += 5) { ctx.moveTo(i, -110); ctx.lineTo(i - 110, 110); }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = MAP_PEN;
    ctx.lineWidth = 1.5;
    ctx.stroke(body);
    ctx.lineWidth = 1;
    ctx.stroke(mapPath(detail));
    ctx.restore();
  }
  // The uneven tinted outline around a constellation. `pts` are its stars.
  function mapRegion(pts, seed, pad) {
    const r = seededRandom(seed), n = 22, out = [];
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    for (let i = 0; i < n; i++) {
      const dx = Math.cos((i / n) * TAU), dy = Math.sin((i / n) * TAU);
      const d = Math.max(...pts.map(([x, y]) => (x - cx) * dx + (y - cy) * dy)) + pad * (1 + r() * 0.35);
      out.push([cx + dx * d, cy + dy * d]);
    }
    const path = new Path2D(), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    path.moveTo(...mid(out[n - 1], out[0]));
    out.forEach((q, i) => path.quadraticCurveTo(...q, ...mid(q, out[(i + 1) % n])));
    return { path, cx, cy, bottom: Math.max(...out.map((q) => q[1])) };
  }
  function mapWash(ctx, path, tint, a) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = ctx.strokeStyle = tint;
    ctx.globalAlpha = 0.34 * a;
    ctx.fill(path);
    ctx.clip(path);
    [[16, 0.16], [7, 0.24], [2.5, 0.4]].forEach(([lw, al]) => { ctx.lineWidth = lw; ctx.globalAlpha = al * a; ctx.stroke(path); });
    ctx.restore();
  }
  const mapLine = (ctx, ...p) => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.stroke(); };
  const mapRing = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); };
  function mapText(ctx, text, x, y, font, color, gap) {
    ctx.font = font;
    if ('letterSpacing' in ctx) ctx.letterSpacing = (gap || 0) + 'px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(226,204,154,.75)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }
  function loadMapFont() {
    if (document.getElementById('rb-mapfont') || !document.head) return;
    const link = document.createElement('link');
    link.id = 'rb-mapfont';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap';
    // Canvas text does not ask for a font by itself.
    link.onload = () => ['16px ' + MAP_SERIF, 'italic 16px ' + MAP_SERIF, '16px ' + MAP_CAPS].forEach((f) => { document.fonts.load(f).catch(() => {}); });
    document.head.appendChild(link);
  }

  // Draws one frame of the map: paper, regions, links, stars, names, frame and light. Coordinates are canvas pixels at zoom 1.
  function mapPainter(ctx, { stars, edges, clusters, ghosts, ghostLinks }) {
    loadMapFont();
    const red = mapAccent(), size = (s) => 6.5 + 6.5 * (s.bright || 0);
    const widths = new Map(), flame = [0.5, 0.45];
    let place = null; // where the decorations go, chosen once per size so that they miss the stars
    const lone = stars.filter((s) => !clusters.some((cl) => cl.members.includes(s)));

    const textWidth = (text, font) => {
      const key = font + text;
      if (!widths.has(key) || !document.fonts.check(font)) { ctx.font = font; widths.set(key, ctx.measureText(text).width); }
      return widths.get(key);
    };
    const settle = (w, h) => {
      const all = [...stars, ...ghosts].map((s) => [s.nx * w, s.ny * h]);
      const gap = (x, y) => Math.min(1e4, ...all.map((p) => Math.hypot(p[0] - x, p[1] - y)));
      const near = (x0, y0, need) => {
        let best = null, bd = Infinity;
        for (let gx = -0.85; gx <= 1.85; gx += 0.1) {
          for (let gy = -0.85; gy <= 1.85; gy += 0.1) {
            const x = gx * w, y = gy * h, d = Math.hypot(x - x0, y - y0);
            if (d < bd && gap(x, y) > need && !taken.some((t) => Math.hypot(t[0] - x, t[1] - y) < t[2] + need)) { bd = d; best = [x, y, need]; }
          }
        }
        if (best) taken.push(best);
        return best;
      };
      const taken = [];
      const clear = !all.some(([x, y]) => Math.abs(x - w / 2) < 240 && y > 0 && y < 130);
      const banner = [w / 2, clear ? 66 : Math.min(...all.map((p) => p[1])) - 90];
      taken.push([...banner, 150]);
      place = { w, h, banner, rose: near(w * 0.5, h * 0.72, 95), serpent: near(w * 1.3, h * 1.15, 190), blank: near(-w * 0.3, h, 130) };
    };

    const chartLines = (w, h) => {
      const x = w / 2, y = h / 2, far = Math.hypot(w, h) * 1.6;
      ctx.strokeStyle = mapInk(0.2);
      ctx.lineWidth = 0.8;
      for (let r = 110; r < far; r += 110) mapRing(ctx, x, y, r);
      for (let i = 0; i < 24; i++) { const c = Math.cos((i * TAU) / 24), s = Math.sin((i * TAU) / 24); mapLine(ctx, x + c * 110, y + s * 110, x + c * far, y + s * far); }
      // The ecliptic: a graduated band across the sheet.
      const er = h * 2.4, ey = y - er + h * 0.1;
      ctx.save();
      ctx.strokeStyle = red;
      ctx.globalAlpha = 0.3;
      mapRing(ctx, x + w * 0.15, ey, er - 5);
      mapRing(ctx, x + w * 0.15, ey, er + 5);
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 10;
      ctx.setLineDash([14, 14]);
      mapRing(ctx, x + w * 0.15, ey, er);
      ctx.restore();
    };
    const rose = (x, y, R) => {
      ctx.strokeStyle = mapInk(0.65);
      ctx.lineWidth = 1;
      [0.66, 0.72, 0.3].forEach((k) => mapRing(ctx, x, y, R * k));
      for (let i = 0; i < 32; i++) { const c = Math.cos((i * TAU) / 32) * R, s = Math.sin((i * TAU) / 32) * R; mapLine(ctx, x + c * 0.66, y + s * 0.66, x + c * 0.72, y + s * 0.72); }
      mapStar(ctx, x, y, R, '#33566a', 1);
      ctx.save();
      ctx.translate(x, y - R - 12);
      ctx.fillStyle = red;
      ctx.fill(mapPath('M0 -16C8 -8 6 -2 2 4C8 -4 16 -4 14 4C12 8 8 6 8 3C6 8 3 8 2 8V12H-2V8C-3 8 -6 8 -8 3C-8 6 -12 8 -14 4C-16 -4 -8 -4 -2 4C-6 -2 -8 -8 0 -16Z'));
      ctx.restore();
    };
    const banner = (x, y, s) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = MAP_PEN;
      ctx.lineWidth = 1.4;
      const part = (d, fill) => { ctx.fillStyle = fill; ctx.fill(mapPath(d)); ctx.stroke(mapPath(d)); };
      [-1, 1].forEach((m) => {
        part('M' + m * 170 + ' -8L' + m * 232 + ' -14L' + m * 216 + ' 10L' + m * 232 + ' 36L' + m * 170 + ' 38Z', '#c9a96c');
        part('M' + m * 170 + ' 38L' + m * 190 + ' 24V37Z', '#6b431f');
      });
      part('M-190 -26Q0 -46 190 -26V24Q0 4 -190 24Z', '#eedaa8');
      ctx.lineWidth = 0.7;
      ctx.stroke(mapPath('M-184 -20Q0 -40 184 -20M-184 18Q0 -2 184 18'));
      ctx.fillStyle = MAP_PEN;
      ctx.textAlign = 'center';
      ctx.font = '25px ' + MAP_CAPS;
      ctx.fillText('Cœlum Realboorum', 0, -3);
      mapText(ctx, 'A new and most exact chart of the favorites, ' + new Date().getFullYear(), 0, 40, 'italic 15px ' + MAP_SERIF, MAP_PEN);
      ctx.restore();
    };
    // The graduated frame stays at the edge of the view, and its scale slides with the map.
    const frame = (w, h, view) => {
      const B = 14, u = 50 * view.s, x0 = view.ox % (u * 2), y0 = view.oy % (u * 2);
      ctx.fillStyle = '#e3cd98';
      ctx.fillRect(0, 0, w, B); ctx.fillRect(0, h - B, w, B); ctx.fillRect(0, 0, B, h); ctx.fillRect(w - B, 0, B, h);
      ctx.fillStyle = MAP_PEN;
      for (let x = x0 - u * 2; x < w; x += u * 2) { ctx.fillRect(x, 4, u, 6); ctx.fillRect(x, h - 10, u, 6); }
      for (let y = y0 - u * 2; y < h; y += u * 2) { ctx.fillRect(4, y, 6, u); ctx.fillRect(w - 10, y, 6, u); }
      ctx.strokeStyle = MAP_PEN;
      ctx.lineWidth = 1;
      [4, 10].forEach((o) => ctx.strokeRect(o, o, w - 2 * o, h - 2 * o));
      ctx.lineWidth = 2;
      ctx.strokeRect(B, B, w - 2 * B, h - 2 * B);
      [[0, 0], [w - B, 0], [0, h - B], [w - B, h - B]].forEach(([x, y]) => {
        ctx.fillStyle = '#e3cd98';
        ctx.fillRect(x, y, B, B);
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 1, y + 1, B - 2, B - 2);
        mapStar(ctx, x + B / 2, y + B / 2, 6, red, 1);
      });
    };
    // Daylight, or a candle that follows the pointer once it is dark outside.
    const lighting = (w, h, t, dark, mouse, dt, calm) => {
      const R = Math.max(w, h), to = mouse.x > -1e3 ? [mouse.x / w, mouse.y / h] : [0.5, 0.45];
      flame.forEach((v, i) => { flame[i] = calm ? 0.45 : v + (to[i] - v) * Math.min(1, dt * 0.005); });
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      let g = ctx.createRadialGradient(w / 2, h / 2, R * 0.3, w / 2, h / 2, R * 0.75);
      g.addColorStop(0, 'rgba(120,70,25,0)');
      g.addColorStop(1, 'rgba(96,52,16,.55)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      if (dark > 0.01) {
        const f = calm ? 1 : 1 + 0.025 * Math.sin(t / 130) + 0.02 * Math.sin(t / 47);
        g = ctx.createRadialGradient(flame[0] * w, flame[1] * h, 0, flame[0] * w, flame[1] * h, R * 0.72 * f);
        [[0, '#ffdf9e'], [0.35, '#d99a55'], [0.7, '#96643b'], [1, '#5f3d28']].forEach(([o, c]) => g.addColorStop(o, c));
        ctx.globalAlpha = dark;
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    };

    return ({ t, dt, w, h, view, dark, calm, mouse, hovered, hoveredGhost, pointed, dropTarget, dragged, sat, ghostK, hidden }) => {
      if (!place || place.w !== w || place.h !== h) settle(w, h);
      const at = (s) => [(s.rx ?? s.nx) * w, (s.ry ?? s.ny) * h];
      const lit = (names) => !!pointed && pointed.includes(names);
      ctx.save();
      ctx.translate(view.ox, view.oy);
      ctx.scale(view.s, view.s);
      ctx.drawImage(vellum(), -w, -h, 3 * w, 3 * h);
      chartLines(w, h);
      const deco = Math.min(1, w / 520);
      banner(...place.banner, deco);
      if (place.rose) rose(place.rose[0], place.rose[1], 46);
      if (place.serpent) { engrave(ctx, MAP_SERPENT, place.serpent[0], place.serpent[1], 1, 0.85, '#5e8f86'); mapText(ctx, 'Hic sunt gooneres', place.serpent[0], place.serpent[1] + 64, 'italic 22px ' + MAP_SERIF, MAP_PEN, 1); }
      if (place.blank) mapText(ctx, 'Terra nondum stellata', place.blank[0], place.blank[1], 'italic 22px ' + MAP_SERIF, mapInk(0.7), 1);

      // Regions first, then links, so that neighbours overlap like washes.
      const boxes = [], names = [];
      const free = (b) => !boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
      const fs = (px) => px / Math.pow(view.s, 0.55); // names grow slower than the map
      stars.forEach((s) => { const [x, y] = [s.nx * w, s.ny * h], R = size(s) + 2; boxes.push([x - R, y - R, x + R, y + R]); });
      const born = (s) => clamp01((t - (SKY.grew.get(s.n) || 0)) / 800);
      const groups = clusters.map((cl) => ({ name: cl.label, tint: cl.tint, seed: hashStr(cl.members[0].n), pts: cl.members.map(at), k: Math.min(...cl.members.map(born)), on: cl.hk > 0.5 || lit(cl.members[0].n) }));
      groups.forEach((g) => {
        const r = mapRegion(g.pts, g.seed, 30), rad = Math.max(...g.pts.map((p) => Math.hypot(p[0] - r.cx, p[1] - r.cy)));
        mapWash(ctx, r.path, g.tint, g.k * (g.on ? 1.35 : 1));
        engrave(ctx, MAP_FIG[mapFigure(g.name)], r.cx, r.cy, clampTo((rad + 12) / 100, 0.42, 1.8), 0.48 * g.k);
        names.push([g.name, r.cx, r.bottom + fs(15), fs(19), g.on ? red : MAP_PEN, g.k]);
      });
      if (ghosts.length && ghostK > 0) {
        const pts = ghosts.map(at), r = mapRegion(pts, 7, 24), name = SKY.sug ? SKY.sug.name : '';
        engrave(ctx, MAP_FIG[mapFigure(name)], r.cx, r.cy, 0.95, 0.22 * ghostK);
        ctx.save();
        ctx.globalAlpha = ghostK;
        ctx.strokeStyle = lit(ghosts[0].n) || hoveredGhost ? red : mapInk(0.85);
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 6]);
        ghostLinks.forEach(([a, b]) => mapLine(ctx, ...at(a), ...at(b)));
        ctx.restore();
        ghosts.forEach((g) => { const [x, y] = at(g); mapStar(ctx, x, y, g === hoveredGhost ? 11 : 9, g === hoveredGhost ? red : MAP_PEN, 0.6 * ghostK); boxes.push([x - 7, y - 7, x + 7, y + 7]); });
        names.push([name + '?', r.cx, r.bottom + fs(17), fs(19), lit(ghosts[0].n) ? red : MAP_PEN, ghostK]);
      }
      edges.forEach((e) => {
        const k = easeOutCubic(clamp01((t - (SKY.edgeGrew.get(e.key) || 0)) / 900)), on = !!hovered && (hovered === e.a || hovered === e.b);
        if (k <= 0) return;
        const [ax, ay] = at(e.a), [bx, by] = at(e.b);
        ctx.strokeStyle = on ? red : MAP_PEN;
        ctx.lineWidth = on ? 2.6 : 1.6;
        mapLine(ctx, ax, ay, ax + (bx - ax) * k, ay + (by - ay) * k);
      });
      if (dragged && dropTarget) {
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = red;
        mapLine(ctx, ...at(dragged), ...at(dropTarget));
        ctx.restore();
        mapRing(ctx, ...at(dropTarget), size(dropTarget) + 9);
      }
      stars.forEach((s) => {
        if (s === hidden) return;
        const [x, y] = at(s), on = s === hovered || s === dragged || (lit(s.n) && pointed.length === 1), R = size(s) * easeOutBack(born(s)) * (on ? 1.25 : 1);
        if (R <= 0) return;
        mapStar(ctx, x, y, R, on ? red : MAP_PEN, 1);
        ctx.strokeStyle = red;
        ctx.lineWidth = 1;
        if (on) mapRing(ctx, x, y, R + 6);
        const pulse = SKY.pulse && t - SKY.pulse.get(s.n);
        if (pulse < 900) { ctx.globalAlpha = 1 - pulse / 900; mapRing(ctx, x, y, R + easeOutCubic(pulse / 900) * 34); ctx.globalAlpha = 1; }
      });

      // Names: constellations always, stars where there is room. Zooming in makes room for more.
      names.forEach(([text, x, y, px, color, a]) => {
        const font = px.toFixed(1) + 'px ' + MAP_CAPS, half = textWidth(text, font) / 2 + 4;
        boxes.push([x - half, y - px, x + half, y + 4]);
        ctx.globalAlpha = a;
        mapText(ctx, text, x, y, font, color, 0.5);
        ctx.globalAlpha = 1;
      });
      const px = fs(14.5), font = 'italic ' + px.toFixed(1) + 'px ' + MAP_SERIF;
      [...ghosts.map((s) => [s, ghostK]), ...stars.map((s) => [s, born(s)])].sort((a, b) => (b[0].bright || 2) - (a[0].bright || 2)).forEach(([s, a]) => {
        if (s === hidden || a <= 0) return;
        const text = s.n.replace(/_/g, ' '), half = textWidth(text, font) / 2 + 2, R = size(s), x = s.nx * w, y = s.ny * h;
        const spot = [[x, y + R + px], [x, y - R - 5], [x + R + half + 3, y + px * 0.3], [x - R - half - 3, y + px * 0.3]].find(([cx, cy]) => free([cx - half, cy - px * 0.8, cx + half, cy + 3]));
        if (!spot) return;
        boxes.push([spot[0] - half, spot[1] - px * 0.8, spot[0] + half, spot[1] + 3]);
        const [rx, ry] = at(s);
        ctx.globalAlpha = a;
        mapText(ctx, text, spot[0] + rx - x, spot[1] + ry - y, font, s === hovered ? red : mapInk(0.95));
        ctx.globalAlpha = 1;
      });

      // The satellite sails here: a ship, with its course dotted behind it.
      if (sat) {
        ctx.fillStyle = mapInk(0.5);
        for (let i = 1; i < 16; i++) { ctx.beginPath(); ctx.arc(sat.mx - Math.sign(sat.vx) * (30 + i * 13), sat.my + 20, 1.5, 0, TAU); ctx.fill(); }
        ctx.save();
        ctx.translate(sat.mx, sat.my);
        ctx.scale(Math.sign(sat.vx), 1);
        ctx.rotate(calm ? 0 : Math.sin(t / 900) * 0.05);
        const lamp = sat.mt && MORSE_TL.some(([a, b]) => (t - sat.mt) / 50 >= a && (t - sat.mt) / 50 < b);
        engrave(ctx, MAP_SHIP, 0, 0, 0.9, 1, lamp ? '#ffd23f' : '#c2674a');
        if (lamp) skyGlow(ctx, 0, -20, 34, [255, 214, 90], 0.9);
        ctx.restore();
      }
      ctx.restore();
      frame(w, h, view);
      lighting(w, h, t, dark, mouse, dt, calm);
    };
  }
  // Groups of starred tags joined by links (two or more stars).
  function constellations() {
    const names = starTags();
    const p = new Map(names.map((n) => [n, n]));
    const find = (n) => { while (p.get(n) !== n) n = p.get(n); return n; };
    starLinks().forEach((k) => {
      const [a, b] = k.split('|');
      if (p.has(a) && p.has(b)) p.set(find(a), find(b));
    });
    const groups = new Map();
    names.forEach((n) => { const r = find(n); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(n); });
    return [...groups.values()].filter((g) => g.length > 1);
  }
  function constellationCount() { return constellations().length; }

  // Tags that describe the file, not the taste.
  const TASTE_SKIP = new Set(['webm', 'mp4', 'animated', 'video', 'sound', 'tagme', 'highres', 'absurdres']);

  // One tag in plain numbers, with a line of attitude.
  function tagInsight(tag) {
    const key = canonTag(tag);
    const total = FAVS.items.length;
    const have = FAVS.items.filter((r) => favTagList(r).includes(key));
    const n = have.length;
    const pct = total ? Math.round((n / total) * 100) : 0;
    const co = new Map();
    have.forEach((r) => favTagList(r).forEach((t) => { if (t !== key && !TASTE_SKIP.has(t)) co.set(t, (co.get(t) || 0) + 1); }));
    const best = [...co].sort((a, b) => b[1] - a[1])[0];
    const pick = (arr) => arr[hashStr(key) % arr.length];
    let line;
    if (!n) line = pick(['Starred, never favorited. All talk.', 'A star with no favorites yet. Aspirational.']);
    else if (n === 1) line = pick(['One favorite. A fling, not a relationship.', 'Just the one. Playing it cool.']);
    else if (pct >= 25) line = pick([pct + "% of everything you've saved. This isn't a preference, it's a personality.", pct + '% of your collection. The data would like a word.']);
    else if (pct >= 10) line = pick([n + ' favorites, ' + pct + '%. Consistent. We noticed.', pct + '% of your collection. A pattern, officially.']);
    else line = pick([n + ' favorites, ' + pct + "% of the pile. Niche, but you're loyal.", n + ' favorites. A quiet little obsession.']);
    if (best && n >= 3 && best[1] / n >= 0.6) line += ' Usually seen with ' + best[0].replace(/_/g, ' ') + '.';
    return { n, total, pct, line };
  }

  // Insights you dismissed stay dismissed. Keys name the thing, such as add:tag or link:a|b.
  const INS_OFF_KEY = 'rb_insight_off';
  function insOff() {
    try { const m = jparse(GM_getValue(INS_OFF_KEY, '{}')); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; } catch (e) { return {}; }
  }
  function insDismiss(key) { const m = insOff(); m[key] = 1; GM_setValue(INS_OFF_KEY, jstr(m)); cloudTouch(); }
  function insRestore(key) { const m = insOff(); delete m[key]; GM_setValue(INS_OFF_KEY, jstr(m)); cloudTouch(); }
  function insReset() { cloudWipe([INS_OFF_KEY]); GM_deleteValue(INS_OFF_KEY); }

  // The favorite's own date, kept from the day you favorite it. Older favorites have no date, so dates start filling in from now.
  const FAVAT_KEY = 'rb_fav_at';
  function favAtMap() {
    try { const m = jparse(GM_getValue(FAVAT_KEY, '{}')); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; } catch (e) { return {}; }
  }
  function setFavAt(id, t) {
    const m = favAtMap();
    if (t) m[id] = t; else delete m[id];
    const ks = Object.keys(m);
    if (ks.length > 6000) ks.slice(0, ks.length - 6000).forEach((k) => delete m[k]);
    GM_setValue(FAVAT_KEY, jstr(m));
  }

  // When you favorite, from the log: streaks, one-hour bursts, night owl and weekend share.
  function favStats() {
    const log = favLog().sort((a, b) => a - b);
    const out = { n: log.length, streak: 0, burst: null, night: 0, weekend: 0 };
    if (log.length < 10) return out;
    const days = [...new Set(log.map((t) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 86400000)))].sort((a, b) => a - b);
    let run = 1;
    out.streak = 1;
    for (let i = 1; i < days.length; i++) { run = days[i] === days[i - 1] + 1 ? run + 1 : 1; if (run > out.streak) out.streak = run; }
    let lo = 0;
    log.forEach((t, hi) => {
      while (t - log[lo] > 3600000) lo++;
      if (hi - lo + 1 >= 8 && (!out.burst || hi - lo + 1 > out.burst.n)) out.burst = { n: hi - lo + 1, t: log[lo] };
    });
    out.night = log.filter((t) => new Date(t).getHours() < 5).length / log.length;
    out.weekend = log.filter((t) => [0, 6].includes(new Date(t).getDay())).length / log.length;
    return out;
  }
  // One-liners drawn from your habits instead of your tags.
  function patternLines() {
    const st = favStats(), L = [];
    if (st.n >= 15 && st.night >= 0.35) L.push('Most of your favoriting happens after midnight. Sleep is optional, apparently.');
    if (st.burst) L.push('One hour, ' + st.burst.n + ' favorites. Pace yourself.');
    if (st.streak >= 5) L.push(st.streak + ' days in a row. Dedication.');
    if (st.n >= 20 && st.weekend >= 0.5) L.push('A weekend hobby, mostly. Weekdays are for pretending.');
    return L;
  }

  // Everything the Taste pane can say, ranked. kind: verdict | insight | fact (pool only) | suggest (on request).
  function buildInsights(items) {
    const off = insOff();
    const N = items.length;
    const lists = items.map((r) => new Set(favTagList(r).filter((t) => !TASTE_SKIP.has(t))));
    const counts = new Map();
    lists.forEach((s) => s.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));
    const stars = new Set(starTags());
    const nice = (t) => t.replace(/_/g, ' ');
    const pct = (n, of) => (of ? Math.round((n / of) * 100) : 0);
    const say = (key, arr) => arr[hashStr(key) % arr.length];
    const share = (arr, t) => arr.filter((s) => s.has(t)).length / (arr.length || 1);
    const search = (t) => ({ label: 'Search', run: () => openTag(t) });
    const addStar = (t) => (stars.has(t) ? null : { label: 'Add to Sky', run: () => toggleStarTag(t) });
    const out = [];
    const put = (pr, kind, key, text, action) => { if (!off[key]) out.push({ pr, kind, key, text, action: action || null }); };
    const floor = Math.max(3, Math.ceil(N * 0.06));

    // Monthly verdict: this month's favorites against the rest (or the newest few when the dates are still thin).
    const now = new Date();
    const mkey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const at = favAtMap(), startM = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    let cur = items.map((r, i) => i).filter((i) => at[items[i].id] >= startM), label = 'This month';
    if (cur.length < 8) { const R = Math.min(30, Math.floor(N / 3)); cur = R >= 8 ? items.slice(0, R).map((r, i) => i) : []; label = 'Lately'; }
    if (cur.length >= 8 && N - cur.length >= 8) {
      const inCur = new Set(cur), cl = cur.map((i) => lists[i]), bl = lists.filter((s, i) => !inCur.has(i));
      const vC = cur.filter((i) => items[i].video).length / cl.length;
      const vB = items.filter((r, i) => !inCur.has(i) && r.video).length / bl.length;
      const conc = (arr) => {
        const c = new Map();
        let tot = 0;
        arr.forEach((s) => s.forEach((t) => { c.set(t, (c.get(t) || 0) + 1); tot++; }));
        return tot ? [...c.values()].sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0) / tot : 0;
      };
      const parts = [];
      if (vC - vB >= 0.1) parts.push('more video'); else if (vB - vC >= 0.1) parts.push('less video');
      const cC = conc(cl), cB = conc(bl);
      if (cC - cB >= 0.06) parts.push('more focused'); else if (cB - cC >= 0.06) parts.push('more varied');
      const fresh = [...new Set(cl.flatMap((s) => [...s]))]
        .map((t) => ({ t, a: share(cl, t), b: share(bl, t), n: cl.filter((s) => s.has(t)).length }))
        .filter((x) => x.n >= 3 && x.a - x.b >= 0.2 && x.b < x.a * 0.5).sort((x, y) => (y.a - y.b) - (x.a - x.b))[0];
      if (fresh) parts.push('one new obsession: ' + nice(fresh.t));
      put(0, 'verdict', 'verdict:' + mkey + (label === 'Lately' ? '-l' : ''), label + ': ' + (parts.length ? parts.join(', ') : 'steady, nothing new') + '.', fresh ? addStar(fresh.t) : null);
    }

    // Tags worth a star.
    [...counts].filter(([t, n]) => !stars.has(t) && n >= floor).sort((a, b) => b[1] - a[1]).slice(0, 2).forEach(([t, n]) => {
      put(3, 'insight', 'add:' + t, 'You have ' + n + ' favorites tagged ' + nice(t) + ' (' + pct(n, N) + '%). ' + say(t, ['Add it to the Sky?', 'The data has questions.', 'Might as well make it official.']), addStar(t));
    });

    // Starred tags that keep turning up together.
    const links = new Set(starLinks()), cuts = new Set(starCuts()), co = new Map();
    lists.forEach((set) => {
      const have = [...set].filter((t) => stars.has(t)).sort();
      for (let a = 0; a < have.length; a++) for (let b = a + 1; b < have.length; b++) { const k = have[a] + '|' + have[b]; co.set(k, (co.get(k) || 0) + 1); }
    });
    const pair = [...co].filter(([k, n]) => !links.has(k) && !cuts.has(k) && n >= 2).sort((a, b) => b[1] - a[1])[0];
    if (pair) {
      const [a, b] = pair[0].split('|');
      put(3, 'insight', 'link:' + pair[0], nice(a) + ' and ' + nice(b) + ' showed up together in ' + pair[1] + ' favorites. Link them in the Sky?',
        { label: 'Link', run: () => { toggleStarLink(a, b); document.dispatchEvent(new CustomEvent('rb-stars')); } });
    }
    if (N >= 20) {
      const lone = [...stars].find((t) => (counts.get(t) || 0) <= 1 && !TASTE_SKIP.has(t));
      if (lone) put(3, 'insight', 'lone:' + lone, nice(lone) + ' is in your Sky, but ' + (counts.get(lone) ? 'only one favorite carries it' : 'no favorite carries it') + '. Commitment issues?');
    }

    // Then vs now: your oldest quarter of favorites against your newest.
    const Q = Math.floor(N / 4);
    if (Q >= 6) {
      const nw = lists.slice(0, Q), od = lists.slice(N - Q), nwI = items.slice(0, Q), odI = items.slice(N - Q);
      const rows = [...counts.keys()].map((t) => ({ t, a: share(nw, t), b: share(od, t) }));
      const up = rows.filter((x) => x.a * Q >= 3 && x.a - x.b >= 0.15).sort((x, y) => (y.a - y.b) - (x.a - x.b))[0];
      const down = rows.filter((x) => x.b * Q >= 3 && x.b - x.a >= 0.15).sort((x, y) => (y.b - y.a) - (x.b - x.a))[0];
      if (up && down) put(1, 'insight', 'drift:' + up.t + '|' + down.t, 'You used to pick ' + nice(down.t) + ' (' + pct(down.b, 1) + '% of your oldest). Now it is ' + nice(up.t) + ' (' + pct(up.a, 1) + '% of your newest).', addStar(up.t));
      else if (up) put(1, 'insight', 'drift:' + up.t, 'Lately: ' + nice(up.t) + ' is in ' + pct(up.a, 1) + '% of your newest favorites, up from ' + pct(up.b, 1) + '% of your oldest.', addStar(up.t));
      else if (down) put(1, 'insight', 'drift:-' + down.t, nice(down.t) + ' faded: ' + pct(down.b, 1) + '% of your oldest favorites, ' + pct(down.a, 1) + '% of your newest.');
      const vs = (arr) => arr.filter((r) => r.video).length / (arr.length || 1);
      if (Math.abs(vs(nwI) - vs(odI)) >= 0.15) put(2, 'insight', 'fmt:video', 'Videos went from ' + pct(vs(odI), 1) + '% to ' + pct(vs(nwI), 1) + '% of your picks.');
      const names = { s: 'Safe', q: 'Questionable', e: 'Explicit' };
      const rs = (arr, k) => arr.filter((r) => r.rating === k).length / (arr.length || 1);
      const rr = Object.keys(names).map((k) => ({ k, d: rs(nwI, k) - rs(odI, k), a: rs(nwI, k), b: rs(odI, k) })).sort((x, y) => Math.abs(y.d) - Math.abs(x.d))[0];
      if (rr && Math.abs(rr.d) >= 0.15) put(2, 'insight', 'fmt:rating', names[rr.k] + ' posts went from ' + pct(rr.b, 1) + '% to ' + pct(rr.a, 1) + '% of your picks.');
    }

    // Search vs save.
    const hist = getSearchHistory(), sc = new Map();
    hist.forEach((q) => new Set(queryTokens(q).map((x) => canonTag(x.replace(/^[-~]/, '')))).forEach((t) => { if (t) sc.set(t, (sc.get(t) || 0) + 1); }));
    if (hist.length >= 8) {
      const browse = [...sc].filter(([t, n]) => n >= 3 && (counts.get(t) || 0) <= 1 && !TASTE_SKIP.has(t) && !t.includes(':')).sort((a, b) => b[1] - a[1])[0];
      if (browse) put(2, 'insight', 'ss:browse:' + browse[0], nice(browse[0]) + ' is in ' + browse[1] + ' of your recent searches, but ' + (counts.get(browse[0]) ? 'only one favorite carries it' : 'you never saved one') + '. Window shopping?', search(browse[0]));
      const found = [...counts].filter(([t, n]) => n >= Math.max(5, N * 0.08) && !sc.has(t)).sort((a, b) => b[1] - a[1])[0];
      if (found) put(3, 'insight', 'ss:found:' + found[0], 'You never search ' + nice(found[0]) + ', yet it is in ' + pct(found[1], N) + '% of your favorites. It finds you.', addStar(found[0]));
    }

    // Constellations.
    const cons = constellations();
    if (cons.length && N >= 10) {
      const cover = (g, arr) => arr.filter((s) => g.some((t) => s.has(t))).length / (arr.length || 1);
      const big = cons.slice().sort((a, b) => b.length - a.length)[0];
      put(3, 'insight', 'con:biggest:' + big.slice().sort()[0], 'Your biggest constellation has ' + big.length + ' stars (' + big.slice(0, 3).map(nice).join(', ') + (big.length > 3 ? ' +' + (big.length - 3) : '') + '). It touches ' + pct(cover(big, lists), 1) + '% of your favorites.');
      if (Q >= 6) {
        const g = cons.map((c) => ({ c, a: cover(c, lists.slice(0, Q)), b: cover(c, lists.slice(N - Q)) })).sort((x, y) => (y.a - y.b) - (x.a - x.b))[0];
        if (g && g.a - g.b >= 0.1) put(2, 'insight', 'con:grow:' + g.c.slice().sort()[0], 'The constellation with ' + g.c.slice(0, 2).map(nice).join(' and ') + ' grew from ' + pct(g.b, 1) + '% to ' + pct(g.a, 1) + '% of your picks.');
      }
    }

    // Habits.
    const st = favStats();
    if (st.streak >= 3) put(4, 'insight', 'streak', 'Longest streak: ' + st.streak + ' days in a row.');
    if (st.burst) put(4, 'insight', 'burst', 'On ' + new Date(st.burst.t).toLocaleDateString() + ' you saved ' + st.burst.n + ' favorites in one hour.');
    if (st.n >= 15 && st.night >= 0.3) put(4, 'insight', 'night', pct(st.night, 1) + '% of your favorites happen between midnight and 5 am.');
    if (st.n >= 20 && st.weekend >= 0.5) put(4, 'insight', 'week', pct(st.weekend, 1) + '% of your favorites land on a weekend.');

    // Facts, only for the "Tell me something" button.
    if (N >= 20) {
      const ones = [...counts].filter(([t, n]) => n === 1).map(([t]) => t).sort();
      if (ones.length) { const t = ones[hashStr(now.toDateString()) % ones.length]; put(9, 'fact', 'fact:rare:' + t, 'Your rarest tag: ' + nice(t) + '. One favorite, ever.', search(t)); }
      let avg = null;
      items.forEach((r, i) => {
        if (lists[i].size < 3) return;
        const v = [...lists[i]].reduce((a, t) => a + counts.get(t), 0) / lists[i].size;
        if (!avg || v > avg.v) avg = { v, id: r.id };
      });
      if (avg) put(9, 'fact', 'fact:avg:' + avg.id, 'Your most average favorite is #' + avg.id + ': nearly every tag on it is common in your pile.', { label: 'Open', run: () => { location.href = postPageUrl(avg.id); } });
      const top = [...counts].filter(([t, n]) => n >= floor).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([t]) => t);
      let best = null;
      for (let i = 0; i < top.length; i++) for (let j = i + 1; j < top.length; j++) {
        const both = lists.filter((s) => s.has(top[i]) && s.has(top[j])).length, r = both / Math.min(counts.get(top[i]), counts.get(top[j]));
        if (r <= 0.1 && (!best || r < best.r)) best = { r, a: top[i], b: top[j] };
      }
      if (best) put(9, 'fact', 'fact:contra:' + best.a + '|' + best.b, nice(best.a) + ' and ' + nice(best.b) + ' are both big for you, yet almost never in the same favorite.');
    }

    // Suggestions: tags that sit beside your top tags but that you have never searched or starred.
    const topT = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t]) => t), near = new Map();
    lists.forEach((s) => topT.filter((t) => s.has(t)).forEach((t) => s.forEach((c) => {
      if (c === t || topT.includes(c) || stars.has(c) || sc.has(c) || (counts.get(c) || 0) < 3) return;
      const m = near.get(c) || { n: 0, by: new Map() };
      m.n++; m.by.set(t, (m.by.get(t) || 0) + 1);
      near.set(c, m);
    })));
    [...near].sort((a, b) => b[1].n - a[1].n).slice(0, 8).forEach(([c, m]) => {
      const by = [...m.by].sort((a, b) => b[1] - a[1])[0][0];
      put(8, 'suggest', 'sug:' + c, 'Often next to ' + nice(by) + ' in your favorites, never searched or starred: ' + nice(c) + '.', search(c));
    });

    out.sort((a, b) => a.pr - b.pr);
    return {
      shown: out.filter((x) => x.kind === 'verdict' || x.kind === 'insight').slice(0, 5),
      pool: out.filter((x) => x.kind !== 'suggest'),
      sugg: out.filter((x) => x.kind === 'suggest').slice(0, 3),
    };
  }

  // Your top tags drawn as a small unique shape. Each tag points its own way, longer for a bigger share; last month's shape sits behind it.
  const SNAP_KEY = 'rb_taste_snap';
  function sigilSvg(cur, prev) {
    const NS = 'http://www.w3.org/2000/svg';
    const mk = (n, a, st) => { const e = document.createElementNS(NS, n); Object.keys(a).forEach((k) => e.setAttribute(k, a[k])); Object.assign(e.style, st || {}); return e; };
    const svg = mk('svg', { viewBox: '-64 -64 128 128', width: 128, height: 128, class: 'rb-sigil' });
    const max = Math.max(...cur.map((x) => x[1]), ...(prev || []).map((x) => x[1]));
    const pts = (list) => list.map(([t, s]) => { const a = (hashStr(t) % 360) * Math.PI / 180, r = 16 + 42 * (s / max); return [Math.cos(a) * r, Math.sin(a) * r, a, t]; }).sort((p, q) => p[2] - q[2]);
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const path = (P) => {
      let d = 'M' + mid(P[P.length - 1], P[0]).join(',');
      P.forEach((p, i) => { d += ' Q' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ' ' + mid(p, P[(i + 1) % P.length]).map((v) => v.toFixed(1)).join(','); });
      return d + 'Z';
    };
    svg.appendChild(mk('circle', { r: 58, fill: 'none' }, { stroke: 'rgba(255,255,255,.08)' }));
    if (prev && prev.length > 2) svg.appendChild(mk('path', { d: path(pts(prev)), fill: 'none', 'stroke-dasharray': '3 3' }, { stroke: 'rgba(255,255,255,.35)' }));
    const P = pts(cur);
    svg.appendChild(mk('path', { d: path(P), 'fill-opacity': '.18', 'stroke-width': '1.4', pathLength: 1, class: 'rb-sig-cur' }, { fill: 'var(--rb-accent)', stroke: 'var(--rb-accent)' }));
    P.forEach((p) => {
      const c = mk('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 2.6 }, { fill: '#fff' });
      setTip(c, p[3].replace(/_/g, ' '));
      svg.appendChild(c);
    });
    svg.appendChild(mk('circle', { r: 1.8 }, { fill: 'var(--rb-accent)' }));
    return svg;
  }
  function tasteSnaps() {
    try { const m = jparse(GM_getValue(SNAP_KEY, '{}')); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; } catch (e) { return {}; }
  }

  // Taste: what your synced favorites say about you.
  function renderTastePane(d, justScanned) {
    const items = FAVS.items;
    const root = el('div', 'rb-taste');
    d.appendChild(root);
    root.appendChild(el('div', 'ds-detail-title', 'Taste'));
    root.addEventListener('click', () => setTimeout(focusPalInput, 0));
    if (!items.length) {
      root.appendChild(el('div', 'rb-pal-detail-sub', 'Sync your favorites to see your taste.'));
      return;
    }
    const sec = (title) => {
      const w = el('div', 'rb-taste-sec');
      w.appendChild(el('div', 'rb-taste-h', title));
      root.appendChild(w);
      return w;
    };
    const pct = (n) => Math.round((n / items.length) * 100);

    const stats = el('div', 'rb-taste-stats');
    [[items.length, 'favorites'], [starTags().length, 'starred tags'], [constellationCount(), 'constellations']].forEach(([n, label]) => {
      const t = el('div', 'rb-taste-stat');
      const num = el('div', 'rb-taste-num', String(n));
      t.append(num, el('div', 'rb-taste-lbl', label));
      countUp(num, n, 800);
      stats.appendChild(t);
    });
    root.appendChild(stats);

    // Scan: the favorites list only carries part of each post's tags.
    const unscanned = items.filter((r) => !(favTagMap()[r.id] || []).length).length;
    const scanBox = el('div', 'rb-taste-scan');
    const scanState = (cls, svg, label) => {
      const s = el('span', 'rb-scan-state' + cls);
      s.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"' + svg + '</svg>';
      s.appendChild(el('span', null, label));
      return s;
    };
    const paintScan = () => {
      if (SCAN.running) {
        // Built once, then updated in place, so the ring glides from one step to the next.
        if (!scanBox.querySelector('.rb-scan-ring')) {
          scanBox.replaceChildren(el('span'), scanState('', ' class="rb-scan-ring"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9" pathLength="1"/>', ''));
        }
        const k = SCAN.total ? SCAN.done / SCAN.total : 0;
        scanBox.firstChild.textContent = 'Scanning tags ' + SCAN.done + ' / ' + SCAN.total;
        scanBox.querySelector('circle + circle').style.strokeDashoffset = String(1 - k);
        scanBox.querySelector('.rb-scan-state span').textContent = Math.round(k * 100) + '%';
        return;
      }
      scanBox.replaceChildren();
      if (unscanned) {
        const go = el('button', 'rb-sky-go', 'Scan tags');
        go.type = 'button';
        go.addEventListener('click', () => { scanFavTags(); paintScan(); });
        scanBox.append(el('span', null, unscanned + ' favorites only have partial tags'), go);
      } else if (justScanned) {
        scanBox.append(el('span', null, 'All ' + items.length + ' favorites have full tags'), scanState(' done', '><path class="rb-scan-check" pathLength="1" d="M20 6 9 17l-5-5"/>', 'Scanned'));
      }
      scanBox.style.display = scanBox.childNodes.length ? '' : 'none';
    };
    paintScan();
    root.appendChild(scanBox);
    const onScan = () => {
      if (!root.isConnected) { SCAN.fns.delete(onScan); return; }
      if (SCAN.running) { paintScan(); return; }
      // Redraw after the scan loop has finished, never inside it.
      SCAN.fns.delete(onScan);
      setTimeout(() => { if (root.isConnected) { root.remove(); renderTastePane(d, true); } }, 0);
    };
    if (SCAN.running || unscanned) SCAN.fns.add(onScan);

    const insBox = sec('Insights');
    const list = el('div', 'rb-taste-list'), extra = el('div', 'rb-taste-list');
    const tools = el('div', 'rb-taste-tools');
    const tool = (label, fn) => { const b = el('button', 'rb-sky-go', label); b.type = 'button'; b.addEventListener('click', fn); tools.appendChild(b); return b; };
    // The last dismissal can be taken back for as long as a toast stays up.
    let undoRow = null;
    const offerUndo = (ins, host, at) => {
      if (undoRow) undoRow.remove();
      const row = undoRow = el('div', 'rb-taste-ins rb-ins-undo');
      const b = el('button', 'rb-sky-go', 'Undo');
      b.type = 'button';
      b.addEventListener('click', () => {
        insRestore(ins.key);
        if (host === extra) row.replaceWith(card(ins)); else row.remove();
        paint();
      });
      row.append(el('span', 'rb-ins-text', 'Dismissed.'), b);
      host.insertBefore(row, host.children[at] || null);
      setTimeout(() => row.remove(), settings.devToastMs);
    };
    const card = (ins) => {
      const c = el('div', 'rb-taste-ins' + (ins.kind === 'verdict' ? ' rb-ins-verdict' : ''));
      c.appendChild(el('span', 'rb-ins-text', ins.text));
      if (ins.action) {
        const b = el('button', 'rb-sky-go', ins.action.label);
        b.type = 'button';
        b.addEventListener('click', () => ins.action.run());
        c.appendChild(b);
      }
      const x = el('button', 'rb-ins-x');
      x.type = 'button';
      setTip(x, 'Dismiss');
      x.appendChild(iconNode('x', 12));
      x.addEventListener('click', () => {
        const host = c.parentNode, at = [...host.children].indexOf(c);
        const gone = () => { c.remove(); paint(); offerUndo(ins, host, at); };
        insDismiss(ins.key);
        if (moOff()) { gone(); return; }
        c.style.height = c.offsetHeight + 'px';
        void c.offsetWidth;
        c.classList.add('rb-out');
        setTimeout(gone, 320 * moScale());
      });
      c.appendChild(x);
      return c;
    };
    let shownKey = '';
    tool('Tell me something', () => {
      const pool = buildInsights(items).pool.filter((x) => x.key !== shownKey);
      if (!pool.length) { extra.replaceChildren(el('div', 'rb-taste-note', 'Nothing new right now.')); return; }
      const p = pool[Math.floor(Math.random() * pool.length)];
      shownKey = p.key;
      extra.replaceChildren(card(p));
    });
    tool('Suggest tags', () => {
      const s = buildInsights(items).sugg;
      extra.replaceChildren(...(s.length ? s.map(card) : [el('div', 'rb-taste-note', 'No suggestions right now.')]));
    });
    const reset = tool('', () => { insReset(); paint(); });
    const paint = () => {
      const b = buildInsights(items);
      list.replaceChildren(...(b.shown.length ? b.shown.map(card) : [el('div', 'rb-taste-note', 'Nothing to say yet. Favorite more, or scan tags.')]));
      const n = Object.keys(insOff()).length;
      reset.textContent = 'Reset dismissed (' + n + ')';
      reset.style.display = n ? '' : 'none';
    };
    insBox.append(list, tools, extra);
    paint();

    const counts = new Map();
    const rate = {};
    let vids = 0;
    items.forEach((r) => {
      if (r.video) vids++;
      if (r.rating) rate[r.rating] = (rate[r.rating] || 0) + 1;
      new Set(favTagList(r).filter((t) => !TASTE_SKIP.has(t))).forEach((t) => counts.set(t, (counts.get(t) || 0) + 1));
    });
    const ranked = [...counts].sort((a, b) => b[1] - a[1]);
    const bars = (host, list) => {
      list.forEach(([tag, n]) => {
        const row = el('button', 'rb-taste-bar');
        row.type = 'button';
        const fill = el('div', 'rb-taste-fill');
        fill.style.setProperty('--i', String(host.children.length));
        fill.style.width = (n / list[0][1]) * 100 + '%';
        const name = el('span', 'rb-taste-name');
        if (isStarTag(tag)) name.appendChild(iconNode('star', 11));
        name.appendChild(document.createTextNode(tag.replace(/_/g, ' ')));
        row.append(fill, name, el('span', 'rb-taste-n', String(n)));
        row.addEventListener('click', () => openTag(tag));
        host.appendChild(row);
      });
    };
    bars(sec('Top tags'), ranked.slice(0, 10));
    const types = tagTypes();
    [['model', 'Top models'], ['artist', 'Top artists']].forEach(([type, title]) => {
      const list = ranked.filter(([t]) => types[t] === type).slice(0, 5);
      if (list.length) bars(sec(title), list);
    });

    const mix = sec('Mix');
    const split = el('div', 'rb-taste-split');
    const sv = el('span');
    sv.style.width = pct(vids) + '%';
    split.appendChild(sv);
    mix.appendChild(split);
    const chips = el('div', 'rb-taste-chips');
    chips.append(el('span', null, 'Video ' + pct(vids) + '%'), el('span', null, 'Image ' + (100 - pct(vids)) + '%'));
    const names = { s: 'Safe', q: 'Questionable', e: 'Explicit' };
    Object.keys(names).forEach((k) => { if (rate[k]) chips.appendChild(el('span', null, names[k] + ' ' + pct(rate[k]) + '%')); });
    mix.appendChild(chips);

    const fpBox = sec('Fingerprint');
    const top8 = ranked.slice(0, 8);
    if (items.length >= 10 && top8.length >= 4) {
      const now = new Date(), mkey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
      const cur = top8.map(([t, n]) => [t, Math.round((n / items.length) * 1000) / 1000]);
      const snaps = tasteSnaps();
      const prevKey = Object.keys(snaps).filter((k) => k < mkey).sort().pop();
      const prev = prevKey ? snaps[prevKey] : null;
      snaps[mkey] = cur;
      Object.keys(snaps).sort().slice(0, -12).forEach((k) => delete snaps[k]);
      GM_setValue(SNAP_KEY, jstr(snaps));
      const row = el('div', 'rb-taste-sigil');
      row.appendChild(sigilSvg(cur, prev));
      let note = 'Your top 8 tags as a shape. Next month you can compare.';
      if (prev) {
        const pm = new Map(prev), cm = new Map(cur);
        let lo = 0, hi = 0;
        new Set([...pm.keys(), ...cm.keys()]).forEach((t) => { lo += Math.min(pm.get(t) || 0, cm.get(t) || 0); hi += Math.max(pm.get(t) || 0, cm.get(t) || 0); });
        note = 'Dashed: ' + prevKey + '. Overlap with it: ' + Math.round((hi ? lo / hi : 0) * 100) + '%.';
      }
      row.appendChild(el('div', 'rb-taste-note', note));
      fpBox.appendChild(row);
    } else {
      fpBox.appendChild(el('div', 'rb-taste-note', 'Needs about 10 favorites with tags.'));
    }

    const hours = sec('Active hours');
    const hrs = new Array(24).fill(0);
    favLog().forEach((t) => { hrs[new Date(t).getHours()]++; });
    const peak = Math.max(...hrs);
    if (!peak) {
      hours.appendChild(el('div', 'rb-taste-note', 'Fills in as you favorite.'));
    } else {
      const hb = el('div', 'rb-taste-hours');
      hrs.forEach((n, h) => {
        const b = el('div', 'rb-taste-hr' + (n === peak ? ' on' : ''));
        b.style.height = Math.max(4, (n / peak) * 100) + '%';
        setTip(b, h + ':00 · ' + n);
        hb.appendChild(b);
      });
      hours.appendChild(hb);
      const ax = el('div', 'rb-taste-axis');
      ['0', '6', '12', '18'].forEach((t) => ax.appendChild(el('span', null, t)));
      hours.appendChild(ax);
    }
  }

  function tagChip(name, type) {
    const chip = el('button', 'rb-tag rb-tag-link rb-tag-' + type);
    chip.type = 'button';
    const star = el('span', 'rb-tag-star');
    star.appendChild(iconNode('star', 11));
    chip.append(document.createTextNode(name.replace(/_/g, ' ')), star);
    chip.dataset.tag = canonTag(name);
    setTip(chip, 'Search ' + name.replace(/_/g, ' '));
    chip.classList.toggle('is-starred', isStarTag(name));
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('.rb-tag-star')) { e.preventDefault(); toggleStarTag(name); return; }
      openTag(name);
    });
    // Touch has no hover: press and hold widens the chip.
    let timer = 0;
    chip.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      timer = setTimeout(() => chip.classList.add('show'), 450);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => chip.addEventListener(ev, () => clearTimeout(timer)));
    return chip;
  }

  function renderTagGroups(host, tags) {
    host.replaceChildren();
    TAG_GROUPS.forEach(([type, label]) => {
      const list = tags.filter((t) => t.type === type)
        .sort((x, y) => x.name.localeCompare(y.name));
      if (!list.length) return;
      const sec = el('section', 'rb-card-group');
      const h = el('h4', 'rb-card-group-title rb-tag-' + type);
      h.append(el('span', null, label), el('span', 'rb-card-count', String(list.length)));
      const row = el('div', 'rb-tags');
      list.forEach((t) => row.appendChild(tagChip(t.name, type)));
      sec.append(h, row);
      host.appendChild(sec);
    });
  }

  function renderComments(host, comments) {
    host.replaceChildren();
    const h = el('h4', 'rb-card-group-title');
    h.append(el('span', null, 'Comments'), el('span', 'rb-card-count', String(comments.length)));
    host.appendChild(h);
    if (!comments.length) {
      host.appendChild(el('div', 'rb-card-empty', 'No comments yet.'));
      return;
    }
    comments.forEach((c) => {
      const box = el('article', 'rb-comment');
      const top = el('div', 'rb-comment-top');
      top.append(el('span', 'rb-comment-author', c.author),
        el('span', 'rb-comment-meta', [c.date, c.score !== '' ? '★ ' + c.score : ''].filter(Boolean).join(' · ')));
      box.append(top, el('div', 'rb-comment-text', c.text));
      host.appendChild(box);
    });
  }

  // Card skeleton shared by the viewer (O) and the post page. onClose null = no close button.
  function cardShell(card, id, subText, onClose) {
    card.replaceChildren();
    const head = el('header', 'rb-card-head');
    const title = el('a', 'rb-card-title', 'Post #' + id);
    title.href = postPageUrl(id);
    const sub = el('div', 'rb-card-sub', subText);
    head.append(title, sub);
    if (onClose) {
      const x = el('button', 'rb-icon-btn rb-card-x');
      x.type = 'button';
      x.setAttribute('aria-label', 'Close details');
      x.innerHTML = icon('x', 16);
      x.addEventListener('click', onClose);
      head.appendChild(x);
    }
    const tagsHost = el('div', 'rb-card-tags');
    const comHost = el('div', 'rb-card-comments');
    const body = el('div', 'rb-card-body');
    body.append(tagsHost, comHost);
    card.append(head, body);
    return { sub, tagsHost, comHost, title };
  }

  function fillCard(sh, d) {
    if (d.title) sh.title.textContent = d.title;
    if (d.by) {
      const name = d.profile ? Object.assign(el('a', 'rb-card-user', d.by), { href: d.profile }) : d.by;
      sh.sub.replaceChildren(name, ' · ' + [d.date, d.score !== '' ? '★ ' + d.score : ''].filter(Boolean).join(' · '));
    }
    if (d.tags.length) renderTagGroups(sh.tagsHost, d.tags);
    renderComments(sh.comHost, d.comments);
  }

  function renderInfo() {
    const it = VIEW.items[VIEW.index];
    if (!it) { VIEW.info.replaceChildren(); return; }
    const sh = cardShell(VIEW.info, it.id, (it.video ? 'Video' : 'Image') + (isFav(it.id) ? ' · favorited' : ''), toggleInfo);
    sh.tagsHost.appendChild(el('div', 'rb-card-empty', 'Loading tags…'));
    sh.comHost.appendChild(el('div', 'rb-card-empty', 'Loading comments…'));
    const why = feedWhyCard(it.id);
    if (why) sh.tagsHost.before(why);
    if (!it.id) return;
    const id = it.id;
    const stale = () => { const cur = VIEW.items[VIEW.index]; return !cur || cur.id !== id; };
    fetchPostDetails(id).then((d) => { if (!stale()) fillCard(sh, d); })
      .catch(() => {
        if (stale()) return;
        sh.tagsHost.replaceChildren(el('div', 'rb-card-empty', 'Could not load tags.'));
        sh.comHost.replaceChildren(el('div', 'rb-card-empty', 'Could not load comments.'));
      });
  }

  // Post page: the same card replaces the ad column. The page itself already holds the data.
  // Favorites page: the site lists favorites as bare <span class="thumb"> cells, so give them a grid.
  function isFavoritesPage() {
    const p = new URLSearchParams(location.search);
    return p.get('page') === 'favorites' && p.get('s') === 'view';
  }

  // More digs: any favorite with a matching tag puts one line of the group in the draw.
  const FAV_DIGS = [
    [/^(drinking_cum|gokkun|cum_in_nose|cum_out_of_nose|throatpie|throatpie_invitation|no_gag_reflex|gangbang_creampie)$/,
      'Your favorite fantasy ends with cum dripping from both nostrils.',
      'You get harder imagining a throat that never gags once.',
      'Overflowing loads rank higher than plot in your private ranking.'],
    [/^(fleshlight|fleshlight_insertion|horsecock_dildo)$/,
      'Your fleshlight has logged more hours than any real relationship.',
      'Horse cock size lives rent-free in your head every night.',
      'You fantasize about toys that could rearrange your insides.'],
    [/^(top_heavy|stretch_marks|mature_female|pregnant|lactation)$/,
      'Stretch marks and heavy tits outrank smooth skin in your head.',
      'You get off harder to milk than most people do to faces.',
      'Pregnant curves trigger more bookmarks than any other body type.'],
    [/^(maga_hat|israeli|jewish|muslim)$/,
      'Your kink folder mixes MAGA hats with religious symbols freely.',
      'Faith and flags somehow both make the fantasy cut for you.',
      'You star the oddest political and religious combinations without blinking.'],
  ];

  // Sassy one-liner from tag counts. Prefers scanned full tags (rb_fav_tags),
  // falls back to thumbnail titles. Fetish digs + contrast; no raw tag injection.
  function favSassyLine(items) {
    const n = items.length || 1;
    const map = favTagMap();
    // Per-post tag sets so each favorite counts once per fetish, not once per tag hit.
    const postTags = items.map((r) => {
      const id = String(r.id || '');
      let tags = (map[id] && map[id].length) ? map[id] : tagList(r.tags || '');
      // Normalize: lowercase snake already from tagList / scan.
      return tags.map((t) => String(t).toLowerCase());
    });
    // If the list has almost no tags (unsynced / unscanned page), mine the whole scan map.
    const tagHits = postTags.reduce((s, t) => s + t.length, 0);
    if (tagHits < Math.max(10, n) && map && typeof map === 'object') {
      Object.keys(map).forEach((id) => {
        const full = map[id];
        if (full && full.length) postTags.push(full.map((t) => String(t).toLowerCase()));
      });
    }
    const postsN = postTags.length || n;
    const postsWith = (re) => postTags.filter((tags) => tags.some((t) => re.test(t))).length;
    const has = (re, min) => postsWith(re) >= (min == null ? 1 : min);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const pct = (c) => Math.max(1, Math.round((c / postsN) * 100));

    const lines = [];
    const add = (...arr) => { arr.forEach((s) => { if (s) lines.push(s); }); };
    const one = (...arr) => { const a = arr.filter(Boolean); if (a.length) lines.push(pick(a)); };

    // --- fetish digs (unique posts; approved mean copy) ---
    const bbcN = postsWith(/^(bbc|owned_by_bbc)$|dark-skinned_male|black_male|^interracial$/);
    if (bbcN >= 1) {
      one(
        bbcN >= 15
          ? 'BBC shows up constantly. This isn’t a preference, it’s a religion.'
          : null,
        bbcN >= 6
          ? 'Love black dick, huh? The pile doesn’t lie.'
          : 'Interracial tags keep stacking. We noticed.',
        'This many BBC tags isn’t research. You want that dick in your mouth.',
        'Black cock shrine. You’re not browsing — you’re auditioning.',
        'Interracial folder this deep means one thing: you fantasize about being used.',
        'You didn’t favorite these for the plot. You want to choke on it.',
        'Your brain treats dark skin like a required filter setting.',
        'Half your fantasies start with the same melanin preference.',
        'You scroll past pale cock the way most people skip ads.',
        bbcN >= 8 ? (pct(bbcN) + '% of this shrine is black cock.') : null
      );
    }
    const dickN = postsWith(/huge_penis|big_penis|massive_penis|gigantic_penis|huge_cock|big_dick|big_cock/);
    if (dickN >= 2) {
      one(
        'Obsessed with huge dicks. Classic gooner tell.',
        'Cock size tags on repeat. Measuring yourself against a screen again?',
        'You’re not a critic. You’re a size queen with a right hand.',
        dickN >= 10
          ? 'Oversized dick tags everywhere. Compensating for something?'
          : 'Big dick posts on repeat. Subtlety died here.'
      );
    }
    const pregN = postsWith(/pregnant|pregnancy|impregnation|belly_bulge/);
    if (pregN >= 1) {
      one(
        'Pregnant porn in the stack. Breeding kink with no one to breed you.',
        'Knocked-up women and an empty bed.',
        'You get off on full bellies. Don’t hide behind “aesthetics.”',
        pregN >= 4
          ? 'Pregnant women. Multiple. How depraved do you need this to get?'
          : 'Into pregnant women? How depraved…'
      );
    }
    const knotN = postsWith(/horse_dildo|knotted|knotted_dildo|canine_dildo|animal_dildo|bad_dragon|(^|_)knot(_|$)/);
    if (knotN >= 1) {
      one(
        postsWith(/horse_dildo|bad_dragon|animal_dildo/) >= 1
          ? 'Horse cock tags. That’s not edgy — that’s a cry for help.'
          : 'Knotted toys in favorites. Human cock isn’t enough for you.',
        'Bad dragon in the pile. Your standards left the species.',
        'Knotted toys in the favorites. That’s a choice.',
        'Horse cock / bad dragon in the stash. Naughty doesn’t cover it.'
      );
    }
    const femN = postsWith(/femboy|(^|_)trap(_|$)|crossdress|girly|sissy/);
    if (femN >= 1) {
      one(
        'Femboys saved like a shopping list. We know what you’d do.',
        'Trap folder growing. Straight is doing a lot of work in your bio.',
        'You don’t “appreciate androgyny.” You want to fuck men in skirts.',
        femN >= 4
          ? 'Femboys all over the list. The “it’s just a phase” defense expired.'
          : 'Femboys in the collection. Bold of you.'
      );
    }
    const transN = postsWith(/transgender|trans_female|^trans$|1trans|shemale|dickgirl/);
    if (transN >= 1) {
      one(
        'Trans tags stacked. Curiosity expired a long time ago.',
        'You keep coming back to dickgirl posts.',
        'This isn’t allyship. It’s a fetish folder with better PR.',
        transN >= 5
          ? 'Trans tags keep piling up.'
          : 'Trans favorites in the mix. Not exactly subtle.'
      );
    }
    if (has(/ahegao|rolling_eyes|mind_break|eyes_rolling_back/, 1)) {
      one(
        'Ahegao count is not subtle. Neither are you.',
        'Eyes rolled back in half the stack. You want them broken. Cute.'
      );
    }
    const assN = postsWith(/pawg|huge_ass|fat_ass|big_ass|dumptruck|phat_ass|whooty|thick_ass|large_ass/);
    if (assN >= 3) {
      one(
        'Ass archive this large is a diagnosis.',
        'You’re not an “ass man.” You’re a face-down loser with a type.',
        'Hundreds of cheeks and still no one who knows your name.',
        assN >= 15
          ? 'Ass man. Obsessively. The algorithm already knows.'
          : 'Ass man. We can tell.'
      );
    }
    if (has(/milf|mature_female|stepmom/, 2)) {
      one(
        'MILFs. Predictable. Still valid.',
        'Mommy tags in the pile. Therapy would be cheaper. You chose this.'
      );
    }
    if (has(/onlyfans|fansly|onlyfans_model/, 3)) {
      one(
        'Paying with attention you’ll never convert into access.',
        'OnlyFans tags everywhere. Subscribing in your head, broke in real life.',
        'Model shrine. She’ll never know you exist. Keep scrolling.',
        'OnlyFans tags everywhere. Supporting the economy, I see.'
      );
    }
    if (has(/hairy_pussy|pubic_hair|(^|_)bush(_|$)|hairy_anus/, 2)) {
      one(
        'Hairy pussy on purpose. You’re not refined — you’re feral.',
        'Bush favorites. Natural, sure.',
        'Hairy pussy keeps showing up. Natural selection, or a type?'
      );
    }
    if (has(/hijab|hijabi/, 1)) {
      one(
        'Hijab in the porn folder. Forbidden is doing all the work for you.',
        'You don’t care about the culture. You care about the contrast.',
        'Hijab tags in the pile. Specific is an understatement.'
      );
    }
    if (has(/glory_hole|gloryhole/, 1)) {
      one(
        'Glory hole content. Anonymous mouth, zero standards. Fits.',
        'You favorited the fantasy of being a hole with no face.',
        'Glory hole content. Anonymous and desperate — fits.'
      );
    }
    if (has(/dildo|sex_toy|fleshlight|onahole/, 3) && knotN < 1) {
      one(
        'Toy tags stacked. Training for something that isn’t coming.',
        'Fleshlights and dildos saved. Practice partner: yourself. Always.',
        'Toys all over the favorites. Hands weren’t enough?'
      );
    }
    if (has(/webm|video|mp4/, 8)) {
      one(
        'Hours of video favorited. That’s not a hobby — that’s a second job you don’t get paid for.',
        'Mostly video. Commitment to the bit.'
      );
    }

    FAV_DIGS.forEach(([re, ...digs]) => { if (has(re)) one(...digs); });

    // --- contrast ---
    const soft = postsWith(/non-nude|sfw|clothed|cute|selfie/);
    const hard = postsWith(/bbc|ahegao|pregnant|knotted|femboy|glory_hole|mind_break|impregnation/);
    if (soft >= 3 && hard >= 3) {
      one(
        'Cute selfies next to extreme tags. The nice guy act is paper-thin.',
        'Wholesome and filthy in one pile. We see which one wins.',
        'Half of this is soft. The other half isn’t. Cute dual life.'
      );
    }
    const soloN = postsWith(/^solo$|solo_female|female_only/);
    const groupN = postsWith(/threesome|2girls|2boys|gangbang|mmf|ffm/);
    if (soloN >= 8 && groupN >= 2) {
      lines.push('Solo shrine with group tags mixed in. Can’t pick a lane.');
    }
    const bwcN = postsWith(/^bwc$/);
    if (bbcN >= 3 && bwcN >= 3) {
      lines.push('BBC and BWC both stocked. Equal-opportunity gooner.');
    }

    // Count fallbacks only when no dig matched — never dilute fetish lines.
    if (!lines.length) {
      one(
        postsN >= 200 ? 'Hundreds of favorites. The algorithm is tired of your cum-brain.' : null,
        postsN >= 200 ? 'Hundreds deep. The pile has a gravity well.' : null,
        postsN >= 100 ? 'Triple digits. Respect the addiction.' : null,
        postsN >= 40 ? 'Solid pile. Not even pretending anymore.' : null,
        'A modest little shrine. For now.'
      );
    }

    const habits = patternLines();
    if (habits.length && (!lines.length || Math.random() < 0.4)) return pick(habits);
    return pick(lines);
  }

  // Sticky search + type chips for the favorites page. Filters tiles by tag text, client-side.
  function buildFavBar(grid, total) {
    const bar = el('div', 'rb-fav-bar');
    const q = el('input', 'rb-fav-q');
    q.type = 'search'; q.placeholder = 'Search ' + total + ' favorites by tag\u2026';
    q.setAttribute('aria-label', 'Search favorites'); q.autocomplete = 'off';
    const n = el('span', 'rb-fav-n');
    const chips = el('div', 'rb-fav-chips');
    let kind = 'all';
    const btns = [['all', 'All'], ['video', 'Videos'], ['gif', 'GIFs']].map(([k, t]) => {
      const b = el('button', 'rb-fav-chip' + (k === 'all' ? ' on' : ''), t);
      b.type = 'button';
      b.onclick = () => { kind = k; btns.forEach((x) => x.classList.toggle('on', x === b)); apply(); place(); };
      return b;
    });
    chips.append(...btns);
    const slide = el('span', 'rb-fav-slide');
    const place = () => {
      const on = btns.find((x) => x.classList.contains('on'));
      if (!on || !on.offsetWidth) return;
      slide.style.width = on.offsetWidth + 'px';
      slide.style.transform = 'translateX(' + on.offsetLeft + 'px)';
    };
    if (!moOff()) {
      chips.prepend(slide);
      chips.classList.add('rb-sl');
      requestAnimationFrame(() => { slide.style.transition = 'none'; place(); void slide.offsetWidth; slide.style.transition = ''; });
    }
    bar.append(iconNode('search', 22), q, n, el('span', 'rb-fav-kbd', '/'), chips);
    function apply() {
      const terms = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0, all = 0;
      grid.querySelectorAll(':scope > span.thumb').forEach((s) => {
        const t = readThumb(s);
        const hay = String(t.tags || '').toLowerCase();
        const ok = terms.every((w) => hay.includes(w)) &&
          (kind === 'all' || (kind === 'video' ? t.video : t.gif));
        s.classList.toggle('rb-fav-dim', !ok);
        s.inert = !ok;
        all++;
        if (ok) shown++;
      });
      if (cursorEl && cursorEl.classList.contains('rb-fav-dim')) setCursor(null);
      n.textContent = (terms.length || kind !== 'all') ? shown + ' of ' + all : '';
    }
    q.addEventListener('input', apply);
    q.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { q.value = ''; q.blur(); apply(); }
    });
    let raf = 0;
    new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(apply); })
      .observe(grid, { childList: true });
    document.addEventListener('keydown', (e) => {
      const t = e.target;
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || !document.body.contains(q)) return;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      e.preventDefault(); q.focus();
    });
    requestAnimationFrame(apply);
    return bar;
  }

  // Tab titles: "<what> \u2013 Realbooru", so tabs are told apart. Skipped while the Panic page is up.
  function setPageTitle() {
    if (!settings.siteTheme || PANIC.on) return;
    const q = new URLSearchParams(location.search);
    const page = q.get('page'), sub = q.get('s');
    const nice = (t) => String(t).replace(/_/g, ' ').trim();
    let t = '';
    if (FEED.on) t = 'For you';
    else if (page === 'favorites') t = 'Favorites';
    else if (page === 'post' && sub === 'view') {
      const ta = document.getElementById('tags');
      let tags = ta && ta.value ? ta.value.trim().split(/\s+/) : [...document.querySelectorAll('#tag-sidebar li:not(.tag-type-metadata) a[href*="tags="]')].map((a) => a.textContent);
      tags = tags.filter((x) => x && !/^(solo|1girl|1boy|male|female|male_only|female_only)$/.test(x)).slice(0, 3);
      const ct = document.querySelector('.rb-card-page .rb-card-title');
      const named = ct && !/^Post #\d+$/.test(ct.textContent.trim()) ? ct.textContent.trim() : '';
      t = named ? named + ' \u00b7 #' + (q.get('id') || '')
        : 'Post #' + (q.get('id') || '') + (tags.length ? ' \u00b7 ' + tags.map(nice).join(', ') : '');
    } else if (page === 'post' && sub === 'list') {
      const tags = (q.get('tags') || '').trim();
      const pg = Math.floor((parseInt(q.get('pid'), 10) || 0) / 42) + 1;
      t = (tags && tags !== 'all' ? nice(tags) + ' \u00b7 ' : '') + 'Posts' + (pg > 1 ? ' \u00b7 p' + pg : '');
    } else if (page === 'account') {
      t = { home: 'My account', profile: 'Profile', options: 'Options' }[sub] || 'Account';
    } else if (page) {
      t = page.charAt(0).toUpperCase() + page.slice(1) + (sub && sub !== 'list' && sub !== 'view' ? ' \u00b7 ' + sub : '');
    }
    if (t) document.title = t + ' \u2013 Realbooru';
  }

  function setSearchPlaceholder() {
    const b = document.querySelector('.searchBox');
    if (b && !b.placeholder) b.placeholder = 'Search tags\u2026';
  }

  function enhanceFavPage() {
    if (!settings.siteTheme || !isFavoritesPage()) return;
    const spans = [...document.querySelectorAll('span.thumb')].filter((s) => s.querySelector('a img'));
    if (!spans.length) return;

    let firstPass = false;
    let wrap = document.querySelector('.rb-fav-wrap');
    let grid = document.querySelector('.rb-fav-grid');
    if (!grid) {
      wrap = el('div', 'rb-fav-wrap rb-root');
      const name = (settings.displayName || '').trim() || 'gooner';
      const eyebrow = el('div', 'rb-fav-eyebrow', name + ' \u00b7 favorites');
      // Prefer synced cache for richer tag teasing; fall back to this page\u2019s titles.
      const items = (FAVS.items && FAVS.items.length)
        ? FAVS.items
        : spans.map((s) => readThumb(s));
      const total = FAVS.items.length || spans.length;
      const sassy = el('p', 'rb-fav-sassy');
      sassy.innerHTML = favSassyLine(items);
      const hero = el('div', 'rb-fav-hero');
      const hlw = el('div', 'rb-fav-hl-wrap');
      hlw.append(el('h1', 'rb-fav-hl', 'favorites.'), el('div', 'rb-fav-sub', 'Sorry, not sorry.'), sassy);
      const big = el('div', 'rb-fav-big', String(total));
      hero.append(big, hlw);
      requestAnimationFrame(() => countUp(big, total, 900));
      firstPass = true;
      grid = el('div', 'rb-fav-grid');
      wrap.append(eyebrow, hero, buildFavBar(grid, total), grid);
      spans[0].before(wrap);
    }

    spans.forEach((s, i) => {
      if (firstPass && i < 24 && !moOff()) { s.classList.add('rb-rise'); s.style.setProperty('--i', String(i)); }
      if (s.parentElement !== grid) grid.appendChild(s);
      s.querySelectorAll('br').forEach((b) => b.remove());
      // Text nodes between thumbs (site dumps newlines) — leave them, grid ignores them.
      const rm = [...s.querySelectorAll('a')].find((a) => /s=delete/.test((a.getAttribute('href') || '') + ' ' + (a.getAttribute('onclick') || '')));
      if (rm && !rm.classList.contains('rb-fav-remove')) {
        rm.classList.add('rb-fav-remove');
        rm.setAttribute('aria-label', 'Remove from favorites');
        rm.replaceChildren(iconNode('x', 12));
      }
      enhanceThumb(s);
    });
  }

  function syncPostFavBtn() {
    const b = document.querySelector('.rb-cact-fav');
    const id = (location.search.match(/[?&]id=(\d+)/) || [])[1];
    if (!b || !id) return;
    const on = isFav(id);
    b.classList.toggle('on', on);
    const l = b.querySelector('.rb-cact-label');
    const name = on ? 'Unfavorite' : 'Favorite';
    if (l) l.textContent = name;
    setTip(b, name);
  }

  // The site's own video gets the Viewer's player. It starts at 100%, not at the site's 5%. Its loop and the wait for a click stay.
  function enhancePostVideo() {
    const v = document.querySelector('.imageContainer video');
    if (!settings.siteTheme || !v || v.closest('.rb-vp')) return;
    v.volume = 1;
    let vol = 1;
    v.addEventListener('volumechange', () => { if (v.volume) vol = v.volume; });
    const wrap = dressVideo(v, () => { v.volume = vol; });
    wrap.classList.add('rb-vp-page', 'rb-root');
    v.controls = false;
    // Without the native controls the browser drops their keys, so a focused video answers to the Viewer's.
    v.tabIndex = 0;
    const { toggle, skip, mute } = wrap._vp;
    const keys = {
      ' ': toggle, k: toggle, m: mute, j: () => skip(-15), l: () => skip(15),
      arrowleft: () => skip(-5), arrowright: () => skip(5),
    };
    // The bar's buttons drop focus once clicked: hand it to the video, so the keys go on working.
    wrap.querySelectorAll('.rb-vp-btn, .rb-vp-track').forEach((b) => b.addEventListener('click', () => v.focus({ preventScroll: true })));
    v.addEventListener('keydown', (e) => {
      const fn = keys[e.key.toLowerCase()];
      if (!fn || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      e.stopPropagation();
      wrap._vp.wake();
      fn();
    });
  }

  function enhancePost() {
    const col = document.querySelector('.row > [class*="col-md-5"]');
    const id = (location.search.match(/[?&]id=(\d+)/) || [])[1];
    if (!settings.siteTheme || !col || !id || !document.getElementById('tagLink') ||
        document.querySelector('.rb-card-page')) return;
    const card = el('aside', 'rb-card rb-card-page rb-root');
    const sh = cardShell(card, id, '', null);
    fillCard(sh, parsePostDetails(document.documentElement.outerHTML));
    const vote = document.querySelector('#tagLink span[onclick*="post_vote"]');
    if (vote) sh.sub.append(' ', vote);

    // Favorite / Edit / Comment and their forms move from under the image into the card.
    const actions = el('div', 'rb-card-actions');
    let favBtn = null;
    const labels = { addFav: 'Favorite', edit_form: 'Edit', comment_form: 'Comment' };
    const cardIcon = { addFav: 'heart', edit_form: 'edit', comment_form: 'comment' };
    // Find the three links wherever the site put them, then drop the emptied row.
    // When the post is already favorited, the site swaps the add link for a "remove" link (s=delete) with no addFav.
    const delSel = 'a[href*="page=favorites"][href*="s=delete"][href*="id=' + id + '"]';
    let serverFav = null;
    [...document.querySelectorAll('a[onclick*="addFav"], a[onclick*="edit_form"], a[onclick*="comment_form"], ' + delSel)].forEach((a) => {
      const isDel = a.matches(delSel);
      const key = isDel ? 'addFav' : Object.keys(labels).find((k) => (a.getAttribute('onclick') || '').includes(k));
      if (!key) return;
      if (key === 'addFav') serverFav = isDel;
      const parent = a.parentElement;
      a.querySelectorAll('span').forEach((sp) => sp.replaceWith(...sp.childNodes));
      a.querySelectorAll('img').forEach((i) => i.replaceWith(iconNode(cardIcon[key], 15)));
      a.classList.add('rb-cact');
      a.removeAttribute('title');
      setTip(a, labels[key]);
      if (key === 'addFav') favBtn = a;
      a.appendChild(el('span', 'rb-cact-label', labels[key]));
      actions.appendChild(a);
      if (parent && parent.isConnected && !parent.closest('.rb-card-page') && !parent.querySelector('a, img')) parent.remove();
    });

    // Favorite is handled here (not by the site's addFav) so the button reflects and flips the real state.
    if (favBtn) {
      // The page is the truth: make the local cache agree with it before the button reads it.
      if (serverFav === true && !isFav(id)) {
        const cur = loadSiteFavs().items.filter((r) => String(r.id) !== id);
        cur.unshift({ id, thumb: null, tags: (document.getElementById('tags') || {}).value || '', video: false, rating: '' });
        saveFavCache(cur);
      }
      favBtn.removeAttribute('onclick');
      favBtn.setAttribute('href', '#');
      favBtn.classList.add('rb-cact-fav');
      favBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const im = document.querySelector('#image');
        toggleFavorite({ id, thumb: im && im.getAttribute('src'), tags: (document.getElementById('tags') || {}).value || '' })
          .then(syncPostFavBtn);
      });
      syncPostFavBtn();
    }
    // "Original" (full-size file link) moves into the action row.
    const orig = [...document.querySelectorAll('a')].find((a) => a.textContent.trim() === 'Original' && !a.closest('.rb-card-page'));
    if (orig) {
      const wrapper = orig.parentElement;
      orig.classList.add('rb-cact');
      orig.target = '_blank'; orig.rel = 'noopener'; orig.removeAttribute('title');
      setTip(orig, 'Original (full size)');
      orig.replaceChildren(iconNode('maximize', 15), el('span', 'rb-cact-label', 'Original'));
      actions.appendChild(orig);
      if (wrapper && wrapper.isConnected && !wrapper.querySelector('a')) wrapper.remove();
    }
    // The site's red notice bar is shown as a toast instead.
    const notice = document.getElementById('notice');
    if (notice) {
      new MutationObserver(() => {
        const t = notice.textContent.trim();
        if (!t) return;
        notice.textContent = '';
        showToast(t, /error|fail|already|must/i.test(t) ? 'error' : 'neutral');
      }).observe(notice, { childList: true, characterData: true, subtree: true });
    }

    // Report and Tag History are dropped from the post page.
    [...document.querySelectorAll('a')].filter((a) => ['Report', 'Tag History'].includes(a.textContent.trim()))
      .forEach((a) => a.remove());
    const forms = el('div', 'rb-card-forms');
    ['edit_form', 'comment_form'].forEach((fid) => {
      const f = document.getElementById(fid);
      if (f) forms.appendChild(f);
    });
    card.querySelector('.rb-card-body').prepend(actions, forms);
    col.replaceChildren(card);
    document.documentElement.classList.add('rb-has-card');
  }

  function showViewerItem() {
    const token = ++VIEW.token;
    killMedia(VIEW.pending);
    VIEW.pending = null;
    const item = VIEW.items[VIEW.index];
    if (VIEW.sfxIdx !== undefined && VIEW.sfxIdx !== VIEW.index) sfx('viewerNav');
    VIEW.sfxIdx = VIEW.index;
    const dir = VIEW.prevIdx === undefined ? 0 : Math.sign(VIEW.index - VIEW.prevIdx);
    if (VIEW.prevIdx !== undefined) { VIEW.backdrop.classList.remove('rb-covered'); dropCover(); }
    VIEW.prevIdx = VIEW.index;
    resetZoom();
    wakeCounter();
    renderCounter();
    if (VIEW.backdrop.classList.contains('rb-info-open')) renderInfo();

    // Show the thumbnail immediately, blurred, until the real file URL resolves.
    setMedia(item.thumb ? makeImg(item.thumb, true) : null);
    if (VIEW.cover && !VIEW.cover.hq) {
      const c = VIEW.cover;
      const off = () => { if (VIEW.cover === c) dropCover(true); };
      if (VIEW.media) VIEW.media.decode().then(off, off); else off();
    }
    if (VIEW.media && dir) VIEW.media.classList.add(dir > 0 ? 'rb-slide-r' : 'rb-slide-l');
    if (item.id) { VIEW.stage.classList.add('rb-wait'); markFeedSeen(item.id); }
    refreshStar();
    if (!item.id) return;

    resolveFull(item.id)
      .then((full) => {
        if (!VIEW.open || token !== VIEW.token) return;
        const node = full.kind === 'video' ? makeVideo(full.url) : makeImg(full.url, false);
        VIEW.pending = node;
        const sk = VIEW.seek;
        if (sk && full.kind === 'video' && sk.id === item.id && sk.t > 0) {
          const vv = node.querySelector('video');
          if (vv) vv.addEventListener('loadedmetadata', () => {
            const cv = VIEW.cover && VIEW.cover.node.querySelector('video.rb-shake-hq');
            vv.currentTime = cv ? cv.currentTime : sk.t;
          }, { once: true });
        }
        if (sk && sk.id === item.id) VIEW.seek = null;
        revealMedia(node, token, full.kind === 'video');
      })
      .catch(() => {
        if (VIEW.open && token === VIEW.token) {
          VIEW.stage.classList.remove('rb-wait');
          uncover();
          showToast('Full-size file unavailable, showing the thumbnail.', 'error');
        }
      });

    [VIEW.items[VIEW.index - 1], VIEW.items[VIEW.index + 1]].forEach((n) => {
      if (n && n.id) resolveFull(n.id).then((f) => { if (f && f.kind !== 'video' && f.url) new Image().src = f.url; }).catch(() => {});
    });
  }

  function openViewer(items, index, fromPalette, queryCtx) {
    if (!items || !items.length) return;
    if (typeof closeShakePreview === 'function') closeShakePreview({ silent: true, handoff: true });
    buildViewer();
    const cl = VIEW.backdrop.classList;
    cl.toggle('rb-handoff', !!VIEW.cover);
    cl.toggle('rb-from-mini', !!VIEW.cover);
    cl.toggle('rb-covered', !!(VIEW.cover && VIEW.cover.hq));
    if (VIEW.cover) {
      VIEW.cover.node.before(VIEW.backdrop); // same z-index: the later one is on top
      requestAnimationFrame(() => requestAnimationFrame(() => cl.remove('rb-handoff')));
    }
    bindViewerInput();
    if (MOBILE && VIEW.stage) bindViewerSwipe(VIEW.stage);
    VIEW.returnToPalette = !!fromPalette;
    VIEW.feed = FEED.on && !fromPalette;
    VIEW.items = items;
    VIEW.index = Math.max(0, Math.min(index, items.length - 1));
    // queryCtx = { tags, nextPid, hasMore } so infinite continues the same search
    // (especially when the viewer was opened from a palette tag search).
    VIEW.query = queryCtx || (SCROLL.enabled ? {
      tags: SCROLL.tags,
      nextPid: SCROLL.nextPid,
      hasMore: SCROLL.hasMore,
      loading: false,
      loadedPages: SCROLL.loadedPages || 0,
    } : null);
    if (VIEW.query && VIEW.query.loadedPages == null) VIEW.query.loadedPages = 0;
    VIEW.open = true;
    VIEW.sfxIdx = undefined;
    VIEW.prevIdx = undefined;
    {
      const o = VIEW.origin;
      VIEW.origin = null;
      const st = VIEW.stage.style;
      st.transition = 'none'; // set the start pose without animating to it
      ['--rb-dx', '--rb-dy', '--rb-s'].forEach((p) => st.removeProperty(p));
      if (o && !moOff()) { st.setProperty('--rb-dx', o.dx + 'px'); st.setProperty('--rb-dy', o.dy + 'px'); st.setProperty('--rb-s', String(o.s)); }
      void VIEW.stage.offsetWidth;
      st.transition = '';
    }
    sfx('viewerOpen');
    document.documentElement.classList.add('rb-viewing');
    VIEW.backdrop.classList.add('open');
    showViewerItem();
    if (settings.showInsults) showInsult();
    syncBack();
  }

  function closeViewer() {
    if (!VIEW.open) return;
    clearTimeout(counterT);
    VIEW.open = false;
    sfx('viewerClose');
    document.documentElement.classList.remove('rb-viewing');
    VIEW.seek = null;
    VIEW.returnToPalette = false;
    VIEW.query = null;
    VIEW.backdrop.classList.remove('rb-info-open');
    VIEW.token++;
    VIEW.backdrop.classList.remove('rb-handoff');
    dropCover(true);
    VIEW.stage.classList.remove('rb-wait');
    killMedia(VIEW.pending);
    VIEW.pending = null;
    if (VIEW.media) VIEW.media.querySelectorAll('video').forEach((v) => v.pause());
    VIEW.backdrop.classList.remove('open');
    setTimeout(() => {
      if (!VIEW.open && VIEW.media) {
        killMedia(VIEW.media);
        VIEW.media = null;
      }
    }, 320);
    syncBack();
  }

  // Back one page: a viewer opened from the palette returns to it with its state intact.
  function leaveViewer() {
    const back = VIEW.returnToPalette;
    closeViewer();
    if (back) openPalette();
  }

  // The nav bar fades after a pause, and comes back on any move or key.
  let counterT = 0;
  function wakeCounter() {
    if (!VIEW.counter) return;
    VIEW.counter.classList.remove('rb-idle');
    clearTimeout(counterT);
    if (!settings.devNavIdle) return;
    counterT = setTimeout(() => {
      if (VIEW.counter && !VIEW.counter.matches(':hover')) VIEW.counter.classList.add('rb-idle');
    }, settings.devNavIdle);
  }

  // Zoom and pan: wheel or + / - / 0 zoom, drag pans, double-click toggles 2.5x on images.
  const zoomEl = () => {
    const m = VIEW.media;
    return !m ? null : m._vp ? m.querySelector('video') : m;
  };
  function applyZoom(animate) {
    const t = zoomEl();
    const z = VIEW.zoom;
    if (!t) return;
    if (z.s <= 1.001) {
      t.style.transform = '';
      t.style.transition = '';
      t.style.cursor = '';
      return;
    }
    t.style.transition = animate ? 'transform .18s var(--rb-ease)' : 'none';
    t.style.transform = 'translate(' + z.x + 'px, ' + z.y + 'px) scale(' + z.s + ')';
    t.style.cursor = z.drag ? 'grabbing' : 'grab';
  }
  function resetZoom() {
    Object.assign(VIEW.zoom, { s: 1, x: 0, y: 0, drag: null });
    applyZoom(false);
  }
  function zoomAt(cx, cy, next) {
    const t = zoomEl();
    const z = VIEW.zoom;
    next = Math.min(6, Math.max(1, next));
    if (!t || next === z.s) return;
    const r = t.getBoundingClientRect();
    // Scaling is about the element centre, so the centre at scale 1 is the current centre minus the pan.
    const px = cx - (r.left + r.width / 2 - z.x);
    const py = cy - (r.top + r.height / 2 - z.y);
    const k = next / z.s;
    z.x = next === 1 ? 0 : px - (px - z.x) * k;
    z.y = next === 1 ? 0 : py - (py - z.y) * k;
    z.s = next;
    applyZoom(true);
  }
  function bindViewerInput() {
    if (VIEW.bound) return;
    VIEW.bound = true;
    const b = VIEW.backdrop;
    const z = VIEW.zoom;
    b.addEventListener('pointermove', (e) => {
      wakeCounter();
      if (!z.drag) return;
      if (Math.hypot(e.clientX - z.drag.x0, e.clientY - z.drag.y0) > 4) z.moved = true;
      z.x = z.drag.tx + e.clientX - z.drag.x0;
      z.y = z.drag.ty + e.clientY - z.drag.y0;
      applyZoom(false);
    });
    b.addEventListener('wheel', (e) => {
      if (!VIEW.open || e.target.closest('.rb-card, .rb-vp-bar')) return;
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, z.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2));
    }, { passive: false });
    b.addEventListener('pointerdown', (e) => {
      z.moved = false;
      const t = zoomEl();
      if (e.button !== 0 || z.s <= 1.001 || !t || e.target !== t) return;
      z.drag = { x0: e.clientX, y0: e.clientY, tx: z.x, ty: z.y };
      t.setPointerCapture(e.pointerId);
      applyZoom(false);
    });
    ['pointerup', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => {
      if (!z.drag) return;
      z.drag = null;
      applyZoom(false);
    }));
    b.addEventListener('dblclick', (e) => {
      const t = zoomEl();
      if (!t || t.tagName !== 'IMG' || e.target !== t) return;
      zoomAt(e.clientX, e.clientY, z.s > 1.01 ? 1 : 2.5);
    });
  }

  async function stepViewer(dir) {
    let n = VIEW.index + dir;
    if (n < 0) return;
    if (n >= VIEW.items.length && VIEW.feed) {
      if (!growFeed()) { await moreFeed(); growFeed(); }
      if (!VIEW.open) return;
      VIEW.items = VIEW.items.concat(visibleItems().filter((t) => !VIEW.items.some((x) => x.id === t.id)));
      n = VIEW.index + dir;
    }
    if (n >= VIEW.items.length) {
      const q = VIEW.query;
      if (!settings.infiniteViewer || !q || !q.hasMore || q.loading) return;
      const max = Number(settings.infiniteMaxPages) || 0;
      if (max > 0 && (q.loadedPages || 0) >= max) {
        q.hasMore = false;
        return;
      }
      q.loading = true;
      try {
        const { items } = await fetchMorePosts(q.tags, q.nextPid);
        if (!items.length) {
          q.hasMore = false;
          return;
        }
        VIEW.items = VIEW.items.concat(items);
        q.nextPid += 50;
        q.loadedPages = (q.loadedPages || 0) + 1;
        q.hasMore = items.length >= 40 && !(max > 0 && q.loadedPages >= max);
        if (SCROLL.enabled && q.tags === SCROLL.tags) {
          SCROLL.nextPid = q.nextPid;
          SCROLL.hasMore = q.hasMore;
          SCROLL.loadedPages = q.loadedPages;
        }
        n = VIEW.index + dir;
        if (n >= VIEW.items.length) return;
      } catch (e) {
        q.hasMore = false;
        return;
      } finally {
        q.loading = false;
      }
    }
    VIEW.index = n;
    showViewerItem();
  }

  function viewerKey(e) {
    pressKey(e.key);
    if (e.key === 'Escape') {
      consume(e);
      leaveViewer();
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      consume(e);
      stepViewer(e.key === 'ArrowRight' ? 1 : -1);
      return;
    }
    wakeCounter();
    const vp = VIEW.media && VIEW.media._vp;
    if (vp) {
      const k = e.key.toLowerCase();
      if (k === ' ' || k === 'k') { consume(e); vp.toggle(); return; }
      if (k === 'j') { consume(e); vp.skip(-15); return; }
      if (k === 'l') { consume(e); vp.skip(15); return; }
      if (k === 'm') { consume(e); vp.mute(); return; }
    }
    if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_' || e.key === '0') {
      consume(e);
      if (e.key === '0') resetZoom();
      else zoomAt(innerWidth / 2, innerHeight / 2, VIEW.zoom.s * (e.key === '+' || e.key === '=' ? 1.25 : 0.8));
      return;
    }
    if (e.key === 'f' || e.key === 'F') { consume(e); toggleCurrentFavorite(); return; }
    if (e.key === 'o' || e.key === 'O') {
      consume(e);
      toggleInfo();
      return;
    }
  }

  /* ==========================================================================
   * browser back (1.62.0): the back gesture, key or button closes what is open before it leaves the page.
   * Each open layer (viewer, its info sheet, palette, palette mode, settings page) has one history entry.
   * The entry is added on the tap that opens the layer: Chrome skips entries added without one.
   * ======================================================================== */
  const BACK = { n: 0, popping: false, timer: 0, leaving: false };

  const infoSheetOpen = () => MOBILE && VIEW.open && VIEW.backdrop.classList.contains('rb-info-open');

  function backDepth() {
    let n = VIEW.open ? 1 : 0;
    if (infoSheetOpen()) n++;
    if (PAL.open || (VIEW.open && VIEW.returnToPalette)) n += 1 + palDepth();
    return n;
  }

  function backStep() {
    if (infoSheetOpen()) toggleInfo();
    else if (VIEW.open) leaveViewer();
    else if (palDepth()) palBack();
    else closePalette();
  }

  // Call after a layer opens or closes.
  function syncBack() {
    if (BACK.popping) return;
    const want = backDepth();
    while (BACK.n < want) {
      // The page behind stays where it is when an entry goes away.
      if (!BACK.n) history.scrollRestoration = 'manual';
      BACK.n++;
      history.pushState({ rbBack: BACK.n }, '');
      history.scrollRestoration = 'auto';
    }
    clearTimeout(BACK.timer);
    // Later, so one layer can replace another, and so it never cancels a link that closes a layer.
    if (BACK.n > want) BACK.timer = setTimeout(dropBack, 60);
  }

  function dropBack() {
    const extra = BACK.n - backDepth();
    if (extra <= 0 || BACK.leaving || BACK.popping) return;
    BACK.popping = true;
    history.go(-extra);
  }

  function setupBack() {
    window.addEventListener('beforeunload', () => { BACK.leaving = true; setTimeout(() => { BACK.leaving = false; }, 3000); });
    window.addEventListener('pageshow', () => { BACK.leaving = false; syncBack(); });
    window.addEventListener('popstate', (e) => {
      BACK.n = (e.state && e.state.rbBack) || 0;
      if (BACK.popping) BACK.popping = false;
      else for (let i = backDepth(); i > BACK.n; i--) backStep();
      syncBack();
      if (!BACK.n) setTimeout(() => { if (!BACK.n) history.scrollRestoration = 'auto'; }, 100);
    });
    // A reload keeps the entries but closes the layers.
    BACK.n = (history.state && history.state.rbBack) || 0;
    syncBack();
  }

  /* ==========================================================================
   * grid: thumbnails stay as the site serves them (no rewrite to .jpeg)
   * ======================================================================== */
  const enhanced = new WeakSet();
  let pressTimer = null;
  let longPressFired = false;
  let cursorEl = null;
  let favOnly = false;
  let hoverMuted = true;

  function isThumbCell(c) {
    return !!c.querySelector('a img');
  }

  function thumbContainers() {
    return [...document.querySelectorAll('.items .col.thumb, span.thumb')].filter(isThumbCell);
  }

  function visibleContainers() {
    return thumbContainers().filter((c) => !c.classList.contains('rb-hidden') && !c.classList.contains('rb-fav-dim'));
  }

  function visibleItems() {
    return visibleContainers().map(readThumb).filter((t) => t.id);
  }

  function openViewerFrom(container) {
    const items = visibleItems();
    const idx = items.findIndex((t) => t.el === container);
    // A hover video that is already playing hands its time to the Viewer.
    const hv = container.querySelector('video.rb-hover');
    if (hv && hv.currentTime > 0 && items[idx]) VIEW.seek = { id: items[idx].id, t: hv.currentTime };
    const r = container.getBoundingClientRect();
    if (r.width) VIEW.origin = { dx: r.left + r.width / 2 - window.innerWidth / 2, dy: r.top + r.height / 2 - window.innerHeight / 2, s: Math.min(0.9, Math.max(0.2, r.width / (window.innerWidth * 0.6))) };
    if (idx >= 0) openViewer(items, idx);
  }

  // Hover playback: webm/mp4 as a muted looping <video>, gifs by swapping the image.
  // The full file URL comes from the post page (cached by resolveFull).
  function setupHoverMedia(c, img) {
    const original = img.getAttribute('src');
    let token = 0;
    c.addEventListener('mouseenter', async () => {
      if (SHAKE.open || c.classList.contains('rb-shake-src')) return;
      const my = ++token;
      const id = readThumb(c).id;
      if (!id) return;
      if (settings.devHoverDelay) {
        await new Promise((ok) => setTimeout(ok, settings.devHoverDelay));
        if (my !== token) return;
      }
      let full;
      try { full = await resolveFull(id); } catch (e) { return; }
      if (my !== token || SHAKE.open) return;
      if (full.kind === 'video') {
        const v = el('video', 'rb-hover');
        v.src = full.url;
        v.muted = hoverMuted;
        v.loop = true;
        v.playsInline = true;
        v.autoplay = true;
        v.addEventListener('playing', () => v.classList.add('on'));
        c.appendChild(v);
      } else if (/\.gif(\?|#|$)/i.test(full.url)) {
        img.src = full.url;
      }
    });
    c.addEventListener('mouseleave', () => {
      token++;
      c.querySelectorAll('video.rb-hover').forEach((v) => v.remove());
      img.src = original;
    });
  }

  /* ---------- shake-to-preview ---------- */
  const SHAKE = {
    open: false,
    t0: 0,
    thumbAr: 0,
    launching: false,
    src: null,
    mini: null,
    layer: null,
    token: 0,
    pressTimer: null,
    launchTimer: null,
    longPress: false,
  };

  const SHAKE_SENS = {
    low:    { path: 140, net: 28, window: 8, windowMs: 380 },
    normal: { path: 100, net: 36, window: 6, windowMs: 320 },
    high:   { path: 70,  net: 44, window: 5, windowMs: 280 },
  };

  // Interface sounds: tiny synthesized tones, no files. Off with the "Sound effects" setting.
  // note = { f: [from Hz, to Hz], t: start offset s, d: length s, g: peak gain, type }
  const SFX = {
    viewerOpen: [{ f: [300, 620], d: .14, g: .12 }],
    viewerClose: [{ f: [540, 240], d: .12, g: .1 }],
    viewerNav: [{ f: [760, 700], d: .04, g: .05, type: 'triangle' }],
    fav: [{ f: [523, 523], d: .09, g: .12 }, { f: [784, 784], t: .08, d: .16, g: .12 }],
    unfav: [{ f: [440, 440], d: .09, g: .1 }, { f: [294, 294], t: .08, d: .16, g: .09 }],
    starOn: [{ f: [880, 880], d: .08, g: .08 }, { f: [1175, 1175], t: .07, d: .08, g: .08 }, { f: [1568, 1568], t: .14, d: .14, g: .07 }],
    starOff: [{ f: [660, 330], d: .2, g: .08 }],
    grab: [{ f: [260, 330], d: .06, g: .07 }],
    drop: [{ f: [200, 120], d: .1, g: .14 }],
    link: [{ f: [600, 900], d: .1, g: .1, type: 'triangle' }, { f: [1200, 1200], t: .09, d: .08, g: .06 }],
    cut: [{ f: [900, 300], d: .12, g: .09, type: 'triangle' }],
    rename: [{ f: [660, 660], d: .07, g: .09 }, { f: [990, 990], t: .07, d: .12, g: .09 }],
    palOpen: [{ f: [420, 520], d: .07, g: .07 }],
    palClose: [{ f: [500, 380], d: .07, g: .06 }],
    error: [{ f: [200, 150], d: .16, g: .1, type: 'triangle' }],
  };
  const sfxLast = {};
  function sfx(name) {
    try {
      if (!settings.sounds || !SFX[name]) return;
      const now = performance.now();
      if (now - (sfxLast[name] || 0) < 40) return;
      sfxLast[name] = now;
      const ctx = audioCtx();
      if (!ctx) return;
      const t0 = ctx.currentTime;
      SFX[name].forEach((n) => {
        const t = t0 + (n.t || 0);
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = n.type || 'sine';
        o.frequency.setValueAtTime(n.f[0], t);
        if (n.f[1] !== n.f[0]) o.frequency.exponentialRampToValueAtTime(n.f[1], t + n.d);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(n.g, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + n.d);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t);
        o.stop(t + n.d + 0.02);
      });
    } catch (e) { /* sound is optional */ }
  }

  function playPop(kind) {
    try { playPopNow(kind); } catch (e) { /* sound must never break the animation */ }
  }
  function playPopNow(kind) {
    if (!settings.shakePopSound) return;
    const ctx = audioCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    if (kind === 'open') {
      osc.frequency.setValueAtTime(380, t);
      osc.frequency.exponentialRampToValueAtTime(620, t + 0.05);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.22, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    } else {
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(240, t + 0.07);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.14, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    }
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  // shortcut: the first click or key press unlocks audio; the pop is silent until then.
  ['pointerdown', 'keydown'].forEach((ev) =>
    window.addEventListener(ev, () => audioCtx(), { once: true, capture: true }));

  function shakeTargetSize(rect, realAr) {
    const k = (Number(settings.devMiniSize) || 100) / 100;
    const maxW = Math.min(Math.min(440, window.innerWidth * 0.42) * k, window.innerWidth * 0.92);
    const maxH = Math.min(Math.min(520, window.innerHeight * 0.7) * k, window.innerHeight * 0.92);
    const ar = realAr || (rect.width / rect.height) || 0.8;
    let w = maxW;
    let h = w / ar;
    if (h > maxH) { h = maxH; w = h * ar; }
    return { w: Math.round(w), h: Math.round(h) };
  }

  function clampMiniPos(w, h, cx, cy) {
    const pad = 16;
    let left = Math.round(cx - w / 2);
    let top = Math.round(cy - h / 2);
    left = Math.max(pad, Math.min(left, window.innerWidth - w - pad));
    top = Math.max(pad, Math.min(top, window.innerHeight - h - pad));
    return { left, top };
  }

  function clearHoverOnThumb(c) {
    if (!c) return;
    c.querySelectorAll('video.rb-hover').forEach((v) => v.remove());
  }

  function closeShakePreview(opts) {
    opts = opts || {};
    if (!SHAKE.open || !SHAKE.mini) return;
    const mini = SHAKE.mini;
    const src = SHAKE.src;
    const token = ++SHAKE.token;
    SHAKE.open = false;
    clearTimeout(SHAKE.pressTimer);
    SHAKE.pressTimer = null;
    SHAKE.longPress = false;
    if (SHAKE._outside) {
      document.removeEventListener('mousedown', SHAKE._outside, true);
      SHAKE._outside = null;
    }
    const launching = SHAKE.launching;
    SHAKE.launching = false;
    clearTimeout(SHAKE.launchTimer);
    if (launching && opts.handoff) {
      // The mini stays where it is, and the Viewer takes it down once it shows the same media.
      VIEW.cover = { node: mini, hq: !!mini.querySelector('.rb-shake-hq') };
      mini.querySelectorAll('video').forEach((v) => { v.muted = true; });
      if (SHAKE.layer) { SHAKE.layer.remove(); SHAKE.layer = null; }
      SHAKE.mini = null;
      if (src) src.classList.remove('rb-shake-src');
      SHAKE.src = null;
      document.removeEventListener('keydown', onShakeKey, true);
      window.removeEventListener('scroll', onShakeScroll, true);
      return;
    }
    mini.classList.add('is-closing');
    mini.classList.remove('is-open', 'is-launch');

    if (src && src.isConnected) {
      const r = src.getBoundingClientRect();
      mini.style.left = r.left + 'px';
      mini.style.top = r.top + 'px';
      mini.style.width = r.width + 'px';
      mini.style.height = r.height + 'px';
      mini.style.borderRadius = '12px';
    } else {
      mini.style.opacity = '0';
    }
    const done = () => {
      if (token !== SHAKE.token) return;
      mini.remove();
      if (SHAKE.layer) { SHAKE.layer.remove(); SHAKE.layer = null; }
      SHAKE.mini = null;
      if (src) src.classList.remove('rb-shake-src');
      SHAKE.src = null;
      document.removeEventListener('keydown', onShakeKey, true);
      window.removeEventListener('scroll', onShakeScroll, true);
    };
    if (!opts.silent) playPop('close');
    if (SHAKE.layer) SHAKE.layer.classList.remove('on');
    if (settings.reduceMotion) done();
    else setTimeout(done, 300);
  }

  // Long-press: the mini grows to the exact box where the Viewer shows the media, then the Viewer takes over under it.
  function launchShakeToViewer(quiet) {
    if (!SHAKE.src || !SHAKE.mini || SHAKE.launching) return;
    SHAKE.launching = true;
    SHAKE.mini.classList.add('is-launch');
    if (SHAKE.layer) SHAKE.layer.classList.add('is-launch');
    if (!quiet) playPop('open');
    growLaunch();
  }

  // Runs again if the real file arrives mid-launch, since its size can differ from the thumbnail's.
  function growLaunch() {
    const src = SHAKE.src;
    const mini = SHAKE.mini;
    const hq = mini.querySelector('.rb-shake-hq');
    const nw = hq && (hq.naturalWidth || hq.videoWidth);
    const nh = hq && (hq.naturalHeight || hq.videoHeight);
    const ar = nw && nh ? nw / nh : SHAKE.thumbAr;
    let w = Math.min(window.innerWidth * 0.9, window.innerHeight * 0.9 * ar);
    if (nw && nh) w = Math.min(w, nw); // the Viewer never enlarges the real file
    const h = w / ar;
    mini.style.left = (window.innerWidth - w) / 2 + 'px';
    mini.style.top = (window.innerHeight - h) / 2 + 'px';
    mini.style.width = w + 'px';
    mini.style.height = h + 'px';
    const mv = mini.querySelector('video.rb-shake-hq');
    const at = mv && mv.currentTime > 0 ? mv.currentTime : SHAKE.t0;
    const sid = readThumb(src).id;
    clearTimeout(SHAKE.launchTimer);
    SHAKE.launchTimer = setTimeout(() => {
      if (!SHAKE.launching) return;
      if (at > 0 && sid) VIEW.seek = { id: sid, t: at };
      openViewerFrom(src);
      if (SHAKE.launching) closeShakePreview({ silent: true }); // viewer did not open
    }, settings.reduceMotion ? 0 : 300);
  }

  // Long-press on a thumb: the same expand animation, straight into the Viewer.
  function launchFromThumb(c) {
    if (!settings.shakePreview || SHAKE.open || settings.reduceMotion) { openViewerFrom(c); return; }
    openShakePreview(c);
    if (!SHAKE.open) { openViewerFrom(c); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => launchShakeToViewer(true)));
  }

  function onShakeKey(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeShakePreview();
    }
  }
  function onShakeScroll() {
    closeShakePreview({ silent: true });
  }

  async function openShakePreview(c) {
    if (!settings.shakePreview || SHAKE.open || VIEW.open || (PAL && PAL.open)) return;
    const info = readThumb(c);
    if (!info.id) return;
    const img = c.querySelector('img');
    if (!img) return;

    // Kill in-thumb hover media so it doesn't fight the mini.
    const hv = c.querySelector('video.rb-hover');
    const t0 = hv && hv.currentTime > 0 ? hv.currentTime : 0;
    SHAKE.t0 = t0;
    SHAKE.thumbAr = (img.naturalWidth / img.naturalHeight) || 0.8; // not the tile's shape: the grid crops
    clearHoverOnThumb(c);

    const rect = c.getBoundingClientRect();
    const { w, h } = shakeTargetSize(rect, SHAKE.thumbAr);
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const pos = clampMiniPos(w, h, cx, cy);

    let layer = SHAKE.layer;
    if (!layer) {
      layer = el('div', 'rb-shake-layer');
      document.body.appendChild(layer);
      SHAKE.layer = layer;
    }
    requestAnimationFrame(() => layer.classList.add('on'));

    const mini = el('div', 'rb-shake-mini');
    mini.style.left = rect.left + 'px';
    mini.style.top = rect.top + 'px';
    mini.style.width = rect.width + 'px';
    mini.style.height = rect.height + 'px';

    // Placeholder = current thumb while HQ loads.
    const ph = el('img', 'rb-shake-ph');
    ph.src = img.currentSrc || img.src;
    ph.draggable = false;
    mini.appendChild(ph);

    const closeBtn = el('button', 'rb-shake-close');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close preview');
    closeBtn.appendChild(iconNode('x', 12));
    closeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeShakePreview();
    });
    mini.appendChild(closeBtn);

    document.body.appendChild(mini);
    SHAKE.mini = mini;
    SHAKE.src = c;
    SHAKE.open = true;
    SHAKE.token++;
    const my = SHAKE.token;
    c.classList.add('rb-shake-src');

    document.addEventListener('keydown', onShakeKey, true);
    window.addEventListener('scroll', onShakeScroll, true);

    // Expand from thumb center → target box.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (my !== SHAKE.token) return;
        mini.style.left = pos.left + 'px';
        mini.style.top = pos.top + 'px';
        mini.style.width = w + 'px';
        mini.style.height = h + 'px';
        mini.classList.add('is-open');
        playPop('open');
      });
    });

    // Long-press on mini → full viewer.
    const armPress = (e) => {
      if (e.button !== 0) return;
      SHAKE.longPress = false;
      clearTimeout(SHAKE.pressTimer);
      SHAKE.pressTimer = setTimeout(() => {
        SHAKE.longPress = true;
        launchShakeToViewer();
      }, 500);
    };
    const cancelPress = () => clearTimeout(SHAKE.pressTimer);
    mini.addEventListener('mousedown', armPress);
    mini.addEventListener('mouseup', cancelPress);
    mini.addEventListener('mouseleave', cancelPress);
    mini.addEventListener('click', (e) => {
      if (SHAKE.longPress) {
        e.preventDefault();
        e.stopPropagation();
        SHAKE.longPress = false;
      }
    }, true);

    // Outside click closes (bound next tick so the opening gesture does not dismiss it).
    const onDown = (e) => {
      if (!SHAKE.mini) return;
      if (SHAKE.mini.contains(e.target)) return;
      closeShakePreview();
    };
    setTimeout(() => {
      if (my !== SHAKE.token) return;
      document.addEventListener('mousedown', onDown, true);
      SHAKE._outside = onDown;
    }, 0);

    // Load HQ.
    try {
      const full = await resolveFull(info.id);
      if (my !== SHAKE.token || !SHAKE.mini) return;
      const swap = (node) => {
        // The thumbnail's shape is only a guess: morph the box to the media's real aspect ratio.
        const nw = node.naturalWidth || node.videoWidth;
        const nh = node.naturalHeight || node.videoHeight;
        if (nw && nh && SHAKE.open && !SHAKE.launching && my === SHAKE.token) {
          const t = shakeTargetSize(rect, nw / nh);
          const np = clampMiniPos(t.w, t.h, cx, cy);
          mini.style.left = np.left + 'px';
          mini.style.top = np.top + 'px';
          mini.style.width = t.w + 'px';
          mini.style.height = t.h + 'px';
        }
        node.classList.add('rb-shake-hq');
        mini.insertBefore(node, closeBtn);
        if (SHAKE.launching) growLaunch();
        requestAnimationFrame(() => node.classList.add('on'));
        setTimeout(() => ph.remove(), 260);
      };
      if (full.kind === 'video') {
        const v = el('video');
        v.src = full.url;
        v.muted = hoverMuted;
        v.loop = true;
        v.playsInline = true;
        v.autoplay = true;
        v.controls = false;
        v.addEventListener('loadedmetadata', () => { if (t0) v.currentTime = t0; }, { once: true });
        v.addEventListener('loadeddata', () => swap(v), { once: true });
      } else {
        const hi = el('img');
        hi.draggable = false;
        hi.addEventListener('load', () => swap(hi), { once: true });
        hi.src = full.url;
      }
    } catch (e) {
      // Keep blurred placeholder on failure.
    }
  }

  function setupShakePreview(c) {
    const pts = [];
    let armed = false;
    let leaveTimer = null;

    const sens = () => SHAKE_SENS[settings.shakeSensitivity] || SHAKE_SENS.normal;

    c.addEventListener('mousemove', (e) => {
      if (!settings.shakePreview || SHAKE.open || VIEW.open) return;
      const now = performance.now();
      pts.push({ x: e.clientX, y: e.clientY, t: now });
      const s = sens();
      while (pts.length && now - pts[0].t > s.windowMs) pts.shift();
      if (pts.length < 4) return;

      let path = 0;
      for (let i = 1; i < pts.length; i++) {
        const dx = pts[i].x - pts[i - 1].x;
        const dy = pts[i].y - pts[i - 1].y;
        path += Math.hypot(dx, dy);
      }
      const net = Math.hypot(pts[pts.length - 1].x - pts[0].x, pts[pts.length - 1].y - pts[0].y);
      // High path length with low net displacement = shake / wiggle.
      if (path >= s.path && net <= s.net) {
        pts.length = 0;
        if (armed) return;
        armed = true;
        openShakePreview(c);
      }
    });
    c.addEventListener('mouseleave', () => {
      pts.length = 0;
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(() => { armed = false; }, 400);
    });
    c.addEventListener('mouseenter', () => {
      clearTimeout(leaveTimer);
      // Re-arm after a short delay so one shake isn't sticky forever.
      if (!SHAKE.open) armed = false;
    });
  }

  function enhanceThumb(c) {
    if (enhanced.has(c)) return;
    enhanced.add(c);
    c.classList.add('rb-thumb');

    const img = c.querySelector('img');
    img.draggable = false;
    img.style.cursor = 'pointer';

    const badge = el('span', 'rb-badge');
    badge.appendChild(iconNode('heart', 13));
    c.appendChild(badge);

    // The native tooltip listed every tag; show only the post ID on hover instead.
    if (img.hasAttribute('title')) {
      img.dataset.rbTags = img.getAttribute('title');
      img.removeAttribute('title');
    }
    markStarTile(c, img);
    const video = isVideoThumb(img);
    const gif = isGifThumb(img);
    if (!MOBILE && (video || gif || /(^|[\s,_])(animated|webm|mp4)([\s,_]|$)/i.test(img.dataset.rbTags || ''))) {
      setupHoverMedia(c, img);
    }
    if (video) {
      const vid = el('span', 'rb-vid');
      vid.appendChild(iconNode('play', 10));
      const mute = el('button', 'rb-vmute');
      mute.type = 'button';
      mute.setAttribute('aria-label', 'Toggle sound');
      mute.appendChild(iconNode(hoverMuted ? 'mute' : 'volume', 12));
      mute.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        hoverMuted = !hoverMuted;
        document.querySelectorAll('video.rb-hover').forEach((v) => { v.muted = hoverMuted; });
        document.querySelectorAll('.rb-vmute').forEach((b) => b.replaceChildren(iconNode(hoverMuted ? 'mute' : 'volume', 12)));
      });
      c.append(vid, mute);
    } else if (gif) {
      const g = el('span', 'rb-gif', 'GIF');
      c.appendChild(g);
    }

    // Mobile: tap opens the viewer; no hold timer, no shake preview.
    if (MOBILE) { mobileThumbTap(c); return; }

    // Hold 500 ms with the left button to open the viewer. Right-click is ignored.
    c.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (SHAKE.open) return;
      longPressFired = false;
      clearTimeout(pressTimer);
      pressTimer = setTimeout(() => {
        longPressFired = true;
        launchFromThumb(c);
      }, 500);
    });
    const cancel = () => clearTimeout(pressTimer);
    c.addEventListener('mouseup', cancel);
    c.addEventListener('mouseleave', cancel);
    c.addEventListener('dragstart', (e) => {
      cancel();
      e.preventDefault();
    });

    // After a long press, swallow the click so the post page does not open.
    const a = c.querySelector('a');
    a.addEventListener('click', (e) => {
      if (longPressFired) {
        e.preventDefault();
        longPressFired = false;
      }
    }, true);

    setupShakePreview(c);
  }

  function refreshBadges() {
    thumbContainers().forEach((c) => {
      c.classList.toggle('rb-fav', isFav(readThumb(c).id));
    });
    if (VIEW.open) refreshStar();
    applyFilter();
  }

  function applyFilter() {
    thumbContainers().forEach((c) => {
      const hide = favOnly && !isFav(readThumb(c).id);
      c.classList.toggle('rb-hidden', hide);
    });
    if (cursorEl && (!cursorEl.isConnected || cursorEl.classList.contains('rb-hidden'))) {
      setCursor(null);
    }
  }

  function setFavOnly(on) {
    favOnly = !!on;
    applyFilter();
  }

  /* ---------- keyboard cursor over the grid ---------- */
  function setCursor(c) {
    if (cursorEl) cursorEl.classList.remove('rb-cursor');
    cursorEl = c || null;
    if (cursorEl) {
      cursorEl.classList.add('rb-cursor');
      cursorEl.scrollIntoView({ block: 'nearest' });
    }
  }

  function moveCursor(dx, dy) {
    const els = visibleContainers();
    if (!els.length) return;
    if (!cursorEl || !els.includes(cursorEl)) {
      setCursor(els[0]);
      return;
    }
    if (dx) {
      const i = els.indexOf(cursorEl);
      setCursor(els[Math.max(0, Math.min(els.length - 1, i + dx))]);
      return;
    }
    // Up/down: nearest cell on the adjacent row, closest horizontally.
    const cur = cursorEl.getBoundingClientRect();
    let best = null;
    let bestScore = Infinity;
    for (const c of els) {
      const r = c.getBoundingClientRect();
      const rowDelta = r.top - cur.top;
      if (dy > 0 ? rowDelta < 4 : rowDelta > -4) continue;
      const score = Math.abs(rowDelta) * 10000 + Math.abs(r.left - cur.left);
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    if (best) setCursor(best);
  }

  function gridKey(e) {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
      consume(e);
      moveCursor(
        k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0,
        k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0
      );
      return;
    }
    if (!cursorEl) return;
    if (k === 'Enter' || k === ' ') {
      consume(e);
      openViewerFrom(cursorEl);
    } else if (k === 'f' || k === 'F') {
      consume(e);
      toggleFavorite(readThumb(cursorEl));
    } else if (k === 'Escape') {
      consume(e);
      setCursor(null);
    }
  }

  /* ---------- scanning (debounced; catches infinite scroll and AJAX pages) ---------- */
  function scanThumbs() {
    thumbContainers().forEach(enhanceThumb);
    refreshBadges();
  }

  let scanTimer = null;
  function onMutations(muts) {
    const hit = muts.some((m) => [...m.addedNodes].some((n) =>
      n.nodeType === 1 && (n.matches('.col.thumb, span.thumb') || n.querySelector('.col.thumb, span.thumb'))
    ));
    if (!hit) return;
    clearTimeout(scanTimer);
    scanTimer = setTimeout(scanThumbs, 200);
  }

  /* ==========================================================================
   * infinite scroll + preload for post lists (grid, then shared by viewer & palette)
   * pid steps of 50, same as the site and favorites sync.
   * ======================================================================== */
  const SCROLL = {
    enabled: false,
    mode: 'posts',      // 'posts' | 'favs'
    loading: false,
    hasMore: true,
    nextPid: 0,
    tags: '',
    uid: '',
    loadedPages: 0,
    pre: null,          // Promise of next page HTML (preload)
    sentinel: null,
    observer: null,
  };

  function isPostListPage() {
    if (FEED.on) return false; // the feed has its own batches
    const p = new URLSearchParams(location.search);
    return (p.get('page') === 'post' && (p.get('s') === 'list' || !p.get('s'))) ||
      !!document.querySelector('.items .col.thumb, .items span.thumb');
  }

  function listUrl(tags, pid) {
    let u = location.origin + '/index.php?page=post&s=list';
    if (tags) u += '&tags=' + queryTokens(tags).map(encodeURIComponent).join('+');
    if (pid) u += '&pid=' + pid;
    return u;
  }

  function favListUrl(uid, pid) {
    let u = location.origin + '/index.php?page=favorites&s=view&id=' + encodeURIComponent(uid);
    if (pid) u += '&pid=' + pid;
    return u;
  }

  function parseThumbsFromHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const host = doc.querySelector('.items') || doc.querySelector('.rb-fav-grid') || doc.body;
    return [...host.querySelectorAll('.col.thumb, span.thumb')].filter((c) => c.querySelector('a img'));
  }

  function fetchListPage(tags, pid) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url: listUrl(tags, pid),
        timeout: 20000,
        onload: (r) => (r.status >= 200 && r.status < 400) ? resolve(r.responseText) : reject(new Error('HTTP ' + r.status)),
        onerror: () => reject(new Error('network error')),
        ontimeout: () => reject(new Error('timed out')),
      });
    });
  }

  function fetchFavListPage(uid, pid) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url: favListUrl(uid, pid),
        timeout: 20000,
        onload: (r) => (r.status >= 200 && r.status < 400) ? resolve(r.responseText) : reject(new Error('HTTP ' + r.status)),
        onerror: () => reject(new Error('network error')),
        ontimeout: () => reject(new Error('timed out')),
      });
    });
  }

  // Shared fetch+parse. Returns { items, nodes } or empty. Does not touch the DOM.
  async function fetchMorePosts(tags, pid) {
    const html = await fetchListPage(tags, pid);
    const nodes = parseThumbsFromHtml(html);
    const items = nodes.map((n) => {
      // Temporary node so readThumb works; not yet in the live document.
      const tmp = document.importNode(n, true);
      return { node: tmp, item: null };
    });
    // We need live-like read; parse from attributes instead for safety.
    const parsed = parseFavPage(html);
    return { nodes: nodes.map((n) => document.importNode(n, true)), items: parsed };
  }

  async function loadNextPage(opts) {
    opts = opts || {};
    if (!SCROLL.enabled || SCROLL.loading || !SCROLL.hasMore) return [];
    const max = Number(settings.infiniteMaxPages) || 0;
    if (max > 0 && (SCROLL.loadedPages || 0) >= max) {
      SCROLL.hasMore = false;
      if (SCROLL.sentinel) SCROLL.sentinel.textContent = 'Page limit reached';
      return [];
    }
    SCROLL.loading = true;
    const pid = SCROLL.nextPid;
    if (SCROLL.sentinel) SCROLL.sentinel.textContent = 'Loading…';
    try {
      let html = null;
      if (SCROLL.pre && SCROLL.pre.pid === pid) {
        html = await SCROLL.pre.promise;
        SCROLL.pre = null;
      }
      if (!html) {
        html = SCROLL.mode === 'favs'
          ? await fetchFavListPage(SCROLL.uid, pid)
          : await fetchListPage(SCROLL.tags, pid);
      }

      let nodes = parseThumbsFromHtml(html);
      // A repeated page means the list has ended.
      if (SCROLL.mode === 'favs') nodes = nodes.filter((n) => { const a = n.querySelector('a[id]'); return !a || !document.getElementById(a.id); });
      if (!nodes.length) {
        SCROLL.hasMore = false;
        return [];
      }
      const grid = SCROLL.mode === 'favs'
        ? document.querySelector('.rb-fav-grid')
        : document.querySelector('.items');
      const sen = SCROLL.sentinel;
      const added = [];
      nodes.forEach((n) => {
        const live = document.importNode(n, true);
        // Favorites pages carry Remove links and <br> noise — clean like enhanceFavPage.
        if (SCROLL.mode === 'favs') {
          live.querySelectorAll('br').forEach((b) => b.remove());
          const rm = [...live.querySelectorAll('a')].find((a) =>
            /s=delete/.test((a.getAttribute('href') || '') + ' ' + (a.getAttribute('onclick') || '')));
          if (rm) {
            rm.classList.add('rb-fav-remove');
            rm.setAttribute('aria-label', 'Remove from favorites');
            rm.replaceChildren(iconNode('x', 12));
          }
        }
        if (grid) {
          if (sen && sen.parentNode === grid) grid.insertBefore(live, sen);
          else grid.appendChild(live);
        }
        enhanceThumb(live);
        added.push(readThumb(live));
      });
      if (grid && sen) grid.appendChild(sen);

      refreshBadges();
      SCROLL.nextPid = pid + 50;
      SCROLL.loadedPages = (SCROLL.loadedPages || 0) + 1;
      if (max > 0 && SCROLL.loadedPages >= max) SCROLL.hasMore = false;
      if (SCROLL.hasMore) {
        const next = SCROLL.nextPid;
        SCROLL.pre = {
          pid: next,
          promise: (SCROLL.mode === 'favs'
            ? fetchFavListPage(SCROLL.uid, next)
            : fetchListPage(SCROLL.tags, next)).catch(() => null),
        };
      }
      // Observed again, so it fires again if the new rows did not push it out of reach (a big screen, a short page).
      if (SCROLL.hasMore && sen && SCROLL.observer) { SCROLL.observer.unobserve(sen); SCROLL.observer.observe(sen); }
      if (!opts.silent) showToast('Loaded ' + added.length + ' more posts.', 'neutral');
      return added.filter((t) => t.id);
    } catch (e) {
      showToast('Could not load more posts: ' + e.message, 'error');
      return [];
    } finally {
      SCROLL.loading = false;
      if (SCROLL.sentinel) {
        SCROLL.sentinel.textContent = SCROLL.hasMore ? '' : ((Number(settings.infiniteMaxPages) || 0) > 0 && (SCROLL.loadedPages || 0) >= (Number(settings.infiniteMaxPages) || 0) ? 'Page limit reached' : 'End of results');
      }
    }
  }

  function setupInfiniteScroll() {
    const onList = settings.siteTheme && settings.infiniteSite && isPostListPage();
    const onFavs = settings.siteTheme && settings.infiniteSite && isFavoritesPage();
    if (!onList && !onFavs) {
      SCROLL.enabled = false;
      if (SCROLL.observer) { SCROLL.observer.disconnect(); SCROLL.observer = null; }
      const old = document.getElementById('rb-scroll-sentinel');
      if (old) old.remove();
      return;
    }

    const p = new URLSearchParams(location.search);
    const pid = parseInt(p.get('pid') || '0', 10) || 0;
    SCROLL.enabled = true;
    SCROLL.mode = onFavs ? 'favs' : 'posts';
    SCROLL.tags = onFavs ? '' : (p.get('tags') || '');
    SCROLL.uid = onFavs ? (p.get('id') || getFavUserId() || '') : '';
    SCROLL.nextPid = pid + 50;
    SCROLL.hasMore = true;
    SCROLL.loading = false;
    SCROLL.loadedPages = 0;
    SCROLL.pre = null;

    const grid = onFavs
      ? document.querySelector('.rb-fav-grid')
      : document.querySelector('.items');
    if (!grid) return;
    if (onFavs && !SCROLL.uid) return;

    let sen = document.getElementById('rb-scroll-sentinel');
    if (!sen) {
      sen = el('div', null);
      sen.id = 'rb-scroll-sentinel';
      sen.style.cssText = 'grid-column:1/-1;height:48px;display:flex;align-items:center;justify-content:center;color:var(--rb-text-4);font-size:12px;pointer-events:none;';
      grid.appendChild(sen);
    } else {
      grid.appendChild(sen);
    }
    SCROLL.sentinel = sen;

    if (SCROLL.observer) SCROLL.observer.disconnect();
    const margin = Math.max(200, Number(settings.infinitePreloadPx) || 800);
    SCROLL.observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) loadNextPage({ silent: true });
    }, { root: null, rootMargin: margin + 'px 0px', threshold: 0 });
    SCROLL.observer.observe(sen);

    SCROLL.pre = {
      pid: SCROLL.nextPid,
      promise: (onFavs
        ? fetchFavListPage(SCROLL.uid, SCROLL.nextPid)
        : fetchListPage(SCROLL.tags, SCROLL.nextPid)).catch(() => null),
    };
  }


  /* ==========================================================================
   * personal feed (1.59.0): replaces the bare home page (realbooru.com/).
   * A batch comes from a few tag searches picked from your constellations, stars and favorites, minus what you have
   * already seen. The listing only carries part of each post's tags, so the rest is read from the post pages in the
   * background. That only reorders posts you have not reached yet: nothing moves under the pointer.
   * ======================================================================== */
  const FEED_KEY = 'rb_feed';           // { at, round, full, deep: { query: pid }, src: [...], items: [...] }
  const FEED_SEEN = 'rb_feed_seen';     // post ids, oldest first
  const FEED_LESS = 'rb_feed_less';     // tags to keep out
  const FEED_OFF = 'rb_feed_off';       // source ids switched off
  const FEED_ON = 'rb_feed_on';         // source ids you picked: in every batch
  const FEED_ADD = 'rb_feed_add';       // searches you typed in as sources
  const FEED_MAX_AGE = 6 * 60 * 60 * 1000;
  const FEED_SIZE = 60, FEED_STEP = 20, FEED_AUTO = 7, FEED_IDLE = 8;
  const FEED_ICO = { con: 'constellation', star: 'star', fav: 'heart', new: 'compass', add: 'search', pin: 'pin', old: 'search' };
  const FEED = { on: false, busy: false, failed: false, reading: false, batch: null, shown: FEED_STEP, menu: null, cells: new Map(), ui: null, got: new Set(), loading: new Set(), more: false, hints: [], next: null, pages: new Map(), dry: false, stuck: false, plan: [], popular: null };
  const feedNice = (t) => String(t).replace(/_/g, ' ');

  function isHomePage() {
    return /^\/(index\.php)?$/.test(location.pathname) && !new URLSearchParams(location.search).get('page');
  }

  function feedList(k) {
    try { const v = jparse(GM_getValue(k, '[]')); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch (e) { return []; }
  }
  function setFeedList(k, v) { FEED.dry = false; GM_setValue(k, jstr(v)); cloudTouch(); }

  /* ---------- seen posts ---------- */
  let feedSeenNew = new Set();
  let feedSeenT = 0;
  let feedSeenAll = null;
  function feedSeen() { return feedSeenAll || (feedSeenAll = new Set(feedList(FEED_SEEN))); }
  function saveFeedSeen() {
    clearTimeout(feedSeenT);
    if (!feedSeenNew.size) return;
    const old = feedList(FEED_SEEN).filter((x) => !feedSeenNew.has(x)); // read again: another tab may have added some
    GM_setValue(FEED_SEEN, jstr([...old, ...feedSeenNew].slice(-6000)));
    feedSeenNew = new Set();
  }
  function markFeedSeen(id) {
    id = String(id || '');
    if (!settings.homeFeed || !id || feedSeen().has(id)) return;
    feedSeen().add(id);
    feedSeenNew.add(id);
    clearTimeout(feedSeenT);
    feedSeenT = setTimeout(saveFeedSeen, 800);
  }

  /* ---------- taste: how many favorites carry each tag ---------- */
  let feedCountsFor = null;
  let feedCountsMap = new Map();
  function feedCounts() {
    if (feedCountsFor === FAVS.items) return feedCountsMap;
    feedCountsFor = FAVS.items;
    feedCountsMap = new Map();
    FAVS.items.forEach((r) => new Set(favTagList(r)).forEach((t) => { if (!TASTE_SKIP.has(t)) feedCountsMap.set(t, (feedCountsMap.get(t) || 0) + 1); }));
    return feedCountsMap;
  }
  const feedTags = (it) => (it.f && it.f.length ? it.f : tagList(it.t)).filter((t) => !TASTE_SKIP.has(t));

  // Every source there is right now, best first within each kind.
  // con: constellations, star: lone stars, fav: favorite tags, new: off your path, add/pin/old: typed, pinned and recent searches.
  function feedSources() {
    const counts = feedCounts(), N = FAVS.items.length || 1, less = new Set(feedList(FEED_LESS));
    const by = (a, b) => (counts.get(b) || 0) - (counts.get(a) || 0);
    const names = starNames(), links = starLinks().map((k) => k.split('|'));
    const out = { con: [], star: [], fav: [], new: [], add: [], pin: [], old: [] };
    const linked = new Set();
    constellations().forEach((g) => {
      g.forEach((t) => linked.add(t));
      const m = g.filter((t) => !less.has(t)).sort(by);
      if (!m.length) return;
      const named = g.find((t) => names[t]);
      out.con.push({
        id: 'con:' + g.slice().sort()[0], kind: 'con', tags: g,
        name: named ? names[named] : g.slice().sort(by).slice(0, 2).map(feedNice).join(' & '),
        qs: links.filter(([a, b]) => m.includes(a) && m.includes(b)).map((p) => p.join(' ')), alt: m[0],
      });
    });
    const one = (kind, t) => ({ id: kind + ':' + t, kind, tags: [t], name: feedNice(t), qs: [t], alt: t });
    const stars = starTags(), starred = new Set(stars);
    out.star = stars.filter((t) => !linked.has(t) && !less.has(t)).sort(by).map((t) => one('star', t));
    const rest = [...counts].filter(([t]) => !starred.has(t) && !less.has(t)).sort((a, b) => b[1] - a[1]);
    // A tag on most of your favorites says nothing about you, so it is no use as a search.
    const top = rest.filter(([, n]) => n >= 3 && n / N <= 0.6).slice(0, 40).map(([t]) => t);
    out.fav = top.map((t) => one('fav', t));
    const searched = new Set(getSearchHistory().flatMap(queryTokens));
    const far = rest.filter(([t, n]) => n >= 2 && n / N <= 0.15 && !top.includes(t) && !searched.has(t)).slice(0, 24).map(([t]) => t);
    if (far.length) out.new = [{ id: 'new', kind: 'new', tags: [], name: 'Off your path', qs: far, alt: '' }];
    const taken = new Set([...out.star, ...out.fav].map((s) => s.alt));
    const search = (kind, list) => {
      out[kind] = list.map((q) => queryTokens(q).join(' ')).filter((q) => q && !less.has(q) && !taken.has(q) && taken.add(q))
        .map((q) => ({ id: kind + ':' + q, kind, tags: queryTokens(q).filter((t) => t[0] !== '-'), name: feedNice(q), qs: [q], alt: q }));
    };
    search('add', feedList(FEED_ADD));
    search('pin', getPins());
    search('old', getSearchHistory().slice(0, 10));
    return out;
  }

  // The sources you picked, then others in turn up to seven, and one wild card.
  function planFeed(round) {
    const all = feedSources(), off = new Set(feedList(FEED_OFF)), on = new Set(feedList(FEED_ON));
    const flat = Object.values(all).flat().filter((s) => !off.has(s.id));
    const mine = flat.filter((s) => s.kind === 'add' || (on.has(s.id) && s.kind !== 'new')).slice(0, 20);
    const turn = (list) => { const l = list.filter((s) => !off.has(s.id) && !mine.includes(s)); const k = l.length ? round % l.length : 0; return [...l.slice(k), ...l.slice(0, k)]; };
    const con = turn(all.con), star = turn(all.star), fav = turn(all.fav.slice(0, 10));
    const pick = [...con.splice(0, 3), ...star.splice(0, 2), ...fav.splice(0, 2)];
    pick.push(...[...con, ...star, ...fav].slice(0, FEED_AUTO - pick.length));
    const order = Object.keys(all);
    const plan = [...mine, ...pick.slice(0, Math.max(0, FEED_AUTO - mine.length))].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
    return [...plan, ...flat.filter((s) => s.kind === 'new')].map((s) => feedPlan(s, round));
  }
  // The searches to try for a source, in order, until one has enough new posts.
  function feedPlan(s, round) {
    const n = s.qs.length, k = n ? round % n : 0;
    const qs = s.kind === 'new' ? mapN(Math.min(3, n), (i) => s.qs[(round * 3 + i) % n]) : [n ? s.qs[k] : s.alt, s.alt];
    return { id: s.id, kind: s.kind, name: s.name, tags: s.tags, qs: [...new Set(qs)] };
  }

  function parseFeedPage(html) {
    return parseThumbsFromHtml(html).map(readThumb).filter((r) => r.id && r.thumb)
      .map((r) => ({ id: String(r.id), u: new URL(r.thumb, location.origin).href, t: r.tags, v: r.video ? 1 : 0 }));
  }

  // Best match first inside each source, then one from each in turn. The wild card gets every seventh place.
  function orderFeed(items, src) {
    const counts = feedCounts(), N = FAVS.items.length || 1, stars = starSet();
    const lists = new Map(items.map((it) => [it, feedTags(it)]));
    const df = new Map();
    lists.forEach((l) => l.forEach((t) => df.set(t, (df.get(t) || 0) + 1)));
    const score = new Map(items.map((it) => {
      const l = lists.get(it);
      const s = l.reduce((a, t) => a + ((counts.get(t) || 0) / N + (stars.has(t) ? 0.35 : 0)) * Math.log(1 + items.length / df.get(t)), 0);
      return [it, s / Math.sqrt(l.length + 4)];
    }));
    const queue = (id) => items.filter((it) => it.s === id).sort((a, b) => score.get(b) - score.get(a));
    const main = src.filter((s) => s.kind !== 'new').map((s) => queue(s.id));
    const wild = src.filter((s) => s.kind === 'new').flatMap((s) => queue(s.id));
    const out = [];
    let i = 0;
    while (out.length < items.length) {
      if (wild.length && (out.length % 7 === 6 || !main.some((q) => q.length))) { out.push(wild.shift()); continue; }
      if (!main.some((q) => q.length)) break;
      while (!main[i % main.length].length) i++;
      out.push(main[i++ % main.length].shift());
    }
    return out;
  }

  async function feedPool(jobs, n, fn) {
    let next = 0;
    await Promise.all(mapN(Math.max(1, Math.min(n, jobs.length)), async () => { while (next < jobs.length) await fn(jobs[next++]); }));
  }

  function loadFeed() {
    try { const b = jparse(GM_getValue(FEED_KEY, 'null')); return b && Array.isArray(b.items) && Array.isArray(b.src) ? b : null; } catch (e) { return null; }
  }
  // A long session keeps its last posts only.
  function saveFeed() { GM_setValue(FEED_KEY, jstr(Object.assign({}, FEED.batch, { items: FEED.batch.items.slice(-400) }))); }

  // One listing page. Kept until the next refresh, since a source comes up again with most of its page unused.
  async function feedPage(q, pid) {
    const key = pid + ' ' + q;
    if (!FEED.pages.has(key)) FEED.pages.set(key, parseFeedPage(await fetchListPage(q, pid)));
    return FEED.pages.get(key);
  }

  // The unseen posts of one source, by post id. With `have` (the ids already in the feed) it carries on from the last page it read.
  async function fetchFeedSource(s, deep, have) {
    const less = feedList(FEED_LESS), mine = new Map();
    const no = less.slice(0, 3).map((t) => ' -' + t).join('');
    const take = (rows) => rows.forEach((r) => {
      if ((have && have.has(r.id)) || feedSeen().has(r.id) || isFav(r.id) || feedTags(r).some((t) => less.includes(t))) return;
      mine.set(r.id, Object.assign({}, r, { s: s.id }));
    });
    let q = '', rows = [];
    const older = async (pid) => {
      rows = await feedPage(q, pid);
      take(rows);
      if (rows.length) deep[q] = pid + 50; else delete deep[q];
    };
    for (const x of s.qs) {
      q = x + no;
      if (have && deep[q]) await older(deep[q]);
      else { rows = await feedPage(q, 0); take(rows); }
      if (mine.size >= 8) return mine;
    }
    // Nothing much new: go one page further back than last time.
    if (rows.length >= 40) await older(deep[q] || 50);
    return mine;
  }
  const feedSrcRow = ({ id, kind, name, tags }) => ({ id, kind, name, tags });

  async function buildFeed() {
    if (FEED.busy) return;
    const old = FEED.batch;
    const round = old ? (old.round || 0) + 1 : 0;
    const deep = Object.assign({}, old && old.deep);
    const src = planFeed(round), found = new Map();
    Object.assign(FEED, { busy: true, failed: false, dry: false, stuck: false, menu: null, plan: src, got: new Set(), pages: new Map() });
    renderFeed();
    let fails = 0;
    await feedPool(src, 3, async (s) => {
      try { (await fetchFeedSource(s, deep)).forEach((r, id) => { if (!found.has(id)) found.set(id, r); }); } catch (e) { fails++; }
      FEED.got.add(s.id);
      paintFeedSide();
    });
    FEED.busy = false;
    if (src.length && fails === src.length) {
      FEED.failed = true;
      renderFeed();
      showToast('Could not reach Realbooru to build your feed.', 'error');
      return;
    }
    const items = orderFeed([...found.values()], src).slice(0, Math.max(FEED_SIZE, src.length * 8));
    FEED.batch = { at: Date.now(), round, full: false, deep, src: src.map(feedSrcRow), items };
    FEED.shown = FEED_STEP;
    FEED.cells = new Map();
    saveFeed();
    renderFeed();
    readFeedTags();
  }

  // The next stretch of the feed: the next sources in turn, further back in the ones already used.
  function moreFeed() {
    if (!FEED.next) FEED.next = extendFeed().finally(() => { FEED.next = null; renderFeed(); });
    return FEED.next;
  }
  async function extendFeed() {
    const b = FEED.batch;
    if (!b || FEED.busy || FEED.dry || FEED.stuck) return;
    // Three rounds with nothing new in any source is the end.
    for (let i = 0; i < 3; i++) {
      b.round++;
      const src = planFeed(b.round), found = new Map(), have = new Set(b.items.map((it) => it.id));
      let fails = 0;
      await feedPool(src, 3, async (s) => {
        try { (await fetchFeedSource(s, b.deep, have)).forEach((r, id) => { if (!found.has(id)) found.set(id, r); }); } catch (e) { fails++; }
      });
      if (FEED.batch !== b) return;
      if (src.length && fails === src.length) { FEED.stuck = true; return; }
      const now = new Set(b.items.map((it) => it.id)); // a source may have been added meanwhile
      const items = orderFeed([...found.values()].filter((r) => !now.has(r.id)), src).slice(0, FEED_SIZE);
      if (!items.length) continue;
      b.src.push(...src.filter((s) => !b.src.some((x) => x.id === s.id)).map(feedSrcRow));
      b.items.push(...items);
      b.full = false;
      saveFeed();
      readFeedTags();
      return;
    }
    FEED.dry = true;
  }

  // Puts a source into the feed now, with its posts first.
  async function addFeedSource(s) {
    const b = FEED.batch;
    if (!b || FEED.busy || FEED.loading.has(s.id)) return;
    const keep = (k, on) => { const l = feedList(k).filter((x) => x !== s.id); setFeedList(k, on ? [...l, s.id] : l); };
    keep(FEED_OFF, false);
    keep(FEED_ON, true);
    if (feedLive().some((it) => it.s === s.id)) { renderFeed(); return; }
    FEED.loading.add(s.id);
    paintFeedSide();
    try {
      const got = await fetchFeedSource(feedPlan(s, b.round), b.deep, new Set(b.items.map((it) => it.id)));
      if (FEED.batch !== b) return;
      const have = new Set(b.items.map((it) => it.id));
      const fresh = orderFeed([...got.values()].filter((r) => !have.has(r.id)), [s]).slice(0, 12);
      if (!fresh.length) { showToast('Nothing new in ' + s.name + '.', 'neutral'); return; }
      b.src = [...b.src.filter((x) => x.id !== s.id), feedSrcRow(s)];
      b.items = [...fresh, ...b.items];
      b.full = false;
      FEED.shown += fresh.length;
      FEED.menu = null;
      saveFeed();
      window.scrollTo({ top: 0 });
      readFeedTags();
    } catch (e) {
      showToast('Could not reach Realbooru.', 'error');
    } finally {
      FEED.loading.delete(s.id);
      renderFeed();
    }
  }
  function dropFeedSource(s) {
    setFeedList(FEED_ON, feedList(FEED_ON).filter((x) => x !== s.id));
    if (s.kind === 'add') setFeedList(FEED_ADD, feedList(FEED_ADD).filter((q) => 'add:' + q !== s.id));
    setFeedList(FEED_OFF, [...feedList(FEED_OFF).filter((x) => x !== s.id), s.id]);
    FEED.menu = null;
    renderFeed();
  }
  function typeFeedSource(text) {
    const q = queryTokens(text.toLowerCase()).join(' ');
    if (!q) return;
    const find = () => Object.values(feedSources()).flat().find((s) => s.qs.length === 1 && s.qs[0] === q);
    if (feedList(FEED_LESS).includes(q)) setFeedLess(q, false);
    if (!find()) setFeedList(FEED_ADD, [...feedList(FEED_ADD), q]);
    addFeedSource(find());
  }

  // Read the whole tag list of each post, then sort what is still below the fold by it.
  async function readFeedTags() {
    const b = FEED.batch;
    if (!b || b.full || FEED.reading) return;
    FEED.reading = true;
    let streak = 0;
    let n = 0;
    await feedPool(b.items.filter((it) => !it.f), settings.devScanThreads, async (it) => {
      if (FEED.batch !== b || streak >= 5) return;
      try {
        const d = await fetchPostDetails(it.id);
        it.f = d.tags.map((t) => canonTag(t.name));
        streak = 0;
        if (++n % 10 === 0 && FEED.batch === b) saveFeed();
      } catch (e) { streak++; }
      await new Promise((ok) => setTimeout(ok, 150));
    });
    FEED.reading = false;
    // A new batch or a new source came in meanwhile.
    if (FEED.batch !== b || (streak < 5 && b.items.some((it) => !it.f))) { readFeedTags(); return; }
    if (streak < 5) {
      const fixed = new Set(feedLive().slice(0, FEED.shown));
      const head = b.items.filter((it) => fixed.has(it));
      b.items = [...head, ...orderFeed(b.items.filter((it) => !fixed.has(it)), b.src)];
      b.full = true;
    }
    saveFeed();
    renderFeed();
  }

  /* ---------- what is on screen ---------- */
  function feedLive() {
    if (!FEED.batch) return [];
    const off = new Set(feedList(FEED_OFF)), less = new Set(feedList(FEED_LESS));
    return FEED.batch.items.filter((it) => !it.h && !off.has(it.s) && !feedTags(it).some((t) => less.has(t)));
  }

  function setFeedLess(tag, on) {
    const list = feedList(FEED_LESS).filter((t) => t !== tag);
    setFeedList(FEED_LESS, on ? [...list, tag] : list);
    FEED.menu = null;
    renderFeed();
  }
  function feedLess(tag) {
    const before = feedLive().length;
    setFeedLess(tag, true);
    const n = before - feedLive().length;
    showToast('Less ' + feedNice(tag) + '. ' + n + (n === 1 ? ' post' : ' posts') + ' out.', 'neutral', { undo: () => setFeedLess(tag, false) });
  }
  function hideFeedPost(it) {
    const set = (h) => { if (h) it.h = 1; else delete it.h; FEED.menu = null; saveFeed(); renderFeed(); };
    markFeedSeen(it.id);
    set(true);
    showToast('Gone.', 'neutral', { undo: () => set(false) });
  }

  // The tags that got a post here: its source first, then the ones you favorite most.
  // Tags on nearly every favorite go last, since they are on nearly every post too.
  function feedWhyTags(it, max) {
    const counts = feedCounts(), src = FEED.batch.src.find((s) => s.id === it.s);
    const N = FAVS.items.length || 1;
    const rank = (t) => { const n = counts.get(t) || 0; return (src && src.tags.includes(t) ? 1e6 : 0) + (isStarTag(t) ? 1e5 : 0) + (n / N > 0.6 ? 0.5 : n); };
    return [...new Set(feedTags(it))].map((t) => [t, rank(t)]).sort((a, b) => b[1] - a[1]).slice(0, max).map(([t]) => t);
  }

  function feedButton(cls, label, text, run) {
    const b = el('button', cls, text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); run(e); });
    return b;
  }

  function feedMenu(it, max) {
    const box = el('div', 'rb-feed-menu');
    const head = el('div', 'rb-feed-menu-h');
    const x = feedButton('rb-feed-ib', 'Cancel', null, () => { FEED.menu = null; renderFeed(); });
    x.appendChild(iconNode('x', 12));
    head.append(el('span', 'rb-taste-h', 'Less of'), x);
    const tags = el('div', 'rb-feed-menu-tags');
    feedWhyTags(it, max).forEach((t) => tags.appendChild(feedButton('rb-feed-chip', null, feedNice(t), () => feedLess(t))));
    box.append(head, tags, feedButton('rb-feed-chip rb-feed-one', null, 'Just this post', () => hideFeedPost(it)));
    // The tile below listens for holds and shakes.
    ['mousedown', 'mousemove', 'pointerdown'].forEach((ev) => box.addEventListener(ev, (e) => e.stopPropagation()));
    return box;
  }

  function feedCell(it) {
    const c = el('div', 'col thumb rb-feed-in');
    c.id = 's' + it.id;
    c.addEventListener('animationend', (e) => { if (e.target === c) c.classList.remove('rb-feed-in'); });
    const a = el('a');
    a.href = postPageUrl(it.id);
    const img = el('img');
    img.alt = 'Post ' + it.id;
    img.src = it.u;
    img.title = it.t;
    if (it.v) img.style.border = '3px solid #0000ff'; // the site's own mark for a video
    a.appendChild(img);
    c.appendChild(a);
    enhanceThumb(c);
    const src = FEED.batch.src.find((s) => s.id === it.s);
    const ask = () => { FEED.menu = it.id; renderFeed(); };
    const why = MOBILE ? feedButton('rb-why', 'Less of this', null, ask) : el('span', 'rb-why');
    why.append(iconNode(FEED_ICO[src.kind], 13), el('span', null, src.name));
    c.appendChild(why);
    if (!MOBILE) {
      const less = feedButton('rb-feed-ib rb-feed-less', 'Less of this', null, ask);
      less.appendChild(iconNode('minus', 13));
      less.addEventListener('mousedown', (e) => e.stopPropagation());
      c.appendChild(less);
    }
    if (FEED.eye) FEED.eye.observe(c);
    return c;
  }

  function feedSrcButton(s, cls, end, run) {
    const b = feedButton('rb-feed-src' + cls, null, null, run);
    b.append(iconNode(FEED_ICO[s.kind], 14), el('span', 'rb-feed-src-n', s.name), end);
    return b;
  }

  function paintFeedSide() {
    const u = FEED.ui, off = new Set(feedList(FEED_OFF)), less = feedList(FEED_LESS);
    const src = FEED.busy ? FEED.plan : FEED.batch ? FEED.batch.src : [];
    const count = new Map();
    if (!FEED.busy) feedLive().forEach((it) => count.set(it.s, (count.get(it.s) || 0) + 1));
    const on = src.filter((s) => FEED.busy || count.has(s.id));
    u.made.replaceChildren(el('div', 'rb-taste-h', 'Made from'), ...on.map((s) => {
      const b = feedSrcButton(s, FEED.busy && !FEED.got.has(s.id) ? ' wait' : '', el('span', 'rb-tcount', FEED.busy ? '' : String(count.get(s.id))), () => { if (!FEED.busy) dropFeedSource(s); });
      b.setAttribute('aria-pressed', 'true');
      return b;
    }));
    u.made.hidden = !on.length;

    // Everything else that could go in. Typing filters it, and brings in the site's own tag suggestions.
    const typed = u.input.value.trim().toLowerCase(), used = new Set(on.map((s) => s.id));
    let idle = Object.values(feedSources()).flat().filter((s) => !used.has(s.id));
    if (typed) {
      idle = idle.filter((s) => s.name.toLowerCase().includes(feedNice(typed)));
      const known = new Set([...idle, ...on].map((s) => s.name));
      idle.push(...FEED.hints.filter((t) => !known.has(feedNice(t))).map((t) => ({ id: 'add:' + t, kind: 'add', name: feedNice(t), typed: t })));
    }
    const show = FEED.more || typed ? idle : idle.slice(0, FEED_IDLE);
    u.idle.replaceChildren(...show.map((s) => {
      const b = feedSrcButton(s, ' idle' + (FEED.loading.has(s.id) ? ' wait' : ''), iconNode('plus', 13), () => {
        if (FEED.busy) return;
        if (typed) { u.input.value = ''; FEED.hints = []; }
        if (s.typed) typeFeedSource(s.typed); else addFeedSource(s);
        paintFeedSide();
      });
      b.setAttribute('aria-pressed', 'false');
      return b;
    }));
    if (!typed && idle.length > FEED_IDLE) {
      u.idle.appendChild(feedButton('rb-feed-more', null, FEED.more ? 'Show less' : 'Show all ' + idle.length, () => { FEED.more = !FEED.more; paintFeedSide(); }));
    }

    const row = el('div', 'rb-feed-chips');
    less.forEach((t) => {
      const b = feedButton('rb-feed-chip', 'Allow ' + feedNice(t) + ' again', feedNice(t), () => setFeedLess(t, false));
      b.appendChild(iconNode('x', 11));
      row.appendChild(b);
    });
    u.less.replaceChildren(el('div', 'rb-taste-h', 'Less of'), row);
    u.less.hidden = !less.length;
    u.side.style.display = FEED.batch || FEED.busy ? '' : 'none';
  }

  function buildFeedSide(u) {
    ['made', 'pick', 'less'].forEach((k) => { u[k] = el('div', 'rb-feed-box'); });
    u.idle = el('div');
    u.input = el('input', 'rb-feed-add');
    Object.assign(u.input, { type: 'text', placeholder: 'Any tag…', autocomplete: 'off', spellcheck: false });
    u.input.setAttribute('aria-label', 'Add any tag as a source');
    let timer = 0;
    u.input.addEventListener('input', () => {
      const term = u.input.value.trim().toLowerCase();
      clearTimeout(timer);
      FEED.hints = [];
      paintFeedSide();
      if (term.length < 2 || /\s/.test(term)) return;
      timer = setTimeout(() => fetchSuggest(term).then((list) => { if (u.input.value.trim().toLowerCase() === term) { FEED.hints = list; paintFeedSide(); } }).catch(() => {}), 250);
    });
    u.input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || FEED.busy || !u.input.value.trim()) return;
      e.preventDefault();
      clearTimeout(timer);
      const text = u.input.value;
      u.input.value = '';
      FEED.hints = [];
      typeFeedSource(text);
      paintFeedSide();
    });
    u.pick.append(el('div', 'rb-taste-h', 'Add more'), u.input, u.idle);
    u.side.append(u.made, u.pick, u.less);
  }

  function feedNote(title, ...buttons) {
    const n = el('div', 'rb-feed-note');
    const row = el('div', 'rb-feed-note-b');
    row.append(...buttons);
    n.append(el('div', 'rb-feed-note-t', title), row);
    return n;
  }
  // No stars and no favorites to read: offer the most used tags of the newest posts.
  function renderFeedStart() {
    const u = FEED.ui, stars = new Set(starTags()), left = Math.max(0, 3 - stars.size);
    const wrap = el('div', 'rb-feed-start');
    wrap.appendChild(el('h1', 'rb-feed-h', "Star three tags. We'll take it from there."));
    const chips = el('div', 'rb-feed-chips');
    [...new Set([...stars, ...(FEED.popular || [])])].forEach((t) => {
      const b = feedButton('rb-feed-chip big' + (stars.has(t) ? ' on' : ''), null, null, () => toggleStarTag(t));
      b.setAttribute('aria-pressed', String(stars.has(t)));
      b.append(iconNode('star', 14), el('span', null, feedNice(t)));
      chips.appendChild(b);
    });
    const foot = el('div', 'rb-feed-note-b');
    foot.appendChild(left ? el('span', 'rb-feed-left', left + ' to go') : feedButton('rb-feed-pill main', null, 'Build my feed', () => { FEED.start = false; buildFeed(); }));
    if (getFavUserId()) foot.appendChild(feedButton('rb-feed-pill', null, 'Use my favorites', () => syncSiteFavorites().then(() => { if (feedReady()) { FEED.start = false; buildFeed(); } })));
    wrap.append(chips, foot);
    u.main.replaceChildren(wrap);
    u.side.style.display = 'none';
    if (FEED.popular) return;
    FEED.popular = [];
    fetchListPage('', 0).then((html) => {
      const n = new Map();
      parseFeedPage(html).forEach((r) => tagList(r.t).forEach((t) => { if (!TASTE_SKIP.has(t)) n.set(t, (n.get(t) || 0) + 1); }));
      FEED.popular = [...n].sort((a, b) => b[1] - a[1]).slice(0, 18).map(([t]) => t);
      if (FEED.start) renderFeed();
    }).catch(() => { FEED.popular = null; showToast('Could not load tags. Reload to try again.', 'error'); });
  }
  const feedReady = () => starTags().length >= 3 || FAVS.items.length >= 10;

  function renderFeed() {
    const u = FEED.ui;
    if (!FEED.on || !u) return;
    if (FEED.start) { renderFeedStart(); return; }
    if (u.top.parentNode !== u.main) u.main.replaceChildren(u.top, u.grid, u.foot);
    u.again.disabled = FEED.busy;
    paintFeedSide();
    document.querySelectorAll('.rb-feed-sheet').forEach((n) => n.remove());
    if (FEED.busy) {
      u.grid.replaceChildren(...mapN(FEED_STEP, () => el('div', 'rb-feed-skel')));
      u.foot.replaceChildren();
      return;
    }
    if (FEED.failed && !FEED.batch) {
      u.grid.replaceChildren();
      u.foot.replaceChildren(feedNote('Realbooru did not answer.', feedButton('rb-feed-pill main', null, 'Try again', buildFeed)));
      return;
    }
    const live = feedLive(), show = live.slice(0, FEED.shown);
    const cells = show.map((it) => {
      if (!FEED.cells.has(it.id)) FEED.cells.set(it.id, feedCell(it));
      const c = FEED.cells.get(it.id);
      c.querySelectorAll('.rb-feed-menu').forEach((m) => m.remove());
      if (FEED.menu === it.id && !MOBILE) c.appendChild(feedMenu(it, 4));
      return c;
    });
    // Leave the grid alone when nothing changed, so a playing hover video is not cut off.
    const now = [...u.grid.children];
    if (now.every((c, i) => c === cells[i])) u.grid.append(...cells.slice(now.length));
    else u.grid.replaceChildren(...cells);
    refreshBadges();
    if (FEED.menu && MOBILE) {
      const it = show.find((x) => x.id === FEED.menu);
      if (it) {
        const back = el('div', 'rb-feed-sheet rb-root');
        back.appendChild(feedMenu(it, 8));
        back.addEventListener('click', (e) => { if (e.target === back) { FEED.menu = null; renderFeed(); } });
        document.body.appendChild(back);
      }
    }
    const fresh = () => feedButton('rb-feed-pill main', null, 'New batch', () => { buildFeed(); window.scrollTo({ top: 0 }); });
    if (live.length > show.length) u.foot.replaceChildren();
    else if (FEED.stuck) u.foot.replaceChildren(feedNote('Realbooru did not answer.', feedButton('rb-feed-pill main', null, 'Try again', () => { FEED.stuck = false; moreFeed(); renderFeed(); })));
    else if (!FEED.dry) {
      const wait = el('div', 'items');
      wait.append(...mapN(6, () => el('div', 'rb-feed-skel')));
      u.foot.replaceChildren(wait);
    } else if (live.length) u.foot.replaceChildren(feedNote("That's all of it. Go outside.", fresh()));
    else if (FEED.batch.items.length) u.foot.replaceChildren(feedNote('You ruled out everything. Impressive.', fresh()));
    else u.foot.replaceChildren(feedNote("You've seen it all. Literally.", feedButton('rb-feed-pill main', null, 'Check again', buildFeed)));
    requestAnimationFrame(fillFeed);
  }

  // Shows the next posts, and has more on the way before they run out. Returns false when none are ready.
  function growFeed() {
    if (!FEED.on || FEED.busy || FEED.start || !FEED.batch) return false;
    const n = feedLive().length, ready = n > FEED.shown;
    if (ready) FEED.shown += FEED_STEP;
    if (n - FEED.shown < FEED_STEP && !FEED.dry && !FEED.stuck) moreFeed();
    if (ready) renderFeed();
    return ready;
  }
  // Keeps going while the end of the grid is close to the screen.
  function fillFeed() {
    const f = FEED.ui.foot;
    if (!f.offsetParent || PANIC.on || f.getBoundingClientRect().top > innerHeight + 900) return;
    if (feedLive().length > FEED.shown || !(FEED.next || FEED.dry || FEED.stuck)) growFeed();
  }

  // The "Why it's here" part of the post info card.
  function feedWhyCard(id) {
    const it = FEED.on && FEED.batch && FEED.batch.items.find((x) => x.id === String(id));
    const src = it && FEED.batch.src.find((s) => s.id === it.s);
    if (!src) return null;
    const counts = feedCounts(), tags = feedWhyTags(it, 5), top = Math.max(1, ...tags.map((t) => counts.get(t) || 0));
    const sec = el('section', 'rb-card-group rb-feed-why');
    const h = el('div', 'rb-feed-why-h');
    h.append(iconNode(FEED_ICO[src.kind], 16), el('span', null, src.name));
    sec.append(el('h4', 'rb-card-group-title', "Why it's here"), h);
    tags.forEach((t) => {
      const n = counts.get(t) || 0;
      const row = el('div', 'rb-feed-why-r');
      const bar = el('div', 'rb-feed-why-bar');
      const fill = el('i');
      fill.style.width = Math.round((n / top) * 100) + '%';
      bar.appendChild(fill);
      const num = el('span', 'rb-feed-why-n');
      num.append(iconNode('heart', 11), String(n));
      const cut = feedButton('rb-feed-ib', 'Less ' + feedNice(t), null, () => { const on = !feedList(FEED_LESS).includes(t); setFeedLess(t, on); paint(); });
      const paint = () => {
        const on = feedList(FEED_LESS).includes(t);
        row.classList.toggle('cut', on);
        cut.setAttribute('aria-pressed', String(on));
        cut.replaceChildren(iconNode(on ? 'plus' : 'minus', 13));
      };
      paint();
      row.append(el('span', 'rb-feed-why-t', feedNice(t)), bar, num, cut);
      sec.appendChild(row);
    });
    return sec;
  }

  function buildFeedPage() {
    const q = new URLSearchParams(location.search);
    if (q.get('page') === 'post' && q.get('s') === 'view') markFeedSeen(q.get('id'));
    window.addEventListener('pagehide', saveFeedSeen);
    if (!settings.siteTheme || !settings.homeFeed || !isHomePage() || FEED.on) return;
    FEED.on = true;
    // The site's own home page stays in the document, hidden.
    [...document.body.childNodes].forEach((n) => {
      if (n.nodeType === 3 && n.textContent.trim()) { const s = el('span', 'rb-feed-old'); n.replaceWith(s); s.appendChild(n); }
      else if (n.nodeType === 1 && !/(^|\s)rb-/.test(n.getAttribute('class') || '') && !/^(SCRIPT|STYLE|LINK)$/.test(n.tagName)) n.classList.add('rb-feed-old');
    });
    const page = el('main', 'rb-feed rb-root');
    const form = el('form');
    form.setAttribute('action', 'index.php?page=search');
    const box = el('input', 'searchBox');
    box.name = 'tags';
    box.autocomplete = 'off';
    box.setAttribute('aria-label', 'Search tags');
    const go = el('button', 'searchButton', 'Search');
    go.type = 'submit';
    form.append(box, go);
    form.addEventListener('submit', (e) => { e.preventDefault(); location.href = box.value.trim() ? tagSearchUrl(box.value) : listUrl('', 0); });

    const u = FEED.ui = { side: el('aside', 'flex_side_items rb-feed-side'), main: el('div', 'flex_content_main'), top: el('div', 'rb-feed-top'), grid: el('div', 'items rb-feed-grid'), foot: el('div', 'rb-feed-foot') };
    u.again = feedButton('rb-feed-ib', 'Refresh', null, buildFeed);
    u.again.appendChild(iconNode('refresh', 13));
    u.top.append(el('h1', 'rb-feed-h', 'For you'), u.again);
    buildFeedSide(u);
    const cols = el('div', 'flex_container');
    cols.append(u.side, u.main);
    const tos = el('a', 'rb-feed-tos', 'Terms of Service');
    tos.href = location.origin + '/tos.php';
    page.append(form, cols, tos);
    document.body.appendChild(page);

    // A post counts as seen once most of it has been on screen for a second.
    const timers = new WeakMap();
    FEED.eye = new IntersectionObserver((list) => list.forEach((e) => {
      clearTimeout(timers.get(e.target));
      if (e.isIntersecting) timers.set(e.target, setTimeout(() => { if (!document.hidden && !PANIC.on) markFeedSeen(e.target.id.slice(1)); }, 1000));
    }), { threshold: 0.6 });
    new IntersectionObserver((list) => { if (list.some((e) => e.isIntersecting)) fillFeed(); }, { rootMargin: '900px 0px' }).observe(u.foot);
    document.addEventListener('rb-stars', () => renderFeed());
    document.addEventListener('pointerdown', (e) => {
      if (FEED.menu && !MOBILE && !e.target.closest('.rb-feed-menu')) { FEED.menu = null; renderFeed(); }
    });

    FEED.batch = loadFeed();
    if (FEED.batch && Date.now() - FEED.batch.at < FEED_MAX_AGE) { renderFeed(); readFeedTags(); }
    else if (feedReady()) buildFeed();
    else { FEED.start = true; renderFeed(); }
  }

  const CSS_FEED = `
.rb-feed-old { display: none !important; }
html.rb-site .rb-feed { display: block; box-sizing: border-box; padding: 0 20px 24px; text-align: left; color: var(--rb-text-1); font-family: var(--rb-font); }
html.rb-site .rb-feed form { position: relative; top: 0; }
html.rb-site .rb-feed .flex_container { display: flex; }
html.rb-site .rb-feed .flex_content_main { flex: 1; min-width: 0; }
.rb-feed-side { display: flex; flex-direction: column; gap: 12px; }
html.rb-site .rb-feed .rb-feed-side { padding: 14px 8px 8px; }
.rb-feed-box > .rb-taste-h { margin: 0 0 6px; padding: 0 10px; }
.rb-feed-box + .rb-feed-box { padding: 12px 0 6px; border-top: 1px solid var(--rb-line-glass); }
.rb-feed-box .rb-feed-chips { padding: 4px 8px; }
.rb-feed-src {
  display: flex; align-items: center; gap: 10px; width: 100%; height: 36px; padding: 0 10px; border: 0; border-radius: 8px;
  background: transparent; color: var(--rb-text-1); font: 500 13px/1 var(--rb-font); text-align: left; cursor: pointer; transition: background .15s, color .15s;
}
.rb-feed-src:hover { background: rgba(255,255,255,.05); }
.rb-feed-src svg { flex: none; color: var(--rb-accent) !important; transition: color .15s; } /* !important: the site colours headings and buttons itself */
.rb-feed-src-n { flex: 1; min-width: 0; line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rb-feed-src.idle { color: var(--rb-text-3) !important; }
.rb-feed-src.idle svg, .rb-feed-src.wait svg { color: var(--rb-text-4) !important; }
.rb-feed-src.idle:hover { color: #fff !important; }
.rb-feed-src.idle:hover svg { color: var(--rb-accent) !important; }
.rb-feed-src.wait { opacity: .6; }
.rb-feed-box[hidden] { display: none; }
html.rb-site .rb-feed input.rb-feed-add {
  display: block; width: calc(100% - 16px); height: 34px; margin: 4px 8px 6px; padding: 0 14px; box-sizing: border-box; border-radius: 999px;
  border: 1px solid var(--rb-line-3); background: var(--rb-bg-2); color: #fff !important; font: 500 13px/1 var(--rb-font); outline: 0;
}
html.rb-site .rb-feed input.rb-feed-add:focus { border-color: var(--rb-accent); }
html.rb-site .rb-feed input.rb-feed-add::placeholder { color: var(--rb-text-4); }
.rb-feed-more { width: 100%; height: 32px; border: 0; background: transparent; color: var(--rb-text-3) !important; font: 600 12px/1 var(--rb-font); cursor: pointer; }
.rb-feed-more:hover { color: #fff !important; }
.rb-feed-top { display: flex; align-items: center; gap: 12px; min-height: 40px; margin: 10px 0 14px; }
.rb-feed-h { margin: 0; font: 700 26px/1.2 var(--rb-font); letter-spacing: -0.02em; color: #fff !important; }
.rb-feed-ib {
  flex: none; width: 28px; height: 28px; padding: 0; box-sizing: border-box; border-radius: 50%; border: 1px solid var(--rb-line-glass-strong);
  background: rgba(16,16,19,.8); color: var(--rb-text-2); display: inline-grid; place-items: center; cursor: pointer; transition: color .15s, border-color .15s, opacity .15s;
}
.rb-feed-ib:hover { border-color: var(--rb-accent); color: #fff; }
.rb-feed-ib:disabled { opacity: .4; cursor: default; }
.rb-feed-skel { aspect-ratio: 4 / 5; border-radius: 12px; background: var(--rb-bg-2); }
/* Nearly every post here carries a starred tag, so the glow would say nothing. */
.rb-feed .rb-thumb.rb-star-hit:not(.rb-feed-in) { animation: none; }
.rb-why {
  position: absolute; left: 0; right: 0; bottom: 0; z-index: 2; box-sizing: border-box; display: flex; align-items: center; gap: 6px; padding: 28px 10px 10px;
  border: 0; border-radius: 0 0 12px 12px; background: linear-gradient(transparent, rgba(0,0,0,.72)); color: #fff; font: 600 12px/1.3 var(--rb-font); text-align: left; pointer-events: none;
}
.rb-why svg { flex: none; }
.rb-why span { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rb-feed-less { position: absolute; top: 8px; right: 8px; z-index: 3; opacity: 0; }
.rb-thumb.rb-fav .rb-feed-less { right: 42px; }
.rb-thumb:hover .rb-feed-less, .rb-feed-less:focus-visible { opacity: 1; }
.rb-feed-menu {
  position: absolute; inset: 0; z-index: 4; box-sizing: border-box; display: flex; flex-direction: column; gap: 6px; padding: 10px; border-radius: 12px;
  background: var(--rb-bg-2); border: 1px solid var(--rb-line-glass-strong);
}
.rb-feed-menu-h { display: flex; align-items: center; justify-content: space-between; }
.rb-feed-menu-h .rb-taste-h { margin: 0; }
.rb-feed-menu-tags { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; overflow: hidden; }
.rb-feed-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.rb-feed-chip {
  display: inline-flex; align-items: center; gap: 6px; max-width: 100%; height: 28px; padding: 0 12px; box-sizing: border-box; border-radius: 999px;
  border: 1px solid var(--rb-line-3); background: var(--rb-bg-3); color: var(--rb-text-1); font: 500 12px/1.3 var(--rb-font); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer;
  transition: border-color .15s, color .15s, background .15s;
}
.rb-feed-menu .rb-feed-chip { display: block; flex: none; }
.rb-feed-chip:hover { border-color: var(--rb-accent); color: #fff; }
.rb-feed-chip.big { height: 44px; padding: 0 18px; font-size: 14px; }
.rb-feed-chip.on { color: #fff; border-color: color-mix(in srgb, var(--rb-accent) 60%, transparent); background: color-mix(in srgb, var(--rb-accent) 22%, transparent); }
.rb-feed-chip.on svg { fill: currentColor; }
.rb-feed-one { background: transparent; text-align: center; }
.rb-feed-start { max-width: 720px; margin: 72px auto; display: flex; flex-direction: column; gap: 24px; }
.rb-feed-start .rb-feed-chips { gap: 10px; }
.rb-feed-left { font: 600 14px/1 var(--rb-font); color: var(--rb-text-3); }
.rb-feed-foot { min-height: 40px; }
.rb-feed-note { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 40px 0; }
.rb-feed-note-t { font: 600 16px/1.3 var(--rb-font); color: #fff; }
.rb-feed-note-b { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; min-height: 44px; }
.rb-feed-pill {
  display: inline-flex; align-items: center; height: 36px; padding: 0 18px; box-sizing: border-box; border-radius: 999px; border: 1px solid var(--rb-line-3);
  background: var(--rb-bg-2); color: var(--rb-text-2) !important; font: 600 13px/1 var(--rb-font); text-decoration: none; cursor: pointer; transition: border-color .15s, filter .15s;
}
.rb-feed-pill:hover { border-color: var(--rb-accent); }
.rb-feed-pill.main { border-color: transparent; background: var(--rb-accent); color: var(--rb-on-accent) !important; }
.rb-feed-pill.main:hover { filter: brightness(1.1); }
.rb-feed-tos { display: block; width: max-content; margin: 24px auto 0; font: 400 11px/1 var(--rb-font); color: var(--rb-text-4) !important; text-decoration: none; }
.rb-feed-why-h { display: flex; align-items: center; gap: 8px; margin: 2px 0 6px; font: 700 15px/1.3 var(--rb-font); color: #fff; }
.rb-feed-why-h svg { flex: none; color: var(--rb-accent); }
.rb-feed-why-r { display: flex; align-items: center; gap: 10px; min-height: 36px; font: 500 12.5px/1.3 var(--rb-font); color: #fff; }
.rb-feed-why-t { flex: 0 1 112px; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rb-feed-why-bar { flex: 1; height: 4px; border-radius: 2px; background: rgba(255,255,255,.12); overflow: hidden; }
.rb-feed-why-bar i { display: block; height: 100%; border-radius: 2px; background: var(--rb-accent); }
.rb-feed-why-n { flex: none; min-width: 40px; display: inline-flex; align-items: center; justify-content: flex-end; gap: 4px; font-size: 12px; color: var(--rb-text-3); font-variant-numeric: tabular-nums; }
.rb-feed-why-r.cut .rb-feed-why-t { color: var(--rb-text-4); text-decoration: line-through; }
.rb-feed-why-r.cut .rb-feed-why-bar i { opacity: .25; }
@media (prefers-reduced-motion: no-preference) {
  html:not(.rb-reduce-motion) .rb-feed-in { animation: rb-feed-in calc(400ms * var(--rb-mo, 1)) var(--rb-ease) backwards; }
  html:not(.rb-reduce-motion) .rb-feed-menu { animation: rb-feed-in calc(200ms * var(--rb-mo, 1)) var(--rb-ease) backwards; }
  html:not(.rb-reduce-motion) .rb-feed-sheet .rb-feed-menu { animation: rb-feed-up calc(400ms * var(--rb-mo, 1)) var(--rb-ease) backwards; }
}
@keyframes rb-feed-in { from { opacity: 0; transform: scale(.96); } }
@keyframes rb-feed-up { from { transform: translateY(100%); } }

/* phones: sources and "Less of" sit under the grid, and "Less of this" opens a sheet */
html.rb-mobile.rb-site .rb-feed { padding: 0 6px 24px; }
html.rb-mobile.rb-site .rb-feed .flex_container { flex-direction: column; align-items: stretch; }
html.rb-mobile.rb-site .rb-feed .rb-feed-side {
  display: flex !important; order: 2; position: static; flex: none; width: auto; min-width: 0; max-width: none; max-height: none; margin: 12px 4px 0; transform: none;
}
html.rb-mobile.rb-site .rb-feed .rb-feed-side[style*="none"] { display: none !important; }
html.rb-mobile.rb-site .rb-feed .items { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
html.rb-mobile.rb-site .rb-feed input.rb-feed-add { height: 44px; font-size: 16px; }
html.rb-mobile .rb-feed-more, html.rb-mobile .rb-feed-src, html.rb-mobile .rb-feed-chip, html.rb-mobile .rb-feed-pill { min-height: 44px; }
html.rb-mobile .rb-feed-top { margin: 4px 4px 10px; gap: 8px; }
html.rb-mobile .rb-feed-top .rb-feed-h { font-size: 20px; }
html.rb-mobile .rb-feed-top .rb-feed-ib, html.rb-mobile .rb-feed-menu .rb-feed-ib, html.rb-mobile .rb-feed-why .rb-feed-ib { width: 44px; height: 44px; }
html.rb-mobile .rb-feed-skel { aspect-ratio: 3 / 4; }
html.rb-mobile .rb-feed-start { margin: 28px 8px; }
html.rb-mobile .rb-why { pointer-events: auto; min-height: 52px; cursor: pointer; }
html.rb-mobile .rb-feed-sheet { position: fixed; inset: 0; z-index: calc(var(--rb-z-top) - 10); display: flex; align-items: flex-end; background: rgba(0,0,0,.55); }
html.rb-mobile .rb-feed-sheet .rb-feed-menu { position: static; width: 100%; gap: 12px; padding: 14px 16px max(20px, env(safe-area-inset-bottom)); border-radius: 20px 20px 0 0; border-width: 1px 0 0; }
html.rb-mobile .rb-feed-sheet .rb-feed-menu-tags { flex-direction: row; flex-wrap: wrap; gap: 8px; }
html.rb-mobile .rb-feed-sheet .rb-feed-chip { padding: 0 16px; font-size: 14px; }
`;
  /* ==========================================================================
   * command palette: data
   * Prefixes: (none) or / = posts on this page and tag search,
   *           > = commands, * = favorites
   * ======================================================================== */
  const PAL = {
    mode: '',
    index: 0,
    rows: [],
    open: false,
    input: null,
    list: null,
    detail: null,
    chip: null,
    modeIco: null,
    prefixRow: null,
    settingsView: null, // null | 'root' | 'font' | 'logo' | 'cfont'
    trail: [], // the pages behind the open one, as [view, row id]
    shown: {}, // the last drawn value of each switch and segment, by row id
    armed: null, // id of a row that acts on its second press
  };

  function pageTags(filter) {
    const q = (filter || '').toLowerCase();
    const out = [];
    const seen = new Set();
    document.querySelectorAll('#tag-sidebar li a[href*="tags="], a.tag-type-general, a.tag-type-model, a.tag-type-metadata, a.model').forEach((a) => {
      const name = (a.textContent || '').trim().replace(/\s+/g, '_');
      if (!name || name === '+' || name === '-') return;
      const key = name.toLowerCase();
      if (seen.has(key)) return;
      if (q && !key.includes(q)) return;
      seen.add(key);
      const li = a.closest('li');
      const cls = (li && li.className) || a.className || '';
      let kind = 'tag';
      if (cls.includes('model') || a.classList.contains('model')) kind = 'model';
      else if (cls.includes('metadata')) kind = 'meta';
      else if (cls.includes('copyright')) kind = 'copyright';
      const countMatch = li && (li.textContent || '').match(/(\d+)\s*$/);
      out.push({
        kind: 'link',
        title: name.replace(/_/g, ' '),
        tag: name,
        sub: kind + (countMatch ? ' · ' + countMatch[1] : ''),
        href: tagSearchUrl(name),
        ico: kind === 'model' ? 'heart' : 'tag',
        detail: 'Open posts tagged “' + name.replace(/_/g, ' ') + '”.',
      });
    });
    return out.slice(0, 50);
  }

  function historyRows(filter) {
    const q = (filter || '').toLowerCase();
    return getSearchHistory()
      .filter((t) => !q || t.toLowerCase().includes(q))
      .map((t) => ({
        kind: 'link',
        title: t,
        tag: t,
        sub: 'Recent search',
        href: tagSearchUrl(t),
        ico: 'search',
      }));
  }

  /* ---------- search remote data: autocomplete + the results page ---------- */
  const REMOTE_CACHE_MAX = 20;
  const suggestCache = new Map();
  const resultCache = new Map();

  function remember(map, key, val) {
    map.set(key, val);
    if (map.size > REMOTE_CACHE_MAX) map.delete(map.keys().next().value);
    return val;
  }

  function siteRequest(url, referrer, accept) {
    return fetch(url, {
      headers: { accept, 'accept-language': 'en-GB,en;q=0.9', priority: 'u=1, i', 'x-requested-with': 'XMLHttpRequest' },
      referrer,
      body: null,
      method: 'GET',
      mode: 'cors',
      credentials: 'include',
    });
  }

  async function fetchSuggest(term) {
    if (suggestCache.has(term)) return suggestCache.get(term);
    const r = await siteRequest(
      location.origin + '/index.php?page=autocomplete&term=' + encodeURIComponent(term),
      location.href, '*/*');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    return remember(suggestCache, term, Array.isArray(j) ? j.map(String).slice(0, 10) : []);
  }

  async function fetchResults(query) {
    if (resultCache.has(query)) return resultCache.get(query);
    const url = location.origin + tagSearchUrl(query);
    const r = await siteRequest(url, url,
      'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const html = await r.text();
    const seen = new Set();
    const rows = parseFavPage(html).filter((x) => (seen.has(x.id) ? false : seen.add(x.id)));
    return remember(resultCache, query, rows);
  }

  // Last whitespace-separated token; a leading minus is negation, not part of the tag.
  function lastToken(raw) {
    const m = String(raw || '').match(/(\S*)$/);
    return m ? m[1] : '';
  }

  function scheduleRemote() {
    clearTimeout(PAL.remoteTimer);
    if (PAL.mode && PAL.mode !== '/') { PAL.remote = null; return; }
    const raw = PAL.input.value;
    const q = queryTokens(raw).join(' ');
    if (!q) { PAL.remote = null; return; }
    PAL.remoteTimer = setTimeout(() => runRemote(raw), 250);
  }

  async function runRemote(raw) {
    const q = queryTokens(raw).join(' ');
    const term = lastToken(raw).replace(/^-/, '');
    const state = { key: q, results: null, resultsError: false, suggest: [], nextPid: 50, hasMore: true, loadingMore: false, loadedPages: 0 };
    PAL.remote = state;
    const current = () => PAL.remote === state && PAL.open;
    const paint = () => { if (current()) renderPalette(true); };

    fetchResults(q)
      .then((rows) => { state.results = rows; state.nextPid = 50; state.hasMore = rows.length >= 40; })
      .catch(() => { state.resultsError = true; })
      .finally(paint);

    if (term) {
      fetchSuggest(term)
        .then((list) => { state.suggest = list; })
        .catch(() => { state.suggest = []; })
        .finally(paint);
    }
  }

  // Completes the token being typed. Enter on the first row still runs the full query.
  function applySuggestion(value) {
    const raw = PAL.input.value;
    const m = raw.match(/^(.*\s)?(-?)(\S*)$/);
    const head = (m && m[1]) || '';
    const neg = (m && m[2]) || '';
    PAL.input.value = head + neg + value + ' ';
    focusPalInput();
    renderPalette(false);
    scheduleRemote();
  }

  function favTitle(rec) {
    const t = splitTags(rec.tags).join(' ');
    return t ? t.slice(0, 120) : 'Post #' + rec.id;
  }

  const DATA_ROW = { kind: 'data', id: 'data', title: 'Sync & backup', sub: 'Your data and its size', words: 'cloud cloudflare storage cache export import restore', ico: 'refresh' };

  function wipe(id, title, sub, keys, ask) {
    return {
      kind: 'cmd', id, title, sub, ico: 'trash', detail: ask,
      run: () => {
        if (!window.confirm(ask)) return;
        keys.forEach((k) => dropPref(k));
        FT = null;
        TT = null;
        starSetCache = null;
        document.dispatchEvent(new CustomEvent('rb-stars'));
      },
    };
  }

  function commandRows() {
    return [
      {
        kind: 'cmd',
        id: 'fav-only',
        title: 'Show favorites only',
        sub: 'Hide non-favorited posts on this page',
        ico: 'heart',
        toggle: favOnly,
        detail: 'Hides every thumbnail on this page that is not in your favorites.',
        run: () => { setFavOnly(!favOnly); },
      },
      {
        kind: 'cmd',
        id: 'panic',
        title: 'Panic: hide everything',
        sub: 'Backtick or P, anywhere',
        ico: 'x',
        detail: 'Swaps the page for a plain article, pauses video and renames the tab. Press the backtick or P key to return.',
        run: () => { closePalette(); panicToggle(); },
      },
      {
        kind: 'cmd',
        id: 'settings',
        title: 'Settings',
        sub: 'Appearance, feed, previews, Sky',
        words: 'preferences options',
        ico: 'settings',
        chevron: true,
        detail: 'Every setting, by section. You can also type its name from here.',
        run: () => { PAL.mode = '>'; PAL.input.value = ''; openSettingsView('root'); },
      },
      {
        kind: 'info',
        id: 'info',
        title: 'Info',
        sub: 'Version and shortcuts',
        words: 'about help keys credits',
        ico: 'info',
      },
      DATA_ROW,
      {
        kind: 'cmd',
        id: 'sync-site-favs',
        title: 'Sync site favorites',
        sub: siteSyncedText(),
        ico: 'heart',
        detail: 'Reads every page of your Realbooru favorites into the local cache that drives badges and * mode. Changes made on the site appear after the next sync.',
        run: () => { syncSiteFavorites(); },
      },
      {
        kind: 'cmd',
        id: 'clear-site-favs',
        title: 'Clear favorite cache',
        sub: 'Forgets the cache only',
        ico: 'trash',
        detail: 'Empties the local cache. Your Realbooru account is not changed; run Sync to rebuild the cache.',
        run: () => { clearSiteFavs(); if (PAL.open) renderPalette(true); },
      },
      {
        kind: 'cmd',
        id: 'rescan',
        title: 'Rescan page',
        sub: 'Enhance thumbnails added by infinite scroll',
        ico: 'search',
        detail: 'Runs the enhancer over the current grid again.',
        run: () => { scanThumbs(); showToast('Page rescanned.', 'neutral'); },
      },
      {
        kind: 'cmd',
        id: 'clear-history',
        title: 'Clear search history',
        sub: 'Remove recent palette searches',
        ico: 'trash',
        detail: 'Wipes locally stored recent searches used by the palette.',
        run: () => { clearSearchHistory(); renderPalette(true); },
      },
      ...(cloudOn() ? [{
        kind: 'cmd', id: 'sync-now', title: 'Sync now', sub: 'With your other browsers', words: 'cloud cloudflare', ico: 'shuffle',
        detail: 'Sends and fetches changes through your sync worker now.',
        run: () => { cloudSync(); },
      }] : []),
      wipe('clear-tags', 'Clear scanned tags', 'Full tags and tag types', ['rb_fav_tags', 'rb_tag_types'], 'Delete the scanned tags? Taste and orbits fall back to partial tags until you scan again.'),
      wipe('clear-pos', 'Clear star positions', 'Sky layout goes back to automatic', ['rb_star_pos'], 'Delete dragged star positions? The sky lays itself out again.'),
      wipe('clear-log', 'Clear favorite log', 'Active hours start over', ['rb_fav_log', 'rb_fav_at'], 'Delete the favorite log and dates used for Active hours and insights?'),
      {
        kind: 'cmd', id: 'sky-event', title: 'Play a sky event', sub: SKY_FX_LABELS.join(', '), ico: 'star',
        detail: 'Plays it the next time the Sky is on screen.',
        run: () => { SKY.queue = (SKY.queue || []).concat(SKY_FX); showToast('Queued for the Sky.', 'neutral'); },
      },
      {
        kind: 'cmd', id: 'backup-settings', title: 'Back up settings', sub: 'A copy kept in this browser', ico: 'settings',
        detail: 'Saves your settings, stars and pins. A new backup replaces the last one.',
        run: () => backupSettings(),
      },
      {
        kind: 'cmd', id: 'restore-settings', title: 'Restore settings', sub: 'From the last settings backup', ico: 'back',
        detail: 'Puts the last settings backup back and reloads the page. Asks first.',
        run: restoreSettings,
      },
      {
        kind: 'cmd', id: 'export-data', title: 'Save data to a file', sub: 'Everything the script stores', words: 'export backup download', ico: 'image',
        detail: 'Downloads one JSON file with your settings, stars and caches.',
        run: exportData,
      },
      {
        kind: 'cmd', id: 'import-data', title: 'Load data from a file', sub: 'Replaces what is stored now', words: 'import restore upload', ico: 'image',
        detail: 'Loads a file made by “Save data to a file” and reloads the page. Asks first.',
        run: importData,
      },
    ];
  }

  // Pages of the site. The bare ">" list leaves them out.
  function linkRows() {
    return [
      {
        kind: 'cmd',
        id: 'random',
        title: 'Random post',
        sub: 'Jump to a random image',
        ico: 'shuffle',
        detail: 'Opens Realbooru’s random post endpoint.',
        run: () => { location.href = '/index.php?page=post&s=random'; },
      },
      {
        kind: 'cmd',
        id: 'posts',
        title: 'All posts',
        sub: 'Posts list',
        ico: 'image',
        detail: 'Go to the main posts grid.',
        run: () => { location.href = '/index.php?page=post&s=list'; },
      },
      {
        kind: 'cmd',
        id: 'tags-page',
        title: 'Tags list',
        sub: 'Browse all tags',
        ico: 'tag',
        detail: 'Open the site tag index.',
        run: () => { location.href = '/index.php?page=tags&s=list'; },
      },
      {
        kind: 'cmd',
        id: 'pools',
        title: 'Pools',
        sub: 'Open pools',
        ico: 'pools',
        detail: 'Browse pools on Realbooru.',
        run: () => { location.href = '/index.php?page=pool&s=list'; },
      },
    ];
  }

  // Every command and every setting that holds all the words, each once. The site's pages join a search made in ">".
  // A search for posts matches only from the start of a word, so a tag does not drag in half the settings.
  function commandModeRows(text) {
    const inMode = PAL.mode === '>';
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    const settingRows = settingsGroups();
    const taken = settingRows.flatMap((g) => g[1].map((r) => r.id));
    const groups = [['Commands', commandRows().filter((r) => !taken.includes(r.id))], ...settingRows];
    if (inMode && words.length) groups.push(['Go to', linkRows()]);
    return groups.flatMap(([name, rows]) => {
      const hits = rows.filter((r) => {
        const hay = ' ' + [name, r.title, r.sub, r.words, ...(r.seg ? r.seg.labels : []), ...(r.swatches || []).map((c) => c[1])].join(' ').toLowerCase();
        return words.every((w) => hay.includes(inMode ? w : ' ' + w));
      });
      return hits.length ? [{ kind: 'hdr', title: name }, ...hits] : [];
    });
  }
  /* ---------- Info, backup, developer ---------- */
  const BACKUP_APP = 'realbooru-enhancer';
  const INFO_TEXT = "An opinionated and, arguably, rather bloated userscript to enhance Realbooru's gooning experience.\n\nProudly vibecoded by crackfrog, Grok and Claude.";
  const SHORTCUTS = [
    [['Shift', 'Space'], 'Open the palette'],
    [['`'], 'Panic: hide everything, press again to return (P works too)'],
    [['←', '→'], 'Move over the grid, or browse in the viewer'],
    [['Enter'], 'Open the selected post'],
    [['F'], 'Favorite'],
    [['O'], 'Post info card'],
    [['Space', 'K'], 'Play or pause a video'],
    [['J', 'L'], 'Skip 15 s back or forward'],
    [['M'], 'Mute'],
    [['+', '−', '0'], 'Zoom in, out, reset'],
    [['H'], 'Hide or show the header'],
    [['S'], 'Hide or show the tag sidebar'],
    [['Shift', 'D'], 'Open or close the drawer'],
    [['Esc'], 'Back or close'],
  ];

  function exportData() {
    const data = {};
    GM_listValues().forEach((k) => { if (!k.startsWith('rb_sync_')) data[k] = GM_getValue(k); });
    const blob = new Blob([jstr({ app: BACKUP_APP, version: VERSION, exportedAt: new Date().toISOString(), data }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'realbooru-enhancer-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    showToast('Saved ' + Object.keys(data).length + ' items to a file.', 'neutral');
  }

  function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.addEventListener('change', async () => {
      const f = input.files && input.files[0];
      if (!f) return;
      let obj = null;
      try { obj = jparse(await f.text()); } catch (e) { obj = null; }
      if (!obj || obj.app !== BACKUP_APP || !obj.data || typeof obj.data !== 'object') {
        showToast('That is not a Realbooru Enhancer backup.', 'error');
        return;
      }
      const keys = Object.keys(obj.data).filter((k) => k in defaults || (k.startsWith('rb_') && !k.startsWith('rb_sync_')));
      if (!keys.length) { showToast('The backup holds nothing to load.', 'error'); return; }
      if (!window.confirm('Load ' + keys.length + ' items from this backup? It replaces what is stored now, and the page reloads.')) return;
      backupSettings(true);
      keys.forEach((k) => {
        const v = obj.data[k];
        if (PREF_KEYS_LIVE.includes(k)) setPref(k, typeof v === 'string' ? v : jstr(v));
        else GM_setValue(k, v);
      });
      cloudTouch();
      location.reload();
    });
    input.click();
  }

  /* ==========================================================================
   * cloud sync (1.57.0): settings, stars, constellations, pins and dismissed insights across browsers
   * Every value carries the time it last changed. Two browsers merge entry by entry and the newest change wins,
   * so an empty browser has nothing to say and can never wipe a full one.
   * The Worker only sees encrypted text. The sync code (Worker URL + #secret) holds the key.
   * ======================================================================== */
  const CLOUD_CODE = 'rb_sync_code';
  const CLOUD_META = 'rb_sync_meta';   // { e: { store: { entry: [time, value] or [time] when removed } } }
  const CLOUD_STATE = 'rb_sync_state'; // { rev, at, dirty, pending }
  const CLOUD_LISTS = ['rb_star_tags', 'rb_star_links', 'rb_star_cuts', 'rb_search_pins', 'rb_feed_less', 'rb_feed_off', 'rb_feed_on', 'rb_feed_add'];
  const CLOUD_MAPS = ['rb_star_names', 'rb_star_pos', INS_OFF_KEY];
  const CLOUD_FONTS = 'rb_custom_fonts';
  const CLOUD_MOBILE_ONLY = ['keyboardNav', 'shakePreview', 'drawerEnabled']; // forced off in memory on phones
  const CLOUD = { timer: 0, busy: false, again: false, err: '', view: null };

  function cloudGet(k, def) {
    try { const v = jparse(GM_getValue(k, 'null')); return v && typeof v === 'object' ? v : def; } catch (e) { return def; }
  }
  const cloudState = () => cloudGet(CLOUD_STATE, {});
  function setCloudState(patch) { GM_setValue(CLOUD_STATE, jstr(Object.assign(cloudState(), patch))); }
  const cloudOn = () => !!GM_getValue(CLOUD_CODE, '');

  // "https://host/" starts a new sync; "https://host/#secret" joins an existing one.
  function parseCloudCode(text) {
    try {
      const u = new URL(String(text).trim());
      if (u.protocol !== 'https:') return null;
      const secret = u.hash.slice(1);
      if (secret && !/^[A-Za-z0-9_-]{43}$/.test(secret)) return null;
      return { base: u.origin, secret };
    } catch (e) { return null; }
  }
  function b64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s); }
  function unb64(text) { const s = atob(text); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; }

  async function cloudKeys(secret) {
    const raw = unb64(secret.replace(/-/g, '+').replace(/_/g, '/') + '=');
    const base = await crypto.subtle.importKey('raw', raw, 'HKDF', false, ['deriveBits', 'deriveKey']);
    const how = (info) => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: new TextEncoder().encode(info) });
    const bits = new Uint8Array(await crypto.subtle.deriveBits(how('rbe-auth'), base, 256));
    let token = '';
    for (let i = 0; i < bits.length; i++) token += bits[i].toString(16).padStart(2, '0');
    const key = await crypto.subtle.deriveKey(how('rbe-data'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    return { token, key };
  }
  async function cloudSeal(key, obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(jstr(obj))));
    const all = new Uint8Array(12 + ct.length);
    all.set(iv); all.set(ct, 12);
    return b64(all);
  }
  async function cloudOpen(key, text) {
    let doc;
    try {
      const all = unb64(text);
      doc = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, key, all.slice(12))));
    } catch (e) { throw new Error('The synced copy cannot be read with this code.'); }
    if (!doc || doc.s !== 1 || !doc.e || typeof doc.e !== 'object') throw new Error('Update the script in this browser to keep syncing.');
    return doc;
  }

  function cloudReq(base, token, method, path, body) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method, url: base + path, timeout: 20000, data: body,
        headers: Object.assign({ Authorization: 'Bearer ' + token }, body ? { 'Content-Type': 'application/json' } : {}),
        onload: (r) => {
          if (r.status === 403) { reject(new Error('This Worker already has a sync code. Copy it from your other browser.')); return; }
          if (r.status === 503) { reject(new Error('The Worker needs a KV binding named SYNC.')); return; }
          let j = null;
          try { j = JSON.parse(r.responseText); } catch (e) { j = null; }
          if (r.status !== 200 || !j) { reject(new Error('The sync Worker answered with an error (' + r.status + ').')); return; }
          resolve(j);
        },
        onerror: () => reject(new Error('Could not reach the sync Worker.')),
        ontimeout: () => reject(new Error('The sync Worker did not answer in time.')),
      });
    });
  }

  // What this browser holds now: { store: { entry: value } }. A store that is missing or unreadable is null, never empty.
  function cloudLocal() {
    const out = { set: {} };
    Object.keys(defaults).forEach((k) => { const v = GM_getValue(k); if (v !== undefined && v !== null) out.set[k] = v; });
    const read = (k) => {
      const raw = PREF_KEYS_LIVE.includes(k) ? getPref(k, null) : GM_getValue(k);
      if (raw === undefined || raw === null) return null;
      try { return jparse(raw); } catch (e) { return null; }
    };
    CLOUD_LISTS.forEach((k) => {
      const v = read(k);
      out[k] = Array.isArray(v) ? {} : null;
      if (out[k]) v.forEach((x) => { if (typeof x === 'string') out[k][x] = 1; });
    });
    CLOUD_MAPS.forEach((k) => { const v = read(k); out[k] = v && typeof v === 'object' && !Array.isArray(v) ? v : null; });
    const f = read(CLOUD_FONTS);
    out[CLOUD_FONTS] = Array.isArray(f) ? {} : null;
    if (out[CLOUD_FONTS]) f.forEach((x) => { if (x && x.name) out[CLOUD_FONTS][x.name] = x.url; });
    return out;
  }

  const cloudHas = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const cloudAlive = (st) => Object.keys(st).filter((n) => st[n].length > 1);

  // Stamp what changed here since the last sync. On the first sync entries get an ancient time, so they only fill gaps.
  function cloudDiff(meta, local, first) {
    const now = Date.now();
    let changed = false;
    Object.keys(local).forEach((k) => {
      const cur = local[k];
      const st = meta.e[k] || (meta.e[k] = {});
      if (!cur) return; // lost, not emptied: the merge below puts it back
      let i = 0;
      Object.keys(cur).forEach((n) => {
        const m = cloudHas(st, n) ? st[n] : null;
        if (m && m.length > 1 && jstr(m[1]) === jstr(cur[n])) return;
        i += 1;
        st[n] = [first ? i : Math.max(now + i, m ? m[0] + 1 : 0), cur[n]];
        changed = true;
      });
      if (k === 'set' || first) return;
      const gone = cloudAlive(st).filter((n) => !cloudHas(cur, n));
      // Stars leave one at a time. Most of them vanishing at once is lost storage, so bring them back.
      if (k === 'rb_star_tags' && gone.length > 5 && gone.length > cloudAlive(st).length / 2) return;
      gone.forEach((n) => { st[n] = [Math.max(now, st[n][0] + 1)]; changed = true; });
    });
    return changed;
  }

  // Newest change wins and ties go to the remote copy. Returns true when this browser knows something the remote does not.
  function cloudMerge(meta, remote) {
    let ahead = false;
    const stores = new Set([...Object.keys(meta.e), ...Object.keys(remote.e)]);
    stores.forEach((k) => {
      const a = meta.e[k] || (meta.e[k] = {});
      const b = remote.e[k] || {};
      Object.keys(b).forEach((n) => { if (Array.isArray(b[n]) && (!cloudHas(a, n) || b[n][0] >= a[n][0])) a[n] = b[n]; });
      Object.keys(a).forEach((n) => { if (!cloudHas(b, n) || a[n][0] > b[n][0]) ahead = true; });
    });
    return ahead;
  }

  // Write the merged result into this browser. Only touches what differs.
  function cloudApply(meta, local) {
    let settingsChanged = false, starsChanged = false;
    const st = meta.e.set || {};
    cloudAlive(st).forEach((k) => {
      const v = st[k][1];
      if (!(k in defaults) || typeof v !== typeof defaults[k] || local.set[k] === v) return;
      GM_setValue(k, v);
      if (!(MOBILE && CLOUD_MOBILE_ONLY.includes(k))) settings[k] = v;
      settingsChanged = true;
    });
    const put = (k, v) => { if (PREF_KEYS_LIVE.includes(k)) setPref(k, jstr(v), true); else GM_setValue(k, jstr(v)); };
    const differs = (k) => {
      const alive = cloudAlive(meta.e[k] || {});
      const cur = local[k];
      if (!cur) return alive.length > 0;
      return alive.length !== Object.keys(cur).length || alive.some((n) => !cloudHas(cur, n) || jstr(cur[n]) !== jstr(meta.e[k][n][1]));
    };
    const byTime = (k) => cloudAlive(meta.e[k]).sort((a, b) => meta.e[k][a][0] - meta.e[k][b][0]);
    CLOUD_LISTS.forEach((k) => {
      if (!differs(k)) return;
      const cur = Object.keys(local[k] || {}).filter((n) => meta.e[k][n].length > 1);
      put(k, [...cur, ...byTime(k).filter((n) => !cur.includes(n))]);
      starsChanged = true;
    });
    CLOUD_MAPS.forEach((k) => {
      if (!differs(k)) return;
      const v = {};
      cloudAlive(meta.e[k]).forEach((n) => { v[n] = meta.e[k][n][1]; });
      put(k, v);
      starsChanged = true;
    });
    if (differs(CLOUD_FONTS)) {
      const list = byTime(CLOUD_FONTS).map((name) => ({ name, url: meta.e[CLOUD_FONTS][name][1] }));
      CUSTOM_FONTS = list.filter((f) => CF_NAME_RE.test(f.name) && CF_URL_RE.test(f.url)).slice(0, 20);
      put(CLOUD_FONTS, CUSTOM_FONTS);
      loadCustomFonts();
      settingsChanged = true;
    }
    return { settingsChanged, starsChanged };
  }

  function cloudRefreshPage(r) {
    if (r.settingsChanged) apply();
    if (r.starsChanged) { starSetCache = null; document.dispatchEvent(new CustomEvent('rb-stars')); }
    else if (r.settingsChanged && PAL.open) renderPalette(true);
  }

  // One sync at a time across tabs.
  function cloudLock(fn) {
    return navigator.locks && navigator.locks.request ? navigator.locks.request('rbe-sync', fn) : fn();
  }

  async function cloudSync() {
    if (!cloudOn()) return false;
    if (CLOUD.busy) { CLOUD.again = true; return false; }
    CLOUD.busy = true;
    CLOUD.err = '';
    cloudShow();
    try {
      await cloudLock(async () => {
        const code = parseCloudCode(GM_getValue(CLOUD_CODE, ''));
        if (!code || !code.secret) throw new Error('The sync code is damaged. Connect again.');
        const { token, key } = await cloudKeys(code.secret);
        const rev = cloudState().rev || '';
        const res = await cloudReq(code.base, token, 'GET', '/sync' + (rev ? '?rev=' + encodeURIComponent(rev) : ''));
        const remote = res.data ? await cloudOpen(key, res.data) : null;
        // No awaits from here to the save, so a click cannot land in the middle.
        const saved = cloudGet(CLOUD_META, null);
        const meta = saved && saved.e ? saved : { s: 1, e: {} };
        const local = cloudLocal();
        let push = cloudDiff(meta, local, !(saved && saved.e)) || !!cloudState().pending || !!res.empty;
        if (remote) push = cloudMerge(meta, remote);
        const did = cloudApply(meta, local);
        GM_setValue(CLOUD_META, jstr(meta));
        setCloudState({ rev: res.rev || '', dirty: false, pending: push });
        cloudRefreshPage(did);
        if (push) {
          const out = await cloudReq(code.base, token, 'PUT', '/sync', jstr({ data: await cloudSeal(key, meta) }));
          setCloudState({ rev: out.rev, pending: false });
        }
        setCloudState({ at: Date.now() });
      });
    } catch (e) {
      CLOUD.err = e && e.message ? e.message : 'Sync failed.';
      console.warn('[Realbooru Enhancer] Sync:', CLOUD.err);
    }
    CLOUD.busy = false;
    cloudShow();
    if (CLOUD.again) { CLOUD.again = false; cloudTouch(); }
    return !CLOUD.err;
  }

  // Something synced changed here: send it shortly. The flag survives leaving the page before the timer fires.
  function cloudTouch() {
    if (!cloudOn()) return;
    if (!cloudState().dirty) setCloudState({ dirty: true });
    clearTimeout(CLOUD.timer);
    CLOUD.timer = setTimeout(cloudSync, 1500);
  }
  // A confirmed "clear" is a real removal, so it reaches the other browsers too.
  function cloudWipe(keys) {
    const meta = cloudGet(CLOUD_META, null);
    if (!cloudOn() || !meta || !meta.e) return;
    const now = Date.now();
    let hit = false;
    keys.forEach((k) => { const st = k !== 'set' && meta.e[k]; if (st) cloudAlive(st).forEach((n) => { st[n] = [Math.max(now, st[n][0] + 1)]; hit = true; }); });
    if (!hit) return;
    GM_setValue(CLOUD_META, jstr(meta));
    setCloudState({ pending: true });
    cloudTouch();
  }
  function cloudCatchUp() {
    const s = cloudState();
    if (cloudOn() && document.visibilityState === 'visible' && (s.dirty || s.pending || Date.now() - (s.at || 0) > 60000)) cloudSync();
  }

  async function cloudConnect(text) {
    const code = parseCloudCode(text);
    if (!code) throw new Error('Paste the full address, starting with https://');
    let secret = code.secret;
    const fresh = !secret;
    if (fresh) secret = b64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    // Ask first, so a wrong address or a taken Worker changes nothing here.
    const { token, key } = await cloudKeys(secret);
    const res = await cloudReq(code.base, token, 'GET', '/sync');
    if (res.data) await cloudOpen(key, res.data);
    backupSettings(true);
    GM_deleteValue(CLOUD_META);
    GM_deleteValue(CLOUD_STATE);
    GM_setValue(CLOUD_CODE, code.base + '/#' + secret);
    if (!(await cloudSync())) throw new Error(CLOUD.err || 'Sync failed.');
    return fresh;
  }
  function cloudDisconnect() { [CLOUD_CODE, CLOUD_META, CLOUD_STATE].forEach((k) => GM_deleteValue(k)); CLOUD.err = ''; }

  async function cloudAsk(path) {
    const code = parseCloudCode(GM_getValue(CLOUD_CODE, ''));
    const { token, key } = await cloudKeys(code.secret);
    return { key, res: await cloudReq(code.base, token, 'GET', path) };
  }
  // Going back to a snapshot counts as a new change, so every browser follows.
  async function cloudRestore(day) {
    const { key, res } = await cloudAsk('/snap/' + day);
    const snap = await cloudOpen(key, res.data);
    if (!(await cloudSync())) throw new Error(CLOUD.err);
    const meta = cloudGet(CLOUD_META, { s: 1, e: {} });
    const local = cloudLocal();
    let t = Date.now();
    Object.keys(snap.e).forEach((k) => {
      const st = meta.e[k] || (meta.e[k] = {});
      const old = snap.e[k];
      const keep = cloudAlive(old).sort((a, b) => old[a][0] - old[b][0]);
      if (k !== 'set') cloudAlive(st).forEach((n) => { if (!keep.includes(n)) st[n] = [Math.max(t, st[n][0] + 1)]; });
      keep.forEach((n) => { t += 1; st[n] = [Math.max(t, cloudHas(st, n) ? st[n][0] + 1 : 0), old[n][1]]; });
    });
    const did = cloudApply(meta, local);
    GM_setValue(CLOUD_META, jstr(meta));
    setCloudState({ pending: true });
    cloudRefreshPage(did);
    if (!(await cloudSync())) throw new Error(CLOUD.err);
  }

  function cloudStatus() {
    if (CLOUD.busy) return 'Syncing…';
    if (CLOUD.err) return CLOUD.err;
    const at = cloudState().at;
    return at ? 'Synced ' + new Date(at).toLocaleString() : 'Not synced yet.';
  }
  function cloudShow() {
    const n = CLOUD.view;
    if (!n || !n.isConnected) return;
    n.textContent = cloudStatus();
    n.classList.toggle('rb-sync-bad', !CLOUD.busy && !!CLOUD.err);
  }

  function renderCloud(host) {
    host.replaceChildren(el('div', 'rb-taste-h rb-info-h', 'Sync'));
    const again = () => renderCloud(host);
    const mk = (label, fn, main) => {
      const b = el('button', 'rb-btn' + (main ? '' : ' rb-btn-ghost'), label);
      b.type = 'button';
      if (fn) b.addEventListener('click', () => fn(b));
      return b;
    };
    if (!cloudOn()) {
      const form = el('form', 'rb-cf-form rb-sync-form');
      form.noValidate = true;
      const inp = el('input', 'rb-cf-in');
      inp.type = 'url';
      inp.placeholder = 'Worker address or sync code';
      inp.setAttribute('aria-label', 'Worker address or sync code');
      inp.autocomplete = 'off';
      inp.spellcheck = false;
      const err = el('div', 'rb-cf-err');
      err.setAttribute('role', 'alert');
      const go = mk('Connect', null, true);
      go.type = 'submit';
      form.append(inp, err, go);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (go.disabled) return;
        go.disabled = true; go.textContent = 'Connecting…'; err.textContent = '';
        try {
          const fresh = await cloudConnect(inp.value);
          showToast(fresh ? 'Sync is on. Copy the code for your other browsers.' : 'Sync is on.', 'neutral');
          again();
        } catch (x) {
          if (cloudOn()) { again(); return; }
          err.textContent = x.message; go.disabled = false; go.textContent = 'Connect';
        }
      });
      host.appendChild(form);
      return;
    }
    const status = el('div', 'rb-info-text rb-store-note');
    status.setAttribute('role', 'status');
    CLOUD.view = status;
    const row = el('div', 'rb-info-btns');
    const days = el('div', 'rb-info-btns');
    row.append(
      mk('Sync now', () => cloudSync()),
      mk('Copy sync code', async () => {
        const code = GM_getValue(CLOUD_CODE, '');
        try { await navigator.clipboard.writeText(code); showToast('Sync code copied. Anyone with it can read your synced data.', 'neutral'); }
        catch (e) { window.prompt('Sync code', code); }
      }),
      mk('Older copies', async () => {
        try {
          const list = (await cloudAsk('/snaps')).res.days || [];
          days.replaceChildren(...(list.length ? list.slice(0, 12).map((day) => mk(day, async (b) => {
            if (!window.confirm('Go back to the copy from ' + day + ' in every synced browser?')) return;
            b.disabled = true;
            try { await cloudRestore(day); showToast('Restored the copy from ' + day + '.', 'neutral'); } catch (x) { showToast(x.message, 'error'); }
            again();
          })) : [el('div', 'rb-info-text rb-store-note', 'No older copies yet.')]));
        } catch (x) { showToast(x.message, 'error'); }
      }),
      mk('Disconnect', () => {
        if (!window.confirm('Stop syncing this browser? Its data stays here. Keep a copy of the sync code if this is your only browser.')) return;
        cloudDisconnect();
        again();
      }),
    );
    host.append(status, row, days);
    cloudShow();
  }

  // One-click settings snapshot: settings and small prefs only, never the big caches.
  const SETTINGS_BACKUP_KEY = 'rb_settings_backup';
  const PREF_KEYS = ['rb_search_pins', 'rb_star_names', 'rb_star_pos', 'rb_star_cuts', 'rb_star_links', 'rb_star_tags', 'rb_sky_sug', 'rb_player_mute', 'rb_insight_off', 'rb_feed_less', 'rb_feed_off', 'rb_feed_on', 'rb_feed_add'];
  function backupSettings(quiet) {
    const data = {};
    [...Object.keys(defaults), ...PREF_KEYS].forEach((k) => { const v = GM_getValue(k); if (v !== undefined) data[k] = v; });
    GM_setValue(SETTINGS_BACKUP_KEY, jstr({ at: Date.now(), v: VERSION, data }));
    if (!quiet) showToast('Settings backed up.', 'neutral');
  }
  function settingsBackup() {
    try { const b = jparse(GM_getValue(SETTINGS_BACKUP_KEY, 'null')); return b && b.data ? b : null; } catch (e) { return null; }
  }
  function restoreSettings() {
    const b = settingsBackup();
    if (!b) { showToast('No settings backup yet.', 'error'); return; }
    if (!window.confirm('Restore the settings saved on ' + new Date(b.at).toLocaleString() + '? The page reloads.')) return;
    Object.keys(b.data).forEach((k) => (PREF_KEYS_LIVE.includes(k) && typeof b.data[k] === 'string' ? setPref(k, b.data[k]) : GM_setValue(k, b.data[k])));
    cloudTouch();
    location.reload();
  }

  // Stored caches, with sizes and a clear button each. Clearing never touches your account.
  const CACHES = [
    ['Favorites list', ['rb_site_favs']], ['Scanned tags', ['rb_fav_tags', 'rb_tag_types']],
    ['Search history', ['rb_search_history']], ['Favorite log', ['rb_fav_log', 'rb_fav_at']], ['Insights', ['rb_insight_off', 'rb_taste_snap']], ['Dismissed Sky suggestions', ['rb_sky_sug']],
    ['Personal feed', ['rb_feed', 'rb_feed_seen']],
  ];
  const cacheBytes = (keys) => keys.reduce((a, k) => { const v = GM_getValue(k); return a + (v === undefined ? 0 : jstr(v).length); }, 0);
  function clearCaches(keys) {
    cloudWipe(keys);
    keys.forEach((k) => GM_deleteValue(k));
    FT = null; TT = null;
    refreshFavCache();
  }

  function renderInfoPane(d) {
    DS.info(d, { icon: iconNode('info', 30), name: 'Realbooru Enhancer', version: VERSION, lines: INFO_TEXT.split('\n\n'), shortcuts: SHORTCUTS });
  }

  function renderDataPane(d) {
    d.appendChild(el('div', 'ds-detail-title', 'Sync & backup'));
    const cloud = el('div', 'rb-sync');
    d.appendChild(cloud);
    renderCloud(cloud);
    d.appendChild(el('div', 'rb-taste-h rb-info-h', 'Backup'));
    const row = el('div', 'rb-info-btns');
    [['Back up settings', () => { backupSettings(); refreshInfo(); }], ['Restore settings', restoreSettings], ['Save data to a file', exportData], ['Load data from a file', importData]].forEach(([label, fn]) => {
      const b = el('button', 'rb-btn rb-btn-ghost', label);
      b.type = 'button';
      b.addEventListener('click', () => { fn(); setTimeout(focusPalInput, 0); });
      row.appendChild(b);
    });
    const refreshInfo = () => { d.replaceChildren(); renderDataPane(d); };
    const bk = settingsBackup();
    d.append(row, el('div', 'rb-info-text rb-store-note', bk ? 'Settings backup: ' + new Date(bk.at).toLocaleString() : 'No settings backup yet.'));

    d.appendChild(el('div', 'rb-taste-h rb-info-h', 'Storage'));
    const sizes = CACHES.map(([name, ks]) => [name, ks, cacheBytes(ks)]);
    const all = GM_listValues().reduce((a, k) => a + cacheBytes([k]), 0);
    d.appendChild(el('div', 'rb-info-text rb-store-note', 'Total stored: ' + kb(all) + ' (caches ' + kb(sizes.reduce((a, r) => a + r[2], 0)) + ')'));
    sizes.forEach(([name, ks, n]) => {
      const r = el('div', 'rb-store-row');
      const bar = el('div', 'rb-store-bar');
      const fill = el('i');
      fill.style.width = (all ? Math.max(n ? 2 : 0, Math.round((n / all) * 100)) : 0) + '%';
      bar.appendChild(fill);
      const b = el('button', 'rb-btn rb-btn-ghost', 'Clear');
      b.type = 'button';
      b.disabled = !n;
      b.addEventListener('click', () => {
        if (!window.confirm('Clear ' + name.toLowerCase() + '? Your Realbooru account is not changed.')) return;
        clearCaches(ks);
        refreshInfo();
      });
      r.append(el('span', 'rb-store-name', name), bar, el('span', 'rb-store-size', kb(n)), b);
      d.appendChild(r);
    });
    const clr = el('button', 'rb-btn rb-btn-ghost', 'Clear all caches');
    clr.type = 'button';
    clr.addEventListener('click', () => {
      if (!window.confirm('Clear all caches? Favorites, tags and your feed rebuild when you sync or scan again.')) return;
      clearCaches(CACHES.flatMap(([, ks]) => ks));
      refreshInfo();
    });
    d.appendChild(el('div', 'rb-info-btns')).appendChild(clr);
  }

  const kb = (n) => (n < 1024 ? n + ' B' : (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB');

  const VIEW_NAMES = { root: 'Settings', font: 'Font', logo: 'Logo font', cfont: 'Custom font', sky: 'Sky' };

  // Opens a settings page. It remembers the row it was opened from, so leaving returns there.
  function openSettingsView(view) {
    const row = PAL.rows[PAL.index];
    PAL.trail.push([PAL.settingsView, row && row.id]);
    PAL.settingsView = view;
    PAL.index = 1; // past Back, or on the font form
    PAL.list.scrollTop = 0;
    renderPalette(true);
    if (view === 'cfont' && MOBILE) palDrill(PAL.rows[1]);
  }

  // One step back.
  function leaveSettingsView() {
    if (PAL.settingsView === 'cfont') palUndrill();
    const [view, id] = PAL.trail.pop() || [null, ''];
    PAL.settingsView = view;
    renderPalette(true);
    selectRow(Math.max(0, PAL.rows.findIndex((r) => r.id === id)), true);
  }

  function removeCustomFont(name) {
    CUSTOM_FONTS = CUSTOM_FONTS.filter((f) => f.name !== name);
    persistCustomFonts();
    if (settings.fontFamily === 'custom:' + name) save('fontFamily', 'system-ui');
    if (settings.logoFont === 'custom:' + name) save('logoFont', 'helvetica');
    renderPalette(true);
  }

  // Picker rows for custom fonts in the Font or Logo font view.
  function customFontRows(target) {
    const cur = target === 'logo' ? settings.logoFont : settings.fontFamily;
    const rows = CUSTOM_FONTS.map((f) => {
      const v = 'custom:' + f.name;
      return {
        kind: 'cmd', id: target + '-cf-' + f.name, title: f.name,
        sub: cur === v ? 'Custom, in use' : 'Custom',
        fam: "'" + f.name + "', system-ui, sans-serif", famW: target === 'logo' ? 800 : 0,
        ico: cur === v ? 'check' : 'type', detail: 'Use ' + f.name + ' for ' + (target === 'logo' ? 'the header wordmark' : 'the site UI') + '.',
        run: () => save(target === 'logo' ? 'logoFont' : 'fontFamily', v),
      };
    });
    rows.push({
      kind: 'cmd', id: 'cf-add-' + target, title: 'Add custom font', sub: 'Name and stylesheet URL', ico: 'plus', chevron: true,
      detail: 'Add a font by name and stylesheet URL. It is applied as soon as it is added.',
      run: () => { PAL.cfTarget = target; openSettingsView('cfont'); },
    });
    CUSTOM_FONTS.forEach((f) => rows.push({
      kind: 'cmd', id: 'cf-del-' + f.name, title: 'Remove ' + f.name, sub: 'Custom font', ico: 'trash',
      detail: 'Delete the custom font ' + f.name + '. A selection of it falls back to the default.',
      run: () => removeCustomFont(f.name),
    }));
    return rows;
  }

  // The rows of the open settings page.
  function settingsRows() {
    const view = PAL.settingsView, last = PAL.trail[PAL.trail.length - 1];
    const back = { kind: 'cmd', id: 'back', title: 'Back', sub: VIEW_NAMES[last && last[0]] || 'Commands', ico: 'back', run: leaveSettingsView };
    if (view === 'root') return [back, ...settingsGroups().flatMap(([name, rows]) => [{ kind: 'hdr', title: name }, ...rows])];
    if (view === 'cfont') return [back, { kind: 'form', id: 'cf-form', title: 'New font', sub: 'Name and URL', ico: 'plus', target: PAL.cfTarget === 'logo' ? 'logo' : 'font' }];

    loadWebFonts(true);
    loadCustomFonts();
    const logo = view === 'logo', key = logo ? 'logoFont' : 'fontFamily';
    const fonts = logo ? Object.entries(LOGO_FONTS).map(([value, f]) => [value, ...f]) : FONT_OPTIONS.map(([value, label]) => [value, label, fontStackFor(value), 0]);
    return [
      back,
      { kind: 'hdr', title: 'Fonts' },
      ...fonts.map(([value, label, fam, famW]) => ({
        kind: 'cmd', id: view + '-' + value, title: label, sub: settings[key] === value ? 'In use' : '', fam, famW,
        ico: settings[key] === value ? 'check' : 'type', detail: logo ? 'The typeface of the name in the header.' : 'The typeface of the whole site.',
        run: () => save(key, value),
      })),
      { kind: 'hdr', title: 'Custom' },
      ...customFontRows(view),
    ];
  }

  function buildRows() {
    const { prefix, text } = parseQuery();

    if (PAL.settingsView === 'sky') return skyRows();
    if (PAL.settingsView) return settingsRows();
    if (prefix === '>') return commandModeRows(text);

    if (prefix === '*') {
      const favs = favoriteRows(text);
      if (!favs.length) return [{ kind: 'empty', title: favOnlyEmptyText() }];
      return favs.map((r) => ({
        kind: 'fav', rec: r, thumb: r.thumb || null, ico: 'heart',
        title: favTitle(r),
        sub: (r.source === 'site' ? 'Site' : 'Local') + ' · #' + r.id +
          (r.video ? ' · video' : '') + (r.rating ? ' · ' + r.rating.toLowerCase() : ''),
      }));
    }

    const rows = [];
    if (text) {
      const q = text.toLowerCase();
      const full = queryTokens(text).join(' ');
      const remote = PAL.remote && PAL.remote.key === full ? PAL.remote : null;
      rows.push({
        kind: 'link', title: full, tag: full,
        sub: 'Search Realbooru for all of these tags', href: tagSearchUrl(text), ico: 'search',
        detail: 'Opens posts matching every tag in the query. Spaces become + in the URL, the same as the site’s own search box.',
      });
      if (remote && remote.suggest.length) {
        rows.push({ kind: 'hdr', title: 'Tag suggestions' });
        remote.suggest.forEach((s) => rows.push({
          kind: 'suggest', value: s, title: s, ico: 'tag',
          sub: 'Complete the tag you are typing',
          detail: 'Replaces the tag you are typing with “' + s + '”.',
        }));
      }
      commandModeRows(text).forEach((r) => rows.push(r));
      if (remote) {
        rows.push({ kind: 'hdr', title: 'Results' });
        if (remote.results === null && !remote.resultsError) {
          rows.push({ kind: 'empty', title: 'Loading results…' });
        } else if (remote.resultsError) {
          rows.push({ kind: 'empty', title: 'Could not load results. The full query still opens on Realbooru.' });
        } else if (!remote.results.length) {
          rows.push({ kind: 'empty', title: 'No posts match this query.' });
        } else {
          remote.results.forEach((r) => rows.push({
            kind: 'fav', rec: r, thumb: r.thumb || null, ico: 'image',
            title: favTitle(r),
            sub: '#' + r.id + (isFav(r.id) ? ' · favorited' : '') + (r.video ? ' · video' : ''),
          }));
        }
      }
      visibleItems()
        .filter((it) => (it.tags + ' #' + it.id).toLowerCase().includes(q))
        .slice(0, 60)
        .forEach((it) => rows.push({
          kind: 'post', item: it, thumb: it.thumb, ico: 'image',
          title: it.tags ? it.tags.slice(0, 120) : 'Post #' + it.id,
          sub: 'On this page · #' + it.id,
        }));
      pageTags(text).forEach((t) => rows.push(t));
      pinnedRows(text).forEach((h) => rows.push(h));
      historyRows(text).forEach((h) => rows.push(h));
      return rows;
    }

    const starCount = starTags().length;
    rows.push({ kind: 'sky', id: 'sky', title: 'Favorite Constellation', sub: starCount + (starCount === 1 ? ' star' : ' stars'), ico: 'star' });
    rows.push({ kind: 'taste', title: 'Taste', sub: FAVS.items.length + ' favorites', ico: 'heart' });
    const pins = pinnedRows('');
    if (pins.length) {
      rows.push({ kind: 'hdr', title: 'Pinned' });
      pins.forEach((h) => rows.push(h));
    }
    const hist = historyRows('').slice(0, 6);
    if (hist.length) {
      rows.push({ kind: 'hdr', title: 'Recent' });
      hist.forEach((h) => rows.push(h));
    }
    const onPage = pageTags('');
    if (onPage.length) {
      rows.push({ kind: 'hdr', title: 'Tags on this page' });
      onPage.slice(0, 15).forEach((t) => rows.push(t));
    }
    if (!hist.length && !onPage.length) {
      rows.push({ kind: 'empty', title: 'Type a tag to search. The site API is offline, so results open on Realbooru.' });
    }
    rows.push({ kind: 'hdr', title: 'Commands' });
    commandRows().slice(0, 5).forEach((c) => rows.push(c));
    rows.push({ kind: 'hdr', title: 'Go to' });
    linkRows().forEach((c) => rows.push(c));
    return rows;
  }

  function favOnlyEmptyText() {
    return 'No favorites yet. Run > Sync site favorites, or press F on a thumbnail.';
  }

  function parseQuery() {
    return {
      prefix: PAL.mode || '',
      text: ((PAL.input && PAL.input.value) || '').trim(),
    };
  }

  /* ==========================================================================
   * command palette: the Settings page
   * Follows "Palette settings" in the enhancer-ui repo (docs/Design-System.md).
   * ======================================================================== */

  // ---------- Previews: small copies of what a setting changes, drawn with gradients ----------
  const PV_COLORS = [['#f97316', '#7c2d12'], ['#38bdf8', '#1e3a8a'], ['#a78bfa', '#312e81'], ['#34d399', '#064e3b'], ['#f472b6', '#831843'], ['#facc15', '#713f12']];
  function pvPaint(node, i) {
    node.style.background = 'linear-gradient(135deg, ' + PV_COLORS[i % PV_COLORS.length].join(', ') + ')';
    return node;
  }
  function pvTiles(count, blur) {
    const box = el('div', 'ds-preview tiles');
    mapN(count, (i) => {
      const tile = box.appendChild(el('div', 'ds-preview-tile' + (i === 1 ? ' on' : '')));
      tile.style.setProperty('--i', i);
      const pic = tile.appendChild(pvPaint(el('i'), i));
      if (blur) pic.style.filter = 'blur(' + blur + 'px)';
      if (settings.showBadges && i % 3 === 1) tile.appendChild(el('span', 'rb-pv-heart')).appendChild(iconNode('heart', 16));
    });
    return box;
  }
  const pvStage = (cls) => el('div', 'ds-preview stage' + (cls ? ' ' + cls : ''));

  const PREVIEWS = {
    tiles: () => pvTiles(8),
    blur: () => pvTiles(8, Number(settings.debugBlurPx) || 0),
    motion() {
      const box = pvTiles(8);
      box.classList.add('rb-pv-move');
      return box;
    },
    backdrop() {
      const box = pvTiles(8, Number(settings.searchBgBlur) || 0);
      box.append(el('i', 'rb-pv-veil'), el('i', 'rb-pv-panel'));
      return box;
    },
    // The page with the bars that are on.
    page() {
      const box = pvStage('rb-pv-page');
      if (!settings.hideHeader) box.appendChild(el('i', 'top'));
      if (!settings.hideSide) box.appendChild(el('i', 'side'));
      const grid = box.appendChild(el('div', 'tiles'));
      mapN(8, (i) => grid.appendChild(pvPaint(el('i'), i)));
      return box;
    },
    font: () => pvFont(fontStackFor(settings.fontFamily), 700),
    logo() {
      const [, stack, weight] = logoStyle(settings.logoFont);
      return pvFont(stack, weight, true);
    },
    insult() {
      const box = pvStage();
      if (!settings.showInsults) return box;
      if (settings.soulsInsults) box.appendChild(el('div', 'rb-pv-souls', 'INSULT DELIVERED'));
      else box.appendChild(pvToast('Something rude', 'heart'));
      return box;
    },
    toast() {
      const box = pvStage();
      box.appendChild(pvToast('Added to favorites.', 'heart'));
      return box;
    },
    mini() {
      const box = pvStage(), mini = pvPaint(el('i', 'rb-pv-mini'), 4);
      mini.style.setProperty('--k', (Number(settings.devMiniSize) || 100) / 100);
      box.append(pvPaint(el('i', 'rb-pv-small'), 4), mini);
      return box;
    },
    skyStyle: () => skyChart(skyModel()),
    sky() {
      const box = pvStage();
      mapN(Math.round(70 * settings.devDust), (i) => {
        const s = box.appendChild(el('i', 'rb-pv-speck'));
        // Fixed positions that look random: the preview is drawn again on every step of a slider.
        s.style.left = (Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1) * 100 + '%';
        s.style.top = (Math.abs(Math.sin(i * 78.233) * 12543.123) % 1) * 100 + '%';
        s.style.opacity = 0.2 + (i % 5) * 0.15;
      });
      const ring = (n, r, cls) => mapN(n, (i) => {
        const o = box.appendChild(el('i', 'rb-pv-orbit ' + cls)), a = (i / n) * 2 * Math.PI;
        o.style.transform = 'translate(' + Math.cos(a) * r + 'px,' + Math.sin(a) * r + 'px)';
        if (cls === 'photo') pvPaint(o, i);
      });
      ring(settings.devOrbitDots, 26, 'dot');
      ring(settings.devFocusPhotos, 105, 'photo');
      box.appendChild(el('span', 'rb-pv-star')).appendChild(iconNode('star', 20));
      return box;
    },
  };
  function pvFont(stack, weight, logo) {
    const box = el('div', 'ds-preview font');
    box.style.setProperty('--sample', stack);
    box.appendChild(el('b', null, logo ? 'REALBOORU' : 'Favorites 0123')).style.fontWeight = weight;
    if (!logo) box.appendChild(el('p', 'rb-pal-detail-body', 'The quick brown fox jumps over the lazy dog.'));
    return box;
  }
  function pvToast(text, ico) {
    const toast = el('div', 'rb-pv-toast');
    toast.append(iconNode(ico, 16), el('span', null, text));
    toast.appendChild(el('i')).style.animationDuration = settings.devToastMs + 'ms';
    return toast;
  }

  // ---------- Rows ----------
  // Each has one control: `toggle` (switch), `range` (slider), `seg` (segment), `swatches` (colors) or `chevron` (opens a page).
  const setRow = (key, ico, title, sub, detail, more) => Object.assign({ kind: 'cmd', id: 'set-' + key, ico, title, sub, detail }, more);

  const setSwitch = (key, ico, title, sub, detail, more) =>
    setRow(key, ico, title, sub, detail, Object.assign({ toggle: !!settings[key], run: () => save(key, !settings[key]) }, more));

  const setSlider = (key, ico, title, sub, detail, [min, max, step, unit], more) =>
    setRow(key, ico, title, sub, detail, Object.assign({
      range: { key, min, max, step, unit },
      turn: (by) => save(key, Math.max(min, Math.min(max, settings[key] + by * step))),
    }, more));

  // `more.value` and `more.pick` replace the plain read and write of the key.
  function setSegment(key, ico, title, sub, detail, options, more) {
    const { value = settings[key], pick = (v) => save(key, v), ...rest } = more || {};
    const at = options.findIndex(([v]) => v === value), last = options.length - 1;
    const go = (i) => { if (i !== at) pick(options[i][0]); };
    return setRow(key, ico, title, sub, detail, Object.assign({
      seg: { labels: options.map((o) => o[1]), index: at },
      pick: go,
      run: () => go((at + 1) % options.length),
      turn: (by) => go(Math.max(0, Math.min(last, at + by))),
    }, rest));
  }

  function settingsGroups() {
    const desktop = (...rows) => (MOBILE ? [] : rows);
    const accent = ACCENT_PRESETS.findIndex(([hex]) => hex.toLowerCase() === settings.accentColor.toLowerCase()), lastAccent = ACCENT_PRESETS.length - 1;
    const pickAccent = (i) => { if (i !== accent) save('accentColor', ACCENT_PRESETS[i][0]); };
    const shake = { words: 'shake wiggle mini preview hover' };
    const sky = { preview: 'sky', words: 'sky constellation stars' };
    const groups = [
      ['Appearance', [
        setRow('accent', 'palette', 'Accent color', '', 'The one color for buttons, focus, selection and highlights.', {
          swatches: ACCENT_PRESETS, pick: pickAccent, preview: 'tiles', words: 'theme colour',
          run: () => pickAccent((accent + 1) % ACCENT_PRESETS.length), turn: (by) => pickAccent(Math.max(0, Math.min(lastAccent, accent + by))),
        }),
        setRow('font', 'type', 'Font', customName(settings.fontFamily) || (FONT_OPTIONS.find(([v]) => v === settings.fontFamily) || [0, settings.fontFamily])[1], 'The typeface of the whole site.',
          { chevron: true, preview: 'font', words: 'typeface typography custom ' + FONT_OPTIONS.map((f) => f[1]).join(' '), run: () => openSettingsView('font') }),
        setRow('logo', 'type', 'Logo font', logoStyle(settings.logoFont)[0], 'The typeface of the name in the header.',
          { chevron: true, preview: 'logo', words: 'typeface typography wordmark custom ' + Object.values(LOGO_FONTS).map((f) => f[0]).join(' '), run: () => openSettingsView('logo') }),
        setSwitch('siteTheme', 'wand', 'Site redesign', 'After a reload', 'Restyles Realbooru itself. Off, only the parts this script adds are styled.', { words: 'theme dark' }),
        ...desktop(
          setSwitch('hideHeader', 'panel', 'Hide the header', 'Comes back at the top edge', 'More room for the grid. The header returns while the pointer is at the top edge.', { preview: 'page', words: 'top bar' }),
          setSwitch('hideSide', 'panel', 'Hide the tag sidebar', 'Comes back at the left edge', 'More room for the grid. The sidebar returns while the pointer is at the left edge.', { preview: 'page', words: 'side bar tags' }),
        ),
        setSlider('searchBgBlur', 'droplet', 'Backdrop blur', 'Behind palette and viewer', 'How much the page blurs behind the palette and the viewer.', [0, 20, 2, ' px'], { preview: 'backdrop', words: 'glass background' }),
        setSlider('motionSpeed', 'gauge', 'Motion speed', 'Higher is faster', 'The speed of every small animation: hearts, toasts, the viewer and the palette.', [50, 200, 25, '%'], { preview: 'motion', words: 'animation' }),
        setSwitch('reduceMotion', 'gauge', 'Reduce motion', 'No animations', 'Turns the animations of the palette and the viewer off.', { words: 'animation accessibility' }),
      ]],
      ['Home and favorites', [
        setSwitch('homeFeed', 'compass', 'Personal feed', 'After a reload', 'The home page shows posts picked from your stars and favorites. Off, it is the site\'s own.', { words: 'for you fyp' }),
        setSwitch('showBadges', 'heart', 'Favorite badges', 'A heart on thumbnails', 'Marks the thumbnails of posts you already favorited.', { preview: 'tiles', words: 'heart' }),
        setRow('name', 'user', 'Display name', settings.displayName || 'gooner', 'The name in the greeting on your favorites page.', {
          words: 'greeting hello',
          run: () => {
            const v = window.prompt('Display name for the favorites greeting', settings.displayName || '');
            if (v != null) save('displayName', String(v).trim().slice(0, 40));
          },
        }),
      ]],
      ['Tags', [
        setSegment('tagsPhone', 'search', 'Tags on phones', '', 'Where the results open when you tap a tag on a phone or tablet: here in the palette, or on the site\'s own page.', [['palette', 'Palette'], ['page', 'Page']], { words: 'tag results mobile open search' }),
        setSegment('tagsDesktop', 'search', 'Tags on desktop', '', 'Where the results open when you click a tag on a computer: here in the palette, or on the site\'s own page.', [['palette', 'Palette'], ['page', 'Page']], { words: 'tag results computer open search' }),
      ]],
      ['Infinite scroll', [
        setSwitch('infiniteSite', 'refresh', 'In the grid', 'Next page near the bottom', 'Loads the next page of the grid before you reach the end.', { words: 'site auto load' }),
        setSwitch('infiniteViewer', 'refresh', 'In the viewer', 'Past the last post', 'Loads the next page when you browse past the last post.', { words: 'auto load' }),
        setSwitch('infinitePalette', 'refresh', 'In the palette', 'Search results', 'Loads more results as you scroll them in the palette.', { words: 'auto load' }),
        setSlider('infinitePreloadPx', 'refresh', 'Preload distance', 'From the bottom', 'How early the next page of the grid starts to load.', [400, 2000, 200, ' px']),
        setSegment('infiniteMaxPages', 'refresh', 'Page limit', '', 'The most pages one visit loads by itself.', [[10, '10'], [20, '20'], [50, '50'], [0, 'None']], { words: 'max auto pages unlimited' }),
        setSwitch('showPaginator', 'refresh', 'Page numbers', 'The site\'s own paginator', 'Keeps the page numbers under the grid.', { words: 'show paginator' }),
      ]],
      ['Viewer', [
        setSegment('devNavIdle', 'maximize', 'Hide controls', '', 'How long the bar at the bottom stays when nothing moves.', [[1500, '1.5 s'], [2600, '2.6 s'], [5000, '5 s'], [0, 'Never']], { words: 'nav bar fade idle' }),
      ]],
      ['Previews', desktop(
        setSlider('devHoverDelay', 'play', 'Hover delay', 'Before a thumbnail plays', 'How long the pointer rests on a video or GIF before it starts.', [0, 800, 50, ' ms'], { words: 'preview thumbnail' }),
        setSwitch('shakePreview', 'image', 'Shake to preview', 'A larger look at a thumbnail', 'Shake the pointer over a thumbnail to open it larger.', shake),
        setSegment('shakeSensitivity', 'image', 'Sensitivity', '', 'How much of a shake it takes.', [['low', 'Low'], ['normal', 'Normal'], ['high', 'High']], shake),
        setSlider('devMiniSize', 'image', 'Preview size', 'Of the shake preview', 'How large the shake preview opens.', [60, 180, 5, '%'], { preview: 'mini', words: shake.words }),
        setSwitch('shakePopSound', 'volume', 'Pop sound', 'With the shake preview', 'A soft pop when the shake preview opens and closes.', { words: shake.words + ' audio' }),
      )],
      ['Toasts and sound', [
        setSwitch('sounds', 'volume', 'Sound effects', 'Soft tones', 'For the viewer, favorites, stars and constellations.', { words: 'audio mute' }),
        setSegment('devToastMs', 'bell', 'Toast duration', '', 'How long a toast stays. The heartbeat follows it.', [[1500, '1.5 s'], [3200, '3.2 s'], [5000, '5 s'], [8000, '8 s']], { preview: 'toast', words: 'notification' }),
        setSwitch('showInsults', 'comment', 'Insult toasts', 'Opening or favoriting a post', 'A random line when you open or favorite a post.', { preview: 'insult' }),
        setSwitch('soulsInsults', 'comment', 'Dark Souls insults', 'A banner and a sword', 'A banner replaces the insult toast, and a drawn sword replaces the heartbeat.', { preview: 'insult', words: 'bonfire' }),
        setSwitch('heartbeatSound', 'volume', 'Heartbeat', 'With an insult toast', 'A lub-dub while an insult is up. Off, the sword of the Dark Souls banner is silent too.', { words: 'sound audio sword' }),
      ]],
      ['Keys and drawer', [
        ...desktop(setSwitch('keyboardNav', 'keyboard', 'Keyboard navigation', 'Arrow keys on the grid', 'The arrow keys move a cursor over the grid, and Enter opens the post.', { words: 'shortcuts' })),
        setSwitch('panicKey', 'keyboard', 'Panic key', 'A quick way out', 'Swaps the page for a plain article. Press it again to return.', { words: 'hide boss shortcuts backtick' }),
        ...desktop(setSwitch('drawerEnabled', 'upload', 'Upload drawer', 'Tag sets and autofill', 'Tag sets, a media list and autofill for uploads. Off, upload pages keep their own style.', { words: 'autofill' })),
      ]],
      ['Sky', [
        setSegment('skyStyle', 'compass', 'Sky style', '', 'Night follows your local time. Antique map draws your constellations in ink on old paper, by candlelight after dark.', [['night', 'Night'], ['antique', 'Antique map']], { preview: 'skyStyle', words: sky.words + ' old vintage parchment theme' }),
        setSwitch('skySuggest', 'constellation', 'Suggestions', 'New constellations', 'Tags that keep sharing your favorites show up as a dashed constellation, one at a time. Worked out on this device.', sky),
        setSlider('devDust', 'constellation', 'Dust', 'Background specks', 'How many specks the Sky draws. Lower is lighter on slow machines.', [0.25, 2, 0.25, '×'], sky),
        setSlider('devOrbitDots', 'constellation', 'Hover dots', 'Around a star', 'The dots that circle a star under the pointer.', [1, 8, 1, ''], sky),
        setSlider('devFocusPhotos', 'constellation', 'Focus photos', 'Around an open star', 'The most favorites that orbit a star once you click its name.', [4, 16, 1, ''], sky),
        setSegment('devWobble', 'constellation', 'Star wobble', '', 'How springy stars are when you drag them.', [['off', 'Off'], ['loose', 'Loose'], ['default', 'Mid'], ['tight', 'Tight']], { words: sky.words + ' default' }),
        // An older switch could turn these two off, so "Off" reads and clears it.
        setSegment('devShootRate', 'constellation', 'Shooting stars', '', 'How often they cross the Sky.', [[0, 'Off'], [0.5, 'Few'], [1, 'Some'], [2, 'Many']],
          { words: sky.words, value: settings.fxShoot ? settings.devShootRate : 0, pick: (v) => { store('fxShoot', true); save('devShootRate', v); } }),
        setSegment('devSkyEvents', 'constellation', 'Satellite', '', 'How often the satellite crosses the Sky. Click it to hear it.', [['off', 'Off'], ['rare', 'Rare'], ['often', 'Often']],
          { words: sky.words + ' events', value: settings.fxSat ? settings.devSkyEvents : 'off', pick: (v) => { store('fxSat', true); save('devSkyEvents', v); } }),
      ]],
      ['Developer', [
        setSwitch('debugBlur', 'image', 'Debug blur', 'For screenshots', 'Blurs every image and video, so a screenshot can be shared.', { preview: 'blur', words: 'screenshot censor hide privacy' }),
        setSlider('debugBlurPx', 'image', 'Blur strength', 'Of the debug blur', 'How strong the debug blur is.', [0, 24, 2, ' px'], { preview: 'blur', words: 'screenshot' }),
        setSegment('devHistoryMax', 'search', 'Search history', '', 'How many recent searches the palette keeps.', [[10, '10'], [20, '20'], [50, '50'], [100, '100']], { words: 'recent searches' }),
        setSegment('devScanThreads', 'terminal', 'Scan threads', '', 'How many posts a tag scan reads at once. Fewer is gentler on the site.', [[1, '1'], [3, '3'], [6, '6']]),
        setRow('reset', 'back15', PAL.armed ? 'Reset all settings?' : 'Reset settings', PAL.armed ? 'Press again to confirm' : 'Back to the defaults',
          'Puts every setting back to its default. Your stars, favorites and added fonts stay.', { armed: !!PAL.armed, words: 'defaults', run: resetSettings }),
      ]],
      ['Info', [DATA_ROW, { kind: 'info', id: 'info', title: 'Realbooru Enhancer', sub: 'Version ' + VERSION, words: 'info about shortcuts keys help credits', ico: 'info' }]],
    ];
    return groups.filter((g) => g[1].length);
  }

  function resetSettings() {
    if (!PAL.armed) { PAL.armed = 'set-reset'; return; }
    PAL.armed = null;
    Object.entries(defaults).forEach(([k, v]) => { settings[k] = v; GM_setValue(k, v); });
    mobileLimits();
    cloudTouch();
    apply();
    showToast('Settings are back to the defaults.', 'neutral');
  }

  /* ==========================================================================
   * command palette: DOM, rendering, keys
   * ======================================================================== */
  const MODE_CHIP = { '': '', '/': 'Search', '>': 'Commands', '*': 'Favorites' };

  function ensurePalette() {
    if (document.getElementById('rb-pal-backdrop')) return;

    const backdrop = el('div', 'rb-root ds-root ds-backdrop');
    backdrop.id = 'rb-pal-backdrop';
    backdrop.innerHTML = `
      <div id="rb-pal" class="ds-panel" role="dialog" aria-label="Command palette">
        <div class="ds-panel-head">
          <span class="rb-pal-mode" id="rb-pal-mode"></span>
          <input id="rb-pal-input" type="text" placeholder="Search, or type / &gt; * to pick a mode" autocomplete="off" spellcheck="false">
          <span class="ds-panel-chip" id="rb-pal-chip" hidden></span>
        </div>
        <div class="rb-pal-prefixes" id="rb-pal-prefixes">
          <button type="button" data-prefix="/"><b>/</b>Search</button>
          <button type="button" data-prefix="&gt;"><b>&gt;</b>Commands</button>
          <button type="button" data-prefix="*"><b>*</b>Favorites</button>
        </div>
        <div class="ds-panel-body">
          <div class="ds-list" id="rb-pal-list" role="listbox"></div>
          <div class="ds-detail" id="rb-pal-detail"></div>
        </div>
        <div class="ds-panel-foot"></div>
      </div>`;
    document.body.appendChild(backdrop);

    PAL.backdrop = backdrop;
    PAL.input = backdrop.querySelector('#rb-pal-input');
    PAL.list = backdrop.querySelector('#rb-pal-list');
    PAL.detail = backdrop.querySelector('#rb-pal-detail');
    PAL.chip = backdrop.querySelector('#rb-pal-chip');
    PAL.modeIco = backdrop.querySelector('#rb-pal-mode');
    PAL.foot = backdrop.querySelector('.ds-panel-foot');
    PAL.prefixRow = backdrop.querySelector('#rb-pal-prefixes');
    const head = backdrop.querySelector('.ds-panel-head');
    const back = el('button', 'rb-pal-back');
    back.type = 'button';
    back.setAttribute('aria-label', 'Back');
    back.appendChild(iconNode('back', 18));
    back.addEventListener('click', palBack);
    head.prepend(back);
    if (MOBILE) {
      PAL.input.placeholder = 'Search tags or jump to…';
      const x = el('button', 'rb-pal-x');
      x.type = 'button';
      x.setAttribute('aria-label', 'Close palette');
      x.appendChild(iconNode('x', 18));
      x.addEventListener('click', closePalette);
      head.appendChild(x);
    }

    // Auto-load more palette search results when the list is scrolled near the bottom.
    PAL.list.addEventListener('scroll', () => {
      if (!settings.infinitePalette) return;
      const remote = PAL.remote;
      if (!remote || !remote.results || remote.loadingMore || remote.hasMore === false) return;
      const max = Number(settings.infiniteMaxPages) || 0;
      if (max > 0 && (remote.loadedPages || 0) >= max) {
        remote.hasMore = false;
        return;
      }
      const el = PAL.list;
      if (el.scrollHeight - el.scrollTop - el.clientHeight > 180) return;
      remote.loadingMore = true;
      const nextPid = remote.nextPid || remote.results.length;
      fetchListPage(remote.key, nextPid).then((html) => {
        const extra = parseFavPage(html);
        if (extra.length) {
          remote.results = remote.results.concat(extra);
          remote.nextPid = nextPid + 50;
          remote.loadedPages = (remote.loadedPages || 0) + 1;
          remote.hasMore = extra.length >= 40 && !(max > 0 && remote.loadedPages >= max);
        } else {
          remote.hasMore = false;
        }
      }).catch(() => { remote.hasMore = false; }).finally(() => {
        remote.loadingMore = false;
        if (PAL.open) renderPalette(true);
      });
    });

    backdrop.addEventListener('mousedown', (e) => {
      if (e.target === backdrop) closePalette();
    });
    // Clicks in the list or detail pane keep focus in the input. Form fields there take the focus themselves.
    [PAL.list, PAL.detail].forEach((n) => n.addEventListener('mousedown', (e) => {
      if (e.target.closest('input, textarea, select, label')) return; // a slider gives the focus back when it is let go
      if (n === PAL.list || !e.target.closest('button')) e.preventDefault();
      focusPalInput();
    }));

    // In place, not renderPalette(): a new row would end the drag.
    PAL.list.addEventListener('input', (e) => {
      const index = [...PAL.list.querySelectorAll('.ds-row')].indexOf(e.target.closest('.ds-row'));
      if (index !== PAL.index) selectRow(index);
      const r = PAL.rows[index];
      store(r.range.key, Number(e.target.value));
      DS.setRange(e.target, settings[r.range.key]);
      renderDetail(r);
    });
    PAL.list.addEventListener('change', () => focusPalInput());

    // Esc inside a form field in the detail pane goes back to the search box.
    PAL.detail.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !e.target.matches('.rb-cf-in')) return;
      e.preventDefault();
      e.stopPropagation();
      focusPalInput();
    });

    PAL.input.addEventListener('input', () => {
      const v = PAL.input.value;
      // On its own, a prefix switches the mode from anywhere, also from the Settings page.
      if (PAL.mode ? /^[/>*]$/.test(v) : /^[/>*]/.test(v)) {
        PAL.mode = v.charAt(0);
        PAL.input.value = v.slice(1);
      }
      openMode(PAL.mode);
      if (MOBILE) palUndrill();
      renderPalette(false);
      scheduleRemote();
    });

    PAL.input.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      // With the Sky on screen, letters do not search: they spell Easter egg words instead.
      const cvs = PAL.detail.querySelector('canvas.rb-sky');
      if (cvs && cvs.isConnected && !PAL.input.value && !PAL.mode && /^[a-z ]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        SKY.typed = ((SKY.typed || '') + e.key.toLowerCase()).slice(-6);
        const hit = Object.keys(SKY_WORDS).find((w) => SKY.typed.endsWith(w));
        if (hit) { (SKY.queue || (SKY.queue = [])).push(SKY_WORDS[hit]); SKY.typed = ''; }
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        stepPalette(e.key === 'ArrowDown' ? 1 : -1);
      } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && canTurn(PAL.rows[PAL.index])) {
        e.preventDefault();
        PAL.rows[PAL.index].turn(e.key === 'ArrowRight' ? 1 : -1);
      } else if (e.key === 'PageDown' || e.key === 'PageUp') {
        e.preventDefault();
        for (let i = 0; i < 8; i++) stepPalette(e.key === 'PageDown' ? 1 : -1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        activatePalette(e.ctrlKey || e.metaKey);
      } else if ((e.key === 'p' || e.key === 'P') && e.ctrlKey) {
        e.preventDefault();
        const r = PAL.rows[PAL.index];
        const q = r && r.tag ? r.tag : parseQuery().text;
        if (q) {
          togglePin(q);
          renderPalette(true);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (SKY.closeFocus && SKY.closeFocus()) {
          // backed out of a focused star
        } else if (PAL.settingsView) {
          leaveSettingsView();
        } else if (PAL.input.value || PAL.mode) {
          PAL.input.value = '';
          openMode('');
          renderPalette(false);
        } else {
          closePalette();
        }
      } else if (e.key === 'Backspace' && !PAL.input.value) {
        if (PAL.settingsView) {
          e.preventDefault();
          leaveSettingsView();
        } else if (PAL.mode) {
          e.preventDefault();
          PAL.mode = '';
          renderPalette(false);
        }
      } else if (!PAL.mode && !PAL.input.value && (e.key === '/' || e.key === '>' || e.key === '*')) {
        e.preventDefault();
        openMode(e.key);
        renderPalette(false);
      }
    });

    PAL.prefixRow.querySelectorAll('button[data-prefix]').forEach((b) => {
      b.addEventListener('click', () => {
        openMode(b.dataset.prefix);
        PAL.input.value = '';
        focusPalInput();
        renderPalette(false);
      });
    });
  }

  // Mobile: Sky, Taste and Info open full-screen inside the sheet, with a Back button.
  function palDrilled() { return !!(MOBILE && PAL.backdrop && PAL.backdrop.querySelector('#rb-pal.drill')); }
  function palDrill(row) {
    const box = PAL.backdrop && PAL.backdrop.querySelector('#rb-pal');
    if (!box) return;
    box.classList.add('drill');
    PAL.input.readOnly = true; // keep the keyboard down while a pane is open
    PAL.input.blur();
    requestAnimationFrame(() => renderDetail(row));
    syncBack();
  }
  function palUndrill() {
    const box = PAL.backdrop && PAL.backdrop.querySelector('#rb-pal');
    if (!box || !box.classList.contains('drill')) return;
    box.classList.remove('drill');
    PAL.input.readOnly = false;
    PAL.detail.textContent = '';
    syncBack();
  }

  // How many times Back works before the palette is on its first page.
  function palDepth() {
    const pane = palDrilled() && PAL.settingsView !== 'cfont' ? 1 : 0;
    return pane + (PAL.settingsView ? PAL.trail.filter(([view]) => view).length : 0) + (PAL.mode || PAL.settingsView ? 1 : 0);
  }

  // The Back button: closes a pane, then a settings page, then leaves the mode.
  function palBack() {
    if (palDrilled() && PAL.settingsView !== 'cfont') { palUndrill(); return; }
    PAL.input.value = '';
    if (PAL.settingsView && PAL.trail.some(([view]) => view)) leaveSettingsView();
    else { openMode(''); renderPalette(false); }
    focusPalInput();
  }

  // Name + stylesheet URL form for a custom font. Saves, applies, then returns to the picker.
  function renderCustomFontForm(d, target) {
    d.appendChild(el('div', 'ds-detail-title', 'New font'));
    const note = document.createElement('div');
    note.className = 'rb-cf-note';
    note.textContent = 'The name must match the font family declared by the stylesheet.';
    d.appendChild(note);

    const form = document.createElement('form');
    form.className = 'rb-cf-form';
    form.noValidate = true;
    const field = (label, type, ph) => {
      const lab = document.createElement('label');
      lab.textContent = label;
      const inp = document.createElement('input');
      inp.className = 'rb-cf-in';
      inp.type = type;
      inp.placeholder = ph;
      inp.autocomplete = 'off';
      inp.spellcheck = false;
      lab.appendChild(inp);
      form.appendChild(lab);
      return inp;
    };
    const nameIn = field('Name', 'text', '');
    nameIn.maxLength = 40;
    const urlIn = field('Stylesheet URL', 'url', 'https://');
    const err = document.createElement('div');
    err.className = 'rb-cf-err';
    err.setAttribute('role', 'alert');
    const go = document.createElement('button');
    go.type = 'submit';
    go.className = 'rb-btn';
    go.textContent = 'Add font';
    form.append(err, go);
    d.appendChild(form);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = nameIn.value.trim();
      const url = urlIn.value.trim();
      if (!CF_NAME_RE.test(name)) { err.textContent = 'Use 1 to 40 letters, digits, spaces, _ or -.'; nameIn.focus(); return; }
      if (!CF_URL_RE.test(url)) { err.textContent = 'The URL must start with https:// and contain no spaces.'; urlIn.focus(); return; }
      if (CUSTOM_FONTS.some((f) => f.name === name)) { err.textContent = 'A custom font has that name already.'; nameIn.focus(); return; }
      if (CUSTOM_FONTS.length >= 20) { err.textContent = 'The limit is 20 custom fonts. Remove one first.'; return; }
      CUSTOM_FONTS = [...CUSTOM_FONTS, { name, url }];
      persistCustomFonts();
      loadCustomFonts();
      palUndrill();
      save(target === 'logo' ? 'logoFont' : 'fontFamily', 'custom:' + name);
      leaveSettingsView();
    });
    nameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); urlIn.focus(); } });
    if (!MOBILE) nameIn.focus();
  }

  // Leaves any settings page for the list of a mode.
  function openMode(mode) {
    PAL.mode = mode;
    PAL.settingsView = null;
    PAL.trail = [];
  }

  // Left and right change the selected value. Once there is text they move the cursor.
  function canTurn(r) { return !!(r && r.turn && !PAL.input.value); }

  // What Enter does on a row, for the footer.
  function enterLabel(r) {
    if (r && r.kind === 'const') return 'Go there';
    if (r && (r.kind === 'sky' || r.kind === 'taste')) return r.kind === 'sky' ? 'Open' : '';
    if (!r) return !PAL.mode || PAL.mode === '/' ? 'Search' : '';
    if (r.kind === 'post' || r.kind === 'fav') return 'Open in viewer';
    if (r.kind === 'suggest') return 'Complete';
    if (r.kind === 'link') return 'Search';
    if (r.kind !== 'cmd' || r.range) return '';
    if (typeof r.toggle === 'boolean') return 'Toggle';
    if (r.turn) return 'Next';
    if (r.chevron) return 'Open';
    if (String(r.id).startsWith('back')) return 'Back';
    return PAL.settingsView ? 'Select' : 'Run';
  }

  function renderFoot(row) {
    const left = [[['\u2191', '\u2193'], 'Move']], label = enterLabel(row);
    if (canTurn(row)) left.push([['\u2190', '\u2192'], 'Change']);
    if (label) left.push([['Enter'], label]);
    DS.footer(PAL.foot, left, [[['Esc'], PAL.settingsView ? 'Back' : PAL.input.value || PAL.mode ? 'Clear' : 'Close']]);
  }

  function renderDetail(row) {
    renderFoot(row);
    const d = PAL.detail;
    d.textContent = '';
    d.classList.remove('rb-pal-detail-sky');
    const inSky = PAL.settingsView === 'sky';
    if (!row && !inSky) {
      d.appendChild(el('div', 'ds-detail-title', 'Command palette'));
      return;
    }

    if (row && row.kind === 'sky' && !MOBILE) { renderSkySummary(d); return; }
    if (!inSky && row.kind === 'form') { renderCustomFontForm(d, row.target); return; }
    if (!inSky && row.kind === 'info') { renderInfoPane(d); return; }
    if (!inSky && row.kind === 'data') { renderDataPane(d); return; }
    if (inSky || row.kind === 'sky') {
      try { renderSkyPane(d); } catch (e) {
        console.error('[Realbooru Enhancer] Sky:', e);
        { const h = el('div', 'rb-sky-hint', 'Sky error: ' + (e && e.message ? e.message : e) + '\n' + String(e && e.stack || '').split('\n').slice(1, 6).map(stackLine).join('\n')); h.style.whiteSpace = 'pre-wrap'; d.appendChild(h); }
      }
      return;
    }
    if (row.kind === 'taste') { renderTastePane(d); return; }

    if (row.kind === 'post' || row.kind === 'fav') {
      const it = row.item || row.rec;
      if (it.thumb) {
        const img = el('img', 'rb-detail-thumb');
        img.alt = '';
        img.src = it.thumb;
        d.appendChild(img);
      }
      d.appendChild(el('div', 'ds-detail-title', 'Post #' + it.id));
      d.appendChild(el('div', 'rb-pal-detail-sub',
        (it.video ? 'Video' : 'Image') + (isFav(it.id) ? ' · favorited' : '')));
      // The listing's title splits multi-word tags, so the real list comes from the post page.
      const tagsHost = el('div', 'rb-pal-tags');
      tagsHost.appendChild(el('div', 'rb-card-empty', 'Loading tags…'));
      d.appendChild(tagsHost);
      if (it.id) {
        fetchPostDetails(it.id)
          .then((det) => { if (tagsHost.isConnected) renderTagGroups(tagsHost, det.tags); })
          .catch(() => { if (tagsHost.isConnected) tagsHost.replaceChildren(el('div', 'rb-card-empty', 'Could not load tags.')); });
      }

      const actions = el('div', 'ds-detail-actions');
      const open = el('button', 'rb-btn', 'Open in viewer');
      open.type = 'button';
      open.addEventListener('click', () => activatePalette());
      const fav = el('button', 'rb-btn rb-btn-ghost', isFav(it.id) ? 'Unfavorite' : 'Favorite');
      fav.type = 'button';
      fav.addEventListener('click', () => {
        toggleFavorite(it).then(() => renderPalette(true));
      });
      actions.append(open, fav);
      d.appendChild(actions);
      return;
    }

    d.appendChild(el('div', 'ds-detail-title', row.title || ''));
    if (row.kind === 'cmd') {
      d.appendChild(el('p', null, row.detail || row.sub || ''));
      if (row.fam) d.appendChild(pvFont(row.fam, row.famW || 700, PAL.settingsView === 'logo'));
      else if (row.preview) d.appendChild(PREVIEWS[row.preview]());
      return;
    }
    if (row.sub) d.appendChild(el('div', 'rb-pal-detail-sub', row.sub));
    if (row.detail) d.appendChild(el('div', 'rb-pal-detail-body', row.detail));
    if (row.kind === 'link' && row.tag) {
      const bar = el('div', 'ds-detail-actions');
      const site = el('button', 'rb-btn rb-btn-ghost', 'Open on site');
      site.type = 'button';
      site.addEventListener('click', () => openSearch(row.tag, true));
      bar.append(site);

      d.appendChild(bar);
    }

  }

  function renderPalette(keepIndex) {
    ensurePalette();
    const { prefix, text } = parseQuery();

    let chipLabel = MODE_CHIP[prefix] || '';
    if (PAL.settingsView) chipLabel = VIEW_NAMES[PAL.settingsView];
    PAL.chip.textContent = chipLabel;
    PAL.chip.hidden = !chipLabel;
    if (chipLabel && chipLabel !== PAL.lastChip) retrig(PAL.chip, 'rb-morph', 500);
    PAL.lastChip = chipLabel;

    PAL.prefixRow.hidden = !!(prefix || PAL.settingsView);
    PAL.backdrop.querySelector('#rb-pal').classList.toggle('inner', PAL.prefixRow.hidden);
    PAL.backdrop.querySelector('#rb-pal').classList.toggle('sky', PAL.settingsView === 'sky');
    PAL.prefixRow.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('on', b.dataset.prefix === prefix);
    });

    const icoName = PAL.settingsView === 'sky' ? 'constellation' : PAL.settingsView ? 'settings' : prefix === '>' ? 'cmd' : prefix === '*' ? 'heart' : 'search';
    PAL.modeIco.replaceChildren(iconNode(icoName, 18));
    if (PAL.lastIco && PAL.lastIco !== icoName) retrig(PAL.modeIco, 'rb-morph', 500);
    PAL.lastIco = icoName;

    const built = buildRows();
    PAL.rows = built.filter((r) => r.kind !== 'hdr' && r.kind !== 'empty');
    if (!keepIndex) PAL.index = 0;
    PAL.index = Math.min(PAL.index, Math.max(0, PAL.rows.length - 1));

    const modeKey = prefix + '|' + (PAL.settingsView || '');
    const stag = modeKey !== PAL.lastMode && !moOff();
    PAL.lastMode = modeKey;
    const list = PAL.list, scroll = keepIndex ? list.scrollTop : 0;
    const hl = list.querySelector('.ds-hl'); // kept, so it slides from the row where it was
    list.textContent = '';
    if (hl) list.appendChild(hl);
    if (!built.length) {
      list.appendChild(el('div', 'rb-pal-empty', 'Nothing here.'));
      renderDetail(null);
      return;
    }

    let selectable = -1;
    built.forEach((r) => {
      if (r.kind === 'hdr') {
        list.appendChild(el('div', 'ds-section', r.title));
        return;
      }
      if (r.kind === 'empty') {
        list.appendChild(el('div', 'rb-pal-empty', r.title));
        return;
      }
      selectable += 1;
      const idx = selectable;
      const row = el('div', 'ds-row' + (idx === PAL.index ? ' sel' : '') + (r.armed ? ' armed' : ''));
      row.setAttribute('role', 'option');
      if (stag && idx < 9) { row.classList.add('rb-stag'); row.style.setProperty('--i', String(idx)); }

      const ico = el('div', 'ds-row-ico' + (r.thumb ? ' thumb' : ''));
      if (r.thumb) {
        const img = el('img');
        img.alt = '';
        img.loading = 'lazy';
        img.src = r.thumb;
        ico.appendChild(img);
      } else {
        ico.appendChild(iconNode(r.ico || 'search', 16));
        if (r.tint) ico.style.color = 'color-mix(in srgb, ' + r.tint + ' 80%, #fff)';
        if (r.dashed) ico.classList.add('rb-sky-new');
      }

      const txt = el('div', 'ds-row-txt');
      const tt = el('div', 'ds-row-title', r.title);
      if (r.fam) { tt.style.setProperty('font-family', r.fam, 'important'); if (r.famW) tt.style.fontWeight = String(r.famW); }
      txt.appendChild(tt);
      if (r.sub) txt.appendChild(el('div', 'ds-row-sub', r.sub));
      row.append(ico, txt);

      row.appendChild(rowControl(r));
      row.addEventListener('mousemove', (e) => {
        // Touch opens the detail on a tap. A row that slides under a still pointer is not a hover, and a drag keeps its row.
        if (MOBILE || e.buttons || idx === PAL.index || (!e.movementX && !e.movementY)) return;
        selectRow(idx);
      });
      row.addEventListener('click', (e) => {
        if (idx !== PAL.index) selectRow(idx);
        if (MOBILE && ['sky', 'taste', 'info', 'data', 'form'].includes(r.kind)) { palDrill(r); return; }
        const option = e.target.closest('[data-i]');
        if (option) r.pick(Number(option.dataset.i));
        else if (!r.turn) activatePalette(); // a click beside a slider or a segment only selects the row
      });
      list.appendChild(row);
    });

    placeHl();
    list.scrollTop = scroll;
    if (!MOBILE || palDrilled()) renderDetail(PAL.rows[PAL.index] || null);
    syncBack();
  }

  // The one control of a row. A changed switch or segment starts at its old value and slides.
  function rowControl(r) {
    const end = el('span', 'ds-row-end');
    const slide = (value, show) => {
      const was = PAL.shown[r.id];
      PAL.shown[r.id] = value;
      if (was === undefined || was === value || moOff()) { show(value); return; }
      show(was);
      requestAnimationFrame(() => requestAnimationFrame(() => show(value)));
    };
    if (typeof r.toggle === 'boolean') {
      const sw = end.appendChild(el('span', 'ds-switch'));
      sw.setAttribute('role', 'switch');
      sw.setAttribute('aria-label', r.title);
      sw.appendChild(el('i'));
      slide(r.toggle, (on) => sw.setAttribute('aria-checked', on ? 'true' : 'false'));
    } else if (r.range) {
      end.appendChild(DS.range(r.title, r.range, settings[r.range.key]));
    } else if (r.seg) {
      const seg = end.appendChild(el('span', 'ds-seg'));
      seg.setAttribute('role', 'group');
      seg.setAttribute('aria-label', r.title);
      seg.style.setProperty('--n', String(r.seg.labels.length));
      seg.appendChild(el('i'));
      const all = r.seg.labels.map((label, i) => {
        const b = seg.appendChild(el('button', null, label));
        b.type = 'button';
        b.tabIndex = -1;
        b.dataset.i = i;
        return b;
      });
      slide(r.seg.index, (at) => all.forEach((b, i) => b.setAttribute('aria-pressed', i === at ? 'true' : 'false')));
    } else if (r.swatches) {
      r.swatches.forEach(([hex, name], i) => {
        const b = end.appendChild(el('button', 'ds-swatch'));
        b.type = 'button';
        b.tabIndex = -1;
        b.dataset.i = i;
        b.style.setProperty('--swatch', hex);
        b.setAttribute('aria-pressed', settings.accentColor.toLowerCase() === hex.toLowerCase() ? 'true' : 'false');
        setTip(b, name);
      });
    } else if (r.chevron) {
      end.appendChild(iconNode('chevron', 14));
    }
    return end;
  }

  // One highlight that slides between rows instead of each row lighting up on its own.
  function placeHl() {
    const sel = PAL.list.querySelector('.ds-row.sel');
    let hl = PAL.list.querySelector('.ds-hl');
    if (!sel) { if (hl) hl.remove(); return; }
    const top = 'translateY(' + sel.offsetTop + 'px)';
    if (!hl) { // placed before it enters the page, or it would slide down from the top
      hl = el('div', 'ds-hl');
      hl.style.transform = top;
      PAL.list.insertBefore(hl, PAL.list.firstChild);
    }
    hl.style.transform = top;
  }

  function selectRow(index, scroll) {
    PAL.index = index;
    const r = PAL.rows[index];
    // Moving away takes the second press of "Reset settings" back.
    if (PAL.armed && (!r || r.id !== PAL.armed)) { PAL.armed = null; renderPalette(true); }
    const nodes = PAL.list.querySelectorAll('.ds-row');
    nodes.forEach((n, i) => { n.classList.toggle('sel', i === index); n.setAttribute('aria-selected', i === index ? 'true' : 'false'); });
    placeHl();
    if (scroll && nodes[index]) nodes[index].scrollIntoView({ block: 'nearest' });
    // The Sky keeps running while you move through its list.
    if (PAL.settingsView === 'sky' && PAL.detail.querySelector('canvas.rb-sky')) { renderFoot(r); if (r) SKY.point(r.members); return; }
    if (!MOBILE || palDrilled()) renderDetail(r || null);
  }

  function stepPalette(dir) {
    if (PAL.rows.length) selectRow((PAL.index + dir + PAL.rows.length) % PAL.rows.length, true);
  }

  // Puts a query in the palette input and loads its results here.
  function loadQueryInPalette(q) {
    const query = queryTokens(q).join(' ');
    if (!query) return;
    pushSearchHistory(query);
    if (!PAL.open) openPalette();
    // Out of the Sky, Taste or a settings page: they would stay in front of the results.
    openMode('');
    if (MOBILE) palUndrill();
    PAL.input.value = query;
    PAL.index = 0;
    renderPalette(false);
    scheduleRemote();
    focusPalInput();
  }

  // A tapped tag opens where Settings says. On the page, the viewer stays open for the way back.
  function openTag(q) {
    if (settings[MOBILE ? 'tagsPhone' : 'tagsDesktop'] === 'page') { openSearch(q, true); return; }
    closeViewer();
    loadQueryInPalette(q);
  }

  // Enter loads the search here. navigate = true (Ctrl+Enter) opens it on the site, same tab.
  function openSearch(q, navigate) {
    const query = queryTokens(q).join(' ');
    if (!query) return;
    if (navigate) {
      pushSearchHistory(query);
      location.href = tagSearchUrl(query);
      return;
    }
    loadQueryInPalette(query);
  }

  function activatePalette(navigate) {
    const r = PAL.rows[PAL.index];
    if (!r) {
      // Command and favorites modes never run a search on Enter with no match.
      if (PAL.mode === '>' || PAL.mode === '*') return;
      const { text } = parseQuery();
      openSearch(text, navigate);
      return;
    }
    if (r.kind === 'cmd' && r.run) {
      r.run();
      if (PAL.open) renderPalette(true);
      return;
    }
    if (r.kind === 'sky') { if (!MOBILE) openSkyView(); return; }
    if (r.kind === 'const') { SKY.fly(r.members); return; }
    if (r.kind === 'taste' || r.kind === 'info' || r.kind === 'data' || r.kind === 'form') return;
    if (r.kind === 'suggest') {
      applySuggestion(r.value);
      return;
    }
    if (r.kind === 'post' || r.kind === 'fav') {
      // Open the viewer over the same kind of list the user is looking at.
      const same = PAL.rows.filter((x) => x.kind === r.kind);
      const items = same.map((x) => (x.kind === 'post' ? x.item : x.rec));
      const idx = same.indexOf(r);
      // When these rows came from a palette tag search, continue that query.
      let queryCtx = null;
      const remote = PAL.remote;
      if (remote && remote.key && remote.results && r.kind === 'fav') {
        queryCtx = {
          tags: remote.key,
          nextPid: remote.nextPid || remote.results.length,
          hasMore: remote.hasMore !== false,
          loading: false,
          loadedPages: remote.loadedPages || 0,
        };
      }
      closePalette();
      openViewer(items, idx, true, queryCtx);
      return;
    }
    if (r.href) {
      openSearch(r.tag || r.title, navigate);
    }
  }

  /* ---------- pinned searches ---------- */
  const PIN_KEY = 'rb_search_pins';

  function getPins() {
    try {
      const v = jparse(getPref(PIN_KEY, '[]'));
      return Array.isArray(v) ? v.map(String) : [];
    } catch (e) { return []; }
  }

  // Returns true when the search is now pinned.
  function togglePin(q) {
    const query = queryTokens(q).join(' ');
    if (!query) return false;
    const pins = getPins();
    const i = pins.indexOf(query);
    if (i >= 0) pins.splice(i, 1);
    else pins.unshift(query);
    try { setPref(PIN_KEY, jstr(pins.slice(0, 30))); } catch (e) { /* storage unavailable */ }
    return i < 0;
  }

  function pinnedRows(filter) {
    const q = (filter || '').toLowerCase();
    return getPins()
      .filter((t) => !q || t.toLowerCase().includes(q))
      .map((t) => ({
        kind: 'link', title: t, tag: t, sub: 'Pinned search', ico: 'search',
        href: tagSearchUrl(t),
      }));
  }

  // Reopening restores the last mode, query, settings panel and selection.
  function openPalette() {
    ensurePalette();
    if (PAL.open) return;
    if (typeof closeShakePreview === 'function') closeShakePreview({ silent: true });
    PAL.open = true;
    sfx('palOpen');
    PAL.backdrop.classList.add('open');
    renderPalette(true);
    focusPalette();
  }

  // On phones only a tap on the field focuses it: any focus from code can open the keyboard.
  function focusPalInput() { if (PAL.input && !MOBILE) PAL.input.focus(); }

  // Focus is set now and again after the overlay has painted, so the first key lands in the input.
  function focusPalette() {
    if (MOBILE) return;
    const place = () => {
      if (!PAL.open || !PAL.input) return;
      focusPalInput();
      const n = PAL.input.value.length;
      try { PAL.input.setSelectionRange(n, n); } catch (e) { /* not focusable yet */ }
    };
    place();
    requestAnimationFrame(place);
    [50, 150, 300].forEach((ms) => setTimeout(place, ms));
  }

  function closePalette() {
    PAL.lastMode = undefined;
    if (!PAL.open) return;
    PAL.open = false;
    PAL.armed = null;
    if (MOBILE) palUndrill();
    sfx('palClose');
    if (PAL.backdrop) PAL.backdrop.classList.remove('open');
    if (PAL.input) PAL.input.blur();
    syncBack();
  }

  /* ==========================================================================
   * keys: one router, in capture phase on window.
   * Order: palette Shift+Space toggle, then the open overlay, then the grid cursor.
   * ======================================================================== */
  // Up up down down left right left right B A: a meteor shower across whatever page you are on.
  const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  let konamiAt = 0;
  function konamiKey(e) {
    const k = e.key.toLowerCase();
    if (k === KONAMI[konamiAt]) konamiAt++;
    else konamiAt = k === KONAMI[0] ? 1 : 0;
    if (konamiAt === KONAMI.length) { konamiAt = 0; meteorShower(); }
  }

  function meteorShower() {
    showToast('Meteor shower', 'pink');
    startHeartbeat();
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483646';
    const dpr = window.devicePixelRatio || 1;
    const W = window.innerWidth;
    const H = window.innerHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    document.body.appendChild(cv);
    const ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);
    const rocks = [];
    const t0 = performance.now();
    let last = t0;
    const frame = (t) => {
      const dt = Math.min(48, t - last);
      last = t;
      const age = t - t0;
      if (age < 5200 && Math.random() < 0.5) {
        rocks.push({ x: Math.random() * W * 1.3, y: -40, vx: -(0.5 + Math.random() * 0.6), vy: 0.8 + Math.random() * 0.8, len: 90 + Math.random() * 140, w: 1 + Math.random() * 1.6 });
      }
      ctx.clearRect(0, 0, W, H);
      for (let i = rocks.length - 1; i >= 0; i--) {
        const p = rocks[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y > H + 80 || p.x < -200) { rocks.splice(i, 1); continue; }
        const m = Math.hypot(p.vx, p.vy);
        const g = ctx.createLinearGradient(p.x, p.y, p.x - (p.vx / m) * p.len, p.y - (p.vy / m) * p.len);
        g.addColorStop(0, 'rgba(255,255,255,0.95)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = p.w;
        ctx.lineCap = 'round';
        ctx.shadowColor = settings.accentColor;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - (p.vx / m) * p.len, p.y - (p.vy / m) * p.len);
        ctx.stroke();
      }
      if (age > 5200 && !rocks.length) { cv.remove(); return; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  function onKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const typing = e.target instanceof Element &&
      e.target.matches('input, textarea, select, [contenteditable]');
    if (!typing) konamiKey(e);
    const isShiftSpace = e.shiftKey && (e.code === 'Space' || e.key === ' ');
    const openMenu = document.querySelector('.rb-hdr.open');
    if (e.key === 'Escape' && openMenu && !VIEW.open && !PAL.open) { openMenu.classList.remove('open'); return; }

    if (isShiftSpace && (!typing || e.target === PAL.input)) {
      if (VIEW.open) return;
      consume(e);
      if (PAL.open) closePalette();
      else openPalette();
      return;
    }

    if (VIEW.open) {
      viewerKey(e);
      return;
    }
    if (PAL.open && !typing && e.key.length === 1) {
      // Focus fell back to the page: move it to the palette input; this key then lands there.
      if (document.activeElement !== PAL.input) PAL.input.focus();
      return;
    }
    if (PAL.open) return; // the palette input handles its own keys
    if (drawerKey(e, typing)) return;
    if (!typing && !e.repeat) {
      const k = e.key.toLowerCase();
      if (k === 'h') { consume(e); save('hideHeader', !settings.hideHeader); return; }
      if (k === 's') { consume(e); save('hideSide', !settings.hideSide); return; }
    }
    if (!settings.keyboardNav || typing) return;
    gridKey(e);
  }

  /* ==========================================================================
   * site chrome: one header for every page, tag sidebar rows
   * ======================================================================== */
  function buildHeader() {
    if (!settings.siteTheme || document.querySelector('.rb-hdr')) return;
    const O = location.origin + '/index.php?page=';
    const favLink = document.querySelector('a[href*="page=favorites"][href*="s=view"]');
    const favHref = favLink ? favLink.href : O + 'account&s=home';
    const here = new URLSearchParams(location.search).get('page') || 'post';
    const groups = [
      ['Browse', [['Posts', O + 'post&s=list'], ['Comments', O + 'comment&s=list'], ['Tags', O + 'tags&s=list'],
        ['Artists', O + 'artist&s=list'], ['Aliases', O + 'alias&s=list'], ['Pools', O + 'pool&s=list'],
        ['Forum', O + 'forum&s=list'], ['Stats', location.origin + '/stats/'], ['Help', O + 'help']]],
      ['You', [['Account', O + 'account&s=home'], ['Favorites', favHref], ['Upload', O + 'post&s=add'],
        ['Upload videos', O + 'post&s=addVideo'], ['Random', O + 'post&s=random']]],
    ];
    const hdr = el('header', 'rb-hdr rb-root');
    const btn = (cls, label, ico, tag) => {
      const b = el(tag || 'button', 'rb-hbtn ' + cls);
      if (!tag) b.type = 'button';
      b.setAttribute('aria-label', label);
      b.appendChild(iconNode(ico, 16));
      return b;
    };
    const burger = btn('rb-hburger', 'Menu', 'menu');
    // Wordmark: REAL in the accent color, the rest white. Static markup, no user data.
    const logo = el('a', 'rb-logo');
    logo.href = location.origin + '/';
    logo.setAttribute('aria-label', 'Realbooru home');
    logo.innerHTML = '<svg width="138" height="30" viewBox="0 0 460 100" aria-hidden="true" focusable="false">'
      + '<defs><linearGradient id="rb-logo-red" x1="0" y1="0" x2="0" y2="1">'
      + '<stop offset="0.45" style="stop-color:var(--rb-accent)"/>'
      + '<stop offset="1" style="stop-color:color-mix(in srgb,var(--rb-accent) 60%,#000)"/></linearGradient></defs>'
      + '<text x="0" y="88" textLength="460" lengthAdjust="spacingAndGlyphs" font-size="104">'
      + '<tspan fill="#fff">R</tspan><tspan fill="url(#rb-logo-red)">EAL</tspan><tspan fill="#fff">BOORU</tspan></text></svg>';
    const kbd = el('button', 'rb-hkbd');
    kbd.type = 'button';
    kbd.setAttribute('aria-label', 'Command palette');
    kbd.append(iconNode(MOBILE ? 'cmd' : 'search', MOBILE ? 18 : 14), el('kbd', 'ds-kbd', 'Shift'), el('kbd', 'ds-kbd', 'Space'));
    kbd.addEventListener('click', openPalette);
    const fav = btn('', 'Favorites', 'heart', 'a');
    fav.href = favHref;
    const acct = btn('', 'Account', 'user', 'a');
    acct.href = O + 'account&s=home';

    const menu = el('nav', 'rb-menu');
    menu.setAttribute('aria-label', 'Main');
    groups.forEach(([name, links]) => {
      menu.appendChild(el('div', 'rb-menu-head', name));
      links.forEach(([label, href]) => {
        const a = el('a', 'rb-menu-link', label);
        a.href = href;
        if (name === 'Browse' && new URL(href).searchParams.get('page') === here) a.classList.add('on');
        menu.appendChild(a);
      });
    });
    const r34 = el('a', 'rb-menu-link rb-menu-muted', 'Rule 34 ↗');
    r34.href = 'https://rule34.xxx/';
    r34.target = '_blank';
    r34.rel = 'noopener';
    menu.appendChild(r34);

    burger.addEventListener('click', () => hdr.classList.toggle('open'));
    document.addEventListener('click', (e) => { if (!hdr.contains(e.target)) hdr.classList.remove('open'); });
    // Phones on the upload form: the drawer opens from a header button (no floating button).
    let drb = null;
    if (MOBILE && drawerOn() && DR.ui) {
      drb = el('button', 'rb-hbtn rb-hdr-drawer');
      drb.type = 'button';
      drb.setAttribute('aria-label', 'Open drawer');
      drb.appendChild(iconNode('panel', 18));
      drb.addEventListener('click', () => { if (DR.open) drClose(); else drOpen(); });
    }
    hdr.append(burger, logo, el('span', 'rb-hspacer'), ...(drb ? [drb] : []), kbd, fav, acct, menu);
    document.body.prepend(hdr);
  }

  // Sidebar rows: type dot, name, compact count, and + / - buttons that edit the search box.
  function enhanceSidebar() {
    if (!settings.siteTheme) return;
    const box = document.getElementById('tags-search');
    const fmt = (n) => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n);
    document.querySelectorAll('#tag-sidebar li:not(.rb-row)').forEach((li) => {
      const link = li.querySelector('a[href*="tags="]');
      const m = link && link.getAttribute('href').match(/[?&]tags=([^&]+)/);
      if (!m) return;
      const tag = decodeURIComponent(m[1]);
      const n = (li.textContent.match(/(\d+)\s*$/) || [])[1];
      const row = el('div', 'rb-trow');
      const name = el('a', 'rb-tname', link.textContent);
      name.href = link.href;
      row.append(el('span', 'rb-dot'), name, el('span', 'rb-tcount', n ? fmt(+n) : ''));
      [['Add to search', 'plus', tag], ['Exclude from search', 'minus', '-' + tag]].forEach(([label, ico, t]) => {
        const b = el('button', 'rb-tpm');
        b.type = 'button';
        b.setAttribute('aria-label', label);
        b.appendChild(iconNode(ico, 10));
        b.addEventListener('click', () => {
          if (!box) return;
          box.value = (box.value.trim() + ' ' + t).trim();
          box.focus();
        });
        row.appendChild(b);
      });
      li.replaceChildren(row);
      li.classList.add('rb-row');
    });
  }

  /* ==========================================================================
   * panic key: the backtick swaps the whole page for a plain encyclopedia-style article,
   * pauses video and renames the tab. Press it again and everything is as it was.
   * ======================================================================== */
  const PANIC = { on: false, title: '', icons: [], playing: [], layer: null };
  const PANIC_ICON = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" rx="2" fill="#f8f9fa" stroke="#a2a9b1"/><path d="M4 5h8M4 8h8M4 11h5" stroke="#54595d" stroke-width="1.2"/></svg>');
  const PANIC_HTML = '<div class="rb-pp-top"><span class="rb-pp-brand">Almanac</span><div class="rb-pp-search">Search</div></div>'
    + '<div class="rb-pp-tabs"><span class="on">Article</span><span>Discussion</span><span style="margin-left:auto">Read</span><span>View source</span><span>History</span></div>'
    + '<div class="rb-pp-main"><h1>Tidal locking</h1><div class="rb-pp-sub">From Almanac, the open reference</div>'
    + '<div class="rb-pp-info"><b>Tidal locking</b><div><span>Also called</span><span>Synchronous rotation</span></div><div><span>Field</span><span>Celestial mechanics</span></div><div><span>Typical case</span><span>Moon\'s near side</span></div><div><span>Timescale</span><span>10<sup>6</sup>–10<sup>10</sup> years</span></div></div>'
    + '<p><b>Tidal locking</b> is the condition in which an orbiting body takes as long to rotate once on its axis as it does to complete one orbit. As a result the body always shows the same face to the object it orbits. The best known example is the Moon, whose near side permanently faces Earth.</p>'
    + '<p>The effect arises from gravitational gradients. The nearer side of a body is pulled slightly harder than the far side, which stretches it into a shallow ellipsoid. If the body rotates at a different rate than it orbits, friction inside it drags the bulge out of alignment and the resulting torque slowly changes the spin until the two periods match.</p>'
    + '<div class="rb-pp-toc"><b>Contents</b><ol><li>Mechanism</li><li>Examples</li><li>Timescale</li><li>See also</li><li>References</li></ol></div>'
    + '<h2>Mechanism</h2><p>A rotating body that is not perfectly rigid dissipates energy as it flexes. Each cycle of stretching and relaxing turns a little rotational energy into heat. The loss continues until no relative motion remains between the body and the tidal bulge, which is the locked state.</p>'
    + '<h2>Examples</h2><p>Most large moons in the Solar System are locked to their planets, including the four Galilean moons of Jupiter. Pluto and its largest moon Charon are mutually locked, so each shows only one face to the other.</p>'
    + '<h2>Timescale</h2><p>The time needed to lock grows rapidly with distance and depends on the size, rigidity and initial spin of the body. Close, massive companions lock within millions of years; distant ones may take longer than the age of the universe.</p>'
    + '<h2>See also</h2><p><a>Orbital resonance</a> · <a>Roche limit</a> · <a>Libration</a></p>'
    + '<h2>References</h2><ol class="rb-pp-refs"><li>Goldreich, P.; Peale, S. (1966). "Spin-orbit coupling in the solar system". <i>Astronomical Journal</i>.</li><li>Murray, C. D.; Dermott, S. F. (1999). <i>Solar System Dynamics</i>. Cambridge University Press.</li></ol>'
    + '<div class="rb-pp-foot">This page was last edited on 3 March. Text is shown for reference only.</div></div>';

  function panicToggle() {
    const root = document.documentElement;
    if (PANIC.on) {
      PANIC.on = false;
      root.classList.remove('rb-panic');
      if (PANIC.layer) { PANIC.layer.remove(); PANIC.layer = null; }
      document.title = PANIC.title;
      PANIC.icons.forEach(([l, href]) => { l.href = href; });
      PANIC.playing.forEach((v) => { if (v.isConnected) { const p = v.play(); if (p) p.catch(() => {}); } });
      PANIC.playing = [];
      return;
    }
    PANIC.on = true;
    PANIC.title = document.title;
    PANIC.playing = [...document.querySelectorAll('video')].filter((v) => !v.paused);
    PANIC.playing.forEach((v) => v.pause());
    stopSoulsSound();
    stopHeartbeat();
    PANIC.icons = [...document.querySelectorAll('link[rel~="icon"]')].map((l) => [l, l.href]);
    PANIC.icons.forEach(([l]) => { l.href = PANIC_ICON; });
    document.title = 'Tidal locking - Almanac';
    PANIC.layer = el('div', 'rb-panic-page');
    PANIC.layer.innerHTML = PANIC_HTML; // static markup, no user data
    document.body.appendChild(PANIC.layer);
    root.classList.add('rb-panic');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  // Registered first, so nothing else sees a key while the panic page is up.
  function panicKey(e) {
    if (e.isComposing) return;
    const plain = !e.ctrlKey && !e.metaKey && !e.altKey;
    const isTick = (e.code === 'Backquote' || e.key === '`') && plain;
    const isP = (e.key === 'p' || e.key === 'P') && plain;
    const isKey = isTick || isP;
    if (PANIC.on) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (isKey && e.type === 'keydown' && !e.repeat) panicToggle();
      return;
    }
    if (!settings.panicKey || !isKey || e.type !== 'keydown' || e.repeat) return;
    const t = e.target;
    const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    // The backtick also works from the palette box; P never does, because you type it there.
    if (typing && !(isTick && t === PAL.input)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    panicToggle();
  }

  /* ==========================================================================
   * account pages: tag the page so the CSS can style it, and turn the home page into cards
   * ======================================================================== */
  // Mail (gmail), tag history and report pages get one generic stylesheet.
  function enhanceLegacyPages() {
    const q = new URLSearchParams(location.search);
    if (['gmail', 'history', 'report'].includes(q.get('page'))) document.documentElement.classList.add('rb-pg-legacy');
  }

  function enhanceAccountPages() {
    const q = new URLSearchParams(location.search);
    if (q.get('page') !== 'account') return;
    const sub = q.get('s');
    document.documentElement.classList.add('rb-pg-' + (['home', 'profile', 'options'].includes(sub) ? sub : 'other'));
    if (sub !== 'home') return;
    const box = document.getElementById('user-index');
    if (!box || box.querySelector('.rb-acct-grid')) return;
    const grid = el('div', 'rb-acct-grid');
    box.querySelectorAll('h4').forEach((h) => {
      const a = h.querySelector('a');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      const p = h.nextElementSibling;
      const logout = /code=01/.test(href);
      const ico = logout ? 'back' : /s=profile/.test(href) ? 'user' : /gmail/.test(href) ? 'comment'
        : /favorites/.test(href) ? (/s=view/.test(href) ? 'heart' : 'pools') : /s=options/.test(href) ? 'settings' : 'info';
      const card = el('a', 'rb-acct-card' + (logout ? ' danger' : ''));
      card.href = a.href;
      const i = el('span', 'rb-acct-ico');
      i.appendChild(iconNode(ico, 18));
      const text = el('div');
      text.append(el('div', 'rb-acct-title', a.textContent.replace(/^[\s»]+/, '')), el('div', 'rb-acct-desc', p && p.tagName === 'P' ? p.textContent : ''));
      card.append(i, text);
      grid.appendChild(card);
    });
    box.replaceChildren(el('h2', 'rb-acct-h', 'My account'), grid);
  }

  /* ==========================================================================
   * drawer (1.50.0): tag sets, a media list with posted marks, and upload form autofill.
   * It never submits the form. Storage keys and the IndexedDB name match the standalone Drawer.
   * ======================================================================== */
  const DR_TAGS_KEY = 'rb_drawer_clipboard_tags';
  const DR_META_KEY = 'rb_drawer_meta';
  const DR_SUGGEST_KEY = 'rb_drawer_suggested';
  const DR_MEDIA_KEY = 'rb_drawer_media_meta';
  const DR_DB = 'rb_drawer_files';
  const DR_STORE = 'files';
  const DR = { open: false, tags: '', suggested: [], source: '', title: '', files: [], ui: null, db: null };

  /* ---------- file blobs (IndexedDB) ---------- */
  function drDb() {
    if (DR.db) return DR.db;
    DR.db = new Promise((resolve, reject) => {
      const req = indexedDB.open(DR_DB, 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(DR_STORE)) req.result.createObjectStore(DR_STORE, { keyPath: 'id' }); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { DR.db = null; reject(req.error); };
    });
    return DR.db;
  }
  // Runs one store request and resolves with its result once the transaction has committed.
  async function drIdb(mode, fn) {
    const db = await drDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DR_STORE, mode);
      const req = fn(tx.objectStore(DR_STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  }

  /* ---------- persistence ---------- */
  function drRead(key, fallback) {
    try { const v = jparse(GM_getValue(key, '')); return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  // Read again on every open, so a second tab's changes are not overwritten.
  function drLoad() {
    DR.tags = String(GM_getValue(DR_TAGS_KEY, '') || '');
    const meta = drRead(DR_META_KEY, {});
    DR.source = meta.source || '';
    DR.title = meta.title || '';
    const sug = drRead(DR_SUGGEST_KEY, []);
    DR.suggested = Array.isArray(sug) ? sug : [];
    const media = drRead(DR_MEDIA_KEY, []);
    const have = new Map(DR.files.map((f) => [f.id, f]));
    DR.files = (Array.isArray(media) ? media : []).map((m) => Object.assign(have.get(m.id) || { file: null, url: null }, { id: m.id, name: m.name, type: m.type || '', posted: !!m.posted }));
    have.forEach((f) => { if (f.url && !DR.files.includes(f)) URL.revokeObjectURL(f.url); });
  }
  function drSaveText() {
    GM_setValue(DR_TAGS_KEY, DR.tags);
    GM_setValue(DR_META_KEY, jstr({ source: DR.source, title: DR.title }));
    GM_setValue(DR_SUGGEST_KEY, jstr(DR.suggested));
  }
  function drSaveMedia() {
    GM_setValue(DR_MEDIA_KEY, jstr(DR.files.map((f) => ({ id: f.id, name: f.name, type: f.type, posted: !!f.posted }))));
  }
  async function drBlob(item) {
    if (item.file) return item.file;
    try {
      const row = await drIdb('readonly', (s) => s.get(item.id));
      if (row && row.blob) { item.file = row.blob; item.url = item.url || URL.createObjectURL(row.blob); }
    } catch (e) { /* storage blocked: the card stays without a preview */ }
    return item.file;
  }
  // The standalone Drawer kept its list in its own script storage, which this script cannot read.
  // Its files are in the site's IndexedDB, so the first run lists them from there.
  async function drRestore() {
    if (GM_getValue(DR_MEDIA_KEY) === undefined) {
      try {
        const rows = await drIdb('readonly', (s) => s.getAll());
        DR.files = rows.map((r) => ({ id: r.id, name: r.name, type: r.type || '', posted: false, file: r.blob, url: URL.createObjectURL(r.blob) }));
        drSaveMedia();
      } catch (e) { /* nothing to recover */ }
    }
    await Promise.all(DR.files.map(drBlob));
  }

  /* ---------- UI ---------- */
  function drButton(cls, ico, label) {
    const b = el('button', cls);
    b.type = 'button';
    if (ico) b.appendChild(iconNode(ico, 14));
    if (label) b.appendChild(el('span', null, label));
    return b;
  }
  function drSection(label, ...nodes) {
    const s = el('section', 'rb-dr-sec');
    if (label) s.appendChild(el('div', 'rb-taste-h', label));
    s.append(...nodes);
    return s;
  }
  function drField(label, key, placeholder) {
    const wrap = el('label', 'rb-dr-sec');
    const input = el('input', 'rb-dr-input');
    input.type = 'text';
    input.placeholder = placeholder;
    input.addEventListener('input', () => { DR[key] = input.value; drSaveText(); });
    wrap.append(el('span', 'rb-taste-h', label), input);
    return [wrap, input];
  }

  function drBuild() {
    if (DR.ui) return;
    const ui = DR.ui = {};

    ui.fab = drButton('rb-dr-fab rb-root');
    ui.fab.appendChild(iconNode('panel', 20));
    ui.fab.setAttribute('aria-label', 'Open drawer (Shift+D)');
    ui.fab.addEventListener('click', drOpen);

    ui.panel = el('aside', 'rb-dr rb-card rb-root');
    ui.panel.setAttribute('aria-label', 'Drawer');

    const head = el('header', 'rb-card-head');
    let armed = 0;
    const clear = drButton('rb-btn rb-btn-ghost rb-dr-clear', 'erase', 'Clear');
    const disarm = () => { clearTimeout(armed); armed = 0; clear.classList.remove('arm'); clear.lastChild.textContent = 'Clear'; };
    // Two presses instead of a dialog: the first arms the button for three seconds.
    clear.addEventListener('click', () => {
      if (armed) { disarm(); drClear(); return; }
      clear.classList.add('arm');
      clear.lastChild.textContent = 'Clear all?';
      retrig(clear, 'rb-pop');
      armed = setTimeout(disarm, 3000);
    });
    const x = drButton('rb-icon-btn rb-card-x');
    x.innerHTML = icon('x', 16);
    x.setAttribute('aria-label', 'Close drawer');
    x.addEventListener('click', drClose);
    head.append(el('span', 'rb-card-title', 'Drawer'), clear, x);

    const body = el('div', 'rb-card-body');

    const json = el('input');
    json.type = 'file';
    json.accept = '.json,application/json';
    json.hidden = true;
    json.addEventListener('change', () => { if (json.files[0]) drImportTags(json.files[0]); json.value = ''; });
    const load = drButton('rb-btn rb-btn-ghost', 'file', 'Load tags JSON');
    load.addEventListener('click', () => json.click());

    const [sourceWrap, sourceInput] = drField('Source', 'source', 'URL or origin');
    const [titleWrap, titleInput] = drField('Title', 'title', 'Optional');
    ui.source = sourceInput;
    ui.title = titleInput;

    ui.cloud = el('div', 'rb-dr-cloud');

    ui.tags = el('textarea', 'rb-dr-input');
    ui.tags.placeholder = 'Load a JSON or type tags';
    ui.tags.setAttribute('aria-label', 'Tags');
    ui.tags.addEventListener('input', () => { DR.tags = ui.tags.value; drSaveText(); drSyncChips(); });

    const copy = drButton('rb-btn rb-btn-ghost', 'copy', 'Copy');
    copy.addEventListener('click', () => drCopy(copy));
    const fill = drButton('rb-btn', 'wand', 'Autofill form');
    fill.addEventListener('click', drAutofill);
    const actions = el('div', 'rb-dr-actions');
    actions.append(copy, fill);

    const pick = el('input');
    pick.type = 'file';
    pick.multiple = true;
    pick.accept = 'image/*,video/*';
    pick.hidden = true;
    pick.addEventListener('change', () => { drAddFiles([...pick.files]); pick.value = ''; });
    ui.drop = drButton('rb-dr-drop', 'upload', 'Drop media or click');
    ui.drop.addEventListener('click', () => pick.click());

    ui.count = el('span', 'rb-card-count');
    ui.list = el('div', 'rb-dr-list');
    const media = drSection('Media', ui.list);
    media.firstChild.appendChild(ui.count);

    body.append(load, json, sourceWrap, titleWrap, drSection('Suggested tags', ui.cloud), drSection('Tags', ui.tags), actions, ui.drop, pick, media);
    [...body.children].forEach((n, i) => n.style.setProperty('--i', i));
    ui.panel.append(head, body);

    // The whole panel accepts drops, so a near miss does not make the browser open the file.
    const isFiles = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
    ui.panel.addEventListener('dragover', (e) => { if (!isFiles(e)) return; e.preventDefault(); ui.drop.classList.add('over'); });
    ui.panel.addEventListener('dragleave', (e) => { if (!ui.panel.contains(e.relatedTarget)) ui.drop.classList.remove('over'); });
    ui.panel.addEventListener('drop', (e) => {
      if (!isFiles(e)) return;
      e.preventDefault();
      ui.drop.classList.remove('over');
      drAddFiles([...e.dataTransfer.files]);
    });

    document.body.append(ui.fab, ui.panel);
  }

  function drRefresh() {
    const ui = DR.ui;
    ui.tags.value = DR.tags;
    ui.source.value = DR.source;
    ui.title.value = DR.title;
    drRenderCloud();
    drRenderMedia();
  }

  async function drOpen() {
    drBuild();
    if (DR.open) return;
    drLoad();
    DR.open = true;
    drRefresh();
    DR.ui.panel.classList.add('open');
    retrig(DR.ui.panel, 'rb-dr-in', 1200);
    sfx('palOpen');
    await drRestore();
    drRenderMedia();
  }
  function drClose() {
    if (!DR.open) return;
    DR.open = false;
    if (DR.ui.panel.contains(document.activeElement)) document.activeElement.blur();
    DR.ui.panel.classList.remove('open');
    sfx('palClose');
  }

  /* ---------- tags ---------- */
  const drActive = () => new Set(splitTags(DR.tags));
  function drSyncChips() {
    const on = drActive();
    DR.ui.cloud.querySelectorAll('.rb-dr-chip').forEach((c) => {
      c.classList.toggle('on', on.has(c.dataset.tag));
      c.setAttribute('aria-pressed', on.has(c.dataset.tag));
    });
  }
  function drRenderCloud() {
    DR.ui.cloud.replaceChildren();
    if (!DR.suggested.length) { DR.ui.cloud.appendChild(el('div', 'rb-card-empty', 'No suggestions yet')); return; }
    DR.suggested.forEach((tag, i) => {
      const c = el('button', 'rb-tag rb-dr-chip', tag);
      c.type = 'button';
      c.dataset.tag = tag;
      c.style.setProperty('--i', Math.min(i, 20));
      c.addEventListener('click', () => {
        const on = drActive();
        const adding = !on.has(tag);
        if (adding) on.add(tag); else on.delete(tag);
        DR.tags = [...on].join(' ');
        DR.ui.tags.value = DR.tags;
        drSaveText();
        drSyncChips();
        retrig(c, 'rb-pop');
        sfx(adding ? 'starOn' : 'starOff');
      });
      DR.ui.cloud.appendChild(c);
    });
    drSyncChips();
  }

  async function drImportTags(file) {
    let data = null;
    try { data = jparse(await file.text()); } catch (e) { data = null; }
    const list = (v) => (Array.isArray(v) ? v : []).filter((t) => typeof t === 'string' && t);
    const performer = data && typeof data.performer === 'string' && data.performer ? [data.performer] : [];
    const base = [...performer, ...list(data && data.base_tags)];
    const all = [...new Set([...base, ...list(data && data.optional_common)])];
    if (!all.length) { showToast('No tags in that JSON.', 'error'); return; }
    DR.suggested = all;
    DR.tags = [...new Set(base)].join(' ');
    drSaveText();
    DR.ui.tags.value = DR.tags;
    drRenderCloud();
    DR.ui.cloud.querySelectorAll('.rb-dr-chip').forEach((c) => retrig(c, 'rb-dr-new'));
    showToast('Tags loaded.', 'neutral');
  }

  function drCopy(btn) {
    const t = DR.ui.tags.value.trim();
    if (!t) { showToast('No tags to copy.', 'error'); return; }
    navigator.clipboard.writeText(t).then(() => {
      const swap = (name) => { const n = iconNode(name, 14); btn.firstChild.replaceWith(n); retrig(n, 'rb-dr-morph'); };
      swap('check');
      setTimeout(() => swap('copy'), 1400);
      showToast('Tags copied.', 'neutral');
    }, () => showToast('Clipboard failed.', 'error'));
  }

  function drAutofill() {
    // Inside the upload form when there is one, so the header search box is never the target.
    const upload = document.querySelector('input[type="file"][name="upload"]');
    const form = upload && upload.form;
    const pairs = [
      [form ? '#tags, textarea[name="tags"], input[name="tags"]' : '#tags, textarea[name="tags"]', DR.ui.tags.value],
      ['input[name="source"]', DR.ui.source.value],
      ['input[name="title"]', DR.ui.title.value],
    ];
    let filled = 0;
    pairs.forEach(([sel, value]) => {
      const field = (form || document).querySelector(sel);
      if (!field || !value.trim()) return;
      field.value = value.trim();
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
      retrig(field, 'rb-dr-filled');
      filled++;
    });
    if (filled) showToast('Filled ' + filled + (filled > 1 ? ' fields.' : ' field.'), 'neutral');
    else showToast('Nothing to fill on this page.', 'error');
  }

  /* ---------- media ---------- */
  async function drAddFiles(files) {
    const media = files.filter((f) => /^(image|video)\//.test(f.type));
    if (!media.length) { if (files.length) showToast('Only images and videos.', 'error'); return; }
    sfx('drop');
    let failed = 0;
    for (const [i, file] of media.entries()) {
      const item = { id: Date.now() + Math.random().toString(36).slice(2, 7), file, url: URL.createObjectURL(file), name: file.name, type: file.type, posted: false };
      try { await drIdb('readwrite', (s) => s.put({ id: item.id, blob: file, name: file.name, type: file.type })); } catch (e) { failed++; }
      DR.files.push(item);
      drSaveMedia(); // one file at a time, so leaving the page mid-batch keeps what is already stored
      drRenderMedia(item.id, i);
    }
    if (failed) showToast(failed + ' too large to keep after a reload.', 'error');
  }

  function drCounts() {
    const posted = DR.files.filter((f) => f.posted).length;
    DR.ui.count.textContent = posted ? posted + ' / ' + DR.files.length + ' posted' : String(DR.files.length);
    DR.ui.count.hidden = !DR.files.length;
  }

  function drCard(item) {
    const card = el('div', 'rb-dr-item' + (item.posted ? ' posted' : ''));
    card.dataset.id = item.id;

    const thumb = el('div', 'rb-dr-thumb');
    if (item.url) {
      const video = item.type.startsWith('video/');
      const m = document.createElement(video ? 'video' : 'img');
      if (video) { m.muted = true; m.preload = 'metadata'; m.src = item.url + '#t=0.1'; } else { m.src = item.url; m.alt = ''; }
      thumb.appendChild(m);
      if (video) thumb.appendChild(iconNode('play', 14));
    }

    const set = drButton('rb-btn rb-dr-sm', 'upload', 'Set file');
    set.addEventListener('click', async () => { if (drSetFile(await drBlob(item), item.name)) retrig(card, 'rb-dr-sent'); });
    const del = drButton('rb-btn rb-btn-ghost rb-dr-sm', 'trash');
    del.setAttribute('aria-label', 'Remove ' + item.name);
    del.addEventListener('click', () => drRemove(item, card));
    const info = el('div', 'rb-dr-info');
    const actions = el('div', 'rb-dr-itemacts');
    actions.append(set, del);
    info.append(el('div', 'rb-dr-name', item.name), actions);

    const tick = drButton('rb-dr-posted');
    tick.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="M20 6 9 17l-5-5"/></svg>';
    tick.setAttribute('role', 'checkbox');
    tick.setAttribute('aria-checked', item.posted);
    tick.setAttribute('aria-label', 'Posted');
    tick.addEventListener('click', () => {
      item.posted = !item.posted;
      tick.setAttribute('aria-checked', item.posted);
      card.classList.toggle('posted', item.posted);
      drSaveMedia();
      drCounts();
      retrig(tick, 'rb-pop');
      if (item.posted) sparks(tick, 8);
      sfx(item.posted ? 'fav' : 'unfav');
    });

    card.append(thumb, info, tick);
    return card;
  }

  // newId marks the card that was just added, so only that one animates in.
  function drRenderMedia(newId, order) {
    drCounts();
    DR.ui.list.replaceChildren(...DR.files.map((item) => {
      const card = drCard(item);
      if (item.id === newId) { card.style.setProperty('--i', Math.min(order || 0, 8)); retrig(card, 'rb-dr-new'); }
      return card;
    }));
    if (!DR.files.length) DR.ui.list.appendChild(el('div', 'rb-card-empty', 'No media yet'));
  }

  async function drRemove(item, card) {
    const i = DR.files.indexOf(item);
    if (i < 0) return;
    DR.files.splice(i, 1);
    drSaveMedia();
    drCounts();
    sfx('cut');
    const done = () => { card.remove(); if (!DR.files.length) drRenderMedia(); };
    if (moOff()) done();
    else {
      card.style.height = card.offsetHeight + 'px';
      void card.offsetWidth;
      card.classList.add('rb-dr-out');
      setTimeout(done, 300 * moScale());
    }
    if (item.url) setTimeout(() => URL.revokeObjectURL(item.url), 1000);
    try { await drIdb('readwrite', (s) => s.delete(item.id)); } catch (e) { /* already gone */ }
  }

  async function drClear() {
    DR.files.forEach((f) => { if (f.url) URL.revokeObjectURL(f.url); });
    Object.assign(DR, { files: [], tags: '', suggested: [], source: '', title: '' });
    drSaveText();
    drSaveMedia();
    drRefresh();
    sfx('cut');
    showToast('Drawer cleared.', 'neutral');
    try { await drIdb('readwrite', (s) => s.clear()); } catch (e) { /* storage blocked */ }
  }

  function drSetFile(file, name) {
    const input = document.querySelector('input[type="file"][name="upload"]');
    if (!input) { showToast('No upload field on this page.', 'error'); return false; }
    if (!file) { showToast('File not stored. Drop it again.', 'error'); return false; }
    try {
      const dt = new DataTransfer();
      // A blob read back from storage has no name, and the form sends the name.
      dt.items.add(file instanceof File ? file : new File([file], name, { type: file.type }));
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      input.dispatchEvent(new Event('input', { bubbles: true }));
      if (typeof window.loadFile === 'function') { try { window.loadFile({ target: input }); } catch (e) { /* site preview only */ } }
      retrig(input, 'rb-dr-filled');
      showToast('File set on the upload field.', 'neutral');
      return true;
    } catch (err) {
      showToast('Could not set the file.', 'error');
      return false;
    }
  }

  // Mounts or removes the drawer and the upload page restyle to match the setting.
  // On phones the drawer is a floating button on the upload form only (page=post&s=add).
  function drawerOn() {
    if (settings.drawerEnabled) return true;
    if (!MOBILE) return false;
    const q = new URLSearchParams(location.search);
    return q.get('page') === 'post' && q.get('s') === 'add';
  }
  function syncDrawer() {
    if (!document.body) return;
    const page = new URLSearchParams(location.search);
    const upload = page.get('page') === 'post' && ['add', 'addVideo'].includes(page.get('s'));
    // Phones get the upload restyle too, even though the drawer itself is off there.
    document.documentElement.classList.toggle('rb-pg-upload', (settings.drawerEnabled || MOBILE) && upload);
    if (drawerOn()) { drBuild(); return; }
    if (!DR.ui) return;
    DR.ui.fab.remove();
    DR.ui.panel.remove();
    DR.files.forEach((f) => { if (f.url) URL.revokeObjectURL(f.url); });
    Object.assign(DR, { open: false, ui: null, files: [] });
  }

  // Returns true when the key belongs to the drawer and nothing further should handle it.
  function drawerKey(e, typing) {
    if (!drawerOn() || VIEW.open || PAL.open) return false;
    if (!typing && e.shiftKey && !e.repeat && e.key.toLowerCase() === 'd') {
      consume(e);
      if (DR.open) drClose(); else drOpen();
      return true;
    }
    if (!DR.open) return false;
    if (e.key === 'Escape') { consume(e); drClose(); return true; }
    // Keys on a focused drawer control stay with it, not the grid cursor behind.
    return e.target instanceof Element && !!e.target.closest('.rb-dr') && !(e.shiftKey && (e.code === 'Space' || e.key === ' '));
  }

  /* ==========================================================================
   * init
   * ======================================================================== */
  // Phones: the site leaves empty space above the search bar of Posts. Pull the bar up to where For you has it.
  function alignPhoneSearch() {
    const hdr = document.querySelector('.rb-hdr');
    const form = document.querySelector('.content form[action*="page=search"], body > form[action*="page=search"], .container-fluid form[action*="page=search"]');
    if (!MOBILE || !hdr || !form || FEED.on || !/[?&]s=list/.test(location.search)) return;
    for (let n = form; n && n !== document.body; n = n.parentElement) {
      for (let s = n.previousElementSibling; s; s = s.previousElementSibling) {
        // Real content above the bar stays above it.
        if (s !== hdr && s.offsetHeight && (s.innerText.trim() || s.querySelector('img, iframe, input'))) return;
      }
    }
    form.style.marginTop = '';
    // Both are sticky: measure them where they sit in the page, not where they stick.
    const top = (n) => { n.style.position = 'static'; const y = n.getBoundingClientRect().top; n.style.position = ''; return y; };
    const want = parseFloat(getComputedStyle(form).marginTop);
    const extra = top(form) - top(hdr) - hdr.offsetHeight - want;
    if (extra > 0) form.style.marginTop = want - extra + 'px';
  }

  function init() {
    window.addEventListener('keydown', panicKey, true);
    window.addEventListener('keyup', panicKey, true);
    window.addEventListener('keypress', panicKey, true);
    enhanceAccountPages();
    enhanceLegacyPages();
    syncPrefMirror();
    purgeLocalFavorites();
    refreshFavCache();
    apply();
    bindTips();
    buildFeedPage();
    buildHeader();
    alignPhoneSearch();
    window.addEventListener('load', alignPhoneSearch);
    enhanceSidebar();
    enhancePost();
    enhancePostVideo();
    enhanceFavPage();
    setPageTitle();
    setSearchPlaceholder();
    scanThumbs();
    setupInfiniteScroll();
    setTimeout(maybeAutoSync, 4000);
    setTimeout(cloudCatchUp, 800);
    document.addEventListener('visibilitychange', cloudCatchUp);
    document.addEventListener('rb-fav-fx', (e) => {
      const { id, on } = e.detail || {};
      if (VIEW.star) refreshStar();
      syncPostFavBtn();
      const cur = VIEW.open && VIEW.items[VIEW.index];
      if (cur && String(cur.id) === id && VIEW.star) { retrig(VIEW.star, 'rb-pop'); if (on) sparks(VIEW.star, 8); }
      const pb = document.querySelector('.rb-cact-fav');
      if (pb && (location.search.match(/[?&]id=(\d+)/) || [])[1] === id) { retrig(pb, 'rb-pop'); if (on) sparks(pb, 8); }
      if (!on) return;
      setTimeout(() => {
        document.querySelectorAll('.rb-thumb.rb-fav').forEach((c) => {
          try { if (String(readThumb(c).id) === id) retrig(c.querySelector('.rb-badge'), 'rb-pop'); } catch (err) { /* cosmetic */ }
        });
      }, 40);
    });
    document.addEventListener('rb-stars', () => {
      const on = new Set(starTags());
      refreshStarTiles();
      document.querySelectorAll('.rb-tag-link[data-tag]').forEach((c) => {
        const was = c.classList.contains('is-starred');
        c.classList.toggle('is-starred', on.has(c.dataset.tag));
        if (was !== on.has(c.dataset.tag)) {
          retrig(c.querySelector('.rb-tag-star'), 'rb-spin', 700);
          if (!was) plusSky(c);
        }
      });
      // Redraw in place: the open sky keeps its camera, star positions and no fade-in.
      SKY.keep = true;
      if (PAL.open) renderPalette(true);
      SKY.keep = false;
    });
    document.addEventListener('pointerdown', (e) => {
      document.querySelectorAll('.rb-tag-link.show').forEach((c) => { if (!c.contains(e.target)) c.classList.remove('show'); });
    }, true);
    window.addEventListener('keydown', onKeyDown, true);
    setupBack();
    new MutationObserver(onMutations).observe(document.body, { childList: true, subtree: true });
    console.log('Realbooru Enhancer ' + VERSION + ' loaded');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
