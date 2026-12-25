  /* ==========================================================================
   * favorites (one storage key per post, so tabs cannot overwrite each other)
   * ======================================================================== */
  const SEARCH_HISTORY_KEY = 'rb_search_history';

  // Tags arrive space-separated from the site, or comma-separated from older saves.
  // Snake case is kept as-is; URL escapes are decoded.
  function splitTags(str) {
    return String(str || '')
      .split(/[\s,]+/)
      .map((t) => { try { return decodeURIComponent(t); } catch (e) { return t; } })
      .filter(Boolean);
  }

  // Canonical tag names from either save format: comma separated (grid titles, where a
  // multi-word tag has spaces) or space separated (the favorites page, snake case).
  function tagList(str) {
    const s = String(str || '');
    return (s.includes(',') ? s.split(',') : s.split(/\s+/)).map((t) => t.trim().replace(/\s+/g, '_').toLowerCase()).filter(Boolean);
  }

  // Local-only favorites were replaced by the server-backed list in 1.10.1. Remove them once.
  const PURGE_FLAG = 'rb_local_favs_purged';
  function purgeLocalFavorites() {
    try {
      if (GM_getValue(PURGE_FLAG, false)) return;
      GM_listValues()
        .filter((k) => k.startsWith('fav:') || k === 'realbooru_favorited_posts')
        .forEach((k) => GM_deleteValue(k));
      GM_setValue(PURGE_FLAG, true);
    } catch (e) { /* storage unavailable: nothing to purge */ }
  }

  // Favorites live on Realbooru. This cache mirrors your account list for badges and * mode.
  const FAV_ADD_URL = (id) => 'https://realbooru.com/public/addfav.php?id=' + id;
  const FAV_DEL_URL = (id) => 'https://realbooru.com/index.php?page=favorites&s=delete&id=' + id;
  const FAV_REFERRER = (id) => 'https://realbooru.com/index.php?page=post&s=view&id=' + id;
  const favPending = new Set();
  let FAVS = { ids: new Set(), items: [] };

  function refreshFavCache() {
    const items = loadSiteFavs().items;
    FAVS = { ids: new Set(items.map((r) => String(r.id))), items };
    if (typeof syncPostFavBtn === 'function') syncPostFavBtn();
  }

  function saveFavCache(items) {
    const cur = loadSiteFavs();
    GM_setValue(SITE_FAV_KEY, jstr({ syncedAt: cur.syncedAt, uid: cur.uid, items }));
    refreshFavCache();
  }

  function isFav(id) {
    return !!id && FAVS.ids.has(String(id));
  }

  // When you favorite, kept for the Taste page (it only knows the time from now on).
  const FAVLOG_KEY = 'rb_fav_log';
  function favLog() {
    try {
      const a = jparse(GM_getValue(FAVLOG_KEY, '[]'));
      return Array.isArray(a) ? a.filter(Number.isFinite) : [];
    } catch (e) { return []; }
  }
  function logFav(id) {
    const t = Date.now();
    GM_setValue(FAVLOG_KEY, jstr([...favLog(), t].slice(-2000)));
    if (id) setFavAt(id, t);
  }

  // Adds or removes the favorite on the site. Resolves to the new state.
  async function toggleFavorite(item, opts) {
    const back = !!(opts && opts.back);
    if (!item || !item.id) {
      showToast('This post has no ID, so it cannot be favorited.', 'error');
      return false;
    }
    const id = String(item.id);
    if (favPending.has(id)) return isFav(id);
    const was = isFav(id);
    favPending.add(id);
    try {
      const res = await fetch(was ? FAV_DEL_URL(id) : FAV_ADD_URL(id), {
        headers: was
          ? {
            accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/jxl,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
            'accept-language': 'en-GB,en;q=0.9',
            priority: 'u=0, i',
            'upgrade-insecure-requests': '1',
          }
          : {
            accept: '*/*',
            'accept-language': 'en-GB,en;q=0.9',
            priority: 'u=1, i',
            'x-requested-with': 'XMLHttpRequest',
          },
        referrer: FAV_REFERRER(id),
        body: null,
        method: 'GET',
        mode: 'cors',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const items = loadSiteFavs().items.filter((r) => String(r.id) !== id);
      if (was) {
        saveFavCache(items);
        setFavAt(id, 0);
        sfx('unfav');
        showToast('Removed from favorites.', 'neutral', { undo: () => toggleFavorite(item, { back: true }) });
      } else {
        items.unshift({
          id,
          thumb: item.thumb || null,
          tags: item.tags || '',
          video: !!item.video,
          rating: item.rating || '',
        });
        saveFavCache(items);
        logFav(id);
        sfx('fav');
        if (settings.showInsults && !back) showInsult();
        else showToast(back ? 'Back in favorites.' : 'Added to favorites.', 'pink', { undo: () => toggleFavorite(item, { back: true }) });
      }
      document.dispatchEvent(new CustomEvent('rb-fav-fx', { detail: { id, on: !was } }));
      return !was;
    } catch (e) {
      showToast('Could not update the favorite on Realbooru: ' + e.message, 'error');
      return was;
    } finally {
      favPending.delete(id);
      refreshBadges();
    }
  }

  /* ==========================================================================
   * site favorites: your Realbooru favorites page, read into a local list.
   * Pages are fetched with pid steps of 50, like the site's own pagination.
   * ======================================================================== */
  const SITE_FAV_KEY = 'rb_site_favs';
  const SITE_SYNC_MAX_AGE = 24 * 60 * 60 * 1000;
  const SYNC = { running: false };

  function loadSiteFavs() {
    try {
      const d = jparse(GM_getValue(SITE_FAV_KEY, 'null'));
      return d && Array.isArray(d.items) ? d : { syncedAt: 0, items: [] };
    } catch (e) { return { syncedAt: 0, items: [] }; }
  }

  // Your user id appears in the favorites URL and in the pagination links,
  // which only carry it inside onclick="" attributes, so scan the page HTML.
  function getFavUserId() {
    const hay = location.search + ' ' + document.documentElement.innerHTML;
    const m = hay.match(/page=favorites(?:&amp;|&)s=view(?:&amp;|&)id=(\d+)/);
    return m ? m[1] : null;
  }

  function parseFavPage(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const ratings = {};
    for (const m of html.matchAll(/posts\[(\d+)\]\s*=\s*\{[^}]*?'rating':'([^']*)'/g)) {
      ratings[m[1]] = m[2];
    }
    const out = [];
    doc.querySelectorAll('span.thumb, .col.thumb').forEach((span) => {
      const a = span.querySelector('a[href*="page=post"]');
      const img = span.querySelector('img');
      const m = a && a.getAttribute('href').match(/[?&]id=(\d+)/);
      if (!m) return;
      const tags = img ? (img.getAttribute('title') || '') : '';
      out.push({
        id: m[1],
        thumb: img ? new URL(img.getAttribute('src'), location.origin).href : null,
        tags,
        video: /(^|[\s,])(webm|mp4|animated)([\s,]|$)/.test(tags),
        rating: ratings[m[1]] || '',
      });
    });
    return out;
  }

  function fetchFavPage(uid, pid) {
    const url = location.origin + '/index.php?page=favorites&s=view&id=' + uid + (pid ? '&pid=' + pid : '');
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url,
        timeout: 20000,
        onload: (r) => resolve(r.responseText),
        onerror: () => reject(new Error('network error')),
        ontimeout: () => reject(new Error('timed out')),
      });
    });
  }

  async function syncSiteFavorites() {
    if (SYNC.running) return;
    const uid = getFavUserId();
    if (!uid) {
      showToast('No favorites link found. Log in to Realbooru first.', 'error');
      return;
    }
    SYNC.running = true;
    const items = [];
    const seen = new Set();
    try {
      for (let page = 0; page < 100; page++) {
        const rows = parseFavPage(await fetchFavPage(uid, page * 50));
        let fresh = 0;
        rows.forEach((r) => {
          if (!seen.has(r.id)) {
            seen.add(r.id);
            items.push(r);
            fresh++;
          }
        });
        if (!fresh) break;
        showToast('Syncing site favorites: ' + items.length + ' so far…', 'neutral');
        await new Promise((res) => setTimeout(res, 400));
      }
      if (!items.length) {
        showToast('No favorites found. Kept the previous list.', 'error');
        return;
      }
      GM_setValue(SITE_FAV_KEY, jstr({ syncedAt: Date.now(), uid, items }));
      refreshFavCache();
      showToast('Synced ' + items.length + ' site favorites.', 'neutral');
    } catch (e) {
      showToast('Favorite sync failed: ' + e.message, 'error');
    } finally {
      SYNC.running = false;
      if (PAL.open) renderPalette(true);
    }
  }

  function clearSiteFavs() {
    GM_deleteValue(SITE_FAV_KEY);
    refreshFavCache();
    showToast('Site favorite list cleared. Your account is unchanged.', 'neutral');
  }

  function siteSyncedText() {
    const s = loadSiteFavs();
    if (!s.syncedAt) return 'Never synced';
    return s.items.length + ' posts · synced ' + new Date(s.syncedAt).toLocaleString();
  }

  function maybeAutoSync() {
    const s = loadSiteFavs();
    if (getFavUserId() && Date.now() - (s.syncedAt || 0) > SITE_SYNC_MAX_AGE) syncSiteFavorites();
  }

  // Full tags per favorite. The listing's thumbnail title is partial, so each post page is read once.
  const FT_KEY = 'rb_fav_tags';
  const TT_KEY = 'rb_tag_types';
  let FT = null;
  let TT = null;
  function favTagMap() {
    if (!FT) { try { FT = jparse(GM_getValue(FT_KEY, '{}')) || {}; } catch (e) { FT = {}; } }
    return FT;
  }
  function tagTypes() {
    if (!TT) { try { TT = jparse(GM_getValue(TT_KEY, '{}')) || {}; } catch (e) { TT = {}; } }
    return TT;
  }
  function favTagList(r) {
    const full = favTagMap()[r.id];
    return full && full.length ? full : tagList(r.tags);
  }
  const SCAN = { running: false, done: 0, total: 0, fns: new Set() };
  async function scanFavTags() {
    if (SCAN.running) return;
    const map = favTagMap();
    const types = tagTypes();
    const todo = FAVS.items.filter((r) => !(map[r.id] || []).length);
    if (!todo.length) return;
    Object.assign(SCAN, { running: true, done: 0, total: todo.length });
    const emit = () => SCAN.fns.forEach((f) => f());
    const save = () => {
      GM_setValue(FT_KEY, jstr(map));
      GM_setValue(TT_KEY, jstr(types));
    };
    let next = 0;
    let fails = 0;
    let streak = 0;
    const worker = async () => {
      while (next < todo.length && streak < 5) {
        const r = todo[next++];
        try {
          const res = await fetch(postPageUrl(r.id), { credentials: 'include' });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const d = parsePostDetails(await res.text());
          if (!d.tags.length) throw new Error('no tags');
          map[r.id] = d.tags.map((t) => canonTag(t.name));
          d.tags.forEach((t) => { types[canonTag(t.name)] = t.type; });
          streak = 0;
        } catch (e) { fails++; streak++; }
        SCAN.done++;
        if (SCAN.done % 10 === 0) save();
        emit();
        await new Promise((ok) => setTimeout(ok, 150));
      }
    };
    await Promise.all(mapN(settings.devScanThreads, worker));
    save();
    SCAN.running = false;
    emit();
    showToast(streak >= 5 ? 'Tag scan stopped: the site stopped answering.' : fails ? 'Scanned with ' + fails + ' failures.' : 'Scanned tags for ' + todo.length + ' favorites.', streak >= 5 || fails ? 'error' : 'neutral');
  }

  function favoriteRows(query) {
    const q = (query || '').toLowerCase();
    return FAVS.items
      .map((r) => ({ ...r, source: 'site' }))
      .filter((r) => !q || (r.id + ' ' + (r.tags || '')).toLowerCase().includes(q));
  }

  /* ==========================================================================
   * search history (palette only; Realbooru's API is offline)
   * ======================================================================== */
  function getSearchHistory() {
    try {
      const a = jparse(GM_getValue(SEARCH_HISTORY_KEY, '[]'));
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function pushSearchHistory(q) {
    const t = queryTokens(q).join(' ');
    if (!t) return;
    const next = [t, ...getSearchHistory().filter((x) => x !== t)].slice(0, settings.devHistoryMax);
    GM_setValue(SEARCH_HISTORY_KEY, jstr(next));
  }
  function clearSearchHistory() {
    GM_setValue(SEARCH_HISTORY_KEY, '[]');
  }

  /* ==========================================================================
   * messages (optional; toggled by "Insult toasts")
   * ======================================================================== */
  const starMessages = [
    "Fucking loser.", "Pathetic stroker.", "More brainrot...", "Hopeless addict.",
    "Feed your addiction.", "Keep gooning, beta.", "Good boy, porn slave!",
    "No wonder you're single...", "This made you a faggot...", "You'll never fuck her!",
    "This pussy isn't for you!", "Hot girls are for real men...", "She'd never want a fag!",
    "You'll die a gooner!", "Never fucking pussy this hot...", "This is all you'll ever get.",
    "Cucks don't get to fuck.", "Total fucking failure.", "Keep edging, virgin.",
    "Beta bitch forever.", "Addicted porn puppet.", "She left for real dick.",
    "Your hand is your girlfriend.", "Goon harder, loser.", "No pussy for cucks.",
    "Pathetic cum eater.", "Brain fried gooner.", "She's laughing at you.",
    "Doomed to jerk forever.", "Real men get laid.", "You're just pixel pussy.",
    "Hopeless little fag.", "Stroke your shame away.", "Ex wouldn't touch that.",
    "Die stroking, simp.", "Good little denial boy.", "This is your sex life.",
    "Ruined by hentai.", "Never gonna breed.", "Beta orbiter vibes.",
    "Keep feeding the urge.", "Worthless goon slave.", "She upgraded, you didn't.",
    "Porn is your only friend.", "Cum rag for pixels.", "Eternal virgin loser.",
    "Touch grass? Nah, touch dick.", "Your ex is getting railed.",
    "Accept your place, cuck.", "More tabs, more shame.", "You're not a man anymore."
  ];
  /* ---------- heartbeat: a lub-dub like PMVHaven's favorite cue (sine thumps, no recordings) ---------- */
  const BEAT_MS = 1400;            // one lub-dub cycle, as in the favorite cue
  let AUDIO = null;
  let beatTimer = null;
  let beatStop = null;

  function audioCtx() {
    try {
      if (!AUDIO) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        AUDIO = new C();
      }
      if (AUDIO.state === 'suspended') AUDIO.resume();
      return AUDIO;
    } catch (e) { return null; }
  }

  // One thump: a sine that drops from 120 Hz to 45 Hz, then fades in about 0.16 s.
  function heartThump(ctx, t, level) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.5 * level, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  // Lub (strong) then dub (softer), 0.39 s apart.
  function playHeartbeat() {
    if (!settings.heartbeatSound) return;
    const ctx = audioCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.02;
    heartThump(ctx, t0, 1);
    heartThump(ctx, t0 + 0.392, 0.7);
  }

  function stopHeartbeat() {
    clearInterval(beatTimer);
    clearTimeout(beatStop);
    beatTimer = null;
    beatStop = null;
  }

  // Beats repeat for as long as the toast is up, then stop.
  function startHeartbeat() {
    stopHeartbeat();
    playHeartbeat();
    beatTimer = setInterval(playHeartbeat, BEAT_MS);
    beatStop = setTimeout(stopHeartbeat, settings.devToastMs);
  }

  /* ---------- Dark Souls insults: a sword leaving its scabbard in a stone hall (synthesized) ---------- */
  let soulsOut = null;
  let hallImpulse = null;

  function stopSoulsSound() {
    if (!soulsOut) return;
    soulsOut.gain.cancelScheduledValues(0);
    soulsOut.gain.setValueAtTime(0, soulsOut.context.currentTime);
    soulsOut.disconnect();
    soulsOut = null;
  }

  // Hall echo: 2.6 s of fading noise.
  function hallReverb(ctx) {
    if (!hallImpulse) {
      const n = Math.floor(ctx.sampleRate * 2.6);
      hallImpulse = ctx.createBuffer(2, n, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = hallImpulse.getChannelData(c);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
      }
    }
    const conv = ctx.createConvolver();
    conv.buffer = hallImpulse;
    return conv;
  }

  function playSoulsSound() {
    stopSoulsSound();
    if (!settings.heartbeatSound) return;
    const ctx = audioCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.02;
    const free = t0 + 0.42; // the tip leaves the scabbard
    const out = soulsOut = ctx.createGain();
    out.gain.value = 0.5;
    out.connect(ctx.destination);
    const mix = ctx.createGain();
    const wet = ctx.createGain();
    const hall = hallReverb(ctx);
    wet.gain.value = 0.35;
    mix.connect(out);
    mix.connect(hall);
    hall.connect(wet);
    wet.connect(out);

    // Scrape: hiss that climbs in pitch and level as the blade speeds up, then stops short.
    const n = Math.floor(ctx.sampleRate * 0.6);
    const hiss = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const scrape = ctx.createGain();
    scrape.gain.setValueAtTime(0.0001, t0);
    scrape.gain.exponentialRampToValueAtTime(0.25, t0 + 0.06);
    scrape.gain.exponentialRampToValueAtTime(1.1, free);
    scrape.gain.exponentialRampToValueAtTime(0.0001, free + 0.14);
    // Steel grating on the scabbard's mouth: a fast flutter that speeds up.
    const grate = ctx.createGain();
    const flutter = ctx.createOscillator();
    const depth = ctx.createGain();
    grate.gain.value = 0.7;
    depth.gain.value = 0.3;
    flutter.type = 'triangle';
    flutter.frequency.setValueAtTime(45, t0);
    flutter.frequency.exponentialRampToValueAtTime(130, free);
    flutter.connect(depth);
    depth.connect(grate.gain);
    grate.connect(scrape);
    scrape.connect(mix);
    [[2200, 5200, 3, 1], [4300, 9000, 5, 0.8]].forEach(([from, to, q, g]) => {
      const src = ctx.createBufferSource();
      const band = ctx.createBiquadFilter();
      const a = ctx.createGain();
      src.buffer = hiss;
      band.type = 'bandpass';
      band.Q.value = q;
      band.frequency.setValueAtTime(from, t0);
      band.frequency.exponentialRampToValueAtTime(to, free);
      a.gain.value = g;
      src.connect(band);
      band.connect(a);
      a.connect(grate);
      src.start(t0);
    });
    flutter.start(t0);
    flutter.stop(t0 + 0.6);

    // Ring: the freed blade. Uneven partials sound like steel, and each close pair shimmers.
    [[1870, 0.1, 3.6], [3140, 0.12, 4.4], [4720, 0.09, 3.4], [6610, 0.06, 2.4], [8950, 0.035, 1.4]].forEach(([f, g, len]) => [0, 5].forEach((off) => {
      const o = ctx.createOscillator();
      const a = ctx.createGain();
      o.frequency.value = f + off;
      a.gain.setValueAtTime(0.0001, t0 + 0.2);
      a.gain.exponentialRampToValueAtTime(g, free);
      a.gain.exponentialRampToValueAtTime(0.0001, free + len);
      o.connect(a);
      a.connect(mix);
      o.start(t0 + 0.2);
      o.stop(free + len);
    }));
  }

  // Every insult goes through here so the sound always comes with it.
  function showInsult() {
    if (settings.soulsInsults) {
      showSoulsBanner(randomMessage());
      playSoulsSound();
    } else {
      showToast(randomMessage(), 'pink');
      startHeartbeat();
    }
  }

  // Full-width banner in the style of Dark Souls' "BONFIRE LIT". Clicks pass through it.
  function showSoulsBanner(message) {
    document.querySelectorAll('.rb-souls').forEach((b) => b.remove());
    const text = message.replace(/([^.])\.$/, '$1'); // the game's banners have no full stop
    const banner = el('div', 'rb-souls rb-root');
    const line = el('span', 'rb-souls-text', text);
    line.dataset.t = text; // drawn again as the glow
    banner.style.setProperty('--n', String(text.length));
    banner.style.setProperty('--rb-souls-ms', settings.devToastMs + 'ms');
    banner.setAttribute('role', 'status');
    banner.appendChild(line);
    banner.setAttribute('popover', 'manual');
    document.body.appendChild(banner);
    // Top layer, like the toasts, so it also shows over the viewer.
    if (typeof banner.showPopover === 'function') {
      try { banner.showPopover(); } catch (e) { /* older browser: z-index fallback */ }
    }
    void banner.offsetWidth; // start the fade from the hidden state
    banner.classList.add('show');
    setTimeout(() => {
      banner.classList.remove('show');
      setTimeout(() => banner.remove(), 900);
    }, settings.devToastMs);
  }

  function randomMessage() {
    return starMessages[Math.floor(Math.random() * starMessages.length)];
  }

