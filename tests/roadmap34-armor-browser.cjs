'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.jpeg':'image/jpeg'};
const original=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
const fixture=original.replace(' boot();',' window.bossPhaseVisualQA={state:()=>battle,phase:updateBossPhase,plan:planEnemyIntents,render,preview:previewCardOutcome,hit:applyTargetDamage,save,play:playCard,flush:flushPendingCardAction,screen:()=>screen,resume:()=>{if(!battle)throw Error("No restored battle");screen="battle";render();}};boot();');assert.notEqual(fixture,original);
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(p==='/rpg-rework-ui.js')return res.writeHead(200,{'Content-Type':'application/javascript'}).end(fixture);fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  browser=await (process.env.TB_BROWSER==='webkit'?webkit:chromium).launch({headless:true,...(process.env.TB_BROWSER==='webkit'?{}:{args:['--no-sandbox'],...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{})})});const url='http://127.0.0.1:'+server.address().port;
  const expected={30:'bone-colossus',130:'bone-colossus',230:'bone-colossus'};
  for(const height of (process.env.TB_NATIVE_HEIGHT?[Number(process.env.TB_NATIVE_HEIGHT)]:[770,956]))for(const stage of (process.env.TB_BOSS_STAGE?[Number(process.env.TB_BOSS_STAGE)]:[30,130,230])){
   const page=await browser.newPage({viewport:{width:440,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.bossPhaseVisualQA&&window.TowerboundCombatDepth);
   await page.evaluate(stage=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('bleed',10);const c=window.TowerboundRework.state.characters[0];c.progress.highestEver=stage-1;c.progress.currentStage=stage;c.run.active=true;qa.startStage(stage)},stage);
   const boss=page.locator('.new-enemy-item.tb-boss-enemy');await boss.waitFor();assert.equal(await boss.getAttribute('data-boss-archetype'),expected[stage]);
   assert.match(await boss.locator('.new-enemy-img').getAttribute('src'),new RegExp('/'+expected[stage]+'\\.png$'));
   for(const [phase,hp] of [[1,100],[2,69]]){
    await page.evaluate(({phase,hp})=>{const h=window.bossPhaseVisualQA,b=h.state(),enemy=b.enemies.find(e=>e.type==='boss');enemy.maxHp=100;enemy.hp=hp;if(phase===1)enemy.shield=0;h.phase(enemy);h.plan();h.render()},{phase,hp});
    const badge=boss.locator('.tb-boss-phase'),intent=boss.locator('.tb-perspective-intent-art'),meter=boss.locator('.tb-aaa-combined'),name=boss.locator('.new-enemy-name'),summary=page.locator('.tb-reference-target-detail > summary'),detail=page.locator('.tb-reference-target-content');
    assert.equal(await boss.getAttribute('data-boss-phase'),String(phase));assert.equal(await meter.getAttribute('data-phase'),String(phase));assert.match(await badge.getAttribute('aria-label'),new RegExp('Фаза '+phase));
    for(const element of [intent,meter])assert.ok(await element.isVisible(),`stage ${stage} phase ${phase}: current compact HUD`);assert.match(await page.locator('.new-battle-top').innerText(),/Костяной колосс/);await page.waitForFunction(()=>{const a=document.querySelector('.new-enemy-item.tb-boss-enemy'),m=a?.querySelector('.tb-aaa-combined'),i=a?.querySelector('.new-enemy-intent'),p=a?.querySelector('.tb-perspective-enemy-plate'),b=a?.querySelector('.tb-cine-target-info');if(!m||!i||!p||!b)return false;const mr=m.getBoundingClientRect(),ir=i.getBoundingClientRect(),pr=p.getBoundingClientRect(),br=b.getBoundingClientRect();const overlap=(x,y)=>Math.min(x.right,y.right)-Math.max(x.left,y.left)>1&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>1;return !overlap(mr,ir)&&!overlap(mr,br)&&!overlap(ir,br)&&[mr,ir,br].every(r=>r.top>=pr.top-1&&r.bottom<=pr.bottom+1);},null,{timeout:5000,polling:100});
    await summary.tap();const fullPhase=detail.locator('.tb-reference-boss-phase'),fullBreak=detail.locator('.tb-reference-boss-break');assert.equal(await fullPhase.innerText(),await badge.getAttribute('aria-label'));assert.ok(await fullPhase.isVisible()&&await fullBreak.isVisible());assert.match(await fullPhase.innerText(),phase===2?/Костяной нагрудник 12\/12/:/Фаза 2: нагрудник/);
    const [db,hud]=await Promise.all([detail.boundingBox(),page.locator('#endturn').boundingBox()]);assert(db&&db.width>0&&db.x>=-1&&db.x+db.width<=441&&db.y+db.height<=hud.y+1,'full readable details stay within arena above turn controls');
    await summary.tap();assert.equal(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true);
    if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'-'+stage+'-'+height+'-phase-'+phase+'.png'});
   }
   const plate=boss.locator('[data-boss-armor-part="active"]');assert.equal(await plate.count(),1);assert.match(await plate.textContent(),/12\/12/);
   async function inspectPlate(text){await boss.locator('.tb-cine-target-info').tap();const modal=page.locator('.tb-cine-target-dialog');await modal.waitFor();const rule=modal.locator('.tb-cine-target-rule').filter({hasText:text});assert.equal(await rule.count(),1);assert.ok(await rule.isVisible());await modal.getByRole('button',{name:'ЗАКРЫТЬ'}).tap();await modal.waitFor({state:'detached'});}
   await inspectPlate('Костяной нагрудник 12/12');
   const preview=await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,h=window.bossPhaseVisualQA,c=qa.engine().state.characters[0],b=h.state(),enemy=b.enemies.find(e=>e.type==='boss');Object.assign(enemy,{weakness:null,resistance:null,vulnerable:0});c.currentEnergy=3;c.hand=[{...qa.cardDatabase().strike,instanceId:'qa-plate-strike',effects:{damage:100000,damageType:'physical'}}];qa.setTarget(enemy.index);h.render();const before=JSON.stringify(enemy),row=h.preview(c.hand[0],enemy).byTarget[enemy.index];return {row,unchanged:JSON.stringify(enemy)===before,kills:c.stats.kills,silver:c.silver,xp:c.xp}});
   assert.equal(preview.row.armorPartDamage,12);assert.ok(preview.unchanged);
   // Use actual touchscreen play and wait for accepted resolver rather than calling a QA action.
   const beforePlayed=await page.evaluate(()=>window.bossPhaseVisualQA.state().cardsPlayedThisTurn);const card=page.locator('#cardHand [data-card-play="0"]');const point=await card.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.46;return{x,y,hit:e.contains(document.elementFromPoint(x,y))};});assert(point.hit,'card reachable');await page.touchscreen.tap(point.x,point.y);await page.waitForFunction(n=>window.bossPhaseVisualQA.state()?.cardsPlayedThisTurn>n,beforePlayed,{timeout:10000,polling:100});
   const action=await page.evaluate(n=>{const h=window.bossPhaseVisualQA,c=window.TowerboundBalanceQA.engine().state.characters[0],b=h.state(),e=b?.enemies.find(x=>x.type==='boss');return{accepted:b?.cardsPlayedThisTurn>n,actor:b?.actor?.type,busy:b?.busy,paused:b?.paused,animating:b?.isCardAnimating,target:b?.targetIndex,hp:e?.hp,shield:e?.shield,part:e?.armorPartHp,broken:e?.armorPartBroken,cards:b?.cardsPlayedThisTurn,energy:c.currentEnergy,hand:c.hand.map(x=>x.id),log:b?.combatLog?.slice(-5),dom:document.querySelector('.tb-boss-enemy .tb-boss-phase')?.innerText}},beforePlayed);

   assert.equal(action.accepted,true,JSON.stringify(action));assert.equal(action.broken,true,JSON.stringify(action));assert.equal(action.part,0,JSON.stringify(action));
   console.log(JSON.stringify({stage,height,action}));
   const broken=boss.locator('[data-boss-armor-part="broken"]');await broken.waitFor({state:'attached',timeout:5000});assert.match(await broken.textContent(),/разрушен|сломан/);await inspectPlate('Нагрудник разрушен');
   const after=await page.evaluate(()=>{const h=window.bossPhaseVisualQA,c=window.TowerboundBalanceQA.engine().state.characters[0],enemy=h.state().enemies.find(e=>e.type==='boss');h.save();return {hp:enemy.hp,shield:enemy.shield,armor:enemy.armorPartHp,broken:enemy.armorPartBroken,kills:c.stats.kills,silver:c.silver,xp:c.xp}});
   assert.equal(after.broken,true);assert.equal(after.armor,0);assert.ok(after.hp>0);assert.equal(after.kills,preview.kills);assert.equal(after.silver,preview.silver);assert.equal(after.xp,preview.xp);
   // Balance test mode deliberately skips local storage in save(), so persist its
   // generated snapshot through the real SaveManager, as the #32 fixture does.
   const persisted=await page.evaluate(()=>{const E=window.TowerboundBalanceQA.engine();window.bossPhaseVisualQA.save();window.TowerboundSaveManager.save(E.state);const saved=window.TowerboundSaveManager.load(),c=saved?.characters?.find(x=>x.id===E.state.activeCharacterId),e=c?.run?.stage?.uiBattleSnapshot?.enemies?.find(x=>x.type==='boss');return{character:c?.id,stage:c?.run?.stage?.stage,hp:e?.hp,shield:e?.shield,part:e?.armorPartHp,broken:e?.armorPartBroken}});
   assert.equal(persisted.stage,stage,JSON.stringify(persisted));assert.equal(persisted.broken,true,JSON.stringify(persisted));assert.equal(persisted.part,0,JSON.stringify(persisted));assert.equal(persisted.hp,after.hp);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.TowerboundBalanceQA?.inspect()?.character?.classId==='assassin'&&window.bossPhaseVisualQA);
   const restored=await page.evaluate(()=>{const h=window.bossPhaseVisualQA,c=window.TowerboundBalanceQA.engine().state.characters[0],b=h.state(),e=b?.enemies?.find(x=>x.type==='boss'),stored=c?.run?.stage?.uiBattleSnapshot?.enemies?.find(x=>x.type==='boss');return{screen:h.screen(),gameStage:b?.stage,savedStage:c?.run?.stage?.stage,hp:e?.hp,shield:e?.shield,part:e?.armorPartHp,broken:e?.armorPartBroken,savedBroken:stored?.armorPartBroken,roster:!!document.querySelector('[data-action="play"]')}});
   console.log(JSON.stringify({stage,height,persisted,restored}));
   assert.equal(restored.gameStage,stage,JSON.stringify(restored));assert.equal(restored.broken,true,JSON.stringify(restored));assert.equal(restored.part,0);assert.equal(restored.hp,after.hp);
   // Boot intentionally lands on roster with the persisted battle already in memory.
   // Isolated fixture uses exact #32 bridge to display that restored battle, without
   // cloud account credentials or creating a fresh encounter.
   await page.evaluate(()=>window.bossPhaseVisualQA.resume());await broken.waitFor({state:'attached',timeout:10000});await inspectPlate('Нагрудник разрушен');
   assert.equal(await page.evaluate(()=>window.bossPhaseVisualQA.state().enemies.find(e=>e.type==='boss').armorPartBroken),true);
   assert.equal(errors.length,0,errors.join('; '));await page.close();
  }
  console.log('Bone plate phase HUD, preview, actual card, broken state and reload verified for completed floors/viewports printed above');
 }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
