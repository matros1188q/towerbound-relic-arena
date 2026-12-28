'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
if(process.env.TB_CHROMIUM_PATH){
 const {chromium}=require('playwright'),launch=chromium.launch.bind(chromium);
 chromium.launch=opts=>launch({...opts,executablePath:process.env.TB_CHROMIUM_PATH,args:[...(opts.args||[]),'--disable-dev-shm-usage','--disable-gpu']});
}
const intercept=({url,file})=>url.pathname==='/rpg-rework-ui.js'?fs.readFileSync(file,'utf8').replace(' boot();',` window.auditBattleQA={
 prepare(boss,forbid=false){battle=null;const c=live(),stage=boss?5:1;c.progress.currentStage=stage;c.progress.highestEver=4;c.run.stage=null;c.run.expeditionMap=null;c.run.active=true;
 engine.beginStage(c.id,stage);engine.setExpeditionEncounter(c.id,'battle',boss,false);
 const base=c.run.stage.mobs[0];c.run.stage.mobs=boss?[base]:[0,1,2].map(index=>({...base,index}));c.run.stage.count=c.run.stage.mobs.length;c.run.stage.targetIndex=0;c.run.stage.enemyIndex=0;
 if(forbid){c.run.stage.temporaryEncounterType='tower';c.run.stage.temporaryBossNoPotion=true;}
 window.TowerboundBalanceQA.startStage(stage);if(boss){const b=battle.enemies[0];b.hp=b.maxHp*.69;updateBossPhase(b);planEnemyIntents();render();}
 if(!c.bag.some(x=>x.type==='healing_potion'))c.bag.push({id:'qa-potion',type:'healing_potion',quantity:1});render();
 },
 target:()=>battle.targetIndex, deadline(){battle.bossTurns=15;planEnemyIntents();render()}, speed:()=>battle.fastBattle,
 };boot();`):null;
