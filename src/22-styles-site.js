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
.rb-hkbd kbd {
  display: inline-grid; place-items: center; min-width: 20px; height: 20px; padding: 0 6px; box-sizing: border-box;
  border-radius: 6px; background: var(--rb-bg-3); border: 1px solid var(--rb-line-2); border-bottom-width: 2px;
  color: var(--rb-text-1); font: 600 11px/1 var(--rb-font);
}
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
html.rb-site .rb-fav-hide { display: none !important; }
@media (max-width: 760px) { html.rb-site .rb-fav-chips, html.rb-site .rb-fav-kbd { display: none; } }
html.rb-site .rb-fav-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(var(--rb-tile-w), 1fr)); gap: 8px; grid-auto-flow: dense;
  margin: 0; padding: 0;
}
/* 1.55.0: the grid sizes rows from tiles only. Tiles are fixed 4:5 boxes and stray children cannot add height. */
html.rb-site .rb-fav-grid { align-items: start; grid-auto-rows: min-content; }
html.rb-site .rb-fav-grid > :not(span.thumb) { display: none !important; }
html.rb-site .rb-fav-grid > span.thumb { contain: size layout; }
html.rb-site .rb-fav-grid > span.thumb {
  position: relative; display: block; float: none; width: auto; height: auto; aspect-ratio: 4 / 5;
  margin: 0; padding: 0; border: 0; overflow: hidden; border-radius: 12px; background: var(--rb-bg-2);
}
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
