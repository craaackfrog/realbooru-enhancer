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
