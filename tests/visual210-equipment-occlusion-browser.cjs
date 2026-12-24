'use strict';
// Regression for screenshot IMG_8085: real nine equipped assets with mixed
// rarities/levels, no glyph or marker covering art/name, +10 genuinely purple.
const assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const scope='#tbRpg .tb-v2[data-screen="profile"]',grid=scope+' .tb-paper-doll-grid';
runNative({domain:'equipment-occlusion',fixture:async({page,hero,dock,dismiss,tap,screenshot,phase,motion})=>{
 const quiet=async()=>{const ordinary='.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden),.tb-polish-backdrop.tb-levelup-burst,.tb-level-up-modal';for(let t=0;t<12;t++){await dismiss();if(!await page.locator(ordinary).filter({visible:true}).count()){await page.waitForTimeout(140);if(!await page.locator(ordinary).filter({visible:true}).count())return}await page.waitForTimeout(100)}throw Error('real ordinary dialog blocks equipment');};
 await hero({classId:'assassin',branch:'poison',level:25});await quiet();
 phase('equip real nine mixed class gear pieces via existing engine');
 const entries=await page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0],slots=['weapon','chest','head','boots','hands','amulet','offhand','ring','belt'];
 const names=['Кинжал тени','Жилет ночи','Маска тени','Сапоги тени','Перчатки тени','Амулет тени','Парный кинжал','Кольцо тени','Пояс тени'];
 const ranks=['Эпическая','Редкая','Легендарная','Обычная','Богоподобная','Эпическая','Редкая','Легендарная','Обычная'];const levels=[10,3,6,9,12,13,16,2,0];
 for(let i=0;i<slots.length;i++){const slot=slots[i],item={id:'qa-occlusion-'+slot,name:names[i],classId:'assassin',branchId:'poison',slot,type:'equipment',rarity:ranks[i],itemLevel:25,refine:levels[i],stats:{attack:10,health:25,defense:10},socketsAvailable:1,installedGems:[]};if(slot==='weapon')item.weaponType='dagger';if(slot==='offhand')item.offhandType='weapon';c.bag.push(item);E.equipItem(c.id,item.id)}
 return{set:E.getSetBonuses(c.id),gear:c.gear.map(i=>({id:i.id,refine:i.refine,rarity:i.rarity,name:i.name}))};});
 assert.equal(entries.set.pieces,9);assert.equal(entries.set.complete,true);assert.equal(entries.set.rarity,'Обычная');assert.equal(entries.gear[0].refine,10);
 await dock('profile');await quiet();
 // Same production top profile navigation as ordinary phone.
 for(let i=0;i<3;i++){if(await page.locator(scope+' .tb-sheet-subnav [data-tab="gear"][aria-current="page"]').count())break;await quiet();await tap(scope+' .tb-sheet-tabs button[data-tab="gear"]');}
 await page.locator(grid+' .tb-paper-slot[data-tbv2138-set="complete"]').first().waitFor();
 phase('actual art decoded, no center badge or covering decoration');
 await page.locator(grid).evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
 const nodes=page.locator(grid+' .tb-paper-slot.is-filled');assert.equal(await nodes.count(),9);
 // Force each actual lazy image into viewport and await decode. No source or DOM replacement.
 for(let i=0;i<9;i++){const n=nodes.nth(i);await n.evaluate(e=>e.scrollIntoView({block:'nearest',behavior:'instant'}));await n.locator('img.tb-equipment-item-art').waitFor({state:'visible'});await n.locator('img.tb-equipment-item-art').evaluate(async img=>{await img.decode()});}
 const cells=await nodes.evaluateAll(els=>els.map(el=>{
  const art=el.querySelector('.tb-paper-slot-art img.tb-equipment-item-art'),title=el.querySelector(':scope > b'),meta=el.querySelector(':scope > em'),frame=el.querySelector('.tbv210-gear-frame'),engrave=el.querySelector('.tbv210-engraving'),rim=el.querySelector('.tbv210-refine-rim'),trace=el.querySelector('.tbv2135-trace');
  const r=e=>{const x=e.getBoundingClientRect();return{x:x.x,y:x.y,w:x.width,h:x.height,b:x.bottom,r:x.right}};
  const s=getComputedStyle(el),f=getComputedStyle(frame);
  return{id:el.dataset.itemSelect,name:title.textContent,meta:meta.textContent,src:art.currentSrc,loaded:art.naturalWidth>0,art:r(art),title:r(title),metaRect:r(meta),card:r(el),opacity:getComputedStyle(art).opacity,visibility:getComputedStyle(art).visibility,frame:f.backgroundImage,frameBorder:f.borderTopWidth,framePointer:f.pointerEvents,frameShadow:f.boxShadow,engrave:getComputedStyle(engrave).display,duplicate:getComputedStyle(rim).display,clasp:!!el.querySelector('.tbv2138-clasp'),outline:s.outlineStyle,trace:trace?{background:getComputedStyle(trace).backgroundImage,border:getComputedStyle(trace).borderTopWidth}:null,glow:s.getPropertyValue('--tb-refine-edge').trim(),shadow:s.boxShadow,band:el.dataset.refineGlow};
 }));
 assert.deepEqual(cells.map(x=>x.band),['purple','light-blue','dark-blue','dark-blue','purple','light-red','bright-red','normal','normal']);
 assert.deepEqual(cells.map(x=>x.glow),['#bd83ff','#90e9ff','#4465f5','#4465f5','#bd83ff','#ff909b','#ff343e','','']);
 for(const c of cells){
  assert.ok(c.loaded&&!/\/relics\/rune\.png|placeholder/i.test(c.src),'actual artwork must load '+JSON.stringify(c));
  assert.ok(c.art.w>=24&&c.art.h>=24&&c.title.w>0&&c.title.h>0&&c.metaRect.h>0,'art and text retain space '+JSON.stringify(c));
  assert.ok(c.art.b<=c.title.y+1,'art must not overlap item name '+JSON.stringify(c));
  assert.ok(c.title.b<=c.metaRect.y+1,'item name must not overlap rarity/refine '+JSON.stringify(c));
  assert.ok(c.title.y>=c.card.y-1&&c.metaRect.b<=c.card.b+1,'labels inside actual card '+JSON.stringify(c));
  assert.equal(c.opacity,'1');assert.equal(c.visibility,'visible');assert.equal(c.frame,'none');assert.equal(c.frameBorder,'1px');assert.equal(c.framePointer,'none');assert.equal(c.frameShadow,'none');assert.equal(c.engrave,'none');assert.equal(c.clasp,false);assert.notEqual(c.outline,'solid','no duplicate gold complete-set cover');
  if(c.band!=='normal'){assert.equal(c.duplicate,'none');assert.match(c.shadow,/1\.5px/);}
 }
 assert.equal(cells[0].trace?.background,'none');assert.equal(cells[0].trace?.border,'1px');assert.match(cells[0].meta,/\+10/);
 const badge=await page.locator('.tb-equipment-set-panel.is-complete>header h3').evaluate(el=>({image:getComputedStyle(el,'::before').backgroundImage,width:getComputedStyle(el,'::before').width,header:el.closest('header').textContent}));
 assert.match(badge.image,/seal.webp/);assert.equal(badge.width,'15px');assert.match(badge.header,/9\s*\/\s*9/);
 console.log('EQUIPMENT_OCCLUSION_NATIVE',JSON.stringify(cells));
 await screenshot('equipment-9-of-9-mixed',{selector:grid});
 await screenshot('equipment-dagger-plus10-purple',{selector:grid+' [data-slot-index="0"]'});
 await screenshot('equipment-complete-badge-outside-items',{selector:scope+' .tb-equipment-set-panel.is-complete'});
 // Native tap remains on the actual +10 dagger control and opens the correct item.
 await quiet();await tap(grid+' [data-item-select="qa-occlusion-weapon"]');
 await page.locator(scope+' .tb-item-detail-sheet [data-refine-item="qa-occlusion-weapon"]').waitFor();
 const after=await page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0];return{set:E.getSetBonuses(c.id),gear:c.gear.map(i=>({id:i.id,refine:i.refine,rarity:i.rarity,name:i.name}))}});assert.deepEqual(after,entries,'visuals leave equipped item identities/values/set intact');
 await screenshot('equipment-dagger-detail',{selector:scope+' .tb-item-detail-sheet'});
}}).catch(e=>{console.error(e);process.exitCode=1;});
