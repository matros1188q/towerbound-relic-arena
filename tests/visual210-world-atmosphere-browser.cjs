'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {runNative,casesFromEnv}=require('./visual210-p2-native.cjs');
const intercept=({file})=>{
 if(path.basename(file)!=='rpg-rework-ui.js')return;
 const s=fs.readFileSync(file,'utf8'),m='\n boot();\n';assert.equal(s.split(m).length,2);
 // Fixture opens the real map renderer on a legally generated disposable
 // route, not fabricated UI or edited route availability.
 return s.replace(m,'\n window.__worldQA={open:floor=>{selectedStage=floor;screen="map";renderExpeditionMap()}};\n boot();\n');
};
async function open(api,{floor,find=null,special=null}){
 const {page,dismiss}=api;
 const result=await page.evaluate(({floor,find,special})=>{
  const E=window.TowerboundRework,M=window.TowerboundExpeditionMap,c=E.state.characters[0];
  c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;c.run.stage=null;c.run.expeditionMap=null;
  E.beginStage(c.id,floor);const run=c.run;run.mapEvents={};run.completedMapEvents=[];if(special)run.mapEvents[floor]=special;c.silver=10000;run.playerHp=E.maxHp(c);
  let found;
  for(let attempt=0;attempt<1000&&!found;attempt++){
   const seed=String(c.id)+':'+floor+':'+String(run.id||'run')+':attempt:'+attempt,map=M.createMap(floor,seed,{attempt,bossEvery:10,chapters:E.balance.chapters.chapters});
   let target=null,other=null;
   if(find==='two-passages'){
    const options=M.availableNodes(map).filter(n=>n.type==='passage');if(options.length<2)continue;[target,other]=options;
   }else if(find){
    // Real predecessor selection + settlement using the exact graph API;
    // only the subject node remains untouched for the genuine native tap.
    for(let i=0;i<8;i++){
     const options=M.availableNodes(map);
     target=options.find(n=>find.startsWith('event:')?n.type==='event'&&n.eventKind===find.split(':')[1]:n.type===find);
     if(target)break;
     const next=options.find(n=>n.routeId==='standard');if(!next||next.type==='boss')break;
     M.selectNode(map,next.id);M.completeCurrentNode(map);
    }
    if(!target)continue;
   }
   run.expeditionMap=map;run.expeditionMapAttempts={[floor]:attempt};found={target:target?.id||null,other:other?.id||null,map:JSON.stringify(map)};
  }
  if(!found)throw Error('No real route generated '+find);
  window.__worldQA.open(floor);return found;
 },{floor,find,special});
 await page.locator('.tb-expedition-graph').waitFor();await dismiss();
 assert.equal(Number(await page.locator('.tb-expedition-floor-badge b').innerText()),floor);
 assert.equal(await page.evaluate(()=>JSON.stringify(window.TowerboundRework.state.characters[0].run.expeditionMap)),result.map,'map renderer must not mutate the actual route');
 return result;
}
// Actual engine-driven CSS animations can be composed late in headless
// WebKit. Observe naturally presented animation frames, not just one wall
// clock sample or a forged CSS animation currentTime.
async function motionSnapshot(loc){return loc.evaluate(e=>{
 const r=e.getBoundingClientRect(),s=getComputedStyle(e),animations=typeof e.getAnimations==='function'?e.getAnimations().map(a=>({name:a.animationName,time:a.currentTime,play:a.playState,pending:a.pending})):null;
 return {width:r.width,height:r.height,animation:s.animationName,play:s.animationPlayState,background:s.backgroundImage,pointer:s.pointerEvents,opacity:s.opacity,transform:s.transform,animations,documentVisibility:document.visibilityState,modal:Array.from(document.querySelectorAll('body>.tb-map-event-overlay,body>.tb-rest-node-overlay,body>.tb-victory-overlay')).map(x=>({name:x.className,display:getComputedStyle(x).display}))};
});}
async function observeRealMotion(page,loc,selector,initial,kind){
 // Native rAF polling prompts actual rendering; it does not adjust animation
 // timeline or call play()/pause(). Require different painted CSS transform
 // or opacity, not merely the presence of an animation declaration.
 try{
  await page.waitForFunction(({selector,initial})=>{
   const e=document.querySelector(selector);if(!e||!e.isConnected)return false;
   const s=getComputedStyle(e),r=e.getBoundingClientRect();
   return r.width>0&&r.height>0&&s.animationPlayState.split(',').some(x=>x.trim()==='running')&&(s.opacity!==initial.opacity||s.transform!==initial.transform);
  },{selector,initial},{polling:'raf',timeout:8500});
 }catch(error){throw Error('Actual native '+kind+' animation did not visibly progress '+JSON.stringify({initial,last:await motionSnapshot(loc).catch(()=>null),error:String(error)}));}
 const final=await motionSnapshot(loc);
 assert.ok(final.opacity!==initial.opacity||final.transform!==initial.transform,'actual native motion changed '+kind);
 return final;
}
async function checkEffect(api,kind,label){
 const {page,motion,screenshot}=api,selector='.tb-expedition-graph>[data-tb210-world-effect="'+kind+'"]';
 const item=page.locator(selector).first();await item.waitFor();
 const a=await motionSnapshot(item);assert.ok(a.width>0&&a.height>0&&a.background.includes('/'+kind+(['bats','ravens','portcullis','gear'].includes(kind)?'.webp':'.svg'))&&a.pointer==='none');
 assert.equal(await page.locator('.tb-expedition-graph>.tb210-world-particle').count(),2);
 if(motion==='reduce'){assert.equal(a.animation,'none');return;}
 assert.match(a.animation,/^tb210-world-/);
 await screenshot(label+'-a',{selector});await observeRealMotion(page,item,selector,a,kind);
 await screenshot(label+'-b',{selector});
}
async function maps(api){
 const {page,hero,phase,motion,screenshot,tap,dismiss}=api;
 await hero({classId:'assassin',branch:'bleed',level:75});await dismiss();
 phase('121/129 real passage mechanism and unavailable sibling');
 const gate=await open(api,{floor:11,find:'two-passages'}),target='[data-expedition-node="'+gate.target+'"]',other='[data-expedition-node="'+gate.other+'"]',animated='.tb210-world-mechanism[data-tb210-world-mechanism="available"]';
 // first actual available passage gets the bounded mechanism
 const actual=page.locator(target+' '+animated);await actual.waitFor();
 assert.equal(await page.locator(animated).count(),1);assert.equal(await page.locator(target).isEnabled(),true);assert.equal(await page.locator(other).isEnabled(),true);
 const cog=actual.locator('i').first(),a=await motionSnapshot(cog);assert.equal(a.pointer,'none');
 await screenshot('121-mechanism-a',{selector:target});
 if(motion==='reduce')assert.equal(a.animation,'none');else{assert.equal(a.animation,'tb210-world-cog');await observeRealMotion(page,cog,target+' '+animated+' > i:first-child',a,'gate cog');}
 await screenshot('121-mechanism-b',{selector:target});
 await screenshot('129-passage-before',{selector:other});await dismiss();await tap(target);
 await page.waitForFunction(id=>window.TowerboundExpeditionMap.getNode(window.TowerboundRework.state.characters[0].run.expeditionMap,id).status==='cleared',gate.target);
 const barrier=page.locator(other+' [data-tb210-world-barrier="locked"]');await barrier.waitFor();assert.equal(await page.locator(other).isEnabled(),false);
 assert.equal(await page.locator(target+' [data-tb210-world-barrier]').count(),0);assert.ok(await page.locator('[data-tb210-world-barrier]').count()<=2);
 assert.match(await barrier.evaluate(e=>getComputedStyle(e).backgroundImage),/barrier\.svg/);
 await screenshot('129-passage-after',{selector:other});
 phase('122–128 actual floor location atmosphere');
 for(const [floor,kind,label] of [[1,'ravens','122-ravens'],[1,'bats','122-bats'],[51,'ember','123-embers'],[171,'frost','124-frost'],[11,'web','125-web'],[41,'spores','126-spores'],[101,'water','127-water'],[56,'lava','128-lava']]){
  await open(api,{floor});await checkEffect(api,kind,label);
 }
}
const expeditionKinds=['passage','battle','elite','treasure','cache','rest','merchant','event:healing','event:trap','event:seal_portal','event:destroy_portal'];
const specialKinds=['altar','chest','wanderer','cache','healing','merchant','trial','champion','guardian','secret','secret_cache','secret_boss'];
async function expeditionThumbnails(api,kinds=expeditionKinds){
 const {page,hero,phase,motion,screenshot,tap,dismiss}=api;
 await hero({classId:'assassin',branch:'bleed',level:75});await dismiss();
 phase('130 actual revealed expedition miniatures');
 for(const type of kinds){
  const kind=type.replace('event:',''),entry=await open(api,{floor:13,find:type}),target='[data-expedition-node="'+entry.target+'"]',mini=page.locator(target+' [data-tb210-world-mini="'+kind+'"]');
  await mini.waitFor();assert.match(await mini.evaluate(e=>getComputedStyle(e).backgroundImage),new RegExp('mini-'+kind+'\\.webp'));assert.equal(await page.locator(target).isEnabled(),true);
  // Native touch for each actual noncombat offer; combat, passage and rest
  // retain their original route icons and are not forced into fake modals.
  await screenshot('130-mini-'+kind,{selector:target});
  if(['treasure','cache','merchant'].includes(type)||type.startsWith('event:')){
   await dismiss();await tap(target);
   const art=page.locator('.tb-map-event-overlay .tb-map-event-art[data-tb210-world-mini="'+kind+'"]');await art.waitFor();
   assert.match(await art.locator('img').getAttribute('src'),new RegExp('mini-'+kind+'\\.webp'));await screenshot('130-offer-'+kind,{selector:'.tb-map-event-modal'});
   await tap('.tb-map-event-overlay [data-expedition-node-action="leave"]');const proceed=page.locator('[data-expedition-node-action="continue"]');
   if(await proceed.isVisible())await tap('[data-expedition-node-action="continue"]');
   await page.waitForFunction(()=>!document.querySelector('.tb-map-event-overlay'));
  }
 }
}
async function specialThumbnails(api,kinds=specialKinds){
 const {page,hero,phase,screenshot,tap,dismiss}=api;
 await hero({classId:'assassin',branch:'bleed',level:75});await dismiss();
 phase('130 real special floor event thumbnails: '+kinds.join(','));
 // Disposable fixture preselects existing event IDs; opening the actual
 // special-event offer by touch executes the same production route.
 for(const type of kinds){
  console.log('P3_SPECIAL_ACTUAL_EVENT',type);
  await open(api,{floor:13,special:type});await dismiss();await tap('[data-action="map-floor-event"]');
  const art=page.locator('.tb-map-event-overlay .tb-map-event-art[data-tb210-world-mini="'+type+'"]');await art.waitFor();
  assert.match(await art.locator('img').getAttribute('src'),new RegExp('mini-'+type+'\\.webp'));await screenshot('130-special-'+type,{selector:'.tb-map-event-modal'});
  await tap('.tb-map-event-overlay [data-map-event-choice="'+(type==='wanderer'?'pay':'leave')+'"]');
  await page.waitForFunction(()=>!document.querySelector('.tb-map-event-overlay'));
 }
}
// Every group gets independent fresh native browser processes/contexts from
// runNative. WebKit no-preference accumulated ~23 map/modal remounts in the
// old combined thumbnail journey. Keep every real test, bound remounts per
// process, merge actual primary capture metadata (not synthetic images).
async function runScene(config){
 const out=process.env.TB_CAPTURE,prior=new Map();if(out&&fs.existsSync(out))for(const f of fs.readdirSync(out))if(/^captures-.*\.json$/.test(f))prior.set(f,JSON.parse(fs.readFileSync(path.join(out,f),'utf8')));
 try{await runNative(config);}finally{if(out&&fs.existsSync(out))for(const [f,old] of prior){const file=path.join(out,f),next=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):[];const all=new Map([...old,...next].map(x=>[x.file,x]));fs.writeFileSync(file,JSON.stringify([...all.values()],null,2));}}
}
(async()=>{
 const cases=casesFromEnv(),requested=process.env.TB_WORLD_SCENE||'all',webkit=(process.env.TB_BROWSER||'chromium')==='webkit';
 const groups={
  map:[maps],
  expedition:webkit?[api=>expeditionThumbnails(api,expeditionKinds.slice(0,6)),api=>expeditionThumbnails(api,expeditionKinds.slice(6))]:[expeditionThumbnails],
  special:[api=>specialThumbnails(api,specialKinds.slice(0,6)),api=>specialThumbnails(api,specialKinds.slice(6))]
 };
 groups.thumbnails=[...groups.expedition,...groups.special];groups.all=[...groups.map,...groups.thumbnails];
 assert.ok(Object.hasOwn(groups,requested),'invalid TB_WORLD_SCENE');
 const failures=[];
 for(let i=0;i<groups[requested].length;i++)try{await runScene({domain:'world-atmosphere',fixture:groups[requested][i],intercept,cases});}catch(error){failures.push({group:i,error:String(error)});console.error('P3_WORLD_GROUP_FAILURE',i,String(error));}
 assert.deepEqual(failures,[],'all independent real world journeys must pass');
})().catch(error=>{console.error(error);process.exitCode=1;});
