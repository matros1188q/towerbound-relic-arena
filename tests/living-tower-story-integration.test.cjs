'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const A=require('../living-tower-adventures.js'),C=require('../living-tower-combat-rules.js');
const ctx={window:{TowerboundLivingAdventures:A}};vm.runInNewContext(fs.readFileSync(require.resolve('../tower-expedition-map.js'),'utf8'),ctx);const M=ctx.window.TowerboundExpeditionMap;
const character={classId:'assassin',branch:'bleed',silver:100,progression:{}};
const q={classId:'assassin',silver:100,hp:70,maxHp:100,features:['lore']};
let found;
for(let i=0;i<300;i++){
 const m=M.createMap(73,'story-lore-'+i);M.enableLiving(m);A.ensure(m,{questEnabled:false});
 for(const n of M.availableNodes(m).filter(n=>n.type==='event'&&n.routeId!=='swift')){
  M.selectNode(m,n.id);let o=A.offer(m,n,q);if(o?.kind==='lore'){found={m,n,o};break;}
 }
 if(found)break;
}
assert(found,'real event can contain a lore fragment');
const {m,n,o}=found;
const r=A.resolve(m,n,o.choices[0].id,q,e=>A.recordLoreFragment(character,e.loreFragment));
assert.equal(r.ok,true,'actual accepted fragment persists in hero archive');
const canon=A.getLoreFragments(character);assert.equal(canon.length,1);assert.equal(canon[0].id,r.effects.loreFragment.id);
assert.equal(A.recordLoreFragment(character,r.effects.loreFragment),false,'duplicate does not create another archive record');
assert.deepEqual(A.getLoreFragments(JSON.parse(JSON.stringify(character))),canon,'archive survives serialization');
assert.equal(A.recordLoreFragment(character,{id:'forged',title:'Forged'}),false,'no unknown archive records');
assert.equal(A.recordLoreFragment(character,{...r.effects.loreFragment,text:'forged'}),false,'no text substitution');
let shrine;
for(let i=0;i<300;i++){let map=M.createMap(73,'story-shrine-'+i);M.enableLiving(map);C.ensure(map);let node=M.availableNodes(map).find(n=>n.type==='rest'&&n.routeId!=='swift');if(node){M.selectNode(map,node.id);M.completeCurrentNode(map);shrine={map,node};break}}
assert(shrine,'real rest room');
assert.equal(C.recordPreparation(shrine.map,shrine.node,{kind:'shrine',actual:true,outcome:'specialization_blessed',classId:'assassin',specId:'bleed'}),true,'real rest shrine grants branch-specific boon');
assert.equal(C.recordPreparation(shrine.map,shrine.node,{kind:'shrine',actual:true,outcome:'specialization_blessed',classId:'assassin',specId:'bleed'}),false,'one receipt only');
assert.equal(shrine.map.living.combat.pending.shrine.effect,'strength');
console.log('STORY INTEGRATION PASS: real lore archive and real shrine receipt');
// Never offer a route-opening riddle or class passage when only a final gate remains,
// or while another alternate path already owns the frontier.
for(const scenario of ['final','competing']){
 let got;
 for(let i=0;i<300;i++){
  const m=M.createMap(73,'story-block-'+scenario+i);M.enableLiving(m);A.ensure(m,{questEnabled:false});
  const n=M.availableNodes(m).find(n=>n.routeId!=='swift'&&n.type==='event');
  if(!n)continue;M.selectNode(m,n.id);
  if(scenario==='final')n.next=['boss'];else{
   let origin=n.next.map(id=>M.getNode(m,id)).find(x=>x&&x.type!=='boss'&&!x.livingOrigin);
   if(!origin)continue;
   const branch={...origin,id:'competing',livingEvolution:true,livingOrigin:origin.id};m.nodes.push(branch);n.next.push(branch.id);
  }
  got={m,n};break;
 }
 assert(got);
 for(const feature of ['riddle','class'])assert.equal(A.offer(got.m,got.n,{...q,classId:'assassin',features:[feature]}),null,'no promise of inaccessible route '+scenario+' '+feature);
}
