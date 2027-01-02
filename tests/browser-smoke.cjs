'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=process.cwd();
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json; charset=utf-8','.woff2':'font/woff2'};
function startServer(){
 const server=http.createServer((req,res)=>{
  try{
   const url=new URL(req.url,'http://127.0.0.1');
   const relative=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));
   const file=path.resolve(root,relative);
   if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403).end('Forbidden');return;}
   fs.readFile(file,(error,data)=>{
    if(error){res.writeHead(404).end('Not found');return;}
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(data);
   });
  }catch{res.writeHead(400).end('Bad request');}
 });
 return new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve(server)));
}
async function openTowerMap(page){
 await page.evaluate(()=>{
  if(document.querySelector('.tb-tower-map-overlay'))return;
  const button=document.querySelector('[data-action="tower-map-focus"]');
  if(!button)throw new Error('Tower map entry button is missing');
  button.click();
 });
 await page.waitForFunction(()=>{
  const overlay=document.querySelector('.tb-tower-map-overlay');
  return !!overlay&&overlay.querySelectorAll('.tb-tower-floor-node').length===250;
 },null,{timeout:15000});
}
async function closeTowerMap(page){
 if(await page.locator('.tb-camp-overlay [data-camp-close]').count()){
  await page.locator('.tb-camp-overlay [data-camp-close]').click();
  await page.waitForFunction(()=>!document.querySelector('.tb-camp-overlay'),null,{timeout:5000});
 }
 if(await page.locator('.tb-expedition-overlay [data-action="expedition-back"]').count()){
  await page.locator('.tb-expedition-overlay [data-action="expedition-back"]').click();
  await page.waitForFunction(()=>!document.querySelector('.tb-expedition-overlay'),null,{timeout:5000});
 }
 if(await page.locator('.tb-tower-map-overlay [data-action="tower-map-close"]').count()){
  await page.locator('.tb-tower-map-overlay [data-action="tower-map-close"]').click();
  await page.waitForFunction(()=>!document.querySelector('.tb-tower-map-overlay'),null,{timeout:5000});
 }
 await page.waitForFunction(()=>!document.querySelector('.tb-tower-map-overlay')&&!document.querySelector('.tb-expedition-overlay')&&!document.querySelector('.tb-camp-overlay'),null,{timeout:10000});
}
async function selectTowerFloor(page,stage){
 await page.evaluate(value=>{
  const button=document.querySelector('.tb-tower-map-overlay .tb-tower-floor-node[data-stage="'+value+'"]');
  if(!button)throw new Error('Tower floor '+value+' is missing');
  button.click();
 },stage);
 try{
  await page.waitForFunction(value=>!!document.querySelector('.tb-camp-overlay')||!!document.querySelector('.tb-expedition-overlay')||document.querySelector('.tb-tower-map-overlay .tb-tower-floor-node.is-selected')?.dataset.stage===String(value),stage,{timeout:7000});
 }catch(error){
  const diagnostic=await page.evaluate(value=>{
   const character=window.TowerboundRework?.state?.characters?.[0];
   return{requestedStage:value,mapVisible:!!document.querySelector('.tb-tower-map-overlay'),selectedStage:document.querySelector('.tb-tower-map-overlay .tb-tower-floor-node.is-selected')?.dataset.stage||null,
    floorButton:!!document.querySelector('.tb-tower-map-overlay .tb-tower-floor-node[data-stage="'+value+'"]'),
    floorDisabled:document.querySelector('.tb-tower-map-overlay .tb-tower-floor-node[data-stage="'+value+'"]')?.disabled??null,
    expeditionVisible:!!document.querySelector('.tb-expedition-overlay'),campVisible:!!document.querySelector('.tb-camp-overlay'),
    expeditionApi:!!window.TowerboundExpeditionMap,screen:document.querySelector('#tbRpg .tb-v2')?.dataset.screen||null,
    selectedStageState:window.TowerboundReworkUI?.selectedStage??null,
    run:{active:character?.run?.active,stage:character?.run?.stage?.stage??null,highestEver:character?.progress?.highestEver,currentStage:character?.progress?.currentStage},
    toast:document.querySelector('#tbRpg .tb-toast')?.textContent||null};
  },stage);
  console.error('TOWER FLOOR SELECTION DIAGNOSTIC',JSON.stringify(diagnostic));
  throw error;
 }
 if(await page.locator('.tb-expedition-overlay').count()){
  if(await page.locator('.tb-living-tower').count()){
   const metrics=await page.locator('.tb-living-tower').evaluate(async root=>{
    const rect=el=>{const r=el.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
    const screen=root.querySelector('.tb-lt-screen'),action=root.querySelector('.tb-lt-enter'),cards=[...root.querySelectorAll('.tb-lt-card')],map=window.TowerboundRework.state.characters.find(c=>c.id===window.TowerboundRework.state.activeCharacterId).run.expeditionMap;
    const images=[...root.querySelectorAll('.tb-lt-avatar,.tb-lt-bg,.tb-lt-card-image img')];await Promise.all(images.map(img=>img.decode()));
    return{screen:rect(screen),action:rect(action),viewport:{width:innerWidth,height:innerHeight},cards:cards.map(card=>({id:card.dataset.livingChoice,rect:rect(card)})),available:window.TowerboundExpeditionMap.availableNodes(map).map(n=>n.id),world:map.living.world,preview:action.dataset.expeditionNode,images:images.map(img=>({src:img.getAttribute('src'),loaded:img.complete&&img.naturalWidth>0}))};
   });
   assert.ok(metrics.screen.height>=metrics.viewport.height-2,'Living Tower fills full viewport: '+JSON.stringify(metrics));
   assert.ok(metrics.action.top>=0&&metrics.action.bottom<=metrics.viewport.height+1&&metrics.action.width>0,'confirmed room action remains reachable');
   assert.ok(metrics.cards.length&&metrics.cards.every(card=>metrics.available.includes(card.id)&&card.rect.left>=0&&card.rect.right<=metrics.viewport.width+1),'every displayed choice is an actual reachable room');
   assert.ok(metrics.cards.some(card=>card.id===metrics.preview),'confirm action matches actual selected preview');
   assert.ok(metrics.images.length&&metrics.images.every(img=>img.loaded),'Living Tower image assets load');
   assert.ok(['real','reflection'].includes(metrics.world),'valid persisted realm');
   const viewport=page.viewportSize(),browserName=page.context().browser()?.browserType().name()||'browser';
   fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});
   await page.screenshot({path:path.join(root,'artifacts','living-tower-'+browserName+'-'+viewport.width+'x'+viewport.height+'.png')});
   console.log('LIVING TOWER LAYOUT AUDIT',JSON.stringify(metrics));return;
  }
  const metrics=await page.locator('.tb-expedition-overlay').evaluate(root=>{
   const rect=el=>{const r=el.getBoundingClientRect();return{left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
   const overlay=rect(root),scroll=root.querySelector('.tb-expedition-scroll'),graph=root.querySelector('.tb-expedition-graph'),g=rect(graph),s=rect(scroll);
   const labels=[...root.querySelectorAll('.tb-expedition-node small')].filter(el=>getComputedStyle(el).display!=='none').map(el=>({el,rect:rect(el)}));
   const nodes=[...root.querySelectorAll('.tb-expedition-node')].map(el=>({el,rect:rect(el)}));
   const hit=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
   let labelOverlap=0,labelHitsNode=0;
   const labelHitDetails=[];
   for(let i=0;i<labels.length;i++){
    for(let j=i+1;j<labels.length;j++)if(hit(labels[i].rect,labels[j].rect))labelOverlap++;
    for(const node of nodes)if(node.el!==labels[i].el.parentElement&&hit(labels[i].rect,node.rect)){
     labelHitsNode++;
     labelHitDetails.push({label:labels[i].el.textContent.trim(),owner:labels[i].el.parentElement?.dataset.expeditionNode,node:node.el.dataset.expeditionNode,nodeClass:node.el.className,labelRect:labels[i].rect,nodeRect:node.rect});
    }
   }
   const labelOverflow=labels.filter(item=>item.rect.left<g.left-1||item.rect.right>g.right+1||item.rect.top<g.top-1||item.rect.bottom>g.bottom+1).length;
   const inactiveVisibleLabels=labels.filter(item=>!item.el.parentElement?.classList.contains('is-available')&&!item.el.parentElement?.classList.contains('is-current')).length;
   return{overlay,g,s,labelOverlap,labelHitsNode,labelHitDetails:labelHitDetails.slice(0,5),inactiveVisibleLabels,labelOverflow,fullScreen:overlay.width>=innerWidth-2&&overlay.height>=innerHeight-2,graphFits:g.top>=s.top-1&&g.bottom<=s.bottom+2};
  });
  assert.ok(metrics.fullScreen,'expedition atlas fills the viewport: '+JSON.stringify(metrics));
  assert.ok(metrics.graphFits,'expedition atlas map fits without scrolling: '+JSON.stringify(metrics));
  assert.equal(metrics.labelOverlap,0,'expedition labels do not overlap each other: '+JSON.stringify(metrics));
  assert.equal(metrics.labelHitsNode,0,'expedition labels do not cover other route nodes: '+JSON.stringify(metrics));
  assert.equal(metrics.labelOverflow,0,'expedition labels stay inside the map: '+JSON.stringify(metrics));
  await page.waitForTimeout(700);
  const nodeArtLoad=await page.locator('.tb-expedition-overlay').evaluate(root=>[...root.querySelectorAll('img.tb-node-art')].map(img=>({src:img.getAttribute('src'),resolved:img.currentSrc,complete:img.complete,naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight,alt:img.alt,visible:!!(img.getBoundingClientRect().width&&img.getBoundingClientRect().height)})));
  console.log('EXPEDITION NODE ART LOAD',JSON.stringify(nodeArtLoad));
  const failedNodeArt=nodeArtLoad.filter(img=>!img.complete||img.naturalWidth===0);
  assert.equal(failedNodeArt.length,0,'all expedition node art assets load: '+JSON.stringify(failedNodeArt));
  const iconMetrics=await page.locator('.tb-expedition-overlay').evaluate(root=>{
   const rect=el=>{const r=el.getBoundingClientRect();return{left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
   const nodes=[...root.querySelectorAll('.tb-expedition-node img.tb-node-art')].map(img=>{
    const image=rect(img),plate=rect(img.closest('.tb-expedition-node'));
    return{loaded:img.complete&&img.naturalWidth>0,centered:Math.abs((image.left+image.right)/2-(plate.left+plate.right)/2)<=2&&Math.abs((image.top+image.bottom)/2-(plate.top+plate.bottom)/2)<=2,inside:image.left>=plate.left-1&&image.top>=plate.top-1&&image.right<=plate.right+1&&image.bottom<=plate.bottom+1};
   });
   const legendImg=root.querySelector('.tb-expedition-legend img'),legendBox=legendImg&&rect(legendImg);
   return{nodes,legend:{present:!!legendImg,loaded:!!legendImg&&legendImg.complete&&legendImg.naturalWidth>0,visible:!!legendBox&&legendBox.width>0&&legendBox.height>0,alt:legendImg?.alt||''}};
  });
  assert.ok(iconMetrics.nodes.length>0,'expedition nodes render their art icons: '+JSON.stringify(iconMetrics));
  assert.equal(iconMetrics.nodes.filter(icon=>!icon.loaded).length,0,'all node art assets load: '+JSON.stringify(iconMetrics));
  assert.equal(iconMetrics.nodes.filter(icon=>!icon.centered).length,0,'node art is centered on each stone plate: '+JSON.stringify(iconMetrics));
  assert.equal(iconMetrics.nodes.filter(icon=>!icon.inside).length,0,'node art is not cropped by its stone plate: '+JSON.stringify(iconMetrics));
  assert.ok(iconMetrics.legend.present&&iconMetrics.legend.loaded,'the expedition legend image is present and loads: '+JSON.stringify(iconMetrics));
  assert.ok(/Бой.*элита.*клад.*тайник.*привал.*событие.*торговец.*проход/.test(iconMetrics.legend.alt),'the legend describes all eight displayed route categories: '+JSON.stringify(iconMetrics.legend));
  const viewport=page.viewportSize(),browserName=page.context().browser()?.browserType().name()||'browser';
  fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});
  await page.screenshot({path:path.join(root,'artifacts','expedition-atlas-'+browserName+'-'+viewport.width+'x'+viewport.height+'.png')});
 }
}

async function auditTextLayout(page,selector,label){
 const issues=await page.evaluate(selector=>{const root=document.querySelector(selector);if(!root)return ['audit root missing: '+selector];
  const visible=el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)!==0;};
  const issues=[],textSelector='h1,h2,h3,h4,h5,p,span,b,strong,small,em,label,button,a,li,dt,dd,summary,output,figcaption';
  for(const el of root.querySelectorAll(textSelector)){
   if(!visible(el))continue;
   const text=(el.innerText||el.textContent||'').trim(),s=getComputedStyle(el),r=el.getBoundingClientRect(),font=Math.max(7,parseFloat(s.fontSize)||12);
   if(s.writingMode!=='horizontal-tb')issues.push('vertical writing mode: '+el.tagName+'.'+String(el.className).slice(0,45));
   if(el.children.length===0&&text.length>=4&&r.width<font*1.25&&r.height>font*2.4)issues.push('narrow vertical text column: '+text.slice(0,35));
  }
  const cards=root.querySelectorAll('.tb-profile-hub-card,.tb-shop-item,.tbp-feature-card,.tb-paper-slot,.tbg-card,.soc-hub-card,.tb-system-row,.tb-achievement-row');
  for(const card of cards){
   const images=[...card.querySelectorAll('img')].filter(visible);
   const texts=[...card.querySelectorAll(textSelector)].filter(el=>visible(el)&&el.children.length===0&&(el.innerText||el.textContent||'').trim().length>2);
   for(const img of images){
    if(getComputedStyle(img).position==='absolute')continue;
    const a=img.getBoundingClientRect();
    for(const el of texts){
     if(el===img||img.contains(el)||el.contains(img))continue;
     const b=el.getBoundingClientRect(),overlap=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
     if(overlap>Math.max(8,Math.min(a.width*a.height,b.width*b.height)*.015))issues.push('text overlaps image: '+(el.innerText||el.textContent||'').trim().slice(0,28));
    }
   }
  }
  return [...new Set(issues)].slice(0,30);
 },selector);
 assert.deepEqual(issues,[],label+' text orientation / image-overlap audit');
}

