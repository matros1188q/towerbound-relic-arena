'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(process.env.TB_ROOT||path.join(__dirname,'..')),out=path.resolve(process.env.TB_HOME_LIGHT_SCREENSHOTS||path.join(root,'artifacts/polish50-home-light'));
const audit=process.env.TB_HOME_LIGHT_AUDIT==='1';
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.woff2':'font/woff2'};
const stub='window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-home-light-qa"}},queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const floating=new Set([140,148,149,154,156,158]);
const grounded=id=>!(id<100&&id%20===11)&&!floating.has(id);
// Independent expected dominant hues for the actual fireplace and crystal cells.
const expectedHue={5:'255, 180, 92',16:'179, 125, 255',25:'255, 173, 105',36:'101, 214, 124',45:'178, 104, 255',56:'171, 98, 255',65:'255, 174, 83',76:'239, 82, 98',85:'85, 157, 255',96:'101, 155, 255'};
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b)});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});
 try {
  async function setup(width,height,lang='ru'){
   const page=await browser.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<600,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:stub}));
   await page.addInitScript(lang=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1',lang)},lang);
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TBHearth&&window.TBHearthRoomArt);
   await page.evaluate(()=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('QA Hero','bishop');const E=qa.engine(),c=E.state.characters[0];c.progress.highestEver=250;});
   return {page,errors,house:page.locator('tb-hearth')};
  }
  async function alphaAtlas(page){
   return await page.evaluate(async()=>{
    const result=[];
    for(let atlas=0;atlas<8;atlas++){
     const im=new Image();im.src=atlas?'decor-'+atlas+'.webp':'decor.webp';await im.decode();
     if(im.naturalWidth%5||im.naturalHeight%4)throw Error('atlas not a 5x4 grid');
     const w=im.naturalWidth/5,h=im.naturalHeight/4,c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);
     for(let id=0;id<20;id++){
      const data=ctx.getImageData(id%5*w,Math.floor(id/5)*h,w,h).data;
      let bottom=-1;
      for(let y=h-1;y>=0;y--){let n=0;for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>=128)n++;if(n>=Math.max(4,Math.round(w*.025))){bottom=y;break;}}
      if(bottom<0)throw Error('empty sprite '+(atlas*20+id));
      let lo=w,hi=-1;for(let y=Math.max(0,bottom-Math.round(h*.06));y<=bottom;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>=128){lo=Math.min(lo,x);hi=Math.max(hi,x);}
      result.push([+(100*(bottom+1)/h).toFixed(2),+(100*(lo+hi+1)/(2*w)).toFixed(2),+(100*(hi-lo+1)/w).toFixed(2)]);
     }
    }
    return result;
   });
  }
  const p=await setup(375,812),contacts=await alphaAtlas(p.page);assert.equal(contacts.length,160);console.log('CONTACT_ATLAS '+JSON.stringify(contacts));
  if(!audit){const source=fs.readFileSync(path.join(root,'hearth.js'),'utf8'),table=source.match(/const furnitureContacts=(\[[\s\S]*?\n\]);/);assert(table,'render-only contact table present');assert.deepEqual(JSON.parse(table[1]),contacts,'all 160 unmodified atlas contacts independently measured in Chromium');}
  let defects=0,denCrop=0,total=0;
  async function roomFixture(p,rank,room,width,track=true){
   const {page,house}=p,base=rank*20,picks=[base+5,base+2,base+16],isDen=room===5,fixture=isDen?[]:[[picks[0],room,24,65],[picks[1],room,76,65],[picks[2],room,50,84]];
   const before=await page.evaluate(async({rank,room,picks,fixture})=>{
    const E=window.TowerboundBalanceQA.engine(),s=E.state,c=s.characters[0];
    c.progress.highestEver=250;c.homeJournal1={den:picks};
    s.account.hearth1={rank,items:fixture,residents:[{id:c.id,room:room===5?0:room,task:-1}]};
    s.account.refugeDecor1=[];
    const art=await window.TBHearthRoomArt.ensure(rank,room);if(!art)throw Error('room art not decoded '+rank+':'+room);
    window.TowerboundReworkUI.openProfileTab('account');window.TowerboundReworkUI.openProfileTab('account-refuge');
    return JSON.parse(JSON.stringify({rank:window.TBHearth.model(s).rank,items:s.account.hearth1.items,score:window.TBHearth.model(s).score,home:s.account.hearth1,den:c.homeJournal1,owned:s.account.refugeDecor1}));
   },{rank,room,picks,fixture});
   assert.equal(before.rank,rank);await house.waitFor();const desired=rank+':'+room;
   if(await house.locator('.hh-den-scene').count())await house.locator('[data-house="inside-return"]').click();
   await house.locator('[data-house="plan"]').click();await house.locator('[data-hh-room="'+(isDen?'den':room)+'"]').click();
   await page.waitForFunction(desired=>document.querySelector('tb-hearth .hh-stage')?.dataset.hhRankArt===desired,desired);
   if(!isDen){const z=house.locator('[data-house="zoom0"]');if(await z.count())await z.click();}
   const stage=house.locator('.hh-stage');await stage.scrollIntoViewIfNeeded();
   const metrics=await page.evaluate(({isDen,picks,contacts})=>{
    const stage=document.querySelector('tb-hearth .hh-stage'),b=stage.getBoundingClientRect();
    const objects=[...stage.querySelectorAll(isDen?'.hh-display':'.hh-object')];
    return {art:stage.dataset.hhRankArt,stage:[b.width,b.height],objects:objects.map((el,i)=>{
      const id=isDen?picks[i]:Number(el.dataset.house.slice(1)),sprite=el.querySelector('i'),r=sprite.getBoundingClientRect(),at=b.top+parseFloat(el.style.top)*b.height/100;
      const bottom=r.top+contacts[id][0]*r.height/100,style=getComputedStyle(el),light=el.classList.contains('hh-light')||el.dataset.hhEmitter==='true'?getComputedStyle(el,'::after').backgroundImage:null;const [rank,room]=stage.dataset.hhRankArt.split(':').map(Number),art=window.TBHearthRoomArt.get(rank,room),front=window.TBHearthRoomArt.floorBand(art,parseFloat(el.style.left))[1],floorFront=b.top+front*b.height/100;
      return {id,anchor:+at.toFixed(2),contact:+bottom.toFixed(2),delta:+(bottom-at).toFixed(2),crop:+Math.max(0,bottom-b.bottom).toFixed(2),floorOverhang:+Math.max(0,bottom-floorFront).toFixed(2),height:+r.height.toFixed(2),light,shadow:getComputedStyle(el,'::before').backgroundImage,transform:style.transform};
    })};
   },{isDen,picks,contacts});
   assert.equal(metrics.art,desired);assert.equal(metrics.objects.length,3);assert(metrics.objects.every(x=>x.height>0));
   for(const o of metrics.objects)if(grounded(o.id)){
    if(Math.abs(o.delta)>2.0)defects++;if(isDen&&o.floorOverhang>2)denCrop++;if(track)total++;
    if(!audit){assert(Math.abs(o.delta)<=1.25,'contact exactly at original visual floor anchor '+JSON.stringify({desired,o}));assert(o.crop<=1.25&&o.floorOverhang<=1.25,'grounded furniture not clipped and within authored floor '+JSON.stringify({desired,o}));assert(o.shadow!=='none','soft contact shadow follows grounded art '+JSON.stringify({desired,o}));if(expectedHue[o.id])assert(o.light?.includes(expectedHue[o.id]),'emitted local hue must agree with existing art '+JSON.stringify({desired,o}));}
   }
   const after=await page.evaluate(()=>{const E=window.TowerboundBalanceQA.engine(),s=E.state,c=s.characters[0];return JSON.parse(JSON.stringify({rank:window.TBHearth.model(s).rank,items:s.account.hearth1.items,score:window.TBHearth.model(s).score,home:s.account.hearth1,den:c.homeJournal1,owned:s.account.refugeDecor1}));});
   assert.deepEqual(after,before,'opening rank room or den must not alter canonical data');
   const filename=width+'-'+rank+'-'+room;
   await stage.screenshot({path:path.join(out,filename+'-stage.jpg'),type:'jpeg',quality:90});
   if((rank===0&&room===0)||(rank===2&&room===5)||(rank===4&&(room===4||room===5)))await page.screenshot({path:path.join(out,filename+'-screen.jpg'),type:'jpeg',quality:90});
   console.log('ROOM '+JSON.stringify({width,rank,room,...metrics}));
  }
  for(let rank=0;rank<=4;rank++){for(let room=0;room<=rank;room++)await roomFixture(p,rank,room,375);await roomFixture(p,rank,5,375);}
  assert.deepEqual(p.errors,[]);await p.page.close();
  for(const [w,h,rank,room,lang] of [[440,956,2,5,'ru'],[1440,900,4,4,'en']]){
   const q=await setup(w,h,lang);await roomFixture(q,rank,room,w,false);assert.deepEqual(q.errors,[]);await q.page.close();
  }
  console.log('SUMMARY '+JSON.stringify({audit,total,defects,denCrop,scenes:20,additionalViewports:2}));
  if(audit){assert(defects>0,'baseline must reproduce existing contact mismatch');assert(denCrop>0,'baseline must reproduce den furniture overhanging authored front floor seam');console.log('PASS baseline defect reproducible; 20 actual approved scenes decoded, no state writes');}
  else {assert.equal(defects,0);assert.equal(denCrop,0);console.log('PASS 20 approved room scenes, contact, light and no model writes');}
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
