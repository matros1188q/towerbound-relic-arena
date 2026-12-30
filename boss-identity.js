/* Boss identity presentation only. Canonical decisions still come from the
   actual combat resolver and its already-announced intent. No save or RNG. */
(function(w,factory){const api=factory(w);if(typeof module==="object"&&module.exports)module.exports=api;else w.TowerboundBossIdentity=api;})(typeof window==="undefined"?globalThis:window,function(w){
"use strict";
const rows={
 "abyss-queen":["Ядовитая корона","Venom crown","#b58ad9"],
 "ash-patriarch":["Пепельный алтарь","Ash altar","#edb075"],
 "bone-colossus":["Костяной бастион","Bone bastion","#e1cea2"],
 "ice-abbot":["Морозная печать","Frost seal","#94deee"],
 "mirror-executioner":["Серебряный приговор","Silver verdict","#ccd7ed"],
 "root-titan":["Живые корни","Living roots","#bdcf87"],
 "soul-devourer":["Голодная тень","Hungry shade","#8ccdb5"],
 "void-hunter-boss":["Беззвучная охота","Silent hunt","#a9a0ef"],
 "crimson-regent":["Кровавая корона","Blood crown","#f59b9d"],
 "heart-of-tower":["Рунное сердце","Runic heart","#e8c67e"],
 "warden-20":["Воск и свечи","Wax and candle","#f7d58d"],
 "warden-21":["Погребальный колокол","Funeral bell","#cbb59b"],
 "warden-22":["Весы суда","Scales of judgment","#c7bedf"],
 "warden-23":["Дикая изгородь","Wild thorns","#b2c395"],
 "warden-24":["Раскалённая кальдера","Burning caldera","#f8a16f"],
 "warden-25":["Второе пламя","Second flame","#f4bf79"],
 "warden-26":["Тяжесть якоря","Anchor's weight","#c5bcb4"],
 "warden-27":["Пепельное дыхание","Ashen breath","#d8ad83"],
 "warden-28":["Затонувший флот","Sunken fleet","#9be0d8"],
 "warden-29":["Голос пучины","Voice of the abyss","#93c5db"],
 "warden-30":["Чёрный жемчуг","Black pearl","#baa1dd"],
 "warden-31":["Давление глубин","Deep pressure","#a2d9e8"],
 "warden-32":["Четыре молота","Four hammers","#bbd6e5"],
 "warden-33":["Обратный отсчёт","Countdown","#f7d987"],
 "warden-34":["Белая мгла","White mist","#b8ecfc"],
 "warden-35":["Грозовые врата","Storm gate","#a3b8f5"],
 "warden-36":["Мёртвое солнце","Dead sun","#eac69c"],
 "warden-37":["Плач корней","Weeping roots","#c4ce8d"],
 "warden-38":["Кровавая клятва","Blood oath","#f0a2b3"],
 "warden-39":["Парад миров","Parade of worlds","#d8a2ed"]
};
const profiles=Object.freeze(Object.fromEntries(Object.entries(rows).map(([id,[ru,en,color]])=>[id,Object.freeze({ru,en,color})])));
const identity=id=>Object.hasOwn(profiles,id)?profiles[id]:null;
const actionNames=Object.freeze({
 boss_heavy:["Тяжёлый удар","Heavy strike"],boss_double:["Двойной удар","Double strike"],
 boss_bleed:["Кровотечение","Bleed"],boss_hex:["Ослабление","Weakness"],boss_guard:["Щит","Guard"],
 boss_drain:["Вампиризм","Drain"],boss_summon:["Призыв","Summon"],boss_mirror:["Отражение","Mirror"],
 boss_quake:["Сотрясение","Quake"],boss_poison:["Яд","Poison"]
});
function model({enemy,id,raid=false,phaseText="",reactions={},enemyCards}={}){
 const p=identity(id);if(!p||raid||enemy?.type!=="boss"||enemy.bossArchetype&&enemy.bossArchetype!==id)return null;
 const phase=Math.min(4,Math.max(1,Math.floor(Number(enemy.phase)||1)));
 // The source is the existing accessible phase description, not a guess
 // about mode eligibility. It includes a rule only when actually enabled.
 const signature=phase<4&&reactions[id]&&phaseText.includes(reactions[id].name)&&phaseText.includes(reactions[id].hint)?reactions[id]:null;
 const mini=enemy.enemyCardDeck?.bossMini;
 const repertoire=mini?.profile===id&&Number(mini.phase)===phase?(enemyCards?.bossPhaseGuide?.(id,phase,enemy.intent)?.planned||[]).filter(a=>Object.hasOwn(actionNames,a)):[];
 return {id,...p,phase,signature,repertoire};
}
const en=()=>w.TowerboundLocale?.getLanguage?.()==="en";
const t=(ru,enText)=>en()?enText:ru;
function fromActor(actor,enemy){
 if(!actor)return null;
 const phase=actor.querySelector(".tb-boss-phase");
 return model({enemy,id:actor.dataset.bossArchetype,raid:actor.dataset.guildRaid==="true",
  phaseText:phase?.getAttribute("aria-label")||"",reactions:w.TowerboundCombatDepth?.BOSS_REACTIONS,enemyCards:w.TowerboundEnemyCards});
}
function decorate(actor,enemy){
 const m=fromActor(actor,enemy);if(!m)return false;
 actor.dataset.bossIdentity=m.id;actor.style.setProperty("--tb-boss-identity-color",m.color);
 const btn=actor.querySelector(".tb-cine-target-info");
 if(btn){const text=t("Тактика босса: ","Boss tactics: ")+t(m.ru,m.en);btn.title=text;btn.setAttribute("aria-label",text);}
 return true;
}
function detail(actor,enemy,panel){
 const m=fromActor(actor,enemy);if(!m||!panel||panel.querySelector(".tb-boss-identity-dossier"))return false;
 const d=panel.ownerDocument,section=d.createElement("div");section.className="tb-boss-identity-dossier";
 section.style.setProperty("--tb-boss-identity-color",m.color);
 const title=d.createElement("h3");title.textContent=t(m.ru,m.en);
 const eyebrow=d.createElement("small");eyebrow.textContent=t("ОСОБЕННОСТЬ СТРАЖА","GUARDIAN IDENTITY");
 const phase=d.createElement("b");phase.className="tb-boss-identity-phase";phase.textContent=t("ФАЗА ","PHASE ")+m.phase+"/4";
 const head=d.createElement("header");head.append(eyebrow,phase);section.append(head,title);
 const phaseSource=actor.querySelector(".tb-boss-phase"),deadline=phaseSource?.querySelector(".tb-aaa-deadline")?.textContent?.trim();
 if(deadline){
  const limit=d.createElement("p");limit.className="tb-boss-identity-deadline";limit.dataset.urgent=phaseSource.dataset.bossUrgent==="true"?"true":"false";
  limit.textContent=deadline;section.append(limit);
 }
 // Do not guess translation of mechanical predicates or invent behavior.
 // Current English locale falls back to original exact mechanical rule.
 if(m.signature){
  const signature=d.createElement("p");signature.className="tb-boss-identity-signature";
  const label=d.createElement("strong");label.textContent=t("Фирменная реакция · ","Signature reaction · ")+m.signature.name;
  const hint=d.createElement("span");hint.textContent=m.signature.hint;
  signature.append(label,hint);section.append(signature);
  // Move the existing exact rule out of its dense phase paragraph rather
  // than repeating it. Preserve all remaining phase/deadline/anatomy text.
  const source=actor.querySelector(".tb-boss-phase")?.getAttribute("aria-label");
  const rule=[...panel.querySelectorAll(".tb-cine-target-rule")].find(line=>line.textContent===source);
  const marker=" · "+m.signature.name+": "+m.signature.hint;
  if(rule&&rule.textContent.includes(marker))rule.textContent=rule.textContent.replace(marker,"");
 }
 if(m.repertoire.length){
  const caption=d.createElement("p");caption.className="tb-boss-identity-caption";caption.textContent=t("Возможные приёмы этой фазы (не порядок ходов)","Possible moves in this phase (not a turn order)");
  const list=d.createElement("ul");list.className="tb-boss-identity-moves";
  for(const action of m.repertoire){const li=d.createElement("li");li.textContent=t(...actionNames[action]);li.dataset.action=action;list.append(li);}
  section.append(caption,list);
 }
 // Keep health and the actual announced next move above the dossier.
 const primary=panel.querySelectorAll(":scope > p"),image=panel.querySelector(":scope > img");
 if(image&&primary.length>=2){
  const overview=d.createElement("div"),stats=d.createElement("div");
  overview.className="tb-boss-identity-overview";stats.className="tb-boss-identity-current";
  // Keep the announced action/damage/effects first; detailed guidance
  // remains visible further down, verbatim, not hidden behind a toggle.
  const announced=primary[1].textContent,separator=announced.indexOf(" · Тактика:");
  if(separator>0){
   const guidance=d.createElement("p");guidance.className="tb-boss-identity-action-guidance";
   guidance.textContent=announced.slice(separator+3);primary[1].textContent=announced.slice(0,separator);
   section.append(guidance);
  }
  image.before(overview);overview.append(image,stats);stats.append(primary[0],primary[1]);overview.after(section);
 }else if(primary.length>=2)primary[1].after(section);else if(image)image.after(section);else panel.prepend(section);
 panel.classList.add("tb-boss-identity-panel");return true;
}
return Object.freeze({identity,model,decorate,detail});
});
