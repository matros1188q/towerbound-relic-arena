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
 const hits=[];
 const server=http.createServer((req,res)=>{
  const p=new URL(req.url,'http://127.0.0.1').pathname;
  hits.push(req.url);let body,status=200,type='text/plain';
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
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const loaded=(p)=>hits.filter(x=>x===p).length;
  const read=p=>page.evaluate(async p=>{let r=await fetch(p);return [r.status,await r.text()]},p);
  const waitPath=(p)=>page.waitForFunction(async p=>{let c=await caches.open('towerbound-media-hash-v1');return (await c.keys()).some(r=>new URL(r.url).searchParams.get('source')===p)},p);
  const cachedCount=()=>page.evaluate(async()=>{const c=await caches.open('towerbound-media-hash-v1');return (await c.keys()).length});
  const waitCached=n=>page.waitForFunction(async n=>{let c=await caches.open('towerbound-media-hash-v1');return (await c.keys()).length===n},n);
  assert.equal(hits.filter(x=>x.startsWith('/assets/')).length,0,'no image on worker installation');
  assert.deepEqual(await read('assets/a.svg'),[200,A]);await waitCached(1);
  assert.deepEqual(await read('assets/a.svg'),[200,A]);assert.equal(loaded('/assets/a.svg'),1,'warm cache hit');
  // Real image element decodes cached SVG under image destination (not only fetch()).
  const dimensions=await page.evaluate(()=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve([i.naturalWidth,i.naturalHeight]);i.onerror=reject;i.src='assets/a.svg';document.body.append(i)}));
  assert.deepEqual(dimensions,[32,32]);assert.equal(loaded('/assets/a.svg'),1);
  async function update(){
   await page.evaluate(async()=>{let r=await navigator.serviceWorker.getRegistration();await r.update()});
   await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting);
   await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();let done=new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));r.waiting.postMessage({type:'TB_SKIP_WAITING'});await done});
  }
  version++;await update();
  assert.deepEqual(await read('assets/a.svg'),[200,A]);assert.equal(loaded('/assets/a.svg'),1,'new code release retains same media');
  // Same filename changes content; new manifest generation updates hash.
  version++;hashes['assets/a.svg']=hash(B);bodies['/assets/a.svg']=B;await update();
  assert.deepEqual(await read('assets/a.svg'),[200,B]);await waitCached(2);assert.equal(loaded('/assets/a.svg'),2);
  assert.deepEqual(await read('assets/a.svg?v=2'),[200,B]);await page.waitForTimeout(300);
  assert.deepEqual(await read('assets/a.svg?v=2'),[200,B]);assert.equal(loaded('/assets/a.svg?v=2'),1);
  assert.equal(await cachedCount(),2,'FIFO count bounds');
  assert.deepEqual(await read('assets/bad.svg'),[200,'wrong']);assert.deepEqual(await read('assets/bad.svg'),[200,'wrong']);assert.equal(loaded('/assets/bad.svg'),2,'mismatched hash never persisted');
  assert.deepEqual(await read('assets/missing.svg'),[404,'missing']);assert.deepEqual(await read('assets/missing.svg'),[404,'missing']);assert.equal(loaded('/assets/missing.svg'),2);
  await read('assets/c.svg');await waitPath('/assets/c.svg');
  await context.setOffline(true);
  assert.deepEqual(await read('assets/c.svg'),[200,C]);
  assert.equal(await page.evaluate(async()=>{try{await fetch('assets/missing.svg');return false}catch(_){return true}}),true);
  await context.close();console.log(browserType.name()+': native #26 worker/media tests passed');
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
}
(async()=>{for(const t of process.env.TB_MEDIA_BROWSER==='chromium'?[chromium]:process.env.TB_MEDIA_BROWSER==='webkit'?[webkit]:[chromium,webkit])await test(t)})().catch(e=>{console.error(e);process.exit(1)});
