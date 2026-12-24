/* Associate task icons only with native class task names. No network, writes or rank inference. */
(()=>{"use strict";if(window.TowerboundVisual210ProfileSocial)return;
const d=document,icons=Object.freeze({'Ассасин':'sword','Епископ':'heal','Драконорождённый':'dragon','Разрушитель':'hammer','Элементалист':'element','Дуэлянт':'duel','Шаман':'shaman'});
function scan(p=d.querySelector('#socPanel')){if(!p||p.dataset.tab!=='guild')return;
for(const row of p.querySelectorAll('.tbg-rank')){const label=row.querySelector(':scope > span')?.firstChild?.textContent?.trim();const icon=icons[label];if(icon&&row.querySelector('small')?.textContent.includes('Победи')||icon&&row.querySelector('small')?.textContent.includes('Заверши')){row.dataset.v210Task=icon;row.style.setProperty('--v210-task-icon','url("./assets/ui/visual210/social/'+icon+'.svg")')}else{delete row.dataset.v210Task;row.style.removeProperty('--v210-task-icon')}}
}
const mo=new MutationObserver(records=>{const p=d.querySelector('#socPanel');if(p&&records.some(r=>r.target===p||p.contains(r.target)||[...r.addedNodes].includes(p)))scan(p)});
function start(){scan();mo.observe(d.body,{subtree:true,childList:true})}if(d.body)start();else d.addEventListener('DOMContentLoaded',start,{once:true});
window.TowerboundVisual210ProfileSocial=Object.freeze({inspect:()=>({taskIcons:d.querySelectorAll('[data-v210-task]').length})});
})();
