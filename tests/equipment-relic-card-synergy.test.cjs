'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createEngine } = require('../rpg-rework-v2.js');

const configDir = path.join(__dirname, '../configs/balance');
const balance = Object.fromEntries(fs.readdirSync(configDir).filter(file => file.endsWith('.json')).map(file => [
  file.slice(0, -5),
  JSON.parse(fs.readFileSync(path.join(configDir, file), 'utf8'))
]));
const makeEngine = () => createEngine(balance, { now: () => Date.UTC(2026, 10, 16), random: () => 0.999999 });

const engine = makeEngine();
const created = engine.createCharacter('Synergy QA', 'assassin');
const hero = engine.state.characters.find(character => character.id === created.id);
assert.deepEqual(hero.relics, [], 'new characters start with an empty relic collection');

// Each equipped item carries a deterministic card id, and unequipping returns the item.
hero.bag.push(
  { id: 'synergy-staff', type: 'equipment', name: 'Посох испытателя', slot: 'weapon', weaponType: 'staff', rarity: 'Редкая', stats: { spellPower: 3 } },
  { id: 'synergy-mantle', type: 'equipment', name: 'Мантия испытателя', slot: 'chest', armorType: 'mantle', rarity: 'Редкая', stats: { defense: 3 } },
  { id: 'synergy-ring', type: 'equipment', name: 'Кольцо силы', slot: 'accessory', rarity: 'Редкая', stats: { attack: 3 } }
);
assert.throws(()=>engine.equipItem(hero.id,'synergy-staff'),/2 уровне/,'fresh hero cannot bypass the slot lock');
hero.level=2;
assert.throws(()=>engine.equipItem(hero.id,'synergy-ring'),/8 уровне/,'jewelry unlocks later');
hero.level=8; // This fixture tests card synergy, not a level-one equipment bypass.
assert.equal(engine.equipItem(hero.id, 'synergy-staff').cardId, 'gear_staff_bolt');
assert.equal(engine.equipItem(hero.id, 'synergy-mantle').cardId, 'gear_evasion');
assert.equal(engine.equipItem(hero.id, 'synergy-ring').cardId, 'gear_power_surge');
assert.equal(engine.unequipItem(hero.id, 'weapon').cardId, 'gear_staff_bolt');
assert.equal(hero.gear[0], null, 'unequipping clears the slot');
assert.ok(hero.bag.some(item => item.id === 'synergy-staff'), 'unequipped item returns to the bag');

// Drops carry cardId before they enter a bag or become auto-equipped.
hero.level = 10;
hero.branch = balance.classes.classes.assassin.branches[0].id;
const dropped = engine.rollLoot(hero, { type: 'boss' }, 1, true, false);
const droppedEquipment = dropped.filter(item => item.type === 'equipment');
assert.ok(droppedEquipment.length > 0, 'the boss drop table produced equipment');
assert.ok(droppedEquipment.every(item => typeof item.cardId === 'string' && item.cardId.length > 0), 'each equipment drop declares its cardId');
 
