  // One-click settings snapshot: settings and small prefs only, never the big caches.
  const SETTINGS_BACKUP_KEY = 'rb_settings_backup';
  const PREF_KEYS = ['rb_search_pins', 'rb_star_names', 'rb_star_pos', 'rb_star_cuts', 'rb_star_links', 'rb_star_tags', 'rb_player_mute', 'rb_insight_off', 'rb_feed_less', 'rb_feed_off', 'rb_feed_on', 'rb_feed_add'];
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
    ['Search history', ['rb_search_history']], ['Favorite log', ['rb_fav_log', 'rb_fav_at']], ['Insights', ['rb_insight_off', 'rb_taste_snap']],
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
    const ico = el('div', 'rb-info-ico');
    ico.appendChild(iconNode('info', 30));
    d.append(ico, el('div', 'rb-pal-detail-title', 'Info & backup'), el('div', 'rb-info-ver', 'Realbooru Enhancer v' + VERSION), el('div', 'rb-info-text', INFO_TEXT));
    const cloud = el('div', 'rb-sync');
    d.appendChild(cloud);
    renderCloud(cloud);
    d.appendChild(el('div', 'rb-taste-h rb-info-h', 'Backup & shortcuts'));
    const row = el('div', 'rb-info-btns');
    const keys = el('div', 'rb-info-keys');
    keys.hidden = true;
    SHORTCUTS.forEach(([ks, label]) => {
      const k = el('span', 'k');
      ks.forEach((x) => k.appendChild(el('kbd', 'ds-kbd', x)));
      keys.append(k, el('span', null, label));
    });
    [['Back up settings', () => { backupSettings(); refreshInfo(); }], ['Restore settings', restoreSettings], ['Save data to a file', exportData], ['Load data from a file', importData], ['Keyboard shortcuts', () => { keys.hidden = !keys.hidden; }]].forEach(([label, fn]) => {
      const b = el('button', 'rb-btn rb-btn-ghost', label);
      b.type = 'button';
      b.addEventListener('click', () => { fn(); setTimeout(() => { if (PAL.input) PAL.input.focus(); }, 0); });
      row.appendChild(b);
    });
    const refreshInfo = () => { d.replaceChildren(); renderInfoPane(d); };
    const bk = settingsBackup();
    d.append(row, el('div', 'rb-info-text rb-store-note', bk ? 'Settings backup: ' + new Date(bk.at).toLocaleString() : 'No settings backup yet.'), keys);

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

  function storageSizes() {
    return GM_listValues().map((k) => [k, String(jstr(GM_getValue(k))).length]).sort((a, b) => b[1] - a[1]);
  }
  const kb = (n) => (n < 1024 ? n + ' B' : (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB');

  function devRows(back) {
    const param = (id, title, key, values, fmt, detail) => {
      const run = () => save(key, values[(values.indexOf(settings[key]) + 1) % values.length]);
      // Up to four choices read better as a sliding segment; longer lists still cycle on Enter.
      if (values.length > 4) {
        return { kind: 'cmd', id, title: title + ': ' + fmt(settings[key]), sub: values.map(fmt).join(' → '), ico: 'settings', detail, run };
      }
      return {
        kind: 'cmd', id, title, sub: String(detail).split('.')[0], ico: 'settings', detail, run,
        seg: { labels: values.map(fmt), index: Math.max(0, values.indexOf(settings[key])), pick: (i) => save(key, values[i]) },
      };
    };
    const wipe = (id, title, sub, keys, ask) => ({
      kind: 'cmd', id, title, sub, ico: 'trash', detail: ask,
      run: () => {
        if (!window.confirm(ask)) return;
        keys.forEach((k) => dropPref(k));
        FT = null;
        TT = null;
        starSetCache = null;
        document.dispatchEvent(new CustomEvent('rb-stars'));
        renderPalette(true);
      },
    });
    const flag = (id, title, key, detail) => ({
      kind: 'cmd', id, title: title + ': ' + (settings[key] ? 'On' : 'Off'), sub: detail.split('.')[0], ico: 'settings', toggle: !!settings[key], detail,
      run: () => save(key, !settings[key]),
    });
    const sizes = storageSizes();
    const total = sizes.reduce((a, [, n]) => a + n, 0);
    const cap = (v) => v.charAt(0).toUpperCase() + v.slice(1);
    return [
      back('root'),
      param('dev-dots', 'Hover dots', 'devOrbitDots', [1, 3, 5, 8], String, 'Dots circling a star you hover in the Favorite Constellation.'),
      param('dev-photos', 'Focus photos', 'devFocusPhotos', [4, 8, 12, 16], String, 'Most favorites that orbit a star once you click its name.'),
      param('dev-dust', 'Sky dust', 'devDust', [0.25, 0.5, 1, 1.5, 2], (v) => v + '×', 'How many background specks the sky draws. Lower is lighter on slow machines.'),
      param('dev-shoot', 'Shooting stars', 'devShootRate', [0, 0.5, 1, 2], (v) => (v ? v + '×' : 'Off'), 'How often shooting stars cross the sky.'),
      param('dev-wobble', 'Star wobble', 'devWobble', ['off', 'loose', 'default', 'tight'], cap, 'How springy stars are when you drag them.'),
      param('dev-nav', 'Nav bar fade', 'devNavIdle', [0, 1500, 2600, 5000], (v) => (v ? v / 1000 + ' s' : 'Never'), 'Idle time before the viewer nav bar hides.'),
      param('dev-fx', 'Sky events', 'devSkyEvents', ['off', 'rare', 'often'], (v) => ({ off: 'Off', rare: 'Rare', often: 'Often' })[v], 'The satellite. Counted in time spent in the Sky; it follows the day and night.'),
      flag('fx-shoot', 'Sky: Shooting stars', 'fxShoot', 'Shooting stars cross the sky. Their rate is set above.'),
      flag('fx-sat', 'Sky: Satellite', 'fxSat', 'A slow dot crosses the sky. Click it to hear it.'),
      {
        kind: 'cmd', id: 'dev-fxnow', title: 'Play a sky event: ' + SKY_FX_LABELS[(SKY.fxIdx || 0) % SKY_FX.length], sub: 'Queued for your next look at the Sky',
        ico: 'settings', detail: 'Plays the named event the next time the Sky is on screen. Each press moves on to the next one.',
        run: () => {
          (SKY.queue || (SKY.queue = [])).push(SKY_FX[(SKY.fxIdx || 0) % SKY_FX.length]);
          SKY.fxIdx = ((SKY.fxIdx || 0) + 1) % SKY_FX.length;
          showToast('Queued for the Sky', 'neutral');
          renderPalette(true);
        },
      },
      param('dev-mini', 'Mini preview size', 'devMiniSize', [60, 80, 100, 125, 150, 180], (v) => v + '%', 'Size of the shake preview, as a percentage of the default.'),
      param('dev-hover', 'Hover preview delay', 'devHoverDelay', [0, 150, 300, 500, 800], (v) => (v ? v + ' ms' : 'None'), 'Wait before a thumbnail starts playing on hover.'),
      param('dev-motion', 'Motion speed', 'motionSpeed', [50, 75, 100, 150, 200], (v) => v + '%', 'Speed of every microinteraction: hearts, toasts, viewer slides, palette and page entrances. Reduce Motion still turns them off.'),
      param('dev-toast', 'Toast duration', 'devToastMs', [1500, 3200, 5000, 8000], (v) => v / 1000 + ' s', 'How long toasts stay up. The heartbeat follows it.'),
      flag('dev-debug', 'Debug blur', 'debugBlur', 'Every image and video is blurred, for screenshots you can share.'),
      param('dev-debug-px', 'Debug blur strength', 'debugBlurPx', [0, 2, 4, 8, 16, 24], (v) => v + ' px', 'How strong the debug blur is. 0 is no blur.'),
      param('dev-bblur', 'Backdrop blur', 'searchBgBlur', [0, 8, 12, 20], (v) => v + ' px', 'Blur behind the palette and viewer.'),
      param('dev-hist', 'Search history', 'devHistoryMax', [10, 20, 50, 100], String, 'How many recent searches are kept.'),
      param('dev-scan', 'Scan threads', 'devScanThreads', [1, 3, 6], String, 'Posts read at once during a tag scan. Fewer is gentler on the site.'),
      flag('inf-site', 'Infinite scroll: Site', 'infiniteSite', 'Auto-load the next page of the grid when you approach the bottom.'),
      flag('inf-pal', 'Infinite scroll: Palette', 'infinitePalette', 'Auto-load more results when you scroll the palette search list.'),
      flag('inf-view', 'Infinite scroll: Viewer', 'infiniteViewer', 'Load the next page when you arrow past the last post in the viewer.'),
      flag('inf-pag', 'Show paginator', 'showPaginator', 'Keep the site #paginator visible. Off hides it when the site theme is on.'),
      param('inf-preload', 'Preload distance', 'infinitePreloadPx', [400, 800, 1200, 2000], (v) => v + ' px', 'How early the next grid page starts loading before you reach the bottom.'),
      param('inf-max', 'Max auto pages', 'infiniteMaxPages', [5, 10, 20, 50, 0], (v) => (v ? String(v) : 'Unlimited'), 'Hard stop on how many extra pages infinite scroll will fetch. 0 = no limit.'),
      {
        kind: 'cmd', id: 'dev-name', title: 'Display name: ' + (settings.displayName || '(gooner)'),
        sub: 'Favorites page greeting', ico: 'user',
        detail: 'Name used in “Hello, …” on your favorites page. Empty falls back to “gooner”.',
        run: () => {
          const v = window.prompt('Display name for the favorites greeting', settings.displayName || '');
          if (v == null) return;
          save('displayName', String(v).trim().slice(0, 40));
        },
      },
      flag('shake-on', 'Shake to preview', 'shakePreview', 'Wiggle the cursor on a thumb to expand a high-quality mini preview.'),
      param('shake-sens', 'Shake sensitivity', 'shakeSensitivity', ['low', 'normal', 'high'], (v) => v.charAt(0).toUpperCase() + v.slice(1), 'How much wiggle is needed to open the mini preview.'),
      flag('shake-pop', 'Shake pop sound', 'shakePopSound', 'Soft pop when the mini preview opens and closes.'),
      {
        kind: 'cmd', id: 'dev-storage', title: 'Storage: ' + kb(total), sub: sizes.length + ' items', ico: 'terminal',
        detail: 'Largest: ' + sizes.slice(0, 5).map(([k, n]) => k + ' ' + kb(n)).join(' · ') + '.',
        run: () => {},
      },
      wipe('dev-clear-tags', 'Clear scanned tags', 'Full tags and tag types', ['rb_fav_tags', 'rb_tag_types'], 'Delete the scanned tags? Taste and orbits fall back to partial tags until you scan again.'),
      wipe('dev-clear-pos', 'Clear star positions', 'Sky layout goes back to automatic', ['rb_star_pos'], 'Delete dragged star positions? The sky lays itself out again.'),
      wipe('dev-clear-log', 'Clear favorite log', 'Active hours start over', ['rb_fav_log', 'rb_fav_at'], 'Delete the favorite log and dates used for Active hours and insights?'),
      {
        kind: 'cmd', id: 'dev-reset', title: 'Reset developer values', sub: 'Back to defaults', ico: 'back',
        detail: 'Puts every value on this page back to its default.',
        run: () => { DEV_KEYS.forEach((k) => { settings[k] = defaults[k]; GM_setValue(k, defaults[k]); }); apply(); renderPalette(true); },
      },
    ];
  }

  function setSettingsView(view) {
    PAL.settingsView = view;
    renderPalette(false);
    if (view !== 'cfont') return;
    const idx = PAL.rows.findIndex((r) => r.kind === 'form');
    if (idx < 0) return;
    PAL.index = idx;
    renderPalette(true);
    if (MOBILE) palDrill(PAL.rows[idx]);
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
        sub: cur === v ? 'Custom · current' : 'Custom',
        fam: "'" + f.name + "', system-ui, sans-serif", famW: target === 'logo' ? 800 : 0,
        ico: 'check', detail: 'Use ' + f.name + ' for ' + (target === 'logo' ? 'the header wordmark' : 'the site UI') + '.',
        run: () => save(target === 'logo' ? 'logoFont' : 'fontFamily', v),
      };
    });
    rows.push({
      kind: 'cmd', id: 'cf-add-' + target, title: 'Add custom font', sub: 'Name and stylesheet URL', ico: 'plus', chevron: true,
      detail: 'Add a font by name and stylesheet URL. It is applied as soon as it is added.',
      run: () => { PAL.cfTarget = target; setSettingsView('cfont'); },
    });
    CUSTOM_FONTS.forEach((f) => rows.push({
      kind: 'cmd', id: 'cf-del-' + f.name, title: 'Remove ' + f.name, sub: 'Custom font', ico: 'trash',
      detail: 'Delete the custom font ' + f.name + '. A selection of it falls back to the default.',
      run: () => removeCustomFont(f.name),
    }));
    return rows;
  }

  function settingsRows() {
    const back = (target) => ({
      kind: 'cmd', id: 'back', title: 'Back', sub: target === 'root' ? 'Settings' : 'Commands', ico: 'back',
      detail: 'Return to ' + (target === 'root' ? 'settings' : 'commands') + '.',
      run: () => { PAL.settingsView = target === 'root' ? 'root' : null; renderPalette(false); },
    });

    if (PAL.settingsView === 'accent') {
      return [
        back('root'),
        ...ACCENT_PRESETS.map(([hex, label]) => ({
          kind: 'cmd',
          id: 'accent-' + hex,
          title: label,
          sub: hex + (settings.accentColor.toLowerCase() === hex.toLowerCase() ? ' · current' : ''),
          ico: 'check',
          detail: 'Set accent color to ' + label + ' (' + hex + '). Used for the search button, focus, selection and highlights.',
          run: () => save('accentColor', hex),
        })),
      ];
    }
    if (PAL.settingsView === 'cfont') {
      const target = PAL.cfTarget === 'logo' ? 'logo' : 'font';
      return [
        {
          kind: 'cmd', id: 'back-cf', title: 'Back', sub: target === 'logo' ? 'Logo font' : 'Font', ico: 'back',
          detail: 'Return without adding a font.',
          run: () => { palUndrill(); PAL.settingsView = target; renderPalette(false); },
        },
        { kind: 'form', id: 'cf-form', title: 'New font', sub: 'Name and URL', ico: 'plus', target, detail: '' },
      ];
    }

    if (PAL.settingsView === 'font') {
      loadWebFonts(true);
      loadCustomFonts();
      return [
        back('root'),
        ...FONT_OPTIONS.map(([value, label]) => ({
          kind: 'cmd',
          id: 'font-' + value,
          title: label,
          sub: value + (settings.fontFamily === value ? ' · current' : ''),
          fam: fontStackFor(value),
          ico: 'check',
          detail: 'Force the site UI font to ' + label + '.',
          run: () => save('fontFamily', value),
        })),
        ...customFontRows('font'),
      ];
    }

    if (PAL.settingsView === 'dev') return devRows(back);

    if (PAL.settingsView === 'logo') {
      loadWebFonts(true);
      loadCustomFonts();
      return [
        back('root'),
        ...Object.entries(LOGO_FONTS).map(([value, [label]]) => ({
          kind: 'cmd',
          id: 'logo-' + value,
          title: label,
          fam: LOGO_FONTS[value][1], famW: LOGO_FONTS[value][2],
          sub: settings.logoFont === value ? 'current' : '',
          ico: 'check',
          detail: 'Set the Realbooru wordmark in the header to ' + label + '.',
          run: () => save('logoFont', value),
        })),
        ...customFontRows('logo'),
      ];
    }

    const toggle = (id, title, on, detailOn, detailOff, key) => ({
      kind: 'cmd', id, title: title + ': ' + (on ? 'On' : 'Off'), sub: detailOn.split('.')[0],
      ico: 'settings', toggle: on, detail: on ? detailOn : detailOff,
      run: () => save(key, !settings[key]),
    });

    return [
      back('commands'),
      {
        kind: 'cmd', id: 'set-accent', title: 'Accent color',
        sub: settings.accentColor, ico: 'settings', chevron: true,
        detail: 'Pick the single accent used across the enhancer and site chrome.',
        run: () => setSettingsView('accent'),
      },
      {
        kind: 'cmd', id: 'set-logo', title: 'Logo font',
        sub: logoStyle(settings.logoFont)[0], ico: 'settings', chevron: true,
        detail: 'Typeface for the Realbooru wordmark in the header.',
        run: () => setSettingsView('logo'),
      },
      {
        kind: 'cmd', id: 'set-font', title: 'Font',
        sub: customName(settings.fontFamily) || settings.fontFamily, ico: 'settings', chevron: true,
        detail: 'Font forced on Realbooru UI (overrides the site font).',
        run: () => setSettingsView('font'),
      },
      toggle('toggle-insults', 'Insult toasts', settings.showInsults,
        'Pink toasts with a random line when you open or favorite a post.',
        'Insult toasts are off.', 'showInsults'),
      toggle('toggle-heartbeat', 'Heartbeat sound', settings.heartbeatSound,
        'A lub-dub heartbeat plays while an insult toast is up, like the favorite cue in PMVHaven Enhancer.',
        'Heartbeat sound is off. Dark Souls insults are silent too.', 'heartbeatSound'),
      toggle('toggle-souls', 'Dark Souls insults', settings.soulsInsults,
        'A BONFIRE LIT style banner replaces the insult toast. A sword being drawn replaces the heartbeat.',
        'Insults use the pink toast and the heartbeat.', 'soulsInsults'),
      toggle('toggle-badges', 'Favorite badges', settings.showBadges,
        'A heart appears on favorited thumbnails.',
        'Badges are hidden.', 'showBadges'),
      ...(MOBILE ? [] : [toggle('toggle-keys', 'Keyboard navigation', settings.keyboardNav,
        'Arrow keys move a cursor over the grid.',
        'Grid keys are off.', 'keyboardNav')]),
      toggle('toggle-motion', 'Reduce motion', settings.reduceMotion,
        'Animations in the palette and viewer are turned off.',
        'Animations are on.', 'reduceMotion'),
      toggle('toggle-panic', 'Panic key', settings.panicKey,
        'The backtick or P swaps the page for a plain article. Press it again to return.',
        'The backtick does nothing.', 'panicKey'),
      toggle('toggle-sounds', 'Sound effects', settings.sounds,
        'Soft tones for the viewer, favorites, stars and constellations.',
        'No interface sounds.', 'sounds'),
      ...(MOBILE ? [] : [toggle('toggle-drawer', 'Drawer', settings.drawerEnabled,
        'Shift+D opens tag sets, a media list and upload autofill. Upload pages are restyled.',
        'No drawer, and upload pages keep their own style.', 'drawerEnabled')]),
      toggle('toggle-site', 'Site redesign', settings.siteTheme,
        'Reload to apply.', 'Reload to apply.', 'siteTheme'),
      toggle('toggle-feed', 'Personal feed', settings.homeFeed,
        'The home page shows posts picked from your stars and favorites. Reload to apply.',
        'The home page is the site\'s own. Reload to apply.', 'homeFeed'),
      {
        kind: 'info', id: 'set-info', title: 'Info & backup', sub: 'Version, data and shortcuts', ico: 'info', detail: '',
      },
      toggle('toggle-dev', 'Developer mode', settings.devMode,
        'Adds a Developer page with numbers you can tune.',
        'Developer mode is off.', 'devMode'),
      ...(settings.devMode ? [{
        kind: 'cmd', id: 'set-dev', title: 'Developer', sub: 'Sky, scan and storage values', ico: 'terminal', chevron: true,
        detail: 'Tune counts and timings, see storage use, and clear stored data.',
        run: () => setSettingsView('dev'),
      }] : []),
    ];
  }

  function buildRows() {
    const { prefix, text } = parseQuery();

    if (PAL.settingsView) return settingsRows();
    if (prefix === '>') return topCommands(text);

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
    rows.push({ kind: 'sky', title: 'Favorite Constellation', sub: starCount + (starCount === 1 ? ' star' : ' stars'), ico: 'star' });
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
    topCommands('').slice(0, 5).forEach((c) => rows.push(c));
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

