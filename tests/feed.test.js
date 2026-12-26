// Personal feed tests: a mock Realbooru with a home page, listings and post pages, driven by real clicks and taps. Run: npm test
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const VER = fs.readFileSync(path.join(ROOT, 'src', '00-header.js'), 'utf8').match(/@version\s+(\S+)/)[1];
const SRC = fs.readFileSync(path.join(ROOT, 'dist', `realbooru-enhancer.${VER}.user.js`), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };

const COLORS = ['orange', 'blue', 'violet', 'green', 'pink', 'yellow'], MORE = ['glow', 'soft_light', 'portrait', 'poster', 'minimal', 'studio', 'grain', 'abstract', 'dusk'];
const POSTS = Array.from({ length: 480 }, (_, i) => ({ id: 5000 - i, t: [...new Set([COLORS[i % 6], COLORS[(i * 5 + 1) % 6], MORE[i % 9], MORE[(i * 7 + 3) % 9], MORE[(i * 4 + (i / 9 | 0)) % 9], i % 11 ? 'gradient' : 'webm'])] }));
const byId = new Map(POSTS.map((p) => [String(p.id), p]));
const page = (b) => `<!doctype html><html><head><title>Realbooru</title><style>h1{color:#0fa0d8}button,button svg{color:#dedece}</style></head><body>${b}</body></html>`;
const HOME = page('<div id="header"></div><div id="static-index"><h1><a href="/">Realbooru</a></h1><div id="links"><a href="index.php?page=post&s=list">Posts</a></div><form action="index.php?page=search" method="post"><input name="tags"><input type="submit" value="Search"></form>Serving 874,175 posts</div>loose text');
const list = (q) => {
  const w = (q.get('tags') || '').split(' ').filter((t) => t && t !== 'all'), pid = +q.get('pid') || 0;
  const hit = POSTS.filter((p) => w.every((t) => (t[0] === '-' ? !p.t.includes(t.slice(1)) : p.t.includes(t)))).slice(pid, pid + 50);
  // The site leaves part of the tags out of a listing, and so does this one.
  return page('<div id="header"></div><div class="items">' + hit.map((p) => `<div class="col thumb" id="s${p.id}"><a id="p${p.id}" href="index.php?page=post&s=view&id=${p.id}"><img src="/art/${p.id}.svg" title="${p.t.slice(0, 4).join(', ')}"${p.t.includes('webm') ? ' style="border: 3px solid #0000ff"' : ''}></a></div>`).join('') + '</div>');
};
const post = (p) => page(`<img id="image" src="/art/${p.id}.svg"><div id="tagLink">Posted at 2026-12-24 21:14:08 by demo ${p.t.map((t) => `<a class="tag-type-general" href="index.php?page=post&s=list&tags=${t}">${t}</a>`).join(' ')}</div>`);
const art = (id) => `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="hsl(${id * 47 % 360},70%,60%)"/><stop offset="1" stop-color="hsl(${id * 47 % 360 + 50},60%,22%)"/></linearGradient></defs><rect width="600" height="800" fill="url(#g)"/></svg>`;

