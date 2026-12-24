/* #171,179 only need renderer state; remaining collection decoration is CSS. */
(()=>{"use strict";if(window.TowerboundVisual210Collections)return;
const d=document,active=()=>{const s=window.TowerboundRework?.state;return s?.characters?.find(c=>String(c.id)===String(s.activeCharacterId))};
function scan(){const p=d.querySelector('#tbProgressionOverlay');if(!p||p.hidden)return;
const c=active(),cap=Number(window.TowerboundRework?.balance?.xp_curve?.max_level),max=!!c&&Number.isFinite(cap)&&cap>0&&Number(c.level)>=cap;
for(const row of p.querySelectorAll('.tbp-feature-card')){const prestige=row.querySelector('h3')?.textContent?.trim()==='Престиж';if(prestige&&max)row.dataset.v210MaxLevel='true';else delete row.dataset.v210MaxLevel}
for(const row of p.querySelectorAll('.tbp-discovery-row')){const art=row.querySelector('.tbp-discovery-art img');if(row.dataset.discoveryKind==='cards'||(art&&/\/assets\/cards\//.test(art.getAttribute('src')||'')))row.dataset.v210Kind='cards';else delete row.dataset.v210Kind}
}
const mo=new MutationObserver(records=>{const p=d.querySelector('#tbProgressionOverlay');if(p&&records.some(r=>r.target===p||p.contains(r.target)||[...r.addedNodes].includes(p)))scan()});
function start(){scan();mo.observe(d.body,{childList:true,subtree:true})}if(d.body)start();else d.addEventListener('DOMContentLoaded',start,{once:true});
window.TowerboundVisual210Collections=Object.freeze({inspect:()=>({cards:d.querySelectorAll('[data-v210-kind="cards"]').length,maxLevel:d.querySelectorAll('[data-v210-max-level="true"]').length})});
})();
