'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const R=require('../living-tower-combat-rules.js'),A=require('../living-tower-adventures.js');
const window={TowerboundLivingAdventures:A,TowerboundLivingCombatRules:R};
vm.runInNewContext(fs.readFileSync(require.resolve('../tower-expedition-map.js'),'utf8'),{window});
vm.runInNewContext(fs.readFileSync(require.resolve('../living-tower-view.js'),'utf8'),{window});
const M=window.TowerboundExpeditionMap,V=window.TowerboundLivingTowerView;
const make=()=>{const m=M.createMap(8,'qa-map-audit');M.enableLiving(m);R.ensure(m);A.ensure(m);return m;};
const context=(m,n,i)=>({mapSeed:m.seed,floor:m.stage,nodeId:n.id,encounterIndex:i,expedition:true,final:n.type==='boss'});
const result=(m,n,i)=>({...context(m,n,i),won:true,stageComplete:n.type==='boss',firstClear:true,round:2,objectiveStats:{potionUsed:false,damageTaken:0,hpStart:100,fullBlocks:1}});
test('short route explicitly forecasts one remaining possible fight and impossible 2-battle oath',()=>{
 const m=make();R.selectOath(m,'vitality',{firstClear:true});const swift=M.availableNodes(m).find(n=>n.routeId==='swift');
 assert.equal(R.routeCapacity(m,swift),1);
 assert.equal(R.oathReachable(m,swift),false);
});
test('oath count saturates at required number; all later battles still enforce conditions',()=>{
 const m=make();R.selectOath(m,'potionless',{firstClear:true});
 for(let i=0;i<3;i++){const n=m.nodes[i];n.type='battle';n.status='current';m.currentNodeId=n.id;assert.ok(R.beginEncounter(m,n,context(m,n,i)));assert.ok(R.settleBattle(m,n,result(m,n,i)));}
 assert.equal(m.living.combat.oath.fights,2);
 const b=m.boss;b.status='current';m.currentNodeId=b.id;R.beginEncounter(m,b,context(m,b,3));R.settleBattle(m,b,{...result(m,b,3),objectiveStats:{potionUsed:true}});assert.equal(R.claimOath(m),null);
});
test('destroyed portal counts as a real oath battle, not a failed/invisible encounter',()=>{
 const m=make();R.selectOath(m,'potionless',{firstClear:true});
 const n=m.nodes[0];n.status='current';n.type='event';n.eventKind='destroy_portal';m.currentNodeId=n.id;
 const ctx={...context(m,n,0),champion:true,portal:true};assert.ok(R.beginEncounter(m,n,ctx));assert.ok(R.settleBattle(m,n,{...result(m,n,0),champion:true,portal:true}));assert.equal(m.living.combat.oath.fights,1);
});
test('no artifact carry offer if only final gate follows',()=>{
 const m=make(),n=m.nodes.find(n=>n.routeId==='standard');n.type='event';n.status='current';n.next=['boss'];m.currentNodeId=n.id;
 assert.equal(A.offer(m,n,{features:['burden'],silver:100,hp:100,maxHp:100}),null);
});
test('no cursed debt offer on terminal cache if two battles impossible',()=>{
 for(let z=0;z<80;z++){const m=make(),n=m.nodes.find(n=>n.routeId==='standard');m.seed='qa-debt-'+z;m.living.adventures=null;A.ensure(m);n.type='cache';n.status='current';n.next=['boss'];m.currentNodeId=n.id;
 assert.equal(A.offer(m,n,{features:['cursed'],silver:100,hp:100,maxHp:100}),null);}
});
test('oath incompatible optional swift/rescue objectives do not appear in shield oath',()=>{
 const m=make(),n=m.nodes.find(n=>n.routeId==='standard');n.type='elite';R.selectOath(m,'guard_master',{firstClear:true,canBlock:true});
 for(let i=0;i<30;i++){m.seed='goal-'+i;const goal=R.previewGoal(m,n,{branchEligible:true,canBlock:true,canRescue:true});assert.equal(goal?.id,'guard_master');}
});
test('swift final grants positive experience and keeps short-path equipment suppression',()=>{
 const {createEngine}=require('../rpg-rework-v2.js'),cfg=require('../configs/balance/bundle.json').configs;
 const E=createEngine(structuredClone(cfg),{random:()=>.999,now:()=>1700000000000});E.createCharacter('QA','shaman');const c=E.state.characters[0];
 E.beginStage(c.id,1);c.run.stage.expeditionRoute='swift';E.setExpeditionEncounter(c.id,'elite',true,false);
 const r=E.finishEnemy(c.id,{targetIndex:0});assert.ok(r.xp>0);assert.equal(r.stageComplete,true);assert.equal(r.loot.length,0);
});
test('living hidden cache grants meaningful guaranteed reserve distinct from ordinary supply',()=>{
 const {createEngine}=require('../rpg-rework-v2.js'),cfg=require('../configs/balance/bundle.json').configs;
 const E=createEngine(structuredClone(cfg),{random:()=>.999,now:()=>1700000000000});E.createCharacter('QA','shaman');const c=E.state.characters[0];
 E.beginStage(c.id,1);const regular=E.grantExpeditionReward(c.id,'cache');const reward=E.grantExpeditionReward(c.id,'hidden-cache');
 assert.ok(reward.silver>=regular.silver*2);assert.ok(reward.xp>=regular.xp);assert.ok(reward.loot.some(i=>i.type==='craft_material'&&i.quantity>=6));
});
test('map shows real routes before optional oath and displays health and compact choice consequence',()=>{
 const m=make(),choices=M.availableNodes(m),html=V.render({map:m,current:m.start,route:[m.start],choices,selected:choices[0],portrait:'x',background:'x',location:'QA',trials:{options:R.oathOptions(m,{firstClear:true})},hp:70,maxHp:100,canSwitch:true});
 assert.match(html,/data-living-choice/);assert.match(html,/data-living-panel="runes"/);assert.doesNotMatch(html,/data-living-oath/,"optional oath no longer blocks the route dashboard");assert.match(html,/70\s*\/\s*100/);assert.match(html,/Без боя|Без опыта/);
 const runes=V.render({map:m,current:m.start,route:[m.start],choices,selected:choices[0],portrait:"x",background:"x",location:"QA",trials:{options:R.oathOptions(m,{firstClear:true})},hp:70,maxHp:100,canSwitch:true,panel:"runes"});assert.match(runes,/data-living-oath/,"optional oath is still available in rune subpage");
});
