(function(){
"use strict";
const ranks=['Обычный','Редкий','Эпический','Легендарный','Богоподобный'],
houses=['Хижина у огня','Олений двор','Обитель звёзд','Львиный чертог','Небесный дворец'],
points=[5,12,25,50,100],caps=[8,14,22,32,45],goals=[40,120,300,700,1500],
floors=[0,20,60,120,200],levels=[0,30,100,260,650],max=[[0,0,0],[0,0,0],[3,0,0],[5,3,0],[8,5,5]];
const valid=(x,n)=>Number.isInteger(x)&&x>=0&&x<n;
const peak=s=>Math.max(0,...s.characters.map(h=>Number(h.progress?.highestEver)||0));
function model(s,guest){
 const raw=guest||s.account.hearth1||{items:[[0,0,25,70],[2,0,50,80],[4,0,76,70]]};
 const floor=peak(s),rank=valid(raw.rank,5)?raw.rank:0,items=[],seen=new Set();
 const unlocked=id=>floor>=need(id);
 for(const a of Array.isArray(raw.items)?raw.items:[]){
  if(!Array.isArray(a))continue;
  const [id,r,x,y]=a;
  if(!valid(id,100)||seen.has(id)||!valid(r,rank+1)||!valid(x,101)||!valid(y,101)||items.length>=caps[rank]||items.filter(i=>i[1]===r).length>=slots(rank,r))continue;
  seen.add(id);items.push([id,r,x,y]);
 }
 const score=items.reduce((v,[i])=>v+points[Math.floor(i/20)],0);
 const bonus=max[rank].map(v=>Math.floor(v*Math.min(1,score/goals[rank])*100)/100);
 return {rank,items,score,bonus,unlocked,floor};
}
function need(id){return [0,20,60,120,200][Math.floor(id/20)]+Math.max(0,id%20-4)*2}
function slots(k,r){return [[8],[8,6],[8,7,7],[8,8,8,8],[9,9,9,9,9]][k][r]}
globalThis.TBHearth={model,bonus:s=>model(s).bonus};
if(typeof document==='undefined')return;
const rooms=['Гостиная','Спальня','Библиотека','Зал славы','Обсерватория'];
const ui=new WeakMap();
const positions=[[24,65],[76,65],[50,84],[50,60],[35,76],[65,76],[15,72],[85,72],[50,72]];
function freeSpot(items){
 return positions.find(([x,y])=>!items.some(a=>Math.abs(a[2]-x)<7&&Math.abs(a[3]-y)<6))||[50,70];
}
const activities=[
 ['У камина',[5,7,12],'«В такой вечер можно и отложить поход до утра.»'],
 ['За чтением',[3],'«Здесь на полях кто-то нарисовал карту Башни.»'],
 ['За столом',[2],'«Садись. Я как раз собирался рассказать о последнем походе.»'],
 ['Музыка',[17],'«Слышишь? Даже эхо в этих стенах звучит иначе.»'],
 ['Алхимия',[19,16],'«Только не трогай колбу. В прошлый раз пришлось менять потолок.»']
];
function residents(s,k){
 const list=s.account.hearth1?.residents;
 return s.characters.map((h,i)=>{
  const prior=Array.isArray(list)?list.find(a=>a?.id===h.id):null;
  return {id:h.id,room:valid(prior?.room,k+1)?prior.room:i%(k+1),task:valid(prior?.task,activities.length)?prior.task:-1};
 });
}
function init(node){
 const ctx=ui.get(node);if(!ctx)return;
 const {engine,hero,pet,esc,save}=ctx,s=engine.state;
 let room=0,mode='Жители',tier=0,chosen=-1,guest=null,message='',person=-1,talk=0;
 const button=(key,label,attr='')=>'<button type="button" data-house="'+key+'" '+attr+'>'+label+'</button>';
 let undo=null;
 function commit(rank,items,people,remember=false){

  if(guest)return;
  const old=s.account.hearth1;
  const before=model(s);
  const oldPeople=residents(s,before.rank);
  s.account.hearth1={rank,items,residents:people||oldPeople};
  let ok=false;
  try{ok=save()}catch{}
  if(!ok){s.account.hearth1=old;chosen=-1;message='Не удалось сохранить обстановку';}
  else undo=remember?{items:before.items,room,people:oldPeople}:null;
  draw();
 }
 function draw(){
  const m=model(s,guest),{rank:k,items,score,bonus:b}=m;
  const local=items.filter(a=>a[1]===room),edit=mode==='Мебель'&&!guest;
  const people=residents(s,k);
  const heroes=guest?[]:s.characters.filter((h,i)=>people[i].room===room);
  const active=i=>{const task=activities[people[i]?.task];return task&&local.some(a=>task[1].includes(a[0]%20))?task:null};
  const v=engine.accountRefugeView(),pets=guest?[]:v.familiars.filter((h,i)=>i%(k+1)===room);
  const row=(a,key,n)=>a.map((t,i)=>button(key+i,t,'aria-pressed="'+(i===n)+'"')).join('');
  let html='<div class="hh-title">'+houses[k]+'</div><div>'+ranks[k]+' · Уют '+score+' / '+goals[k]+'</div><progress max="'+goals[k]+'" value="'+score+'"></progress>';
  if(k>=2)html+='<div>Опыт +'+b[0]+'%'+(k>=3?' · Добыча +'+b[1]+'%':'')+(k===4?' · Серебро +'+b[2]+'%':'')+'</div>';
  if(k)html+='<div class="hh-row">'+row(rooms.slice(0,k+1),'r',room)+'</div>';
  html+='<div class="hh-stage" style="background-position:'+k%2*100+'% '+Math.floor(k/2)*50+'%">';
  local.forEach(([id,r,x,y])=>html+=button('i'+id,icon(id),'aria-label="'+name(id)+'" class="hh-object '+(edit?'hh-move ':'')+(chosen===id?'hh-on':'')+'" style="left:'+x+'%;top:'+y+'%;z-index:'+y+'"'));
  if(!edit){
   heroes.forEach((h,i)=>html+=button('h'+s.characters.indexOf(h),'<img src="'+esc(hero(h))+'" alt="'+esc(h.name)+'">','class="hh-hero '+(active(s.characters.indexOf(h))?'hh-busy':'')+'" style="left:'+[[32,62,47,19,77,52][i]||50]+'%;top:'+([72,67,60,75,74,87][i]||75)+'%"'));
   pets.forEach((f,i)=>html+=button('p'+i,'<img alt="'+esc(f.name)+'" src="'+esc(pet(f))+'">','class="hh-pet" style="left:'+(29+i*10)+'%;top:'+(80+i%2*7)+'%;animation-delay:-'+i+'s"'));
  }
  html+='</div>';
  if(guest)html+='В гостях · '+button('exit','Домой')+row([], '',0);
  else{
   html+='<nav>'+['Жители','Мебель','Дом','Гости'].map(t=>button(t,t,'aria-pressed="'+(mode===t)+'"')).join('')+'</nav>';
   html+='<div role="status">'+esc(message)+'</div>';
   if(mode==='Жители'){
    html+='<div class="hh-row">'+heroes.map(h=>button('h'+s.characters.indexOf(h),esc(h.name))).join('')+button('l','Лира')+'</div>';
    const h=s.characters[person];
    if(h)html+='<div>'+esc(h.name)+' · Ур. '+Number(h.level)+'</div>'+button('say','Поговорить')+' <button type="button" data-pick="'+esc(h.id)+'">Выбрать героя</button>';
    else if(!message)html+=heroes.length?'Коснись героя или фамильяра':'Назначь героя сюда из другой комнаты';
    if(h){
     if(k)html+='<div class="hh-row">'+rooms.slice(0,k+1).map((t,i)=>i===room?'':button('live'+i,'Перейти · '+t)).join('')+'</div>';
     html+='<div class="hh-row">'+activities.map(([label,ids],i)=>local.some(a=>ids.includes(a[0]%20))?button('job'+i,label,'aria-pressed="'+(people[person].task===i)+'"'):'').join('')+'</div>';
     if(active(person))html+='<div>'+active(person)[0]+'</div>';
     else html+='<small>Для занятий поставь стол, камин, шкаф, арфу или котёл</small>';
    }
   }
   if(edit){
    html+='<div>'+rooms[room]+' · '+local.length+'/'+slots(k,room)+' · Перетащи предмет пальцем</div>';
    if(undo)html+=button('undo','Отменить');
    if(chosen>=0&&items.some(a=>a[0]===chosen)){
     if(k)html+='<div class="hh-row">'+rooms.slice(0,k+1).map((t,i)=>i===room?'':button('move'+i,'В комнату · '+t)).join('')+'</div>';
     html+=name(chosen)+' · +'+points[Math.floor(chosen/20)]+' '+button('remove','Убрать');}
    html+='<div class="hh-row">'+row(ranks,'t',tier)+'</div><div class="hh-grid" data-tier="'+tier+'">';
    for(let id=tier*20;id<(tier+1)*20;id++){
     const a=items.find(i=>i[0]===id);
     html+=button('a'+id,icon(id)+names[id%20]+'<small>'+(a?rooms[a[1]]:m.unlocked(id)?'+'+points[tier]+' уюта':'Этаж '+need(id))+'</small>',!a&&!m.unlocked(id)?'disabled':chosen===id?'aria-pressed=true':'');
    }
    html+='</div>';
   }
   if(mode==='Дом'){
    html+='Лучший этаж аккаунта · '+m.floor+'<br>Уют дают только расставленные предметы. Бонусы с эпического ранга растут до заполнения шкалы.';
    if(k<4)html+='<p>'+houses[k+1]+' · этаж '+floors[k+1]+' · уют '+levels[k+1]+'</p>'+button('upgrade','Улучшить дом',m.floor>=floors[k+1]&&score>=levels[k+1]?'':'disabled');
   }
   if(mode==='Гости')html+='<p>Поделись обстановкой без данных аккаунта. Гости увидят копию дома.</p><textarea aria-label="Код дома" placeholder="Вставь код друга"></textarea>'+button('share','Мой код')+button('visit','В гости');
  }
  const scrolls=Array.from(node.querySelectorAll?.('.hh-row')||[],el=>el.scrollLeft);
  const grid=node.querySelector?.('.hh-grid'),offset=grid?.scrollTop||0;
  node.innerHTML=html;
  const next=node.querySelector?.('.hh-grid');if(next&&grid?.dataset?.tier===String(tier))next.scrollTop=offset;
  node.querySelectorAll?.('.hh-row').forEach((el,i)=>{el.scrollLeft=scrolls[i]||0;const on=el.querySelector('[aria-pressed=true]');if(on)el.scrollLeft=on.offsetLeft-el.offsetLeft-(el.clientWidth-on.offsetWidth)/2});
  node.onclick=e=>{
   const key=e.target.closest('[data-house]')?.dataset.house;if(!key)return;
   message='';const n=Number(key.slice(1));
   if(key==='exit'){guest=null;room=0;mode='Жители'}
   else if(/^r\d/.test(key)){room=n;person=chosen=-1}
   else if(guest)return;
   else if(['Жители','Мебель','Дом','Гости'].includes(key)){mode=key;person=chosen=-1}
   else if(key==='undo'&&undo){room=undo.room;chosen=-1;return commit(k,undo.items,undo.people)}
   else if(/^live[0-4]$/.test(key)&&people[person]){
    const target=Number(key.slice(4));if(target>k)return;
    people[person].room=room=target;people[person].task=-1;
    return commit(k,items,people);
   }
   else if(/^job[0-4]$/.test(key)&&people[person]){
    const task=Number(key.slice(3));people[person].task=people[person].task===task?-1:task;
    if(people[person].task!==-1)message=activities[task][2];
    return commit(k,items,people);
   }
   else if(/^move[0-4]$/.test(key)&&edit){
    const target=Number(key.slice(4)),a=items.find(a=>a[0]===chosen);
    if(!a||target>k)return;
    const dest=items.filter(a=>a[1]===target);
    if(dest.length>=slots(k,target))message='В этой комнате нет места';
    else{a.splice(1,3,target,...freeSpot(dest));room=target;return commit(k,items,null,true)}
   }
   else if(key==='upgrade'&&k<4&&score>=levels[k+1]&&m.floor>=floors[k+1])return commit(k+1,items);
   else if(key==='remove'){const rest=items.filter(a=>a[0]!==chosen);chosen=-1;return commit(k,rest,null,true)}
   else if(key==='share'){
    const box=node.querySelector('textarea');box.value='TBH1-'+btoa(JSON.stringify({rank:k,items}));box.select();navigator.clipboard?.writeText(box.value).catch(()=>{});return;
   }else if(key==='visit'){
    try{const code=node.querySelector('textarea').value.trim();if(!code.startsWith('TBH1-')||code.length>2500)throw Error();
     const g=JSON.parse(atob(code.slice(5)));if(!valid(g.rank,5)||!Array.isArray(g.items)||model(s,g).items.length!==g.items.length)throw Error();
     guest=g;room=0;chosen=-1;
    }catch{message='Проверь код дома'}
   }else if(key==='l'){person=-1;message=['Лира · Даже Башня не посмеет войти сюда без стука.','Лира · Я бы поставила кресло у окна. Для себя, конечно.','Лира · Сегодня я останусь у огня. Расскажешь о походе?'][talk++%3]}
   else if(key==='say'){const h=s.characters[person];message=[voices[h.classId]||'«Как хорошо вернуться.»','«Помню наш лучший этаж — '+(h.progress?.highestEver||0)+'. Дойдём ещё выше?»','«За дверью Башня, а здесь можно выдохнуть.»','«Давай соберём всех у камина.»'][talk++%4]}
   else if(/^h\d/.test(key)){person=n;message=active(n)?.[2]||job[s.characters[n].classId]||'Отдыхает у окна'}
   else if(/^p\d/.test(key))message=pets[n].name+' радуется встрече · возраст '+pets[n].age;
   else if(/^t\d/.test(key))tier=n;
   else if(/^[ia]\d/.test(key)){
    const a=items.find(i=>i[0]===n);
    if(!edit)message=name(n)+' · +'+points[Math.floor(n/20)]+' уюта';
    else if(a){chosen=n;room=a[1]}
    else if(local.length>=slots(k,room))message='Комната заполнена. Убери предмет или выбери другую комнату.';
    else if(m.unlocked(n)){
     const pos=freeSpot(local);
     chosen=n;return commit(k,items.concat([[n,room,...pos]]),null,true);
    }
   }
   draw();
  };
  node.onpointerdown=e=>{
   const el=e.target.closest('.hh-move');if(!el||!edit)return;
   const box=el.parentElement.getBoundingClientRect(),a=local.find(i=>i[0]===Number(el.dataset.house.slice(1)));
   if(e.isPrimary===false)return;const x=e.clientX,y=e.clientY;el.setPointerCapture(e.pointerId);
   el.onpointermove=p=>{
    const dx=Math.round((p.clientX-x)*100/box.width),dy=Math.round((p.clientY-y)*100/box.height);
    if(Math.hypot(p.clientX-x,p.clientY-y)<5){el.style.left=a[2]+'%';el.style.top=a[3]+'%';return}
    el.style.left=Math.min(86,Math.max(14,a[2]+dx))+'%';el.style.top=Math.min(91,Math.max(38,a[3]+dy))+'%';
   };
   el.onpointercancel=draw;
   el.onpointerup=()=>{el.onpointermove=null;const x=parseInt(el.style.left),y=parseInt(el.style.top);if(a[2]===x&&a[3]===y)return;
    chosen=a[0];
    if(local.some(other=>other!==a&&Math.abs(other[2]-x)<7&&Math.abs(other[3]-y)<6)){message='Здесь уже стоит мебель';draw();return}
    a[2]=x;a[3]=y;return commit(k,items,null,true)};
  };
 }
 draw();
}
const names='Кресло Кровать Стол Шкаф Сундук Камин Зеркало Свечи Статуя Часы Папоротник Ковёр Фонарь Ваза Фонтан Глобус Кристалл Арфа Трон Котёл'.split(' ');
const name=i=>names[i%20]+' · '+ranks[Math.floor(i/20)];
const voices={
 assassin:'«У этого дома хорошая крыша. С неё видно оба входа.»',
 bishop:'«Я нашёл в хронике твоё имя. И почерк до боли знакомый.»',
 shaman:'«Слышишь, как скрипит пол? Так духи здороваются.»',
 duelist:'«Однажды я проиграл поединок из-за ковра. Этот лежит крепко?»',
 destroyer:'«Я починил дверь. Запасную тоже.»',
 dragonkin:'«Огонь в очаге сегодня говорит на моём языке.»',
 elemental:'«Если у окна опять пойдёт снег, позови меня. Особенно если изнутри.»'
};
const job={assassin:'Точит кинжалы',destroyer:'Отдыхает после похода',bishop:'Читает летопись',dragonkin:'Изучает трофеи',shaman:'Слушает духов',duelist:'Проверяет баланс клинка',elemental:'Изучает стихии'};
function icon(i){
 const t=Math.floor(i/20);
 return '<i class="'+([5,7,12,14,16,19].includes(i%20)?'hh-lit':'')+'" style="background-position:'+i%5*25+'% '+Math.floor(i%20/5)*100/3+'%;background-image:url('+ (t?'decor-'+t+'.webp':'decor.webp') +')"></i>';
}
let context;
globalThis.TBHearth.mount=ctx=>{context=ctx;return '<tb-hearth></tb-hearth>'};
customElements.define('tb-hearth',class extends HTMLElement{
 connectedCallback(){if(context){ui.set(this,context);init(this)}}
});
})();
