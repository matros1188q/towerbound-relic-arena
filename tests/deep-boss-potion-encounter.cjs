'use strict';
const assert=require('node:assert/strict');
const {createEngine}=require('../rpg-rework-v2.js');
const {configs}=require('../configs/balance/bundle.json');
const clone=x=>JSON.parse(JSON.stringify(x));
let tick=0;
function fixture({scope='campaign',forbid=true,boss=true,killed=false,target=1,source='daily'}={}){
 const E=createEngine(clone(configs),{now:()=>1700000000000+tick++,random:()=>.31});
 const created=E.createCharacter('QA Potion','dragonkin'),c=E.state.characters.find(x=>x.id===created.id),floor=boss?10:9;
 c.progress.highestEver=floor-1;c.progress.currentStage=floor;
 E.beginStage(c.id,floor);
 // Isolated fixture: the original boss plan and the exact summoned add shape
 // used by rpg-rework-ui.js summonBossAdds (normal/poison and normal).
 const st=c.run.stage;
 if(boss){
  assert.equal(st.mobs[0].type,'boss');
  for(const role of ['poison','normal'])st.mobs.push({index:st.mobs.length,type:'normal',role,weakness:null,resistance:null,statMultiplier:1,poison:0,bleed:0,weak:0,vulnerable:0});
  st.count=st.mobs.length;
 }else assert(!st.mobs.some(x=>x.type==='boss'));
 c.run.dailyModifier=null;c.run.season={modifier:null};c.run.runModifierId=null;
 if(scope==='tower'){
  st.temporaryEncounterType='tower';st.temporaryBossNoPotion=forbid;
 }else if(forbid){
  const mod={id:'boss_no_heal',boss_no_potion:true,reward_silver_multiplier:1.2};
  if(source==='season')c.run.season={modifier:mod};else c.run.dailyModifier=mod;
 }
 if(killed){assert(boss);assert.equal(E.finishEnemy(c.id,{targetIndex:0}).stageComplete,false);assert(st.killedIndices.includes(0));}
 E.selectTarget(c.id,target);
 assert.equal(st.targetIndex,target);
 c.run.playerHp=1;
 const potion=c.bag.find(x=>x.type==='healing_potion'&&x.quantity>0);
 return{E,c,st,potion};
}
function assertBlocked(row){
 const {E,c,st,potion}=fixture(row); const before=E.saveSnapshot(),qty=potion.quantity;
 assert.throws(()=>E.useHealingPotion(c.id,potion.id),/запрещает зелья/,'boss potion ban must cover entire encounter, independent of selected add');
 assert.equal(potion.quantity,qty);assert.equal(c.run.playerHp,1);assert.deepEqual(E.saveSnapshot(),before,'denied potion must not consume resources or mutate run');return {scope:row.scope||'campaign',source:row.source||'daily',killed:!!row.killed,target:st.targetIndex,qty};
}
const blocked=[];
for(const source of ['daily','season'])for(const killed of [false,true])for(const target of killed?[1,2]:[0,1,2])blocked.push(assertBlocked({source,killed,target}));
for(const killed of [false,true])for(const target of killed?[1,2]:[0,1,2])blocked.push(assertBlocked({scope:'tower',killed,target}));
function assertAllowed(row){
 const {E,c,potion}=fixture(row);const qty=potion.quantity,hp=c.run.playerHp,max=E.maxHp(c);
 const heal=E.potionHealAmount(c.id,potion.id);
 assert.equal(E.useHealingPotion(c.id,potion.id),Math.min(max,hp+heal));assert.equal(potion.quantity,qty-1);
 return {scope:row.scope||'campaign',boss:row.boss,forbid:row.forbid,heal,qty};
}
const allowed=[assertAllowed({boss:false,forbid:true}),assertAllowed({boss:true,forbid:false}),assertAllowed({scope:'tower',boss:true,forbid:false})];
// Check actual UI gate uses the same durable encounter predicate; the original
// native browser checks also cover UI control visibility and trusted tap.
const fs=require('node:fs');const source=fs.readFileSync(require.resolve('../rpg-rework-ui.js'),'utf8');
const block=source.slice(source.indexOf('function battlePotionBlockReason('),source.indexOf('function toggleBattleSpeed('));
assert.ok(/stage\?\.mobs\?\.some\(mob=>mob\?\.type==="boss"\)/.test(block),'UI checks whole encounter rather than selected target');
console.log('PASS boss potion encounter  '+JSON.stringify({blocked,allowed}));
