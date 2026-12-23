'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const root=process.env.TB_ROOT||process.cwd(),ui=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),{createEngine}=require(process.env.TB_ENGINE||path.join(root,'rpg-rework-v2.js'));
const dir=process.env.TB_CONFIG||path.join(root,'configs/balance'),balance=Object.fromEntries(fs.readdirSync(dir).filter(n=>n.endsWith('.json')).map(n=>[n.slice(0,-5),JSON.parse(fs.readFileSync(path.join(dir,n),'utf8'))]));
const engine=createEngine(balance),esc=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'),source=ui.slice(ui.indexOf(' function uniqueEquipmentDescription('),ui.indexOf(' function effectiveEquipmentStats('));
function fixture(id,slot,extra={}){return{type:'equipment',classId:'assassin',rarity:'Легендарная',uniqueId:'assassin.unique.'+id,slot,uniqueEffects:{specializationDamage:999},...extra};}
test('real canonical unique description in bag and gear markup: exact scope, caps, no forged numbers',()=>{
 assert.ok(source.includes('function itemDescriptionText('),'shared inventory description and unique helper');const ctx={engine,esc,SHOP_ITEM_DETAILS:{},itemTypeDescriptions:{equipment:'Обычное описание'}};vm.createContext(ctx);vm.runInContext(source+';this.description=itemDescriptionText;this.worn=uniqueEquipmentMarkup;',ctx);
 for(const [id,slot,pct] of [['weapon','weapon','6%'],['armor','chest','4%'],['charm','amulet','8%']]){
  const item=fixture(id,slot);const canonical=engine.getUniqueEquipmentProperty(item);assert.ok(canonical);assert.match(ctx.description(item),/УНИКАЛЬНОЕ СВОЙСТВО/);assert.ok(ctx.description(item).includes(canonical.description));assert.ok(ctx.worn(item).includes(pct));assert.ok(ctx.worn(item).includes(canonical.description));assert.doesNotMatch(ctx.worn(item),/999/);
 }
 const fake=fixture('weapon','head');assert.equal(ctx.worn(fake),'');assert.equal(ctx.description(fake),'Обычное описание');
 assert.match(ctx.description(fixture('charm','amulet')),/резонанса[\s\S]*15%[\s\S]*автобою[\s\S]*30%/);
 assert.match(ui,/itemProtectionControl\(selectedGear\)\+uniqueEquipmentMarkup\(selectedGear\)/,'worn detail uses actual canonical helper');
 assert.match(ui,/description=itemDescriptionText\(selected\)/,'inventory detail consumes same canonical getter');
 assert.match(ui,/сила резонанса/,'resonance label no longer misidentifies unique bonus as a set');
});
