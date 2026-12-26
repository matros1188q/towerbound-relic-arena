'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const root=path.join(__dirname,'..'),engine=process.argv[2]||'both';
const hits=[];
const srv=http.createServer((req,res)=>{
 let u;
 try{u=new URL(req.url,'http://127.0.0.1');}catch(e){res.writeHead(400);return res.end();}
 hits.push(u.pathname);
 if(u.pathname==='/'){res.writeHead(200,{'content-type':'text/html'});return res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><button id="activate">Activate</button><script src="/aaa-tower-ambience.js"></script>');}
 const f=path.join(root,u.pathname);
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end();}
 res.writeHead(200,{'content-type':f.endsWith('.mp3')?'audio/mpeg':'text/javascript','cache-control':'no-store'});fs.createReadStream(f).pipe(res);
});
const wait=async(page,fn,arg)=>page.waitForFunction(fn,arg,{timeout:15000});
async function run(browserType,name,options){
 const browser=await browserType.launch(options);const page=await browser.newPage({viewport:{width:440,height:956},isMobile:name==='webkit',hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('http://127.0.0.1:'+srv.address().port+'/');
 await page.evaluate(()=>{
  const A=window.TowerboundTowerAmbience;
  window.stats={starts:[],stops:[],fetches:[],errors:[]};
  const ctx=window.testCtx=new AudioContext(),native=ctx.createBufferSource.bind(ctx);
  ctx.createBufferSource=()=>{const source=native(),old=source.start.bind(source),stop=source.stop.bind(source);
   source.start=(...args)=>{let b=source.buffer,start=Math.round(source.loopStart*b.sampleRate),end=Math.round(source.loopEnd*b.sampleRate);const c=b.getChannelData(0);const detail={loop:source.loop,start:source.loopStart,end:source.loopEnd,args,duration:b.duration,channels:b.numberOfChannels,rate:b.sampleRate,seam:Math.abs(c[end-1]-c[start]),natural:Math.abs(c[start-1]-c[start]),sampleCount:b.length};window.stats.starts.push(detail);return old(...args);};
   source.stop=(...args)=>{window.stats.stops.push(args);return stop(...args);};return source;};
  window.player=A.createPlayer(ctx,{fetcher:(...args)=>{window.stats.fetches.push(args[0]);return fetch(...args);}});
  window.scene=(floor,screen,prefs={},voiceFactor=1,hidden=false)=>window.player.sync({floor,screen,prefs,voiceFactor,hidden});
  document.querySelector('#activate').addEventListener('click',async()=>{await ctx.resume();window.activated=ctx.state==='running';});
 });
 await page.evaluate(()=>scene(1,'characters'));assert.equal((await page.evaluate(()=>stats.fetches)).length,0);
 await page.tap('#activate');await wait(page,()=>activated===true);
 for(const [floor,id] of [[1,1],[51,2],[101,3],[151,4],[201,5]]){
  await page.evaluate(f=>scene(f,'map'),floor);await wait(page,id=>player.status().chapter===id,id);
  const st=await page.evaluate(()=>player.status());assert(st.playing&&st.sourceCount<=2&&st.cached.length<=2);
 }
 let result=await page.evaluate(()=>({status:player.status(),stats}));
 assert.equal(result.stats.fetches.length,5);assert.equal(result.stats.starts.length,5);
 for(const s of result.stats.starts){assert(s.loop&&s.channels===2&&s.start===.5&&s.end===18.5);assert(s.duration>=18.7&&s.duration<19.3);assert(Math.abs(s.seam-s.natural)<1e-6);assert(s.seam<.15);}
 const before=result.status.target;
 await page.evaluate(()=>scene(201,'battle',{},.18));
 const duck=await page.evaluate(()=>player.status());assert(duck.target<before*.1);assert.equal(duck.chapter,5);assert.equal((await page.evaluate(()=>stats.starts)).length,5);
 await page.evaluate(()=>scene(201,'map',{sound_enabled:false}));assert.equal((await page.evaluate(()=>player.status())).sourceCount,0);
 await page.evaluate(()=>scene(201,'map'));await wait(page,()=>player.status().chapter===5);
 assert.equal((await page.evaluate(()=>stats.fetches)).length,5,'cached chapter reused');
 await page.evaluate(()=>scene(201,'map',{},1,true));assert.equal((await page.evaluate(()=>player.status())).sourceCount,0);
 await page.evaluate(()=>scene(101,'map'));await wait(page,()=>player.status().chapter===3);assert.equal((await page.evaluate(()=>stats.fetches)).length,6);
 await page.evaluate(()=>scene(101,'pvp'));await wait(page,()=>player.status().sourceCount===0);
 await page.evaluate(()=>{scene(1,'map');scene(51,'map');scene(151,'map');});await wait(page,()=>player.status().chapter===4);
 assert((await page.evaluate(()=>player.status())).sourceCount<=2);
 await page.evaluate(()=>player.stop());assert.equal((await page.evaluate(()=>player.status())).sourceCount,0);
 result=await page.evaluate(()=>({status:player.status(),stats,ctx:testCtx.state}));
 assert.equal(result.ctx,'running');assert.equal(errors.length,0);
 console.log(JSON.stringify({browser:name,starts:result.stats.starts.slice(0,5),requests:result.stats.fetches,duckTarget:duck.target,mapTarget:before,muteHiddenPvpStop:true,staleTransitionBlocked:true,pageErrors:errors}));
 await browser.close();
}
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));try{
 if(engine==='both'||engine==='chromium')await run(chromium,'chromium',{...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 if(engine==='both'||engine==='webkit')await run(webkit,'webkit',{});
 }finally{srv.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
