
  /* ==========================================================================
   * personal feed (1.59.0): replaces the bare home page (realbooru.com/).
   * A batch comes from a few tag searches picked from your constellations, stars and favorites, minus what you have
   * already seen. The listing only carries part of each post's tags, so the rest is read from the post pages in the
   * background. That only reorders posts you have not reached yet: nothing moves under the pointer.
   * ======================================================================== */
  const FEED_KEY = 'rb_feed';           // { at, round, full, deep: { query: pid }, src: [...], items: [...] }
  const FEED_SEEN = 'rb_feed_seen';     // post ids, oldest first
  const FEED_LESS = 'rb_feed_less';     // tags to keep out
  const FEED_OFF = 'rb_feed_off';       // source ids switched off
  const FEED_MAX_AGE = 6 * 60 * 60 * 1000;
  const FEED_SIZE = 60, FEED_STEP = 20;
  const FEED_ICO = { con: 'constellation', star: 'star', fav: 'heart', new: 'compass' };
  const FEED = { on: false, busy: false, failed: false, reading: false, batch: null, shown: FEED_STEP, menu: null, cells: new Map(), ui: null, got: new Set(), plan: [], popular: null };
  const feedNice = (t) => String(t).replace(/_/g, ' ');

  function isHomePage() {
    return /^\/(index\.php)?$/.test(location.pathname) && !new URLSearchParams(location.search).get('page');
  }

  function feedList(k) {
    try { const v = jparse(GM_getValue(k, '[]')); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch (e) { return []; }
  }
  function setFeedList(k, v) { GM_setValue(k, jstr(v)); cloudTouch(); }

  /* ---------- seen posts ---------- */
  let feedSeenNew = new Set();
  let feedSeenT = 0;
  let feedSeenAll = null;
  function feedSeen() { return feedSeenAll || (feedSeenAll = new Set(feedList(FEED_SEEN))); }
  function saveFeedSeen() {
    clearTimeout(feedSeenT);
    if (!feedSeenNew.size) return;
    const old = feedList(FEED_SEEN).filter((x) => !feedSeenNew.has(x)); // read again: another tab may have added some
    GM_setValue(FEED_SEEN, jstr([...old, ...feedSeenNew].slice(-6000)));
    feedSeenNew = new Set();
  }
  function markFeedSeen(id) {
    id = String(id || '');
    if (!settings.homeFeed || !id || feedSeen().has(id)) return;
    feedSeen().add(id);
    feedSeenNew.add(id);
    clearTimeout(feedSeenT);
    feedSeenT = setTimeout(saveFeedSeen, 800);
    paintFeedCount();
  }

  /* ---------- taste: how many favorites carry each tag ---------- */
  let feedCountsFor = null;
  let feedCountsMap = new Map();
  function feedCounts() {
    if (feedCountsFor === FAVS.items) return feedCountsMap;
    feedCountsFor = FAVS.items;
    feedCountsMap = new Map();
    FAVS.items.forEach((r) => new Set(favTagList(r)).forEach((t) => { if (!TASTE_SKIP.has(t)) feedCountsMap.set(t, (feedCountsMap.get(t) || 0) + 1); }));
    return feedCountsMap;
  }
  const feedTags = (it) => (it.f && it.f.length ? it.f : tagList(it.t)).filter((t) => !TASTE_SKIP.has(t));

  // Every source there is right now, best first within each kind.
  function feedSources() {
    const counts = feedCounts(), N = FAVS.items.length || 1, less = new Set(feedList(FEED_LESS));
    const by = (a, b) => (counts.get(b) || 0) - (counts.get(a) || 0);
    const names = starNames(), links = starLinks().map((k) => k.split('|'));
    const out = { con: [], star: [], fav: [], new: [] };
    const linked = new Set();
    constellations().forEach((g) => {
      g.forEach((t) => linked.add(t));
      const m = g.filter((t) => !less.has(t)).sort(by);
      if (!m.length) return;
      const named = g.find((t) => names[t]);
      out.con.push({
        id: 'con:' + g.slice().sort()[0], kind: 'con', tags: g,
        name: named ? names[named] : g.slice().sort(by).slice(0, 2).map(feedNice).join(' & '),
        qs: links.filter(([a, b]) => m.includes(a) && m.includes(b)).map((p) => p.join(' ')), alt: m[0],
      });
    });
    const one = (kind, t) => ({ id: kind + ':' + t, kind, tags: [t], name: feedNice(t), qs: [t], alt: t });
    const stars = starTags(), starred = new Set(stars);
    out.star = stars.filter((t) => !linked.has(t) && !less.has(t)).sort(by).map((t) => one('star', t));
    const rest = [...counts].filter(([t]) => !starred.has(t) && !less.has(t)).sort((a, b) => b[1] - a[1]);
    // A tag on most of your favorites says nothing about you, so it is no use as a search.
    const top = rest.filter(([, n]) => n >= 3 && n / N <= 0.6).slice(0, 10).map(([t]) => t);
    out.fav = top.map((t) => one('fav', t));
    const searched = new Set(getSearchHistory().flatMap(queryTokens));
    const far = rest.filter(([t, n]) => n >= 2 && n / N <= 0.15 && !top.includes(t) && !searched.has(t)).slice(0, 24).map(([t]) => t);
    if (far.length) out.new = [{ id: 'new', kind: 'new', tags: [], name: 'Off your path', qs: far, alt: '' }];
    return out;
  }

  // Up to seven sources and one wild card. The rest take their turn in later batches.
  function planFeed(round) {
    const all = feedSources(), off = new Set(feedList(FEED_OFF));
    const turn = (list) => { const l = list.filter((s) => !off.has(s.id)); const k = l.length ? round % l.length : 0; return [...l.slice(k), ...l.slice(0, k)]; };
    const con = turn(all.con), star = turn(all.star), fav = turn(all.fav);
    const pick = [...con.splice(0, 3), ...star.splice(0, 2), ...fav.splice(0, 2)];
    pick.push(...[...con, ...star, ...fav].slice(0, 7 - pick.length));
    const order = ['con', 'star', 'fav'];
    pick.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
    const plan = [...pick, ...turn(all.new)].map((s) => ({ id: s.id, kind: s.kind, name: s.name, tags: s.tags, alt: s.alt, q: s.qs.length ? s.qs[round % s.qs.length] : s.alt }));
    // Switched-off sources stay on the list, so they can be switched on again.
    const idle = [...all.con, ...all.star, ...all.fav, ...all.new].filter((s) => off.has(s.id)).map((s) => ({ id: s.id, kind: s.kind, name: s.name, tags: s.tags, idle: true }));
    return [...plan, ...idle];
  }

  function parseFeedPage(html) {
    return parseThumbsFromHtml(html).map(readThumb).filter((r) => r.id && r.thumb)
      .map((r) => ({ id: String(r.id), u: new URL(r.thumb, location.origin).href, t: r.tags, v: r.video ? 1 : 0 }));
  }

  // Best match first inside each source, then one from each in turn. The wild card gets every seventh place.
  function orderFeed(items, src) {
    const counts = feedCounts(), N = FAVS.items.length || 1, stars = starSet();
    const lists = new Map(items.map((it) => [it, feedTags(it)]));
    const df = new Map();
    lists.forEach((l) => l.forEach((t) => df.set(t, (df.get(t) || 0) + 1)));
    const score = new Map(items.map((it) => {
      const l = lists.get(it);
      const s = l.reduce((a, t) => a + ((counts.get(t) || 0) / N + (stars.has(t) ? 0.35 : 0)) * Math.log(1 + items.length / df.get(t)), 0);
      return [it, s / Math.sqrt(l.length + 4)];
    }));
    const queue = (id) => items.filter((it) => it.s === id).sort((a, b) => score.get(b) - score.get(a));
    const main = src.filter((s) => s.kind !== 'new').map((s) => queue(s.id));
    const wild = src.filter((s) => s.kind === 'new').flatMap((s) => queue(s.id));
    const out = [];
    let i = 0;
    while (out.length < items.length) {
      if (wild.length && (out.length % 7 === 6 || !main.some((q) => q.length))) { out.push(wild.shift()); continue; }
      if (!main.some((q) => q.length)) break;
      while (!main[i % main.length].length) i++;
      out.push(main[i++ % main.length].shift());
    }
    return out;
  }

  async function feedPool(jobs, n, fn) {
    let next = 0;
    await Promise.all(mapN(Math.max(1, Math.min(n, jobs.length)), async () => { while (next < jobs.length) await fn(jobs[next++]); }));
  }

  function loadFeed() {
    try { const b = jparse(GM_getValue(FEED_KEY, 'null')); return b && Array.isArray(b.items) && Array.isArray(b.src) ? b : null; } catch (e) { return null; }
  }
  function saveFeed() { GM_setValue(FEED_KEY, jstr(FEED.batch)); }

  async function buildFeed() {
    if (FEED.busy) return;
    const old = FEED.batch;
    const round = old ? (old.round || 0) + 1 : 0;
    const deep = Object.assign({}, old && old.deep);
    const src = planFeed(round), live = src.filter((s) => !s.idle);
    const less = feedList(FEED_LESS), found = new Map();
    Object.assign(FEED, { busy: true, failed: false, menu: null, plan: src, got: new Set() });
    renderFeed();
    let fails = 0;
    const no = less.slice(0, 3).map((t) => ' -' + t).join('');
    await feedPool(live, 3, async (s) => {
      const mine = new Map();
      const take = (rows) => rows.forEach((r) => {
        if (feedSeen().has(r.id) || isFav(r.id) || feedTags(r).some((t) => less.includes(t))) return;
        mine.set(r.id, r);
      });
      try {
        let q = s.q + no;
        let rows = parseFeedPage(await fetchListPage(q, 0));
        if (rows.length < 8 && s.alt && s.alt !== q) { take(rows); q = s.alt; rows = parseFeedPage(await fetchListPage(q, 0)); }
        take(rows);
        // Nothing much new on the first page: go one page further back than last time.
        if (mine.size < 8 && rows.length >= 40) {
          const pid = deep[q] || 50;
          const more = parseFeedPage(await fetchListPage(q, pid));
          take(more);
          if (more.length) deep[q] = pid + 50; else delete deep[q];
        }
      } catch (e) { fails++; }
      mine.forEach((r, id) => { if (!found.has(id)) found.set(id, Object.assign(r, { s: s.id })); });
      FEED.got.add(s.id);
      paintFeedSide();
    });
    FEED.busy = false;
    if (live.length && fails === live.length) {
      FEED.failed = true;
      renderFeed();
      showToast('Could not reach Realbooru to build your feed.', 'error');
      return;
    }
    const items = orderFeed([...found.values()], src).slice(0, FEED_SIZE);
    FEED.batch = { at: Date.now(), round, full: false, deep, src: src.filter((s) => s.idle || items.some((it) => it.s === s.id)).map(({ id, kind, name, tags }) => ({ id, kind, name, tags })), items };
    FEED.shown = FEED_STEP;
    FEED.cells = new Map();
    saveFeed();
    renderFeed();
    readFeedTags();
  }

  // Read the whole tag list of each post, then sort what is still below the fold by it.
  async function readFeedTags() {
    const b = FEED.batch;
    if (!b || b.full || FEED.reading) return;
    FEED.reading = true;
    let streak = 0;
    let n = 0;
    await feedPool(b.items.filter((it) => !it.f), settings.devScanThreads, async (it) => {
      if (FEED.batch !== b || streak >= 5) return;
      try {
        const d = await fetchPostDetails(it.id);
        it.f = d.tags.map((t) => canonTag(t.name));
        streak = 0;
        if (++n % 10 === 0 && FEED.batch === b) saveFeed();
      } catch (e) { streak++; }
      await new Promise((ok) => setTimeout(ok, 150));
    });
    FEED.reading = false;
    if (FEED.batch !== b) { readFeedTags(); return; }
    if (streak < 5) {
      const fixed = new Set(feedLive().slice(0, FEED.shown));
      const head = b.items.filter((it) => fixed.has(it));
      b.items = [...head, ...orderFeed(b.items.filter((it) => !fixed.has(it)), b.src)];
      b.full = true;
    }
    saveFeed();
    renderFeed();
  }

  /* ---------- what is on screen ---------- */
  function feedLive() {
    if (!FEED.batch) return [];
    const off = new Set(feedList(FEED_OFF)), less = new Set(feedList(FEED_LESS));
    return FEED.batch.items.filter((it) => !it.h && !off.has(it.s) && !feedTags(it).some((t) => less.has(t)));
  }

  function setFeedLess(tag, on) {
    const list = feedList(FEED_LESS).filter((t) => t !== tag);
    setFeedList(FEED_LESS, on ? [...list, tag] : list);
    FEED.menu = null;
    renderFeed();
  }
  function feedLess(tag) {
    const before = feedLive().length;
    setFeedLess(tag, true);
    const n = before - feedLive().length;
    showToast('Less ' + feedNice(tag) + '. ' + n + (n === 1 ? ' post' : ' posts') + ' out.', 'neutral', { undo: () => setFeedLess(tag, false) });
  }
  function hideFeedPost(it) {
    const set = (h) => { if (h) it.h = 1; else delete it.h; FEED.menu = null; saveFeed(); renderFeed(); };
    markFeedSeen(it.id);
    set(true);
    showToast('Gone.', 'neutral', { undo: () => set(false) });
  }

  // The tags that got a post here: its source first, then the ones you favorite most.
  // Tags on nearly every favorite go last, since they are on nearly every post too.
  function feedWhyTags(it, max) {
    const counts = feedCounts(), src = FEED.batch.src.find((s) => s.id === it.s);
    const N = FAVS.items.length || 1;
    const rank = (t) => { const n = counts.get(t) || 0; return (src && src.tags.includes(t) ? 1e6 : 0) + (isStarTag(t) ? 1e5 : 0) + (n / N > 0.6 ? 0.5 : n); };
    return [...new Set(feedTags(it))].map((t) => [t, rank(t)]).sort((a, b) => b[1] - a[1]).slice(0, max).map(([t]) => t);
  }

  function feedButton(cls, label, text, run) {
    const b = el('button', cls, text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); run(e); });
    return b;
  }

  function feedMenu(it, max) {
    const box = el('div', 'rb-feed-menu');
    const head = el('div', 'rb-feed-menu-h');
    const x = feedButton('rb-feed-ib', 'Cancel', null, () => { FEED.menu = null; renderFeed(); });
    x.appendChild(iconNode('x', 12));
    head.append(el('span', 'rb-taste-h', 'Less of'), x);
    const tags = el('div', 'rb-feed-menu-tags');
    feedWhyTags(it, max).forEach((t) => tags.appendChild(feedButton('rb-feed-chip', null, feedNice(t), () => feedLess(t))));
    box.append(head, tags, feedButton('rb-feed-chip rb-feed-one', null, 'Just this post', () => hideFeedPost(it)));
    // The tile below listens for holds and shakes.
    ['mousedown', 'mousemove', 'pointerdown'].forEach((ev) => box.addEventListener(ev, (e) => e.stopPropagation()));
    return box;
  }

  function feedCell(it) {
    const c = el('div', 'col thumb rb-feed-in');
    c.id = 's' + it.id;
    const a = el('a');
    a.href = postPageUrl(it.id);
    const img = el('img');
    img.alt = 'Post ' + it.id;
    img.src = it.u;
    img.title = it.t;
    if (it.v) img.style.border = '3px solid #0000ff'; // the site's own mark for a video
    a.appendChild(img);
    c.appendChild(a);
    enhanceThumb(c);
    const src = FEED.batch.src.find((s) => s.id === it.s);
    const ask = () => { FEED.menu = it.id; renderFeed(); };
    const why = MOBILE ? feedButton('rb-why', 'Less of this', null, ask) : el('span', 'rb-why');
    why.append(iconNode(FEED_ICO[src.kind], 13), el('span', null, src.name));
    c.appendChild(why);
    if (!MOBILE) {
      const less = feedButton('rb-feed-ib rb-feed-less', 'Less of this', null, ask);
      less.appendChild(iconNode('minus', 13));
      less.addEventListener('mousedown', (e) => e.stopPropagation());
      c.appendChild(less);
    }
    if (FEED.eye) FEED.eye.observe(c);
    return c;
  }

  function paintFeedCount() {
    if (!FEED.on || !FEED.ui) return;
    const n = FEED.busy ? 0 : feedLive().filter((it) => !feedSeen().has(it.id)).length;
    FEED.ui.count.textContent = n ? n + ' new' : '';
  }

  function paintFeedSide() {
    const u = FEED.ui;
    const off = new Set(feedList(FEED_OFF)), less = feedList(FEED_LESS), lessSet = new Set(less);
    const src = FEED.busy ? FEED.plan : FEED.batch ? FEED.batch.src : [];
    const box = el('div', 'rb-feed-box');
    box.appendChild(el('div', 'rb-taste-h', 'Made from'));
    src.forEach((s) => {
      const on = !off.has(s.id);
      const b = feedButton('rb-feed-src' + (on ? '' : ' off') + (FEED.busy && on && !FEED.got.has(s.id) ? ' wait' : ''), null, null, () => {
        if (FEED.busy) return;
        const list = feedList(FEED_OFF).filter((x) => x !== s.id);
        setFeedList(FEED_OFF, on ? [...list, s.id] : list);
        FEED.menu = null;
        renderFeed();
      });
      b.setAttribute('aria-pressed', String(on));
      const n = FEED.batch && !FEED.busy ? FEED.batch.items.filter((it) => it.s === s.id && !it.h && !feedTags(it).some((t) => lessSet.has(t))).length : 0;
      b.append(iconNode(FEED_ICO[s.kind], 14), el('span', 'rb-feed-src-n', s.name), el('span', 'rb-tcount', FEED.busy ? '' : String(n)));
      box.appendChild(b);
    });
    const kids = src.length ? [box] : [];
    if (less.length) {
      const lb = el('div', 'rb-feed-box');
      lb.appendChild(el('div', 'rb-taste-h', 'Less of'));
      const row = el('div', 'rb-feed-chips');
      less.forEach((t) => {
        const b = feedButton('rb-feed-chip', 'Allow ' + feedNice(t) + ' again', feedNice(t), () => setFeedLess(t, false));
        b.appendChild(iconNode('x', 11));
        row.appendChild(b);
      });
      lb.appendChild(row);
      kids.push(lb);
    }
    u.side.replaceChildren(...kids);
    u.side.style.display = kids.length ? '' : 'none';
  }

  function feedNote(title, ...buttons) {
    const n = el('div', 'rb-feed-note');
    const row = el('div', 'rb-feed-note-b');
    row.append(...buttons);
    n.append(el('div', 'rb-feed-note-t', title), row);
    return n;
  }
  function feedLatest() {
    const a = el('a', 'rb-feed-pill', 'Latest');
    a.href = listUrl('', 0);
    return a;
  }

  // No stars and no favorites to read: offer the most used tags of the newest posts.
  function renderFeedStart() {
    const u = FEED.ui, stars = new Set(starTags()), left = Math.max(0, 3 - stars.size);
    const wrap = el('div', 'rb-feed-start');
    wrap.appendChild(el('h1', 'rb-feed-h', "Star three tags. We'll take it from there."));
    const chips = el('div', 'rb-feed-chips');
    [...new Set([...stars, ...(FEED.popular || [])])].forEach((t) => {
      const b = feedButton('rb-feed-chip big' + (stars.has(t) ? ' on' : ''), null, null, () => toggleStarTag(t));
      b.setAttribute('aria-pressed', String(stars.has(t)));
      b.append(iconNode('star', 14), el('span', null, feedNice(t)));
      chips.appendChild(b);
    });
    const foot = el('div', 'rb-feed-note-b');
    foot.appendChild(left ? el('span', 'rb-feed-left', left + ' to go') : feedButton('rb-feed-pill main', null, 'Build my feed', () => { FEED.start = false; buildFeed(); }));
    if (getFavUserId()) foot.appendChild(feedButton('rb-feed-pill', null, 'Use my favorites', () => syncSiteFavorites().then(() => { if (feedReady()) { FEED.start = false; buildFeed(); } })));
    wrap.append(chips, foot);
    u.main.replaceChildren(wrap);
    u.side.style.display = 'none';
    if (FEED.popular) return;
    FEED.popular = [];
    fetchListPage('', 0).then((html) => {
      const n = new Map();
      parseFeedPage(html).forEach((r) => tagList(r.t).forEach((t) => { if (!TASTE_SKIP.has(t)) n.set(t, (n.get(t) || 0) + 1); }));
      FEED.popular = [...n].sort((a, b) => b[1] - a[1]).slice(0, 18).map(([t]) => t);
      if (FEED.start) renderFeed();
    }).catch(() => { FEED.popular = null; showToast('Could not load tags. Reload to try again.', 'error'); });
  }
  const feedReady = () => starTags().length >= 3 || FAVS.items.length >= 10;

  function renderFeed() {
    const u = FEED.ui;
    if (!FEED.on || !u) return;
    if (FEED.start) { renderFeedStart(); return; }
    if (u.top.parentNode !== u.main) u.main.replaceChildren(u.top, u.grid, u.foot);
    u.again.disabled = FEED.busy;
    paintFeedCount();
    paintFeedSide();
    document.querySelectorAll('.rb-feed-sheet').forEach((n) => n.remove());
    if (FEED.busy) {
      u.grid.replaceChildren(...mapN(FEED_STEP, () => el('div', 'rb-feed-skel')));
      u.foot.replaceChildren();
      return;
    }
    if (FEED.failed && !FEED.batch) {
      u.grid.replaceChildren();
      u.foot.replaceChildren(feedNote('Realbooru did not answer.', feedButton('rb-feed-pill main', null, 'Try again', buildFeed), feedLatest()));
      return;
    }
    const live = feedLive(), show = live.slice(0, FEED.shown);
    const cells = show.map((it) => {
      if (!FEED.cells.has(it.id)) FEED.cells.set(it.id, feedCell(it));
      const c = FEED.cells.get(it.id);
      c.querySelectorAll('.rb-feed-menu').forEach((m) => m.remove());
      if (FEED.menu === it.id && !MOBILE) c.appendChild(feedMenu(it, 4));
      return c;
    });
    // Leave the grid alone when nothing changed, so a playing hover video is not cut off.
    const now = [...u.grid.children];
    if (now.length !== cells.length || cells.some((c, i) => c !== now[i])) u.grid.replaceChildren(...cells);
    refreshBadges();
    if (FEED.menu && MOBILE) {
      const it = show.find((x) => x.id === FEED.menu);
      if (it) {
        const back = el('div', 'rb-feed-sheet rb-root');
        back.appendChild(feedMenu(it, 8));
        back.addEventListener('click', (e) => { if (e.target === back) { FEED.menu = null; renderFeed(); } });
        document.body.appendChild(back);
      }
    }
    const fresh = () => feedButton('rb-feed-pill main', null, 'New batch', () => { buildFeed(); window.scrollTo({ top: 0 }); });
    if (live.length > show.length) u.foot.replaceChildren();
    else if (live.length) u.foot.replaceChildren(feedNote("That's all of it. Go outside.", fresh(), feedLatest()));
    else if (FEED.batch.items.length) u.foot.replaceChildren(feedNote('You ruled out everything. Impressive.', fresh(), feedLatest()));
    else u.foot.replaceChildren(feedNote("You've seen it all. Literally.", feedButton('rb-feed-pill main', null, 'Check again', buildFeed), feedLatest()));
  }

  // Shows the next posts of the batch. Returns false when there are none left.
  function growFeed() {
    if (!FEED.on || FEED.busy || FEED.start || feedLive().length <= FEED.shown) return false;
    FEED.shown += FEED_STEP;
    renderFeed();
    return true;
  }

  // The "Why it's here" part of the post info card.
  function feedWhyCard(id) {
    const it = FEED.on && FEED.batch && FEED.batch.items.find((x) => x.id === String(id));
    const src = it && FEED.batch.src.find((s) => s.id === it.s);
    if (!src) return null;
    const counts = feedCounts(), tags = feedWhyTags(it, 5), top = Math.max(1, ...tags.map((t) => counts.get(t) || 0));
    const sec = el('section', 'rb-card-group rb-feed-why');
    const h = el('div', 'rb-feed-why-h');
    h.append(iconNode(FEED_ICO[src.kind], 16), el('span', null, src.name));
    sec.append(el('h4', 'rb-card-group-title', "Why it's here"), h);
    tags.forEach((t) => {
      const n = counts.get(t) || 0;
      const row = el('div', 'rb-feed-why-r');
      const bar = el('div', 'rb-feed-why-bar');
      const fill = el('i');
      fill.style.width = Math.round((n / top) * 100) + '%';
      bar.appendChild(fill);
      const num = el('span', 'rb-feed-why-n');
      num.append(iconNode('heart', 11), String(n));
      const cut = feedButton('rb-feed-ib', 'Less ' + feedNice(t), null, () => { const on = !feedList(FEED_LESS).includes(t); setFeedLess(t, on); paint(); });
      const paint = () => {
        const on = feedList(FEED_LESS).includes(t);
        row.classList.toggle('cut', on);
        cut.setAttribute('aria-pressed', String(on));
        cut.replaceChildren(iconNode(on ? 'plus' : 'minus', 13));
      };
      paint();
      row.append(el('span', 'rb-feed-why-t', feedNice(t)), bar, num, cut);
      sec.appendChild(row);
    });
    return sec;
  }

  function buildFeedPage() {
    const q = new URLSearchParams(location.search);
    if (q.get('page') === 'post' && q.get('s') === 'view') markFeedSeen(q.get('id'));
    window.addEventListener('pagehide', saveFeedSeen);
    if (!settings.siteTheme || !settings.homeFeed || !isHomePage() || FEED.on) return;
    FEED.on = true;
    // The site's own home page stays in the document, hidden.
    [...document.body.childNodes].forEach((n) => {
      if (n.nodeType === 3 && n.textContent.trim()) { const s = el('span', 'rb-feed-old'); n.replaceWith(s); s.appendChild(n); }
      else if (n.nodeType === 1 && !/(^|\s)rb-/.test(n.getAttribute('class') || '') && !/^(SCRIPT|STYLE|LINK)$/.test(n.tagName)) n.classList.add('rb-feed-old');
    });
    const page = el('main', 'rb-feed rb-root');
    const form = el('form');
    form.setAttribute('action', 'index.php?page=search');
    const box = el('input', 'searchBox');
    box.name = 'tags';
    box.autocomplete = 'off';
    box.setAttribute('aria-label', 'Search tags');
    const go = el('button', 'searchButton', 'Search');
    go.type = 'submit';
    form.append(box, go);
    form.addEventListener('submit', (e) => { e.preventDefault(); location.href = box.value.trim() ? tagSearchUrl(box.value) : listUrl('', 0); });

    const u = FEED.ui = { side: el('aside', 'flex_side_items rb-feed-side'), main: el('div', 'flex_content_main'), top: el('div', 'rb-feed-top'), grid: el('div', 'items rb-feed-grid'), foot: el('div', 'rb-feed-foot'), count: el('span', 'rb-feed-count') };
    u.again = feedButton('rb-feed-ib', 'New batch', null, buildFeed);
    u.again.appendChild(iconNode('refresh', 13));
    const seg = el('div', 'rb-feed-seg');
    const latest = feedLatest();
    latest.className = '';
    const here = el('span', 'on', 'For you');
    here.setAttribute('aria-current', 'page');
    seg.append(here, latest);
    u.top.append(el('h1', 'rb-feed-h', 'For you'), u.count, u.again, el('span', 'rb-hspacer'), seg);
    const cols = el('div', 'flex_container');
    cols.append(u.side, u.main);
    const tos = el('a', 'rb-feed-tos', 'Terms of Service');
    tos.href = location.origin + '/tos.php';
    page.append(form, cols, tos);
    document.body.appendChild(page);

    // A post counts as seen once most of it has been on screen for a second.
    const timers = new WeakMap();
    FEED.eye = new IntersectionObserver((list) => list.forEach((e) => {
      clearTimeout(timers.get(e.target));
      if (e.isIntersecting) timers.set(e.target, setTimeout(() => { if (!document.hidden && !PANIC.on) markFeedSeen(e.target.id.slice(1)); }, 1000));
    }), { threshold: 0.6 });
    new IntersectionObserver((list) => { if (list.some((e) => e.isIntersecting)) growFeed(); }, { rootMargin: '600px 0px' }).observe(u.foot);
    document.addEventListener('rb-stars', () => renderFeed());
    document.addEventListener('pointerdown', (e) => {
      if (FEED.menu && !MOBILE && !e.target.closest('.rb-feed-menu')) { FEED.menu = null; renderFeed(); }
    });

    FEED.batch = loadFeed();
    if (FEED.batch && Date.now() - FEED.batch.at < FEED_MAX_AGE) { renderFeed(); readFeedTags(); }
    else if (feedReady()) buildFeed();
    else { FEED.start = true; renderFeed(); }
  }

  const CSS_FEED = `
.rb-feed-old { display: none !important; }
html.rb-site .rb-feed { display: block; box-sizing: border-box; padding: 0 20px 24px; text-align: left; color: var(--rb-text-1); font-family: var(--rb-font); }
html.rb-site .rb-feed form { position: relative; top: 0; }
html.rb-site .rb-feed .flex_container { display: flex; }
html.rb-site .rb-feed .flex_content_main { flex: 1; min-width: 0; }
.rb-feed-side { display: flex; flex-direction: column; gap: 12px; }
html.rb-site .rb-feed .rb-feed-side { padding: 14px 8px 8px; }
.rb-feed-box > .rb-taste-h { margin: 0 0 6px; padding: 0 10px; }
.rb-feed-box + .rb-feed-box { padding: 12px 0 6px; border-top: 1px solid var(--rb-line-glass); }
.rb-feed-box .rb-feed-chips { padding: 4px 8px; }
.rb-feed-src {
  display: flex; align-items: center; gap: 10px; width: 100%; height: 36px; padding: 0 10px; border: 0; border-radius: 8px;
  background: transparent; color: var(--rb-text-1); font: 500 13px/1 var(--rb-font); text-align: left; cursor: pointer; transition: background .15s, color .15s;
}
.rb-feed-src:hover { background: rgba(255,255,255,.05); }
.rb-feed-src svg { flex: none; color: var(--rb-accent); transition: color .15s; }
.rb-feed-src-n { flex: 1; min-width: 0; line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rb-feed-src.off { color: var(--rb-text-4); }
.rb-feed-src.off .rb-feed-src-n { text-decoration: line-through; }
.rb-feed-src.off svg, .rb-feed-src.wait svg { color: var(--rb-text-4); }
.rb-feed-src.wait { color: var(--rb-text-3); }
.rb-feed-top { display: flex; align-items: center; gap: 12px; min-height: 40px; margin: 10px 0 14px; }
.rb-feed-h { margin: 0; font: 700 26px/1.2 var(--rb-font); letter-spacing: -0.02em; color: #fff; }
.rb-feed-count { font: 600 14px/1 var(--rb-font); color: var(--rb-accent); font-variant-numeric: tabular-nums; }
.rb-feed-count:empty { display: none; }
.rb-feed-ib {
  flex: none; width: 28px; height: 28px; padding: 0; box-sizing: border-box; border-radius: 50%; border: 1px solid var(--rb-line-glass-strong);
  background: rgba(16,16,19,.8); color: var(--rb-text-2); display: inline-grid; place-items: center; cursor: pointer; transition: color .15s, border-color .15s, opacity .15s;
}
.rb-feed-ib:hover { border-color: var(--rb-accent); color: #fff; }
.rb-feed-ib:disabled { opacity: .4; cursor: default; }
.rb-feed-seg { display: grid; grid-template-columns: repeat(2, 84px); padding: 3px; border-radius: 999px; background: var(--rb-bg-2); border: 1px solid var(--rb-line-2); }
.rb-feed-seg > * { display: grid; place-items: center; height: 28px; border-radius: 999px; border: 1px solid transparent; font: 600 12px/1 var(--rb-font); color: var(--rb-text-3) !important; text-decoration: none; }
.rb-feed-seg > a:hover { color: #fff !important; }
.rb-feed-seg > .on { color: #fff !important; background: color-mix(in srgb, var(--rb-accent) 22%, transparent); border-color: color-mix(in srgb, var(--rb-accent) 60%, transparent); }
.rb-feed-skel { aspect-ratio: 4 / 5; border-radius: 12px; background: var(--rb-bg-2); }
/* Nearly every post here carries a starred tag, so the glow would say nothing. */
.rb-feed .rb-thumb.rb-star-hit { animation: none; }
.rb-why {
  position: absolute; left: 0; right: 0; bottom: 0; z-index: 2; box-sizing: border-box; display: flex; align-items: center; gap: 6px; padding: 28px 10px 10px;
  border: 0; border-radius: 0 0 12px 12px; background: linear-gradient(transparent, rgba(0,0,0,.72)); color: #fff; font: 600 12px/1.3 var(--rb-font); text-align: left; pointer-events: none;
}
.rb-why svg { flex: none; }
.rb-why span { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rb-feed-less { position: absolute; top: 8px; right: 8px; z-index: 3; opacity: 0; }
.rb-thumb.rb-fav .rb-feed-less { right: 42px; }
.rb-thumb:hover .rb-feed-less, .rb-feed-less:focus-visible { opacity: 1; }
.rb-feed-menu {
  position: absolute; inset: 0; z-index: 4; box-sizing: border-box; display: flex; flex-direction: column; gap: 6px; padding: 10px; border-radius: 12px;
  background: var(--rb-bg-2); border: 1px solid var(--rb-line-glass-strong);
}
.rb-feed-menu-h { display: flex; align-items: center; justify-content: space-between; }
.rb-feed-menu-h .rb-taste-h { margin: 0; }
.rb-feed-menu-tags { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; overflow: hidden; }
.rb-feed-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.rb-feed-chip {
  display: inline-flex; align-items: center; gap: 6px; max-width: 100%; height: 28px; padding: 0 12px; box-sizing: border-box; border-radius: 999px;
  border: 1px solid var(--rb-line-3); background: var(--rb-bg-3); color: var(--rb-text-1); font: 500 12px/1.3 var(--rb-font); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer;
  transition: border-color .15s, color .15s, background .15s;
}
.rb-feed-menu .rb-feed-chip { display: block; flex: none; }
.rb-feed-chip:hover { border-color: var(--rb-accent); color: #fff; }
.rb-feed-chip.big { height: 44px; padding: 0 18px; font-size: 14px; }
.rb-feed-chip.on { color: #fff; border-color: color-mix(in srgb, var(--rb-accent) 60%, transparent); background: color-mix(in srgb, var(--rb-accent) 22%, transparent); }
.rb-feed-chip.on svg { fill: currentColor; }
.rb-feed-one { background: transparent; text-align: center; }
.rb-feed-start { max-width: 720px; margin: 72px auto; display: flex; flex-direction: column; gap: 24px; }
.rb-feed-start .rb-feed-chips { gap: 10px; }
.rb-feed-left { font: 600 14px/1 var(--rb-font); color: var(--rb-text-3); }
.rb-feed-foot { min-height: 40px; }
.rb-feed-note { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 40px 0; }
.rb-feed-note-t { font: 600 16px/1.3 var(--rb-font); color: #fff; }
.rb-feed-note-b { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; min-height: 44px; }
.rb-feed-pill {
  display: inline-flex; align-items: center; height: 36px; padding: 0 18px; box-sizing: border-box; border-radius: 999px; border: 1px solid var(--rb-line-3);
  background: var(--rb-bg-2); color: var(--rb-text-2) !important; font: 600 13px/1 var(--rb-font); text-decoration: none; cursor: pointer; transition: border-color .15s, filter .15s;
}
.rb-feed-pill:hover { border-color: var(--rb-accent); }
.rb-feed-pill.main { border-color: transparent; background: var(--rb-accent); color: var(--rb-on-accent) !important; }
.rb-feed-pill.main:hover { filter: brightness(1.1); }
.rb-feed-tos { display: block; width: max-content; margin: 24px auto 0; font: 400 11px/1 var(--rb-font); color: var(--rb-text-4) !important; text-decoration: none; }
.rb-feed-why-h { display: flex; align-items: center; gap: 8px; margin: 2px 0 6px; font: 700 15px/1.3 var(--rb-font); color: #fff; }
.rb-feed-why-h svg { flex: none; color: var(--rb-accent); }
.rb-feed-why-r { display: flex; align-items: center; gap: 10px; min-height: 36px; font: 500 12.5px/1.3 var(--rb-font); color: #fff; }
.rb-feed-why-t { flex: 0 1 112px; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rb-feed-why-bar { flex: 1; height: 4px; border-radius: 2px; background: rgba(255,255,255,.12); overflow: hidden; }
.rb-feed-why-bar i { display: block; height: 100%; border-radius: 2px; background: var(--rb-accent); }
.rb-feed-why-n { flex: none; min-width: 40px; display: inline-flex; align-items: center; justify-content: flex-end; gap: 4px; font-size: 12px; color: var(--rb-text-3); font-variant-numeric: tabular-nums; }
.rb-feed-why-r.cut .rb-feed-why-t { color: var(--rb-text-4); text-decoration: line-through; }
.rb-feed-why-r.cut .rb-feed-why-bar i { opacity: .25; }
@media (prefers-reduced-motion: no-preference) {
  html:not(.rb-reduce-motion) .rb-feed-in { animation: rb-feed-in calc(400ms * var(--rb-mo, 1)) var(--rb-ease) backwards; }
  html:not(.rb-reduce-motion) .rb-feed-menu { animation: rb-feed-in calc(200ms * var(--rb-mo, 1)) var(--rb-ease) backwards; }
  html:not(.rb-reduce-motion) .rb-feed-sheet .rb-feed-menu { animation: rb-feed-up calc(400ms * var(--rb-mo, 1)) var(--rb-ease) backwards; }
}
@keyframes rb-feed-in { from { opacity: 0; transform: scale(.96); } }
@keyframes rb-feed-up { from { transform: translateY(100%); } }

/* phones: sources and "Less of" sit under the grid, and "Less of this" opens a sheet */
html.rb-mobile.rb-site .rb-feed { padding: 0 6px 24px; }
html.rb-mobile.rb-site .rb-feed .flex_container { flex-direction: column; align-items: stretch; }
html.rb-mobile.rb-site .rb-feed .rb-feed-side {
  display: flex !important; order: 2; position: static; flex: none; width: auto; min-width: 0; max-width: none; max-height: none; margin: 12px 4px 0; transform: none;
}
html.rb-mobile.rb-site .rb-feed .rb-feed-side[style*="none"] { display: none !important; }
html.rb-mobile.rb-site .rb-feed .items { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
html.rb-mobile .rb-feed-src, html.rb-mobile .rb-feed-chip, html.rb-mobile .rb-feed-pill { min-height: 44px; }
html.rb-mobile .rb-feed-top { margin: 4px 4px 10px; gap: 8px; }
html.rb-mobile .rb-feed-top .rb-feed-h { display: none; } /* the switch beside it says the same */
html.rb-mobile .rb-feed-count { white-space: nowrap; }
html.rb-mobile .rb-feed-top .rb-feed-ib, html.rb-mobile .rb-feed-menu .rb-feed-ib, html.rb-mobile .rb-feed-why .rb-feed-ib { width: 44px; height: 44px; }
html.rb-mobile .rb-feed-seg { grid-template-columns: repeat(2, 68px); }
html.rb-mobile .rb-feed-seg > * { height: 36px; }
html.rb-mobile .rb-feed-skel { aspect-ratio: 3 / 4; }
html.rb-mobile .rb-feed-start { margin: 28px 8px; }
html.rb-mobile .rb-why { pointer-events: auto; min-height: 52px; cursor: pointer; }
html.rb-mobile .rb-feed-sheet { position: fixed; inset: 0; z-index: calc(var(--rb-z-top) - 10); display: flex; align-items: flex-end; background: rgba(0,0,0,.55); }
html.rb-mobile .rb-feed-sheet .rb-feed-menu { position: static; width: 100%; gap: 12px; padding: 14px 16px max(20px, env(safe-area-inset-bottom)); border-radius: 20px 20px 0 0; border-width: 1px 0 0; }
html.rb-mobile .rb-feed-sheet .rb-feed-menu-tags { flex-direction: row; flex-wrap: wrap; gap: 8px; }
html.rb-mobile .rb-feed-sheet .rb-feed-chip { padding: 0 16px; font-size: 14px; }
`;
