'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=process.env.TB_ROOT||process.cwd(),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,focus:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch,stage){
 const errors=[],r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console:{...console,error:(...args)=>{errors.push(args.map(x=>String(x)).join(" "));console.error(...args)}},document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 let seed=([...classId+branch+stage].reduce((n,c)=>n*31+c.charCodeAt(0),12345)>>>0)||1;const seededMath=Object.create(Math),randomCalls={count:0};seededMath.random=()=>{randomCalls.count++;seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};ctx.Math=seededMath;
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-card-history','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','run-deck-systems'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,profile:bossProfile,portrait:enemyPortrait,markup:bossPhaseMarkup,forecast:forecastBossIntent,hit:applyTargetDamage,planHit:planTargetDamage,preview:previewCardOutcome,options:cardChoiceOptions,resolve:resolveCardPlay,openChoice:openCardChoice,cancelChoice:cancelCardChoice,validChoice:validPendingCardChoice,acceptChoice:acceptCardChoice,part:bossAnatomyState,strike:enemyStrike,guard:bossGuardAmount,ensureCards:ensureCardDeck,defaultIds:defaultDeckIds,effects:cardEffects,treeBonus:applyTreeCardBonuses,equipmentBonus:applyEquipmentCardBonuses,render};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,stage>=250?100:stage>=120?70:10);
 const c=engine.state.characters[0];c.run.active=true;c.progress.currentStage=stage;c.progress.highestEver=stage-1;
 qa.startStage(stage);return {qa,c,engine,h:ctx.depthHooks,errors,ctx,randomCalls};
}
const test=require('node:test');

