'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process');
const {chromium}=require('playwright');
const root=path.resolve(process.env.TB_ROOT||path.join(__dirname,'..')),out=path.resolve(process.env.TB_RITUAL_SPACING_SCREENSHOTS||path.join(root,'artifacts/polish50-ritual-spacing'));
const base='6b32a491f6e4d966317327ee20d1356d5d62ebbc',beforeCss=cp.execFileSync('git',['show',base+':character-deck-reference.css'],{cwd:root,encoding:'utf8'});
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.woff2':'font/woff2'};
const stub='window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-ritual-spacing-qa"}},queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b)});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try {
  async function scene(w,h,lang,baseline){
   const page=await browser.newPage({viewport:{width:w,height:h},isMobile:w<600,hasTouch:w<600,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:stub}));
   if(baseline)await page.route('**/character-deck-reference.css*',r=>r.fulfill({contentType:'text/css',body:beforeCss}));
   await page.addInitScript(lang=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1',lang)},lang);
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundDeepBuilds);
   await page.evaluate(()=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('QA Bishop','bishop');const E=qa.engine(),c=E.state.characters[0];c.progress.highestEver=250;c.gear=Array(9).fill(null);E.state.account.familiarChest={version:1,owned:['wolf','bat','golem'],last:null};c.towerTrail={version:1,familiar:'wolf',trophies:[],nemesisHistory:[],bonds:{wolf:{kills:150,life:{form:4}},bat:{kills:150,life:{form:5}},golem:{kills:150,life:{form:4}}}};/* Initialize existing empty activity ledgers before snapshot, as the normal mobile pocket render already does. */E.dailySnapshot(c.id);E.weeklySnapshot(c.id);window.TowerboundReworkUI.openProfileTab('skills');});
   if(w<760){const pocket=page.locator('#tbPocket[open]');await pocket.waitFor();await pocket.locator('[data-pk="close"]').click();await page.locator('#tbPocket').waitFor({state:'detached'});}
   const analysis=page.locator('.tb-dk-analysis');await analysis.waitFor();const before=await page.evaluate(()=>JSON.stringify(window.TowerboundBalanceQA.engine().state));if(await analysis.getAttribute('open')===null)await analysis.locator(':scope > summary').click();
   const detail=page.locator('[data-deep-build="exorcism"]');await detail.locator(':scope > summary').click();const rows=detail.locator('.tb-run-secret-relic');assert.equal(await rows.count(),3);
   const imgRows=rows.filter({has:page.locator('img')});assert.equal(await imgRows.count(),2);const gear=rows.filter({hasNot:page.locator('img')});assert.equal(await gear.count(),1);
   for(const i of [0,1]){const image=imgRows.nth(i).locator('img');await image.scrollIntoViewIfNeeded();await image.evaluate(im=>im.decode());}
   await gear.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));await page.waitForTimeout(100);
   const metrics=await detail.evaluate(el=>{
    const all=[...el.querySelectorAll('.tb-run-secret-relic')],dock=document.querySelector('#tbGlobalBottomNav');const visible=x=>x.width>0&&x.height>0;const top=dock?Math.min(innerHeight,...[dock,...dock.children].map(c=>c.getBoundingClientRect()).filter(visible).map(r=>r.top)):innerHeight;
    return all.map(row=>{const span=row.querySelector('span'),im=row.querySelector('img'),r=row.getBoundingClientRect(),t=span.getBoundingClientRect(),ir=im?.getBoundingClientRect(),style=getComputedStyle(span),hit=document.elementFromPoint(t.x+t.width/2,t.y+t.height/2);return {text:span.innerText,image:im?new URL(im.src).pathname:null,width:r.width,height:r.height,spanWidth:t.width,spanHeight:t.height,spanOffset:t.x-r.x,imWidth:ir?.width||0,imHeight:ir?.height||0,spanScrollWidth:span.scrollWidth,spanClientWidth:span.clientWidth,rowTop:r.top,rowBottom:r.bottom,dock:top,topmost:row.contains(hit),gridColumn:style.gridColumn};});
   });
   const g=metrics[2];assert.equal(g.image,null);assert(g.topmost&&g.rowTop>=0&&g.rowBottom<=g.dock,'actual empty-art requirement is fully visible '+JSON.stringify(g));
   if(baseline){assert(g.spanWidth/g.width<.4,'baseline narrow column defect must reproduce');console.log('BASELINE_GEAR '+JSON.stringify({w,lang,g}));}
   else{assert(g.spanScrollWidth<=g.spanClientWidth+1,'corrected text cannot overflow its own card '+JSON.stringify(g));assert(g.spanWidth/g.width>.9&&g.gridColumn==='1 / -1','text-only grid spans actual full row '+JSON.stringify(g));}
   assert.equal(await page.evaluate(()=>JSON.stringify(window.TowerboundBalanceQA.engine().state)),before,'CSS-only view and details must not alter any engine state');assert.deepEqual(errors,[]);
   await page.screenshot({path:path.join(out,(baseline?'before':'after')+'-'+w+'-gear.jpg'),type:'jpeg',quality:90});await page.close();return metrics;
  }
  for(const [w,h,lang] of [[375,812,'ru'],[440,956,'ru'],[1440,900,'en']]){
   const before=await scene(w,h,lang,true),after=await scene(w,h,lang,false);
   for(let i=0;i<3;i++){assert.equal(after[i].text,before[i].text,'no text edit');assert.equal(after[i].image,before[i].image,'no art change');assert.equal(after[i].width,before[i].width,'no card width change');}
   for(let i=0;i<2;i++)for(const key of ['height','spanWidth','spanHeight','spanOffset','imWidth','imHeight','gridColumn'])assert.equal(after[i][key],before[i][key],'image row layout must remain unchanged');
   assert(after[2].height<=before[2].height-16,'text-only row substantially shorter without clipping');
   console.log('GEAR_ROW '+JSON.stringify({w,lang,before,after}));
  }
  console.log('PASS mobile/desktop full-width text-only ritual requirement, exact text/image rows and zero state changes');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
