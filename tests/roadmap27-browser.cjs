'use strict';
// Mock hardware API in isolated browsers; asserts requests, NOT physical vibration.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const{chromium}=require('playwright'),root=process.env.TOWERBOUND_REPO||process.cwd(),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{browser=await chromium.launch({headless:true,...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{}),args:['--no-sandbox']});const url='http://127.0.0.1:'+server.address().port;
for(const [support,height] of [[false,956],[true,770]]){
 const page=await browser.newPage({viewport:{width:440,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await page.addInitScript(supported=>{window.__TB_BALANCE_TEST_MODE=true;window.hapticRequests=[];Object.defineProperty(navigator,'vibrate',{configurable:true,value:supported?(p=>{window.hapticRequests.push(p);return true;}):undefined});localStorage.setItem('tb-new-player-guide-v1','1')},support);
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundHaptics);
 await page.evaluate(()=>{window.TowerboundBalanceQA.createCharacter('Артур','assassin');window.TowerboundReworkUI.openProfileTab('account');});
 const toggle=page.locator('[data-setting="haptics_enabled"]');await toggle.waitFor();assert.equal(await toggle.isChecked(),false);assert.equal(await toggle.isEnabled(),support);
 if(!support){assert.match(await toggle.locator('xpath=..').innerText(),/Не поддерживается этим браузером/);}
 else{await toggle.tap();assert.equal(await page.evaluate(()=>window.TowerboundRework.state.account.settings.haptics_enabled),true);assert.deepEqual(await page.evaluate(()=>window.hapticRequests),[],'settings toggle is silent in QA');
  // Invoke actual accepted input after private QA bootstrap; capture only the browser API.
  await page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters[0];c.run.active=true;c.run.mapEvents[1]=null;e.saveSettings({sound_enabled:false,volume_master:0});window.TowerboundBalanceQA.startStage(1);window.__TB_BALANCE_TEST_MODE=false;});
  const card=page.locator('#cardHand [data-card-play]:not(:disabled)').first();await card.waitFor();await card.tap();
  await page.waitForFunction(()=>window.hapticRequests.some(p=>Array.isArray(p)&&p[0]===12));
  assert.equal((await page.evaluate(()=>window.hapticRequests.filter(p=>Array.isArray(p)&&p[0]===12))).length,1,'one accepted card pulse even muted');
 }
 assert.deepEqual(errors,[]);console.log({support,height},'capability UI + opt-in/accepted action (mock hardware)');await page.close();
 }
}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
