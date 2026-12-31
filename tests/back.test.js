// The browser's back closes the viewer and steps back in the palette, with real taps and clicks. Run: npm test
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const VER = fs.readFileSync(path.join(ROOT, 'src', '00-header.js'), 'utf8').match(/@version\s+(\S+)/)[1];
const SRC = fs.readFileSync(path.join(ROOT, 'dist', `realbooru-enhancer.${VER}.user.js`), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const IMG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='150' height='200'/%3E";
const LIST = `<!doctype html><html><head><title>Realbooru</title></head><body><div id="header"></div><div class="items">${Array.from({ length: 40 }, (_, i) => i + 1).map((i) => `<div class="col thumb" id="s${i}"><a id="p${i}" href="index.php?page=post&s=view&id=${i}"><img width="150" height="200" src="${IMG}" title="orange, glow"></a></div>`).join('')}</div></body></html>`;
const POST = `<!doctype html><html><head><title>Realbooru</title></head><body><div id="header"></div><div class="container"><div class="row"><div class="col-md-7"><img id="image" src="${IMG}"></div><div class="col-md-5"><div id="tagLink">Posted at 2026-12-24 21:14:08 by demo <a class="tag-type-general" href="index.php?page=post&s=list&tags=orange">orange</a> <a class="tag-type-general" href="index.php?page=post&s=list&tags=glow">glow</a></div></div></div></div></body></html>`;
const PHONE = { viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile' };

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const open = async (opt = {}, store = {}) => {
    const c = await browser.newContext({ viewport: { width: 1400, height: 900 }, ...opt }), p = await c.newPage();
    p.setDefaultTimeout(5000); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.stack));
    await c.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'realbooru.com') return r.abort();
      return r.fulfill({ contentType: 'text/html', body: u.pathname === '/start' ? '<title>start</title>start' : u.searchParams.get('s') === 'view' ? POST : LIST });
    });
    await p.addInitScript(([S, src]) => {
      window.__S = S;
      window.GM_getValue = (k, d) => (k in S ? S[k] : d); window.GM_setValue = (k, v) => { S[k] = v; }; window.GM_deleteValue = (k) => { delete S[k]; }; window.GM_listValues = () => Object.keys(S);
      window.GM_xmlhttpRequest = (o) => { fetch(o.url).then((r) => r.text()).then((t) => o.onload({ status: 200, responseText: t }), o.onerror); };
      if (location.pathname !== '/start') addEventListener('DOMContentLoaded', () => new Function(src)());
    }, [{ showInsults: false, sounds: false, infiniteSite: false, rb_local_favs_purged: true, rb_site_favs: JSON.stringify({ syncedAt: Date.now(), uid: '1', items: [1, 2, 3].map((i) => ({ id: String(i), thumb: IMG, tags: 'orange, glow', video: false, rating: 's' })) }), ...store }, SRC]);
    await p.goto('https://realbooru.com/start'); await p.goto('https://realbooru.com/index.php?page=post&s=list&tags=orange'); await p.waitForTimeout(500);
    p.press = (q) => (opt.hasTouch ? p.locator(q).first().tap() : p.locator(q).first().click()).then(() => p.waitForTimeout(450));
    const cdp = await c.newCDPSession(p);
    p.back = async () => { await p.evaluate(() => { history.back(); }).catch(() => {}); await p.waitForTimeout(450); };
    p.at = async () => (await cdp.send('Page.getNavigationHistory')).currentIndex;
    p.viewer = () => p.locator('.rb-modal.open').count(); p.pal = () => p.locator('#rb-pal-backdrop.open').count();
    p.home = () => p.locator('.rb-pal-prefixes').isVisible(); p.titles = () => p.$$eval('#rb-pal-list .ds-row-title', (l) => l.map((n) => n.textContent));
    p.row = (t) => p.press(`#rb-pal-list .ds-row:has(.ds-row-title:text-is("${t}"))`);
    return p;
  };
  const PAL = '.rb-hdr button[aria-label*="alette"], [aria-label*="ommand palette"]';
  const run = async (name, opt) => {
    const p = await open(opt), base = await p.at(), url = p.url();
    await p.locator('#s21').scrollIntoViewIfNeeded(); const y = await p.evaluate(() => scrollY);
    if (opt.hasTouch) await p.press('#s21 img'); else { await p.locator('#s21').hover(); await p.mouse.down(); await p.waitForTimeout(650); await p.mouse.up(); await p.waitForTimeout(500); }
    ok(await p.viewer(), `${name}: the viewer opens`);
    await p.back(); ok(!await p.viewer() && p.url() === url && Math.abs(await p.evaluate(() => scrollY) - y) < 2, `${name}: back closes it and the page stays where it was`);
    ok(await p.at() === base, `${name}: no history entry is left over`);
    if (opt.hasTouch) {
      await p.press('#s21 img'); await p.press('.rb-modal [aria-label*="nfo"]'); ok(await p.locator('.rb-info-open').count(), `${name}: the info sheet opens`);
      await p.back(); ok(!await p.locator('.rb-info-open').count() && await p.viewer(), `${name}: back closes only the sheet`);
      await p.evaluate(() => document.querySelector('.rb-modal [aria-label*="lose"]').click()); await p.waitForTimeout(500); ok(!await p.viewer() && await p.at() === base, `${name}: the close button removes its entry`);
    }
    await p.evaluate(() => scrollTo(0, 0)); await p.press(PAL); await p.row('Settings'); await p.row('Logo font');
    await p.back(); ok((await p.titles()).includes('Accent color'), `${name}: back on a font page returns to Settings`);
    await p.back(); ok(await p.pal() && await p.home(), `${name}: back in Settings returns to the first page`);
    await p.back(); ok(!await p.pal() && p.url() === url, `${name}: back on the first page closes the palette`);
    await p.press(PAL); await p.press('.rb-pal-prefixes [data-prefix=">"]'); await p.press('.rb-pal-back'); ok(await p.home() && await p.at() === base + 1, `${name}: the Back button and the browser stay in step`);
    if (opt.hasTouch) { await p.press('.rb-pal-x'); ok(await p.at() === base, `${name}: so does the close button`); } else { await p.keyboard.press('Escape'); await p.waitForTimeout(400); ok(await p.at() === base, `${name}: so does Esc`); }
    await p.press(PAL); await p.press('.rb-pal-prefixes [data-prefix="*"]'); await p.press('#rb-pal-list .ds-row:has(.ds-row-title:text-matches("1|orange"))'); ok(await p.viewer() && !await p.pal(), `${name}: a favorite opens from the palette`);
    await p.back(); ok(!await p.viewer() && await p.pal() && !await p.home(), `${name}: back returns to the palette, still in its mode`);
    await p.back(); await p.back(); ok(!await p.pal() && p.url() === url && await p.at() === base, `${name}: two more leave the mode and close it`);
    await p.back(); ok(p.url().endsWith('/start'), `${name}: with nothing open, back leaves the page`);
    ok(!p.errs.length, `${name}: no errors ` + p.errs.join('\n'));
  };
  // Tag results: each device follows its own setting, and not the other's.
  const tags = async (name, opt, mine, other) => {
    const go = async (store, post) => {
      const p = await open(opt, store);
      if (post) { await p.goto('https://realbooru.com/index.php?page=post&s=view&id=5'); await p.waitForTimeout(500); await p.press('.rb-tag-link[data-tag="glow"]'); return p; }
      await p.press('#s1 img'); await p.press('.rb-modal [aria-label*="nfo"]'); await p.waitForTimeout(400); await p.press('.rb-modal .rb-tag-link[data-tag="glow"]'); return p;
    };
    const res = (p) => /s=list&tags=glow/.test(p.url());
    let p = await go({ [other]: 'page' }, true); ok(await p.pal() && !res(p), `${name}: a tag opens in the palette by default`);
    p = await go({ [mine]: 'page' }, true); ok(!await p.pal() && res(p), `${name}: or on the page ` + p.url());
    if (opt.hasTouch) {
      p = await go({ [mine]: 'page' }); ok(res(p), `${name}: from the viewer too ` + p.url());
      await p.back(); await p.waitForTimeout(400); ok(/tags=orange/.test(p.url()), `${name}: and back returns`);
      p = await go({}); ok(await p.pal() && !await p.viewer(), `${name}: from the viewer to the palette`);
      await p.back(); ok(!await p.pal() && /tags=orange/.test(p.url()), `${name}: back then closes the palette`);
    }
    ok(!p.errs.length, `${name}: no errors in the last page ` + p.errs.join('\n'));
    p = await open(opt); await p.press(PAL); await p.row('Settings');
    ok((await p.titles()).filter((t) => /^Tags on/.test(t)).length === 2, `${name}: both choices are in Settings`);
    await p.press('#rb-pal-list .ds-row:has(.ds-row-title:text-is("Tags on phones")) .ds-seg button:text-is("Page")'); ok(await p.evaluate(() => window.__S.tagsPhone) === 'page', `${name}: and a choice is saved`);
    ok(!p.errs.length, `${name}: no errors ` + p.errs.join('\n'));
  };
  await Promise.all([run('phone', PHONE), run('desktop', {}), tags('tags on a phone', PHONE, 'tagsPhone', 'tagsDesktop'), tags('tags on desktop', {}, 'tagsDesktop', 'tagsPhone')]);
  await browser.close();
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
