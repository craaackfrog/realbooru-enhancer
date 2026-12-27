// Microinteractions Canvas tests: the Sky's magnet, the favorites filter, and Taste's Undo and scan ring, driven by a real mouse. Run: npm test
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const VER = fs.readFileSync(path.join(ROOT, 'src', '00-header.js'), 'utf8').match(/@version\s+(\S+)/)[1];
const SRC = fs.readFileSync(path.join(ROOT, 'dist', `realbooru-enhancer.${VER}.user.js`), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };

const COLORS = ['orange', 'blue', 'violet', 'green'], MORE = ['glow', 'portrait', 'poster', 'minimal', 'studio'];
const POSTS = Array.from({ length: 24 }, (_, i) => ({ id: 900 - i, t: [COLORS[i % 4], MORE[i % 5], i % 6 ? 'gradient' : 'webm'] }));
const html = (b) => `<!doctype html><html><head><title>Realbooru</title></head><body><div id="header"></div>${b}</body></html>`;
const FAVS_PAGE = html(POSTS.map((p) => `<span class="thumb"><a id="p${p.id}" href="index.php?page=post&s=view&id=${p.id}"><img src="/art/${p.id}.svg" title="${p.t.join(' ')}"></a><br><a href="#" onclick="document.location='index.php?page=favorites&s=delete&id=${p.id}'">Remove</a></span>`).join('\n'));
const post = (p) => html(`<img id="image" src="/art/${p.id}.svg"><div id="tagLink">${p.t.map((t) => `<a class="tag-type-general" href="index.php?page=post&s=list&tags=${t}">${t}</a>`).join(' ')}</div>`);
const art = (id) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="hsl(${id * 47 % 360},60%,50%)"/></svg>`;
const STORE = {
  showInsults: false, sounds: false, infiniteSite: false, rb_local_favs_purged: true,
  rb_site_favs: JSON.stringify({ syncedAt: Date.now(), uid: '1', items: POSTS.map((p) => ({ id: String(p.id), thumb: `https://realbooru.com/art/${p.id}.svg`, tags: p.t.join(' '), video: p.t.includes('webm'), rating: 's' })) }),
  rb_star_tags: JSON.stringify(['orange', 'glow', 'violet']), rb_star_links: '[]',
  rb_star_pos: JSON.stringify({ orange: [0.3, 0.45], glow: [0.6, 0.45], violet: [0.8, 0.85] }),
};

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const open = async (store = {}, opt = {}) => {
    const c = await browser.newContext({ viewport: { width: 1400, height: 900 }, ...opt }), p = await c.newPage();
    p.errs = []; p.on('pageerror', (e) => p.errs.push(e.stack));
    await c.route('**/*', async (r) => {
      const u = new URL(r.request().url()), q = u.searchParams;
      if (u.hostname !== 'realbooru.com') return r.abort();
      if (u.pathname.startsWith('/art/')) return r.fulfill({ contentType: 'image/svg+xml', body: art(parseInt(u.pathname.slice(5), 10)) });
      if (q.get('page') === 'favorites') return r.fulfill({ contentType: 'text/html', body: FAVS_PAGE });
      const hit = q.get('s') === 'view' && POSTS.find((x) => String(x.id) === q.get('id'));
      if (hit) await new Promise((k) => setTimeout(k, 250)); // slow enough to see the ring move
      return hit ? r.fulfill({ contentType: 'text/html', body: post(hit) }) : r.fulfill({ status: 404, body: '' });
    });
    await p.addInitScript(([S, src]) => {
      window.GM_getValue = (k, d) => (k in S ? S[k] : d); window.GM_setValue = (k, v) => { S[k] = v; }; window.GM_deleteValue = (k) => { delete S[k]; }; window.GM_listValues = () => Object.keys(S);
      window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror({}), 0); };
      window.__S = S;
      addEventListener('DOMContentLoaded', () => new Function(src)());
    }, [{ ...STORE, ...store }, SRC]);
    p.gm = (k) => p.evaluate((x) => { const v = window.__S[x]; return v === undefined ? null : JSON.parse(v); }, k);
    p.shot = (n) => p.screenshot({ path: path.join(SHOTS, `canvas-${n}.png`) });
    p.palette = async (row) => { await p.keyboard.press('Shift+Space'); await p.locator('.rb-pal-row', { hasText: row }).first().click(); await p.waitForTimeout(500); };
    await p.goto('https://realbooru.com/index.php?page=favorites&s=view&id=1');
    await p.waitForSelector('.rb-fav-grid .thumb');
    await p.waitForTimeout(1500);
    return p;
  };

  const filter = async () => {
    const p = await open(), tiles = p.locator('.rb-fav-grid > span.thumb');
    const spots = () => tiles.evaluateAll((l) => l.map((x) => x.offsetLeft + ',' + x.offsetTop).join(' '));
    const before = await spots();
    await p.locator('.rb-fav-q').click(); await p.keyboard.type('orange'); await p.waitForTimeout(600); await p.shot('filter');
    const st = await tiles.evaluateAll((l) => l.map((x) => { const c = getComputedStyle(x); return { hit: x.querySelector('img').title.includes('orange') || (x.querySelector('img').dataset.rbTags || '').includes('orange'), op: +c.opacity, blur: c.filter.includes('blur'), shown: c.display !== 'none' }; }));
    ok(st.filter((x) => x.hit).length === 6 && st.every((x) => x.shown && (x.hit ? x.op === 1 && !x.blur : x.op < 0.2 && x.blur)), 'filter: the other tiles dim and blur, none leave');
    ok(await spots() === before, 'filter: no tile moves');
    ok(await p.locator('.rb-fav-n').textContent() === '6 of 24', 'filter: says 6 of 24');
    const dim = await p.locator('.rb-fav-dim').first().boundingBox();
    await p.mouse.click(dim.x + dim.width / 2, dim.y + dim.height / 2); await p.waitForTimeout(400);
    ok(!(await p.locator('.rb-modal.open').count()) && /page=favorites/.test(p.url()), 'filter: a dimmed tile ignores clicks');
    await p.locator('.rb-fav-grid > span.thumb:not(.rb-fav-dim)').first().hover(); await p.mouse.down(); await p.waitForTimeout(650); await p.mouse.up(); await p.waitForTimeout(700);
    ok(/\/\s*6\b/.test(await p.locator('.rb-counter').first().innerText()), 'filter: the viewer steps through the matches only');
    await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    await p.locator('.rb-fav-q').click(); await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    ok(!(await p.locator('.rb-fav-dim, .rb-fav-grid [inert]').count()), 'filter: clearing it brings every tile back');
    ok(!p.errs.length, 'filter: no errors ' + (p.errs[0] || ''));
  };

  const sky = async () => {
    const p = await open(); await p.palette('Favorite Constellation'); await p.waitForTimeout(1500);
    const b = await p.locator('canvas.rb-sky').boundingBox();
    const at = (x, y) => [b.x + b.width * x, b.y + b.height * y], px = async (n) => { const [x, y] = (await p.gm('rb_star_pos'))[n]; return [x * b.width, y * b.height]; };
    const drag = async (from, to) => { await p.mouse.move(...from); await p.mouse.down(); await p.mouse.move((from[0] + to[0]) / 2, from[1] + 30, { steps: 6 }); await p.mouse.move(...to, { steps: 8 }); await p.waitForTimeout(500); };
    const [gx, gy] = at(0.6, 0.45);
    await drag(at(0.3, 0.45), [gx - 50, gy]); await p.shot('magnet'); await p.mouse.up(); await p.waitForTimeout(300);
    let off = (await px('orange'))[0] - (gx - 50 - b.x);
    ok(off > 4 && off < 10, 'sky: 50px away, the star leans ' + off.toFixed(1) + 'px toward its neighbour');
    ok(!(await p.gm('rb_star_links')).length, 'sky: near is not linked');
    const [ox, oy] = await px('orange');
    await drag([b.x + ox, b.y + oy], [gx - 150, gy]); await p.mouse.up(); await p.waitForTimeout(300);
    off = (await px('orange'))[0] - (gx - 150 - b.x);
    ok(Math.abs(off) < 1, 'sky: out of reach, it lands where the pointer is');
    await drag([gx - 150, gy], [gx - 4, gy]); await p.mouse.up(); await p.waitForTimeout(600);
    ok((await p.gm('rb_star_links')).join() === 'glow|orange', 'sky: dropped on top, they link as before');
    ok(!p.errs.length, 'sky: no errors ' + (p.errs[0] || ''));
  };

  const taste = async () => {
    const p = await open(); await p.palette('Taste');
    const cards = p.locator('.rb-taste-ins:not(.rb-ins-undo)'), undo = p.locator('.rb-ins-undo');
    const texts = () => cards.locator('.rb-ins-text').allTextContents(), first = await texts();
    ok(first.length > 1, 'taste: ' + first.length + ' insights');
    await cards.nth(1).locator('.rb-ins-x').click(); await p.waitForTimeout(700); await p.shot('undo');
    ok(!(await texts()).includes(first[1]) && await undo.isVisible() && Object.keys(await p.gm('rb_insight_off')).length === 1, 'taste: dismissing offers Undo');
    await undo.getByRole('button', { name: 'Undo' }).click(); await p.waitForTimeout(300);
    ok(JSON.stringify(await texts()) === JSON.stringify(first) && !Object.keys(await p.gm('rb_insight_off')).length && !(await undo.count()), 'taste: Undo puts it back in its place');
    await cards.nth(0).locator('.rb-ins-x').click(); await cards.nth(1).locator('.rb-ins-x').click(); await p.waitForTimeout(900);
    ok(await undo.count() === 1 && Object.keys(await p.gm('rb_insight_off')).length === 2, 'taste: two quick dismissals leave one Undo');
    await p.waitForTimeout(3600); ok(!(await undo.count()) && Object.keys(await p.gm('rb_insight_off')).length === 2, 'taste: then it goes, and they stay dismissed');
    await p.getByRole('button', { name: 'Scan tags' }).click(); await p.waitForTimeout(700);
    const ring = () => p.evaluate(() => { const c = document.querySelector('.rb-scan-ring circle + circle'); return c ? { off: +c.style.strokeDashoffset, label: document.querySelector('.rb-scan-state').textContent } : null; });
    const r1 = await ring(); await p.shot('ring'); await p.waitForTimeout(500); const r2 = await ring();
    ok(r1 && r1.off < 1 && /^\d+%$/.test(r1.label) && (!r2 || r2.off < r1.off), 'taste: the ring fills as it scans, ' + (r1 && r1.label));
    await p.locator('.rb-scan-state.done').waitFor({ timeout: 15000 }); await p.waitForTimeout(500); await p.shot('scanned');
    ok(await p.locator('.rb-taste-scan').innerText().then((t) => /All 24 favorites have full tags/.test(t) && /Scanned/.test(t)), 'taste: and ends on a check');
    ok(!p.errs.length, 'taste: no errors ' + (p.errs[0] || ''));
  };

  const calm = async () => {
    const p = await open({ reduceMotion: true }); await p.palette('Taste');
    await p.locator('.rb-ins-x').first().click();
    ok(await p.locator('.rb-ins-undo').isVisible(), 'reduced motion: Undo shows at once');
    ok(!p.errs.length, 'reduced motion: no errors ' + (p.errs[0] || ''));
  };

  await Promise.all([filter(), sky(), taste(), calm()]);
  await browser.close();
  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
