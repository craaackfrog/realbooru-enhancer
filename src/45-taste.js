  // Groups of starred tags joined by links (two or more stars).
  function constellations() {
    const names = starTags();
    const p = new Map(names.map((n) => [n, n]));
    const find = (n) => { while (p.get(n) !== n) n = p.get(n); return n; };
    starLinks().forEach((k) => {
      const [a, b] = k.split('|');
      if (p.has(a) && p.has(b)) p.set(find(a), find(b));
    });
    const groups = new Map();
    names.forEach((n) => { const r = find(n); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(n); });
    return [...groups.values()].filter((g) => g.length > 1);
  }
  function constellationCount() { return constellations().length; }

  // Tags that describe the file, not the taste.
  const TASTE_SKIP = new Set(['webm', 'mp4', 'animated', 'video', 'sound', 'tagme', 'highres', 'absurdres']);

  // One tag in plain numbers, with a line of attitude.
  function tagInsight(tag) {
    const key = canonTag(tag);
    const total = FAVS.items.length;
    const have = FAVS.items.filter((r) => favTagList(r).includes(key));
    const n = have.length;
    const pct = total ? Math.round((n / total) * 100) : 0;
    const co = new Map();
    have.forEach((r) => favTagList(r).forEach((t) => { if (t !== key && !TASTE_SKIP.has(t)) co.set(t, (co.get(t) || 0) + 1); }));
    const best = [...co].sort((a, b) => b[1] - a[1])[0];
    const pick = (arr) => arr[hashStr(key) % arr.length];
    let line;
    if (!n) line = pick(['Starred, never favorited. All talk.', 'A star with no favorites yet. Aspirational.']);
    else if (n === 1) line = pick(['One favorite. A fling, not a relationship.', 'Just the one. Playing it cool.']);
    else if (pct >= 25) line = pick([pct + "% of everything you've saved. This isn't a preference, it's a personality.", pct + '% of your collection. The data would like a word.']);
    else if (pct >= 10) line = pick([n + ' favorites, ' + pct + '%. Consistent. We noticed.', pct + '% of your collection. A pattern, officially.']);
    else line = pick([n + ' favorites, ' + pct + "% of the pile. Niche, but you're loyal.", n + ' favorites. A quiet little obsession.']);
    if (best && n >= 3 && best[1] / n >= 0.6) line += ' Usually seen with ' + best[0].replace(/_/g, ' ') + '.';
    return { n, total, pct, line };
  }

  // Insights you dismissed stay dismissed. Keys name the thing, such as add:tag or link:a|b.
  const INS_OFF_KEY = 'rb_insight_off';
  function insOff() {
    try { const m = jparse(GM_getValue(INS_OFF_KEY, '{}')); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; } catch (e) { return {}; }
  }
  function insDismiss(key) { const m = insOff(); m[key] = 1; GM_setValue(INS_OFF_KEY, jstr(m)); cloudTouch(); }
  function insRestore(key) { const m = insOff(); delete m[key]; GM_setValue(INS_OFF_KEY, jstr(m)); cloudTouch(); }
  function insReset() { cloudWipe([INS_OFF_KEY]); GM_deleteValue(INS_OFF_KEY); }

  // The favorite's own date, kept from the day you favorite it. Older favorites have no date, so dates start filling in from now.
  const FAVAT_KEY = 'rb_fav_at';
  function favAtMap() {
    try { const m = jparse(GM_getValue(FAVAT_KEY, '{}')); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; } catch (e) { return {}; }
  }
  function setFavAt(id, t) {
    const m = favAtMap();
    if (t) m[id] = t; else delete m[id];
    const ks = Object.keys(m);
    if (ks.length > 6000) ks.slice(0, ks.length - 6000).forEach((k) => delete m[k]);
    GM_setValue(FAVAT_KEY, jstr(m));
  }

  // When you favorite, from the log: streaks, one-hour bursts, night owl and weekend share.
  function favStats() {
    const log = favLog().sort((a, b) => a - b);
    const out = { n: log.length, streak: 0, burst: null, night: 0, weekend: 0 };
    if (log.length < 10) return out;
    const days = [...new Set(log.map((t) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 86400000)))].sort((a, b) => a - b);
    let run = 1;
    out.streak = 1;
    for (let i = 1; i < days.length; i++) { run = days[i] === days[i - 1] + 1 ? run + 1 : 1; if (run > out.streak) out.streak = run; }
    let lo = 0;
    log.forEach((t, hi) => {
      while (t - log[lo] > 3600000) lo++;
      if (hi - lo + 1 >= 8 && (!out.burst || hi - lo + 1 > out.burst.n)) out.burst = { n: hi - lo + 1, t: log[lo] };
    });
    out.night = log.filter((t) => new Date(t).getHours() < 5).length / log.length;
    out.weekend = log.filter((t) => [0, 6].includes(new Date(t).getDay())).length / log.length;
    return out;
  }
  // One-liners drawn from your habits instead of your tags.
  function patternLines() {
    const st = favStats(), L = [];
    if (st.n >= 15 && st.night >= 0.35) L.push('Most of your favoriting happens after midnight. Sleep is optional, apparently.');
    if (st.burst) L.push('One hour, ' + st.burst.n + ' favorites. Pace yourself.');
    if (st.streak >= 5) L.push(st.streak + ' days in a row. Dedication.');
    if (st.n >= 20 && st.weekend >= 0.5) L.push('A weekend hobby, mostly. Weekdays are for pretending.');
    return L;
  }

  // Everything the Taste pane can say, ranked. kind: verdict | insight | fact (pool only) | suggest (on request).
  function buildInsights(items) {
    const off = insOff();
    const N = items.length;
    const lists = items.map((r) => new Set(favTagList(r).filter((t) => !TASTE_SKIP.has(t))));
    const counts = new Map();
    lists.forEach((s) => s.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));
    const stars = new Set(starTags());
    const nice = (t) => t.replace(/_/g, ' ');
    const pct = (n, of) => (of ? Math.round((n / of) * 100) : 0);
    const say = (key, arr) => arr[hashStr(key) % arr.length];
    const share = (arr, t) => arr.filter((s) => s.has(t)).length / (arr.length || 1);
    const search = (t) => ({ label: 'Search', run: () => loadQueryInPalette(t) });
    const addStar = (t) => (stars.has(t) ? null : { label: 'Add to Sky', run: () => toggleStarTag(t) });
    const out = [];
    const put = (pr, kind, key, text, action) => { if (!off[key]) out.push({ pr, kind, key, text, action: action || null }); };
    const floor = Math.max(3, Math.ceil(N * 0.06));

    // Monthly verdict: this month's favorites against the rest (or the newest few when the dates are still thin).
    const now = new Date();
    const mkey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const at = favAtMap(), startM = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    let cur = items.map((r, i) => i).filter((i) => at[items[i].id] >= startM), label = 'This month';
    if (cur.length < 8) { const R = Math.min(30, Math.floor(N / 3)); cur = R >= 8 ? items.slice(0, R).map((r, i) => i) : []; label = 'Lately'; }
    if (cur.length >= 8 && N - cur.length >= 8) {
      const inCur = new Set(cur), cl = cur.map((i) => lists[i]), bl = lists.filter((s, i) => !inCur.has(i));
      const vC = cur.filter((i) => items[i].video).length / cl.length;
      const vB = items.filter((r, i) => !inCur.has(i) && r.video).length / bl.length;
      const conc = (arr) => {
        const c = new Map();
        let tot = 0;
        arr.forEach((s) => s.forEach((t) => { c.set(t, (c.get(t) || 0) + 1); tot++; }));
        return tot ? [...c.values()].sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0) / tot : 0;
      };
      const parts = [];
      if (vC - vB >= 0.1) parts.push('more video'); else if (vB - vC >= 0.1) parts.push('less video');
      const cC = conc(cl), cB = conc(bl);
      if (cC - cB >= 0.06) parts.push('more focused'); else if (cB - cC >= 0.06) parts.push('more varied');
      const fresh = [...new Set(cl.flatMap((s) => [...s]))]
        .map((t) => ({ t, a: share(cl, t), b: share(bl, t), n: cl.filter((s) => s.has(t)).length }))
        .filter((x) => x.n >= 3 && x.a - x.b >= 0.2 && x.b < x.a * 0.5).sort((x, y) => (y.a - y.b) - (x.a - x.b))[0];
      if (fresh) parts.push('one new obsession: ' + nice(fresh.t));
      put(0, 'verdict', 'verdict:' + mkey + (label === 'Lately' ? '-l' : ''), label + ': ' + (parts.length ? parts.join(', ') : 'steady, nothing new') + '.', fresh ? addStar(fresh.t) : null);
    }

    // Tags worth a star.
    [...counts].filter(([t, n]) => !stars.has(t) && n >= floor).sort((a, b) => b[1] - a[1]).slice(0, 2).forEach(([t, n]) => {
      put(3, 'insight', 'add:' + t, 'You have ' + n + ' favorites tagged ' + nice(t) + ' (' + pct(n, N) + '%). ' + say(t, ['Add it to the Sky?', 'The data has questions.', 'Might as well make it official.']), addStar(t));
    });

    // Starred tags that keep turning up together.
    const links = new Set(starLinks()), cuts = new Set(starCuts()), co = new Map();
    lists.forEach((set) => {
      const have = [...set].filter((t) => stars.has(t)).sort();
      for (let a = 0; a < have.length; a++) for (let b = a + 1; b < have.length; b++) { const k = have[a] + '|' + have[b]; co.set(k, (co.get(k) || 0) + 1); }
    });
    const pair = [...co].filter(([k, n]) => !links.has(k) && !cuts.has(k) && n >= 2).sort((a, b) => b[1] - a[1])[0];
    if (pair) {
      const [a, b] = pair[0].split('|');
      put(3, 'insight', 'link:' + pair[0], nice(a) + ' and ' + nice(b) + ' showed up together in ' + pair[1] + ' favorites. Link them in the Sky?',
        { label: 'Link', run: () => { toggleStarLink(a, b); document.dispatchEvent(new CustomEvent('rb-stars')); } });
    }
    if (N >= 20) {
      const lone = [...stars].find((t) => (counts.get(t) || 0) <= 1 && !TASTE_SKIP.has(t));
      if (lone) put(3, 'insight', 'lone:' + lone, nice(lone) + ' is in your Sky, but ' + (counts.get(lone) ? 'only one favorite carries it' : 'no favorite carries it') + '. Commitment issues?');
    }

    // Then vs now: your oldest quarter of favorites against your newest.
    const Q = Math.floor(N / 4);
    if (Q >= 6) {
      const nw = lists.slice(0, Q), od = lists.slice(N - Q), nwI = items.slice(0, Q), odI = items.slice(N - Q);
      const rows = [...counts.keys()].map((t) => ({ t, a: share(nw, t), b: share(od, t) }));
      const up = rows.filter((x) => x.a * Q >= 3 && x.a - x.b >= 0.15).sort((x, y) => (y.a - y.b) - (x.a - x.b))[0];
      const down = rows.filter((x) => x.b * Q >= 3 && x.b - x.a >= 0.15).sort((x, y) => (y.b - y.a) - (x.b - x.a))[0];
      if (up && down) put(1, 'insight', 'drift:' + up.t + '|' + down.t, 'You used to pick ' + nice(down.t) + ' (' + pct(down.b, 1) + '% of your oldest). Now it is ' + nice(up.t) + ' (' + pct(up.a, 1) + '% of your newest).', addStar(up.t));
      else if (up) put(1, 'insight', 'drift:' + up.t, 'Lately: ' + nice(up.t) + ' is in ' + pct(up.a, 1) + '% of your newest favorites, up from ' + pct(up.b, 1) + '% of your oldest.', addStar(up.t));
      else if (down) put(1, 'insight', 'drift:-' + down.t, nice(down.t) + ' faded: ' + pct(down.b, 1) + '% of your oldest favorites, ' + pct(down.a, 1) + '% of your newest.');
      const vs = (arr) => arr.filter((r) => r.video).length / (arr.length || 1);
      if (Math.abs(vs(nwI) - vs(odI)) >= 0.15) put(2, 'insight', 'fmt:video', 'Videos went from ' + pct(vs(odI), 1) + '% to ' + pct(vs(nwI), 1) + '% of your picks.');
      const names = { s: 'Safe', q: 'Questionable', e: 'Explicit' };
      const rs = (arr, k) => arr.filter((r) => r.rating === k).length / (arr.length || 1);
      const rr = Object.keys(names).map((k) => ({ k, d: rs(nwI, k) - rs(odI, k), a: rs(nwI, k), b: rs(odI, k) })).sort((x, y) => Math.abs(y.d) - Math.abs(x.d))[0];
      if (rr && Math.abs(rr.d) >= 0.15) put(2, 'insight', 'fmt:rating', names[rr.k] + ' posts went from ' + pct(rr.b, 1) + '% to ' + pct(rr.a, 1) + '% of your picks.');
    }

    // Search vs save.
    const hist = getSearchHistory(), sc = new Map();
    hist.forEach((q) => new Set(queryTokens(q).map((x) => canonTag(x.replace(/^[-~]/, '')))).forEach((t) => { if (t) sc.set(t, (sc.get(t) || 0) + 1); }));
    if (hist.length >= 8) {
      const browse = [...sc].filter(([t, n]) => n >= 3 && (counts.get(t) || 0) <= 1 && !TASTE_SKIP.has(t) && !t.includes(':')).sort((a, b) => b[1] - a[1])[0];
      if (browse) put(2, 'insight', 'ss:browse:' + browse[0], nice(browse[0]) + ' is in ' + browse[1] + ' of your recent searches, but ' + (counts.get(browse[0]) ? 'only one favorite carries it' : 'you never saved one') + '. Window shopping?', search(browse[0]));
      const found = [...counts].filter(([t, n]) => n >= Math.max(5, N * 0.08) && !sc.has(t)).sort((a, b) => b[1] - a[1])[0];
      if (found) put(3, 'insight', 'ss:found:' + found[0], 'You never search ' + nice(found[0]) + ', yet it is in ' + pct(found[1], N) + '% of your favorites. It finds you.', addStar(found[0]));
    }

    // Constellations.
    const cons = constellations();
    if (cons.length && N >= 10) {
      const cover = (g, arr) => arr.filter((s) => g.some((t) => s.has(t))).length / (arr.length || 1);
      const big = cons.slice().sort((a, b) => b.length - a.length)[0];
      put(3, 'insight', 'con:biggest:' + big.slice().sort()[0], 'Your biggest constellation has ' + big.length + ' stars (' + big.slice(0, 3).map(nice).join(', ') + (big.length > 3 ? ' +' + (big.length - 3) : '') + '). It touches ' + pct(cover(big, lists), 1) + '% of your favorites.');
      if (Q >= 6) {
        const g = cons.map((c) => ({ c, a: cover(c, lists.slice(0, Q)), b: cover(c, lists.slice(N - Q)) })).sort((x, y) => (y.a - y.b) - (x.a - x.b))[0];
        if (g && g.a - g.b >= 0.1) put(2, 'insight', 'con:grow:' + g.c.slice().sort()[0], 'The constellation with ' + g.c.slice(0, 2).map(nice).join(' and ') + ' grew from ' + pct(g.b, 1) + '% to ' + pct(g.a, 1) + '% of your picks.');
      }
    }

    // Habits.
    const st = favStats();
    if (st.streak >= 3) put(4, 'insight', 'streak', 'Longest streak: ' + st.streak + ' days in a row.');
    if (st.burst) put(4, 'insight', 'burst', 'On ' + new Date(st.burst.t).toLocaleDateString() + ' you saved ' + st.burst.n + ' favorites in one hour.');
    if (st.n >= 15 && st.night >= 0.3) put(4, 'insight', 'night', pct(st.night, 1) + '% of your favorites happen between midnight and 5 am.');
    if (st.n >= 20 && st.weekend >= 0.5) put(4, 'insight', 'week', pct(st.weekend, 1) + '% of your favorites land on a weekend.');

    // Facts, only for the "Tell me something" button.
    if (N >= 20) {
      const ones = [...counts].filter(([t, n]) => n === 1).map(([t]) => t).sort();
      if (ones.length) { const t = ones[hashStr(now.toDateString()) % ones.length]; put(9, 'fact', 'fact:rare:' + t, 'Your rarest tag: ' + nice(t) + '. One favorite, ever.', search(t)); }
      let avg = null;
      items.forEach((r, i) => {
        if (lists[i].size < 3) return;
        const v = [...lists[i]].reduce((a, t) => a + counts.get(t), 0) / lists[i].size;
        if (!avg || v > avg.v) avg = { v, id: r.id };
      });
      if (avg) put(9, 'fact', 'fact:avg:' + avg.id, 'Your most average favorite is #' + avg.id + ': nearly every tag on it is common in your pile.', { label: 'Open', run: () => { location.href = postPageUrl(avg.id); } });
      const top = [...counts].filter(([t, n]) => n >= floor).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([t]) => t);
      let best = null;
      for (let i = 0; i < top.length; i++) for (let j = i + 1; j < top.length; j++) {
        const both = lists.filter((s) => s.has(top[i]) && s.has(top[j])).length, r = both / Math.min(counts.get(top[i]), counts.get(top[j]));
        if (r <= 0.1 && (!best || r < best.r)) best = { r, a: top[i], b: top[j] };
      }
      if (best) put(9, 'fact', 'fact:contra:' + best.a + '|' + best.b, nice(best.a) + ' and ' + nice(best.b) + ' are both big for you, yet almost never in the same favorite.');
    }

    // Suggestions: tags that sit beside your top tags but that you have never searched or starred.
    const topT = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t]) => t), near = new Map();
    lists.forEach((s) => topT.filter((t) => s.has(t)).forEach((t) => s.forEach((c) => {
      if (c === t || topT.includes(c) || stars.has(c) || sc.has(c) || (counts.get(c) || 0) < 3) return;
      const m = near.get(c) || { n: 0, by: new Map() };
      m.n++; m.by.set(t, (m.by.get(t) || 0) + 1);
      near.set(c, m);
    })));
    [...near].sort((a, b) => b[1].n - a[1].n).slice(0, 8).forEach(([c, m]) => {
      const by = [...m.by].sort((a, b) => b[1] - a[1])[0][0];
      put(8, 'suggest', 'sug:' + c, 'Often next to ' + nice(by) + ' in your favorites, never searched or starred: ' + nice(c) + '.', search(c));
    });

    out.sort((a, b) => a.pr - b.pr);
    return {
      shown: out.filter((x) => x.kind === 'verdict' || x.kind === 'insight').slice(0, 5),
      pool: out.filter((x) => x.kind !== 'suggest'),
      sugg: out.filter((x) => x.kind === 'suggest').slice(0, 3),
    };
  }

  // Your top tags drawn as a small unique shape. Each tag points its own way, longer for a bigger share; last month's shape sits behind it.
  const SNAP_KEY = 'rb_taste_snap';
  function sigilSvg(cur, prev) {
    const NS = 'http://www.w3.org/2000/svg';
    const mk = (n, a, st) => { const e = document.createElementNS(NS, n); Object.keys(a).forEach((k) => e.setAttribute(k, a[k])); Object.assign(e.style, st || {}); return e; };
    const svg = mk('svg', { viewBox: '-64 -64 128 128', width: 128, height: 128, class: 'rb-sigil' });
    const max = Math.max(...cur.map((x) => x[1]), ...(prev || []).map((x) => x[1]));
    const pts = (list) => list.map(([t, s]) => { const a = (hashStr(t) % 360) * Math.PI / 180, r = 16 + 42 * (s / max); return [Math.cos(a) * r, Math.sin(a) * r, a, t]; }).sort((p, q) => p[2] - q[2]);
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const path = (P) => {
      let d = 'M' + mid(P[P.length - 1], P[0]).join(',');
      P.forEach((p, i) => { d += ' Q' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ' ' + mid(p, P[(i + 1) % P.length]).map((v) => v.toFixed(1)).join(','); });
      return d + 'Z';
    };
    svg.appendChild(mk('circle', { r: 58, fill: 'none' }, { stroke: 'rgba(255,255,255,.08)' }));
    if (prev && prev.length > 2) svg.appendChild(mk('path', { d: path(pts(prev)), fill: 'none', 'stroke-dasharray': '3 3' }, { stroke: 'rgba(255,255,255,.35)' }));
    const P = pts(cur);
    svg.appendChild(mk('path', { d: path(P), 'fill-opacity': '.18', 'stroke-width': '1.4', pathLength: 1, class: 'rb-sig-cur' }, { fill: 'var(--rb-accent)', stroke: 'var(--rb-accent)' }));
    P.forEach((p) => {
      const c = mk('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 2.6 }, { fill: '#fff' });
      setTip(c, p[3].replace(/_/g, ' '));
      svg.appendChild(c);
    });
    svg.appendChild(mk('circle', { r: 1.8 }, { fill: 'var(--rb-accent)' }));
    return svg;
  }
  function tasteSnaps() {
    try { const m = jparse(GM_getValue(SNAP_KEY, '{}')); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; } catch (e) { return {}; }
  }

  // Taste: what your synced favorites say about you.
  function renderTastePane(d, justScanned) {
    const items = FAVS.items;
    const root = el('div', 'rb-taste');
    d.appendChild(root);
    root.appendChild(el('div', 'rb-pal-detail-title', 'Taste'));
    root.addEventListener('click', () => setTimeout(() => { if (PAL.input) PAL.input.focus(); }, 0));
    if (!items.length) {
      root.appendChild(el('div', 'rb-pal-detail-sub', 'Sync your favorites to see your taste.'));
      return;
    }
    const sec = (title) => {
      const w = el('div', 'rb-taste-sec');
      w.appendChild(el('div', 'rb-taste-h', title));
      root.appendChild(w);
      return w;
    };
    const pct = (n) => Math.round((n / items.length) * 100);

    const stats = el('div', 'rb-taste-stats');
    [[items.length, 'favorites'], [starTags().length, 'starred tags'], [constellationCount(), 'constellations']].forEach(([n, label]) => {
      const t = el('div', 'rb-taste-stat');
      const num = el('div', 'rb-taste-num', String(n));
      t.append(num, el('div', 'rb-taste-lbl', label));
      countUp(num, n, 800);
      stats.appendChild(t);
    });
    root.appendChild(stats);

    // Scan: the favorites list only carries part of each post's tags.
    const unscanned = items.filter((r) => !(favTagMap()[r.id] || []).length).length;
    const scanBox = el('div', 'rb-taste-scan');
    const scanState = (cls, svg, label) => {
      const s = el('span', 'rb-scan-state' + cls);
      s.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"' + svg + '</svg>';
      s.appendChild(el('span', null, label));
      return s;
    };
    const paintScan = () => {
      if (SCAN.running) {
        // Built once, then updated in place, so the ring glides from one step to the next.
        if (!scanBox.querySelector('.rb-scan-ring')) {
          scanBox.replaceChildren(el('span'), scanState('', ' class="rb-scan-ring"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9" pathLength="1"/>', ''));
        }
        const k = SCAN.total ? SCAN.done / SCAN.total : 0;
        scanBox.firstChild.textContent = 'Scanning tags ' + SCAN.done + ' / ' + SCAN.total;
        scanBox.querySelector('circle + circle').style.strokeDashoffset = String(1 - k);
        scanBox.querySelector('.rb-scan-state span').textContent = Math.round(k * 100) + '%';
        return;
      }
      scanBox.replaceChildren();
      if (unscanned) {
        const go = el('button', 'rb-sky-go', 'Scan tags');
        go.type = 'button';
        go.addEventListener('click', () => { scanFavTags(); paintScan(); });
        scanBox.append(el('span', null, unscanned + ' favorites only have partial tags'), go);
      } else if (justScanned) {
        scanBox.append(el('span', null, 'All ' + items.length + ' favorites have full tags'), scanState(' done', '><path class="rb-scan-check" pathLength="1" d="M20 6 9 17l-5-5"/>', 'Scanned'));
      }
      scanBox.style.display = scanBox.childNodes.length ? '' : 'none';
    };
    paintScan();
    root.appendChild(scanBox);
    const onScan = () => {
      if (!root.isConnected) { SCAN.fns.delete(onScan); return; }
      if (SCAN.running) { paintScan(); return; }
      // Redraw after the scan loop has finished, never inside it.
      SCAN.fns.delete(onScan);
      setTimeout(() => { if (root.isConnected) { root.remove(); renderTastePane(d, true); } }, 0);
    };
    if (SCAN.running || unscanned) SCAN.fns.add(onScan);

    const insBox = sec('Insights');
    const list = el('div', 'rb-taste-list'), extra = el('div', 'rb-taste-list');
    const tools = el('div', 'rb-taste-tools');
    const tool = (label, fn) => { const b = el('button', 'rb-sky-go', label); b.type = 'button'; b.addEventListener('click', fn); tools.appendChild(b); return b; };
    // The last dismissal can be taken back for as long as a toast stays up.
    let undoRow = null;
    const offerUndo = (ins, host, at) => {
      if (undoRow) undoRow.remove();
      const row = undoRow = el('div', 'rb-taste-ins rb-ins-undo');
      const b = el('button', 'rb-sky-go', 'Undo');
      b.type = 'button';
      b.addEventListener('click', () => {
        insRestore(ins.key);
        if (host === extra) row.replaceWith(card(ins)); else row.remove();
        paint();
      });
      row.append(el('span', 'rb-ins-text', 'Dismissed.'), b);
      host.insertBefore(row, host.children[at] || null);
      setTimeout(() => row.remove(), settings.devToastMs);
    };
    const card = (ins) => {
      const c = el('div', 'rb-taste-ins' + (ins.kind === 'verdict' ? ' rb-ins-verdict' : ''));
      c.appendChild(el('span', 'rb-ins-text', ins.text));
      if (ins.action) {
        const b = el('button', 'rb-sky-go', ins.action.label);
        b.type = 'button';
        b.addEventListener('click', () => ins.action.run());
        c.appendChild(b);
      }
      const x = el('button', 'rb-ins-x');
      x.type = 'button';
      setTip(x, 'Dismiss');
      x.appendChild(iconNode('x', 12));
      x.addEventListener('click', () => {
        const host = c.parentNode, at = [...host.children].indexOf(c);
        const gone = () => { c.remove(); paint(); offerUndo(ins, host, at); };
        insDismiss(ins.key);
        if (moOff()) { gone(); return; }
        c.style.height = c.offsetHeight + 'px';
        void c.offsetWidth;
        c.classList.add('rb-out');
        setTimeout(gone, 320 * moScale());
      });
      c.appendChild(x);
      return c;
    };
    let shownKey = '';
    tool('Tell me something', () => {
      const pool = buildInsights(items).pool.filter((x) => x.key !== shownKey);
      if (!pool.length) { extra.replaceChildren(el('div', 'rb-taste-note', 'Nothing new right now.')); return; }
      const p = pool[Math.floor(Math.random() * pool.length)];
      shownKey = p.key;
      extra.replaceChildren(card(p));
    });
    tool('Suggest tags', () => {
      const s = buildInsights(items).sugg;
      extra.replaceChildren(...(s.length ? s.map(card) : [el('div', 'rb-taste-note', 'No suggestions right now.')]));
    });
    const reset = tool('', () => { insReset(); paint(); });
    const paint = () => {
      const b = buildInsights(items);
      list.replaceChildren(...(b.shown.length ? b.shown.map(card) : [el('div', 'rb-taste-note', 'Nothing to say yet. Favorite more, or scan tags.')]));
      const n = Object.keys(insOff()).length;
      reset.textContent = 'Reset dismissed (' + n + ')';
      reset.style.display = n ? '' : 'none';
    };
    insBox.append(list, tools, extra);
    paint();

    const counts = new Map();
    const rate = {};
    let vids = 0;
    items.forEach((r) => {
      if (r.video) vids++;
      if (r.rating) rate[r.rating] = (rate[r.rating] || 0) + 1;
      new Set(favTagList(r).filter((t) => !TASTE_SKIP.has(t))).forEach((t) => counts.set(t, (counts.get(t) || 0) + 1));
    });
    const ranked = [...counts].sort((a, b) => b[1] - a[1]);
    const bars = (host, list) => {
      list.forEach(([tag, n]) => {
        const row = el('button', 'rb-taste-bar');
        row.type = 'button';
        const fill = el('div', 'rb-taste-fill');
        fill.style.setProperty('--i', String(host.children.length));
        fill.style.width = (n / list[0][1]) * 100 + '%';
        const name = el('span', 'rb-taste-name');
        if (isStarTag(tag)) name.appendChild(iconNode('star', 11));
        name.appendChild(document.createTextNode(tag.replace(/_/g, ' ')));
        row.append(fill, name, el('span', 'rb-taste-n', String(n)));
        row.addEventListener('click', () => loadQueryInPalette(tag));
        host.appendChild(row);
      });
    };
    bars(sec('Top tags'), ranked.slice(0, 10));
    const types = tagTypes();
    [['model', 'Top models'], ['artist', 'Top artists']].forEach(([type, title]) => {
      const list = ranked.filter(([t]) => types[t] === type).slice(0, 5);
      if (list.length) bars(sec(title), list);
    });

    const mix = sec('Mix');
    const split = el('div', 'rb-taste-split');
    const sv = el('span');
    sv.style.width = pct(vids) + '%';
    split.appendChild(sv);
    mix.appendChild(split);
    const chips = el('div', 'rb-taste-chips');
    chips.append(el('span', null, 'Video ' + pct(vids) + '%'), el('span', null, 'Image ' + (100 - pct(vids)) + '%'));
    const names = { s: 'Safe', q: 'Questionable', e: 'Explicit' };
    Object.keys(names).forEach((k) => { if (rate[k]) chips.appendChild(el('span', null, names[k] + ' ' + pct(rate[k]) + '%')); });
    mix.appendChild(chips);

    const fpBox = sec('Fingerprint');
    const top8 = ranked.slice(0, 8);
    if (items.length >= 10 && top8.length >= 4) {
      const now = new Date(), mkey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
      const cur = top8.map(([t, n]) => [t, Math.round((n / items.length) * 1000) / 1000]);
      const snaps = tasteSnaps();
      const prevKey = Object.keys(snaps).filter((k) => k < mkey).sort().pop();
      const prev = prevKey ? snaps[prevKey] : null;
      snaps[mkey] = cur;
      Object.keys(snaps).sort().slice(0, -12).forEach((k) => delete snaps[k]);
      GM_setValue(SNAP_KEY, jstr(snaps));
      const row = el('div', 'rb-taste-sigil');
      row.appendChild(sigilSvg(cur, prev));
      let note = 'Your top 8 tags as a shape. Next month you can compare.';
      if (prev) {
        const pm = new Map(prev), cm = new Map(cur);
        let lo = 0, hi = 0;
        new Set([...pm.keys(), ...cm.keys()]).forEach((t) => { lo += Math.min(pm.get(t) || 0, cm.get(t) || 0); hi += Math.max(pm.get(t) || 0, cm.get(t) || 0); });
        note = 'Dashed: ' + prevKey + '. Overlap with it: ' + Math.round((hi ? lo / hi : 0) * 100) + '%.';
      }
      row.appendChild(el('div', 'rb-taste-note', note));
      fpBox.appendChild(row);
    } else {
      fpBox.appendChild(el('div', 'rb-taste-note', 'Needs about 10 favorites with tags.'));
    }

    const hours = sec('Active hours');
    const hrs = new Array(24).fill(0);
    favLog().forEach((t) => { hrs[new Date(t).getHours()]++; });
    const peak = Math.max(...hrs);
    if (!peak) {
      hours.appendChild(el('div', 'rb-taste-note', 'Fills in as you favorite.'));
    } else {
      const hb = el('div', 'rb-taste-hours');
      hrs.forEach((n, h) => {
        const b = el('div', 'rb-taste-hr' + (n === peak ? ' on' : ''));
        b.style.height = Math.max(4, (n / peak) * 100) + '%';
        setTip(b, h + ':00 · ' + n);
        hb.appendChild(b);
      });
      hours.appendChild(hb);
      const ax = el('div', 'rb-taste-axis');
      ['0', '6', '12', '18'].forEach((t) => ax.appendChild(el('span', null, t)));
      hours.appendChild(ax);
    }
  }

