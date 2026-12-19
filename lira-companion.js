(()=>{'use strict';
if(window.__TB_LIRA_COMPANION_V1__)return;window.__TB_LIRA_COMPANION_V1__=true;
const ART='./assets/companions/lira/lira-main.svg';
const MOODS={smirk:'./assets/companions/lira/lira-smirk.svg',laugh:'./assets/companions/lira/lira-laugh.svg',annoyed:'./assets/companions/lira/lira-annoyed.svg',flirt:'./assets/companions/lira/lira-flirt.svg'};
const KEY='tb-lira-companion-v1';
const lines=[
{id:'welcome',event:'welcome',mood:'smirk',text:'О, привет, путник. Наконец-то кто-то добрался сюда живым. Не обольщайся: я пока просто наблюдаю, насколько быстро ты разочаруешь меня.'},
{id:'floor2',event:'floor',mood:'smirk',text:'Первый шаг сделан. Не самая впечатляющая прогулка, но даже башня начинается с первой ступени. Постарайся не споткнуться о следующую.'},
{id:'floor5',event:'floor',mood:'laugh',text:'Пятый этаж! Смотри-ка, ты уже почти выглядишь как человек с планом. Почти.'},
{id:'floor10',event:'milestone',stage:10,mood:'smirk',text:'Десятый этаж. Здесь многие начинают верить в собственное бессмертие. Не делай так. Это ужасно портит статистику.'},
{id:'floor20',event:'milestone',stage:20,mood:'flirt',text:'Двадцать этажей… М-м. Упрямство тебе идёт. Хотя я бы предпочла увидеть, как ты используешь голову, а не только красивую броню.'},
{id:'lowhp',event:'lowhp',mood:'annoyed',text:'Остановись. Ты истекаешь кровью, герой. Я, конечно, люблю драму, но не настолько, чтобы смотреть, как ты глупо погибаешь. Проверь лечение и защиту.'},
{id:'battle',event:'battle',mood:'smirk',text:'Новый бой? Как мило. Следи за намерениями противников: иногда их следующий удар красноречивее любой угрозы.'},
{id:'victory',event:'victory',mood:'flirt',text:'Победа. А ты умеешь удивлять. Не привыкай к комплиментам — мне ещё нужно сохранить репутацию.'},
{id:'defeat',event:'defeat',mood:'annoyed',text:'Ох, милый… Я бы сказала, что это было достойно, но не хочу начинать наше знакомство со лжи. Восстановись и подумай над тактикой.'},
{id:'event',event:'event',mood:'smirk',text:'О, событие. Не торопись нажимать первую блестящую кнопку. В Башне даже подарки иногда кусаются.'},
{id:'treasure',event:'treasure',mood:'laugh',text:'Сокровища! Вот видишь, иногда любопытство приносит пользу. Постарайся не потратить всё найденное на очередную безделушку.'},
{id:'elite',event:'elite',mood:'annoyed',text:'Элита впереди. Это не обычная прогулка, путник. Проверь колоду, зелья и запас здоровья. Я не собираюсь вытаскивать тебя из каждой передряги.'},
{id:'boss',event:'boss',mood:'smirk',text:'Босс этажа. Наконец-то кто-то, кто может составить тебе компанию в глупых решениях. Изучи его поведение и не трать сильные карты впустую.'},
{id:'deck',event:'deck',mood:'annoyed',text:'Ты ведь проверил колоду? Хорошая комбинация карт способна решить бой ещё до того, как противник поймёт, что происходит.'},
{id:'combo',event:'combo',mood:'laugh',text:'Вот это связка! Сначала подготовка, потом удар. Запомни ощущение — так выглядит настоящий план, а не случайное размахивание картами.'},
{id:'level',event:'level',mood:'flirt',text:'Новый уровень. Сила растёт, а вместе с ней, надеюсь, и твой интеллект. Хотя последнее пока не подтверждено.'},
{id:'killstreak',event:'kills',mood:'laugh',text:'Ты сегодня особенно кровожаден. Мне нравится решительность… пока она не превращается в самоуверенность.'},
{id:'rest',event:'rest',mood:'smirk',text:'Передышка. Даже героям иногда полезно остановиться. Восстанови силы — впереди Башня приготовила кое-что неприятное.'},
{id:'mystery',event:'mystery',mood:'flirt',text:'Ты когда-нибудь задумывался, почему я не могу покинуть это место? Нет? Правильно. Пока рано задавать такие вопросы.'},
{id:'secret',event:'secret',mood:'annoyed',text:'Я заключила с Башней сделку задолго до твоего рождения. И поверь, путник, в мелком шрифте было куда больше ловушек, чем обещаний.'},
{id:'deal_offer',event:'milestone',stage:25,mood:'smirk',text:'Есть одна вещь, которую я тебе не рассказывала. Башня держит меня здесь не цепями. Мы связаны договором. Хочешь узнать, что я получила взамен?',options:[{label:'Расскажи. Я хочу знать правду.',next:'deal_truth',trust:2},{label:'У каждого свои секреты. Пока оставим.',next:'deal_silence',trust:0}]},
{id:'deal_truth',event:'branch',mood:'annoyed',text:'Я отдала Башне своё настоящее имя. Не прозвище, не титул — имя, которым меня звали до сделки. Теперь оно принадлежит ей. Поэтому я не могу просто уйти.'},
{id:'deal_silence',event:'branch',mood:'smirk',text:'Разумно. Любопытство — прекрасный способ умереть в этих стенах. Но однажды ты всё равно спросишь. Я это чувствую.'},
{id:'memory_offer',event:'milestone',stage:40,mood:'flirt',text:'Иногда мне кажется, что я помню не только эту Башню. Тёплый дождь, запах яблоневого сада… странно, да? Хочешь помочь мне вспомнить?',options:[{label:'Давай попробуем вместе.',next:'memory_kind',trust:2},{label:'Не стоит тревожить прошлое.',next:'memory_guard',trust:0}]},
{id:'memory_kind',event:'branch',mood:'flirt',text:'Тогда останься рядом ещё немного. Я почти забыла, каково это — когда кто-то слушает не потому, что заключил сделку.'},
{id:'memory_guard',event:'branch',mood:'smirk',text:'Может, ты и прав. Некоторые двери лучше не открывать. Особенно если за ними ждёт сама Башня.'},
{id:'bond_reveal',event:'milestone',stage:60,mood:'annoyed',text:'Я поняла одну вещь. Башня следит за каждым нашим шагом, но не может прочитать то, что мы выбираем сами. Не позволяй ей решать, кем тебе быть.'}
];
const $=(s,r=document)=>r.querySelector(s);
let data=null,overlay=null,lastLine=null,scanQueued=false;
function load(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return {}}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){}}
function inspect(){try{return window.TowerboundPreview?.inspect?.()||null}catch(e){return null}}
function charKey(s){return String(s?.character?.id||'guest')}
function stateFor(s){const id=charKey(s);if(data?.id!==id){data={id,seen:[],choices:{},trust:0,lastAt:0,lastStage:Number(s?.character?.currentStage)||1,lastScreen:s?.screen||'',wasBattle:!!s?.battle,lowHp:false,lastKills:Number(s?.character?.kills)||0,lastBossKills:Number(s?.character?.bossKills)||0,lastLevel:Number(s?.character?.level)||1,lastCardsPlayed:Number(s?.battle?.cardsPlayedThisTurn)||0};save()}data.seen=Array.isArray(data.seen)?data.seen:[];data.choices=data.choices&&typeof data.choices==='object'?data.choices:{};data.trust=Number(data.trust)||0;return data}
function choose(event,stage){const pool=lines.filter(x=>x.event===event&&!data.seen.includes(x.id)&&(x.stage==null||Number(x.stage)===Number(stage)));return pool[0]||null}
function markShown(line){data.seen.push(line.id);data.lastAt=Date.now();lastLine=line;save();show(line)}
function canShow(){return !overlay&&Date.now()-(data?.lastAt||0)>65000}
function show(line){if(!line)return;overlay?.remove();overlay=document.createElement('section');overlay.className='tb-lira-pop';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-label','Лира — помощница');
overlay.innerHTML='<div class="tb-lira-portrait"><img src="'+(MOODS[line.mood]||ART)+'" alt="Лира, демонесса Башни"></div><div class="tb-lira-panel"><header><span><i></i> ЛИРА · ГОЛОС БАШНИ</span><button type="button" class="tb-lira-close" aria-label="Закрыть">×</button></header><div class="tb-lira-copy"></div><div class="tb-lira-options"></div><footer><small>ПЕЧАТЬ СДЕЛКИ · НЕ ДОВЕРЯЙ БАШНЕ</small><button type="button" class="tb-lira-next">Понятно</button></footer></div>';
const copy=$('.tb-lira-copy',overlay);copy.textContent=line.text;overlay.dataset.mood=line.mood;document.body.appendChild(overlay);
const options=$('.tb-lira-options',overlay);(line.options||[]).forEach(option=>{const button=document.createElement('button');button.type='button';button.className='tb-lira-choice';button.textContent=option.label;button.addEventListener('click',()=>{data.choices[line.id]=option.next;data.trust=(Number(data.trust)||0)+(Number(option.trust)||0);const reply=lines.find(x=>x.id===option.next);if(reply&&!data.seen.includes(reply.id))data.seen.push(reply.id);save();hide();setTimeout(()=>show(reply),190)});options.appendChild(button)});
$('.tb-lira-close',overlay).addEventListener('click',hide);$('.tb-lira-next',overlay).addEventListener('click',hide);
}
function hide(){if(!overlay)return;overlay.classList.add('is-leaving');const node=overlay;overlay=null;setTimeout(()=>node.remove(),180)}
function showManual(){if(overlay){hide();return}const s=inspect();stateFor(s);const next=lines.find(x=>!data.seen.includes(x.id)&&['mystery','secret','deal_offer','memory_offer','deck','rest'].includes(x.event));if(next)markShown(next);else show({text:data.trust>=3?'Знаешь… я начинаю доверять тебе. Не заставляй меня жалеть об этом.':'Скучал? Как трогательно. У меня ещё полно секретов, но не все из них ты заслужил.',mood:data.trust>=3?'flirt':'smirk'})}
function process(){scanQueued=false;const s=inspect();if(!s?.character)return;stateFor(s);if(overlay)return;
const c=s.character,stage=Number(c.currentStage)||1,screen=s.screen||'',battle=!!s.battle,kills=Number(c.kills)||0,bossKills=Number(c.bossKills)||0,level=Number(c.level)||1,hp=Number(c.hp)||0,max=Number(c.maxHp)||1,low=hp/max<=.3&&battle,cardsPlayed=Number(s.battle?.cardsPlayedThisTurn)||0;
let line=null;
if(!data.seen.includes('welcome')&&screen==='map')line=choose('welcome');
else if(screen==='death'&&data.lastScreen!=='death')line=choose('defeat');
else if(battle&&!data.wasBattle)line=choose('battle');
else if(low&&!data.lowHp)line=choose('lowhp');
else if(bossKills>data.lastBossKills)line=choose('boss');
else if(battle&&cardsPlayed>=3&&cardsPlayed>data.lastCardsPlayed)line=choose('combo');
else if(document.querySelector('.tb-camp-overlay'))line=choose('rest');
else if(stage>=60&&!data.seen.includes('bond_reveal'))line=choose('milestone',60);
else if(stage>=40&&!data.seen.includes('memory_offer'))line=choose('milestone',40);
else if(stage>=35&&!data.seen.includes('secret'))line=choose('secret');
else if(stage>=25&&!data.seen.includes('deal_offer'))line=choose('milestone',25);
else if(stage>=15&&!data.seen.includes('mystery'))line=choose('mystery');
else if(level>data.lastLevel)line=choose('level');
else if(kills-data.lastKills>=5)line=choose('kills');
else if(document.querySelector('.tb-map-event-overlay,.tb-map-event-modal,.tb-expedition-node-overlay')){const eventText=(document.querySelector('.tb-map-event-overlay,.tb-map-event-modal,.tb-expedition-node-overlay')?.innerText||'').toLowerCase();line=eventText.includes('сундук')||eventText.includes('клад')?choose('treasure'):eventText.includes('элит')?choose('elite'):choose('event');}
else if(stage>data.lastStage){line=choose('milestone',stage)||choose('floor');}
else if(!battle&&data.wasBattle)line=choose('victory');
if(line&&canShow())markShown(line);
data.lastStage=stage;data.lastScreen=screen;data.wasBattle=battle;data.lowHp=low;data.lastKills=kills;data.lastBossKills=bossKills;data.lastLevel=level;data.lastCardsPlayed=cardsPlayed;save();
}
function queue(){if(scanQueued)return;scanQueued=true;setTimeout(process,220)}
function init(){if(!window.TowerboundPreview?.inspect){setTimeout(init,600);return}
const launcher=document.createElement('button');launcher.type='button';launcher.className='tb-lira-orb';launcher.innerHTML='<img src="'+MOODS.smirk+'" alt=""><small>Лира</small>';launcher.setAttribute('aria-label','Поговорить с Лирой');launcher.addEventListener('click',showManual);document.body.appendChild(launcher);
new MutationObserver(queue).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden','data-action']});
data=load();queue();window.TowerboundLira={open:showManual,close:hide,lines:lines.map(({id,event,mood})=>({id,event,mood})),getBond:()=>({trust:Number(data?.trust)||0,choices:{...(data?.choices||{})}}),version:2};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();