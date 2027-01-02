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
 // The numbers above stay untouched. On the touch portrait arena the
 // existing absolute forecast chips need a bounded, non-obscuring position.
 // Use real painted enemy metadata rather than estimating actor positions.
 const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
 const inter=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
 const clamp=(n,lo,hi)=>lo>hi?(lo+hi)/2:Math.min(hi,Math.max(lo,n));
 const fittingProps=["--tb-forecast-fit-x","--tb-forecast-fit-y","--tb-forecast-fit-w","--tb-forecast-fit-size"];
 const activeWindows=new WeakMap();
 function watchActiveResize(w,arena){
  let active=activeWindows.get(w);
  if(!active){active={arena:null,frame:0,timer:0};activeWindows.set(w,active);const fit=()=>{active.frame=0;const a=active.arena;if(a?.isConnected&&a.querySelector(".v2-damage-preview"))layoutLabels(a);else active.arena=null;};w.addEventListener("resize",()=>{if(!active.frame)active.frame=w.requestAnimationFrame(fit);w.clearTimeout(active.timer);active.timer=w.setTimeout(()=>{if(!active.frame)active.frame=w.requestAnimationFrame(fit);},96);},{passive:true});}
  active.arena=arena;
 }
 function clearLabelFit(label){delete label.dataset.tbForecastFit;for(const p of fittingProps)label.style.removeProperty(p);}
 function layoutLabels(arena){
  if(!arena)return;
  const labels=[...arena.querySelectorAll(".v2-damage-preview")];
  const w=arena.ownerDocument?.defaultView;
  if(!w?.matchMedia?.("(orientation: portrait) and (max-width:759px) and (pointer:coarse)").matches||!arena.classList.contains("tb-redesign-combat")){labels.forEach(clearLabelFit);return;}
  const field=arena.querySelector(".new-battle-middle");if(!field||!labels.length)return;watchActiveResize(w,arena);
  const f=rect(field),pad=4,bounds={left:Math.max(pad,f.left+pad),right:Math.min(w.innerWidth-pad,f.right-pad),top:Math.max(pad,f.top+pad),bottom:Math.min(w.innerHeight-pad,f.bottom-pad)};
  if(bounds.right-bounds.left<80||bounds.bottom-bounds.top<48)return;
  const visible=e=>{const r=rect(e),s=w.getComputedStyle(e);return r.width>1&&r.height>1&&s.display!=="none"&&s.visibility==="visible"&&Number(s.opacity)>0&&inter(r,bounds)>0;};
  const obstacles=[...field.querySelectorAll(".new-enemy-intent,.new-enemy-hp-text,.new-enemy-hp-bar,.new-enemy-statuses,.tb-perspective-enemy-plate,.tb-boss-break-meter,.tb-reference-target-detail,.new-hero-side,[data-arena-object]")].filter(visible).map(e=>{const r=rect(e),gap=3;return {left:r.left-gap,top:r.top-gap,right:r.right+gap,bottom:r.bottom+gap};});
  const maxWidth=Math.floor(Math.min(labels.length>=5?114:164,bounds.right-bounds.left));
  for(const label of labels){clearLabelFit(label);label.dataset.tbForecastFit="";label.style.setProperty("--tb-forecast-fit-w",maxWidth+"px");label.style.setProperty("--tb-forecast-fit-size",labels.length>=5?"12px":"13px");}
  // Measure after wrapping; put high labels first so neighbors cannot cover
  // a chip that already communicates another target's actual forecast.
  const entries=labels.map(label=>({label,base:rect(label)})).sort((a,b)=>a.base.top-b.base.top||a.base.left-b.base.left),placed=[];
  for(const {label,base} of entries){
   if(base.width<=0||base.height<=0)continue;
   const cx=(base.left+base.right)/2,cy=(base.top+base.bottom)/2,halfW=base.width/2,halfH=base.height/2;
   let safe={...bounds};
   // Some formations clip at an intermediate container. Honor that
   // container too; do not solve the viewport while hiding text inside it.
   for(let p=label.parentElement;p&&p!==field;p=p.parentElement){const s=w.getComputedStyle(p),r=rect(p);if(/hidden|clip|auto|scroll/.test(s.overflowX)){safe.left=Math.max(safe.left,r.left+pad);safe.right=Math.min(safe.right,r.right-pad);}if(/hidden|clip|auto|scroll/.test(s.overflowY)){safe.top=Math.max(safe.top,r.top+pad);safe.bottom=Math.min(safe.bottom,r.bottom-pad);}}
   const x0=clamp(cx,safe.left+halfW,safe.right-halfW),y0=clamp(cy,safe.top+halfH,safe.bottom-halfH);
   let best=null,score=Infinity;
   // Prioritize legibility and separate chips, then stay as close to the
   // original actor anchor as possible. Bound horizontal travel more tightly
   // than vertical travel so a label remains associated with its enemy.
   const xs=new Set([x0,clamp(x0-8,safe.left+halfW,safe.right-halfW),clamp(x0+8,safe.left+halfW,safe.right-halfW)]),ys=new Set([y0]);
   for(let d=8;d<=96;d+=8){xs.add(clamp(x0-d,safe.left+halfW,safe.right-halfW));xs.add(clamp(x0+d,safe.left+halfW,safe.right-halfW));}
   for(let y=safe.top+halfH;y<=safe.bottom-halfH;y+=6)ys.add(y);ys.add(safe.bottom-halfH);
   for(const x of xs)for(const y of ys){
    const box={left:x-halfW,right:x+halfW,top:y-halfH,bottom:y+halfH};
    const outside=Math.max(0,safe.left-box.left)+Math.max(0,box.right-safe.right)+Math.max(0,safe.top-box.top)+Math.max(0,box.bottom-safe.bottom);
    const overlap=obstacles.reduce((sum,o)=>sum+inter(box,o),0)+placed.reduce((sum,o)=>sum+2*inter(box,o),0);
    const cost=outside*100000+overlap*2000+2*(x-cx)*(x-cx)+(y-cy)*(y-cy);
    if(cost<score){score=cost;best={x,y};}
   }
   if(!best)continue;
   const scaleX=base.width/(label.offsetWidth||base.width)||1,scaleY=base.height/(label.offsetHeight||base.height)||1;
   let dx=(best.x-cx)/scaleX,dy=(best.y-cy)/scaleY;
   label.style.setProperty("--tb-forecast-fit-x",dx+"px");label.style.setProperty("--tb-forecast-fit-y",dy+"px");
   // Compensate a transformed parent only after measuring the true painted box.
   let painted=rect(label),fixX=clamp((painted.left+painted.right)/2,safe.left+painted.width/2,safe.right-painted.width/2)-(painted.left+painted.right)/2,fixY=clamp((painted.top+painted.bottom)/2,safe.top+painted.height/2,safe.bottom-painted.height/2)-(painted.top+painted.bottom)/2;
   if(Math.abs(fixX)>.5||Math.abs(fixY)>.5){dx+=fixX/scaleX;dy+=fixY/scaleY;label.style.setProperty("--tb-forecast-fit-x",dx+"px");label.style.setProperty("--tb-forecast-fit-y",dy+"px");painted=rect(label);}
   placed.push(painted);
  }
 }
 return Object.freeze({projectTarget,incoming,intent,layoutLabels});
});
