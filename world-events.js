(function(root){
 "use strict";
 const skins={classic:"Исходный облик",eclipse:"Сердце затмения",frost:"Иней склепа",ember:"Пепел глубин",veil:"Тень разлома"};
 const vaults=[
  ["Ледяной склеп","Враги начинают бой со щитом на 12% ОЗ.","frost"],
  ["Горнило","Враги наносят на 12% больше урона.","ember"],
  ["Разлом","У врагов на 18% больше здоровья.","veil"]
 ];
 function vault(week){
  const i=Math.floor(Date.parse(week+"T00:00:00Z")/604800000)%3;
  const [name,rule,key]=vaults[i];
  return {name,rule,key,week};
 }
 function unlock(a,key,save){
  if(!Object.hasOwn(skins,key)||a.eventLooks?.[key])return;
  a.eventLooks={...a.eventLooks,[key]:true};save();
 }
 function markup(a,week){
  const v=vault(week);
  const looks=Object.entries(skins).map(([id,title])=>{
   const open=id==="classic"||a.eventLooks?.[id],selected=(a.activeLook||"classic")===id;
   const source=id==="eclipse"?"300 урона мировому боссу за неделю":vaults.find(x=>x[2]===id)?.[0];
   return '<button data-action="world-look" data-look="'+id+'" aria-pressed="'+selected+'" '+(!open||selected?'disabled':'')+'>'+(selected?'✓ ':'')+title+(open?'':' · '+source)+'</button>';
  }).join("");
  return '<section class="tb-events"><button data-action="world-siege">Мировой босс · Пожиратель солнца</button><h3>'+v.name+'</h3><p>Подземелье недели · 3 боя с общим запасом здоровья, без зелий. '+v.rule+' Смена в понедельник по UTC.</p><button data-action="world-vault">Войти · '+skins[v.key]+'</button><details><summary>Облики Башни</summary><p>Окраска героя, спутника, портрета и карт. Характеристики сохраняются.</p>'+looks+'</details></section>';
 }
 async function siege(id,a,save){
  const d=document.createElement("dialog"),cloud=root.TowerboundCloud,user=cloud?.session?.user?.id;
  d.className="tb-events tb-siege";document.body.appendChild(d);d.showModal();
  d.onclose=()=>d.remove();
  const close='<button data-x>Закрыть</button>',esc=root.TowerboundUtils.escapeHTML;
  let busy=false,week;
  async function send(move=null){
   if(busy||!d.open)return;busy=true;
   d.innerHTML="<p>Связь с Башней…</p>"+close;
   try{
    if(!user||!cloud.savesReady)throw Error();
    const {data:s,error}=await cloud.client.rpc("tb_world_siege",{p_hero:id,p_week:week||null,p_move:move});
    if(error||!s)throw Error();
    if(user!==cloud.session?.user?.id||a!==root.TowerboundRework?.state?.account||root.TowerboundRework.state.activeCharacterId!==id){d.close();return;}
    if(s.prize)unlock(a,"eclipse",save);
    if(!d.open)return;
    week=s.week;
    const phase=s.hp>2000?0:s.hp>1000?1:2,wait=Math.ceil((s.ready-Date.now())/60000);
    const art=["boss-executioner-knight-cutout","boss-frostbound-sentinel-cutout","enemy-abyssal-wyrm"][phase];
    d.innerHTML='<small>МИРОВОЙ БОСС · '+(s.hp?'ФАЗА '+(phase+1):'ПОВЕРЖЕН')+'</small><h2>Пожиратель солнца</h2><img alt="" src="./art/assets/'+art+'.png"><progress max="3000" value="'+s.hp+'"></progress><b>'+s.hp+' / 3 000 ОЗ</b><p>Один удар в час на аккаунт. Смена в понедельник по Берлину.</p>'+
    (s.damage?'<b>Удар · −'+s.damage+' ОЗ</b>':'')+'<p>Твой вклад · '+s.mine+' · '+(s.prize?'Облик получен':'Облик за 300 урона в одну неделю')+'</p>'+
    (!s.hp?'<p>Башня устояла. До следующей недели!</p>':wait>0?'<p>Следующий удар через '+wait+' мин.</p>':'<p>'+["Раскалённый панцирь уязвим ко льду.","Лёд трескается под натиском тени.","Огонь рассеивает тьму."][phase]+' Слабость даёт 150 урона, остальные удары — 90.</p><div>'+["ice","shadow","fire"].map((x,i)=>'<button data-hit="'+x+'">'+["Лёд","Тень","Огонь"][i]+'</button>').join("")+'</div>')+
    '<details><summary>Десятка лучших</summary>'+s.leaders.map((p,i)=>'<p>'+(i+1)+'. '+esc(p.name)+' · '+p.damage+'</p>').join("")+'</details><button data-refresh>Обновить</button>'+close;
   }catch{if(d.open)d.innerHTML='<p>Не удалось получить состояние босса. Проверь облачное сохранение и обнови данные.</p><button data-refresh>Повторить</button>'+close;}
   finally{busy=false;}
  }
  d.onclick=e=>{if(e.target.hasAttribute("data-x"))d.close();else if(e.target.dataset.hit)send(e.target.dataset.hit);else if(e.target.hasAttribute("data-refresh"))send();};
  await send();
 }
 root.TowerEvents={skins,vault,markup,siege,unlock};
})(globalThis);
