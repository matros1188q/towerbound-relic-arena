'use strict';
// Native touch verification for the accepted boss animation (not a fake pose
// event); run with Playwright and complete repository assets.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.svg':'image/svg+xml','.mp3':'audio/mpeg'};
const original=fs.readFileSync(process.env.TB_MOTION_SOURCE||path.join(root,'rpg-rework-ui.js'),'utf8'),marker=' boot();';
const fixture=original.replace(marker,` window.__BossMotionFixture=(stage)=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Страж','assassin');qa.prepareSpecialization('bleed',10);const c=live();c.progress.highestEver=stage-1;c.progress.currentStage=stage;c.run.active=true;qa.startStage(stage);const e=battle.enemies.find(x=>x.type==="boss");c.run.playerHp=engine.maxHp(c);battle.fastBattle=false;return {index:e.index,action:e.intent.type,hp:c.run.playerHp};};boot();`);
assert.notEqual(fixture,original);
(async()=>{
 const server=http.createServer((req,res)=>{const part=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(part==='/'?'/index.html':part));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(part==='/rpg-rework-ui.js')return res.writeHead(200,{'Content-Type':'application/javascript'}).end(fixture);fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'public, max-age=600'}).end(b));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port;
 try{for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]].filter(([name])=>!process.env.TB_BOSS_BROWSER||name.toLowerCase()===process.env.TB_BOSS_BROWSER)){
  const browser=await engine.launch({headless:true,...(name==='Chromium'&&process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{}),args:name==='Chromium'?['--no-sandbox']:[],...(name==='WebKit'?{proxy:{server:'http://127.0.0.1:9',bypass:'localhost,127.0.0.1'}}:{})});
  try{for(const height of [770,956].filter(h=>!process.env.TB_NATIVE_HEIGHT||h===Number(process.env.TB_NATIVE_HEIGHT)))for(const stage of [20,80].filter(s=>!process.env.TB_BOSS_STAGE||s===Number(process.env.TB_BOSS_STAGE))){
   const page=await browser.newPage({viewport:{width:440,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',...(process.env.TB_ENEMY_VIDEO?{recordVideo:{dir:process.env.TB_ENEMY_VIDEO,size:{width:440,height}}}:{})}),errors=[];
   try{
    page.on('pageerror',e=>errors.push(e.message));if(name!=='WebKit')await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
    await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
    await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.__BossMotionFixture&&window.TowerboundBossMotion);
    const expected=await page.evaluate(stage=>window.__BossMotionFixture(stage),stage);
    const boss=page.locator('.tb-boss-enemy[data-target="'+expected.index+'"]');await boss.waitFor({state:'visible'});
    await page.waitForFunction(()=>document.querySelector('.tb-boss-enemy .new-enemy-img')?.naturalWidth>0);
    // Wait for the entrance pose and card transition to release the actor.
    await page.waitForTimeout(1400);
    await page.evaluate(()=>{window.__bossFrame=null;window.__bossEvents=[];window.__bossSamples=[];document.addEventListener('tb:combat-animation',e=>{window.__bossEvents.push({kind:e.detail?.className,action:e.detail?.bossAction,at:performance.now()})},true);const deadline=performance.now()+15000;function sample(){
      const rig=document.querySelector('.tb-boss-rig[data-boss-rig-pose="attack"]');if(window.__bossSamples.length<200)window.__bossSamples.push({at:performance.now(),hasRig:!!rig});if(rig){const parts=[...rig.querySelectorAll('.tb-boss-rig-upper,.tb-boss-rig-head,.tb-boss-rig-limb')].map(n=>({name:n.className,matrix:getComputedStyle(n).transform,visible:n.getBoundingClientRect().width>10}));const actual=[...rig.querySelectorAll('.tb-boss-rig-part')].filter(n=>getComputedStyle(n).backgroundImage!=='none').length;
       if(actual>=3&&parts.some(n=>n.visible&&n.matrix!=='none'&&!new DOMMatrixReadOnly(n.matrix).isIdentity))window.__bossFrame={id:rig.dataset.bossRigIdentity,action:rig.dataset.bossRigAction,parts,actual};
      }if(!window.__bossFrame&&performance.now()<deadline)requestAnimationFrame(sample);
     }requestAnimationFrame(sample);
    });
    const button=page.locator('#endturn');await button.waitFor({state:'visible'});
    const tap=await button.evaluate(el=>{const r=el.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.5;return{x,y,hit:el.contains(document.elementFromPoint(x,y)),enabled:!el.disabled};});
    assert.ok(tap.hit&&tap.enabled,'native end-turn is accessible');await page.touchscreen.tap(tap.x,tap.y);
    try{await page.waitForFunction(()=>!!window.__bossFrame,null,{timeout:15000});}catch(err){console.error('BOSS_NATIVE_DIAGNOSTIC',JSON.stringify(await page.evaluate(()=>({events:window.__bossEvents,frames:window.__bossSamples,rigStatus:window.TowerboundBossMotion?.status(),visibility:document.visibilityState,hidden:document.hidden,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,snapshot:{round:window.TowerboundBalanceQA.snapshot()?.battle?.round,actor:window.TowerboundBalanceQA.snapshot()?.battle?.actorType},rigs:[...document.querySelectorAll('.tb-boss-rig')].map(e=>({pose:e.dataset.bossRigPose,identity:e.dataset.bossRigIdentity,action:e.dataset.bossRigAction}))}))));throw err;}
    const frame=await page.evaluate(()=>window.__bossFrame);
    assert.equal(frame.id,stage===20?'ash-patriarch':'void-hunter-boss');
    assert.equal(frame.action,expected.action);assert.ok(frame.actual>=3);assert.deepEqual(errors,[]);
    console.log(name,height,stage,'real accepted boss animation',JSON.stringify(frame));if(process.env.TB_ENEMY_VIDEO){fs.writeFileSync(path.join(process.env.TB_ENEMY_VIDEO,name+'-'+stage+'-'+height+'.json'),JSON.stringify(frame));await page.waitForTimeout(600);}
   }finally{await page.close();}
  }}finally{await browser.close();}
 }}finally{server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
