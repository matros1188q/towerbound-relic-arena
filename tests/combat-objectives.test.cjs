const assert=require('assert');const fs=require('fs');const path=require('path');
const O=require('../combat-objectives.js');
const ui=fs.readFileSync(path.join(__dirname,'..','rpg-rework-ui.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const sw=fs.readFileSync(path.join(__dirname,'..','service-worker.js'),'utf8');
// availability
for(const stage of [1,2,10,20,30,40])assert.ok(!O.pathChoiceAvailable(stage)||stage%2===1&&stage%10!==0,'no path choice on boss floors');
assert.ok(!O.pathChoiceAvailable(1)&&!O.pathChoiceAvailable(10)&&O.pathChoiceAvailable(3)&&O.pathChoiceAvailable(11));
assert.ok(!O.objectiveAvailable(10)&&!O.objectiveAvailable(30)&&O.objectiveAvailable(6)&&O.objectiveAvailable(9)&&!O.objectiveAvailable(7));
// rolling is deterministic for a given random and covers every kind
const seen=new Set();for(let i=0;i<O.KINDS.length;i++){const objective=O.roll(9,3,()=>i/O.KINDS.length+.01);seen.add(objective.id);assert.ok(objective.label&&objective.description);}
assert.equal(seen.size,O.KINDS.length);
// evaluation
const swift=O.roll(9,3,()=>0);assert.equal(swift.id,'swift');assert.equal(swift.limit,6);
assert.ok(!O.failed(swift,{round:6})&&O.failed(swift,{round:7}));
const vitality={id:'vitality',limit:20};assert.ok(!O.failed(vitality,{hpStart:100,hpNow:80,maxHp:100})&&O.failed(vitality,{hpStart:100,hpNow:79,maxHp:100}));
assert.ok(!O.failed(vitality,{hpStart:50,hpNow:90,maxHp:100}),'healing never counts as damage');
const eco={id:'economical',limit:10};assert.ok(!O.failed(eco,{cardsPlayed:10})&&O.failed(eco,{cardsPlayed:11}));
const potion={id:'potionless',limit:0};assert.ok(!O.failed(potion,{potionUsed:false})&&O.failed(potion,{potionUsed:true}));
assert.ok(O.progress(swift,{round:3}).includes('3/6'));
// rewards
const choices=O.objectiveChoices([{id:'silver',amount:200},{id:'card'},{id:'relic'}]);
assert.deepEqual(choices.map(item=>item.id),['silver','card']);assert.equal(choices[0].amount,100);
assert.ok(O.PATHS.danger.hpMultiplier>1&&O.PATHS.danger.damageMultiplier>1&&O.PATHS.danger.reward);
assert.ok(O.PATHS.rest.healFraction>0&&!O.PATHS.rest.reward&&O.PATHS.standard.hpMultiplier===1);
// UI wiring
for(const needle of ['shouldOfferPathChoice(c)','showPathChoiceOverlay()','choosePath(t.dataset.pathChoice)','applyPathChoice(c,plan)','rollBattleObjective(c,plan,appliedPath)','resolveBattleObjective(c,completedBossStage)','"objective","objectiveStats","path"','battle.objectiveStats.potionUsed=true'])assert.ok(ui.includes(needle),'UI wiring: '+needle);
assert.ok(html.includes('combat-objectives.js')&&sw.includes('combat-objectives.js'));
assert.ok(html.indexOf('combat-objectives.js')<html.indexOf('<script src="./rpg-rework-ui.js'));
console.log('Battle objectives and path choice test passed.');
