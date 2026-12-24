/* #192,194,197,199: native toast, measured list scroll edge, actual saved setting. */
(()=>{"use strict";if(window.TowerboundVisual210FinalPolish)return;
const d=document,targets='.tb-dk-grid,.tbp-discovery-list,.soc-rating-list,#tbProgressionOverlay .tbp-content,#socPanel .soc-window>main';let pending=0;
function mark(el){if(!el?.matches?.(targets))return;const horiz=el.matches('.tb-dk-grid');const more=horiz?el.scrollWidth-el.scrollLeft-el.clientWidth>3:el.scrollHeight-el.scrollTop-el.clientHeight>3;if(more)el.dataset.v210Scroll='more';else delete el.dataset.v210Scroll}
function scan(){pending=0;
const setting=window.TowerboundRework?.state?.account?.settings?.disable_particles===true;d.body.classList.toggle('tbv2199-low',setting);
for(const el of d.querySelectorAll(targets))mark(el);
const el=d.querySelector('#tbRpg .tb-toast');if(el){const t=el.textContent||'';const kind=/не удалось|ошибка|недостаточно|не хватает|невозможно/i.test(t)?'error':/внимание|сначала|нельзя|предупреж/i.test(t)?'warning':'notice';if(el.dataset.v210Message!==kind)el.dataset.v210Message=kind}
}
function queue(){if(!pending)pending=requestAnimationFrame(scan)}
const mo=new MutationObserver(records=>{if(records.some(r=>r.target.matches?.(targets+',.tb-toast,#tbRpg,.tb-v2,#tbProgressionOverlay,#socPanel')||[...r.addedNodes].some(n=>n.matches?.(targets+',.tb-toast,#tbRpg,.tb-v2,#tbProgressionOverlay,#socPanel'))))queue()});
function start(){scan();mo.observe(d.body,{childList:true,subtree:true,characterData:true});d.addEventListener('scroll',e=>mark(e.target),{capture:true,passive:true});d.addEventListener('change',queue);window.addEventListener('resize',queue,{passive:true});window.addEventListener('towerbound-auth-change',queue)}
if(d.body)start();else d.addEventListener('DOMContentLoaded',start,{once:true});
window.TowerboundVisual210FinalPolish=Object.freeze({inspect:()=>({low:d.body.classList.contains('tbv2199-low'),scroll:d.querySelectorAll('[data-v210-scroll]').length,toast:d.querySelector('#tbRpg .tb-toast')?.dataset.v210Message||null})});
})();
