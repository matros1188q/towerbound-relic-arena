(()=>{'use strict';if(window.__TB_COMBAT_VISUALS__)return;window.__TB_COMBAT_VISUALS__=true;
const getRoot=()=>document.querySelector('#tbRpg .tb-v2');
const style=document.createElement('style');style.id='tb-combat-visuals-style';
style.textContent=[
'#tbRpg .tb-v2 .tb-arena{position:relative;isolation:isolate;background-image:linear-gradient(180deg,rgba(5,8,12,.25),rgba(5,8,12,.72)),var(--tb-arena-bg, url("./assets/chapters/image_2.jpeg"));background-size:cover;background-position:center;transition:background-position 1.2s ease}',
'#tbRpg .tb-v2 .tb-arena:before,#tbRpg .tb-v2 .tb-arena:after{content:"";position:absolute;inset:0;pointer-events:none;z-index:1;background-repeat:no-repeat;background-size:cover;transition:transform 1.2s ease}',
'#tbRpg .tb-v2 .tb-arena:before{background-image:linear-gradient(180deg,transparent,rgba(5,8,12,.25)),radial-gradient(ellipse at 50% 20%,rgba(100,130,150,.15),transparent 65%);transform:translateX(var(--tb-back-parallax,0px))}',
'#tbRpg .tb-v2 .tb-arena:after{background-image:linear-gradient(90deg,rgba(5,8,12,.3),transparent 25%,transparent 75%,rgba(5,8,12,.3));transform:translateX(var(--tb-front-parallax,0px))}',
'#tbRpg .tb-v2 .tb-arena>*{position:relative;z-index:2}',
'#tbRpg .tb-v2 .tb-enemy-focus.tb-hit-spark{animation:tb-hit-spark .2s ease-out}',
'#tbRpg .tb-v2 .tb-target-card.tb-death-dissolve{animation:tb-mob-death .55s ease-in forwards}',
'#tbRpg .tb-v2 .tb-panel-skill:not(:disabled){animation:tb-skill-ready 1.8s ease-in-out infinite alternate}',
'#tbRpg .tb-v2 .tb-profile-avatar img,#tbRpg .tb-v2 .tb-mini-avatar img{animation:tb-hero-idle 3.4s ease-in-out infinite}',
'#tbRpg .tb-v2.tb-low-hp:after{content:"";position:fixed;inset:0;z-index:999990;pointer-events:none;box-shadow:inset 0 0 60px 18px rgba(220,20,35,.72);animation:tb-low-hp 1.1s ease-in-out infinite alternate}',
'#tbRpg .tb-v2 .tb-boss-intro{position:fixed;inset:0;z-index:999999;display:grid;place-content:center;text-align:center;background:radial-gradient(ellipse,#34251d,#05070b 75%);animation:tb-boss-intro 2s ease forwards;pointer-events:none}',
'#tbRpg .tb-v2 .tb-boss-intro b{font:900 clamp(28px,7vw,64px) Georgia;color:#f1d18b;text-shadow:0 0 28px #b13b27}',
'#tbRpg .tb-v2 .tb-ancient-victory{position:fixed;inset:0;z-index:1000000;display:grid;place-content:center;justify-items:center;gap:10px;padding:28px 20px;text-align:center;overflow:hidden;pointer-events:none;background:radial-gradient(ellipse at 50% 46%,rgba(113,82,36,.92),rgba(16,13,24,.96) 48%,rgba(3,5,11,.98) 100%);animation:tb-ancient-victory-in 3.2s cubic-bezier(.2,.7,.2,1) forwards}',
'#tbRpg .tb-v2 .tb-ancient-victory.is-trial{background:radial-gradient(ellipse at 50% 46%,rgba(48,93,91,.92),rgba(14,22,34,.96) 48%,rgba(3,5,11,.98) 100%)}',
'#tbRpg .tb-v2 .tb-ancient-victory .tb-victory-rings{position:absolute;left:50%;top:45%;width:min(76vw,360px);aspect-ratio:1;transform:translate(-50%,-50%)}',
'#tbRpg .tb-v2 .tb-ancient-victory .tb-victory-rings i{position:absolute;inset:8%;border:1px solid #ffe4a0;border-radius:50%;box-shadow:0 0 22px #f4d18a66,inset 0 0 20px #f4d18a22;animation:tb-ancient-victory-ring 2.7s ease-out infinite}',
'#tbRpg .tb-v2 .tb-ancient-victory .tb-victory-rings i:nth-child(2){inset:20%;border-style:dashed;animation-delay:.22s}',
'#tbRpg .tb-v2 .tb-ancient-victory.is-trial .tb-victory-rings i{border-color:#91f4e3;box-shadow:0 0 22px #65e4d366,inset 0 0 20px #65e4d322}',
'#tbRpg .tb-v2 .tb-ancient-victory .tb-victory-sigil{position:relative;z-index:1;font:900 clamp(76px,18vw,128px)/1 Georgia;color:#fff0bf;text-shadow:0 0 22px #ffdb8b,0 0 60px #e9a94b;animation:tb-ancient-victory-sigil 2.5s cubic-bezier(.16,.8,.2,1) both}',
'#tbRpg .tb-v2 .tb-ancient-victory.is-trial .tb-victory-sigil{color:#c5fff3;text-shadow:0 0 22px #80f4df,0 0 60px #47c8c0}',
'#tbRpg .tb-v2 .tb-ancient-victory small{position:relative;z-index:1;color:#f6d994;font:900 10px/1.4 system-ui;letter-spacing:.28em}',
'#tbRpg .tb-v2 .tb-ancient-victory h2{position:relative;z-index:1;margin:0;color:#fff3d0;font:900 clamp(21px,5vw,34px)/1.15 Georgia;letter-spacing:.08em;text-shadow:0 3px 18px #000}',
'#tbRpg .tb-v2 .tb-ancient-victory p{position:relative;z-index:1;margin:0;color:#e6d7b6;font:800 11px/1.5 system-ui;letter-spacing:.16em}',
'#tbRpg .tb-v2 .tb-weather{position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden}',
'#tbRpg .tb-v2 .tb-weather i{position:absolute;top:-12%;left:var(--x);font-size:var(--s);opacity:var(--o);animation:tb-weather-fall var(--d) linear infinite}',
'#tbRpg .tb-v2 .tb-combat-status{position:absolute;z-index:15;top:18%;left:50%;transform:translateX(-50%);font-size:22px;animation:tb-status-rise 1.1s ease-out forwards;pointer-events:none}',
'#tbRpg .tb-v2 .tb-ultimate-dark{position:fixed;inset:0;z-index:999998;background:rgba(0,0,0,.78);pointer-events:none;animation:tb-ultimate-dim 1s ease-out forwards}',
'#tbRpg .tb-v2 .new-hero-side.tb-ancient-proc{z-index:4;animation:tb-ancient-proc-pulse .82s cubic-bezier(.2,.8,.2,1)}',
'#tbRpg .tb-v2 .new-hero-side.tb-ancient-proc-critical{--tb-proc-color:#fff0a5;filter:drop-shadow(0 0 22px #ffe58c)}',
'#tbRpg .tb-v2 .new-hero-side.tb-ancient-proc-block{--tb-proc-color:#80ddff;filter:drop-shadow(0 0 22px #61cfff)}',
'#tbRpg .tb-v2 .new-hero-side.tb-ancient-proc-magic{--tb-proc-color:#c5a2ff;filter:drop-shadow(0 0 24px #aa7bff)}',
'#tbRpg .tb-v2 .new-enemy-item.tb-ancient-target-proc{position:relative;z-index:6;animation:tb-ancient-target-hit .72s ease-out}',
'#tbRpg .tb-v2 .new-enemy-item.tb-ancient-target-proc .tb-ancient-proc-burst{top:48%;width:115%;height:115%}',
'@keyframes tb-ancient-target-hit{0%{transform:scale(1);filter:brightness(1)}22%{transform:scale(1.09);filter:brightness(2.2) drop-shadow(0 0 18px #fff0a5)}100%{transform:scale(1);filter:brightness(1)}}',
'#tbRpg .tb-v2 .new-hero-side.tb-ancient-proc .tb-ancient-orbit{animation:tb-ancient-proc-orbit .82s ease-out}',
'#tbRpg .tb-v2 .tb-ancient-proc-burst{position:absolute;z-index:8;left:50%;top:42%;width:100%;height:100%;transform:translate(-50%,-50%);pointer-events:none;color:var(--tb-proc-color);filter:drop-shadow(0 0 12px var(--tb-proc-color));animation:tb-ancient-burst-in var(--tb-proc-duration,850ms) ease-out forwards}',
'#tbRpg .tb-v2 .tb-ancient-proc-burst b{position:absolute;left:50%;top:42%;font:900 calc(27px + var(--tb-proc-tier)*5px)/1 Georgia;transform:translate(-50%,-50%);animation:tb-ancient-glyph var(--tb-proc-duration,850ms) ease-out forwards}',
'#tbRpg .tb-v2 .tb-ancient-proc-burst small{position:absolute;left:50%;top:62%;white-space:nowrap;font:900 8px/1 system-ui;letter-spacing:.2em;color:var(--tb-proc-color);text-shadow:0 2px 8px #000;transform:translateX(-50%);animation:tb-ancient-label var(--tb-proc-duration,850ms) ease-out forwards}',
'#tbRpg .tb-v2 .tb-ancient-proc-ring{position:absolute;left:50%;top:44%;width:58%;aspect-ratio:1;border:2px solid var(--tb-proc-color);border-radius:50%;box-shadow:0 0 16px var(--tb-proc-color),inset 0 0 12px var(--tb-proc-color);transform:translate(-50%,-50%) scale(.25);animation:tb-ancient-ring-burst var(--tb-proc-duration,850ms) cubic-bezier(.12,.8,.2,1) forwards}',
'#tbRpg .tb-v2 .tb-ancient-proc-ring:nth-child(2){width:78%;border-style:dashed;animation-delay:65ms}',
'@keyframes tb-ancient-burst-in{0%{opacity:0;transform:translate(-50%,-50%) scale(.65)}20%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(1.16)}}',
'@keyframes tb-ancient-glyph{0%{opacity:0;transform:translate(-50%,-20%) scale(.3) rotate(-25deg)}28%{opacity:1;transform:translate(-50%,-50%) scale(1.2) rotate(0)}100%{opacity:0;transform:translate(-50%,-100%) scale(.82)}}',
'@keyframes tb-ancient-label{0%,25%{opacity:0;transform:translate(-50%,8px)}45%{opacity:1}100%{opacity:0;transform:translate(-50%,-14px)}}',
'@keyframes tb-ancient-ring-burst{0%{opacity:0;transform:translate(-50%,-50%) scale(.22) rotate(0)}22%{opacity:.95}100%{opacity:0;transform:translate(-50%,-50%) scale(1.65) rotate(125deg)}}',
'@media(prefers-reduced-motion:reduce){#tbRpg .tb-v2 .tb-ancient-proc-burst,#tbRpg .tb-v2 .tb-ancient-proc-burst *{animation:none!important;opacity:0!important}}',
'@keyframes tb-ultimate-dim{0%{opacity:0}18%{opacity:1}100%{opacity:0}}',
'@keyframes tb-ancient-proc-pulse{0%{transform:scale(1);filter:brightness(1)}24%{transform:scale(1.055);filter:brightness(1.8) drop-shadow(0 0 18px var(--tb-proc-color,#fff))}100%{transform:scale(1);filter:brightness(1)} }',
'@keyframes tb-ancient-proc-orbit{0%{opacity:.65;transform:scale(.8) rotate(0)}45%{opacity:1;transform:scale(1.28) rotate(110deg)}100%{opacity:.85;transform:scale(1) rotate(220deg)}}',
'@keyframes tb-hit-spark{0%{filter:brightness(1)}30%{filter:brightness(3) saturate(0);box-shadow:0 0 0 5px #fff,0 0 38px #fff}100%{filter:brightness(1)}}',
'@keyframes tb-mob-death{to{opacity:0;transform:scale(.72) rotate(-4deg);filter:blur(4px)}}',
'@keyframes tb-skill-ready{from{box-shadow:0 0 0 1px #e6c77c22}to{box-shadow:0 0 17px #e6c77c77}}',
'@keyframes tb-hero-idle{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}',
'@keyframes tb-low-hp{to{opacity:.25}}',
'@keyframes tb-boss-intro{0%{opacity:0}10%,80%{opacity:1}100%{opacity:0;visibility:hidden}}',
'@keyframes tb-ancient-victory-in{0%{opacity:0;backdrop-filter:blur(0)}12%,78%{opacity:1;backdrop-filter:blur(7px)}100%{opacity:0;backdrop-filter:blur(0);visibility:hidden}}',
'@keyframes tb-ancient-victory-ring{0%{transform:scale(.5) rotate(0);opacity:0}18%{opacity:.8}100%{transform:scale(1.35) rotate(135deg);opacity:0}}',
'@keyframes tb-ancient-victory-sigil{0%{opacity:0;transform:translateY(25px) scale(.45) rotate(-25deg)}25%{opacity:1;transform:translateY(0) scale(1.08) rotate(0)}72%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.16)}}',
'@keyframes tb-weather-fall{to{transform:translate3d(-15vw,120vh,0) rotate(180deg)}}',
'@keyframes tb-status-rise{0%{opacity:0;transform:translate(-50%,12px) scale(.8)}20%{opacity:1}100%{opacity:0;transform:translate(-50%,-48px) scale(1.1)}}'
].join(String.fromCharCode(10));document.head.appendChild(style);
const host=document.getElementById('tbRpg');
const refs={root:null,arena:null,stageNode:null,playerHp:null,enemyHpBars:[],defeatedCards:[],enemyTitle:null,focus:null,focusHp:null};
const TRANSIENT_SELECTOR='.tb-combat-status,.tb-boss-intro,.tb-ultimate-dark,.tb-weather,.tb-ancient-proc-burst,.tb-ancient-victory';
const STRUCTURE_SELECTOR='.tb-v2,.tb-arena,.tb-arena-top,.tb-battle-hero,.tb-enemy-title,.tb-enemy-focus,.tb-healthbar,.tb-target-card,.new-enemy-item';
let stageText='',stageSeen=0,bossSeen='',focusHpWidth='',scheduled=false;
const pending={structure:false,stage:false,boss:false,ultimate:false};
function queryRoot(){return host?.querySelector('.tb-v2')||null;}
function matchesOrContains(node,selector){
 if(!node||node.nodeType!==1)return false;
 if(node.matches?.(TRANSIENT_SELECTOR))return false;
 return !!(node.matches?.(selector)||node.querySelector?.(selector));
}
function stageNumber(){
 const text=refs.stageNode?.textContent||'';
 if(text===stageText)return stageSeen;
 stageText=text;
 const match=text.match(/ЭТАП\\s+(\\d+)/i);
 stageSeen=Number(match?.[1]||0);
 return stageSeen;
}
function applyChapterWeather(stage){
 const arena=refs.arena;if(!arena||!stage)return;
 const chapter=Math.floor((stage-1)/50)%3;
 if(arena.dataset.tbWeatherChapter===String(chapter))return;
 arena.querySelector('.tb-weather')?.remove();
 const layer=document.createElement('div');layer.className='tb-weather';
 const icons=chapter===0?['❄','✧']:chapter===1?['◆','✦']:['╱','💧'];
 for(let i=0;i<16;i++){
  const particle=document.createElement('i');particle.textContent=icons[i%icons.length];
  particle.style.setProperty('--x',Math.random()*100+'%');
  particle.style.setProperty('--s',8+Math.random()*12+'px');
  particle.style.setProperty('--o',String(.12+Math.random()*.3));
  particle.style.setProperty('--d',3+Math.random()*5+'s');
  particle.style.animationDelay=-Math.random()*7+'s';layer.appendChild(particle);
 }
 arena.appendChild(layer);arena.dataset.tbWeatherChapter=String(chapter);
}
function updateStage(){
 const stage=stageNumber(),arena=refs.arena;if(!arena||!stage)return;
 applyChapterWeather(stage);
 if(arena.dataset.tbStageVisual===String(stage))return;
 arena.style.backgroundPosition=(stage%2?'53%':'47%')+' center';
 arena.style.setProperty('--tb-back-parallax',stage%2?'-8px':'8px');
 arena.style.setProperty('--tb-front-parallax',stage%2?'22px':'-22px');
 arena.dataset.tbStageVisual=String(stage);
}
function updateBossIntro(){
 const title=refs.enemyTitle,root=refs.root;if(!root)return;
 const name=(title?.textContent||'').trim();
 if(!name||!/босс|хранитель/i.test(name)){bossSeen='';return;}
 const key=name+':'+stageNumber();if(key===bossSeen)return;
 bossSeen=key;
 const intro=document.createElement('div');intro.className='tb-boss-intro';
 intro.innerHTML='<small>ПРИБЛИЖАЕТСЯ БОСС</small><b></b>';
 intro.querySelector('b').textContent=name;root.appendChild(intro);
 setTimeout(()=>intro.remove(),2100);
}
function updatePlayerHp(){
 const root=refs.root,bar=refs.playerHp;if(!root)return;
 if(!bar){root.classList.remove('tb-low-hp');return;}
 const width=parseFloat(bar.style.width);
 root.classList.toggle('tb-low-hp',(Number.isFinite(width)?width:100)<20);
}
function updateEnemyHp(bar,animate=false){
 if(!bar?.isConnected)return;
 const width=parseFloat(bar.style.width),value=Number.isFinite(width)?width:100;
 const color=value>60?'linear-gradient(90deg,#278e54,#64d88a)':value>25?'linear-gradient(90deg,#b58a24,#f1d45b)':'linear-gradient(90deg,#8e1726,#ff4b58)';
 if(bar.dataset.tbHpColor!==color){bar.dataset.tbHpColor=color;bar.style.background=color;}
 if(animate&&bar===refs.focusHp){
  const next=bar.style.width||'';
  if(focusHpWidth!==''&&next!==focusHpWidth){
   const focus=refs.focus;
   if(focus){
    focus.classList.remove('tb-hit-spark');void focus.offsetWidth;focus.classList.add('tb-hit-spark');
    setTimeout(()=>focus.classList.remove('tb-hit-spark'),220);
   }
  }
  focusHpWidth=next;
 }
}
function updateDefeatedCard(card){
 if(card?.isConnected&&card.classList.contains('defeated')&&!card.classList.contains('tb-death-dissolve'))card.classList.add('tb-death-dissolve');
}
function updateUltimate(){
 const root=refs.root,arena=refs.arena;
 if(!root||!arena||!arena.classList.contains('tb-fx-ultimate')||root.querySelector('.tb-ultimate-dark'))return;
 const dark=document.createElement('div');dark.className='tb-ultimate-dark';root.appendChild(dark);
 setTimeout(()=>dark.remove(),1050);
}
function refreshStructure(){
 const root=queryRoot();
 if(!root){refs.root=null;refs.arena=null;refs.stageNode=null;refs.playerHp=null;refs.enemyHpBars=[];refs.defeatedCards=[];refs.enemyTitle=null;refs.focus=null;refs.focusHp=null;stageText='';stageSeen=0;bossSeen='';focusHpWidth='';return;}
 const rootChanged=root!==refs.root;
 refs.root=root;
 refs.arena=root.querySelector('.tb-arena');
 refs.stageNode=root.querySelector('.tb-arena-top');
 refs.playerHp=root.querySelector('.tb-battle-hero .tb-healthbar span');
 refs.enemyHpBars=Array.from(root.querySelectorAll('.tb-healthbar.enemy span,.tb-target-hp i'));
 refs.defeatedCards=Array.from(root.querySelectorAll('.tb-target-card.defeated'));
 refs.enemyTitle=root.querySelector('.tb-enemy-title');
 refs.focus=root.querySelector('.tb-enemy-focus');
 refs.focusHp=refs.focus?.querySelector('.tb-healthbar.enemy span')||null;
 if(rootChanged){stageText='';stageSeen=0;bossSeen='';focusHpWidth='';}
 updateStage();updatePlayerHp();
 refs.enemyHpBars.forEach(bar=>updateEnemyHp(bar,false));
 refs.defeatedCards.forEach(updateDefeatedCard);
 if(refs.focusHp)focusHpWidth=refs.focusHp.style.width||'';
 updateBossIntro();updateUltimate();
}
function update(options={}){
 if(options.structure)refreshStructure();
 const root=refs.root;if(!root)return;
 if(options.stage)updateStage();
 if(options.boss)updateBossIntro();
 if(options.ultimate)updateUltimate();
}
function scheduleUpdate(options={}){
 pending.structure=pending.structure||!!options.structure;
 pending.stage=pending.stage||!!options.stage;
 pending.boss=pending.boss||!!options.boss;
 pending.ultimate=pending.ultimate||!!options.ultimate;
 if(scheduled)return;
 scheduled=true;
 const run=()=>{
  scheduled=false;
  const next={structure:pending.structure,stage:pending.stage,boss:pending.boss,ultimate:pending.ultimate};
  pending.structure=pending.stage=pending.boss=pending.ultimate=false;
  update(next);
 };
 if(typeof requestAnimationFrame==='function')requestAnimationFrame(run);else setTimeout(run,32);
}
function onMutations(records){
 let structure=false,stage=false,boss=false,ultimate=false;
 for(const record of records){
  if(record.type==='childList'){
   const changed=[...record.addedNodes,...record.removedNodes];
   if(changed.some(node=>matchesOrContains(node,STRUCTURE_SELECTOR))){structure=true;continue;}
   if(refs.stageNode&&(record.target===refs.stageNode||refs.stageNode.contains(record.target)))stage=true;
   if(refs.enemyTitle&&(record.target===refs.enemyTitle||refs.enemyTitle.contains(record.target)))boss=true;
   continue;
  }
  const target=record.target;
  if(record.type==='characterData'){
   const parent=target.parentElement;
   if(parent?.closest('.tb-arena-top'))stage=true;
   if(parent?.closest('.tb-enemy-title'))boss=true;
   continue;
  }
  if(record.type!=='attributes'||target.nodeType!==1)continue;
  if(target===refs.playerHp){updatePlayerHp();continue;}
  if(refs.enemyHpBars.includes(target)){updateEnemyHp(target,true);continue;}
  if(target.matches?.('.tb-target-card')&&record.attributeName==='class'){updateDefeatedCard(target);continue;}
  if(target===refs.enemyTitle){boss=true;continue;}
  if(target===refs.stageNode){stage=true;continue;}
  if(target===refs.arena&&record.attributeName==='class')ultimate=true;
  if(target===refs.root&&record.attributeName==='data-screen')structure=true;
 }
 if(structure||stage||boss||ultimate)scheduleUpdate({structure,stage,boss,ultimate});
}
const observer=new MutationObserver(onMutations);
if(host){observer.observe(host,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['style','class','data-screen']});scheduleUpdate({structure:true});}
else{
 const mountObserver=new MutationObserver(()=>{
  const mounted=document.getElementById('tbRpg');
  if(!mounted)return;
  mountObserver.disconnect();observer.observe(mounted,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['style','class','data-screen']});
  scheduleUpdate({structure:true});
 });
 mountObserver.observe(document.documentElement,{childList:true,subtree:true});
}
document.addEventListener('tb:combat-status',event=>{
 const arena=refs.arena;if(!arena)return;
 const node=document.createElement('b');node.className='tb-combat-status';node.textContent=event.detail?.text||'☠';arena.appendChild(node);
 setTimeout(()=>node.remove(),1150);
});
window.TowerboundCombatVisuals={
 status:text=>document.dispatchEvent(new CustomEvent('tb:combat-status',{detail:{text}})),
 refresh:()=>scheduleUpdate({structure:true})
};
scheduleUpdate({structure:true});
})();