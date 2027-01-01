'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process');
const {chromium}=require('playwright');
const root=path.resolve(process.env.TB_ROOT||path.join(__dirname,'..'));
const out=path.resolve(process.env.TB_HOME_SCREENSHOTS||path.join(root,'artifacts/polish50-home'));
const base='c331c9a1ce93bf90fa7b623937a1caf8499394ce';
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.woff2':'font/woff2'};
const stub='window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-home-qa"}},queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const initialItems=[[0,0,24,65],[1,1,50,80],[25,0,50,65]];
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b)});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});
 try {
  async function setup(name,width,height,lang='ru',baseline=false){
   const page=await browser.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<600,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:stub}));
   if(baseline) for(const [file,kind] of [['hearth.js','application/javascript'],['hearth-ux-polish.css','text/css']]){
    const body=cp.execFileSync('git',['show',base+':'+file],{cwd:root,encoding:'utf8'});
    await page.route('**/'+file+'*',r=>r.fulfill({contentType:kind,body}));
   }
   await page.addInitScript(lang=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1',lang)},lang);
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TBHearth);
   await page.evaluate(items=>{const qa=window.TowerboundBalanceQA,E=qa.engine();qa.createCharacter('QA Hero','bishop');const c=E.state.characters[0];c.progress.highestEver=0;E.state.account.refugeDecor1=[100,140];E.state.account.hearth1={rank:1,items,residents:[{id:c.id,room:0,task:-1}]};window.TowerboundReworkUI.openProfileTab('account-refuge');},initialItems);
   const house=page.locator('tb-hearth');await house.waitFor();const btn=k=>house.locator('[data-house="'+k+'"]');
   await btn('Мебель').click();await page.waitForTimeout(500);
   const shot=async label=>{await page.waitForTimeout(200);await page.screenshot({path:path.join(out,name+'-'+label+'.jpg'),type:'jpeg',quality:90});};
   const snapshot=()=>page.evaluate(()=>{const s=window.TowerboundBalanceQA.engine().state,m=window.TBHearth.model(s);return JSON.parse(JSON.stringify({items:m.items,rank:m.rank,score:m.score,owned:s.account.refugeDecor1,home:s.account.hearth1}));});
   return {page,house,btn,shot,snapshot,errors};
  }
  async function geometry(p){
   const g=await p.page.evaluate(()=>{const e=document.querySelector('tb-hearth .hh-editor-primary'),r=e.getBoundingClientRect(),dock=document.querySelector('#tbGlobalBottomNav');const visible=x=>x.width>0&&x.height>0;const top=dock?Math.min(innerHeight,...[dock,...dock.children].map(c=>c.getBoundingClientRect()).filter(visible).map(r=>r.top)):innerHeight;const stage=document.querySelector('tb-hearth .hh-stage').getBoundingClientRect(),head=document.querySelector('#tbRpg .tb-home-topbar.tb-ch-topbar'),h=head?.getBoundingClientRect(),header=h&&visible(h)&&h.bottom>0&&h.top<innerHeight?Math.max(0,h.bottom):0;return {primary:[r.top,r.bottom],dock:top,stage:[stage.top,stage.bottom],header,scrollWidth:document.documentElement.scrollWidth,width:innerWidth};});
   assert(g.primary[0]>=0&&g.primary[1]<=g.dock+1,'primary visible above dock '+JSON.stringify(g));assert(g.stage[0]>=g.header-1&&g.stage[1]<=g.primary[0]+1,'entire zoom-0 room between effective header and primary '+JSON.stringify(g));assert(g.scrollWidth<=g.width+1,'no page overflow '+JSON.stringify(g));console.log('geometry',g);
  }
  if(process.env.TB_HOME_BASELINE==='1'){
   const p=await setup('375-ru-before',375,812,'ru',true);await p.shot('catalog');await p.btn('a2').click();await p.shot('placement');await p.page.close();
  }
  const p=await setup('375-ru-after',375,812),{house,btn,snapshot,shot,page}=p,before=await snapshot();
  assert.deepEqual(before.items,initialItems);
  assert.equal(await house.locator('.hh-editor-actions').count(),0);
  assert.equal(await house.locator('.hh-editor-house-tools').getAttribute('open'),null);
  assert.match(await house.locator('.hh-catalog-head').innerText(),/8/);
  assert.equal(await house.locator('.hh-editor-grid [data-hh-status=available]').count(),5);
  assert.equal(await house.locator('.hh-editor-grid [data-hh-status=room]').count(),2);
  assert.equal(await house.locator('.hh-editor-grid [data-hh-status=elsewhere]').count(),1);
  assert.equal(await btn('a25').isEnabled(),true);
  async function checkCatalogueGeometry(page){const catalogueGeometry=await page.evaluate(()=>{const stage=document.querySelector('tb-hearth .hh-stage').getBoundingClientRect(),tile=document.querySelector('tb-hearth .hh-editor-tile').getBoundingClientRect(),d=document.querySelector('#tbGlobalBottomNav');const visible=x=>x.width>0&&x.height>0;const top=d?Math.min(innerHeight,...[d,...d.children].map(c=>c.getBoundingClientRect()).filter(visible).map(r=>r.top)):innerHeight;const h=document.querySelector('#tbRpg .tb-home-topbar.tb-ch-topbar')?.getBoundingClientRect(),header=h&&visible(h)&&h.bottom>0&&h.top<innerHeight?Math.max(0,h.bottom):0;const tabs=document.querySelector('tb-hearth .hh-editor-tabs').getBoundingClientRect(),category=document.querySelector('tb-hearth .hh-editor-category').getBoundingClientRect();return {stage:[stage.top,stage.bottom],tile:[tile.top,tile.bottom],tabs:[tabs.top,tabs.bottom],category:[category.top,category.bottom],header,dock:top};});
  assert(catalogueGeometry.stage[0]>=catalogueGeometry.header-1&&catalogueGeometry.stage[1]<=catalogueGeometry.dock,'zoom-0 room visible in catalogue '+JSON.stringify(catalogueGeometry));assert(Math.min(catalogueGeometry.dock,catalogueGeometry.tile[1])-Math.max(catalogueGeometry.header,catalogueGeometry.tile[0])>=44,'first owned furniture tile accessible above dock '+JSON.stringify(catalogueGeometry));assert(catalogueGeometry.tabs[0]>=catalogueGeometry.header-1&&catalogueGeometry.tabs[1]<=catalogueGeometry.dock&&catalogueGeometry.category[0]>=catalogueGeometry.header-1&&catalogueGeometry.category[1]<=catalogueGeometry.dock,'availability and collection controls accessible '+JSON.stringify(catalogueGeometry));console.log('catalogue geometry',catalogueGeometry);}
  await checkCatalogueGeometry(page);
  const navBreak=await house.locator('.hh-editor-nav button').evaluateAll(nodes=>nodes.map(el=>{const style=getComputedStyle(el);return {name:el.textContent.trim(),wrap:style.whiteSpace,contentWidth:el.scrollWidth,boxWidth:el.clientWidth}}));assert(navBreak.every(a=>a.wrap==='nowrap'&&a.contentWidth<=a.boxWidth+1),'single-line nav labels '+JSON.stringify(navBreak));
  await shot('catalog');
  await btn('furn-room').click();assert.equal(await house.locator('.hh-editor-tile').count(),2);
  await btn('furn-locked').click();assert.equal(await house.locator('.hh-editor-tile').count(),152);assert.equal(await btn('a5').isDisabled(),true);
  await house.locator('[data-hh-category]').selectOption('6');assert.equal(await house.locator('.hh-editor-tile').count(),20);
  assert.equal(await btn('a120').isEnabled(),true);await btn('a120').click();assert.equal(await house.locator('.hh-editor-recipe').count(),1);await btn('cancelRecipe').click();assert.deepEqual(await snapshot(),before);
  await house.locator('[data-hh-category]').selectOption('-1');await btn('furn-available').click();
  await btn('a2').click();assert.equal(await house.locator('.hh-editor-primary [data-house=place]').count(),1);assert.equal(await btn('place').isEnabled(),true);assert.equal(await house.locator('.hh-editor-catalog').count(),0);assert.equal(await house.locator('.hh-editor-actions').getAttribute('open'),null);assert.deepEqual(await snapshot(),before);await geometry(p);await shot('placement');
  await btn('cancelPlace').click();assert.deepEqual(await snapshot(),before);
  await btn('a2').click();await btn('place').click();const placed=await snapshot();assert.equal(placed.items.length,before.items.length+1);assert.equal(placed.items.filter(a=>a[0]===2).length,1);assert.deepEqual(placed.owned,before.owned);assert(placed.score>before.score);await btn('undo').click();const undone=await snapshot();assert.deepEqual(undone.items,before.items);assert.equal(undone.rank,before.rank);assert.equal(undone.score,before.score);
  await btn('a0').click();assert.equal(await btn('doneEdit').isVisible(),true);await btn('doneEdit').click();assert.deepEqual(await snapshot(),undone);
  await btn('a0').click();await house.locator('.hh-editor-actions>summary').click();await btn('flip').click();assert.equal(await btn('place').isEnabled(),true);assert.deepEqual(await snapshot(),undone);await btn('cancelPlace').click();assert.deepEqual(await snapshot(),undone);
  await btn('a0').click();await house.locator('.hh-editor-actions>summary').click();await btn('nudge-right').click();assert.equal(await btn('place').isEnabled(),true);await btn('place').click();assert.equal((await snapshot()).items.find(a=>a[0]===0)[2],26);
  await btn('undo').click();assert.deepEqual((await snapshot()).items,before.items);
  const object=btn('i0');await object.scrollIntoViewIfNeeded();const box=await object.boundingBox();assert(box&&box.width>0&&box.height>0);
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+12,box.y+box.height/2+15,{steps:5});await page.mouse.up();
  assert.equal(await house.locator('.hh-stage .hh-draft').count(),1);assert.deepEqual((await snapshot()).items,before.items);await geometry(p);await shot('drag');await btn('cancelPlace').click();assert.deepEqual((await snapshot()).items,before.items);
  await btn('a0').click();await house.locator('.hh-editor-actions>summary').click();await btn('remove').click();assert.deepEqual((await snapshot()).items,before.items);await btn('cancelRemove').click();assert.deepEqual((await snapshot()).items,before.items);await btn('remove').click();await btn('confirmRemove').click();assert.equal((await snapshot()).items.some(a=>a[0]===0),false);await btn('undo').click();assert.deepEqual((await snapshot()).items,before.items);
  assert.deepEqual(p.errors,[]);await page.close();
  for(const [name,w,h,lang] of [['440-en-after',440,956,'en'],['1440-en-after',1440,900,'en']]){
   const q=await setup(name,w,h,lang);assert.equal(await q.house.locator('.hh-editor-tile').count(),8);if(w<600)await checkCatalogueGeometry(q.page);await q.shot('catalog');await q.btn('a2').click();assert.equal(await q.btn('place').isEnabled(),true);await geometry(q);await q.shot('placement');const state=await q.snapshot();assert.deepEqual(state.items,before.items);assert.deepEqual(state.owned,before.owned);assert.equal(state.score,before.score);assert.equal(state.rank,before.rank);await q.btn('cancelPlace').click();assert.deepEqual(q.errors,[]);await q.page.close();
  }
  console.log('PASS native furniture owned/room/locked, protected draft, craft cancel, flip, nudge, remove confirmation, undo and mobile/desktop geometry; all requests local synthetic');
 } finally {await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
