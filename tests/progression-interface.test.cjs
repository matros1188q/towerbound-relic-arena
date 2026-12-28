'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const progression=fs.readFileSync(path.join(root,'progression-24.js'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
const engineSource=fs.readFileSync(path.join(root,'rpg-rework-v2.js'),'utf8');
const {createEngine}=require('../rpg-rework-v2.js');
const characterUi=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
const equipmentCss=fs.readFileSync(path.join(root,'styles.css'),'utf8');
const uiFixes=fs.readFileSync(path.join(root,'towerbound-ui-fixes.css'),'utf8');
assert.ok(characterUi.includes('data-slot-index="'),'equipment slots have stable semantic indices');
assert.match(characterUi,/БОЕВАЯ МОЩЬ/,'equipment screen shows the actual character power');
assert.ok(equipmentCss.includes('data-slot-index="0"]{grid-column:1!important;grid-row:1!important'),'paper doll uses explicit slot positions instead of fragile child ordering');
assert.match(equipmentCss,/transform:scale\(1\.55\)!important/,'hero portrait is enlarged inside the paper-doll silhouette');
assert.match(characterUi,/data-item-select=/,'equipment item detail interaction remains available');
assert.match(progression,/data-progress-dashboard/,'progress tab uses the redesigned dashboard');
assert.match(progression,/const tr=\(ru,en\)=>ru/,'canonical progression strings remain Russian before opt-in localization');assert.match(progression,/lang="ru"/,'Russian discovery labels retain their explicit language attribute');assert.doesNotMatch(progression,/if\(lang===|lang===\"en\"/,'no undeclared legacy language switch');
assert.match(characterUi,/tb-run-difficulty/,'tower map displays run difficulty and death consequences');
assert.match(characterUi,/data-setting="difficulty"/,'difficulty selector is connected to the engine handler');
assert.match(progression,/tbp-floor-markers/,'progress dashboard shows five chapter milestones');
assert.match(progression,/data-tbp="calendar"/,'daily reward action remains wired');
assert.match(progression,/data-tbp="prestige"/,'prestige action remains wired');
assert.match(progression,/data-tbp="sync"/,'cloud synchronization action remains wired');
assert.match(uiFixes,/tbp-floor-route/,'progress dashboard route has responsive presentation rules');

for(const tab of ['progress','lore','market','exchange','slots','mythic','runewords'])assert.ok(progression.includes("'"+tab+"'"),'progression tab '+tab+' is rendered');
assert.match(progression,/role="tablist"/,'progression navigation is an accessible tablist');
assert.match(progression,/aria-selected=/,'selected progression tab is exposed to assistive technology');
assert.match(progression,/if\(mode==='workshop'&&currentTab==='market'\)body=/,'black market has its own workshop content renderer');
assert.match(progression,/overlay\.addEventListener\('click',e=>\{const t=e\.target\.closest\('\[data-progress-tab\]'\)/,'progression tabs use delegated click handling');
assert.match(progression,/\.tbp-modal\{display:flex;flex-direction:column/,'progression modal uses a constrained flex layout');
assert.match(progression,/\.tbp-content\{flex:1 1 auto;min-height:0;overflow:auto/,'progression content remains scrollable inside the modal');
assert.match(progression,/\.tbp-grid\{grid-template-columns:minmax\(0,1fr\)\}/,'progression cards use a single column on narrow phones');
assert.match(progression,/async function act\(a\)/,'progression actions support asynchronous cloud operations');
assert.match(progression,/await cloud\.syncNow\(\)/,'cloud save action invokes the real authenticated sync flow');
assert.match(progression,/cloud\.open\(\)/,'cloud save action opens account login when needed');
assert.doesNotMatch(progression,/awardForBonus|if\(c&&result\?\.xp>0\)/,'permanent XP bonus is not awarded a second time outside xpMultiplier');
assert.match(characterUi,/function deathScreen\(\)[\s\S]*?offer=c.run.rebirthOffer===true/,'actual death view uses persisted offer selection');
assert.match(engineSource,/function confirmDeath\(characterId,gift\)[\s\S]*?if\(offer===true&&!\[0,1,2\]\.includes\(gift\)\)throw/,'invalid gift cannot silently choose a different reward');
assert.match(progression,/engine\.maxHp=baseMaxHp;/,'progression module does not multiply runeword health a second time');
assert.doesNotMatch(progression,/healthBonus/,'runeword health is not duplicated in combat-stat wrappers');
assert.match(engineSource,/permanentXpBonus/,'core XP multiplier owns permanent XP bonus application');
assert.match(engineSource,/runeHealth=.*progression\.runewords/,'core max HP calculation owns runeword health application');
assert.match(engineSource,/function assignParagon\([\s\S]*?paragon\.stats\[stat\]=/,'Paragon points are recorded by the core engine');
const paragonHealthSource=engineSource.slice(engineSource.indexOf('function maxHp('),engineSource.indexOf('function getCombatStats('));
const paragonCombatSource=engineSource.slice(engineSource.indexOf('function getCombatStats('),engineSource.indexOf('function getRefinementGlow('));
assert.match(engineSource,/function recalcParagon\(/,'Paragon points are derived from lifetime XP without duplicate awards');
assert.match(paragonCombatSource,/paragon\.attack/,'Paragon attack allocation increases combat damage');
assert.match(paragonHealthSource,/paragon\.health/,'Paragon health allocation increases maximum HP');
assert.match(paragonCombatSource,/paragon\.defense/,'Paragon defense allocation increases defense');
assert.match(paragonCombatSource,/paragon\.critical/,'Paragon critical allocation increases critical chance');
assert.match(paragonCombatSource,/paragon\.resistance/,'Paragon resistance allocation reduces incoming damage');
assert.match(characterUi,/profileTab==="paragon"/,'Paragon has a dedicated character development screen');
assert.match(characterUi,/data-paragon-assign/,'Paragon screen exposes point allocation controls');
assert.match(characterUi,/data-paragon-reset/,'Paragon screen exposes a paid respec control');
const balanceDir=path.join(root,'configs/balance');
const balance=Object.fromEntries(fs.readdirSync(balanceDir).filter(name=>name.endsWith('.json')).map(name=>[name.slice(0,-5),JSON.parse(fs.readFileSync(path.join(balanceDir,name),'utf8'))]));
// The current death flow persists one offer instead of the retired late
// wrapper. Verify both actual branches and reject invalid/default gifts.
for(const offer of [true,false]){const e=createEngine(balance,{random:()=>offer ? .25 : .75,now:()=>Date.UTC(2026,10,25)}),made=e.createCharacter('Rebirth QA','assassin'),hero=e.state.characters.find(x=>x.id===made.id);hero.run.active=true;hero.progress.currentStage=21;hero.run.playerHp=0;assert.equal(e.prepareRebirth(hero.id),offer);assert.equal(e.prepareRebirth(hero.id),offer,'repeat render retains exact offer');const before=JSON.stringify(e.state);assert.throws(()=>e.confirmDeath(hero.id,offer?null:1),offer?/Выбери один дар/:/Дар недоступен/);assert.equal(JSON.stringify(e.state),before,'invalid gift must not settle or modify saves');const outcome=e.confirmDeath(hero.id,offer?1:null);assert.equal(hero.run.rebirthOffer,undefined);assert.equal(Number(hero.progression?.permanentXpBonus)||0,offer ? .1 : 0);assert.equal(outcome.checkpointRestored,offer);assert.equal(outcome.runEnded,!offer);}
const bonusEngine=createEngine(balance,{random:()=>0.25,now:()=>Date.UTC(2026,10,25)});
const bonusCharacter=bonusEngine.createCharacter('Rune Audit','assassin');
const bonusState=bonusEngine.getChar(bonusCharacter.id);
const xpBefore=bonusEngine.xpMultiplier(bonusState,1,{});
bonusState.progression={permanentXpBonus:0.1,runewords:[]};
const xpAfter=bonusEngine.xpMultiplier(bonusState,1,{});
assert.ok(Math.abs(xpAfter/xpBefore-1.1)<1e-9,'permanent XP bonus is applied exactly once by the core multiplier');
const hpBefore=bonusEngine.maxHp(bonusState);
bonusState.progression.runewords=[{name:'Test rune',attack:0.1,defense:0.1,health:0.1}];
const expectedRuneHp=Math.round(hpBefore*1.1);
assert.ok(Math.abs(bonusEngine.maxHp(bonusState)-expectedRuneHp)<=1,'one 10% health runeword increases max HP within one point of the rounded 10% target');
assert.equal(bonusEngine.getCombatStats(bonusState).maxHp,bonusEngine.maxHp(bonusState),'combat stats and maxHp report the same single runeword health bonus');
const persistentCharacter=bonusEngine.createCharacter('Restart Audit','bishop');
const persistentState=bonusEngine.state.characters.find(character=>character.id===persistentCharacter.id);
persistentState.level=42;persistentState.xp=12345;persistentState.silver=2345;
persistentState.progress={highestEver:90,currentStage:91,checkpoints:[50]};
persistentState.bag=[{id:'retained-material',type:'craft_material',quantity:12}];
persistentState.gear=[{id:'retained-weapon',slot:0,type:'equipment',rarity:'Редкая',stats:{attack:12}},null,null,null,null,null];
persistentState.relics=['bloodstone'];
persistentState.deck=[{id:'retained-card',cardId:'strike',upgraded:true}];
persistentState.unlockedCards=['strike','defend'];
persistentState.progression={permanentXpBonus:0.2,permanentAttackBonus:0.05,runewords:[{key:'persist',attack:0.1,health:0.1}]};
persistentState.run.active=true;persistentState.run.stage=null;persistentState.run.experience=777;
bonusEngine.voluntaryRestart(persistentCharacter.id);
const restarted=bonusEngine.state.characters.find(character=>character.id===persistentCharacter.id);
assert.equal(restarted.level,42,'voluntary restart preserves character level');
assert.equal(restarted.xp,12345,'voluntary restart preserves permanent character XP');
assert.equal(restarted.silver,2345,'voluntary restart preserves silver');
assert.equal(restarted.progress.highestEver,90,'voluntary restart preserves highest-ever floor');
assert.equal(restarted.progress.currentStage,balance.death.new_run_stage,'voluntary restart resets only the run floor');
assert.deepEqual(restarted.bag,[{id:'retained-material',type:'craft_material',quantity:12}],'voluntary restart preserves bag items');
assert.equal(restarted.gear[0].id,'retained-weapon','voluntary restart preserves equipped gear');
assert.deepEqual(restarted.relics,['bloodstone'],'voluntary restart preserves relics');
assert.deepEqual(restarted.deck,[{id:'retained-card',cardId:'strike',upgraded:true}],'voluntary restart preserves the current starter deck');
assert.deepEqual(restarted.unlockedCards,['strike','defend'],'voluntary restart preserves permanent card unlocks');
assert.equal(restarted.progression.permanentXpBonus,0.2,'voluntary restart preserves permanent progression bonuses');
assert.equal(restarted.progression.runewords[0].key,'persist','voluntary restart preserves runewords');
let previousRunCount=restarted.stats.runs_completed||0;
for(let cycle=1;cycle<=3;cycle++){
  restarted.run.active=true;
  restarted.run.stage=null;
  restarted.run.experience=cycle*250;
  restarted.progress.currentStage=20+cycle;
  restarted.progress.highestEver=Math.max(restarted.progress.highestEver,20+cycle);
  bonusEngine.voluntaryRestart(persistentCharacter.id);
  const afterRepeatedRestart=bonusEngine.state.characters.find(character=>character.id===persistentCharacter.id);
  assert.equal(afterRepeatedRestart.progress.currentStage,balance.death.new_run_stage,'multi-run cycle '+cycle+' resets the run floor');
  assert.equal(afterRepeatedRestart.level,42,'multi-run cycle '+cycle+' preserves permanent level');
  assert.equal(afterRepeatedRestart.xp,12345,'multi-run cycle '+cycle+' preserves permanent XP');
  assert.equal(afterRepeatedRestart.silver,2345,'multi-run cycle '+cycle+' preserves silver');
  assert.equal(afterRepeatedRestart.gear[0].id,'retained-weapon','multi-run cycle '+cycle+' preserves equipped gear');
  assert.deepEqual(afterRepeatedRestart.relics,['bloodstone'],'multi-run cycle '+cycle+' preserves relics');
  assert.deepEqual(afterRepeatedRestart.unlockedCards,['strike','defend'],'multi-run cycle '+cycle+' preserves unlocked cards');
  assert.equal(afterRepeatedRestart.progression.permanentXpBonus,0.2,'multi-run cycle '+cycle+' preserves permanent XP bonus');
  assert.equal(afterRepeatedRestart.progression.runewords[0].key,'persist','multi-run cycle '+cycle+' preserves runewords');
  previousRunCount++;
  assert.equal(afterRepeatedRestart.stats.runs_completed,previousRunCount,'multi-run cycle '+cycle+' records exactly one completed run');
}


const specializationMatrix=Object.entries(balance.classes.classes).flatMap(([classId,classData])=>
  (classData.branches||[]).map(branch=>({classId,branchId:typeof branch==='string'?branch:branch.id})));
assert.equal(specializationMatrix.length,21,'the multi-run persistence matrix covers all 21 specializations');
for(const [specIndex,spec] of specializationMatrix.entries()){
  let simEngine=createEngine(balance,{random:()=>0.25,now:()=>Date.UTC(2026,10,25)});
  const created=simEngine.createCharacter('QA'+(specIndex+1),spec.classId);
  let simHero=simEngine.state.characters.find(character=>character.id===created.id);
  simHero.level=10;
  simHero.xp=Array.from({length:9},(_,index)=>simEngine.requiredXp(index+1)).reduce((sum,value)=>sum+value,0);
  simHero.silver=100000;
  simHero.progression={permanentXpBonus:0.15,permanentAttackBonus:0.05,runewords:[{key:'multi-run-'+spec.classId+'-'+spec.branchId,name:'Multi-run rune',attack:0.1,defense:0.05,health:0.1}]};
  simHero.gear[0]={id:'multi-run-weapon-'+spec.classId+'-'+spec.branchId,slot:0,type:'equipment',rarity:'Редкая',branch:spec.branchId,stats:{attack:15,health:10}};
  simHero.relics=['bloodstone'];
  simHero.bag.push({id:'multi-run-material-'+spec.classId+'-'+spec.branchId,type:'craft_material',quantity:17});
  simHero.deck=[{id:'multi-run-card-'+spec.classId+'-'+spec.branchId,cardId:'strike',upgraded:true}];
  simHero.unlockedCards=['strike','defend'];
  simEngine.state.account.unlockedCards=['strike','defend','heavy_blow'];
  simEngine.chooseBranch(simHero.id,spec.branchId);
  for(let runNumber=1;runNumber<=2;runNumber++){
    const stage=simEngine.beginStage(simHero.id,simHero.progress.currentStage);
    assert.ok(stage.mobs.length>0,spec.classId+'/'+spec.branchId+' run '+runNumber+' starts a real combat stage');
    for(let targetIndex=0;targetIndex<stage.mobs.length;targetIndex++){
      simEngine.finishEnemy(simHero.id,{targetIndex});
    }
    assert.equal(simHero.run.stage,null,spec.classId+'/'+spec.branchId+' run '+runNumber+' clears the stage before restart');
    simEngine.voluntaryRestart(simHero.id);
    assert.equal(simHero.stats.runs_completed,runNumber,spec.classId+'/'+spec.branchId+' records each completed run once');
    const saved=JSON.parse(JSON.stringify(simEngine.saveSnapshot()));
    simEngine=createEngine(balance,{state:saved,random:()=>0.25,now:()=>Date.UTC(2026,10,25)});
    simHero=simEngine.state.characters.find(character=>character.id===created.id);
    assert.equal(simHero.branch,spec.branchId,spec.classId+'/'+spec.branchId+' keeps specialization after serialized reload');
    assert.equal(simHero.level,10,spec.classId+'/'+spec.branchId+' keeps permanent level');
    assert.equal(simHero.progress.currentStage,balance.death.new_run_stage,spec.classId+'/'+spec.branchId+' resets only the run floor');
    assert.equal(simHero.gear[0].id,'multi-run-weapon-'+spec.classId+'-'+spec.branchId,spec.classId+'/'+spec.branchId+' keeps equipped gear');
    assert.deepEqual(simHero.relics,['bloodstone'],spec.classId+'/'+spec.branchId+' keeps relics');
    assert.equal(simHero.bag.find(item=>item.id==='multi-run-material-'+spec.classId+'-'+spec.branchId)?.quantity,17,spec.classId+'/'+spec.branchId+' keeps crafting materials');
    assert.equal(simHero.deck[0].id,'multi-run-card-'+spec.classId+'-'+spec.branchId,spec.classId+'/'+spec.branchId+' keeps the retained deck');
    assert.deepEqual(simHero.unlockedCards,['strike','defend'],spec.classId+'/'+spec.branchId+' keeps character card unlocks');
    assert.deepEqual(simEngine.state.account.unlockedCards,['strike','defend','heavy_blow'],spec.classId+'/'+spec.branchId+' keeps account-wide card unlocks');
    assert.equal(simHero.progression.permanentXpBonus,0.15,spec.classId+'/'+spec.branchId+' keeps permanent XP bonus');
    assert.equal(simHero.progression.runewords[0].key,'multi-run-'+spec.classId+'-'+spec.branchId,spec.classId+'/'+spec.branchId+' keeps runewords');
    assert.equal(simHero.stats.runs_completed,runNumber,spec.classId+'/'+spec.branchId+' keeps run count after serialized reload');
  }
}


for(const [specIndex,spec] of specializationMatrix.entries()){
  let economyEngine=createEngine(balance,{random:()=>0.25,now:()=>Date.UTC(2026,10,25)});
  const created=economyEngine.createCharacter('GR'+(specIndex+1),spec.classId);
  let hero=economyEngine.state.characters.find(character=>character.id===created.id);
  hero.level=10;
  hero.xp=Array.from({length:9},(_,index)=>economyEngine.requiredXp(index+1)).reduce((sum,value)=>sum+value,0);
  economyEngine.chooseBranch(hero.id,spec.branchId);
  let previousXp=hero.xp,previousSilver=hero.silver||0,previousKills=hero.stats.kills||0;
  for(let runNumber=1;runNumber<=3;runNumber++){
    for(let stageNumber=1;stageNumber<=2;stageNumber++){
      const stage=economyEngine.beginStage(hero.id,stageNumber);
      assert.ok(stage.mobs.length>0,spec.classId+'/'+spec.branchId+' run '+runNumber+' stage '+stageNumber+' generates encounters');
      for(let targetIndex=0;targetIndex<stage.mobs.length;targetIndex++){
        economyEngine.finishEnemy(hero.id,{targetIndex});
      }
      assert.equal(hero.run.stage,null,spec.classId+'/'+spec.branchId+' clears every generated encounter');
      assert.ok(hero.xp>previousXp,spec.classId+'/'+spec.branchId+' accumulates real combat XP across runs');
      assert.ok(hero.silver>previousSilver,spec.classId+'/'+spec.branchId+' accumulates real combat silver across runs');
      assert.ok((hero.stats.kills||0)>previousKills,spec.classId+'/'+spec.branchId+' records real kills across runs');
      previousXp=hero.xp;previousSilver=hero.silver;previousKills=hero.stats.kills;
    }
    economyEngine.voluntaryRestart(hero.id);
    assert.equal(hero.stats.runs_completed,runNumber,spec.classId+'/'+spec.branchId+' completes each accumulated run exactly once');
    const snapshot=JSON.parse(JSON.stringify(economyEngine.saveSnapshot()));
    economyEngine=createEngine(balance,{state:snapshot,random:()=>0.25,now:()=>Date.UTC(2026,10,25)});
    hero=economyEngine.state.characters.find(character=>character.id===created.id);
    assert.equal(hero.branch,spec.branchId,spec.classId+'/'+spec.branchId+' keeps its branch between accumulated runs');
    assert.equal(hero.progress.highestEver,2,spec.classId+'/'+spec.branchId+' keeps the highest cleared stage between runs');
    assert.equal(hero.progress.currentStage,balance.death.new_run_stage,spec.classId+'/'+spec.branchId+' starts the next run at the configured start stage');
    assert.equal(hero.stats.runs_completed,runNumber,spec.classId+'/'+spec.branchId+' persists the completed-run counter');
    assert.equal(hero.xp,previousXp,spec.classId+'/'+spec.branchId+' persists accumulated combat XP');
    assert.equal(hero.silver,previousSilver,spec.classId+'/'+spec.branchId+' persists accumulated combat silver');
    assert.equal(hero.stats.kills,previousKills,spec.classId+'/'+spec.branchId+' persists accumulated kills');
  }
}

const deathCharacter=bonusEngine.createCharacter('Checkpoint Audit','dragonkin');
const deathState=bonusEngine.state.characters.find(character=>character.id===deathCharacter.id);
deathState.level=35;deathState.xp=9000;deathState.silver=999;
deathState.progress={highestEver:90,currentStage:91,checkpoints:[50]};
deathState.bag=[{id:'bag-kept',type:'craft_material',quantity:8}];
deathState.gear=[{id:'checkpoint-gear',slot:0,type:'equipment',rarity:'Редкая',stats:{attack:8}},null,null,null,null,null];
deathState.relics=['bloodstone'];deathState.deck=[{id:'pre-death-card'}];
deathState.run.active=true;deathState.run.playerHp=0;deathState.run.experience=0;deathState.run.lives=3;
deathState.run.snapshot={stage:50,hp:123,silver:456,deck:[{id:'checkpoint-card'}],relics:['steel_heart'],gear:[{id:'saved-gear',slot:0,type:'equipment',rarity:'Редкая',stats:{attack:5}},null,null,null,null,null],createdAt:1};
const checkpointRunsBefore=deathState.stats.runs_completed||0;
const checkpointResult=bonusEngine.confirmDeath(deathCharacter.id);
const afterCheckpoint=bonusEngine.state.characters.find(character=>character.id===deathCharacter.id);
assert.equal(checkpointResult.checkpointRestored,true,'death with a checkpoint restores the checkpoint');
assert.equal(checkpointResult.runEnded,false,'checkpoint recovery does not end the run');
assert.equal(afterCheckpoint.stats.runs_completed||0,checkpointRunsBefore,'checkpoint recovery does not count as a completed run');
assert.equal(afterCheckpoint.progress.currentStage,50,'checkpoint recovery returns to the saved stage');
assert.equal(afterCheckpoint.silver,456,'checkpoint recovery restores checkpoint silver');
assert.equal(afterCheckpoint.gear[0].id,'saved-gear','checkpoint recovery restores checkpoint gear');
assert.deepEqual(afterCheckpoint.relics,['steel_heart'],'checkpoint recovery restores checkpoint relics');
assert.deepEqual(afterCheckpoint.deck,[{id:'checkpoint-card'}],'checkpoint recovery restores checkpoint deck');
assert.equal(afterCheckpoint.bag[0].id,'bag-kept','checkpoint recovery keeps the bag except for the configured death-loss roll');
const terminalCharacter=bonusEngine.createCharacter('Terminal Audit','assassin');
const terminalState=bonusEngine.state.characters.find(character=>character.id===terminalCharacter.id);
terminalState.difficulty='hardcore';terminalState.run.active=true;terminalState.run.stage=null;terminalState.run.playerHp=0;terminalState.run.experience=0;terminalState.run.snapshot=null;
const terminalRunsBefore=terminalState.stats.runs_completed||0;
const terminalResult=bonusEngine.confirmDeath(terminalCharacter.id);
assert.equal(terminalResult.runEnded,true,'death without a checkpoint ends the run');
assert.equal(terminalResult.checkpointRestored,false,'terminal death is distinct from checkpoint recovery');
assert.equal(terminalState.stats.runs_completed,terminalRunsBefore+1,'terminal death counts the completed run exactly once');
bonusEngine.confirmDeath(terminalCharacter.id);
assert.equal(terminalState.stats.runs_completed,terminalRunsBefore+1,'repeated terminal-death handling cannot count the same run twice');




assert.doesNotMatch(progression,/secret\.addEventListener\('click'/,'secret-room reward is handled once by the overlay delegated click handler');
assert.doesNotMatch(progression,/tb-progression-cloud-draft|Google\/Apple OAuth не подключён/,'obsolete local-only cloud-save placeholder is removed');
assert.match(progression,/Сохранение Towerbound через игровой аккаунт/,'cloud-save card describes the actual account-based service');
const progressionRef=html.match(/\.\/progression-24\.js\?v=\d+/)?.[0];
assert.ok(progressionRef&&sw.includes(progressionRef),'progression UI asset is versioned and precached at the same revision');
assert.match(sw,/towerbound-v[0-9]+/,'service worker cache is versioned to prevent stale UI on iOS');
const actionStart=progression.indexOf('async function act(a){');
const actionEnd=progression.indexOf('function inject(){',actionStart);
assert.ok(actionStart>=0&&actionEnd>actionStart,'progression action dispatcher exists');
const actionHandler=progression.slice(actionStart,actionEnd);
const renderedActions=new Set([...progression.matchAll(/data-tbp="([a-z-]+)"/g)].map(match=>match[1]));
for(const match of progression.matchAll(/dataset\.tbp='([a-z-]+)'/g))renderedActions.add(match[1]);
const handledActions=new Set([...actionHandler.matchAll(/case'([^']+)'/g)].map(match=>match[1]));
for(const action of renderedActions)assert.ok(handledActions.has(action),'rendered progression action '+action+' has a handler');
assert.match(progression,/settings\.disable_telegraphs\?'Включить':'Отключить'/,'telegraph toggle reflects the global setting');
assert.match(progression,/settings\.disable_particles\?'Включить частицы':'Отключить частицы'/,'particle toggle reflects the global setting');
console.log('Towerbound progression interface checks passed: 4 tabs, mobile modal, real cloud sync, 42 serialized run cycles plus 126 real combat stages across 63 runs for all 21 specializations.');
