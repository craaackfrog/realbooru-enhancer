  /* ==========================================================================
   * init
   * ======================================================================== */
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
    new MutationObserver(onMutations).observe(document.body, { childList: true, subtree: true });
    console.log('Realbooru Enhancer ' + VERSION + ' loaded');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
