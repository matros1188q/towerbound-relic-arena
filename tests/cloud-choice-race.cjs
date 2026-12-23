'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const code=fs.readFileSync(require.resolve('../towerbound-cloud.js'),'utf8');
const tick=()=>new Promise(r=>setImmediate(r));
async function fixture(rejectWrite=false){
 const map=new Map(),nodes=new Map(),events={},writes=[];
 class Storage{
  get length(){return map.size} key(i){return [...map.keys()][i]}
  getItem(k){return map.get(k)??null} setItem(k,v){map.set(k,String(v))} removeItem(k){map.delete(k)}
 }
 const localStorage=new Storage();
 function element(){const classes=new Set();return {style:{},dataset:{},focus(){},appendChild(){},setAttribute(){},removeAttribute(){},classList:{add(...args){args.forEach(x=>classes.add(x))},remove(...args){args.forEach(x=>classes.delete(x))},contains:k=>classes.has(k)},addEventListener(k,cb){this[k]=cb}}}
 const get=k=>{if(!nodes.has(k))nodes.set(k,element());return nodes.get(k)};
 const snapshot=flag=>({keys:{'tb-rpg-v2':JSON.stringify({characters:Array.from({length:6},(_,i)=>({name:'hero'+i,level:51,progress:{highestEver:191},silver:10})),account:{diamonds:434},flag})}});
 const local=snapshot('device'),remote={save_data:snapshot('cloud'),revision:19989};
 localStorage.setItem('tb-cloud-user-id','a');localStorage.setItem('tb-remember-me','true');
 localStorage.setItem('tb-rpg-v2',local.keys['tb-rpg-v2']);
 let session={user:{id:'a',email:'test@example.org'}},hold=false,release,reads=0;
 const client={auth:{getSession:async()=>({data:{session}}),onAuthStateChange:cb=>events.auth=cb},
 from(){return {select(){return this},eq(){return this},async maybeSingle(){reads++;if(hold){hold=false;await new Promise(r=>release=r)}return {data:structuredClone(remote)}}}},
 rpc:async(name,args)=>{writes.push(args);assert.equal(args.p_expected_revision,remote.revision);if(rejectWrite){remote.revision++;rejectWrite=false;return {error:{code:'40001'}}}return {data:{revision:++remote.revision}}}};
 const window={localStorage,TOWERBOUND_SUPABASE_CONFIG:{url:'mock',publishableKey:'mock'},supabase:{createClient:()=>client},dispatchEvent(){},addEventListener(){}};
 const document={createElement:element,body:element(),head:element(),querySelector:get,querySelectorAll:()=>[],addEventListener(){}};
 vm.runInNewContext(code,{window,document,navigator:{},Storage,localStorage,console,setTimeout,clearTimeout,setInterval(){},Event,CustomEvent,location:{},structuredClone});
 const api=window.TowerboundCloud;
 await window.TowerboundCloudReady;await new Promise(r=>setTimeout(r,0));await tick();
 assert.ok(api.recoveryStatus().conflict);
 assert.equal(get('#tbCloudLocalSummary').textContent,get('#tbCloudRemoteSummary').textContent);
 return {api,writes,remote,get,localStorage,local,reads:()=>reads,begin:async source=>{
  hold=true;const result=get('#tbCloudUse'+source).click();await tick();assert.ok(release);
  return {finish:async()=>{release();await result}};
 },logout:async()=>{session=null;events.auth('SIGNED_OUT',null);await new Promise(r=>setTimeout(r,12))}};
}
(async()=>{
 for(const source of ['Remote','Local']){
  const f=await fixture(),tap=await f.begin(source);
  await f.api.retryLoad().catch(()=>{});await f.api.refreshFromServer().catch(()=>{});
  await tap.finish();
  assert.equal(f.api.savesReady,true,f.get('#tbCloudMessage').textContent);
  assert.equal(f.writes.length,source==='Local'?1:0);assert.equal(f.reads(),2);
  assert.equal(f.localStorage.getItem('tb-rpg-v2'),(source==='Local'?f.local:f.remote.save_data).keys['tb-rpg-v2']);
  assert.ok(Array.from({length:f.localStorage.length},(_,i)=>f.localStorage.key(i)).some(k=>k.startsWith('tb-cloud-conflict-v1:')));
 }
 for(const change of ['revision','device','logout','remote']){
  const f=await fixture(),tap=await f.begin(change==='device'?'Remote':'Local');
  if(change==='revision')f.remote.revision++;
  if(change==='logout')await f.logout();
  if(change==='remote')f.remote.save_data.keys['tb-social-v1']='{}';
  if(change==='device')f.localStorage.setItem('tb-social-v1','{}');
  await tap.finish();
  assert.equal(f.writes.length,0);assert.equal(f.api.savesReady,false);
  assert.equal(f.localStorage.getItem('tb-rpg-v2'),f.local.keys['tb-rpg-v2']);
  if(change==='device')assert.equal(f.localStorage.getItem('tb-social-v1'),'{}');
 }
 const f=await fixture(true);
 const tap=await f.begin('Local');
 await tap.finish();
 assert.equal(f.writes.length,1);
 assert.equal(f.api.savesReady,false);
 assert.match(f.get('#tbCloudAccount').textContent,/19990/);
 assert.equal(f.localStorage.getItem('tb-rpg-v2'),f.local.keys['tb-rpg-v2']);
 const again=await f.begin('Remote');
 await again.finish();
 assert.equal(f.writes.length,1);
 assert.equal(f.api.savesReady,true);
 assert.equal(f.api.revision,19990);
 console.log('Cloud choice race checks passed');
})().catch(e=>{console.error(e);process.exitCode=1});
