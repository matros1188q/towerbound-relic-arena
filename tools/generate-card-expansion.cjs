#!/usr/bin/env node
// Generates cards-expansion.js (data) and placeholder art. Run after adding real PNGs to assets/cards/<id>.png:
//   node tools/generate-card-expansion.cjs
// Cards whose PNG exists use it; the rest use assets/cards/placeholder/<class>-<kind>.svg.
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const SPEC=require('./card-expansion-spec.cjs');
const STATUS_AMOUNT={poison:3,bleed:3,burn:3,weak:2,vulnerable:2};
const SLOTS=[
 {k:'atk1',kind:'attack',rarity:'common',cost:1,fx:()=>({damage:7})},
 {k:'atk2',kind:'attack',rarity:'common',cost:2,fx:()=>({damage:14})},
 {k:'cheap',kind:'attack',rarity:'common',cost:0,fx:()=>({damage:4})},
 {k:'apply',kind:'attack',rarity:'common',cost:1,fx:s=>({damage:4,[s.status]:STATUS_AMOUNT[s.status]})},
 {k:'aoe',kind:'attack',rarity:'common',cost:2,fx:()=>({damageAll:8})},
 {k:'heavy',kind:'attack',rarity:'rare',cost:2,fx:s=>({damage:8,[s.status]:STATUS_AMOUNT[s.status]*2})},
 {k:'vuln',kind:'attack',rarity:'rare',cost:1,fx:()=>({damage:8,vulnerable:2})},
 {k:'scaler',kind:'attack',rarity:'rare',cost:1,fx:s=>({poison:{damage:3,damagePerPoison:2},bleed:{damage:3,damagePerBleed:2},missing:{damage:4,damageMissingHp:0.3},block:{damage:6,bonusDamageIfBlock:8},next:{damage:6,nextAttackDamage:5}})[s.scaler]},
 {k:'armed',kind:'attack',rarity:'rare',cost:2,fx:()=>({damage:10,block:10})},
 {k:'multi',kind:'attack',rarity:'rare',cost:1,fx:()=>({damage:4,hits:3})},
 {k:'finish',kind:'attack',rarity:'rare',cost:2,fx:()=>({damage:18})},
 {k:'xcost',kind:'attack',rarity:'rare',cost:0,costX:true,fx:()=>({damagePerEnergy:7})},
 {k:'bigaoe',kind:'attack',rarity:'epic',cost:3,exhaust:true,fx:()=>({damageAll:16})},
 {k:'block1',kind:'defense',rarity:'common',cost:1,fx:()=>({block:8})},
 {k:'blockdraw',kind:'defense',rarity:'common',cost:1,fx:()=>({block:5,draw:1})},
 {k:'heal',kind:'defense',rarity:'rare',cost:1,fx:()=>({block:6,heal:6})},
 {k:'retain',kind:'defense',rarity:'rare',cost:2,retain:true,fx:()=>({block:14})},
 {k:'weaken',kind:'skill',rarity:'common',cost:1,fx:()=>({weak:3,draw:1})},
 {k:'draw',kind:'skill',rarity:'common',cost:1,fx:()=>({draw:2})},
 {k:'energy',kind:'skill',rarity:'rare',cost:0,exhaust:true,fx:()=>({energy:2})},
 {k:'strength',kind:'skill',rarity:'epic',cost:1,exhaust:true,power:true,fx:()=>({strength:2})},
 {k:'dexterity',kind:'skill',rarity:'epic',cost:1,exhaust:true,power:true,fx:()=>({dexterity:2})}
];
const upgrade=(fx,slot)=>{
 const out={};
 for(const [key,value] of Object.entries(fx)){
  if(['strength','dexterity','draw','hits','weak','vulnerable'].includes(key))out[key]=key==='hits'?value:value+1;
  else if(key==='energy')out[key]=value;
  else if(key==='damageMissingHp')out[key]=0.4;
  else out[key]=Math.ceil(value*1.35);
 }
 return out;
};
const dmgWord={fire:'огненного урона',ice:'ледяного урона',dark:'тёмного урона',physical:'урона'};
const STATUS_RU={poison:'яда',bleed:'кровотечения',burn:'горения',weak:'слабости',vulnerable:'уязвимости'};
function describe(fx,type,traits={}){
 const word=dmgWord[type]||'урона',parts=[];
 if(fx.damagePerEnergy)parts.push(fx.damagePerEnergy+' '+word+' за каждую единицу потраченной энергии');
 else if(fx.hits)parts.push(fx.damage+' '+word+' × '+fx.hits);
 else if(fx.damage)parts.push(fx.damage+' '+word);
 if(fx.damageAll)parts.push(fx.damageAll+' '+word+' всем врагам');
 if(fx.damagePerPoison)parts.push('+'+fx.damagePerPoison+' урона за каждую единицу яда на цели');
 if(fx.damagePerBleed)parts.push('+'+fx.damagePerBleed+' урона за каждую единицу кровотечения на цели');
 if(fx.damageMissingHp)parts.push('+'+Math.round(fx.damageMissingHp*100)+'% от недостающих ОЗ к урону');
 if(fx.bonusDamageIfBlock)parts.push('+'+fx.bonusDamageIfBlock+' урона, если есть броня');
 if(fx.block)parts.push(fx.block+' брони');
 if(fx.heal)parts.push('восстанавливает '+fx.heal+' ОЗ');
 for(const key of ['poison','bleed','burn','weak','vulnerable'])if(fx[key])parts.push(fx[key]+' ед. '+STATUS_RU[key]);
 if(fx.nextAttackDamage)parts.push('следующая атака +'+fx.nextAttackDamage);
 if(fx.draw)parts.push('добор '+fx.draw);
 if(fx.energy)parts.push('+'+fx.energy+' энергии');
 if(fx.strength)parts.push('+'+fx.strength+' к урону атак до конца боя');
 if(fx.dexterity)parts.push('+'+fx.dexterity+' к броне до конца боя');
 if(traits.exhaust)parts.push('Истощение');
 if(traits.retain)parts.push('Сохранение');
 return parts.join(' · ');
}
const cards={};const names=new Set();
for(const spec of SPEC){
 if(spec.names.length!==SLOTS.length)throw new Error(spec.branch+' needs '+SLOTS.length+' names, has '+spec.names.length);
 SLOTS.forEach((slot,index)=>{
  const id=spec.branch+'_x_'+slot.k,fx=slot.fx(spec),name=spec.names[index];
  if(names.has(name))throw new Error('duplicate name '+name);names.add(name);
  const damageType=(fx.damage||fx.damageAll||fx.damagePerEnergy)&&spec.type!=='physical'?spec.type:undefined;
  const effects={...fx};if(damageType)effects.damageType=damageType;
  const up=upgrade(fx);const upgradedEffects={...up};if(damageType)upgradedEffects.damageType=damageType;
  const kind=slot.power?'power':slot.kind;
  const artFile=path.join(root,'assets/cards',id+'.png'),hasArt=fs.existsSync(artFile)&&fs.statSync(artFile).size>1024;
  const card={id,name,classId:spec.cls,branchId:spec.branch,type:slot.kind==='skill'?'skill':slot.kind,rarity:slot.rarity,cost:slot.cost,
   description:describe(effects,spec.type,slot),upgradedDescription:describe(upgradedEffects,spec.type,slot),effects,upgradedEffects,
   image:hasArt?'./assets/cards/'+id+'.png':'./assets/cards/placeholder/'+spec.cls+'-'+kind+'.svg',placeholderArt:!hasArt,expansion:true};
  if(slot.costX){card.costX=true;card.isXCost=true;}
  if(slot.exhaust)card.exhaust=true;if(slot.retain)card.retain=true;if(slot.power)card.isPower=true;
  cards[id]=card;
 });
}
const out='// Generated by tools/generate-card-expansion.cjs from tools/card-expansion-spec.cjs. Do not edit by hand.\n(function(root){\n "use strict";\n const cards='+JSON.stringify(cards)+';\n const api=Object.freeze({version:1,count:'+Object.keys(cards).length+',cards});\n root.TowerboundCardExpansion=api;\n if(typeof module!=="undefined"&&module.exports)module.exports=api;\n})(typeof window!=="undefined"?window:globalThis);\n';
fs.writeFileSync(path.join(root,'cards-expansion.js'),out);
// Placeholder art: one SVG per class and card kind.
const COLORS={assassin:'#7a3b8f',bishop:'#d6b85a',dragonkin:'#c8502d',destroyer:'#9c3a3a',elemental:'#3a7fb5',duelist:'#4f8f6a',shaman:'#7a6a3a'};
const GLYPH={attack:'M30 150 L110 70 L130 90 L50 170 Z M105 55 L145 45 L135 85 Z',defense:'M80 40 L130 60 L125 120 Q80 170 80 170 Q35 120 35 60 Z',skill:'M80 40 L95 75 L135 80 L105 105 L115 145 L80 125 L45 145 L55 105 L25 80 L65 75 Z',power:'M80 35 L120 80 L80 165 L40 80 Z'};
const dir=path.join(root,'assets/cards/placeholder');fs.mkdirSync(dir,{recursive:true});
for(const [cls,color] of Object.entries(COLORS))for(const [kind,glyph] of Object.entries(GLYPH)){
 fs.writeFileSync(path.join(dir,cls+'-'+kind+'.svg'),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 200" width="320" height="400"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+color+'"/><stop offset="1" stop-color="#14121c"/></linearGradient></defs><rect width="160" height="200" rx="14" fill="url(#g)"/><rect x="6" y="6" width="148" height="188" rx="10" fill="none" stroke="#ffffff55" stroke-width="2"/><g transform="translate(0,6)" fill="#ffffffcc"><path d="'+glyph+'"/></g><text x="80" y="188" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#ffffff99">АРТ СКОРО</text></svg>\n');
}
const placeholders=Object.values(cards).filter(card=>card.placeholderArt).length;
console.log('cards:',Object.keys(cards).length,'placeholders:',placeholders,'with art:',Object.keys(cards).length-placeholders);
