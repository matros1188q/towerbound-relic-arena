'use strict';
const assert=require('node:assert/strict'),{runNative}=require('./visual210-p2-native.cjs');
if(process.env.TB_CHROMIUM_PATH){const {chromium}=require('playwright'),launch=chromium.launch.bind(chromium);chromium.launch=opts=>launch({...opts,executablePath:process.env.TB_CHROMIUM_PATH,args:[...(opts.args||[]),'--disable-dev-shm-usage','--disable-gpu']});}
runNative({domain:'battle-potion-art',fixture:async({page,hero,dismiss,tap,screenshot,phase,viewport})=>{
 await hero({classId:'assassin',branch:'bleed',level:10,name:'Лекарь Аудит'});await dismiss();
 phase('real combat potion art and actual healing tap');
 await page.evaluate(()=>{const q=TowerboundBalanceQA,e=q.engine(),c=e.state.characters[0];c.run.active=true;c.run.lastPotionStage=null;c.run.playerHp=Math.floor(e.maxHp(c)/2);
 c.bag=c.bag.filter(i=>i.type!=='healing_potion');c.bag.unshift({id:'audit-potion',type:'healing_potion',name:'Большое зелье лечения',healFraction:.35,quantity:2});q.startStage(1);});
 await page.locator('.tb-battle-potion').waitFor({state:'visible'});await page.waitForTimeout(600);
 const before=await page.evaluate(async()=>{const q=TowerboundBalanceQA,c=q.engine().state.characters[0],button=document.querySelector('.tb-battle-potion'),im=button.querySelector('img');await im.decode();const r=button.getBoundingClientRect(),a=im.getBoundingClientRect();return {src:im.getAttribute('src'),w:im.naturalWidth,rect:r.toJSON(),art:a.toJSON(),hp:c.run.playerHp,max:q.engine().maxHp(c),quantity:button.querySelector('b').textContent,disabled:button.disabled,style:{position:getComputedStyle(im).position,top:getComputedStyle(im).top,left:getComputedStyle(im).left,margin:getComputedStyle(im).margin,transform:getComputedStyle(im).transform,gridArea:getComputedStyle(im).gridArea,parent:im.offsetParent?.className,buttonPosition:getComputedStyle(button).position,padding:getComputedStyle(button).padding,buttonDisplay:getComputedStyle(button).display,buttonGrid:getComputedStyle(button).gridTemplateAreas}};});
 assert.match(before.src,/C11_03_large_healing_potion\.png$/);assert.ok(before.w>0&&before.art.width>=34&&before.art.height>=34,JSON.stringify(before));
 assert.ok(before.art.left>=before.rect.left-1&&before.art.right<=before.rect.right+1&&before.art.top>=before.rect.top-1&&before.art.bottom<=before.rect.bottom+1,JSON.stringify(before));
 assert.ok(before.rect.x>=0&&before.rect.right<=viewport.width&&before.rect.height>=40&&before.hp<before.max&&!before.disabled,JSON.stringify(before));assert.equal(before.quantity,'2');
 await screenshot('battle-potion-before');await tap('.tb-battle-potion');await page.waitForFunction(before=>TowerboundBalanceQA.engine().state.characters[0].run.playerHp>before,before.hp,{timeout:8000});
 const after=await page.evaluate(()=>{const c=TowerboundBalanceQA.engine().state.characters[0],b=document.querySelector('.tb-battle-potion');return {hp:c.run.playerHp,quantity:c.bag.find(i=>i.id==='audit-potion')?.quantity,disabled:b.disabled};});
 assert.equal(after.quantity,1);assert.ok(after.hp>before.hp&&after.hp<=before.max);assert.ok(after.disabled);
 await screenshot('battle-potion-used');console.log('POTION_NATIVE_PASS',JSON.stringify({viewport,before,after}));
}});
