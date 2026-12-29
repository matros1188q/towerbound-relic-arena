const assert=require('node:assert/strict'),A=require('../hearth-resident-activity.js');
const heroes=[{id:'a',classId:'assassin'},{id:'b',classId:'bishop'},{id:'c',classId:'elemental',gender:'female'},{id:'d',classId:'duelist'}],people=heroes.map(h=>({id:h.id,task:-1})),fixtures=[[3,2,20,60],[23,2,80,60],[0,2,50,80]];
const activities=[[5,7,12],[3],[2],[17],[19,16],[0,18],[1]];
const f=(o={})=>A.assign({heroes,people,items:fixtures,room:2,slot:44,activeId:'a',activities,...o});
assert.equal(f().a,undefined);assert.equal(f().c,undefined);assert.equal(f().b.task,1);assert.equal(f().b.source,'auto');assert.deepEqual(f(),f());
assert.equal(f({items:[]}).b,undefined);
assert.equal(f({people:people.map(p=>p.id==='b'?{...p,task:6}:p)}).b,undefined);
assert.equal(f({people:people.map(p=>p.id==='b'?{...p,task:5}:p)}).b.source,'manual');
assert.equal(f({activeId:'b'}).b,undefined);
let both=heroes.map(h=>h.id==='c'?{...h,gender:'male'}:h);let x=f({heroes:both});assert.notEqual(x.b.fixtureId,x.c.fixtureId);
let y=f({heroes:both,items:[[3,2,20,60]]});assert.equal(Object.values(y).length,1);
assert.deepEqual(f({items:[[3,0,20,60]]}),Object.create(null));
assert.equal(f({room:0,items:[[0,0,20,60]]}).b?.task??f({room:0,items:[[0,0,20,60]]}).d?.task,5);
for(let slot=0;slot<100;slot++){const v=f({heroes:both,slot});assert.equal(new Set(Object.values(v).map(a=>a.fixtureId)).size,Object.values(v).length);}
console.log('PASS 100 slots, exact deterministic, class, gender, active, fixture & manual guards');