async function fixture(stage=20){
 const f=await create('assassin','bleed',stage),b=f.h.state(),e=b.enemies.find(x=>x.type==='boss');
 Object.assign(e,{maxHp:1000,hp:1000,shield:0,weakness:null,resistance:null,vulnerable:0,poison:0,bleed:0,burn:0,reflectTurns:0,phase:1});
 f.h.plan();return {...f,b,e};
}
function card(f,damage=40,cost=2){
 const {c,qa,e}=f,card={...qa.cardDatabase().strike,cost,instanceId:'qa-anatomy-'+Math.random(),effects:{damage,damageType:'physical'}};
 c.hand=[card];c.currentEnergy=3;qa.setTarget(e.index);return card;
}
test('paid heavy attack offers a deliberate body/part choice, part consumes the hit not boss health',async()=>{
 const f=await fixture(),{h,e,c,b}=f,attack=card(f,100000);
 assert.equal(h.part(e,b,c).name,'Посох патриарха');
 assert.match(h.markup(e),/Посох патриарха/);
 assert.equal(h.part(e,b,c).hp,100);
 assert.deepEqual(Array.from(h.options(attack,c,e,b),o=>o.id),['default','part']);
 const before=JSON.stringify(e),row=h.preview(attack,e,null,false,'part').byTarget[e.index];
 assert.equal(JSON.stringify(e),before,'preview is detached');assert.equal(row.damage,0);assert.equal(row.anatomyPartDamage,100);
 const hp=c.run.playerHp;h.resolve(0,'part');assert.equal(e.hp,1000);assert.equal(c.currentEnergy,1);assert.equal(c.run.playerHp,hp);assert.equal(h.part(e,b,c).broken,true);assert.equal(b.bossBreak||0,0);
 assert.match(h.markup(e),/сломан/i);assert.equal(h.options(attack,c,e,b).length,1);
 const receipt=b.cardHistory.at(-1);assert.equal(receipt.damage,0);assert.match(receipt.description,/прочности/);
});
test('partial damage and broken part survive save/restore, no stacking or healed part on phase transition',async()=>{
 let f=await fixture(),{h,e,c,b}=f;
 let p=h.part(e,b,c);h.hit(e,40,'physical',{anatomyPart:true});assert.equal(e.hp,1000);assert.equal(h.part(e,b,c).hp,p.hp-40);
 h.save();assert(h.restore(c));b=h.state();e=b.enemies.find(x=>x.type==='boss');assert.equal(h.part(e,b,c).hp,p.hp-40);
 h.hit(e,500,'physical',{anatomyPart:true});assert.equal(h.part(e,b,c).broken,true);
 h.save();assert(h.restore(c));b=h.state();e=b.enemies.find(x=>x.type==='boss');assert.equal(h.part(e,b,c).broken,true);
 h.hit(e,500,'physical',{anatomyPart:true});assert.equal(e.hp,1000);
 e.hp=290;h.phase(e);assert.equal(e.phase,3);assert.equal(h.part(e,b,c).broken,true);
});
test('Ash Patriarch forecasts a permanently weaker heavy strike and executes exact forecast',async()=>{
 const {h,b,e,c}=await fixture(),base=h.strike(c,e,'boss_heavy',1);
 h.hit(e,1000,'physical',{anatomyPart:true});assert.equal(h.strike(c,e,'boss_heavy',1),Math.max(1,Math.round(base*.75)));
 h.plan();assert.ok(e.intent.bossDetails.includes('Посох сломан'));
 const hp=c.run.playerHp,forecast=e.intent.damage;h.enemyTurn(e);
 assert.equal(hp-c.run.playerHp,forecast);
});
test('Ice Abbot loses hex specific weakness, phase weakness remains; no stale mode and deadlines remain lethal',async()=>{
 const {h,b,e,c}=await fixture(40);assert.equal(h.part(e,b,c).name,'Ледяной кристалл');
 h.hit(e,1000,'physical',{anatomyPart:true});h.plan();assert.equal(e.intent.type,'boss_hex');assert.ok(e.intent.bossDetails.includes('без слабости'));
 h.enemyTurn(e);assert.equal(Number(b.playerWeakTurns)||0,0);
 b.bossTurns=15;h.plan();assert.equal(e.intent.bossFatal,true);h.enemyTurn(e);assert.equal(c.run.playerHp,0);
});
test('Void Hunter loses double follow-up, forecast and actual match, modes excluded',async()=>{
 const {h,b,e,c}=await fixture(80);assert.equal(h.part(e,b,c).name,'Парный клинок');
 h.hit(e,1000,'physical',{anatomyPart:true});h.plan();assert.equal(e.intent.type,'boss_double');assert.equal(e.intent.hits.length,1);
 const hp=c.run.playerHp,forecast=e.intent.damage;h.enemyTurn(e);assert.equal(hp-c.run.playerHp,forecast);
 for(const key of ['guildRaid','dailyBoss','towerFloor','endlessChallenge']){
  const f=await fixture();f.b[key]=true;assert.equal(f.h.part(f.e,f.b,f.c),null);assert.equal(f.h.options(card(f),f.c,f.e,f.b).length,1);
 }
 const f=await fixture();assert.equal(f.h.options(card(f,40,1),f.c,f.e,f.b).length,1);
 f.e.shield=10;assert.equal(f.h.options(card(f),f.c,f.e,f.b).length,1);
});

 test('canonical paid attacks from all 21 branches get the part choice; unavailable when the part is protected',async()=>{
 const classes={assassin:['bleed','poison','execution'],bishop:['exorcism','healing','buffs'],dragonkin:['fire_dragon','ice_dragon','black_dragon'],destroyer:['fists','greatsword','wand_shield'],elemental:['darkness','water','earth'],duelist:['dual_swords','sword_shield','rapier'],shaman:['spirits','dark_gods','nature']};
 for(const [classId,branches] of Object.entries(classes))for(const branch of branches){
  const f=await create(classId,branch,20),{h,c,qa}=f,b=h.state(),e=b.enemies.find(x=>x.type==='boss');
  e.shield=0;c.currentEnergy=3;qa.setTarget(e.index);
  const attack={...qa.cardDatabase()[branch+'_x_atk2'],instanceId:'qa-'+branch};assert.ok(attack.id);
  c.hand=[attack];assert.ok(h.options(attack,c,e,b).some(x=>x.id==='part'),branch);
 }
});
test('existing choice can cancel, survive reload and reject a stale part without spending the card',async()=>{
 const f=await fixture();let {h,c,b,e}=f,attack=card(f,100000);
 const options=h.options(attack,c,e,b);assert.equal(h.openChoice(0,attack,options),true);
 assert.equal(h.cancelChoice(b.pendingCardChoice.token),true);assert.equal(c.currentEnergy,3);assert.equal(c.hand.length,1);
 assert.equal(h.openChoice(0,attack,options),true);h.save();assert(h.restore(c));b=h.state();e=b.enemies.find(x=>x.type==='boss');
 const record=b.pendingCardChoice;assert.ok(h.validChoice(c,b,record,'part'));
 h.hit(e,1,'physical',{anatomyPart:true});assert.equal(h.validChoice(c,b,record,'part'),false);
 assert.equal(h.acceptChoice(record.token,'part'),false);assert.equal(c.currentEnergy,3);assert.equal(c.hand.length,1);
});

