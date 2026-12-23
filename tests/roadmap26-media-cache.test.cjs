'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),path=require('node:path');
const root=process.env.TB_TEST_ROOT||process.cwd();
const src=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
const srcShort=src.replace('64 * 1024 * 1024','320').replace('MAX_MEDIA_ENTRIES = 300','MAX_MEDIA_ENTRIES = 2').replace('8 * 1024 * 1024','200');
const href='https://example.test/towerbound/';
const digest=b=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(b)+'\0').update(b).digest('hex');
const A='<svg xmlns="http://www.w3.org/2000/svg"><rect fill="red"/></svg>';
const B=A.replace('red','blue'), C=A.replace('red','gold');
const map=Object.create(null),stores=new Map(),hits=[],listeners={};
let quota=false,offline=false;
const response=(body,type='image/svg+xml',status=200)=>new Response(body,{status,headers:{'content-type':type}});
const canonical=k=>typeof k==='string'?new URL(k,href).href:k.url;
function fakeCache(){
 const data=new Map();
 return {data,async match(k){const r=data.get(canonical(k));return r?.clone()},async put(k,r){if(quota)throw Error('quota');data.set(canonical(k),r.clone())},async keys(){return [...data.keys()].map(x=>new Request(x))},async delete(k){return data.delete(canonical(k))},async addAll(ks){for(const k of ks)await this.put(k,response('code','text/plain'))}};
}
const caches={async open(key){if(!stores.has(key))stores.set(key,fakeCache());return stores.get(key)},async keys(){return [...stores.keys()]},async delete(k){return stores.delete(k)},async match(k){for(const c of stores.values()){const a=await c.match(k);if(a)return a}}};
let bodies=new Map([['assets/a.svg',A],['assets/b.svg',B],['assets/c.svg',C],['assets/bad.svg','wrong']]);
const TestRequest=class extends Request{constructor(input,init){super(typeof input==='string'?new URL(input,href):input,init)}};
const ctx={URL,Request:TestRequest,Response,Headers,TextEncoder,Uint8Array,Number,console,Promise,crypto:crypto.webcrypto,
 self:{crypto:crypto.webcrypto,location:{origin:new URL(href).origin},registration:{scope:href},TB_MEDIA_HASHES:map,addEventListener:(k,cb)=>listeners[k]=cb,clients:{claim:async()=>{}},skipWaiting:async()=>{}},
 caches,importScripts:()=>{},fetch:async r=>{hits.push(r.url);if(offline)throw Error('offline');const k=new URL(r.url).pathname.slice('/towerbound/'.length);return bodies.has(k)?response(bodies.get(k)):response('missing','text/plain',404);}};
