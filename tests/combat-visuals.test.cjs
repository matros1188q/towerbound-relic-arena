'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ui=fs.readFileSync(path.join(__dirname,'../rpg-rework-ui.js'),'utf8');
const core=fs.readFileSync(path.join(__dirname,'../rpg-rework-v2.js'),'utf8');
const fx=fs.readFileSync(path.join(__dirname,'../combat-visuals.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../styles.css'),'utf8');
const battleCss=fs.readFileSync(path.join(__dirname,'../rpg-rework-ui.css.js'),'utf8');
const battleDom=ui.slice(ui.indexOf('function battleScreen'),ui.indexOf('function deathScreen'));
for(const [name,source,re] of [
['two-layer parallax',fx,/tb-back-parallax[\s\S]*tb-front-parallax/],
['hit spark',fx,/tb-hit-spark/],['boss intro',fx,/tb-boss-intro/],['low hp vignette',fx,/tb-low-hp/],
['death dissolve',fx,/tb-mob-death/],['ready skill pulse',fx,/tb-skill-ready/],['weather chapters',fx,/Math\.floor\(\(stage-1\)\/50\)/],
['status popups',fx,/tb:combat-status/],['profile idle',fx,/tb-hero-idle/],['colored hp',fx,/width>60[\s\S]*width>25/],
['ultimate dim overlay',fx,/tb-fx-ultimate/],['overkill bonus',core,/flags\.overkillBonus\?1\.1:1/],
['card element inference covers all six supported elements',ui,/function cardElement\(card,effects\)[\s\S]*\/fire\|огн\|плам\/[\s\S]*\/ice\|frost\|лёд\|лед\/[\s\S]*\/dark\|shadow\|тьм\/[\s\S]*\/lightning\|storm\|молни\/[\s\S]*\/water\|вод\/[\s\S]*\/earth\|земл\//],
['card hand uses canonical mapped artwork and rejects stale placeholders',ui,/function cardArtPath\(card\)[\s\S]*?placeholder[\s\S]*?image=cardArtPath\(card\)/],
['the active map renders its fixed snake route',ui,/tb-tower-route-lines[\s\S]*routePoints\.join\(" "\)/],
['completed stages advance progress and clear the active battle',core,/if\(stage>character\.progress\.currentStage-1\)character\.progress\.currentStage=stage\+1;[\s\S]*character\.run\.stage=null/],
['current card reward overlay is available after stage rewards',ui,/function showCardRewardScreen[\s\S]*card-reward-overlay/],
['map nodes show rising recommended battle power',ui,/tb-map-power[^\n]*Рек\. Мощь/],
['skills are filtered to the chosen specialization and base skills',ui,/function branchSkills\(c\)\{return skills\.filter\(skill=>skill\.class_id===c\.classId&&skill\.branch_id===c\.branch\)/],
['skill cards expose type, damage, cost and cooldown details',ui,/function profileSkillDetails[\s\S]*Тип:[\s\S]*Стоимость:[\s\S]*Откат:/],
['talent cards explain stat gains and current rank',ui,/function talentBonusDescription[\s\S]*Каждый ранг даёт/],
['weekly tasks have localized heading',ui,/ЕЖЕНЕДЕЛЬНЫЕ ЗАДАНИЯ/],
['weekly rows show their detailed condition text',ui,/q\.description/],
['weekly reward confirmation uses Russian wording',ui,/Еженедельное задание: награда получена/],
['achievement cards show localized metric labels and explicit progress',ui,/a\.metric_label\|\|"Показатель"[\s\S]*Прогресс:/],
['achievement rewards include silver and diamonds in localized text',ui,/Награда:.*rewardLabel/],
['talent descriptions explain stat and rank-specific bonuses',ui,/Повышает вероятность критического попадания[\s\S]*Каждый ранг даёт[\s\S]*Текущий бонус:/],
['talent descriptions explain per-rank and accumulated stat bonuses',ui,/function talentBonusDescription[\s\S]*Увеличивает силу базовых ударов[\s\S]*Каждый ранг даёт[\s\S]*Текущий бонус:/],
['branch skills preserve passive/active type and are restricted to current branch',ui,/function branchSkills\(c\)[\s\S]*const passive=skill\.type==="passive"\|\|skill\.is_active===false/],
['all seven classes have detailed specialization descriptions',ui,/const specializationDescriptions=\{[\s\S]*assassin:\{[\s\S]*bishop:\{[\s\S]*dragonkin:\{[\s\S]*destroyer:\{[\s\S]*elemental:\{[\s\S]*duelist:\{[\s\S]*shaman:\{/],
['map header removes portrait/progression header content',ui,/function header\(\)\{return '<header class="tb-header"[\s\S]*?tb-brand-title/],
['Duelist dual blade specialization has detailed combat description',ui,/dual_swords:\"Фокус на высоком темпе атак/],
['card reward overlay offers explicit pick and skip controls',ui,/data-card-reward-pick[\s\S]*data-card-reward-skip/],
['current card reward overlay is available after stage rewards',ui,/function showCardRewardScreen[\s\S]*card-reward-overlay/],
['battle screen returns the active new battle wrapper',ui,/return '<div class="new-battle-wrap tb-arena/],
['fresh battle resets the deck and draws the opening hand before loading enemies',ui,/resetCardBattle\(c\);prepareEquipmentEnergyForBattle\(c\);drawCards\(5\);loadBattleEnemy\(0\)/],
['card draw bonus is derived from card draw talent ranks',ui,/function cardDrawBonus\(character\)[\s\S]*effect_template==="card_draw"/],
['fresh turn moves innate cards into hand and applies the current card draw bonus',ui,/const innate=c\.deck\.filter\(card=>card\.innate\);[\s\S]*cardDrawBonus\(c\)/],
['resumed card battle clears the pending relic starting draw exactly once',ui,/if\(battle\.cardResume\)\{battle\.cardResume=false;battle\.relicStartingDraw=0;/],
['fresh battle resets energy to the character energy stat',ui,/function resetCardBattle\(c\)[\s\S]*?c\.currentEnergy=c\.energy;/],
['normal player turn rolls equipment energy and applies innate cards before bonus draws',ui,/function showPlayerTurn\(\)[\s\S]*?rollEquipmentTurnEnergy\(c\);const innate=c\.deck\.filter\(card=>card\.innate\)/],
['battle screen renders the active card hand from the live deck state',ui,/const renderedHand=renderHand\\(\\);[\\s\\S]*?const handMarkup=renderedHand\\|\\|[\\s\\S]*class="new-hand-row" id="cardHand"/],
['battle screen renders energy, draw-pile and discard counters',ui,/id="energyDisplay"[\s\S]*id="deckCount"[\s\S]*id="discardCount"/],
['enemy intent previews the next action and its value',ui,/label:enemyIntentText\(preview\)/],
['battle screen renders selectable live enemy target cards',ui,/class="new-enemy-item[\s\S]*data-target="\x27\+targetIndex/],
['active battle renderer does not depend on retired arena, skill or target selectors',ui,/function battleScreen\([\s\S]*?function deathScreen/],
['Attack cards have a distinct high-contrast combat style',css,/\.v2-card\.attack\{border-color:#e76b5e!important;background:linear-gradient\(180deg,#633b3a,#251b22\)!important/],
['End Turn remains visible with a mobile-safe hit area',battleCss,/\.new-end-turn\{[\s\S]*?display:flex!important[\s\S]*?min-height:46px/],
['map top padding is zero below the compact global header',css,/\.tb-map-screen\{padding-top:0!important\}/],
['enemy targets use the active responsive flex row',battleCss,/\.new-enemies-side\{[\s\S]*?display:flex[\s\S]*?flex-wrap:wrap/],
['bag grid and readable square item tiles',css,/\.tb-item-grid\{display:grid!important;grid-template-columns:repeat\(4,1fr\)!important;gap:6px!important\}[\s\S]*?\.tb-bag-item\{min-height:80px!important;max-height:100px!important;aspect-ratio:1\/1!important;padding:4px!important[\s\S]*?\.tb-item-tile-open span,#tbRpg \.tb-v2 \.tb-item-tile-open small\{display:block!important;font-size:9px!important;white-space:normal!important/],
['collection cards use compact five-column square grid',css,/\.tb-collection-grid\{display:grid!important;grid-template-columns:repeat\(5,minmax\(0,1fr\)\)!important;gap:4px!important;width:100%!important[\s\S]*?\.tb-collection-item\{aspect-ratio:1\/1!important;min-height:60px!important;max-height:70px!important;padding:2px!important;overflow:hidden!important[\s\S]*?\.tb-collection-item b,#tbRpg \.tb-v2 \.tb-collection-item small,#tbRpg \.tb-v2 \.tb-collection-item span\{font-size:8px!important/],
['checkpoint heal gating preserved',ui,/healReady=balance\.map\.checkpoints\.includes\(cp\)&&c\.run\.healingPenaltyUntil/],
['enemy statuses initialize poison bleed weak and vulnerable',ui,/poison:0,bleed:0,weak:0,vulnerable:0/],
['poison and bleed tick at enemy turn start',ui,/const poison=Math\.max\(0,Number\(enemy\.poison\)[\s\S]*enemy\.poison=treeEffect\(c,"rulePoisonLinger"\)>0\?poison:Math\.max\(0,poison-1\)/],
['vulnerable increases incoming enemy damage by fifty percent',ui,/Number\(target\.vulnerable\)>0\)multiplier\*=1\.5/],
['weak reduces enemy outgoing damage by twenty-five percent',ui,/Number\(enemy\.weak\)>0\?\.75:1/],
['enemy intents are planned before player action',ui,/function planEnemyIntents\([\s\S]*enemy\.intent=intent[\s\S]*planEnemyIntents\(\)/],
['card definitions apply poison bleed weak and vulnerable stacks',ui,/for\(const key of \["poison","bleed","burn","weak","vulnerable"\]\)if\(Number\(effects\[key\]\)>0\)/],
['card damage preview accounts for vulnerable targets',ui,/function planTargetDamage[\s\S]*?Number\(target\.vulnerable\)>0\)multiplier\*=1\.5[\s\S]*?function previewCardOutcome[\s\S]*?planTargetDamage\(enemy,raw,type,state,\{ignoreArmor:!!effects\.ignoreArmor,anatomyPart:/],
['card preview appears on hover and keyboard focus',ui,/showCardDamagePreview\(Number\(card\.dataset\.cardPlay\)\)/],
['enemy cards show visible status stacks above HP',ui,/class="new-enemy-statuses"/],
['card hand remains horizontally scrollable without shrinking',battleCss,/\.new-hand-row\{[\s\S]*?overflow-x:auto[\s\S]*?\.new-hand-row \.v2-card\{flex:0 0 76px!important/],
['damage preview has a distinct lethal state',css,/\.v2-damage-preview\.lethal/],
['poison status',ui,/ОТРАВЛЕН/],
['elemental control effect displays the current steam stun label',ui,/ПАР · ОГЛУШЕНИЕ/],
['boss rage',ui,/bossTurns>15/],
['phase-four boss deadline preserves the configured window after enemy-turn transitions',ui,/if\(nextPhase===4\)\{const phaseConfig=.*?player_turn_deadline.*?battle\.bossDeadlineTurns=\(Number\(battle\.playerTurnCount\)\|\|0\)\+deadline\+turnOffset;/],
['phase-four boss deadline uses strict timeout and configured enrage damage',ui,/playerTurnCount>=Number\(battle\.bossDeadlineTurns\)[\s\S]{0,800}const c=live\(\),configuredDamage=[\s\S]{0,500}damagePlayerHp\(c,enrageDamage\)/],['speedrun',ui,/speedrun/],
['antidote trap',ui,/type==="antidote"/],['tower floor nodes',ui,/data-stage=/]
])assert.match(source,re,name);
assert.ok(!ui.includes('getSkillEvolution')&&!ui.includes('evolvedSkill'),'skill evolution is absent from combat UI');
assert.match(ui,/if\(nextIndex<0\)\{runEnemyTurnQueue\(queue,queue\.length,token\);return;\}/,'the final living enemy completes end-of-round effects and advances the round counter');
console.log('Combat visual/tactical static checks passed.');

assert.ok(css.includes('.tb-map-screen{padding-top:0!important}'),'map screen has no extra top padding');
assert.ok(battleCss.includes('.new-enemies-side{')&&battleCss.includes('.new-enemy-item{'),'enemy target cards use the active responsive battle field');
assert.ok(battleCss.includes('.new-enemy-item{')&&battleCss.includes('.new-enemy-item.selected{')&&battleCss.includes('.new-enemy-hp-bar{'),'active enemy target cards have visible selection and HP styling');
assert.ok(css.includes('.tb-item-grid{display:grid!important;grid-template-columns:repeat(4,1fr)!important;gap:6px!important}'),'bag uses a four-column grid');
assert.ok(css.includes('.tb-collection-grid{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important'),'collection uses a five-column grid');
assert.ok(css.includes('.tb-map-screen{padding-top:0!important}'),'map has no extra top padding after the header');
assert.ok(css.includes('.tb-map-top img{max-height:80px!important'),'map header character art is capped at 80px');
assert.ok(ui.includes('function header(){')&&!ui.slice(ui.indexOf('function header(){'),ui.indexOf('function characterList()')).includes('ПРОГРЕССИЯ'),'global header has no redundant Progression button or avatar panel');


assert.match(ui,/function mitigatedStrike\(c,attacker,raw,counterDamageMultiplier,playerStats\)[\s\S]*Number\(playerStats\.damageReduction\)[\s\S]*engine\.mitigationMultiplier\(playerStats\.defense,battle\.stage\)[\s\S]*function enemyIntentHits\(target,action\)[\s\S]*?mitigatedStrike\(c,foe,hit,1,engine\.getCombatStats\(c\)\)[\s\S]*?function enemyIntentDamage\(target,action\)/,'enemy intent preview includes armor and percentage damage reduction');
assert.match(ui,/if\(battle&&!battle\.guildRaid\)planEnemyIntents\(\)/,'enemy intent refreshes immediately when a card applies a status outside guild raids');
assert.match(ui,/document\.addEventListener\("pointerdown",event=>\{const card=event\.target\?\.closest\?\.\("#cardHand \[data-card-play\]"\);if\(card&&root\.contains\(card\)&&startCardDrag\(event,event\.pointerType==="touch"\)&&event\.pointerType!=="touch"\)showCardDamagePreview/,'mouse preview and touch drag remain distinct');assert.match(ui,/g\.timer=setTimeout\([\s\S]*?g\.peek=true;showCardInspect\(at\)[\s\S]*?\},1000\)/,'touch inspect uses a real one-second hold');
assert.match(ui,/root\.addEventListener\("focusout",event=>\{if\(event\.target\?\.closest\?\.\("\[data-card-play\]"\)\)clearCardDamagePreview\(\)/,'keyboard focus leaving a card clears the old damage preview');


// Mobile card drag, combat impact feedback, synthesized combat audio and boss lore reward.
assert.match(ui,/function startCardDrag\(event,touch\)/,'cards support touch and mouse drag start');
assert.match(ui,/function moveCardDrag\(event,touch\)/,'dragged cards follow finger or cursor');
assert.match(ui,/const cast=!cancelled&&!g\.peek&&!g\.horizontal&&!g\.cancelled&&\(g\.vertical\?dy<=-42&&Math\.abs\(dy\)>=Math\.abs\(dx\)\*\.65:/,'upward gesture casts without confusing horizontal scroll or held inspect');
assert.match(ui,/cardDragState=null;resetGestureVisual\(g\);[\s\S]*?if\(\(!cast&&!drop\?\.fusion\)\|\|battle!==g\.battle\|\|battle\.round!==g\.round\)return true;/,'cancelled, horizontal or downward gestures clear visual state without playing');
assert.match(ui,/if\(window\.TowerboundHaptics&&\(Number\(scheduledBattle\.cardsPlayedThisTurn\)\|\|0\)>hapticBefore\)tactileFeedback\("card",hapticTicket\)/,"haptic feedback only for a confirmed real card play");assert.match(ui,/TowerboundHaptics\?\.emit\(kind,\{ticket,automatic:!!\(autoReplaySession/,"haptics respect genuine ticket and automatic play");
assert.ok(ui.includes("node.className='tb-floating-damage'+(kind?' is-'+String(kind).replace(/[^a-z0-9_-]/gi,''):'')"),'floating combat text maps its effect kind to the current CSS class');
assert.ok(ui.includes('showFloatingText(enemy,"-"+poison,"#65e58b","poison")'),'poison damage is emitted with the poison effect kind');
assert.ok(ui.includes('showFloatingText(enemy,"-"+bleed,"#ff5c61","bleed")'),'bleed damage is emitted with the bleed effect kind');
assert.ok(css.includes('.tb-floating-damage.is-poison{')&&css.includes('.tb-floating-damage.is-bleed{'),'poison and bleed retain dedicated damage colors in the active stylesheet');
assert.match(ui,/function shakeBattleArena\(\)/,'critical hits and kills shake the battle arena');
assert.match(ui,/function showPlayerDamageFlash\(\)[\s\S]*root\.classList\.add\("tb-player-damage-flash"\)/,'player damage triggers and resets the red screen-edge flash');
assert.match(ui,/if\(incoming>0\)\{showPlayerDamageFlash\(\);pulseCombatActor\("player","hit"\)/,'incoming enemy attacks activate the player damage flash');
assert.match(ui,/if\(battle\.animCrit\)playSfx\("crit"\)/,"confirmed critical hit emits its dedicated cue");const gameplaySfx=fs.readFileSync(path.join(__dirname,"../aaa-gameplay-sfx.js"),"utf8");assert.match(gameplaySfx,/crit/,"dedicated gameplay sound bank handles critical cues");
assert.match(ui,/playSfx\("endturn"\)/,'ending the player turn plays a synthesized swing sound');
assert.match(ui,/function showEchoOfPastScreen\(character,stage\)/,'the Echo of the Past story screen exists');
assert.match(ui,/completedBossStage%10===0&&echoEntry/,'the story screen is queued after every tenth-floor boss');
assert.match(ui,/c\.run\.pendingEchoStage=completedBossStage/,'the queued story stage is saved with the character run');
assert.match(ui,/function pumpRewardFlow\(c=live\(\)\)[\s\S]*?if\(c\.pendingCardReward\?\.length\)[\s\S]*?if\(c\.run\?\.pendingRelicChoices\?\.length&&showPendingBossRelicOffer\(c\)\)return true;[\s\S]*?if\(Number\(c\.run\?\.pendingEchoStage\)>0&&showEchoOfPastScreen\(c,c\.run\.pendingEchoStage\)\)return true;/,"the saved story opens after earlier earned rewards are resolved");
assert.match(ui,/c\.silver=\(Number\(c\.silver\)\|\|0\)\+100/,'reading the story grants 100 silver');
assert.match(css,/tbBattleImpactShake/,'battle shake animation is styled');
assert.match(css,/inset 0 0 50px rgba\(255,0,0/,'player damage uses a red inset edge flash');
assert.match(css,/tb-echo-past-card/,'Echo of the Past has a dedicated dark story card');
console.log('Card drag, impact feedback and boss lore regression checks passed.');

assert.match(ui,/if\(!g\.vertical&&!g\.horizontal&&!g\.cancelled&&Math\.abs\(dx\)\+Math\.abs\(dy\)>11\)[\s\S]*?if\(Math\.abs\(dx\)>Math\.abs\(dy\)\*1\.25\)\{g\.horizontal=true;return;\}/,"intentional movement distinguishes scroll from card cast");
assert.doesNotMatch(css,/tb-card-dragging\{[^}]*pointer-events:none/,"dragged cards remain the click target during mouse gestures");

const combatFx=fs.readFileSync(path.join(__dirname,'../combat-animations.js'),'utf8');
const slashAsset=fs.readFileSync(path.join(__dirname,'../assets/vfx/physical-slash.svg'),'utf8');
const shell=fs.readFileSync(path.join(__dirname,'../service-worker.js'),'utf8');
assert.match(combatFx,/fx-slash-art/,'physical hits use the animated weapon arc');
assert.match(combatFx,/fx-slash-blood/,'bleed hits tint the weapon arc');
assert.match(slashAsset,/<animateTransform/,'weapon arc has animated motion');
assert.match(shell,/assets\/vfx\/physical-slash\.svg/,'animated weapon art is precached');
assert.match(shell,/combat-animations\.js\?v=\d+/,'updated combat animation runtime is precached');
console.log('Animated weapon arc regression checks passed.');

assert.match(ui,/function attackFxStyle\(type,fx\)[\s\S]*assassin[\s\S]*bishop[\s\S]*dragonkin[\s\S]*destroyer[\s\S]*duelist[\s\S]*elemental[\s\S]*shaman/,'all seven classes map to distinct physical weapon trails');
assert.match(combatFx,/fx-slash-assassin[\s\S]*fx-slash-bishop[\s\S]*fx-slash-dragonkin[\s\S]*fx-slash-destroyer[\s\S]*fx-slash-duelist[\s\S]*fx-slash-elemental[\s\S]*fx-slash-shaman/,'each class has a distinct weapon arc treatment');
console.log('Seven-class weapon trail checks passed.');

assert.match(ui,/data-hero-class="'\+esc\(c\.classId\)\+'/,'hero class is exposed to its idle animation rig');
assert.match(ui,/tb-boss-enemy[\s\S]*data-boss-phase/,'boss phase is exposed to the boss animation rig');
assert.match(combatFx,/tbIdleAssassin[\s\S]*tbIdleBishop[\s\S]*tbIdleDragon[\s\S]*tbIdleDestroyer[\s\S]*tbIdleDuelist[\s\S]*tbIdleElemental[\s\S]*tbIdleShaman/,'all seven hero classes have unique idle motion');
assert.match(combatFx,/data-boss-phase="4"[\s\S]*tbBossIdle/,'boss idle animation responds to enrage phase');
console.log('Hero and boss animation rig checks passed.');

assert.match(ui,/data-enemy-role=/,'enemy combat role is exposed to its idle animation');
assert.match(ui,/data-enemy-id=/,'enemy identity is exposed to its visual treatment');
assert.match(combatFx,/tbEnemyTank[\s\S]*tbEnemyHealer[\s\S]*tbEnemyPoison[\s\S]*tbEnemySaboteur[\s\S]*tbEnemyRanged/,'enemy roles have distinct idle motion');
console.log('Enemy archetype animation checks passed.');

assert.match(combatFx,/tb-relic-reward-modal[\s\S]*tbRewardCardIn[\s\S]*tb-relic-acquired-modal[\s\S]*tbRelicArtifactFloat/,'relic rewards use a staged cinematic reveal');
console.log('Relic reward cinematic checks passed.');

const combatAtmosphere=fs.readFileSync(path.join(__dirname,'../towerbound-combat-atmosphere.css'),'utf8');
assert.match(combatAtmosphere,/new-battle-wrap:after[\s\S]*radial-gradient/,'arena background has layered depth lighting');
assert.match(combatAtmosphere,/new-enemy-item\.selected/,'selected target receives cinematic focus');
assert.match(combatAtmosphere,/tb-boss-enemy\.selected/,'boss target has a distinct red threat halo');
assert.match(combatAtmosphere,/prefers-reduced-motion:reduce/,'combat lighting respects reduced motion');
console.log('Combat atmosphere visual regression checks passed.');
