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
