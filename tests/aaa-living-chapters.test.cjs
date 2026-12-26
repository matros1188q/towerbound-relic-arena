'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'..');
const ctx={console};ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
for(const file of ['living-tower-chapters.js','tower-expedition-map.js','living-tower-evolution.js','living-tower-adventures.js']){try{vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx)}catch(err){if(err.code!=='ENOENT')throw err}}
const A=ctx.TowerboundExpeditionMap,E=ctx.TowerboundLivingEvolution,C=ctx.TowerboundLivingChapters,D=ctx.TowerboundLivingAdventures;
const clone=x=>JSON.parse(JSON.stringify(x));
function map(floor,key='qa'){const m=A.createMap(floor,key+':'+floor);A.enableLiving(m);return m;}
function choose(m,id){let n=A.selectNode(m,id);A.completeCurrentNode(m);return n;}
function hasPath(m,n,seen=new Set()){if(n.type==='boss')return true;if(seen.has(n.id))return false;return (n.next||[]).every(id=>hasPath(m,A.getNode(m,id),new Set([...seen,n.id])));}
test('all five chapters feature distinct chapter rules and stable seeded route rhythms; all 250 floors stay reachable',()=>{
 assert.ok(C,'chapter module available');
 assert.equal(new Set([1,51,101,151,201].map(f=>C.chapter(f).id)).size,5);
 assert.equal(new Set([1,51,101,151,201].map(f=>C.chapter(f).environment.id)).size,5);
 let signatures=new Set();
 for(let floor=1;floor<=250;floor++){
  const m=map(floor),same=map(floor);
  assert.deepEqual(clone(m),clone(same));assert.ok(hasPath(m,m.start));
  for(const n of m.nodes){assert.ok(A.getNode(m,n.id));assert.ok(hasPath(m,n));}
  assert.equal(m.routeLengths.swift,3);assert.ok(m.routeLengths.standard>=5&&m.routeLengths.standard<=6);assert.ok(m.routeLengths.danger>=7&&m.routeLengths.danger<=8);
  const swift=m.nodes.filter(n=>!n.livingWorld&&n.routeId==='swift');
  assert.ok(swift.every(n=>['passage','rest','merchant'].includes(n.type)));
  if(floor<=10){assert.equal(m.chapterRhythm,undefined);continue;}
  assert.ok(m.chapterRhythm);signatures.add(m.chapterRhythm.id);
  const starts=m.start.next.map(id=>A.getNode(m,id).type);assert.equal(new Set(starts).size,3,'entry choices must differ');assert.ok(['battle','elite'].includes(starts[2]),'danger route signifies actual risk');
  for(const route of ['standard','danger']){
   const nodes=m.nodes.filter(n=>!n.livingWorld&&n.routeId===route).sort((a,b)=>a.layer-b.layer);
   const hard=n=>['battle','elite'].includes(n.type);
   assert.ok(nodes.some(hard));assert.ok(nodes.some(n=>!hard(n)));assert.ok(!nodes.some((n,i)=>i>1&&hard(n)&&hard(nodes[i-1])&&hard(nodes[i-2])),'no endless chains of combat');
  }
  assert.ok(!m.nodes.some(n=>n.secretFloor&&n.type!=='elite'));
 }
 assert.ok(signatures.size>=15,'chapter-specific floor dramaturgy varies beyond one fixed motif');
});
test('settled choice is remembered on the NEXT floor and creates a single legal replacement branch; retries and legacy save safe',()=>{
 const p=E.createProfile(),m=map(32);
 E.ensure(m,p);let node=A.availableNodes(m).find(n=>n.routeId==='standard');
 // The choice is a settled, genuine merchant transaction on the actual node.
 Object.assign(node,{type:'merchant',eventKind:null});choose(m,node.id);
 assert.equal(E.complete(m,node.id,p,{outcome:'merchant_bought'}).changed,true);
 assert.equal(E.complete(m,node.id,p,{outcome:'merchant_bought'}).changed,false);
 const memory=E.describe(m,[],p).profile.memory;assert.equal(memory.outcome,'merchant_bought');assert.equal(memory.floor,32);
 const restored=clone(p),next=map(33);
 const effect=E.ensure(next,restored);assert.equal(effect.branch.livingEvolutionReason,'memory-merchant');assert.equal(effect.branch.type,'rest');
 const origin=A.getNode(next,effect.branch.livingOrigin);assert.deepEqual(clone(effect.branch.next),clone(origin.next));assert.equal(effect.branch.layer,origin.layer);
 assert.equal(E.ensure(next,restored).changed,false);assert.equal(next.nodes.filter(n=>n.livingEvolutionReason==='memory-merchant').length,1);
 const nextRetry=map(33,'new-attempt');assert.ok(E.ensure(nextRetry,clone(restored)).branch?.livingEvolutionReason!=='memory-merchant','a memory reward branch cannot be generated twice on a new attempt');
 assert.ok(A.availableNodes(next).some(n=>n.id===effect.branch.id));assert.ok(hasPath(next,effect.branch));
 // Replaying the same or earlier floor never retroactively changes the memory.
 const same=map(32,'retry');assert.ok(E.ensure(same,restored).branch?.livingEvolutionReason!=='memory-merchant');
 let r=A.availableNodes(same).find(n=>n.routeId==='standard');Object.assign(r,{type:'event',eventKind:'destroy_portal'});choose(same,r.id);E.complete(same,r.id,restored,{outcome:'portal_destroyed'});
 assert.equal(E.describe(same,[],restored).profile.memory.outcome,'merchant_bought');
 const legacy={version:1,routes:{swift:5,standard:0,danger:0,secret:0},swiftStreak:3,rooms:5,receipts:[]};
 const older=map(34,'legacy');assert.equal(E.ensure(older,legacy).branch.livingEvolutionReason,'memory');assert.equal(E.describe(older,[],legacy).profile.memory,null);
});
test('chapter rule opening receipt is paired, deterministic and not applied to invalid chapter or temporary battle',()=>{
 assert.ok(C);
 // Chapter labels and actual rules are not display-only.
 const seen=new Set();
 for(const floor of [12,52,103,153,203]){
  const chapter=C.chapter(floor),m=map(floor);
  const node={id:'nqa',type:'battle',terrain:chapter.environment.terrain,routeId:'standard',status:'locked'};
  const env=C.environment(m,node);assert.equal(env.id,chapter.environment.id);
  const plan=C.openingPlan(env,{hand:5,energy:3,capacity:3,deck:15,relicDraw:0,maxHp:400});
  assert.equal(plan.active,true);assert.ok(plan.hand>=3&&plan.hand<=7);assert.ok(plan.energy>=1&&plan.energy<=5);
  seen.add(JSON.stringify([plan.hand,plan.energy,plan.block,plan.strength]));
  assert.equal(C.openingPlan(env,{hand:5,energy:0,capacity:3,deck:0,relicDraw:0}).active,false);
  assert.equal(C.environment(m,{...node,type:'elite'}),null);
  assert.equal(C.environment(m,{...node,status:'cleared'}),null);
 }
 assert.equal(seen.size,5);
});

