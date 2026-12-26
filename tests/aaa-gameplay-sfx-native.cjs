/* Real browser contract. Run: npm i --no-save playwright; npx playwright install --with-deps chromium webkit; node tests/aaa-gameplay-sfx-native.cjs
   CHROMIUM_EXECUTABLE and BROWSERS=chromium/webkit optional for local environment. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require('playwright');
const root=path.join(__dirname,'..'),sources=[...Array.from({length:4},(_,i)=>'assets/audio/gameplay/pcm-'+(i+1)+'.js'),'aaa-gameplay-sfx.js'].map(x=>fs.readFileSync(path.join(root,x),'utf8'));
(async()=>{
 for(const browserName of (process.env.BROWSERS||'chromium,webkit').split(',')){
  const opts={headless:true};if(browserName==='chromium'&&process.env.CHROMIUM_EXECUTABLE){opts.executablePath=process.env.CHROMIUM_EXECUTABLE;opts.args=['--no-sandbox','--disable-dev-shm-usage'];}
  const browser=await pw[browserName].launch(opts);
  try{for(const viewport of [{width:440,height:956},{width:375,height:812}]){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.setContent('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><button id="sfx-probe" style="width:160px;height:60px">Sound check</button>');
   for(const content of sources)await page.addScriptTag({content});
   // Verify every packed waveform uses real AudioBuffers, and a real offline
   // AudioContext renders the samples actually copied by production code.
   const offline=await page.evaluate(async()=>{
    const api=window.TowerboundGameplaySfx;let pass=0,maxPeak=0,minPeak=1;
    for(const id of Object.keys(api.manifest)){
     const pcm=api.decoded(id),ctx=new OfflineAudioContext(2,pcm[0].length,api.sampleRate);
     const buffer=ctx.createBuffer(2,pcm[0].length,api.sampleRate);
     buffer.copyToChannel(pcm[0],0);buffer.copyToChannel(pcm[1],1);
     const src=ctx.createBufferSource();src.buffer=buffer;src.connect(ctx.destination);src.start();
     const out=await ctx.startRendering();let peak=0;for(let i=0;i<out.length;i++)peak=Math.max(peak,Math.abs(out.getChannelData(0)[i]),Math.abs(out.getChannelData(1)[i]));
     if(!(peak>.15&&peak<.85)||Math.abs(out.length-pcm[0].length)>1)throw Error('Incorrect native PCM '+id+' '+peak);
     pass++;minPeak=Math.min(minPeak,peak);maxPeak=Math.max(maxPeak,peak);
    }
    return {pass,minPeak,maxPeak,packed:Object.keys(window.TowerboundGameplayPcm).length};
   });
   assert.equal(offline.pass,29);assert.equal(offline.packed,29);
   await page.evaluate(()=>{
    document.querySelector('#sfx-probe').addEventListener('click',async event=>{
     try{
      const ctx=new (window.AudioContext||window.webkitAudioContext)(),g=ctx.createGain(),an=ctx.createAnalyser();
      g.connect(an);an.connect(ctx.destination);await ctx.resume();
      const api=window.TowerboundGameplaySfx;
      const accepted=api.play(ctx,g,'hurt',{hero:{classId:'assassin',gender:'female'}});
      await new Promise(resolve=>setTimeout(resolve,65));
      const data=new Float32Array(an.fftSize);an.getFloatTimeDomainData(data);
      let peak=0;for(const x of data)peak=Math.max(peak,Math.abs(x));
      window.report={trusted:event.isTrusted,state:ctx.state,accepted,active:api.status(ctx).active,cached:api.status(ctx).cached,peak};
      api.sync(ctx,{muted:true});window.report.muted=api.status(ctx).active;await ctx.close();
     }catch(e){window.report={error:String(e)}}
    },{once:true});
   });
   await page.tap('#sfx-probe');await page.waitForFunction(()=>window.report?.muted===0||window.report?.error,null,{timeout:10000});
   const realtime=await page.evaluate(()=>window.report);
   assert.equal(realtime.error,undefined);assert.equal(realtime.trusted,true);assert.equal(realtime.state,'running');assert.equal(realtime.accepted,true);assert.equal(realtime.cached,1);assert.equal(realtime.muted,0);assert.ok(realtime.peak>.001,JSON.stringify(realtime));assert.deepEqual(errors,[]);
   console.log(JSON.stringify({browser:browserName,viewport,offline,realtime}));
   await page.close();
  }}finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