const FAV = POSTS.filter((p) => p.t.includes('orange') || p.t.includes('violet')).filter((_, i) => i % 5 === 0);
const TASTE = {
  rb_site_favs: JSON.stringify({ syncedAt: Date.now(), uid: '1', items: FAV.map((p) => ({ id: String(p.id), thumb: `https://realbooru.com/art/${p.id}.svg`, tags: p.t.join(', '), video: false, rating: 's' })) }),
  rb_fav_tags: JSON.stringify(Object.fromEntries(FAV.map((p) => [p.id, p.t]))), rb_local_favs_purged: true,
  rb_star_tags: JSON.stringify(['orange', 'glow', 'violet', 'blue']), rb_star_links: JSON.stringify(['orange|glow']), rb_star_names: JSON.stringify({ orange: 'Embers', glow: 'Embers' }),
};
const QUIET = { showInsults: false, sounds: false, infiniteSite: false };

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const open = async (store, opt = {}, url = 'https://realbooru.com/') => {
    const { down, ...ctx } = opt, c = await browser.newContext({ viewport: { width: 1500, height: 900 }, ...ctx }), p = await c.newPage();
    p.errs = []; p.hits = []; p.down = !!down;
    p.on('pageerror', (e) => p.errs.push(e.stack));
    await c.route('**/*', (r) => {
      const u = new URL(r.request().url()), q = u.searchParams;
      if (u.hostname !== 'realbooru.com') return r.abort();
      if (u.pathname.startsWith('/art/')) return r.fulfill({ contentType: 'image/svg+xml', body: art(parseInt(u.pathname.slice(5), 10)) });
      if (!q.get('page') && /^\/(index\.php)?$/.test(u.pathname)) return r.fulfill({ contentType: 'text/html', body: HOME });
      if (q.get('page') === 'autocomplete') return r.fulfill({ contentType: 'application/json', body: JSON.stringify([...COLORS, ...MORE].filter((t) => t.startsWith(q.get('term')))) });
      if (q.get('page') !== 'post') return r.fulfill({ status: 404, body: '' });
      p.hits.push(q.get('s') + ' ' + (q.get('id') || q.get('tags') || '') + (q.get('pid') ? ' @' + q.get('pid') : ''));
      if (p.down) return r.abort();
      return r.fulfill({ contentType: 'text/html', body: q.get('s') === 'view' ? post(byId.get(q.get('id'))) : list(q) });
    });
    await p.addInitScript(([st, src]) => {
      if (!localStorage.getItem('__gm')) localStorage.setItem('__gm', JSON.stringify(st));
      const S = JSON.parse(localStorage.getItem('__gm')), keep = () => localStorage.setItem('__gm', JSON.stringify(S));
      window.GM_getValue = (k, d) => (k in S ? S[k] : d); window.GM_setValue = (k, v) => { S[k] = v; keep(); }; window.GM_deleteValue = (k) => { delete S[k]; keep(); }; window.GM_listValues = () => Object.keys(S);
      window.GM_xmlhttpRequest = (o) => { fetch(o.url).then(async (r) => o.onload({ status: r.status, responseText: await r.text() }), () => o.onerror({})); };
      window.confirm = () => true;
      new Function(src)();
    }, [{ ...QUIET, ...store }, SRC]);
    p.gm = (k) => p.evaluate((x) => { const v = JSON.parse(localStorage.getItem('__gm'))[x]; return v === undefined ? null : typeof v === 'string' ? JSON.parse(v) : v; }, k);
    p.ids = () => p.$$eval('.rb-feed-grid .thumb', (l) => l.map((x) => x.id.slice(1)));
    p.full = async () => { for (let i = 0; i < 150; i++) { const b = await p.gm('rb_feed'); if (b && b.full) return b; await p.waitForTimeout(100); } return p.gm('rb_feed'); };
    p.shot = (n) => p.screenshot({ path: path.join(SHOTS, `feed-${n}.png`) });
    await p.goto(url);
    return p;
  };

  const desktop = async () => {
  const d = await open(TASTE);
  await d.waitForSelector('.rb-feed-grid .thumb');
  await d.waitForTimeout(600);
  const first = await d.ids();
  await d.shot('desktop');
  ok(!d.errs.length, 'home loads clean ' + (d.errs[0] || ''));
  ok(first.length === 40 && new Set(first).size === 40, 'enough posts to fill the screen, no repeats');
  ok(!first.some((id) => FAV.some((f) => String(f.id) === id)), 'no post that is already a favorite');
  ok(!(await d.locator('#static-index').isVisible()) && !(await d.getByText('loose text').isVisible()), "the site's own home is hidden");
  ok(await d.$$eval('.rb-feed-grid .thumb', (l) => l.every((c) => { const w = c.querySelector('.rb-why'); return w.textContent && getComputedStyle(w).opacity === '1'; })), 'every post says why, without hover');
  ok(/For you/.test(await d.title()), 'page title: ' + await d.title());
  const lists = d.hits.filter((h) => h.startsWith('list'));
  ok(lists.length <= 16, 'one batch takes ' + lists.length + ' listings');
  const b1 = await d.full();
  ok(b1.full && b1.items.every((i) => i.f.length === byId.get(i.id).t.length), 'full tags read from every post page');
  ok(JSON.stringify((await d.ids()).slice(0, 40)) === JSON.stringify(first), 'posts on screen did not move');
  ok(d.hits.length === new Set(d.hits).size, 'no page asked for twice');
  // less of
  const cell = d.locator('.rb-feed-grid .thumb').nth(1);
  await cell.hover(); await cell.locator('.rb-feed-less').click(); await d.waitForTimeout(700);
  ok(await d.locator('.rb-feed-menu').isVisible() && !(await d.locator('.rb-modal').count()), 'minus opens the menu, not the viewer');
  await d.shot('menu');
  const tag = await d.locator('.rb-feed-menu-tags button').first().textContent();
  await d.locator('.rb-feed-menu-tags button').first().click(); await d.waitForTimeout(300);
  const key = tag.replace(/ /g, '_');
  ok(!(await d.ids()).some((id) => byId.get(id).t.includes(key)), 'less ' + tag + ' takes its posts out');
  await d.shot('less');
  await d.getByRole('button', { name: 'Undo' }).click(); await d.waitForTimeout(200);
  ok(JSON.stringify((await d.ids()).slice(0, 40)) === JSON.stringify(first), 'undo puts them back in place');
  await d.locator('.rb-feed-grid .thumb').nth(1).hover(); await d.locator('.rb-feed-grid .thumb').nth(1).locator('.rb-feed-less').click(); await d.getByRole('button', { name: 'Just this post' }).click(); await d.waitForTimeout(200);
  ok(!(await d.ids()).includes(first[1]) && (await d.ids()).includes(first[0]), 'just this post');
  // sources
  const src = d.locator('.rb-feed-src', { hasText: 'Embers' }); await src.click();
  ok(await src.getAttribute('aria-pressed') === 'false' && !(await d.locator('.rb-why', { hasText: 'Embers' }).count()), 'a source switches off');
  await src.click(); ok(await d.locator('.rb-why', { hasText: 'Embers' }).count() > 0, 'and on again');
  let listed = d.hits.filter((h) => h.startsWith('list')).length;
  const more = d.locator('.rb-feed-more'); if (await more.count()) await more.click(); await d.shot('sources');
  const idle = d.locator('.rb-feed-src.idle').filter({ hasText: /soft light|poster|minimal|grain|abstract/ }).first(), name = await idle.locator('.rb-feed-src-n').textContent();
  await idle.click(); await d.waitForTimeout(700);
  ok(await d.locator('.rb-why').first().innerText() === name && d.hits.filter((h) => h.startsWith('list')).length - listed <= 2, 'adding a source puts ' + name + ' first');
  await d.locator('.rb-feed-add').click(); await d.keyboard.type('pin', { delay: 40 }); await d.waitForTimeout(600); await d.shot('typing');
  ok(await d.locator('.rb-feed-src.idle', { hasText: 'pink' }).count() > 0 && await d.evaluate(() => document.activeElement.className) === 'rb-feed-add', 'typing suggests tags and keeps the cursor');
  await d.keyboard.press('Control+A'); await d.keyboard.type('green poster'); await d.keyboard.press('Enter'); await d.waitForTimeout(700);
  ok(await d.locator('.rb-why').first().innerText() === 'green poster' && (await d.ids()).slice(0, 3).every((id) => ['green', 'poster'].every((t) => byId.get(id).t.includes(t))), 'a typed search becomes a source');
  await d.shot('added'); const all = await d.full(); ok(all.full && all.items.every((i) => i.f), 'added posts get their full tags too');
  await d.locator('.rb-feed-src:not(.idle)', { hasText: 'green poster' }).click(); ok(!(await d.gm('rb_feed_add')).length && !(await d.locator('.rb-why', { hasText: 'green poster' }).count()), 'and goes away again');
  // viewer
  const box = await d.locator('.rb-feed-grid .thumb').first().boundingBox();
  await d.mouse.move(box.x + 60, box.y + 80); await d.mouse.down(); await d.waitForTimeout(650); await d.mouse.up(); await d.waitForTimeout(500);
  ok(await d.locator('.rb-modal').count() > 0, 'hold opens the viewer');
  if (!(await d.locator('.rb-feed-why').isVisible().catch(() => false))) await d.keyboard.press('o');
  await d.waitForTimeout(900); await d.shot('viewer');
  ok(await d.locator('.rb-feed-why').isVisible(), "the info card says why it's here");
  const before = (await d.ids()).length; for (let i = 0; i < before + 3; i++) { await d.keyboard.press('ArrowRight'); await d.waitForTimeout(60); }
  ok((await d.ids()).length > before, 'the viewer keeps going into the next posts');
  await d.keyboard.press('Escape'); await d.waitForTimeout(500);
  // reload uses the saved batch, refresh makes a new one without what was seen
  await d.full(); await d.waitForTimeout(1000); let n = d.hits.length; await d.reload(); await d.waitForSelector('.rb-feed-grid .thumb'); await d.waitForTimeout(400);
  ok(d.hits.length === n, 'a reload asks the site for nothing');
  ok(!(await d.getByText('Go outside').count()), 'no end in sight');
  const wheel = async (max, stop) => { for (let i = 0; i < max && !(stop && await d.getByText(stop).count()); i++) { await d.mouse.wheel(0, 900); await d.waitForTimeout(100); } };
  await d.mouse.move(900, 500); d.down = true; await wheel(40, 'Realbooru did not answer.'); const cutOff = await d.ids();
  d.down = false; await d.getByRole('button', { name: 'Try again' }).click(); await wheel(10); await d.waitForTimeout(900);
  const long = await d.ids(); ok(long.length > cutOff.length + 20, 'scrolling keeps loading, also after an outage: ' + cutOff.length + ', then ' + long.length + ' posts');
  ok(await d.locator('.rb-feed-grid .rb-feed-in').count() === 0, 'posts already there do not animate again');
  await wheel(100, 'Go outside');
  const last = await d.ids(); ok(last.length > long.length && new Set(last).size === last.length, 'no repeats in ' + last.length + ' posts');
  ok(await d.getByText("That's all of it. Go outside.").isVisible(), 'it ends when every source is dry'); await d.shot('end');
  const seen = await d.gm('rb_feed_seen'); ok(seen.length >= 10, seen.length + ' posts marked as seen');
  await d.getByRole('button', { name: 'New batch' }).last().click(); await d.waitForSelector('.rb-feed-grid .thumb'); await d.waitForTimeout(300);
  ok(!(await d.gm('rb_feed')).items.some((i) => seen.includes(i.id)), 'a new batch has nothing you have seen');
  ok((await d.gm('rb_feed')).src.some((s) => s.name === name), 'a source you added stays for the next batch');
  // the site's errors
  await d.waitForTimeout(200); d.down = true; const kept = await d.ids(); await d.locator('.rb-feed-top .rb-feed-ib').click(); await d.waitForTimeout(800);
  ok(JSON.stringify(await d.ids()) === JSON.stringify(kept), 'a failed refresh keeps the old batch'); d.down = false;
  // search box and Latest
  await d.locator('.rb-feed .searchBox').click(); await d.keyboard.type('blue glow'); await d.keyboard.press('Enter'); await d.waitForURL(/tags=blue/); ok(true, 'the search box searches');
  ok(!(await d.locator('.rb-feed').count()), 'and the post list stays plain');
  ok(!d.errs.length, 'no errors on the way ' + (d.errs[0] || ''));
  };

  const states = async () => {
  const f = await open({ rb_local_favs_purged: true });
  await f.waitForSelector('.rb-feed-chip.big'); await f.shot('first');
  for (const i of [0, 1, 2]) await f.locator('.rb-feed-chip.big:not(.on)').nth(i ? 0 : 1).click();
  await f.getByRole('button', { name: 'Build my feed' }).click(); await f.waitForSelector('.rb-feed-grid .thumb');
  ok((await f.ids()).length > 10 && !f.errs.length, 'three stars make a feed ' + (f.errs[0] || ''));
  const x = await open(TASTE, { down: true }); await x.getByText('Realbooru did not answer.').waitFor(); x.down = false; await x.getByRole('button', { name: 'Try again' }).click(); await x.waitForSelector('.rb-feed-grid .thumb'); ok(true, 'offline, then try again');
  const o = await open({ ...TASTE, homeFeed: false }); await o.waitForTimeout(300); ok(await o.locator('#static-index').isVisible() && !(await o.locator('.rb-feed').count()) && !o.hits.length, "switched off, the site's home is back");
  };

  const phone = async () => {
  const m = await open(TASTE, { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile' });
  await m.waitForSelector('.rb-feed-grid .thumb'); await m.waitForTimeout(600); await m.shot('phone');
  ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone: no sideways scroll');
  await m.locator('.rb-why').first().tap(); await m.waitForTimeout(600); await m.shot('phone-sheet');
  ok(await m.locator('.rb-feed-sheet').isVisible() && !(await m.locator('.rb-modal').count()), 'phone: the label opens the sheet');
  ok(await m.$$eval('.rb-feed-sheet button', (l) => l.every((b) => b.getBoundingClientRect().height >= 44)), 'phone: 44px targets');
  await m.locator('.rb-feed-sheet .rb-feed-menu-tags button').first().tap(); await m.waitForTimeout(300);
  ok((await m.gm('rb_feed_less')).length === 1 && !(await m.locator('.rb-feed-sheet').count()), 'phone: less of');
  await m.locator('.rb-feed-side').scrollIntoViewIfNeeded(); ok(await m.locator('.rb-feed-side').isVisible(), 'phone: sources under the grid');
  await m.evaluate(() => scrollTo(0, 0)); const mb = await m.locator('.rb-feed-grid .thumb').first().boundingBox(); await m.touchscreen.tap(mb.x + 60, mb.y + 60); await m.waitForTimeout(700);
  ok(await m.locator('.rb-modal').count() > 0, 'phone: a tap opens the viewer'); await m.shot('phone-viewer');
  ok(!m.errs.length, 'phone: no errors ' + (m.errs[0] || ''));
  };

  await Promise.all([desktop(), states(), phone()]);
  await browser.close();
  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
