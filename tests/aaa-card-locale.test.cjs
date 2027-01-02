'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..');
const src=fs.readFileSync(root+'/rpg-rework-ui.js','utf8');
const marker='const CARD_DATABASE_BASE=Object.freeze(';
const from=src.indexOf(marker)+marker.length, to=src.indexOf(' const CARD_DATABASE=Object.freeze(',from);
const base=vm.runInNewContext('('+src.slice(from,to).trim().replace(/\);?\s*$/,'')+')');
const cards={...base,...require(root+'/cards-expansion.js').cards,...require(root+'/cards-battle-mods.js').cards,...require(root+'/deck-synergy.js').SIGNATURE_CARDS,...require(root+'/elite-tactics.js').cards};
const before=JSON.stringify(cards);
const english=require(process.env.TB_EN||root+'/aaa-card-locale-en.js');
assert.deepEqual(Object.keys(cards).sort(),Object.keys(english).sort());
assert.equal(Object.keys(english).length,623);
assert.equal(new Set(Object.values(english).map(c=>c.name.toLowerCase())).size,623);
assert.ok(Object.isFrozen(english));
for(const [id,d] of Object.entries(english)){
  assert.ok(Object.isFrozen(d),id);
  assert.deepEqual(Object.keys(d).sort(),['description','name','upgradedDescription']);
  assert.ok(Object.values(d).every(x=>typeof x==='string'&&x.length>0&&!/[\u0400-\u04ff]/.test(x)),id);
  // Compare card counts, damage, resource/status amounts against structured definitions.
  for(const [effects,t] of [[cards[id].effects,d.description],[cards[id].upgradedEffects||cards[id].effects,d.upgradedDescription]]){
    const patterns={damage:'Deal N (?:[a-z]+ )?damage',damageAll:'Deal N (?:[a-z]+ )?damage to all enemies',block:'Gain N Block',heal:'Heal N HP',draw:'Draw N cards?',energy:'Gain N Energy',weak:'Apply N Weak',poison:'Apply N Poison',bleed:'Apply N Bleed',burn:'Apply N Burn',vulnerable:'Apply N Vulnerable',damagePerEnergy:'Deal N (?:[a-z]+ )?damage per Energy spent',damagePerPoison:'N damage per stack of Poison on the target',damagePerBleed:'N damage per stack of Bleed on the target',healPerBleed:'Heal N HP per stack of Bleed on the target',hits:'× N',nextAttackDamage:'\\+N damage to your next attack',strength:'\\+N attack damage for this battle',dexterity:'\\+N Block from cards for this battle',spellPower:'\\+N Spell Power for this battle',fury:'Gain N Fury'};
    for(const [k,p] of Object.entries(patterns))if(effects[k]!=null)assert.match(t,new RegExp(p.replace('N',String(effects[k]))+'\\b'),id+' '+k+' '+t);
    if(effects.ignoreArmor)assert.match(t,/Ignore armor/,id);
    if(effects.damageType&&[effects.damage,effects.damageAll,effects.damagePerEnergy].some(Boolean))assert.ok(t.includes(effects.damageType+' damage'),id);
    if(effects.damageMissingHp)assert.ok(t.includes((effects.damageMissingHp*100)+'% of your missing HP'),id);
  }
  if(!cards[id].upgradedEffects)assert.equal(d.upgradedDescription,d.description,id);
}
assert.equal(JSON.stringify(cards),before,'display lookup never mutates canonical cards');
assert.equal(english.summon_daggers.description,'Create 2 Daggers in hand');
assert.equal(english.summon_daggers.upgradedDescription,'Create 3 Daggers in hand');
assert.match(english.duelist_dual_swords_utility.description,/Apply 2 Bleed.*3 charges for triple damage/);
assert.match(english.poison_x_scaler.upgradedDescription,/Deal 5 dark damage.*\+3 damage per stack of Poison on the target/);
assert.match(english.whetstone.upgradedDescription,/\+3 damage and \+3 Block/);
assert.match(english.elite_trophy_tank.description,/Only one copy per deck/);
assert.match(english.status_slime.description,/Spend 1 Energy to discard/);
console.log('PASS: 623 unique English card names, 623 base + 623 upgrade texts (including 90 canonical fallback texts), source effect coverage, unchanged card data');
