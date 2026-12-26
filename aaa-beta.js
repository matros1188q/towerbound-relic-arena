/* Voluntary local beta feedback. Never sends a request or reads a save.
   Export is an explicit button; only coarse chapter/class counts and ratings. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{let storage;try{storage=root.localStorage;}catch(_){}root.TowerboundAaaBeta=Object.freeze({...api,collector:api.createCollector(storage)});}})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const KEY='tb-aaa-beta-v1',EVENTS=['battle','victory','defeat'],CLASSES=['assassin','destroyer','duelist','bishop','dragonkin','elemental','shaman'],RATINGS=['fun','clarity','speed'];
function rating(v){const n=Number(v);return Number.isInteger(n)&&n>=1&&n<=5?n:null;}
const blank=()=>({version:1,on:false,events:Object.fromEntries(EVENTS.map(e=>[e,{}])),feedback:{}});
function sanitize(raw){const result=blank();if(raw?.version!==1||raw.on!==true)return result;result.on=true;
 for(const ev of EVENTS)for(let chapter=1;chapter<=5;chapter++)for(const cls of CLASSES){const k=chapter+'|'+cls,v=Number(raw.events?.[ev]?.[k]);if(Number.isInteger(v)&&v>0)result.events[ev][k]=Math.min(999,v);}
 for(const key of RATINGS){const n=rating(raw.feedback?.[key]);if(n!==null)result.feedback[key]=n;}return result;}
function createCollector(storage){
 let state=blank();try{const raw=storage?.getItem(KEY);if(raw&&raw.length<24000)state=sanitize(JSON.parse(raw));}catch(_){}
 const write=()=>{try{if(state.on)storage?.setItem(KEY,JSON.stringify(state));else storage?.removeItem(KEY);return true;}catch(_){return false;}};
 function enable(on){state=on===true?{...state,on:true}:blank();return write();}
 function record(event,data={}){
  if(!state.on||!EVENTS.includes(event)||!CLASSES.includes(data.classId))return false;
  const floor=Math.trunc(Number(data.floor)||0);if(floor<1||floor>250)return false;
  const k=Math.ceil(floor/50)+'|'+data.classId,items=state.events[event];items[k]=Math.min(999,(items[k]||0)+1);return write();
 }
 function feedback(values){if(!state.on)return false;const copy={};for(const key of RATINGS){const n=rating(values?.[key]);if(n===null)return false;copy[key]=n;}state.feedback=copy;return write();}
 function report(){return JSON.parse(JSON.stringify({version:1,events:state.events,feedback:state.feedback}));}
 return Object.freeze({enabled:()=>state.on,enable,record,feedback,report});
}
function panel(collector){
 const active=collector?.enabled(),report=collector?.report()||{},count=Object.values(report.events?.battle||{}).reduce((a,b)=>a+b,0),feedback=report.feedback||{};
 const opts=(key)=>[1,2,3,4,5].map(n=>'<option value="'+n+'"'+(feedback[key]===n||!feedback[key]&&n===3?' selected':'')+'>'+n+'</option>').join('');
 return '<details class="tb-aaa-beta-panel"><summary>ЗАКРЫТЫЙ ТЕСТ · ОБРАТНАЯ СВЯЗЬ</summary><p>Добровольный локальный отчёт. Имена, логины, сохранения и платежи не собираются. Данные не отправляются автоматически.</p><button type="button" data-aaa-beta="toggle" aria-pressed="'+!!active+'">'+(active?'ОТКЛЮЧИТЬ И УДАЛИТЬ ОТЧЁТ':'ВКЛЮЧИТЬ ЛОКАЛЬНЫЙ ТЕСТ')+'</button>'+(active?'<p>Отмечено боёв: <b>'+count+'</b></p><label>Интерес к игре<select data-beta-rating="fun">'+opts('fun')+'</select></label><label>Понятность механик<select data-beta-rating="clarity">'+opts('clarity')+'</select></label><label>Плавность и отклик<select data-beta-rating="speed">'+opts('speed')+'</select></label><p>1 — плохо, 5 — отлично</p><button type="button" data-aaa-beta="feedback">СОХРАНИТЬ ОЦЕНКИ</button><button type="button" data-aaa-beta="export">СКАЧАТЬ ОТЧЁТ JSON</button><p class="tb-aaa-beta-status" role="status"></p>':'')+'</details>';
}
return Object.freeze({createCollector,panel});
});
