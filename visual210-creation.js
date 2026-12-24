/* Visual210 / 11–20. DOM decoration only, no route/save hooks. */
(()=>{'use strict';
 if(window.__tbVisual210Creation)return;window.__tbVisual210Creation=true;
 const IDS=['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman'];
 const path='./assets/ui/visual210/creation/';
 const root=()=>document.getElementById('tbRpg');
 const reduce=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
 const node=(tag,cls)=>{const el=document.createElement(tag);el.className=cls;el.setAttribute('aria-hidden','true');return el};
 const attr=(el,n,value)=>{if(el?.getAttribute(n)!==value)el?.setAttribute(n,value)};
 const decorateBoot=(host)=>{
  // Recognize the genuine startup placeholder only; errors and retry remain untouched.
  const boot=host.firstElementChild;if(!boot||boot.classList.contains('tb-v2')||!boot.textContent.includes('ЗАГРУЗКА БАШНИ'))return;
  if(boot.classList.contains('tbv210-boot'))return;
  boot.classList.add('tbv210-boot');
  const copy=boot.firstElementChild;if(!copy)return;
  copy.classList.add('tbv210-boot-copy');
  const logo=node('img','tbv210-boot-logo');logo.src='./assets/ui/hero-select/title_logo.png';logo.alt='';
  const seal=node('span','tbv210-seal');seal.append(node('i','tbv210-seal-rune'));copy.prepend(logo,seal);
  attr(boot,'role','status');attr(boot,'aria-live','polite');
 };
 const artClass=(image)=>{
  const src=String(image?.getAttribute('src')||'').toLowerCase();
  return IDS.find(id=>new RegExp('(?:/|[-_])'+id+'(?:/|[-_.])').test(src))||'';
 };
 let previousCreation=null,previousRoster=null,frame=0,pendingGate=null,gateTimer=0,gate=null;
 const removeGate=()=>{clearTimeout(gateTimer);gateTimer=0;gate?.remove();gate=null};
 const showGate=()=>{
  if(reduce())return;removeGate();
  gate=node('div','tbv210-gate');
  const left=node('span','tbv210-gate-left'),right=node('span','tbv210-gate-right'),line=node('span','tbv210-gate-seam');
  gate.append(left,right,line);document.body.append(gate);
  gateTimer=setTimeout(removeGate,620);
 };
 function stageFX(stage,id,mode){
  if(!stage||!IDS.includes(id))return;
  attr(stage,'data-tbv210-class',id);
  if(mode)attr(stage,'data-tbv210-reveal',mode);
  if(!stage.querySelector('.tbv210-stage-fx')){
   const fx=node('div','tbv210-stage-fx'),halo=node('span','tbv210-stage-halo'),floor=node('span','tbv210-stage-floor'),particles=node('div','tbv210-stage-particles');
   fx.append(halo,floor,particles);
   // 8 bounded decorative motes. Positions are fixed; no canvas, game RNG or timers.
   for(let i=0;i<8;i++){const p=node('i','tbv210-mote');p.style.setProperty('--mote-x',(13+(i*29)%78)+'%');p.style.setProperty('--mote-y',(24+(i*17)%59)+'%');p.style.setProperty('--mote-d',(i*-0.38)+'s');p.style.setProperty('--mote-rise',(-16-(i%3)*17)+'px');particles.append(p)}
   stage.prepend(fx);
  }
 }
 const useCrest=(img,id)=>{
  if(!img||!IDS.includes(id))return;
  attr(img,'data-tbv210-crest',id);const src=path+'crest-'+id+'.webp';
  if(img.getAttribute('src')!==src)img.setAttribute('src',src);
 };
 function decorate(){
  frame=0;const host=root();if(!host)return;
  decorateBoot(host);
  const creation=host.querySelector('.tb-forge-dialog');
  if(creation){
   const selected=creation.querySelector('[data-class][aria-pressed="true"],[data-class].is-active');
   const id=selected?.dataset.class,gender=creation.querySelector('[data-creation-gender][aria-pressed="true"]')?.dataset.creationGender||'male';
   if(IDS.includes(id)&&creation.querySelector('.tb-forge-hero')){
    const key=id+':'+gender,signature=previousCreation?.key;
    let mode='';
    if(signature!==key){mode=previousCreation?.id===id?'gender':'hero';previousCreation={id,key}}
    attr(creation,'data-tbv210-class',id);
    stageFX(creation.querySelector('.tb-forge-stage'),id,mode);
    for(const button of creation.querySelectorAll('[data-class]'))useCrest(button.querySelector('.tb-forge-class-icon'),button.dataset.class);
    useCrest(creation.querySelector('.tb-forge-info h3 img'),id);
   }
  }else previousCreation=null;
  const screen=host.querySelector('.tb-v2')?.dataset.screen;
  const roster=screen==='characters'?host.querySelector('.tb-character-select-shell'):null;
  if(roster){
   const hero=roster.querySelector('.tb-selected-hero-art > img'),stage=hero?.parentElement,id=artClass(hero),signature=hero?.getAttribute('src')||'';
   if(IDS.includes(id)&&stage){stageFX(stage,id,signature!==previousRoster?'hero':'');previousRoster=signature}
   else previousRoster=null;
   // Every empty button retains the original plus text/aria-label and real action.
   for(const empty of roster.querySelectorAll('.tb-hero-slot-empty'))attr(empty,'data-tbv210-empty','1');
  }else previousRoster=null;
  if(pendingGate){
   if(Date.now()>pendingGate.until)pendingGate=null;
   else if(screen==='map'&&!roster){pendingGate=null;showGate();}
   else if(screen&&screen!=='characters'){pendingGate=null;}
  }
 }
 const queue=()=>{if(!frame)frame=requestAnimationFrame(decorate)};
 let installed=false,rootWatcher=null;
 function init(){
  if(installed)return;
  const host=root();if(!host){
   if(!rootWatcher&&document.body){rootWatcher=new MutationObserver(init);rootWatcher.observe(document.body,{childList:true,subtree:true});}
   return;
  }
  installed=true;rootWatcher?.disconnect();rootWatcher=null;
  // The old timed splash lives at body level above #tbRpg and would cover
  // the actual loading cinematic. Once this real renderer owns startup,
  // retire only that redundant visual overlay for this document.
  document.documentElement.classList.add('tbv210-creation-ready');
  new MutationObserver(queue).observe(host,{childList:true,subtree:true,attributes:true,attributeFilter:['data-screen','src','aria-pressed']});
  // The real play handler is left untouched. Animate only after actual roster→map.
  host.addEventListener('click',e=>{
   const target=e.target instanceof Element?e.target.closest('.tb-character-select-shell .tb-enter-tower[data-action="play"]'):null;
   if(!target||target.disabled||!host.querySelector('.tb-v2[data-screen="characters"]'))return;
   pendingGate={until:Date.now()+2500};queue();
  },{capture:true,passive:true});
  decorate();
 }
 if(document.readyState==='loading'&&!document.body)document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