// The new class gear system gives each rarity exactly nine unique slots and
// guarantees the starter tiers by the requested progression checkpoints.
const progressionEngine = makeEngine();
const progressionData = progressionEngine.createCharacter('Equip QA', 'assassin');
const progressionHero = progressionEngine.state.characters.find(character => character.id === progressionData.id);
assert.equal(progressionHero.equipmentSystemVersion, 3);
assert.equal(progressionHero.gear.filter(Boolean).length, 0);
assert.equal(progressionHero.gear.length, 9);
const legacyStateEngine = makeEngine();
const legacyStateCharacter = legacyStateEngine.createCharacter('Legacy Gear QA', 'assassin');
const legacyCharacter = legacyStateEngine.state.characters.find(character => character.id === legacyStateCharacter.id);
legacyCharacter.equipmentSystemVersion = 2;
legacyCharacter.gear[0] = { id: 'legacy-equipped', type: 'equipment', classId: 'assassin', slot: 'weapon', rarity: 'Легендарная', stats: { attack: 99 } };
legacyCharacter.bag.push(
  { id: 'legacy-bag', type: 'equipment', classId: 'assassin', slot: 'head', rarity: 'Эпическая', stats: { health: 99 } },
  { id: 'keep-material', type: 'craft_material', quantity: 3 }
);
legacyCharacter.run.snapshot = { gear: [{ id: 'stale-snapshot-gear' }], marker: 'preserve-snapshot-data' };
const restoredLegacyState = createEngine(balance, { state: JSON.parse(JSON.stringify(legacyStateEngine.state)), now: () => Date.UTC(2026, 10, 16), random: () => 0.999999 });
const restoredLegacy = restoredLegacyState.state.characters.find(character => character.id === legacyStateCharacter.id);
assert.equal(restoredLegacy.equipmentSystemVersion, 3, 'old accounts migrate to the current equipment system');
assert.equal(restoredLegacy.gear.filter(Boolean).length, 0, 'old worn equipment is removed from heroes');
assert.equal(restoredLegacy.bag.some(item => item.type === 'equipment'), false, 'old equipment inventory is removed too');
assert.equal(restoredLegacy.legacyEquipmentArchive.length, 2, 'old equipment is archived without changing other account data');
assert.ok(restoredLegacy.bag.some(item => item.id === 'keep-material'), 'non-equipment inventory is preserved');
assert.deepEqual(restoredLegacy.run.snapshot.gear, Array(9).fill(null), 'saved run snapshots cannot restore retired gear');
assert.equal(restoredLegacy.run.snapshot.marker, 'preserve-snapshot-data', 'unrelated snapshot data is preserved');
const guaranteedTiers = [
  ['Обычная', [1, 4, 7, 10, 13, 16, 19, 21, 24]],
  ['Редкая', [22, 25, 28, 31, 34, 37, 40, 43, 46]],
  ['Эпическая', [60, 70, 80, 90, 100, 110, 120, 130, 140]]
];
for (const [rarity, floors] of guaranteedTiers) {
  for (const floor of floors) {
    const reward = progressionEngine.rollLoot(progressionHero, { type: 'normal' }, floor, true, false);
    assert.equal(reward.length, 1, rarity + ' guaranteed at floor ' + floor);
    assert.equal(reward[0].rarity, rarity);
  }
  const collected = progressionHero.bag.filter(item => item.type === 'equipment' && item.rarity === rarity);
  assert.equal(collected.length, 9, rarity + ' set has nine pieces');
  assert.equal(new Set(collected.map(item => item.slot)).size, 9, rarity + ' set has nine unique slots');
  if (rarity === 'Обычная') {
    const bySlot = Object.fromEntries(collected.map(item => [item.slot, item]));
    assert.ok(bySlot.weapon.stats.attack > 0, 'assassin weapon has flat physical damage');
    for (const slot of ['head','chest','hands','boots','belt']) {
      assert.ok(bySlot[slot].stats.health > 0 && bySlot[slot].stats.defense > 0, slot + ' grants flat HP and defense');
    }
    assert.ok(bySlot.ring.stats.critDamage > 0 && bySlot.ring.stats.damageBonus > 0, 'ring grants critical damage and damage percent');
    assert.ok(bySlot.amulet.stats.crit > 0 && bySlot.amulet.stats.healthPercent > 0, 'amulet grants critical chance and HP percent');
  }
}
assert.deepEqual(progressionEngine.rollLoot(progressionHero, { type: 'boss' }, 150, true, false), [], 'legendary is not a guaranteed drop');
let legendaryRoll = 0.0001;
const legendaryFarmEngine = createEngine(balance, { now: () => Date.UTC(2026, 10, 16), random: () => legendaryRoll });
const legendaryFarmData = legendaryFarmEngine.createCharacter('Legendary Farm QA', 'assassin');
const legendaryFarmHero = legendaryFarmEngine.state.characters.find(character => character.id === legendaryFarmData.id);
const replayLegendary = legendaryFarmEngine.rollLoot(legendaryFarmHero, { type: 'boss' }, 150, false, false);
assert.equal(replayLegendary.length, 1, 'replaying floor 150 can farm legendary gear');
assert.equal(replayLegendary[0].rarity, 'Легендарная', 'legendary drops are not limited to first clears');
assert.deepEqual(progressionEngine.rollEndlessEquipmentDrop(progressionHero.id, 299, 'boss'), null, 'godlike gear is locked before floor 300');

