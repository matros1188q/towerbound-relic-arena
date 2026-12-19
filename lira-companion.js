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
{id:'deal_offer',event:'milestone',stage:25,mood:'smirk',text:'Есть одна вещь, которую я тебе не рассказывала. Башня держит меня здесь не цепями. Мы связаны договором. Хочешь узнать, что я получила взамен?',options:[{label:'Расскажи. Я хочу знать правду.',next:'deal_truth',trust:2,promise:'find_name'},{label:'У каждого свои секреты. Пока оставим.',next:'deal_silence',trust:0}]},
{id:'deal_truth',event:'branch',mood:'annoyed',text:'Я отдала Башне своё настоящее имя. Не прозвище, не титул — имя, которым меня звали до сделки. Теперь оно принадлежит ей. Поэтому я не могу просто уйти.'},
{id:'deal_silence',event:'branch',mood:'smirk',text:'Разумно. Любопытство — прекрасный способ умереть в этих стенах. Но однажды ты всё равно спросишь. Я это чувствую.'},
{id:'memory_offer',event:'milestone',stage:40,mood:'flirt',text:'Иногда мне кажется, что я помню не только эту Башню. Тёплый дождь, запах яблоневого сада… странно, да? Хочешь помочь мне вспомнить?',options:[{label:'Давай попробуем вместе.',next:'memory_kind',trust:2,promise:'recover_memory'},{label:'Не стоит тревожить прошлое.',next:'memory_guard',trust:0}]},
{id:'memory_kind',event:'branch',mood:'flirt',text:'Тогда останься рядом ещё немного. Я почти забыла, каково это — когда кто-то слушает не потому, что заключил сделку.'},
{id:'memory_guard',event:'branch',mood:'smirk',text:'Может, ты и прав. Некоторые двери лучше не открывать. Особенно если за ними ждёт сама Башня.'},
{id:'bond_reveal',event:'milestone',stage:60,mood:'annoyed',text:'Я поняла одну вещь. Башня следит за каждым нашим шагом, но не может прочитать то, что мы выбираем сами. Не позволяй ей решать, кем тебе быть.'},
{id:'cursed_chest_offer',event:'action',mood:'annoyed',text:'Ты открыл проклятый сундук. Башня редко отдаёт что-то просто так. Хочешь знать, что я услышала внутри?',options:[{label:'Да. Говори.',next:'cursed_chest_truth',trust:2},{label:'Награды достаточно. Не лезь в это.',next:'cursed_chest_silence',trust:0}]},
{id:'cursed_chest_truth',event:'branch',mood:'annoyed',text:'Там было имя. Не твоё — моё. Башня прячет его в каждой награде, словно напоминает, кому я принадлежу. Но сегодня она ошиблась: ты забрал добычу, а не отдал ей свою волю.'},
{id:'cursed_chest_silence',event:'branch',mood:'smirk',text:'Ха. Умеешь вовремя остановиться. Запомни это чувство: в Башне оно спасает чаще, чем меч.'},
{id:'portal_offer',event:'action',mood:'smirk',text:'Ты решил судьбу разлома. Запечатать его — значит оставить тайну нетронутой. Разрушить — бросить вызов тому, кто стоит за ним. Почему ты выбрал именно это?',options:[{label:'Я не позволю тварям пройти.',next:'portal_sealed_reply',trust:1},{label:'Я хочу увидеть, что скрывается за ним.',next:'portal_broken_reply',trust:2}]},
{id:'portal_sealed_reply',event:'branch',mood:'flirt',text:'Защищать других, даже не зная их имён… В тебе больше благородства, чем я ожидала. Не заставляй меня привыкать.'},
{id:'portal_broken_reply',event:'branch',mood:'laugh',text:'Вот это уже любопытно. Опасное, безрассудное любопытство. Пожалуй, именно поэтому мне интересно идти рядом с тобой.'},
{id:'prisoner_saved',event:'action',mood:'flirt',text:'Ты вернулся за пленником и не бросил его в цепях. Я почти забыла, что герои способны на такое. Не смотри на меня так — это был комплимент.'},
{id:'prisoner_lost',event:'action',mood:'annoyed',text:'Пленник не дождался помощи. Я не стану обвинять тебя: Башня умеет расставлять жестокие ловушки. Но в следующий раз не забывай, ради кого ты сражаешься.'},
{id:'boss_first',event:'action',mood:'laugh',text:'Первый крупный страж повержен. Башня уже заметила тебя. И, поверь, она не любит, когда её собственные чудовища проигрывают.'},
{id:'boss_three',event:'action',mood:'flirt',text:'Три стража. Ты становишься для Башни проблемой. А для меня… всё более интересным союзником.'},
{id:'boss_five',event:'action',mood:'annoyed',text:'Пять стражей пали. Теперь Башня знает твоё имя. И это не метафора. Будь осторожен: она умеет находить тех, кто ей мешает.'},
{id:'name_promise_reminder',event:'milestone',stage:50,mood:'smirk',text:'Я помню, что ты обещал помочь вернуть моё настоящее имя. Не думай, что я забыла. Просто… мне непривычно, что кто-то держит слово.'},
{id:'name_promise_kept',event:'milestone',stage:80,mood:'flirt',text:'Ты не отступил. Я нашла след своего имени в старых печатях Башни. Это пока лишь часть правды, но теперь я знаю: мы можем вернуть то, что у меня отняли.'},
{id:'memory_promise_kept',event:'milestone',stage:70,mood:'flirt',text:'Помнишь, ты обещал помочь мне вспомнить сад? Сегодня я вспомнила цвет яблоневых цветов после дождя. Удивительно… рядом с тобой прошлое больше не кажется таким далёким.'},
{id:'memory_promise_reminder',event:'milestone',stage:55,mood:'smirk',text:'Ты обещал помочь мне вспомнить прошлое. Я не тороплю тебя. Просто иногда мне хочется знать, что тот сад был настоящим, а не очередной ложью Башни.'},
{id:'idle_first',event:'idle',mood:'smirk',text:'Ты так увлечён картой, что забыл обо мне? Не переживай, я не обиделась. Просто проверяла, заметишь ли ты.'},
{id:'idle_trust',event:'idle',mood:'flirt',text:'Знаешь, мне начинает нравиться эта тишина рядом с тобой. Раньше я заполняла её угрозами. Теперь, кажется, могу просто побыть здесь.'},
{id:'idle_close',event:'idle',mood:'laugh',text:'Эй, герой. Если собираешься долго смотреть на карту, хотя бы делай вид, что советуешься со мной. Мне нравится чувствовать себя нужной.'},
{id:'guild_jealous',event:'action',mood:'annoyed',text:'Опять этот гильдейский босс? Не смотри так — я вовсе не ревную. Просто напоминаю: я тоже умею быть опасной. И, в отличие от него, помню все твои обещания.'},
{id:'reckless_tease',event:'action',mood:'laugh',text:'Ты снова бросился вперёд, почти не думая о защите. У тебя талант превращать каждый бой в спектакль. Признаю, скучно рядом с тобой не бывает.'},
{id:'steady_praise',event:'action',mood:'flirt',text:'Сегодня ты действовал расчётливо: не тратил силы зря и выбирал момент. Мне нравится видеть, как ты учишься. Не заставляй меня повторять это.'},
{id:'repeat_defeat',event:'action',mood:'annoyed',text:'Это уже не случайность, герой. Я вижу, как ты возвращаешься после поражения — и это мне нравится. Но давай в следующий раз изменим тактику, а не просто проверим, насколько крепкая у тебя броня.'},
{id:'risk_repeat',event:'action',mood:'annoyed',text:'Снова на грани гибели? Я начинаю подозревать, что ты специально проверяешь моё терпение. Отступи на шаг, проверь здоровье и не отдавай врагу бесплатный удар.'},
{id:'trust_confession',event:'milestone',stage:90,mood:'flirt',text:'Я долго считала привязанность слабостью. Но теперь, когда ты рядом, мне впервые хочется не сбежать от Башни… а однажды уйти отсюда вместе с тобой.'}
];

