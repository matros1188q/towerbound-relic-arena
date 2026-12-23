'use strict';
// Local disposable QA hero; no live account or external network. Award via actual engine stage resolver,
// then inspect and tap the ordinary mobile Progress screen. Never inject journal flags or fake receipts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
try{for(const kind of process.env.TB_MASTERY_BROWSER==='chromium'?[chromium]:[chromium,webkit]){
 const browser=await kind.launch({headless:true});try{for(const viewport of [{width:440,height:956},{width:440,height:770}]){
 const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundProgression&&window.TowerboundRework?.getClassMastery);
 await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,E=qa.engine();qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);const c=E.state.characters[0];c.stats.boss_kills=100;c.progress.highestEver=9;c.progress.currentStage=10;c.run.active=true;window.TowerboundReworkUI.showMap();});
 const nav=async tab=>{await page.evaluate(()=>document.querySelector('.tb-lira-pop:not(.is-hidden) .tb-lira-close')?.click());await page.locator('#tbGlobalBottomNav [data-nav-tab="'+tab+'"]').tap({timeout:5000});};
 const panel=page.locator('#tbProgressionOverlay:not([hidden]) [data-class-mastery]');
 const mastery=()=>page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters.find(x=>x.id===E.state.activeCharacterId)||E.state.characters[0];return E.getClassMastery(c.id);});
 await nav('progress');await panel.waitFor();assert.equal((await mastery()).receipts.length,0);assert.match(await panel.innerText(),/Учёт побед с обновления/);assert.equal(await panel.locator('[data-mastery-rank]').innerText(),'Ученик');
 await nav('map');
 await page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0];E.beginStage(c.id,10);E.setExpeditionEncounter(c.id,'boss',true,true);const result=E.finishEnemy(c.id,{targetIndex:0});if(!result.stageComplete)throw Error('real boss gate was not completed');window.TowerboundReworkUI.showMap();window.TowerboundSaveManager.save(E.state);});
 const earned=await mastery();assert.deepEqual(earned.receipts,[{id:'normal:10',mode:'normal',stage:10,branch:'poison'}]);assert.equal(earned.rank,'Посвящённый');
 await nav('progress');await panel.waitFor();assert.equal(await panel.locator('[data-mastery-rank]').innerText(),'Посвящённый');assert.equal(await panel.getByRole('progressbar',{name:'Обычная Башня'}).getAttribute('aria-valuenow'),'1');assert.equal(await panel.getByRole('progressbar',{name:'Героическая Башня'}).getAttribute('aria-valuenow'),'0');
 const details=panel.locator('summary');await details.scrollIntoViewIfNeeded();const box=await details.boundingBox();assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1,'history touch target reachable on phone');await details.tap();assert.equal(await panel.locator('details').getAttribute('open'),'');await panel.getByText('Обычн. · этаж 10').scrollIntoViewIfNeeded();assert.match(await panel.innerText(),/Обычн. · этаж 10/);assert.equal(await panel.locator('button').count(),0,'no claim or hidden economic action');
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundReworkUI&&window.TowerboundProgression&&window.TowerboundRework?.getClassMastery);assert.deepEqual(await mastery(),earned);await page.evaluate(()=>window.TowerboundReworkUI.showMap());await nav('progress');await panel.waitFor();assert.equal(await panel.locator('[data-mastery-rank]').innerText(),'Посвящённый');assert.deepEqual(errors,[]);
 console.log(kind.name(),viewport,'genuine receipt, touch history, reload OK');await page.close();
 }}finally{await browser.close()}
}}finally{server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
