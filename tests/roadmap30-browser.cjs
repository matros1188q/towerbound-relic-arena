'use strict';
// Mock cloud flags, clipboard and private local save in actual mobile-sized browser.
// No physical device, real account, production cloud access or forced reload.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const{chromium}=require('playwright'),root=process.env.TOWERBOUND_REPO||process.cwd(),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{browser=await chromium.launch({headless:true,...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{}),args:['--no-sandbox']});const url='http://127.0.0.1:'+server.address().port;
for(const height of [956,770]){
 const page=await browser.newPage({viewport:{width:440,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;window.clipboardAttempts=[];localStorage.setItem('tb-new-player-guide-v1','1');Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText(v){window.clipboardAttempts.push(v);return Promise.reject(new Error('private@example.com https://bad.test/?token=abc'));}}})});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundErrorJournal&&window.TowerboundReworkUI&&window.TowerboundCloud&&window.TowerboundOnline);
 await page.evaluate(()=>{window.TowerboundBalanceQA.createCharacter('Артур','assassin');window.fixtureCloud={known:true,dirty:false,syncing:false,restoring:false,conflict:false,authBusy:false};window.TowerboundCloud.recoveryStatus=()=>window.fixtureCloud;window.TowerboundOnline.recoveryStatus=()=>({known:true,pending:false});window.TowerboundErrorJournal.record('CLOUD_SAVE_FAILED',{screen:'map',error:{name:'TypeError',message:'private@example.com https://bad.test/?token=abc',stack:'private stack'}});window.TowerboundReworkUI.openProfileTab('account');});
 await page.evaluate(()=>{window.diagCanonicalWrites=0;const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='tb-rpg-v2')window.diagCanonicalWrites++;return set.call(this,k,v);};window.__TB_BALANCE_TEST_MODE=false;});
 const panel=page.locator('.tb-diagnostic-panel');await panel.waitFor();await panel.locator('summary').tap();await panel.locator('[data-diagnostic-action="report"]').tap();
 const report=panel.locator('[data-diagnostic-report]');const value=await report.inputValue();assert.match(value,/CLOUD_SAVE_FAILED/);assert.doesNotMatch(value,/private@example|token=abc|private stack/);assert.deepEqual(await page.evaluate(()=>window.clipboardAttempts),[]);
 await panel.locator('[data-diagnostic-action="copy"]').tap();await page.waitForFunction(()=>document.querySelector('[data-diagnostic-status]')?.textContent.includes('вручную'));
 assert.equal((await page.evaluate(()=>window.clipboardAttempts)).length,1);const before=await page.evaluate(()=>JSON.stringify(window.TowerboundRework.state));
 await page.evaluate(()=>window.fixtureCloud.syncing=true);await panel.locator('[data-diagnostic-action="rerender"]').tap();assert.match(await panel.locator('[data-diagnostic-status]').innerText(),/синхронизации/);
 assert.equal(await page.evaluate(()=>JSON.stringify(window.TowerboundRework.state)),before);
 await page.evaluate(()=>window.fixtureCloud.syncing=false);await panel.locator('[data-diagnostic-action="rerender"]').tap();assert.match(await panel.locator('[data-diagnostic-status]').innerText(),/Интерфейс обновлён/);assert.equal(await page.evaluate(()=>JSON.stringify(window.TowerboundRework.state)),before);assert.equal(await page.evaluate(()=>window.diagCanonicalWrites),0,'diagnostic capture never calls gameplay save');
 // Existing private test storage differs from live state: reload MUST be blocked.
 await page.evaluate(()=>{localStorage.setItem('tb-rpg-v2','{"characters":[]}');window.diagCanonicalWrites=0;});await panel.locator('[data-diagnostic-action="reload"]').tap();assert.match(await panel.locator('[data-diagnostic-status]').innerText(),/Сохранение ещё не подтверждено/);
 assert.equal(await page.evaluate(()=>JSON.stringify(window.TowerboundRework.state)),before);assert.equal(await page.evaluate(()=>localStorage.getItem('tb-rpg-v2')),'{"characters":[]}');assert.equal(await page.evaluate(()=>window.diagCanonicalWrites),0,'blocked reload never forced save');
 assert.deepEqual(errors,[]);await page.screenshot({path:path.join(process.env.TB_SCREENSHOT_DIR||'/tmp','roadmap30-diagnostics-'+height+'.png')});console.log(height,'privacy report, explicit copy fallback, cloud guard, non-mutating render and blocked reload');await page.close();
 }
}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