// The set tier is determined by its weakest equipped item; only the selected branch is enhanced.
const branchEngine = makeEngine();
const branchData = branchEngine.createCharacter('Branch QA', 'assassin');
const branchHero = branchEngine.state.characters.find(character => character.id === branchData.id);
branchHero.branch = 'bleed';
const gearSlots = ['weapon', 'chest', 'head', 'boots', 'hands', 'amulet', 'offhand', 'ring', 'belt'];
branchHero.gear = gearSlots.map((slot, index) => ({
  id: 'set-qa-' + slot,
  type: 'equipment',
  rarity: index === 0 ? 'Эпическая' : 'Легендарная',
  classId: 'assassin',
  slot,
  stats: {}
}));
const weakestSet = branchEngine.getSetBonuses(branchHero.id);
assert.equal(weakestSet.complete, true);
assert.equal(weakestSet.pieces, 9);
assert.equal(weakestSet.rarity, 'Эпическая', 'one epic item makes the full set epic');
const bleedBonus = branchEngine.getEquipmentCardBonus(branchHero.id, { classId: 'assassin', branchId: 'bleed' });
assert.ok(bleedBonus && bleedBonus.amount > 0, 'selected bleed branch receives its equipment card bonus');
assert.equal(branchEngine.getEquipmentCardBonus(branchHero.id, { classId: 'assassin', branchId: 'poison' }), null, 'inactive branches do not receive equipment card bonuses');
for (const [classId, classData] of Object.entries(balance.classes.classes)) {
  const branchBonuses = balance.equipment.branch_card_bonuses[classId] || {};
  for (const branch of classData.branches || []) {
    assert.ok(branchBonuses[branch.id], classId + '/' + branch.id + ' has an equipment card bonus');
    assert.ok(Number(branchBonuses[branch.id].per_item) > 0, classId + '/' + branch.id + ' bonus scales per epic item');
  }
}

// Godlike probability is checked only in the endless tower, and can roll from floor 300.
let endlessRoll = 0.999999;
const endlessEngine = createEngine(balance, { now: () => Date.UTC(2026, 10, 16), random: () => endlessRoll });
const endlessData = endlessEngine.createCharacter('Endless QA', 'assassin');
assert.equal(endlessEngine.rollEndlessEquipmentDrop(endlessData.id, 300, 'normal'), null, 'very rare godlike roll can fail');
endlessRoll = 0.0001;
const godlikeReward = endlessEngine.rollEndlessEquipmentDrop(endlessData.id, 300, 'normal');
assert.equal(godlikeReward.rarity, 'Богоподобная');


// Relic shop charges exactly 300 silver and prevents duplicate ownership.
hero.silver = 500;
const purchased = engine.purchaseRelic(hero.id, 'steel_heart');
assert.equal(purchased.id, 'steel_heart');
assert.equal(hero.silver, 200);
assert.ok(hero.relics.includes('steel_heart'));
assert.throws(() => engine.purchaseRelic(hero.id, 'steel_heart'), /уже принадлежит/i);

// Starting relic passives are stored on the newly-created stage and apply once.
const effectsEngine = makeEngine();
const effectsHeroData = effectsEngine.createCharacter('Relic QA', 'bishop');
const effectsHero = effectsEngine.state.characters.find(character => character.id === effectsHeroData.id);
effectsHero.relics = ['bloodstone', 'steel_heart', 'greed', 'assassin_blade', 'scholar_lens', 'phoenix_feather', 'frost_sigil'];
const startPlan = effectsEngine.beginStage(effectsHero.id, 1);
assert.equal(startPlan.relicStartDamage, 5);
assert.equal(startPlan.relicStartingBlock, 10);
assert.equal(startPlan.relicHpPenalty, 0.1);
assert.equal(startPlan.relicFirstAttackMultiplier, 2);
assert.equal(startPlan.relicStartingDraw, 1);
assert.equal(startPlan.relicStartHeal, 5);
assert.equal(effectsHero.run.stage.relicStartHealApplied, true);
const hpAfterStart = effectsHero.run.playerHp;
effectsEngine.beginStage(effectsHero.id, 1);
assert.equal(effectsHero.run.playerHp, hpAfterStart, 're-entering an active stage does not reapply start-of-battle healing');

