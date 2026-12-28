'use strict';
const assert=require('node:assert/strict');
const {createEngine}=require('../rpg-rework-v2.js'),config=require('../configs/balance/bundle.json').configs;
const moduleNG=require('../refuge-ngplus.js');
const copy=x=>JSON.parse(JSON.stringify(x));
let t=0;
const boot=state=>createEngine(copy(config),{state,now:()=>1730000000000+t++,random:()=>.999999});
function hero(e,name='Первый',cls='assassin',branch='poison'){
 const made=e.createCharacter(name,cls),c=e.state.characters.find(x=>x.id===made.id);c.xp=Array.from({length:9},(_,i)=>e.requiredXp(i+1)).reduce((a,b)=>a+b,0);e.recalcLevel(c);e.chooseBranch(c.id,branch,0);c.run.active=true;c.run.id="fixture-run";c.run.playerHp=e.maxHp(c);return c;
}
function finish(e,c){
 let result,lastStage=c.run.stage;
 for(let i=0;i<lastStage.mobs.length;i++)result=e.finishEnemy(c.id,{targetIndex:i});
 assert.equal(result.stageComplete,true);return result;
}
const e=boot(),c=hero(e);
assert.equal(e.newGamePlusView(c.id).unlocked,false);
c.progress.highestEver=250;
assert.throws(()=>e.startNewGamePlus(c.id));
c.progress.highestEver=249;c.progress.currentStage=250;
e.beginStage(c.id,250);finish(e,c);
assert.equal(e.newGamePlusView(c.id).unlocked,true);
assert.equal(c.towerClearV1.stage,250);
c.run.pendingRelicChoices=[];c.pendingCardReward=[];
const preserved=copy({xp:c.xp,level:c.level,silver:c.silver,bag:c.bag,relics:c.relics,stats:c.stats,achievements:c.achievements,highest:c.progress.highestEver});
assert.equal(e.startNewGamePlus(c.id).active,true);
assert.equal(c.progress.currentStage,1);
assert.deepEqual({xp:c.xp,level:c.level,silver:c.silver,bag:c.bag,relics:c.relics,stats:c.stats,achievements:c.achievements,highest:c.progress.highestEver},preserved);
assert.throws(()=>e.beginStage(c.id,2));assert.throws(()=>e.beginStage(c.id,1,{skipFloors:true}));assert.throws(()=>e.voluntaryRestart(c.id));
assert.ok(e.autoReplayReason(c.id,1));
c.run.active=true;c.run.id="ngplus-test-run";c.run.playerHp=e.maxHp(c);
let stage=e.beginStage(c.id,1);const enemy=c.run.stage.mobs[0];
let actual=e.getEnemyStats(c.id,1,enemy);
const ordinary=boot(copy(e.state));const oc=ordinary.state.characters[0];delete oc.run.ngPlusAttempt;
const base=ordinary.getEnemyStats(c.id,1,enemy);
console.log('NG+ stats',actual.hp,base.hp,actual.damage,base.damage);
assert.equal(actual.hp,Math.round(base.hp*1.20));assert.equal(actual.damage,Math.round(base.damage*1.15));
finish(e,c);
assert.equal(e.newGamePlusView(c.id).frontier,1);assert.equal(c.progress.currentStage,2);
assert.throws(()=>e.finishEnemy(c.id,{targetIndex:0}));
const reload=boot(copy(e.state)),rc=reload.state.characters.find(x=>x.id===c.id);
assert.equal(reload.newGamePlusView(rc.id).active,true);
assert.equal(reload.newGamePlusView(rc.id).frontier,1);
assert.equal(reload.newGamePlusView(rc.id).bestFloor,1);
assert.equal(reload.abandonNewGamePlus(rc.id),true);assert.equal(reload.newGamePlusView(rc.id).active,false);
assert.equal(reload.newGamePlusView(rc.id).bestFloor,1);
// Full 250-floor cycle via real production resolver on a disposable fixture.
for(let floor=2;floor<=250;floor++){
 assert.equal(c.progress.currentStage,floor);c.run.pendingRelicChoices=[];c.pendingCardReward=[];c.run.playerHp=e.maxHp(c);
 e.beginStage(c.id,floor);finish(e,c);
 assert.equal(e.newGamePlusView(c.id).frontier,floor);
}
assert.equal(e.newGamePlusView(c.id).completed,1);assert.equal(e.newGamePlusView(c.id).active,false);
assert.equal(e.newGamePlusView(c.id).achievements.filter(x=>x.earned).length,6);
assert.equal(c.progress.highestEver,250);
assert.equal(e.accountRefugeView().decorations.find(x=>x.id==='return').owned,true);
const second=e.createCharacter('Второй','bishop');const c2=e.state.characters.find(x=>x.id===second.id);
const initial=e.accountRefugeView();assert.equal(initial.heroes.length,2);
assert.equal(initial.selected,'stone');assert.equal(e.selectRefugeDecoration('unknown'),false);assert.equal(e.selectRefugeDecoration('return'),true);assert.equal(e.selectRefugeDecoration('stone'),true);
const earned=initial.decorations.find(x=>x.id==='banner');
assert.equal(earned.owned,false);
c2.achievements=['achievement_01','not-real'];
assert.equal(e.accountRefugeView().decorations.find(x=>x.id==='banner').owned,true);
assert.equal(e.selectRefugeDecoration('banner'),true);assert.equal(e.accountRefugeView().selected,'banner');
const restored=boot(copy(e.state));assert.equal(restored.accountRefugeView().selected,'banner');
c2.achievements=[];assert.equal(e.accountRefugeView().selected,'stone');
// Pure receipt boundary tests: simulated complete floor evidence stays separate from engine fixture above.
const p={id:'proof',progress:{currentStage:1},run:{id:'real-run',active:true,playerHp:100}};
moduleNG.start(p,true);p.run.ngPlusAttempt=1;
for(let i=1;i<=250;i++){p.progress.currentStage=i;const st={stage:i,boss:i===250,mobs:[{type:i===250?'boss':'mob'}],killedIndices:[0],ngPlusAttempt:1};const res=moduleNG.advance(p,st);assert.equal(res.frontier,i);}
assert.equal(p.newGamePlusV1.completed,1);assert.equal(p.newGamePlusV1.active,false);
assert.equal(moduleNG.advance(p,{stage:250}),null);
assert.equal(moduleNG.view(p,true).achievements.filter(x=>x.earned).length,6);
console.log('PASS refuge/NG+ runtime receipt, ownership, preservation, sequence, reload and milestone checks');
