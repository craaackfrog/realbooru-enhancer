  // One-click settings snapshot: settings and small prefs only, never the big caches.
  const SETTINGS_BACKUP_KEY = 'rb_settings_backup';
  const PREF_KEYS = ['rb_search_pins', 'rb_star_names', 'rb_star_pos', 'rb_star_cuts', 'rb_star_links', 'rb_star_tags', 'rb_sky_sug', 'rb_player_mute', 'rb_insight_off', 'rb_feed_less', 'rb_feed_off', 'rb_feed_on', 'rb_feed_add'];
  function backupSettings(quiet) {
    const data = {};
    [...Object.keys(defaults), ...PREF_KEYS].forEach((k) => { const v = GM_getValue(k); if (v !== undefined) data[k] = v; });
    GM_setValue(SETTINGS_BACKUP_KEY, jstr({ at: Date.now(), v: VERSION, data }));
    if (!quiet) showToast('Settings backed up.', 'neutral');
  }
  function settingsBackup() {
    try { const b = jparse(GM_getValue(SETTINGS_BACKUP_KEY, 'null')); return b && b.data ? b : null; } catch (e) { return null; }
  }
  function restoreSettings() {
    const b = settingsBackup();
    if (!b) { showToast('No settings backup yet.', 'error'); return; }
    if (!window.confirm('Restore the settings saved on ' + new Date(b.at).toLocaleString() + '? The page reloads.')) return;
    Object.keys(b.data).forEach((k) => (PREF_KEYS_LIVE.includes(k) && typeof b.data[k] === 'string' ? setPref(k, b.data[k]) : GM_setValue(k, b.data[k])));
    cloudTouch();
    location.reload();
  }

  // Stored caches, with sizes and a clear button each. Clearing never touches your account.
  const CACHES = [
    ['Favorites list', ['rb_site_favs']], ['Scanned tags', ['rb_fav_tags', 'rb_tag_types']],
    ['Search history', ['rb_search_history']], ['Favorite log', ['rb_fav_log', 'rb_fav_at']], ['Insights', ['rb_insight_off', 'rb_taste_snap']], ['Dismissed Sky suggestions', ['rb_sky_sug']],
    ['Personal feed', ['rb_feed', 'rb_feed_seen']],
  ];
  const cacheBytes = (keys) => keys.reduce((a, k) => { const v = GM_getValue(k); return a + (v === undefined ? 0 : jstr(v).length); }, 0);
  function clearCaches(keys) {
    cloudWipe(keys);
    keys.forEach((k) => GM_deleteValue(k));
    FT = null; TT = null;
    refreshFavCache();
  }

  function renderInfoPane(d) {
    DS.info(d, { icon: iconNode('info', 30), name: 'Realbooru Enhancer', version: VERSION, lines: INFO_TEXT.split('\n\n'), shortcuts: SHORTCUTS });
  }

  function renderDataPane(d) {
    d.appendChild(el('div', 'ds-detail-title', 'Sync & backup'));
    const cloud = el('div', 'rb-sync');
    d.appendChild(cloud);
    renderCloud(cloud);
    d.appendChild(el('div', 'rb-taste-h rb-info-h', 'Backup'));
    const row = el('div', 'rb-info-btns');
    [['Back up settings', () => { backupSettings(); refreshInfo(); }], ['Restore settings', restoreSettings], ['Save data to a file', exportData], ['Load data from a file', importData]].forEach(([label, fn]) => {
      const b = el('button', 'rb-btn rb-btn-ghost', label);
      b.type = 'button';
      b.addEventListener('click', () => { fn(); setTimeout(focusPalInput, 0); });
      row.appendChild(b);
    });
    const refreshInfo = () => { d.replaceChildren(); renderDataPane(d); };
    const bk = settingsBackup();
    d.append(row, el('div', 'rb-info-text rb-store-note', bk ? 'Settings backup: ' + new Date(bk.at).toLocaleString() : 'No settings backup yet.'));

    d.appendChild(el('div', 'rb-taste-h rb-info-h', 'Storage'));
    const sizes = CACHES.map(([name, ks]) => [name, ks, cacheBytes(ks)]);
    const all = GM_listValues().reduce((a, k) => a + cacheBytes([k]), 0);
    d.appendChild(el('div', 'rb-info-text rb-store-note', 'Total stored: ' + kb(all) + ' (caches ' + kb(sizes.reduce((a, r) => a + r[2], 0)) + ')'));
    sizes.forEach(([name, ks, n]) => {
      const r = el('div', 'rb-store-row');
      const bar = el('div', 'rb-store-bar');
      const fill = el('i');
      fill.style.width = (all ? Math.max(n ? 2 : 0, Math.round((n / all) * 100)) : 0) + '%';
      bar.appendChild(fill);
      const b = el('button', 'rb-btn rb-btn-ghost', 'Clear');
      b.type = 'button';
      b.disabled = !n;
      b.addEventListener('click', () => {
        if (!window.confirm('Clear ' + name.toLowerCase() + '? Your Realbooru account is not changed.')) return;
        clearCaches(ks);
        refreshInfo();
      });
      r.append(el('span', 'rb-store-name', name), bar, el('span', 'rb-store-size', kb(n)), b);
      d.appendChild(r);
    });
    const clr = el('button', 'rb-btn rb-btn-ghost', 'Clear all caches');
    clr.type = 'button';
    clr.addEventListener('click', () => {
      if (!window.confirm('Clear all caches? Favorites, tags and your feed rebuild when you sync or scan again.')) return;
      clearCaches(CACHES.flatMap(([, ks]) => ks));
      refreshInfo();
    });
    d.appendChild(el('div', 'rb-info-btns')).appendChild(clr);
  }

  const kb = (n) => (n < 1024 ? n + ' B' : (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB');

  const VIEW_NAMES = { root: 'Settings', font: 'Font', logo: 'Logo font', cfont: 'Custom font', sky: 'Sky' };

  // Opens a settings page. It remembers the row it was opened from, so leaving returns there.
  function openSettingsView(view) {
    const row = PAL.rows[PAL.index];
    PAL.trail.push([PAL.settingsView, row && row.id]);
    PAL.settingsView = view;
    PAL.index = 1; // past Back, or on the font form
    PAL.list.scrollTop = 0;
    renderPalette(true);
    if (view === 'cfont' && MOBILE) palDrill(PAL.rows[1]);
  }

  // One step back.
  function leaveSettingsView() {
    if (PAL.settingsView === 'cfont') palUndrill();
    const [view, id] = PAL.trail.pop() || [null, ''];
    PAL.settingsView = view;
    renderPalette(true);
    selectRow(Math.max(0, PAL.rows.findIndex((r) => r.id === id)), true);
  }

  function removeCustomFont(name) {
    CUSTOM_FONTS = CUSTOM_FONTS.filter((f) => f.name !== name);
    persistCustomFonts();
    if (settings.fontFamily === 'custom:' + name) save('fontFamily', 'system-ui');
    if (settings.logoFont === 'custom:' + name) save('logoFont', 'helvetica');
    renderPalette(true);
  }

  // Picker rows for custom fonts in the Font or Logo font view.
  function customFontRows(target) {
    const cur = target === 'logo' ? settings.logoFont : settings.fontFamily;
    const rows = CUSTOM_FONTS.map((f) => {
      const v = 'custom:' + f.name;
      return {
        kind: 'cmd', id: target + '-cf-' + f.name, title: f.name,
        sub: cur === v ? 'Custom, in use' : 'Custom',
        fam: "'" + f.name + "', system-ui, sans-serif", famW: target === 'logo' ? 800 : 0,
        ico: cur === v ? 'check' : 'type', detail: 'Use ' + f.name + ' for ' + (target === 'logo' ? 'the header wordmark' : 'the site UI') + '.',
        run: () => save(target === 'logo' ? 'logoFont' : 'fontFamily', v),
      };
    });
    rows.push({
      kind: 'cmd', id: 'cf-add-' + target, title: 'Add custom font', sub: 'Name and stylesheet URL', ico: 'plus', chevron: true,
      detail: 'Add a font by name and stylesheet URL. It is applied as soon as it is added.',
      run: () => { PAL.cfTarget = target; openSettingsView('cfont'); },
    });
    CUSTOM_FONTS.forEach((f) => rows.push({
      kind: 'cmd', id: 'cf-del-' + f.name, title: 'Remove ' + f.name, sub: 'Custom font', ico: 'trash',
      detail: 'Delete the custom font ' + f.name + '. A selection of it falls back to the default.',
      run: () => removeCustomFont(f.name),
    }));
    return rows;
  }

  // The rows of the open settings page.
  function settingsRows() {
    const view = PAL.settingsView, last = PAL.trail[PAL.trail.length - 1];
    const back = { kind: 'cmd', id: 'back', title: 'Back', sub: VIEW_NAMES[last && last[0]] || 'Commands', ico: 'back', run: leaveSettingsView };
    if (view === 'root') return [back, ...settingsGroups().flatMap(([name, rows]) => [{ kind: 'hdr', title: name }, ...rows])];
    if (view === 'cfont') return [back, { kind: 'form', id: 'cf-form', title: 'New font', sub: 'Name and URL', ico: 'plus', target: PAL.cfTarget === 'logo' ? 'logo' : 'font' }];

    loadWebFonts(true);
    loadCustomFonts();
    const logo = view === 'logo', key = logo ? 'logoFont' : 'fontFamily';
    const fonts = logo ? Object.entries(LOGO_FONTS).map(([value, f]) => [value, ...f]) : FONT_OPTIONS.map(([value, label]) => [value, label, fontStackFor(value), 0]);
    return [
      back,
      { kind: 'hdr', title: 'Fonts' },
      ...fonts.map(([value, label, fam, famW]) => ({
        kind: 'cmd', id: view + '-' + value, title: label, sub: settings[key] === value ? 'In use' : '', fam, famW,
        ico: settings[key] === value ? 'check' : 'type', detail: logo ? 'The typeface of the name in the header.' : 'The typeface of the whole site.',
        run: () => save(key, value),
      })),
      { kind: 'hdr', title: 'Custom' },
      ...customFontRows(view),
    ];
  }

  function buildRows() {
    const { prefix, text } = parseQuery();

    if (PAL.settingsView === 'sky') return skyRows();
    if (PAL.settingsView) return settingsRows();
    if (prefix === '>') return commandModeRows(text);

    if (prefix === '*') {
      const favs = favoriteRows(text);
      if (!favs.length) return [{ kind: 'empty', title: favOnlyEmptyText() }];
      return favs.map((r) => ({
        kind: 'fav', rec: r, thumb: r.thumb || null, ico: 'heart',
        title: favTitle(r),
        sub: (r.source === 'site' ? 'Site' : 'Local') + ' · #' + r.id +
          (r.video ? ' · video' : '') + (r.rating ? ' · ' + r.rating.toLowerCase() : ''),
      }));
    }

    const rows = [];
    if (text) {
      const q = text.toLowerCase();
      const full = queryTokens(text).join(' ');
      const remote = PAL.remote && PAL.remote.key === full ? PAL.remote : null;
      rows.push({
        kind: 'link', title: full, tag: full,
        sub: 'Search Realbooru for all of these tags', href: tagSearchUrl(text), ico: 'search',
        detail: 'Opens posts matching every tag in the query. Spaces become + in the URL, the same as the site’s own search box.',
      });
      if (remote && remote.suggest.length) {
        rows.push({ kind: 'hdr', title: 'Tag suggestions' });
        remote.suggest.forEach((s) => rows.push({
          kind: 'suggest', value: s, title: s, ico: 'tag',
          sub: 'Complete the tag you are typing',
          detail: 'Replaces the tag you are typing with “' + s + '”.',
        }));
      }
      commandModeRows(text).forEach((r) => rows.push(r));
      if (remote) {
        rows.push({ kind: 'hdr', title: 'Results' });
        if (remote.results === null && !remote.resultsError) {
          rows.push({ kind: 'empty', title: 'Loading results…' });
        } else if (remote.resultsError) {
          rows.push({ kind: 'empty', title: 'Could not load results. The full query still opens on Realbooru.' });
        } else if (!remote.results.length) {
          rows.push({ kind: 'empty', title: 'No posts match this query.' });
        } else {
          remote.results.forEach((r) => rows.push({
            kind: 'fav', rec: r, thumb: r.thumb || null, ico: 'image',
            title: favTitle(r),
            sub: '#' + r.id + (isFav(r.id) ? ' · favorited' : '') + (r.video ? ' · video' : ''),
          }));
        }
      }
      visibleItems()
        .filter((it) => (it.tags + ' #' + it.id).toLowerCase().includes(q))
        .slice(0, 60)
        .forEach((it) => rows.push({
          kind: 'post', item: it, thumb: it.thumb, ico: 'image',
          title: it.tags ? it.tags.slice(0, 120) : 'Post #' + it.id,
          sub: 'On this page · #' + it.id,
        }));
      pageTags(text).forEach((t) => rows.push(t));
      pinnedRows(text).forEach((h) => rows.push(h));
      historyRows(text).forEach((h) => rows.push(h));
      return rows;
    }

    const starCount = starTags().length;
    rows.push({ kind: 'sky', id: 'sky', title: 'Favorite Constellation', sub: starCount + (starCount === 1 ? ' star' : ' stars'), ico: 'star' });
    rows.push({ kind: 'taste', title: 'Taste', sub: FAVS.items.length + ' favorites', ico: 'heart' });
    const pins = pinnedRows('');
    if (pins.length) {
      rows.push({ kind: 'hdr', title: 'Pinned' });
      pins.forEach((h) => rows.push(h));
    }
    const hist = historyRows('').slice(0, 6);
    if (hist.length) {
      rows.push({ kind: 'hdr', title: 'Recent' });
      hist.forEach((h) => rows.push(h));
    }
    const onPage = pageTags('');
    if (onPage.length) {
      rows.push({ kind: 'hdr', title: 'Tags on this page' });
      onPage.slice(0, 15).forEach((t) => rows.push(t));
    }
    if (!hist.length && !onPage.length) {
      rows.push({ kind: 'empty', title: 'Type a tag to search. The site API is offline, so results open on Realbooru.' });
    }
    rows.push({ kind: 'hdr', title: 'Commands' });
    commandRows().slice(0, 5).forEach((c) => rows.push(c));
    rows.push({ kind: 'hdr', title: 'Go to' });
    linkRows().forEach((c) => rows.push(c));
    return rows;
  }

  function favOnlyEmptyText() {
    return 'No favorites yet. Run > Sync site favorites, or press F on a thumbnail.';
  }

  function parseQuery() {
    return {
      prefix: PAL.mode || '',
      text: ((PAL.input && PAL.input.value) || '').trim(),
    };
  }

