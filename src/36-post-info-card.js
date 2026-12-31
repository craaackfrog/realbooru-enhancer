  /* ---------- Post info card (O) ---------- */
  const TAG_GROUPS = [
    ['model', 'Model'], ['artist', 'Artist'], ['copyright', 'Copyright'],
    ['character', 'Character'], ['meta', 'Meta'], ['general', 'General'],
  ];
  const DETAILS = new Map();

  function tagTypeOf(a) {
    if (a.classList.contains('model')) return 'model';
    for (const t of ['artist', 'copyright', 'character']) if (a.classList.contains(t)) return t;
    if (a.classList.contains('metadata')) return 'meta';
    const m = (a.className || '').match(/tag-type-([a-z]+)/);
    if (!m) return 'general';
    return m[1] === 'metadata' || m[1] === 'tagme' ? 'meta' : m[1];
  }

  function parsePostDetails(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const out = { tags: [], comments: [], by: '', date: '', score: '', title: '' };
    const h6 = doc.querySelector('#tagLink h6');
    if (h6) out.title = h6.textContent.replace(/\s+/g, ' ').trim();
    const seen = new Set();
    doc.querySelectorAll('a.model, a.artist, a.copyright, a.character, a.metadata, a[class*="tag-type-"]').forEach((a) => {
      const m = (a.getAttribute('href') || '').match(/[?&]tags=([^&]+)/);
      if (!m) return;
      const name = decodeURIComponent(m[1].replace(/\+/g, ' '));
      if (seen.has(name)) return;
      seen.add(name);
      out.tags.push({ name, type: tagTypeOf(a) });
    });
    const tl = doc.querySelector('#tagLink');
    if (tl) {
      const txt = tl.textContent.replace(/\s+/g, ' ');
      const d = txt.match(/Posted at (.+?) by (\S+)/);
      if (d) { out.date = d[1].trim(); out.by = d[2].trim(); }
      const pl = tl.querySelector('a[href*="s=profile"]');
      if (pl) out.profile = new URL(pl.getAttribute('href'), location.origin).href;
      const sc = tl.querySelector('[id^="psc"]');
      if (sc) out.score = sc.textContent.trim();
    }
    doc.querySelectorAll('.userComment').forEach((c) => {
      const head = c.firstElementChild;
      const author = head && head.querySelector('a') ? head.querySelector('a').textContent.trim() : 'anonymous';
      const meta = (c.querySelector('b') || {}).textContent || '';
      const dm = meta.match(/Posted on (\S+ \S+)/);
      const sm = meta.match(/Score:\s*(-?\d+)/);
      const body = c.querySelector('div[style*="font-size: .8em"]');
      out.comments.push({
        author, date: dm ? dm[1] : '', score: sm ? sm[1] : '',
        text: body ? body.textContent.trim() : '',
      });
    });
    return out;
  }

  function fetchPostDetails(id) {
    if (DETAILS.has(id)) return DETAILS.get(id);
    const pr = fetch(postPageUrl(id), { credentials: 'include' })
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(parsePostDetails);
    pr.catch(() => DETAILS.delete(id));
    DETAILS.set(id, pr);
    if (DETAILS.size > 60) DETAILS.delete(DETAILS.keys().next().value);
    return pr;
  }

  // With the details card open the media shrinks to the space left of it instead of sitting under it.
  function fitInfo() {
    const b = VIEW.backdrop, w = VIEW.stage;
    if (!b || !w || !VIEW.info || !b.classList.contains('rb-info-open') || MOBILE) return;
    const gap = parseFloat(getComputedStyle(VIEW.info).right) || 16;
    const cardW = VIEW.info.offsetWidth;
    const ww = w.offsetWidth;
    if (!ww) return;
    const s = Math.min(1, (window.innerWidth - cardW - gap * 4) / ww);
    w.style.setProperty('--rb-info-s', Math.max(0.3, s).toFixed(4));
    w.style.setProperty('--rb-info-dx', (-(cardW + gap * 2) / 2).toFixed(1) + 'px');
  }

  function toggleInfo() {
    if (!VIEW.info) return;
    const on = !VIEW.backdrop.classList.contains('rb-info-open');
    VIEW.backdrop.classList.toggle('rb-info-open', on);
    if (on) fitInfo();
    VIEW.info.setAttribute('aria-hidden', on ? 'false' : 'true');
    if (on) renderInfo();
    syncBack();
  }

