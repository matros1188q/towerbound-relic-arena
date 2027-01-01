'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process');
const {chromium}=require('playwright');
const root=path.resolve(process.env.TB_ROOT||path.join(__dirname,'..')),out=path.resolve(process.env.TB_FAMILIAR_IDENTITY_SCREENSHOTS||path.join(root,'artifacts/polish50-familiar-identity')),audit=process.env.TB_FAMILIAR_IDENTITY_AUDIT==='1';
const exactBase='82f16f9f547fe0085c731c663907256b5f60d905',baselineSource=audit&&process.env.TB_FAMILIAR_IDENTITY_BASELINE==='1';
const species=['wolf','owl','raven','bat','golem'],backgrounds={wolf:'vault-01.webp',owl:'vault-09.webp',raven:'vault-21.webp',bat:'vault-47.webp',golem:'vault-04.webp'};
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.woff2':'font/woff2'};
const stub='window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-familiar-identity-qa"}},queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const byId=id=>species.includes(id)?id:null;
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b)});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try {
  async function setup(w,h,lang='ru'){
   const page=await browser.newPage({viewport:{width:w,height:h},isMobile:w<600,hasTouch:w<600,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:stub}));
   if(baselineSource)for(const file of ['rpg-rework-ui.js','rpg-rework-v2.js']){const body=cp.execFileSync('git',['show',exactBase+':'+file],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});await page.route('**/'+file+'*',r=>r.fulfill({contentType:'application/javascript',body}));}
   await page.addInitScript(lang=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1',lang)},lang);
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TBHearth&&window.TowerboundDeepBuilds);
   await page.evaluate(species=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('QA Bishop','bishop');const E=qa.engine(),s=E.state;E.createCharacter('QA Assassin','assassin');s.activeCharacterId=s.characters[0].id;s.account.familiarChest={version:1,owned:species,last:null};s.characters.forEach(c=>{c.progress.highestEver=250;c.towerTrail={version:1,familiar:'wolf',trophies:[],nemesisHistory:[],bonds:{}};E.familiarOffer(c.id)});},species);
   return {page,errors,w};
  }
  async function stableState(page){return page.evaluate(()=>{const E=window.TowerboundBalanceQA.engine(),s=E.state;return JSON.parse(JSON.stringify({active:s.activeCharacterId,owned:s.account.familiarChest,bonds:s.characters.map(c=>({id:c.id,trail:c.towerTrail}))}));});}
  async function setForms(page,formsA,formsB=Object.fromEntries(species.map(id=>[id,1])),active=0,owned=species){
   const target=await page.evaluate(({formsA,formsB,active,owned,species})=>{const E=window.TowerboundBalanceQA.engine(),s=E.state;s.account.familiarChest={version:1,owned,last:null};[formsA,formsB].forEach((forms,i)=>{const c=s.characters[i];c.towerTrail.bonds=Object.fromEntries(species.map(id=>{const form=forms[id]||1;return [id,{kills:form===1?0:form===2?15:form===3?75:150,life:form>3?{form}:{} }]}));});window.TowerboundReworkUI.openProfileTab('account');return s.characters[active].id;}, {formsA,formsB,active,owned,species});
   const current=await page.evaluate(()=>({ui:window.TowerboundReworkUI.inspect()?.character?.id,active:window.TowerboundBalanceQA.engine().state.activeCharacterId}));
   if(current.ui!==target||current.active!==target){
    // Use the real roster action: live() owns a separate renderer selection.
    // Mutating only the account's active ID would not switch the visible hero.
    await page.locator('[data-action="return-character-select"]').click();
    await page.locator('[data-pick="'+target+'"]').first().click();
    await page.evaluate(()=>window.TowerboundReworkUI.openProfileTab('account'));
   }
   const selected=await page.evaluate(()=>({ui:window.TowerboundReworkUI.inspect()?.character?.id,active:window.TowerboundBalanceQA.engine().state.activeCharacterId,classId:window.TowerboundReworkUI.inspect()?.character?.classId}));
   assert.deepEqual(selected,{ui:target,active:target,classId:active===0?'bishop':'assassin'},'actual roster selection must agree with account and visible hero');
  }
  async function shot(locator,file){await locator.scrollIntoViewIfNeeded();await locator.screenshot({path:path.join(out,file+'.jpg'),type:'jpeg',quality:90});}
  async function actualImage(img,expected){
   await img.waitFor({state:'attached'});await img.scrollIntoViewIfNeeded();await img.evaluate(i=>i.decode());const a=await img.evaluate(i=>({src:new URL(i.src).pathname,natural:[i.naturalWidth,i.naturalHeight],rect:i.getBoundingClientRect().toJSON(),visibility:getComputedStyle(i).visibility,fit:getComputedStyle(i).objectFit}));assert(a.natural.every(n=>n>0));assert(a.rect.width>0&&a.rect.height>0);if(expected)assert(a.src.endsWith(expected),JSON.stringify({expected,a}));return a;
  }
  async function hall(p,id,form,filename){
   const {page}=p;await page.locator('[data-hall-familiar="'+id+'"]').click();const stage=page.locator('.tb-hall-summon-scene[data-creature="'+id+'"]'),img=stage.locator('img.tb-hall-creature');await stage.waitFor();const a=await actualImage(img,'/assets/familiars/ages/'+id+'-'+form+'.webp');assert.equal(a.visibility,'visible');assert.equal(a.fit,'contain');await actualImage(stage.locator('.tb-hall-scene-backdrop'),'/assets/arenas/'+backgrounds[id]);
   const portrait=page.locator('[data-hall-familiar="'+id+'"] img');await actualImage(portrait,'/assets/familiars/ages/'+id+'-'+form+'.webp');
   const geometry=await stage.evaluate(el=>{
    const im=el.querySelector('img.tb-hall-creature'),r=im.getBoundingClientRect(),b=el.getBoundingClientRect(),style=getComputedStyle(im),c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);const data=ctx.getImageData(0,0,c.width,c.height).data;
    let x0=c.width,y0=c.height,x1=0,y1=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(data[(y*c.width+x)*4+3]>=128){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);}
    const scale=Math.min(r.width/c.width,r.height/c.height),parts=style.objectPosition.split(/\s+/),fraction=v=>v==='left'||v==='top'?0:v==='right'||v==='bottom'?1:v==='center'?.5:Number.parseFloat(v)/100;
    const px=r.x+(r.width-c.width*scale)*fraction(parts[0]),py=r.y+(r.height-c.height*scale)*fraction(parts[1]||'50%');
    const ink=[px+x0*scale,py+y0*scale,px+x1*scale,py+y1*scale],box=[b.left,b.top,b.right,b.bottom];return {ink,box,fit:style.objectFit,position:style.objectPosition};
   });
   assert(geometry.ink[0]>=geometry.box[0]-1&&geometry.ink[1]>=geometry.box[1]-1&&geometry.ink[2]<=geometry.box[2]+1&&geometry.ink[3]<=geometry.box[3]+1,'full actual alpha-visible familiar silhouette contained by scene '+JSON.stringify({id,form,geometry}));console.log('HALL '+JSON.stringify({width:p.w,id,form,geometry,src:a.src}));
   if(filename)await shot(stage,filename);
   return a.src;
  }
  const p=await setup(375,812),{page}=p;
  let hallCount=0,denWrong=0,collectionWrong=0,ritualWrong=0;
  for(let form=1;form<=5;form++){
   await setForms(page,Object.fromEntries(species.map(id=>[id,form])));
   const before=await stableState(page);await page.evaluate(()=>window.TowerboundReworkUI.openProfileTab('hall-familiars'));
   for(const id of species){await hall(p,id,form,form>=4?'375-hall-'+id+'-'+form:null);hallCount++;}assert.deepEqual(await stableState(page),before);
  }
  const A={wolf:4,owl:5,raven:4,bat:5,golem:4},B={wolf:5,owl:2,raven:3,bat:4,golem:5};
  async function refuge(p,active,expected,filename){
   const {page}=p;await setForms(page,A,B,active);
   const before=await stableState(page);
   const appearance=await page.evaluate(()=>window.TowerboundBalanceQA.engine().accountRefugeView().familiars);
   assert.equal(appearance.length,5);assert(appearance.every(f=>f.age===3),'account maximum age must stay 3 for mastered forms');if(!audit)for(const f of appearance)assert.equal(f.form,expected[f.id], 'account read model correct form');
   await page.evaluate(()=>window.TowerboundReworkUI.openProfileTab('account-refuge'));
   const house=page.locator('tb-hearth');await house.waitFor();if(await house.locator('.hh-den-scene').count())await house.locator('[data-house="inside-return"]').click();
   await house.locator('[data-house="plan"]').click();await house.locator('[data-hh-room="den"]').click();const den=house.locator('.hh-den-scene');await den.waitFor();await page.waitForFunction(()=>document.querySelector('.hh-den-scene')?.hasAttribute('data-hh-rank-art'));
   const petImgs=den.locator('.hh-pet img');assert.equal(await petImgs.count(),5);let denPaths=[];
   for(let i=0;i<5;i++){const a=await actualImage(petImgs.nth(i)),m=a.src.match(/\/ages\/(\w+)-(\d)\.webp$/);assert(m&&byId(m[1]));denPaths.push([m[1],+m[2]]);if(+m[2]!==expected[m[1]]){denWrong++;if(!audit)assert.equal(+m[2],expected[m[1]],'den lost mastered form '+m[1]);}}
   assert.equal(new Set(denPaths.map(x=>x[0])).size,5);await shot(den,filename+'-den');await house.locator('[data-house="inside-return"]').click();
   const details=page.locator('.tb-account-refuge > details').first();await details.locator(':scope > summary').click();const grid=page.locator('.tb-refuge-pets');await grid.waitFor();const imgs=grid.locator('.tb-refuge-pet img');assert.equal(await imgs.count(),5);let collectionPaths=[];
   for(let i=0;i<5;i++){const a=await actualImage(imgs.nth(i)),m=a.src.match(/\/ages\/(\w+)-(\d)\.webp$/);assert(m&&byId(m[1]));collectionPaths.push([m[1],+m[2]]);if(+m[2]!==expected[m[1]]){collectionWrong++;if(!audit)assert.equal(+m[2],expected[m[1]],'collection lost mastered form '+m[1]);}}
   await shot(grid,filename+'-collection');console.log('REFUGE '+JSON.stringify({width:p.w,active,expected,denPaths,collectionPaths}));assert.deepEqual(await stableState(page),before,'viewing familiar art must not change bonds/ownership/selection');
  }
  await refuge(p,0,A,'375-active-a');await refuge(p,1,{wolf:5,owl:5,raven:4,bat:4,golem:5},'375-active-b');
  async function ritual(p,active,owned,forms,filename){
   const {page}=p;await setForms(page,A,B,active,owned);const before=await stableState(page);
   if(!audit){const proof=await page.evaluate(species=>{const E=window.TowerboundBalanceQA.engine(),s=E.state,raw=JSON.stringify(s),items=species.map(id=>E.familiarArtView(s.activeCharacterId,id));return {items,same:raw===JSON.stringify(s),unknown:E.familiarArtView(s.activeCharacterId,'not-a-familiar')};},species);assert.equal(proof.same,true,'visual accessor must not mutate any engine property');assert.equal(proof.unknown,null);for(const f of proof.items)assert.equal(f.form,owned.includes(f.id)?forms[f.id]:1,'current hero owned or locked preview form');}
   await page.evaluate(()=>window.TowerboundReworkUI.openProfileTab('skills'));
   // The mobile deck's real auto-open top-layer dialog obscures the analysis.
   // Close it with the existing user-facing control, not a DOM override.
   if(p.w<760){const pocket=page.locator('#tbPocket[open]');await pocket.waitFor();await pocket.locator('[data-pk="close"]').click();await page.locator('#tbPocket').waitFor({state:'detached'});}
   const analysisPanel=page.locator('.tb-dk-analysis');await analysisPanel.waitFor();if(await analysisPanel.getAttribute('open')===null)await analysisPanel.locator(':scope > summary').click();
   const recipes=page.locator('[data-deep-build]');assert.equal(await recipes.count(),3);const branches=await recipes.evaluateAll(nodes=>nodes.map(el=>el.dataset.deepBuild).sort());assert.deepEqual(branches,(active===0?['exorcism','healing','buffs']:['bleed','poison','execution']).sort(),'actual recipe branches must match selected hero class');
   const wanted=await page.evaluate(()=>Object.fromEntries(Object.values(window.TowerboundDeepBuilds.BUILDS).map(x=>[x.branch,x.familiar])));
   for(let i=0;i<3;i++){const detail=recipes.nth(i),branch=await detail.getAttribute('data-deep-build'),speciesId=wanted[branch];assert(byId(speciesId));if(await detail.getAttribute('open')===null)await detail.locator(':scope > summary').click();const row=detail.locator('.tb-run-secret-relic').filter({hasText:'Фамильяр'});await row.scrollIntoViewIfNeeded();const image=row.locator('img'),a=await actualImage(image);await row.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));await page.waitForTimeout(100);
    const visibleArt=await row.evaluate(el=>{const im=el.querySelector('img'),r=im.getBoundingClientRect(),dock=document.querySelector('#tbGlobalBottomNav');const visible=x=>x.width>0&&x.height>0;const top=dock?Math.min(innerHeight,...[dock,...dock.children].map(c=>c.getBoundingClientRect()).filter(visible).map(r=>r.top)):innerHeight;const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {roi:{x:Math.ceil(r.x),y:Math.ceil(r.y),w:Math.floor(r.right)-Math.ceil(r.x),h:Math.floor(r.bottom)-Math.ceil(r.y)},topmost:hit===im||el.contains(hit),hit:hit?.className,dock:top,pocket:!!document.querySelector('#tbPocket[open]'),within:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=top};});
    assert(visibleArt.topmost&&visibleArt.within&&!visibleArt.pocket,'ritual familiar actual visible topmost before proof '+JSON.stringify({branch,visibleArt}));
    // Compare the composed viewport to a diagnostic frame hiding just this
    // familiar art. This proves actual pixels, not merely URL/decode/geometry.
    const real=await page.screenshot({type:'png'});const prior=await image.evaluate(el=>{const value=el.style.visibility;el.style.visibility='hidden';return value;});let hidden;try{hidden=await page.screenshot({type:'png'});}finally{await image.evaluate((el,v)=>{el.style.visibility=v;},prior);}
    const inkRatio=await page.evaluate(async({real,hidden,roi})=>{async function pixels(raw){const im=new Image();im.src='data:image/png;base64,'+raw;await im.decode();const c=document.createElement('canvas');c.width=roi.w;c.height=roi.h;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,roi.x,roi.y,roi.w,roi.h,0,0,roi.w,roi.h);return ctx.getImageData(0,0,roi.w,roi.h).data;}const a=await pixels(real),b=await pixels(hidden);let changed=0;for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>8)changed++;return changed/(roi.w*roi.h);},{real:real.toString('base64'),hidden:hidden.toString('base64'),roi:visibleArt.roi});
    assert(inkRatio>.035,'actual composed ritual familiar pixels must be visible '+JSON.stringify({branch,inkRatio,visibleArt}));console.log('RITUAL_VISIBLE '+JSON.stringify({branch,inkRatio,visibleArt}));const expected='/assets/familiars/ages/'+speciesId+'-'+(owned.includes(speciesId)?forms[speciesId]:1)+'.webp';console.log('RITUAL '+JSON.stringify({branch,speciesId,actual:a.src,expected}));if(!a.src.endsWith(expected)){ritualWrong++;if(!audit)assert(a.src.endsWith(expected),'ritual shows noncanonical familiar art '+JSON.stringify({branch,a,expected}));}if(i===0||speciesId==='raven'||speciesId==='golem')await page.screenshot({path:path.join(out,filename+'-'+speciesId+'.jpg'),type:'jpeg',quality:90});}
   assert.deepEqual(await stableState(page),before);
  }
  await ritual(p,0,species,A,'375-bishop');await ritual(p,1,species.filter(x=>x!=='raven'),B,'375-assassin-locked');
  assert.deepEqual(p.errors,[]);await page.close();
  const q=await setup(440,956,'ru');await refuge(q,0,A,'440-active-a');assert.deepEqual(q.errors,[]);await q.page.close();
  const d=await setup(1440,900,'en');await setForms(d.page,A,B);await d.page.evaluate(()=>window.TowerboundReworkUI.openProfileTab('hall-familiars'));await hall(d,'owl',5,'1440-owl-5');assert.deepEqual(d.errors,[]);await d.page.close();
  console.log('SUMMARY '+JSON.stringify({audit,hallCount,denWrong,collectionWrong,ritualWrong}));assert.equal(hallCount,25);
  if(audit){assert(denWrong>0&&collectionWrong>0&&ritualWrong>0,'baseline must reproduce all identity defects');console.log('PASS baseline identity defects reproduced, all 25 hall sprites and five backdrops valid');}
  else {assert.equal(denWrong+collectionWrong+ritualWrong,0);console.log('PASS all 25 real familiar forms, distinct backgrounds, den/collection/ritual identity, locked fallback and exact state');}
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
