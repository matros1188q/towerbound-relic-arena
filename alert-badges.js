(()=>{'use strict';
if(window.__TB_ALERTS__)return;window.__TB_ALERTS__=true;
function tick(){let a;try{a=window.TowerboundReworkUI?.alerts?.()}catch(e){}if(!a)return;
const map=[['#tbGlobalBottomNav [data-nav-tab="map"]',a.map],['#tbGlobalBottomNav [data-nav-tab="profile"]',a.profile],['#tbGlobalBottomNav [data-nav-tab="progress"]',a.progress],['.tb-sheet-tabs [data-tab="talents"]',a.talents]];
for(const [sel,on] of map)document.querySelectorAll(sel).forEach(n=>{n.classList.toggle('tb-alert',!!on);const d=n.querySelector(':scope>i.tb-alert-dot');if(on&&!d){const e=document.createElement('i');e.className='tb-alert-dot';e.textContent='!';e.setAttribute('aria-label','Есть действие');n.appendChild(e)}else if(!on&&d)d.remove()})}
setInterval(tick,1200);setTimeout(tick,600);
})();
