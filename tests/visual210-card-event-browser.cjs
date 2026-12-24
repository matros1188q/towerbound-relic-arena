'use strict';
// Native production journeys, isolated fixture hero; no production saves.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runNative}=require('./visual210-p2-native.cjs');
const root=process.env.TB_ROOT||process.cwd();
const intercept=({file})=>{
 if(path.basename(file)!=='rpg-rework-ui.js')return;
 let s=fs.readFileSync(file,'utf8');const roll='eliteEncounter&&!c.run.pendingTrial&&!c.run.pendingChampion&&!battle.guildRaid&&gameRandom()<0.2';assert.equal(s.split(roll).length,2);s=s.replace(roll,'eliteEncounter&&!c.run.pendingTrial&&!c.run.pendingChampion&&!battle.guildRaid&&(window.__v210P4RescueDraw??gameRandom())<0.2');const needle='\n boot();\n';assert.equal(s.split(needle).length,2);
 return s.replace(needle,`\n window.__v210P4QA={open:floor=>{selectedStage=floor;screen="map";renderExpeditionMap()},battle:()=>battle,render,profile:(tab)=>{screen="profile";profileTab=tab;render()},start:(stage)=>window.TowerboundBalanceQA.startStage(stage)};\n boot();\n`);
};
const ordinary='.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden)';
async function quiet(api){
 const {page,dismiss,tap}=api;
 for(let i=0;i<8;i++){
  await dismiss();
  const pop=page.locator(ordinary);
  if(await pop.count()&&await pop.first().isVisible()){
   const close=ordinary+' .tb-lira-close';
   if(await page.locator(close).count()&&await page.locator(close).first().isVisible())try{await tap(close,{scroll:false,timeout:1400})}catch(_){}
  }
  await page.waitForTimeout(140);
  if(!await page.locator(ordinary).count()){await page.waitForTimeout(250);if(!await page.locator(ordinary).count())return;}
 }
 throw Error('ordinary Lira popup did not close through actual controls');
}
async function touchNode(api,id){
 const {page,tap}=api,selector='[data-expedition-node="'+id+'"]';
 for(let i=0;i<5;i++){
  await quiet(api);
  try{await tap(selector,{timeout:1600});return}
  catch(e){
   if(i===4)throw e;
   const hit=await page.locator(selector).evaluate(el=>{const r=el.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return h?.closest('.tb-lira-orb')?'orb':h?.closest('.tb-lira-pop')?'pop':null});
   if(hit==='orb'){
     // Use actual saved draggable-orb control. Mouse pointer is accepted by
     // the same pointer handlers as a hold/drag on mobile; never force a tap.
     const orb=page.locator('.tb-lira-orb');const r=await orb.boundingBox();if(!r)continue;
     await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();await page.waitForTimeout(500);
     await page.mouse.move(page.viewportSize().width-45,40,{steps:8});await page.mouse.up();await page.waitForTimeout(400);
     assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('tbLiraOrbPos')||'null')),'actual orb position saved by native pointer drag');
   }else if(hit==='pop'){await quiet(api);}else{await page.waitForTimeout(180);}
  }
 }
}
// Compact WebKit may restore scroll during the first rAF after profile render.
// Move real scrollports only; never synthesize click, ignore hit-testing, alter
// CSS, or manufacture a card selection. The final tap is an actual touch.
async function touchGalleryControl(api,selector){
 const {page,point}=api,loc=page.locator(selector).filter({visible:true}).first();
 await loc.waitFor({state:'visible'});
 for(let attempt=0;attempt<7;attempt++){
  await quiet(api);
  const diagnostics=await loc.evaluate(el=>{
   const ports=[];
   for(let p=el.parentElement;p;p=p.parentElement){
    const s=getComputedStyle(p);if((/auto|scroll|overlay/.test(s.overflowY)&&p.scrollHeight>p.clientHeight+2)||(/auto|scroll|overlay/.test(s.overflowX)&&p.scrollWidth>p.clientWidth+2))ports.push(p);
   }
   for(const port of ports.reverse()){
    const r=el.getBoundingClientRect(),p=port.getBoundingClientRect(),s=getComputedStyle(port);
    const top=Math.max(0,p.top),bottom=Math.min(innerHeight-40,p.bottom),left=Math.max(0,p.left),right=Math.min(innerWidth,p.right);
    // When a nested scrollport is wholly off-screen, center within its real
    // own viewport. The next outer/inner pass then brings it into sight.
    if(/auto|scroll|overlay/.test(s.overflowY)&&port.scrollHeight>port.clientHeight+2){
     const y=bottom-top>48?top+(bottom-top)*.42:p.top+port.clientHeight*.42;
     port.scrollTop+=r.top+r.height/2-y;
    }
    if(/auto|scroll|overlay/.test(s.overflowX)&&port.scrollWidth>port.clientWidth+2){
     const x=right-left>48?left+(right-left)*.5:p.left+port.clientWidth*.5;
     port.scrollLeft+=r.left+r.width/2-x;
    }
   }
   const r=el.getBoundingClientRect();return {rect:[r.x,r.y,r.width,r.height],ports:ports.map(p=>({class:p.className,top:p.scrollTop,left:p.scrollLeft,clientHeight:p.clientHeight,scrollHeight:p.scrollHeight}))};
  });
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
  try{
   const hit=await point(selector,{scroll:false,timeout:850});assert.ok(hit.point&&hit.point.y>0&&hit.point.y<page.viewportSize().height);
   await page.touchscreen.tap(hit.point.x,hit.point.y);return;
  }catch(e){if(attempt===6)throw Error('Gallery native point unreachable '+selector+' '+JSON.stringify(diagnostics)+' '+e);}
 }
}
async function open(api,floor,find,special){
 const {page,dismiss}=api;
 const result=await page.evaluate(({floor,find,special})=>{
 const E=window.TowerboundRework,M=window.TowerboundExpeditionMap,c=E.state.characters[0];
 c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;c.run.stage=null;c.run.expeditionMap=null;E.beginStage(c.id,floor);
 const run=c.run;run.mapEvents={};run.completedMapEvents=[];if(special)run.mapEvents[floor]=special;c.silver=10000;run.playerHp=E.maxHp(c);
 for(let attempt=0;attempt<1000;attempt++){
 const map=M.createMap(floor,String(c.id)+':'+floor+':'+attempt,{attempt,bossEvery:10,chapters:E.balance.chapters.chapters});let target=null;
 if(find){for(let i=0;i<8;i++){const opts=M.availableNodes(map);target=opts.find(n=>find.startsWith('event:')?n.type==='event'&&n.eventKind===find.split(':')[1]:n.type===find);if(target)break;const next=opts.find(n=>n.routeId==='standard');if(!next||next.type==='boss')break;M.selectNode(map,next.id);M.completeCurrentNode(map);}if(!target)continue;}
 run.expeditionMap=map;run.expeditionMapAttempts={[floor]:attempt};window.__v210P4QA.open(floor);return target?.id||'map';
 }throw Error('No generated route '+find);},{floor,find,special});
 await page.locator('.tb-expedition-graph').waitFor();await quiet(api);return result;
}
const fixtures={
 gallery:async api=>{
 const {page,hero,tap,dismiss,screenshot,dock}=api;await hero();await quiet(api);await dock('profile');await quiet(api);await tap('#tbRpg .tb-v2[data-screen=profile] .tb-sheet-tabs button[data-tab=skills]');
 await page.locator('.tb-dk-card:not(.is-locked)').first().waitFor();
 const chosen=page.locator('.tb-dk-card:not(.is-locked):not(.is-selected)').first();assert.ok(await chosen.count(),'at least two genuinely owned starter cards');
 const chosenId=await chosen.getAttribute('data-deck-card');assert.ok(chosenId);
 await touchGalleryControl(api,'.tb-dk-card:not(.is-locked)[data-deck-card="'+chosenId+'"]');
 await page.locator('.tb-dk-card.is-selected[data-deck-card="'+chosenId+'"]').waitFor({state:'visible'});
 await touchGalleryControl(api,'.tb210-card-gallery summary');await page.locator('.tb210-card-gallery[open] img').waitFor();
 assert.ok((await page.locator('.tb-dk-card .tb-deck-title-text').first().textContent()).trim().length>0);
 await screenshot('151-gallery',{selector:'.tb210-card-gallery[open]'});
 assert.match(await page.locator('.tb-dk-card.is-selected').first().evaluate(e=>getComputedStyle(e,'::after').backgroundImage),/rune.svg/);await screenshot('154-selected-rune',{selector:'.tb-dk-card.is-selected'});
 assert.match(await page.locator('.tb-dk-card.is-selected .tb-dk-cost').first().evaluate(e=>getComputedStyle(e).backgroundImage),/gem.webp/);await screenshot('153-cost-crystal',{selector:'.tb-dk-card.is-selected .tb-dk-cost'});
 await quiet(api);await touchGalleryControl(api,'.tb-card-appearance-shortcut');await page.locator('.tb-card-appearance-grid').waitFor({state:'visible'});
 const backs=page.locator('.tb210-card-gallery-back');assert.equal(await backs.count(),3);
 await screenshot('152-card-backs',{selector:'.tb-card-appearance-grid'});
 },
 camp:async api=>{
 const {page,hero,tap,dismiss,screenshot,motion,clip}=api;await hero();const id=await open(api,7,'rest');
 await touchNode(api,id);await page.locator('.tb-rest-node-overlay').waitFor();
 await screenshot('163-campfire-a',{selector:'.tb-rest-node-overlay .tb210-event-illustration'});if(motion!=='reduce'){await page.waitForTimeout(300);await screenshot('163-campfire-b',{selector:'.tb-rest-node-overlay .tb210-event-illustration'})}
 await tap('[data-node-rest-forge]');await page.locator('.tb210-upgrade-comparison').first().waitFor();
 const art=page.locator('[data-node-upgrade] .tb-camp-card-art').first();
 await art.evaluate(i=>i.decode());assert.ok(await art.evaluate(i=>i.naturalWidth>0));
 await screenshot('156-card-upgrade-comparison',{selector:'.tb210-upgrade-comparison'});
 const before=await page.evaluate(()=>window.TowerboundRework.state.characters[0].deck.filter(c=>c.isUpgraded).length);
 const done=await clip('155-upgrade-gold',{tail:950});await tap('[data-node-upgrade]');
 await page.waitForFunction(before=>window.TowerboundRework.state.characters[0].deck.filter(c=>c.isUpgraded).length>before,before);
 if(motion!=='reduce'){await screenshot('155-upgrade-gold',{selector:'.tb210-upgrade-embers'});}await done();
 },
 battle:async api=>{
 const {page,hero,dismiss,screenshot,motion}=api;await hero();await dismiss();
 await page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0];c.progress.highestEver=2;c.progress.currentStage=3;c.run.active=true;c.run.stage=null;E.beginStage(c.id,3);window.__v210P4QA.start(3);});await page.locator('#cardHand').waitFor();
 await screenshot('157-battle-type-label',{selector:'.tb210-card-type'});
 const piles=await page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0],deck=document.querySelector('.tb-deck-viewer-trigger'),discard=document.querySelector('.tb-discard-count');return {total:Number(deck.querySelector('#deckViewerCount').textContent),expected:c.deck.length+c.hand.length+c.discard.length+(c.exhaustPile||[]).length,discard:Number(discard.querySelector('#discardCount').textContent),expectedDiscard:c.discard.length,deckArt:getComputedStyle(deck,'::before').backgroundImage,discardArt:getComputedStyle(discard,'::before').backgroundImage,deckVisible:!!deck.getBoundingClientRect().width,discardVisible:!!discard.getBoundingClientRect().width};});
 assert.equal(piles.total,piles.expected);assert.equal(piles.discard,piles.expectedDiscard);assert.ok(piles.deckVisible&&piles.discardVisible);assert.match(piles.deckArt,/back-classic.webp/);assert.match(piles.discardArt,/back-classic.webp/);
 await screenshot('158-draw-discard',{selector:'.tb-deck-viewer-trigger'});
 const intent=page.locator('.new-enemy-intent').first();assert.ok((await intent.innerText()).trim());await screenshot('159-intent',{selector:'.new-enemy-intent'});
 const resource='.new-hero-resource-text[data-v210-resource=assassin]';await page.locator(resource).waitFor({state:'visible'});const hud=await page.locator(resource).evaluate(e=>{const s=getComputedStyle(e,'::before');return {art:s.backgroundImage,anim:s.animationName,opacity:s.opacity,text:e.textContent}});assert.match(hud.art,/crest-assassin.webp/);assert.match(hud.text,/\d+ \/ \d+/);assert.equal(hud.anim,motion==='reduce'?'none':'tb210-resource-glint');
 await screenshot('160-class-resource-a',{selector:resource});if(motion!=='reduce'){await page.waitForTimeout(320);await screenshot('160-class-resource-b',{selector:resource})}
 },
 rescue:async api=>{
 const {page,hero,tap,dismiss,screenshot}=api;await hero();const id=await open(api,7,'elite');await page.evaluate(()=>{window.__v210P4RescueDraw=.1});
 await touchNode(api,id);await page.locator('#cardHand').waitFor();
 const actual=await page.evaluate(()=>{const b=window.__v210P4QA.battle();return {objective:b.objective?.id,rescue:b.prisonerRescue,elite:b.enemies.some(e=>e.type==='elite')}});assert.deepEqual(actual,{objective:'rescue',rescue:true,elite:true});
 await dismiss();await screenshot('168-rescue',{selector:'.tb210-rescue-art'});
 },
 merchant:async api=>{const{page,hero,tap,screenshot}=api;await hero();const id=await open(api,7,'merchant');await screenshot('169-floor-signs',{selector:'.tb-expedition-heading'});await touchNode(api,id);await screenshot('162-merchant',{selector:'[data-v210-scene=merchant]'})},
 altar:async api=>{const{page,hero,tap,screenshot,motion}=api;await hero();await open(api,7,null,'altar');await tap('[data-action=map-floor-event]');await screenshot('161-story-event',{selector:'[data-v210-scene=altar]'});await screenshot('164-altar-a',{selector:'[data-v210-scene=altar]'});if(motion!=='reduce'){await page.waitForTimeout(400);await screenshot('164-altar-b',{selector:'[data-v210-scene=altar]'})}},
 portal:async api=>{const{page,hero,tap,screenshot,motion}=api;await hero();const id=await open(api,7,'event:seal_portal');await touchNode(api,id);await screenshot('165-portal-a',{selector:'[data-v210-scene=portal]'});if(motion!=='reduce'){await page.waitForTimeout(400);await screenshot('165-portal-b',{selector:'[data-v210-scene=portal]'})}await tap('[data-expedition-node-action=seal-portal]');await page.locator('.tb-map-event-overlay[data-expedition-node-state=result]').waitFor();await screenshot('167-result-seal',{selector:'.tb210-event-result-seal'})},
 treasure:async api=>{const{hero,tap,screenshot,page,motion}=api;await hero();const id=await open(api,7,'treasure');await touchNode(api,id);await screenshot('166-treasure-a',{selector:'[data-v210-scene=treasure]'});if(motion!=='reduce'){await page.waitForTimeout(400);await screenshot('166-treasure-b',{selector:'[data-v210-scene=treasure]'})}},
 archive:async api=>{const{page,hero,dock,tap,dismiss,screenshot}=api;await hero({deck:false});await page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0];c.progress.highestEver=9;c.progress.currentStage=10;c.run.active=true;c.run.stage=null;E.beginStage(c.id,10);E.setExpeditionEncounter(c.id,'boss',true,true);const r=E.finishEnemy(c.id,{targetIndex:0});if(!r.stageComplete)throw Error('actual boss not defeated');window.TowerboundReworkUI.showMap()});await dismiss();await dock('progress');await tap('[data-boss-victory-archive]>summary');const earned=page.locator('[data-archive-floor="10"] .tb210-location-archive');await earned.waitFor();assert.equal(await page.locator('.tbp-archive-row:not(:has(.tbp-archive-mode.is-earned)) .tb210-location-archive').count(),0);await screenshot('170-visited-archive',{selector:'[data-archive-floor="10"] .tb210-location-archive'})}
};
(async()=>{const out=process.env.TB_CAPTURE;for(const key of (process.env.TB_P4_JOURNEY||Object.keys(fixtures).join(',')).split(',')){assert.ok(fixtures[key],key);if(out)process.env.TB_CAPTURE=path.join(out,key);await runNative({domain:'p4-'+key,root,intercept,fixture:async api=>{
if(process.env.TB_EXPECT_ILLUSTRATED==='1'){
 const old=api.screenshot;api.screenshot=async(label,opts={})=>{
  const selector=opts.selector;
  if(selector&&/tb210-event-illustration|data-v210-scene|tb210-rescue-art|tb210-event-result-seal/.test(selector)){
   const loc=api.page.locator(selector).filter({visible:true}).first();await loc.waitFor();
   const info=await loc.evaluate(async el=>{const css=getComputedStyle(el),u=css.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];const im=new Image();im.src=u;await im.decode();return {u,scene:el.dataset.v210Scene||'',w:im.naturalWidth,h:im.naturalHeight,box:[el.offsetWidth,el.offsetHeight],pointer:css.pointerEvents}});
   assert.match(info.u,/asset-polish\/(events\/|foundation\.webp)/);assert.ok(info.w>400&&info.h>400&&info.box.every(x=>x>0),JSON.stringify(info));
   if(info.scene){assert.ok(info.u.endsWith('/'+info.scene+'.webp'),JSON.stringify(info));assert.ok(info.box[0]>=220&&info.box[1]>=95,'actual illustrated event heading is not a tiny medallion '+JSON.stringify(info));}assert.equal(info.pointer,'none');
   await api.page.waitForTimeout(580);
   console.log('ILLUSTRATED',key,label,JSON.stringify(info));
  }
  return old(label,opts)
 };
}
await fixtures[key](api)
}})}if(out)process.env.TB_CAPTURE=out})().catch(e=>{console.error(e);process.exitCode=1});
