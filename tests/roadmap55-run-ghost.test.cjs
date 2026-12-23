'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createEngine}=require('../rpg-rework-v2.js');
const dir=path.join(__dirname,'../configs/balance');
const configs=Object.fromEntries(fs.readdirSync(dir).filter(x=>x.endsWith('.json')&&x!=='bundle.json').map(x=>[x.slice(0,-5),JSON.parse(fs.readFileSync(path.join(dir,x)))]));
function setup(){const e=createEngine(configs,{now:()=>1800000000000,random:()=>0.89});const c=e.createCharacter('Private hero name','assassin');return {e,c:e.state.characters.find(x=>x.id===c.id)};}
const keys=['class_id','event_floor','heroic','level','outcome'];
function summary(e,c){return e.friendRunGhostSummary(c.id);}
{
 const {e,c}=setup();
 assert.equal(summary(e,c),null,'legacy/unplayed does not invent a run');
 c.progress.highestEver=44;c.progress.currentStage=45;e.beginStage(c.id,45);
 c.run.playerHp=0;e.confirmDeath(c.id);
 const s=summary(e,c);
 assert.deepEqual(Object.keys(s).sort(),keys);
 assert.equal(s.event_floor,45);assert.equal(s.outcome,'defeat');
 assert.equal(s.heroic,false);assert.equal(s.class_id,'assassin');
 assert.notEqual(c.progress.currentStage,45,'summary captured before checkpoint reset');
 assert.deepEqual(summary(createEngine(configs,{state:e.saveSnapshot()}),c),s,'persists through reload');
}
{
 const {e,c}=setup();c.progress.highestEver=249;c.progress.currentStage=250;e.beginStage(c.id,250);
 while(c.run.stage){e.finishEnemy(c.id,{targetIndex:c.run.stage.targetIndex??c.run.stage.enemyIndex});if(c.run.stage&&c.run.stage.killedIndices.length>=c.run.stage.mobs.length)break;}
 const s=summary(e,c);assert.ok(s);assert.equal(s.event_floor,250);assert.equal(s.outcome,'victory');assert.equal(s.heroic,false);
}
for(const type of ['training','guildRaid','dailyBoss','towerFloor']){
 const {e,c}=setup();e.beginStage(c.id,1);c.run.stage.temporaryEncounterType=type;c.run.playerHp=0;e.confirmDeath(c.id);assert.equal(summary(e,c),null,type);
}
{
 const {e,c}=setup();e.beginStage(c.id,1);c.run.stage.autoReplay=true;c.run.playerHp=0;e.confirmDeath(c.id);assert.equal(summary(e,c),null,'auto replay excluded');
}
{
 const {e,c}=setup();e.beginStage(c.id,1);e.confirmDeath(c.id);assert.equal(summary(e,c),null,'alive confirmDeath does not fabricate loss');
}
console.log('roadmap55 run summary runtime: OK');