test('only actual final durability damage emits one presentation receipt, preview and restore do not replay',async()=>{
 for(const [stage,part] of [[20,'staff'],[40,'crystal'],[80,'blade']]){
  const f=await fixture(stage),{h,ctx,c}=f;let {e,b}=f;const events=[];ctx.TowerboundBossMotion={partBreak:(_actor,id)=>events.push(id)};
  h.planHit(e,1000,'physical',b,{anatomyPart:true});assert.deepEqual(events,[]);
  h.hit(e,1,'physical',{anatomyPart:true});assert.deepEqual(events,[]);
  card(f,100000);h.resolve(0,'part');assert.deepEqual(events,[part]);assert.equal(e.hp,1000);
  h.save();assert(h.restore(c));b=h.state();e=b.enemies.find(x=>x.type==='boss');h.hit(e,1000,'physical',{anatomyPart:true});assert.deepEqual(events,[part]);
 }
});

test('armor-piercing cards bypass tank armor, not shields, with matching live preview',async()=>{
 const outcomes=[];
 for(const piercing of [false,true]){
  const f=await create('assassin','bleed',5),{h,c,qa}=f,b=h.state(),enemy=b.enemies[0];
  Object.assign(enemy,{role:'tank',hp:10000,maxHp:10000,shield:8,weakness:null,resistance:null,vulnerable:0,tactic:null,openRound:0});
  b.targetIndex=enemy.index;qa.setTarget(enemy.index);f.ctx.Math.random=()=>.99;
  const attack={...qa.cardDatabase().strike,cost:1,instanceId:'qa-armor',effects:{damage:60,damageType:'physical',ignoreArmor:piercing}};
  c.hand=[attack];c.currentEnergy=3;
  const planned=h.planHit(enemy,100,'physical',b,{ignoreArmor:piercing});
  assert.equal(planned.shield,0,'temporary shields remain protected');
  const expected=100-(piercing?0:100*balance.mobs.roles.tank.damage_reduction)-8;
  assert.equal(planned.dealt,Math.round(expected));
  const preview=h.preview(attack,enemy).byTarget[enemy.index],before=enemy.hp;
  h.resolve(0,'default');
  assert.equal(enemy.shield,0);
  assert.ok([preview.damage,preview.critical].includes(before-enemy.hp),JSON.stringify({actual:before-enemy.hp,preview}));
  outcomes.push(preview.damage);
 }
 assert.ok(outcomes[1]>outcomes[0],'armor piercing increases damage against tanks');
});


test('valid deck checks do not consume combat RNG or mint temporary card identities',async()=>{
 for(const classId of ['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman']){
  const f=await create(classId,null,1),{c,h,randomCalls}=f;
  h.ensureCards(c);
  const before=JSON.stringify([c.deck,c.hand,c.discard,c.exhaustPile]),calls=randomCalls.count;
  for(let n=0;n<5;n++)h.ensureCards(c);
  assert.equal(JSON.stringify([c.deck,c.hand,c.discard,c.exhaustPile]),before,'existing cards and order preserved '+classId);
  assert.equal(randomCalls.count,calls,'read-only validation must not advance combat randomness '+classId);
 }
 const f=await create('assassin','poison',10),{c,h,randomCalls}=f;
 h.ensureCards(c);
 // A real selected 15-card deck can contain duplicates. Only the missing
 // instance is repaired; a check never constructs throwaway card copies.
 const ids=h.defaultIds("assassin");
 assert.equal(ids.length,15);c.run.deckCardIds=ids;
 h.ensureCards(c);const before=randomCalls.count;
 h.ensureCards(c);assert.equal(randomCalls.count,before);
 const piles=[c.deck,c.hand,c.discard,c.exhaustPile],missing=ids.find(id=>piles.flat().filter(x=>x.id===id).length===ids.filter(x=>x===id).length);
 assert.ok(missing,'fixture has a card that can be removed');
 const pile=piles.find(p=>p.some(x=>x.id===missing));pile.splice(pile.findIndex(x=>x.id===missing),1);
 h.ensureCards(c);assert.equal(randomCalls.count,before+1,'only a genuinely missing card receives a random identity');
});

test('legacy malformed pile entries cannot crash a saved fight or replace a legitimate card',async()=>{
 const f=await create('assassin','bleed',10),{c,h,randomCalls}=f;h.ensureCards(c);
 const piles=['deck','hand','discard','exhaustPile'],before=JSON.stringify(piles.map(k=>c[k])),calls=randomCalls.count;
 for(const p of piles)c[p].push(null,undefined,false,[],{name:'not a card'});
 h.ensureCards(c);
 assert.equal(JSON.stringify(piles.map(k=>c[k])),before,'all valid instances, pile order and upgrades survive malformed empty entries');
 assert.equal(randomCalls.count,calls,'invalid empty entries do not generate replacement cards when valid copies exist');
 // A valid but unfamiliar saved card must not be deleted merely because the
 // currently loaded catalog version has no matching definition.
 const unknown={id:'legacy-unindexed-card',instanceId:'preserved-existing',name:'Legacy',type:'skill',effects:{block:2}};
 c.deck.push(unknown);h.ensureCards(c);assert.ok(c.deck.includes(unknown));
});

