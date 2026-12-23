'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=path.join(__dirname,'..'),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const url='http://127.0.0.1:'+server.address().port;
  for(const viewport of [{width:440,height:956},{width:440,height:770}]){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundRework);
   await page.evaluate(()=>{
    const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',20);
    const e=window.TowerboundRework,c=e.state.characters[0];
    c.relics=['bloodstone','steel_heart','scholar_lens','frost_sigil','assassin_blade','war_drums','mirror_shard','arcane_prism','assassin_poison_relic'];
    c.run.active=true;
    c.run.mapEvents[1]=null;
    qa.startStage(1);
   });
   await page.locator('.new-battle-wrap').waitFor();
   const snap=()=>page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters[0],s=c.run.stage.uiBattleSnapshot;return{hand:c.hand.length,block:s.cardState.cardBlock,enemies:s.enemies.map(x=>({hp:x.hp,maxHp:x.maxHp,weak:x.weak})),first:s.combatState.firstAttackDouble,opening:c.run.stage.relicOpeningApplied};});
   const before=await snap();assert.equal(before.hand,6);assert.equal(before.block,10);assert.ok(before.enemies.every(x=>x.weak===1&&x.hp<x.maxHp));assert.equal(before.first,true);assert.equal(before.opening,true);
   const button=page.locator('#cardHand [data-card-play]:not(:disabled)[data-card-type=attack]').first();
   if(await button.count()){
    await button.click();await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].run.stage?.relicFirstAttackConsumed===true);
    assert.equal((await snap()).first,false,'actual touch attack consumes first attack relic');
   }
   assert.ok(await page.locator('.new-battle-relic').count()>=8,'relic indicators remain visible on actual screen');
   assert.deepEqual(errors,[],'browser errors');
   console.log(viewport,'actual opener, relic indicators and attack consumption');
   await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
