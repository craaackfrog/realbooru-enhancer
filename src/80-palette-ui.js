  /* ==========================================================================
   * command palette: DOM, rendering, keys
   * ======================================================================== */
  const MODE_CHIP = { '': '', '/': 'Search', '>': 'Commands', '*': 'Favorites' };

  function ensurePalette() {
    if (document.getElementById('rb-pal-backdrop')) return;

    const backdrop = el('div', 'rb-root ds-root ds-backdrop');
    backdrop.id = 'rb-pal-backdrop';
    backdrop.innerHTML = `
      <div id="rb-pal" class="ds-panel" role="dialog" aria-label="Command palette">
        <div class="ds-panel-head">
          <span class="rb-pal-mode" id="rb-pal-mode"></span>
          <input id="rb-pal-input" type="text" placeholder="Search, or type / &gt; * to pick a mode" autocomplete="off" spellcheck="false">
          <span class="ds-panel-chip" id="rb-pal-chip" hidden></span>
        </div>
        <div class="rb-pal-prefixes" id="rb-pal-prefixes">
          <button type="button" data-prefix="/"><b>/</b>Search</button>
          <button type="button" data-prefix="&gt;"><b>&gt;</b>Commands</button>
          <button type="button" data-prefix="*"><b>*</b>Favorites</button>
        </div>
        <div class="ds-panel-body">
          <div class="ds-list" id="rb-pal-list" role="listbox"></div>
          <div class="ds-detail" id="rb-pal-detail"></div>
        </div>
        <div class="ds-panel-foot"></div>
      </div>`;
    document.body.appendChild(backdrop);

    PAL.backdrop = backdrop;
    PAL.input = backdrop.querySelector('#rb-pal-input');
    PAL.list = backdrop.querySelector('#rb-pal-list');
    PAL.detail = backdrop.querySelector('#rb-pal-detail');
    PAL.chip = backdrop.querySelector('#rb-pal-chip');
    PAL.modeIco = backdrop.querySelector('#rb-pal-mode');
    PAL.foot = backdrop.querySelector('.ds-panel-foot');
    PAL.prefixRow = backdrop.querySelector('#rb-pal-prefixes');
    const head = backdrop.querySelector('.ds-panel-head');
    const back = el('button', 'rb-pal-back');
    back.type = 'button';
    back.setAttribute('aria-label', 'Back');
    back.appendChild(iconNode('back', 18));
    back.addEventListener('click', palBack);
    head.prepend(back);
    if (MOBILE) {
      PAL.input.placeholder = 'Search tags or jump to…';
      const x = el('button', 'rb-pal-x');
      x.type = 'button';
      x.setAttribute('aria-label', 'Close palette');
      x.appendChild(iconNode('x', 18));
      x.addEventListener('click', closePalette);
      head.appendChild(x);
    }

    // Auto-load more palette search results when the list is scrolled near the bottom.
    PAL.list.addEventListener('scroll', () => {
      if (!settings.infinitePalette) return;
      const remote = PAL.remote;
      if (!remote || !remote.results || remote.loadingMore || remote.hasMore === false) return;
      const max = Number(settings.infiniteMaxPages) || 0;
      if (max > 0 && (remote.loadedPages || 0) >= max) {
        remote.hasMore = false;
        return;
      }
      const el = PAL.list;
      if (el.scrollHeight - el.scrollTop - el.clientHeight > 180) return;
      remote.loadingMore = true;
      const nextPid = remote.nextPid || remote.results.length;
      fetchListPage(remote.key, nextPid).then((html) => {
        const extra = parseFavPage(html);
        if (extra.length) {
          remote.results = remote.results.concat(extra);
          remote.nextPid = nextPid + 50;
          remote.loadedPages = (remote.loadedPages || 0) + 1;
          remote.hasMore = extra.length >= 40 && !(max > 0 && remote.loadedPages >= max);
        } else {
          remote.hasMore = false;
        }
      }).catch(() => { remote.hasMore = false; }).finally(() => {
        remote.loadingMore = false;
        if (PAL.open) renderPalette(true);
      });
    });

    backdrop.addEventListener('mousedown', (e) => {
      if (e.target === backdrop) closePalette();
    });
    // Clicks in the list or detail pane keep focus in the input. Form fields there take the focus themselves.
    [PAL.list, PAL.detail].forEach((n) => n.addEventListener('mousedown', (e) => {
      if (e.target.closest('input, textarea, select, label')) return; // a slider gives the focus back when it is let go
      if (n === PAL.list || !e.target.closest('button')) e.preventDefault();
      focusPalInput();
    }));

    // In place, not renderPalette(): a new row would end the drag.
    PAL.list.addEventListener('input', (e) => {
      const index = [...PAL.list.querySelectorAll('.ds-row')].indexOf(e.target.closest('.ds-row'));
      if (index !== PAL.index) selectRow(index);
      const r = PAL.rows[index];
      store(r.range.key, Number(e.target.value));
      DS.setRange(e.target, settings[r.range.key]);
      renderDetail(r);
    });
    PAL.list.addEventListener('change', () => focusPalInput());

    // Esc inside a form field in the detail pane goes back to the search box.
    PAL.detail.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !e.target.matches('.rb-cf-in')) return;
      e.preventDefault();
      e.stopPropagation();
      focusPalInput();
    });

    PAL.input.addEventListener('input', () => {
      const v = PAL.input.value;
      // On its own, a prefix switches the mode from anywhere, also from the Settings page.
      if (PAL.mode ? /^[/>*]$/.test(v) : /^[/>*]/.test(v)) {
        PAL.mode = v.charAt(0);
        PAL.input.value = v.slice(1);
      }
      openMode(PAL.mode);
      if (MOBILE) palUndrill();
      renderPalette(false);
      scheduleRemote();
    });

    PAL.input.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      // With the Sky on screen, letters do not search: they spell Easter egg words instead.
      const cvs = PAL.detail.querySelector('canvas.rb-sky');
      if (cvs && cvs.isConnected && !PAL.input.value && !PAL.mode && /^[a-z ]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        SKY.typed = ((SKY.typed || '') + e.key.toLowerCase()).slice(-6);
        const hit = Object.keys(SKY_WORDS).find((w) => SKY.typed.endsWith(w));
        if (hit) { (SKY.queue || (SKY.queue = [])).push(SKY_WORDS[hit]); SKY.typed = ''; }
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        stepPalette(e.key === 'ArrowDown' ? 1 : -1);
      } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && canTurn(PAL.rows[PAL.index])) {
        e.preventDefault();
        PAL.rows[PAL.index].turn(e.key === 'ArrowRight' ? 1 : -1);
      } else if (e.key === 'PageDown' || e.key === 'PageUp') {
        e.preventDefault();
        for (let i = 0; i < 8; i++) stepPalette(e.key === 'PageDown' ? 1 : -1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        activatePalette(e.ctrlKey || e.metaKey);
      } else if ((e.key === 'p' || e.key === 'P') && e.ctrlKey) {
        e.preventDefault();
        const r = PAL.rows[PAL.index];
        const q = r && r.tag ? r.tag : parseQuery().text;
        if (q) {
          togglePin(q);
          renderPalette(true);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (SKY.closeFocus && SKY.closeFocus()) {
          // backed out of a focused star
        } else if (PAL.settingsView) {
          leaveSettingsView();
        } else if (PAL.input.value || PAL.mode) {
          PAL.input.value = '';
          openMode('');
          renderPalette(false);
        } else {
          closePalette();
        }
      } else if (e.key === 'Backspace' && !PAL.input.value) {
        if (PAL.settingsView) {
          e.preventDefault();
          leaveSettingsView();
        } else if (PAL.mode) {
          e.preventDefault();
          PAL.mode = '';
          renderPalette(false);
        }
      } else if (!PAL.mode && !PAL.input.value && (e.key === '/' || e.key === '>' || e.key === '*')) {
        e.preventDefault();
        openMode(e.key);
        renderPalette(false);
      }
    });

    PAL.prefixRow.querySelectorAll('button[data-prefix]').forEach((b) => {
      b.addEventListener('click', () => {
        openMode(b.dataset.prefix);
        PAL.input.value = '';
        focusPalInput();
        renderPalette(false);
      });
    });
  }

  // Mobile: Sky, Taste and Info open full-screen inside the sheet, with a Back button.
  function palDrilled() { return !!(MOBILE && PAL.backdrop && PAL.backdrop.querySelector('#rb-pal.drill')); }
  function palDrill(row) {
    const box = PAL.backdrop && PAL.backdrop.querySelector('#rb-pal');
    if (!box) return;
    box.classList.add('drill');
    PAL.input.readOnly = true; // keep the keyboard down while a pane is open
    PAL.input.blur();
    requestAnimationFrame(() => renderDetail(row));
    syncBack();
  }
  function palUndrill() {
    const box = PAL.backdrop && PAL.backdrop.querySelector('#rb-pal');
    if (!box || !box.classList.contains('drill')) return;
    box.classList.remove('drill');
    PAL.input.readOnly = false;
    PAL.detail.textContent = '';
    syncBack();
  }

  // How many times Back works before the palette is on its first page.
  function palDepth() {
    const pane = palDrilled() && PAL.settingsView !== 'cfont' ? 1 : 0;
    return pane + (PAL.settingsView ? PAL.trail.filter(([view]) => view).length : 0) + (PAL.mode || PAL.settingsView ? 1 : 0);
  }

  // The Back button: closes a pane, then a settings page, then leaves the mode.
  function palBack() {
    if (palDrilled() && PAL.settingsView !== 'cfont') { palUndrill(); return; }
    PAL.input.value = '';
    if (PAL.settingsView && PAL.trail.some(([view]) => view)) leaveSettingsView();
    else { openMode(''); renderPalette(false); }
    focusPalInput();
  }

  // Name + stylesheet URL form for a custom font. Saves, applies, then returns to the picker.
  function renderCustomFontForm(d, target) {
    d.appendChild(el('div', 'ds-detail-title', 'New font'));
    const note = document.createElement('div');
    note.className = 'rb-cf-note';
    note.textContent = 'The name must match the font family declared by the stylesheet.';
    d.appendChild(note);

    const form = document.createElement('form');
    form.className = 'rb-cf-form';
    form.noValidate = true;
    const field = (label, type, ph) => {
      const lab = document.createElement('label');
      lab.textContent = label;
      const inp = document.createElement('input');
      inp.className = 'rb-cf-in';
      inp.type = type;
      inp.placeholder = ph;
      inp.autocomplete = 'off';
      inp.spellcheck = false;
      lab.appendChild(inp);
      form.appendChild(lab);
      return inp;
    };
    const nameIn = field('Name', 'text', '');
    nameIn.maxLength = 40;
    const urlIn = field('Stylesheet URL', 'url', 'https://');
    const err = document.createElement('div');
    err.className = 'rb-cf-err';
    err.setAttribute('role', 'alert');
    const go = document.createElement('button');
    go.type = 'submit';
    go.className = 'rb-btn';
    go.textContent = 'Add font';
    form.append(err, go);
    d.appendChild(form);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = nameIn.value.trim();
      const url = urlIn.value.trim();
      if (!CF_NAME_RE.test(name)) { err.textContent = 'Use 1 to 40 letters, digits, spaces, _ or -.'; nameIn.focus(); return; }
      if (!CF_URL_RE.test(url)) { err.textContent = 'The URL must start with https:// and contain no spaces.'; urlIn.focus(); return; }
      if (CUSTOM_FONTS.some((f) => f.name === name)) { err.textContent = 'A custom font has that name already.'; nameIn.focus(); return; }
      if (CUSTOM_FONTS.length >= 20) { err.textContent = 'The limit is 20 custom fonts. Remove one first.'; return; }
      CUSTOM_FONTS = [...CUSTOM_FONTS, { name, url }];
      persistCustomFonts();
      loadCustomFonts();
      palUndrill();
      save(target === 'logo' ? 'logoFont' : 'fontFamily', 'custom:' + name);
      leaveSettingsView();
    });
    nameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); urlIn.focus(); } });
    if (!MOBILE) nameIn.focus();
  }

  // Leaves any settings page for the list of a mode.
  function openMode(mode) {
    PAL.mode = mode;
    PAL.settingsView = null;
    PAL.trail = [];
  }

  // Left and right change the selected value. Once there is text they move the cursor.
  function canTurn(r) { return !!(r && r.turn && !PAL.input.value); }

  // What Enter does on a row, for the footer.
  function enterLabel(r) {
    if (r && r.kind === 'const') return 'Go there';
    if (r && (r.kind === 'sky' || r.kind === 'taste')) return r.kind === 'sky' ? 'Open' : '';
    if (!r) return !PAL.mode || PAL.mode === '/' ? 'Search' : '';
    if (r.kind === 'post' || r.kind === 'fav') return 'Open in viewer';
    if (r.kind === 'suggest') return 'Complete';
    if (r.kind === 'link') return 'Search';
    if (r.kind !== 'cmd' || r.range) return '';
    if (typeof r.toggle === 'boolean') return 'Toggle';
    if (r.turn) return 'Next';
    if (r.chevron) return 'Open';
    if (String(r.id).startsWith('back')) return 'Back';
    return PAL.settingsView ? 'Select' : 'Run';
  }

  function renderFoot(row) {
    const left = [[['\u2191', '\u2193'], 'Move']], label = enterLabel(row);
    if (canTurn(row)) left.push([['\u2190', '\u2192'], 'Change']);
    if (label) left.push([['Enter'], label]);
    DS.footer(PAL.foot, left, [[['Esc'], PAL.settingsView ? 'Back' : PAL.input.value || PAL.mode ? 'Clear' : 'Close']]);
  }

  function renderDetail(row) {
    renderFoot(row);
    const d = PAL.detail;
    d.textContent = '';
    d.classList.remove('rb-pal-detail-sky');
    const inSky = PAL.settingsView === 'sky';
    if (!row && !inSky) {
      d.appendChild(el('div', 'ds-detail-title', 'Command palette'));
      return;
    }

    if (row && row.kind === 'sky' && !MOBILE) { renderSkySummary(d); return; }
    if (!inSky && row.kind === 'form') { renderCustomFontForm(d, row.target); return; }
    if (!inSky && row.kind === 'info') { renderInfoPane(d); return; }
    if (!inSky && row.kind === 'data') { renderDataPane(d); return; }
    if (inSky || row.kind === 'sky') {
      try { renderSkyPane(d); } catch (e) {
        console.error('[Realbooru Enhancer] Sky:', e);
        { const h = el('div', 'rb-sky-hint', 'Sky error: ' + (e && e.message ? e.message : e) + '\n' + String(e && e.stack || '').split('\n').slice(1, 6).map(stackLine).join('\n')); h.style.whiteSpace = 'pre-wrap'; d.appendChild(h); }
      }
      return;
    }
    if (row.kind === 'taste') { renderTastePane(d); return; }

    if (row.kind === 'post' || row.kind === 'fav') {
      const it = row.item || row.rec;
      if (it.thumb) {
        const img = el('img', 'rb-detail-thumb');
        img.alt = '';
        img.src = it.thumb;
        d.appendChild(img);
      }
      d.appendChild(el('div', 'ds-detail-title', 'Post #' + it.id));
      d.appendChild(el('div', 'rb-pal-detail-sub',
        (it.video ? 'Video' : 'Image') + (isFav(it.id) ? ' · favorited' : '')));
      // The listing's title splits multi-word tags, so the real list comes from the post page.
      const tagsHost = el('div', 'rb-pal-tags');
      tagsHost.appendChild(el('div', 'rb-card-empty', 'Loading tags…'));
      d.appendChild(tagsHost);
      if (it.id) {
        fetchPostDetails(it.id)
          .then((det) => { if (tagsHost.isConnected) renderTagGroups(tagsHost, det.tags); })
          .catch(() => { if (tagsHost.isConnected) tagsHost.replaceChildren(el('div', 'rb-card-empty', 'Could not load tags.')); });
      }

      const actions = el('div', 'ds-detail-actions');
      const open = el('button', 'rb-btn', 'Open in viewer');
      open.type = 'button';
      open.addEventListener('click', () => activatePalette());
      const fav = el('button', 'rb-btn rb-btn-ghost', isFav(it.id) ? 'Unfavorite' : 'Favorite');
      fav.type = 'button';
      fav.addEventListener('click', () => {
        toggleFavorite(it).then(() => renderPalette(true));
      });
      actions.append(open, fav);
      d.appendChild(actions);
      return;
    }

    d.appendChild(el('div', 'ds-detail-title', row.title || ''));
    if (row.kind === 'cmd') {
      d.appendChild(el('p', null, row.detail || row.sub || ''));
      if (row.fam) d.appendChild(pvFont(row.fam, row.famW || 700, PAL.settingsView === 'logo'));
      else if (row.preview) d.appendChild(PREVIEWS[row.preview]());
      return;
    }
    if (row.sub) d.appendChild(el('div', 'rb-pal-detail-sub', row.sub));
    if (row.detail) d.appendChild(el('div', 'rb-pal-detail-body', row.detail));
    if (row.kind === 'link' && row.tag) {
      const bar = el('div', 'ds-detail-actions');
      const site = el('button', 'rb-btn rb-btn-ghost', 'Open on site');
      site.type = 'button';
      site.addEventListener('click', () => openSearch(row.tag, true));
      bar.append(site);

      d.appendChild(bar);
    }

  }

  function renderPalette(keepIndex) {
    ensurePalette();
    const { prefix, text } = parseQuery();

    let chipLabel = MODE_CHIP[prefix] || '';
    if (PAL.settingsView) chipLabel = VIEW_NAMES[PAL.settingsView];
    PAL.chip.textContent = chipLabel;
    PAL.chip.hidden = !chipLabel;
    if (chipLabel && chipLabel !== PAL.lastChip) retrig(PAL.chip, 'rb-morph', 500);
    PAL.lastChip = chipLabel;

    PAL.prefixRow.hidden = !!(prefix || PAL.settingsView);
    PAL.backdrop.querySelector('#rb-pal').classList.toggle('inner', PAL.prefixRow.hidden);
    PAL.backdrop.querySelector('#rb-pal').classList.toggle('sky', PAL.settingsView === 'sky');
    PAL.prefixRow.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('on', b.dataset.prefix === prefix);
    });

    const icoName = PAL.settingsView === 'sky' ? 'constellation' : PAL.settingsView ? 'settings' : prefix === '>' ? 'cmd' : prefix === '*' ? 'heart' : 'search';
    PAL.modeIco.replaceChildren(iconNode(icoName, 18));
    if (PAL.lastIco && PAL.lastIco !== icoName) retrig(PAL.modeIco, 'rb-morph', 500);
    PAL.lastIco = icoName;

    const built = buildRows();
    PAL.rows = built.filter((r) => r.kind !== 'hdr' && r.kind !== 'empty');
    if (!keepIndex) PAL.index = 0;
    PAL.index = Math.min(PAL.index, Math.max(0, PAL.rows.length - 1));

    const modeKey = prefix + '|' + (PAL.settingsView || '');
    const stag = modeKey !== PAL.lastMode && !moOff();
    PAL.lastMode = modeKey;
    const list = PAL.list, scroll = keepIndex ? list.scrollTop : 0;
    const hl = list.querySelector('.ds-hl'); // kept, so it slides from the row where it was
    list.textContent = '';
    if (hl) list.appendChild(hl);
    if (!built.length) {
      list.appendChild(el('div', 'rb-pal-empty', 'Nothing here.'));
      renderDetail(null);
      return;
    }

    let selectable = -1;
    built.forEach((r) => {
      if (r.kind === 'hdr') {
        list.appendChild(el('div', 'ds-section', r.title));
        return;
      }
      if (r.kind === 'empty') {
        list.appendChild(el('div', 'rb-pal-empty', r.title));
        return;
      }
      selectable += 1;
      const idx = selectable;
      const row = el('div', 'ds-row' + (idx === PAL.index ? ' sel' : '') + (r.armed ? ' armed' : ''));
      row.setAttribute('role', 'option');
      if (stag && idx < 9) { row.classList.add('rb-stag'); row.style.setProperty('--i', String(idx)); }

      const ico = el('div', 'ds-row-ico' + (r.thumb ? ' thumb' : ''));
      if (r.thumb) {
        const img = el('img');
        img.alt = '';
        img.loading = 'lazy';
        img.src = r.thumb;
        ico.appendChild(img);
      } else {
        ico.appendChild(iconNode(r.ico || 'search', 16));
        if (r.tint) ico.style.color = 'color-mix(in srgb, ' + r.tint + ' 80%, #fff)';
        if (r.dashed) ico.classList.add('rb-sky-new');
      }

      const txt = el('div', 'ds-row-txt');
      const tt = el('div', 'ds-row-title', r.title);
      if (r.fam) { tt.style.setProperty('font-family', r.fam, 'important'); if (r.famW) tt.style.fontWeight = String(r.famW); }
      txt.appendChild(tt);
      if (r.sub) txt.appendChild(el('div', 'ds-row-sub', r.sub));
      row.append(ico, txt);

      row.appendChild(rowControl(r));
      row.addEventListener('mousemove', (e) => {
        // Touch opens the detail on a tap. A row that slides under a still pointer is not a hover, and a drag keeps its row.
        if (MOBILE || e.buttons || idx === PAL.index || (!e.movementX && !e.movementY)) return;
        selectRow(idx);
      });
      row.addEventListener('click', (e) => {
        if (idx !== PAL.index) selectRow(idx);
        if (MOBILE && ['sky', 'taste', 'info', 'data', 'form'].includes(r.kind)) { palDrill(r); return; }
        const option = e.target.closest('[data-i]');
        if (option) r.pick(Number(option.dataset.i));
        else if (!r.turn) activatePalette(); // a click beside a slider or a segment only selects the row
      });
      list.appendChild(row);
    });

    placeHl();
    list.scrollTop = scroll;
    if (!MOBILE || palDrilled()) renderDetail(PAL.rows[PAL.index] || null);
    syncBack();
  }

  // The one control of a row. A changed switch or segment starts at its old value and slides.
  function rowControl(r) {
    const end = el('span', 'ds-row-end');
    const slide = (value, show) => {
      const was = PAL.shown[r.id];
      PAL.shown[r.id] = value;
      if (was === undefined || was === value || moOff()) { show(value); return; }
      show(was);
      requestAnimationFrame(() => requestAnimationFrame(() => show(value)));
    };
    if (typeof r.toggle === 'boolean') {
      const sw = end.appendChild(el('span', 'ds-switch'));
      sw.setAttribute('role', 'switch');
      sw.setAttribute('aria-label', r.title);
      sw.appendChild(el('i'));
      slide(r.toggle, (on) => sw.setAttribute('aria-checked', on ? 'true' : 'false'));
    } else if (r.range) {
      end.appendChild(DS.range(r.title, r.range, settings[r.range.key]));
    } else if (r.seg) {
      const seg = end.appendChild(el('span', 'ds-seg'));
      seg.setAttribute('role', 'group');
      seg.setAttribute('aria-label', r.title);
      seg.style.setProperty('--n', String(r.seg.labels.length));
      seg.appendChild(el('i'));
      const all = r.seg.labels.map((label, i) => {
        const b = seg.appendChild(el('button', null, label));
        b.type = 'button';
        b.tabIndex = -1;
        b.dataset.i = i;
        return b;
      });
      slide(r.seg.index, (at) => all.forEach((b, i) => b.setAttribute('aria-pressed', i === at ? 'true' : 'false')));
    } else if (r.swatches) {
      r.swatches.forEach(([hex, name], i) => {
        const b = end.appendChild(el('button', 'ds-swatch'));
        b.type = 'button';
        b.tabIndex = -1;
        b.dataset.i = i;
        b.style.setProperty('--swatch', hex);
        b.setAttribute('aria-pressed', settings.accentColor.toLowerCase() === hex.toLowerCase() ? 'true' : 'false');
        setTip(b, name);
      });
    } else if (r.chevron) {
      end.appendChild(iconNode('chevron', 14));
    }
    return end;
  }

  // One highlight that slides between rows instead of each row lighting up on its own.
  function placeHl() {
    const sel = PAL.list.querySelector('.ds-row.sel');
    let hl = PAL.list.querySelector('.ds-hl');
    if (!sel) { if (hl) hl.remove(); return; }
    const top = 'translateY(' + sel.offsetTop + 'px)';
    if (!hl) { // placed before it enters the page, or it would slide down from the top
      hl = el('div', 'ds-hl');
      hl.style.transform = top;
      PAL.list.insertBefore(hl, PAL.list.firstChild);
    }
    hl.style.transform = top;
  }

  function selectRow(index, scroll) {
    PAL.index = index;
    const r = PAL.rows[index];
    // Moving away takes the second press of "Reset settings" back.
    if (PAL.armed && (!r || r.id !== PAL.armed)) { PAL.armed = null; renderPalette(true); }
    const nodes = PAL.list.querySelectorAll('.ds-row');
    nodes.forEach((n, i) => { n.classList.toggle('sel', i === index); n.setAttribute('aria-selected', i === index ? 'true' : 'false'); });
    placeHl();
    if (scroll && nodes[index]) nodes[index].scrollIntoView({ block: 'nearest' });
    // The Sky keeps running while you move through its list.
    if (PAL.settingsView === 'sky' && PAL.detail.querySelector('canvas.rb-sky')) { renderFoot(r); if (r) SKY.point(r.members); return; }
    if (!MOBILE || palDrilled()) renderDetail(r || null);
  }

  function stepPalette(dir) {
    if (PAL.rows.length) selectRow((PAL.index + dir + PAL.rows.length) % PAL.rows.length, true);
  }

  // Puts a query in the palette input and loads its results here.
  function loadQueryInPalette(q) {
    const query = queryTokens(q).join(' ');
    if (!query) return;
    pushSearchHistory(query);
    if (!PAL.open) openPalette();
    // Out of the Sky, Taste or a settings page: they would stay in front of the results.
    openMode('');
    if (MOBILE) palUndrill();
    PAL.input.value = query;
    PAL.index = 0;
    renderPalette(false);
    scheduleRemote();
    focusPalInput();
  }

  // A tapped tag opens where Settings says. On the page, the viewer stays open for the way back.
  function openTag(q) {
    if (settings[MOBILE ? 'tagsPhone' : 'tagsDesktop'] === 'page') { openSearch(q, true); return; }
    closeViewer();
    loadQueryInPalette(q);
  }

  // Enter loads the search here. navigate = true (Ctrl+Enter) opens it on the site, same tab.
  function openSearch(q, navigate) {
    const query = queryTokens(q).join(' ');
    if (!query) return;
    if (navigate) {
      pushSearchHistory(query);
      location.href = tagSearchUrl(query);
      return;
    }
    loadQueryInPalette(query);
  }

  function activatePalette(navigate) {
    const r = PAL.rows[PAL.index];
    if (!r) {
      // Command and favorites modes never run a search on Enter with no match.
      if (PAL.mode === '>' || PAL.mode === '*') return;
      const { text } = parseQuery();
      openSearch(text, navigate);
      return;
    }
    if (r.kind === 'cmd' && r.run) {
      r.run();
      if (PAL.open) renderPalette(true);
      return;
    }
    if (r.kind === 'sky') { if (!MOBILE) openSkyView(); return; }
    if (r.kind === 'const') { SKY.fly(r.members); return; }
    if (r.kind === 'taste' || r.kind === 'info' || r.kind === 'data' || r.kind === 'form') return;
    if (r.kind === 'suggest') {
      applySuggestion(r.value);
      return;
    }
    if (r.kind === 'post' || r.kind === 'fav') {
      // Open the viewer over the same kind of list the user is looking at.
      const same = PAL.rows.filter((x) => x.kind === r.kind);
      const items = same.map((x) => (x.kind === 'post' ? x.item : x.rec));
      const idx = same.indexOf(r);
      // When these rows came from a palette tag search, continue that query.
      let queryCtx = null;
      const remote = PAL.remote;
      if (remote && remote.key && remote.results && r.kind === 'fav') {
        queryCtx = {
          tags: remote.key,
          nextPid: remote.nextPid || remote.results.length,
          hasMore: remote.hasMore !== false,
          loading: false,
          loadedPages: remote.loadedPages || 0,
        };
      }
      closePalette();
      openViewer(items, idx, true, queryCtx);
      return;
    }
    if (r.href) {
      openSearch(r.tag || r.title, navigate);
    }
  }

  /* ---------- pinned searches ---------- */
  const PIN_KEY = 'rb_search_pins';

  function getPins() {
    try {
      const v = jparse(getPref(PIN_KEY, '[]'));
      return Array.isArray(v) ? v.map(String) : [];
    } catch (e) { return []; }
  }

  // Returns true when the search is now pinned.
  function togglePin(q) {
    const query = queryTokens(q).join(' ');
    if (!query) return false;
    const pins = getPins();
    const i = pins.indexOf(query);
    if (i >= 0) pins.splice(i, 1);
    else pins.unshift(query);
    try { setPref(PIN_KEY, jstr(pins.slice(0, 30))); } catch (e) { /* storage unavailable */ }
    return i < 0;
  }

  function pinnedRows(filter) {
    const q = (filter || '').toLowerCase();
    return getPins()
      .filter((t) => !q || t.toLowerCase().includes(q))
      .map((t) => ({
        kind: 'link', title: t, tag: t, sub: 'Pinned search', ico: 'search',
        href: tagSearchUrl(t),
      }));
  }

  // Reopening restores the last mode, query, settings panel and selection.
  function openPalette() {
    ensurePalette();
    if (PAL.open) return;
    if (typeof closeShakePreview === 'function') closeShakePreview({ silent: true });
    PAL.open = true;
    sfx('palOpen');
    PAL.backdrop.classList.add('open');
    renderPalette(true);
    focusPalette();
  }

  // On phones only a tap on the field focuses it: any focus from code can open the keyboard.
  function focusPalInput() { if (PAL.input && !MOBILE) PAL.input.focus(); }

  // Focus is set now and again after the overlay has painted, so the first key lands in the input.
  function focusPalette() {
    if (MOBILE) return;
    const place = () => {
      if (!PAL.open || !PAL.input) return;
      focusPalInput();
      const n = PAL.input.value.length;
      try { PAL.input.setSelectionRange(n, n); } catch (e) { /* not focusable yet */ }
    };
    place();
    requestAnimationFrame(place);
    [50, 150, 300].forEach((ms) => setTimeout(place, ms));
  }

  function closePalette() {
    PAL.lastMode = undefined;
    if (!PAL.open) return;
    PAL.open = false;
    PAL.armed = null;
    if (MOBILE) palUndrill();
    sfx('palClose');
    if (PAL.backdrop) PAL.backdrop.classList.remove('open');
    if (PAL.input) PAL.input.blur();
    syncBack();
  }

