// Sync and interface tests: simulated browsers against the real Worker code. Run: npm test
const { chromium } = require('playwright'); const fs=require('fs'); const path=require('path');
const ROOT=path.join(__dirname,'..'); const SHOTS=path.join(__dirname,'shots'); fs.mkdirSync(SHOTS,{recursive:true});
const VER=fs.readFileSync(path.join(ROOT,'src','00-header.js'),'utf8').match(/@version\s+(\S+)/)[1];
const BUILD=`realbooru-enhancer.${VER}.user.js`;
const SRC=fs.readFileSync(path.join(ROOT,'dist',BUILD),'utf8');
let pass=0,fail=0; const ok=(c,m)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+m)};
const kv=new Map(); const SYNC={async get(k,t){const v=kv.get(k);return v==null?null:t==='json'?JSON.parse(v):v},async put(k,v){kv.set(k,v)},async list({prefix}){return{keys:[...kv.keys()].filter(k=>k.startsWith(prefix)).sort().map(name=>({name}))}}};
(async()=>{
 const W=(await import('data:text/javascript,'+encodeURIComponent(fs.readFileSync(path.join(ROOT,'worker','sync-worker.js'),'utf8')))).default;
 let net=true, puts=0;
 const call=async(o)=>{ if(!net) return null; if(o.method==='PUT')puts++; const r=await W.fetch(new Request(o.url,{method:o.method,headers:o.headers,body:o.data}),{SYNC}); return{status:r.status,responseText:await r.text()}};
 const nob=await W.fetch(new Request('https://x.dev/'),{}); ok(nob.status===503,'worker explains missing binding');
 const b=await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
 const svg=(i)=>`data:image/svg+xml,`+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"><rect width="1600" height="1000" fill="hsl(${i*40},60%,45%)"/></svg>`);
 const html=`<!doctype html><html><head><title>t</title><script>Array.prototype.toJSON=function(){return '['+[].map.call(this,function(x){return JSON.stringify(x)}).join(', ')+']'}</script></head><body><div id="header"></div><div class="items">${[1,2,3,4,5,6,7,8,9].map(i=>`<div class="col thumb" id="s${i}"><a id="p${i}" href="index.php?page=post&s=view&id=${i}"><img src="${svg(i)}" title="red, blue tag, t${i}" width="150"></a></div>`).join('')}</div></body></html>`;
 const mk=async(name,store,opt={})=>{const c=await b.newContext(Object.assign({viewport:{width:1500,height:900}},opt)); const p=await c.newPage(); p.errs=[]; p.on('pageerror',e=>p.errs.push(e.stack));
  p.store=store;
  const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
  await p.route('**/*',async r=>{const q=r.request(); if(/x\.workers\.dev/.test(q.url())){ if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors}); const o=await call({url:q.url(),method:q.method(),headers:{authorization:q.headers().authorization||''},data:q.postData()||undefined}); return o?r.fulfill({status:o.status,headers:cors,body:o.responseText}):r.abort()} return /realbooru\.com\/index/.test(r.request().url())&&r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:html}):r.abort()});
  p.snap=async()=>{p.store=JSON.parse(await p.evaluate(()=>{const t=Array.prototype.toJSON;delete Array.prototype.toJSON;const r=JSON.stringify(window.__S||{});Array.prototype.toJSON=t;return r}))};
  p.go=async(first)=>{if(!first)await p.snap(); await p.goto('https://realbooru.com/index.php?page=post&s=list&tags=all');
   await p.evaluate(([st,src])=>{const S=Object.assign({},st);window.__S=S;const J=JSON.stringify;const T=(v)=>{const t=Array.prototype.toJSON;delete Array.prototype.toJSON;const r=J(v);Array.prototype.toJSON=t;return r};
    window.GM_getValue=(k,d)=>k in S?S[k]:d;window.GM_setValue=(k,v)=>{S[k]=v};window.GM_deleteValue=(k)=>{delete S[k]};window.GM_listValues=()=>Object.keys(S);
    window.GM_xmlhttpRequest=(o)=>{ if(!/x\.workers\.dev/.test(o.url)){setTimeout(()=>o.onerror&&o.onerror({}),5);return} fetch(o.url,{method:o.method,headers:o.headers,body:o.data}).then(async r=>o.onload({status:r.status,responseText:await r.text()}),()=>o.onerror({}))};
    window.confirm=()=>true;
    const hook="window.__t={cloudConnect,cloudSync,toggleStarTag,starTags,save,settings,cloudRestore,toggleStarLink,starLinks,nameConstellation,starNames,togglePin,getPins,insDismiss,insReset,insOff,dropPref,saveStarPos,starPos,CLOUD,openPalette,exportData};";
    const i=src.lastIndexOf("if (document.readyState === 'loading')"); const s=document.createElement('script');s.textContent=src.slice(0,i)+hook+src.slice(i);document.head.appendChild(s)},[p.store,SRC]); await p.waitForTimeout(300)};
  p.t=async(fn,a)=>{const v=await p.evaluate(fn,a);await p.snap();return v}; p.sync=()=>p.t(()=>__t.cloudSync()); await p.go(true); return p};
 const A=await mk('A',{accentColor:'#ff24af',rb_star_tags:JSON.stringify(['a','b','c','d','e','f','g','h']),rb_star_links:'["a|b"]',rb_star_names:'{"a":"Duo"}',rb_search_pins:'["p1","p2"]'});
 ok(!A.errs.length,'script loads clean '+(A.errs[0]||''));
 let e=await A.t(()=>__t.cloudConnect('nope').catch(x=>x.message)); ok(/https/.test(e),'bad address refused');
 await A.t(()=>__t.cloudConnect('https://x.workers.dev/')); const code=A.store.rb_sync_code; ok(/#.{43}$/.test(code||''),'first browser gets a code');
 ok(!/redhead|ff24af|a\|b/.test([...kv.values()].join()),'server copy is unreadable');
 // empty browser joins
 const B=await mk('B',{}); await B.t(c=>__t.cloudConnect(c),code);
 ok(await B.t(()=>__t.starTags().join())==='a,b,c,d,e,f,g,h','empty browser receives stars'); ok(await B.t(()=>__t.settings.accentColor)==='#ff24af','and settings'); ok(await B.t(()=>__t.starNames().a)==='Duo','and names');
 await A.sync(); ok(await A.t(()=>__t.starTags().length)===8,'empty browser wiped nothing');
 // C has its own stars and conflicting setting
 const C=await mk('C',{accentColor:'#22d3ee',rb_star_tags:'["z","a"]'},{viewport:{width:360,height:780},userAgent:'Android Mobile',isMobile:true,hasTouch:true}); await C.t(c=>__t.cloudConnect(c),code);
 ok(await C.t(()=>__t.starTags().length)===9&&await C.t(()=>__t.settings.accentColor)==='#ff24af','joining browser merges stars, takes shared settings');
 ok(await C.t(()=>__t.settings.keyboardNav)===false,'phone overrides kept');
 // concurrent edits, offline
 net=false; await A.t(()=>{__t.toggleStarTag('a');__t.toggleStarTag('new_a')}); ok(await A.sync()===false,'offline reports failure'); net=true;
 await B.t(()=>{__t.toggleStarTag('new_b');__t.toggleStarLink('b','c');__t.togglePin('p3');__t.saveStarPos('b',.2,.3);__t.insDismiss('i1');__t.save('motionSpeed',150)}); await B.sync(); await A.go(); await A.waitForTimeout(1500); await B.sync(); await C.sync(); await A.sync();
 const S=p=>p.t(()=>JSON.stringify([__t.starTags().sort().join(),__t.starLinks().join(),__t.getPins().slice().sort().join(),String(__t.starPos().b),__t.insOff().i1,__t.settings.motionSpeed]));
 const [sa,sb,sc]=[await S(A),await S(B),await S(C)]; ok(sa===sb&&sb===sc,'all three agree '+sa); ok(/new_a/.test(sa)&&/new_b/.test(sa)&&!/"a,/.test(sa),'both edits kept, unstar carried');
 // idle syncs do not write
 let n=puts; await A.sync();await B.sync();await C.sync(); ok(puts===n,'idle syncs write nothing');
 // storage loss
 await B.t(()=>{GM_deleteValue('rb_star_tags');GM_deleteValue('rb_star_tags_prev');localStorage.clear()}); await B.sync(); ok(await S(B)===sa,'lost star list comes back');
 await B.t(()=>{GM_setValue('rb_star_tags','[]')}); await B.sync(); ok(await S(B)===sa,'emptied star list comes back');
 // wipe is propagated
 await A.t(()=>__t.dropPref('rb_star_pos')); await A.t(()=>__t.insReset()); await A.sync(); await B.sync(); ok(await B.t(()=>Object.keys(__t.starPos()).length+Object.keys(__t.insOff()).length)===0,'confirmed clear reaches others');
 // wrong code
 const D=await mk('D',{rb_star_tags:'["q"]'}); e=await D.t(()=>__t.cloudConnect('https://x.workers.dev/').catch(x=>x.message)); ok(/already has/.test(e)&&!D.store.rb_sync_code,'stranger refused: '+e);
 // restore snapshot
 const day=[...kv.keys()].find(k=>k.startsWith('snap:')); kv.set(day,kv.get('cur')); const before=await S(A);
 await A.t(()=>{__t.toggleStarTag('b');__t.save('accentColor','#a78bfa')}); await A.sync(); await B.t(d=>__t.cloudRestore(d),day.slice(5)); await A.sync();
 ok(await A.t(()=>__t.starTags().includes('b')&&__t.settings.accentColor==='#ff24af'),'restore reaches other browsers');
 // corrupt server copy never clobbers
 const cur=kv.get('cur'); kv.set('cur',JSON.stringify({rev:'zz',data:'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'})); n=puts; ok(await A.sync()===false&&puts===n&&await A.t(()=>__t.starTags().length)>7,'unreadable copy leaves local data alone'); kv.set('cur',cur);
 for(const [p,x] of [[A,'A'],[B,'B'],[C,'C'],[D,'D']]) ok(!p.errs.length,x+' no page errors '+(p.errs[0]||''));
 // UI
 const info=async(p,f,mobile)=>{await p.t(()=>__t.openPalette());await p.waitForTimeout(500);const r=p.locator('.rb-pal-row',{hasText:/Info/}).first(); if(!(await r.count())){console.log('rows',await p.locator('.rb-pal-row').allTextContents());return}
  await (mobile?r.tap():r.hover());await p.waitForTimeout(500);await p.screenshot({path:f})};
 await info(D,SHOTS+'/off.png'); 
 const inp=D.locator('.rb-sync-form input'); const typeIn=async(l,v)=>{const q=await l.boundingBox();await D.mouse.click(q.x+40,q.y+q.height/2);await D.waitForTimeout(150);await D.keyboard.type(v,{delay:5})}; await typeIn(inp,'https://x.workers.dev/'); ok(await inp.inputValue()==='https://x.workers.dev/','typing works in the field: '+await inp.inputValue()); await D.keyboard.press('Escape'); ok(await D.evaluate(()=>document.activeElement.closest('.rb-sync')===null&&!!document.querySelector('.rb-sync-form')),'Esc leaves the field, palette stays'); const q2=await inp.boundingBox(); await D.mouse.click(q2.x+40,q2.y+20,{clickCount:3}); await D.evaluate(c=>document.execCommand('insertText',false,c),code); ok(await inp.inputValue()===code,'select all and paste works'); await D.locator('.rb-sync-form button').click(); await D.waitForTimeout(1200); await D.snap(); ok(!!D.store.rb_sync_code&&await D.t(()=>__t.starTags().includes('q')&&__t.starTags().length>7),'connect through the UI'); await D.screenshot({path:SHOTS+'/on.png'});
 await info(C,SHOTS+'/phone.png',true);
 {await C.t(()=>{['rb_sync_code','rb_sync_meta','rb_sync_state'].forEach(k=>GM_deleteValue(k))}); await C.go(); await info(C,SHOTS+'/phone-off.png',true); const i=C.locator('.rb-sync-form input'); await i.tap(); await C.keyboard.type('https://ps'); ok(await i.inputValue()==='https://ps','phone tap then typing: '+await i.inputValue())}
 const E=await mk('E',{}); await E.t(()=>__t.openPalette()); await E.waitForTimeout(400); const row=async(x)=>{await E.locator('.rb-pal-row',{hasText:x}).first().click();await E.waitForTimeout(300)}; await row('Settings'); await E.locator('.rb-pal-t',{hasText:/^Font$/}).first().click(); await E.waitForTimeout(300); await E.locator('.rb-pal-row',{hasText:/custom|new font|add/i}).first().click(); await E.waitForTimeout(300);
 const fi=E.locator('.rb-cf-form input'); if(await fi.count()){ const q=await fi.nth(1).boundingBox(); await E.mouse.click(q.x+40,q.y+20); await E.keyboard.type('https://f.dev/a.css'); ok(await fi.nth(1).inputValue()==='https://f.dev/a.css'||/f\.dev/.test(await fi.nth(1).inputValue()),'font form URL field takes a click'); } else console.log('no font form',await E.locator('.rb-pal-row').allTextContents());
 // viewer
 await A.go(); await A.locator('.rb-thumb img').nth(1).click({delay:700}); await A.waitForTimeout(1500); await A.screenshot({path:SHOTS+'/v1.png'}); await A.keyboard.press('o'); await A.waitForTimeout(900); await A.screenshot({path:SHOTS+'/v2.png'}); const g=await A.evaluate(()=>{const m=document.querySelector('.rb-expanded,.rb-vp').getBoundingClientRect(),c=document.querySelector('.rb-modal .rb-card').getBoundingClientRect();return [m.left,m.right,c.left]}); ok(g[0]>=0&&g[1]<=g[2],'O panel does not cover media '+g);
 ok(!A.errs.length&&!D.errs.length,'no errors after UI '+(A.errs[0]||D.errs[0]||''));
 console.log(pass,'pass',fail,'fail'); await b.close(); process.exitCode=fail?1:0;
})().catch(e=>{console.error(e);process.exit(1)});
