'use strict';
const assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const {fakeCloud}=require('./visual210-p4-social-cloud.cjs');
const scene=process.env.TB_SOC_SCENE||'guild';
const unknown='{user_id:"qa-unknown",nickname:"Неизвестный герой QA",class:"unknown",battle_power:30000,max_stage:70,since:"2026-01-01T00:00:00Z"},';
const source=fakeCloud.toString().replace('const friends=[','const friends=['+unknown).replace('const ranking=[','const ranking=['+unknown);
const cloudBody='('+source+')();';
async function painted(page,sel,atlas,pseudo){
 const loc=page.locator(sel).filter({visible:true}).first();await loc.waitFor({state:'visible',timeout:10000});
 const data=await loc.evaluate(async(el,pseudo)=>{const s=getComputedStyle(el,pseudo||null),u=s.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];if(!u)return {u:null,css:s.backgroundImage,w:0,h:0,box:[el.offsetWidth,el.offsetHeight]};const im=new Image();im.src=u;await im.decode();return {u,w:im.naturalWidth,h:im.naturalHeight,box:[el.offsetWidth,el.offsetHeight]}},pseudo);
 assert.match(data.u||JSON.stringify(data),new RegExp(atlas));assert.ok(data.w>100&&data.h>100&&data.box.every(x=>x>0),JSON.stringify(data));
}
runNative({domain:'art-social-'+scene,cloudBody,fixture:async({page,hero,dock,tap,dismiss,screenshot,phase})=>{
 await hero({classId:'assassin',branch:'poison',level:25,name:'QA'});await dismiss();await dock('community');
 const panel='#socPanel';await page.waitForFunction(()=>document.querySelector('#socPanel')?.dataset.tab==='home');await page.waitForTimeout(300);
 if(scene==='guild'){
  phase('actual guild shortcuts and treasury read');
  await tap(panel+' [data-soc="open-guild"]');await page.locator(panel+' [data-guild="enter"]').waitFor();await tap(panel+' [data-guild="enter"]');
  await painted(page,'.tbg-shortcuts [data-tb-art-token="letter"]','asset-polish/social.webp');
  await painted(page,'.tbg-shortcuts [data-tb-art-token="chest"]','asset-polish/foundation.webp');
  await screenshot('guild-illustrated-overview',{selector:'.tbg-shortcuts'});
  await tap('.tbg-nav [data-tab="treasury"]');
  await painted(page,'.tbg-wallet [data-tb-art-token="silver-pile"]','asset-polish/social.webp');
  await painted(page,'.tbg-wallet [data-tb-art-token="gem"]','asset-polish/foundation.webp');
  assert.match(await page.locator('.tbg-wallet').innerText(),/24\s?200/);
  await screenshot('guild-illustrated-wallet',{selector:'.tbg-wallet'});
 }else if(scene==='rating'){
  phase('real ranking renderer, explicitly unknown test class');
  await tap(panel+' [data-soc="open-rating"]');await page.locator('.soc-rating-avatar.is-unknown').waitFor();
  await painted(page,'.soc-rating-avatar.is-unknown','asset-polish/social.webp');
  const actual=page.locator('img.soc-rating-avatar').first();await actual.waitFor();assert.match(await actual.getAttribute('src'),/characters\/portraits\//);
  await screenshot('rating-illustrated-fallback',{selector:'.soc-rating-avatar.is-unknown'});
 }else if(scene==='friends'){
  phase('actual friends read with known and unknown class');
  await tap(panel+' [data-soc="open-friends"]');
  await painted(page,'.tbf-avatar[data-friend-class="unknown"]','asset-polish/social.webp');
  await painted(page,'.tbf-avatar[data-friend-class="bishop"]','characters/portraits/portrait-bishop','::after');
  await screenshot('friends-illustrated-fallback',{selector:'.tbf-avatar[data-friend-class="unknown"]'});
 }
}});
