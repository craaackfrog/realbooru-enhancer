  const CSS_PAL = `
#rb-pal-backdrop {
  position: fixed; inset: 0; z-index: var(--rb-z-top);
  background: rgba(0,0,0,.5);
  backdrop-filter: blur(var(--rb-blur)); -webkit-backdrop-filter: blur(var(--rb-blur));
  display: flex; align-items: flex-start; justify-content: center;
  /* 805px = full palette (781px) + 24px bottom gap: short windows move it up first, then shrink its body. */
  box-sizing: border-box; padding: clamp(24px, calc(100vh - 805px), 16vh) 0 24px;
  visibility: hidden; opacity: 0;
  transition: opacity .3s var(--rb-ease), visibility 0s linear .3s;
}
#rb-pal-backdrop.open { visibility: visible; opacity: 1; transition: opacity .3s var(--rb-ease), visibility 0s; }
#rb-pal {
  width: min(1186px, 94vw); max-height: 100%; box-sizing: border-box;
  display: flex; flex-direction: column; overflow: hidden;
  background: rgba(18,18,18,.97); border: 1px solid var(--rb-line-2);
  border-radius: var(--rb-r-panel); box-shadow: var(--rb-shadow-panel);
  transform: translateY(40px) scale(.95); transition: transform .3s var(--rb-ease);
  color: var(--rb-text-1);
}
#rb-pal-backdrop.open #rb-pal { transform: none; }
.rb-pal-head {
  display: flex; align-items: center; gap: 10px;
  padding: 12px 14px; border-bottom: 1px solid var(--rb-line-1);
}
/* !important: on the live site the icon came out white, not in the accent. */
.rb-pal-mode, .rb-pal-mode svg { color: var(--rb-accent) !important; }
.rb-pal-mode { display: flex; flex: none; }
#rb-pal-input {
  flex: 1; min-width: 0; background: transparent; border: none;
  color: #eee; font-size: 17px; padding: 6px 0; outline: none;
}
#rb-pal-input::placeholder { color: var(--rb-text-5); }
.rb-pal-chip {
  display: inline-flex; align-items: center; flex: none;
  height: 28px; box-sizing: border-box; padding: 0 12px;
  font-size: 12px; font-weight: 500; color: var(--rb-text-1); background: var(--rb-bg-3);
  border: 1px solid var(--rb-line-3); border-radius: var(--rb-r-pill);
}
.rb-pal-chip[hidden] { display: none; }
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
.rb-pal-body { flex: 0 1 640px; display: grid; grid-template: minmax(0, 1fr) / 430px 1fr; min-height: 0; }
.rb-pal-list {
  height: 100%; overflow-y: auto; border-right: 1px solid var(--rb-line-1);
  padding: 4px 0; box-sizing: border-box; scrollbar-width: thin;
}
.rb-pal-detail { height: 100%; overflow-y: auto; padding: 20px 22px; box-sizing: border-box; min-width: 0; }
.rb-pal-hdr {
  height: 26px; display: flex; align-items: center; padding: 0 12px;
  font-size: 11px; font-weight: 600; color: var(--rb-text-4);
  text-transform: uppercase; letter-spacing: .7px;
}
.rb-pal-row {
  height: 56px; display: flex; align-items: center; gap: 12px;
  padding: 0 12px; cursor: pointer; color: var(--rb-text-1);
}
.rb-pal-row.sel { background: color-mix(in srgb, var(--rb-accent) 22%, transparent); color: var(--rb-text-0); }
.rb-pal-ico {
  width: 36px; height: 36px; flex: none; border-radius: 8px;
  background: #1d1d1d; border: 1px solid #2e2e2e;
  display: flex; align-items: center; justify-content: center; color: #aaa; overflow: hidden;
}
.rb-pal-ico.rb-pal-ico-thumb { width: 64px; height: 36px; border-radius: 5px; }
.rb-pal-ico img { width: 100%; height: 100%; object-fit: cover; }
.rb-pal-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.rb-pal-t {
  font-size: 14px; font-weight: 600; color: #f2f2f2; letter-spacing: -0.01em;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.rb-pal-s {
  font-size: 12px; color: #8a8a8a; line-height: 1.25;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.rb-pal-row.sel .rb-pal-t { color: #fff; }
.rb-pal-row.sel .rb-pal-s { color: #c4c4c4; }
.rb-pal-empty { padding: 16px 12px; font-size: 13px; color: #777; }
.rb-pal-chevron { flex: none; color: var(--rb-text-4); display: flex; }
.rb-pal-tog {
  flex: none; position: relative; width: 46px; height: 26px; box-sizing: border-box; border-radius: 999px;
  border: 1px solid var(--rb-line-3); background: var(--rb-bg-2);
  transition: background calc(180ms * var(--rb-mo, 1)), border-color calc(180ms * var(--rb-mo, 1));
}
.rb-pal-tog i {
  position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 999px; background: var(--rb-text-4);
  transition: transform calc(180ms * var(--rb-mo, 1)) var(--rb-ease), width calc(120ms * var(--rb-mo, 1)) var(--rb-ease), background calc(180ms * var(--rb-mo, 1));
}
.rb-pal-tog.on {
  border-color: color-mix(in srgb, var(--rb-accent) 60%, transparent);
  background: color-mix(in srgb, var(--rb-accent) 22%, transparent);
}
.rb-pal-tog.on i { transform: translateX(20px); background: var(--rb-accent); }
.rb-pal-row:active .rb-pal-tog i { width: 24px; }
.rb-pal-row:active .rb-pal-tog.on i { transform: translateX(14px); }
html.rb-reduce-motion .rb-pal-tog, html.rb-reduce-motion .rb-pal-tog i { transition: none !important; }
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
.rb-pal-detail-title { font-size: 20px; font-weight: 700; color: #fff; letter-spacing: -0.02em; margin-bottom: 6px; line-height: 1.2; }
.rb-pal-detail-sub { font-size: 13px; color: var(--rb-text-3); margin-bottom: 18px; line-height: 1.4; }
.rb-pal-detail-section { margin-top: 18px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,.08); }
.rb-pal-detail-section-title {
  font-weight: 700; font-size: 11px; color: var(--rb-accent);
  text-transform: uppercase; letter-spacing: .8px; margin-bottom: 10px;
}
.rb-pal-detail-body { font-size: 13px; color: var(--rb-text-2); line-height: 1.55; }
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
.rb-pal-actions { display: flex; gap: 10px; margin-top: 16px; }
.rb-pal-swatches { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.rb-pal-swatch { width: 28px; height: 28px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; box-sizing: border-box; }
.rb-pal-swatch.on { border-color: #fff; box-shadow: 0 0 0 2px var(--rb-accent); }
.rb-pal-foot {
  display: flex; align-items: center; justify-content: space-between;
  gap: 12px; padding: 8px 14px; border-top: 1px solid var(--rb-line-1);
  font-size: 12px; color: var(--rb-text-4);
}
.rb-pal-foot kbd {
  display: inline-block; min-width: 22px; text-align: center;
  font: 600 11px/1.2 monospace; color: #fff;
  background: #222; border: 1px solid #444; border-bottom-width: 2px;
  border-radius: 5px; padding: 2px 5px; margin: 0 2px;
}
`;

