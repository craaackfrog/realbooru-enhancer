  /* ==========================================================================
   * settings
   * ======================================================================== */
  const defaults = {
    accentColor: '#f97316',
    fontFamily: 'system-ui',
    logoFont: 'helvetica',
    showInsults: true,
    heartbeatSound: true,
    soulsInsults: false,
    showBadges: true,
    keyboardNav: true,
    reduceMotion: false,
    panicKey: true,
    sounds: true,
    searchBgBlur: 12,
    debugBlur: false,
    debugBlurPx: 4,
    siteTheme: true,
    homeFeed: true,
    // Developer mode values (Settings > Developer).
    devMode: false,
    devOrbitDots: 5,
    devFocusPhotos: 8,
    devDust: 1,
    devShootRate: 1,
    fxShoot: true, fxSat: true, 
    devWobble: 'default',
    devNavIdle: 2600,
    devHistoryMax: 20,
    devScanThreads: 3,
    devHoverDelay: 0,
    devToastMs: 3200,
    motionSpeed: 100, // percent: higher is faster
    // Infinite scroll (Developer).
    infiniteSite: true,
    infinitePalette: true,
    infiniteViewer: true,
    showPaginator: false,
    infinitePreloadPx: 800,
    infiniteMaxPages: 20,
    // Display name for favorites greeting (Developer).
    displayName: '',
    // Shake-to-preview.
    shakePreview: true,
    shakeSensitivity: 'normal', // low | normal | high
    devMiniSize: 100, // percent of the default mini preview size
    devSkyEvents: 'rare', // off | rare | often
    shakePopSound: true,
    // H and S keys.
    hideHeader: false,
    hideSide: false,
    // Upload drawer (Shift+D) and the upload page restyle.
    drawerEnabled: true,
  };
  const DEV_KEYS = ['fxShoot', 'fxSat', 'devOrbitDots', 'devFocusPhotos', 'devDust', 'devShootRate', 'devWobble', 'devNavIdle', 'devHistoryMax', 'devScanThreads', 'devHoverDelay', 'devToastMs', 'motionSpeed', 'infiniteSite', 'infinitePalette', 'infiniteViewer', 'showPaginator', 'infinitePreloadPx', 'infiniteMaxPages', 'displayName', 'shakePreview', 'shakeSensitivity', 'shakePopSound', 'devMiniSize', 'devSkyEvents'];
  const WOBBLE = { off: [0, 0], loose: [0.03, 0.93], default: [0.045, 0.9], tight: [0.08, 0.85] };

  const FONT_OPTIONS = [
    ['system-ui', 'System UI'],
    ['Inter', 'Inter'],
    ['Roboto', 'Roboto'],
    ['Segoe UI', 'Segoe UI'],
    ['Arial', 'Arial'],
    ['Verdana', 'Verdana'],
    ['Georgia', 'Georgia'],
    ['monospace', 'Monospace'],
  ];

  // Custom fonts (1.55.0): a name plus an https stylesheet URL, added from the palette for the Logo font and Font options.
  // Stored values are 'custom:<name>', so they never collide with the built-in names.
  const CF_NAME_RE = /^[A-Za-z0-9][A-Za-z0-9 _-]{0,39}$/;
  const CF_URL_RE = /^https:\/\/[^\s"'<>]{4,500}$/;
  let CUSTOM_FONTS = [];
  try {
    const raw = jparse(GM_getValue('rb_custom_fonts', '[]'));
    if (Array.isArray(raw)) {
      CUSTOM_FONTS = raw.filter((f) => f && typeof f.name === 'string' && typeof f.url === 'string'
        && CF_NAME_RE.test(f.name) && CF_URL_RE.test(f.url)).slice(0, 20);
    }
  } catch (e) { CUSTOM_FONTS = []; }
  function customName(v) { const t = String(v); return t.startsWith('custom:') ? t.slice(7) : null; }
  function persistCustomFonts() { try { GM_setValue('rb_custom_fonts', jstr(CUSTOM_FONTS)); cloudTouch(); } catch (e) { /* best-effort */ } }
  const CF_LOADED = new Set();
  // One stylesheet link per custom font, added once.
  function loadCustomFonts() {
    try {
      if (!document.head) return;
      CUSTOM_FONTS.forEach((f) => {
        if (CF_LOADED.has(f.url)) return;
        CF_LOADED.add(f.url);
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = f.url;
        document.head.appendChild(link);
      });
    } catch (e) { /* fonts are cosmetic */ }
  }

  // Web fonts (1.52.0): phones rarely have these installed, so each option also loads from Google Fonts.
  // Value = full CSS stack: the installed font wins, the web font backs it up. Segoe UI, Verdana, Arial and Georgia
  // are not free fonts: Open Sans, Nunito Sans, Arimo and Gelasio stand in for them.
  const WEB_FONTS = {
    'Inter': ["'Inter'", 'Inter:wght@400;500;600;700;900'],
    'Roboto': ["'Roboto'", 'Roboto:wght@400;500;700'],
    'Segoe UI': ["'Segoe UI', 'Open Sans'", 'Open+Sans:wght@400;600;700'],
    'Arial': ["Arial, 'Arimo'", 'Arimo:wght@400;700'],
    'Verdana': ["Verdana, 'Nunito Sans'", 'Nunito+Sans:wght@400;600;700'],
    'Georgia': ["Georgia, 'Gelasio'", 'Gelasio:wght@400;600;700'],
    'monospace': ["'JetBrains Mono', monospace", 'JetBrains+Mono:wght@400;600'],
  };
  const WEB_LOGO = { helvetica: 'Inter:wght@400;500;600;700;900', futura: 'Jost:wght@500;800' };
  const SOULS_FONT = 'EB+Garamond:wght@400'; // insult banner
  function fontStackFor(v) {
    const cn = customName(v);
    if (cn) return "'" + cn + "', system-ui, sans-serif";
    if (String(v).includes(',')) return v;
    const w = WEB_FONTS[v];
    return (w ? w[0] : v) + ', system-ui, sans-serif';
  }
  const WF_LOADED = new Set();
  // Adds the Google Fonts stylesheet for the chosen fonts (all = every option, for the picker previews).
  function loadWebFonts(all) {
    try {
      const want = [];
      if (all) { Object.values(WEB_FONTS).forEach((w) => want.push(w[1])); Object.values(WEB_LOGO).forEach((f) => want.push(f)); }
      else {
        const w = WEB_FONTS[settings.fontFamily];
        if (w) want.push(w[1]);
        if (settings.soulsInsults) want.push(SOULS_FONT);
        if (WEB_LOGO[settings.logoFont]) want.push(WEB_LOGO[settings.logoFont]);
      }
      let changed = false;
      want.forEach((f) => { if (!WF_LOADED.has(f)) { WF_LOADED.add(f); changed = true; } });
      if (!changed || !document.head) return;
      let link = document.getElementById('rb-webfonts');
      if (!link) {
        link = document.createElement('link');
        link.id = 'rb-webfonts';
        link.rel = 'stylesheet';
        document.head.appendChild(link);
      }
      link.href = 'https://fonts.googleapis.com/css2?family=' + [...WF_LOADED].join('&family=') + '&display=swap';
    } catch (e) { /* fonts are cosmetic */ }
  }

  const ACCENT_PRESETS = [
    ['#f97316', 'Orange'],
    ['#ff24af', 'Pink'],
    ['#22d3ee', 'Cyan'],
    ['#a78bfa', 'Violet'],
  ];

  const settings = {};
  for (const [k, v] of Object.entries(defaults)) {
    settings[k] = GM_getValue(k, v);
  }
  // Mobile mode: these stay off in memory only, so the desktop choices in storage are untouched.
  if (MOBILE) Object.assign(settings, { keyboardNav: false, shakePreview: false, drawerEnabled: false });

  function save(key, value) {
    settings[key] = value;
    GM_setValue(key, value);
    cloudTouch();
    apply();
    if (PAL.open) renderPalette(true);
  }

