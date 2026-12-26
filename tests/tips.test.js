// Tooltip tests: a mock post page, real mouse and keyboard. Run: npm test
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const VER = fs.readFileSync(path.join(ROOT, 'src', '00-header.js'), 'utf8').match(/@version\s+(\S+)/)[1];
const SRC = fs.readFileSync(path.join(ROOT, 'dist', `realbooru-enhancer.${VER}.user.js`), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };

const ART = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="#a78bfa"/></svg>';
const POST = `<!doctype html><html><head><title>Realbooru</title></head><body><div id="header"></div><div class="row"><div class="col-md-7"><div class="imageContainer"><img id="image" src="/art/1.svg"></div>
  <h4><a href="#" title="site tooltip" onclick="addFav('7'); return false;">Favorite</a> <a href="#" onclick="$('edit_form')">Edit</a></h4><a href="/art/1.svg" title="site tooltip">Original</a></div>
  <div class="col-md-5"><div id="tagLink">Posted at 2026-12-24 21:14:08 by demo <a class="tag-type-general" href="index.php?page=post&s=list&tags=soft_light">soft_light</a> <a class="tag-type-general" href="index.php?page=post&s=list&tags=orange">orange</a></div>
  <form id="edit_form" action="#"><table><tr><td>Tags<br><textarea id="tags" name="tags">soft_light orange</textarea></td></tr></table></form></div></div></body></html>`;
const now = Date.now();
const FAVS = Array.from({ length: 12 }, (_, i) => ({ id: String(100 + i), thumb: 'https://realbooru.com/art/1.svg', tags: ['orange', 'glow', i % 2 ? 'violet' : 'blue'].join(', '), video: false, rating: 's' }));
const STORE = {
  showInsults: false, sounds: false, rb_local_favs_purged: true, rb_site_favs: JSON.stringify({ syncedAt: now, uid: '1', items: FAVS }),
  rb_fav_tags: JSON.stringify(Object.fromEntries(FAVS.map((f) => [f.id, f.tags.split(', ')]))),
};

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const open = async (opt = {}) => {
    const c = await browser.newContext({ viewport: { width: 1400, height: 900 }, ...opt }), p = await c.newPage();
    p.errs = []; p.on('pageerror', (e) => p.errs.push(e.stack));
    await c.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'realbooru.com') return r.abort();
      if (u.pathname.startsWith('/art/')) return r.fulfill({ contentType: 'image/svg+xml', body: ART });
      return r.fulfill({ contentType: 'text/html', body: POST });
    });
    await p.addInitScript(([S, src]) => {
      window.GM_getValue = (k, d) => (k in S ? S[k] : d); window.GM_setValue = (k, v) => { S[k] = v; }; window.GM_deleteValue = (k) => { delete S[k]; }; window.GM_listValues = () => Object.keys(S);
      window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror({}), 0); };
      new Function(src)();
    }, [STORE, SRC]);
    await p.goto('https://realbooru.com/index.php?page=post&s=view&id=7');
    await p.waitForSelector('.rb-card-page .rb-cact');
    p.tip = () => p.evaluate(() => { const t = document.querySelector('.ds-tip.show'); return t && getComputedStyle(t).visibility === 'visible' ? t.textContent : null; });
    p.natives = () => p.$$eval('.rb-root [title], .rb-root svg title', (l) => l.map((x) => x.outerHTML.slice(0, 120)));
    return p;
  };

  const desktop = async () => {
    const p = await open(), away = () => p.mouse.move(5, 600);
    await p.locator('.rb-cact').first().hover();
    await p.waitForTimeout(150); ok(await p.tip() === null, 'nothing before the delay');
    await p.waitForTimeout(500); ok(await p.tip() === 'Favorite', 'favorite button: ' + await p.tip());
    await p.screenshot({ path: path.join(SHOTS, 'tips-post.png') });
    const [b, t] = await p.evaluate(() => ['.rb-cact', '.ds-tip'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }));
    ok((t.b <= b.t || t.t >= b.b) && t.l >= 0 && t.r <= 1400, 'sits beside its button, inside the window');
    await away(); await p.waitForTimeout(200); ok(await p.tip() === null, 'leaves with the pointer');
    await p.locator('.rb-tag-link').first().hover(); await p.waitForTimeout(600); ok(await p.tip() === 'Search orange', 'tag: ' + await p.tip());
    await p.mouse.wheel(0, 40); await p.waitForTimeout(100); ok(await p.tip() === null, 'scrolling hides it');
    await away();
    ok(await p.$eval('.rb-card-page textarea', (n) => getComputedStyle(n).backgroundColor) === 'rgb(15, 15, 20)', 'form fields have their background');

    for (let i = 0; i < 40 && !(await p.evaluate(() => document.activeElement.matches('.rb-cact'))); i++) await p.keyboard.press('Tab');
    await p.waitForTimeout(600); ok(!!(await p.tip()), 'keyboard focus shows it: ' + await p.tip());
    await p.keyboard.press('Tab'); await p.keyboard.press('Escape'); await p.waitForTimeout(500); ok(await p.tip() === null, 'a key press hides it');

    await p.keyboard.press('Shift+Space'); await p.waitForSelector('#rb-pal-backdrop.open'); await p.waitForTimeout(400);
    await p.locator('.rb-pal-row', { hasText: 'Taste' }).first().click(); await p.waitForSelector('.rb-taste');
    const dot = p.locator('.rb-sigil circle[data-rb-tip]').first();
    if (await dot.count()) { await dot.hover(); await p.waitForTimeout(600); ok(!!(await p.tip()), 'taste shape dot, above the palette: ' + await p.tip()); }
    else ok(false, 'taste shape has dots');
    await p.screenshot({ path: path.join(SHOTS, 'tips-taste.png') });
    ok(!(await p.natives()).length, 'no native tooltip left ' + ((await p.natives())[0] || ''));
    ok(!p.errs.length, 'no errors ' + (p.errs[0] || ''));
  };
  const phone = async () => {
    const m = await open({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile' });
    await m.locator('.rb-tag-link').first().scrollIntoViewIfNeeded(); await m.locator('.rb-card-page .rb-card-title').tap().catch(() => {}); await m.waitForTimeout(600);
    ok(!(await m.locator('.ds-tip').count()) && !m.errs.length, 'phone: no tooltips');
  };
  await Promise.all([desktop(), phone()]);
  await browser.close();
  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
