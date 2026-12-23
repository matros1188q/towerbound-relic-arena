'use strict';const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright'),root=process.env.TB_ROOT||process.cwd(),override=process.env.TB_OVERRIDE||'',mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,name=decodeURIComponent(u==='/'?'/index.html':u),f=path.resolve(root,'.'+name);if(!f.startsWith(root+path.sep))return res.writeHead(403).end();const actual=override&&['/rpg-rework-ui.js','/rpg-rework-v2.js','/configs/balance/achievements.json','/configs/balance/bundle.json'].includes(name)?path.join(override,name):f;fs.readFile(actual,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{})});const url='http://127.0.0.1:'+server.address().port;
for(const height of [956,770]){
 const page=await browser.newPage({viewport:{width:440,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundRework?.achievementState);
 await page.evaluate(()=>{window.TowerboundBalanceQA.createCharacter('Артур','assassin');window.TowerboundReworkUI.showMap()});
 // Levels awarded by the genuine boss resolver can open a delayed legacy polish
 // modal. Dismiss only an actual topmost reachable button; Lira may be underneath.
 const dismissButtons=['.tb-polish-backdrop.tb-levelup-burst .tb-polish-card button','.tb-level-up-modal [data-level-up-continue]','.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden) .tb-lira-close'];
 async function dismiss(){
  let count=0;
  for(let n=0;n<12;n++){
   const hit=await page.evaluate(selectors=>{for(const selector of selectors)for(const button of document.querySelectorAll(selector)){const r=button.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(r.width&&r.height&&button.contains(document.elementFromPoint(x,y)))return{selector,x,y}}return null},dismissButtons);
   if(!hit)return count;
   await page.touchscreen.tap(hit.x,hit.y);
   await page.waitForTimeout(100);
   count++;
  }
  throw Error('Persistent visible level-up/Lira popup');
 }
 async function tap(locator){
  for(let i=0;i<5;i++){
   await dismiss();
   try{await locator.scrollIntoViewIfNeeded();await locator.tap({timeout:3000});return}
   catch(err){if(!(await dismiss()))throw err}
  }
  throw Error('Repeated modal interception');
 }
 const panel=page.locator('.tb-achievements-panel'),row=id=>panel.locator('[data-achievement-id="'+id+'"]'),claim=id=>row(id).locator('[data-achievement-claim]');
 async function expand(){const outer=page.locator('.tb-home-more');await outer.waitFor();if(!await outer.evaluate(e=>e.open))await tap(outer.locator(':scope > summary'));await panel.waitFor();if(!await panel.evaluate(e=>e.open))await tap(panel.locator(':scope > summary'))}
 await expand();for(const id of ['achievement_31','achievement_32','achievement_33']){assert.match(await row(id).innerText(),/В ПРОЦЕССЕ/);assert.equal(await claim(id).count(),0)}
 await page.evaluate(()=>{const E=window.TowerboundBalanceQA.engine(),c=E.state.characters[0];c.run.active=true;c.relics=Object.values(E.RELICS_DATABASE).filter(r=>E.relicEligible(r,c)).map(r=>r.id);for(const floor of [10,20]){c.progress.highestEver=floor-1;c.progress.currentStage=floor;const plan=E.beginStage(c.id,floor);let result;for(let i=0;i<plan.mobs.length;i++)result=E.finishEnemy(c.id,{targetIndex:i});if(!result.relicEcho)throw Error('Missing genuine earned echo');E.recycleRelicEcho(c.id,result.relicEcho.id,{confirmed:true});}
 const view=E.getRelicDustExchangeSnapshot(c.id);E.exchangeRelicDust(c.id,'heal25',view.week,{confirmed:true});E.exchangeRelicDust(c.id,'antidotes',view.week,{confirmed:true});window.TowerboundReworkUI.showMap()});
 const snapshot=()=>page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0];return JSON.parse(JSON.stringify({medals:['achievement_31','achievement_32','achievement_33'].map(id=>E.achievementState(c.id,id)),claimed:c.achievements,economy:{xp:c.xp,silver:c.silver,gear:c.gear,bag:c.bag,relics:c.relics,stats:c.stats,diamonds:E.state.account.diamonds,cosmetics:E.state.account.cosmetics}}))});
 await expand();const prior=await snapshot();assert.equal(prior.medals[0].ready,false);assert.equal(prior.medals[1].ready,true);assert.equal(prior.medals[2].ready,true);assert.match(await row('achievement_33').innerText(),/2\/2/);
 for(const id of ['achievement_32','achievement_33']){await expand();assert.match(await row(id).innerText(),/Медаль · без бонуса к силе/);await tap(claim(id));await expand();assert.match(await row(id).innerText(),/МЕДАЛЬ ПОЛУЧЕНА/);assert.equal(await claim(id).count(),0)}
 const after=await snapshot();assert.deepEqual(after.economy,prior.economy);assert.equal(after.medals[0].claimed,false);assert.ok(after.medals.slice(1).every(m=>m.claimed));
 await page.evaluate(()=>window.TowerboundSaveManager.save(window.TowerboundRework.state));await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA?.inspect()?.character?.classId==='assassin');await page.evaluate(()=>window.TowerboundReworkUI.showMap());await expand();assert.deepEqual(await snapshot(),after);assert.match(await row('achievement_32').innerText(),/МЕДАЛЬ ПОЛУЧЕНА/);assert.match(await row('achievement_33').innerText(),/МЕДАЛЬ ПОЛУЧЕНА/);assert.equal(await claim('achievement_31').count(),0);assert.deepEqual(errors,[]);
 console.log(height,'actual earned recycle/exchange milestones, visible locked blockade, real medal claim, no economic bonus and restored history');await page.close();
 }
}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
