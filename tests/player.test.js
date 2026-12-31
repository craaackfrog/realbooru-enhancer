// Video player tests for the post page and the Viewer: mock video posts, real mouse, keyboard and taps. Run: npm test
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const VER = fs.readFileSync(path.join(ROOT, 'src', '00-header.js'), 'utf8').match(/@version\s+(\S+)/)[1];
const SRC = fs.readFileSync(path.join(ROOT, 'dist', `realbooru-enhancer.${VER}.user.js`), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };

// Same markup as the site: native controls, loop, and an inline script that sets the volume to 5%.
const POST = `<!doctype html><html><head><title>Realbooru</title></head><body><div id="header"></div><div class="container"><div class="row"><div class="col-md-7 col-lg-7 col-xl-8">
  <div class="imageContainer" style="background: #000; width: 100%; padding: 10px; text-align: center;"><video style="width: 100%;" controls loop id="gelcomVideoPlayer"><source src="/art/clip.webm" type="video/webm"></video>
  <script>var video = document.getElementById('gelcomVideoPlayer'); video.volume = 0.05;</script></div></div>
  <div class="col-md-5"><div id="tagLink">Posted at 2026-12-24 21:14:08 by demo <a class="tag-type-general" href="index.php?page=post&s=list&tags=orange">orange</a></div>
  <form id="edit_form" action="#"><textarea id="tags" name="tags">orange</textarea></form></div></div></div></body></html>`;

const LIST = `<!doctype html><html><head><title>Realbooru</title></head><body><div id="header"></div><div class="items">${[7, 8, 9].map((i) => `<div class="col thumb" id="s${i}"><a id="p${i}" href="index.php?page=post&s=view&id=${i}"><img width="200" height="150" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='150'/%3E" title="orange, webm" style="border: 3px solid #0000ff"></a></div>`).join('')}</div></body></html>`;

