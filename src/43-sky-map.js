  /* ==========================================================================
   * the Sky as an antique map (1.65.0): Settings > Sky > Sky style.
   * Same stars, links and gestures as the night Sky. Only the drawing is replaced.
   * ======================================================================== */
  const antiqueSky = () => settings.skyStyle === 'antique';
  const MAP_INK = [58, 34, 18], MAP_PEN = '#3a2212', MAP_PAPER = '#efdcae';
  const MAP_SERIF = '"IM Fell English", Georgia, serif', MAP_CAPS = '"IM Fell English SC", Georgia, serif';
  const mapInk = (a) => 'rgba(' + MAP_INK.join(',') + ',' + a + ')';
  // The accent as an old ink: mixed down, so any accent reads on paper.
  const mapAccent = () => rgbStr(hexToRgb(settings.accentColor).map((v, i) => Math.round(v * 0.58 + MAP_INK[i] * 0.42)));

  // Engravings: [outline, detail lines], about 200 units wide.
  const MAP_FIG = {
    crown: ['M-80 40L-96 -40L-50 2L-32 -66L0 -6L32 -66L50 2L96 -40L80 40Q0 62 -80 40Z M-82 44Q0 68 82 44L79 66Q0 90 -79 66Z',
      'M-102 -48a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M-39 -76a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M25 -76a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M90 -48a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M0 18l9 13l-9 13l-9 -13zM-46 14l7 10l-7 10l-7 -10zM46 14l7 10l-7 10l-7 -10z'],
    whale: ['M-118 12C-112 -48 -30 -64 34 -34C70 -16 88 -26 98 -52C82 -58 78 -72 84 -84C98 -82 108 -74 112 -62C122 -74 138 -76 150 -70C148 -54 134 -46 118 -46C118 -20 108 0 92 18C62 54 -30 66 -78 46C-104 38 -118 28 -118 12Z M-20 34C-14 62 8 74 24 72C22 58 14 44 4 34Z',
      'M-116 14C-96 24 -76 22 -58 10M-66 -8a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M-72 -16q10 -8 20 0M-60 -52C-62 -80 -84 -88 -92 -76M-60 -52C-58 -82 -36 -90 -28 -78M-60 -52V-88M-96 30Q-60 46 -28 40M-84 38Q-56 50 -34 48'],
    bow: ['M-34 -104C62 -84 62 84 -34 104C40 64 40 -64 -34 -104Z M84 -9L112 0L84 9L92 0Z', 'M-34 -104L-66 0L-34 104M-84 0H92M-84 0l-14 -11h16l14 11l-14 11h-16zM38 -12H50M38 -6H50M38 6H50M38 12H50'],
    cloud: ['M-96 30C-128 22 -124 -24 -88 -22C-88 -58 -40 -70 -22 -44C-4 -80 54 -72 56 -36C92 -48 122 -10 96 12C108 38 72 54 52 38C34 60 0 58 -14 40C-36 60 -80 56 -96 30Z',
      'M-60 -4q12 -16 26 -4M-52 14q12 10 24 0M2 -22q14 -14 28 -2M20 10q12 10 26 0M62 -14q10 -4 14 6M-70 62l-8 22M-44 66l-9 26M-16 62l-8 22M12 64l-9 26M40 62l-8 22M66 56l-8 22'],
    paw: ['M0 -6C34 -6 62 34 50 58C38 78 18 62 0 62C-18 62 -38 78 -50 58C-62 34 -34 -6 0 -6Z M-66 -22c16 -8 30 12 26 30c-6 16 -26 10 -32 -4c-4 -10 -2 -22 6 -26Z M66 -22c-16 -8 -30 12 -26 30c6 16 26 10 32 -4c4 -10 2 -22 -6 -26Z M-28 -66c18 -2 24 24 16 40c-10 12 -26 2 -28 -14c-2 -12 2 -24 12 -26Z M28 -66c-18 -2 -24 24 -16 40c10 12 26 2 28 -14c2 -12 -2 -24 -12 -26Z',
      'M-72 -26q-6 -12 0 -22M72 -26q6 -12 0 -22M-30 -70q-4 -12 4 -22M30 -70q4 -12 -4 -22M-24 34q24 -26 48 0'],
    crater: ['M-92 0C-88 -46 -30 -58 6 -54C58 -50 96 -30 92 4C88 44 34 56 -8 54C-56 52 -96 36 -92 0Z M-60 4C-54 -22 -20 -32 6 -30C40 -28 64 -14 60 6C54 28 22 34 -6 32C-36 30 -62 22 -60 4Z',
      'M-104 -20l-24 -8M-84 -46l-18 -18M-44 -62l-10 -24M8 -66l2 -26M56 -58l12 -22M96 -30l24 -12M106 12l26 4M80 44l20 16M30 64l8 22M-30 64l-8 22M-78 46l-20 16M-104 18l-24 6M-20 4l10 -9l10 9M4 12l12 -11l12 11'],
    goblet: ['M-58 -78H58C60 -20 34 8 8 14V56C30 60 44 66 46 78H-46C-44 66 -30 60 -8 56V14C-34 8 -60 -20 -58 -78Z', 'M-55 -56Q0 -40 55 -56M-10 24h20M-12 32h24M-10 40h20M-30 -34l6 10l-6 10l-6 -10zM0 -28l6 10l-6 10l-6 -10zM30 -34l6 10l-6 10l-6 -10z'],
    belt: ['M-108 -20C-60 -38 60 -38 108 -20V16C60 -2 -60 -2 -108 16Z M-22 -44H22V8H-22Z', 'M-12 -32H12V-4H-12ZM0 -18H26M-92 -4a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M-72 -8a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M-52 -11a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M34 -26L100 -13M34 -9L100 6'],
    veil: ['M-84 -60C-40 -82 40 -82 84 -60C62 -20 92 20 72 72C52 52 42 82 22 68C6 86 -14 62 -30 78C-46 58 -62 82 -78 66C-60 20 -100 -20 -84 -60Z', 'M-56 -66C-40 -20 -60 20 -48 64M-20 -74C-10 -20 -24 20 -14 66M18 -74C28 -20 10 20 24 62M54 -68C44 -20 62 20 54 58M-84 -60a7 7 0 1 0 -8 -10M84 -60a7 7 0 1 1 8 -10'],
    sun: ['M44 0C44 24 24 44 0 44C-24 44 -44 24 -44 0C-44 -24 -24 -44 0 -44C24 -44 44 -24 44 0Z', 'M50 -6L92 0L50 6ZM48 13L67 28L43 25ZM40 30L65 65L30 40ZM25 43L28 67L13 48ZM6 50L0 92L-6 50ZM-13 48L-28 67L-25 43ZM-30 40L-65 65L-40 30ZM-43 25L-67 28L-48 13ZM-50 6L-92 0L-50 -6ZM-48 -13L-67 -28L-43 -25ZM-40 -30L-65 -65L-30 -40ZM-25 -43L-28 -67L-13 -48ZM-6 -50L-0 -92L6 -50ZM13 -48L28 -67L25 -43ZM30 -40L65 -65L40 -30ZM43 -25L67 -28L48 -13Z M-20 -10q6 -6 12 0M8 -10q6 -6 12 0M0 -8L-5 10H4M-16 20q16 12 32 0'],
  };
  // A word in the name picks the engraving; other names get one by chance, always the same.
  const MAP_WORDS = [['crown', /crown|corona|matrona|domina/], ['whale', /drift|pelican|otter|whale|lactea|fons|diluvium|fountain/], ['bow', /\barc\b|lyra|falcon|vincula|catena/], ['cloud', /nebula|cloud|weather|pluvia|expanse/],
    ['paw', /ursa|bear|cat\b|hound|paw/], ['crater', /crater|impact|terra|porta/], ['goblet', /gula|fauces|silentium|throat|funnel|goblet/], ['belt', /belt|knot|nodus/], ['veil', /veil|vestis|wardrobe|peacock|seamstress/], ['sun', /nova|meteor|eclipse|cluster|lux|sun|luna|moon/]];
  function mapFigure(name) {
    const hit = MAP_WORDS.find(([, re]) => re.test(name.toLowerCase()));
    return hit ? hit[0] : MAP_WORDS[hashStr(name) % MAP_WORDS.length][0];
  }
  const MAP_SHIP = ['M-30 8H28L34 0C32 16 24 24 14 24H-18C-26 22 -30 16 -30 8Z M-18 -30Q2 -22 -4 2H-24Q-12 -12 -18 -30Z M2 -38Q26 -24 18 2H-2Q10 -16 2 -38Z', 'M-14 8V-38M8 8V-46M-14 -38l-12 4l12 4M8 -46l-13 4l13 4M28 2L44 -10M-26 14H24'];
  const MAP_SERPENT = [
    'M-120 20C-120 -30 -98 -58 -74 -54C-54 -62 -34 -52 -26 -38L-46 -34L-30 -28C-44 -20 -60 -24 -70 -30C-84 -24 -90 0 -88 20Z M-40 20C-36 -28 24 -28 30 20H8C4 -2 -16 -2 -20 20Z M56 20C60 -12 104 -12 110 20H92C88 4 78 4 74 20Z M128 20C130 2 142 -10 156 -26C152 -36 158 -46 170 -50C168 -40 174 -34 184 -34C180 -22 170 -18 162 -18C152 -4 148 8 148 20Z',
    'M-66 -44a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M-88 -56l-8 -14l14 8l2 -14l8 16M-112 -20h20M-116 -6h24M-118 8h28M-26 -4l12 8M-6 -16l0 14M14 -8l-10 10M-146 24q12 -9 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0M-130 34q12 -9 24 0t24 0M-20 34q12 -9 24 0t24 0t24 0M100 34q12 -9 24 0t24 0',
  ];


  // An eight-pointed engraved star: one half of every ray is inked.
  function mapStar(ctx, x, y, R, color, a) {
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha *= a; ctx.lineWidth = .8; ctx.strokeStyle = ctx.fillStyle = color;
    for (const long of [0, 1]) for (let i = 0; i < 4; i++) {
      const an = i * TAU / 4 + (long ? 0 : TAU / 8), q = long ? R : R * .62, b = R * .27;
      const P = (r, t) => [Math.cos(t) * r, Math.sin(t) * r];
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(...P(b, an - TAU / 8)); ctx.lineTo(...P(q, an)); ctx.closePath(); ctx.fillStyle = MAP_PAPER; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(...P(b, an + TAU / 8)); ctx.lineTo(...P(q, an)); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // The vellum: grain, stains and folds, painted once.
  let mapPaper = null;
  function vellum() {
    if (mapPaper) return mapPaper;
    const W = 1840, H = 1220, paper = document.createElement('canvas');
    paper.width = W;
    paper.height = H;
    const p = paper.getContext('2d'), r = seededRandom(7);
    p.fillStyle = '#dcc48f'; p.fillRect(0, 0, W, H);
    const blot = (x, y, R, c, a) => { const g = p.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); p.fillStyle = g; p.fillRect(x - R, y - R, R * 2, R * 2); };
    for (let i = 0; i < 90; i++) blot(r() * W, r() * H, 60 + r() * 260, i % 2 ? '246,229,185' : '160,112,55', 0.05 + r() * 0.13);
    for (let i = 0; i < 9000; i++) { p.fillStyle = `rgba(${i % 3 ? '92,58,24' : '255,243,210'},${r() * 0.16})`; p.fillRect(r() * W, r() * H, 1 + r() * 2, 1); }
    for (let i = 0; i < 26; i++) blot(r() * W, r() * H, 3 + r() * 9, '104,60,20', 0.35);
    [[1010, 520], [180, 960]].forEach(([x, y]) => { p.strokeStyle = 'rgba(120,72,28,.16)'; for (let i = 0; i < 5; i++) { p.lineWidth = 1 + r() * 4; p.beginPath(); p.arc(x + r() * 4, y + r() * 4, 62 + r() * 5, r() * 6, r() * 6 + 4); p.stroke(); } });
    const fold = (x, y, w, h) => { const g = w < h ? p.createLinearGradient(x, 0, x + w, 0) : p.createLinearGradient(0, y, 0, y + h); [[0, '90,54,20', 0], [.48, '90,54,20', .2], [.52, '255,244,214', .35], [1, '255,244,214', 0]].forEach(([o, c, a]) => g.addColorStop(o, `rgba(${c},${a})`)); p.fillStyle = g; p.fillRect(x, y, w, h); };
    [W / 3, W * 2 / 3].forEach((x) => fold(x - 14, 0, 28, H)); fold(0, H * .55, W, 28);
    return (mapPaper = paper);
  }

  const mapPaths = new Map();
  const mapPath = (d) => { if (!mapPaths.has(d)) mapPaths.set(d, new Path2D(d)); return mapPaths.get(d); };
  function engrave(ctx, [shape, detail], x, y, s, a, tint) {
    const body = mapPath(shape);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineCap = ctx.lineJoin = 'round';
    if (tint) { ctx.fillStyle = tint; ctx.globalAlpha = a * 0.3; ctx.fill(body); }
    ctx.globalAlpha = a;
    ctx.save();
    ctx.clip(body);
    ctx.strokeStyle = mapInk(0.42);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let i = -40; i < 260; i += 5) { ctx.moveTo(i, -110); ctx.lineTo(i - 110, 110); }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = MAP_PEN;
    ctx.lineWidth = 1.5;
    ctx.stroke(body);
    ctx.lineWidth = 1;
    ctx.stroke(mapPath(detail));
    ctx.restore();
  }
  // The uneven tinted outline around a constellation. `pts` are its stars.
  function mapRegion(pts, seed, pad) {
    const r = seededRandom(seed), n = 22, out = [];
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    for (let i = 0; i < n; i++) {
      const dx = Math.cos((i / n) * TAU), dy = Math.sin((i / n) * TAU);
      const d = Math.max(...pts.map(([x, y]) => (x - cx) * dx + (y - cy) * dy)) + pad * (1 + r() * 0.35);
      out.push([cx + dx * d, cy + dy * d]);
    }
    const path = new Path2D(), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    path.moveTo(...mid(out[n - 1], out[0]));
    out.forEach((q, i) => path.quadraticCurveTo(...q, ...mid(q, out[(i + 1) % n])));
    return { path, cx, cy, bottom: Math.max(...out.map((q) => q[1])) };
  }
  function mapWash(ctx, path, tint, a) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = ctx.strokeStyle = tint;
    ctx.globalAlpha = 0.34 * a;
    ctx.fill(path);
    ctx.clip(path);
    [[16, 0.16], [7, 0.24], [2.5, 0.4]].forEach(([lw, al]) => { ctx.lineWidth = lw; ctx.globalAlpha = al * a; ctx.stroke(path); });
    ctx.restore();
  }
  const mapLine = (ctx, ...p) => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.stroke(); };
  const mapRing = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); };
  function mapText(ctx, text, x, y, font, color, gap) {
    ctx.font = font;
    if ('letterSpacing' in ctx) ctx.letterSpacing = (gap || 0) + 'px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(226,204,154,.75)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }
  function loadMapFont() {
    if (document.getElementById('rb-mapfont') || !document.head) return;
    const link = document.createElement('link');
    link.id = 'rb-mapfont';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap';
    // Canvas text does not ask for a font by itself.
    link.onload = () => ['16px ' + MAP_SERIF, 'italic 16px ' + MAP_SERIF, '16px ' + MAP_CAPS].forEach((f) => { document.fonts.load(f).catch(() => {}); });
    document.head.appendChild(link);
  }

  // Draws one frame of the map: paper, regions, links, stars, names, frame and light. Coordinates are canvas pixels at zoom 1.
  function mapPainter(ctx, { stars, edges, clusters, ghosts, ghostLinks }) {
    loadMapFont();
    const red = mapAccent(), size = (s) => 6.5 + 6.5 * (s.bright || 0);
    const widths = new Map(), flame = [0.5, 0.45];
    let place = null; // where the decorations go, chosen once per size so that they miss the stars
    const lone = stars.filter((s) => !clusters.some((cl) => cl.members.includes(s)));

    const textWidth = (text, font) => {
      const key = font + text;
      if (!widths.has(key) || !document.fonts.check(font)) { ctx.font = font; widths.set(key, ctx.measureText(text).width); }
      return widths.get(key);
    };
    const settle = (w, h) => {
      const all = [...stars, ...ghosts].map((s) => [s.nx * w, s.ny * h]);
      const gap = (x, y) => Math.min(1e4, ...all.map((p) => Math.hypot(p[0] - x, p[1] - y)));
      const near = (x0, y0, need) => {
        let best = null, bd = Infinity;
        for (let gx = -0.85; gx <= 1.85; gx += 0.1) {
          for (let gy = -0.85; gy <= 1.85; gy += 0.1) {
            const x = gx * w, y = gy * h, d = Math.hypot(x - x0, y - y0);
            if (d < bd && gap(x, y) > need && !taken.some((t) => Math.hypot(t[0] - x, t[1] - y) < t[2] + need)) { bd = d; best = [x, y, need]; }
          }
        }
        if (best) taken.push(best);
        return best;
      };
      const taken = [];
      const clear = !all.some(([x, y]) => Math.abs(x - w / 2) < 240 && y > 0 && y < 130);
      const banner = [w / 2, clear ? 66 : Math.min(...all.map((p) => p[1])) - 90];
      taken.push([...banner, 150]);
      place = { w, h, banner, rose: near(w * 0.5, h * 0.72, 95), serpent: near(w * 1.3, h * 1.15, 190), blank: near(-w * 0.3, h, 130) };
    };

    const chartLines = (w, h) => {
      const x = w / 2, y = h / 2, far = Math.hypot(w, h) * 1.6;
      ctx.strokeStyle = mapInk(0.2);
      ctx.lineWidth = 0.8;
      for (let r = 110; r < far; r += 110) mapRing(ctx, x, y, r);
      for (let i = 0; i < 24; i++) { const c = Math.cos((i * TAU) / 24), s = Math.sin((i * TAU) / 24); mapLine(ctx, x + c * 110, y + s * 110, x + c * far, y + s * far); }
      // The ecliptic: a graduated band across the sheet.
      const er = h * 2.4, ey = y - er + h * 0.1;
      ctx.save();
      ctx.strokeStyle = red;
      ctx.globalAlpha = 0.3;
      mapRing(ctx, x + w * 0.15, ey, er - 5);
      mapRing(ctx, x + w * 0.15, ey, er + 5);
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 10;
      ctx.setLineDash([14, 14]);
      mapRing(ctx, x + w * 0.15, ey, er);
      ctx.restore();
    };
    const rose = (x, y, R) => {
      ctx.strokeStyle = mapInk(0.65);
      ctx.lineWidth = 1;
      [0.66, 0.72, 0.3].forEach((k) => mapRing(ctx, x, y, R * k));
      for (let i = 0; i < 32; i++) { const c = Math.cos((i * TAU) / 32) * R, s = Math.sin((i * TAU) / 32) * R; mapLine(ctx, x + c * 0.66, y + s * 0.66, x + c * 0.72, y + s * 0.72); }
      mapStar(ctx, x, y, R, '#33566a', 1);
      ctx.save();
      ctx.translate(x, y - R - 12);
      ctx.fillStyle = red;
      ctx.fill(mapPath('M0 -16C8 -8 6 -2 2 4C8 -4 16 -4 14 4C12 8 8 6 8 3C6 8 3 8 2 8V12H-2V8C-3 8 -6 8 -8 3C-8 6 -12 8 -14 4C-16 -4 -8 -4 -2 4C-6 -2 -8 -8 0 -16Z'));
      ctx.restore();
    };
    const banner = (x, y, s) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = MAP_PEN;
      ctx.lineWidth = 1.4;
      const part = (d, fill) => { ctx.fillStyle = fill; ctx.fill(mapPath(d)); ctx.stroke(mapPath(d)); };
      [-1, 1].forEach((m) => {
        part('M' + m * 170 + ' -8L' + m * 232 + ' -14L' + m * 216 + ' 10L' + m * 232 + ' 36L' + m * 170 + ' 38Z', '#c9a96c');
        part('M' + m * 170 + ' 38L' + m * 190 + ' 24V37Z', '#6b431f');
      });
      part('M-190 -26Q0 -46 190 -26V24Q0 4 -190 24Z', '#eedaa8');
      ctx.lineWidth = 0.7;
      ctx.stroke(mapPath('M-184 -20Q0 -40 184 -20M-184 18Q0 -2 184 18'));
      ctx.fillStyle = MAP_PEN;
      ctx.textAlign = 'center';
      ctx.font = '25px ' + MAP_CAPS;
      ctx.fillText('Cœlum Realboorum', 0, -3);
      mapText(ctx, 'A new and most exact chart of the favorites, ' + new Date().getFullYear(), 0, 40, 'italic 15px ' + MAP_SERIF, MAP_PEN);
      ctx.restore();
    };
    // The graduated frame stays at the edge of the view, and its scale slides with the map.
    const frame = (w, h, view) => {
      const B = 14, u = 50 * view.s, x0 = view.ox % (u * 2), y0 = view.oy % (u * 2);
      ctx.fillStyle = '#e3cd98';
      ctx.fillRect(0, 0, w, B); ctx.fillRect(0, h - B, w, B); ctx.fillRect(0, 0, B, h); ctx.fillRect(w - B, 0, B, h);
      ctx.fillStyle = MAP_PEN;
      for (let x = x0 - u * 2; x < w; x += u * 2) { ctx.fillRect(x, 4, u, 6); ctx.fillRect(x, h - 10, u, 6); }
      for (let y = y0 - u * 2; y < h; y += u * 2) { ctx.fillRect(4, y, 6, u); ctx.fillRect(w - 10, y, 6, u); }
      ctx.strokeStyle = MAP_PEN;
      ctx.lineWidth = 1;
      [4, 10].forEach((o) => ctx.strokeRect(o, o, w - 2 * o, h - 2 * o));
      ctx.lineWidth = 2;
      ctx.strokeRect(B, B, w - 2 * B, h - 2 * B);
      [[0, 0], [w - B, 0], [0, h - B], [w - B, h - B]].forEach(([x, y]) => {
        ctx.fillStyle = '#e3cd98';
        ctx.fillRect(x, y, B, B);
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 1, y + 1, B - 2, B - 2);
        mapStar(ctx, x + B / 2, y + B / 2, 6, red, 1);
      });
    };
    // Daylight, or a candle that follows the pointer once it is dark outside.
    const lighting = (w, h, t, dark, mouse, dt, calm) => {
      const R = Math.max(w, h), to = mouse.x > -1e3 ? [mouse.x / w, mouse.y / h] : [0.5, 0.45];
      flame.forEach((v, i) => { flame[i] = calm ? 0.45 : v + (to[i] - v) * Math.min(1, dt * 0.005); });
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      let g = ctx.createRadialGradient(w / 2, h / 2, R * 0.3, w / 2, h / 2, R * 0.75);
      g.addColorStop(0, 'rgba(120,70,25,0)');
      g.addColorStop(1, 'rgba(96,52,16,.55)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      if (dark > 0.01) {
        const f = calm ? 1 : 1 + 0.025 * Math.sin(t / 130) + 0.02 * Math.sin(t / 47);
        g = ctx.createRadialGradient(flame[0] * w, flame[1] * h, 0, flame[0] * w, flame[1] * h, R * 0.72 * f);
        [[0, '#ffdf9e'], [0.35, '#d99a55'], [0.7, '#96643b'], [1, '#5f3d28']].forEach(([o, c]) => g.addColorStop(o, c));
        ctx.globalAlpha = dark;
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    };

    return ({ t, dt, w, h, view, dark, calm, mouse, hovered, hoveredGhost, pointed, dropTarget, dragged, sat, ghostK, hidden }) => {
      if (!place || place.w !== w || place.h !== h) settle(w, h);
      const at = (s) => [(s.rx ?? s.nx) * w, (s.ry ?? s.ny) * h];
      const lit = (names) => !!pointed && pointed.includes(names);
      ctx.save();
      ctx.translate(view.ox, view.oy);
      ctx.scale(view.s, view.s);
      ctx.drawImage(vellum(), -w, -h, 3 * w, 3 * h);
      chartLines(w, h);
      const deco = Math.min(1, w / 520);
      banner(...place.banner, deco);
      if (place.rose) rose(place.rose[0], place.rose[1], 46);
      if (place.serpent) { engrave(ctx, MAP_SERPENT, place.serpent[0], place.serpent[1], 1, 0.85, '#5e8f86'); mapText(ctx, 'Hic sunt gooneres', place.serpent[0], place.serpent[1] + 64, 'italic 22px ' + MAP_SERIF, MAP_PEN, 1); }
      if (place.blank) mapText(ctx, 'Terra nondum stellata', place.blank[0], place.blank[1], 'italic 22px ' + MAP_SERIF, mapInk(0.7), 1);

      // Regions first, then links, so that neighbours overlap like washes.
      const boxes = [], names = [];
      const free = (b) => !boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
      const fs = (px) => px / Math.pow(view.s, 0.55); // names grow slower than the map
      stars.forEach((s) => { const [x, y] = [s.nx * w, s.ny * h], R = size(s) + 2; boxes.push([x - R, y - R, x + R, y + R]); });
      const born = (s) => clamp01((t - (SKY.grew.get(s.n) || 0)) / 800);
      const groups = clusters.map((cl) => ({ name: cl.label, tint: cl.tint, seed: hashStr(cl.members[0].n), pts: cl.members.map(at), k: Math.min(...cl.members.map(born)), on: cl.hk > 0.5 || lit(cl.members[0].n) }));
      groups.forEach((g) => {
        const r = mapRegion(g.pts, g.seed, 30), rad = Math.max(...g.pts.map((p) => Math.hypot(p[0] - r.cx, p[1] - r.cy)));
        mapWash(ctx, r.path, g.tint, g.k * (g.on ? 1.35 : 1));
        engrave(ctx, MAP_FIG[mapFigure(g.name)], r.cx, r.cy, clampTo((rad + 12) / 100, 0.42, 1.8), 0.48 * g.k);
        names.push([g.name, r.cx, r.bottom + fs(15), fs(19), g.on ? red : MAP_PEN, g.k]);
      });
      if (ghosts.length && ghostK > 0) {
        const pts = ghosts.map(at), r = mapRegion(pts, 7, 24), name = SKY.sug ? SKY.sug.name : '';
        engrave(ctx, MAP_FIG[mapFigure(name)], r.cx, r.cy, 0.95, 0.22 * ghostK);
        ctx.save();
        ctx.globalAlpha = ghostK;
        ctx.strokeStyle = lit(ghosts[0].n) || hoveredGhost ? red : mapInk(0.85);
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 6]);
        ghostLinks.forEach(([a, b]) => mapLine(ctx, ...at(a), ...at(b)));
        ctx.restore();
        ghosts.forEach((g) => { const [x, y] = at(g); mapStar(ctx, x, y, g === hoveredGhost ? 11 : 9, g === hoveredGhost ? red : MAP_PEN, 0.6 * ghostK); boxes.push([x - 7, y - 7, x + 7, y + 7]); });
        names.push([name + '?', r.cx, r.bottom + fs(17), fs(19), lit(ghosts[0].n) ? red : MAP_PEN, ghostK]);
      }
      edges.forEach((e) => {
        const k = easeOutCubic(clamp01((t - (SKY.edgeGrew.get(e.key) || 0)) / 900)), on = !!hovered && (hovered === e.a || hovered === e.b);
        if (k <= 0) return;
        const [ax, ay] = at(e.a), [bx, by] = at(e.b);
        ctx.strokeStyle = on ? red : MAP_PEN;
        ctx.lineWidth = on ? 2.6 : 1.6;
        mapLine(ctx, ax, ay, ax + (bx - ax) * k, ay + (by - ay) * k);
      });
      if (dragged && dropTarget) {
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = red;
        mapLine(ctx, ...at(dragged), ...at(dropTarget));
        ctx.restore();
        mapRing(ctx, ...at(dropTarget), size(dropTarget) + 9);
      }
      stars.forEach((s) => {
        if (s === hidden) return;
        const [x, y] = at(s), on = s === hovered || s === dragged || (lit(s.n) && pointed.length === 1), R = size(s) * easeOutBack(born(s)) * (on ? 1.25 : 1);
        if (R <= 0) return;
        mapStar(ctx, x, y, R, on ? red : MAP_PEN, 1);
        ctx.strokeStyle = red;
        ctx.lineWidth = 1;
        if (on) mapRing(ctx, x, y, R + 6);
        const pulse = SKY.pulse && t - SKY.pulse.get(s.n);
        if (pulse < 900) { ctx.globalAlpha = 1 - pulse / 900; mapRing(ctx, x, y, R + easeOutCubic(pulse / 900) * 34); ctx.globalAlpha = 1; }
      });

      // Names: constellations always, stars where there is room. Zooming in makes room for more.
      names.forEach(([text, x, y, px, color, a]) => {
        const font = px.toFixed(1) + 'px ' + MAP_CAPS, half = textWidth(text, font) / 2 + 4;
        boxes.push([x - half, y - px, x + half, y + 4]);
        ctx.globalAlpha = a;
        mapText(ctx, text, x, y, font, color, 0.5);
        ctx.globalAlpha = 1;
      });
      const px = fs(14.5), font = 'italic ' + px.toFixed(1) + 'px ' + MAP_SERIF;
      [...ghosts.map((s) => [s, ghostK]), ...stars.map((s) => [s, born(s)])].sort((a, b) => (b[0].bright || 2) - (a[0].bright || 2)).forEach(([s, a]) => {
        if (s === hidden || a <= 0) return;
        const text = s.n.replace(/_/g, ' '), half = textWidth(text, font) / 2 + 2, R = size(s), x = s.nx * w, y = s.ny * h;
        const spot = [[x, y + R + px], [x, y - R - 5], [x + R + half + 3, y + px * 0.3], [x - R - half - 3, y + px * 0.3]].find(([cx, cy]) => free([cx - half, cy - px * 0.8, cx + half, cy + 3]));
        if (!spot) return;
        boxes.push([spot[0] - half, spot[1] - px * 0.8, spot[0] + half, spot[1] + 3]);
        const [rx, ry] = at(s);
        ctx.globalAlpha = a;
        mapText(ctx, text, spot[0] + rx - x, spot[1] + ry - y, font, s === hovered ? red : mapInk(0.95));
        ctx.globalAlpha = 1;
      });

      // The satellite sails here: a ship, with its course dotted behind it.
      if (sat) {
        ctx.fillStyle = mapInk(0.5);
        for (let i = 1; i < 16; i++) { ctx.beginPath(); ctx.arc(sat.mx - Math.sign(sat.vx) * (30 + i * 13), sat.my + 20, 1.5, 0, TAU); ctx.fill(); }
        ctx.save();
        ctx.translate(sat.mx, sat.my);
        ctx.scale(Math.sign(sat.vx), 1);
        ctx.rotate(calm ? 0 : Math.sin(t / 900) * 0.05);
        const lamp = sat.mt && MORSE_TL.some(([a, b]) => (t - sat.mt) / 50 >= a && (t - sat.mt) / 50 < b);
        engrave(ctx, MAP_SHIP, 0, 0, 0.9, 1, lamp ? '#ffd23f' : '#c2674a');
        if (lamp) skyGlow(ctx, 0, -20, 34, [255, 214, 90], 0.9);
        ctx.restore();
      }
      ctx.restore();
      frame(w, h, view);
      lighting(w, h, t, dark, mouse, dt, calm);
    };
  }
