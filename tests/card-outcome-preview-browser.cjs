'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const url='http://127.0.0.1:'+server.address().port,page=await browser.newPage({viewport:{width:440,height:956},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundCombatDepth);
  await page.evaluate(()=>{
   const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('bleed',10);
   const c=window.TowerboundRework.state.characters[0],engine=qa.engine();
   c.progress.highestEver=2;c.progress.currentStage=3;c.run.active=true;
   engine.beginStage(c.id,3);c.run.stage.mobs[0].tactic='mirror';qa.startStage(3);
   const card=qa.cardDatabase().x_barrage;
   c.hand=[{...JSON.parse(JSON.stringify(card)),instanceId:'x-card-fixture'}];c.currentEnergy=3;qa.setTarget(0);
  });
  const snap=()=>page.evaluate(()=>window.TowerboundBalanceQA.snapshot());
  const before=await snap(),enemy=before.battle.enemies[0],card=page.locator('[data-card-play="0"]');
  assert.equal(enemy.tactic,'mirror');assert.notEqual(enemy.mirrorRound,before.battle.round,'rendering X card must not consume Mirror');
  assert.match(await card.locator('.card-desc').innerText(),/Цена: 3 энергии, X=3/);
  const marker=()=>page.evaluate(()=>window.TowerboundBalanceQA.snapshot().battle.enemies[0].mirrorRound??null);
  for(let i=0;i<5;i++){await card.dispatchEvent('pointerover',{pointerType:'touch'});await card.dispatchEvent('pointerout',{pointerType:'touch'});}
  assert.notEqual(await marker(),before.battle.round,'repeated hover must not consume Mirror');
  await card.tap();
  await page.waitForFunction(n=>window.TowerboundBalanceQA.snapshot().battle?.cardsPlayedThisTurn===n+1,before.battle.cardsPlayedThisTurn||0,{timeout:10000});
  const after=await snap();
  assert.equal(after.character.currentEnergy,0,'X card spends all available energy');
  assert.equal(after.battle.enemies[0].mirrorRound,before.battle.round,'real accepted strike consumes Mirror exactly then');
  assert.ok(after.battle.enemies[0].hp<enemy.hp);
  assert.equal(errors.length,0,errors.join('; '));console.log('Mobile X preview, repeated hover, real energy and Mirror consumption passed');
 }finally{await browser?.close();server.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
