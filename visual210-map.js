/* Read-only presentation of already rendered map state, never game state. */
(function(){
"use strict";
if(window.__tb210MapVisualInstalled)return;window.__tb210MapVisualInstalled=true;
const reduce=window.matchMedia("(prefers-reduced-motion: reduce)"),svgNS="http://www.w3.org/2000/svg";
let lastMap=null,lastGraph=null,pending=false;
const make=(cls)=>{const d=document.createElement("div");d.className=cls;d.setAttribute("aria-hidden","true");return d;};
function home(scene){
 if(!scene||scene.querySelector(":scope > .tb210-home-layer"))return;
 const layer=make("tb210-home-layer"),light=document.createElement("img");light.className="tb210-window-light";light.src="./assets/ui/visual210/map/tower-lanterns.svg";light.alt="";light.setAttribute("aria-hidden","true");
 layer.append(make("tb210-cloud is-far"),light,make("tb210-cloud is-near"));scene.prepend(layer);
}
function sparks(graph){
 const svg=graph.querySelector(":scope > svg");if(!svg)return;
 svg.querySelector(".tb210-route-sparks")?.remove();if(reduce.matches||document.hidden)return;
 const paths=Array.from(svg.querySelectorAll("path.tb-atlas-road-core.is-live")).slice(0,6);
 if(!paths.length)return;
 const g=document.createElementNS(svgNS,"g");g.setAttribute("class","tb210-route-sparks");g.setAttribute("aria-hidden","true");
 const routeColors={swift:"#b6fff0",standard:"#fff0b2",danger:"#ffb3a0",boss:"#ffc28d"};
 paths.forEach((p,i)=>{
   const d=p.getAttribute("d");if(!d)return;
   const route=Object.keys(routeColors).find(k=>p.classList.contains("is-route-"+k))||"standard";
   const c=document.createElementNS(svgNS,"circle");c.setAttribute("r",route==="danger"?"3.5":"2.8");c.setAttribute("fill",routeColors[route]);c.setAttribute("color",routeColors[route]);
   const m=document.createElementNS(svgNS,"animateMotion");m.setAttribute("path",d);m.setAttribute("dur",route==="danger"?"1.7s":route==="swift"?"3.2s":"2.6s");m.setAttribute("begin",(-i*.35)+"s");m.setAttribute("repeatCount","indefinite");c.appendChild(m);g.appendChild(c);
 });svg.appendChild(g);
}
function expedition(graph){
 if(!graph||graph===lastGraph)return;
 lastGraph=graph;
 const book=graph.closest(".tb-expedition-book"),floor=Number(book?.querySelector(".tb-expedition-floor-badge b")?.textContent)||0;
 const fog=graph.querySelector(".tb-expedition-fog"),top=parseFloat(fog?.style.top),nodes=new Set(Array.from(graph.querySelectorAll("[data-expedition-node]"),n=>n.dataset.expeditionNode));
 const layer=make("tb210-map-layer");layer.append(make("tb210-cloud is-far"),make("tb210-light"),make("tb210-cloud is-near"));graph.appendChild(layer);
 if(floor&&lastMap&&lastMap.floor!==floor)graph.setAttribute("data-tb210-floor-enter","");
 if(lastMap&&lastMap.floor===floor&&Number.isFinite(top)&&Number.isFinite(lastMap.top)&&top>lastMap.top){
  graph.style.setProperty("--tb210-fog-scale",String(Math.min(5,(100-lastMap.top)/Math.max(1,100-top))));
  graph.setAttribute("data-tb210-reveal","");
 }
 if(lastMap&&lastMap.floor===floor)for(const node of graph.querySelectorAll("[data-expedition-node]"))if(!lastMap.nodes.has(node.dataset.expeditionNode))node.setAttribute("data-tb210-revealed","");
 lastMap={floor,top,nodes};sparks(graph);
}
function scan(){
 pending=false;
 if(document.querySelector('#tbRpg .tb-v2[data-screen="characters"]')){lastMap=null;lastGraph=null;}
 home(document.querySelector('#tbRpg .tb-v2[data-screen="map"] .tb-home-scene'));
 expedition(document.querySelector('.tb-expedition-overlay .tb-expedition-graph'));
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(scan);}}
const observer=new MutationObserver(records=>{
 for(const r of records){for(const n of r.addedNodes)if(n.nodeType===1&&(n.matches?.(".tb-expedition-overlay,.tb-expedition-graph,.tb-home-scene,.tb-v2")||n.querySelector?.(".tb-expedition-graph,.tb-home-scene,.tb-v2"))){schedule();return;}}
});
function start(){observer.observe(document.body,{childList:true,subtree:true});scan();}
if(document.body)start();else document.addEventListener("DOMContentLoaded",start,{once:true});
function motionChanged(){const g=document.querySelector(".tb-expedition-overlay .tb-expedition-graph");if(g)sparks(g);}
if(reduce.addEventListener)reduce.addEventListener("change",motionChanged);else reduce.addListener(motionChanged);
document.addEventListener("visibilitychange",motionChanged);
})();
