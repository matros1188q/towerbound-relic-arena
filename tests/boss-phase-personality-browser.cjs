'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.jpeg':'image/jpeg'};
const original=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
const fixture=original.replace(' boot();',' window.bossPhaseVisualQA={state:()=>battle,phase:updateBossPhase,plan:planEnemyIntents,render};boot();');assert.notEqual(fixture,original);
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(p==='/rpg-rework-ui.js')return res.writeHead(200,{'Content-Type':'application/javascript'}).end(fixture);fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  const kind=process.env.TB_BROWSER||'chromium';browser=await (kind==='webkit'?webkit:chromium).launch({headless:true,...(kind==='webkit'?{}:{args:['--no-sandbox']})});const url='http://127.0.0.1:'+server.address().port;
  const expected={10:'abyss-queen',20:'ash-patriarch',120:'ash-patriarch',250:'mirror-executioner'};
  for(const height of (process.env.TB_NATIVE_HEIGHT?[Number(process.env.TB_NATIVE_HEIGHT)]:[770,956]))for(const stage of (process.env.TB_BOSS_STAGE?[Number(process.env.TB_BOSS_STAGE)]:[10,20,120,250])){
   const page=await browser.newPage({viewport:{width:440,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.bossPhaseVisualQA&&window.TowerboundCombatDepth);
   await page.evaluate(stage=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('bleed',10);const c=window.TowerboundRework.state.characters[0];c.progress.highestEver=stage-1;c.progress.currentStage=stage;c.run.active=true;qa.startStage(stage)},stage);
   const boss=page.locator('.new-enemy-item.tb-boss-enemy');await boss.waitFor();assert.equal(await boss.getAttribute('data-boss-archetype'),expected[stage]);
   assert.match(await boss.locator('.new-enemy-img').getAttribute('src'),new RegExp('/'+expected[stage]+'\\.png$'));
   for(const [phase,hp] of [[1,100],[2,69],[3,29],[4,9]]){
    await page.evaluate(({phase,hp})=>{const h=window.bossPhaseVisualQA,b=h.state(),enemy=b.enemies.find(e=>e.type==='boss');enemy.maxHp=100;enemy.hp=hp;if(phase===1)enemy.shield=0;h.phase(enemy);h.plan();h.render()},{phase,hp});
    const compact=boss.locator('.tb-aaa-combined'),intent=boss.locator('.tb-perspective-intent-art'),summary=page.locator('.tb-reference-target-detail > summary'),detail=page.locator('.tb-reference-target-content'),badge=detail.locator('.tb-reference-boss-phase'),meter=detail.locator('.tb-reference-boss-break');
    assert.equal(await boss.getAttribute('data-boss-phase'),String(phase));
    assert.equal(await compact.getAttribute('data-phase'),String(phase));assert.ok(await compact.isVisible(),'compact phase/break meter visible');assert.ok(await intent.isVisible(),'current intent art visible');
    await summary.tap();assert.equal(await page.locator('.tb-reference-target-detail').getAttribute('open'),'');
    assert.ok(await badge.isVisible(),'expanded actual phase visible');assert.ok(await meter.isVisible(),'expanded actual break details visible');
    assert.match(await badge.innerText(),new RegExp('Фаза '+phase+' / 4'));assert.match(await badge.innerText(),/16-й ход босса убивает/);assert.match(await meter.innerText(),/20% макс. ОЗ/);assert.equal(await badge.getAttribute('data-phase'),String(phase));
    const boxes=await Promise.all([summary,detail,compact,intent,page.locator('#endturn')].map(e=>e.boundingBox()));const [sb,db,cb,ib,hud]=boxes;
    for(const q of [sb,db,cb,ib])assert(q&&q.width>0&&q.height>0&&q.x>=-1&&q.x+q.width<=441&&q.y>=-1&&q.y+q.height<=height+1,JSON.stringify({stage,phase,boxes}));
    assert(db.y+db.height<=hud.y+1,'detail stays above end turn');
    assert(await page.evaluate(()=>{const d=document.querySelector('.tb-reference-target-content');return d.scrollHeight<=d.clientHeight+1||['auto','scroll'].includes(getComputedStyle(d).overflowY)}),'long details can scroll');
    assert.equal(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true);
    console.log('CURRENT_BOSS_PHASE_PASS',JSON.stringify({stage,phase,height,identity:await boss.getAttribute('data-boss-archetype'),compact:await compact.innerText(),detail:await badge.innerText()}));
    await summary.tap();assert.equal(await page.locator('.tb-reference-target-detail').getAttribute('open'),null);
    // Other live enemy information control must not omit phase/deadline/break rules.
    const expectedRules=await boss.evaluate(a=>['.new-enemy-threat','.new-enemy-tactic','.new-enemy-countdown','.tb-boss-phase','.tb-boss-break-meter'].map(s=>a.querySelector(s)).filter(Boolean).map(e=>(e.getAttribute('aria-label')||e.getAttribute('title')||e.textContent).trim()).filter(Boolean));
    await boss.locator('.tb-cine-target-info').tap();const modal=page.locator('.tb-cine-target-dialog');await modal.waitFor();const contents=await modal.locator('.tb-cine-target-rule').allInnerTexts();assert.deepEqual(contents,expectedRules,'direct target modal mirrors live canonical phase and break descriptions');assert.ok(contents.some(x=>x.includes('16-й ход босса убивает'))&&contents.some(x=>x.includes('20% макс. ОЗ')));
    assert(await modal.locator('section').evaluate(d=>d.scrollHeight<=d.clientHeight+1||['auto','scroll'].includes(getComputedStyle(d).overflowY)),'long boss target modal is scrollable');await modal.getByRole('button',{name:'ЗАКРЫТЬ'}).tap();await modal.waitFor({state:'detached'});

    if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'-'+stage+'-'+height+'-phase-'+phase+'.png'});
   }
   assert.equal(errors.length,0,errors.join('; '));await page.close();
  }
  console.log('Boss identity and phase HUD verified for completed stages/viewports printed above; reduced motion');
 }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
