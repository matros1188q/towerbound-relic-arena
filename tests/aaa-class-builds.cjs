'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const C=require('../combat-combos.js');
const E=require('../rpg-rework-v2.js').createEngine;
const configs=()=>JSON.parse(JSON.stringify(require('../configs/balance/bundle.json').configs));
const branchRecords=()=>Object.entries(configs().classes.classes).flatMap(([classId,cl])=>cl.branches.map(b=>[classId,b.id]));
const base={kind:'attack',target:{hp:82,maxHp:100,poison:0,bleed:0,burn:0,weak:0,vulnerable:0},others:1,hp:70,maxHp:100,playerBlock:8,cardCost:1,history:[],used:{},cardClass:'common'};
const cases={
 assassin:{history:['attack','attack']},
 destroyer:{history:['defense'],playerBlock:8,cardCost:2},
 bishop:{history:['defense'],hp:60},
 dragonkin:{cardElement:'ice',activeElement:'fire'},
 elemental:{history:['skill'],cardMagic:true},
 duelist:{kind:'defense',history:['attack'],cardBlock:6},
 shaman:{kind:'skill',history:['defense'],target:{...base.target,poison:2},anyPoisoned:true}
};
for(const [classId,extra] of Object.entries(cases)){
 const ctx={...base,...extra,classId};
 const r=C.evaluate(ctx),id='doctrine:'+classId;
 assert(r.list.some(x=>x.id===id), classId+' class-specific starter doctrine');
 assert(r.once.includes(id));
 assert(!C.evaluate({...ctx,used:{[id]:true}}).list.some(x=>x.id===id),'once per turn '+classId);
 assert(!C.evaluate({...ctx,cardClass:classId==='assassin'?'bishop':'assassin'}).list.some(x=>x.id===id),'foreign card must not trigger '+classId);
 assert(!C.evaluate({...ctx,branch:'bleed'}).list.some(x=>x.id===id),'branch replaces novice doctrine '+classId);
}
assert.equal(Object.keys(C.DOCTRINES).length,7);
for(const [classId,branch] of branchRecords()){
 const g=C.strategyGuide(classId,branch);
 assert(g&&typeof g.sequence==='string'&&g.sequence.length>15&&typeof g.risk==='string'&&g.risk.length>10,branch+' action guide');
 assert.equal(g.mastery,C.MASTERIES[branch].name);
 assert.equal(g.signature,C.SIGNATURES[branch].name);
 assert.equal(C.strategyGuide('not-'+classId,branch),null);
}
assert.equal(new Set(branchRecords().map(([cls,b])=>C.strategyGuide(cls,b).sequence)).size,21);
const B=C.evaluate({...base,classId:'assassin',branch:'bleed',cardClass:'assassin',cardBranch:'bleed',cardBleed:2,target:{...base.target,bleed:4}});
const GE=C.evaluate({...base,classId:'assassin',branch:'bleed',cardClass:'assassin',cardBranch:'bleed',cardBleed:2,target:{...base.target,bleed:4},uniqueItemTactics:['weapon','chest','amulet']});
assert.equal(GE.add.bleed,B.add.bleed+1,'weapon changes matching mastery effect');
assert.equal(GE.blockBonus,B.blockBonus+2,'chest changes matching mastery');
assert.equal(GE.draw,B.draw+1,'amulet changes matching mastery');
assert.deepEqual(C.evaluate({...base,classId:'assassin',branch:'bleed',cardClass:'assassin',cardBranch:'bleed',cardBleed:2,target:{...base.target,bleed:4},uniqueItemTactics:['weapon','weapon','chest','amulet'],used:{'mastery:bleed':true}}).list.filter(x=>x.equipment),[]);
const gearEngine=E(configs()),gearHero=gearEngine.createCharacter('Проверка','assassin'),hero=gearEngine.state.characters[0];
const cl=configs().classes.classes.assassin;
for(const i of [0,1,2]){const spec=cl.unique_items[i],slot=i===2?'amulet':spec.slot;hero.gear[[0,1,5][i]]={id:'eq-'+i,type:'equipment',classId:'assassin',slot,rarity:spec.quality,uniqueId:spec.id,stats:{attack:0,health:0,defense:0}};const property=gearEngine.getUniqueEquipmentProperty(hero.gear[[0,1,5][i]]);assert(property.description.includes('мастерств'), 'tooltip must disclose actual tactical behavior');}
assert.deepEqual(gearEngine.getCombatStats(hero).uniqueItemTactics,['weapon','chest','amulet']);
hero.gear[5].uniqueId='forged-payload';assert.deepEqual(gearEngine.getCombatStats(hero).uniqueItemTactics,['weapon','chest']);
hero.gear[0].classId='bishop';assert.deepEqual(gearEngine.getCombatStats(hero).uniqueItemTactics,['chest']);
for(const [classId,branch] of branchRecords()){
 const eng=E(configs());eng.createCharacter('Герой',classId);const h=eng.state.characters[0];
 assert.equal(h.progressionCurveVersion,2);
 const hp=[];for(let l=1;l<=10;l++){h.level=l;hp.push(eng.maxHp(h));}
 assert.equal(hp[0],375);assert.equal(hp[9],2248);assert(Math.max(...hp.slice(1).map((v,i)=>v/hp[i]))<1.24, classId+' smooth HP growth');
 h.level=5;h.branch=null;const before=eng.getCombatStats(h).damageMultiplier;eng.chooseBranch(h.id,branch,0);const after=eng.getCombatStats(h).damageMultiplier;
 assert(after/before<=1.19, branch+' no specialization damage spike at unlock: '+after/before);
 h.level=10;const old=JSON.parse(JSON.stringify(h));delete old.progressionCurveVersion;assert.equal(eng.maxHp(h),eng.maxHp(old));assert.equal(eng.getCombatStats(h).damageMultiplier,eng.getCombatStats(old).damageMultiplier);
}
const old=E(configs());old.createCharacter('Старый','assassin');let oldHero=old.state.characters[0];delete oldHero.progressionCurveVersion;oldHero.xp=old.requiredXp(1)+old.requiredXp(2)+5;old.recalcLevel(oldHero);oldHero.run.active=true;oldHero.run.playerHp=378;assert.equal(old.maxHp(oldHero),1024);const snap=old.saveSnapshot();let migrated=E(configs(),{state:JSON.parse(JSON.stringify(snap))});const m=migrated.state.characters[0];assert.equal(m.level,oldHero.level);assert.equal(m.run.playerHp,378);assert.equal(migrated.maxHp(m),1024);assert.deepEqual(m.gear,oldHero.gear);
// An old in-flight hero keeps exact HP; only the next natural, fresh run adopts the curve.
m.run.active=false;m.run.stage=null;const oldXp=m.xp;const oldId=m.id;const plan=migrated.beginStage(oldId,1);assert(plan);assert.equal(m.progressionCurveVersion,2);assert.equal(m.xp,oldXp);assert.equal(m.id,oldId);assert(migrated.maxHp(m)<1024);
console.log('PASS 7 doctrines, 21 tactical profiles, 21 early specialization ramps, canonical gear activations, active legacy save preserved');
