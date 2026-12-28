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
    window.__audioLog=[];
    const bufStart=AudioBufferSourceNode.prototype.start,oscStart=OscillatorNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
     const result=bufStart.apply(this,args);const b=this.buffer,api=window.TowerboundGameplaySfx;let id=null,peak=0;
     if(b){const x=b.getChannelData(0);for(let i=0;i<x.length;i++)peak=Math.max(peak,Math.abs(x[i]));const expected=api?.decoded('attack-elemental')?.[0];if(expected&&expected.length===x.length){let same=true;for(let i=0;i<x.length;i+=Math.max(1,Math.floor(x.length/17)))if(Math.abs(expected[i]-x[i])>1e-6)same=false;if(same)id='attack-elemental';}}
     window.__audioLog.push({kind:'buffer',id,peak,length:b?.length,state:this.context.state});return result;
    };
    OscillatorNode.prototype.start=function(...args){const result=oscStart.apply(this,args);window.__audioLog.push({kind:'osc',wave:this.type,state:this.context.state});return result;};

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
    c.hand=[{...JSON.parse(JSON.stringify(card)),instanceId:'qa-water'}];c.currentEnergy=3;
    qa.setTarget(0);window.__audioLog.length=0;
   });
   await page.evaluate(()=>{window.__fxReport={casts:[],impact:[]};const report=window.__fxReport,deadline=performance.now()+8000;
    const sample=()=>{const trail=document.querySelector('.tb-rear-cast-effect'),cs=trail&&getComputedStyle(trail),r=trail?.getBoundingClientRect();if(trail&&r.width>5&&r.height>2&&Number(cs.opacity)>.12&&cs.backgroundImage!=='none'&&report.casts.length<30)report.casts.push({color:trail.style.getPropertyValue('--rear-cast-color'),width:r.width,opacity:cs.opacity});for(const hit of document.querySelectorAll('.tb-cine-ring,.tb-cine-critical,.tb-cine-class-mark')){const hr=hit.getBoundingClientRect(),hs=getComputedStyle(hit);if(hr.width>2&&hr.height>2&&Number(hs.opacity)>.05&&report.impact.length<30)report.impact.push({kind:hit.className,color:hit.style.getPropertyValue('--cine-color')});}if(performance.now()<deadline)requestAnimationFrame(sample);};requestAnimationFrame(sample);});
   const play=page.locator('#cardHand [data-card-play="0"]');await play.waitFor();const before=await page.evaluate(()=>window.TowerboundBalanceQA.snapshot().battle.cardsPlayedThisTurn);const point=await play.evaluate(el=>{const r=el.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.46;return{x,y,hit:el.contains(document.elementFromPoint(x,y))};});assert(point.hit,'actual card touch target');await page.touchscreen.tap(point.x,point.y);
   await page.waitForFunction(n=>window.TowerboundBalanceQA.snapshot().battle?.cardsPlayedThisTurn>n,before,{timeout:8000,polling:100});
   if(reducedMotion==='no-preference')await page.waitForFunction(()=>window.__fxReport.casts.length>0&&window.__fxReport.impact.length>0,null,{timeout:8000,polling:100});
   else await page.waitForFunction(()=>window.__audioLog.some(x=>x.id==='attack-elemental'&&x.peak>.1),null,{timeout:8000,polling:100});
   const {sound,fx,settings}=await page.evaluate(()=>({sound:window.__audioLog,fx:window.__fxReport,settings:window.TowerboundRework.state.account.settings}));
   console.log('current native audio/visual',JSON.stringify({viewport,reducedMotion,settings,sound,fx}));
   assert.equal(settings.volume_music,0);assert.equal(settings.volume_effects,reducedMotion==='reduce'?1:0);
   if(reducedMotion==='reduce'){
    assert.equal(fx.casts.length,0,'reduced motion suppresses decorative rear spell trails');assert.equal(fx.impact.length,0,'reduced motion suppresses decorative cinema impact');
    assert.ok(sound.some(x=>x.id==='attack-elemental'&&x.state==='running'&&x.peak>.1),'actual original elemental PCM is started with reduced motion');
   }else{
    assert.equal(sound.length,0,'mute suppresses real native sound sources');assert.ok(fx.casts.some(x=>x.color==='#30c8de'),'muted water spell has painted water trail');assert.ok(fx.impact.length>0,'accepted attack still paints current hit or class glyph');
   }
   assert.deepEqual(errors,[],'no browser errors');
   console.log(viewport,reducedMotion,'real saved controls + branch visual; independent sound and reduced motion');
   await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
