'use strict';
// Native CacheStorage/ServiceWorker fixture; no real user data, account or network.
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{chromium,webkit}=require('playwright');
const root=process.cwd(), original=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
const svg=color=>'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="'+color+'"/></svg>';
const A=svg('red'),B=svg('blue'),C=svg('gold');
const hash=b=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(b)+'\0').update(b).digest('hex');
async function test(browserType){
 let version=99901,bodies={'/assets/a.svg':A,'/assets/b.svg':B,'/assets/c.svg':C,'/assets/bad.svg':'wrong'},
 hashes={'assets/a.svg':hash(A),'assets/b.svg':hash(B),'assets/c.svg':hash(C),'assets/bad.svg':hash(A),'assets/missing.svg':hash(A)};
 const hits=[],transportFailures=[];
 let assetTransportDown=false;
 const server=http.createServer((req,res)=>{
  const p=new URL(req.url,'http://127.0.0.1').pathname;
  hits.push(req.url);
  // A real transport outage, not an HTTP 404/503 and not merely page-side
  // offline emulation: Chromium's worker-origin fetch can bypass the latter.
  if(assetTransportDown&&p.startsWith('/assets/')){
   transportFailures.push(req.url);req.socket.destroy();return;
  }
  let body,status=200,type='text/plain';
  if(p==='/'||p==='/index.html'){type='text/html';body='<!doctype html><meta charset="utf-8"><title>SW fixture</title><body>Fixture</body>';}
  else if(p==='/service-worker.js'){type='application/javascript';body=original.replace(/const CACHE = 'towerbound-v\d+';/,"const CACHE = 'towerbound-v"+version+"';").replace(/const SHELL = \[[\s\S]*?\];/,"const SHELL = ['./','./index.html'];").replace('MAX_MEDIA_ENTRIES = 300','MAX_MEDIA_ENTRIES = 2').replace('64 * 1024 * 1024','4096');}
  else if(p==='/media-hashes.js'){type='application/javascript';body='self.TB_MEDIA_HASHES = '+JSON.stringify(hashes)+';';}
  else if(Object.hasOwn(bodies,p)){type='image/svg+xml';body=bodies[p];}
  else{type='text/plain';status=404;body='missing';}
  res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','Content-Length':Buffer.byteLength(body)});res.end(body);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
 let browser;
 try{
  browser=await browserType.launch(browserType===chromium&&process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{});const context=await browser.newContext({viewport:{width:440,height:956},deviceScaleFactor:3,serviceWorkers:'allow'}),page=await context.newPage();
  await page.goto(url);await page.evaluate(async()=>{await navigator.serviceWorker.register('./service-worker.js',{updateViaCache:'none'});await navigator.serviceWorker.ready;});
  // Do not poll an async predicate via page.waitForFunction: the Promise
  // itself can be treated as truthy before its boolean result is available.
  async function poll(label, predicate, timeout=15000){
   const until=Date.now()+timeout;
   while(Date.now()<until){if(await predicate())return;await new Promise(r=>setTimeout(r,50));}
   throw Error('Timed out waiting for '+label);
  }
  await poll('initial active controller',()=>page.evaluate(async()=>{
   const r=await navigator.serviceWorker.getRegistration(),c=navigator.serviceWorker.controller;
   return !!c&&r?.active===c&&c.state==='activated';
  }));
  const loaded=(p)=>hits.filter(x=>x===p).length;
  const read=p=>page.evaluate(async p=>{let r=await fetch(p);return [r.status,await r.text()]},p);
  const waitPath=(p)=>poll('cached '+p,()=>page.evaluate(async p=>{let c=await caches.open('towerbound-media-hash-v1');return (await c.keys()).some(r=>new URL(r.url).searchParams.get('source')===p)},p));
  const cachedCount=()=>page.evaluate(async()=>{const c=await caches.open('towerbound-media-hash-v1');return (await c.keys()).length});
  const waitCached=n=>poll('media cache count '+n,()=>page.evaluate(async n=>{let c=await caches.open('towerbound-media-hash-v1');return (await c.keys()).length===n},n));
  assert.equal(hits.filter(x=>x.startsWith('/assets/')).length,0,'no image on worker installation');
  assert.deepEqual(await read('assets/a.svg'),[200,A]);await waitCached(1);
  assert.deepEqual(await read('assets/a.svg'),[200,A]);assert.equal(loaded('/assets/a.svg'),1,'warm cache hit');
  // Real image element decodes cached SVG under image destination (not only fetch()).
  const dimensions=await page.evaluate(()=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve([i.naturalWidth,i.naturalHeight]);i.onerror=reject;i.src='assets/a.svg';document.body.append(i)}));
  assert.deepEqual(dimensions,[32,32]);assert.equal(loaded('/assets/a.svg'),1);
  async function update(){
   // Await the actual newly installed waiting worker. update() resolves when
   // the update job starts/completes, not necessarily when install waitUntil
   // finishes. Hold its object reference and activate through the real
   // production message, not an injected skipWaiting or forced page reload.
   await page.evaluate(async()=>{
    const r=await navigator.serviceWorker.getRegistration(),old=navigator.serviceWorker.controller;
    if(!r||!old||r.active!==old||old.state!=='activated')throw Error('Missing prior active controller');
    async function waitFor(label,predicate){
     const until=Date.now()+15000;
     while(Date.now()<until){const result=await predicate();if(result)return result;await new Promise(resolve=>setTimeout(resolve,50));}
     throw Error('Timed out waiting for '+label+': installing='+r.installing?.state+', waiting='+r.waiting?.state+', active='+r.active?.state+', controller='+navigator.serviceWorker.controller?.state);
    }
    await r.update();
    const waiting=await waitFor('new installed waiting worker',()=>r.waiting!==old&&r.waiting?.state==='installed'?r.waiting:null);
    if(navigator.serviceWorker.controller!==old)throw Error('Controller changed without explicit activation');
    let changed=false;
    const onChange=()=>{changed=true;};
    navigator.serviceWorker.addEventListener('controllerchange',onChange);
    try{
     waiting.postMessage({type:'TB_SKIP_WAITING'});
     await waitFor('new active controlling worker',()=>changed&&navigator.serviceWorker.controller===waiting&&r.active===waiting&&waiting.state==='activated');
    }finally{navigator.serviceWorker.removeEventListener('controllerchange',onChange);}
   });
   await poll('new release cache and prior release cleanup',()=>page.evaluate(async v=>{
    const keys=await caches.keys();
    return keys.includes('towerbound-v'+v)&&!keys.includes('towerbound-v'+(v-1))&&keys.includes('towerbound-media-hash-v1');
   },version));
  }
  version++;await update();
  assert.deepEqual(await read('assets/a.svg'),[200,A]);assert.equal(loaded('/assets/a.svg'),1,'new code release retains same media');
  // Same filename changes content; new manifest generation updates hash.
  version++;hashes['assets/a.svg']=hash(B);bodies['/assets/a.svg']=B;await update();
  assert.deepEqual(await read('assets/a.svg'),[200,B]);await waitCached(2);assert.equal(loaded('/assets/a.svg'),2);
  assert.deepEqual(await read('assets/a.svg?v=2'),[200,B]);await waitPath('/assets/a.svg?v=2');
  assert.deepEqual(await read('assets/a.svg?v=2'),[200,B]);assert.equal(loaded('/assets/a.svg?v=2'),1);
  assert.equal(await cachedCount(),2,'FIFO count bounds');
  assert.deepEqual(await read('assets/bad.svg'),[200,'wrong']);assert.deepEqual(await read('assets/bad.svg'),[200,'wrong']);assert.equal(loaded('/assets/bad.svg'),2,'mismatched hash never persisted');
  assert.deepEqual(await read('assets/missing.svg'),[404,'missing']);assert.deepEqual(await read('assets/missing.svg'),[404,'missing']);assert.equal(loaded('/assets/missing.svg'),2);
  await read('assets/c.svg');await waitPath('/assets/c.svg');
  const absentFromCaches=()=>page.evaluate(async()=>{
   for(const name of await caches.keys()){
    const cache=await caches.open(name);
    if((await cache.keys()).some(r=>{
     const u=new URL(r.url);
     return u.pathname==='/assets/missing.svg'||u.searchParams.get('source')==='/assets/missing.svg';
    }))return false;
   }
   return true;
  });
  assert(await absentFromCaches(),'404 asset not persisted in ANY cache');
  const cachedRequestCount=loaded('/assets/c.svg');
  // Simulate the origin disappearing for *all* image requests, including
  // service-worker network requests. Keep the existing worker/controller and
  // CacheStorage alive. A cache miss must encounter a socket-level failure.
  assetTransportDown=true;
  assert.deepEqual(await read('assets/c.svg'),[200,C]);
  assert.equal(loaded('/assets/c.svg'),cachedRequestCount,'cached image served entirely offline by the existing worker');
  assert.equal(await page.evaluate(async()=>{try{await fetch('assets/missing.svg');return false}catch(_){return true}}),true,'uncached image rejects during transport outage');
  assert(transportFailures.includes('/assets/missing.svg'),'service worker cache miss reached the actual failed transport');
  assert(!transportFailures.includes('/assets/c.svg'),'cached image never touched failed transport');
  assert(await absentFromCaches(),'offline miss not persisted in ANY cache');
  // Also retain platform offline emulation, after proving the gate was
  // actually reached. The gate remains active for worker-origin fetches.
  // WebKit's Playwright offline emulation can reject page fetches before the
  // service worker runs. The socket-outage checks above already exercise both
  // native browser workers with a real failed network, without DevTools bypass.
  // Keep the duplicate context-offline assertion where Chromium dispatches it.
  if(browserType===chromium){await context.setOffline(true);
   assert.deepEqual(await read('assets/c.svg'),[200,C]);
   assert.equal(await page.evaluate(async()=>{try{await fetch('assets/missing.svg');return false}catch(_){return true}}),true,'uncached image rejects while context is offline');}
  await context.close();console.log(browserType.name()+': native #26 worker/media tests passed');
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
}
(async()=>{for(const t of process.env.TB_MEDIA_BROWSER==='chromium'?[chromium]:process.env.TB_MEDIA_BROWSER==='webkit'?[webkit]:[chromium,webkit])await test(t)})().catch(e=>{console.error(e);process.exit(1)});
