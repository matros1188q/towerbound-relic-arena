'use strict';
// Read-only paired-seed encounter benchmark. Node 20+; no browser, network or real saves.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const root=path.resolve(process.env.TB_QA_ROOT||process.cwd()),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const config=JSON.parse(read('configs/balance/bundle.json')).configs;
const OUT=process.env.TB_QA_OUT&&path.resolve(process.env.TB_QA_OUT);
const parse=(key,defaults)=>process.env[key]?.split(',').map(s=>s.trim()).filter(Boolean)||defaults;
const stages=parse('TB_QA_STAGES',['30','35','120','125','245','250']).map(Number);
const seeds=parse('TB_QA_SEEDS',['11','29','47','71','101']).map(Number);
const pilots=parse('TB_QA_PILOTS',['balanced']);
const builds=Object.entries(config.classes.classes).flatMap(([classId,klass])=>klass.branches.map(b=>({classId,branchId:b.id,label:klass.name+' / '+b.name}))).filter(build=>!process.env.TB_QA_BUILDS||parse('TB_QA_BUILDS',[]).includes(build.branchId));
assert(builds.length&&stages.length&&seeds.length&&pilots.every(p=>['balanced','aggressive'].includes(p)),'Invalid QA filters');
// The equipment fixture invokes the exact production item generator in a private Node VM.
const engineModule={exports:{}};let core=read('rpg-rework-v2.js');const exported='return{state,balance,accountLevel,';assert.equal(core.split(exported).length,2,'production engine export anchor changed');core=core.replace(exported,'return{__qaFixtureDrop:createDrop,state,balance,accountLevel,');
vm.runInNewContext(core,{module:engineModule,exports:engineModule.exports,require:createRequire(path.join(root,'rpg-rework-v2.js')),console},{filename:'fixture-engine.js'});const {createEngine}=engineModule.exports;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}};}
function stream(seed){let state=seed>>>0||1;return{reset(s){state=s>>>0||1;},next(){state=(state+0x6d2b79f5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;}};}
const mode=process.env.TB_QA_MODE||'normalized';assert(['normalized','earned','calibrated'].includes(mode),'invalid mode');
const calibratedLevels=JSON.parse(fs.readFileSync(path.join(__dirname,'calibrated-levels.json'),'utf8')).levels;
function anchorLevel(stage){const a=config.character_curves.level_to_stage_anchors;for(let i=1;i<a.length;i++)if(stage<=a[i].stage){const t=(stage-a[i-1].stage)/Math.max(1,a[i].stage-a[i-1].stage);return Math.max(10,Math.round(a[i-1].level+(a[i].level-a[i-1].level)*t));}return 75;}
function levelForStage(stage){if(mode!=='calibrated')return anchorLevel(stage);const level=calibratedLevels[stage];assert(Number.isInteger(level),'No calibrated level for stage '+stage);return level;}
const SLOTS=['weapon','chest','head','boots','hands','amulet','offhand','ring','belt'];
// Equal acquisition budget by stage; the two-handed rule remains active and can leave offhand empty.
// Earned-budget sensitivity: common/rare/epic levels reflect guaranteed acquisition milestones;
// regular-tower legendary drops are rare, so the lean scenario assumes only completed epic set.
// This is an independently defined reference budget, not tuned to achieve a target win rate.
function normalGear(stage,slot){const late=stage>=200,mid=stage>=100;return{rarity:late&&['weapon','chest','ring'].includes(slot)?'Легендарная':late||mid&&!['ring','belt'].includes(slot)?'Эпическая':mid?'Редкая':'Обычная',itemLevel:Math.max(1,stage-(late?15:mid?10:6)),refine:late?6:mid?3:0};}
function gearFixture(stage,slot){if(mode==='normalized')return normalGear(stage,slot);const i=SLOTS.indexOf(slot),late=stage>=200,mid=stage>=100;if(late)return{rarity:'Эпическая',itemLevel:[60,70,80,90,100,110,120,130,140][i],refine:3};if(mid)return{rarity:i<7?'Эпическая':'Редкая',itemLevel:i<7?[60,70,80,90,100,110,120][i]:[43,46][i-7],refine:0};return{rarity:'Обычная',itemLevel:[1,4,7,10,13,16,19,21,24][i],refine:0};}
const DECKS={early:['atk1','atk2','cheap','apply','aoe','heavy','vuln','scaler','multi','block1','blockdraw','heal','weaken','draw','energy'],mid:['atk1','xcost','cheap','apply','aoe','finish','vuln','scaler','multi','block1','blockdraw','heal','strength','draw','energy'],end:['atk1','xcost','cheap','apply','bigaoe','finish','vuln','scaler','multi','retain','blockdraw','heal','strength','draw','energy']};
function deckFor(branch,stage){return DECKS[stage>=200?'end':stage>=100?'mid':'early'].map(x=>branch+'_x_'+x);}
// All hooks exist only in the VM copy, not the repository/runtime delivered to users.
const uiSource=read('rpg-rework-ui.js'),marker=' boot();';assert.equal(uiSource.split(marker).length,2,'UI boot anchor changed');
const hooks=`
 const __qaDamage=damagePlayerHp,__qaTargetDamage=applyTargetDamage,__qaEnemyTurn=enemyTurn;
 const __qaMetrics={damageTaken:0,damageDealt:0,directDamageDealt:0,statusDotDamageDealt:0,damageEvents:0};
 damagePlayerHp=function(c,amount){const result=__qaDamage(c,amount);__qaMetrics.damageTaken+=Number(result)||0;if(result>0)__qaMetrics.damageEvents++;return result;};
 applyTargetDamage=function(...args){const result=__qaTargetDamage(...args);const dealt=Math.max(0,Number(result?.dealt)||0);__qaMetrics.damageDealt+=dealt;__qaMetrics.directDamageDealt+=dealt;return result;};
 enemyTurn=function(enemy){const tick=battle&&enemy?.alive===true&&Number(enemy.hp)>0?Math.min(Number(enemy.hp),bossDotDamage(enemy,live())):0;const result=__qaEnemyTurn(enemy);__qaMetrics.damageDealt+=tick;__qaMetrics.statusDotDamageDealt+=tick;return result;};
 window.specializationQA={state:()=>battle,plan:planEnemyIntents,fixtureCards:(c,ids,stage)=>{
  const cards=ids.map(id=>{const def=cardDefinition(id);if(!def||def.branchId!==c.branch||!cardIsOpen(def,c))throw Error('Unavailable fixture card: '+id);return createCardInstance(id);});
  c.deck=cards;c.hand=[];c.discard=[];c.exhaustPile=[];c.cardDeckVersion=3;c.run.deckCardIds=ids.slice();syncEquipmentCards(c);
 },fixtureTree:(c)=>{const budget=treePointsEarned(c.level),ranks=ensureTalentTreeState(c).ranks,allNodes=treeNodes(c),primary=allNodes.filter(n=>n.branch==='core'||n.branch===c.branch),fallback=allNodes.filter(n=>n.branch!=='core'&&n.branch!==c.branch);let used=Object.values(ranks).reduce((a,b)=>a+(Number(b)||0),0);while(used<budget){const available=n=>Number(ranks[n.id]||0)<n.maxRank&&['available','owned'].includes(treeStatus(c,n));const node=primary.find(available)||fallback.find(available);if(!node)break;ranks[node.id]=(Number(ranks[node.id])||0)+1;used++;}rebuildTreeCache(c);return{budget,used,offBranchUsed:fallback.reduce((sum,n)=>sum+(Number(ranks[n.id])||0),0)};},
 preview:(card,target)=>previewCardOutcome(card,target),metrics:()=>({...__qaMetrics}),setTotem:(value)=>{battle.shamanFreeMode=!!value;},resourceKeys:()=>['combo','rage','faith','charges','totem','magicCharge'],
 };boot();`;
const ui=uiSource.replace(marker,hooks),talents=JSON.parse(read('configs/talents_tree.json'));
const modules=['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'];const scripts=modules.map(file=>[file,read(file+'.js')]);
async function create(build,stage,seed){
 // Separate random streams; reset at encounter start so gear/deck setup draws cannot skew the paired seeds.
 const stageSeed=((seed*1664525)^(stage*1013904223))>>>0,engineRng=stream(123456),cardRng=stream(99999);let tick=0;
 const balance=structuredClone(config);const bumps=Object.fromEntries((process.env.TB_QA_PROBE||'').split(',').filter(Boolean).map(x=>{const [branch,value]=x.split('=');return[branch,Number(value)];}));if(Object.prototype.hasOwnProperty.call(bumps,build.branchId)){const stats=balance.classes.branch_stat_bonuses[build.classId+'.'+build.branchId];assert(stats&&Number.isFinite(bumps[build.branchId]),'invalid probe override');const field=process.env.TB_QA_PROBE_FIELD||'damage_multiplier';assert(['damage_multiplier','max_hp_multiplier'].includes(field));stats[field]=bumps[build.branchId];}for(const rule of Object.values(balance.equipment.drop_rules||{})){if(rule.chance)for(const key of Object.keys(rule.chance))rule.chance[key]=0;rule.guaranteed_stages=[];}
 const engine=createEngine(balance,{random:()=>engineRng.next(),now:()=>Date.UTC(2026,0,1,12)+tick++});
 const errors=[],r=element(),body=element(),document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const math=Object.create(Math);math.random=()=>cardRng.next();
 const ctx={console:{...console,error:(...args)=>errors.push(args.map(x=>String(x)).join(' '))},document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async(url)=>({json:async()=>String(url).includes('talents_tree')?structuredClone(talents):{}}),URLSearchParams,Math:math,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);for(const [file,source] of scripts)vm.runInContext(source,ctx,{filename:file+'.js'});vm.runInContext(ui,ctx,{filename:'rpg-rework-ui.fixture.js'});await new Promise(setImmediate);
 const qa=ctx.TowerboundBalanceQA,h=ctx.specializationQA;qa.createCharacter('Контроль',build.classId);const level=levelForStage(stage);qa.prepareSpecialization(build.branchId,level);
 const c=engine.state.characters[0];c.progress.currentStage=stage;c.progress.highestEver=stage-1;c.run.active=true;c.run.season={id:0,modifier:null};c.run.dailyModifier=null;c.run.runModifierId=null;c.run.dailyChallengeActive=false;c.run.mapEvents={};c.relics=[];c.guildBuffs={};c.bag=[];c.gear=Array(9).fill(null);
 const acquired=[];for(const slot of SLOTS){const fixture=gearFixture(stage,slot),item=engine.__qaFixtureDrop(c,fixture.rarity,{target:c,itemLevel:fixture.itemLevel,slot});assert(item&&item.slot===slot,`fixture could not create ${slot}`);item.refine=fixture.refine;acquired.push({...fixture,slot,id:item.id});if(!(slot==='offhand'&&c.gear[0]?.twoHanded))engine.equipItem(c.id,item.id);}
 const tree=h.fixtureTree(c),deck=deckFor(build.branchId,stage);assert.equal(deck.length,15);h.fixtureCards(c,deck,stage);
 c.run.playerHp=engine.maxHp(c);const fixedGear=c.gear.filter(Boolean).length,gearSources=c.deck.filter(card=>card.sourceType==='equipment').length,talentSpent=Object.values(c.talents||{}).reduce((a,b)=>a+(Number(b)||0),0);
 const fixture={level:c.level,bp:Math.round(engine.combatPower(c)),maxHp:engine.maxHp(c),gearSlots:fixedGear,acquired:acquired.map(({id,...entry})=>entry),setBonuses:engine.getSetBonuses(c.id),deck,gearSources,deckTotal:c.deck.length,tree,talentSpent};
 engineRng.reset(stageSeed^0xabc123);cardRng.reset(stageSeed^0x56de78);qa.startStage(stage);assert(h.state()?.actor?.type==='player','Encounter failed to begin');
 const enemySignature=h.state().enemies.map(e=>({type:e.type,role:e.role,mobId:e.mobId||null,mechanic:e.mechanic||null,tactic:e.tactic||null,maxHp:e.maxHp,startHp:e.hp,weakness:e.weakness,resistance:e.resistance}));
 const finishEngine=engine.finishEnemy.bind(engine);engine.finishEnemy=(id,flags)=>{const target=h.state()?.enemies.find(e=>e.index===flags?.targetIndex);if(!target||!(Number(target.hp)<=0)){errors.push('INVALID REWARD: living/unobserved target '+JSON.stringify({id,flags,hp:target?.hp}));throw Error('INVALID REWARD: living target');}return finishEngine(id,flags);};
 return{qa,h,c,engine,fixture,enemySignature,errors};
}
function targetFor(b){const live=b.enemies.filter(e=>e.alive&&e.hp>0);const role={healer:5,saboteur:4,poison:3,bleed:3,tank:-1,normal:0},tactic={guardian:5,warlord:4,summoner:4,shielder:2,mirror:-.6};return live.sort((a,b)=>((role[b.role]||0)+(tactic[b.tactic]||0)+(b.type==='boss'?1:0)-2*b.hp/Math.max(1,b.maxHp))-((role[a.role]||0)+(tactic[a.tactic]||0)+(a.type==='boss'?1:0)-2*a.hp/Math.max(1,a.maxHp))||a.index-b.index)[0];}
function candidates(h,c,b,target,pilot,maxHp){
 const incoming=b.enemies.filter(e=>e.alive&&e.hp>0).reduce((sum,e)=>sum+(Number(e.intent?.damage)||0),0),needBlock=Math.max(0,incoming-(Number(b.cardBlock)||0)-(Number(b.nextDamageShield)||0));
 const hpRatio=Math.max(0,Number(c.run.playerHp)||0)/Math.max(1,maxHp),missing=Math.max(0,maxHp-(Number(c.run.playerHp)||0));
 const rows=c.hand.map((card,index)=>({card,index,plan:h.preview(card,target)})).filter(x=>x.plan&&!x.plan.lock&&!x.plan.deadFromCost);
 const dealt=plan=>Object.values(plan.byTarget).reduce((sum,r)=>sum+Math.max(0,Number(r.damage)||0)+(r.mayCrit&&!r.conditional?Math.max(0,Number(r.critical)-Number(r.damage))*(Number(plan.critChance)||0):0),0);
 const power=Math.max(8,...rows.map(({plan})=>dealt(plan)/Math.max(1,Number(plan.price.cost)||0))),guardWeight=pilot==='aggressive'?.75:hpRatio<.4?1.7:1.04,healWeight=pilot==='aggressive'?.6:hpRatio<.5?1.8:1;
 return rows.map(({card,index,plan})=>{const f=plan.effects,cost=Number(plan.price.cost)||0,damage=dealt(plan),targetRow=plan.byTarget[target?.index],lethal=targetRow&&!targetRow.conditional&&targetRow.damage>=target.hp;
  const dots=(Number(f.poison)||0)*2+(Number(f.bleed)||0)*2+(Number(f.burn)||0),heal=Math.min(missing,Math.max(0,Number(f.heal)||0)+(Number(f.healPerBleed)||0)*(Number(target?.bleed)||0));
  const block=Math.min(needBlock,Math.max(0,Number(plan.block)||0))*guardWeight,weak=(Number(f.weak)>0?.25*(Number(target?.intent?.damage)||0):0)*guardWeight,stun=Number(f.stun)>0?(Number(target?.intent?.damage)||0)*guardWeight:0;
  const utility=((Number(f.draw)||0)*.20+(Number(f.energy)||0)*.7+(Number(f.nextCardCostReduction)||0)*.25+(Number(f.fury)||0)*.07+(Number(f.nextAttackDamage)||0)*.025+(Number(f.spellPower)||0)*.02+(Number(f.strength)||0)*.04+(Number(f.dexterity)||0)*.04+(Number(f.vulnerable)||0)*.22)*power;
  const score=(damage+dots+block+heal*healWeight+weak+stun+utility+(lethal?power*.55:0))/(cost+.7);
  return{index,card,plan,score,cost};}).sort((a,b)=>b.score-a.score||a.index-b.index);
}
async function run(build,stage,seed,pilot){
 const {qa,h,c,engine,fixture,enemySignature,errors}=await create(build,stage,seed),maxHp=fixture.maxHp;
 const metrics={turns:0,cards:0,energySpent:0,energyUnused:0,energyStart:0,turnsNoAffordable:0,turnsNoUseful:0,finisherLocked:0,finisherOffered:0,potions:0,totemFreeCards:0,resourceSamples:0,resourceNetSpent:Object.fromEntries(h.resourceKeys().map(key=>[key,0])),damageTaken:0,damageDealt:0};
 let reason='unknown',turnLimit=30;
 while(h.state()&&metrics.turns<turnLimit){
  const b=h.state();if(b.actor?.type!=='player'){reason='stalled-actor';break;}metrics.turns++;metrics.energyStart+=Math.max(0,Number(c.currentEnergy)||0);
  let cardsThisTurn=0,hadAffordable=false;
  // Fixed fixture: no potions in the base matrix. If using a consumable policy, compare separately.
  for(let n=0;n<20&&h.state()?.actor?.type==='player';n++){
   const live=h.state(),target=targetFor(live);if(!target)break;if(live.targetIndex!==target.index)qa.setTarget(target.index);
   for(const card of c.hand)if(card.finisher||card.effects?.finisher||card.tags?.includes('finisher')){metrics.finisherOffered++;if(c.classId==='duelist'&&Number(c.charges)<3)metrics.finisherLocked++;}
   let options=candidates(h,c,live,target,pilot,maxHp),best=options[0],free=false;
   if(c.classId==='shaman'&&Number(c.totem)>=3&&!live.shamanFreeMode){
    const normalCosts=new Map(c.hand.map((card,index)=>[index,h.preview(card,target).price.cost]));h.setTotem(true);const freeRows=candidates(h,c,live,target,pilot,maxHp);h.setTotem(false);
    const freePick=freeRows.find(x=>(normalCosts.get(x.index)||0)>0&&!(x.card.isXCost||x.card.costX));if(freePick&&freePick.score>(best?.score||0)*1.05){best=freePick;free=true;}
   }
   hadAffordable=hadAffordable||options.length>0||free;if(!best||best.score<=0)break;
   if(free)h.setTotem(true);const beforeEnergy=Number(c.currentEnergy)||0,beforeCards=Number(live.cardsPlayedThisTurn)||0,beforeResources=Object.fromEntries(h.resourceKeys().map(key=>[key,Number(c[key])||0]));
   qa.playCard(best.index);const after=h.state();if(after&&Number(after.cardsPlayedThisTurn)===beforeCards){if(free)h.setTotem(false);reason='rejected-card';break;}
   metrics.cards++;cardsThisTurn++;metrics.energySpent+=best.cost;if(free)metrics.totemFreeCards++;metrics.resourceSamples++;
   for(const key of h.resourceKeys())metrics.resourceNetSpent[key]+=Math.max(0,beforeResources[key]-(Number(c[key])||0));
   if(!after)break;
  }
  if(!hadAffordable)metrics.turnsNoAffordable++;if(cardsThisTurn===0)metrics.turnsNoUseful++;
  if(!h.state()||reason==='rejected-card')break;
  metrics.energyUnused+=Math.max(0,Number(c.currentEnergy)||0);const old=h.state().round;qa.endTurn();if(h.state()&&h.state().round<=old){reason='stalled-round';break;}
 }
 const snap=qa.snapshot(),win=Number(c.progress.highestEver)>=stage;
 if(win)reason='win';else if(snap.screen==='death'||Number(c.run.playerHp)<=0)reason='death';else if(reason==='unknown')reason=h.state()?'turn-limit':'uncleared-terminal';
 Object.assign(metrics,h.metrics());if(win&&metrics.damageDealt+1<enemySignature.reduce((sum,e)=>sum+Number(e.startHp||0),0))errors.push('INVALID WIN: tracked damage below starting enemy HP');const hpEnd=Number(c.run.playerHp)||0;
 return{...build,stage,seed,pilot,fixture,enemySignature,win,reason,hpEnd,healthRemaining:Math.max(0,hpEnd/maxHp),damageTakenHpEquivalents:metrics.damageTaken/maxHp,energyUnusedPerTurn:metrics.energyUnused/Math.max(1,metrics.turns),endLevel:c.level,gearAfter:c.gear.filter(Boolean).map(g=>({slot:g.slot,rarity:g.rarity,itemLevel:g.itemLevel,refine:g.refine})),...metrics,errors};
}
const avg=(rows,key)=>rows.length?rows.reduce((s,r)=>s+(Number(r[key])||0),0)/rows.length:null;
const median=(rows,key)=>{if(!rows.length)return null;const xs=rows.map(r=>Number(r[key])||0).sort((a,b)=>a-b),mid=Math.floor(xs.length/2);return xs.length%2?xs[mid]:(xs[mid-1]+xs[mid])/2;};
function summarize(rows){const out=[];for(const build of builds)for(const stage of stages)for(const pilot of pilots){const list=rows.filter(r=>r.branchId===build.branchId&&r.stage===stage&&r.pilot===pilot),wins=list.filter(r=>r.win);if(!list.length)continue;out.push({...build,stage,pilot,n:list.length,wins:wins.length,winPct:100*wins.length/list.length,meanWinTurns:avg(wins,'turns'),medianWinTurns:median(wins,'turns'),meanAllTurns:avg(list,'turns'),medianAllTurns:median(list,'turns'),meanDamageTakenHp:avg(list,'damageTakenHpEquivalents'),medianDamageTakenHp:median(list,'damageTakenHpEquivalents'),meanRemainingHp:avg(wins,'healthRemaining'),medianRemainingHp:median(wins,'healthRemaining'),meanUnusedEnergy:avg(list,'energyUnusedPerTurn'),medianUnusedEnergy:median(list,'energyUnusedPerTurn'),noAffordableTurnPct:100*list.reduce((s,r)=>s+r.turnsNoAffordable,0)/Math.max(1,list.reduce((s,r)=>s+r.turns,0)),noUsefulTurnPct:100*list.reduce((s,r)=>s+r.turnsNoUseful,0)/Math.max(1,list.reduce((s,r)=>s+r.turns,0)),endReasons:Object.fromEntries([...new Set(list.map(r=>r.reason))].map(k=>[k,list.filter(r=>r.reason===k).length]))});}return out;}
(async()=>{const rows=[],pairSignatures=new Map(),fixtureIssues=[];const total=builds.length*stages.length*seeds.length*pilots.length;for(const stage of stages)for(const seed of seeds)for(const pilot of pilots)for(const build of builds){const r=await run(build,stage,seed,pilot);rows.push(r);const key=stage+':'+seed,signature=JSON.stringify(r.enemySignature);if(!pairSignatures.has(key))pairSignatures.set(key,signature);else if(pairSignatures.get(key)!==signature)fixtureIssues.push({stage,seed,branchId:build.branchId,reason:'enemy signature differs from paired reference'});if(r.errors.length||!['win','death'].includes(r.reason))fixtureIssues.push({stage,seed,branchId:build.branchId,reason:r.reason,errors:r.errors});if(rows.length%21===0||rows.length===total)process.stderr.write(`\r${rows.length}/${total} completed`);}
 const summary=summarize(rows),payload={schema:'controlled-specializations-v2',mode,probeField:process.env.TB_QA_PROBE_FIELD||'damage_multiplier',probe:process.env.TB_QA_PROBE||null,stages,seeds,pilots,samples:rows.length,fixtureIssues,summary,rows};if(OUT){fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,JSON.stringify(payload,null,2));}process.stdout.write('\n'+JSON.stringify({samples:rows.length,fixtureIssues,summary},null,2)+'\n');assert.equal(rows.length,total);assert.equal(fixtureIssues.length,0,'Fixture pairing or runtime validity failed; inspect output; do not interpret as balance.');
})().catch(err=>{console.error(err);process.exitCode=1;});
