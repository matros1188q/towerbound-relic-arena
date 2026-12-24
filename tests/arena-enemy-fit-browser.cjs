'use strict';
// Regression for clipped full-body expedition enemies on mobile Safari.
// All art, roster identities and actor rendering are actual production
// assets. The fixture only selects stage/encounter and group size.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const root=path.resolve(process.env.TB_ROOT||process.cwd());
const intercept=({url,file})=>{
 if(url.pathname!=='/rpg-rework-ui.js')return null;
 const s=fs.readFileSync(file,'utf8'),needle=' boot();';assert.ok(s.includes(needle));
 return s.replace(needle,` window.__enemyFitQA={
  battle:()=>battle,
  prepare(scene){
   const c=live(),q=window.TowerboundBalanceQA;
   const boss=scene==='boss',count=scene==='solo'||boss?1:Number(scene),stage=boss?155:151;
   c.progress.highestEver=stage-1;c.progress.currentStage=stage;c.run.stage=null;c.run.expeditionMap=null;c.run.active=true;
   c.run.playerHp=engine.maxHp(c);engine.beginStage(c.id,stage);
   const mobs=[];
   // Each actual template comes from the production expedition generator;
   // preserve mobId, name, type, real artwork lookup and original traits.
   for(let i=0;i<count;i++){
    engine.setExpeditionEncounter(c.id,'battle',boss,false);
    const e=JSON.parse(JSON.stringify(c.run.stage.mobs[0]));
    mobs.push({...e,index:i});
   }
   c.run.stage.mobs=mobs;c.run.stage.count=count;c.run.stage.targetIndex=0;
   c.run.stage.enemyIndex=0;c.run.stage.boss=boss;
   if(!boss&&mobs[0]?.mobId!=='sentry-12')throw Error('Missing actual Громовой латник from expedition roster '+JSON.stringify(mobs[0]));
   if(boss&&(mobs[0]?.mobId!=='warden-32'||mobs[0]?.type!=='boss'))throw Error('Missing actual Ковач небес from expedition roster '+JSON.stringify(mobs[0]));
   q.startStage(stage);
   if(battle.enemies.length!==count)throw Error('Unexpected real actor count '+battle.enemies.length);
   return battle.enemies.map(e=>({id:e.mobId,name:e.name,type:e.type,index:e.index}));
  }
 };boot();`);
};
const ready=page=>page.waitForFunction(()=>window.__enemyFitQA);
async function inspect(page){
 return page.evaluate(()=>{
  const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};};
  const field=document.querySelector('.new-enemies-side'),header=document.querySelector('.new-battle-top'),hud=document.querySelector('.new-hero-side'),hero=document.querySelector('.new-hero-stage'),art=document.querySelector('.new-hero-stage-img');
  const top=Math.max(rect(field).y,rect(header).bottom),bottom=Math.min(rect(field).bottom,rect(hud).y);
  return{top,bottom,field:rect(field),hero:rect(hero),heroLayout:{x:hero.offsetLeft,y:hero.offsetTop,w:hero.offsetWidth,h:hero.offsetHeight},heroArt:{w:art.offsetWidth,h:art.offsetHeight},summon:field.classList.contains('tb-summon-arc'),
   actors:[...field.querySelectorAll(':scope>.new-enemy-item')].map(e=>{
    const i=e.querySelector('.new-enemy-img'),hp=e.querySelector('.new-enemy-hp-bar'),r=rect(i),s=getComputedStyle(i),cell=rect(e),src=i.getAttribute('src');
    const scale=Math.min(r.w/i.naturalWidth,r.h/i.naturalHeight),w=i.naturalWidth*scale,h=i.naturalHeight*scale;
    // The production bottom-center contain object box must be entirely
    // inside the cell and visible arena, never behind initiative or HUD.
    const painted={x:r.x+(r.w-w)/2,y:r.bottom-h,w,h,right:r.x+(r.w+w)/2,bottom:r.bottom};
    const cx=cell.x+cell.w/2,cy=r.y+r.h/2,hit=document.elementFromPoint(cx,cy);
    const model=window.__enemyFitQA.battle().enemies.find(m=>m.index===Number(e.dataset.target));
    return{index:Number(e.dataset.target),enemyId:e.dataset.enemyId,mobId:model?.mobId,modelName:model?.name,name:i.alt,src,loaded:i.complete&&i.naturalWidth>0,natural:[i.naturalWidth,i.naturalHeight],cell,box:r,painted,hp:rect(hp),style:{fit:s.objectFit,position:s.objectPosition,shrink:s.flexShrink},hit:!!hit&&e.contains(hit),selected:e.getAttribute('aria-pressed')==='true'};
   })};
 });
}
function verify(q,count,{baseline=false}={}){
 assert.equal(q.summon,false,'fixture tests normal mobile row, not summon arc');assert.equal(q.actors.length,count);
 for(const a of q.actors){
  assert.ok(a.loaded&&a.natural[0]>0&&a.natural[1]>0&&a.box.w>1&&a.box.h>1,JSON.stringify(a));
  assert.equal(a.style.fit,'contain');assert.match(a.style.position,/bottom|100%/);
  if(!baseline){
   assert.equal(a.style.shrink,'1','actual native computed flexible image '+a.name);
   assert.ok(a.painted.y>=q.top-1&&a.painted.bottom<=q.bottom+1,'portrait behind top or lower HUD '+JSON.stringify({a,top:q.top,bottom:q.bottom}));
   assert.ok(a.painted.x>=a.cell.x-1&&a.painted.right<=a.cell.right+1,'portrait outside own hit cell '+JSON.stringify(a));
   assert.ok(a.hp.x>=a.cell.x-1&&a.hp.right<=a.cell.right+1,'HP bar overlaps next target '+JSON.stringify(a));
   assert.ok(a.hit,'visible actor is not targetable '+JSON.stringify(a));
  }
 }
}
function near(a,b){for(const k of ['x','y','w','h']){if(a[k]===undefined||b[k]===undefined)continue;const tolerance=k==='h'||k==='y'?8:2;assert.ok(Math.abs(a[k]-b[k])<=tolerance,JSON.stringify({a,b,k}));}}
// Entrance/pose transforms move the rendered hero several pixels in normal
// motion. Wait for the real layout boxes (not transform-backed bounding
// rectangles) to settle across multiple samples before comparing.
async function stableHeroLayout(page){
 const deadline=Date.now()+6000;let previous='',same=0;
 while(Date.now()<deadline){
  const key=await page.evaluate(()=>{
   const h=document.querySelector('.new-hero-stage'),a=h?.querySelector('.new-hero-stage-img');
   return h&&a?JSON.stringify([h.offsetLeft,h.offsetTop,h.offsetWidth,h.offsetHeight,a.offsetWidth,a.offsetHeight]):'';
  });
  if(key&&key===previous){if(++same>=4)return;}else same=0;
  previous=key;await page.waitForTimeout(100);
 }
 throw Error('native hero layout did not settle');
}

