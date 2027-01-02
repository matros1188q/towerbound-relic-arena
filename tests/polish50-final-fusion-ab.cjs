'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.env.TB_FUSION_ROOT||process.cwd());
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json; charset=utf-8','.woff2':'font/woff2'};
function startServer(){
 const server=http.createServer((req,res)=>{
  try{
   const url=new URL(req.url,'http://127.0.0.1');
   const relative=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));
   const file=path.resolve(root,relative);
   if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403).end('Forbidden');return;}
   fs.readFile(file,(error,data)=>{
    if(error){res.writeHead(404).end('Not found');return;}
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(data);
   });
  }catch{res.writeHead(400).end('Bad request');}
 });
 return new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve(server)));
}
async function nativeCinematicReceiptJourney(browser,name,url){
 const src=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),marker=' boot();';
 const fixture=src.replace(marker,` window.__TBCinematicFixture=(kind)=>{
  if(!window.__TB_BALANCE_TEST_MODE)throw Error('QA only');
  const qa=window.TowerboundBalanceQA,floor=kind==='part'?20:kind==='fusion'?18:kind==='revive'?53:1,klass=kind==='part'?'destroyer':'assassin';
  qa.createCharacter('Артур',klass);qa.prepareSpecialization(kind==='part'?'greatsword':'bleed',10);
  const c=live();c.run.active=true;c.progress.highestEver=floor-1;c.progress.currentStage=floor;qa.startStage(floor);const b=battle;if(!b||b.stage!==floor)throw Error('fixture stage missing');
  c.run.playerHp=engine.maxHp(c);b.fastBattle=false;
  if(kind==='fusion'||kind==='revive'){
   const ids=kind==='fusion'?['shadow-goblin','ash-imp','grave-archer']:['plague-witch','ash-wolf','cursed-alchemist'],stage=c.run.stage;
   stage.boss=false;stage.mobs=ids.map((mobId,index)=>({index,mobId,type:'normal',role:'normal',statMultiplier:1}));stage.killedIndices=kind==='revive'?[1]:[];stage.targetIndex=0;stage.enemyIndex=0;stage.count=ids.length;delete stage.enemyTransformV1;delete stage.secretFloorNodeId;
   b.enemies=stage.mobs.map(m=>({...m,id:'enemy-'+m.index,hp:100,maxHp:100,alive:true,shield:0,turnsTaken:1,poison:0,bleed:0,burn:0,weak:0,vulnerable:0}));
   if(kind==='revive')Object.assign(b.enemies[1],{hp:0,alive:false,dead:true});
   b.count=ids.length;b.targetIndex=0;b.enemy=b.enemies[0];b.round=2;b.cardsPlayedThisTurn=0;b.turnCards=[];b.isPlayerTurn=true;b.actor={type:'player',id:'player',name:c.name};b.busy=false;b.enemyQueueState=null;b.alternativeWin=false;b.prisonerRescue=false;
   selectBattleTarget(0,false);planEnemyIntents();save();render();
   return {kind,target:0,round:b.round,intent:b.enemies[0].intent.type,kills:c.stats.kills};
  }
  const target=kind==='part'?b.enemies.find(e=>e.type==='boss'):b.enemies.find(e=>e.alive);if(!target)throw Error('fixture target missing');
  Object.assign(target,{hp:kind==='part'?1000:3,maxHp:kind==='ordinary'?3:kind==='part'?1000:100,shield:0,weakness:null,resistance:null,vulnerable:0,poison:0,bleed:0,burn:0,reflectTurns:0,champion:false});
  if(kind==='part'){target.phase=1;const part=bossAnatomyState(target);target.anatomyPartId=part.id;target.anatomyPartHp=1;}
  const id=kind==='part'?'heavy_blow':'strike',pile=['hand','deck','discard','exhaustPile'].find(k=>c[k].some(x=>x.id===id&&!x.battleGenerated));const item=pile?c[pile].splice(c[pile].findIndex(x=>x.id===id&&!x.battleGenerated),1)[0]:createCardInstance(id);if(!item)throw Error('canonical card missing '+id);
  c.deck.push(...c.hand);c.hand=[item];c.currentEnergy=3;selectBattleTarget(target.index,false);planEnemyIntents();save();render();return {kind,target:target.index,round:b.round,hp:target.hp,kills:c.stats.kills};
 };boot();`);
 assert.notEqual(fixture,src);
 const specs=[['fusion','.tb-cine-transformation[data-transform-kind="fusion"]']];
 for(const [kind,selector] of specs){
  const page=await browser.newPage({viewport:{width:440,height:956},isMobile:true,hasTouch:true,reducedMotion:'no-preference',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));await page.route('**/rpg-rework-ui.js*',r=>r.fulfill({contentType:'application/javascript',body:fixture}));
   await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');});await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.__TBCinematicFixture&&window.TowerboundCloud?.savesReady&&document.querySelector('#tbRpg .tb-v2'));await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));await page.locator('#tbxSplash').waitFor({state:'detached',timeout:10000});
   const before=await page.evaluate(kind=>window.__TBCinematicFixture(kind),kind);if(kind==='fusion')assert.equal(before.intent,'enemy_fuse');if(kind==='revive')assert.equal(before.intent,'enemy_revive');
   await page.waitForFunction(()=>{const imgs=[...document.querySelectorAll('.new-enemy-img,.new-hero-stage-img')];return imgs.length>1&&imgs.every(img=>img.complete&&img.naturalWidth>0);},null,{timeout:10000});
   await page.evaluate(selector=>{const obs=window.__cinematicObserved={seen:0,frame:null,kind:null};const deadline=performance.now()+14000;
    function sample(){const nodes=[...document.querySelectorAll(selector)];obs.seen=Math.max(obs.seen,nodes.length);for(const n of nodes){const all=[n,...n.querySelectorAll('*')];for(const part of all){const r=part.getBoundingClientRect(),cs=getComputedStyle(part);if(r.width<5||r.height<5||Number(cs.opacity)<.08||cs.visibility==='hidden'||cs.display==='none')continue;const animations=part.getAnimations?.()||[];const moving=animations.some(a=>a.playState==='running'&&Number(a.currentTime)>0&&a.effect?.getKeyframes?.().length>1)||cs.animationName!=='none'&&parseFloat(cs.animationDuration)>0;if(moving&&!obs.frame){obs.frame={tag:part.className,rect:[r.width,r.height],transform:cs.transform,animation:cs.animationName,times:animations.map(a=>a.currentTime),data:{...n.dataset}};}}}if(!obs.frame&&performance.now()<deadline)requestAnimationFrame(sample);}
    requestAnimationFrame(sample);
   },selector);
   if(kind==='fusion'||kind==='revive')await page.locator('#endturn').tap({timeout:6000});else{await page.locator('#cardHand [data-card-play="0"]').tap({timeout:6000});if(kind==='part'){await page.locator('#tbCardChoice [data-card-choice="part"]').tap({timeout:6000});}else if(await page.locator('[data-card-choice="default"]').count())await page.locator('[data-card-choice="default"]').tap({timeout:6000});}
   if(kind==='ordinary'){
    await page.waitForFunction(target=>{const s=window.TowerboundBalanceQA.snapshot();return s.character.stats.kills>0&&(!s.battle||!s.battle.enemies.find(e=>e.index===target)?.alive);},before.target,{timeout:10000});await page.waitForTimeout(1100);assert.equal(await page.evaluate(()=>window.__cinematicObserved.seen),0,name+' ordinary kill never makes a specialization finisher');
   }else{
    try{await page.waitForFunction(()=>!!window.__cinematicObserved.frame,null,{timeout:12000});}catch(error){console.error('CINEMA_DIAG',name,kind,JSON.stringify(await page.evaluate(()=>({observed:window.__cinematicObserved,battle:window.TowerboundBalanceQA.inspect().battle,body:document.body.className}))));throw error;}
    const observed=await page.evaluate(()=>window.__cinematicObserved);assert.ok(observed.frame&&observed.seen>0,name+' '+kind);console.log(name+' real cinematic receipt '+kind,JSON.stringify(observed.frame));
    if(kind==='part'){
     await page.waitForFunction(i=>window.TowerboundBalanceQA.snapshot().battle.enemies.find(e=>e.index===i)?.anatomyPartHp===0,before.target,{timeout:8000});const state=await page.evaluate(()=>window.TowerboundBalanceQA.snapshot());assert.equal(state.battle.enemies.find(e=>e.index===before.target).hp,before.hp);assert.equal(state.character.currentEnergy,1);await page.waitForFunction(()=>document.querySelector('.new-enemy-img[data-boss-damaged-part="staff"]'),null,{timeout:5000});await page.evaluate(i=>window.TowerboundBalanceQA.setTarget(i),before.target);await page.waitForFunction(()=>document.querySelector('.new-enemy-img[data-boss-damaged-part="staff"]'),null,{timeout:5000});
    }else if(kind==='fusion')await page.waitForFunction(()=>{const b=window.TowerboundBalanceQA.snapshot().battle;return b?.enemies[0].fusedEnemy&&b.enemies[1].fusionDormant&&!b.enemies[1].alive;},null,{timeout:10000});else if(kind==='revive')await page.waitForFunction(()=>window.TowerboundBalanceQA.snapshot().battle?.enemies.some(e=>e.revivedFromIndex===1&&e.alive),null,{timeout:10000});else await page.waitForFunction(target=>{const s=window.TowerboundBalanceQA.snapshot();return s.character.stats.kills>0&&(!s.battle||!s.battle.enemies.find(e=>e.index===target)?.alive);},before.target,{timeout:10000});
    await page.waitForFunction(selector=>!document.querySelector(selector),selector,{timeout:6000});
    if(kind==='part'||kind==='fusion'||kind==='revive'){try{await page.screenshot({path:path.join(root,'artifacts','council-'+name+'-cinema-'+kind+'-after.png'),animations:'disabled',timeout:6000});}catch(error){console.warn(name+' cinema screenshot-only limitation',String(error).slice(0,200));}}
   }
   assert.deepEqual(errors,[]);console.log(name+' cinematic '+kind+' native PASS');
  }finally{await page.close();}
 }
}
(async()=>{fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});const server=await startServer(),url='http://127.0.0.1:'+server.address().port+'/';const browser=await webkit.launch({headless:true});try{console.log('FUSION_AB_VARIANT '+(process.env.TB_FUSION_VARIANT||'unknown'));await nativeCinematicReceiptJourney(browser,'WebKit',url);console.log('FUSION_AB_PASS '+(process.env.TB_FUSION_VARIANT||'unknown'));}finally{await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
