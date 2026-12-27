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

