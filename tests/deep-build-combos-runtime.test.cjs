'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=process.env.TB_TEST_ROOT||path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs,D=require(path.join(root,'deep-build-combos.js'));
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function fixture(recipe){
 const rootEl=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body:element(),documentElement:element(),getElementById:key=>key==='tbRpg'?rootEl:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-card-history','deep-build-combos','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','run-deck-systems'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.ritualHooks={state:()=>battle,make:createCardInstance,save,restore:c=>{battle=null;const ok=restoreSavedBattle(c);if(ok)screen="battle";return ok},preview:(card,target)=>prepareCardPreview(card,live(),target),profile:deepBuildRecipeMarkup};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Ritual QA',recipe.classId);qa.prepareSpecialization(recipe.branch,10);
 const c=engine.state.characters[0],h=ctx.ritualHooks;
 c.progress.highestEver=20;engine.state.account.familiarChest.owned.push(recipe.familiar);engine.chooseFamiliar(c.id,recipe.familiar);c.relics.push(recipe.relic);
 c.gear[["weapon","chest","head","boots","hands","amulet","offhand","ring","belt"].indexOf(recipe.slot)]={id:'fixture-refined-gear',type:'equipment',classId:recipe.classId,slot:recipe.slot,refine:recipe.gearMode==="rune"?6:3,rarity:'Обычная',stats:{}};
 if(recipe.gearMode==="pair")c.gear[["weapon","chest","head","boots","hands","amulet","offhand","ring","belt"].indexOf(recipe.pairedSlot)]={id:'fixture-second-gear',type:'equipment',classId:recipe.classId,slot:recipe.pairedSlot,rarity:'Обычная',stats:{}};
 c.run.active=true;c.run.id="fixture-ritual-"+recipe.branch;
 for(const id of [recipe.first,recipe.second])if(![...c.deck,...c.hand,...c.discard].some(card=>card.id===id))c.deck.push(h.make(id));
 qa.startStage(1);const b=h.state();assert.ok(b);assert.equal(c.run.stage.familiarV1?.id,recipe.familiar,'actual familiar lock');
 for(const e of b.enemies){e.hp=e.maxHp=100000;e.stunned=true;}
 c.currentEnergy=3;
 const get=id=>[...c.deck,...c.hand,...c.discard,...c.exhaustPile].find(card=>card.id===id);
 const toHand=id=>{const card=get(id);assert.ok(card);if(!c.hand.includes(card)){for(const p of ['deck','discard','exhaustPile'])if(c[p].includes(card))c[p].splice(c[p].indexOf(card),1);c.hand.push(card);}return card};
 toHand(recipe.first);toHand(recipe.second);
 return {c,qa,h,toHand};
}
(async()=>{
 for(const r of Object.values(D.BUILDS)){
  const {c,qa,h,toHand}=await fixture(r);let b=h.state(),target=b.enemies.find(e=>e.index===b.targetIndex);
  const a=toHand(r.first),second=toHand(r.second);
  assert.match(h.profile(c),new RegExp(r.name));
  assert.equal(h.preview(second,target).deepBuild,null);
  assert.equal(h.preview(a,target).deepBuild?.kind,'prime');
  assert.equal(b.deepBuildV1,undefined);
  if(a.cost>0){c.currentEnergy=0;if(h.preview(a,target).price.cost>0){qa.playCard(c.hand.indexOf(a));assert.equal(b.deepBuildV1,undefined,'rejected play must not prime');}c.currentEnergy=3;}
  qa.playCard(c.hand.indexOf(a));assert.equal(b.deepBuildV1?.used,false,r.branch+' armed');
  assert.equal(b.deepBuildV1?.targetIndex,target.index);
  h.save();assert(h.restore(c));b=h.state();target=b.enemies.find(e=>e.index===b.targetIndex);
  assert.equal(b.deepBuildV1?.used,false,'actual UI save/restore armed state');
  const actualSecond=toHand(r.second),plan=h.preview(actualSecond,target);
  assert.equal(plan.deepBuild?.kind,'trigger',r.branch+' expected trigger '+JSON.stringify({target,block:b.cardBlock}));
  assert.equal(b.deepBuildV1?.used,false,'actual preview not consuming');
  assert.ok(c.currentEnergy>=plan.price.cost,r.branch+' sequence payable');
  qa.playCard(c.hand.indexOf(actualSecond));assert.equal(b.deepBuildV1?.used,true,r.branch+' actual consumed');
  const ledger=b.cardHistory.findLast(x=>x.side==='hero'&&x.cardId===r.second);assert.ok(ledger,r.branch+' actual receipt');assert.match(ledger.description,new RegExp(r.name));
  h.save();assert(h.restore(c));b=h.state();target=b.enemies.find(e=>e.index===b.targetIndex);
  assert.equal(b.deepBuildV1?.used,true,r.branch+' consumed persists');
  assert.equal(h.preview(toHand(r.second),target).deepBuild,null,'no repeated proc');
  console.log(r.branch,'actual play, preview, restore, once-only PASS');
 }
})().catch(err=>{console.error(err);process.exitCode=1;});
