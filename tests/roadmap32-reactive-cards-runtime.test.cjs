'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=process.env.TB_ROOT||path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,focus:noop,hasAttribute:()=>false,removeAttribute:noop,remove:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch,mode="manual"){
 const r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,preview:previewCardOutcome,options:cardChoiceOptions,autoChoose:chooseAutoReplayAction,resolve:resolveCardPlay,play:playCard,accept:acceptCardChoice,cancel:cancelCardChoice,profile:openProfileTab,startTraining,finishTraining,engine:()=>engine,auto:startAutoReplay,autoDispatch:dispatchAutoReplayAction,flush:flushPendingCardAction,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,10);
 const c=engine.state.characters[0];c.run.active=true;
 const h=ctx.depthHooks;let original=null;
 if(mode==="training"){h.profile("skills");original=JSON.stringify(engine.state);assert.equal(h.startTraining("normal",1),true);}
 else if(mode==="auto"){c.progress.highestEver=20;c.progress.currentStage=1;c.run.mapEvents[1]=null;assert.equal(h.auto({maxStages:1}),true);}
 else qa.startStage(1);
 return {qa,c:h.engine().state.characters[0],engine,h,T:ctx.TowerboundTactics,original};
}
const failures=[];
async function check(name,callback){try{await callback();console.log("PASS",name)}catch(e){failures.push(name);console.error("FAIL",name,e.message)}}
async function fixture(kind,{upgraded=false,count=3,mode="manual"}={}){
 const f=await create('assassin','poison',mode),b=f.h.state(),base=b.enemies[0],c=f.c;
 b.enemies=Array.from({length:count},(_,index)=>({...base,index,id:'qa-reactive-'+index,name:'Враг '+index,type:'normal',role:'normal',tactic:undefined,alive:true,hp:index===1?40:100,maxHp:100,turnsTaken:index===0?1:0,summonsUsed:0,shield:0,poison:0,bleed:0,weak:0,stunned:false,intent:null}));
 b.targetIndex=0;b.enemy=b.enemies[0];b.count=count;b.cardBlock=0;b.nextDamageShield=0;b.specializationResonance=0;b.turnCards=[];b.comboUsed={};b.actor={type:'player',id:'player'};b.isPlayerTurn=true;
 const target=b.enemies[0];
 if(kind==='heal')target.role='healer';
 else if(kind==='shield_ally')target.tactic='shielder';
 else if(kind==='summon_minion')target.tactic='summoner';
 else if(kind==='sabotage')target.role='saboteur';
 else if(kind==='boss_guard'){target.type='boss';}
 c.run.stage.mobs=b.enemies.map(e=>({index:e.index,type:e.type,role:e.role,tactic:e.tactic}));
 // Real generated class card instance, not a fictional card or direct resolver bypass.
 const card=JSON.parse(JSON.stringify(f.qa.cardDatabase().poison_x_weaken));card.instanceId='qa-reactive-card';card.isUpgraded=upgraded;
 c.hand=[card];c.currentEnergy=3;c.talents={};c.talentTree={ranks:{}};delete c._treeCache;
 f.h.plan();if(kind==='boss_guard')target.intent={type:'boss_guard',turn:target.turnsTaken+1,amount:10,label:'Щит +10'};
 return {...f,b,target,card,ally:b.enemies[1],phase(){b.actor={type:'enemy',id:'enemy-phase'};b.isPlayerTurn=false;b.enemyQueueState={indices:b.enemies.map(e=>e.index),cursor:0};}};
}
(async()=>{
 for(const intent of ['heal','shield_ally','summon_minion','sabotage']){
  await check('actual cancellation trades printed Weak/Draw for one existing stun: '+intent,async()=>{
   const f=await fixture(intent),{qa,h,c,b,target,card,ally}=f;
   assert.equal(target.intent.type,intent);
   const before=JSON.stringify([c,b]),ordinary=h.preview(card,target,null,false,'default'),p=h.preview(card,target,null,false,'interrupt');
   assert.ok(Number(ordinary.effects.weak)>=3&&Number(ordinary.effects.draw)>=1,'default must always keep original mode even when interruption is available');assert.equal(Number(ordinary.effects.stun)||0,0);
   assert.equal(JSON.stringify([c,b]),before,'previews must not mutate battle or hero');
   assert.equal(h.preview(card,target,null,false,'interrupt').effects.stun,1,'reactive preview advertises actual one-turn cancellation');
   assert.equal(Number(p.effects.weak)||0,0,'give up printed weakness rather than stack extra power');
   assert.equal(Number(p.effects.draw)||0,0,'give up printed card draw rather than gain free resource');
   assert.ok(p.reaction?.active,'UI can display exact reactive-condition badge');
   const energy=c.currentEnergy,health=ally.hp,shield=ally.shield,mobs=b.enemies.length,turn=target.turnsTaken,playerHp=c.run.playerHp;
   h.resolve(0,'interrupt');
   assert.equal(c.currentEnergy,energy-1,'normal cost, no extra reaction window or energy');
   assert.equal(b.cardsPlayedThisTurn,1);assert.equal(target.stunned,true);assert.equal(target.weak,0);assert.equal(c.hand.length,0);
   h.save();assert.equal(h.restore(c),true);const resumed=h.state(),enemy=resumed.enemies[0],other=resumed.enemies[1];assert.equal(enemy.stunned,true,'standard status persistence');const handAfterReload=c.hand.map(x=>x.instanceId);
   resumed.actor={type:'enemy',id:'enemy-phase'};resumed.isPlayerTurn=false;resumed.enemyQueueState={indices:resumed.enemies.map(e=>e.index),cursor:0};
   h.enemyTurn(enemy);assert.equal(enemy.stunned,false);assert.equal(enemy.turnsTaken,turn+1);assert.equal(other.hp,health);assert.equal(other.shield,shield);assert.equal(resumed.enemies.length,mobs);assert.equal(c.run.playerHp,playerHp);assert.deepEqual(c.hand.map(x=>x.instanceId),handAfterReload,'saboteur cannot insert a card when interrupted');
  });
 }
 for(const intent of ['attack','boss_guard']){
  await check('normal printed card remains intact against '+intent,async()=>{
   const f=await fixture(intent,{upgraded:true}),p=f.h.preview(f.card,f.target);
   assert.ok(!p.reaction?.active);assert.equal(Number(p.effects.stun)||0,0);assert.ok(p.effects.weak>=4);assert.ok(p.effects.draw>=2);
   const energy=f.c.currentEnergy;f.qa.playCard(0);assert.equal(f.c.currentEnergy,energy-1);assert.equal(f.target.stunned,false);assert.equal(f.target.weak,Math.floor(p.effects.weak));assert.ok(f.c.hand.length>=Math.floor(p.effects.draw));
  });
 }
 await check('stale or already cancelled intent cannot consume reactive trade',async()=>{
  const f=await fixture('heal');f.target.stunned=true;let p=f.h.preview(f.card,f.target,null,false,'interrupt');assert.equal(p,null,'interrupt unavailable');const ordinary=f.h.preview(f.card,f.target,null,false,'default');assert.ok(ordinary.effects.weak>=3);assert.ok(ordinary.effects.draw>=1);
  f.target.stunned=false;f.target.intent.turn=99;p=f.h.preview(f.card,f.target,null,false,'interrupt');assert.equal(p,null,'stale turn unavailable');
  f.target.intent.turn=f.target.turnsTaken+1;f.ally.hp=f.ally.maxHp;p=f.h.preview(f.card,f.target,null,false,'interrupt');assert.equal(p,null,'a heal without lost HP is not actionable');
  const before=JSON.stringify([f.c,f.b]);f.h.resolve(0,'interrupt');assert.equal(JSON.stringify([f.c,f.b]),before,'forged/stale alternative must not spend or silently use default');
 });
 await check('full arena does not make fake summon reactive',async()=>{
  const f=await fixture('summon_minion',{count:6});assert.equal(f.target.intent.type,'attack');const p=f.h.preview(f.card,f.target,null,false,'interrupt');assert.equal(p,null,'interrupt unavailable');const ordinary=f.h.preview(f.card,f.target,null,false,'default');assert.ok(ordinary.effects.weak>=3);assert.ok(ordinary.effects.draw>=1);
 });
 await check('default play against actionable healer keeps ordinary weak+draw and still allows healing',async()=>{
  const f=await fixture('heal'),{h,c,b,target,ally,card}=f;
  const p=h.preview(card,target,null,false,'default');assert.ok(Number(p.effects.weak)>=3&&Number(p.effects.draw)>=1);assert.equal(Number(p.effects.stun)||0,0);
  h.resolve(0,'default');assert.equal(target.stunned,false);assert.equal(c.currentEnergy,2);assert.ok(target.weak>=3);
  const old=ally.hp;f.phase();h.enemyTurn(target);assert.ok(ally.hp>old,'default mode does not interrupt the support action');
 });
 await check('open and accepted interrupt fingerprint invalidates changed live support without spending',async()=>{
  for(const accepted of [false,true]){
   const f=await fixture('heal'),{h,c,b,target,ally}=f;
   assert.equal(h.play(0),true);const record=b.pendingCardChoice;assert.ok(record?.modes.includes('interrupt')&&record.interruptFingerprint);
   const energy=c.currentEnergy,hand=c.hand.map(x=>x.instanceId);
   if(accepted)assert.equal(h.accept(record.token,'interrupt'),true);
   // New valid support target, not merely an invalid mode: the fingerprint must change.
   const other=b.enemies[2];other.hp=10;
   target.intent={...target.intent,targetIndex:other.index,amount:20};
   assert.equal(h.preview(f.card,target,null,false,'interrupt').effects.stun,1);
   if(accepted)h.flush();else {assert.equal(h.accept(record.token,'interrupt'),false);h.cancel(record.token);}
   assert.equal(c.currentEnergy,energy);assert.deepEqual(c.hand.map(x=>x.instanceId),hand);assert.equal(b.cardsPlayedThisTurn,0);assert.equal(target.stunned,false);
  }
 });
 await check('all 21 real class/branch cards have the same valid optional mode without mutation',async()=>{
  const f=await fixture('heal'),defs=Object.values(f.qa.cardDatabase()).filter(card=>card.id.endsWith('_x_weaken'));
  assert.equal(defs.length,21);
  for(const definition of defs)for(const upgrade of ['base','isUpgraded','battleUpgraded']){
   const card={...JSON.parse(JSON.stringify(definition)),instanceId:'test-all-'+definition.id};if(upgrade!=='base')card[upgrade]=true;
   const ch={...f.c,classId:card.classId,branch:card.branchId},before=JSON.stringify(card),choices=f.h.options(card,ch,f.target,f.b);
   assert.deepEqual(Array.from(choices,x=>x.id),['default','interrupt']);assert.equal(choices[0].view,card);assert.equal(choices[1].view.effects.stun,1);assert.equal(JSON.stringify(card),before);
   for(const key of ['guildRaid','endlessChallenge']){const restricted={...f.b,[key]:true};assert.deepEqual(Array.from(f.h.options(card,ch,f.target,restricted),x=>x.id),['default']);}
   for(const key of ['dailyBoss','towerFloor']){const side={...f.b,[key]:true};assert.deepEqual(Array.from(f.h.options(card,ch,f.target,side),x=>x.id),['default','interrupt']);}
  }
 });
 await check('training exercises same reactive resolver without modifying original hero',async()=>{
  const f=await fixture('heal',{mode:'training'}),{h,qa,c,target}=f;
  assert.equal(h.preview(f.card,target,null,false,'interrupt').effects.stun,1);
  h.resolve(0,'interrupt');assert.equal(target.stunned,true);assert.equal(c.currentEnergy,2);
  assert.equal(h.finishTraining('abort'),true);assert.equal(JSON.stringify(f.engine.state),f.original);
 });
 await check('active automatic replay uses same preview and accepted card routing',async()=>{
  const f=await fixture('heal',{mode:'auto'}),{h,c,target}=f;target.hp=35;h.plan();
  assert.ok(c.run.stage.autoReplay);assert.equal(h.preview(f.card,target,null,false,'interrupt').effects.stun,1);
  const chosen=h.autoChoose();assert.equal(chosen.modeId,'interrupt','planner values visible real support interruption');assert.equal(h.autoChoose().modeId,chosen.modeId,'deterministic policy');assert.equal(h.autoDispatch(chosen),true);
  // #3 accepted card is queued for animation; use the actual pending action flush, not a second play.
  h.flush();assert.equal(target.stunned,true);assert.equal(c.currentEnergy,2);
 });
 if(failures.length)throw Error(failures.length+' failed reactive card cases: '+failures.join(', '));
})().catch(error=>{console.error(error);process.exitCode=1});
