// Infinite scroll on Favorites, with a real wheel: 120 favorites in pages of 50. Run: npm test
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const VER = process.env.VER || fs.readFileSync(path.join(ROOT, 'src', '00-header.js'), 'utf8').match(/@version\s+(\S+)/)[1];
const SRC = fs.readFileSync(path.join(ROOT, 'dist', `realbooru-enhancer.${VER}.user.js`), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const IMG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='150' height='200'/%3E";
const favs = (pid) => `<!doctype html><html><head><title>Realbooru</title></head><body><div id="header"></div><div id="content">${Array.from({ length: Math.max(0, Math.min(50, 120 - pid)) }, (_, i) => pid + i + 1).map((i) => `<span class="thumb"><a id="p${i}" href="index.php?page=post&s=view&id=${i}"><img src="${IMG}" title="orange"></a><br><a href="#" onclick="document.location='index.php?page=favorites&s=delete&id=${i}'">Remove</a></span>`).join('\n')}</div></body></html>`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const run = async (name, opt) => {
    const c = await browser.newContext(opt), p = await c.newPage(), errs = [];
    p.on('pageerror', (e) => errs.push(e.stack));
    await c.route('**/*', (r) => { const u = new URL(r.request().url()); return u.hostname === 'realbooru.com' ? r.fulfill({ contentType: 'text/html', body: favs(+u.searchParams.get('pid') || 0) }) : r.abort(); });
    await p.addInitScript((src) => {
      const S = { showInsults: false, sounds: false };
      window.GM_getValue = (k, d) => (k in S ? S[k] : d); window.GM_setValue = (k, v) => { S[k] = v; }; window.GM_deleteValue = (k) => { delete S[k]; }; window.GM_listValues = () => Object.keys(S);
      window.GM_xmlhttpRequest = (o) => { fetch(o.url).then((r) => r.text()).then((t) => o.onload({ status: 200, responseText: t }), o.onerror); };
      addEventListener('DOMContentLoaded', () => new Function(src)());
    }, SRC);
    await p.goto('https://realbooru.com/index.php?page=favorites&s=view&id=1'); await p.waitForTimeout(500);
    const count = () => p.locator('.rb-fav-grid > span.thumb').count();
    const first = await count();
    for (let i = 0; i < 25 && await count() < 120; i++) { await p.mouse.move(150, 400); await p.mouse.wheel(0, 2500).catch(() => p.evaluate(() => scrollBy(0, 2500))); await p.waitForTimeout(120); }
    await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(500);
    const ids = await p.$$eval('.rb-fav-grid > span.thumb a[id]', (l) => l.map((a) => a.id));
    ok(first >= 50 && ids.length === 120 && new Set(ids).size === 120, `${name}: scrolling loads every favorite once (${first} to ${ids.length})`);
    ok(await p.locator('#rb-scroll-sentinel').textContent() === 'End of results', `${name}: then it says so`);
    ok(!errs.length, `${name}: no errors ` + errs.join('\n'));
  };
  await Promise.all([run('desktop', { viewport: { width: 1400, height: 900 } }), run('phone', { viewport: { width: 360, height: 780 }, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile' })]);
  await browser.close();
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
