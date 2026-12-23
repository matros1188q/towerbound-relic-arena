'use strict';const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright'),root=process.env.TB_ROOT||process.cwd(),override=process.env.TB_OVERRIDE||'',mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,name=decodeURIComponent(u==='/'?'/index.html':u),f=path.resolve(root,'.'+name);if(!f.startsWith(root+path.sep))return res.writeHead(403).end();const actual=override&&['/rpg-rework-ui.js','/rpg-rework-v2.js','/styles.css'].includes(name)?path.join(override,name):f;fs.readFile(actual,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{})});const url='http://127.0.0.1:'+server.address().port;
for(const height of [956,770]){
 const page=await browser.newPage({viewport:{width:440,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundRework?.getArtisanContracts);
 await page.evaluate(()=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('bleed',25);const E=qa.engine(),c=E.state.characters[0];c.run.active=true;c.progress.highestEver=9;c.progress.currentStage=10;const plan=E.beginStage(c.id,10);for(let n=0;n<plan.mobs.length;n++)E.finishEnemy(c.id,{targetIndex:n});c.bag.push({id:'qa-extra-cores',type:'craft_material',quantity:10});c.run.pendingRelicChoices=null;window.TowerboundReworkUI.openProfileTab('craft');});
 async function dismiss(){const a=page.locator('.tb-lira-pop:not([aria-hidden="true"])');if(await a.isVisible()){await a.locator('.tb-lira-close').tap();await a.waitFor({state:'detached',timeout:5000})}}
 async function tap(locator){for(let i=0;i<4;i++){await dismiss();try{await locator.scrollIntoViewIfNeeded();await locator.tap({timeout:5000});return}catch(err){if(!(await page.locator('.tb-lira-pop:not([aria-hidden="true"])').isVisible()))throw err}}throw Error('Persistent Lira popup');}
 const state=()=>page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0];return JSON.parse(JSON.stringify({view:E.getArtisanContracts(c.id),economy:{bag:c.bag,gear:c.gear,deck:c.deck,xp:c.xp,silver:c.silver,stats:c.stats,diamonds:E.state.account.diamonds,progress:c.progress}}))});
 const craft=page.locator('[data-craft-stone="assassin.bleed.weapon"]').first();await craft.waitFor();
 for(let n=1;n<=3;n++){await tap(craft);await page.waitForFunction(n=>window.TowerboundRework.getArtisanContracts(window.TowerboundRework.state.characters[0].id).contracts.find(x=>x.id==='craft').progress===n,n);}
 await page.evaluate(()=>window.TowerboundReworkUI.showMap());
 const openWeekly=async()=>{const more=page.locator('.tb-home-more'),weekly=page.locator('.tb-weekly-panel');await more.waitFor();if(!await more.evaluate(e=>e.open))await tap(more.locator('summary').first());await weekly.waitFor();if(!await weekly.evaluate(e=>e.open))await tap(weekly.locator('summary').first());};
 await openWeekly();const rows=page.locator('[data-artisan-contract]');assert.equal(await rows.count(),2);const before=await state();
 assert.equal(before.view.contracts.find(x=>x.id==='craft').progress,3);assert.equal(before.view.contracts.find(x=>x.id==='gather').progress,50);
 for(const id of ['craft','gather']){
  const row=page.locator('[data-artisan-contract="'+id+'"]'),button=row.locator('[data-artisan-claim="'+id+'"]');
  assert.ok(await button.isVisible());assert.match(await row.innerText(),/Печать/);await tap(button);await page.waitForFunction(id=>window.TowerboundRework.getArtisanContracts(window.TowerboundRework.state.characters[0].id).contracts.find(x=>x.id===id).claimed,id);
  await openWeekly();assert.match(await row.innerText(),/ПЕЧАТЬ ПОЛУЧЕНА/);assert.equal(await button.count(),0);assert.deepEqual((await state()).economy,before.economy);
 }
 const journal=page.locator('[data-artisan-journal]');await journal.waitFor();await tap(journal.locator('summary'));assert.match(await journal.innerText(),/Печать ремесленника/);assert.match(await journal.innerText(),/Печать добытчика/);
 const after=await state();assert.equal(after.view.seals.length,2);
 await page.evaluate(()=>window.TowerboundSaveManager.save(window.TowerboundRework.state));await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA?.inspect()?.character?.classId==='assassin');await page.evaluate(()=>window.TowerboundReworkUI.showMap());await openWeekly();assert.deepEqual(await state(),after);assert.equal(await page.locator('[data-artisan-claim]').count(),0);

 assert.deepEqual(errors,[]);console.log(height,'actual boss grant + 3 real craft taps, two cosmetic claims, mobile journal and persisted once-only limits');await page.close();
 }
}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
