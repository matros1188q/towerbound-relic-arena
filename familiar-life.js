(function(w){
'use strict';
const book={
 wolf:{paths:[['Кровавый охотник','+4 кровотечения','bleed',4],['Лунный страж','Щит на 6% здоровья','block',6]],win:'Волк толкает тебя носом в ладонь. Можно идти дальше.',loss:'Волк ложится у твоих ног и сторожит вход.',lira:['Он утащил мою перчатку. Верни, пока я не наколдовала ему поводок.','Я нашла вторую перчатку у твоей двери. Он собирает нашу стаю.'],story:['Последняя стая','В пепле видны следы волчат. Пробей путь через засаду.','Волк взял след. Отпусти его искать стаю.','За перевалом воют ловчие. Прикрой отход стаи.','Издалека отвечает целый хор. Волк остаётся рядом.','Вожак пепла']},
 raven:{paths:[['Вестник смерти','Всем врагам +3 горения','burn',3],['Хранитель тайн','Добор до 2 карт','draw',2]],win:'Ворон сбрасывает к твоим ногам чужую печать.',loss:'Ворон тихо повторяет имя обидчика.',lira:['Слышишь? Он передразнивает мой смех. Наглец.','Он знает моё настоящее имя. И пока хранит его ради тебя.'],story:['Чёрное письмо','На лапке ворона обрывок письма. Останови перехватчиков.','Отыщи вторую половину письма за стенами Башни.','Чернила проступают от жара битвы. Прояви последнюю строку.','«Возвращайся домой». Ворон усаживается на твоё плечо.','Почтальон ночи']},
 bat:{paths:[['Князь вампиров','Лечение на 4% здоровья','heal',4],['Пожиратель душ','Всем врагам +3 яда','poison',3]],win:'Мышь описывает круг и цепляется за твой плащ.',loss:'Крылья укрывают твоё лицо от пепла.',lira:['У нас с ней договор. Я не трогаю её ужин, она не трогает мою шею.','Сегодня она принесла мне вишню. Кажется, я принята.'],story:['Эхо под сводами','За звоном клинков слышен писк. Расчисти проход.','Пошли мышь на поиски затерянного выводка.','Ловцы расставили сети. Удержи их, пока малыши учатся летать.','Своды оживают от сотен крыльев.','Голос пещер']},
 golem:{paths:[['Обсидиановый титан','Цели +2 уязвимости','vulnerable',2],['Рунический защитник','Щит на 4% здоровья и +1 слабости цели','ward',4]],win:'Голем осторожно подставляет кулак для приветствия.',loss:'Голем выстраивает вокруг тебя каменный заслон.',lira:['Я спросила, сколько ему лет. Он всё ещё считает.','Он высек твой знак рядом с руной сердца. Даже я тронута.'],story:['Пропавшая руна','У сердца голема пустое гнездо. Отбей осколок у стражей.','Отправь голема к старой каменоломне за второй частью.','Пусть удары битвы спаяют расколотую руну.','В каменной груди впервые слышен ровный стук.','Сердце горы']},
 owl:{paths:[['Оракул бездны','Всем врагам +1 уязвимости','omen',1],['Небесный провидец','Добор карты и щит на 3% здоровья','sky',3]],win:'Сова дважды ухает и указывает безопасный проход.',loss:'Сова всматривается в темноту. Она уже ищет другой путь.',lira:['Сова видела моё будущее. Теперь делает вид, что спит.','Она показала мне утро за пределами Башни. Там были и мы с тобой.'],story:['Украденный рассвет','В глазах совы погасла звезда. Прогони стражей ночи.','Отправь сову найти звезду за облаками.','Защити найденный свет от теней.','На миг сквозь каменный потолок пробивается рассвет.','Хранитель зари']}
};
const reward={1:40,4:180,8:400};
function stats(f){
 const b=f.bond,r=b.life||{},q=r.chapter||0;
 return {r,q,trust:Math.min(100,Math.floor(b.kills/2)+5*(r.trips||0)+10*q+(r.talk||0)*5),ready:[b.kills>=15,(r.trips||0)>0,b.kills>=75,false][q]};
}
// Each talent augments one successful command. Battle records carry a copy of life.
const schools={
 wolf:[['Рваная рана','bleed',2],['Прикрыть спину','block',3]],
 bat:[['Ночной яд','poison',2],['Капля жизни','heal',2]],
 golem:[['Каменный заслон','block',4],['Трещина в броне','vulnerable',1]],
 owl:[['Дурной знак','weak',1],['Предвидение','draw',1]],
 raven:[['Тлеющее перо','burn',2],['Чёрная вуаль','block',2,true]]
};
const links={
 assassin:['Скрытое жало','poison',3],bishop:['Свет обета','heal',3],
 dragonkin:['Зов дракона','burn',3],destroyer:['Сокрушение','vulnerable',1],
 elemental:['Поток маны','draw',1],duelist:['Ответный выпад','bleed',3],
 shaman:['Покров духов','block',4]
};
function skillText([name,key,n,veil]){
 const effect={block:'Блок '+n+'% макс. ОЗ',heal:'Лечение до '+n+'% макс. ОЗ',draw:'Добор 1 карты при свободном месте',
  poison:'Яд +'+n,bleed:'Кровотечение +'+n,burn:'Горение +'+n,weak:'Слабость +'+n,vulnerable:'Уязвимость +'+n};
 return name+' · '+effect[key]+(veil?' и слабость цели +1':'');
}
function skillPlan(id,bond,classId){
 const {life={},kills}=bond;
 const primary=Object.hasOwn(schools,id)&&kills>=15&&[0,1].includes(life.school)&&!life.until?schools[id][life.school]:null;
 if(!primary)return [];
 const plan=[primary];
 if(kills>=75){
  if(life.mastery==='focus')plan.push([primary[0],primary[1],primary[2]]);
  else if(life.mastery==='link'&&Object.hasOwn(links,classId)&&stats({bond}).trust>=50)plan.push(links[classId]);
 }
 return plan;
}
function skillHint(rec,c){
 const skills=skillPlan(rec.id,rec,c.classId);
 return skills.map((s,i)=>i&&rec.life.mastery==='focus'?'Ещё '+skillText(s).split(' · ')[1].toLowerCase():skillText(s)).join(' · ');
}
function useSkills(rec,c,battle,target,max,track,draw){
 if(!rec?.commandUsed||rec.skillSpent||!target?.alive||target.hp<=0)return;
 const plan=skillPlan(rec.id,rec,c.classId);
 if(!plan.length)return;
 rec.skillSpent=true;
 for(const [name,key,n,veil] of plan){
  const add=(k,v)=>track(target,k,(Number(target[k])||0)+v,name);
  if(key==='block')battle.cardBlock=(Number(battle.cardBlock)||0)+Math.max(1,Math.floor(max*n/100));
  else if(key==='heal')c.run.playerHp=Math.min(max,c.run.playerHp+Math.max(1,Math.floor(max*n/100)));
  else if(key==='draw'){if(c.hand.length<10)draw(1);}
  else add(key,n);
  if(veil)add('weak',1);
 }
}
function skillTree(f,classId,btn,fold){
 const {r,trust}=stats(f),kills=f.bond.kills,known=[0,1].includes(r.school),locked=!!r.until;
 const option=(op,id,chosen,label,disabled)=>btn(op,label,id,disabled||chosen||locked);
 const choices=schools[f.id].map((skill,i)=>option('school',i,r.school===i,skillText(skill),kills<15)).join('');
 const link=Object.hasOwn(links,classId)?links[classId]:null;
 const upgrade=known?'Повторить эффект · '+skillText(schools[f.id][r.school]).split(' · ')[1].split(' и слабость')[0]:'Усилить выбранный навык';
 const mastery=option('mastery','focus',r.mastery==='focus',upgrade,!known||kills<75)+
  (link?option('mastery','link',r.mastery==='link',skillText(link)+(trust<50?' · доверие '+trust+'/50':' · доверие '+trust+'/100'),!known||kills<75||trust<50):'');
 const body='<small>Срабатывает вместе с командой раз за бой. Выбор можно бесплатно менять между боями. Для приёма героя нужно 50 доверия.</small>'+
  '<strong>15 побед · навык</strong>'+choices+'<strong>75 побед · усиление или приём героя</strong>'+mastery+
  (locked?'<small>Сначала заверши экспедицию.</small>':'');
 return fold('Навыки',known?schools[f.id][r.school][0]:kills>=15?'Выбрать':kills+' / 15',body,kills>=15&&!known&&!locked);
}
function act(c,f,op,arg,now=Date.now()){
 if(!f?.unlocked||!Object.hasOwn(book,f.id)||c.run?.stage?.uiBattleSnapshot)throw Error('Доступно между боями');
 const {r,q,ready,trust}=stats(f),next={...r};
 let silver=0,msg='Готово';
 if(op==='school'&&!r.until&&f.bond.kills>=15&&['0','1'].includes(String(arg))){
  next.school=Number(arg);msg=schools[f.id][next.school][0];
 }else if(op==='mastery'&&!r.until&&f.bond.kills>=75&&[0,1].includes(r.school)&&
  (arg==='focus'||arg==='link'&&trust>=50&&Object.hasOwn(links,c.classId))){
  next.mastery=arg;msg=arg==='focus'?'Навык усилен':links[c.classId][0];
 }else if(op==='name'){next.name=Array.from(String(arg).replace(/[<>\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,16).join('');msg='Имя сохранено';}
 else if(op==='trip'&&c.towerTrail.familiar!==f.id&&!r.until&&[1,4,8].includes(+arg)){
  next.hours=+arg;next.until=now+next.hours*3600000;msg='Спутник отправился в путь';
 }else if(op==='return'&&r.until&&now>=r.until&&[1,4,8].includes(r.hours)){
  silver=reward[r.hours];next.trips=(r.trips||0)+1;delete next.until;delete next.hours;
 }else if(op==='evolve'&&f.bond.kills>=150&&!r.until&&[4,5].includes(+arg)){
  next.form=+arg;msg=book[f.id].paths[next.form-4][0];
 }else if(op==='quest'&&ready){next.chapter=q+1;silver=[60,120,300][q];}
 else if(op==='talk'&&(!r.talk||r.talk===1&&trust>=50)){next.talk=(r.talk||0)+1;msg='Доверие +5';}
 else throw Error('Действие пока недоступно');
 const rows=c.towerTrail.bonds??={};
 rows[f.id]={...rows[f.id],life:next};
 if(silver)c.silver=(Number(c.silver)||0)+silver;
 return silver?'Получено серебра: '+silver:msg;
}
function duration(until){
 const minutes=Math.ceil((until-Date.now())/60000);
 return minutes<=0?'Награда готова':minutes>=60?'Осталось '+Math.floor(minutes/60)+' ч '+minutes%60+' мин':'Осталось '+minutes+' мин';
}
function panel(f,selected,esc,classId){
 const {r,q,trust,ready}=stats(f),d=book[f.id],s=d.story,b=f.bond;
 const btn=(op,label,arg='',disabled=false)=>'<button type="button" data-action="pet-life" data-pet-id="'+f.id+'" data-op="'+op+'" '+(['evolve','school','mastery'].includes(op)?'aria-pressed="'+(op==='evolve'?r.form===arg:r[op]===arg)+'"':'')+' data-arg="'+arg+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
 const path=d.paths.map(([name,desc],i)=>btn('evolve','<img loading="lazy" alt="" src="./assets/familiars/ages/'+f.id+'-'+(4+i)+'.webp"><strong>'+name+'</strong><small>'+desc+'</small>'+(r.form===4+i?'✓ Выбрано':''),4+i,b.kills<150||!!r.until||r.form===4+i)).join('');
 const trip=r.until?'<small>Возвращение · '+new Date(r.until).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+'</small>'+btn('return','Забрать серебро · '+reward[r.hours],'',Date.now()<r.until):selected?'<small>Выбери другого спутника или сними этого, чтобы отправить его за серебром.</small>':'<div class="pet-routes">'+[1,4,8].map(h=>btn('trip',h+' ч<small>'+reward[h]+' сер.</small>',h)).join('')+'</div>';
 const talk=r.talk||0;
 const fold=(label,summary,body,open=false)=>'<details class="pet-section"'+(open?' open':'')+'><summary><strong>'+label+'</strong><span>'+summary+'</span></summary><div>'+body+'</div></details>';
 const bond='<div class="pet-name"><input aria-label="Имя фамильяра" autocomplete="off" placeholder="Дать имя" maxlength="16" value="'+esc(r.name||'')+'">'+btn('name','Сохранить')+'</div><progress aria-label="Доверие" max="100" value="'+trust+'"></progress><small>'+ (r.result==='loss'?d.loss:r.result==='win'?d.win:'Сражайтесь вместе и выполняйте задания, чтобы укрепить связь.')+'</small><b>Лира</b><small>«'+d.lira[talk===2?1:0]+'»</small>'+(talk===2?'':talk===1&&trust<50?'<small>Следующий разговор при доверии 50</small>':btn('talk',talk?'Что ещё ты заметила?':'Познакомлю вас поближе'));
 const quest='<small>'+s[1+q]+'</small>'+(q===3?'<strong>Титул · '+s[5]+'</strong>':btn('quest',ready?'Забрать награду · '+[60,120,300][q]+' сер.':['Победить 15 врагов вместе','Завершить экспедицию','Победить 75 врагов вместе'][q],'',!ready));
 const evolution='<small>После победы над 150 врагами можно менять путь между боями. Эффект срабатывает вместе с командой.</small><div class="pet-forms">'+path+'</div>';
 return '<section class="tb-bond pet-life" data-owner="'+f.id+'" data-until="'+(Number(r.until)||0)+'">'+
  fold('Доверие',trust+' / 100',bond,!r.until&&!ready&&b.kills<150)+
  fold(s[0],ready?'Награда · '+q+'/3':q+' / 3',quest,ready)+
  fold('Экспедиции',r.until?'<time>'+duration(r.until)+'</time>':'Завершено · '+(r.trips||0),trip,!!r.until)+
  skillTree(f,classId,btn,fold)+
  fold('Эволюция',r.form?d.paths[r.form-4][0]:b.kills+' / 150',evolution,b.kills>=150&&!r.form)+'</section>';
}
function power(rec,c,battle,focus,max,track,draw){
 const p=book[rec.id]?.paths[rec.life?.form-4];if(!p||rec.kills<150)return;
 const [name,,kind,n]=p;
 const add=(e,k,v)=>track(e,k,(Number(e[k])||0)+v,name);
 if(['block','ward','sky'].includes(kind))battle.cardBlock=(Number(battle.cardBlock)||0)+Math.max(1,Math.floor(max*n/100));
 if(kind==='ward')add(focus,'weak',1);
 if(kind==='heal')c.run.playerHp=Math.min(max,c.run.playerHp+Math.max(1,Math.floor(max*n/100)));
 if(['draw','sky'].includes(kind)&&c.hand.length<10)draw(Math.min(kind==='sky'?1:n,10-c.hand.length));
 if(['bleed','vulnerable'].includes(kind))add(focus,kind,n);
 if(['burn','poison','omen'].includes(kind))for(const e of battle.enemies)if(e.alive&&e.hp>0)add(e,kind==='omen'?'vulnerable':kind,n);
 return name;
}

let burst=0,source='';
const petMotionMedia=typeof w.matchMedia==='function'?w.matchMedia('(prefers-reduced-motion: reduce)'):null;
const petRigs=new WeakMap(),petSelector='img.tb-hall-creature,.tb-world-companion img';
function signal(id){source=id;burst=performance.now()+680;}
function rig(img){
 if(!img?.isConnected||!img.complete||!img.naturalWidth||!img.matches?.(petSelector)||img.dataset.rig||petRigs.has(img)||!img.src.includes('/familiars/ages/'))return;
 const host=img.parentElement,id=host.dataset.creature;
 if(!book[id])return;
 if(petMotionMedia?.matches)return;
 const hall=img.classList.contains('tb-hall-creature');
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 img.dataset.rig='1';canvas.className=img.className+' pet-motion';canvas.setAttribute('aria-hidden','true');
 const size=hall?384:144,N=8,step=size/N;
 canvas.width=canvas.height=size;
 const texture=document.createElement('canvas');texture.width=texture.height=size;
 texture.getContext('2d').drawImage(img,0,0,size,size);
 canvas.style.scale=img.style.scale;canvas.style.rotate=img.style.rotate;
 host.append(canvas);
 const wing=['bat','owl','raven'].includes(id),color={wolf:'#ff5334',golem:'#24deff',raven:'#9577ff',bat:'#ff254b',owl:'#ffd461'}[id];
 const clamp=x=>Math.min(1,Math.max(0,x));
 let prev=-100,visible=true,raf=0,stopped=false;
 const visibility=[img.style.getPropertyValue('visibility'),img.style.getPropertyPriority('visibility')];
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting});
 observer.observe(canvas);
 const stop=()=>{
  if(stopped)return;stopped=true;if(raf)cancelAnimationFrame(raf);raf=0;observer.disconnect();canvas.remove();
  if(visibility[0])img.style.setProperty('visibility',visibility[0],visibility[1]);else img.style.removeProperty('visibility');
  delete img.dataset.rig;petRigs.delete(img);
 };
 petRigs.set(img,stop);
 function face(a,b,c,flip){
  const k=flip?-1:1,dx=(b.x-a.x)*k/step,dy=(b.y-a.y)*k/step,hx=(c.x-a.x)*k/step,hy=(c.y-a.y)*k/step;
  ctx.save();ctx.setTransform(dx,dy,hx,hy,a.x,a.y);
  ctx.beginPath();ctx.moveTo(-k,-k);ctx.lineTo(k*(step+2),-k);ctx.lineTo(-k,k*(step+2));ctx.closePath();ctx.clip();
  ctx.drawImage(texture,-a.u,-a.v);ctx.restore();
 }
 function tick(t){
  if(stopped)return;
  if(!canvas.isConnected||petMotionMedia?.matches){stop();return;}
  raf=requestAnimationFrame(tick);
  if(!visible||document.hidden||t-prev<32)return;prev=t;
  const pulse=!hall&&source===id?Math.sin(Math.PI*clamp((burst-t)/680)):0;
  const beat=Math.sin(t/(id==='bat'?110:id==='owl'?320:210)),breath=Math.sin(t/570);
  const pts=[];
  ctx.clearRect(0,0,size,size);
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
   const x=i/N,y=j/N,u=i*step,v=j*step;
   let ox=0,oy=0;
   if(wing){
    const edge=clamp((Math.abs(x-.52)-.15)*3.2)*clamp((.78-y)*2);
    oy=edge*(.065*beat-.06*pulse)+.016*beat-.04*pulse;
    ox=(.5-x)*edge*(.09+.085*beat)+pulse*.05;
   }else if(id==='wolf'){
    const head=clamp((x-.48)*3)*clamp((.63-y)*4);
    oy=-(1-y)*.014*breath+head*(.016*Math.sin(t/900)-.045*pulse);
    ox=head*(.015*breath+.055*pulse)+clamp((.32-x)*4)*.018*Math.sin(t/320);
   }else{
    oy=(1-y)*.021*breath+Math.abs(x-.5)*.043*Math.sin(t/430)+pulse*(y-.45)*.13;
    ox=(x-.5)*(.025*breath+.1*pulse);
   }
   pts.push({u,v,x:size*(.05+.9*(x+ox)),y:size*(.06+.88*(y+oy))});
  }
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const a=j*(N+1)+i,b=a+1,c=a+N+1;
   face(pts[a],pts[b],pts[c],false);face(pts[c+1],pts[c],pts[b],true);
  }
  if(id==='golem'){
   ctx.globalCompositeOperation='source-atop';ctx.fillStyle=color;ctx.globalAlpha=.07*(1+breath);ctx.fillRect(0,0,size,size);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  if(pulse>0){
   ctx.strokeStyle=color;ctx.globalAlpha=pulse;ctx.lineWidth=size*.025;
   const rays={wolf:3,bat:5,golem:6,raven:7,owl:9}[id];
   for(let j=0;j<rays;j++){const a=j*Math.PI*2/rays+t/400;ctx.beginPath();ctx.arc(size/2,size/2,size*(.27+.21*pulse),a,a+3.8/rays);ctx.stroke();}
   ctx.globalAlpha=1;
  }
  img.style.visibility='hidden';
 }
 raf=requestAnimationFrame(tick);
}
if(typeof document!=='undefined'){
 document.addEventListener('load',e=>{if(e.target.tagName==='IMG')rig(e.target)},true);
 // The source is already loaded when an accessibility preference changes.
 // A load-only listener cannot restore its live rig. Stop synchronously
 // when reduced motion is enabled; on re-enable, remount only the current
 // connected decoded images. The WeakMap prevents overlapping frame loops.
 const changePetMotion=()=>{
  for(const img of document.querySelectorAll(petSelector)){
   if(petMotionMedia?.matches)petRigs.get(img)?.();
   else rig(img);
  }
 };
 if(petMotionMedia?.addEventListener)petMotionMedia.addEventListener('change',changePetMotion);
 else petMotionMedia?.addListener?.(changePetMotion);
 // Only schedule a timer while an expedition is visible.
 let timer;
 function clock(){
  clearTimeout(timer);
  const panel=document.querySelector('.pet-life[data-until]'),btn=panel?.querySelector('[data-op="return"]');
  if(!btn)return;
  const until=Number(panel.dataset.until),remaining=until-Date.now();
  btn.disabled=remaining>0;
  const label=panel.querySelector('time');
  if(label)label.textContent=duration(until);
  if(remaining>0)timer=setTimeout(clock,remaining%60000+30);
 }
 document.addEventListener('visibilitychange',clock);
 document.addEventListener('toggle',e=>{if(e.target.matches?.('.pet-section'))clock()},true);
 document.addEventListener('load',e=>{if(e.target.matches?.('img.tb-hall-creature'))clock()},true);
}
w.TBPetLife={book,act,panel,power,signal,stats,skillHint,useSkills};
})(typeof window==='undefined'?globalThis:window);
