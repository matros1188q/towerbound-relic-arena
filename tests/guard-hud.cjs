const assert=require('node:assert/strict'),fs=require('node:fs');
const A=require('../living-tower-adventures.js');
const ui=fs.readFileSync(require.resolve('../rpg-rework-ui.js'),'utf8');
const b={round:1,enemies:[{index:1,alive:true,hp:100}]};
const {guardRoundLabel:label,guardCardHint:hint}=new Function('window','battle','cardKind',ui.slice(ui.indexOf(' function activeGuard('),ui.indexOf(' function guardGuideMarkup('))+';return {guardRoundLabel,guardCardHint}')({TowerboundLivingAdventures:A},b,x=>x);
const test=(kind,cost=1,byTarget={1:{damage:10}},disabled=false,deadFromCost=false)=>hint(kind,{price:{cost},byTarget,deadFromCost},{currentEnergy:2},disabled);
assert.equal(label(),'');
for(const [cls,steps] of Object.entries({assassin:'aa',bishop:'dd',dragonkin:'sss',destroyer:'da',elemental:'as',duelist:'ad',shaman:'das'})){
 const g=b.lyraGuard={cls,count:0,index:1};b.round=1;
 for(const step of steps){
  const kind=({a:'attack',d:'defense',s:'skill'})[step],old=JSON.stringify(b);
  assert(label().includes(g.count+'/'+steps.length));assert(test(kind));
  assert(!test(kind,0));assert(!test(kind,3));assert(!test(kind,1,{},true));assert(!test(kind,1,{},false,true));
  assert.equal(JSON.stringify(b),old);
  A.guardStep(g,{cost:1,kind,hit:kind==='attack'},b.round);b.round=2;
 }
 assert.equal(label(),'');assert(!test('attack'));
}
b.lyraGuard={cls:'duelist',count:0,index:1};
assert(!test('attack',1,{0:{damage:8}}));assert(!test('attack',1,{1:{damage:8,conditional:true}}));
assert(test('attack',1,{0:{damage:9},1:{shieldDamage:4}}));
b.enemies[0].alive=false;assert.equal(label(),'');assert(!test('attack'));
console.log('OK guardian HUD, target selection, area, energy, locked cards, read-only previews');
