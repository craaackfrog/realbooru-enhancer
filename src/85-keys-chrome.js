  /* ==========================================================================
   * keys: one router, in capture phase on window.
   * Order: palette Shift+Space toggle, then the open overlay, then the grid cursor.
   * ======================================================================== */
  // Up up down down left right left right B A: a meteor shower across whatever page you are on.
  const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  let konamiAt = 0;
  function konamiKey(e) {
    const k = e.key.toLowerCase();
    if (k === KONAMI[konamiAt]) konamiAt++;
    else konamiAt = k === KONAMI[0] ? 1 : 0;
    if (konamiAt === KONAMI.length) { konamiAt = 0; meteorShower(); }
  }

  function meteorShower() {
    showToast('Meteor shower', 'pink');
    startHeartbeat();
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483646';
    const dpr = window.devicePixelRatio || 1;
    const W = window.innerWidth;
    const H = window.innerHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    document.body.appendChild(cv);
    const ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);
    const rocks = [];
    const t0 = performance.now();
    let last = t0;
    const frame = (t) => {
      const dt = Math.min(48, t - last);
      last = t;
      const age = t - t0;
      if (age < 5200 && Math.random() < 0.5) {
        rocks.push({ x: Math.random() * W * 1.3, y: -40, vx: -(0.5 + Math.random() * 0.6), vy: 0.8 + Math.random() * 0.8, len: 90 + Math.random() * 140, w: 1 + Math.random() * 1.6 });
      }
      ctx.clearRect(0, 0, W, H);
      for (let i = rocks.length - 1; i >= 0; i--) {
        const p = rocks[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y > H + 80 || p.x < -200) { rocks.splice(i, 1); continue; }
        const m = Math.hypot(p.vx, p.vy);
        const g = ctx.createLinearGradient(p.x, p.y, p.x - (p.vx / m) * p.len, p.y - (p.vy / m) * p.len);
        g.addColorStop(0, 'rgba(255,255,255,0.95)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = p.w;
        ctx.lineCap = 'round';
        ctx.shadowColor = settings.accentColor;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - (p.vx / m) * p.len, p.y - (p.vy / m) * p.len);
        ctx.stroke();
      }
      if (age > 5200 && !rocks.length) { cv.remove(); return; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  function onKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const typing = e.target instanceof Element &&
      e.target.matches('input, textarea, select, [contenteditable]');
    if (!typing) konamiKey(e);
    const isShiftSpace = e.shiftKey && (e.code === 'Space' || e.key === ' ');
    const openMenu = document.querySelector('.rb-hdr.open');
    if (e.key === 'Escape' && openMenu && !VIEW.open && !PAL.open) { openMenu.classList.remove('open'); return; }

    if (isShiftSpace && (!typing || e.target === PAL.input)) {
      if (VIEW.open) return;
      consume(e);
      if (PAL.open) closePalette();
      else openPalette();
      return;
    }

    if (VIEW.open) {
      viewerKey(e);
      return;
    }
    if (PAL.open && !typing && e.key.length === 1) {
      // Focus fell back to the page: move it to the palette input; this key then lands there.
      if (document.activeElement !== PAL.input) PAL.input.focus();
      return;
    }
    if (PAL.open) return; // the palette input handles its own keys
    if (drawerKey(e, typing)) return;
    if (!typing && !e.repeat) {
      const k = e.key.toLowerCase();
      if (k === 'h') { consume(e); save('hideHeader', !settings.hideHeader); return; }
      if (k === 's') { consume(e); save('hideSide', !settings.hideSide); return; }
    }
    if (!settings.keyboardNav || typing) return;
    gridKey(e);
  }

  /* ==========================================================================
   * site chrome: one header for every page, tag sidebar rows
   * ======================================================================== */
  function buildHeader() {
    if (!settings.siteTheme || document.querySelector('.rb-hdr')) return;
    const O = location.origin + '/index.php?page=';
    const favLink = document.querySelector('a[href*="page=favorites"][href*="s=view"]');
    const favHref = favLink ? favLink.href : O + 'account&s=home';
    const here = new URLSearchParams(location.search).get('page') || 'post';
    const groups = [
      ['Browse', [['Posts', O + 'post&s=list'], ['Comments', O + 'comment&s=list'], ['Tags', O + 'tags&s=list'],
        ['Artists', O + 'artist&s=list'], ['Aliases', O + 'alias&s=list'], ['Pools', O + 'pool&s=list'],
        ['Forum', O + 'forum&s=list'], ['Stats', location.origin + '/stats/'], ['Help', O + 'help']]],
      ['You', [['Account', O + 'account&s=home'], ['Favorites', favHref], ['Upload', O + 'post&s=add'],
        ['Upload videos', O + 'post&s=addVideo'], ['Random', O + 'post&s=random']]],
    ];
    const hdr = el('header', 'rb-hdr rb-root');
    const btn = (cls, label, ico, tag) => {
      const b = el(tag || 'button', 'rb-hbtn ' + cls);
      if (!tag) b.type = 'button';
      b.setAttribute('aria-label', label);
      b.appendChild(iconNode(ico, 16));
      return b;
    };
    const burger = btn('rb-hburger', 'Menu', 'menu');
    // Wordmark: REAL in the accent color, the rest white. Static markup, no user data.
    const logo = el('a', 'rb-logo');
    logo.href = location.origin + '/';
    logo.setAttribute('aria-label', 'Realbooru home');
    logo.innerHTML = '<svg width="138" height="30" viewBox="0 0 460 100" aria-hidden="true" focusable="false">'
      + '<defs><linearGradient id="rb-logo-red" x1="0" y1="0" x2="0" y2="1">'
      + '<stop offset="0.45" style="stop-color:var(--rb-accent)"/>'
      + '<stop offset="1" style="stop-color:color-mix(in srgb,var(--rb-accent) 60%,#000)"/></linearGradient></defs>'
      + '<text x="0" y="88" textLength="460" lengthAdjust="spacingAndGlyphs" font-size="104">'
      + '<tspan fill="#fff">R</tspan><tspan fill="url(#rb-logo-red)">EAL</tspan><tspan fill="#fff">BOORU</tspan></text></svg>';
    const kbd = el('button', 'rb-hkbd');
    kbd.type = 'button';
    kbd.setAttribute('aria-label', 'Command palette');
    kbd.append(iconNode(MOBILE ? 'cmd' : 'search', MOBILE ? 18 : 14), el('kbd', 'ds-kbd', 'Shift'), el('kbd', 'ds-kbd', 'Space'));
    kbd.addEventListener('click', openPalette);
    const fav = btn('', 'Favorites', 'heart', 'a');
    fav.href = favHref;
    const acct = btn('', 'Account', 'user', 'a');
    acct.href = O + 'account&s=home';

    const menu = el('nav', 'rb-menu');
    menu.setAttribute('aria-label', 'Main');
    groups.forEach(([name, links]) => {
      menu.appendChild(el('div', 'rb-menu-head', name));
      links.forEach(([label, href]) => {
        const a = el('a', 'rb-menu-link', label);
        a.href = href;
        if (name === 'Browse' && new URL(href).searchParams.get('page') === here) a.classList.add('on');
        menu.appendChild(a);
      });
    });
    const r34 = el('a', 'rb-menu-link rb-menu-muted', 'Rule 34 ↗');
    r34.href = 'https://rule34.xxx/';
    r34.target = '_blank';
    r34.rel = 'noopener';
    menu.appendChild(r34);

    burger.addEventListener('click', () => hdr.classList.toggle('open'));
    document.addEventListener('click', (e) => { if (!hdr.contains(e.target)) hdr.classList.remove('open'); });
    // Phones on the upload form: the drawer opens from a header button (no floating button).
    let drb = null;
    if (MOBILE && drawerOn() && DR.ui) {
      drb = el('button', 'rb-hbtn rb-hdr-drawer');
      drb.type = 'button';
      drb.setAttribute('aria-label', 'Open drawer');
      drb.appendChild(iconNode('panel', 18));
      drb.addEventListener('click', () => { if (DR.open) drClose(); else drOpen(); });
    }
    hdr.append(burger, logo, el('span', 'rb-hspacer'), ...(drb ? [drb] : []), kbd, fav, acct, menu);
    document.body.prepend(hdr);
  }

  // Sidebar rows: type dot, name, compact count, and + / - buttons that edit the search box.
  function enhanceSidebar() {
    if (!settings.siteTheme) return;
    const box = document.getElementById('tags-search');
    const fmt = (n) => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n);
    document.querySelectorAll('#tag-sidebar li:not(.rb-row)').forEach((li) => {
      const link = li.querySelector('a[href*="tags="]');
      const m = link && link.getAttribute('href').match(/[?&]tags=([^&]+)/);
      if (!m) return;
      const tag = decodeURIComponent(m[1]);
      const n = (li.textContent.match(/(\d+)\s*$/) || [])[1];
      const row = el('div', 'rb-trow');
      const name = el('a', 'rb-tname', link.textContent);
      name.href = link.href;
      row.append(el('span', 'rb-dot'), name, el('span', 'rb-tcount', n ? fmt(+n) : ''));
      [['Add to search', 'plus', tag], ['Exclude from search', 'minus', '-' + tag]].forEach(([label, ico, t]) => {
        const b = el('button', 'rb-tpm');
        b.type = 'button';
        b.setAttribute('aria-label', label);
        b.appendChild(iconNode(ico, 10));
        b.addEventListener('click', () => {
          if (!box) return;
          box.value = (box.value.trim() + ' ' + t).trim();
          box.focus();
        });
        row.appendChild(b);
      });
      li.replaceChildren(row);
      li.classList.add('rb-row');
    });
  }

  /* ==========================================================================
   * panic key: the backtick swaps the whole page for a plain encyclopedia-style article,
   * pauses video and renames the tab. Press it again and everything is as it was.
   * ======================================================================== */
  const PANIC = { on: false, title: '', icons: [], playing: [], layer: null };
  const PANIC_ICON = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" rx="2" fill="#f8f9fa" stroke="#a2a9b1"/><path d="M4 5h8M4 8h8M4 11h5" stroke="#54595d" stroke-width="1.2"/></svg>');
  const PANIC_HTML = '<div class="rb-pp-top"><span class="rb-pp-brand">Almanac</span><div class="rb-pp-search">Search</div></div>'
    + '<div class="rb-pp-tabs"><span class="on">Article</span><span>Discussion</span><span style="margin-left:auto">Read</span><span>View source</span><span>History</span></div>'
    + '<div class="rb-pp-main"><h1>Tidal locking</h1><div class="rb-pp-sub">From Almanac, the open reference</div>'
    + '<div class="rb-pp-info"><b>Tidal locking</b><div><span>Also called</span><span>Synchronous rotation</span></div><div><span>Field</span><span>Celestial mechanics</span></div><div><span>Typical case</span><span>Moon\'s near side</span></div><div><span>Timescale</span><span>10<sup>6</sup>–10<sup>10</sup> years</span></div></div>'
    + '<p><b>Tidal locking</b> is the condition in which an orbiting body takes as long to rotate once on its axis as it does to complete one orbit. As a result the body always shows the same face to the object it orbits. The best known example is the Moon, whose near side permanently faces Earth.</p>'
    + '<p>The effect arises from gravitational gradients. The nearer side of a body is pulled slightly harder than the far side, which stretches it into a shallow ellipsoid. If the body rotates at a different rate than it orbits, friction inside it drags the bulge out of alignment and the resulting torque slowly changes the spin until the two periods match.</p>'
    + '<div class="rb-pp-toc"><b>Contents</b><ol><li>Mechanism</li><li>Examples</li><li>Timescale</li><li>See also</li><li>References</li></ol></div>'
    + '<h2>Mechanism</h2><p>A rotating body that is not perfectly rigid dissipates energy as it flexes. Each cycle of stretching and relaxing turns a little rotational energy into heat. The loss continues until no relative motion remains between the body and the tidal bulge, which is the locked state.</p>'
    + '<h2>Examples</h2><p>Most large moons in the Solar System are locked to their planets, including the four Galilean moons of Jupiter. Pluto and its largest moon Charon are mutually locked, so each shows only one face to the other.</p>'
    + '<h2>Timescale</h2><p>The time needed to lock grows rapidly with distance and depends on the size, rigidity and initial spin of the body. Close, massive companions lock within millions of years; distant ones may take longer than the age of the universe.</p>'
    + '<h2>See also</h2><p><a>Orbital resonance</a> · <a>Roche limit</a> · <a>Libration</a></p>'
    + '<h2>References</h2><ol class="rb-pp-refs"><li>Goldreich, P.; Peale, S. (1966). "Spin-orbit coupling in the solar system". <i>Astronomical Journal</i>.</li><li>Murray, C. D.; Dermott, S. F. (1999). <i>Solar System Dynamics</i>. Cambridge University Press.</li></ol>'
    + '<div class="rb-pp-foot">This page was last edited on 3 March. Text is shown for reference only.</div></div>';

  function panicToggle() {
    const root = document.documentElement;
    if (PANIC.on) {
      PANIC.on = false;
      root.classList.remove('rb-panic');
      if (PANIC.layer) { PANIC.layer.remove(); PANIC.layer = null; }
      document.title = PANIC.title;
      PANIC.icons.forEach(([l, href]) => { l.href = href; });
      PANIC.playing.forEach((v) => { if (v.isConnected) { const p = v.play(); if (p) p.catch(() => {}); } });
      PANIC.playing = [];
      return;
    }
    PANIC.on = true;
    PANIC.title = document.title;
    PANIC.playing = [...document.querySelectorAll('video')].filter((v) => !v.paused);
    PANIC.playing.forEach((v) => v.pause());
    stopSoulsSound();
    stopHeartbeat();
    PANIC.icons = [...document.querySelectorAll('link[rel~="icon"]')].map((l) => [l, l.href]);
    PANIC.icons.forEach(([l]) => { l.href = PANIC_ICON; });
    document.title = 'Tidal locking - Almanac';
    PANIC.layer = el('div', 'rb-panic-page');
    PANIC.layer.innerHTML = PANIC_HTML; // static markup, no user data
    document.body.appendChild(PANIC.layer);
    root.classList.add('rb-panic');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  // Registered first, so nothing else sees a key while the panic page is up.
  function panicKey(e) {
    if (e.isComposing) return;
    const plain = !e.ctrlKey && !e.metaKey && !e.altKey;
    const isTick = (e.code === 'Backquote' || e.key === '`') && plain;
    const isP = (e.key === 'p' || e.key === 'P') && plain;
    const isKey = isTick || isP;
    if (PANIC.on) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (isKey && e.type === 'keydown' && !e.repeat) panicToggle();
      return;
    }
    if (!settings.panicKey || !isKey || e.type !== 'keydown' || e.repeat) return;
    const t = e.target;
    const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    // The backtick also works from the palette box; P never does, because you type it there.
    if (typing && !(isTick && t === PAL.input)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    panicToggle();
  }

  /* ==========================================================================
   * account pages: tag the page so the CSS can style it, and turn the home page into cards
   * ======================================================================== */
  // Mail (gmail), tag history and report pages get one generic stylesheet.
  function enhanceLegacyPages() {
    const q = new URLSearchParams(location.search);
    if (['gmail', 'history', 'report'].includes(q.get('page'))) document.documentElement.classList.add('rb-pg-legacy');
  }

  function enhanceAccountPages() {
    const q = new URLSearchParams(location.search);
    if (q.get('page') !== 'account') return;
    const sub = q.get('s');
    document.documentElement.classList.add('rb-pg-' + (['home', 'profile', 'options'].includes(sub) ? sub : 'other'));
    if (sub !== 'home') return;
    const box = document.getElementById('user-index');
    if (!box || box.querySelector('.rb-acct-grid')) return;
    const grid = el('div', 'rb-acct-grid');
    box.querySelectorAll('h4').forEach((h) => {
      const a = h.querySelector('a');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      const p = h.nextElementSibling;
      const logout = /code=01/.test(href);
      const ico = logout ? 'back' : /s=profile/.test(href) ? 'user' : /gmail/.test(href) ? 'comment'
        : /favorites/.test(href) ? (/s=view/.test(href) ? 'heart' : 'pools') : /s=options/.test(href) ? 'settings' : 'info';
      const card = el('a', 'rb-acct-card' + (logout ? ' danger' : ''));
      card.href = a.href;
      const i = el('span', 'rb-acct-ico');
      i.appendChild(iconNode(ico, 18));
      const text = el('div');
      text.append(el('div', 'rb-acct-title', a.textContent.replace(/^[\s»]+/, '')), el('div', 'rb-acct-desc', p && p.tagName === 'P' ? p.textContent : ''));
      card.append(i, text);
      grid.appendChild(card);
    });
    box.replaceChildren(el('h2', 'rb-acct-h', 'My account'), grid);
  }

