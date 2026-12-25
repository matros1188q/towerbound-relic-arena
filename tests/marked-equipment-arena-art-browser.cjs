'use strict';
// Exact two reported phone defects, using the real local game and isolated QA hero.
// No production session, state mutations from opening either preview, or purchase.
const assert=require('node:assert/strict'),{runNative}=require('./visual210-p2-native.cjs');
if(process.env.TB_CHROMIUM_PATH){const {chromium}=require('playwright'),launch=chromium.launch.bind(chromium);chromium.launch=opts=>launch({...opts,executablePath:process.env.TB_CHROMIUM_PATH,args:[...(opts.args||[]),'--disable-dev-shm-usage','--disable-gpu']});}
const kind=process.env.TB_MARKED_UI_TARGET||'gear';
assert.ok(['gear','arena'].includes(kind));
const snapshot=p=>p.evaluate(()=>{const e=TowerboundRework,c=e.state.characters[0];return JSON.stringify({gear:c.gear,bag:c.bag,silver:c.silver,pvpPoints:e.state.account.pvpPoints,classEpics:e.state.account.classEpics})});
runNative({domain:'marked-'+kind,fixture:async({page,phase,hero,dock,dismiss,tap,screenshot})=>{
 await hero({classId:'assassin',branch:'poison',level:52});await dismiss();
 if(kind==='gear'){
  phase('real equipped offhand details, no removal preview');
  await page.evaluate(()=>{const c=TowerboundRework.state.characters[0],slots=['weapon','chest','head','legs','hands','amulet','offhand','ring','belt'];
   c.gear=slots.map((slot,i)=>({id:'marked-gear-'+i,slot,name:'Эпический предмет QA',type:'equipment',rarity:'Эпическая',classId:'assassin',itemLevel:120,stats:{attack:131+i,health:1800+i*20,defense:45+i,damageBonus:.052,weaponDamage:30.3},refine:0,socketsAvailable:1,installedGems:[]}));
   c.run.playerHp=17873;
   window.TowerboundReworkUI.showMap();
  });
  const before=await snapshot(page);await dismiss();await dock('profile');await dismiss();await tap('.tb-sheet-tabs [data-tab="gear"]');await dismiss();
  await tap('.tb-paper-slot[data-item-select="marked-gear-6"]');
  const sheet=page.locator('.tb-item-detail-sheet');await sheet.waitFor();
  assert.equal(await sheet.locator('[data-equipment-preview="unequip"]').count(),0);
  assert.equal(await sheet.locator('[data-unequip-slot="6"]').count(),1);
  assert.ok(await sheet.locator('.tb-item-stats').count()>0,'regular item stats retained');
  await screenshot('marked-equipment-no-removal-comparison');
  assert.equal(await snapshot(page),before,'preview must remain read-only');
 }else{
  phase('real nine arena reward thumbnails, full unclipped art and prices unchanged');
  const before=await snapshot(page);await dismiss();
  const more=page.locator('.tb-home-more');await more.waitFor();if(!await more.evaluate(x=>x.open))await tap('.tb-home-more > summary');
  const arena=page.locator('.tb-map-pvp');await arena.waitFor();if(!await arena.evaluate(x=>x.open))await tap('.tb-map-pvp > summary');
  const products=arena.locator('.tb-system-product');assert.equal(await products.count(),9);
  await products.first().evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
  await page.waitForTimeout(250);
  const result=await products.evaluateAll(async nodes=>{const r=e=>{const b=e.getBoundingClientRect();return {left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height}};return await Promise.all(nodes.map(async el=>{
   const frame=el.querySelector('.tb-system-product-art'),wrap=frame.querySelector('.tb-item-art-wrap'),im=wrap.querySelector('img');await im.decode();
   return {id:el.querySelector('button').dataset.pvpBuy,button:el.querySelector('button').textContent,disabled:el.querySelector('button').disabled,text:el.querySelector('.tb-system-product-copy').textContent,src:im.getAttribute('src'),size:[im.naturalWidth,im.naturalHeight],frame:r(frame),wrap:r(wrap),art:r(im),fit:getComputedStyle(im).objectFit,minHeight:getComputedStyle(im).minHeight};
  }));});
  await screenshot('marked-arena-rewards');
  console.log('ARENA_ART_GEOMETRY',JSON.stringify(result));assert.equal(result.length,9);
  for(const row of result){
   assert.ok(!row.src.endsWith('/rune.png')&&row.size[0]>0&&row.size[1]>0,'must decode actual reward artwork '+JSON.stringify(row));
   for(const box of [row.wrap,row.art])assert.ok(box.top>=row.frame.top-1&&box.bottom<=row.frame.bottom+1&&box.left>=row.frame.left-1&&box.right<=row.frame.right+1,'art must fit entire thumbnail '+JSON.stringify(row));
   assert.ok(row.art.height>=row.frame.height*.75&&row.art.width>=row.frame.width*.75,'thumbnail should be substantially occupied '+JSON.stringify(row));
   assert.equal(row.fit,'contain');
   assert.match(row.text,row.id.startsWith('class_epic_')?/5000/:row.id==='pvp_talent_reset'?/300/:/100/);
  }
  assert.equal(await snapshot(page),before,'browsing rewards must not spend or purchase');
 }
}}).catch(e=>{console.error(e);process.exitCode=1});
