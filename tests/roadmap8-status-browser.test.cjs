'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=process.env.TOWERBOUND_REPO||process.cwd(),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const url='http://127.0.0.1:'+server.address().port,page=await browser.newPage({viewport:{width:440,height:956},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundCombatDepth);
  await page.evaluate(()=>{
   const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);
   const c=window.TowerboundRework.state.characters[0],engine=qa.engine();
   c.progress.highestEver=2;c.progress.currentStage=3;c.run.active=true;
   engine.beginStage(c.id,3);
   for(const [i,mob] of c.run.stage.mobs.entries()){mob.role='poison';mob.type='normal';mob.mechanic=null;mob.name='Ядовитый страж '+(i+1);}
   qa.startStage(3);
  });
  const state=()=>page.evaluate(()=>window.TowerboundBalanceQA.inspect());
  const before=await state();
  const foe=before.battle.enemies.find(e=>e.alive&&e.index!==before.battle.targetIndex);assert.ok(foe);
  // Real status card, real damage, normal QA-only card play entry point.
  const sourceCard=await page.evaluate(index=>{
   const qa=window.TowerboundBalanceQA,c=window.TowerboundRework.state.characters[0],card=qa.cardDatabase().assassin_poison_blade;
   c.hand=[{...JSON.parse(JSON.stringify(card)),instanceId:'status-card-fixture'}];c.currentEnergy=3;
   qa.setTarget(index);qa.playCard(0);
   return card.name;
  },foe.index);
  await page.waitForSelector('.new-enemy-item[data-target="'+foe.index+'"] [data-combat-status="poison"]');
  await page.evaluate(index=>window.TowerboundBalanceQA.setTarget(index),before.battle.targetIndex);
  const oldSelection=(await state()).battle.targetIndex;
  const chip=page.locator('.new-enemy-item[data-target="'+foe.index+'"] [data-combat-status="poison"]');
  const box=await chip.boundingBox();assert.ok(box&&box.width>=24&&box.height>=22,'status tap target is visible and usable');
  await chip.tap();
  const modal=page.locator('.tb-status-tooltip-overlay');await modal.waitFor();
  const enemyInfo=await modal.innerText();assert.ok(enemyInfo.includes(sourceCard),enemyInfo);assert.match(enemyInfo,/Стаков|Длительность|Последнее наложение/);assert.match(enemyInfo,/минуя барьер/);
  assert.equal((await state()).battle.targetIndex,oldSelection,'status tap must not change enemy target');
  await modal.locator('[data-status-tooltip-close]').tap();await modal.waitFor({state:'detached'});
  assert.equal((await state()).battle.targetIndex,oldSelection);
  const enemyRecord=(await state()).character.stageSnapshot.enemies.find(e=>e.index===foe.index).statusSources.poison;
  assert.ok(enemyRecord.label.includes(sourceCard),'source is persisted for enemy');
  // Real enemy queue. Multiple poison attackers ensure a stack remains after the tick.
  await page.evaluate(()=>window.TowerboundBalanceQA.endTurn());
  await page.waitForFunction(()=>{const s=window.TowerboundBalanceQA.inspect();return s.battle?.actorType==='player'&&s.battle.round>1},{},{timeout:20000});
  const heroChip=page.locator('.tb-hero-combat-statuses [data-combat-status="poison"]');
  await heroChip.waitFor();await heroChip.tap();await modal.waitFor();
  const heroInfo=await modal.innerText();assert.match(heroInfo,/1,5%/);assert.match(heroInfo,/7,5%/);assert.match(heroInfo,/Ядовитый страж/);
  assert.match(heroInfo,/После всей очереди врагов/);
  const latest=(await state()).character.stageSnapshot.combatState.statusSources.poisonStacks;
  assert.match(latest.label,/Ядовитый страж/);
  // Pressing Enter on the close button must not trigger the underlying battle shortcut.
  const old=(await state()).battle;await page.keyboard.press('Enter');await modal.waitFor({state:'detached'});
  const newBattle=(await state()).battle;assert.equal(newBattle.round,old.round);assert.equal(newBattle.cardsPlayedThisTurn,old.cardsPlayedThisTurn);
  // Local saved battle round-trip. QA skips auto-saving externally, so persist explicitly in this isolated test browser.
  await page.evaluate(()=>window.TowerboundSaveManager.save(window.TowerboundRework.state));
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA?.inspect()?.character?.stageSnapshot);
  const restored=await state();assert.equal(restored.character.stageSnapshot.combatState.statusSources.poisonStacks.label,latest.label);
  assert.equal(restored.character.stageSnapshot.enemies.find(e=>e.index===foe.index).statusSources.poison.label,enemyRecord.label);
  assert.equal(errors.length,0,errors.join('; '));console.log('Real mobile statuses: enemy + hero tap, no target/turn change, exact mechanics and provenance, saved round-trip passed.');
 }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
