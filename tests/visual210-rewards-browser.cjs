'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {runNative,casesFromEnv}=require('./visual210-p2-native.cjs');
const scenes=process.env.TB_REWARD_SCENE?[process.env.TB_REWARD_SCENE]:['shop-forge','rare','legendary'];
assert.ok(scenes.every(s=>['shop-forge','rare','legendary'].includes(s)),'invalid reward scene');
const cases=casesFromEnv();
const intercept=({file})=>{
 if(path.basename(file)!=='rpg-rework-ui.js')return;
 const s=fs.readFileSync(file,'utf8'),marker='\n boot();\n';assert.equal(s.split(marker).length,2);
 // Test-only bridge: existing stage, card and render functions. Never forge an award.
 return s.replace(marker,'\n window.__rewardsQA={raw:()=>({c:live(),b:battle}),render,loadBattleEnemy};\n boot();\n');
};
const init=async page=>page.addInitScript(()=>{let n=2102026,low=false,k=0;Math.random=()=>{if(low)return .0001+(++k%500)/100000;n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};window.__rewardEntropy=value=>{low=!!value;k=0;};});
async function observe(page){
 await page.evaluate(()=>{window.__rewardFxSeen=[];new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes){if(n.nodeType!==1)continue;if(n.classList?.contains('tb210-rewards-fx')){const b=n.getBoundingClientRect();if(b.width>0&&b.height>0&&getComputedStyle(n).pointerEvents==='none')window.__rewardFxSeen.push(n.className);}else if(n.matches?.('.tb-dev-success-fx[data-operation="merge"]')){const gems=n.querySelectorAll('.tb-dev-fusion-stone'),b=n.getBoundingClientRect();if(gems.length!==5||!n.querySelector('.tb-dev-fusion-result img')||b.width<=0||b.height<=0||getComputedStyle(n).pointerEvents!=='none')continue;let previous='';const start=Date.now(),timer=setInterval(()=>{if(!n.isConnected||Date.now()-start>5000){clearInterval(timer);return;}const g=gems[0],style=getComputedStyle(g);if(!n.classList.contains('is-playing')||Number(style.opacity)<=0||style.transform==='none')return;if(previous&&previous!==style.transform){window.__rewardFxSeen.push('tb210-rewards-merge workshop-motion');clearInterval(timer);}previous=style.transform;},50);}}}).observe(document.body,{childList:true,subtree:true});});
}
async function receipt(page,kind,motion,before=0){
 if(motion==='reduce'){assert.equal(await page.evaluate(()=>window.__rewardFxSeen.length),before);return;}
 await page.waitForFunction(({kind,before})=>window.__rewardFxSeen.slice(before).some(x=>x.includes('tb210-rewards-'+kind)),{kind,before});
}
const seen=page=>page.evaluate(()=>window.__rewardFxSeen.length);
async function clearFx(page){await page.waitForFunction(()=>!document.querySelector('.tb210-rewards-fx,.tb-dev-success-fx'),null,{timeout:5500,polling:50});}
function aliasClip(source,target){
 if(!process.env.TB_CAPTURE)return;
 const a=path.join(process.env.TB_CAPTURE,'clips',source),b=path.join(process.env.TB_CAPTURE,'clips',target);
 assert.ok(fs.existsSync(path.join(a,'frames.json')),source+' actual compositor evidence');
 fs.cpSync(a,b,{recursive:true});const m=JSON.parse(fs.readFileSync(path.join(b,'frames.json'),'utf8'));m.label=target;m.sameActualEventAs=source;fs.writeFileSync(path.join(b,'frames.json'),JSON.stringify(m,null,2));
}
// Lira can enter on the map after the home-to-activity render; do not remove
// the dialog or choose a story reply. Close only its real reachable close action.
async function chestDiagnostic(page){return page.evaluate(()=>{
 const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {rect:[r.x,r.y,r.width,r.height],display:s.display,visibility:s.visibility,opacity:s.opacity,disabled:!!e.disabled,hit:String(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.className||'')};};
 const lira=document.querySelector('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden)');
 return {screen:document.querySelector('#tbRpg .tb-v2')?.dataset.screen,activity:document.querySelector('.tb-activity-screen')?.className||null,opener:rect(document.querySelector('[data-action="open-rewards"]')),claim:rect(document.querySelector('[data-action="claim-reward"]')),lira:rect(lira),close:rect(lira?.querySelector('.tb-lira-close')),next:rect(lira?.querySelector('.tb-lira-next'))};
});}
async function quietLira(page,dismiss){
 let closed=0,quietSince=0;const until=Date.now()+6500;
 while(Date.now()<until){
  await dismiss();
  const state=await page.evaluate(()=>{
   const popup=document.querySelector('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden)');
   if(!popup)return {active:false};
   const ps=getComputedStyle(popup),pr=popup.getBoundingClientRect();
   if(ps.display==='none'||ps.visibility==='hidden'||Number(ps.opacity)===0||!pr.width||!pr.height)return {active:false};
   for(const el of popup.querySelectorAll('.tb-lira-close,.tb-lira-next')){
    if(el.disabled)continue;const r=el.getBoundingClientRect();
    for(const fy of [.5,.3,.7])for(const fx of [.5,.3,.7]){
     const x=r.x+r.width*fx,y=r.y+r.height*fy,h=document.elementFromPoint(x,y);
     if(x>0&&y>0&&x<innerWidth&&y<innerHeight&&h&&el.contains(h))return {active:true,point:{x,y}};
    }
   }
   return {active:true};
  });
  if(!state.active){if(!quietSince)quietSince=Date.now();if(Date.now()-quietSince>=320)return closed;await page.waitForTimeout(80);continue;}
  quietSince=0;
  if(state.point){await page.touchscreen.tap(state.point.x,state.point.y);closed++;await page.waitForTimeout(150);}
  else await page.waitForTimeout(100);
 }
 throw Error('Lira could not be truly dismissed before chest '+JSON.stringify(await chestDiagnostic(page)));
}
async function openChestActivity(page,tap,dismiss){
 const claim=page.locator('[data-action="claim-reward"]');
 for(let attempt=0;attempt<3;attempt++){
  await quietLira(page,dismiss);
  if(await claim.isVisible())return;
  // Retry navigation only while the real home opener is still present, never
  // replay a successful chest claim or bypass the UI with a programmatic route.
  const opener=page.locator('[data-action="open-rewards"]');
  if(!await opener.isVisible())throw Error('Reward activity route missing '+JSON.stringify(await chestDiagnostic(page)));
  try{await tap('[data-action="open-rewards"]');}catch(error){const info=await chestDiagnostic(page);if(!info.lira||!info.lira.rect[2])throw error;console.log('P2_CHEST_OPEN_LATE_LIRA',JSON.stringify(info));}
  await claim.waitFor({state:'visible',timeout:2000}).catch(()=>{});
  await quietLira(page,dismiss);
  if(await claim.isVisible())return;
  console.log('P2_CHEST_OPEN_RETRY',attempt+1,JSON.stringify(await chestDiagnostic(page)));
 }
 throw Error('Actual reward activity did not open '+JSON.stringify(await chestDiagnostic(page)));
}
// The item sheet restores nested scroll on two subsequent frames after every
// render. On short animated viewports an immediate second touch may land before
// that restore settles. Wait for the actual preview receipt, not just dispatch.
async function previewGem(page,tap){
 const selector='.tb-item-detail-sheet [data-stone-preview="qa-reward-gem"]',choice='.tb-item-detail-sheet [data-stone-choice="qa-reward-gem"]';
 const snapshot=()=>page.evaluate(()=>{
  const sheet=document.querySelector('.tb-item-detail-sheet'),c=window.TowerboundRework.state.characters[0];
  return {sheet:!!sheet,scroll:sheet?.scrollTop,previews:Array.from(sheet?.querySelectorAll('[data-stone-preview]')||[],e=>({id:e.dataset.stonePreview,pressed:e.getAttribute('aria-pressed')})),choice:Array.from(sheet?.querySelectorAll('[data-stone-choice]')||[],e=>({id:e.dataset.stoneChoice,disabled:e.disabled})),gem:!!c.bag.find(x=>x.id==='qa-reward-gem'),installed:c.gear[0].installedGems.length};
 });
 for(let attempt=0;attempt<3;attempt++){
  // Restore scroll callbacks are nested rAFs, so allow three real frames.
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
  if(await page.locator(choice).isVisible())break;
  const state=await snapshot();
  assert.ok(state.sheet&&state.gem&&state.installed===0&&state.previews.some(x=>x.id==='qa-reward-gem'),'Real preview inaccessible '+JSON.stringify(state));
  await tap(selector);
  try{await page.locator(choice).waitFor({state:'visible',timeout:1500});break;}catch(error){console.log('P2_GEM_PREVIEW_RETRY',attempt+1,JSON.stringify(await snapshot()));}
 }
 const state=await snapshot();
 assert.ok(state.previews.some(x=>x.id==='qa-reward-gem'&&x.pressed==='true')&&state.choice.some(x=>x.id==='qa-reward-gem'&&!x.disabled),'Actual preview did not select eligible gem '+JSON.stringify(state));
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
}
async function shopForge(api){
 const {page,hero,tap,dock,dismiss,phase,motion,screenshot,clip,evidence}=api;
 await hero({classId:'assassin',branch:'bleed',level:25});await dismiss();await observe(page);
 phase('daily chest receipt');
 await openChestActivity(page,tap,dismiss);
 await screenshot('71-chest-before',{selector:'[data-action="claim-reward"]'});await quietLira(page,dismiss);
 const openBefore=await page.evaluate(()=>window.TowerboundRework.dailyChestSnapshot(window.TowerboundRework.state.characters[0].id));
 assert.equal(openBefore.available,true);
 const beforeChest=await seen(page),stopChest=await clip('71-chest',{tail:1100});
 // A late Lira overlay can intercept exactly between hit-test and touch.
 // The real engine's available flag prevents ever repeating a successful claim.
 const available=()=>page.evaluate(()=>window.TowerboundRework.dailyChestSnapshot(window.TowerboundRework.state.characters[0].id).available);
 let done=false;
 for(let attempt=0;attempt<2;attempt++){
  await quietLira(page,dismiss);
  if(!await available()){done=true;break;}
  if(!await page.locator('[data-action="claim-reward"]').isVisible())throw Error('Chest claim vanished before receipt '+JSON.stringify(await chestDiagnostic(page)));
  await tap('[data-action="claim-reward"]').catch(async error=>{const info=await chestDiagnostic(page);if(!info.lira||!info.lira.rect[2])throw error;console.log('P2_CHEST_LATE_LIRA',JSON.stringify(info));});
  try{await page.waitForFunction(()=>!window.TowerboundRework.dailyChestSnapshot(window.TowerboundRework.state.characters[0].id).available,null,{timeout:2000});done=true;break;}
  catch(error){const info=await chestDiagnostic(page);if(!info.lira||!info.lira.rect[2])throw Error('Real chest touch did not produce receipt '+JSON.stringify(info));console.log('P2_CHEST_LATE_LIRA',JSON.stringify(info));}
 }
 assert.ok(done,'daily chest actual receipt missing '+JSON.stringify(await chestDiagnostic(page)));
 await receipt(page,'chest',motion,beforeChest);await stopChest();await clearFx(page);
 assert.equal(await page.evaluate(()=>window.TowerboundRework.dailyChestSnapshot(window.TowerboundRework.state.characters[0].id).available),false);
 // Actual store purchase, seed local means only existing price/eligibility applies.
 phase('shop shelves, categories, all twelve active flasks');
 await page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters[0];c.silver=10000;window.TowerboundReworkUI.showMap();});await dismiss();await dock('shop');
 const panel=page.locator('.tb-shop-panel');await panel.waitFor();
 await screenshot('73-shop-shelves',{selector:'.tb-shop-group-heading'});
 for(const cat of ['all','heal','xp','drop','trip']){
  await quietLira(page,dismiss);await tap('[data-shop-tab="'+cat+'"]');await page.locator('[data-shop-tab="'+cat+'"][aria-selected="true"]').waitFor();
  assert.match(await panel.evaluate(e=>getComputedStyle(e).backgroundImage),/asset-polish\/events\/merchant\.webp/);assert.equal(await page.locator('[data-shop-tab="'+cat+'"]').getAttribute('aria-selected'),'true','actual category selected');
  await screenshot('74-category-'+cat,{selector:'.tb-shop-panel'});
  if(['heal','xp','drop'].includes(cat)){
   const icons=await page.locator('.tb-shop-item .tb210-potion-art').evaluateAll(es=>es.map(e=>e.getAttribute('src')));
   assert.equal(icons.length,2);assert.ok(icons.every(x=>x.includes('potion-'+cat+'-')));
   await screenshot('75-potions-'+cat,{selector:'.tb-shop-item'});
  }
 }
 await tap('[data-shop-tab="heal"]');
 const before=await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return {silver:c.silver,quantity:c.bag.filter(x=>x.type==='healing_potion'&&Number(x.healFraction)===.1).reduce((a,x)=>a+Number(x.quantity||1),0)}});
 const price=await page.evaluate(()=>window.TowerboundRework.balance?.economy?.silver_store?.heal_10||20);
 const old=await seen(page);await tap('[data-shop-buy="heal_10"]');await page.waitForFunction(s=>window.TowerboundRework.state.characters[0].silver===s, before.silver-price);
 const after=await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return{silver:c.silver,quantity:c.bag.filter(x=>x.type==='healing_potion'&&Number(x.healFraction)===.1).reduce((a,x)=>a+Number(x.quantity||1),0)}});
 assert.equal(after.quantity,before.quantity+1);await receipt(page,'purchase',motion,old);await clearFx(page);
 await tap('[data-shop-currency="diamond"]');
 for(const cat of ['heal','xp','drop','forge']){
  await quietLira(page,dismiss);await tap('[data-shop-tab="'+cat+'"]');await page.locator('[data-shop-tab="'+cat+'"][aria-selected="true"]').waitFor();
  assert.match(await panel.evaluate(e=>getComputedStyle(e).backgroundImage),/asset-polish\/events\/merchant\.webp/);assert.equal(await page.locator('[data-shop-tab="'+cat+'"]').getAttribute('aria-selected'),'true','actual category selected');
  if(cat==='forge')await screenshot('74-category-forge',{selector:'.tb-shop-panel'});
  else{const icons=await page.locator('.tb-shop-item .tb210-potion-art').evaluateAll(es=>es.map(e=>e.getAttribute('src')));assert.equal(icons.length,2);assert.ok(icons.every(x=>x.includes('potion-'+cat+'-')));await screenshot('75-potions-'+cat+'-diamond',{selector:'.tb-shop-item'});}
 }
 await tap('[data-shop-close]');
 phase('living forge and real gem merge/insert');
 await page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters[0],type={id:'assassin.bleed.weapon',class_id:'assassin',branch_id:'bleed',slot:'weapon',name:'Кровавый клинок · камень оружия',attack_per_level:1.6,defense_per_level:.15,crit_per_level:.002};c.gear[0]={id:'qa-reward-weapon',type:'equipment',classId:'assassin',slot:'weapon',rarity:'Редкая',itemLevel:25,stats:{attack:20,health:40,defense:10},refine:0,socketsAvailable:1,installedGems:[]};c.bag.push({id:'qa-reward-merge',type:'enhancement_stone',level:1,quantity:5,stoneType:structuredClone(type)},{id:'qa-reward-gem',type:'enhancement_stone',level:2,quantity:1,stoneType:structuredClone(type)});window.TowerboundReworkUI.showMap();});
 await dismiss();await dock('profile');await tap('.tb-sheet-tabs button[data-tab="craft"]');
 const forge=page.locator('.tb-dev-workshop');await forge.waitFor();assert.match(await forge.evaluate(e=>getComputedStyle(e).backgroundImage),/forge-workshop-wide\.jpg/);await tap('[data-action="development-mode"][data-mode="merge"]');await page.locator('.tb-dev-scene [data-merge="qa-reward-merge"]:not([disabled])').waitFor();await screenshot('77-forge',{selector:'.tb-dev-scene'});
 const beforeMerge=await seen(page),mergeClip=await clip('78-gem-merge',{tail:1100});await tap('[data-merge="qa-reward-merge"]');
 await page.waitForFunction(()=>!window.TowerboundRework.state.characters[0].bag.some(x=>x.id==='qa-reward-merge'));
 assert.ok(await page.evaluate(()=>window.TowerboundRework.state.characters[0].bag.some(x=>x.type==='enhancement_stone'&&x.level===2&&x.id!=='qa-reward-gem')));
 await receipt(page,'merge',motion,beforeMerge);await mergeClip();await clearFx(page);
 await tap('.tb-sheet-tabs button[data-tab="gear"]');await tap('.tb-paper-slot[data-slot-index="0"]');await page.locator('.tb-forge-picker[open]').waitFor();await tap('.tb-forge-picker [data-item-select="qa-reward-weapon"]');
 const preInsert=await seen(page);
 await tap('.tb-item-detail-sheet [data-stone-picker="qa-reward-weapon"]');await previewGem(page,tap);
 await page.waitForTimeout(150);assert.equal(await seen(page),preInsert,'preview never emits an accepted effect');
 const insertClip=await clip('78-gem-insert',{tail:1100});await tap('.tb-item-detail-sheet [data-stone-choice="qa-reward-gem"]');
 await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].gear[0].installedGems.length===1);
 assert.ok(await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return c.gear[0].installedGems[0].stoneId==='qa-reward-gem'&&!c.bag.some(x=>x.id==='qa-reward-gem');}));
 await receipt(page,'insert',motion,preInsert);await insertClip();await clearFx(page);
}
async function battle(api,rarity){
 const {page,hero,tap,dismiss,phase,motion,screenshot,clip,evidence}=api;
 const stage=rarity==='legendary'?151:22;
 await hero({classId:'assassin',branch:'bleed',level:50});
 // Fresh actual hero has a class greeting queued by Lira's delayed map scan.
 // Wait for it on the map rather than letting it cover the first real reward.
 const greeting=page.locator('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden)');
 // Class greetings are conditional, not a prerequisite for loot. Observe and dismiss actual ordinary UI if present.
 await quietLira(page,dismiss);
 await page.waitForFunction(()=>!document.querySelector('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden)'));
 phase('real '+rarity+' battle reward');
 await page.evaluate(({stage,rarity})=>{
  const q=window.TowerboundBalanceQA,E=q.engine(),c=E.state.characters[0];
  c.progress.highestEver=rarity==='legendary'?stage:stage-1;c.progress.currentStage=stage;c.run.active=true;c.run.stage=null;c.run.expeditionMap=null;
  // A genuine one-enemy expedition encounter (engine API, not fabricated loot).
  E.beginStage(c.id,stage);E.setExpeditionEncounter(c.id,rarity==='legendary'?'elite':'normal',true,false);
  q.startStage(stage);const {b}=window.__rewardsQA.raw();if(!b)throw Error('real arena unavailable');
  for(const e of b.enemies){e.hp=1;e.shield=0;}
  window.__rewardsQA.loadBattleEnemy(b.enemies[0].index);
  c.hand=[{...structuredClone(q.cardDatabase().strike),instanceId:'qa-reward-hit'}];c.currentEnergy=3;
  window.__rewardsQA.render();
  // Test-only controlled entropy: ordinary real elite 0.6% legendary roll is exercised
  // on its winning branch, with no change to drop tables or created-item rarity.
  if(rarity==='legendary')window.__rewardEntropy(true);
 },{stage,rarity});
 await page.locator('#cardHand [data-card-play="0"]').waitFor();
 await quietLira(page,dismiss);
 const before=await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return{xp:c.xp,ids:[...c.bag,...c.gear.filter(Boolean)].map(x=>x.id)}});
 const name=rarity==='rare'?'76-rare-item':'72-legendary',stop=await clip(name,{tail:rarity==='rare'?2700:1200});
 await tap('#cardHand [data-card-play="0"]');
 await page.locator('.tb-victory-overlay .tb-victory-modal').waitFor({timeout:12000});
 assert.equal(await page.locator('#tbGlobalBottomNav').isVisible(),false,'underlying navigation must not intercept actual modal receipt');
 await page.evaluate(()=>window.__rewardEntropy(false));
 const row=page.locator('.tb-victory-loot [data-v210-loot-rarity="'+rarity+'"]');await row.first().waitFor();
 // A modal behind another visible dialog is not evidence. The real greeting
 // should have been closed before battle; close an ordinary late one only
 // through its actual available control, and never silently accept obscuring.
 const lateGreeting=await greeting.isVisible();
 if(lateGreeting){
  await quietLira(page,dismiss);
  assert.ok(!evidence,'late actual Lira popup made the running compositor reward evidence unreadable');
 }
 await page.waitForFunction(()=>!document.querySelector('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden)'));
 const after=await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return{xp:c.xp,items:[...c.bag,...c.gear.filter(Boolean)].map(x=>({id:x.id,rarity:x.rarity,type:x.type}))}});
 const ru=rarity==='rare'?'Редкая':'Легендарная';assert.ok(after.items.some(x=>x.rarity===ru&&x.type==='equipment'&&!before.ids.includes(x.id)),'actual engine item was awarded');
 const xp=page.locator('[data-v210-xp="true"]>b');assert.equal(Number((await xp.innerText()).replace('+','')),after.xp-before.xp);assert.ok(after.xp>before.xp);
 assert.equal(await xp.evaluate(e=>getComputedStyle(e).animationName),motion==='reduce'?'none':'tb210-xp-receipt');
 if(rarity==='rare')assert.equal(await row.first().locator('.tb210-loot-art').evaluate(e=>getComputedStyle(e).animationName),motion==='reduce'?'none':'tb210-rare-tilt');
 else{
  assert.equal(await page.locator('.tb-victory-loot-title').evaluate(e=>getComputedStyle(e).animationName),motion==='reduce'?'none':'tb210-legend-reveal');
  const rows=await page.locator('.tb-victory-loot [data-v210-loot-rarity]').evaluateAll(es=>es.map(e=>({rarity:e.dataset.v210LootRarity,name:getComputedStyle(e).animationName,delay:getComputedStyle(e).animationDelay,opacity:getComputedStyle(e).opacity})));
  assert.ok(rows.length>=2,'actual elite reward includes multiple real rows');if(motion!=='reduce'){assert.ok(rows.every(x=>x.name==='tb210-reward-row'),'actual animation ownership '+JSON.stringify(rows));assert.ok(new Set(rows.map(x=>x.delay)).size>1,'actual distinct stagger '+JSON.stringify(rows));}else assert.ok(rows.every(x=>x.name==='none'&&Number(x.opacity)===1),'all settled reduced-motion rows visible '+JSON.stringify(rows));
 }
 if(evidence){
  // Native hit test on both displayed receipts, not merely DOM presence.
  await page.waitForFunction(rarity=>['[data-v210-xp="true"]>b','.tb-victory-loot [data-v210-loot-rarity="'+rarity+'"]'].every(s=>{
   const el=document.querySelector(s);if(!el)return false;const r=el.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
   return r.width>0&&r.height>0&&r.y>=0&&r.bottom<=innerHeight&&h?.closest('.tb-victory-modal')===el.closest('.tb-victory-modal')&&Number(getComputedStyle(el).opacity)>.3;
  }),rarity,{timeout:4000});
 }
 await screenshot(name,{selector:'.tb-victory-modal'});await stop();
 assert.equal(await greeting.isVisible(),false,'victory recording contains no remaining actual Lira overlay');
 if(evidence&&rarity==='legendary'){aliasClip('72-legendary','79-reward-sequence');aliasClip('72-legendary','80-xp');}
 // Reward was committed. A level-up overlay may arrive on top of the
 // victory panel, so dismiss only genuine ordinary UI with native touch,
 // and center the real Continue within its own scrollable modal.
 const finish=page.locator('.tb-victory-overlay [data-victory-continue]');
 const continueDiagnostic=()=>page.evaluate(()=>{
  const e=document.querySelector('.tb-victory-overlay [data-victory-continue]');if(!e)return null;
  const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  const hit=h?.closest('button,[role="button"]')||h,m=e.closest('.tb-victory-modal');
  return {rect:[r.x,r.y,r.width,r.height],hit:{tag:hit?.tagName,cls:String(hit?.className||''),action:hit?.dataset?.action,levelup:!!hit?.closest('.tb-levelup-burst'),lira:!!hit?.closest('.tb-lira-pop'),victory:!!hit?.closest('.tb-victory-overlay')},scroll:[m?.scrollTop,m?.scrollHeight,m?.clientHeight]};
 });
 for(let attempt=0;attempt<3&&await finish.isVisible();attempt++){
  await dismiss();
  if(!await finish.isVisible())break;
  await finish.evaluate(async e=>{e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);});
  try{await tap('.tb-victory-overlay [data-victory-continue]');await page.locator('.tb-victory-overlay').waitFor({state:'detached',timeout:2000});break;}
  catch(error){const state=await continueDiagnostic();console.log('P2_VICTORY_CONTINUE_DIAGNOSTIC',JSON.stringify(state));if(!state||(!state.hit.levelup&&!state.hit.lira))throw error;}
 }
 assert.equal(await page.locator('.tb-victory-overlay').count(),0,'actual reward Continue '+JSON.stringify(await continueDiagnostic()));
}
(async()=>{const failures=[];
 for(const scene of scenes){
  const out=process.env.TB_CAPTURE,prev=new Map();if(out&&fs.existsSync(out))for(const f of fs.readdirSync(out))if(/^captures-.*\.json$/.test(f))prev.set(f,JSON.parse(fs.readFileSync(path.join(out,f),'utf8')));
  try{await runNative({domain:'rewards',cases,seed:0,init,intercept,fixture:scene==='shop-forge'?shopForge:api=>battle(api,scene)});}
  catch(e){failures.push(scene+': '+String(e));console.error('REWARD_SCENE_FAILURE',scene,String(e));}
  finally{if(out&&fs.existsSync(out))for(const [f,old] of prev){const file=path.join(out,f),next=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):[];const map=new Map([...old,...next].map(x=>[x.file,x]));fs.writeFileSync(file,JSON.stringify([...map.values()],null,2));}}
 }
 assert.deepEqual(failures,[],'all independent actual reward journeys must pass');
})().catch(e=>{console.error(e);process.exitCode=1;});
