'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require('node:path').join(__dirname,'../service-worker.js'),'utf8');
const base='https://example.test/towerbound/';const listeners={};const entries=new Map();let status=200,networkFails=false,puts=0,body='new code',cacheQuota=false;
const key=r=>typeof r==='string'?new URL(r,base).href:r.url;
const exactCache={async match(r){return entries.get(key(r))?.clone()},async put(r,res){if(cacheQuota)throw Error('quota');puts++;entries.set(key(r),res.clone())}};
const cache={open:async()=>exactCache,match:async r=>exactCache.match(r)};
const self={registration:{scope:base},location:{origin:new URL(base).origin},TB_MEDIA_HASHES:{},addEventListener:(n,fn)=>listeners[n]=fn};
const context=vm.createContext({self,caches:cache,importScripts:()=>{},URL,Request,Response,console,fetch:async()=>{if(networkFails)throw Error('network');return new Response(body,{status})}});
vm.runInContext(src,context);
const original='rpg-rework-ui.js?v=1765';const uncached='rpg-rework-ui.js?v=9999';
entries.set(key(original),new Response('known good JS',{status:200}));entries.set(key('./index.html'),new Response('known good HTML',{status:200}));
function request(route,nav=false){let promise;const req=new Request(new URL(route,base));if(nav)Object.defineProperty(req,'mode',{value:'navigate'});listeners.fetch({request:req,respondWith:p=>promise=p,waitUntil:()=>{}});return promise}
(async()=>{
 for(const transient of [408,425,429,500,502,503,504]){
  status=transient;body='temporary GitHub failure';const cached=await request(original);assert.equal(cached.status,200,`transient ${transient} uses known good exact script`);assert.equal(await cached.text(),'known good JS');const nav=await request('./?v=1765',true);assert.equal(nav.status,200);assert.equal(await nav.text(),'known good HTML');const absent=await request(uncached);assert.equal(absent.status,transient,'never substitute old executable for another query version');
 }
 assert.equal(puts,0,'temporary failures are never cached');status=404;body='not found';assert.equal((await request(original)).status,404,'real 404 is not hidden');
 networkFails=true;assert.equal(await (await request(original)).text(),'known good JS');assert.equal(await (await request('./?v=1765',true)).text(),'known good HTML');assert.equal((await request(uncached)).type,'error');
 networkFails=false;status=200;body='new code';assert.equal(await (await request(original)).text(),'new code');assert.equal(puts,1);cacheQuota=true;body='later code';assert.equal(await (await request(original)).text(),'later code','cache quota cannot hide a valid response');
 console.log('Shell recovery: 7 transient HTTP statuses, exact-version fallback, offline navigation, 404, fresh code and quota passed');
})().catch(err=>{console.error(err);process.exitCode=1});
