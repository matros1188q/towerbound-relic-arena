'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const ctx={};ctx.window=ctx;
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../tower-expedition-map.js'),'utf8'),ctx);
const E=require('../living-tower-evolution.js'), A=ctx.TowerboundExpeditionMap;
const copy=v=>JSON.parse(JSON.stringify(v));
function fixture(seed='evolution',stage=173){const map=A.createMap(stage,seed,{secretFloorAvailable:true});A.enableLiving(map);const profile=E.createProfile();assert(E.ensure(map,profile).changed);return{map,profile};}
function nodeAt(map,route,layer,world='real'){const original=map.nodes.find(n=>!n.livingWorld&&n.routeId===route&&n.layer===layer);return world==='reflection'?A.getNode(map,'mirror-'+original.id):original;}
function changeNode(node,type,eventKind=null){node.type=type;node.eventKind=eventKind;const def=A.NODE_TYPES[type];node.risk=def.risk;node.reward={xp:def.xp,loot:def.loot};node.label=def.label;}
function enter(f,node,world='real',outcome='completed'){
 if(f.map.living.world!==world)assert(A.setLivingWorld(f.map,world));
 assert(A.availableNodes(f.map).some(n=>n.id===node.id),node.id+' accessible');
 A.selectNode(f.map,node.id);A.completeCurrentNode(f.map);
 return E.complete(f.map,node.id,f.profile,{outcome});
}
function branch(f,reason){
 const result=E.describe(f.map,A.availableNodes(f.map),f.profile);const b=f.map.nodes.find(n=>n.livingEvolution&&n.livingEvolutionReason===reason);
 assert(b,'expected branch '+reason);assert.equal(b.livingWorld,'both');assert(b.livingEvolution===true);
 const source=A.getNode(f.map,b.livingEvolutionFrom),target=A.getNode(f.map,b.livingOrigin);
 assert(source.next.includes(b.id));assert.equal(target.routeId,b.routeId);assert.equal(target.layer,b.layer);
 assert.deepEqual(copy(b.next),copy(target.next));assert(!target.secretFloor);assert.notEqual(target.type,'boss');assert(!b.secretFloor);
 assert(result.notices.length>0);return b;
}
// Real completed rooms only — preview and merely selecting a room never create a receipt.
{
 const f=fixture('receipts');const node=nodeAt(f.map,'standard',0);
 assert.equal(E.complete(f.map,node.id,f.profile,{outcome:'portal_sealed'}).changed,false);
 A.selectNode(f.map,node.id);
 assert.equal(E.complete(f.map,node.id,f.profile,{outcome:'portal_sealed'}).changed,false);
 A.completeCurrentNode(f.map);
 assert(E.complete(f.map,node.id,f.profile,{outcome:'completed'}).changed);
 const snap=copy(f);
 assert.equal(E.complete(f.map,node.id,f.profile,{outcome:'portal_sealed'}).changed,false);
 assert.deepEqual(copy(f),snap);
 assert.equal(f.profile.routes.standard,1);
}
// Cross-world action must be actually confirmed, and opens only the other world.
{
 const f=fixture('portal');const n=nodeAt(f.map,'standard',0);changeNode(n,'event','seal_portal');
 enter(f,n,'real','portal_sealed');const b=branch(f,'cross-world');
 assert.equal(b.livingRequiredWorld,'reflection');assert.equal(E.isAvailable(f.map,b),false);
 assert(A.setLivingWorld(f.map,'reflection'));assert(E.isAvailable(f.map,b));
 assert.equal(f.map.living.evolution.history[0].outcome,'portal_sealed');
 const restored=copy(f);assert.equal(E.ensure(restored.map,restored.profile).changed,false);
 assert.deepEqual(copy(restored),copy(f));assert(E.isAvailable(restored.map,A.getNode(restored.map,b.id)));
 const corrupt=copy(restored);A.getNode(corrupt.map,b.id).next=['boss'];assert(!E.isAvailable(corrupt.map,A.getNode(corrupt.map,b.id)));
 const fake=copy(b);fake.id='fake';assert(!E.isAvailable(f.map,fake));
}
{
 const f=fixture('portal-left');const n=nodeAt(f.map,'standard',0);changeNode(n,'event','seal_portal');
 enter(f,n,'real','portal_left');assert(!f.map.nodes.some(n=>n.livingEvolution));
 assert(!f.map.living.evolution.runes.real);
}
{
 const f=fixture('bad-outcome');const n=nodeAt(f.map,'standard',0);changeNode(n,'merchant');
 enter(f,n,'real','portal_sealed');assert(!f.map.nodes.some(n=>n.livingEvolution));assert.equal(f.map.living.evolution.history[0].outcome,'completed');
}
// Pair the real and reflection runes with actual encounters, one reward branch.
{
 const f=fixture('runes');const a=nodeAt(f.map,'standard',0),b=nodeAt(f.map,'standard',1,'reflection');changeNode(a,'battle');changeNode(b,'battle');
 enter(f,a,'real','battle_won');assert(f.map.living.evolution.runes.real);assert(!f.map.living.evolution.runes.reflection);
 enter(f,b,'reflection','battle_won');const fork=branch(f,'paired-runes');assert(E.isAvailable(f.map,fork));
 const before=copy(f);assert.equal(E.complete(f.map,b.id,f.profile,{outcome:'battle_won'}).changed,false);assert.deepEqual(copy(f),before);
 // Enter the ordinary alternative, not just inspect its shape; the replaced
 // room remains locked and cannot be claimed afterward.
 assert(A.setLivingWorld(f.map,'real'));assert(E.isAvailable(f.map,fork));
 const target=A.getNode(f.map,fork.livingOrigin);assert(A.availableNodes(f.map).some(n=>n.id===fork.id));
 A.selectNode(f.map,fork.id);assert(!E.isAvailable(f.map,fork));A.completeCurrentNode(f.map);
 E.complete(f.map,fork.id,f.profile,{outcome:'cache_claimed'});
 assert.equal(target.status,'locked');assert(!A.availableNodes(f.map).some(n=>n.id===target.id));
}
// Order-sensitive combinations and cross-world resonant terrain create real distinct gates.
{
 const f=fixture('combination');const a=nodeAt(f.map,'standard',0),b=nodeAt(f.map,'standard',1);changeNode(a,'rest');changeNode(b,'battle');
 enter(f,a,'real','rest_forged');enter(f,b,'real','battle_won');branch(f,'room-combination');
}
{
 const f=fixture('resonance');const a=nodeAt(f.map,'standard',0),b=nodeAt(f.map,'standard',1,'reflection');changeNode(a,'rest');changeNode(b,'merchant');a.terrain=b.terrain='ruins';
 enter(f,a,'real','rest_healed');enter(f,b,'reflection','merchant_bought');branch(f,'room-resonance');
}
{
 const f=fixture('linked-door');const a=nodeAt(f.map,'standard',0),b=nodeAt(f.map,'standard',1);changeNode(a,'merchant');changeNode(b,'cache');
 enter(f,a,'real','merchant_bought');enter(f,b,'real','cache_claimed');branch(f,'interconnected-door');
}
// Reflection pressure changes the real offered node type (not merely its displayed risk).
{
 const f=fixture('pressure');const nodes=[0,1,2,3].map(i=>nodeAt(f.map,'standard',i,'reflection'));
 for(const n of nodes)changeNode(n,'rest');
 enter(f,nodes[0],'reflection','rest_healed');assert.equal(f.map.living.evolution.pressure,0);
 enter(f,nodes[1],'reflection','rest_healed');assert.equal(f.map.living.evolution.pressure,1);
 assert.equal(nodes[2].type,'battle');assert.equal(nodes[2].risk,A.NODE_TYPES.battle.risk);
 enter(f,nodes[2],'reflection','battle_won');assert.equal(f.map.living.evolution.pressure,2);assert.equal(nodes[3].type,'elite');
 enter(f,nodes[3],'reflection','battle_won');assert.equal(f.map.living.evolution.pressure,3);const secret=branch(f,'pressure-secret');assert.equal(secret.type,'cache');assert.equal(secret.livingRequiredWorld,'reflection');
 const snap=copy(f);E.describe(f.map,A.availableNodes(f.map),f.profile);assert.deepEqual(copy(f),snap);
}
// Safe-route behavior is remembered across maps and offers a real replacement branch to danger/standard.
{
 const f=fixture('memory-floor-1');for(let i=0;i<3;i++)enter(f,nodeAt(f.map,'swift',i),'real');
 assert.equal(f.profile.routes.swift,3);
 const map=A.createMap(174,'memory-floor-2');A.enableLiving(map);const g={map,profile:f.profile};
 assert(E.ensure(map,g.profile).changed);const b=branch(g,'memory');assert.notEqual(b.routeId,'swift');assert(['battle','elite'].includes(b.type));assert(E.isAvailable(map,b));
 assert.equal(g.profile.routes.swift,3);assert.equal(g.map.currentNodeId,'start');
}
// Existing fast-victory branch remains exclusive; do not add a second offer at the same frontier.
{
 const f=fixture('victory');const a=nodeAt(f.map,'standard',0),b=nodeAt(f.map,'standard',1);changeNode(a,'rest');changeNode(b,'battle');
 enter(f,a,'real','rest_forged');A.selectNode(f.map,b.id);assert(A.recordLivingVictory(f.map,b.id,1));A.completeCurrentNode(f.map);
 E.complete(f.map,b.id,f.profile,{outcome:'battle_won'});assert.equal(b.next.filter(id=>A.getNode(f.map,id)?.livingVictory).length,1);assert(!b.next.some(id=>A.getNode(f.map,id)?.livingEvolution));
}
// All stages, all routes, alternating realms, actual completion only. Original
// next edges remain present; optional branches use the same outgoing edge set.
for(let stage=1;stage<=250;stage++){
 for(const route of ['swift','standard','danger']){
  const f=fixture('living-evolution-'+stage+'-'+route,stage),original=copy(f.map.nodes.filter(n=>!n.livingWorld)),initial=f.map.nodes.length;
  let rooms=0;
  while(!f.map.completed&&rooms<10){
   const realm=rooms%2===0?'reflection':'real';if(f.map.living.world!==realm)A.setLivingWorld(f.map,realm);
   const choices=A.availableNodes(f.map).filter(n=>!n.livingEvolution);
   const n=choices.find(n=>n.routeId===route)||choices.find(n=>n.type==='boss')||choices[0];assert(n,stage+' no dead end');
   A.selectNode(f.map,n.id);if(n.type!=='boss'){A.completeCurrentNode(f.map);E.complete(f.map,n.id,f.profile,{outcome:'completed'});}rooms++;
   const saved=copy(f);assert.equal(E.ensure(saved.map,saved.profile).changed,false);assert.deepEqual(copy(saved),copy(f));
  }
  assert(f.map.completed&&rooms<=9,stage+' boss reachable');
  assert(f.map.nodes.length-initial<=E.MAX_BRANCHES);assert(f.map.living.evolution.history.length<=E.MAX_HISTORY);
  for(const n of original){const actual=A.getNode(f.map,n.id);assert(n.next.every(id=>actual.next.includes(id)));assert.equal(actual.type,n.type);}
  for(const b of f.map.nodes.filter(n=>n.livingEvolution)){const src=A.getNode(f.map,b.livingEvolutionFrom),target=A.getNode(f.map,b.livingOrigin);assert(src.next.includes(b.id));assert.equal(b.routeId,target.routeId);assert.equal(b.layer,target.layer);assert.deepEqual(copy(b.next),copy(target.next));assert(!target.secretFloor);assert.notEqual(target.type,'boss');}
 }
}
console.log('Living Tower evolution: verified 250 floors × 3 routes, bounded receipts, actual cross-realm effects, runes/combos/doors, pressure, memory, recon and JSON resume.');
