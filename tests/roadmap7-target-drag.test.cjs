'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const url='http://127.0.0.1:'+server.address().port;
  const page=await browser.newPage({viewport:{width:440,height:956},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundCombatDepth);
  await page.evaluate(()=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('bleed',10);const c=window.TowerboundRework.state.characters[0];c.progress.highestEver=2;c.progress.currentStage=3;c.run.active=true;qa.startStage(3)});
  await page.locator('#cardHand .v2-card').first().waitFor();
  await page.waitForTimeout(500);
  const cdp=await page.context().newCDPSession(page);
  const snapshot=()=>page.evaluate(()=>window.TowerboundBalanceQA.inspect());
  const before=await snapshot();
  const target=before.battle.enemies.find(e=>e.alive&&e.index!==before.battle.targetIndex);
  assert.ok(target,'Fixture needs at least two foes');
  const cardIndex=before.character.hand.findIndex(c=>c.cost<=before.battle.energy&&c.effects.damage>0&&!c.effects.damageAll);
  assert.ok(cardIndex>=0,'Fixture needs playable single-target attack');
  const card=page.locator('[data-card-play="'+cardIndex+'"]');
  const enemy=page.locator('.new-enemy-item[data-target="'+target.index+'"]');
  // Find an actual visible tap point, avoiding overlap from the arena cards.
  const point=await enemy.evaluate(e=>{const r=e.getBoundingClientRect();for(const fy of [.5,.65,.3,.8,.15])for(const fx of [.5,.7,.3]){const x=r.x+r.width*fx,y=r.y+r.height*fy;if(e.contains(document.elementFromPoint(x,y)))return{x,y}}return null});
  assert.ok(point,'Target must have a visible hit region');
  async function start(){const r=await card.boundingBox();const x=r.x+r.width/2,y=r.y+r.height*.30;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-30}]});return{x,y};}
  async function move(p){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[p]});await page.waitForTimeout(100);}
  async function end(type='touchEnd'){await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[]});await page.waitForTimeout(500);}
  await start();await move(point);
  assert.ok(await enemy.locator('.v2-damage-preview').count(),'Hover preview follows physical target');
  assert.equal((await snapshot()).battle.targetIndex,before.battle.targetIndex,'Hover does not change committed selection');
  await end('touchCancel');
  assert.equal((await snapshot()).battle.cardsPlayedThisTurn,before.battle.cardsPlayedThisTurn,'Cancelled gesture spends no card');
  assert.equal(await page.locator('.tb-drag-target').count(),0,'Cancelled gesture removes highlight');
  await start();await move(point);await end();
  const after=await snapshot();
  assert.equal(after.battle.cardsPlayedThisTurn,before.battle.cardsPlayedThisTurn+1);
  assert.equal(after.battle.targetIndex,target.index,'Actual drop target receives action');
  assert.ok(after.battle.enemies.find(e=>e.index===target.index).hp<target.hp,'Dropped-on enemy takes damage');
  assert.equal(after.battle.enemies.find(e=>e.index===before.battle.targetIndex).hp,before.battle.enemies.find(e=>e.index===before.battle.targetIndex).hp,'Previously selected enemy is not hit');
  assert.equal(errors.length,0,errors.join('; '));console.log('Touch drag preview, cancel and specific-target play passed');
 }finally{await browser?.close();server.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
