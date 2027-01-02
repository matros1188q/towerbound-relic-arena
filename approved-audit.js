/* Approved visual audit pass. Read-only presentation, original game actions,
 * timers, decks, accounts, saves and inventory state stay unchanged. */
(function(){
"use strict";
const q=(root,sel)=>root?.querySelector(sel);
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const art=(src,alt='')=>{const img=make('img');img.src=src;img.alt=alt;img.decoding='async';return img;};
const cache=new Map(),observedImages=new WeakSet();
let stageObserved=null,resizeWatcher=null,preview=null,previewHandKey=null,previewTrigger=null;
const number=n=>Number.isFinite(n)?n:0;
/* Measure the real opaque figure from a small offscreen sampling canvas, not
   the source bitmap's inconsistent transparent margins. Cache per asset URL. */
function alphaBounds(img){
 if(!img.complete||!img.naturalWidth||!img.naturalHeight)return null;
 const src=img.currentSrc||img.src;if(cache.has(src))return cache.get(src);
 let result={l:0,t:0,r:1,b:1,ratio:img.naturalWidth/img.naturalHeight};
 try{
   const max=160,scale=max/Math.max(img.naturalWidth,img.naturalHeight),
    w=Math.max(1,Math.round(img.naturalWidth*scale)),h=Math.max(1,Math.round(img.naturalHeight*scale));
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,w,h);
   const p=ctx.getImageData(0,0,w,h).data,rows=new Uint16Array(h),cols=new Uint16Array(w);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(p[(y*w+x)*4+3]>35){rows[y]++;cols[x]++;}
   let t=0,b=h-1,l=0,r=w-1;while(t<b&&rows[t]<2)t++;while(b>t&&rows[b]<2)b--;
   while(l<r&&cols[l]<2)l++;while(r>l&&cols[r]<2)r--;
   if((b-t)>h*.15&&(r-l)>w*.08) result={l:l/w,t:t/h,r:(r+1)/w,b:(b+1)/h,ratio:img.naturalWidth/img.naturalHeight};
 }catch(_){/* Existing image is still displayed if pixel measurement is unavailable. */}
 cache.set(src,result);return result;
}
function normalizeFighters(stage){
 if(!stage)return;
 const imgs=[...stage.children].filter(e=>e.tagName==='IMG');
 if(imgs.length!==2)return;
 for(const img of imgs){if(!img.complete&&!observedImages.has(img)){observedImages.add(img);img.addEventListener('load',()=>normalizeFighters(stage),{once:true});}}
 const bounds=imgs.map(alphaBounds);if(bounds.some(x=>!x))return;
 const w=stage.clientWidth,h=stage.clientHeight;if(w<80||h<50)return;
 // Same visible height for both heroes, bounded by the wider pose. The
 // calculated transparent padding is removed from layout; both soles meet
 // the same floor baseline, even when male/female art has different padding.
 const maxWidth=w*.445,desired=Math.min(h*.82,...bounds.map(a=>maxWidth*(a.b-a.t)/Math.max(.05,(a.r-a.l)*a.ratio)));
 const foot=h*.06;
 imgs.forEach((img,i)=>{
   const a=bounds[i],height=desired/Math.max(.1,a.b-a.t),width=height*a.ratio;
   const centerAlpha=(a.l+a.r)/2,center=i===0?w*.25:w*.75;
   const left=center-(i===0?centerAlpha:1-centerAlpha)*width;
   const bottom=foot-(1-a.b)*height;
   const styles={'--tb-figure-w':width+'px','--tb-figure-h':height+'px','--tb-figure-x':left+'px','--tb-figure-bottom':bottom+'px'};
   for(const [k,v] of Object.entries(styles)){if(img.style.getPropertyValue(k)!==v)img.style.setProperty(k,v);}
   img.dataset.approvedFighter=i===0?'player':'enemy';
   // Readable geometry for the visual regression test, no game state.
   img.dataset.approvedVisibleHeight=desired.toFixed(2);img.dataset.approvedFeet=foot.toFixed(2);
 });
}
function closePreview(){
 const trigger=previewTrigger;if(preview){try{preview.close?.();}catch(_){}preview.remove();}
 preview=null;previewHandKey=null;previewTrigger=null;
 if(trigger?.isConnected)try{trigger.focus({preventScroll:true});}catch(_){}
}
const pvpText=(ru,en)=>window.TowerboundLocale?.getLanguage?.()==='en'?en:ru;
// Keep the read-only PvP peek out of the combat stage, HP, timer and energy.
// Position from the real hand/arena boxes, once per opening and on resize.
function layoutPvpPeek(modal,hand){
 if(!modal?.isConnected||!hand?.isConnected||!modal.hasAttribute('data-at-peek'))return;
 const arena=hand.closest('.tb-at-screen.is-combat');if(!arena)return;
 const r=hand.getBoundingClientRect(),a=arena.getBoundingClientRect(),vw=window.innerWidth,vh=window.innerHeight,pad=4;
 const place=(kind,x,y,w,maxH)=>{
   modal.dataset.atPeekDock=kind;
   for(const [k,v] of [['--at-peek-x',x],['--at-peek-y',y],['--at-peek-w',w],['--at-peek-h',maxH]])modal.style.setProperty(k,Math.max(0,k==='--at-peek-x'||k==='--at-peek-y'?Math.ceil(v):Math.floor(v))+'px');
 };
 delete modal.dataset.atPeekTextOnly;
 const left=Math.max(0,a.left-2*pad),right=Math.max(0,vw-a.right-2*pad);
 if(window.matchMedia('(min-width:900px) and (hover:hover) and (pointer:fine)').matches&&Math.max(left,right)>=282){
   const w=Math.min(360,Math.max(left,right)),x=left>=right?a.left-pad-w:a.right+pad,y=Math.max(pad,Math.min(a.top+pad,vh-280));
   place('side',x,y,w,vh-y-pad);return;
 }
 const x=Math.max(pad,r.left),y=Math.max(pad,r.top),w=Math.min(vw-pad,r.right)-x,h=Math.min(vh-pad,r.bottom)-y;
 if(w<220||h<68)return;
 place('hand',x,y,w,h);
 // Prefer the card illustration and full actual effect text. On a particularly
 // short hand, trade illustration size for the unchanged effect wording.
 if(modal.scrollHeight>modal.clientHeight+1){
   modal.dataset.atPeekTextOnly='';
   if(modal.scrollHeight>modal.clientHeight+1)place('hand',x,y,w,vh-y-pad);
 }
}
let peekResizeFrame=0,peekResizeTimer=0;
function refitActivePvpPeek(){peekResizeFrame=0;if(preview?.hasAttribute('data-at-peek')){const hand=document.querySelector('#tbRpg .tb-at-hand');if(hand?.dataset.handKey===previewHandKey)layoutPvpPeek(preview,hand);}}
window.addEventListener('resize',()=>{if(!preview?.hasAttribute('data-at-peek'))return;if(!peekResizeFrame)peekResizeFrame=requestAnimationFrame(refitActivePvpPeek);clearTimeout(peekResizeTimer);peekResizeTimer=setTimeout(()=>{if(!peekResizeFrame)peekResizeFrame=requestAnimationFrame(refitActivePvpPeek);},96);},{passive:true});
function cardPreview(card,hand){
 closePreview();
 const modal=make('dialog','tb-approved-card-inspector');modal.dataset.atPeek='';
 modal.setAttribute('aria-label',pvpText('Описание карты','Card details'));modal.setAttribute('role','status');
 const title=q(card,'b')?.textContent?.trim()||pvpText('Карта','Card');
 const header=make('header','tb-approved-card-inspector-head');header.append(make('h2','',title));
 const figure=make('div','tb-approved-card-inspector-art');figure.dataset.rarity=card.dataset.rarity||'common';
 const image=q(card,'.tb-at-card-art img');if(image)figure.append(art(image.currentSrc||image.src,title));
 const info=make('div','tb-approved-card-inspector-info');
 const cost=q(card,'small')?.textContent?.trim();if(cost)info.append(make('p','tb-approved-card-inspector-cost',cost));
 for(const field of card.querySelectorAll('p,em')){if(!field.textContent?.trim()||/^№\d+$/.test(field.textContent.trim()))continue;info.append(make('p','',field.textContent.trim()));}
 const note=make('p','tb-approved-card-inspector-note',pvpText('Отпусти палец, чтобы закрыть. Таймер не останавливается; карта не выбирается.','Release to close. The timer keeps running; the card is not selected.'));
 modal.append(header,figure,info,note);document.body.append(modal);
 preview=modal;previewTrigger=null;previewHandKey=hand.dataset.handKey;
 try{modal.show();}catch(_){modal.open=true;}
 layoutPvpPeek(modal,hand);
 const refit=()=>{if(preview===modal&&hand.isConnected&&hand.dataset.handKey===previewHandKey)layoutPvpPeek(modal,hand);};
 requestAnimationFrame(refit);const peekImage=figure.querySelector('img');if(peekImage&&!peekImage.complete)peekImage.addEventListener('load',refit,{once:true});
}
function decorateHand(hand){
 if(!hand)return;
 for(const card of [...hand.children].filter(x=>x.classList.contains('tb-at-hand-card'))){
   const cell=make('div','tb-approved-hand-cell');card.before(cell);cell.append(card);
   card.setAttribute('title',pvpText('Нажми для выбора · удерживай для описания','Tap to select · hold for details'));
 }
}
// PvP uses the same transient preview, while only native taps queue a card.
// This does not resolve or lock a simultaneous turn, reset its timer, or
// consume a card. Horizontal swipes remain scroll gestures.
let pvpHold=null,pvpGestureReceipt=null;
function endPvpHold(e,cancel=false){const g=pvpHold;if(!g||e&&g.id!==e.pointerId)return;pvpHold=null;clearTimeout(g.timer);if(!g.shown)return;closePreview();if(!cancel&&e){pvpGestureReceipt={time:Date.now(),x:e.clientX,y:e.clientY};if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();}}
document.addEventListener('pointerdown',e=>{pvpGestureReceipt=null;const card=e.target?.closest?.('.tb-at-hand-card'),hand=card?.closest('.tb-at-hand');if(!hand||pvpHold||e.pointerType==='mouse'&&e.button!==0)return;const g={id:e.pointerId,x:e.clientX,y:e.clientY,card,hand,key:hand.dataset.handKey,shown:false,timer:null};pvpHold=g;g.timer=setTimeout(()=>{if(pvpHold===g&&g.card.isConnected&&g.hand.dataset.handKey===g.key){g.shown=true;cardPreview(g.card,g.hand);}},1000);},true);
document.addEventListener('pointermove',e=>{const g=pvpHold;if(!g||g.id!==e.pointerId||g.shown)return;if(Math.abs(e.clientX-g.x)+Math.abs(e.clientY-g.y)>11)endPvpHold(e,true);},true);
document.addEventListener('pointerup',e=>endPvpHold(e),true);
document.addEventListener('pointercancel',e=>endPvpHold(e,true),true);
document.addEventListener('click',e=>{const r=pvpGestureReceipt;pvpGestureReceipt=null;if(e.detail!==0&&r&&Date.now()-r.time<700&&Math.abs(e.clientX-r.x)<32&&Math.abs(e.clientY-r.y)<32){e.preventDefault();e.stopImmediatePropagation();}},true);
document.addEventListener('contextmenu',e=>{if(e.target?.closest?.('.tb-at-hand-card'))e.preventDefault();},true);
window.addEventListener('blur',()=>endPvpHold(null,true));document.addEventListener('visibilitychange',()=>{if(document.hidden)endPvpHold(null,true);});
function workshopRecipes(overlay){
 const modal=q(overlay,'.tbp-modal:not(.tbp-meta)'),article=q(modal,'.tbp-content article');
 if(!modal||!article||article.dataset.approvedRecipe)return;
 const selected=q(modal,'.tbp-shop-tabs [aria-selected="true"]')?.dataset.progressTab;
 const stone='assets/ui/visual210/hero/material-stone.webp',coin='assets/ui/visual210/ornaments/currency-silver.webp';
 const recipes={
   market:[[coin,'250 серебра'],[stone,'Камень I уровня']],
   exchange:[[stone,'10 обычных камней'],['assets/ui/visual210/rewards/rune-merge.webp','Камень II уровня']],
   slots:[['assets/item-art/10-materials/02-monster-drops/C17_12_monster_core.png','25 материалов'],['assets/gothic/slots/weapon.webp','Оружие'],['assets/gothic/slots/head.webp','Шлем']],
   mythic:[['assets/ui/visual210/collections/relic.webp','4 легендарных предмета'],['assets/ui/visual210/collections/crown.webp','Богоподобный предмет']],
   runewords:[[stone,'3 камня'],['assets/gothic/finale/rune-ritual.webp','Руническое слово']]
 };
 const list=recipes[selected];if(!list)return;article.dataset.approvedRecipe=selected;
 const banner=make('div','tb-approved-workshop-cover');banner.setAttribute('aria-hidden','true');
 const row=make('div','tb-approved-workshop-recipe');row.dataset.recipe=selected;
 list.forEach(([src,label],i)=>{if(i===1)row.append(make('span','tb-approved-recipe-arrow','›'));const tile=make('div','tb-approved-recipe-tile');tile.append(art(src),make('strong','',label));row.append(tile);});
 article.prepend(banner);const title=q(article,'h3');if(title)title.after(row);else article.append(row);
}
function floorChapters(overlay){
 const segment=q(overlay,'.tb-tower-map-segment'),scroll=q(overlay,'.tb-tower-map-scroll'),tools=q(overlay,'.tb-tower-map-tools');
 if(!segment||!scroll||!tools||segment.dataset.approvedChapters==='1')return;
 const nodes=[...segment.querySelectorAll('[data-stage]')].sort((a,b)=>number(+a.dataset.stage)-number(+b.dataset.stage));
 if(nodes.length!==250||new Set(nodes.map(x=>x.dataset.stage)).size!==250)return;
 segment.dataset.approvedChapters='1';
 const nav=make('nav','tb-approved-chapter-nav');nav.setAttribute('aria-label','Главы Башни');
 const current=nodes.find(x=>x.classList.contains('is-current'))||nodes.find(x=>x.classList.contains('is-selected'));
 const go=el=>{if(!el)return;const top=el.getBoundingClientRect().top-scroll.getBoundingClientRect().top+scroll.scrollTop-7;scroll.scrollTo({top:Math.max(0,top),behavior:'auto'});};
 for(let i=0;i<5;i++){
   const items=nodes.slice(i*50,i*50+50),part=make('section','tb-approved-floor-chapter');part.dataset.chapter=String(i+1);
   const head=make('header','tb-approved-floor-chapter-head');head.dataset.chapter=String(i+1);
   head.append(make('div','tb-approved-floor-title','ГЛАВА '+['I','II','III','IV','V'][i]),make('span','',((i*50)+1)+'–'+(i+1)*50+' · '+items.filter(n=>n.classList.contains('is-cleared')).length+'/50'));
   part.append(head);const grid=make('div','tb-approved-floor-grid');
   for(const node of items){const n=make('span','tb-approved-floor-number',node.dataset.stage);n.setAttribute('aria-hidden','true');node.append(n);grid.append(node);}
   part.append(grid);segment.append(part);
   const btn=make('button','tb-approved-chapter-jump',['I','II','III','IV','V'][i]);btn.type='button';btn.setAttribute('aria-label','К главе '+(i+1));btn.addEventListener('click',()=>go(part));
   nav.append(btn);
 }
 const btn=make('button','tb-approved-current-floor','Текущий');btn.type='button';btn.addEventListener('click',()=>go(current));
 nav.append(btn);tools.after(nav);
 const hint=q(tools,'.tb-map-layout-hint');if(hint)hint.textContent='5 ГЛАВ · 250 ЭТАЖЕЙ';
 if(current)requestAnimationFrame(()=>go(current));
}
function stashGrid(profile){
 const panel=[...profile.querySelectorAll('.tb-system-card')].find(x=>q(x,'h2')?.textContent?.includes('Общий стеш'));
 if(!panel||panel.dataset.approvedStash)return;
 const title=q(panel,'h2'),m=title?.textContent.match(/(\d+)\s*\/\s*(\d+)/);if(!m)return;
 const count=Math.max(0,+m[1]),cap=Math.min(100,Math.max(1,+m[2]));panel.dataset.approvedStash='1';
 const native=[...panel.querySelectorAll('[data-stash-withdraw]')],rows=native.map(b=>b.closest('article'));
 const grid=make('div','tb-approved-stash-grid');grid.setAttribute('aria-label','Общий стеш: '+count+' из '+cap);
 for(let i=0;i<cap;i++){
   const row=rows[i],button=native[i],slot=make(row?'button':'span','tb-approved-stash-slot'+(row?' is-occupied':''));
   if(row){
     slot.type='button';const label=q(row,'b')?.textContent||'Предмет';slot.setAttribute('aria-label',label+' · открыть действия');
     // Native discovery renderer produces the exact existing item art for
     // the item already visible in this authorised UI; no state writes.
     const item=window.TowerboundRework?.state?.stash?.find(x=>String(x.id)===button.dataset.stashWithdraw);
     if(item&&window.TowerboundReworkUI?.discoveryIconHtml){
       const data={...item,variant:item.variant||item.weaponType||item.offhandType};
       const content=window.TowerboundReworkUI.discoveryIconHtml('equipment',data);
       if(content){const a=make('span','tb-approved-stash-art');a.innerHTML=content;slot.append(a);}
     }
     slot.append(make('small','',label));slot.addEventListener('click',()=>{row.scrollIntoView({block:'center',behavior:'auto'});button.focus({preventScroll:true});row.classList.add('tb-approved-stash-highlight');setTimeout(()=>row.classList.remove('tb-approved-stash-highlight'),1200);});
   }else{slot.setAttribute('aria-label','Свободная ячейка '+(i+1));slot.append(make('small','',String(i+1)));}
   grid.append(slot);
 }
 const first=q(panel,'p');if(first)first.after(grid);else title.after(grid);
}
function speedrunPath(profile){
 const panel=q(profile,'.speedrun-container'),record=q(panel,'.speedrun-record strong');if(!panel||!record||panel.dataset.approvedSpeedrun)return;
 const m=record.textContent.match(/(\d+)\s*\/\s*(\d+)/);if(!m)return;
 const best=Math.min(+m[2],Math.max(0,+m[1])),total=+m[2];if(total!==250)return;
 panel.dataset.approvedSpeedrun='1';
 const path=make('section','tb-approved-speedrun-path');path.append(make('h3','','Путь к рекорду'));
 const bar=make('div','tb-approved-speedrun-track'),fill=make('i');fill.style.width=(best/total*100)+'%';bar.append(fill);path.append(bar);
 const milestones=make('div','tb-approved-speedrun-milestones');
 for(let i=0;i<5;i++){
   const done=Math.max(0,Math.min(50,best-i*50)),tile=make('div','tb-approved-speedrun-milestone'+(done===50?' is-cleared':done>0?' is-current':''));tile.dataset.chapter=String(i+1);
   tile.append(make('b','',String((i+1)*50)),make('small','',done+'/50'));milestones.append(tile);
 }path.append(milestones);path.append(make('p','tb-approved-speedrun-note','До вершины: '+(total-best)+' этажей'));
 q(panel,'.speedrun-record-row')?.after(path);
}
/* Fit the actual visible figure, not transparent canvas margins, to the existing pedestal. */
let statueObserved=null,statueWatcher=null;
function alignStatue(doll){
 const image=q(doll,':scope>img'),base=q(doll,':scope>.tbv210-pedestal');if(!image||!base)return;
 if(!image.complete&&!observedImages.has(image)){observedImages.add(image);image.addEventListener('load',()=>alignStatue(doll),{once:true});}
 const a=alphaBounds(image),r=doll.getBoundingClientRect(),p=base.getBoundingClientRect();if(!a||r.width<50||r.height<100||p.height<5)return;
 const feet=p.top-r.top+p.height*.34,h=Math.min((feet-4)/Math.max(.15,a.b-a.t),r.width*.96/Math.max(.1,(a.r-a.l)*a.ratio)),w=h*a.ratio;
 const x=r.width*.5-(a.l+a.r)*w/2,y=feet-a.b*h;
 for(const [k,v] of Object.entries({'--tb-pedestal-x':x+'px','--tb-pedestal-y':y+'px','--tb-pedestal-w':w+'px','--tb-pedestal-h':h+'px'}))if(image.style.getPropertyValue(k)!==v)image.style.setProperty(k,v);
 image.dataset.pedestalAligned='';image.dataset.approvedFeet=feet.toFixed(2);
}
function loreProgress(overlay){for(const row of overlay.querySelectorAll('.tb-name-goals>li')){const m=q(row,'b')?.textContent?.match(/(\d+)\s*\/\s*(\d+)/);if(m&&Number(m[2])>0){const value=Math.max(0,Math.min(100,Number(m[1])/Number(m[2])*100))+'%';if(row.style.getPropertyValue('--tb-name-progress')!==value)row.style.setProperty('--tb-name-progress',value);}}}
let pending=false;
function refresh(){
 pending=false;
 const stage=document.querySelector('#tbRpg .tb-at-stage'),hand=document.querySelector('#tbRpg .tb-at-hand');
 if(stage!==stageObserved){resizeWatcher?.disconnect();stageObserved=stage;if(stage&&typeof ResizeObserver==='function'){resizeWatcher=new ResizeObserver(()=>normalizeFighters(stage));resizeWatcher.observe(stage);}}
 if(stage)normalizeFighters(stage);
 if(hand)decorateHand(hand);if(preview&&(!hand||hand.dataset.handKey!==previewHandKey))closePreview();
 const overlay=document.getElementById('tbProgressionOverlay');if(overlay&&!overlay.hidden){workshopRecipes(overlay);loreProgress(overlay);}
 const map=document.querySelector('#tbRpg .tb-tower-map-overlay');if(map)floorChapters(map);
 const root=document.querySelector('#tbRpg .tb-v2[data-screen="profile"]');if(root){stashGrid(root);speedrunPath(root);}
 const doll=q(root,".tb-hs-main[data-approved-stats=\"1\"] .tb-hs-art");if(doll!==statueObserved){statueWatcher?.disconnect();statueObserved=doll;if(doll&&typeof ResizeObserver==="function"){statueWatcher=new ResizeObserver(()=>alignStatue(doll));statueWatcher.observe(doll);}}if(doll)alignStatue(doll);
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(refresh);}}
function boot(){refresh();new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

