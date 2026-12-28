/* TowerBound: deterministic decisions and receipts for Living Tower exploration. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TowerboundLivingAdventures=api;
})(typeof window!=='undefined'?window:null,function(){
  'use strict';
  const VERSION=1, LIMIT=24, busy=new WeakSet();
  const CLASSES={
    assassin:['Тень вместо ключа','Открыть скрытый проход','passage'],
    bishop:['Молитва о путнике','Освятить источник и восстановить здоровье','heal'],
    dragonkin:['Кровь древнего дракона','Поделиться силой и найти тайник','cache'],
    destroyer:['Камень поддаётся силе','Разломать преграду и найти тайник','cache'],
    elemental:['Шёпот стихий','Успокоить стихию и открыть источник','healing'],
    duelist:['Честь странника','Принять вызов и открыть испытание','elite'],
    shaman:['Следы духов','Попросить духов вывести через развалины','guide']
  };
  const LORE=[
    ['Семь следов','На первом пороге камень хранит семь разных следов. Ни один не ведёт обратно.','Глухой колокол','Башня повторяет звук колокола даже там, где нет ни бронзы, ни ветра.'],
    ['Письмо из пепла','Выжженные имена остаются на стене только до следующего прохода. Кто-то переписывает их вновь.','Последний огонь','Стражи пепла не охраняли огонь: они ждали, когда он погаснет.'],
    ['Вода под собором','У каждой утонувшей двери есть отражение, но вода не знает, какая из дверей настоящая.','Песнь глубины','В затопленной крипте слышны голоса людей, которые давно покинули башню.'],
    ['Клеймо небесной кузни','Кузнецы отмечали каждый удачный сплав именем того, кто принёс руду.','Осколок неба','Среди металла нашли звезду, холодную даже в раскалённом горне.'],
    ['Пустой трон','На троне нет хозяина. В отражении, напротив, никогда не бывает пусто.','Записка у последней двери','Путник просил оставить дверь приоткрытой: свет с другой стороны казался ему знакомым.']
  ];
  const RIDDLES=[
    ['Что становится больше, чем больше из него забирают?',['Яма','Пламя','Камень'],0],
    ['Что обходит весь мир, но остаётся на месте?',['Ветер','Почтовая марка','Река'],1],
    ['Что принадлежит тебе, но чаще произносят другие?',['Тень','След','Имя'],2],
    ['Что проходит сквозь стекло, не разбивая его?',['Свет','Сталь','Пламя'],0]
  ];
  const hash=v=>{let h=2166136261;for(const c of String(v)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
  const clone=v=>JSON.parse(JSON.stringify(v));
  const key=(m,n,k)=>hash(m.seed+'|'+m.stage+'|'+(n?.id||'')+'|'+k);
  const stage=m=>Math.min(250,Math.max(1,Math.floor(Number(m.stage)||1)));
  const node=(m,n)=>Array.isArray(m?.nodes)?m.nodes.find(x=>x.id===(typeof n==='string'?n:n?.id)):null;
  const state=m=>{const s=m?.living?.adventures;return s?.version===VERSION&&s.seed===String(m.seed)&&s.stage===stage(m)&&['decisions','cleared','used','fragments'].every(k=>Array.isArray(s[k])&&s[k].length<=LIMIT)?s:null;};
  function ensure(m,options={}){
    if(!m?.living||!Array.isArray(m.nodes))return {changed:false,state:null};
    if(m.living.adventures)return {changed:false,state:state(m)};
    const s={version:VERSION,seed:String(m.seed),stage:stage(m),decisions:[],cleared:[],used:[],burden:null,debt:null,hunt:null,guide:null,pact:null,fragments:[],pendingFork:null,quest:null};
    if(options.questEnabled!==false&&stage(m)>=20&&stage(m)<250&&stage(m)%10!==0&&m.currentNodeId==='start'&&m.living.path?.length===1&&key(m,null,'reflection-quest')%11===0){
      s.quest={phase:'active',remaining:2};m.living.world='reflection';
    }
    m.living.adventures=s;return {changed:true,state:s};
  }
  function realmAllowed(m,world){return ['real','reflection'].includes(world)&&!(world==='real'&&!m?.completed&&state(m)?.quest?.phase==='active');}
  const currency=(m,scale=.4)=>Math.min(80,Math.max(5,Math.round(stage(m)*scale)));
  const wallet=c=>Math.max(0,Math.floor(Number(c?.silver)||0));
  const choice=(id,label,cost=0,detail='')=>({id:'adv:'+id,label,cost,detail});
  const panel=(kind,title,description,choices)=>({kind,title,description,choices});
  const contextClass=c=>Object.hasOwn(CLASSES,c?.classId)?c.classId:null;
  const loreCatalog=Object.freeze(LORE.flatMap((f,i)=>[0,1].map(j=>Object.freeze({id:'living-lore-'+(i+1)+'-'+(j+1),chapter:i+1,title:f[j*2],text:f[j*2+1]}))));
  function getLoreFragments(c){
    const ids=Array.isArray(c?.progression?.livingLoreIds)?c.progression.livingLoreIds:[];
    return loreCatalog.filter(f=>ids.includes(f.id)).map(f=>({...f}));
  }
  function recordLoreFragment(c,f){
    const canonical=loreCatalog.find(x=>x.id===f?.id);
    if(!c||!canonical||canonical.chapter!==f.chapter||canonical.title!==f.title||canonical.text!==f.text)return false;
    const ids=getLoreFragments(c).map(x=>x.id);if(ids.includes(f.id))return false;
    c.progression=c.progression||{};c.progression.livingLoreIds=[...ids,f.id];return true;
  }
  function loreChoice(m,s,c){
    const chapter=Math.min(5,Math.max(1,Number(m.biome?.chapterId)||Math.ceil(stage(m)/50)));
    const f=loreCatalog.find(x=>x.chapter===chapter&&!s.fragments.includes(x.id)&&!(Array.isArray(c?.loreIds)&&c.loreIds.includes(x.id)));
    return f?{...f}:null;
  }
  function riddle(m,n){return RIDDLES[key(m,n,'riddle')%RIDDLES.length];}
  function riddleAnswer(m,n){return 'adv:riddle-'+riddle(m,n)[2];}
  function eligible(n){return !!n&&!n.secretFloor&&!n.livingVictory&&n.type!=='boss'&&n.routeId!=='swift';}
  function forkTarget(m,n,s){
    if(!s||s.pendingFork?.sourceId!==undefined&&s.pendingFork.sourceId!==n.id||s.used.includes('branch-created'))return null;
    const next=(n.next||[]).map(id=>node(m,id)).filter(Boolean);
    if(next.some(x=>x.livingVictory||x.livingAdventure||x.livingEvolution))return null;
    return next.find(x=>eligible(x)&&!x.livingOrigin&&x.status!=='cleared'&&['passage','battle','elite','treasure','rest','event','merchant','cache'].includes(x.type))||null;
  }
  // Follow actual downstream rooms, including the other world, without
  // mutating the live map or offering a contract that cannot be fulfilled.
  function downstream(m,start,visit){
    const stack=[...(start.next||[])],seen=new Set();
    while(stack.length){const id=stack.pop();for(const n of [node(m,id),node(m,'mirror-'+id)]){
      if(!n||seen.has(n.id)||n.status==='cleared'||n.secretFloor)continue;
      seen.add(n.id);if(visit(n))return true;stack.push(...(n.next||[]));
    }}return false;
  }
  const shrineNode=n=>n.routeId!=='swift'&&(n.type==='rest'||n.type==='event'&&['healing','seal_portal'].includes(n.eventKind));
  const hasShrine=(m,n)=>downstream(m,n,shrineNode);
  function debtCapacity(m,n){
    // At least one real non-final fight can bear the curse; the final may
    // resolve its second fight. Do not promise debt on a terminal cache.
    return downstream(m,n,x=>x.routeId!=='swift'&&(['battle','elite'].includes(x.type)||x.type==='event'&&x.eventKind==='destroy_portal'));
  }
  const VAULTS=[
    ['Звон под пеплом','Под ногами звенит погребальный колокол. Сбей золу с языка колокола, и откроется крипта.','Крипта звонаря'],
    ['Голодное зеркало','Твоё отражение протягивает ладонь. Коснись стекла, чтобы увидеть лестницу за стеклом.','Зал двойников'],
    ['Сад без солнца','В щели пробился белый корень. Прижми его камнем, чтобы распахнуть потайную дверь.','Сад костей']
  ];
  const CURSES={
    fang:['Стеклянный клык','Здоровье врагов −8%, урон +7%',.92,1.07],
    bell:['Немой колокол','Урон врагов −8%, здоровье +10%',1.1,.92],
    eye:['Глаз пророка','Добор 1 карты в начале боя, урон врагов +8%',1,1.08]
  };
  function activeCurse(s){
    const r=s?.curse;
    return r&&Object.hasOwn(CURSES,r.id)&&s.decisions.some(d=>d.nodeId===r.sourceId&&d.kind==='vault'&&d.action==='adv:bind-'+r.id)?CURSES[r.id]:null;
  }
  function applyCurse(s,result){
    const relic=activeCurse(s);
    if(relic){
      result.hpMultiplier*=relic[2];result.damageMultiplier*=relic[3];
      if(s.curse.id==='eye')result.extraDraw=1;
      result.curseName=relic[0];result.sources.push('curse');
    }
    result.hpMultiplier=Math.round(Math.min(1.2,Math.max(.9,result.hpMultiplier))*1000)/1000;
    result.damageMultiplier=Math.round(Math.min(1.15,Math.max(.9,result.damageMultiplier))*1000)/1000;
    return result;
  }
  const SIGILS={
    'abyss-queen':['Отлив','defense','attack','draw'],
    'ash-patriarch':['Пепельный обет','attack','defense','weak'],
    'bone-colossus':['Трещина в кости','attack','attack','block'],
    'ice-abbot':['Оттепель','defense','defense','draw'],
    'mirror-executioner':['Обратный удар','defense','attack','weak'],
    'root-titan':['Перерубленный корень','attack','defense','draw'],
    'soul-devourer':['Возвращение душ','attack','attack','weak'],
    'void-hunter-boss':['Заслон','defense','defense','block'],
    'crimson-regent':['Сломанная корона','attack','defense','block'],
    'heart-of-tower':['Сбой ритма','defense','attack','block']
  };
  function bossSeal(id){
    const gate=/^warden-(2\d|3\d)$/.exec(id);
    const row=gate?Object.values(SIGILS)[Number(gate[1])%10]:Object.hasOwn(SIGILS,id)?SIGILS[id]:null;
    if(!row)return null;
    const [name,first,last,reward]=row,kind=k=>k==='attack'?'атака':'защита';
    return {name,first,last,reward,hint:kind(first)+' → '+kind(last)+' · '+({block:'блок 8% макс. ОЗ',draw:'добор 1 карты',weak:'слабость босса +1'})[reward]};
  }
  function breaksSeal(seal,action){
    return !!seal&&action?.previousKind===seal.first&&action.kind===seal.last&&action.cost>0&&(action.kind!=='attack'||!!action.connected);
  }
  // Personal memories belong to this hero. Both paths can be found over separate floors.
  const MEMORIES={
    assassin:['Немой заказ','На ноже имя моей сестры. Ты ведь узнал почерк заказчика?','Сломать клинок','Вернуть заказ','Сборщик имён','В рукояти было твоё имя. Я боялась прочесть его вслух.','Ты оставил ему монету на глазах. Теперь он точно знает, что заказ отменён.'],
    bishop:['Пустой хор','Я пела здесь, пока меня не вычеркнули из молитвы. Слышишь паузу?','Допеть за Лиру','Позвать настоятеля','Глухой кантор','Я забыла последний куплет. Спасибо, что придумал новый.','Он умолк. Впервые за сто лет я слышу собственное дыхание.'],
    dragonkin:['Чешуя в золе','В этом пепле ещё бьётся сердце. А мне говорили, что я последняя, кто его помнит.','Согреть кладку','Вызвать охотника','Ловец первопламени','Смотри, он зевнул. Даже у дракона первый огонь крошечный.','С его пояса я сняла семь колец. На каждом — имя дракона.'],
    destroyer:['Последняя опора','Под этой балкой мой дом. Смешно, я всё ещё помню скрип двери.','Подпереть свод','Выбить ворота','Каменщик без лица','Я нашла ключ. Зачем он мне? Дай просто подержать.','За воротами стояла моя чашка. Он строил тюрьму прямо вокруг нас.'],
    elemental:['Снег в июле','Я заморозила этот день сама. Не хотела, чтобы наступило завтра.','Растопить снег','Призвать метель','Хозяин белого часа','Под снегом расцвёл вереск. Завтра пахнет мёдом.','Часы пошли. Побудь рядом ещё минуту, ладно?'],
    duelist:['Третий шаг','На третьем шаге отец опустил шпагу. Все сочли его трусом. Даже я.','Отдать честь','Потребовать реванш','Секундант в маске','Ты тоже заметил ребёнка за спиной противника. Теперь я понимаю.','Под маской был судья. Он подменил протокол ещё до поединка.'],
    shaman:['След босой девочки','Дух зовёт меня детским именем. Я никому его не говорила.','Проводить духа','Позвать похитителя','Вор колыбельных','Это была я. Маленькая, злая и ужасно одинокая. Она добралась домой.','Он вернул мне голос матери. Я думала, что никогда его не вспомню.']
  };
  function memoryView(c){
    const cls=contextClass(c),story=MEMORIES[cls];if(!story)return null;
    const row=c.progression?.lyraMemories?.[cls]||{},pending=row.pending;
    const scenes=['mercy','challenge'].flatMap((path,i)=>row[path]?[{title:story[i+2],text:story[i+5],achievement:i?'Сорванная маска · '+story[4]:'Тихое чудо · '+story[0]}]:[]);
    return {title:story[0],boss:story[4],scenes,pending:pending||null};
  }
  function acceptMemory(c,m,path){
    const v=memoryView(c),cls=contextClass(c),floor=stage(m);
    if(!v||v.pending||!['mercy','challenge'].includes(path)||floor>=250||c.progression?.lyraMemories?.[cls]?.[path])return false;
    const book=((c.progression??={}).lyraMemories??={});
    (book[cls]??={}).pending={path,floor:floor+1};return true;
  }
  const GUARDS={
    assassin:['Чёрная метка','Дважды попади по стражу','HH','weak'],
    bishop:['Обет молчания','Сыграй две защиты','DD','block'],
    dragonkin:['Пепельная сеть','Потрать 3 энергии на карты','EEE','weak'],
    destroyer:['Каменный захват','Сыграй защиту, затем попади по стражу','DH','block'],
    elemental:['Застывший миг','Сыграй карты двух разных типов','XY','weak'],
    duelist:['Обманный выпад','Попади по стражу, затем сыграй защиту','HD','block'],
    shaman:['Дальний зов','Сыграй три карты','CCC','weak']
  };
  function guardView(cls){
    if(!Object.hasOwn(GUARDS,cls))return null;
    const [name,hint,pattern,reward]=GUARDS[cls];
    return {name,hint,pattern,reward,prize:reward==='weak'?'слабость стража +1':'блок +6'};
  }
  function guardStep(g,action,round){
    const rule=guardView(g?.cls);
    if(!rule||g.done||round<1||round>2)return null;
    if(!action){if(round===2){g.done='shield';return g.done;}return null;}
    if(!(action.cost>0)||!['attack','defense','skill'].includes(action.kind))return null;
    const token=rule.pattern[g.count];
    if(token==='X')g.first=action.kind;
    if(token==='E')g.count=Math.min(3,g.count+action.cost);
    else if(token==='C'||token==='X'||token==='Y'&&action.kind!==g.first||token==='H'&&action.hit||token==='D'&&action.kind==='defense')g.count++;
    if(g.count===rule.pattern.length){g.done=rule.reward;return g.done;}
    return null;
  }
  function memoryTrial(c,m){
    const v=memoryView(c),p=v?.pending;
    if(!p||stage(m)<p.floor||!m.living||m.completed)return null;
    return p.path==='challenge'?{boss:v.boss,hp:1.12,damage:1.05,block:0}:{boss:null,hp:1,damage:1,block:6};
  }
  function finishMemory(c,m){
    const v=memoryView(c),p=v?.pending;
    if(!p||!m?.completed||stage(m)<p.floor||m.living?.memoryDuel!==c.classId+'-'+p.path)return null;
    const row=c.progression.lyraMemories[c.classId];delete row.pending;
    if(row[p.path])return null;
    row[p.path]=stage(m);
    const scene=memoryView(c).scenes.find(x=>x.title===MEMORIES[c.classId][p.path==='challenge'?3:2]);
    return 'Достижение «'+scene.achievement+'». Лира — «'+scene.text+'»';
  }
  function makeOffer(m,n,c){
    const s=state(m);
    if(!s||!eligible(n)||s.decisions.some(d=>d.nodeId===n.id))return null;
    const allowed=k=>!Array.isArray(c?.features)||c.features.includes(k);
    const type=n.type, event=type==='event', cost=currency(m), shrine=type==='rest'||(event&&['healing','seal_portal'].includes(n.eventKind)), used=k=>s.used.includes(k);
    if(allowed('burden-delivery')&&s.burden&&shrine)return panel('burden-delivery','Ноша доставлена','Святилище принимает артефакт. За доставку положен тайник.',[choice('artifact-deliver','Передать артефакт')]);
    if(allowed('debt')&&s.debt&&(shrine||type==='merchant'))return panel('debt','Долг сундуку','Погаси долг сейчас или выдержи ещё '+s.debt.remaining+' боя (включая финал).',[choice('debt-pay','Погасить долг',s.debt.amount)]);
    if(allowed('guide')&&s.guide?.remaining>0&&event)return panel('guide',s.guide.kind==='rescued'?'Спасённый проводник':'Новый проводник','Проводник знает обход и целебные травы.',[choice('guide-help','Последовать за проводником')]);
    if(allowed('hunt')&&s.hunt?.phase==='pursuing'&&(shrine||type==='merchant')&&wallet(c)>=cost)return panel('hunt','Следы преследователя','Можно откупиться от местного дозорного.',[choice('hunt-hide','Скрыть следы',cost)]);
    if(c?.features?.includes('memory')&&contextClass(c)&&!c.memory?.pending&&stage(m)<250&&(event||type==='rest')&&key(m,n,'memory')%3===0){
      const t=MEMORIES[c.classId],options=[];
      if(!c.memory?.mercy)options.push(choice('memory-mercy',t[2]+' · 6 блока в следующем финале'));
      if(!c.memory?.challenge)options.push(choice('memory-challenge',t[3]+' · '+t[4]+' в следующем финале (+12% ОЗ, +5% урона)',0,guardView(c.classId).hint+' за два хода платными картами, иначе страж получит щит'));
      if(options.length)return panel('memory',t[0],'Лира — «'+t[1]+'» Встреча продолжится со следующего этажа.',options);
    }
    if(c?.features?.includes('caravan')&&type==='merchant'&&!s.pact&&!used('caravan')&&key(m,n,'caravan')%3===0){
      return key(m,n,'seller')%2?panel('caravan','Мара, хозяйка трав','«Свежие листья лечат. Сухие держат удар. Выбирай».',[choice('leaf','Восстановить до 20% ОЗ',cost),choice('bark','5 блока в следующем бою до финала',cost)]):
       panel('caravan','Энно, меняла теней','«Отдай мне страх или чуть-чуть крови». Сделка на один бой до финала.',[choice('veil','Враги наносят на 6% меньше урона',cost),choice('thorn','Отдать до 8% ОЗ · у врагов на 8% меньше здоровья')]);
    }
    if(c?.features?.includes('vault')&&!s.curse&&!used('vault')){
      if(n.livingAdventure&&n.vaultName&&type==='cache'&&s.decisions.some(d=>d.nodeId===n.livingAdventureFrom&&d.action==='adv:vault-door')){
        const ids=Object.keys(CURSES),i=key(m,n,'pair')%ids.length;
        return panel('vault',n.vaultName,'Вместо тайника можно взять один артефакт. Его сила и проклятие действуют до конца этажа, включая финал. Выбери один вариант.',[ids[i],ids[(i+1)%ids.length]].map(id=>choice('bind-'+id,CURSES[id][0]+' · '+CURSES[id][1])));
      }
      if(stage(m)>=5&&!used('vault-door')&&!n.livingAdventure&&!n.livingEvolution&&['treasure','cache','event'].includes(type)&&key(m,n,'door')%3===0&&forkTarget(m,n,s)){
        const [title,story,room]=VAULTS[key(m,n,'room')%VAULTS.length];
        return panel('vault-door',title,story+' Если откроешь дверь, пропустишь это событие и его награду. На следующем шаге выбери комнату или продолжай обычный маршрут.',[choice('vault-door','Открыть проход · '+room)]);
      }
    }
    if(allowed('cursed')&&['cache','treasure'].includes(type)&&!used('cursed')&&!s.debt&&debtCapacity(m,n)&&key(m,n,'cursed')%4===0)return panel('cursed','Сундук с клятвой','Возьми обычную добычу и серебро вперёд. Два следующих боя, включая финальный, несут долг; можно погасить его у торговца или в святилище.',[choice('cursed-open','Открыть с клятвой')]);
    if(allowed('blacksmith')&&type==='merchant'&&!s.pact&&!used('blacksmith'))return panel('blacksmith','Странствующий кузнец','Разовый обмен серебра на подготовку к следующему обычному бою.',[choice('smith-guard','Усилить защиту',cost,'Начальный блок: +4'),choice('smith-edge','Заточить оружие',cost,'Здоровье противников: −5%')]);
    if(type!=='event'&&type!=='merchant')return null;
    const kinds=['riddle','burden','lore','class','lira','rival'], start=key(m,n,'offer')%kinds.length;
    for(let i=0;i<kinds.length;i++){
      const kind=kinds[(start+i)%kinds.length];if(used(kind)||!allowed(kind))continue;
      if(kind==='riddle'&&event&&forkTarget(m,n,s)){const [question,answers]=riddle(m,n);return panel(kind,'Загадка камня',question,answers.map((a,i)=>choice('riddle-'+i,a)));}
      if(kind==='burden'&&event&&!s.burden&&hasShrine(m,n))return panel(kind,'Тяжёлый артефакт','Донеси артефакт до святилища. Пока несёшь, обычные враги крепче.',[choice('artifact-carry','Нести артефакт')]);
      if(kind==='lore'&&event){const f=loreChoice(m,s,c);if(f)return panel(kind,'Обрывок летописи','Найден фрагмент истории этой главы.',[choice('lore-read','Прочитать: '+f.title)]);}
      if(kind==='class'&&event&&contextClass(c)){const id=contextClass(c),v=CLASSES[id];if(!['heal','guide'].includes(v[2])&&!forkTarget(m,n,s))continue;return panel(kind,v[0],'Твой класс позволяет решить событие иначе.',[choice('class-'+id,v[1])]);}
      if(kind==='lira'&&event&&!s.pact)return panel(kind,'Сделка с Лирой','Выбери серебро с небольшой опасностью в следующем бою или поддержку проводника.',[choice('lira-deal','Заключить сделку',0,'Серебро: +'+cost+'; урон врагов: +7%'),choice('lira-guide','Попросить подсказку',cost)]);
      if(kind==='rival')return panel(kind,'Соперник-странник','Тоже ищет выход из башни. Торгуется за припасы и сведения.',[choice('rival-share','Поделиться припасами',cost,'Лечение: 15%'),choice('rival-intel','Купить сведения',Math.ceil(cost/2))]);
    }
    return null;
  }
  function offer(m,n,c){const x=node(m,n);return x&&x.id===m.currentNodeId&&x.status==='current'?makeOffer(m,x,c):null;}
  function health(c,kind,rate){
    const max=Math.max(1,Math.floor(Number(c?.maxHp)||1)),before=Math.min(max,Math.max(1,Math.floor(Number(c?.hp)||1)));
    const after=kind==='heal'?Math.min(max,before+Math.max(1,Math.round(max*rate))):Math.max(1,before-Math.max(1,Math.round(max*rate)));
    return {kind,amount:Math.abs(after-before),before,after};
  }
  function startHunt(s,n){if(!s.hunt)s.hunt={originId:n.id,remaining:2,phase:'pursuing'};}
  const giveGuide=(s,n,kind='rescued')=>{s.guide={sourceId:n.id,remaining:1,kind};};
  function resolve(m,input,action,c,apply){
    const n=node(m,input),o=offer(m,n,c),s0=state(m);
    if(!o||!s0||busy.has(m)||typeof apply!=='function'||s0.decisions.length>=LIMIT)return {ok:false,reason:'unavailable'};
    const a=o.choices.find(x=>x.id===action);if(!a)return {ok:false,reason:'unknown-choice'};
    if(wallet(c)<a.cost)return {ok:false,reason:'insufficient-silver'};
    const s=clone(s0),effects={silverDelta:-a.cost||0,health:null,grantReward:null,loreFragment:null};
    const fork=(kind,reason)=>{if(!s.pendingFork&&!s.used.includes('branch-created'))s.pendingFork={kind,reason,sourceId:n.id};};
    const pact=(kind,extra)=>{s.pact={kind,sourceId:n.id,...extra};};
    const id=action.slice(4), guide=()=>giveGuide(s,n,id.startsWith('lira')?'lira':id.startsWith('rival')?'rival':'class');
    if(id.startsWith('memory-'))effects.memory=id.slice(7);
    else if(id==='leaf')effects.health=health(c,'heal',.2);
    else if(id==='bark')pact(id,{block:5,negative:false});
    else if(id==='veil')pact(id,{damageMultiplier:.94,negative:false});
    else if(id==='thorn'){effects.health=health(c,'damage',.08);pact(id,{hpMultiplier:.92,negative:false});}
    else if(id==='vault-door')fork('vault',VAULTS[key(m,n,'room')%VAULTS.length][2]);
    else if(id.startsWith('bind-'))s.curse={id:id.slice(5),sourceId:n.id};
    else if(id==='artifact-carry')s.burden={sourceId:n.id};
    else if(id==='artifact-deliver'){s.burden=null;effects.grantReward='cache';}
    else if(id==='cursed-open'){effects.silverDelta=currency(m);effects.grantReward=n.type;s.debt={amount:currency(m),remaining:2,originId:n.id};}
    else if(id==='debt-pay')s.debt=null;
    else if(id==='hunt-hide')s.hunt.phase='evaded';
    else if(id==='guide-help'){s.guide.remaining=0;effects.health=health(c,'heal',.1);}
    else if(id.startsWith('riddle-')){
      if(action===riddleAnswer(m,n))fork('cache','Разгаданная каменная загадка');
      else {effects.health=health(c,'damage',.08);startHunt(s,n);}
    }
    else if(id==='smith-guard')pact('smith-guard',{block:4,negative:false});
    else if(id==='smith-edge')pact('smith-edge',{hpMultiplier:.95,negative:false});
    else if(id==='lore-read'){const f=loreChoice(m,s,c);if(!f)return {ok:false,reason:'already-read'};effects.loreFragment=f;s.fragments.push(f.id);}
    else if(id==='rival-share')effects.health=health(c,'heal',.15);
    else if(id==='rival-intel'||id==='lira-guide')guide();
    else if(id==='lira-deal'){effects.silverDelta=currency(m);pact('lira-deal',{damageMultiplier:1.07,negative:true});}
    else if(id.startsWith('class-')){
      const cls=contextClass(c);if(id!=='class-'+cls)return {ok:false,reason:'wrong-class'};
      const kind=CLASSES[cls][2];
      if(kind==='heal')effects.health=health(c,'heal',.18);
      else if(kind==='guide'){guide();effects.health=health(c,'heal',.08);}
      else if(kind==='cache'){effects.health=health(c,'damage',.06);fork('cache','Испытание '+CLASSES[cls][0]);}
      else fork(kind,CLASSES[cls][0]);
    }
    else return {ok:false,reason:'unknown-choice'};
    if(!s.used.includes(o.kind))s.used.push(o.kind);
    if(s.used.length>LIMIT)return {ok:false,reason:'receipt-limit'};
    s.decisions.push({nodeId:n.id,action,kind:o.kind});
    busy.add(m);
    try { if(apply(clone(effects))!==true)return {ok:false,reason:'apply-failed'}; }
    catch(_){return {ok:false,reason:'apply-failed'};}
    finally {busy.delete(m);}
    m.living.adventures=s;
    const details=id.startsWith('riddle-')?(action===riddleAnswer(m,n)?'Верно! Открылась скрытая ветка к тайнику.':'Неверно. Правильный ответ: '+riddle(m,n)[1][riddle(m,n)[2]]+'. Ловушка сработала; преследователь идёт по следу.'):id==='artifact-carry'?'Артефакт принят. Найди святилище до финальных врат.':id==='artifact-deliver'?'Артефакт доставлен. Получен скрытый тайник.':id==='debt-pay'?'Долг погашен. Враги больше не усилены.':a.label;
    return {ok:true,kind:o.kind,title:o.title,details,effects:clone(effects)};
  }
  function isAvailable(m,input){
    const x=node(m,input),src=node(m,m?.currentNodeId),target=node(m,x?.livingOrigin);
    return !!(x?.livingAdventure&&x.status!=='cleared'&&src?.status==='cleared'&&x.livingAdventureFrom===src.id&&src.next?.includes(x.id)&&target&&x.layer===target.layer&&x.routeId===target.routeId&&JSON.stringify(x.next)===JSON.stringify(target.next)&&target.type!=='boss'&&!target.secretFloor);
  }
  function frontier(m){
    const s=state(m),src=node(m,m?.currentNodeId);
    if(!s?.pendingFork||m.completed||!src||src.status!=='cleared'||s.used.includes('branch-created')||s.used.length>=LIMIT)return {changed:false,branch:null};
    const origin=forkTarget(m,src,s);    if(!origin)return {changed:false,branch:null};
    const pending=s.pendingFork, mapKind={vault:['cache','Тайная комната',1,0,2],cache:['cache','Скрытый тайник',1,0,2],passage:['passage','Тихий проход',0,0,0],healing:['event','Целебный источник',1,1,1],elite:['elite','Вызов странника',4,2,3]},def=mapKind[pending.kind];
    if(!def)return {changed:false,branch:null};
    const id='adventure-'+src.id;
    if(node(m,id))return {changed:false,branch:null};
    const x={...origin,id,type:def[0],label:def[1]+' · '+pending.reason,eventKind:pending.kind==='healing'?'healing':null,reward:{xp:def[3],loot:def[4]},risk:def[2],livingAdventure:true,livingAdventureFrom:src.id,livingOrigin:origin.id,livingWorld:'both',status:'locked',position:{...origin.position},next:origin.next.slice()};
    if(pending.kind==='vault')x.vaultName=pending.reason;
    m.nodes.push(x);src.next.push(id);
    m.discovered=Array.from(new Set([...(m.discovered||[]),id]));
    s.pendingFork=null;s.used.push('branch-created');
    return {changed:true,branch:x};
  }
  function battlePlan(m,input){
    const n=node(m,input),s=state(m);
    const result={hpMultiplier:1,damageMultiplier:1,openingBlock:0,sources:[],token:n?String(m.seed)+':'+n.id:null};
    if(!s||!n||n.id!==m.currentNodeId||n.status!=='current')return result;
    if(n.type==='boss'){
      if(s.debt?.remaining>0){result.damageMultiplier=1.05;result.sources.push('debt');}
      return applyCurse(s,result);
    }
    if(!eligible(n)||!(['battle','elite'].includes(n.type)||n.type==='event'&&n.eventKind==='destroy_portal'))return result;
    if(s.burden){result.hpMultiplier*=1.06;result.sources.push('artifact');}
    if(s.debt?.remaining>0){result.damageMultiplier*=1.05;result.sources.push('debt');}
    if(s.hunt?.phase==='pursuing'&&s.hunt.remaining===0){result.hpMultiplier*=1.08;result.damageMultiplier*=1.05;result.sources.push('pursuer');}
    if(s.pact){result.hpMultiplier*=s.pact.hpMultiplier||1;result.damageMultiplier*=s.pact.damageMultiplier||1;result.openingBlock=Math.min(6,Math.max(0,Number(s.pact.block)||0));result.sources.push(s.pact.kind);}
    return applyCurse(s,result);
  }
  function complete(m,input,detail={}){
    const n=node(m,input),s=state(m);
    if(!s||!n||n.id!==m.currentNodeId||n.status!=='cleared'||n.type==='start'||n.type==='boss'||!m.living.path?.includes(n.id)||s.cleared.includes(n.id)||s.cleared.length>=LIMIT)return {changed:false,branch:null,notices:[]};
    if(!['completed','battle_won','treasure_claimed','cache_claimed','portal_sealed','portal_destroyed','rest_forged','rest_healed','rest_upgraded','passage','merchant','event','rest','battle_avoided','blockade_survived','treasure','cache','treasure_left','cache_left','portal_left','adventure_settled','ambush_prepared','specialization_blessed','travelled','walked','rest_upgrade'].includes(detail.outcome||'completed'))return {changed:false,branch:null,notices:[]};
    const notices=[];s.cleared.push(n.id);
    const won=(detail.outcome==='battle_won'&&['battle','elite'].includes(n.type))||(detail.outcome==='portal_destroyed'&&n.type==='event'&&n.eventKind==='destroy_portal');
    const battle=won&&eligible(n);
    if(s.debt&&s.debt.originId!==n.id&&battle&&--s.debt.remaining<=0){s.debt=null;notices.push('Клятва сундуку исчерпана');}
    if(s.hunt?.phase==='pursuing'&&s.hunt.originId!==n.id){
      if(s.hunt.remaining>0)s.hunt.remaining--;
      else if(battle){s.hunt.phase='defeated';notices.push('Преследователь побеждён');}
    }
    if((detail.outcome==='treasure_claimed'&&n.type==='treasure'||detail.outcome==='cache_claimed'&&n.type==='cache')&&!s.hunt&&stage(m)>=10&&key(m,n,'pursuit')%5===0){startHunt(s,n);notices.push('Добыча привлекла преследователя');}
    if(won&&detail.prisonerRescued===true){giveGuide(s,n);notices.push('Спасённый путник готов помочь');}
    if(battle&&s.pact)s.pact=null;
    if(s.quest?.phase==='active'&&(n.livingWorld==='reflection'||n.livingWorld==='both'&&m.living.world==='reflection')){
      if(--s.quest.remaining<=0){s.quest.phase='completed';notices.push('Отражение отпустило тебя: реальный мир вновь доступен');}
    }
    const b=frontier(m);
    return {changed:true,branch:b.branch,notices};
  }
  function finishFloor(m,actualBattle=true){
    const s=state(m);if(!s||!m.completed)return [];
    const notices=[];
    if(s.curse){s.curse=null;notices.push('Проклятие артефакта снято.');}
    if(s.burden){notices.push('Артефакт не доставлен: святилище осталось позади, награда утрачена.');s.burden=null;}
    if(s.debt){if(actualBattle)s.debt.remaining--;notices.push(s.debt.remaining<=0?'Обет сундуку выполнен: два усиленных боя пройдены.':'Обет сундуку истёк вместе с этажом; оставалось боёв: '+s.debt.remaining+'.');s.debt=null;}
    if(s.pact?.negative){notices.push('Сделка с Лирой завершилась на финале этажа.');s.pact=null;}
    return notices;
  }
  function describe(m,choices,c){
    const s=state(m);if(!s)return {notices:[],previews:[],fragmentIds:[],realmLocked:false};
    const notices=[];
    const relic=activeCurse(s);if(relic)notices.push(relic[0]+' до конца этажа · '+relic[1]);
    const prep=m.living.combat?.pending;if(prep?.sealCount)notices.push('Ослабление хранителя: −'+(prep.sealCount*5)+'% здоровья');if(prep?.ambush)notices.push('Засада: +6 блока в следующем бою');if(prep?.shrine)notices.push('Благословение: '+({strength:'сила +1',dexterity:'ловкость +1',draw:'добор 1 карты',block:'+6 блока',weak:'слабость 1'}[prep.shrine.effect]||'подготовка')+' в следующем бою');
    if(s.burden)notices.push('Артефакт: донести до святилища'+(!downstream(m,node(m,m.currentNodeId)||m.start,shrineNode)?' · далее нет святилища, ноша будет утрачена на финале':''));
    if(s.debt)notices.push('Долг: '+s.debt.amount+' серебра · '+s.debt.remaining+' боёв (+5% урон врагов, включая финал)');
    if(s.hunt?.phase==='pursuing')notices.push(s.hunt.remaining?'Преследователь отстаёт на '+s.hunt.remaining+' комнаты':'Преследователь настигнет в следующем обычном бою');
    if(s.guide?.remaining)notices.push((s.guide.kind==='rescued'?'Спасённый проводник':'Проводник')+' поможет в следующем событии');
    if(s.pact)notices.push('Подготовка: '+({bark:'кора · +5 блока',veil:'тень · −6% урона врагов',thorn:'шип · −8% здоровья врагов','smith-guard':'усиленная защита','smith-edge':'заточка оружия','lira-deal':'плата Лире'}[s.pact.kind]||'следующий бой'));
    if(s.quest?.phase==='active')notices.push('Оковы отражения: завершить '+s.quest.remaining+' комнаты');
    return {notices,previews:(Array.isArray(choices)?choices:[]).map(x=>node(m,x)).filter(Boolean).map(x=>({nodeId:x.id,offer:makeOffer(m,x,c)})).filter(x=>x.offer).map(x=>({nodeId:x.nodeId,kind:x.offer.kind,title:x.offer.title})),fragmentIds:s.fragments.slice(),realmLocked:!realmAllowed(m,'real')};
  }
  // One bounded story per chapter. The player chooses at the entrance, then
  // follows the thread across seven consecutive first-clear floors.
  function storyView(c,m){
    const floor=stage(m), start=Math.floor((floor-1)/50)*50+1, end=start+6, id='echo-'+start;
    if(!c||!m?.living||floor<start||floor>end||Number(c.progress?.highestEver)>=floor)return null;
    const records=c.progression?.towerStories||{}, row=records[id];
    if(row?.claimed)return null;
    const entrance=m.currentNodeId==='start';
    const chapter=Math.floor((start-1)/50);
    const episodes=[
      ['Потерянный голос','Голос отзывается из рунического камня.','Первый след проходит сквозь печать.','В камне загорается знакомое имя.','Осколок напоминает голос; удержать обещание или отдать часть силы?','За дверью шепчет тот же голос.','Следы сходятся у заключительной печати.','Последняя печать: доведи поиски до конца.'],
      ['Пепельная клятва','Из пепла проступил уцелевший знак.','Осколок отзывается теплом.','В пепле виднеются имена путников.','Огонь требует отпустить часть памяти.','Знак светится перед воротами.','Пламя становится почти белым.','Последняя печать: верни долг огню.'],
      ['Песнь глубины','Под сводом затопленной крипты раздаётся голос.','В воде проступает отражение печати.','Отголосок ведёт сквозь собор.','Вода просит вернуть один осколок.','Незнакомая песня становится яснее.','Слышна последняя нота.','Последняя печать: закончи песнь.'],
      ['Звезда в пепле','В небесной кузне найдено холодное зерно.','Осколок звенит над наковальней.','След ведёт к закрытым воротам.','Кузница просит вернуть часть жара.','Голос крепнет в раскалённом металле.','Последний осколок зовёт из глубины.','Последняя печать: заверши ковку.'],
      ['Последняя дверь','Из-за трона слышен незнакомый голос.','Отражение повторяет знак.','Осколок зовёт к пустому трону.','Тень требует оставить часть памяти.','Из темноты слышится ответ.','У конечной двери вспыхивает печать.','Последняя печать: открой голосу путь.']
    ][chapter]||[];
    const title='Семь печатей: '+episodes[0],art=['assets/ui/asset-polish/events/altar.webp','assets/ui/sections/forge-lava-hall.jpg','assets/ui/asset-polish/events/portal.webp','assets/ui/sections/forge-workshop-wide.jpg','assets/ui/sections/community/tower-cathedral.webp'][chapter];
    if(!row)return floor===start&&entrance?{id,title,art,progress:0,start,end,description:episodes[1]+' Верни семь осколков на семи этажах подряд. Пропуск этажей прервёт историю.',options:[{id:'memory',label:'Сохранить память · награда серебром'},{id:'mercy',label:'Освободить голос · восстановление ОЗ'}]}:null;
    if(row.start!==start||!['memory','mercy'].includes(row.path)||!Number.isInteger(row.last)||row.last<start-1||row.last>end)return null;
    if(row.last+1!==floor)return {id,title,art,progress:row.last-start+1,start,end,path:'Цепочка прервана',description:'Этаж был пропущен. Продолжить эту историю и получить её награду уже нельзя.',options:[]};
    return {id,title,art,progress:row.last-start+1,start,end,path:row.path==='memory'?'Память':'Милосердие',description:episodes[floor-start+1]+' Заверши этаж.',options:floor===start+3&&entrance&&!row.second?[{id:'keep',label:'Удержать обещание · награда +50%'},{id:'release',label:'Отпустить осколок · до 10% ОЗ сейчас'}]:[]};
  }
  function chooseStory(c,m,choice,maxHp){
    const v=storyView(c,m);if(!v?.options.some(o=>o.id===choice))return false;
    c.progression=c.progression||{};c.progression.towerStories=c.progression.towerStories||{};
    const rows=c.progression.towerStories,row=rows[v.id];
    if(!row){const start=stage(m);rows[v.id]={start,path:choice,last:start-1,second:null,claimed:false};}
    else{row.second=choice;if(choice==='release'&&Number(maxHp)>0)c.run.playerHp=Math.min(maxHp,Math.max(1,Number(c.run.playerHp)||1)+Math.round(maxHp*.1));}
    return true;
  }
  function finishStory(c,m,maxHp){
    if(!m?.completed||!c?.progression?.towerStories)return null;
    const floor=stage(m),start=Math.floor((floor-1)/50)*50+1,end=start+6,id='echo-'+start,row=c.progression.towerStories[id];
    if(!row||row.claimed||row.last!==floor-1||row.start!==start||!['memory','mercy'].includes(row.path)||floor>end)return null;
    row.last=floor;
    if(floor!==end)return 'Семь печатей: осколок '+(floor-start+1)+' / 7.';
    row.claimed=true;const boost=row.second==='keep'?1.5:1;
    if(row.path==='memory'){const silver=Math.min(300,Math.round((70+start*.5)*boost));c.silver=wallet(c)+silver;return 'Семь печатей завершены · +'+silver+' серебра. Награда получена один раз.';}
    if(Number(maxHp)>0)c.run.playerHp=Math.min(maxHp,Math.max(1,Number(c.run.playerHp)||1)+Math.round(maxHp*.25*boost));
    return 'Семь печатей завершены · голос освобождён, восстановлено до '+Math.round(25*boost)+'% ОЗ.';
  }
  return Object.freeze({VERSION,guardView,guardStep,memoryView,acceptMemory,memoryTrial,finishMemory,bossSeal,breaksSeal,ensure,realmAllowed,offer,resolve,complete,frontier,isAvailable,battlePlan,finishFloor,describe,riddleAnswer,getLoreFragments,recordLoreFragment,storyView,chooseStory,finishStory});
});

