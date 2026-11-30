'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../save-manager.js'),'utf8');
function harness(seed={}){
 const values=new Map(Object.entries(seed));
 const events=[];
 let cloudQueued=0,onlinePublished=0;
 const localStorage={
  get length(){return values.size;},
  key(index){return [...values.keys()][index]??null;},
  getItem(key){return values.has(key)?values.get(key):null;},
  setItem(key,value){values.set(String(key),String(value));},
  removeItem(key){values.delete(String(key));}
 };
 class TestCustomEvent{constructor(type,options={}){this.type=type;this.detail=options.detail;}}
 const window={
  dispatchEvent(event){events.push(event);},
  TowerboundCloud:{queueSave(){cloudQueued++;}},
  TowerboundOnline:{queuePublish(){onlinePublished++;}}
 };
 vm.runInNewContext(source,{window,localStorage,CustomEvent:TestCustomEvent,console});
 return{manager:window.SaveManager,values,events,get cloudQueued(){return cloudQueued;},get onlinePublished(){return onlinePublished;}};
}
const heroState={activeCharacterId:'hero-1',characters:[{id:'hero-1',name:'Legacy Hero',level:17}]};
{
 const h=harness();
 assert.equal(h.manager.key,'tb-rpg-v2');
 assert.equal(h.manager.write(heroState),true);
 assert.deepEqual(JSON.parse(h.values.get('tb-rpg-v2')),heroState);
 assert.equal(h.cloudQueued,1,'write queues a remote cloud save');
 assert.equal(h.onlinePublished,1,'write queues online profile publication');
 assert.ok(h.events.some(event=>event.type==='towerbound-save-updated'));
 assert.equal(JSON.stringify(h.manager.read()),JSON.stringify(heroState),'canonical state reads back without migration');
}
{
 const legacyKey='towerbound-profile-save-profile-7';
 const h=harness({
  'towerbound-active-profile-v1':'profile-7',
  [legacyKey]:JSON.stringify(heroState)
 });
 const restored=h.manager.read();
 assert.equal(JSON.stringify(restored),JSON.stringify(heroState),'active legacy profile is restored');
 assert.equal(h.values.get('tb-rpg-v2'),JSON.stringify(heroState),'legacy state is copied into the canonical key');
 assert.equal(h.values.has(legacyKey),false,'legacy source is removed only after successful migration');
 assert.equal(h.values.get('towerbound-active-profile-v1'),'profile-7','profile pointer is retained for compatibility');
 assert.ok(h.events.some(event=>event.type==='towerbound-save-updated'&&event.detail.migratedFrom===legacyKey));
}
{
 const legacyKey='towerbound-profile-save-corrupt';
 const raw='{broken-json';
 const h=harness({'towerbound-active-profile-v1':'corrupt',[legacyKey]:raw});
 assert.equal(h.manager.read(),null,'invalid legacy data is not accepted as a game state');
 assert.equal(h.values.get(legacyKey),raw,'invalid legacy data is preserved for manual recovery');
}
{
 const legacyKey='towerbound-profile-save-empty';
 const raw=JSON.stringify({settings:{music:true}});
 const h=harness({'towerbound-active-profile-v1':'empty',[legacyKey]:raw});
 assert.equal(h.manager.read(),null,'legacy shell without characters is not treated as player progress');
 assert.equal(h.values.get(legacyKey),raw,'unrecognized legacy data remains untouched');
}
{
 const legacyKey='towerbound-save-v1';
 const h=harness({[legacyKey]:JSON.stringify({data:heroState})});
 assert.equal(JSON.stringify(h.manager.read()),JSON.stringify(heroState),'wrapped legacy save payloads are migrated');
 assert.ok(h.values.has('tb-rpg-v2'));
}
{
 const legacyKey='towerbound-profile-save-other';
 const h=harness({'tb-rpg-v2':JSON.stringify(heroState),[legacyKey]:JSON.stringify({characters:[{id:'other'}]})});
 assert.equal(JSON.stringify(h.manager.read()),JSON.stringify(heroState),'existing canonical progress always takes priority');
 assert.ok(h.values.has(legacyKey),'other legacy profiles are not deleted when a canonical save already exists');
 h.manager.clear({includeLegacy:true});
 assert.equal(h.values.size,0,'explicit full reset removes canonical and legacy game-save keys');
}
console.log('SAVE MANAGER PASS: canonical read/write, cloud/online queue, safe legacy migration and explicit cleanup.');
