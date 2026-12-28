(function(w){
"use strict";
const english=()=>w.TowerboundLocale?.getLanguage?.()==='en'||w.document?.documentElement?.lang==='en';
const tr=(ru,en)=>english()?en:ru;
const tomes=[["Искра",2,40],["Лунная печать",5,25],["Змеиный глаз",7,20],["Гримуар Бездны",10,10],["Золотой феникс",5,5]];
const ranks=["common","rare","epic","legendary"],names=["Обычная","Редкая","Эпическая","Легендарная"];
// Original Russian Lira dialogue excerpts. Five per rarity, matched to assets/tomes/0..19.
const lines=["Это разминка.","Я пока присматриваюсь.","Самое важное ещё впереди.","Только не трать всё сразу.","Загляни в колоду, пока есть время.","Любопытно.","Теперь лучше.","Вот как?","Только без самоуверенности.","Выбирай осторожно.","Ну наконец-то.","Дерзко. Мне нравится.","Для тебя — пожалуйста.","Запомни это ощущение и повтори.","Я даже не начинала.","Лучшее предложение за сегодня.","Ты умеешь удивлять.","Иди дальше, пока удача на твоей стороне.","Сокровища!","Вот это мне нравится."];
const titlesEN=["Spark","Moon Seal","Serpent's Eye","Grimoire of the Abyss","Golden Phoenix"];
const namesEN=["Common","Rare","Epic","Legendary"];
// Subtitles for the existing twenty Russian recordings; ordering and audio
// identity are preserved exactly.
const linesEN=["Just a warm-up.","I'm still watching you.","The best is yet to come.","Just don't spend it all at once.","Check your deck while you have time.","Interesting.","Much better now.","Is that so?","Don't get overconfident.","Choose carefully.","Well, finally.","Bold. I like it.","For you, of course.","Remember that feeling and do it again.","I haven't even started.","The best offer today.","You know how to surprise me.","Keep going while luck is on your side.","Treasure!","Now that's more like it."];
const titleAt=i=>english()?titlesEN[i]:tomes[i][0];
const rankName=i=>english()?namesEN[i]:names[i];

function random(n){
 const buf=new Uint32Array(1),limit=4294967296-4294967296%n;
 do{w.crypto.getRandomValues(buf)}while(buf[0]>=limit);
 return buf[0]%n;
}
function draw(cards,roll=random){
 const x=roll(100),tier=x<40?0:x<65?1:x<85?2:x<95?3:4;
 const pool=cards.filter(c=>c&&c.id&&ranks.includes(c.rarity)&&!c.eliteTrophy&&!c.starter&&!["strike","defend","dash"].includes(c.id)&&!["curse","status"].includes(c.type)&&!c.effects?.unplayable);
 const gold=pool.filter(c=>c.rarity==="legendary");
 if(!pool.length||!gold.length)throw Error(tr("Каталог ещё загружается","The collection is still loading"));
 const size=tomes[tier][1],special=tier===4?roll(size):-1;
 const ids=Array.from({length:size},(_,i)=>{const a=i===special?gold:pool;return a[roll(a.length)].id});
 return {tier,ids};
}
function award(account,pack){
 const balance=account.diamonds;
 if(!Number.isSafeInteger(balance)||balance<10)throw Error(tr("Нужно 10 алмазов","You need 10 diamonds"));
 const owned=new Set(account.unlockedCards),copies={...account.tomeCopies};
 const items=pack.ids.map(id=>{
  const repeat=owned.has(id),count=(Number(copies[id])||0)+1;
  copies[id]=count;owned.add(id);return {id,repeat,count};
 });
 return {diamonds:balance-10,unlockedCards:[...owned],tomeCopies:copies,lastCardTome:{tier:pack.tier,items}};
}
const art=i=>'<span aria-hidden="true" class="tm-art tm-a'+i+'"></span>';
const count=n=>n+tr(n===2?' карты':' карт',' cards');
function markup(a){
 return '<section class="tm-shop"><header><small>'+tr('ТОРГОВЕЦ КАРТАМИ','CARD MERCHANT')+'</small><h2>'+tr('Тайная библиотека','Secret Library')+'</h2><div>'+tr('Алмазы','Diamonds')+' · <b data-tm-wallet>'+Number(a.diamonds||0)+'</b></div></header>'+
 '<div class="tm-shelf">'+[0,1,4,2,3].map(art).join("")+'</div>'+
 '<button type="button" class="tm-buy" data-tome-spin>'+tr('Крутить за 10 алмазов','Spin for 10 diamonds')+'</button>'+
 '<p>'+tr('Один случайный том за прокрутку. Карты всех классов попадают в общую коллекцию аккаунта. Возможны повторы, даже в одном томе.','One random tome per spin. Cards from all classes join your account-wide collection. Duplicates are possible, even within a tome.')+'</p>'+
 tomes.map(([,n,rate],i)=>'<div class="tm-row">'+art(i)+'<div><b>'+titleAt(i)+'</b><small>'+count(n)+(i===4?tr(' · минимум одна легендарная',' · at least one legendary'):'')+'</small></div><strong>'+rate+'%</strong></div>').join("")+
 '<p>'+tr('У каждой карты равный шанс выпадения. В «Золотом фениксе» одно место разыгрывается только среди легендарных. Повторы учитываются в счётчике томов. Лимит копий в колоде не меняется.','Each eligible card has an equal chance. In the Golden Phoenix, one slot is reserved for legendary cards. Duplicates count towards the tome counter. Deck copy limits stay unchanged.')+'</p>'+
 '<button type="button" class="tm-secondary" data-tome-last '+(a.lastCardTome?'':'hidden')+'>'+tr('Последний том','Last tome')+'</button></section>';
}
let activeDialog=null,closeActive=null,previous=-1;
function show({account,buy,describe,last,volume,refresh}){
 if(activeDialog?.isConnected||document.querySelector('.tm-dialog'))return;
 closeActive?.();
 const d=document.createElement("dialog");d.className="tm-dialog";d.setAttribute("aria-label",tr("Тайная библиотека","Secret Library"));activeDialog=d;
 let timer,sound,step=0,receipt,rows;
 const short=w.matchMedia("(prefers-reduced-motion: reduce)").matches;
 function hush(){if(sound){sound.pause();sound=null}}
 function close(){clearTimeout(timer);hush();d.remove();if(activeDialog===d){activeDialog=null;closeActive=null}document.removeEventListener('visibilitychange',hush)}
 closeActive=close;
 document.addEventListener('visibilitychange',hush);
 d.addEventListener("close",()=>{close();if(receipt&&!last)refresh()},{once:true});
 try{
  document.body.append(d);d.showModal();
  receipt=last?account.lastCardTome:buy();
  rows=receipt.items.map(item=>({...item,...describe(item.id)}));
  const title=titleAt(receipt.tier);
  const panel=(body,buttons)=>{d.innerHTML='<header><b>'+title+'</b><button type="button" aria-label="'+tr('Закрыть','Close')+'" data-tm="close">×</button></header><div class="tm-body">'+body+'</div><footer>'+buttons+'</footer>'};
  const btn=(id,label)=>'<button type="button" data-tm="'+id+'">'+label+'</button>';
  const badge=r=>'<small>'+r.hero+' · '+rankName(r.rank)+'</small><small>'+(r.repeat?tr('Повтор','Duplicate'):tr('Новая','New'))+tr(' · из томов ×',' · from tomes ×')+r.count+(r.stars?' · ★'+r.stars:'')+'</small>';
  function play(line){
   try{const gain=volume();if(d.isConnected&&d.open&&!document.hidden&&gain>0&&(w.TowerboundSpeech?.isLiraVoiceEnabled?.()??localStorage.getItem('tb_lira_voice_enabled')!=='0')){
    sound=new Audio('./assets/tomes/'+line+'.mp3?v=1822');sound.volume=gain*.82;sound.play().catch(()=>{});
   }}catch(_){}
  }
  function summary(){
   clearTimeout(timer);hush();
   if(!last&&step<rows.length)play(5*Math.max(...rows.slice(step).map(r=>r.rank))+Math.floor(Math.random()*5));
   panel('<h3>'+tr('В коллекции','Collection')+' · '+rows.length+'</h3>'+rows.map(r=>'<div class="tm-row tm-r'+r.rank+'"><img src="'+r.img+'" alt=""><div><b>'+r.name+'</b>'+badge(r)+'</div></div>').join(''),btn('close',tr('Готово','Done')));
  }
  function reveal(){
   hush();
   const r=rows[step++],base=5*r.rank;
   let line=base+Math.floor(Math.random()*5);if(line===previous)line=base+(line-base+1)%5;previous=line;
   panel('<div class="tm-show tm-r'+r.rank+'"><small>'+tr('КАРТА','CARD')+' '+step+' / '+rows.length+'</small><figure><img src="'+r.img+'" alt=""><figcaption>'+r.name+'</figcaption></figure>'+badge(r)+'<p>'+r.desc+'</p><blockquote>'+tr('Лира','Lira')+' · «'+(english()?linesEN[line]:lines[line])+'»</blockquote></div>',btn(step===rows.length?'all':'next',step===rows.length?tr('Итоги','Summary'):tr('Следующая карта','Next card'))+(step<rows.length?btn('all',tr('Открыть все','Open all')):''));
   play(line);
  }
  function book(){
   clearTimeout(timer);
   panel('<div class="tm-book">'+art(receipt.tier)+art(5)+'</div><h3>'+count(rows.length)+'</h3><p>'+tr('Карты уже сохранены на аккаунте.','Your cards have already been saved to your account.')+'</p>',btn('open',tr('Раскрыть том','Unseal tome'))+btn('all',tr('Открыть все','Open all')));
  }
  d.onclick=e=>{
   const action=e.target.closest('[data-tm]')?.dataset.tm;
   if(action==='close')d.close();
   if(action==='skip')book();
   if(action==='all')summary();
   if(action==='next')reveal();
   if(action==='open'){
    d.querySelector('footer').replaceChildren();d.querySelector('.tm-book').classList.add('tm-unseal');
    timer=setTimeout(()=>panel('<div class="tm-book">'+art(5)+'</div><h3>'+tr('Печать снята','Seal broken')+'</h3>',btn('next',tr('Открыть первую карту','Reveal first card'))+btn('all',tr('Открыть все','Open all'))),short?0:850);
   }
  };
  if(last){summary();return}
  document.querySelectorAll('[data-tm-wallet]').forEach(x=>x.textContent=account.diamonds);
  document.querySelectorAll('[data-tome-last]').forEach(x=>x.hidden=false);
  const strip=Array.from({length:34},(_,i)=>i===30?receipt.tier:Math.floor(Math.random()*5));
  panel('<h3>'+tr('Колесо томов','Tome wheel')+'</h3><div class="tm-window"><div class="tm-track">'+strip.map(i=>'<div>'+art(i)+'<small>'+count(tomes[i][1])+'</small></div>').join("")+'</div><p>'+tr('Алмазы','Diamonds')+' · '+account.diamonds+'</p>',btn('skip',tr('Пропустить','Skip')));
  d.querySelector('header b').textContent=tr('Тайная библиотека','Secret Library');
  const track=d.querySelector('.tm-track');
  // Paint the final position before starting the reward delay, including on mobile Safari.
  track.style.transition='none';
  let started;
  function roll(now){
   if(!d.open||!track.isConnected)return;
   if(started===undefined)started=now;
   const t=short?1:Math.min(1,Math.max(0,(now-started)/3800));
   const remaining=(1-t)**3;
   track.style.transform='translateX('+(-3050+2800*remaining)+'px)';
   if(t<1){requestAnimationFrame(roll);return}
   track.dataset.stopped='true';
   requestAnimationFrame(()=>{
    if(!d.open||!track.isConnected)return;
    timer=setTimeout(()=>{if(d.open&&track.isConnected)book()},500);
   });
  }
  track.style.transform='translateX(-250px)';
  requestAnimationFrame(roll);
 }catch(err){close();throw err}
}
w.TowerTomes={markup,draw,award,show};
})(window);
