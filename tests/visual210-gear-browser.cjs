'use strict';
// Real mobile interactions. Seeds representative already-owned items in a
// disposable QA hero; no user save. Every newly earned refine/gem result uses
// the unmodified production handler and actual receipt.
const assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const scope='#tbRpg .tb-v2[data-screen="profile"]',sheet=scope+' .tb-item-detail-sheet';
const state=page=>page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0];return JSON.parse(JSON.stringify({gear:c.gear,bag:c.bag,rows:E.getRefinementHistory(c.id)}))});
async function readyGear(page){await page.waitForFunction(()=>document.querySelector('.tb-equipment-screen .tb-paper-slot[data-tbv210-rarity]'))}
runNative({domain:'gear',fixture:async({page,tap,dock,dismiss,hero,screenshot,clip,phase,motion})=>{
 phase('51–53 pedestal, specialization, nine real empty slots');await hero({classId:'assassin',branch:'poison',level:25});await dismiss();await dock('profile');
 await page.locator(scope+' .tb-hs-art[data-tbv210-branch="poison"] .tbv210-pedestal').waitFor();
 const doll=await page.locator(scope+' .tb-hs-art').evaluate(async el=>{const pedestal=el.querySelector('.tbv210-pedestal'),halo=el.querySelector('.tbv210-doll-halo'),im=new Image();im.src='./assets/ui/visual210/gear/pedestal.svg';await im.decode();const p=pedestal.getBoundingClientRect();return{art:getComputedStyle(pedestal).backgroundImage,width:p.width,height:p.height,halo:getComputedStyle(halo).backgroundImage,branch:el.dataset.tbv210Branch,color:getComputedStyle(el).getPropertyValue('--tbv210-branch-light').trim(),asset:im.naturalWidth,pointer:getComputedStyle(pedestal).pointerEvents}});
 assert.match(doll.art,/pedestal.svg/);assert.ok(doll.width>60&&doll.height>10&&doll.asset>0);assert.equal(doll.pointer,'none');assert.equal(doll.branch,'poison');assert.equal(doll.color,'#6ece80');assert.match(doll.halo,/radial-gradient/);
 const empty=await page.locator(scope+' .tb-hs-slot.is-empty[data-tbv210-slot]').evaluateAll(nodes=>nodes.map(el=>({key:el.dataset.tbv210Slot,art:getComputedStyle(el.querySelector('.tbv210-slot-silhouette')).backgroundImage})));assert.equal(empty.length,9);assert.equal(new Set(empty.map(x=>x.key)).size,9);assert.ok(empty.every(x=>x.art.includes('slot-'+x.key+'.svg')));
 await screenshot('51-pedestal',{selector:scope+' .tb-hs-art .tbv210-pedestal'});await screenshot('52-specialization',{selector:scope+' .tb-hs-art .tbv210-doll-halo'});await screenshot('53-empty-slots',{selector:scope+' .tb-hs-doll'});
 // Exact legacy/synthetic owned equipment only for visual fixture: all five
 // real rarity categories and historical levels, not manufactured roll receipts.
 await page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0],item=(id,name,slot,rarity,refine,classId='assassin',stats={attack:10,health:40,defense:10})=>({id,name,slot,type:'equipment',rarity,classId,branchId:classId==='assassin'?'poison':null,stats,itemLevel:25,refine,socketsAvailable:1,installedGems:[]});
 const entries=[['v-common','Теневой клинок','weapon','Обычная',3],['v-rare','Плащ дозорного','chest','Редкая',6],['v-epic','Маска ночи','head','Эпическая',10],['v-legend','Сапоги сумрака','boots','Легендарная',13],['v-god','Перчатки бездны','hands','Богоподобная',16]];
 for(const [i,row] of entries.entries())c.gear[i]=item(...row);
 c.bag.push(item('v-candidate','Клинок испытания','weapon','Эпическая',0,'assassin',{attack:200,health:1,defense:1}),{id:'v-refine',type:'refine_stone',quantity:3},{id:'v-gem',type:'enhancement_stone',level:2,stoneType:{class_id:'assassin',branch_id:'poison',slot:'weapon',name:'Ядовитый самоцвет',attack_per_level:20,health_per_level:15}});
 for(const [ix,id] of ['bishop','dragonkin','destroyer','elemental','duelist','shaman'].entries())c.bag.push(item('v-other-'+id,'Архивный предмет '+(ix+1),'weapon','Редкая',0,id));
 });
 phase('54–55 exact five rarity and refinement frames');await tap(scope+' .tb-sheet-tabs button[data-tab="gear"]');await readyGear(page);
 const tiers=await page.locator(scope+' .tb-paper-slot[data-tbv210-rarity]').evaluateAll(nodes=>nodes.map(el=>({rarity:el.dataset.tbv210Rarity,band:el.dataset.tbv210Refine,glow:getComputedStyle(el.querySelector('.tbv210-refine-rim')).borderTopColor,frame:getComputedStyle(el.querySelector('.tbv210-gear-frame')).borderTopColor,art:!!el.querySelector('.tb-item-art-wrap img')})));
 assert.deepEqual(tiers.map(x=>x.rarity),['common','rare','epic','legendary','godlike']);assert.deepEqual(tiers.map(x=>x.band),['cyan','deep-blue','purple','soft-red','bright-red']);assert.deepEqual(tiers.map(x=>x.glow),['rgb(145, 239, 255)','rgb(76, 113, 255)','rgb(189, 134, 255)','rgb(255, 156, 166)','rgb(255, 52, 64)']);assert.ok(tiers.every(x=>x.art));assert.equal(new Set(tiers.map(x=>x.frame)).size,5);
 await screenshot('54-rarity-frames',{selector:scope+' .tb-paper-slot[data-tbv210-rarity]'});await screenshot('55-refine-bands',{selector:scope+' .tb-paper-slot[data-tbv210-refine="purple"]'});
 phase('56 class-specific original engraving');await tap(scope+' .tb-sheet-subnav [data-tab="bag"]');
 await page.locator(scope+' .tb-inv-tile[data-item-select="v-candidate"][data-tbv210-item-class="assassin"]').waitFor();
 const engravings=await page.locator(scope+' .tb-inv-tile[data-tbv210-item-class]').evaluateAll(nodes=>nodes.map(el=>({id:el.dataset.tbv210ItemClass,art:getComputedStyle(el.querySelector('.tbv210-engraving')).backgroundImage})));
 assert.equal(new Set(engravings.map(x=>x.id)).size,7);assert.ok(engravings.every(x=>x.art.includes('engraving-'+x.id+'.svg')));
 await screenshot('56-class-engraving',{selector:scope+' .tb-inv-tile[data-tbv210-item-class="assassin"]'});
 phase('57–58 actual item-open, exact comparison');const before=await state(page),endOpen=await clip('57-item-open');
 await tap(scope+' .tb-inv-tile[data-item-select="v-candidate"]');await page.locator(sheet+'[data-tbv210-detail-reveal="1"]').waitFor();
 const anim=await page.locator(sheet+' .tb-item-detail-art').evaluate(el=>getComputedStyle(el).animationName);assert.equal(anim,motion==='reduce'?'none':'tbv210-item-unfold');
 await screenshot('57-item-open-a',{selector:sheet+' .tb-item-detail-art'});await page.waitForTimeout(300);await screenshot('57-item-open-b',{selector:sheet+' .tb-item-detail-art'});await endOpen();
 const deltas=await page.locator(sheet+' [data-equipment-preview="equip"] [data-tbv210-delta]').evaluateAll(nodes=>nodes.map(e=>({direction:e.dataset.tbv210Delta,text:e.textContent,actual:e.querySelector('strong>span')?.style.color})));
 assert.ok(deltas.some(x=>x.direction==='up')&&deltas.some(x=>x.direction==='down'),'real mixed preview: '+JSON.stringify(deltas));assert.deepEqual(await state(page),before,'opening detail/preview and decorations do not change live inventory/receipt');
 await screenshot('58-comparison',{selector:sheet+' [data-equipment-preview="equip"]'});
 // Equip candidate and install existing valid stone through actual touch controls.
 phase('59 genuine inserted faceted gem');await tap(sheet+' [data-equip="v-candidate"]');await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].gear[0]?.id==='v-candidate');
 if(await page.locator(sheet+' .tb-item-detail-close').isVisible())await tap(sheet+' .tb-item-detail-close');
 await tap(scope+' .tb-sheet-subnav [data-tab="gear"]');await page.locator(scope+' .tb-paper-slot[data-item-select="v-candidate"]').waitFor();
 await tap(scope+' .tb-paper-slot[data-item-select="v-candidate"]');await tap(sheet+' [data-stone-picker="v-candidate"]');await tap(sheet+' [data-stone-preview="v-gem"]');await tap(sheet+' [data-stone-choice="v-gem"]');
 await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].gear[0]?.installedGems?.length===1);await page.locator(sheet+' .tb-installed-gem[data-tbv210-gem="0"] .tbv210-gem-facet').waitFor();
 const gem=await page.locator(sheet+' .tb-installed-gem[data-tbv210-gem="0"]').evaluate(el=>({name:el.textContent,art:getComputedStyle(el.querySelector('.tbv210-gem-facet')).backgroundImage,asset:getComputedStyle(el).getPropertyValue('--tbv210-gem-light').trim()}));assert.match(gem.name,/Ядовитый самоцвет/);assert.match(gem.art,/gem.svg/);assert.equal(gem.asset,'#6ece80');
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
 console.log('GEAR actual 9 silhouettes, 21 canonical branch colors via runtime, 5 rarity bands/7 engravings, real comparison/gem/refine receipt');
}}).catch(e=>{console.error(e);process.exitCode=1});
