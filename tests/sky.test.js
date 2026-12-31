// Sky page tests: suggestions, names and the list beside the Sky, driven by a real mouse. Run: npm test
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const VER = fs.readFileSync(path.join(ROOT, 'src', '00-header.js'), 'utf8').match(/@version\s+(\S+)/)[1];
const SRC = fs.readFileSync(path.join(ROOT, 'dist', `realbooru-enhancer.${VER}.user.js`), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };

// Two planted groups of tags, a generic tag on every post, and filler that meets nothing else.
const POSTS = Array.from({ length: 60 }, (_, i) => ({ id: 900 - i, t: ['long_hair', 'filler' + String.fromCharCode(97 + i % 26) + 'x', ...(i < 6 ? ['lantern', 'harbor', 'seagull'] : i < 11 ? ['rope', 'leash', 'collar'] : [])] }));
const html = (b) => `<!doctype html><html><head><title>Realbooru</title></head><body><div id="header"></div>${b}</body></html>`;
const FAVS_PAGE = html(POSTS.map((p) => `<span class="thumb"><a id="p${p.id}" href="index.php?page=post&s=view&id=${p.id}"><img src="/art/${p.id}.svg" title="${p.t.join(' ')}"></a><br><a href="#" onclick="document.location='index.php?page=favorites&s=delete&id=${p.id}'">Remove</a></span>`).join('\n'));
const post = (p) => html(`<img id="image" src="/art/${p.id}.svg"><div id="tagLink">${p.t.map((t) => `<a class="tag-type-general" href="index.php?page=post&s=list&tags=${t}">${t}</a>`).join(' ')}</div>`);
const art = (id) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="hsl(${id * 47 % 360},60%,50%)"/></svg>`;
const STORE = {
  showInsults: false, sounds: false, infiniteSite: false, rb_local_favs_purged: true,
  rb_site_favs: JSON.stringify({ syncedAt: Date.now(), uid: '1', items: POSTS.map((p) => ({ id: String(p.id), thumb: `https://realbooru.com/art/${p.id}.svg`, tags: p.t.join(' '), video: p.t.includes('webm'), rating: 's' })) }),
  rb_star_tags: JSON.stringify(['orange', 'glow', 'violet']), rb_star_links: '["glow|orange"]',
  rb_star_pos: JSON.stringify({ orange: [0.2, 0.2], glow: [0.3, 0.25], violet: [0.85, 0.8] }),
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
    p.shot = (n) => p.screenshot({ path: path.join(SHOTS, `sky-${n}.png`) });
    p.palette = async (row) => { await p.keyboard.press('Shift+Space'); await p.locator('.ds-row', { hasText: row }).first().click(); await p.waitForTimeout(500); };
    await p.goto('https://realbooru.com/index.php?page=favorites&s=view&id=1');
    await p.waitForSelector('.rb-fav-grid .thumb');
    await p.waitForTimeout(1500);
    return p;
  };

  const sky = async () => {
    const p = await open(), rows = p.locator('.ds-row-title'), bar = p.locator('.rb-sky-ask'), name = bar.locator('b'), key = (k) => p.keyboard.press(k);
    await key('Shift+Space'); await p.waitForTimeout(400);
    ok(await p.locator('.rb-sky-chart canvas').count() === 1 && !(await p.locator('canvas.rb-sky').count()), 'summary: the palette shows a small chart, not the Sky');
    await key('Enter'); await p.waitForTimeout(1200); await p.shot('page');
    ok(await p.locator('canvas.rb-sky').count() === 1 && await p.locator('.ds-panel-chip').textContent() === 'Sky', 'page: Enter opens the Sky');
    ok(await p.locator('.ds-row', { hasText: '2 stars' }).count() === 1 && (await rows.allTextContents()).includes('violet'), 'page: the list has the constellation and the single star');
    const tags = await bar.locator('.rb-sky-ask-tags').textContent();
    ok(/lantern|leash/.test(tags) && !/long hair|filler/.test(tags), 'suggestion: a planted group, no generic tags: ' + tags);
    const cv = await p.locator('canvas.rb-sky').boundingBox();
    let hit = false; // sweep the pointer until a dashed star answers
    for (let y = 0.15; y < 0.7 && !hit; y += 0.04) for (let x = 0.3; x < 0.7 && !hit; x += 0.03) { await p.mouse.move(cv.x + cv.width * x, cv.y + cv.height * y); hit = await p.locator('.rb-sky-tip.on .rb-sky-label').count() > 0; }
    await p.waitForTimeout(300); await p.shot('ghost-tip');
    const mid = async (s) => { const b = await p.locator('.rb-sky-tip ' + s).boundingBox(); return b.y + b.height / 2; };
    ok(hit && Math.abs(await mid('.rb-sky-label') - await mid('.rb-sky-mini')) < 1, 'suggestion: a dashed star shows its tag, level with the button');
    await p.evaluate(() => { window.__cv = document.querySelector('canvas.rb-sky'); });
    await key('ArrowDown'); await key('Enter'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => window.__cv.isConnected), 'page: moving through the list keeps the Sky running');
    const first = await name.textContent();
    await bar.locator('.ico').click();
    ok(await name.textContent() !== first && (await rows.allTextContents()).includes((await name.textContent()).slice(0, -1)), 'suggestion: another name, also in the list');
    await bar.getByRole('button', { name: 'Rename' }).click(); await p.waitForTimeout(80); await p.keyboard.type('Port of Call'); await key('Enter'); await p.waitForTimeout(500);
    const links = await p.gm('rb_star_links'), stars = await p.gm('rb_star_tags'), all = tags.split(', ');
    ok(all.every((t) => stars.includes(t)) && links.length >= 3 && Object.values(await p.gm('rb_star_names')).filter((n) => n === 'Port of Call').length === 3, 'suggestion: accepting stars, links and names the tags');
    ok(JSON.stringify((await p.gm('rb_star_pos')).orange) === '[0.2,0.2]', 'suggestion: the other stars stay put');
    const next = await bar.locator('.rb-sky-ask-tags').textContent();
    ok(next !== tags, 'suggestion: the next one follows: ' + next);
    await bar.getByRole('button', { name: 'Dismiss' }).click(); await p.waitForTimeout(400);
    ok(!(await bar.count()) && (await p.gm('rb_sky_sug')).groups.length === 1, 'suggestion: dismissed, and none are left');
    await key('Escape'); await p.waitForTimeout(300);
    ok(await p.locator('.rb-sky-chart').count() === 1, 'page: Esc goes back to the palette');
    ok(!p.errs.length, 'no errors ' + (p.errs[0] || ''));
  };
  const off = async () => {
    const q = await open(); await q.palette('Favorite Constellation'); await q.waitForTimeout(900); await q.shot('ask-x');
    await q.locator('.rb-sky-ask-x').click(); await q.waitForTimeout(400);
    ok(!(await q.locator('.rb-sky-ask').count()) && await q.evaluate(() => window.__S.skySuggest) === false, 'X: suggestions stop and the setting is off');
    await q.locator('.rb-toast-undo').click(); await q.waitForTimeout(400);
    ok(await q.locator('.rb-sky-ask').count() === 1 && await q.locator('canvas.rb-sky').count() === 1 && !q.errs.length, 'X: Undo brings them back');
    const p = await open({ skySuggest: false }); await p.palette('Favorite Constellation');
    ok(await p.locator('canvas.rb-sky').count() === 1 && !(await p.locator('.rb-sky-ask').count()), 'setting: with suggestions off there is no bar');
  };

  // The antique map: other drawing, same gestures.
  const map = async () => {
    const p = await open({ skyStyle: 'antique' }); await p.palette('Favorite Constellation'); await p.waitForTimeout(1800); await p.shot('map');
    const b = await p.locator('canvas.rb-sky').boundingBox();
    const px = await p.evaluate(() => { const c = document.querySelector('canvas.rb-sky'), d = c.getContext('2d').getImageData(c.width / 2, c.height * 0.62, 1, 1).data; return [...d]; });
    ok(px[0] > px[2] + 20, 'map: the ground is warm paper, not night blue: ' + px.slice(0, 3));
    await p.mouse.move(b.x + b.width * 0.85, b.y + b.height * 0.8, { steps: 4 }); await p.waitForTimeout(400);
    ok(await p.locator('.rb-sky-tip.on .rb-sky-name').textContent() === 'violet', 'map: a star answers the pointer');
    await p.locator('.rb-sky-tip .rb-sky-name').click(); await p.waitForTimeout(700); await p.shot('map-focus');
    ok(await p.locator('.rb-sky-focus.on').count() === 1, 'map: a star opens');
    await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    await p.mouse.move(b.x + b.width * 0.55, b.y + b.height * 0.5); for (let i = 0; i < 8; i++) await p.mouse.wheel(0, 120); await p.waitForTimeout(1200); await p.shot('map-far');
    ok(!p.errs.length && !(await p.locator('.rb-sky-hint').count()), 'map: no errors ' + (p.errs[0] || ''));
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.keyboard.press('Shift+Space'); await p.keyboard.type('>sky style'); await p.waitForTimeout(500); await p.shot('map-setting');
    await p.locator('.ds-seg button', { hasText: 'Night' }).click(); await p.waitForTimeout(300);
    ok(await p.evaluate(() => window.__S.skyStyle) === 'night', 'map: the setting switches back to Night');
  };

  // Every search from the Sky leaves it and shows the results, on a computer and on a phone.
  const search = async () => {
    const p = await open(), q = () => p.locator('#rb-pal-input').inputValue(), gone = async () => !(await p.locator('canvas.rb-sky').count());
    await p.palette('Favorite Constellation'); await p.waitForTimeout(1200);
    let b = await p.locator('canvas.rb-sky').boundingBox();
    await p.mouse.move(b.x + b.width * 0.85, b.y + b.height * 0.8, { steps: 4 }); await p.waitForTimeout(300);
    await p.locator('.rb-sky-tip .rb-sky-name').click(); await p.waitForTimeout(600);
    await p.locator('.rb-sky-fbtn').first().click(); await p.waitForTimeout(400);
    ok(await q() === 'violet' && await gone(), 'search: an open star searches its tag');
    await p.keyboard.press('Escape'); await p.locator('.ds-row', { hasText: 'Favorite Constellation' }).click(); await p.waitForTimeout(1300); await p.shot('search-bar');
    const tags = (await p.locator('.rb-sky-ask-tags').textContent()).split(', ').join(' ');
    await p.locator('.rb-sky-ask .rb-sky-search').click(); await p.waitForTimeout(400);
    ok(await q() === tags && await gone(), 'search: the suggestion searches all its tags: ' + tags);
    await p.keyboard.press('Escape'); await p.locator('.ds-row', { hasText: 'Favorite Constellation' }).click(); await p.waitForTimeout(1300);
    b = await p.locator('canvas.rb-sky').boundingBox();
    await p.mouse.move(b.x + b.width * 0.25, b.y + b.height * 0.29, { steps: 4 }); await p.waitForTimeout(400); await p.shot('search-tip');
    await p.locator('.rb-sky-tip.on .rb-sky-search').click(); await p.waitForTimeout(400);
    ok((await q()).split(' ').sort().join() === 'glow,orange' && await gone(), 'search: a constellation searches all its tags');
    ok(!p.errs.length, 'search: no errors ' + (p.errs[0] || ''));
  };
  const phone = async () => {
    const p = await open({}, { viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36' });
    await p.locator('[aria-label*="alette"]').first().tap(); await p.waitForTimeout(400);
    await p.locator('.ds-row', { hasText: 'Favorite Constellation' }).tap(); await p.waitForTimeout(1800); await p.shot('search-phone');
    await p.locator('.rb-sky-ask .rb-sky-search').tap(); await p.waitForTimeout(500);
    ok(!(await p.locator('#rb-pal.drill').count()) && (await p.locator('#rb-pal-input').inputValue()).split(' ').length === 3, 'phone: the search leaves the Sky');
    ok(!p.errs.length, 'phone: no errors ' + (p.errs[0] || ''));
  };

  await Promise.all([sky(), off(), map(), search(), phone()]);
  await browser.close();
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
