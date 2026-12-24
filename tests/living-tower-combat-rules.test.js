const test=require('node:test'),assert=require('node:assert/strict'),R=require('../living-tower-combat-rules.js');
const map=()=>({stage:10,seed:413, currentNodeId:'start',living:{version:1,world:'real',path:['start']},start:{id:'start',type:'start',status:'cleared'},boss:{id:'boss',type:'boss',status:'locked'},nodes:[{id:'n',type:'elite',status:'available'}]});
const node=(m,k='n')=>k==='boss'?m.boss:k==='start'?m.start:m.nodes.find(n=>n.id===k);
const enter=(m,k='n')=>{m.currentNodeId=k;node(m,k).status='current';return node(m,k);};
const ctx=(m,n,extra={})=>({mapSeed:m.seed,floor:m.stage,nodeId:n.id,encounterIndex:n.type==='boss'?1:0,expedition:true,final:n.type==='boss',...extra});
const ev=(m,n,extra={})=>ctx(m,n,{won:true,stageComplete:n.type==='boss',round:3,objectiveStats:{potionUsed:false,fullBlocks:2,damageTaken:0,hpStart:100,summons:0,cardsPlayed:7},...extra});
test('preview deterministic read only and capability gated',()=>{const m=map(),n=node(m);let all=new Set;for(let i=0;i<80;i++){m.seed=i;const a=R.previewGoal(m,n,{branchEligible:true,canBlock:false,canRescue:false});assert.deepEqual(a,R.previewGoal(m,n,{branchEligible:true,canBlock:false,canRescue:false}));all.add(a.id);assert.notEqual(a.id,'guard_master');assert.notEqual(a.id,'rescue');}assert.ok(all.size>=3);assert.equal(m.living.combat,undefined);assert.equal(R.previewGoal(m,n,{branchEligible:false}),null);});
test('encounter freezes goal, requires exact evidence, survives serialization; duplicate cannot earn again',()=>{let m=map(),n=enter(m);const b=R.beginEncounter(m,n,ctx(m,n,{branchEligible:true,canBlock:true}));assert.ok(b.goal);assert.equal(R.settleBattle(m,n,ev(m,n,{encounterIndex:2})),null);m=JSON.parse(JSON.stringify(m));n=node(m);assert.equal(R.beginEncounter(m,n,ctx(m,n,{branchEligible:false})).goal.id,b.goal.id);const result=R.settleBattle(m,n,ev(m,n));assert.ok(result.goalWon);assert.equal(R.settleBattle(m,n,ev(m,n)),null);});
test('final cannot fake completion; oath claims at most once, first clear and real combat only',()=>{const m=map();assert.ok(R.selectOath(m,'potionless',{firstClear:true}));let n=enter(m);R.beginEncounter(m,n,ctx(m,n,{}));R.settleBattle(m,n,ev(m,n));n=enter(m,'boss');R.beginEncounter(m,n,ctx(m,n));assert.equal(R.claimOath(m),null);assert.equal(R.settleBattle(m,n,ev(m,n,{stageComplete:false})),null);assert.ok(R.settleBattle(m,n,ev(m,n,{firstClear:true})));assert.ok(R.claimOath(m));assert.equal(R.claimOath(JSON.parse(JSON.stringify(m))),null);});
test('lost or temporary combat not rewards, missing stats not success',()=>{const m=map();R.selectOath(m,'potionless',{firstClear:true});let n=enter(m);R.beginEncounter(m,n,ctx(m,n,{branchEligible:true}));assert.equal(R.settleBattle(m,n,ev(m,n,{temporary:true})),null);assert.equal(R.settleBattle(m,n,ev(m,n,{won:false})).goalWon,false);n=enter(m,'boss');R.beginEncounter(m,n,ctx(m,n));R.settleBattle(m,n,ev(m,n,{firstClear:true}));assert.equal(R.claimOath(m),null);});
test('preparation consumed once and guardian actual final only',()=>{const m=map();const a=node(m);a.status='cleared';m.currentNodeId=a.id;a.type='shrine';assert.ok(R.recordPreparation(m,a,{kind:'ambush',outcome:'ambush_prepared',actual:true}));assert.equal(R.recordPreparation(m,a,{kind:'ambush',outcome:'ambush_prepared',actual:true}),false);const b=enter(m,'boss');R.beginEncounter(m,b,ctx(m,b));assert.equal(R.openingEffects(m,b,ctx(m,b)).block,6);assert.equal(R.markOpeningApplied(m,b,ctx(m,b)),true);assert.equal(R.openingEffects(m,b,ctx(m,b)),null);assert.equal(R.markOpeningApplied(m,b,ctx(m,b)),false);});
test('shrines cover all actual 21 specializations and enemy echoes never alter final or existing tactics',()=>{assert.equal(Object.keys(R.SHRINES).length,21);const m=map(),n=node(m);n.status='current';m.currentNodeId=n.id;const mob={mobId:'wolf',role:'brute',tactic:'guardian'};assert.equal(R.planEcho(m,n,mob,{expedition:true}),null);assert.equal(R.planEcho(m,node(m,'boss'),{mobId:'wolf'},{expedition:true,final:true}),null);let hits=0;for(let i=0;i<200;i++){m.seed=i;const plan=R.planEcho(m,n,{mobId:'wolf',role:'brute'},{expedition:true});if(plan){hits++;assert.ok(['mirror','summoner','bomber'].includes(plan.tactic));}}assert.ok(hits>0);});
test('real map separated boss and canonical node identity; guardian seal only from real portal outcome',()=>{
 const m=map(),p=node(m);p.type='event';p.eventKind='seal_portal';m.currentNodeId=p.id;p.status='cleared';
 assert.equal(R.recordPreparation(m,p,{kind:'seal',outcome:'portal_left',actual:true}),false);
 assert.equal(R.recordPreparation(m,{...p},{kind:'seal',outcome:'portal_sealed',actual:true}),false);
 assert.ok(R.recordPreparation(m,p,{kind:'seal',outcome:'portal_sealed',actual:true}));
 const p2={id:'p2',type:'event',eventKind:'seal_portal',status:'cleared'};m.nodes.push(p2);m.currentNodeId=p2.id;assert.ok(R.recordPreparation(m,p2,{kind:'seal',outcome:'portal_sealed',actual:true}));
 const p3={id:'p3',type:'event',eventKind:'seal_portal',status:'cleared'};m.nodes.push(p3);m.currentNodeId=p3.id;assert.equal(R.recordPreparation(m,p3,{kind:'seal',outcome:'portal_sealed',actual:true}),false);
 const n=enter(m,'boss');assert.ok(R.beginEncounter(m,n,ctx(m,n)));assert.equal(R.openingEffects(m,n,ctx(m,n)).guardianHpMultiplier,.9);
});
test('deterministic actual rescue receipt must be saved and not merely indicated',()=>{
 let m=map(),n=enter(m);for(let seed=0;seed<100;seed++){m.seed=seed;if(R.previewGoal(m,n,{branchEligible:true,canRescue:true})?.id==='rescue')break;}
 assert.equal(R.beginEncounter(m,n,ctx(m,n,{branchEligible:true,canRescue:true})).goal.id,'rescue');
 const clone=JSON.parse(JSON.stringify(m));assert.equal(R.settleBattle(m,n,ev(m,n,{prisonerRescue:true,objectiveId:'rescue',rescueOutcome:'lost'})).goalWon,false);
 assert.ok(R.settleBattle(clone,node(clone),ev(clone,node(clone),{prisonerRescue:true,objectiveId:'rescue',rescueOutcome:'saved'})).goalWon);
});
test('oath on replay not available, no oath after ignored nonstandard encounter',()=>{
 const m=map();assert.equal(R.oathOptions(m,{firstClear:false}).length,0);assert.ok(R.selectOath(m,'potionless',{firstClear:true}));
 let n=enter(m);assert.ok(R.invalidateOath(m,n,ctx(m,n,{temporary:true})));
 const n2={id:'n2',type:'battle',status:'current'};m.nodes.push(n2);m.currentNodeId=n2.id;R.beginEncounter(m,n2,ctx(m,n2,{encounterIndex:2}));R.settleBattle(m,n2,ev(m,n2,{encounterIndex:2}));
 n=enter(m,'boss');R.beginEncounter(m,n,ctx(m,n));R.settleBattle(m,n,ev(m,n,{firstClear:true}));assert.equal(R.claimOath(m),null);
});
