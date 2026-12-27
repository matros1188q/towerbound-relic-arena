/* One bounded, receipt-driven presentation layer for the ordinary PvE perspective.
   No canvases, gameplay writes, RNG, delay of actions, or extra art generation. */
(function(w,factory){const api=factory(w);if(typeof module==='object'&&module.exports)module.exports=api;else w.TowerboundPveCinema=api;})(typeof window==='undefined'?globalThis:window,function(w){
'use strict';
const d=w.document,rig=()=>w.TowerboundAAASpriteMotion,colors={physical:'#f3d09a',bleed:'#e44b6d',poison:'#89ca63',fire:'#ff9d54',burn:'#ff9d54',ice:'#91dfff',frost:'#91dfff',water:'#65cee9',earth:'#c8ae77',dark:'#a68be9',arcane:'#c5a5ef',magic:'#c5a5ef',holy:'#ffe0a2',light:'#ffe0a2',lightning:'#b3dfff',heal:'#85e2a5',block:'#83bbef',evade:'#cee3fa'};
const classColors={assassin:'#db5d77',bishop:'#ffe3a2',dragonkin:'#ff9658',destroyer:'#dfac72',elemental:'#77c8ed',duelist:'#dcc6a2',shaman:'#a9d890'};
const symbols={assassin:'blood',bishop:'idol',dragonkin:'fireball',destroyer:'axe',elemental:'lightning',duelist:'axe',shaman:'nature'};
const cap=5,live=new Map();let scene=null,roster=new Set(),bossPhase=0,hand=new Set(),zoom=0,lastBackground='',lastArenaAt=0,serial=0,lastBoss=null,armor=new Map(),armorContacts=new Set(),evadeSerial=0,stats={classFx:0,bossCinematic:0,victoryReveal:0,peak:0,hit:0,cast:0,ghost:0,card:0,draw:0,summon:0,intro:0,phase:0,combo:0,critical:0,armorBreak:0,evade:0,execution:0};
const arena=()=>d?.querySelector('#tbRpg .tb-perspective-pve');
const isActive=()=>!!arena();
const blocked=()=>!d||d.hidden||w.matchMedia?.('(prefers-reduced-motion: reduce)').matches||d.body?.classList.contains('tbp-low-effects')||d.body?.classList.contains('tbv2199-low')||w.TowerboundRework?.state?.account?.settings?.disable_particles===true;
const n=(x)=>Number.isFinite(Number(x))?Number(x):0;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function wound(hp,max){const p=max>0?clamp(n(hp)/n(max),0,1):1;return p<=.25?'critical':p<=.55?'wounded':'healthy'}
// Presentation profiles are selected from accepted damage types only.
const criticalShapes=Object.freeze({physical:'edge',bleed:'edge',fire:'flame',burn:'flame',ice:'frost',frost:'frost',poison:'toxin',earth:'quake',holy:'halo',light:'halo',dark:'rift',arcane:'rift',magic:'rift',lightning:'bolt',water:'wave'});
function criticalProfile(type){const key=Object.hasOwn(criticalShapes,type)?type:'physical';return {shape:criticalShapes[key],color:colors[key]||colors.physical};}
function armorState(e){return {shield:Math.max(0,n(e?.shield)),plate:n(e?.armorPartMax)>0,plateBroken:e?.armorPartBroken===true};}
function armorTransition(before,after,contact){if(!contact||!before||!after)return null;if(before.plate&&after.plate&&!before.plateBroken&&after.plateBroken)return 'plate';return before.shield>0&&after.shield<=0?'guard':null;}
function finishProfile(fatal,boss,receipt){return !fatal?null:receipt?.execution===true?'execution':boss?'boss':'normal';}
function rememberArmorContact(actor){const key=actor?.dataset?.target;if(scene&&key!=null&&key!=='')armorContacts.add(String(key));}
function lossSegment(hp,max,row){if(!row||max<=0||hp<=0)return null;const upper=clamp(Math.max(n(row.damage),n(row.critical)),0,hp);if(upper<=0)return null;return {left:100*(hp-upper)/max,width:100*upper/max,lethal:n(row.damage)>=hp};}
function atmosphere(src,chapter){const s=String(src||'').toLowerCase();return /snow|ice|frost|winter|glacier/.test(s)?'frost':/swamp|bog|mire|sewer|moss/.test(s)?'mist':/lava|forge|fire|ash|volcan/.test(s)?'ember':/crypt|grave|catacomb|tomb|bone/.test(s)?'dust':['mist','dust','frost','ember','violet'][clamp(Math.floor(n(chapter)),0,4)]||'mist';}
function remove(node){const t=live.get(node);if(t!==undefined){clearTimeout(t);live.delete(node);}node?.remove();}
function clear(){w.TowerboundMobMotion?.clear();armorContacts.clear();evadeSerial++;for(const node of [...live.keys()])remove(node);d?.querySelector('.tb-cine-target-dialog')?.remove();}
function box(el){const img=el?.matches?.('img')?el:el?.querySelector?.('.new-enemy-img,.new-hero-stage-img');if(!img)return null;const r=img.getBoundingClientRect();if(!r.width||!r.height)return null;const f=img.naturalWidth&&img.naturalHeight?Math.min(r.width/img.naturalWidth,r.height/img.naturalHeight):1,ww=img.naturalWidth?img.naturalWidth*f:r.width,hh=img.naturalHeight?img.naturalHeight*f:r.height;const pos=getComputedStyle(img).objectPosition,centered=/center(?: center)?$|50% 50%$/.test(pos),topAligned=/top$|0%$/.test(pos),top=topAligned?r.top:centered?r.top+(r.height-hh)/2:r.bottom-hh;return {left:r.left+(r.width-ww)/2,top,width:ww,height:hh,x:r.left+r.width/2,y:top+hh*.52,src:img.currentSrc||img.src};}
function center(el){const b=el?.getBoundingClientRect();return b?.width&&b.height?{x:b.left+b.width/2,y:b.top+b.height/2}:null;}
function add(kind,p,options={}){if(!d||d.hidden||(!options.static&&blocked())||!p)return null;
 while(live.size>=cap)remove(live.keys().next().value);
 const node=d.createElement(options.src?'img':'span');node.className='tb-cine-fx tb-cine-'+kind;node.setAttribute('aria-hidden','true');if(options.src){node.src=options.src;node.alt='';}else if(options.text)node.textContent=String(options.text).slice(0,125);
 node.style.left=p.x+'px';node.style.top=p.y+'px';if(options.width)node.style.width=options.width+'px';if(options.height)node.style.height=options.height+'px';node.style.setProperty('--cine-color',options.color||'#f1c985');node.style.setProperty('--cine-ms',(options.ms||650)+'ms');if(options.to){node.style.setProperty('--cine-dx',(options.to.x-p.x)+'px');node.style.setProperty('--cine-dy',(options.to.y-p.y)+'px');}
 if(options.static)node.classList.add('tb-cine-static');
 d.body.append(node);live.set(node,w.setTimeout(()=>remove(node),(options.ms||650)+100));stats.peak=Math.max(stats.peak,live.size);return node;
}
function reaction(actor,kind,amount){
 if(!isActive()||n(amount)<=0)return false;
 if(kind==='block')rememberArmorContact(actor);
 if(kind==='evade'&&!blocked()&&actor?.querySelector?.('.new-hero-stage-img')){
  // The actual resolver has accepted the evade. Wait for the next DOM commit,
  // then animate the current art only; a changed encounter invalidates the ticket.
  const ticket=++evadeSerial,encounter=scene;w.requestAnimationFrame(()=>{if(ticket===evadeSerial&&scene===encounter&&!blocked()){const img=arena()?.querySelector('.new-hero-stage-img');if(img?.isConnected&&rig()?.evade(img))stats.evade++;}});
 }
 const b=box(actor);if(!b)return false;const c=colors[kind]||colors.physical;
 return !!add(kind==='evade'?'evade':'ring',b,{color:c,width:kind==='block'?62:48,height:kind==='block'?62:48,ms:420});
}
function stopActorMotion(img){
 if(!img)return;
 rig()?.stopActor?.(img);w.TowerboundMobMotion?.stopActor?.(img);w.TowerboundBossMotion?.stopActor?.(img);
}
function hit(actor,amount,type,fatal,fast,crit,max,receipt){
 if(!isActive()||n(amount)<=0)return false;
 // End the live segmented pose before capturing a genuine fatal ghost.
 // Otherwise the old rig and the collapse could both show in the same frame.
 if(fatal){const img=actor?.matches?.('img')?actor:actor?.querySelector?.('.new-enemy-img');stopActorMotion(img);}
 rememberArmorContact(actor);const b=box(actor);if(!b)return false;const color=colors[type]||colors.physical;stats.hit++;lastArenaAt=Date.now();
 const strong=!!(crit||fatal||(max>0&&amount/max>=.2));
 const boss=!!actor?.classList?.contains('tb-boss-enemy'),finish=finishProfile(fatal,boss,receipt);
 if(strong&&!blocked()&&!fast)zoom=Date.now();
 if(fatal&&!blocked()&&b.src){
  stats.ghost++;const p={x:b.left+b.width/2,y:b.top+b.height/2},duration=fast?420:boss?1060:finish==='execution'?900:800;
  let ghost=null;const bossRig=w.TowerboundBossMotion;
  if(boss&&bossRig?.supports(b.src)){
   const exact=bossRig.ghostBounds?.(actor)||b,size=Math.min(1,260/exact.width,390/exact.height);
   ghost=add('ghost',{x:exact.left+exact.width/2,y:exact.top+exact.height/2},{width:exact.width*size,height:exact.height*size,ms:duration,color});
   if(ghost&&!bossRig.decorateDeath(ghost,b.src,fast)){remove(ghost);ghost=null;}
  }
  if(!ghost&&!boss&&finish==='normal'){
   const mob=w.TowerboundMobMotion,identity=actor?.dataset?.enemyId,profile=mob?.profileFor(b.src,identity);
   if(profile){const exact=mob.ghostBounds?.(actor)||b,size=Math.min(1,260/exact.width,390/exact.height);
    ghost=add('ghost',{x:exact.left+exact.width/2,y:exact.top+exact.height/2},{width:exact.width*size,height:exact.height*size,ms:duration,color});
    if(ghost&&!mob.decorateDeath(ghost,b.src,identity,fast)){remove(ghost);ghost=null;}
   }
  }
  if(!ghost)ghost=add('ghost',p,{src:b.src,width:Math.min(b.width,260),height:Math.min(b.height,390),ms:duration,color});
  if(ghost){ghost.dataset.cineFinish=fast?'normal':finish;if(!boss&&finish==='normal'&&!ghost.classList.contains('tb-mob-motion-death')){const p=w.TowerboundMobMotion?.profileFor(b.src,actor?.dataset?.enemyId);if(p)ghost.dataset.cineMobDeath=p.death;}}
 }
 else if(!blocked()&&crit){const p=criticalProfile(type),size=fast?52:Math.round(clamp(Math.min(b.width,b.height)*.68,54,94));const impact=add('critical',b,{color:p.color,width:size,height:size,ms:fast?240:530});if(impact){impact.dataset.cineCritical=p.shape;stats.critical++;}}
 else if(!blocked())add(type==='physical'||type==='bleed'?'slash':'ring',b,{color,width:strong?74:46,height:type==='physical'||type==='bleed'?6:strong?74:46,ms:fast?230:430});
 if(finish==='execution')stats.execution++;
 add('number',{x:b.x,y:b.top+b.height*.27},{text:(finish==='execution'?'КАЗНЬ ':crit?'КРИТ ':'')+'−'+Math.ceil(amount),color:finish==='execution'?'#ffbd91':crit?'#ffdd8b':color,ms:fast?420:670,static:blocked()});return true;
}
function banner(text,kind='combo',color='#eac78b'){if(!isActive()||!text)return false;const r=arena().querySelector('.new-battle-middle')?.getBoundingClientRect();if(!r)return false;const ms=kind==='intro'?1300:kind==='phase'?1100:900;return !!add(kind,{x:r.left+r.width/2,y:kind==="combo"?r.bottom-32:r.top+r.height*.22},{text,color,ms,static:blocked()});}
function log(text,color){if(!/^КОМБО · |^РЕЗОНАНС · |^РЕЗОНАНС СТИХИЙ|^ТАЙНАЯ СВЯЗКА · /i.test(String(text)))return false;stats.combo++;return banner(text,'combo',color);}
function capture(node,owner,targetIndex,support){if(!isActive()||blocked()||!node)return null;const origin=center(node),target=center(support?arena().querySelector('.new-hero-stage-img'):arena().querySelector('.new-enemy-item[data-target="'+n(targetIndex)+'"] .new-enemy-img')),img=node.querySelector('.card-image');if(!origin)return null;return {origin,target,owner,src:img?.currentSrc||img?.src||'',name:node.querySelector('.card-name')?.textContent||'',rarity:[...node.classList].find(s=>s.startsWith('rarity-'))?.slice(7)||'',serial:++serial};}
// A distinct glyph/path per class, with branch colour and approved symbol art.
// This runs only for committed card receipts; it cannot change combat timing.
function classEffect(ticket,target,stage,color){
 const style=rig()?.effectProfile(ticket.owner,stage?.dataset.heroBranch||'');if(!style||!target)return false;
 const node=add('class-mark',target,{width:74,height:74,color:style.color,ms:520});
 if(!node)return false;node.dataset.cineClass=ticket.owner;node.dataset.cineShape=style.kind;
 const img=d.createElement('img');img.src='./assets/ui/visual210/symbols/'+style.symbol+'.webp';img.alt='';img.decoding='async';node.append(img);stats.classFx++;return true;
}
function bossEntrance(host,boss,field){
 if(blocked()||!field||!boss)return false;
 const r=field.getBoundingClientRect(),actor=host.querySelector('.tb-boss-enemy .new-enemy-img')||host.querySelector('.new-enemy-item[data-target="'+n(boss.index)+'"] .new-enemy-img');
 const image=actor?.currentSrc||actor?.src;
 if(!image||!r.width||r.height<100)return false;
 const theme={frost:'#abe2ff',ember:'#ffc18b',mist:'#c1d9bf',dust:'#ead4aa',violet:'#d1a5ff'}[host.dataset.cineWeather]||'#f5cd91';const node=add('boss-card',{x:r.left+r.width/2,y:r.top+r.height*.36},{color:theme,ms:1250,width:Math.min(r.width*.7,252)});
 if(!node)return false;const img=d.createElement('img');img.src=image;img.alt='';img.decoding='async';const title=d.createElement('strong'),label=actor.closest('.new-enemy-item')?.querySelector('.new-enemy-name');title.textContent=String(label?.title||label?.textContent?.trim()||boss.name||'Страж башни').slice(0,70);const cap=d.createElement('small');cap.textContent='СТРАЖ БАШНИ';node.append(img,cap,title);stats.bossCinematic++;return true;
}
function accepted(ticket,pile,element){if(!ticket||!isActive()||blocked())return false;let color=colors[element]||classColors[ticket.owner]||colors.physical;const target=ticket.target||center(arena().querySelector('.new-hero-stage-img'));if(ticket.src&&target){add('card',ticket.origin,{src:ticket.src,to:target,width:44,height:56,color,ms:420});stats.card++;}const stage=arena().querySelector('.new-hero-stage');if(stage){stage.dataset.cineIlluminated='true';stage.style.setProperty('--cine-hero-light',color);setTimeout(()=>{if(stage.isConnected)delete stage.dataset.cineIlluminated;},480);}
 const special=['legendary','epic','mythic','godlike'].includes(ticket.rarity);
 if(special&&target){const key=symbols[ticket.owner]||'arcane',src=ticket.owner==='duelist'?'./assets/ui/main-menu/v2/swords-crossed.png':'./assets/ui/visual210/symbols/'+key+'.webp';add('legend',{x:target.x,y:target.y},{src,width:64,height:64,color:classColors[ticket.owner],ms:650});banner(ticket.name,'combo',classColors[ticket.owner]);}
 // The class glyph replaces the redundant per-card pile spark, not another layer.
 // Actual discard/exhaust changes and end-turn pile receipts remain untouched.
 const marked=classEffect(ticket,target,stage,color);
 if(!marked&&(pile==='discard'||pile==='exhaust')){const to=pile==='discard'?center(arena().querySelector('.tb-console-discard')):target;if(to)add('pile',ticket.origin,{to,color,ms:350});}
 return true;
}
function endTurn(receipt,piles){if(!receipt||!isActive()||blocked())return false;const seen=new Set(),destination=center(arena().querySelector('.tb-console-discard'));for(const {index,pile} of piles||[]){if(seen.has(pile))continue;const from=receipt.hand?.[index];if(!from)continue;seen.add(pile);const to=pile==='discard'?destination:{x:from.x,y:from.y-35};if(to)add('pile',from,{to,color:pile==='exhaust'?'#f0a45f':'#e2ca96',ms:350});if(seen.size===2)break;}return true;}
function forecast(actor,target,row){if(!actor)return;clearForecast(actor);const seg=lossSegment(target?.hp,target?.maxHp,row);if(!seg)return;let bar=actor.querySelector('.new-enemy-hp-bar');if(!bar)return;const marker=d.createElement('i');marker.className='tb-cine-loss';marker.style.left=seg.left+'%';marker.style.width=seg.width+'%';marker.setAttribute('aria-hidden','true');bar.append(marker);actor.classList.add('tb-cine-target-preview');}
function clearForecast(actor){for(const x of (actor?[actor]:[...d?.querySelectorAll('.tb-cine-target-preview')||[]])){x.classList.remove('tb-cine-target-preview');x.querySelectorAll('.tb-cine-loss').forEach(n=>n.remove());}}
function detail(actor,enemy){if(!actor||!enemy||!isActive())return false;d.querySelector('.tb-cine-target-dialog')?.remove();const el=d.createElement('div');el.className='tb-cine-target-dialog';const panel=d.createElement('section');panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Противник');const title=d.createElement('h2');title.textContent=actor.querySelector('.new-enemy-name')?.textContent||enemy.name||'Враг';const img=d.createElement('img');img.src=actor.querySelector('.new-enemy-img')?.src||'';img.alt=title.textContent;const hp=d.createElement('p');hp.textContent='Здоровье: '+Math.ceil(n(enemy.hp))+' / '+Math.ceil(n(enemy.maxHp))+' · Броня '+Math.ceil(n(enemy.shield));const intent=d.createElement('p'),node=actor.querySelector('.new-enemy-intent');intent.textContent='Следующее действие: '+(node?.title||node?.innerText||enemy.intent?.label||'Не объявлено');const statuses=d.createElement('p');statuses.textContent='Состояния: '+(['poison','bleed','burn','weak','vulnerable','stunned','reflectTurns'].filter(k=>n(enemy[k])>0).map(k=>({poison:'Яд',bleed:'Кровотечение',burn:'Горение',weak:'Слабость',vulnerable:'Уязвимость',stunned:'Оглушение',reflectTurns:'Отражение'}[k])+' '+n(enemy[k])).join(' · ')||'Нет');const card=actor.querySelector('.tb-announced-card b')?.textContent;if(card){const p=d.createElement('p');p.textContent="Подготовленная карта · "+card;panel.append(title,img,hp,intent,statuses,p);}else panel.append(title,img,hp,intent,statuses);if(enemy.type==='boss'){try{w.TowerboundSpeech?.mountBoss?.(panel,enemy.name||title.textContent,enemy.phase)}catch(_){}}const close=d.createElement('button');close.type='button';close.textContent='ЗАКРЫТЬ';close.addEventListener('click',()=>el.remove());panel.append(close);el.append(panel);el.addEventListener('click',e=>{if(e.target===el)el.remove();e.stopPropagation();});el.addEventListener('keydown',e=>{if(e.key==='Escape')el.remove()});d.body.append(el);close.focus({preventScroll:true});return true;}
function alignWound(actor,p,r){
 let mark=actor.querySelector('.tb-cine-wound-mark');
 if(actor.dataset.cineWound==='healthy'||!p?.src){mark?.remove();return;}
 if(!mark){mark=d.createElement('i');mark.className='tb-cine-wound-mark';mark.setAttribute('aria-hidden','true');actor.append(mark);}
 Object.assign(mark.style,{left:(p.left-r.left)+'px',top:(p.top-r.top)+'px',width:p.width+'px',height:p.height+'px'});
 const url='url("'+String(p.src).replace(/["\\\r\n]/g,'')+'")';mark.style.maskImage=url;mark.style.webkitMaskImage=url;
}
function sync(host,b,c,maxHp,src,chapter){
 if(!host||!b){rig()?.sync(null);w.TowerboundMobMotion?.sync(null);w.TowerboundBossMotion?.sync(null,null);scene=null;roster.clear();hand.clear();armor.clear();armorContacts.clear();evadeSerial++;bossPhase=0;return;}
 rig()?.sync(host,b);
 const fresh=scene!==b,oldRoster=roster,oldHand=hand,phaseBefore=bossPhase;
 if(fresh){clear();scene=b;bossPhase=0;zoom=0;lastBoss=null;oldRoster.clear();oldHand.clear();armor.clear();}
 lastBackground=String(src||'');lastArenaAt=Date.now();host.dataset.cineLowfx=blocked()?'true':'false';host.dataset.cineWeather=atmosphere(src,chapter);host.dataset.cineLowHp=wound(c?.run?.playerHp,maxHp)==='critical'?'true':'false';
 const actors=[...host.querySelectorAll('.new-enemy-item[data-target]')],next=new Set(),nextArmor=new Map();
 const boss=(b.enemies||[]).find(e=>e.type==='boss'&&e.alive&&e.hp>0);
 if(boss)lastBoss={name:boss.name||'Страж башни',index:boss.index};
 const heroClass=c?.classId,identity=rig()?.effectProfile(heroClass,c?.branch);if(identity){host.dataset.cineVisualClass=heroClass;host.style.setProperty('--cine-class-color',identity.color);}
 const phase=Math.max(0,n(boss?.phase));host.dataset.cinePhase=String(phase);bossPhase=phase;
 const field=host.querySelector('.new-battle-middle');if(field&&!field.querySelector('.tb-cine-atmosphere')){const air=d.createElement('i');air.className='tb-cine-atmosphere';air.setAttribute('aria-hidden','true');field.prepend(air);}if(zoom&&Date.now()-zoom<350&&!blocked()){host.classList.add('tb-cine-zoom');setTimeout(()=>host.classList.remove('tb-cine-zoom'),470);}
 if(fresh&&boss&&phase<=1){stats.intro++;if(!blocked()){host.classList.add('tb-cine-intro-active');setTimeout(()=>host.classList.remove('tb-cine-intro-active'),1400);}if(!bossEntrance(host,boss,field))banner(host.querySelector('.tb-boss-enemy .new-enemy-name')?.title||boss.name||'Страж башни','intro','#f5cd91');}
 else if(!fresh&&boss&&phase>phaseBefore&&phaseBefore>0){stats.phase++;banner('ФАЗА '+phase+' · '+(b.phaseNotice?.split(' · ')[1]||boss.name||'Босс'),'phase','#e2a5d9');const p=box(host.querySelector('.tb-boss-enemy'));if(p&&!blocked())add('ring',p,{width:Math.min(160,p.width),height:Math.min(160,p.width),color:'#e2a5d9',ms:780});}
 // Read actor geometry in one phase, then perform style/DOM writes. Mixing a
 // geometry read with each status/icon insertion forced repeated arena layout.
 const shadow=new Map();for(const a of actors){const art=a.querySelector('.new-enemy-img');if(art?.complete&&art.naturalWidth){const p=box(a),r=a.getBoundingClientRect();if(p)shadow.set(a,{width:Math.max(28,p.width*.61),top:p.top+p.height-r.top-6,p,r});}}
 for(const a of actors){const e=b.enemies.find(v=>n(v.index)===n(a.dataset.target));if(!e)continue;const key=e.index+'|'+String(e.id||e.mobId||e.name||e.role);next.add(key);
  a.dataset.cineWound=wound(e.hp,e.maxHp);
  const align=()=>{if(!a.isConnected)return;const p=box(a),r=a.getBoundingClientRect();if(p){a.style.setProperty('--cine-shadow-width',Math.max(28,p.width*.61)+'px');a.style.setProperty('--cine-shadow-top',(p.top+p.height-r.top-6)+'px');alignWound(a,p,r);}};
  const art=a.querySelector('.new-enemy-img'),measured=shadow.get(a);if(measured){a.style.setProperty('--cine-shadow-width',measured.width+'px');a.style.setProperty('--cine-shadow-top',measured.top+'px');alignWound(a,measured.p,measured.r);}else if(!art?.complete)art?.addEventListener('load',align,{once:true});
  if(a.dataset.cineWound==='healthy')a.querySelector('.tb-cine-wound-mark')?.remove();
  const armorNow=armorState(e),breakKind=armorTransition(armor.get(key),armorNow,armorContacts.has(String(e.index)));nextArmor.set(key,armorNow);
  a.dataset.cineArmor=armorNow.plateBroken?'broken':armorNow.shield>0?'guarded':'none';
  if(breakKind){stats.armorBreak++;if(!blocked()&&measured?.p){const p=measured.p,size=Math.round(clamp(Math.min(p.width,p.height)*.72,44,96));const effect=add('armor-break',p,{color:breakKind==='plate'?'#e7c894':'#acd9ff',width:size,height:size,ms:480});if(effect)effect.dataset.cineBreak=breakKind;}}
  a.dataset.cineStatus=[e.poison>0?'poison':'',e.bleed>0?'bleed':'',e.burn>0?'burn':''].filter(Boolean).join(' ');
  let btn=a.querySelector('.tb-cine-target-info');if(!btn){btn=d.createElement('button');btn.className='tb-cine-target-info';btn.type='button';btn.textContent='i';btn.setAttribute('aria-label','Информация: '+(e.name||'противник'));btn.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();detail(a,e);});a.querySelector('.tb-perspective-enemy-plate')?.append(btn);}
  if(!fresh&&!oldRoster.has(key)){const show=()=>{if(!a.isConnected||blocked())return;const p=box(a);if(p){stats.summon++;add('portal',{x:p.x,y:p.top+p.height*.85},{src:'./assets/ui/arena-tournament/timer.webp',width:100,height:100,color:'#c69af3',ms:750});a.classList.add('tb-cine-summoned');setTimeout(()=>a.classList.remove('tb-cine-summoned'),650);}};w.requestAnimationFrame(show);}
 }
 roster=next;armor=nextArmor;armorContacts.clear();w.TowerboundBossMotion?.sync(host,b);
 const nextHand=new Set(),cards=[...host.querySelectorAll('#cardHand [data-card-play]')];for(let i=0;i<cards.length;i++){const card=c?.hand?.[i],key=String(card?.instanceId||card?.uid||'')||String(card?.id||'')+'|'+i;nextHand.add(key);if(!fresh&&!oldHand.has(key)&&!blocked()){cards[i].classList.add('tb-cine-drawn');stats.draw++;}}
 hand=nextHand;
 w.TowerboundMobMotion?.sync(host);
}
function heroDefeat(character,fast=false){
 if(!isActive()||blocked()||!character)return false;
 const img=arena()?.querySelector('.new-hero-stage-img'),motion=rig();
 if(!img?.complete||!img.naturalWidth||!motion?.decorateHeroDefeat)return false;
 stopActorMotion(img);const frozen=motion.freezeSource?.(img);const bounds=box(img);motion.thawSource?.(img,frozen);
 if(!bounds?.src)return false;
 const factor=Math.min(1,220/bounds.width,340/bounds.height);
 const node=add('hero-defeat',{x:bounds.left+bounds.width/2,y:bounds.top+bounds.height/2},{width:bounds.width*factor,height:bounds.height*factor,ms:fast?420:820,color:'#edb498'});
 if(!node||!motion.decorateHeroDefeat(node,bounds.src,character.classId,character.branch,fast)){if(node)remove(node);return false;}
 return true;
}
function victory(overlay){if(!overlay||!lastBackground||Date.now()-lastArenaAt>15000)return false;overlay.classList.add('tb-cine-victory','tb-aaa-victory');if(lastBoss)overlay.dataset.aaaBossVictory='true';stats.victoryReveal++;const modal=overlay.querySelector('.tb-victory-modal');if(modal){const crest=d.createElement('img');crest.className='tb-aaa-victory-crest';crest.src='./assets/ui/main-menu/v2/swords-crossed.png';crest.alt='';crest.setAttribute('aria-hidden','true');modal.prepend(crest);for(const li of modal.querySelectorAll('.tb-victory-loot li:not(.is-empty)')){li.dataset.aaaAward='true';}}overlay.style.setProperty('--cine-victory-bg','url("'+lastBackground.replace(/["\\]/g,'')+'")');const ghost=[...live.keys()].filter(n=>n.classList.contains('tb-cine-ghost')).at(-1);for(const node of [...live.keys()])if(node!==ghost)remove(node);if(ghost)overlay.append(ghost);lastArenaAt=0;return true;}
function noteCast(){stats.cast++;}
function status(){return {...stats,active:live.size,canvas:0,maxNodes:cap};}
if(d){d.addEventListener('visibilitychange',()=>{if(d.hidden)clear()});w.addEventListener?.('pagehide',clear);w.matchMedia?.('(prefers-reduced-motion: reduce)')?.addEventListener?.('change',()=>{if(blocked())clear()});}
return Object.freeze({isActive,blocked,wound,criticalProfile,armorState,armorTransition,finishProfile,lossSegment,atmosphere,hit,reaction,banner,log,capture,accepted,endTurn,forecast,clearForecast,sync,heroDefeat,victory,clear,status,detail,noteCast});
});
