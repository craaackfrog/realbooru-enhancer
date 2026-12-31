  // Favorite Constellation: starred tags are stars; linked tags are pulled together by a small force layout.
  const SKY = { seen: new Set(), grew: new Map(), edgeSeen: new Set(), edgeGrew: new Map(), cam: null, layout: null, keep: false };
  // The map is bigger than the pane: one canvas of room on every side (3 x 3 canvases), zoom out to 0.3x to see it all.
  const SKY_PAD = 1;
  const SKY_MIN_ZOOM = 0.3;
  const SKY_TINTS = ['#c2674a', '#5e8f86', '#8b9a4a', '#5a74a0', '#c99a3f', '#8a5a86', '#b0607a', '#4f8f6a'];
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const clampTo = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const TAU = Math.PI * 2;
  const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
  const easeOutBack = (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
  const hexToRgb = (hex) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    const n = m ? parseInt(m[1], 16) : 0xf97316;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  // Sky colours by local hour; neighbouring hours blend, so the sky drifts through night, dawn, day and dusk.
  // Rows: hour, top, middle, bottom, horizon glow colour, horizon strength, how visible the dust is.
  const SKY_NIGHT = [[12, 19, 71], [8, 13, 46], [4, 5, 15], [0, 0, 0], 0, 1];
  const SKY_DAY = [[22, 48, 111], [29, 79, 154], [46, 123, 191], [255, 255, 255], 0.1, 0.35];
  const SKY_HOURS = [
    [0, ...SKY_NIGHT], [5, ...SKY_NIGHT],
    [6.5, [30, 34, 98], [88, 58, 128], [120, 70, 110], [255, 150, 110], 0.35, 0.6],
    [9, ...SKY_DAY], [16.5, ...SKY_DAY],
    [18.5, [24, 28, 84], [74, 44, 120], [140, 64, 100], [255, 120, 90], 0.38, 0.6],
    [21, ...SKY_NIGHT], [24, ...SKY_NIGHT],
  ];
  function skyPalette(date) {
    const hr = date.getHours() + date.getMinutes() / 60;
    let i = 1;
    while (i < SKY_HOURS.length - 1 && SKY_HOURS[i][0] < hr) i++;
    const a = SKY_HOURS[i - 1];
    const b = SKY_HOURS[i];
    const k = clamp01((hr - a[0]) / (b[0] - a[0]));
    const mix = (x, y) => (Array.isArray(x) ? x.map((v, j) => Math.round(v + (y[j] - v) * k)) : x + (y - x) * k);
    return { top: mix(a[1], b[1]), mid: mix(a[2], b[2]), bot: mix(a[3], b[3]), hor: mix(a[4], b[4]), ha: mix(a[5], b[5]), dust: mix(a[6], b[6]) };
  }
  const rgbStr = (c) => 'rgb(' + c.join(',') + ')';

  // Soft round glow: a radial gradient that fades to nothing at its edge.
  function skyGlow(c, x, y, rad, rgb, alpha) {
    if (alpha <= 0.001 || rad <= 0) return;
    const col = rgb[0] + ',' + rgb[1] + ',' + rgb[2];
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(' + col + ',' + alpha.toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + col + ',0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, rad, 0, TAU);
    c.fill();
  }
  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function seededRandom(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Deterministic force layout: stars repel, linked stars pull to a short distance, everything drifts to the middle.
  function starLook(n) {
    const r = seededRandom(hashStr(n) ^ 0x9e3779b9);
    return { ph: r() * 6.283, tint: ['#ffffff', '#e4ecff', '#fff1d6', '#ffd6ea'][Math.floor(r() * 4)] };
  }
  // The satellite sends "HELLO GOONER" in Morse (50 ms per unit, about 6 s). One click at a time.
  const MORSE = { H: '....', E: '.', L: '.-..', O: '---', G: '--.', N: '-.', R: '.-.' };
  let morseUntil = 0;
  function playBeep() {
    try {
      const ctx = audioCtx();
      if (!ctx || !settings.sounds || performance.now() < morseUntil) return;
      const U = 0.05;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      g.gain.value = 0.0001;
      osc.connect(g);
      g.connect(ctx.destination);
      let t = ctx.currentTime + 0.05;
      const tone = (len) => {
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.1, t + 0.006);
        g.gain.setValueAtTime(0.1, t + len * U - 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len * U);
        t += (len + 1) * U; // the tone plus one unit of silence
      };
      'HELLO GOONER'.split('').forEach((c) => {
        if (c === ' ') { t += 4 * U; return; } // 1 + 4 + 2 from the letter gap = the 7-unit word gap
        MORSE[c].split('').forEach((m) => tone(m === '.' ? 1 : 3));
        t += 2 * U; // letter gap: 1 already added, 2 more makes 3
      });
      osc.start();
      osc.stop(t + 0.05);
      morseUntil = performance.now() + (t - ctx.currentTime) * 1000;
    } catch (e) { /* sound is optional */ }
  }
  // The same dots and dashes as the beep, in 50 ms units from the start of the message.
  const MORSE_TL = (() => {
    const tl = [];
    let u = 1;
    'HELLO GOONER'.split('').forEach((c) => {
      if (c === ' ') { u += 4; return; }
      MORSE[c].split('').forEach((m) => { const len = m === '.' ? 1 : 3; tl.push([u, u + len]); u += len + 1; });
      u += 2;
    });
    return tl;
  })();
  // Words you can type while the Sky is open (the search field ignores letters then).
  const SKY_WORDS = { sat: 'sat' };
  const SKY_FX = ['sat'];
  const SKY_FX_LABELS = ['Satellite'];
  function layoutStars(names, edgeKeys, fixed, pinned) {
    if (fixed) return names.map((n) => ({ n, nx: fixed.get(n)[0], ny: fixed.get(n)[1], ...starLook(n) }));
    const idx = new Map(names.map((n, i) => [n, i]));
    // More stars get a bigger field (same spacing rules), so a full sky spreads out instead of piling up.
    const D = clampTo(Math.sqrt(names.length / 12), 1, 2.6);
    const P = names.map((n) => { const r = seededRandom(hashStr(n)); return [r() * D, r() * D]; });
    const locked = new Set();
    names.forEach((n, i) => {
      const p = pinned && pinned.get(n);
      if (p) { P[i] = [(p[0] - 0.5) / 0.84 + D / 2, (p[1] - 0.5) / 0.74 + D / 2]; locked.add(i); }
    });
    const E = edgeKeys.map((k) => k.split('|').map((x) => idx.get(x)));
    for (let it = 0; it < 240; it++) {
      const F = P.map(() => [0, 0]);
      for (let i = 0; i < P.length; i++) {
        for (let j = i + 1; j < P.length; j++) {
          const dx = P[i][0] - P[j][0];
          const dy = P[i][1] - P[j][1];
          const d = Math.sqrt(dx * dx + dy * dy) + 1e-6;
          const f = 0.00035 / (d * d + 0.003);
          F[i][0] += dx / d * f; F[i][1] += dy / d * f;
          F[j][0] -= dx / d * f; F[j][1] -= dy / d * f;
        }
      }
      E.forEach(([i, j]) => {
        const dx = P[j][0] - P[i][0];
        const dy = P[j][1] - P[i][1];
        const d = Math.sqrt(dx * dx + dy * dy) + 1e-6;
        const f = (d - 0.12) * 0.25;
        F[i][0] += dx / d * f; F[i][1] += dy / d * f;
        F[j][0] -= dx / d * f; F[j][1] -= dy / d * f;
      });
      const step = 0.5 * (1 - it / 240) + 0.04;
      P.forEach((p, i) => {
        if (locked.has(i)) return;
        p[0] = clampTo(p[0] + (F[i][0] + (D / 2 - p[0]) * 0.01) * step, 0, D);
        p[1] = clampTo(p[1] + (F[i][1] + (D / 2 - p[1]) * 0.01) * step, 0, D);
      });
    }
    return names.map((n, i) => {
      const p = pinned && pinned.get(n);
      return { n, nx: p ? p[0] : 0.5 + (P[i][0] - D / 2) * 0.84, ny: p ? p[1] : 0.5 + (P[i][1] - D / 2) * 0.74, ...starLook(n) };
    });
  }

  // Favorites that carry any of these tags, best match first. Tile tags are comma separated.
  function favsWithTags(names) {
    const want = new Set(names.map(canonTag));
    return FAVS.items
      .map((r) => ({ r, hit: favTagList(r).filter((t) => want.has(t)).length }))
      .filter((x) => x.hit && x.r.thumb)
      .sort((a, b) => b.hit - a.hit)
      .map((x) => x.r);
  }

  // "fn line:col" from a stack frame, for short error messages.
  function stackLine(x) {
    const m = /^\s*(?:at\s+)?(?:(.+?)\s+\()?.*?:(\d+):(\d+)\)?\s*$/.exec(x);
    return m ? (m[1] || 'anon').slice(0, 28) + ' ' + m[2] + ':' + m[3] : x.trim().replace(/^at /, '').slice(0, 40);
  }

  // The stars with their places and the constellations they form. Unnamed constellations get a generated name.
  function skyModel() {
    const names = starTags(), nameSet = new Set(names);
    const edgeKeys = starLinks().filter((k) => k.split('|').every((x) => nameSet.has(x)));
    // Unstarring only removes a star, so the rest stay where they are; a new star or link re-lays the sky.
    const prev = SKY.layout;
    const reuse = prev && names.every((n) => prev.pos.has(n)) && edgeKeys.every((k) => prev.edges.has(k));
    const pinned = new Map(Object.entries(starPos()).filter(([, p]) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)));
    const stars = layoutStars(names, edgeKeys, reuse ? prev.pos : null, pinned);
    SKY.layout = { pos: new Map(stars.map((st) => [st.n, [st.nx, st.ny]])), edges: new Set(edgeKeys) };
    const byName = new Map(stars.map((st) => [st.n, st]));
    stars.forEach((st) => { st.hk = 0; st.rgb = hexToRgb(st.tint); });
    // Brightness follows how many favorites carry the tag.
    const favN = stars.map((st) => favsWithTags([st.n]).length);
    const maxFav = Math.max(1, ...favN);
    stars.forEach((st, i) => { st.fav = favN[i]; st.bright = Math.log1p(favN[i]) / Math.log1p(maxFav); });
    const edges = edgeKeys.map((k) => {
      const [a, b] = k.split('|');
      return { a: byName.get(a), b: byName.get(b), key: k, ph: (hashStr(k) % 1000) / 1000 };
    });
    // Connected stars share a faint halo, so each constellation reads as one shape.
    const parent = stars.map((_, i) => i);
    const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    const at = new Map(stars.map((st, i) => [st.n, i]));
    edges.forEach((e) => { parent[find(at.get(e.a.n))] = find(at.get(e.b.n)); });
    const groups = new Map();
    stars.forEach((st, i) => {
      const r = find(i);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(st);
    });
    const saved = starNames();
    const taken = new Set(Object.values(saved));
    const clusters = [...groups.values()].filter((g) => g.length > 1).map((members) => {
      members.sort((a, b) => b.fav - a.fav || a.n.localeCompare(b.n));
      const named = members.find((st) => saved[st.n]);
      const auto = freeSkyName(members.map((st) => st.n), taken)[0];
      taken.add(auto);
      return { members, label: named ? saved[named.n] : auto, auto, isAuto: !named, hk: 0, lk: 0, cx: 0, cy: 0, rad: 0, top: 0, bot: 0 };
    });
    edges.forEach((e) => { e.cl = clusters.find((c) => c.members.includes(e.a)) || null; });
    // Its color in the list and on the antique map. Neighbours in the list never share one.
    let last = -1;
    clusters.forEach((cl) => {
      let i = hashStr(cl.members[0].n) % SKY_TINTS.length;
      if (i === last) i = (i + 1) % SKY_TINTS.length;
      cl.tint = SKY_TINTS[last = i];
    });
    return { stars, edgeKeys, edges, clusters };
  }

  function renderSkyPane(d) {
    const names = starTags();
    const now = performance.now();
    let fresh = 0;
    // New stars arrive one after another instead of all at once.
    names.forEach((n) => {
      if (!SKY.seen.has(n)) { SKY.seen.add(n); SKY.grew.set(n, now + 250 + fresh++ * 160); }
    });
    d.classList.add('rb-pal-detail-sky');
    const wrap = el('div', 'rb-sky-wrap');
    const cv = el('canvas', 'rb-sky');
    const tip = el('div', 'rb-sky-tip');
    const zoomEl = el('div', 'rb-sky-zoom');
    wrap.append(cv, tip, zoomEl);
    if (!names.length) wrap.appendChild(el('div', 'rb-sky-hint', 'Star a tag to start your constellation'));
    d.appendChild(wrap);

    const ctx = cv.getContext('2d');
    const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const [ar, ag, ab] = hexToRgb(settings.accentColor);
    const accRgb = [ar, ag, ab];
    const acc = (a) => 'rgba(' + ar + ',' + ag + ',' + ab + ',' + a.toFixed(3) + ')';

    const model = SKY.model || skyModel();
    SKY.model = null;
    const { stars, edgeKeys, edges, clusters } = model;
    edgeKeys.forEach((k) => {
      if (SKY.edgeSeen.has(k)) return;
      SKY.edgeSeen.add(k);
      const [a, b] = k.split('|');
      SKY.edgeGrew.set(k, Math.max(now, SKY.grew.get(a) || 0, SKY.grew.get(b) || 0) + 300);
    });
    const fontFam = window.getComputedStyle(wrap).fontFamily || 'system-ui';

    // Three depth layers of dust; nearer layers drift more when you pan and zoom.
    const rnd = seededRandom(1234);
    const layer = (count, rMin, rMax, k) => ({
      k, pts: mapN(count, () => [rnd(), rnd(), rMin + rnd() * (rMax - rMin), rnd()]),
    });
    const dm = settings.devDust;
    const dustLayers = [layer(Math.round(170 * dm), 0.3, 0.7, 0.1), layer(Math.round(90 * dm), 0.5, 1.0, 0.25), layer(Math.round(28 * dm), 0.9, 1.5, 0.5)];

    const cam = SKY.keep && SKY.cam ? SKY.cam : { s: 1, ox: 0, oy: 0 };
    const view = { ...cam };
    const goal = { ...cam };
    if (SKY.keep) cv.classList.add('rb-sky-still');
    const bg = document.createElement('canvas');
    const antique = antiqueSky();
    wrap.classList.toggle('antique', antique);
    const minZoom = antique ? 1 / (1 + 2 * SKY_PAD) : SKY_MIN_ZOOM; // the paper always fills the pane
    const lite = antique ? MAP_INK.join(',') : '255,255,255';
    const shoots = [];
    const parts = [];
    const burst = new Set();
    let w = 0, h = 0, dpr = 1, hovered = null, hoveredCl = null, renaming = false, skyDust = 1, lastMin = new Date().getMinutes();
    const imgs = new Map();
    const orbit = { s: null, n: 0, k: 0, t: 0 }; // hover: a few blinking dots circle the star
    let focus = null; // click: the star centres and its favorites orbit, clickable
    const mouse = { x: -1e4, y: -1e4 };
    let orbitDown = -1, orbitHover = -1;
    let miniGeo = null, miniK = 0, miniDrag = false;
    let sat = null;
    let pointed = null; // the constellation whose row is selected in the list
    let hideT = 0, drag = null, clDrag = null, starDrag = null, dropTarget = null, zoomT = 0, last = 0, nextShoot = now + 1800;

    // The still parts of the sky are painted once per size, not every frame.
    const paintBg = () => {
      bg.width = Math.round(w * dpr);
      bg.height = Math.round(h * dpr);
      const b = bg.getContext('2d');
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      const pal = skyPalette(new Date());
      skyDust = pal.dust;
      const base = b.createLinearGradient(0, 0, 0, h);
      base.addColorStop(0, rgbStr(pal.top));
      base.addColorStop(0.55, rgbStr(pal.mid));
      base.addColorStop(1, rgbStr(pal.bot));
      b.fillStyle = base;
      b.fillRect(0, 0, w, h);
      const R = Math.max(w, h);
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        skyGlow(b, w * (-0.05 + 1.1 * t), h * (0.95 - 0.9 * t), R * (0.2 + 0.05 * Math.sin(i * 1.7)),
          i % 3 ? [110, 125, 255] : [190, 150, 255], 0.06 * (0.4 + 0.6 * pal.dust));
      }
      skyGlow(b, w / 2, h * 1.05, R * 0.8, pal.hor, pal.ha);
      skyGlow(b, w * 0.82, h * 0.18, R * 0.4, accRgb, 0.1);
      skyGlow(b, w * 0.15, h * 0.8, R * 0.35, [60, 120, 255], 0.09);
      const vg = b.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, R * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,0.55)');
      b.fillStyle = vg;
      b.fillRect(0, 0, w, h);
    };
    // Keep the map covering the pane: centred when zoomed out, never dragged past its edges.
    const fit = (v) => {
      v.s = clampTo(v.s, minZoom, 4);
      const ww = (1 + 2 * SKY_PAD) * w * v.s;
      const wh = (1 + 2 * SKY_PAD) * h * v.s;
      v.ox = ww <= w ? (w - w * v.s) / 2 : clampTo(v.ox, w - (1 + SKY_PAD) * w * v.s, SKY_PAD * w * v.s);
      v.oy = wh <= h ? (h - h * v.s) / 2 : clampTo(v.oy, h - (1 + SKY_PAD) * h * v.s, SKY_PAD * h * v.s);
    };
    const resize = () => {
      dpr = window.devicePixelRatio || 1;
      w = wrap.clientWidth || 360;
      h = wrap.clientHeight || 300;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintBg();
      fit(view);
      fit(goal);
    };
    const ro = window.ResizeObserver ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(wrap);
    resize();

    const pos = (s) => [(s.rx ?? s.nx) * w * view.s + view.ox, (s.ry ?? s.ny) * h * view.s + view.oy];
    const starAt = (x, y) => {
      let best = null;
      let bd = 20;
      stars.forEach((s) => {
        const [px, py] = pos(s);
        const dist = Math.hypot(px - x, py - y);
        if (dist < bd) { bd = dist; best = s; }
      });
      return best;
    };
    // A dragged star leans toward the nearest star it is not linked to. The wobble spring smooths the move.
    const MAGNET = 90;
    const magnet = (s, x, y) => {
      const reach = MAGNET * Math.min(1, view.s);
      let best = reach, out = [x, y];
      stars.forEach((o) => {
        if (o === s || edges.some((e) => (e.a === s && e.b === o) || (e.b === s && e.a === o))) return;
        const [px, py] = pos(o);
        const dist = Math.hypot(px - x, py - y);
        if (dist >= best) return;
        best = dist;
        const pull = 0.3 * (1 - dist / reach);
        out = [x + (px - x) * pull, y + (py - y) * pull];
      });
      return out;
    };
    const thumbImg = (r) => {
      let im = imgs.get(r.id);
      if (!im) { im = new Image(); im.src = r.thumb; imgs.set(r.id, im); }
      return im;
    };
    const orbitAt = (x, y) => (focus ? focus.hit : []).findIndex((o) => o && Math.hypot(o.x - x, o.y - y) < o.r + 6);
    const clusterAt = (x, y) => clusters.find((cl) => Math.hypot(x - cl.cx, y - cl.cy) < cl.rad + 40) || null;
    const hideTip = () => { hovered = null; hoveredCl = null; hoveredGhost = null; tip.classList.remove('on'); };
    const scheduleHide = () => { clearTimeout(hideT); hideT = setTimeout(() => { if (!renaming) hideTip(); }, 450); };
    const showTip = (s) => {
      tip.replaceChildren();
      const name = el('button', 'rb-sky-name', s.n.replace(/_/g, ' '));
      name.type = 'button';
      name.addEventListener('click', () => enterFocus(s));
      tip.append(name);
      const [px, py] = pos(s);
      tip.style.left = clampTo(px, 110, w - 110) + 'px';
      // Leave room for the dots that circle the star.
      const up = py > h * 0.8;
      const dy = favsWithTags([s.n]).length ? 30 : 0;
      tip.style.top = (py + (up ? -dy : dy)) + 'px';
      tip.style.setProperty('--bridge', Math.max(4, dy + 2) + 'px');
      tip.classList.toggle('up', up);
      tip.classList.add('on');
    };
    // The suggestion: faint stars on dashed lines, in the nearest empty spot, with one bar to answer it.
    const sug = PAL.settingsView === 'sky' || MOBILE ? currentSuggestion() : null;
    const ghosts = [];
    let ghostLinks = [], hoveredGhost = null;
    if (sug) {
      const base = [w, h], ring = 78, gap = (x, y) => Math.min(1e4, ...stars.map((s) => Math.hypot(s.nx * base[0] - x, s.ny * base[1] - y)));
      let spot = [w / 2, h / 2], best = Infinity;
      for (let gx = -0.8; gx <= 1.8; gx += 0.08) {
        for (let gy = -0.8; gy <= 1.8; gy += 0.08) {
          const x = gx * w, y = gy * h, far = Math.hypot(x - w / 2, y - h * 0.42);
          if (far < best && gap(x, y) > ring + 85) { best = far; spot = [x, y]; }
        }
      }
      const rnd = seededRandom(hashStr(sug.tags.join('|')));
      sug.tags.forEach((n, i) => {
        const an = (i / sug.tags.length) * TAU - 2.2 + rnd() * 0.5, len = ring * (0.75 + rnd() * 0.45);
        ghosts.push({ n, nx: (spot[0] + Math.cos(an) * len * 1.25) / w, ny: (spot[1] + Math.sin(an) * len) / h });
      });
      ghostLinks = suggestionLinks(sug.tags).map((k) => k.map((n) => ghosts.find((g) => g.n === n)));
      wrap.appendChild(suggestionBar());
    }
    const ghostAt = (x, y) => (focus ? null : ghosts.find((g) => { const [px, py] = pos(g); return Math.hypot(px - x, py - y) < 18; }) || null);
    const showGhostTip = (g) => {
      tip.replaceChildren(el('span', 'rb-sky-label', g.n.replace(/_/g, ' ')));
      const no = el('button', 'rb-sky-mini');
      no.type = 'button';
      setTip(no, 'Never suggest this tag');
      no.appendChild(iconNode('x', 14));
      no.addEventListener('click', () => { sugSkip('tags', g.n); document.dispatchEvent(new CustomEvent('rb-stars')); focusPalInput(); });
      tip.append(no);
      const [px, py] = pos(g);
      tip.style.left = clampTo(px, 110, w - 110) + 'px';
      tip.style.top = py + 'px';
      tip.style.setProperty('--bridge', '20px');
      tip.classList.remove('up');
      tip.classList.add('on');
    };
    function suggestionBar() {
      const bar = el('div', 'rb-sky-ask'), text = el('div', 'rb-sky-ask-text'), btns = el('div', 'rb-sky-ask-btns');
      const pill = (label, cls, fn) => { const b = el('button', 'rb-sky-pill' + cls, label); b.type = 'button'; b.addEventListener('click', fn); return b; };
      const setName = (name) => { SKY.sug.name = name; renameSkyRow(sug.tags[0], name); };
      let input = null;
      const accept = () => { if (input) setName(input.value.trim() || SKY.sug.name); acceptSuggestion(sug.tags, ghosts.map((g) => [g.nx, g.ny]), SKY.sug.name); focusPalInput(); };
      const draw = (editing) => {
        text.replaceChildren();
        input = null;
        if (editing) {
          input = text.appendChild(el('input', 'rb-sky-input'));
          input.type = 'text';
          input.maxLength = 40;
          input.value = SKY.sug.name;
          input.setAttribute('aria-label', 'Constellation name');
          input.addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'Enter') accept();
            else if (e.key === 'Escape') { e.preventDefault(); draw(false); focusPalInput(); }
          });
          setTimeout(() => { if (input) { input.focus(); input.select(); } }, 0);
        } else {
          const tagLine = el('div', 'rb-sky-ask-line');
          tagLine.append(el('span', 'rb-sky-ask-tags', sug.tags.map((t) => t.replace(/_/g, ' ')).join(', ')), searchAll(sug.tags));
          text.append(el('b', null, SKY.sug.name + '?'), tagLine, el('i', null, skyNote(sug.tags, sug.n)));
        }
        const other = pill('', ' ico', () => {
          const [name, turn] = freeSkyName(sug.tags, new Set([...clusters.map((cl) => cl.label), SKY.sug.name]), SKY.sug.turn + 1);
          SKY.sug.turn = turn;
          setName(name);
          draw(false);
          focusPalInput();
        });
        other.appendChild(iconNode('shuffle', 16));
        setTip(other, 'Another name');
        btns.replaceChildren(pill('Accept', ' on', accept), pill(editing ? 'Cancel' : 'Rename', '', () => draw(!editing)), other,
          pill('Dismiss', '', () => { sugSkip('groups', [...sug.tags].sort().join('|')); document.dispatchEvent(new CustomEvent('rb-stars')); focusPalInput(); }));
      };
      const off = el('button', 'rb-sky-ask-x');
      off.type = 'button';
      setTip(off, 'Stop suggestions');
      off.setAttribute('aria-label', 'Stop suggestions');
      off.appendChild(iconNode('x', 14));
      // Same as the switch in Settings. The Sky is drawn again in place, so the camera stays.
      const show = (on) => { store('skySuggest', on); document.dispatchEvent(new CustomEvent('rb-stars')); focusPalInput(); };
      off.addEventListener('click', () => { show(false); showToast('No more suggestions. Settings > Sky brings them back.', 'neutral', { undo: () => show(true) }); });
      bar.append(text, btns, off);
      if (!SKY.sug.name) SKY.sug.name = suggestionName(model);
      draw(false);
      return bar;
    }
    const ghostK = (t) => (sug && SKY.sug ? clamp01((t - SKY.sug.at) / 600) * (focus ? 1 - clamp01(focus.k) : 1) : 0);
    const drawGhosts = (t) => {
      const k = ghostK(t);
      if (k <= 0) return;
      const lit = pointed === sug.tags || !!hoveredGhost;
      ctx.save();
      ctx.globalAlpha = k;
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(214,224,255,' + (lit ? 0.75 : 0.42) + ')';
      ghostLinks.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(...pos(a)); ctx.lineTo(...pos(b)); ctx.stroke(); });
      ctx.setLineDash([]);
      ghosts.forEach((g) => {
        const [x, y] = pos(g);
        skyGlow(ctx, x, y, 16, [214, 224, 255], g === hoveredGhost ? 0.6 : 0.25);
        ctx.fillStyle = 'rgba(20,26,60,.9)';
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, TAU);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    };
    const paintMap = antique ? mapPainter(ctx, { stars, edges, clusters, ghosts, ghostLinks }) : null;
    // The list beside the Sky talks to it through these two.
    const fly = (members) => {
      closeFocus();
      hideTip();
      const at = [...stars, ...ghosts].filter((s) => members.includes(s.n));
      if (!at.length) return;
      const mean = (key) => at.reduce((a, s) => a + s[key], 0) / at.length;
      goal.s = Math.max(goal.s, 1);
      goal.ox = w / 2 - mean('nx') * w * goal.s;
      goal.oy = h * (ghosts.length ? 0.42 : 0.5) - mean('ny') * h * goal.s;
      fit(goal);
    };
    SKY.fly = (members) => { if (cv.isConnected) fly(members); };
    SKY.point = (members) => { pointed = members; };
    // A suggestion that lands out of view is brought in, after an accepted one had its moment.
    if (ghosts.length) setTimeout(() => {
      const hidden = ghosts.some((g) => { const [x, y] = pos(g); return x < 20 || x > w - 20 || y < 20 || y > h - wrap.querySelector('.rb-sky-ask').offsetHeight - 30; });
      if (cv.isConnected && hidden && !focus && !drag && !starDrag && !clDrag) fly(sug.tags);
    }, SKY.keep ? 2200 : 700);
    const beginRename = (cl, btn) => {
      renaming = true;
      const input = el('input', 'rb-sky-input');
      input.type = 'text';
      input.maxLength = 40;
      input.placeholder = 'Name this constellation';
      input.value = cl.label;
      btn.replaceWith(input);
      input.focus();
      input.select();
      const done = (save) => {
        if (!renaming) return;
        renaming = false;
        if (save) {
          const text = input.value.trim();
          const custom = !!text && text !== cl.auto;
          cl.label = custom ? text : cl.auto;
          cl.isAuto = !custom;
          nameConstellation(cl.members.map((st) => st.n), custom ? text : '');
          renameSkyRow(cl.members[0].n, cl.label);
        }
        if (tip.isConnected) showClusterTip(cl);
      };
      input.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') done(true);
        else if (e.key === 'Escape') { e.preventDefault(); done(false); }
      });
      input.addEventListener('blur', () => done(true));
    };
    // One search for the posts that carry every tag of a constellation.
    function searchAll(tags) {
      const b = el('button', 'rb-sky-mini rb-sky-search');
      b.type = 'button';
      setTip(b, 'Search all ' + tags.length + ' tags together');
      b.setAttribute('aria-label', 'Search all ' + tags.length + ' tags together');
      b.appendChild(iconNode('search', 14));
      b.addEventListener('click', () => openTag(tags.join(' ')));
      return b;
    }
    const showClusterTip = (cl) => {
      tip.replaceChildren();
      const label = el('button', 'rb-sky-name' + (cl.isAuto ? ' rb-sky-muted' : ''), cl.label);
      label.type = 'button';
      setTip(label, 'Rename constellation');
      label.addEventListener('click', () => beginRename(cl, label));
      const other = el('button', 'rb-sky-mini');
      other.type = 'button';
      setTip(other, 'Another name');
      other.appendChild(iconNode('shuffle', 14));
      other.addEventListener('click', () => {
        const tags = cl.members.map((st) => st.n);
        const [name, turn] = freeSkyName(tags, new Set(clusters.map((c) => c.label)), (cl.turn || 0) + 1);
        Object.assign(cl, { turn, label: name, isAuto: name === cl.auto });
        nameConstellation(tags, cl.isAuto ? '' : name);
        renameSkyRow(tags[0], name);
        showClusterTip(cl);
      });
      tip.append(label, other, searchAll(cl.members.map((st) => st.n)));
      const up = cl.bot > h * 0.78;
      tip.style.left = clampTo(cl.cx, 130, w - 130) + 'px';
      tip.style.top = (up ? cl.top : cl.bot + 8) + 'px';
      tip.style.setProperty('--bridge', '20px');
      tip.classList.toggle('up', up);
      tip.classList.add('on');
    };
    tip.addEventListener('mouseenter', () => clearTimeout(hideT));
    tip.addEventListener('mouseleave', scheduleHide);
    wrap.addEventListener('mouseleave', scheduleHide);
    wrap.addEventListener('mouseleave', () => { mouse.x = -1e4; mouse.y = -1e4; });

    const focusUi = el('div', 'rb-sky-focus');
    const backBtn = el('button', 'rb-sky-back');
    backBtn.type = 'button';
    setTip(backBtn, 'Back');
    backBtn.appendChild(iconNode('back', 18));
    wrap.append(focusUi, backBtn);
    focusUi.addEventListener('click', () => setTimeout(focusPalInput, 0));
    backBtn.addEventListener('click', () => setTimeout(focusPalInput, 0));
    const closeFocus = () => {
      if (!cv.isConnected || !focus || !focus.goal) return false;
      focus.goal = 0;
      wrap.classList.remove('focused');
      focusUi.classList.remove('on');
      backBtn.classList.remove('on');
      return true;
    };
    backBtn.addEventListener('click', closeFocus);
    SKY.closeFocus = closeFocus;
    const enterFocus = (st) => {
      hideTip();
      const all = favsWithTags([st.n]);
      const info = tagInsight(st.n);
      focus = { s: st, k: 0, goal: 1, items: all.slice(0, settings.devFocusPhotos), t: 0, speed: 1, hk: [], hit: [], hover: -1 };
      focus.hk = focus.items.map(() => 0);
      focusUi.replaceChildren();
      const text = el('div');
      text.append(
        el('div', 'rb-sky-fname', st.n.replace(/_/g, ' ')),
        el('div', 'rb-sky-fsub', info.n + (info.n === 1 ? ' favorite' : ' favorites') + (all.length > focus.items.length ? ' · showing ' + focus.items.length : '')),
        el('div', 'rb-sky-fline', info.line)
      );
      const btns = el('div', 'rb-sky-fbtns');
      const mk = (ico, title, fn) => {
        const b = el('button', 'rb-sky-fbtn');
        b.type = 'button';
        setTip(b, title);
        b.appendChild(iconNode(ico, 18));
        b.addEventListener('click', fn);
        return b;
      };
      btns.append(mk('search', 'Search this tag', () => openTag(st.n)));
      if (edgeKeys.some((k) => k.split('|').includes(st.n))) {
        btns.append(mk('x', 'Remove from constellation', () => {
          detachStar(st.n);
          document.dispatchEvent(new CustomEvent('rb-stars'));
        }));
      }
      btns.append(mk('starOff', 'Unstar', () => toggleStarTag(st.n)));
      focusUi.append(text, btns);
      wrap.classList.add('focused');
      requestAnimationFrame(() => { focusUi.classList.add('on'); backBtn.classList.add('on'); });
      setTimeout(focusPalInput, 0);
    };

    const localXY = (e) => {
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    cv.addEventListener('pointerdown', (e) => {
      goal.s = view.s;
      cv.setPointerCapture(e.pointerId);
      const [x, y] = localXY(e);
      const oi = orbitAt(x, y);
      if (oi >= 0) { orbitDown = oi; return; }
      if (sat && Math.hypot(x - sat.sx, y - sat.sy) < 14) {
        sat.ping = performance.now();
        if (!sat.mt || performance.now() - sat.mt > 5200) sat.mt = sat.ping;
        playBeep();
        return;
      }
      if (miniGeo && miniK > 0.3 && !focus && Math.hypot(x - miniGeo.cx, y - miniGeo.cy) < miniGeo.r) { miniDrag = true; hideTip(); miniTo(x, y); return; }
      if (focus) { closeFocus(); return; }
      hideTip();
      const grab = starAt(x, y);
      const ghost = grab ? null : ghostAt(x, y);
      if (ghost) { hoveredGhost = ghost; showGhostTip(ghost); return; }
      if (grab) {
        starDrag = { s: grab, x0: x, y0: y, moved: false };
        cv.style.cursor = 'grabbing';
        return;
      }
      const grabCl = clusterAt(x, y);
      if (grabCl) {
        clDrag = { cl: grabCl, x0: x, y0: y, moved: false, orig: grabCl.members.map((st) => [st.nx, st.ny]) };
        cv.style.cursor = 'grabbing';
        return;
      }
      drag = { x: e.clientX, y: e.clientY, ox: view.ox, oy: view.oy };
    });
    // Click or drag on the round map: the camera centres on that spot of the sky.
    const miniTo = (x, y) => {
      const g = miniGeo;
      if (!g) return;
      const nx = -SKY_PAD + clamp01((x - g.ql) / g.q) * (1 + 2 * SKY_PAD);
      const ny = -SKY_PAD + clamp01((y - g.qt) / g.q) * (1 + 2 * SKY_PAD);
      goal.ox = w / 2 - nx * w * goal.s;
      goal.oy = h / 2 - ny * h * goal.s;
      fit(goal);
    };
    cv.addEventListener('pointermove', (e) => {
      if (miniDrag) { const [mx0, my0] = localXY(e); miniTo(mx0, my0); return; }
      if (clDrag) {
        const [x, y] = localXY(e);
        if (Math.hypot(x - clDrag.x0, y - clDrag.y0) > 4) { if (!clDrag.moved) sfx('grab'); clDrag.moved = true; }
        if (clDrag.moved) {
          const xs = clDrag.orig.map((o) => o[0]);
          const ys = clDrag.orig.map((o) => o[1]);
          const dx = clampTo((x - clDrag.x0) / (w * view.s), 0.01 - SKY_PAD - Math.min(...xs), 0.99 + SKY_PAD - Math.max(...xs));
          const dy = clampTo((y - clDrag.y0) / (h * view.s), 0.01 - SKY_PAD - Math.min(...ys), 0.99 + SKY_PAD - Math.max(...ys));
          clDrag.cl.members.forEach((st, i) => { st.nx = clDrag.orig[i][0] + dx; st.ny = clDrag.orig[i][1] + dy; });
        }
        return;
      }
      if (starDrag) {
        const [x, y] = localXY(e);
        if (Math.hypot(x - starDrag.x0, y - starDrag.y0) > 4) { if (!starDrag.moved) sfx('grab'); starDrag.moved = true; }
        if (starDrag.moved) {
          // Shaking the mouse while holding a star pulls it out of its constellation.
          const sd = starDrag, tn = performance.now();
          (sd.trail || (sd.trail = [])).push([x, y, tn]);
          while (sd.trail.length && tn - sd.trail[0][2] > 450) sd.trail.shift();
          if (!sd.shook && sd.trail.length > 6) {
            let path = 0, rx = 0, ry = 0;
            for (let i = 1; i < sd.trail.length; i++) {
              const dx = sd.trail[i][0] - sd.trail[i - 1][0], dy = sd.trail[i][1] - sd.trail[i - 1][1];
              path += Math.hypot(dx, dy);
              if (i > 1) {
                const px = sd.trail[i - 1][0] - sd.trail[i - 2][0], py = sd.trail[i - 1][1] - sd.trail[i - 2][1];
                if (dx * px < 0 && Math.abs(dx) > 3) rx++;
                if (dy * py < 0 && Math.abs(dy) > 3) ry++;
              }
            }
            const net = Math.hypot(x - sd.trail[0][0], y - sd.trail[0][1]);
            if (path > 160 && net < 45 && Math.max(rx, ry) >= 3) {
              sd.shook = true;
              if (detachStar(sd.s.n)) {
                saveStarPos(sd.s.n, sd.s.nx, sd.s.ny);
                starDrag = null;
                dropTarget = null;
                cv.style.cursor = 'grab';
                document.dispatchEvent(new CustomEvent('rb-stars'));
                return;
              }
            }
          }
          const [sx, sy] = magnet(sd.s, x, y);
          sd.s.nx = clampTo((sx - view.ox) / (w * view.s), 0.01 - SKY_PAD, 0.99 + SKY_PAD);
          sd.s.ny = clampTo((sy - view.oy) / (h * view.s), 0.01 - SKY_PAD, 0.99 + SKY_PAD);
          dropTarget = null;
          let bd = 14; // linking needs a drop right on top of another star
          stars.forEach((o) => {
            if (o === starDrag.s) return;
            const [px, py] = pos(o);
            const dist = Math.hypot(px - x, py - y);
            if (dist < bd) { bd = dist; dropTarget = o; }
          });
        }
        return;
      }
      if (drag) {
        goal.ox = view.ox = drag.ox + (e.clientX - drag.x);
        goal.oy = view.oy = drag.oy + (e.clientY - drag.y);
        fit(view);
        fit(goal);
        cv.style.cursor = 'grabbing';
        return;
      }
      const [x, y] = localXY(e);
      mouse.x = x;
      mouse.y = y;
      if (miniGeo && miniK > 0.3 && !focus && Math.hypot(x - miniGeo.cx, y - miniGeo.cy) < miniGeo.r) { cv.style.cursor = 'crosshair'; return; }
      orbitHover = orbitAt(x, y);
      if (orbitHover >= 0) { clearTimeout(hideT); cv.style.cursor = 'pointer'; return; }
      if (focus) { cv.style.cursor = 'default'; return; }
      const best = starAt(x, y);
      const ghost = best ? null : ghostAt(x, y);
      if (ghost) {
        clearTimeout(hideT);
        cv.style.cursor = 'pointer';
        if (hoveredGhost !== ghost) { hideTip(); hoveredGhost = ghost; showGhostTip(ghost); }
        return;
      }
      if (best) hoveredGhost = null;
      const near = best || hoveredGhost ? null : clusterAt(x, y);
      cv.style.cursor = best ? 'pointer' : 'grab';
      if (best) {
        clearTimeout(hideT);
        hoveredCl = null;
        if (!hovered || hovered.n !== best.n) { hovered = best; showTip(best); }
      } else if (near && !hovered) {
        clearTimeout(hideT);
        hovered = null;
        if (hoveredCl !== near) { hoveredCl = near; showClusterTip(near); }
      } else if (hovered || hoveredCl || hoveredGhost) {
        scheduleHide();
      }
    });
    // Letting go of a dragged star saves where it is; on top of another star it links or cuts the two.
    const dropStar = () => {
      const sd = starDrag;
      const target = dropTarget;
      starDrag = null;
      dropTarget = null;
      if (!sd || !sd.moved) return;
      if (!target) sfx('drop');
      let linkedKey = '';
      if (target) {
        if (toggleStarLink(sd.s.n, target.n)) {
          linkedKey = [sd.s.n, target.n].sort().join('|');
          if (!SKY.pulse) SKY.pulse = new Map();
          SKY.pulse.set(sd.s.n, performance.now());
          SKY.pulse.set(target.n, performance.now());
        }
      }
      saveStarPos(sd.s.n, sd.s.nx, sd.s.ny);
      if (SKY.layout) {
        SKY.layout.pos.set(sd.s.n, [sd.s.nx, sd.s.ny]);
        if (linkedKey) SKY.layout.edges.add(linkedKey);
      }
      if (target) document.dispatchEvent(new CustomEvent('rb-stars'));
    };
    // Letting go of a dragged constellation saves every star where it now sits.
    const dropCluster = () => {
      const cd = clDrag;
      clDrag = null;
      if (!cd || !cd.moved) return;
      sfx('drop');
      cd.cl.members.forEach((st) => {
        saveStarPos(st.n, st.nx, st.ny);
        if (SKY.layout) SKY.layout.pos.set(st.n, [st.nx, st.ny]);
      });
    };
    const endDrag = (e) => {
      miniDrag = false;
      if (orbitDown >= 0) {
        const i = orbitDown;
        orbitDown = -1;
        const [x, y] = localXY(e);
        if (focus && focus.items[i] && orbitAt(x, y) === i) {
          const items = favsWithTags([focus.s.n]);
          const at = items.findIndex((r) => r.id === focus.items[i].id);
          closePalette();
          openViewer(items, Math.max(0, at), true);
        }
        return;
      }
      drag = null;
      dropStar();
      dropCluster();
      cv.style.cursor = 'grab';
    };
    cv.addEventListener('pointerup', endDrag);
    cv.addEventListener('pointercancel', () => { orbitDown = -1; miniDrag = false; drag = null; clDrag = null; starDrag = null; dropTarget = null; cv.style.cursor = 'grab'; });
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (focus) return;
      const [mx, my] = localXY(e);
      const next = clampTo(goal.s * (e.deltaY < 0 ? 1.18 : 1 / 1.18), minZoom, 4);
      const k = next / goal.s;
      goal.ox = mx - (mx - goal.ox) * k;
      goal.oy = my - (my - goal.oy) * k;
      goal.s = next;
      fit(goal);
      hideTip();
      zoomEl.textContent = goal.s.toFixed(1) + '×';
      zoomEl.classList.add('on');
      clearTimeout(zoomT);
      zoomT = setTimeout(() => zoomEl.classList.remove('on'), 900);
    }, { passive: false });
    cv.addEventListener('dblclick', () => { goal.s = 1; goal.ox = 0; goal.oy = 0; fit(goal); hideTip(); });

    // Sky events. They are counted in time spent in the Sky and turn pale and quiet by daylight (night = 1 at night, 0 at midday).
    const nightK = () => clamp01((skyDust - 0.35) / 0.65);
    const spawn = {
      sat: (t) => {
        if (sat) return false;
        const dirx = Math.random() < 0.5 ? 1 : -1;
        const dur = 28000 + Math.random() * 14000;
        sat = { t0: t, x0: dirx > 0 ? -20 : w + 20, y0: h * (0.12 + Math.random() * 0.6), vx: dirx * (w + 40) / dur, vy: (Math.random() - 0.5) * h * 0.25 / dur, dur, ping: -1e9, sx: -1e4, sy: -1e4 };
        return true;
      },
    };
    // Each event can be switched off in Settings; a disabled one never starts, however it is asked for.
    const FX_KEY = { sat: 'fxSat' };
    Object.keys(spawn).forEach((k) => {
      const f = spawn[k];
      spawn[k] = (t, force) => (settings[FX_KEY[k]] === false ? false : f(t, force));
    });
    const CADENCE = { sat: [70000, 150000] };
    const runSkyEvents = (t) => {
      while (SKY.queue && SKY.queue.length) spawn[SKY.queue.shift()](t, true);
      const rate = { rare: 1, often: 0.3 }[settings.devSkyEvents];
      if (!rate) return;
      const F = SKY.fxNext || (SKY.fxNext = {});
      Object.keys(CADENCE).forEach((k) => {
        const [lo, hi] = CADENCE[k];
        if (F[k] == null) F[k] = SKY.openMs + lo * rate * (0.3 + Math.random() * 0.4);
        if (SKY.openMs >= F[k] && spawn[k](t)) F[k] = SKY.openMs + (lo + Math.random() * (hi - lo)) * rate;
      });
    };

    const frameBody = (t) => {
      if (!cv.isConnected) { if (ro) ro.disconnect(); return; }
      const dt = Math.min(48, t - (last || t));
      last = t;
      const mi = new Date().getMinutes();
      if (mi !== lastMin) { lastMin = mi; paintBg(); }

      SKY.openMs = (SKY.openMs || 0) + dt;
      const night = nightK();
      if (!calm) runSkyEvents(t);

      // Wobble: each star's drawn spot chases its real spot on an underdamped spring.
      const [wk, wd] = WOBBLE[settings.devWobble] || WOBBLE.default;
      stars.forEach((st) => {
        if (calm || !wk || st.rx === undefined) { st.rx = st.nx; st.ry = st.ny; st.vx = 0; st.vy = 0; return; }
        for (let i = 0; i < Math.max(1, Math.round(dt / 8)); i++) {
          st.vx = (st.vx + (st.nx - st.rx) * wk) * wd;
          st.vy = (st.vy + (st.ny - st.ry) * wk) * wd;
          st.rx += st.vx;
          st.ry += st.vy;
        }
      });

      if (focus) {
        focus.k += (focus.goal - focus.k) * Math.min(1, dt * 0.01);
        if (!focus.goal && focus.k < 0.01) focus = null;
      }
      const fk = focus ? easeOutCubic(clamp01(focus.k)) : 0;

      // Ease the camera toward where the wheel and double-click want it.
      const f = calm ? 1 : Math.min(1, dt * 0.012);
      view.s += (goal.s - view.s) * f;
      view.ox += (goal.ox - view.ox) * f;
      view.oy += (goal.oy - view.oy) * f;
      fit(view);
      SKY.cam = { s: goal.s, ox: goal.ox, oy: goal.oy };

      if (!antique) ctx.drawImage(bg, 0, 0, w, h);
      if (!calm && !antique) {
        skyGlow(ctx, w * 0.7 + Math.sin(t / 9000) * w * 0.05, h * 0.3 + Math.cos(t / 11000) * h * 0.05, Math.max(w, h) * 0.3, accRgb, 0.05);
        skyGlow(ctx, w * 0.25 + Math.cos(t / 12000) * w * 0.05, h * 0.65 + Math.sin(t / 8000) * h * 0.05, Math.max(w, h) * 0.28, [90, 130, 255], 0.05);
      }

      if (!antique) dustLayers.forEach(({ k, pts }) => {
        const sk = 1 + (view.s - 1) * k;
        const offX = (view.ox - (w - w * view.s) / 2) * k;
        const offY = (view.oy - (h - h * view.s) / 2) * k;
        pts.forEach(([x, y, r, a]) => {
          const px = (((x * w - w / 2) * sk + w / 2 + offX) % w + w) % w;
          const py = (((y * h - h / 2) * sk + h / 2 + offY) % h + h) % h;
          const tw = calm ? 0.8 : 0.5 + 0.5 * Math.sin(t / (500 + a * 1100) + x * 40);
          ctx.fillStyle = 'rgba(214,226,255,' + ((0.18 + a * 0.55) * (0.45 + 0.55 * tw) * skyDust).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(px, py, r * (0.8 + 0.4 * tw), 0, TAU);
          ctx.fill();
        });
      });

      clusters.forEach((cl, gi) => {
        let cx = 0;
        let cy = 0;
        let arrive = 0;
        let top = Infinity;
        let bot = -Infinity;
        cl.members.forEach((st) => {
          const [px, py] = pos(st);
          cx += px;
          cy += py;
          top = Math.min(top, py);
          bot = Math.max(bot, py);
          arrive = Math.max(arrive, SKY.grew.get(st.n) || 0);
        });
        cx /= cl.members.length;
        cy /= cl.members.length;
        let rad = 0;
        cl.members.forEach((st) => { const [px, py] = pos(st); rad = Math.max(rad, Math.hypot(px - cx, py - cy)); });
        Object.assign(cl, { cx, cy, rad, top, bot });
        cl.hk += ((cl === hoveredCl ? 1 : 0) - cl.hk) * Math.min(1, dt * 0.01);
        const lit = cl === hoveredCl || (!!pointed && pointed.includes(cl.members[0].n)) || (!!hovered && cl.members.includes(hovered)) || (!!starDrag && cl.members.includes(starDrag.s)) || (!!clDrag && clDrag.cl === cl);
        cl.lk += ((lit ? 1 : 0) - cl.lk) * Math.min(1, dt * 0.012);
        const born = clamp01((t - arrive) / 1200);
        if (!antique) skyGlow(ctx, cx, cy, rad + 80, accRgb, (0.1 + 0.08 * cl.hk) * born * (calm ? 1 : 0.8 + 0.2 * Math.sin(t / 2400 + gi)));
      });

      // Shooting stars: a short run of two now and then, each with a tapered tail and a bright head.
      if (!calm && !antique && settings.fxShoot && settings.devShootRate > 0 && t > nextShoot) {
        const count = Math.random() < 0.2 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const ang = Math.PI * (0.78 + Math.random() * 0.1);
          shoots.push({
            x: w * (0.3 + Math.random() * 0.8), y: -10 + Math.random() * h * 0.3,
            dx: Math.cos(ang), dy: Math.sin(ang), v: 0.7 + Math.random() * 0.7,
            len: 90 + Math.random() * 90, life: 950 + Math.random() * 600, t0: t + i * 260,
            tint: Math.random() < 0.3 ? [255, 214, 234] : [225, 236, 255],
          });
        }
        nextShoot = t + (3500 + Math.random() * 6500) * (1 + 1.2 * (1 - nightK())) / settings.devShootRate;
      }
      for (let i = shoots.length - 1; i >= 0; i--) {
        const sh = shoots[i];
        const age = (t - sh.t0) / sh.life;
        if (age < 0) continue;
        if (age >= 1) { shoots.splice(i, 1); continue; }
        const dist = (t - sh.t0) * sh.v;
        const hx = sh.x + sh.dx * dist;
        const hy = sh.y + sh.dy * dist;
        const tx = hx - sh.dx * sh.len;
        const ty = hy - sh.dy * sh.len;
        const fade = (age < 0.1 ? age / 0.1 : 1) * (age > 0.7 ? (1 - age) / 0.3 : 1) * (0.4 + 0.6 * nightK());
        const col = sh.tint.join(',');
        ctx.lineCap = 'round';
        [[4, 0.12], [1.8, 0.9]].forEach(([lw, a]) => {
          const sg = ctx.createLinearGradient(tx, ty, hx, hy);
          sg.addColorStop(0, 'rgba(' + col + ',0)');
          sg.addColorStop(1, 'rgba(' + col + ',' + (a * fade).toFixed(3) + ')');
          ctx.strokeStyle = sg;
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(hx, hy);
          ctx.stroke();
        });
        ctx.lineCap = 'butt';
        skyGlow(ctx, hx, hy, 10, sh.tint, 0.8 * fade);
      }

      // Satellite: a slow dot. Steady at night (and it slips into Earth's shadow), a rare glint at dusk and dawn, faint by day. Click it.
      if (sat) {
        const a = (t - sat.t0) / sat.dur;
        if (a >= 1) sat = null;
        else if (antique) {
          // It belongs to the paper: it moves with the map, not with the pane.
          sat.mx = sat.x0 + sat.vx * (t - sat.t0);
          sat.my = sat.y0 + sat.vy * (t - sat.t0);
          sat.sx = sat.mx * view.s + view.ox;
          sat.sy = sat.my * view.s + view.oy;
        }
        else {
          const nk = nightK();
          sat.sx = sat.x0 + sat.vx * (t - sat.t0);
          sat.sy = sat.y0 + sat.vy * (t - sat.t0);
          const edge = Math.min(1, a / 0.04, (1 - a) / 0.04);
          const shadow = nk > 0.5 ? 1 - 0.9 * Math.exp(-Math.pow((a - 0.58) / 0.05, 2)) : 1;
          const flare = (1 - nk) * Math.exp(-Math.pow((a - 0.35) / 0.025, 2));
          const ping = t - sat.ping < 800 ? 1 - (t - sat.ping) / 800 : 0;
          const al = (0.4 + 0.55 * nk) * edge * shadow;
          skyGlow(ctx, sat.sx, sat.sy, 6 + 16 * ping + 10 * flare, [255, 244, 214], 0.3 * al + 0.7 * flare + 0.5 * ping);
          ctx.fillStyle = 'rgba(255,248,228,' + Math.min(1, al + flare).toFixed(3) + ')';
          ctx.fillRect(sat.sx - 1.1, sat.sy - 1.1, 2.4, 2.4);
          if (ping > 0) {
            ctx.strokeStyle = 'rgba(255,248,228,' + (0.6 * ping).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(sat.sx, sat.sy, 4 + 26 * (1 - ping), 0, TAU);
            ctx.stroke();
          }
          // The satellite blinks the message in Morse while it plays.
          if (sat.mt) {
            const mu = (t - sat.mt) / 50;
            if (MORSE_TL.some(([a, b]) => mu >= a && mu < b)) skyGlow(ctx, sat.sx, sat.sy, 22, [255, 248, 228], 0.9);
          }
        }
      }

      // Links: drawn from one end, brighter around the hovered star, with a small spark travelling along each.
      if (!antique) edges.forEach((e) => {
        const k = easeOutCubic(clamp01((t - (SKY.edgeGrew.get(e.key) || 0)) / 900));
        const lk = e.cl ? e.cl.lk : 0;
        if (k <= 0 || lk < 0.01) return;
        const [ax, ay] = pos(e.a);
        const [bx, by] = pos(e.b);
        const lit = !!hovered && (hovered.n === e.a.n || hovered.n === e.b.n);
        const dim = !!hovered && !lit;
        const base = (lit ? 0.85 : dim ? 0.12 : 0.34) * lk;
        const lg = ctx.createLinearGradient(ax, ay, bx, by);
        lg.addColorStop(0, 'rgba(200,214,255,' + (base * 0.5).toFixed(3) + ')');
        lg.addColorStop(0.5, lit ? acc(0.9 * lk) : 'rgba(200,214,255,' + base.toFixed(3) + ')');
        lg.addColorStop(1, 'rgba(200,214,255,' + (base * 0.5).toFixed(3) + ')');
        ctx.strokeStyle = lg;
        ctx.lineWidth = lit ? 1.6 : 1;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax + (bx - ax) * k, ay + (by - ay) * k);
        ctx.stroke();
        if (!calm && k >= 1) {
          const u = (t / 3200 + e.ph) % 1;
          skyGlow(ctx, ax + (bx - ax) * u, ay + (by - ay) * u, 7, [220, 230, 255], (dim ? 0.15 : 0.55) * lk);
        }
      });

      if (sug && !antique) drawGhosts(t);
      if (antique) {
        paintMap({ t, dt, w, h, view, dark: nightK(), calm, mouse, hovered, hoveredGhost, pointed, dropTarget, dragged: starDrag && starDrag.moved ? starDrag.s : null, sat, ghostK: ghostK(t), hidden: focus && fk > 0.01 ? focus.s : null });
      }
      if (fk > 0.01) {
        ctx.fillStyle = (antique ? 'rgba(34,19,8,' : 'rgba(4,5,15,') + ((antique ? 0.82 : 0.72) * fk).toFixed(3) + ')';
        ctx.fillRect(0, 0, w, h);
      }
      const zr = clampTo(Math.sqrt(view.s), 0.8, 1.7);
      stars.forEach((s) => {
        if (antique && !(focus && focus.s === s && fk > 0.01)) return;
        const age = t - (SKY.grew.get(s.n) || 0);
        if (age < 0) return;
        let [px, py0] = pos(s);
        if (!burst.has(s.n)) {
          burst.add(s.n);
          if (!calm && age < 600) {
            for (let i = 0; i < 10; i++) {
              const an = TAU * i / 10 + Math.random();
              const sp = 0.05 + Math.random() * 0.1;
              parts.push({ x: px, y: py0, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, t0: t, life: 700 + Math.random() * 500 });
            }
          }
        }
        const isHover = (!!hovered && hovered.n === s.n) || (!!pointed && pointed.length === 1 && pointed[0] === s.n) || (!!starDrag && starDrag.s === s);
        s.hk += ((isHover ? 1 : 0) - s.hk) * Math.min(1, dt * 0.015);
        const linked = !!hovered && edges.some((e) => (e.a.n === hovered.n && e.b.n === s.n) || (e.b.n === hovered.n && e.a.n === s.n));
        const isFocus = !!focus && focus.s === s;
        let py = py0 + (calm ? 0 : Math.sin(t / 1500 + s.ph) * 1.4);
        if (isFocus) { px += (w / 2 - px) * fk; py += (h * 0.36 - py) * fk; }
        const R = (8.5 + 4 * s.hk) * (0.85 + 0.35 * s.bright) * easeOutBack(clamp01(age / 800)) * zr * (calm ? 1 : 0.88 + 0.12 * Math.sin(t / 700 + s.ph)) * (isFocus ? 1 + 2.4 * fk : 1);
        ctx.globalAlpha = (hovered && !isHover && !linked ? 0.45 : 1) * (focus && !isFocus ? 1 - 0.9 * fk : 1);

        if (age < 1100) {
          const a = age / 1100;
          ctx.strokeStyle = 'rgba(255,255,255,' + ((1 - a) * 0.55).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, 6 + easeOutCubic(a) * 40, 0, TAU);
          ctx.stroke();
        }
        skyGlow(ctx, px, py, R * 4, s.rgb, (0.32 + 0.2 * s.hk) * (0.55 + 0.45 * s.bright));
        if (dropTarget === s && starDrag && starDrag.moved) {
          const [ax, ay] = pos(starDrag.s);
          ctx.save();
          ctx.setLineDash([4, 5]);
          ctx.strokeStyle = acc(0.6);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.restore();
        }
        const pu = SKY.pulse && SKY.pulse.get(s.n);
        if (pu && t - pu < 900) {
          const pa = (t - pu) / 900;
          ctx.strokeStyle = acc((1 - pa) * 0.8);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, R * 2 + easeOutCubic(pa) * 34, 0, TAU);
          ctx.stroke();
        }
        if (dropTarget === s) {
          ctx.strokeStyle = acc(0.85);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, R * 2.6, 0, TAU);
          ctx.stroke();
        }
        if (s.hk > 0.02) {
          skyGlow(ctx, px, py, R * 3.2, accRgb, 0.45 * s.hk);
          ctx.strokeStyle = acc(0.6 * s.hk);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, R * 2 + (calm ? 0 : Math.sin(t / 300) * 2), 0, TAU);
          ctx.stroke();
        }
        // A real star: a soft dot that blinks.
        const tw = calm ? 1 : 0.62 + 0.38 * Math.abs(Math.sin(t / (420 + ((s.ph * 100) % 5) * 110) + s.ph * 5));
        const core = R * 0.4 * (0.9 + 0.2 * tw);
        skyGlow(ctx, px, py, R * 1.7, s.rgb, 0.5 * tw * (0.6 + 0.4 * s.bright));
        const ga = ctx.globalAlpha;
        ctx.globalAlpha = ga * (0.7 + 0.3 * tw) * (0.65 + 0.35 * s.bright);
        ctx.fillStyle = s.hk > 0.5 ? '#fff' : s.tint;
        ctx.beginPath();
        ctx.arc(px, py, core, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(px, py, core * 0.5, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      // Hover: a few blinking dots circle the star, one per favorite (up to 5).
      const dotWant = !focus && !starDrag ? hovered : null;
      if (dotWant && orbit.s !== dotWant) {
        orbit.s = dotWant;
        orbit.n = Math.min(settings.devOrbitDots, favsWithTags([dotWant.n]).length);
        orbit.k = 0;
      }
      orbit.k += ((dotWant && orbit.s === dotWant ? 1 : 0) - orbit.k) * Math.min(1, dt * 0.012);
      if (orbit.k < 0.01 && !dotWant) { orbit.s = null; orbit.n = 0; }
      if (!calm) orbit.t += dt;
      if (orbit.s && orbit.n && orbit.k > 0.02) {
        const [ox, oy] = pos(orbit.s);
        const e1 = easeOutCubic(clamp01(orbit.k));
        ctx.save();
        for (let i = 0; i < orbit.n; i++) {
          const tilt = (i * Math.PI) / orbit.n + 0.35;
          const A = 30 * e1;
          const B = 12 * e1;
          ctx.strokeStyle = 'rgba(' + lite + ',' + ((antique ? 0.35 : 0.1) * e1).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(ox, oy, A, B, tilt, 0, TAU);
          ctx.stroke();
          const ph = (orbit.t / (2600 + i * 480)) * TAU * (i % 2 ? -1 : 1) + i * 2.4;
          const lx = Math.cos(ph) * A;
          const ly = Math.sin(ph) * B;
          const x = ox + lx * Math.cos(tilt) - ly * Math.sin(tilt);
          const y = oy + lx * Math.sin(tilt) + ly * Math.cos(tilt);
          const tw = calm ? 1 : 0.55 + 0.45 * Math.abs(Math.sin(t / 300 + i * 2));
          if (!antique) skyGlow(ctx, x, y, 7, [255, 255, 255], 0.55 * tw * e1);
          ctx.fillStyle = 'rgba(' + lite + ',' + (0.95 * tw * e1).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(x, y, 1.7, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }

      // Focus: the favorites of the chosen star orbit it slowly, and can be clicked.
      if (focus && fk > 0.02) {
        const n = focus.items.length;
        const cx = w / 2;
        const cy = h * 0.36;
        focus.hover = focus.hit.findIndex((o) => o && Math.hypot(o.x - mouse.x, o.y - mouse.y) < o.r + 6);
        orbitHover = focus.hover;
        focus.speed += ((focus.hover >= 0 ? 0 : 1) - focus.speed) * Math.min(1, dt * 0.014);
        if (!calm) focus.t += dt * focus.speed;
        const A0 = Math.min(w * 0.3, 170);
        const draws = [];
        focus.hit = [];
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.1 * fk).toFixed(3) + ')';
        ctx.lineWidth = 1;
        focus.items.forEach((r, i) => {
          const A = A0 * (0.62 + 0.38 * (i % 2)) * fk;
          const B = A * 0.4;
          const tilt = (i * Math.PI) / n + 0.25;
          ctx.beginPath();
          ctx.ellipse(cx, cy, A, B, tilt, 0, TAU);
          ctx.stroke();
          const ph = (focus.t / (14000 + i * 1800)) * TAU * (i % 2 ? -1 : 1) + i * 2.1;
          const lx = Math.cos(ph) * A;
          const ly = Math.sin(ph) * B;
          const x = cx + lx * Math.cos(tilt) - ly * Math.sin(tilt);
          const y = cy + lx * Math.sin(tilt) + ly * Math.cos(tilt);
          focus.hk[i] += ((focus.hover === i ? 1 : 0) - focus.hk[i]) * Math.min(1, dt * 0.02);
          const depth = Math.sin(ph);
          const rad = (19 + 4 * depth + 7 * focus.hk[i]) * fk;
          focus.hit[i] = { x, y, r: rad };
          draws.push({ r, i, x, y, rad, depth });
        });
        ctx.restore();
        draws.sort((p, q) => p.depth - q.depth).forEach(({ r, i, x, y, rad }) => {
          const im = thumbImg(r);
          ctx.save();
          ctx.globalAlpha = fk;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, TAU);
          ctx.fillStyle = '#0b0d1c';
          ctx.fill();
          ctx.clip();
          if (im.complete && im.naturalWidth) {
            const side = Math.min(im.naturalWidth, im.naturalHeight);
            ctx.drawImage(im, (im.naturalWidth - side) / 2, (im.naturalHeight - side) / 2, side, side, x - rad, y - rad, rad * 2, rad * 2);
          }
          ctx.restore();
          ctx.save();
          ctx.globalAlpha = fk;
          ctx.strokeStyle = focus.hk[i] > 0.4 ? acc(0.9) : 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, TAU);
          ctx.stroke();
          ctx.restore();
        });
      }

      const labelA = antique ? 0 : clamp01((view.s - 1.15) / 0.35); // the map writes its own names
      if (labelA > 0.01) {
        ctx.save();
        ctx.font = '600 11px ' + fontFam;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
        ctx.shadowColor = 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = 8;
        ctx.fillStyle = 'rgba(232,238,255,' + (0.9 * labelA).toFixed(3) + ')';
        clusters.forEach((cl) => {
          if (cl.label && cl !== hoveredCl) ctx.fillText(cl.label.toUpperCase(), cl.cx, cl.bot + 30);
        });
        ctx.restore();
      }

      // Round map: the whole 3 x 3 sky in a circle, with the part you see outlined. Click or drag to jump.
      miniK += ((!focus && goal.s > 0.36 ? 1 : 0) - miniK) * Math.min(1, dt * 0.012);
      if (miniK > 0.02) {
        const r = 52;
        const mcx = r + 16;
        const mcy = r + 16;
        const q = r * Math.SQRT2;
        const ql = mcx - q / 2;
        const qt = mcy - q / 2;
        const W = 1 + 2 * SKY_PAD;
        const mxf = (nx) => ql + ((nx + SKY_PAD) / W) * q;
        const myf = (ny) => qt + ((ny + SKY_PAD) / W) * q;
        ctx.save();
        ctx.globalAlpha = miniK;
        ctx.beginPath();
        ctx.arc(mcx, mcy, r, 0, TAU);
        ctx.fillStyle = antique ? 'rgba(52,32,16,.88)' : 'rgba(6,8,22,0.72)';
        ctx.fill();
        ctx.clip();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1;
        ctx.strokeRect(mxf(0), myf(0), q / W, q / W);
        stars.forEach((s) => {
          ctx.fillStyle = 'rgba(235,240,255,' + (0.55 + 0.4 * s.bright).toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(mxf(s.nx), myf(s.ny), 1.3 + s.bright, 0, TAU);
          ctx.fill();
        });
        const vx0 = clampTo(-view.ox / (w * view.s), -SKY_PAD, 1 + SKY_PAD);
        const vx1 = clampTo((w - view.ox) / (w * view.s), -SKY_PAD, 1 + SKY_PAD);
        const vy0 = clampTo(-view.oy / (h * view.s), -SKY_PAD, 1 + SKY_PAD);
        const vy1 = clampTo((h - view.oy) / (h * view.s), -SKY_PAD, 1 + SKY_PAD);
        ctx.strokeStyle = acc(0.9);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mxf(vx0), myf(vy0), mxf(vx1) - mxf(vx0), myf(vy1) - myf(vy0));
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = miniK;
        ctx.strokeStyle = 'rgba(255,255,255,0.24)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(mcx, mcy, r, 0, TAU);
        ctx.stroke();
        ctx.restore();
        miniGeo = { cx: mcx, cy: mcy, r, ql, qt, q };
      } else {
        miniGeo = null;
      }

      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        const age = (t - p.t0) / p.life;
        if (age >= 1) { parts.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.97;
        p.vy *= 0.97;
        ctx.fillStyle = 'rgba(255,236,200,' + (1 - age).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.6 * (1 - age) + 0.2, 0, TAU);
        ctx.fill();
      }
      requestAnimationFrame(frame);
    };
    // A failure in the draw loop is shown in the pane instead of leaving it blank.
    const frame = (t) => {
      try { frameBody(t); } catch (e) {
        console.error('[Realbooru Enhancer] Sky:', e);
        { const h = el('div', 'rb-sky-hint', 'Sky error: ' + (e && e.message ? e.message : e) + '\n' + String(e && e.stack || '').split('\n').slice(1, 6).map(stackLine).join('\n')); h.style.whiteSpace = 'pre-wrap'; wrap.appendChild(h); }
      }
    };
    requestAnimationFrame(frame);
  }

