'use strict';
// Native mobile UI regression, synthetic hero/items only. No external traffic or actual accounts.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=process.env.TB_TEST_ROOT||path.join(__dirname,'..'),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const url='http://127.0.0.1:'+server.address().port;
  for(const viewport of [{width:440,height:956},{width:440,height:770}]){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundRework);
   const canonical=await page.evaluate(()=>{
    const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',25);
    const e=window.TowerboundRework,c=e.state.characters[0],definitions=e.balance.classes.classes.assassin.unique_items;
    const cases=[['weapon','weapon',0,.06],['armor','chest',1,.04],['charm','amulet',5,.08]];
    const result=[];
    for(const [suffix,slot,index,amount] of cases){
     const id='assassin.unique.'+suffix,spec=definitions.find(x=>x.id===id);if(!spec)throw Error('Missing canonical catalog '+id);
     const make=where=>({id:'qa-'+where+'-'+suffix,name:spec.name,type:'equipment',slot,rarity:spec.quality,classId:'assassin',branchId:'poison',equipmentVersion:3,equipmentSet:true,setId:'assassin.set.legendary',itemLevel:25,stats:{attack:12,defense:8,health:10},refine:0,socketsAvailable:0,installedGems:[],sockets:[],bossLoot:true,uniqueId:id,uniqueEffects:{specializationDamage:999,damageReduction:999,specializationPower:999}});
     const worn=make('worn'),bag=make('bag');c.gear[index]=worn;c.bag.push(bag);
     const p=e.getUniqueEquipmentProperty(worn);if(!p||p.amount!==amount)throw Error('Invalid real catalog property '+id);
     result.push({suffix,index,percent:Math.round(amount*100)+'%',description:p.description,label:p.label});
    }
    // A real catalog ID in the wrong slot is not a valid unique property.
    c.bag.push({id:'qa-invalid-unique',name:'Неверный слот QA',type:'equipment',slot:'head',rarity:'Легендарная',classId:'assassin',equipmentVersion:3,itemLevel:25,stats:{defense:6},refine:0,socketsAvailable:0,uniqueId:'assassin.unique.weapon',uniqueEffects:{specializationDamage:999}});
    c.run.stage=null;c.run.active=false;c.run.playerHp=e.maxHp(c);
    window.TowerboundReworkUI.openProfileTab('gear');return result;
   });
   assert.deepEqual(canonical.map(x=>x.percent),['6%','4%','8%']);
   const tap=async loc=>{await loc.scrollIntoViewIfNeeded();await loc.tap({timeout:5000});};
   const snapshot=()=>page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return [...c.gear.filter(Boolean),...c.bag].filter(x=>x.id.startsWith('qa-')).map(x=>structuredClone(x));});
   const before=await snapshot(),sheet=page.locator('.tb-item-detail-sheet');
   const propertyText=async(locator,expected)=>{await locator.waitFor({state:'visible'});const text=await locator.innerText();assert.ok(text.includes('УНИКАЛЬНОЕ СВОЙСТВО'),text);assert.ok(text.includes(expected.label),text);assert.ok(text.includes(expected.description),text);assert.ok(text.includes(expected.percent),text);assert.doesNotMatch(text,/999/);};
   for(const expected of canonical){
    await tap(page.locator('.tb-paper-slot[data-slot-index="'+expected.index+'"]'));await sheet.waitFor();
    await propertyText(sheet.locator('.tb-unique-property'),expected);
    const box=await sheet.boundingBox();assert.ok(box&&box.x>=-1&&box.x+box.width<=viewport.width+1,'worn detail fits mobile width');
    await tap(sheet.locator('.tb-item-detail-close'));
   }
   await tap(page.locator('.tb-sheet-subnav [data-tab="bag"]'));await page.locator('.tb-inventory').waitFor();
   for(const expected of canonical){
    await tap(page.locator('.tb-inv-tile[data-item-select="qa-bag-'+expected.suffix+'"]'));
    const dock=page.locator('.tb-inv-dock');await dock.waitFor();
    await propertyText(dock.locator('.tb-inv-dock-desc'),expected);
    await tap(dock.locator('[data-inv-detail]'));await sheet.waitFor();
    await propertyText(sheet.locator('.tb-item-detail-description'),expected);
    await tap(sheet.locator('.tb-item-detail-close'));
   }
   await tap(page.locator('.tb-inv-tile[data-item-select="qa-invalid-unique"]'));
   const invalid=page.locator('.tb-inv-dock-desc');await invalid.waitFor();assert.doesNotMatch(await invalid.innerText(),/УНИКАЛЬНОЕ СВОЙСТВО|999/);
   await tap(page.locator('.tb-inv-dock-close'));
   assert.deepEqual(await snapshot(),before,'inspecting both worn and bag items preserves exact serialized item bytes');
   assert.deepEqual(errors,[],'browser errors');
   console.log(viewport,'actual worn slot/bag dock/detail taps: canonical 6/4/8%, invalid catalog-slot rejected, no forged 999, items unchanged');
   await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
