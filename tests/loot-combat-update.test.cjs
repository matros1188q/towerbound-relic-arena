'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createEngine}=require('../rpg-rework-v2.js');
const dir=path.join(__dirname,'../configs/balance');
const balance=Object.fromEntries(fs.readdirSync(dir).filter(name=>name.endsWith('.json')).map(name=>[name.slice(0,-5),JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'))]));
balance.account.max_characters=20; // This isolated test creates one fixture for each playable class.
let time=Date.UTC(2026,10,10);
const now=()=>++time;
const make=(random=()=>0)=>createEngine(balance,{now,random});
const ids=['assassin','duelist','destroyer','bishop','elemental','dragonkin','shaman'];

{
 const e=make(),c=e.createCharacter('Loot QA','assassin'),live=e.state.characters[0];
 live.xp=Array.from({length:9},(_,index)=>e.requiredXp(index+1)).reduce((sum,xp)=>sum+xp,0);
 live.level=e.levelForXp(live.xp);
 const firstBranch=balance.classes.classes.assassin.branches[0];
 e.chooseBranch(c.id,typeof firstBranch==="string"?firstBranch:firstBranch.id);
 assert.equal(live.level,10,'forced loot test character has enough XP for level ten');
 assert.ok(live.branch,'forced loot test character has a selected specialization');
 const normal=e.rollLoot(live,{type:'normal'},100,true,false);
 assert.equal(normal.length,1,'a forced normal drop produces one equipment item');
 const item=normal[0];
 assert.equal(item.type,'equipment','gear is explicitly typed as equipment');
 assert.ok(['weapon','chest','head','boots','hands','amulet','offhand','ring','belt'].includes(item.slot),'drop uses one of the nine real gear slots');
 assert.ok(item.rarity&&item.itemLevel>=1,'equipment has rarity and item level');
 assert.ok(Object.values(item.stats).some(value=>value>0),'equipment has non-zero stats');
 assert.ok(!/трофей/i.test(item.name),'equipment name is not the generic trophy placeholder');
 assert.equal(item.setId,'assassin.set.epic','gear belongs to the single class set shared by all three specializations');
 const boss=e.rollLoot(live,{type:'boss'},10,true,false);
 assert.ok(boss.some(drop=>drop.type==='equipment'&&drop.slot==='weapon'),'first-clear boss reward is a real weapon');
}

{
 const e=make();
 for(const id of ids){
  const c=e.createCharacter('Hero '+id,id),live=e.state.characters.find(x=>x.id===c.id);
  if(id==='dragonkin')live.branch='fire_dragon';
  if(id==='shaman')live.branch='nature';
  const profile=e.basicAttackStats(c.id);
  const expected={assassin:1,duelist:1,destroyer:1,bishop:.5,elemental:.5,dragonkin:1,shaman:1}[id];
  assert.equal(profile.multiplier,expected,id+' basic attack uses its class/branch multiplier');
  assert.ok(profile.damage>0,id+' basic attack always deals damage');
  live.resource=0;
  assert.equal(e.restoreResource(c.id,profile.resourceGain).gained,15,id+' basic attack resource gain is +15');
 }
 const dragon=e.createCharacter('Arcane Dragon','dragonkin'),dragonLive=e.state.characters.find(x=>x.id===dragon.id);
 dragonLive.branch='black_dragon';assert.equal(e.basicAttackStats(dragon.id).multiplier,.5,'black dragon magic branch uses 50% basic attack');
 const shaman=e.createCharacter('Spirit Shaman','shaman'),shamanLive=e.state.characters.find(x=>x.id===shaman.id);
 shamanLive.branch='dark_gods';assert.equal(e.basicAttackStats(shaman.id).multiplier,.5,'dark gods magic branch uses 50% basic attack');
 assert.equal(e.capBossDamage({type:'boss',maxHp:1000},900,0),600,'ordinary boss damage action is capped at 60% max HP per hit');
 assert.equal(e.capBossDamage({type:'boss',maxHp:1000},900,600),600,'boss damage cap resets for each ordinary hit');
 assert.equal(e.capBossDamage({type:'boss',maxHp:1000},900,0,'ultimate'),800,'ultimate boss damage action has an 80% max HP cap');
 assert.equal(e.capBossDamage({type:'normal',maxHp:1000},900,0),900,'normal enemies are not affected by the boss cap');
}

{
 const e=make(),c=e.createCharacter('Gear QA','assassin'),live=e.state.characters[0];
 live.xp=Array.from({length:9},(_,index)=>e.requiredXp(index+1)).reduce((sum,xp)=>sum+xp,0);
 live.level=e.levelForXp(live.xp);
 const firstBranch=balance.classes.classes.assassin.branches[0];
 e.chooseBranch(c.id,typeof firstBranch==="string"?firstBranch:firstBranch.id);
 live.bag.push(
  {id:'epic-weapon',type:'equipment',branch:live.branch,slot:'weapon',rarity:'Эпическая',itemLevel:20,stats:{attack:35},refine:0,sockets:[]},
  {id:'common-chest',type:'equipment',branch:live.branch,slot:'chest',rarity:'Обычная',itemLevel:10,stats:{defense:10,health:80},refine:0,sockets:[]},
  {id:'craft-stack',type:'craft_material',quantity:4}
 );
 const equipped=e.equipBest(c.id);
 assert.equal(equipped.equipped,2,'equip best selects the strongest candidate for each occupied slot');
 assert.equal(live.gear[0].id,'epic-weapon','highest-score weapon is equipped');
 assert.equal(live.gear[1].id,'common-chest','best available chest is equipped');
 assert.ok(live.bag.some(item=>item.type==='craft_material'),'non-equipment materials remain in the bag');
 live.bag.push(
  {id:'gray-1',type:'equipment',slot:'head',rarity:'Обычная',itemLevel:4,stats:{defense:2},refine:0,sockets:[]},
  {id:'gray-2',type:'equipment',slot:'accessory',rarity:'Обычная',itemLevel:4,stats:{attack:2},refine:0,sockets:[]},
  {id:'rare-keep',type:'equipment',slot:'legs',rarity:'Редкая',itemLevel:4,stats:{defense:3},refine:0,sockets:[]}
 );
 const salvaged=e.salvageGrayItems(c.id);
 assert.equal(salvaged.count,2,'bulk salvage removes only gray/common equipment in the bag');
 assert.ok(salvaged.materials>0,'bulk salvage converts gray gear into crafting materials');
 assert.ok(live.bag.some(item=>item.id==='rare-keep'),'rare equipment is preserved');
 assert.ok(!live.bag.some(item=>item.id==='gray-1'||item.id==='gray-2'),'salvaged gray items are removed');
 assert.throws(()=>e.equipItem(c.id,'craft-stack'),/нельзя надеть/i,'materials cannot be equipped');
}

{
 const e=make(),created=e.createCharacter('Core Merge QA','assassin');
 const live=e.state.characters.find(character=>character.id===created.id);
 for(let index=0;index<10;index++)live.bag.push({id:'old-core-stack-'+index,type:'craft_material',quantity:10});
 live.run.foundItemIds.push('old-core-stack-7');
 assert.equal(e.normalizeCraftMaterialStacks(),1,'normalizer reports a character whose old stacks were merged');
 const stacks=live.bag.filter(item=>item.type==='craft_material');
 assert.deepEqual(stacks.map(item=>item.quantity),[100],'ten existing stacks of ten monster cores merge into one stack of one hundred');
 assert.equal(stacks.reduce((sum,item)=>sum+item.quantity,0),100,'merging old stacks preserves every material');
 assert.ok(live.run.foundItemIds.includes(stacks[0].id),'the merged stack remains tracked as run loot');
 assert.ok(!live.run.foundItemIds.includes('old-core-stack-7'),'obsolete merged stack ids are replaced in run loot tracking');
 const stableIds=stacks.map(item=>item.id);
 assert.equal(e.normalizeCraftMaterialStacks(),0,'a normalized inventory is idempotent and does not trigger a redundant save');
 assert.deepEqual(live.bag.filter(item=>item.type==='craft_material').map(item=>item.id),stableIds,'repeated normalization preserves stack ids');
}

{
 const e=make(),created=e.createCharacter('Hydration Core QA','assassin'),reference=e.state;
 const incoming=e.saveSnapshot(),hero=incoming.characters.find(c=>c.id===created.id);
 hero.bag.push({id:'older-core-a',type:'craft_material',quantity:750},{id:'older-core-b',type:'craft_material',quantity:450});
 hero.run.foundItemIds.push('older-core-b');const original=JSON.stringify(incoming);
 assert.equal(e.hydrateSnapshot(incoming),true,'live hydration reports changed legacy state');
 assert.equal(e.state,reference,'the live engine keeps its original state identity');
 assert.equal(JSON.stringify(incoming),original,'source snapshot is never mutated');
 const material=e.state.characters[0].bag.filter(x=>x.type==='craft_material');
 assert.deepEqual(material.map(x=>x.quantity),[1000,200],'live cloud/auth hydration preserves the exact material total and stack cap');
 assert.equal(material.reduce((sum,x)=>sum+x.quantity,0),1200);
 assert.ok(e.state.characters[0].run.foundItemIds.includes(material[0].id)&&e.state.characters[0].run.foundItemIds.includes(material[1].id),'run loot provenance preserves both normalized stacks');
 const stable=e.saveSnapshot();assert.equal(e.hydrateSnapshot(stable),false,'hydrating a normalized save is idempotent');
 assert.deepEqual(e.saveSnapshot(),stable,'repeated hydration preserves exact stack and hero IDs');
 const malformed=e.saveSnapshot();malformed.characters=[null];assert.throws(()=>e.hydrateSnapshot(malformed));
 assert.equal(e.state,reference);assert.deepEqual(e.saveSnapshot(),stable,'a failed migration cannot expose a partially changed live roster');
}
{
 const e=make(),created=e.createCharacter('Core Stack QA','assassin');
 const live=e.state.characters.find(character=>character.id===created.id);
 live.bag.push({id:'overfull-core',type:'craft_material',quantity:2510});
 const restored=createEngine(balance,{state:JSON.parse(JSON.stringify(e.state)),now,random:()=>0});
 const restoredHero=restored.state.characters.find(character=>character.id===created.id);
 const restoredStacks=restoredHero.bag.filter(item=>item.type==='craft_material').map(item=>item.quantity);
 assert.deepEqual(restoredStacks,[1000,1000,510],'existing overfull monster-core stacks split without losing material');
 assert.ok(restoredStacks.every(quantity=>quantity>0&&quantity<=1000),'every persisted core stack is capped at 1000');
 const cloudRestored=e.createCharacter('Cloud Stack QA','assassin');
 const cloudHero=e.state.characters.find(character=>character.id===cloudRestored.id);
 cloudHero.bag.push({id:'cloud-overflow-core',type:'craft_material',quantity:2050});
 e.normalizeCraftMaterialStacks();
 assert.deepEqual(cloudHero.bag.filter(item=>item.type==='craft_material').map(item=>item.quantity),[1000,1000,50],'cloud hydration can normalize overfull inventory after engine initialization');
}
{
 const stackBalance=JSON.parse(JSON.stringify(balance));
 stackBalance.materials.salvage['Обычная']=750;
 const e=createEngine(stackBalance,{now,random:()=>0});
 const created=e.createCharacter('Core Overflow QA','assassin'),live=e.state.characters.find(character=>character.id===created.id);
 live.bag.push({id:'existing-core',type:'craft_material',quantity:10});
 for(let index=0;index<3;index++)live.bag.push({id:'gray-core-source-'+index,type:'equipment',slot:['head','chest','hands'][index],rarity:'Обычная',stats:{defense:1}});
 const result=e.salvageGrayItems(created.id);
 const stacks=live.bag.filter(item=>item.type==='craft_material').map(item=>item.quantity);
 assert.equal(result.materials,2250,'bulk salvage grants the full material total');
 assert.deepEqual(stacks,[1000,1000,260],'material overflow is split into additional full-size stacks');
 assert.equal(stacks.reduce((sum,quantity)=>sum+quantity,0),2260,'existing and newly salvaged materials are all retained');
 assert.ok(stacks.every(quantity=>quantity<=1000),'no crafting-material slot exceeds 1000');
}
{
 const uiSource=fs.readFileSync(path.join(__dirname,'../rpg-rework-ui.js'),'utf8');
 const selectedSource=uiSource.match(/const selected=selectedItemId\?[^;]+;/)?.[0];assert.ok(selectedSource);
 const vm=require('node:vm');const bagItem={id:'bag'},gearItem={id:'gear'};const ctx=vm.createContext({visibleBag:[bagItem],c:{gear:[gearItem]},selectedItemId:null});const selected=()=>vm.runInContext('(()=>{'+selectedSource+'return selected})()',ctx);
 assert.equal(selected(),null,'no automatic first item on open');ctx.selectedItemId='bag';assert.equal(selected(),bagItem);ctx.selectedItemId='gear';assert.equal(selected(),gearItem);ctx.selectedItemId='gone';assert.equal(selected(),null);
 assert.ok(uiSource.includes('invDetailOpen=!!selectedItemId;'),'tapping an item explicitly opens its description modal');
 assert.ok(uiSource.includes('class="tb-item-detail-close" data-item-select=""'),'the modal close control clears the current item selection');
 assert.equal((uiSource.match(/\brehydrateSavedEngine\(/g)||[]).length,4,'shared hydration plus all three boot/auth/cloud-restore call sites');
 assert.match(uiSource,/function rehydrateSavedEngine\(\)\{[\s\S]*?const changed=engine\.hydrateSnapshot\(restored\);[\s\S]*?if\(\(changed\|\|catalogChanged\|\|!canonical\)&&!window\.__TB_BALANCE_TEST_MODE\)\{[\s\S]*?TowerboundSaveManager\.save\(engine\.state\)!==true/,'changed inventory schema writes the verified exact canonical hydrated state without reusing a stale battle snapshot');
}
 
{
 const ui=fs.readFileSync(path.join(__dirname,'../rpg-rework-ui.js'),'utf8');
 const css=fs.readFileSync(path.join(__dirname,'../native-pwa.css'),'utf8');
 assert.match(ui,/data-card-play/,'battle UI renders and routes cards from the hand');
 assert.match(ui,/CARD_DATABASE[\s\S]*function drawCards\(amount\)[\s\S]*function playCard\(cardIndex\)/,'battle UI uses a draw pile, hand, discard pile and energy-costed card actions');
 assert.match(ui,/engine\.restoreResource\(c\.id,profile\.resourceGain\)/,'basic attack restores resource on a successful hit');
 assert.match(ui,/function useUltimate\(\)[\s\S]*?for\(const enemy of list\)\{for\(let hit=0;hit<3&&enemy\.hp>0&&c\.run\.playerHp>0;hit\+\+\)\{const result=applyTargetDamage\(enemy,[\s\S]*?ultimate\.damage_type\|\|"physical",\{ultimate:true\}\);total\+=result\.dealt;visualOutcome\.damage\+=Math\.max\(0,Number\(result\.dealt\)\|\|0\);if\(!battle\|\|c\.run\.playerHp<=0\)return true;/,"single-target ultimate resolves three capped hits and stops when the player dies or the battle ends");
 assert.match(ui,/engine\.capBossDamage\(target,damage,used,options\.ultimate\?"ultimate":undefined\)/,'direct, ordinary and ultimate boss hits use their separate per-hit caps');
 assert.match(ui,/data-action="equip-best"/,'inventory exposes equip best');
 assert.match(ui,/data-action="salvage-gray"/,'inventory exposes bulk gray salvage');
 assert.match(ui,/is-better/,'gear comparison renders better stats in green');
 assert.match(ui,/is-worse/,'gear comparison renders worse stats in red');
 assert.match(css,/overflow-x:auto!important/,'profile tabs support horizontal swipe scrolling');
 assert.match(ui,/function safeTimeoutMs\(value,fallback=1000\)/,'enemy turn timer normalizes delays to a finite numeric fallback');
 assert.match(ui,/function recoverBattleControl\(error,message,clearQueue=true\)[\s\S]*?battle\.busy=false;battle\.isCardAnimating=false;[\s\S]*?battle\.actor=\{type:"player"/,'turn and card-action errors restore player control and clear combat locks');
 assert.match(fs.readFileSync(path.join(__dirname,'../rpg-rework-v2.js'),'utf8'),/Number\.isFinite\(attackIntervalMs\)/,'enemy attack interval never propagates NaN into combat timing');
 assert.match(ui,/label:enemyIntentText\(preview\)/,'turn-based telegraph shows the selected enemy intent and its damage value instead of a wall-clock countdown');
 assert.match(ui,/battle\.isPlayerTurn=true;[\s\S]*?battle\.actor=\{type:"player"/,'enemy turn exceptions restore player control');
 assert.match(ui,/ПОДТВЕРДИТЬ ВЫБОР/,'specialization selection requires explicit confirmation');
 assert.match(ui,/data-action="confirm-branch"/,'specialization confirmation has a dedicated action');
 assert.ok(!fs.existsSync(path.join(__dirname,'../rpg-mode.js')),'retired legacy RPG entry point is removed');
 assert.match(fs.readFileSync(path.join(__dirname,'../styles.css'),'utf8'),/tb-chapter-card\{display:block!important;width:100%;min-width:0/,'chapter lore card uses a stable full-width layout');
}
console.log('Loot/combat update: all assertions passed.');
