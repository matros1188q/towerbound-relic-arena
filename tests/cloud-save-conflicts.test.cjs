'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('towerbound-cloud.js','utf8');
const testSource=source.replace(/\nif\(!cfg\.url\|\|!cfg\.publishableKey\)init\(\);\nelse ensureAuthClient\(\)\.catch\(error=>\{[\s\S]*?\n\}\);\nwindow\.TowerboundCloudReady=/,`
window.__testCloud={
 bind(c,user,rev=0,ready=true){client=c;session={user:{id:user,email:user+'@test.invalid'}};revision=rev;savesReady=ready;dirty=false;conflict=false;syncedBase=null;pendingConflict=null;retryAfter=0;},
 chooseSource,saveLoop,writeRemote,refreshFromServer,reloadAuthoritative,resolveSaveConflict,rememberSynced,restoreLocal,localSnapshot,
 setDirty(){dirty=true;},expireBackoff(){retryAfter=0;},syncNow,flushSave,retryLoad:()=>window.TowerboundCloud.retryLoad(),state:()=>({revision,dirty,conflict,savesReady,pendingConflict,syncedBase,reconcilePending,retryAfter}),
};
window.TowerboundCloudReady=`);
assert.notEqual(source,testSource,'test instrument applied');
const copy=x=>JSON.parse(JSON.stringify(x));
function save({id='hero',name='Hero',level=20,highest=30,xp=4000,refine=0,bag=['sword'],silver=100,diamonds=20,extra=[]}={}){
 const row={characters:[{id,name,level,xp,progress:{highestEver:highest,currentStage:highest+1},stats:{kills:10},silver,gear:[{id:'armor',refine}],bag:bag.map(id=>({id,quantity:1})),...{}},...extra],account:{diamonds}};
 return{schemaVersion:1,game:'towerbound-relic-arena',savedAt:'test',keys:{'tb-rpg-v2':JSON.stringify(row)}};
}
// IndexedDB mock models async requests and transaction commit/readback. Data can
// survive a fresh VM process; rejected writes never appear in committed records.
function fakeIndexedDB(records,failWrites=false){
 return{open(){const req={};queueMicrotask(()=>{
  req.result={objectStoreNames:{contains:()=>true},close(){},transaction(_name,mode){
   const tx={error:null},staged=new Map(records);let pending=0,ended=false,failed=false;
   const complete=()=>queueMicrotask(()=>{if(ended||pending)return;ended=true;if(failed){tx.error=new Error('QuotaExceeded');tx.onabort?.();return;}if(mode==='readwrite'){records.clear();for(const [k,v] of staged)records.set(k,v);}tx.oncomplete?.();});
   tx.abort=()=>{failed=true;complete();};
   const request=(fn)=>{const r={};pending++;queueMicrotask(()=>{try{r.result=fn();r.onsuccess?.();}catch(err){failed=true;r.error=err;r.onerror?.();}finally{pending--;complete();}});return r;};
   tx.objectStore=()=>({get:key=>request(()=>staged.get(key)),put:(value,key)=>request(()=>{if(failWrites)throw new Error('QuotaExceeded');staged.set(key,value);return key;})});
   complete();return tx;
  }};req.onsuccess?.();
 });return req;}};
}
function env({local,remote,rev=4,owner='alice',knownRev=rev,baseline,quota=false,archiveRecords,archiveFail=false,legacyArchives=[],storageLimit=Infinity,restoreHook}={}){
 class Storage{
  constructor(){this.map=new Map();this.fail=false;this.limit=Infinity}
  get length(){return this.map.size}
  key(i){return [...this.map.keys()][i]??null}
  getItem(k){return this.map.get(String(k))??null}
  setItem(k,v){if(this.fail&&String(k).startsWith('tb-cloud-conflict-v1:'))throw new Error('QuotaExceeded');const key=String(k),value=String(v),other=[...this.map].filter(([x])=>x!==key).reduce((sum,[x,y])=>sum+x.length+y.length,0);if(other+key.length+value.length>this.limit)throw new Error('QuotaExceeded');this.map.set(key,value);}
  removeItem(k){this.map.delete(String(k))}
 }
 const storage=new Storage(),nodes=new Map(),events=[],timers=new Map();let timerId=0;
 function node(){const classes=new Set();return{dataset:{},style:{},hidden:false,disabled:false,textContent:'',classList:{add(...ks){ks.forEach(k=>classes.add(k));},remove(...ks){ks.forEach(k=>classes.delete(k));},contains(k){return classes.has(k)}},addEventListener(){},appendChild(){}}}
 const doc={head:node(),body:node(),createElement:()=>node(),querySelector:k=>{if(!nodes.has(k))nodes.set(k,node());return nodes.get(k)},querySelectorAll:()=>[],addEventListener(){}};
 if(local)for(const[k,v]of Object.entries(local.keys))storage.setItem(k,v);
 if(owner)storage.setItem('tb-cloud-user-id',owner);
 storage.setItem('tb-cloud-revision',String(knownRev));
 if(baseline)storage.setItem('tb-cloud-synced-base-v1',JSON.stringify({userId:owner,revision:knownRev,snapshot:baseline}));
 for(const [key,value] of legacyArchives)storage.setItem(key,value);storage.limit=storageLimit;
 const server={row:remote?{revision:rev,save_data:copy(remote)}:null,requests:[],reject:false,readFail:false,reads:0,rpcError:null};
 const client={
  from(){return{fields:'',select(fields){this.fields=fields;return this},eq(){return this},maybeSingle(){server.reads++;(server.readFields||(server.readFields=[])).push(this.fields);const row=this.fields==='revision,updated_at'&&server.row?{revision:server.row.revision,updated_at:server.row.updated_at}:server.row;return Promise.resolve(server.readFail?{data:null,error:{code:'PGRST003',message:'Timed out acquiring connection from connection pool'}}:{data:copy(row),error:null})},order(){return this},limit(){return Promise.resolve({data:[],error:null})}}},
  rpc(_name,body){server.requests.push(copy(body));if(server.rpcUncertain){server.row={revision:(server.row?.revision||0)+1,save_data:copy(body.p_save_data)};return Promise.reject(new Error('network fetch failed after send'));}if(server.rpcError)return Promise.resolve({error:copy(server.rpcError)});const expected=server.row?.revision||0;if(server.reject||body.p_expected_revision!==expected)return Promise.resolve({error:{code:'PT409',message:'SAVE_CONFLICT'}});server.row={revision:expected+1,save_data:copy(body.p_save_data)};return Promise.resolve({data:[{revision:server.row.revision}],error:null});}
 };
 const sandbox={document:doc,localStorage:storage,Storage,navigator:{},indexedDB:archiveRecords?fakeIndexedDB(archiveRecords,archiveFail):undefined,console:{warn(){},error(){}},setTimeout:(fn,delay)=>{const id=++timerId;timers.set(id,{fn,delay});return id;},clearTimeout:id=>timers.delete(id),setInterval:()=>1,Date,Math,Promise,AbortController,Event:function(type){this.type=type},CustomEvent:function(type,opts){this.type=type;this.detail=opts?.detail},addEventListener(){},dispatchEvent(e){events.push(e.type);if(e.type==='towerbound-cloud-restore')restoreHook?.(storage);}};
 sandbox.window=sandbox;vm.createContext(sandbox);vm.runInContext(testSource,sandbox);
 const api=sandbox.__testCloud;api.bind(client,'alice',knownRev,false);storage.fail=quota;
 return {api,storage,server,nodes,events,client,retryTimers:()=>[...timers.values()].filter(t=>t.fn?.name==="saveLoop"),get current(){return JSON.parse(storage.getItem('tb-rpg-v2')||'null')},get journals(){return [...storage.map].filter(([k])=>k.startsWith('tb-cloud-conflict-v1:')).map(([,v])=>JSON.parse(v))}};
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
 await e.api.rememberSynced(base,4);e.api.setDirty();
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
 // Semantic equality: JSON formatting and property insertion order do not
 // cause a conflict. Array ordering and every item/refinement field still matter.
 const reordered=copy(base),obj=JSON.parse(base.keys['tb-rpg-v2']);
 reordered.keys['tb-rpg-v2']=JSON.stringify({account:obj.account,characters:obj.characters},null,2);
 e=env({local:base,remote:reordered});await e.api.chooseSource(e.server.row);
 assert.equal(e.api.state().conflict,false);assert.equal(e.server.requests.length,0);
 // UI hydration can normalize defaults synchronously after an authoritative
 // restore, before the baseline is recorded. Keep the exact original remote
 // and mark the resulting local delta as derived from that acknowledged rev.
 const migrationRecords=new Map();
 e=env({local:base,remote:other,rev:5,knownRev:4,baseline:base,archiveRecords:migrationRecords,restoreHook:store=>{
  const normalized=JSON.parse(store.getItem('tb-rpg-v2'));normalized.characters[0].gender='male';store.setItem('tb-rpg-v2',JSON.stringify(normalized));
 }});
 await e.api.chooseSource(e.server.row);
 assert.equal(e.current.characters[0].gender,'male');assert.equal(e.api.state().dirty,true);
 assert.equal(JSON.parse(e.storage.getItem('tb-cloud-local-origin-v1')).revision,5);
 assert.equal(JSON.parse(migrationRecords.get('baseline:alice')).snapshot.keys['tb-rpg-v2'],other.keys['tb-rpg-v2']);
 // A full six-hero inventory, old journal, and full baseline fill localStorage.
 // IDB must retain both copies even when no new localStorage journal can fit.
 const heroes=Array.from({length:6},(_,i)=>({id:'hero'+i,name:'Hero '+i,level:100+i,xp:9000+i,progress:{highestEver:100+i},stats:{kills:1700},gear:[{id:'armor'+i,refine:10}],silver:50000,bag:Array.from({length:280},(_,j)=>({id:i+'-item-'+j,quantity:1,description:'x'.repeat(220),refine:j%10}))}));
 const large={schemaVersion:1,game:'towerbound-relic-arena',savedAt:'test',keys:{'tb-rpg-v2':JSON.stringify({characters:heroes,account:{diamonds:434}})}};
 const largeOther=copy(large),game=JSON.parse(largeOther.keys['tb-rpg-v2']);game.characters[0].gear[0].refine=11;largeOther.keys['tb-rpg-v2']=JSON.stringify(game);
 const legacyKey='tb-cloud-conflict-v1:alice:3:old',legacyValue=JSON.stringify({userId:'alice',local:large,remote:{revision:3,save_data:largeOther}});
 const records=new Map();
 e=env({local:large,remote:largeOther,baseline:base,knownRev:3,rev:4,archiveRecords:records,legacyArchives:[[legacyKey,legacyValue]],quota:true,storageLimit:large.keys['tb-rpg-v2'].length*3+1000});
 await e.api.chooseSource(e.server.row);
 assert.equal(e.api.state().conflict,true);
 assert.equal(e.api.state().pendingConflict.journal.kind,'idb');
 assert.equal(records.get('legacy:'+legacyKey),legacyValue,'old journal copied exactly before removal');
 assert.equal(e.storage.getItem(legacyKey),null);
 assert.equal(e.storage.getItem('tb-cloud-synced-base-v1'),null,'verified legacy baseline removed');
 await e.api.resolveSaveConflict('remote');assert.equal(e.current.characters[0].gear[0].refine,11);
 assert.equal(e.api.state().savesReady,true);
 const journalRecord=[...records].find(([k])=>k.startsWith('tb-cloud-conflict-v1:alice:4:'))?.[1];
 assert.equal(JSON.parse(journalRecord).local.keys['tb-rpg-v2'],large.keys['tb-rpg-v2']);
 assert.equal(JSON.parse(journalRecord).remote.save_data.keys['tb-rpg-v2'],largeOther.keys['tb-rpg-v2']);
 const idbBase=JSON.parse(records.get('baseline:alice'));assert.equal(idbBase.revision,4);assert.deepEqual(idbBase.snapshot.keys,largeOther.keys);
 // Fresh process hydrates exact IDB baseline, avoids false conflict on legitimate offline mutation.
 const offline=copy(largeOther),offlineState=JSON.parse(offline.keys['tb-rpg-v2']);offlineState.characters[0].gear[0].refine=12;offline.keys['tb-rpg-v2']=JSON.stringify(offlineState);
 e=env({local:offline,remote:largeOther,knownRev:4,rev:4,archiveRecords:records,quota:true});
 await e.api.chooseSource(e.server.row);assert.equal(e.api.state().conflict,false);assert.equal(e.api.state().dirty,true);assert.equal(e.current.characters[0].gear[0].refine,12);
 assert.equal(e.storage.getItem('tb-cloud-synced-base-v1'),null,'no full localStorage baseline duplicate');
 // Full device local-choice path: exact selected local snapshot reaches the
 // server at the captured revision, and the previous remote remains in IDB.
 const localChoiceRecords=new Map();
 e=env({local:large,remote:largeOther,baseline:base,knownRev:3,rev:4,archiveRecords:localChoiceRecords,legacyArchives:[[legacyKey,legacyValue]],quota:true,storageLimit:large.keys['tb-rpg-v2'].length*3+1000});
 await e.api.chooseSource(e.server.row);await e.api.resolveSaveConflict('local');
 assert.equal(e.server.requests[0].p_expected_revision,4);assert.deepEqual(e.server.row.save_data.keys,large.keys);
 assert.equal(e.api.state().savesReady,true);assert.equal(e.current.characters[0].gear[0].refine,10);
 const localChoiceJournal=[...localChoiceRecords].find(([k])=>k.startsWith('tb-cloud-conflict-v1:alice:4:'))?.[1];
 assert.equal(JSON.parse(localChoiceJournal).remote.save_data.keys['tb-rpg-v2'],largeOther.keys['tb-rpg-v2']);
 // Neither quota nor failed IDB commits can discard old copies or allow destructive replacement.
 const failedRecords=new Map();
 e=env({local:large,remote:largeOther,baseline:base,knownRev:3,rev:4,archiveRecords:failedRecords,archiveFail:true,legacyArchives:[[legacyKey,legacyValue]],quota:true});
 await e.api.chooseSource(e.server.row);
 assert.equal(e.storage.getItem(legacyKey),legacyValue,'unverified historical copy retained');
 assert.notEqual(e.storage.getItem('tb-cloud-synced-base-v1'),null);
 await assert.rejects(e.api.resolveSaveConflict('local'),/QuotaExceeded/);
 assert.equal(e.server.requests.length,0);assert.equal(e.current.characters[0].gear[0].refine,10);
 // A stale CAS followed by a saturated read pool must never cause another stale write.
 e=env({local:upgraded,remote:other,rev:5,knownRev:4});e.api.bind(e.client,'alice',4,true);
 await e.api.rememberSynced(base,4);e.api.setDirty();e.server.readFail=true;
 assert.equal(await e.api.saveLoop(),false);assert.equal(e.server.requests.length,1);assert.equal(e.server.reads,1);assert.equal(e.api.state().reconcilePending,true);
 assert.equal(await e.api.saveLoop(),false);assert.equal(e.server.reads,1,'backoff avoids another read');
 await assert.rejects(e.api.syncNow(),/подтверждения версии/);await assert.rejects(e.api.retryLoad(),/подтверждения версии/);
 assert.equal(e.server.requests.length,1);assert.equal(e.server.reads,1,'manual buttons respect backoff');
 e.api.expireBackoff();assert.equal(await e.api.saveLoop(),false);assert.equal(e.server.requests.length,1);assert.equal(e.server.reads,2,'only read retries');
 e.api.expireBackoff();e.server.readFail=false;assert.equal(await e.api.saveLoop(),false);assert.equal(e.server.requests.length,1);assert.equal(e.api.state().conflict,true);
 assert.equal(e.current.characters[0].gear[0].refine,7);assert.equal(e.api.state().reconcilePending,false);
 // A clean acknowledged local snapshot can safely receive the newer remote once reads recover.
 e=env({local:base,remote:other,rev:5,knownRev:4});e.api.bind(e.client,'alice',4,true);await e.api.rememberSynced(base,4);
 e.api.setDirty();e.server.readFail=true;assert.equal(await e.api.saveLoop(),false);e.api.expireBackoff();e.server.readFail=false;
 assert.equal(await e.api.saveLoop(),true);assert.equal(e.server.requests.length,1);assert.equal(e.current.characters[0].silver,75);assert.equal(e.api.state().revision,5);assert.equal(e.api.state().reconcilePending,false);
 // A busy or saturated ordinary (not stale) RPC must retain its bounded retry
 // even if a purchase triggers flush or the user taps Sync now repeatedly.
 for(const rpcError of [{code:'55P03',message:'SAVE_BUSY'},{code:'PGRST003',message:'Timed out acquiring connection from connection pool'}]){
  e=env({local:upgraded,remote:base,knownRev:4,rev:4});e.api.bind(e.client,'alice',4,true);
  await e.api.rememberSynced(base,4);e.api.setDirty();e.server.rpcError=rpcError;
  assert.equal(await e.api.saveLoop(),false);assert.equal(e.server.requests.length,1);assert.equal(e.api.state().reconcilePending,false);
  assert.equal(e.retryTimers().length,1,'ordinary failed save schedules one retry');
  assert.equal(await e.api.flushSave(),false);assert.equal(e.retryTimers().length,1,'flush during cooldown must not cancel the sole automatic retry');
  await assert.rejects(e.api.syncNow(),/Облако временно занято/);await assert.rejects(e.api.syncNow(),/Облако временно занято/);
  assert.equal(e.server.requests.length,1,'repeated manual sync must not bypass ordinary busy or pool backoff');
  assert.equal(e.api.state().dirty,true);assert.equal(e.current.characters[0].gear[0].refine,7);
  e.api.expireBackoff();e.server.rpcError=null;assert.equal(await e.api.saveLoop(),true);assert.equal(e.server.requests.length,2);assert.equal(e.server.row.revision,5);
  assert.deepEqual(e.server.row.save_data.keys,upgraded.keys);
 }
 // Unknown transport outcome must not duplicate a mutation that actually committed.
 e=env({local:upgraded,remote:base,knownRev:4,rev:4});e.api.bind(e.client,'alice',4,true);
 await e.api.rememberSynced(base,4);e.api.setDirty();e.server.rpcUncertain=true;
 assert.equal(await e.api.saveLoop(),false);assert.equal(e.server.requests.length,1);assert.equal(e.server.row.revision,5);assert.equal(e.api.state().reconcilePending,true);
 e.server.rpcUncertain=false;e.api.expireBackoff();e.server.readFail=true;assert.equal(await e.api.saveLoop(),false);assert.equal(e.server.requests.length,1);
 e.api.expireBackoff();e.server.readFail=false;assert.equal(await e.api.saveLoop(),true);assert.equal(e.server.requests.length,1,'confirmed original commit, no duplicate write');assert.equal(e.api.state().revision,5);assert.equal(e.api.state().reconcilePending,false);
 // A response lost before the mutation reached the server is also
 // ambiguous. With an exact acknowledged base and local provenance the next
 // attempt must actually perform one fresh CAS (not return false success).
 e=env({local:base,remote:base,knownRev:4,rev:4});e.api.bind(e.client,'alice',4,true);
 await e.api.rememberSynced(base,4);e.storage.setItem('tb-rpg-v2',upgraded.keys['tb-rpg-v2']);e.api.setDirty();
 e.server.rpcError={code:'503',message:'HTTP 503'};
 assert.equal(await e.api.saveLoop(),false);assert.equal(e.server.requests.length,1);assert.equal(e.server.row.revision,4);assert.equal(e.api.state().reconcilePending,true);
 e.server.rpcError=null;e.api.expireBackoff();assert.equal(await e.api.saveLoop(),true);assert.equal(e.server.requests.length,2);
 assert.equal(e.server.requests[1].p_expected_revision,4);assert.equal(e.server.row.revision,5);assert.deepEqual(e.server.row.save_data.keys,upgraded.keys);
 assert.equal(e.api.state().dirty,false);assert.equal(e.api.state().conflict,false);assert.equal(e.api.state().reconcilePending,false);
 // Neither a suspended tab's stale provenance nor different content at the
 // same version can pass the exact acknowledged-base safe retry.
 for(const mismatch of ['origin','content']){
  e=env({local:base,remote:base,knownRev:4,rev:4});e.api.bind(e.client,'alice',4,true);
  await e.api.rememberSynced(base,4);e.storage.setItem('tb-rpg-v2',upgraded.keys['tb-rpg-v2']);e.api.setDirty();
  e.server.rpcError={code:'503',message:'HTTP 503'};assert.equal(await e.api.saveLoop(),false);
  if(mismatch==='origin')e.storage.setItem('tb-cloud-local-origin-v1',JSON.stringify({userId:'alice',revision:3}));
  else e.server.row.save_data=copy(other);
  e.server.rpcError=null;e.api.expireBackoff();assert.equal(await e.api.saveLoop(),false);assert.equal(e.server.requests.length,1);
  assert.equal(e.api.state().conflict,true);assert.equal(e.current.characters[0].gear[0].refine,7);
 }
 // No mixed historical alias may make an empty canonical write eligible.
 const mixed=copy(base);mixed.keys['tb-rpg-v2']=JSON.stringify({characters:[],account:{diamonds:0}});mixed.keys['tb-rpg-v1']=JSON.stringify({chars:[{id:'legacy',silver:12}],active:'legacy'});
 e=env({local:mixed,remote:base,knownRev:4,rev:4});e.api.bind(e.client,'alice',4,true);
 await e.api.rememberSynced(base,4);e.api.setDirty();assert.equal(await e.api.saveLoop(),false);assert.equal(e.server.requests.length,0);assert.deepEqual(e.server.row.save_data.keys,base.keys);
 await assert.rejects(e.api.writeRemote(mixed,0),/SAVE_GUARD_BLOCKED/);assert.equal(e.server.requests.length,0);
 assert.equal(e.storage.getItem('tb-rpg-v1'),mixed.keys['tb-rpg-v1']);
 // The real helper must abort the pending HTTP builder, not just abandon its promise.
 const helper=source.match(/function withCloudRequest\(builder,label,ms=CLOUD_TIMEOUT_MS\)\{[\s\S]*?\n\}/)?.[0];assert(helper);
 const timed=vm.runInNewContext(helper+';withCloudRequest',{AbortController,setTimeout,clearTimeout,CLOUD_TIMEOUT_MS:20});let captured=null,aborts=0;
 const stalled={abortSignal(signal){captured=signal;return this;},then(_resolve,reject){captured.addEventListener('abort',()=>{aborts++;reject(new Error('aborted'))},{once:true});}};
 await assert.rejects(timed(stalled,'Загрузка',10),x=>x.code==='CLOUD_REQUEST_TIMEOUT');assert.ok(captured.aborted);assert.equal(aborts,1);
 // The desktop conflict confirmation transfers only owner revision/time if
 // the archived remote snapshot is still exact. Failed small reads leave
 // both copies intact; a changed revision/time forces a full fresh read.
 e=env({local:upgraded,remote:other,rev:5,knownRev:4});e.server.row.updated_at='2026-12-28T01:45:55Z';
 await e.api.chooseSource(e.server.row);e.server.readFail=true;
 await assert.rejects(e.api.resolveSaveConflict('remote'),err=>err.code==='PGRST003');assert.equal(e.current.characters[0].gear[0].refine,7);assert.equal(e.api.state().conflict,true);
 e.server.readFail=false;await e.api.resolveSaveConflict('remote');assert.equal(e.current.characters[0].silver,75);assert.equal(e.api.state().savesReady,true);assert.equal(e.server.requests.length,0);assert.deepEqual(e.server.readFields,['revision,updated_at','revision,updated_at']);
 e=env({local:upgraded,remote:other,rev:5,knownRev:4});e.server.row.updated_at='2026-12-28T01:45:55Z';await e.api.chooseSource(e.server.row);
 e.server.row={revision:6,updated_at:'2026-12-28T02:05:55Z',save_data:save({silver:73})};await assert.rejects(e.api.resolveSaveConflict('remote'),/изменилась/);
 assert.equal(e.current.characters[0].gear[0].refine,7);assert.equal(e.api.state().conflict,true);assert.deepEqual(e.server.readFields.slice(0,2),['revision,updated_at','save_data,revision,updated_at']);assert.equal(e.server.requests.length,0);
 console.log('PASS cached archived remote reused only for exact fresh revision/time, metadata timeout retry and changed revision fallback');
 console.log('PASS cancelled timed-out HTTP builder and ambiguous committed write reconciled without duplicate RPC');
 console.log('PASS busy and saturated RPC backoff survives flush/manual sync; dirty progress drains once after recovery');
 console.log('PASS stale RPC circuit: failed remote read blocks further writes, manual retry respects cooldown, explicit conflict and clean remote restore preserved');
 console.log('Cloud conflict behavior: semantic equality, exact baseline, item/gear/wallet protection, stale revisions, both source choices, full-account IndexedDB quota and account isolation passed.');
})().catch(err=>{console.error(err);process.exitCode=1;});
