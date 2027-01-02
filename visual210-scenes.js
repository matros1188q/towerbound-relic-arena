/* #204/#205/#207/#208/#210: actual screen DOM, no save changes. */
(function(w,d){
'use strict';
const q=(s,r=d)=>r?.querySelector(s),asset=n=>'./assets/ui/visual210/p5/'+n+'.svg';
function height(current,record){const n=Number(current),r=Number(record);return Number.isInteger(n)&&n>=1&&n<=250&&Number.isInteger(r)&&r>=0&&r<=250?{current:n,record:r,level:Math.max(1,Math.ceil(n/50))}:null;}
const artMap={'gear':'forge','craft':'forge','talents':'temple','lore':'archive','achievements':'throne','bag':'treasure'};
if(typeof module==='object'&&module.exports){module.exports={height,artMap};return;}
let pending=false,introDone=false,introArmed=false,dialog;
function model(host){
 const card=q('.tb-home-floor-card',host),floor=q('strong',card),record=q('.tb-progressline span:first-child b',host),data=height(floor?.textContent,record?.textContent?.split('/')[0]);
 if(!card||!data||q('.v210-tower-model',card))return;
 const el=d.createElement('span');el.className='v210-tower-model';el.dataset.towerTier=String(data.level);
 const img=d.createElement('img');img.src=asset('tower-'+data.level);img.alt='';
 const copy=d.createElement('span');copy.textContent=window.TowerboundLocale?.text('Рекорд: '+data.record+' / 250')||('Рекорд: '+data.record+' / 250');const progress=d.createElement('progress');progress.max=250;progress.value=data.record;progress.setAttribute('aria-label','Высота пройденной Башни');copy.append(progress);const art=d.createElement("i");art.className="tb-art-tower-portrait";art.setAttribute("aria-hidden","true");art.append(img);el.append(art,copy);card.append(el);
}
function portrait(img,anchor){
 if(!img||!anchor||q('.v210-portrait-trigger',anchor)||!img.getAttribute('src'))return;anchor.classList.add('v210-portrait-anchor');
 const button=d.createElement('button');button.type='button';button.className='v210-portrait-trigger';button.textContent='⤢';button.setAttribute('aria-label','Открыть портрет героя');
 button.onclick=e=>{e.preventDefault();e.stopPropagation();if(dialog?.open)return;
 dialog=d.createElement('dialog');dialog.className='v210-portrait-dialog';dialog.setAttribute('aria-label','Портрет героя');
 const art=d.createElement('img');art.src=img.currentSrc||img.src;art.alt=img.alt||'Герой';
 const title=d.createElement('h2');title.textContent=art.alt;const close=d.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Закрыть портрет');close.onclick=()=>dialog.close();dialog.append(close,art,title);dialog.addEventListener('close',()=>{dialog.remove();button.isConnected&&button.focus();dialog=null;},{once:true});d.body.append(dialog);try{dialog.showModal();close.focus();}catch(_){dialog.remove();dialog=null;}
 };anchor.append(button);
}
function sceneArt(host){
 const active=q('.tb-sheet-subnav [data-tab].is-active,.tb-sheet-tabs [data-tab].is-active',host),panel=q('.tb-profile-content,.tb-talent-graph,.tb-talent-tiers',host),art=artMap[active?.dataset.tab]||(panel?.matches('.tb-talent-graph,.tb-talent-tiers')?'temple':null);if(!art||!panel||q('.v210-screen-art',panel))return;
 const heading=art==='temple'?q('.tb-tree-toolbar,.tb-talent-graph-head',panel):art==='forge'?q('.tb-equipment-heading',panel):art==='treasure'?q('.tb-inv-items',panel):null;
 const img=d.createElement('img');img.className='v210-screen-art'+(heading&&art!=='treasure'?' v210-screen-art-backdrop':'');img.alt='';img.src='./assets/ui/visual210/p5/'+art+'.webp';img.decoding='async';
 // Existing illustrated heading or bag panel owns the image. Never reserve a
 // separate letterboxed strip above a screen whose title is already present.
 if(heading&&art==='treasure'){img.classList.add('v210-bag-art');heading.prepend(img);}
 else (heading||panel).prepend(img);
}
function intro(){if(introDone||w.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;introDone=true;
 const layer=d.createElement('div');layer.className='v210-intro';layer.setAttribute('aria-hidden','true');const img=d.createElement('img');img.alt='';img.src='./assets/ui/visual210/p5/intro-storm.webp';img.decoding='async';const brand=d.createElement('div');brand.className='v210-intro-brand';const subtitle=w.TowerboundLocale?.getLanguage?.()==='en'?'ASCENT INTO THE TOWER':'ВОСХОЖДЕНИЕ В БАШНЮ';brand.innerHTML='<small>'+subtitle+'</small><strong>TOWERBOUND</strong><span>RELIC ARENA</span>';layer.append(img,brand);d.body.append(layer);layer.addEventListener('animationend',e=>{if(e.target===layer)layer.remove();});setTimeout(()=>layer.remove(),2150);}
function scan(){pending=false;const host=q('#tbRpg .tb-v2');if(!host)return;const s=host.dataset.screen;
 if(s==='map'){model(host);if(introArmed&&!introDone){introArmed=false;setTimeout(()=>{if(q('#tbRpg .tb-v2')?.dataset.screen==='map')intro();},680);}}
 portrait(q('.tb-forge-hero',host),q('.tb-forge-stage',host));
 portrait(q('.tb-selected-hero-art > img',host),q('.tb-selected-hero-art',host));
 portrait(q('.tb-sheet-art > img',host),q('.tb-sheet-art',host));
 if(s==='profile')sceneArt(host);
 if(s==='death')q('.tb-death',host)?.classList.add('v210-outcome');
 q('.tb-victory-modal')?.classList.add('v210-outcome');
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(scan);}}
function start(){d.addEventListener('click',e=>{if(q('#tbRpg .tb-v2')?.dataset.screen==='characters'&&e.target?.closest?.('[data-action=play]'))introArmed=true;},true);new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&!n.matches?.('[class^="v210-"]')&&(n.matches?.('#tbRpg,.tb-v2,.tb-victory-overlay,.tb-forge-modal')||n.querySelector?.('.tb-v2,.tb-forge-modal,.tb-victory-overlay')))))schedule();}).observe(d.body,{subtree:true,childList:true});scan();}
if(d.body)start();else d.addEventListener('DOMContentLoaded',start,{once:true});
})(typeof window==='undefined'?globalThis:window,typeof document==='undefined'?null:document);
