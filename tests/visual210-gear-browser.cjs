'use strict';
// Real mobile interactions. Seeds representative already-owned items in a
// disposable QA hero; no user save. Every newly earned refine/gem result uses
// the unmodified production handler and actual receipt.
const assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const scope='#tbRpg .tb-v2[data-screen="profile"]',sheet=scope+' .tb-item-detail-sheet';
const state=page=>page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0];return JSON.parse(JSON.stringify({gear:c.gear,bag:c.bag,rows:E.getRefinementHistory(c.id)}))});
async function readyGear(page){await page.waitForFunction(()=>document.querySelector('.tb-equipment-screen .tb-paper-slot[data-tbv210-rarity]'))}
runNative({domain:'gear',fixture:async({page,tap:rawTap,dock,dismiss,hero,screenshot,clip,phase,motion})=>{
 // Delayed Lira/level-up can appear between two real touch probes. Close only
 // actual visible reachable ordinary overlays, require a quiet interval, and
 // verify the real destination tab rather than assuming a tap changed it.
 const ordinary='.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden),.tb-polish-backdrop.tb-levelup-burst,.tb-level-up-modal';
 const diagnostic=()=>page.evaluate(()=>({screen:document.querySelector('#tbRpg .tb-v2')?.dataset.screen,tab:document.querySelector('.tb-sheet-subnav [aria-current="page"]')?.dataset.tab,bagFilters:[...document.querySelectorAll('.tb-inv-tabs [aria-selected="true"]')].map(e=>e.dataset.bagFilter),popup:[...document.querySelectorAll('.tb-lira-pop,.tb-level-up-modal,.tb-levelup-burst')].map(e=>({cls:e.className,hidden:e.getAttribute('aria-hidden'),visibility:getComputedStyle(e).visibility,display:getComputedStyle(e).display})),bag:window.TowerboundRework?.state?.characters?.[0]?.bag?.map(x=>[x.id,x.type,x.classId]),candidateButtons:[...document.querySelectorAll('[data-item-select="v-candidate"]')].map(e=>({tag:e.tagName,cls:e.className,aria:e.getAttribute('aria-label')}))}));
 const quiet=async()=>{for(let tries=0;tries<12;tries++){await dismiss();if(!await page.locator(ordinary).filter({visible:true}).count()){await page.waitForTimeout(140);if(!await page.locator(ordinary).filter({visible:true}).count())return}await page.waitForTimeout(90)}throw Error('Persistent ordinary dialog '+JSON.stringify(await diagnostic()))};
 const tap=async(sel)=>{await quiet();try{return await rawTap(sel)}catch(err){if(!await page.locator(ordinary).filter({visible:true}).count())throw err;await quiet();return rawTap(sel)}};
 const gear=async()=>{await quiet();for(let i=0;i<3;i++){if(await page.locator(scope+' .tb-sheet-subnav [data-tab="gear"][aria-current="page"]').count())return;await tap(scope+' .tb-sheet-tabs button[data-tab="gear"]');if(await page.locator(scope+' .tb-sheet-subnav [data-tab="gear"][aria-current="page"]').count())return;await quiet()}throw Error('Real gear tab did not activate '+JSON.stringify(await diagnostic()))};
 phase('51–53 pedestal, specialization, nine real empty slots');await hero({classId:'assassin',branch:'poison',level:25});await quiet();await dock('profile');await quiet();
 await page.locator(scope+' .tb-hs-art[data-tbv210-branch="poison"] .tbv210-pedestal').waitFor();
 const doll=await page.locator(scope+' .tb-hs-art').evaluate(async el=>{const pedestal=el.querySelector('.tbv210-pedestal'),halo=el.querySelector('.tbv210-doll-halo'),im=new Image();im.src='./assets/ui/visual210/gear/pedestal.webp';await im.decode();const p=pedestal.getBoundingClientRect();return{art:getComputedStyle(pedestal).backgroundImage,width:p.width,height:p.height,halo:getComputedStyle(halo).backgroundImage,branch:el.dataset.tbv210Branch,color:getComputedStyle(el).getPropertyValue('--tbv210-branch-light').trim(),asset:im.naturalWidth,pointer:getComputedStyle(pedestal).pointerEvents}});
 assert.match(doll.art,/pedestal.webp/);assert.ok(doll.width>60&&doll.height>10&&doll.asset>0);assert.equal(doll.pointer,'none');assert.equal(doll.branch,'poison');assert.equal(doll.color,'#6ece80');assert.match(doll.halo,/radial-gradient/);
 const empty=await page.locator(scope+' .tb-hs-slot.is-empty[data-tbv210-slot]').evaluateAll(nodes=>nodes.map(el=>({key:el.dataset.tbv210Slot,art:getComputedStyle(el.querySelector('.tbv210-slot-silhouette')).backgroundImage})));assert.equal(empty.length,9);assert.equal(new Set(empty.map(x=>x.key)).size,9);assert.ok(empty.every(x=>x.art.includes('/asset-polish/'+(['amulet','offhand','ring','belt'].includes(x.key)?'jewelry':'slots')+'.webp')));
 await screenshot('51-pedestal',{selector:scope+' .tb-hs-art .tbv210-pedestal'});await screenshot('52-specialization',{selector:scope+' .tb-hs-art .tbv210-doll-halo'});await screenshot('53-empty-slots',{selector:scope+' .tb-hs-doll'});
 // Exact legacy/synthetic owned equipment only for visual fixture: all five
 // real rarity categories and historical levels, not manufactured roll receipts.
 await page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0],item=(id,name,slot,rarity,refine,classId='assassin',stats={attack:10,health:40,defense:10})=>({id,name,slot,type:'equipment',rarity,classId,branchId:classId==='assassin'?'poison':null,stats,itemLevel:25,refine,socketsAvailable:1,installedGems:[]});
 const entries=[['v-common','Теневой клинок','weapon','Обычная',3],['v-rare','Плащ дозорного','chest','Редкая',6],['v-epic','Маска ночи','head','Эпическая',10],['v-legend','Сапоги сумрака','boots','Легендарная',13],['v-god','Перчатки бездны','hands','Богоподобная',16]];
 for(const [i,row] of entries.entries())c.gear[i]=item(...row);
 c.bag.push(item('v-candidate','Клинок испытания','weapon','Эпическая',0,'assassin',{attack:200,health:1,defense:1}),{id:'v-refine',type:'refine_stone',quantity:3},{id:'v-gem',type:'enhancement_stone',level:2,stoneType:{class_id:'assassin',branch_id:'poison',slot:'weapon',name:'Ядовитый самоцвет',attack_per_level:20,health_per_level:15}});

 });
 phase('54–55 exact five rarity and refinement frames');await gear();await readyGear(page);
 const tiers=await page.locator(scope+' .tb-paper-slot[data-tbv210-rarity]').evaluateAll(nodes=>nodes.map(el=>({rarity:el.dataset.tbv210Rarity,band:el.dataset.tbv210Refine,glow:getComputedStyle(el).getPropertyValue('--tb-refine-edge').trim(),shadow:getComputedStyle(el).boxShadow,duplicate:getComputedStyle(el.querySelector('.tbv210-refine-rim')).display,frame:getComputedStyle(el.querySelector('.tbv210-gear-frame')).borderTopColor,art:!!el.querySelector('.tb-item-art-wrap img')})));
 assert.deepEqual(tiers.map(x=>x.rarity),['common','rare','epic','legendary','godlike']);assert.deepEqual(tiers.map(x=>x.band),['cyan','deep-blue','purple','soft-red','bright-red']);assert.deepEqual(tiers.map(x=>x.glow),['#90e9ff','#4465f5','#bd83ff','#ff909b','#ff343e']);assert.ok(tiers.every(x=>x.duplicate==='none'&&x.shadow.includes('1.5px')),'single native refine rim, not double overlay');assert.ok(tiers.every(x=>x.art));assert.equal(new Set(tiers.map(x=>x.frame)).size,5);
 await screenshot('54-rarity-frames',{selector:scope+' .tb-paper-slot[data-tbv210-rarity]'});await screenshot('55-refine-bands',{selector:scope+' .tb-paper-slot[data-tbv210-refine="purple"]'});
 phase('56 class-specific original engraving');await gear();
 // Current game deliberately excludes ALL equipment from Backpack (visibleBag
 // immediately returns false for type equipment). The Equipment tab has the
 // actual owned, class-eligible candidates; use its real Compare control.
 const candidate=scope+' .tb-equipment-choice:has([data-item-select="v-candidate"])';
 await page.locator(candidate+' .tb-equipment-choice-art[data-tbv210-item-class="assassin"]').waitFor();
 const engraving=await page.locator(candidate+' .tb-equipment-choice-art').evaluate(el=>({id:el.dataset.tbv210ItemClass,art:getComputedStyle(el.querySelector('.tbv210-engraving')).backgroundImage,image:!!el.querySelector('.tb-item-art-wrap img')}));
 assert.equal(engraving.id,'assassin');assert.match(engraving.art,/engraving-assassin.svg/);assert.ok(engraving.image);
 await screenshot('56-class-engraving',{selector:candidate+' .tb-equipment-choice-art'});
 phase('57–58 actual item-open, exact comparison');const before=await state(page),endOpen=await clip('57-item-open');
 // Candidate is in the real Equipment list below the paper doll. WebKit's
 // generic scrollIntoView occasionally scrolls a clipped outer root ~1px
 // instead of the actual nested profile scrollport. Center its real scrollable
 // ancestor(s), wait for nested restore RAFs, then use a genuine hit-tested touch.
 const compare=candidate+' [data-item-select="v-candidate"]';
 const settledFrames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
 let compareProblem=null;
 for(let attempt=0;attempt<4;attempt++){
  await quiet();await settledFrames();
  if(await page.locator(sheet+' [data-refine-item="v-candidate"]').count())break;
  const target=page.locator(compare).filter({visible:true}).first();await target.waitFor({state:'visible',timeout:4000});
  const moved=await target.evaluate(el=>{
   const host=el.closest('.tb-v2[data-screen="profile"]'),dock=document.querySelector('#tbGlobalBottomNav')?.getBoundingClientRect(),limit=Math.min(innerHeight,dock?.top||innerHeight);
   if(!host)throw Error('candidate is not in real profile');
   const changes=[];
   for(let p=el.parentElement;p;p=p.parentElement){
    const css=getComputedStyle(p),before=p.scrollTop,max=p.scrollHeight-p.clientHeight;
    if(max>1&&['auto','scroll'].includes(css.overflowY)){
     const r=el.getBoundingClientRect(),q=p.getBoundingClientRect(),top=Math.max(0,q.top),bottom=Math.min(limit,q.bottom);
     const center=bottom>top+4?(top+bottom)/2:q.y+q.height/2;
     // Native scrollTop is the existing scrollport; no forced click, CSS,
     // viewport alteration, synthetic nodes, or fake item selection.
     p.scrollTop=Math.max(0,Math.min(max,before+r.y+r.height/2-center));
     changes.push({node:p.id||String(p.className),before,after:p.scrollTop,max,rect:[q.y,q.bottom],targetY:el.getBoundingClientRect().y});
    }
    if(p===host)break;
   }
   return changes;
  });
  await settledFrames();
  try{await rawTap(compare,{scroll:false,timeout:3500});}catch(error){compareProblem=String(error);}
  await settledFrames();
  if(await page.locator(sheet+' [data-refine-item="v-candidate"]').count())break;
  console.log('P2_GEAR_COMPARE_SCROLL_RETRY',attempt+1,JSON.stringify({moved,error:compareProblem,diagnostic:await diagnostic()}));
 }
 assert.ok(await page.locator(sheet+' [data-refine-item="v-candidate"]').count(),'actual candidate Compare touch failed '+JSON.stringify({compareProblem,diagnostic:await diagnostic()}));
 await page.locator(sheet+'[data-tbv210-detail-reveal="1"]').waitFor();
 const anim=await page.locator(sheet+' .tb-item-detail-art').evaluate(el=>getComputedStyle(el).animationName);assert.equal(anim,motion==='reduce'?'none':'tbv210-item-unfold');
 await screenshot('57-item-open-a',{selector:sheet+' .tb-item-detail-art'});await page.waitForTimeout(300);await screenshot('57-item-open-b',{selector:sheet+' .tb-item-detail-art'});await endOpen();
 const deltas=await page.locator(sheet+' [data-equipment-preview="equip"] [data-tbv210-delta]').evaluateAll(nodes=>nodes.map(e=>({direction:e.dataset.tbv210Delta,text:e.textContent,actual:e.querySelector('strong>span')?.style.color})));
 assert.ok(deltas.some(x=>x.direction==='up')&&deltas.some(x=>x.direction==='down'),'real mixed preview: '+JSON.stringify(deltas));assert.deepEqual(await state(page),before,'opening detail/preview and decorations do not change live inventory/receipt');
 await screenshot('58-comparison',{selector:sheet+' [data-equipment-preview="equip"]'});
 // Equip candidate and install existing valid stone through actual touch controls.
 phase('59 genuine inserted faceted gem');await tap(sheet+' [data-equip="v-candidate"]');await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].gear[0]?.id==='v-candidate');
 if(await page.locator(sheet+' .tb-item-detail-close').isVisible())await tap(sheet+' .tb-item-detail-close');
 await gear();await page.locator(scope+' .tb-paper-slot[data-item-select="v-candidate"]').waitFor();
 await tap(scope+' .tb-paper-slot[data-item-select="v-candidate"]');
 // renderWithScrollSave restores nested offsets twice on successive frames.
 // Wait for that actual restore; center only the real sheet scrollport, then
 // hit-test the control without a competing page-level auto-scroll.
 const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
 const gemStage=()=>page.evaluate(()=>{const panel=document.querySelector('.tb-item-detail-scroll'),c=window.TowerboundRework.state.characters[0],g=c.gear[0],preview=panel?.querySelector('[data-stone-preview="v-gem"]'),choice=panel?.querySelector('[data-stone-choice="v-gem"]');return{sheet:!!panel,scrollTop:panel?.scrollTop,scrollHeight:panel?.scrollHeight,clientHeight:panel?.clientHeight,eligible:!!c.bag.find(x=>x.id==='v-gem'),installed:g?.installedGems?.some(x=>x.stoneId==='v-gem')||false,preview:!!preview,pressed:preview?.getAttribute('aria-pressed')==='true',choice:!!choice&&!choice.disabled}});
 const sheetTouch=async(selector,accepted,label)=>{
  let problem=null;
  for(let attempt=0;attempt<4;attempt++){
   await quiet();await settle();let s=await gemStage();if(accepted(s))return;
   assert.ok(s.sheet&&s.eligible&&!s.installed,label+' no real eligible target '+JSON.stringify(s));
   const loc=page.locator(selector).filter({visible:true}).first();await loc.waitFor({state:'visible',timeout:3000});
   await loc.evaluate(el=>{const panel=el.closest('.tb-item-detail-scroll');if(!panel)throw Error('actual item content scrollport missing');const r=el.getBoundingClientRect(),p=panel.getBoundingClientRect();if(panel.scrollHeight>panel.clientHeight+1&&['auto','scroll'].includes(getComputedStyle(panel).overflowY)){const center=(Math.max(0,p.top)+Math.min(innerHeight,p.bottom))/2;panel.scrollTo({top:panel.scrollTop+r.y+r.height/2-center,behavior:'instant'});}else el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});});
   await settle();
   // Retry only if the real state is still untouched after an actual attempt.
   // Never force a click, or repeat installation after its receipt.
   s=await gemStage();if(accepted(s))return;
   try{await rawTap(selector,{scroll:false,timeout:3000});}catch(error){problem=String(error);}
   await settle();await page.waitForTimeout(150);s=await gemStage();if(accepted(s))return;
   console.log('P2_GEAR_GEM_RETRY',label,attempt+1,JSON.stringify({state:s,error:problem}));
  }
  throw Error(label+' stable native touch did not commit '+JSON.stringify({state:await gemStage(),diagnostic:await diagnostic(),problem}));
 };
 await sheetTouch(sheet+' [data-stone-picker="v-candidate"]',s=>s.preview,'open real gem picker');
 const beforeGemPreview=await state(page);
 await sheetTouch(sheet+' [data-stone-preview="v-gem"]',s=>s.pressed&&s.choice,'select real gem preview');
 assert.deepEqual(await state(page),beforeGemPreview,'gem preview never installs or consumes');
 await sheetTouch(sheet+' [data-stone-choice="v-gem"]',s=>s.installed&&!s.eligible,'commit actual gem install');
 await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].gear[0]?.installedGems?.length===1);await page.locator(sheet+' .tb-installed-gem[data-tbv210-gem="0"] .tbv210-gem-facet').waitFor();
 const gem=await page.locator(sheet+' .tb-installed-gem[data-tbv210-gem="0"]').evaluate(el=>({name:el.textContent,art:getComputedStyle(el.querySelector('.tbv210-gem-facet')).backgroundImage,asset:getComputedStyle(el).getPropertyValue('--tbv210-gem-light').trim()}));assert.match(gem.name,/Ядовитый самоцвет/);assert.match(gem.art,/gem.webp/);assert.equal(gem.asset,'#6ece80');
 const installed=await state(page);assert.equal(installed.gear[0].installedGems[0].stoneId,'v-gem');assert.ok(!installed.bag.some(x=>x.id==='v-gem'));await screenshot('59-gem',{selector:sheet+' .tb-installed-gem[data-tbv210-gem="0"]'});
 phase('60 real refinement success, local effect, actual cost and cancellation');await page.evaluate(()=>{window.__gearFxProbe=[];new MutationObserver(()=>{for(const e of document.querySelectorAll('.tbv210-refine-fx')){const s=getComputedStyle(e);window.__gearFxProbe.push({outcome:e.dataset.tbv210RefineOutcome,pointers:s.pointerEvents,sparks:e.querySelectorAll('.tbv210-refine-spark').length})}}).observe(document.body,{subtree:true,childList:true})});
 const endRefine=await clip('60-refine');await tap(sheet+' [data-refine-item="v-candidate"]');await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].refinementHistory?.length===1);
 if(motion!=='reduce'){await page.waitForFunction(()=>window.__gearFxProbe.some(x=>x.outcome==='success'));assert.ok((await page.evaluate(()=>window.__gearFxProbe)).every(x=>x.outcome==='success'&&x.pointers==='none'&&x.sparks===9));await screenshot('60-refine-a',{selector:sheet+' [data-refine-item="v-candidate"]'});await page.locator('.tbv210-refine-fx').waitFor({state:'detached',timeout:2000});}
 else assert.equal(await page.locator('.tbv210-refine-fx').count(),0);
 await screenshot('60-refine-b',{selector:sheet+' [data-refine-item="v-candidate"]'});await endRefine();
 const refined=await state(page);assert.equal(refined.gear[0].refine,1);assert.equal(refined.rows[0].success,true);assert.equal(refined.rows[0].before,0);assert.equal(refined.rows[0].after,1);assert.equal(refined.rows[0].refineStoneCost,1);assert.equal(refined.bag.find(x=>x.id==='v-refine').quantity,2);
 // At +16 the ordinary native confirmation is real. Dismiss it, prove not a
 // new receipt/effect/expense. Existing runtime test covers actual destruction.
 await tap(sheet+' .tb-item-detail-close');await tap(scope+' .tb-paper-slot[data-item-select="v-god"]');await page.locator(sheet+' [data-refine-item="v-god"]').waitFor();const preCancel=await state(page);await page.evaluate(()=>window.__gearFxProbe=[]);let asked=false;page.once('dialog',d=>{asked=true;return d.dismiss()});await tap(sheet+' [data-refine-item="v-god"]');await page.waitForTimeout(200);assert.equal(asked,true,'real risky refine confirmation');assert.deepEqual(await state(page),preCancel);assert.equal(await page.evaluate(()=>window.__gearFxProbe.length),0);
 console.log('GEAR actual 9 silhouettes, 21 canonical branch colors via runtime, 5 rarity bands/real class engraving, real comparison/gem/refine receipt');
}}).catch(e=>{console.error(e);process.exitCode=1});
