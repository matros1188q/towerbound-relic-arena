'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=process.env.TB_TEST_ROOT||path.join(__dirname,'..'),source=process.env.TB_TEST_UI||path.join(root,'rpg-rework-ui.js');
const ui=fs.readFileSync(source,'utf8'),tactics=require(path.join(root,'combat-tactics.js'));
const between=(a,b)=>{const i=ui.indexOf(a),j=ui.indexOf(b,i+a.length);assert(i>=0&&j>i,`missing ${a}`);return ui.slice(i,j);};
const line=a=>{const l=ui.split('\n').find(x=>x.trimStart().startsWith(a));assert(l,`missing ${a}`);return l.trim();};
const coreSource=fs.readFileSync(path.join(root,'rpg-rework-v2.js'),'utf8'),coreConfig=require(path.join(root,'configs/balance/bundle.json')).configs;
const corePart=(a,b)=>{const i=coreSource.indexOf(a),j=coreSource.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return coreSource.slice(i,j);};
const coreMath=[coreSource.split('\n').find(x=>x.trimStart().startsWith('const clamp=')),corePart('const usesSmoothProgression=','function openingHealthBase('),corePart('function bishopFaithDamagePerPoint(','function capBossDamage('),'const maxHp=hero=>engine.maxHp(hero);const getCombatStats=hero=>engine.getCombatStats(hero);engine.cardBlockAmount=cardBlockAmount;engine.cardHealAmount=cardHealAmount;engine.bishopFaithDamagePerPoint=bishopFaithDamagePerPoint;'].join('\n');
const realCode=[between('function chooseAutoReplayAction(){','function dispatchAutoReplayAction(action){'),between(' function unrecordedDefeatedEnemies',' function finishTrainingEnemy'),between(' function planTargetDamage',' function showEchoOfPastScreen'),between(' function tacticalPrice',' function tacticalPlan'),between(' function mainCampaignCards',' function enemyStrike'),line('function cardFlatDamageKey('),line('function cardEffects('),between(' function combatManeuversEnabled',' function positionName'),between(' function stanceGoal',' function openTactics'),line('function visualStatusPulse('),between(' function armGuardRiposte',' function guardRiposte'),between(' const cardHistoryFrames=[];',' function battleCardHistoryMarkup'),line('function deckClassScope('),between(' function isResourceRecycleProducer',' function refillDrawPile'),line('function planningAllowed('),line('function bossReactionEnabled('),between(' function campaignBattle',' function applyPetCommand'),between(' function applyFamiliarCardAction',' function stanceGoal'),between(' function applyLocationCardAction','// Roadmap 35:'),between(' function applyTreeCardBonuses',' function treeCardBonusDescription'),between(' function cardDynamicDamage',' // Presentation-only provenance'),between(' function specializationSynergyPayload',' function applyBattleCardMods'),line('function cardKind('),between(' function evaluateCardCombo',' // Talent rules:'),between(' function cardRuleScale',' function spreadPoisonOnDeath'),between(' function applySpecializationCardSynergy',' function classResourceMarkup'),line('function isAttackCard('),line('function cardElement('),line('function isMagicCard('),between(' function getCardBlockTalentBonus',' function playCard('),between(' function resolveCardPlay',' function playerAction'),line('function ensureTalentTreeState('),line('function treeNodes('),line('function readTreeCache('),line('function rebuildTreeCache('),line('function treeEffect(')].join('\n');
const noOp=()=>{};
function make({effects={damage:10},hero={},state={},enemies=[{index:0,hp:1000,maxHp:1000,alive:true}],stats={},card={},tree={},combo=null,roll=.99,equipmentBonus=null,deckBonus=null}={}){
 const c={id:'hero',classId:'assassin',branch:'bleed',talents:{},gear:[],currentEnergy:3,energy:3,combo:0,run:{playerHp:1000},hand:[{id:'card',name:'Card',description:'Card',type:'attack',cost:1,effects,...card}],discard:[],exhaustPile:[],...hero};
 const battle={actor:{type:'player'},enemies:enemies.map(x=>({...x})),targetIndex:0,round:1,cardsPlayedThisTurn:0,actionDamageLedger:{},...state};
 let rng=0,saves=0,dead=false;
 const baseStats={attack:0,defense:0,damageMultiplier:1,critChance:0,...stats};
 const ctx=vm.createContext({c,battle,guildRaid:null,trainingSession:null,CARD_DATABASE:require(path.join(root,"supabase/functions/towerbound-arena-v1/catalog.json")),balance:{classes:coreConfig.classes,mobs:{roles:{tank:{damage_reduction:.25}}},combat:{vampirism:{default_fraction:0,damage_dealer_fraction:0}},procs:{assassin:{value:1.5,name:'crit'},duelist:{attacks_required:3},dragonkin:{attacks_required:5},elemental:{value:1.3},shaman:{buffs_required:3}}},window:{TowerboundTactics:tactics,TowerboundCombos:combo?{evaluate:()=>combo,label:()=>''}:null,TowerboundDeckSynergy:deckBonus?{applyCardBonuses:(_c,_card,fx)=>deckBonus(fx)}:null},talentTreeConfig:{nodes:Object.keys(tree).map(key=>({classId:c.classId,id:key,effect:{[key]:tree[key]}}))},live:()=>c,engine:{getCombatStats:()=>baseStats,damageTypeMultiplier:(enemy,type)=>enemy.weakness===type?1.5:enemy.resistance===type?.5:1,capBossDamage:(enemy,damage)=>Math.min(damage,enemy.maxHp*.6),maxHp:()=>1000,getEquipmentCardBonus:()=>equipmentBonus,applyVampirism:noOp,bossPhaseInfo:()=>({phase:1}),logCombatEvent:noOp},classData:()=>({branches:[{id:c.branch,talents:[]}]}),gameRandom:()=>{rng++;return roll},save:()=>{saves++},ensureCardDeck:noOp,notify:noOp,logCombatEvent:noOp,trackStatusValue:(o,key,value)=>{o[key]=value},recordStatusChange:noOp,showFloatingText:noOp,showPlayerDamageFlash:noOp,combatActorElement:noOp,queueHitAnimation:noOp,queueLunge:noOp,updateBossPhase:noOp,cardStatusSource:noOp,cardFxStyle:noOp,pulseCombatActor:noOp,triggerAncientRelicProc:noOp,planEnemyIntents:noOp,afterCardRules:noOp,applyComboAftermath:noOp,applyBattleCardMods:noOp,drawCards:noOp,gainEnergy:noOp,finishCurrentEnemy:noOp,endPlayerTurn:noOp,finishGuildRaid:noOp,damagePlayerHp:(_c,n)=>{c.run.playerHp=Math.max(0,c.run.playerHp-n)},endFromDamage:()=>{dead=true}});
 c.talentTree={ranks:Object.fromEntries(Object.keys(tree).map(key=>[key,1]))};
 vm.runInContext(coreMath+'\n'+realCode+';this.preview=previewCardOutcome;this.play=resolveCardPlay;this.price=tacticalPrice;this.hitPlan=planTargetDamage;this.text=previewDamageText;this.choiceOptions=cardChoiceOptions;this.openChoice=openCardChoice;this.acceptChoice=acceptCardChoice;this.cancelChoice=cancelCardChoice;this.validChoice=validPendingCardChoice;this.autoChoice=chooseAutoReplayAction;',ctx);
 const doPreview=(mode='default')=>ctx.preview(c.hand[0],battle.enemies[0],null,false,mode);
 return{c,battle,ctx,doPreview,play:(mode='default')=>ctx.play(0,mode),counts:()=>({rng,saves,dead})};
}
const expansion=require(path.join(root,'cards-expansion.js'));
// make() spreads hero into default character; only actual fixture fields should be passed.
function fixture(id,opts={}){
 const def=expansion.cards[id],copy=structuredClone(def);assert(def);
 if(opts.upgrade){copy.isUpgraded=true;copy.effects={...copy.upgradedEffects};}
 if(opts.battleUpgrade)copy.battleUpgraded=true;
 return make({effects:copy.effects,card:{...copy,instanceId:'test-'+id},hero:{classId:def.classId,branch:def.branchId,...opts.hero},...Object.fromEntries(Object.entries(opts).filter(([k])=>['state','enemies','stats','tree','combo','roll','equipmentBonus','deckBonus'].includes(k)))});
}
assert.equal(expansion.count,462,'do not inflate catalog');
function check(id,{mode,damage,block,heal,weak,vulnerable,burn,opts={}}){
 const h=fixture(id,opts),before=JSON.stringify([h.c,h.battle]),cardBefore=JSON.stringify(h.c.hand[0]);
 const p=h.doPreview(mode);
 for(let i=0;i<5;i++)assert.equal(JSON.stringify(h.doPreview(mode)),JSON.stringify(p));
 assert.equal(JSON.stringify([h.c,h.battle]),before,'choice preview must be pure');
 assert.deepEqual(h.counts(),{rng:0,saves:0,dead:false});
 const hp=h.battle.enemies[0].hp,energy=h.c.currentEnergy,playerHp=h.c.run.playerHp;
 h.play(mode);
 const lost=hp-h.battle.enemies[0].hp;
 // Check mechanical outcome *after* resolver execution, not only UI text.
 if(damage!==undefined){assert.equal(lost,damage,id+' '+mode+' chosen damage');assert.equal(p.byTarget[0]?.damage||0,damage,'preview damage parity');}
 if(block!==undefined){assert.equal(Number(p.effects.block)||0,block,id+' '+mode+' chosen printed block');const expected=Math.round(h.ctx.engine.cardBlockAmount(h.c,block,h.ctx.engine.getCombatStats(h.c)));assert.equal(h.battle.cardBlock||0,expected,id+' '+mode+' chosen campaign block');assert.equal(p.block,expected,'preview block parity');}
 if(heal!==undefined){assert.equal(Number(p.effects.heal)||0,heal,id+' '+mode+' chosen printed heal');const expected=Math.min(1000-playerHp,Math.round(h.ctx.engine.cardHealAmount(h.c,heal)));assert.equal(h.c.run.playerHp-playerHp,expected,id+' '+mode+' campaign healing');assert.equal(p.heal,expected,'preview heal parity');}
 for(const [k,v] of Object.entries({weak,vulnerable,burn}))if(v!==undefined)assert.equal(h.battle.enemies[0][k]||0,v,id+' '+mode+' '+k);
 assert.equal(h.c.currentEnergy,energy-p.price.cost,'exactly one original price');
 assert.equal(h.c.hand.length,0);assert.equal(h.c.discard.length,1);
 assert.equal(JSON.stringify(h.c.discard[0]),cardBefore,'mode cannot persist changed effects into deck/discard');
}
check('bleed_x_armed',{mode:'default',damage:10,block:10});
check('bleed_x_armed',{mode:'alternate',damage:14,block:6});
check('bleed_x_armed',{mode:'alternate',damage:19,block:9,opts:{upgrade:true}});
check('bleed_x_armed',{mode:'alternate',damage:19,block:9,opts:{battleUpgrade:true}});
check('healing_x_heal',{mode:'default',damage:0,block:6,heal:6,opts:{hero:{run:{playerHp:500}}}});
check('healing_x_heal',{mode:'alternate',damage:0,block:10,heal:2,opts:{hero:{run:{playerHp:500}}}});
check('fire_dragon_x_heavy',{mode:'alternate',damage:11,block:0,burn:3,opts:{hero:{element:'fire'}}});
check('fists_x_armed',{mode:'alternate',damage:6,block:14});
check('water_x_vuln',{mode:'alternate',damage:8,weak:2,vulnerable:0});
check('dual_swords_x_multi',{mode:'alternate',damage:11,block:0});
check('spirits_x_heal',{mode:'alternate',damage:0,block:2,heal:10,opts:{hero:{run:{playerHp:500}}}});
const bad=fixture('bleed_x_armed');
const saved=JSON.stringify([bad.c,bad.battle]);bad.play('forged-mode');assert.equal(JSON.stringify([bad.c,bad.battle]),saved,'unknown mode must never silently spend energy or apply default');

