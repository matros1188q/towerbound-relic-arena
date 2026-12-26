/* Commercial UI foundation: presentation only. All resources and outcomes are
   supplied by the existing engine; no new gameplay currency/state is created. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TowerboundAaaQuality=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const ICONS={assassin:'blood',destroyer:'axe',duelist:'lightning',bishop:'arcane',dragonkin:'fireball',elemental:'arcane',shaman:'nature'};
const iconBase='./assets/ui/visual210/symbols/';
function resourceView(c,d,b={}){
 const id=String(c?.classId||''),value=Math.max(0,Number(d?.value)||0),max=Math.max(0,Math.min(10,Number(d?.max)||0)),ours=b.actor?.type==='player'&&!b.paused&&!b.busy&&!b.isCardAnimating&&!b.enemyQueueState&&!b.pendingCardChoice;
 let subtitle='',ready=false,icon=ICONS[id]||'arcane';
 switch(id){
  case'assassin':subtitle='Серия '+Math.max(0,Math.min(2,Number(b.assassinAttacksThisTurn)||0))+'/3';ready=value>0;break;
  case'destroyer':ready=ours&&value>=3&&b.classResourceSpentRound!==(b.round||1);subtitle=ready?'Можно получить блок':'Урон за ярость';break;
  case'duelist':ready=ours&&value>=3&&b.classResourceSpentRound!==(b.round||1);subtitle=value>=3?'Усиленный финишер':'Атаки дают заряды';break;
  case'bishop':ready=value>0;subtitle=value>0?'Следующий удар усилен':'Защита и лечение';break;
  case'dragonkin':icon=({ice:'ice-bolt',dark:'moon',water:'cloud',lightning:'lightning',earth:'gear'})[d?.value]||'fireball';subtitle='Смена даёт блок';break;
  case'elemental':ready=value>0;subtitle=value>0?'Следующее заклинание':'Заряди магию';break;
  case'shaman':ready=ours&&value>=3;subtitle=b.shamanFreeMode?'Бесплатная карта':ready?'Можно убрать цену':'Поддержка и новый ход';break;
  default:subtitle='Подробности ресурса';
 }
 return Object.freeze({icon:iconBase+icon+'.webp',subtitle,ready,segments:Array.from({length:max},(_,i)=>i<value)});
}
function priority(text){return /(?:LOCAL_WRITE_FAILED|CLOUD_CONFLICT|не удалось|ошибка|нельзя|невозможно|недостаточно|конфликт|восстановлен|недоступн)/i.test(text)?3:/^(?:уровень|победа|награда|реликвия|получен|открыт|сигнатурная карта)/i.test(text)?2:1;}
function createNoticeQueue(){
 let item=null,pending=null;
 const make=(text,at)=>({text,priority:priority(text),repeats:1,until:at+(priority(text)===3?5200:3800)});
 function advance(at){if(item&&at>=item.until){item=pending?make(pending.text,at):null;pending=null;}return item?{...item}:null;}
 function push(message,at=Date.now()){
  const text=String(message??'').trim().slice(0,360);if(!text)return advance(at);
  advance(at);const next=make(text,at);
  if(!item||next.priority>item.priority){item=next;pending=null;}
  else if(item.text===text){item.repeats=Math.min(99,item.repeats+1);}
  else if(next.priority===item.priority){item=next;}
  else if(!pending||next.priority>=pending.priority){pending=next;}
  return {...item};
 }
 return Object.freeze({push,advance,active:()=>item?{...item}:null,clear:()=>{item=pending=null;}});
}
function accessPrefs(p={}){return Object.freeze({contrast:p.aaa_contrast===true,size:p.aaa_text_size==='large'?'large':'standard',lowEffects:p.disable_particles===true});}
function applyAccess(body,p){if(!body)return;const s=accessPrefs(p);body.classList.toggle('tb-aaa-high-contrast',s.contrast);body.classList.toggle('tb-aaa-large-text',s.size==='large');body.classList.toggle('tb-aaa-less-effects',s.lowEffects);}
return Object.freeze({resourceView,createNoticeQueue,priority,accessPrefs,applyAccess});
});
