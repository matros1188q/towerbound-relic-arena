(()=>{'use strict';if(window.__TB_JUICE_PWA_V1__)return;window.__TB_JUICE_PWA_V1__=true;
const $=s=>document.querySelector(s),PKEY='tb-juice-pwa-v1',CKEY='tb-daily-chest-v1';let prefs={music:.24,sfx:.55};try{prefs={...prefs,...JSON.parse(localStorage.getItem(PKEY)||'{}')}}catch(e){}
let ctx=null,nodes=[],timer=0,track='',enemyPrev=null,playerPrev=null;const game=()=>window.state||null;
function save(){try{localStorage.setItem(PKEY,JSON.stringify(prefs))}catch(e){console.warn('PWA preferences save failed',e)}}
let prior='';function autosave(){const s=game();if(!s)return;try{const v=JSON.stringify(s);if(v!==prior){prior=v;save()}}catch(e){}}
const modernAudioOwner=()=>!!window.TowerboundReworkReady||!!window.TowerboundGameAudio||document.body?.classList.contains('rpg-open');
function audio(){if(modernAudioOwner())return null;if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(C)ctx=new C()}return ctx}
function sfx(type){if(modernAudioOwner()||!prefs.sfx||document.hidden)return;const a=audio();if(!a)return;const t=a.currentTime,play=(hz,dur,vol,wave='sine',delay=0)=>{const o=a.createOscillator(),g=a.createGain();o.type=wave;o.frequency.value=hz;g.gain.setValueAtTime(.0001,t+delay);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol*prefs.sfx),t+delay+.012);g.gain.exponentialRampToValueAtTime(.0001,t+delay+dur);o.connect(g);g.connect(a.destination);o.start(t+delay);o.stop(t+delay+dur+.02)};if(type==='metal'){play(880,.2,.18,'triangle');play(1320,.18,.1,'sine',.07);play(420,.18,.08,'square',.13)}else if(type==='loot'){play(660,.18,.13);play(990,.24,.12,'sine',.1);play(1320,.3,.1,'sine',.2)}else if(type==='potion'){play(280,.16,.13);play(360,.2,.12,'triangle',.12);play(520,.23,.07,'sine',.23)}else play(520,.06,.06)}
function stopMusic(){nodes.forEach(n=>{try{n.stop?.();n.disconnect?.()}catch(e){}});nodes=[];clearInterval(timer);timer=0}
function music(which){if(modernAudioOwner()){if(nodes.length||timer)stopMusic();track='';return;}if(track===which)return;stopMusic();track=which;if(!prefs.music)return;const a=audio();if(!a)return;a.resume();const master=a.createGain();master.gain.value=prefs.music*.17;master.connect(a.destination);nodes.push(master);const notes=({menu:[110,165,220],ambient:[82.4,123.5,185],battle:[73.4,110,146.8]})[which]||[82,123,185];notes.forEach((hz,i)=>{const o=a.createOscillator(),g=a.createGain();o.type=i?'sine':'triangle';o.frequency.value=hz;g.gain.value=i?.06:.14;o.connect(g);g.connect(master);o.start();nodes.push(o,g)});timer=setInterval(()=>notes.forEach((hz,i)=>{const o=nodes[1+i*2];if(o?.frequency)o.frequency.setTargetAtTime(hz*(.99+Math.random()*.02),a.currentTime,2)}),2600)}
function updateMusic(){if(modernAudioOwner()){if(nodes.length||timer)stopMusic();track='';return;}const title=$('#titleScreen'),next=title&&!title.classList.contains('is-hidden')?'menu':(document.body.classList.contains('in-battle')||game()?.battle?'battle':'ambient');if(next!==track)music(next)}
function openSettings(){if($('#tbSettingsDialog'))return;const d=document.createElement('div');d.id='tbSettingsDialog';d.className='tb-juice-backdrop';d.innerHTML='<section class="tb-juice-modal" role="dialog" aria-modal="true"><button class="tb-juice-close" data-close>×</button><div class="tb-juice-kicker">TOWERBOUND · SYSTEM</div><h2>Настройки</h2><label class="tb-range-label">Громкость музыки <output id="tbMusicOut"></output><input id="tbMusic" type="range" min="0" max="1" step=".01"></label><label class="tb-range-label">Громкость эффектов <output id="tbSfxOut"></output><input id="tbSfx" type="range" min="0" max="1" step=".01"></label><button data-sound-test>Проверить звук</button><button class="tb-reset-button" data-reset>Сбросить прогресс</button><p class="tb-juice-note">Прогресс хранится в браузере на этом устройстве.</p></section>';document.body.append(d);const paint=()=>{$('#tbMusic').value=prefs.music;$('#tbSfx').value=prefs.sfx;$('#tbMusicOut').textContent=Math.round(prefs.music*100)+'%';$('#tbSfxOut').textContent=Math.round(prefs.sfx*100)+'%'};paint();d.addEventListener('input',e=>{if(e.target.id==='tbMusic'){prefs.music=+e.target.value;$('#tbMusicOut').textContent=Math.round(prefs.music*100)+'%';track='';updateMusic()}if(e.target.id==='tbSfx'){prefs.sfx=+e.target.value;$('#tbSfxOut').textContent=Math.round(prefs.sfx*100)+'%'}localStorage.setItem(PKEY,JSON.stringify(prefs))});d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.remove();if(e.target.closest('[data-sound-test]'))sfx('loot');if(e.target.closest('[data-reset]'))reset()})}
async function reset(){if(!await window.TowerboundDialog.ask("Сброс профиля","Продолжить",'Сбросить весь прогресс активного профиля?'))return;if(!await window.TowerboundDialog.ask("Удаление прогресса","Удалить",'Подтверди ещё раз: уровень, экипировка, карта и валюта будут удалены.'))return;const p=localStorage.getItem('towerbound-active-profile-v1')||'default';localStorage.removeItem('towerbound-profile-save-'+p);localStorage.removeItem('towerbound-save-v1');location.reload()}
function chest(){if($('#tbDailyChest'))return;const map=$('#routeMap');if(!map)return;const b=document.createElement('button');b.id='tbDailyChest';b.className='tb-daily-chest';b.innerHTML='<span class="tb-chest-icon">♜</span><span><b>ЕЖЕДНЕВНЫЙ СУНДУК</b><small id="tbChestStatus"></small></span><span class="tb-chest-arrow">↗</span>';map.insertAdjacentElement('afterend',b);b.addEventListener('click',openChest);const potion=document.createElement('button');potion.id='tbPotionUse';potion.className='tb-potion-use';potion.type='button';potion.addEventListener('click',usePotion);b.insertAdjacentElement('afterend',potion);paintChest()}
function paintChest(){const b=$('#tbDailyChest');if(!b)return;const last=Number(localStorage.getItem(CKEY)||0),left=86400000-(Date.now()-last),ready=left<=0;$('#tbChestStatus').textContent=ready?'Награда готова · открыть':'Следующий через '+Math.floor(Math.max(0,left)/3600000)+' ч '+Math.floor(Math.max(0,left)%3600000/60000)+' мин';b.disabled=!ready;b.classList.toggle('is-ready',ready);updatePotion()}
function updatePotion(){const b=$('#tbPotionUse'),s=game();if(!b||!s)return;const count=Math.max(0,Number(s.potions)||0);b.textContent='🧪 Использовать зелье · '+count;b.disabled=count<1||!!s.battle||s.hp>=s.maxHp}
function usePotion(){const s=game();if(!s||!s.potions||s.battle||s.hp>=s.maxHp)return;s.potions--;const before=s.hp;s.hp=Math.min(s.maxHp,s.hp+8);save();const hp=$('#hp');if(hp)hp.textContent=s.hp;updatePotion();sfx('potion');if(typeof window.TowerboundToast==='function')window.TowerboundToast('🧪 Зелье: +'+(s.hp-before)+' HP')}
function openChest(){const last=Number(localStorage.getItem(CKEY)||0);if(Date.now()-last<86400000)return paintChest();const s=game();if(!s)return;const n=Math.floor(Math.random()*3);let msg;if(n===0){const v=15+Math.floor(Math.random()*16);s.gold=(s.gold||0)+v;msg='+'+v+' серебра'}else if(n===1){s.potions=(s.potions||0)+1;s.hp=Math.min(s.maxHp,(s.hp||0)+8);msg='Зелье лечения'}else{const v=1+Math.floor(Math.random()*2);s.meta=s.meta||{};s.meta.essence=(s.meta.essence||0)+v;msg='+'+v+' материала для крафта'}localStorage.setItem(CKEY,String(Date.now()));save();sfx('loot');const b=$('#tbDailyChest');b.classList.add('is-opening');setTimeout(()=>b.classList.remove('is-opening'),850);$('#tbChestStatus').textContent='Получено: '+msg;updatePotion();setTimeout(paintChest,4000);window.dispatchEvent(new CustomEvent('tb:daily-reward',{detail:{message:msg}}))}
function shake(){const a=$('.arena');if(!a)return;a.classList.remove('tb-shake');void a.offsetWidth;a.classList.add('tb-shake');setTimeout(()=>a.classList.remove('tb-shake'),360)}
function floating(el,text,kind){const a=$('.arena');if(!a)return;const target=el&&a.contains(el)?el:($('.arena-stage')||a),r=target.getBoundingClientRect(),b=a.getBoundingClientRect(),n=document.createElement('span');n.className='tb-float '+kind;n.textContent=text;n.style.left=Math.max(5,Math.min(b.width-55,r.left-b.left+r.width/2-12))+'px';n.style.top=Math.max(12,r.top-b.top)+'px';a.append(n);setTimeout(()=>n.remove(),1100)}
function hpFx(){const enemy=$('#enemyHpText')||$('#enemyHp'),player=$('#hp'),read=e=>e?(e.textContent||'').trim():'';if(enemy){const v=read(enemy);if(enemyPrev!==null&&v!==enemyPrev){const x=+(enemyPrev.match(/\d+/)||[])[0],y=+(v.match(/\d+/)||[])[0];if(Number.isFinite(x)&&Number.isFinite(y)&&x!==y){const d=x-y;floating(enemy,(d>0?'−':'+')+Math.abs(d),$('#battlemsg')?.textContent?.toLowerCase().includes('крит')?'crit':'damage');if(d>0)shake()}}enemyPrev=v}if(player){const v=read(player);if(playerPrev!==null&&v!==playerPrev){const x=+(playerPrev.match(/\d+/)||[])[0],y=+(v.match(/\d+/)||[])[0];if(Number.isFinite(x)&&Number.isFinite(y)&&x!==y){const d=y-x;floating(player,(d>0?'+':'−')+Math.abs(d),d>0?'heal':'damage');if(d<0)shake()}}playerPrev=v}}
function pulse(){['#activeSkillBtn','#activeWardBtn','#activeDodgeBtn'].forEach(q=>{const b=$(q);if(b)b.classList.toggle('tb-ready-pulse',!b.disabled&&b.getAttribute('aria-disabled')!=='true')})}
function init(){ $('#tbSettingsOpen')?.addEventListener('click',()=>{openSettings();audio()?.resume();sfx('click')});chest();document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='mapHealBtn')sfx('potion');else if(b.matches('[data-buy],[data-fallback-buy],[data-stash-equip]'))sfx('loot');else if(b.id==='refineBtn'||b.matches('[data-refine]'))sfx('metal');else if(!b.closest('#tbSettingsDialog')&&b.id!=='tbDailyChest')sfx('click')},true);document.addEventListener('pointerdown',()=>{const a=audio();if(a?.state==='suspended')a.resume()},{once:true});const mo=new MutationObserver(()=>{chest();hpFx();pulse();updateMusic()});mo.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['disabled','class']});setInterval(autosave,1200);setInterval(paintChest,30000);setInterval(pulse,500);setInterval(updateMusic,1400);addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')save()});autosave();updateMusic();if(game()&&(game().mapStep>1||game().gold!==12||game().slots?.some(Boolean))){const n=document.createElement('div');n.className='tb-resume-note';n.innerHTML='<span>Сохранение найдено · прогресс восстановлен</span><button>Продолжить</button>';n.querySelector('button').onclick=()=>n.remove();document.body.append(n);setTimeout(()=>n.remove(),7000)}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
if('serviceWorker'in navigator&&location.protocol.startsWith('http')){
 const UPDATE_CHECK_MS=60*60*1000;
 let updateToast=null,registrationRef=null,controllerReloading=false,updateInProgress=false;
 const JUST_UPDATED_KEY='tb-pwa-just-updated';
 let justUpdated=false;
 try{justUpdated=sessionStorage.getItem(JUST_UPDATED_KEY)==='1';sessionStorage.removeItem(JUST_UPDATED_KEY)}catch(_){}
 const markUpdatedAndReload=()=>{try{sessionStorage.setItem(JUST_UPDATED_KEY,'1')}catch(_){}window.location.reload()};
 // When a new worker activates, reload once so the player immediately sees the new game version.
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(controllerReloading)return;
  controllerReloading=true;
  // never reload in the middle of a fight or an expedition: wait until the player is out of it
  const busy=()=>!!(document.querySelector('#cardHand,.tb-expedition-overlay,.tb-victory-overlay'));
  if(!busy()){markUpdatedAndReload();return}
  const iv=setInterval(()=>{if(!busy()){clearInterval(iv);markUpdatedAndReload()}},2000);
 });
 function offerReload(){
  if(updateToast||!document.body)return;
  const styleId='tb-pwa-update-style';
  if(!document.getElementById(styleId)){
   const style=document.createElement('style');style.id=styleId;
   style.textContent='#tbPwaUpdateToast{position:fixed;z-index:2147483647;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border:1px solid #e8c779;border-radius:14px;background:#171b2d;color:#fff1ce;box-shadow:0 12px 36px #0009;font:600 13px/1.35 system-ui,-apple-system,sans-serif}#tbPwaUpdateToast button{flex:0 0 auto;min-height:40px;padding:8px 12px;border:1px solid #ffe29a;border-radius:10px;background:linear-gradient(135deg,#d8ad62,#9e6d37);color:#21182a;font-weight:900}';
   document.head.append(style);
  }
  const toast=document.createElement('div');toast.id='tbPwaUpdateToast';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');
  const message=document.createElement('span');message.textContent='Доступно обновление всей игры: интерфейс, механики и ресурсы.';
  const button=document.createElement('button');button.type='button';button.textContent='Обновить всё';
  button.addEventListener('click',async()=>{
   if(updateInProgress)return;updateInProgress=true;
   button.disabled=true;button.textContent='Обновляем всё…';
   try{
    if(registrationRef)await registrationRef.update();
    const waiting=registrationRef?.waiting;
    if(waiting){
     waiting.postMessage({type:'TB_SKIP_WAITING'});
     button.textContent='Применяем обновление…';
     // controllerchange can be skipped when the worker already took over: reload anyway after a short wait
     setTimeout(markUpdatedAndReload,2500);
     return;
    }
    if(registrationRef?.installing){
     button.textContent='Загружаем новую версию…';
     const installing=registrationRef.installing;
     const activateWhenReady=()=>{
      if(registrationRef.waiting){
       registrationRef.waiting.postMessage({type:'TB_SKIP_WAITING'});
       button.textContent='Применяем обновление…';
       setTimeout(markUpdatedAndReload,2500);
      }
     };
     installing.addEventListener('statechange',activateWhenReady);
     activateWhenReady();
     return;
    }
    markUpdatedAndReload();
   }catch(error){
    console.warn('Towerbound update activation:',error);
    updateInProgress=false;button.disabled=false;button.textContent='Повторить обновление';
   }
  });
  toast.append(message,button);document.body.append(toast);updateToast=toast;
 }
 async function checkForUpdate(){
  if(!registrationRef||document.visibilityState==='hidden')return;
  try{await registrationRef.update()}catch(error){console.warn('Towerbound PWA update check:',error)}
 }
 async function registerPwaWorker(){
  try{
   registrationRef=await navigator.serviceWorker.register('./service-worker.js',{updateViaCache:'none'});
   // A new worker can reach "installed" before this listener is attached, so check the waiting slot right away too.
   const offerIfWaiting=()=>{if(registrationRef?.waiting&&navigator.serviceWorker.controller)offerReload()};
   registrationRef.addEventListener('updatefound',()=>{
    const installing=registrationRef.installing;
    if(installing)installing.addEventListener('statechange',offerIfWaiting);
    offerIfWaiting();
   });
   // Right after an update reload, a leftover waiting worker must not bring the banner back.
   if(registrationRef.waiting&&navigator.serviceWorker.controller&&!justUpdated)offerReload();
   checkForUpdate();
   setInterval(checkForUpdate,UPDATE_CHECK_MS);
   document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkForUpdate()});
  }catch(error){console.warn('PWA SW registration/update:',error)}
 }
 if(document.readyState==='complete')registerPwaWorker();
 else addEventListener('load',registerPwaWorker,{once:true});
}
})();