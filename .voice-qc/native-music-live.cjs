const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--autoplay-policy=user-gesture-required']});
 const ctx=await browser.newContext({viewport:{width:440,height:956},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 const page=await ctx.newPage(),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(String(e.message)));page.on('response',r=>{if(r.url().includes('/assets/music/'))requests.push([r.url().split('/').at(-1),r.status()]);});
 await page.goto('https://matros1188q.github.io/towerbound-relic-arena/?native-music-v1725=1',{waitUntil:'domcontentloaded',timeout:65000});
 await page.waitForFunction(()=>!!window.TowerboundAdaptiveScore&&!!window.TowerboundGameAudio,null,{timeout:65000});
 assert.equal(await page.evaluate(()=>Object.keys(window.TowerboundAdaptiveScore.TRACKS).length),10);
 const login=page.locator('.tb-login-gate #login');
 await login.waitFor({state:'visible',timeout:45000});await login.tap();
 await page.waitForFunction(()=>window.TowerboundGameAudio.score()?.playing&&window.TowerboundGameAudio.score()?.mode==='arrival',null,{timeout:30000});
 console.log('ACTUAL LOGIN',await page.evaluate(()=>window.TowerboundGameAudio.score()),requests);
 // Independently play through each real track using live game's actual decoder
 // and audio graph in an isolated browser. No game state, credentials or purchases.
 const result=await page.evaluate(async()=>{
  const C=window.AudioContext||window.webkitAudioContext,ctx=new C();await ctx.resume();
  const p=window.TowerboundAdaptiveScore.createPlayer(ctx);
  const out=[];
  for(const mode of ['map','hero','shop','community','progress','mob-a','mob-b','elite','boss']){
   p.sync({mode,prefs:{music_enabled:true,volume_master:.3,volume_music:.7}});
   const deadline=Date.now()+15000;
   while(Date.now()<deadline&&(p.status().mode!==mode||!p.status().playing))await new Promise(r=>setTimeout(r,70));
   out.push(p.status());if(p.status().mode!==mode||!p.status().playing)break;
  }
  p.sync({mode:'boss',prefs:{music_enabled:false}});out.push({muted:!p.status().playing});p.close();await ctx.close();return out;
 });
 console.log('LIVE DECODER',JSON.stringify(result));console.log('REQUESTS',JSON.stringify(requests));console.log('PAGE ERRORS',JSON.stringify(errors));
 assert.equal(result.length,10);assert(result.slice(0,9).every(x=>x.playing));assert(result.at(-1).muted);
 assert(requests.every(x=>x[1]===200||x[1]===304));
 await browser.close();
})().catch(err=>{console.error(err);process.exitCode=1;});