// A short clip recorded in the browser, so the repo needs no media file.
const makeClip = async (browser) => {
  const p = await browser.newPage();
  const b64 = await p.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d');
    const rec = new MediaRecorder(c.captureStream(25), { mimeType: 'video/webm' }), parts = []; rec.ondataavailable = (e) => parts.push(e.data);
    const end = new Promise((r) => { rec.onstop = r; }); rec.start();
    for (let i = 0; i < 75; i++) { g.fillStyle = `hsl(${250 + i} 60% 55%)`; g.fillRect(0, 0, 640, 360); await new Promise((r) => setTimeout(r, 40)); }
    rec.stop(); await end;
    const u8 = new Uint8Array(await new Blob(parts).arrayBuffer()); let s = ''; u8.forEach((x) => { s += String.fromCharCode(x); }); return btoa(s);
  });
  await p.close(); return Buffer.from(b64, 'base64');
};

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const CLIP = process.env.CLIP ? fs.readFileSync(process.env.CLIP) : await makeClip(browser);
  const open = async (opt = {}, store = {}, list = false) => {
    const c = await browser.newContext({ viewport: { width: 1400, height: 900 }, ...opt }), p = await c.newPage();
    p.errs = []; p.on('pageerror', (e) => p.errs.push(e.stack));
    await c.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'realbooru.com') return r.abort();
      if (u.pathname.startsWith('/art/')) {
        const m = /bytes=(\d+)-(\d*)/.exec(r.request().headers().range || 'bytes=0-'), a = +m[1], z = m[2] ? +m[2] : CLIP.length - 1;
        return r.fulfill({ status: 206, contentType: 'video/webm', headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${z}/${CLIP.length}` }, body: CLIP.subarray(a, z + 1) });
      }
      return r.fulfill({ contentType: 'text/html', body: u.searchParams.get('s') === 'list' ? LIST : POST });
    });
    await p.addInitScript(([S, src]) => {
      window.GM_getValue = (k, d) => (k in S ? S[k] : d); window.GM_setValue = (k, v) => { S[k] = v; }; window.GM_deleteValue = (k) => { delete S[k]; }; window.GM_listValues = () => Object.keys(S);
      window.GM_xmlhttpRequest = (o) => { if (!/s=view/.test(o.url)) { setTimeout(() => o.onerror({}), 0); return; } fetch(o.url).then((r) => r.text()).then((t) => o.onload({ status: 200, responseText: t }), o.onerror); };
      // With __refuse set, play() answers like a browser that blocks sound before a click.
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        // __abort: the next play() calls are interrupted. __stall: the next video is paused before it is on the page.
        if (window.__abort > 0) { window.__abort--; const p = play.call(this); this.pause(); return p; }
        if (window.__stall) { window.__stall = false; this.addEventListener('loadeddata', () => this.pause(), { once: true }); }
        return window.__refuse && !this.muted ? Promise.reject(new DOMException('blocked', 'NotAllowedError')) : play.call(this);
      };
      window.__S = S;
      addEventListener('DOMContentLoaded', () => new Function(src)());
    }, [{ showInsults: false, sounds: false, rb_local_favs_purged: true, ...store }, SRC]);
    if (list) { await p.goto('https://realbooru.com/index.php?page=post&s=list&tags=webm'); await p.waitForTimeout(500); return p; }
    await p.goto('https://realbooru.com/index.php?page=post&s=view&id=7');
    await p.waitForSelector('.rb-card-page');
    await p.waitForFunction(() => document.querySelector('video').readyState >= 1);
    p.v = () => p.$eval('video', (v) => ({ paused: v.paused, t: v.currentTime, vol: +v.volume.toFixed(2), muted: v.muted, controls: v.controls, loop: v.loop }));
    return p;
  };
  const at = async (p, sel) => { const b = await p.locator(sel).boundingBox(); return [b.x + b.width / 2, Math.min(b.y + b.height / 2, p.viewportSize().height - 100)]; };

  const desktop = async () => {
    const p = await open(), btn = (i) => p.locator('.rb-vp-page .rb-vp-btn').nth(i);
    let s = await p.v();
    ok(!s.controls && await p.locator('.rb-vp-page').count() === 1, 'the player replaces the native controls');
    ok(s.paused && s.loop && !s.muted && s.vol === 1, 'waits for a click, keeps the loop and starts at full volume');
    await p.screenshot({ path: path.join(SHOTS, 'player-post.png') });
    const [x, y] = await at(p, 'video');
    await p.mouse.click(x, y); await p.waitForTimeout(400); s = await p.v(); ok(!s.paused && s.t > 0, 'a click plays');
    await p.waitForTimeout(2700); ok(await p.$eval('.rb-vp', (n) => n.classList.contains('rb-vp-idle')), 'the bar fades while it plays');
    await p.mouse.move(x + 20, y); ok(!(await p.$eval('.rb-vp', (n) => n.classList.contains('rb-vp-idle'))), 'and comes back with the pointer');
    await btn(0).click(); await p.waitForTimeout(100); ok((await p.v()).paused, 'the button pauses');
    await btn(3).click(); await p.waitForTimeout(100); ok((await p.v()).muted, 'mute');
    await btn(3).click(); await p.waitForTimeout(100); s = await p.v(); ok(!s.muted && s.vol === 1, 'unmute goes back to the same volume: ' + s.vol);
    ok(!(await p.evaluate(() => 'rb_player_mute' in window.__S)), "the Viewer's mute memory is untouched");
    await btn(0).click(); await p.waitForTimeout(100); const y0 = await p.evaluate(() => scrollY);
    await p.keyboard.press('Space'); await p.waitForTimeout(100); ok((await p.v()).paused, 'Space still works after a button click');
    ok(await p.evaluate(() => scrollY) === y0, 'and does not scroll the page');
    await p.keyboard.press('m'); await p.waitForTimeout(100); ok((await p.v()).muted, 'M mutes');
    const r = await p.locator('.rb-vp-rail').boundingBox();
    if (await p.$eval('video', (v) => isFinite(v.duration))) {
      await p.mouse.click(r.x + r.width / 2, r.y + 2); await p.waitForTimeout(300);
      const f = await p.$eval('video', (v) => v.currentTime / v.duration); ok(Math.abs(f - 0.5) < 0.05, 'the seek bar seeks: ' + f.toFixed(2));
    }
    await p.screenshot({ path: path.join(SHOTS, 'player-post-used.png') });
    await btn(4).click(); await p.waitForTimeout(400); ok(await p.evaluate(() => !!document.fullscreenElement && document.fullscreenElement.matches('.rb-vp')), 'fullscreen keeps the bar');
    await p.screenshot({ path: path.join(SHOTS, 'player-post-full.png') });
    ok(!p.errs.length, 'no page errors ' + p.errs.join('\n'));
  };
  const mobile = async () => {
    const p = await open({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile' });
    const [x, y] = await at(p, 'video');
    await p.touchscreen.tap(x, y); await p.waitForTimeout(400); ok(!(await p.v()).paused, 'phone: a tap plays');
    const o = await p.evaluate(() => { const b = document.querySelector('.rb-vp-bar').getBoundingClientRect(), l = [...document.querySelectorAll('.rb-vp-btn')].pop().getBoundingClientRect(); return l.right <= b.right && b.right <= innerWidth; });
    ok(o, 'phone: the bar fits');
    await p.screenshot({ path: path.join(SHOTS, 'player-post-phone.png') });
    ok(!p.errs.length, 'phone: no page errors ' + p.errs.join('\n'));
  };
  const viewer = async () => {
    const V = '.rb-vp:not(.rb-vp-page) video';
    const state = async (p) => { await p.waitForFunction((q) => { const v = document.querySelector(q); return v && v.readyState >= 1; }, V, { timeout: 8000 }); await p.waitForTimeout(400); return p.$eval(V, (v) => ({ muted: v.muted, vol: v.volume, paused: v.paused })); };
    const show = async (p) => { const b = await p.locator('#s7 img').boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.waitForTimeout(650); await p.mouse.up(); await p.waitForTimeout(700); return state(p); };
    const next = async (p) => { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500); return state(p); };
    let p = await open({}, { rb_player_vol: '{"v":1,"m":true}' }, true), s = await show(p);
    ok(!s.muted && s.vol === 1, 'viewer: opens with sound, whatever the old key says');
    ok(!s.paused, 'viewer: and plays by itself');
    await p.keyboard.press('m'); await p.waitForTimeout(100); s = await next(p); ok(s.muted, 'viewer: a mute by the user is kept for the next video');
    await p.keyboard.press('m'); await p.waitForTimeout(100); s = await next(p); ok(!s.muted && s.vol === 1, 'viewer: and so is the unmute');
    ok(!p.errs.length, 'viewer: no page errors ' + p.errs.join('\n'));
    p = await open({}, {}, true); await p.evaluate(() => { window.__refuse = true; });
    s = await show(p); ok(s.muted && !s.paused, 'viewer: plays muted when the browser refuses sound');
    await p.evaluate(() => { window.__refuse = false; });
    s = await next(p); ok(!s.muted, 'viewer: and the next video has sound again');
    p = await open({}, {}, true); await show(p);
    // A video dropped before it starts rejects play() with AbortError.
    await p.evaluate((q) => { const v = document.querySelector(q); v.pause(); }, V);
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(60); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(60); await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(500); s = await state(p); ok(!s.muted, 'viewer: skipping fast does not mute');
    p = await open({}, {}, true); await p.evaluate(() => { window.__abort = 1; }); s = await show(p);
    ok(!s.paused && !s.muted, 'viewer: an interrupted start plays anyway, with sound');
    await p.evaluate(() => { window.__abort = 2; }); s = await next(p); ok(!s.paused && s.muted, 'viewer: interrupted twice, it plays muted');
    await p.evaluate(() => { window.__stall = true; }); s = await next(p); ok(!s.paused && !s.muted, 'viewer: a video paused before it shows plays once it does');
  };
  const viewerPhone = async () => {
    const p = await open({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile' }, {}, true);
    const V = '.rb-vp:not(.rb-vp-page) video', paused = () => p.$eval(V, (v) => v.paused);
    const idle = () => p.$eval('.rb-vp', (w) => w.classList.contains('rb-vp-idle'));
    const tap = async (q) => { const b = await p.locator(q).first().boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(300); };
    await tap('#s7 img'); await p.waitForFunction((q) => { const v = document.querySelector(q); return v && !v.paused; }, V, { timeout: 8000 });
    await p.waitForFunction(() => document.querySelector('.rb-vp.rb-vp-idle'), null, { timeout: 6000 });
    await tap(V); ok(!(await paused()) && !(await idle()), 'viewer on a phone: a tap shows the bar and the video keeps playing');
    await tap('.rb-vp-btn'); ok(await paused(), 'viewer on a phone: the pause button pauses');
    await tap(V); ok(await paused(), 'viewer on a phone: a tap on a paused video leaves it paused');
    const c = await p.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), b = r('.rb-counter'), n = [...document.querySelectorAll('.rb-counter > *')].filter((x) => x.offsetWidth); return { all: n.map((x) => x.className), l: n[0].getBoundingClientRect().left - b.left, r: b.right - n[n.length - 1].getBoundingClientRect().right }; });
    ok(!c.all.some((x) => /sep|hint/.test(x)) && Math.abs(c.l - c.r) < 1, 'viewer on a phone: the counter is only arrows and position, centered ' + JSON.stringify(c));
    await p.screenshot({ path: path.join(SHOTS, 'viewer-phone.png') });
    ok(!p.errs.length, 'viewer on a phone: no page errors ' + p.errs.join('\n'));
  };
  await desktop(); await mobile(); await viewer(); await viewerPhone();
  await browser.close();
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
