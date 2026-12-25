'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch){
 const r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,make:createCardInstance,preview:(card,target)=>previewCardOutcome(card,target),style:styleHintMarkup};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,10);
 const c=engine.state.characters[0];c.run.active=true;
 qa.startStage(1);return {qa,c,engine,h:ctx.depthHooks};
}

const FIXTURES={
 bleed:['apply',{bleed:5},[],.8,0],
 poison:['apply',{poison:5},[],.8,0],
 execution:['draw',{},[],.8,0],
 exorcism:['weaken',{vulnerable:2},[],.8,0],
 healing:['heal',{},[],.55,0],
 buffs:['strength',{},['defense'],.8,0],
 fire_dragon:['finish',{burn:5},[],.8,0],
 ice_dragon:['block1',{weak:2},[],.8,0],
 black_dragon:['apply',{vulnerable:2},[],.65,0],
 fists:['multi',{},['attack'],.8,0],
 greatsword:['finish',{},['skill'],.8,0],
 wand_shield:['finish',{},[],.8,8],
 darkness:['weaken',{weak:2,poison:3},[],.8,0],
 water:['block1',{},['attack','skill'],.8,0],
 earth:['atk1',{},['defense','defense'],.8,0],
 dual_swords:['cheap',{bleed:3},['attack'],.8,0],
 sword_shield:['block1',{},['attack'],.8,0],
 rapier:['atk1',{vulnerable:2},['skill'],.8,0],
 spirits:['block1',{bleed:3,poison:3},[],.6,0],
 dark_gods:['draw',{},[],.45,0],
 nature:['block1',{poison:3},[],.8,0]
};
(async()=>{
 let count=0;
 for(const [id,cls] of Object.entries(balance.classes.classes))for(const branch of cls.branches){
  const key=branch.id,marker='mastery:'+key;
  const {qa,c,engine,h}=await create(id,key);
  let b=h.state();assert.equal(b.actor.type,'player');
  const [slot,status,history,hpRatio,block]=FIXTURES[key];
  const target=b.enemies.find(e=>e.alive);b.enemies=[target];qa.setTarget(target.index);
  Object.assign(target,{hp:80000,maxHp:100000,poison:0,bleed:0,burn:0,weak:0,vulnerable:0,...status});
  b.turnCards=[...history];b.comboUsed={};b.specializationResonance=0;b.cardBlock=block;
  b.shamanFreeMode=false;b.duelistFreeSkill=false;b.nextCardCostReduction=0;b.arcaneHuntDiscount=0;
  c.run.playerHp=Math.floor(engine.maxHp(c)*hpRatio);c.currentEnergy=3;
  const card=h.make(key+'_x_'+slot);assert.ok(card,key);
  c.hand=[card];
  const before=JSON.stringify({target,used:b.comboUsed,hp:c.run.playerHp,block:b.cardBlock,hand:c.hand,energy:c.currentEnergy});
  const p=h.preview(card,target);assert.equal(p.lock,'',key+' lock');assert.ok(p.combo.list.some(x=>x.id===marker),key+' ready');
  assert.equal(JSON.stringify({target,used:b.comboUsed,hp:c.run.playerHp,block:b.cardBlock,hand:c.hand,energy:c.currentEnergy}),before,key+' preview purity');
  const applied=p.combo;
  assert.match(h.style(c),/Мастерство/);
  qa.playCard(0);
  b=h.state();assert.ok(b?.comboUsed[marker],key+' actual accepted card consumed mastery');
  if(key==='bleed')assert.ok(target.bleed>=9,'bleed preserved and added');
  if(key==='fire_dragon')assert.equal(target.burn,0,'fire detonation consumes existing burn');
  if(key==='wand_shield')assert.equal(b.cardBlock,4,'actual shield sacrifice');
  if(key==='poison')assert.ok(target.poison>=10,'poison and concentration applied');
  if(key==='nature')assert.ok(target.weak>=1,'nature affected poisoned target');
  assert.match(h.style(c),/потрачено/);
  h.save();assert.equal(c.run.stage.uiBattleSnapshot.combatState.comboUsed[marker],true);
  assert.equal(h.restore(c),true);b=h.state();assert.equal(b.comboUsed[marker],true,key+' reload must preserve once-turn ledger');
  c.currentEnergy=3;c.hand=[h.make(key+'_x_'+slot)];
  const next=h.preview(c.hand[0],b.enemies.find(e=>e.alive));
  assert.ok(!next.combo.list.some(x=>x.id===marker),key+' no repeated mastery after restore');
  qa.endTurn();if(h.state())assert.ok(!h.state().comboUsed[marker],key+' resets next turn');
  count++;
 }
 assert.equal(count,21);console.log('Live card resolver: 21/21 mastery procs, pure preview, save/restore, once-per-turn and reset PASS');
})().catch(error=>{console.error(error);process.exitCode=1});
