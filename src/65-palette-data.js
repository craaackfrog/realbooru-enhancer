  /* ==========================================================================
   * command palette: data
   * Prefixes: (none) or / = posts on this page and tag search,
   *           > = commands, * = favorites
   * ======================================================================== */
  const PAL = {
    mode: '',
    index: 0,
    rows: [],
    open: false,
    input: null,
    list: null,
    detail: null,
    chip: null,
    modeIco: null,
    prefixRow: null,
    settingsView: null, // null | 'root' | 'accent' | 'font'
  };

  function pageTags(filter) {
    const q = (filter || '').toLowerCase();
    const out = [];
    const seen = new Set();
    document.querySelectorAll('#tag-sidebar li a[href*="tags="], a.tag-type-general, a.tag-type-model, a.tag-type-metadata, a.model').forEach((a) => {
      const name = (a.textContent || '').trim().replace(/\s+/g, '_');
      if (!name || name === '+' || name === '-') return;
      const key = name.toLowerCase();
      if (seen.has(key)) return;
      if (q && !key.includes(q)) return;
      seen.add(key);
      const li = a.closest('li');
      const cls = (li && li.className) || a.className || '';
      let kind = 'tag';
      if (cls.includes('model') || a.classList.contains('model')) kind = 'model';
      else if (cls.includes('metadata')) kind = 'meta';
      else if (cls.includes('copyright')) kind = 'copyright';
      const countMatch = li && (li.textContent || '').match(/(\d+)\s*$/);
      out.push({
        kind: 'link',
        title: name.replace(/_/g, ' '),
        tag: name,
        sub: kind + (countMatch ? ' · ' + countMatch[1] : ''),
        href: tagSearchUrl(name),
        ico: kind === 'model' ? 'heart' : 'tag',
        detail: 'Open posts tagged “' + name.replace(/_/g, ' ') + '”.',
      });
    });
    return out.slice(0, 50);
  }

  function historyRows(filter) {
    const q = (filter || '').toLowerCase();
    return getSearchHistory()
      .filter((t) => !q || t.toLowerCase().includes(q))
      .map((t) => ({
        kind: 'link',
        title: t,
        tag: t,
        sub: 'Recent search',
        href: tagSearchUrl(t),
        ico: 'search',
      }));
  }

  /* ---------- search remote data: autocomplete + the results page ---------- */
  const REMOTE_CACHE_MAX = 20;
  const suggestCache = new Map();
  const resultCache = new Map();

  function remember(map, key, val) {
    map.set(key, val);
    if (map.size > REMOTE_CACHE_MAX) map.delete(map.keys().next().value);
    return val;
  }

  function siteRequest(url, referrer, accept) {
    return fetch(url, {
      headers: { accept, 'accept-language': 'en-GB,en;q=0.9', priority: 'u=1, i', 'x-requested-with': 'XMLHttpRequest' },
      referrer,
      body: null,
      method: 'GET',
      mode: 'cors',
      credentials: 'include',
    });
  }

  async function fetchSuggest(term) {
    if (suggestCache.has(term)) return suggestCache.get(term);
    const r = await siteRequest(
      location.origin + '/index.php?page=autocomplete&term=' + encodeURIComponent(term),
      location.href, '*/*');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    return remember(suggestCache, term, Array.isArray(j) ? j.map(String).slice(0, 10) : []);
  }

  async function fetchResults(query) {
    if (resultCache.has(query)) return resultCache.get(query);
    const url = location.origin + tagSearchUrl(query);
    const r = await siteRequest(url, url,
      'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const html = await r.text();
    const seen = new Set();
    const rows = parseFavPage(html).filter((x) => (seen.has(x.id) ? false : seen.add(x.id)));
    return remember(resultCache, query, rows);
  }

  // Last whitespace-separated token; a leading minus is negation, not part of the tag.
  function lastToken(raw) {
    const m = String(raw || '').match(/(\S*)$/);
    return m ? m[1] : '';
  }

  function scheduleRemote() {
    clearTimeout(PAL.remoteTimer);
    if (PAL.mode && PAL.mode !== '/') { PAL.remote = null; return; }
    const raw = PAL.input.value;
    const q = queryTokens(raw).join(' ');
    if (!q) { PAL.remote = null; return; }
    PAL.remoteTimer = setTimeout(() => runRemote(raw), 250);
  }

  async function runRemote(raw) {
    const q = queryTokens(raw).join(' ');
    const term = lastToken(raw).replace(/^-/, '');
    const state = { key: q, results: null, resultsError: false, suggest: [], nextPid: 50, hasMore: true, loadingMore: false, loadedPages: 0 };
    PAL.remote = state;
    const current = () => PAL.remote === state && PAL.open;
    const paint = () => { if (current()) renderPalette(true); };

    fetchResults(q)
      .then((rows) => { state.results = rows; state.nextPid = 50; state.hasMore = rows.length >= 40; })
      .catch(() => { state.resultsError = true; })
      .finally(paint);

    if (term) {
      fetchSuggest(term)
        .then((list) => { state.suggest = list; })
        .catch(() => { state.suggest = []; })
        .finally(paint);
    }
  }

  // Completes the token being typed. Enter on the first row still runs the full query.
  function applySuggestion(value) {
    const raw = PAL.input.value;
    const m = raw.match(/^(.*\s)?(-?)(\S*)$/);
    const head = (m && m[1]) || '';
    const neg = (m && m[2]) || '';
    PAL.input.value = head + neg + value + ' ';
    PAL.input.focus();
    renderPalette(false);
    scheduleRemote();
  }

  function favTitle(rec) {
    const t = splitTags(rec.tags).join(' ');
    return t ? t.slice(0, 120) : 'Post #' + rec.id;
  }

  function topCommands(filter) {
    const q = (filter || '').toLowerCase();
    const list = [
      {
        kind: 'cmd',
        id: 'fav-only',
        title: favOnly ? 'Show favorites only: On' : 'Show favorites only: Off',
        sub: 'Hide non-favorited posts on this page',
        ico: 'heart',
        toggle: favOnly,
        detail: 'Hides every thumbnail on this page that is not in your favorites.',
        run: () => { setFavOnly(!favOnly); },
      },
      {
        kind: 'cmd',
        id: 'panic',
        title: 'Panic: hide everything',
        sub: 'Backtick or P, anywhere',
        ico: 'x',
        detail: 'Swaps the page for a plain article, pauses video and renames the tab. Press the backtick or P key to return.',
        run: () => { closePalette(); panicToggle(); },
      },
      {
        kind: 'cmd',
        id: 'settings',
        title: 'Settings',
        sub: 'Accent, font, behavior',
        ico: 'settings',
        chevron: true,
        detail: 'Accent color, font, insult toasts, badges, keyboard navigation and motion.',
        run: () => { PAL.settingsView = 'root'; PAL.mode = '>'; PAL.input.value = ''; renderPalette(false); },
      },
      {
        kind: 'info',
        id: 'info',
        title: 'Info & backup',
        sub: 'Version, data and shortcuts',
        ico: 'info',
        detail: '',
      },
      {
        kind: 'cmd',
        id: 'random',
        title: 'Random post',
        sub: 'Jump to a random image',
        ico: 'shuffle',
        detail: 'Opens Realbooru’s random post endpoint.',
        run: () => { location.href = '/index.php?page=post&s=random'; },
      },
      {
        kind: 'cmd',
        id: 'posts',
        title: 'All posts',
        sub: 'Posts list',
        ico: 'image',
        detail: 'Go to the main posts grid.',
        run: () => { location.href = '/index.php?page=post&s=list'; },
      },
      {
        kind: 'cmd',
        id: 'tags-page',
        title: 'Tags list',
        sub: 'Browse all tags',
        ico: 'tag',
        detail: 'Open the site tag index.',
        run: () => { location.href = '/index.php?page=tags&s=list'; },
      },
      {
        kind: 'cmd',
        id: 'pools',
        title: 'Pools',
        sub: 'Open pools',
        ico: 'pools',
        detail: 'Browse pools on Realbooru.',
        run: () => { location.href = '/index.php?page=pool&s=list'; },
      },
      {
        kind: 'cmd',
        id: 'debug-blur',
        title: 'Debug blur: ' + (settings.debugBlur ? 'On' : 'Off'),
        sub: 'Blur all images and videos for screenshots',
        ico: 'image',
        toggle: !!settings.debugBlur,
        detail: 'Blurs every image and video on the page, the viewer and the palette, so screenshots can be shared.',
        run: () => save('debugBlur', !settings.debugBlur),
      },
      {
        kind: 'cmd',
        id: 'debug-px-top',
        title: 'Debug blur strength: ' + settings.debugBlurPx + 'px',
        sub: 'Cycles 0 → 2 → 4 → 8 → 16 → 24 px',
        ico: 'settings',
        detail: 'How strong the debug blur is. Lower is easier to see; 0 is no blur.',
        run: () => {
          const cycle = [0, 2, 4, 8, 16, 24];
          const i = cycle.indexOf(Number(settings.debugBlurPx));
          save('debugBlurPx', cycle[(i + 1) % cycle.length]);
        },
      },
      {
        kind: 'cmd',
        id: 'sync-site-favs',
        title: 'Sync site favorites',
        sub: siteSyncedText(),
        ico: 'heart',
        detail: 'Reads every page of your Realbooru favorites into the local cache that drives badges and * mode. Changes made on the site appear after the next sync.',
        run: () => { syncSiteFavorites(); },
      },
      {
        kind: 'cmd',
        id: 'clear-site-favs',
        title: 'Clear favorite cache',
        sub: 'Forgets the cache only',
        ico: 'trash',
        detail: 'Empties the local cache. Your Realbooru account is not changed; run Sync to rebuild the cache.',
        run: () => { clearSiteFavs(); if (PAL.open) renderPalette(true); },
      },
      {
        kind: 'cmd',
        id: 'rescan',
        title: 'Rescan page',
        sub: 'Enhance thumbnails added by infinite scroll',
        ico: 'search',
        detail: 'Runs the enhancer over the current grid again.',
        run: () => { scanThumbs(); showToast('Page rescanned.', 'neutral'); },
      },
      {
        kind: 'cmd',
        id: 'clear-history',
        title: 'Clear search history',
        sub: 'Remove recent palette searches',
        ico: 'trash',
        detail: 'Wipes locally stored recent searches used by the palette.',
        run: () => { clearSearchHistory(); renderPalette(false); },
      },
    ];
    if (!q) return list;
    return list.filter((c) => (c.title + ' ' + c.sub).toLowerCase().includes(q));
  }

