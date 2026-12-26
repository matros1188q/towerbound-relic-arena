const assert=require('node:assert/strict'),fs=require('node:fs');
const Core=require('../rpg-rework-v2.js'),cfg=require('../configs/balance/bundle.json').configs,A=require('../arena-tournament.js'),P=require('../arena-tournament-profile.js'),C=require('../supabase/functions/towerbound-arena-v1/catalog.json'),nodes=require('../configs/talents_tree.json').nodes;
const e=Core.createEngine(structuredClone(cfg)),f=Core.createEngine(structuredClone(cfg));e.createCharacter('Артур','assassin');f.createCharacter('Ветеран','assassin');const starter=e.state.characters[0],advanced=f.state.characters[0];
// Fixture: same class, different progress and an equipped stat-bearing item.
// Intentionally no live profile, purchase or real account.
advanced.level=70;advanced.unlockedCards=['precise_shot'];advanced.gear[4]={id:'test-weap',type:'equipment',slot:'weapon',itemLevel:100,rarity:'legendary',stats:{attack:250,health:1500,defense:40,damageBonus:.1},refine:10};
const before=[P.profile(e,starter,C,nodes),P.profile(f,advanced,C,nodes)],after=[starter,advanced].map(c=>P.rankedProfile(c,C,A));
const fields=['maxHp','attack','defense','damageMultiplier','critChance','bp'];for(const f of fields)assert.equal(after[0][f],after[1][f]);assert(before[1].maxHp>before[0].maxHp);assert(before[1].attack>before[0].attack);assert.equal(after[0].owned.length,after[1].owned.length);
const row=x=>({name:x.name,maxHp:x.maxHp,attack:x.attack,defense:x.defense,owned:x.owned.length,bp:x.bp});
console.log(JSON.stringify({fixture:'герой 1 уровня без предмета и герой 70 уровня с тестовым предметом; оба убийцы',before:before.map(row),after:after.map(row)},null,2));
