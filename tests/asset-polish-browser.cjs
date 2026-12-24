'use strict';
const assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const domain=process.env.TB_ART_SCENE||'map';
async function atlas(page,selector,name,pseudo){
 const loc=page.locator(selector).filter({visible:true}).first();
 await loc.waitFor({state:'visible',timeout:10000});
 const data=await loc.evaluate(async(el,{pseudo,name})=>{
  const style=getComputedStyle(el,pseudo||null),url=style.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
  if(!url)return{url,css:style.backgroundImage};
  const im=new Image();im.src=url;await im.decode();
  return {url,width:im.naturalWidth,height:im.naturalHeight,position:style.backgroundPosition,size:style.backgroundSize,rect:[el.offsetWidth,el.offsetHeight]};
 },{pseudo,name});
 assert.match(data.url||'',new RegExp('/asset-polish/'+name+'\\.webp'));
 assert.ok(data.width>=512&&data.height>=512,JSON.stringify(data));return data;
}
runNative({domain:'art-polish-'+domain,fixture:async({page,hero,dock,dismiss,tap,screenshot,phase})=>{
 await hero({classId:'assassin',branch:'poison',level:10});await dismiss();
 const quiet=async()=>{for(let i=0;i<10;i++){await dismiss();await page.waitForTimeout(180);if(!await page.locator('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden),.tb-level-up-modal,.tb-levelup-burst').filter({visible:true}).count()){await page.waitForTimeout(220);if(!await page.locator('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden),.tb-level-up-modal,.tb-levelup-burst').filter({visible:true}).count())return}}throw Error('ordinary popup remains visible')};
 if(domain==='map'){
   phase('actual tower and quick access');
   await atlas(page,'.tb-art-tower-portrait','tower','::after');
   await atlas(page,'.tb-home-quick-actions [data-tb-art-token="chest"]','foundation');
   await quiet();await screenshot('map-art');
   await tap('[data-action="open-rewards"]');
   await atlas(page,'.tb-activity-rewards .tb-feature-emblem','foundation');
   assert.ok(await page.locator('[data-action="claim-reward"]').isEnabled());
   await quiet();await screenshot('reward-art');
   await tap('[data-action="close-activity"]');await dismiss();
   await page.locator('.tb-home-floor-card').first().waitFor();
 }else if(domain==='profile'){
   phase('actual profile header');
   await dock('profile');await dismiss();
   const scope='#tbRpg .tb-v2[data-screen="profile"]';
   await tap(scope+' .tb-sheet-tabs button[data-tab="gear"]');await dismiss();
   const h=scope+' .tb-equipment-heading h2[data-v210-title][data-v210-icon="sword"]';
   await atlas(page,h,'foundation','::before');
   await quiet();await screenshot('profile-art',{selector:h});
   const slots=page.locator(scope+' .tb-paper-doll-grid .tb-paper-slot[data-tbv210-slot]');await slots.first().waitFor();
   const painted=await slots.evaluateAll(nodes=>nodes.map(el=>{const art=el.querySelector('.tbv210-slot-silhouette'),css=art&&getComputedStyle(art);return {slot:el.dataset.tbv210Slot,filled:el.classList.contains('is-filled'),bg:css?.backgroundImage,opacity:css?.opacity,txt:el.textContent};}));
   assert.equal(new Set(painted.map(x=>x.slot)).size,9,JSON.stringify(painted));
   assert.ok(painted.every(x=>!x.filled&&/asset-polish\/(slots|jewelry)\.webp/.test(x.bg)&&Number(x.opacity)<1),JSON.stringify(painted));
   await screenshot('empty-equipment-art',{selector:scope+' .tb-paper-doll-grid'});
 }else if(domain==='battle'){
   phase('actual enemy intent preserves text and accessible forecast');
   await page.evaluate(()=>window.TowerboundBalanceQA.startStage(1));
   await dismiss();
   const intent=page.locator('.new-enemy-intent').first();await intent.waitFor();
   const name=await intent.getAttribute('aria-label');
   assert.ok(name&&name.length>0);
   const token=intent.locator('[data-tb-art-token]').first();
   const kind=await token.getAttribute('data-tb-art-token');
   assert.ok(kind);
   const combat=['blood','poison','frost','fire','heart','curse','mirror','lightning','hammer'].includes(kind);
   await atlas(page,'.new-enemy-intent [data-tb-art-token="'+kind+'"]',combat?'combat':'foundation');
   assert.ok(await page.locator('.new-enemy-img').first().evaluate(im=>im.complete&&im.naturalWidth>0));
   await screenshot('battle-art');
 }
}});
