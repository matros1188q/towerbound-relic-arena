/* #151–160. Pure projections of existing card details and accepted camp receipts. */
(function(root){
"use strict";
if(root.TowerboundCardGallery210)return;
const base="./assets/ui/visual210/card-gallery/",types={attack:"АТАКА",defense:"ЗАЩИТА",skill:"НАВЫК",power:"СИЛА",curse:"ПРОКЛЯТИЕ",status:"СТАТУС",special:"ОСОБАЯ"};
const classes=new Set(["assassin","destroyer","duelist","bishop","dragonkin","elemental","shaman"]);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function gallery(known,src,name){return known&&src?'<details class="tb210-card-gallery" data-v210-gallery><summary>✧ Иллюстрация · крупный план</summary><figure><img src="'+esc(src)+'" alt="'+esc(name)+'" decoding="async" loading="lazy"><figcaption>'+esc(name)+'</figcaption></figure></details>':"";}
function typeBadge(type){return types[type]?'<span class="tb210-card-type" data-v210-card-type="'+type+'" aria-hidden="true">'+types[type]+'</span>':"";}
function resource(id){return classes.has(id)?'<i class="tb210-resource-symbol" data-v210-resource="'+id+'" aria-hidden="true"></i>':"";}
function comparison(card,upgrade){if(!card||card.isUpgraded||!upgrade)return "";return '<span class="tb210-upgrade-comparison"><span><small>ДО</small>'+esc(card.description||"Без описания")+'</span><span><small>ПОСЛЕ</small>'+esc(upgrade.description||card.description||"Без описания")+'</span></span>';}
function upgraded(nodeId){
 const doc=root.document;if(!doc||typeof nodeId!=="string"||root.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;
 const target=[...doc.querySelectorAll('.tb-expedition-node[data-expedition-node]')].find(e=>e.dataset.expeditionNode===nodeId&&e.classList.contains("is-cleared"));
 if(!target)return;const previous=target.querySelector(".tb210-upgrade-embers");previous?.remove();
 const i=doc.createElement("i");i.className="tb210-upgrade-embers";i.setAttribute("aria-hidden","true");target.append(i);const clear=()=>i.remove();i.addEventListener("animationend",clear,{once:true});root.setTimeout(clear,1000);
}
root.TowerboundCardGallery210=Object.freeze({gallery,typeBadge,resource,comparison,upgraded});
})(typeof window!=="undefined"?window:globalThis);
