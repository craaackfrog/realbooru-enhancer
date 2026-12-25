  // Starred tags: canonical names (underscores, lowercase), kept in the order they were starred.
  const STAR_KEY = 'rb_star_tags';
  let starSetCache = null;
  function canonTag(name) { return String(name || '').trim().replace(/\s+/g, '_').toLowerCase(); }
  // Stars, constellations and pins: read tolerantly, mirrored into localStorage on every write.
  // If the Tampermonkey copy is missing or unparseable, the _prev copy or the mirror is used and written back.
  const PREF_KEYS_LIVE = ['rb_star_tags', 'rb_star_names', 'rb_star_pos', 'rb_star_cuts', 'rb_star_links', 'rb_search_pins'];
  const PREF_MIRROR = 'rbe:';
  const prefOk = (v) => { if (typeof v !== 'string') return false; try { jparse(v); return true; } catch (e) { return false; } };
  function mirrorGet(k) { try { return localStorage.getItem(PREF_MIRROR + k); } catch (e) { return null; } }
  function setPref(k, v, quiet) {
    GM_setValue(k, v);
    if (!quiet) cloudTouch();
    try { localStorage.setItem(PREF_MIRROR + k, v); } catch (e) { /* mirror is optional */ }
  }
  function getPref(k, def) {
    let v = GM_getValue(k);
    if (v !== undefined && typeof v !== 'string') { try { v = jstr(v); } catch (e) { v = undefined; } } // older builds could store raw arrays or objects
    if (prefOk(v)) return v;
    for (const c of [GM_getValue(k + '_prev'), mirrorGet(k)]) {
      if (!prefOk(c)) continue;
      GM_setValue(k, c);
      if (c !== '[]' && c !== '{}') setTimeout(() => { try { showToast('Restored your stars from a backup copy.', 'neutral'); } catch (e) { /* page not ready */ } }, 1500);
      return c;
    }
    return def;
  }
  function dropPref(k) {
    cloudWipe([k]);
    GM_deleteValue(k);
    GM_deleteValue(k + '_prev');
    try { localStorage.removeItem(PREF_MIRROR + k); } catch (e) { /* mirror is optional */ }
  }
  function syncPrefMirror() {
    PREF_KEYS_LIVE.forEach((k) => { const v = getPref(k, null); if (v != null) { try { localStorage.setItem(PREF_MIRROR + k, v); } catch (e) { /* mirror is optional */ } } });
  }

  function starTags() {
    try {
      const v = jparse(getPref(STAR_KEY, '[]'));
      return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
    } catch (e) { return []; }
  }
  function isStarTag(name) { return starTags().includes(canonTag(name)); }
  function toggleStarTag(name) {
    const k = canonTag(name);
    const raw = getPref(STAR_KEY, '[]');
    let list;
    try { list = jparse(raw); } catch (e) { list = null; }
    if (!Array.isArray(list)) { showToast('Star list unreadable, nothing was changed.', 'error'); return isStarTag(k); }
    list = list.filter((x) => typeof x === 'string');
    const next = list.includes(k) ? list.filter((x) => x !== k) : [...list, k];
    GM_setValue(STAR_KEY + '_prev', raw); // one step back, in case a save ever goes wrong
    setPref(STAR_KEY, jstr(next));
    starSetCache = null;
    document.dispatchEvent(new CustomEvent('rb-stars'));
    sfx(next.includes(k) ? 'starOn' : 'starOff');
    return next.includes(k);
  }

  function starSet() { return starSetCache || (starSetCache = new Set(starTags())); }
  // Tile tags are comma separated, so a multi-word tag matches exactly.
  function markStarTile(c, img) {
    const set = starSet();
    c.classList.toggle('rb-star-hit', set.size > 0 && tagList(img.dataset.rbTags).some((t) => set.has(t)));
  }
  function refreshStarTiles() {
    document.querySelectorAll('.rb-thumb').forEach((c) => {
      const img = c.querySelector('img');
      if (img) markStarTile(c, img);
    });
  }

  // Constellation names: stored per member tag, so a cluster keeps its name as stars join it.
  const NAMES_KEY = 'rb_star_names';
  function starNames() {
    try {
      const v = jparse(getPref(NAMES_KEY, '{}'));
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch (e) { return {}; }
  }
  function nameConstellation(members, label) {
    const all = starNames();
    const text = String(label).trim().slice(0, 40);
    members.forEach((n) => { if (text) all[n] = text; else delete all[n]; });
    setPref(NAMES_KEY, jstr(all));
    sfx('rename');
  }

  // Positions you dragged stars to, and links you cut (so co-occurrence does not bring them back).
  const POS_KEY = 'rb_star_pos';
  const CUT_KEY = 'rb_star_cuts';
  function starPos() {
    try {
      const v = jparse(getPref(POS_KEY, '{}'));
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch (e) { return {}; }
  }
  function saveStarPos(n, nx, ny) {
    const all = starPos();
    all[n] = [+nx.toFixed(4), +ny.toFixed(4)];
    setPref(POS_KEY, jstr(all));
  }
  function starCuts() {
    try {
      const v = jparse(getPref(CUT_KEY, '[]'));
      return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
    } catch (e) { return []; }
  }
  // Cut every link of one star, so it leaves its constellation. Returns how many links were cut.
  function detachStar(n) {
    const links = starLinks();
    const mine = links.filter((k) => k.split('|').includes(n));
    if (!mine.length) return 0;
    sfx('cut');
    setPref(LINK_KEY, jstr(links.filter((k) => !mine.includes(k))));
    setPref(CUT_KEY, jstr([...new Set([...starCuts(), ...mine])]));
    return mine.length;
  }
  // Link two stars, or cut the link if they already have one. Returns true when they end up linked.
  function toggleStarLink(a, b) {
    const key = [a, b].sort().join('|');
    const links = starLinks();
    const cuts = starCuts();
    if (links.includes(key)) {
      sfx('cut');
      setPref(LINK_KEY, jstr(links.filter((k) => k !== key)));
      if (!cuts.includes(key)) setPref(CUT_KEY, jstr([...cuts, key]));
      return false;
    }
    sfx('link');
    setPref(LINK_KEY, jstr([...links, key]));
    setPref(CUT_KEY, jstr(cuts.filter((k) => k !== key)));
    return true;
  }

  // Links are made by hand only: drop one star on another.
  const LINK_KEY = 'rb_star_links';
  function starLinks() {
    try {
      const v = jparse(getPref(LINK_KEY, '[]'));
      return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
    } catch (e) { return []; }
  }