async function auditLiraInteractionState(page,name){
 const result=await page.evaluate(()=>{
  const orb=document.querySelector('.tb-lira-orb'),pop=document.querySelector('.tb-lira-pop');
  const describe=el=>{if(!el)return null;const r=el.getBoundingClientRect(),cs=getComputedStyle(el);return{tag:el.tagName,className:typeof el.className==='string'?el.className:'',rect:{left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height},display:cs.display,visibility:cs.visibility,pointerEvents:cs.pointerEvents,zIndex:cs.zIndex};};
  const o=orb?.getBoundingClientRect();
  return{popCount:[...document.querySelectorAll('.tb-lira-pop')].filter(node=>!node.hidden&&getComputedStyle(node).display!=='none').length,pop:describe(pop),popHidden:!!pop&&(pop.hidden||getComputedStyle(pop).visibility==='hidden'||getComputedStyle(pop).display==='none'),orb:describe(orb),orbHit:o?describe(document.elementFromPoint(o.left+o.width/2,o.top+o.height/2)):null,bodyClass:document.body.className,lira:window.TowerboundLira?.getBond?.()||null};
 });
 process.stdout.write('LIRA INTERACTION STATE '+name+' '+JSON.stringify(result)+'\\n');
}
async function waitForLiraClosed(page){await page.waitForFunction(()=>{const node=document.querySelector('.tb-lira-pop');return !node||node.getAttribute('aria-hidden')==='true'||getComputedStyle(node).visibility==='hidden';},null,{timeout:5000});}
async function revealNativeBattleAction(page,target){
 if(!await target.count())return;
 const hiddenInMenu=await target.first().evaluate(el=>!!el.closest('.tb-redesign-more:not([open])'));
 if(hiddenInMenu){
  const summary=page.locator('.tb-redesign-more>summary');
  if((page.viewportSize()?.width||999)<500)await summary.tap({timeout:5000});
  else await summary.click({timeout:5000});
  assert.equal(await summary.evaluate(el=>el.parentElement.open),true,'battle More opens through its real summary');
 }
}
async function openNativeCardHistory(page,name){
 const disclosure=page.locator('.tb-reference-history');
 if(await disclosure.count())await revealNativeBattleAction(page,disclosure);
 if(await disclosure.count() && !await disclosure.evaluate(el=>el.open)){
  const trigger=disclosure.locator('summary');
  if((page.viewportSize()?.width||999)<500)await trigger.tap({timeout:5000});
  else await trigger.click({timeout:5000});
  assert.ok(await disclosure.evaluate(el=>el.open),name+' opens new top card history');
 }
}
async function closeNativeCardHistory(page){
 const disclosure=page.locator('.tb-reference-history[open]');
 if(await disclosure.count()){
  const trigger=disclosure.locator('summary');
  await revealNativeBattleAction(page,trigger);
  if((page.viewportSize()?.width||999)<500)await trigger.tap({timeout:5000});
  else await trigger.click({timeout:5000});
 }
 const menu=page.locator('.tb-redesign-more[open]>summary');
 if(await menu.count()){
  if((page.viewportSize()?.width||999)<500)await menu.tap({timeout:5000});
  else await menu.click({timeout:5000});
  assert.equal(await page.locator('.tb-redesign-more[open]').count(),0,'More closes after reading the receipt');
 }
}
function nativeHistoryFits(rail,{width,height}){
 const r=rail.getBoundingClientRect(),panel=rail.closest('.tb-redesign-more-panel'),p=panel?.getBoundingClientRect(),disclosure=rail.closest('.tb-reference-history'),d=disclosure?.getBoundingClientRect();
 return r.left>=0&&r.right<=width+2&&r.top>=0&&r.bottom<=height+2&&r.width>0&&r.height>0&&
  (p?r.left>=p.left-1&&r.right<=p.right+1&&d&&r.left>=d.left-1&&r.right<=d.right+1&&r.width>=d.width*.75&&panel.closest('details').open&&disclosure.open:r.right>=width*.75);
}
async function activateTouchAwareControl(page,selector,name){const target=page.locator(selector),webkit=String(name).startsWith('WebKit'),mobile=(page.viewportSize()?.width||999)<500;if(webkit&&mobile){const box=await target.boundingBox();assert.ok(box&&box.width>0&&box.height>0,name+' Lira control has a touchable hit box');await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);}else if(webkit)await target.evaluate(element=>element.click());else await target.click();}
async function auditLiraCloseHit(page,name){
 const result=await page.evaluate(()=>{
  const button=document.querySelector('.tb-lira-pop .tb-lira-close');
  if(!button)return{present:false};
  const r=button.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  const describe=el=>el?{tag:el.tagName,className:typeof el.className==='string'?el.className:'',id:el.id,outer:el.outerHTML?.slice(0,260)}:null;
  const pop=button.closest('.tb-lira-pop'),body=getComputedStyle(document.body),btn=getComputedStyle(button),modal=pop&&getComputedStyle(pop);
  return{present:true,rect:{left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height},viewport:{width:innerWidth,height:innerHeight},hit:describe(document.elementFromPoint(x,y)),stack:document.elementsFromPoint(x,y).slice(0,7).map(describe),buttonStyle:{display:btn.display,visibility:btn.visibility,pointerEvents:btn.pointerEvents,zIndex:btn.zIndex,position:btn.position},modalStyle:modal?{display:modal.display,visibility:modal.visibility,pointerEvents:modal.pointerEvents,zIndex:modal.zIndex,position:modal.position,transform:modal.transform}:null,body:{className:document.body.className,position:body.position,zIndex:body.zIndex},scrim:getComputedStyle(document.body,'::before').pointerEvents,scroll:{x:scrollX,y:scrollY}};
 });
 process.stdout.write('LIRA CLOSE HIT TEST '+name+' '+JSON.stringify(result)+'\\n');
}
async function journey(type,name,viewport,url,lite=false){
 const browser=await type.launch({headless:true});
 let context;
 try{
  const mobileEmulation={isMobile:viewport.width<500,hasTouch:viewport.width<500};
  context=await browser.newContext({viewport,deviceScaleFactor:viewport.width<500?2:1,colorScheme:'dark',reducedMotion:'reduce',serviceWorkers:'block',...mobileEmulation});
  const page=await context.newPage(),errors=[],failed=[],consoleErrors=[];
  browser.on('disconnected',()=>process.stderr.write('BROWSER DISCONNECTED '+name+' '+viewport.width+'x'+viewport.height+'\\n'));
  page.on('close',()=>process.stderr.write('PAGE CLOSED '+name+' '+viewport.width+'x'+viewport.height+'\\n'));
  page.on('crash',()=>process.stderr.write('PAGE CRASHED '+name+' '+viewport.width+'x'+viewport.height+'\\n'));
 page.on('dialog',dialog=>dialog.accept());
 page.on('pageerror',error=>errors.push(error.message));
 page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text());});
 page.on('requestfailed',request=>{const url=request.url(),reason=request.failure()?.errorText;if(reason!=='net::ERR_ABORTED'&&reason!=='NS_BINDING_ABORTED'&&!url.includes('fonts.googleapis.com')&&!url.includes('fonts.gstatic.com')&&!url.includes('cdn.jsdelivr.net'))failed.push(url+': '+reason);});
 await page.route('https://cdn.jsdelivr.net/**',route=>route.request().url().includes('/npm/@supabase/supabase-js@2')?route.fulfill({status:200,contentType:'application/javascript',body:'/* Browser QA auth adapter is installed by addInitScript. */'}):route.abort());
 await page.route('https://fonts.googleapis.com/**',route=>route.abort());
 await page.route('https://fonts.gstatic.com/**',route=>route.abort());
  await page.addInitScript(()=>{
   const qaAdapter={createClient:()=>{let listener=null;const readSession=()=>{try{return JSON.parse(localStorage.getItem('__tb_qa_auth_session')||'null');}catch(e){return null;}};
    return{__tbQaStub:true,auth:{onAuthStateChange:cb=>{listener=cb;},getSession:async()=>({data:{session:readSession()},error:null}),
     signInWithPassword:async({email,password})=>{window.__tbLastAuth={email,password};const session={user:{id:'qa-user',email}};localStorage.setItem('__tb_qa_auth_session',JSON.stringify(session));if(listener)listener('SIGNED_IN',session);return{data:{session},error:null};},
     signUp:async({email,password})=>{window.__tbLastAuth={email,password};const session={user:{id:'qa-user',email}};localStorage.setItem('__tb_qa_auth_session',JSON.stringify(session));if(listener)listener('SIGNED_IN',session);return{data:{session},error:null};},
     signOut:async()=>{localStorage.removeItem('__tb_qa_auth_session');if(listener)listener('SIGNED_OUT',null);return{error:null};}},
     from:()=>{const query={select(){return this;},eq(){return this;},neq(){return this;},gte(){return this;},lte(){return this;},gt(){return this;},order(){return this;},limit:async()=>({data:[],error:null}),maybeSingle:async()=>({data:null,error:null}),upsert:async()=>({data:null,error:null})};return query;},
     rpc:async (name,args)=>name==="tb_season_modifier_status"?{data:{seasonId:Math.floor(Date.now()/2592000000),selectedChoice:null,serverNow:new Date().toISOString(),source:"closed_season_poll"},error:null}:name.startsWith("tb_hero_guild_")&&(!args?.p_character_id||args.p_character_id!==window.TowerboundRework?.state?.activeCharacterId)?{error:{message:"GUILD_HERO_SYNC"}}:({data:window.__socialNotices?.[name]||{revision:1},error:null})};
   }};
   Object.freeze(qaAdapter);
   Object.defineProperty(window,'supabase',{configurable:false,enumerable:true,writable:false,value:qaAdapter});
   window.__tbQaSupabaseStub=true;
  });
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(()=>!!window.TowerboundReworkReady&&!!window.TowerboundRework,{timeout:20000});
  try{await page.waitForSelector('#tbRpg .tb-v2',{timeout:15000});}
  catch(error){const diagnostic=await page.evaluate(()=>({startupError:document.querySelector('[data-startup-error]')?.textContent||null,root:document.querySelector('#tbRpg')?.innerText?.slice(0,1200)||null,ready:!!window.TowerboundReworkReady,ui:!!window.TowerboundRework}));process.stderr.write('STARTUP DIAGNOSTIC '+name+' '+JSON.stringify({diagnostic,errors,consoleErrors,failed})+'\\n');throw error;}
  await page.evaluate(()=>{localStorage.clear();document.querySelector('#titleScreen')?.classList.add('is-hidden');document.querySelector('#accountDialog')?.classList.remove('open');});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.TowerboundReworkReady&&!!window.TowerboundRework);
  await page.waitForSelector('#tbRpg .tb-login-gate');
  await page.waitForFunction(()=>window.TowerboundCloud?.configured&&window.TowerboundCloud.status?.().text==='АККАУНТ · НУЖЕН ВХОД',{timeout:10000});
  assert.equal(await page.evaluate(()=>window.TowerboundCloud?.client?.__tbQaStub===true),true,name+' uses the isolated browser auth adapter rather than the live Supabase CDN');
  assert.equal(await page.locator('.tb-login-gate h2').innerText(),'Вход в игру',name+' starts with centered login gate');
  await page.locator('#login').fill('BrowserQA');
  await page.locator('#pass').fill('qa-password');
  await page.locator('#rememberMe').check();
  await page.locator('[data-action="empty-login"]').click();
  try {
   await page.waitForFunction(()=>window.TowerboundCloud?.signedIn || !!document.querySelector('.tb-login-message.is-error'),{timeout:12000});
  } catch(error) {
   const authDiagnostic=await page.evaluate(()=>({configured:window.TowerboundCloud?.configured,signedIn:window.TowerboundCloud?.signedIn,status:window.TowerboundCloud?.status?.(),message:document.querySelector('.tb-login-message')?.textContent,buttonDisabled:document.querySelector('[data-action="empty-login"]')?.disabled,lastAuth:window.__tbLastAuth,cloudError:document.querySelector('#tbCloudMessage')?.textContent}));
   process.stderr.write('AUTH DIAGNOSTIC '+name+' '+JSON.stringify(authDiagnostic)+'\\n');
   throw error;
  }
  const authState=await page.evaluate(()=>({signedIn:!!window.TowerboundCloud?.signedIn,configured:window.TowerboundCloud?.configured,status:window.TowerboundCloud?.status?.(),message:document.querySelector('.tb-login-message')?.textContent,lastAuth:window.__tbLastAuth,sessionStorage:localStorage.getItem('__tb_qa_auth_session'),cloudMessage:document.querySelector('#tbCloudMessage')?.textContent}));
  assert.equal(authState.signedIn,true,name+' signs in through the browser auth adapter: '+JSON.stringify(authState));
  await page.waitForFunction(()=>window.TowerboundCloud?.savesReady===true,{timeout:15000});
  await page.waitForSelector('[data-action="new"]');
  assert.equal(await page.locator('.tb-header .tb-account-button').count(),0,name+' has no redundant account button');
  const logo=page.locator('.tb-brand img.game-logo');
  assert.equal(await logo.count(),1,name+' character header shows the JPG TowerBound logo');
  const logoLayout=await logo.evaluate(el=>({width:el.getBoundingClientRect().width,fit:getComputedStyle(el).objectFit,loaded:el.complete&&el.naturalWidth>0}));
  assert.ok(logoLayout.width<=300.5,name+' logo respects its max width');
  assert.equal(logoLayout.fit,'contain',name+' logo preserves aspect ratio');
  assert.ok(logoLayout.loaded,name+' logo JPG loaded');
  await page.locator('[data-action="new"]').first().click();
  assert.equal(await page.locator('[data-class]').count(),7,name+' displays seven playable classes');
  await page.locator('[data-class="assassin"]').click();
  await page.waitForSelector('.tb-create-paths-overview');
  assert.equal(await page.locator('.tb-create-path-grid > *').count(),3,name+' previews all three specialization paths without selecting one at creation');
  await page.locator('#name').fill('Cross QA');
  await page.locator('[data-class="bishop"]').click();
  assert.equal(await page.locator('#name').inputValue(),'Cross QA',name+' preserves the name while changing class');
  assert.equal(await page.locator('.tb-forge-class.is-active').getAttribute('data-class'),'bishop');
  await page.locator('[data-class="assassin"]').click();
  if(await page.locator('[data-creation-gender="female"]').count()){
   await page.locator('[data-creation-gender="female"]').click();
   assert.match(await page.locator('.tb-forge-hero').getAttribute('src'),/female\/assassin\.webp$/);
   await page.locator('[data-creation-gender="male"]').click();
   assert.match(await page.locator('.tb-forge-hero').getAttribute('src'),/base\/assassin-base\.png$/);
   assert.equal(await page.locator('#name').inputValue(),'Cross QA');
  }
  if(viewport.width<500){
   for(const size of [{width:440,height:956},{width:440,height:770}]){
    await page.setViewportSize(size);
    const m=await page.locator('.tb-forge-dialog').evaluate(el=>{
     const h=el.querySelector('.tb-forge-hero').getBoundingClientRect(),b=el.querySelector('.tb-forge-create').getBoundingClientRect();
     return{scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,heroHeight:h.height,heroWidth:h.width,buttonHeight:b.height,overflowing:[...el.querySelectorAll("*")].filter(x=>x.getBoundingClientRect().right>el.getBoundingClientRect().right+2).slice(0,8).map(x=>[x.className,x.getBoundingClientRect().right])};
    });
    console.log('CREATION PREVIEW',size,JSON.stringify(m));
    if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'-initial-'+size.height+'.png'});
    assert.ok(m.scrollWidth<=m.clientWidth+2,name+' creation has no horizontal clipping at '+size.height);
    assert.ok(m.heroWidth>=160&&m.heroHeight>=270,name+' creation retains a large hero at '+size.height);
    assert.ok(m.buttonHeight>=44,name+' create button remains touchable');
   }
   await page.setViewportSize(viewport);
  }

  if(process.env.TB_CREATION_ONLY==="1"){
   for(const size of [{width:440,height:956},{width:440,height:770}]){
    await page.setViewportSize(size);
    for(const id of ['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman']){
     await page.locator('[data-class="'+id+'"]').click();
     const female=page.locator('[data-creation-gender="female"]');
     assert.equal(await female.count(),1,id+' female variant enabled');
     await female.click();
     await page.waitForFunction(()=>[...document.querySelectorAll('.tb-forge-dialog img')].every(i=>i.complete&&i.naturalWidth>0),null,{timeout:15000});
     assert.match(await page.locator('.tb-forge-hero').getAttribute('src'),new RegExp('female/'+id+'\\.webp$'));
     const m=await page.locator('.tb-forge-dialog').evaluate(el=>{
      const r=s=>{const b=el.querySelector(s).getBoundingClientRect();return {x:b.x,y:b.y,bottom:b.bottom,right:b.right,width:b.width,height:b.height}};
      return {scrollHeight:el.scrollHeight,clientHeight:el.clientHeight,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,hero:r('.tb-forge-hero'),actions:r('.tb-forge-actions'),create:r('.tb-forge-create')};
     });
     console.log('CREATION LAYOUT',id,size,JSON.stringify(m));
     if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'-'+id+'-'+size.height+'.png'});
     assert.ok(m.scrollWidth<=m.clientWidth+2&&m.hero.width>=160&&m.hero.height>=270,id+' fits the mobile layout');
     assert.ok(m.create.height>=44&&m.actions.bottom<=size.height+12,id+' actions fit within the screen');
    }
   }
   await page.locator('[data-class="assassin"]').click();
   await page.locator('[data-creation-gender="female"]').click();
   assert.equal(await page.locator('#name').inputValue(),'Cross QA');
  }
  await page.locator('[data-action="confirm-create"]').click();
  await page.waitForFunction(()=>window.TowerboundRework?.state.characters.length===1);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tb-rpg-v2')).characters.length),1,name+' persists the new character');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('#tbRpg .tb-v2');
  // The host exists before the async save hydration; assert the real saved
  // character and its visible name once ready, not the initial empty shell.
  await page.waitForFunction(()=>window.TowerboundRework?.state?.characters?.some(c=>c.name==='Cross QA')&&document.querySelector('#tbRpg')?.innerText.includes('Cross QA'),null,{timeout:10000});
  assert.match(await page.locator('#tbRpg').innerText(),/Cross QA/,name+' restores the saved character after reload');
  if(process.env.TB_CREATION_ONLY==="1"){
   assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].gender),'female');
   await page.waitForFunction(()=>document.querySelector('.tb-selected-hero-art img')?.src.includes('/female/assassin.webp'));
   console.log('Female hero, all seven classes and both screen sizes passed; persisted after reload.');
   return;
  }
  await page.locator('[data-action="play"]').click();
  await page.waitForSelector('[data-action="start"]',{timeout:15000});
  await page.waitForSelector('.tb-lira-orb',{state:'visible',timeout:10000});
  assert.equal(await page.locator('.tb-lira-orb').isVisible(),true,name+' shows Lira launcher on the map after character creation');
  // The actual Lira contract is non-blocking: queue the introduction and signal the orb,
  // then show it only on a deliberate tap (roadmap28 runtime contract).
  await page.waitForSelector('.tb-lira-orb.has-hint',{timeout:7000});
  assert.equal(await page.locator('.tb-lira-pop:not([aria-hidden="true"])').count(),0,name+' does not interrupt the map with Lira');
  await activateTouchAwareControl(page,'.tb-lira-orb',name);
  await page.waitForSelector('.tb-lira-pop:not([aria-hidden="true"])',{timeout:7000});
  assert.match(await page.locator('.tb-lira-pop').innerText(),/Ассасин|ЛИРА|Башн/i,name+' opens the queued first dialogue when requested');
  await auditLiraCloseHit(page,name+' intro');
  await activateTouchAwareControl(page,'.tb-lira-pop .tb-lira-close',name);
  await waitForLiraClosed(page);
  await auditLiraInteractionState(page,name+' after intro close');
  await activateTouchAwareControl(page,'.tb-lira-orb',name);
  await auditLiraInteractionState(page,name+' after orb click');
  await page.waitForSelector('.tb-lira-pop',{timeout:5000});
  assert.match(await page.locator('.tb-lira-pop').innerText(),/ЛИРА|путник|героя/i,name+' opens Lira conversation from the launcher');
  await auditLiraCloseHit(page,name+' manual');
  await activateTouchAwareControl(page,'.tb-lira-pop .tb-lira-close',name);
  await waitForLiraClosed(page);
  await auditLiraInteractionState(page,name+' after manual close');
  await page.locator('[data-action="start"]').click();
  // First entry now offers an explicit ready-made 15-card deck OR manual configuration.
  // Choose configuration and the original starter deck to exercise draft/save/equip.
  await page.waitForSelector('.tb-quick-deck-overlay',{timeout:15000});
  assert.equal(await page.locator('.tb-expedition-overlay').count(),0,name+' requires the player to choose a deck');
  assert.match(await page.locator('.tb-quick-deck-modal').innerText(),/15\/15/);
  await page.locator('[data-quick-deck-configure]').click();
  await page.waitForSelector('#tbRpg .tb-deck-hub',{timeout:15000});
  const originalStarter=await page.evaluate(()=>{const d=window.TowerboundRework?.state?.characters?.[0]?.cardDecks;return d?.list?.find(x=>x.id===d.active);});
  assert.equal(originalStarter?.cards?.length,15,name+' offers a complete starter deck without equipping it');
  if(lite){assert.equal(await page.locator('.tb-expedition-overlay').count(),0,name+' desktop smoke preserves the deck gate');process.stdout.write('PASS '+name+' smoke startup, Lira and deck gate\\n');return;}
  assert.equal(await page.locator('.tb-expedition-overlay').count(),0,name+' blocks expedition entry until a 15-card deck is explicitly equipped');
  if(await page.evaluate(()=>matchMedia("(max-width: 760px), (pointer: coarse)").matches)){
    const editor=page.locator("dialog#tbPocket[open]");
    await editor.waitFor({state:"visible",timeout:10000});
    const action=op=>editor.locator('[data-pk="'+op+'"]');
    assert.equal(await action('slot').count(),15,name+' 15 touch slots');
    const strike=originalStarter.cards.indexOf("strike");
    assert.ok(strike>=0);
    await action("slot").nth(strike).click();
    assert.equal(await action("apply").isDisabled(),true,name+' blocks short deck');
    await editor.locator('[data-pk="card"][data-id="defend"]').click();
    assert.equal(await action("apply").isDisabled(),false,name+' allows completed draft');
    await action("undo").click();
    await action("undo").click();
    await action("menu").click();
    await action("pinMode").click();
    await action("slot").nth(strike).click();
    await editor.locator('.pk-summary').click();
    await editor.locator('[data-pk="build"][data-id="balanced"]').click();
    await action("accept").click();
    assert.equal(await editor.locator(".pk-slot.pinned").count(),1);
    await action("undo").click();
    await action("menu").click();
    await action("hand").click();
    assert.equal(await editor.locator(".pk-five img").count(),5);
    await action("back").click();
    await action("menu").click();
    await editor.locator('[data-pk="cols"][data-id="5"]').click();
    assert.equal(await editor.locator(".pk-grid").evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length),5);
    await action("best").click();
    await editor.locator('footer [data-pk="analysis"]').click();
    await action("suggest").click();
    await action("back").click();
    assert.equal(await editor.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.querySelector(".pk-scroll").clientHeight>80),true,name+" deck fits mobile viewport");
    await action('close').click();
    await editor.waitFor({state:"detached",timeout:5000});
    const restored=await page.evaluate(()=>{const d=window.TowerboundRework.state.characters[0].cardDecks;return {equipped:d.equipped,cards:d.list.find(x=>x.id===d.active).cards,drafts:d.drafts.length};});
    assert.deepEqual(restored,{equipped:null,cards:originalStarter.cards,drafts:0},name+" undo restores starter without equipping");
  }
  await page.locator('[data-deck-card="strike"]').first().click();
  await page.locator('[data-deck-remove="strike"]').click();
  await page.locator(".tb-dkx-close").click();
  await page.locator('[data-deck-card="defend"]').first().click();
  await page.locator('[data-deck-add="defend"]').click();
  await page.locator(".tb-dkx-close").click();
  const deckState=await page.evaluate(()=>{const c=window.TowerboundRework?.state?.characters?.[0],d=c?.cardDecks,active=d?.list?.find(item=>item.id===d.active),draft=d?.drafts?.find(item=>item.id===d.active);return{count:active?.cards?.length||0,savedCards:active?.cards||[],draftCards:draft?.cards||[],draftCount:draft?.cards?.length||0,equipped:d?.equipped||null,active:d?.active||null};});
  assert.equal(deckState.draftCount,15,name+' fills the starter deck draft to the required 15 cards: '+JSON.stringify(deckState));
  assert.equal(deckState.count,15,name+' saved deck remains complete');
  assert.deepEqual(deckState.savedCards,originalStarter.cards,name+' draft does not alter saved deck until explicit Save');
  assert.notDeepEqual(deckState.draftCards,deckState.savedCards,name+' draft changes composition');
  assert.equal(deckState.equipped,null,name+' draft does not automatically equip');
  const saveButton=page.locator('[data-deck-save="'+deckState.active+'"]');
  assert.equal(await saveButton.isDisabled(),false,name+' enables explicit Save for valid draft');
  await saveButton.click();
  await page.waitForFunction(()=>{const d=window.TowerboundRework?.state?.characters?.[0]?.cardDecks;return d?.list?.find(x=>x.id===d.active)?.cards.length===15&&!d.drafts?.find(x=>x.id===d.active);});
  const equipButton=page.locator('.tb-dkx-equipped[data-deck-equip]');
  assert.equal(await equipButton.isDisabled(),false,name+' enables explicit deck selection after reaching 15 cards');
  await equipButton.click();
  await page.waitForFunction(()=>{const c=window.TowerboundRework?.state?.characters?.[0],d=c?.cardDecks;return !!d&&!!d.equipped&&d.equipped===d.active;},{timeout:5000});
  await page.evaluate(()=>window.TowerboundReworkUI.showMap());
  await page.waitForSelector('[data-action="start"]',{timeout:10000});
  await page.locator('[data-action="start"]').click();
  await page.waitForSelector('.tb-expedition-overlay',{timeout:15000});
  assert.equal(await page.locator('[data-action="tower-map-focus"]').count(),1,name+' exposes the current full-screen 250-floor map entry point');
   const mapLayout=await page.evaluate(()=>{
    const toolbar=document.querySelector('[data-panel="tb-tower-hero"]'),grid=document.querySelector('.tb-map-quick-panel'),nav=document.querySelector('.tb-bottom-nav');
    return {toolbarBeforeGrid:!!toolbar&&!!grid&&!!(toolbar.compareDocumentPosition(grid)&Node.DOCUMENT_POSITION_FOLLOWING),
     navButtons:nav?.querySelectorAll('button').length||0,navPointer:getComputedStyle(nav||document.body).pointerEvents,width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth};
   });
   assert.equal(mapLayout.toolbarBeforeGrid,true,name+' places the current Tower hero before map quick actions');
   assert.equal(mapLayout.navButtons,6,name+' exposes the six primary bottom navigation tabs');
   assert.equal(mapLayout.navPointer,'none',name+' prevents bottom navigation taps from leaking through the full-screen expedition map');
   await openTowerMap(page);
   await page.waitForSelector('.tb-tower-map-overlay');
   assert.equal(await page.locator('.tb-tower-floor-node').count(),250,name+' renders all 250 floors in the current full-screen snake map');
   await closeTowerMap(page);
   assert.equal(await page.locator('.tb-weekly-panel').count(),1,name+' shows the weekly task panel on the Tower map');
   assert.equal(await page.locator('.tb-weekly-panel > div.tb-weekly-tasks > article.tb-system-row').count(),7,name+' lists all seven weekly tasks');
   assert.equal(await page.locator('.tb-weekly-panel [data-artisan-contract]').count(),2,name+' lists both separate artisan contracts');
   assert.match(await page.locator('.tb-weekly-panel summary').first().textContent(),/ЕЖЕНЕДЕЛЬНЫЕ ЗАДАНИЯ/,name+' labels the weekly task panel in Russian');
   const weeklyFixture=await page.evaluate(()=>{
    const state=window.TowerboundRework.state,c=state.characters[0],quest=window.TowerboundRework.weeklySnapshot(c.id)[0];
    state.account.weekly.progress[quest.metric]=quest.target;const silver=c.silver;window.TowerboundReworkUI.showMap();return{id:quest.id,silver,reward:quest.reward.silver||0};
   });
   // The weekly panel sits inside the collapsed "extra systems" block on the map screen; open it the way a player would.
   await page.evaluate(()=>document.querySelectorAll('details').forEach(d=>{d.open=true;}));
   await page.locator('[data-weekly-claim="'+weeklyFixture.id+'"]').click();
   await page.waitForFunction(id=>window.TowerboundRework.state.account.weekly.claimed.includes(id),weeklyFixture.id,{timeout:5000});
   assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].silver),weeklyFixture.silver+weeklyFixture.reward,name+' claims a completed weekly reward exactly once');
   assert.equal(await page.locator('.tb-achievements-panel').count(),1,name+' shows the achievement panel on the Tower map');
   const achievementIds=await page.evaluate(()=>window.TowerboundRework.balance.achievements.achievements.map(a=>a.id).sort());
   assert.equal(achievementIds.length,33,name+' loads thirty original achievements and three medals');
   assert.deepEqual(await page.locator('.tb-achievement-list .tb-achievement-row').evaluateAll(rows=>rows.map(r=>r.dataset.achievementId).sort()),achievementIds,name+' renders every configured achievement once');
   const achievementFixture=await page.evaluate(()=>{
    const c=window.TowerboundRework.state.characters[0],entry=window.TowerboundRework.balance.achievements.achievements[0];c.stats.stages_cleared=1;const silver=c.silver;window.TowerboundReworkUI.showMap();return{id:entry.id,silver,reward:entry.reward.silver||0};
   });
   await page.evaluate(()=>document.querySelectorAll('details').forEach(d=>{d.open=true;}));
   await page.locator('[data-achievement-claim="'+achievementFixture.id+'"]').click();
   await page.waitForFunction(id=>window.TowerboundRework.state.characters[0].achievements.includes(id),achievementFixture.id,{timeout:5000});
   assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].silver),achievementFixture.silver+achievementFixture.reward,name+' claims a completed achievement reward exactly once');
   if(viewport.width===390&&name==='Chromium'){
    const launch=page.locator('#tbRpg [data-way-launch]').first();
    await page.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=false));
    await launch.evaluate(n=>n.scrollIntoView({block:'center'}));
    await page.waitForTimeout(380);
    await launch.click({timeout:4000});
    const guide=page.locator('#tbWayList');
    await guide.waitFor({timeout:4000});
    for(const [width,height] of [[320,568],[375,812],[440,956],[390,844]]){
     await page.setViewportSize({width,height});
     await page.waitForTimeout(220);
     const metrics=await guide.evaluate(d=>{
      const r=d.getBoundingClientRect(),m=d.querySelector('main');
      return {right:r.right,bottom:r.bottom,width:innerWidth,height:innerHeight,overflow:m.scrollWidth-m.clientWidth,
       clickable:[...d.querySelectorAll('button[data-way]')].every(e=>{const box=e.getBoundingClientRect();return e.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))})}
     });
     console.log('WAYTEST',width,JSON.stringify(metrics));
     assert(metrics.right<=metrics.width+1&&metrics.bottom<=metrics.height+1&&metrics.overflow<=1&&metrics.clickable);
    }
    await guide.locator('[data-way="tour"]').click({timeout:4000});
    const tip=page.locator('#tbWay');
    await tip.waitFor({timeout:4000});
    await page.locator('#tbGlobalBottomNav [data-nav-tab=profile]').click({timeout:4000});
    await page.evaluate(()=>window.TowerboundReworkUI.openProfileTab('gear'));
    await page.waitForTimeout(420);
    assert(await tip.evaluate(t=>{
     const buttons=[...t.querySelectorAll('button')];
     return t.getBoundingClientRect().bottom<=document.querySelector('#tbGlobalBottomNav').getBoundingClientRect().top &&
       buttons.every(b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}) &&
       t.querySelector('[data-way=move] svg') && t.scrollWidth<=t.clientWidth+1;
    }), 'Tour controls remain accessible above mobile navigation');
    await tip.locator('[data-way=move]').click({timeout:4000});
    await tip.locator('[data-way=pause]').first().click({timeout:4000});
    await tip.waitFor({state:'hidden',timeout:3000});
    await page.evaluate(()=>{
     window.__socialNotices={tb_friend_requests_list:{incoming:[{id:'sample'}]},tb_hero_guild_snapshot:{member:true,guild:{id:'qa'},boss:{hp:30}},tb_hero_guild_class_task_status:{mine:{active_match:true,target:1,progress:1}}};
     window.__oldUnread=window.TowerboundChat.unread;window.TowerboundChat.unread=()=>1;
     document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.locator('#tbGlobalBottomNav [data-nav-tab=community]').click({timeout:4000});
    for(const [place,label] of [['guild','Рейд · Задания'],['duels','Заявки']]){
     const dot=page.locator('#socPanel .cit-tile[data-place="'+place+'"] .tb-way-dot');
     await dot.waitFor({timeout:5500});
     assert(await dot.evaluate((e,label)=>{
      const r=e.getBoundingClientRect(),b=e.parentElement,box=b.getBoundingClientRect();
      return e.textContent.includes(label)&&r.left>=box.left&&r.right<=box.right&&r.top>=box.top&&r.bottom<=box.bottom&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
     },label),'Visible, tappable community tile for '+place);
    }
    await page.locator('#socPanel .way-inbox').click({timeout:4000});
    await page.locator('#tbChatPanel [data-chat-tab=pm].is-active').waitFor({timeout:4000});
    await page.evaluate(()=>{
     window.TowerboundChat.close();window.TowerboundChat.unread=window.__oldUnread;
     window.__socialNotices=null;document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.locator('#socPanel .tb-way-dot').first().waitFor({state:'detached',timeout:5000});
    await page.waitForFunction(()=>!document.querySelector('#tbGlobalBottomNav [data-nav-tab=community] .tb-way-dot'),null,{timeout:4000});
    console.log('SOCIAL_NOTICE_PATHS_OK');
    await page.evaluate(()=>window.TowerboundSocial.close());
    const shopBefore=await page.evaluate(()=>{
     const account=window.TowerboundRework.state.account;
     account.diamonds=20;
     window.TowerboundReworkUI.openProfileTab("merchant");
     return account.unlockedCards.length;
    });
    const spin=page.locator('[data-tome-spin]');
    await spin.click({timeout:4000});
    const tome=page.locator('dialog.tm-dialog[open]');
    await tome.waitFor({timeout:4000});
    await page.evaluate(()=>document.querySelector('[data-tome-spin]').click());
    const drops=await page.evaluate(()=>{
     const a=window.TowerboundRework.state.account;
     return {balance:a.diamonds,tier:a.lastCardTome.tier,ids:a.lastCardTome.items.map(x=>x.id),owned:a.unlockedCards};
    });
    assert.equal(drops.balance,10);
    assert.equal(drops.ids.length,[2,5,7,10,5][drops.tier]);
    assert(drops.owned.length>=shopBefore&&drops.ids.every(id=>drops.owned.includes(id)));
    await tome.locator('[data-tm=open]').click({timeout:4000});
    await tome.locator('[data-tm=next]').click({timeout:4000});
    await tome.locator('.tm-show figure img').waitFor({timeout:4000});
    await tome.locator('[data-tm=all]').click({timeout:4000});
    assert.equal(await tome.locator('.tm-row').count(),drops.ids.length);
    assert(await tome.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().bottom<=innerHeight+1));
    await tome.locator('footer [data-tm=close]').click({timeout:4000});
    await page.locator('[data-tome-last]').click({timeout:4000});
    await tome.locator('footer [data-tm=close]').click({timeout:4000});
    assert.equal(await page.evaluate(()=>window.TowerboundRework.state.account.diamonds),10);
    console.log("TOME_SPIN_OK",drops.tier,drops.ids.length);
    await page.locator('#tbGlobalBottomNav [data-nav-tab=map]').click({timeout:4000});
   }
   await page.locator('[data-action="bottom-profile"]').click();
   const profileTabIds=await page.evaluate(()=>[...new Set([...document.querySelectorAll('[data-tab]')].map(e=>e.dataset.tab))]);
   for(const tab of ['stats','talents','skills','gear','craft'])assert.ok(profileTabIds.includes(tab),name+' exposes profile destination '+tab);
   for(const tab of ['stats','talents','skills','gear','craft']){
    const tabButton=page.locator('[data-tab="'+tab+'"]:visible').first();
    // The talent destination is a full-screen overlay; dispatch the delegated UI click directly
    // so mobile viewport hit-testing/scrolling cannot land on the nested profile-card content.
    if(tab==='talents'){
     // The profile card's real click path is covered by rpg-smoke.cjs; use the public
     // navigation entry point here to isolate the cross-engine tree render/layout check.
     await page.evaluate(value=>window.TowerboundReworkUI.openProfileTab(value),tab);
     const treeMounted=await page.evaluate(()=>({shell:!!document.querySelector('#tbRpg .tb-talent-tiers'),canvas:!!document.querySelector('#tbRpg .tb-tn-tiers')}));
     assert.ok(treeMounted.shell&&treeMounted.canvas,name+' synchronously mounts the talent tree shell and canvas');
    }else await tabButton.evaluate(button=>button.click());
    if(tab==='stats'){await page.waitForSelector('.tb-stats-screen');await page.locator('[data-action="stats-close"]').click();}
    else if(tab==='talents'){await page.waitForTimeout(100);const canvasMetrics=await page.evaluate(()=>{const canvas=document.querySelector('#tbRpg .tb-tn-tiers');if(!canvas)return null;const r=canvas.getBoundingClientRect(),s=getComputedStyle(canvas);return{width:r.width,height:r.height,display:s.display,visibility:s.visibility,backingWidth:canvas.width,backingHeight:canvas.height};});assert.ok(canvasMetrics&&canvasMetrics.width>0&&canvasMetrics.height>0&&canvasMetrics.display!=='none'&&canvasMetrics.visibility!=='hidden',name+' talent tree canvas has a visible layout box: '+JSON.stringify(canvasMetrics));const treeLayout=await page.evaluate(()=>{const shell=document.querySelector('#tbRpg .tb-talent-tiers');return shell?{width:shell.clientWidth,scrollWidth:shell.scrollWidth,height:shell.clientHeight}:null;});assert.ok(treeLayout&&treeLayout.scrollWidth<=treeLayout.width+2,name+' talent tree has no horizontal overflow: '+JSON.stringify(treeLayout));await page.evaluate(()=>window.TowerboundReworkUI.openProfileTab('extra'));await page.waitForFunction(()=>!!document.querySelector('.tb-hero-hall .tb-hall-tiles'),undefined,{timeout:10000});}
    else await page.waitForFunction(()=>{const body=document.querySelector('.tb-profile-content');return !!body&&body.innerText.trim().length>20;},{timeout:10000});
    assert.equal(await page.locator('#socPanel').count(),0,name+' keeps the '+tab+' profile destination isolated from social click handling');
    if(tab!=='talents')await auditTextLayout(page,'#tbRpg',name+' profile '+tab);
   }
   await page.locator('[data-action="bottom-progress"]').click();
   await page.waitForFunction(()=>{const panel=document.querySelector('#tbProgressionOverlay');return !!panel&&!panel.hidden;},{timeout:10000});
   assert.deepEqual(await page.locator('#tbProgressionOverlay .tbp-tabs [role="tab"]').evaluateAll(els=>els.map(e=>e.dataset.progressTab)),['progress','lore','discoveries'],name+' shows Progress, Lore and Discoveries tabs');
   await auditTextLayout(page,'#tbProgressionOverlay',name+' meta progress');
   await activateTouchAwareControl(page,'#tbProgressionOverlay [data-progress-tab="lore"]',name);
   const lore=page.locator('#tbProgressionOverlay .tbp-content .tb-lore-exact');
   await lore.waitFor({state:'visible',timeout:5000});
   assert.equal(await page.locator('#tbProgressionOverlay [data-progress-tab="lore"]').getAttribute('aria-selected'),'true',name+' selects the lore tab');
   assert.match(await lore.innerText(),/дневник лиры|записи лиры|история лиры/i,name+' opens Lira’s diary in the lore section');
   await auditTextLayout(page,'#tbProgressionOverlay',name+' lore');
   await page.locator('#tbProgressionOverlay [data-tbp="close"]').first().evaluate(element=>element.click());
   await page.waitForFunction(()=>document.querySelector('#tbProgressionOverlay')?.hidden===true);
   await page.locator('[data-action="bottom-profile"]').click();
   await page.locator('[data-tab="craft"]').first().click();
   await page.locator('[data-action="open-workshop"]').click();
   await page.waitForFunction(()=>{const panel=document.querySelector('#tbProgressionOverlay');return !!panel&&!panel.hidden;},{timeout:10000});
   assert.equal(await page.locator('#tbProgressionOverlay [data-progress-tab]').count(),5,name+' Workshop has exactly five tabs');
   await activateTouchAwareControl(page,'#tbProgressionOverlay [data-progress-tab="market"]',name);
   assert.match(await page.locator('#tbProgressionOverlay .tbp-content').innerText(),/Чёрный рынок/,name+' opens the Black Market tab');
   await auditTextLayout(page,'#tbProgressionOverlay',name+' workshop');
   await page.evaluate(()=>localStorage.setItem('tb-progression-lang','en'));
   await activateTouchAwareControl(page,'#tbProgressionOverlay [data-progress-tab="market"]',name);
   const russianWorkshopText=await page.locator('#tbProgressionOverlay').innerText();
   assert.match(russianWorkshopText,/Чёрный рынок/,name+' keeps workshop labels in Russian');
   assert.doesNotMatch(russianWorkshopText,/Workshop|Black Market|Progression & Chronicles/,name+' does not expose English interface labels');
   assert.equal(await page.locator('#tbProgressionOverlay [data-tbp="language"]').count(),0,name+' does not offer a non-Russian interface switch');
   await page.evaluate(()=>localStorage.removeItem('tb-progression-lang'));
   const progressClose=page.locator('#tbProgressionOverlay [data-tbp="close"]:not(.tbp-shade)').last();
    assert.equal(await progressClose.count(),1,name+' progression overlay exposes one real close control');
    if(String(name).startsWith('WebKit'))await progressClose.evaluate(element=>element.click());else await progressClose.click();
   await page.waitForFunction(()=>document.querySelector('#tbProgressionOverlay')?.hidden===true);
   await page.locator('[data-action="bottom-profile"]').click();
   await page.locator('[data-tab="gear"]').first().click();
   const equipmentScreen=page.locator('.tb-equipment-screen');
   assert.equal(await equipmentScreen.count(),1,name+' opens the current nine-slot equipment screen');
   assert.equal(await equipmentScreen.locator('.tb-paper-slot').count(),9,name+' renders all nine equipment slots');
   assert.equal(await equipmentScreen.locator('.tb-forge-set-panel').count(),1,name+' renders specialization set summary');
   await equipmentScreen.locator('.tb-forge-set-panel>summary').click();
   assert.equal(await equipmentScreen.locator('.tb-equipment-set-milestone:visible').count(),3,name+' expands all three real set milestones');
   await equipmentScreen.locator('.tb-forge-set-panel>summary').click();
   assert.match(await equipmentScreen.locator('.tb-forge-power').innerText(),/Боевая мощь/i,name+' labels live combat power clearly');
   await page.locator('.tb-forge-subnav [data-tab="bag"]').click();
   assert.equal(await page.locator('.tb-inv-tools').count(),1,name+' opens the current backpack tools panel');
   assert.equal(await page.locator('#socPanel').count(),0,name+' keeps equipment and backpack navigation isolated from social click handling');
await page.locator('[data-action="bottom-progress"]').click();
   await page.waitForFunction(()=>{const panel=document.querySelector('#tbProgressionOverlay');return !!panel&&!panel.hidden;},{timeout:10000});
   const progressLayout=await page.locator('#tbProgressionOverlay .tbp-content').evaluate(el=>({display:getComputedStyle(el).display,width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,content:el.innerText.trim().length}));
   assert.ok(['block','flex','grid'].includes(progressLayout.display),name+' progression content uses a visible layout mode');
   assert.ok(progressLayout.width>Math.min(viewport.width*.75,900)&&progressLayout.height>150&&progressLayout.content>80,name+' progression content is visibly laid out: '+JSON.stringify(progressLayout));
   assert.equal(await page.locator('#tbProgressionOverlay .tbp-tabs [role="tab"]').count(),3,name+' progress navigation is isolated from the social overlay');
   const progressCloseButton=page.locator('#tbProgressionOverlay [data-tbp="close"]:not(.tbp-shade)').last();if(String(name).startsWith('WebKit'))await progressCloseButton.evaluate(element=>element.click());else await progressCloseButton.click();
   await page.waitForFunction(()=>document.querySelector('#tbProgressionOverlay')?.hidden===true);
   await page.locator('[data-action="bottom-shop"]').click();
   assert.equal(await page.locator('.tb-shop-overlay').count(),1,name+' opens the current shop overlay from bottom navigation');
   const shopLayout=await page.locator('.tb-shop-panel').evaluate(el=>({display:getComputedStyle(el).display,width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,content:el.innerText.trim().length,products:el.querySelectorAll('.tb-shop-item').length}));
   assert.ok(['block','flex','grid'].includes(shopLayout.display),name+' shop panel uses a visible layout mode');
   await auditTextLayout(page,'.tb-shop-overlay',name+' shop');
   assert.ok(shopLayout.width>viewport.width*.75&&shopLayout.height>180&&shopLayout.content>80,name+' shop content is visibly laid out: '+JSON.stringify(shopLayout));
   assert.ok(shopLayout.products>0,name+' renders purchasable shop products');
   await page.locator('[data-shop-close]').click();
   await page.locator('#tbGlobalBottomNav [data-action="bottom-account"]').click();
   assert.equal(await page.locator('.tb-account-settings').count(),1,name+' opens account settings from bottom navigation');
   await auditTextLayout(page,'.tb-account-settings',name+' account settings');
   await page.locator('[data-action="bottom-map"]').click();
   await page.waitForSelector('[data-panel="tb-tower-hero"]');
  fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});
  const towerHomeLayout=await page.evaluate(()=>{
   const root=document.querySelector('#tbRpg .tb-v2[data-screen="map"]'),screen=root?.querySelector('.tb-map-screen');
   const rect=el=>{const r=el.getBoundingClientRect();return{left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),height:Math.round(r.height)};};
   const nodes=[...screen?.querySelectorAll('.tb-map-top,[data-panel="tb-tower-hero"],.tb-run-difficulty,.tb-map-quick-panel,.tb-seasonal-status,.tb-system-card,.tb-chapter-card,.tb-run-modifier-panel')||[]];
   const bounds=screen?.getBoundingClientRect(),offenders=[...(screen?.querySelectorAll('*')||[])].map(el=>({tag:el.tagName,className:typeof el.className==='string'?el.className:'',rect:rect(el),scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,overflowX:getComputedStyle(el).overflowX})).filter(item=>item.rect.right>(bounds?.right||0)+1||item.rect.left<(bounds?.left||0)-1||item.scrollWidth>item.clientWidth+1).slice(0,18);
   const topbar=screen?.querySelector('.tb-home-topbar'),topbarStyle=topbar?(()=>{const chain=[];let el=topbar;for(let i=0;el&&i<9;i++,el=el.parentElement){const cs=getComputedStyle(el);chain.push({tag:el.tagName,className:typeof el.className==='string'?el.className:'',rect:rect(el),display:cs.display,position:cs.position,width:cs.width,minWidth:cs.minWidth,maxWidth:cs.maxWidth,gridColumns:cs.gridTemplateColumns,gridAreas:cs.gridTemplateAreas,flex:cs.flex,transform:cs.transform,boxSizing:cs.boxSizing,overflowX:cs.overflowX});}return chain;})():[];
   return{viewport:{width:innerWidth,height:innerHeight},screen:screen?rect(screen):null,scrollWidth:screen?.scrollWidth||0,clientWidth:screen?.clientWidth||0,offenders,topbarStyle,
    panels:nodes.map(el=>({className:el.className,rect:rect(el),rightOverflow:el.getBoundingClientRect().right>innerWidth+1}))};
  });
  console.log('TOWER HOME LAYOUT AUDIT',JSON.stringify(towerHomeLayout));
  assert.ok(towerHomeLayout.screen&&towerHomeLayout.scrollWidth<=towerHomeLayout.clientWidth+1,name+' tower home renders its screen container');
  assert.ok(!towerHomeLayout.panels.some(panel=>panel.rightOverflow),name+' tower home panels stay inside viewport');
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.waitForTimeout(120);
  await page.screenshot({path:path.join(root,'artifacts','tower-home-'+name+'-'+viewport.width+'x'+viewport.height+'.png'),fullPage:true,animations:'disabled'});
  // Exercise the map's dynamic antidote purchase button, not just its static handler.
  await page.evaluate(()=>{
   const c=window.TowerboundRework?.state?.characters?.[0];
   if(!c)throw new Error('Antidote QA character is missing');
   c.progress.highestEver=13;c.progress.currentStage=1;c.run.active=true;c.run.stage=null;c.run.campStopsUsed=[13];
   c.silver=100;c.bag=(c.bag||[]).filter(item=>item.type!=="antidote");
   window.TowerboundReworkUI.showMap();
  });
  await openTowerMap(page);
  await selectTowerFloor(page,13);
  await closeTowerMap(page);
  const antidoteBought=await page.evaluate(()=>{
   const engine=window.TowerboundRework,c=engine?.state?.characters?.[0];
   if(!engine||!c)return false;
   try{engine.purchase(c.id,"silver","antidote");return true;}catch(error){return false;}
  });
  assert.equal(antidoteBought,true,name+' purchases antidote through the engine economy API');
  await page.waitForFunction(()=>{
   const c=window.TowerboundRework?.state?.characters?.[0];
   return c?.silver===85&&(c.bag||[]).some(item=>item.type==="antidote"&&Number(item.quantity||1)===1);
  },{timeout:5000});
  const antidotePurchase=await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return{silver:c.silver,quantity:c.bag.filter(item=>item.type==="antidote").reduce((sum,item)=>sum+Number(item.quantity||0),0)};});
  assert.deepEqual(antidotePurchase,{silver:85,quantity:1},name+' buys one antidote for exactly 15 silver');
  await openTowerMap(page);
   // Exercise all three camp services through the current full-screen tower map.
   await page.evaluate(()=>{
    const c=window.TowerboundRework?.state?.characters?.[0];if(!c)throw new Error('Camp QA character is missing');
    c.progress.highestEver=40;c.progress.currentStage=41;c.run.active=true;c.run.stage=null;c.run.campStopsUsed=[];c.run.playerHp=1;c.silver=100;
    c.deck=[{id:'strike',instanceId:'camp-rest-strike',type:'attack',cost:1,effects:{damage:6},description:'6 урона'}];c.hand=[];c.discard=[];c.exhaustPile=[];c.cardDeckVersion=3;
    window.TowerboundReworkUI.showMap();
   });
   await openTowerMap(page);
   await selectTowerFloor(page,40);
   await page.locator('.tb-camp-overlay [data-camp-rest]').click();
   await page.waitForFunction(()=>{const c=window.TowerboundRework?.state?.characters?.[0];return c?.run?.campStopsUsed?.includes(40)&&c.run.playerHp>1;},{timeout:5000});
   await page.evaluate(()=>{
    const c=window.TowerboundRework.state.characters[0];c.progress.highestEver=50;c.progress.currentStage=51;c.run.campStopsUsed=[];c.run.playerHp=1;c.silver=100;
    c.deck=[{id:'strike',instanceId:'camp-forge-strike',type:'attack',cost:1,effects:{damage:6},description:'6 урона'}];c.hand=[];c.discard=[];c.exhaustPile=[];c.cardDeckVersion=3;
    window.TowerboundReworkUI.showMap();
   });
   await selectTowerFloor(page,50);
   await page.locator('.tb-camp-overlay [data-camp-forge]').click();
   await page.locator('.tb-camp-overlay [data-camp-upgrade]').first().click();
   await page.waitForFunction(()=>window.TowerboundRework?.state?.characters?.[0]?.deck?.some(card=>card.instanceId==='camp-forge-strike'&&card.isUpgraded),{timeout:5000});
   await page.evaluate(()=>{
    const c=window.TowerboundRework.state.characters[0];c.progress.highestEver=60;c.progress.currentStage=61;c.run.campStopsUsed=[];c.silver=100;
    const ids=window.TowerboundRework.equippedSavedDeck(c.id).cards;
    c.run.deckCardIds=ids.slice();
    const DB=window.TowerboundCards.database;c.deck=ids.map((id,i)=>({...structuredClone(DB[id]),instanceId:'camp-protected-'+i}));c.deck.push({...structuredClone(DB.strike),instanceId:'camp-remove-strike'});c.hand=[];c.discard=[];c.exhaustPile=[];c.cardDeckVersion=3;
    window.TowerboundReworkUI.showMap();
   });
   await selectTowerFloor(page,60);
   await page.locator('.tb-camp-overlay [data-camp-remove-open]').click();
   await page.locator('.tb-camp-overlay [data-camp-remove="camp-remove-strike"]').click();
   await page.waitForFunction(()=>{const c=window.TowerboundRework?.state?.characters?.[0];return c?.silver===50&&c.deck.length===15&&!c.deck.some(card=>card.instanceId==='camp-remove-strike')&&c.run.campStopsUsed.includes(60);},{timeout:5000});
  await selectTowerFloor(page,1);
  await closeTowerMap(page);
  await page.evaluate(()=>{
   const c=window.TowerboundRework.state.characters[0];
   c.run.active=false;c.run.stage=null;c.run.campStopsUsed=[];c.run.mapEvents={1:null};c.run.completedMapEvents=[];c.run.pendingTrial=null;c.run.pendingChampion=null;c.silver=100;c.bag=c.bag.filter(item=>item.type!=="antidote");
   window.TowerboundReworkUI.showMap();
   Math.random=()=>.5;
  });
  await page.locator('[data-action="start"]').click();
  // The equipped 15-card deck enters the expedition directly; no forced deck-confirmation screen.
  await page.waitForSelector('.tb-expedition-overlay',{timeout:15000});
  // Build the multi-enemy scenario through the same engine API used by the live expedition UI.
  await page.evaluate(()=>{
   const engine=window.TowerboundRework,original=engine.setExpeditionEncounter.bind(engine);
   engine.setExpeditionEncounter=(...args)=>{
    const plan=original(...args),character=engine.state.characters.find(item=>item.id===engine.state.activeCharacterId),stage=character?.run?.stage;
    // The live portal encounter upgrades its first mob into a solo champion.
    // Keep this fixture multi-enemy so the existing reload/target regression checks remain meaningful.
    if(args[1]==="elite"&&character?.run?.pendingChampion?.portalRift)character.run.pendingChampion=null;
    if(plan?.mobs?.length&&stage){
     const second=JSON.parse(JSON.stringify(plan.mobs[0]));
     second.index=1;second.name=(second.name||"Враг")+" · второй";
     plan.mobs.push(second);plan.count=2;
     stage.mobs=JSON.parse(JSON.stringify(plan.mobs));stage.count=2;
    }
    return plan;
   };
   const character=engine.state.characters.find(item=>item.id===engine.state.activeCharacterId),map=character?.run?.expeditionMap,first=map&&window.TowerboundExpeditionMap.availableNodes(map)[0];
   if(!first)throw new Error('Expedition QA fixture has no reachable first node');
   first.type='event';first.eventKind='destroy_portal';first.label='Осквернённый портал';
  });
  // Exercise the real event modal and its destructive-portal battle action.
  // This is the regression path that previously left the event layer covering the arena.
  if(await page.locator('.tb-living-tower').count()){
   const card=page.locator('.tb-living-tower .tb-lt-card').first();
   await card.waitFor({state:'visible',timeout:5000});
   const id=await card.getAttribute('data-living-choice');
   await card.evaluate(button=>button.click());
   const confirm=page.locator('.tb-living-tower .tb-lt-enter');
   assert.equal(await confirm.getAttribute('data-expedition-node'),id,'room preview selects the injected portal fixture without entering');
   await confirm.evaluate(button=>button.click());
  }else{
   const nextNode=page.locator('.tb-expedition-overlay .tb-expedition-node:not([disabled])').first();
   await nextNode.waitFor({state:'visible',timeout:5000});
   await nextNode.evaluate(button=>button.click());
  }
  const destroyPortal=page.locator('.tb-map-event-overlay [data-expedition-node-action="destroy-portal"]');
  await destroyPortal.waitFor({state:'visible',timeout:5000});
  await destroyPortal.click();
  await page.waitForSelector('.new-battle-wrap',{timeout:10000});
  await page.waitForFunction(()=>!document.querySelector('.tb-map-event-overlay')&&!document.querySelector('.tb-expedition-overlay')&&!!document.querySelector('[data-action="end-turn"]'),null,{timeout:10000});
  assert.equal(await page.locator('.tb-map-event-overlay').count(),0,name+' removes the event modal before the portal battle is shown');
  assert.equal(await page.locator('.tb-expedition-overlay').count(),0,name+' removes the expedition map before the portal battle is shown');
  await page.waitForSelector('[data-action="end-turn"]',{timeout:10000});
  assert.equal(await page.locator('[data-action="end-turn"]').count(),1,name+' renders one End Turn button');
  assert.equal(await page.locator('.new-enemy-item').count(),2,name+' combat is created with two live enemies through the expedition engine');
  // Reproduce a legacy save with an arena snapshot intact but empty card piles, without mutating the private battle snapshot.
  await page.evaluate(()=>{
   const c=window.TowerboundRework.state.characters.find(item=>item.id===window.TowerboundRework.state.activeCharacterId);
   if(!c?.run?.stage?.uiBattleSnapshot||c.run.stage.uiBattleSnapshot.enemies?.length!==2)throw new Error('Live two-enemy battle snapshot was not created');
   c.deck=[];c.hand=[];c.discard=[];c.exhaustPile=[];c.cardDeckVersion=3;
  });
  // The normal pause action calls the game's save() routine, which snapshots the real in-memory battle and empty legacy card piles.
  await page.locator('[data-action="pause"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-action="pause"]')?.getAttribute('aria-label')==='Продолжить бой',{timeout:5000});
  await page.evaluate(async()=>{
   const state=window.TowerboundRework.state,c=state.characters.find(item=>item.id===state.activeCharacterId),snapshot=c?.run?.stage?.uiBattleSnapshot;
   if(snapshot?.enemies?.length!==2)throw new Error('The normal battle save did not preserve both live enemies');
   if(snapshot.cardState?.deck?.length||snapshot.cardState?.hand?.length||snapshot.cardState?.discard?.length)throw new Error('Legacy empty card piles were not saved as expected');
   sessionStorage.setItem('tb-smoke-expected-enemy-count','2');
   if(window.TowerboundCloud?.signedIn&&window.TowerboundCloud?.savesReady){
    const flushed=await window.TowerboundCloud.flushSave();
    if(!flushed)throw new Error('Could not flush the actual two-enemy battle snapshot to cloud storage');
   }
  });
  await page.reload();
  await page.waitForSelector('.tb-hero-roster [data-pick]',{timeout:15000});
  assert.equal(await page.locator('.new-battle-wrap').count(),0,name+' returns to character selection before exposing a saved battle');
  await page.locator('.tb-selected-hero-panel .tb-enter-tower[data-action="play"]').click();
  await page.waitForSelector('[data-action="start"]',{timeout:10000});
  await page.locator('[data-action="start"]').click();
  await page.waitForSelector('.new-battle-wrap',{timeout:15000});
  await page.waitForFunction(()=>document.querySelectorAll('#cardHand .v2-card').length===5&&document.querySelector('[data-action="end-turn"]')&&!document.querySelector('[data-action="end-turn"]').disabled,{timeout:10000});
  assert.equal(await page.locator('.new-enemy-item').count(),2,name+' restores both original enemies instead of creating a one-enemy arena');
  assert.equal(await page.locator('#cardHand .v2-card').count(),5,name+' restores five playable cards when a legacy battle save has an empty hand');
  assert.equal(await page.locator('[data-action="end-turn"]:disabled').count(),0,name+' restores player input for a legacy battle save');

  // Keep the combat fixture alive across all three browsers: no lethal enemy damage or early poison victory.
  await page.evaluate(()=>{
   const character=window.TowerboundRework?.state?.characters?.find(item=>item.id===window.TowerboundRework.state.activeCharacterId),stage=character?.run?.stage,snapshot=stage?.uiBattleSnapshot;
   if(!snapshot||!Array.isArray(snapshot.enemies)||snapshot.enemies.length<2){
    let persisted=null;try{persisted=JSON.parse(localStorage.getItem('tb-rpg-v2')||'null');}catch(_){}
    const savedCharacter=persisted?.characters?.find(item=>item.id===character?.id);
    const expectedEnemyCount=sessionStorage.getItem('tb-smoke-expected-enemy-count');
    throw new Error('Combat fixture did not expose two live enemies after reload: '+JSON.stringify({stageMobCount:stage?.mobs?.length,stageCount:stage?.count,snapshotEnemyCount:snapshot?.enemies?.length,characterId:character?.id,expectedEnemyCount,persistedMobCount:savedCharacter?.run?.stage?.mobs?.length,persistedEnemyCount:savedCharacter?.run?.stage?.uiBattleSnapshot?.enemies?.length}));
   }
   for(const enemy of snapshot.enemies){
    enemy.hp=100000;enemy.maxHp=Math.max(100000,Number(enemy.maxHp)||0);enemy.alive=true;enemy.dead=false;
    for(const key of Object.keys(enemy))if(/^(damage|attackDamage|damagePerHit|power|dmg)$/i.test(key)&&Number.isFinite(Number(enemy[key])))enemy[key]=0;
    if(enemy.intent&&typeof enemy.intent==='object')for(const key of Object.keys(enemy.intent))if(/damage|attack|power|dmg/i.test(key)&&Number.isFinite(Number(enemy.intent[key])))enemy.intent[key]=0;
   }
   for(const mob of stage.mobs||[]){mob.hp=100000;mob.maxHp=Math.max(100000,Number(mob.maxHp)||0);mob.alive=true;mob.dead=false;for(const key of Object.keys(mob))if(/^(damage|attackDamage|damagePerHit|power|dmg)$/i.test(key)&&Number.isFinite(Number(mob[key])))mob[key]=0;}
  });
  // Full-screen onboarding is intentionally disabled; it must never intercept combat input.
  assert.equal(await page.locator('.tb-turn-tutorial').count(),0,name+' does not show a blocking battle tutorial');
  assert.equal(await page.locator('.v2-card').count(),5,name+' draws five cards at the start of the turn');
  const attack=page.locator('#cardHand .v2-card.attack:not([disabled])').first();
  assert.ok(await attack.count(),name+' has a playable attack card');
  await attack.click();
  await page.waitForFunction(()=>document.querySelectorAll('.new-hand-row .v2-card').length===4,{timeout:10000});
  // The actual played card must produce a touchable receipt. Keep the hero panel full-width.
  const historyRail=page.locator('.tb-card-history-rail'),heroReceipt=historyRail.locator('.tb-card-history-mini.is-hero').first();
  await heroReceipt.waitFor({state:'attached',timeout:5000});
  await openNativeCardHistory(page,name);
  await heroReceipt.waitFor({state:'visible',timeout:5000});
  const screenRect=page.viewportSize(),historyFits=await historyRail.evaluate(nativeHistoryFits,screenRect);
  assert.ok(historyFits,name+' history fits its actual disclosure and viewport');
  await activateTouchAwareControl(page,'.tb-card-history-mini.is-hero',name);
  await page.locator('.tb-card-history-dialog').waitFor({state:'visible',timeout:5000});
  assert.match(await page.locator('.tb-card-history-dialog').innerText(),/Урон.*?\d+/s,name+' receipt reports actual damage');
  await activateTouchAwareControl(page,'.tb-card-history-close',name);
  await page.locator('.tb-card-history-dialog').waitFor({state:'detached',timeout:5000});
  await closeNativeCardHistory(page);
  await page.locator('[data-action="end-turn"]').click();
  await page.waitForFunction(()=>{const button=document.querySelector('[data-action="end-turn"]');return button&&button.disabled&&button.textContent.replace(/\s+/g,'').toLocaleUpperCase('ru-RU').includes('ХОДПРОТИВНИКА');},{timeout:10000});
  // Pause during the enemy queue, keep it paused, then resume the exact pending enemy.
  const pause=page.locator('[data-action="pause"]');
  await page.evaluate(()=>document.querySelector('[data-action="pause"]')?.click());
  await page.waitForFunction(()=>document.querySelector('[data-action="pause"]')?.getAttribute('aria-label')==='Продолжить бой',{timeout:5000});
  const pausedQueue=await page.evaluate(()=>{const state=window.TowerboundRework?.state,c=state?.characters?.find(x=>x.id===state.activeCharacterId);return c?.run?.stage?.uiBattleSnapshot?.enemyQueueState||null;});
  assert.ok(pausedQueue&&Array.isArray(pausedQueue.indices),name+' persists the enemy queue while paused');
  await page.waitForTimeout(650);
  assert.ok((await pause.getAttribute('aria-label'))==='Продолжить бой',name+' remains paused without consuming the enemy queue');
  await pause.click();
  await page.waitForFunction(()=>{const button=document.querySelector('[data-action="end-turn"]');return button&&!button.disabled&&button.textContent.replace(/\s+/g,'').toLocaleUpperCase('ru-RU').includes('ЗАВЕРШИТЬХОД');},{timeout:15000});
  await historyRail.locator('.tb-card-history-mini.is-enemy').first().waitFor({state:'attached',timeout:5000});
  await openNativeCardHistory(page,name);
  await historyRail.locator('.tb-card-history-mini.is-enemy').first().waitFor({state:'visible',timeout:5000});
  await closeNativeCardHistory(page);
  const savedBattleBeforeMap=await page.evaluate(()=>{const c=window.TowerboundRework?.state?.characters?.find(x=>x.id===window.TowerboundRework.state.activeCharacterId),s=c?.run?.stage?.uiBattleSnapshot;return{stage:c?.run?.stage?.stage,enemyHp:s?.enemies?.[0]?.hp,hand:c?.hand?.length};});
  await page.locator('[data-action="bottom-map"]').click();
  await page.waitForSelector('[data-panel="tb-tower-hero"]',{timeout:10000});
  assert.equal(await page.locator('.new-battle-wrap').count(),0,name+' returns from active combat to the map without auto-starting another arena');
  const savedBattleOnMap=await page.evaluate(()=>{const c=window.TowerboundRework?.state?.characters?.find(x=>x.id===window.TowerboundRework.state.activeCharacterId),s=c?.run?.stage?.uiBattleSnapshot;return{stage:c?.run?.stage?.stage,enemyHp:s?.enemies?.[0]?.hp,hand:c?.hand?.length};});
  assert.deepEqual(savedBattleOnMap,savedBattleBeforeMap,name+' preserves the exact battle snapshot while viewing the map');
  await page.locator('[data-action="start"]').click();
  await page.waitForSelector('.new-battle-wrap',{timeout:10000});
  const savedBattleAfterResume=await page.evaluate(()=>{const c=window.TowerboundRework?.state?.characters?.find(x=>x.id===window.TowerboundRework.state.activeCharacterId),s=c?.run?.stage?.uiBattleSnapshot;return{stage:c?.run?.stage?.stage,enemyHp:s?.enemies?.[0]?.hp,hand:c?.hand?.length};});
  assert.deepEqual(savedBattleAfterResume,savedBattleBeforeMap,name+' resumes the same battle rather than creating a fresh arena');
  const combatBounds=await page.locator('.new-battle-wrap').evaluate(el=>{const r=el.getBoundingClientRect();return{bottom:r.bottom,height:r.height,viewport:innerHeight};});
  assert.ok(combatBounds.height>0&&combatBounds.bottom<=combatBounds.viewport+2,name+' combat arena fits the viewport');
  fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});
  await page.screenshot({path:path.join(root,'card-combat-'+name.toLowerCase()+'-'+viewport.width+'.png'),fullPage:true});
  fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});
  await page.screenshot({path:path.join(root,'artifacts','turn-based-end-turn-'+name.toLowerCase()+'-'+viewport.width+'.png'),fullPage:true});
  const diagnostics=await page.evaluate(()=>({
   width:document.documentElement.clientWidth,
   scrollWidth:document.documentElement.scrollWidth,
   classButtons:document.querySelectorAll('[data-class]').length,
   ready:!!window.TowerboundRework,
   mapVisible:!!document.querySelector('.tb-tower-floor-node')
  }));
  assert.equal(diagnostics.ready,true,name+' runtime initializes');
  assert.ok(diagnostics.scrollWidth<=diagnostics.width+1,name+' has no horizontal page overflow at '+viewport.width+'px');
  // Reproduce a persisted dead-target state, then reload and resume the same stage.
  await page.evaluate(()=>{
   const engine=window.TowerboundRework,character=engine.state.characters[0];character.run.mapEvents={};character.run.completedMapEvents=[];const stage=character.run.stage,snapshot=stage.uiBattleSnapshot;
   if(!snapshot||!Array.isArray(snapshot.enemies)||snapshot.enemies.length<2)throw new Error('Combat snapshot was not persisted before reload');
   snapshot.enemies[0].hp=0;snapshot.enemies[0].alive=false;snapshot.enemies[0].dead=true;
   snapshot.targetIndex=0;stage.targetIndex=0;stage.enemyIndex=0;
   localStorage.setItem('tb-rpg-v2',JSON.stringify(engine.state));
   // Prevent the old pagehide autosave from overwriting the deliberately corrupted recovery fixture.
   const nativeSetItem=Storage.prototype.setItem;
   Storage.prototype.setItem=function(key,value){if(key==="tb-rpg-v2")return;return nativeSetItem.call(this,key,value);};
  });
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.TowerboundReworkReady&&!!window.TowerboundRework);
  // Startup may regenerate stage-one map events. Mark this fixture stage as already resolved so the recovery test reaches combat deterministically.
  await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];c.run.mapEvents={};c.run.completedMapEvents=[1];localStorage.setItem('tb-rpg-v2',JSON.stringify(window.TowerboundRework.state));});
  await page.locator('[data-action="play"]').click();
  const levelUpContinue=page.locator('.tb-level-up-overlay [data-level-up-continue]');
  if(await levelUpContinue.isVisible().catch(()=>false)){
   await levelUpContinue.click();
   await page.waitForSelector('.tb-level-up-overlay',{state:'detached',timeout:5000});
  }
  await page.locator('[data-action="start"]').click();
  const recoveryDiagnostic=await page.evaluate(()=>{const c=window.TowerboundRework?.state?.characters?.[0],stage=c?.run?.stage;return{runActive:c?.run?.active,stage:stage?.stage,mobCount:stage?.mobs?.length,killed:stage?.killedIndices,target:stage?.targetIndex,enemy:stage?.enemyIndex,snapshotTarget:stage?.uiBattleSnapshot?.targetIndex,snapshotEnemies:stage?.uiBattleSnapshot?.enemies?.map(enemy=>({index:enemy.index,hp:enemy.hp,alive:enemy.alive,dead:enemy.dead})),overlays:[...document.querySelectorAll('.tb-starter-deck-overlay,.tb-map-event-overlay,.tb-turn-tutorial')].map(node=>node.className),endTurn:document.querySelector('[data-action="end-turn"]')?.outerHTML,actions:[...document.querySelectorAll('#tbRpg [data-action]')].map(node=>node.dataset.action).slice(0,40),text:document.querySelector('#tbRpg')?.innerText.slice(0,800)};});
  process.stdout.write('RECOVERY DIAGNOSTIC '+name+' '+JSON.stringify(recoveryDiagnostic)+'\\n');
  await page.waitForSelector('[data-action="end-turn"]',{timeout:10000});
  const recovered=await page.evaluate(()=>({
   target:document.querySelector('.new-enemy-item.selected')?.dataset.target,
   killed:window.TowerboundRework.state.characters[0].run.stage?.killedIndices||[],
   current:window.TowerboundRework.state.characters[0].run.stage?.targetIndex
  }));

  assert.ok(recovered.target&&recovered.target!=='0',name+' reload skips the defeated target and resumes on a living mob');
  assert.ok(recovered.killed.includes(0),name+' reload records the previously defeated mob exactly once');
  assert.equal(Number(recovered.target),recovered.current,name+' UI and persisted target remain synchronized after reload');
  assert.deepEqual(errors,[],name+' has no uncaught browser errors');
  assert.deepEqual(failed,[],name+' has no unexpected failed local/network requests');
  process.stdout.write('PASS '+name+' '+viewport.width+'x'+viewport.height+' — boot → character create → save/reload → 250-stage map\n');
 }finally{if(context)await context.close().catch(()=>{});await browser.close().catch(()=>{});}
}
// Isolated native touch checks for the two new player-facing combat choices.
// The injected helper sets only deterministic QA encounter/card fixtures; no
// gameplay or UI result is mocked. The local auth shim and routing rule forbid
// access to a real account or any external requests.
// Isolate independent native fixtures and retry only a browser-process crash
// during navigation, before any real encounter/action/assertion has run.
async function openNativeNavigation(type,label,url,options,setup,waitUntil='domcontentloaded'){
 for(let attempt=1;attempt<=2;attempt++){
  const browser=await type.launch({headless:true});let page;
  try{
   page=await browser.newPage(options);await setup(page);
   try{await page.goto(url,{waitUntil});}
   catch(error){if(attempt===1&&/^page\.goto: Page crashed\b/i.test(String(error?.message||error))){console.warn('RETRY '+label+' after transient Page crashed on navigation');await page.close().catch(()=>{});await browser.close().catch(()=>{});continue;}throw error;}
   return {browser,page};
  }catch(error){if(page)await page.close().catch(()=>{});await browser.close().catch(()=>{});throw error;}
 }
 throw Error('native navigation retry exhausted');
}
async function advancedCombatJourney(type,name,url,only=null){
 const src=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),marker=' boot();';
 assert.ok(src.includes(marker),'advanced combat QA injection marker');
 const fixture=src.replace(marker,` window.__TBAdvancedCombatFixture=(kind)=>{
  if(!window.__TB_BALANCE_TEST_MODE)throw Error("QA context required");
  const qa=window.TowerboundBalanceQA,isBoss=kind==="anatomy",floor=isBoss?20:1;
  qa.createCharacter("Артур",isBoss?"destroyer":"assassin");
  if(isBoss)qa.prepareSpecialization("greatsword",10);
  const c=live();
  c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;
  qa.startStage(floor);
  const b=battle;if(!b||b.stage!==floor||b.actor?.type!=="player")throw Error("QA battle not ready");
  const ids=isBoss?["heavy_blow"]:["strike","defend"],selected=[];
  for(const id of ids){
   const pile=["hand","deck","discard","exhaustPile"].find(k=>c[k].some(x=>x.id===id&&!x.battleGenerated));
   if(!pile)throw Error("Missing canonical starter "+id);
   const item=c[pile].splice(c[pile].findIndex(x=>x.id===id&&!x.battleGenerated),1)[0];selected.push(item);
  }
  c.deck.push(...c.hand);c.hand=selected;c.currentEnergy=3;
  const target=isBoss?b.enemies.find(e=>e.type==="boss"):b.enemies.find(e=>e.alive);
  if(!target)throw Error("Missing QA target");
  // Prevent a victory screen from replacing the arena before screenshots.
  // HP and shield are just the starting fixture, not the result under test.
  Object.assign(target,{hp:1000,maxHp:1000,shield:0,weakness:null,resistance:null,vulnerable:0,poison:0,bleed:0,burn:0,reflectTurns:0});
  if(isBoss)target.phase=1;
  selectBattleTarget(target.index,false);planEnemyIntents();save();render();
  return {ids:selected.map(x=>x.instanceId),target:target.index,part:isBoss?bossAnatomyState(target):null,hp:target.hp};
 };boot();`);
 const cloudShim='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
 const cases=[['fusion',956],['anatomy',770]].filter(([kind])=>!only||kind===only);if(!cases.length)throw Error('Unknown advanced fixture '+only);
 for(const [kind,height] of cases){
  const errors=[];
  const {browser,page}=await openNativeNavigation(type,name+' '+kind,url,{viewport:{width:440,height},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'},async page=>{
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:cloudShim}));
   await page.route('**/rpg-rework-ui.js*',r=>r.fulfill({contentType:'application/javascript',body:fixture}));
   await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');});
  });
  const shot=async label=>{try{await page.screenshot({path:path.join(root,'artifacts','council-'+name+'-'+kind+'-'+label+'-440x'+height+'.png'),timeout:6000});}catch(error){console.warn(name+' '+kind+' screenshot-only limitation',String(error).slice(0,200));}};
  try{
   await page.waitForFunction(()=>window.TowerboundRework&&window.TowerboundBalanceQA&&window.__TBAdvancedCombatFixture&&window.__TB_AUDIT_LOCAL_CLOUD&&window.TowerboundCloud?.signedIn&&window.TowerboundCloud?.savesReady&&document.querySelector('#tbRpg .tb-v2'),null,{timeout:15000});
   await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));
   const before=await page.evaluate(kind=>window.__TBAdvancedCombatFixture(kind),kind);
   const snapshot=()=>page.evaluate(()=>window.TowerboundBalanceQA.snapshot());
   await page.waitForFunction(()=>{const cards=[...document.querySelectorAll('#cardHand .card-image')];return cards.length>0&&cards.every(img=>img.complete&&img.naturalWidth>0);},null,{timeout:10000});
   const card=(index)=>page.locator('#cardHand [data-card-play="'+index+'"]');
   const realMobileTap=async locator=>{
     if(name!=='WebKit'){await locator.tap({timeout:6000});return}
     await locator.waitFor({state:'visible',timeout:12000});
     await locator.evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));await page.waitForTimeout(100);
     const point=await locator.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return{x,y,hit:e.contains(document.elementFromPoint(x,y)),enabled:!e.disabled};});
     assert.ok(point.hit&&point.enabled,'fusion control must be a genuine touch target '+JSON.stringify(point));await page.touchscreen.tap(point.x,point.y);
   };
   if(kind==='fusion'){
    const openPair=async()=>{
     await revealNativeBattleAction(page,page.locator('[data-action="open-tactics"]'));
     await realMobileTap(page.locator('[data-action="open-tactics"]'));
     const council=page.locator('#tbTactics');await council.waitFor({state:'visible',timeout:3000});
     await realMobileTap(council.locator('[data-view="3"]'));
     await realMobileTap(council.locator('summary').filter({hasText:'Слияние карт'}));
     const pair=council.locator('[data-fusion-first="0"][data-fusion-second="1"]');
     assert.match(await pair.innerText(),/Стальная связка/);
     await realMobileTap(pair);const dialog=page.locator('#tbCardFusion');
     await dialog.waitFor({state:'visible',timeout:3000});
     assert.match(await dialog.innerText(),/Стальная связка/);return dialog;
    };
    let dialog=await openPair();await realMobileTap(dialog.locator('[data-fusion-cancel]'));await dialog.waitFor({state:'detached',timeout:10000});
    let state=await snapshot();assert.deepEqual(state.character.hand.map(x=>x.instanceId),before.ids);assert.equal(state.character.currentEnergy,3);assert.ok(!state.battle.cardFusionUsed);
    dialog=await openPair();await shot('confirm');
    await realMobileTap(dialog.locator('[data-fusion-confirm]'));await dialog.waitFor({state:'detached',timeout:10000});
    await page.waitForFunction(()=>window.TowerboundBalanceQA.snapshot().battle.cardFusionUsed===true,null,{timeout:6000});
    state=await snapshot();
    assert.equal(state.character.currentEnergy,3,'fusion confirm itself spends no energy');
    assert.equal(state.character.hand.length,1);const fused=state.character.hand[0];assert.equal(fused.id,'tb_fusion_steel');assert.equal(fused.cost,2);assert.equal(fused.battleGenerated,true);
    for(const id of before.ids){assert.equal(state.character.exhaustPile.filter(x=>x.instanceId===id).length,1);assert.equal([...state.character.hand,...state.character.deck,...state.character.discard].filter(x=>x.instanceId===id).length,0);}
    await card(0).waitFor({state:'visible',timeout:3000});assert.match(await card(0).innerText(),/Стальная связка/i);await shot('result');
    await realMobileTap(card(0));await page.waitForFunction(()=>{const s=window.TowerboundBalanceQA.snapshot();return s.battle?.cardsPlayedThisTurn===1&&!s.battle.isCardAnimating;},null,{timeout:8000});
    state=await snapshot();assert.equal(state.character.currentEnergy,1);assert.ok(state.battle.enemies.find(x=>x.index===before.target).hp<before.hp);assert.ok(state.battle.cardBlock>0);assert.equal(state.character.exhaustPile.filter(x=>x.instanceId===fused.instanceId).length,1);
   }else{
    assert.equal(before.part?.id,'staff','stage 20 is the actual Ash Patriarch archetype');
    const hud=page.locator('.new-enemy-item[data-target="'+before.target+'"] .tb-boss-break-meter.tb-aaa-combined-part [data-boss-armor-part]');
    const readablePart=async()=>{const layout=await hud.evaluate(el=>{const range=document.createRange();range.selectNodeContents(el);const text=range.getBoundingClientRect(),box=el.getBoundingClientRect();return{text:text.width,width:box.width,left:text.left>=box.left-1,right:text.right<=box.right+1};});assert.ok(layout.width>0&&layout.text<=layout.width+1&&layout.left&&layout.right,'complete boss part durability is readable without clipping '+JSON.stringify(layout));};
    await hud.waitFor({state:'visible',timeout:6000});assert.equal(await hud.innerText(),'Посох '+before.part.hp+'/'+before.part.max);assert.match(await hud.getAttribute('aria-label'),/Посох патриарха/);await readablePart();await shot('before');
    await realMobileTap(card(0));
    const choice=page.locator('#tbCardChoice [data-card-choice="part"]');await choice.waitFor({state:'visible',timeout:6000});assert.match(await choice.innerText(),/Посох патриарха/);await shot('choice');
    await realMobileTap(choice);
    await page.waitForFunction(()=>{const s=window.TowerboundBalanceQA.snapshot();return s.battle?.cardsPlayedThisTurn===1&&!s.battle.isCardAnimating&&!s.battle.pendingCardChoice;},null,{timeout:8000});
    const state=await snapshot(),boss=state.battle.enemies.find(e=>e.index===before.target);
    assert.equal(state.character.currentEnergy,1);assert.equal(boss.hp,before.hp,'part strike must not damage boss HP');assert.equal(boss.anatomyPartId,before.part.id);assert.ok(boss.anatomyPartHp<before.part.hp,'actual part durability decreases');
    await hud.waitFor({state:'visible',timeout:6000});assert.equal(await hud.innerText(),boss.anatomyPartHp===0?'Посох сломан':'Посох '+boss.anatomyPartHp+'/'+before.part.max);assert.match(await hud.getAttribute('aria-label'),/Посох патриарха/);await readablePart();
    await shot('result');
   }
   assert.deepEqual(errors,[]);console.log(name+' native '+kind+' at 440×'+height+' PASS');
  }finally{await page.close();await browser.close();}
 }
}
// Passive observation of the real enemy queue in an isolated local combat.
async function nativeMobMotionJourney(type,name,url){
 const errors=[];
 const {browser,page}=await openNativeNavigation(type,name+' nativeMobMotionJourney',url,{viewport:{width:440,height:956},isMobile:true,hasTouch:true,reducedMotion:'no-preference',serviceWorkers:'block'},async page=>{
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');});
 });
 try{
  await page.waitForFunction(()=>window.TowerboundRework&&window.TowerboundBalanceQA&&window.TowerboundMobMotion&&window.TowerboundCloud?.savesReady&&document.querySelector('#tbRpg .tb-v2'),null,{timeout:15000});
  await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));
  await page.locator('#tbxSplash').waitFor({state:'detached',timeout:10000});
  await page.evaluate(()=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','destroyer');window.TowerboundRework.state.characters[0].run.active=true;qa.startStage(1);});
  await page.waitForFunction(()=>{const imgs=[...document.querySelectorAll('.tb-perspective-pve .new-enemy-item:not(.tb-boss-enemy) .new-enemy-img')];return imgs.length>0&&imgs.every(img=>img.complete&&img.naturalWidth>0)&&document.querySelector('[data-action="end-turn"]:not([disabled])');},null,{timeout:10000});
  const before=await page.evaluate(()=>{
   const qa=window.TowerboundBalanceQA,s=qa.snapshot(),diag=window.councilMobMotion={events:[],samples:0,maxRigs:0,frame:null};
   const targets=s.battle.enemies.filter(e=>e.alive&&e.type!=='boss'&&Number(e.intent?.damage)>0).map(e=>e.index);
   // Arm before the tap. Event and frame can both occur before the next RPC.
   document.addEventListener('tb:combat-animation',e=>{if(e.detail?.className?.startsWith('tb-enemy-attack-')&&e.target.matches('.new-enemy-img'))diag.events.push({target:Number(e.target.parentElement?.dataset.target),className:e.detail.className,eventId:e.detail.eventId});},true);
   const deadline=performance.now()+14000;
   function capture(){
    const rigs=[...document.querySelectorAll('.tb-mob-motion-rig')];diag.samples++;diag.maxRigs=Math.max(diag.maxRigs,rigs.length);
    for(const rig of rigs){
     if(diag.frame||rig.dataset.mobPose!=='attack')continue;
     const owner=rig.parentElement,index=Number(owner?.dataset.target),img=owner?.querySelector('img.tb-mob-segment-original'),rect=rig.getBoundingClientRect(),rs=getComputedStyle(rig),source=img?.currentSrc||img?.src;
     if(!targets.includes(index)||!diag.events.some(e=>e.target===index)||!img||!source||rect.width<20||rect.height<20||rect.bottom<=0||rect.right<=0||rect.top>=innerHeight||rect.left>=innerWidth||rs.visibility!=='visible'||rs.display==='none')continue;
     const parts=[...rig.querySelectorAll('.tb-mob-motion-part,.tb-mob-motion-upper')].map(part=>{
      const cs=getComputedStyle(part),box=part.getBoundingClientRect(),art=cs.backgroundImage;let moved=false;try{moved=!new DOMMatrixReadOnly(cs.transform).isIdentity;}catch(_){}
      return {part:part.className,matrix:cs.transform,moved,visible:cs.visibility==='visible'&&cs.display!=='none'&&Number(cs.opacity)>.12&&box.width>5&&box.height>5,art,sourceArt:art.includes(source)};
     });
     // A moving upper-body container counts only when it carries source-art children.
     const moving=parts.some(p=>p.visible&&p.moved&&(p.sourceArt||p.part.includes('tb-mob-motion-upper')&&parts.some(q=>q.visible&&q.sourceArt)));
     if(moving&&parts.some(p=>p.visible&&p.sourceArt)&&Number(getComputedStyle(img).opacity)<.05&&!diag.frame)diag.frame={index,identity:rig.dataset.mobIdentity,rect:[rect.width,rect.height],parts,source};
    }
    if(performance.now()<deadline)requestAnimationFrame(capture);
   }
   requestAnimationFrame(capture);
   const button=document.querySelector('[data-action="end-turn"]'),r=button.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
   return {round:s.battle.round,targets,x,y,hit:button.contains(document.elementFromPoint(x,y)),enabled:!button.disabled};
  });
  assert.ok(before.targets.length&&before.hit&&before.enabled,name+' real mob intent and End Turn hit test '+JSON.stringify(before));
  await page.touchscreen.tap(before.x,before.y);
  try{await page.waitForFunction(()=>!!window.councilMobMotion.frame,null,{timeout:12000});}
  catch(e){console.error('MOB_MOTION_DIAG',name,JSON.stringify(await page.evaluate(()=>({diag:window.councilMobMotion,status:window.TowerboundMobMotion.status(),battle:window.TowerboundBalanceQA.snapshot().battle}))));throw e;}
  const observed=await page.evaluate(()=>window.councilMobMotion);
  assert.ok(observed.frame&&observed.events.some(e=>e.target===observed.frame.index)&&observed.maxRigs===1,name+' real accepted mob receipt paints one articulated actor');
  console.log(name+' native mob motion',JSON.stringify(observed));
  // Avoid screenshot capture while the WebKit compositor is servicing the enemy queue.
  // The actual moving frame is already captured above; keep the two cleanup gates strict.
  try{
   await page.waitForFunction(round=>{const b=window.TowerboundBalanceQA.snapshot().battle;return b?.round>round&&b.actor?.type==='player'&&b.isPlayerTurn===true&&!b.busy&&!b.paused&&!b.enemyQueueState;},before.round,{timeout:30000,polling:150});
   await page.waitForFunction(()=>!document.querySelector('.tb-mob-motion-rig[data-mob-pose="attack"]'),null,{timeout:6000,polling:100});
  }catch(e){console.error('MOB_CLEANUP_DIAG',name,JSON.stringify(await page.evaluate(()=>({battle:window.TowerboundBalanceQA.snapshot().battle,actor:window.TowerboundMobMotion.status(),hidden:document.hidden,focused:document.hasFocus(),button:document.querySelector('#endturn')?.textContent,rigs:document.querySelectorAll('.tb-mob-motion-rig').length}))));throw e;}
  const shot=path.join(root,'artifacts','council-'+name+'-mob-motion-after-receipt.png');
  try{await page.screenshot({path:shot,timeout:6000});}catch(e){if(name!=='WebKit')throw e;console.warn('WebKit mob screenshot-only limitation',String(e).slice(0,200));}
  // A real paid Defend card must animate the live post-commit hero and its
  // ward cue. Its first frame used to be attached to a replaced pre-render img.
  const ward=await page.evaluate(()=>{
   const old=window.TowerboundArena;window.councilWardCalls=[];window.TowerboundArena={...old,cast(...args){const result=old.cast(...args);window.councilWardCalls.push({kind:args[5],support:args[4],result,body:document.body.className,rect:document.querySelector('.new-hero-stage-img')?.getBoundingClientRect().toJSON()});return result;}};
   const qa=window.TowerboundBalanceQA,me=window.TowerboundRework.state.characters[0],b=qa.snapshot().battle;
   me.currentEnergy=3;me.hand[0]={...qa.cardDatabase().defend,instanceId:'council-ward-qa'};qa.setTarget(b.targetIndex);
   return {before:b.cardsPlayedThisTurn,round:b.round};
  });
  await page.waitForFunction(()=>document.querySelector('.new-hero-stage-img')?.naturalWidth&&document.querySelector('#cardHand [data-card-play="0"]:not([disabled])'),null,{timeout:10000});
  const point=await page.evaluate(ward=>{
   const observed=window.councilWardMotion={pose:null,cue:null,frames:0};const deadline=performance.now()+14000;
   const sample=()=>{observed.frames++;const b=window.TowerboundBalanceQA.snapshot().battle;
    if(b?.round===ward.round&&b.cardsPlayedThisTurn>ward.before){
     const rig=document.querySelector('.tb-aaa-motion-rig[data-rig-technique="support-ward"]'),img=document.querySelector('.new-hero-stage-img.tb-aaa-segment-original'),fx=document.querySelector('.tb-rear-support-ward');
     if(rig&&img&&!observed.pose){const upper=rig.querySelector('.tb-aaa-motion-upper'),matrix=upper&&getComputedStyle(upper).transform,art=rig.querySelector('.tb-aaa-motion-torso');if(matrix&&matrix!=='none'&&!new DOMMatrixReadOnly(matrix).isIdentity&&Number(getComputedStyle(img).opacity)<.05&&art?.getBoundingClientRect().width>10)observed.pose={matrix,technique:rig.dataset.rigTechnique};}
     if(fx&&!observed.cue){const cs=getComputedStyle(fx);if(Number(cs.opacity)>.12&&cs.clipPath!=='none'&&fx.getBoundingClientRect().width>20)observed.cue={color:cs.getPropertyValue('--rear-cast-color').trim(),clip:cs.clipPath};}
    }
    if((!observed.pose||!observed.cue)&&performance.now()<deadline)requestAnimationFrame(sample);
   };requestAnimationFrame(sample);
   const button=document.querySelector('#cardHand [data-card-play="0"]'),r=button.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.45;return{x,y,hit:button.contains(document.elementFromPoint(x,y)),enabled:!button.disabled};
  },ward);
  assert.ok(point.hit&&point.enabled,name+' ward card real touch');await page.touchscreen.tap(point.x,point.y);
  try{await page.waitForFunction(()=>window.councilWardMotion.pose&&window.councilWardMotion.cue,null,{timeout:15000});}catch(e){console.error('WARD_MOTION_DIAG',name,JSON.stringify(await page.evaluate(()=>({observed:window.councilWardMotion,battle:window.TowerboundBalanceQA.inspect().battle,status:window.TowerboundAAASpriteMotion.status(),calls:window.councilWardCalls,body:document.body.className,hidden:document.hidden,hero:document.querySelector('.new-hero-stage-img')?.getBoundingClientRect().toJSON(),raw:window.TowerboundBalanceQA.snapshot().battle?.characterId}))));console.error('WARD_SETUP',JSON.stringify({ward,errors}));throw e;}
  const wardFrame=await page.evaluate(()=>window.councilWardMotion);assert.equal(wardFrame.cue.color,'#93d7ff');console.log(name+' native paid ward pose and shield cue PASS',JSON.stringify(wardFrame));
  await page.waitForFunction(()=>!document.querySelector('.tb-rear-cast-effect,.tb-aaa-motion-rig[data-rig-technique="support-ward"]'),null,{timeout:8000});
  await page.locator('.new-battle-actions [data-action="bottom-map"]').tap({timeout:5000});
  await page.waitForFunction(()=>!document.querySelector('.new-battle-wrap,.tb-mob-motion-rig,.tb-mob-segment-original')&&window.TowerboundMobMotion.status().active===0,null,{timeout:5000});
  assert.equal(await page.evaluate(()=>window.councilMobMotion.maxRigs),1,name+' no extra mob rig over the observed enemy turn');
  assert.deepEqual(errors,[]);console.log(name+' native mob attack receipt, visible articulation, cleanup PASS');
 }finally{await page.close();await browser.close();}
}
// Two mobile sizes, actual card-description touch and a full-health real-stat
// practice match. No production account or ranked run is used.
async function nativeArenaStatsJourney(type,name,url){
 const errors=[];
 const {browser,page}=await openNativeNavigation(type,name+' nativeArenaStatsJourney',url,{viewport:{width:440,height:956},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'},async page=>{
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"arena-role-test"}},queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');});
 });
 const tap=async n=>{await n.waitFor({state:'visible',timeout:12000});await n.evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest'}));await page.waitForTimeout(100);const v=await n.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return{x,y,hit:e.contains(document.elementFromPoint(x,y)),enabled:!e.disabled};});assert.ok(v.hit&&v.enabled,name+' native arena touch hit '+JSON.stringify(v));await page.touchscreen.tap(v.x,v.y);};
 try{
  await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundCloud?.savesReady);
  await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));await page.locator('#tbxSplash').waitFor({state:'detached',timeout:10000});
  const expected=await page.evaluate(()=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('bleed',10);const e=qa.engine(),c=e.state.characters[0],stats=e.getCombatStats(c);window.TowerboundReworkUI.showMap();window.TowerboundReworkUI.openCommunityArena();return {hp:stats.maxHp,attack:stats.attack,bp:Math.round(e.combatPower(c))};});
  assert.ok(expected.hp>100);await tap(page.locator('.tb-at-home [data-at-action="practice"]'));
  await tap(page.locator('.tb-at-home [data-at-action="builder"]:not([disabled])').first());
  const details=page.locator('.tb-at-draft-offers .tb-at-catalog-name').first();await details.waitFor({state:'visible',timeout:8000});assert.equal(await page.locator('.tb-at-draft-offers [data-at-action="draft_pick"]').count(),3);
  for(const viewport of [{width:440,height:956},{width:375,height:812}]){
   await page.setViewportSize(viewport);await details.scrollIntoViewIfNeeded();
   const check=await details.evaluate(el=>{const desc=el.querySelector('.tb-at-card-description'),label=el.querySelector('.tb-at-card-info-label'),r=el.getBoundingClientRect(),d=desc.getBoundingClientRect();return {text:desc.textContent,label:label.textContent,visible:d.height>8&&getComputedStyle(desc).display!=='none',hit:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),width:r.width};});
   assert.ok(check.visible&&check.hit&&check.width>50&&check.text.length>3&&check.label.includes('Описание'),name+' visible description '+JSON.stringify(check));await tap(details);
   const dialog=page.locator('dialog.tb-at-deck-inspect-dialog');await dialog.waitFor({state:'visible',timeout:5000});assert.ok((await dialog.innerText()).includes(check.text),name+' popup shows the offered card’s exact description');await tap(dialog.locator('header button'));await dialog.waitFor({state:'detached',timeout:5000});
  }
  await page.setViewportSize({width:440,height:956});
  for(let i=0;i<20;i++){
   const choices=page.locator('.tb-at-draft-offers [data-at-action="draft_pick"][data-step="'+i+'"]:not([disabled])');
   await choices.first().waitFor({state:'visible',timeout:10000});assert.equal(await choices.count(),3);
   await tap(choices.first());await page.waitForFunction(step=>document.querySelector('[data-at-draft-count] strong')?.textContent===(step+1)+'/20',i,{timeout:10000});
  }
  await tap(page.locator('[data-at-action="draft_finish"]:not([disabled])'));
  await page.locator('.tb-at-stat-compare .tb-at-stat-cell').first().waitFor({state:'visible',timeout:10000});
  const stats=await page.evaluate(()=>{const r=window.TowerboundBalanceQA.engine().state.account.arenaTournamentPractice,b=r.match.battle;return {own:b.sides[0].profile,foe:b.sides[1].profile,deck:r.deck.length,text:document.querySelector('.tb-at-stat-compare')?.innerText};});
  assert.equal(stats.own.maxHp,expected.hp);assert.equal(stats.own.attack,expected.attack);assert.equal(stats.own.bp,expected.bp);assert.equal(stats.deck,20);assert.ok(stats.foe.maxHp>100&&stats.foe.bp>=stats.own.bp*.85&&stats.foe.bp<=stats.own.bp*1.15);assert.ok(stats.text.includes('Атака')&&stats.text.includes('Защита'));
  await tap(page.locator('[data-at-action="ready"]'));await page.locator('.tb-at-hand').waitFor({state:'visible',timeout:8000});
  const health=await page.locator('.tb-at-hps').innerText();assert.ok(health.includes('Атака')&&health.includes('Защита')&&health.includes('Мощь'));
  assert.equal(await page.locator('.tb-at-hand-card').count(),5);assert.deepEqual(errors,[]);console.log(name+' real-stat arena description and both hero profiles native PASS',JSON.stringify({hp:stats.own.maxHp,opponentHp:stats.foe.maxHp,ownPower:stats.own.bp,opponentPower:stats.foe.bp}));
 }finally{await page.close();await browser.close();}
}
// These are native touch journeys against deterministic starting fixtures only.
// A real gameplay resolver must accept each action and create the corresponding
// short-lived, visible motion. No generated animation event is injected.
async function nativeCinematicReceiptJourney(type,name,url,only=null){
 const src=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),marker=' boot();';
 const fixture=src.replace(marker,` window.__TBCinematicFixture=(kind)=>{
  if(!window.__TB_BALANCE_TEST_MODE)throw Error('QA only');
  const qa=window.TowerboundBalanceQA,floor=kind==='part'?20:kind==='fusion'?18:kind==='revive'?53:1,klass=kind==='part'?'destroyer':'assassin';
  qa.createCharacter('Артур',klass);qa.prepareSpecialization(kind==='part'?'greatsword':'bleed',10);
  const c=live();c.run.active=true;c.progress.highestEver=floor-1;c.progress.currentStage=floor;qa.startStage(floor);const b=battle;if(!b||b.stage!==floor)throw Error('fixture stage missing');
  c.run.playerHp=engine.maxHp(c);b.fastBattle=false;
  if(kind==='fusion'||kind==='revive'){
   const ids=kind==='fusion'?['shadow-goblin','ash-imp','grave-archer']:['plague-witch','ash-wolf','cursed-alchemist'],stage=c.run.stage;
   stage.boss=false;stage.mobs=ids.map((mobId,index)=>({index,mobId,type:'normal',role:'normal',statMultiplier:1}));stage.killedIndices=kind==='revive'?[1]:[];stage.targetIndex=0;stage.enemyIndex=0;stage.count=ids.length;delete stage.enemyTransformV1;delete stage.secretFloorNodeId;
   b.enemies=stage.mobs.map(m=>({...m,id:'enemy-'+m.index,hp:100,maxHp:100,alive:true,shield:0,turnsTaken:1,poison:0,bleed:0,burn:0,weak:0,vulnerable:0}));
   if(kind==='revive')Object.assign(b.enemies[1],{hp:0,alive:false,dead:true});
   b.count=ids.length;b.targetIndex=0;b.enemy=b.enemies[0];b.round=2;b.cardsPlayedThisTurn=0;b.turnCards=[];b.isPlayerTurn=true;b.actor={type:'player',id:'player',name:c.name};b.busy=false;b.enemyQueueState=null;b.alternativeWin=false;b.prisonerRescue=false;
   selectBattleTarget(0,false);planEnemyIntents();save();render();
   return {kind,target:0,round:b.round,intent:b.enemies[0].intent.type,kills:c.stats.kills};
  }
  const target=kind==='part'?b.enemies.find(e=>e.type==='boss'):b.enemies.find(e=>e.alive);if(!target)throw Error('fixture target missing');
  Object.assign(target,{hp:kind==='part'?1000:3,maxHp:kind==='ordinary'?3:kind==='part'?1000:100,shield:0,weakness:null,resistance:null,vulnerable:0,poison:0,bleed:0,burn:0,reflectTurns:0,champion:false});
  if(kind==='part'){target.phase=1;const part=bossAnatomyState(target);target.anatomyPartId=part.id;target.anatomyPartHp=1;}
  const id=kind==='part'?'heavy_blow':'strike',pile=['hand','deck','discard','exhaustPile'].find(k=>c[k].some(x=>x.id===id&&!x.battleGenerated));const item=pile?c[pile].splice(c[pile].findIndex(x=>x.id===id&&!x.battleGenerated),1)[0]:createCardInstance(id);if(!item)throw Error('canonical card missing '+id);
  c.deck.push(...c.hand);c.hand=[item];c.currentEnergy=3;selectBattleTarget(target.index,false);planEnemyIntents();save();render();return {kind,target:target.index,round:b.round,hp:target.hp,kills:c.stats.kills};
 };boot();`);
 assert.notEqual(fixture,src);
 const specs=[['part','.tb-boss-part-fragment[data-boss-part-fragment="staff"]'],['fusion','.tb-cine-transformation[data-transform-kind="fusion"]'],['revive','.tb-cine-transformation[data-transform-kind="revive"]'],['execution','.tb-cine-finisher[data-cine-finisher="assassin.bleed"]'],['ordinary','.tb-cine-finisher']];
 const selectedSpecs=specs.filter(([kind])=>!only||kind===only);if(!selectedSpecs.length)throw Error('Unknown cinematic fixture '+only);
 for(const [kind,selector] of selectedSpecs){
  const errors=[];
  const {browser,page}=await openNativeNavigation(type,name+' cinematic '+kind,url,{viewport:{width:440,height:956},isMobile:true,hasTouch:true,reducedMotion:'no-preference',serviceWorkers:'block'},async page=>{
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));await page.route('**/rpg-rework-ui.js*',r=>r.fulfill({contentType:'application/javascript',body:fixture}));
   await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');});
  });
  try{
   await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.__TBCinematicFixture&&window.TowerboundCloud?.savesReady&&document.querySelector('#tbRpg .tb-v2'));await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));await page.locator('#tbxSplash').waitFor({state:'detached',timeout:10000});
   const before=await page.evaluate(kind=>window.__TBCinematicFixture(kind),kind);if(kind==='fusion')assert.equal(before.intent,'enemy_fuse');if(kind==='revive')assert.equal(before.intent,'enemy_revive');
   await page.waitForFunction(()=>{const imgs=[...document.querySelectorAll('.new-enemy-img,.new-hero-stage-img')];return imgs.length>1&&imgs.every(img=>img.complete&&img.naturalWidth>0);},null,{timeout:10000});
   await page.evaluate(selector=>{const obs=window.__cinematicObserved={seen:0,frame:null,kind:null};const deadline=performance.now()+14000;
    function sample(){const nodes=[...document.querySelectorAll(selector)];obs.seen=Math.max(obs.seen,nodes.length);for(const n of nodes){const all=[n,...n.querySelectorAll('*')];for(const part of all){const r=part.getBoundingClientRect(),cs=getComputedStyle(part);if(r.width<5||r.height<5||Number(cs.opacity)<.08||cs.visibility==='hidden'||cs.display==='none')continue;const animations=part.getAnimations?.()||[];const moving=animations.some(a=>a.playState==='running'&&Number(a.currentTime)>0&&a.effect?.getKeyframes?.().length>1)||cs.animationName!=='none'&&parseFloat(cs.animationDuration)>0;if(moving&&!obs.frame){obs.frame={tag:part.className,rect:[r.width,r.height],transform:cs.transform,animation:cs.animationName,times:animations.map(a=>a.currentTime),data:{...n.dataset}};}}}if(!obs.frame&&performance.now()<deadline)requestAnimationFrame(sample);}
    requestAnimationFrame(sample);
   },selector);
   if(kind==='fusion'||kind==='revive')await page.locator('#endturn').tap({timeout:6000});else{await page.locator('#cardHand [data-card-play="0"]').tap({timeout:6000});if(kind==='part'){await page.locator('#tbCardChoice [data-card-choice="part"]').tap({timeout:6000});}else if(await page.locator('[data-card-choice="default"]').count())await page.locator('[data-card-choice="default"]').tap({timeout:6000});}
   if(kind==='ordinary'){
    await page.waitForFunction(target=>{const s=window.TowerboundBalanceQA.snapshot();return s.character.stats.kills>0&&(!s.battle||!s.battle.enemies.find(e=>e.index===target)?.alive);},before.target,{timeout:10000});await page.waitForTimeout(1100);assert.equal(await page.evaluate(()=>window.__cinematicObserved.seen),0,name+' ordinary kill never makes a specialization finisher');
   }else{
    try{await page.waitForFunction(()=>!!window.__cinematicObserved.frame,null,{timeout:12000});}catch(error){console.error('CINEMA_DIAG',name,kind,JSON.stringify(await page.evaluate(()=>({observed:window.__cinematicObserved,battle:window.TowerboundBalanceQA.inspect().battle,body:document.body.className}))));throw error;}
    const observed=await page.evaluate(()=>window.__cinematicObserved);assert.ok(observed.frame&&observed.seen>0,name+' '+kind);console.log(name+' real cinematic receipt '+kind,JSON.stringify(observed.frame));
    if(kind==='part'){
     await page.waitForFunction(i=>window.TowerboundBalanceQA.snapshot().battle.enemies.find(e=>e.index===i)?.anatomyPartHp===0,before.target,{timeout:8000});const state=await page.evaluate(()=>window.TowerboundBalanceQA.snapshot());assert.equal(state.battle.enemies.find(e=>e.index===before.target).hp,before.hp);assert.equal(state.character.currentEnergy,1);await page.waitForFunction(()=>document.querySelector('.new-enemy-img[data-boss-damaged-part="staff"]'),null,{timeout:5000});await page.evaluate(i=>window.TowerboundBalanceQA.setTarget(i),before.target);await page.waitForFunction(()=>document.querySelector('.new-enemy-img[data-boss-damaged-part="staff"]'),null,{timeout:5000});
    }else if(kind==='fusion')await page.waitForFunction(()=>{const b=window.TowerboundBalanceQA.snapshot().battle;return b?.enemies[0].fusedEnemy&&b.enemies[1].fusionDormant&&!b.enemies[1].alive;},null,{timeout:10000});else if(kind==='revive')await page.waitForFunction(()=>window.TowerboundBalanceQA.snapshot().battle?.enemies.some(e=>e.revivedFromIndex===1&&e.alive),null,{timeout:10000});else await page.waitForFunction(target=>{const s=window.TowerboundBalanceQA.snapshot();return s.character.stats.kills>0&&(!s.battle||!s.battle.enemies.find(e=>e.index===target)?.alive);},before.target,{timeout:10000});
    await page.waitForFunction(selector=>!document.querySelector(selector),selector,{timeout:6000});
    if(kind==='part'||kind==='fusion'||kind==='revive'){try{await page.screenshot({path:path.join(root,'artifacts','council-'+name+'-cinema-'+kind+'-after.png'),animations:'disabled',timeout:6000});}catch(error){console.warn(name+' cinema screenshot-only limitation',String(error).slice(0,200));}}
   }
   assert.deepEqual(errors,[]);console.log(name+' cinematic '+kind+' native PASS');
  }finally{await page.close();await browser.close();}
 }
}
async function mobileDialogsAndTomes(page,name){
    const tapCenter=async locator=>{
      const {x,y,width,height}=await locator.boundingBox({timeout:8000});
      await page.touchscreen.tap(x+width/2,y+height/2);
    };
    const answer=()=>page.evaluate(()=>Promise.race([window.__ask,new Promise((_,reject)=>setTimeout(()=>reject(Error("Dialog did not settle")),3500))]));
    await page.evaluate(()=>{
     window.__ask=window.TowerboundDialog.ask('Мастерская','Создать слово','Израсходовать эти 3 камня?\\nКамень брони · ур. 2 ×2\\nКамень рынка · ур. 1 ×1');
    });
    const modal=page.locator('dialog.tb-scroll-dialog[open]');
    assert.equal(await modal.locator('.td-item').count(),2);
    assert(await modal.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&[...e.querySelectorAll('button')].every(b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})));
    await tapCenter(modal.locator('.td-cancel'));
    assert.equal(await answer(),false);
    await page.evaluate(()=>{window.__ask=window.TowerboundDialog.ask('Задание гильдии','Принять','Победи 12 противников')});
    await tapCenter(modal.locator('.td-accept'));
    assert.equal(await answer(),true);
    await page.evaluate(()=>{window.__ask=window.TowerboundDialog.ask('Название колоды','Сохранить','Имя','Пример')});
    await modal.locator('input').fill('Новая колода');
    await tapCenter(modal.locator('.td-accept'));
    assert.equal(await answer(),'Новая колода');
    console.log("THEMED_DIALOGS_OK");
    await page.emulateMedia({reducedMotion:'no-preference'});

    try{
     await page.evaluate(()=>window.TowerTomes.show({
      account:{diamonds:10},buy:()=>({tier:0,items:[{id:'one'},{id:'one'}]}),
      describe:()=>({}),refresh:()=>{},volume:()=>0
     }));
     const delay=await page.evaluate(()=>new Promise((resolve,reject)=>{
      const track=document.querySelector('.tm-track');
      const timer=setTimeout(()=>reject(Error('Tome animation did not settle: '+[track.isConnected,track.style.transform,document.visibilityState,stopped,document.querySelector('.tm-dialog')?.innerText.slice(0,90)])),16000);
      let stopped;
      const observer=new MutationObserver(()=>{
       if(stopped===undefined&&track.dataset.stopped==='true'&&track.isConnected){
        stopped=performance.now();
        const pos=new DOMMatrix(getComputedStyle(track).transform).m41;
        if(Math.abs(pos+3050)>0.1)reject(Error('Tome off center: '+pos));
       }
       if(!document.querySelector('.tm-book'))return;
       observer.disconnect();clearTimeout(timer);
       resolve(stopped===undefined?-1:performance.now()-stopped);
      });
      observer.observe(document.querySelector('.tm-dialog'),{subtree:true,childList:true});
      observer.observe(track,{attributes:true,attributeFilter:['data-stopped']});
     }));
     console.log('TOME_STOP_DELAY',name,delay);
     assert(delay>=490);
     await tapCenter(page.locator('.tm-dialog [data-tm=close]'));
     await page.locator('.tm-dialog').waitFor({state:'detached',timeout:3000});
    }finally{await page.emulateMedia({reducedMotion:'reduce'})}
}
async function specialBattleJourney(browser,name,url){
 const src=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
 const fixture=src.replace(' boot();',` window.__specialBattle=mode=>{
  const qa=window.TowerboundBalanceQA;
  qa.createCharacter('Артур',mode==='dailyBoss'?'shaman':'assassin');
  const c=live();c.run.active=true;c.progress.currentStage=1;
  if(mode==='portal'){
   c.run.expeditionMap={stage:1,seed:42,currentNodeId:'rift',nodes:[{id:'rift',status:'current',type:'event',eventKind:'destroy_portal'}]};
   if(!startTemporaryPortal('rift'))throw Error('Missing portal');
  }else{
   const plan=engine.beginStage(c.id,1);
   setupTemporaryBossBattle(c,plan,{[mode]:mode==='towerFloor'?42:true,name:'Страж дня',hp:2400,damage:38});
   render();
  }
  return {legacy:supportOptions(live(),battle).legacy,planning:planningAllowed(),moves:combatManeuversEnabled(),limit:trainingSession?.portal?.roundLimit,hp:battle.enemies[0].maxHp};
 };boot();`);
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
  await page.route('**/rpg-rework-ui.js*',r=>r.fulfill({contentType:'application/javascript',body:fixture}));
  await page.addInitScript(()=>{localStorage.clear();window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
  for(const mode of ['dailyBoss','portal','towerFloor','guildRaid']){
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.__specialBattle&&document.querySelector('#tbRpg .tb-v2'));
   await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));
   const result=await page.evaluate(mode=>window.__specialBattle(mode),mode);
   assert.equal(result.legacy,mode==='guildRaid');assert.equal(result.planning,mode!=='guildRaid');assert.equal(result.moves,mode!=='guildRaid');
   if(mode==='portal')assert.equal(result.limit,3);else assert.equal(result.hp,2400);
   await page.waitForFunction(()=>[...document.querySelectorAll('.tb-reference-combat .new-hero-stage-img,.tb-reference-combat .new-enemy-img')].filter(i=>i.complete&&i.naturalWidth>0).length>=2,null,{timeout:10000});
   const layout=await page.evaluate(()=>{
    const arena=document.querySelector('.tb-reference-combat'),redesigned=arena.classList.contains('tb-redesign-combat');
    const selectors=['.new-hero-stage-img','.new-enemy-img','#cardHand','.tb-perspective-footer .new-end-turn'];
    if(redesigned){
     selectors.push('.tb-redesign-commandbar','.tb-redesign-incoming','.tb-redesign-commandbar .tb-energy-orb','.tb-redesign-enemy-vitals .new-enemy-hp-text');
     if(arena.querySelector('.new-hero-potions'))selectors.push('.tb-redesign-commandbar>.new-hero-potions');
    }else selectors.push('.tb-perspective-forecast','.tb-perspective-footer .new-hero-potions');
    const potion=arena.querySelector('.tb-redesign-commandbar>.new-hero-potions'),energyOrb=arena.querySelector('.tb-redesign-commandbar .tb-energy-orb'),toggleButton=arena.querySelector('.tb-redesign-hand-toggle button'),potionButton=potion?.querySelector('.tb-battle-potion'),potionIcon=potion?.querySelector('.tb-potion-icon');
     const box=el=>{const r=el?.getBoundingClientRect();return r&&[r.left,r.top,r.right,r.bottom,r.width,r.height]};
     const draw=arena.querySelector('.tb-reference-piles>.tb-reference-deck'),count=draw?.querySelector('#deckCount'),art=draw?.querySelector('img.tb-perspective-hud-art');
     return {redesigned,potionLayout:potion?{holder:box(potion),energy:box(energyOrb),toggle:box(toggleButton),icon:box(potionIcon),button:box(potionButton),disabled:potionButton?.disabled,hit:potionButton?(()=>{const r=potionButton.getBoundingClientRect();return potionButton.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})():null}:null,drawLayout:draw&&count&&art?{holder:box(draw),count:box(count),art:box(art)}:null,geometry:Object.fromEntries(selectors.map(sel=>{
     const el=arena.querySelector(sel),r=el?.getBoundingClientRect();return [sel,r&&[r.top,r.bottom,r.width]];
    })),incoming:arena.querySelector('.tb-redesign-incoming')?.textContent,
     expectedIncoming:arena.dataset.pveIncomingLabel,energy:arena.querySelector('.tb-energy-orb-value')?.textContent,
     enemyHP:arena.querySelector('.tb-redesign-enemy-vitals .new-enemy-hp-text')?.textContent,
     target:arena.querySelector('.new-enemy-item.selected')?.dataset.target,
     visibleEnemies:[...arena.querySelectorAll('.new-enemy-item')].map(e=>{const img=e.querySelector('.new-enemy-img'),r=img.getBoundingClientRect();return {loaded:img.complete&&img.naturalWidth>0,hit:e.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.42))};})};
   });
   const {geometry}=layout;
   console.log('SPECIAL_BATTLE',name,mode,JSON.stringify(layout));
   for(const [sel,r] of Object.entries(geometry))assert(r&&r[0]>=-1&&r[1]<=845&&r[1]>r[0]&&r[2]>0,mode+' '+sel);
   assert(geometry['#cardHand'][1]<=geometry['.tb-perspective-footer .new-end-turn'][0]+2);
   if(layout.redesigned){
    assert.ok(layout.expectedIncoming&&layout.incoming===layout.expectedIncoming,mode+' shows the real direct incoming forecast');
    assert.match(layout.energy,/\d+/,mode+' shows actual energy');
    assert.match(layout.enemyHP,/\d+\s*\/\s*\d+/,mode+' shows live numeric enemy HP');
    assert.ok(layout.target!==undefined&&layout.visibleEnemies.every(e=>e.loaded&&e.hit),mode+' every loaded enemy is a genuine touch target');
    assert(geometry['.tb-redesign-commandbar'][1]<=geometry['#cardHand'][0]+2,mode+' command strip above hand');
     if(layout.potionLayout){const p=layout.potionLayout;assert(p.energy&&p.holder[0]>=p.energy[2]-1,mode+' potion sits to the right of energy');if(p.toggle)assert(p.holder[2]<=p.toggle[0]+1,mode+' potion does not overlap hand toggle');if(p.button){assert(p.button[4]>=44&&p.button[5]>=44,mode+' potion touch target retained');if(!p.disabled)assert(p.hit,mode+' potion is a genuine touch target');}if(p.icon&&p.icon[4]>0&&p.icon[5]>0)assert(p.icon[0]>=p.holder[0]-1&&p.icon[2]<=p.holder[2]+1&&p.icon[1]>=p.holder[1]-1&&p.icon[3]<=p.holder[3]+1,mode+' potion icon fits its holder');}
     if(layout.drawLayout){const {holder,count,art}=layout.drawLayout;for(const r of [count,art])assert(r[0]>=holder[0]-1&&r[2]<=holder[2]+1&&r[1]>=holder[1]-1&&r[3]<=holder[3]+1,mode+' draw deck art and count fit');}
   }
   if(mode==='guildRaid'){assert.equal(await page.locator('#endturn').count(),0);assert.match(await page.locator('.tb-perspective-footer .tb-raid-card-count').innerText(),/0\s*\/\s*3/);}
   if(mode==='portal'){
    await page.locator('[data-action="training-exit"]').click({timeout:5000});
    await page.locator('.tb-reference-combat').waitFor({state:'detached',timeout:5000});
   }
  }
 }finally{await page.close()}
}
const councilClassIds=['assassin','bishop','dragonkin','destroyer','duelist','elemental','shaman'];
function assertNoCouncilErrors(errors){assert.deepEqual(errors,[]);}
async function classMotionJourney(type,name,url,ids=councilClassIds,errors=[]){
 let browser=null;
 try{
  for(const id of ids){
    // Give each GPU-heavy animation an isolated browser process on CI.
    if(browser)await browser.close();
    console.log(name+' starting '+id);
    const isolated=await openNativeNavigation(type,name+' '+id,url,{viewport:{width:440,height:956},isMobile:true,hasTouch:true,reducedMotion:'no-preference',serviceWorkers:'block'},async page=>{
     page.on('pageerror',e=>{errors.push(e.message);console.error(id,e.message)});
     page.on('console',m=>{if(/Skipped (cast animation|damage light|arena backdrop)/.test(m.text()))errors.push(m.text())});
     await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
     await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
     await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');});
    },'load');browser=isolated.browser;const page=isolated.page;
    await page.locator('#tbxSplash').waitFor({state:'detached',timeout:10000});
    await page.waitForFunction(()=>window.TowerboundRework&&window.TowerboundBalanceQA&&document.querySelector('#tbRpg .tb-v2'));
    await page.evaluate(id=>{
     const qa=window.TowerboundBalanceQA;
     qa.createCharacter('Артур',id);
     window.TowerboundRework.state.characters[0].run.active=true;
     qa.startStage(1);
    },id);
    await page.waitForFunction(()=>{
     const img=document.querySelector('.new-hero-stage-img');
     const rear=img?.closest('.new-hero-stage')?.dataset.heroRear==='true';
     const rearReady=rear&&img.complete&&img.naturalWidth&&img.getBoundingClientRect().height>20&&!img.__tbRig&&!img.__tbAssassinRig;
     return (rearReady||((img?.__tbRig||img?.__tbAssassinRig)?.loaded&&img.naturalWidth))&&
       [...document.querySelectorAll('.new-enemy-img,.card-image')].every(i=>i.naturalWidth);
    },null,{timeout:12000});
    await page.waitForFunction(()=>{
     const actor=document.querySelector('.new-enemy-item.selected'),sprite=actor?.querySelector('.tb-foe-mesh'),native=actor?.querySelector('.new-enemy-img');
     const ua=navigator.userAgent,webkit=/AppleWebKit/i.test(ua)&&(/iPhone|iPad|iPod/i.test(ua)||!/(Chrome|Chromium|Edg|OPR|Android)/i.test(ua));
     if(actor?.closest('.tb-perspective-pve')){
      if(!native||!native.complete||!native.naturalWidth||sprite||native.classList.contains('tb-rigged-foe'))return false;
      const r=native.getBoundingClientRect(),cs=getComputedStyle(native);return r.width>20&&r.height>20&&cs.visibility==='visible'&&Number(cs.opacity)>.3&&actor.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.42));
     }
     if(!sprite||getComputedStyle(sprite).pointerEvents!=='none')return false;
     const pixels=sprite.getContext('2d').getImageData(0,0,sprite.width,sprite.height).data;
     for(let i=3;i<pixels.length;i+=4)if(pixels[i]>10)return true;
     return false;
    },null,{timeout:12000});
    console.log(name,id,'rig ready');
    await page.waitForTimeout(300);
    await page.locator('[data-card-play]').first().waitFor({state:'visible'});
    // Install a nonlethal fixture before rendering its real, enabled card
    // button. Then use an actual native touch, not a stale script-click.
    await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,me=window.TowerboundRework.state.characters[0],target=Number(document.querySelector('.new-enemy-item.selected')?.dataset.target);me.currentEnergy=3;me.hand[0]={...qa.cardDatabase().strike,instanceId:'council-motion-qa',effects:{damage:1,damageType:'physical'}};qa.setTarget(target);});
    const result=await page.evaluate(()=>{
     const img=document.querySelector('.new-hero-stage-img');
     window.oldRig=img.__tbRig||img.__tbAssassinRig;
     const el=document.querySelector('.new-enemy-item.selected');
     const c=document.querySelector('.new-hero-stage canvas'),rear=img.closest('.new-hero-stage')?.dataset.heroRear==='true';
     const visible=rear?img.getBoundingClientRect().height>20&&getComputedStyle(img).visibility==='visible'&&!window.oldRig:!!c&&c.getBoundingClientRect().height>20&&getComputedStyle(c).display!=='none';
     const qa=window.TowerboundBalanceQA,me=window.TowerboundRework.state.characters[0];
     // Non-lethal, accepted card receipt: a rejected or finishing hit must not
     // create an unrelated cast toward a replacement enemy.
     const before=qa.snapshot().battle.cardsPlayedThisTurn;
     // Arm before the touch, so an expensive WebKit redraw cannot hide
     // the entire effect between browser automation round trips.
     window.councilStrikeFrame=null;window.councilRearFrame=null;window.councilRearEffect=null;window.councilAtlasSamples=new Map();
     const deadline=performance.now()+12000;window.councilMotionDiag={samples:0,accepted:before,pose:null,casts:0};
     document.addEventListener('tb:combat-animation',e=>{if(e.detail?.className?.startsWith('tb-attack-'))window.councilMotionDiag.motionEvent=e.detail.className;},true);
     function captureStrike(){
      const activeImg=document.querySelector('.new-hero-stage-img'),pose=activeImg&&getComputedStyle(activeImg);window.councilMotionDiag.samples++;window.councilMotionDiag.pose=pose?.animationName;if(document.querySelector('.tb-rear-cast-effect'))window.councilMotionDiag.casts++;
      if(rear&&activeImg?.className.includes('tb-attack-')&&pose?.animationName.includes('tbRearPerspectiveAttack')&&pose.translate!=='none'&&Math.abs(parseFloat(pose.translate.split(' ')[1]||'0'))>.5){
       window.councilRearFrame={translate:pose.translate,scale:pose.scale,animation:pose.animationName};
      }
      // Articulated rear attacks temporarily hide the original PNG and move
      // its actual clipped, visible WAAPI pieces. Sample those painted parts
      // rather than requiring translate on the deliberately frozen source.
      if(rear&&activeImg?.classList.contains('tb-aaa-segment-original')&&window.councilMotionDiag.motionEvent?.startsWith('tb-attack-')){
       const rig=activeImg.parentElement?.querySelector('.tb-aaa-motion-rig'),rect=rig?.getBoundingClientRect();
       if(rig&&rig.dataset.rigPose==='attack'&&rect.width>20&&rect.height>20&&getComputedStyle(rig).display!=='none'){
        // An approved base male Assassin may instead use the actual native 3D
        // frame atlas. Demand two distinct nontransparent rendered frames of
        // the same accepted receipt rather than legacy WAAPI limb matrices.
        if(rig.dataset.rigDirector==='atlas-30fps'){
         const frame=Number(rig.dataset.atlasFrame),canvas=rig.querySelector('canvas.tb-aaa-assassin-atlas-canvas');
         if(activeImg.closest('.new-hero-stage')?.dataset.heroClass==='assassin'&&canvas?.width===296&&canvas.height===320&&Number.isInteger(frame)&&frame>=20&&frame<=66&&Number(rig.dataset.rigImpactReceipt)>0){
          const bytes=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
          let pixels=0,hash=2166136261;for(let i=0;i<bytes.length;i+=4){if(bytes[i+3]>16)pixels++;hash=Math.imul(hash^bytes[i+3],16777619);}
          if(pixels>1000){window.councilAtlasSamples.set(frame,hash>>>0);const samples=[...window.councilAtlasSamples.entries()];if(samples.length>=2&&new Set(samples.map(x=>x[1])).size>=2)window.councilRearFrame={mode:'approved-atlas',attackEvent:window.councilMotionDiag.motionEvent,frames:samples.map(x=>x[0]),uniquePixels:new Set(samples.map(x=>x[1])).size,receipt:Number(rig.dataset.rigImpactReceipt),pixels};}
         }
        }else{
        const parts=[...rig.querySelectorAll('.tb-aaa-motion-upper,.tb-aaa-motion-part')].map(part=>{const style=getComputedStyle(part),matrix=style.transform;let moved=false;try{const m=new DOMMatrixReadOnly(matrix);moved=!m.isIdentity;}catch(_){}return{part:part.className,matrix,moved,visible:style.display!=='none'&&Number(style.opacity)>.12,art:style.backgroundImage};});
        if(parts.some(part=>part.moved&&part.visible)&&parts.some(part=>part.visible&&part.art!=='none'))window.councilRearFrame={mode:'articulated',attackEvent:window.councilMotionDiag.motionEvent,serial:rig.dataset.rigSerial,parts:parts.filter(part=>part.moved&&part.visible)};
        }
       }
      }
      if(rear){const effect=document.querySelector('.tb-rear-cast-effect'),cs=effect&&getComputedStyle(effect),box=effect?.getBoundingClientRect();if(effect&&box.width>5&&box.height>2&&Number(cs.opacity)>.12&&cs.backgroundImage!=='none'){window.councilRearEffect={width:box.width,height:box.height,opacity:cs.opacity,gradient:cs.backgroundImage};if(window.councilRearFrame)return;}}
      const canvas=document.querySelector('#tbStrikeLight');
      if(canvas?.width&&canvas.height){
       const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
       for(let i=3;i<pixels.length;i+=4)if(pixels[i]>10){
        window.councilStrikeFrame=canvas.toDataURL();if(!rear||window.councilRearFrame)return;
       }
      }
      if(performance.now()<deadline)requestAnimationFrame(captureStrike);
     }
     requestAnimationFrame(captureStrike);
     return {visible,rear,cast:!!document.querySelector('#tbStrikeLight,.tb-rear-cast-effect'),target:!!el,before};
    });
    assert.ok(result.visible&&result.target&&!result.cast,name+' only queues '+id+' cast until receipt '+JSON.stringify(result));
    const tapPoint=await page.locator('[data-card-play="0"]').evaluate(el=>{const r=el.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.45;return{x,y,hit:el.contains(document.elementFromPoint(x,y)),enabled:!el.disabled};});
    assert.ok(tapPoint.hit&&tapPoint.enabled,name+' card must be genuinely tappable '+JSON.stringify(tapPoint));await page.touchscreen.tap(tapPoint.x,tapPoint.y);
    const motionChoice=page.locator('[data-card-choice="default"]');if(await motionChoice.count())await motionChoice.tap();
    await page.waitForFunction(before=>window.TowerboundBalanceQA.snapshot().battle?.cardsPlayedThisTurn>before,result.before,{timeout:8000});
    const shot=path.join(root,'artifacts','council-'+name+'-'+id+'.png');
    // Capture a nontransparent frame in the same polling callback as the
    // accepted receipt. A separate round trip can miss the short-lived canvas
    // on software-rendered WebKit while the rig is being redrawn.
    if(result.rear){
     try{await page.waitForFunction(()=>!!window.councilRearFrame&&!!window.councilRearEffect,null,{timeout:10000});}catch(e){console.error('REAR_MOTION_DIAG',name,id,JSON.stringify(await page.evaluate(()=>({diag:window.councilMotionDiag,pose:window.councilRearFrame,effect:window.councilRearEffect,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,body:document.body.className}))));throw e;}
     const {pose,effect}=await page.evaluate(()=>({pose:window.councilRearFrame,effect:window.councilRearEffect}));
     if(pose.mode==='approved-atlas'){assert.equal(id,'assassin');assert.match(pose.attackEvent,/^tb-attack-assassin$/);assert.ok(pose.receipt>0&&pose.frames.length>=2&&pose.uniquePixels>=2&&pose.pixels>1000,name+' genuine painted 3D atlas attack '+id);}else if(pose.mode==='articulated'){assert.match(pose.attackEvent,/^tb-attack-/,name+' accepted articulated attack '+id);assert.ok(pose.parts.some(part=>part.moved&&part.visible),name+' visible articulated pose '+id);}else assert.match(pose.animation,/tbRearPerspectiveAttack/,name+' genuine rear attack pose '+id);
     assert.ok(effect.width>5&&Number(effect.opacity)>.12&&effect.gradient!=='none',name+' actual painted native cast '+id);
     console.log(name,id,'accepted native pose/cast',JSON.stringify({pose,effect}));
     await page.locator('.tb-rear-cast-effect').waitFor({state:'detached',timeout:5000});
     // WebKit's screenshot endpoint previously hung after real positive
     // animation assertions; capture when transient compositing is settled.
     if(name==='WebKit'){
      try{await page.screenshot({path:shot,animations:'disabled',timeout:8000});}
      catch(e){console.warn('WebKit screenshot-only limitation',id,String(e).slice(0,200));const live=await page.evaluate(()=>{const end=document.querySelector('#endturn'),r=end?.getBoundingClientRect();return !!r&&r.width>0&&end.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});assert.ok(live,'WebKit must remain responsive after capture limitation');}
     }else await page.screenshot({path:shot});
    }else{
     await page.waitForFunction(()=>!!window.councilStrikeFrame,null,{timeout:6000});
     const png=await page.evaluate(()=>window.councilStrikeFrame);
     assert.ok(png?.startsWith('data:image/png;base64,'),name+' painted '+id);
     fs.writeFileSync(shot,Buffer.from(png.split(',')[1],'base64'));
     await page.locator('#tbStrikeLight').waitFor({state:'detached',timeout:5000});
     await page.waitForFunction(()=>window.oldRig.dead||window.oldRig.mode==='idle',null,{timeout:5000});
    }
    const after=await page.evaluate(()=>{
     const img=document.querySelector('.new-hero-stage-img');
     return !img||(img.closest('.new-hero-stage')?.dataset.heroRear==='true'? !img.__tbRig&&!img.__tbAssassinRig:window.oldRig===(img.__tbRig||img.__tbAssassinRig));
    });
    assert.ok(after,name+' reuses rig for '+id);
    console.log(name+' '+id+' motion passed');
    await page.close();
   }
  assertNoCouncilErrors(errors);
 }finally{if(browser)await browser.close();}
}
async function councilJourney(type,name,url){
 const group=process.env.TB_COUNCIL_GROUP||'all',selected=process.env.TB_COUNCIL_CASE||null;
 if(group==='advanced')return advancedCombatJourney(type,name,url,selected);
 if(group==='mob')return nativeMobMotionJourney(type,name,url);
 if(group==='stats')return nativeArenaStatsJourney(type,name,url);
 if(group==='cinema')return nativeCinematicReceiptJourney(type,name,url,selected);
 if(group==='class'){if(!councilClassIds.includes(selected))throw Error('Unknown council class fixture '+selected);return classMotionJourney(type,name,url,[selected]);}
 if(group!=='all'&&group!=='receipt')throw Error('Unknown council group '+group);
 let browser=await type.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');});
  await page.goto(url,{waitUntil:'load'});
  await page.waitForFunction(()=>window.TowerboundRework&&window.TowerboundBalanceQA&&window.__TB_AUDIT_LOCAL_CLOUD&&window.TowerboundCloud?.signedIn&&window.TowerboundCloud?.savesReady&&document.querySelector('#tbRpg .tb-v2'));
  await specialBattleJourney(browser,name,url);
  await mobileDialogsAndTomes(page,name);
  await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));
  await page.evaluate(()=>{
   const qa=window.TowerboundBalanceQA;
   qa.createCharacter('Артур','assassin');
   window.TowerboundRework.state.characters[0].run.active=true;
   qa.startStage(1);
  });
  const council=page.locator('#tbTactics');
  fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});
  for(const [width,height] of [[390,844],[320,568],[430,932]]){
   await page.setViewportSize({width,height});
   // Safari/WebKit may deliver the resize before recomputing dvh/fixed descendants.
   // Wait for actual rendered host and field to be fully inside the new viewport;
   // no fake CSS, re-render or bypass. A persistently stale layout still fails.
   const stableViewport=()=>page.evaluate(async({width,height})=>{
    const sample=()=>{const root=document.querySelector('#tbRpg'),screen=root?.querySelector('.tb-v2[data-screen="battle"]'),arena=screen?.querySelector('.new-battle-wrap'),rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};return{viewport:[innerWidth,innerHeight],visual:window.visualViewport?[visualViewport.width,visualViewport.height]:null,root:rect(root),screen:rect(screen),arena:rect(arena),styles:[root,screen,arena].map(e=>{if(!e)return null;const s=getComputedStyle(e);return{width:s.width,height:s.height,minWidth:s.minWidth,minHeight:s.minHeight,maxWidth:s.maxWidth,maxHeight:s.maxHeight,position:s.position}})}};
    const all=[];
    for(let i=0;i<3;i++){await new Promise(requestAnimationFrame);all.push(sample());}
    const good=x=>x.viewport[0]===width&&x.viewport[1]===height&&[x.root,x.screen,x.arena].every(r=>r&&Math.abs(r[0])<=2&&Math.abs(r[1])<=2&&Math.abs(r[2]-width)<=2&&Math.abs(r[3]-height)<=2);
    return {all,ok:all.every(good)};
   },{width,height});
   let layout=await stableViewport();
   for(let attempt=0;!layout.ok&&attempt<20;attempt++){await page.waitForTimeout(100);layout=await stableViewport();}
   if(!layout.ok){console.error('COUNCIL_VIEWPORT_STALE',name,width,height,JSON.stringify(layout));await page.screenshot({path:path.join(root,'artifacts','council-'+name+'-'+width+'-viewport-stale.png')}).catch(()=>{});}
   assert.ok(layout.ok,'battle surface must settle within actual resized viewport');
   await page.waitForFunction(()=>{
    const images=Array.from(document.querySelectorAll('#cardHand .card-image'));
    return images.length>0&&images.every(img=>img.complete&&img.naturalWidth>0);
   },null,{timeout:10000});
   const briefs=await page.locator('.tb-reference-combat #cardHand .v2-card').evaluateAll(cards=>cards.map(card=>{
    const rect=el=>el.getBoundingClientRect(),brief=card.querySelector('.tb-hand-brief'),r=rect(brief),box=rect(card);
    return {text:brief.textContent,w:box.width,h:box.height,art:rect(card.querySelector('.card-img-wrapper')).height,
     ok:r.height>=28&&r.bottom<=box.bottom+1&&rect(card.querySelector('.card-name')).bottom<=r.top+1&&r.bottom<=rect(document.querySelector('[data-action="end-turn"]')).top+1};
   }));
   console.log('HAND_BRIEF',name,width,JSON.stringify(briefs));
   assert(briefs.every(b=>b.ok&&b.text&&b.art>0),'Card effects fit between title and turn controls');
   const settings=page.locator('[data-action="battle-settings"]'),icon=settings.locator('svg');
   const report=()=>page.evaluate(()=>{
    const b=document.querySelector('[data-action="battle-settings"]'),svg=b?.querySelector('svg');
    const info=e=>{if(!e)return null;const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {name:e.tagName,class:e.getAttribute('class'),rect:[r.x,r.y,r.width,r.height],display:s.display,visibility:s.visibility,opacity:s.opacity,stroke:s.stroke,overflow:s.overflow,clip:s.clipPath,html:e.outerHTML.slice(0,500)}};
    const parents=[];for(let e=svg;e&&parents.length<7;e=e.parentElement)parents.push(info(e));
    const r=b?.getBoundingClientRect(),hit=r?document.elementFromPoint(r.x+r.width/2,r.y+r.height/2):null;
    const matching=[];for(const sheet of document.styleSheets){try{for(const rule of sheet.cssRules){if(rule.selectorText&&svg&&svg.matches(rule.selectorText)&&/display|visibility|opacity|width|height/.test(rule.style.cssText))matching.push({sheet:sheet.href,selector:rule.selectorText,style:rule.style.cssText.slice(0,240)})}}catch(_){}}
    return{screen:document.querySelector('#tbRpg .tb-v2')?.dataset.screen,body:document.body.className,viewport:[innerWidth,innerHeight],settings:info(b),icon:info(svg),parents,matching,hit:hit?.outerHTML.slice(0,400),canTap:!!b&&!!hit&&b.contains(hit),cloud:!!window.__TB_AUDIT_LOCAL_CLOUD};
   });
   try{
    await revealNativeBattleAction(page,settings);
    await settings.waitFor({state:'visible',timeout:3000});
    await icon.waitFor({state:'visible',timeout:3000});
    const actual=await report();console.log('COUNCIL_SETTINGS',name,width,height,JSON.stringify(actual));
    assert.ok(actual.icon.rect[2]>=16&&actual.icon.rect[3]>=16&&actual.icon.opacity!=='0'&&actual.icon.stroke!=='none','painted settings glyph');
    assert.ok(actual.canTap,'reachable battle settings');
    await settings.tap({timeout:3000});
    const dialog=page.locator('#tbBattleSettings .tb-battle-settings-card');
    await dialog.waitFor({state:'visible',timeout:3000});
    await dialog.locator('[data-bs="close"]').tap();
    await dialog.waitFor({state:'detached',timeout:10000});
   }catch(err){console.error('COUNCIL_SETTINGS_FAILURE',name,width,height,JSON.stringify(await report()));await page.screenshot({path:path.join(root,'artifacts','council-'+name+'-'+width+'-settings-failure.png')}).catch(()=>{});throw err;}
   if(width===390)await page.screenshot({path:path.join(root,"artifacts","council-"+name+"-arena.png")});
   await revealNativeBattleAction(page,page.locator('[data-action="open-tactics"]'));
   await page.locator('[data-action="open-tactics"]').tap({timeout:6000});
   await council.waitFor({state:'visible',timeout:3000});
   const round=await page.evaluate(()=>window.TowerboundBalanceQA.snapshot().battle.round);
   await council.locator('[data-view="0"]').focus();
   await page.keyboard.press('Enter');
   assert.equal(await page.evaluate(()=>window.TowerboundBalanceQA.snapshot().battle.round),round);
   for(const [index,pattern] of [/В руке/,/противника/,/Добор/].entries()){
    await council.locator('[data-view="'+index+'"]').tap();
    assert.match(await council.locator('section').innerText(),pattern);
    assert.ok(await council.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.querySelector('section').clientHeight>100));
    if(width===390)await page.screenshot({path:path.join(root,'artifacts','council-'+name+'-'+index+'.png')});
   }
   await council.locator('[data-close]').tap();
   await council.waitFor({state:'detached'});
  }
  // Focused native receipt check runs before the much longer account/map journey.
  const strikeIndex=await page.evaluate(()=>{const h=window.TowerboundRework.state.characters[0].hand;for(const id of ['strike','defend','dash','assassin_poison_blade','assassin_bleed','precise_shot','assassin_shadow']){const i=h.findIndex(c=>c.id===id);if(i>=0)return i;}return 0;});
  await page.locator('#cardHand [data-card-play="'+strikeIndex+'"]').tap();
  const choice=page.locator('[data-card-choice="default"]');
  if(await choice.count())await choice.tap();
  const receipt=page.locator('.tb-card-history-mini.is-hero').first();
  await receipt.waitFor({state:'attached',timeout:8000});
  await openNativeCardHistory(page,name);
  await receipt.waitFor({state:'visible',timeout:8000});
  for(const [width,height] of [[440,956],[375,812],[440,770]]){
   await page.setViewportSize({width,height});
   await openNativeCardHistory(page,name);
   await page.waitForFunction(({width,height})=>{const rail=document.querySelector('.tb-card-history-rail'),pic=rail?.querySelector('img');return !!(rail&&pic&&innerWidth===width&&innerHeight===height&&pic.complete&&pic.naturalWidth>0);},{width,height},{timeout:8000});
   assert.ok(await page.locator('.tb-card-history-rail').evaluate(nativeHistoryFits,{width,height}),name+' history fits its actual disclosure at '+width+'x'+height);
   await receipt.tap({timeout:5000});
   const info=page.locator('.tb-card-history-dialog');await info.waitFor({state:'visible',timeout:3000});
   assert.match(await info.innerText(),/Урон.*?\d+/s,name+' played-card receipt contains damage at '+width+'x'+height);
   await info.locator('.tb-card-history-close').tap();
   await info.waitFor({state:'detached'});
   await page.screenshot({path:path.join(root,'artifacts','council-'+name+'-receipt-'+width+'x'+height+'.png')});
  }
  await closeNativeCardHistory(page);
  console.log(name+' card receipt rail: real tap, image, damage and close at three mobile sizes PASS');
  // Like the class rigs below, each independent GPU-heavy journey gets a
  // fresh browser process. The receipt page has completed all its assertions.
  const errors=[];
  if(process.env.TB_ARENA_MOTION==='1'){
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(/Skipped (cast animation|damage light)/.test(m.text()))errors.push(m.text())});
  }
  await page.close();await browser.close();
  if(group==='receipt'){assertNoCouncilErrors(errors);console.log(name+' isolated council receipt passed');return;}
  await advancedCombatJourney(type,name,url);
  if(process.env.TB_ARENA_MOTION==='1'){
   await nativeMobMotionJourney(type,name,url);
   await nativeArenaStatsJourney(type,name,url);
   await nativeCinematicReceiptJourney(type,name,url);
   await classMotionJourney(type,name,url,councilClassIds,errors);
  }
  console.log(name+' mobile council passed');
 }finally{await browser.close();}
}
async function journeyWithRetry(type,name,viewport,url,lite=false){
 for(let attempt=1;attempt<=2;attempt++){
  try{await journey(type,name,viewport,url,lite);return;}
  catch(error){
   const transientPageCrash=/page crashed|Target page, context or browser has been closed|browser has been closed|context has been closed/i.test(String(error?.message||error));
   if(!transientPageCrash||attempt===2)throw error;
   process.stderr.write('RETRY '+name+' '+viewport.width+'x'+viewport.height+' after transient Page crashed on navigation\\n');
  }
 }
}
(async()=>{
 const server=await startServer(),url='http://127.0.0.1:'+server.address().port+'/';
 try{
  const browserTargets=process.env.TB_SMOKE_BROWSERS==='chromium'?[['Chromium',chromium]]:process.env.TB_SMOKE_BROWSERS==='webkit'?[['WebKit',webkit]]:[['WebKit',webkit],['Chromium',chromium]];
  const viewports=process.env.TB_SMOKE_MOBILE_ONLY==='1'?[{width:390,height:844}]:[{width:1280,height:900},{width:390,height:844},{width:430,height:932}];
  if(process.env.TB_CREATION_ONLY!=="1")for(const [name,type] of browserTargets)await councilJourney(type,name,url);
  if(process.env.TB_COUNCIL_ONLY==="1"){
   // Existing Council job also samples actual boss attacks across both engines.
   if(process.env.TB_ARENA_MOTION==="1"&&!process.env.TB_COUNCIL_GROUP)require('node:child_process').execFileSync(process.execPath,[path.join(root,'tests','boss-motion-browser.cjs')],{stdio:'inherit',timeout:180000});
   return;
  }
  for(const [name,type] of browserTargets){
   for(const viewport of viewports)await journeyWithRetry(type,name,viewport,url,String(name).startsWith('WebKit'));
  }
  process.stdout.write('RPG browser journeys passed: '+browserTargets.map(([name])=>name).join(', ')+'; '+viewports.map(viewport=>viewport.width+'x'+viewport.height).join(', ')+'.\n');
 }catch(error){process.stderr.write((error&&error.stack)||String(error));process.exitCode=1;}
 finally{server.close();}
})();