async function fixture(scene,{page,viewport,motion,hero,tap,dismiss,phase,browserName}){
 const count=scene==='solo'||scene==='boss'?1:Number(scene),baseline=process.env.TB_FIT_BASELINE==='1';
 phase('actual-roster-'+scene);await hero({classId:'assassin',branch:'bleed',level:10,name:'Проверка арены QA'});
 const roster=await page.evaluate(scene=>window.__enemyFitQA.prepare(scene),scene);
 await page.locator('.new-enemies-side>.new-enemy-item').first().waitFor();await dismiss();
 await page.waitForFunction(count=>{
  const es=[...document.querySelectorAll('.new-enemies-side>.new-enemy-item>.new-enemy-img')];
  return es.length===count&&es.every(e=>e.complete&&e.naturalWidth>0&&e.getBoundingClientRect().height>1);
 },count,{timeout:10000});
 await stableHeroLayout(page);const initial=await inspect(page);verify(initial,count,{baseline});
 if(scene==='boss'){assert.equal(roster[0].id,'warden-32');assert.match(initial.actors[0].src,/wardens\/32\.webp/);}
 else if(scene==='solo'){
  assert.equal(roster[0].id,'sentry-12');assert.equal(initial.actors[0].mobId,'sentry-12');assert.equal(initial.actors[0].enemyId,'sentry-12');assert.match(initial.actors[0].src,/wardens\/12\.webp/);assert.equal(initial.actors[0].name,'Громовой латник');
 }else for(const a of initial.actors){
   // TeamTactics legitimately changes labels/variants in multi-foe groups;
   // preserve generated identity and require the actual live model name.
   const source=roster.find(r=>r.index===a.index);assert.ok(source?.id,'actual roster identity');assert.equal(a.mobId,source.id);assert.equal(a.enemyId,source.id);
   if(a.modelName)assert.equal(a.name,a.modelName);
  }
 phase('actual-hit-targets-'+scene);
 for(const a of [initial.actors[0],initial.actors[Math.floor(count/2)],initial.actors[count-1]].filter((a,i,r)=>r.findIndex(x=>x.index===a.index)===i)){
  await tap('.new-enemy-item[data-target="'+a.index+'"]',{scroll:false,vertical:.68});
  await page.waitForFunction(index=>window.__enemyFitQA.battle()?.targetIndex===index,indexOr(a.index));
  await stableHeroLayout(page);const selected=await inspect(page);verify(selected,count,{baseline});near(initial.heroLayout,selected.heroLayout);near(initial.heroArt,selected.heroArt);
  assert.ok(selected.actors.find(x=>x.index===a.index)?.selected);
 }
 const proof={scene,browserName,viewport,motion,baseline,roster,initial};
 console.log('ENEMY_FIT_NATIVE',JSON.stringify(proof));
 if(process.env.TB_CAPTURE){
  fs.mkdirSync(process.env.TB_CAPTURE,{recursive:true});
  const name='enemy-fit-'+scene+'-'+browserName+'-'+viewport.width+'x'+viewport.height+'-'+motion;
  fs.writeFileSync(path.join(process.env.TB_CAPTURE,name+'.json'),JSON.stringify(proof,null,2));
  if(process.env.TB_FIT_SCREENSHOT==='1'&&viewport.width===440&&viewport.height===956&&motion==='no-preference')await page.screenshot({path:path.join(process.env.TB_CAPTURE,name+'.png'),timeout:9000});
 }
 phase('cleanup-'+scene);await page.evaluate(()=>window.TowerboundReworkUI.showMap());await page.waitForFunction(()=>!document.querySelector('.new-battle-wrap'));
}
function indexOr(i){return Number(i);}
(async()=>{
 const scenes=process.env.TB_FIT_SCENE?[process.env.TB_FIT_SCENE]:['solo','boss','3','5','7'],failures=[];
 for(const scene of scenes){assert.ok(['solo','boss','3','5','7'].includes(scene));try{await runNative({domain:'enemy-fit-'+scene,root,intercept,ready,fixture:args=>fixture(scene,args)});}catch(e){console.error(e);failures.push({scene,error:String(e)});}}
 assert.deepEqual(failures,[],'all actual mobile enemy fit journeys must pass');
})().catch(e=>{console.error(e);process.exitCode=1;});
