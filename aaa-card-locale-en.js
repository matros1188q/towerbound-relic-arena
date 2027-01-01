// English presentation strings only. Stable card IDs, effects, and Russian definitions are untouched.
// 623 canonical cards, including their upgrade copy. See localization regression for coverage.
(function(root){
  "use strict";
  const cards = {
  "strike": {
    "name": "Strike",
    "description": "Deal 6 damage",
    "upgradedDescription": "Deal 9 damage"
  },
  "defend": {
    "name": "Defend",
    "description": "Gain 5 Block",
    "upgradedDescription": "Gain 8 Block"
  },
  "dash": {
    "name": "Dash",
    "description": "Gain 3 Block · Draw 1 card",
    "upgradedDescription": "Gain 5 Block · Draw 1 card"
  },
  "precise_shot": {
    "name": "Precise Shot",
    "description": "Deal 8 damage · Exhaust",
    "upgradedDescription": "Deal 11 damage · Exhaust"
  },
  "iron_skin": {
    "name": "Iron Skin",
    "description": "Gain 5 Block · Retain",
    "upgradedDescription": "Gain 8 Block · Retain"
  },
  "backstab": {
    "name": "Backstab",
    "description": "Deal 4 damage · Create a Strike",
    "upgradedDescription": "Deal 6 damage · Create a Strike"
  },
  "heavy_blow": {
    "name": "Heavy Blow",
    "description": "Deal 15 damage",
    "upgradedDescription": "Deal 20 damage"
  },
  "focus": {
    "name": "Focus",
    "description": "Draw 2 cards · Retain",
    "upgradedDescription": "Draw 3 cards · Retain"
  },
  "ghost_step": {
    "name": "Ghost Step",
    "description": "Gain 9 Block · Ethereal",
    "upgradedDescription": "Gain 12 Block · Ethereal"
  },
  "x_barrage": {
    "name": "Barrage",
    "description": "Deal 5 damage per Energy spent",
    "upgradedDescription": "Deal 7 damage per Energy spent"
  },
  "vengeance_x": {
    "name": "Vengeance Strike",
    "description": "Deal 4 damage per Energy spent",
    "upgradedDescription": "Deal 6 damage per Energy spent"
  },
  "dagger": {
    "name": "Dagger",
    "description": "Deal 4 damage · Exhaust",
    "upgradedDescription": "Deal 6 damage · Exhaust"
  },
  "summon_daggers": {
    "name": "Summon Daggers",
    "description": "Create 2 Daggers in hand",
    "upgradedDescription": "Create 3 Daggers in hand"
  },
  "inspiration": {
    "name": "Inspiration",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "rampage": {
    "name": "Rampage",
    "description": "Deal 5 damage · This card gains +2 damage each time you play it this battle",
    "upgradedDescription": "Deal 7 damage · This card gains +2 damage each time you play it this battle"
  },
  "assassin_poison_blade": {
    "name": "Poisoned Blade",
    "description": "Deal 4 damage · Apply 3 Poison",
    "upgradedDescription": "Deal 6 damage · Apply 4 Poison"
  },
  "assassin_bleed": {
    "name": "Bloodletting",
    "description": "Deal 5 damage · Apply 2 Bleed if the target is poisoned",
    "upgradedDescription": "Deal 7 damage · Apply 3 Bleed if the target is poisoned"
  },
  "assassin_shadow": {
    "name": "Step from Shadow",
    "description": "Apply 2 Weak · Draw 1 card · Retain",
    "upgradedDescription": "Apply 3 Weak · Draw 1 card · Retain"
  },
  "destroyer_crush": {
    "name": "Crush",
    "description": "Deal 15 damage · Ignore armor",
    "upgradedDescription": "Deal 20 damage · Ignore armor"
  },
  "destroyer_warcry": {
    "name": "War Cry",
    "description": "Gain 2 Fury (+20% damage for 2 turns) · Exhaust",
    "upgradedDescription": "Gain 3 Fury (+30% damage for 2 turns) · Exhaust"
  },
  "bishop_prayer": {
    "name": "Prayer",
    "description": "Heal 5 HP",
    "upgradedDescription": "Heal 8 HP"
  },
  "bishop_divine_shield": {
    "name": "Divine Shield",
    "description": "Gain 10 Block · Retain",
    "upgradedDescription": "Gain 14 Block · Retain"
  },
  "bishop_smite": {
    "name": "Heaven's Smite",
    "description": "Deal 7 damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 10 damage · Apply 3 Vulnerable"
  },
  "dragonkin_flame": {
    "name": "Dragon Flame",
    "description": "Deal 8 fire damage",
    "upgradedDescription": "Deal 11 fire damage"
  },
  "dragonkin_frost": {
    "name": "Ice Scales",
    "description": "Gain 7 Block · Apply 1 Weak · Retain",
    "upgradedDescription": "Gain 10 Block · Apply 2 Weak · Retain"
  },
  "dragonkin_meteor": {
    "name": "Meteor",
    "description": "Deal 25 fire damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 32 fire damage to all enemies · Exhaust"
  },
  "elemental_chain": {
    "name": "Elemental Chain",
    "description": "Deal 6 arcane damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 9 arcane damage · Apply 3 Vulnerable"
  },
  "elemental_storm": {
    "name": "Stormfront",
    "description": "Deal 8 damage to all enemies · Apply 1 Weak to all enemies",
    "upgradedDescription": "Deal 11 damage to all enemies · Apply 2 Weak to all enemies"
  },
  "elemental_meditation": {
    "name": "Meditation",
    "description": "Gain 2 Energy · Retain",
    "upgradedDescription": "Gain 3 Energy · Retain"
  },
  "duelist_parry": {
    "name": "Perfect Parry",
    "description": "Gain 6 Block · Draw 1 card · Retain",
    "upgradedDescription": "Gain 9 Block · Draw 1 card · Retain"
  },
  "duelist_riposte": {
    "name": "Riposte",
    "description": "Deal 9 damage · +4 damage if you have Block",
    "upgradedDescription": "Deal 12 damage · +6 damage if you have Block"
  },
  "shaman_totem": {
    "name": "Totem of Life",
    "description": "Gain 5 Block · Heal 3 HP · Retain",
    "upgradedDescription": "Gain 7 Block · Heal 5 HP · Retain"
  },
  "shaman_spirit": {
    "name": "Ancestral Spirits",
    "description": "Apply 3 Poison · Apply 2 Bleed · Ethereal",
    "upgradedDescription": "Apply 5 Poison · Apply 3 Bleed · Ethereal"
  },
  "shaman_nature": {
    "name": "Nature's Wrath",
    "description": "Deal 10 damage to all enemies · Apply 2 Weak to all enemies",
    "upgradedDescription": "Deal 14 damage to all enemies · Apply 3 Weak to all enemies"
  },
  "gear_sword_cleave": {
    "name": "Cleave",
    "description": "Deal 12 damage",
    "upgradedDescription": "Deal 16 damage"
  },
  "gear_staff_bolt": {
    "name": "Arcane Bolt",
    "description": "Deal 8 arcane damage · +2 Spell Power for this battle",
    "upgradedDescription": "Deal 11 arcane damage · +2 Spell Power for this battle"
  },
  "gear_iron_wall": {
    "name": "Iron Wall",
    "description": "Gain 15 Block",
    "upgradedDescription": "Gain 20 Block"
  },
  "gear_evasion": {
    "name": "Evasion",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 8 Block · Draw 1 card"
  },
  "gear_power_surge": {
    "name": "Power Surge",
    "description": "+2 damage to your next attack",
    "upgradedDescription": "+4 damage to your next attack"
  },
  "curse_wound": {
    "name": "Wound",
    "description": "Unplayable · Takes up space in your hand",
    "upgradedDescription": "Unplayable"
  },
  "curse_doubt": {
    "name": "Doubt",
    "description": "Unplayable · At the end of your turn, apply 1 Weak to yourself",
    "upgradedDescription": "Unplayable · At the end of your turn, apply 1 Weak to yourself"
  },
  "status_slime": {
    "name": "Slime",
    "description": "Spend 1 Energy to discard this card",
    "upgradedDescription": "Spend 1 Energy to discard this card"
  },
  "assassin_bleed_edge": {
    "name": "Bloody Flourish",
    "description": "Deal 8 damage · Apply 3 Bleed",
    "upgradedDescription": "Deal 8 damage · Apply 3 Bleed"
  },
  "assassin_bleed_mastery": {
    "name": "Rite of the Scarlet Harvest",
    "description": "Gain 5 Block · Apply 2 Bleed",
    "upgradedDescription": "Gain 5 Block · Apply 2 Bleed"
  },
  "assassin_poison_edge": {
    "name": "Venom Blade",
    "description": "Deal 6 damage · Apply 4 Poison",
    "upgradedDescription": "Deal 6 damage · Apply 4 Poison"
  },
  "assassin_poison_mastery": {
    "name": "Deadly Essence",
    "description": "Deal 4 damage · Apply 3 Poison · Apply 1 Weak",
    "upgradedDescription": "Deal 4 damage · Apply 3 Poison · Apply 1 Weak"
  },
  "assassin_execution_edge": {
    "name": "Executioner's Verdict",
    "description": "Deal 13 damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 13 damage · Apply 2 Vulnerable"
  },
  "assassin_execution_mastery": {
    "name": "Decapitating Lunge",
    "description": "Deal 8 damage · Ignore armor",
    "upgradedDescription": "Deal 8 damage · Ignore armor"
  },
  "bishop_exorcism_edge": {
    "name": "Banish Corruption",
    "description": "Deal 10 damage · Apply 2 Weak",
    "upgradedDescription": "Deal 10 damage · Apply 2 Weak"
  },
  "bishop_exorcism_mastery": {
    "name": "Seal of Purification",
    "description": "Deal 5 damage to all enemies · Apply 1 Weak to all enemies",
    "upgradedDescription": "Deal 5 damage to all enemies · Apply 1 Weak to all enemies"
  },
  "bishop_healing_edge": {
    "name": "Blessing of Life",
    "description": "Gain 4 Block · Heal 10 HP",
    "upgradedDescription": "Gain 4 Block · Heal 10 HP"
  },
  "bishop_healing_mastery": {
    "name": "Sacred Restoration",
    "description": "Gain 6 Block · Heal 15 HP",
    "upgradedDescription": "Gain 6 Block · Heal 15 HP"
  },
  "bishop_buffs_edge": {
    "name": "Battle Psalm",
    "description": "Gain 5 Block · Gain 2 Fury (+20% damage for 2 turns)",
    "upgradedDescription": "Gain 5 Block · Gain 2 Fury (+20% damage for 2 turns)"
  },
  "bishop_buffs_mastery": {
    "name": "Ascendant Spirit",
    "description": "Gain 1 Energy · +3 Spell Power for this battle",
    "upgradedDescription": "Gain 1 Energy · +3 Spell Power for this battle"
  },
  "dragonkin_fire_dragon_edge": {
    "name": "Flaming Fang",
    "description": "Deal 9 fire damage · Apply 3 Burn",
    "upgradedDescription": "Deal 9 fire damage · Apply 3 Burn"
  },
  "dragonkin_fire_dragon_mastery": {
    "name": "Dragon Breath",
    "description": "Deal 5 fire damage to all enemies · Apply 1 Bleed to all enemies",
    "upgradedDescription": "Deal 5 fire damage to all enemies · Apply 1 Bleed to all enemies"
  },
  "dragonkin_ice_dragon_edge": {
    "name": "Ice Spear",
    "description": "Deal 8 ice damage · Apply 2 Weak",
    "upgradedDescription": "Deal 8 ice damage · Apply 2 Weak"
  },
  "dragonkin_ice_dragon_mastery": {
    "name": "Permafrost Carapace",
    "description": "Gain 10 Block · Apply 1 Weak",
    "upgradedDescription": "Gain 10 Block · Apply 1 Weak"
  },
  "dragonkin_black_dragon_edge": {
    "name": "Shadow Maw",
    "description": "Deal 9 dark damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 9 dark damage · Apply 2 Vulnerable"
  },
  "dragonkin_black_dragon_mastery": {
    "name": "Void Absorption",
    "description": "Deal 5 dark damage · Heal 4 HP",
    "upgradedDescription": "Deal 5 dark damage · Heal 4 HP"
  },
  "destroyer_fists_edge": {
    "name": "Fist Barrage",
    "description": "Deal 5 damage × 2",
    "upgradedDescription": "Deal 5 damage × 2"
  },
  "destroyer_fists_mastery": {
    "name": "Unbreakable Stance",
    "description": "Gain 8 Block · +4 damage to your next attack",
    "upgradedDescription": "Gain 8 Block · +4 damage to your next attack"
  },
  "destroyer_greatsword_edge": {
    "name": "Rending Rift",
    "description": "Deal 14 damage · Ignore armor",
    "upgradedDescription": "Deal 14 damage · Ignore armor"
  },
  "destroyer_greatsword_mastery": {
    "name": "Titan's Wrath",
    "description": "Deal 8 damage · Gain 2 Fury (+20% damage for 2 turns)",
    "upgradedDescription": "Deal 8 damage · Gain 2 Fury (+20% damage for 2 turns)"
  },
  "destroyer_wand_shield_edge": {
    "name": "Arcane Barrier",
    "description": "Gain 9 Block · +2 Spell Power for this battle",
    "upgradedDescription": "Gain 9 Block · +2 Spell Power for this battle"
  },
  "destroyer_wand_shield_mastery": {
    "name": "Bastion Counterstrike",
    "description": "Gain 6 Block · +7 damage to your next attack",
    "upgradedDescription": "Gain 6 Block · +7 damage to your next attack"
  },
  "elemental_darkness_edge": {
    "name": "Gloom Absorption",
    "description": "Deal 9 dark damage · Apply 2 Weak",
    "upgradedDescription": "Deal 9 dark damage · Apply 2 Weak"
  },
  "elemental_darkness_mastery": {
    "name": "Abyssal Curse",
    "description": "Deal 4 dark damage to all enemies · Apply 1 Vulnerable to all enemies",
    "upgradedDescription": "Deal 4 dark damage to all enemies · Apply 1 Vulnerable to all enemies"
  },
  "elemental_water_edge": {
    "name": "Water Sickle",
    "description": "Deal 7 water damage · Draw 1 card",
    "upgradedDescription": "Deal 7 water damage · Draw 1 card"
  },
  "elemental_water_mastery": {
    "name": "Tidal Wave",
    "description": "Gain 7 Block · Heal 4 HP",
    "upgradedDescription": "Gain 7 Block · Heal 4 HP"
  },
  "elemental_earth_edge": {
    "name": "Stone Spike",
    "description": "Deal 8 earth damage · Apply 1 Weak",
    "upgradedDescription": "Deal 8 earth damage · Apply 1 Weak"
  },
  "elemental_earth_mastery": {
    "name": "Earth Bastion",
    "description": "Gain 12 Block · Gain 1 Energy",
    "upgradedDescription": "Gain 12 Block · Gain 1 Energy"
  },
  "duelist_dual_swords_edge": {
    "name": "Double Slash",
    "description": "Deal 5 damage × 2",
    "upgradedDescription": "Deal 5 damage × 2"
  },
  "duelist_dual_swords_mastery": {
    "name": "Blade Dance",
    "description": "Deal 4 damage × 2 · +3 damage to your next attack",
    "upgradedDescription": "Deal 4 damage × 2 · +3 damage to your next attack"
  },
  "duelist_sword_shield_edge": {
    "name": "Steel Riposte",
    "description": "Deal 8 damage · Apply 1 Vulnerable",
    "upgradedDescription": "Deal 8 damage · Apply 1 Vulnerable"
  },
  "duelist_sword_shield_mastery": {
    "name": "Wall of Blades",
    "description": "Gain 10 Block · +5 damage to your next attack",
    "upgradedDescription": "Gain 10 Block · +5 damage to your next attack"
  },
  "duelist_rapier_edge": {
    "name": "Exploit the Opening",
    "description": "Deal 10 damage · Ignore armor",
    "upgradedDescription": "Deal 10 damage · Ignore armor"
  },
  "duelist_rapier_mastery": {
    "name": "Flawless Parry",
    "description": "Gain 8 Block · Apply 2 Weak",
    "upgradedDescription": "Gain 8 Block · Apply 2 Weak"
  },
  "shaman_spirits_edge": {
    "name": "Ancestral Call",
    "description": "Deal 7 damage · Apply 2 Poison",
    "upgradedDescription": "Deal 7 damage · Apply 2 Poison"
  },
  "shaman_spirits_mastery": {
    "name": "Spiritual Resonance",
    "description": "Gain 7 Block · Heal 5 HP",
    "upgradedDescription": "Gain 7 Block · Heal 5 HP"
  },
  "shaman_dark_gods_edge": {
    "name": "Whisper of the Ancient Ones",
    "description": "Deal 10 dark damage · Apply 2 Weak",
    "upgradedDescription": "Deal 10 dark damage · Apply 2 Weak"
  },
  "shaman_dark_gods_mastery": {
    "name": "Sacrifice to the God",
    "description": "Deal 5 dark damage to all enemies · Apply 1 Vulnerable to all enemies",
    "upgradedDescription": "Deal 5 dark damage to all enemies · Apply 1 Vulnerable to all enemies"
  },
  "shaman_nature_edge": {
    "name": "Snaring Roots",
    "description": "Deal 7 damage · Apply 2 Poison · Apply 1 Weak",
    "upgradedDescription": "Deal 7 damage · Apply 2 Poison · Apply 1 Weak"
  },
  "shaman_nature_mastery": {
    "name": "Revitalizing Totem",
    "description": "Gain 6 Block · Heal 7 HP",
    "upgradedDescription": "Gain 6 Block · Heal 7 HP"
  },
  "assassin_bleed_core": {
    "name": "Bloody Cut",
    "description": "Deal 4 damage · Apply 3 Bleed",
    "upgradedDescription": "Deal 4 damage · Apply 3 Bleed"
  },
  "assassin_bleed_utility": {
    "name": "Bloodlust",
    "description": "Heal 2 HP per stack of Bleed on the target",
    "upgradedDescription": "Heal 2 HP per stack of Bleed on the target"
  },
  "assassin_poison_core": {
    "name": "Toxic Strike",
    "description": "Deal 4 damage · Apply 4 Poison",
    "upgradedDescription": "Deal 4 damage · Apply 4 Poison"
  },
  "assassin_poison_utility": {
    "name": "Toxin Burst",
    "description": "Deal 1 damage per stack of Poison on the target",
    "upgradedDescription": "Deal 1 damage per stack of Poison on the target"
  },
  "assassin_execution_core": {
    "name": "Mark of the Doomed",
    "description": "Deal 6 damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 6 damage · Apply 2 Vulnerable"
  },
  "assassin_execution_utility": {
    "name": "Execution",
    "description": "Deal 12 damage · Ignore armor",
    "upgradedDescription": "Deal 12 damage · Ignore armor"
  },
  "bishop_exorcism_core": {
    "name": "Holy Verdict",
    "description": "Deal 8 damage · Apply 2 Weak",
    "upgradedDescription": "Deal 8 damage · Apply 2 Weak"
  },
  "bishop_exorcism_utility": {
    "name": "Cleansing Light",
    "description": "Gain 8 Block · Apply 1 Weak",
    "upgradedDescription": "Gain 8 Block · Apply 1 Weak"
  },
  "bishop_healing_core": {
    "name": "Grace",
    "description": "Gain 6 Block · Heal 8 HP",
    "upgradedDescription": "Gain 6 Block · Heal 8 HP"
  },
  "bishop_healing_utility": {
    "name": "Chastisement",
    "description": "Deal 20% of your missing HP as damage · Apply 1 Weak",
    "upgradedDescription": "Deal 20% of your missing HP as damage · Apply 1 Weak"
  },
  "bishop_buffs_core": {
    "name": "Battle Resolve",
    "description": "Gain 2 Fury (+20% damage for 2 turns)",
    "upgradedDescription": "Gain 2 Fury (+20% damage for 2 turns)"
  },
  "bishop_buffs_utility": {
    "name": "Inspiring Prayer",
    "description": "Deal 4 damage · Draw 2 cards · Gain 1 Energy",
    "upgradedDescription": "Deal 4 damage · Draw 2 cards · Gain 1 Energy"
  },
  "dragonkin_fire_dragon_core": {
    "name": "Fire Spit",
    "description": "Deal 9 fire damage",
    "upgradedDescription": "Deal 9 fire damage"
  },
  "dragonkin_fire_dragon_utility": {
    "name": "Fiery Scales",
    "description": "Gain 8 Block · Gain 1 Fury (+10% damage for 2 turns)",
    "upgradedDescription": "Gain 8 Block · Gain 1 Fury (+10% damage for 2 turns)"
  },
  "dragonkin_ice_dragon_core": {
    "name": "Ice Carapace",
    "description": "Gain 12 Block · Apply 1 Weak",
    "upgradedDescription": "Gain 12 Block · Apply 1 Weak"
  },
  "dragonkin_ice_dragon_utility": {
    "name": "Frost Lance",
    "description": "Deal 8 ice damage · Apply 2 Weak",
    "upgradedDescription": "Deal 8 ice damage · Apply 2 Weak"
  },
  "dragonkin_black_dragon_core": {
    "name": "Void Bite",
    "description": "Deal 9 dark damage · Apply 2 Weak",
    "upgradedDescription": "Deal 9 dark damage · Apply 2 Weak"
  },
  "dragonkin_black_dragon_utility": {
    "name": "Soul Absorption",
    "description": "Deal 7 dark damage · Heal 5 HP",
    "upgradedDescription": "Deal 7 dark damage · Heal 5 HP"
  },
  "destroyer_fists_core": {
    "name": "Flurry of Blows",
    "description": "Deal 3 damage × 3",
    "upgradedDescription": "Deal 3 damage × 3"
  },
  "destroyer_fists_utility": {
    "name": "Fighting Stance",
    "description": "Gain 8 Block · Gain 1 Fury (+10% damage for 2 turns)",
    "upgradedDescription": "Gain 8 Block · Gain 1 Fury (+10% damage for 2 turns)"
  },
  "destroyer_greatsword_core": {
    "name": "Wide Swing",
    "description": "Deal 9 damage to all enemies",
    "upgradedDescription": "Deal 9 damage to all enemies"
  },
  "destroyer_greatsword_utility": {
    "name": "Armor Split",
    "description": "Deal 16 damage · Ignore armor",
    "upgradedDescription": "Deal 16 damage · Ignore armor"
  },
  "destroyer_wand_shield_core": {
    "name": "Arcanist's Shield",
    "description": "Gain 10 Block · +2 Spell Power for this battle",
    "upgradedDescription": "Gain 10 Block · +2 Spell Power for this battle"
  },
  "destroyer_wand_shield_utility": {
    "name": "Retaliating Blast",
    "description": "Deal 8 damage · Apply 1 Weak · +5 damage to your next attack",
    "upgradedDescription": "Deal 8 damage · Apply 1 Weak · +5 damage to your next attack"
  },
  "elemental_darkness_core": {
    "name": "Shadow Brand",
    "description": "Apply 2 Weak · Apply 2 Vulnerable",
    "upgradedDescription": "Apply 2 Weak · Apply 2 Vulnerable"
  },
  "elemental_darkness_utility": {
    "name": "Light Eater",
    "description": "Deal 1 damage per stack of Poison on the target · Deal 1 damage per stack of Bleed on the target",
    "upgradedDescription": "Deal 1 damage per stack of Poison on the target · Deal 1 damage per stack of Bleed on the target"
  },
  "elemental_water_core": {
    "name": "Rapids",
    "description": "Deal 7 damage · Draw 1 card",
    "upgradedDescription": "Deal 7 damage · Draw 1 card"
  },
  "elemental_water_utility": {
    "name": "Healing Tide",
    "description": "Deal 5 damage · Gain 7 Block · Heal 5 HP · Apply 1 Weak",
    "upgradedDescription": "Deal 5 damage · Gain 7 Block · Heal 5 HP · Apply 1 Weak"
  },
  "elemental_earth_core": {
    "name": "Stone Shard",
    "description": "Deal 8 damage · Apply 1 Weak",
    "upgradedDescription": "Deal 8 damage · Apply 1 Weak"
  },
  "elemental_earth_utility": {
    "name": "Earthen Wall",
    "description": "Gain 12 Block · Apply 1 Weak",
    "upgradedDescription": "Gain 12 Block · Apply 1 Weak"
  },
  "duelist_dual_swords_core": {
    "name": "Paired Lunge",
    "description": "Deal 4 damage × 2",
    "upgradedDescription": "Deal 4 damage × 2"
  },
  "duelist_dual_swords_utility": {
    "name": "Fatal Lunge",
    "description": "Deal 3 damage × 3 · Apply 2 Bleed · Duelist: spend 3 charges for triple damage",
    "upgradedDescription": "Deal 3 damage × 3 · Apply 2 Bleed · Duelist: spend 3 charges for triple damage"
  },
  "duelist_sword_shield_core": {
    "name": "Shield Bash",
    "description": "Deal 7 damage · Gain 5 Block",
    "upgradedDescription": "Deal 7 damage · Gain 5 Block"
  },
  "duelist_sword_shield_utility": {
    "name": "Riposte Guard",
    "description": "Gain 10 Block · Apply 1 Vulnerable · +5 damage to your next attack",
    "upgradedDescription": "Gain 10 Block · Apply 1 Vulnerable · +5 damage to your next attack"
  },
  "duelist_rapier_core": {
    "name": "Precise Thrust",
    "description": "Deal 10 damage · Ignore armor",
    "upgradedDescription": "Deal 10 damage · Ignore armor"
  },
  "duelist_rapier_utility": {
    "name": "Deflecting Lunge",
    "description": "Gain 8 Block · Apply 2 Weak",
    "upgradedDescription": "Gain 8 Block · Apply 2 Weak"
  },
  "shaman_spirits_core": {
    "name": "Ancestral Strike",
    "description": "Deal 7 damage · Apply 2 Poison",
    "upgradedDescription": "Deal 7 damage · Apply 2 Poison"
  },
  "shaman_spirits_utility": {
    "name": "Spirit Mantle",
    "description": "Gain 7 Block · Heal 4 HP",
    "upgradedDescription": "Gain 7 Block · Heal 4 HP"
  },
  "shaman_dark_gods_core": {
    "name": "Voice of the Abyss",
    "description": "Deal 10 dark damage · Apply 1 Weak",
    "upgradedDescription": "Deal 10 dark damage · Apply 1 Weak"
  },
  "shaman_dark_gods_utility": {
    "name": "Sacrificial Rite",
    "description": "Deal 6 damage to all enemies · Apply 1 Vulnerable to all enemies",
    "upgradedDescription": "Deal 6 damage to all enemies · Apply 1 Vulnerable to all enemies"
  },
  "shaman_nature_core": {
    "name": "Poison Roots",
    "description": "Deal 7 damage · Apply 2 Poison · Apply 1 Weak",
    "upgradedDescription": "Deal 7 damage · Apply 2 Poison · Apply 1 Weak"
  },
  "shaman_nature_utility": {
    "name": "Living Totem",
    "description": "Gain 6 Block · Heal 7 HP",
    "upgradedDescription": "Gain 6 Block · Heal 7 HP"
  },
  "bleed_x_atk1": {
    "name": "Ragged Cut",
    "description": "Deal 7 dark damage",
    "upgradedDescription": "Deal 10 dark damage"
  },
  "bleed_x_atk2": {
    "name": "Deep Wound",
    "description": "Deal 14 dark damage",
    "upgradedDescription": "Deal 19 dark damage"
  },
  "bleed_x_cheap": {
    "name": "Prick",
    "description": "Deal 4 dark damage",
    "upgradedDescription": "Deal 6 dark damage"
  },
  "bleed_x_apply": {
    "name": "Severed Vein",
    "description": "Deal 4 dark damage · Apply 3 Bleed",
    "upgradedDescription": "Deal 6 dark damage · Apply 5 Bleed"
  },
  "bleed_x_aoe": {
    "name": "Fan of Blades",
    "description": "Deal 8 dark damage to all enemies",
    "upgradedDescription": "Deal 11 dark damage to all enemies"
  },
  "bleed_x_heavy": {
    "name": "Blood Baptism",
    "description": "Deal 8 dark damage · Apply 6 Bleed",
    "upgradedDescription": "Deal 11 dark damage · Apply 9 Bleed"
  },
  "bleed_x_vuln": {
    "name": "Hunter's Mark",
    "description": "Deal 8 dark damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 dark damage · Apply 3 Vulnerable"
  },
  "bleed_x_scaler": {
    "name": "Harvest of Wounds",
    "description": "Deal 3 dark damage · +2 damage per stack of Bleed on the target",
    "upgradedDescription": "Deal 5 dark damage · +3 damage per stack of Bleed on the target"
  },
  "bleed_x_armed": {
    "name": "Shadow Lunge",
    "description": "Deal 10 dark damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 dark damage · Gain 14 Block"
  },
  "bleed_x_multi": {
    "name": "Slashing Flurry",
    "description": "Deal 4 dark damage × 3",
    "upgradedDescription": "Deal 6 dark damage × 3"
  },
  "bleed_x_finish": {
    "name": "Finishing Blow",
    "description": "Deal 18 dark damage",
    "upgradedDescription": "Deal 25 dark damage"
  },
  "bleed_x_xcost": {
    "name": "Blood Vortex",
    "description": "Deal 7 dark damage per Energy spent",
    "upgradedDescription": "Deal 10 dark damage per Energy spent"
  },
  "bleed_x_bigaoe": {
    "name": "Crimson Storm",
    "description": "Deal 16 dark damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 dark damage to all enemies · Exhaust"
  },
  "bleed_x_block1": {
    "name": "Bloody Roll",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "bleed_x_blockdraw": {
    "name": "Hidden Step",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "bleed_x_heal": {
    "name": "Clotted Blood",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "bleed_x_retain": {
    "name": "Shadow Mantle",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "bleed_x_weaken": {
    "name": "Fear of Blood",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "bleed_x_draw": {
    "name": "Predator's Gaze",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "bleed_x_energy": {
    "name": "Taste of Blood",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "bleed_x_strength": {
    "name": "Hunter's Thirst",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "bleed_x_dexterity": {
    "name": "Feline Grace",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "poison_x_atk1": {
    "name": "Venomous Sting",
    "description": "Deal 7 dark damage",
    "upgradedDescription": "Deal 10 dark damage"
  },
  "poison_x_atk2": {
    "name": "Heavy Dose",
    "description": "Deal 14 dark damage",
    "upgradedDescription": "Deal 19 dark damage"
  },
  "poison_x_cheap": {
    "name": "Needle",
    "description": "Deal 4 dark damage",
    "upgradedDescription": "Deal 6 dark damage"
  },
  "poison_x_apply": {
    "name": "Poison Dart",
    "description": "Deal 4 dark damage · Apply 3 Poison",
    "upgradedDescription": "Deal 6 dark damage · Apply 5 Poison"
  },
  "poison_x_aoe": {
    "name": "Spore Cloud",
    "description": "Deal 8 dark damage to all enemies",
    "upgradedDescription": "Deal 11 dark damage to all enemies"
  },
  "poison_x_heavy": {
    "name": "Deadly Infusion",
    "description": "Deal 8 dark damage · Apply 6 Poison",
    "upgradedDescription": "Deal 11 dark damage · Apply 9 Poison"
  },
  "poison_x_vuln": {
    "name": "Enfeebling Venom",
    "description": "Deal 8 dark damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 dark damage · Apply 3 Vulnerable"
  },
  "poison_x_scaler": {
    "name": "Toxic Crescendo",
    "description": "Deal 3 dark damage · +2 damage per stack of Poison on the target",
    "upgradedDescription": "Deal 5 dark damage · +3 damage per stack of Poison on the target"
  },
  "poison_x_armed": {
    "name": "Antidote Shield",
    "description": "Deal 10 dark damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 dark damage · Gain 14 Block"
  },
  "poison_x_multi": {
    "name": "Cascade of Needles",
    "description": "Deal 4 dark damage × 3",
    "upgradedDescription": "Deal 6 dark damage × 3"
  },
  "poison_x_finish": {
    "name": "Final Drop",
    "description": "Deal 18 dark damage",
    "upgradedDescription": "Deal 25 dark damage"
  },
  "poison_x_xcost": {
    "name": "Toxic Volley",
    "description": "Deal 7 dark damage per Energy spent",
    "upgradedDescription": "Deal 10 dark damage per Energy spent"
  },
  "poison_x_bigaoe": {
    "name": "Plague Storm",
    "description": "Deal 16 dark damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 dark damage to all enemies · Exhaust"
  },
  "poison_x_block1": {
    "name": "Herbalist's Mask",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "poison_x_blockdraw": {
    "name": "Alchemist's Kit",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "poison_x_heal": {
    "name": "Antidote",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "poison_x_retain": {
    "name": "Dense Mist",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "poison_x_weaken": {
    "name": "Paralytic",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "poison_x_draw": {
    "name": "Herb Gatherer",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "poison_x_energy": {
    "name": "Rapid Synthesis",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "poison_x_strength": {
    "name": "Venom Tempering",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "poison_x_dexterity": {
    "name": "Light Footfall",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "execution_x_atk1": {
    "name": "Precision Strike",
    "description": "Deal 7 damage",
    "upgradedDescription": "Deal 10 damage"
  },
  "execution_x_atk2": {
    "name": "Summary Execution",
    "description": "Deal 14 damage",
    "upgradedDescription": "Deal 19 damage"
  },
  "execution_x_cheap": {
    "name": "Swift Blade",
    "description": "Deal 4 damage",
    "upgradedDescription": "Deal 6 damage"
  },
  "execution_x_apply": {
    "name": "Mark of Death",
    "description": "Deal 4 damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 6 damage · Apply 3 Vulnerable"
  },
  "execution_x_aoe": {
    "name": "Verdict Hail",
    "description": "Deal 8 damage to all enemies",
    "upgradedDescription": "Deal 11 damage to all enemies"
  },
  "execution_x_heavy": {
    "name": "Executioner's Order",
    "description": "Deal 8 damage · Apply 4 Vulnerable",
    "upgradedDescription": "Deal 11 damage · Apply 5 Vulnerable"
  },
  "execution_x_vuln": {
    "name": "Weak Point",
    "description": "Deal 8 damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 damage · Apply 3 Vulnerable"
  },
  "execution_x_scaler": {
    "name": "Reckoning",
    "description": "Deal 6 damage · +5 damage to your next attack",
    "upgradedDescription": "Deal 9 damage · +7 damage to your next attack"
  },
  "execution_x_armed": {
    "name": "Feint and Strike",
    "description": "Deal 10 damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 damage · Gain 14 Block"
  },
  "execution_x_multi": {
    "name": "Triple Strike",
    "description": "Deal 4 damage × 3",
    "upgradedDescription": "Deal 6 damage × 3"
  },
  "execution_x_finish": {
    "name": "Last Breath",
    "description": "Deal 18 damage",
    "upgradedDescription": "Deal 25 damage"
  },
  "execution_x_xcost": {
    "name": "Dance of Death",
    "description": "Deal 7 damage per Energy spent",
    "upgradedDescription": "Deal 10 damage per Energy spent"
  },
  "execution_x_bigaoe": {
    "name": "Hour of Reckoning",
    "description": "Deal 16 damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 damage to all enemies · Exhaust"
  },
  "execution_x_block1": {
    "name": "Parry",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "execution_x_blockdraw": {
    "name": "Silent Step",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "execution_x_heal": {
    "name": "Cold Calculation",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "execution_x_retain": {
    "name": "Shadow Armor",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "execution_x_weaken": {
    "name": "Chilling Gaze",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "execution_x_draw": {
    "name": "Preparation",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "execution_x_energy": {
    "name": "Moment of Composure",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "execution_x_strength": {
    "name": "Steel Resolve",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "execution_x_dexterity": {
    "name": "Honed Reflexes",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "exorcism_x_atk1": {
    "name": "Holy Flame",
    "description": "Deal 7 fire damage",
    "upgradedDescription": "Deal 10 fire damage"
  },
  "exorcism_x_atk2": {
    "name": "Fiery Verdict",
    "description": "Deal 14 fire damage",
    "upgradedDescription": "Deal 19 fire damage"
  },
  "exorcism_x_cheap": {
    "name": "Spark of Faith",
    "description": "Deal 4 fire damage",
    "upgradedDescription": "Deal 6 fire damage"
  },
  "exorcism_x_apply": {
    "name": "Brand of Darkness",
    "description": "Deal 4 fire damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 6 fire damage · Apply 3 Vulnerable"
  },
  "exorcism_x_aoe": {
    "name": "Purging Fire",
    "description": "Deal 8 fire damage to all enemies",
    "upgradedDescription": "Deal 11 fire damage to all enemies"
  },
  "exorcism_x_heavy": {
    "name": "Sacrificial Altar",
    "description": "Deal 8 fire damage · Apply 4 Vulnerable",
    "upgradedDescription": "Deal 11 fire damage · Apply 5 Vulnerable"
  },
  "exorcism_x_vuln": {
    "name": "Denunciation",
    "description": "Deal 8 fire damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 fire damage · Apply 3 Vulnerable"
  },
  "exorcism_x_scaler": {
    "name": "Judging Hand",
    "description": "Deal 6 fire damage · +5 damage to your next attack",
    "upgradedDescription": "Deal 9 fire damage · +7 damage to your next attack"
  },
  "exorcism_x_armed": {
    "name": "Shield and Flame",
    "description": "Deal 10 fire damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 fire damage · Gain 14 Block"
  },
  "exorcism_x_multi": {
    "name": "Three Prayers",
    "description": "Deal 4 fire damage × 3",
    "upgradedDescription": "Deal 6 fire damage × 3"
  },
  "exorcism_x_finish": {
    "name": "Last Rites",
    "description": "Deal 18 fire damage",
    "upgradedDescription": "Deal 25 fire damage"
  },
  "exorcism_x_xcost": {
    "name": "Wrath of Heaven",
    "description": "Deal 7 fire damage per Energy spent",
    "upgradedDescription": "Deal 10 fire damage per Energy spent"
  },
  "exorcism_x_bigaoe": {
    "name": "Heaven's Judgment",
    "description": "Deal 16 fire damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 fire damage to all enemies · Exhaust"
  },
  "exorcism_x_block1": {
    "name": "Hallowed Shield",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "exorcism_x_blockdraw": {
    "name": "Quiet Prayer",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "exorcism_x_heal": {
    "name": "Healing Light",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "exorcism_x_retain": {
    "name": "Unbroken Faith",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "exorcism_x_weaken": {
    "name": "Renunciation",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "exorcism_x_draw": {
    "name": "Revelation",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "exorcism_x_energy": {
    "name": "Divine Insight",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "exorcism_x_strength": {
    "name": "Zeal of Faith",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "exorcism_x_dexterity": {
    "name": "Blessed Stance",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "healing_x_atk1": {
    "name": "Ray of Light",
    "description": "Deal 7 fire damage",
    "upgradedDescription": "Deal 10 fire damage"
  },
  "healing_x_atk2": {
    "name": "Radiance",
    "description": "Deal 14 fire damage",
    "upgradedDescription": "Deal 19 fire damage"
  },
  "healing_x_cheap": {
    "name": "Touch of Light",
    "description": "Deal 4 fire damage",
    "upgradedDescription": "Deal 6 fire damage"
  },
  "healing_x_apply": {
    "name": "Purifying Burn",
    "description": "Deal 4 fire damage · Apply 2 Weak",
    "upgradedDescription": "Deal 6 fire damage · Apply 3 Weak"
  },
  "healing_x_aoe": {
    "name": "Wave of Light",
    "description": "Deal 8 fire damage to all enemies",
    "upgradedDescription": "Deal 11 fire damage to all enemies"
  },
  "healing_x_heavy": {
    "name": "Healing Font",
    "description": "Deal 8 fire damage · Apply 4 Weak",
    "upgradedDescription": "Deal 11 fire damage · Apply 5 Weak"
  },
  "healing_x_vuln": {
    "name": "Revealing Light",
    "description": "Deal 8 fire damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 fire damage · Apply 3 Vulnerable"
  },
  "healing_x_scaler": {
    "name": "Healer's Retribution",
    "description": "Deal 6 fire damage · +8 damage if you have Block",
    "upgradedDescription": "Deal 9 fire damage · +11 damage if you have Block"
  },
  "healing_x_armed": {
    "name": "Shield of Mercy",
    "description": "Deal 10 fire damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 fire damage · Gain 14 Block"
  },
  "healing_x_multi": {
    "name": "Radiant Volley",
    "description": "Deal 4 fire damage × 3",
    "upgradedDescription": "Deal 6 fire damage × 3"
  },
  "healing_x_finish": {
    "name": "Final Communion",
    "description": "Deal 18 fire damage",
    "upgradedDescription": "Deal 25 fire damage"
  },
  "healing_x_xcost": {
    "name": "Dawn's Radiance",
    "description": "Deal 7 fire damage per Energy spent",
    "upgradedDescription": "Deal 10 fire damage per Energy spent"
  },
  "healing_x_bigaoe": {
    "name": "Heavenly Grace",
    "description": "Deal 16 fire damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 fire damage to all enemies · Exhaust"
  },
  "healing_x_block1": {
    "name": "Cloak of Light",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "healing_x_blockdraw": {
    "name": "Quiet Blessing",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "healing_x_heal": {
    "name": "Gift of Life",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "healing_x_retain": {
    "name": "Unyielding Ward",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "healing_x_weaken": {
    "name": "Corruption's Weakness",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "healing_x_draw": {
    "name": "Confession",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "healing_x_energy": {
    "name": "Draught of Light",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "healing_x_strength": {
    "name": "Heaven's Mercy",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "healing_x_dexterity": {
    "name": "Heart at Peace",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "buffs_x_atk1": {
    "name": "Strike of Faith",
    "description": "Deal 7 fire damage",
    "upgradedDescription": "Deal 10 fire damage"
  },
  "buffs_x_atk2": {
    "name": "Blessed Blade",
    "description": "Deal 14 fire damage",
    "upgradedDescription": "Deal 19 fire damage"
  },
  "buffs_x_cheap": {
    "name": "Tiny Spark",
    "description": "Deal 4 fire damage",
    "upgradedDescription": "Deal 6 fire damage"
  },
  "buffs_x_apply": {
    "name": "Mark of Weakness",
    "description": "Deal 4 fire damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 6 fire damage · Apply 3 Vulnerable"
  },
  "buffs_x_aoe": {
    "name": "Flame Wave",
    "description": "Deal 8 fire damage to all enemies",
    "upgradedDescription": "Deal 11 fire damage to all enemies"
  },
  "buffs_x_heavy": {
    "name": "Blazing Prayer",
    "description": "Deal 8 fire damage · Apply 4 Vulnerable",
    "upgradedDescription": "Deal 11 fire damage · Apply 5 Vulnerable"
  },
  "buffs_x_vuln": {
    "name": "Mark of Vulnerability",
    "description": "Deal 8 fire damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 fire damage · Apply 3 Vulnerable"
  },
  "buffs_x_scaler": {
    "name": "Empowered Strike",
    "description": "Deal 6 fire damage · +5 damage to your next attack",
    "upgradedDescription": "Deal 9 fire damage · +7 damage to your next attack"
  },
  "buffs_x_armed": {
    "name": "Shield and Blade",
    "description": "Deal 10 fire damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 fire damage · Gain 14 Block"
  },
  "buffs_x_multi": {
    "name": "Triple Blessing",
    "description": "Deal 4 fire damage × 3",
    "upgradedDescription": "Deal 6 fire damage × 3"
  },
  "buffs_x_finish": {
    "name": "Heavenspire Fire",
    "description": "Deal 18 fire damage",
    "upgradedDescription": "Deal 25 fire damage"
  },
  "buffs_x_xcost": {
    "name": "Surge of Strength",
    "description": "Deal 7 fire damage per Energy spent",
    "upgradedDescription": "Deal 10 fire damage per Energy spent"
  },
  "buffs_x_bigaoe": {
    "name": "Ascension",
    "description": "Deal 16 fire damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 fire damage to all enemies · Exhaust"
  },
  "buffs_x_block1": {
    "name": "Ward",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "buffs_x_blockdraw": {
    "name": "Gentle Blessing",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "buffs_x_heal": {
    "name": "Strength of Faith",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "buffs_x_retain": {
    "name": "Bastion of Prayer",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "buffs_x_weaken": {
    "name": "Enfeeble",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "buffs_x_draw": {
    "name": "Surge of Faith",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "buffs_x_energy": {
    "name": "Renewed Might",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "buffs_x_strength": {
    "name": "Gift of Might",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "buffs_x_dexterity": {
    "name": "Gift of Fortitude",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "fire_dragon_x_atk1": {
    "name": "Scorching Bite",
    "description": "Deal 7 fire damage",
    "upgradedDescription": "Deal 10 fire damage"
  },
  "fire_dragon_x_atk2": {
    "name": "Dragonfire",
    "description": "Deal 14 fire damage",
    "upgradedDescription": "Deal 19 fire damage"
  },
  "fire_dragon_x_cheap": {
    "name": "Dragon's Spark",
    "description": "Deal 4 fire damage",
    "upgradedDescription": "Deal 6 fire damage"
  },
  "fire_dragon_x_apply": {
    "name": "Scalding Flame",
    "description": "Deal 4 fire damage · Apply 3 Burn",
    "upgradedDescription": "Deal 6 fire damage · Apply 5 Burn"
  },
  "fire_dragon_x_aoe": {
    "name": "Rain of Fire",
    "description": "Deal 8 fire damage to all enemies",
    "upgradedDescription": "Deal 11 fire damage to all enemies"
  },
  "fire_dragon_x_heavy": {
    "name": "Blazing Maw",
    "description": "Deal 8 fire damage · Apply 6 Burn",
    "upgradedDescription": "Deal 11 fire damage · Apply 9 Burn"
  },
  "fire_dragon_x_vuln": {
    "name": "Red-Hot Scales",
    "description": "Deal 8 fire damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 fire damage · Apply 3 Vulnerable"
  },
  "fire_dragon_x_scaler": {
    "name": "Dragon's Vengeance",
    "description": "Deal 4 fire damage · +30% of your missing HP as damage",
    "upgradedDescription": "Deal 6 fire damage · +40% of your missing HP as damage"
  },
  "fire_dragon_x_armed": {
    "name": "Blazing Armor",
    "description": "Deal 10 fire damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 fire damage · Gain 14 Block"
  },
  "fire_dragon_x_multi": {
    "name": "Triple Flare",
    "description": "Deal 4 fire damage × 3",
    "upgradedDescription": "Deal 6 fire damage × 3"
  },
  "fire_dragon_x_finish": {
    "name": "Immolation",
    "description": "Deal 18 fire damage",
    "upgradedDescription": "Deal 25 fire damage"
  },
  "fire_dragon_x_xcost": {
    "name": "Fire Vortex",
    "description": "Deal 7 fire damage per Energy spent",
    "upgradedDescription": "Deal 10 fire damage per Energy spent"
  },
  "fire_dragon_x_bigaoe": {
    "name": "Fire Apocalypse",
    "description": "Deal 16 fire damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 fire damage to all enemies · Exhaust"
  },
  "fire_dragon_x_block1": {
    "name": "Scaled Shield",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "fire_dragon_x_blockdraw": {
    "name": "Ash Mantle",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "fire_dragon_x_heal": {
    "name": "Blood Heat",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "fire_dragon_x_retain": {
    "name": "Wall of Embers",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "fire_dragon_x_weaken": {
    "name": "Smokescreen",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "fire_dragon_x_draw": {
    "name": "Dragon's Roar",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "fire_dragon_x_energy": {
    "name": "Inhale the Flame",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "fire_dragon_x_strength": {
    "name": "Dragon's Fury",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "fire_dragon_x_dexterity": {
    "name": "Dragonscale",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "ice_dragon_x_atk1": {
    "name": "Frostbite",
    "description": "Deal 7 ice damage",
    "upgradedDescription": "Deal 10 ice damage"
  },
  "ice_dragon_x_atk2": {
    "name": "Frost Exhalation",
    "description": "Deal 14 ice damage",
    "upgradedDescription": "Deal 19 ice damage"
  },
  "ice_dragon_x_cheap": {
    "name": "Ice Needle",
    "description": "Deal 4 ice damage",
    "upgradedDescription": "Deal 6 ice damage"
  },
  "ice_dragon_x_apply": {
    "name": "Chill",
    "description": "Deal 4 ice damage · Apply 2 Weak",
    "upgradedDescription": "Deal 6 ice damage · Apply 3 Weak"
  },
  "ice_dragon_x_aoe": {
    "name": "Ice Storm",
    "description": "Deal 8 ice damage to all enemies",
    "upgradedDescription": "Deal 11 ice damage to all enemies"
  },
  "ice_dragon_x_heavy": {
    "name": "Grip of Frost",
    "description": "Deal 8 ice damage · Apply 4 Weak",
    "upgradedDescription": "Deal 11 ice damage · Apply 5 Weak"
  },
  "ice_dragon_x_vuln": {
    "name": "Brittle Ice",
    "description": "Deal 8 ice damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 ice damage · Apply 3 Vulnerable"
  },
  "ice_dragon_x_scaler": {
    "name": "Frost Spike",
    "description": "Deal 6 ice damage · +8 damage if you have Block",
    "upgradedDescription": "Deal 9 ice damage · +11 damage if you have Block"
  },
  "ice_dragon_x_armed": {
    "name": "Frost Carapace",
    "description": "Deal 10 ice damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 ice damage · Gain 14 Block"
  },
  "ice_dragon_x_multi": {
    "name": "Hail of Shards",
    "description": "Deal 4 ice damage × 3",
    "upgradedDescription": "Deal 6 ice damage × 3"
  },
  "ice_dragon_x_finish": {
    "name": "Deep Permafrost",
    "description": "Deal 18 ice damage",
    "upgradedDescription": "Deal 25 ice damage"
  },
  "ice_dragon_x_xcost": {
    "name": "Blizzard",
    "description": "Deal 7 ice damage per Energy spent",
    "upgradedDescription": "Deal 10 ice damage per Energy spent"
  },
  "ice_dragon_x_bigaoe": {
    "name": "Glacial Collapse",
    "description": "Deal 16 ice damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 ice damage to all enemies · Exhaust"
  },
  "ice_dragon_x_block1": {
    "name": "Snow Shield",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "ice_dragon_x_blockdraw": {
    "name": "Hoarfrost",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "ice_dragon_x_heal": {
    "name": "Cold Blood",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "ice_dragon_x_retain": {
    "name": "Ice Wall",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "ice_dragon_x_weaken": {
    "name": "Numbness",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "ice_dragon_x_draw": {
    "name": "Breath of Winter",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "ice_dragon_x_energy": {
    "name": "Inhale the Frost",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "ice_dragon_x_strength": {
    "name": "Soulfreeze",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "ice_dragon_x_dexterity": {
    "name": "Frostscale",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "black_dragon_x_atk1": {
    "name": "Bite of Darkness",
    "description": "Deal 7 dark damage",
    "upgradedDescription": "Deal 10 dark damage"
  },
  "black_dragon_x_atk2": {
    "name": "Black Flame",
    "description": "Deal 14 dark damage",
    "upgradedDescription": "Deal 19 dark damage"
  },
  "black_dragon_x_cheap": {
    "name": "Claw",
    "description": "Deal 4 dark damage",
    "upgradedDescription": "Deal 6 dark damage"
  },
  "black_dragon_x_apply": {
    "name": "Black Venom",
    "description": "Deal 4 dark damage · Apply 3 Poison",
    "upgradedDescription": "Deal 6 dark damage · Apply 5 Poison"
  },
  "black_dragon_x_aoe": {
    "name": "Abyssal Mist",
    "description": "Deal 8 dark damage to all enemies",
    "upgradedDescription": "Deal 11 dark damage to all enemies"
  },
  "black_dragon_x_heavy": {
    "name": "Acid Breath",
    "description": "Deal 8 dark damage · Apply 6 Poison",
    "upgradedDescription": "Deal 11 dark damage · Apply 9 Poison"
  },
  "black_dragon_x_vuln": {
    "name": "Fragile Darkness",
    "description": "Deal 8 dark damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 dark damage · Apply 3 Vulnerable"
  },
  "black_dragon_x_scaler": {
    "name": "Decay",
    "description": "Deal 3 dark damage · +2 damage per stack of Poison on the target",
    "upgradedDescription": "Deal 5 dark damage · +3 damage per stack of Poison on the target"
  },
  "black_dragon_x_armed": {
    "name": "Shadow Scales",
    "description": "Deal 10 dark damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 dark damage · Gain 14 Block"
  },
  "black_dragon_x_multi": {
    "name": "Night Claws",
    "description": "Deal 4 dark damage × 3",
    "upgradedDescription": "Deal 6 dark damage × 3"
  },
  "black_dragon_x_finish": {
    "name": "Devouring",
    "description": "Deal 18 dark damage",
    "upgradedDescription": "Deal 25 dark damage"
  },
  "black_dragon_x_xcost": {
    "name": "Black Storm",
    "description": "Deal 7 dark damage per Energy spent",
    "upgradedDescription": "Deal 10 dark damage per Energy spent"
  },
  "black_dragon_x_bigaoe": {
    "name": "Dragon Eclipse",
    "description": "Deal 16 dark damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 dark damage to all enemies · Exhaust"
  },
  "black_dragon_x_block1": {
    "name": "Gloom Mantle",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "black_dragon_x_blockdraw": {
    "name": "Deep Shadow",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "black_dragon_x_heal": {
    "name": "Dark Regeneration",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "black_dragon_x_retain": {
    "name": "Abyssal Bastion",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "black_dragon_x_weaken": {
    "name": "Chilling Darkness",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "black_dragon_x_draw": {
    "name": "Whisper of the Abyss",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "black_dragon_x_energy": {
    "name": "Devour the Light",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "black_dragon_x_strength": {
    "name": "Dark Fury",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "black_dragon_x_dexterity": {
    "name": "Nightscale",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "fists_x_atk1": {
    "name": "Straight Punch",
    "description": "Deal 7 damage",
    "upgradedDescription": "Deal 10 damage"
  },
  "fists_x_atk2": {
    "name": "Crushing Hook",
    "description": "Deal 14 damage",
    "upgradedDescription": "Deal 19 damage"
  },
  "fists_x_cheap": {
    "name": "Jab",
    "description": "Deal 4 damage",
    "upgradedDescription": "Deal 6 damage"
  },
  "fists_x_apply": {
    "name": "Knuckle Slash",
    "description": "Deal 4 damage · Apply 3 Bleed",
    "upgradedDescription": "Deal 6 damage · Apply 5 Bleed"
  },
  "fists_x_aoe": {
    "name": "Shockwave",
    "description": "Deal 8 damage to all enemies",
    "upgradedDescription": "Deal 11 damage to all enemies"
  },
  "fists_x_heavy": {
    "name": "Bloody Fist",
    "description": "Deal 8 damage · Apply 6 Bleed",
    "upgradedDescription": "Deal 11 damage · Apply 9 Bleed"
  },
  "fists_x_vuln": {
    "name": "Weak Link",
    "description": "Deal 8 damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 damage · Apply 3 Vulnerable"
  },
  "fists_x_scaler": {
    "name": "Flash of Rage",
    "description": "Deal 4 damage · +30% of your missing HP as damage",
    "upgradedDescription": "Deal 6 damage · +40% of your missing HP as damage"
  },
  "fists_x_armed": {
    "name": "Punch and Block",
    "description": "Deal 10 damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 damage · Gain 14 Block"
  },
  "fists_x_multi": {
    "name": "Hook Flurry",
    "description": "Deal 4 damage × 3",
    "upgradedDescription": "Deal 6 damage × 3"
  },
  "fists_x_finish": {
    "name": "Knockout",
    "description": "Deal 18 damage",
    "upgradedDescription": "Deal 25 damage"
  },
  "fists_x_xcost": {
    "name": "Fist Vortex",
    "description": "Deal 7 damage per Energy spent",
    "upgradedDescription": "Deal 10 damage per Energy spent"
  },
  "fists_x_bigaoe": {
    "name": "Earthquake",
    "description": "Deal 16 damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 damage to all enemies · Exhaust"
  },
  "fists_x_block1": {
    "name": "Fist Guard",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "fists_x_blockdraw": {
    "name": "Fighter's Breath",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "fists_x_heal": {
    "name": "Fighter's Endurance",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "fists_x_retain": {
    "name": "Iron Stance",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "fists_x_weaken": {
    "name": "Intimidation",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "fists_x_draw": {
    "name": "Warm-Up",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "fists_x_energy": {
    "name": "Adrenaline",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "fists_x_strength": {
    "name": "Fighting Spirit",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "fists_x_dexterity": {
    "name": "Tempered Knuckles",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "greatsword_x_atk1": {
    "name": "Cleaving Strike",
    "description": "Deal 7 damage",
    "upgradedDescription": "Deal 10 damage"
  },
  "greatsword_x_atk2": {
    "name": "Heavy Swing",
    "description": "Deal 14 damage",
    "upgradedDescription": "Deal 19 damage"
  },
  "greatsword_x_cheap": {
    "name": "Quick Slash",
    "description": "Deal 4 damage",
    "upgradedDescription": "Deal 6 damage"
  },
  "greatsword_x_apply": {
    "name": "Deep Cleave",
    "description": "Deal 4 damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 6 damage · Apply 3 Vulnerable"
  },
  "greatsword_x_aoe": {
    "name": "Broad Sweep",
    "description": "Deal 8 damage to all enemies",
    "upgradedDescription": "Deal 11 damage to all enemies"
  },
  "greatsword_x_heavy": {
    "name": "Bloody Slash",
    "description": "Deal 8 damage · Apply 4 Vulnerable",
    "upgradedDescription": "Deal 11 damage · Apply 5 Vulnerable"
  },
  "greatsword_x_vuln": {
    "name": "Armor Piercer",
    "description": "Deal 8 damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 damage · Apply 3 Vulnerable"
  },
  "greatsword_x_scaler": {
    "name": "Steel Fury",
    "description": "Deal 6 damage · +5 damage to your next attack",
    "upgradedDescription": "Deal 9 damage · +7 damage to your next attack"
  },
  "greatsword_x_armed": {
    "name": "Slash and Shield",
    "description": "Deal 10 damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 damage · Gain 14 Block"
  },
  "greatsword_x_multi": {
    "name": "Triple Swing",
    "description": "Deal 4 damage × 3",
    "upgradedDescription": "Deal 6 damage × 3"
  },
  "greatsword_x_finish": {
    "name": "Executioner's Strike",
    "description": "Deal 18 damage",
    "upgradedDescription": "Deal 25 damage"
  },
  "greatsword_x_xcost": {
    "name": "Steel Vortex",
    "description": "Deal 7 damage per Energy spent",
    "upgradedDescription": "Deal 10 damage per Energy spent"
  },
  "greatsword_x_bigaoe": {
    "name": "Worldbreaker",
    "description": "Deal 16 damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 damage to all enemies · Exhaust"
  },
  "greatsword_x_block1": {
    "name": "Lean on the Blade",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "greatsword_x_blockdraw": {
    "name": "Warrior's Exhale",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "greatsword_x_heal": {
    "name": "Respite",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "greatsword_x_retain": {
    "name": "Wall of Steel",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "greatsword_x_weaken": {
    "name": "Menacing Roar",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "greatsword_x_draw": {
    "name": "Cry of Heavy Steel",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "greatsword_x_energy": {
    "name": "Momentum",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "greatsword_x_strength": {
    "name": "Blade's Might",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "greatsword_x_dexterity": {
    "name": "Tempered Steel",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "wand_shield_x_atk1": {
    "name": "Wand Strike",
    "description": "Deal 7 damage",
    "upgradedDescription": "Deal 10 damage"
  },
  "wand_shield_x_atk2": {
    "name": "Shield Thrust",
    "description": "Deal 14 damage",
    "upgradedDescription": "Deal 19 damage"
  },
  "wand_shield_x_cheap": {
    "name": "Wand Jab",
    "description": "Deal 4 damage",
    "upgradedDescription": "Deal 6 damage"
  },
  "wand_shield_x_apply": {
    "name": "Stunning Shield",
    "description": "Deal 4 damage · Apply 2 Weak",
    "upgradedDescription": "Deal 6 damage · Apply 3 Weak"
  },
  "wand_shield_x_aoe": {
    "name": "Shield Wave",
    "description": "Deal 8 damage to all enemies",
    "upgradedDescription": "Deal 11 damage to all enemies"
  },
  "wand_shield_x_heavy": {
    "name": "Power Shove",
    "description": "Deal 8 damage · Apply 4 Weak",
    "upgradedDescription": "Deal 11 damage · Apply 5 Weak"
  },
  "wand_shield_x_vuln": {
    "name": "Breach in Guard",
    "description": "Deal 8 damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 damage · Apply 3 Vulnerable"
  },
  "wand_shield_x_scaler": {
    "name": "Strike from Cover",
    "description": "Deal 6 damage · +8 damage if you have Block",
    "upgradedDescription": "Deal 9 damage · +11 damage if you have Block"
  },
  "wand_shield_x_armed": {
    "name": "Shield and Wand",
    "description": "Deal 10 damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 damage · Gain 14 Block"
  },
  "wand_shield_x_multi": {
    "name": "Double Shove",
    "description": "Deal 4 damage × 3",
    "upgradedDescription": "Deal 6 damage × 3"
  },
  "wand_shield_x_finish": {
    "name": "Crushing Shield",
    "description": "Deal 18 damage",
    "upgradedDescription": "Deal 25 damage"
  },
  "wand_shield_x_xcost": {
    "name": "Battering Ram",
    "description": "Deal 7 damage per Energy spent",
    "upgradedDescription": "Deal 10 damage per Energy spent"
  },
  "wand_shield_x_bigaoe": {
    "name": "Fall of the Bastion",
    "description": "Deal 16 damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 damage to all enemies · Exhaust"
  },
  "wand_shield_x_block1": {
    "name": "Raise Shield",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "wand_shield_x_blockdraw": {
    "name": "Take Cover",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "wand_shield_x_heal": {
    "name": "Recuperation",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "wand_shield_x_retain": {
    "name": "Fortress Wall",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "wand_shield_x_weaken": {
    "name": "Stun",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "wand_shield_x_draw": {
    "name": "Mentor's Wand",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "wand_shield_x_energy": {
    "name": "Gather Strength",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "wand_shield_x_strength": {
    "name": "Tempered Shield",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "wand_shield_x_dexterity": {
    "name": "Shieldbearer's Drill",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "darkness_x_atk1": {
    "name": "Dark Arrow",
    "description": "Deal 7 dark damage",
    "upgradedDescription": "Deal 10 dark damage"
  },
  "darkness_x_atk2": {
    "name": "Wave of Darkness",
    "description": "Deal 14 dark damage",
    "upgradedDescription": "Deal 19 dark damage"
  },
  "darkness_x_cheap": {
    "name": "Shadow",
    "description": "Deal 4 dark damage",
    "upgradedDescription": "Deal 6 dark damage"
  },
  "darkness_x_apply": {
    "name": "Curse of Darkness",
    "description": "Deal 4 dark damage · Apply 2 Weak",
    "upgradedDescription": "Deal 6 dark damage · Apply 3 Weak"
  },
  "darkness_x_aoe": {
    "name": "Gloom Storm",
    "description": "Deal 8 dark damage to all enemies",
    "upgradedDescription": "Deal 11 dark damage to all enemies"
  },
  "darkness_x_heavy": {
    "name": "Light Absorption",
    "description": "Deal 8 dark damage · Apply 4 Weak",
    "upgradedDescription": "Deal 11 dark damage · Apply 5 Weak"
  },
  "darkness_x_vuln": {
    "name": "Mark of Darkness",
    "description": "Deal 8 dark damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 dark damage · Apply 3 Vulnerable"
  },
  "darkness_x_scaler": {
    "name": "Dark Resonance",
    "description": "Deal 6 dark damage · +5 damage to your next attack",
    "upgradedDescription": "Deal 9 dark damage · +7 damage to your next attack"
  },
  "darkness_x_armed": {
    "name": "Shadow Shield",
    "description": "Deal 10 dark damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 dark damage · Gain 14 Block"
  },
  "darkness_x_multi": {
    "name": "Three Shadows",
    "description": "Deal 4 dark damage × 3",
    "upgradedDescription": "Deal 6 dark damage × 3"
  },
  "darkness_x_finish": {
    "name": "Fall into Darkness",
    "description": "Deal 18 dark damage",
    "upgradedDescription": "Deal 25 dark damage"
  },
  "darkness_x_xcost": {
    "name": "Black Hole",
    "description": "Deal 7 dark damage per Energy spent",
    "upgradedDescription": "Deal 10 dark damage per Energy spent"
  },
  "darkness_x_bigaoe": {
    "name": "Midnight",
    "description": "Deal 16 dark damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 dark damage to all enemies · Exhaust"
  },
  "darkness_x_block1": {
    "name": "Shroud of Gloom",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "darkness_x_blockdraw": {
    "name": "Veil of Darkness",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "darkness_x_heal": {
    "name": "Dark Gift",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "darkness_x_retain": {
    "name": "Night Bastion",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "darkness_x_weaken": {
    "name": "Whisper of Fear",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "darkness_x_draw": {
    "name": "Deepening Darkness",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "darkness_x_energy": {
    "name": "Dark Ritual",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "darkness_x_strength": {
    "name": "Rule of Darkness",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "darkness_x_dexterity": {
    "name": "Shadow Charm",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "water_x_atk1": {
    "name": "Water Lash",
    "description": "Deal 7 ice damage",
    "upgradedDescription": "Deal 10 ice damage"
  },
  "water_x_atk2": {
    "name": "Surf Surge",
    "description": "Deal 14 ice damage",
    "upgradedDescription": "Deal 19 ice damage"
  },
  "water_x_cheap": {
    "name": "Splash",
    "description": "Deal 4 ice damage",
    "upgradedDescription": "Deal 6 ice damage"
  },
  "water_x_apply": {
    "name": "Ice Drop",
    "description": "Deal 4 ice damage · Apply 2 Weak",
    "upgradedDescription": "Deal 6 ice damage · Apply 3 Weak"
  },
  "water_x_aoe": {
    "name": "Ice Rain",
    "description": "Deal 8 ice damage to all enemies",
    "upgradedDescription": "Deal 11 ice damage to all enemies"
  },
  "water_x_heavy": {
    "name": "Inundation",
    "description": "Deal 8 ice damage · Apply 4 Weak",
    "upgradedDescription": "Deal 11 ice damage · Apply 5 Weak"
  },
  "water_x_vuln": {
    "name": "Erosion",
    "description": "Deal 8 ice damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 ice damage · Apply 3 Vulnerable"
  },
  "water_x_scaler": {
    "name": "Waterspike",
    "description": "Deal 6 ice damage · +8 damage if you have Block",
    "upgradedDescription": "Deal 9 ice damage · +11 damage if you have Block"
  },
  "water_x_armed": {
    "name": "Water Shield",
    "description": "Deal 10 ice damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 ice damage · Gain 14 Block"
  },
  "water_x_multi": {
    "name": "Three Waves",
    "description": "Deal 4 ice damage × 3",
    "upgradedDescription": "Deal 6 ice damage × 3"
  },
  "water_x_finish": {
    "name": "Tsunami",
    "description": "Deal 18 ice damage",
    "upgradedDescription": "Deal 25 ice damage"
  },
  "water_x_xcost": {
    "name": "Maelstrom",
    "description": "Deal 7 ice damage per Energy spent",
    "upgradedDescription": "Deal 10 ice damage per Energy spent"
  },
  "water_x_bigaoe": {
    "name": "Deluge",
    "description": "Deal 16 ice damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 ice damage to all enemies · Exhaust"
  },
  "water_x_block1": {
    "name": "Water Wall",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "water_x_blockdraw": {
    "name": "Dripping Water",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "water_x_heal": {
    "name": "Living Water",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "water_x_retain": {
    "name": "Ice Dome",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "water_x_weaken": {
    "name": "Mist",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "water_x_draw": {
    "name": "Current",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "water_x_energy": {
    "name": "Tide of Energy",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "water_x_strength": {
    "name": "Ocean's Might",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "water_x_dexterity": {
    "name": "Fluid Grace",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "earth_x_atk1": {
    "name": "Stone Fist",
    "description": "Deal 7 damage",
    "upgradedDescription": "Deal 10 damage"
  },
  "earth_x_atk2": {
    "name": "Mountain Collapse",
    "description": "Deal 14 damage",
    "upgradedDescription": "Deal 19 damage"
  },
  "earth_x_cheap": {
    "name": "Pebble",
    "description": "Deal 4 damage",
    "upgradedDescription": "Deal 6 damage"
  },
  "earth_x_apply": {
    "name": "Scree",
    "description": "Deal 4 damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 6 damage · Apply 3 Vulnerable"
  },
  "earth_x_aoe": {
    "name": "Earth Tremor",
    "description": "Deal 8 damage to all enemies",
    "upgradedDescription": "Deal 11 damage to all enemies"
  },
  "earth_x_heavy": {
    "name": "Deep Pressure",
    "description": "Deal 8 damage · Apply 4 Vulnerable",
    "upgradedDescription": "Deal 11 damage · Apply 5 Vulnerable"
  },
  "earth_x_vuln": {
    "name": "Armor Fissure",
    "description": "Deal 8 damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 damage · Apply 3 Vulnerable"
  },
  "earth_x_scaler": {
    "name": "Rock Strike",
    "description": "Deal 6 damage · +8 damage if you have Block",
    "upgradedDescription": "Deal 9 damage · +11 damage if you have Block"
  },
  "earth_x_armed": {
    "name": "Stone Skin",
    "description": "Deal 10 damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 damage · Gain 14 Block"
  },
  "earth_x_multi": {
    "name": "Stone Hail",
    "description": "Deal 4 damage × 3",
    "upgradedDescription": "Deal 6 damage × 3"
  },
  "earth_x_finish": {
    "name": "Avalanche",
    "description": "Deal 18 damage",
    "upgradedDescription": "Deal 25 damage"
  },
  "earth_x_xcost": {
    "name": "Weight of Mountains",
    "description": "Deal 7 damage per Energy spent",
    "upgradedDescription": "Deal 10 damage per Energy spent"
  },
  "earth_x_bigaoe": {
    "name": "Rift",
    "description": "Deal 16 damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 damage to all enemies · Exhaust"
  },
  "earth_x_block1": {
    "name": "Stone Shield",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "earth_x_blockdraw": {
    "name": "Roots",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "earth_x_heal": {
    "name": "Healing Clay",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "earth_x_retain": {
    "name": "Granite Bastion",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "earth_x_weaken": {
    "name": "Sand Veil",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "earth_x_draw": {
    "name": "Call of Stone",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "earth_x_energy": {
    "name": "Awaken the Depths",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "earth_x_strength": {
    "name": "Bedrock",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "earth_x_dexterity": {
    "name": "Stone Stance",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "dual_swords_x_atk1": {
    "name": "Twin Blades",
    "description": "Deal 7 damage",
    "upgradedDescription": "Deal 10 damage"
  },
  "dual_swords_x_atk2": {
    "name": "Cross Strike",
    "description": "Deal 14 damage",
    "upgradedDescription": "Deal 19 damage"
  },
  "dual_swords_x_cheap": {
    "name": "Quick Cut",
    "description": "Deal 4 damage",
    "upgradedDescription": "Deal 6 damage"
  },
  "dual_swords_x_apply": {
    "name": "Twin-Blade Wound",
    "description": "Deal 4 damage · Apply 3 Bleed",
    "upgradedDescription": "Deal 6 damage · Apply 5 Bleed"
  },
  "dual_swords_x_aoe": {
    "name": "Sword Vortex",
    "description": "Deal 8 damage to all enemies",
    "upgradedDescription": "Deal 11 damage to all enemies"
  },
  "dual_swords_x_heavy": {
    "name": "Blood Dance",
    "description": "Deal 8 damage · Apply 6 Bleed",
    "upgradedDescription": "Deal 11 damage · Apply 9 Bleed"
  },
  "dual_swords_x_vuln": {
    "name": "Breach in Defense",
    "description": "Deal 8 damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 damage · Apply 3 Vulnerable"
  },
  "dual_swords_x_scaler": {
    "name": "Retaliating Blade",
    "description": "Deal 6 damage · +5 damage to your next attack",
    "upgradedDescription": "Deal 9 damage · +7 damage to your next attack"
  },
  "dual_swords_x_armed": {
    "name": "Blade and Parry",
    "description": "Deal 10 damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 damage · Gain 14 Block"
  },
  "dual_swords_x_multi": {
    "name": "Triple Flourish",
    "description": "Deal 4 damage × 3",
    "upgradedDescription": "Deal 6 damage × 3"
  },
  "dual_swords_x_finish": {
    "name": "Deadly Cross",
    "description": "Deal 18 damage",
    "upgradedDescription": "Deal 25 damage"
  },
  "dual_swords_x_xcost": {
    "name": "Endless Dance",
    "description": "Deal 7 damage per Energy spent",
    "upgradedDescription": "Deal 10 damage per Energy spent"
  },
  "dual_swords_x_bigaoe": {
    "name": "Blade Storm",
    "description": "Deal 16 damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 damage to all enemies · Exhaust"
  },
  "dual_swords_x_block1": {
    "name": "Crossed Blades",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "dual_swords_x_blockdraw": {
    "name": "Agile Step",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "dual_swords_x_heal": {
    "name": "Duelist's Respite",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "dual_swords_x_retain": {
    "name": "Steel Curtain",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "dual_swords_x_weaken": {
    "name": "Bold Taunt",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "dual_swords_x_draw": {
    "name": "Battle Rhythm",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "dual_swords_x_energy": {
    "name": "Blade Acceleration",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "dual_swords_x_strength": {
    "name": "Master of Two Hands",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "dual_swords_x_dexterity": {
    "name": "Grace of the Blade",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "sword_shield_x_atk1": {
    "name": "Sword Slash",
    "description": "Deal 7 damage",
    "upgradedDescription": "Deal 10 damage"
  },
  "sword_shield_x_atk2": {
    "name": "Shield Smash",
    "description": "Deal 14 damage",
    "upgradedDescription": "Deal 19 damage"
  },
  "sword_shield_x_cheap": {
    "name": "Short Lunge",
    "description": "Deal 4 damage",
    "upgradedDescription": "Deal 6 damage"
  },
  "sword_shield_x_apply": {
    "name": "Shield Cleave",
    "description": "Deal 4 damage · Apply 2 Weak",
    "upgradedDescription": "Deal 6 damage · Apply 3 Weak"
  },
  "sword_shield_x_aoe": {
    "name": "Shield Formation",
    "description": "Deal 8 damage to all enemies",
    "upgradedDescription": "Deal 11 damage to all enemies"
  },
  "sword_shield_x_heavy": {
    "name": "Bloody Shield",
    "description": "Deal 8 damage · Apply 4 Weak",
    "upgradedDescription": "Deal 11 damage · Apply 5 Weak"
  },
  "sword_shield_x_vuln": {
    "name": "Defense Break",
    "description": "Deal 8 damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 damage · Apply 3 Vulnerable"
  },
  "sword_shield_x_scaler": {
    "name": "Counterattack",
    "description": "Deal 6 damage · +8 damage if you have Block",
    "upgradedDescription": "Deal 9 damage · +11 damage if you have Block"
  },
  "sword_shield_x_armed": {
    "name": "Blade and Bastion",
    "description": "Deal 10 damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 damage · Gain 14 Block"
  },
  "sword_shield_x_multi": {
    "name": "Double Shield Strike",
    "description": "Deal 4 damage × 3",
    "upgradedDescription": "Deal 6 damage × 3"
  },
  "sword_shield_x_finish": {
    "name": "Formation Ram",
    "description": "Deal 18 damage",
    "upgradedDescription": "Deal 25 damage"
  },
  "sword_shield_x_xcost": {
    "name": "Iron Rush",
    "description": "Deal 7 damage per Energy spent",
    "upgradedDescription": "Deal 10 damage per Energy spent"
  },
  "sword_shield_x_bigaoe": {
    "name": "Steel Avalanche",
    "description": "Deal 16 damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 damage to all enemies · Exhaust"
  },
  "sword_shield_x_block1": {
    "name": "Raised Shield",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "sword_shield_x_blockdraw": {
    "name": "Composure",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "sword_shield_x_heal": {
    "name": "Field Dressing",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "sword_shield_x_retain": {
    "name": "Shield Wall",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "sword_shield_x_weaken": {
    "name": "Legion's War Cry",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "sword_shield_x_draw": {
    "name": "Formation",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "sword_shield_x_energy": {
    "name": "Legion Maneuver",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "sword_shield_x_strength": {
    "name": "Tempered Legionary",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "sword_shield_x_dexterity": {
    "name": "Unbending",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "rapier_x_atk1": {
    "name": "Rapier Lunge",
    "description": "Deal 7 damage",
    "upgradedDescription": "Deal 10 damage"
  },
  "rapier_x_atk2": {
    "name": "Deep Thrust",
    "description": "Deal 14 damage",
    "upgradedDescription": "Deal 19 damage"
  },
  "rapier_x_cheap": {
    "name": "Touch",
    "description": "Deal 4 damage",
    "upgradedDescription": "Deal 6 damage"
  },
  "rapier_x_apply": {
    "name": "Shoulder Slash",
    "description": "Deal 4 damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 6 damage · Apply 3 Vulnerable"
  },
  "rapier_x_aoe": {
    "name": "Fan of Thrusts",
    "description": "Deal 8 damage to all enemies",
    "upgradedDescription": "Deal 11 damage to all enemies"
  },
  "rapier_x_heavy": {
    "name": "Scarlet Flourish",
    "description": "Deal 8 damage · Apply 4 Vulnerable",
    "upgradedDescription": "Deal 11 damage · Apply 5 Vulnerable"
  },
  "rapier_x_vuln": {
    "name": "Exposed Flank",
    "description": "Deal 8 damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 damage · Apply 3 Vulnerable"
  },
  "rapier_x_scaler": {
    "name": "Calculated Strike",
    "description": "Deal 3 damage · +2 damage per stack of Bleed on the target",
    "upgradedDescription": "Deal 5 damage · +3 damage per stack of Bleed on the target"
  },
  "rapier_x_armed": {
    "name": "Parry and Thrust",
    "description": "Deal 10 damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 damage · Gain 14 Block"
  },
  "rapier_x_multi": {
    "name": "Thrusting Flurry",
    "description": "Deal 4 damage × 3",
    "upgradedDescription": "Deal 6 damage × 3"
  },
  "rapier_x_finish": {
    "name": "Deadly Thrust",
    "description": "Deal 18 damage",
    "upgradedDescription": "Deal 25 damage"
  },
  "rapier_x_xcost": {
    "name": "Rapier Whirl",
    "description": "Deal 7 damage per Energy spent",
    "upgradedDescription": "Deal 10 damage per Energy spent"
  },
  "rapier_x_bigaoe": {
    "name": "Final Duel",
    "description": "Deal 16 damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 damage to all enemies · Exhaust"
  },
  "rapier_x_block1": {
    "name": "Backstep",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "rapier_x_blockdraw": {
    "name": "Agile Retreat",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "rapier_x_heal": {
    "name": "Duelist's Breath",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "rapier_x_retain": {
    "name": "Defensive Stance",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "rapier_x_weaken": {
    "name": "Deceptive Feint",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "rapier_x_draw": {
    "name": "Duelist's Calculus",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "rapier_x_energy": {
    "name": "Combat Tempo",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "rapier_x_strength": {
    "name": "Elegance",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "rapier_x_dexterity": {
    "name": "Fleet Footwork",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "spirits_x_atk1": {
    "name": "Spirit Strike",
    "description": "Deal 7 ice damage",
    "upgradedDescription": "Deal 10 ice damage"
  },
  "spirits_x_atk2": {
    "name": "Call the Ancestors",
    "description": "Deal 14 ice damage",
    "upgradedDescription": "Deal 19 ice damage"
  },
  "spirits_x_cheap": {
    "name": "Spirit Touch",
    "description": "Deal 4 ice damage",
    "upgradedDescription": "Deal 6 ice damage"
  },
  "spirits_x_apply": {
    "name": "Icy Whisper",
    "description": "Deal 4 ice damage · Apply 2 Weak",
    "upgradedDescription": "Deal 6 ice damage · Apply 3 Weak"
  },
  "spirits_x_aoe": {
    "name": "Spirit Circle",
    "description": "Deal 8 ice damage to all enemies",
    "upgradedDescription": "Deal 11 ice damage to all enemies"
  },
  "spirits_x_heavy": {
    "name": "Ancestral Curse",
    "description": "Deal 8 ice damage · Apply 4 Weak",
    "upgradedDescription": "Deal 11 ice damage · Apply 5 Weak"
  },
  "spirits_x_vuln": {
    "name": "Spirit Mark",
    "description": "Deal 8 ice damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 ice damage · Apply 3 Vulnerable"
  },
  "spirits_x_scaler": {
    "name": "Ancestral Echo",
    "description": "Deal 6 ice damage · +5 damage to your next attack",
    "upgradedDescription": "Deal 9 ice damage · +7 damage to your next attack"
  },
  "spirits_x_armed": {
    "name": "Spirit Shield",
    "description": "Deal 10 ice damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 ice damage · Gain 14 Block"
  },
  "spirits_x_multi": {
    "name": "Three Spirits",
    "description": "Deal 4 ice damage × 3",
    "upgradedDescription": "Deal 6 ice damage × 3"
  },
  "spirits_x_finish": {
    "name": "Ancestral Vengeance",
    "description": "Deal 18 ice damage",
    "upgradedDescription": "Deal 25 ice damage"
  },
  "spirits_x_xcost": {
    "name": "Dance of Spirits",
    "description": "Deal 7 ice damage per Energy spent",
    "upgradedDescription": "Deal 10 ice damage per Energy spent"
  },
  "spirits_x_bigaoe": {
    "name": "Ancestral Awakening",
    "description": "Deal 16 ice damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 ice damage to all enemies · Exhaust"
  },
  "spirits_x_block1": {
    "name": "Spirit Ward",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "spirits_x_blockdraw": {
    "name": "Ancestor's Shadow",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "spirits_x_heal": {
    "name": "Gift of the Ancestors",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "spirits_x_retain": {
    "name": "Circle of Protection",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "spirits_x_weaken": {
    "name": "Whispers of Spirits",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "spirits_x_draw": {
    "name": "Vision",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "spirits_x_energy": {
    "name": "Spiritual Surge",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "spirits_x_strength": {
    "name": "Spirit Unity",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "spirits_x_dexterity": {
    "name": "Guardian Spirit",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "dark_gods_x_atk1": {
    "name": "Gift of the Abyss",
    "description": "Deal 7 dark damage",
    "upgradedDescription": "Deal 10 dark damage"
  },
  "dark_gods_x_atk2": {
    "name": "Wrath of the Abyss",
    "description": "Deal 14 dark damage",
    "upgradedDescription": "Deal 19 dark damage"
  },
  "dark_gods_x_cheap": {
    "name": "Whisper of Gods",
    "description": "Deal 4 dark damage",
    "upgradedDescription": "Deal 6 dark damage"
  },
  "dark_gods_x_apply": {
    "name": "Venom Sacrifice",
    "description": "Deal 4 dark damage · Apply 3 Poison",
    "upgradedDescription": "Deal 6 dark damage · Apply 5 Poison"
  },
  "dark_gods_x_aoe": {
    "name": "Miasma",
    "description": "Deal 8 dark damage to all enemies",
    "upgradedDescription": "Deal 11 dark damage to all enemies"
  },
  "dark_gods_x_heavy": {
    "name": "Poison Chalice",
    "description": "Deal 8 dark damage · Apply 6 Poison",
    "upgradedDescription": "Deal 11 dark damage · Apply 9 Poison"
  },
  "dark_gods_x_vuln": {
    "name": "Mark of Madness",
    "description": "Deal 8 dark damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 dark damage · Apply 3 Vulnerable"
  },
  "dark_gods_x_scaler": {
    "name": "Price of Power",
    "description": "Deal 3 dark damage · +2 damage per stack of Poison on the target",
    "upgradedDescription": "Deal 5 dark damage · +3 damage per stack of Poison on the target"
  },
  "dark_gods_x_armed": {
    "name": "Acolyte's Shield",
    "description": "Deal 10 dark damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 dark damage · Gain 14 Block"
  },
  "dark_gods_x_multi": {
    "name": "Three Sacrifices",
    "description": "Deal 4 dark damage × 3",
    "upgradedDescription": "Deal 6 dark damage × 3"
  },
  "dark_gods_x_finish": {
    "name": "Slaughter",
    "description": "Deal 18 dark damage",
    "upgradedDescription": "Deal 25 dark damage"
  },
  "dark_gods_x_xcost": {
    "name": "Black Ritual",
    "description": "Deal 7 dark damage per Energy spent",
    "upgradedDescription": "Deal 10 dark damage per Energy spent"
  },
  "dark_gods_x_bigaoe": {
    "name": "Advent of the God",
    "description": "Deal 16 dark damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 dark damage to all enemies · Exhaust"
  },
  "dark_gods_x_block1": {
    "name": "Altar of Darkness",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "dark_gods_x_blockdraw": {
    "name": "Prayer to Silence",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "dark_gods_x_heal": {
    "name": "Dark Mercy",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "dark_gods_x_retain": {
    "name": "Dark Stronghold",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "dark_gods_x_weaken": {
    "name": "Curse of Weakness",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "dark_gods_x_draw": {
    "name": "Abyssal Revelation",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "dark_gods_x_energy": {
    "name": "Offering",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "dark_gods_x_strength": {
    "name": "Cult of Might",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "dark_gods_x_dexterity": {
    "name": "Possessed",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "nature_x_atk1": {
    "name": "Thorn Strike",
    "description": "Deal 7 fire damage",
    "upgradedDescription": "Deal 10 fire damage"
  },
  "nature_x_atk2": {
    "name": "Forest Wrath",
    "description": "Deal 14 fire damage",
    "upgradedDescription": "Deal 19 fire damage"
  },
  "nature_x_cheap": {
    "name": "Thorn",
    "description": "Deal 4 fire damage",
    "upgradedDescription": "Deal 6 fire damage"
  },
  "nature_x_apply": {
    "name": "Nettle Burn",
    "description": "Deal 4 fire damage · Apply 3 Burn",
    "upgradedDescription": "Deal 6 fire damage · Apply 5 Burn"
  },
  "nature_x_aoe": {
    "name": "Wildfire",
    "description": "Deal 8 fire damage to all enemies",
    "upgradedDescription": "Deal 11 fire damage to all enemies"
  },
  "nature_x_heavy": {
    "name": "Blazing Briar",
    "description": "Deal 8 fire damage · Apply 6 Burn",
    "upgradedDescription": "Deal 11 fire damage · Apply 9 Burn"
  },
  "nature_x_vuln": {
    "name": "Dry Foliage",
    "description": "Deal 8 fire damage · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 fire damage · Apply 3 Vulnerable"
  },
  "nature_x_scaler": {
    "name": "Forest's Revenge",
    "description": "Deal 4 fire damage · +30% of your missing HP as damage",
    "upgradedDescription": "Deal 6 fire damage · +40% of your missing HP as damage"
  },
  "nature_x_armed": {
    "name": "Bark and Thorn",
    "description": "Deal 10 fire damage · Gain 10 Block",
    "upgradedDescription": "Deal 14 fire damage · Gain 14 Block"
  },
  "nature_x_multi": {
    "name": "Triple Thorn",
    "description": "Deal 4 fire damage × 3",
    "upgradedDescription": "Deal 6 fire damage × 3"
  },
  "nature_x_finish": {
    "name": "Cremation",
    "description": "Deal 18 fire damage",
    "upgradedDescription": "Deal 25 fire damage"
  },
  "nature_x_xcost": {
    "name": "Storm in the Thicket",
    "description": "Deal 7 fire damage per Energy spent",
    "upgradedDescription": "Deal 10 fire damage per Energy spent"
  },
  "nature_x_bigaoe": {
    "name": "Forest Awakening",
    "description": "Deal 16 fire damage to all enemies · Exhaust",
    "upgradedDescription": "Deal 22 fire damage to all enemies · Exhaust"
  },
  "nature_x_block1": {
    "name": "Bark Shield",
    "description": "Gain 8 Block",
    "upgradedDescription": "Gain 11 Block"
  },
  "nature_x_blockdraw": {
    "name": "Soft Moss",
    "description": "Gain 5 Block · Draw 1 card",
    "upgradedDescription": "Gain 7 Block · Draw 2 cards"
  },
  "nature_x_heal": {
    "name": "Gift of the Forest",
    "description": "Gain 6 Block · Heal 6 HP",
    "upgradedDescription": "Gain 9 Block · Heal 9 HP"
  },
  "nature_x_retain": {
    "name": "Thorn Wall",
    "description": "Gain 14 Block · Retain",
    "upgradedDescription": "Gain 19 Block · Retain"
  },
  "nature_x_weaken": {
    "name": "Datura",
    "description": "Apply 3 Weak · Draw 1 card",
    "upgradedDescription": "Apply 4 Weak · Draw 2 cards"
  },
  "nature_x_draw": {
    "name": "Rustling Leaves",
    "description": "Draw 2 cards",
    "upgradedDescription": "Draw 3 cards"
  },
  "nature_x_energy": {
    "name": "Bloom",
    "description": "Gain 2 Energy · Exhaust",
    "upgradedDescription": "Gain 2 Energy · Exhaust"
  },
  "nature_x_strength": {
    "name": "Root Power",
    "description": "+2 attack damage for this battle · Exhaust",
    "upgradedDescription": "+3 attack damage for this battle · Exhaust"
  },
  "nature_x_dexterity": {
    "name": "Flexible Vine",
    "description": "+2 Block from cards for this battle · Exhaust",
    "upgradedDescription": "+3 Block from cards for this battle · Exhaust"
  },
  "whetstone": {
    "name": "Whetstone",
    "description": "Cards in hand gain +2 damage and +2 Block for this battle · Exhaust",
    "upgradedDescription": "Cards in hand gain +3 damage and +3 Block for this battle · Exhaust"
  },
  "forge_edge": {
    "name": "Temper the Edge",
    "description": "Cards in hand gain +3 damage for this battle",
    "upgradedDescription": "Cards in hand gain +5 damage for this battle"
  },
  "armory": {
    "name": "Armory",
    "description": "Gain 5 Block · Upgrade 1 random card in hand for this battle",
    "upgradedDescription": "Gain 8 Block · Upgrade 2 random cards in hand for this battle"
  },
  "apotheosis_lite": {
    "name": "Apotheosis",
    "description": "Upgrade all cards in hand for this battle · Exhaust",
    "upgradedDescription": "Draw 1 card · Upgrade all cards in hand for this battle · Exhaust"
  },
  "snowball": {
    "name": "Snowball",
    "description": "Deal 6 damage · This card gains +2 damage each time you play it this battle",
    "upgradedDescription": "Deal 8 damage · This card gains +3 damage each time you play it this battle"
  },
  "growing_wall": {
    "name": "Growing Wall",
    "description": "Gain 6 Block · This card gains +2 Block each time you play it this battle",
    "upgradedDescription": "Gain 8 Block · This card gains +3 Block each time you play it this battle"
  },
  "chain_strike": {
    "name": "Chain Strike",
    "description": "Deal 4 damage · +3 damage per card played earlier this turn",
    "upgradedDescription": "Deal 5 damage · +4 damage per card played earlier this turn"
  },
  "crescendo": {
    "name": "Crescendo",
    "description": "Deal 8 damage · +5 damage per card played earlier this turn",
    "upgradedDescription": "Deal 10 damage · +6 damage per card played earlier this turn"
  },
  "sig_bleed": {
    "name": "Crimson Oath",
    "description": "Deal 8 dark damage × 2 · Apply 5 Bleed",
    "upgradedDescription": "Deal 8 dark damage × 2 · Apply 5 Bleed"
  },
  "sig_poison": {
    "name": "A Thousand Doses",
    "description": "Deal 7 dark damage · +2 damage per stack of Poison on the target · Apply 5 Poison",
    "upgradedDescription": "Deal 7 dark damage · +2 damage per stack of Poison on the target · Apply 5 Poison"
  },
  "sig_execution": {
    "name": "Verdict without Appeal",
    "description": "Deal 11 dark damage · Ignore armor · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 11 dark damage · Ignore armor · Apply 2 Vulnerable"
  },
  "sig_exorcism": {
    "name": "Cathedral Light",
    "description": "Deal 9 light damage to all enemies · Apply 2 Weak to all enemies",
    "upgradedDescription": "Deal 9 light damage to all enemies · Apply 2 Weak to all enemies"
  },
  "sig_healing": {
    "name": "Fountain of Grace",
    "description": "Gain 8 Block · Heal 9 HP",
    "upgradedDescription": "Gain 8 Block · Heal 9 HP"
  },
  "sig_buffs": {
    "name": "Celestial Choir",
    "description": "Draw 2 cards · Gain 2 Energy · +4 damage to your next attack",
    "upgradedDescription": "Draw 2 cards · Gain 2 Energy · +4 damage to your next attack"
  },
  "sig_fire": {
    "name": "Scarlet Breath",
    "description": "Deal 8 fire damage to all enemies · Apply 4 Burn to all enemies",
    "upgradedDescription": "Deal 8 fire damage to all enemies · Apply 4 Burn to all enemies"
  },
  "sig_ice": {
    "name": "Permafrost",
    "description": "Gain 14 Block · Apply 2 Weak · +4 damage to your next attack",
    "upgradedDescription": "Gain 14 Block · Apply 2 Weak · +4 damage to your next attack"
  },
  "sig_black": {
    "name": "Abyssal Maw",
    "description": "Deal 10 dark damage · Heal 5 HP · Apply 2 Vulnerable",
    "upgradedDescription": "Deal 10 dark damage · Heal 5 HP · Apply 2 Vulnerable"
  },
  "sig_fists": {
    "name": "A Thousand Hands",
    "description": "Deal 4 damage × 4",
    "upgradedDescription": "Deal 4 damage × 4"
  },
  "sig_greatsword": {
    "name": "Worldsplitter",
    "description": "Deal 16 damage · Ignore armor",
    "upgradedDescription": "Deal 16 damage · Ignore armor"
  },
  "sig_wand_shield": {
    "name": "Bastion of the Arcane",
    "description": "Gain 12 Block · +2 Spell Power for this battle · +6 damage to your next attack",
    "upgradedDescription": "Gain 12 Block · +2 Spell Power for this battle · +6 damage to your next attack"
  },
  "sig_darkness": {
    "name": "Eclipse",
    "description": "Deal 8 dark damage to all enemies · Apply 2 Weak to all enemies · Apply 2 Vulnerable to all enemies",
    "upgradedDescription": "Deal 8 dark damage to all enemies · Apply 2 Weak to all enemies · Apply 2 Vulnerable to all enemies"
  },
  "sig_water": {
    "name": "Great Maelstrom",
    "description": "Gain 6 Block · Heal 4 HP · Draw 3 cards · Gain 1 Energy",
    "upgradedDescription": "Gain 6 Block · Heal 4 HP · Draw 3 cards · Gain 1 Energy"
  },
  "sig_earth": {
    "name": "Heart of the Mountain",
    "description": "Gain 12 Block · Apply 2 Weak · Gain 1 Energy",
    "upgradedDescription": "Gain 12 Block · Apply 2 Weak · Gain 1 Energy"
  },
  "sig_dual_swords": {
    "name": "Whirl of Blades",
    "description": "Deal 5 damage × 2 · Apply 3 Bleed · Draw 1 card",
    "upgradedDescription": "Deal 5 damage × 2 · Apply 3 Bleed · Draw 1 card"
  },
  "sig_sword_shield": {
    "name": "Unbreakable Riposte",
    "description": "Deal 6 damage · Gain 10 Block · +5 damage to your next attack",
    "upgradedDescription": "Deal 6 damage · Gain 10 Block · +5 damage to your next attack"
  },
  "sig_rapier": {
    "name": "Pierce the Heart",
    "description": "Deal 9 damage · Ignore armor · Apply 2 Vulnerable · Draw 1 card",
    "upgradedDescription": "Deal 9 damage · Ignore armor · Apply 2 Vulnerable · Draw 1 card"
  },
  "sig_spirits": {
    "name": "Spirits' Refrain",
    "description": "Deal 7 damage · Heal 3 HP · Apply 3 Poison · Apply 3 Bleed",
    "upgradedDescription": "Deal 7 damage · Heal 3 HP · Apply 3 Poison · Apply 3 Bleed"
  },
  "sig_dark_gods": {
    "name": "Sacrificial Volley",
    "description": "Deal 10 dark damage to all enemies · Apply 1 Weak to all enemies · Apply 2 Vulnerable to all enemies",
    "upgradedDescription": "Deal 10 dark damage to all enemies · Apply 1 Weak to all enemies · Apply 2 Vulnerable to all enemies"
  },
  "sig_nature": {
    "name": "Poison Bloom",
    "description": "Gain 6 Block · Heal 5 HP · Apply 4 Poison · Apply 2 Weak",
    "upgradedDescription": "Gain 6 Block · Heal 5 HP · Apply 4 Poison · Apply 2 Weak"
  },
  "elite_trophy_normal": {
    "name": "Trophy: Executioner's Lunge",
    "description": "Deal 9 damage · Elite enemy trophy. Only one copy per deck.",
    "upgradedDescription": "Deal 9 damage · Elite enemy trophy. Only one copy per deck."
  },
  "elite_trophy_tank": {
    "name": "Trophy: Guardian's Stance",
    "description": "Gain 9 Block · Elite enemy trophy. Only one copy per deck.",
    "upgradedDescription": "Gain 9 Block · Elite enemy trophy. Only one copy per deck."
  },
  "elite_trophy_healer": {
    "name": "Trophy: Bloody Bandage",
    "description": "Gain 3 Block · Heal 6 HP · Elite enemy trophy. Only one copy per deck.",
    "upgradedDescription": "Gain 3 Block · Heal 6 HP · Elite enemy trophy. Only one copy per deck."
  },
  "elite_trophy_poison": {
    "name": "Trophy: Rotten Needle",
    "description": "Deal 5 damage · Apply 2 Poison · Elite enemy trophy. Only one copy per deck.",
    "upgradedDescription": "Deal 5 damage · Apply 2 Poison · Elite enemy trophy. Only one copy per deck."
  },
  "elite_trophy_bleed": {
    "name": "Trophy: Ragged Wound",
    "description": "Deal 6 damage · Apply 2 Bleed · Elite enemy trophy. Only one copy per deck.",
    "upgradedDescription": "Deal 6 damage · Apply 2 Bleed · Elite enemy trophy. Only one copy per deck."
  },
  "elite_trophy_saboteur": {
    "name": "Trophy: Broken Will",
    "description": "Deal 5 damage · Apply 1 Weak · Elite enemy trophy. Only one copy per deck.",
    "upgradedDescription": "Deal 5 damage · Apply 1 Weak · Elite enemy trophy. Only one copy per deck."
  }
};
  Object.values(cards).forEach(Object.freeze);
  Object.freeze(cards);
  if(root) root.TowerboundCardLocaleEN=cards;
  if(typeof module!=="undefined"&&module.exports) module.exports=cards;
})(typeof window!=="undefined"?window:globalThis);
