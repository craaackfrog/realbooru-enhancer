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