runNative({domain:'audit-battle-ui',intercept,fixture:async({page,hero,tap,dismiss,phase,viewport})=>{
 await hero({classId:'dragonkin',branch:null,level:5,name:'QA Battle'});
 const failures=[];const check=(condition,label)=>{if(!condition)failures.push(label)};
 const layout=()=>page.locator('.new-enemy-item').evaluateAll(nodes=>nodes.map(e=>({id:e.dataset.target,x:e.offsetLeft,y:e.offsetTop,w:e.offsetWidth,h:e.offsetHeight,art:e.querySelector('img').offsetHeight,main:e.classList.contains('tb-formation-main')})));
 phase('ordinary trio targets');await page.evaluate(()=>auditBattleQA.prepare(false));await dismiss();
 await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(300);const first=await layout();await tap('.new-enemy-item[data-target="2"]',{scroll:false,vertical:.35});await page.waitForFunction(()=>auditBattleQA.target()===2);
 await page.waitForTimeout(300);const second=await layout();check(JSON.stringify(first)===JSON.stringify(second),'target changed visual order or layout');check(first.filter(x=>x.main).length===1,'missing stable main slot');
 phase('speed across fights');await tap('[data-action="toggle-fast-battle"]');check(await page.evaluate(()=>auditBattleQA.speed()),'speed toggle not set');
 await page.evaluate(()=>auditBattleQA.prepare(true,true));await dismiss();
 check(await page.evaluate(()=>auditBattleQA.speed()),'speed reset across encounters');
 phase('boss warnings and disabled potion');
 // The current design presents the selected boss summary and the target card;
 // both must agree rather than assuming only one DOM node exists.
 const phases=await page.locator('.tb-boss-phase').evaluateAll(nodes=>nodes.map(e=>({label:e.getAttribute('aria-label')||'',title:e.title,phase:e.dataset.phase})));
 check(phases.length>=1&&phases.every(p=>p.phase==='2'&&/16/.test(p.label)&&/смерт/i.test(p.label)&&p.title===p.label),'missing or inconsistent exact boss deadline '+JSON.stringify(phases));
 const phaseText=phases[0]?.label||'';
 check(await page.locator('.tb-boss-break-meter').evaluateAll(nodes=>nodes.length>0&&nodes.every(n=>/сбрасыва/i.test(n.title||''))),'break reset not explained in every presentation');
 const potion=page.locator('[data-battle-potion]').first();
 check(await potion.isDisabled(),'prohibited potion enabled');
 check(/нельзя/i.test(await page.locator('.new-hero-potions').innerText()),'missing visible potion reason');
 const group=await layout();check(group.length===3&&group.some(x=>x.main&&x.art>Math.max(...group.filter(y=>!y.main).map(y=>y.art))),'boss not larger than adds');
 const geometry=await page.locator('.new-enemy-item').evaluateAll(nodes=>nodes.map(e=>{
 const rect=n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height}};
 const box=rect(e), hud=rect(document.querySelector('.new-hero-side'));
 const zones=[...e.querySelectorAll(':scope>.new-enemy-img,:scope>.new-enemy-intent,:scope>.new-enemy-hp-text,:scope>.tb-boss-phase,:scope>.tb-boss-break-meter,:scope>.new-enemy-statuses')].filter(n=>getComputedStyle(n).display!=='none'&&n.getBoundingClientRect().height>0).map(n=>({name:n.className,...rect(n)}));
 const img=e.querySelector('.new-enemy-img'),r=rect(img),scale=Math.min(r.w/img.naturalWidth,r.h/img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale;
 return {id:e.dataset.target,box,hud,zones,painted:{x:r.x+(r.w-w)/2,y:r.b-h,r:r.x+(r.w+w)/2,b:r.b,w,h},natural:[img.naturalWidth,img.naturalHeight]}

 }));
 for(const a of geometry){check(a.natural.every(n=>n>0)&&a.painted.x>=a.box.x-2&&a.painted.r<=a.box.r+2&&a.painted.y>=a.box.y-2&&a.painted.b<=a.box.b+2,'painted art overflows '+JSON.stringify(a));}for(const a of geometry)for(const z of a.zones)check(z.y>=a.box.y-2&&z.b<=Math.min(a.box.b,a.hud.y)+2&&z.x>=a.box.x-2&&z.r<=a.box.r+2,'clipped '+a.id+' '+z.name+' '+JSON.stringify(z));
 const reason=await page.locator('.new-hero-potions .tb-potion-label').evaluate(e=>{
 const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
 return {w:r.width,h:r.height,within:r.x>=p.x-1&&r.right<=p.right+1&&r.y>=p.y-1&&r.bottom<=p.bottom+1,hit:e.parentElement.contains(hit),rect:[r.x,r.y,r.right,r.bottom],parent:[p.x,p.y,p.right,p.bottom]};
 });check(reason.w>=25&&reason.h>=10&&reason.within&&reason.hit,'reason text not visible '+JSON.stringify(reason));
 await page.waitForTimeout(1500);if(process.env.TB_CAPTURE){fs.mkdirSync(process.env.TB_CAPTURE,{recursive:true});await page.screenshot({path:process.env.TB_CAPTURE+'/boss-'+viewport.width+'x'+viewport.height+'.png'});}
 await tap('[data-action="open-tactics"]');await page.locator('#tbTactics').waitFor();
 await tap('#tbTactics details summary');check(await page.locator('#tbTactics details[open]').innerText().then(s=>/сбрасывается/.test(s)&&/16-м/.test(s)),'touch help does not explain break reset and fatal turn');
 await tap('#tbTactics [data-close]');
 await page.evaluate(()=>auditBattleQA.deadline());
 check(await page.locator('.tb-boss-phase').evaluateAll(nodes=>nodes.length>0&&nodes.every(n=>n.dataset.bossUrgent==='true'&&/смерт/i.test(n.getAttribute('aria-label')||''))),'fatal moment not explicit in every boss presentation');
 console.log('AUDIT_BATTLE_LAYOUT',JSON.stringify({first,second,group,phaseText,geometry,failures}));assert.deepEqual(failures,[]);
}}).catch(e=>{console.error(e);process.exitCode=1;});
