'use strict';
// RED acceptance fixture for the proposed engine-owned equipment preview API.
// No actual save, browser account, or user data is accessed.
const assert=require('node:assert/strict'),path=require('node:path');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const NOW=1730000000000, clone=x=>JSON.parse(JSON.stringify(x));
const slots=['weapon','chest','head','boots','hands','amulet','offhand','ring','belt'];
const makeItem=(id,slot,rarity='Легендарная',extra={})=>({id,slot,rarity,type:'equipment',classId:'assassin',stats:{attack:10,defense:10,health:10},itemLevel:100,refine:3,socketsAvailable:1,installedGems:[],...extra});
const forbidden=()=>{throw new Error('preview tried to use persistent storage or external save');};
const realMathRandom=Math.random;
const oldStorage=globalThis.localStorage,oldWindow=globalThis.window;
globalThis.localStorage={getItem:forbidden,setItem:forbidden,removeItem:forbidden};
globalThis.window={TowerboundSaveManager:{save:forbidden,load:forbidden},TowerboundCloud:{queueSave:forbidden},TowerboundOnline:{queuePublish:forbidden}};
function setup(){
 let draws=0;const real=createEngine(clone(config),{random:()=>{draws++;return .25;},now:()=>NOW});real.createCharacter('Preview QA','assassin');
 const c=real.state.characters[0];c.level=55;c.branch='poison';c.gear=slots.map((slot,i)=>makeItem('gear-'+i,slot,i===0?'Редкая':'Легендарная'));
 c.run.playerHp=real.maxHp(c);c.silver=901;real.state.account.diamonds=42;
 return{real,c,draws:()=>draws};
}
function snapshot(e,id){const c=e.state.characters.find(hero=>hero.id===id);return {combatStats:clone(e.getCombatStats(c)),maxHp:e.maxHp(c),combatPower:e.combatPower(c),setBonuses:clone(e.getSetBonuses(c.id)),cardBonuses:clone(e.getEquipmentCardBonuses(c.id)),glow:e.getRefinementGlow(c),currentHp:c.run.playerHp};}
function exact(actual,expected,label){assert.ok(actual,label+' snapshot');for(const key of Object.keys(expected))assert.deepEqual(actual[key],expected[key],label+' '+key);}
function preview(f,request){
 const source=JSON.stringify(f.real.state),draws=f.draws();
 assert.equal(typeof f.real.previewEquipmentOperation,'function','engine exposes equipment preview (RED until #16 implemented)');
 Math.random=()=>{throw Error('preview used global RNG');};
 let result;
 try{result=f.real.previewEquipmentOperation(f.c.id,request);}
 finally{Math.random=realMathRandom;}
 assert.equal(JSON.stringify(f.real.state),source,'preview mutated source state');
 assert.equal(f.draws(),draws,'preview consumed original RNG');
 return result;
}
function actual(f,request,rng=.25){const e=createEngine(f.real.balance,{state:clone(f.real.state),random:()=>rng,now:()=>NOW}),id=f.c.id;let result;
 switch(request.kind){
  case 'equip': result=e.equipItem(id,request.itemId);break;
  case 'unequip': result=e.unequipItem(id,request.slot);break;
  case 'refine': result=e.refine(id,request.itemId,request.refineSettings);break;
  case 'socket': result=e.addSocket(id,request.itemId);break;
  case 'gem': result=e.insertGem(id,request.itemId,request.stoneId);break;
  case 'extract': result=e.extractGem(id,request.itemId,request.gemIndex);break;
  default:throw Error('unsupported fixture operation');
 }
 return{e,result,after:snapshot(e,id)};
}
function reducedCosts(entries){return (entries||[]).map(x=>[x.type,Number(x.quantity)]).sort((a,b)=>a[0].localeCompare(b[0]));}
function validate(f,request,options={}){
 const before=snapshot(f.real,f.c.id),p=preview(f,request);assert.equal(p.ok,true,p.error||request.kind);
 exact(p.before,before,'before '+request.kind);const expected=actual(f,request);exact(p.after,expected.after,'after '+request.kind);
 if(options.costs)assert.deepEqual(reducedCosts(p.costs),options.costs);
 return{p,...expected};
}
function rejected(f,request,pattern){const p=preview(f,request);assert.equal(p.ok,false,'operation should be rejected: '+JSON.stringify(request));assert.match(String(p.error),pattern);}
try{
 // All raw item stats equal but full set rarity changes. Do not compare heuristic raw score.
 {
  const f=setup();f.c.bag.push(makeItem('new-weapon','weapon'));
  const {p}=validate(f,{kind:'equip',itemId:'new-weapon'});
  assert.equal(p.before.setBonuses.rarity,'Редкая');assert.equal(p.after.setBonuses.rarity,'Легендарная');
  assert.ok(p.after.maxHp>p.before.maxHp&&p.after.cardBonuses.amount>p.before.cardBonuses.amount);
  assert.ok(p.after.combatPower>p.before.combatPower);
 }
 // All slots and canonical/legacy slot mapping, including numerical boots and accessories.
 for(let i=0;i<slots.length;i++){
  const f=setup(),slot=i===3?'legs':i===5?'accessory':slots[i];
  f.c.bag.push(makeItem('candidate',slot,'Богоподобная',{stats:{attack:28,defense:4,health:19}}));
  validate(f,{kind:'equip',itemId:'candidate'});
 }
 {const f=setup();f.c.bag.push(makeItem('numeric-boots',3));validate(f,{kind:'equip',itemId:'numeric-boots'});}
 {const f=setup();validate(f,{kind:'unequip',slot:'boots'});}
 // Two-handed replacement removes old weapon AND offhand and breaks full set.
 {
  const f=setup();f.c.bag.push(makeItem('twohand','weapon','Легендарная',{twoHanded:true}));
  const {p,e}=validate(f,{kind:'equip',itemId:'twohand'});
  assert.equal(e.state.characters[0].gear[6],null);assert.equal(p.after.setBonuses.complete,false);
  assert.ok((p.displacedItems||[]).map(x=>typeof x==='string'?x:x.id).includes('gear-6'),'preview names the offhand displacement');
  assert.ok((p.displacedItems||[]).map(x=>typeof x==='string'?x:x.id).includes('gear-0'),'preview names replaced weapon');
 }
 {const f=setup();f.c.gear[0].twoHanded=true;f.c.bag.push(makeItem('off','offhand'));rejected(f,{kind:'equip',itemId:'off'},/Двуручное/);}
 {const f=setup();f.c.bag.push(makeItem('other','weapon','Редкая',{classId:'bishop'}));rejected(f,{kind:'equip',itemId:'other'},/другого класса/);}
 // Open socket: one chisel, actual hero stats remain unchanged until a stone is fitted.
 {
  const f=setup();f.c.bag.push({id:'c',type:'chisel',quantity:2});
  const {p}=validate(f,{kind:'socket',itemId:'gear-0'},{costs:[['chisel',1]]});
  exact(p.after,p.before,'empty socket does not increase character stats');
 }
 {const f=setup();rejected(f,{kind:'socket',itemId:'gear-0'},/долота/);}
 const stoneType={class_id:'assassin',branch_id:'poison',slot:'weapon',name:'QA ruby',attack_per_level:20,health_per_level:15,crit_per_level:.03};
 {
  const f=setup();f.c.bag.push({id:'gem',type:'enhancement_stone',level:2,stoneType});
  const {p}=validate(f,{kind:'gem',itemId:'gear-0',stoneId:'gem'},{costs:[['enhancement_stone',1]]});
  assert.ok(p.after.combatStats.attack>p.before.combatStats.attack&&p.after.maxHp>p.before.maxHp);
 }
 {
  const f=setup();f.c.gear[0].installedGems=[{stoneType,level:2,stoneId:'old'}];f.c.gear[0].sockets=clone(f.c.gear[0].installedGems);
  const {p}=validate(f,{kind:'extract',itemId:'gear-0',gemIndex:0});assert.ok(p.after.combatStats.attack<p.before.combatStats.attack);
  // A new insertion still has a separate preview; no implicit extraction or replacement.
  f.c.bag.push({id:'gem',type:'enhancement_stone',level:2,stoneType});rejected(f,{kind:'gem',itemId:'gear-0',stoneId:'gem'},/Нет свободного гнезда/);
 }
 {const f=setup();f.c.bag.push({id:'gem',type:'enhancement_stone',level:1,stoneType:{...stoneType,branch_id:'bleed'}});rejected(f,{kind:'gem',itemId:'gear-0',stoneId:'gem'},/специализации/);}
 {const f=setup();f.c.bag.push({id:'gem',type:'enhancement_stone',level:1,stoneType});rejected(f,{kind:'gem',itemId:'gear-1',stoneId:'gem'},/оружия/);}
 {const f=setup();rejected(f,{kind:'gem',itemId:'gear-0',stoneId:'missing'},/Камень отсутствует/);}
 // Legacy sockets fallback and an improvement in the inventory, not the current equipped hero.
 {
  const f=setup();f.c.gear[0].installedGems=[];f.c.gear[0].sockets=[{stoneType,level:1,stoneId:'old'}];f.c.gear[0].socketsAvailable=2;
  f.c.bag.push({id:'gem',type:'enhancement_stone',level:1,stoneType});validate(f,{kind:'gem',itemId:'gear-0',stoneId:'gem'});
 }
 {
  const f=setup();f.c.bag.push(makeItem('bag-weapon','weapon'),{id:'gem',type:'enhancement_stone',level:1,stoneType});
  const {p}=validate(f,{kind:'gem',itemId:'bag-weapon',stoneId:'gem'},{costs:[['enhancement_stone',1]]});
  exact(p.after,p.before,'unequipped bag weapon does not improve current hero');
 }
 // Refinement outcomes computed on separate clones using exact fixed branch draws.
 for(const level of [0,2,3,5,9,10,15,16,19]){
  const f=setup();f.c.gear[0].refine=level;f.c.bag.push({id:'refine',type:'refine_stone',quantity:2});
  const req={kind:'refine',itemId:'gear-0'},p=preview(f,req);assert.equal(p.ok,true,p.error);
  exact(p.before,snapshot(f.real,f.c.id),'refine before');
  const tier=config.equipment.refine_tiers.find(t=>level>=t.from&&level<=t.to);assert.equal(p.chance,tier.chance);
  const success=actual(f,req,0);assert.equal(success.result.success,true);
  exact(p.success?.after,success.after,'refine success +'+level);assert.equal(p.success.refine,level+1);
  assert.deepEqual(reducedCosts(p.success.costs),[['refine_stone',1]]);
  if(tier.chance<1){
   const failure=actual(f,req,.999999);assert.equal(failure.result.success,false);
   exact(p.failure?.after,failure.after,'refine failure +'+level);
   assert.equal(p.failure.destroyed,failure.result.destroyed);assert.equal(p.failure.refine,failure.result.refine);
   assert.deepEqual(reducedCosts(p.failure.costs),[['refine_stone',1]]);
  }else assert.ok(!p.failure,'100% success cannot show a failure');
 }
 {
  const f=setup();f.c.gear[0].refine=16;f.c.bag.push({id:'refine',type:'refine_stone',quantity:2},{id:'guard',type:'safe_refine',quantity:2});
  const req={kind:'refine',itemId:'gear-0'},p=preview(f,req);assert.equal(p.ok,true);
  exact(p.success.after,actual(f,req,0).after,'protected success');
  exact(p.failure.after,actual(f,req,.999999).after,'protected failure');
  assert.equal(p.failure.destroyed,false);assert.equal(p.failure.refine,16);
  assert.deepEqual(reducedCosts(p.success.costs),[['refine_stone',1]]);
  assert.deepEqual(reducedCosts(p.failure.costs),[['refine_stone',1],['safe_refine',1]]);
 }
 {const f=setup();f.c.gear[0].refine=16;f.c.bag.push({id:'refine',type:'refine_stone'});f.c.buffs.refine={expiresAt:NOW+1000,chanceBonus:.2};assert.equal(preview(f,{kind:'refine',itemId:'gear-0'}).chance,.7);f.c.buffs.refine.expiresAt=NOW-1;assert.equal(preview(f,{kind:'refine',itemId:'gear-0'}).chance,.5);}
 {const f=setup();f.c.bag.push({id:'refine',type:'refine_stone'});f.c.gear[0].refine=20;rejected(f,{kind:'refine',itemId:'gear-0'},/максимальный уровень/);}
 {const f=setup();rejected(f,{kind:'refine',itemId:'gear-0'},/камня заточки/);}
 console.log('Roadmap 16 exact equipment preview: all gear slots, two-hand, set/card delta, socket/gem and every refine tier passed; storage/source/RNG unchanged.');
}finally{Math.random=realMathRandom;if(oldStorage===undefined)delete globalThis.localStorage;else globalThis.localStorage=oldStorage;if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;}