// A cleared boss offers three distinct unowned relics; a claimed relic is persisted with its checkpoint.
const bossEngine = makeEngine();
const bossHeroData = bossEngine.createCharacter('Boss Relic QA', 'assassin');
const bossHero = bossEngine.state.characters.find(character => character.id === bossHeroData.id);
bossHero.progress.highestEver = 9;
bossHero.progress.currentStage = 10;
const bossPlan = bossEngine.beginStage(bossHero.id, 10);
assert.ok(bossPlan.mobs.some(mob => mob.type === 'boss'), 'floor 10 contains its boss');
let bossResult;
for (let targetIndex = 0; targetIndex < bossPlan.mobs.length; targetIndex++) {
  bossResult = bossEngine.finishEnemy(bossHero.id, { targetIndex });
}
assert.equal(bossResult.stageComplete, true);
assert.equal(bossResult.relicChoices.length, 3, 'the boss guarantees three relic options');
assert.equal(new Set(bossResult.relicChoices.map(relic => relic.id)).size, 3, 'boss options are distinct');
const chosen = bossEngine.claimRelic(bossHero.id, bossResult.relicChoices[0].id);
assert.ok(bossHero.relics.includes(chosen.id));
assert.deepEqual(bossHero.run.snapshot.relics, bossHero.relics, 'the latest checkpoint retains the boss reward');

// Static UI wiring checks guard the client-side bridge.
const ui = fs.readFileSync(path.join(__dirname, '../rpg-rework-ui.js'), 'utf8');
const worker = fs.readFileSync(path.join(__dirname, '../service-worker.js'), 'utf8');
const engineSource = fs.readFileSync(path.join(__dirname, '../rpg-rework-v2.js'), 'utf8');
assert.ok(ui.includes('const EQUIPMENT_ART_ROOT="./assets/equipment-art/"'),'The UI resolves equipment icons from the classified PNG pack');
assert.match(ui, /const EQUIPMENT_ART_CLASS_FILES=Object\.freeze/);
assert.match(ui, /const EQUIPMENT_ART_RARITY=Object\.freeze/);
assert.match(ui, /function equipmentArtPath\(item,slot\)/);
assert.match(engineSource, /classId:target\.classId,branch:target\.branch\|\|null,branchId:target\.branch\|\|null/);
assert.match(ui, /item\.offhandType==="shield".*artKey="shield"/);
assert.match(ui, /classId==="elemental"&&item\.offhandType==="focus"\)artKey="grimoire"/);
assert.match(ui, /classId==="destroyer"&&branch==="greatsword"\)artKey="mace"/);
assert.match(ui, /classId==="duelist"\?"sword"/);
assert.match(ui, /const classId=classAliases\[rawClass\]\|\|rawClass\|\|EQUIPMENT_ART_BRANCH_CLASSES\[branch\]/);
assert.match(ui, /function syncEquipmentCards/);
assert.match(ui, /sourceType="equipment"/);
assert.match(ui, /function getCardDamageWithTalents/);
assert.ok(ui.includes('getCardDamageWithTalents(card,c,xEnergy,effects,undefined,"single")')&&ui.includes('getCardDamageWithTalents(card,c,xEnergy,effects,undefined,"area")')&&ui.includes('xEnergy:state.guildRaid&&isXCost?Math.max(1,Number(c.energy)||3):cost'),'card damage uses computed energy cost, effect overrides and guild-raid exception');

for (const relicId of [
  'ancient_destroyer_gauntlet', 'ancient_elemental_prism', 'ancient_duelist_mirror', 'ancient_shaman_totem',
  'assassin_bleed_relic', 'assassin_poison_relic', 'assassin_execution_relic',
  'bishop_exorcism_relic', 'bishop_buffs_relic', 'dragonkin_ice_relic', 'dragonkin_black_relic',
  'destroyer_fists_relic', 'elemental_darkness_relic', 'elemental_water_relic', 'elemental_earth_relic',
  'duelist_dual_swords_relic', 'duelist_rapier_relic', 'shaman_spirits_relic', 'shaman_dark_gods_relic'
]) {
  const artwork = `./assets/relics/illustrated/${relicId}.webp`;
  assert.ok(ui.includes(relicId + ':"' + artwork + '"'), `relic ${relicId} has its explicit illustrated artwork mapping`);
  assert.ok(fs.existsSync(path.resolve(__dirname, '..', artwork)), `relic ${relicId} illustrated asset exists`);
}

