'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createEngine}=require('../rpg-rework-v2.js');
const dir=path.join(__dirname,'../configs/balance');
const configs=Object.fromEntries(fs.readdirSync(dir).filter(x=>x.endsWith('.json')&&x!=='bundle.json').map(x=>[x.slice(0,-5),JSON.parse(fs.readFileSync(path.join(dir,x)))]));
function make(classId){const e=createEngine(configs,{now:()=>1800000000000,random:()=>0.89});const c=e.createCharacter('Synthetic',classId);return{e,c:e.state.characters.find(x=>x.id===c.id)};}
function encounter(e,c,type,options={}){
 e.beginStage(c.id,options.stage||1);
 const s=c.run.stage;
 // One actual game enemy with a fixture type; use the actual finishEnemy resolver.
 s.mobs=[{...s.mobs[0],type}];s.killedIndices=[];s.enemyIndex=s.targetIndex=0;
 Object.assign(s,options.stageData||{});
 if(options.daily)c.run.dailyChallengeActive=true;
 e.finishEnemy(c.id,{targetIndex:0});
}
for(const [id,type] of Object.entries({assassin:'normal',bishop:'normal',dragonkin:'boss',destroyer:'elite',elemental:'normal',duelist:'normal',shaman:'elite'})){
 const {e,c}=make(id);assert.equal(c.guildTaskV1,undefined,'no invented progress');
 encounter(e,c,type);assert.equal(c.guildTaskV1,1,id+' actual metric');
 const restored=createEngine(configs,{state:e.saveSnapshot()});assert.equal(restored.state.characters[0].guildTaskV1,1,id+' persisted');
}
for(const [id,type] of Object.entries({dragonkin:'normal',destroyer:'normal',elemental:'elite',shaman:'normal'})){
 const {e,c}=make(id);encounter(e,c,type);assert.equal(c.guildTaskV1,undefined,id+' wrong enemy ignored');
}
{
 const {e,c}=make('duelist');encounter(e,c,'normal',{stageData:{potionUsedTargets:[0]}});assert.equal(c.guildTaskV1,undefined,'potion encounter excluded');
}
{
 const {e,c}=make('bishop');encounter(e,c,'normal',{stageData:{expedition:true,expeditionFinal:false}});assert.equal(c.guildTaskV1,undefined,'not entire stage');
}
for(const type of ['training','guildRaid','dailyBoss','towerFloor']){
 const {e,c}=make('assassin');encounter(e,c,'normal',{stageData:{temporaryEncounterType:type}});assert.equal(c.guildTaskV1,undefined,type);
}
{
 const {e,c}=make('assassin');encounter(e,c,'normal',{daily:true});assert.equal(c.guildTaskV1,undefined,'daily challenge excluded');
}
console.log('roadmap56 guild class task runtime: OK');
