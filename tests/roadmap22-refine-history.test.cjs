'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test');
const root=process.env.TB_ROOT||process.cwd();
const {createEngine}=require(path.join(root,'rpg-rework-v2.js'));
const configs=path.join(root,'configs/balance'),balance=Object.fromEntries(fs.readdirSync(configs).filter(f=>f.endsWith('.json')).map(f=>[f.slice(0,-5),JSON.parse(fs.readFileSync(path.join(configs,f),'utf8'))]));
function fixture(level=0,roll=0,guard=false,locked=false,qty=70){
 let clock=1800000000000;
 const e=createEngine(balance,{now:()=>++clock,random:()=>roll});
 const c=e.createCharacter('QA','assassin'),hero=e.state.characters.find(x=>x.id===c.id);
 hero.bag=[{id:'refiner',type:'refine_stone',quantity:qty},...(guard?[{id:'guard',type:'safe_refine',quantity:qty}]:[])];
 hero.gear[0]={id:'dagger',type:'equipment',classId:'assassin',name:'QA dagger',slot:'weapon',itemLevel:25,refine:level,rarity:'Редкая',stats:{attack:5},locked};
 return {e,c:hero};
}
function rows(e,c){assert.equal(typeof e.getRefinementHistory,'function');return e.getRefinementHistory(c.id)}
test('real successful attempt records exact chance, before-after and actual cost',()=>{
 let {e,c}=fixture();const p=e.previewEquipmentOperation(c.id,{kind:'refine',itemId:'dagger'}),result=e.refine(c.id,'dagger'),r=rows(e,c)[0];
 assert.equal(r.itemId,'dagger');assert.equal(r.before,0);assert.equal(r.after,1);assert.equal(r.success,result.success);assert.equal(r.chance,p.chance);assert.equal(r.refineStoneCost,1);assert.equal(r.guardCost,0);assert.equal(r.destroyed,false);
});
test('failed protected attempt consumes guard and logs it; failed destruction records missing after',()=>{
 let {e,c}=fixture(16,.999,true,true);e.refine(c.id,'dagger');let r=rows(e,c)[0];assert.equal(r.before,16);assert.equal(r.after,16);assert.equal(r.success,false);assert.equal(r.guardCost,1);assert.equal(r.destroyed,false);
 ({e,c}=fixture(16,.999,false,false));e.refine(c.id,'dagger');r=rows(e,c)[0];assert.equal(r.before,16);assert.equal(r.after,null);assert.equal(r.destroyed,true);assert.equal(r.guardCost,0);assert.equal(c.gear[0],null);
});
test('blocked danger or no resource never records history; preview never touches real state',()=>{
 let {e,c}=fixture(16,.999,false,true);const before=JSON.stringify(e.state);assert.equal(e.previewEquipmentOperation(c.id,{kind:'refine',itemId:'dagger'}).ok,false);assert.throws(()=>e.refine(c.id,'dagger'));assert.equal(JSON.stringify(e.state),before);assert.deepEqual(rows(e,c),[]);
 ({e,c}=fixture(0,0,false,false,0));assert.throws(()=>e.refine(c.id,'dagger'));assert.deepEqual(rows(e,c),[]);
});
test('history bounded, reload persists, returned rows detached',()=>{
 const {e,c}=fixture(5,.999,true,false,70);
 for(let i=0;i<60;i++)e.refine(c.id,'dagger');
 const r=rows(e,c);assert.ok(r.length>0&&r.length<=50);assert.ok(r.every((v,i)=>!i||r[i-1].time>=v.time));
 const before=JSON.stringify(e.state);r[0].before=-1;assert.equal(JSON.stringify(e.state),before);
 const restored=createEngine(balance,{state:JSON.parse(before)});assert.deepEqual(rows(restored,c),rows(e,c));
});
