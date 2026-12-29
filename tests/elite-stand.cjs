const assert=require("node:assert/strict"),fs=require("node:fs");
const E=require("../elite-tactics.js"),ui=fs.readFileSync(require.resolve("../rpg-rework-ui.js"),"utf8");
const clone=x=>JSON.parse(JSON.stringify(x));
const bind=new Function("battle","c","window","logCombatEvent",
 'const live=()=>c,trainingSession=false,guildRaid=false,dailyBossSession=false,towerFloorSession=false;'+
 ui.slice(ui.indexOf('function bossReactionEnabled('),ui.indexOf('function bossReactionGuide('))+
 ui.slice(ui.indexOf('function standEnemy('),ui.indexOf('function planSquadOpening('))+
 ui.slice(ui.indexOf('function unrecordedDefeatedEnemies('),ui.indexOf('function finishTrainingEnemy('))+
 ';return {openEliteStand,eliteStandText,finishEliteStand,unrecordedDefeatedEnemies}');
const hero=()=>({run:{playerHp:50,stage:{mobs:[{type:"elite"}],killedIndices:[]}}});
const make=role=>({round:2,stage:12,actor:{type:"player"},isPlayerTurn:true,targetIndex:0,turnCards:[],enemies:[{index:0,type:"elite",alive:true,hp:50,maxHp:100,role,shield:0,poison:5,bleed:5,vulnerable:2}]});
const api=(b,c)=>bind(b,c,{TowerboundEliteTactics:E},()=>{});
const cases={normal:"ad",tank:"aa",healer:"asd",poison:"da",bleed:"ds",saboteur:"sa"};
for(const [role,combo] of Object.entries(cases)){
 const c=hero(),b=make(role),u=api(b,c),e=b.enemies[0];
 e.hp=51;u.openEliteStand(c);assert(!e.lastStandV1);
 e.hp=50;u.openEliteStand(c);assert(u.eliteStandText(true).includes("II"));
 b.turnCards=[...combo].map(k=>({a:"attack",d:"defense",s:"skill"})[k]);
 const restored=clone(b),v=api(restored,c),elite=restored.enemies[0];
 assert(E.standView(elite,restored).done);
 elite.hp=21;v.finishEliteStand(c);assert.equal(elite.hp,21);assert(elite.lastStandV1.broken);
 restored.round++;restored.turnCards=[];elite.hp=20;restored.enemies.push({index:1,hp:1,alive:true,type:"normal"});
 v.finishEliteStand(c);assert.equal(elite.hp,20);
 restored.enemies.pop();restored.round++;v.finishEliteStand(c);assert.equal(elite.hp,0);assert.equal(restored.enemyHp,0);
 assert.equal(v.unrecordedDefeatedEnemies(c).length,1);c.run.stage.killedIndices.push(0);assert.equal(v.unrecordedDefeatedEnemies(c).length,0);
 const fail=make(role),f=fail.enemies[0];fail.turnCards=["attack"];E.enterStand(f,fail);
 assert.equal(f.lastStandV1.deadline,3);assert.equal(E.settleStand(f,fail),null);
 fail.round++;fail.turnCards=[];assert(E.settleStand(f,fail));assert(f.lastStandV1.spent);
 assert.deepEqual([f.hp,f.shield,f.poison,f.bleed,f.vulnerable],({normal:[50,6,5,5,2],tank:[50,10,5,5,2],healer:[58,0,5,5,2],poison:[50,4,2,5,2],bleed:[54,0,5,2,2],saboteur:[50,5,5,5,1]})[role]);
 const once=JSON.stringify(f);assert(!E.settleStand(f,fail));assert.equal(JSON.stringify(f),once);
 fail.round++;assert(!E.settleStand(f,fail));assert(!E.enterStand(f,fail));
}
for(const flags of [{stage:11},{guildRaid:true},{dailyBoss:true},{towerFloor:true},{alternativeWin:{}},{prisonerRescue:true},{lyraGuard:{}},{enemyQueueState:{}}]){
 const b=Object.assign(make("tank"),flags),c=hero();api(b,c).openEliteStand(c);assert(!b.enemies[0].lastStandV1);
}
for(const flags of [{type:"boss"},{champion:true},{summoned:true},{linkPartnerIndex:1},{hp:0}]){
 const b=make("normal");Object.assign(b.enemies[0],flags);assert(!E.enterStand(b.enemies[0],b));
}
const fields=JSON.parse(ui.match(/const PERSISTED_BATTLE_FIELDS=(\[[^\n]+?\]);/)[1]);
for(const k of ["squadOpening","lyraGuard","turnCards"])assert(fields.includes(k));
assert(ui.indexOf('finishEliteStand(c);',ui.indexOf('function endPlayerTurn()'))<ui.indexOf('if(reconcileBattleCompletion())',ui.indexOf('function endPlayerTurn()')));
console.log("OK six elite roles, reload, grace round, one-shot effects, surrender, exclusions and persisted fields");