vm.createContext(ctx);vm.runInContext(srcShort,ctx);
const request=async (route,options={})=>{
 let value;const waits=[];listeners.fetch({request:new Request(new URL(route,href),options),respondWith:p=>value=p,waitUntil:p=>waits.push(p)});
 if(!value)return null;const res=await value;await Promise.all(waits);return res;
};
const run=async()=>{
 Object.assign(map,{'assets/a.svg':digest(A),'assets/b.svg':digest(B),'assets/c.svg':digest(C),'assets/bad.svg':digest(A),'assets/missing.svg':digest(A)});
 let install;listeners.install({waitUntil:p=>install=p});await install;
 const mediaName='towerbound-media-hash-v1', release=src.match(/const CACHE = '([^']+)'/)[1];
 assert.equal(stores.has(mediaName),false,'install never preloads media');
 const core=[...(await caches.open(release)).data.keys()];assert(core.every(k=>/\.(?:html|js|css|json)(?:\?|$)/i.test(k)||k===href),'code-only CORE');
 assert.equal(await (await request('assets/a.svg')).text(),A);assert.equal(hits.length,1);
 assert.equal(await (await request('assets/a.svg')).text(),A);assert.equal(hits.length,1,'identical repeat fetch supplied from hash cache');
 const durable=await caches.open(mediaName);
 await caches.open('towerbound-v100');await caches.open('other-cache');await caches.open('towerbound-unrelated');
 let activation;listeners.activate({waitUntil:p=>activation=p});await activation;
 assert(!stores.has('towerbound-v100'));assert(stores.has('other-cache')&&stores.has('towerbound-unrelated')&&stores.has(mediaName));
 await request('assets/a.svg');assert.equal(hits.length,1,'new release activation preserves media');
 await request('assets/a.svg?v=2');assert.equal(hits.length,2,'query identity exact');
 await request('assets/a.svg?v=2');assert.equal(hits.length,2);
 map['assets/a.svg']=digest(B);bodies.set('assets/a.svg',B);
 assert.equal(await (await request('assets/a.svg')).text(),B);assert.equal(hits.length,3,'changed hash re-fetches');
 assert.equal(await durable.keys().then(a=>a.length),2,'entry cap');
 await request('assets/a.svg');assert.equal(hits.length,3);
 await request('assets/bad.svg');await request('assets/bad.svg');assert.equal(hits.length,5,'hash mismatch is not persisted');
 const missing=await request('assets/missing.svg');assert.equal(missing.status,404);
 await request('assets/missing.svg');assert.equal(hits.length,7,'404 not cached');
 quota=true;assert.equal(await (await request('assets/b.svg')).text(),B,'cache quota never hides response');quota=false;
 await request('assets/b.svg');await request('assets/b.svg');assert.equal(hits.length,9,'cache retried after quota');
 await request('assets/c.svg');assert.equal((await durable.keys()).length,2);
 let total=0;for(const k of await durable.keys())total+=Number((await durable.match(k)).headers.get('x-tb-media-bytes'));
 assert(total<=320,'strict byte budget');
 const big='x'.repeat(175),big2='y'.repeat(175),huge='x'.repeat(201);
 map['assets/big.svg']=digest(big);bodies.set('assets/big.svg',big);
 map['assets/big2.svg']=digest(big2);bodies.set('assets/big2.svg',big2);
 map['assets/huge.svg']=digest(huge);bodies.set('assets/huge.svg',huge);
 await request('assets/big.svg');await request('assets/big2.svg');
 assert.equal((await durable.keys()).length,1,'bytes evict before reaching entry count');
 assert.equal(await (await request('assets/huge.svg')).text(),huge,'oversized response still delivered');
 assert.equal((await durable.keys()).length,1,'object maximum');
 await request('assets/c.svg');
 offline=true;assert.equal(await (await request('assets/c.svg')).text(),C,'cached art available offline');
 assert.equal((await request('assets/missing.svg')).type,'error','uncached failure is not an HTML shell');
 offline=false;
 await request('api/unknown?q=private');await request('api/unknown?q=private');
 assert.equal((await durable.keys()).length,2);
 assert.equal(await request('assets/a.svg',{headers:{range:'bytes=0-8'}}),null,'range requests not intercepted');
 assert.equal(await request('https://outside.test/assets/a.svg'),null,'external not intercepted');
 assert.equal(await request('assets/a.svg',{method:'POST'}),null);
 assert.equal(await request('assets/a.svg',{headers:{authorization:'Bearer fixture'}}),null,'authorized request bypasses cache');
 // Real shipped portrait paths, exact original and optimized files coexist.
 const manifest=fs.readFileSync(path.join(root,'media-hashes.js'),'utf8');const global={self:{}};vm.runInNewContext(manifest,global);
 for(const id of ['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman']){
  const name='assets/characters/portraits/portrait-'+id+'.webp',old=name.replace('.webp','.png');
  assert(global.self.TB_MEDIA_HASHES[name]&&global.self.TB_MEDIA_HASHES[old],id+' manifest identities');
  assert.equal(global.self.TB_MEDIA_HASHES[name],digest(fs.readFileSync(path.join(root,name))));
 }
 console.log('Roadmap 26: content-hash caching, exact query, update reuse, changed bytes, bounds, quota, failure, offline, portrait hashes passed');
};
run().catch(e=>{console.error(e);process.exitCode=1});
