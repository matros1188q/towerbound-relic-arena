'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('towerbound-cloud.js','utf8');
const testSource=source.replace('\ninit();\nwindow.TowerboundCloudReady=',`
window.__testCloud={
 bind(c,user,rev=0,ready=true){client=c;session={user:{id:user,email:user+'@test.invalid'}};revision=rev;savesReady=ready;dirty=false;conflict=false;syncedBase=null;pendingConflict=null;retryAfter=0;},
 chooseSource,saveLoop,writeRemote,refreshFromServer,reloadAuthoritative,resolveSaveConflict,rememberSynced,restoreLocal,localSnapshot,
 setDirty(){dirty=true;},state:()=>({revision,dirty,conflict,savesReady,pendingConflict,syncedBase}),
};
window.TowerboundCloudReady=`);
assert.notEqual(source,testSource,'test instrument applied');
const copy=x=>JSON.parse(JSON.stringify(x));
function save({id='hero',name='Hero',level=20,highest=30,xp=4000,refine=0,bag=['sword'],silver=100,diamonds=20,extra=[]}={}){
 const row={characters:[{id,name,level,xp,progress:{highestEver:highest,currentStage:highest+1},stats:{kills:10},silver,gear:[{id:'armor',refine}],bag:bag.map(id=>({id,quantity:1})),...{}},...extra],account:{diamonds}};
 return{schemaVersion:1,game:'towerbound-relic-arena',savedAt:'test',keys:{'tb-rpg-v2':JSON.stringify(row)}};
}
function env({local,remote,rev=4,owner='alice',knownRev=rev,baseline,quota=false}={}){
 class Storage{
  constructor(){this.map=new Map();this.fail=false}
  get length(){return this.map.size}
  key(i){return [...this.map.keys()][i]??null}
  getItem(k){return this.map.get(String(k))??null}
  setItem(k,v){if(this.fail&&String(k).startsWith('tb-cloud-conflict-v1:'))throw new Error('QuotaExceeded');this.map.set(String(k),String(v));}
  removeItem(k){this.map.delete(String(k))}
 }
 const storage=new Storage(),nodes=new Map(),events=[];
 function node(){const classes=new Set();return{dataset:{},style:{},hidden:false,disabled:false,textContent:'',classList:{add(...ks){ks.forEach(k=>classes.add(k));},remove(...ks){ks.forEach(k=>classes.delete(k));},contains(k){return classes.has(k)}},addEventListener(){},appendChild(){}}}
 const doc={head:node(),body:node(),createElement:()=>node(),querySelector:k=>{if(!nodes.has(k))nodes.set(k,node());return nodes.get(k)},querySelectorAll:()=>[],addEventListener(){}};
 if(local)for(const[k,v]of Object.entries(local.keys))storage.setItem(k,v);
 if(owner)storage.setItem('tb-cloud-user-id',owner);
 storage.setItem('tb-cloud-revision',String(knownRev));
 if(baseline)storage.setItem('tb-cloud-synced-base-v1',JSON.stringify({userId:owner,revision:knownRev,snapshot:baseline}));
 const server={row:remote?{revision:rev,save_data:copy(remote)}:null,requests:[],reject:false};
 const client={
  from(){return{select(){return this},eq(){return this},maybeSingle(){return Promise.resolve({data:copy(server.row),error:null})},order(){return this},limit(){return Promise.resolve({data:[],error:null})}}},
  rpc(_name,body){server.requests.push(copy(body));const expected=server.row?.revision||0;if(server.reject||body.p_expected_revision!==expected)return Promise.resolve({error:{code:'40001',message:'SAVE_CONFLICT'}});server.row={revision:expected+1,save_data:copy(body.p_save_data)};return Promise.resolve({data:[{revision:server.row.revision}],error:null});}
 };
 const sandbox={document:doc,localStorage:storage,Storage,navigator:{},console:{warn(){},error(){}},setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,Date,Math,Promise,AbortController,Event:function(type){this.type=type},CustomEvent:function(type,opts){this.type=type;this.detail=opts?.detail},addEventListener(){},dispatchEvent(e){events.push(e.type)}};
 sandbox.window=sandbox;vm.createContext(sandbox);vm.runInContext(testSource,sandbox);
 const api=sandbox.__testCloud;api.bind(client,'alice',knownRev,false);storage.fail=quota;
 return {api,storage,server,nodes,events,client,get current(){return JSON.parse(storage.getItem('tb-rpg-v2')||'null')},get journals(){return [...storage.map].filter(([k])=>k.startsWith('tb-cloud-conflict-v1:')).map(([,v])=>JSON.parse(v))}};
}
(async()=>{
 // Same progress metrics with a genuine unsynced refinement are ambiguous, not stale.
 const base=save(),upgraded=save({refine:7}),other=save({bag:['potion'],silver:75});
 let e=env({local:upgraded,remote:base,knownRev:4});
 await e.api.chooseSource(e.server.row);
 assert.equal(e.api.state().conflict,true);
 assert.equal(e.current.characters[0].gear[0].refine,7);
 assert.equal(e.server.requests.length,0);
 assert.equal(e.journals.length,1);
 assert.equal(JSON.parse(e.journals[0].local.keys['tb-rpg-v2']).characters[0].gear[0].refine,7);
 assert.equal(JSON.parse(e.journals[0].remote.save_data.keys['tb-rpg-v2']).characters[0].gear[0].refine,0);
 // Pick cloud, actually rehydrate/auth-ready, no RPC overwrite, originals remain journaled.
 await e.api.resolveSaveConflict('remote');
 assert.equal(e.api.state().conflict,false);assert.equal(e.api.state().savesReady,true);
 assert.equal(e.current.characters[0].gear[0].refine,0);assert.equal(e.journals.length,1);
 assert.ok(e.events.includes('towerbound-cloud-restore')&&e.events.includes('towerbound-auth-change'));
 // Local selection CAS validates the exact displayed revision and never combines items.
 e=env({local:upgraded,remote:other,rev:8,knownRev:4});
 await e.api.chooseSource(e.server.row);await e.api.resolveSaveConflict('local');
 assert.equal(e.server.requests.length,1);assert.equal(e.server.requests[0].p_expected_revision,8);
 assert.deepEqual(e.server.row.save_data.keys,upgraded.keys);assert.equal(e.api.state().savesReady,true);
 assert.equal(e.current.characters[0].gear[0].refine,7);
 // Higher level is not proof: second hero/gear/coins can be missing.
 e=env({local:save({level:90,highest:130}),remote:save({level:20,extra:[{id:'another',name:'Another',level:4,gear:[],bag:[]}],refine:15}),rev:5,knownRev:4});
 await e.api.chooseSource(e.server.row);assert.equal(e.api.state().conflict,true);assert.equal(e.server.requests.length,0);
 // Clean local base is known; server gift and wallet change safely restore without merging.
 e=env({local:base,remote:other,rev:5,knownRev:4,baseline:base});
 await e.api.chooseSource(e.server.row);assert.equal(e.api.state().conflict,false);
 assert.equal(e.current.characters[0].bag[0].id,'potion');assert.equal(e.current.characters[0].silver,75);
 // App reopened after offline changes: persisted account-scoped exact base+revision
 // proves the cloud did not change; the pending local snapshot can safely sync.
 e=env({local:upgraded,remote:base,knownRev:4,baseline:base});
 await e.api.chooseSource(e.server.row);
 assert.equal(e.api.state().conflict,false);assert.equal(e.api.state().dirty,true);
 assert.equal(e.api.state().revision,4);assert.equal(e.current.characters[0].gear[0].refine,7);
 assert.equal(e.server.requests.length,0);
 // A suspended tab's old mutation provenance must not borrow a newer revision.
 e=env({local:upgraded,remote:base,knownRev:4,baseline:base});
 e.storage.setItem('tb-cloud-local-origin-v1',JSON.stringify({userId:'alice',revision:3}));
 await e.api.chooseSource(e.server.row);assert.equal(e.api.state().conflict,true);
 assert.equal(e.server.requests.length,0);
 // Equal exact saves enter normally, without conflict, write, or backup.
 e=env({local:base,remote:base});
 await e.api.chooseSource(e.server.row);assert.equal(e.api.state().conflict,false);assert.equal(e.server.requests.length,0);
 // Stale storage revision may not be borrowed to overwrite a parallel write.
 e=env({local:upgraded,remote:other,rev:7,knownRev:7});
 await assert.rejects(e.api.writeRemote(upgraded,4),err=>err.message==='SAVE_CONFLICT');
 assert.equal(e.server.requests[0].p_expected_revision,4);assert.deepEqual(e.server.row.save_data.keys,other.keys);
 // Live save-loop conflict blocks both downgrade and automatic reattempt.
 e=env({local:upgraded,remote:other,rev:5,knownRev:4});e.api.bind(e.client,'alice',4,true);
 e.api.rememberSynced(base,4);e.api.setDirty();
 assert.equal(await e.api.saveLoop(),false);
 assert.equal(e.api.state().conflict,true);assert.equal(e.api.state().revision,4);
 assert.equal(e.server.requests.length,1);assert.equal(e.current.characters[0].gear[0].refine,7);
 // A later click must recheck both versions; it may not overwrite a newer remote.
 e.server.row={revision:6,save_data:save({silver:50,refine:4})};
 await assert.rejects(e.api.resolveSaveConflict('local'),/изменил/);
 assert.equal(e.server.requests.length,1);assert.equal(e.api.state().conflict,true);assert.ok(e.journals.length>=2);
 // A local write during the read likewise invalidates the displayed source choice.
 e.storage.setItem('tb-rpg-v2',save({refine:9}).keys['tb-rpg-v2']);
 await assert.rejects(e.api.resolveSaveConflict('remote'),/изменил/);
 assert.equal(e.current.characters[0].gear[0].refine,9);
 // If backup can't be retained, no destructive source choice.
 e=env({local:upgraded,remote:other,quota:true});
 await e.api.chooseSource(e.server.row);
 await assert.rejects(e.api.resolveSaveConflict('local'),/QuotaExceeded/);
 assert.equal(e.server.requests.length,0);assert.equal(e.current.characters[0].gear[0].refine,7);
 // Server-driven gift refresh works only if local is the last acknowledged base.
 e=env({local:base,remote:other,rev:5,knownRev:4,baseline:base});
 await e.api.reloadAuthoritative();assert.equal(e.current.characters[0].bag[0].id,'potion');
 e=env({local:upgraded,remote:other,rev:5,knownRev:4,baseline:base});
 await assert.rejects(e.api.refreshFromServer(),/SAVE_CONFLICT/);assert.equal(e.current.characters[0].gear[0].refine,7);
 // Existing backup isn't overwritten and ownership is not reassigned accidentally.
 e=env({local:upgraded,remote:other,owner:'bob'});
 e.storage.setItem('tb-cloud-local-backup-v1',JSON.stringify({userId:'old',snapshot:base}));
 await e.api.chooseSource(e.server.row);
 assert.equal(JSON.parse(e.storage.getItem('tb-cloud-local-backup-v1')).userId,'old');
 assert.ok([...e.storage.map].some(([key,value])=>key.startsWith('tb-cloud-local-restore-v1:bob')&&JSON.parse(value).userId==='bob'));
 e=env({local:upgraded,owner:'bob'});
 await assert.rejects(e.api.chooseSource(null),/другому аккаунту/);assert.equal(e.server.requests.length,0);
 console.log('Cloud conflict behavior: exact baseline, item/gear/wallet protection, stale revisions, both source choices, quota and account isolation passed.');
})().catch(err=>{console.error(err);process.exitCode=1;});
