'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=process.env.TB_ROOT||process.cwd(),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch,stage){
 const errors=[],r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console:{...console,error:(...args)=>{errors.push(args.map(x=>String(x)).join(" "));console.error(...args)}},document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 let seed=([...classId+branch+stage].reduce((n,c)=>n*31+c.charCodeAt(0),12345)>>>0)||1;const seededMath=Object.create(Math);seededMath.random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};ctx.Math=seededMath;
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','run-deck-systems'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,profile:bossProfile,portrait:enemyPortrait,markup:bossPhaseMarkup,forecast:forecastBossIntent,hit:applyTargetDamage,planHit:planTargetDamage,preview:previewCardOutcome,guard:bossGuardAmount,render};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,stage>=250?100:stage>=120?70:10);
 const c=engine.state.characters[0];c.run.active=true;c.progress.currentStage=stage;c.progress.highestEver=stage-1;
 qa.startStage(stage);return {qa,c,engine,h:ctx.depthHooks,errors,ctx};
}
const test=require('node:test');
async function bone(stage=30){const f=await create('assassin','bleed',stage),b=f.h.state(),e=b.enemies.find(x=>x.type==='boss');Object.assign(e,{maxHp:100,hp:69,shield:5,weakness:null,resistance:null,vulnerable:0,poison:0,bleed:0,burn:0,reflectTurns:0,phase:1});f.h.phase(e);return {...f,b,e}}
test('bone plate phase 2 tags existing shield only, no extra HP / duplicate phase grant or target',async()=>{
 const {h,b,e,c}=await bone();assert.equal(e.bossArchetype,'bone-colossus');assert.equal(e.shield,17);assert.equal(e.hp,69);assert.equal(e.armorPartHp,12);assert.equal(e.armorPartMax,12);assert.equal(e.armorPartBroken,false);const count=b.enemies.length,peak=c.run.playerHp;h.phase(e);assert.equal(e.shield,17);assert.equal(e.armorPartHp,12);assert.equal(b.enemies.length,count);assert.equal(c.run.playerHp,peak);assert.match(h.markup(e),/Костян[а-яё]+ нагрудник/i);
});
test('shared detached resolver and actual hit consume regular shield then plate, no vampirism or false kill',async()=>{
 const {h,b,e,c}=await bone(),before=c.run.playerHp;
 const snapshot=JSON.stringify(e),probe=h.planHit(e,5,'physical',b);assert.equal(JSON.stringify(e),snapshot);assert.equal(probe.dealt,0);assert.equal(probe.armorPartHp,12);
 const first=h.hit(e,5,'physical');assert.equal(first.dealt,0);assert.equal(e.shield,12);assert.equal(e.armorPartHp,12);
 const next=h.hit(e,12,'physical');assert.equal(next.dealt,0);assert.equal(e.shield,0);assert.equal(e.armorPartHp,0);assert.equal(e.armorPartBroken,true);assert.equal(e.hp,69);assert.equal(c.run.playerHp,before);assert.equal(b.bossBreak||0,0);assert.match(h.markup(e),/разруш/i);
});
test('remaining plate and broken marker reload exactly, guard reduced but no extra attack or phase shield change',async()=>{
 const {h,b,e,c}=await bone();h.hit(e,9,'physical');assert.equal(e.armorPartHp,8);h.save();assert.equal(h.restore(c),true);let cur=h.state(),enemy=cur.enemies.find(x=>x.type==='boss');assert.equal(enemy.armorPartHp,8);h.hit(enemy,8,'physical');assert.equal(enemy.armorPartBroken,true);h.save();assert.equal(h.restore(c),true);cur=h.state();enemy=cur.enemies.find(x=>x.type==='boss');assert.equal(enemy.armorPartBroken,true);assert.equal(enemy.armorPartHp,0);
 enemy.intent={type:'boss_guard',turn:(enemy.turnsTaken||0)+1,amount:5};const hp=c.run.playerHp;assert.equal(h.guard(enemy),4,"campaign guard 7.5% × broken plate 50%, rounded");h.enemyTurn(enemy);assert.equal(enemy.shield,4);assert.equal(c.run.playerHp,hp);
 enemy.hp=29;h.phase(enemy);assert.equal(enemy.phase,3);assert.equal(enemy.shield,16);assert.equal(enemy.armorPartHp,0);assert.equal(enemy.armorPartBroken,true);
});
test('regular boss nonbone remains unchanged and existing per-hit raw cap unchanged',async()=>{
 const {h,e,engine}=await bone(20);assert.equal(e.shield,17);assert.ok(!e.armorPartHp);assert.equal(engine.capBossDamage(e,1000,59),60);assert.equal(engine.capBossDamage(e,1000,79,'ultimate'),80);h.hit(e,5,'physical');assert.equal(e.shield,12);
});
test('old in-progress phase 2 snapshot without plate metadata remains valid and receives no retroactive armor',async()=>{
 const {h,e,b,c}=await bone();delete e.armorPartHp;delete e.armorPartMax;delete e.armorPartBroken;h.save();assert.equal(h.restore(c),true);const old=h.state().enemies.find(x=>x.type==='boss');assert.equal(old.phase,2);assert.equal(old.shield,17);assert.ok(!old.armorPartHp);h.phase(old);assert.equal(old.shield,17);assert.ok(!old.armorPartHp);
});
test('armor fields scoped to boss; targeting adds cannot erode it; pure end-turn forecast preserves it live',async()=>{
 const {h,b,e,c}=await bone(),add=b.enemies.find(x=>x.type!=='boss'&&x.alive);assert.ok(add);add.hp=Math.max(add.hp,1000);h.hit(add,3,'physical');assert.equal(e.armorPartHp,12);assert.ok(!add.armorPartHp);const before=JSON.stringify(e);h.forecast(e,c);assert.equal(JSON.stringify(e),before);
});
test('phase jump can grant one existing shield only, despite skipping the phase 2 threshold',async()=>{
 const {h}=await create('assassin','bleed',30),e=h.state().enemies[0];Object.assign(e,{maxHp:100,hp:9,phase:1,shield:0});h.phase(e);assert.equal(e.phase,4);assert.equal(e.shield,12);assert.equal(e.armorPartHp,12);assert.equal(e.armorPartMax,12);h.phase(e);assert.equal(e.shield,12);assert.equal(e.armorPartHp,12);
});
test('live card preview accounts for actual armor loss and is pure',async()=>{
 const {h,b,e,c,qa}=await bone();c.currentEnergy=3;const card={...qa.cardDatabase().strike,instanceId:'qa-plate-strike',effects:{damage:100000,damageType:'physical'}};c.hand=[card];qa.setTarget(e.index);
 const before=JSON.stringify(e),row=h.preview(card,e).byTarget[e.index];assert.equal(JSON.stringify(e),before);assert.equal(row.armorPartDamage,12);assert.equal(row.damage,43);
 qa.playCard(0);assert.equal(e.armorPartBroken,true);assert.equal(e.hp,26);assert.equal(e.shield,12);
});
test('detached burn breaks part before a frozen guard, live guard uses same reduction; temporary modes excluded',async()=>{
 const {h,b,e,c}=await bone();h.hit(e,5,'physical');e.burn=12;e.resistance=null;e.weakness=null;b.isPlayerTurn=true;const snapshot=JSON.stringify(e),f=h.forecast(e,c);assert.equal(f.enemy.armorPartBroken,true);assert.equal(h.guard(f.enemy),4,"forecast uses reduced guard after burn destroys plate");assert.equal(JSON.stringify(e),snapshot);
 h.hit(e,12,'fire');e.burn=0;e.intent={type:'boss_guard',turn:(e.turnsTaken||0)+1,amount:10};const hp=c.run.playerHp;h.enemyTurn(e);assert.equal(e.shield,4);assert.equal(c.run.playerHp,hp);
 for(const mode of ['guildRaid','dailyBoss','towerFloor']){const fixture=await create('assassin','bleed',30),target=fixture.h.state().enemies[0];fixture.h.state()[mode]=true;Object.assign(target,{maxHp:100,hp:69,shield:0,phase:1});fixture.h.phase(target);assert.equal(target.shield,12);assert.equal(target.armorPartHp,undefined);}
});

