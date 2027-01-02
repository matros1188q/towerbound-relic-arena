'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const ui=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
const sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
assert.match(ui,/maxPhases:4/,'bosses use four phases');
assert.match(ui,/function updateBossPhase\(target=battle\?\.enemy\)/,'boss phase transitions are centralized');
assert.match(ui,/engine\.bossPhaseInfo\(target\.hp,target\.maxHp\)/,'boss phases use engine thresholds');
assert.match(ui,/if\(enemy\.type==="boss"\)\{updateBossPhase\(enemy\);if\(!battle\)return;\}/,'boss phases update after enemy poison and bleed ticks');
assert.match(ui,/turnOffset=battle\.actor\?\.type==="enemy"\?1:0/,'boss final-phase deadline accounts for an enemy-turn transition');
assert.match(ui,/function restoreSavedBattle\(character\)[\s\S]*?battle\.actor=\{type:state\.actorType,id:state\.actorType==="enemy"\?"enemy-phase":"player"/,"restored actor is assigned after persisted combat state is merged");
assert.ok(ui.includes('spellPower=magicCard?Math.max(0,Number(state.cardSpellPower)||0):0'),'spell power is applied to magical card attack scaling');
assert.match(ui,/if\(nextPhase===2\)addSummonedBossMobs\(\)/,'phase two summons are connected');
assert.match(ui,/if\(nextPhase===3\)\{target\.phaseSurgePending=true/,'phase three announces its next attack instead of hitting mid-card');
assert.match(ui,/player_turn_deadline/,'phase four deadline is configured');
assert.doesNotMatch(ui,/const threshold=target\.maxPhases>=3/,'legacy conflicting phase thresholds are removed');
assert.match(ui,/combatState:Object\.fromEntries\(PERSISTED_BATTLE_FIELDS/,'battle snapshot stores combat state');
assert.match(ui,/function restoreSavedBattle\(character\)[\s\S]*?\.\.\.combat/,'battle snapshot restores persisted combat state');
assert.match(ui,/function restoreSavedBattle\(character\)[\s\S]*?state=\{actorType:card\.actorType==="enemy"\?"enemy":"player"\}[\s\S]*?battle\.actor=\{type:state\.actorType/,'reload restores the saved actor and preserves the current player turn');
assert.match(ui,/function decayEnemyDebuffs\(enemy\)/,'enemy debuffs use shared duration handling');
assert.match(ui,/if\(enemy\.stunned\)\{enemy\.stunned=false;decayEnemyDebuffs\(enemy\);notify\("Враг оглушён · ход пропущен"\);return;\}/,'stun is consumed by the exact enemy whose turn is active');
const enemyTurnStart=ui.indexOf("function enemyTurn(enemy){");
const enemyTurnEnd=ui.indexOf("function ",enemyTurnStart+20);
assert.ok(enemyTurnStart>=0&&enemyTurnEnd>enemyTurnStart,'enemy turn function is present');
assert.doesNotMatch(ui.slice(enemyTurnStart,enemyTurnEnd),/battle\.enemyStunned/,'enemy queue never consumes a global stun flag');
assert.match(ui,/else if\(type==="control"\)\{target\.stunned=Math\.max\(0,Number\(effect\.stun_duration\)\|\|1\)>0;[\s\S]*?logCombatEvent\(skill\.name\+" · противник оглушён и ослаблен"/,"control skills apply a target-specific stun to the selected enemy");
assert.match(ui,/target\.stunned=true;showFloatingText\(target,(?:card\.reaction\?\.active\?"ПРЕРВАНО":)?"ПАР · ОГЛУШЕНИЕ"/,'elemental reactions stun their actual target');
assert.match(ui,/legacyStunTarget=battle\.enemies\.find[\s\S]*?legacyStunTarget\.stunned=true/,'old global stun saves migrate to the saved target');
assert.match(ui,/decayEnemyDebuffs\(enemy\);notify\("Враг оглушён/,'stun advances debuff durations');
assert.match(ui,/if\(enemy\.role==="saboteur"[\s\S]*?decayEnemyDebuffs\(enemy\);return;/,'sabotage advances debuff durations; queue cursor is persisted centrally');
// Test the real presentation formatter in both supported languages rather
// than requiring one Russian-only object literal in source.
const statusInfoStart=ui.indexOf('const STATUS_ART={'),statusInfoEnd=ui.indexOf('function combatStatusMarkup(',statusInfoStart);
assert.ok(statusInfoStart>=0&&statusInfoEnd>statusInfoStart,'production status formatter exists');
const burnInfo=require('node:vm').runInNewContext(ui.slice(statusInfoStart,statusInfoEnd)+'\\nstatusDescription',{window:{TowerboundLocale:{getLanguage:()=> 'en',text:value=>value}},CARD_DATABASE:{}});
const burnRu=burnInfo('enemy','burn',{burn:5},null,{},false),burnEn=burnInfo('enemy','burn',{burn:5},null,{},true);
assert.equal(burnRu.duration,'До конца ближайшего хода игрока (если цель выживет).','Russian burn duration is explained');
assert.equal(burnEn.duration,'Until the end of the next player turn (if the target survives).','English burn duration is explained');
assert.equal(burnRu.mechanic,'Горение: в конце хода игрока наносит урон, затем снимается. Наносит огненный урон с базой 5; сопротивления, уязвимость, барьер и ограничения босса могут изменить фактический урон. Затем весь эффект снимается.','Russian burn timing, damage and expiry are explained exactly');
assert.equal(burnEn.mechanic,'Burn: deals damage at the end of the player’s turn, then expires. Deals fire damage with a base of 5; resistances, vulnerability, barriers and boss limits can affect actual damage. Then all stacks expire.','English burn timing, damage and expiry are explained exactly');
assert.deepEqual([burnRu.value,burnRu.count,burnEn.value,burnEn.count],[5,'5',5,'5'],'locale does not alter actual stack values');
assert.match(ui,/burn:\["status-fire\.png","Горение"\]/,"burn uses the prepared status art in live combat");
assert.match(ui,/if\(trainingSession(?:\|\|towerFloorSession\?\.challengeOriginalEngine)?\)\{savepoint=JSON\.stringify\(engine\.state\);\}else\{save\(\);savepoint=objectId\?JSON\.stringify\(engine\.state\):localStorage\.getItem\("tb-rpg-v2"\);\}/,'ordinary actions persist savepoint; detached/object actions use exact clone');
const playCardStart=ui.indexOf("function playCard(cardIndex){"),playCardEnd=ui.indexOf("function resolveCardPlay(",playCardStart),playCardSource=ui.slice(playCardStart,playCardEnd);
assert.ok(playCardSource.includes('battleBefore=JSON.parse(JSON.stringify(battle))')&&playCardSource.includes('summaryBefore=postBattleSummary?JSON.parse(JSON.stringify(postBattleSummary)):null'),'card action snapshots the live battle and summary for rollback');
assert.match(ui,/Object\.assign\(engine\.state,restoredState\)/,'card effect errors restore engine state from the persisted savepoint');
assert.ok(ui.includes('battle=battleBefore;battle.enemies=Array.isArray(battle.enemies)?battle.enemies:[];')&&ui.includes('battle.enemy=battle.enemies.find(enemy=>Number(enemy.index)===Number(battle.targetIndex))||battle.enemy'),'card rollback rebinds the selected enemy to the restored enemy list');

assert.match(sw,/towerbound-v[0-9]+/,'offline cache is invalidated');
assert.ok(ui.includes('if(shield>0){const absorbed=')&&ui.includes('target.shield=result.shield'),'ignore armor still respects shields');
assert.ok(!ui.includes('if(!options.ignoreArmor&&target.shield>0'),'ignore armor does not bypass shields');
assert.ok(ui.includes('for(let n=1;n<Number(effects.hits)&&playerHp>0;n++)hit(target,single'),'multi-hit preview includes every hit');
assert.match(ui,/function cardHitContext[\s\S]*?classMultiplier=1,classFlat=Math\.max\(0,Number\(state\.strength\)\|\|0\)[\s\S]*?c\.classId==="assassin"&&attackCard&&Number\(c\.combo\)>0[\s\S]*?c\.classId==="duelist"&&attackCard&&finisher/,'card damage preview includes class-specific combo and finisher multipliers');
assert.match(ui,/function planTargetDamage[\s\S]*?used=Number\(state\.actionDamageLedger\?\.\[target\.index\]\)\|\|0;[\s\S]*?state\.actionDamageLedger\[enemy\.index\]=result\.used\+result\.dealt/,'multi-hit boss preview accounts for damage already dealt in the current action');

assert.ok(ui.includes('type=effects.damageType||card.damageType||"physical"'),'preview and runtime share default damage type');
assert.ok(ui.includes('const isXCost=!!(card.isXCost||card.costX),energy='),'X-cost card damage uses both supported flags');
for(const channel of ['single','area'])assert.ok(ui.includes('getCardDamageWithTalents(card,c,price.xEnergy,effects,treeCache,"'+channel+'")'),'preview uses the shared energy calculation for '+channel);
const priceSource=ui.slice(ui.indexOf('function tacticalPrice('),ui.indexOf('function tacticalLock('));
const priceFor=require('node:vm').runInNewContext('('+priceSource+')');
const bloodHero={classId:'shaman',currentEnergy:4,totem:3,run:{dailyChallengeActive:true,dailyChallengeModifier:'blood'}};
assert.equal(priceFor({costX:true},bloodHero,{shamanFreeMode:true}).cost,0);
assert.equal(priceFor({isXCost:true},bloodHero,{}).cost,3);
assert.equal(priceFor({isXCost:true},bloodHero,{nextCardCostReduction:2}).cost,1);

assert.ok(ui.includes('if(c.classId==="assassin"&&attackCard&&Number(c.combo)>0)classMultiplier*='),'preview includes class damage modifiers');
assert.ok(ui.includes('decayEnemyDebuffs(enemy);return;')&&!ui.includes('if(enemy.weak>0)enemy.weak=Math.max(0,enemy.weak-1);if(enemy.vulnerable>0)enemy.vulnerable=Math.max(0,enemy.vulnerable-1);\n   decayEnemyDebuffs(enemy);'),'sabotage does not decrement debuffs twice');
assert.ok(ui.includes('playerTurnCount>=Number(battle.bossDeadlineTurns)'),'boss deadline uses the configured turn boundary');
assert.match(sw,/towerbound-v[0-9]+/);
assert.match(ui,/const reflectRate=Number\(target\.reflectTurns\)>0 \? 0\.25 : \(target\.champion&&target\.mechanic==="reflect" \? 0\.15 : 0\)/,"boss mirror and champion reflect return their configured damage");
assert.match(ui,/for\(const enemy of targets\)\{if\(c\.run\.playerHp<=0\)break;const hit=applyTargetDamage/,"card area attacks stop after lethal reflection");
assert.match(ui,/for\(let n=1;n<Number\(effects\.hits\)&&c\.run\.playerHp>0;n\+\+\)/,'multi-hit cards stop after lethal thorns');
assert.match(ui,/for\(const enemy of list\)\{for\(let hit=0;hit<3&&enemy\.hp>0&&c\.run\.playerHp>0;hit\+\+\)/,"multi-hit ultimates stop after lethal reflection");
assert.match(ui,/if\(!battle\)return true;if\(c\.run\.playerHp<=0\)\{endFromDamage\(\);return true;\}/,"ultimate reflection death resolves the run immediately");
assert.match(ui,/for\(const enemy of selected\)\{if\(c\.run\.playerHp<=0\)break;/,"area skills stop after lethal reflection");
assert.match(ui,/const dealt=Math\.min\(target\.hp,damage\),hp=Math\.max\(0,target\.hp-damage\);[\s\S]*?target\.hp=result\.hp;/,"enemy HP is clamped at zero and cannot be revived by damage handling");
assert.match(ui,/applyTargetDamage\(enemy,burn,"fire"(?:,\{fx:"dot-fire"\})?\);(?:if\(!battle\)return;)?enemy\.burn=0;if\(c\.run\.playerHp<=0\)\{endFromDamage\(\);return;\}/,'lethal burn retaliation ends the run immediately');
assert.match(ui,/applyTargetDamage\(target,dot\.damage,"dark"\);(?:if\(!battle\)return;)?dot\.ticks--;if\(c\.run\.playerHp<=0\)\{endFromDamage\(\);return;\}/,'lethal dark DoT retaliation ends the run immediately');
assert.match(ui,/battle\.isPlayerTurn=false;clearPendingTurnTimer\(\);battle\.busy=false;battle\.actionDamageLedger=\{\};battle\.actionIsPrimaryHit=false;battle\.actionIsSkill=false;[\s\S]*?const burnTargets=/,'end-turn status ticks start a fresh damage action and cannot trigger card procs');
assert.ok(ui.includes('battle.poisonStacks=Math.max(0,poisonStacks-1);battle.playerBleed=Math.max(0,bleedStacks-1);'),'poison and bleed each consume one stack after the combined end-turn tick');
assert.match(ui,/battle\.dots\.push\(\{targetIndex:Number\(target\.index\),damage:dotDamage,ticks\}\)/,"new enemy DOTs persist the exact selected enemy index for isolated ticking and cleansing");
assert.match(ui,/Number\(x\.index\)===Number\(dot\.targetIndex\)/,'enemy DOTs tick only on the enemy they were applied to');
assert.match(ui,/findIndex\(dot=>Number\(dot\?\.targetIndex\)===Number\(enemy\.index\)\)/,'tank cleanse removes only its own DOT');
assert.doesNotMatch(ui,/battle\.enemy\.pendingCleanseDebuff=true;battle\.enemy\.debuffKind="debuff"/,'a non-DOT damage-reduction debuff cannot make a tank remove an unrelated DOT');

assert.match(ui,/nextAttackBonus=Math\.max\(0,Number\(state\.nextAttackDamageBonus\)\|\|0\)/,'next-attack damage bonus is applied in raw card damage');
assert.match(ui,/const defeatedByArea=unrecordedDefeatedEnemies\(c\);if\(defeatedByArea\.length\)killed=true/,'area damage collects every defeated enemy for the shared finish queue');
assert.match(ui,/function rebuildTreeCache\(character\)/,'talent tree effects have a precomputed cache');
assert.match(ui,/const treeCache=rebuildTreeCache\(c\)/,'card resolution rebuilds the talent cache once before using it');
assert.match(ui,/dragonkin_fire_dragon_core:\{[^\n]*description:"9 огненного урона",effects:\{"damage":9,"damageType":"fire"\}/,'Dragonkin fire card localizes the actual 9 fire damage');
assert.match(ui,/dragonkin_ice_dragon_edge:\{[^\n]*description:"8 ледяного урона · Слабость 2",effects:\{"damage":8,"damageType":"ice","weak":2\}/,'Dragonkin ice card localizes 8 ice damage and 2 Weak');
assert.ok(ui.includes("assets/arenas/vault-01.webp")&&!ui.includes("assets/Fon/"),"new combat backgrounds replace the retired set");


const expeditionFinish=ui.slice(ui.indexOf('function finishCurrentEnemy(){'),ui.indexOf('function reconcileBattleCompletion(){'));
const intermediateEncounter=expeditionFinish.slice(expeditionFinish.indexOf('if(last?.encounterComplete&&!last.stageComplete){'),expeditionFinish.indexOf('if(last?.stageComplete){'));
assert.ok(intermediateEncounter.includes('resolveBattleObjective(c,Number(battle.stage)||0)'), 'optional objectives resolve when an intermediate expedition encounter ends');
assert.ok(intermediateEncounter.indexOf('resolveBattleObjective(')<intermediateEncounter.indexOf('battle=null'), 'intermediate objective is evaluated before the battle state is discarded');
assert.ok(intermediateEncounter.includes('pumpRewardFlow(c)')&&ui.includes('if(c.run?.bonusReward?.choices?.length){showBonusRewardOverlay();return true;}'), 'successful intermediate objectives present their reward choice on the route map');

const combatBalance=JSON.parse(fs.readFileSync(path.join(root,'configs/balance/combat.json'),'utf8'));
assert.equal(combatBalance.turn_based.player_hp_multiplier,0.85,'card combat has a survivable HP baseline');
assert.deepEqual(combatBalance.turn_based.status_damage,{
  poison_per_stack_max_hp_fraction:0.015,
  bleed_per_stack_max_hp_fraction:0.01,
  combined_max_hp_fraction:0.075,
  poison_max_stacks:4,
  bleed_max_stacks:3
},'poison and bleed damage and stack growth are bounded together');
assert.ok(ui.includes('battle.poisonStacks=Math.min(poisonStackCap,Math.max(0,Number(battle.poisonStacks)||0)+1);'),'poison cannot accumulate beyond the configured stack cap');
assert.ok(ui.includes('battle.playerBleed=Math.min(bleedStackCap,Math.max(0,Number(battle.playerBleed)||0)+1);'),'bleed cannot accumulate beyond the configured stack cap');
assert.equal(JSON.parse(fs.readFileSync(path.join(root,'configs/balance/classes.json'),'utf8')).branch_stat_bonuses['shaman.nature'].damage_multiplier,1.25,'underperforming nature specialization receives a targeted damage increase');
assert.ok(ui.includes('const pending=Array.isArray(c.run?.pendingRelicChoices)?c.run.pendingRelicChoices:[];')&&ui.includes('const relicChoiceIds=pending.map(choice=>typeof choice==="string"?choice:choice?.id).filter(Boolean);'),'balance QA claims only engine-authorized boss relic choices');
assert.ok(ui.includes('pendingRelicChoices:(c.run?.pendingRelicChoices||[]).slice(),'),'balance QA exposes pending boss relic IDs for deterministic diagnostics');
assert.ok(ui.includes('document.querySelector(".tb-relic-reward-overlay")?.remove();save();render();'),'balance QA closes the relic modal after claiming a boss reward');
const balancePilot=fs.readFileSync(path.join(root,'tests/towerbound-card-balance.cjs'),'utf8');
assert.ok(balancePilot.includes('Number(e.damagePerPoison)||0')&&balancePilot.includes('Number(e.damagePerBleed)||0')&&balancePilot.includes('Number(e.damageMissingHp)||0'),'balance pilot values conditional poison, bleed and missing-health damage at the same time as the game');

assert.ok(ui.includes('engine.playerStatusDamage(c,battle.stage,poisonStacks,bleedStacks)'),'player poison and bleed share a combined per-turn damage cap');
const hitStart=ui.indexOf('function applyEnemyHit(attacker,raw){');
const hitEnd=ui.indexOf('function ',hitStart+30);
const hitRuntime=ui.slice(hitStart,hitEnd);
assert.ok(hitRuntime.includes('mitigatedStrike(c,attacker,raw,counterDamageMultiplier,engine.getCombatStats(c))'),'enemy hits use shared mitigation with current stats');
const mitigationSource=ui.slice(ui.indexOf('function mitigatedStrike('),ui.indexOf('function battlePotionBlockReason('));
const mitigate=require('node:vm').runInNewContext('('+mitigationSource+')',{engine:{mitigationMultiplier:()=>0.8},battle:{stage:1}});
assert.equal(mitigate({}, {},100,1,{damageReduction:.25}),60,'equipment reduction applies after defense');
assert.equal(mitigate({}, {},100,.5,{damageReduction:1}),10,'reduction caps at 75% before counters');
assert.match(ui,/function enemyIntentHits\(target,action\)[\s\S]*?mitigatedStrike\(c,foe,hit,1,engine\.getCombatStats\(c\)\)/,'enemy intent preview and actual enemy hits use the same damage-reduction stat');

assert.ok(!ui.includes('engine.maxHp(c)*.05*stacks')&&!ui.includes('engine.maxHp(c)*.03*battle.playerBleed'),'old over-scaled status tick formulas are removed');

console.log('Deep combat regression passed: boss phases, turn restoration, statuses, card rollback, damage previews and expedition objective rewards.');
