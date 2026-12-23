'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=path.join(__dirname,'..'),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const url='http://127.0.0.1:'+server.address().port,page=await browser.newPage({viewport:{width:440,height:770},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI);
  await page.evaluate(()=>{
   const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');const c=window.TowerboundRework.state.characters[0];c.run.active=true;
   qa.startStage(1);c.hand=[0,1,2].map(n=>({id:'defend',instanceId:'qa-defend-'+n,name:'Защита',type:'defense',cost:1,effects:{block:5}}));c.currentEnergy=3;
  });
  await page.waitForSelector('[data-card-play="0"]');
  await page.evaluate(()=>{document.querySelector('[data-card-play="0"]').click();window.dispatchEvent(new Event('blur'));});
  const snap=()=>page.evaluate(()=>window.TowerboundBalanceQA.snapshot().battle);
  let b=await snap();assert.equal(b.cardsPlayedThisTurn,1);assert.equal(b.paused,true);
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  b=await snap();assert.equal(b.isCardAnimating,false);assert.equal(b.paused,false);
  await page.waitForTimeout(500);assert.equal((await snap()).cardsPlayedThisTurn,1);
  await page.evaluate(()=>{document.querySelector('[data-card-play="0"]').click();window.dispatchEvent(new Event('pagehide'));});
  b=await snap();assert.equal(b.cardsPlayedThisTurn,2);
  const c=await page.evaluate(()=>{const eng=window.TowerboundRework;localStorage.setItem('tb-rpg-v2',JSON.stringify(eng.state));return eng.state.characters[0].run.stage.uiBattleSnapshot.combatState.cardsPlayedThisTurn;});
  assert.equal(c,2);await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundBalanceQA.snapshot().battle?.cardsPlayedThisTurn===2);
  b=await snap();assert.equal(b.isCardAnimating,false);assert.equal(b.actor.type,'player');
  assert.equal(errors.length,0,errors.join('; '));console.log('Mobile browser: backgrounded animation committed once, pagehide and actual reload preserved two cards.');
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
