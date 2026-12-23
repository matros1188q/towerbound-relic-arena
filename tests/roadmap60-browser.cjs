'use strict';
// Local disposable QA hero; no live account or external network. Award via actual engine stage resolver,
// then inspect and tap the ordinary mobile Progress screen. Never inject journal flags or fake receipts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=process.env.TB_ROOT||process.cwd(),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
try{for(const kind of [chromium]){
 const browser=await kind.launch({headless:true});try{for(const viewport of [{width:440,height:956},{width:440,height:770}]){
 const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 // This is a local mastery fixture, not an auth test. WebKit's delayed signed-out
 // callback can otherwise return the deliberately local QA hero to the roster
 // while the first navigation is being tapped. No real account session is used.
 await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundProgression&&window.TowerboundRework?.getBossVictoryArchive&&window.TowerboundRework?.getDiscoveryBook&&window.TowerboundRework?.achievementState&&window.TowerboundProgression?.getTrophyHall);
 await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,E=qa.engine();qa.createCharacter('Артур','assassin');qa.prepareSpecialization('bleed',30);const c=E.state.characters[0];c.stats.boss_kills=100;c.progress.highestEver=79;c.progress.currentStage=80;c.run.active=true;window.TowerboundReworkUI.showMap();});
 const nav=async tab=>{
  // Let mobile viewport, map render and any initial animations settle. Lira
  // is outside this test's scope; close it only if actually visible.
  const close=page.locator('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden) .tb-lira-close');
  if(await close.isVisible())await close.tap({timeout:4000});
  try{
   await page.waitForFunction(tab=>{const b=document.querySelector('#tbGlobalBottomNav [data-nav-tab="'+tab+'"]'),host=document.querySelector('#tbRpg .tb-v2');if(!b||host?.dataset.screen!=="map"||b.disabled)return false;const r=b.getBoundingClientRect(),s=getComputedStyle(b);if(!r.width||!r.height||s.display==="none"||s.visibility==="hidden")return false;return [.5,.6,.7,.78,.88].some(f=>{const x=r.x+r.width/2,y=r.y+r.height*f,hit=document.elementFromPoint(x,y);return !!hit&&b.contains(hit)&&x>=0&&y>=0&&x<innerWidth&&y<innerHeight;});},tab,{timeout:12000});
   const first=await geometry(tab);await page.waitForTimeout(100);const second=await geometry(tab);console.log("DOCK READY",kind.name(),viewport,tab,JSON.stringify(second));
   const point=second.points.find(p=>p.reachable&&first.points.some(q=>q.reachable&&Math.abs(q.x-p.x)<1&&Math.abs(q.y-p.y)<1));assert(point,"dock has no stable reachable touch point");
   await page.touchscreen.tap(point.x,point.y); // real device touch, never JS navigation
  }catch(error){console.error("DOCK FAILED",kind.name(),viewport,tab,JSON.stringify(await geometry(tab)),errors);throw error;}
 };
 const panel=page.locator('#tbProgressionOverlay:not([hidden]) [data-trophy-hall]'),state=()=>page.evaluate(()=>window.TowerboundProgression.getTrophyHall());
 await nav('progress');await panel.waitFor();const before=await state();assert.equal(before.victories,0);assert.equal(before.medals,0);assert.equal(before.achievements.length,0);
 await nav('map');
 await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,E=qa.engine(),c=E.state.characters[0];
  // Legitimate fixture of pre-update owned relics, excluded from confirmed discovery history.
  c.relics=Object.values(E.RELICS_DATABASE).filter(r=>E.relicEligible(r,c)).map(r=>r.id);
  const plan=E.beginStage(c.id,80);let result;for(let i=0;i<plan.mobs.length;i++)result=E.finishEnemy(c.id,{targetIndex:i});
  if(!result.stageComplete||!result.relicEcho)throw Error('Real boss receipt or inert echo absent');E.recycleRelicEcho(c.id,result.relicEcho.id,{confirmed:true});E.claimAchievement(c.id,'achievement_32');E.claimAchievement(c.id,'achievement_01');
  window.TowerboundReworkUI.showMap();window.TowerboundSaveManager.save(E.state);
 });
 const earned=await state();assert.equal(earned.victories,1);assert.equal(earned.medals,1);assert.ok(earned.finds.some(x=>x.kind==='equipment'));assert.deepEqual(earned.achievements.map(x=>x.id),['achievement_32','achievement_01']);assert.ok(earned.finds.every(x=>x.metadata.source!=='restored_owned'));
 await nav('progress');await panel.waitFor();const summary=panel.locator(':scope > summary');await summary.scrollIntoViewIfNeeded();const box=await summary.boundingBox();assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1);await summary.tap();
 assert.equal(await panel.locator('[data-trophy-victories]').innerText(),'1');assert.equal(await panel.locator('[data-trophy-medals]').innerText(),'1');assert.equal(Number(await panel.locator('[data-trophy-find-count]').innerText()),earned.finds.length);
 const shelves=panel.locator('.tbp-trophy-shelf');assert.equal(await shelves.count(),3);
 for(let i=0;i<3;i++){const header=shelves.nth(i).locator(':scope > summary');await header.scrollIntoViewIfNeeded();const b=await header.boundingBox();assert.ok(b&&b.height>=44&&b.x>=0&&b.x+b.width<=viewport.width+1);await header.tap();}
 const boss=panel.locator('[data-trophy-boss="80"]');await boss.scrollIntoViewIfNeeded();assert.match(await boss.innerText(),/Охотник Бездны/);assert.match(await boss.innerText(),/Обычная/);assert.match(await boss.locator('img').getAttribute('src'),/void-hunter-boss/);
 const gear=panel.locator('[data-trophy-find^="equipment:"]').first();await gear.scrollIntoViewIfNeeded();assert.ok(await gear.isVisible());assert.match(await gear.innerText(),/Добыча в Башне/);
 const medal=panel.locator('[data-trophy-achievement="achievement_32"]');await medal.scrollIntoViewIfNeeded();assert.match(await medal.innerText(),/Пепел древности/);assert.match(await medal.innerText(),/Медаль получена/);
 assert.equal(await panel.locator('[data-achievement-claim],[data-buy],[data-reward-claim]').count(),0);
 assert.deepEqual(await state(),earned);await panel.locator('[data-progress-tab="discoveries"]').tap();await page.locator('.tbp-discovery-heading').waitFor();
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundProgression?.getTrophyHall&&window.TowerboundRework?.getBossVictoryArchive);assert.deepEqual(await state(),earned);await page.evaluate(()=>window.TowerboundReworkUI.showMap());await nav('progress');await panel.waitFor();assert.deepEqual(await state(),earned);assert.deepEqual(errors,[]);
 console.log(kind.name(),viewport,'real boss + confirmed gear + claimed medal, phone trophy hall, full-book link and reload OK');await page.close();
 }}finally{await browser.close()}
}}finally{server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
