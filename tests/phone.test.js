// Phone layout: For you, Posts and Favorites share their margins and gaps. Run: npm test
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const VER = fs.readFileSync(path.join(ROOT, 'src', '00-header.js'), 'utf8').match(/@version\s+(\S+)/)[1];
const SRC = fs.readFileSync(path.join(ROOT, 'dist', `realbooru-enhancer.${VER}.user.js`), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const IMG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='150' height='200'/%3E";
const page = (b) => `<!doctype html><html><head><title>Realbooru</title><style>body{margin:0}</style></head><body>${b}</body></html>`;
const ids = [1, 2, 3, 4, 5, 6];
const thumb = (i) => `<div class="col thumb" id="s${i}"><a id="p${i}" href="index.php?page=post&s=view&id=${i}"><img src="${IMG}" title="orange"></a></div>`;
// Padding and empty blocks around the content, as the site has them.
const LIST = page(`<div id="header"></div><div class="content"><div style="height: 30px"></div><form action="index.php?page=search" method="post"><input class="searchBox" name="tags"><input type="submit" class="searchButton" value="Search"></form><div class="flex_container"><div class="flex_content_main"><div class="items">${ids.map(thumb).join('')}</div></div></div></div>`);
const FAVS = page(`<div id="header"></div><div id="content" style="padding: 0 15px">${ids.map((i) => `<span class="thumb"><a id="p${i}" href="index.php?page=post&s=view&id=${i}"><img src="${IMG}" title="orange"></a></span>`).join('')}</div>`);
const HOME = page('<div id="header"></div><div id="static-index"><form action="index.php?page=search" method="post"><input name="tags"></form></div>');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const now = Date.now(), feed = { at: now, full: true, round: 0, deep: 0, src: [{ id: 'x', q: 'orange', k: 'star', n: 'orange' }], items: ids.map((i) => ({ id: String(i), thumb: IMG, tags: 'orange', s: 'x', f: 1 })) };
  const at = async (url, grid, name) => {
    const c = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile' }), p = await c.newPage(), errs = [];
    p.on('pageerror', (e) => errs.push(e.stack));
    await c.route('**/*', (r) => {
      const u = new URL(r.request().url()), q = u.searchParams;
      if (u.hostname !== 'realbooru.com') return r.abort();
      return r.fulfill({ contentType: 'text/html', body: q.get('page') === 'favorites' ? FAVS : q.get('s') === 'list' ? LIST : HOME });
    });
    await p.addInitScript(([S, src]) => {
      window.GM_getValue = (k, d) => (k in S ? S[k] : d); window.GM_setValue = (k, v) => { S[k] = v; }; window.GM_deleteValue = (k) => { delete S[k]; }; window.GM_listValues = () => Object.keys(S);
      window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror({}), 0); };
      addEventListener('DOMContentLoaded', () => new Function(src)());
    }, [{ showInsults: false, sounds: false, infiniteSite: false, rb_feed: JSON.stringify(feed) }, SRC]);
    await p.goto('https://realbooru.com/' + url); await p.waitForTimeout(1200);
    await p.screenshot({ path: path.join(SHOTS, `phone-${name}.png`) });
    const m = await p.evaluate((g) => {
      const t = [...document.querySelectorAll(g + ' .thumb')].slice(0, 3).map((n) => n.getBoundingClientRect()), f = [...document.querySelectorAll('form[action*="page=search"]')].find((n) => n.offsetHeight);
      if (t.length < 3) return null;
      return { left: t[0].left, right: innerWidth - t[1].right, x: t[1].left - t[0].right, y: t[2].top - t[0].bottom, search: f && f.getBoundingClientRect().top - document.querySelector('.rb-hdr').getBoundingClientRect().bottom, wide: document.documentElement.scrollWidth > innerWidth };
    }, grid);
    ok(m && !m.wide && !errs.length, `${name}: fits, no errors ${JSON.stringify(m)} ${errs[0] || ''}`);
    return m || {};
  };
  const [you, posts, favs] = await Promise.all([at('', '.rb-feed-grid', 'for-you'), at('index.php?page=post&s=list', '.items', 'posts'), at('index.php?page=favorites&s=view&id=1', '.rb-fav-grid', 'favorites')]);
  const same = (a, b, k) => k.every((x) => Math.abs(a[x] - b[x]) < 1);
  ok(same(you, favs, ['left', 'right']), 'Favorites: side margins match For you');
  ok(same(you, favs, ['x', 'y']), 'Favorites: gaps match For you');
  ok(same(you, posts, ['left', 'right', 'x', 'y']), 'Posts: margins and gaps match For you');
  ok(same(you, posts, ['search']), 'Posts: the search bar sits where For you has it');
  await browser.close();
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
