'use strict';
// Target the exact 7 scrolling controls found behind the dock in the baseline,
// plus preset form width and all six dock controls. No all-DOM scan/screenshots.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const scope='#tbRpg .tb-v2[data-screen="profile"]';
const hit=el=>{const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,top=document.elementFromPoint(x,y);return {reachable:!!top&&(top===el||el.contains(top)),hit:top?.id||String(top?.className?.baseVal||top?.className||top?.tagName||''),blockedByDock:!!top?.closest('#tbGlobalBottomNav'),verticalHit:[2,r.height/2,Math.max(2,r.height-2)].map(dy=>{const h=document.elementFromPoint(x,r.top+dy);return !!h&&(h===el||el.contains(h));}),rect:[r.left,r.top,r.right,r.bottom],height:r.height,width:r.width,dockTop:document.querySelector('#tbGlobalBottomNav')?.getBoundingClientRect().top,viewport:[innerWidth,innerHeight],disabled:!!el.disabled};};
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(b)});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const engines=process.env.TB_BROWSER==='webkit'?[webkit]:process.env.TB_BROWSER==='chromium'?[chromium]:[chromium,webkit];
 try{for(const kind of engines){
  const browser=await kind.launch({headless:true,...(kind===chromium&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),...(kind===chromium?{args:['--no-sandbox']}:{} )});
  try{for(const viewport of [{width:440,height:956},{width:440,height:770},{width:375,height:812}].filter(v=>!process.env.TB_AUDIT_VIEWPORT||process.env.TB_AUDIT_VIEWPORT===v.width+'x'+v.height)){
   console.log(kind.name(),viewport,'START');
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.setDefaultTimeout(8000);
   try{
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
    await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
    await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:20000});
    await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI);
    await page.evaluate(()=>{const q=window.TowerboundBalanceQA;q.createCharacter('Артур','assassin');q.prepareSpecialization('poison',10);const e=q.engine(),c=e.state.characters[0],cards=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')];c.cardDecks={active:'audit-starter',equipped:'',list:[{id:'audit-starter',name:'Проверочная колода',icon:0,cards}]};e.selectSavedDeck(c.id,'audit-starter');window.TowerboundSaveManager.save(e.state);window.TowerboundReworkUI.showMap()});
    const closeLira=async()=>{const close=page.locator('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden) .tb-lira-close');for(const b of await close.all())if(await b.isVisible()&&(await b.evaluate(hit)).reachable){await b.tap();break;}};
    const tap=async sel=>{await closeLira();const loc=page.locator(sel).filter({visible:true}).first();await loc.waitFor();await loc.scrollIntoViewIfNeeded();try{await loc.tap()}catch(err){console.error('TAP',sel,await loc.evaluate(hit).catch(()=>null));throw err;}};
    // Actual six-button dock stays exactly in place; only reachably hit-tested points count.
    await closeLira();
    const nav=page.locator('#tbGlobalBottomNav [data-nav-tab="profile"]');
    await nav.waitFor();
    const point=await nav.evaluate(b=>{const r=b.getBoundingClientRect();for(const f of [.6,.7,.78,.88,.5]){const x=r.x+r.width/2,y=r.y+r.height*f;if(b.contains(document.elementFromPoint(x,y)))return{x,y}}return null});
    assert.ok(point,'profile dock hit');await page.touchscreen.tap(point.x,point.y);
    await page.locator(scope+' .tb-hero-sheet').waitFor();
    // Verify actual scrollport edge and each dock tap point, not just CSS declarations.
    const dock=async label=>{const d=await page.evaluate(s=>{const n=document.querySelector('#tbGlobalBottomNav'),r=n.getBoundingClientRect(),sr=document.querySelector(s).getBoundingClientRect();return {top:r.top,height:r.height,screenBottom:sr.bottom,buttons:[...n.querySelectorAll('button[data-nav-tab]')].map(b=>{const q=b.getBoundingClientRect();return {tab:b.dataset.navTab,reachable:[.60,.78,.88].some(f=>b.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height*f)))}})}},scope);
     assert.equal(d.buttons.length,6,label+' six nav buttons');assert.ok(Math.abs(d.height-Math.max(110,Math.min(viewport.width/3,253)))<=1,label+' dock height');const overlap=Math.max(12,Math.min(viewport.width*.0455,20));assert.ok(Math.abs((d.screenBottom-d.top)-overlap)<=1,label+' visual overlap mismatch '+JSON.stringify(d));assert.ok(d.buttons.every(b=>b.reachable),label+' dock click '+JSON.stringify(d));};
    const probes=async(label,selector,indexes=[0])=>{const l=page.locator(scope+' '+selector);const count=await l.count();assert.ok(count,label+' missing '+selector);for(const index of [...new Set(indexes.map(i=>i<0?count+i:i))]){assert.ok(index>=0&&index<count,label+' probe index '+index);const el=l.nth(index);await el.waitFor();await el.evaluate(b=>b.scrollIntoView({block:'end',inline:'nearest',behavior:'instant'}));const r=await el.evaluate(hit);console.log('PROBE',kind.name(),viewport,label,JSON.stringify(r));assert.equal(r.disabled,false,label+' disabled probe');assert.ok(r.reachable&&!r.blockedByDock&&r.verticalHit.every(Boolean),label+' not hit-test reachable across full height '+JSON.stringify(r));assert.ok(r.rect[0]>=-1&&r.rect[2]<=viewport.width+1&&r.rect[1]>=-1&&r.rect[3]<=r.dockTop+1,label+' not fully in scrollport '+JSON.stringify(r));}};
    const gearSub=async tab=>{await tap(scope+' .tb-sheet-tabs button[data-tab="gear"]');await tap(scope+' .tb-sheet-subnav [data-tab="'+tab+'"]');};
    await dock('stats');
    await gearSub('bag');await page.locator(scope+' .tb-inventory').waitFor();await dock('bag');
    await probes('bag workshop','.tb-inventory [data-action="open-workshop"]');await probes('bag set','.tb-inv-set>summary');await probes('bag history','[data-refinement-history="global"]>summary');
    await gearSub('presets');await page.locator(scope+' .tb-equip-presets-create').waitFor();await dock('presets');
    await probes('presets select','#tbPresetDeck');
    // Input/save must fit the actual outer form, not merely the document viewport.
    const form=await page.locator(scope+' .tb-equip-presets-create').evaluate(el=>{const r=el.getBoundingClientRect();return {width:r.width,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,controls:[...el.querySelectorAll('input,button,select')].map(b=>{const q=b.getBoundingClientRect();return{left:q.left,right:q.right,height:q.height,contained:q.left>=r.left-1&&q.right<=r.right+1}})}});
    assert.ok(form.scrollWidth<=form.clientWidth+1&&form.controls.length===3&&form.controls.every(b=>b.contained&&b.height>=43.5),'preset overflow/min-height '+JSON.stringify(form));
    await gearSub('merchant');await page.locator(scope+' .tb-card-merchant-rebuild').waitFor();await dock('merchant');
    const buys=page.locator(scope+' [data-card-purchase]:not(:disabled)');assert.ok(await buys.count()>=3,'expected multiple eligible, genuine purchases');
    await probes('merchant purchases','[data-card-purchase]:not(:disabled)',[-3,-2,-1]);
    // No purchases, claims, or writes performed by probes.
    assert.deepEqual(errors,[]);console.log(kind.name(),viewport,'PASS actual 7 controls + dock/form geometry');
   }finally{await page.close();}
  }}finally{await browser.close();}
 }}finally{server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
