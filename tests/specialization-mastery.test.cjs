'use strict';
const assert=require('node:assert/strict');
const C=require('../combat-combos.js');
const classes=require('../configs/balance/classes.json').classes;
const target={hp:80,maxHp:100,bleed:0,poison:0,burn:0,weak:0,vulnerable:0};
const base={kind:'attack',history:[],target,hp:80,maxHp:100,used:{},others:2,playerBlock:0,cardBlock:0,cardHeal:0,cardPoison:0,cardBleed:0,cardBurn:0,cardWeak:0,cardCost:1,cardHits:1,cardPower:false,anyPoisoned:false};
const triggers={
 bleed:{target:{...target,bleed:5},cardBleed:3},
 poison:{target:{...target,poison:5},cardPoison:3,others:0},
 execution:{kind:'skill'},
 exorcism:{kind:'skill',target:{...target,vulnerable:1}},
 healing:{kind:'defense',cardHeal:6,hp:55},
 buffs:{kind:'skill',history:['defense'],cardPower:true},
 fire_dragon:{target:{...target,burn:5},cardCost:2},
 ice_dragon:{kind:'defense',cardBlock:8,target:{...target,weak:1}},
 black_dragon:{target:{...target,vulnerable:1},cardPoison:3,hp:65},
 fists:{history:['attack'],cardHits:3},
 greatsword:{history:['skill'],cardCost:2},
 wand_shield:{playerBlock:8,cardCost:2},
 darkness:{kind:'skill',target:{...target,weak:1,poison:2}},
 water:{kind:'defense',history:['attack','skill'],cardBlock:5},
 earth:{kind:'attack',history:['defense','defense'],cardCost:1},
 dual_swords:{history:['attack'],target:{...target,bleed:3}},
 sword_shield:{kind:'defense',history:['attack'],cardBlock:8},
 rapier:{history:['skill'],target:{...target,vulnerable:1}},
 spirits:{kind:'defense',target:{...target,bleed:2,poison:2},hp:60},
 dark_gods:{kind:'skill',hp:45},
 nature:{kind:'defense',anyPoisoned:true,cardBlock:5}
};
const branches=Object.values(classes).flatMap(x=>x.branches.map(b=>b.id));
assert.equal(branches.length,21);
assert.ok(C.MASTERIES, "specialization mastery rules must be available");
assert.deepEqual(Object.keys(C.MASTERIES).sort(),branches.sort());
const run=(branch,extra={})=>C.evaluate({...base,branch,cardBranch:branch,...extra});
const proc=(result,branch)=>result.list.find(x=>x.id==='mastery:'+branch);
for(const branch of branches){
 const input=structuredClone({...base,...triggers[branch],branch,cardBranch:branch});
 const frozen=JSON.stringify(input);const r=C.evaluate(input);
 assert.equal(JSON.stringify(input),frozen,'preview must be pure '+branch);
 assert.ok(proc(r,branch),'reachable '+branch);
 assert.ok(C.MASTERIES[branch].name&&C.MASTERIES[branch].text);
 assert.ok(r.once.includes('mastery:'+branch));
 assert.ok(!proc(run(branch,{...triggers[branch],used:{['mastery:'+branch]:true}}),branch),'spent '+branch);
 assert.ok(!proc(run(branch,{...triggers[branch],cardBranch:'off_branch'}),branch),'wrong branch '+branch);
 const legacy=C.evaluate({...input,cardBranch:null});assert.ok(!proc(legacy,branch));
 assert.ok(r.damageBonus<=1.5);
}
assert.equal(new Set(branches.map(x=>C.MASTERIES[x].name)).size,21);
const blood=run('bleed',triggers.bleed);assert.ok(!blood.consume.includes('bleed'));assert.equal(blood.add.bleed,1);
const ordinary=run('bleed',{target:{...target,bleed:5}});assert.ok(ordinary.consume.includes('bleed'));
const explosion=run('fire_dragon',triggers.fire_dragon);assert.ok(explosion.consume.includes('burn'));assert.equal(explosion.damageBonus,.55);
assert.ok(!proc(run('fire_dragon',{...triggers.fire_dragon,cardBurn:2}),'fire_dragon'));
assert.equal(run('wand_shield',triggers.wand_shield).blockCost,4);
assert.ok(!proc(run('wand_shield',{...triggers.wand_shield,playerBlock:3}),'wand_shield'));
assert.ok(!proc(run('buffs',{...triggers.buffs,cardCost:0}),'buffs'));
assert.ok(!proc(run('dark_gods',{...triggers.dark_gods,cardCost:0}),'dark_gods'));
assert.equal(run('poison',triggers.poison).add.poison,4);
assert.equal(run('poison',{...triggers.poison,others:1}).spreads.length,1);
assert.ok(!proc(run('healing',{...triggers.healing,hp:90}),'healing'));
assert.ok(!proc(run('nature',{...triggers.nature,anyPoisoned:false}),'nature'));
assert.match(C.label(blood),/Кровавый посев/);
assert.equal(run('poison',{...triggers.poison,target:{...target,poison:3}}).add.weak,2);
assert.ok(Math.abs(run('earth',triggers.earth).damageBonus-.9)<1e-9);
assert.equal(run('dual_swords',triggers.dual_swords).damageBonus,.35);
assert.equal(run('sword_shield',triggers.sword_shield).draw,1);
assert.ok(run('nature',triggers.nature).spreads.some(x=>x.key==='poison'&&x.onlyPoisoned&&x.amount===1));
assert.equal(C.spendBlock(8,{blockCost:4}),4);assert.equal(C.spendBlock(2,{blockCost:4}),0);
console.log('21 mastery triggers and guards: PASS');

