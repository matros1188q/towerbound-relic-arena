'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createEngine}=require('../rpg-rework-v2.js'),cfg=require('../configs/balance/bundle.json').configs;
const mobs=new Set(),gates=new Set(),names=new Set(),patterns=new Set();
for(let floor=1;floor<=250;floor++){
 const engine=createEngine(cfg,{random:()=>.42}),hero=engine.createCharacter('Артур','assassin'),id=hero.id,c=engine.state.characters[0];
 c.progress.highestEver=floor-1;c.progress.currentStage=floor;
 engine.beginStage(id,floor);
 const old=floor%10===0,chapter=Math.floor((floor-1)/50);
 const gate=engine.gateAt(floor);
 assert.equal(!!gate,[5,15,25,35].includes(floor%50));
 for(let i=0;i<3;i++){
  const mob=engine.setExpeditionEncounter(id,i===1?'elite':'normal',false,false).mobs[0];
  assert.notEqual(mob.type,'boss');
  if(mob.mobId?.startsWith('sentry-')){
   const n=+mob.mobId.split('-')[1];assert.equal(Math.floor(n/4),chapter);mobs.add(n);names.add(mob.name);
  }
 }
 const final=engine.setExpeditionEncounter(id,old?'boss':'elite',true,old),m=final.mobs[0];
 assert.equal(final.boss,!!gate||old);
 if(gate){
  assert.equal(m.type,'boss');assert.equal(m.name,gate.name);assert.equal(m.mobId,gate.id);
  const n=+m.mobId.split('-')[1];assert.equal(Math.floor((n-20)/4),chapter);
  gates.add(n);names.add(m.name);patterns.add(gate.pattern.join('-'));
  assert.equal(gate.cycles.length,4);assert.equal(gate.phases.length,4);
  const restored=createEngine(cfg,{state:JSON.parse(JSON.stringify(engine.state))});
  assert.equal(restored.gateFor(restored.state.characters[0].run.stage.mobs[0],floor).id,gate.id);
  const stats=engine.getEnemyStats(id,floor,m);assert.ok(stats.hp>0&&stats.damage>0);
  assert.ok(stats.hp<engine.getEnemyStats(id,floor,{type:'boss'}).hp);
 }
 const result=engine.finishEnemy(id,{targetIndex:0});
 assert.equal(result.stageComplete,true);
 if(gate){assert.ok(!c.run.pendingRelicChoices?.length);assert.ok(result.silver>0)}
}
assert.deepEqual([mobs.size,gates.size,names.size,patterns.size],[20,20,40,20]);
for(const n of [...gates,...mobs]){
 const file=path.join(__dirname,'../assets/characters/wardens',String(n).padStart(2,'0')+'.webp');
 assert.equal(fs.readFileSync(file).toString('ascii',8,12),'WEBP');
}
console.log('250 floors, 20 gate bosses, 20 sentries, 40 sprites, progression and save checks passed');
