'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=process.env.TB_TEST_ROOT||path.join(__dirname,'..'),read=name=>fs.readFileSync(name==='rpg-rework-ui.js'&&process.env.TB_UI?process.env.TB_UI:path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch){
 const r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25}),nodes=new Map();let hits=[];
 r.contains=()=>true;
 body.appendChild=node=>{if(node.id)nodes.set(node.id,node);};
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:nodes.get(key)||null,elementsFromPoint:()=>hits,createElement:()=>{const el=element(),handlers={};el.addEventListener=(name,cb)=>handlers[name]=cb;el.fire=(name,e)=>handlers[name]?.(e);el.remove=()=>{if(el.id)nodes.delete(el.id);};el.close=()=>{el.open=false;el.onclose?.()};return el;}};
 function cardNode(index){const el=element();el.dataset.cardPlay=String(index);el.getBoundingClientRect=()=>({width:90,height:140});el.closest=selector=>selector.includes("#cardHand")?el:null;return el;}
 function setHits(...value){hits=value;}

 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-card-history','run-deck-systems','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,startDrag:startCardDrag,moveDrag:moveCardDrag,finishDrag:finishCardDrag,flush:flushPendingCardAction,planFusion:cardFusionPlan,commitFusion:commitCardFusion,resetDeck:resetCardBattle,fusionMarkup:cardFusionManeuverMarkup,hit:applyEnemyHit,make:createCardInstance,ensure:ensureCardDeck,finish:finishCurrentEnemy,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,choose:chooseCombatPosition,offer:maneuverCardOffer,queue:queueCombatManeuver,trigger:triggerReservedReaction,settle:settleCombatManeuvers,positionMultiplier:positionCardMultiplier,mitigate:(enemy,raw)=>mitigatedStrike(live(),enemy,raw,1,engine.getCombatStats(live())),markup:combatManeuverMarkup};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,10);
 const c=engine.state.characters[0];c.run.active=true;
 qa.startStage(1);return {qa,c,engine,h:ctx.depthHooks,cardNode,setHits,nodes};
}



