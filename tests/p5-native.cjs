'use strict';
// In an actual isolated local-cloud fixture, use original game engine,
// actual rendered deck and actual native touchscreen controls. Never production save.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const {groups}=require('../visual210-rig-direction.js');
const root=path.resolve(process.env.TB_ROOT||process.cwd()),mode=process.env.TB_P5_MODE||'rig',klass=process.env.TB_RIG_CLASS||'assassin',gender=process.env.TB_RIG_GENDER||'male',branch=process.env.TB_RIG_BRANCH||groups[klass][0];
const intercept=({url,file})=>{
 if(url.pathname!=='/rpg-rework-ui.js')return null;
 const s=fs.readFileSync(file,'utf8'),needle=' boot();';assert.ok(s.includes(needle));
 return s.replace(needle,` window.__v210P5QA={live,battle:()=>battle,render,
  gender(g){const c=live();c.gender=g;render();},
  stage(count=2){const c=live();window.TowerboundReworkUI.showMap();c.progress.highestEver=2;c.progress.currentStage=3;c.run.stage=null;c.run.active=true;c.run.playerHp=engine.maxHp(c);engine.beginStage(c.id,3);const actual=c.run.stage.mobs.slice();if(!actual.length)throw Error('No generated foes');c.run.stage.mobs=Array.from({length:count},(_,i)=>({...actual[i%actual.length],index:i,type:'normal',role:'normal',mechanic:null,tactic:null,weakness:null,resistance:null}));c.run.stage.count=count;window.TowerboundBalanceQA.startStage(3);for(const e of battle.enemies){e.hp=e.maxHp=Math.max(500,Number(e.maxHp)||0);e.shield=0;e.weakness=null;e.resistance=null;}battle.enemyHp=battle.enemy.hp;battle.enemyMax=battle.enemy.maxHp;render();},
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
  phase('native-round');await page.evaluate(()=>window.__v210P5QA.stage());await page.locator('.new-battle-wrap').waitFor();await dismiss();
  const id=branch+'_x_bigaoe';await page.evaluate(id=>window.__v210P5QA.hand(id),id);const before=await q();assert.equal(before.hand[0],id);
  if(normal&&mode==='rig'){
   await page.locator(rigSelector).waitFor({state:'visible',timeout:15000});
   await page.waitForFunction(s=>{const c=document.querySelector(s);try{return c&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x!==0)}catch(_){return false}},rigSelector,{timeout:15000});
   await screenshot('201-'+klass+'-'+branch+'-'+gender+'-idle',{selector:rigSelector});
   // Arm a native per-frame recorder before real touch. Sample actual raster
   // regions, not CSS transform or mock image. Existing rig canvas only.
   await page.evaluate(sel=>{
    const frames=[],start=performance.now();window.__p5RigFrames=frames;
    const frame=()=>{const c=document.querySelector(sel);if(c&&c.dataset.clip==='attack'){
     const ctx=c.getContext('2d'),a=ctx.getImageData(0,0,c.width,c.height).data;let hash=2166136261;for(let i=0;i<a.length;i+=257)hash=Math.imul(hash^a[i],16777619);
     frames.push({clip:c.dataset.clip,hash,elapsed:performance.now()-start,sourceTransform:getComputedStyle(c).transform});
    }if(performance.now()-start<1800)requestAnimationFrame(frame);};requestAnimationFrame(frame);
   },rigSelector);
  }
  const done=await clip((mode==='rig'?'201':'202')+'-'+klass+'-'+branch+'-'+gender,{tail:650});
  await tap('#cardHand [data-card-play="0"]');
  if(normal){await page.waitForFunction(()=>document.querySelector('.v210-super-actor,.v210-super-impact'),null,{timeout:5000});await screenshot('202-'+klass+'-'+branch+'-impact');await page.locator('.v210-super-cracks').waitFor({timeout:1500});await screenshot('203-'+klass+'-'+branch+'-environment',{selector:'.v210-super-cracks'});}
  await page.waitForFunction(n=>{const b=window.__v210P5QA.battle();return b&&b.cardsPlayedThisTurn>n&&!b.isCardAnimating;},before.cards,{timeout:5000});
  assert.ok((await q()).enemies.some((hp,i)=>hp<before.enemies[i]),'actual positive damage');await done();
  if(normal&&mode==='rig'){const frames=await page.evaluate(()=>window.__p5RigFrames);assert.ok(new Set(frames.map(x=>x.hash)).size>=2,'actual articulated attack changed pixels');const p=process.env.TB_CAPTURE;if(p){fs.mkdirSync(p,{recursive:true});fs.writeFileSync(path.join(p,'206-'+klass+'-'+branch+'-'+gender+'-rig.json'),JSON.stringify(frames,null,2));}}
  if(!normal)assert.equal(await page.locator('.v210-super-actor,.v210-super-impact').count(),0);
  if(normal)await screenshot('209-'+klass+'-'+branch+'-recovery');
 }else if(mode==='scenes'){
  phase('real-map-height');for(const [n,r] of [[1,0],[101,100],[250,249]]){await page.evaluate(([n,r])=>window.__v210P5QA.floor(n,r),[n,r]);await page.locator('.v210-tower-model').waitFor();assert.equal(await page.locator('.v210-tower-model progress').getAttribute('value'),String(r));await screenshot('204-floor-'+n,{selector:'.v210-tower-model'});}
  phase('roster-portrait');await page.evaluate(()=>window.__v210P5QA.roster());await page.locator('.tb-selected-hero-art .v210-portrait-trigger').waitFor();await tap('.tb-selected-hero-art .v210-portrait-trigger');assert.equal(await page.locator('.v210-portrait-dialog').count(),1);await screenshot('205-roster-portrait',{selector:'.v210-portrait-dialog'});await tap('.v210-portrait-dialog button');assert.equal(await page.locator('.v210-portrait-dialog').count(),0);
  phase('intro');const done=await clip('210-tower-intro',{tail:1900});await tap('[data-action="play"]');if(normal){await page.locator('.v210-intro').waitFor({timeout:4000});await screenshot('210-tower-entry');await page.locator('.v210-intro').waitFor({state:'detached',timeout:4000});}else assert.equal(await page.locator('.v210-intro').count(),0);await done();await dismiss();
  phase('screen-art');for(const tab of ['gear','craft','talents','bag']){await page.evaluate(t=>window.__v210P5QA.tab(t),tab);await page.locator('.v210-screen-art').waitFor({timeout:5000});await screenshot('208-'+tab,{selector:'.v210-screen-art'});}
 }else if(mode==='outcomes'){
  phase('real-victory');await page.evaluate(()=>{const q=window.__v210P5QA;q.stage(1);q.killable();q.hand('strike');});await dismiss();await tap('#cardHand [data-card-play="0"]');await page.locator('.tb-victory-modal.v210-outcome').waitFor({timeout:12000});await screenshot('207-victory',{selector:'.tb-victory-modal'});await tap('[data-victory-continue]');await dismiss();
  phase('real-defeat');await page.evaluate(()=>{const q=window.__v210P5QA;q.stage(1);q.lowHp();q.hand('strike');});await dismiss();await tap('[data-action="end-turn"]');await page.locator('.tb-death.v210-outcome').waitFor({timeout:15000});await screenshot('207-defeat',{selector:'.tb-death'});assert.equal(await page.locator('[data-action="confirm-death"]').count(),1);
 }else throw Error('Unknown native P5 fixture '+mode);
}}).catch(e=>{console.error(e);process.exitCode=1;});
