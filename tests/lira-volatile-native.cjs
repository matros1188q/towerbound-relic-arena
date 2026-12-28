'use strict';
// Trusted actual login-field touch in an isolated signed-out mock session.
// No credentials entered and no external network. The exact existing local
// login recording is used, not generated audio or a new voice.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium,webkit}=require('playwright');
const root=process.env.TB_TEST_ROOT||path.resolve(__dirname,'..');
const {serverFor,realTouch}=require(path.join(root,'tests/visual210-p2-native.cjs'));
const shim='window.TowerboundCloud={signedIn:false,savesReady:true,configured:true,status:()=>({kind:"offline",text:"QA"}),queueSave:()=>{},flushSave:async()=>true};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';

(async()=>{const {server,url}=await serverFor(root);try{
 const kind=process.env.TB_BROWSER||'chromium',browser=await ({chromium,webkit})[kind].launch({headless:true,...(kind==='chromium'&&process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH,args:['--disable-dev-shm-usage','--no-sandbox']}: {})});
 try{const viewport={width:440,height:Number(process.env.TB_NATIVE_HEIGHT||956)},page=await browser.newPage({viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'}),requests=[],errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/\/assets\/voice\/characters\/lira-login-welcome\.mp3/.test(r.url()))requests.push(r.url())});
 await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:shim}));
 await page.addInitScript(()=>{localStorage.setItem('tb_lira_voice_enabled','1');localStorage.setItem('tb-new-player-guide-v1','1');const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='tb_lira_voice_enabled')throw new DOMException('QA full storage','QuotaExceededError');return original.call(this,key,value);};document.addEventListener('click',e=>{if(e.target?.matches('#login,#pass'))window.__fieldTrusted=e.isTrusted;},true);});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundCharacterVoice&&window.TowerboundCloud);await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));
 const login='.tb-login-gate .tb-character-login #login',pass='.tb-login-gate .tb-character-login #pass';
 const toggle=async expected=>{await page.evaluate(()=>{const panel=document.createElement('section');panel.id='qa-lira-toggle';panel.style.cssText='position:fixed;left:8px;top:8px;width:280px;height:110px;z-index:2147483647;background:#20191a;';document.body.appendChild(panel);TowerboundSpeech.mountLira(panel,'Изолированная проверка кнопки без записи.','normal','qa-no-recording','ru');});await realTouch(page,'#qa-lira-toggle [data-aaa-speech-controls] button');assert.match(await page.locator('#qa-lira-toggle button').innerText(),expected);assert.equal(await page.evaluate(()=>localStorage.getItem('tb_lira_voice_enabled')),'1','actual setItem denied');await page.evaluate(()=>{document.querySelector('#qa-lira-toggle').remove();TowerboundSpeech.cancel();});};
 await toggle(/ВКЛЮЧИТЬ ГОЛОС/);await realTouch(page,login);await page.waitForTimeout(900);const first=await page.evaluate(()=>({trusted:window.__fieldTrusted,playing:TowerboundCharacterVoice.isPlaying()}));assert.equal(first.trusted,true);assert.equal(requests.length,0,'volatile mute must prevent login request despite full storage');assert.equal(first.playing,false);
 await toggle(/ОТКЛЮЧИТЬ ГОЛОС/);await realTouch(page,pass);await page.waitForFunction(()=>TowerboundCharacterVoice.isPlaying(),null,{timeout:15000,polling:50});assert.ok(requests.length>=1);const before=requests.length;
 await toggle(/ВКЛЮЧИТЬ ГОЛОС/);await page.waitForFunction(()=>!TowerboundCharacterVoice.isPlaying(),null,{timeout:2500,polling:50});await realTouch(page,login);await page.waitForTimeout(600);assert.equal(requests.length,before);assert.deepEqual(errors,[]);
 console.log('NATIVE_LIRA_QUOTA_PREF_PASS',JSON.stringify({kind,viewport,storedStillEnabled:true,actualToggleMutedNoRequest:true,reEnabledLocalRequest:true,stoppedOnMute:true,requests:before}));await page.close();
 }finally{await browser.close();}
}finally{server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
