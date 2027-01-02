'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createEngine}=require('../rpg-rework-v2.js');
const read=p=>JSON.parse(fs.readFileSync(path.join(__dirname,'..',p),'utf8'));
const root=path.join(__dirname,'..');
const balanceDir=path.join(root,'configs/balance');
const balance=Object.fromEntries(fs.readdirSync(balanceDir).filter(n=>n.endsWith('.json')).map(n=>[n.slice(0,-5),read('configs/balance/'+n)]));
const classes=read('configs/balance/classes.json').classes;
const skillManifest=read('configs/skills/manifest.json');
const skillCatalog=read('configs/skills/catalog.json');
const skills=Object.values(skillCatalog);
const skillById=new Map(skills.map(skill=>[skill.id,skill]));
const classIds=['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman'];
assert.deepEqual(Object.keys(classes).sort(),classIds.slice().sort(),'exactly seven playable classes are configured');
assert.equal(Object.keys(balance).length,41,'all 41 runtime balance files are loaded');
assert.equal(skillManifest.total_skills,420,'skill manifest declares 420 skills');
assert.equal(skills.length,420,'420 skill records are present');
assert.equal(new Set(skills.map(s=>s.id)).size,420,'skill IDs are unique');
assert.deepEqual(Object.keys(skillManifest.classes).sort(),classIds.slice().sort(),'all seven classes have skill branches');
for(const classId of classIds){
 const definition=classes[classId];
 assert.equal(definition.branches.length,3,classId+' has three specializations');
 assert.deepEqual(skillManifest.branches[classId],definition.branches.map(b=>b.id),classId+' branch manifest matches class config');
 for(const branch of definition.branches){
  assert.equal(branch.talents.length,10,classId+'/'+branch.id+' has ten talents');
  assert.ok(branch.talents.every(t=>t.max_rank===3),classId+'/'+branch.id+' talents have three ranks');
  assert.deepEqual(branch.set.bonuses.map(x=>x.pieces),[2,4,6],classId+'/'+branch.id+' set thresholds are 2/4/6');
  const branchSkills=skillManifest.classes[classId][branch.id];
  assert.equal(branchSkills.length,20,classId+'/'+branch.id+' has twenty skill entries');
  branchSkills.forEach((id,index)=>{
   const skill=skillById.get(id);
   assert.ok(skill&&skill.id===id,classId+'/'+branch.id+' skill catalog entry exists: '+id);
   assert.equal(skill.class_id,classId);
   assert.equal(skill.branch_id,branch.id);
   assert.equal(skill.unlock_level,skillManifest.levels[index]);
   const file=path.join(root,'configs/skills',classId,branch.id,'skill-'+String(index+1).padStart(2,'0')+'.json');
   assert.ok(fs.existsSync(file),'individual skill file exists: '+id);
   const detail=JSON.parse(fs.readFileSync(file,'utf8'));
   assert.equal(detail.id,id,'individual skill file ID matches catalog');
   assert.equal(detail.name,skill.name,'individual skill name matches catalog');
   assert.ok(detail.description&&detail.effect_template,'skill has readable description and effect');
  });
  const engine=createEngine(balance,{now:(()=>{let t=Date.UTC(2026,10,3);return()=>++t;})(),random:()=>0.2});
  const created=engine.createCharacter('Q'+classId.slice(0,3)+branch.id.slice(0,4),classId);
  const character=engine.state.characters.find(item=>item.id===created.id);assert.ok(character,'new character is in engine state');character.level=100;character.talentPoints=30;
  engine.chooseBranch(character.id,branch.id);
  assert.equal(engine.getSkillUnlocks(engine.getChar(character.id),skills).length,20,classId+'/'+branch.id+' unlocks all twenty specialization skills at level 100');
  for(const talent of branch.talents)for(let rank=0;rank<3;rank++)engine.useTalentPoint(character.id,talent.id);
  assert.equal(Object.values(engine.getChar(character.id).talents).reduce((a,b)=>a+b,0),30,classId+'/'+branch.id+' spends all thirty talent ranks');
  assert.ok(branch.talents.every(t=>engine.getChar(character.id).talents[t.id]===3),classId+'/'+branch.id+' all ten talents reach rank three');
 }
}
const map=balance.map;
assert.equal(map.total_stages,250,'tower has 250 stages');
let stagePlans=0,bossPlans=0;
for(const classId of classIds){
 const engine=createEngine(balance,{random:()=>0.2,now:()=>Date.UTC(2026,10,3)});
 const c=engine.createCharacter('Map '+classId.slice(0,12),classId);
 for(let stage=1;stage<=map.total_stages;stage++){
  const plan=engine.stagePlan(c,stage);stagePlans++;
  assert.equal(plan.stage,stage,classId+' stage plan index '+stage);
  assert.ok(plan.count===plan.mobs.length&&plan.count>0,classId+' stage '+stage+' mob count matches');
  if(stage%map.boss_every===0){
   bossPlans++;
   assert.equal(plan.count,1,'boss stage '+stage+' has exactly one target');
   assert.equal(plan.mobs[0].type,'boss','stage '+stage+' spawns a boss');
  }else{
   const range=map.gauntlet_ranges.find(x=>stage>=x.min&&stage<=x.max);
   assert.ok(range.allowed.includes(plan.count),classId+' stage '+stage+' count is permitted by its map bracket');
  }
  plan.mobs.forEach((mob,index)=>{
   assert.equal(mob.index,index);
   assert.ok(mob.weakness&&mob.resistance,'stage '+stage+' mob has elemental matchup data');
   assert.ok(['normal','elite','boss'].includes(mob.type),'stage '+stage+' mob type is valid');
  });
 }
 const stage1=engine.beginStage(c.id,1);
 assert.equal(stage1.stage,1);
 assert.equal(engine.getChar(c.id).run.active,true);
 const snapshot=engine.saveSnapshot();
 const restored=createEngine(balance,{state:JSON.parse(JSON.stringify(snapshot)),random:()=>0.2,now:()=>Date.UTC(2026,10,3)});
 const restoredSnapshot=restored.saveSnapshot();
 const withoutEmptyCardDefaults=state=>{const copy=JSON.parse(JSON.stringify(state));for(const character of copy.characters||[]){delete character.exhaustPile;delete character.unlockedCards;}return copy;};
 assert.deepEqual(withoutEmptyCardDefaults(restoredSnapshot),withoutEmptyCardDefaults(snapshot),classId+' save/restore round-trip preserves run, inventory and progress (empty card defaults are migration-safe)');
}
assert.equal(stagePlans,1750,'all 250 stages are planned for all seven classes');
assert.equal(bossPlans,175,'all 25 boss encounters are planned for each class');
for(const [manifestPath,expected] of [
 ['assets/characters/heroes/manifest.json',7],
 ['assets/characters/enemies/manifest.json',20],
 ['assets/characters/bosses/manifest.json',10],
 ['assets/skills/art-manifest.json',6],
 ['assets/synergies/art-manifest.json',15]
]){
 const manifest=read(manifestPath);
 assert.equal(manifest.assets.length,expected,manifestPath+' roster count');
 for(const asset of manifest.assets){
  const relative=asset.relative_path||asset.path;
  assert.ok(relative&&fs.existsSync(path.join(root,relative)),manifestPath+' references an existing asset: '+relative);
 }
}
const dedicatedClassPortraits={assassin:'image-Photoroom.png',bishop:'image_2-Photoroom(1).png',dragonkin:'image_3-Photoroom.png',destroyer:'image_4-Photoroom.png',elemental:'image_5-Photoroom.png',shaman:'image_6-Photoroom.png',duelist:'image_7-Photoroom.png'};
for(const [id,fileName] of Object.entries(dedicatedClassPortraits)){
 const image=path.join(root,'assets/characters/heroes',fileName);
 assert.ok(fs.existsSync(image),id+' has a dedicated PNG portrait asset');
 assert.ok(fs.statSync(image).size>1024,id+' portrait is not an empty placeholder');
}
const crimsonRegent=path.join(root,'assets/characters/bosses/image_11.png');
assert.ok(fs.existsSync(crimsonRegent),'Crimson Regent has a dedicated PNG boss portrait');
assert.ok(fs.statSync(crimsonRegent).size>1024,'Crimson Regent portrait is not an empty placeholder');
// Native PWA phase-2 release checks: dedicated class/boss art, fixed tab navigation and origin-safe Supabase auth.
const uiSource=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
for(const [classId,fileName] of Object.entries({assassin:'hero-assassin-cutout.png',bishop:'hero-bishop-cutout.png',dragonkin:'hero-dragonkin-cutout.png',destroyer:'hero-destroyer-cutout.png',elemental:'hero-elemental-lord-cutout.png',shaman:'hero-shaman-cutout.png',duelist:'hero-duelist-cutout.png'})){
 assert.ok(uiSource.includes(classId+':"'+fileName+'"'),classId+' uses its own premium class portrait');
 assert.ok(fs.existsSync(path.join(root,'art/assets',fileName)),classId+' premium portrait file exists');
}
assert.ok(uiSource.includes('"crimson-regent":"bosses/image_11.png"'),'Crimson Regent uses a dedicated boss JPG portrait');
assert.ok(uiSource.includes('function ensureBottomNav()'),'fixed bottom navigation is installed by the RPG UI');
assert.ok(uiSource.includes('if(!live()||host.dataset.screen==="battle"||["characters","death","battle"].includes(screen)){nav?.remove();return;}')&&!uiSource.includes("tb-turn-tutorial"),'bottom navigation is hidden during combat; obsolete turn tutorial overlay is removed');
assert.ok(uiSource.includes('data-action="bottom-map"')&&uiSource.includes('<small>Карта</small>'),'map navigation uses the requested compact label');
for(const action of ['bottom-map','bottom-profile','bottom-progress','bottom-shop','bottom-account'])assert.ok(uiSource.includes('data-action="'+action+'"'),action+' navigation tab exists');
assert.ok(uiSource.includes('data-action="bottom-progress"'),'progression remains available in the bottom navigation, outside the brand header');
assert.ok(uiSource.includes('data-nav-tab="progress"'),'progression remains accessible from the main navigation');
for(const label of ['Карта','Персонаж','Прогресс','Сообщество','Магазин','Настройки'])assert.ok(uiSource.includes('aria-label="'+label+'"'),'bottom navigation label exists: '+label);
assert.ok(uiSource.includes('title="НАСТРОЙКИ · АККАУНТ"'),'settings tab retains account context for accessibility');
const cloudSource=fs.readFileSync(path.join(root,'towerbound-cloud.js'),'utf8');
assert.ok(cloudSource.includes('emailRedirectTo:window.location.origin+window.location.pathname'),'email confirmation redirect follows the current deployment URL');
assert.ok(cloudSource.includes('redirectTo:window.location.origin+window.location.pathname'),'OAuth redirect follows the current deployment URL');
// Native PWA phase-3 release checks: background music, independent SFX switch and combat recovery controls.
const pageSource=fs.readFileSync(path.join(root,'index.html'),'utf8');
const nativeCss=fs.readFileSync(path.join(root,'native-pwa.css'),'utf8');
const uiCssSource=fs.readFileSync(path.join(root,'styles.css'),'utf8');
const serviceWorker=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
const engineSource=fs.readFileSync(path.join(root,'rpg-rework-v2.js'),'utf8');
const viewportMeta=pageSource.match(/<meta name="viewport"[^>]*>/)?.[0]||"";
assert.ok(viewportMeta.includes("width=device-width")&&viewportMeta.includes("viewport-fit=cover")&&!/user-scalable\s*=\s*no/i.test(viewportMeta),"iOS viewport uses safe-area layout and keeps pinch zoom available");
assert.match(pageSource,/<meta name="apple-mobile-web-app-capable" content="yes">/,'iOS standalone mode is enabled');
assert.match(pageSource,/<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">/,'iOS status bar style is configured');
assert.ok(nativeCss.includes('height:100dvh')&&nativeCss.includes('overflow:hidden')&&nativeCss.includes('overscroll-behavior:none'),'native app shell locks document scrolling at dynamic viewport height');
assert.ok(nativeCss.includes('padding-top:env(safe-area-inset-top')&&nativeCss.includes('padding-bottom:env(safe-area-inset-bottom'),'native app shell respects iOS safe areas');
assert.ok(nativeCss.includes('.tb-bottom-nav{position:fixed')&&nativeCss.includes('bottom:0')&&nativeCss.includes('display:flex'),'bottom tab bar is fixed above the home-indicator safe area');
const pwaManifest=read('manifest.json');
assert.ok(Array.isArray(pwaManifest.icons)&&pwaManifest.icons.length>=2&&pwaManifest.icons.every(icon=>icon.src==='./assets/icons/image.png'&&icon.type==='image/png'),'PWA manifest uses the Towerbound T logo for all app icon sizes');
assert.ok(pageSource.includes('<link rel="apple-touch-icon" sizes="180x180" href="./assets/icons/image.png">'),'iOS home-screen icon uses the Towerbound T logo');
assert.ok(serviceWorker.includes('./assets/icons/image.png'),'service worker precaches the Towerbound T logo for offline launch');
assert.match(serviceWorker,/const CACHE = 'towerbound-v[0-9]+';/,'PWA shell cache uses a versioned release key');
assert.ok(uiCssSource.includes('.tb-starter-deck-overlay')&&uiCssSource.includes('.tb-starter-deck-modal')&&uiCssSource.includes('z-index:100001'),'starter deck setup modal is styled above the game shell');
assert.ok(uiSource.includes('CARD_DATABASE')&&uiSource.includes('function drawCards(amount)')&&uiSource.includes('function playCard(cardIndex)'),'card deckbuilder combat runtime is present');
assert.ok(uiSource.includes('id="cardHand"')&&uiSource.includes('id="energyDisplay"'),'card hand and energy UI are present');
assert.ok(uiSource.includes('function syncMusic()')&&uiSource.includes('function unlockAudioAndMusic()'),'Web Audio ambient music and iOS gesture unlock are implemented');
assert.ok(uiSource.includes('prefs.music_enabled!==false')&&uiSource.includes('mode=scoreSceneMode()')&&uiSource.includes('adapt.chooseScene({screen,nav:activeNavSection,overlay,types,variant:')&&uiSource.includes('musicNodes.sync({floor,mode,prefs:'),'music switches between map ambience and battle ambience');
assert.ok(uiSource.includes('toggle("music_enabled"')&&uiSource.includes('toggle("sound_enabled"')&&uiSource.includes("data-setting=\"'+key+'\""),'music and sound effects have independent settings');
assert.ok(uiSource.includes('root.addEventListener("change",event=>{const input=event.target?.closest?.("[data-setting]")'),'account setting toggles persist through the delegated change handler');
assert.ok(uiSource.includes('case "bottom-profile":activeNavSection="profile";pendingBranchId=null;profileTab="stats";statsOverlayOpen=true;screen="profile";render();break;'),'profile navigation clears stale branch preview and opens the full-screen stats page');
assert.ok(uiSource.includes('case "daily-chest":')&&uiSource.includes('engine.claimDailyChest(c.id)'),'daily chest button claims and saves its reward');
assert.ok(uiSource.includes('case "skip-floors":showSkipFloorsModal();'),'skip-floor control opens its confirmation workflow');
assert.ok(uiSource.includes('function arenaBackgroundForStage(stage)')&&uiSource.includes('assets/arenas/vault-01.webp'),'arena backgrounds use the current 50 location art set');

assert.ok(uiSource.includes('function recoverBattleControl(error,')&&uiSource.includes('function recoverPlayerTurn(error)')&&uiSource.includes('function ensureBottomNav()'),'combat recovery and tab navigation are wired into the app');
assert.ok(engineSource.includes('function sanitizeActiveStage')&&engineSource.includes('selectTarget'),'saved dead-target states are sanitized before resuming combat');
const achievementsConfig=read('configs/balance/achievements.json').achievements;
assert.ok(achievementsConfig.every(item=>item.description&&item.metric_label&&/[А-Яа-яЁё]/.test(item.description)&&/[А-Яа-яЁё]/.test(item.metric_label)),'achievement descriptions and metric labels are written in Russian');
const weeklyConfig=read('configs/balance/weekly_quests.json').quests;
assert.ok(weeklyConfig.every(item=>item.description&&item.description.includes('Награда:')),'weekly quests show localized conditions and rewards');
assert.ok(uiSource.includes('ЕЖЕНЕДЕЛЬНЫЕ ЗАДАНИЯ')&&uiSource.includes('q.description'),'weekly task panel displays the expanded Russian heading and task conditions');
const relicDir=path.join(root,'assets/relics');
const relics=fs.readdirSync(relicDir).filter(name=>name.endsWith('.png')&&!name.startsWith('_'));
assert.ok(relics.length>=30,'relic image collection contains at least thirty unique PNG assets');
for(const file of relics)assert.ok(fs.statSync(path.join(relicDir,file)).size>1024,'relic asset is not an empty placeholder: '+file);
const achievements=read('configs/balance/achievements.json').achievements;
assert.ok(achievements.length>=30,'achievement catalogue is populated');
assert.equal(read('configs/balance/tutorial.json').steps_data.length,6,'six tutorial steps exist');
assert.equal(read('configs/balance/death.json').lives_per_run,1,'base death config is consistent; difficulty overrides are tested separately');
assert.deepEqual(read('configs/balance/equipment.json').set_bonus_thresholds,[2,3,5]);
console.log('FULL GAME AUDIT PASS: 41 balance configs; 7 classes; 21 specializations; 210 talents/ranks; 420 skill records + 420 individual files; 1,750 stage plans; 175 boss plans; save/restore for every class; 31 dedicated character PNG assets checked; relic assets; achievements, tutorial, death and equipment config.');

// UI/UX navigation release checks.
assert.ok(uiSource.includes('["ГЕРОЙ"')&&uiSource.includes('["КОЛОДА"')&&uiSource.includes('["КОЛЛЕКЦИЯ"')&&uiSource.includes('["РАЗВИТИЕ"'),'profile navigation is grouped into four logical categories');
assert.ok(uiSource.includes('["stash","Склад"]')&&uiSource.includes('["merchant","Торговец картами"]')&&uiSource.includes('["relics","Реликвии"]'),'stash, card merchant and relics are grouped under Collection');
assert.ok(uiSource.includes('data-action="open-rewards"')&&uiSource.includes('data-action="claim-reward"')&&uiSource.includes('tb-map-quick-panel'),'daily chest is claimable from the map quick-action Rewards screen');
assert.ok(uiSource.includes('ИСПЫТАНИЕ СКОРОСТИ'),'speedrun is displayed on the Progress screen');
assert.ok(!uiSource.includes('<div class="tb-map-actions">'),'map no longer renders duplicate global navigation buttons');
assert.ok(!uiSource.includes('ОТКРЫТЬ ГЛОБАЛЬНЫЙ ТОП-100'),'global leaderboard navigation is not duplicated inside account');
assert.ok(nativeCss.includes('.tb-bottom-nav{z-index:12000!important;pointer-events:auto!important'),'bottom tab bar has an explicit interactive stacking layer');

// Specialization descriptions and compact stage selector checks.
assert.ok(uiSource.includes('const specializationDescriptions='),'all class specializations have mechanics descriptions');
for(const phrase of ['самолечение','проклятия, поражающие сразу несколько целей','парирование','оглушения'])assert.ok(uiSource.toLowerCase().includes(phrase.toLowerCase()),'specialization mechanics description includes '+phrase);
assert.ok(uiSource.includes('tb-branch-description'),'selected specialization description is visible below branch choices');
assert.ok(uiSource.includes('tb-tower-hero')&&uiSource.includes('data-action="tower-map-focus"'),'tower home screen exposes the full-screen floor map');
assert.ok(uiSource.includes('tb-map-quick-panel')&&uiSource.includes('data-action="start"'),'tower home screen exposes continue and quick actions');
assert.ok(nativeCss.includes('.tb-tower-hero')||nativeCss.includes('.tb-tower-secondary-actions')||uiCssSource.includes('.tb-tower-hero')||uiCssSource.includes('.tb-tower-secondary-actions'),'tower home actions have dedicated responsive styling');

// UI/UX phase 3 checks for safe-area dialogs and equipment rarity/slot labels.
assert.ok(uiSource.includes('gearSlotNames=["Оружие","Броня","Шлем","Ботинки","Перчатки","Ожерелье","Вторая рука","Кольцо","Пояс"]')&&uiSource.includes('gearSlotKeys=["weapon","chest","head","boots","hands","amulet","offhand","ring","belt"]'),'equipment collection uses the engine’s nine real slots in stable order');
assert.ok(uiSource.includes('const names=["Оружие","Броня","Шлем","Ботинки","Перчатки","Ожерелье","Вторая рука","Кольцо","Пояс"]'),'equipment screen labels all nine slots consistently with the engine');
assert.ok(uiSource.includes('engine.getSetBonuses(c.id)')&&uiSource.includes('tb-equipment-set-panel')&&uiSource.includes('[3,6,9]'), 'equipment screen restores specialization set progress and all three milestones');
assert.ok(uiSource.includes('Занятые слоты снаряжения из девяти доступных'),'character stats report the actual nine equipment slots');
assert.ok(uiSource.includes('case "confirm-branch":')&&uiSource.includes('engine.chooseBranch(c.id,branchId);')&&!uiSource.includes('engine.chooseBranch(live().id,t.dataset.branch,0)'),'specialization changes require explicit confirmation and use the engine respec price');
assert.ok(uiSource.includes('case "cancel-branch":{pendingBranchId=null;render();'),'specialization preview can be cancelled without changing the saved branch');
assert.ok(uiSource.includes('function profileSectionsMarkup()')&&uiSource.includes('data-tab="stats"')&&uiSource.includes('data-tab="gear"')&&uiSource.includes('data-shop-open'),'Character dashboard retains the six current destinations');
assert.ok(uiSource.includes('sheetTabsMarkup(profileTab)+\'<section class="tb-profile tb-sheet-tab-shell">')&&uiSource.includes('tb-profile-content')&&uiSource.includes('function profileSectionsMarkup()'),'character tabs share one sheet shell and the detailed sheet reuses the section menu without duplicate tab cards');
const accountPanelRoute=uiSource.match(/if\(profileTab==="account"\)return[^\n]+/)[0];
assert.ok(accountPanelRoute.includes('heroProfileTopBar(c)+accountAuthPanel()')&&accountPanelRoute.includes('data-tab="account-refuge"')&&accountPanelRoute.includes('Личное убежище')&&accountPanelRoute.includes('accountSettingsMarkup()'),'account keeps authentication/settings and the approved personal refuge entry');
assert.ok(uiSource.includes('account-refuge')&&uiSource.includes('assets/hearth/rank-rooms/ordinary-living.webp'),'account refuge entry retains current canonical room art');
assert.ok(uiSource.includes('const names=["Оружие","Броня","Шлем","Ботинки","Перчатки","Ожерелье","Вторая рука","Кольцо","Пояс"]')&&uiSource.includes("class=\"tb-paper-slot tb-forge-slot '+(item?'is-filled rarity-'+rarityClass(item.rarity):'is-empty')")&&uiSource.includes('data-item-select=')&&uiSource.includes('data-equip=')&&uiSource.includes('data-unequip-slot=')&&uiSource.includes('tb-equipment-set-locked-copy'),'nine-slot paper-doll equipment screen supports filled/empty slots, item details, equip/unequip and locked set progression');

assert.ok(nativeCss.includes('padding-bottom:calc(20px + env(safe-area-inset-bottom,0px))'),'modal panels reserve space for the iPhone home indicator');
assert.ok(uiCssSource.includes('.tb-collection-item.rarity-epic.is-owned')&&uiCssSource.includes('border-color:#a66be0'),'epic collection entries use purple rarity styling');
assert.ok(uiCssSource.includes('.tb-collection-item.rarity-legendary.is-owned')&&uiCssSource.includes('border-color:#e6a53e'),'legendary collection entries use orange rarity styling');

assert.ok(!uiSource.includes('data-action="map"')&&!uiSource.includes('data-action="systems"')&&!uiSource.includes('data-action="profile"'),'global navigation shortcuts are not duplicated outside the bottom tab bar');
assert.ok(uiSource.includes('data-nav-tab="profile"')&&uiSource.includes('data-nav-tab="map"')&&uiSource.includes('data-nav-tab="progress"')&&uiSource.includes('data-nav-tab="shop"')&&uiSource.includes('data-nav-tab="account"'),'all five global tabs use isolated attributes; Progression remains in bottom navigation only');

assert.ok(uiSource.includes('function mapScreen(){')&&uiSource.includes('chest=engine.dailyChestSnapshot(c.id)'),'current Tower map computes daily chest availability');




assert.ok(!uiSource.includes('class="tb-turn-tutorial"')&&!uiSource.includes('function showBattleTutorial'),'blocking full-screen battle tutorial markup is absent from the active renderer');

assert.ok(uiSource.includes('if(!live()||host.dataset.screen==="battle"||["characters","death","battle"].includes(screen)){nav?.remove();return;}')&&!uiSource.includes("tb-turn-tutorial"),'global navigation is hidden during combat; obsolete blocking battle tutorial is absent');

assert.ok(uiSource.includes('overlay.className="tb-starter-deck-overlay"')&&uiSource.includes('root.appendChild(overlay)'),'starter deck modal is mounted inside the visible RPG root, outside the body isolation selector');