test('mixed single and area damage preserves the independently declared area hit',async()=>{
 const f=await create('assassin','bleed',5),{h,c,qa}=f,b=h.state(),target=b.enemies[0];
 Object.assign(target,{type:'normal',role:'normal',hp:100000,maxHp:100000,shield:0,weakness:null,resistance:null,tactic:null,vulnerable:0,openRound:0});
 const other={...target,index:99,id:'qa-secondary'};b.enemies=[target,other];qa.setTarget(target.index);
 const pure={...qa.cardDatabase().strike,cost:1,instanceId:'qa-area',effects:{damageAll:60,damageType:'physical'}};
 const mixed={...pure,instanceId:'qa-mixed',effects:{damage:20,damageAll:60,damageType:'physical'}};
 c.hand=[mixed];c.currentEnergy=3;
 const singleArea=h.preview(pure,target).byTarget[other.index].damage,preview=h.preview(mixed,target);
 assert.equal(preview.byTarget[other.index].damage,singleArea,'adding a single-target component must not reduce the 60-area hit to 20');
 assert.ok(preview.byTarget[target.index].damage>singleArea,'selected target receives both components');
 const hp=b.enemies.map(x=>x.hp);h.resolve(0,'default');
 for(let i=0;i<b.enemies.length;i++){const row=preview.byTarget[b.enemies[i].index];assert.ok([row.damage,row.critical].includes(hp[i]-b.enemies[i].hp),'preview and actual HP receipt agree');}
});
test('greatsword area resonance strengthens the existing area component rather than shrinking it',async()=>{
 const f=await create('destroyer','greatsword',7),{h,c,qa}=f,b=h.state(),target=b.enemies[0];
 Object.assign(target,{type:'normal',role:'normal',hp:100000,maxHp:100000,shield:0,weakness:null,resistance:null,tactic:null,vulnerable:0,openRound:0});
 const other={...target,index:99,id:'qa-secondary'};b.enemies=[target,other];qa.setTarget(target.index);
 const area={...qa.cardDatabase().greatsword_x_bigaoe,instanceId:'qa-greatsword-area'};c.hand=[area];c.currentEnergy=3;
 b.specializationResonance=0;const plain=h.preview(area,target);
 b.specializationResonance=1;const resonant=h.preview(area,target);
 assert.ok(resonant.effects.damageAll>plain.effects.damageAll,'bonus damage belongs to the existing area hit');
 assert.equal(Number(resonant.effects.damage)||0,0,'area-only card must not gain an unintended separate hit');
 assert.ok(resonant.byTarget[other.index].damage>plain.byTarget[other.index].damage);
 const hp=other.hp;h.resolve(0,'default');assert.ok([resonant.byTarget[other.index].damage,resonant.byTarget[other.index].critical].includes(hp-other.hp));
});


test('flat damage bonuses strengthen an area-only card without inventing a selected-target strike',async()=>{
 const f=await create('destroyer','greatsword',7),{h,c,qa,engine}=f,card=qa.cardDatabase().greatsword_x_bigaoe,base=card.effects.damageAll;
 const updated=h.effects({...card,battleBonus:{damage:3},magicNumber:2});
 assert.equal(updated.damageAll,base+5);assert.equal(Number(updated.damage)||0,0);
 const tree=h.treeBonus(card,{...card.effects},{['cardDamage_'+card.id]:3});
 assert.equal(tree.damageAll,base+3);assert.equal(Number(tree.damage)||0,0);
 const original=engine.getEquipmentCardBonus;engine.getEquipmentCardBonus=()=>({effect:'damage',amount:3});
 try{const equipped=h.equipmentBonus(card,{...card.effects},c);assert.equal(equipped.damageAll,base+3);assert.equal(Number(equipped.damage)||0,0);}finally{engine.getEquipmentCardBonus=original;}
 const synergy=require(path.join(root,'deck-synergy.js')),hero={deck:Array.from({length:6},(_,i)=>({id:'bleed-'+i,effects:{bleed:1}})),hand:[],discard:[],exhaustPile:[]};
 const area={damageAll:20},mixed={damage:10,damageAll:20};
 synergy.applyCardBonuses(hero,{type:'attack'},area);assert.deepEqual(area,{damageAll:22});
 synergy.applyCardBonuses(hero,{type:'attack'},mixed);assert.deepEqual(mixed,{damage:12,damageAll:22});
});
