'use strict';
const assert=require('node:assert/strict');
const {createEngine}=require('../rpg-rework-v2.js');
const config=require('../configs/balance/bundle.json').configs;
const clone=x=>structuredClone(x);
let seq=0;
function fixture(stage=10,mode='normal'){
  const E=createEngine(clone(config),{now:()=>1700000000000+seq++,random:()=>.31});
  E.createCharacter('QA checkpoint','dragonkin');const c=E.state.characters[0];
  // Isolated fixture only: legal entry to the previous-floor-cleared state, native engine stage plan and native summon shape.
  c.difficulty=mode;c.progress.highestEver=stage-1;c.progress.currentStage=stage;
  E.beginStage(c.id,stage);E.setExpeditionEncounter(c.id,'boss',true,stage%10===0||stage===5);
  c.deck=[{id:'strike',instanceId:'qa-strike',classId:'common',type:'attack',cost:1,effects:{damage:6}},
          {id:'defend',instanceId:'qa-defend',classId:'common',type:'defense',cost:1,effects:{block:5}}];
  c.hand=[];c.discard=[];c.exhaustPile=[];
  const st=c.run.stage;
  if(stage%10===0){assert.equal(st.mobs[0].type,'boss');for(const role of ['poison','normal'])st.mobs.push({index:st.mobs.length,type:'normal',role,weakness:null,resistance:null,statMultiplier:1,poison:0,bleed:0,weak:0,vulnerable:0});st.count=st.mobs.length;}
  return {E,c,st};
}
const expectedDeck=c=>[...c.deck,...c.hand,...c.discard,...c.exhaustPile];
function verify(order,mode='normal',stage=10){
 const {E,c,st}=fixture(stage,mode);const initialSilver=c.silver,initialXp=c.xp,receipts=[];let prior=c.run.snapshot;
 assert.equal(prior,null);
 for(let i=0;i<order.length;i++){
  const index=order[i],r=E.finishEnemy(c.id,{targetIndex:index});receipts.push(r);
  if(i<order.length-1){assert.equal(r.stageComplete,false,'unfinished encounter');assert.equal(c.run.snapshot,prior,'no premature snapshot');const balance=c.silver;assert.throws(()=>E.finishEnemy(c.id,{targetIndex:index}),/уже повержен/);assert.equal(c.silver,balance,'no reward replay');}
  else {assert.equal(r.stageComplete,true);assert.equal(r.encounterComplete,true);assert.equal(c.progress.highestEver,stage);assert.equal(c.progress.currentStage,stage+1);}
 }
 if(mode==='hardcore'||stage%10!==0){assert.equal(c.run.snapshot,null,'non-checkpoint floor/mode');return {order,mode,stage,xp:c.xp-initialXp,silver:c.silver-initialSilver};}
 assert.ok(c.run.snapshot,'completed boss must create snapshot irrespective of final enemy');
 const cp=clone(c.run.snapshot);assert.equal(cp.stage,stage+1);
 assert.equal(cp.hp,c.run.playerHp);assert.equal(cp.silver,c.silver);
 assert.deepEqual(cp.deck,JSON.parse(JSON.stringify(expectedDeck(c))));assert.deepEqual(cp.gear,JSON.parse(JSON.stringify(c.gear)));assert.deepEqual(cp.relics,c.relics);
 assert.equal(new Set(cp.deck.map(x=>x.instanceId)).size,cp.deck.length,'unique checkpoint cards');
 assert.throws(()=>E.finishEnemy(c.id,{targetIndex:order.at(-1)}),/Нет активного этапа/);assert.deepEqual(c.run.snapshot,cp,'no duplicate completion');
 const reload=createEngine(clone(config),{state:clone(E.saveSnapshot()),now:()=>1700000100000+seq++,random:()=>.31});
 assert.deepEqual(reload.state.characters[0].run.snapshot,cp,'checkpoint persists on reload');
 const currency=c.silver,xp=c.xp,gear=clone(c.gear),relics=clone(c.relics),deck=clone(expectedDeck(c));
 return {E,c,cp,order,stage,mode,currency,xp,gear,relics,deck,result:{order,mode,stage,xp:c.xp-initialXp,silver:c.silver-initialSilver,checkpointStage:cp.stage,checkpointHp:cp.hp,uniqueLootIds:new Set(receipts.flatMap(r=>r.loot).map(x=>x.id)).size,lootRows:receipts.flatMap(r=>r.loot).length}};
}
const a=verify([0,1,2]),b=verify([1,2,0]);
for(const [x,gift] of [[a,0],[b,null]]){
 const {E,c,cp}=x;E.beginStage(c.id,11);c.run.playerHp=0;c.run.rebirthOffer=gift!==null;
 const preview=E.deathPreview(c.id),beforeXp=c.xp;
 const result=E.confirmDeath(c.id,gift);
 assert.equal(c.xp,Math.max(0,beforeXp-preview.experienceLoss));
 assert.equal(c.run.stage,null);
 if(gift!==null){
   assert.equal(c.progress.currentStage,cp.stage);assert.equal(c.silver,cp.silver+250);
   assert.equal(result.checkpointRestored,true);assert.equal(result.checkpointStage,11);
   assert.deepEqual(c.deck,cp.deck);assert.deepEqual(c.gear,cp.gear);assert.deepEqual(c.relics,cp.relics);
   assert.deepEqual(c.run.snapshot,cp);assert.equal(c.run.playerHp,Math.min(cp.hp,E.maxHp(c)));assert.ok(c.run.playerHp>=1&&c.run.playerHp<=E.maxHp(c));
 }else{
   assert.equal(c.progress.currentStage,1);assert.equal(result.checkpointRestored,false);assert.equal(c.run.snapshot,null);
   assert.equal(c.run.playerHp,E.maxHp(c));assert.equal(c.silver,x.currency);assert.deepEqual(c.gear,x.gear);
 }
 assert.equal(c.progress.highestEver,10);
 console.log('DEATH_BRANCH '+JSON.stringify({gift,checkpoint:c.progress.currentStage,hp:c.run.playerHp,max:E.maxHp(c),xpLoss:preview.experienceLoss,silver:c.silver,level:c.level}));
}
// Explicit lower-HP saved checkpoint fixture: preserves a legal injured checkpoint, not a free heal.
const injured=verify([0,2,1]);injured.c.run.snapshot.hp=17;injured.E.beginStage(injured.c.id,11);injured.c.run.playerHp=0;injured.c.run.rebirthOffer=true;injured.E.confirmDeath(injured.c.id,0);assert.equal(injured.c.run.playerHp,17);assert.ok(injured.E.maxHp(injured.c)>17);console.log('LOW_CHECKPOINT_HP '+injured.c.run.playerHp);
// Legacy active battle without valid checkpoint: all durable original instances survive, not just draw pile.
const legacy=fixture(11), lc=legacy.c, LE=legacy.E;
const card=(id,instanceId,extra={})=>({id,instanceId,classId:'common',type:'skill',cost:1,effects:{block:5},...extra});
const a1=card('defend','legacy-deck'),a2=card('strike','legacy-hand',{isUpgraded:true,effects:{damage:10}}),a3=card('gear_evasion','legacy-gear',{sourceType:'equipment',sourceItemId:'fixture-gear'}),a4=card('dash','legacy-discard'),a5=card('defend','legacy-exhaust',{exhaust:true});
lc.deck=[a1];lc.hand=[a2,a3,card('temp','temp-generated',{battleGenerated:true})];lc.discard=[a4,a2,card('jam','temp-jam',{battleOrigin:'jam'})];lc.exhaustPile=[a5,card('temp2','temp-sabotage',{sabotageSource:'enemy'}),card('temp3','temp-other',{temporary:true})];
const owned=[a1,a2,a3,a4,a5], saved=JSON.parse(JSON.stringify(LE.equippedSavedDeck(lc.id)||null)),silver=lc.silver;
lc.run.snapshot=null;lc.run.playerHp=0;lc.run.rebirthOffer=true;
LE.confirmDeath(lc.id,0);
assert.deepEqual(lc.deck,owned,'exact pre-death durable pool, deduplicated and temporary-free');
assert.deepEqual(lc.hand,[]);assert.deepEqual(lc.discard,[]);assert.deepEqual(lc.exhaustPile,[]);
assert.deepEqual(lc.run.snapshot.deck,owned);assert.equal(lc.run.snapshot.legacyFallback,true);
assert.equal(lc.progress.currentStage,11);assert.equal(lc.silver,silver+250);
assert.deepEqual(LE.equippedSavedDeck(lc.id)||null,saved);
assert.ok(lc.run.playerHp>=1&&lc.run.playerHp<=LE.maxHp(lc));
console.log('LEGACY_FALLBACK '+JSON.stringify({pool:lc.deck.map(x=>({id:x.id,instanceId:x.instanceId,isUpgraded:x.isUpgraded||false,sourceType:x.sourceType||'run'})),hp:lc.run.playerHp,max:LE.maxHp(lc),silver:lc.silver}));
const ordinary=verify([0],'normal',9),hardcore=verify([0,1,2],'hardcore',10),gate=verify([0],'normal',5);
console.log('PASS checkpoint both kill orders, no premature/duplicate completion, persist/reload, gift and no-gift rollback, ordinary/floor5/hardcore exclusions '+JSON.stringify({a:a.result,b:b.result,ordinary,hardcore,gate}));
