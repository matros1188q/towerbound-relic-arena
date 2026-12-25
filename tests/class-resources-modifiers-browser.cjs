'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const {serverFor,setupPage,realTouch}=require('./visual210-p2-native.cjs');
(async()=>{
 const server=await serverFor(path.resolve(__dirname,'..'));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.TB_CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  for(const [id,key,label,first,expected] of [
   ['assassin','combo','Комбо','strike',0],['destroyer','rage','Ярость','destroyer_warcry',2],
   ['duelist','charges','Заряды','strike',1],['bishop','faith','Вера','defend',1],
   ['dragonkin','element','Стихия','dragonkin_frost','ice'],['elemental','magicCharge','Магия','defend',1],
   ['shaman','totem','Тотемы','defend',1]
  ]){
   const page=await browser.newPage({viewport:{width:440,height:956},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   try{
    await setupPage(page,{url:server.url,seed:1234});
    await page.evaluate(({id,first})=>{
     const q=window.TowerboundBalanceQA;q.createCharacter('Ресурс',id);const e=q.engine(),c=e.state.characters[0];
     c.progress.highestEver=1;c.progress.currentStage=2;c.run.active=true;e.beginStage(c.id,2);c.run.runModifierId='arcane_hunt';q.startStage(2);
     c.hand=[{...JSON.parse(JSON.stringify(q.cardDatabase()[first])),instanceId:'test-first'}];c.currentEnergy=3;q.setTarget(0);
    },{id,first});
    const snapshot=()=>page.evaluate(()=>window.TowerboundBalanceQA.snapshot());
    let before=await snapshot();const ctrl=page.locator('.tb-class-resource-control');
    await ctrl.waitFor();assert.match(await ctrl.innerText(),new RegExp(label,'i'));
    await realTouch(page,'.tb-class-resource-control');await page.locator('.tb-class-resource-overlay').waitFor();
    assert.match(await page.locator('#tbClassResourceTitle').innerText(),new RegExp(label,'i'));await realTouch(page,'[data-resource-close]');
    await realTouch(page,'[data-card-play="0"]');await page.waitForFunction(()=>window.TowerboundBalanceQA.snapshot().battle?.cardsPlayedThisTurn>0,{},{timeout:10000});
    let after=await snapshot();assert.equal(after.character[key],expected,id+' real resource');
    assert.equal(after.battle.arcaneHuntDiscount,0,id+' first paid card consumes discount');
    assert.equal(errors.length,0,errors.join('; '));console.log('PASS',id,before.character[key],after.character[key],before.character.currentEnergy,after.character.currentEnergy);
    if(['destroyer','duelist','shaman'].includes(id)){
      // Exercise UI spending with a bounded QA fixture; the real gain above used a card.
      await page.evaluate(({key})=>{const q=window.TowerboundBalanceQA,c=q.engine().state.characters[0];c[key]=3;q.setTarget(0);},{key});
      await realTouch(page,'.tb-class-resource-control');await realTouch(page,'[data-resource-spend]');
      const spent=await snapshot();
      if(id==='destroyer'){assert.equal(spent.character.rage,0);assert.equal(spent.battle.cardBlock,after.battle.cardBlock+6);}
      else if(id==='duelist'){assert.equal(spent.character.charges,0);assert.equal(spent.battle.nextAttackDamageBonus,(after.battle.nextAttackDamageBonus||0)+4);}
      else{assert.equal(spent.battle.shamanFreeMode,true);await realTouch(page,'.tb-class-resource-control');await realTouch(page,'[data-resource-spend]');assert.equal((await snapshot()).battle.shamanFreeMode,false);}
      assert.equal(errors.length,0,errors.join('; '));console.log('PASS actual spending control',id);
    }
   }finally{await page.close();}
  }
 }finally{await browser?.close();await new Promise(r=>server.server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
