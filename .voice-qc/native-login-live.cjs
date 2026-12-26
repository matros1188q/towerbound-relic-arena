const {chromium}=require('playwright');const assert=require('node:assert/strict');
(async()=>{
 const pack=require('/tmp/tb-browser/node_modules/@sparticuz/chromium');
 const browser=await chromium.launch({executablePath:await pack.executablePath(),headless:true,proxy:{server:process.env.HTTPS_PROXY},args:[...pack.args,'--no-sandbox','--autoplay-policy=user-gesture-required']});
 const ctx=await browser.newContext({viewport:{width:440,height:956},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',ignoreHTTPSErrors:true});
 await ctx.addInitScript(()=>{window.__loginAudioTimes=[];document.addEventListener('timeupdate',e=>{if(e.target instanceof HTMLMediaElement&&e.target.src.includes('lira-login-welcome'))window.__loginAudioTimes.push(e.target.currentTime)},true);const base=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...args){if(this.src.includes('lira-login-welcome'))this.addEventListener('timeupdate',()=>window.__loginAudioTimes.push(this.currentTime));return base.apply(this,args)}});const page=await ctx.newPage(),errors=[],requests=[];page.on('pageerror',e=>errors.push(String(e.message)));page.on('response',r=>{if(r.url().includes('lira-login-welcome.mp3'))requests.push([r.url().split('/').at(-1),r.status()])});
 await page.goto('https://matros1188q.github.io/towerbound-relic-arena/?native-login-voice-v1726=1',{waitUntil:'domcontentloaded',timeout:65000});
 await page.waitForFunction(()=>window.TowerboundCharacterVoiceManifest?.lines?.['lira:login-welcome'],null,{timeout:65000});
 const login=page.locator('.tb-login-gate #login'),pass=page.locator('.tb-login-gate #pass');
 await login.waitFor({state:'visible',timeout:45000});assert.equal(await page.evaluate(()=>window.TowerboundCharacterVoice.isPlaying()),false);await login.tap();
 await page.waitForFunction(()=>window.TowerboundCharacterVoice.isPlaying(),null,{timeout:15000});
 console.log('FIRST LOGIN TAP: greeting playing',requests);
 await page.waitForFunction(()=>!window.TowerboundCharacterVoice.isPlaying(),null,{timeout:16000});
 await pass.tap();await page.waitForTimeout(1000);assert.equal(await page.evaluate(()=>window.TowerboundCharacterVoice.isPlaying()),false);
 const played=await page.evaluate(()=>Math.max(0,...window.__loginAudioTimes));console.log('SAME LOGIN PASSWORD TAP: no repeat',requests,'PLAYED SEC',played,'PAGE ERRORS',errors);assert(played>=7);
 assert.equal(requests.filter(x=>x[1]===200||x[1]===206||x[1]===304).length,1);assert.equal(errors.length,0);
 await browser.close();
})().catch(err=>{console.error(err);process.exit(1);});
