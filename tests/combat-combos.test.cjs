const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const C=require('../combat-combos.js');

const classes=JSON.parse(fs.readFileSync(path.join(__dirname,'../configs/balance/classes.json'),'utf8')).classes;
const branches=Object.values(classes).flatMap(item=>item.branches.map(branch=>branch.id));
assert.equal(branches.length,21);
for(const id of branches)assert.ok(C.SIGNATURES[id]?.name&&C.SIGNATURES[id]?.text,'signature for '+id);

const target={hp:100,maxHp:100,poison:0,bleed:0,burn:0,weak:0,vulnerable:0};
const base={kind:'attack',history:[],target,hp:100,maxHp:100,used:{},others:2,playerBlock:0,cardBlock:0,cardHeal:0,cardPoison:0,anyPoisoned:false};
const run=extra=>C.evaluate({...base,...extra});

// Every signature must be reachable.
const triggers={
 bleed:{target:{...target,bleed:6}},poison:{cardPoison:3,target:{...target,poison:8}},execution:{target:{...target,hp:30}},
 exorcism:{target:{...target,weak:1}},healing:{kind:'skill',cardHeal:10},buffs:{kind:'skill',history:['attack','defense']},
 fire_dragon:{target:{...target,burn:2}},ice_dragon:{kind:'defense',cardBlock:10,target:{...target,weak:1}},
 black_dragon:{target:{...target,vulnerable:1}},fists:{history:['attack','attack']},greatsword:{},wand_shield:{playerBlock:5},
 darkness:{target:{...target,weak:1,vulnerable:1}},water:{history:['skill','skill']},earth:{history:['defense']},
 dual_swords:{history:['attack']},sword_shield:{history:['defense']},rapier:{},spirits:{target:{...target,poison:2,bleed:2}},
 dark_gods:{hp:40},nature:{kind:'skill',anyPoisoned:true}
};
for(const id of branches)assert.ok(run({branch:id,...triggers[id]}).list.some(item=>item.signature),'signature triggers: '+id);

assert.equal(run({}).list.length,0,'a plain first attack has no common combo');
assert.equal(run({history:['defense']}).damageBonus,.25);
assert.equal(run({history:['attack','attack']}).damageBonus,.3);
const opened=run({branch:'bleed',target:{...target,bleed:6}});
assert.deepEqual(opened.consume,['bleed']);assert.ok(Math.abs(opened.damageBonus-.9)<1e-9);
assert.equal(run({branch:'bleed',target:{...target,bleed:40,hp:10},history:['defense']}).damageBonus,1.5,'damage bonus is capped');
assert.equal(run({branch:'water',history:['skill','skill'],used:{water:true}}).energy,0,'once per turn');
assert.equal(run({branch:'black_dragon',used:{black_dragon:true},target:{...target,vulnerable:1}}).healPercent,0);
assert.equal(run({branch:'poison',others:0,cardPoison:3,target:{...target,poison:9}}).spreads.length,0);
assert.equal(run({kind:'skill',target:null,history:['defense']}).damageBonus,0);
assert.match(C.label(run({branch:'greatsword'})),/Тяжёлый замах · \+50%/);
assert.match(C.describe(run({branch:'greatsword'})),/Атака первой картой хода/);
console.log('combat combos checks: OK');