test('campaign guard amount halves on broken bone plate, respects 18% total barrier cap; old temporary modes unchanged',async()=>{
 const {h,b,e}=await bone();
 h.hit(e,5,'physical');assert.equal(e.shield,12);assert.equal(h.guard(e),6,'unbroken guard 8 capped by 18 total');
 h.hit(e,12,'physical');assert.equal(e.armorPartBroken,true);assert.equal(h.guard(e),4,'100 × .075 × .5 = 3.75, rounded 4');
 e.shield=17;assert.equal(h.guard(e),1);e.shield=18;assert.equal(h.guard(e),0);
 const old=await create('assassin','bleed',30),target=old.h.state().enemies[0];
 Object.assign(target,{maxHp:100,shield:0});old.h.state().dailyBoss=true;assert.equal(old.h.guard(target),10,'temporary mode retains legacy 10% guard');
});

test('only accepted destruction of the tagged bone plate emits the actual plate presentation receipt',async()=>{
 const {h,b,e,c,ctx}=await bone(),events=[];ctx.TowerboundBossMotion={partBreak:(_actor,id)=>events.push(id)};
 h.planHit(e,17,'physical',b);assert.deepEqual(events,[]);
 h.hit(e,5,'physical');h.hit(e,6,'physical');assert.deepEqual(events,[]);
 h.hit(e,6,'physical');assert.deepEqual(events,['bone-plate']);assert.equal(e.hp,69);
 h.save();assert(h.restore(c));assert.deepEqual(events,['bone-plate']);
});

test('poison crosses a phase while boss shield remains: actual phase barrier matches the capped forecast',async()=>{
 const {h,e,c}=await bone();
 Object.assign(e,{hp:31,poison:5,bleed:0,burn:0,stunned:true});
 const predicted=h.forecast(e,c);assert.equal(predicted.enemy.phase,3);assert.equal(predicted.enemy.shield,18,'forecast applies the 18% barrier cap');
 h.enemyTurn(e);
 assert.equal(e.phase,3);assert.equal(e.shield,predicted.enemy.shield,'live poison phase must match forecast and not stack extra shield');
 assert.equal(e.armorPartHp,12,'existing bone plate is not replaced on phase transition');
 const shield=e.shield;h.phase(e);assert.equal(e.shield,shield,'repeated evaluation grants no shield');
});
