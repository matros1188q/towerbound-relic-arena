'use strict';
// Strict actual game, real scrollport and hit-tested mobile taps. The test
// heroes and their gear exist only in the isolated local browser fixture.
const assert=require('node:assert/strict');
const {runNative,stableProbe}=require('./visual210-p2-native.cjs');
const sheet='.tb-item-detail-sheet',scroll=sheet+' .tb-item-detail-scroll',close=sheet+' .tb-item-detail-close';
const boot='qa-level171-boots';
runNative({domain:'equipment-modal-viewport',fixture:async({page,phase,hero,dock,dismiss,point,screenshot})=>{
 await hero({classId:'assassin',branch:'poison',level:55});await dismiss();
 await page.evaluate(id=>{const e=window.TowerboundRework,c=e.state.characters[0],stoneType={class_id:'assassin',branch_id:'poison',slot:'armor',name:'Ядовитый самоцвет',health_per_level:12};
  c.gear[3]={id,name:'Легендарные ботинки QA',type:'equipment',slot:'boots',classId:'assassin',rarity:'Легендарная',itemLevel:171,stats:{health:383,defense:59},description:'Эти сапоги пережили долгий переход по холодным коридорам Башни. Узоры на коже напоминают о мастерах, которые берегли древние знания. На каждой пряжке выгравированы знаки защиты; они не дают дополнительных свойств и повествуют лишь об истории предмета. В путевых записях Ордена сохранилось упоминание об искусстве этого мастера. Небольшие потёртости на металле напоминают о северных воротах и дороге в нижние архивы.',refine:0,socketsAvailable:2,installedGems:[{stoneType,level:1,stoneId:'qa-installed'}]};
  c.bag.push({id:'qa-refine',type:'refine_stone',quantity:2},{id:'qa-chisel',type:'chisel',quantity:1},{id:'qa-gem',type:'enhancement_stone',level:1,stoneType});
  // Already-loaded cloud character whose marker is missing. Do not rerun
  // a migration or fake successful lookup; preview uses current real items.
  delete c.equipmentSystemVersion;
 },boot);
 const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
 const native=async(selector,{inside=false}={})=>{
  let failure;
  for(let i=0;i<5;i++){
   await dismiss();await frames();const loc=page.locator(selector).filter({visible:true}).first();await loc.waitFor({timeout:4000});
   if(inside){
    await loc.evaluate(e=>{const p=e.closest('.tb-item-detail-scroll');if(!p)throw Error('control not in actual independent scrollport');const r=e.getBoundingClientRect(),b=p.getBoundingClientRect();p.scrollTo({top:p.scrollTop+r.top-(b.top+b.height/2)+r.height/2,behavior:'instant'});});
    await frames();
   }
   let hit;try{hit=await point(selector,{scroll:!inside,timeout:1400});}catch(e){failure=e;continue;}
   await page.touchscreen.tap(hit.point.x,hit.point.y);return;
  }
  throw failure||Error('native tap unavailable '+selector);
 };
 await dock('profile');await native('.tb-sheet-tabs [data-tab="gear"]');
 await native('.tb-paper-slot[data-action="forge-slot-open"][data-item-select="'+boot+'"]');
 await page.locator('.tb-forge-picker[open]').waitFor();
 await native('.tb-forge-picker [data-item-select="'+boot+'"]');
 const dialog=page.locator(sheet);await dialog.waitFor();
 await page.locator(scroll).waitFor();
 assert.equal(await dialog.locator('[data-equipment-preview="unequip"]').count(),0);
 assert.equal(await dialog.locator('[data-refinement-history="item"]').evaluate(e=>e.open),false);
 assert.equal(await page.locator(scroll).evaluate(e=>e.lastElementChild?.dataset.refinementHistory),'item');
 const measure=()=>page.evaluate(()=>{
  const o=document.querySelector('.tb-item-detail-overlay'),s=o.querySelector('.tb-item-detail-sheet'),p=s.querySelector('.tb-item-detail-scroll'),c=s.querySelector('.tb-item-detail-close'),host=o.parentElement,r=e=>{const q=e.getBoundingClientRect();return {x:q.x,y:q.y,right:q.right,bottom:q.bottom,w:q.width,h:q.height}};
  const sr=s.getBoundingClientRect(),pr=p.getBoundingClientRect();
  const hitFrame=document.elementFromPoint(sr.x+sr.width/2,sr.bottom-3),hitContent=document.elementFromPoint(pr.x+pr.width/2,pr.bottom-3);
  const ancestors=[];
  for(let n=o;n;n=n.parentElement){const v=getComputedStyle(n);ancestors.push({node:n.id||String(n.className)||n.tagName,rect:r(n),position:v.position,overflow:v.overflow,transform:v.transform,filter:v.filter,contain:v.contain,willChange:v.willChange});}
  return {viewport:[visualViewport?.width||innerWidth,visualViewport?.height||innerHeight],isModal:o.matches(':modal'),overlay:r(o),sheet:r(s),content:r(p),close:r(c),top:p.scrollTop,max:p.scrollHeight-p.clientHeight,overflow:getComputedStyle(p).overflowY,outer:getComputedStyle(s).overflowY,padTop:parseFloat(getComputedStyle(o).paddingTop),padBottom:parseFloat(getComputedStyle(o).paddingBottom),hostBottom:host.getBoundingClientRect().bottom,frameBottomHit:!!hitFrame&&s.contains(hitFrame),contentBottomHit:!!hitContent&&p.contains(hitContent),frameHit:hitFrame?.className,contentHit:hitContent?.className,ancestors};
 });
 const geom=(m,insets={top:8,bottom:8})=>{
  assert.equal(m.isModal,true,'real native modal is in top layer beyond profile clipping');
  assert.ok(m.sheet.y>=insets.top-2&&m.sheet.bottom<=m.viewport[1]-insets.bottom+2,'safe area '+JSON.stringify(m));
  assert.ok(m.sheet.y<insets.top+3&&m.sheet.bottom>m.viewport[1]-insets.bottom-3,'no blank bottom strip '+JSON.stringify(m));
  assert.ok(m.close.w>=44&&m.close.h>=44&&m.close.y>=m.sheet.y&&m.close.bottom<=m.content.y+1,'nonoverlapping 44px toolbar '+JSON.stringify(m));
  assert.ok(m.close.right<=m.sheet.right&&m.close.x>m.sheet.x+m.sheet.w/2,'close aligned right');
  // The dialog is fixed, not a normal-flow child. Its behind-the-dialog
  // profile host can be shorter than the visual viewport without clipping
  // the dialog. Require real bottom hit testing plus deep content scrolling,
  // not irrelevant underlying host geometry.
  assert.ok(m.frameBottomHit&&m.contentBottomHit,'actual visible frame and scrollport bottom, not clipped by any ancestor '+JSON.stringify(m));
  assert.equal(m.overflow,'auto');assert.equal(m.outer,'hidden');
  console.log('EQUIPMENT_MODAL_GEOMETRY',JSON.stringify(m));
 };
 phase('equipped level171 boots: actual read-only refinement prediction');
 const preview=page.locator(sheet+' [data-equipment-preview="refine"]');assert.doesNotMatch(await preview.innerText(),/Предмет экипировки не найден/);assert.match(await preview.innerText(),/100%/);
 const initial=await measure();geom(initial,{top:initial.padTop,bottom:initial.padBottom});
 // Explicitly emulate known nonzero safe-area insets in CSS env fallback
 // vars. This proves layout geometry at the required viewports; it is not a
 // claim that desktop WebKit is a physical iPhone or Safari browser chrome.
 phase('viewport and nonzero safe-area / real bottom scroll');
 await page.locator('.tb-item-detail-overlay').evaluate(o=>{o.style.setProperty('--tb-item-safe-top','47px');o.style.setProperty('--tb-item-safe-bottom','34px');});await frames();
 const safe=await measure();geom(safe,{top:47,bottom:34});assert.ok(safe.max>60,'independent content must genuinely scroll at every mobile safe-area viewport '+JSON.stringify(safe));
 await page.locator(scroll).evaluate(p=>p.scrollTo({top:p.scrollHeight,behavior:'instant'}));await frames();
 const bottom=await measure();assert.ok(Math.abs(bottom.top-bottom.max)<2,'real deepest scroll position');assert.ok(bottom.frameBottomHit&&bottom.contentBottomHit,'bottom remained visible at maximum scroll '+JSON.stringify(bottom));
 assert.deepEqual(bottom.close,safe.close,'close must not drift when content scrolls');
 const last=page.locator(sheet+' [data-stone-picker="'+boot+'"]');assert.ok((await last.evaluate(stableProbe)).point,'last real stone action reachable at bottom');
 await screenshot('equipment-modal-bottom-safe-area',{selector:sheet});
 // Every relevant current control must be a native hit target, not merely in
 // the DOM. Do not spend or unequip on this check.
 for(const selector of ['[data-item-lock="'+boot+'"]','[data-unequip-slot="3"]','[data-refine-item="'+boot+'"]','[data-add-socket="'+boot+'"]','[data-extract-gem="'+boot+'"]','[data-stone-picker="'+boot+'"]']){
  const loc=page.locator(scroll+' '+selector).filter({visible:true}).first();
  await loc.evaluate(e=>{const p=e.closest('.tb-item-detail-scroll'),r=e.getBoundingClientRect(),b=p.getBoundingClientRect();p.scrollTo({top:p.scrollTop+r.top+r.height/2-b.top-b.height/2,behavior:'instant'});});await frames();
  assert.ok((await loc.evaluate(stableProbe)).point,'real reachable '+selector);
 }
 phase('native gem picker, install, extract and collapsed journal after all actions');
 await native(sheet+' [data-stone-picker="'+boot+'"]',{inside:true});
 await native(sheet+' [data-stone-preview="qa-gem"]',{inside:true});
 await native(sheet+' [data-stone-choice="qa-gem"]',{inside:true});
 await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].gear[3].installedGems.length===2);
 await native(sheet+' [data-extract-gem="'+boot+'"][data-gem-index="1"]',{inside:true});
 await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].gear[3].installedGems.length===1);
 assert.equal(await page.locator(scroll).evaluate(e=>e.lastElementChild?.dataset.refinementHistory),'item');
 phase('actual native refinement and close from deep bottom');
 await native(sheet+' [data-refine-item="'+boot+'"]',{inside:true});
 await page.waitForFunction(id=>window.TowerboundRework.state.characters[0].gear[3]?.id===id&&window.TowerboundRework.state.characters[0].gear[3]?.refine===1,boot);
 const result=await page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters[0];return {stone:c.bag.find(x=>x.id==='qa-refine')?.quantity,history:e.getRefinementHistory(c.id,c.gear[3].id)}});
 assert.equal(result.stone,1);assert.equal(result.history[0].success,true);
 await page.locator(scroll).evaluate(p=>p.scrollTo({top:p.scrollHeight,behavior:'instant'}));await frames();
 const after=await measure();assert.ok(Math.abs(after.top-after.max)<2);
 await native(close);await dialog.waitFor({state:'detached'});
 assert.ok(await page.locator('#tbGlobalBottomNav').isVisible(),'original navigation returns after close');
}}).catch(e=>{console.error(e);process.exitCode=1});
