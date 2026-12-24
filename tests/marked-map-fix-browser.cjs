'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const intercept=({url,file})=>{
 if(url.pathname!=='/rpg-rework-ui.js')return null;
 const s=fs.readFileSync(file,'utf8'),marker='\n boot();\n';assert.equal(s.split(marker).length,2);
 return s.replace(marker,`\n window.__markedMapQA={floor(n,record,active){const c=live();c.progress.currentStage=n;c.progress.highestEver=record;c.run.active=active;c.run.stage=null;c.run.expeditionMap=null;selectedStage=n;screen="map";render();return c.id}};\n boot();\n`);
};
const mode=process.env.TB_MARKED_MAP_MODE||'geometry';
runNative({domain:'marked-map-8093-'+mode,intercept,fixture:async({page,hero,dismiss,tap,point,screenshot,phase})=>{
 await hero({classId:'assassin',branch:'bleed',level:51,name:'МАТРОС QA'});
 const scope='#tbRpg .tb-v2[data-screen="map"]',btn=scope+' .tb-home-start-button';
 const quiet=async()=>{for(let i=0;i<10;i++){await dismiss();await page.waitForTimeout(180);if(!await page.locator('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden),.tb-level-up-modal,.tb-levelup-burst').filter({visible:true}).count()){await page.waitForTimeout(180);if(!await page.locator('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden),.tb-level-up-modal,.tb-levelup-burst').filter({visible:true}).count())return}}throw Error('ordinary popup remains visible')};
 if(mode==='route'){
   await page.evaluate(()=>window.__markedMapQA.floor(172,191,true));
   await page.locator(scope+' .tb-home-start-button').waitFor();
   await quiet();
 phase('actual touch starts expedition');
 const graph=page.locator('.tb-expedition-overlay .tb-expedition-graph');
 await page.evaluate(()=>{window.__markedMapTouch=[];for(const type of ['touchstart','touchend','click'])document.addEventListener(type,e=>{const t=e.target?.closest?.('button,[data-action]');window.__markedMapTouch.push({type,action:t?.dataset?.action,cls:typeof t?.className==='string'?t.className:''})},{capture:true});});
 for(let attempt=0;attempt<3;attempt++){
  await quiet();await tap(btn);
  try{await graph.waitFor({state:'visible',timeout:5000});break;}
  catch(e){const trace=await page.evaluate(()=>({events:window.__markedMapTouch.slice(-9),screen:document.querySelector('#tbRpg .tb-v2')?.dataset.screen,toast:document.querySelector('.tb-toast')?.textContent,dialog:[...document.querySelectorAll('.tb-lira-pop,.tb-level-up-modal,.tb-expedition-overlay')].map(x=>({cls:x.className,hidden:x.getAttribute('aria-hidden'),visible:getComputedStyle(x).visibility})),stage:window.TowerboundRework.state.characters[0].progress.currentStage}));console.error('MARKED_CTA_TOUCH',JSON.stringify(trace));
   if(attempt===2||trace.screen!=='map')throw e;
   if(trace.events.some(x=>x.type==='click'&&x.action==='start')&&!trace.dialog.some(x=>x.cls.includes('lira')&&x.hidden!=='true'&&x.visible!=='hidden'))throw e;
  }
 }
 await graph.waitFor({state:'visible',timeout:1000});
   return;
 }
 const probe=async()=>page.evaluate(async()=>{
  const root=document.querySelector('#tbRpg .tb-v2[data-screen="map"]'),q=s=>root.querySelector(s),cta=q('.tb-home-start-button'),plate=q('.tb-home-floor-card'),tower=q('.tb210-cinema-silhouette'),portrait=q('.tb-home-avatar>img'),avatar=q('.tb-home-avatar'),name=q('.tb-home-profile-copy>b'),medal=q('.tb-home-sub>.tbv2134-medal'),record=plate.querySelector('progress'),rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}},css=(e,p)=>getComputedStyle(e,p||null),decode=async value=>{const u=value.match(/url\(["']?(.*?)["']?\)/)?.[1];if(!u)return null;const im=new Image();im.src=u;await im.decode();return{url:u,w:im.naturalWidth,h:im.naturalHeight}};
  await portrait.decode();
  return {cta:{rect:rect(cta),before:css(cta,'::before').content,after:css(cta,'::after').content,border:css(cta).borderTopWidth,shadow:css(cta).boxShadow,art:await decode(css(cta).backgroundImage),label:cta.getAttribute('aria-label')},plate:{rect:rect(plate),floor:q('.tb-home-floor-card strong').textContent,record:record.value,recText:plate.querySelector('.v210-tower-model').textContent},tower:{rect:rect(tower),image:await decode(css(tower).backgroundImage),position:css(tower).backgroundPosition,chapter:tower.dataset.tb210CinemaChapter,pointer:css(tower).pointerEvents},avatar:{image:await decode(css(avatar).backgroundImage),oldFrame:css(avatar,'::after').content,portrait:rect(portrait),source:portrait.currentSrc,level:avatar.querySelector('i').textContent},name:{actual:name.textContent,emblem:css(name,'::before').content,medal:medal&&css(medal).display},mini:css(plate.querySelector('.tb-art-tower-portrait')).display};
 });
 for(const active of [false,true]){
  phase('actual '+(active?'continued':'new')+' run and compact current floor');await page.evaluate(a=>window.__markedMapQA.floor(172,191,a),active);await page.locator(scope+' .tb210-cinema-silhouette[data-tb210-cinema-chapter="4"]').waitFor();await page.locator(scope+' .v210-tower-model progress').waitFor();
  await quiet();const p=await probe();console.log('MARKED_MAP',JSON.stringify(p));
  assert.equal(p.cta.before,'none');assert.equal(p.cta.after,'none');assert.equal(p.cta.border,'0px');assert.equal(p.cta.shadow,'none');assert.match(p.cta.art.url,/sheet-v4\/fight\.png|start-capsule-.*\.png/);assert.equal(p.cta.label,'В бой');assert.equal(p.plate.floor,'172');assert.equal(p.plate.record,191);assert.match(p.plate.recText,/191\s*\/\s*250/);
  assert.ok(p.plate.rect.bottom<=p.cta.rect.y+2,'floor card overlaps actual CTA: '+JSON.stringify(p));assert.ok(p.tower.rect.bottom<=p.cta.rect.y+2,'tower overlaps actual CTA: '+JSON.stringify(p));
  assert.match(p.tower.image.url,/asset-polish\/tower-cutout\.webp/);assert.equal(p.tower.pointer,'none');assert.equal(p.tower.chapter,'4');assert.equal(p.mini,'none');
  assert.match(p.avatar.image.url,/stats-ref\/avatar-ring.png/);assert.equal(p.avatar.oldFrame,'none');assert.ok(p.avatar.portrait.w>=24);assert.equal(p.avatar.level,'51');assert.equal(p.name.emblem,'none');assert.ok(p.name.medal===null||p.name.medal==='none');
  await point(btn,{scroll:false});await screenshot(active?'marked-map-continued':'marked-map-new');
 }
 await quiet();await point(btn,{scroll:false});
}});
