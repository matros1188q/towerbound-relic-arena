'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(process.env.TB_ROOT||path.join(__dirname,'..'));
globalThis.TowerboundRefugeNG=require(path.join(root,'refuge-ngplus.js'));
const base=process.env.TB_FAMILIAR_CORE||path.join(root,'rpg-rework-v2.js');
const {createEngine}=require(base),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const E=createEngine(balance),s=E.state,species=['wolf','owl','raven','bat','golem'];
E.createCharacter('QA Bishop','bishop');E.createCharacter('QA Assassin','assassin');
const [A,B]=s.characters;assert(A&&B);
s.account.familiarChest={version:1,owned:species,last:null};
const formsA={wolf:4,owl:5,raven:4,bat:5,golem:4},formsB={wolf:5,owl:2,raven:3,bat:4,golem:5};
for(const [hero,forms] of [[A,formsA],[B,formsB]]){
 hero.towerTrail={version:1,familiar:'wolf',trophies:[],nemesisHistory:[],bonds:Object.fromEntries(species.map(id=>[id,{kills:forms[id]>3?150:forms[id]===3?75:15,life:{form:forms[id]>3?forms[id]:5}}]))};
}
s.activeCharacterId=A.id;
E.accountRefugeView(); // existing read-model normalization, before snapshot
const snap=JSON.stringify(s);
assert.deepEqual(E.familiarArtView(A.id,'wolf'),{id:'wolf',age:3,form:4});
assert.deepEqual(E.familiarArtView(B.id,'wolf'),{id:'wolf',age:3,form:5});
assert.deepEqual(E.familiarArtView(B.id,'owl'),{id:'owl',age:2,form:2}); // stale invalid form ignored by canonical familiarBond
assert.deepEqual(E.familiarArtView(B.id,'raven'),{id:'raven',age:3,form:3});
assert.equal(E.familiarArtView(A.id,'not-a-familiar'),null);assert.equal(E.familiarArtView('missing','wolf'),null);
assert.equal(JSON.stringify(s),snap,'pure appearance access must not write any property');
let list=E.accountRefugeView().familiars;assert.equal(list.length,5);assert(list.every(x=>x.age===3&&x.form===formsA[x.id]));
s.activeCharacterId=B.id;list=E.accountRefugeView().familiars;assert(list.every(x=>x.age===3&&x.form===({wolf:5,owl:5,raven:4,bat:4,golem:5})[x.id]));
s.account.familiarChest.owned=species.filter(x=>x!=='raven');const lockedSnap=JSON.stringify(s);
assert.deepEqual(E.familiarArtView(B.id,'raven'),{id:'raven',age:1,form:1});assert.equal(JSON.stringify(s),lockedSnap);assert(!E.accountRefugeView().familiars.some(x=>x.id==='raven'));
console.log('PASS pure familiar appearance, canonical age/form gates, active hero tie, account ownership and locked fallback');