// Real auto replay consumes the same ledger as the manual resolver; evaluating
// candidates must not consume it, but a subsequent actual card sees it spent.
const {createEngine}=require('../rpg-rework-v2.js');
const balance=require('../configs/balance/bundle.json').configs;
let sawReady=false,sawSpent=false;
const original=globalThis.TowerboundCombos;
try{
 globalThis.TowerboundCombos={...C,evaluate(ctx){
  const result=C.evaluate(ctx);
  if(ctx.cardBranch==='bleed'&&ctx.used?.['mastery:bleed']){
   sawSpent=true;assert.ok(!result.list.some(x=>x.id==='mastery:bleed'),'auto replay cannot repeat mastery');
  }
  if(result.list.some(x=>x.id==='mastery:bleed'))sawReady=true;
  return result;
 }};
 const engine=createEngine(structuredClone(balance),{random:()=>.5});
 engine.createCharacter('Mastery QA','assassin');
 const hero=engine.state.characters[0];
 hero.xp=Array.from({length:9},(_,i)=>engine.requiredXp(i+1)).reduce((sum,n)=>sum+n,0);
 engine.recalcLevel(hero);engine.chooseBranch(hero.id,'bleed',0);
 hero.progress.highestEver=11;hero.progress.currentStage=1;hero.run.active=true;
 hero.run.playerHp=engine.maxHp(hero);
 hero.deck=Array.from({length:10},(_,i)=>({id:'qa-bleed',instanceId:'qa-bleed-'+i,branchId:'bleed',classId:'assassin',type:'attack',cost:1,effects:{damage:1,bleed:3}}));
 hero.hand=[];hero.discard=[];hero.exhaustPile=[];hero.energy=3;hero.currentEnergy=3;
 const report=engine.autoBattle(hero.id,{maxStages:1});
 assert.ok(report.cardsPlayed>=3);assert.ok(sawReady);assert.ok(sawSpent,'auto real replay must carry the mastery ledger after resolution');
 assert.equal(report.cleared,1);
}finally{globalThis.TowerboundCombos=original;}
console.log('Real auto replay mastery ledger: PASS');
