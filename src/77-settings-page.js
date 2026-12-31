  /* ==========================================================================
   * command palette: the Settings page
   * Follows "Palette settings" in the enhancer-ui repo (docs/Design-System.md).
   * ======================================================================== */

  // ---------- Previews: small copies of what a setting changes, drawn with gradients ----------
  const PV_COLORS = [['#f97316', '#7c2d12'], ['#38bdf8', '#1e3a8a'], ['#a78bfa', '#312e81'], ['#34d399', '#064e3b'], ['#f472b6', '#831843'], ['#facc15', '#713f12']];
  function pvPaint(node, i) {
    node.style.background = 'linear-gradient(135deg, ' + PV_COLORS[i % PV_COLORS.length].join(', ') + ')';
    return node;
  }
  function pvTiles(count, blur) {
    const box = el('div', 'ds-preview tiles');
    mapN(count, (i) => {
      const tile = box.appendChild(el('div', 'ds-preview-tile' + (i === 1 ? ' on' : '')));
      tile.style.setProperty('--i', i);
      const pic = tile.appendChild(pvPaint(el('i'), i));
      if (blur) pic.style.filter = 'blur(' + blur + 'px)';
      if (settings.showBadges && i % 3 === 1) tile.appendChild(el('span', 'rb-pv-heart')).appendChild(iconNode('heart', 16));
    });
    return box;
  }
  const pvStage = (cls) => el('div', 'ds-preview stage' + (cls ? ' ' + cls : ''));

  const PREVIEWS = {
    tiles: () => pvTiles(8),
    blur: () => pvTiles(8, Number(settings.debugBlurPx) || 0),
    motion() {
      const box = pvTiles(8);
      box.classList.add('rb-pv-move');
      return box;
    },
    backdrop() {
      const box = pvTiles(8, Number(settings.searchBgBlur) || 0);
      box.append(el('i', 'rb-pv-veil'), el('i', 'rb-pv-panel'));
      return box;
    },
    // The page with the bars that are on.
    page() {
      const box = pvStage('rb-pv-page');
      if (!settings.hideHeader) box.appendChild(el('i', 'top'));
      if (!settings.hideSide) box.appendChild(el('i', 'side'));
      const grid = box.appendChild(el('div', 'tiles'));
      mapN(8, (i) => grid.appendChild(pvPaint(el('i'), i)));
      return box;
    },
    font: () => pvFont(fontStackFor(settings.fontFamily), 700),
    logo() {
      const [, stack, weight] = logoStyle(settings.logoFont);
      return pvFont(stack, weight, true);
    },
    insult() {
      const box = pvStage();
      if (!settings.showInsults) return box;
      if (settings.soulsInsults) box.appendChild(el('div', 'rb-pv-souls', 'INSULT DELIVERED'));
      else box.appendChild(pvToast('Something rude', 'heart'));
      return box;
    },
    toast() {
      const box = pvStage();
      box.appendChild(pvToast('Added to favorites.', 'heart'));
      return box;
    },
    mini() {
      const box = pvStage(), mini = pvPaint(el('i', 'rb-pv-mini'), 4);
      mini.style.setProperty('--k', (Number(settings.devMiniSize) || 100) / 100);
      box.append(pvPaint(el('i', 'rb-pv-small'), 4), mini);
      return box;
    },
    skyStyle: () => skyChart(skyModel()),
    sky() {
      const box = pvStage();
      mapN(Math.round(70 * settings.devDust), (i) => {
        const s = box.appendChild(el('i', 'rb-pv-speck'));
        // Fixed positions that look random: the preview is drawn again on every step of a slider.
        s.style.left = (Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1) * 100 + '%';
        s.style.top = (Math.abs(Math.sin(i * 78.233) * 12543.123) % 1) * 100 + '%';
        s.style.opacity = 0.2 + (i % 5) * 0.15;
      });
      const ring = (n, r, cls) => mapN(n, (i) => {
        const o = box.appendChild(el('i', 'rb-pv-orbit ' + cls)), a = (i / n) * 2 * Math.PI;
        o.style.transform = 'translate(' + Math.cos(a) * r + 'px,' + Math.sin(a) * r + 'px)';
        if (cls === 'photo') pvPaint(o, i);
      });
      ring(settings.devOrbitDots, 26, 'dot');
      ring(settings.devFocusPhotos, 105, 'photo');
      box.appendChild(el('span', 'rb-pv-star')).appendChild(iconNode('star', 20));
      return box;
    },
  };
  function pvFont(stack, weight, logo) {
    const box = el('div', 'ds-preview font');
    box.style.setProperty('--sample', stack);
    box.appendChild(el('b', null, logo ? 'REALBOORU' : 'Favorites 0123')).style.fontWeight = weight;
    if (!logo) box.appendChild(el('p', 'rb-pal-detail-body', 'The quick brown fox jumps over the lazy dog.'));
    return box;
  }
  function pvToast(text, ico) {
    const toast = el('div', 'rb-pv-toast');
    toast.append(iconNode(ico, 16), el('span', null, text));
    toast.appendChild(el('i')).style.animationDuration = settings.devToastMs + 'ms';
    return toast;
  }

  // ---------- Rows ----------
  // Each has one control: `toggle` (switch), `range` (slider), `seg` (segment), `swatches` (colors) or `chevron` (opens a page).
  const setRow = (key, ico, title, sub, detail, more) => Object.assign({ kind: 'cmd', id: 'set-' + key, ico, title, sub, detail }, more);

  const setSwitch = (key, ico, title, sub, detail, more) =>
    setRow(key, ico, title, sub, detail, Object.assign({ toggle: !!settings[key], run: () => save(key, !settings[key]) }, more));

  const setSlider = (key, ico, title, sub, detail, [min, max, step, unit], more) =>
    setRow(key, ico, title, sub, detail, Object.assign({
      range: { key, min, max, step, unit },
      turn: (by) => save(key, Math.max(min, Math.min(max, settings[key] + by * step))),
    }, more));

  // `more.value` and `more.pick` replace the plain read and write of the key.
  function setSegment(key, ico, title, sub, detail, options, more) {
    const { value = settings[key], pick = (v) => save(key, v), ...rest } = more || {};
    const at = options.findIndex(([v]) => v === value), last = options.length - 1;
    const go = (i) => { if (i !== at) pick(options[i][0]); };
    return setRow(key, ico, title, sub, detail, Object.assign({
      seg: { labels: options.map((o) => o[1]), index: at },
      pick: go,
      run: () => go((at + 1) % options.length),
      turn: (by) => go(Math.max(0, Math.min(last, at + by))),
    }, rest));
  }

  function settingsGroups() {
    const desktop = (...rows) => (MOBILE ? [] : rows);
    const accent = ACCENT_PRESETS.findIndex(([hex]) => hex.toLowerCase() === settings.accentColor.toLowerCase()), lastAccent = ACCENT_PRESETS.length - 1;
    const pickAccent = (i) => { if (i !== accent) save('accentColor', ACCENT_PRESETS[i][0]); };
    const shake = { words: 'shake wiggle mini preview hover' };
    const sky = { preview: 'sky', words: 'sky constellation stars' };
    const groups = [
      ['Appearance', [
        setRow('accent', 'palette', 'Accent color', '', 'The one color for buttons, focus, selection and highlights.', {
          swatches: ACCENT_PRESETS, pick: pickAccent, preview: 'tiles', words: 'theme colour',
          run: () => pickAccent((accent + 1) % ACCENT_PRESETS.length), turn: (by) => pickAccent(Math.max(0, Math.min(lastAccent, accent + by))),
        }),
        setRow('font', 'type', 'Font', customName(settings.fontFamily) || (FONT_OPTIONS.find(([v]) => v === settings.fontFamily) || [0, settings.fontFamily])[1], 'The typeface of the whole site.',
          { chevron: true, preview: 'font', words: 'typeface typography custom ' + FONT_OPTIONS.map((f) => f[1]).join(' '), run: () => openSettingsView('font') }),
        setRow('logo', 'type', 'Logo font', logoStyle(settings.logoFont)[0], 'The typeface of the name in the header.',
          { chevron: true, preview: 'logo', words: 'typeface typography wordmark custom ' + Object.values(LOGO_FONTS).map((f) => f[0]).join(' '), run: () => openSettingsView('logo') }),
        setSwitch('siteTheme', 'wand', 'Site redesign', 'After a reload', 'Restyles Realbooru itself. Off, only the parts this script adds are styled.', { words: 'theme dark' }),
        ...desktop(
          setSwitch('hideHeader', 'panel', 'Hide the header', 'Comes back at the top edge', 'More room for the grid. The header returns while the pointer is at the top edge.', { preview: 'page', words: 'top bar' }),
          setSwitch('hideSide', 'panel', 'Hide the tag sidebar', 'Comes back at the left edge', 'More room for the grid. The sidebar returns while the pointer is at the left edge.', { preview: 'page', words: 'side bar tags' }),
        ),
        setSlider('searchBgBlur', 'droplet', 'Backdrop blur', 'Behind palette and viewer', 'How much the page blurs behind the palette and the viewer.', [0, 20, 2, ' px'], { preview: 'backdrop', words: 'glass background' }),
        setSlider('motionSpeed', 'gauge', 'Motion speed', 'Higher is faster', 'The speed of every small animation: hearts, toasts, the viewer and the palette.', [50, 200, 25, '%'], { preview: 'motion', words: 'animation' }),
        setSwitch('reduceMotion', 'gauge', 'Reduce motion', 'No animations', 'Turns the animations of the palette and the viewer off.', { words: 'animation accessibility' }),
      ]],
      ['Home and favorites', [
        setSwitch('homeFeed', 'compass', 'Personal feed', 'After a reload', 'The home page shows posts picked from your stars and favorites. Off, it is the site\'s own.', { words: 'for you fyp' }),
        setSwitch('showBadges', 'heart', 'Favorite badges', 'A heart on thumbnails', 'Marks the thumbnails of posts you already favorited.', { preview: 'tiles', words: 'heart' }),
        setRow('name', 'user', 'Display name', settings.displayName || 'gooner', 'The name in the greeting on your favorites page.', {
          words: 'greeting hello',
          run: () => {
            const v = window.prompt('Display name for the favorites greeting', settings.displayName || '');
            if (v != null) save('displayName', String(v).trim().slice(0, 40));
          },
        }),
      ]],
      ['Tags', [
        setSegment('tagsPhone', 'search', 'Tags on phones', '', 'Where the results open when you tap a tag on a phone or tablet: here in the palette, or on the site\'s own page.', [['palette', 'Palette'], ['page', 'Page']], { words: 'tag results mobile open search' }),
        setSegment('tagsDesktop', 'search', 'Tags on desktop', '', 'Where the results open when you click a tag on a computer: here in the palette, or on the site\'s own page.', [['palette', 'Palette'], ['page', 'Page']], { words: 'tag results computer open search' }),
      ]],
      ['Infinite scroll', [
        setSwitch('infiniteSite', 'refresh', 'In the grid', 'Next page near the bottom', 'Loads the next page of the grid before you reach the end.', { words: 'site auto load' }),
        setSwitch('infiniteViewer', 'refresh', 'In the viewer', 'Past the last post', 'Loads the next page when you browse past the last post.', { words: 'auto load' }),
        setSwitch('infinitePalette', 'refresh', 'In the palette', 'Search results', 'Loads more results as you scroll them in the palette.', { words: 'auto load' }),
        setSlider('infinitePreloadPx', 'refresh', 'Preload distance', 'From the bottom', 'How early the next page of the grid starts to load.', [400, 2000, 200, ' px']),
        setSegment('infiniteMaxPages', 'refresh', 'Page limit', '', 'The most pages one visit loads by itself.', [[10, '10'], [20, '20'], [50, '50'], [0, 'None']], { words: 'max auto pages unlimited' }),
        setSwitch('showPaginator', 'refresh', 'Page numbers', 'The site\'s own paginator', 'Keeps the page numbers under the grid.', { words: 'show paginator' }),
      ]],
      ['Viewer', [
        setSegment('devNavIdle', 'maximize', 'Hide controls', '', 'How long the bar at the bottom stays when nothing moves.', [[1500, '1.5 s'], [2600, '2.6 s'], [5000, '5 s'], [0, 'Never']], { words: 'nav bar fade idle' }),
      ]],
      ['Previews', desktop(
        setSlider('devHoverDelay', 'play', 'Hover delay', 'Before a thumbnail plays', 'How long the pointer rests on a video or GIF before it starts.', [0, 800, 50, ' ms'], { words: 'preview thumbnail' }),
        setSwitch('shakePreview', 'image', 'Shake to preview', 'A larger look at a thumbnail', 'Shake the pointer over a thumbnail to open it larger.', shake),
        setSegment('shakeSensitivity', 'image', 'Sensitivity', '', 'How much of a shake it takes.', [['low', 'Low'], ['normal', 'Normal'], ['high', 'High']], shake),
        setSlider('devMiniSize', 'image', 'Preview size', 'Of the shake preview', 'How large the shake preview opens.', [60, 180, 5, '%'], { preview: 'mini', words: shake.words }),
        setSwitch('shakePopSound', 'volume', 'Pop sound', 'With the shake preview', 'A soft pop when the shake preview opens and closes.', { words: shake.words + ' audio' }),
      )],
      ['Toasts and sound', [
        setSwitch('sounds', 'volume', 'Sound effects', 'Soft tones', 'For the viewer, favorites, stars and constellations.', { words: 'audio mute' }),
        setSegment('devToastMs', 'bell', 'Toast duration', '', 'How long a toast stays. The heartbeat follows it.', [[1500, '1.5 s'], [3200, '3.2 s'], [5000, '5 s'], [8000, '8 s']], { preview: 'toast', words: 'notification' }),
        setSwitch('showInsults', 'comment', 'Insult toasts', 'Opening or favoriting a post', 'A random line when you open or favorite a post.', { preview: 'insult' }),
        setSwitch('soulsInsults', 'comment', 'Dark Souls insults', 'A banner and a sword', 'A banner replaces the insult toast, and a drawn sword replaces the heartbeat.', { preview: 'insult', words: 'bonfire' }),
        setSwitch('heartbeatSound', 'volume', 'Heartbeat', 'With an insult toast', 'A lub-dub while an insult is up. Off, the sword of the Dark Souls banner is silent too.', { words: 'sound audio sword' }),
      ]],
      ['Keys and drawer', [
        ...desktop(setSwitch('keyboardNav', 'keyboard', 'Keyboard navigation', 'Arrow keys on the grid', 'The arrow keys move a cursor over the grid, and Enter opens the post.', { words: 'shortcuts' })),
        setSwitch('panicKey', 'keyboard', 'Panic key', 'A quick way out', 'Swaps the page for a plain article. Press it again to return.', { words: 'hide boss shortcuts backtick' }),
        ...desktop(setSwitch('drawerEnabled', 'upload', 'Upload drawer', 'Tag sets and autofill', 'Tag sets, a media list and autofill for uploads. Off, upload pages keep their own style.', { words: 'autofill' })),
      ]],
      ['Sky', [
        setSegment('skyStyle', 'compass', 'Sky style', '', 'Night follows your local time. Antique map draws your constellations in ink on old paper, by candlelight after dark.', [['night', 'Night'], ['antique', 'Antique map']], { preview: 'skyStyle', words: sky.words + ' old vintage parchment theme' }),
        setSwitch('skySuggest', 'constellation', 'Suggestions', 'New constellations', 'Tags that keep sharing your favorites show up as a dashed constellation, one at a time. Worked out on this device.', sky),
        setSlider('devDust', 'constellation', 'Dust', 'Background specks', 'How many specks the Sky draws. Lower is lighter on slow machines.', [0.25, 2, 0.25, '×'], sky),
        setSlider('devOrbitDots', 'constellation', 'Hover dots', 'Around a star', 'The dots that circle a star under the pointer.', [1, 8, 1, ''], sky),
        setSlider('devFocusPhotos', 'constellation', 'Focus photos', 'Around an open star', 'The most favorites that orbit a star once you click its name.', [4, 16, 1, ''], sky),
        setSegment('devWobble', 'constellation', 'Star wobble', '', 'How springy stars are when you drag them.', [['off', 'Off'], ['loose', 'Loose'], ['default', 'Mid'], ['tight', 'Tight']], { words: sky.words + ' default' }),
        // An older switch could turn these two off, so "Off" reads and clears it.
        setSegment('devShootRate', 'constellation', 'Shooting stars', '', 'How often they cross the Sky.', [[0, 'Off'], [0.5, 'Few'], [1, 'Some'], [2, 'Many']],
          { words: sky.words, value: settings.fxShoot ? settings.devShootRate : 0, pick: (v) => { store('fxShoot', true); save('devShootRate', v); } }),
        setSegment('devSkyEvents', 'constellation', 'Satellite', '', 'How often the satellite crosses the Sky. Click it to hear it.', [['off', 'Off'], ['rare', 'Rare'], ['often', 'Often']],
          { words: sky.words + ' events', value: settings.fxSat ? settings.devSkyEvents : 'off', pick: (v) => { store('fxSat', true); save('devSkyEvents', v); } }),
      ]],
      ['Developer', [
        setSwitch('debugBlur', 'image', 'Debug blur', 'For screenshots', 'Blurs every image and video, so a screenshot can be shared.', { preview: 'blur', words: 'screenshot censor hide privacy' }),
        setSlider('debugBlurPx', 'image', 'Blur strength', 'Of the debug blur', 'How strong the debug blur is.', [0, 24, 2, ' px'], { preview: 'blur', words: 'screenshot' }),
        setSegment('devHistoryMax', 'search', 'Search history', '', 'How many recent searches the palette keeps.', [[10, '10'], [20, '20'], [50, '50'], [100, '100']], { words: 'recent searches' }),
        setSegment('devScanThreads', 'terminal', 'Scan threads', '', 'How many posts a tag scan reads at once. Fewer is gentler on the site.', [[1, '1'], [3, '3'], [6, '6']]),
        setRow('reset', 'back15', PAL.armed ? 'Reset all settings?' : 'Reset settings', PAL.armed ? 'Press again to confirm' : 'Back to the defaults',
          'Puts every setting back to its default. Your stars, favorites and added fonts stay.', { armed: !!PAL.armed, words: 'defaults', run: resetSettings }),
      ]],
      ['Info', [DATA_ROW, { kind: 'info', id: 'info', title: 'Realbooru Enhancer', sub: 'Version ' + VERSION, words: 'info about shortcuts keys help credits', ico: 'info' }]],
    ];
    return groups.filter((g) => g[1].length);
  }

  function resetSettings() {
    if (!PAL.armed) { PAL.armed = 'set-reset'; return; }
    PAL.armed = null;
    Object.entries(defaults).forEach(([k, v]) => { settings[k] = v; GM_setValue(k, v); });
    mobileLimits();
    cloudTouch();
    apply();
    showToast('Settings are back to the defaults.', 'neutral');
  }

