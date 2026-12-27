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
html.rb-mobile.rb-site .rb-fav-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
/* Edge-hover panels and keyboard hints make no sense on touch */
html.rb-mobile .rb-vmute,
html.rb-mobile .rb-edge,
html.rb-mobile .rb-counter-hint { display: none !important; }

/* Palette entry point: an icon button in the header (no floating button) */
html.rb-mobile .rb-hkbd {
  display: inline-flex !important; width: 44px; height: 44px; padding: 0; justify-content: center;
  border-color: color-mix(in srgb, var(--rb-accent) 70%, transparent); color: var(--rb-accent);
}
html.rb-mobile .rb-hkbd kbd { display: none; }
html.rb-mobile .rb-logo svg { width: 104px; height: auto; }
@media (max-width: 339px) { html.rb-mobile .rb-hdr a[aria-label="Favorites"] { display: none; } }

/* Palette: bottom sheet with drill-in panes */
html.rb-mobile #rb-pal-backdrop {
  align-items: flex-end; justify-content: center; padding: 0;
  background: rgba(0,0,0,.55); backdrop-filter: none; -webkit-backdrop-filter: none;
}
html.rb-mobile #rb-pal {
  width: 100%; max-width: 560px; border-radius: 18px 18px 0 0;
  height: min(88vh, 820px); height: min(88dvh, 820px);
  transform: translateY(40px); transition: transform .32s var(--rb-ease);
}
html.rb-mobile #rb-pal-backdrop.open #rb-pal { transform: none; }
html.rb-mobile .rb-pal-head { padding: 6px 6px 6px 14px; min-height: 56px; }
html.rb-mobile #rb-pal-input { font-size: 16px; }
html.rb-mobile .rb-pal-prefixes { overflow-x: auto; padding: 10px 12px; flex: none; }
html.rb-mobile .rb-pal-prefixes button { min-height: 36px; flex: none; }
html.rb-mobile .rb-pal-body { display: block; flex: 1; min-height: 0; height: auto; position: relative; }
html.rb-mobile .rb-pal-list { height: 100%; max-height: none; border-right: 0; overflow-y: auto; }
html.rb-mobile .rb-pal-detail { display: none; height: 100%; overflow-y: auto; padding: 14px 16px; }
html.rb-mobile #rb-pal.rb-drill .rb-pal-list,
html.rb-mobile #rb-pal.rb-drill .rb-pal-prefixes,
html.rb-mobile #rb-pal.rb-drill .rb-pal-mode,
html.rb-mobile #rb-pal.rb-drill #rb-pal-input { display: none; }
html.rb-mobile #rb-pal.rb-drill .rb-pal-detail { display: block; }
html.rb-mobile .ds-panel-foot { display: none; }
.rb-pal-back, .rb-pal-x {
  width: 44px; height: 44px; flex: none; border: 0; border-radius: 50%; background: transparent;
  color: var(--rb-text-2); display: none; align-items: center; justify-content: center; cursor: pointer;
}
html.rb-mobile .rb-pal-x { display: inline-flex; }
html.rb-mobile #rb-pal.rb-drill .rb-pal-back { display: inline-flex; }
html.rb-mobile #rb-pal.rb-drill .rb-pal-head { justify-content: space-between; }
html.rb-mobile .rb-pal-row:active { background: color-mix(in srgb, var(--rb-accent) 18%, transparent); }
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
  padding: 8px 14px 8px 8px;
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
.rb-pal-seg {
  position: relative; flex: none; display: inline-grid; grid-auto-flow: column; grid-auto-columns: 1fr;
  padding: 2px; border-radius: 999px; background: var(--rb-bg-2); border: 1px solid var(--rb-line-3);
}
.rb-pal-seg i {
  position: absolute; top: 2px; bottom: 2px; left: 2px; width: calc((100% - 4px) / var(--n, 3)); box-sizing: border-box;
  border-radius: 999px; pointer-events: none;
  background: color-mix(in srgb, var(--rb-accent) 22%, transparent);
  border: 1px solid color-mix(in srgb, var(--rb-accent) 60%, transparent);
  transition: transform calc(300ms * var(--rb-mo, 1)) var(--rb-ease);
}
.rb-pal-seg-b {
  position: relative; min-width: 38px; height: 24px; padding: 0 10px; border: 0; border-radius: 999px; background: transparent;
  color: var(--rb-text-4); font: 600 12px/1 var(--rb-font); white-space: nowrap; cursor: pointer;
  transition: color calc(180ms * var(--rb-mo, 1));
}
.rb-pal-seg-b.on { color: #fff; }
html.rb-reduce-motion .rb-pal-seg i, html.rb-reduce-motion .rb-pal-seg-b { transition: none !important; }
.rb-pal-list { position: relative; }
.rb-pal-hl { position: absolute; top: 0; left: 0; border-radius: 0; background: color-mix(in srgb, var(--rb-accent) 22%, transparent); pointer-events: none; transition: transform calc(220ms * var(--rb-mo)) var(--rb-ease), height calc(220ms * var(--rb-mo)) var(--rb-ease); }
.rb-pal-list.rb-hl-on .rb-pal-row { position: relative; }
.rb-pal-list.rb-hl-on .rb-pal-row.sel { background: transparent; }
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
@M .rb-pal-chip.rb-morph, @M .rb-pal-mode.rb-morph { animation: rb-morph calc(300ms * var(--rb-mo)) var(--rb-ease) backwards; }
@M .rb-pal-row.rb-stag { animation: rb-rowin calc(260ms * var(--rb-mo)) var(--rb-ease) backwards; animation-delay: calc(var(--i, 0) * 22ms * var(--rb-mo)); }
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

