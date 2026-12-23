'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=path.join(__dirname,'..'),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const url='http://127.0.0.1:'+server.address().port;
  for(const [viewport,reducedMotion] of [[{width:440,height:956},'no-preference'],[{width:440,height:770},'reduce']]){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion,serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.addInitScript(()=>{
    window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');
    // Instrument audio only; game, cards, browser input, settings, and effects remain real.
    window.__audioLog=[];
    const param=()=>({value:0,setValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;},cancelScheduledValues(){}});
    class ProbeAudio{
     constructor(){this.state='running';this.destination={};this.currentTime=Date.now()/1000;window.__audioLog.push({kind:'context',stack:new Error().stack});}
     createGain(){return{gain:param(),connect(){},disconnect(){}}}
     createOscillator(){let node={type:'sine',frequency:param(),connect(){},disconnect(){},start(){window.__audioLog.push({kind:'osc',wave:node.type,finish:node.frequency.value,stack:new Error().stack});},stop(){}};return node;}
     resume(){return Promise.resolve()} suspend(){return Promise.resolve()}
    }
    Object.defineProperty(window,'AudioContext',{value:ProbeAudio,configurable:true});
   });
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundRework);
   await page.evaluate(()=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','elemental');qa.prepareSpecialization('water',20);window.TowerboundReworkUI.showMap();});
   await page.waitForTimeout(300);
   await page.evaluate(()=>document.querySelector('.tb-lira-pop:not(.is-hidden) .tb-lira-close')?.click());
   await page.locator('#tbGlobalBottomNav [data-nav-tab=account]').click();
   const effects=page.locator('input[data-setting=volume_effects]'),music=page.locator('input[data-setting=volume_music]');
   await effects.waitFor();await music.waitFor();
   const setRange=async(locator,value)=>{await locator.scrollIntoViewIfNeeded();await locator.fill(String(value));await locator.dispatchEvent('change');};
   await setRange(effects,0);await setRange(music,0);
   assert.equal(await page.evaluate(()=>window.TowerboundRework.state.account.settings.volume_effects),0);
   assert.equal(await page.evaluate(()=>window.TowerboundRework.state.account.settings.volume_music),0);
   // Normal-motion fixture uses mute; reduced-motion fixture uses audible cues independent of visuals.
   if(reducedMotion==='reduce')await setRange(effects,1);
   await page.evaluate(()=>{
    const e=window.TowerboundRework,qa=window.TowerboundBalanceQA,c=e.state.characters[0];
    c.run.active=true;c.run.mapEvents[1]=null;qa.startStage(1);
    const card=Object.values(qa.cardDatabase()).find(x=>x.branchId==='water'&&Number(x.effects.damage)>0);
    c.hand=[{...JSON.parse(JSON.stringify(card)),instanceId:'qa-water',cost:0}];c.currentEnergy=3;
    qa.setTarget(0);window.__audioLog.length=0;
   });
   const play=page.locator('#cardHand [data-card-play="0"]');await play.waitFor();await play.click();
   await page.waitForFunction(()=>window.TowerboundBalanceQA.snapshot().battle?.cardsPlayedThisTurn>=1);
   const sound=await page.evaluate(()=>window.__audioLog.filter(x=>x.kind==='osc'));
   const settings=await page.evaluate(()=>window.TowerboundRework.state.account.settings);
   console.log('audio diagnostic:',JSON.stringify({viewport,reducedMotion,settings,sound}));
   assert.equal(settings.volume_music,0);assert.equal(settings.volume_effects,reducedMotion==='reduce'?1:0);
   if(reducedMotion==='reduce'){
    assert.equal(await page.locator('#tbAnimLayer .fx-element-water').count(),0,'reduced motion suppresses decorative water FX');
    assert.ok(sound.some(x=>x.wave==='sine'&&x.finish===720),'water attack SFX still fires with reduced motion');
   }else{
    assert.equal(sound.length,0,'mute suppresses all oscillators: '+JSON.stringify(sound));
    assert.ok(await page.locator('#tbAnimLayer .fx-element-water').count()>0,'muted actual water card creates visual-only water impact');
   }
   assert.deepEqual(errors,[],'no browser errors');
   console.log(viewport,reducedMotion,'real saved controls + branch visual; independent sound and reduced motion');
   await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
