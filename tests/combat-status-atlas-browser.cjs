'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=process.env.TOWERBOUND_REPO||process.cwd(),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(path.basename(f)==='index.html'&&!b.toString().includes('combat-status-atlas.css')?b.toString().replace('</head>','<link rel="stylesheet" href="./combat-status-atlas.css"></head>'):b));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  const kind=process.env.TB_BROWSER||'chromium';browser=await (kind==='webkit'?webkit:chromium).launch({headless:true,...(kind==='webkit'?{}:{args:['--no-sandbox']})});
  const url='http://127.0.0.1:'+server.address().port,page=await browser.newPage({viewport:{width:Number(process.env.TB_NATIVE_WIDTH)||440,height:Number(process.env.TB_NATIVE_HEIGHT)||956},isMobile:!process.env.TB_DESKTOP,hasTouch:!process.env.TB_DESKTOP,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  const requests=[];page.on('request',r=>requests.push(new URL(r.url()).pathname));page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());if(process.env.TB_ATLAS_FALLBACK)await page.route('**/assets/atlases/combat-status.webp',r=>r.abort());
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundCombatDepth);
  await page.evaluate(()=>{
   const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);
   const c=window.TowerboundRework.state.characters[0],engine=qa.engine();
   c.progress.highestEver=16;c.progress.currentStage=17;c.run.active=true;
   engine.beginStage(c.id,17);
   for(const [i,mob] of c.run.stage.mobs.entries()){mob.role='poison';mob.type='normal';mob.mechanic=null;mob.name='Ядовитый страж '+(i+1);}
   qa.startStage(17);
  });
  const state=()=>page.evaluate(()=>window.TowerboundBalanceQA.inspect());
  const before=await state();
  const foe=before.battle.enemies.find(e=>e.alive&&e.index!==before.battle.targetIndex);assert.ok(foe);
  // Real status card, real damage, normal QA-only card play entry point.
  const sourceCard=await page.evaluate(index=>{
   const qa=window.TowerboundBalanceQA,c=window.TowerboundRework.state.characters[0],card=qa.cardDatabase().assassin_poison_blade;
   c.hand=[{...JSON.parse(JSON.stringify(card)),instanceId:'status-card-fixture'}];c.currentEnergy=3;
   qa.setTarget(index);qa.playCard(0);
   return card.name;
  },foe.index);
  // QA playCard invokes the real resolver directly, without its usual UI save/render.
  // Prove the gameplay state before forcing a render, so a failed application cannot
  // masquerade as a UI timing failure.
  const played=await state(),poisoned=played.battle?.enemies.find(e=>e.index===foe.index);
  assert.equal(played.battle?.cardsPlayedThisTurn,before.battle.cardsPlayedThisTurn+1,'real poison card was consumed');
  assert.ok(poisoned?.alive&&poisoned.hp<foe.hp&&poisoned.poison>=3,'real target must receive damage and poison stacks: '+JSON.stringify(poisoned));
  // Two more actual cards on the same living target, not assigned status fields.
  await page.evaluate(index=>{const qa=TowerboundBalanceQA,c=TowerboundRework.state.characters[0],db=qa.cardDatabase();for(const id of ['assassin_bleed','assassin_shadow']){c.hand=[{...JSON.parse(JSON.stringify(db[id])),instanceId:'multi-'+id}];qa.setTarget(index);qa.playCard(0);}},foe.index);
  const multi=await state(),target=multi.battle.enemies.find(e=>e.index===foe.index);assert.ok(target?.alive&&target.poison>=3&&target.bleed>=2&&target.weak>=2,JSON.stringify(target));assert.equal(multi.battle.cardsPlayedThisTurn,before.battle.cardsPlayedThisTurn+3,'three real played cards');
  await page.evaluate(index=>window.TowerboundBalanceQA.setTarget(index),foe.index);
  const afterRender=await state(),oldSelection=afterRender.battle.targetIndex;
  assert.equal(oldSelection,foe.index,'QA target selection rerenders actual state');
  assert.equal(afterRender.battle.enemies.find(e=>e.index===foe.index).poison,poisoned.poison,'rerender neither invents nor changes the applied poison');
  // The approved compact rear-view arena moved status chips to the selected
  // target's native disclosure; the hidden legacy chip is not a touch target.
  const disclosure=page.locator('.tb-reference-target-detail');
  const summary=disclosure.locator('summary');
  const summaryBox=await summary.boundingBox();assert.ok(summaryBox&&summaryBox.height>=32,'target detail must have a comfortable mobile tap area');
  await (process.env.TB_DESKTOP?summary.click():summary.tap());
  const evidence=await disclosure.evaluate(el=>{const wrap=el.querySelector('.new-enemy-statuses')||el.querySelector('.tb-reference-status-list'),frame=wrap.getBoundingClientRect();return {frame:frame.toJSON(),style:{overflow:getComputedStyle(wrap).overflow,maxHeight:getComputedStyle(wrap).maxHeight},buttons:[...wrap.querySelectorAll('button[data-combat-status]')].map(b=>({key:b.dataset.combatStatus,box:b.getBoundingClientRect().toJSON(),label:b.getAttribute('aria-label')}))};});
  console.log('MULTI_STATUS_GEOMETRY',JSON.stringify(evidence));
  assert.deepEqual(evidence.buttons.map(b=>b.key).sort(),['bleed','poison','weak']);if(!process.env.TB_DESKTOP)for(const b of evidence.buttons)assert(b.box.width>=44&&b.box.height>=44&&b.box.top>=evidence.frame.top-1&&b.box.bottom<=evidence.frame.bottom+1&&b.box.left>=evidence.frame.left-1&&b.box.right<=evidence.frame.right+1,'full button must fit detail status group: '+JSON.stringify(evidence));

  if(process.env.TB_ATLAS_FALLBACK){
   for(const key of ['poison','bleed']){
    const image=disclosure.locator('[data-combat-status="'+key+'"] img.new-enemy-status-icon');
    await image.waitFor({state:'visible'});await image.evaluate(el=>el.decode());
    assert.match(await image.getAttribute('src'),new RegExp('status-'+key+'\\.png$'));
    assert.equal((await image.boundingBox()).width,18);
   }
   assert.deepEqual(errors,[]);console.log('PASS actual missing-atlas original PNG fallbacks');return;
  }
  const testDir=process.env.TB_ATLAS_EVIDENCE||path.join(require('node:os').tmpdir(),'tb-atlas-evidence');fs.mkdirSync(testDir,{recursive:true});
  // Actual live effect chips, before swapping only their visual child for the original
  // image as an in-page baseline. Every gameplay event was already resolved above.
  await page.waitForTimeout(300);const relevant=requests.filter(u=>/status-(bleed|poison)\.png$|combat-status\.webp$/.test(u));assert.equal(relevant.filter(u=>u.endsWith('combat-status.webp')).length,1);assert.equal(relevant.filter(u=>u.endsWith('.png')).length,0);
  console.log('ATLAS_REQUESTS',JSON.stringify(relevant));
  const metrics=[];const {spawnSync}=require('node:child_process');
  const poisonButton=disclosure.locator('[data-combat-status="poison"]');await (process.env.TB_DESKTOP?poisonButton.click():poisonButton.tap());
  const modal=page.locator('.tb-status-tooltip-overlay');await modal.waitFor();assert.match(await modal.innerText(),/Стаков:/);const close=modal.locator('[data-status-tooltip-close]');await (process.env.TB_DESKTOP?close.click():close.tap());await modal.waitFor({state:'detached'});
  for(const key of ['poison','bleed']){
   const icon=disclosure.locator('[data-combat-status="'+key+'"] .new-enemy-status-icon');await icon.waitFor({state:'visible'});
   assert.equal(await icon.evaluate(el=>el.classList.contains('tb-status-atlas')),true);
   await page.waitForTimeout(300);
   const iconBounds=await icon.boundingBox(),label=kind+'-'+(process.env.TB_NATIVE_WIDTH||440)+'x'+(process.env.TB_NATIVE_HEIGHT||956)+'-'+key;
   // Screenshot crops contain original live CSS backgrounds behind the chip.
   await icon.screenshot({path:path.join(testDir,label+'-atlas.png'),animations:'disabled'});
   await icon.evaluate((el,k)=>{const img=document.createElement('img');img.className='new-enemy-status-icon';img.src='./art/assets/status-'+(k==='shield'?'armor':k)+'.png';img.alt='';el.replaceWith(img);},key);
   await icon.evaluate(el=>el.decode());const original=await icon.boundingBox();assert.deepEqual(original,iconBounds,'icon geometry changed');
   await icon.screenshot({path:path.join(testDir,label+'-original.png'),animations:'disabled'});
   const pixelCheck=spawnSync('python3',[path.join(root,'tests/combat-status-atlas-pixels.py'),path.join(testDir,label+'-atlas.png'),path.join(testDir,label+'-original.png')],{encoding:'utf8'});assert.equal(pixelCheck.status,0,pixelCheck.stderr);console.log(pixelCheck.stdout.trim());
   metrics.push({key,before:iconBounds,original});
  }
  const oldRequests=requests.filter(u=>/status-(bleed|poison)\.png$/.test(u));assert.equal(new Set(oldRequests).size,2);console.log('ORIGINAL_BASELINE_REQUESTS',JSON.stringify(oldRequests));
  console.log('ATLAS_NATIVE_GEOMETRY',JSON.stringify(metrics));
  console.log('PASS actual runtime status icons + original baseline crops',kind,process.env.TB_NATIVE_WIDTH,process.env.TB_NATIVE_HEIGHT);
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
