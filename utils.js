/* Shared, dependency-free browser helpers used by Towerbound runtime modules. */
(()=>{'use strict';
 if(window.TBUtils)return;
 const HTML_ESCAPE=Object.freeze({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'});
 const $=(selector,scope=document)=>scope?.querySelector?.(selector)||null;
 const $$=(selector,scope=document)=>Array.from(scope?.querySelectorAll?.(selector)||[]);
 const esc=value=>String(value??'').replace(/[&<>"']/g,character=>HTML_ESCAPE[character]);
 const clamp=(value,min,max)=>{
  const low=Number(min),high=Number(max),number=Number(value);
  if(!Number.isFinite(low)||!Number.isFinite(high))return 0;
  return Math.max(low,Math.min(high,Number.isFinite(number)?number:low));
 };
 const timers=new WeakMap();
 function notify(message,options={}){
  const {target=null,container=document.body,id='tbUtilsToast',className='tb-utils-toast',visibleClass='show',duration=2600,delegate=true}=options;
  const text=String(message??'');
  if(delegate&&!target){
   if(typeof window.TowerboundRPG?.toast==='function'){window.TowerboundRPG.toast(text);return null;}
   if(typeof window.TowerboundToast==='function'){window.TowerboundToast(text);return null;}
  }
  let node=typeof target==='string'?$(target):target;
  if(!node&&id)node=document.getElementById(id);
  if(!node){
   node=document.createElement('div');
   if(id)node.id=id;
   node.className=className;
   node.setAttribute('role','status');
   node.setAttribute('aria-live','polite');
   (container||document.body).append(node);
  }
  node.textContent=text;
  if(visibleClass)node.classList.add(visibleClass);
  const previous=timers.get(node);if(previous)clearTimeout(previous);
  const ms=Number(duration);
  if(Number.isFinite(ms)&&ms>0){const timer=setTimeout(()=>node.classList.remove(visibleClass),ms);timers.set(node,timer);}
  return node;
 }
 window.TBUtils=Object.freeze({$, $$, esc, clamp, notify});
})();