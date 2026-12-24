'use strict';
// Dedicated actual native WebKit fallback journeys. No generated DOM/audio/
// visual nodes or mocked effects; state fixtures only choose legal card and
// real boss timeline position. Every scene gets fresh browser processes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const root=path.resolve(process.env.TB_ROOT||process.cwd());
const intercept=({url,file})=>{
 if(url.pathname!=='/rpg-rework-ui.js')return null;
 const s=fs.readFileSync(file,'utf8'),needle=' boot();';assert.ok(s.includes(needle));
 return s.replace(needle,` window.__compactArenaQA={
  battle:()=>battle,hero:()=>live(),render,plan:planEnemyIntents,
  enter(stage,realIntro=false){
   const c=live(),q=window.TowerboundBalanceQA;
   c.progress.highestEver=stage-1;c.progress.currentStage=stage;c.run.stage=null;c.run.active=true;
   c.run.playerHp=engine.maxHp(c);
   if(realIntro)window.__TB_BALANCE_TEST_MODE=false;
   q.startStage(stage);
  },
  attackCard(){
   const c=live(),e=battle.enemies[battle.targetIndex];
   e.hp=e.maxHp=Math.max(10000,Number(e.maxHp)||0);e.shield=0;e.weakness=null;e.resistance=null;
   battle.enemyHp=e.hp;battle.enemyMax=e.maxHp;
   c.hand=[{...JSON.parse(JSON.stringify(CARD_DATABASE.dragonkin_flame)),instanceId:'qa-fallback-native-flame'}];
   c.currentEnergy=3;render();
  },
  state(){const c=live(),b=battle,e=b?.enemies[b.targetIndex];return {hp:e?.hp,energy:c.currentEnergy,played:b?.cardsPlayedThisTurn,animating:b?.isCardAnimating,bossIntroShown:!!b?.bossIntroShown};},
  bossTimeline(turns){
   const e=battle.enemies.find(e=>e.type==='boss');if(!e)throw new Error('No actual boss');
   battle.bossTurns=turns;planEnemyIntents();render();
   return {id:e.index,name:bossProfile(e).name,intent:e.intent,turns:battle.bossTurns};
  }
 };boot();`);
};
const ready=page=>page.waitForFunction(()=>window.__compactArenaQA&&window.TowerboundVisual210Arena);
const noExtra=page=>page.evaluate(()=>{
 const s=window.TowerboundVisual210Arena.stats();
 return{flag:document.documentElement.dataset.v210ArenaNative,compact:s.compact,safeFallback:s.safeFallback,layer:s.layer,depth:s.depth,jobs:s.activeJobs,timers:s.timers,pixels:s.peakCanvasPixels,added:document.querySelectorAll('.v210-arena-depth,.v210-arena-fx,.v210-arena-canvas').length};
});
const assertCompact=async page=>assert.deepEqual(await noExtra(page),{flag:'true',compact:true,safeFallback:true,layer:false,depth:false,jobs:0,timers:0,pixels:0,added:0});
const probe=page=>page.evaluate(()=>{
 const f=document.querySelector('.new-battle-middle'),h=document.querySelector('.new-hero-stage'),a=h?.querySelector('.new-hero-stage-aura'),e=document.querySelector('.new-enemy-img'),bg=document.querySelector('.tb-arena-bg-layer');
 if(!f||!h||!a||!e||!bg)return null;
 const bounds=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
 return{field:getComputedStyle(f).boxShadow,heroClass:h.dataset.heroClass,heroAura:getComputedStyle(a).backgroundImage,enemyShadow:getComputedStyle(e).backgroundImage,enemySize:getComputedStyle(e).backgroundSize,arenaSrc:bg.dataset.src,arenaBg:getComputedStyle(bg).backgroundImage,rects:[f,h,e.parentElement].map(bounds),enemyArtSize:[e.offsetWidth,e.offsetHeight]};
});
const sameRect=(a,b)=>{assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)for(let j=0;j<a[i].length;j++)assert.ok(Math.abs(a[i][j]-b[i][j])<=2,JSON.stringify({a,b}));};
async function leave(page){
 await page.evaluate(()=>window.TowerboundReworkUI.showMap());
 await page.waitForFunction(()=>!document.querySelector('.new-battle-wrap')&&!document.querySelector('#tbAnimLayer .fx,.v210-arena-depth,.v210-arena-fx,.v210-arena-canvas'));
 await assertCompact(page);
}
function report(scene,viewport,motion,proof){
 const record={scene,viewport,motion,proof};
 console.log('NATIVE_FALLBACK_PROOF',JSON.stringify(record));
 if(!process.env.TB_CAPTURE)return;
 fs.mkdirSync(process.env.TB_CAPTURE,{recursive:true});
 fs.writeFileSync(path.join(process.env.TB_CAPTURE,'native-fallback-'+scene+'-'+viewport.width+'x'+viewport.height+'-'+motion+'.json'),JSON.stringify(record,null,2));
}
async function capture(page,scene,viewport,motion){
 // Optional only. Avoid adding screenshot compositor load to normal gates.
 if(process.env.TB_ARENA_NATIVE_EVIDENCE!=='1'||!process.env.TB_CAPTURE||viewport.width!==440||viewport.height!==956||motion!=='no-preference')return null;
 fs.mkdirSync(process.env.TB_CAPTURE,{recursive:true});
 const file='native-fallback-'+scene+'.png';
 await page.screenshot({path:path.join(process.env.TB_CAPTURE,file),timeout:9000});return file;
}
async function armAttack(page){
 await page.evaluate(()=>{
  const record={flash:null,ring:null,observer:null};
  const scan=()=>{
   for(const [key,sel] of [['flash','#tbAnimLayer .fx-flash'],['ring','#tbAnimLayer .fx-ring:not(.v210-native-block)']]){
    if(record[key])continue;
    const e=document.querySelector(sel);if(!e?.isConnected)continue;
    const r=e.getBoundingClientRect(),s=getComputedStyle(e);
    if(r.width>0&&r.height>0)record[key]={borderWidth:s.borderTopWidth,borderStyle:s.borderTopStyle,rect:[r.width,r.height]};
   }
   if(record.flash&&record.ring)record.observer.disconnect();
  };
  record.observer=new MutationObserver(records=>{if(records.some(r=>r.addedNodes.length))scan();});
  record.observer.observe(document.body,{childList:true,subtree:true});window.__compactAttackProbe=record;
 });
}
async function armIntro(page){
 await page.evaluate(()=>{
  const record={proof:null,observer:null};
  const scan=()=>{
   const scene=document.querySelector('#tbAnimLayer .tb-boss-cinematic'),seal=scene?.children[1],banner=document.querySelector('#tbAnimLayer .tb-boss-cinematic~.fx-banner');
   if(!scene?.isConnected||!seal?.isConnected||!banner?.isConnected)return;
   const s=getComputedStyle(seal),b=getComputedStyle(banner),r=seal.getBoundingClientRect();
   if(r.width>0&&r.height>0){record.proof={borderStyle:s.borderTopStyle,borderWidth:s.borderTopWidth,bannerBorder:b.borderBlockStartWidth,text:banner.textContent,rect:[r.width,r.height]};record.observer.disconnect();}
  };
  record.observer=new MutationObserver(records=>{if(records.some(r=>r.addedNodes.length))scan();});record.observer.observe(document.body,{childList:true,subtree:true});window.__compactIntroProbe=record;
 });
}
async function attack({page,viewport,motion,hero,tap,dismiss,phase}){
 phase('compact-stage-actual-dragonkin');await hero({classId:'dragonkin',branch:'fire_dragon',level:10,name:'Дракон QA'});
 await page.evaluate(()=>window.__compactArenaQA.enter(3));await page.locator('.new-battle-wrap').waitFor();await dismiss();
 await page.waitForFunction(()=>{const e=document.querySelector('.new-enemy-img'),bg=document.querySelector('.tb-arena-bg-layer');return e?.complete&&e.naturalWidth>0&&bg?.classList.contains('is-visible');});
 await assertCompact(page);const styles=await probe(page);
 assert.equal(styles.heroClass,'dragonkin');assert.match(styles.field,/177,\s*139,\s*93/);assert.match(styles.heroAura,/244,\s*129,\s*82/);assert.match(styles.enemyShadow,/radial-gradient/);assert.match(styles.enemySize,/100%\s+16px/);assert.ok(styles.arenaSrc&&styles.arenaBg.includes('url('));
 // One controlled CSS baseline toggle, never alters encounter or art data.
 await page.evaluate(()=>delete document.documentElement.dataset.v210ArenaNative);
 const old=await probe(page);
 await page.evaluate(()=>document.documentElement.dataset.v210ArenaNative='true');
 const restored=await probe(page);sameRect(styles.rects,old.rects);sameRect(styles.rects,restored.rects);assert.deepEqual(styles.enemyArtSize,old.enemyArtSize);assert.deepEqual(styles.enemyArtSize,restored.enemyArtSize);
 assert.equal(styles.arenaSrc,old.arenaSrc);assert.equal(styles.arenaBg,old.arenaBg);
 assert.notEqual(styles.heroAura,old.heroAura);assert.notEqual(styles.field,old.field);assert.notEqual(styles.enemyShadow,old.enemyShadow);
 const stageShot=await capture(page,'actual-stage',viewport,motion);
 phase('actual-fire-card-contact-and-wave');await page.evaluate(()=>window.__compactArenaQA.attackCard());
 const before=await page.evaluate(()=>window.__compactArenaQA.state());
 if(motion==='no-preference')await armAttack(page);
 await tap('#cardHand [data-card-play="0"]');
 await page.waitForFunction(n=>{const s=window.__compactArenaQA.state();return s.played>n&&!s.animating;},before.played,{timeout:5000});
 const after=await page.evaluate(()=>window.__compactArenaQA.state());
 assert.ok(after.hp<before.hp&&after.energy<before.energy,JSON.stringify({before,after}));
 let receipts=null;
 if(motion==='no-preference'){
  await page.waitForFunction(()=>window.__compactAttackProbe?.flash&&window.__compactAttackProbe?.ring,null,{timeout:5000,polling:100});
  receipts=await page.evaluate(()=>{const p=window.__compactAttackProbe;p.observer.disconnect();return {flash:p.flash,ring:p.ring};});
  assert.equal(receipts.flash.borderWidth,'1px');assert.equal(receipts.ring.borderWidth,'4px');assert.equal(receipts.ring.borderStyle,'double');
 }else assert.equal(await page.locator('#tbAnimLayer .fx-flash,#tbAnimLayer .fx-ring').count(),0);
 await page.waitForFunction(()=>!document.querySelector('#tbAnimLayer .fx-flash,#tbAnimLayer .fx-ring'),null,{timeout:5000});
 phase('cleanup-attack');await leave(page);report('attack',viewport,motion,{styles,stageShot,before,after,receipts});
}
async function intro({page,viewport,motion,hero,phase,dismiss}){
 phase('actual-boss-intro');await hero({classId:'assassin',branch:'bleed',level:10,name:'Тень QA'});
 if(motion==='no-preference')await armIntro(page);
 await page.evaluate(()=>window.__compactArenaQA.enter(30,true));
 await page.locator('.tb-boss-enemy .new-enemy-img').waitFor();await assertCompact(page);
 const realName=await page.locator('.tb-boss-enemy .new-enemy-img').getAttribute('alt');assert.ok(realName);
 await page.waitForFunction(()=>window.__compactArenaQA.state().bossIntroShown);
 let receipt=null;
 if(motion==='no-preference'){
  await page.waitForFunction(()=>window.__compactIntroProbe?.proof,null,{timeout:5000,polling:100});
  receipt=await page.evaluate(()=>{const p=window.__compactIntroProbe;p.observer.disconnect();return p.proof;});
  assert.equal(receipt.borderStyle,'double');assert.equal(receipt.borderWidth,'3px');assert.equal(receipt.bannerBorder,'1px');assert.ok(receipt.text.includes(realName.toUpperCase()),JSON.stringify({realName,receipt}));
 }else assert.equal(await page.locator('#tbAnimLayer .tb-boss-cinematic').count(),0);
 await page.waitForFunction(()=>!document.querySelector('#tbAnimLayer .tb-boss-cinematic,.fx-banner'),null,{timeout:5000});
 await dismiss();phase('cleanup-intro');await leave(page);report('intro',viewport,motion,{realName,receipt});
}
async function fatal({page,viewport,motion,hero,phase,dismiss}){
 phase('actual-boss-planner-fatal-intent');await hero({classId:'assassin',branch:'bleed',level:10,name:'Тень QA'});
 await page.evaluate(()=>window.__compactArenaQA.enter(30));await page.locator('.tb-boss-enemy .new-enemy-img').waitFor();await dismiss();await assertCompact(page);
 // Controlled real timeline counter, not fabricated intent/class. The
 // production planner computes the deadly fifteenth-turn forecast.
 const safe=await page.evaluate(()=>window.__compactArenaQA.bossTimeline(0));
 assert.equal(!!safe.intent.bossFatal,false);
 const ordinary=await probe(page);
 const actual=await page.evaluate(()=>window.__compactArenaQA.bossTimeline(15));
 assert.equal(actual.intent.bossFatal,true,JSON.stringify(actual));
 const urgent=await page.locator('.new-enemy-item[data-target="'+actual.id+'"]>.new-enemy-intent').getAttribute('data-boss-urgent');
 assert.equal(urgent,'true');const warning=await probe(page);assert.match(warning.field,/237,\s*140,\s*118/);assert.notEqual(warning.field,ordinary.field);
 const edge=await page.locator('.new-enemy-item[data-target="'+actual.id+'"]>.new-enemy-hp-bar').evaluate(e=>({color:getComputedStyle(e).outlineColor,width:getComputedStyle(e).outlineWidth}));
 assert.equal(edge.width,'2px');assert.match(edge.color,/245,\s*152,\s*122/);
 const fatalShot=await capture(page,'fatal-intent',viewport,motion);
 // Restoring the QA timeline and replanning verifies the negative state;
 // not a claim that the actual deadly turn was survived.
 const safeAgain=await page.evaluate(()=>window.__compactArenaQA.bossTimeline(0));
 assert.equal(!!safeAgain.intent.bossFatal,false);assert.equal((await probe(page)).field,ordinary.field);
 phase('cleanup-fatal');await leave(page);report('fatal',viewport,motion,{ordinary:safe,actual,safeAgain,field:warning.field,edge,fatalShot});
}
const scenes={attack,intro,fatal};
(async()=>{
 assert.equal(process.env.TB_BROWSER,'webkit','this dedicated compact test must use native WebKit');
 const ids=process.env.TB_COMBAT_SCENE?[process.env.TB_COMBAT_SCENE]:Object.keys(scenes),failures=[];
 for(const id of ids){assert.ok(scenes[id]);try{await runNative({domain:'arena-native-fallback-'+id,root,intercept,ready,fixture:scenes[id]});}catch(e){console.error(e);failures.push({id,error:String(e)});}}
 assert.deepEqual(failures,[],'all genuine compact native journeys must pass');
})().catch(e=>{console.error(e);process.exitCode=1;});
