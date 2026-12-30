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
    settingsView: null, // null | 'root' | 'font' | 'logo' | 'cfont'
    trail: [], // the pages behind the open one, as [view, row id]
    shown: {}, // the last drawn value of each switch and segment, by row id
    armed: null, // id of a row that acts on its second press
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

  const DATA_ROW = { kind: 'data', id: 'data', title: 'Sync & backup', sub: 'Your data and its size', words: 'cloud cloudflare storage cache export import restore', ico: 'refresh' };

  function wipe(id, title, sub, keys, ask) {
    return {
      kind: 'cmd', id, title, sub, ico: 'trash', detail: ask,
      run: () => {
        if (!window.confirm(ask)) return;
        keys.forEach((k) => dropPref(k));
        FT = null;
        TT = null;
        starSetCache = null;
        document.dispatchEvent(new CustomEvent('rb-stars'));
      },
    };
  }

  function commandRows() {
    return [
      {
        kind: 'cmd',
        id: 'fav-only',
        title: 'Show favorites only',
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
        sub: 'Appearance, feed, previews, Sky',
        words: 'preferences options',
        ico: 'settings',
        chevron: true,
        detail: 'Every setting, by section. You can also type its name from here.',
        run: () => { PAL.mode = '>'; PAL.input.value = ''; openSettingsView('root'); },
      },
      {
        kind: 'info',
        id: 'info',
        title: 'Info',
        sub: 'Version and shortcuts',
        words: 'about help keys credits',
        ico: 'info',
      },
      DATA_ROW,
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
        run: () => { clearSearchHistory(); renderPalette(true); },
      },
      ...(cloudOn() ? [{
        kind: 'cmd', id: 'sync-now', title: 'Sync now', sub: 'With your other browsers', words: 'cloud cloudflare', ico: 'shuffle',
        detail: 'Sends and fetches changes through your sync worker now.',
        run: () => { cloudSync(); },
      }] : []),
      wipe('clear-tags', 'Clear scanned tags', 'Full tags and tag types', ['rb_fav_tags', 'rb_tag_types'], 'Delete the scanned tags? Taste and orbits fall back to partial tags until you scan again.'),
      wipe('clear-pos', 'Clear star positions', 'Sky layout goes back to automatic', ['rb_star_pos'], 'Delete dragged star positions? The sky lays itself out again.'),
      wipe('clear-log', 'Clear favorite log', 'Active hours start over', ['rb_fav_log', 'rb_fav_at'], 'Delete the favorite log and dates used for Active hours and insights?'),
      {
        kind: 'cmd', id: 'sky-event', title: 'Play a sky event', sub: SKY_FX_LABELS.join(', '), ico: 'star',
        detail: 'Plays it the next time the Sky is on screen.',
        run: () => { SKY.queue = (SKY.queue || []).concat(SKY_FX); showToast('Queued for the Sky.', 'neutral'); },
      },
      {
        kind: 'cmd', id: 'backup-settings', title: 'Back up settings', sub: 'A copy kept in this browser', ico: 'settings',
        detail: 'Saves your settings, stars and pins. A new backup replaces the last one.',
        run: () => backupSettings(),
      },
      {
        kind: 'cmd', id: 'restore-settings', title: 'Restore settings', sub: 'From the last settings backup', ico: 'back',
        detail: 'Puts the last settings backup back and reloads the page. Asks first.',
        run: restoreSettings,
      },
      {
        kind: 'cmd', id: 'export-data', title: 'Save data to a file', sub: 'Everything the script stores', words: 'export backup download', ico: 'image',
        detail: 'Downloads one JSON file with your settings, stars and caches.',
        run: exportData,
      },
      {
        kind: 'cmd', id: 'import-data', title: 'Load data from a file', sub: 'Replaces what is stored now', words: 'import restore upload', ico: 'image',
        detail: 'Loads a file made by “Save data to a file” and reloads the page. Asks first.',
        run: importData,
      },
    ];
  }

  // Pages of the site. The bare ">" list leaves them out.
  function linkRows() {
    return [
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
    ];
  }

  // Every command and every setting that holds all the words, each once. The site's pages join a search made in ">".
  // A search for posts matches only from the start of a word, so a tag does not drag in half the settings.
  function commandModeRows(text) {
    const inMode = PAL.mode === '>';
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    const settingRows = settingsGroups();
    const taken = settingRows.flatMap((g) => g[1].map((r) => r.id));
    const groups = [['Commands', commandRows().filter((r) => !taken.includes(r.id))], ...settingRows];
    if (inMode && words.length) groups.push(['Go to', linkRows()]);
    return groups.flatMap(([name, rows]) => {
      const hits = rows.filter((r) => {
        const hay = ' ' + [name, r.title, r.sub, r.words, ...(r.seg ? r.seg.labels : []), ...(r.swatches || []).map((c) => c[1])].join(' ').toLowerCase();
        return words.every((w) => hay.includes(inMode ? w : ' ' + w));
      });
      return hits.length ? [{ kind: 'hdr', title: name }, ...hits] : [];
    });
  }
