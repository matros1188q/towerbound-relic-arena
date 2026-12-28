'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=process.env.TOWERBOUND_REPO||process.cwd(),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  const kind=process.env.TB_BROWSER||'chromium';browser=await (kind==='webkit'?webkit:chromium).launch({headless:true,...(kind==='webkit'?{}:{args:['--no-sandbox']})});
  const url='http://127.0.0.1:'+server.address().port,page=await browser.newPage({viewport:{width:Number(process.env.TB_NATIVE_WIDTH)||440,height:Number(process.env.TB_NATIVE_HEIGHT)||956},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundCombatDepth);
  await page.evaluate(()=>{
   const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);
   const c=window.TowerboundRework.state.characters[0],engine=qa.engine();
   c.progress.highestEver=16;c.progress.currentStage=17;c.run.active=true;
   engine.beginStage(c.id,17);
   for(const [i,mob] of c.run.stage.mobs.entries()){mob.role='poison';mob.type='normal';mob.mechanic=null;mob.name='Ядовитый страж '+(i+1);}
   qa.startStage(17);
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
  // QA playCard invokes the real resolver directly, without its usual UI save/render.
  // Prove the gameplay state before forcing a render, so a failed application cannot
  // masquerade as a UI timing failure.
  const played=await state(),poisoned=played.battle?.enemies.find(e=>e.index===foe.index);
  assert.equal(played.battle?.cardsPlayedThisTurn,before.battle.cardsPlayedThisTurn+1,'real poison card was consumed');
  assert.ok(poisoned?.alive&&poisoned.hp<foe.hp&&poisoned.poison>=3,'real target must receive damage and poison stacks: '+JSON.stringify(poisoned));
  // Two more actual cards on the same living target, not assigned status fields.
  await page.evaluate(index=>{const qa=TowerboundBalanceQA,c=TowerboundRework.state.characters[0],db=qa.cardDatabase();for(const id of ['assassin_bleed','assassin_shadow']){c.hand=[{...JSON.parse(JSON.stringify(db[id])),instanceId:'multi-'+id}];qa.setTarget(index);qa.playCard(0);}},foe.index);
  const multi=await state(),target=multi.battle.enemies.find(e=>e.index===foe.index);assert.ok(target?.alive&&target.poison>=3&&target.bleed>=2&&target.weak>=2,JSON.stringify(target));assert.equal(multi.battle.cardsPlayedThisTurn,before.battle.cardsPlayedThisTurn+3,'three real played cards');
  await page.evaluate(index=>window.TowerboundBalanceQA.setTarget(index),foe.index);
  const afterRender=await state(),oldSelection=afterRender.battle.targetIndex;
  assert.equal(oldSelection,foe.index,'QA target selection rerenders actual state');
  assert.equal(afterRender.battle.enemies.find(e=>e.index===foe.index).poison,poisoned.poison,'rerender neither invents nor changes the applied poison');
  // The approved compact rear-view arena moved status chips to the selected
  // target's native disclosure; the hidden legacy chip is not a touch target.
  const disclosure=page.locator('.tb-reference-target-detail');
  const summary=disclosure.locator('summary');
  const summaryBox=await summary.boundingBox();assert.ok(summaryBox&&summaryBox.height>=32,'target detail must have a comfortable mobile tap area');
  await summary.tap();
  const evidence=await disclosure.evaluate(el=>{const wrap=el.querySelector('.new-enemy-statuses')||el.querySelector('.tb-reference-status-list'),frame=wrap.getBoundingClientRect();return {frame:frame.toJSON(),style:{overflow:getComputedStyle(wrap).overflow,maxHeight:getComputedStyle(wrap).maxHeight},buttons:[...wrap.querySelectorAll('button[data-combat-status]')].map(b=>({key:b.dataset.combatStatus,box:b.getBoundingClientRect().toJSON(),label:b.getAttribute('aria-label')}))};});
  console.log('MULTI_STATUS_GEOMETRY',JSON.stringify(evidence));
  assert.deepEqual(evidence.buttons.map(b=>b.key).sort(),['bleed','poison','weak']);for(const b of evidence.buttons)assert(b.box.width>=44&&b.box.height>=44&&b.box.top>=evidence.frame.top-1&&b.box.bottom<=evidence.frame.bottom+1&&b.box.left>=evidence.frame.left-1&&b.box.right<=evidence.frame.right+1,'full button must fit detail status group: '+JSON.stringify(evidence));
  const chip=disclosure.locator('[data-combat-status="poison"][data-status-index="'+foe.index+'"]');
  await chip.waitFor({state:'visible',timeout:10000});
  assert.equal(Number(await chip.locator('.tb-combat-status-count').innerText()),poisoned.poison,'visible chip shows real stack count');
  const box=await chip.boundingBox();assert.ok(box&&box.width>=24&&box.height>=22,'status tap target is visible and usable');
  assert.equal(await chip.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),true,'visible target status is hit-testable');
  await chip.tap();
  const modal=page.locator('.tb-status-tooltip-overlay');await modal.waitFor();
  const enemyInfo=await modal.innerText();assert.ok(enemyInfo.includes(sourceCard),enemyInfo);assert.ok(enemyInfo.includes('Стаков: '+poisoned.poison),enemyInfo);assert.match(enemyInfo,/Длительность/i);assert.match(enemyInfo,/Последнее наложение/i);assert.match(enemyInfo,/минуя барьер/);
  assert.equal((await state()).battle.targetIndex,oldSelection,'status tap must not change enemy target');
  await modal.locator('[data-status-tooltip-close]').tap();await modal.waitFor({state:'detached'});
  assert.equal((await state()).battle.targetIndex,oldSelection);
  assert.equal(await chip.evaluate(e=>document.activeElement===e),true,'focus returns to the visible status chip, not the hidden legacy copy');
  await disclosure.locator('summary').tap();
  assert.equal((await state()).battle.targetIndex,oldSelection,'closing target details must not change enemy target');
  const enemyRecord=(await state()).character.stageSnapshot.enemies.find(e=>e.index===foe.index).statusSources.poison;
  assert.ok(enemyRecord.label.includes(sourceCard),'source is persisted for enemy');
  for(const key of ['bleed','weak']){await summary.tap();const group=disclosure.locator('[data-combat-status="'+key+'"]');await group.tap();await modal.waitFor();assert.match(await modal.innerText(),key==='bleed'?/Кровотечение/:/Слабость/);await modal.locator('[data-status-tooltip-close]').tap();await modal.waitFor({state:'detached'});await summary.tap();}
  assert.equal(errors.length,0,errors.join('; '));console.log('MULTI_STATUS_NATIVE_PASS',kind,Number(process.env.TB_NATIVE_WIDTH)||440,Number(process.env.TB_NATIVE_HEIGHT)||956);
 }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
