/* Associate task icons only with native class task names. No network, writes or rank inference. */
(()=>{"use strict";if(window.TowerboundVisual210ProfileSocial)return;
const d=document,taskIcons=Object.freeze({assassin:'social/sword',bishop:'social/heal',dragonkin:'creation/crest-dragonkin',destroyer:'creation/crest-destroyer',elemental:'social/element',duelist:'creation/crest-duelist',shaman:'social/shaman'}),legacyIcons=Object.freeze({'Убийца':taskIcons.assassin,'Ассасин':taskIcons.assassin,'Епископ':taskIcons.bishop,'Драконит':taskIcons.dragonkin,'Драконорождённый':taskIcons.dragonkin,'Разрушитель':taskIcons.destroyer,'Владыка стихий':taskIcons.elemental,'Элементалист':taskIcons.elemental,'Дуэлянт':taskIcons.duelist,'Шаман':taskIcons.shaman});
function scan(p=d.querySelector('#socPanel')){if(!p||p.dataset.tab!=='guild')return;
for(const row of p.querySelectorAll('.tbg-rank')){const label=row.querySelector(':scope > span')?.firstChild?.textContent?.trim();const quest=row.querySelector('small')?.textContent||'',id=row.dataset.classTask,icon=(Object.hasOwn(taskIcons,id)&&quest)?taskIcons[id]:/^(Победи|Заверши)/u.test(quest)?legacyIcons[label]:null;if(icon){row.dataset.v210Task=icon.split("/").pop();row.style.setProperty('--v210-task-icon','url("./assets/ui/visual210/'+icon+'.webp")')}else{delete row.dataset.v210Task;row.style.removeProperty('--v210-task-icon')}}
}
const mo=new MutationObserver(records=>{const p=d.querySelector('#socPanel');if(p&&records.some(r=>r.target===p||p.contains(r.target)||[...r.addedNodes].includes(p)))scan(p)});
function start(){scan();mo.observe(d.body,{subtree:true,childList:true})}if(d.body)start();else d.addEventListener('DOMContentLoaded',start,{once:true});
window.TowerboundVisual210ProfileSocial=Object.freeze({inspect:()=>({taskIcons:d.querySelectorAll('[data-v210-task]').length})});
})();
