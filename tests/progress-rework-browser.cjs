'use strict';
// Local disposable QA hero; no live account or external network. Award via actual engine stage resolver,
// then inspect and tap the ordinary mobile Progress screen. Never inject journal flags or fake receipts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=process.env.TB_ROOT||process.cwd(),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
try{for(const kind of [chromium]){
 const browser=await kind.launch({headless:true});try{for(const viewport of [{width:440,height:956},{width:440,height:770},{width:375,height:812}]){
 const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 // This is a local mastery fixture, not an auth test. WebKit's delayed signed-out
 // callback can otherwise return the deliberately local QA hero to the roster
 // while the first navigation is being tapped. No real account session is used.
 await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundProgression&&window.TowerboundRework?.getBossVictoryArchive&&window.TowerboundRework?.getDiscoveryBook&&window.TowerboundRework?.achievementState&&window.TowerboundProgression?.getTrophyHall);
 await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,E=qa.engine();qa.createCharacter('Артур','assassin');qa.prepareSpecialization('bleed',30);const c=E.state.characters[0];c.stats.boss_kills=100;c.progress.highestEver=79;c.progress.currentStage=80;c.run.active=true;window.TowerboundReworkUI.showMap();});
 const geometry=tab=>page.evaluate(tab=>{
  const n=document.querySelector('#tbGlobalBottomNav'),b=n?.querySelector('[data-nav-tab="'+tab+'"]'),screen=document.querySelector('#tbRpg .tb-v2');
  const box=el=>{if(!el)return null;const r=el.getBoundingClientRect(),s=getComputedStyle(el);return{x:r.x,y:r.y,w:r.width,h:r.height,display:s.display,visibility:s.visibility,opacity:s.opacity,pointerEvents:s.pointerEvents}};
  const r=b?.getBoundingClientRect(),points=r?[.5,.6,.7,.78,.88].map(f=>{const x=r.x+r.width/2,y=r.y+r.height*f,hit=document.elementFromPoint(x,y);return{x,y,hit:hit?.id||hit?.className?.baseVal||String(hit?.className||hit?.tagName||''),reachable:!!hit&&b.contains(hit)&&x>=0&&y>=0&&x<innerWidth&&y<innerHeight};}):[];
  return {screen:screen?.dataset.screen,inspect:window.TowerboundReworkUI?.inspect?.()?.screen,inner:[innerWidth,innerHeight],visual:visualViewport?{width:visualViewport.width,height:visualViewport.height,scale:visualViewport.scale,offsetTop:visualViewport.offsetTop}:null,nav:box(n),button:box(b),points,body:document.body.className,cloud:{ready:window.TowerboundCloud?.savesReady,signed:window.TowerboundCloud?.signedIn},lira:box(document.querySelector('.tb-lira-pop:not(.is-hidden)')),overlay:box(document.querySelector('#tbProgressionOverlay:not([hidden])'))};
 },tab);
 const hitControl=selector=>page.evaluate(selector=>{
  for(const el of document.querySelectorAll(selector)){const r=el.getBoundingClientRect(),s=getComputedStyle(el);if(el.disabled||!r.width||!r.height||s.display==="none"||s.visibility==="hidden")continue;
   for(const [fx,fy] of [[.5,.5],[.5,.7],[.3,.5],[.7,.5]]){const x=r.x+r.width*fx,y=r.y+r.height*fy,hit=document.elementFromPoint(x,y);if(x>=0&&y>=0&&x<innerWidth&&y<innerHeight&&hit&&el.contains(hit))return{x,y};}}
  return null;
 },selector);
 const touchReachable=async selector=>{
  const first=await hitControl(selector);if(!first)return false;await page.waitForTimeout(100);const second=await hitControl(selector);
  if(!second||Math.abs(second.x-first.x)>1||Math.abs(second.y-first.y)>1)return false;
  await page.touchscreen.tap(second.x,second.y);return true;
 };
 const dismissLira=async()=>{
  // CSS-visible can still mean completely behind the progression overlay.
  // Never wait on/tap an obscured popup outside the feature under test.
  if(await page.locator('#tbProgressionOverlay:not([hidden])').count())return false;
  return touchReachable('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden) .tb-lira-close');
 };
 const nav=async tab=>{
  try{
   if(tab==="map"&&await page.locator('#tbProgressionOverlay:not([hidden])').count()){
    // The real top-level close/back control returns to the underlying map.
    // The dock is also a fallback if the close control is not reachable.
    if(await touchReachable('#tbProgressionOverlay:not([hidden]) button[data-tbp="close"]')){
     await page.locator('#tbProgressionOverlay:not([hidden])').waitFor({state:'hidden',timeout:6000});
     console.log("PROGRESS BACK",kind.name(),viewport,JSON.stringify(await geometry(tab)));
     await dismissLira();return;
    }
   }else await dismissLira();
   await page.waitForFunction(tab=>{const b=document.querySelector('#tbGlobalBottomNav [data-nav-tab="'+tab+'"]'),host=document.querySelector('#tbRpg .tb-v2');if(!b||host?.dataset.screen!=="map"||b.disabled)return false;const r=b.getBoundingClientRect(),s=getComputedStyle(b);if(!r.width||!r.height||s.display==="none"||s.visibility==="hidden")return false;return [.5,.6,.7,.78,.88].some(f=>{const x=r.x+r.width/2,y=r.y+r.height*f,hit=document.elementFromPoint(x,y);return !!hit&&b.contains(hit)&&x>=0&&y>=0&&x<innerWidth&&y<innerHeight;});},tab,{timeout:12000});
   const first=await geometry(tab);await page.waitForTimeout(100);const second=await geometry(tab);console.log("DOCK READY",kind.name(),viewport,tab,JSON.stringify(second));
   const point=second.points.find(p=>p.reachable&&first.points.some(q=>q.reachable&&Math.abs(q.x-p.x)<1&&Math.abs(q.y-p.y)<1));assert(point,"dock has no stable reachable touch point");
   await page.touchscreen.tap(point.x,point.y); // real device touch, never JS navigation
   if(tab==="map"){await page.locator('#tbProgressionOverlay:not([hidden])').waitFor({state:'hidden',timeout:6000});await dismissLira();}
  }catch(error){console.error("DOCK FAILED",kind.name(),viewport,tab,JSON.stringify(await geometry(tab)),errors);throw error;}
 };
 const panel=page.locator('#tbProgressionOverlay:not([hidden]) [data-trophy-hall]'),state=()=>page.evaluate(()=>window.TowerboundProgression.getTrophyHall()),overlay='#tbProgressionOverlay:not([hidden])';
 const tab=async id=>{const sel=overlay+' .tbp-meta>.tbp-tabs [data-progress-tab="'+id+'"]';assert(await touchReachable(sel),'real accessible tab '+id);await page.locator(sel+'[aria-selected="true"]').waitFor();};
 const screenshot=async label=>{if(process.env.TB_PROGRESS_CAPTURE){fs.mkdirSync(process.env.TB_PROGRESS_CAPTURE,{recursive:true});await page.screenshot({path:path.join(process.env.TB_PROGRESS_CAPTURE,viewport.width+'x'+viewport.height+'-'+label+'.png')});}};
 const tabsGeometry=()=>page.evaluate(()=>{const n=document.querySelector('#tbProgressionOverlay:not([hidden]) .tbp-meta>.tbp-tabs'),r=n.getBoundingClientRect();return{width:r.width,children:[...n.querySelectorAll('button')].map(b=>{const x=b.getBoundingClientRect();return {text:b.innerText,x:x.x,y:x.y,w:x.width,h:x.height,bottom:x.bottom}})}});
 const checkTabs=async()=>{const r=await tabsGeometry(),[a,b,c]=r.children;assert.equal(r.children.length,3);assert.ok(Math.abs(a.y-b.y)<1&&Math.abs(a.y-c.y)<1,JSON.stringify(r));assert.ok(Math.abs(a.w-b.w)<1&&Math.abs(a.w-c.w)<1,JSON.stringify(r));for(const q of r.children)assert.ok(q.h>=44&&q.x>=0&&q.x+q.w<=viewport.width+1,JSON.stringify(r));return r};
 const dock=()=>page.evaluate(()=>{const r=document.querySelector('#tbGlobalBottomNav').getBoundingClientRect();return{top:r.top,bottom:r.bottom,width:r.width,height:r.height,buttons:document.querySelectorAll('#tbGlobalBottomNav [data-nav-tab]').length}});
 const dashboard=page.locator(overlay+' [data-progress-dashboard]');const initialDock=await dock();await nav('progress');await dashboard.waitFor();const before=await state();assert.equal(before.victories,0);assert.equal(before.medals,0);await checkTabs();await screenshot('progress');
 await nav('map');
 await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,E=qa.engine(),c=E.state.characters[0];
  c.relics=Object.values(E.RELICS_DATABASE).filter(r=>E.relicEligible(r,c)).map(r=>r.id);
  const plan=E.beginStage(c.id,80);let result;for(let i=0;i<plan.mobs.length;i++)result=E.finishEnemy(c.id,{targetIndex:i});
  if(!result.stageComplete||!result.relicEcho)throw Error('Real boss receipt or inert echo absent');E.recycleRelicEcho(c.id,result.relicEcho.id,{confirmed:true});E.claimAchievement(c.id,'achievement_32');E.claimAchievement(c.id,'achievement_01');
  window.TowerboundReworkUI.showMap();window.TowerboundSaveManager.save(E.state);
 });
 const earned=await state();assert.equal(earned.victories,1);assert.equal(earned.medals,1);assert.ok(earned.finds.some(x=>x.kind==='equipment'));
 await nav('progress');await dashboard.waitFor();await checkTabs();await screenshot('progress-earned');
 await tab('lore');await checkTabs();assert(await touchReachable(overlay+' [data-lore-page="relationships"]'),'real relationship tile');const lore=page.locator(overlay+' [data-lira-relationship-map]');await lore.waitFor({state:'attached'});await screenshot('lore');
 await lore.scrollIntoViewIfNeeded();const loreBox=await lore.boundingBox();assert.ok(loreBox&&loreBox.x>=0&&loreBox.x+loreBox.width<=viewport.width+1);await screenshot('lira-map');
 await tab('discoveries');await checkTabs();const heading=page.locator(overlay+' .tb-discovery-banner');await heading.waitFor();
 const header=await heading.evaluate(h=>{const r=h.getBoundingClientRect(),title=h.querySelector('h3'),t=title.getBoundingClientRect(),c=h.parentElement,buttons=[...c.querySelectorAll('.tb-discovery-categories>button')].map(e=>{const b=e.getBoundingClientRect();return{x:b.x,y:b.y,w:b.width,h:b.height}});return{width:r.width,title:[t.x,t.y,t.width,t.height],buttons,bodyScroll:c.scrollWidth,inner:c.clientWidth,art:getComputedStyle(h).backgroundImage}});
 assert.match(await heading.innerText(),/Книга\s*открытий/);assert.ok(header.title[0]>=0&&header.title[2]>0&&header.title[0]+header.title[2]<=viewport.width+1,JSON.stringify(header));assert.equal(header.buttons.length,3);assert.ok(header.buttons.every(b=>b.w>40&&b.h>=36&&b.x>=0&&b.x+b.w<=viewport.width+1&&Math.abs(b.y-header.buttons[0].y)<1),JSON.stringify(header));assert.ok(header.bodyScroll<=header.inner+1,JSON.stringify(header));assert.match(header.art,/battle-pass-book\.webp/);
 assert.ok(await page.evaluate(async()=>{const img=new Image();img.src='./assets/ui/sections/community/battle-pass-book.webp';await img.decode();return img.naturalWidth})>0);
 await screenshot('discoveries');
 const search=page.locator(overlay+' [data-discovery-search] input');if(!await search.isVisible())assert(await touchReachable(overlay+' [data-discovery-search-toggle]'),'search disclosure reachable');await search.fill('неизвестный_трофей_902');await page.locator(overlay+' [data-discovery-search] button').scrollIntoViewIfNeeded();assert(await touchReachable(overlay+' [data-discovery-search] button'),'search submit accessible');await page.locator(overlay+' .tbp-discovery-empty').waitFor();await screenshot('discoveries-empty');
 assert.deepEqual(await state(),earned);await tab('progress');await dashboard.waitFor();await page.locator(overlay+' [data-progress-view="trophies"]').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));assert(await touchReachable(overlay+' [data-progress-view="trophies"]'),'real trophy tile opens dedicated page');await panel.waitFor();assert.equal(await panel.evaluate(e=>e.open),true,'dedicated trophy page displays hall immediately');
 const rareShelf=panel.locator('.tbp-trophy-shelf').nth(1),link=panel.locator('[data-progress-tab="discoveries"]');assert.equal(await link.isVisible(),false,'closed shelf must have no invisible button box');await rareShelf.locator('summary').scrollIntoViewIfNeeded();assert(await touchReachable(overlay+' [data-trophy-hall]>.tbp-trophy-shelf:nth-of-type(2)>summary'),'rare shelf must be reachable');await link.waitFor();await link.scrollIntoViewIfNeeded();
 const dockNow=await dock(),linkBox=await link.boundingBox();assert.ok(linkBox&&linkBox.y>=0&&linkBox.y+linkBox.height<=dockNow.top+1,JSON.stringify({linkBox,dockNow}));assert.equal(dockNow.height,initialDock.height);assert.equal(dockNow.buttons,initialDock.buttons);await screenshot('trophy-shelf');
 assert(await touchReachable(overlay+' [data-trophy-hall] [data-progress-tab="discoveries"]'),'book link must hit above unchanged dock');await page.locator(overlay+' .tb-discovery-banner').waitFor();
 assert.deepEqual(await state(),earned);assert.deepEqual(errors,[]);console.log(JSON.stringify({viewport,tabs:await tabsGeometry(),header,dock:await dock(),linkBox}));
 console.log(kind.name(),viewport,'3 one-row tabs, readable Discovery header, actual archive background, real Lira/Trophy touch navigation and unchanged dock OK');await page.close();
 }}finally{await browser.close()}
}}finally{server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
