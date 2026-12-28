const assert=require('node:assert/strict');
const core=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
require('../familiar-life.js');
const A=globalThis.TBPetLife,ids=Object.keys(A.book);
const ui=require('node:fs').readFileSync(require.resolve('../rpg-rework-ui.js'),'utf8');
const chunk=ui.slice(ui.indexOf(' const familiarCommands='),ui.indexOf(' function callPet('));
const build=new Function('engine','window','battle','trackStatusValue','drawCards','campaignBattle','notify','logCombatEvent','showFloatingText','playSfx',chunk+';return applyPetCommand;');
let count=0;
for(const classId of Object.keys(balance.classes.classes)){
 const e=core.createEngine(balance);
 e.createCharacter('Испытатель',classId);
 const c=e.state.characters[0];
 e.state.account.familiarChest={version:1,owned:ids,last:null};
 c.run.active=true;c.run.id='test';
 for(const id of ids){
  e.chooseFamiliar(c.id,id);
  const f=()=>e.familiarOffer(c.id).options.find(p=>p.id===id);
  c.towerTrail.bonds??={};c.towerTrail.bonds[id]={kills:14};
  const act=(op,v)=>A.act(c,f(),op,v);
  assert.throws(()=>act('school','1'));
  c.towerTrail.bonds[id].kills=15;act('school','0');
  assert.throws(()=>act('mastery','focus'));
  c.towerTrail.bonds[id].kills=75;
  assert.throws(()=>act('mastery','link'));
  act('mastery','focus');
  assert.throws(()=>act('school','9'));
  c.towerTrail.bonds[id].kills=150;
  for(const school of ['0','1'])for(const mastery of ['link','focus']){
   act('evolve',4+Number(school));act('school',school);act('mastery',mastery);
   assert(A.panel(f(),true,String,classId).includes('data-op="mastery"'));
   c.run.stage={stage:10,expedition:true};
   e.familiarOpening(c.id);
   const rec=c.run.stage.familiarV1;
   assert.equal(rec.life.mastery,mastery);assert.equal(rec.life.school,+school);
   assert(A.skillHint(rec,c));assert.equal(rec.life.form,4+Number(school));
   c.run.playerHp=1;c.hand=[];
   const enemy={index:0,alive:true,hp:9},b={enemies:[enemy],targetIndex:0,cardBlock:0};
   const noop=()=>{},apply=build(e,{TBPetLife:A},b,(t,k,v)=>t[k]=v,n=>{c.hand.push(...Array(n).fill({}));return n},()=>true,noop,noop,noop,noop);
   assert(apply(c,rec));assert(rec.skillSpent);assert(!apply(c,rec));
   assert(c.hand.length<=10&&c.run.playerHp<=e.maxHp(c));
   const saved=JSON.parse(JSON.stringify(rec));
   assert.equal(saved.skillSpent,true);
   A.useSkills(saved,c,b,enemy,100,()=>assert.fail('repeat'),()=>assert.fail('repeat'));
   c.run.stage=null;
   count++;
  }
  c.towerTrail.bonds[id].life.until=Date.now()+60000;assert.throws(()=>act('school','0'));
  delete c.towerTrail.bonds[id].life.until;
 }
}
assert.equal(count,140);
console.log('OK: '+count+' hero, pet, skill and mastery combinations');

const effects={wolf:[{bleed:4},{block:6}],bat:[{poison:4},{heal:4}],golem:[{block:8},{vulnerable:2}],owl:[{weak:2},{draw:2}],raven:[{burn:4},{block:4,weak:1}]};
const links={assassin:{poison:3},bishop:{heal:3},dragonkin:{burn:3},destroyer:{vulnerable:1},elemental:{draw:1},duelist:{bleed:3},shaman:{block:4}};
function check(id,school,mastery,classId,hp=50,hand=0){
 const target={alive:true,hp:100},battle={cardBlock:0},c={classId,run:{playerHp:hp},hand:Array(hand)};
 const rec={commandUsed:true,id,kills:150,life:{school,mastery}};
 const action=()=>A.useSkills(rec,c,battle,target,100,(t,k,v)=>t[k]=v,()=>c.hand.push(1));
 action();action();
 const values={block:battle.cardBlock,draw:c.hand.length-hand,heal:c.run.playerHp-hp,...target};
 delete values.alive;delete values.hp;
 return Object.fromEntries(Object.entries(values).filter(([,n])=>n));
}
for(const id of ids)for(const i of [0,1])assert.deepEqual(check(id,i,'focus','bishop'),effects[id][i]);
for(const [classId,link] of Object.entries(links)){
 const expected={bleed:2};
 for(const [k,v] of Object.entries(link))expected[k]=(expected[k]||0)+v;
 assert.deepEqual(check('wolf',0,'link',classId),expected);
}
assert.deepEqual(check('owl',1,'focus','elemental',100,10),{});
assert.deepEqual(check('bat',1,'link','bishop',99),{heal:1});
console.log('OK: exact effects, capped healing and full hand');
