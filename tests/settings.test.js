// Palette settings and the ">" mode, with a real mouse and keyboard. Run: npm test
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const VER = fs.readFileSync(path.join(ROOT, 'src', '00-header.js'), 'utf8').match(/@version\s+(\S+)/)[1];
const SRC = fs.readFileSync(path.join(ROOT, 'dist', `realbooru-enhancer.${VER}.user.js`), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const HTML = '<!doctype html><html><head><title>Realbooru</title></head><body><div id="header"></div><div id="tag-sidebar"></div><div class="items"></div></body></html>';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const open = async (opt = {}, store = {}) => {
    const c = await browser.newContext({ viewport: { width: 1400, height: 900 }, ...opt }), p = await c.newPage();
    p.setDefaultTimeout(5000); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.stack));
    await c.route('**/*', (r) => (new URL(r.request().url()).hostname === 'realbooru.com' ? r.fulfill({ contentType: 'text/html', body: HTML }) : r.abort()));
    await p.addInitScript(([S, src]) => {
      window.__S = S; Array.prototype.toJSON = function () { return this; }; // like Prototype.js
      window.GM_getValue = (k, d) => (k in S ? S[k] : d); window.GM_setValue = (k, v) => { S[k] = v; }; window.GM_deleteValue = (k) => { delete S[k]; }; window.GM_listValues = () => Object.keys(S);
      window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror({}), 0); };
      document.addEventListener('DOMContentLoaded', () => new Function(src)());
    }, [{ showInsults: false, sounds: false, ...store }, SRC]);
    await p.goto('https://realbooru.com/index.php?page=post&s=list'); await p.waitForTimeout(400);
    p.val = (k) => p.evaluate((x) => window.__S[x], k);
    p.titles = () => p.$$eval('#rb-pal-list .ds-row-title', (l) => l.map((n) => n.textContent));
    p.row = (t) => p.locator('#rb-pal-list .ds-row').filter({ has: p.locator('.ds-row-title', { hasText: new RegExp('^' + t.replace(/[?]/g, '\\?') + '$') }) });
    p.type = async (t) => { while (await p.locator('#rb-pal-backdrop.open').count()) await p.keyboard.press('Escape'); await p.keyboard.press('Shift+Space'); await p.keyboard.type(t); await p.waitForTimeout(80); };
    p.shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
    p.sel = () => p.$eval('.ds-row.sel .ds-row-title', (n) => n.textContent);
    return p;
  };

  const p = await open();
  await p.keyboard.press('Shift+Space'); await p.waitForTimeout(400);
  await p.shot('settings-home');
  await p.row('Settings').click(); await p.waitForTimeout(400);
  const page = (await p.titles()).slice(1), sections = await p.$$eval('#rb-pal-list .ds-section', (l) => l.map((n) => n.textContent));
  ok(sections[0] === 'Appearance' && sections[sections.length - 1] === 'Info', 'sections: ' + sections.join(', '));
  ok(await p.sel() === 'Accent color', 'opens on the first setting');
  await p.shot('settings-page');
  const keys = SRC.match(/const defaults = \{([\s\S]*?)\n  \};/)[1].match(/^\s+(\w+):|, (\w+):/gm).map((x) => x.replace(/[^\w]/g, ''));
  const inPage = SRC.slice(SRC.indexOf('function settingsGroups'), SRC.indexOf('function resetSettings'));
  const named = { accentColor: 'accent', fontFamily: 'font', logoFont: 'logo' };
  const missing = keys.filter((k) => !inPage.includes(`'${named[k] || k}'`) && !inPage.includes('settings.' + k));
  ok(keys.length > 35 && !missing.length, `every stored setting has a row (${keys.length}) ${missing}`);
  ok(await p.$$eval('#rb-pal-list .ds-row-txt > div', (l) => l.filter((n) => n.scrollWidth > n.clientWidth).map((n) => n.textContent)).then((l) => (l.length ? console.log('cut:', l) : 0, !l.length)), 'no text is cut off');

  await p.locator('.ds-swatch').nth(2).click(); ok(await p.val('accentColor') === '#22d3ee', 'a color is picked in its row');
  await p.keyboard.press('ArrowRight'); ok(await p.val('accentColor') === '#a78bfa', 'the arrow keys change it');
  const slider = p.row('Backdrop blur').locator('.ds-range'); await slider.scrollIntoViewIfNeeded();
  const b = await slider.boundingBox();
  await p.mouse.move(b.x + 80, b.y + 2); await p.mouse.down(); await p.mouse.move(b.x + 100, b.y + 70, { steps: 6 }); await p.mouse.move(b.x + b.width + 5, b.y + 70, { steps: 6 }); await p.mouse.up();
  ok(await p.val('searchBgBlur') === 20 && await p.row('Backdrop blur').locator('.ds-range-value').textContent() === '20 px', 'a slider drags to its end, past other rows');
  ok(await p.sel() === 'Backdrop blur', 'the drag keeps its row selected');
  await p.shot('settings-backdrop');
  await p.keyboard.press('ArrowLeft'); ok(await p.val('searchBgBlur') === 18, 'then the arrow keys move it');
  await p.row('Favorite badges').click(); await p.waitForTimeout(400); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  const gaps = await p.evaluate(async () => { const y = (s) => document.querySelector(s).getBoundingClientRect().y, out = []; document.querySelector('.ds-row.sel').click(); for (let i = 0; i < 6; i++) { await new Promise(requestAnimationFrame); out.push(Math.abs(y('.ds-row.sel') - y('.ds-hl'))); } return out; });
  ok(gaps.every((g) => g < 1), 'the highlight stays on its row when a setting changes: ' + gaps);
  ok(await p.val('showBadges') === false && await p.row('Favorite badges').locator('.ds-switch').getAttribute('aria-checked') === 'false', 'a switch flips in its row');
  await p.row('Toast duration').locator('button', { hasText: /^5 s$/ }).click(); await p.waitForTimeout(500);
  ok(await p.val('devToastMs') === 5000, 'a segment is picked in its row');
  const at = await p.row('Toast duration').evaluate((r) => ['i', '[aria-pressed="true"]'].map((s) => r.querySelector('.ds-seg ' + s).getBoundingClientRect().x));
  ok(Math.abs(at[0] - at[1]) < 2, 'its highlight is on the pressed button');
  await p.row('Hover dots').hover(); await p.shot('settings-sky');
  await p.row('Insult toasts').locator('.ds-switch').click(); await p.row('Dark Souls insults').locator('.ds-switch').click(); await p.shot('settings-toast');
  const scroll = await p.$eval('#rb-pal-list', (n) => n.scrollTop);
  await p.row('Panic key').click(); await p.waitForTimeout(100);
  ok(scroll > 200 && Math.abs(await p.$eval('#rb-pal-list', (n) => n.scrollTop) - scroll) < 60, 'a change keeps the scroll position');

  await p.row('Logo font').click(); await p.waitForTimeout(300);
  ok((await p.titles()).includes('Futura Heavy'), 'fonts open a page'); await p.shot('settings-logo');
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  ok(await p.sel() === 'Logo font' && (await p.titles()).length === page.length + 1, 'Esc returns to the row it came from');

  await p.type('>'); await p.waitForTimeout(300);
  const all = await p.titles();
  ok(page.every((t) => all.filter((x) => x === t).length === 1), '> lists every setting once: ' + page.filter((t) => all.filter((x) => x === t).length !== 1));
  ok(new Set(all).size === all.length && all.includes('Back up settings') && !all.includes('Random post') && !all.includes('Back'), `> lists the commands too, without the links (${all.length} rows)`);
  await p.shot('settings-commands');
  await p.row('Shake to preview').locator('.ds-switch').click(); ok(await p.val('shakePreview') === false, 'a setting changes right in >');
  await p.type('>settings'); ok(await p.sel() === 'Settings', '>settings leads to the page');
  await p.type('>futura'); ok(await p.sel() === 'Logo font', 'a setting is found by an option'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); await p.keyboard.press('Escape'); ok(await p.inputValue('#rb-pal-input') === 'futura' && await p.sel() === 'Logo font', 'Esc returns to the search');
  await p.type('>pools'); ok((await p.titles()).includes('Pools'), 'typed text also finds the site pages');
  await p.type('/backdrop blur'); await p.waitForTimeout(500); ok((await p.titles()).includes('Backdrop blur') && (await p.sel()) === 'backdrop blur', 'a plain search finds it, and Enter still searches posts');
  await p.type('/red'); await p.waitForTimeout(500); console.log('INFO plain "red":', (await p.titles()).join(' | '));
  await p.type('>version'); const info = await p.textContent('#rb-pal-detail'); ok(info.includes('Version ' + VER) && info.includes('Open the palette'), 'Info shows version and shortcuts'); await p.shot('settings-info');
  await p.type('>worker cloud'); await p.type('>cloud'); await p.shot('settings-data');
  await p.type('>reset'); await p.keyboard.press('Enter'); ok((await p.titles()).includes('Reset all settings?') && await p.val('devToastMs') === 5000, 'reset asks first');
  await p.type('>reset'); ok((await p.titles()).includes('Reset settings'), 'moving on takes it back');
  await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); await p.waitForTimeout(100); ok(await p.val('devToastMs') === 3200 && await p.val('accentColor') === '#f97316', 'the second press resets');
  ok(!p.errs.length, 'no errors ' + p.errs.join('\n'));

  const d = await open(); await d.keyboard.press('Shift+Space'); await d.waitForTimeout(400);
  const dBack = d.locator('.rb-pal-back'), dHome = () => d.locator('.rb-pal-prefixes').isVisible(); ok(!await dBack.isVisible(), 'no Back button outside a mode');
  for (const k of ['/', '>', '*']) { await d.keyboard.type(k); await d.waitForTimeout(150); if (k === '>') await d.shot('palette-mode'); const was = await dHome(); await dBack.click(); ok(!was && await dHome(), `one click leaves ${k}`); }
  await d.keyboard.type('>'); await d.keyboard.press('Backspace'); ok(await dHome(), 'Backspace in the empty box still leaves a mode, and the focus came back');

  const old = await open({}, { fxSat: false, devSkyEvents: 'often' });
  await old.keyboard.press('Shift+Space'); await old.keyboard.type('>satellite');
  ok(await old.row('Satellite').locator('[aria-pressed="true"]').textContent() === 'Off', 'a satellite switched off by an older build stays off');
  await old.row('Satellite').locator('button', { hasText: 'Rare' }).click(); ok(await old.val('fxSat') === true && await old.val('devSkyEvents') === 'rare', 'and can be turned on again');

  const m = await open({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile' });
  await m.locator('.rb-hdr button[aria-label*="alette"], [aria-label*="ommand palette"]').first().tap(); await m.waitForTimeout(500);
  // The keyboard follows the focus, so the field must not have it until it is tapped.
  const typing = () => m.evaluate(() => document.activeElement.id === 'rb-pal-input'), field = m.locator('#rb-pal-input'), pick = (x) => m.locator(`.rb-pal-prefixes [data-prefix="${x}"]`);
  const reopen = async () => { await m.locator('.rb-pal-x').tap(); await m.waitForTimeout(300); await m.locator('.rb-hdr button[aria-label*="alette"], [aria-label*="ommand palette"]').first().tap(); await m.waitForTimeout(500); };
  ok(!await typing(), 'phone: opening the palette keeps the keyboard closed');
  await field.tap(); ok(await typing(), 'phone: a tap on the field opens it');
  await pick('/').tap(); await m.waitForTimeout(100); ok(!await typing(), 'phone: picking a mode closes it');
  const back = m.locator('.rb-pal-back'), leave = async () => { await back.tap(); await m.waitForTimeout(100); };
  await reopen(); await leave(); await pick('>').tap(); await m.waitForTimeout(400); ok(!await typing(), 'phone: still closed in a mode, after it was used once');
  await m.shot('palette-mode-phone');
  await leave(); ok(await pick('/').isVisible() && !await back.isVisible() && !await typing(), 'phone: one tap on Back leaves the mode, keyboard closed');
  await m.row('Settings').tap(); await m.shot('settings-phone'); ok(!await typing(), 'phone: closed in Settings');
  await leave(); ok(await pick('/').isVisible(), 'phone: one tap on Back leaves Settings'); await m.row('Settings').tap(); await m.waitForTimeout(300);
  await m.row('Logo font').tap(); await m.waitForTimeout(300); await leave(); ok((await m.titles()).includes('Accent color'), 'phone: Back on a font page returns to Settings');
  const sw = m.row('Site theme').or(m.row('Favorite badges')).first().locator('.ds-switch'); await sw.scrollIntoViewIfNeeded(); await sw.tap(); await m.waitForTimeout(200); ok(!await typing(), 'phone: closed after a switch is flipped');
  ok(await m.$$eval('.ds-row-end > *', (l) => l.every((n) => n.getBoundingClientRect().right <= 360)), 'the controls fit on a phone');
  const cut = await m.$$eval('.ds-row-title', (l) => l.filter((n) => n.scrollWidth > n.clientWidth).map((n) => n.textContent)); ok(!cut.length, 'no title is cut off on a phone: ' + cut);
  const t = m.row('Toast duration'); await t.scrollIntoViewIfNeeded(); await t.locator('button', { hasText: '8 s' }).tap(); ok(await m.val('devToastMs') === 8000, 'a tap picks an option'); await m.shot('settings-phone-2');
  const s = m.row('Motion speed').locator('.ds-range'); await s.scrollIntoViewIfNeeded(); const q = await s.boundingBox(); await m.touchscreen.tap(q.x + q.width - 2, q.y + 2); await m.waitForTimeout(200);
  ok(await m.val('motionSpeed') >= 175 && await m.sel() === 'Motion speed', 'a tap moves a slider: ' + await m.val('motionSpeed'));
  ok(!(await m.titles()).includes('Upload drawer'), 'no desktop-only settings on a phone');
  ok(!m.errs.length, 'no errors on a phone ' + m.errs.join('\n'));
  console.log(pass, 'pass', fail, 'fail'); await browser.close(); process.exitCode = fail ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
