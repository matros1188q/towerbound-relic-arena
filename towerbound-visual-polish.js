/* TowerBound visual polish runtime: screen transitions, ambient ember layer, reward reveal, card tilt. */
(function(){
  "use strict";
  if(window.__TB_VISUAL_POLISH_V1__)return;
  window.__TB_VISUAL_POLISH_V1__=true;
  const reduced=()=>window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const seenScreens=new WeakMap();
  const emberPalette=["#ffb35c","#d98a42","#f0d18a","#b94c36"];
  function addAmbience(arena){
    if(!arena||arena.classList.contains("tb-perspective-pve")||reduced()||arena.querySelector(".tb-vault-light")||arena.querySelector(":scope > .tb-visual-embers"))return;
    if(getComputedStyle(arena).position==="static")arena.style.position="relative";
    const layer=document.createElement("div");
    layer.className="tb-visual-embers";
    layer.setAttribute("aria-hidden","true");
    for(let i=0;i<12;i++){
      const ember=document.createElement("i");
      ember.style.setProperty("--x",(6+((i*37)%88))+"%");
      ember.style.setProperty("--size",(2+(i%3))+"px");
      ember.style.setProperty("--duration",(7+(i%5)*1.8)+"s");
      ember.style.setProperty("--delay",(-((i*1.73)%13))+"s");
      ember.style.setProperty("--drift",(((i%2)?1:-1)*(12+(i%4)*9))+"px");
      ember.style.setProperty("--alpha",String(.32+(i%4)*.12));
      ember.style.setProperty("--ember",emberPalette[i%emberPalette.length]);
      layer.appendChild(ember);
    }
    arena.appendChild(layer);
  }
  function screenTransition(host){
    const screen=host.getAttribute("data-screen")||"";
    const previous=seenScreens.get(host);
    seenScreens.set(host,screen);
    if(previous===undefined||previous===screen||reduced())return;
    const content=host.querySelector(":scope > .tb-map-screen,:scope > section,:scope > .tb-home-screen,:scope > .new-battle-wrap");
    if(!content)return;
    content.classList.remove("tb-visual-screen-enter");
    void content.offsetWidth;
    content.classList.add("tb-visual-screen-enter");
    content.addEventListener("animationend",()=>content.classList.remove("tb-visual-screen-enter"),{once:true});
  }
  function markLegendary(node){
    if(!(node instanceof Element))return;
    const candidates=[node,...node.querySelectorAll("[data-rarity],.rarity-legendary,.rarity-godlike,.tb-loot-item,.tb-relic-item")].slice(0,30);
    for(const el of candidates){
      const rarity=(el.getAttribute("data-rarity")||"").toLowerCase();
      const classes=String(el.className||"").toLowerCase();
      const label=(el.textContent||"").slice(0,260).toLocaleLowerCase("ru");
      if(rarity==="legendary"||rarity==="godlike"||classes.includes("rarity-legendary")||classes.includes("rarity-godlike")||label.includes("легендарн")||label.includes("богоподоб")){
        if(!el.classList.contains("tb-legendary-reveal")){
          el.classList.add("tb-legendary-reveal");
          el.addEventListener("animationend",()=>el.classList.remove("tb-legendary-reveal"),{once:true});
        }
      }
    }
  }
  function scan(){
    document.querySelectorAll("#tbRpg .tb-v2").forEach(host=>{
      screenTransition(host);
      host.querySelectorAll(".tb-arena,.new-battle-wrap").forEach(addAmbience);
    });
  }
  function scanAdded(node){
    if(!(node instanceof Element))return;
    if(node.matches("#tbRpg .tb-v2")){screenTransition(node);node.querySelectorAll(".tb-arena,.new-battle-wrap").forEach(addAmbience);}
    node.querySelectorAll("#tbRpg .tb-v2").forEach(host=>{screenTransition(host);host.querySelectorAll(".tb-arena,.new-battle-wrap").forEach(addAmbience);});
    if(node.matches(".tb-arena,.new-battle-wrap"))addAmbience(node);
    node.querySelectorAll(".tb-arena,.new-battle-wrap").forEach(addAmbience);
  }
  const observer=new MutationObserver(records=>{
    for(const record of records){
      if(record.type==="childList")record.addedNodes.forEach(node=>{markLegendary(node);scanAdded(node);});
      else if(record.type==="attributes"&&record.target instanceof Element){
        if(record.attributeName==="data-screen")screenTransition(record.target.closest("#tbRpg .tb-v2")||record.target);
        else markLegendary(record.target);
      }
    }
  });
  function start(){
    scan();
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["data-screen","data-rarity","class"]});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
  if(window.matchMedia&&window.matchMedia("(hover:hover) and (pointer:fine)").matches){
    document.addEventListener("pointermove",event=>{
      const card=event.target&&event.target.closest&&event.target.closest("#tbRpg .tb-v2 .new-hand-row .v2-card,#tbRpg .tb-v2 .card-reward-grid .v2-card");
      if(!card)return;
      const rect=card.getBoundingClientRect();
      if(!rect.width||!rect.height)return;
      const x=(event.clientX-rect.left)/rect.width-.5;
      const y=(event.clientY-rect.top)/rect.height-.5;
      card.style.setProperty("--tbvp-tilt-y",(x*7).toFixed(2)+"deg");
      card.style.setProperty("--tbvp-tilt-x",(-y*7).toFixed(2)+"deg");
    },{passive:true});
    document.addEventListener("pointerout",event=>{
      const card=event.target&&event.target.closest&&event.target.closest("#tbRpg .tb-v2 .new-hand-row .v2-card,#tbRpg .tb-v2 .card-reward-grid .v2-card");
      if(card&&!card.contains(event.relatedTarget)){card.style.removeProperty("--tbvp-tilt-x");card.style.removeProperty("--tbvp-tilt-y");}
    },{passive:true});
  }
})();