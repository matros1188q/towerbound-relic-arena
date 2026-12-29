/* Presentation only: formatting of the existing combat preview, never damage calculation.
 * Direct hit projections are NOT complete post-card or post-turn state predictions. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.TowerboundCombatForecastDisplay=api;})(typeof window==='undefined'?null:window,function(){
 'use strict';
 const valid=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
 const fmt=n=>String(Number(n.toFixed(1)));
 const t=(en,ru,eng)=>en?eng:ru;
 const noNumber=(en,kind,reason)=>({kind,label:t(en,'Прогноз: —','Forecast: —'),detail:reason});
 const directDetail=en=>t(en,'Только прямой урон карты. Последующие эффекты, питомец и изменения хода могут изменить итог.','Direct card damage only. Later effects, companions and turn changes may change the result.');
 const incomingDetail=en=>t(en,'Оценка объявленных прямых ударов с учётом текущей брони, щита и зарезервированной реакции. Периодический урон и последующие изменения хода не учтены.','Estimate of announced direct hits after current block, shield and reserved reaction. Damage over time and later turn changes are excluded.');
 function projectTarget({hp,row,lock=false,deadFromCost=false,choiceRequired=false,conditional=false,downstreamUncertain=false,en=false}={}){
  if(lock||deadFromCost)return noNumber(en,'unavailable',deadFromCost?t(en,'Летальная стоимость','Lethal cost'):t(en,'Карта недоступна','Card unavailable'));
  if(choiceRequired)return noNumber(en,'choice',t(en,'Сначала выбери вариант карты','Choose the card option first'));
  if(!valid(hp)||!row||!valid(row.damage)||!valid(row.critical))return noNumber(en,'unknown',t(en,'Прямой урон не определён','Direct damage is not determined'));
  const normalHp=Math.max(0,hp-row.damage),criticalHp=Math.max(0,hp-row.critical),uncertain=!!(conditional||row.conditional||downstreamUncertain);
  const shield=valid(row.shieldDamage)?row.shieldDamage:null,shieldCrit=valid(row.shieldCritical)?row.shieldCritical:null;
  const base={hpBefore:hp,normalHp,criticalHp:row.mayCrit?criticalHp:null,shieldDamage:shield,shieldCritical:row.mayCrit?shieldCrit:null,scope:'direct-hit',detail:directDetail(en)};
  if(!row.damage&&!row.critical){
   if(shield>0||(row.mayCrit&&shieldCrit>0)){
    const normal=shield??0,crit=shieldCrit??normal;
    if(uncertain)return {...base,kind:'estimate',label:t(en,'Щит ≈−','Shield ≈−')+fmt(normal)};
    if(row.mayCrit&&normal!==crit)return {...base,kind:'shield-range',label:t(en,'Щит −','Shield −')+fmt(Math.min(normal,crit))+'–'+fmt(Math.max(normal,crit))};
    return {...base,kind:'shield-only',label:t(en,'Щит −','Shield −')+fmt(normal)};
   }
   return {...base,kind:'no-direct',label:t(en,'Нет прямого урона','No direct damage')};
  }
  if(uncertain)return {...base,kind:'estimate',label:fmt(hp)+' → ≈'+fmt(normalHp),detail:base.detail+' '+t(en,'Условный сценарий, не гарантированный диапазон.','Conditional scenario, not a guaranteed range.')};
  if(row.mayCrit&&normalHp!==criticalHp){const min=Math.min(normalHp,criticalHp),max=Math.max(normalHp,criticalHp);return {...base,kind:'direct-range',min,max,label:fmt(hp)+' → '+fmt(min)+'–'+fmt(max),detail:base.detail+' '+t(en,'Варианты обычного и критического удара.','Normal and critical hit outcomes.')};}
  return {...base,kind:'exact-direct',hpAfter:normalHp,label:fmt(hp)+' → '+fmt(normalHp)};
 }
 function incoming({forecast,missingIntents=false,fatal=false,available=true,en=false}={}){
  if(fatal)return {kind:'fatal',label:t(en,'Ярость · смертельно','Fatal rage'),detail:t(en,'Объявлен смертельный срок босса. Прямая оценка не заменяет это предупреждение.','The boss has announced a fatal deadline. Direct damage estimates do not replace this warning.')};
  if(!available||missingIntents||!forecast||!valid(forecast.loss)||!valid(forecast.total)||forecast.loss>forecast.total)return noNumber(en,'unknown',t(en,'Нет надёжных данных о прямых ударах','Direct hit data is not reliable'));
  return {kind:'estimate',scope:'direct-hits-after-block',loss:forecast.loss,total:forecast.total,label:t(en,'Прямой урон после блока ≈','Direct damage after block ≈')+fmt(Math.ceil(forecast.loss))+t(en,' ОЗ',' HP'),detail:incomingDetail(en)};
 }
 const SHIELD=new Set(['shield_ally','boss_guard','adaptive_brace','boss_adaptive_shell','boss_adaptive_rally']);
 const HEAL=new Set(['heal','boss_adaptive_mend']);
 const SUPPORT=new Set(['summon_minion','adaptive_cleanse','sabotage','card_theft','stunned','enemy_fuse','enemy_fuse_wait','enemy_revive','boss_adaptive_purge','boss_adaptive_veil','boss_adaptive_jam']);
 function intent({enemy,nonAttack=false,en=false}={}){
  const i=enemy?.intent,unknown=()=>({kind:'unknown',label:'—'});
  if(!enemy||enemy.alive===false||!valid(enemy.hp)||enemy.hp<=0||!i)return unknown();
  if(i.bossFatal)return {kind:'danger',label:t(en,'Смерть','Fatal')};
  if(enemy.stunned||i.type==='stunned'||/^(✦\s*)?Оглушён/u.test(i.label||''))return {kind:'status',label:t(en,'Оглушён','Stunned')};
  if(!Array.isArray(i.hits)||!i.hits.every(valid))return unknown();
  const damage=i.hits.reduce((sum,n)=>sum+n,0);
  if(damage>0&&!nonAttack)return {kind:'attack',label:(i.bossUncertain||i.bossPhaseChange||/Яд\/кровь могут добить/u.test(i.label||'')?'≈':'')+fmt(damage),damage};
  if(SHIELD.has(i.type))return {kind:'defense',label:valid(i.amount)&&i.amount>0?'+'+fmt(i.amount):t(en,'Щит','Shield')};
  if(HEAL.has(i.type))return {kind:'heal',label:valid(i.amount)&&i.amount>0?'+'+fmt(i.amount):t(en,'Лечение','Heal')};
  if(i.type==='summon_minion')return {kind:'status',label:t(en,'Призыв','Summon')};
  if(i.type==='adaptive_cleanse'||i.type==='boss_adaptive_purge')return {kind:'status',label:t(en,'Очистка','Cleanse')};
  if(i.type==='card_theft')return {kind:'status',label:t(en,'Кража','Theft')};
  if(i.type==='sabotage'||i.type==='boss_adaptive_jam')return {kind:'status',label:t(en,'Помеха','Jam')};
  if(i.type==='defend')return {kind:'defense',label:t(en,'Защита','Guard')};
  if(nonAttack||SUPPORT.has(i.type))return {kind:'status',label:t(en,'Приём','Action')};
  if(/Эффекты добьют/u.test(i.label||''))return {kind:'status',label:t(en,'Эффекты','Effects')};
  return unknown();
 }
 return Object.freeze({projectTarget,incoming,intent});
});
