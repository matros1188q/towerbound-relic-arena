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
 const scope='#tbRpg .tb-v2[data-screen="map"]',btn=scope+' .tb-gates-start[data-action="start"]';
 const quiet=async()=>{for(let i=0;i<10;i++){await dismiss();await page.waitForTimeout(180);if(!await page.locator('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden),.tb-level-up-modal,.tb-levelup-burst').filter({visible:true}).count()){await page.waitForTimeout(180);if(!await page.locator('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden),.tb-level-up-modal,.tb-levelup-burst').filter({visible:true}).count())return}}throw Error('ordinary popup remains visible')};
 if(mode==='route'){
   await page.evaluate(()=>window.__markedMapQA.floor(172,191,true));
   await page.locator(scope+' .tb-gates-start[data-action="start"]').waitFor();
   await quiet();
 phase('actual touch starts expedition');
 const graph=page.locator('.tb-living-tower .tb-lt-screen');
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
  const root=document.querySelector('#tbRpg .tb-v2[data-screen="map"]'),q=s=>root.querySelector(s),cta=q('.tb-gates-start'),plate=q('.tb-gates-floor'),scene=q('.tb-gates-scene'),tower=q('.tb-gates-scene-art'),portrait=q('.tb-home-avatar>img'),avatar=q('.tb-home-avatar'),name=q('.tb-home-profile-copy>b'),record=plate.querySelector('[role="progressbar"]'),stats=q('.tb-gates-stat-row'),rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
  const e=TowerboundBalanceQA.engine(),c=e.state.characters[0],combat=e.getCombatStats(c);await Promise.all([portrait.decode(),tower.decode()]);
  return {cta:{rect:rect(cta),label:cta.getAttribute('aria-label'),copy:cta.innerText},plate:{rect:rect(plate),floor:q('.tb-gates-floor-seal strong').textContent,record:Number(record.getAttribute('aria-valuenow')),recText:q('.tb-gates-progress-label').textContent,aria:plate.getAttribute('aria-label')},tower:{rect:rect(tower),scene:rect(scene),src:tower.getAttribute('src'),width:tower.naturalWidth,height:tower.naturalHeight,clip:getComputedStyle(scene).overflow,pointer:getComputedStyle(tower).pointerEvents,chapter:q('.tb-gates-title>span').textContent},avatar:{portrait:rect(portrait),source:portrait.currentSrc,level:avatar.querySelector('i').textContent,name:name.textContent,decoded:portrait.naturalWidth},stats:{box:rect(stats),values:[...stats.querySelectorAll('.tb-gates-stat b')].map(b=>Number(b.textContent.replace(/\s/g,''))),expected:[e.combatPower(c),Number(combat.attack||0),Math.max(1,Number(combat.maxHp)||Number(e.maxHp(c))||1),Number(combat.defense||0)]},difficulty:q('.tb-gates-select-mode select').disabled};
 });
 for(const active of [false,true]){
  phase('actual '+(active?'continued':'new')+' run and compact current floor');await page.evaluate(a=>window.__markedMapQA.floor(172,191,a),active);await page.locator(scope+' .tb-gates-scene-art').waitFor();
  await quiet();const p=await probe();console.log('MARKED_CURRENT_MAP',JSON.stringify(p));
  assert.equal(p.cta.label,active?'Продолжить забег':'В бой');assert.match(p.plate.floor,/^172\s*\/\s*250$/);assert.equal(p.plate.record,191);assert.match(p.plate.recText,/191\s*\/\s*250/);assert.match(p.plate.aria,/172/);
  assert.ok(p.cta.rect.h>=44&&p.cta.rect.w>260&&p.plate.rect.bottom<=p.tower.scene.bottom+1&&p.tower.scene.bottom<=p.stats.box.y+2&&p.stats.box.bottom<=p.cta.rect.y+2,'floor/scene/stats/CTA do not obscure one another: '+JSON.stringify(p));
  assert.match(p.tower.src,/map-gates\/selected-reference\.webp$/);assert.ok(p.tower.width>0&&p.tower.height>0);assert.equal(p.tower.clip,'hidden');assert.equal(p.tower.pointer,'none');assert.match(p.tower.chapter,/ГЛАВА 4 \/ 5/);
  assert.ok(p.avatar.decoded>0&&p.avatar.portrait.w>=24);assert.match(p.avatar.source,/assassin/i);assert.equal(p.avatar.level,'51');assert.equal(p.avatar.name,'МАТРОС QA');assert.deepEqual(p.stats.values,p.stats.expected);assert.equal(p.difficulty,active);
  await point(btn,{scroll:false});await screenshot(active?'marked-map-continued':'marked-map-new');
 }
 await quiet();await point(btn,{scroll:false});
 // Actual current start action must navigate to full-screen Living Tower.
 await tap(btn);await page.locator('.tb-living-tower .tb-lt-screen').waitFor({timeout:8000});assert.equal(await page.evaluate(()=>TowerboundRework.state.characters[0].run.expeditionMap.stage),172);
}});
