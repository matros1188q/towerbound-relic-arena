/* Approved rear-view art and presentation only. The existing battle owns all actors, cards, rules and saves. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;root.TowerboundPerspectivePvE=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const APPROVED=Object.freeze({
 'male-assassin':'./assets/characters/rear/male-assassin.webp',
 'male-destroyer':'./assets/characters/rear/male-destroyer.webp',
 'male-dragonkin':'./assets/characters/rear/male-dragonkin.webp',
 'male-bishop':'./assets/characters/rear/male-bishop.webp',
 'male-duelist':'./assets/characters/rear/male-duelist.webp',
 'male-elemental':'./assets/characters/rear/male-elemental.webp',
 'male-shaman':'./assets/characters/rear/male-shaman.webp',
 'female-assassin':'./assets/characters/rear/female-assassin.webp',
 'female-bishop':'./assets/characters/rear/female-bishop.webp',
 'female-destroyer':'./assets/characters/rear/female-destroyer.webp',
 'female-dragonkin':'./assets/characters/rear/female-dragonkin.webp',
 'female-duelist':'./assets/characters/rear/female-duelist.webp',
 'female-elemental':'./assets/characters/rear/female-elemental.webp',
 'female-shaman':'./assets/characters/rear/female-shaman.webp'
});
const SPECIALIZED=Object.freeze(Object.fromEntries(['male','female'].flatMap(gender=>Object.entries({assassin:['bleed','poison','execution'],bishop:['buffs','exorcism','healing'],dragonkin:['black_dragon','fire_dragon','ice_dragon'],destroyer:['fists','greatsword','wand_shield'],duelist:['dual_swords','rapier','sword_shield'],elemental:['darkness','earth','water'],shaman:['dark_gods','nature','spirits']}).flatMap(([cls,branches])=>branches.map(branch=>{const key=gender+'-'+cls+'-'+branch;return [key,'./assets/characters/rear/specializations/'+key+'.webp'];})))));
function rearArt(c){const key=(c?.gender==='female'?'female':'male')+'-'+String(c?.classId||'');return SPECIALIZED[key+'-'+String(c?.branch||'')]||APPROVED[key]||null;}
function active(c,b){return !!rearArt(c)&&!!b;}
function formation(enemies){const es=[...(enemies||[])].filter(x=>x&&Number.isInteger(x.index)&&x.alive!==false&&(x.hp===undefined||x.hp>0)).sort((a,b)=>a.index-b.index);const primary=es.find(x=>x.type==='boss')||es.find(x=>Number(x.summonsUsed)>0)||es.find(x=>x.type==='elite')||es[0];if(!primary)return{main:null,slots:{},count:0};const slots={[primary.index]:'main'},flanks=es.filter(x=>x!==primary);if(flanks.length===1)slots[flanks[0].index]='right';else flanks.forEach((x,i)=>slots[x.index]=i===0?'left':i===1?'right':i===2?'left-high':i===3?'right-high':'reserve-'+i);return{main:primary.index,slots,count:es.length};}
function el(d,cls,tag='div'){const n=d.createElement(tag);n.className=cls;return n;}
// These geometry constraints are deliberately local to the new scene. Old
// formation and footer styles exist in several earlier theme releases.
function setLayout(node,props){if(!node)return;for(const [key,value] of Object.entries(props)){const text=String(value);if(node.style.getPropertyValue(key)!==text||node.style.getPropertyPriority(key)!=='important')node.style.setProperty(key,text,'important');}}
function slotBox(slot,count){
 const ordinal=count===2&&slot==='right'?1:({main:0,left:1,right:2,'left-high':3,'right-high':4}[slot]??(Number(String(slot).split('-').at(-1))+1));
 const layouts={
  1:[[52,7,44,74]],
  2:[[47,2,43,46],[55,49,43,46]],
  3:[[40,0,40,39],[62,39,36,30],[45,69,35,30]],
  4:[[31,1,33,45],[66,1,33,45],[31,48,33,45],[66,48,33,45]],
  5:[[4,0,30,38],[35,0,30,38],[66,0,30,38],[33,40,31,40],[66,40,31,40]]
 };
 const rows=Math.ceil(count/3),row=Math.floor(ordinal/3),col=ordinal%3,box=layouts[count]?.[ordinal]||[3+col*32,row*68/rows,30,68/rows-1];
 const [left,top,width,height]=box;return{left:left+'%',right:'auto',top:top+'%',bottom:'auto',width:width+'%',height:height+'%'};
}
// The approved portrait reference gives the primary opponent central-right
// prominence, and leaves the lower-left foreground to the actual hero HUD.
function portraitSlotBox(slot,count){
 const ordinal=count===2&&slot==='right'?1:({main:0,left:1,right:2,'left-high':3,'right-high':4}[slot]??(Number(String(slot).split('-').at(-1))+1));
 const layouts={1:[[50,6,47,88]],2:[[43,4,43,54],[62,60,36,37]],3:[[39,39,34,58],[38,4,42,34],[74,57,25,40]],4:[[34,1,32,46],[67,1,32,46],[45,49,26,48],[72,49,27,48]],5:[[1,0,32,39],[34,0,32,39],[67,0,32,39],[45,41,26,51],[72,41,27,51]]};
 const compact=[[34,0,32,27],[1,0,32,27],[67,0,32,27],[1,28,32,27],[34,28,32,27],[67,28,32,27]];
 const dense=count===6?compact:count===7?[...compact,[67,57,32,39]]:count===8?[...compact,[72,57,27,39],[45,57,26,39]]:null;
 const rows=Math.ceil(count/3),row=Math.floor(ordinal/3),col=ordinal%3;
 const box=layouts[count]?.[ordinal]||dense?.[ordinal]||(count>=9?[1+col*33,row*59/rows,32,59/rows-1]:null);if(!box)return slotBox(slot,count);
 const [left,top,width,height]=box;return{left:left+'%',right:'auto',top:top+'%',bottom:'auto',width:width+'%',height:height+'%'};
}
function shortDenseLandscapeSlot(slot,count){
 const ordinal=({main:0,left:1,right:2,'left-high':3,'right-high':4}[slot]??(Number(String(slot).split('-').at(-1))+1));
 const cells=[[34,0,32,30],[1,0,32,30],[67,0,32,30],[1,31,32,30],[34,31,32,30],[67,31,32,30],[67,62,32,37],[34,62,32,37]];
 const [left,top,width,height]=cells[ordinal]||cells[0];
 return{left:left+'%',right:'auto',top:top+'%',bottom:'auto',width:width+'%',height:height+'%'};
}
function positionActors(enemies,form,portrait=false){
 const arena=enemies.closest('.tb-reference-combat'),denseLandscape=!portrait&&form.count>=6&&form.count<=8&&!enemies.querySelector('.tb-boss-enemy')&&!!enemies.ownerDocument.defaultView?.matchMedia('(orientation:landscape) and (max-height:500px) and (pointer:coarse)').matches;
 arena?.classList.toggle('tb-dense-enemies',form.count>=6);
 arena?.classList.toggle('tb-short-landscape-dense',denseLandscape);
 setLayout(enemies,{display:'block',position:'absolute',inset:'0 0 0 0',width:'auto',height:'auto','min-height':'0','max-height':'none',margin:'0',padding:'0',overflow:'visible',transform:'none','pointer-events':'none'});
 for(const actor of enemies.querySelectorAll(':scope>.new-enemy-item')){
  const intent=actor.querySelector('.new-enemy-intent');let label=intent?.querySelector('.tb-short-landscape-intent');
  if(denseLandscape&&intent&&actor.dataset.pveIntentLabel){if(!label){label=el(actor.ownerDocument,'tb-short-landscape-intent','span');intent.append(label);}label.textContent=actor.dataset.pveIntentLabel;}else label?.remove();
  const box=portrait?portraitSlotBox(actor.dataset.perspectiveSlot,form.count):denseLandscape?shortDenseLandscapeSlot(actor.dataset.perspectiveSlot,form.count):slotBox(actor.dataset.perspectiveSlot,form.count);
  setLayout(actor,{...box,position:'absolute',display:'block','grid-area':'auto','min-width':'0','max-width':'none','min-height':'0','max-height':'none',padding:'0',margin:'0',transform:'none',overflow:'visible','pointer-events':'auto','z-index':3});
  const art=actor.querySelector('.new-enemy-img');
  setLayout(art,{position:'absolute',left:'0',right:'auto',top:'27px',bottom:'0',width:'100%',height:'calc(100% - 27px)','max-width':'none','min-height':'0','max-height':'100%',margin:'0','object-fit':'contain','object-position':'center bottom','pointer-events':'auto',visibility:'visible',opacity:'1','z-index':'2',transform:'none'});
 }
}
function orderControls(bottom,footer){if(!footer)return;setLayout(footer,{order:'3',display:'grid','grid-template-columns':'66px minmax(0,1fr) 91px','grid-template-rows':'58px',gap:'5px',padding:'0',margin:'0',height:'58px','min-height':'58px','max-height':'58px',flex:'0 0 58px'});
 for(const [selector,column] of [['.new-hero-potions',1],['#endturn,.tb-raid-card-count',2],['.tb-reference-piles',3]])setLayout(footer.querySelector(selector),{'grid-area':'auto','grid-column':String(column),'grid-row':'1',width:'100%','min-width':'0','max-width':'none',height:'58px','min-height':'58px','max-height':'58px',order:'0',position:'relative',inset:'auto',transform:'none',margin:'0'});
}
const historyDisclosure=new WeakMap();
const HUD_ART='./assets/ui/pve-perspective-hud/';
function icon(d,key){const i=d.createElement('img');i.className='tb-perspective-hud-art';i.src=HUD_ART+key+'.webp';i.alt='';i.setAttribute('aria-hidden','true');return i;}
function makeConsole(bottom,forecast,stats,hud,footer,top,b){
 if(!forecast||!stats||!hud||!footer||!top)return;
 const d=bottom.ownerDocument,controls=stats.querySelector('.new-deck-controls'),discard=controls?.querySelector('#discardCount'),draw=controls?.querySelector('#deckCount'),deck=controls?.querySelector('[data-deck-viewer]'),total=deck?.querySelector('#deckViewerCount'),energy=stats.querySelector('.tb-energy-orb');
 if(controls&&discard&&draw&&deck&&total){
  const piles=el(d,'tb-reference-piles'),drop=el(d,'tb-reference-discard','button'),deckNode=el(d,'tb-reference-draw');
  deckNode.append(icon(d,'draw-deck'),draw);deck.replaceChildren(deckNode,total);deck.classList.add('tb-reference-deck');deck.setAttribute('aria-label','Открыть колоду и сброс');drop.type='button';drop.setAttribute('data-deck-viewer','');drop.setAttribute('aria-label','Открыть сброс');drop.append(icon(d,'discard-deck'),discard);piles.append(deck,drop);footer.append(piles);
 }
 const hp=el(d,'tb-console-foe-hp','span');hp.setAttribute('aria-hidden','true');forecast.querySelector('.tb-perspective-forecast-right')?.append(hp);top.append(forecast);setLayout(forecast,{'grid-column':'1/-1','grid-row':'3',height:'50px','min-height':'50px','max-height':'50px',position:'relative',inset:'auto'});
 if(energy)hud.append(energy);
 const block=el(d,'tb-reference-block');const shield=icon(d,'draw-deck');shield.src='./assets/ui/main-menu/v2/shield-ornate-dark.png';block.append(shield);const n=d.createElement('b');n.textContent=String(Math.max(0,Math.round(Number(b?.cardBlock)||0)));block.append(n);block.setAttribute('aria-label','Броня '+n.textContent);hud.append(block);
 const resource=hud.querySelector('.new-hero-resource-text');if(resource)hud.append(resource);
 bottom.prepend(hud);stats.remove();
 const log=footer.querySelector('.new-log-row');if(log)top.querySelector('.new-battle-actions')?.append(log);
 const rail=top.closest('.new-battle-wrap')?.querySelector('.tb-card-history-rail');
 if(rail){const history=el(d,'tb-reference-history','details'),summary=d.createElement('summary');summary.textContent='История карт';history.append(summary,rail);history.open=historyDisclosure.get(b)===true;summary.addEventListener('click',event=>{event.preventDefault();history.open=!history.open;historyDisclosure.set(b,history.open);});top.append(history);}
}
function clearPortraitAim(arena){arena?.querySelector('.tb-redesign-aim')?.remove();arena?.querySelectorAll('.tb-redesign-preview-card').forEach(n=>n.classList.remove('tb-redesign-preview-card'));}
function portraitAim(arena,projection){
 clearPortraitAim(arena);if(!arena?.classList.contains('tb-redesign-combat')||!projection||projection.hasDirectDamage!==true||projection.aimActive!==true||projection.multipleTargets||!['exact-direct','direct-range','estimate','shield-range','shield-only'].includes(projection.kind))return;
 const source=Number.isInteger(projection.sourceIndex)?arena.querySelector('#cardHand [data-card-play="'+projection.sourceIndex+'"]'):arena.querySelector('#cardHand [data-card-play].tb-card-dragging');
 const actor=Number.isInteger(projection.targetIndex)?arena.querySelector('.new-enemy-item[data-target="'+projection.targetIndex+'"]'):arena.querySelector('.new-enemy-item.tb-drag-target');
 const art=actor?.querySelector('.new-enemy-img');if(!source||!art)return;
 const bounds=arena.getBoundingClientRect(),s=source.getBoundingClientRect(),e=art.getBoundingClientRect(),hand=arena.querySelector('#cardHand')?.getBoundingClientRect();if(!bounds.width||!bounds.height||!s.width||!e.height||!hand||s.right<=hand.left||s.left>=hand.right)return;
 const sx=s.left+s.width/2-bounds.left,sy=s.top+5-bounds.top,tx=e.left+e.width/2-bounds.left,ty=e.top+e.height*.42-bounds.top;
 if(ty>=sy)return;
 const bend=Math.max(24,(sy-ty)*.37),c1x=sx,c1y=sy-bend,c2x=tx,c2y=ty+bend,dx=tx-c2x,dy=ty-c2y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
 const doc=arena.ownerDocument,ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg'),path=doc.createElementNS(ns,'path'),tip=doc.createElementNS(ns,'path');svg.setAttribute('class','tb-redesign-aim');svg.setAttribute('viewBox','0 0 '+bounds.width+' '+bounds.height);svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
 path.setAttribute('d',`M ${sx} ${sy} C ${c1x} ${c1y} ${c2x} ${c2y} ${tx} ${ty}`);path.setAttribute('class','tb-redesign-aim-line');
 const bx=tx-ux*11,by=ty-uy*11;tip.setAttribute('d',`M ${tx} ${ty} L ${bx-uy*5} ${by+ux*5} L ${bx+uy*5} ${by-ux*5} Z`);tip.setAttribute('class','tb-redesign-aim-tip');svg.append(path,tip);arena.append(svg);source.classList.add('tb-redesign-preview-card');
}
function localizeForecastText(text,locale=globalThis.TowerboundLocale){
 if(locale?.getLanguage?.()!=='en'||typeof text!=='string')return text;
 const words={'ПРОГНОЗ':'FORECAST','ЦЕЛЬ':'TARGET','Выбери противника':'Choose an enemy','Выбери карту':'Choose a card','Двойной':'Double','⚔ Двойной':'⚔ Double','Без зелий':'No potions','НЕТ ЗЕЛИЙ':'NO POTIONS','Летальная цена':'Lethal cost','Летальная стоимость':'Lethal cost','Цена: смерть':'Cost: death','БЕЗ УРОНА':'NO DAMAGE','Первый крит гарантирован':'First hit guaranteed critical','первый крит гарантирован':'first hit guaranteed critical','зависит от порядка ударов и эффектов':'depends on hit and effect order'};
 const patterns=[[/^ОЗ цели после удара (≈?[\d.,]+)$/u,'Target HP after hit $1'],[/^при крите ([\d.,]+)$/u,'on crit $1'],[/^шанс случайного крита (\d+)%$/u,'crit chance $1%'],[/^([+−-]\d+)% урона у атаки сразу после защиты$/u,'$1% attack damage immediately after defense'],[/^(−?[≈\d.,– ]+(?: \/ с критами ≈[\d.,]+)?)( \(крит\))? ОЗ$/u,(_,n,c)=>n.replace(' / с критами ≈',' / with crits ≈')+(c?' (crit)':'')+' HP'],[/^([≈\d.,– ]+(?: \/ с критами ≈[\d.,]+)?)( \(крит\))?$/u,(_,n,c)=>n.replace(' / с критами ≈',' / with crits ≈')+(c?' (crit)':'')],[/^\+([\d.,]+) брони$/u,'+$1 Block'],[/^([\d.,]+) \/ ([\d.,]+) ОЗ$/u,'$1 / $2 HP'],[/^Цена: ([\d.,]+) энергии, X=([\d.,]+)$/u,'Cost: $1 energy, X=$2'],[/^−([\d.,]+) ОЗ \(летально\)$/u,'−$1 HP (lethal)'],[/^Оглушение на 1 действие$/u,'Stun for 1 action']];
 return text.split(' · ').map(part=>{const key=part.trim();if(!key)return part;let value=words[key];if(value===undefined){for(const [re,replacement] of patterns){if(re.test(key)){value=key.replace(re,replacement);break;}}}if(value===undefined)value=locale.text?.(key)||key;return part.replace(key,()=>value);}).join(' · ');
}
function preview(arena,title,card,value,detail,projection){const p=arena?.querySelector('.tb-perspective-forecast');if(!p)return;for(const [k,v] of Object.entries({title,card,value,detail})){const n=p.querySelector('[data-pve-preview="'+k+'"]');if(n)n.textContent=localizeForecastText(v||'');}p.classList.toggle('is-forecast',title==='ПРОГНОЗ');const receipt=p.querySelector('.tb-redesign-projection');if(receipt){const en=arena.ownerDocument.defaultView?.TowerboundLocale?.getLanguage()==='en';receipt.textContent=title==='ПРОГНОЗ'&&projection?.label?(projection.scope==='direct-hit'&&!['no-direct','shield-only','shield-range'].includes(projection.kind)?(en?'Direct hit: ':'Прямой удар: '):'')+String(projection.label):'';receipt.hidden=!receipt.textContent;receipt.title=projection?.detail||'';receipt.setAttribute('aria-label',receipt.textContent+(projection?.detail?' · '+projection.detail:''));p.classList.toggle('has-redesign-projection',!receipt.hidden);}if(title==='ПРОГНОЗ')portraitAim(arena,projection);else clearPortraitAim(arena);}
function resetPreview(arena,target){if(!arena?.classList.contains('tb-perspective-pve'))return;preview(arena,'ЦЕЛЬ',target?.name||arena.querySelector('.new-enemy-item.selected .new-enemy-name')?.textContent?.trim()||'Выбери противника',target?Math.ceil(Number(target.hp)||0)+' / '+Math.ceil(Number(target.maxHp)||0)+' ОЗ':'',target?.intent?.label||target?.telegraph?.label||'Выбери карту');arena.querySelector('.tb-console-foe-hp')?.style.setProperty('--foe-hp',Math.max(0,Math.min(100,100*(Number(target?.hp)||0)/Math.max(1,Number(target?.maxHp)||1)))+'%');}
// Reuse TowerBound's already approved illustrated icon set. Intent type is
// the actual planned action, not the enemy's class or a guessed damage value.
function intentArt(intent){
 const t=String(intent?.type||''),base='./assets/ui/visual210/symbols/';
 if(/poison/.test(t))return base+'poison.webp';
 if(/bleed|drain/.test(t))return base+'blood.webp';
 if(/shield|guard|defend|brace/.test(t))return './assets/ui/main-menu/v2/shield-ornate-dark.png';
 if(/heal|cleanse/.test(t))return './assets/ui/visual210/hero/effect-health.webp';
 if(/summon/.test(t))return base+'skull.webp';
 if(/attack|heavy|double|quake|feint/.test(t))return base+'axe.webp';
 return base+'arcane.webp';
}
function polishIntent(node,enemy){
 if(!node||node.querySelector('.tb-perspective-intent-art'))return;
 const d=node.ownerDocument,icon=el(d,'tb-perspective-intent-art','img');
 icon.src=intentArt(enemy?.intent||enemy?.telegraph);icon.alt='';icon.setAttribute('aria-hidden','true');
 const text=el(d,'tb-perspective-intent-copy','span');
 for(const child of [...node.childNodes])text.append(child);
 // Original text and title are authoritative, decorative legacy icon only superseded.
 node.append(icon,text);
}
const silhouetteCache=new Map();
function silhouetteBounds(art){
 const key=art.currentSrc||art.src;if(silhouetteCache.has(key))return silhouetteCache.get(key);
 if(!art.naturalWidth||!art.naturalHeight)return null;
 let result={minX:0,maxX:1,minY:0,maxY:1,footX:.5};
 try{const c=art.ownerDocument.createElement('canvas');c.width=48;c.height=64;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(art,0,0,48,64);const pixels=ctx.getImageData(0,0,48,64).data;let minX=48,minY=64,maxX=-1,maxY=-1;for(let y=0;y<64;y++)for(let x=0;x<48;x++)if(pixels[(y*48+x)*4+3]>100){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
  if(maxY>=0){let footMin=48,footMax=-1;for(let y=Math.max(minY,maxY-8);y<=maxY;y++)for(let x=0;x<48;x++)if(pixels[(y*48+x)*4+3]>100){footMin=Math.min(footMin,x);footMax=Math.max(footMax,x);}result={minX:minX/48,maxX:(maxX+1)/48,minY:minY/64,maxY:(maxY+1)/64,footX:footMax>=0?(footMin+footMax+1)/96:(minX+maxX+1)/96};}
 }catch(_){}
 if(silhouetteCache.size>=128)silhouetteCache.clear();silhouetteCache.set(key,result);return result;
}
// Ground decoration follows the visible rear silhouette rather than the
// larger hero stage rectangle. Use layout coordinates (not animated bounds),
// keeping hero size, pose, animation, HUD and all battle data unchanged.
function heroGroundPoint(art,hero,bounds,position){
 if(!art||!hero||art.offsetParent!==hero||!bounds||!art.naturalWidth||!art.naturalHeight||!art.offsetWidth||!art.offsetHeight)return null;
 const axis=(value,low,high)=>value==='center'?.5:value===low?0:value===high?1:/^[-+]?\d+(?:\.\d+)?%$/.test(value)?parseFloat(value)/100:NaN;
 const pos=String(position||'').trim().split(/\s+/),px=axis(pos[0],'left','right'),py=axis(pos[1],'top','bottom');
 if(pos.length!==2||!Number.isFinite(px)||!Number.isFinite(py))return null;
 const scale=Math.min(art.offsetWidth/art.naturalWidth,art.offsetHeight/art.naturalHeight);
 const w=art.naturalWidth*scale,h=art.naturalHeight*scale;
 const x=art.offsetLeft+(art.offsetWidth-w)*px+w*bounds.footX;
 const y=art.offsetTop+(art.offsetHeight-h)*py+h*bounds.maxY;
 return Number.isFinite(x)&&Number.isFinite(y)?{x,y}:null;
}
let heroGroundWatch=null;
function watchHeroGround(hero){
 const art=hero?.querySelector(':scope>.new-hero-stage-img');
 if(!hero?.isConnected||!art)return;
 if(heroGroundWatch?.hero===hero&&heroGroundWatch.art===art){heroGroundWatch.schedule();return;}
 heroGroundWatch?.dispose();
 const view=hero.ownerDocument.defaultView;
 if(!view)return;
 let pending=0,observer;
 const clearAura=()=>{hero.removeAttribute('data-tb-hero-aura-ground');hero.style.removeProperty('--tb-hero-aura-foot-x');hero.style.removeProperty('--tb-hero-aura-foot-y');};
 const clear=()=>{hero.removeAttribute('data-tb-hero-ground');hero.style.removeProperty('--tb-hero-foot-x');hero.style.removeProperty('--tb-hero-foot-y');clearAura();};
 const measure=()=>{
  pending=0;
  if(!hero.isConnected){watcher.dispose();return;}
  const style=view.getComputedStyle(art);
  // A fallback portrait is not a grounded full-body rear sprite.
  if(hero.dataset.heroRear!=='true'||style.objectFit!=='contain'||!art.complete||!art.naturalWidth||!art.naturalHeight){clear();return;}
  const fallback=art.dataset.heroFallback;
  if(fallback&&new URL(fallback,hero.ownerDocument.baseURI).href===(art.currentSrc||art.src)){clear();return;}
  const point=heroGroundPoint(art,hero,silhouetteBounds(art),style.objectPosition);
  if(!point){clear();return;}
  const x=point.x+'px',y=point.y+'px';
  if(hero.style.getPropertyValue('--tb-hero-foot-x')!==x)hero.style.setProperty('--tb-hero-foot-x',x);
  if(hero.style.getPropertyValue('--tb-hero-foot-y')!==y)hero.style.setProperty('--tb-hero-foot-y',y);
  if(hero.dataset.tbHeroGround!=='true')hero.dataset.tbHeroGround='true';
  // The legacy thin neutral ellipse is a pseudo-element of a separate
  // aura box. Map the same visible contact point into that local box,
  // without moving its parent glow or any action receipt animation.
  const aura=hero.querySelector(':scope>.new-hero-stage-aura');
  if(aura&&aura.offsetParent===hero&&aura.offsetWidth&&aura.offsetHeight){
   const ax=(point.x-aura.offsetLeft-aura.clientLeft)+'px',ay=(point.y-aura.offsetTop-aura.clientTop)+'px';
   if(hero.style.getPropertyValue('--tb-hero-aura-foot-x')!==ax)hero.style.setProperty('--tb-hero-aura-foot-x',ax);
   if(hero.style.getPropertyValue('--tb-hero-aura-foot-y')!==ay)hero.style.setProperty('--tb-hero-aura-foot-y',ay);
   if(hero.dataset.tbHeroAuraGround!=='true')hero.dataset.tbHeroAuraGround='true';
  }else clearAura();
 };
 const schedule=()=>{if(!pending)pending=view.requestAnimationFrame(measure);};
 const watcher={hero,art,schedule,dispose:()=>{observer?.disconnect();art.removeEventListener('load',schedule);if(pending)view.cancelAnimationFrame(pending);pending=0;clear();if(heroGroundWatch===watcher)heroGroundWatch=null;}};
 heroGroundWatch=watcher;art.addEventListener('load',schedule);
 if(view.ResizeObserver){observer=new view.ResizeObserver(schedule);observer.observe(hero);observer.observe(art);}
 schedule();
}
// Uneven silhouettes can shift the foot anchor far off-center. Keep the
// complete target HUD inside its own local hit cell, without moving the actor,
// art, foot ring, or other targets. Local widths exclude animation transforms.
function plateCenter(footX,actorWidth,plateWidth){
 const width=Math.max(0,Number(actorWidth)||0),half=Math.min(width,Math.max(0,Number(plateWidth)||width))/2;
 const inset=Math.min(1,Math.max(0,width/2-half)),min=half+inset,max=width-half-inset;
 return Math.max(min,Math.min(max,Number.isFinite(footX)?footX:width/2));
}
// Keep each geometry read phase free of style writes. On a dense encounter,
// doing read/write/read/write for every actor forced a separate synchronous
// layout for each portrait and again on its first frame. Same equations,
// original portrait dimensions, hit boxes and foot/plate anchors.
function alignEnemyPlates(actors){
 const entries=[];
 // Class updates are batched before the measurement phase, then dimensions
 // are read together. A resize also removes the short-only presentation.
 const tiers=actors.map(actor=>({actor,landscape:!!actor.closest('.tb-short-landscape-dense'),compact:actor.isConnected&&!!actor.querySelector('.tb-redesign-enemy-vitals')&&Number(actor.parentElement?.dataset.perspectiveCount)>=6&&actor.offsetHeight<100&&!actor.classList.contains('tb-boss-enemy')&&!!actor.ownerDocument.defaultView?.matchMedia('(orientation:portrait) and (max-width:759px) and (max-height:620px) and (pointer:coarse)').matches}));
 for(const {actor,compact} of tiers){actor.classList.toggle('tb-redesign-short-dense',compact);actor.classList.remove('tb-redesign-short-dense-wide-intent','tb-short-landscape-wide-intent');}
 // A late-floor four-digit hit or long special intent may not fit the
 // right rail together with its actual info action. Measure the live
 // content rather than truncating a label or clipping the hit region.
 for(const entry of tiers){const {actor,compact,landscape}=entry,plan=actor.querySelector('.new-enemy-intent'),info=actor.querySelector('.tb-cine-target-info');entry.wideIntent=!!(compact&&plan&&plan.offsetWidth+(info?.offsetWidth||0)+1>actor.offsetWidth*.65+1);
  const label=plan?.querySelector('.tb-short-landscape-intent'),glyph=plan?.querySelector('img');entry.landscapeWide=!!(landscape&&label&&label.scrollWidth+(glyph?.offsetWidth||0)+24>actor.offsetWidth*.68);
 }
 for(const {actor,wideIntent,landscapeWide} of tiers){actor.classList.toggle('tb-redesign-short-dense-wide-intent',wideIntent);actor.classList.toggle('tb-short-landscape-wide-intent',landscapeWide);}
 for(const {actor,compact,wideIntent,landscape,landscapeWide} of tiers){
  if(!actor.isConnected)continue;
  const plate=actor.querySelector('.tb-perspective-enemy-plate'),art=actor.querySelector('.new-enemy-img');
  if(!plate||!art)continue;
  const height=actor.offsetHeight,vitals=actor.querySelector('.tb-redesign-enemy-vitals'),portrait=!!vitals,wide=portrait&&actor.parentElement?.dataset.perspectiveCount==='3'&&art.naturalWidth>0&&art.naturalHeight>0&&art.naturalWidth/art.naturalHeight>=.78;
  const desktop=actor.ownerDocument.defaultView?.matchMedia('(min-width:900px) and (hover:hover) and (pointer:fine)').matches&&!portrait,side=desktop&&!actor.classList.contains('tb-boss-enemy')&&actor.offsetWidth>=300&&Number(actor.parentElement?.dataset.perspectiveCount)>=6;
  const clearance=portrait?Math.min(Math.max(20,plate.offsetHeight+3),Math.max(20,height*.43)):side?Math.min(12,Math.max(4,height*.1)):desktop?Math.min(Math.max(30,plate.offsetHeight+3),Math.max(30,height*.43)):Math.min(30,Math.max(20,height*.2));
  const lower=portrait?Math.min(Math.max(18,vitals.offsetHeight+6),Math.max(18,height*.4)):5;
  const status=compact&&vitals.querySelector('.new-enemy-statuses')?.children.length;
  entries.push({actor,plate,art,height,clearance,lower,vitals,wide,compact,status,wideIntent,landscape,landscapeWide,desktop,side});
 }
 for(const {actor,side} of entries)actor.classList.toggle('tb-desktop-side-plate',!!side);
 for(const {art,height,clearance,lower,wide,compact,status,wideIntent,landscape,landscapeWide} of entries)setLayout(art,{left:'0',width:landscape?'32%':compact?'35%':'100%',top:landscape?(landscapeWide?'22px':'0'):compact?(wideIntent?'23px':'0'):clearance+'px',bottom:'auto',height:Math.max(15,landscape?height-(landscapeWide?22:0)-1:compact?height-(status?20:1)-(wideIntent?23:0):height-clearance-lower)+'px','object-position':wide?'center center':'center bottom'});
 const anchors=entries.map(({actor,plate,art,vitals,wide,compact,wideIntent,landscape,landscapeWide,desktop,side})=>{
  const width=art.offsetWidth,artHeight=art.offsetHeight,bounds=silhouetteBounds(art)||{minX:0,maxX:1,minY:0,maxY:1,footX:.5};
  const ratio=art.naturalWidth&&art.naturalHeight?Math.min(width/art.naturalWidth,artHeight/art.naturalHeight):1;
  const w=art.naturalWidth?art.naturalWidth*ratio:width,h=art.naturalHeight?art.naturalHeight*ratio:artHeight;
  const x=art.offsetLeft+(width-w)/2,y=art.offsetTop+(artHeight-h)*(wide ? 0.5 : 1);
  const footX=x+w*bounds.footX,footY=y+h*bounds.maxY,headY=y+h*bounds.minY;
  const actorWidth=actor.offsetWidth,actorHeight=actor.offsetHeight,plateWidth=plate.offsetWidth,plateHeight=plate.offsetHeight,vitalsWidth=vitals?.offsetWidth||0,vitalsHeight=vitals?.offsetHeight||0;
  const aboveHead=desktop||actor.classList.contains('tb-boss-enemy')?Math.max(29,plateHeight+4):29;
  const top=side?Math.max(0,(actorHeight-plateHeight)/2):Math.max(0,headY-aboveHead);
  const left=side?Math.min(footX+w*(bounds.maxX-bounds.minX)/2+8,actorWidth-plateWidth-3):plateCenter(footX,actorWidth,plateWidth);
  const railCenter=actorWidth*.675;
  return {actor,plate,vitals,footX,footY,ring:Math.max(23,Math.min(110,w*(bounds.maxX-bounds.minX)*.8)),
   plateTop:compact||landscape?'0px':top+'px',plateLeft:(landscape?(landscapeWide?actorWidth/2:actorWidth*.66):compact?(wideIntent?actorWidth/2:railCenter):left)+'px',
   vitalsTop:(compact?Math.max(22,actorHeight-vitalsHeight):Math.max(0,Math.min(actorHeight-vitalsHeight,footY+5)))+'px',vitalsLeft:(compact?railCenter:plateCenter(footX,actorWidth,vitalsWidth))+'px'};
 });
 // All layout reads above: writing CSS variables/plate positions per actor
 // must not force another synchronous layout read for the next actor.
 for(const {actor,plate,vitals,footX,footY,ring,plateTop,plateLeft,vitalsTop,vitalsLeft} of anchors){
  for(const [key,value] of [['--tb-foot-x',footX+'px'],['--tb-foot-y',footY+'px'],['--tb-ring-w',ring+'px']])if(actor.style.getPropertyValue(key)!==value)actor.style.setProperty(key,value);
  setLayout(plate,{top:plateTop,left:plateLeft});
  if(vitals)setLayout(vitals,{top:vitalsTop,left:vitalsLeft});
 }
}
// The formation uses percentage cells, while the silhouette anchors use
// measured pixels. Refit on actual formation size changes (rotation, viewport
// resize or HUD expansion), without a render or any combat-state mutation.
let enemyLayoutWatch=null;
function watchEnemyLayout(enemies){
 if(!enemies?.isConnected)return;
 if(enemyLayoutWatch?.enemies===enemies)return;
 enemyLayoutWatch?.dispose();
 const view=enemies.ownerDocument.defaultView;
 if(!view?.ResizeObserver)return;
 let pending=0,w=enemies.offsetWidth,h=enemies.offsetHeight;
 const watcher={enemies,dispose:()=>{observer.disconnect();if(pending)view.cancelAnimationFrame(pending);pending=0;if(enemyLayoutWatch===watcher)enemyLayoutWatch=null;}};
 const observer=new view.ResizeObserver(()=>{
  if(!enemies.isConnected){watcher.dispose();return;}
  if(pending)return;
  if(w===enemies.offsetWidth&&h===enemies.offsetHeight)return;
  pending=view.requestAnimationFrame(()=>{
   pending=0;
   if(!enemies.isConnected){watcher.dispose();return;}
   const width=enemies.offsetWidth,height=enemies.offsetHeight;
   if(width===w&&height===h)return;
   w=width;h=height;
   if(w>0&&h>0)alignEnemyPlates([...enemies.querySelectorAll(':scope>.new-enemy-item')]);
  });
 });
 enemyLayoutWatch=watcher;observer.observe(enemies);
}
function anchorEnemyPlates(actors){
 alignEnemyPlates(actors);
 for(const actor of actors){const art=actor.querySelector('.new-enemy-img');if(art&&!art.complete)art.addEventListener('load',()=>alignEnemyPlates([actor]),{once:true});}
 actors[0]?.ownerDocument.defaultView?.requestAnimationFrame(()=>alignEnemyPlates(actors));
 watchEnemyLayout(actors[0]?.parentElement);
}
function polishTop(arena){
 const bar=arena.querySelector('.new-battle-top'),round=bar?.querySelector('.new-round-label'),row=bar?.querySelector('.tb-initiative-row'),actions=bar?.querySelector('.new-battle-actions');if(!bar||!round||!row||!actions)return;
 const objective=[...row.querySelectorAll(':scope>.tb-fight-objective')];
 let strip=bar.querySelector('.tb-world-objective-row');
 if(objective.length&&!strip){strip=el(bar.ownerDocument,'tb-world-objective-row');strip.append(...objective);bar.append(strip);}
 arena.classList.toggle('tb-world-has-objective',!!strip);
 setLayout(bar,{'display':'grid','grid-template-columns':'minmax(0,1fr) auto','grid-template-rows':strip?'36px 31px 50px 22px':'36px 31px 50px','grid-template-areas':'none','gap':'2px','align-items':'center','overflow':'visible','position':'relative'});
 setLayout(round,{'grid-area':'auto','grid-column':'1','grid-row':'1','position':'relative','inset':'auto','width':'100%','max-width':'100%','height':'36px','min-height':'36px','z-index':'4','pointer-events':'auto','margin':'0'});
 setLayout(actions,{'grid-area':'auto','grid-column':'2','grid-row':'1','position':'relative','inset':'auto','z-index':'4','justify-self':'end','height':'36px','margin':'0'});
 setLayout(row,{'grid-area':'auto','grid-column':'1/-1','grid-row':'2','position':'relative','inset':'auto','transform':'none','display':'flex','width':'100%','height':'31px','min-height':'31px','max-height':'31px','overflow-x':'auto','overflow-y':'hidden','z-index':'2','margin':'0','padding':'0 2px'});
 if(strip)setLayout(strip,{'grid-column':'1/-1','grid-row':'4','position':'relative','height':'22px','display':'flex','gap':'5px','overflow-x':'auto','overflow-y':'hidden','min-width':'0','max-width':'100%','align-items':'center'});
}
// A reversible presentation adapter: move the existing command and resource
// nodes, not their data or handlers. On rotation, restore their exact anchors
// and inline styles, then reapply the already-verified landscape formation.
let portraitWatch=null;
// Special champion status spans are not the numeric status buttons. Keep their
// full rule accessible in both existing disclosures and shorten only the portrait chip.
const CHAMPION_RULE_COPY=Object.freeze({
 'Отражает 15% урона':['Отражает 15% урона','Reflects 15% of damage','Отражение 15%','Reflect 15%'],
 'Уклонится от следующего удара':['Уклонится от следующего удара','Will evade the next hit','Уклон: 1 удар','Evade 1 hit'],
 'Готовит призыв прислужников':['Готовит призыв прислужников','Preparing to summon minions','Готовит призыв','Summoning'],
 'Ярость при здоровье ниже 30%':['Ярость при здоровье ниже 30%','Enrages below 30% health','Ярость <30%','Rage <30%'],
 'Ядовитые атаки':['Ядовитые атаки','Poisonous attacks','Ядовитые атаки','Poison attacks']
});
function prepareChampionRule(node,english){
 const text=[...node.childNodes].find(n=>n.nodeType===3&&n.nodeValue.trim());if(!text)return;
 const words=CHAMPION_RULE_COPY[node.getAttribute('data-tb-rule-source')||text.nodeValue.trim()];if(!words)return;
 node.dataset.tbRuleSource=words[0];node.dataset.tbRuleCompact=words[english?3:2];const full=words[english?1:0];text.nodeValue=' '+full;node.title=full;node.setAttribute('role','img');node.setAttribute('aria-label',full);
}
function setupPortraitRedesign(arena,b,form){
 if(portraitWatch?.arena===arena)return;
 portraitWatch?.dispose();
 const d=arena.ownerDocument,view=d.defaultView;if(!view?.matchMedia)return;
 const media=view.matchMedia('(orientation:portrait) and (max-width:759px) and (pointer:coarse)');
 const top=arena.querySelector('.new-battle-top'),field=arena.querySelector('.new-battle-middle'),bottom=arena.querySelector('.new-battle-bottom'),enemies=field?.querySelector('.new-enemies-side'),hud=bottom?.querySelector('.new-hero-side'),footer=bottom?.querySelector('.tb-perspective-footer'),energy=hud?.querySelector('.tb-energy-orb'),potion=footer?.querySelector('.new-hero-potions'),forecast=top?.querySelector('.tb-perspective-forecast');
 if(!top||!field||!bottom||!enemies||!hud||!footer||!energy||!forecast)return;
 let on=false,moves=[],styles=new Map(),texts=[],created=[],cleanup=[],briefNodes=[],attributes=[];
 const t=(ru,en)=>view.TowerboundLocale?.getLanguage()==='en'?en:ru;
 function style(node,props){if(!node)return;if(!styles.has(node))styles.set(node,node.getAttribute('style'));setLayout(node,props);}
 function attr(node,key,value){if(!node)return;attributes.push([node,key,node.getAttribute(key)]);if(value===null)node.removeAttribute(key);else node.setAttribute(key,String(value));}
 function move(node,parent,before=null){if(!node||!parent)return;const marker=d.createComment('portrait-layout-anchor');node.before(marker);moves.push([node,marker]);parent.insertBefore(node,before);}
 function add(parent,cls,tag='div',before=null){const node=el(d,cls,tag);parent.insertBefore(node,before);created.push(node);return node;}
 function restore(){
  if(!on)return;on=false;clearPortraitAim(arena);for(const f of cleanup)f();cleanup=[];for(const node of briefNodes){delete node.dataset.redesignBriefIcon;delete node.dataset.redesignBriefValue;}briefNodes=[];arena.classList.remove('tb-redesign-combat','tb-hand-list-mode');
  for(const [node,marker] of moves.reverse())if(marker.parentNode)marker.replaceWith(node);
  for(const [node,original] of styles)if(original===null)node.removeAttribute('style');else node.setAttribute('style',original);
  for(const [node,raw,aria,title] of texts){node.classList.remove('tb-redesign-enemy-hp');if(raw!==null)node.textContent=raw;for(const [k,v] of [['aria-label',aria],['title',title]])if(v===null)node.removeAttribute(k);else node.setAttribute(k,v);}
  for(const [node,key,value] of attributes.reverse())if(value===null)node.removeAttribute(key);else node.setAttribute(key,value);attributes=[];for(const node of created.reverse())node.remove();
  forecast.classList.remove('has-redesign-projection');moves=[];styles=new Map();texts=[];created=[];
  if(arena.isConnected){positionActors(enemies,form);alignEnemyPlates([...enemies.querySelectorAll(':scope>.new-enemy-item')]);}
 }
 function apply(){
  if(on||!arena.isConnected)return;on=true;arena.classList.add('tb-redesign-combat');
  const strip=top.querySelector('.tb-world-objective-row'),round=top.querySelector('.new-round-label'),row=top.querySelector('.tb-initiative-row'),actions=top.querySelector('.new-battle-actions');
  style(top,{'grid-template-rows':'42px 25px 24px','grid-template-columns':'minmax(0,1fr) auto','row-gap':'2px'});
  if(strip)style(strip,{'grid-row':'2','width':'calc(100% - 55px)','max-width':'calc(100% - 55px)','height':'27px','min-height':'27px','max-height':'27px'});
  else{const goal=add(top,'tb-redesign-goal','div');const total=Array.isArray(b?.enemies)?b.enemies.filter(Boolean).length:0,defeated=Array.isArray(b?.enemies)?b.enemies.filter(e=>e&&(e.alive===false||Number(e.hp)<=0)).length:0;goal.textContent=arena.dataset.redesignGoalLabel|| (b?.guildRaid?t('Рейд гильдии','Guild raid'):total?t('Победить всех','Defeat all')+' · '+defeated+'/'+total:t('Цель боя','Battle goal'));}
  style(row,{'grid-row':'3','width':'calc(100% - 55px)','height':'24px','min-height':'24px','max-height':'24px'});
  style(round,{height:'42px','min-height':'42px','max-height':'42px'});round?.style.removeProperty('line-height');
  if(actions){
   const more=add(actions,'tb-redesign-more','details'),summary=add(more,'tb-redesign-more-summary','summary');summary.textContent='⋯';summary.setAttribute('aria-label',t('Дополнительные действия боя','More battle actions'));summary.title=t('Дополнительные действия боя','More battle actions');
   const scrim=add(more,'tb-redesign-menu-scrim');scrim.setAttribute('aria-hidden','true');
   const panel=add(more,'tb-redesign-more-panel','div');panel.setAttribute('role','group');panel.setAttribute('aria-label',summary.getAttribute('aria-label'));
   for(const selector of ['.tb-fast-battle-btn','.tb-mute-btn','.new-log-row']){const node=actions.querySelector(selector);if(node)move(node,panel);}
   for(const selector of ['.tb-reference-history','.tb-reference-target-detail']){const node=top.querySelector(selector);if(node)move(node,panel);}
   const logSummary=panel.querySelector('.new-log-row summary');if(logSummary){logSummary.dataset.redesignMenuLabel=t('Журнал боя','Battle log');cleanup.push(()=>delete logSummary.dataset.redesignMenuLabel);}
   const closeChildren=()=>{for(const child of panel.querySelectorAll('details[open]'))child.open=false;};
   let dismissedTarget=null;const close=e=>{dismissedTarget=null;if(more.open&&(e.target===scrim||!more.contains(e.target))){dismissedTarget=e.target;more.open=false;closeChildren();e.preventDefault();e.stopPropagation();}};
   const guardClick=e=>{if(dismissedTarget){dismissedTarget=null;e.preventDefault();e.stopImmediatePropagation();}};
   const escape=e=>{if(e.key==='Escape'&&more.open){e.preventDefault();e.stopImmediatePropagation();more.open=false;closeChildren();summary.focus({preventScroll:true});}};
   const toggle=()=>{if(!more.open)closeChildren();};more.addEventListener('toggle',toggle);
   const choose=event=>{const button=event.target?.closest?.('button');if(button&&panel.contains(button)&&!button.disabled){more.open=false;closeChildren();}};panel.addEventListener('click',choose,true);
   d.addEventListener('pointerdown',close,true);d.addEventListener('click',guardClick,true);d.addEventListener('keydown',escape,true);cleanup.push(()=>{d.removeEventListener('pointerdown',close,true);d.removeEventListener('click',guardClick,true);d.removeEventListener('keydown',escape,true);more.removeEventListener('toggle',toggle);panel.removeEventListener('click',choose,true);});
  }
  move(hud,field);const bar=add(bottom,'tb-redesign-commandbar','div',bottom.firstChild);const incoming=add(bar,'tb-redesign-incoming','span');
  const endButton=footer.querySelector('#endturn'),existing=endButton?.textContent||'',pred=existing.match(/≈−\s*[\d.,]+\s*(?:ОЗ|HP)/u);incoming.textContent=arena.dataset.pveIncomingLabel|| (pred?t('После блока ','After block ')+pred[0].replace('−',''):t('Прогноз: —','Forecast: —'));incoming.setAttribute('aria-label',incoming.textContent);if(arena.dataset.pveIncomingDetail)incoming.title=arena.dataset.pveIncomingDetail;
  if(endButton&&pred){const copy=endButton.querySelector('span');if(copy){texts.push([copy,copy.textContent,copy.getAttribute('aria-label'),copy.getAttribute('title')]);texts.push([endButton,null,endButton.getAttribute('aria-label'),endButton.getAttribute('title')]);endButton.setAttribute('aria-label',existing);endButton.title=existing;copy.textContent=t('Конец хода','End turn');}}
  const compact={Урон:'damage',Hit:'damage',Всем:'damage',AoE:'damage',Броня:'guard',Block:'guard',Лечит:'heal',Heal:'heal',Яд:'poison',Poison:'poison',Кровь:'bleed',Bleed:'bleed'};
  for(const node of bottom.querySelectorAll('#cardHand .tb-hand-brief>span')){const m=node.textContent.trim().match(/^(Урон|Hit|Всем|AoE|Броня|Block|Лечит|Heal|Яд|Poison|Кровь|Bleed)\s+([≈+−-]?[\d.,]+)$/u);if(!m||m[2].startsWith('−')||m[2].startsWith('-'))continue;briefNodes.push(node);texts.push([node,node.textContent,node.getAttribute('aria-label'),node.getAttribute('title')]);node.title=node.textContent;node.dataset.redesignBriefIcon=compact[m[1]];node.dataset.redesignBriefValue=m[2];}

  move(energy,bar);
  // Keep the original potion control beside energy, with a separate touch target from hand mode.
  if(potion){move(potion,bar);style(potion,{position:'relative',inset:'auto','grid-area':'auto','grid-column':'3','grid-row':'1','justify-self':'start','align-self':'center',width:'52px','min-width':'52px','max-width':'52px',height:'44px','min-height':'44px','max-height':'44px',margin:'0 0 0 8px',transform:'none'});}
  if(potion){const cd=potion.querySelector('.tb-potion-cooldown'),label=potion.querySelector('.tb-potion-label'),empty=potion.querySelector('.tb-no-potions');const full=cd?.title||cd?.textContent||'';const short=full==='Готово'?t('Готово','Ready'):full==='Нет зелий'||empty?t('Пусто','Empty'):full==='Уже использовано'?t('Потрачено','Used'):full==='Босс: нельзя'?t('Запрет босса','Boss lock'):full==='Хардкор: нельзя'?t('Хардкор','Hardcore'):full==='Без зелий'||full==='Экспедиция: без зелий'?t('Запрещено','Locked'):/^Через (\d+) этажей$/.test(full)?full.replace(/^Через (\d+) этажей$/,t('$1 эт.','$1 floors')):cd?.textContent||'';const visible=potion.classList.contains('tb-potion-blocked')&&!empty?label:cd;if(visible){texts.push([visible,visible.textContent,visible.getAttribute('aria-label'),visible.getAttribute('title')]);visible.textContent=short;visible.title=localizeForecastText(full,view.TowerboundLocale);visible.setAttribute('aria-label',visible.title);}}

  const toggle=add(bar,'tb-redesign-hand-toggle','div');style(toggle,{'grid-column':'3','grid-row':'1'});if(view.TowerboundHandModes?.toggleMarkup)toggle.innerHTML=view.TowerboundHandModes.toggleMarkup();
  move(forecast,bar);style(forecast,{position:'absolute',inset:'auto 0 100% 0',width:'100%','max-width':'100%',height:'50px','min-height':'50px','max-height':'50px',margin:'0','grid-column':'auto','grid-row':'auto'});const projection=add(forecast,'tb-redesign-projection','small');projection.hidden=true;
  style(footer,{'grid-template-columns':'58px minmax(0,1fr) 58px','grid-template-rows':'58px',gap:'5px'});const piles=footer.querySelector('.tb-reference-piles');if(piles)style(piles,{display:'contents'});const end=footer.querySelector('#endturn,.tb-raid-card-count');if(end)style(end,{'grid-column':'2'});
  for(const actor of enemies.querySelectorAll(':scope>.new-enemy-item')){
   const e=b?.enemies?.find(x=>x.index===Number(actor.dataset.target));if(!e)continue;
   // The actor is a layout container, not an interactive ancestor of its info
   // and status buttons. Keep actual target selection on the art hit node.
   const art=actor.querySelector('.new-enemy-img');if(art){attr(actor,'role',null);attr(actor,'tabindex',null);attr(actor,'aria-pressed',null);attr(art,'role','button');attr(art,'tabindex','0');attr(art,'aria-pressed',actor.classList.contains('selected')?'true':'false');attr(art,'aria-label',t('Выбрать цель: ','Select target: ')+(art.alt||e.name||''));const activate=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();art.click();}};art.addEventListener('keydown',activate);cleanup.push(()=>art.removeEventListener('keydown',activate));}
   const hp=actor.querySelector('.new-enemy-hp-bar'),hpText=actor.querySelector('.new-enemy-hp-text'),statuses=actor.querySelector('.new-enemy-statuses'),name=actor.querySelector('.new-enemy-name');const vitals=add(actor,'tb-redesign-enemy-vitals');if(name){for(const token of name.querySelectorAll('span[aria-label]'))attr(token,'role','img');move(name,vitals);}
   if(hpText){texts.push([hpText,hpText.textContent,hpText.getAttribute('aria-label'),hpText.getAttribute('title')]);hpText.textContent=Math.ceil(Math.max(0,Number(e.hp)||0))+'/'+Math.ceil(Math.max(1,Number(e.maxHp)||1));hpText.setAttribute('aria-label',t('Здоровье ','Health ')+hpText.textContent);hpText.classList.add('tb-redesign-enemy-hp');move(hpText,vitals);}
   if(hp)move(hp,vitals);if(statuses?.children.length&&actor.classList.contains('selected')){move(statuses,vitals);for(const rule of statuses.querySelectorAll('span.new-enemy-status[data-tb-rule-compact]')){const text=[...rule.childNodes].find(n=>n.nodeType===3&&n.nodeValue.trim());if(text){const raw=text.nodeValue;text.nodeValue=' '+rule.dataset.tbRuleCompact;cleanup.push(()=>{text.nodeValue=raw;});}}}
   const intent=actor.querySelector('.new-enemy-intent');if(intent&&actor.dataset.pveIntentLabel){const label=add(intent,'tb-redesign-intent-label','span');label.textContent=actor.dataset.pveIntentLabel;}
  }
  positionActors(enemies,form,true);alignEnemyPlates([...enemies.querySelectorAll(':scope>.new-enemy-item')]);
  view.TowerboundHandModes?.mount?.(arena);
 }
 const landscapeMedia=view.matchMedia('(orientation:landscape) and (max-height:500px) and (pointer:coarse)');
 function sync(){if(!arena.isConnected){portraitWatch?.dispose();return;}if(media.matches)apply();else restore();}
 function syncLandscape(){if(!arena.isConnected){portraitWatch?.dispose();return;}if(on||media.matches)return;positionActors(enemies,form);alignEnemyPlates([...enemies.querySelectorAll(':scope>.new-enemy-item')]);}
 const dispose=()=>{media.removeEventListener?.('change',sync);landscapeMedia.removeEventListener?.('change',syncLandscape);restore();if(portraitWatch?.arena===arena)portraitWatch=null;};
 portraitWatch={arena,dispose};media.addEventListener?.('change',sync);landscapeMedia.addEventListener?.('change',syncLandscape);sync();
}
function mount(arena,b,location){
 if(!arena?.classList.contains('tb-perspective-pve'))return false;
 arena.classList.add('tb-reference-combat');const d=arena.ownerDocument,field=arena.querySelector('.new-battle-middle'),enemies=field?.querySelector('.new-enemies-side'),hud=field?.querySelector('.new-hero-side'),bottom=arena.querySelector('.new-battle-bottom');if(!field||!enemies||!hud||!bottom)return false;
 const round=arena.querySelector('.new-round-label');if(round&&location&&!round.querySelector('.tb-perspective-location')){const label=el(d,'tb-perspective-location','small'),name=el(d,'tb-perspective-round','b');label.textContent=b.guildRaid?'РЕЙД ГИЛЬДИИ':b.dailyBoss?'СТРАЖ ДНЯ':b.towerFloor?'БАШНЯ · ЭТАЖ '+b.towerFloor:'ЭТАЖ '+Number(b.stage||1)+' · '+location;name.textContent=round.textContent;round.replaceChildren(label,name);setLayout(round,{'display':'flex','flex-direction':'column','justify-content':'center','align-items':'center','gap':'2px','height':'36px','min-height':'36px','max-height':'36px','padding':'2px 4px','overflow':'hidden','line-height':'1.1'});}
 polishTop(arena);const form=formation(b?.enemies);enemies.dataset.perspectiveCount=String(form.count);
 for(const actor of enemies.querySelectorAll(':scope>.new-enemy-item')){
  actor.dataset.perspectiveSlot=form.slots[Number(actor.dataset.target)]||'main';const enemyState=b?.enemies?.find(x=>x.index===Number(actor.dataset.target));if(enemyState&&d.defaultView?.matchMedia('(min-width:900px) and (hover:hover) and (pointer:fine)').matches){const hp=actor.querySelector('.new-enemy-hp-text');if(hp){hp.textContent=Math.ceil(Math.max(0,Number(enemyState.hp)||0))+'/'+Math.ceil(Math.max(1,Number(enemyState.maxHp)||1));hp.setAttribute('aria-label',(d.defaultView?.TowerboundLocale?.getLanguage()==='en'?'Health ':'Здоровье ')+hp.textContent);}}actor.dataset.worldEnemyScale=String(arena.ownerDocument.defaultView?.TowerboundPveWorldArt?.scaleEnemy(enemyState)||100);
  if(!actor.querySelector('.tb-perspective-enemy-meta')){
   const meta=el(d,'tb-perspective-enemy-meta'),intent=el(d,'tb-perspective-enemy-plan');
   for(const node of [...actor.children]){if(node.matches('.new-enemy-img,.v2-damage-preview'))continue;if(node.matches('.new-enemy-intent,.new-enemy-countdown,.tb-announced-card'))intent.append(node);else meta.append(node);}
   // The compact perspective meter replaces the hidden full phase panel.
   // Move the real anatomy/armor receipt into the visible meter, not a second HUD.
   const part=meta.querySelector('.tb-boss-phase [data-boss-armor-part]'),combined=meta.querySelector('.tb-aaa-combined');
   if(part&&combined){if(part.dataset.bossShort)part.textContent=part.dataset.bossShort;combined.classList.add('tb-aaa-combined-part');combined.append(part);}
   const plate=el(d,'tb-perspective-enemy-plate');
   const enemy=b?.enemies?.find(x=>x.index===Number(actor.dataset.target));
   if(b.guildRaid){const node=intent.querySelector('.new-enemy-intent');if(node&&!node.querySelector('.tb-perspective-intent-copy')){const copy=el(node.ownerDocument,'tb-perspective-intent-copy','span');for(const child of [...node.childNodes])copy.append(child);node.append(copy);}}else polishIntent(intent.querySelector('.new-enemy-intent'),enemy);
   plate.append(meta,intent);actor.append(plate);
  }
 }
 // Compact only the visible copy, retaining full live description in the
 // card's accessible label and inspector.
 for(const node of bottom.querySelectorAll('#cardHand .tb-card-live-effect')){
  const copy=node.textContent;
  if(copy.includes('Урон сейчас:'))node.textContent=copy.replace('Урон сейчас:','Урон:');
 }
 if(!bottom.querySelector('.tb-perspective-footer')){
  const footer=el(d,'tb-perspective-footer'),commands=hud.querySelector('.tb-battle-hero-actions'),potion=commands?.querySelector('.new-hero-potions'),end=commands?.querySelector('#endturn')||bottom.querySelector('.tb-raid-card-count'),set=commands?.querySelector('.tb-battle-set-mark'),log=bottom.querySelector('.new-log-row'),energy=hud.querySelector('.tb-energy-orb'),stats=bottom.querySelector('.new-stats-row');
  if(set)hud.append(set);if(potion){const cd=potion.querySelector('.tb-potion-cooldown'),empty=potion.querySelector('.tb-no-potions');if(cd){const full=cd.textContent;cd.title=full;const match=full.match(/^Через (\d+) этажей$/);if(empty)cd.textContent='Нет зелий';else if(match)cd.textContent=match[1]+' эт.';else if(full.length>16)cd.textContent='Недоступно';}if(empty){empty.textContent='×0';empty.setAttribute('aria-label','Нет зелий');}footer.append(potion);}if(end)footer.append(end);if(log)footer.append(log);if(energy&&stats)stats.append(energy);
  if(commands&&!commands.children.length)commands.remove();
  const forecast=el(d,'tb-perspective-forecast','section');forecast.setAttribute('aria-live','polite');const left=el(d,'tb-perspective-forecast-left'),right=el(d,'tb-perspective-forecast-right');
  for(const [parent,key,tag] of [[left,'title','small'],[left,'card','b'],[right,'value','b'],[right,'detail','small']]){const n=d.createElement(tag);n.dataset.pvePreview=key;parent.append(n);}forecast.append(left,right);
  bottom.append(footer);makeConsole(bottom,forecast,stats,hud,footer,arena.querySelector('.new-battle-top'),b);
 }
 orderControls(bottom,bottom.querySelector('.tb-perspective-footer'));
 // Measure after the console has relocated the energy and footer; before
 // that point the legacy HUD contains controls no longer present in battle.
 positionActors(enemies,form);
 anchorEnemyPlates([...enemies.querySelectorAll(':scope>.new-enemy-item')]);
 for(const rule of enemies.querySelectorAll('.new-enemy-item .new-enemy-statuses>span.new-enemy-status'))prepareChampionRule(rule,d.defaultView?.TowerboundLocale?.getLanguage()==='en');
 const selected=enemies.querySelector('.new-enemy-item.selected'),top=arena.querySelector('.new-battle-top');
 if(selected&&top){const details=el(d,'tb-reference-target-detail','details'),summary=d.createElement('summary');summary.textContent='Подробнее о цели';details.append(summary);const panel=el(d,'tb-reference-target-content');for(const selector of ['.new-enemy-threat','.new-enemy-tactic','.new-enemy-countdown','.tb-boss-phase','.tb-boss-break-meter','.new-enemy-statuses','.tb-announced-card']){const node=selected.querySelector(selector);if(node&&node.textContent.trim()){
   // Compact actor styling deliberately hides labels and shrinks the boss
   // meter. Its selectors also affect clones inside the disclosure, so
   // render full source descriptions for textual information independently.
   const textClasses={'.new-enemy-threat':'tb-reference-threat','.new-enemy-tactic':'tb-reference-tactic','.new-enemy-countdown':'tb-reference-countdown','.tb-boss-phase':'tb-reference-boss-phase','.tb-boss-break-meter':'tb-reference-boss-break'};
   if(textClasses[selector]){
    const receipt=el(d,textClasses[selector],'p');
    if(node.dataset.phase)receipt.dataset.phase=node.dataset.phase;
    receipt.textContent=node.getAttribute('aria-label')||node.getAttribute('title')||node.textContent;
    panel.append(receipt);
   }else if(selector==='.new-enemy-statuses'){
    // Keep real interactive status buttons, not the actor's clipped compact
    // status-row geometry. The scrollable details panel can fit wrapped targets.
    const list=el(d,'tb-reference-status-list');
    for(const child of node.children)list.append(child.cloneNode(true));
    panel.append(list);
   }else panel.append(node.cloneNode(true));
  }}const actual=selected.querySelector('.new-enemy-intent');if(actual){const p=d.createElement('p');p.textContent=actual.getAttribute('aria-label')||actual.textContent;panel.prepend(p);}details.append(panel);top.append(details);}
 resetPreview(arena,b?.enemies?.find(x=>x.index===b.targetIndex&&x.alive&&x.hp>0));setupPortraitRedesign(arena,b,form);watchHeroGround(field.querySelector('.new-hero-stage'));return true;
}
return Object.freeze({APPROVED,SPECIALIZED,rearArt,active,formation,slotBox,plateCenter,intentArt,mount,preview,resetPreview,watchEnemyLayout,localizeForecastText});
});
