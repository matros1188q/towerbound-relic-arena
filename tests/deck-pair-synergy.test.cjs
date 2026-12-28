'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TOWERBOUND_REPO||process.argv[2]||path.join(__dirname,'..');
const read=n=>fs.readFileSync(path.join(root,n),'utf8');
global.window=global;
for(const n of ['cards-expansion.js','cards-battle-mods.js','deck-synergy.js','elite-tactics.js'])if(fs.existsSync(path.join(root,n)))vm.runInThisContext(read(n),{filename:n});
require(path.join(root,'deck-pair-synergy.js'));
const ui=read('rpg-rework-ui.js'),a=ui.indexOf('const CARD_DATABASE_BASE'),b=ui.indexOf('\n const ART_MAPPING',a);
const CARD_DATABASE=vm.runInThisContext(ui.slice(a,b)+';CARD_DATABASE',{filename:'canonical-card-db'});
const assert=require("node:assert/strict");const api=global.TowerboundDeckPairSynergy;
const all=new Set(Object.keys(CARD_DATABASE));
function get(id,deck,cls,branch=""){return api.forCard(CARD_DATABASE[id],deck,CARD_DATABASE,all,cls,branch)}
const has=(x,key)=>x.pairs.some(p=>p.relations.some(r=>r.id===key));
assert.ok(has(get("assassin_poison_utility",["assassin_poison_core"],"assassin"),"poison-damage"));
assert.ok(has(get("assassin_bleed_utility",["assassin_bleed_core"],"assassin"),"bleed-heal"));
assert.ok(has(get("assassin_bleed",["assassin_poison_blade"],"assassin"),"poison-bleed"));
assert.equal(get("assassin_poison_core",["assassin_poison_edge"],"assassin").pairs.length,0);
assert.ok(has(get("duelist_riposte",["duelist_parry"],"duelist"),"block-damage"));
assert.ok(has(get("duelist_riposte",["duelist_parry"],"duelist"),"counter"));
assert.ok(has(get("duelist_dual_swords_utility",["strike"],"duelist"),"charges"));
assert.ok(has(get("x_barrage",["elemental_meditation"],"elemental"),"energy-x"));
assert.ok(has(get("strike",["gear_power_surge"],"assassin"),"next-hit"));
assert.ok(has(get("bishop_smite",["bishop_prayer"],"bishop"),"faith"));
assert.ok(has(get("elemental_chain",["elemental_earth_mastery"],"elemental"),"magic-charge"));
const multi=get("duelist_riposte",["duelist_parry","gear_power_surge","duelist_parry","assassin_poison_core","duelist_riposte","curse_wound"],"duelist");
assert.equal(multi.pairs.length,2);assert.ok(multi.categories.length>=3);
assert.equal(get("strike",[],"assassin").pairs.length,0);
assert.equal(api.forCard(CARD_DATABASE.strike,["gear_power_surge"],CARD_DATABASE,new Set(["strike"]),"assassin","").pairs.length,0);
assert.equal(api.forCard(CARD_DATABASE.strike,["gear_power_surge"],CARD_DATABASE,new Set(["gear_power_surge"]),"assassin","").pairs.length,0);
assert.equal(get("strike",["dagger"],"assassin").pairs.length,0);
console.log("16 canonical deck-pair assertions passed");
console.log("Loaded actual catalog:",Object.keys(CARD_DATABASE).length);


// Assert displayed sequence bonuses against the live canonical combo evaluator, not wording alone.
const combos=require(path.resolve(root,'combat-combos.js'));
const enemy={hp:100,maxHp:100,poison:0,bleed:0,weak:0,burn:0,vulnerable:0};
const cfg={classId:'duelist',branch:'sword_shield',kind:'attack',history:['defense'],target:enemy,cardCost:1,cardClass:'duelist',cardBranch:null,playerBlock:6,hp:100,maxHp:100};
let combo=combos.evaluate(cfg);assert.ok(combo.list.some(r=>r.id==='counter'));assert.ok(combo.list.some(r=>r.id==='sword_shield'));assert.equal(combo.damageBonus,.85);
assert.ok(!combos.evaluate({...cfg,history:[]}).list.some(r=>r.id==='counter'));
combo=combos.evaluate({...cfg,classId:'dragonkin',branch:'ice_dragon',kind:'defense',history:[],cardBlock:10,target:{...enemy,weak:2}});assert.equal(combo.blockBonus,10);
combo=combos.evaluate({...cfg,classId:'duelist',branch:'dual_swords',history:['attack']});assert.ok(combo.list.some(r=>r.id==='dual_swords'));assert.equal(combo.add.bleed,2);
combo=combos.evaluate({...cfg,classId:'assassin',branch:'poison',kind:'skill',history:[],cardPoison:2,target:{...enemy,poison:4},others:2});assert.ok(combo.list.some(r=>r.id==='poison'));assert.equal(combo.spreads[0].amount,2);
assert.ok(!combos.evaluate({...cfg,classId:'assassin',branch:'poison',kind:'skill',history:[],cardPoison:2,target:{...enemy,poison:2},others:2}).list.some(r=>r.id==='poison'));
for(const cls of ['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman']){
 const cards=Object.values(CARD_DATABASE).filter(c=>[c.classId,c.class_id].every(v=>!v||v==='common'||v===cls)&&!['curse','status'].includes(c.type)&&!c.effects?.unplayable);
 const deck=cards.slice(0,15).map(c=>c.id);
 for(const card of cards){
  const result=api.forCard(card,[...deck,...deck],CARD_DATABASE,all,cls,'');
  assert.equal(result.count,result.pairs.length);assert.equal(new Set(result.pairs.map(p=>p.sourceId)).size,result.count);
  assert.ok(result.pairs.every(p=>p.sourceId!==card.id&&deck.includes(p.sourceId)));
  for(const category of result.categories)assert.equal(category.count,result.pairs.filter(p=>p.relations.some(r=>r.category===category.id)).length);
 }
}
console.log("Live combat-combo checks and catalog-wide pair invariants passed");