// Exercise the actual pending controller functions with only presentation and
// persistence adapters stubbed. All combat math above is the real resolver.
const pending=fixture('bleed_x_armed');
const {ctx,c,battle}=pending,schedules=[];
ctx.stopAutoReplay=noOp;ctx.render=noOp;ctx.diagnosticLocalSaveFailed=false;ctx.trainingSession=null;
ctx.syncCardChoiceDialog=noOp;ctx.clearCardChoiceDialog=noOp;
ctx.playCard=(...args)=>{schedules.push(args);return true;};
battle.stage=3;battle.characterId=c.id;c.run.id="fixture-run";c.run.stage={stage:3};c.hand.push({...structuredClone(c.hand[0]),instanceId:'same-id-second'});
const exact=()=>JSON.stringify([c,battle.enemies,battle.actor,battle.targetIndex,battle.cardsPlayedThisTurn,battle.specializationResonance]);
const beforeChoice=exact(),options=ctx.choiceOptions(c.hand[0],c,battle.enemies[0],battle);
assert.deepEqual(Array.from(options,x=>x.id),['default','alternate']);
assert(ctx.openChoice(0,c.hand[0],options));
const first=JSON.parse(JSON.stringify(battle.pendingCardChoice));
assert.equal(exact(),beforeChoice,'chooser no gameplay/RNG/hand mutations');assert.equal(pending.counts().rng,0);
assert(!ctx.acceptChoice(first.token,'unknown'),'forged effect rejected');
assert(!ctx.cancelChoice('stale'),'forged cancel rejected');
assert(ctx.cancelChoice(first.token));assert.equal(exact(),beforeChoice);assert(!battle.pendingCardChoice);
assert(ctx.openChoice(0,c.hand[0],options));
const second=JSON.parse(JSON.stringify(battle.pendingCardChoice));assert.notEqual(first.token,second.token);
assert(!ctx.acceptChoice(first.token,'alternate'),'stale button cannot accept reopened token');
assert(ctx.validChoice(c,battle,second,'alternate'));
assert(!ctx.validChoice(c,battle,{...second,characterId:'other'},'alternate'));
assert(!ctx.validChoice(c,battle,{...second,instanceId:'same-id-second'},'alternate'));
assert(!ctx.validChoice(c,battle,{...second,round:99},'alternate'));
assert(!ctx.validChoice(c,battle,{...second,phase:'accepted'},'alternate'));
assert(ctx.acceptChoice(second.token,'alternate'));
assert.equal(schedules.length,1);const accepted=JSON.parse(JSON.stringify(battle.pendingCardChoice));
assert.equal(accepted.acceptedMode,'alternate');assert.equal(accepted.phase,'accepted');assert.equal(exact(),beforeChoice,'accepted queue still has not spent or resolved');
assert(!ctx.acceptChoice(second.token,'alternate'));assert.equal(schedules.length,1);
ctx.play(0,'alternate',accepted);
assert.equal(c.currentEnergy,1);assert.equal(c.hand.length,1);assert.equal(c.hand[0].instanceId,'same-id-second');assert.equal(c.discard.length,1);assert.equal(battle.cardsPlayedThisTurn,1);assert.equal(battle.pendingCardChoice,undefined);
const after=exact();ctx.play(0,'alternate',accepted);assert.equal(exact(),after,'accepted token cannot consume second identical card');
const guild=fixture('bleed_x_armed',{state:{guildRaid:true}});assert.equal(guild.ctx.choiceOptions(guild.c.hand[0],guild.c,guild.battle.enemies[0],guild.battle).length,1);const guildBefore=JSON.stringify(guild.c);guild.play('alternate');assert.equal(JSON.stringify(guild.c),guildBefore,'guild alternate blocked; original server contract intact');
const lethal=fixture('bleed_x_armed',{hero:{run:{playerHp:2,dailyChallengeActive:true,dailyChallengeModifier:'blood'}}});const lethalBefore=JSON.stringify(lethal.c);lethal.play('alternate');assert.equal(JSON.stringify(lethal.c),lethalBefore,'choice lethal price cannot spend');

const offense=fixture('bleed_x_armed');assert.equal(offense.ctx.autoChoice().modeId,'alternate','actual auto policy ranks stronger damage mode when no defense needed');
const defense=fixture('bleed_x_armed',{hero:{run:{playerHp:450}},enemies:[{index:0,hp:1000,maxHp:1000,alive:true,intent:{damage:20}}]});
assert.equal(defense.ctx.autoChoice().modeId,'default','actual auto policy values original block under threat');
console.log('Roadmap #31 actual resolver mode parity, saved choice identity, cancel/reopen/stale token/duplicate/price/guild and real auto policy assertions passed');
