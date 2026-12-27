'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=process.env.TB_ROOT||path.join(__dirname,'..'),read=name=>fs.readFileSync(process.env.TB_TRAINING_UI&&name==='rpg-rework-ui.js'?process.env.TB_TRAINING_UI:path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(){
 let clock=1700000000000;const r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25,now:()=>++clock});
 const seededMath=Object.create(Math);let seed=12345678;seededMath.random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296;};
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const calls={save:0,queue:0,publish:0,storage:0,flush:0},listeners={},local=new Map(),timers=[];let loaded=null;
 const ctx={console,document,Math:seededMath,navigator:{},location:{search:''},localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>{calls.storage++;local.set(k,v)}},setTimeout:fn=>{timers.push(fn);return timers.length},clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:(name,fn)=>{(listeners[name]??=[]).push(fn)},scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:()=>calls.save++,load:()=>loaded},TowerboundCloud:{signedIn:true,queueSave:()=>calls.queue++,flushSave:()=>calls.flush++},TowerboundOnline:{queuePublish:()=>calls.publish++}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,engine:()=>engine,save,preview:previewCardOutcome,planHit:planTargetDamage,load:loadBattleEnemy,reopen:()=>{battle=null;return restoreSavedBattle(live());},profile:openProfileTab,startTraining,finishTraining,kill:finishCurrentEnemy,auto:startAutoReplay};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',20);
 const c=engine.state.characters[0];c.run.active=true;ctx.depthHooks.profile('skills');
 return {qa,c,engine,h:ctx.depthHooks,ctx,calls,listeners,local,timers,setLoad:value=>{loaded=value}};
}
// RED against current gameplay: use actual engine and actual UI closure (no production edits).
const failures=[];
async function check(label,fn){try{await fn();console.log("PASS",label);}catch(error){failures.push(label+": "+error.message);console.error("FAIL",label,error.message);}}
(async()=>{
 await check("opening stage effects, exactly once",async()=>{
  const {qa,c,engine,h}=await create();c.relics=['bloodstone','steel_heart','scholar_lens','lucky_coin','frost_sigil','greed','phoenix_feather'];
  c.run.playerHp=Math.floor(engine.maxHp(c)*.7);const hp=c.run.playerHp;
  qa.startStage(1);const b=h.state();assert.ok(b);
  assert.equal(c.run.playerHp,Math.min(engine.maxHp(c),Math.round(hp*.9)+5),'greed penalty then heal');
  assert.equal(b.cardBlock,10,'steel heart supplies actual starting block');
  assert.equal(c.hand.length,7,'two distinct draw relics supply two additional opening cards');
  const control=await create();control.c.relics=c.relics.filter(id=>id!=='bloodstone');control.c.run.playerHp=Math.floor(control.engine.maxHp(control.c)*.7);control.qa.startStage(1);
  for(const enemy of b.enemies){const pre=control.h.state().enemies.find(x=>x.index===enemy.index);assert.ok(pre);const expected=control.h.planHit(pre,5,"physical",control.h.state());assert.equal(enemy.hp,expected.hp,'bloodstone applies 5 base physical damage with actual defenses');assert.equal(enemy.shield,expected.shield);assert.equal(enemy.weak,1,'frost sigil applies actual opening weak');}
  const before=JSON.stringify({enemies:b.enemies,hand:c.hand,hp:c.run.playerHp,block:b.cardBlock});
  h.load(0);h.save();assert.equal(h.reopen(),true);
  assert.equal(JSON.stringify({enemies:h.state().enemies,hand:c.hand,hp:c.run.playerHp,block:h.state().cardBlock}),before,'target change/restore never repeats opener');
 });
 await check("flat bonuses, first attack and branch synergy survive reload and exactly match preview",async()=>{
  const {qa,c,h}=await create();c.relics=['assassin_blade','war_drums','mirror_shard','arcane_prism','assassin_poison_relic'];
  qa.startStage(1);const b=h.state();assert.ok(b);
  assert.equal(b.firstAttackDouble,true);assert.equal(b.relicAttackBonus,2);assert.equal(b.relicBlockBonus,2);assert.equal(b.relicSpellPower,2);assert.equal(b.relicBranchSynergyBonus,1);
  // Controlled hand to make attack/spell/defense ordering explicit; all plays use actual resolveCardPlay.
  const mk=(id,fx,type='attack',extra={})=>({id,name:id,description:id,instanceId:id,cost:0,effects:fx,type,...extra});
  const enemy=b.enemies[0];enemy.hp=enemy.maxHp=1000000;enemy.shield=0;
  c.hand=[mk('qa-guard',{block:5},'defense'),mk('qa-magic',{damage:20,damageType:'fire'}),mk('qa-physical',{damage:20}),mk('qa-branch',{poison:1},'skill',{branchId:'poison'})];
  c.currentEnergy=3;c.talents={};c.talentTree={ranks:{}};delete c._treeCache;
  const magic=h.preview(c.hand[1],enemy),physical=h.preview(c.hand[2],enemy);
  b.relicSpellPower=0;
  const magicPlain=h.preview(c.hand[1],enemy),physicalPlain=h.preview(c.hand[2],enemy);
  b.relicSpellPower=2;
  assert.ok(magic.byTarget[0].damage>magicPlain.byTarget[0].damage,'spell bonus genuinely increases spell damage');
  assert.equal(physical.byTarget[0].damage,physicalPlain.byTarget[0].damage,'spell bonus never enhances physical card');
  const guard=h.preview(c.hand[0],enemy),prevBlock=b.cardBlock;b.relicBlockBonus=0;const guardPlain=h.preview(c.hand[0],enemy);b.relicBlockBonus=2;assert.equal(guard.block,guardPlain.block+2,'relic contributes exact flat defense in preview');
  qa.playCard(0);assert.ok(b.cardBlock>=prevBlock+guard.block,'actual guard includes the relic block plus any triggered additional class/card effects');assert.equal(b.firstAttackDouble,true,'defense must not consume first attack');
  h.save();assert.equal(h.reopen(),true);const r=h.state();assert.equal(r.firstAttackDouble,true);assert.equal(r.relicAttackBonus,2);assert.equal(r.relicSpellPower,2);assert.equal(r.relicBranchSynergyBonus,1);
  const target=r.enemies[0],value=target.hp,preview=h.preview(c.hand[0],target),rawPreview=JSON.stringify(preview);
  assert.equal(JSON.stringify(h.preview(c.hand[0],target)),rawPreview,'preview cannot consume relic');
  qa.playCard(0);assert.equal(r.firstAttackDouble,false);assert.equal(c.run.stage.relicFirstAttackConsumed,true);
  assert.ok([preview.byTarget[0].damage,preview.byTarget[0].critical].includes(value-target.hp),'actual attack equals preview (normal or critical)');
  h.save();assert.equal(h.reopen(),true);assert.equal(h.state().firstAttackDouble,false,'reload after attack cannot re-enable relic');
  const current=h.state(),target2=current.enemies[0];current.specializationResonance=1;const branchCard=c.hand.find(x=>x.id==='qa-branch');assert.ok(branchCard,'branch fixture remains in hand');
  const boosted=h.preview(branchCard,target2);current.relicBranchSynergyBonus=0;const vanilla=h.preview(branchCard,target2);current.relicBranchSynergyBonus=1;
  assert.equal(boosted.effects.poison,vanilla.effects.poison+1,'matching branch relic boosts resonance only');
 });
 await check("ancient class-only relics are eligible for their class (not foreign, not wrong specialization)",async()=>{
  const {c,engine}=await create();c.silver=1000;
  assert.equal(engine.purchaseRelic(c.id,'ancient_assassin_eye').id,'ancient_assassin_eye');assert.equal(c.silver,700);
  assert.throws(()=>engine.purchaseRelic(c.id,'ancient_bishop_chalice'),/другой специализации/);
  assert.throws(()=>engine.purchaseRelic(c.id,'assassin_bleed_relic'),/другой специализации/);
  c.run.pendingRelicChoices=['assassin_poison_relic'];assert.equal(engine.claimRelic(c.id,'assassin_poison_relic').id,'assassin_poison_relic');
  const s=engine.beginStage(c.id,1);assert.equal(s.relicSetPieces,2);assert.equal(s.relicStartingDraw,2);assert.equal(s.relicBranchSynergyBonus,1);
 });
 await check("training uses same relic startup on copy only",async()=>{
  const {c,h,engine}=await create();c.relics=['steel_heart','scholar_lens','bloodstone','frost_sigil'];
  const saved=JSON.stringify(engine.state);
  assert.equal(h.startTraining('normal',1),true);
  const b=h.state(),hero=h.engine().state.characters[0];
  assert.equal(hero.hand.length,6);assert.equal(b.cardBlock,10);assert.equal(b.enemies[0].weak,1);
  const control=await create();control.c.relics=c.relics.filter(id=>id!=='bloodstone');assert.equal(control.h.startTraining('normal',1),true);const pre=control.h.state().enemies[0],expected=control.h.planHit(pre,5,"physical",control.h.state());assert.equal(b.enemies[0].hp,expected.hp);assert.equal(b.enemies[0].shield,expected.shield);
  assert.equal(h.finishTraining('abort'),true);assert.equal(JSON.stringify(engine.state),saved,'practice relic state never changes actual hero');
 });
 await check("ancient relic reward uses advertised eligibility; boss choices are not duplicated",async()=>{
  const {c,engine}=await create();
  const owned=Object.values(engine.RELICS_DATABASE).filter(r=>!r.classId||r.classId===c.classId&&r.branchId===c.branch).map(r=>r.id);
  c.relics=owned;c.progress.highestEver=9;c.progress.currentStage=10;const stage=engine.beginStage(c.id,10);
  let result;for(let i=0;i<stage.mobs.length;i++)result=engine.finishEnemy(c.id,{targetIndex:i});
  assert.ok(result.stageComplete);assert.deepEqual(result.relicChoices.map(x=>x.id),['ancient_assassin_eye'],'class-only ancient is offered when only eligible unowned relic remains');
  assert.equal(engine.claimRelic(c.id,'ancient_assassin_eye').id,'ancient_assassin_eye');
  assert.throws(()=>engine.claimRelic(c.id,'ancient_assassin_eye'),/не входит|уже принадлежит/);
 });
 await check("real auto replay uses same opener without grants beyond normal auto rules",async()=>{
  const {c,h}=await create();c.relics=['steel_heart','scholar_lens','frost_sigil'];c.progress.highestEver=20;c.progress.currentStage=1;c.run.mapEvents[1]=null;
  assert.equal(h.auto({maxStages:1}),true);const b=h.state();assert.ok(c.run.stage.autoReplay);
  assert.equal(b.cardBlock,10);assert.equal(c.hand.length,6);assert.ok(b.enemies.every(x=>x.weak===1));
 });
 await check("lethal bloodstone opener goes through normal enemy completion once",async()=>{
  const {qa,c,h,engine}=await create();c.relics=['bloodstone'];
  const original=engine.cardEnemyStats;
  engine.cardEnemyStats=(...args)=>({...original(...args),hp:.1});
  const kills=c.stats.kills,silver=c.silver;
  qa.startStage(1);
  assert.ok(c.stats.kills>kills,'opener kill is recorded, not merely a zero-health enemy');
  assert.ok(c.silver>silver,'opener kill receives the ordinary reward');
  assert.equal(h.state(),null,'completed opener cannot leave a dead target or stuck turn');
  const end=JSON.stringify(engine.state);h.save();assert.equal(h.reopen(),false);assert.equal(JSON.stringify(engine.state),end,'restore cannot grant opener reward twice');
 });
 if(failures.length)throw Error(failures.length+" failed relic acceptance cases\n"+failures.join("\n"));
})().catch(error=>{console.error(error);process.exitCode=1});
