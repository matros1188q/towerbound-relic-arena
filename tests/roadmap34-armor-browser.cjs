'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.jpeg':'image/jpeg'};
const original=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
const fixture=original.replace(' boot();',' window.bossPhaseVisualQA={state:()=>battle,phase:updateBossPhase,plan:planEnemyIntents,render,preview:previewCardOutcome,hit:applyTargetDamage,save,play:playCard,flush:flushPendingCardAction,screen:()=>screen,resume:()=>{if(!battle)throw Error("No restored battle");screen="battle";render();}};boot();');assert.notEqual(fixture,original);
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(p==='/rpg-rework-ui.js')return res.writeHead(200,{'Content-Type':'application/javascript'}).end(fixture);fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{})});const url='http://127.0.0.1:'+server.address().port;
  const expected={30:'bone-colossus',130:'bone-colossus',230:'bone-colossus'};
  for(const height of [770,956])for(const stage of [30,130,230]){
   const page=await browser.newPage({viewport:{width:440,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.bossPhaseVisualQA&&window.TowerboundCombatDepth);
   await page.evaluate(stage=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('bleed',10);const c=window.TowerboundRework.state.characters[0];c.progress.highestEver=stage-1;c.progress.currentStage=stage;c.run.active=true;qa.startStage(stage)},stage);
   const boss=page.locator('.new-enemy-item.tb-boss-enemy');await boss.waitFor();assert.equal(await boss.getAttribute('data-boss-archetype'),expected[stage]);
   assert.match(await boss.locator('.new-enemy-img').getAttribute('src'),new RegExp('/'+expected[stage]+'\\.png$'));
   for(const [phase,hp] of [[1,100],[2,69]]){
    await page.evaluate(({phase,hp})=>{const h=window.bossPhaseVisualQA,b=h.state(),enemy=b.enemies.find(e=>e.type==='boss');enemy.maxHp=100;enemy.hp=hp;if(phase===1)enemy.shield=0;h.phase(enemy);h.plan();h.render()},{phase,hp});
    const badge=boss.locator('.tb-boss-phase'),intent=boss.locator('.new-enemy-intent'),meter=boss.locator('.tb-boss-break-meter'),name=boss.locator('.new-enemy-name');
    assert.equal(await boss.getAttribute('data-boss-phase'),String(phase));assert.match(await badge.innerText(),new RegExp('ФАЗА '+phase));
    for(const element of [badge,intent,meter,name])assert.ok(await element.isVisible(),`stage ${stage} phase ${phase}: visible boss HUD`);
    // Bounding checks same viewport as deployed arena: no overlapping HUD rows and no overflow beneath controls.
    const boxes=await Promise.all([badge,intent,meter,name,page.locator('.new-hero-side')].map(e=>e.boundingBox()));const [pb,ib,mb,nb,hud]=boxes;
    for(const q of [pb,ib,mb,nb]){assert(q&&q.width>0&&q.height>0,`stage ${stage} phase ${phase}: nonzero HUD`);assert(q.y+q.height<=hud.y+1,`stage ${stage} phase ${phase}: HUD stays above hero commands`);assert(q.x>=-1&&q.x+q.width<=441,'HUD stays inside viewport');}
    const overlap=(a,b)=>Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>2&&Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>2;
    for(const [a,b] of [[pb,ib],[pb,mb],[pb,nb],[ib,mb],[ib,nb],[mb,nb]])assert(!overlap(a,b),`stage ${stage} phase ${phase}: HUD rows must not obscure each other`);
    assert.equal(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true);assert.ok((await badge.getAttribute('aria-label')).includes('Фаза '+phase));
    if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'-'+stage+'-'+height+'-phase-'+phase+'.png'});
   }
   const plate=boss.locator('[data-boss-armor-part="active"]');await plate.waitFor();assert.match(await plate.innerText(),/12\/12/);
   const preview=await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,h=window.bossPhaseVisualQA,c=qa.engine().state.characters[0],b=h.state(),enemy=b.enemies.find(e=>e.type==='boss');Object.assign(enemy,{weakness:null,resistance:null,vulnerable:0});c.currentEnergy=3;c.hand=[{...qa.cardDatabase().strike,instanceId:'qa-plate-strike',effects:{damage:100000,damageType:'physical'}}];qa.setTarget(enemy.index);h.render();const before=JSON.stringify(enemy),row=h.preview(c.hand[0],enemy).byTarget[enemy.index];return {row,unchanged:JSON.stringify(enemy)===before,kills:c.stats.kills,silver:c.silver,xp:c.xp}});
   assert.equal(preview.row.armorPartDamage,12);assert.ok(preview.unchanged);
   // QA.playCard invokes resolveCardPlay directly and does not render/save; test the
   // production transaction instead, and inspect live state before waiting on the DOM.
   const action=await page.evaluate(()=>{const h=window.bossPhaseVisualQA,c=window.TowerboundBalanceQA.engine().state.characters[0],before=h.state(),accepted=h.play(0);if(accepted)h.flush();const b=h.state(),e=b?.enemies.find(x=>x.type==='boss');return{accepted,actor:b?.actor?.type,busy:b?.busy,paused:b?.paused,animating:b?.isCardAnimating,target:b?.targetIndex,hp:e?.hp,shield:e?.shield,part:e?.armorPartHp,broken:e?.armorPartBroken,cards:b?.cardsPlayedThisTurn,energy:c.currentEnergy,hand:c.hand.map(x=>x.id),log:b?.combatLog?.slice(-5),dom:document.querySelector('.tb-boss-enemy .tb-boss-phase')?.innerText}});
   assert.equal(action.accepted,true,JSON.stringify(action));assert.equal(action.broken,true,JSON.stringify(action));assert.equal(action.part,0,JSON.stringify(action));
   console.log(JSON.stringify({stage,height,action}));
   const broken=boss.locator('[data-boss-armor-part="broken"]');await broken.waitFor({timeout:5000});assert.match(await broken.innerText(),/разрушен/);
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
   await page.evaluate(()=>window.bossPhaseVisualQA.resume());await broken.waitFor({timeout:10000});
   assert.equal(await page.evaluate(()=>window.bossPhaseVisualQA.state().enemies.find(e=>e.type==='boss').armorPartBroken),true);
   assert.equal(errors.length,0,errors.join('; '));await page.close();
  }
  console.log('Bone plate phase HUD, preview, actual card, broken state and reload verified at 3 floors × 2 mobile viewports');
 }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
