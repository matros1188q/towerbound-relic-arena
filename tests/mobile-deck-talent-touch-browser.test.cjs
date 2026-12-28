'use strict';
// Native current character views; no changes to equipped deck or talents.
const assert=require('node:assert/strict'),{runNative}=require('./visual210-p2-native.cjs');
const height=Number(process.env.TB_NATIVE_HEIGHT)||812,width=height===812?375:440;
runNative({domain:'deck-talent-touch',cases:[{viewport:{width,height},motion:'reduce'}],fixture:async({page,hero,dock,dismiss,tap,point,phase})=>{
 await hero({classId:'assassin',branch:'bleed',level:35});await dismiss();await dock('profile');await dismiss();
 await tap('.tb-sheet-tabs [data-tab="skills"]');phase('real deck chooser/menu/filter use 44px targets');
 const snapshot=()=>page.evaluate(()=>{const c=TowerboundRework.state.characters[0];return JSON.stringify({decks:c.cardDecks,talents:c.talents});});
 const before=await snapshot();
 for(const selector of ['.tb-dkx-chooser','.tb-dkx-menu','.tb-dkx-filter']){
  const summary=page.locator(selector+'>summary');await summary.waitFor();const r=await summary.boundingBox();assert.ok(r.width>=44&&r.height>=44,selector+' '+JSON.stringify(r));await point(selector+'>summary');await tap(selector+'>summary');assert.equal(await page.locator(selector).evaluate(e=>e.open),true);await tap(selector+'>summary');assert.equal(await page.locator(selector).evaluate(e=>e.open),false);
 }
 assert.equal(await snapshot(),before);
 await tap('.tb-sheet-tabs [data-tab="talents"]');phase('actual talent search and clear reachable, mobile text');
 const input=page.locator('#talentTreeSearch'),clear=page.locator('[data-tree-search-clear]');await input.waitFor();
 const dims=await input.evaluate(e=>({h:e.getBoundingClientRect().height,font:parseFloat(getComputedStyle(e).fontSize)})),r=await clear.boundingBox();assert.ok(dims.h>=44&&dims.font>=16&&r.width>=44&&r.height>=44,JSON.stringify({dims,r}));
 const query=(await page.locator('.tb-tn-root-wrap .tb-tn-card-copy>b').innerText()).split(' · ')[0];assert.ok(query.trim());await input.fill(query);
 await page.waitForFunction(()=>document.querySelector('.tb-tn-search-results')?.textContent?.trim().length>0,null,{timeout:10000,polling:100});
 await point('[data-tree-search-clear]');await tap('[data-tree-search-clear]');assert.equal(await input.inputValue(),'');
 const tree=await page.locator('.tb-tn-tiers').evaluate(e=>({h:e.clientHeight,scroll:e.scrollHeight}));assert.ok(tree.h>=Math.max(145,height*.23)&&tree.scroll>tree.h,JSON.stringify(tree));
 phase('all five current inventory labels fit and are touchable');
 await tap('.tb-sheet-tabs [data-tab="gear"]');await tap('.tb-forge-subnav [data-tab="bag"]');const tabs=page.locator('.tb-inv-tabs>button');await tabs.first().waitFor();
 const labels=await tabs.evaluateAll(nodes=>nodes.map(b=>{const s=b.querySelector('span'),r=b.getBoundingClientRect();return {text:s.textContent,scroll:s.scrollWidth,client:s.clientWidth,w:r.width,h:r.height};}));assert.equal(labels.length,5);assert.ok(labels.every(q=>q.scroll<=q.client+1&&q.w>=44&&q.h>=44),JSON.stringify(labels));
 for(const k of ['all','consumables','materials','other']){const sel='.tb-inv-tabs [data-bag-filter="'+k+'"]';await point(sel);await tap(sel);assert.ok(await page.locator(sel).evaluate(e=>e.classList.contains('is-active')));}
 await point('.tb-inv-tabs [data-tab="gear"]');await tap('.tb-inv-tabs [data-tab="gear"]');await page.locator('.tb-forge-equipment').waitFor();
 assert.equal(await snapshot(),before);console.log('DECK_TALENT_TOUCH_NATIVE_PASS',JSON.stringify({width,height,dims,r,tree,labels}));
}});
