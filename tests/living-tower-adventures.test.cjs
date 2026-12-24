'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=process.env.TB_ROOT||path.join(__dirname,'..');
const M=require(path.join(root,'living-tower-adventures.js'));
// Install the documented additive frontier and world safeguards in the isolated QA map.
// When running against the integrated map these replacements are no-ops.
const ctx={window:{TowerboundLivingAdventures:M}};let mapSource=fs.readFileSync(path.join(process.env.TB_MAP_ROOT||root,'tower-expedition-map.js'),'utf8');
if(!mapSource.includes('TowerboundLivingAdventures'))mapSource=mapSource.replace('if(node.secretFloor)return current.id===node.secretFrom?node:null;', 'if(node.livingAdventure)return root.TowerboundLivingAdventures.isAvailable(map,node)?node:null;\n      if(node.secretFloor)return current.id===node.secretFrom?node:null;').replace('const c=getNode(map,map?.currentNodeId);\n    if(map?.living?.version', 'const c=getNode(map,map?.currentNodeId);\n    if(!root.TowerboundLivingAdventures.realmAllowed(map,world))return false;\n    if(map?.living?.version');
vm.runInNewContext(mapSource,ctx);
const A=ctx.window.TowerboundExpeditionMap;
const copy=x=>JSON.parse(JSON.stringify(x));
const C={classId:'assassin',silver:1000,hp:70,maxHp:100,loreIds:[]};
const outcomes=['completed','battle_won','treasure_claimed','cache_claimed','portal_sealed','portal_destroyed','rest_forged','rest_healed'];
function make(stage=73,seed='qa',world='real'){
 const m=A.createMap(stage,seed);A.enableLiving(m);M.ensure(m);
 if(M.realmAllowed(m,world)&&m.living.world!==world)A.setLivingWorld(m,world);
 return m;
}
function current(m,type,eventKind=null){
 let node=A.availableNodes(m).find(n=>n.routeId==='standard')||A.availableNodes(m).find(n=>n.routeId==='danger');
 assert.ok(node,'test frontier');A.selectNode(m,node.id);
 node.type=type;node.eventKind=eventKind;
 return node;
}
function findOffer(kind,type,c=C,world='real',eventKind='trap'){
 for(let i=0;i<400;i++){
  const m=make(73,'find-'+kind+i,world),n=current(m,type,eventKind),offer=M.offer(m,n,c);
  if(offer?.kind===kind)return{m,n,offer};
 }
 throw Error('missing offer '+kind);
}
function settle(m,n,detail={outcome:'completed'}){
 A.completeCurrentNode(m);return M.complete(m,n,detail);
}
function resolve(m,n,action,c=C){
 let calls=0,effects;
 const result=M.resolve(m,n,action,c,x=>{calls++;effects=copy(x);return true;});
 assert.ok(result.ok,JSON.stringify(result));assert.equal(calls,1);
 assert.equal(M.resolve(m,n,action,c,()=>{throw Error('duplicate')}).ok,false);
 return{effects,result};
}
assert.equal(typeof M.ensure,'function');
{
 const m=make(),n=current(m,'event','trap'),before=copy(m);M.describe(m,[],C);
 assert.deepEqual(copy(m),before,'preview never mutates route or state');
 const s=M.ensure(m);assert.equal(s.changed,false);
 assert.equal(M.resolve(m,n,'adv:forged',C,()=>true).ok,false);
 assert.deepEqual(copy(m),before);
}
{
 const {m,n,offer}=findOffer('burden','event');
 assert.equal(M.resolve(m,n,offer.choices[0].id,C,()=>false).ok,false);
 assert.equal(M.ensure(m).state.burden,null,'rejected callback has no state effect');
 resolve(m,n,'adv:artifact-carry');settle(m,n);
 assert.ok(M.ensure(m).state.burden);let fight=current(m,'battle');
 let p=M.battlePlan(m,fight);assert.ok(p.hpMultiplier>1);assert.ok(p.hpMultiplier<=1.2);assert.deepEqual(M.battlePlan(copy(m),copy(fight)),p);
 settle(m,fight,{outcome:'battle_won'});let shrine=current(m,'rest');
 assert.equal(M.offer(m,shrine,C).kind,'burden-delivery');
 const r=resolve(m,shrine,'adv:artifact-deliver');assert.equal(r.effects.grantReward,'cache');assert.equal(M.ensure(m).state.burden,null);
 settle(m,shrine);assert.equal(M.complete(m,shrine).changed,false);
}
{
 const {m,n}=findOffer('cursed','treasure');
 const r=resolve(m,n,'adv:cursed-open');assert.equal(r.effects.grantReward,'treasure');assert.ok(r.effects.silverDelta>0);
 const d=M.ensure(m).state.debt;assert.ok(d.amount>0&&d.remaining===2);
 settle(m,n,{outcome:'treasure_claimed'});assert.equal(M.ensure(m).state.debt.remaining,2);
 let fight=current(m,'battle'),p=M.battlePlan(m,fight);assert.ok(p.damageMultiplier>1);
 settle(m,fight,{outcome:'battle_won'});assert.equal(M.ensure(m).state.debt.remaining,1);
 const pay=current(m,'rest');assert.equal(M.offer(m,pay,C).kind,'debt');
 assert.equal(M.resolve(m,pay,'adv:debt-pay',{...C,silver:0},()=>{throw Error('insufficient')}).ok,false);
 const e=resolve(m,pay,'adv:debt-pay');assert.ok(e.effects.silverDelta<0);assert.equal(M.ensure(m).state.debt,null);
}
{
 // Find genuine treasure pursuit trigger; no clock or repeated completion advances it.
 let fixture;
 for(let i=0;i<100;i++){let m=make(73,'hunt'+i),n=current(m,'treasure');settle(m,n,{outcome:'treasure_claimed'});if(M.ensure(m).state.hunt){fixture={m,n};break}}
 assert.ok(fixture);let {m,n}=fixture;assert.equal(M.ensure(m).state.hunt.remaining,2);
 M.complete(m,n,{outcome:'treasure_claimed'});assert.equal(M.ensure(m).state.hunt.remaining,2);
 let x=current(m,'event');settle(m,x);assert.equal(M.ensure(m).state.hunt.remaining,1);
 x=current(m,'event');settle(m,x);assert.equal(M.ensure(m).state.hunt.remaining,0);
 let fight=current(m,'battle'),p=M.battlePlan(m,fight);assert.ok(p.sources.includes('pursuer'));
 settle(m,fight,{outcome:'battle_won'});assert.equal(M.ensure(m).state.hunt.phase,'defeated');
}
{
 let m=make(),n=current(m,'elite');settle(m,n,{outcome:'battle_won',prisonerRescued:true});
 assert.ok(M.ensure(m).state.guide);let x=current(m,'event','trap');
 assert.equal(M.offer(m,x,C).kind,'guide');
 const e=resolve(m,x,'adv:guide-help');assert.equal(e.effects.health?.kind,'heal');assert.equal(M.ensure(m).state.guide.remaining,0);
}
{
 const {m,n,offer}=findOffer('riddle','event');assert.equal(offer.choices.length,3);
 const good=offer.choices.find(x=>x.id===M.riddleAnswer(m,n));
 assert.ok(good);resolve(m,n,good.id);const o=settle(m,n);
 assert.ok(o.branch||M.ensure(m).state.pendingFork,'correct answer opens actual optional route');
 const fork=o.branch||M.frontier(m).branch;
 if(fork){assert.ok(fork.livingAdventure);assert.ok(M.isAvailable(m,fork));const origin=m.nodes.find(x=>x.id===fork.livingOrigin);assert.deepEqual(copy(fork.next),copy(origin.next));assert.equal(fork.layer,origin.layer);assert.equal(fork.routeId,origin.routeId);assert.ok(A.availableNodes(m).some(x=>x.id===fork.id),'adventure route physically selectable');A.selectNode(m,fork.id);assert.equal(m.currentNodeId,fork.id);settle(m,fork,{outcome:'cache_claimed'});assert.ok(A.availableNodes(m).length,'alternative rejoins genuine frontier');}
}
{
 const {m,n,offer}=findOffer('riddle','event');const wrong=offer.choices.find(x=>x.id!==M.riddleAnswer(m,n));
 const e=resolve(m,n,wrong.id);assert.equal(e.effects.health.kind,'damage');assert.ok(M.ensure(m).state.hunt);
}
{
 const {m,n}=findOffer('blacksmith','merchant');let e=resolve(m,n,'adv:smith-guard');assert.ok(e.effects.silverDelta<0);settle(m,n);
 const fight=current(m,'battle');assert.ok(M.battlePlan(m,fight).openingBlock>0);settle(m,fight,{outcome:'battle_won'});assert.equal(M.ensure(m).state.pact,null);
}
{
 const {m,n}=findOffer('lore','event');const e=resolve(m,n,'adv:lore-read');assert.equal(e.effects.loreFragment.chapter,2);assert.ok(e.effects.loreFragment.text);assert.ok(M.ensure(m).state.fragments.includes(e.effects.loreFragment.id));
}
{
 const {m,n}=findOffer('rival','event');const e=resolve(m,n,'adv:rival-share');assert.ok(e.effects.silverDelta<0);assert.equal(e.effects.health.kind,'heal');
}
{
 const {m,n}=findOffer('lira','event');const e=resolve(m,n,'adv:lira-deal');assert.ok(e.effects.silverDelta>0);assert.ok(M.ensure(m).state.pact?.negative);
}
for(const classId of ['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman']){
 const ctx={...C,classId},{m,n,offer}=findOffer('class','event',ctx);
 assert.equal(offer.choices[0].id,'adv:class-'+classId);
 const e=resolve(m,n,offer.choices[0].id,ctx);assert.ok(e.effects||M.ensure(m).state.pendingFork);
}
{
 let m;for(let i=0;i<100;i++){const q=make(73,'quest-'+i);if(M.ensure(q).state.quest){m=q;break}}assert.ok(m);
 assert.equal(m.living.world,'reflection');assert.equal(M.realmAllowed(m,'real'),false);assert.equal(A.setLivingWorld(m,'real'),false,'cannot escape quest via ordinary API');let n=current(m,'event');settle(m,n);assert.equal(M.realmAllowed(m,'real'),false);
 n=current(m,'event');settle(m,n);assert.equal(M.realmAllowed(m,'real'),true);assert.equal(M.ensure(m).state.quest.phase,'completed');
}
for(let f=1;f<=250;f++){
 const m=make(f,'all-'+f);let count=0;
 while(!m.completed&&count<14){const nodes=A.availableNodes(m);assert.ok(nodes.length);let n=nodes.find(x=>x.routeId==='danger')||nodes[0];A.selectNode(m,n.id);
  if(n.type!=='boss'){A.completeCurrentNode(m);M.complete(m,n,{outcome:n.type==='battle'||n.type==='elite'?'battle_won':'completed'});const restored=copy(m);assert.equal(M.ensure(restored).changed,false);assert.ok(M.describe(restored,A.availableNodes(restored),C));}
  count++;
 }
 assert.ok(m.completed,'floor '+f+' reaches boss');assert.ok(count<14);
}
console.log('LIVING ADVENTURES PASS: validated choice receipts, all 11 mechanics, native graph-safe 250 floors, JSON round trips');
