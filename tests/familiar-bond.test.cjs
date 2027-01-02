const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const {familiarBond}=require("../rpg-rework-v2.js");
const s=fs.readFileSync("rpg-rework-ui.js","utf8");
const cues=[];
const ctx={playSfx:id=>cues.push(id),performance:require('node:perf_hooks').performance,campaignBattle:()=>true,engine:{maxHp:()=>100},trackStatusValue:(o,k,v)=>o[k]=v,logCombatEvent(){},showFloatingText(){},drawCards:()=>1};
ctx.window=ctx;
vm.runInNewContext(fs.readFileSync('familiar-life.js','utf8'),ctx);
assert.equal(typeof ctx.TBPetLife?.power,'function','the current production familiar power module is installed');
vm.runInNewContext(s.slice(s.indexOf(" const familiarCommands="),s.indexOf(" function callPet(")),ctx);
for(const id of ["wolf","golem","raven","owl","bat"]){
 const row={kills:14,alternate:true},hero={towerTrail:{bonds:{[id]:row}},classId:"duelist",run:{playerHp:100,stage:{}}};
 assert.equal(familiarBond(hero,id).alternate,false);
 row.kills=15;assert.equal(familiarBond(hero,id).age,2);
 row.kills=75;const rec=hero.run.stage.familiarV1={id,opened:true,...familiarBond(hero,id)};
 ctx.battle={targetIndex:1,enemies:[0,1].map(index=>({index,alive:true,hp:3}))};
 assert.equal(ctx.applyPetCommand(hero,rec,true),false);
 assert.equal(ctx.applyPetCommand(hero,rec),true);
 assert.equal(ctx.applyPetCommand(hero,rec),false);
 assert.equal(ctx.battle.cardBlock,2);
 assert.equal(Object.keys(ctx.battle.enemies[0]).length,3);
 assert.equal(Object.keys(ctx.battle.enemies[1]).length,4);
 assert.equal(familiarBond({},id).age,1);
}
assert.deepEqual(cues,['growl'],'the wolf cue fires exactly once on accepted command');
console.log("PASS five paths, shared charge and hero isolation");
