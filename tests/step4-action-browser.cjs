'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=path.join(__dirname,'..'),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const url='http://127.0.0.1:'+server.address().port,page=await browser.newPage({viewport:{width:440,height:770},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI);
  await page.evaluate(()=>{window.TowerboundBalanceQA.createCharacter('Артур','assassin');const c=window.TowerboundRework.state.characters[0];c.silver=10000;c.bag=c.bag.filter(x=>x.type!=='healing_potion');window.TowerboundReworkUI.showMap();document.querySelector('.tb-lira-pop:not(.is-hidden) .tb-lira-close')?.click();document.querySelector('[data-action="bottom-shop"]').click();});
  await page.waitForSelector('[data-shop-buy="heal_10"]');
  const state=()=>page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return{silver:c.silver,heal10:c.bag.filter(x=>x.type==='healing_potion'&&x.healFraction===.1).reduce((a,x)=>a+x.quantity,0),heal25:c.bag.filter(x=>x.type==='healing_potion'&&x.healFraction===.25).reduce((a,x)=>a+x.quantity,0)};});
  await page.evaluate(()=>{document.querySelector('[data-shop-buy="heal_10"]').click();document.querySelector('[data-shop-buy="heal_10"]').click();document.querySelector('[data-shop-buy="heal_25"]').click()});
  assert.deepEqual(await state(),{silver:9920,heal10:1,heal25:1},'rapid duplicate suppressed and different product allowed');
  await page.waitForTimeout(600);await page.locator('[data-shop-buy="heal_10"]').click();
  assert.deepEqual(await state(),{silver:9900,heal10:2,heal25:1},'deliberate repeat remains available');
  assert.equal(errors.length,0,errors.join('; '));console.log('Real mobile shop: exact debit, double-click guard, different SKU and subsequent purchase passed.');
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