const statusArt = ui.slice(ui.indexOf('const STATUS_ART={'),ui.indexOf('const HERO_STATUS_FIELDS='));
for(const [key,file] of Object.entries({poison:'status-poison.png',bleed:'status-bleed.png',burn:'status-fire.png',weak:'status-weakness.png',vulnerable:'status-vulnerability.png',shield:'status-defense.png'})){
  assert.ok(statusArt.includes(key+':["'+file+'",'),'live status renderer keeps isolated sprite '+key);
  assert.ok(fs.existsSync(path.join(__dirname,'../art/assets',file)),'live status sprite exists: '+file);
}
assert.match(ui,/function combatStatusMarkup\(side,key,owner,index\)/,'shared status renderer is present');

// The former armor sprite depicts crossed weapons, not the live barrier.
// Execute the exact production status renderer, rather than only testing a text mapping.
const statusRenderer = require('node:vm').runInNewContext(
  ui.slice(ui.indexOf('const STATUS_ART={'),ui.indexOf('function closeStatusTooltip'))+'\ncombatStatusMarkup;',
  { balance, battle:{round:2,stage:3}, live:()=>hero, esc:value=>String(value) }
);
const barrierOwner = {shield:17};
const barrierMarkup = statusRenderer('enemy','shield',barrierOwner,2);
assert.match(barrierMarkup,/data-combat-status="shield" data-status-side="enemy" data-status-index="2"/);
assert.match(barrierMarkup,/aria-label="Барьер · Барьер: 17 ОЗ · подробнее"/);
assert.match(barrierMarkup,/<img class="new-enemy-status-icon" src="\.\/art\/assets\/status-defense\.png" alt="">/);
assert.match(barrierMarkup,/<b class="tb-combat-status-count">17<\/b>/);
assert.doesNotMatch(barrierMarkup,/status-armor\.png/);
assert.deepEqual(barrierOwner,{shield:17},'rendering the barrier artwork never mutates status state');
assert.equal(statusRenderer('enemy','shield',{shield:0},2),'','no phantom barrier icon for zero shields');
const shieldBytes = fs.readFileSync(path.join(__dirname,'../art/assets/status-defense.png'));
assert.equal(shieldBytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a','barrier sprite is a real PNG');
assert.equal(require('node:crypto').createHash('sha256').update(shieldBytes).digest('hex'),
  'c798a4b149e10cdbca7b32cb1b262a30f16fad9694d545e2c48e2a4db5e8a65c','approved isolated blue shield artwork bytes');

assert.match(ui,/const icon=STATUS_ART\[key\]\[0\]/,'shared renderer references the isolated sprite atlas');
assert.match(ui,/map\(key=>combatStatusMarkup\("enemy",key,target,targetIndex\)\)/,'enemy status chips use the shared renderer');
assert.match(ui, /new-enemy-status-icon/);
assert.match(ui, /data-relic-buy/);
assert.match(ui, /data-relic-reward-pick/);
assert.match(ui, /data-unequip/);
assert.match(ui, /new-battle-relics/);
assert.match(ui, /function triggerAncientRelicProc\(trigger\)/, 'card proc dispatch remains safe when no event-specific ancient relic effect is configured');
assert.match(ui, /ancientSetPieces:Math\.max\(0,Math\.min\(4,Number\(c\.run\.stage\?\.relicSetPieces\)\|\|0\)\)/, 'ancient set count is reflected when a new battle starts');
assert.match(ui, /ancientSetPieces:Math\.max\(0,Math\.min\(4,Number\(stage\.relicSetPieces\)\|\|0\)\)/, 'ancient set count survives saved battle restoration');
assert.match(worker, /^const CACHE = 'towerbound-v\d+';$/m);
assert.match(engineSource, /function rollEndlessEquipmentDrop/);
assert.match(engineSource, /function equipmentCardBonusTotals/);
assert.match(engineSource, /equipmentSystemVersion/);
assert.ok(engineSource.includes('equipmentSystemVersion)||0)<3'), 'version 3 migration retires older equipment');
assert.ok(ui.includes('fractionalStackChance>0&&gameRandom()<fractionalStackChance'), 'fractional branch status bonuses can proc an extra stack');
assert.ok(ui.includes('fractionalDrawChance>0&&gameRandom()<fractionalDrawChance'), 'fractional branch draw bonuses can proc an extra card');
assert.match(ui, /function prepareEquipmentEnergyForBattle/);
assert.match(ui, /gameRandom\(\)<\.10/);
assert.match(ui, /gameRandom\(\)<\.33/);
assert.match(ui, /rollEndlessEquipmentDrop\(c\.id,s\.info\.floor/);
assert.match(ui, /КОМПЛЕКТ КЛАССА/);

const journal = progressionEngine.getEquipmentCollection(progressionHero.id);
assert.equal(journal.total, 315, 'the account journal tracks seven classes × five rarities × nine slots');
assert.equal(journal.classes.assassin.slots['Обычная'].collected, 9, 'the class journal records every guaranteed common slot');
assert.ok(journal.entries['assassin|Обычная|weapon'], 'weapon discovery is persisted under class, rarity and slot');
assert.ok(journal.entries['assassin|Обычная|weapon'].variants.length > 0, 'weapon variants are remembered');
progressionHero.level = 10;
progressionHero.branch = 'bleed';
const presetSlots = ['weapon', 'chest', 'head', 'boots', 'hands', 'amulet', 'offhand', 'ring', 'belt'];
const commonPieces = presetSlots.map(slot => ({
  id: 'preset-' + slot, type: 'equipment', name: 'Test ' + slot, classId: 'assassin', branchId: 'bleed',
  slot, rarity: 'Обычная', stats: { attack: 1 }, refine: 0, installedGems: []
}));
progressionHero.bag.push(...commonPieces);
commonPieces[0].refine = 3;
commonPieces[0].installedGems = [{ level: 2, stoneType: { id: 'preserve-test-gem' } }];
for (const item of commonPieces) progressionEngine.equipItem(progressionHero.id, item.id);
const savedLoadout = progressionEngine.saveEquipmentPreset(progressionHero.id, 'Фарм');
assert.equal(savedLoadout.slots.filter(Boolean).length, 9, 'the preset stores the nine exact item IDs');
progressionEngine.saveEquipmentPreset(progressionHero.id, 'Фарм');
assert.equal(progressionEngine.getEquipmentPresets(progressionHero.id).length, 1, 'saving the same name and specialization updates instead of duplicating');
progressionEngine.unequipItem(progressionHero.id, 'weapon');
const appliedLoadout = progressionEngine.applyEquipmentPreset(progressionHero.id, savedLoadout.id);
assert.equal(appliedLoadout.equipped, 9, 'applying the preset restores all nine slots');
assert.equal(progressionHero.gear[0].refine, 3, 'item refinement remains attached to the original item');
assert.equal(progressionHero.gear[0].installedGems[0].stoneType.id, 'preserve-test-gem', 'installed gems remain attached to the original item');
const allItemIds = [...progressionHero.gear.filter(Boolean), ...progressionHero.bag].map(item => item.id);
assert.equal(new Set(allItemIds).size, allItemIds.length, 'applying a preset never duplicates an item in gear and bag');
progressionHero.branch = 'poison';
assert.throws(() => progressionEngine.applyEquipmentPreset(progressionHero.id, savedLoadout.id), /другой специализации/i, 'a preset cannot be silently applied to another branch');
progressionHero.branch = 'bleed';
for (const name of ['Босс', 'Защита', 'Скорость', 'Магия']) progressionEngine.saveEquipmentPreset(progressionHero.id, name);
assert.equal(progressionEngine.getEquipmentPresets(progressionHero.id).length, 5, 'a character can keep five saved equipment presets');
assert.throws(() => progressionEngine.saveEquipmentPreset(progressionHero.id, 'Шестой'), /не более пяти/i, 'the preset limit is enforced');
assert.match(engineSource, /function recordEquipmentCollection\(character,item\)/, 'equipment discoveries are persisted into the account collection');
assert.match(engineSource, /function equipmentCollectionSnapshot\(characterId\)/, 'the collection snapshot exposes class and rarity progress');
assert.match(engineSource, /function applyEquipmentPreset\(characterId,presetId\)/, 'loadout application validates and restores stored item IDs');
assert.match(ui, /function equipmentCollectionJournalMarkup\(c\)/, 'the equipment collection journal has a dedicated UI');
assert.match(ui, /function equipmentPresetsMarkup\(c\)/, 'saved equipment presets have a dedicated UI');
assert.match(ui, /data-preset-apply/, 'the preset UI exposes its apply action');

console.log('Nine-slot class equipment, tier guarantees, weakest-piece sets, branch card bonuses, and endless godlike rolls passed.');
