'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const root=process.env.TOWERBOUND_REPO||process.cwd(),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const clone=x=>JSON.parse(JSON.stringify(x)),now=()=>1700000000000;
function fixture({slot='ring',inBag=false,materials=50}={}){
 let draws=0;const e=createEngine(clone(config),{random:()=>{draws++;return .25;},now});e.createCharacter('QA','assassin');const c=e.state.characters[0];c.level=55;c.branch='poison';c.gear=Array(9).fill(null);c.run.stage=null;c.run.active=false;
 const gem={stoneType:{class_id:'assassin',branch_id:'poison',crit_per_level:.015},level:2,stoneId:'test-gem'};
 const item={id:'item-1',name:'QA equipment',type:'equipment',slot,rarity:'Легендарная',classId:'assassin',branch:'poison',branchId:'poison',equipmentVersion:3,equipmentSet:true,setId:'assassin.set.legendary',itemLevel:100,stats:slot==='ring'?{critDamage:.07,damageBonus:.06}:slot==='amulet'?{crit:.025,healthPercent:.07}:{health:100,defense:10},refine:10,socketsAvailable:2,installedGems:[clone(gem)],sockets:[clone(gem)],enchant:'+5% физического урона',locked:true,bossLoot:true};
 c.bag=[{id:'material-a',type:'craft_material',quantity:Math.min(20,materials)},{id:'material-b',type:'craft_material',quantity:Math.max(0,materials-20)}].filter(x=>x.quantity>0);
 if(inBag)c.bag.push(item);else c.gear[slot==='ring'?7:slot==='amulet'?5:1]=item;
 c.equipmentPresets=[{id:'p',name:'Preset',slots:Array.from({length:9},(_,i)=>i===7?item.id:null)}];c.run.playerHp=e.maxHp(c);c.run.snapshot={stage:1,gear:clone(c.gear)};c.progress.currentStage=1;
 return{e,c,item,draws:()=>draws};
}
const request={kind:'reforge',itemId:'item-1',from:'critDamage',to:'healthPercent'};
const plan=f=>f.e.previewEquipmentOperation(f.c.id,request);
const count=f=>f.c.bag.filter(x=>x.type==='craft_material').reduce((n,x)=>n+x.quantity,0);
test('RED exact preview has no RNG or live mutation; material cost and concrete raw/actual outcome disclosed',()=>{
 const f=fixture(),before=JSON.stringify(f.e.state),draws=f.draws(),p=plan(f);
 assert.equal(p.ok,true,p.error);assert.deepEqual(p.result.beforeStats,{critDamage:.07,damageBonus:.06});assert.deepEqual(p.result.afterStats,{healthPercent:.07,damageBonus:.06});
 assert.equal(p.costs.reduce((n,x)=>n+x.quantity,0),50);assert.equal(p.result.expected!=null,true);
 assert.ok(p.after.maxHp>p.before.maxHp);assert.ok(p.after.combatStats.critMultiplier<p.before.combatStats.critMultiplier);
 assert.equal(p.after.currentHp,p.before.currentHp,'HP gain is not a heal');assert.equal(JSON.stringify(f.e.state),before);assert.equal(f.draws(),draws);
});
test('RED actual application preserves protected item identity and all metadata plus checkpoint; one-time paid exact replacement',()=>{
 const f=fixture(),p=plan(f);assert.equal(p.ok,true,p.error);const before=clone(f.item),draws=f.draws();
 f.e.applyReforge(f.c.id,{...request,expected:p.result.expected});const got=f.c.gear[7];assert.equal(got.id,before.id);assert.deepEqual(got.stats,p.result.afterStats);
 for(const key of Object.keys(before))if(key!=='stats')assert.deepEqual(got[key],before[key],key);
 assert.equal(count(f),0);assert.deepEqual(f.c.run.snapshot.gear[7],got);assert.equal(f.draws(),draws);
 const committed=JSON.stringify(f.e.state);assert.throws(()=>f.e.applyReforge(f.c.id,{...request,expected:p.result.expected}));assert.equal(JSON.stringify(f.e.state),committed);
 const restored=createEngine(clone(config),{state:clone(f.e.state),random:()=>.25,now});assert.equal(restored.previewEquipmentOperation(f.c.id,{...request,from:'damageBonus',to:'crit'}).ok,false);
});
test('RED insufficient funds/forged target/stale item/duplicate item IDs fail without consumption or mutation',()=>{
 const f=fixture({materials:49}),before=JSON.stringify(f.e.state);assert.equal(plan(f).ok,false);assert.equal(JSON.stringify(f.e.state),before);
 const full=fixture(),p=plan(full);assert.equal(p.ok,true,p.error);
 const opts={...request,expected:p.result.expected};
 for(const forged of [{to:'attack'},{from:'damageBonus',to:'healthPercent'},{value:999}]){const original=JSON.stringify(full.e.state);assert.throws(()=>full.e.applyReforge(full.c.id,{...opts,...forged}));assert.equal(JSON.stringify(full.e.state),original);}
 full.item.refine++;const changed=JSON.stringify(full.e.state);assert.throws(()=>full.e.applyReforge(full.c.id,opts));assert.equal(JSON.stringify(full.e.state),changed);
});
test('RED bag reforge never equips item or changes hero stats; HP reducing equipped reforge clamps but never heals',()=>{
 const f=fixture({inBag:true});let p=plan(f);assert.equal(p.ok,true,p.error);assert.deepEqual(p.after.combatStats,p.before.combatStats);f.e.applyReforge(f.c.id,{...request,expected:p.result.expected});assert.equal(f.c.gear[7],null);assert.equal(f.c.bag.find(x=>x.id==='item-1').stats.healthPercent,.07);
 const g=fixture({slot:'amulet'}),req={...request,from:'healthPercent',to:'critDamage'};p=g.e.previewEquipmentOperation(g.c.id,req);assert.equal(p.ok,true,p.error);g.e.applyReforge(g.c.id,{...req,expected:p.result.expected});assert.equal(g.c.run.playerHp,g.e.maxHp(g.c));assert.ok(g.c.run.playerHp<p.before.currentHp);
});
test('all rarities and four offered replacements preserve native stat budget, exact cores and single use',()=>{
 const rarity=['Обычная','Редкая','Эпическая','Легендарная','Богоподобная'],large=[.025,.035,.05,.07,.09],damage=[.02,.03,.045,.06,.08],crit=[.01,.015,.02,.025,.035],cost=[20,20,20,50,100];
 for(let i=0;i<rarity.length;i++)for(const slot of ['ring','amulet'])for(let option=0;option<2;option++){
  const f=fixture({slot,materials:120});f.item.rarity=rarity[i];f.item.stats=slot==='ring'?{critDamage:large[i],damageBonus:damage[i]}:{crit:crit[i],healthPercent:large[i]};const options=f.e.getReforgeOptions(f.c.id,f.item.id);assert.equal(options.ok,true);assert.equal(options.cost,cost[i]);const row=options.options[option],req={kind:'reforge',itemId:f.item.id,from:row.from,to:row.to};
  const p=f.e.previewEquipmentOperation(f.c.id,req);assert.equal(p.ok,true,p.error);assert.equal(p.result.afterStats[row.to],row.value);assert.equal(Object.keys(p.result.afterStats).length,2);assert.ok(!Object.hasOwn(p.result.afterStats,row.from));
  f.e.applyReforge(f.c.id,{...req,expected:p.result.expected});assert.equal(count(f),120-cost[i]);assert.equal(f.e.getReforgeOptions(f.c.id,f.item.id).ok,false);
 }
});
test('eligibility rejects corrupt, foreign, legacy, special, locked materials and active encounter without writes',()=>{
 for(const change of [f=>f.item.legacyEquipment=true,f=>f.item.class_id='bishop',f=>f.item.uniqueEffects={specializationPower:.1},f=>f.item.stats.attack=1,f=>f.item.stats.critDamage=.11,f=>f.c.gear[6]=clone(f.item),f=>f.c.run.stage={stage:1},f=>f.c.bag[0].locked=true]){
  const f=fixture();change(f);const before=JSON.stringify(f.e.state);assert.equal(plan(f).ok,false);assert.equal(JSON.stringify(f.e.state),before);
 }
 const armor=fixture({slot:'chest'});assert.equal(armor.e.getReforgeOptions(armor.c.id,armor.item.id).ok,false);
});
test('real checkpoint death restores reforged item and one-time receipt, never refunds spent cores',()=>{
 const f=fixture({materials:80});f.c.run.active=true;f.c.run.snapshot={stage:1,hp:f.c.run.playerHp,silver:f.c.silver,deck:[],gear:clone(f.c.gear),relics:[]};
 const p=plan(f);assert.equal(p.ok,true,p.error);f.e.applyReforge(f.c.id,{...request,expected:p.result.expected});const item=clone(f.c.gear[7]),left=count(f);f.c.run.playerHp=0;
 const result=f.e.confirmDeath(f.c.id);assert.equal(result.checkpointRestored,true);assert.deepEqual(f.c.gear[7],item);assert.equal(count(f),left);assert.equal(f.e.getReforgeOptions(f.c.id,item.id).ok,false);
});
test('UI preview/cancel is read-only, real handler applies exactly once and only after explicit choice',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),source=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),start=source.indexOf(' let reforgeSelection=null;'),end=source.indexOf(' let refinementHistoryOpen=false;',start);
 assert.ok(start>=0&&end>start);const f=fixture(),panel={dataset:{reforgeItem:f.item.id},isConnected:true,outerHTML:''};let saved=0,renders=0;
 const ctx=vm.createContext({engine:f.e,live:()=>f.c,root:{contains:()=>true},screen:'profile',battle:null,trainingSession:null,guildRaid:null,dailyBossSession:null,towerFloorSession:null,esc:String,equipmentPreviewDelta:()=>'<p>Макс. ОЗ</p>',equipmentPreviewCost:()=>'<p>50 ядер</p>',notify:()=>{},save:()=>saved++,renderWithScrollSave:()=>renders++,captureRewardVisual:()=>null,playSfx(){},rewardVisual(){}});
 vm.runInContext(source.slice(start,end),ctx);const action=(mode,extra={})=>ctx.handleReforgeAction({dataset:{reforgeAction:mode,reforgeItem:f.item.id,...extra},closest:()=>panel}),before=JSON.stringify(f.e.state);
 assert.match(ctx.reforgePanelMarkup(f.c,f.item),/50 ядер/);action('preview',{reforgeFrom:'critDamage',reforgeTo:'healthPercent'});assert.match(panel.outerHTML,/ПЕРЕКОВАТЬ/);assert.equal(JSON.stringify(f.e.state),before);assert.equal(saved,0);action('cancel');assert.equal(JSON.stringify(f.e.state),before);assert.equal(saved,0);action('apply');assert.equal(saved,0);
 action('preview',{reforgeFrom:'critDamage',reforgeTo:'healthPercent'});action('apply');assert.equal(saved,1);assert.equal(renders,1);assert.equal(count(f),0);assert.equal(f.item.stats.healthPercent,.07);action('apply');assert.equal(saved,1);
 assert.match(source,/data-reforge-action[^\n]+event\.isTrusted===true/);assert.match(source,/button\.hasAttribute\("data-reforge-action"\)/);
});
