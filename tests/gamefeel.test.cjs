'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createEngine}=require('../rpg-rework-v2.js');
const read=name=>JSON.parse(fs.readFileSync(path.join(__dirname,'../configs/balance/'+name+'.json'),'utf8'));
const names=['combat','xp_curve','map','elite_mechanics','death','healing','auto_battle','drop_tables','equipment','economy','heroic','pvp','classes','skill_effects','mobs','bosses','character_curves','item_level','bp','difficulty','materials','account','stash','tutorial','achievements','lore','settings','seasons','paragon','pvp_store'];
const balance=Object.fromEntries(names.map(name=>[name,read(name)]));
let clock=Date.UTC(2026,10,4);
const now=()=>clock++;
const engine=createEngine(balance,{now,random:()=>0.99});
const created=engine.createCharacter('Feel QA','assassin');
const character=engine.state.characters[0];

assert.equal(created.level,1);
assert.equal(created.silver,100,'new character starts with 100 silver');
assert.equal(character.bag.find(item=>item.type==='healing_potion').quantity,3,'starter has three healing potions');
assert.equal(balance.account.starter_pack.silver,100);
assert.equal(balance.economy.silver_store.heal_10,20,'10% healing potion costs 20 silver');
assert.equal(balance.economy.silver_store.heal_25,60,'25% healing potion costs 60 silver');
assert.equal(balance.drop_tables.guaranteed_boss_rare_epic_from_stage,3);
for(const [id,definition] of Object.entries(balance.classes.classes)){
  assert.ok((definition.base_skills||[]).some(skill=>skill.unlock_level<=1),id+' has an active level-one base skill');
}

character.xp=Array.from({length:9},(_,index)=>engine.requiredXp(index+1)).reduce((sum,xp)=>sum+xp,0);
character.level=engine.levelForXp(character.xp);
const firstBranch=balance.classes.classes.assassin.branches[0];
engine.chooseBranch(character.id,typeof firstBranch==="string"?firstBranch:firstBranch.id);
assert.equal(character.level,10,'boss loot test character has enough XP for level ten');
assert.ok(character.branch,'boss loot test character has a selected specialization');
character.progress.highestEver=10;
character.progress.currentStage=11;
const plan=engine.beginStage(character.id,10);
assert.equal(plan.mobs[0].type,'boss','stage 10 is a boss for the deterministic loot test');
const result=engine.finishEnemy(character.id,{targetIndex:0});
assert.ok(!result.loot.some(item=>['Редкая','Эпическая'].includes(item.rarity)),'replayed floor 10 cannot drop rare or epic equipment before their floor gates');

const ui=fs.readFileSync(require('node:path').join(__dirname,'..','rpg-rework-ui.js'),'utf8');
const css=fs.readFileSync(require('node:path').join(__dirname,'..','styles.css'),'utf8');
const nativeCss=fs.readFileSync(require('node:path').join(__dirname,'..','native-pwa.css'),'utf8');
const cinema=fs.readFileSync(require('node:path').join(__dirname,'..','pve-cinema.js'),'utf8'),reference=fs.readFileSync(require('node:path').join(__dirname,'..','combat-reference-layout.css'),'utf8');
assert.match(ui,/function applyTargetDamage\([\s\S]*?fx\.hit\(el,dealt,options\.visualType\|\|damageType/,'actual applied damage drives current target feedback');
assert.match(cinema,/add\('number',\{x:b\.x,y:b\.top\+b\.height\*\.27\},\{text:[\s\S]*?Math\.ceil\(amount\)/,'current numeric feedback follows the actual target art bounds');
assert.match(ui,/AudioContext\|\|window\.webkitAudioContext/);
assert.match(ui,/function accountSettingsMarkup\(\)[\s\S]*?toggle\("sound_enabled"/,"account settings render the sound toggle through the shared data-setting control");
assert.match(reference,/\.new-enemy-item\.selected::after\{border-color:#ffdd6b/,'current selected enemy uses visible gold ground ring');
assert.match(reference,/\.tb-perspective-enemy-plate\{/,'current enemy target plate holds real HP bar');assert.match(ui,/class="new-enemy-hp-bar"/);
assert.doesNotMatch(ui,/tb-telegraph tb-target-warning/,"enemy telegraph must not inherit the absolutely positioned target badge class");
assert.match(ui,/base_skills/);
assert.match(css,/tb-player-turn-glow/);
assert.match(css,/tb-warning-pulse/);
for(const color of ['#4a4a4a','#2b5c8f','#6a0dad','#ff8c00','#8b0000','#dc143c'])assert.ok(css.includes(color),'rarity color '+color);
console.log('Game Feel checks passed: starter economy, base skills, guaranteed boss loot, SFX, floating text, telegraphs and rarity colors.');
