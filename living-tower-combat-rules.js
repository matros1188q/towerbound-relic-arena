/* Pure, opt-in expedition policies. The UI/engine adapter alone supplies authoritative receipts. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.TowerboundLivingCombatRules=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const MAX_RECEIPTS=16, VERSION=1;
  const GOALS=Object.freeze({
    swift:{label:'Быстрая победа',description:'Победить не позднее 3-го раунда'},
    potionless:{label:'Чистая победа',description:'Победить, не используя зелье'},
    guard_master:{label:'Непробиваемая защита',description:'Полностью заблокировать картами хотя бы одну вражескую атаку'},
    vitality:{label:'Сила жизни',description:'Победить, потеряв от ударов не более 20% здоровья на старте боя'},
    rescue:{label:'Спасти пленника',description:'Победить не позднее 5-го раунда и действительно спасти пленника'}
  });
  const OATHS=Object.freeze({
    potionless:{label:'Клятва воздержания',description:'Пройти не менее двух боёв этажа, включая финал, без боевых зелий'},
    guard_master:{label:'Клятва щита',description:'Пройти не менее двух боёв этажа, включая финал, и полностью заблокировать не менее двух атак картами'},
    vitality:{label:'Клятва стойкости',description:'Пройти не менее двух боёв этажа, включая финал, в каждом получив не более 20% стартового здоровья от ударов'}
  });
  const SHRINES=Object.freeze(Object.fromEntries(Object.entries({
    'assassin.bleed':['strength',1], 'assassin.poison':['weak',1], 'assassin.execution':['draw',1],
    'bishop.exorcism':['strength',1], 'bishop.healing':['block',6], 'bishop.buffs':['dexterity',1],
    'dragonkin.fire_dragon':['strength',1], 'dragonkin.ice_dragon':['weak',1], 'dragonkin.black_dragon':['draw',1],
    'destroyer.fists':['strength',1], 'destroyer.greatsword':['draw',1], 'destroyer.wand_shield':['block',6],
    'elemental.darkness':['weak',1], 'elemental.water':['draw',1], 'elemental.earth':['block',6],
    'duelist.dual_swords':['draw',1], 'duelist.sword_shield':['dexterity',1], 'duelist.rapier':['strength',1],
    'shaman.spirits':['draw',1], 'shaman.dark_gods':['weak',1], 'shaman.nature':['block',6]
  }).map(([key,[effect,value]])=>[key,Object.freeze({effect,value})])));
  const TACTICS=Object.freeze(['mirror','summoner','bomber']);
  const numeric=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
  const boundId=v=>typeof v==='string'&&v.length>0&&v.length<=128;
  const canonical=(m,id)=>id==='start'?m?.start:id==='boss'?m?.boss:m?.nodes?.find(x=>x?.id===id);
  const existing=(m,n)=>!!m&&!!n&&boundId(n.id)&&canonical(m,n.id)===n;
  const valid=m=>m?.living?.version===1&&Number.isInteger(m.stage)&&m.stage>0&&(typeof m.seed==='string'||Number.isFinite(m.seed));
  const state=m=>valid(m)&&m.living.combat?.version===VERSION?m.living.combat:null;
  function ensure(m){
    if(!valid(m))return null;
    if(state(m))return state(m);
    // Unknown versions are not silently overwritten.
    if(m.living.combat!=null)return null;
    return (m.living.combat={version:VERSION,receipts:[],flight:null,oath:null,preparations:[],pending:{ambush:false,sealCount:0,shrine:null},final:null});
  }
  function pick(seed,pool){let h=2166136261;for(let i=0;i<seed.length;i++){h^=seed.charCodeAt(i);h=Math.imul(h,16777619);}return pool[(h>>>0)%pool.length];}
  const routeSalt=(m,n,s)=>[m.seed,m.stage,m.attempt||0,n.id,s].join('|');
  const excluded=c=>c?.temporary||c?.guild||c?.daily||c?.endless||c?.autoReplay||c?.blockade||(c?.champion&&!c?.portal)||c?.trial;
  const normal=(m,n)=>existing(m,n)&&(['battle','elite','boss'].includes(n.type)||n.type==='event'&&n.eventKind==='destroy_portal');
  const current=(m,n)=>normal(m,n)&&m.currentNodeId===n.id&&n.status==='current';
  const goalEligible=(m,n,c)=>valid(m)&&normal(m,n)&&!n.secretFloor&&['battle','elite'].includes(n.type)&&!excluded(c)&&c?.branchEligible===true&&m.living.victoryFork==null&&n.routeId!=='swift'&&['available','locked','current'].includes(n.status);
  function previewGoal(m,n,c={}){
    if(!goalEligible(m,n,c))return null;
    const flight=state(m)?.flight;if(flight?.nodeId===n.id&&flight.goal)return {...flight.goal};
    const pool=['swift','potionless','vitality'];
    if(c.canBlock===true)pool.push('guard_master');
    if(n.type==='elite'&&c.canRescue===true)pool.push('rescue');
    const oath=state(m)?.oath;
    const id=oath&&!oath.failed&&oath.id==='guard_master'&&c.canBlock===true?'guard_master':oath&&!oath.failed&&oath.id==='potionless'?'potionless':oath&&!oath.failed&&oath.id==='vitality'?'vitality':pick(routeSalt(m,n,'goal'),pool);
    return {id,...GOALS[id]};
  }
  function exact(m,n,c){return current(m,n)&&!excluded(c)&&c.expedition===true&&c.floor===m.stage&&c.mapSeed===m.seed&&c.nodeId===n.id&&Number.isInteger(c.encounterIndex)&&c.encounterIndex>=0&&c.encounterIndex<MAX_RECEIPTS&&c.final===(n.type==='boss');}
  function matches(a,c){return a&&a.nodeId===c.nodeId&&a.floor===c.floor&&a.mapSeed===c.mapSeed&&a.encounterIndex===c.encounterIndex&&a.final===c.final;}
  function beginEncounter(m,n,c={}){
    if(!valid(m)||!exact(m,n,c))return null;
    const s=ensure(m);if(!s||s.final||s.receipts.length>=MAX_RECEIPTS)return null;
    if(s.flight)return matches(s.flight,c)?JSON.parse(JSON.stringify(s.flight)):null;
    if(s.receipts.some(r=>matches(r,c)||r.nodeId===n.id))return null;
    const goal=previewGoal(m,n,c);
    const f={nodeId:n.id,floor:m.stage,mapSeed:m.seed,encounterIndex:c.encounterIndex,final:c.final,goal,openingApplied:false};
    s.flight=f;
    return JSON.parse(JSON.stringify(f));
  }
  function judge(id,e){
    const st=e.objectiveStats;
    if(!st||typeof st!=='object'||e.won!==true||!Number.isInteger(e.round)||e.round<1)return false;
    switch(id){
      case 'swift':return e.round<=3;
      case 'potionless':return st.potionUsed===false;
      case 'guard_master':return numeric(st.fullBlocks)&&st.fullBlocks>=1;
      case 'vitality':return numeric(st.damageTaken)&&numeric(st.hpStart)&&st.hpStart>0&&st.damageTaken<=st.hpStart*.2;
      case 'rescue':return e.round<=5&&e.prisonerRescue===true&&e.objectiveId==='rescue'&&e.rescueOutcome==='saved';
      default:return false;
    }
  }
  // Upper bound using actual graph edges and both selectable worlds. A short
  // route stays short; a forecast never promises a room that is not reachable.
  function routeCapacity(m,start){
    if(!m||!start)return 0;
    const memo=new Map(),visiting=new Set();
    function visit(n){
      if(!n||visiting.has(n.id))return 0;
      if(n.type==='boss')return 1;
      if(memo.has(n.id))return memo.get(n.id);
      visiting.add(n.id);
      const next=(n.next||[]).flatMap(id=>[canonical(m,id),canonical(m,'mirror-'+id)]).filter(x=>x&&x.status!=='cleared'&&!x.secretFloor);
      const count=(['battle','elite'].includes(n.type)||n.type==='event'&&n.eventKind==='destroy_portal'?1:0)+Math.max(0,...next.map(visit));
      visiting.delete(n.id);memo.set(n.id,count);return count;
    }
    return visit(start);
  }
  function oathReachable(m,start){
    const oath=state(m)?.oath;
    return !oath||oath.failed||oath.fights+routeCapacity(m,start)>=2;
  }
  function markRouteChoice(m,start){
    const oath=state(m)?.oath;
    if(!oath||oath.failed||oathReachable(m,start))return false;
    oath.failed=true;oath.failureReason='На выбранном пути недостаточно боёв для клятвы';return true;
  }
  function oathOptions(m,c={}){
    if(!valid(m)||m.completed||m.currentNodeId!=='start'||m.living.path?.length!==1||c.firstClear!==true||state(m)?.oath)return [];
    if(m.start?.next?.length&&routeCapacity(m,m.start)<2)return [];
    return ['potionless','vitality',...(c.canBlock===true?['guard_master']:[])].map(id=>({id,...OATHS[id]}));
  }
  function selectOath(m,id,c={}){
    if(!oathOptions(m,c).some(o=>o.id===id))return false;
    const s=ensure(m);if(!s)return false;
    s.oath={id,fights:0,fullBlocks:0,failed:false,claimed:false};
    return true;
  }
  function recordOath(s,e){
    const o=s.oath;if(!o||o.claimed)return;
    if(e.won!==true){o.failed=true;o.failureReason='Бой проигран';return;}
    o.fights=Math.min(2,o.fights+1);
    if(o.id==='guard_master'){
      if(!numeric(e.objectiveStats?.fullBlocks))o.failed=true;
      else o.fullBlocks=Math.min(2,o.fullBlocks+e.objectiveStats.fullBlocks);
    }else if(!judge(o.id,e)){o.failed=true;o.failureReason='Нарушено условие клятвы в бою';}
  }
  function settleBattle(m,n,e={}){
    if(!valid(m)||!exact(m,n,e)||typeof e.won!=='boolean')return null;
    if(e.won&&e.stageComplete!==e.final)return null;
    const s=state(m);if(!s||!matches(s.flight,e)||s.receipts.length>=MAX_RECEIPTS||s.receipts.some(r=>matches(r,e)))return null;
    const f=s.flight,goalWon=!!f.goal&&judge(f.goal.id,e);
    const receipt={nodeId:f.nodeId,floor:f.floor,mapSeed:f.mapSeed,encounterIndex:f.encounterIndex,final:f.final,won:e.won,goalId:f.goal?.id||null,goalWon,round:Number.isInteger(e.round)&&e.round>0?Math.min(e.round,9999):null};
    s.receipts.push(receipt);s.flight=null;
    recordOath(s,e);
    if(e.final&&e.won){s.final={nodeId:n.id,firstClear:e.firstClear===true};
      if(s.oath&&!s.oath.failed&&(s.oath.fights<2||s.oath.id==='guard_master'&&s.oath.fullBlocks<2)){s.oath.failed=true;s.oath.failureReason='Условия клятвы не выполнены до финала';}}
    return {...receipt,branchReason:goalWon?f.goal.id:null};
  }
  function invalidateOath(m,n,c={}){
    // If a combat cannot produce the ordinary expedition evidence, do not
    // silently count an oath as fulfilled across that untracked encounter.
    const s=state(m);if(!s?.oath||s.oath.claimed||!existing(m,n)||m.currentNodeId!==n.id||c.expedition!==true||c.floor!==m.stage||c.mapSeed!==m.seed||c.nodeId!==n.id)return false;
    s.oath.failed=true;return true;
  }
  function claimOath(m){
    const s=state(m),o=s?.oath;
    if(!s?.final?.firstClear||!o||o.claimed||o.failed||o.fights<2||(o.id==='guard_master'&&o.fullBlocks<2))return null;
    o.claimed=true;
    return {id:o.id,floor:m.stage,receiptKey:['living-oath',m.seed,m.stage,o.id].join('|'),rewardKind:'oath-cache'};
  }
  function planShrine(classId,specId){
    const boon=SHRINES[String(classId)+'.'+String(specId)];
    return boon?{...boon,label:({strength:'Сила +1 на следующий бой',dexterity:'Ловкость +1 на следующий бой',draw:'Добор 1 карты в начале следующего боя',block:'6 блока в начале следующего боя',weak:'Слабость 1 основной цели в начале следующего боя'})[boon.effect]}:null;
  }
  const PREP_TYPES={ambush:new Set(['rest','shrine','event']),seal:new Set(['shrine','event']),shrine:new Set(['shrine','rest'])};
  function isPreparationOutcome(n,kind,outcome){
    if(kind==='ambush')return outcome==='ambush_prepared';
    if(kind==='seal')return (n.type==='event'&&n.eventKind==='seal_portal'&&outcome==='portal_sealed')||(n.type==='shrine'&&outcome==='guardian_seal_invoked');
    return kind==='shrine'&&outcome==='specialization_blessed';
  }
  function recordPreparation(m,n,receipt={}){
    const {kind,outcome}=receipt;
    if(!valid(m)||m.completed||!existing(m,n)||n.secretFloor||m.currentNodeId!==n.id||n.status!=='cleared'||receipt.actual!==true||!PREP_TYPES[kind]?.has(n.type)||!isPreparationOutcome(n,kind,outcome))return false;
    const s=ensure(m);if(!s||s.flight||s.final||s.preparations.length>=MAX_RECEIPTS||s.preparations.some(r=>r.nodeId===n.id))return false;
    let boon=null;
    if(kind==='ambush'){if(s.pending.ambush)return false;}
    if(kind==='seal'){if(s.pending.sealCount>=2)return false;}
    if(kind==='shrine'){boon=planShrine(receipt.classId,receipt.specId);if(!boon||s.pending.shrine)return false;}
    s.preparations.push({nodeId:n.id,kind});
    if(kind==='ambush')s.pending.ambush=true;
    if(kind==='seal')s.pending.sealCount++;
    if(kind==='shrine')s.pending.shrine={effect:boon.effect,value:boon.value};
    return true;
  }
  function openingEffects(m,n,c={}){
    const s=state(m);
    if(!s||!exact(m,n,c)||!matches(s.flight,c)||s.flight.openingApplied)return null;
    const p=s.pending,d={block:p.ambush?6:0,draw:0,strength:0,dexterity:0,weak:0,guardianHpMultiplier:c.final?1-.05*p.sealCount:1};
    if(p.shrine&&Object.prototype.hasOwnProperty.call(d,p.shrine.effect)&&p.shrine.effect!=='guardianHpMultiplier')d[p.shrine.effect]+=p.shrine.value;
    return d;
  }
  function markOpeningApplied(m,n,c={}){
    if(!openingEffects(m,n,c))return false;
    const s=state(m);s.flight.openingApplied=true;s.pending.ambush=false;s.pending.shrine=null;if(c.final)s.pending.sealCount=0;
    return true;
  }
  function planEcho(m,n,mob,c={}){
    if(!valid(m)||!current(m,n)||n.type==='boss'||m.stage<5||c.expedition!==true||excluded(c)||c.final||!mob||mob.tactic||!boundId(mob.mobId||mob.id)||mob.champion||mob.type==='boss')return null;
    if(pick(routeSalt(m,n,'echo-'+(mob.mobId||mob.id)),[0,1,2,3])!==0)return null;
    return {tactic:pick(routeSalt(m,n,'echo-role-'+String(mob.role||'')+'-'+(mob.mobId||mob.id)),TACTICS)};
  }
  // Standard card actions can use the existing once-per-encounter command
  // automatically. The caller still owns effects and the persisted receipt.
  const FAMILIAR_REACTIONS=Object.freeze({
    wolf:'Платная защита при ОЗ ниже 50%: лечение 5% макс. ОЗ.',
    raven:'Платная атака сразу после навыка в этом ходу: следующая платная карта бесплатно (кроме X).',
    bat:'Платный навык, после которого в руке не более 3 карт: добор до 2 карт.',
    golem:'Платная защита при оставшемся непоглощённом ударе: броня 10% макс. ОЗ.',
    owl:'Попадание платной атакой, пока живы 2+ врага: 1 слабость всем.'
  });
  function familiarAction(record,action={}){
    if(!record?.opened||record.commandUsed||!Object.hasOwn(FAMILIAR_REACTIONS,record.id)||!Number.isFinite(action.cost)||action.cost<=0||!Number.isFinite(action.playerHp)||action.playerHp<=0||action.livingEnemies<1)return false;
    switch(record.id){
      case 'wolf':return action.kind==='defense'&&action.playerHp<Number(action.maxHp)/2;
      case 'raven':return action.kind==='attack'&&action.previousKind==='skill'&&action.connected===true;
      case 'bat':return action.kind==='skill'&&action.handCount<=3;
      case 'golem':return action.kind==='defense'&&action.incomingLoss>0;
      case 'owl':return action.kind==='attack'&&action.connected===true&&action.livingEnemies>=2;
      default:return false;
    }
  }
  return Object.freeze({VERSION,GOALS,OATHS,SHRINES,FAMILIAR_REACTIONS,familiarAction,ensure,previewGoal,beginEncounter,settleBattle,oathOptions,selectOath,routeCapacity,oathReachable,markRouteChoice,invalidateOath,claimOath,planShrine,recordPreparation,openingEffects,markOpeningApplied,planEcho});
});
