/* TowerBound – first ascent and Lira's campaign. Existing game state is authoritative. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.TowerboundAaaStory=api;})(typeof window!=='undefined'?window:null,function(win){
'use strict';
const own=(o,k)=>!!o&&Object.prototype.hasOwnProperty.call(o,k);
const arcs=[
 {name:'Пролог · Дверь без имени',from:1,to:10,copy:'Знакомство с Лирой и первая печать'},
 {name:'I · Следы в камне',from:11,to:50,copy:'Найти, что Башня пытается скрыть'},
 {name:'II · Забытые голоса',from:51,to:100,copy:'Помочь вернуть забытое прошлое'},
 {name:'III · Цена клятвы',from:101,to:150,copy:'Разгадать настоящий смысл договора'},
 {name:'IV · Красная нить',from:151,to:200,copy:'Дойти до судьбоносного выбора'},
 {name:'V · Последняя дверь',from:201,to:250,copy:'Решить, кем станет Лира'}
];
const promiseLabels=[['find_name','Найти настоящее имя'],['recover_memory','Вернуть воспоминания'],['find_sister','Отыскать сестру']];
const sceneFloor=id=>id==='welcome'?1:/^lira_chapter_\d{3}$/.test(String(id))?Number(id.slice(-3)):null;
function chosenOption(source,line){const id=String(line?.id||''),options=Array.isArray(line?.options)?line.options:[],receipt=source?.choiceReceipts?.[id],legacy=source?.choices?.[id];if(!id||(!own(source?.choiceReceipts,id)&&!own(source?.choices,id)))return null;return options.find(o=>receipt?.next&&[o.next,o.reply?.id].includes(receipt.next))||options.find(o=>[o.next,o.reply?.id,o.label].includes(legacy))||options.find(o=>receipt?.label===o.label)||null;}
function choiceOptions(source,line,options){
 if(!Number.isInteger(sceneFloor(line?.id))&&line?.id!=='lira_finale'&&!/^lira_bond_\d+$/.test(line?.id||''))return options;
 const resolved=chosenOption(source,{...line,options});return resolved?[resolved]:options;
}
function unanswered(source,lines){
 if(source?.pendingLine)return null;const seen=new Set(Array.isArray(source?.seen)?source.seen:[]);
 return (Array.isArray(lines)?lines:[]).filter(l=>sceneFloor(l?.id)!=null&&l.options?.length&&seen.has(l.id)&&!own(source?.choiceReceipts,l.id)&&!own(source?.choices,l.id)).sort((a,b)=>sceneFloor(a.id)-sceneFloor(b.id))[0]||null;
}
function storyReply(line,reply){if(!reply)return null;if((sceneFloor(line?.id)!=null||/^lira_bond_\d+$/.test(line?.id||''))&&reply.event==='branch'&&!reply.options?.length)return {...reply,end:true};return reply;}
// Read-only milestone copy for the first ascent; never assigns rewards or changes progress.
function firstAscentCue(hero,en=false){
 const highest=hero?.progress?.highestEver,floor=hero?.progress?.currentStage;
 if(!Number.isInteger(highest)||highest<0||highest>=10||!Number.isInteger(floor)||floor<1||floor>Math.min(10,highest+1))return null;
 const target=highest<5?5:10;
 if(floor>target)return null;
 return {target,label:en?(target===5?'GUARDIAN · FLOOR 5':'CHECKPOINT · FLOOR 10'):(target===5?'ХРАНИТЕЛЬ · ЭТАЖ 5':'РУБЕЖ · ЭТАЖ 10'),
 title:en?(target===5?'Defeat the first guardian on floor 5.':'Reach the first checkpoint on floor 10.')+' Floors cleared: '+highest+' of '+target+'.':(target===5?'Победи первого хранителя на 5-м этаже.':'Дойди до первого контрольного рубежа на 10-м этаже.')+' Пройдено этажей: '+highest+' из '+target+'.'};
}
function firstGateReward(hero,stage,firstClear,gateFor){
 if(!hero||!stage||typeof gateFor!=='function'||firstClear!==true||Number(stage.stage)!==5||Number(hero.progress?.highestEver)>=5||hero.campaignFirstGateReward||!hero.run?.active||hero.run?.id==='training'||hero.run?.dailyChallengeActive||stage.temporaryEncounterType||stage.autoReplay||stage.encounterResolution||!stage.expedition||!stage.expeditionFinal||!Array.isArray(stage.mobs)||!stage.mobs.length||!Array.isArray(stage.killedIndices))return null;
 const killed=new Set(stage.killedIndices);if(!stage.mobs.every((_,i)=>killed.has(i))||!stage.mobs.some(m=>m?.type==='boss'&&gateFor(m,5)))return null;
 return {refineStone:3,potions:2};
}
function campaign(source,stage,lines,paths){
 const floor=Math.max(1,Math.min(250,Math.trunc(Number(stage)||1))),seen=new Set(Array.isArray(source?.seen)?source.seen:[]),pending=source?.pendingLine?.id;
 const rows=(Array.isArray(lines)?lines:[]).filter(l=>sceneFloor(l?.id)!=null).map(l=>{
  const at=sceneFloor(l.id),option=chosenOption(source,l),receipt=source?.choiceReceipts?.[l.id],choiceKnown=own(source?.choiceReceipts,l.id)||own(source?.choices,l.id),answered=choiceKnown||(!l.options?.length&&seen.has(l.id));
  const status=answered?'complete':pending===l.id||seen.has(l.id)?'waiting':floor>=at?'ready':'locked';
  return {id:l.id,floor:at,status,answer:typeof receipt?.label==='string'?receipt.label:option?.label||'',title:l.id==='welcome'?'Первая встреча':'Разговор · этаж '+at};
 }).sort((a,b)=>a.floor-b.floor);
 const chapters=arcs.map(a=>{const entries=rows.filter(r=>r.floor>=a.from&&r.floor<=a.to);return {...a,rows:entries,complete:entries.filter(r=>r.status==='complete').length,total:entries.length,status:entries.length&&entries.every(r=>r.status==='complete')?'complete':entries.some(r=>r.status!=='locked')?'active':'locked'};});
 const trust=Number.isFinite(Number(source?.trust))?Math.max(0,Number(source.trust)):0,ending=String(source?.ending||''),ready=floor>=250&&seen.has('lira_chapter_175')&&seen.has('lira_chapter_250');
 const endings=(Array.isArray(paths)?paths:[]).map(p=>({id:p.id,label:p.label,requiredTrust:p.requiredTrust,status:ending?(ending===p.id?'chosen':'not_chosen'):!ready?'story_locked':trust>=p.requiredTrust?'eligible':'trust_locked'}));
 const promises=promiseLabels.map(([id,label])=>({id,label,status:source?.promises?.[id]?.made===true?(source.promises[id].fulfilled===true?'fulfilled':'made'):'not_made'}));
 return {floor,trust,arcs:chapters,rows,completed:rows.filter(r=>r.status==='complete').length,total:rows.length,next:rows.find(r=>r.status==='waiting')||rows.find(r=>r.status==='ready')||rows.find(r=>r.status==='locked')||null,promises,endings,ending:ending||null,storyReady:ready};
}
function showGuide({hero,onComplete}={}){
 if(!win?.document?.body||!hero?.id)return false;const d=win.document;
 if(d.querySelector('.tb-aaa-prologue'))return true;
 const overlay=d.createElement('div');overlay.className='tb-aaa-prologue tb-polish-backdrop';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','tbAaaIntroTitle');
 overlay.innerHTML='<section class="tb-aaa-prologue-card"><div class="tb-aaa-intro-art" aria-hidden="true"></div><header><img src="./assets/ui/main-menu/v2/wordmark-towerbound.png" alt="TowerBound"><small>Пролог · I</small></header><div class="tb-aaa-intro-copy"><div class="tb-aaa-intro-sigil" aria-hidden="true">I</div><small>ПЕРВЫЕ ВРАТА</small><h2 id="tbAaaIntroTitle">Башня помнит имена.</h2><p>Ты подошёл к вратам, из которых другие не вернулись. Внутри — живая башня, древние печати и голос, который уже знает твоё имя.</p><div class="tb-aaa-intro-goal"><span>01</span><div><b>Первое испытание</b><small>На карте нажми портрет Лиры, чтобы встретиться, и одолей хранителя пятого этажа.</small></div></div><div class="tb-aaa-intro-controls"><button data-aaa-intro-next type="button">К выбору героя</button><button data-aaa-intro-skip type="button">Пропустить вступление</button></div></div></section>';
 win.TowerboundLocaleFlow?.translate(overlay);
 const previous=d.activeElement;let settled=false;const close=()=>{if(settled)return;settled=true;overlay.remove();onComplete?.();if(previous?.isConnected)previous.focus({preventScroll:true});};
 overlay.querySelector('[data-aaa-intro-next]').addEventListener('click',close);overlay.querySelector('[data-aaa-intro-skip]').addEventListener('click',close);
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){const list=[...overlay.querySelectorAll('button')];if(e.shiftKey&&d.activeElement===list[0]){e.preventDefault();list.at(-1).focus();}else if(!e.shiftKey&&d.activeElement===list.at(-1)){e.preventDefault();list[0].focus();}}});
 d.body.append(overlay);overlay.querySelector('[data-aaa-intro-next]').focus({preventScroll:true});return true;
}
const statusLabel={complete:'Завершено',waiting:'Ждёт ответа',ready:'Доступно',locked:'Впереди',active:'В пути',made:'Обещание дано',fulfilled:'Исполнено',not_made:'Не обещано',chosen:'Выбран',not_chosen:'Не выбран',story_locked:'До финала',trust_locked:'Требуется доверие',eligible:'Доступно'};
function renderJournal(host,view,onClose){
 if(!win?.document?.body||!host?.isConnected||!view)return false;const d=win.document;if(host.querySelector('.tb-aaa-campaign'))return true;
 const pane=d.createElement('section');pane.className='tb-aaa-campaign';pane.setAttribute('role','dialog');pane.setAttribute('aria-modal','true');pane.setAttribute('aria-label','Хроника Лиры');
 const header=d.createElement('header');header.className='tb-aaa-campaign-header';header.innerHTML='<div><small>Хроника Лиры</small><h2>Имена без цепей</h2></div><button type="button" data-aaa-campaign-close aria-label="Закрыть хронику">×</button>';
 const stats=d.createElement('div');stats.className='tb-aaa-campaign-summary';const rows=[['Сцен завершено',view.completed+' / '+view.total],['Доверие',String(view.trust)],['Этаж',String(view.floor)]];for(const [title,value] of rows){const div=d.createElement('div'),b=d.createElement('b'),small=d.createElement('small');b.textContent=value;small.textContent=title;div.append(b,small);stats.append(div);}const next=d.createElement('section');next.className='tb-aaa-campaign-next';const nk=d.createElement('small'),nt=d.createElement('b');nk.textContent='Следующий шаг';nt.textContent=view.next?(view.next.status==='waiting'?'Ответить: ':view.next.status==='ready'?'Продолжить: ':'Достичь этажа '+view.next.floor+' · ')+view.next.title:'Основные сцены пройдены';next.append(nk,nt);
 const scroll=d.createElement('div');scroll.className='tb-aaa-campaign-scroll';for(const arc of view.arcs){if(!arc.total)continue;const section=d.createElement('details');section.className='tb-aaa-arc';section.dataset.status=arc.status;section.open=!!(view.next&&arc.rows.some(x=>x.id===view.next.id))||(!view.next&&arc.status==='active');const summary=d.createElement('summary');const heading=d.createElement('div'),name=d.createElement('b'),copy=d.createElement('small'),count=d.createElement('em');name.textContent=arc.name;copy.textContent=arc.copy;count.textContent=arc.complete+'/'+arc.total;heading.append(name,copy);summary.append(heading,count);section.append(summary);
  for(const row of arc.rows){const box=d.createElement('div');box.className='tb-aaa-scene';box.dataset.status=row.status;const title=d.createElement('b'),badge=d.createElement('small');title.textContent=row.title;badge.textContent=statusLabel[row.status]||row.status;box.append(title,badge);if(row.answer){const p=d.createElement('p');p.textContent='Твой выбор: '+(win.TowerboundLiraName?.conceal(row.answer)??row.answer);box.append(p);}section.append(box);}scroll.append(section);
 }
 const promises=d.createElement('section');promises.className='tb-aaa-promises';const ptitle=d.createElement('h3');ptitle.textContent='Наши обещания';promises.append(ptitle);for(const p of view.promises){const line=d.createElement('div'),label=d.createElement('b'),status=d.createElement('small');label.textContent=p.label;status.textContent=statusLabel[p.status]||p.status;line.append(label,status);promises.append(line);}scroll.append(promises);
 const finale=d.createElement('section');finale.className='tb-aaa-promises';const ftitle=d.createElement('h3');ftitle.textContent='Финал · четыре пути';finale.append(ftitle);for(const p of view.endings){const line=d.createElement('div'),label=d.createElement('b'),status=d.createElement('small');label.textContent=p.status==='chosen'||p.status==='eligible'?(win.TowerboundLiraName?.conceal(p.label)??p.label):'Запечатанный путь';status.textContent=statusLabel[p.status]||p.status;line.append(label,status);finale.append(line);}scroll.append(finale);
 pane.append(header,stats,next,scroll);const old=d.activeElement,card=host.querySelector('.tb-lira-card');host.classList.add('tb-aaa-campaign-open');if(card){card.inert=true;card.setAttribute('aria-hidden','true');}const close=()=>{pane.remove();host.classList.remove('tb-aaa-campaign-open');if(card){card.inert=false;card.removeAttribute('aria-hidden');}if(old?.isConnected)old.focus({preventScroll:true});onClose?.();};header.querySelector('button').addEventListener('click',close);pane.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});win.TowerboundLocaleFlow?.translate(pane);host.append(pane);header.querySelector('button').focus({preventScroll:true});return true;
}
return Object.freeze({campaign,choiceOptions,unanswered,storyReply,firstAscentCue,firstGateReward,showGuide,renderJournal});
});
