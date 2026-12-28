/* Account refuge + genuine Tower New Game+ receipts. No economy mutations here. */
(function(root,factory){
 const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.TowerboundRefugeNG=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const MAX=250,VERSION=1,HP_FACTOR=1.20,DAMAGE_FACTOR=1.15;
 const familiarIds=["wolf","raven","bat","golem","owl"];
 const milestones=Object.freeze([[10,"Новый порог"],[50,"Преодоление главы"],[100,"Без страха"],[150,"За гранью"],[200,"Вестник возвращения"],[250,"Повторное восхождение"]].map(([floor,name])=>Object.freeze({id:"ngplus-"+floor,floor,name})));
 // Only static existing artwork, never saved player paths.
 const decorations=Object.freeze([
  {id:"stone",name:"Каменное убежище",art:"./assets/arenas/vault-01.webp",requirement:"Доступно сразу",unlock:null},
  {id:"banner",name:"Знамёна восходящих",art:"./assets/ui/hero-hall/banner-left.webp",requirement:"Получить достижение «Первое восхождение»",unlock:"achievement_01"},
  {id:"hunter",name:"Медаль охотника",art:"./assets/ui/visual210/community/medal-1.webp",requirement:"Получить достижение «Первая кровь»",unlock:"achievement_02"},
  {id:"vault",name:"Реликварий",art:"./assets/ui/hero-hall/trophy.webp",requirement:"Получить достижение «Первые трофеи»",unlock:"achievement_03"},
  {id:"glass",name:"Зал битых стёкол",art:"./assets/arenas/vault-02.webp",requirement:"Собрать 5 знаков вершин одним героем",marks:5},
  {id:"blades",name:"Галерея клинков",art:"./assets/arenas/vault-03.webp",requirement:"Собрать 15 знаков вершин одним героем",marks:15},
  {id:"sigils",name:"Обитель печатей",art:"./assets/arenas/vault-04.webp",requirement:"Собрать все 30 знаков вершин одним героем",marks:30},
  {id:"return",name:"Знак повторного восхождения",art:"./assets/ui/visual210/community/medal-3.webp",requirement:"Пройти 250 этажей Новой игры+",unlock:"ngplus"}
 ].map(Object.freeze));
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x||{},k);
 const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
 function validProof(c){
  const r=c?.towerClearV1;
  return !!(r&&r.version===VERSION&&r.stage===MAX&&r.characterId===c.id&&typeof r.runId==="string"&&r.runId.length>0&&r.runId.length<=128);
 }
 function defeatedBoss(c,stage){
  const m=stage?.mobs,k=stage?.killedIndices,run=c?.run;
  return !!(run?.active&&run.id&&typeof run.id==="string"&&run.id.length<=128&&run.id!=="training"&&Number(run.playerHp)>0&&!run.dailyChallengeActive&&stage?.boss===true&&!stage.autoReplay&&!stage.temporaryEncounterType&&!stage.encounterResolution&&(!stage.expedition||stage.expeditionFinal)&&Array.isArray(m)&&m.length>0&&Array.isArray(k)&&m.every((x,i)=>k.includes(i))&&m.some((x,i)=>x?.type==="boss"&&k.includes(i)));
 }
 function bossProof(c,stage){return stage?.stage===MAX&&defeatedBoss(c,stage);}
 function recordTowerClear(c,stage){
  if(validProof(c)||!bossProof(c,stage)||isActive(c))return false;
  c.towerClearV1={version:VERSION,characterId:c.id,stage:MAX,runId:c.run.id};
  return true;
 }
 function ledger(c){
  const l=c?.newGamePlusV1;
  if(!l||l.version!==VERSION||l.characterId!==c.id||!int(l.attempt,1,1000000000)||typeof l.active!=="boolean"||!int(l.frontier,0,MAX)||!int(l.bestFloor,0,MAX)||l.frontier>l.bestFloor||!int(l.completed,0,l.attempt)||l.active&&l.frontier>=MAX||l.completed>0&&l.bestFloor!==MAX)return null;
  return {...l};
 }
 function isActive(c){const l=ledger(c);return !!(l?.active&&c?.run?.ngPlusAttempt===l.attempt);}
 function floorAllowed(c,stage){
  const l=ledger(c);
  if(!isActive(c))return true;
  return int(stage,1,MAX)&&stage===Number(c.progress?.currentStage)&&stage<=l.frontier+1;
 }
 function start(c,eligible){
  // Called exclusively from the production engine after its safe-entry checks.
  if(!eligible||isActive(c))return null;
  const old=ledger(c),attempt=(old?.attempt||0)+1;
  if(!int(attempt,1,1000000000))return null;
  const next={version:VERSION,characterId:c.id,attempt,active:true,frontier:0,bestFloor:old?.bestFloor||0,completed:old?.completed||0};
  c.newGamePlusV1=next;return {...next};
 }
 function abandoned(c){
  const l=ledger(c);
  if(!isActive(c))return false;
  c.newGamePlusV1={...l,active:false};delete c.run.ngPlusAttempt;return true;
 }
 function advance(c,stage){
  const l=ledger(c);
  if(!isActive(c)||stage?.ngPlusAttempt!==l.attempt||!int(stage.stage,1,MAX)||!floorAllowed(c,stage.stage)||stage.temporaryEncounterType||stage.autoReplay||stage.encounterResolution||c.run.dailyChallengeActive||stage.expedition&&!stage.expeditionFinal||!Array.isArray(stage.mobs)||!stage.mobs.length||!Array.isArray(stage.killedIndices)||!stage.mobs.every((_,i)=>stage.killedIndices.includes(i))||!(Number(c.run.playerHp)>0))return null;
  if(stage.stage===MAX&&!bossProof(c,stage))return null;
  // Replaying a checkpoint can never increment a cycle or its milestones twice.
  const frontier=Math.max(l.frontier,stage.stage),finished=frontier===MAX&&stage.stage===MAX;
  c.newGamePlusV1={...l,frontier,bestFloor:Math.max(l.bestFloor,frontier),completed:l.completed+(finished?1:0),active:!finished};
  if(finished)delete c.run.ngPlusAttempt;
  return {...c.newGamePlusV1};
 }
 function view(c,legacyProof=false){
  const l=ledger(c),unlocked=!!(validProof(c)||legacyProof);
  return {unlocked,active:isActive(c),attempt:l?.attempt||0,frontier:l?.frontier||0,bestFloor:l?.bestFloor||0,completed:l?.completed||0,achievements:milestones.map(m=>({...m,earned:(l?.bestFloor||0)>=m.floor}))};
 }
 // Two rotating objectives and one repeat-ascent mark per late campaign boss.
 function summitView(c){
  const book=c?.summitV1,earned=book?.version===1&&book.characterId===c?.id&&Array.isArray(book.ids)?new Set(book.ids.slice(0,30)):new Set();
  const rows=Array.from({length:10},(_,i)=>{
   const floor=160+i*10,turns=[6,7,8,7,8,9,8,9,10,10][i],hp=[50,55,60,55,60,65,60,65,70,70][i];
   const goals=[
    ["seal","Разбить печать босса"],
    ["speed","Победить до конца "+turns+"-го раунда"],
    ["health","Сохранить не менее "+hp+"% ОЗ"],
    ["plus","Победить в Новой игре+"]
   ].filter((_,j)=>j!==(i+2)%3).map(([key,label])=>({key,label,id:floor+"-"+key,earned:earned.has(floor+"-"+key)}));
   return {floor,turns,hp,goals};
  });
  const ids=rows.flatMap(row=>row.goals.filter(x=>x.earned).map(x=>x.id));
  return {rows,ids,count:ids.length};
 }
 function recordSummit(c,stage,proof,maxHp){
  const floor=stage?.stage,run=c?.run;
  if(!int(floor,160,250)||floor%10||!c?.id||run?.stage!==stage||!stage.expedition||!stage.expeditionFinal||stage.expeditionRoute==="swift"||stage.secretFloorNodeId||
    !defeatedBoss(c,stage)||proof?.version!==1||proof.stage!==floor||proof.runId!==run.id||proof.classId!==c.classId||
    proof.encounterIndex!==(Number(stage.expeditionEncounterIndex)||0)||!int(proof.rounds,1,10000)||proof.training)return [];
  const plus=isActive(c);
  if(plus&&(stage.ngPlusAttempt!==c.newGamePlusV1.attempt||!floorAllowed(c,floor)))return [];
  const book=summitView(c),row=book.rows.find(x=>x.floor===floor);
  const met={seal:proof.sealBroken===true,speed:proof.rounds<=row.turns,health:Number.isFinite(maxHp)&&maxHp>0&&100*Number(run.playerHp)>=row.hp*maxHp,plus};
  const fresh=row.goals.filter(g=>!g.earned&&met[g.key]);
  if(!fresh.length)return [];
  const ids=book.ids.concat(fresh.map(x=>x.id));
  c.summitV1={version:1,characterId:c.id,ids};
  const notices=["Знаки вершин · "+ids.length+"/30 · "+fresh.map(x=>x.label).join(" · ")];
  for(const d of decorations)if(d.marks>book.count&&d.marks<=ids.length)notices.push("Убежище · доступно оформление «"+d.name+"»");
  return notices;
 }
 function refugeView(state,achievementIds){
  const heroes=Array.isArray(state?.characters)?state.characters.filter(x=>x&&typeof x.id==="string"):[],account=state?.account||{},ids=new Set(Array.isArray(achievementIds)?achievementIds:[]),achieved=new Set();
  for(const hero of heroes)for(const id of Array.isArray(hero.achievements)?hero.achievements:[])if(ids.has(id))achieved.add(id);
  const completed=heroes.some(c=>(ledger(c)?.completed||0)>0);
  const best=Math.max(0,...heroes.map(c=>summitView(c).count));
  const inventory=decorations.map(d=>({...d,owned:d.marks?best>=d.marks:d.unlock===null||d.unlock==="ngplus"&&completed||achieved.has(d.unlock)}));
  const saved=account.refugeV1;
  const selected=saved?.version===VERSION&&inventory.some(d=>d.id===saved.selected&&d.owned)?saved.selected:"stone";
  const owned=new Set(Array.isArray(account.familiarChest?.owned)?account.familiarChest.owned:[]);
  return {heroes:heroes.slice(),familiars:familiarIds.filter(id=>owned.has(id)),decorations:inventory,selected};
 }
 function selectDecoration(state,id,achievementIds){
  const v=refugeView(state,achievementIds);if(!v.decorations.some(d=>d.id===id&&d.owned)||!state?.account)return false;
  if(v.selected===id&&state.account.refugeV1?.selected===id)return false;
  state.account.refugeV1={version:VERSION,selected:id};return true;
 }
 return Object.freeze({MAX,HP_FACTOR,DAMAGE_FACTOR,summitView,recordSummit,validProof,bossProof,recordTowerClear,ledger,isActive,floorAllowed,start,abandoned,advance,view,refugeView,selectDecoration});
});
