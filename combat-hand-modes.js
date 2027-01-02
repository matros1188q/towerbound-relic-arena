/* Local-only display preference. Card identity, costs and resolution stay in the combat engine. */
(function(w){
'use strict';
const doc=w.document,KEY='tb-combat-hand-mode-v1',SELECTOR='.tb-redesign-combat',BUTTON='[data-action="hand-mode-toggle"]';
let list=false;try{list=w.localStorage.getItem(KEY)==='list';}catch(_){}
const en=()=>w.TowerboundLocale?.getLanguage()==='en';
const tx=(ru,eng)=>en()?eng:ru;
const icon=()=>'<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(list?'<path d="M3 5h5v14H3zM10 5h4v14h-4zM16 5h5v14h-5z"/>':'<path d="M8 5h12M8 12h12M8 19h12"/><circle cx="4" cy="5" r=".8"/><circle cx="4" cy="12" r=".8"/><circle cx="4" cy="19" r=".8"/>')+'</svg>';
const actionLabel=()=>list?tx('Карты в ряд','Card row'):tx('Карты списком','Card list');
const gestureLabel=()=>tx('Прокрутка по списку; нажми для применения. Потяни за изображение для выбора цели. Удержание — описание.','Scroll the list; tap to play. Drag the illustration to target. Hold for details.');
const toggleMarkup=()=>'<button type="button" class="tb-redesign-hand-toggle" data-action="hand-mode-toggle" aria-pressed="'+String(list)+'" aria-label="'+tx('Карты списком','Card list')+'" title="'+actionLabel()+'" aria-keyshortcuts="L">'+icon()+'</button>';
function dedupeCard(card){
 // Pure powers can use the authored rule as their live preview. In list
 // mode only, avoid repeating an identical rule or exact already-shown
 // whole status token. Distinct previews, conditions and compound badges stay.
 const live=card.querySelector('.tb-card-live-effect')?.textContent||'',rule=card.querySelector('.tb-hand-list-rule');
 if(rule)rule.hidden=!!(list&&live&&rule.textContent===live);
 const tokens=new Set([live,rule&&!rule.hidden?rule.textContent:''].flatMap(text=>text.split(' · ')).filter(Boolean));
 for(const badge of card.querySelectorAll('.tb-card-live-cost'))badge.hidden=!!(list&&badge.textContent&&tokens.has(badge.textContent));
}
function mount(arena,reset=false){
 if(!arena?.matches?.(SELECTOR))return;
 arena.classList.toggle('tb-hand-list-mode',list);
 const button=arena.querySelector(BUTTON),hand=arena.querySelector('#cardHand');
 if(button){button.setAttribute('aria-pressed',String(list));button.setAttribute('aria-label',tx('Карты списком','Card list'));button.title=actionLabel();button.innerHTML=icon();}
 if(!hand)return;
 for(const card of hand.querySelectorAll(':scope>[data-card-play]')){
  // The actual card button and accessibility description are preserved.
  const label=card.dataset.tbHandRowLabel??card.getAttribute('aria-label')??'';
  card.dataset.tbHandRowLabel=label;
  card.setAttribute('aria-label',list?label.replace(/\. Свайп вверх или касание — применить\. Удержание — описание\.$/,'')+'. '+gestureLabel():label);
  const art=card.querySelector('.card-img-wrapper');
  if(art){if(list)art.title=tx('Потяни изображение к цели','Drag illustration to target');else art.removeAttribute('title');}
  dedupeCard(card);
 }
 // LocaleFlow translates the actual DOM immediately after battle mount.
 // Recheck exact rendered tokens once, after that synchronous translation.
 if(list)w.requestAnimationFrame(()=>{if(arena.isConnected&&arena.classList.contains("tb-hand-list-mode"))for(const card of hand.querySelectorAll(":scope>[data-card-play]"))dedupeCard(card);});
 if(reset){hand.scrollTop=0;hand.scrollLeft=0;}
}
function toggle(arena){
 if(!arena?.matches?.(SELECTOR)||!arena.querySelector(BUTTON)||doc.querySelector('#tbCardChoice,.tb-card-inspect-overlay'))return false;
 list=!list;try{w.localStorage.setItem(KEY,list?'list':'row');}catch(_){}
 mount(arena,true);return true;
}
doc.addEventListener('click',event=>{
 const button=event.target?.closest?.(BUTTON),arena=button?.closest(SELECTOR);
 if(!arena||button.disabled)return;
 event.preventDefault();event.stopImmediatePropagation();
 if(event.isTrusted)toggle(arena);
},true);
doc.addEventListener('keydown',event=>{
 if(event.repeat||event.ctrlKey||event.metaKey||event.altKey||event.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;
 const button=event.target?.closest?.(BUTTON),arena=button?.closest(SELECTOR)||doc.querySelector(SELECTOR);
 if(!arena||!arena.querySelector(BUTTON))return;
 if(button&&event.key==='Tab'){event.stopImmediatePropagation();return;}
 if(button&&['Enter',' '].includes(event.key)||event.key.toLowerCase()==='l'){
  event.preventDefault();event.stopImmediatePropagation();if(event.isTrusted&&toggle(arena))arena.querySelector(BUTTON)?.focus({preventScroll:true});
 }
},true);
function clearDock(overlay){
 const lead=overlay._tbOriginalLead;if(lead){lead.node.nodeValue=lead.value;delete overlay._tbOriginalLead;}
 delete overlay.dataset.tbHandDocked;delete overlay.dataset.tbHandPlacement;
 for(const p of ['x','y','w','h'])overlay.style.removeProperty('--tb-inspect-'+p);
}
function place(overlay,x,y,width,height){
 overlay.dataset.tbHandDocked='';
 overlay.style.setProperty('--tb-inspect-x',Math.max(3,x)+'px');
 overlay.style.setProperty('--tb-inspect-y',Math.max(3,y)+'px');
 overlay.style.setProperty('--tb-inspect-w',Math.min(width,w.innerWidth-x-3)+'px');
 overlay.style.setProperty('--tb-inspect-h',Math.min(height,w.innerHeight-y-3)+'px');
}
const desktopAlphaBounds=new Map();
function fittedActorRect(e){
 const r=e.getBoundingClientRect();
 if(e.tagName!=='IMG'||!e.complete||!e.naturalWidth||!e.naturalHeight||!r.width||!r.height)return r;
 const css=w.getComputedStyle(e),fit=css.objectFit;
 if(!['contain','scale-down','fill','none'].includes(fit))return r;
 // Only axis-aligned DOM boxes admit this conservative content projection.
 if(css.rotate&&css.rotate!=='none'&&css.rotate!=='0deg')return r;
 if(css.transform!=='none'){try{const m=new DOMMatrixReadOnly(css.transform);if(!m.is2D||Math.abs(m.b)>.001||Math.abs(m.c)>.001)return r;}catch(_){return r;}}
 const position=css.objectPosition.split(/\s+/);
 if(position.length!==2||!position.every(v=>/^-?(?:\d+|\d*\.\d+)%$/.test(v)))return r;
 let fw=r.width,fh=r.height;
 if(fit!=='fill'){let ratio=fit==='none'?1:Math.min(r.width/e.naturalWidth,r.height/e.naturalHeight);if(fit==='scale-down')ratio=Math.min(1,ratio);fw=e.naturalWidth*ratio;fh=e.naturalHeight*ratio;}
 const x=r.left+(r.width-fw)*parseFloat(position[0])/100,y=r.top+(r.height-fh)*parseFloat(position[1])/100;
 let alpha=desktopAlphaBounds.get(e.currentSrc);
 if(!alpha){try{
  const c=doc.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(e,0,0,128,128);
  const a=ctx.getImageData(0,0,128,128).data;let l=128,t=128,rr=0,b=0;
  for(let j=0;j<128;j++)for(let i=0;i<128;i++)if(a[(j*128+i)*4+3]>8){l=Math.min(l,i);t=Math.min(t,j);rr=Math.max(rr,i+1);b=Math.max(b,j+1);}
  alpha=l<rr&&t<b?[Math.max(0,l-2)/128,Math.max(0,t-2)/128,Math.min(128,rr+2)/128,Math.min(128,b+2)/128]:[0,0,1,1];
 }catch(_){alpha=[0,0,1,1];}
  if(desktopAlphaBounds.size>=48)desktopAlphaBounds.clear();desktopAlphaBounds.set(e.currentSrc,alpha);
 }
 return {left:Math.max(r.left,x+fw*alpha[0]),right:Math.min(r.right,x+fw*alpha[2]),top:Math.max(r.top,y+fh*alpha[1]),bottom:Math.min(r.bottom,y+fh*alpha[3]),width:fw*(alpha[2]-alpha[0]),height:fh*(alpha[3]-alpha[1])};
}
function desktopInspector(overlay){
 const arena=doc.querySelector('.tb-perspective-pve'),hand=arena?.querySelector('#cardHand'),field=arena?.querySelector('.new-battle-middle'),modal=overlay.querySelector('.tb-card-inspect-modal');
 if(!arena||!hand||!field||!modal||!w.matchMedia('(min-width:900px) and (hover:hover) and (pointer:fine)').matches)return false;
 const f=field.getBoundingClientRect(),h=hand.getBoundingClientRect();
 const occupied=[...field.querySelectorAll('.new-enemy-img,.new-enemy-hp-bar,.new-enemy-hp-text,.new-enemy-intent,.new-enemy-statuses,.tb-perspective-enemy-plate,.tb-boss-break-meter,.tb-reference-target-detail,[data-arena-object],.new-hero-stage-img,.tb-reference-familiar')].map(e=>fittedActorRect(e)).filter(b=>b.width>1&&b.height>1&&b.right>f.left&&b.left<f.right&&b.bottom>f.top&&b.top<f.bottom);
 const intersects=(a,b)=>a.x<b.right+6&&a.x+a.width>b.left-6&&a.y<b.bottom+6&&a.y+a.height>b.top-6;
 let slot=null;
 if(f.width>=620&&f.height>=200){
  for(const height of [...new Set([Math.min(460,Math.floor(f.height-12)),Math.min(360,Math.floor(f.height-12)),Math.min(280,Math.floor(f.height-12))])]){
   if(slot)break;
   for(const width of [380,340,300]){
    if(slot)break;
    // Search near the middle of the stage, keeping actor silhouettes,
    // health plates, intentions and interactive arena objects unobscured.
    const options=[];
    for(let y=Math.ceil(f.top+6);y+height<=f.bottom-5;y+=12)for(let x=Math.ceil(f.left+6);x+width<=f.right-5;x+=12){
     const a={x,y,width,height};
     if(!occupied.some(b=>intersects(a,b)))options.push(a);
    }
    options.sort((a,b)=>Math.abs(a.x+a.width/2-(f.left+f.width*.46))-Math.abs(b.x+b.width/2-(f.left+f.width*.46))||a.y-b.y);
    if(options.length)slot=options[0];
   }
  }
 }
 if(slot){place(overlay,slot.x,slot.y,slot.width,slot.height);overlay.dataset.tbHandPlacement='desktop-field';}
 else if(h.width>=260&&h.height>=64){const width=Math.min(740,h.width);place(overlay,h.left+(h.width-width)/2,h.top,width,h.height);overlay.dataset.tbHandPlacement='desktop-hand';}
 else return false;
 // The persistent inspector is still an input-blocking modal. Its close
 // button is keyboard reachable, and focus returns only to the same live card.
 const close=modal.querySelector('[data-card-inspect-close]');
 if(close)modal.prepend(close);
 if(close&&!overlay.hasAttribute('data-card-peek')&&!overlay._tbDesktopFocus){
  const origin=doc.activeElement?.closest?.('#cardHand [data-card-play]');
  overlay._tbDesktopFocus=true;close.focus({preventScroll:true});
  overlay.addEventListener('keydown',event=>{
   if(!overlay.dataset.tbHandPlacement?.startsWith('desktop-'))return;
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close.click();return;}
   if(event.key!=='Tab')return;
   const buttons=[...modal.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),[tabindex="0"]')].filter(e=>e.getClientRects().length);
   if(!buttons.length)return;
   const first=buttons[0],last=buttons[buttons.length-1];
   if(event.shiftKey&&doc.activeElement===first||!event.shiftKey&&doc.activeElement===last){event.preventDefault();(event.shiftKey?last:first).focus({preventScroll:false});}
  },true);
  const closed=new MutationObserver(()=>{
   if(overlay.isConnected)return;closed.disconnect();
   if(origin?.isConnected&&(!doc.activeElement||doc.activeElement===doc.body||overlay.contains(doc.activeElement)))origin.focus({preventScroll:true});
  });closed.observe(doc.body,{childList:true});
 }
 return true;
}
function dockInspector(overlay){
 if(!overlay)return;
 if(desktopInspector(overlay))return;
 const hand=doc.querySelector(SELECTOR+' #cardHand'),arena=hand?.closest(SELECTOR);
 if(!hand){clearDock(overlay);return;}
 const r=hand.getBoundingClientRect(),modal=overlay.querySelector('.tb-card-inspect-modal');
 if(!modal||r.width<260||r.height<100){clearDock(overlay);return;}
 place(overlay,r.left,r.top,r.width,r.height);overlay.dataset.tbHandPlacement='hand';
 // A live attack forecast already says "damage now"; don't repeat "now" in this new dock.
 const live=modal.querySelector('.tb-card-inspect-live'),lead=live?.firstChild,primary=live?.querySelector('b')?.textContent;
 if(lead?.nodeType===3&&/^Сейчас:\s*$/.test(lead.nodeValue)&&/^Урон сейчас:/.test(primary||'')){overlay._tbOriginalLead={node:lead,value:lead.nodeValue};lead.nodeValue='';}
 // Persistent inspect keeps the real retain button and allows ordinary scrolling.
 const close=modal.querySelector('[data-card-inspect-close]');
 if(close)modal.prepend(close);
 if(!overlay.hasAttribute('data-card-peek')||modal.scrollHeight<=modal.clientHeight+1)return;
 // A held read-only description cannot be scrolled. If needed, look for a
 // genuinely empty region of the arena, outside actors and actual controls.
 const field=arena.querySelector('.new-battle-middle'),f=field?.getBoundingClientRect();
 if(!f||f.height<155){clearDock(overlay);return;}
 const visible=selector=>[...field.querySelectorAll(selector)].map(e=>e.getBoundingClientRect()).filter(b=>b.width>1&&b.height>1&&b.right>f.left&&b.left<f.right&&b.bottom>f.top&&b.top<f.bottom);
 const enemies=visible('.new-enemy-img,.tb-perspective-enemy-plate,.new-enemy-hp-bar,.new-enemy-hp-text,.new-enemy-intent,.new-enemy-statuses,.tb-boss-break-meter,.tb-reference-target-detail,[data-arena-object],.tb-status-tooltip-overlay,.new-hero-side');
 const heroes=visible('.new-hero-stage-img,.tb-reference-familiar');
 const occupied=[...enemies,...heroes],intersects=(a,b)=>a.x<b.right+4&&a.x+a.width>b.left-4&&a.y<b.bottom+4&&a.y+a.height>b.top-4;
 const widths=[Math.floor(f.width-8),Math.min(Math.floor(f.width-8),Math.max(230,Math.floor(f.width*.66))),Math.max(160,Math.floor(f.width*.47))];
 for(const allowHero of [false,true])for(const width of [...new Set(widths)]){
  place(overlay,f.left+4,f.top+4,width,f.height-8);overlay.dataset.tbHandPlacement=width<245?'field-narrow':'field';
  const height=Math.ceil(modal.scrollHeight+2);
  if(height>f.height-8)continue;
  const obstacles=allowHero?enemies:occupied;
  for(let y=Math.floor(f.bottom-height-4);y>=f.top+4;y-=8){
   for(let x=Math.ceil(f.left+4);x+width<=f.right-3;x+=8){
    const candidate={x,y,width,height};
    if(obstacles.some(o=>intersects(candidate,o)))continue;
    place(overlay,x,y,width,height);return;
   }
  }
 }
 // The dense battlefield has no safe empty rectangle. Keep the existing,
 // fully readable transient inspector rather than hiding or shrinking text.
 clearDock(overlay);
}
w.addEventListener('resize',()=>{const overlay=doc.querySelector('.tb-card-inspect-overlay[data-tb-hand-docked]');if(overlay)dockInspector(overlay);});
w.TowerboundHandModes=Object.freeze({isList:()=>list,toggleMarkup,mount,dockInspector});
})(window);
