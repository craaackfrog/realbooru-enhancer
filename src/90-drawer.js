  /* ==========================================================================
   * drawer (1.50.0): tag sets, a media list with posted marks, and upload form autofill.
   * It never submits the form. Storage keys and the IndexedDB name match the standalone Drawer.
   * ======================================================================== */
  const DR_TAGS_KEY = 'rb_drawer_clipboard_tags';
  const DR_META_KEY = 'rb_drawer_meta';
  const DR_SUGGEST_KEY = 'rb_drawer_suggested';
  const DR_MEDIA_KEY = 'rb_drawer_media_meta';
  const DR_DB = 'rb_drawer_files';
  const DR_STORE = 'files';
  const DR = { open: false, tags: '', suggested: [], source: '', title: '', files: [], ui: null, db: null };

  /* ---------- file blobs (IndexedDB) ---------- */
  function drDb() {
    if (DR.db) return DR.db;
    DR.db = new Promise((resolve, reject) => {
      const req = indexedDB.open(DR_DB, 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(DR_STORE)) req.result.createObjectStore(DR_STORE, { keyPath: 'id' }); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { DR.db = null; reject(req.error); };
    });
    return DR.db;
  }
  // Runs one store request and resolves with its result once the transaction has committed.
  async function drIdb(mode, fn) {
    const db = await drDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DR_STORE, mode);
      const req = fn(tx.objectStore(DR_STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  }

  /* ---------- persistence ---------- */
  function drRead(key, fallback) {
    try { const v = jparse(GM_getValue(key, '')); return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  // Read again on every open, so a second tab's changes are not overwritten.
  function drLoad() {
    DR.tags = String(GM_getValue(DR_TAGS_KEY, '') || '');
    const meta = drRead(DR_META_KEY, {});
    DR.source = meta.source || '';
    DR.title = meta.title || '';
    const sug = drRead(DR_SUGGEST_KEY, []);
    DR.suggested = Array.isArray(sug) ? sug : [];
    const media = drRead(DR_MEDIA_KEY, []);
    const have = new Map(DR.files.map((f) => [f.id, f]));
    DR.files = (Array.isArray(media) ? media : []).map((m) => Object.assign(have.get(m.id) || { file: null, url: null }, { id: m.id, name: m.name, type: m.type || '', posted: !!m.posted }));
    have.forEach((f) => { if (f.url && !DR.files.includes(f)) URL.revokeObjectURL(f.url); });
  }
  function drSaveText() {
    GM_setValue(DR_TAGS_KEY, DR.tags);
    GM_setValue(DR_META_KEY, jstr({ source: DR.source, title: DR.title }));
    GM_setValue(DR_SUGGEST_KEY, jstr(DR.suggested));
  }
  function drSaveMedia() {
    GM_setValue(DR_MEDIA_KEY, jstr(DR.files.map((f) => ({ id: f.id, name: f.name, type: f.type, posted: !!f.posted }))));
  }
  async function drBlob(item) {
    if (item.file) return item.file;
    try {
      const row = await drIdb('readonly', (s) => s.get(item.id));
      if (row && row.blob) { item.file = row.blob; item.url = item.url || URL.createObjectURL(row.blob); }
    } catch (e) { /* storage blocked: the card stays without a preview */ }
    return item.file;
  }
  // The standalone Drawer kept its list in its own script storage, which this script cannot read.
  // Its files are in the site's IndexedDB, so the first run lists them from there.
  async function drRestore() {
    if (GM_getValue(DR_MEDIA_KEY) === undefined) {
      try {
        const rows = await drIdb('readonly', (s) => s.getAll());
        DR.files = rows.map((r) => ({ id: r.id, name: r.name, type: r.type || '', posted: false, file: r.blob, url: URL.createObjectURL(r.blob) }));
        drSaveMedia();
      } catch (e) { /* nothing to recover */ }
    }
    await Promise.all(DR.files.map(drBlob));
  }

  /* ---------- UI ---------- */
  function drButton(cls, ico, label) {
    const b = el('button', cls);
    b.type = 'button';
    if (ico) b.appendChild(iconNode(ico, 14));
    if (label) b.appendChild(el('span', null, label));
    return b;
  }
  function drSection(label, ...nodes) {
    const s = el('section', 'rb-dr-sec');
    if (label) s.appendChild(el('div', 'rb-taste-h', label));
    s.append(...nodes);
    return s;
  }
  function drField(label, key, placeholder) {
    const wrap = el('label', 'rb-dr-sec');
    const input = el('input', 'rb-dr-input');
    input.type = 'text';
    input.placeholder = placeholder;
    input.addEventListener('input', () => { DR[key] = input.value; drSaveText(); });
    wrap.append(el('span', 'rb-taste-h', label), input);
    return [wrap, input];
  }

  function drBuild() {
    if (DR.ui) return;
    const ui = DR.ui = {};

    ui.fab = drButton('rb-dr-fab rb-root');
    ui.fab.appendChild(iconNode('panel', 20));
    ui.fab.setAttribute('aria-label', 'Open drawer (Shift+D)');
    ui.fab.addEventListener('click', drOpen);

    ui.panel = el('aside', 'rb-dr rb-card rb-root');
    ui.panel.setAttribute('aria-label', 'Drawer');

    const head = el('header', 'rb-card-head');
    let armed = 0;
    const clear = drButton('rb-btn rb-btn-ghost rb-dr-clear', 'erase', 'Clear');
    const disarm = () => { clearTimeout(armed); armed = 0; clear.classList.remove('arm'); clear.lastChild.textContent = 'Clear'; };
    // Two presses instead of a dialog: the first arms the button for three seconds.
    clear.addEventListener('click', () => {
      if (armed) { disarm(); drClear(); return; }
      clear.classList.add('arm');
      clear.lastChild.textContent = 'Clear all?';
      retrig(clear, 'rb-pop');
      armed = setTimeout(disarm, 3000);
    });
    const x = drButton('rb-icon-btn rb-card-x');
    x.innerHTML = icon('x', 16);
    x.setAttribute('aria-label', 'Close drawer');
    x.addEventListener('click', drClose);
    head.append(el('span', 'rb-card-title', 'Drawer'), clear, x);

    const body = el('div', 'rb-card-body');

    const json = el('input');
    json.type = 'file';
    json.accept = '.json,application/json';
    json.hidden = true;
    json.addEventListener('change', () => { if (json.files[0]) drImportTags(json.files[0]); json.value = ''; });
    const load = drButton('rb-btn rb-btn-ghost', 'file', 'Load tags JSON');
    load.addEventListener('click', () => json.click());

    const [sourceWrap, sourceInput] = drField('Source', 'source', 'URL or origin');
    const [titleWrap, titleInput] = drField('Title', 'title', 'Optional');
    ui.source = sourceInput;
    ui.title = titleInput;

    ui.cloud = el('div', 'rb-dr-cloud');

    ui.tags = el('textarea', 'rb-dr-input');
    ui.tags.placeholder = 'Load a JSON or type tags';
    ui.tags.setAttribute('aria-label', 'Tags');
    ui.tags.addEventListener('input', () => { DR.tags = ui.tags.value; drSaveText(); drSyncChips(); });

    const copy = drButton('rb-btn rb-btn-ghost', 'copy', 'Copy');
    copy.addEventListener('click', () => drCopy(copy));
    const fill = drButton('rb-btn', 'wand', 'Autofill form');
    fill.addEventListener('click', drAutofill);
    const actions = el('div', 'rb-dr-actions');
    actions.append(copy, fill);

    const pick = el('input');
    pick.type = 'file';
    pick.multiple = true;
    pick.accept = 'image/*,video/*';
    pick.hidden = true;
    pick.addEventListener('change', () => { drAddFiles([...pick.files]); pick.value = ''; });
    ui.drop = drButton('rb-dr-drop', 'upload', 'Drop media or click');
    ui.drop.addEventListener('click', () => pick.click());

    ui.count = el('span', 'rb-card-count');
    ui.list = el('div', 'rb-dr-list');
    const media = drSection('Media', ui.list);
    media.firstChild.appendChild(ui.count);

    body.append(load, json, sourceWrap, titleWrap, drSection('Suggested tags', ui.cloud), drSection('Tags', ui.tags), actions, ui.drop, pick, media);
    [...body.children].forEach((n, i) => n.style.setProperty('--i', i));
    ui.panel.append(head, body);

    // The whole panel accepts drops, so a near miss does not make the browser open the file.
    const isFiles = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
    ui.panel.addEventListener('dragover', (e) => { if (!isFiles(e)) return; e.preventDefault(); ui.drop.classList.add('over'); });
    ui.panel.addEventListener('dragleave', (e) => { if (!ui.panel.contains(e.relatedTarget)) ui.drop.classList.remove('over'); });
    ui.panel.addEventListener('drop', (e) => {
      if (!isFiles(e)) return;
      e.preventDefault();
      ui.drop.classList.remove('over');
      drAddFiles([...e.dataTransfer.files]);
    });

    document.body.append(ui.fab, ui.panel);
  }

  function drRefresh() {
    const ui = DR.ui;
    ui.tags.value = DR.tags;
    ui.source.value = DR.source;
    ui.title.value = DR.title;
    drRenderCloud();
    drRenderMedia();
  }

  async function drOpen() {
    drBuild();
    if (DR.open) return;
    drLoad();
    DR.open = true;
    drRefresh();
    DR.ui.panel.classList.add('open');
    retrig(DR.ui.panel, 'rb-dr-in', 1200);
    sfx('palOpen');
    await drRestore();
    drRenderMedia();
  }
  function drClose() {
    if (!DR.open) return;
    DR.open = false;
    if (DR.ui.panel.contains(document.activeElement)) document.activeElement.blur();
    DR.ui.panel.classList.remove('open');
    sfx('palClose');
  }

  /* ---------- tags ---------- */
  const drActive = () => new Set(splitTags(DR.tags));
  function drSyncChips() {
    const on = drActive();
    DR.ui.cloud.querySelectorAll('.rb-dr-chip').forEach((c) => {
      c.classList.toggle('on', on.has(c.dataset.tag));
      c.setAttribute('aria-pressed', on.has(c.dataset.tag));
    });
  }
  function drRenderCloud() {
    DR.ui.cloud.replaceChildren();
    if (!DR.suggested.length) { DR.ui.cloud.appendChild(el('div', 'rb-card-empty', 'No suggestions yet')); return; }
    DR.suggested.forEach((tag, i) => {
      const c = el('button', 'rb-tag rb-dr-chip', tag);
      c.type = 'button';
      c.dataset.tag = tag;
      c.style.setProperty('--i', Math.min(i, 20));
      c.addEventListener('click', () => {
        const on = drActive();
        const adding = !on.has(tag);
        if (adding) on.add(tag); else on.delete(tag);
        DR.tags = [...on].join(' ');
        DR.ui.tags.value = DR.tags;
        drSaveText();
        drSyncChips();
        retrig(c, 'rb-pop');
        sfx(adding ? 'starOn' : 'starOff');
      });
      DR.ui.cloud.appendChild(c);
    });
    drSyncChips();
  }

  async function drImportTags(file) {
    let data = null;
    try { data = jparse(await file.text()); } catch (e) { data = null; }
    const list = (v) => (Array.isArray(v) ? v : []).filter((t) => typeof t === 'string' && t);
    const performer = data && typeof data.performer === 'string' && data.performer ? [data.performer] : [];
    const base = [...performer, ...list(data && data.base_tags)];
    const all = [...new Set([...base, ...list(data && data.optional_common)])];
    if (!all.length) { showToast('No tags in that JSON.', 'error'); return; }
    DR.suggested = all;
    DR.tags = [...new Set(base)].join(' ');
    drSaveText();
    DR.ui.tags.value = DR.tags;
    drRenderCloud();
    DR.ui.cloud.querySelectorAll('.rb-dr-chip').forEach((c) => retrig(c, 'rb-dr-new'));
    showToast('Tags loaded.', 'neutral');
  }

  function drCopy(btn) {
    const t = DR.ui.tags.value.trim();
    if (!t) { showToast('No tags to copy.', 'error'); return; }
    navigator.clipboard.writeText(t).then(() => {
      const swap = (name) => { const n = iconNode(name, 14); btn.firstChild.replaceWith(n); retrig(n, 'rb-dr-morph'); };
      swap('check');
      setTimeout(() => swap('copy'), 1400);
      showToast('Tags copied.', 'neutral');
    }, () => showToast('Clipboard failed.', 'error'));
  }

  function drAutofill() {
    // Inside the upload form when there is one, so the header search box is never the target.
    const upload = document.querySelector('input[type="file"][name="upload"]');
    const form = upload && upload.form;
    const pairs = [
      [form ? '#tags, textarea[name="tags"], input[name="tags"]' : '#tags, textarea[name="tags"]', DR.ui.tags.value],
      ['input[name="source"]', DR.ui.source.value],
      ['input[name="title"]', DR.ui.title.value],
    ];
    let filled = 0;
    pairs.forEach(([sel, value]) => {
      const field = (form || document).querySelector(sel);
      if (!field || !value.trim()) return;
      field.value = value.trim();
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
      retrig(field, 'rb-dr-filled');
      filled++;
    });
    if (filled) showToast('Filled ' + filled + (filled > 1 ? ' fields.' : ' field.'), 'neutral');
    else showToast('Nothing to fill on this page.', 'error');
  }

  /* ---------- media ---------- */
  async function drAddFiles(files) {
    const media = files.filter((f) => /^(image|video)\//.test(f.type));
    if (!media.length) { if (files.length) showToast('Only images and videos.', 'error'); return; }
    sfx('drop');
    let failed = 0;
    for (const [i, file] of media.entries()) {
      const item = { id: Date.now() + Math.random().toString(36).slice(2, 7), file, url: URL.createObjectURL(file), name: file.name, type: file.type, posted: false };
      try { await drIdb('readwrite', (s) => s.put({ id: item.id, blob: file, name: file.name, type: file.type })); } catch (e) { failed++; }
      DR.files.push(item);
      drSaveMedia(); // one file at a time, so leaving the page mid-batch keeps what is already stored
      drRenderMedia(item.id, i);
    }
    if (failed) showToast(failed + ' too large to keep after a reload.', 'error');
  }

  function drCounts() {
    const posted = DR.files.filter((f) => f.posted).length;
    DR.ui.count.textContent = posted ? posted + ' / ' + DR.files.length + ' posted' : String(DR.files.length);
    DR.ui.count.hidden = !DR.files.length;
  }

  function drCard(item) {
    const card = el('div', 'rb-dr-item' + (item.posted ? ' posted' : ''));
    card.dataset.id = item.id;

    const thumb = el('div', 'rb-dr-thumb');
    if (item.url) {
      const video = item.type.startsWith('video/');
      const m = document.createElement(video ? 'video' : 'img');
      if (video) { m.muted = true; m.preload = 'metadata'; m.src = item.url + '#t=0.1'; } else { m.src = item.url; m.alt = ''; }
      thumb.appendChild(m);
      if (video) thumb.appendChild(iconNode('play', 14));
    }

    const set = drButton('rb-btn rb-dr-sm', 'upload', 'Set file');
    set.addEventListener('click', async () => { if (drSetFile(await drBlob(item), item.name)) retrig(card, 'rb-dr-sent'); });
    const del = drButton('rb-btn rb-btn-ghost rb-dr-sm', 'trash');
    del.setAttribute('aria-label', 'Remove ' + item.name);
    del.addEventListener('click', () => drRemove(item, card));
    const info = el('div', 'rb-dr-info');
    const actions = el('div', 'rb-dr-itemacts');
    actions.append(set, del);
    info.append(el('div', 'rb-dr-name', item.name), actions);

    const tick = drButton('rb-dr-posted');
    tick.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="M20 6 9 17l-5-5"/></svg>';
    tick.setAttribute('role', 'checkbox');
    tick.setAttribute('aria-checked', item.posted);
    tick.setAttribute('aria-label', 'Posted');
    tick.addEventListener('click', () => {
      item.posted = !item.posted;
      tick.setAttribute('aria-checked', item.posted);
      card.classList.toggle('posted', item.posted);
      drSaveMedia();
      drCounts();
      retrig(tick, 'rb-pop');
      if (item.posted) sparks(tick, 8);
      sfx(item.posted ? 'fav' : 'unfav');
    });

    card.append(thumb, info, tick);
    return card;
  }

  // newId marks the card that was just added, so only that one animates in.
  function drRenderMedia(newId, order) {
    drCounts();
    DR.ui.list.replaceChildren(...DR.files.map((item) => {
      const card = drCard(item);
      if (item.id === newId) { card.style.setProperty('--i', Math.min(order || 0, 8)); retrig(card, 'rb-dr-new'); }
      return card;
    }));
    if (!DR.files.length) DR.ui.list.appendChild(el('div', 'rb-card-empty', 'No media yet'));
  }

  async function drRemove(item, card) {
    const i = DR.files.indexOf(item);
    if (i < 0) return;
    DR.files.splice(i, 1);
    drSaveMedia();
    drCounts();
    sfx('cut');
    const done = () => { card.remove(); if (!DR.files.length) drRenderMedia(); };
    if (moOff()) done();
    else {
      card.style.height = card.offsetHeight + 'px';
      void card.offsetWidth;
      card.classList.add('rb-dr-out');
      setTimeout(done, 300 * moScale());
    }
    if (item.url) setTimeout(() => URL.revokeObjectURL(item.url), 1000);
    try { await drIdb('readwrite', (s) => s.delete(item.id)); } catch (e) { /* already gone */ }
  }

  async function drClear() {
    DR.files.forEach((f) => { if (f.url) URL.revokeObjectURL(f.url); });
    Object.assign(DR, { files: [], tags: '', suggested: [], source: '', title: '' });
    drSaveText();
    drSaveMedia();
    drRefresh();
    sfx('cut');
    showToast('Drawer cleared.', 'neutral');
    try { await drIdb('readwrite', (s) => s.clear()); } catch (e) { /* storage blocked */ }
  }

  function drSetFile(file, name) {
    const input = document.querySelector('input[type="file"][name="upload"]');
    if (!input) { showToast('No upload field on this page.', 'error'); return false; }
    if (!file) { showToast('File not stored. Drop it again.', 'error'); return false; }
    try {
      const dt = new DataTransfer();
      // A blob read back from storage has no name, and the form sends the name.
      dt.items.add(file instanceof File ? file : new File([file], name, { type: file.type }));
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      input.dispatchEvent(new Event('input', { bubbles: true }));
      if (typeof window.loadFile === 'function') { try { window.loadFile({ target: input }); } catch (e) { /* site preview only */ } }
      retrig(input, 'rb-dr-filled');
      showToast('File set on the upload field.', 'neutral');
      return true;
    } catch (err) {
      showToast('Could not set the file.', 'error');
      return false;
    }
  }

  // Mounts or removes the drawer and the upload page restyle to match the setting.
  // On phones the drawer is a floating button on the upload form only (page=post&s=add).
  function drawerOn() {
    if (settings.drawerEnabled) return true;
    if (!MOBILE) return false;
    const q = new URLSearchParams(location.search);
    return q.get('page') === 'post' && q.get('s') === 'add';
  }
  function syncDrawer() {
    if (!document.body) return;
    const page = new URLSearchParams(location.search);
    const upload = page.get('page') === 'post' && ['add', 'addVideo'].includes(page.get('s'));
    // Phones get the upload restyle too, even though the drawer itself is off there.
    document.documentElement.classList.toggle('rb-pg-upload', (settings.drawerEnabled || MOBILE) && upload);
    if (drawerOn()) { drBuild(); return; }
    if (!DR.ui) return;
    DR.ui.fab.remove();
    DR.ui.panel.remove();
    DR.files.forEach((f) => { if (f.url) URL.revokeObjectURL(f.url); });
    Object.assign(DR, { open: false, ui: null, files: [] });
  }

  // Returns true when the key belongs to the drawer and nothing further should handle it.
  function drawerKey(e, typing) {
    if (!drawerOn() || VIEW.open || PAL.open) return false;
    if (!typing && e.shiftKey && !e.repeat && e.key.toLowerCase() === 'd') {
      consume(e);
      if (DR.open) drClose(); else drOpen();
      return true;
    }
    if (!DR.open) return false;
    if (e.key === 'Escape') { consume(e); drClose(); return true; }
    // Keys on a focused drawer control stay with it, not the grid cursor behind.
    return e.target instanceof Element && !!e.target.closest('.rb-dr') && !(e.shiftKey && (e.code === 'Space' || e.key === ' '));
  }

