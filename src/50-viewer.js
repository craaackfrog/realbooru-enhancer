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

