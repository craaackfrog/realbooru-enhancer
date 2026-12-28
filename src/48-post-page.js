  // Tab titles: "<what> \u2013 Realbooru", so tabs are told apart. Skipped while the Panic page is up.
  function setPageTitle() {
    if (!settings.siteTheme || PANIC.on) return;
    const q = new URLSearchParams(location.search);
    const page = q.get('page'), sub = q.get('s');
    const nice = (t) => String(t).replace(/_/g, ' ').trim();
    let t = '';
    if (FEED.on) t = 'For you';
    else if (page === 'favorites') t = 'Favorites';
    else if (page === 'post' && sub === 'view') {
      const ta = document.getElementById('tags');
      let tags = ta && ta.value ? ta.value.trim().split(/\s+/) : [...document.querySelectorAll('#tag-sidebar li:not(.tag-type-metadata) a[href*="tags="]')].map((a) => a.textContent);
      tags = tags.filter((x) => x && !/^(solo|1girl|1boy|male|female|male_only|female_only)$/.test(x)).slice(0, 3);
      const ct = document.querySelector('.rb-card-page .rb-card-title');
      const named = ct && !/^Post #\d+$/.test(ct.textContent.trim()) ? ct.textContent.trim() : '';
      t = named ? named + ' \u00b7 #' + (q.get('id') || '')
        : 'Post #' + (q.get('id') || '') + (tags.length ? ' \u00b7 ' + tags.map(nice).join(', ') : '');
    } else if (page === 'post' && sub === 'list') {
      const tags = (q.get('tags') || '').trim();
      const pg = Math.floor((parseInt(q.get('pid'), 10) || 0) / 42) + 1;
      t = (tags && tags !== 'all' ? nice(tags) + ' \u00b7 ' : '') + 'Posts' + (pg > 1 ? ' \u00b7 p' + pg : '');
    } else if (page === 'account') {
      t = { home: 'My account', profile: 'Profile', options: 'Options' }[sub] || 'Account';
    } else if (page) {
      t = page.charAt(0).toUpperCase() + page.slice(1) + (sub && sub !== 'list' && sub !== 'view' ? ' \u00b7 ' + sub : '');
    }
    if (t) document.title = t + ' \u2013 Realbooru';
  }

  function setSearchPlaceholder() {
    const b = document.querySelector('.searchBox');
    if (b && !b.placeholder) b.placeholder = 'Search tags\u2026';
  }

  function enhanceFavPage() {
    if (!settings.siteTheme || !isFavoritesPage()) return;
    const spans = [...document.querySelectorAll('span.thumb')].filter((s) => s.querySelector('a img'));
    if (!spans.length) return;

    let firstPass = false;
    let wrap = document.querySelector('.rb-fav-wrap');
    let grid = document.querySelector('.rb-fav-grid');
    if (!grid) {
      wrap = el('div', 'rb-fav-wrap rb-root');
      const name = (settings.displayName || '').trim() || 'gooner';
      const eyebrow = el('div', 'rb-fav-eyebrow', name + ' \u00b7 favorites');
      // Prefer synced cache for richer tag teasing; fall back to this page\u2019s titles.
      const items = (FAVS.items && FAVS.items.length)
        ? FAVS.items
        : spans.map((s) => readThumb(s));
      const total = FAVS.items.length || spans.length;
      const sassy = el('p', 'rb-fav-sassy');
      sassy.innerHTML = favSassyLine(items);
      const hero = el('div', 'rb-fav-hero');
      const hlw = el('div', 'rb-fav-hl-wrap');
      hlw.append(el('h1', 'rb-fav-hl', 'favorites.'), el('div', 'rb-fav-sub', 'Sorry, not sorry.'), sassy);
      const big = el('div', 'rb-fav-big', String(total));
      hero.append(big, hlw);
      requestAnimationFrame(() => countUp(big, total, 900));
      firstPass = true;
      grid = el('div', 'rb-fav-grid');
      wrap.append(eyebrow, hero, buildFavBar(grid, total), grid);
      spans[0].before(wrap);
    }

    spans.forEach((s, i) => {
      if (firstPass && i < 24 && !moOff()) { s.classList.add('rb-rise'); s.style.setProperty('--i', String(i)); }
      if (s.parentElement !== grid) grid.appendChild(s);
      s.querySelectorAll('br').forEach((b) => b.remove());
      // Text nodes between thumbs (site dumps newlines) — leave them, grid ignores them.
      const rm = [...s.querySelectorAll('a')].find((a) => /s=delete/.test((a.getAttribute('href') || '') + ' ' + (a.getAttribute('onclick') || '')));
      if (rm && !rm.classList.contains('rb-fav-remove')) {
        rm.classList.add('rb-fav-remove');
        rm.setAttribute('aria-label', 'Remove from favorites');
        rm.replaceChildren(iconNode('x', 12));
      }
      enhanceThumb(s);
    });
  }

  function syncPostFavBtn() {
    const b = document.querySelector('.rb-cact-fav');
    const id = (location.search.match(/[?&]id=(\d+)/) || [])[1];
    if (!b || !id) return;
    const on = isFav(id);
    b.classList.toggle('on', on);
    const l = b.querySelector('.rb-cact-label');
    const name = on ? 'Unfavorite' : 'Favorite';
    if (l) l.textContent = name;
    setTip(b, name);
  }

  // The site's own video gets the Viewer's player. It starts at 100%, not at the site's 5%. Its loop and the wait for a click stay.
  function enhancePostVideo() {
    const v = document.querySelector('.imageContainer video');
    if (!settings.siteTheme || !v || v.closest('.rb-vp')) return;
    v.volume = 1;
    let vol = 1;
    v.addEventListener('volumechange', () => { if (v.volume) vol = v.volume; });
    const wrap = dressVideo(v, () => { v.volume = vol; });
    wrap.classList.add('rb-vp-page', 'rb-root');
    v.controls = false;
    // Without the native controls the browser drops their keys, so a focused video answers to the Viewer's.
    v.tabIndex = 0;
    const { toggle, skip, mute } = wrap._vp;
    const keys = {
      ' ': toggle, k: toggle, m: mute, j: () => skip(-15), l: () => skip(15),
      arrowleft: () => skip(-5), arrowright: () => skip(5),
    };
    // The bar's buttons drop focus once clicked: hand it to the video, so the keys go on working.
    wrap.querySelectorAll('.rb-vp-btn, .rb-vp-track').forEach((b) => b.addEventListener('click', () => v.focus({ preventScroll: true })));
    v.addEventListener('keydown', (e) => {
      const fn = keys[e.key.toLowerCase()];
      if (!fn || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      e.stopPropagation();
      wrap._vp.wake();
      fn();
    });
  }

  function enhancePost() {
    const col = document.querySelector('.row > [class*="col-md-5"]');
    const id = (location.search.match(/[?&]id=(\d+)/) || [])[1];
    if (!settings.siteTheme || !col || !id || !document.getElementById('tagLink') ||
        document.querySelector('.rb-card-page')) return;
    const card = el('aside', 'rb-card rb-card-page rb-root');
    const sh = cardShell(card, id, '', null);
    fillCard(sh, parsePostDetails(document.documentElement.outerHTML));
    const vote = document.querySelector('#tagLink span[onclick*="post_vote"]');
    if (vote) sh.sub.append(' ', vote);

    // Favorite / Edit / Comment and their forms move from under the image into the card.
    const actions = el('div', 'rb-card-actions');
    let favBtn = null;
    const labels = { addFav: 'Favorite', edit_form: 'Edit', comment_form: 'Comment' };
    const cardIcon = { addFav: 'heart', edit_form: 'edit', comment_form: 'comment' };
    // Find the three links wherever the site put them, then drop the emptied row.
    // When the post is already favorited, the site swaps the add link for a "remove" link (s=delete) with no addFav.
    const delSel = 'a[href*="page=favorites"][href*="s=delete"][href*="id=' + id + '"]';
    let serverFav = null;
    [...document.querySelectorAll('a[onclick*="addFav"], a[onclick*="edit_form"], a[onclick*="comment_form"], ' + delSel)].forEach((a) => {
      const isDel = a.matches(delSel);
      const key = isDel ? 'addFav' : Object.keys(labels).find((k) => (a.getAttribute('onclick') || '').includes(k));
      if (!key) return;
      if (key === 'addFav') serverFav = isDel;
      const parent = a.parentElement;
      a.querySelectorAll('span').forEach((sp) => sp.replaceWith(...sp.childNodes));
      a.querySelectorAll('img').forEach((i) => i.replaceWith(iconNode(cardIcon[key], 15)));
      a.classList.add('rb-cact');
      a.removeAttribute('title');
      setTip(a, labels[key]);
      if (key === 'addFav') favBtn = a;
      a.appendChild(el('span', 'rb-cact-label', labels[key]));
      actions.appendChild(a);
      if (parent && parent.isConnected && !parent.closest('.rb-card-page') && !parent.querySelector('a, img')) parent.remove();
    });

    // Favorite is handled here (not by the site's addFav) so the button reflects and flips the real state.
    if (favBtn) {
      // The page is the truth: make the local cache agree with it before the button reads it.
      if (serverFav === true && !isFav(id)) {
        const cur = loadSiteFavs().items.filter((r) => String(r.id) !== id);
        cur.unshift({ id, thumb: null, tags: (document.getElementById('tags') || {}).value || '', video: false, rating: '' });
        saveFavCache(cur);
      }
      favBtn.removeAttribute('onclick');
      favBtn.setAttribute('href', '#');
      favBtn.classList.add('rb-cact-fav');
      favBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const im = document.querySelector('#image');
        toggleFavorite({ id, thumb: im && im.getAttribute('src'), tags: (document.getElementById('tags') || {}).value || '' })
          .then(syncPostFavBtn);
      });
      syncPostFavBtn();
    }
    // "Original" (full-size file link) moves into the action row.
    const orig = [...document.querySelectorAll('a')].find((a) => a.textContent.trim() === 'Original' && !a.closest('.rb-card-page'));
    if (orig) {
      const wrapper = orig.parentElement;
      orig.classList.add('rb-cact');
      orig.target = '_blank'; orig.rel = 'noopener'; orig.removeAttribute('title');
      setTip(orig, 'Original (full size)');
      orig.replaceChildren(iconNode('maximize', 15), el('span', 'rb-cact-label', 'Original'));
      actions.appendChild(orig);
      if (wrapper && wrapper.isConnected && !wrapper.querySelector('a')) wrapper.remove();
    }
    // The site's red notice bar is shown as a toast instead.
    const notice = document.getElementById('notice');
    if (notice) {
      new MutationObserver(() => {
        const t = notice.textContent.trim();
        if (!t) return;
        notice.textContent = '';
        showToast(t, /error|fail|already|must/i.test(t) ? 'error' : 'neutral');
      }).observe(notice, { childList: true, characterData: true, subtree: true });
    }

    // Report and Tag History are dropped from the post page.
    [...document.querySelectorAll('a')].filter((a) => ['Report', 'Tag History'].includes(a.textContent.trim()))
      .forEach((a) => a.remove());
    const forms = el('div', 'rb-card-forms');
    ['edit_form', 'comment_form'].forEach((fid) => {
      const f = document.getElementById(fid);
      if (f) forms.appendChild(f);
    });
    card.querySelector('.rb-card-body').prepend(actions, forms);
    col.replaceChildren(card);
    document.documentElement.classList.add('rb-has-card');
  }

