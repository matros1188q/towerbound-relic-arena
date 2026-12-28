'use strict';
// In an actual isolated local-cloud fixture, use original game engine,
// actual rendered deck and actual native touchscreen controls. Never production save.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const {groups}=require('../visual210-rig-direction.js');
const root=path.resolve(process.env.TB_ROOT||process.cwd()),mode=process.env.TB_P5_MODE||'rig',klass=process.env.TB_RIG_CLASS||'assassin',gender=process.env.TB_RIG_GENDER||'male',branch=process.env.TB_RIG_BRANCH||groups[klass][0];
// Victory and defeat start separate browser processes and local save scopes.
// A legitimate victory may open a map-event overlay; never bypass it by
// silently deleting UI or starting another encounter underneath.
if(mode==='outcomes'){
 const {spawnSync}=require('node:child_process');let code=0;
 for(const outcome of ['victory','defeat']){
  const env={...process.env,TB_P5_MODE:outcome};if(env.TB_CAPTURE)env.TB_CAPTURE=path.join(env.TB_CAPTURE,outcome);
  const r=spawnSync(process.execPath,[__filename],{env,stdio:'inherit'});if(r.status!==0)code=1;
 }
 process.exit(code);
}
const intercept=({url,file})=>{
 if(url.pathname!=='/rpg-rework-ui.js')return null;
 const s=fs.readFileSync(file,'utf8'),needle=' boot();';assert.ok(s.includes(needle));
 return s.replace(needle,` window.__v210P5QA={live,battle:()=>battle,render,
  gender(g){const c=live();c.gender=g;render();},
  stage(floor=10){const c=live();window.TowerboundReworkUI.showMap();c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.stage=null;c.run.active=true;c.run.playerHp=engine.maxHp(c);engine.beginStage(c.id,floor);const generated=c.run.stage.mobs.slice();if(!generated.length)throw Error('No generated foes');window.TowerboundBalanceQA.startStage(floor);if(!battle.enemies.length)throw Error('No live native enemies');for(const e of battle.enemies){e.hp=e.maxHp=Math.max(floor===10?100000:500,Number(e.maxHp)||0);e.shield=0;e.weakness=null;e.resistance=null;}battle.enemyHp=battle.enemy.hp;battle.enemyMax=battle.enemy.maxHp;render();},
  hand(id){const c=live();c.currentEnergy=3;c.hand=[{...JSON.parse(JSON.stringify(CARD_DATABASE[id])),instanceId:'v210-p5-native-'+id}];render();},
  floor(n,record){const c=live();c.progress.currentStage=n;c.progress.highestEver=record;screen='map';render();},
  roster(){screen='characters';render();},
  tab(t){profileTab=t;screen='profile';render();},
  lowHp(){const c=live();c.run.playerHp=1;for(const e of battle.enemies)e.damage=Math.max(100,e.damage||0);render();},
  killable(){for(const e of battle.enemies)e.hp=1;render();},
  state(){const c=live(),b=battle;return {classId:c.classId,gender:c.gender,branch:c.branch,hp:c.run.playerHp,hand:c.hand.map(x=>x.id),cards:b?.cardsPlayedThisTurn||0,enemies:b?.enemies.map(x=>x.hp)||[],screen};}
 };\n boot();`);
};
runNative({domain:'p5-'+mode+'-'+klass+'-'+gender+'-'+branch,root,intercept,ready:p=>p.waitForFunction(()=>window.__v210P5QA&&window.TowerboundVisual210RigDirection),fixture:async({page,hero,tap,dismiss,screenshot,clip,phase,motion,evidence})=>{
 const q=()=>page.evaluate(()=>window.__v210P5QA.state()),normal=motion==='no-preference',rigSelector='canvas.tb-class-rig-canvas,canvas.tb-assassin-rig-canvas';
 phase('actual-hero');await hero({classId:klass,branch,level:10,name:'P5 QA'});await page.evaluate(g=>window.__v210P5QA.gender(g),gender);await dismiss();
 assert.equal((await q()).branch,branch);
 if(mode==='rig'||mode==='combat'){
  phase('native-round');
  await page.evaluate(()=>window.__v210P5QA.stage());await page.locator('.new-battle-wrap').waitFor();await dismiss();
  await page.waitForFunction(()=>!document.querySelector('.tb-boss-cinematic,.v210-boss-intro,#tbAnimLayer .fx-banner'),null,{timeout:8000,polling:100});
  const id=branch+'_x_bigaoe';await page.evaluate(id=>window.__v210P5QA.hand(id),id);const before=await q();assert.equal(before.hand[0],id);
  const art=await page.locator('.new-hero-stage-img').evaluate(async img=>{await img.decode();const c=window.__v210P5QA.live(),expected=TowerboundPerspectivePvE.rearArt(c);return {src:img.getAttribute('src'),expected,rect:img.getBoundingClientRect().toJSON(),animation:getComputedStyle(img).animationName,oldCanvas:!!img.parentElement.querySelector('canvas.tb-class-rig-canvas,canvas.tb-assassin-rig-canvas')}});
  assert.equal(art.src,art.expected);assert.ok(art.rect.width>20&&art.rect.height>20&&!art.oldCanvas,JSON.stringify(art));
  if(normal)await screenshot('201-'+klass+'-'+branch+'-'+gender+'-idle',{selector:'.new-hero-stage-img'});
  // Capture real painted segmented rear rig and current cast artwork before
  // the native play. No artificial combat event or forced animation.
  await page.evaluate(()=>{
   window.__p5Rear={frames:[],effects:[],event:null};const evidence=window.__p5Rear,deadline=performance.now()+12000;
   document.addEventListener('tb:combat-animation',e=>{if(e.detail?.className?.startsWith('tb-attack-'))evidence.event=e.detail.className},true);
   const sample=()=>{
    const rig=document.querySelector('.new-hero-stage .tb-aaa-motion-rig[data-rig-pose="attack"]'),rr=rig?.getBoundingClientRect();
    if(rig&&rr.width>20&&rr.height>20&&getComputedStyle(rig).display!=='none'&&evidence.frames.length<200){
     const parts=[...rig.querySelectorAll('.tb-aaa-motion-upper,.tb-aaa-motion-part')].map(part=>{const style=getComputedStyle(part),matrix=style.transform;let moved=false;try{moved=!new DOMMatrixReadOnly(matrix).isIdentity}catch(_){}return{part:part.className,matrix,moved,visible:style.display!=='none'&&Number(style.opacity)>.12,art:style.backgroundImage};});
     if(parts.some(p=>p.visible&&p.moved)&&parts.some(p=>p.visible&&p.art!=='none'))evidence.frames.push({serial:rig.dataset.rigSerial,classId:rig.dataset.rigClass,parts});
    }
    const effect=document.querySelector('.tb-rear-cast-effect'),cs=effect&&getComputedStyle(effect),box=effect?.getBoundingClientRect();if(effect&&box.width>5&&box.height>2&&Number(cs.opacity)>.12&&cs.backgroundImage!=='none'&&evidence.effects.length<30)evidence.effects.push({width:box.width,height:box.height,opacity:cs.opacity,gradient:cs.backgroundImage});
    if(performance.now()<deadline)requestAnimationFrame(sample);
   };requestAnimationFrame(sample);
  });
  const done=await clip((mode==='rig'?'201':'202')+'-'+klass+'-'+branch+'-'+gender,{tail:650});
  await tap('#cardHand [data-card-play="0"]');
  await page.waitForFunction(n=>{const b=window.__v210P5QA.battle();return b&&b.cardsPlayedThisTurn>n&&!b.isCardAnimating;},before.cards,{timeout:8000,polling:100});
  assert.ok((await q()).enemies.some((hp,i)=>hp<before.enemies[i]),'actual positive damage');await done();
  if(normal){
   await page.waitForFunction(()=>{const e=window.__p5Rear;return e.event&&e.effects.length>0&&new Set(e.frames.map(x=>JSON.stringify(x.parts.map(p=>p.matrix)))).size>=2;},null,{timeout:8000,polling:100});
   const e=await page.evaluate(()=>window.__p5Rear);assert.ok(e.frames.every(f=>f.classId===klass),'actual articulated class');console.log('P5_NATIVE_REAR_COMPARE',klass,branch,gender,JSON.stringify({event:e.event,frames:e.frames.length,distinctMatrices:new Set(e.frames.map(x=>JSON.stringify(x.parts.map(p=>p.matrix)))).size,effects:e.effects.length}));await screenshot('209-'+klass+'-'+branch+'-recovery');
  }else{const e=await page.evaluate(()=>window.__p5Rear);assert.equal(e.frames.length,0,'no articulated attack in reduced motion');assert.equal(e.effects.length,0,'no rear cast effect in reduced motion');}
 }else if(mode==='scenes'){
  phase('real-map-height');for(const [n,r] of [[1,0],[101,100],[250,249]]){await page.evaluate(([n,r])=>window.__v210P5QA.floor(n,r),[n,r]);await dismiss();await page.locator('.v210-tower-model').waitFor();assert.equal(await page.locator('.v210-tower-model progress').getAttribute('value'),String(r));await screenshot('204-floor-'+n,{selector:'.v210-tower-model'});}
  phase('roster-portrait');await page.evaluate(()=>window.__v210P5QA.roster());await page.waitForTimeout(140);await dismiss();await page.locator('.tb-selected-hero-art .v210-portrait-trigger').waitFor();await tap('.tb-selected-hero-art .v210-portrait-trigger');assert.equal(await page.locator('.v210-portrait-dialog').count(),1);await screenshot('205-roster-portrait',{selector:'.v210-portrait-dialog'});await tap('.v210-portrait-dialog button');await page.locator('.v210-portrait-dialog').waitFor({state:'detached',timeout:3000});
  phase('intro');await dismiss();const done=await clip('210-tower-intro',{tail:1900});await tap('[data-action="play"]');if(normal){await page.locator('.v210-intro').waitFor({timeout:4000});await page.waitForFunction(()=>{const img=document.querySelector('.v210-intro img'),brand=document.querySelector('.v210-intro-brand');return img?.complete&&img.naturalWidth>0&&brand&&Number(getComputedStyle(brand).opacity)>.75;},null,{timeout:2500});await screenshot('210-tower-entry');await page.locator('.v210-intro').waitFor({state:'detached',timeout:4000});}else assert.equal(await page.locator('.v210-intro').count(),0);await done();await dismiss();
  phase('screen-art');for(const tab of ['gear','craft','talents','bag']){await page.evaluate(t=>window.__v210P5QA.tab(t),tab);await dismiss();await page.locator('.v210-screen-art').waitFor({timeout:5000});await screenshot('208-'+tab,{selector:'.v210-screen-art'});}
 }else if(mode==='archive-art'){
  phase('actual-progress-art');await page.evaluate(()=>window.TowerboundProgression.openMetaProgress());await dismiss();
  for(const [name,selector,art] of [['archive','#tbProgressionOverlay:not([hidden]) [data-boss-victory-archive]>summary .tbp-mini-art','archive.webp'],['throne','#tbProgressionOverlay:not([hidden]) [data-trophy-hall]>summary','throne.webp']]){
   const target=page.locator(selector).first();await target.waitFor({state:'visible',timeout:8000});assert.match(await target.evaluate(el=>getComputedStyle(el).backgroundImage),new RegExp(art.replace('.','\\.')));await target.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));await screenshot('208-'+name,{selector});
  }await tap('#tbProgressionOverlay:not([hidden]) button[data-tbp="close"]');
 }else if(mode==='victory'){
  phase('real-victory');await page.evaluate(()=>{const q=window.__v210P5QA;q.stage(3);q.killable();q.hand('bleed_x_bigaoe');});await dismiss();await tap('#cardHand [data-card-play="0"]');await page.locator('.tb-victory-modal.v210-outcome').waitFor({timeout:12000});assert.match(await page.locator('.tb-victory-modal.v210-outcome').evaluate(e=>getComputedStyle(e).backgroundImage),/treasure.webp/);await screenshot('207-victory',{selector:'.tb-victory-modal'});await tap('[data-victory-continue]');await dismiss();
 }else if(mode==='defeat'){
  phase('real-defeat');await page.evaluate(()=>{const q=window.__v210P5QA;q.stage(10);q.lowHp();q.hand('strike');});await dismiss();await page.waitForFunction(()=>!document.querySelector('.tb-boss-cinematic,.v210-boss-intro,#tbAnimLayer .fx-banner'),null,{timeout:8000});for(let round=0;round<3;round++){
   // Boss initiative may legitimately defeat a 1-HP fixture before the first player turn.
   await page.waitForFunction(()=>{const q=window.__v210P5QA,button=document.querySelector('[data-action="end-turn"]');return q.state().screen==='death'||(q.battle()?.actor?.type==='player'&&!q.battle()?.busy&&button&&!button.disabled&&button.getBoundingClientRect().width>0)},null,{timeout:15000});
   if((await q()).screen==='death')break;
   await dismiss();await tap('[data-action="end-turn"]');
   await page.waitForFunction(()=>{const q=window.__v210P5QA;return q.state().screen==='death'||(q.battle()?.actor?.type==='player'&&!q.battle()?.busy&&!q.battle()?.enemyQueueState)},null,{timeout:15000});
   if((await q()).screen==='death')break;
  }await page.locator('.tb-death.v210-outcome').waitFor({timeout:15000});assert.match(await page.locator('.tb-death.v210-outcome').evaluate(e=>getComputedStyle(e).backgroundImage),/crypt.webp/);await screenshot('207-defeat',{selector:'.tb-death'});assert.equal(await page.locator('[data-action="confirm-death"]').count(),1);
 }else throw Error('Unknown native P5 fixture '+mode);
}}).catch(e=>{console.error(e);process.exitCode=1;});
