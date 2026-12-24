/* Visual-only chapter cinema. Read current rendered floor and actual mounted offer.
   No state access, no new route, no command interception or full-screen layer. */
(function(){
"use strict";
if(window.__tb210ChapterCinema)return;window.__tb210ChapterCinema=true;
let app=null,appObserver=null,pending=false,lastScreen="",lastChapter=0,chapterIntroFloor=0,pendingGate=0;
const seen=new WeakSet(),ROMAN=["","I","II","III","IV","V"];
const q=(s,r=document)=>r?.querySelector(s);
const chapterFor=floor=>Number.isFinite(floor)&&floor>=1&&floor<=250?Math.ceil(floor/50):0;
function decor(cls,parent){let node=q(":scope > ."+cls,parent);if(node)return node;node=document.createElement("i");node.className=cls;node.setAttribute("aria-hidden","true");parent.append(node);return node;}
function home(host){const scene=q(".tb-home-scene",host),floor=Number(q(".tb-home-floor-card strong",scene)?.textContent),chapter=chapterFor(floor);if(!scene||!chapter)return;
 const tower=decor("tb210-cinema-silhouette",scene);tower.dataset.tb210CinemaChapter=String(chapter);
 decor("tb210-cinema-lightning",scene);
 const plate=q(".tb-home-floor-card",scene);if(plate)decor("tb210-cinema-reflection",plate);
}
function map(overlay){
 if(!overlay||seen.has(overlay))return;
 const graph=q(".tb-expedition-graph",overlay),heading=q(".tb-expedition-heading",overlay),title=q("h2",heading),floor=Number(q(".tb-expedition-floor-badge b",overlay)?.textContent),chapter=chapterFor(floor);
 if(!graph||!heading||!title||!chapter||graph.dataset.biome!=="chapter-"+chapter)return;
 seen.add(overlay);heading.dataset.tb210CinemaChapter=String(chapter);title.dataset.tb210CinemaRoman=ROMAN[chapter];
 if(lastChapter!==chapter){chapterIntroFloor=floor;lastChapter=chapter;}
 // The native route renderer can replace the overlay during the first floor.
 // Retain its real chapter-entry marker for that floor, not a detached node.
 if(chapterIntroFloor===floor)heading.dataset.tb210CinemaChapterEnter="";
 else chapterIntroFloor=0;
 const plate=q(".tb-expedition-floor-badge",overlay);if(plate)decor("tb210-cinema-reflection",plate);
 if(pendingGate&&Date.now()-pendingGate<1800){overlay.dataset.tb210CinemaGate="";decor("tb210-cinema-dust",graph);pendingGate=0;}
}
function event(overlay){
 if(!overlay||seen.has(overlay))return;seen.add(overlay);
 const art=q(".tb-map-event-art",overlay);if(overlay.dataset.eventType&&art)decor("tb210-cinema-scroll",art);
 if((overlay.dataset.expeditionNodeType==="treasure"&&overlay.dataset.expeditionNodeState==="offer")||overlay.dataset.eventType==="chest")overlay.dataset.tb210CinemaEntry="treasure";
}
function rest(overlay){
 if(!overlay||seen.has(overlay))return;seen.add(overlay);
 if(q(".tb-camp-modal[aria-label='Привал']",overlay))overlay.dataset.tb210CinemaEntry="rest";
}
function scan(){
 pending=false;const host=q("#tbRpg .tb-v2"),screen=host?.dataset.screen||"";
 if(screen==="characters"){lastChapter=0;chapterIntroFloor=0;pendingGate=0;}
 if(screen==="battle"&&lastScreen!=="battle"&&host)host.dataset.tb210CinemaEntry="battle";
 if(screen==="map")home(host);
 lastScreen=screen;
 map(q(".tb-expedition-overlay"));event(q(".tb-map-event-overlay"));rest(q(".tb-rest-node-overlay"));
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(scan);}}
function attach(){const next=q("#tbRpg");if(next===app)return;appObserver?.disconnect();app=next;if(app){appObserver=new MutationObserver(rs=>{for(const r of rs)for(const n of r.addedNodes)if(n.nodeType===1&&(n.matches?.(".tb-v2,.tb-home-scene")||n.querySelector?.(".tb-v2,.tb-home-scene"))){schedule();return;}});appObserver.observe(app,{childList:true,subtree:true});}}
function start(){
 attach();
 document.addEventListener("click",e=>{const b=e.target?.closest?.(".tb-home-start-button[data-action='start'],.tb-tower-floor-node[data-stage]");if(b&&!b.disabled)pendingGate=Date.now();},true);
 const rootObserver=new MutationObserver(rs=>{for(const r of rs)for(const n of [...r.addedNodes,...r.removedNodes])if(n.nodeType===1&&(n.id==="tbRpg"||n.matches?.(".tb-expedition-overlay,.tb-map-event-overlay,.tb-rest-node-overlay"))){attach();
  // Child-list delivery happens after the native action has rendered. Read
  // the actual overlay now, rather than waiting on a compositor RAF that
  // Safari can defer while opening the fixed expedition surface.
  scan();return;}});
 rootObserver.observe(document.body,{childList:true});scan();
}
if(document.body)start();else document.addEventListener("DOMContentLoaded",start,{once:true});
})();
