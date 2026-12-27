'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require(process.env.TB_BALANCE_ENGINE||'../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch,stage){
 const errors=[],r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console:{...console,error:(...args)=>{errors.push(args.map(x=>String(x)).join(" "));console.error(...args)}},document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 let seed=([...classId+branch+stage].reduce((n,c)=>n*31+c.charCodeAt(0),12345)>>>0)||1;const seededMath=Object.create(Math);seededMath.random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};ctx.Math=seededMath;
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','elite-tactics','enemy-cards','run-deck-systems','deep-build-combos','combat-card-history','tower-factions'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,choose:chooseAutoReplayAction,play:resolveCardPlay,totem:toggleShamanFreeMode,potion:useBattlePotion};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch&&stage>=7)qa.prepareSpecialization(branch,stage>=250?100:stage>=120?70:10);
 const c=engine.state.characters[0];
 // Isolated fixture: actual guaranteed campaign drops at prior floors and ordinary legal deck selection;
 // not a simulated complete 249-floor progression and no invented item statistics.
 for(let floor=140;floor<250;floor+=10)engine.rollLoot(c,{type:'boss'},floor,true,false);
 engine.equipBest(c.id,{fillEmpty:true});
 const gear=c.gear.filter(Boolean);assert.ok(gear.length>=8,'expected late campaign gear from canonical drop flow');
 assert.ok(gear.every(item=>item.classId===classId&&item.itemLevel<=250));
 const suffix=['atk1','cheap','apply','aoe','vuln','scaler','multi','finish','armed','xcost','block1','blockdraw','heal','energy','strength'];
 const ids=suffix.map(key=>branch+'_x_'+key);
 const deck={id:'audit-late-'+branch,name:'Audit',cards:ids};
 const legal=engine.validateSavedDeck(c.id,deck);assert.ok(legal.valid,legal.reason);
 c.cardDecks=c.cardDecks||{};c.cardDecks.list=[deck];engine.selectSavedDeck(c.id,deck.id);
 c.run.playerHp=engine.maxHp(c);c.run.active=false;c.progress.currentStage=stage;c.progress.highestEver=stage-1;
 qa.startStage(stage);return {qa,c,engine,h:ctx.depthHooks,errors};
}
(async()=>{
 let victories=0,terminal=0,maxRounds=0;const rows=[];
 for(const [id,cls] of Object.entries(balance.classes.classes))for(const branch of cls.branches){
  const stage=250,{qa,c,engine,h,errors}=await create(id,branch.id,stage);
  assert.ok(h.state(),id+': real combat started');
  const hpStart=c.run.playerHp;let rounds=0,actions=0;
  while(h.state()&&rounds<25&&actions++<500){
   const b=h.state();assert.equal(b.actor?.type,'player',id+' '+branch.id+': input stuck');
   const action=h.choose();
   assert.ok(action,id+': missing combat action');
   if(action.type==='target')qa.setTarget(action.index);
   else if(action.type==='potion')h.potion(action.id);
   else if(action.type==='totem')h.totem();
   else if(action.type==='card'){const played=b.cardsPlayedThisTurn,round=b.round;h.play(action.index,action.modeId??'default');assert.ok(!h.state()||h.state().cardsPlayedThisTurn>played||h.state().round>round,id+' '+branch.id+': previewed card must resolve');}
   else if(action.type==='endTurn'){const previous=b.round;qa.endTurn();rounds++;assert.ok(!h.state()||h.state().round>previous,id+' '+branch.id+': stalled end turn');}
   else assert.fail('Unexpected action '+action.type);
  }
  assert.ok(!h.state(),id+' '+branch.id+': no terminal state');assert.deepEqual(errors,[]);
  const win=Number(c.progress.highestEver)>=stage;victories+=Number(win);terminal++;maxRounds=Math.max(maxRounds,rounds);
  rows.push({id,branch:branch.id,hpStart,rounds,actions,win,gear:c.gear.filter(Boolean).length});
 }
 assert.equal(terminal,21);assert.equal(victories,21,"Every properly equipped deterministic build clears the final encounter");
 console.log(JSON.stringify({terminal,victories,maxRounds,rows}));
})().catch(error=>{console.error(error);process.exitCode=1});
