const assert=require('node:assert/strict');
const core=require('../rpg-rework-v2.js'),A=require('../refuge-ngplus.js'),balance=require('../configs/balance/bundle.json').configs;
const engine=core.createEngine(balance,{random:()=>.5});
engine.createCharacter('Вершина','assassin');
const c=engine.state.characters[0];
c.level=100;c.progress.highestEver=159;c.progress.currentStage=160;
engine.beginStage(c.id,160);
engine.setExpeditionEncounter(c.id,'boss',true,true);
const stage=c.run.stage;
function evidence(c,s){return {version:1,stage:s.stage,runId:c.run.id,classId:c.classId,encounterIndex:Number(s.expeditionEncounterIndex)||0,rounds:3,sealBroken:true};}
const proof=evidence(c,stage);
assert.deepEqual(A.recordSummit(c,stage,proof,100),[]);
const result=engine.finishEnemy(c.id,{targetIndex:0,bossArchiveEvidence:proof});
assert(result.stageComplete);
assert(result.summitNotices.length);
assert.equal(A.summitView(c).count,2);

assert.equal(A.summitView({...c,id:"other"}).count,0);
const hero={id:'test',classId:'bishop',run:{active:true,id:'run',playerHp:100},progress:{highestEver:250}};
for(const plus of [false,true]){
 if(plus){
  hero.newGamePlusV1={version:1,characterId:hero.id,active:true,attempt:1,frontier:159,bestFloor:159,completed:0};
  hero.run.ngPlusAttempt=1;
 }
 for(let floor=160;floor<=250;floor+=10){
  hero.progress.currentStage=floor;
  if(plus)hero.newGamePlusV1.frontier=hero.newGamePlusV1.bestFloor=floor-1;
  const s=hero.run.stage={stage:floor,boss:true,expedition:true,expeditionFinal:true,mobs:[{type:'boss'}],killedIndices:[0],ngPlusAttempt:plus?1:undefined};
  const p=evidence(hero,s);
  for(const bad of [{autoReplay:true},{expeditionRoute:'swift'},{temporaryEncounterType:'rematch'},{expeditionFinal:false},{killedIndices:[]}]){
   const altered=hero.run.stage={...s,...bad};
   assert.deepEqual(A.recordSummit(hero,altered,p,100),[]);
  }
  hero.run.stage=s;
  for(const bad of [{runId:'old'},{training:true},{stage:1},{encounterIndex:99}])assert.deepEqual(A.recordSummit(hero,s,{...p,...bad},100),[]);
  if(!plus){
   hero.run.playerHp=1;
   assert.deepEqual(A.recordSummit(hero,s,{...p,rounds:20,sealBroken:false},100),[]);
   hero.run.playerHp=100;
  }
  assert(A.recordSummit(hero,s,p,100).length);
  assert.deepEqual(A.recordSummit(hero,s,p,100),[]);
  if(plus)assert(A.advance(hero,s));
 }
 assert.equal(A.summitView(JSON.parse(JSON.stringify(hero))).count,plus?30:20);
}
assert.equal(hero.newGamePlusV1.completed,1);
const state={characters:[hero],account:{}};
for(const id of ['glass','blades','sigils'])assert(A.selectDecoration(state,id,[]));
assert(!A.selectDecoration({characters:[c],account:{}},'glass',[]));
console.log('OK: core victory, 10 bosses, 30 marks, NG+ finish, duplicate and ineligible wins, save and cosmetic unlocks');
