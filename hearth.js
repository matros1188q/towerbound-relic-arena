(function(){
"use strict";
const ranks=['Обычный','Редкий','Эпический','Легендарный','Богоподобный'],
houses=['Хижина у огня','Олений двор','Обитель звёзд','Львиный чертог','Небесный дворец'],
points=[5,12,25,50,100],caps=[8,14,22,32,45],goals=[40,120,300,700,1500],
floors=[0,20,60,120,200],levels=[0,30,100,260,650],max=[[0,0,0],[0,0,0],[3,0,0],[5,3,0],[8,5,5]];
const valid=(x,n)=>Number.isInteger(x)&&x>=0&&x<n;
const peak=s=>Math.max(0,...s.characters.map(h=>Number(h.progress?.highestEver)||0));
const collections=[...ranks,'Трофеи','Мастерская','Добыча'];
const bossFloors=Array.from({length:20},(_,i)=>10*(1+i+Math.floor((i+1)/4)));
const labels=[
 'Волчья кость|Горгулья|Ночной страж|Паук|Змей|Рога охоты|Ворон|Колосс|Венец|Дракон|Аметист|Бездна|Часы рока|Призрак|Лич|Лев|Феникс|Клинок|Око|Башня',
 'Верстак|Станок|Наковальня|Прялка|Горн|Песочные часы|Лютня|Свитки|Зелья|Печь|Скамья|Качалка|Чаша|Вешалка|Кафедра|Стол мастера|Колокольцы|Мольберт|Телескоп|Аквариум',
 'Знамя|Череп|Канделябр|Барабан|Курильница|Обелиск|Луна|Гонг|Маска|Щит|Часы|Яйцо дракона|Жаровня|Корона|Меч|Портал|Гримуар|Роза|Звезда|Древо'
].map(x=>x.split('|'));
const quality=i=>i<100?Math.floor(i/20):Math.floor(i%20/4);
const price=i=>[5,12,25,50,100][quality(i)];
const owned=s=>new Set(Array.isArray(s.account.refugeDecor1)?s.account.refugeDecor1.filter(i=>valid(i,160)&&i>=100):[]);
const suites=[
 ['У камина',[0,5,11,12]],
 ['Звездочёт',[3,9,15,16]],
 ['Тихий сад',[8,10,13,14]],
 ['Покои правителя',[1,4,6,18]],
 ['Вечер менестреля',[2,7,17,19]]
];
function furnitureSets(items){
 const groups=new Map();
 for(const [id,r] of items){
  if(id>=100)continue;
  const tier=quality(id),group=suites.findIndex(([,ids])=>ids.includes(id%20));
  if(group<0)continue;
  const key=[r,tier,group].join('/');
  if(!groups.has(key))groups.set(key,{room:r,tier,group,missing:suites[group][1].map(n=>n+tier*20)});
  const entry=groups.get(key);
  entry.missing=entry.missing.filter(n=>n!==id);
 }
 const rows=[...groups.values()].sort((a,b)=>a.missing.length-b.missing.length);
 return {rows,extra:rows.reduce((sum,e)=>sum+(e.missing.length?0:points[e.tier]),0)};
}
const times=['Авто','Рассвет','День','Закат','Ночь'],weather=['Авто','Ясно','Дождь','Снег','Туман'];
function skyState(s,now=new Date()){
 const pref=s.account.hearthSky||{};
 const time=valid(pref.time,5)?pref.time:0,sky=valid(pref.sky,5)?pref.sky:0;
 const h=now.getHours(),block=Math.floor(now.getTime()/10800000);
 return {time,sky,phase:time||(h<5?4:h<8?1:h<18?2:h<21?3:4),effect:sky||[1,2,1,4,1,3,1][block%7]};
}
function history(s){return Array.isArray(s.account.hearthVictories)?s.account.hearthVictories:[]}
function awardDecor(s,c,stage,roll=Math.random){
 const r=c?.run,f=stage?.stage;
 if(!r?.active||r.stage!==stage||!r.id||r.id==='training'||!(r.playerHp>0)||r.dailyChallengeActive||
   !Number.isInteger(f)||f<1||f>250||stage.autoReplay||stage.temporaryEncounterType||stage.encounterResolution||
   stage.secretFloorNodeId||stage.expeditionRoute==='swift'||stage.expedition&&!stage.expeditionFinal||
   !stage.mobs?.length||!stage.mobs.every((_,i)=>stage.killedIndices?.includes(i)))return [];
 const inventory=owned(s),fresh=[];
 const boss=stage.boss===true&&stage.mobs.some(m=>m?.type==='boss');
 if(boss){
  const entry={floor:f,hero:String(c.name||'Герой').slice(0,48),at:Date.now()};
  s.account.hearthVictories=[entry,...history(s).slice(0,29)];
 }
 const index=bossFloors.indexOf(f);
 if(boss&&index>=0&&!inventory.has(100+index))fresh.push(100+index);
 if(boss||roll()<.15){
  const pool=Array.from({length:20},(_,i)=>140+i).filter(i=>floors[quality(i)]<=f&&!inventory.has(i));
  if(pool.length)fresh.push(pool[Math.floor(roll()*pool.length)]);
 }
 if(fresh.length)s.account.refugeDecor1=[...inventory,...fresh];
 return fresh.map(i=>'Убежище · '+(i<120?'трофей ':'')+labels[Math.floor(i/20)-5][i%20]);
}
const usable=a=>a?.type==='craft_material'&&a.id&&a.locked!==true&&Number.isSafeInteger(a.quantity)&&a.quantity>0;
const cores=c=>(c?.bag||[]).reduce((sum,a)=>sum+(usable(a)?a.quantity:0),0);
function craft(s,id,heroId,persist){
 const c=s.characters.find(h=>h.id===heroId),account=s.account,inventory=owned(s);
 if(!c||s.activeCharacterId!==heroId||!valid(id,140)||id<120||inventory.has(id)||peak(s)<floors[quality(id)]||cores(c)<price(id))return false;
 const old=c.bag,prior=account.refugeDecor1,found=c.run?.foundItemIds,spent=new Set();
 let left=price(id);
 c.bag=old.flatMap(a=>{
  if(!left||!usable(a))return [a];
  const count=Math.min(a.quantity,left);left-=count;
  if(count===a.quantity){spent.add(a.id);return []}
  return [{...a,quantity:a.quantity-count}];
 });
 if(Array.isArray(found))c.run.foundItemIds=found.filter(i=>!spent.has(i));
 account.refugeDecor1=[...inventory,id];
 try{if(!left&&persist()===true)return true}catch{}
 c.bag=old;if(Array.isArray(found))c.run.foundItemIds=found;
 if(prior===undefined)delete account.refugeDecor1;else account.refugeDecor1=prior;
 return false;
}
function model(s,guest){
 const raw=guest||s.account.hearth1||{items:[[0,0,25,70],[2,0,50,80],[4,0,76,70]]};
 const floor=peak(s),rawRank=valid(raw.rank,5)?raw.rank:0,items=[],seen=new Set();
 const inventory=owned(s),unlocked=id=>id<100?floor>=need(id):inventory.has(id);
 for(const a of Array.isArray(raw.items)?raw.items:[]){
  if(!Array.isArray(a))continue;
  const [id,r,x,y]=a;
  if(!valid(id,160)||(!guest&&id>=100&&!unlocked(id))||seen.has(id)||!valid(r,rawRank+1)||!valid(x,101)||!valid(y,101)||items.length>=caps[rawRank]||items.filter(i=>i[1]===r).length>=slots(rawRank,r))continue;
  seen.add(id);items.push(a[4]===1?[id,r,x,y,1]:[id,r,x,y]);
 }
 const sets=furnitureSets(items);
 const score=sets.extra+items.reduce((v,[i])=>v+points[quality(i)],0);
 const rank=guest?rawRank:Math.max(rawRank,comfortRank(score));
 const bonus=max[rank].map(v=>Math.floor(v*Math.min(1,score/goals[rank])*100)/100);
 return {rank,rawRank,items,score,sets,bonus,unlocked,floor};
}
function need(id){return [0,20,60,120,200][Math.floor(id/20)]+Math.max(0,id%20-4)*2}
function slots(k,r){return [[8],[8,6],[8,7,7],[8,8,8,8],[9,9,9,9,9]][k][r]}
function roomComfort(items,sets,room){
 const placed=items.filter(a=>a[1]===room),base=placed.reduce((sum,[id])=>sum+points[quality(id)],0);
 const extra=sets.rows.filter(e=>e.room===room&&!e.missing.length).reduce((sum,e)=>sum+points[e.tier],0);
 return {base,extra,total:base+extra,count:placed.length};
}
// Home ranks are permanent once a valid furniture commit saves them. Existing
// eligible layouts are rendered at their effective rank without a write.
function comfortRank(score){return levels.reduce((rank,threshold,i)=>score>=threshold?i:rank,0)}
function nextHomeRecord(s,items,people){
 const before=model(s);
 const old=s.account.hearth1,prior=old&&typeof old==='object'&&!Array.isArray(old)?old:{};
 const record={...prior,rank:before.rank,items,residents:people};
 const trial={...s,account:{...s.account,hearth1:record}},validated=model(trial);
 if(validated.items.length!==items.length)throw Error('INVALID_HOME_LAYOUT');
 return {...record,rank:validated.rank};
}
const favoriteRoom={duelist:4,shaman:4,elemental:2,bishop:2,assassin:3,destroyer:3,dragonkin:3};
const ROOM_VISIT_MS=90000;
function roomPopulation(s,rank,currentRoom,tick=Math.floor(Date.now()/ROOM_VISIT_MS)){
 const active=s.activeCharacterId,others=s.characters.filter(h=>h.id!==active);
 const turn=Math.max(0,Math.floor(tick)),n=Math.min(others.length,[0,1,2,1][turn%4]);
 const visitors=new Set(Array.from({length:n},(_,i)=>others[(Math.floor(turn/4)+turn%4+i)%others.length].id));
 const assigned=Object.create(null);
 for(const h of s.characters){
  const favorite=favoriteRoom[h.classId];
  assigned[h.id]=h.id===active?currentRoom:visitors.has(h.id)?0:valid(favorite,rank+1)?favorite:null;
 }
 return assigned;
}
// Presentation-only catalogue: availability is always the canonical unlock predicate.
function furnitureCatalog(m,room,category=-1,filter='available'){
 const ids=Array.from({length:160},(_,i)=>i).filter(i=>category===-1||Math.floor(i/20)===category);
 const placedById=new Map(m.items.map(a=>[a[0],a]));
 const list=ids.map(id=>{
  const placed=placedById.get(id),open=m.unlocked(id);
  const status=placed?(placed[1]===room?'room':'elsewhere'):open?'available':'locked';
  return {id,status,open,placedRoom:placed?.[1]??null,canCraft:status==='locked'&&id>=120&&id<140&&m.floor>=floors[quality(id)]};
 });
 const counts={available:list.filter(x=>x.status!=='locked').length,room:list.filter(x=>x.status==='room').length,locked:list.filter(x=>x.status==='locked').length,unplaced:list.filter(x=>x.status==='available').length,all:list.length};
 const order={available:0,room:1,elsewhere:2,locked:3};
 const rows=list.filter(x=>filter==='all'||filter==='available'&&x.status!=='locked'||filter==='room'&&x.status==='room'||filter==='locked'&&x.status==='locked'||filter==='unplaced'&&x.status==='available').sort((a,b)=>order[a.status]-order[b.status]||a.id-b.id);
 return {total:ids.length,counts,rows};
}
globalThis.TBHearth={model,skyState,awardDecor,craft,comfortRank,nextHomeRecord,roomPopulation,furnitureCatalog,bonus:s=>model(s).bonus};
if(typeof document==='undefined')return;
const rooms=['Гостиная','Спальня','Библиотека','Зал славы','Обсерватория'];
// Furniture IDs, unlock rules and persistence remain canonical; only labels localize.
const editorEnglish=()=>globalThis.TowerboundLocale?.getLanguage?.()==='en';
const editorText=(ru,en)=>editorEnglish()?en:ru;
const editorRooms=['Living room','Bedroom','Library','Hall of fame','Observatory'];
const editorRanks=['Common','Rare','Epic','Legendary','Godlike'];
const editorCollections=[...editorRanks,'Trophies','Workshop','Loot'];
const editorRoom=i=>editorText(rooms[i],editorRooms[i]);
const editorRank=i=>editorText(ranks[i],editorRanks[i]);
const editorTitles=[
 'Armchair|Bed|Table|Cabinet|Chest|Fireplace|Mirror|Candles|Statue|Clock|Fern|Rug|Lantern|Vase|Fountain|Globe|Crystal|Harp|Throne|Cauldron',
 'Wolf bone|Gargoyle|Night guardian|Spider|Serpent|Hunting horns|Raven|Colossus|Crown|Dragon|Amethyst|Abyss|Doom clock|Ghost|Lich|Lion|Phoenix|Blade|Eye|Tower',
 'Workbench|Loom|Anvil|Spinning wheel|Forge|Hourglass|Lute|Scrolls|Potions|Oven|Bench|Rocking chair|Bowl|Coat rack|Lectern|Master table|Bells|Easel|Telescope|Aquarium',
 'Banner|Skull|Candelabra|Drum|Censer|Obelisk|Moon|Gong|Mask|Shield|Clock|Dragon egg|Brazier|Crown|Sword|Portal|Grimoire|Rose|Star|Tree'
].map(x=>x.split('|'));
const editorTitle=id=>editorText(title(id),({50:'Bellflowers',70:'Scarlet lilies',90:'Moonflowers'})[id]||editorTitles[id<100?0:Math.floor(id/20)-4][id%20]);
const editorHomeRank=i=>editorText(houses[i],['Fireside cottage','Stag court','Star abode','Lion hall','Celestial palace'][i]);
// Per-cell alpha contact measurements from the existing eight approved 5×4 atlases.
// Stored placement coordinates and floor mapping are unchanged. The render-only
// anchor meets the visible art, even when transparent padding varies by sprite.
const furnitureContacts=[
 [95.63,54.06,8.13],[94.38,56.25,35],[85,37.81,15.63],[93.75,40,43.75],[87.5,39.06,30.63],[95.63,49.38,52.5],[96.25,54.38,52.5],[93.13,50.94,31.88],[96.25,46.56,44.38],[96.25,45.63,38.75],[87.5,48.44,44.38],[86.88,51.88,18.75],[86.88,48.13,23.75],[85.63,45.63,31.25],[90,47.81,66.88],[95.63,53.13,42.5],[90.63,48.44,50.63],[96.25,37.81,44.38],[96.25,51.56,71.88],[93.75,45.94,54.38],
 [96.25,66.25,23.75],[96.88,32.81,13.13],[87.5,50.31,56.88],[96.88,35.94,44.38],[88.75,29.69,18.13],[96.25,47.5,83.75],[96.88,49.69,59.38],[96.88,49.69,36.88],[96.88,49.69,55.63],[96.88,50.31,40.63],[93.75,49.06,31.88],[80,58.44,21.88],[96.88,50.31,46.88],[96.88,50,40],[96.88,48.75,72.5],[96.88,50.31,61.88],[96.88,51.56,60.63],[96.88,47.81,51.88],[96.88,49.38,63.75],[96.88,50,61.25],
 [96.25,36.25,26.25],[95.63,50.94,29.38],[89.38,55.94,39.38],[96.25,45.63,55],[90.63,33.44,13.13],[96.88,49.69,81.88],[96.88,50,65],[96.88,50,30],[96.88,48.13,50],[96.88,50,43.75],[96.88,50.94,28.13],[80,42.5,20],[95.63,50,11.25],[96.88,50.63,35],[94.38,50,72.5],[96.25,50.31,51.88],[96.88,46.25,60],[96.88,43.75,48.75],[96.88,50,75],[96.25,49.69,6.88],
 [96.25,58.13,13.75],[95.63,65,30],[88.75,58.13,36.25],[96.88,50.31,74.38],[93.75,33.75,12.5],[96.88,46.25,80],[96.88,49.69,65.63],[96.88,49.06,43.13],[96.88,49.69,66.88],[96.88,50,51.25],[96.88,50.94,29.38],[83.13,59.69,34.38],[96.25,50,35],[96.88,49.69,40.63],[96.88,49.69,80.63],[96.88,49.38,56.25],[96.88,50,60],[96.88,41.88,43.75],[96.88,49.69,89.38],[96.25,49.06,69.38],
 [96.25,39.69,10.63],[96.25,49.38,42.5],[85.63,37.5,65],[96.88,50,72.5],[88.13,34.06,18.13],[96.25,49.69,73.13],[96.88,50,62.5],[96.88,49.69,33.13],[96.88,50.31,59.38],[96.88,50,43.75],[96.88,58.75,47.5],[81.88,42.19,18.13],[95.63,50.31,6.88],[96.25,49.38,31.25],[96.88,50,56.25],[96.88,50.94,48.13],[96.25,51.25,63.75],[96.88,41.56,50.63],[96.88,49.69,86.88],[96.88,50.31,58.13],
 [96.25,52.19,61.88],[96.25,50.94,60.63],[90,50.63,58.75],[96.25,50.63,66.25],[96.25,50,63.75],[96.25,50.31,55.63],[96.25,52.19,60.63],[96.25,50.94,64.38],[96.25,49.69,61.88],[96.25,49.06,56.88],[96.25,50.63,61.25],[96.25,51.25,63.75],[96.25,52.19,61.88],[96.25,53.75,60],[96.25,52.5,65],[96.25,54.69,56.88],[96.25,52.19,54.38],[96.25,53.44,58.13],[96.25,51.56,56.88],[96.25,50.31,56.88],
 [96.25,30.94,16.88],[96.25,29.06,36.88],[91.88,48.44,49.38],[96.88,45.31,68.13],[96.25,49.69,86.88],[95.63,49.69,54.38],[96.25,46.56,58.13],[96.88,52.81,68.13],[96.88,38.44,50.63],[96.25,48.44,66.88],[85,15.63,20],[96.25,62.5,37.5],[96.88,44.69,59.38],[96.88,43.75,32.5],[96.88,48.13,50],[96.88,55.94,64.38],[96.25,51.56,34.38],[96.25,50.94,65.63],[96.88,50.63,55],[96.88,51.56,79.38],
 [94.38,51.88,7.5],[93.75,72.19,38.13],[96.25,49.69,35.63],[96.88,48.75,57.5],[96.25,49.69,26.88],[96.88,50,60],[96.88,49.69,91.88],[94.38,50,93.75],[94.38,54.69,43.13],[96.25,51.56,18.13],[95.63,49.06,50.63],[96.25,50.31,49.38],[95.63,50.31,45.63],[88.13,50,75],[95,15.31,13.13],[96.88,50,90],[94.38,32.19,28.13],[93.13,35.31,45.63],[88.13,47.81,55.63],[95,53.75,52.5]
];
const suspendedDecor=new Set([140,148,149,154,156,158]);
const groundedDecor=id=>!(id<100&&id%20===11)&&!suspendedDecor.has(id);
const emitters=[5,7,12,14,16,19];
// The existing effects stay local; match their hue to the visible emitter.
const furnitureGlow=[
 ['#ffb45c5e','#ffd19459','#ffbf6a5e','#8fc9ed33','#b37dff58','#b16dfc58'],
 ['#ffad695e','#ffd58a59','#f6c7665e','#9ad9d436','#65d67c58','#61df8758'],
 ['#b268ff64','#c999ff59','#b075ff5c','#b78cff3d','#ab62ff60','#b56cff60'],
 ['#ffae535e','#ffd08459','#ffad545e','#84c9f63a','#ef52625a','#ef53675a'],
 ['#559dff64','#ffe4a95c','#78baff62','#83d5ff3d','#659bff60','#5bb5ff60']
];
const glowOrigin=[65,33,52,58,50,45];
function furniturePresentation(id,mirror=false,den=false){
 const contact=furnitureContacts[id],ground=groundedDecor(id),type=id%20,light=id<100?emitters.indexOf(type):-1;
 let style='';
 if(contact&&(ground||den)){
  const [bottom,center,width]=contact,angle=mirror?100-center:center;
  // A soft contact shadow spans the visible footprint, not the transparent cell.
  const shadowX=50+(angle-50)*.35,shadowW=Math.max(36,Math.min(88,width+20));
  const y=bottom+(den&&suspendedDecor.has(id)?7:0);
  style+='--hh-contact-y:'+y+'%;--hh-contact-x:'+shadowX.toFixed(2)+'%;--hh-contact-w:'+shadowW.toFixed(2)+'%;';
 }
 if(light>=0)style+='--hh-glow:'+furnitureGlow[Math.floor(id/20)][light]+';--hh-glow-y:'+glowOrigin[light]+'%;';
 return {style,ground,light:light>=0};
}

const meetings=[
 [5,'Кто оставил у камина сапоги?','Я. И если они опять загорятся, на этот раз буди меня.'],
 [3,'Ты дочитал книгу про последний этаж?','Там вырвана последняя страница. Очень в духе Башни.'],
 [2,'Я спрятал карту под столом.','Отлично. Осталось вспомнить, под каким.'],
 [17,'Знаешь что-нибудь бодрое?','Знаю. Но соседи и так считают нас проклятием.'],
 [19,'А это точно чай?','Уже нет. Ты слишком долго ждал.'],
 [-1,'На этот раз я пойду первым.','Договорились. А сундуки по-прежнему проверяю я.'],
 [-1,'Слышал шаги за дверью?','Это я. Три раза возвращался за ключом.'],
 [-1,'В Башне сегодня тихо.','Вот потому я и закрыл дверь на два засова.']
];
const petLines={
 wolf:['подставляет голову под ладонь','приносит брошенную перчатку'],
 owl:['закрывает глаза и распушает перья','ловит тень на стене'],
 raven:['тихо щёлкает клювом','прячет блестящую пуговицу'],
 bat:['укутывается в крылья','делает круг над головой'],
 golem:['тихонько гудит','складывает из камней маленькую башню']
};
const spots=[[32,66],[66,66],[49,59],[18,70],[81,70],[50,77],[36,77],[64,77],[49,70],[28,59],[72,59]];
function places(heroes,items,task,fixture=()=>null){
 const used=[],result=[];
 const ordered=heroes.map((h,i)=>[h,i]).sort(([a],[b])=>Number(!!task(b))-Number(!!task(a)));
 ordered.forEach(([h,i])=>{
  const goal=items.find(a=>a[0]===fixture(h))||items.find(a=>a[0]<100&&task(h)?.[1].includes(a[0]%20));
  const [x,y]=goal?[goal[2],goal[3]+7]:spots[i%spots.length];
  const cost=([a,b])=>Math.hypot(a-x,b-y)+
    (used.some(([u,v])=>Math.abs(a-u)<13&&Math.abs(b-v)<14)?100:0)+
    (items.some(f=>Math.abs(a-f[2])<9&&Math.abs(b-f[3])<8)?40:0);
  const pos=spots.slice().sort((a,b)=>cost(a)-cost(b))[0];
  used.push(pos);result[i]=pos;
 });
 return result;
}
function meeting(a,b,items,turn,room=0){
 const contextual=globalThis.TBHearthDialogue?.pair(a,b,{room,items,turn,day:Math.floor(Date.now()/86400000)});
 if(contextual)return contextual;
 const options=meetings.filter(([id])=>id<0||items.some(x=>x[0]<100&&x[0]%20===id));
 const [,ask,answer]=options[turn%options.length];
 return a.name+' · '+ask+'\n'+b.name+' · '+answer;
}
function stopLife(node){globalThis.TBHearthMotion?.detach(node);globalThis.TBHearthSound?.detach(node);node.hearthDragCleanup?.();clearTimeout(node.skyTimer);clearInterval(node.lifeTimer);clearInterval(node.residentTimer);node.lifeTimer=null;node.residentTimer=null}
const ui=new WeakMap(),homeViewByState=new WeakMap();
const positions=[[24,65],[76,65],[50,84],[50,60],[35,76],[65,76],[15,72],[85,72],[50,72]];
function freeSpot(items){
 return positions.find(([x,y])=>!items.some(a=>Math.abs(a[2]-x)<7&&Math.abs(a[3]-y)<6))||[50,70];
}
const spriteRows=['assassin','destroyer','bishop','shaman','duelist','dragonkin','elemental'];
const activities=[
 ['У камина',[5,7,12],'«В такой вечер можно и отложить поход до утра.»'],
 ['За чтением',[3],'«Здесь на полях кто-то нарисовал карту Башни.»'],
 ['За столом',[2],'«Садись. Я как раз собирался рассказать о последнем походе.»'],
 ['Музыка',[17],'«Слышишь? Даже эхо в этих стенах звучит иначе.»'],
 ['Алхимия',[19,16],'«Только не трогай колбу. В прошлый раз пришлось менять потолок.»'],
 ['Отдохнуть',[0,18],'«Наконец-то можно снять сапоги.»'],
 ['Спать',[1],'«Если Башня опять позовёт, скажи, что меня нет.»']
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
 const priorHomeView=homeViewByState.get(s);
 let room=priorHomeView?.room||0,mode='Жители',tier=-1,chosen=-1,guest=null,message='',person=-1,talk=0;
 if(!valid(room,model(s).rank+1))room=0;
 const roomArt=globalThis.TBHearthRoomArt;
 let artRevision=0,roomFitRequested=false,artRetryOnEntry=true,rankReveal=null;
 const displayPoint=(art,x,y)=>roomArt?.display(art,x,y)||[x,y];
 const actorPoint=(art,x,y)=>roomArt?.actor(art,x,y)||[x,y];
 const artAttribute=art=>art?' data-hh-rank-art="'+art.rank+':'+art.room+'"':'';
 const artStyle=art=>roomArt?.stageStyle(art)||'';
 function loadStageArt(rank,roomIndex,revision,stillCurrent,redraw,retry=false){
  if(!roomArt||roomArt.ready(rank,roomIndex))return;
  roomArt.ensure(rank,roomIndex,{retry}).then(entry=>{
   if(entry&&node.isConnected&&artRevision===revision&&stillCurrent()&&!node.hearthDragCleanup&&!node.matches(':active')&&!node.querySelector('.hh-plan,.hh-view'))redraw();
  });
 }
 const defaultRoomZoom=()=>{
  const portrait=!!globalThis.matchMedia?.('(orientation: portrait) and (max-width: 700px)').matches;
  return roomArt?.defaultZoom(roomArt.get(model(s,guest).rank,room),portrait)??(portrait?1:0);
 };
 function revealNaturalFit(){
  const tabs=node.querySelector('nav.hh-early-room-tabs,nav'),stage=node.querySelector('.hh-room-scroll>.hh-stage');
  if(!tabs||!stage||preview||node.hearthDragCleanup||keyboardInput)return;
  let scroll=node.parentElement;
  while(scroll&&scroll!==document.body&&!(scroll.scrollHeight>scroll.clientHeight+1&&/auto|scroll|overlay/.test(getComputedStyle(scroll).overflowY)))scroll=scroll.parentElement;
  if(!scroll||scroll===document.body)scroll=document.scrollingElement;
  if(!scroll)return;
  const vp=globalThis.visualViewport,viewportTop=vp?.offsetTop||0,viewportBottom=viewportTop+(vp?.height||innerHeight);
  const clip=scroll===document.scrollingElement?{top:viewportTop,bottom:viewportBottom}:scroll.getBoundingClientRect();
  const head=document.querySelector('#tbRpg .tb-home-topbar.tb-ch-topbar'),dock=document.getElementById('tbGlobalBottomNav');
  const top=Math.max(viewportTop,clip.top,head?.getBoundingClientRect().bottom||0)+4;
  const dockTop=dock?Math.min(viewportBottom,...[dock,...dock.children].map(c=>c.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0).map(r=>r.top)):viewportBottom;
  const bottom=Math.min(viewportBottom,clip.bottom,dockTop-14);
  const a=tabs.getBoundingClientRect(),b=stage.getBoundingClientRect(),zoom=node.querySelector('.hh-room-zoom')?.getBoundingClientRect();
  const groupTop=Math.min(a.top,b.top,zoom?.top??b.top),groupBottom=Math.max(a.bottom,b.bottom),delta=Math.ceil(groupBottom-bottom);
  // Only an explicit fit/room entry: when the entire room and nearby tabs fit,
  // make the smallest vertical scroll that reveals both above the real dock.
  if(delta>0&&groupTop-delta>=top)scroll.scrollTop+=delta;
 }
 let roomFocus=true,roomZoom=defaultRoomZoom(),roomCenter=true,managementOpen=false;
 let furnitureFilter='available',pendingWarning=false,revealSelection=false,keyboardInput=false,focusOverride=null;
  let editorDetailsOpen=false,editorToolsOpen=false,editorReveal=false,recipeReveal=false,removeAsk=false;
 let guestCode='',guestCodeError=false,revealGuestRoom=false;
 node.addEventListener('keydown',()=>{keyboardInput=true},true);
 node.addEventListener('pointerdown',()=>{keyboardInput=false},true);
 const focusScope=el=>el.closest('.hh-stage')?'stage':el.closest('.hh-grid')?'grid':el.closest('.hh-room-management')?'management':'main';
 function focusToken(){
  if(focusOverride){const token=focusOverride;focusOverride=null;return token}
  const active=document.activeElement;
  if(!keyboardInput||!active||!node.contains(active))return null;
  if(active.matches('[data-hh-filter]'))return {kind:'filter'};
   if(active.matches('[data-hh-category]'))return {kind:'category'};
  if(active.matches('summary'))return {kind:'summary',text:active.textContent.trim()};
  const key=active.dataset?.house;if(key)return {kind:'house',key,scope:focusScope(active)};
  const pick=active.dataset?.pick;if(pick)return {kind:'pick',key:pick};
  return null;
 }
 function restoreKeyboardFocus(token){
  if(!token||!keyboardInput)return;
  let target=null;
  const usable=el=>!el.disabled&&el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0;
  if(token.kind==='filter')target=node.querySelector('[data-hh-filter]');
   if(token.kind==='category')target=node.querySelector('[data-hh-category]');
  if(token.kind==='summary')target=[...node.querySelectorAll('summary')].find(el=>el.textContent.trim()===token.text&&usable(el));
  if(token.kind==='pick')target=[...node.querySelectorAll('[data-pick]')].find(el=>el.dataset.pick===token.key&&usable(el));
  if(token.kind==='house'){
   const hits=[...node.querySelectorAll('[data-house]')].filter(el=>el.dataset.house===token.key&&usable(el));
   target=hits.find(el=>focusScope(el)===token.scope)||hits[0];
  }
  if(!target||!usable(target))target=node.querySelector('[data-house="inside-return"]')||[...node.querySelectorAll('nav [data-house]')].find(el=>el.dataset.house===mode&&usable(el));
  if(target&&usable(target))target.focus({preventScroll:true});
 }
 function revealFurniture(){
  if(!revealSelection)return;revealSelection=false;
  const stage=node.querySelector('.hh-stage'),item=stage?.querySelector('[data-house="i'+chosen+'"]');if(!item)return;
  const scroller=node.querySelector('.hh-room-scroll');
  if(scroller){const v=scroller.getBoundingClientRect(),r=item.getBoundingClientRect();const delta=r.x+r.width/2-(v.x+v.width/2);scroller.scrollLeft=Math.max(0,Math.min(scroller.scrollWidth-scroller.clientWidth,scroller.scrollLeft+delta));}
  const rect=item.getBoundingClientRect(),clip=node.closest('.tb-v2')?.getBoundingClientRect();if(rect.top<Math.max(0,clip?.top||0)||rect.bottom>Math.min(window.innerHeight-44,clip?.bottom||window.innerHeight))item.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
 }
  function revealEditorViewport(){
   const stage=node.querySelector('.hh-room-scroll')||node.querySelector('.hh-stage'),primary=node.querySelector('.hh-editor-primary'),catalogueTile=node.querySelector('.hh-editor-grid .hh-editor-tile'),end=primary||node.querySelector('.hh-editor-tabs')||node.querySelector('.hh-catalog-head');
   if(!stage||!end||node.hearthDragCleanup)return;
   let scroll=node.parentElement;
   while(scroll&&scroll!==document.body&&!(scroll.scrollHeight>scroll.clientHeight+1&&/auto|scroll|overlay/.test(getComputedStyle(scroll).overflowY)))scroll=scroll.parentElement;
   if(!scroll||scroll===document.body)scroll=document.scrollingElement;if(!scroll)return;
   const vp=globalThis.visualViewport,viewportTop=vp?.offsetTop||0,viewportBottom=viewportTop+(vp?.height||innerHeight);
   const clip=scroll===document.scrollingElement?{top:viewportTop,bottom:viewportBottom}:scroll.getBoundingClientRect();
   const head=document.querySelector('#tbRpg .tb-home-topbar.tb-ch-topbar'),dock=document.getElementById('tbGlobalBottomNav');
   const top=Math.max(viewportTop,clip.top,head?.getBoundingClientRect().bottom||0)+4;
   const dockTop=dock?Math.min(viewportBottom,...[dock,...dock.children].map(c=>c.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0).map(r=>r.top)):viewportBottom;
   const bottom=Math.min(viewportBottom,clip.bottom,dockTop-8);
   const a=stage.getBoundingClientRect(),nav=node.querySelector('.hh-editor-nav')?.getBoundingClientRect();
   let b=end.getBoundingClientRect();
   if(!primary&&catalogueTile&&roomZoom===0){
    // Show an actionable item, not merely the inventory heading. If space is
    // limited by explicit zoom or a short viewport, prefer scene + filters.
    const tile=catalogueTile.getBoundingClientRect(),available=bottom-top;
    if(tile.height>=44&&tile.bottom-a.top<=available)b=tile;
    else if(tile.height>=44&&tile.top+44-a.top<=available)b={bottom:tile.top+44};
   }
   let first=a.top;if(!preview&&chosen<0&&nav&&b.bottom-nav.top<=bottom-top)first=nav.top;
   if(first>=top&&b.bottom<=bottom)return;
   // Prefer scene and primary action together; when explicit zoom is too tall,
   // keep the primary within reach, with the room still immediately above it.
   const delta=b.bottom-first<=bottom-top?first-top:b.bottom-bottom;
   if(Math.abs(delta)>1)scroll.scrollTop+=delta;
  }
  const button=(key,label,attr='')=>'<button type="button" data-house="'+key+'" '+attr+'>'+label+'</button>';
 const phrases=['Как уютно у тебя дома!','Хочу такой же камин!','Отличная коллекция трофеев!','Спасибо за тёплый приём!','Заглядывай ко мне в гости!','Удачи в Башне!'];
 const user=()=>globalThis.TowerboundCloud?.session?.user?.id;
 const owner=user();
 let social=null,visiting=null,busy=false,warning='',confirmHide=false,request=0;
 function online(){return !!owner&&owner===user()&&!!globalThis.TowerboundCloud?.client}
 const souvenirs=[['Роза',157],['Звезда',158],['Древо',159]];
 function present(kind){
  const gift=souvenirs[kind-1];
  return gift?icon(gift[1])+gift[0]:'';
 }
 function club(shared){
  const medals=social.medals||[],world=social.world||[],presents=social.presents||[];
  const worldRows=world.map(u=>'<div class="hh-result"><b>'+Number(u.place)+'</b><span>'+esc(u.nickname)+(u.mine?' · вы':'')+'</span><b>♥ '+Number(u.votes)+'</b></div>').join('');
  const awards=medals.map(x=>{
   const n=Number(x.place);
   return '<div class="hh-result"><span>'+icon(n===1?109:n<=3?108:104)+'</span><span>'+['','Золотая','Серебряная','Бронзовая'][n<=3?n:0]+(n<=3?' медаль':'Медаль десятки')+'<small>Неделя с '+esc(x.week_start)+'</small></span><b>№ '+n+'</b></div>';
  }).join('');
  return '<section class="hh-club"><h3>Общий рейтинг · топ-50</h3>'+
   '<p>Считаются лайки друзей с понедельника, 03:00 МСК. При равном счёте место общее. За места 1–10 с хотя бы одним лайком — памятная медаль.</p>'+
   (social.place?'<strong>Ваше место · '+Number(social.place)+'</strong> '+button('net-leave','Выйти из рейтинга'):
    shared?'<p>Другие игроки увидят ник, место и лайки. Дом останется доступен только друзьям.</p>'+button('net-join','Участвовать'):'Сначала открой дом друзьям, чтобы участвовать.')+
   '<details><summary>Участники</summary>'+(worldRows||'Участников пока нет')+'</details>'+
   '<details><summary>Мои медали · '+medals.length+'</summary>'+(awards||'Итоги подводятся автоматически каждую неделю.')+'</details>'+
   '<details><summary>Подарки друзей · '+presents.length+'</summary><small>Последние 30 сувениров. Остаются в альбоме и не влияют на уют.</small>'+
   presents.map(x=>'<div class="hh-result"><span>'+present(x.kind)+'</span><span>'+esc(x.nickname)+'</span><small>'+esc(x.day)+'</small></div>').join('')+'</details></section>';
 }
 function socialPanel(){
  if(!online())return '<p>Для визитов к друзьям войди в аккаунт.</p>';
  if(busy)return '<p role="status">Обновляем…</p>';
  const err=warning?'<p role="status">'+esc(warning)+'</p>':'';
  if(visiting){
   const {nickname,liked,note,sent}=visiting;
   const gifting=sent?'<p>Сегодня отправлено · '+souvenirs[sent-1][0]+'</p>':
    '<p>Бесплатный сувенир в альбом · один в день этому другу</p><div class="hh-gifting">'+souvenirs.map((g,i)=>button('net-gift'+(i+1),present(i+1))).join('')+'</div>';
   return err+'<p>'+esc(nickname)+'</p>'+button(liked?'net-unlike':'net-like',liked?'♥ Убрать лайк':'♡ Нравится')+
    '<p>Запись для хозяина · новая заменит предыдущую</p><div class="hh-notes">'+phrases.map((p,i)=>button('net-note'+(i+1),p,'aria-pressed="'+(i+1===note)+'"')).join('')+'</div>'+(note?button('net-erase','Удалить запись'):'')+gifting;
  }
  if(!social)return err+button('net-list','Загрузить дома друзей');
  const shared=social.board.some(x=>x.id===owner);
  const controls=confirmHide?'<p>Закрыть дом, выйти из рейтинга и удалить лайки и записи гостей? Медали и подарки сохранятся.</p>'+button('net-hide','Да, закрыть')+button('keep','Отмена'):
   '<p>Друзья увидят только снимок расстановки. После перестановки обнови его вручную.</p>'+button('net-publish',shared?'Обновить снимок':'Открыть дом друзьям')+(shared?button('hideAsk','Закрыть дом'):'');
  let rank=0;
  const rows=social.board.map((u,i)=>{
   if(!i||u.likes!==social.board[i-1].likes)rank=i+1;
   const text=rank+'. '+(u.id===owner?'Мой дом':esc(u.nickname))+' · ♥ '+Number(u.likes);
   return u.id===owner?'<strong>'+text+'</strong>':button('net-open'+i,text+' · Войти');
  });
  return err+controls+club(shared)+'<h3>Дома друзей · рейтинг недели</h3><small>С понедельника по UTC · только открытые дома</small><div class="hh-notes">'+(rows.join('')||'Пока никто не открыл дом')+'</div>'+button('net-list','Обновить список')+
   '<h3>Моя гостевая книга</h3>'+(social.book.map(x=>'<p><b>'+esc(x.nickname)+'</b> · '+phrases[x.note-1]+'</p>').join('')||'Пока нет записей');
 }
 async function network(key){
  if(!online()||busy)return;
  const token=++request;
  const [,action,num]=/^net-([a-z]+)(\d*)$/.exec(key);
  const target=action==='open'?social?.board[Number(num)]:visiting;
  const args={p_user:owner,p_action:action};
  if(target)args.p_host=target.id;
  if(action==='note'||action==='gift')args.p_note=Number(num);
  if(action==='publish'){
   const {rank,items}=model(s);args.p_layout={rank,items};
  }
  busy=true;warning='';confirmHide=false;draw();
  try{
   const {data,error}=await globalThis.TowerboundCloud.client.rpc('tb_hearth_club',args);
   if(token!==request||!node.isConnected||!online())return;
   if(error||!data)throw error||Error();
   if(target){
    const g=data.layout;
    if(!valid(g?.rank,5)||!Array.isArray(g.items)||model(s,g).items.length!==g.items.length)throw Error();
    visiting={id:target.id,nickname:target.nickname,liked:data.liked,note:data.note,sent:data.sent};
    guest=g;if(action==='open'){room=0;roomCenter=true;artRetryOnEntry=true;revealGuestRoom=true;if(keyboardInput)focusOverride={kind:'house',key:'plan',scope:'main'};}
   }else social=data;
  }catch(e){
   if(token!==request)return;
   warning='Не удалось обновить данные. Проверь соединение и доступ к дому.';
   if(['CLOSED','FRIENDS_ONLY'].includes(e?.message)){guest=visiting=social=null;room=0}
  }finally{
   if(token===request){busy=false;if(node.isConnected)draw()}
  }
 }
 let preview=null;
 const wallY=x=>Math.round(51+Math.abs(50-x)*.47);
 function validSpot(item,items){
  return !items.some(a=>a[0]!==item[0]&&a[1]===item[1]&&Math.abs(a[2]-item[2])<8&&Math.abs(a[3]-item[3])<7);
 }
 let recipe=-1,undo=null,turn=0,companion=-1,paused=false,layoutPresetsOpen=false,activitySlot=Math.floor(Date.now()/ROOM_VISIT_MS);
 const positionsById=new Map();
 function finishRankReveal(receipt){
  receipt.revision=artRevision;
  const current=()=>rankReveal===receipt&&node.isConnected&&owner===user()&&artRevision===receipt.revision&&room===receipt.room&&!guest&&!wing&&!preview&&model(s).rank===receipt.to&&!node.hearthDragCleanup&&!node.querySelector('dialog[open]');
  const reveal=()=>globalThis.TBHearthMotion?.celebrate(node,receipt.from,receipt.to);
  const fallback=()=>{
   if(rankReveal!==receipt)return;
   if(!current()){rankReveal=null;return;}
   if(receipt.fallbackUntil!==undefined)return;
   reveal();
   // Motion may hold an off-screen receipt for five seconds, then show its
   // 1.15s glow. Never interrupt it with a delayed art redraw or replay it.
   receipt.fallbackUntil=performance.now()+(node.querySelector('.hh-rank-glow')?1200:6200);
  };
  const finish=entry=>{
   if(rankReveal!==receipt)return;
   clearTimeout(receipt.timer);
   if(!current()){rankReveal=null;return;}
   if(!entry){fallback();rankReveal=null;return;}
   let gestureDeadline;
   const painted=()=>{
    if(!current()){if(rankReveal===receipt)rankReveal=null;return;}
    // A cached failure or decode can settle within the accepted touch click.
    // Never replace a live pointer target; allow that gesture to release first.
    if(node.matches(':active')){
     gestureDeadline??=performance.now()+500;
     if(performance.now()<gestureDeadline){receipt.timer=setTimeout(painted,40);return;}
     rankReveal=null;return;
    }
    rankReveal=null;draw();
    if(receipt.fallbackUntil===undefined)reveal();
   };
   const wait=receipt.fallbackUntil===undefined?0:Math.max(0,receipt.fallbackUntil-performance.now());
   if(wait)receipt.timer=setTimeout(painted,wait);else painted();
  };
  receipt.timer=setTimeout(fallback,3000);
  roomArt.ensure(receipt.to,receipt.room).then(finish,()=>finish(null));
 }
 function commit(rank,items,people,remember=false){

  if(guest)return;
  const old=s.account.hearth1,hadOld=Object.prototype.hasOwnProperty.call(s.account,'hearth1');
  const before=model(s);
  const oldPeople=residents(s,before.rank);
  try{s.account.hearth1=nextHomeRecord(s,items,people||oldPeople)}catch{chosen=-1;message='Не удалось разместить предметы';draw();return;}
  let ok=false;
  try{ok=save()}catch{}
  if(!ok){if(hadOld)s.account.hearth1=old;else delete s.account.hearth1;chosen=-1;message='Не удалось сохранить обстановку';}
  else{undo=remember?{items:before.items,room,people:oldPeople}:null;const afterRank=model(s).rank;if(afterRank>before.rank)message='Дом улучшен · '+houses[afterRank];}
  const afterRank=ok?model(s).rank:before.rank,upgraded=ok&&afterRank>before.rank;
  const cold=upgraded&&roomArt?.get(afterRank,room)&&!roomArt.ready(afterRank,room);
  if(rankReveal){clearTimeout(rankReveal.timer);rankReveal=null;}
  const receipt=cold?{from:before.rank,to:afterRank,room}:null;
  rankReveal=receipt;
  draw();
  if(receipt)finishRankReveal(receipt);
  else if(upgraded)globalThis.TBHearthMotion?.celebrate(node,before.rank,afterRank);
 }
 // Layout presets are private local metadata. Their application follows
 // the same validated, atomic furniture commit and its existing Undo.
 function saveLayoutMetadata(result){
  if(!result.ok)return false;
  const old=s.account.hearth1,had=Object.prototype.hasOwnProperty.call(s.account,'hearth1'),current=model(s);
  const base=old&&typeof old==='object'&&!Array.isArray(old)?old:{rank:current.rawRank,items:current.items,residents:residents(s,current.rank)};
  s.account.hearth1={...base,[globalThis.TBHearthLayouts.FIELD]:result.value};
  let ok=false;try{ok=save()===true}catch{}
  if(!ok){if(had)s.account.hearth1=old;else delete s.account.hearth1;}
  return ok;
 }
 function layoutReason(result){
  const words={
   UNSUPPORTED:'Этот формат планов нельзя изменить безопасно.',INVALID_NAME:'Введите название от 1 до 24 символов.',STALE:'План или дом изменился. Откройте предпросмотр снова.',
   INVALID_LAYOUT:'Расстановка повреждена или недоступна.',EMPTY:'Этот слот пуст.',CAPACITY:'Расстановка не помещается в открытых комнатах или превышает лимит мебели.',
   LOCKED_ITEMS:'Не все предметы сейчас доступны.',LEGACY_PROTECTED:'В текущем доме есть предметы, которые нельзя перемещать или убирать через план, пока они снова не открыты.',
   UNCHANGED:'Эта расстановка уже используется.'
  };
  return (words[result.reason]||'Не удалось выполнить действие.')+(result.ids?.length?' '+result.ids.map(title).join(' · '):'');
 }
 function layoutPresetsMarkup(){
  const api=globalThis.TBHearthLayouts;if(!api)return '';
  const data=api.read(s),count=data.slots.filter(x=>x.kind==='saved').length;
  return '<details class="hh-layout-presets" '+(layoutPresetsOpen?'open':'')+'><summary>Планы расстановки <small>'+count+'/3</small></summary><p>Сохраняет мебель во всех комнатах. Не выдаёт предметы; уют и ранг рассчитываются по текущим правилам.</p>'+
    (!data.writable?'<p role="status">Формат сохранённых планов пока недоступен.</p>':data.slots.map(slot=>{
     const has=slot.kind!=='empty',valid=slot.kind==='saved',disabled=preview?'disabled':'',label=String(slot.index+1)+(valid?' · '+slot.name:has?' · Повреждённый план':'');
     const accessible=verb=>disabled+' aria-label="'+esc(verb+' '+label)+'"';
     return '<section class="hh-layout-slot"><div><b>'+esc(valid?slot.name:has?'Повреждённый план':'План '+(slot.index+1))+'</b><small>'+(valid?slot.items.length+' предметов':has?'Нужна замена':'Свободный слот')+'</small></div><div class="hh-layout-actions">'+
      (valid?button('layoutView'+slot.index,'Обзор',accessible('Обзор плана')):'')+button('layoutSave'+slot.index,has?'Заменить':'Сохранить',accessible(has?'Заменить план':'Сохранить план'))+(has?button('layoutDelete'+slot.index,'Удалить',accessible('Удалить план')):'')+'</div></section>';
    }).join(''))+(preview?'<small>Сначала завершите текущую расстановку предмета.</small>':'')+'</details>';
 }
 function layoutRoomArt(rank,r){
  // The actual room art owns the precise natural aspect and coordinate map.
  // Never substitute the legacy atlas when the new room isn't decoded yet.
  const runtime=globalThis.TBHearthRoomArt;
  if(runtime){const entry=runtime.ready?.(rank,r);return entry?{style:runtime.stageStyle(entry),entry,runtime}:null;}
  if(globalThis.TBHearthRankArt||globalThis.TBHearthArt)return null;
  return {style:r?'background-image:url(hearth-wings.webp);background-size:200% 200%;background-position:'+((r-1)%2*100)+'% '+(r>2?100:0)+'%':
   'background-image:url(rooms.webp);background-size:200% 300%;background-position:'+(rank%2*100)+'% '+(Math.floor(rank/2)*50)+'%',entry:null,runtime:null};
 }
 function layoutPreviewRoom(result,r){
  const art=layoutRoomArt(result.proposed.rank,r),placed=result.items.filter(a=>a[1]===r);
  const miniature=art?'<div class="hh-layout-mini" style="'+art.style+'" role="img" aria-label="'+esc(rooms[r]+' · схема сохранённой расстановки')+'">'+placed.map(([id,,x,y,mirror])=>{
   const type=id%20,flat=id<100&&type===11,scale=id>=100?17:[18,26,23,23,16,24,17,13,16,17,15,28,12,12,21,15,14,18,21,16][type];
   const [px,py]=art.runtime?.display(art.entry,x,y)||[x,y];
   return '<span data-hh-layout-item="'+id+'" class="hh-layout-mini-item '+(flat?'is-flat ':'')+(mirror?'is-mirror':'')+'" style="left:'+px+'%;top:'+py+'%;width:'+scale+'%;z-index:'+(flat?1:Math.round(py)+2)+'">'+icon(id)+'</span>';
  }).join('')+'</div>':'';
  return miniature+'<p class="hh-layout-items">'+(placed.length?placed.map(a=>esc(title(a[0]))).join(' · '):'Комната пуста')+'</p>';
 }
 function openLayoutDialog(action,index,opener){
  const api=globalThis.TBHearthLayouts;if(!api||guest||mode!=='Мебель')return;
  if(preview){pendingWarning=true;message='Сначала поставь предмет или отмени размещение';draw();return;}
  const data=api.read(s),slot=data.slots[index];if(!data.writable||!slot)return;
  const view=document.createElement('dialog');view.className='hh-layout-dialog';view.setAttribute('aria-label','План расстановки');
  const captureModel=model(s),captureToken=JSON.stringify([captureModel.rank,captureModel.items]);
  let result=action==='View'?api.preview(s,index,model):null,previewRoom=room,alert='';
  const body=()=>{
   const head=action==='View'?'Обзор расстановки':action==='Delete'?'Удалить сохранённый план':slot.kind==='empty'?'Сохранить расстановку':'Заменить сохранённый план';
   let interior='';
   if(action==='View'){
    if(!result.ok)interior='<p role="alert">'+esc(layoutReason(result))+'</p>';
    else{
     if(!valid(previewRoom,result.proposed.rooms.length))previewRoom=0;
     interior='<h3>'+esc(result.name)+'</h3><div class="hh-layout-delta"><span>Уют<b>'+result.current.score+' → '+result.proposed.score+'</b></span><span>Мебель<b>'+result.current.count+' → '+result.proposed.count+'</b></span><span>Ранг<b>'+ranks[result.current.rank]+' → '+ranks[result.proposed.rank]+'</b></span></div><p>Предметов с изменениями: '+result.changes+'. Ранг не снижается.</p>'+
      '<div class="hh-layout-room-tabs">'+result.proposed.rooms.map((n,r)=>'<button type="button" data-hh-layout-room="'+r+'" aria-pressed="'+(r===previewRoom)+'">'+rooms[r]+' · '+n+'</button>').join('')+'</div>'+
      '<div class="hh-layout-room-preview">'+layoutPreviewRoom(result,previewRoom)+'</div>'+(result.same?'<p>Эта расстановка уже используется.</p>':'');
    }
   }else if(action==='Delete')interior='<p>Удалить «'+esc(slot.name||'Повреждённый план')+'»? Мебель в доме останется на месте.</p>';
   else interior='<p>'+(slot.kind==='empty'?'Сохранить текущую мебель во всех комнатах.':'Сохранённый план будет заменён текущей расстановкой. Дом не изменится.')+'</p><label>Название плана<input data-hh-layout-name maxlength="24" value="'+esc(slot.name||('План '+(index+1)))+'" autocomplete="off"></label>';
   return '<header><h2>'+head+'</h2><button type="button" data-hh-layout-close aria-label="Закрыть">×</button></header><main>'+interior+'<p role="alert" class="hh-layout-alert">'+esc(alert)+'</p></main><footer>'+
    (action==='View'?'<button type="button" data-hh-layout-confirm '+(!result.ok||result.same?'disabled':'')+'>Применить план</button>':action==='Delete'?'<button type="button" data-hh-layout-confirm>Удалить план</button>':'<button type="button" data-hh-layout-confirm>'+(slot.kind==='empty'?'Сохранить':'Заменить план')+'</button>')+
    '<button type="button" data-hh-layout-close>Отмена</button></footer>';
  };
  const loadMini=()=>{
   const runtime=globalThis.TBHearthRoomArt;if(action!=='View'||!result?.ok||!runtime?.ensure||runtime.ready?.(result.proposed.rank,previewRoom))return;
   const rank=result.proposed.rank,r=previewRoom,token=result.token;
   runtime.ensure(rank,r).then(entry=>{
    if(!entry||!view.isConnected||!view.open||result?.token!==token||previewRoom!==r)return;
    const target=view.querySelector('.hh-layout-room-preview');if(target)target.innerHTML=layoutPreviewRoom(result,r);
   }).catch(()=>{});
  };
  const paint=()=>{const offset=view.querySelector('main')?.scrollTop||0;view.innerHTML=body();view.querySelector('main').scrollTop=offset;loadMini()};
  const inform=value=>{alert=value;const out=view.querySelector('.hh-layout-alert');if(out)out.textContent=value};
  view.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;e.stopPropagation();
   if(b.hasAttribute('data-hh-layout-close')){view.close();return;}
   if(owner!==user()||guest||mode!=='Мебель'||preview){view.close();return;}
   if(b.hasAttribute('data-hh-layout-room')){const target=Number(b.dataset.hhLayoutRoom);if(result?.ok&&valid(target,result.proposed.rooms.length)){previewRoom=target;paint();if(e.detail===0&&keyboardInput)view.querySelector('[data-hh-layout-room="'+target+'"]')?.focus({preventScroll:true});}return;}
   if(!b.hasAttribute('data-hh-layout-confirm'))return;
   if(action==='View'){
    const next=api.apply(s,index,model,result.token);
    if(!next.ok){if(next.reason==='STALE'){result=api.preview(s,index,model);alert='Дом или план изменился. Проверьте обновлённый обзор.';paint();}else inform(layoutReason(next));return;}
    if(e.detail===0&&keyboardInput)focusOverride={kind:'house',key:'layoutView'+index,scope:'main'};
    view.close();chosen=-1;pendingWarning=false;layoutPresetsOpen=true;message='План применён · '+next.name;
    return commit(model(s).rank,next.items,null,true);
   }
   if(action==='Save'){const liveModel=model(s);if(JSON.stringify([liveModel.rank,liveModel.items])!==captureToken){inform('Расстановка изменилась. Откройте сохранение снова.');return;}}
   const next=action==='Delete'?api.remove(s,index,slot.token,true):api.capture(s,index,view.querySelector('[data-hh-layout-name]')?.value,model,slot.token,slot.kind!=='empty');
   if(!next.ok){inform(layoutReason(next));return;}
   if(!saveLayoutMetadata(next)){inform('Не удалось сохранить план. Предыдущие данные сохранены.');return;}
   if(e.detail===0&&keyboardInput)focusOverride={kind:'house',key:'layoutSave'+index,scope:'main'};
   view.close();layoutPresetsOpen=true;message=action==='Delete'?'План удалён':'Расстановка сохранена';draw();
  });
  view.onclose=()=>{view.remove();if(opener?.isConnected&&keyboardInput)opener.focus({preventScroll:true})};
  paint();node.append(view);view.showModal();
 }
 const stories=[
  ['Потайной ящик','Из-под половицы торчит край старой карты. На ней нарисован этот дом.','Поднять половицу','В тайнике лежит ключ от двери, которой пока нет.','Сверить план','На плане есть ещё одна комната. Вход отмечен на потолке.'],
  ['Ночной стук','В дверь трижды стучат. На пороге пусто, но на снегу видны крошечные следы.','Оставить хлеб','К утру вместо хлеба на блюдце остаётся медная пуговица.','Пойти по следам','Следы заканчиваются у окна. Изнутри кто-то машет тебе лапой.'],
  ['Чай на двоих','У огня ждут две горячие чашки. Одну кто-то придвинул к твоему креслу.','Сесть у огня','Из тени доносится тихое «Давно пора».','Поменять чашки','Кто-то фыркает. В обеих один и тот же чай.'],
  ['Беспокойная тень','Твоя тень осталась у окна и отказывается идти спать.','Помахать ей','Она кланяется и послушно возвращается.','Посмотреть наружу','В соседнем окне другая тень рисует пальцем звёзды.'],
  ['Сбежавший ужин','Крышка котелка приподнимается. Из-под неё раздаётся требовательный писк.','Приоткрыть крышку','Крылатая картофелина взлетает и прячется на балке.','Постучать ложкой','Котелок отбивает в ответ старый походный марш.'],
  ['Письмо из Башни','Под дверью конверт. Обратный адрес — твоя собственная гостиная.','Прочитать','«Не забудь завтра закрыть окно». Подпись твоя.','Ответить','Ты пишешь «Спасибо». За дверью тут же раздаётся смешок.']
 ];
 const lights=['Янтарь','Лунный свет','Сирень','Северное сияние','Закат','Рубин'];
 const hues=['#ffaf50','#83bfff','#c784ff','#59ffbb','#ff7055','#ef4373'];
 const diets={wolf:'мясо',raven:'орехи',owl:'мясо',bat:'ягоды',golem:'кристалл'};
 const moods=['smirk','laugh','flirt'];
 let hall=false;
 let wing='',petIndex=0,reply='',mood=0,editing=false,slot=0,petTalk=0;
 function bond(){
  try{return Number(globalThis.TowerboundLira?.getBond?.()?.trust)||0}catch{return 0}
 }
 function privatePanel(kind,actor,all,action=''){
  const retainedFocus=focusToken();
  stopLife(node);
  const revision=++artRevision;
  const day=Math.floor(Date.now()/86400000);
  const state=actor.homeJournal1||{},data={...state};
  const pets=all.filter(f=>!actor.towerTrail?.bonds?.[f.id]?.life?.until);
  const away=all.filter(f=>!pets.includes(f));
  const trust=bond(),locked=kind==='lady'&&trust<4;
  const seed=String(actor.id).split('').reduce((n,c)=>n+c.charCodeAt(0),0);
  const idx=(day+seed)%stories.length,story=stories[idx];
  const done=state.day>=day;
  const roomsKey=kind==='lady'?'study':'den';
  const picks=Array.from({length:3},(_,i)=>state[roomsKey]?.[i]??-1);
  const inventory=model(s);
  if(!pets[petIndex])petIndex=0;
  if(action==='return'){wing='';editing=false;reply='';artRetryOnEntry=true;draw();return}
  if(kind==='den')homeViewByState.set(s,{room,wing:'den'});
  if(!locked){
   if(/^answer[01]$/.test(action)&&kind==='story'&&!done){
    data.day=day;data.choice=Number(action.slice(-1));data.light=(idx+data.choice)%6;data.colors=(state.colors||0)|(1<<data.light);data.reward=data.light;
   }
   if(/^light[0-5]$/.test(action)&&state.colors&(1<<Number(action.slice(-1))))data.light=Number(action.slice(-1));
   if(/^pet[0-4]$/.test(action)){petIndex=Number(action.slice(-1));reply=''}
   if(kind==='den'&&pets[petIndex]){
    const f=pets[petIndex];
    if(action==='feed'&&!(state.meals?.[f.id]>=day)){
     data.meals={...state.meals,[f.id]:day};reply=f.name+' получает угощение · '+diets[f.id];
    }
    if(action==='touch'||action==='toy')reply=globalThis.TBHearthDialogue?.pet(f,{action,turn:petTalk++,day})||f.name+' '+petLines[f.id][action==='toy'?1:0]+'.';
   }
   if(kind==='lady'&&/^ask[0-2]$/.test(action)){
    mood=Number(action.slice(-1));
    reply=['«Тут я наконец могу закрыть дверь. В Башне двери всегда решают сами.»','«Скучала? Нет, конечно. Просто зачем-то заварила вторую чашку.»',trust>=8?'«Когда всё закончится, давай оставим этот дом. Нам обоим понадобится место, где тихо.»':'«Когда-нибудь расскажу. А пока посиди рядом, ладно?»'][mood];
   }
   if(action==='design'){editing=!editing;reply=''};
   if(/^slot[0-2]$/.test(action))slot=Number(action.slice(-1));
   if(editing&&/^put-?\d+$/.test(action)){
    const id=Number(action.slice(3));
    if(id===-1||valid(id,160)&&inventory.unlocked(id)){
     data[roomsKey]=picks.map((v,i)=>i===slot?id:v===id?-1:v);
    }
   }
  }
  if(JSON.stringify(data)!==JSON.stringify(state)){
   const original=actor.homeJournal1;
   actor.homeJournal1=data;
   let success=false;
   try{success=save()===true}catch{}
   if(!success){actor.homeJournal1=original;reply='Изменения не сохранены. Попробуй ещё раз.'}
   return privatePanel(kind,actor,all);
  }
  const retryDenArt=kind==='den'&&!editing&&!node.querySelector('.hh-den-scene');
  const denArt=kind==='den'&&(!editing||node.querySelector('.hh-stage')?.hasAttribute('data-hh-rank-art'))?roomArt?.ready(inventory.rank,5):null;
  const btn=(k,label,attr='')=>button('inside-'+k,label,attr);
  let html='<div class="hh-private"><div class="hh-heading">'+btn('return','‹ Дом')+'<b>'+({lady:'Комната Лиры',den:'Питомник',story:'Домашнее событие'})[kind]+'</b></div>';
  if(locked)html+='<p>Доверие Лиры · '+trust+' / 4. Продолжай диалоги на карте.</p>';
  else if(kind==='story'){
   html+='<h3>'+story[0]+'</h3><p>'+story[1]+'</p>';
   if(!done)html+=btn('answer0',story[2])+btn('answer1',story[4]);
   else html+='<p>'+story[state.choice?5:3]+'</p><small>Подсветка «'+lights[state.reward]+'» · следующая история в 03:00 МСК</small>';
   if(state.colors)html+='<div class="hh-row">'+lights.map((l,i)=>state.colors&(1<<i)?btn('light'+i,l,'aria-pressed="'+(i===state.light)+'"'):'').join('')+'</div>';
  }else{
   html+='<div class="hh-stage hh-private-scene '+(kind==='den'?'hh-den-scene':'')+'"'+artAttribute(denArt)+' style="--metal:'+(hues[state.light]||'#f1ab61')+';background-position:'+(kind==='lady'?0:100)+'% 0;'+artStyle(denArt)+'">';
   picks.forEach((v,i)=>{if(valid(v,160)&&inventory.unlocked(v)){const [px,py]=displayPoint(denArt,[19,49,79][i],[69,88,69][i]);const visual=kind==='den'?furniturePresentation(v,false,true):null;html+='<div class="hh-display"'+(visual?' data-hh-den-decor="'+v+'"'+(visual.ground?' data-hh-ground="true"':'')+(visual.light?' data-hh-emitter="true"':''):'')+' style="left:'+px+'%;top:'+py+'%;'+(visual?visual.style:'')+'">'+icon(v)+'</div>'}});
   if(kind==='lady')html+='<img class="hh-lady" alt="Лира" src="./assets/lira/'+moods[mood]+'.jpg">';
   else{
    const [hx,hy]=actorPoint(denArt,50,60);
    html+='<img class="hh-den-hero" alt="'+esc(actor.name)+'" src="'+esc(hero(actor))+'"'+(denArt?' style="left:'+hx+'%;top:'+hy+'%;z-index:'+(Math.round(hy)+3)+'"':'')+'>';
    const petSpots=[[22,74],[36,82],[50,88],[64,82],[78,74]];
    pets.forEach((f,i)=>{const [x,y]=actorPoint(denArt,...petSpots[i%5]);html+=btn('pet'+i,'<img alt="'+esc(f.name)+'" src="'+esc(pet(f))+'">','class="hh-pet" aria-pressed="'+(i===petIndex)+'" style="left:'+x+'%;top:'+y+'%;z-index:'+(Math.round(y)+4)+'"')});
   }
   html+='</div>';
   if(!editing){
    if(kind==='lady')html+='<small>Доверие · '+trust+'</small>'+btn('ask0','Тебе здесь уютно?')+btn('ask1','Скучала?')+btn('ask2','О чём мечтаешь?');
    else{
     html+='<small>В комнате: '+pets.length+' / '+all.length+' · отдельное убежище фамильяров</small>';
     if(away.length)html+='<p>В экспедиции: '+away.map(f=>esc(f.name)).join(' · ')+'</p>';
     if(pets.length){
      const f=pets[petIndex],fed=state.meals?.[f.id]>=day;
      html+='<div class="hh-row hh-den-roster" aria-label="Фамильяры в питомнике">'+pets.map((p,i)=>btn('pet'+i,esc(p.name),'aria-pressed="'+(i===petIndex)+'"')).join('')+'</div>'+btn('feed',fed?'Уже сыт':'Угостить · '+diets[f.id],fed?'disabled':'')+btn('touch','Погладить')+btn('toy','Поиграть');
     }else html+='<p>'+(all.length?'Все фамильяры в экспедиции. Дождись их возвращения.':'Пока нет открытых фамильяров. Их комната уже ждёт питомцев.')+'</p>';
    }
   }
   if(kind==='den'&&s.characters.length>1)html+='<details class="hh-elsewhere"><summary>Выбрать другого героя</summary><div class="hh-row">'+s.characters.filter(h=>h.id!==actor.id).map(h=>'<button type="button" data-pick="'+esc(h.id)+'">'+esc(h.name)+'</button>').join('')+'</div></details>';
   html+=btn('design',editing?'Готово':'Украсить комнату');
   if(editing){
    html+='<small>Копии открытых украшений · без прибавки к уюту</small><div class="hh-row">'+['Слева','Центр','Справа'].map((l,i)=>btn('slot'+i,l,'aria-pressed="'+(slot===i)+'"')).join('')+'</div>'+btn('put-1','Убрать')+'<div class="hh-grid">';
    for(let i=0;i<160;i++)if(inventory.unlocked(i))html+=btn('put'+i,icon(i)+title(i),'aria-pressed="'+(picks[slot]===i)+'"');
    html+='</div>';
   }
  }
  node.innerHTML=html+'<p role="status">'+esc(reply)+'</p></div>';
  globalThis.TBHearthMotion?.attach(node,{den:kind==='den'&&!editing&&!locked,comfortRatio:inventory.score/goals[inventory.rank]});
  globalThis.TBHearthSound?.attach(node,{den:kind==='den',fire:kind==='den',weather:1,disabled:kind!=='den'||editing||locked});
  if(kind==='den'&&!locked&&!editing&&pets[petIndex]&&['touch','toy'].includes(action)){globalThis.TBHearthMotion?.react(node,pets[petIndex].id,action);globalThis.TBHearthSound?.react(node,action);}
  node.onpointerdown=null;node.onchange=null;restoreKeyboardFocus(retainedFocus);
  if(kind==='den'&&!denArt)loadStageArt(inventory.rank,5,revision,()=>wing==='den'&&!editing&&owner===user()&&s.activeCharacterId===actor.id&&model(s).rank===inventory.rank,()=>privatePanel(kind,actor,all),retryDenArt);
  node.onclick=e=>{
   const key=e.target.closest('[data-house]')?.dataset.house;
   if(!key?.startsWith('inside-'))return;
   e.stopPropagation(); // private room writes are explicit below; no duplicate game-root save
   if(owner!==user()||s.activeCharacterId!==actor.id||!s.characters.includes(actor)){wing='';draw();return}
   privatePanel(kind,actor,engine.accountRefugeView().familiars,key.slice(7));
  };
 }
 function draw(){
  const retainedFocus=focusToken();
  const oldCode=node.querySelector('textarea[data-hh-guest-code]');if(oldCode)guestCode=oldCode.value;
  stopLife(node);
  if(rankReveal?.revision!==undefined){clearTimeout(rankReveal.timer);rankReveal=null;}
  const revision=++artRevision, retryArt=artRetryOnEntry;artRetryOnEntry=false;
  const priorManagement=node.querySelector('.hh-room-management');if(priorManagement)managementOpen=priorManagement.open;
  const priorLayouts=node.querySelector('.hh-layout-presets');if(priorLayouts)layoutPresetsOpen=priorLayouts.open;
   const priorEditorActions=node.querySelector('.hh-editor-actions');if(priorEditorActions&&Number(priorEditorActions.dataset.hhSelected)===chosen)editorDetailsOpen=priorEditorActions.open;
   const priorEditorTools=node.querySelector('.hh-editor-house-tools');if(priorEditorTools)editorToolsOpen=priorEditorTools.open;
  if(owner!==user()){visiting=social=null;guest=null;room=0}
  const m=model(s,guest),{rank:k,items,score,bonus:b}=m;
  const oldArtKey=node.querySelector('.hh-stage')?.dataset.hhRankArt;
  const activeArt=preview&&!oldArtKey?null:roomArt?.ready(k,room),renderedRoom=room;
  const earlyTabs=!!(!guest&&activeArt&&activeArt.aspect<1.17&&globalThis.matchMedia?.('(orientation: portrait) and (max-width: 700px) and (pointer: coarse)').matches);
  const desktopFit=!!(activeArt&&globalThis.matchMedia?.('(min-width: 900px) and (hover: hover) and (pointer: fine)').matches);
  const revealFit=(earlyTabs||desktopFit)&&roomFocus&&roomZoom===0&&mode==='Жители'&&!preview&&!retainedFocus&&!keyboardInput&&roomFitRequested;
  roomFitRequested=false;
  const maker=s.characters.find(h=>h.id===s.activeCharacterId);
  const displayed=preview?[...items.filter(a=>a[0]!==preview[0]),preview]:items;
  const local=displayed.filter(a=>a[1]===room),edit=mode==='Мебель'&&!guest;
   node.classList.toggle('hh-furniture-editor',edit);
   const editorItem=edit&&(preview||items.find(a=>a[0]===chosen));
   const tr=editorText;
  const people=residents(s,k),visitTick=Math.floor(Date.now()/ROOM_VISIT_MS),population=roomPopulation(s,k,room,visitTick);
  if(!guest)homeViewByState.set(s,{room,wing:''});
  const heroes=guest?[]:s.characters.filter(h=>population[h.id]===room);
  const manualTask=i=>{const task=activities[people[i]?.task];return task&&local.some(a=>a[0]<100&&task[1].includes(a[0]%20))?people[i].task:-1};
  const activityPlan=(residents,slot)=>globalThis.TBHearthResidentActivity?.assign({heroes:residents,people,items:items.filter(a=>a[1]===room),room,slot,activeId:s.activeCharacterId,activities:activities.map(a=>a[1])})||Object.create(null);
  if(!paused&&!document.hidden&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)activitySlot=visitTick;
  const activity=activityPlan(heroes,activitySlot);
  const taskFor=i=>activity[s.characters[i]?.id]?.task??manualTask(i);
  const active=i=>activities[taskFor(i)]||null;
  let projectedHome=null;
  if(edit&&preview&&validSpot(preview,items))try{const trial=nextHomeRecord(s,displayed,people);projectedHome=model({...s,account:{...s.account,hearth1:trial}})}catch{}
  if(projectedHome?.rank>k&&roomArt?.get(projectedHome.rank,room))roomArt.ensure(projectedHome.rank,room);
  const v=engine.accountRefugeView(),pets=[]; // Familiars live in their own den, not in the ranked rooms.
  const life=mode==='Жители'&&!guest;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const walking=life&&!paused&&!reduced;
  const occupied=places(heroes,local,h=>active(s.characters.indexOf(h)),h=>activity[h.id]?.fixtureId??null);
  const coords=heroes.map((h,i)=>{
   const id=s.characters.indexOf(h),prior=positionsById.get(id);
   return prior?.room===room&&!active(id)&&life?prior.xy:occupied[i];
  });
  if(coords.some((a,i)=>coords.some((b,j)=>j<i&&a[0]===b[0]&&a[1]===b[1])))coords.splice(0,coords.length,...occupied);
  const selected=heroes.indexOf(s.characters[person]);
  if(person>=0&&selected<0){person=companion=-1;message='';}
  const friends=heroes.filter(h=>h!==s.characters[person]);
  const row=(a,key,n)=>a.map((t,i)=>button(key+i,t,'aria-pressed="'+(i===n)+'"')).join('');
  const palette=['#ecc38b','#90dcac','#d4adff','#ffbf63','#9be6ff'];
  const accent=palette[k],roomStats=roomComfort(items,m.sets,room),nextRank=k<4?k+1:null;
  const rankHint=guest?'Дом друга':nextRank!==null?'До «'+houses[nextRank]+'» · '+Math.max(0,levels[nextRank]-score):'Высший ранг дома';
  let html='<div class="hh-head" style="--metal:'+accent+'"><div class="hh-heading"><div><small>'+ranks[k]+' · '+rooms[room]+'</small><div class="hh-title">'+houses[k]+'</div></div>'+
   '<div class="hh-heading-actions">'+button('plan','План '+(k+1)+'/5','aria-label="План дома, открыто '+(k+1)+' из 5 комнат"')+
   button('focus',roomFocus?'‹':'⛶','aria-label="'+(roomFocus?'Выйти из увеличенной комнаты':'Войти в увеличенную комнату')+'" aria-pressed="'+roomFocus+'"')+'</div></div>'+
   '<div class="hh-progress-summary"><div class="hh-total"><b>Уют дома · '+score+'</b><small>'+rankHint+'</small></div>'+
   (!guest&&nextRank!==null?'<div class="hh-meter hh-rank-meter"><progress aria-label="Уют до следующего ранга" max="'+levels[nextRank]+'" value="'+Math.min(score,levels[nextRank])+'"></progress><b>'+score+' / '+levels[nextRank]+'</b></div>':'')+'</div></div>';
  if(k>=2)html+='<div class="hh-bonus-summary" style="--metal:'+accent+'"><div class="hh-gains">'+(guest?'Бонусы дома · ':'Бонусы · ')+'Опыт +'+b[0]+'%'+(k>=3?' · Добыча +'+b[1]+'%':'')+(k===4?' · Серебро +'+b[2]+'%':'')+'</div><div class="hh-meter hh-bonus-meter"><span>До максимума</span><progress aria-label="Заполнение бонусов дома" max="'+goals[k]+'" value="'+Math.min(score,goals[k])+'"></progress><b>'+Math.min(score,goals[k])+' / '+goals[k]+'</b></div></div>';
  const roomComfortMarkup='<span class="hh-room-comfort"><b>Уют комнаты '+roomStats.total+'</b><span>Мебель '+roomStats.count+'/'+slots(k,room)+(roomStats.extra?' · Комплекты +'+roomStats.extra:'')+'</span></span>';if(!k)html+=roomComfortMarkup;
  if(k)html+='<div class="hh-room-route"><span><small>КОМНАТА '+(room+1)+' / '+(k+1)+'</small><b>'+rooms[room]+'</b>'+roomComfortMarkup+'</span>'+
   button('r'+Math.max(0,room-1),'‹','aria-label="Предыдущая комната" '+(room===0?'disabled':''))+
   button('r'+Math.min(k,room+1),'›','aria-label="Следующая комната" '+(room===k?'disabled':''))+'</div>';
  if(!edit&&preview&&pendingWarning)html+='<div class="hh-draft-warning"><b>Сначала поставь предмет или отмени размещение</b><div class="hh-controls">'+button('place','Поставить',projectedHome?'':'disabled')+button('cancelPlace','Отмена')+'</div></div>';
  if(earlyTabs||edit)html+='<nav class="hh-early-room-tabs'+(edit?' hh-editor-nav':'')+'">'+['Жители','Мебель','Дом','Гости'].map((t,i)=>button(t,edit?tr(t,['Residents','Furniture','Home','Guests'][i]):t,'aria-pressed="'+(mode===t)+'"')).join('')+'</nav>';
  const zoomMarkup=()=>'<div class="hh-room-zoom" aria-label="'+tr('Масштаб комнаты','Room zoom')+'">'+button('zoom0',tr('Весь зал','Full room'),'aria-pressed="'+(roomZoom===0)+'"')+button('zoom1','130%','aria-pressed="'+(roomZoom===1)+'"')+button('zoom2','160%','aria-pressed="'+(roomZoom===2)+'"')+button('panorama',tr('Обзор','Overview'),'aria-label="'+tr('Обзор комнаты на весь экран','Full screen room overview')+'"')+'</div>';
   if(roomFocus)html+=(!edit?zoomMarkup():'')+'<div class="hh-room-scroll" data-zoom="'+roomZoom+'" tabindex="0" aria-label="'+tr('Интерактивная комната, прокрутите по горизонтали для осмотра','Interactive room, scroll horizontally to explore')+'">';

  const env=skyState(s);
  function skyCaption(e){return times[e.phase]+' · '+weather[e.effect]}
  const sky=room?'background-image:url(hearth-wings.webp);background-size:200% 200%;background-position:'+((room-1)%2*100)+'% '+(room>2?100:0)+'%;':'';
  html+='<div class="hh-stage '+(walking?'hh-live':'hh-still')+(!edit&&!paused&&!reduced?' hh-climate':'')+'"'+artAttribute(activeArt)+' style="--metal:'+(!guest&&hues[maker?.homeJournal1?.light]||accent)+';background-position:'+k%2*100+'% '+Math.floor(k/2)*50+'%;'+sky+artStyle(activeArt)+'">';
  html+='<div class="hh-weather" aria-hidden="true" data-phase="'+env.phase+'" data-weather="'+(edit?1:env.effect)+'"></div>';
  local.forEach(([id,r,x,y,mirror])=>{
   const type=id%20,flat=id<100&&type===11;
   const scale=id>=100?17:[18,26,23,23,16,24,17,13,16,17,15,28,12,12,21,15,14,18,21,16][type];
   const visual=furniturePresentation(id,mirror),lit=visual.light;
   const [px,py]=displayPoint(activeArt,x,y);
   const attrs='aria-label="'+esc(edit?editorTitle(id)+' · '+editorRank(quality(id)):name(id))+'" aria-pressed="'+(chosen===id)+'" class="hh-object '+(edit?'hh-move ':'')+
    (chosen===id?'hh-on ':'')+(mirror?'hh-mirror ':'')+(preview?.[0]===id?'hh-draft ':'')+(flat?'hh-rug ':'')+(lit?'hh-light':'')+
    '"'+(visual.ground?' data-hh-ground="true"':'')+' style="left:'+px+'%;top:'+py+'%;--size:'+scale+'%;--tone:'+palette[quality(id)]+';z-index:'+(flat?1:Math.round(py)+2)+';'+visual.style+'"';
   html+=button('i'+id,icon(id),attrs);
  });
  if(!edit){
   heroes.forEach((h,i)=>{
    const id=s.characters.indexOf(h),task=taskFor(id);
    const sprite=h.gender==='female'?-1:spriteRows.indexOf(h.classId);
    const pose=sprite<0?'':({1:'hh-reading',5:'hh-sitting',6:'hh-sleeping'}[task]||'');
    const [px,py]=actorPoint(activeArt,...coords[i]);
    const assigned=activity[h.id],activityAttr=assigned?' data-hh-activity="'+assigned.source+'" data-hh-activity-task="'+assigned.task+'" data-hh-activity-fixture="'+assigned.fixtureId+'"':'';
    const attr='class="hh-hero '+(selected===i?'hh-current ':'')+(task>=0?'hh-busy ':'')+pose+
     '" style="--row:'+Math.max(0,sprite)*100/6+'%;left:'+px+'%;top:'+py+'%;z-index:'+(Math.round(py)+3)+'"'+activityAttr;
    html+=button('h'+id,'<img src="'+esc(hero(h))+'" alt="'+esc(h.name)+'">'+(sprite>=0?'<span class="hh-frame" aria-hidden="true"></span>':''),attr);
   });
   pets.forEach((f,i)=>{
    const called=i===companion&&selected>=0, [x,y]=called?coords[selected]:[[22,74],[36,82],[50,88],[64,82],[78,74]][i%5];
    const [px,py]=actorPoint(activeArt,called?x+(x>50?-11:11):x,Math.min(94,y+(called?7:0)));
    html+=button('p'+i,'<img alt="'+esc(f.name)+'" src="'+esc(pet(f))+'">','class="hh-pet '+(called?'hh-called':'')+'" style="left:'+px+'%;top:'+py+'%;z-index:'+(Math.round(py)+4)+';animation-delay:-'+i+'s"');
   });
  }
  html+='</div>';
     if(roomFocus)html+='</div>'+(edit?'':'<small class="hh-room-hint">'+(roomZoom?'Сдвигай комнату в стороны · нажимай на жителей и мебель':'Комната целиком · нажимай на жителей и мебель')+'</small>');
   if(edit){
    if(editorItem){
     const isNew=!items.some(a=>a[0]===chosen);
     html+='<div class="hh-placement-panel hh-editor-selection" aria-label="'+tr('Размещение мебели','Furniture placement')+'"><div class="hh-editor-selection-title"><b>'+esc(editorTitle(chosen))+'</b><small>'+esc(editorRank(quality(chosen)))+' · +'+points[quality(chosen)]+' '+tr('уюта','comfort')+'</small></div>';
     if(preview){
      if(projectedHome){const delta=projectedHome.score-score,change=delta>0?'+'+delta:String(delta);
       html+='<p class="hh-editor-preview">'+tr('Уют после установки','Comfort after placing')+' <b>'+projectedHome.score+' ('+change+')</b>'+(projectedHome.rank>k?' · '+tr('Откроется','Unlocks')+' «'+editorHomeRank(projectedHome.rank)+'»':'')+'</p>';
      }else html+='<p class="hh-editor-preview hh-editor-invalid" role="alert">'+(!validSpot(preview,items)?tr('Место занято. Перетащи предмет.','Spot occupied. Drag the item.'):tr('Проверь место и лимит мебели.','Check the spot and furniture limit.'))+'</p>';
      if(pendingWarning)html+='<p class="hh-editor-preview hh-editor-invalid" role="status">'+tr('Заверши или отмени размещение.','Finish or cancel placement.')+'</p>';
      html+='<div class="hh-controls hh-editor-primary">'+button('place',isNew?tr('Поставить','Place'):tr('Готово','Done'),projectedHome?'':'disabled')+button('cancelPlace',tr('Отмена','Cancel'))+'</div>';
     }else{
      html+='<p class="hh-editor-preview">'+tr('Перетащи предмет на новое место.','Drag the item to a new spot.')+'</p><div class="hh-controls hh-editor-primary">'+button('doneEdit',tr('Готово','Done'))+'</div>';
     }
     html+='<details class="hh-editor-actions" data-hh-selected="'+chosen+'" '+(editorDetailsOpen?'open':'')+'><summary>'+tr('Ещё действия','More actions')+'</summary><div class="hh-editor-secondary">'+button('flip',tr('Развернуть','Flip'))+button('wall',tr('К стене','To wall'))+'</div>';
     html+='<div class="hh-nudge" aria-label="'+tr('Точное размещение предмета','Fine placement')+'"><small>'+tr('Точная настройка · шаг 2%','Fine placement · 2% step')+'</small><div>'+[['left','←','влево','left'],['up','↑','вверх','up'],['down','↓','вниз','down'],['right','→','вправо','right']].map(([key,icon,label,en])=>button('nudge-'+key,icon,'aria-label="'+tr('Переместить '+label,'Move '+en)+'"')).join('')+'</div></div>';
     if(!preview){
      if(k)html+='<div class="hh-editor-move"><small>'+tr('Перенести в комнату','Move to room')+'</small><div class="hh-editor-secondary">'+rooms.slice(0,k+1).map((_,i)=>i===room?'':button('move'+i,editorRoom(i),items.filter(a=>a[1]===i).length>=slots(k,i)?'disabled aria-label="'+esc(editorRoom(i)+' · '+tr('Нет места','Full'))+'"':'')).join('')+'</div></div>';
      html+=removeAsk?'<div class="hh-editor-remove-confirm"><small>'+tr('Убрать предмет в свою мебель?','Return this item to your furniture?')+'</small><div class="hh-editor-secondary">'+button('confirmRemove',tr('Убрать','Remove'))+button('cancelRemove',tr('Отмена','Cancel'))+'</div></div>':button('remove',tr('Убрать в мебель','Return to furniture'),'class="hh-editor-remove"');
     }
     if(roomFocus)html+=zoomMarkup();
     html+='</details></div>';
    }else html+='<p class="hh-editor-guide">'+tr('Выбери мебель ниже или нажми на предмет в комнате.','Choose furniture below or tap an item in the room.')+'</p>';
   }
if(guest)html+='В гостях · '+button('exit','Домой')+(visiting?socialPanel():'');
  else{
   if(!earlyTabs&&!edit)html+='<nav>'+['Жители','Мебель','Дом','Гости'].map(t=>button(t,t,'aria-pressed="'+(mode===t)+'"')).join('')+'</nav>';
   html+='<div role="status">'+esc(message)+'</div>';
   if(mode==='Жители'){
    if(hall)html+=button('hall','К жителям','aria-expanded="true"');
    if(hall){
     const relics=Array.from({length:20},(_,i)=>100+i).filter(m.unlocked);
     const wins=history(s),medals=v.medals||[],hunts=v.trophies||[];
     html+='<div class="hh-hall"><h3>Трофеи Башни · '+relics.length+'/20</h3>';
     html+='<div class="hh-grid">'+Array.from({length:20},(_,i)=>{
      const id=i+100,won=m.unlocked(id),placed=items.find(a=>a[0]===id);
      return button('showcase'+id,icon(id)+title(id)+'<small>'+(placed?rooms[placed[1]]:won?'Выставить':'Босс '+bossFloors[i])+'</small>',won?'':'disabled');
     }).join('')+'</div>';
     html+='<details><summary>Победы над боссами · '+wins.length+'</summary>'+
       (wins.length?wins.map(w=>'<p>'+esc(w.hero)+' · этаж '+Number(w.floor)+' · '+esc(new Date(w.at).toLocaleDateString('ru-RU'))+'</p>').join(''):'Здесь появятся следующие победы над боссами Башни.')+'</details>';
     for(const [label,list] of [['Достижения',medals],['Охотничьи трофеи',hunts]]){
      html+='<details><summary>'+label+' · '+list.length+'</summary>'+list.map(e=>'<p>'+esc(e.heroName)+' · '+esc(e.name)+'</p>').join('')+'</details>';
     }
     html+='</div>';
    }else{
    const compactRoom=roomFocus&&roomZoom>0;
    if(compactRoom)html+='<details class="hh-room-management" '+(managementOpen?'open':'')+'><summary><span>Управление домом</span><small>Жители: '+heroes.length+' · Питомник отдельно</small></summary>';
    html+='<div class="hh-row hh-resident-tools">'+button('hall','Зал славы','aria-expanded="false"')+(maker?button('lady','Комната Лиры')+button('den','Питомник '+v.familiars.length+'/5')+button('story',maker.homeJournal1?.day>=Math.floor(Date.now()/86400000)?'История дня':'Событие дня'):'')+'</div>';
    if(heroes.length>1||(!reduced&&(heroes.length||pets.length)))html+='<div class="hh-row hh-living-controls">'+(heroes.length>1?button('chat','Послушать разговор'):'')+(!reduced&&(heroes.length||pets.length)?button('quiet',paused?'Оживить дом':'Пауза'):'')+'</div>';
    html+='<div class="hh-row hh-resident-picker" aria-label="Жители комнаты">'+heroes.map(h=>button('h'+s.characters.indexOf(h),esc(h.name),'aria-pressed="'+(s.characters[person]===h)+'"')).join('')+button('l' ,'Лира')+'</div>';
    const elsewhere=s.characters.filter(h=>!heroes.includes(h));
    if(elsewhere.length)html+='<details class="hh-elsewhere"><summary>Другие герои · '+elsewhere.length+'</summary><div class="hh-row">'+elsewhere.map(h=>'<button type="button" data-pick="'+esc(h.id)+'"><b>'+esc(h.name)+'</b><small>'+esc(population[h.id]===null?'Вне дома':rooms[population[h.id]])+' · Выбрать</small></button>').join('')+'</div></details>';
    if(compactRoom)html+='</details>';
    if(person>=0&&pets.length)html+='<div class="hh-row">'+pets.map((f,i)=>button('call'+i,(companion===i?'Отпустить · ':'Позвать · ')+esc(f.name))).join('')+'</div>';
    if(companion>=0&&pets[companion])html+=button('pat','Погладить')+button('playpet','Поиграть');

    const h=s.characters[person];
    if(h)html+='<div>'+esc(h.name)+' · Ур. '+Number(h.level)+'</div>'+button('say','Поговорить')+' <button type="button" data-pick="'+esc(h.id)+'">Выбрать героя</button>';
    else if(!message&&(!compactRoom||!heroes.length))html+=heroes.length?'Коснись героя или фамильяра':'Назначь героя сюда из другой комнаты';
    if(h){

     html+='<div class="hh-row">'+activities.map(([label,ids],i)=>local.some(a=>a[0]<100&&ids.includes(a[0]%20))?button('job'+i,label,'aria-pressed="'+(people[person].task===i)+'"'):'').join('')+'</div>';
     if(active(person))html+='<div>'+(activity[h.id]?.source==='auto'?'Самостоятельно · ':'')+active(person)[0]+'</div>';
     else html+='<small>Для занятий поставь стол, камин, шкаф, арфу или котёл</small>';
    }
   }
   }
       let setsMarkup='';
    if(edit||mode==='Дом'){
     const sets=preview?furnitureSets(displayed):m.sets;
    setsMarkup+='<details class="hh-sets"><summary>Комплекты · +'+sets.extra+' уюта'+(preview?' · прогноз':'')+'</summary><p>Поставь четыре предмета одной редкости в одной комнате. Бонус равен уюту одного предмета этой редкости.</p>';
    for(const entry of sets.rows){
     const {tier:t,room:r,group:g,missing}=entry;
     setsMarkup+='<p><b>'+rooms[r]+' · '+suites[g][0]+' · '+ranks[t]+' · '+(4-missing.length)+'/4</b><br>'+(missing.length?'Не хватает · '+missing.map(title).join(', '):'Собран · +'+points[t])+'</p>';
    }
    setsMarkup+='<details><summary>Все комплекты</summary>'+suites.map(([label,ids])=>'<p>'+label+' · '+ids.map(id=>id===10?'Растение':title(id)).join(', ')+'</p>').join('')+'</details></details>';
   }
       if(mode==='Дом')html+=setsMarkup;
    if(edit&&!preview){
     const catalogue=furnitureCatalog(m,room,tier,furnitureFilter),c=catalogue.counts;
     html+='<section class="hh-editor-catalog" aria-label="'+tr('Моя мебель','My furniture')+'"><div class="hh-catalog-head"><div><b>'+tr('Моя мебель','My furniture')+' · '+furnitureCatalog(m,room).counts.available+'</b><small>'+esc(editorRoom(room))+' · '+local.length+'/'+slots(k,room)+'</small></div>'+(!editorItem&&undo?button('undo',tr('Отменить последнее','Undo last change'),'class="hh-editor-undo"'):'')+'</div>';
     html+='<div class="hh-editor-tabs" role="group" aria-label="'+tr('Наличие мебели','Furniture availability')+'">'+[['available',tr('Моя мебель','Mine'),c.available],['room',tr('В комнате','In room'),c.room],['locked',tr('Не открыто','Locked'),c.locked]].map(([key,label,count])=>button('furn-'+key,'<span>'+label+'</span><b>'+count+'</b>','aria-pressed="'+(furnitureFilter===key)+'" aria-label="'+esc(label+' · '+count)+'"')).join('')+'</div>';
     html+='<label class="hh-editor-category"><span>'+tr('Коллекция','Collection')+'</span><select data-hh-category aria-label="'+tr('Коллекция мебели','Furniture collection')+'">'+[[-1,tr('Все коллекции','All collections')],...collections.map((t,i)=>[i,tr(t,editorCollections[i])])].map(([value,label])=>'<option value="'+value+'" '+(value===tier?'selected':'')+'>'+label+'</option>').join('')+'</select></label>';
     if(tier===6)html+='<p class="hh-editor-workshop">'+(maker?esc(maker.name)+' · '+tr('Ядер монстра','Monster cores')+' '+cores(maker):tr('Выбери героя для работы','Select a hero to craft'))+'</p>';
     if(recipe>=120&&maker&&!m.unlocked(recipe)){
      html+='<div class="hh-editor-recipe" role="group" aria-label="'+tr('Изготовление предмета','Craft furniture')+'"><b>'+editorTitle(recipe)+' · +'+points[quality(recipe)]+' '+tr('уюта','comfort')+'</b><div class="hh-controls">'+button('make'+recipe,tr('Изготовить за '+price(recipe)+' ядер','Craft for '+price(recipe)+' cores'),cores(maker)<price(recipe)?'disabled':'')+button('cancelRecipe',tr('Отмена','Cancel'))+'</div></div>';
     }
     html+='<div class="hh-grid hh-editor-grid" data-tier="'+tier+'" data-filter="'+furnitureFilter+'" role="group" aria-label="'+tr('Предметы мебели','Furniture items')+'">';
     if(!catalogue.rows.length)html+='<p class="hh-filter-empty">'+tr('Здесь пока нет предметов. Выбери другую коллекцию.','No items here yet. Choose another collection.')+'</p>';
     for(const entry of catalogue.rows){
      const {id,status,open,placedRoom,canCraft}=entry,q=quality(id);
      const floor=id<100?need(id):id<120?bossFloors[id%20]:floors[q];
      const hint=status==='room'?tr('В комнате','In room'):status==='elsewhere'?tr('В комнате: ','In: ')+editorRoom(placedRoom):status==='available'?tr('Доступно','Available'):canCraft&&maker?tr('Можно создать','Craftable')+' · '+price(id)+' '+tr('ядер','cores'):id>=100&&id<120?tr('Босс ','Boss ')+floor:id>=140?tr('С этажа ','From floor ')+Math.max(1,floor):tr('Этаж ','Floor ')+floor;
      const label=editorTitle(id),meta=editorRank(q)+' · +'+points[q]+' '+tr('уюта','comfort');
      html+=button('a'+id,icon(id)+'<span class="hh-editor-item-text"><b>'+esc(label)+'</b><small>'+esc(meta)+'</small><span class="hh-editor-status">'+esc(hint)+(placedRoom!==null&&!open?' · '+tr('Не открыто','Locked'):'')+'</span></span>', 'class="hh-editor-tile" data-hh-status="'+status+'" style="--metal:'+palette[q]+'" aria-label="'+esc(label+' · '+meta+' · '+hint)+'" '+(status==='locked'&&!(canCraft&&maker)?'disabled':chosen===id||recipe===id?'aria-pressed=true':''));
     }
     html+='</div></section>';
     if(!editorItem){
      html+='<details class="hh-editor-house-tools" '+(editorToolsOpen?'open':'')+'><summary>'+tr('Настройки комнаты и планы','Room settings and layouts')+'</summary>'+setsMarkup+layoutPresetsMarkup()+(roomFocus?zoomMarkup():'')+'</details>';
     }
    }
if(mode==='Дом'){
    html+='<h3 data-sky-caption>'+skyCaption(env)+'</h3><small>Время телефона · игровая погода каждые 3 часа</small><div class="hh-row">'+row(times,'phase',env.time)+'</div><div class="hh-row">'+row(weather,'sky',env.sky)+'</div>';
    html+='Лучший этаж аккаунта · '+m.floor+'<br>Уют дают расставленные предметы и завершённые комплекты. Ранг и бонусы показаны отдельными шкалами.';
    if(k<4)html+='<p>Следующий дом · '+houses[k+1]+' · уют '+score+' / '+levels[k+1]+'</p><small>Дом улучшится автоматически, когда наберёшь нужный уют. Ранг не снижается.</small>';else html+='<p>Высший ранг дома достигнут</p>';
   }
   if(mode==='Гости')html+=socialPanel()+'<p>Поделись обстановкой без данных аккаунта. Гости увидят копию дома.</p><textarea data-hh-guest-code aria-label="Код дома" placeholder="Вставь код друга"'+(guestCodeError?' aria-invalid="true" aria-describedby="hh-code-error"':'')+'></textarea>'+(guestCodeError?'<p class="hh-code-error" id="hh-code-error" role="alert">Проверь код дома и попробуй снова.</p>':'')+button('share','Мой код')+button('visit','В гости');
  }
  const roomScroll=node.querySelector('.hh-room-scroll'),roomOffset=roomScroll?.scrollLeft||0;
  const scrolls=Array.from(node.querySelectorAll?.('.hh-row')||[],el=>el.scrollLeft);
  const grid=node.querySelector?.('.hh-grid'),offset=grid?.scrollTop||0;
  node.innerHTML=html;
  const codeBox=node.querySelector('textarea[data-hh-guest-code]');if(codeBox)codeBox.value=guestCode;
  const newRoomScroll=node.querySelector('.hh-room-scroll');
  if(newRoomScroll){newRoomScroll.scrollLeft=roomCenter?(newRoomScroll.scrollWidth-newRoomScroll.clientWidth)/2:roomOffset;roomCenter=false;}
  const next=node.querySelector?.('.hh-grid');if(next&&grid?.dataset?.tier===String(tier)&&grid?.dataset?.filter===furnitureFilter)next.scrollTop=offset;
  node.querySelectorAll?.('.hh-row').forEach((el,i)=>{el.scrollLeft=scrolls[i]||0;const on=el.querySelector('[aria-pressed=true]');if(on)el.scrollLeft=on.offsetLeft-el.offsetLeft-(el.clientWidth-on.offsetWidth)/2});
  const revealNow=revealSelection;revealFurniture();
  if(revealNow&&keyboardInput)restoreKeyboardFocus({kind:'house',key:'i'+chosen,scope:'stage'});else restoreKeyboardFocus(retainedFocus);
  if(revealGuestRoom){revealGuestRoom=false;node.querySelector('.hh-head')?.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'});}
     if(revealFit)revealNaturalFit();
   if(edit&&(editorReveal||revealNow)){editorReveal=false;revealEditorViewport();}
   if(recipeReveal){recipeReveal=false;const el=node.querySelector('.hh-editor-recipe');if(el)el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});}
  if(!activeArt&&!rankReveal)loadStageArt(k,renderedRoom,revision,()=>room===renderedRoom&&model(s,guest).rank===k&&!preview&&!edit&&!wing,draw,retryArt&&!preview);
     node.onchange=e=>{
    if(mode!=='Мебель'||guest||preview)return;
    const category=e.target.closest?.('[data-hh-category]');
    if(category){const value=Number(category.value);if(value!==-1&&!valid(value,8))return;tier=value;recipe=-1;draw();return;}
    const select=e.target.closest?.('[data-hh-filter]');if(!select)return;const value=select.value;
    if(!['all','available','unplaced','room','locked'].includes(value))return;furnitureFilter=value;recipe=-1;draw();
   };
globalThis.TBHearthMotion?.attach(node,{comfortRatio:score/goals[k],rank:k});
  globalThis.TBHearthSound?.attach(node,{fire:room===0,weather:env.effect,disabled:!!guest||edit||paused||mode==='Гости'});
  if(node.isConnected&&!edit&&(!env.time||!env.sky)){
   function updateSky(){
    if(!node.isConnected)return;
    const e=skyState(s);
    node.querySelectorAll?.('.hh-weather').forEach(el=>{el.dataset.phase=e.phase;el.dataset.weather=e.effect});
    globalThis.TBHearthSound?.weather(node,e.effect);
    const caption=node.querySelector('[data-sky-caption]');
    if(caption)caption.textContent=skyCaption(e);
    node.skyTimer=setTimeout(updateSky,60000);node.skyTimer.unref?.();
   }
   node.skyTimer=setTimeout(updateSky,60000);node.skyTimer.unref?.();
  }
  if(!guest&&life&&node.isConnected){
   node.residentTimer=setInterval(()=>{
    if(!node.isConnected){stopLife(node);return;}
    if(document.hidden||node.querySelector('.hh-view,.hh-plan')||node.matches(':active')||node.hearthDragCleanup)return;
    const tick=Math.floor(Date.now()/ROOM_VISIT_MS);
    if(tick!==visitTick||tick!==activitySlot){
      const next=roomPopulation(s,k,room,tick);
      const membershipChanged=s.characters.some(h=>(next[h.id]===room)!==(population[h.id]===room));
      const activityChanged=!paused&&!reduced&&!hall&&(!globalThis.TBHearthMotion||globalThis.TBHearthMotion.canAnimate(node))&&JSON.stringify(activityPlan(heroes,tick))!==JSON.stringify(activity);
      if(membershipChanged||activityChanged)draw();else if(!paused&&!reduced)activitySlot=tick;
    }
   },6000);
  }
  if(walking&&!hall&&heroes.length&&node.isConnected){
   let step=0;
   node.lifeTimer=setInterval(()=>{
    if(!node.isConnected)return stopLife(node);
    if(document.hidden||node.querySelector('.hh-view,.hh-plan')||node.matches(':active')||node.getBoundingClientRect().bottom<0||globalThis.TBHearthMotion&&!globalThis.TBHearthMotion.canAnimate(node))return;
    const i=step++%heroes.length,id=s.characters.indexOf(heroes[i]);
    if(i!==selected&&!active(id)){
     const [x,y]=coords[i];
     const choices=spots.filter(([u,v])=>Math.hypot(x-u,y-v)<=24&&
      !coords.some(([a,b])=>Math.abs(a-u)<12&&Math.abs(b-v)<10)&&
      !local.some(f=>Math.abs(f[2]-u)<10&&Math.abs(f[3]-v)<9));
     const dest=choices[step%choices.length],el=node.querySelector('.hh-hero[data-house="h'+id+'"]');
     if(dest&&el){
      const [sx,sy]=actorPoint(activeArt,x,y),[px,py]=actorPoint(activeArt,...dest);
      const motion=globalThis.TBHearthMotion,go=!motion||motion.prepareWalk(el,[sx,sy],[px,py])>0;
      if(go){
       if(!motion&&el.querySelector?.('.hh-frame')){
        el.classList.toggle('hh-left',dest[0]<x);
        el.classList.add('hh-moving');
        setTimeout(()=>el.classList.remove('hh-moving'),2400);
       }
       el.style.zIndex=String(Math.round(py)+3);coords[i]=dest;positionsById.set(id,{room,xy:dest});
       el.style.translate=((px-parseFloat(el.style.left))*el.parentElement.clientWidth/100)+'px '+((py-parseFloat(el.style.top))*el.parentElement.clientHeight/100)+'px';
      }
     }
    }
    if(!message&&selected<0&&heroes.length>1&&step%3===1){
     const line=node.querySelector('[role=status]');
     const speaker=turn%heroes.length;
     if(line)line.textContent=meeting(heroes[speaker],heroes[(speaker+1)%heroes.length],local,turn++,room);
    }
   },6000);
  }
  node.onclick=e=>{
   const key=e.target.closest('[data-house]')?.dataset.house;if(!key)return;
   e.stopPropagation(); // house state-changing actions commit explicitly; data-pick still bubbles
   const layoutAction=/^layout(View|Save|Delete)([0-2])$/.exec(key);if(layoutAction){openLayoutDialog(layoutAction[1],Number(layoutAction[2]),e.target.closest('button'));return;}
   if(!guest&&key==='hall'){hall=!hall;message='';draw();return}
   if(!guest&&/^showcase1[01]\d$/.test(key)){
    const id=Number(key.slice(8));if(!m.unlocked(id))return;
    hall=false;mode='Мебель';tier=5;furnitureFilter='available';roomFocus=true;roomZoom=0;editorReveal=true;editorDetailsOpen=removeAsk=false;chosen=id;person=companion=-1;message='';
    const existing=items.find(a=>a[0]===id);
    if(existing){room=existing[1];revealSelection=true;}
    else{
     const options=Array.from({length:k+1},(_,i)=>i);
     if(k>=3)options.unshift(3);else options.unshift(room);
     const target=options.find(r=>items.filter(a=>a[1]===r).length<slots(k,r));
     if(target===undefined){chosen=-1;message='Все комнаты заполнены. Освободи место для трофея.'}
     else{room=target;preview=[id,room,...freeSpot(items.filter(a=>a[1]===room))];pendingWarning=false;revealSelection=true}
    }
    draw();return;
   }
   if(!guest&&mode==='Дом'&&/^(phase|sky)[0-4]$/.test(key)){
    const prior=s.account.hearthSky;
    s.account.hearthSky={time:env.time,sky:env.sky,[key.startsWith('phase')?'time':'sky']:Number(key.slice(-1))};
    let success=false;try{success=save()===true}catch{}
    message='';if(!success){s.account.hearthSky=prior;message='Настройки не сохранены'}
    draw();return;
   }
   if(key==='cancelPlace'){const prior=chosen;preview=null;pendingWarning=false;chosen=-1;removeAsk=editorDetailsOpen=false;editorReveal=edit;message='';if(keyboardInput&&prior>=0)focusOverride={kind:'house',key:'a'+prior,scope:'grid'};draw();return}
    if(key==='doneEdit'&&edit&&!preview){const prior=chosen;chosen=-1;removeAsk=editorDetailsOpen=false;editorReveal=edit;message='';if(keyboardInput&&prior>=0)focusOverride={kind:'house',key:'a'+prior,scope:'grid'};draw();return}
   if(edit&&/^nudge-(left|right|up|down)$/.test(key)){
    const current=preview||items.find(a=>a[0]===chosen);if(!current)return;
    preview=current.slice();const dir=key.slice(6),dx=dir==='left'?-2:dir==='right'?2:0,dy=dir==='up'?-2:dir==='down'?2:0;
    preview[2]=Math.min(86,Math.max(14,preview[2]+dx));preview[3]=Math.min(92,Math.max(38,preview[3]+dy));message='';draw();return;
   }
   if(edit&&(key==='flip'||key==='wall')){
    const current=preview||items.find(a=>a[0]===chosen);if(!current)return;
    preview=current.slice();
    if(key==='flip'){if(preview[4])preview.pop();else preview.push(1)}
    else preview[3]=wallY(preview[2]);
    draw();return;
   }
   if(key==='place'&&edit&&preview&&projectedHome){
    const ready=displayed,prior=chosen;preview=null;pendingWarning=false;chosen=-1;removeAsk=editorDetailsOpen=false;editorReveal=edit;message='';if(keyboardInput&&prior>=0)focusOverride={kind:'house',key:'a'+prior,scope:'grid'};return commit(k,ready,null,true);
   }
   if(key==='focus'||/^zoom[0-2]$/.test(key)){
    if(key==='zoom0'&&!preview&&mode==='Жители'&&!keyboardInput)roomFitRequested=true;
    if(key==='focus'){roomFocus=!roomFocus;if(roomFocus)roomZoom=defaultRoomZoom();}
    else{roomFocus=true;roomZoom=Number(key.slice(4));}
    roomCenter=true;draw();return;
   }
   if(key==='plan'){
    const view=document.createElement('dialog');view.className='hh-plan';view.setAttribute('aria-label','План дома');
    const card=(label,i)=>{
     const unlocked=i<=k,activeRoom=i===room;
     const art=i?'--room-art:url(hearth-wings.webp);--room-size:200% 200%;--room-pos:'+((i-1)%2*100)+'% '+(i>2?100:0)+'%':'--room-art:url(rooms.webp);--room-size:200% 300%;--room-pos:'+(k%2*100)+'% '+(Math.floor(k/2)*50)+'%';
     const inhabitants=guest?0:s.characters.filter(h=>population[h.id]===i).length;
     const info=roomComfort(items,m.sets,i),furnishing=info.count;
     const detail=unlocked?((guest?'':'Жители: '+inhabitants+' · ')+'Мебель: '+furnishing+'/'+slots(k,i)+' · Уют '+info.total+(info.extra?' (комплекты +'+info.extra+')':'')):'Откроется: '+ranks[i]+' дом';
     return '<button type="button" class="hh-plan-card '+(activeRoom?'is-current ':'')+(!unlocked?'is-locked':'')+'" data-hh-room="'+i+'" '+(!unlocked?'disabled':'')+' aria-label="'+esc(label+' · '+detail+(activeRoom?' · текущая комната':''))+'"><span class="hh-plan-art" style="'+art+'" aria-hidden="true"></span><span class="hh-plan-label"><b>'+label+'</b><small>'+detail+'</small><em>'+(activeRoom?'Вы здесь':unlocked?'Войти ›':'Закрыто')+'</em></span></button>';
    };
    const denCard=!guest&&maker?'<button type="button" class="hh-plan-card hh-plan-den" data-hh-room="den" aria-label="Комната фамильяров, открыта всегда"><span class="hh-plan-art" style="--room-art:url(hearth-private.webp);--room-size:200% 100%;--room-pos:100% 0" aria-hidden="true"></span><span class="hh-plan-label"><b>Питомник</b><small>Отдельная комната · '+v.familiars.length+'/5 фамильяров</small><em>Войти ›</em></span></button>':'';
    view.innerHTML='<header class="hh-plan-head"><div><small>'+(guest?'В ГОСТЯХ':'ЛИЧНОЕ УБЕЖИЩЕ')+' · '+(k+1)+' / 5 ЗАЛОВ</small><h2>'+houses[k]+'</h2></div><button type="button" data-hh-plan-close aria-label="Закрыть план дома">×</button></header><div class="hh-plan-body"><div class="hh-plan-intro"><b>План дома</b><span>Новые залы открываются с уютом.'+(!guest?' Питомник доступен сразу.':'')+'</span></div><div class="hh-plan-grid">'+rooms.map(card).join('')+denCard+'</div></div><footer><button type="button" data-hh-plan-close>Вернуться в комнату</button></footer>';
    view.addEventListener('click',e=>{
     const action=e.target.closest('button');if(!action||action.disabled)return;e.stopPropagation();
     if(action.hasAttribute('data-hh-plan-close')){view.close();return;}
     if(!action.hasAttribute('data-hh-room'))return;
     if(action.dataset.hhRoom==='den'&&!guest&&maker){if(preview){view.close();pendingWarning=true;message='Сначала поставь предмет или отмени размещение';if(e.detail===0&&keyboardInput)focusOverride={kind:'house',key:'plan',scope:'main'};draw();return;}if(e.detail===0&&keyboardInput)focusOverride={kind:'house',key:'inside-return',scope:'main'};view.close();wing='den';reply='';editing=false;slot=petIndex=mood=0;privatePanel(wing,maker,v.familiars);return;}
     const target=Number(action.dataset.hhRoom);if(!valid(target,k+1))return;
     if(preview&&target!==room){view.close();pendingWarning=true;message='Сначала поставь предмет или отмени размещение';if(e.detail===0&&keyboardInput)focusOverride={kind:'house',key:'plan',scope:'main'};draw();return;}
     if(target!==room){room=target;person=chosen=companion=-1;message='';}
     roomFocus=true;roomZoom=defaultRoomZoom();roomCenter=true;artRetryOnEntry=true;if(e.detail===0&&keyboardInput)focusOverride={kind:'house',key:'plan',scope:'main'};view.close();draw();
    });
    view.onclose=()=>view.remove();node.append(view);view.showModal();
    if(roomArt)view.querySelectorAll('.hh-plan-card').forEach(card=>{
     const roomIndex=card.dataset.hhRoom==='den'?5:Number(card.dataset.hhRoom),entry=roomArt.preview(k,roomIndex),tile=card.querySelector('.hh-plan-art');
     if(!entry||!tile)return;
     const update=art=>{if(art&&view.open&&view.isConnected&&tile.isConnected)tile.style.cssText=roomArt.planStyle(art)};
     const readyArt=roomArt.ready(entry.rank,entry.room);if(readyArt)update(readyArt);else roomArt.ensure(entry.rank,entry.room).then(update);
    });
    return;
   }
   if(preview&&key!=='panorama'){pendingWarning=true;message='Сначала поставь предмет или отмени размещение';draw();return;}
   if(life&&maker&&['lady','den','story'].includes(key)){
    wing=key;reply='';editing=false;slot=petIndex=mood=0;
    return privatePanel(wing,maker,v.familiars);
   }
   if(key==='panorama'){
    const view=document.createElement('dialog');
    view.className='hh-view';
    view.setAttribute('aria-label',houses[k]+' · '+rooms[room]);
    const scene=node.querySelector('.hh-stage').cloneNode(true);
    scene.inert=true;scene.classList.remove('hh-live');scene.classList.add('hh-still');
    scene.querySelectorAll('button').forEach(el=>{
     el.disabled=true;el.removeAttribute('data-house');el.classList.remove('hh-move','hh-on','hh-current','hh-moving');
    });
    const close=document.createElement('button');
    close.type='button';close.className='hh-close';close.textContent='Закрыть';
    close.onclick=e=>{e.stopPropagation();view.close()};
    view.append(scene,close);node.append(view);
    view.onclose=()=>view.remove();
    view.showModal();
    return;
   }
   if(key==='Мебель'||key.startsWith('job')||key.startsWith('live'))positionsById.clear();
   message='';const n=Number(key.slice(1));
   if(key.startsWith('net-'))return network(key);
   if(key==='hideAsk'||key==='keep'){confirmHide=key==='hideAsk';draw();return}
   if(key==='exit'||['Жители','Дом','Мебель','Гости'].includes(key)){
    request++;busy=confirmHide=false;warning='';visiting=null;
   }
   const pending=recipe;recipe=-1;
   if(/^r[0-4]$|^live|^h[0-9]|^l$|^Жители$|^Дом$|^Мебель$|^Гости$/.test(key))companion=-1;
   if(key==='quiet'&&life){paused=!paused}
   else if(key==='chat'&&life&&heroes.length>1){
    const first=selected>=0?selected:turn%heroes.length;
    const second=selected>=0?friends[turn%friends.length]:heroes[(first+1)%heroes.length];
    message=meeting(heroes[first],second,local,turn++,room);
   }
   else if(/^call[0-4]$/.test(key)&&life&&selected>=0){
    const i=Number(key.slice(4));if(!pets[i])return;
    companion=companion===i?-1:i;
    message=pets[i].name+(companion<0?' возвращается на своё место':' рядом с героем · '+heroes[selected].name);
   }
   else if((key==='pat'||key==='playpet')&&life&&pets[companion]){
    const f=pets[companion];
    message=globalThis.TBHearthDialogue?.pet(f,{action:key==='pat'?'touch':'toy',turn:petTalk++,day:Math.floor(Date.now()/86400000)})||f.name+' '+(petLines[f.id]||['радуется','играет'])[key==='pat'?0:1]+'.';
   }
   else if(key==='exit'){guest=null;room=0;mode='Гости';roomCenter=true;artRetryOnEntry=true;revealGuestRoom=true;if(keyboardInput)focusOverride={kind:'house',key:'plan',scope:'main'};if(online())return network('net-list')}
   else if(/^r\d/.test(key)){if(!valid(n,k+1))return;room=n;person=chosen=-1;removeAsk=editorDetailsOpen=false;roomCenter=true;artRetryOnEntry=true;}
   else if(guest)return;
   else if(['Жители','Мебель','Дом','Гости'].includes(key)){
     mode=key;hall=false;person=chosen=-1;removeAsk=editorDetailsOpen=false;
     if(key==='Мебель'){roomFocus=true;roomZoom=0;roomCenter=true;editorReveal=true;}
     if(key==='Гости'&&online())return network('net-list')
    }
   else if(key==='undo'&&undo){room=undo.room;chosen=-1;editorReveal=edit;return commit(k,undo.items,undo.people)}
   else if(/^live[0-4]$/.test(key))return;
   else if(/^job[0-6]$/.test(key)&&people[person]&&heroes.includes(s.characters[person])){
    const task=Number(key.slice(3));if(!valid(task,activities.length)||!local.some(a=>a[0]<100&&activities[task][1].includes(a[0]%20)))return;
    people[person].task=people[person].task===task?-1:task;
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

   else if(key==='remove'&&edit&&!preview&&items.some(a=>a[0]===chosen)){removeAsk=true;draw();return}
    else if(key==='cancelRemove'&&edit){removeAsk=false;draw();return}
    else if(key==='confirmRemove'&&edit&&!preview&&removeAsk&&items.some(a=>a[0]===chosen)){const rest=items.filter(a=>a[0]!==chosen);chosen=-1;removeAsk=editorDetailsOpen=false;editorReveal=true;return commit(k,rest,null,true)}
   else if(key==='share'){
    const box=node.querySelector('textarea');box.value='TBH1-'+btoa(JSON.stringify({rank:k,items}));guestCodeError=false;box.removeAttribute('aria-invalid');box.removeAttribute('aria-describedby');node.querySelector('.hh-code-error')?.remove();box.select();navigator.clipboard?.writeText(box.value).catch(()=>{});return;
   }else if(key==='visit'){request++;busy=false;visiting=null;
    try{const code=node.querySelector('textarea').value.trim();if(!code.startsWith('TBH1-')||code.length>2500)throw Error();
     const g=JSON.parse(atob(code.slice(5)));if(!valid(g.rank,5)||!Array.isArray(g.items)||model(s,g).items.length!==g.items.length)throw Error();
     guest=g;room=0;chosen=-1;guestCodeError=false;roomCenter=true;artRetryOnEntry=true;revealGuestRoom=true;if(keyboardInput)focusOverride={kind:'house',key:'plan',scope:'main'};
    }catch{guestCodeError=true;message='';}
   }else if(key==='l'){person=-1;message=['Лира · Даже Башня не посмеет войти сюда без стука.','Лира · Я бы поставила кресло у окна. Для себя, конечно.','Лира · Сегодня я останусь у огня. Расскажешь о походе?'][talk++%3]}
   else if(key==='say'){const h=s.characters[person];if(!h||!heroes.includes(h))return;const sequence=talk++,sky=skyState(s);message=globalThis.TBHearthDialogue?.solo(h,{room,items:local,turn:sequence,day:Math.floor(Date.now()/86400000),phase:sky.phase,effect:sky.effect,activity:taskFor(person)})||[voices[h.classId]||'«Как хорошо вернуться.»','«Помню наш лучший этаж — '+(h.progress?.highestEver||0)+'. Дойдём ещё выше?»','«За дверью Башня, а здесь можно выдохнуть.»','«Давай соберём всех у камина.»'][sequence%4]}
   else if(/^h\d/.test(key)){person=n;message=active(n)?.[2]||job[s.characters[n].classId]||'Отдыхает у окна'}
   else if(/^p\d/.test(key)){
    mode='Жители';companion=n;
    message=pets[n].name+' радуется встрече · возраст '+pets[n].age;
   }
   else if(/^furn-(available|room|locked)$/.test(key)&&edit){furnitureFilter=key.slice(5);recipe=-1;}
    else if(/^tExtra[0-2]$/.test(key))tier=5+Number(key.slice(6));
   else if(/^make\d+$/.test(key)&&edit&&maker&&Number(key.slice(4))===pending){
    const success=craft(s,pending,maker.id,save);message=success?editorTitle(pending)+' · '+tr('готово. Нажми на предмет, чтобы поставить.','crafted. Tap it to place.'):tr('Не удалось изготовить. Проверь ядра и сохранение.','Crafting failed. Check monster cores and saving.');if(success)furnitureFilter='available';
   }
   else if(/^t\d/.test(key))tier=n;
   else if(/^[ia]\d/.test(key)){
    const a=items.find(i=>i[0]===n);
    if(!edit)message=name(n)+' · +'+points[quality(n)]+' уюта';
    else if(a){if(chosen!==n)editorDetailsOpen=false;chosen=n;room=a[1];removeAsk=false;editorReveal=true;if(key.startsWith('a'))revealSelection=true}
     else if(n>=120&&n<140&&!m.unlocked(n)&&m.floor>=floors[quality(n)]){recipe=n;recipeReveal=true;}
    else if(local.length>=slots(k,room))message='Комната заполнена. Убери предмет или выбери другую комнату.';
    else if(m.unlocked(n)){
     const pos=freeSpot(local);
     chosen=n;preview=[n,room,...pos];pendingWarning=false;removeAsk=editorDetailsOpen=false;editorReveal=true;if(key.startsWith('a'))revealSelection=true;
    }
   }
   draw();
  };
  node.onpointerdown=e=>{
   const el=e.target.closest('.hh-move');if(!el||!edit)return;
   const box=el.parentElement.getBoundingClientRect(),a=local.find(i=>i[0]===Number(el.dataset.house.slice(1)));
   if(e.isPrimary===false||!a)return;const x=e.clientX,y=e.clientY,id=e.pointerId;
   let target=[a[2],a[3]];
   node.hearthDragCleanup?.();
   el.setPointerCapture(id);
   // The game root consumes pointerup in capture. Finish this one local
   // furniture gesture before the root sees it; never save from a drag.
   const cleanup=()=>{
    document.removeEventListener('pointerup',finish,true);
    document.removeEventListener('pointercancel',cancel,true);
    el.onpointermove=null;
    if(node.hearthDragCleanup===cleanup)node.hearthDragCleanup=null;
   };
   const cancel=p=>{if(p.pointerId!==id)return;cleanup();if(node.isConnected)draw()};
   const finish=p=>{
    if(p.pointerId!==id)return;cleanup();
    if(!node.isConnected||!el.isConnected)return;
    const [px,py]=target;
    if(a[2]===px&&a[3]===py)return;
    if(chosen!==a[0])editorDetailsOpen=false;chosen=a[0];preview=a.slice();preview[2]=px;preview[3]=Math.abs(py-wallY(px))<=3?wallY(px):py;pendingWarning=false;removeAsk=false;message='';editorReveal=true;draw();
   };
   node.hearthDragCleanup=cleanup;
   document.addEventListener('pointerup',finish,true);
   document.addEventListener('pointercancel',cancel,true);
   el.onpointermove=p=>{
    if(p.pointerId!==id)return;
    const dx=(p.clientX-x)*100/box.width,dy=(p.clientY-y)*100/box.height;
    if(Math.hypot(p.clientX-x,p.clientY-y)<5)target=[a[2],a[3]];
    else target=roomArt?.drag(activeArt,a[2],a[3],dx,dy)||[Math.min(86,Math.max(14,a[2]+Math.round(dx))),Math.min(92,Math.max(38,a[3]+Math.round(dy)))];
    const [px,py]=displayPoint(activeArt,...target);
    el.style.left=px+'%';el.style.top=py+'%';
   };
  };
 }
 const rememberedActor=s.characters.find(h=>h.id===s.activeCharacterId);
 if(priorHomeView?.wing==='den'&&rememberedActor){wing='den';privatePanel('den',rememberedActor,engine.accountRefugeView().familiars)}else draw();
}
const names='Кресло Кровать Стол Шкаф Сундук Камин Зеркало Свечи Статуя Часы Папоротник Ковёр Фонарь Ваза Фонтан Глобус Кристалл Арфа Трон Котёл'.split(' ');
const plantTitles={50:'Колокольчики',70:'Алые лилии',90:'Лунные цветы'};
const title=i=>i<100?(plantTitles[i]||names[i%20]):labels[Math.floor(i/20)-5][i%20];
const name=i=>title(i)+' · '+ranks[quality(i)];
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
 return '<i class="'+(i<100&&[5,7,12,14,16,19].includes(i%20)?'hh-lit':'')+'" style="background-position:'+i%5*25+'% '+Math.floor(i%20/5)*100/3+'%;background-image:url('+ (t?'decor-'+t+'.webp':'decor.webp') +')"></i>';
}
let context;
globalThis.TBHearth.mount=ctx=>{context=ctx;return '<tb-hearth></tb-hearth>'};
customElements.define('tb-hearth',class extends HTMLElement{
 disconnectedCallback(){stopLife(this)}
 connectedCallback(){if(context){ui.set(this,context);init(this)}}
});
})();
