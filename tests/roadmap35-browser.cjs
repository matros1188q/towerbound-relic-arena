'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.TOWERBOUND_REPO||process.cwd(),{chromium}=require(require.resolve('playwright',{paths:[root,__dirname]}));
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});const url='http://127.0.0.1:'+server.address().port;
  for(const viewport of [{width:440,height:956},{width:440,height:770}]){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundRework&&window.TowerboundExpeditionMap);
   await page.evaluate(()=>{
    const qa=window.TowerboundBalanceQA,e=window.TowerboundRework,M=window.TowerboundExpeditionMap,floor=7;
    qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',20);
    const c=e.state.characters[0];c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;e.beginStage(c.id,floor);c.run.playerHp=e.maxHp(c);c.run.completedMapEvents=[floor];c.run.mapEvents={[floor]:null};
    const hash=v=>{let h=2166136261;for(const letter of String(v)){h^=letter.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
    let map,node;for(let n=0;n<2000;n++){map=M.createMap(floor,'roadmap35:'+n,{bossEvery:10,chapters:e.balance.chapters.chapters});node=map.nodes.find(x=>x.type==='battle'&&x.routeId==='standard'&&!M.blockadeAvailable(map,x)&&hash(map.seed+':arena-object:'+x.id)%8===0);if(node)break;}
    if(!node)throw Error('Missing fixture node');while(!M.availableNodes(map).some(x=>x.id===node.id)){const n=M.availableNodes(map).find(x=>x.routeId==='standard');if(!n||n.type==='boss')throw Error('Missing path');M.selectNode(map,n.id);M.completeCurrentNode(map);}
    M.selectNode(map,node.id);c.run.expeditionMap=map;e.setExpeditionEncounter(c.id,'normal',false,false);qa.startStage(floor);
   });
   const crystal=page.locator('[data-arena-object]'),enemy=page.locator('.new-enemy-item[data-target]').first(),card=page.locator('[data-card-play]').first(),end=page.locator('#endturn');
   await crystal.waitFor({state:'visible'});assert.equal(await crystal.isEnabled(),true);
   const hit=async(locator)=>locator.evaluate(el=>{const r=el.getBoundingClientRect(),at=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return{width:r.width,height:r.height,hit:!!at&&el.contains(at),x:r.left,y:r.top,right:r.right,bottom:r.bottom};});
   const box=await hit(crystal),enemyBox=await hit(enemy),cardBox=await hit(card),endBox=await hit(end);
   console.log(viewport,{box,enemyBox,cardBox,endBox});
   assert.ok(box.width>=44&&box.height>=44&&box.hit,'crystal is usable touch target');
   assert.ok(enemyBox.hit&&cardBox.hit&&endBox.hit,'enemy targeting, card dragging surface and end turn remain reachable');
   const block=Number((await crystal.getAttribute('aria-label')).match(/\+(\d+) брони/)[1]);
   const snapshot=()=>page.evaluate(()=>{const qa=window.TowerboundBalanceQA,e=window.TowerboundRework,c=e.state.characters[0],b=qa.snapshot().battle;return{energy:c.currentEnergy,block:b.cardBlock,used:c.run.stage.arenaObject.used,cards:[...c.hand,...c.deck,...c.discard,...c.exhaustPile].map(x=>x.instanceId).sort(),hp:c.run.playerHp,silver:c.silver,xp:c.xp,played:b.cardsPlayedThisTurn};});
   const before=await snapshot();await crystal.tap();await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].run.stage.arenaObject.used===true);const after=await snapshot();
   assert.equal(after.energy,before.energy-1);assert.equal(after.block,before.block+block);assert.equal(after.played,before.played+1);assert.deepEqual(after.cards,before.cards);assert.equal(after.hp,before.hp);assert.equal(after.silver,before.silver);assert.equal(after.xp,before.xp);
   assert.equal(await crystal.isDisabled(),true);assert.ok((await hit(enemy)).hit);assert.ok((await hit(card)).hit);assert.ok((await hit(end)).hit);
   assert.deepEqual(errors,[],'browser errors');
   await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