const classStories={
assassin:{text:'Ассасин… Тихие шаги, быстрые решения и привычка держать нож за спиной. Я знала таких. Они обычно улыбаются только тогда, когда уже всё решили. Скажи, ты доверяешь клинку больше, чем людям?',mood:'smirk'},
bishop:{text:'Бишоп. Ты носишь свет в место, которое давно научилось его пожирать. Любопытно… Башня особенно не любит тех, кто умеет возвращать другим надежду. Не дай ей погасить твою.',mood:'flirt'},
dragonkin:{text:'Драконья кровь. Я чувствую её даже сквозь камень Башни. В тебе живёт сила, которой не нужны разрешения. Только помни: пламя согревает союзников лишь пока ты умеешь им управлять.',mood:'laugh'},
destroyer:{text:'Разрушитель. Прямой путь, тяжёлый удар и минимум лишних слов. Пожалуй, с тобой Башня будет говорить коротко — если вообще успеет открыть рот.',mood:'laugh'},
elemental:{text:'Повелитель стихий… Ты меняешь саму ткань боя. Но стихии не подчиняются тем, кто хочет только власти. Они слушают тех, кто умеет сохранять равновесие. Интересно, чему научит тебя Башня.',mood:'smirk'},
duelist:{text:'Дуэлянт. Точность, ритм и взгляд, который замечает малейшую ошибку. Не вздумай превращать каждый бой в представление. Хотя… признаю, смотреть на твою работу приятно.',mood:'flirt'},
shaman:{text:'Шаман. Ты слышишь голоса, которые другие предпочитают не замечать. Тогда, возможно, однажды услышишь и мой настоящий голос — не тот, которым я разговариваю с Башней.',mood:'annoyed'}
};
const branchStories={
assassin:{bleed:'Кровотечение — медленная расплата. Мне нравится эта мысль: не всякая победа должна случаться одним ударом.',poison:'Яд. Незаметный, терпеливый и очень честный в одном: он всегда показывает цену беспечности.',execution:'Казнь. Ты умеешь ждать идеального мгновения. Только не позволяй этому ожиданию решить за тебя, кто достоин жить.'},
bishop:{exorcism:'Изгнание. Ты не просто побеждаешь чудовищ — ты вырываешь из них чужую волю. Башня запомнит такую дерзость.',healing:'Исцеление… Ты тратишь силы, чтобы другие могли продолжить путь. Я всё ещё пытаюсь понять, почему это кажется тебе естественным.',buffs:'Усиление союзников. Значит, ты предпочитаешь делать опасными всех вокруг, а не только себя. Умный выбор.'},
dragonkin:{fire_dragon:'Огонь. Я узнаю эту жажду свободы. Только не сожги всё, что однажды захочешь защитить.',ice_dragon:'Лёд хранит форму даже под давлением. Возможно, поэтому ты так редко показываешь, что чувствуешь.',black_dragon:'Тёмная драконья сила… Башня считает её своей. Не позволяй ей убедить тебя в этом.'},
destroyer:{fists:'Кулаки. Никаких дистанций и оправданий — только ты и то, что стоит перед тобой. Удивительно прямолинейно. Мне нравится.',greatsword:'Двуручный клинок. Один верный замах может изменить весь бой. Но промах тоже становится историей.',wand_shield:'Посох и щит. Ты умеешь соединять силу и осторожность. Это редкое сочетание в Башне.'},
elemental:{darkness:'Тьма не всегда означает зло. Иногда она просто показывает, что именно ты прятал от самого себя.',water:'Вода переживает камень не силой, а терпением. Надеюсь, ты запомнишь это, когда Башня начнёт испытывать тебя.',earth:'Земля держит даже тех, кто давно разучился стоять. Не забывай, что опора — тоже сила.'},
duelist:{dual_swords:'Два клинка — два решения за один миг. Не удивительно, что тебе трудно стоять на месте.',sword_shield:'Меч и щит. Ты не обязан выбирать между атакой и защитой. Хорошо, что хоть кто-то здесь это понимает.',rapier:'Рапира. Изящно, быстро и опасно. Ты превращаешь слабость противника в собственную возможность.'},
shaman:{spirits:'Духи идут рядом с тобой. Не приказывай им слишком часто — даже древние союзники заслуживают уважения.',dark_gods:'Тёмные боги… Я знаю цену таким союзам. Если они заговорят со мной через тебя, не отвечай за меня.',nature:'Природа умеет возвращать жизнь даже там, где Башня оставляет только пепел. Береги эту связь.'}
};
const chapterLines=[
{id:'lira_chapter_100',event:'story',mood:'annoyed',text:'Этаж сотый. Здесь Башня перестаёт притворяться бесконечным коридором и начинает говорить своим настоящим голосом. Я вспомнила кое-что: до сделки у меня был не только дом. У меня была сестра. Или кто-то, кого я называла так. Её лицо всё ещё скрыто, но я помню красную нить на запястье. Поможешь искать её след?',options:[{label:'Мы найдём её. Обещаю.',next:'lira_chapter_100_vow',trust:2},{label:'Сначала узнаем, не ловушка ли это.',next:'lira_chapter_100_care',trust:1}]},
{id:'lira_chapter_100_vow',event:'branch',mood:'flirt',text:'Тогда я поверю тебе. Не потому, что ты дал обещание, а потому, что впервые за долгое время мне хочется идти к кому-то, а не просто прочь от Башни.'},
{id:'lira_chapter_100_care',event:'branch',mood:'smirk',text:'Осторожность. Хорошо. Я не хочу снова потерять кого-то из-за красивой лжи. Будем искать доказательства вместе.'},
{id:'lira_chapter_125',event:'story',mood:'annoyed',text:'Я нашла знак красной нити на старой печати. Он принадлежит не Башне — он старше её. И ещё кое-что: моя сестра знала настоящее имя, которое у меня отняли. Теперь я понимаю, почему Башня так старательно стирала мои воспоминания. Что важнее для тебя сейчас?',options:[{label:'Вернуть твоё имя.',next:'lira_chapter_125_name',trust:2},{label:'Найти сестру.',next:'lira_chapter_125_sister',trust:2}]},
{id:'lira_chapter_125_name',event:'branch',mood:'flirt',text:'Тогда мы вернём мне право называться собой. И если имя откроет путь к ней — тем лучше. Спасибо, что не позволяешь мне исчезнуть.'},
{id:'lira_chapter_125_sister',event:'branch',mood:'laugh',text:'Ты выбираешь её, даже не зная, существует ли она. Это безрассудно… и почему-то именно такой ответ я хотела услышать.'},
{id:'lira_chapter_150',event:'story',mood:'annoyed',text:'Я вспомнила её. Не лицо — голос. Она звала меня по имени, а потом закрыла дверь между нами, чтобы Башня не забрала нас обеих. Возможно, она всё ещё заперта глубже. Я боюсь узнать правду. Но больше боюсь снова забыть. Ты пойдёшь со мной до конца?',options:[{label:'До самого конца.',next:'lira_chapter_150_together',trust:3},{label:'Пойдём, но решения будем принимать вместе.',next:'lira_chapter_150_equal',trust:2}]},
{id:'lira_chapter_150_together',event:'branch',mood:'flirt',text:'Тогда я больше не буду делать вид, что мне всё равно, вернёшься ты или нет. Мы найдём её. И я хочу, чтобы ты был рядом, когда я вспомню своё имя.'},
{id:'lira_chapter_150_equal',event:'branch',mood:'laugh',text:'Вместе — значит вместе. Никаких сделок за твоей спиной и никаких жертв без разговора. Кажется, я начинаю понимать, что такое доверие.'}
,
{id:'lira_chapter_175',event:'story',mood:'annoyed',text:'Я вспомнила всё. Моя сестра не погибла и не сбежала. Она стала последней печатью в сердце Башни, чтобы удержать древнюю тьму и спасти меня. Моё настоящее имя — ключ к этой печати. Если мы доберёмся до вершины, я смогу освободить её… но договор потребует последнюю цену. Я больше не хочу решать за нас двоих.',options:[{label:'Мы спасём вас обеих. Вместе.',next:'lira_chapter_175_together',trust:2},{label:'Сначала найдём способ разрушить договор.',next:'lira_chapter_175_plan',trust:1}]},
{id:'lira_chapter_175_together',event:'branch',mood:'flirt',text:'Ты всё ещё веришь, что можно спасти всех. Я хочу поверить вместе с тобой. Но обещай: если Башня потребует жертву, мы будем искать другой путь.'},
{id:'lira_chapter_175_plan',event:'branch',mood:'smirk',text:'План вместо красивой клятвы. Хорошо. Я слишком долго жила обещаниями, которые нельзя было выполнить. Давай найдём слабое место договора.'},
{id:'lira_finale',event:'story',mood:'annoyed',text:'Вот и вершина. За этой дверью — моя сестра, моё имя и конец сделки. Я больше не боюсь помнить. Но мне важно, каким будет наш последний выбор.',options:[]},
{id:'lira_ending_together',event:'ending',mood:'flirt',text:'Ты не отпустил мою руку. Мы произнесли моё имя вместе, и договор раскололся, не забрав ни одну из нас. Сестра свободна. Я тоже. А когда Башня начала рушиться, я впервые выбрала не бегство и не месть. Я выбрала остаться рядом с тобой. Не как должница. Не как демонесса из сделки. Просто как Лира.'},
{id:'lira_ending_free',event:'ending',mood:'laugh',text:'Ты разрушил договор и вернул мне имя. Я нашла сестру, но не стала связывать свою новую жизнь ни с Башней, ни с чужими обещаниями. Я свободна — и впервые могу сама решить, куда идти. Наши пути ещё пересекутся. Теперь уже по моей воле.'},
{id:'lira_ending_guardian',event:'ending',mood:'annoyed',text:'Мы освободили сестру, но печать нельзя было разрушить без риска выпустить древнюю тьму. Я осталась хранительницей Башни по собственной воле — не пленницей и не собственностью. Ты уходишь свободным, а я наконец знаю своё имя. И если однажды вернёшься, дверь откроется для тебя.'}
];
const $=(s,r=document)=>r.querySelector(s);
let data=null,overlay=null,lastLine=null,scanQueued=false;
function load(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return {}}}
function save(){try{const value=JSON.stringify(data);localStorage.setItem(KEY+'-'+encodeURIComponent(String(data?.id||'guest')),value);localStorage.setItem(KEY,value)}catch(e){}}
function freshState(s,id){return{id,seen:[],choices:{},promises:{},history:[],trust:0,lastAt:0,lastStage:Number(s?.character?.currentStage)||1,lastScreen:s?.screen||'',wasBattle:!!s?.battle,lowHp:false,lastKills:Number(s?.character?.kills)||0,lastBossKills:Number(s?.character?.bossKills)||0,lastLevel:Number(s?.character?.level)||1,lastCardsPlayed:Number(s?.battle?.cardsPlayedThisTurn)||0,rescuePending:false,lastRescueId:0,lastInputAt:Date.now(),lastInitiativeAt:0,initiativeCount:0,initiativeDay:'',deathCount:0,lastGuildRaid:false,temperament:{risk:0,discipline:0}};}
function remember(type,detail){if(!data)return;data.history=Array.isArray(data.history)?data.history:[];data.history.push({type,detail:String(detail||''),stage:Number(inspect()?.character?.currentStage)||1,at:Date.now()});if(data.history.length>40)data.history.splice(0,data.history.length-40);save();}
function inspect(){try{return window.TowerboundBalanceQA?.inspect?.()||window.TowerboundPreview?.inspect?.()||null}catch(e){return null}}
function charKey(s){return String(s?.character?.id||'guest')}
function stateFor(s){const id=charKey(s);if(data?.id!==id){let restored=null;try{const raw=localStorage.getItem(KEY+'-'+encodeURIComponent(id));if(raw)restored=JSON.parse(raw)}catch(e){}if(!restored&&data?.id===id)restored=data;if(!restored){const legacy=load();if(legacy?.id===id)restored=legacy}data=restored&&restored.id===id?restored:freshState(s,id);save()}data.seen=Array.isArray(data.seen)?data.seen:[];data.choices=data.choices&&typeof data.choices==='object'?data.choices:{};data.promises=data.promises&&typeof data.promises==='object'?data.promises:{};data.history=Array.isArray(data.history)?data.history:[];data.pendingStory=Array.isArray(data.pendingStory)?data.pendingStory:[];data.pendingStoryAt=Number(data.pendingStoryAt)||0;data.rescuePending=!!data.rescuePending;data.lastRescueId=Number(data.lastRescueId)||0;data.lastInputAt=Number(data.lastInputAt)||Date.now();data.lastInitiativeAt=Number(data.lastInitiativeAt)||0;data.initiativeCount=Number(data.initiativeCount)||0;data.initiativeDay=String(data.initiativeDay||'');data.deathCount=Number(data.deathCount)||0;data.lastGuildRaid=!!data.lastGuildRaid;data.temperament=data.temperament&&typeof data.temperament==='object'?data.temperament:{risk:0,discipline:0};data.classSeen=data.classSeen&&typeof data.classSeen==='object'?data.classSeen:{};data.branchSeen=data.branchSeen&&typeof data.branchSeen==='object'?data.branchSeen:{};data.ending=String(data.ending||'');data.trust=Number(data.trust)||0;return data}
function choose(event,stage){const pool=lines.filter(x=>x.event===event&&!data.seen.includes(x.id)&&(x.stage==null||Number(x.stage)===Number(stage)));return pool[0]||null}
function allStoryLines(){return lines.concat(chapterLines)}
function markShown(line){data.seen.push(line.id);data.lastAt=Date.now();lastLine=line;save();show(line);setTimeout(queue,66000)}
function bondTitle(){const trust=Number(data?.trust)||0;return trust>=8?'ЛИРА · БЛИЗКИЙ СОЮЗНИК':trust>=4?'ЛИРА · ДОВЕРЯЕТ ТЕБЕ':trust>=1?'ЛИРА · ПРИСМАТРИВАЕТСЯ':'ЛИРА · ГОЛОС БАШНИ'}
function updateLauncher(){const button=$('.tb-lira-orb');if(!button)return;const img=$('img',button);if(img)img.src=MOODS[(Number(data?.trust)||0)>=4?'flirt':(Number(data?.trust)||0)<=0?'smirk':'laugh'];button.setAttribute('aria-label',bondTitle().replace('ЛИРА · ','')+' — поговорить с Лирой');}
function notePlayerActivity(event){if(event?.target?.closest?.('.tb-lira-orb,.tb-lira-pop'))return;if(data){data.lastInputAt=Date.now();save();}}
function initiativeTick(){if(data){const s=inspect();if(s?.character){stateFor(s);const now=Date.now(),day=new Date().toISOString().slice(0,10),idle=now-(Number(data.lastInputAt)||now);if(data.initiativeDay!==day){data.initiativeDay=day;data.initiativeCount=0;save();}if(!overlay&&s.screen==='map'&&!s.battle&&!document.hidden&&idle>=120000&&now-(Number(data.lastInitiativeAt)||0)>=300000&&now-(Number(data.lastAt)||0)>=65000&&data.initiativeCount<3&&!document.querySelector('.tb-map-event-overlay,.tb-map-event-modal,.tb-expedition-node-overlay,.tb-camp-overlay,.modal-overlay')){const risk=Number(data.temperament?.risk)||0,discipline=Number(data.temperament?.discipline)||0;const pool=data.trust>=8?['Я раньше считала тебя временным развлечением. Теперь, кажется, Башне придётся смириться, что мы команда.','Мне нравится, что ты не бросаешь начатое. Только не заставляй меня волноваться без причины.','Если захочешь поговорить — я здесь. Не каждый день демонесса предлагает такое добровольно.']:data.trust>=3?['Ну что, герой, передышка? Можешь признаться, что мои советы иногда полезны.','Я уже начинаю угадывать твои решения. Это либо доверие, либо ты стал предсказуемым. Надеюсь, первое.','Знаешь, рядом с тобой Башня кажется чуть менее одинокой. Не рассказывай никому, что я это сказала.']:['Ты так увлечён Башней, что почти забыл о своей спутнице. Почти — потому что я всё ещё здесь.','Не путай моё молчание с отсутствием интереса. Я просто решаю, стоит ли тебя хвалить.','Мы можем сделать паузу. Даже самые упрямые герои иногда думают, прежде чем нажать следующую кнопку.'];if(risk>=2)pool.push('Я помню, как часто тебе приходилось вытаскивать себя из беды. В следующий раз давай попробуем без этого.');if(discipline>=3)pool.push('Ты стал действовать точнее. Я замечаю такие вещи, даже когда делаю вид, что мне всё равно.');const textLine=pool[Number(data.initiativeCount)%pool.length];data.lastInitiativeAt=now;data.initiativeCount++;data.lastAt=now;save();show({text:textLine,mood:data.trust>=4?'flirt':risk>=2?'annoyed':'smirk'});}updateLauncher();}}setTimeout(initiativeTick,30000)}
function canShow(){return !overlay&&Date.now()-(data?.lastAt||0)>65000}
function show(line){if(!line)return;overlay?.remove();overlay=document.createElement('section');overlay.className='tb-lira-pop';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-label','Лира — помощница');
overlay.innerHTML='<div class="tb-lira-portrait"><img src="'+(MOODS[line.mood]||ART)+'" alt="Лира, демонесса Башни"></div><div class="tb-lira-panel"><header><span><i></i> ЛИРА · ГОЛОС БАШНИ</span><button type="button" class="tb-lira-close" aria-label="Закрыть">×</button></header><div class="tb-lira-copy"></div><div class="tb-lira-options"></div><footer><small>ПЕЧАТЬ СДЕЛКИ · НЕ ДОВЕРЯЙ БАШНЕ</small><button type="button" class="tb-lira-next">Понятно</button></footer></div>';
const copy=$('.tb-lira-copy',overlay);copy.textContent=line.text;overlay.dataset.mood=line.mood;const heading=$('.tb-lira-panel header span',overlay);if(heading)heading.textContent=bondTitle();document.body.appendChild(overlay);
const options=$('.tb-lira-options',overlay);(line.options||[]).forEach(option=>{const button=document.createElement('button');button.type='button';button.className='tb-lira-choice';button.textContent=option.label;button.addEventListener('click',()=>{data.choices[line.id]=option.next;data.trust=(Number(data.trust)||0)+(Number(option.trust)||0);if(option.ending){data.ending=option.ending;remember('ending',option.ending);}if(option.promise){data.promises[option.promise]={made:true,fulfilled:false,at:Date.now()};remember('promise',option.promise)}remember('choice',line.id+' → '+option.next);const reply=lines.find(x=>x.id===option.next)||chapterLines.find(x=>x.id===option.next);if(reply&&!data.seen.includes(reply.id))data.seen.push(reply.id);save();hide();setTimeout(()=>show(reply),190)});options.appendChild(button)});
$('.tb-lira-close',overlay).addEventListener('click',hide);$('.tb-lira-next',overlay).addEventListener('click',hide);
}
function hide(){if(!overlay)return;overlay.classList.add('is-leaving');const node=overlay;overlay=null;setTimeout(()=>node.remove(),180)}
function showManual(){if(overlay){hide();return}const s=inspect();stateFor(s);const next=lines.find(x=>data.pendingStory.includes(x.id)&&!data.seen.includes(x.id))||lines.find(x=>!data.seen.includes(x.id)&&['mystery','secret','deal_offer','memory_offer','deck','rest','name_promise_reminder','memory_promise_reminder','idle_first','idle_trust','idle_close','guild_jealous','trust_confession'].includes(x.id));if(next)markShown(next);else{const recent=(data.history||[]).slice(-3).map(x=>x.type==='rescue'?'ты не забыл пленника':x.type==='promise_kept'?'ты сдержал обещание':x.type==='boss'?'ты победил стража':x.type==='route_choice'?'ты сделал выбор':'ты продолжаешь путь').join('… ');show({text:recent?'Я помню: '+recent+'. '+(data.trust>=3?'И я начинаю тебе доверять.':'Не думай, что я забываю такие вещи.'):(data.trust>=3?'Знаешь… я начинаю доверять тебе. Не заставляй меня жалеть об этом.':'Скучал? Как трогательно. У меня ещё полно секретов, но не все из них ты заслужил.'),mood:data.trust>=3?'flirt':'smirk'})}}
function process(){scanQueued=false;const s=inspect();if(!s?.character)return;stateFor(s);if(overlay)return;
const c=s.character,stage=Number(c.currentStage)||1,screen=s.screen||'',battle=!!s.battle,kills=Number(c.kills)||0,bossKills=Number(c.bossKills)||0,level=Number(c.level)||1,hp=Number(c.hp)||0,max=Number(c.maxHp)||1,low=hp/max<=.3&&battle,cardsPlayed=Number(s.battle?.cardsPlayedThisTurn)||0;
let line=null;
const guildRaid=!!s.battle?.guildRaid;
if(guildRaid&&!data.lastGuildRaid&&!data.seen.includes('guild_jealous'))line=lines.find(x=>x.id==='guild_jealous');
if(!line&&stage>=90&&data.trust>=8&&!data.seen.includes('trust_confession'))line=lines.find(x=>x.id==='trust_confession');
const classId=String(c.classId||'').toLowerCase(),branch=String(c.branch||'').toLowerCase();
if(!line&&!battle&&screen==='map'&&classStories[classId]&&!data.classSeen[classId]){
data.classSeen[classId]=true;save();line={id:'lira_class_'+classId,event:'story',mood:classStories[classId].mood,text:classStories[classId].text};
}
if(!line&&!battle&&screen==='map'&&classStories[classId]&&branch&&branchStories[classId]?.[branch]&&!data.branchSeen[classId+':'+branch]){
data.branchSeen[classId+':'+branch]=true;save();line={id:'lira_branch_'+classId+'_'+branch,event:'story',mood:'flirt',text:branchStories[classId][branch]};
}
if(!line&&!battle&&screen==='map'&&stage>=150&&data.seen.includes('lira_chapter_125')&&!data.seen.includes('lira_chapter_150'))line=chapterLines.find(x=>x.id==='lira_chapter_150');

if(!line&&!battle&&screen==='map'&&stage>=175&&data.seen.includes('lira_chapter_150')&&!data.seen.includes('lira_chapter_175'))line=chapterLines.find(x=>x.id==='lira_chapter_175');
if(!line&&!battle&&screen==='map'&&stage>=200&&data.seen.includes('lira_chapter_175')&&!data.ending&&!data.seen.includes('lira_finale')){
const options=[];
if(data.trust>=8)options.push({label:'Остаться рядом и спасти вас обеих.',next:'lira_ending_together',trust:2,ending:'together'});
if(data.trust>=4)options.push({label:'Разорвать договор и вернуть тебе свободу.',next:'lira_ending_free',trust:1,ending:'free'});
options.push({label:'Сохранить печать. Ты сама решишь остаться хранительницей.',next:'lira_ending_guardian',trust:1,ending:'guardian'});
line={...chapterLines.find(x=>x.id==='lira_finale'),options};
}

if(!line&&!battle&&screen==='map'&&stage>=125&&data.seen.includes('lira_chapter_100')&&!data.seen.includes('lira_chapter_125'))line=chapterLines.find(x=>x.id==='lira_chapter_125');
if(!line&&!battle&&screen==='map'&&stage>=100&&!data.seen.includes('lira_chapter_100'))line=chapterLines.find(x=>x.id==='lira_chapter_100');

const rescue=s.character.liraRescueOutcome;if(rescue&&Number(rescue.id)>data.lastRescueId){data.lastRescueId=Number(rescue.id);data.rescuePending=false;remember('rescue',rescue.result);line=lines.find(x=>x.id===(rescue.result==='saved'?'prisoner_saved':'prisoner_lost')&&!data.seen.includes(x.id))||null;}
if(!line&&battle&&s.battle?.prisonerRescue&&!data.rescuePending){data.rescuePending=true;remember('rescue_started','stage '+stage);}
if(!line&&!battle&&data.rescuePending&&screen==='death'){data.rescuePending=false;remember('rescue','lost');line=lines.find(x=>x.id==='prisoner_lost'&&!data.seen.includes(x.id))||null;}
if(!line&&data.pendingStory.length&&Date.now()>data.pendingStoryAt&&canShow()){const id=data.pendingStory.shift();line=lines.find(x=>x.id===id&&!data.seen.includes(id))||null;save();}
if(!line&&canShow()&&data.promises.find_name?.made&&!data.promises.find_name.fulfilled&&stage>=80&&!data.seen.includes('name_promise_kept')){data.promises.find_name.fulfilled=true;data.trust+=2;remember('promise_kept','find_name');line=lines.find(x=>x.id==='name_promise_kept');}
if(!line&&canShow()&&data.promises.recover_memory?.made&&!data.promises.recover_memory.fulfilled&&stage>=70&&!data.seen.includes('memory_promise_kept')){data.promises.recover_memory.fulfilled=true;data.trust+=2;remember('promise_kept','recover_memory');line=lines.find(x=>x.id==='memory_promise_kept');}
if(!line&&data.promises.find_name?.made&&!data.promises.find_name.fulfilled&&stage>=50&&!data.seen.includes('name_promise_reminder'))line=lines.find(x=>x.id==='name_promise_reminder');
if(!line&&data.promises.recover_memory?.made&&!data.promises.recover_memory.fulfilled&&stage>=55&&!data.seen.includes('memory_promise_reminder'))line=lines.find(x=>x.id==='memory_promise_reminder');
if(battle&&s.battle?.prisonerRescue&&!data.rescuePending){data.rescuePending=true;data.rescueBossKills=bossKills;save();}
if(!battle&&data.rescuePending&&s.summary?.ready){line=choose(bossKills>data.rescueBossKills||stage>data.lastStage?'action':'action');line=lines.find(x=>x.id===(bossKills>data.rescueBossKills||stage>data.lastStage?'prisoner_saved':'prisoner_lost')&&!data.seen.includes(x.id));data.rescuePending=false;save();}
if(!line&&data.pendingStory.length&&Date.now()>data.pendingStoryAt){const id=data.pendingStory.shift();line=lines.find(x=>x.id===id&&!data.seen.includes(id))||null;save();}
if(bossKills>data.lastBossKills){remember('boss','+'+(bossKills-data.lastBossKills));data.temperament.discipline=(Number(data.temperament.discipline)||0)+1;}
if(!line&&low&&!data.lowHp){data.temperament.risk=(Number(data.temperament.risk)||0)+1;remember('risk','low-health combat');if(data.temperament.risk>=2&&!data.seen.includes('risk_repeat'))line=lines.find(x=>x.id==='risk_repeat');}
const diedNow=screen==='death'&&data.lastScreen!=='death';
if(diedNow){data.deathCount=(Number(data.deathCount)||0)+1;remember('defeat',String(data.deathCount));if(data.deathCount>=2&&!data.seen.includes('repeat_defeat'))line=lines.find(x=>x.id==='repeat_defeat');}
if(!line&&bossKills>=3&&Number(data.temperament.discipline)>=3&&!data.seen.includes('steady_praise'))line=lines.find(x=>x.id==='steady_praise');
if(!line&&bossKills>=5&&!data.seen.includes('boss_five'))line=lines.find(x=>x.id==='boss_five');
else if(!line&&bossKills>=3&&!data.seen.includes('boss_three'))line=lines.find(x=>x.id==='boss_three');
else if(!line&&bossKills>=1&&!data.seen.includes('boss_first'))line=lines.find(x=>x.id==='boss_first');
if(!line&&!data.seen.includes('welcome')&&!battle&&screen!=='death')line=choose('welcome');
else if(!line&&screen==='death'&&data.lastScreen!=='death')line=choose('defeat');
else if(!line&&battle&&!data.wasBattle)line=choose('battle');
else if(!line&&low&&!data.lowHp)line=choose('lowhp');
else if(!line&&bossKills>data.lastBossKills)line=choose('boss');
else if(!line&&battle&&cardsPlayed>=3&&cardsPlayed>data.lastCardsPlayed)line=choose('combo');
else if(!line&&document.querySelector('.tb-camp-overlay'))line=choose('rest');
else if(!line&&stage>=60&&!data.seen.includes('bond_reveal'))line=choose('milestone',60);
else if(!line&&stage>=40&&!data.seen.includes('memory_offer'))line=choose('milestone',40);
else if(!line&&stage>=35&&!data.seen.includes('secret'))line=choose('secret');
else if(!line&&stage>=25&&!data.seen.includes('deal_offer'))line=choose('milestone',25);
else if(!line&&stage>=15&&!data.seen.includes('mystery'))line=choose('mystery');
else if(!line&&level>data.lastLevel)line=choose('level');
else if(!line&&kills-data.lastKills>=5)line=choose('kills');
else if(!line&&document.querySelector('.tb-map-event-overlay,.tb-map-event-modal,.tb-expedition-node-overlay')){const eventText=(document.querySelector('.tb-map-event-overlay,.tb-map-event-modal,.tb-expedition-node-overlay')?.innerText||'').toLowerCase();line=eventText.includes('сундук')||eventText.includes('клад')?choose('treasure'):eventText.includes('элит')?choose('elite'):choose('event');}
else if(!line&&stage>data.lastStage){line=choose('milestone',stage)||choose('floor');}
else if(!line&&!battle&&data.wasBattle)line=choose('victory');
if(line){if(canShow())markShown(line);else if(!data.pendingStory.includes(line.id)){data.pendingStory.unshift(line.id);data.pendingStoryAt=Math.max(data.pendingStoryAt,Number(data.lastAt)||0);save();}}
data.lastStage=stage;data.lastScreen=screen;data.wasBattle=battle;data.lowHp=low;data.lastGuildRaid=guildRaid;data.lastKills=kills;data.lastBossKills=bossKills;data.lastLevel=level;data.lastCardsPlayed=cardsPlayed;save();
}
function queue(){if(scanQueued)return;scanQueued=true;setTimeout(process,220)}
function captureMeaningfulChoice(event){const button=event.target?.closest?.('[data-expedition-node-action]');if(!button)return;const action=button.getAttribute('data-expedition-node-action'),overlay=button.closest('.tb-map-event-overlay,.tb-map-event-modal,.tb-expedition-node-overlay');if(!overlay)return;const copy=(overlay.innerText||'').toLowerCase();let id=null;
if(action==='claim'&&(overlay.dataset.expeditionNodeType==='treasure'||copy.includes('проклятый сундук')))id='cursed_chest_offer';
else if(action==='seal-portal'||action==='destroy-portal')id='portal_offer';
if(id){remember('route_choice',action);if(!data?.seen?.includes(id)&&!data?.pendingStory?.includes(id)){data.pendingStory=data.pendingStory||[];data.pendingStory.push(id);data.pendingStoryAt=Date.now()+650;save();queue();}}
}
function init(){if(document.querySelector('.tb-lira-orb'))return;
const launcher=document.createElement('button');launcher.type='button';launcher.className='tb-lira-orb';launcher.innerHTML='<img src="'+MOODS.smirk+'" alt=""><small>Лира</small>';launcher.setAttribute('aria-label','Поговорить с Лирой');launcher.addEventListener('click',showManual);document.body.appendChild(launcher);
new MutationObserver(queue).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden','data-action']});
data=load();const initialState=inspect();if(initialState?.character)stateFor(initialState);document.addEventListener('click',captureMeaningfulChoice,true);document.addEventListener('pointerdown',notePlayerActivity,true);document.addEventListener('keydown',notePlayerActivity,true);queue();setInterval(queue,2500);setTimeout(initiativeTick,30000);window.TowerboundLira={open:showManual,close:hide,lines:allStoryLines().map(({id,event,mood})=>({id,event,mood})),getBond:()=>({trust:Number(data?.trust)||0,choices:{...(data?.choices||{})},promises:JSON.parse(JSON.stringify(data?.promises||{})),history:(data?.history||[]).slice(-20),temperament:{...(data?.temperament||{})},relationship:bondTitle(),ending:String(data?.ending||''),storyProgress:{chapter100:data?.seen?.includes('lira_chapter_100')||false,chapter125:data?.seen?.includes('lira_chapter_125')||false,chapter150:data?.seen?.includes('lira_chapter_150')||false,chapter175:data?.seen?.includes('lira_chapter_175')||false},pendingStory:[...(data?.pendingStory||[])]}),version:6};updateLauncher();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();