(async()=>{
 const f=await create('assassin',null),{c,h,qa}=f,b=h.state(),enemy=b.enemies.find(e=>e.alive);
 function hold(id){
  const card=c.hand.find(x=>x.id===id);if(card)return card;
  const i=c.deck.findIndex(x=>x.id===id);assert.ok(i>=0,id);const found=c.deck.splice(i,1)[0];c.hand.push(found);return found;
 }
 const a=hold('strike'),z=hold('defend');c.currentEnergy=3;
 const permanent=()=>[...c.hand,...c.deck,...c.discard,...c.exhaustPile].filter(x=>!x.battleGenerated).map(x=>x.instanceId).sort();
 const before=permanent();
 const plan=h.planFusion(a,z,c,b);
 assert.ok(plan);assert.equal(plan.id,'tb_fusion_steel');assert.equal(plan.cost,2);
 assert.ok(plan.effects.damage&&plan.effects.block);assert.equal(h.planFusion(z,a,c,b).id,plan.id);
 assert.equal(h.planFusion(a,a,c,b),null,'no same instance');
 assert.equal(h.planFusion({...a},z,c,b),null,'no stale or forged ingredient');
 c.currentEnergy=1;assert.equal(h.planFusion(a,z,c,b),null,'energy commitment must be affordable');c.currentEnergy=3;
 assert.match(h.fusionMarkup(c,b),/Слияние карт/);
 const original=JSON.stringify(c.hand),receipt=JSON.stringify(b);assert.equal(h.planFusion(a,z,c,b).id,plan.id);assert.equal(JSON.stringify(c.hand),original);assert.equal(JSON.stringify(b),receipt,'preview cannot mutate');
 const ids=[a.instanceId,z.instanceId];assert.equal(h.commitFusion(ids,plan.id),true);
 assert.equal(c.currentEnergy,3,'cost charged only when played');assert.equal(c.exhaustPile.includes(a),true);assert.equal(c.exhaustPile.includes(z),true);
 assert.deepEqual(permanent(),before,'durable deck count and identities preserved');assert.equal(c.hand.filter(x=>x.battleGenerated).length,1);assert.equal(b.cardFusionUsed,true);
 assert.equal(h.commitFusion(ids,plan.id),false,'no double commit');
 h.save();assert.equal(h.restore(c),true);const restored=h.state();assert.equal(restored.cardFusionUsed,true);
 const fused=c.hand.find(x=>x.id===plan.id);assert.ok(fused);const target=restored.enemies.find(e=>e.alive);Object.assign(target,{hp:10000,maxHp:10000,shield:0,weakness:null,resistance:null});const hp=target.hp;
 qa.playCard(c.hand.indexOf(fused));assert.equal(c.currentEnergy,1);assert.ok(target.hp<hp);assert.ok(restored.cardBlock>0);assert.ok(c.exhaustPile.includes(fused),'temporary fused card spent exactly once');
 h.resetDeck(c);assert.equal([...c.deck,...c.hand,...c.discard,...c.exhaustPile].some(x=>x.id===plan.id),false);assert.deepEqual(permanent(),before,'all original cards return next encounter');
 const d=await create('dragonkin',null);let dc=d.c,db=d.h.state();
 function move(f,id){let card=f.c.hand.find(x=>x.id===id);if(card)return card;const i=f.c.deck.findIndex(x=>x.id===id);assert.ok(i>=0);card=f.c.deck.splice(i,1)[0];f.c.hand.push(card);return card;}
 const fire=move(d,'dragonkin_flame'),ice=move(d,'dragonkin_frost');dc.currentEnergy=3;assert.equal(d.h.planFusion(fire,ice,dc,db).id,'tb_fusion_steam');
 const poison=await create('assassin',null),pa=move(poison,'assassin_poison_blade'),pb=move(poison,'assassin_bleed');assert.equal(poison.h.planFusion(pa,pb,poison.c,poison.h.state()).id,'tb_fusion_venom');
 for(const key of ['guildRaid','endlessChallenge','pendingCardChoice']){db[key]=true;assert.equal(d.h.planFusion(fire,ice,dc,db),null,key);delete db[key]}
 for(const key of ['dailyBoss','towerFloor']){db[key]=true;assert.equal(d.h.planFusion(fire,ice,dc,db).id,'tb_fusion_steam',key);delete db[key]}
 dc.run.stage.autoReplay=true;assert.equal(d.h.planFusion(fire,ice,dc,db),null);delete dc.run.stage.autoReplay;
 fire.battleGenerated=true;assert.equal(d.h.planFusion(fire,ice,dc,db),null);delete fire.battleGenerated;
 fire.sourceType='equipment';assert.equal(d.h.planFusion(fire,ice,dc,db),null);delete fire.sourceType;
 // The real pointer gesture controller: horizontal movement remains scroll,
 // a lift and drop on another hand card opens a non-mutating confirmation.
 const g=await create('assassin',null),ga=move(g,'strike'),gb=move(g,'defend');g.c.currentEnergy=3;
 const first=g.cardNode(g.c.hand.indexOf(ga)),second=g.cardNode(g.c.hand.indexOf(gb));
 const evt=(target,x,y)=>({target,clientX:x,clientY:y,pointerId:51,pointerType:"touch",cancelable:true,preventDefault:noop});
 function gesture(){
  g.setHits(first);assert.equal(g.h.startDrag(evt(first,50,600),true),true);
  g.h.moveDrag(evt(first,50,530),true);g.setHits(second);g.h.moveDrag(evt(second,130,600),true);
  assert.equal(g.h.finishDrag(evt(second,130,600)),true);
  const dialog=g.nodes.get("tbCardFusion");assert.ok(dialog?.open,'real lift/drop opens confirmation');return dialog;
 }
 const snapshot=JSON.stringify(g.c.hand),cancel=gesture();
 cancel.fire("click",{target:{closest:()=>({hasAttribute:()=>false})}});assert.equal(JSON.stringify(g.c.hand),snapshot);assert.equal(g.nodes.has("tbCardFusion"),false);
 const stale=gesture();g.h.state().round++;
 stale.fire("click",{target:{closest:()=>({hasAttribute:key=>key==="data-fusion-confirm"})}});assert.equal(JSON.stringify(g.c.hand),snapshot,'stale round cannot merge');
 const ok=gesture();ok.fire("click",{target:{closest:()=>({hasAttribute:key=>key==="data-fusion-confirm"})}});
 assert.equal(g.h.state().cardFusionUsed,true);assert.ok(g.c.hand.some(card=>card.id==="tb_fusion_steel"));
 const swipe=await create('assassin',null),sa=move(swipe,'strike'),source=swipe.cardNode(swipe.c.hand.indexOf(sa));swipe.c.currentEnergy=3;
 swipe.setHits(source);assert.equal(swipe.h.startDrag(evt(source,50,600),true),true);
 swipe.h.moveDrag(evt(source,50,550),true);assert.equal(swipe.h.finishDrag(evt(source,50,550)),true);assert.equal(swipe.h.state().isCardAnimating,true,'ordinary upward cast still queues inside source');assert.equal(swipe.nodes.has("tbCardFusion"),false);
 const scroller=await create('assassin',null),ca=move(scroller,'strike'),cn=scroller.cardNode(scroller.c.hand.indexOf(ca));scroller.setHits(cn);
 assert.equal(scroller.h.startDrag(evt(cn,30,600),true),true);scroller.h.moveDrag(evt(cn,130,598),true);scroller.h.finishDrag(evt(cn,130,598));assert.equal(scroller.h.state().isCardAnimating,false,'horizontal scroll never casts nor fuses');
 console.log('Card infusion: three actual recipes, paid resolution, identity, once-only, reload, durable originals, restriction, lift-drop/cancel and ordinary swipe PASS');
})().catch(err=>{console.error(err);process.exitCode=1});
