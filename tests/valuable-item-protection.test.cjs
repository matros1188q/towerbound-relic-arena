'use strict';
// RED fixture prepared for roadmap #17. Not part of default test glob until
// the production safety patch is implemented. No real saves or network.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createEngine}=require('../rpg-rework-v2.js');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const dir=path.join(root,'configs/balance');
const balance=Object.fromEntries(fs.readdirSync(dir).filter(name=>name.endsWith('.json')).map(name=>[name.slice(0,-5),JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'))]));
let tick=Date.UTC(2026,11,23);
function make(){
 const e=createEngine(balance,{now:()=>++tick,random:()=>0.99});
 const created=e.createCharacter('Protection QA','assassin'),c=e.state.characters.find(v=>v.id===created.id);
 c.xp=Array.from({length:9},(_,i)=>e.requiredXp(i+1)).reduce((sum,x)=>sum+x,0);
 c.level=e.levelForXp(c.xp);e.chooseBranch(c.id,'bleed');c.bag=[];c.gear=Array(9).fill(null);c.silver=1000;
 return {e,c};
}
const gear=(id,slot,props={})=>({id,type:'equipment',classId:'assassin',rarity:'Обычная',slot,itemLevel:10,stats:{attack:5,defense:2},refine:0,sockets:[],socketsAvailable:0,...props});
const stone=(id,props={})=>({id,type:'enhancement_stone',level:1,stoneType:{id:'qa-stone',name:'QA stone',class_id:'assassin',branch_id:'bleed',slot:'armor',attack_per_level:1},...props});
const snapshot=(e)=>JSON.stringify(e.state);
function allItems(c){return [...c.bag,...c.gear.filter(Boolean)];}
function assertConserved(c,before){assert.deepEqual(allItems(c).map(i=>[i.id,i.quantity??1,!!i.locked]).sort(),before.map(i=>[i.id,i.quantity??1,!!i.locked]).sort(),'auto equip must preserve every ID, quantity and lock');}

// Core destructive paths.
test('manual salvage rejects locked gear without any state mutation',()=>{
 const {e,c}=make();c.bag=[gear('locked','head',{locked:true})];const before=snapshot(e);
 assert.throws(()=>e.salvageItem(c.id,'locked'),/защ|блок|lock/i);
 assert.equal(snapshot(e),before);
});
test('bulk gray salvage skips locked, refined, gemmed, preset and boss reward items',()=>{
 const {e,c}=make();c.bag=[gear('lock','head',{locked:true}),gear('refined','chest',{refine:6}),gear('gemmed','legs',{sockets:[{level:3,stoneType:stone('x').stoneType}]}),gear('preset','hands'),gear('boss','weapon',{bossLoot:true}),gear('normal','ring')];
 c.equipmentPresets=[{id:'p',name:'Preset',classId:c.classId,branchId:c.branch,slots:[null,null,null,null,'preset',null,null,null,null]}];
 const result=e.salvageGrayItems(c.id);
 assert.equal(result.count,1);assert.equal(result.materials,balance.materials.salvage['Обычная']);
 for(const id of ['lock','refined','gemmed','preset','boss'])assert.ok(c.bag.some(i=>i.id===id),id+' was lost');
 assert.ok(!c.bag.some(i=>i.id==='normal'));
});
test('auto-equip preserves incompatible, legacy, and malformed worn gear in the bag',()=>{
 const {e,c}=make();c.gear[0]=gear('wrong-class','weapon',{classId:'bishop',locked:true});c.gear[1]=gear('legacy','chest',{legacyEquipment:true});c.gear[2]=gear('bad-slot','bad-slot');
 c.bag=[gear('new-weapon','weapon',{stats:{attack:100}}),gear('new-chest','chest',{stats:{defense:100}}),gear('new-head','head',{stats:{defense:100}}),stone('stack',{quantity:7})];
 const before=allItems(c).map(i=>({...i}));e.equipBest(c.id);assertConserved(c,before);
});
test('automatic displacement respects locks on main hand and secondary hand including 2H conflict',()=>{
 const {e,c}=make();c.gear[0]=gear('one-hand','weapon',{locked:true});c.gear[6]=gear('offhand','offhand',{locked:true});c.bag=[gear('2h-superior','weapon',{twoHanded:true,stats:{attack:999}}),gear('offhand-superior','offhand',{stats:{attack:999}})];
 const before=allItems(c).map(i=>({...i}));e.equipBest(c.id);
 assert.equal(c.gear[0]?.id,'one-hand');assert.equal(c.gear[6]?.id,'offhand');assertConserved(c,before);
});
test('auto-equip pins refined/gemmed/preset worn gear; explicit equip still moves it intact',()=>{
 const {e,c}=make();c.gear[1]=gear('refined','chest',{refine:2});c.gear[2]=gear('gemmed','head',{installedGems:[{level:2,stoneType:stone('x').stoneType}]});c.gear[4]=gear('preset','hands');
 c.equipmentPresets=[{id:'set',name:'Set',classId:c.classId,branchId:c.branch,slots:[null,null,null,null,'preset',null,null,null,null]}];
 c.bag=[gear('better-chest','chest',{stats:{defense:999}}),gear('better-head','head',{stats:{defense:999}}),gear('better-hands','hands',{stats:{defense:999}}),gear('protected-bag','weapon',{locked:true,stats:{attack:999}})];
 const before=allItems(c).map(i=>({...i}));e.equipBest(c.id);
 assert.equal(c.gear[1]?.id,'refined');assert.equal(c.gear[2]?.id,'gemmed');assert.equal(c.gear[4]?.id,'preset');assert.equal(c.gear[0],null);
 assertConserved(c,before);
 e.equipItem(c.id,'better-chest');assert.ok(c.bag.some(i=>i.id==='refined'&&i.refine===2));assertConserved(c,before);
});
test('socket insertion consumes exactly one unit of a stack',()=>{
 const {e,c}=make();const item=gear('chest','chest',{socketsAvailable:1});c.gear[1]=item;c.bag=[stone('gems',{quantity:5})];
 e.insertGem(c.id,'chest','gems');
 assert.equal(c.bag.find(i=>i.id==='gems')?.quantity,4);assert.equal(c.gear[1].installedGems.length,1);
});
test('stone merge never counts locked inputs; insufficient recipe leaves exact state unchanged',()=>{
 const {e,c}=make();c.bag=[stone('locked-stone',{locked:true,quantity:8}),stone('four-unlocked',{quantity:4})];
 const before=snapshot(e);assert.throws(()=>e.mergeStones(c.id,c.bag[0].stoneType,1),/Недостаточно|защ/i);assert.equal(snapshot(e),before);
 c.bag.push(stone('fifth-unlocked'));const result=e.mergeStones(c.id,c.bag[0].stoneType,1);
 assert.equal(result.level,2);assert.equal(c.bag.find(i=>i.id==='locked-stone').quantity,8);
});
test('engine-owned item lock works on both equipped and bag items and persists through checkpoint and reload',()=>{
 const {e,c}=make();c.gear[0]=gear('wear','weapon');c.bag=[gear('bag','head')];c.run.snapshot={stage:1,gear:[],silver:c.silver};
 const setter=e.setItemLock||e.lockItem;assert.equal(typeof setter,'function','engine must own item lock, not UI toggling state directly');
 setter(c.id,'wear',true);setter(c.id,'bag',true);
 assert.equal(c.gear[0].locked,true);assert.equal(c.bag[0].locked,true);assert.equal(c.run.snapshot.gear[0].locked,true);
 const restored=createEngine(balance,{state:JSON.parse(snapshot(e)),now:()=>++tick,random:()=>0.99}).state.characters[0];
 assert.equal(restored.gear[0].locked,true);assert.equal(restored.bag[0].locked,true);
});
test('dangerous +16 refinement is not performed without explicit confirmation/guard',()=>{
 const {e,c}=make();c.gear[0]=gear('valuable','weapon',{refine:16,locked:true});c.bag=[{id:'refiner',type:'refine_stone',quantity:1}];
 const before=snapshot(e);assert.throws(()=>e.refine(c.id,'valuable'),/подтверд|защ|страх|риск|confirm/i);
 assert.equal(snapshot(e),before);
});

// Active workshop methods are independent from the legacy renderer. Instrument
// these pure module functions in a synthetic VM, no production globals used.
const progSource=read('progression-24.js');
function workshop(e,ask=async()=>true){
 const start=progSource.indexOf('const prog=c=>'),end=progSource.indexOf('function prestige(c)');
 assert.ok(start>=0&&end>start,'workshop function extraction');
 const context={engine:e,now:()=>++tick,Math,window:{confirm:()=>true,TowerboundDialog:{ask}},confirm:()=>true};
 vm.createContext(context);vm.runInContext(progSource.slice(start,end)+';globalThis.api={equip,salvage,exchange,market,mythic,runeword};',context);return context.api;
}
test('workshop manual and auto salvage delegates protected policy; no locked gray destruction',()=>{
 const {e,c}=make();c.bag=[gear('lock','head',{locked:true}),gear('refine','chest',{refine:3}),gear('ordinary','legs')];const w=workshop(e);
 w.salvage(c);assert.ok(c.bag.some(i=>i.id==='lock'));assert.ok(c.bag.some(i=>i.id==='refine'));assert.ok(!c.bag.some(i=>i.id==='ordinary'));
});
test('workshop equipment action obeys lock/pin (no duplicate unsafe autoequip)',()=>{
 const {e,c}=make();c.gear[0]=gear('locked-held','weapon',{locked:true});c.bag=[gear('stronger','weapon',{stats:{attack:9999}})];
 workshop(e).equip(c);assert.equal(c.gear[0].id,'locked-held');assert.ok(c.bag.some(i=>i.id==='stronger'));
});
test('market sale skips locked stone, consumes one unlocked unit and pays one price',async()=>{
 const {e,c}=make();c.bag=[stone('locked',{locked:true,level:5}),stone('sale',{level:2,quantity:3})];const before=c.silver;
 await workshop(e).market(c,'sell');assert.equal(c.bag.find(i=>i.id==='locked')?.locked,true);assert.equal(c.bag.find(i=>i.id==='sale')?.quantity,2);assert.equal(c.silver,before+150);
});
test('workshop exchange and runeword refuse insufficient unlocked inputs before mutation',async()=>{
 const {e,c}=make();c.bag=[stone('lock',{locked:true}),...Array.from({length:9},(_,i)=>stone('free-'+i))];const w=workshop(e);
 let before=snapshot(e);await assert.rejects(()=>w.exchange(c),/Нужно|Недостаточно|защ/i);assert.equal(snapshot(e),before);
 c.bag=[stone('lock',{locked:true}),stone('r1'),stone('r2')];before=snapshot(e);
 await assert.rejects(()=>w.runeword(c),/Нужно|Недостаточно|защ/i);assert.equal(snapshot(e),before);
});
test('workshop mythic rejects selection requiring locked or equipped legendary inputs',async()=>{
 const {e,c}=make();const legend=(i,props)=>gear('legend-'+i,'weapon',{rarity:'Легендарная',...props});
 c.gear[0]=legend('wear');c.bag=[legend('locked',{locked:true}),legend('free1'),legend('free2')];const before=snapshot(e);
 await assert.rejects(()=>workshop(e).mythic(c),/Нужн|Недостаточно|защ/i);assert.equal(snapshot(e),before);
});

// Actual current UI fixtures. These test visible selection guards rather than
// assuming a disabled button is authoritative. Server-side gift guard is a
// separate static migration assertion until an approved DB migration exists.
test('friend gift list excludes protected/locked and bound items',()=>{
 const source=read('towerbound-friends.js');
 const fn=source.slice(source.indexOf('function bagItems(){'),source.indexOf('\n',source.indexOf('function bagItems(){')));
 const c={bag:[gear('locked','head',{locked:true}),gear('bound','chest',{bound:true}),gear('legacy-bound','chest',{bound:'t'}),gear('legacy-locked','head',{locked:'true'}),gear('gift','ring'),gear('explicit-no','legs',{tradeable:false})]};
 const context={activeCharacter:()=>c};vm.createContext(context);
 assert.deepEqual(Array.from(vm.runInContext(fn+';bagItems().map(i=>i.id);',context)),['gift']);
});
test('both inventory and equipped detail use engine-owned lock action',()=>{
 const ui=read('rpg-rework-ui.js'),handler=ui.slice(ui.indexOf('if(t.dataset.itemLock)'),ui.indexOf('if(t.dataset.merge)'));
 assert.match(handler,/engine\.(setItemLock|lockItem)\(/);
 const equipped=ui.slice(ui.indexOf('const gearDetail='),ui.indexOf('if(parts)return{gearDetail'));
 assert.match(equipped,/itemProtectionControl\(selectedGear\)/);
 const shared=ui.slice(ui.indexOf("function itemProtectionControl("),ui.indexOf("function lockedRefineBlocked("));assert.match(shared,/data-item-lock=/);
});
test('cloud semantic comparison treats a changed item lock as divergent state (positive control)',()=>{
 const cloud=read('towerbound-cloud.js');
 const compare=cloud.slice(cloud.indexOf('function sameJsonValue('),cloud.indexOf('let archiveDbTask='));
 const context={};vm.createContext(context);
 const a={keys:{'tb-rpg-v2':JSON.stringify({characters:[{bag:[gear('item','head',{locked:true})]}]})}},b={keys:{'tb-rpg-v2':JSON.stringify({characters:[{bag:[gear('item','head',{locked:false})]}]})}};
 context.a=a;context.b=b;
 assert.equal(vm.runInContext(compare+';sameSave(a,b);',context),false);
});

test('latest authoritative friend gift RPC rejects locked and bound items before transfer',()=>{
 const migrations=fs.readdirSync(path.join(root,'supabase/migrations')).filter(f=>f.endsWith('.sql')).sort();
 let gift=null;
 for(const f of migrations){
  const sql=read('supabase/migrations/'+f);
  for(const match of sql.matchAll(/create\s+(?:or\s+replace\s+)?function\s+public\.tb_friend_send_gift\s*\([\s\S]*?end;\s*\$(?:function)?\$;/gi))gift=match[0];
 }
 assert.ok(gift,'actual server gift RPC must be present in migrations');
 const guard=gift.slice(gift.search(/if\s+v_item\s+is\s+null/i),gift.search(/v_available\s*:=/i));
 assert.match(guard,/v_item\s*->>\s*'locked'/i,'server checks lock before moving items');
 assert.match(guard,/v_item\s*->>\s*'bound'/i,'server checks the existing engine binding field');
});

test('auto salvage level threshold skips valuable and above-threshold common gear',()=>{
 const {e,c}=make();c.bag=[gear('low','head',{itemLevel:20}),gear('high','chest',{itemLevel:40}),gear('refined','legs',{refine:1}),gear('protected','hands',{locked:true})];
 const result=e.salvageGrayItems(c.id,{automatic:true,maxItemLevel:40});
 assert.equal(result.count,1);assert.deepEqual(result.itemIds,['low']);
 assert.deepEqual(c.bag.filter(x=>x.type==='equipment').map(x=>x.id),['high','refined','protected']);
});
test('manual salvage of unlocked refined item requires actual confirmation; boss/preset/lock always blocked',()=>{
 const {e,c}=make();c.bag=[gear('valuable','head',{refine:3}),gear('boss','weapon',{bossLoot:true}),gear('locked','ring',{locked:true})];
 let before=snapshot(e);assert.throws(()=>e.salvageItem(c.id,'valuable'),/подтвер/i);assert.equal(snapshot(e),before);
 assert.throws(()=>e.salvageItem(c.id,'boss',{confirmed:true}),/босс/i);assert.throws(()=>e.salvageItem(c.id,'locked',{confirmed:true}),/защ/i);assert.equal(snapshot(e),before);
 e.salvageItem(c.id,'valuable',{confirmed:true});assert.ok(!c.bag.some(i=>i.id==='valuable'));assert.ok(c.bag.some(i=>i.id==='locked'));
});
test('ambiguous duplicate IDs fail closed without losing or deduplicating inventory',()=>{
 const {e,c}=make();c.gear[0]=gear('duplicate','weapon');c.bag=[gear('duplicate','weapon',{refine:7}),gear('other','head')];const before=snapshot(e);
 assert.equal(e.equipBest(c.id).conflict,true);assert.equal(snapshot(e),before);
 assert.throws(()=>e.equipItem(c.id,'duplicate'),/повторяющ/i);assert.equal(snapshot(e),before);
});
test('manual two-handed equip moves explicitly locked weapon and offhand to bag intact',()=>{
 const {e,c}=make();c.gear[0]=gear('locked-weapon','weapon',{locked:true});c.gear[6]=gear('locked-offhand','offhand',{locked:true});c.bag=[gear('2h','weapon',{twoHanded:true,locked:true})];
 const before=allItems(c).map(i=>({...i}));const p=e.previewEquipmentOperation(c.id,{kind:'equip',itemId:'2h'});assert.equal(p.ok,true,p.error);assert.deepEqual(p.displacedItems.map(i=>i.id).sort(),['locked-offhand','locked-weapon']);
 e.equipItem(c.id,'2h');assert.equal(c.gear[0].id,'2h');assert.equal(c.gear[6],null);assertConserved(c,before);
});
test('preset application preserves malformed worn items and unknown non-ID bag data',()=>{
 const {e,c}=make();c.gear[0]=gear('old-weapon','weapon');c.bag=[gear('preset-weapon','weapon',{locked:true}),{type:'recovery-marker',quantity:1}];
 c.equipmentPresets=[{id:'p',name:'P',classId:c.classId,branchId:c.branch,slots:['preset-weapon',null,null,null,null,null,null,null,null]}];c.gear[1]=gear('old-legacy','chest',{legacyEquipment:true});
 const before=allItems(c).map(i=>({...i}));e.applyEquipmentPreset(c.id,'p');
 assert.equal(c.gear[0].id,'preset-weapon');assert.equal(c.gear[0].locked,true);assertConserved(c,before);
});
test('gem stack preview costs exactly one and locked charge is blocked symmetrically',()=>{
 const {e,c}=make();c.gear[1]=gear('chest','chest',{socketsAvailable:1});c.bag=[stone('gems',{quantity:5})];
 const p=e.previewEquipmentOperation(c.id,{kind:'gem',itemId:'chest',stoneId:'gems'});assert.equal(p.ok,true,p.error);assert.deepEqual(p.costs.map(x=>[x.id,x.quantity]),[['gems',1]]);
 e.setItemLock(c.id,'gems',true);const before=snapshot(e);
 assert.equal(e.previewEquipmentOperation(c.id,{kind:'gem',itemId:'chest',stoneId:'gems'}).ok,false);
 assert.throws(()=>e.insertGem(c.id,'chest','gems'),/защ/i);assert.equal(snapshot(e),before);
});
test('locked dangerous refinement with insurance retains chance, consumes guard only on failure',()=>{
 const {e,c}=make();c.gear[0]=gear('valuable','weapon',{refine:16,locked:true});c.bag=[{id:'refiner',type:'refine_stone',quantity:2},{id:'insurance',type:'safe_refine',quantity:2}];
 const p=e.previewEquipmentOperation(c.id,{kind:'refine',itemId:'valuable'});assert.equal(p.ok,true,p.error);assert.equal(p.chance,balance.equipment.refine_tiers.find(t=>t.from===16).chance);assert.equal(p.failure.destroyed,false);
 const result=e.refine(c.id,'valuable');assert.equal(result.success,false);assert.equal(result.destroyed,false);assert.equal(c.gear[0].locked,true);assert.equal(c.gear[0].refine,16);
 assert.equal(c.bag.find(i=>i.id==='insurance').quantity,1);assert.equal(c.bag.find(i=>i.id==='refiner').quantity,1);
});
test('generated IDs remain unique under fixed time/RNG without extra draws',()=>{
 let calls=0;const e=createEngine(balance,{now:()=>1,random:()=>{calls++;return 0.1;}}),c=e.createCharacter('Fixed RNG','assassin');
 const generated=e.state.characters[0],ids=[generated.id,...generated.bag.map(x=>x.id)];assert.equal(new Set(ids).size,ids.length);
 assert.equal(calls,2,'one draw per generated ID');
});
test('successful workshop exchange consumes 10 actual unlocked units, not stacks or locked units',async()=>{
 const {e,c}=make();c.bag=[stone('locked',{quantity:30,locked:true}),stone('first',{quantity:12}),stone('later',{quantity:4})];
 await workshop(e).exchange(c);assert.equal(c.bag.find(i=>i.id==='locked').quantity,30);assert.equal(c.bag.find(i=>i.id==='first').quantity,2);assert.equal(c.bag.find(i=>i.id==='later').quantity,4);assert.equal(c.bag.filter(i=>i.type==='enhancement_stone'&&i.level===2).length,1);
});


test('asynchronous workshop confirmation revalidates the protected inputs and cancels without spending',async()=>{
 const {e,c}=make();c.bag=[stone('sale',{level:2,quantity:3})];const before=snapshot(e);
 await assert.rejects(()=>workshop(e,async()=>false).market(c,'sell'),/отмен/i);assert.equal(snapshot(e),before);
 let confirm;const pending=workshop(e,()=>new Promise(resolve=>{confirm=resolve;})).market(c,'sell');assert.equal(typeof confirm,'function');
 e.setItemLock(c.id,'sale',true);const locked=snapshot(e);confirm(true);
 await assert.rejects(pending,/защ|недоступ|измен/i);assert.equal(snapshot(e),locked,'stale confirmation must not spend locked material');
});
