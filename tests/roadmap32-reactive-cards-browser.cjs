'use strict';
// Future CI fixture: no user saves, no external traffic, normal persisted battle only.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const root=process.env.TB_TEST_ROOT||path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 try{
  for(const kind of process.env.TB_CHOICE_BROWSER==='chromium'?[chromium]:[chromium,webkit]){
   const browser=await kind.launch({headless:true});try{
    for(const viewport of [{width:440,height:956},{width:440,height:770}]){
     const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
     page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
     // Test-only bridge to render the restored arena without live cloud auth; actual player clicks and input handlers below.
     await page.route('**/rpg-rework-ui.js*',r=>{const code=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),marker='\n boot();\n';assert.equal(code.split(marker).length,2);return r.fulfill({contentType:'application/javascript',body:code.replace(marker,'\n window.__choiceTest={resume:()=>{screen="battle";render();},raw:()=>({hero:live(),battle}),plan:()=>{planEnemyIntents();render();},persist:()=>{save();window.TowerboundSaveManager.save(engine.state);}};\n boot();\n')});});
     await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
     await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.__choiceTest&&window.TowerboundRework);
     await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,E=qa.engine();qa.createCharacter('Тест','assassin');qa.prepareSpecialization('poison',10);const c=E.state.characters[0];c.progress.highestEver=2;c.progress.currentStage=3;c.run.active=true;E.beginStage(c.id,3);qa.startStage(3);
      c.hand=[{...structuredClone(qa.cardDatabase().poison_x_weaken),instanceId:'reaction-fixture-a'},{...structuredClone(qa.cardDatabase().poison_x_weaken),instanceId:'reaction-fixture-b'}];c.currentEnergy=3;
      const b=window.__choiceTest.raw().battle,template=b.enemies[0];b.enemies=[{...template,id:'qa-healer',name:'Целитель',index:0,type:'normal',role:'healer',tactic:null,alive:true,hp:10000,maxHp:10000,turnsTaken:1,provoked:false,stunned:false,poison:0,bleed:0,shield:0,weak:0,intent:null},{...template,id:'qa-ally',name:'Союзник',index:1,type:'normal',role:'normal',tactic:null,alive:true,hp:4000,maxHp:10000,turnsTaken:0,provoked:false,stunned:false,poison:0,bleed:0,shield:0,weak:0,intent:null}];
      b.targetIndex=0;b.enemy=b.enemies[0];b.count=2;b.specializationResonance=0;c.run.stage.mobs=b.enemies.map(x=>({index:x.index,type:x.type,role:x.role}));c.run.stage.count=2;c.run.stage.targetIndex=0;window.__choiceTest.plan();
     });
     const state=()=>page.evaluate(()=>{const {hero,battle}=window.__choiceTest.raw();return{energy:hero.currentEnergy,hp:hero.run.playerHp,hand:hero.hand.map(x=>[x.id,x.instanceId]),discard:hero.discard.map(x=>x.instanceId),enemy: battle.enemies.map(x=>[x.index,x.hp,!!x.stunned,x.intent?.type,x.turnsTaken]),played:battle.cardsPlayedThisTurn||0,round:battle.round,target:battle.targetIndex,actor:battle.actor?.type,pending:battle.pendingCardChoice||null,snapshot:hero.run.stage.uiBattleSnapshot?.combatState?.pendingCardChoice||null}});
     const card=page.locator('[data-card-play="0"]'),modal=page.locator('#tbCardChoice'),mode=modal.locator('[data-card-choice="interrupt"]'),cancel=modal.locator('[data-card-choice-cancel]');
     const base=await state();assert.equal(base.enemy[0][3],'heal');
     await card.tap();await modal.waitFor({state:'visible',timeout:1500});
     const open=await state();assert.equal(open.energy,base.energy);assert.deepEqual(open.hand,base.hand);assert.deepEqual(open.enemy,base.enemy);assert.equal(open.played,base.played);assert.equal(open.actor,'player');assert(open.pending?.token);assert.ok(open.pending.interruptFingerprint);assert.match(await mode.innerText(),/Прервать.*Лечение/s);assert.match(await mode.innerText(),/оглушение на 1 действие/i);assert.deepEqual(open.pending,open.snapshot,'pending is persisted as an explicit battle snapshot');
     const box=await modal.boundingBox(),alt=await mode.boundingBox(),close=await cancel.boundingBox();for(const b of [box,alt,close])assert(b&&b.y>=0&&b.y+b.height<=viewport.height+1,'modal fits phone');
     // End-turn/key command and repeated taps must not advance enemy queue or consume the card.
     await modal.evaluate(el=>{el.setAttribute('tabindex','-1');el.focus();});await page.keyboard.press('Enter');await page.keyboard.press('2');await page.waitForTimeout(300);
     const blocked=await state();assert.equal(blocked.played,base.played);assert.equal(blocked.actor,'player');assert.equal(blocked.energy,base.energy);assert.deepEqual(blocked.enemy,base.enemy);
     await cancel.tap();await modal.waitFor({state:'detached'});
     const canceled=await state();assert.equal(canceled.pending,null);assert.equal(canceled.snapshot,null);assert.equal(canceled.energy,base.energy);assert.deepEqual(canceled.hand,base.hand);assert.deepEqual(canceled.enemy,base.enemy);
     await card.tap();await modal.waitFor({state:'visible'});const reopened=await state();assert.notEqual(reopened.pending.token,open.pending.token,'stale UI token cannot be reused');
     await page.evaluate(()=>window.__choiceTest.persist());await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__choiceTest?.raw()?.battle);await page.evaluate(()=>window.__choiceTest.resume());await modal.waitFor({state:'visible'});
     const restored=await state();assert.deepEqual(restored.pending,reopened.pending);assert.equal(restored.energy,base.energy);assert.deepEqual(restored.hand,base.hand);
     await mode.evaluate(el=>{el.click();el.click();});await page.waitForFunction(n=>window.__choiceTest.raw().battle.cardsPlayedThisTurn===n+1,base.played);
     await page.waitForTimeout(300);const accepted=await state();assert.equal(accepted.energy,base.energy-1);assert.equal(accepted.played,base.played+1);assert.equal(accepted.pending,null);assert.equal(accepted.snapshot,null);assert.equal(accepted.hand.length,1);assert.equal(accepted.hand[0][1],'reaction-fixture-b');assert.equal(accepted.discard.filter(x=>x==='reaction-fixture-a').length,1);assert.equal(accepted.enemy[0][1],base.enemy[0][1]);assert.equal(accepted.enemy[0][2],true);await page.locator('#endturn').tap();await page.waitForFunction(()=>window.__choiceTest.raw().battle?.actor?.type==='player'&&window.__choiceTest.raw().battle.round>1);const after=await state();assert.equal(after.enemy[0][2],false);assert.equal(after.enemy[0][4],base.enemy[0][4]+1);assert.equal(after.enemy[1][1],base.enemy[1][1],'ordinary healer action skipped once; no ally heal');assert.equal(errors.length,0,errors.join('; '));await page.close();
    }
   }finally{await browser.close()}
  }
 }finally{server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
