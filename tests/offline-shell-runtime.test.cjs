'use strict';
// Native Chromium with the real release worker/cache: no production saves,
// no remote requests, and a real server transport outage.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),types={'.js':'application/javascript','.css':'text/css','.json':'application/json','.html':'text/html'};
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
(async()=>{
 let mode='online',failures=0;
 const server=http.createServer((req,res)=>{
  const requested=new URL(req.url,'http://127.0.0.1'),pathname=decodeURIComponent(requested.pathname);
  if(mode==='offline'){failures++;req.socket.destroy();return;}
  if(mode==='503'){res.writeHead(503,{'Content-Type':'text/plain'}).end('unavailable');return;}
  if(pathname==='/audit-gate.html'){res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><title>Offline shell fixture</title>');return;}
  const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(b));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const context=await browser.newContext({serviceWorkers:'allow'}),page=await context.newPage();
  await page.goto(origin+'/audit-gate.html');
  await page.evaluate(async()=>{await navigator.serviceWorker.register('./service-worker.js',{updateViaCache:'none'});await navigator.serviceWorker.ready;});
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:30000});
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),refs=[...new Set([...html.matchAll(/(?:src|href)=["'](\.\/[^"']+\.(?:js|css)\?v=[^"']+)["']/g)].map(x=>x[1]))];
  const cached=await page.evaluate(async()=>{const name=(await caches.keys()).find(k=>/^towerbound-v\d+$/.test(k));return (await (await caches.open(name)).keys()).map(r=>r.url);});
  assert.equal(refs.filter(x=>!cached.includes(new URL(x,origin+'/').href)).length,0,'every exact versioned code/style request cached on first install');
  const read=route=>page.evaluate(async route=>{try{const r=await fetch(route),b=await r.arrayBuffer();return [r.status,[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('')];}catch(_){return null;}},route);
  mode='offline';
  for(const name of ['alert-badges.js','combat-reference-layout.css','rebirth.css','tower-planning.css','towerbound-chat.js','wayfinder.css','tome-shop.css','tome-shop.js']){
   const route=refs.find(x=>x.startsWith('./'+name+'?'));assert.ok(route,name);
   assert.deepEqual(await read(route),[200,hash(fs.readFileSync(path.join(root,name)))],name+' offline bytes');
  }
  assert.deepEqual(await read('./index.html?not-prewarmed=1'),[200,hash(Buffer.from(html))],'new navigation query falls back to release shell');
  assert.equal(await read('./combat-reference-layout.css?v=not-cached'),null,'code must not substitute a different query/release');
  assert.ok(failures>=8,'actual server network outage was exercised');
  mode='503';assert.deepEqual(await read('./index.html?not-prewarmed=2'),[200,hash(Buffer.from(html))],'transient server failure uses cached shell');
  const known=refs.find(x=>x.startsWith('./alert-badges.js?'));assert.deepEqual(await read(known),[200,hash(fs.readFileSync(path.join(root,'alert-badges.js')))]);
  assert.equal((await read('./combat-reference-layout.css?v=not-cached'))[0],503,'uncached error must not masquerade as valid app code');
  await context.close();console.log('Native first-install exact shell, eight offline byte hashes, navigation fallback, query isolation and 503 recovery passed');
 }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
