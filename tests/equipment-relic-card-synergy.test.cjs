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
const progressionData = progressionEngine.createCharacter('Equipment Progress QA', 'assassin');
const progressionHero = progressionEngine.state.characters.find(character => character.id === progressionData.id);
assert.equal(progressionHero.equipmentSystemVersion, 2);
assert.equal(progressionHero.gear.filter(Boolean).length, 0);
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
}
assert.deepEqual(progressionEngine.rollLoot(progressionHero, { type: 'boss' }, 150, true, false), [], 'legendary is not a guaranteed drop');
assert.deepEqual(progressionEngine.rollEndlessEquipmentDrop(progressionHero.id, 299, 'boss'), null, 'godlike gear is locked before floor 300');

// The set tier is determined by its weakest equipped item; only the selected branch is enhanced.
const branchEngine = makeEngine();
const branchData = branchEngine.createCharacter('Equipment Branch QA', 'assassin');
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

// Godlike probability is checked only in the endless tower, and can roll from floor 300.
let endlessRoll = 0.999999;
const endlessEngine = createEngine(balance, { now: () => Date.UTC(2026, 10, 16), random: () => endlessRoll });
const endlessData = endlessEngine.createCharacter('Endless Equipment QA', 'assassin');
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
assert.match(ui, /const EQUIPMENT_ART_VARIANTS=Object\.freeze/);
assert.match(engineSource, /classId:target\.classId,branch:target\.branch\|\|null,branchId:target\.branch\|\|null/);
assert.match(ui, /function equipmentArtHash\(value\)/);
assert.match(ui, /const variant=equipmentArtHash/);
assert.match(ui, /const EQUIPMENT_UNIQUE_ART=Object\.freeze/);
assert.match(ui, /"duelist\.unique\.weapon":"01-weapons\/C01_07_rapier\.png"/);
assert.match(ui, /"assassin\.unique\.weapon":"01-weapons\/C05_03_poison_dagger\.png"/);
assert.match(ui, /"shaman\.unique\.weapon":"01-weapons\/C04_13_green_grimoire\.png"/);
assert.match(ui, /const classId=String\(item\.classId\|\|uniqueId\.split\("\."\)\[0\]\|\|branchClasses\[branch\]\|\|""\)\.toLowerCase\(\)/);
assert.match(ui, /key==="offhand"&&item\.offhandType!=="shield"/);
assert.match(ui, /bleed:"assassin".*dark_gods:"shaman"/);
assert.match(ui, /function syncEquipmentCards/);
assert.match(ui, /sourceType="equipment"/);
assert.match(ui, /function getCardDamageWithTalents/);
assert.ok(ui.includes('getCardDamageWithTalents(card,c,battle.guildRaid&&isXCost?Math.max(1,Number(c.energy)||3):cost,effects)'),'card damage uses computed energy cost, effect overrides and guild-raid exception');

for (const relicId of [
  'ancient_destroyer_gauntlet', 'ancient_elemental_prism', 'ancient_duelist_mirror', 'ancient_shaman_totem',
  'assassin_bleed_relic', 'assassin_poison_relic', 'assassin_execution_relic',
  'bishop_exorcism_relic', 'bishop_buffs_relic', 'dragonkin_ice_relic', 'dragonkin_black_relic',
  'destroyer_fists_relic', 'elemental_darkness_relic', 'elemental_water_relic', 'elemental_earth_relic',
  'duelist_dual_swords_relic', 'duelist_rapier_relic', 'shaman_spirits_relic', 'shaman_dark_gods_relic'
]) {
  assert.match(ui, new RegExp(relicId + ':"\\./assets/relics/[a-z]+\\.png"'), `relic ${relicId} has an explicit atlas-art mapping`);
}

assert.ok(ui.includes('const statusArt={poison:["status-poison.png","Яд"],bleed:["status-bleed.png","Кровь"],burn:["status-fire.png","Горение"],weak:["status-weakness.png","Слабость"],vulnerable:["status-vulnerability.png","Уязвимость"],shield:["status-armor.png","Барьер"]}'),'live status renderer uses isolated status sprites');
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
assert.match(ui, /function prepareEquipmentEnergyForBattle/);
assert.match(ui, /gameRandom\(\)<\.10/);
assert.match(ui, /gameRandom\(\)<\.33/);
assert.match(ui, /rollEndlessEquipmentDrop\(c\.id,s\.info\.floor/);
assert.match(ui, /КОМПЛЕКТ КЛАССА/);
console.log('Nine-slot class equipment, tier guarantees, weakest-piece sets, branch card bonuses, and endless godlike rolls passed.');
