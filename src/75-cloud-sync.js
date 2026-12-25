  /* ==========================================================================
   * cloud sync (1.57.0): settings, stars, constellations, pins and dismissed insights across browsers
   * Every value carries the time it last changed. Two browsers merge entry by entry and the newest change wins,
   * so an empty browser has nothing to say and can never wipe a full one.
   * The Worker only sees encrypted text. The sync code (Worker URL + #secret) holds the key.
   * ======================================================================== */
  const CLOUD_CODE = 'rb_sync_code';
  const CLOUD_META = 'rb_sync_meta';   // { e: { store: { entry: [time, value] or [time] when removed } } }
  const CLOUD_STATE = 'rb_sync_state'; // { rev, at, dirty, pending }
  const CLOUD_LISTS = ['rb_star_tags', 'rb_star_links', 'rb_star_cuts', 'rb_search_pins', 'rb_feed_less', 'rb_feed_off', 'rb_feed_on', 'rb_feed_add'];
  const CLOUD_MAPS = ['rb_star_names', 'rb_star_pos', INS_OFF_KEY];
  const CLOUD_FONTS = 'rb_custom_fonts';
  const CLOUD_MOBILE_ONLY = ['keyboardNav', 'shakePreview', 'drawerEnabled']; // forced off in memory on phones
  const CLOUD = { timer: 0, busy: false, again: false, err: '', view: null };

  function cloudGet(k, def) {
    try { const v = jparse(GM_getValue(k, 'null')); return v && typeof v === 'object' ? v : def; } catch (e) { return def; }
  }
  const cloudState = () => cloudGet(CLOUD_STATE, {});
  function setCloudState(patch) { GM_setValue(CLOUD_STATE, jstr(Object.assign(cloudState(), patch))); }
  const cloudOn = () => !!GM_getValue(CLOUD_CODE, '');

  // "https://host/" starts a new sync; "https://host/#secret" joins an existing one.
  function parseCloudCode(text) {
    try {
      const u = new URL(String(text).trim());
      if (u.protocol !== 'https:') return null;
      const secret = u.hash.slice(1);
      if (secret && !/^[A-Za-z0-9_-]{43}$/.test(secret)) return null;
      return { base: u.origin, secret };
    } catch (e) { return null; }
  }
  function b64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s); }
  function unb64(text) { const s = atob(text); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; }

  async function cloudKeys(secret) {
    const raw = unb64(secret.replace(/-/g, '+').replace(/_/g, '/') + '=');
    const base = await crypto.subtle.importKey('raw', raw, 'HKDF', false, ['deriveBits', 'deriveKey']);
    const how = (info) => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: new TextEncoder().encode(info) });
    const bits = new Uint8Array(await crypto.subtle.deriveBits(how('rbe-auth'), base, 256));
    let token = '';
    for (let i = 0; i < bits.length; i++) token += bits[i].toString(16).padStart(2, '0');
    const key = await crypto.subtle.deriveKey(how('rbe-data'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    return { token, key };
  }
  async function cloudSeal(key, obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(jstr(obj))));
    const all = new Uint8Array(12 + ct.length);
    all.set(iv); all.set(ct, 12);
    return b64(all);
  }
  async function cloudOpen(key, text) {
    let doc;
    try {
      const all = unb64(text);
      doc = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, key, all.slice(12))));
    } catch (e) { throw new Error('The synced copy cannot be read with this code.'); }
    if (!doc || doc.s !== 1 || !doc.e || typeof doc.e !== 'object') throw new Error('Update the script in this browser to keep syncing.');
    return doc;
  }

  function cloudReq(base, token, method, path, body) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method, url: base + path, timeout: 20000, data: body,
        headers: Object.assign({ Authorization: 'Bearer ' + token }, body ? { 'Content-Type': 'application/json' } : {}),
        onload: (r) => {
          if (r.status === 403) { reject(new Error('This Worker already has a sync code. Copy it from your other browser.')); return; }
          if (r.status === 503) { reject(new Error('The Worker needs a KV binding named SYNC.')); return; }
          let j = null;
          try { j = JSON.parse(r.responseText); } catch (e) { j = null; }
          if (r.status !== 200 || !j) { reject(new Error('The sync Worker answered with an error (' + r.status + ').')); return; }
          resolve(j);
        },
        onerror: () => reject(new Error('Could not reach the sync Worker.')),
        ontimeout: () => reject(new Error('The sync Worker did not answer in time.')),
      });
    });
  }

  // What this browser holds now: { store: { entry: value } }. A store that is missing or unreadable is null, never empty.
  function cloudLocal() {
    const out = { set: {} };
    Object.keys(defaults).forEach((k) => { const v = GM_getValue(k); if (v !== undefined && v !== null) out.set[k] = v; });
    const read = (k) => {
      const raw = PREF_KEYS_LIVE.includes(k) ? getPref(k, null) : GM_getValue(k);
      if (raw === undefined || raw === null) return null;
      try { return jparse(raw); } catch (e) { return null; }
    };
    CLOUD_LISTS.forEach((k) => {
      const v = read(k);
      out[k] = Array.isArray(v) ? {} : null;
      if (out[k]) v.forEach((x) => { if (typeof x === 'string') out[k][x] = 1; });
    });
    CLOUD_MAPS.forEach((k) => { const v = read(k); out[k] = v && typeof v === 'object' && !Array.isArray(v) ? v : null; });
    const f = read(CLOUD_FONTS);
    out[CLOUD_FONTS] = Array.isArray(f) ? {} : null;
    if (out[CLOUD_FONTS]) f.forEach((x) => { if (x && x.name) out[CLOUD_FONTS][x.name] = x.url; });
    return out;
  }

  const cloudHas = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const cloudAlive = (st) => Object.keys(st).filter((n) => st[n].length > 1);

  // Stamp what changed here since the last sync. On the first sync entries get an ancient time, so they only fill gaps.
  function cloudDiff(meta, local, first) {
    const now = Date.now();
    let changed = false;
    Object.keys(local).forEach((k) => {
      const cur = local[k];
      const st = meta.e[k] || (meta.e[k] = {});
      if (!cur) return; // lost, not emptied: the merge below puts it back
      let i = 0;
      Object.keys(cur).forEach((n) => {
        const m = cloudHas(st, n) ? st[n] : null;
        if (m && m.length > 1 && jstr(m[1]) === jstr(cur[n])) return;
        i += 1;
        st[n] = [first ? i : Math.max(now + i, m ? m[0] + 1 : 0), cur[n]];
        changed = true;
      });
      if (k === 'set' || first) return;
      const gone = cloudAlive(st).filter((n) => !cloudHas(cur, n));
      // Stars leave one at a time. Most of them vanishing at once is lost storage, so bring them back.
      if (k === 'rb_star_tags' && gone.length > 5 && gone.length > cloudAlive(st).length / 2) return;
      gone.forEach((n) => { st[n] = [Math.max(now, st[n][0] + 1)]; changed = true; });
    });
    return changed;
  }

  // Newest change wins and ties go to the remote copy. Returns true when this browser knows something the remote does not.
  function cloudMerge(meta, remote) {
    let ahead = false;
    const stores = new Set([...Object.keys(meta.e), ...Object.keys(remote.e)]);
    stores.forEach((k) => {
      const a = meta.e[k] || (meta.e[k] = {});
      const b = remote.e[k] || {};
      Object.keys(b).forEach((n) => { if (Array.isArray(b[n]) && (!cloudHas(a, n) || b[n][0] >= a[n][0])) a[n] = b[n]; });
      Object.keys(a).forEach((n) => { if (!cloudHas(b, n) || a[n][0] > b[n][0]) ahead = true; });
    });
    return ahead;
  }

  // Write the merged result into this browser. Only touches what differs.
  function cloudApply(meta, local) {
    let settingsChanged = false, starsChanged = false;
    const st = meta.e.set || {};
    cloudAlive(st).forEach((k) => {
      const v = st[k][1];
      if (!(k in defaults) || typeof v !== typeof defaults[k] || local.set[k] === v) return;
      GM_setValue(k, v);
      if (!(MOBILE && CLOUD_MOBILE_ONLY.includes(k))) settings[k] = v;
      settingsChanged = true;
    });
    const put = (k, v) => { if (PREF_KEYS_LIVE.includes(k)) setPref(k, jstr(v), true); else GM_setValue(k, jstr(v)); };
    const differs = (k) => {
      const alive = cloudAlive(meta.e[k] || {});
      const cur = local[k];
      if (!cur) return alive.length > 0;
      return alive.length !== Object.keys(cur).length || alive.some((n) => !cloudHas(cur, n) || jstr(cur[n]) !== jstr(meta.e[k][n][1]));
    };
    const byTime = (k) => cloudAlive(meta.e[k]).sort((a, b) => meta.e[k][a][0] - meta.e[k][b][0]);
    CLOUD_LISTS.forEach((k) => {
      if (!differs(k)) return;
      const cur = Object.keys(local[k] || {}).filter((n) => meta.e[k][n].length > 1);
      put(k, [...cur, ...byTime(k).filter((n) => !cur.includes(n))]);
      starsChanged = true;
    });
    CLOUD_MAPS.forEach((k) => {
      if (!differs(k)) return;
      const v = {};
      cloudAlive(meta.e[k]).forEach((n) => { v[n] = meta.e[k][n][1]; });
      put(k, v);
      starsChanged = true;
    });
    if (differs(CLOUD_FONTS)) {
      const list = byTime(CLOUD_FONTS).map((name) => ({ name, url: meta.e[CLOUD_FONTS][name][1] }));
      CUSTOM_FONTS = list.filter((f) => CF_NAME_RE.test(f.name) && CF_URL_RE.test(f.url)).slice(0, 20);
      put(CLOUD_FONTS, CUSTOM_FONTS);
      loadCustomFonts();
      settingsChanged = true;
    }
    return { settingsChanged, starsChanged };
  }

  function cloudRefreshPage(r) {
    if (r.settingsChanged) apply();
    if (r.starsChanged) { starSetCache = null; document.dispatchEvent(new CustomEvent('rb-stars')); }
    else if (r.settingsChanged && PAL.open) renderPalette(true);
  }

  // One sync at a time across tabs.
  function cloudLock(fn) {
    return navigator.locks && navigator.locks.request ? navigator.locks.request('rbe-sync', fn) : fn();
  }

  async function cloudSync() {
    if (!cloudOn()) return false;
    if (CLOUD.busy) { CLOUD.again = true; return false; }
    CLOUD.busy = true;
    CLOUD.err = '';
    cloudShow();
    try {
      await cloudLock(async () => {
        const code = parseCloudCode(GM_getValue(CLOUD_CODE, ''));
        if (!code || !code.secret) throw new Error('The sync code is damaged. Connect again.');
        const { token, key } = await cloudKeys(code.secret);
        const rev = cloudState().rev || '';
        const res = await cloudReq(code.base, token, 'GET', '/sync' + (rev ? '?rev=' + encodeURIComponent(rev) : ''));
        const remote = res.data ? await cloudOpen(key, res.data) : null;
        // No awaits from here to the save, so a click cannot land in the middle.
        const saved = cloudGet(CLOUD_META, null);
        const meta = saved && saved.e ? saved : { s: 1, e: {} };
        const local = cloudLocal();
        let push = cloudDiff(meta, local, !(saved && saved.e)) || !!cloudState().pending || !!res.empty;
        if (remote) push = cloudMerge(meta, remote);
        const did = cloudApply(meta, local);
        GM_setValue(CLOUD_META, jstr(meta));
        setCloudState({ rev: res.rev || '', dirty: false, pending: push });
        cloudRefreshPage(did);
        if (push) {
          const out = await cloudReq(code.base, token, 'PUT', '/sync', jstr({ data: await cloudSeal(key, meta) }));
          setCloudState({ rev: out.rev, pending: false });
        }
        setCloudState({ at: Date.now() });
      });
    } catch (e) {
      CLOUD.err = e && e.message ? e.message : 'Sync failed.';
      console.warn('[Realbooru Enhancer] Sync:', CLOUD.err);
    }
    CLOUD.busy = false;
    cloudShow();
    if (CLOUD.again) { CLOUD.again = false; cloudTouch(); }
    return !CLOUD.err;
  }

  // Something synced changed here: send it shortly. The flag survives leaving the page before the timer fires.
  function cloudTouch() {
    if (!cloudOn()) return;
    if (!cloudState().dirty) setCloudState({ dirty: true });
    clearTimeout(CLOUD.timer);
    CLOUD.timer = setTimeout(cloudSync, 1500);
  }
  // A confirmed "clear" is a real removal, so it reaches the other browsers too.
  function cloudWipe(keys) {
    const meta = cloudGet(CLOUD_META, null);
    if (!cloudOn() || !meta || !meta.e) return;
    const now = Date.now();
    let hit = false;
    keys.forEach((k) => { const st = k !== 'set' && meta.e[k]; if (st) cloudAlive(st).forEach((n) => { st[n] = [Math.max(now, st[n][0] + 1)]; hit = true; }); });
    if (!hit) return;
    GM_setValue(CLOUD_META, jstr(meta));
    setCloudState({ pending: true });
    cloudTouch();
  }
  function cloudCatchUp() {
    const s = cloudState();
    if (cloudOn() && document.visibilityState === 'visible' && (s.dirty || s.pending || Date.now() - (s.at || 0) > 60000)) cloudSync();
  }

  async function cloudConnect(text) {
    const code = parseCloudCode(text);
    if (!code) throw new Error('Paste the full address, starting with https://');
    let secret = code.secret;
    const fresh = !secret;
    if (fresh) secret = b64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    // Ask first, so a wrong address or a taken Worker changes nothing here.
    const { token, key } = await cloudKeys(secret);
    const res = await cloudReq(code.base, token, 'GET', '/sync');
    if (res.data) await cloudOpen(key, res.data);
    backupSettings(true);
    GM_deleteValue(CLOUD_META);
    GM_deleteValue(CLOUD_STATE);
    GM_setValue(CLOUD_CODE, code.base + '/#' + secret);
    if (!(await cloudSync())) throw new Error(CLOUD.err || 'Sync failed.');
    return fresh;
  }
  function cloudDisconnect() { [CLOUD_CODE, CLOUD_META, CLOUD_STATE].forEach((k) => GM_deleteValue(k)); CLOUD.err = ''; }

  async function cloudAsk(path) {
    const code = parseCloudCode(GM_getValue(CLOUD_CODE, ''));
    const { token, key } = await cloudKeys(code.secret);
    return { key, res: await cloudReq(code.base, token, 'GET', path) };
  }
  // Going back to a snapshot counts as a new change, so every browser follows.
  async function cloudRestore(day) {
    const { key, res } = await cloudAsk('/snap/' + day);
    const snap = await cloudOpen(key, res.data);
    if (!(await cloudSync())) throw new Error(CLOUD.err);
    const meta = cloudGet(CLOUD_META, { s: 1, e: {} });
    const local = cloudLocal();
    let t = Date.now();
    Object.keys(snap.e).forEach((k) => {
      const st = meta.e[k] || (meta.e[k] = {});
      const old = snap.e[k];
      const keep = cloudAlive(old).sort((a, b) => old[a][0] - old[b][0]);
      if (k !== 'set') cloudAlive(st).forEach((n) => { if (!keep.includes(n)) st[n] = [Math.max(t, st[n][0] + 1)]; });
      keep.forEach((n) => { t += 1; st[n] = [Math.max(t, cloudHas(st, n) ? st[n][0] + 1 : 0), old[n][1]]; });
    });
    const did = cloudApply(meta, local);
    GM_setValue(CLOUD_META, jstr(meta));
    setCloudState({ pending: true });
    cloudRefreshPage(did);
    if (!(await cloudSync())) throw new Error(CLOUD.err);
  }

  function cloudStatus() {
    if (CLOUD.busy) return 'Syncing…';
    if (CLOUD.err) return CLOUD.err;
    const at = cloudState().at;
    return at ? 'Synced ' + new Date(at).toLocaleString() : 'Not synced yet.';
  }
  function cloudShow() {
    const n = CLOUD.view;
    if (!n || !n.isConnected) return;
    n.textContent = cloudStatus();
    n.classList.toggle('rb-sync-bad', !CLOUD.busy && !!CLOUD.err);
  }

  function renderCloud(host) {
    host.replaceChildren(el('div', 'rb-taste-h rb-info-h', 'Sync'));
    const again = () => renderCloud(host);
    const mk = (label, fn, main) => {
      const b = el('button', 'rb-btn' + (main ? '' : ' rb-btn-ghost'), label);
      b.type = 'button';
      if (fn) b.addEventListener('click', () => fn(b));
      return b;
    };
    if (!cloudOn()) {
      const form = el('form', 'rb-cf-form rb-sync-form');
      form.noValidate = true;
      const inp = el('input', 'rb-cf-in');
      inp.type = 'url';
      inp.placeholder = 'Worker address or sync code';
      inp.setAttribute('aria-label', 'Worker address or sync code');
      inp.autocomplete = 'off';
      inp.spellcheck = false;
      const err = el('div', 'rb-cf-err');
      err.setAttribute('role', 'alert');
      const go = mk('Connect', null, true);
      go.type = 'submit';
      form.append(inp, err, go);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (go.disabled) return;
        go.disabled = true; go.textContent = 'Connecting…'; err.textContent = '';
        try {
          const fresh = await cloudConnect(inp.value);
          showToast(fresh ? 'Sync is on. Copy the code for your other browsers.' : 'Sync is on.', 'neutral');
          again();
        } catch (x) {
          if (cloudOn()) { again(); return; }
          err.textContent = x.message; go.disabled = false; go.textContent = 'Connect';
        }
      });
      host.appendChild(form);
      return;
    }
    const status = el('div', 'rb-info-text rb-store-note');
    status.setAttribute('role', 'status');
    CLOUD.view = status;
    const row = el('div', 'rb-info-btns');
    const days = el('div', 'rb-info-btns');
    row.append(
      mk('Sync now', () => cloudSync()),
      mk('Copy sync code', async () => {
        const code = GM_getValue(CLOUD_CODE, '');
        try { await navigator.clipboard.writeText(code); showToast('Sync code copied. Anyone with it can read your synced data.', 'neutral'); }
        catch (e) { window.prompt('Sync code', code); }
      }),
      mk('Older copies', async () => {
        try {
          const list = (await cloudAsk('/snaps')).res.days || [];
          days.replaceChildren(...(list.length ? list.slice(0, 12).map((day) => mk(day, async (b) => {
            if (!window.confirm('Go back to the copy from ' + day + ' in every synced browser?')) return;
            b.disabled = true;
            try { await cloudRestore(day); showToast('Restored the copy from ' + day + '.', 'neutral'); } catch (x) { showToast(x.message, 'error'); }
            again();
          })) : [el('div', 'rb-info-text rb-store-note', 'No older copies yet.')]));
        } catch (x) { showToast(x.message, 'error'); }
      }),
      mk('Disconnect', () => {
        if (!window.confirm('Stop syncing this browser? Its data stays here. Keep a copy of the sync code if this is your only browser.')) return;
        cloudDisconnect();
        again();
      }),
    );
    host.append(status, row, days);
    cloudShow();
  }

