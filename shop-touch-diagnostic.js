/* Local-only display for debugging real Safari taps. Opt-in via ?shopdiag=1. */
(function(){
 "use strict";
 // Register this early, before document-level handlers. Never creates a click.
 // UI installs its bound handler after initialization; no action before that.
 let activateShopClick=null,recentTouch=null;
 const shopButton=e=>e.target?.closest?.(".tb-shop-overlay button");
 window.TowerboundShopInputBridge=Object.freeze({
  bind(handler){if(!activateShopClick&&typeof handler==="function")activateShopClick=handler;}
 });
 window.addEventListener("pointerdown",event=>{
  if(!event.isTrusted)return;
  if(event.pointerType!=="touch"){recentTouch=null;return;}
  if(event.isPrimary===false){if(recentTouch)recentTouch.cancelled=true;return;}
  const control=shopButton(event);
  recentTouch=control?{id:event.pointerId,control,x:event.clientX,y:event.clientY,cancelled:false,ended:0}:null;
 },{capture:true,passive:true});
 window.addEventListener("pointermove",event=>{
  const g=recentTouch;if(g&&event.isTrusted&&g.id===event.pointerId&&Math.hypot(event.clientX-g.x,event.clientY-g.y)>12)g.cancelled=true;
 },{capture:true,passive:true});
 for(const type of ["pointerup","pointercancel"])window.addEventListener(type,event=>{
  const g=recentTouch;if(!g||!event.isTrusted||g.id!==event.pointerId)return;
  g.cancelled=g.cancelled||type==="pointercancel"||Math.hypot(event.clientX-g.x,event.clientY-g.y)>12;
  g.endX=event.clientX;g.endY=event.clientY;g.ended=Date.now();
 },{capture:true,passive:true});
 const bindEarlyClick=()=>window.addEventListener("click",event=>{
  if(!event.isTrusted||!activateShopClick)return;
  const g=recentTouch,near=!!(g&&g.ended&&Date.now()-g.ended<700&&Math.hypot(event.clientX-g.endX,event.clientY-g.endY)<32);
  const button=shopButton(event),invalid=near&&!!button&&(g.cancelled||g.control!==button);
  activateShopClick(event,near,invalid);
 },{capture:true,passive:false});
 if(new URLSearchParams(location.search).get("shopdiag")!=="1"){bindEarlyClick();return;}
 let panel=null, lines=[], traces=[], lastTap=null, lastEventTime=0, scheduled=false, runtime="not loaded";
 const clean=x=>String(x||"").replace(/[^a-zA-Z0-9_ .:=-]/g,"?").slice(0,120);
 window.TowerboundShopDiag=Object.freeze({mark(value){runtime=clean(value);schedule();},trace(value){traces.push(clean(value));if(traces.length>12)traces.shift();schedule();}});
 const selector=".tb-shop-overlay", safeData=["data-shop-currency","data-shop-tab","data-shop-buy","data-shop-close"];
 function label(el){
  if(!(el instanceof Element))return String(el?.nodeName||"none").slice(0,20);
  const control=el.closest("button,summary");
  for(const node of [control,el])if(node)for(const attr of safeData)if(node.hasAttribute(attr)){
   const value=node.getAttribute(attr);return attr.slice(5)+(value&&/^[a-z0-9_-]{1,48}$/i.test(value)?":"+value:"");
  }
  const id=el.id&&/^(tbRpg|socPanel|tbGlobalBottomNav|tbProgressionOverlay|tb[A-Z][a-zA-Z]+|lira[A-Z][a-zA-Z]+)$/.test(el.id)?("#"+el.id):"";
  const classes=Array.from(el.classList).filter(x=>/^(tb-|lira-|soc-|rpg-)[a-z0-9_-]{1,60}$/i.test(x)).slice(0,2).map(x=>"."+x).join("");
  return el.tagName.toLowerCase()+id+classes;
 }
 function hits(x,y){
  if(!Number.isFinite(x)||!Number.isFinite(y))return "-";
  try{return document.elementsFromPoint(x,y).filter(e=>e!==panel).slice(0,4).map(label).join(" > ");}catch(_){return "-";}
 }
 function probe(overlay,query){
  const node=overlay?.querySelector(query);if(!node)return "-";
  const r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  if(r.width===0||r.height===0||x<0||y<0||x>innerWidth||y>innerHeight)return "offscreen";
  const hit=document.elementFromPoint(x,y),style=getComputedStyle(node);
  return (node.contains(hit)?"OK":"BLOCKED:"+label(hit))+" pe="+style.pointerEvents+(node.disabled?" disabled":"");
 }
 function scriptVersion(){
  return (Array.from(document.scripts).find(s=>/rpg-rework-ui\.js/.test(s.src))?.src.match(/[?&]v=([0-9]+)/)||[])[1]||"?";
 }
 function paint(){
  scheduled=false;
  const overlay=document.querySelector(selector);
  if(!overlay){panel?.remove();return;}
  if(!panel){panel=document.createElement("pre");panel.setAttribute("aria-hidden","true");panel.style.cssText="position:fixed;left:2px;right:2px;bottom:2px;max-height:58vh;margin:0;padding:6px;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.2;font:11px/1.2 monospace;color:#d9ffd9;background:#071108ee;border:1px solid #8bc68b;z-index:2147483647;pointer-events:none!important;touch-action:none;";document.body.appendChild(panel);}
  if(!panel.isConnected)document.body.appendChild(panel);
  const ovStyle=getComputedStyle(overlay),root=document.getElementById("tbRpg"),active=overlay.querySelector(".tb-shop-cat.is-active");
  const vv=window.visualViewport;
  const summary=[
   "SHOP DIAG | URL v"+scriptVersion()+" | runtime "+runtime+" | SW "+(navigator.serviceWorker?.controller?"yes":"no")+" | pointer "+("PointerEvent" in window?"yes":"no"),
   "viewport "+innerWidth+"x"+innerHeight+(vv?" visual "+Math.round(vv.width)+"x"+Math.round(vv.height)+" scale="+vv.scale:""),
   "overlay z="+ovStyle.zIndex+" pe="+ovStyle.pointerEvents+" | root pe="+(root?getComputedStyle(root).pointerEvents:"-")+" | active "+label(active),
   "VIP "+probe(overlay,'[data-shop-currency="diamond"]')+" | X "+probe(overlay,"[data-shop-close]"),
   "TAB "+probe(overlay,'[data-shop-tab="xp"]')+" | BUY "+probe(overlay,"[data-shop-buy]:not(:disabled)"),
   lastTap?"hit: "+lastTap:"Tap VIP or an enabled category. No purchase needed."
  ];
  panel.textContent=summary.concat(lines.slice(-5),traces.slice(-9)).join("\n");
 }
 function schedule(){
  if(scheduled)return;scheduled=true;requestAnimationFrame(paint);
 }
 function record(e){
  const overlay=document.querySelector(selector);if(!overlay||!e.isTrusted)return;
  const t=e.changedTouches?.[0]||e,x=t.clientX,y=t.clientY;
  if(Date.now()-lastEventTime>1200||e.type==="pointerdown"){lines=[];traces=[];}lastEventTime=Date.now();
  const desc=e.type+(e.pointerType?"/"+e.pointerType:"")+" "+label(e.target);
  lines.push(desc);
  if(e.type==="pointerdown"||e.type==="touchstart"||e.type==="click")lastTap=hits(x,y);
  setTimeout(()=>{const i=lines.lastIndexOf(desc);if(i!==-1)lines[i]=desc+" "+(e.defaultPrevented?"prevented":"ok")+(e.cancelBubble?" stopped":"");schedule();},0);
 }
 for(const type of ["pointerdown","pointerup","pointercancel","touchstart","touchend","touchcancel","click"])window.addEventListener(type,record,{capture:true,passive:true});
 bindEarlyClick();
 function init(){
  const observer=new MutationObserver(records=>{if(records.some(r=>r.target!==panel&&!panel?.contains(r.target)))schedule();});
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class","hidden","aria-selected","disabled"]});
  schedule();
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
