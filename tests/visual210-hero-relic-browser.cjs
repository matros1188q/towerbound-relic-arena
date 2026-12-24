'use strict';
// Native device gesture fixture: actual hero/profile, accepted equip/relic/craft
// actions, actual set receipts and native existing item selection delegation.
const assert=require('node:assert/strict');
const {runNative,stableProbe}=require('./visual210-p2-native.cjs');
const scope='#tbRpg .tb-v2[data-screen="profile"]',sheet=scope+' .tb-item-detail-sheet';
const state=page=>page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters[0];return JSON.parse(JSON.stringify({gear:c.gear,bag:c.bag,relics:c.relics,silver:c.silver,set:e.getSetBonuses(c.id)}))});
runNative({domain:'hero-relic',fixture:async({page,point:rawPoint,dock,dismiss,hero,screenshot,clip,phase,motion})=>{
 const ordinary='.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden),.tb-polish-backdrop.tb-levelup-burst,.tb-level-up-modal';
 const diag=()=>page.evaluate(()=>({screen:document.querySelector('#tbRpg .tb-v2')?.dataset.screen,tab:document.querySelector('.tb-sheet-subnav [aria-current="page"]')?.dataset.tab,detail:document.querySelector('.tb-item-detail-sheet h3')?.textContent,pop:[...document.querySelectorAll('.tb-lira-pop,.tb-levelup-burst')].map(e=>({cls:e.className,hidden:e.getAttribute('aria-hidden'),visibility:getComputedStyle(e).visibility}))}));
 const quiet=async()=>{for(let i=0;i<12;i++){await dismiss();if(!await page.locator(ordinary).filter({visible:true}).count()){await page.waitForTimeout(120);if(!await page.locator(ordinary).filter({visible:true}).count())return}await page.waitForTimeout(90)}throw Error('ordinary dialog persisted '+JSON.stringify(await diag()))};
 const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
 // Existing renderWithScrollSave restores nested scrollport positions in two
 // RAFs. Center actual scrollable ancestors only if the target is not hit.
 const tap=async(s,opts={})=>{
  let failure=null;
  for(let i=0;i<4;i++){
   await quiet();await frames();
   const loc=page.locator(s).filter({visible:true}).nth(opts.index||0);await loc.waitFor({timeout:4000});
   const before=await loc.evaluate(stableProbe,opts.vertical??.5).catch(()=>null);
   let moved=[];
   if(!before?.point){
    moved=await loc.evaluate(el=>{
     const host=el.closest('.tb-v2[data-screen="profile"]'),sheet=el.closest('.tb-item-detail-sheet'),dock=document.querySelector('#tbGlobalBottomNav')?.getBoundingClientRect(),limit=sheet?innerHeight:Math.min(innerHeight,dock?.top||innerHeight);const changes=[];
     for(let p=el.parentElement;p;p=p.parentElement){
      const css=getComputedStyle(p),max=p.scrollHeight-p.clientHeight,before=p.scrollTop;if(max>1&&['auto','scroll'].includes(css.overflowY)){
       const q=p.getBoundingClientRect(),r=el.getBoundingClientRect(),top=Math.max(0,q.top),bottom=Math.min(limit,q.bottom);
       // Never scroll a modal that is itself outside the viewport. A
       // scrolling-ancestor containment regression must remain a failure.
       if(bottom<=top+4){changes.push({node:p.id||String(p.className),rect:[q.y,q.bottom],offscreen:true,target:r.y});continue;}
       const center=(bottom+top)/2;
       p.scrollTop=Math.max(0,Math.min(max,before+r.y+r.height/2-center));changes.push({node:p.id||String(p.className),before,after:p.scrollTop,rect:[q.y,q.bottom],target:el.getBoundingClientRect().y});
      }
      if(p===host||p===sheet)break;
     }return changes;
    }).catch(()=>[]);
    await frames();
   }
   let hit;try{hit=await rawPoint(s,{...opts,scroll:false,timeout:3500});}catch(err){failure=String(err);console.log('P3_HERO_REACH_RETRY',i+1,JSON.stringify({s,before,moved,error:failure,diagnostic:await diag()}));continue;}
   // Point acquisition is the only internally retried step. A dispatched
   // native touch is never implicitly retried after a protocol error.
   await page.touchscreen.tap(hit.point.x,hit.point.y);return;
  }
  throw Error('real profile touch unreachable '+s+' '+failure+' '+JSON.stringify(await diag()));
 };
 const tab=async(name,sub=false)=>{const select=scope+(sub?' .tb-sheet-subnav':' .tb-sheet-tabs')+' [data-tab="'+name+'"]',active=select+'[aria-current="page"]';for(let i=0;i<3;i++){await quiet();if(await page.locator(active).count())return;await tap(select);await frames();if(await page.locator(active).count())return}throw Error('real tab failed '+name+' '+JSON.stringify(await diag()))};
 const closeDetail=async()=>{const close=sheet+' .tb-item-detail-close';for(let i=0;i<3&&await page.locator(close).isVisible();i++){await tap(close);await frames();}assert.equal(await page.locator(sheet).filter({visible:true}).count(),0,'real item detail closes before next tab');};
 const openItem=async(button,id)=>{const selected=sheet+' [data-refine-item="'+id+'"]';for(let i=0;i<3;i++){if(await page.locator(selected).count())return;if(await page.locator(sheet).filter({visible:true}).count())await closeDetail();await tap(button);await frames();try{await page.locator(selected).waitFor({timeout:1000});return}catch(err){if(await page.locator(sheet).filter({visible:true}).count())throw Error('wrong real selected item '+JSON.stringify(await diag()))}}throw Error('item compare did not open '+id+' '+JSON.stringify(await diag()))};
 const equipped=async()=>page.evaluate(()=>window.TowerboundRework.state.characters[0].gear[8]?.id==='v3-set-belt');
 phase('131–134 actual hero branch identity and emblem');await hero({classId:'assassin',branch:'poison',level:25});await quiet();
 const stopEmblem=await clip('132-class-emblem',{tail:800});await dock('profile');await page.locator(scope+' .tb-home-profile-copy[data-tbv2131-branch="poison"] b[data-tbv2132-emblem="assassin"]').waitFor();
 const identity=await page.locator(scope+' .tb-home-profile-copy').evaluate(el=>{const name=el.querySelector('b[data-tbv2132-emblem]'),sub=el.querySelector('.tb-home-sub');return{branch:el.dataset.tbv2131Branch,color:getComputedStyle(el).getPropertyValue('--tbv2131-color').trim(),labelColor:getComputedStyle(sub).color,emblem:getComputedStyle(name,'::before').content,emblemAnimation:getComputedStyle(name,'::before').animationName}});
 assert.equal(identity.branch,'poison');assert.equal(identity.color,'#6ece80');assert.equal(identity.labelColor,'rgb(110, 206, 128)');assert.equal(identity.emblem,'none');assert.equal(identity.emblemAnimation,'none');
 await screenshot('132-class-emblem-a',{selector:scope+' .tb-home-profile-copy b[data-tbv2132-emblem]'});await page.waitForTimeout(650);await screenshot('132-class-emblem-b',{selector:scope+' .tb-home-profile-copy b[data-tbv2132-emblem]'});await stopEmblem();
 await screenshot('131-branch-accents',{selector:scope+' .tb-home-profile-copy[data-tbv2131-branch]'});
 const avatar=await page.locator(scope+' .tb-home-avatar[data-tbv2133-portrait="assassin"]').evaluate(async el=>{const im=new Image();im.src='./assets/ui/stats-ref/avatar-ring.png';await im.decode();return{background:getComputedStyle(el).backgroundImage,asset:im.naturalWidth,hero:el.querySelector('img')?.getAttribute('src')}});assert.match(avatar.background,/stats-ref\/avatar-ring\.png/);assert.ok(avatar.asset>0&&avatar.hero);await screenshot('133-portrait-background',{selector:scope+' .tb-home-avatar'});
 const medal=page.locator(scope+' .tb-hs-class-copy .tbv2134-medal[data-tbv2134-branch="poison"]');await medal.waitFor();assert.match(await medal.evaluate(el=>getComputedStyle(el).backgroundImage),/medal-assassin-poison.webp/);await screenshot('134-specialization-medal',{selector:scope+' .tb-hs-class-copy'});
 // Test-only owned gear/currency/material setup. The ninth set piece, relic
 // ownership and crafted stone are subsequently earned by genuine UI actions.
 await page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters[0],slots=['weapon','chest','head','boots','hands','amulet','offhand','ring','belt'],names=['Клинок','Нагрудник','Шлем','Сапоги','Перчатки','Амулет','Щит','Кольцо','Пояс'];const item=(slot,ix)=>({id:'v3-set-'+slot,name:names[ix]+' тени',type:'equipment',classId:'assassin',branchId:'poison',rarity:'Богоподобная',slot,itemLevel:25,refine:ix===0?6:0,socketsAvailable:1,installedGems:[],stats:{attack:20,health:40,defense:10}});
 c.gear=slots.slice(0,8).map(item);c.gear.push(null);c.bag.push(item('belt',8),{id:'v3-core',type:'craft_material',quantity:40},{id:'v3-refine',type:'refine_stone',quantity:5},{id:'v3-chisel',type:'chisel',quantity:2});c.silver=Math.max(1000,c.silver);
 });
 phase('135 real equipped weapon magical trace');await tab('gear');
 const trace=page.locator(scope+' .tb-paper-slot[data-slot-index="0"][data-tbv2135-weapon="1"]>.tbv2135-trace');await trace.waitFor();assert.equal(await page.locator(scope+' .tb-paper-slot[data-tbv2135-weapon="1"]').count(),1);
 const t=await trace.evaluate(e=>({bg:getComputedStyle(e).backgroundImage,border:getComputedStyle(e).borderTopWidth,animation:getComputedStyle(e).animationName,pointer:getComputedStyle(e).pointerEvents}));assert.equal(t.bg,'none','weapon accent does not cover item art');assert.equal(t.border,'1px');assert.equal(t.animation,motion==='reduce'?'none':'tbv2135-weapon-trace');assert.equal(t.pointer,'none');const endTrace=await clip('135-weapon-trace',{tail:1350});await screenshot('135-weapon-trace',{selector:scope+' .tb-paper-slot[data-slot-index="0"]'});await page.waitForTimeout(1150);await endTrace();
 phase('138–139 true set completion and six active effects');const pre=await state(page);assert.equal(pre.set.complete,false);assert.equal(pre.set.pieces,8);assert.equal(await page.locator(scope+' .tb-paper-slot[data-tbv2138-set="piece"]').count(),8);assert.equal(await page.locator(scope+' .tb-paper-slot[data-tbv2138-set="complete"]').count(),0);assert.equal(await page.locator(scope+' .tbv2139-effect').count(),0);
 const beltButton=scope+' .tb-equipment-choice [data-item-select="v3-set-belt"]',equipButton=sheet+' [data-equip="v3-set-belt"]';
 for(let attempt=0;attempt<3&&!await equipped();attempt++){
  // Retry only while the exact same actual item remains in the bag.
  const initial=await state(page);assert.equal(initial.gear[8],null);assert.equal(initial.bag.filter(i=>i.id==='v3-set-belt').length,1);
  await openItem(beltButton,'v3-set-belt');await tap(equipButton);await frames();
  try{await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].gear[8]?.id==='v3-set-belt',null,{timeout:1400});}catch(err){console.log('P3_EQUIP_RECEIPT_RETRY',attempt+1,JSON.stringify({diagnostic:await diag(),gear:(await state(page)).gear.map(i=>i?.id)}));}
 }
 assert.ok(await equipped(),'real ninth gear item not equipped '+JSON.stringify(await diag()));await closeDetail();await frames();
 const after=await state(page);assert.equal(after.set.complete,true);assert.equal(after.set.pieces,9);assert.equal(after.set.rarity,'Богоподобная');assert.equal(after.gear[0].refine,6,'existing refinement level untouched');assert.equal(after.bag.filter(i=>i.id==='v3-set-belt').length,0,'actual ninth bag item transferred exactly once');
 await page.waitForFunction(()=>document.querySelectorAll('#tbRpg .tb-paper-slot[data-tbv2138-set="complete"]').length===9);
 // Prove phase2 refinement still present, not overwritten by the new clasp.
 const rim=await page.locator(scope+' .tb-paper-slot[data-slot-index="0"]').evaluate(el=>({band:el.dataset.tbv210Refine,refine:el.dataset.refineGlow,clasp:!!el.querySelector('.tbv2138-clasp'),shadow:getComputedStyle(el).boxShadow,frame:getComputedStyle(el.querySelector('.tbv210-gear-frame')).backgroundImage}));assert.equal(rim.band,'deep-blue');assert.equal(rim.refine,'dark-blue');assert.equal(rim.clasp,false);assert.equal(rim.frame,'none');assert.match(rim.shadow,/rgb\(68, 101, 245\)/);const seal=await page.locator('.tb-equipment-set-panel.is-complete>header h3').evaluate(e=>getComputedStyle(e,'::before').backgroundImage);assert.match(seal,/seal.webp/);
 await screenshot('138-set-frames',{selector:scope+' .tb-paper-slot[data-tbv2138-set="complete"]'});
 const icons=await page.locator(scope+' .tb-equipment-set-active-bonuses .tbv2139-effect').evaluateAll(nodes=>nodes.map(e=>({key:e.dataset.tbv2139Effect,art:getComputedStyle(e).backgroundImage})));
 assert.deepEqual(icons.map(e=>e.key),after.set.bonuses.map(b=>b.key));assert.ok(icons.every(e=>e.art.includes('effect-'+e.key+'.webp')));await screenshot('139-set-effects',{selector:scope+' .tb-equipment-set-active-bonuses'});
 phase('140 native actual item pages; no gear/bag changes');await openItem(scope+' .tb-paper-slot[data-item-select="v3-set-weapon"]','v3-set-weapon');const beforePages=await state(page);const next=page.locator(sheet+' .tbv2140-pages [data-tbv2140-page="next"]');await next.waitFor();assert.equal(await next.getAttribute('data-item-select'),'v3-set-chest');assert.equal(await page.locator(sheet+' .tbv2140-pages [data-tbv2140-page="prev"]').isDisabled(),true);
 const selectPage=async(direction,from,to)=>{const button=sheet+' .tbv2140-pages [data-tbv2140-page="'+direction+'"]',chosen=sheet+' [data-refine-item="'+to+'"]',old=sheet+' [data-refine-item="'+from+'"]';await frames();for(let i=0;i<3;i++){if(await page.locator(chosen).count())break;assert.equal(await page.locator(old).count(),1,'real previous item still selected');assert.equal(await page.locator(button).getAttribute('data-item-select'),to);await tap(button);try{await page.locator(chosen).waitFor({timeout:900});break}catch(err){if(!await page.locator(old).count())throw err;await frames()}}await page.locator(chosen).waitFor({timeout:4000});await page.locator(sheet+'[data-tbv2140-turn="'+direction+'"] [data-refine-item="'+to+'"]').waitFor({timeout:4000})};
 const endPage=await clip('140-item-page',{tail:600});await selectPage('next','v3-set-weapon','v3-set-chest');assert.equal(await page.locator(sheet+' .tb-item-detail-art').evaluate(e=>getComputedStyle(e).animationName),motion==='reduce'?'none':'tbv2140-page-next');
 await screenshot('140-item-page-a',{selector:sheet+' .tbv2140-pages'});await page.waitForTimeout(360);await screenshot('140-item-page-b',{selector:sheet+' .tbv2140-pages'});await endPage();assert.deepEqual(await state(page),beforePages,'native selection only changes UI');
 await selectPage('prev','v3-set-chest','v3-set-weapon');assert.deepEqual(await state(page),beforePages);await closeDetail();
 phase('136 actual owned relic after real purchase');await tab('relics',true);
 const available=await page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters[0];return Object.values(e.RELICS_DATABASE).find(r=>e.relicEligible(r,c)&&!c.relics.includes(r.id))?.id});assert.ok(available);
 const buy=scope+' [data-relic-buy="'+available+'"]',card=scope+' .tb-relic-shop-card:has([data-relic-buy="'+available+'"])';assert.equal(await page.locator(card+'[data-tbv2136-active="1"]').count(),0);
 const expectedArt='./assets/relics/illustrated/'+available+'.webp';
 const picture=page.locator(card+' .tb-relic-shop-art');
 assert.equal(await picture.getAttribute('src'),expectedArt);
 const preBuy=await state(page);for(let attempt=0;attempt<3;attempt++){const current=await state(page);if(current.relics.includes(available))break;assert.equal(current.silver,preBuy.silver,'no spend occurred before retry');await tap(buy);await frames();try{await page.waitForFunction(id=>window.TowerboundRework.state.characters[0].relics.includes(id),available,{timeout:1400});break}catch(err){console.log('P3_RELIC_RECEIPT_RETRY',attempt+1,JSON.stringify(await diag()))}}assert.ok((await state(page)).relics.includes(available),'actual relic purchase did not land');await page.locator(card+'[data-tbv2136-active="1"] .tbv2136-light').waitFor();const purchased=await state(page);assert.equal(purchased.silver,preBuy.silver-300);assert.ok(purchased.relics.includes(available));assert.equal(await page.locator(scope+' .tb-relic-shop-card:not(.is-owned)[data-tbv2136-active]').count(),0);await screenshot('136-owned-relic-light',{selector:card});
 await picture.evaluate(i=>i.decode());assert.equal(await picture.getAttribute('src'),expectedArt);
 phase('137 actual craft resource art and real stone crafting');await tab('craft');
 const material=page.locator(scope+' .tb-craft-main-card .tb-craft-resource-art[data-tbv2137-material="craft_material"] .tbv2137-material-art');await material.waitFor();assert.match(await material.evaluate(e=>getComputedStyle(e).backgroundImage),/material-core.webp/);
 const refine=page.locator(scope+' .tb-craft-rebuild .tb-craft-resource-art[data-tbv2137-material="refine_stone"] .tbv2137-material-art');await refine.waitFor();assert.match(await refine.evaluate(e=>getComputedStyle(e).backgroundImage),/material-refine.webp/);
 const costBefore=await state(page),craft=page.locator(scope+' [data-craft-stone]:not(:disabled)').first();await craft.waitFor();await tap(scope+' [data-craft-stone]:not(:disabled)');await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].bag.some(x=>x.type==='enhancement_stone'));const crafted=await state(page);assert.equal(costBefore.bag.filter(x=>x.type==='craft_material').reduce((sum,x)=>sum+Number(x.quantity||1),0)-crafted.bag.filter(x=>x.type==='craft_material').reduce((sum,x)=>sum+Number(x.quantity||1),0),20);
 await page.locator(scope+' .tb-system-row .tb-craft-resource-art[data-tbv2137-material="enhancement_stone"] .tbv2137-material-art').waitFor();await screenshot('137-craft-materials',{selector:scope+' .tb-craft-rebuild .tb-craft-main-card'});
 console.log('P3 hero/relic actual branch identity, weapon trace, full set equipped + effects, page navigation read-only, genuine relic and craft receipts');
}}).catch(e=>{console.error(e);process.exitCode=1});
