'use strict';
const assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
async function checkGroups(page){
 const groups=page.locator('.tb-shop-overlay .tb-shop-group-heading[data-v210-material]');
 await groups.first().waitFor({state:'visible',timeout:10000});
 assert.ok(await groups.count()>0);
 const rows=await groups.evaluateAll(nodes=>nodes.map(el=>{
  const h3=el.querySelector('h3'),p=el.querySelector('p'),count=el.querySelector('small');
  const r=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom}};
  return {title:h3.textContent,copy:p.textContent,count:count.textContent,shelf:getComputedStyle(el,'::before').content,divider:getComputedStyle(h3,'::after').content,border:getComputedStyle(el).borderImageSource,outer:r(el),h3:r(h3),p:r(p),countBox:r(count)};
 }));
 for(const row of rows){
   assert.equal(row.shelf,'none',row.title+' old shelf no longer paints over text');
   assert.equal(row.divider,'none',row.title+' obstructive title divider gone');
   assert.equal(row.border,'none',row.title+' old border-image gone');
   assert.ok(row.copy&&/^\d+\s+ТОВАР/.test(row.count),JSON.stringify(row));
   assert.ok(row.h3.bottom<=row.p.y+1&&row.h3.right<=row.countBox.x+1&&row.p.right<=row.countBox.x+1,JSON.stringify(row));
   assert.ok(row.p.bottom<=row.outer.bottom+1&&row.countBox.right<=row.outer.right+1,JSON.stringify(row));
 }
}
async function checkPotions(page,expected){
 const cards=page.locator('.tb-shop-overlay .tb-shop-item:has(.tb210-potion-art)');
 for(let i=0;i<await cards.count();i++){
  await cards.nth(i).evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await cards.nth(i).locator('.tb210-potion-art').evaluate(img=>img.decode());
 }
 // Native Safari can briefly sample a transformed/zoomed commerce panel immediately
 // after touch and scrollIntoView. Wait for its actual rendered purchase targets to
 // recover their real layout size; do not lower or bypass the hit-size gate.
 await page.waitForTimeout(550);
 try{await page.waitForFunction(()=>[...document.querySelectorAll('.tb-shop-overlay .tb-shop-item:has(.tb210-potion-art) [data-shop-buy]')].every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=37.5}),null,{timeout:3500});}
 catch(e){console.error('MARKED_SHOP_GEOMETRY',JSON.stringify(await page.locator('.tb-shop-overlay .tb-shop-item:has(.tb210-potion-art) [data-shop-buy]').first().evaluate(b=>{const parents=[];for(let n=b;n&&parents.length<9;n=n.parentElement){const s=getComputedStyle(n),r=n.getBoundingClientRect();parents.push({cls:n.className,width:r.width,height:r.height,offset:[n.offsetWidth,n.offsetHeight],transform:s.transform,scale:s.scale,zoom:s.zoom,animation:s.animationName})}return {parents,vv:window.visualViewport?{scale:visualViewport.scale,width:visualViewport.width,height:visualViewport.height}:null,inner:[innerWidth,innerHeight]}})));throw e;}
 const rows=await cards.evaluateAll(async nodes=>{
  const r=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom}};
  return await Promise.all(nodes.map(async card=>{
   const img=card.querySelector('.tb210-potion-art'),badge=card.querySelector('.tb-item-art-badge'),frame=card.querySelector('.tb-shop-item-art-frame'),button=card.querySelector('[data-shop-buy]'),price=card.querySelector('.tb-shop-item-buy strong');
   await img.decode();return {id:button.dataset.shopBuy,url:img.getAttribute('src'),width:img.naturalWidth,height:img.naturalHeight,frame:r(frame),art:r(img),badge:r(badge),percent:badge.textContent,price:price.textContent,button:r(button)};
  }));
 });
 assert.equal(rows.length,expected.length);
 for (const id of expected){
  const row=rows.find(x=>x.id===id);assert.ok(row,id);
  const [kind,pct]=id.split('_');assert.equal(row.percent,pct+'%');
  assert.match(row.url,new RegExp('potion-'+kind+'-'+pct+'\\.webp$'));
  assert.ok(row.width>100&&row.height>100&&row.art.w>20&&row.art.h>25&&row.price.trim(),JSON.stringify(row));
  assert.ok(row.art.bottom<=row.badge.y+1&&row.badge.bottom<=row.frame.bottom+1&&row.art.x>=row.frame.x-1&&row.art.right<=row.frame.right+1,JSON.stringify(row));
  assert.ok(row.button.w>=44&&row.button.h>=38,JSON.stringify(row));
 }
 return rows;
}
runNative({domain:'marked-shop-fix',fixture:async({page,hero,dock,dismiss,tap,screenshot,phase,point})=>{
 await hero({classId:'assassin',branch:'bleed',level:51,name:'QA магазин'});
 await page.evaluate(()=>{const e=window.TowerboundRework;e.state.characters[0].silver=100000;e.state.account.diamonds=1000;window.TowerboundReworkUI.showMap()});
 await dismiss();await dock('shop');await page.locator('.tb-shop-overlay').waitFor();
 phase('all groups without decorative obstructions');await checkGroups(page);
 phase('actual silver consumables');for(const [cat,ids] of [['heal',['heal_10','heal_25']],['xp',['xp_10','xp_20']],['drop',['drop_20','drop_50']]]){
  await dismiss();await tap('[data-shop-tab="'+cat+'"]');await page.waitForTimeout(400);await checkGroups(page);await checkPotions(page,ids);
  if(cat==='heal'){await page.locator('[data-shop-buy="heal_10"]').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));await point('[data-shop-buy="heal_10"]');await screenshot('marked-shop-healing',{selector:'.tb-shop-group-heading'});}
 }
 await tap('[data-shop-currency="diamond"]');
 phase('actual diamond consumables');for(const [cat,ids] of [['heal',['heal_35','heal_50']],['xp',['xp_50','xp_100']],['drop',['drop_75','drop_100']]]){
  await dismiss();await tap('[data-shop-tab="'+cat+'"]');await page.waitForTimeout(400);await checkGroups(page);await checkPotions(page,ids);
  if(cat==='heal')await screenshot('marked-shop-vip-healing',{selector:'.tb-shop-group-heading'});
 }
 await tap('[data-shop-tab="all"]');await checkGroups(page);
 await page.evaluate(()=>window.TowerboundRework.state.account.diamonds);
 }});
