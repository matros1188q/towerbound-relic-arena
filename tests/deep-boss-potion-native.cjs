'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const baseline=process.env.QA_EXPECT_BASELINE==='1';
const intercept=({url,file})=>url.pathname==='/rpg-rework-ui.js'?fs.readFileSync(file,'utf8').replace(' boot();',` window.deepBossPotionQA={
 prepare(forbid){battle=null;const c=live(),stage=10;c.progress.currentStage=stage;c.progress.highestEver=9;c.run.stage=null;c.run.expeditionMap=null;c.run.active=true;
 c.run.lastPotionStage=null;c.run.dailyModifier=null;c.run.season={modifier:null};c.run.runModifierId=null;
 engine.beginStage(c.id,stage);engine.setExpeditionEncounter(c.id,'boss',true,true);window.TowerboundBalanceQA.startStage(stage);
 c.run.dailyModifier=forbid?{id:'boss_no_heal',boss_no_potion:true,reward_silver_multiplier:1.3}:null;
 c.run.season={modifier:null};c.run.runModifierId=null;addSummonedBossMobs();c.run.stage.count=c.run.stage.mobs.length;
 c.run.playerHp=1;battle.actor={type:'player',id:'player',name:c.name};battle.paused=false;battle.busy=false;battle.isCardAnimating=false;battle.potionUsedThisTurn=false;
 if(!c.bag.some(x=>x.type==='healing_potion'&&x.quantity>0))c.bag.push({id:'qa-potion',type:'healing_potion',quantity:1});planEnemyIntents();render();
 },
 snap:()=>{const c=live();return{hp:c.run.playerHp,max:engine.maxHp(c),target:battle.targetIndex,qty:c.bag.filter(x=>x.type==='healing_potion').reduce((n,x)=>n+x.quantity,0),last:c.run.lastPotionStage,bossTypes:c.run.stage.mobs.map(x=>x.type),potionReason:battlePotionBlockReason(c),turn:battle.actor?.type};}
 };boot();`):null;
runNative({domain:'deep-boss-potion',intercept,cases:[{viewport:{width:440,height:956},motion:'no-preference'}],fixture:async({page,hero,tap,dismiss,phase,screenshot})=>{
 await hero({classId:'dragonkin',branch:null,level:5,name:'Potion QA'});
 phase('whole boss encounter with daily boss-no-potion modifier');
 await page.evaluate(()=>deepBossPotionQA.prepare(true));await dismiss();
 let snap=await page.evaluate(()=>deepBossPotionQA.snap());assert.deepEqual(snap.bossTypes,['boss','normal','normal']);assert.equal(snap.target,0);assert.equal(snap.potionReason,'Босс: нельзя');
 assert.ok(await page.locator('[data-battle-potion]').first().isDisabled());await tap('.new-enemy-item[data-target="1"]',{scroll:false,vertical:.35});await page.waitForFunction(()=>deepBossPotionQA.snap().target===1);
 const before=await page.evaluate(()=>deepBossPotionQA.snap());const button=page.locator('[data-battle-potion]').first();await screenshot('selected-add');
 if(baseline){assert.equal(before.potionReason,'');assert.equal(await button.isDisabled(),false);await tap('[data-battle-potion]');const after=await page.evaluate(()=>deepBossPotionQA.snap());assert.equal(after.qty,before.qty-1);assert.ok(after.hp>before.hp);console.log('NATIVE_RED_SELECTED_ADD '+JSON.stringify({before,after}));}
 else{assert.equal(before.potionReason,'Босс: нельзя');assert.equal(await button.isDisabled(),true);
  // Tap the native disabled button center (not Playwright force click); no effect.
  const box=await button.boundingBox();assert(box&&box.width>0&&box.height>0);await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);const after=await page.evaluate(()=>deepBossPotionQA.snap());assert.deepEqual(after,before);console.log('NATIVE_GREEN_SELECTED_ADD '+JSON.stringify({before,after}));
 }
 phase('boss encounter without modifier remains usable');
 await page.evaluate(()=>deepBossPotionQA.prepare(false));await dismiss();await tap('.new-enemy-item[data-target="1"]',{scroll:false,vertical:.35});await page.waitForFunction(()=>deepBossPotionQA.snap().target===1);
 const okBefore=await page.evaluate(()=>deepBossPotionQA.snap());assert.equal(okBefore.potionReason,'');assert.equal(await page.locator('[data-battle-potion]').first().isDisabled(),false);await tap('[data-battle-potion]');const okAfter=await page.evaluate(()=>deepBossPotionQA.snap());assert.equal(okAfter.qty,okBefore.qty-1);assert.ok(okAfter.hp>okBefore.hp);console.log('NATIVE_ORDINARY_CONTROL '+JSON.stringify({before:okBefore,after:okAfter}));await screenshot('modifier-off');
}}).catch(e=>{console.error(e);process.exitCode=1;});
