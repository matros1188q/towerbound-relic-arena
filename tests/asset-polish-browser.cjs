'use strict';
const assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const domains=process.env.TB_ART_SCENE?[process.env.TB_ART_SCENE]:['map','profile','battle'];assert.ok(domains.every(d=>['map','profile','battle'].includes(d)));
async function atlas(page,selector,name,pseudo,folder='asset-polish'){
 const loc=page.locator(selector).filter({visible:true}).first();
 await loc.waitFor({state:'visible',timeout:10000});
 const data=await loc.evaluate(async(el,{pseudo,name})=>{
  const style=getComputedStyle(el,pseudo||null),url=style.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
  if(!url)return{url,css:style.backgroundImage};
  const im=new Image();im.src=url;await im.decode();
  return {url,width:im.naturalWidth,height:im.naturalHeight,position:style.backgroundPosition,size:style.backgroundSize,rect:[el.offsetWidth,el.offsetHeight]};
 },{pseudo,name});
 assert.match(data.url||'',new RegExp('/'+folder+'/'+name+'\\.webp'));
 assert.ok(data.width>=512&&data.height>=512,JSON.stringify(data));return data;
}
async function currentArt(page,selector,file){const l=page.locator(selector).filter({visible:true}).first();await l.waitFor();await page.waitForFunction(sel=>{const im=document.querySelector(sel);return im?.complete&&im.naturalWidth>0;},selector,{timeout:10000,polling:100});const info=await l.evaluate(e=>{const r=e.getBoundingClientRect();return{src:e.getAttribute('src'),w:e.naturalWidth,h:e.naturalHeight,box:[r.x,r.y,r.width,r.height],fit:getComputedStyle(e).objectFit}});assert.ok((file instanceof RegExp?file.test(info.src):info.src.endsWith(file))&&info.w>=256&&info.h>=256&&info.box[2]>0&&info.box[3]>0,JSON.stringify(info));return info;}
(async()=>{const failures=[];for(const domain of domains){try{await runNative({domain:'art-polish-'+domain,fixture:async({page,hero,dock,dismiss,tap,screenshot,phase})=>{
 await hero({classId:'assassin',branch:'poison',level:10});await dismiss();
 const quiet=async()=>{for(let i=0;i<10;i++){await dismiss();await page.waitForTimeout(180);if(!await page.locator('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden),.tb-level-up-modal,.tb-levelup-burst').filter({visible:true}).count()){await page.waitForTimeout(220);if(!await page.locator('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden),.tb-level-up-modal,.tb-levelup-burst').filter({visible:true}).count())return}}throw Error('ordinary popup remains visible')};
 if(domain==='map'){
   phase('actual tower and quick access');
   const gate=await currentArt(page,'.tb-gates-scene-art','map-gates/selected-reference.webp');assert.equal(gate.fit,'fill');const crop=await page.locator('.tb-gates-scene-art').evaluate(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return{height:r.height/p.height,top:(r.top-p.top)/p.height,width:r.width/p.width,clip:getComputedStyle(e.parentElement).overflow,pointer:getComputedStyle(e).pointerEvents}});assert.ok(Math.abs(crop.height-2.2175)<.02&&Math.abs(crop.top+.2175)<.02&&Math.abs(crop.width-1)<.01&&crop.clip==='hidden'&&crop.pointer==='none',JSON.stringify(crop));assert.ok(gate.box[2]<=page.viewportSize().width+1);
   const chestGlyph=await atlas(page,'.tb-gates-shortcuts [data-gate-glyph="chest"]','selected-reference',null,'map-gates');assert.ok(parseFloat(chestGlyph.size)>100&&chestGlyph.rect.every(x=>x>0));
   await quiet();await screenshot('map-art');
   await tap('[data-action="open-rewards"]');
   const chest=await currentArt(page,'.tb-activity-rewards .tb-gates-activity-art img','map-gates/reward-vault.webp');assert.equal(chest.fit,'cover');
   assert.ok(await page.locator('[data-action="claim-reward"]').isEnabled());
   await quiet();await screenshot('reward-art');
   await tap('[data-action="close-activity"]');await dismiss();
   await page.locator('.tb-gates-floor-seal').first().waitFor();
 }else if(domain==='profile'){
   phase('actual profile header');
   await dock('profile');await dismiss();
   const scope='#tbRpg .tb-v2[data-screen="profile"]';
   await tap(scope+' .tb-sheet-tabs button[data-tab="gear"]');await dismiss();
   const gear=scope+' .tb-forge-equipment';await page.locator(gear).waitFor();
   const heroArt=await currentArt(page,gear+' .tb-forge-hero>img',/assassin/i);assert.equal(heroArt.fit,'contain');
   const slots=page.locator(gear+' .tb-forge-slot[data-slot-index]');await slots.first().waitFor();
   const painted=await slots.evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect(),im=el.querySelector('.tb-paper-slot-art img');return{slot:el.dataset.slotIndex,filled:el.classList.contains('is-filled'),src:im?.getAttribute('src'),w:r.width,h:r.height,label:el.getAttribute('aria-label')}}));
   assert.equal(new Set(painted.map(x=>x.slot)).size,9,JSON.stringify(painted));assert.ok(painted.every(x=>x.w>0&&x.h>0&&x.src&&x.label&&(!x.filled?x.src.includes('/gothic/slots/'):true)),JSON.stringify(painted));
   for(const p of painted){const sel=gear+' .tb-forge-slot[data-slot-index="'+p.slot+'"] .tb-paper-slot-art img';await page.waitForFunction(sel=>{const im=document.querySelector(sel);return im?.complete&&im.naturalWidth>0},sel,{timeout:10000,polling:100});}
   await screenshot('profile-art',{selector:gear+' .tb-paper-doll-grid'});
 }else if(domain==='battle'){
   phase('actual enemy intent preserves text and accessible forecast');
   await page.evaluate(()=>window.TowerboundBalanceQA.startStage(1));
   await dismiss();
   const intent=page.locator('.new-enemy-intent').first();await intent.waitFor();
   const name=await intent.getAttribute('aria-label');
   assert.ok(name&&name.length>0);
   const icon=intent.locator('.tb-perspective-intent-art');await icon.waitFor();await page.waitForFunction(()=>{const im=document.querySelector('.new-enemy-intent .tb-perspective-intent-art');return im?.complete&&im.naturalWidth>0},null,{timeout:10000,polling:100});const info=await icon.evaluate(e=>{const r=e.getBoundingClientRect();return{src:e.getAttribute('src'),w:e.naturalWidth,h:e.naturalHeight,box:[r.width,r.height],fit:getComputedStyle(e).objectFit}});const action=await intent.evaluate(e=>{const idx=Number(e.closest('.new-enemy-item')?.dataset.target),live=TowerboundBalanceQA.inspect().battle.enemies.find(x=>x.index===idx);return live?.intent?.type||'';});const expected=/poison/.test(action)?'poison.webp':/bleed|drain/.test(action)?'blood.webp':/shield|guard|defend|brace/.test(action)?'shield-ornate-dark.png':/heal|cleanse/.test(action)?'effect-health.webp':/summon/.test(action)?'skull.webp':/attack|heavy|double|quake|feint/.test(action)?'axe.webp':'arcane.webp';assert.ok(info.src.endsWith('/'+expected),JSON.stringify({action,src:info.src,expected}));assert.ok(info.w>0&&info.h>0&&info.box.every(x=>x>=12)&&info.fit==='contain',JSON.stringify(info));
   const copy=await intent.locator('.tb-perspective-intent-copy').innerText();assert.ok(copy.trim().length>0,'actual readable enemy intent label');
   await page.waitForFunction(()=>{const im=document.querySelector('.new-enemy-img');return im?.complete&&im.naturalWidth>0},null,{timeout:10000,polling:100});
   await screenshot('battle-art');
 }
}});}catch(e){failures.push(domain+': '+String(e));}}assert.deepEqual(failures,[],'all current art scene journeys');})().catch(e=>{console.error(e);process.exitCode=1;});
