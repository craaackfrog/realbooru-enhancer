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

