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
function active(c,b,training=false){return !!rearArt(c)&&!!b&&!training&&!b.guildRaid&&!b.dailyBoss&&!b.towerFloor;}
function formation(enemies){const es=[...(enemies||[])].filter(x=>x&&Number.isInteger(x.index)&&x.alive!==false&&(x.hp===undefined||x.hp>0)).sort((a,b)=>a.index-b.index);const primary=es.find(x=>x.type==='boss')||es.find(x=>Number(x.summonsUsed)>0)||es.find(x=>x.type==='elite')||es[0];if(!primary)return{main:null,slots:{},count:0};const slots={[primary.index]:'main'},flanks=es.filter(x=>x!==primary);if(flanks.length===1)slots[flanks[0].index]='right';else flanks.forEach((x,i)=>slots[x.index]=i===0?'left':i===1?'right':i===2?'left-high':i===3?'right-high':'reserve-'+i);return{main:primary.index,slots,count:es.length};}
function el(d,cls,tag='div'){const n=d.createElement(tag);n.className=cls;return n;}
// These geometry constraints are deliberately local to the new scene. Old
// formation and footer styles exist in several earlier theme releases.
function setLayout(node,props){if(!node)return;for(const [key,value] of Object.entries(props))node.style.setProperty(key,String(value),'important');}
function slotBox(slot,count,safePercent=51){
 // Every actor gets a disjoint horizontal lane. With five foes paired rows
 // are level, regardless of each PNG's native aspect ratio or transparent margins.
 if(count<=5){
  const main=slot==='main',high=slot?.endsWith('-high'),left=slot?.startsWith('left');
  if(main)return {left:count===1?'14%':'29%',right:count===1?'14%':'29%',top:'0%',bottom:'0%',width:'auto',height:'auto'};
  const twoRows=count>=4;
  // The left energy/hero HUD and the right card-history rail occupy the
  // lower field. Reserve the rail's maximum 47% plus clearance from the
  // start, so side actors never jump or disappear as history grows.
  // Keep the main opponent's center lane and original scale unchanged.
  const safeSide=safePercent/(twoRows?82:75),start=twoRows?(high?0:50):18,span=twoRows?50:82;
  return {left:left?'0%':'auto',right:left?'auto':'0%',top:(start*safeSide)+'%',bottom:'auto',width:'28%',height:(span*safeSide)+'%'};
 }
 const rows=Math.ceil(count/3),mainIndex=rows>2?4:1;
 const cells=Array.from({length:rows*3},(_,i)=>i).filter(i=>i!==mainIndex);
 const ordinal={left:0,right:1,'left-high':2,'right-high':3}[slot]??Number(String(slot).split('-').at(-1));
 const cell=slot==='main'?mainIndex:cells[Math.max(0,ordinal)]??cells.at(-1);
 return {left:(cell%3)*(100/3)+'%',right:'auto',top:Math.floor(cell/3)*100/rows+'%',bottom:'auto',width:(100/3-1)+'%',height:100/rows+'%'};
}
function positionActors(enemies,form){
 // The compact objective strip and a short viewport reduce the real field
 // height; a fixed safe percentage can therefore still cover the lower
 // left foe. Reserve the actual hero HUD + energy medallion and the maximum
 // history rail before using the side lanes. No actor is moved as history grows.
 const field=enemies.parentElement,fieldBox=field?.getBoundingClientRect(),fieldHeight=fieldBox?.height||0;
 const heroHud=field?.querySelector('.new-hero-side');
 const heroHudHeight=heroHud?.getBoundingClientRect().height||0;
 const energy=field?.querySelector('.tb-pve-side-energy');
 const energyHeight=energy?.getBoundingClientRect().height||54;
 // The energy position is initially a percentage and then snaps to the
 // hero panel on rAF. Use both current and eventual geometry, whichever
 // reserves more space, to prevent a short-field first-frame overlap.
 const energyTop=energy?.getBoundingClientRect().top;
 const historyTop=field?.querySelector('.tb-card-history-rail')?.getBoundingClientRect().top;
 const leftReserve=Math.max(Math.max(68,Math.ceil(heroHudHeight)+21)+energyHeight+8,Number.isFinite(energyTop)?fieldBox.bottom-energyTop+8:0);
 const rightReserve=Math.max(fieldHeight*.47+12,Number.isFinite(historyTop)?fieldBox.bottom-historyTop+8:0);
 const safePercent=fieldHeight?Math.max(18,Math.min(51,100*(fieldHeight-Math.max(leftReserve,rightReserve))/fieldHeight)):51;
 setLayout(enemies,{'display':'block','position':'absolute','inset':form.count>5?'0 0 '+(100-safePercent)+'% 0':form.count>=4?'0 0 18% 0':'0 0 25% 0','grid-area':'auto','grid-template-columns':'none','grid-template-rows':'none','width':'auto','height':'auto','min-height':'0','max-height':'none','min-width':'0','max-width':'none','margin':'0','padding':'0','overflow':'visible','transform':'none','pointer-events':'none'});
 for(const actor of enemies.querySelectorAll(':scope>.new-enemy-item')){
  const slot=actor.dataset.perspectiveSlot,main=slot==='main',box=slotBox(slot,form.count,safePercent);
  setLayout(actor,{...box,'position':'absolute','display':'block','grid-area':'auto','grid-column':'auto','grid-row':'auto','min-width':'0','max-width':'none','min-height':'0','max-height':'none','padding':'0','margin':'0','transform':'none','overflow':'visible','pointer-events':'auto','z-index':main?3:2});
  const art=actor.querySelector('.new-enemy-img'),size=Number(actor.dataset.worldEnemyScale)||100;
  setLayout(art,{'position':'absolute','left':((100-size)/2)+'%','right':'auto','top':'auto','bottom':'0','width':size+'%','height':'75%','min-width':'0','max-width':'none','min-height':'0','max-height':'100%','margin':'0','object-fit':'contain','object-position':'center bottom','pointer-events':'auto','visibility':'visible','opacity':'1','z-index':'2','transform':'none'});
 }
}
function orderControls(bottom,footer){const forecast=bottom.querySelector('.tb-perspective-forecast'),stats=bottom.querySelector('.new-stats-row'),hand=bottom.querySelector('#cardHand');setLayout(forecast,{order:'0'});setLayout(stats,{order:'1','grid-area':'auto'});setLayout(hand,{order:'2','grid-area':'auto'});setLayout(footer,{order:'3','display':'grid','grid-template-columns':'49px minmax(0,1fr) 59px','grid-template-rows':'46px','grid-template-areas':'none','gap':'5px','padding':'0','margin':'0','height':'46px','min-height':'46px','max-height':'46px','flex':'0 0 46px'});
 for(const [selector,column] of [['.new-hero-potions',1],['#endturn',2],['.new-log-row',3]])setLayout(footer.querySelector(selector),{'grid-area':'auto','grid-column':String(column),'grid-row':'1','width':'100%','min-width':'0','max-width':'none','height':'46px','min-height':'46px','max-height':'46px','order':'0','position':'relative','inset':'auto','transform':'none','margin':'0'});
}
const HUD_ART='./assets/ui/pve-perspective-hud/';
function icon(d,key){const i=d.createElement('img');i.className='tb-perspective-hud-art';i.src=HUD_ART+key+'.webp';i.alt='';i.setAttribute('aria-hidden','true');return i;}
function makeConsole(bottom,forecast,stats){
 if(!forecast||!stats||bottom.querySelector('.tb-perspective-console'))return;
 const d=bottom.ownerDocument,consolePanel=el(d,'tb-perspective-console','section'),controls=stats.querySelector('.new-deck-controls'),discard=controls?.querySelector('#discardCount'),draw=controls?.querySelector('#deckCount'),deck=controls?.querySelector('[data-deck-viewer]'),total=deck?.querySelector('#deckViewerCount'),energy=stats.querySelector('.tb-energy-orb');
 if(!controls||!discard||!draw||!deck||!total||!energy)return;
 consolePanel.setAttribute('aria-label','Цель и ресурсы боя');
 const left=el(d,'tb-console-pile tb-console-discard'),leftText=el(d,'tb-console-pile-text'),leftLabel=d.createElement('small');leftLabel.textContent='СБРОС';leftText.append(leftLabel,discard);left.append(icon(d,'discard-deck'),leftText);
 const right=el(d,'tb-console-pile-text'),deckLabel=d.createElement('small'),counts=el(d,'tb-console-deck-count');deckLabel.textContent='КОЛОДА';counts.append(draw,d.createTextNode(' / '),total);right.append(deckLabel,counts);deck.replaceChildren(right,icon(d,'draw-deck'));deck.classList.add('tb-console-pile','tb-console-draw');deck.setAttribute('aria-label','Открыть колоду и сброс');
 energy.classList.add('tb-console-energy','tb-pve-side-energy');
 const field=bottom.closest('.new-battle-wrap')?.querySelector('.new-battle-middle');
 const rail=field?.querySelector('.tb-card-history-rail');
 if(field&&rail){
  const piles=el(d,'tb-pve-side-piles','div');piles.setAttribute('aria-label','Колода и сброс');piles.append(deck,left);rail.prepend(piles);field.append(energy);stats.remove();
  // The number is centered on the medallion itself, with a separate caption
  // below. No resource occupies a vertical row of the card hand.
  setLayout(energy,{'position':'absolute','display':'block','left':'7px','right':'auto','top':'auto','bottom':'calc(34% + 13px)','width':'54px','min-width':'54px','max-width':'54px','height':'54px','min-height':'54px','max-height':'54px','padding':'0','margin':'0','overflow':'visible','transform':'none','z-index':'10'});
  setLayout(energy.querySelector('.tb-energy-orb-value'),{'position':'absolute','display':'block','left':'50%','right':'auto','top':'50%','bottom':'auto','transform':'translate(-50%,-50%)','translate':'none','font':'700 19px/1 Georgia','width':'max-content','min-width':'0','max-width':'none','white-space':'nowrap','word-break':'normal','overflow-wrap':'normal','text-align':'center','margin':'0','padding':'0'});
  setLayout(energy.querySelector('small'),{'position':'absolute','display':'block','left':'50%','right':'auto','top':'auto','bottom':'-11px','transform':'translateX(-50%)','translate':'none','font':'700 8px/1 system-ui','width':'max-content','min-width':'0','max-width':'none','white-space':'nowrap','word-break':'normal','overflow-wrap':'normal','letter-spacing':'0','text-align':'center','margin':'0','padding':'2px 4px'});
  requestAnimationFrame(()=>{if(!energy.isConnected)return;const hero=field.querySelector('.new-hero-side');if(hero){const h=hero.getBoundingClientRect().height;setLayout(energy,{bottom:Math.max(68,Math.ceil(h)+21)+'px'});}});
  consolePanel.classList.add('tb-pve-side-console');
 }else{stats.classList.add('tb-perspective-resource-row');stats.append(left,energy,deck);controls.remove();consolePanel.append(stats);}
 const hp=el(d,'tb-console-foe-hp','span');hp.setAttribute('aria-hidden','true');forecast.querySelector('.tb-perspective-forecast-right')?.append(hp);
 consolePanel.prepend(forecast);bottom.prepend(consolePanel);
}
function preview(arena,title,card,value,detail){const p=arena?.querySelector('.tb-perspective-forecast');if(!p)return;for(const [k,v] of Object.entries({title,card,value,detail})){const n=p.querySelector('[data-pve-preview="'+k+'"]');if(n)n.textContent=v||'';}p.classList.toggle('is-forecast',title==='ПРОГНОЗ');}
function resetPreview(arena,target){if(!arena?.classList.contains('tb-perspective-pve'))return;preview(arena,'ЦЕЛЬ',target?.name||arena.querySelector('.new-enemy-item.selected .new-enemy-name')?.textContent?.trim()||'Выбери противника',target?Math.ceil(Number(target.hp)||0)+' / '+Math.ceil(Number(target.maxHp)||0)+' ОЗ':'','Выбери карту');arena.querySelector('.tb-console-foe-hp')?.style.setProperty('--foe-hp',Math.max(0,Math.min(100,100*(Number(target?.hp)||0)/Math.max(1,Number(target?.maxHp)||1)))+'%');}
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
function anchorEnemyPlate(actor){
 const plate=actor.querySelector('.tb-perspective-enemy-plate'),art=actor.querySelector('.new-enemy-img');
 if(!plate||!art)return;
 const align=()=>{
  if(!actor.isConnected)return;
  // Paired captions share the row's top edge; art begins directly below
  // its caption in a dedicated non-overlapping slot.
  plate.style.setProperty('top','0px','important');
  const box=actor.getBoundingClientRect(),clearance=Math.min(Math.max(24,plate.offsetHeight+3),Math.max(20,box.height-24));
  const main=actor.dataset.perspectiveSlot==='main',compact=Number(actor.closest('.new-enemies-side')?.dataset.perspectiveCount)>5;
  if(main&&!compact){
   const reserve=Math.max(24,box.height*.23),height=Math.max(24,box.height-clearance-reserve);
   art.style.setProperty('top',clearance+'px','important');art.style.setProperty('bottom','auto','important');art.style.setProperty('height',height+'px','important');art.style.setProperty('object-position','center center','important');
   actor.style.setProperty('--tb-actor-marker-top',(clearance+height*.48)+'px');
  }else{
   const height=Math.max(24,box.height-clearance);art.style.setProperty('height',height+'px','important');art.style.setProperty('top',clearance+'px','important');art.style.setProperty('bottom','auto','important');art.style.setProperty('object-position','center top','important');
   const actual=art.naturalWidth&&art.naturalHeight?Math.min(height,box.width*art.naturalHeight/art.naturalWidth):height;
   actor.style.setProperty('--tb-actor-marker-top',(clearance+actual*.48)+'px');
  }
 };
 align();if(!art.complete)art.addEventListener('load',align,{once:true});
 if(actor.ownerDocument.defaultView)actor.ownerDocument.defaultView.requestAnimationFrame(align);
}
function polishTop(arena){
 const bar=arena.querySelector('.new-battle-top'),round=bar?.querySelector('.new-round-label'),row=bar?.querySelector('.tb-initiative-row'),actions=bar?.querySelector('.new-battle-actions');if(!bar||!round||!row||!actions)return;
 const objective=[...row.querySelectorAll(':scope>.tb-fight-objective')];
 let strip=bar.querySelector('.tb-world-objective-row');
 if(objective.length&&!strip){strip=el(bar.ownerDocument,'tb-world-objective-row');strip.append(...objective);bar.append(strip);}
 arena.classList.toggle('tb-world-has-objective',!!strip);
 setLayout(bar,{'display':'grid','grid-template-columns':'minmax(0,1fr) auto','grid-template-rows':strip?'36px 39px 24px':'36px 39px','grid-template-areas':'none','gap':'2px','align-items':'center','overflow':'hidden','position':'relative'});
 setLayout(round,{'grid-area':'auto','grid-column':'1','grid-row':'1','position':'relative','inset':'auto','width':'100%','max-width':'100%','height':'36px','min-height':'36px','z-index':'4','pointer-events':'auto','margin':'0'});
 setLayout(actions,{'grid-area':'auto','grid-column':'2','grid-row':'1','position':'relative','inset':'auto','z-index':'4','justify-self':'end','height':'36px','margin':'0'});
 setLayout(row,{'grid-area':'auto','grid-column':'1/-1','grid-row':'2','position':'relative','inset':'auto','transform':'none','display':'flex','width':'100%','height':'39px','min-height':'39px','max-height':'39px','overflow-x':'auto','overflow-y':'hidden','z-index':'2','margin':'0','padding':'0 2px'});
 if(strip)setLayout(strip,{'grid-column':'1/-1','grid-row':'3','position':'relative','height':'24px','display':'flex','gap':'5px','overflow-x':'auto','overflow-y':'hidden','min-width':'0','max-width':'100%','align-items':'center'});
}
function mount(arena,b,location){
 if(!arena?.classList.contains('tb-perspective-pve'))return false;
 const d=arena.ownerDocument,field=arena.querySelector('.new-battle-middle'),enemies=field?.querySelector('.new-enemies-side'),hud=field?.querySelector('.new-hero-side'),bottom=arena.querySelector('.new-battle-bottom');if(!field||!enemies||!hud||!bottom)return false;
 const round=arena.querySelector('.new-round-label');if(round&&location&&!round.querySelector('.tb-perspective-location')){const label=el(d,'tb-perspective-location','small'),name=el(d,'tb-perspective-round','b');label.textContent='ЭТАЖ '+Number(b.stage||1)+' · '+location;name.textContent=round.textContent;round.replaceChildren(label,name);setLayout(round,{'display':'flex','flex-direction':'column','justify-content':'center','align-items':'center','gap':'2px','height':'36px','min-height':'36px','max-height':'36px','padding':'2px 4px','overflow':'hidden','line-height':'1.1'});}
 polishTop(arena);const form=formation(b?.enemies);enemies.dataset.perspectiveCount=String(form.count);
 for(const actor of enemies.querySelectorAll(':scope>.new-enemy-item')){
  actor.dataset.perspectiveSlot=form.slots[Number(actor.dataset.target)]||'main';const enemyState=b?.enemies?.find(x=>x.index===Number(actor.dataset.target));actor.dataset.worldEnemyScale=String(arena.ownerDocument.defaultView?.TowerboundPveWorldArt?.scaleEnemy(enemyState)||100);
  if(!actor.querySelector('.tb-perspective-enemy-meta')){
   const meta=el(d,'tb-perspective-enemy-meta'),intent=el(d,'tb-perspective-enemy-plan');
   for(const node of [...actor.children]){if(node.matches('.new-enemy-img,.v2-damage-preview'))continue;if(node.matches('.new-enemy-intent,.new-enemy-countdown,.tb-announced-card'))intent.append(node);else meta.append(node);}
   const plate=el(d,'tb-perspective-enemy-plate');
   const enemy=b?.enemies?.find(x=>x.index===Number(actor.dataset.target));
   polishIntent(intent.querySelector('.new-enemy-intent'),enemy);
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
  const footer=el(d,'tb-perspective-footer'),commands=hud.querySelector('.tb-battle-hero-actions'),potion=commands?.querySelector('.new-hero-potions'),end=commands?.querySelector('#endturn'),set=commands?.querySelector('.tb-battle-set-mark'),log=bottom.querySelector('.new-log-row'),energy=hud.querySelector('.tb-energy-orb'),stats=bottom.querySelector('.new-stats-row');
  if(set)hud.append(set);if(potion)footer.append(potion);if(end)footer.append(end);if(log)footer.append(log);if(energy&&stats)stats.append(energy);
  if(commands&&!commands.children.length)commands.remove();
  const forecast=el(d,'tb-perspective-forecast','section');forecast.setAttribute('aria-live','polite');const left=el(d,'tb-perspective-forecast-left'),right=el(d,'tb-perspective-forecast-right');
  for(const [parent,key,tag] of [[left,'title','small'],[left,'card','b'],[right,'value','b'],[right,'detail','small']]){const n=d.createElement(tag);n.dataset.pvePreview=key;parent.append(n);}forecast.append(left,right);
  bottom.prepend(forecast);bottom.append(footer);makeConsole(bottom,forecast,stats);
 }
 orderControls(bottom,bottom.querySelector('.tb-perspective-footer'));
 // Measure after the console has relocated the energy and footer; before
 // that point the legacy HUD contains controls no longer present in battle.
 positionActors(enemies,form);
 for(const actor of enemies.querySelectorAll(':scope>.new-enemy-item'))anchorEnemyPlate(actor);
 resetPreview(arena,b?.enemies?.find(x=>x.index===b.targetIndex&&x.alive&&x.hp>0));return true;
}
return Object.freeze({APPROVED,SPECIALIZED,rearArt,active,formation,slotBox,intentArt,mount,preview,resetPreview});
});
