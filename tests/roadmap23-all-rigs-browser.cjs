'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const{chromium,webkit}=require('playwright'),root=process.env.TOWERBOUND_REPO||process.cwd(),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{browser=await (process.env.TB_RIG_BROWSER==='webkit'?webkit:chromium).launch({headless:true,...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{}),...(process.env.TB_RIG_BROWSER==='webkit'?{}:{args:['--no-sandbox']})});const url='http://127.0.0.1:'+server.address().port;
const roster={assassin:['bleed','poison','execution'],bishop:['exorcism','healing','buffs'],dragonkin:['fire_dragon','ice_dragon','black_dragon'],destroyer:['fists','greatsword','wand_shield'],elemental:['darkness','water','earth'],duelist:['dual_swords','sword_shield','rapier'],shaman:['spirits','dark_gods','nature']};const classes=Object.keys(roster);
for(const [klass,branch,height] of (process.env.TB_RIG_SMOKE_ONLY?[...classes.map(k=>[k,roster[k][0],770])]:[...classes.map(k=>[k,'',956]),...classes.flatMap(k=>roster[k].map(b=>[k,b,956])),['assassin','bleed',770],['destroyer','greatsword',770],['bishop','exorcism',770]])){
 const page=await browser.newPage({viewport:{width:440,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'no-preference',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerBoundClassRigs&&window.TowerboundRework);
 await page.evaluate(({klass,branch})=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Ария',klass,'female');if(branch)qa.prepareSpecialization(branch,20);const c=window.TowerboundRework.state.characters[0];c.run.active=true;c.run.mapEvents[1]=null;qa.startStage(1);},{klass,branch});
 const img=page.locator('.new-hero-stage-img'),canvas=page.locator('.tb-class-rig-canvas[data-rig-gender="female"]');
 await canvas.waitFor();await page.waitForFunction(()=>document.querySelector('.new-hero-stage-img')?.classList.contains('tb-class-rig-source'));
 const src=await img.getAttribute('src');assert.ok(src.endsWith(branch?'female/specializations/'+klass+'-'+branch+'.webp':'female/'+klass+'.webp'));const shared=await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0],a=window.TowerboundCharacterArt;return{body:a.fullBody(c),portrait:a.portrait(c),fallback:a.fallback(c)}});assert.equal(shared.body,src);assert.ok(shared.portrait.endsWith('female/portrait-'+klass+'.webp'));if(branch)assert.ok(shared.fallback.endsWith('female/'+klass+'.webp'));assert.equal(await page.locator('.tb-assassin-rig-canvas').count(),0,'no duplicate dedicated male rig');
 const geometry=await canvas.boundingBox(),bounds=await img.boundingBox();console.log('rig geometry',klass,branch||'base',height,JSON.stringify({geometry,bounds,viewport:await page.evaluate(()=>({w:innerWidth,h:innerHeight,scale:visualViewport?.scale,stage:getComputedStyle(document.querySelector('.new-hero-stage-img').parentElement).transform,wrap:getComputedStyle(document.querySelector('.tb-class-rig-wrap')).cssText}))}));const opaque=await canvas.evaluate(c=>{const r=c.getBoundingClientRect(),data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let x0=c.width,y0=c.height,x1=-1,y1=-1;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(data[(y*c.width+x)*4+3]>24){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}return{x:r.x+x0/c.width*r.width,y:r.y+y0/c.height*r.height,right:r.x+(x1+1)/c.width*r.width,bottom:r.y+(y1+1)/c.height*r.height,hasPixels:x1>=0&&y1>=0}});console.log('visible opaque bounds',klass,branch||'base',JSON.stringify(opaque));assert.ok(geometry.width>20&&geometry.height>40&&geometry.width<=460&&geometry.height<=height+30&&opaque.hasPixels&&opaque.x>=-1&&opaque.y>=-1&&opaque.right<=441&&opaque.bottom<=height+1,JSON.stringify({klass,branch,height,geometry,bounds,opaque}));
 // The arena can replace the source between Playwright calls. Atomically find,
 // validate, dispatch to, and read the SAME owning image and canvas in one task.
 const attack=await (await page.waitForFunction(({klass,branch})=>{
  const expected=branch?'female/specializations/'+klass+'-'+branch+'.webp':'female/'+klass+'.webp';
  const el=Array.from(document.querySelectorAll('#tbRpg .new-hero-stage-img')).find(img=>{
   const r=img.__tbRig;return img.isConnected&&img.src.endsWith(expected)&&r&&!r.dead&&r.loaded&&r.frameReady&&r.img===img&&r.k===klass&&r.cv.isConnected&&r.stage.contains(r.cv)&&r.stage.contains(img)&&r.cv.dataset.rigGender==='female'&&img.classList.contains('tb-class-rig-source');
  });
  if(!el)return false;
  const rig=el.__tbRig,c=rig.cv,ctx=c.getContext('2d'),before=ctx.getImageData(0,0,c.width,c.height).data,t0=performance.now(),beforeClip=rig.mode;
  let observed=false;el.addEventListener('tb:combat-animation',()=>{observed=true},{once:true,capture:true});
  el.dispatchEvent(new CustomEvent('tb:combat-animation',{detail:{className:'tb-attack-'+klass}}));
  const after=ctx.getImageData(0,0,c.width,c.height).data;let changed=0,opaque=0;
  for(let i=0;i<before.length;i+=4){if(after[i+3]>24)opaque++;if(Math.max(before[i+3],after[i+3])>24&&(Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2])+Math.abs(before[i+3]-after[i+3])>12))changed++;}
  return{clip:c.dataset.clip,changed,opaque,elapsed:performance.now()-t0,beforeClip,mode:rig.mode,k:rig.k,active:rig.active||'',observed,dead:rig.dead,connected:el.isConnected&&c.isConnected,sameOwner:el.__tbRig===rig,canvasKey:c.dataset.rigKey};
 },{klass,branch})).jsonValue();
 assert.ok(attack.observed&&attack.connected&&attack.sameOwner&&!attack.dead,JSON.stringify(attack));
 console.log('attack frame pixels',klass,branch||'base',JSON.stringify(attack));assert.equal(attack.clip,'attack');assert.ok(attack.opaque>100&&attack.changed>100,'accepted attack must synchronously paint a nonblank changed mesh: '+JSON.stringify(attack));
 if(branch)await page.screenshot({path:path.join(process.env.TB_SCREENSHOT_DIR||'/tmp','roadmap23-'+klass+'-'+branch+'-'+height+'.png')});
 await page.emulateMedia({reducedMotion:'reduce'});await canvas.waitFor({state:'detached'});assert.equal(await img.evaluate(el=>el.classList.contains('tb-class-rig-source')),false);
 await page.emulateMedia({reducedMotion:'no-preference'});await canvas.waitFor();await page.waitForFunction(()=>document.querySelector('.new-hero-stage-img')?.classList.contains('tb-class-rig-source'));
 await page.evaluate(()=>window.TowerboundReworkUI.showMap());await canvas.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>window.TowerBoundClassRigs.activeCount()),0);assert.deepEqual(errors,[]);console.log(klass,branch||'base',height,'real mesh render, attack, reduced motion and arena exit');await page.close();
 }
}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
