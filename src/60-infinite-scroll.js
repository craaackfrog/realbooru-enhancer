  /* ==========================================================================
   * infinite scroll + preload for post lists (grid, then shared by viewer & palette)
   * pid steps of 50, same as the site and favorites sync.
   * ======================================================================== */
  const SCROLL = {
    enabled: false,
    mode: 'posts',      // 'posts' | 'favs'
    loading: false,
    hasMore: true,
    nextPid: 0,
    tags: '',
    uid: '',
    loadedPages: 0,
    pre: null,          // Promise of next page HTML (preload)
    sentinel: null,
    observer: null,
  };

  function isPostListPage() {
    if (FEED.on) return false; // the feed has its own batches
    const p = new URLSearchParams(location.search);
    return (p.get('page') === 'post' && (p.get('s') === 'list' || !p.get('s'))) ||
      !!document.querySelector('.items .col.thumb, .items span.thumb');
  }

  function listUrl(tags, pid) {
    let u = location.origin + '/index.php?page=post&s=list';
    if (tags) u += '&tags=' + queryTokens(tags).map(encodeURIComponent).join('+');
    if (pid) u += '&pid=' + pid;
    return u;
  }

  function favListUrl(uid, pid) {
    let u = location.origin + '/index.php?page=favorites&s=view&id=' + encodeURIComponent(uid);
    if (pid) u += '&pid=' + pid;
    return u;
  }

  function parseThumbsFromHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const host = doc.querySelector('.items') || doc.querySelector('.rb-fav-grid') || doc.body;
    return [...host.querySelectorAll('.col.thumb, span.thumb')].filter((c) => c.querySelector('a img'));
  }

  function fetchListPage(tags, pid) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url: listUrl(tags, pid),
        timeout: 20000,
        onload: (r) => (r.status >= 200 && r.status < 400) ? resolve(r.responseText) : reject(new Error('HTTP ' + r.status)),
        onerror: () => reject(new Error('network error')),
        ontimeout: () => reject(new Error('timed out')),
      });
    });
  }

  function fetchFavListPage(uid, pid) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url: favListUrl(uid, pid),
        timeout: 20000,
        onload: (r) => (r.status >= 200 && r.status < 400) ? resolve(r.responseText) : reject(new Error('HTTP ' + r.status)),
        onerror: () => reject(new Error('network error')),
        ontimeout: () => reject(new Error('timed out')),
      });
    });
  }

  // Shared fetch+parse. Returns { items, nodes } or empty. Does not touch the DOM.
  async function fetchMorePosts(tags, pid) {
    const html = await fetchListPage(tags, pid);
    const nodes = parseThumbsFromHtml(html);
    const items = nodes.map((n) => {
      // Temporary node so readThumb works; not yet in the live document.
      const tmp = document.importNode(n, true);
      return { node: tmp, item: null };
    });
    // We need live-like read; parse from attributes instead for safety.
    const parsed = parseFavPage(html);
    return { nodes: nodes.map((n) => document.importNode(n, true)), items: parsed };
  }

  async function loadNextPage(opts) {
    opts = opts || {};
    if (!SCROLL.enabled || SCROLL.loading || !SCROLL.hasMore) return [];
    const max = Number(settings.infiniteMaxPages) || 0;
    if (max > 0 && (SCROLL.loadedPages || 0) >= max) {
      SCROLL.hasMore = false;
      if (SCROLL.sentinel) SCROLL.sentinel.textContent = 'Page limit reached';
      return [];
    }
    SCROLL.loading = true;
    const pid = SCROLL.nextPid;
    if (SCROLL.sentinel) SCROLL.sentinel.textContent = 'Loading…';
    try {
      let html = null;
      if (SCROLL.pre && SCROLL.pre.pid === pid) {
        html = await SCROLL.pre.promise;
        SCROLL.pre = null;
      }
      if (!html) {
        html = SCROLL.mode === 'favs'
          ? await fetchFavListPage(SCROLL.uid, pid)
          : await fetchListPage(SCROLL.tags, pid);
      }

      let nodes = parseThumbsFromHtml(html);
      // A repeated page means the list has ended.
      if (SCROLL.mode === 'favs') nodes = nodes.filter((n) => { const a = n.querySelector('a[id]'); return !a || !document.getElementById(a.id); });
      if (!nodes.length) {
        SCROLL.hasMore = false;
        return [];
      }
      const grid = SCROLL.mode === 'favs'
        ? document.querySelector('.rb-fav-grid')
        : document.querySelector('.items');
      const sen = SCROLL.sentinel;
      const added = [];
      nodes.forEach((n) => {
        const live = document.importNode(n, true);
        // Favorites pages carry Remove links and <br> noise — clean like enhanceFavPage.
        if (SCROLL.mode === 'favs') {
          live.querySelectorAll('br').forEach((b) => b.remove());
          const rm = [...live.querySelectorAll('a')].find((a) =>
            /s=delete/.test((a.getAttribute('href') || '') + ' ' + (a.getAttribute('onclick') || '')));
          if (rm) {
            rm.classList.add('rb-fav-remove');
            rm.setAttribute('aria-label', 'Remove from favorites');
            rm.replaceChildren(iconNode('x', 12));
          }
        }
        if (grid) {
          if (sen && sen.parentNode === grid) grid.insertBefore(live, sen);
          else grid.appendChild(live);
        }
        enhanceThumb(live);
        added.push(readThumb(live));
      });
      if (grid && sen) grid.appendChild(sen);

      refreshBadges();
      SCROLL.nextPid = pid + 50;
      SCROLL.loadedPages = (SCROLL.loadedPages || 0) + 1;
      if (max > 0 && SCROLL.loadedPages >= max) SCROLL.hasMore = false;
      if (SCROLL.hasMore) {
        const next = SCROLL.nextPid;
        SCROLL.pre = {
          pid: next,
          promise: (SCROLL.mode === 'favs'
            ? fetchFavListPage(SCROLL.uid, next)
            : fetchListPage(SCROLL.tags, next)).catch(() => null),
        };
      }
      // Observed again, so it fires again if the new rows did not push it out of reach (a big screen, a short page).
      if (SCROLL.hasMore && sen && SCROLL.observer) { SCROLL.observer.unobserve(sen); SCROLL.observer.observe(sen); }
      if (!opts.silent) showToast('Loaded ' + added.length + ' more posts.', 'neutral');
      return added.filter((t) => t.id);
    } catch (e) {
      showToast('Could not load more posts: ' + e.message, 'error');
      return [];
    } finally {
      SCROLL.loading = false;
      if (SCROLL.sentinel) {
        SCROLL.sentinel.textContent = SCROLL.hasMore ? '' : ((Number(settings.infiniteMaxPages) || 0) > 0 && (SCROLL.loadedPages || 0) >= (Number(settings.infiniteMaxPages) || 0) ? 'Page limit reached' : 'End of results');
      }
    }
  }

  function setupInfiniteScroll() {
    const onList = settings.siteTheme && settings.infiniteSite && isPostListPage();
    const onFavs = settings.siteTheme && settings.infiniteSite && isFavoritesPage();
    if (!onList && !onFavs) {
      SCROLL.enabled = false;
      if (SCROLL.observer) { SCROLL.observer.disconnect(); SCROLL.observer = null; }
      const old = document.getElementById('rb-scroll-sentinel');
      if (old) old.remove();
      return;
    }

    const p = new URLSearchParams(location.search);
    const pid = parseInt(p.get('pid') || '0', 10) || 0;
    SCROLL.enabled = true;
    SCROLL.mode = onFavs ? 'favs' : 'posts';
    SCROLL.tags = onFavs ? '' : (p.get('tags') || '');
    SCROLL.uid = onFavs ? (p.get('id') || getFavUserId() || '') : '';
    SCROLL.nextPid = pid + 50;
    SCROLL.hasMore = true;
    SCROLL.loading = false;
    SCROLL.loadedPages = 0;
    SCROLL.pre = null;

    const grid = onFavs
      ? document.querySelector('.rb-fav-grid')
      : document.querySelector('.items');
    if (!grid) return;
    if (onFavs && !SCROLL.uid) return;

    let sen = document.getElementById('rb-scroll-sentinel');
    if (!sen) {
      sen = el('div', null);
      sen.id = 'rb-scroll-sentinel';
      sen.style.cssText = 'grid-column:1/-1;height:48px;display:flex;align-items:center;justify-content:center;color:var(--rb-text-4);font-size:12px;pointer-events:none;';
      grid.appendChild(sen);
    } else {
      grid.appendChild(sen);
    }
    SCROLL.sentinel = sen;

    if (SCROLL.observer) SCROLL.observer.disconnect();
    const margin = Math.max(200, Number(settings.infinitePreloadPx) || 800);
    SCROLL.observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) loadNextPage({ silent: true });
    }, { root: null, rootMargin: margin + 'px 0px', threshold: 0 });
    SCROLL.observer.observe(sen);

    SCROLL.pre = {
      pid: SCROLL.nextPid,
      promise: (onFavs
        ? fetchFavListPage(SCROLL.uid, SCROLL.nextPid)
        : fetchListPage(SCROLL.tags, SCROLL.nextPid)).catch(() => null),
    };
  }

