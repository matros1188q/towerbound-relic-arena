'use strict';
const assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const {fakeCloud}=require('./visual210-p4-social-cloud.cjs');
const scenes=process.env.TB_SOC_SCENE?[process.env.TB_SOC_SCENE]:['guild','rating','friends'];assert.ok(scenes.every(x=>['guild','rating','friends'].includes(x)));
const unknown='{user_id:"qa-unknown",nickname:"Неизвестный герой QA",class:"unknown",battle_power:30000,max_stage:70,since:"2026-01-01T00:00:00Z"},';
const source=fakeCloud.toString().replace('const friends=[','const friends=['+unknown).replace('const ranking=[','const ranking=['+unknown).replace('tb_guild_snapshot:guild','tb_hero_guild_snapshot:{...guild,members:guild.members.map(m=>({...m,character_id:m.user_id===uid?args.p_character_id:m.user_id+"-hero"}))}').replace('tb_guild_class_task_status:','tb_hero_guild_class_task_status:');
const cloudBody='('+source+')();';
async function painted(page,sel,atlas,pseudo){
 const loc=page.locator(sel).filter({visible:true}).first();await loc.waitFor({state:'visible',timeout:10000});
 const data=await loc.evaluate(async(el,pseudo)=>{const s=getComputedStyle(el,pseudo||null),u=s.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];if(!u)return {u:null,css:s.backgroundImage,w:0,h:0,box:[el.offsetWidth,el.offsetHeight]};const im=new Image();im.src=u;await im.decode();return {u,w:im.naturalWidth,h:im.naturalHeight,box:[el.offsetWidth,el.offsetHeight]}},pseudo);
 assert.match(data.u||JSON.stringify(data),new RegExp(atlas));assert.ok(data.w>100&&data.h>100&&data.box.every(x=>x>0),JSON.stringify(data));
}
(async()=>{const failures=[];for(const scene of scenes){try{await runNative({domain:'art-social-'+scene,cloudBody,fixture:async({page,hero,dock,tap,dismiss,screenshot,phase})=>{
 await hero({classId:'assassin',branch:'poison',level:25,name:'QA'});await dismiss();await dock('community');
 const panel='#socPanel';await page.waitForFunction(()=>document.querySelector('#socPanel')?.dataset.tab==='home');await page.waitForTimeout(300);
 if(scene==='guild'){
  phase('actual guild shortcuts and treasury read');
  await tap(panel+' [data-soc="open-guild"]');await page.locator(panel+' [data-guild-view="boss"]').waitFor();await tap(panel+' .tbg-nav [data-tab="overview"]');await page.locator(panel+' [data-guild-view="overview"]').waitFor();assert.ok(await page.evaluate(()=>window.__communityCalls.some(x=>x.name==='tb_hero_guild_snapshot'&&x.args.p_character_id===TowerboundRework.state.activeCharacterId)));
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
  await tap(panel+' [data-soc="open-rating"]');const unknownRow=page.locator('.tb-rank-row').filter({hasText:'Неизвестный герой QA'});await unknownRow.waitFor();const fallback=unknownRow.locator('.tb-rank-class-unknown');await fallback.waitFor();assert.ok((await fallback.innerText()).trim(),'unknown class gets explicit textual fallback');assert.equal(await unknownRow.locator('img.soc-rating-avatar').count(),0,'never assign a different real class to an unknown profile');const actual=page.locator('.tb-rank-list img.soc-rating-avatar').first();await actual.waitFor();assert.match(await actual.getAttribute('src'),/characters\/portraits\//);await page.waitForFunction(()=>{const im=document.querySelector('.tb-rank-list img.soc-rating-avatar');return im?.complete&&im.naturalWidth>0},null,{timeout:10000,polling:100});
  await screenshot('rating-illustrated-fallback',{selector:'.tb-rank-class-unknown'});
 }else if(scene==='friends'){
  phase('actual friends read with known and unknown class');
  await tap(panel+' [data-soc="open-friends"]');const unknownRow=page.locator('.tbf-profile').filter({hasText:'Неизвестный герой QA'});await unknownRow.waitFor();const u=unknownRow.locator('.tbf-avatar[data-friend-class=""]');await u.waitFor();assert.equal(await u.locator('.tbf-initial').innerText(),'Н');assert.equal(await u.locator('img.tbf-portrait-art').count(),0,'unknown class does not impersonate a class');const real=page.locator('.tbf-avatar[data-friend-class="bishop"] img.tbf-portrait-art').first();await real.waitFor();assert.match(await real.getAttribute('src'),/characters\/portraits\/portrait-bishop\.webp/);await page.waitForFunction(()=>{const im=document.querySelector('.tbf-avatar[data-friend-class="bishop"] img');return im?.complete&&im.naturalWidth>0},null,{timeout:10000,polling:100});await screenshot('friends-illustrated-fallback',{selector:'.tbf-avatar[data-friend-class=""]'});

 }
}});}catch(e){failures.push(scene+': '+String(e));}}assert.deepEqual(failures,[],'all current social art scenes');})().catch(e=>{console.error(e);process.exitCode=1;});
