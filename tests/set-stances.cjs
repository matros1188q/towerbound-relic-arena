const assert=require('node:assert/strict');
const core=require('../rpg-rework-v2.js');
const balance=require('../configs/balance/bundle.json').configs;
const ui=require('node:fs').readFileSync(require.resolve('../rpg-rework-ui.js'),'utf8');
const opening=ui.slice(ui.indexOf('function applySetOpening('),ui.indexOf('function applyLivingTrialOpening('));
const enabled=ui.slice(ui.indexOf('function bossReactionEnabled('),ui.indexOf('function bossReactionGuide('));
const prepare=new Function('engine','battle','trainingSession','drawCards','trackStatusValue','logCombatEvent',enabled+opening+';return applySetOpening');
const slots=['weapon','chest','head','boots','hands','amulet','offhand','ring','belt'];
for(const classId of Object.keys(balance.classes.classes)){
 const engine=core.createEngine(balance);
 engine.createCharacter('Тест',classId);
 const c=engine.state.characters[0];c.level=50;
 const gear=slots.map((slot,i)=>({id:'item'+i,type:'equipment',slot,classId,stats:{attack:1},rarity:'Редкая'}));
 c.gear=[gear[0],gear[1],gear[0],{...gear[2],classId:'other'}];
 assert.equal(engine.getSetBonuses(c.id).stance.rank,0);
 assert.throws(()=>engine.chooseSetStance(c.id,'guard'));
 for(let count=3;count<=9;count++){
  c.gear=gear.slice(0,count);
  const rank=Math.floor(count/3);
  assert.equal(engine.getSetBonuses(c.id).stance.rank,rank);
  assert.equal(engine.getSetBonuses(c.id).complete,count===9);
  for(const id of ['guard','breach','insight']){
   engine.chooseSetStance(c.id,id);
   const battle={cardBlock:0,enemy:{name:'Цель'},guildRaid:true};
   const hero={...c,hand:[],run:{stage:{expedition:true}}};
   const apply=prepare(engine,battle,null,()=>hero.hand.push(1),(e,k,v)=>e[k]=v,()=>{});
   apply(hero);assert(!battle.setOpeningDone);
   battle.guildRaid=false;
   apply(hero);apply(hero);
   assert.equal(battle.cardBlock,Math.round(engine.maxHp(c)*(id==='guard'?[0,4,7,10]:[0,0,2,4])[rank]/100));
   assert.equal(hero.hand.length,Number(id==='insight'));
   assert.equal(battle.enemy.vulnerable||0,Number(id==='breach'));
  }
 }
 const full={...c,hand:Array(10),run:{stage:{expedition:true}}};
 let draws=0;
 prepare(engine,{cardBlock:0},null,()=>++draws,()=>{},()=>{})(full);
 assert.equal(draws,0);
 const preset=engine.saveEquipmentPreset(c.id,'Тактика');
 engine.chooseSetStance(c.id,'guard');
 assert(!engine.getEquipmentPresets(c.id)[0].current);
 engine.applyEquipmentPreset(c.id,preset.id);
 assert.equal(c.setStance,'insight');
 assert.deepEqual(c.gear.map(x=>x.id),gear.map(x=>x.id));
 assert.equal(core.createEngine(balance,{state:JSON.parse(JSON.stringify(engine.state))}).getSetBonuses(c.id).stance.active.id,'insight');
 delete c.equipmentPresets[0].setStance;
 engine.chooseSetStance(c.id,'breach');
 engine.applyEquipmentPreset(c.id,preset.id);
 assert.equal(c.setStance,'breach');
 delete c.setStance;
 assert.equal(engine.getSetBonuses(c.id).stance.active.id,'guard');
 assert.throws(()=>engine.chooseSetStance(c.id,'invalid'));
}
console.log('OK: equipment ranks, campaign opening, loadouts and save reload across 7 classes');