test('native first ten floors remain byte-identical with or without the chapter module',()=>{
 const legacy={};legacy.window=legacy;vm.createContext(legacy);vm.runInContext(fs.readFileSync(path.join(root,'tower-expedition-map.js'),'utf8'),legacy);
 for(let f=1;f<=10;f++)for(let seed=0;seed<8;seed++){const n='tutorial-'+seed;assert.deepEqual(clone(legacy.TowerboundExpeditionMap.createMap(f,n)),clone(A.createMap(f,n)));}
});
test('adventure choice memory uses a genuinely settled Lira deal, not a preview or forged outcome',()=>{
 let m,n,o;const p=E.createProfile(),c={classId:'assassin',silver:1000,hp:500,maxHp:1000,features:['lira']};
 for(let attempt=0;attempt<500&&!o;attempt++){const candidate=map(34,'lira-'+attempt);D.ensure(candidate);E.ensure(candidate,p);
  const x=A.availableNodes(candidate).find(n=>n.routeId==='standard'&&n.type==='event');if(!x)continue;
  A.selectNode(candidate,x.id);const offer=D.offer(candidate,x,c);if(offer?.kind==='lira'){m=candidate;n=x;o=offer;}
 }
 assert.ok(o,'valid Lira offer found');assert.equal(E.describe(m,[],p).profile.memory,null);
 let applications=0;const applied=D.resolve(m,n,'adv:lira-deal',c,effects=>{applications++;c.silver+=effects.silverDelta;return true;});
 assert.equal(applied.ok,true);assert.equal(applications,1);assert.equal(D.resolve(m,n,'adv:lira-deal',c,()=>true).ok,false);
 A.completeCurrentNode(m);assert.equal(D.complete(m,n,{outcome:'adventure_settled'}).changed,true);E.complete(m,n.id,p,{outcome:'adventure_settled'});
 assert.equal(E.describe(m,[],p).profile.memory.outcome,'adv:lira-deal');assert.equal(applications,1);
 const next=map(35,'after-lira');const branch=E.ensure(next,clone(p)).branch;assert.equal(branch.livingEvolutionReason,'memory-lira');assert.equal(branch.type,'battle');assert.ok(hasPath(next,branch));
});
